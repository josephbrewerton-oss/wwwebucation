/**
 * src/components/bsl/bslRigHands.ts
 *
 * Articulated forearm, palm, 5-digit capsule, depth-sorting, and bilateral
 * base-hand kinematics renderer for BslRetainedSvgRig.
 */

import {
  Point3D,
  BslHandShape,
  BslPalmOrientation,
  BSL_BASE_HAND,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  project3DToSvg,
} from '../../engine/bslAlphabet';
import {
  BslBlendedHandKinematics,
  solveBlendedHandKinematics,
} from './bslAvatarMorph';
import {
  add3D,
  buildCapsulePathD,
  buildTaperedFingerPathD,
  clampScale,
  f1,
  lerpRaw3D,
  normalizeHandSegmentPoints,
  sub3D,
  type BaseHandLayerResult,
  type BslDomMutator,
  type BslRetainedFrameParams,
  type Projected2D,
  type RetainedDigitNodes,
  type RetainedHandPool,
} from './bslRigTypes';

export function updateForearm(
  dom: BslDomMutator,
  pool: RetainedHandPool,
  pElbow: Projected2D,
  pWrist: Projected2D,
  scale: number
): void {
  // Tailored broadcast-standard dark long sleeve tapering smoothly from elbow to wrist cuff
  const rElbow = 6.7 * scale;
  const rWrist = 4.6 * scale;
  const dx = pWrist.x - pElbow.x;
  const dy = pWrist.y - pElbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  // Sleeve terminates just behind the wrist heel so the warm hand emerges crisply from the cuff
  const sleeveEndX = pWrist.x - ux * Math.min(2.6 * scale, len * 0.12);
  const sleeveEndY = pWrist.y - uy * Math.min(2.6 * scale, len * 0.12);
  const cuffX = pWrist.x - ux * Math.min(4.2 * scale, len * 0.18);
  const cuffY = pWrist.y - uy * Math.min(4.2 * scale, len * 0.18);

  dom.setAttr(pool.forearm, 'd', buildCapsulePathD(pElbow.x, pElbow.y, rElbow, sleeveEndX, sleeveEndY, rWrist));
  dom.setAttr(pool.cuff, 'x1', f1(cuffX + nx * rWrist * 0.96));
  dom.setAttr(pool.cuff, 'y1', f1(cuffY + ny * rWrist * 0.96));
  dom.setAttr(pool.cuff, 'x2', f1(cuffX - nx * rWrist * 0.96));
  dom.setAttr(pool.cuff, 'y2', f1(cuffY - ny * rWrist * 0.96));
  dom.setAttr(pool.cuff, 'stroke-width', f1(1.6 * scale));
}

export function updatePalm(
  dom: BslDomMutator,
  pool: RetainedHandPool,
  pWrist: Projected2D,
  pThumbBase: Projected2D,
  pKIdx: Projected2D,
  pKMid: Projected2D,
  pKRing: Projected2D,
  pKPinky: Projected2D,
  pPalmCenter: Projected2D,
  scale: number,
  isPalmFacing: boolean,
  fillGrad: string,
  strokeCol: string
): void {
  const kCenterX = (pKIdx.x + pKRing.x) * 0.5;
  const kCenterY = (pKIdx.y + pKRing.y) * 0.5;
  const ax = kCenterX - pWrist.x;
  const ay = kCenterY - pWrist.y;
  const aLen = Math.hypot(ax, ay) || 1;
  let px = -ay / aLen;
  let py = ax / aLen;

  const lateralDot = (pKPinky.x - pKIdx.x) * px + (pKPinky.y - pKIdx.y) * py;
  if (lateralDot < 0) {
    px = -px;
    py = -py;
  }

  const wristHalf = 3.75 * scale;
  const wThumbX = pWrist.x - px * wristHalf;
  const wThumbY = pWrist.y - py * wristHalf;
  const wPinkyX = pWrist.x + px * wristHalf;
  const wPinkyY = pWrist.y + py * wristHalf;

  const thenarX = (wThumbX + pThumbBase.x) * 0.5 - px * (2.2 * scale);
  const thenarY = (wThumbY + pThumbBase.y) * 0.5 - py * (2.2 * scale);
  const heelPinkyX = wPinkyX + (pKPinky.x - wPinkyX) * 0.48 + px * (2.1 * scale);
  const heelPinkyY = wPinkyY + (pKPinky.y - wPinkyY) * 0.48 + py * (2.1 * scale);
  const thumbWebX = pThumbBase.x + (pKIdx.x - pThumbBase.x) * 0.52 - px * (0.7 * scale);
  const thumbWebY = pThumbBase.y + (pKIdx.y - pThumbBase.y) * 0.52 - py * (0.7 * scale);
  const wristBaseX = pWrist.x - (ax / aLen) * (1.8 * scale);
  const wristBaseY = pWrist.y - (ay / aLen) * (1.8 * scale);
  // Smooth organic arch across MCP knuckles instead of jagged polygon segments
  const archMidX = (pKMid.x + pKRing.x) * 0.5;
  const archMidY = (pKMid.y + pKRing.y) * 0.5;

  const palmPath = `M ${f1(wThumbX)} ${f1(wThumbY)} Q ${f1(thenarX)} ${f1(thenarY)} ${f1(pThumbBase.x)} ${f1(pThumbBase.y)} Q ${f1(thumbWebX)} ${f1(thumbWebY)} ${f1(pKIdx.x)} ${f1(pKIdx.y)} Q ${f1(pKMid.x)} ${f1(pKMid.y)} ${f1(archMidX)} ${f1(archMidY)} Q ${f1(pKRing.x)} ${f1(pKRing.y)} ${f1(pKPinky.x)} ${f1(pKPinky.y)} Q ${f1(heelPinkyX)} ${f1(heelPinkyY)} ${f1(wPinkyX)} ${f1(wPinkyY)} Q ${f1(wristBaseX)} ${f1(wristBaseY)} ${f1(wThumbX)} ${f1(wThumbY)} Z`;

  dom.setAttr(pool.palmPath, 'd', palmPath);
  dom.setAttr(pool.palmPath, 'fill', `url(#${fillGrad})`);
  dom.setAttr(pool.palmPath, 'stroke', strokeCol);

  if (isPalmFacing) {
    const creaseStartX = pKIdx.x + (pPalmCenter.x - pKIdx.x) * 0.48;
    const creaseStartY = pKIdx.y + (pPalmCenter.y - pKIdx.y) * 0.48;
    const creaseEndX = pKPinky.x + (wPinkyX - pKPinky.x) * 0.36;
    const creaseEndY = pKPinky.y + (wPinkyY - pKPinky.y) * 0.36;
    const creaseMidX = (creaseStartX + creaseEndX) * 0.5 + (pPalmCenter.x - kCenterX) * 0.16;
    const creaseMidY = (creaseStartY + creaseEndY) * 0.5 + (pPalmCenter.y - kCenterY) * 0.16;

    const thenarArcEndX = pWrist.x + (pPalmCenter.x - pWrist.x) * 0.35;
    const thenarArcEndY = pWrist.y + (pPalmCenter.y - pWrist.y) * 0.35;
    const thenarArcCtrlX = pPalmCenter.x - px * (1.1 * scale);
    const thenarArcCtrlY = pPalmCenter.y - py * (1.1 * scale);

    dom.setAttr(pool.crease1, 'display', '');
    dom.setAttr(pool.crease1, 'stroke', strokeCol);
    dom.setAttr(pool.crease1, 'd', `M ${f1(creaseStartX)} ${f1(creaseStartY)} Q ${f1(creaseMidX)} ${f1(creaseMidY)} ${f1(creaseEndX)} ${f1(creaseEndY)}`);

    dom.setAttr(pool.crease2, 'display', '');
    dom.setAttr(pool.crease2, 'stroke', strokeCol);
    dom.setAttr(pool.crease2, 'd', `M ${f1(pThumbBase.x + (pPalmCenter.x - pThumbBase.x) * 0.32)} ${f1(pThumbBase.y + (pPalmCenter.y - pThumbBase.y) * 0.32)} Q ${f1(thenarArcCtrlX)} ${f1(thenarArcCtrlY)} ${f1(thenarArcEndX)} ${f1(thenarArcEndY)}`);

    for (let i = 0; i < 4; i++) {
      dom.setAttr(pool.knuckles[i], 'display', 'none');
    }
  } else {
    dom.setAttr(pool.crease1, 'display', 'none');
    dom.setAttr(pool.crease2, 'display', 'none');
    const knR = 1.35 * scale;
    const pts = [pKIdx, pKMid, pKRing, pKPinky];
    const scales = [1, 1, 0.9, 0.78];
    for (let i = 0; i < 4; i++) {
      dom.setAttr(pool.knuckles[i], 'display', '');
      dom.setAttr(pool.knuckles[i], 'cx', f1(pts[i].x));
      dom.setAttr(pool.knuckles[i], 'cy', f1(pts[i].y));
      dom.setAttr(pool.knuckles[i], 'r', f1(knR * scales[i]));
    }
  }
}

export function updateDigit(
  dom: BslDomMutator,
  dn: RetainedDigitNodes,
  pBase: Projected2D,
  pMid: Projected2D,
  pTip: Projected2D,
  rBase: number,
  rMid: number,
  rTip: number,
  fillGrad: string,
  strokeCol: string,
  isPalmFacing: boolean,
  curlAmount: number,
  guide?: { outerR: number; innerR: number; color: string; opacity: string; glow: boolean } | null
): void {
  dom.setAttr(dn.group, 'display', '');
  const fill = `url(#${fillGrad})`;
  const isCurled = curlAmount >= 0.65;
  // Single unified continuous 2-phalanx tapered contour (zero sausage-joint double outlines!)
  dom.setAttr(dn.prox, 'd', buildTaperedFingerPathD(pBase, pMid, pTip, rBase, rMid, rTip, isPalmFacing, isCurled));
  dom.setAttr(dn.prox, 'fill', fill);
  dom.setAttr(dn.prox, 'stroke', strokeCol);

  // Hide legacy overlapping distal capsule & round joint cap to preserve seamless organic contour
  dom.setAttr(dn.dist, 'display', 'none');
  dom.setAttr(dn.joint, 'display', 'none');

  const dx = pTip.x - pBase.x;
  const dy = pTip.y - pBase.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const creaseHalf = rMid * 0.52;
  if (!isCurled && len > 5) {
    dom.setAttr(dn.crease, 'display', '');
    dom.setAttr(dn.crease, 'x1', f1(pMid.x - nx * creaseHalf));
    dom.setAttr(dn.crease, 'y1', f1(pMid.y - ny * creaseHalf));
    dom.setAttr(dn.crease, 'x2', f1(pMid.x + nx * creaseHalf));
    dom.setAttr(dn.crease, 'y2', f1(pMid.y + ny * creaseHalf));
    dom.setAttr(dn.crease, 'stroke', strokeCol);
    dom.setAttr(dn.crease, 'opacity', isPalmFacing ? '0.26' : '0.18');
  } else {
    dom.setAttr(dn.crease, 'display', 'none');
  }
  if (!isCurled && !isPalmFacing && len > 5.5) {
    const ux = dx / len;
    const uy = dy / len;
    const nailX = pTip.x - ux * (rTip * 0.28);
    const nailY = pTip.y - uy * (rTip * 0.28);
    const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
    dom.setAttr(dn.nail, 'display', '');
    dom.setAttr(dn.nail, 'cx', f1(nailX));
    dom.setAttr(dn.nail, 'cy', f1(nailY));
    dom.setAttr(dn.nail, 'rx', f1(rTip * 0.62));
    dom.setAttr(dn.nail, 'ry', f1(rTip * 0.44));
    dom.setAttr(dn.nail, 'stroke', strokeCol);
    if (typeof SVGElement !== 'undefined' && dn.nail instanceof SVGElement && dn.nail.style) {
      dom.setStyle(dn.nail, 'transformBox', 'fill-box');
      dom.setStyle(dn.nail, 'transformOrigin', 'center');
      dom.setStyle(dn.nail, 'willChange', 'transform');
      dom.setStyle(dn.nail, 'transform', `rotate(${f1(angle)}deg)`);
    } else {
      dom.setAttr(dn.nail, 'transform', `rotate(${f1(angle)} ${f1(nailX)} ${f1(nailY)})`);
    }
    dom.setAttr(dn.pad, 'display', 'none');
  } else if (!isCurled && isPalmFacing && len > 5.5) {
    dom.setAttr(dn.nail, 'display', 'none');
    dom.setAttr(dn.pad, 'display', '');
    dom.setAttr(dn.pad, 'cx', f1(pTip.x));
    dom.setAttr(dn.pad, 'cy', f1(pTip.y));
    dom.setAttr(dn.pad, 'r', f1(rTip * 0.48));
  } else {
    dom.setAttr(dn.nail, 'display', 'none');
    dom.setAttr(dn.pad, 'display', 'none');
  }

  if (guide) {
    dom.setAttr(dn.guideOuter, 'display', '');
    dom.setAttr(dn.guideOuter, 'cx', f1(pTip.x));
    dom.setAttr(dn.guideOuter, 'cy', f1(pTip.y));
    dom.setAttr(dn.guideOuter, 'r', f1(guide.outerR));
    dom.setAttr(dn.guideOuter, 'fill', guide.color);
    dom.setAttr(dn.guideOuter, 'fill-opacity', guide.opacity);
    dom.setAttr(dn.guideOuter, 'filter', guide.glow ? 'url(#bsl-glow)' : 'none');

    if (guide.innerR > 0) {
      dom.setAttr(dn.guideInner, 'display', '');
      dom.setAttr(dn.guideInner, 'cx', f1(pTip.x));
      dom.setAttr(dn.guideInner, 'cy', f1(pTip.y));
      dom.setAttr(dn.guideInner, 'r', f1(guide.innerR));
    } else {
      dom.setAttr(dn.guideInner, 'display', 'none');
    }
  } else {
    dom.setAttr(dn.guideOuter, 'display', 'none');
    dom.setAttr(dn.guideInner, 'display', 'none');
  }
}

export function reorderHandDigits(
  pool: RetainedHandPool,
  backIndices: number[],
  frontIndices: number[]
): void {
  const key = `${backIndices.join(',')}|${frontIndices.join(',')}`;
  if (key === pool.lastOrderKey) return;
  pool.lastOrderKey = key;
  for (const idx of backIndices) {
    pool.backDigits.appendChild(pool.digits[idx].group);
  }
  for (const idx of frontIndices) {
    pool.frontDigits.appendChild(pool.digits[idx].group);
  }
}

export function renderBlendedHandIntoPool(
  dom: BslDomMutator,
  pool: RetainedHandPool,
  solved: BslBlendedHandKinematics,
  elbow3D: Point3D,
  mirrorX: boolean,
  cam: BslRetainedFrameParams['cam'],
  ox: number,
  oy: number
): number {
  const m = (p: Point3D): Point3D => (mirrorX ? { x: -p.x, y: p.y, z: p.z } : p);

  const w3D = m(solved.wrist);
  const kIdx3D = m(solved.knuckleIndex);
  const tIdx3D = m(solved.tipIndex);
  const rawKMid = m(solved.kMid);
  const rawKRing = m(solved.kRing);
  const rawKPinky = m(solved.kPinky);
  const rawThumbBase = m(solved.thumbBase);
  const rawThumbKnuckle = m(solved.thumbKnuckle);
  const thumbTip3D = m(solved.thumbTip);

  const isSpreadShape = solved.shape === 'spread' || solved.shape === 'flat-spread';
  const isClosedBlade = solved.shape === 'flat-closed' || solved.shape === 'flat';
  // Human knuckle span (~12-14 units relative to 42px face width) instead of oversized 20+ unit splay
  const SPREAD = isSpreadShape ? 0.5 : 0.41;
  const kMid3D = lerpRaw3D(kIdx3D, rawKMid, SPREAD);
  const kRing3D = lerpRaw3D(kIdx3D, rawKRing, SPREAD);
  const kPinky3D = lerpRaw3D(kIdx3D, rawKPinky, SPREAD);

  const knuckleCenter3D = lerpRaw3D(kIdx3D, kRing3D, 0.5);
  const palmCenter3D = lerpRaw3D(w3D, knuckleCenter3D, 0.54);

  // Compressed local palm axis (wrist -> knuckle center) & unit palm normal
  const pAxisRaw = sub3D(knuckleCenter3D, w3D);
  const palmLen = Math.hypot(pAxisRaw.x, pAxisRaw.y, pAxisRaw.z) || 15;
  const palmAxisX = pAxisRaw.x / palmLen;
  const palmAxisY = pAxisRaw.y / palmLen;
  const palmAxisZ = pAxisRaw.z / palmLen;

  const nVecRaw = m(solved.palmNormal || { x: 0, y: 0, z: 1 });
  const nVecLen = Math.hypot(nVecRaw.x, nVecRaw.y, nVecRaw.z) || 1;
  const nVec: Point3D = {
    x: nVecRaw.x / nVecLen,
    y: nVecRaw.y / nVecLen,
    z: nVecRaw.z / nVecLen,
  };

  // Refine thumb articulation inside the compressed palm frame:
  // Tucked-thumb shapes (point, fist, v, etc.) fold cleanly across the palmar side of curled fingers,
  // flat blades rest softly along the radial palm edge, and open shapes preserve full thumb extension.
  const isTuckedThumbShape =
    solved.shape === 'point' ||
    solved.shape === 'fist' ||
    solved.shape === 'v' ||
    solved.shape === 'asl-i' ||
    solved.shape === 'asl-r';
  const thumbBase3D = lerpRaw3D(w3D, rawThumbBase, isTuckedThumbShape ? 0.54 : 0.66);
  let thumbKnuckle3D: Point3D;
  let normThumbTip3D: Point3D;
  if (isTuckedThumbShape) {
    const baseToIdx = lerpRaw3D(thumbBase3D, kIdx3D, 0.56);
    thumbKnuckle3D = {
      x: baseToIdx.x + nVec.x * 2.6,
      y: baseToIdx.y + nVec.y * 2.6,
      z: baseToIdx.z + nVec.z * 2.6,
    };
    const tuckAnchor = lerpRaw3D(kIdx3D, kMid3D, 0.72);
    normThumbTip3D = {
      x: tuckAnchor.x - palmAxisX * 2.8 + nVec.x * 5.2,
      y: tuckAnchor.y - palmAxisY * 2.8 + nVec.y * 5.2,
      z: tuckAnchor.z - palmAxisZ * 2.8 + nVec.z * 5.2,
    };
  } else if (isClosedBlade) {
    const baseToIdx = lerpRaw3D(thumbBase3D, kIdx3D, 0.58);
    thumbKnuckle3D = {
      x: baseToIdx.x + (thumbBase3D.x - kIdx3D.x) * 0.14 + nVec.x * 1.4,
      y: baseToIdx.y + (thumbBase3D.y - kIdx3D.y) * 0.14 + nVec.y * 1.4,
      z: baseToIdx.z + (thumbBase3D.z - kIdx3D.z) * 0.14 + nVec.z * 1.4,
    };
    normThumbTip3D = {
      x: kIdx3D.x - palmAxisX * 1.2 + (thumbBase3D.x - kIdx3D.x) * 0.18 + nVec.x * 2.0,
      y: kIdx3D.y - palmAxisY * 1.2 + (thumbBase3D.y - kIdx3D.y) * 0.18 + nVec.y * 2.0,
      z: kIdx3D.z - palmAxisZ * 1.2 + (thumbBase3D.z - kIdx3D.z) * 0.18 + nVec.z * 2.0,
    };
  } else {
    thumbKnuckle3D = lerpRaw3D(thumbBase3D, rawThumbKnuckle, 0.78);
    normThumbTip3D = lerpRaw3D(thumbKnuckle3D, thumbTip3D, isSpreadShape ? 0.88 : 0.78);
  }

  const [curlIdx, curlMid, curlRing, curlPinky] = solved.fingerCurl;
  const [curveIdx, curveMid, curveRing, curvePinky] = solved.fingerCurve;

  const rawTMid = m(solved.tipMid);
  const rawTRing = m(solved.tipRing);
  const rawTPinky = m(solved.tipPinky);

  // Smooth continuous blend between extended and curled fingertip targets in the compressed hand frame
  const blendFingerTip = (
    rawT: Point3D,
    k3D: Point3D,
    rawK: Point3D,
    curl: number,
    lengthScale: number
  ): Point3D => {
    const extRaw = add3D(rawT, sub3D(k3D, rawK));
    const extTip = isClosedBlade
      ? lerpRaw3D(k3D, extRaw, lengthScale)
      : lerpRaw3D(k3D, extRaw, Math.min(1, lengthScale + 0.08));
    if (curl <= 0.005) return extTip;
    // Tuck curled fingertip cleanly back into the palm crease along its own compressed knuckle lane
    const curledTip: Point3D = {
      x: k3D.x - palmAxisX * (palmLen * 0.42) + nVec.x * 4.4,
      y: k3D.y - palmAxisY * (palmLen * 0.42) + nVec.y * 4.4,
      z: k3D.z - palmAxisZ * (palmLen * 0.42) + nVec.z * 4.4,
    };
    if (curl >= 0.995) return curledTip;
    return lerpRaw3D(extTip, curledTip, curl);
  };

  const tIdxFinal3D =
    curlIdx <= 0.005
      ? tIdx3D
      : lerpRaw3D(
          tIdx3D,
          {
            x: kIdx3D.x - palmAxisX * (palmLen * 0.42) + nVec.x * 4.4,
            y: kIdx3D.y - palmAxisY * (palmLen * 0.42) + nVec.y * 4.4,
            z: kIdx3D.z - palmAxisZ * (palmLen * 0.42) + nVec.z * 4.4,
          },
          curlIdx
        );
  const tMid3D = blendFingerTip(rawTMid, kMid3D, rawKMid, curlMid, 0.76);
  const tRing3D = blendFingerTip(rawTRing, kRing3D, rawKRing, curlRing, 0.74);
  const tPinky3D = blendFingerTip(rawTPinky, kPinky3D, rawKPinky, curlPinky, 0.72);

  const pPalmCenter = project3DToSvg(palmCenter3D, cam, ox, oy);
  const pNormalTip = project3DToSvg(
    { x: palmCenter3D.x + nVec.x * 10, y: palmCenter3D.y + nVec.y * 10, z: palmCenter3D.z + nVec.z * 10 },
    cam,
    ox,
    oy
  );
  const isPalmFacing = pNormalTip.depth < pPalmCenter.depth;

  const computePip3D = (knuckle: Point3D, tip: Point3D, curl: number, curve: number): Point3D => {
    const midFrac = 0.54 - 0.04 * curve;
    const baseMid = lerpRaw3D(knuckle, tip, midFrac);
    const dorsalLift = 1.1 + 4.4 * curve * (1 - 0.5 * curl);
    const extPip: Point3D = {
      x: baseMid.x - nVec.x * dorsalLift,
      y: baseMid.y - nVec.y * dorsalLift,
      z: baseMid.z - nVec.z * dorsalLift,
    };
    if (curl <= 0.005) return extPip;
    // Compact rounded closed-fist PIP knuckle slightly forward of MCP before folding palmarly
    const curledPip: Point3D = {
      x: knuckle.x + palmAxisX * 2.8 + nVec.x * 1.3,
      y: knuckle.y + palmAxisY * 2.8 + nVec.y * 1.3,
      z: knuckle.z + palmAxisZ * 2.8 + nVec.z * 1.3,
    };
    if (curl >= 0.995) return curledPip;
    return lerpRaw3D(extPip, curledPip, curl);
  };

  const pipIdx3D = computePip3D(kIdx3D, tIdxFinal3D, curlIdx, curveIdx);
  const pipMid3D = computePip3D(kMid3D, tMid3D, curlMid, curveMid);
  const pipRing3D = computePip3D(kRing3D, tRing3D, curlRing, curveRing);
  const pipPinky3D = computePip3D(kPinky3D, tPinky3D, curlPinky, curvePinky);

  const pElbow = project3DToSvg(elbow3D, cam, ox, oy);
  const pWrist = project3DToSvg(w3D, cam, ox, oy);
  const pThumbBase = project3DToSvg(thumbBase3D, cam, ox, oy);
  const pThumbKnuckle = project3DToSvg(thumbKnuckle3D, cam, ox, oy);
  const pThumbTip = project3DToSvg(normThumbTip3D, cam, ox, oy);

  const pKIdx = project3DToSvg(kIdx3D, cam, ox, oy);
  const pKMid = project3DToSvg(kMid3D, cam, ox, oy);
  const pKRing = project3DToSvg(kRing3D, cam, ox, oy);
  const pKPinky = project3DToSvg(kPinky3D, cam, ox, oy);

  const pPipIdx = project3DToSvg(pipIdx3D, cam, ox, oy);
  const pPipMid = project3DToSvg(pipMid3D, cam, ox, oy);
  const pPipRing = project3DToSvg(pipRing3D, cam, ox, oy);
  const pPipPinky = project3DToSvg(pipPinky3D, cam, ox, oy);

  const pTIdx = project3DToSvg(tIdxFinal3D, cam, ox, oy);
  const pTMid = project3DToSvg(tMid3D, cam, ox, oy);
  const pTRing = project3DToSvg(tRing3D, cam, ox, oy);
  const pTPinky = project3DToSvg(tPinky3D, cam, ox, oy);

  const s = clampScale(pPalmCenter.scale);
  const palmGrad = isPalmFacing ? 'bsl-hand-palm' : 'bsl-hand-back';
  const strokeCol = isPalmFacing ? '#c48356' : '#b27045';

  updateForearm(dom, pool, pElbow, pWrist, s);
  updatePalm(
    dom,
    pool,
    pWrist,
    pThumbBase,
    pKIdx,
    pKMid,
    pKRing,
    pKPinky,
    pPalmCenter,
    s,
    isPalmFacing,
    palmGrad,
    strokeCol
  );

  const fingerSpecs = [
    { idx: 0, base: pKIdx, mid: pPipIdx, tip: pTIdx, rB: 2.18 * s, rM: 1.9 * s, rT: 1.56 * s, curl: curlIdx },
    { idx: 1, base: pKMid, mid: pPipMid, tip: pTMid, rB: 2.2 * s, rM: 1.92 * s, rT: 1.58 * s, curl: curlMid },
    { idx: 2, base: pKRing, mid: pPipRing, tip: pTRing, rB: 2.02 * s, rM: 1.76 * s, rT: 1.46 * s, curl: curlRing },
    { idx: 3, base: pKPinky, mid: pPipPinky, tip: pTPinky, rB: 1.76 * s, rM: 1.52 * s, rT: 1.28 * s, curl: curlPinky },
  ];

  const backList: { idx: number; depth: number }[] = [];
  const frontList: { idx: number; depth: number }[] = [];

  for (const fg of fingerSpecs) {
    updateDigit(
      dom,
      pool.digits[fg.idx],
      fg.base,
      fg.mid,
      fg.tip,
      fg.rB,
      fg.rM,
      fg.rT,
      palmGrad,
      strokeCol,
      isPalmFacing,
      fg.curl,
      null
    );
    const avgDepth = (fg.mid.depth + fg.tip.depth) * 0.5;
    if (fg.curl >= 0.5) {
      if (isPalmFacing) frontList.push({ idx: fg.idx, depth: avgDepth });
      else backList.push({ idx: fg.idx, depth: avgDepth });
    } else if (avgDepth > pPalmCenter.depth + 2) {
      backList.push({ idx: fg.idx, depth: avgDepth });
    } else {
      frontList.push({ idx: fg.idx, depth: avgDepth });
    }
  }

  // Thumb (digit slot 4)
  updateDigit(
    dom,
    pool.digits[4],
    pThumbBase,
    pThumbKnuckle,
    pThumbTip,
    2.45 * s,
    2.08 * s,
    1.72 * s,
    palmGrad,
    strokeCol,
    isPalmFacing,
    0,
    null
  );
  const thumbDepth = (pThumbKnuckle.depth + pThumbTip.depth) * 0.5;
  if (isPalmFacing || thumbDepth <= pPalmCenter.depth + 2) {
    frontList.push({ idx: 4, depth: thumbDepth - 1 });
  } else {
    backList.push({ idx: 4, depth: thumbDepth });
  }

  backList.sort((a, b) => b.depth - a.depth);
  frontList.sort((a, b) => b.depth - a.depth);
  reorderHandDigits(
    pool,
    backList.map((d) => d.idx),
    frontList.map((d) => d.idx)
  );

  return pPalmCenter.depth;
}

export function computeBaseHandLayer(
  dom: BslDomMutator,
  pool: RetainedHandPool | null,
  params: BslRetainedFrameParams
): BaseHandLayerResult {
  const {
    cam,
    ox,
    oy,
    baseMode,
    prevShape,
    activeShape,
    prevPalm,
    activePalm,
    easeT,
    leftElbow3D,
    idleBreathY,
    targetPose,
    prevBaseWrist,
    prevBaseKnuckle,
    prevBasePalm,
    prevBaseTip,
  } = params;

  // 1. Bilateral Symmetrical Kinematics ('mirror')
  if (baseMode === 'mirror') {
    const targetMirrorWrist: Point3D = { x: -targetPose.targetWrist.x, y: targetPose.targetWrist.y + idleBreathY, z: targetPose.targetWrist.z };
    const targetMirrorKnuckle: Point3D = { x: -targetPose.targetKnuckle.x, y: targetPose.targetKnuckle.y + idleBreathY, z: targetPose.targetKnuckle.z };
    const targetMirrorTip: Point3D = { x: -targetPose.targetTip.x, y: targetPose.targetTip.y + idleBreathY, z: targetPose.targetTip.z };

    const mWrist = lerpRaw3D(prevBaseWrist, targetMirrorWrist, easeT);
    const mKnuckle = lerpRaw3D(prevBaseKnuckle, targetMirrorKnuckle, easeT);
    const mTip = lerpRaw3D(prevBaseTip, targetMirrorTip, easeT);
    const normM = normalizeHandSegmentPoints(mWrist, mKnuckle, mTip);

    const solvedDom = solveBlendedHandKinematics(
      { x: -normM.wrist.x, y: normM.wrist.y, z: normM.wrist.z },
      { x: -normM.knuckle.x, y: normM.knuckle.y, z: normM.knuckle.z },
      { x: -normM.tip.x, y: normM.tip.y, z: normM.tip.z },
      prevShape,
      activeShape,
      prevPalm,
      activePalm,
      easeT
    );

    const depth = pool
      ? renderBlendedHandIntoPool(dom, pool, solvedDom, leftElbow3D, true, cam, ox, oy)
      : 0;

    return {
      liveBaseForearm: { ...leftElbow3D },
      liveBaseWrist: normM.wrist,
      liveBaseKnuckle: { x: -solvedDom.knuckleIndex.x, y: solvedDom.knuckleIndex.y, z: solvedDom.knuckleIndex.z },
      liveBasePalm: { x: -solvedDom.palm.x, y: solvedDom.palm.y, z: solvedDom.palm.z },
      liveBaseTip: { x: -solvedDom.tipIndex.x, y: solvedDom.tipIndex.y, z: solvedDom.tipIndex.z },
      depth,
    };
  }

  // 2. BANZSL Two-Handed Manual Alphabet / Vowel Board ('vowel-board')
  if (baseMode === 'vowel-board') {
    const iWrist = lerpRaw3D(prevBaseWrist, BSL_BASE_HAND.wrist, easeT);
    const iPalm = lerpRaw3D(prevBasePalm, BSL_BASE_HAND.palm, easeT);
    const palmShiftX = iPalm.x - BSL_BASE_HAND.palm.x;
    const palmShiftY = iPalm.y - BSL_BASE_HAND.palm.y;
    const palmShiftZ = iPalm.z - BSL_BASE_HAND.palm.z;

    const pForearm = project3DToSvg(leftElbow3D, cam, ox, oy);
    const pWrist = project3DToSvg(iWrist, cam, ox, oy);
    const pPalm = project3DToSvg(iPalm, cam, ox, oy);
    const s = clampScale(pPalm.scale);

    const shiftedTips: Point3D[] = BSL_BASE_HAND.fingertips.map((tipPt) => ({
      x: tipPt.x + palmShiftX,
      y: tipPt.y + palmShiftY,
      z: tipPt.z + palmShiftZ,
    }));
    const knuckleAnchors3D: Point3D[] = [
      lerpRaw3D(iWrist, shiftedTips[0], 0.42),
      lerpRaw3D(iPalm, shiftedTips[1], 0.34),
      lerpRaw3D(iPalm, shiftedTips[2], 0.32),
      lerpRaw3D(iPalm, shiftedTips[3], 0.34),
      lerpRaw3D(iPalm, shiftedTips[4], 0.38),
    ];

    const pKnuckles = knuckleAnchors3D.map((pt) => project3DToSvg(pt, cam, ox, oy));
    const pTips = shiftedTips.map((pt) => project3DToSvg(pt, cam, ox, oy));
    const digitRadii: [number, number, number][] = [
      [2.8 * s, 2.35 * s, 2.0 * s],
      [2.45 * s, 2.1 * s, 1.8 * s],
      [2.45 * s, 2.1 * s, 1.8 * s],
      [2.25 * s, 1.95 * s, 1.65 * s],
      [1.95 * s, 1.7 * s, 1.45 * s],
    ];

    if (pool) {
      updateForearm(dom, pool, pForearm, pWrist, s);
      updatePalm(
        dom,
        pool,
        pWrist,
        pKnuckles[0],
        pKnuckles[1],
        pKnuckles[2],
        pKnuckles[3],
        pKnuckles[4],
        pPalm,
        s,
        true,
        'bsl-hand-palm',
        '#c98050'
      );
      for (let idx = 0; idx < 5; idx++) {
        const pBase = pKnuckles[idx];
        const pTip = pTips[idx];
        const pMid: Projected2D = {
          x: (pBase.x + pTip.x) * 0.5,
          y: (pBase.y + pTip.y) * 0.5,
          scale: pTip.scale,
          depth: (pBase.depth + pTip.depth) * 0.5,
        };
        const [rB, rM, rT] = digitRadii[idx];
        const isTarget = Boolean(targetPose.isVowel && targetPose.activeVowelIndex === idx);
        const vowelGuide = targetPose.isWholeWordSign
          ? null
          : {
              outerR: isTarget ? 4.6 * s : 2.9 * s,
              innerR: isTarget ? 1.6 * s : 1.0 * s,
              color: isTarget ? '#f59e0b' : '#38bdf8',
              opacity: isTarget ? '0.92' : '0.78',
              glow: isTarget,
            };
        updateDigit(
          dom,
          pool.digits[idx],
          pBase,
          pMid,
          pTip,
          rB,
          rM,
          rT,
          'bsl-hand-palm',
          '#c98050',
          true,
          0,
          vowelGuide
        );
      }
      reorderHandDigits(pool, [], [0, 1, 2, 3, 4]);
    }

    return {
      liveBaseForearm: { ...leftElbow3D },
      liveBaseWrist: iWrist,
      liveBaseKnuckle: { x: iPalm.x, y: iPalm.y - 12, z: iPalm.z + 2 },
      liveBasePalm: iPalm,
      liveBaseTip: {
        x: BSL_BASE_HAND.fingertips[2].x + palmShiftX,
        y: BSL_BASE_HAND.fingertips[2].y + palmShiftY,
        z: BSL_BASE_HAND.fingertips[2].z + palmShiftZ,
      },
      depth: pPalm.depth,
    };
  }

  // 3. Base Workbench Anchor ('base-hold')
  if (baseMode === 'base-hold') {
    const targetWrist: Point3D = { x: -58, y: 52, z: 10 };
    const targetPalm: Point3D = { x: -42, y: 36, z: 15 };
    const targetTip: Point3D = { x: -22, y: 33, z: 16 };

    const baseWrist = lerpRaw3D(prevBaseWrist, targetWrist, easeT);
    const baseHoldAnchor = lerpRaw3D(prevBasePalm, targetPalm, easeT);
    const baseTip = lerpRaw3D(prevBaseTip, targetTip, easeT);

    const solvedHold = solveBlendedHandKinematics(
      { x: -baseWrist.x, y: baseWrist.y, z: baseWrist.z },
      { x: -baseHoldAnchor.x, y: baseHoldAnchor.y, z: baseHoldAnchor.z },
      { x: -baseTip.x, y: baseTip.y, z: baseTip.z },
      'flat-closed',
      'flat-closed',
      'up',
      'up',
      1
    );
    const depth = pool
      ? renderBlendedHandIntoPool(dom, pool, solvedHold, leftElbow3D, true, cam, ox, oy)
      : 0;

    return {
      liveBaseForearm: { ...leftElbow3D },
      liveBaseWrist: baseWrist,
      liveBaseKnuckle: baseHoldAnchor,
      liveBasePalm: baseHoldAnchor,
      liveBaseTip: baseTip,
      depth,
    };
  }

  // 3a. Articulated non-dominant hand override ('override' without a Level 6 discourse buoy)
  if (baseMode === 'override' && !targetPose.buoy) {
    const ov = targetPose.baseHandOverride;
    const basePalmPos: Point3D = ov?.palm || {
      x: BSL_BASE_HAND.palm.x + (ov?.shiftX || 0),
      y: BSL_BASE_HAND.palm.y + (ov?.shiftY || 0),
      z: BSL_BASE_HAND.palm.z + (ov?.shiftZ || 10),
    };
    const targetWrist: Point3D = ov?.wrist || {
      x: basePalmPos.x - 20,
      y: basePalmPos.y + 30,
      z: basePalmPos.z - 10,
    };
    const targetKnuckle: Point3D = ov?.knuckle || basePalmPos;
    const targetTip: Point3D = ov?.tip || {
      x: targetKnuckle.x + 18,
      y: targetKnuckle.y - 22,
      z: targetKnuckle.z + 8,
    };

    const bWrist = lerpRaw3D(prevBaseWrist, targetWrist, easeT);
    const bKnuckle = lerpRaw3D(prevBaseKnuckle, targetKnuckle, easeT);
    const bTip = lerpRaw3D(prevBaseTip, targetTip, easeT);
    const normB = normalizeHandSegmentPoints(bWrist, bKnuckle, bTip);

    const bilateralShapes: BslHandShape[] = ['c-shape', 'claw', 'fist', 'flat', 'flat-closed', 'spread'];
    const baseShape: BslHandShape =
      ov?.shape || (bilateralShapes.includes(activeShape) ? activeShape : 'flat-closed');
    const basePalmOri: BslPalmOrientation =
      ov?.palmOri || (ov?.shape ? activePalm : bilateralShapes.includes(activeShape) ? activePalm : 'up');

    const solvedBase = solveBlendedHandKinematics(
      { x: -normB.wrist.x, y: normB.wrist.y, z: normB.wrist.z },
      { x: -normB.knuckle.x, y: normB.knuckle.y, z: normB.knuckle.z },
      { x: -normB.tip.x, y: normB.tip.y, z: normB.tip.z },
      prevShape,
      baseShape,
      prevPalm,
      basePalmOri,
      easeT
    );
    const depth = pool
      ? renderBlendedHandIntoPool(dom, pool, solvedBase, leftElbow3D, true, cam, ox, oy)
      : 0;

    return {
      liveBaseForearm: { ...leftElbow3D },
      liveBaseWrist: normB.wrist,
      liveBaseKnuckle: { x: -solvedBase.knuckleIndex.x, y: solvedBase.knuckleIndex.y, z: solvedBase.knuckleIndex.z },
      liveBasePalm: { x: -solvedBase.palm.x, y: solvedBase.palm.y, z: solvedBase.palm.z },
      liveBaseTip: { x: -solvedBase.tipIndex.x, y: solvedBase.tipIndex.y, z: solvedBase.tipIndex.z },
      depth,
    };
  }

  // 3b. Level 6 Discourse Buoys ('buoy-list', 'buoy-pointer', or 'override' with explicit buoy)
  if (baseMode === 'override' || baseMode === 'buoy-list' || baseMode === 'buoy-pointer') {
    const ov = targetPose.baseHandOverride;
    const targetPalm: Point3D = ov?.palm || {
      x: BSL_BASE_HAND.palm.x + (ov?.shiftX || 0),
      y: BSL_BASE_HAND.palm.y + (ov?.shiftY || 0),
      z: BSL_BASE_HAND.palm.z + (ov?.shiftZ || 10),
    };
    const targetWrist: Point3D = ov?.wrist || {
      x: targetPalm.x - 16,
      y: targetPalm.y + 28,
      z: targetPalm.z - 8,
    };

    const anchorWrist = lerpRaw3D(prevBaseWrist, targetWrist, easeT);
    const anchorPalm = lerpRaw3D(prevBasePalm, targetPalm, easeT);

    const pF = project3DToSvg(leftElbow3D, cam, ox, oy);
    const pW = project3DToSvg(anchorWrist, cam, ox, oy);
    const pP = project3DToSvg(anchorPalm, cam, ox, oy);
    const s = clampScale(pP.scale);

    const kPts3D: Point3D[] = [
      { x: anchorPalm.x - 11, y: anchorPalm.y - 6, z: anchorPalm.z + 3 },
      { x: anchorPalm.x - 4, y: anchorPalm.y - 9, z: anchorPalm.z + 4 },
      { x: anchorPalm.x + 3, y: anchorPalm.y - 8, z: anchorPalm.z + 4 },
      { x: anchorPalm.x + 10, y: anchorPalm.y - 5, z: anchorPalm.z + 3 },
    ];
    const thumbBase3D: Point3D = { x: anchorPalm.x - 13, y: anchorPalm.y + 5, z: anchorPalm.z + 2 };
    const pThumbBase = project3DToSvg(thumbBase3D, cam, ox, oy);
    const pKs = kPts3D.map((pt) => project3DToSvg(pt, cam, ox, oy));
    const buoyCount = baseMode === 'buoy-pointer' ? 1 : Math.min(4, targetPose.buoy?.count || 3);

    if (pool) {
      updateForearm(dom, pool, pF, pW, s);
      updatePalm(
        dom,
        pool,
        pW,
        pThumbBase,
        pKs[0],
        pKs[1],
        pKs[2],
        pKs[3],
        pP,
        s,
        true,
        'bsl-hand-palm',
        '#c98050'
      );
      for (let d = 0; d < 4; d++) {
        const extended = d < buoyCount;
        const tip3D: Point3D = extended
          ? { x: kPts3D[d].x + (d - 1.5) * 2.5, y: kPts3D[d].y - 20, z: kPts3D[d].z + 3 }
          : { x: kPts3D[d].x, y: anchorPalm.y + 3, z: anchorPalm.z + 5 };
        const mid3D = lerpRaw3D(kPts3D[d], tip3D, 0.52);
        const pMid = project3DToSvg(mid3D, cam, ox, oy);
        const pTip = project3DToSvg(tip3D, cam, ox, oy);
        updateDigit(
          dom,
          pool.digits[d],
          pKs[d],
          pMid,
          pTip,
          (2.3 - d * 0.12) * s,
          (2.0 - d * 0.1) * s,
          (1.65 - d * 0.08) * s,
          'bsl-hand-palm',
          '#c98050',
          true,
          extended ? 0 : 1,
          extended
            ? { outerR: 2.2 * s, innerR: 0, color: '#38bdf8', opacity: '0.92', glow: false }
            : null
        );
      }
      // Hide unused 5th slot in buoy layout
      dom.setAttr(pool.digits[4].group, 'display', 'none');
      reorderHandDigits(pool, [], [0, 1, 2, 3, 4]);
    }

    return {
      liveBaseForearm: { ...leftElbow3D },
      liveBaseWrist: anchorWrist,
      liveBaseKnuckle: anchorPalm,
      liveBasePalm: anchorPalm,
      liveBaseTip: { x: anchorPalm.x, y: anchorPalm.y - 26, z: anchorPalm.z + 6 },
      depth: pP.depth,
    };
  }

  // 4. Symmetrical 5-Finger Ready Rest Posture ('rest')
  const targetRestWrist: Point3D = { x: -DOMINANT_REST_WRIST.x, y: DOMINANT_REST_WRIST.y + idleBreathY, z: DOMINANT_REST_WRIST.z };
  const targetRestKnuckle: Point3D = { x: -DOMINANT_REST_KNUCKLE.x, y: DOMINANT_REST_KNUCKLE.y + idleBreathY, z: DOMINANT_REST_KNUCKLE.z };
  const targetRestTip: Point3D = { x: -DOMINANT_REST_POSE.x, y: DOMINANT_REST_POSE.y + idleBreathY, z: DOMINANT_REST_POSE.z };

  const baseWrist = lerpRaw3D(prevBaseWrist, targetRestWrist, easeT);
  const baseKnuckle = lerpRaw3D(prevBaseKnuckle, targetRestKnuckle, easeT);
  const baseTip = lerpRaw3D(prevBaseTip, targetRestTip, easeT);

  const solvedMirror = solveBlendedHandKinematics(
    { x: -baseWrist.x, y: baseWrist.y, z: baseWrist.z },
    { x: -baseKnuckle.x, y: baseKnuckle.y, z: baseKnuckle.z },
    { x: -baseTip.x, y: baseTip.y, z: baseTip.z },
    'flat-closed',
    'flat-closed',
    'in',
    'in',
    1
  );

  const depth = pool
    ? renderBlendedHandIntoPool(dom, pool, solvedMirror, leftElbow3D, true, cam, ox, oy)
    : 0;

  return {
    liveBaseForearm: { ...leftElbow3D },
    liveBaseWrist: baseWrist,
    liveBaseKnuckle: baseKnuckle,
    liveBasePalm: { x: -solvedMirror.palm.x, y: solvedMirror.palm.y, z: solvedMirror.palm.z },
    liveBaseTip: baseTip,
    depth,
  };
}
