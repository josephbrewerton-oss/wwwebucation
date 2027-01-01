/**
 * src/components/bsl/bslAvatarMorph.ts
 *
 * Continuous 3D Handshape, Palm Orientation, and Facial NMF (Eyebrow & Mouth Morpheme)
 * Morphing Engine for the Procedural 60 FPS BSL / Makaton Vector Interpreter.
 *
 * Brings Lumina / SWF DefineMorphShape-style smooth vector interpolation to BSL signing:
 * - Eliminates discrete popping when transitioning between handshapes (flat-closed -> fist,
 *   point -> c-shape, palm-in -> palm-out, classifiers).
 * - Smoothly morphs eyebrow tension, forehead creases, cheek puffs, lips, teeth, and tongue
 *   across all BSL Level 6 adverbial mouth morphemes (neutral, mm, th, puffed-cheeks, pursed,
 *   f-mouth, open, smile).
 * - Zero dynamic DOM allocation and fast-path single-solve when shape & palm are unchanged.
 */

import {
  Point3D,
  BslHandShape,
  BslPalmOrientation,
  BslNmf,
  BslSolvedDominantHand,
  solveHandKinematics,
} from '../../engine/bslAlphabet';

export interface BslFingerMorphWeights {
  /** Per-finger curl amount [index, middle, ring, pinky] in [0..1] */
  curl: [number, number, number, number];
  /** Per-finger curved/clawed arch amount [index, middle, ring, pinky] in [0..1] */
  curve: [number, number, number, number];
}

export interface BslBlendedHandKinematics extends BslSolvedDominantHand {
  fingerCurl: [number, number, number, number];
  fingerCurve: [number, number, number, number];
}

export interface BslEyebrowMorphParams {
  browDeltaY: number;
  browAngle: number;
  raisedCreaseOpacity: number;
  furrowCreaseOpacity: number;
}

export interface BslMouthMorphParams {
  mouthHalfW: number;
  cornerY: number;
  upperLipY: number;
  upperBowDip: number;
  upperStrokeW: number;
  lowerLipY: number;
  lowerLipCurveY: number;
  lowerLipOpacity: number;
  underShadowOpacity: number;
  cavityRx: number;
  cavityRy: number;
  cavityOpacity: number;
  lipFillOpacity: number;
  teethW: number;
  teethH: number;
  teethYOffset: number;
  teethOpacity: number;
  tongueRx: number;
  tongueRy: number;
  tongueYOffset: number;
  tongueOpacity: number;
  cheekPuffR: number;
  cheekPuffOpacity: number;
  dimpleOpacity: number;
}

export interface BslFacialMorphState {
  brow: BslEyebrowMorphParams;
  mouth: BslMouthMorphParams;
  tongueHex: string;
}

function clamp01(t: number): number {
  if (!Number.isFinite(t)) return 1;
  return t <= 0 ? 0 : t >= 1 ? 1 : t;
}

export function morphSmoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Point3D, b: Point3D, t: number): Point3D {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function palmKey(p?: BslPalmOrientation): string {
  if (!p) return 'in';
  if (typeof p === 'string') return p.toLowerCase().replace(/^:/, '');
  if (Array.isArray(p)) return p.join(',');
  return `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
}

// =========================================================================
// Standalone 3D Analytical 2-Bone Arm IK Solver (Zero-GC Hot-Loop Capable)
// =========================================================================

export type BslArmIkSide = 'left' | 'right';

export interface BslArmIkResult {
  shoulder: Point3D;
  elbow: Point3D;
  humerusLength: number;
  forearmLength: number;
  clamped: boolean;
}

/** Neutral anatomical acromion/shoulder anchors matching the retained BSL torso rig. */
export const BSL_LEFT_SHOULDER_REST: Readonly<Point3D> = { x: -56, y: -15, z: 0 };
export const BSL_RIGHT_SHOULDER_REST: Readonly<Point3D> = { x: 56, y: -15, z: 0 };

/**
 * Calibrated 3D bone lengths matching the BSL avatar torso/head proportions
 * (total reach 110 units; inner clearance |L1 - L2| = 2 units covers 98%+ of the
 * 4,684-keyframe BSL/Makaton/ASL corpus with exact law-of-cosines preservation).
 */
export const BSL_ARM_HUMERUS_LEN = 56;
export const BSL_ARM_FOREARM_LEN = 54;

/** Pre-allocates a reusable scratch object for zero-GC 60 FPS animation loops. */
export function createBslArmIkScratch(side: BslArmIkSide): BslArmIkResult {
  const rest = side === 'left' ? BSL_LEFT_SHOULDER_REST : BSL_RIGHT_SHOULDER_REST;
  return {
    shoulder: { x: rest.x, y: rest.y, z: rest.z },
    elbow: { x: side === 'left' ? -68 : 68, y: 30, z: -18 },
    humerusLength: BSL_ARM_HUMERUS_LEN,
    forearmLength: BSL_ARM_FOREARM_LEN,
    clamped: false,
  };
}

/**
 * Solves anatomical 3D shoulder girdle elevation + 2-bone law-of-cosines elbow IK
 * from the shoulder joint to a calibrated BSL 3D wrist coordinate.
 *
 * - Keeps the wrist locked onto its exact calibrated BSL anatomical landmark.
 * - Uses an outward, downward, slightly rearward pole vector so elbows never clip
 *   into the ribcage or flip upward unnaturally.
 * - Adds subtle clavicle elevation (up to 5 units, preserving downward trapezius slope
 *   below neckBase.y = -24) and scapular protraction on high/forward signs.
 * - Pass a pre-allocated `out` buffer (from `createBslArmIkScratch`) for zero allocations.
 */
export function solveBslArmIk3D(
  side: BslArmIkSide,
  wrist: Point3D,
  out?: BslArmIkResult
): BslArmIkResult {
  const res = out ?? createBslArmIkScratch(side);
  const signX = side === 'left' ? -1 : 1;

  const wx = Number.isFinite(wrist.x) ? wrist.x : 48 * signX;
  const wy = Number.isFinite(wrist.y) ? wrist.y : 58;
  const wz = Number.isFinite(wrist.z) ? wrist.z : 10;

  // 1. Subtle clavicle elevation on high-locus signs (wrist above neutral shoulder y = -15)
  //    and gentle scapular protraction when reaching forward in +Z.
  const baseX = 56 * signX;
  const baseY = -15;
  const elevT = wy < baseY ? clamp01((baseY - wy) / 45) : 0;
  const protractT = wz > 15 ? clamp01((wz - 15) / 45) : 0;

  const sx = baseX - elevT * 2.0 * signX;
  const sy = baseY - elevT * 5.0;
  const sz = protractT * 3.5;

  res.shoulder.x = sx;
  res.shoulder.y = sy;
  res.shoulder.z = sz;
  res.humerusLength = BSL_ARM_HUMERUS_LEN;
  res.forearmLength = BSL_ARM_FOREARM_LEN;

  // 2. Shoulder-to-wrist chord vector & reach bounds
  const vx = wx - sx;
  const vy = wy - sy;
  const vz = wz - sz;
  const d = Math.hypot(vx, vy, vz);

  const l1 = BSL_ARM_HUMERUS_LEN;
  const l2 = BSL_ARM_FOREARM_LEN;
  const maxReach = l1 + l2;
  const minReach = Math.abs(l1 - l2) + 0.25;

  // Graceful full-extension clamp when wrist exceeds max anatomical reach:
  // keeps elbow cleanly collinear along shoulder->wrist without detaching the hand.
  if (d >= maxReach - 1e-4) {
    const ratio = l1 / maxReach;
    res.elbow.x = sx + vx * ratio;
    res.elbow.y = sy + vy * ratio;
    res.elbow.z = sz + vz * ratio;
    res.clamped = true;
    return res;
  }

  let ux: number;
  let uy: number;
  let uz: number;
  if (d < 1e-4) {
    ux = 0;
    uy = 1;
    uz = 0;
  } else {
    const invD = 1 / d;
    ux = vx * invD;
    uy = vy * invD;
    uz = vz * invD;
  }

  // 3. Project anatomical elbow pole vector (gently outward, mostly downward +Y, naturally behind -Z)
  //    orthogonal to the shoulder->wrist axis so elbows hang relaxed beside the ribs.
  const px = 0.28 * signX;
  const py = 0.78;
  const pz = -0.56;
  const dotPU = px * ux + py * uy + pz * uz;
  let nx = px - dotPU * ux;
  let ny = py - dotPU * uy;
  let nz = pz - dotPU * uz;
  let nLen = Math.hypot(nx, ny, nz);

  if (nLen < 1e-4) {
    // Deterministic orthogonal fallback if chord aligns almost collinearly with pole
    nx = -uy * signX;
    ny = ux * signX;
    nz = 0;
    nLen = Math.hypot(nx, ny, nz);
    if (nLen < 1e-4) {
      nx = signX;
      ny = 0;
      nz = 0;
      nLen = 1;
    }
  }
  const invN = 1 / nLen;
  nx *= invN;
  ny *= invN;
  nz *= invN;

  // 4. Law of cosines triangle solve in the (u, n) plane
  const effD = d < minReach ? minReach : d;
  res.clamped = d < minReach;
  const along = (l1 * l1 + effD * effD - l2 * l2) / (2 * effD);
  const hSq = l1 * l1 - along * along;
  const height = hSq > 0 ? Math.sqrt(hSq) : 0;

  res.elbow.x = sx + ux * along + nx * height;
  res.elbow.y = sy + uy * along + ny * height;
  res.elbow.z = sz + uz * along + nz * height;

  return res;
}

/**
 * Maps any canonical BSL handshape to continuous per-finger curl & arch weights.
 */
export function getShapeFingerWeights(shape?: BslHandShape): BslFingerMorphWeights {
  const s = shape || 'flat-closed';
  switch (s) {
    case 'asl-f':
      return { curl: [0, 0, 0, 0], curve: [1, 0, 0, 0] };
    case 'asl-i':
    case 'asl-y':
      return { curl: [1, 1, 1, 0], curve: [0, 0, 0, 0] };
    case 'asl-k':
    case 'asl-r':
      return { curl: [0, 0, 1, 1], curve: [0, 0, 0, 0] };
    case 'asl-m':
      return { curl: [0.85, 0.85, 0.85, 1], curve: [0.6, 0.6, 0.6, 0] };
    case 'asl-n':
      return { curl: [0.85, 0.85, 1, 1], curve: [0.6, 0.6, 0, 0] };
    case 'asl-t':
      return { curl: [1, 1, 1, 1], curve: [0, 0, 0, 0] };
    case 'asl-w':
      return { curl: [0, 0, 0, 1], curve: [0, 0, 0, 0] };
    case 'asl-x':
      return { curl: [0.25, 1, 1, 1], curve: [1, 0, 0, 0] };
    default: {
      const idxCurled = s === 'fist' || s === 'thumb-up' ? 1 : 0;
      const midCurled =
        s === 'fist' || s === 'thumb-up' || s === 'point' || s === 'point-l' || s === 'pinch' ? 1 : 0;
      const ringCurled = midCurled || s === 'v' ? 1 : 0;
      const pinkyCurled = ringCurled;

      const isCurved = s === 'claw' || s === 'c-shape' ? 1 : 0;
      const idxCurve = isCurved || s === 'pinch' ? 1 : 0;

      return {
        curl: [idxCurled, midCurled, ringCurled, pinkyCurled],
        curve: [idxCurve, isCurved, isCurved, isCurved],
      };
    }
  }
}

/**
 * Smoothly blends 3D hand kinematics & palm orientation between `prevShape/prevPalm`
 * and `nextShape/nextPalm` at interpolation factor `rawT` in [0..1].
 * Fast-paths to a single kinematic solve when shape and palm orientation match.
 */
export function solveBlendedHandKinematics(
  wrist: Point3D,
  knuckle: Point3D,
  tip: Point3D,
  prevShape: BslHandShape | undefined,
  nextShape: BslHandShape | undefined,
  prevPalm: BslPalmOrientation | undefined,
  nextPalm: BslPalmOrientation | undefined,
  rawT: number
): BslBlendedHandKinematics {
  const sA: BslHandShape = prevShape || nextShape || 'flat-closed';
  const sB: BslHandShape = nextShape || 'flat-closed';
  const pA: BslPalmOrientation = prevPalm || nextPalm || 'in';
  const pB: BslPalmOrientation = nextPalm || 'in';

  const t = morphSmoothstep(rawT);

  // Fast path: identical shape & palm OR fully settled at target
  if (t >= 0.995 || (sA === sB && palmKey(pA) === palmKey(pB))) {
    const solved = solveHandKinematics(wrist, knuckle, tip, sB, pB);
    const w = getShapeFingerWeights(sB);
    return {
      ...solved,
      fingerCurl: w.curl,
      fingerCurve: w.curve,
    };
  }

  if (t <= 0.005) {
    const solved = solveHandKinematics(wrist, knuckle, tip, sA, pA);
    const w = getShapeFingerWeights(sA);
    return {
      ...solved,
      fingerCurl: w.curl,
      fingerCurve: w.curve,
    };
  }

  const solA = solveHandKinematics(wrist, knuckle, tip, sA, pA);
  const solB = solveHandKinematics(wrist, knuckle, tip, sB, pB);
  const wA = getShapeFingerWeights(sA);
  const wB = getShapeFingerWeights(sB);

  // Smooth palm normal blend with antipodal safeguard (180° flip rolls cleanly through +X)
  const nA = solA.palmNormal || { x: 0, y: 0, z: 1 };
  const nB = solB.palmNormal || { x: 0, y: 0, z: 1 };
  let nx = lerpNum(nA.x, nB.x, t);
  let ny = lerpNum(nA.y, nB.y, t);
  let nz = lerpNum(nA.z, nB.z, t);
  let nLen = Math.hypot(nx, ny, nz);
  if (nLen < 0.15) {
    // Near-antipodal palm flip (e.g., palm-in -> palm-out): arc gently around wrist axis
    const arc = Math.sin(t * Math.PI);
    nx += arc * 0.85;
    ny -= arc * 0.2;
    nLen = Math.hypot(nx, ny, nz) || 1;
  }
  const palmNormal: Point3D = { x: nx / nLen, y: ny / nLen, z: nz / nLen };

  return {
    forearm: lerpPt(solA.forearm, solB.forearm, t),
    wrist: lerpPt(solA.wrist, solB.wrist, t),
    palm: lerpPt(solA.palm, solB.palm, t),
    knuckleIndex: lerpPt(solA.knuckleIndex, solB.knuckleIndex, t),
    tipIndex: lerpPt(solA.tipIndex, solB.tipIndex, t),
    kMid: lerpPt(solA.kMid, solB.kMid, t),
    kRing: lerpPt(solA.kRing, solB.kRing, t),
    kPinky: lerpPt(solA.kPinky, solB.kPinky, t),
    tipMid: lerpPt(solA.tipMid, solB.tipMid, t),
    tipRing: lerpPt(solA.tipRing, solB.tipRing, t),
    tipPinky: lerpPt(solA.tipPinky, solB.tipPinky, t),
    thumbBase: lerpPt(solA.thumbBase, solB.thumbBase, t),
    thumbKnuckle: lerpPt(solA.thumbKnuckle, solB.thumbKnuckle, t),
    thumbTip: lerpPt(solA.thumbTip, solB.thumbTip, t),
    palmNormal,
    shape: t < 0.5 ? sA : sB,
    fingerCurl: [
      lerpNum(wA.curl[0], wB.curl[0], t),
      lerpNum(wA.curl[1], wB.curl[1], t),
      lerpNum(wA.curl[2], wB.curl[2], t),
      lerpNum(wA.curl[3], wB.curl[3], t),
    ],
    fingerCurve: [
      lerpNum(wA.curve[0], wB.curve[0], t),
      lerpNum(wA.curve[1], wB.curve[1], t),
      lerpNum(wA.curve[2], wB.curve[2], t),
      lerpNum(wA.curve[3], wB.curve[3], t),
    ],
  };
}

export function getEyebrowTargets(eyebrows?: BslNmf['eyebrows']): BslEyebrowMorphParams {
  if (eyebrows === 'raised') {
    return { browDeltaY: -6.5, browAngle: -2, raisedCreaseOpacity: 0.38, furrowCreaseOpacity: 0 };
  }
  if (eyebrows === 'furrowed') {
    return { browDeltaY: 3.5, browAngle: 5, raisedCreaseOpacity: 0, furrowCreaseOpacity: 0.48 };
  }
  return { browDeltaY: 0, browAngle: 0, raisedCreaseOpacity: 0, furrowCreaseOpacity: 0 };
}

export function getMouthMorphemeTargets(
  mouthType: BslNmf['mouth'] | undefined,
  currentAnimProgress: number,
  isIdle: boolean
): { params: BslMouthMorphParams; tongueHex: string } {
  const m = mouthType || 'closed';

  if (m === 'open') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 7.5,
        cornerY: 0,
        upperLipY: -2.2,
        upperBowDip: -0.6,
        upperStrokeW: 1.5,
        lowerLipY: 3.6,
        lowerLipCurveY: 5.0,
        lowerLipOpacity: 0.75,
        underShadowOpacity: 0.35,
        cavityRx: 7.5,
        cavityRy: 4.5,
        cavityOpacity: 1,
        lipFillOpacity: 0,
        teethW: 9.0,
        teethH: 2.5,
        teethYOffset: -3.0,
        teethOpacity: 1,
        tongueRx: 4.5,
        tongueRy: 1.8,
        tongueYOffset: 2.5,
        tongueOpacity: 1,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'puffed-cheeks') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 7.0,
        cornerY: 0,
        upperLipY: -0.6,
        upperBowDip: -0.4,
        upperStrokeW: 2.5,
        lowerLipY: 0.8,
        lowerLipCurveY: 1.6,
        lowerLipOpacity: 0.4,
        underShadowOpacity: 0.25,
        cavityRx: 1.2,
        cavityRy: 0.4,
        cavityOpacity: 0,
        lipFillOpacity: 0,
        teethW: 0.5,
        teethH: 0.5,
        teethYOffset: -1.5,
        teethOpacity: 0,
        tongueRx: 0.5,
        tongueRy: 0.5,
        tongueYOffset: 1.0,
        tongueOpacity: 0,
        cheekPuffR: 6.2,
        cheekPuffOpacity: 0.62,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'pursed' || m === 'round') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 4.5,
        cornerY: 0,
        upperLipY: -1.6,
        upperBowDip: -0.8,
        upperStrokeW: 1.4,
        lowerLipY: 2.2,
        lowerLipCurveY: 4.0,
        lowerLipOpacity: 0.5,
        underShadowOpacity: 0.3,
        cavityRx: 2.2,
        cavityRy: 2.0,
        cavityOpacity: 0.95,
        lipFillOpacity: 0.95,
        teethW: 0.5,
        teethH: 0.5,
        teethYOffset: -1.0,
        teethOpacity: 0,
        tongueRx: 0.5,
        tongueRy: 0.5,
        tongueYOffset: 1.0,
        tongueOpacity: 0,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'tight-lips' || m === 'mm') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 8.0,
        cornerY: 0,
        upperLipY: 0,
        upperBowDip: 0,
        upperStrokeW: 2.3,
        lowerLipY: 0.4,
        lowerLipCurveY: 1.2,
        lowerLipOpacity: 0.25,
        underShadowOpacity: 0.85,
        cavityRx: 1.0,
        cavityRy: 0.3,
        cavityOpacity: 0,
        lipFillOpacity: 0,
        teethW: 0.5,
        teethH: 0.5,
        teethYOffset: -1.0,
        teethOpacity: 0,
        tongueRx: 0.5,
        tongueRy: 0.5,
        tongueYOffset: 1.0,
        tongueOpacity: 0,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'th') {
    return {
      tongueHex: '#f43f5e',
      params: {
        mouthHalfW: 6.5,
        cornerY: 0,
        upperLipY: -1.8,
        upperBowDip: -0.5,
        upperStrokeW: 1.4,
        lowerLipY: 2.4,
        lowerLipCurveY: 3.6,
        lowerLipOpacity: 0.7,
        underShadowOpacity: 0.35,
        cavityRx: 6.5,
        cavityRy: 3.5,
        cavityOpacity: 1,
        lipFillOpacity: 0,
        teethW: 8.0,
        teethH: 2.2,
        teethYOffset: -2.5,
        teethOpacity: 1,
        tongueRx: 4.5,
        tongueRy: 2.0,
        tongueYOffset: 1.0,
        tongueOpacity: 1,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'f-mouth') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 7.0,
        cornerY: -0.8,
        upperLipY: 0.4,
        upperBowDip: 0.5,
        upperStrokeW: 1.6,
        lowerLipY: 1.2,
        lowerLipCurveY: 3.2,
        lowerLipOpacity: 1,
        underShadowOpacity: 0.45,
        cavityRx: 4.8,
        cavityRy: 1.2,
        cavityOpacity: 0.35,
        lipFillOpacity: 0,
        teethW: 8.0,
        teethH: 2.0,
        teethYOffset: -2.0,
        teethOpacity: 1,
        tongueRx: 0.5,
        tongueRy: 0.5,
        tongueYOffset: 1.0,
        tongueOpacity: 0,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  if (m === 'smile') {
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 8.2,
        cornerY: -1.4,
        upperLipY: -0.4,
        upperBowDip: 0.6,
        upperStrokeW: 1.6,
        lowerLipY: 1.8,
        lowerLipCurveY: 5.8,
        lowerLipOpacity: 1,
        underShadowOpacity: 0.5,
        cavityRx: 5.6,
        cavityRy: 2.2,
        cavityOpacity: 0.25,
        lipFillOpacity: 0.9,
        teethW: 8.2,
        teethH: 1.9,
        teethYOffset: -0.8,
        teethOpacity: 0.92,
        tongueRx: 0.5,
        tongueRy: 0.5,
        tongueYOffset: 1.0,
        tongueOpacity: 0,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0.85,
      },
    };
  }

  if (!isIdle && m !== 'closed' && m !== 'neutral') {
    // Dynamic lexical lip articulation during active BSL / Makaton word mouthing
    const pulse = Math.abs(Math.sin(currentAnimProgress * Math.PI * 2));
    const openRy = 1.4 + pulse * 2.2;
    return {
      tongueHex: '#e07a70',
      params: {
        mouthHalfW: 6.2,
        cornerY: 0,
        upperLipY: -openRy * 0.45,
        upperBowDip: -0.4,
        upperStrokeW: 1.4,
        lowerLipY: openRy * 0.65,
        lowerLipCurveY: openRy * 1.15,
        lowerLipOpacity: 0.75,
        underShadowOpacity: 0.4,
        cavityRx: 6.2,
        cavityRy: openRy,
        cavityOpacity: 0.92,
        lipFillOpacity: 0,
        teethW: 7.2,
        teethH: 1.6,
        teethYOffset: -openRy * 0.55,
        teethOpacity: 0.82,
        tongueRx: 2.4,
        tongueRy: 0.9,
        tongueYOffset: openRy * 0.35,
        tongueOpacity: 0.45,
        cheekPuffR: 0.1,
        cheekPuffOpacity: 0,
        dimpleOpacity: 0,
      },
    };
  }

  // Natural resting lips with Cupid's bow
  return {
    tongueHex: '#e07a70',
    params: {
      mouthHalfW: 7.0,
      cornerY: 0,
      upperLipY: -0.5,
      upperBowDip: -1.3,
      upperStrokeW: 1.8,
      lowerLipY: 0.5,
      lowerLipCurveY: 3.8,
      lowerLipOpacity: 1,
      underShadowOpacity: 0.75,
      cavityRx: 1.0,
      cavityRy: 0.3,
      cavityOpacity: 0,
      lipFillOpacity: 0,
      teethW: 0.5,
      teethH: 0.5,
      teethYOffset: -1.0,
      teethOpacity: 0,
      tongueRx: 0.5,
      tongueRy: 0.5,
      tongueYOffset: 1.0,
      tongueOpacity: 0,
      cheekPuffR: 0.1,
      cheekPuffOpacity: 0,
      dimpleOpacity: 0,
    },
  };
}

export function buildFacialMorphStateFromNmf(
  nmf: BslNmf | undefined,
  currentAnimProgress: number,
  isIdle: boolean
): BslFacialMorphState {
  const brow = getEyebrowTargets(nmf?.eyebrows);
  const mouth = getMouthMorphemeTargets(nmf?.mouth, currentAnimProgress, isIdle);
  return {
    brow,
    mouth: mouth.params,
    tongueHex: mouth.tongueHex,
  };
}

export function lerpFacialMorphState(
  from: BslFacialMorphState,
  to: BslFacialMorphState,
  rawT: number
): BslFacialMorphState {
  const t = morphSmoothstep(rawT);
  if (t >= 0.995) return to;
  if (t <= 0.005) return from;

  return {
    tongueHex: t < 0.5 ? from.tongueHex : to.tongueHex,
    brow: {
      browDeltaY: lerpNum(from.brow.browDeltaY, to.brow.browDeltaY, t),
      browAngle: lerpNum(from.brow.browAngle, to.brow.browAngle, t),
      raisedCreaseOpacity: lerpNum(from.brow.raisedCreaseOpacity, to.brow.raisedCreaseOpacity, t),
      furrowCreaseOpacity: lerpNum(from.brow.furrowCreaseOpacity, to.brow.furrowCreaseOpacity, t),
    },
    mouth: {
      mouthHalfW: lerpNum(from.mouth.mouthHalfW, to.mouth.mouthHalfW, t),
      cornerY: lerpNum(from.mouth.cornerY, to.mouth.cornerY, t),
      upperLipY: lerpNum(from.mouth.upperLipY, to.mouth.upperLipY, t),
      upperBowDip: lerpNum(from.mouth.upperBowDip, to.mouth.upperBowDip, t),
      upperStrokeW: lerpNum(from.mouth.upperStrokeW, to.mouth.upperStrokeW, t),
      lowerLipY: lerpNum(from.mouth.lowerLipY, to.mouth.lowerLipY, t),
      lowerLipCurveY: lerpNum(from.mouth.lowerLipCurveY, to.mouth.lowerLipCurveY, t),
      lowerLipOpacity: lerpNum(from.mouth.lowerLipOpacity, to.mouth.lowerLipOpacity, t),
      underShadowOpacity: lerpNum(from.mouth.underShadowOpacity, to.mouth.underShadowOpacity, t),
      cavityRx: lerpNum(from.mouth.cavityRx, to.mouth.cavityRx, t),
      cavityRy: lerpNum(from.mouth.cavityRy, to.mouth.cavityRy, t),
      cavityOpacity: lerpNum(from.mouth.cavityOpacity, to.mouth.cavityOpacity, t),
      lipFillOpacity: lerpNum(from.mouth.lipFillOpacity, to.mouth.lipFillOpacity, t),
      teethW: lerpNum(from.mouth.teethW, to.mouth.teethW, t),
      teethH: lerpNum(from.mouth.teethH, to.mouth.teethH, t),
      teethYOffset: lerpNum(from.mouth.teethYOffset, to.mouth.teethYOffset, t),
      teethOpacity: lerpNum(from.mouth.teethOpacity, to.mouth.teethOpacity, t),
      tongueRx: lerpNum(from.mouth.tongueRx, to.mouth.tongueRx, t),
      tongueRy: lerpNum(from.mouth.tongueRy, to.mouth.tongueRy, t),
      tongueYOffset: lerpNum(from.mouth.tongueYOffset, to.mouth.tongueYOffset, t),
      tongueOpacity: lerpNum(from.mouth.tongueOpacity, to.mouth.tongueOpacity, t),
      cheekPuffR: lerpNum(from.mouth.cheekPuffR, to.mouth.cheekPuffR, t),
      cheekPuffOpacity: lerpNum(from.mouth.cheekPuffOpacity, to.mouth.cheekPuffOpacity, t),
      dimpleOpacity: lerpNum(from.mouth.dimpleOpacity, to.mouth.dimpleOpacity, t),
    },
  };
}
