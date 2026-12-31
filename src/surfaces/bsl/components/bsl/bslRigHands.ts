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
  clampScale,
  f1,
  lerpRaw3D,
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
  const rElbow = 6.1 * scale;
  const rWrist = 4.4 * scale;
  const dx = pWrist.x - pElbow.x;
  const dy = pWrist.y - pElbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cuffX = pElbow.x + (dx / len) * (3.2 * scale);
  const cuffY = pElbow.y + (dy / len) * (3.2 * scale);

  dom.setAttr(pool.forearm, 'd', buildCapsulePathD(pElbow.x, pElbow.y, rElbow, pWrist.x, pWrist.y, rWrist));
  dom.setAttr(pool.cuff, 'x1', f1(cuffX + nx * rElbow * 0.92));
  dom.setAttr(pool.cuff, 'y1', f1(cuffY + ny * rElbow * 0.92));
  dom.setAttr(pool.cuff, 'x2', f1(cuffX - nx * rElbow * 0.92));
  dom.setAttr(pool.cuff, 'y2', f1(cuffY - ny * rElbow * 0.92));
  dom.setAttr(pool.cuff, 'stroke-width', f1(2.2 * scale));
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

  const wristHalf = 4.3 * scale;
  const wThumbX = pWrist.x - px * wristHalf;
  const wThumbY = pWrist.y - py * wristHalf;
  const wPinkyX = pWrist.x + px * wristHalf;
  const wPinkyY = pWrist.y + py * wristHalf;

  const thenarX = (wThumbX + pThumbBase.x) * 0.5 - px * (2.3 * scale);
  const thenarY = (wThumbY + pThumbBase.y) * 0.5 - py * (2.3 * scale);
  const heelPinkyX = wPinkyX + (pKPinky.x - wPinkyX) * 0.45 + px * (2.6 * scale);
  const heelPinkyY = wPinkyY + (pKPinky.y - wPinkyY) * 0.45 + py * (2.6 * scale);
  const thumbWebX = pThumbBase.x + (pKIdx.x - pThumbBase.x) * 0.55 - px * (0.9 * scale);
  const thumbWebY = pThumbBase.y + (pKIdx.y - pThumbBase.y) * 0.55 - py * (0.9 * scale);

  const palmPath = `M ${f1(wThumbX)} ${f1(wThumbY)} Q ${f1(thenarX)} ${f1(thenarY)} ${f1(pThumbBase.x)} ${f1(pThumbBase.y)} Q ${f1(thumbWebX)} ${f1(thumbWebY)} ${f1(pKIdx.x)} ${f1(pKIdx.y)} L ${f1(pKMid.x)} ${f1(pKMid.y)} L ${f1(pKRing.x)} ${f1(pKRing.y)} L ${f1(pKPinky.x)} ${f1(pKPinky.y)} Q ${f1(heelPinkyX)} ${f1(heelPinkyY)} ${f1(wPinkyX)} ${f1(wPinkyY)} Z`;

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
    const thenarArcCtrlX = pPalmCenter.x - px * (1.2 * scale);
    const thenarArcCtrlY = pPalmCenter.y - py * (1.2 * scale);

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
    const knR = 1.65 * scale;
    const pts = [pKIdx, pKMid, pKRing, pKPinky];
    const scales = [1, 1, 0.9, 0.8];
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
  dom.setAttr(dn.prox, 'd', buildCapsulePathD(pBase.x, pBase.y, rBase, pMid.x, pMid.y, rMid));
  dom.setAttr(dn.prox, 'fill', fill);
  dom.setAttr(dn.prox, 'stroke', strokeCol);

  dom.setAttr(dn.dist, 'd', buildCapsulePathD(pMid.x, pMid.y, rMid, pTip.x, pTip.y, rTip));
  dom.setAttr(dn.dist, 'fill', fill);
  dom.setAttr(dn.dist, 'stroke', strokeCol);

  dom.setAttr(dn.joint, 'cx', f1(pMid.x));
  dom.setAttr(dn.joint, 'cy', f1(pMid.y));
  dom.setAttr(dn.joint, 'r', f1(rMid * 0.86));
  dom.setAttr(dn.joint, 'fill', fill);

  const dx = pTip.x - pBase.x;
  const dy = pTip.y - pBase.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const creaseHalf = rMid * 0.62;
  dom.setAttr(dn.crease, 'x1', f1(pMid.x - nx * creaseHalf));
  dom.setAttr(dn.crease, 'y1', f1(pMid.y - ny * creaseHalf));
  dom.setAttr(dn.crease, 'x2', f1(pMid.x + nx * creaseHalf));
  dom.setAttr(dn.crease, 'y2', f1(pMid.y + ny * creaseHalf));
  dom.setAttr(dn.crease, 'stroke', strokeCol);
  dom.setAttr(dn.crease, 'opacity', isPalmFacing ? '0.45' : '0.32');

  const isCurled = curlAmount >= 0.65;
  if (!isCurled && !isPalmFacing && len > 4) {
    const ux = dx / len;
    const uy = dy / len;
    const nailX = pTip.x - ux * (rTip * 0.25);
    const nailY = pTip.y - uy * (rTip * 0.25);
    const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
    dom.setAttr(dn.nail, 'display', '');
    dom.setAttr(dn.nail, 'cx', f1(nailX));
    dom.setAttr(dn.nail, 'cy', f1(nailY));
    dom.setAttr(dn.nail, 'rx', f1(rTip * 0.68));
    dom.setAttr(dn.nail, 'ry', f1(rTip * 0.48));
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
  } else if (!isCurled && isPalmFacing) {
    dom.setAttr(dn.nail, 'display', 'none');
    dom.setAttr(dn.pad, 'display', '');
    dom.setAttr(dn.pad, 'cx', f1(pTip.x));
    dom.setAttr(dn.pad, 'cy', f1(pTip.y));
    dom.setAttr(dn.pad, 'r', f1(rTip * 0.52));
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

  const SPREAD = 0.58;
  const kMid3D = lerpRaw3D(kIdx3D, rawKMid, SPREAD);
  const kRing3D = lerpRaw3D(kIdx3D, rawKRing, SPREAD);
  const kPinky3D = lerpRaw3D(kIdx3D, rawKPinky, SPREAD);

  const knuckleCenter3D = lerpRaw3D(kIdx3D, kRing3D, 0.52);
  const palmCenter3D = lerpRaw3D(w3D, knuckleCenter3D, 0.52);
  const thumbBase3D = lerpRaw3D(w3D, rawThumbBase, 0.74);
  const thumbKnuckle3D = lerpRaw3D(thumbBase3D, rawThumbKnuckle, 0.86);

  const [curlIdx, curlMid, curlRing, curlPinky] = solved.fingerCurl;
  const [curveIdx, curveMid, curveRing, curvePinky] = solved.fingerCurve;

  const rawTMid = m(solved.tipMid);
  const rawTRing = m(solved.tipRing);
  const rawTPinky = m(solved.tipPinky);

  // Smooth continuous blend between extended and curled fingertip targets (no binary snap!)
  const blendFingerTip = (rawT: Point3D, k3D: Point3D, rawK: Point3D, curl: number): Point3D => {
    const extTip = add3D(rawT, sub3D(k3D, rawK));
    if (curl <= 0.005) return extTip;
    const curledTip = lerpRaw3D(palmCenter3D, rawT, 0.72);
    if (curl >= 0.995) return curledTip;
    return lerpRaw3D(extTip, curledTip, curl);
  };

  const tMid3D = blendFingerTip(rawTMid, kMid3D, rawKMid, curlMid);
  const tRing3D = blendFingerTip(rawTRing, kRing3D, rawKRing, curlRing);
  const tPinky3D = blendFingerTip(rawTPinky, kPinky3D, rawKPinky, curlPinky);

  const nVec = m(solved.palmNormal || { x: 0, y: 0, z: 1 });
  const pPalmCenter = project3DToSvg(palmCenter3D, cam, ox, oy);
  const pNormalTip = project3DToSvg(
    { x: palmCenter3D.x + nVec.x * 10, y: palmCenter3D.y + nVec.y * 10, z: palmCenter3D.z + nVec.z * 10 },
    cam,
    ox,
    oy
  );
  const isPalmFacing = pNormalTip.depth < pPalmCenter.depth;

  const computePip3D = (knuckle: Point3D, tip: Point3D, curl: number, curve: number): Point3D => {
    const midFrac = 0.54 - 0.06 * curl - 0.04 * curve;
    const baseMid = lerpRaw3D(knuckle, tip, midFrac);
    const dorsalLift = 1.5 + 2.9 * curl + 5.7 * curve * (1 - 0.5 * curl);
    return {
      x: baseMid.x - nVec.x * dorsalLift,
      y: baseMid.y - nVec.y * dorsalLift,
      z: baseMid.z - nVec.z * dorsalLift,
    };
  };

  const pipIdx3D = computePip3D(kIdx3D, tIdx3D, curlIdx, curveIdx);
  const pipMid3D = computePip3D(kMid3D, tMid3D, curlMid, curveMid);
  const pipRing3D = computePip3D(kRing3D, tRing3D, curlRing, curveRing);
  const pipPinky3D = computePip3D(kPinky3D, tPinky3D, curlPinky, curvePinky);

  const pElbow = project3DToSvg(elbow3D, cam, ox, oy);
  const pWrist = project3DToSvg(w3D, cam, ox, oy);
  const pThumbBase = project3DToSvg(thumbBase3D, cam, ox, oy);
  const pThumbKnuckle = project3DToSvg(thumbKnuckle3D, cam, ox, oy);
  const pThumbTip = project3DToSvg(thumbTip3D, cam, ox, oy);

  const pKIdx = project3DToSvg(kIdx3D, cam, ox, oy);
  const pKMid = project3DToSvg(kMid3D, cam, ox, oy);
  const pKRing = project3DToSvg(kRing3D, cam, ox, oy);
  const pKPinky = project3DToSvg(kPinky3D, cam, ox, oy);

  const pPipIdx = project3DToSvg(pipIdx3D, cam, ox, oy);
  const pPipMid = project3DToSvg(pipMid3D, cam, ox, oy);
  const pPipRing = project3DToSvg(pipRing3D, cam, ox, oy);
  const pPipPinky = project3DToSvg(pipPinky3D, cam, ox, oy);

  const pTIdx = project3DToSvg(tIdx3D, cam, ox, oy);
  const pTMid = project3DToSvg(tMid3D, cam, ox, oy);
  const pTRing = project3DToSvg(tRing3D, cam, ox, oy);
  const pTPinky = project3DToSvg(tPinky3D, cam, ox, oy);

  const s = clampScale(pPalmCenter.scale);
  const palmGrad = isPalmFacing ? 'bsl-hand-palm' : 'bsl-hand-back';
  const strokeCol = isPalmFacing ? '#c98050' : '#b86d3f';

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
    { idx: 0, base: pKIdx, mid: pPipIdx, tip: pTIdx, rB: 2.35 * s, rM: 2.05 * s, rT: 1.75 * s, curl: curlIdx },
    { idx: 1, base: pKMid, mid: pPipMid, tip: pTMid, rB: 2.35 * s, rM: 2.05 * s, rT: 1.75 * s, curl: curlMid },
    { idx: 2, base: pKRing, mid: pPipRing, tip: pTRing, rB: 2.15 * s, rM: 1.9 * s, rT: 1.6 * s, curl: curlRing },
    { idx: 3, base: pKPinky, mid: pPipPinky, tip: pTPinky, rB: 1.85 * s, rM: 1.65 * s, rT: 1.4 * s, curl: curlPinky },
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
    2.7 * s,
    2.3 * s,
    1.95 * s,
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

    const solvedDom = solveBlendedHandKinematics(
      { x: -mWrist.x, y: mWrist.y, z: mWrist.z },
      { x: -mKnuckle.x, y: mKnuckle.y, z: mKnuckle.z },
      { x: -mTip.x, y: mTip.y, z: mTip.z },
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
      liveBaseWrist: mWrist,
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

    const bilateralShapes: BslHandShape[] = ['c-shape', 'claw', 'fist', 'flat', 'flat-closed', 'spread'];
    const baseShape: BslHandShape =
      ov?.shape || (bilateralShapes.includes(activeShape) ? activeShape : 'flat-closed');
    const basePalmOri: BslPalmOrientation =
      ov?.palmOri || (ov?.shape ? activePalm : bilateralShapes.includes(activeShape) ? activePalm : 'up');

    const solvedBase = solveBlendedHandKinematics(
      { x: -bWrist.x, y: bWrist.y, z: bWrist.z },
      { x: -bKnuckle.x, y: bKnuckle.y, z: bKnuckle.z },
      { x: -bTip.x, y: bTip.y, z: bTip.z },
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
      liveBaseWrist: bWrist,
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
