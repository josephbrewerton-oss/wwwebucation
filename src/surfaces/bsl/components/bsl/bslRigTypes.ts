/**
 * src/components/bsl/bslRigTypes.ts
 *
 * Shared types, retained SVG node-pool interfaces, and pure 3D/SVG geometry
 * helpers for BslRetainedSvgRig and its modular mount/hand peers.
 */

import type {
  Point3D,
  BslHandPose,
  BslHandShape,
  BslPalmOrientation,
  BslNmf,
  BslBaseHandMode,
} from '../../engine/bslAlphabet';
import type { BslGrammarMode } from '../../engine/bslSpatialMaps';
import type { BslFacialMorphState } from './bslAvatarMorph';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export interface Projected2D {
  x: number;
  y: number;
  scale: number;
  depth: number;
}

export interface BslRetainedFrameParams {
  cam: { yaw: number; pitch: number; distance: number; fov: number };
  ox: number;
  oy: number;
  grammarMode: BslGrammarMode;
  leftElbow3D: Point3D;
  rightElbow3D: Point3D;
  leftShoulder3D?: Point3D;
  rightShoulder3D?: Point3D;
  nmf: BslNmf;
  facialMorph: BslFacialMorphState;
  currentAnimProgress: number;
  eyeBlinkProgress: number;
  isIdle: boolean;
  // Dominant hand
  wrist: Point3D;
  knuckle: Point3D;
  tip: Point3D;
  prevShape: BslHandShape | undefined;
  activeShape: BslHandShape;
  prevPalm: BslPalmOrientation | undefined;
  activePalm: BslPalmOrientation;
  // Base hand
  baseMode: BslBaseHandMode;
  easeT: number;
  idleBreathY: number;
  targetPose: BslHandPose;
  prevBaseWrist: Point3D;
  prevBaseKnuckle: Point3D;
  prevBasePalm: Point3D;
  prevBaseTip: Point3D;
}

export interface BslRetainedFrameResult {
  liveBaseForearm: Point3D;
  liveBaseWrist: Point3D;
  liveBaseKnuckle: Point3D;
  liveBasePalm: Point3D;
  liveBaseTip: Point3D;
  dominantDepth: number;
  baseDepth: number;
}

export interface BaseHandLayerResult {
  liveBaseForearm: Point3D;
  liveBaseWrist: Point3D;
  liveBaseKnuckle: Point3D;
  liveBasePalm: Point3D;
  liveBaseTip: Point3D;
  depth: number;
}

export interface BslRetainedRigStats {
  mountCount: number;
  nodeAllocCount: number;
  frameCount: number;
  lociSkipped: number;
  bodySkipped: number;
  headSkipped: number;
  domHandSkipped: number;
  baseHandSkipped: number;
  attrWrites: number;
  styleWrites: number;
  zOrderSwaps: number;
}

export interface RetainedBodyNodes {
  leftSleeve: SVGPathElement;
  rightSleeve: SVGPathElement;
  torso: SVGPathElement;
  clavicleL: SVGPathElement;
  clavicleR: SVGPathElement;
  notch: SVGEllipseElement;
  collar: SVGPathElement;
}

export interface RetainedHeadNodes {
  leftEar: SVGPathElement;
  rightEar: SVGPathElement;
  neck: SVGPathElement;
  scmL: SVGLineElement;
  scmR: SVGLineElement;
  face: SVGPathElement;
  hair: SVGPathElement;
  raisedCrease: SVGPathElement;
  furrowL: SVGLineElement;
  furrowR: SVGLineElement;
  browL: SVGPathElement;
  browR: SVGPathElement;
  eyeContourL: SVGPathElement;
  irisL: SVGCircleElement;
  pupilL: SVGCircleElement;
  catchL: SVGCircleElement;
  eyeContourR: SVGPathElement;
  irisR: SVGCircleElement;
  pupilR: SVGCircleElement;
  catchR: SVGCircleElement;
  lashL: SVGPathElement;
  lashR: SVGPathElement;
  noseBridge: SVGPathElement;
  nostrilL: SVGCircleElement;
  nostrilR: SVGCircleElement;
  cheekL: SVGCircleElement;
  cheekR: SVGCircleElement;
  lipFill: SVGPathElement;
  mouthCavity: SVGEllipseElement;
  teeth: SVGRectElement;
  tongue: SVGEllipseElement;
  upperLip: SVGPathElement;
  lowerLip: SVGPathElement;
  underLipShadow: SVGPathElement;
  dimpleL: SVGLineElement;
  dimpleR: SVGLineElement;
}

export interface RetainedDigitNodes {
  group: SVGGElement;
  prox: SVGPathElement;
  dist: SVGPathElement;
  joint: SVGCircleElement;
  crease: SVGLineElement;
  nail: SVGEllipseElement;
  pad: SVGCircleElement;
  guideOuter: SVGCircleElement;
  guideInner: SVGCircleElement;
}

export interface RetainedHandPool {
  root: SVGGElement;
  forearm: SVGPathElement;
  cuff: SVGLineElement;
  backDigits: SVGGElement;
  palmGroup: SVGGElement;
  palmPath: SVGPathElement;
  crease1: SVGPathElement;
  crease2: SVGPathElement;
  knuckles: SVGCircleElement[];
  frontDigits: SVGGElement;
  digits: RetainedDigitNodes[];
  lastOrderKey: string;
}

export interface BslDomMutator {
  createEl<K extends keyof SVGElementTagNameMap>(
    doc: Document,
    tag: K,
    attrs?: Record<string, string>
  ): SVGElementTagNameMap[K];
  setAttr(el: Element, name: string, value: string): void;
  setStyle(el: Element | null, prop: string, value: string): void;
}

export function f1(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(1);
}

export function f2(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(2);
}

export function clampScale(s: number): number {
  return Math.max(0.68, Math.min(1.38, Number.isFinite(s) ? s : 1));
}

export function lerpRaw3D(a: Point3D, b: Point3D, t: number): Point3D {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function add3D(a: Point3D, b: Point3D): Point3D {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3D(a: Point3D, b: Point3D): Point3D {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Computes a single unified SVG `<path d="...">` for a tapered anatomical capsule.
 * Always emits a `<path>` (even when foreshortened into a circle via 2 arcs) so the
 * retained DOM element tag never has to swap between `<circle>` and `<path>`.
 */
export function buildCapsulePathD(
  ax: number,
  ay: number,
  rA: number,
  bx: number,
  by: number,
  rB: number
): string {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len <= Math.abs(rA - rB) + 0.65) {
    const cx = len < 0.01 ? bx : (ax + bx) * 0.5;
    const cy = len < 0.01 ? by : (ay + by) * 0.5;
    const r = Math.max(0.5, Math.max(rA, rB));
    return `M ${f1(cx - r)} ${f1(cy)} A ${f1(r)} ${f1(r)} 0 1 0 ${f1(cx + r)} ${f1(cy)} A ${f1(r)} ${f1(r)} 0 1 0 ${f1(cx - r)} ${f1(cy)} Z`;
  }
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const aLx = ax + nx * rA;
  const aLy = ay + ny * rA;
  const aRx = ax - nx * rA;
  const aRy = ay - ny * rA;
  const bLx = bx + nx * rB;
  const bLy = by + ny * rB;
  const bRx = bx - nx * rB;
  const bRy = by - ny * rB;
  return `M ${f1(aLx)} ${f1(aLy)} L ${f1(bLx)} ${f1(bLy)} A ${f1(rB)} ${f1(rB)} 0 0 0 ${f1(bRx)} ${f1(bRy)} L ${f1(aRx)} ${f1(aRy)} A ${f1(rA)} ${f1(rA)} 0 0 0 ${f1(aLx)} ${f1(aLy)} Z`;
}

/**
 * Normalizes wrist -> knuckle (palm) and knuckle -> tip (index finger) lengths into
 * anatomically consistent human proportions relative to the avatar head (~42px),
 * anchoring the calibrated fingertip landmark (`tip`) so face/chest contact remains exact
 * while preventing oversized stretched paddles on wide-span lexicon keyframes.
 */
export function normalizeHandSegmentPoints(
  wrist: Point3D,
  knuckle: Point3D,
  tip: Point3D
): { wrist: Point3D; knuckle: Point3D; tip: Point3D } {
  const MIN_FINGER_LEN = 12.5;
  const MAX_FINGER_LEN = 18.0;
  const MIN_PALM_LEN = 13.5;
  const MAX_PALM_LEN = 19.0;

  const fx = tip.x - knuckle.x;
  const fy = tip.y - knuckle.y;
  const fz = tip.z - knuckle.z;
  const rawFLen = Math.hypot(fx, fy, fz);

  let nKnuckle: Point3D = knuckle;
  if (rawFLen > 0.01 && (rawFLen > MAX_FINGER_LEN || rawFLen < MIN_FINGER_LEN)) {
    const targetFLen = Math.max(MIN_FINGER_LEN, Math.min(MAX_FINGER_LEN, rawFLen));
    const scaleF = targetFLen / rawFLen;
    nKnuckle = {
      x: tip.x - fx * scaleF,
      y: tip.y - fy * scaleF,
      z: tip.z - fz * scaleF,
    };
  }

  const px = knuckle.x - wrist.x;
  const py = knuckle.y - wrist.y;
  const pz = knuckle.z - wrist.z;
  const rawPLen = Math.hypot(px, py, pz);

  let nWrist: Point3D = wrist;
  if (rawPLen > 0.01) {
    const targetPLen = Math.max(MIN_PALM_LEN, Math.min(MAX_PALM_LEN, rawPLen));
    const scaleP = targetPLen / rawPLen;
    nWrist = {
      x: nKnuckle.x - px * scaleP,
      y: nKnuckle.y - py * scaleP,
      z: nKnuckle.z - pz * scaleP,
    };
  }

  return { wrist: nWrist, knuckle: nKnuckle, tip };
}

/**
 * Builds a single continuous, organically tapered 2-phalanx SVG finger contour
 * (eliminating harsh sausage-like double-capsule outlines across the PIP joint).
 * Falls back gracefully to a foreshortened capsule when pointing straight at the camera.
 */
export function buildTaperedFingerPathD(
  pBase: Projected2D,
  pMid: Projected2D,
  pTip: Projected2D,
  rBase: number,
  rMid: number,
  rTip: number,
  isPalmFacing = false,
  isCurled = false
): string {
  const dx1 = pMid.x - pBase.x;
  const dy1 = pMid.y - pBase.y;
  const len1 = Math.hypot(dx1, dy1);
  const dx2 = pTip.x - pMid.x;
  const dy2 = pTip.y - pMid.y;
  const len2 = Math.hypot(dx2, dy2);

  // Fully curled fingers fold back cleanly: show rounded folded finger pads over the palm
  // when facing the palm, or neat proximal knuckle contours when viewing the back of the hand.
  if (isCurled) {
    if (isPalmFacing) {
      return buildCapsulePathD(pMid.x, pMid.y, rMid * 0.96, pTip.x, pTip.y, rTip * 1.02);
    }
    return buildCapsulePathD(pBase.x, pBase.y, rBase * 0.98, pMid.x, pMid.y, rMid * 0.95);
  }

  if (len1 + len2 <= Math.max(rBase, rTip) * 1.15) {
    return buildCapsulePathD(pBase.x, pBase.y, rBase, pTip.x, pTip.y, rTip);
  }

  const u1x = len1 > 0.35 ? dx1 / len1 : dx2 / (len2 || 1);
  const u1y = len1 > 0.35 ? dy1 / len1 : dy2 / (len2 || 1);
  const u2x = len2 > 0.35 ? dx2 / len2 : u1x;
  const u2y = len2 > 0.35 ? dy2 / len2 : u1y;

  // Sharp fold-back (heavily bent/foreshortened fingertip): smooth capsule fallback
  if (u1x * u2x + u1y * u2y < -0.25) {
    return isPalmFacing
      ? buildCapsulePathD(pMid.x, pMid.y, rMid, pTip.x, pTip.y, rTip)
      : buildCapsulePathD(pBase.x, pBase.y, rBase, pMid.x, pMid.y, rMid);
  }

  const n1x = -u1y;
  const n1y = u1x;
  const n2x = -u2y;
  const n2y = u2x;
  let nMx = n1x + n2x;
  let nMy = n1y + n2y;
  const nMLen = Math.hypot(nMx, nMy) || 1;
  nMx /= nMLen;
  nMy /= nMLen;

  const bLx = pBase.x + n1x * rBase;
  const bLy = pBase.y + n1y * rBase;
  const bRx = pBase.x - n1x * rBase;
  const bRy = pBase.y - n1y * rBase;

  const mLx = pMid.x + nMx * rMid;
  const mLy = pMid.y + nMy * rMid;
  const mRx = pMid.x - nMx * rMid;
  const mRy = pMid.y - nMy * rMid;

  const tLx = pTip.x + n2x * rTip;
  const tLy = pTip.y + n2y * rTip;
  const tRx = pTip.x - n2x * rTip;
  const tRy = pTip.y - n2y * rTip;

  const p12Lx = bLx + (mLx - bLx) * 0.55;
  const p12Ly = bLy + (mLy - bLy) * 0.55;
  const p23Lx = mLx + (tLx - mLx) * 0.45;
  const p23Ly = mLy + (tLy - mLy) * 0.45;

  const p23Rx = tRx + (mRx - tRx) * 0.55;
  const p23Ry = tRy + (mRy - tRy) * 0.55;
  const p12Rx = mRx + (bRx - mRx) * 0.45;
  const p12Ry = mRy + (bRy - mRy) * 0.45;

  return `M ${f1(bLx)} ${f1(bLy)} L ${f1(p12Lx)} ${f1(p12Ly)} Q ${f1(mLx)} ${f1(mLy)} ${f1(p23Lx)} ${f1(p23Ly)} L ${f1(tLx)} ${f1(tLy)} A ${f1(rTip)} ${f1(rTip)} 0 0 0 ${f1(tRx)} ${f1(tRy)} L ${f1(p23Rx)} ${f1(p23Ry)} Q ${f1(mRx)} ${f1(mRy)} ${f1(p12Rx)} ${f1(p12Ry)} L ${f1(bRx)} ${f1(bRy)} A ${f1(rBase)} ${f1(rBase)} 0 0 0 ${f1(bLx)} ${f1(bLy)} Z`;
}
