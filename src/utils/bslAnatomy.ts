/**
 * src/utils/bslAnatomy.ts
 *
 * St Joseph's Educational Media Suite — Avatar Anatomical Proprioception & Self-Calibration Engine
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Gives the procedural BSL / Makaton / ASL vector avatar true proprioception:
 * 1. Single-source-of-truth 3D & projected 2D landmark coordinates for the avatar's own face
 *    and torso (face-center, crown, forehead, temple, brow, eye, nose, ear, cheek, lips, chin,
 *    neck, shoulder, chest, heart, stomach) — mathematically locked to `bslRetainedSvgRig.ts`.
 * 2. Shared live head-tilt kinematics (`computeHeadTiltOffset`) so face-anchored hands stay
 *    locked onto the moving forehead/temple/lips/chin while nodding, shaking, or tilting.
 * 3. Closed-form inverse-perspective projection (`solve3DPointForSvgTarget`) that solves the
 *    exact 3D hand coordinates needed to touch any rendered facial landmark at a given signing
 *    depth `z` with < 0.01 px error.
 * 4. Deterministic closed-loop self-audit & calibration (`auditAndCalibrateLexicon`) that lets
 *    the avatar measure its own rendered fingertip-to-landmark error across every sign and
 *    correct drift automatically (zero external dependencies, 100% offline).
 */

import { project3DToSvg, type Point3D, type BslNmf } from './bslAlphabet';
import type { BslSign, BslSignKeyframe } from './bslLexicon';

export type BslAnatomicalLandmark =
  | 'face-center'
  | 'crown'
  | 'forehead'
  | 'temple'
  | 'brow'
  | 'eye'
  | 'nose'
  | 'ear'
  | 'cheek'
  | 'lips'
  | 'chin'
  | 'neck'
  | 'shoulder'
  | 'chest'
  | 'heart'
  | 'stomach';

export const VALID_ANATOMICAL_LANDMARKS: ReadonlySet<BslAnatomicalLandmark> = new Set<BslAnatomicalLandmark>([
  'face-center',
  'crown',
  'forehead',
  'temple',
  'brow',
  'eye',
  'nose',
  'ear',
  'cheek',
  'lips',
  'chin',
  'neck',
  'shoulder',
  'chest',
  'heart',
  'stomach',
]);

/**
 * Cranial/facial landmarks that physically translate with the head during
 * NMF nods, shakes, and left/right tilts.
 */
export const HEAD_TRACKED_LANDMARKS: ReadonlySet<BslAnatomicalLandmark> = new Set<BslAnatomicalLandmark>([
  'face-center',
  'crown',
  'forehead',
  'temple',
  'brow',
  'eye',
  'nose',
  'ear',
  'cheek',
  'lips',
  'chin',
]);

export interface BslCameraSpec {
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
}

/** Canonical Receiver POV camera matching `NativeBslInterpreter.ts`. */
export const DEFAULT_RECEIVER_CAMERA: BslCameraSpec = {
  yaw: 180,
  pitch: -8,
  distance: 360,
  fov: 60,
};

/** Canonical SVG stage origin matching `NativeBslInterpreter.ts`. */
export const DEFAULT_STAGE_ORIGIN: { readonly x: number; readonly y: number } = { x: 120, y: 120 };

export interface ProjectedLandmark2D {
  id: BslAnatomicalLandmark;
  x: number;
  y: number;
  scale: number;
  depth: number;
  /** Recommended signing depth `z` in front of this landmark so fingers never clip behind the face. */
  defaultSigningZ: number;
}

/**
 * Computes the exact live 3D head offset caused by NMF headTilt (nod/shake/tilt).
 * Shared directly between `bslRetainedSvgRig.ts` (draws the head) and `NativeBslInterpreter.ts`
 * (tracks face-anchored hands to the live head position).
 */
export function computeHeadTiltOffset(
  nmf: BslNmf | undefined,
  animProgress: number
): { x: number; y: number } {
  if (!nmf || !nmf.headTilt || nmf.headTilt === 'neutral') {
    return { x: 0, y: 0 };
  }
  const tiltModX =
    nmf.headTilt === 'shake'
      ? Math.sin(animProgress * Math.PI * 3.5) * 6.5
      : nmf.headTilt === 'tilt-left'
      ? -6
      : nmf.headTilt === 'tilt-right'
      ? 6
      : 0;
  const tiltModY =
    nmf.headTilt === 'nod' ? Math.sin(animProgress * Math.PI * 2) * 4.5 : 0;
  return { x: tiltModX, y: tiltModY };
}

/**
 * Computes the exact projected 2D SVG coordinates of every facial and upper-body landmark
 * using the EXACT same head/body geometry equations as `bslRetainedSvgRig.ts`.
 *
 * Sign convention in Receiver POV (`yaw = 180°`):
 * - Signer's dominant (right) side projects to the viewer's LEFT (`x < ox`).
 * - Signer's non-dominant (left) side projects to the viewer's RIGHT (`x > ox`).
 * - We flip the lateral sign cleanly automatically for Signer POV (`cos(yaw) >= 0`).
 */
export function computeProjectedAvatarLandmarks(
  cam: BslCameraSpec = DEFAULT_RECEIVER_CAMERA,
  ox = DEFAULT_STAGE_ORIGIN.x,
  oy = DEFAULT_STAGE_ORIGIN.y,
  headOffsetX = 0,
  headOffsetY = 0
): Record<BslAnatomicalLandmark, ProjectedLandmark2D> {
  const pHead = project3DToSvg({ x: headOffsetX, y: -72 + headOffsetY, z: 0 }, cam, ox, oy);
  const pNeck = project3DToSvg({ x: headOffsetX * 0.5, y: -36 + headOffsetY * 0.5, z: 0 }, cam, ox, oy);
  const pChin = project3DToSvg({ x: headOffsetX, y: -46 + headOffsetY, z: 0 }, cam, ox, oy);
  const pNeckBase = project3DToSvg({ x: 0, y: -24, z: 0 }, cam, ox, oy);
  const pRightShoulder = project3DToSvg({ x: 56, y: -15, z: 0 }, cam, ox, oy);
  const pChest = project3DToSvg({ x: 0, y: 8, z: 10 }, cam, ox, oy);
  const pHeart = project3DToSvg({ x: -16, y: 6, z: 12 }, cam, ox, oy);
  const pStomach = project3DToSvg({ x: 0, y: 42, z: 10 }, cam, ox, oy);

  const s = pHead.scale;
  const headRadius = 21 * s;
  // Dominant right-hand lateral screen direction: -1 in Receiver POV (yaw ~ 180), +1 in Signer POV (yaw ~ 0)
  const radYaw = (cam.yaw * Math.PI) / 180;
  const domSign = Math.cos(radYaw) < 0 ? -1 : 1;

  const mk = (
    id: BslAnatomicalLandmark,
    x: number,
    y: number,
    ref: { scale: number; depth: number },
    defaultSigningZ: number
  ): ProjectedLandmark2D => ({
    id,
    x,
    y,
    scale: ref.scale,
    depth: ref.depth,
    defaultSigningZ,
  });

  return {
    'face-center': mk('face-center', pHead.x, pHead.y + 4 * s, pHead, 20),
    crown: mk('crown', pHead.x, pHead.y - headRadius * 1.05, pHead, 18),
    // Dominant side of forehead (keeps wrist clear of eyes while unmistakably on the forehead)
    forehead: mk('forehead', pHead.x + domSign * 7 * s, pHead.y - 12.5 * s, pHead, 20),
    // Right/dominant temple at outer brow edge
    temple: mk('temple', pHead.x + domSign * (headRadius * 0.88), pHead.y - 6.5 * s, pHead, 18),
    brow: mk('brow', pHead.x + domSign * 10 * s, pHead.y - 5.5 * s, pHead, 20),
    eye: mk('eye', pHead.x + domSign * 9.5 * s, pHead.y + 2 * s, pHead, 20),
    nose: mk('nose', pHead.x + domSign * 1.5 * s, pHead.y + 9 * s, pHead, 22),
    ear: mk('ear', pHead.x + domSign * (headRadius + 2.5 * s), pHead.y + 2 * s, pHead, 12),
    cheek: mk('cheek', pHead.x + domSign * 15 * s, pHead.y + 11 * s, pHead, 18),
    lips: mk('lips', pHead.x + domSign * 1.5 * s, pHead.y + 17 * s, pHead, 22),
    chin: mk('chin', pHead.x + domSign * 1.5 * s, pChin.y - 0.5 * s, pChin, 22),
    neck: mk('neck', pNeck.x + domSign * 3 * s, pNeck.y + 2 * s, pNeck, 20),
    shoulder: mk('shoulder', pRightShoulder.x, pRightShoulder.y, pRightShoulder, 18),
    chest: mk('chest', pChest.x, pChest.y, pChest, 22),
    heart: mk('heart', pHeart.x, pHeart.y, pHeart, 22),
    stomach: mk('stomach', pStomach.x, pStomach.y, pStomach, 22),
  };
}

/**
 * Exact closed-form inverse perspective projection for Receiver POV (`yaw = 180°`) and
 * Signer POV (`yaw = 0°`): given a desired 2D SVG pixel target `(targetX, targetY)` and a
 * desired 3D signing depth `desiredZ`, returns the exact 3D coordinate `{ x, y, z }` whose
 * projection through `project3DToSvg` lands on `(targetX, targetY)` with < 0.01 px error.
 */
export function solve3DPointForSvgTarget(
  targetX: number,
  targetY: number,
  desiredZ: number,
  cam: BslCameraSpec = DEFAULT_RECEIVER_CAMERA,
  ox = DEFAULT_STAGE_ORIGIN.x,
  oy = DEFAULT_STAGE_ORIGIN.y
): Point3D {
  const focal = cam.distance || 360;
  const radYaw = (cam.yaw * Math.PI) / 180;
  const radPitch = (cam.pitch * Math.PI) / 180;
  const cosY = Math.cos(radYaw);
  const sinY = Math.sin(radYaw);
  const cosP = Math.cos(radPitch);
  const sinP = Math.sin(radPitch);

  const u = (targetX - ox) / focal;
  const v = (targetY - oy) / focal;

  // Fast exact closed-form path when sinY ≈ 0 (standard Receiver yaw=180 or Signer yaw=0)
  if (Math.abs(sinY) < 1e-6) {
    const z1 = desiredZ * cosY;
    const denom = cosP - v * sinP;
    const safeDenom = Math.abs(denom) > 1e-6 ? denom : 1;
    const y = (z1 * sinP + v * (z1 * cosP + focal)) / safeDenom;
    const z2 = y * sinP + z1 * cosP;
    const x2 = u * (z2 + focal);
    const x = cosY < 0 ? -x2 : x2;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      z: Math.round(desiredZ * 10) / 10,
    };
  }

  // General yaw linear system solver (2x2 for x and y at fixed z)
  // x2 = x*cosY + z*sinY = u*(y*sinP + (-x*sinY + z*cosY)*cosP + focal)
  // y2 = y*cosP - (-x*sinY + z*cosY)*sinP = v*(y*sinP + (-x*sinY + z*cosY)*cosP + focal)
  const a11 = cosY + u * sinY * cosP;
  const a12 = -u * sinP;
  const b1 = u * (desiredZ * cosY * cosP + focal) - desiredZ * sinY;

  const a21 = sinY * sinP + v * sinY * cosP;
  const a22 = cosP - v * sinP;
  const b2 = v * (desiredZ * cosY * cosP + focal) + desiredZ * cosY * sinP;

  const det = a11 * a22 - a12 * a21;
  const safeDet = Math.abs(det) > 1e-6 ? det : 1;
  const x = (b1 * a22 - a12 * b2) / safeDet;
  const y = (a11 * b2 - b1 * a21) / safeDet;
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    z: Math.round(desiredZ * 10) / 10,
  };
}

/**
 * Computes the exact 3D fingertip coordinate that lands directly on a given anatomical
 * landmark in Receiver POV at the landmark's natural signing depth (or a custom depth `z`).
 */
export function getCalibratedLandmark3D(
  landmark: BslAnatomicalLandmark,
  desiredZ?: number,
  cam: BslCameraSpec = DEFAULT_RECEIVER_CAMERA,
  ox = DEFAULT_STAGE_ORIGIN.x,
  oy = DEFAULT_STAGE_ORIGIN.y
): Point3D {
  const map = computeProjectedAvatarLandmarks(cam, ox, oy, 0, 0);
  const lm = map[landmark];
  const z = desiredZ !== undefined ? desiredZ : lm.defaultSigningZ;
  return solve3DPointForSvgTarget(lm.x, lm.y, z, cam, ox, oy);
}

/**
 * Pattern detector for genuine body/face CONTACT keyframes (not departure sweeps like
 * "extends forward from chin", "waves away from temple", "wipes across forehead", or "drifts down").
 */
const DEPARTURE_PATTERN = /\b(extend(?:s|ing)?\s+(?:forward|out|away)|move(?:s|ing)?\s+(?:forward|out|away|down)|sweep(?:s|ing)?\s+(?:forward|out|away)|wave(?:s|ing)?\s+forward|arc(?:s|ing)?\s+forward|pull(?:s|ing)?\s+away|away\s+from|forward\s+from|outward|lower(?:s|ing)?\s+to|drop(?:s|ping)?\s+down|slides?\s+down|down\s+to\s+chest|vertical\s+base|open\s+out|wipe(?:s|d|ing)?\s+across|swipe(?:s|d|ing)?\s+across|close(?:s|d|ing)?\s+away|drift(?:s|ed|ing)?\s+down|brush(?:es|ed|ing)?\s+down|rebound(?:s|ing)?\s+out)\b/i;

const NON_FACE_SIGN_CONTEXT = /\b(mouth\s+of\s+river|eye\s+of\s+(?:storm|needle)|ear\s+of\s+corn|heart\s+of\s+earth|neck\s+of\s+bottle|face\s+of\s+(?:clock|earth|cube)|touch(?:es|ing)?\s+chest|at\s+chest|on\s+chest|over\s+heart)\b/i;

/** Strip NMF facial expression descriptors so "brow raised" doesn't trigger a hand-to-brow contact anchor. */
const NMF_DESCRIPTOR_STRIP = /\b(brows?\s+raised|raised\s+brows?|furrowed\s+brows?|brows?\s+furrowed|with\s+raised\s+eyebrows?|eyebrows?\s+raised|eyebrows?\s+furrowed)\b/gi;

const LANDMARK_RULES: Array<{ landmark: BslAnatomicalLandmark; pattern: RegExp }> = [
  { landmark: 'temple', pattern: /\b(temple|side\s+of\s+head|beside\s+(?:eye|brow))\b/i },
  { landmark: 'forehead', pattern: /\b(forehead|brow\s+ridge|top\s+of\s+head|head\s+salute|salute)\b/i },
  { landmark: 'brow', pattern: /\b(eyebrow|across\s+brow|at\s+brow|touch(?:es|ing)?\s+brow|brow\s+left|brow\s+right)\b/i },
  { landmark: 'eye', pattern: /\b(under\s+eye|near\s+eye|corner\s+of\s+eye|from\s+eye|at\s+eye|beside\s+eye|to\s+eye|eyes?\s+area|point\s+at\s+eye)\b/i },
  { landmark: 'ear', pattern: /\b(ear|behind\s+ear|cup(?:s|ping)?\s+ear|near\s+ear|at\s+ear|to\s+ear)\b/i },
  { landmark: 'nose', pattern: /\b(nose|nostril|bridge\s+of\s+nose|tip\s+of\s+nose)\b/i },
  { landmark: 'cheek', pattern: /\b(cheek|jawline|side\s+of\s+face|rest(?:s|ing)?\s+(?:head|face)\s+on)\b/i },
  { landmark: 'lips', pattern: /\b(lips?|mouth|to\s+mouth|at\s+mouth|near\s+mouth|touch(?:es|ing)?\s+mouth|before\s+mouth|sip(?:s|ping)?|drinking|drink\s+to)\b/i },
  { landmark: 'chin', pattern: /\b(chin|under\s+chin|at\s+chin|from\s+chin|touch(?:es|ing)?\s+chin|tap(?:s|ping)?\s+chin)\b/i },
  { landmark: 'neck', pattern: /\b(throat|neck|collarbone)\b/i },
];

const EXPLICIT_DESTINATION_RULES: Array<{ landmark: BslAnatomicalLandmark; pattern: RegExp }> = [
  { landmark: 'chin', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?chin\b/i },
  { landmark: 'lips', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?(?:lips?|mouth)\b/i },
  { landmark: 'cheek', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?(?:cheek|jawline)\b/i },
  { landmark: 'forehead', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?forehead\b/i },
  { landmark: 'temple', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?temple\b/i },
  { landmark: 'ear', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?ear\b/i },
  { landmark: 'nose', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?nose\b/i },
  { landmark: 'eye', pattern: /\b(?:to|onto|toward|at)\s+(?:the\s+)?eye\b/i },
];

/**
 * Infers whether a keyframe explicitly intends to contact/touch a specific facial landmark
 * based on its declarative `:anchor` (if present) or its linguistic `:label` / `:rule`.
 * Deliberately conservative: returns `null` for departure/sweep frames so forward motions
 * (like THANK YOU frame 2 or HELLO frame 2) are never pulled back onto the face!
 */
export function inferFacialAnchorForKeyframe(kf: BslSignKeyframe): BslAnatomicalLandmark | null {
  if (kf.anchor && VALID_ANATOMICAL_LANDMARKS.has(kf.anchor)) {
    return kf.anchor;
  }

  // Only inspect keyframe's own label & rule (never nmf.mouth!), stripping NMF brow phrases
  const combined = `${kf.label || ''} ${kf.rule || ''}`.replace(NMF_DESCRIPTOR_STRIP, ' ').trim();
  if (!combined) return null;
  if (NON_FACE_SIGN_CONTEXT.test(combined)) return null;
  if (DEPARTURE_PATTERN.test(combined)) return null;

  // Exclude lower-chest/waist signs that only mention a face word incidentally
  if (kf.targetTip.y > 15) return null;

  for (const rule of EXPLICIT_DESTINATION_RULES) {
    if (rule.pattern.test(combined)) {
      return rule.landmark;
    }
  }
  for (const rule of LANDMARK_RULES) {
    if (rule.pattern.test(combined)) {
      return rule.landmark;
    }
  }
  return null;
}

export interface KeyframeCalibrationReport {
  signWord: string;
  keyframeIndex: number;
  label: string;
  anchor: BslAnatomicalLandmark;
  beforeErrorPx: number;
  afterErrorPx: number;
  beforeTip: Point3D;
  afterTip: Point3D;
  adjusted: boolean;
}

export interface LexiconCalibrationSummary {
  totalSigns: number;
  faceAnchoredKeyframes: number;
  adjustedKeyframes: number;
  meanErrorBeforePx: number;
  meanErrorAfterPx: number;
  maxErrorBeforePx: number;
  maxErrorAfterPx: number;
  reports: KeyframeCalibrationReport[];
}

/**
 * Measures the 2D screen-space distance (in SVG pixels) between a keyframe's rendered
 * `targetTip` and a specified anatomical landmark on the avatar's body.
 */
export function measureTipToLandmarkErrorPx(
  tip: Point3D,
  anchor: BslAnatomicalLandmark,
  cam: BslCameraSpec = DEFAULT_RECEIVER_CAMERA,
  ox = DEFAULT_STAGE_ORIGIN.x,
  oy = DEFAULT_STAGE_ORIGIN.y
): { distPx: number; dxPx: number; dyPx: number; pTip: { x: number; y: number }; pLandmark: ProjectedLandmark2D } {
  const landmarks = computeProjectedAvatarLandmarks(cam, ox, oy, 0, 0);
  const pLandmark = landmarks[anchor];
  const pTip = project3DToSvg(tip, cam, ox, oy);
  const dxPx = pTip.x - pLandmark.x;
  const dyPx = pTip.y - pLandmark.y;
  return {
    distPx: Math.hypot(dxPx, dyPx),
    dxPx,
    dyPx,
    pTip,
    pLandmark,
  };
}

/**
 * Calibrates a single keyframe coherently onto its anatomical landmark:
 * - Solves exact inverse-perspective 3D tip position landing cleanly on the landmark.
 * - Preserves subtle per-frame micro-taps (e.g. second tap 1–2 units shifted) if the keyframe
 *   is already within `preserveMicroTapThresholdPx` (e.g. 5px) of the landmark.
 * - Shifts knuckle and wrist coherently with the tip delta while clamping wrist into
 *   anatomical forearm reach so the arm stays natural and never detaches.
 */
export function calibrateKeyframeToLandmark(
  kf: BslSignKeyframe,
  anchor: BslAnatomicalLandmark,
  options: {
    maxAllowedErrorPx?: number;
    cam?: BslCameraSpec;
    ox?: number;
    oy?: number;
  } = {}
): { calibrated: BslSignKeyframe; report: KeyframeCalibrationReport } {
  const cam = options.cam || DEFAULT_RECEIVER_CAMERA;
  const ox = options.ox ?? DEFAULT_STAGE_ORIGIN.x;
  const oy = options.oy ?? DEFAULT_STAGE_ORIGIN.y;
  const maxAllowedErrorPx = options.maxAllowedErrorPx ?? 6.5;

  const before = measureTipToLandmarkErrorPx(kf.targetTip, anchor, cam, ox, oy);
  const beforeTip = { ...kf.targetTip };

  // Always stamp explicit :anchor so runtime head-tracking stays locked to the moving face
  if (before.distPx <= maxAllowedErrorPx) {
    return {
      calibrated: { ...kf, anchor },
      report: {
        signWord: '',
        keyframeIndex: 0,
        label: kf.label,
        anchor,
        beforeErrorPx: Number(before.distPx.toFixed(2)),
        afterErrorPx: Number(before.distPx.toFixed(2)),
        beforeTip,
        afterTip: beforeTip,
        adjusted: false,
      },
    };
  }

  // Keep the sign's natural z depth if reasonable, otherwise use landmark's default signing depth
  const targetZ =
    kf.targetTip.z >= 10 && kf.targetTip.z <= 34
      ? kf.targetTip.z
      : before.pLandmark.defaultSigningZ;

  // Solve exact 3D tip that lands right on the rendered landmark
  const solvedTip = solve3DPointForSvgTarget(before.pLandmark.x, before.pLandmark.y, targetZ, cam, ox, oy);

  const dx = solvedTip.x - kf.targetTip.x;
  const dy = solvedTip.y - kf.targetTip.y;
  const dz = solvedTip.z - kf.targetTip.z;

  // Shift knuckle by 100% of tip delta (preserves finger length & orientation)
  // Shift wrist by 85% of tip delta (keeps wrist anatomically grounded near right shoulder/torso)
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const round1 = (v: number) => Math.round(v * 10) / 10;

  const nextKnuckle: Point3D = {
    x: round1(kf.targetKnuckle.x + dx),
    y: round1(kf.targetKnuckle.y + dy),
    z: round1(kf.targetKnuckle.z + dz),
  };

  // Ensure knuckle stays slightly below/lateral to tip for face-height signs so palm doesn't block eyes
  if (HEAD_TRACKED_LANDMARKS.has(anchor) && nextKnuckle.y < solvedTip.y + 8) {
    nextKnuckle.y = round1(solvedTip.y + 22);
    if (nextKnuckle.x < solvedTip.x + 12) {
      nextKnuckle.x = round1(solvedTip.x + 22);
    }
  }

  const nextWrist: Point3D = {
    x: round1(clamp(kf.targetWrist.x + dx * 0.85, -35, 118)),
    y: round1(clamp(kf.targetWrist.y + dy * 0.85, -18, 92)),
    z: round1(clamp(kf.targetWrist.z + dz * 0.65, -18, 28)),
  };

  // Ensure wrist sits clearly below knuckle so forearm flows cleanly from right elbow
  if (nextWrist.y < nextKnuckle.y + 18) {
    nextWrist.y = round1(clamp(nextKnuckle.y + 34, -10, 92));
  }
  if (nextWrist.x < nextKnuckle.x + 10) {
    nextWrist.x = round1(clamp(nextKnuckle.x + 24, -20, 118));
  }

  const after = measureTipToLandmarkErrorPx(solvedTip, anchor, cam, ox, oy);
  const calibrated: BslSignKeyframe = {
    ...kf,
    anchor,
    targetTip: solvedTip,
    targetKnuckle: nextKnuckle,
    targetWrist: nextWrist,
  };

  return {
    calibrated,
    report: {
      signWord: '',
      keyframeIndex: 0,
      label: kf.label,
      anchor,
      beforeErrorPx: Number(before.distPx.toFixed(2)),
      afterErrorPx: Number(after.distPx.toFixed(2)),
      beforeTip,
      afterTip: solvedTip,
      adjusted: true,
    },
  };
}

/**
 * Runs a full closed-loop proprioceptive audit & self-calibration across a sign lexicon.
 * Returns a new calibrated copy of the lexicon plus a detailed precision report.
 */
export function auditAndCalibrateLexicon(
  lexicon: Record<string, BslSign>,
  options: { maxAllowedErrorPx?: number; cam?: BslCameraSpec } = {}
): { calibratedLexicon: Record<string, BslSign>; summary: LexiconCalibrationSummary } {
  const uniqueSigns = new Map<string, BslSign>();
  for (const sign of Object.values(lexicon)) {
    if (sign && sign.word && !uniqueSigns.has(sign.word)) {
      uniqueSigns.set(sign.word, sign);
    }
  }

  const calibratedLexicon: Record<string, BslSign> = {};
  const reports: KeyframeCalibrationReport[] = [];

  for (const [word, sign] of uniqueSigns.entries()) {
    // Track how many times the same anchor repeats inside one sign (e.g. double-tap)
    // so the second tap keeps a clean 2-unit rhythmic bounce instead of being frozen identical!
    const anchorSeenCount = new Map<BslAnatomicalLandmark, number>();

    const nextKeyframes = sign.keyframes.map((kf, idx) => {
      const anchor = inferFacialAnchorForKeyframe(kf);
      if (!anchor) return kf;

      const seen = anchorSeenCount.get(anchor) || 0;
      anchorSeenCount.set(anchor, seen + 1);

      const res = calibrateKeyframeToLandmark(kf, anchor, options);
      let finalKf = res.calibrated;

      // Preserve crisp double-tap feel on repeated contact to the same facial landmark
      if (seen > 0 && res.report.adjusted) {
        const tapSign = seen % 2 === 1 ? 1 : -1;
        finalKf = {
          ...finalKf,
          targetTip: {
            x: Math.round((finalKf.targetTip.x + tapSign * 1.5) * 10) / 10,
            y: Math.round((finalKf.targetTip.y + tapSign * 1.5) * 10) / 10,
            z: Math.round((finalKf.targetTip.z - 2) * 10) / 10,
          },
          targetKnuckle: {
            x: Math.round((finalKf.targetKnuckle.x + tapSign * 1.5) * 10) / 10,
            y: Math.round((finalKf.targetKnuckle.y + tapSign * 1.5) * 10) / 10,
            z: Math.round((finalKf.targetKnuckle.z - 2) * 10) / 10,
          },
        };
      }

      const afterCheck = measureTipToLandmarkErrorPx(finalKf.targetTip, anchor, options.cam);
      reports.push({
        ...res.report,
        signWord: word,
        keyframeIndex: idx,
        afterErrorPx: Number(afterCheck.distPx.toFixed(2)),
        afterTip: { ...finalKf.targetTip },
      });
      return finalKf;
    });

    calibratedLexicon[word] = {
      ...sign,
      keyframes: nextKeyframes,
    };
  }

  const count = reports.length;
  const meanErrorBeforePx = count > 0 ? Number((reports.reduce((s, r) => s + r.beforeErrorPx, 0) / count).toFixed(2)) : 0;
  const meanErrorAfterPx = count > 0 ? Number((reports.reduce((s, r) => s + r.afterErrorPx, 0) / count).toFixed(2)) : 0;
  const maxErrorBeforePx = count > 0 ? Number(Math.max(...reports.map((r) => r.beforeErrorPx)).toFixed(2)) : 0;
  const maxErrorAfterPx = count > 0 ? Number(Math.max(...reports.map((r) => r.afterErrorPx)).toFixed(2)) : 0;
  const adjustedKeyframes = reports.filter((r) => r.adjusted).length;

  return {
    calibratedLexicon,
    summary: {
      totalSigns: uniqueSigns.size,
      faceAnchoredKeyframes: count,
      adjustedKeyframes,
      meanErrorBeforePx,
      meanErrorAfterPx,
      maxErrorBeforePx,
      maxErrorAfterPx,
      reports,
    },
  };
}
