/**
 * src/components/bsl/bslRetainedSvgRig.ts
 *
 * Retained Zero-innerHTML W3C SVG Scene-Graph Renderer for the 60 FPS BSL / Makaton
 * In-Vision Vector Interpreter.
 *
 * Modular architecture:
 * - `./bslRigTypes.ts`: interfaces, retained pool contracts & 3D/capsule math helpers
 * - `./bslRigMount.ts`: one-time persistent SVG node-pool builders
 * - `./bslRigHands.ts`: articulated forearm, palm, 5-digit capsule & bilateral hand rendering
 * - `./bslRetainedSvgRig.ts`: coordinator, dirty-checking caches, loci/body/head layers & Z-order
 */

import { Point3D, BslNmf, project3DToSvg } from '../../engine/bslAlphabet';
import { DEFAULT_BSL_LOCI, type BslGrammarMode } from '../../engine/bslSpatialMaps';
import { computeHeadTiltOffset } from '../../engine/bslAnatomy';
import {
  BslFacialMorphState,
  BSL_LEFT_SHOULDER_REST,
  BSL_RIGHT_SHOULDER_REST,
  solveBlendedHandKinematics,
} from './bslAvatarMorph';
import {
  SVG_NS,
  buildCapsulePathD,
  clampScale,
  f1,
  f2,
  normalizeHandSegmentPoints,
  type BaseHandLayerResult,
  type BslDomMutator,
  type BslRetainedFrameParams,
  type BslRetainedFrameResult,
  type BslRetainedRigStats,
  type RetainedBodyNodes,
  type RetainedHandPool,
  type RetainedHeadNodes,
} from './bslRigTypes';
import {
  createBodyPool,
  createHandPool,
  createHeadPool,
  createLociPool,
} from './bslRigMount';
import {
  computeBaseHandLayer,
  renderBlendedHandIntoPool,
} from './bslRigHands';

export type {
  BslRetainedFrameParams,
  BslRetainedFrameResult,
  BslRetainedRigStats,
} from './bslRigTypes';

export class BslRetainedSvgRig {
  private svg: SVGSVGElement | null = null;
  private attrCache = new WeakMap<Element, Map<string, string>>();
  private styleCache = new WeakMap<Element, Record<string, string>>();
  private stats: BslRetainedRigStats = {
    mountCount: 0,
    nodeAllocCount: 0,
    frameCount: 0,
    lociSkipped: 0,
    bodySkipped: 0,
    headSkipped: 0,
    domHandSkipped: 0,
    baseHandSkipped: 0,
    attrWrites: 0,
    styleWrites: 0,
    zOrderSwaps: 0,
  };

  // Layer roots
  private stageGroup: Element | null = null;
  private lociLayer: SVGGElement | null = null;
  private bodyLayer: SVGGElement | null = null;
  private headLayer: SVGGElement | null = null;
  private baseHandLayer: SVGGElement | null = null;
  private domHandLayer: SVGGElement | null = null;
  private handFilterUrl = 'url(#bsl-hand-depth-shadow)';

  // Retained node pools
  private lociCircles: SVGCircleElement[] = [];
  private bodyNodes: RetainedBodyNodes | null = null;
  private headNodes: RetainedHeadNodes | null = null;
  private baseHandPool: RetainedHandPool | null = null;
  private domHandPool: RetainedHandPool | null = null;

  // Dirty-check keys
  private lastLociKey = '';
  private lastBodyKey = '';
  private lastHeadKey = '';
  private lastDomHandKey = '';
  private lastDomHandDepth = 0;
  private lastBaseHandKey = '';
  private lastBaseHandResult: BaseHandLayerResult | null = null;
  private dominantInFront = true;

  private readonly domMutator: BslDomMutator = {
    createEl: (doc, tag, attrs) => this.createEl(doc, tag, attrs),
    setAttr: (el, name, value) => this.setAttr(el, name, value),
    setStyle: (el, prop, value) => this.setStyle(el, prop, value),
  };

  public getStats(): BslRetainedRigStats {
    return { ...this.stats };
  }

  public isMountedOn(svg: SVGSVGElement | null): boolean {
    return Boolean(svg && this.svg === svg);
  }

  public setHandFilter(filterUrl: string): void {
    this.handFilterUrl = filterUrl || 'url(#bsl-hand-depth-shadow)';
    if (this.baseHandLayer) {
      this.setAttr(this.baseHandLayer, 'filter', this.handFilterUrl);
    }
    if (this.domHandLayer) {
      this.setAttr(this.domHandLayer, 'filter', this.handFilterUrl);
    }
  }

  private createEl<K extends keyof SVGElementTagNameMap>(
    doc: Document,
    tag: K,
    attrs?: Record<string, string>
  ): SVGElementTagNameMap[K] {
    const el = doc.createElementNS(SVG_NS, tag);
    this.stats.nodeAllocCount++;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        this.setAttr(el, k, v);
      }
    }
    return el;
  }

  private setAttr(el: Element, name: string, value: string): void {
    let map = this.attrCache.get(el);
    if (!map) {
      map = new Map<string, string>();
      this.attrCache.set(el, map);
    }
    if (map.get(name) === value) return;
    map.set(name, value);
    el.setAttribute(name, value);
    this.stats.attrWrites++;
  }

  private setStyle(el: Element | null, prop: string, value: string): void {
    if (!el) return;
    const styleObj = (el as unknown as { style?: Record<string, string> }).style;
    if (!styleObj) return;
    let rec = this.styleCache.get(el);
    if (!rec) {
      rec = Object.create(null) as Record<string, string>;
      this.styleCache.set(el, rec);
    }
    if (rec[prop] === value) return;
    rec[prop] = value;
    styleObj[prop] = value;
    this.stats.styleWrites++;
  }

  public mount(svg: SVGSVGElement): void {
    if (this.svg === svg) return;
    const doc = svg.ownerDocument || document;
    this.svg = svg;
    this.stats.mountCount++;
    this.lastLociKey = '';
    this.lastBodyKey = '';
    this.lastHeadKey = '';
    this.lastDomHandKey = '';
    this.lastDomHandDepth = 0;
    this.lastBaseHandKey = '';
    this.lastBaseHandResult = null;
    this.dominantInFront = true;

    this.stageGroup = svg.querySelector<SVGGElement>('#bsl-viewport-stage') || svg;
    this.lociLayer = svg.querySelector<SVGGElement>('#bsl-layer-loci');
    this.bodyLayer = svg.querySelector<SVGGElement>('#bsl-layer-body');
    this.headLayer = svg.querySelector<SVGGElement>('#bsl-layer-head');
    this.baseHandLayer = svg.querySelector<SVGGElement>('#bsl-layer-base-hand');
    this.domHandLayer = svg.querySelector<SVGGElement>('#bsl-layer-dominant-hand');

    // Isolate static/semi-static layers & promote active kinematic groups to GPU compositor layers
    if (this.stageGroup && this.stageGroup !== svg) {
      this.setStyle(this.stageGroup, 'transformBox', 'view-box');
      this.setStyle(this.stageGroup, 'transformOrigin', '0px 0px');
    }
    this.setStyle(this.lociLayer, 'isolation', 'isolate');
    this.setStyle(this.bodyLayer, 'isolation', 'isolate');
    this.setStyle(this.headLayer, 'isolation', 'isolate');
    this.setStyle(this.headLayer, 'willChange', 'transform');
    this.setStyle(this.baseHandLayer, 'isolation', 'isolate');
    this.setStyle(this.baseHandLayer, 'willChange', 'transform');
    this.setStyle(this.domHandLayer, 'isolation', 'isolate');
    this.setStyle(this.domHandLayer, 'willChange', 'transform');

    this.lociCircles = this.lociLayer ? createLociPool(this.domMutator, doc, this.lociLayer) : [];
    this.bodyNodes = this.bodyLayer ? createBodyPool(this.domMutator, doc, this.bodyLayer) : null;
    this.headNodes = this.headLayer ? createHeadPool(this.domMutator, doc, this.headLayer) : null;
    this.baseHandPool = this.baseHandLayer ? createHandPool(this.domMutator, doc, this.baseHandLayer, this.handFilterUrl) : null;
    this.domHandPool = this.domHandLayer ? createHandPool(this.domMutator, doc, this.domHandLayer, this.handFilterUrl) : null;
  }

  public renderFrame(svg: SVGSVGElement, params: BslRetainedFrameParams): BslRetainedFrameResult {
    if (this.svg !== svg) {
      this.mount(svg);
    }
    this.stats.frameCount++;

    this.updateLociLayer(params.cam, params.ox, params.oy, params.grammarMode);
    this.updateBodyLayer(
      params.cam,
      params.ox,
      params.oy,
      params.leftElbow3D,
      params.rightElbow3D,
      params.leftShoulder3D,
      params.rightShoulder3D
    );
    this.updateHeadLayer(
      params.cam,
      params.ox,
      params.oy,
      params.nmf,
      params.facialMorph,
      params.currentAnimProgress,
      params.eyeBlinkProgress
    );

    const baseRes = this.updateBaseHandLayer(params);
    const domDepth = this.updateDominantHandLayer(params);

    // Dynamic Z-ordering between base hand and dominant hand (smaller depth = closer to viewer)
    const shouldDomBeInFront = domDepth <= baseRes.depth + 2.5;
    if (shouldDomBeInFront !== this.dominantInFront && this.baseHandLayer && this.domHandLayer && this.svg) {
      const parent = this.stageGroup || this.domHandLayer.parentNode || this.svg;
      this.dominantInFront = shouldDomBeInFront;
      this.stats.zOrderSwaps++;
      if (shouldDomBeInFront) {
        parent.appendChild(this.domHandLayer);
      } else {
        parent.appendChild(this.baseHandLayer);
      }
    }

    return {
      liveBaseForearm: baseRes.liveBaseForearm,
      liveBaseWrist: baseRes.liveBaseWrist,
      liveBaseKnuckle: baseRes.liveBaseKnuckle,
      liveBasePalm: baseRes.liveBasePalm,
      liveBaseTip: baseRes.liveBaseTip,
      dominantDepth: domDepth,
      baseDepth: baseRes.depth,
    };
  }

  private updateLociLayer(
    cam: BslRetainedFrameParams['cam'],
    ox: number,
    oy: number,
    grammarMode: BslGrammarMode
  ): void {
    if (!this.lociLayer || this.lociCircles.length === 0) return;
    const key = `${grammarMode}|${f1(cam.yaw)}|${f1(cam.pitch)}|${cam.distance}`;
    if (key === this.lastLociKey) {
      this.stats.lociSkipped++;
      return;
    }
    this.lastLociKey = key;

    if (grammarMode === 'makaton') {
      this.setAttr(this.lociLayer, 'display', 'none');
      return;
    }
    this.setAttr(this.lociLayer, 'display', '');

    const loci = [
      DEFAULT_BSL_LOCI.LOCUS_A,
      DEFAULT_BSL_LOCI.LOCUS_B,
      DEFAULT_BSL_LOCI.LOCUS_HIGH,
      DEFAULT_BSL_LOCI.LOCUS_LOW,
      DEFAULT_BSL_LOCI.ME,
      DEFAULT_BSL_LOCI.YOU,
    ];
    for (let i = 0; i < loci.length; i++) {
      const c = this.lociCircles[i];
      const p = project3DToSvg(loci[i].coords, cam, ox, oy);
      if (p.scale > 0) {
        this.setAttr(c, 'display', '');
        this.setAttr(c, 'cx', f1(p.x));
        this.setAttr(c, 'cy', f1(p.y));
      } else {
        this.setAttr(c, 'display', 'none');
      }
    }
  }

  private updateBodyLayer(
    cam: BslRetainedFrameParams['cam'],
    ox: number,
    oy: number,
    leftElbow3D: Point3D,
    rightElbow3D: Point3D,
    leftShoulder3D?: Point3D,
    rightShoulder3D?: Point3D
  ): void {
    if (!this.bodyNodes) return;
    const ls = leftShoulder3D || BSL_LEFT_SHOULDER_REST;
    const rs = rightShoulder3D || BSL_RIGHT_SHOULDER_REST;
    const key = `${f1(cam.yaw)}|${f1(cam.pitch)}|${f1(ls.x)}|${f1(ls.y)}|${f1(ls.z)}|${f1(rs.x)}|${f1(rs.y)}|${f1(rs.z)}|${f1(leftElbow3D.x)}|${f1(leftElbow3D.y)}|${f1(leftElbow3D.z)}|${f1(rightElbow3D.x)}|${f1(rightElbow3D.y)}|${f1(rightElbow3D.z)}`;
    if (key === this.lastBodyKey) {
      this.stats.bodySkipped++;
      return;
    }
    this.lastBodyKey = key;

    const pNeckBase = project3DToSvg({ x: 0, y: -24, z: 0 }, cam, ox, oy);
    const pLeftShoulder = project3DToSvg(ls, cam, ox, oy);
    const pRightShoulder = project3DToSvg(rs, cam, ox, oy);
    const pWaistLeft = project3DToSvg({ x: -44, y: 75, z: -10 }, cam, ox, oy);
    const pWaistRight = project3DToSvg({ x: 44, y: 75, z: -10 }, cam, ox, oy);
    const pLeftElbow = project3DToSvg(leftElbow3D, cam, ox, oy);
    const pRightElbow = project3DToSvg(rightElbow3D, cam, ox, oy);

    const sLS = clampScale(pLeftShoulder.scale);
    const sRS = clampScale(pRightShoulder.scale);
    const sLE = clampScale(pLeftElbow.scale);
    const sRE = clampScale(pRightElbow.scale);

    // Soft organic trapezius-to-deltoid shoulder curve + tailored torso silhouette (no boxy corners)
    const shL = pLeftShoulder;
    const shR = pRightShoulder;
    const neck = pNeckBase;
    const torsoPath = `M ${f1(neck.x - 13 * sLS)} ${f1(neck.y - 2)} C ${f1(neck.x - 24 * sLS)} ${f1(neck.y + 4)} ${f1(shL.x + 8 * sLS)} ${f1(shL.y - 3)} ${f1(shL.x - 2 * sLS)} ${f1(shL.y + 7 * sLS)} C ${f1(shL.x - 5 * sLS)} ${f1(shL.y + 18 * sLS)} ${f1(shL.x + 2 * sLS)} ${f1(shL.y + 32 * sLS)} ${f1(pWaistLeft.x)} ${f1(pWaistLeft.y)} L ${f1(pWaistRight.x)} ${f1(pWaistRight.y)} C ${f1(shR.x - 2 * sRS)} ${f1(shR.y + 32 * sRS)} ${f1(shR.x + 5 * sRS)} ${f1(shR.y + 18 * sRS)} ${f1(shR.x + 2 * sRS)} ${f1(shR.y + 7 * sRS)} C ${f1(shR.x - 8 * sRS)} ${f1(shR.y - 3)} ${f1(neck.x + 24 * sRS)} ${f1(neck.y + 4)} ${f1(neck.x + 13 * sRS)} ${f1(neck.y - 2)} Q ${f1(neck.x)} ${f1(neck.y + 8)} ${f1(neck.x - 13 * sLS)} ${f1(neck.y - 2)} Z`;
    const collarPath = `M ${f1(neck.x - 13.5 * sLS)} ${f1(neck.y - 5)} Q ${f1(neck.x)} ${f1(neck.y + 9)} ${f1(neck.x + 13.5 * sRS)} ${f1(neck.y - 5)}`;
    const clavicleLeft = `M ${f1(neck.x - 3)} ${f1(neck.y + 11)} Q ${f1(shL.x + 26)} ${f1(shL.y + 4)} ${f1(shL.x + 10)} ${f1(shL.y + 7)}`;
    const clavicleRight = `M ${f1(neck.x + 3)} ${f1(neck.y + 11)} Q ${f1(shR.x - 26)} ${f1(shR.y + 4)} ${f1(shR.x - 10)} ${f1(shR.y + 7)}`;
    const leftSleeve = buildCapsulePathD(
      shL.x + 3.5 * sLS,
      shL.y + 8.5 * sLS,
      9.4 * sLS,
      pLeftElbow.x,
      pLeftElbow.y,
      6.7 * sLE
    );
    const rightSleeve = buildCapsulePathD(
      shR.x - 3.5 * sRS,
      shR.y + 8.5 * sRS,
      9.4 * sRS,
      pRightElbow.x,
      pRightElbow.y,
      6.7 * sRE
    );

    this.setAttr(this.bodyNodes.leftSleeve, 'd', leftSleeve);
    this.setAttr(this.bodyNodes.rightSleeve, 'd', rightSleeve);
    this.setAttr(this.bodyNodes.torso, 'd', torsoPath);
    this.setAttr(this.bodyNodes.clavicleL, 'd', clavicleLeft);
    this.setAttr(this.bodyNodes.clavicleR, 'd', clavicleRight);
    this.setAttr(this.bodyNodes.notch, 'cx', f1(pNeckBase.x));
    this.setAttr(this.bodyNodes.notch, 'cy', f1(pNeckBase.y + 11));
    this.setAttr(this.bodyNodes.collar, 'd', collarPath);
  }

  private updateHeadLayer(
    cam: BslRetainedFrameParams['cam'],
    ox: number,
    oy: number,
    nmf: BslNmf,
    facial: BslFacialMorphState,
    currentAnimProgress: number,
    eyeBlinkProgress: number
  ): void {
    const h = this.headNodes;
    if (!h) return;

    const { x: tiltModX, y: tiltModY } = computeHeadTiltOffset(nmf, currentAnimProgress);

    let gazeX = 0;
    let gazeY = 0;
    if (nmf.gaze) {
      if (typeof nmf.gaze === 'string') {
        const g = nmf.gaze.toLowerCase();
        if (g.includes('left')) gazeX = -1.6;
        else if (g.includes('right')) gazeX = 1.6;
        if (g.includes('up') || g.includes('high')) gazeY = -1.0;
        else if (g.includes('down') || g.includes('low')) gazeY = 1.0;
      } else {
        gazeX = Math.max(-1.8, Math.min(1.8, (nmf.gaze.x || 0) * 0.03));
        gazeY = Math.max(-1.1, Math.min(1.1, (nmf.gaze.y || 0) * 0.02));
      }
    } else if (nmf.roleShift) {
      gazeX = Math.max(-1.6, Math.min(1.6, -(nmf.roleShift.yaw || 0) * 0.07));
      gazeY = nmf.roleShift.elevation === 'high' ? -0.9 : nmf.roleShift.elevation === 'low' ? 0.9 : 0;
    }

    const headKey = `${f1(cam.yaw)}|${f1(cam.pitch)}|${f1(tiltModX)}|${f1(tiltModY)}|${f2(eyeBlinkProgress)}|${f2(gazeX)}|${f2(gazeY)}|${f2(facial.brow.browDeltaY)}|${f2(facial.brow.browAngle)}|${f2(facial.mouth.mouthHalfW)}|${f2(facial.mouth.cornerY)}|${f2(facial.mouth.cavityRy)}|${f2(facial.mouth.lowerLipCurveY)}|${f2(facial.mouth.cheekPuffOpacity)}|${f2(facial.mouth.teethOpacity)}|${f2(facial.mouth.tongueOpacity)}|${f2(facial.mouth.lipFillOpacity)}|${f2(facial.mouth.dimpleOpacity)}`;
    if (headKey === this.lastHeadKey) {
      this.stats.headSkipped++;
      return;
    }
    this.lastHeadKey = headKey;

    const pHead = project3DToSvg({ x: tiltModX, y: -72 + tiltModY, z: 0 }, cam, ox, oy);
    const pNeck = project3DToSvg({ x: tiltModX * 0.5, y: -36 + tiltModY * 0.5, z: 0 }, cam, ox, oy);
    const pChin = project3DToSvg({ x: tiltModX, y: -46 + tiltModY, z: 0 }, cam, ox, oy);

    const s = pHead.scale;
    const headRadius = 21 * s;

    // 1. Ears
    const earY = pHead.y + 2;
    const earW = 5.5 * s;
    const earH = 11 * s;
    this.setAttr(
      h.leftEar,
      'd',
      `M ${f1(pHead.x - headRadius + 1)} ${f1(earY - earH * 0.5)} C ${f1(pHead.x - headRadius - earW)} ${f1(earY - earH * 0.4)} ${f1(pHead.x - headRadius - earW)} ${f1(earY + earH * 0.4)} ${f1(pHead.x - headRadius + 2)} ${f1(earY + earH * 0.5)} Z`
    );
    this.setAttr(
      h.rightEar,
      'd',
      `M ${f1(pHead.x + headRadius - 1)} ${f1(earY - earH * 0.5)} C ${f1(pHead.x + headRadius + earW)} ${f1(earY - earH * 0.4)} ${f1(pHead.x + headRadius + earW)} ${f1(earY + earH * 0.4)} ${f1(pHead.x + headRadius - 2)} ${f1(earY + earH * 0.5)} Z`
    );

    // 2. Neck & Sternocleidomastoid
    const neckTopW = 11 * s;
    const neckBaseW = 14 * s;
    this.setAttr(
      h.neck,
      'd',
      `M ${f1(pNeck.x - neckTopW)} ${f1(pHead.y + 10)} L ${f1(pNeck.x - neckBaseW)} ${f1(pNeck.y + 13)} L ${f1(pNeck.x + neckBaseW)} ${f1(pNeck.y + 13)} L ${f1(pNeck.x + neckTopW)} ${f1(pHead.y + 10)} Z`
    );
    this.setAttr(h.scmL, 'x1', f1(pNeck.x - 6));
    this.setAttr(h.scmL, 'y1', f1(pHead.y + 11));
    this.setAttr(h.scmL, 'x2', f1(pNeck.x - 2));
    this.setAttr(h.scmL, 'y2', f1(pNeck.y + 12));
    this.setAttr(h.scmR, 'x1', f1(pNeck.x + 6));
    this.setAttr(h.scmR, 'y1', f1(pHead.y + 11));
    this.setAttr(h.scmR, 'x2', f1(pNeck.x + 2));
    this.setAttr(h.scmR, 'y2', f1(pNeck.y + 12));

    // 3. Face & Hair
    const craniumTop = pHead.y - headRadius * 1.05;
    const cheekY = pHead.y + 4;
    const jawY = pHead.y + 17;
    const chinPt = pChin.y;
    this.setAttr(
      h.face,
      'd',
      `M ${f1(pHead.x)} ${f1(craniumTop)} C ${f1(pHead.x + headRadius * 1.05)} ${f1(craniumTop)} ${f1(pHead.x + headRadius * 1.02)} ${f1(cheekY)} ${f1(pHead.x + headRadius * 0.88)} ${f1(jawY)} C ${f1(pHead.x + headRadius * 0.65)} ${f1(jawY + 7)} ${f1(pHead.x + 6)} ${f1(chinPt)} ${f1(pHead.x)} ${f1(chinPt)} C ${f1(pHead.x - 6)} ${f1(chinPt)} ${f1(pHead.x - headRadius * 0.65)} ${f1(jawY + 7)} ${f1(pHead.x - headRadius * 0.88)} ${f1(jawY)} C ${f1(pHead.x - headRadius * 1.02)} ${f1(cheekY)} ${f1(pHead.x - headRadius * 1.05)} ${f1(craniumTop)} ${f1(pHead.x)} ${f1(craniumTop)} Z`
    );
    this.setAttr(
      h.hair,
      'd',
      `M ${f1(pHead.x - headRadius * 1.08)} ${f1(cheekY)} C ${f1(pHead.x - headRadius * 1.15)} ${f1(craniumTop - 5)} ${f1(pHead.x + headRadius * 1.15)} ${f1(craniumTop - 5)} ${f1(pHead.x + headRadius * 1.08)} ${f1(cheekY)} C ${f1(pHead.x + headRadius * 0.95)} ${f1(pHead.y - 4)} ${f1(pHead.x + headRadius * 0.4)} ${f1(pHead.y - 12)} ${f1(pHead.x - 2)} ${f1(pHead.y - 11)} C ${f1(pHead.x - headRadius * 0.5)} ${f1(pHead.y - 10)} ${f1(pHead.x - headRadius * 0.9)} ${f1(pHead.y - 2)} ${f1(pHead.x - headRadius * 1.08)} ${f1(cheekY)} Z`
    );

    // 4. Smoothly Morphed Eyebrows & Forehead Creases
    const browY = pHead.y - 5.5 + facial.brow.browDeltaY;
    const browAngle = facial.brow.browAngle;
    const furrowNorm = Math.max(0, browAngle / 5);
    const raiseNorm = Math.max(0, -browAngle / 2);
    const innerX = 3.2 - furrowNorm * 0.8;
    const innerY = browY + furrowNorm * 2.8 - raiseNorm * 0.6;
    const midY = browY - 1.2 - raiseNorm * 2.2 + furrowNorm * 0.5;
    const outerY = browY + 0.8 - furrowNorm * 1.4 - raiseNorm * 0.2;

    this.setAttr(h.raisedCrease, 'opacity', f2(Math.min(0.65, facial.brow.raisedCreaseOpacity * 1.45)));
    if (facial.brow.raisedCreaseOpacity > 0.01) {
      this.setAttr(
        h.raisedCrease,
        'd',
        `M ${f1(pHead.x - 11.5)} ${f1(browY - 4.8)} Q ${f1(pHead.x)} ${f1(browY - 7.4)} ${f1(pHead.x + 11.5)} ${f1(browY - 4.8)}`
      );
    }
    const furrowOp = Math.min(0.75, facial.brow.furrowCreaseOpacity * 1.45);
    this.setAttr(h.furrowL, 'opacity', f2(furrowOp));
    this.setAttr(h.furrowR, 'opacity', f2(furrowOp));
    if (facial.brow.furrowCreaseOpacity > 0.01) {
      this.setAttr(h.furrowL, 'x1', f1(pHead.x - 1.8));
      this.setAttr(h.furrowL, 'y1', f1(browY - 2.6));
      this.setAttr(h.furrowL, 'x2', f1(pHead.x - 1.4));
      this.setAttr(h.furrowL, 'y2', f1(browY + 3.8));
      this.setAttr(h.furrowR, 'x1', f1(pHead.x + 1.8));
      this.setAttr(h.furrowR, 'y1', f1(browY - 2.6));
      this.setAttr(h.furrowR, 'x2', f1(pHead.x + 1.4));
      this.setAttr(h.furrowR, 'y2', f1(browY + 3.8));
    }
    this.setAttr(
      h.browL,
      'd',
      `M ${f1(pHead.x - 14.5)} ${f1(outerY)} Q ${f1(pHead.x - 9)} ${f1(midY)} ${f1(pHead.x - innerX)} ${f1(innerY)}`
    );
    this.setAttr(
      h.browR,
      'd',
      `M ${f1(pHead.x + innerX)} ${f1(innerY)} Q ${f1(pHead.x + 9)} ${f1(midY)} ${f1(pHead.x + 14.5)} ${f1(outerY)}`
    );

    // 5. Eyes, Expressive Lid Aperture & Live Gaze
    const upperLidFactor = 1 + raiseNorm * 0.24 - furrowNorm * 0.24;
    const lowerLidFactor = 1 + raiseNorm * 0.12 - furrowNorm * 0.14 - facial.mouth.dimpleOpacity * 0.22;
    const baseEyeH = 3.4 * (1 - eyeBlinkProgress);
    const upperEyeH = Math.max(0.35, baseEyeH * upperLidFactor);
    const lowerEyeH = Math.max(0.35, baseEyeH * lowerLidFactor);
    const eyeLX = pHead.x - 8.5 * s;
    const eyeRX = pHead.x + 8.5 * s;
    const eyeY = pHead.y + 2;
    this.setAttr(
      h.eyeContourL,
      'd',
      `M ${f1(eyeLX - 6)} ${f1(eyeY)} Q ${f1(eyeLX)} ${f1(eyeY - upperEyeH * 1.1)} ${f1(eyeLX + 6)} ${f1(eyeY)} Q ${f1(eyeLX)} ${f1(eyeY + lowerEyeH * 1.1)} ${f1(eyeLX - 6)} ${f1(eyeY)} Z`
    );
    this.setAttr(
      h.eyeContourR,
      'd',
      `M ${f1(eyeRX - 6)} ${f1(eyeY)} Q ${f1(eyeRX)} ${f1(eyeY - upperEyeH * 1.1)} ${f1(eyeRX + 6)} ${f1(eyeY)} Q ${f1(eyeRX)} ${f1(eyeY + lowerEyeH * 1.1)} ${f1(eyeRX - 6)} ${f1(eyeY)} Z`
    );
    const irisOpacity = eyeBlinkProgress > 0.72 ? '0' : '1';
    this.setAttr(h.irisL, 'cx', f1(eyeLX + gazeX));
    this.setAttr(h.irisL, 'cy', f1(eyeY + gazeY));
    this.setAttr(h.irisL, 'opacity', irisOpacity);
    this.setAttr(h.pupilL, 'cx', f1(eyeLX + gazeX));
    this.setAttr(h.pupilL, 'cy', f1(eyeY + gazeY));
    this.setAttr(h.pupilL, 'opacity', irisOpacity);
    this.setAttr(h.catchL, 'cx', f1(eyeLX + gazeX - 0.9));
    this.setAttr(h.catchL, 'cy', f1(eyeY + gazeY - 0.9));
    this.setAttr(h.catchL, 'opacity', irisOpacity);

    this.setAttr(h.irisR, 'cx', f1(eyeRX + gazeX));
    this.setAttr(h.irisR, 'cy', f1(eyeY + gazeY));
    this.setAttr(h.irisR, 'opacity', irisOpacity);
    this.setAttr(h.pupilR, 'cx', f1(eyeRX + gazeX));
    this.setAttr(h.pupilR, 'cy', f1(eyeY + gazeY));
    this.setAttr(h.pupilR, 'opacity', irisOpacity);
    this.setAttr(h.catchR, 'cx', f1(eyeRX + gazeX - 0.9));
    this.setAttr(h.catchR, 'cy', f1(eyeY + gazeY - 0.9));
    this.setAttr(h.catchR, 'opacity', irisOpacity);

    this.setAttr(
      h.lashL,
      'd',
      `M ${f1(eyeLX - 6.5)} ${f1(eyeY)} Q ${f1(eyeLX)} ${f1(eyeY - upperEyeH * 1.3)} ${f1(eyeLX + 6.5)} ${f1(eyeY)}`
    );
    this.setAttr(
      h.lashR,
      'd',
      `M ${f1(eyeRX - 6.5)} ${f1(eyeY)} Q ${f1(eyeRX)} ${f1(eyeY - upperEyeH * 1.3)} ${f1(eyeRX + 6.5)} ${f1(eyeY)}`
    );

    // 6. Nose
    const noseBridgeY = pHead.y - 1;
    const noseTipY = pHead.y + 9;
    this.setAttr(
      h.noseBridge,
      'd',
      `M ${f1(pHead.x - 1.5)} ${f1(noseBridgeY)} L ${f1(pHead.x - 1.8)} ${f1(noseTipY - 2)} Q ${f1(pHead.x - 4)} ${f1(noseTipY)} ${f1(pHead.x)} ${f1(noseTipY + 1)} Q ${f1(pHead.x + 4)} ${f1(noseTipY)} ${f1(pHead.x + 1.8)} ${f1(noseTipY - 2)}`
    );
    this.setAttr(h.nostrilL, 'cx', f1(pHead.x - 3));
    this.setAttr(h.nostrilL, 'cy', f1(noseTipY));
    this.setAttr(h.nostrilR, 'cx', f1(pHead.x + 3));
    this.setAttr(h.nostrilR, 'cy', f1(noseTipY));

    // 7. Continuous Morphing Mouth Morpheme Rig
    const m = facial.mouth;
    const mY = pHead.y + 17;

    if (m.cheekPuffOpacity > 0.01) {
      this.setAttr(h.cheekL, 'display', '');
      this.setAttr(h.cheekR, 'display', '');
      this.setAttr(h.cheekL, 'filter', 'url(#bsl-glow)');
      this.setAttr(h.cheekR, 'filter', 'url(#bsl-glow)');
      this.setAttr(h.cheekL, 'opacity', f2(m.cheekPuffOpacity));
      this.setAttr(h.cheekR, 'opacity', f2(m.cheekPuffOpacity));
      this.setAttr(h.cheekL, 'cx', f1(pHead.x - 14));
      this.setAttr(h.cheekL, 'cy', f1(mY - 2));
      this.setAttr(h.cheekL, 'r', f1(m.cheekPuffR));
      this.setAttr(h.cheekR, 'cx', f1(pHead.x + 14));
      this.setAttr(h.cheekR, 'cy', f1(mY - 2));
      this.setAttr(h.cheekR, 'r', f1(m.cheekPuffR));
    } else {
      this.setAttr(h.cheekL, 'display', 'none');
      this.setAttr(h.cheekR, 'display', 'none');
      this.setAttr(h.cheekL, 'filter', 'none');
      this.setAttr(h.cheekR, 'filter', 'none');
      this.setAttr(h.cheekL, 'opacity', '0');
      this.setAttr(h.cheekR, 'opacity', '0');
    }

    this.setAttr(h.lipFill, 'opacity', f2(m.lipFillOpacity));
    if (m.lipFillOpacity > 0.01) {
      this.setAttr(
        h.lipFill,
        'd',
        `M ${f1(pHead.x - m.mouthHalfW)} ${f1(mY + m.cornerY)} Q ${f1(pHead.x)} ${f1(mY + m.upperLipY - 1.6)} ${f1(pHead.x + m.mouthHalfW)} ${f1(mY + m.cornerY)} Q ${f1(pHead.x)} ${f1(mY + m.lowerLipCurveY)} ${f1(pHead.x - m.mouthHalfW)} ${f1(mY + m.cornerY)} Z`
      );
    }

    this.setAttr(h.mouthCavity, 'opacity', f2(m.cavityOpacity));
    if (m.cavityOpacity > 0.01) {
      this.setAttr(h.mouthCavity, 'cx', f1(pHead.x));
      this.setAttr(h.mouthCavity, 'cy', f1(mY));
      this.setAttr(h.mouthCavity, 'rx', f1(Math.max(0.5, m.cavityRx)));
      this.setAttr(h.mouthCavity, 'ry', f1(Math.max(0.3, m.cavityRy)));
    }

    this.setAttr(h.teeth, 'opacity', f2(m.teethOpacity));
    if (m.teethOpacity > 0.01) {
      this.setAttr(h.teeth, 'x', f1(pHead.x - m.teethW * 0.5));
      this.setAttr(h.teeth, 'y', f1(mY + m.teethYOffset));
      this.setAttr(h.teeth, 'width', f1(Math.max(0.5, m.teethW)));
      this.setAttr(h.teeth, 'height', f1(Math.max(0.4, m.teethH)));
    }

    this.setAttr(h.tongue, 'opacity', f2(m.tongueOpacity));
    if (m.tongueOpacity > 0.01) {
      this.setAttr(h.tongue, 'cx', f1(pHead.x));
      this.setAttr(h.tongue, 'cy', f1(mY + m.tongueYOffset));
      this.setAttr(h.tongue, 'rx', f1(Math.max(0.4, m.tongueRx)));
      this.setAttr(h.tongue, 'ry', f1(Math.max(0.3, m.tongueRy)));
      this.setAttr(h.tongue, 'fill', facial.tongueHex);
    }

    this.setAttr(h.upperLip, 'stroke-width', f1(m.upperStrokeW));
    this.setAttr(
      h.upperLip,
      'd',
      `M ${f1(pHead.x - m.mouthHalfW)} ${f1(mY + m.cornerY)} Q ${f1(pHead.x - m.mouthHalfW * 0.5)} ${f1(mY + m.upperLipY + m.upperBowDip)} ${f1(pHead.x)} ${f1(mY + m.upperLipY)} Q ${f1(pHead.x + m.mouthHalfW * 0.5)} ${f1(mY + m.upperLipY + m.upperBowDip)} ${f1(pHead.x + m.mouthHalfW)} ${f1(mY + m.cornerY)}`
    );

    this.setAttr(h.lowerLip, 'opacity', f2(m.lowerLipOpacity));
    if (m.lowerLipOpacity > 0.01) {
      const lowW = m.mouthHalfW * 0.76;
      this.setAttr(
        h.lowerLip,
        'd',
        `M ${f1(pHead.x - lowW)} ${f1(mY + m.lowerLipY)} Q ${f1(pHead.x)} ${f1(mY + m.lowerLipCurveY)} ${f1(pHead.x + lowW)} ${f1(mY + m.lowerLipY)}`
      );
    }

    this.setAttr(h.underLipShadow, 'opacity', f2(m.underShadowOpacity));
    if (m.underShadowOpacity > 0.01) {
      this.setAttr(
        h.underLipShadow,
        'd',
        `M ${f1(pHead.x - 3.6)} ${f1(mY + 5.2)} Q ${f1(pHead.x)} ${f1(mY + 6.0)} ${f1(pHead.x + 3.6)} ${f1(mY + 5.2)}`
      );
    }

    this.setAttr(h.dimpleL, 'opacity', f2(m.dimpleOpacity));
    this.setAttr(h.dimpleR, 'opacity', f2(m.dimpleOpacity));
    if (m.dimpleOpacity > 0.01) {
      this.setAttr(h.dimpleL, 'x1', f1(pHead.x - 9));
      this.setAttr(h.dimpleL, 'y1', f1(mY - 2));
      this.setAttr(h.dimpleL, 'x2', f1(pHead.x - 8));
      this.setAttr(h.dimpleL, 'y2', f1(mY));
      this.setAttr(h.dimpleR, 'x1', f1(pHead.x + 9));
      this.setAttr(h.dimpleR, 'y1', f1(mY - 2));
      this.setAttr(h.dimpleR, 'x2', f1(pHead.x + 8));
      this.setAttr(h.dimpleR, 'y2', f1(mY));
    }
  }

  private updateDominantHandLayer(params: BslRetainedFrameParams): number {
    if (!this.domHandPool) return 0;
    const { cam, rightElbow3D, wrist, knuckle, tip, prevShape, activeShape, prevPalm, activePalm, easeT } = params;
    const domKey = `${f1(cam.yaw)}|${f1(cam.pitch)}|${cam.distance}|${f1(rightElbow3D.x)}|${f1(rightElbow3D.y)}|${f1(rightElbow3D.z)}|${f1(wrist.x)}|${f1(wrist.y)}|${f1(wrist.z)}|${f1(knuckle.x)}|${f1(knuckle.y)}|${f1(knuckle.z)}|${f1(tip.x)}|${f1(tip.y)}|${f1(tip.z)}|${prevShape || ''}|${activeShape}|${prevPalm || ''}|${activePalm}|${f2(easeT)}`;
    if (domKey === this.lastDomHandKey) {
      this.stats.domHandSkipped++;
      return this.lastDomHandDepth;
    }
    this.lastDomHandKey = domKey;
    const normDom = normalizeHandSegmentPoints(wrist, knuckle, tip);
    const solved = solveBlendedHandKinematics(
      normDom.wrist,
      normDom.knuckle,
      normDom.tip,
      prevShape,
      activeShape,
      prevPalm,
      activePalm,
      easeT
    );
    const depth = renderBlendedHandIntoPool(
      this.domMutator,
      this.domHandPool,
      solved,
      rightElbow3D,
      false,
      cam,
      params.ox,
      params.oy
    );
    this.lastDomHandDepth = depth;
    return depth;
  }

  private updateBaseHandLayer(params: BslRetainedFrameParams): BaseHandLayerResult {
    const {
      cam,
      baseMode,
      leftElbow3D,
      prevBaseWrist,
      prevBaseKnuckle,
      prevBasePalm,
      prevBaseTip,
      easeT,
      idleBreathY,
      prevShape,
      activeShape,
      prevPalm,
      activePalm,
      targetPose,
    } = params;
    const ov = targetPose.baseHandOverride;
    const ovKey = ov
      ? `${ov.shape || ''}|${ov.palmOri || ''}|${f1(ov.shiftX || 0)}|${f1(ov.shiftY || 0)}|${f1(ov.shiftZ || 0)}|${ov.palm ? `${f1(ov.palm.x)},${f1(ov.palm.y)},${f1(ov.palm.z)}` : ''}`
      : '';
    const baseKey = `${f1(cam.yaw)}|${f1(cam.pitch)}|${cam.distance}|${baseMode}|${f1(leftElbow3D.x)}|${f1(leftElbow3D.y)}|${f1(leftElbow3D.z)}|${f1(prevBaseWrist.x)}|${f1(prevBaseWrist.y)}|${f1(prevBaseWrist.z)}|${f1(prevBaseKnuckle.x)}|${f1(prevBaseKnuckle.y)}|${f1(prevBaseKnuckle.z)}|${f1(prevBasePalm.x)}|${f1(prevBasePalm.y)}|${f1(prevBasePalm.z)}|${f1(prevBaseTip.x)}|${f1(prevBaseTip.y)}|${f1(prevBaseTip.z)}|${f2(easeT)}|${f1(idleBreathY)}|${prevShape || ''}|${activeShape}|${prevPalm || ''}|${activePalm}|${f1(targetPose.targetWrist.x)}|${f1(targetPose.targetWrist.y)}|${f1(targetPose.targetTip.x)}|${f1(targetPose.targetTip.y)}|${targetPose.isVowel ? 1 : 0}|${targetPose.activeVowelIndex ?? -1}|${targetPose.isWholeWordSign ? 1 : 0}|${targetPose.buoy?.count ?? 0}|${ovKey}`;
    if (baseKey === this.lastBaseHandKey && this.lastBaseHandResult) {
      this.stats.baseHandSkipped++;
      return this.lastBaseHandResult;
    }
    const res = computeBaseHandLayer(this.domMutator, this.baseHandPool, params);
    this.lastBaseHandKey = baseKey;
    this.lastBaseHandResult = res;
    return res;
  }
}
