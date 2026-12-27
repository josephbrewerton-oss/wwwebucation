/**
 * src/components/bsl/bslRetainedSvgRig.ts
 *
 * Retained Zero-innerHTML W3C SVG Scene-Graph Renderer for the 60 FPS BSL / Makaton
 * In-Vision Vector Interpreter.
 *
 * Architectural upgrades ported from Lumina AST Player & Pure-SVG SWF Runtime:
 * 1. Zero 60 FPS innerHTML reparsing: allocates a fixed, persistent SVG node pool once on mount
 *    and mutates only dirty attributes via cached attribute diffing.
 * 2. Layer-level dirty-checking: skips static layers (spatial loci, torso/sleeves, resting head)
 *    whenever camera & pose inputs haven't changed.
 * 3. Continuous 3D handshape & palm morphing (solveBlendedHandKinematics) + continuous NMF
 *    eyebrow & mouth morpheme morphing (BslFacialMorphState).
 * 4. Pure-SVG depth shading (#bsl-hand-depth-shadow) and dynamic front/back Z-ordering between
 *    dominant and non-dominant hands so finger shapes stay razor-sharp against both the dark
 *    charcoal shirt and the face/chin.
 */

import {
  Point3D,
  BslHandPose,
  BslHandShape,
  BslPalmOrientation,
  BslNmf,
  BslBaseHandMode,
  BSL_BASE_HAND,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  project3DToSvg,
} from '../../utils/bslAlphabet';
import { DEFAULT_BSL_LOCI, type BslGrammarMode } from '../../utils/bslSpatialMaps';
import { computeHeadTiltOffset } from '../../utils/bslAnatomy';
import {
  BslBlendedHandKinematics,
  BslFacialMorphState,
  BSL_LEFT_SHOULDER_REST,
  BSL_RIGHT_SHOULDER_REST,
  solveBlendedHandKinematics,
} from './bslAvatarMorph';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface Projected2D {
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

interface RetainedDigitNodes {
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

interface RetainedHandPool {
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

function f1(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(1);
}

function f2(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(2);
}

function clampScale(s: number): number {
  return Math.max(0.68, Math.min(1.38, Number.isFinite(s) ? s : 1));
}

function lerpRaw3D(a: Point3D, b: Point3D, t: number): Point3D {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function add3D(a: Point3D, b: Point3D): Point3D {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function sub3D(a: Point3D, b: Point3D): Point3D {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Computes a single unified SVG `<path d="...">` for a tapered anatomical capsule.
 * Always emits a `<path>` (even when foreshortened into a circle via 2 arcs) so the
 * retained DOM element tag never has to swap between `<circle>` and `<path>`!
 */
function buildCapsulePathD(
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
  private bodyNodes: {
    leftSleeve: SVGPathElement;
    rightSleeve: SVGPathElement;
    torso: SVGPathElement;
    clavicleL: SVGPathElement;
    clavicleR: SVGPathElement;
    notch: SVGEllipseElement;
    collar: SVGPathElement;
  } | null = null;

  private headNodes: {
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
    // Unified morphing mouth rig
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
  } | null = null;

  private baseHandPool: RetainedHandPool | null = null;
  private domHandPool: RetainedHandPool | null = null;

  // Dirty-check keys
  private lastLociKey = '';
  private lastBodyKey = '';
  private lastHeadKey = '';
  private lastDomHandKey = '';
  private lastDomHandDepth = 0;
  private lastBaseHandKey = '';
  private lastBaseHandResult: {
    liveBaseForearm: Point3D;
    liveBaseWrist: Point3D;
    liveBaseKnuckle: Point3D;
    liveBasePalm: Point3D;
    liveBaseTip: Point3D;
    depth: number;
  } | null = null;
  private dominantInFront = true;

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

  private clearGroup(g: Element): void {
    while (g.firstChild) {
      g.removeChild(g.firstChild);
    }
  }

  private createHandPool(doc: Document, root: SVGGElement): RetainedHandPool {
    this.clearGroup(root);
    this.setAttr(root, 'filter', this.handFilterUrl);

    const forearm = this.createEl(doc, 'path', {
      fill: 'url(#bsl-skin-base)',
      stroke: '#c27a4b',
      'stroke-width': '1.05',
      'stroke-linejoin': 'round',
      'shape-rendering': 'optimizeSpeed',
    });
    const cuff = this.createEl(doc, 'line', {
      stroke: '#1e293b',
      'stroke-linecap': 'round',
      opacity: '0.65',
    });

    const backDigits = this.createEl(doc, 'g', { 'data-role': 'back-digits' });
    const palmGroup = this.createEl(doc, 'g', { 'data-role': 'palm' });
    const palmPath = this.createEl(doc, 'path', {
      'stroke-width': '1.05',
      'stroke-linejoin': 'round',
      'shape-rendering': 'optimizeSpeed',
    });
    const crease1 = this.createEl(doc, 'path', {
      fill: 'none',
      'stroke-width': '0.8',
      'stroke-linecap': 'round',
      'shape-rendering': 'optimizeSpeed',
      opacity: '0.42',
    });
    const crease2 = this.createEl(doc, 'path', {
      fill: 'none',
      'stroke-width': '0.8',
      'stroke-linecap': 'round',
      'shape-rendering': 'optimizeSpeed',
      opacity: '0.38',
    });
    palmGroup.appendChild(palmPath);
    palmGroup.appendChild(crease1);
    palmGroup.appendChild(crease2);

    const knuckles: SVGCircleElement[] = [];
    const knOpacities = ['0.38', '0.35', '0.32', '0.28'];
    for (let i = 0; i < 4; i++) {
      const k = this.createEl(doc, 'circle', {
        fill: '#fff3e6',
        opacity: knOpacities[i],
        display: 'none',
      });
      knuckles.push(k);
      palmGroup.appendChild(k);
    }

    const frontDigits = this.createEl(doc, 'g', { 'data-role': 'front-digits' });

    const digits: RetainedDigitNodes[] = [];
    for (let i = 0; i < 5; i++) {
      const group = this.createEl(doc, 'g', { 'data-digit': String(i) });
      const prox = this.createEl(doc, 'path', { 'stroke-width': '0.85', 'stroke-linejoin': 'round', 'shape-rendering': 'optimizeSpeed' });
      const dist = this.createEl(doc, 'path', { 'stroke-width': '0.85', 'stroke-linejoin': 'round', 'shape-rendering': 'optimizeSpeed' });
      const joint = this.createEl(doc, 'circle');
      const crease = this.createEl(doc, 'line', { 'stroke-width': '0.65', 'stroke-linecap': 'round' });
      const nail = this.createEl(doc, 'ellipse', {
        fill: '#fff7ed',
        'fill-opacity': '0.62',
        'stroke-opacity': '0.32',
        'stroke-width': '0.45',
        display: 'none',
      });
      const pad = this.createEl(doc, 'circle', {
        fill: '#fff7ed',
        'fill-opacity': '0.34',
        display: 'none',
      });
      const guideOuter = this.createEl(doc, 'circle', {
        stroke: '#ffffff',
        'stroke-width': '1',
        display: 'none',
      });
      const guideInner = this.createEl(doc, 'circle', {
        fill: '#ffffff',
        display: 'none',
      });
      group.appendChild(prox);
      group.appendChild(dist);
      group.appendChild(joint);
      group.appendChild(crease);
      group.appendChild(nail);
      group.appendChild(pad);
      group.appendChild(guideOuter);
      group.appendChild(guideInner);
      frontDigits.appendChild(group);
      digits.push({ group, prox, dist, joint, crease, nail, pad, guideOuter, guideInner });
    }

    root.appendChild(forearm);
    root.appendChild(cuff);
    root.appendChild(backDigits);
    root.appendChild(palmGroup);
    root.appendChild(frontDigits);

    return {
      root,
      forearm,
      cuff,
      backDigits,
      palmGroup,
      palmPath,
      crease1,
      crease2,
      knuckles,
      frontDigits,
      digits,
      lastOrderKey: '',
    };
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

    // 1. Spatial Loci Layer (6 persistent register dots)
    this.lociCircles = [];
    if (this.lociLayer) {
      this.clearGroup(this.lociLayer);
      for (let i = 0; i < 6; i++) {
        const c = this.createEl(doc, 'circle', { r: '2', fill: '#38bdf8' });
        this.lociLayer.appendChild(c);
        this.lociCircles.push(c);
      }
    }

    // 2. Body Layer (Torso, Sleeves, Collar, Clavicles, Notch)
    if (this.bodyLayer) {
      this.clearGroup(this.bodyLayer);
      const leftSleeve = this.createEl(doc, 'path', {
        fill: 'url(#bsl-sleeve-grad)',
        stroke: '#0f172a',
        'stroke-width': '1.2',
        'shape-rendering': 'optimizeSpeed',
      });
      const rightSleeve = this.createEl(doc, 'path', {
        fill: 'url(#bsl-sleeve-grad)',
        stroke: '#0f172a',
        'stroke-width': '1.2',
        'shape-rendering': 'optimizeSpeed',
      });
      const torso = this.createEl(doc, 'path', {
        fill: 'url(#bsl-shirt-grad)',
        stroke: '#334155',
        'stroke-width': '1.5',
        'shape-rendering': 'optimizeSpeed',
      });
      const clavicleL = this.createEl(doc, 'path', {
        fill: 'none',
        stroke: 'rgba(255,255,255,0.12)',
        'stroke-width': '1.4',
        'stroke-linecap': 'round',
      });
      const clavicleR = this.createEl(doc, 'path', {
        fill: 'none',
        stroke: 'rgba(255,255,255,0.12)',
        'stroke-width': '1.4',
        'stroke-linecap': 'round',
      });
      const notch = this.createEl(doc, 'ellipse', {
        rx: '2.5',
        ry: '1.5',
        fill: 'rgba(0,0,0,0.3)',
      });
      const collar = this.createEl(doc, 'path', {
        fill: 'none',
        stroke: '#38bdf8',
        'stroke-width': '2',
        'stroke-linecap': 'round',
      });

      this.bodyLayer.appendChild(leftSleeve);
      this.bodyLayer.appendChild(rightSleeve);
      this.bodyLayer.appendChild(torso);
      this.bodyLayer.appendChild(clavicleL);
      this.bodyLayer.appendChild(clavicleR);
      this.bodyLayer.appendChild(notch);
      this.bodyLayer.appendChild(collar);

      this.bodyNodes = { leftSleeve, rightSleeve, torso, clavicleL, clavicleR, notch, collar };
    }

    // 3. Head & Continuous Morphing NMF Rig
    if (this.headLayer) {
      this.clearGroup(this.headLayer);
      const leftEar = this.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
      const rightEar = this.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
      const neck = this.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
      const scmL = this.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0.4' });
      const scmR = this.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0.4' });
      const face = this.createEl(doc, 'path', {
        fill: 'url(#bsl-skin-base)',
        stroke: '#d99564',
        'stroke-width': '1.4',
        filter: 'url(#bsl-shadow)',
      });
      const hair = this.createEl(doc, 'path', {
        fill: 'url(#bsl-hair-grad)',
        stroke: '#0f172a',
        'stroke-width': '1.2',
      });
      const raisedCrease = this.createEl(doc, 'path', {
        stroke: '#cb7c49',
        'stroke-width': '1',
        fill: 'none',
        opacity: '0',
      });
      const furrowL = this.createEl(doc, 'line', { stroke: '#cb7c49', 'stroke-width': '1.2', opacity: '0' });
      const furrowR = this.createEl(doc, 'line', { stroke: '#cb7c49', 'stroke-width': '1.2', opacity: '0' });
      const browL = this.createEl(doc, 'path', {
        stroke: '#2a2523',
        'stroke-width': '2.6',
        'stroke-linecap': 'round',
        'shape-rendering': 'optimizeSpeed',
        fill: 'none',
      });
      const browR = this.createEl(doc, 'path', {
        stroke: '#2a2523',
        'stroke-width': '2.6',
        'stroke-linecap': 'round',
        'shape-rendering': 'optimizeSpeed',
        fill: 'none',
      });
      const eyeContourL = this.createEl(doc, 'path', { fill: '#f8fafc', stroke: '#1c1917', 'stroke-width': '1', 'shape-rendering': 'optimizeSpeed' });
      const irisL = this.createEl(doc, 'circle', { r: '2.8', fill: 'url(#bsl-iris-grad)' });
      const pupilL = this.createEl(doc, 'circle', { r: '1.4', fill: '#090d16' });
      const catchL = this.createEl(doc, 'circle', { r: '0.7', fill: '#ffffff' });
      const eyeContourR = this.createEl(doc, 'path', { fill: '#f8fafc', stroke: '#1c1917', 'stroke-width': '1', 'shape-rendering': 'optimizeSpeed' });
      const irisR = this.createEl(doc, 'circle', { r: '2.8', fill: 'url(#bsl-iris-grad)' });
      const pupilR = this.createEl(doc, 'circle', { r: '1.4', fill: '#090d16' });
      const catchR = this.createEl(doc, 'circle', { r: '0.7', fill: '#ffffff' });
      const lashL = this.createEl(doc, 'path', { stroke: '#1c1917', 'stroke-width': '1.4', 'shape-rendering': 'optimizeSpeed', fill: 'none' });
      const lashR = this.createEl(doc, 'path', { stroke: '#1c1917', 'stroke-width': '1.4', 'shape-rendering': 'optimizeSpeed', fill: 'none' });
      const noseBridge = this.createEl(doc, 'path', {
        fill: 'none',
        stroke: '#d99564',
        'stroke-width': '1.2',
        'stroke-linecap': 'round',
      });
      const nostrilL = this.createEl(doc, 'circle', { r: '1', fill: '#cb7c49' });
      const nostrilR = this.createEl(doc, 'circle', { r: '1', fill: '#cb7c49' });

      // Continuous morphing mouth rig (keep cheek glow filter disabled until cheek puff is active)
      const cheekL = this.createEl(doc, 'circle', { fill: '#f8be93', filter: 'none', display: 'none', opacity: '0' });
      const cheekR = this.createEl(doc, 'circle', { fill: '#f8be93', filter: 'none', display: 'none', opacity: '0' });
      const lipFill = this.createEl(doc, 'path', {
        fill: 'url(#bsl-lip-grad)',
        stroke: '#c9564c',
        'stroke-width': '1',
        'shape-rendering': 'optimizeSpeed',
        opacity: '0',
      });
      const mouthCavity = this.createEl(doc, 'ellipse', {
        fill: '#140a08',
        stroke: '#c9564c',
        'stroke-width': '1',
        opacity: '0',
      });
      const teeth = this.createEl(doc, 'rect', { fill: '#ffffff', rx: '0.8', opacity: '0' });
      const tongue = this.createEl(doc, 'ellipse', { fill: '#e07a70', opacity: '0' });
      const upperLip = this.createEl(doc, 'path', {
        stroke: '#c9564c',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
        'shape-rendering': 'optimizeSpeed',
        fill: 'none',
      });
      const lowerLip = this.createEl(doc, 'path', {
        stroke: '#e27c73',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'shape-rendering': 'optimizeSpeed',
        fill: 'none',
      });
      const underLipShadow = this.createEl(doc, 'path', {
        stroke: '#d99564',
        'stroke-width': '1',
        fill: 'none',
      });
      const dimpleL = this.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0' });
      const dimpleR = this.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0' });

      const orderedHead: Element[] = [
        leftEar, rightEar, neck, scmL, scmR, face, hair,
        raisedCrease, furrowL, furrowR, browL, browR,
        eyeContourL, irisL, pupilL, catchL,
        eyeContourR, irisR, pupilR, catchR,
        lashL, lashR, noseBridge, nostrilL, nostrilR,
        cheekL, cheekR, lipFill, mouthCavity, teeth, tongue,
        upperLip, lowerLip, underLipShadow, dimpleL, dimpleR,
      ];
      for (const node of orderedHead) this.headLayer.appendChild(node);

      this.headNodes = {
        leftEar, rightEar, neck, scmL, scmR, face, hair,
        raisedCrease, furrowL, furrowR, browL, browR,
        eyeContourL, irisL, pupilL, catchL,
        eyeContourR, irisR, pupilR, catchR,
        lashL, lashR, noseBridge, nostrilL, nostrilR,
        cheekL, cheekR, lipFill, mouthCavity, teeth, tongue,
        upperLip, lowerLip, underLipShadow, dimpleL, dimpleR,
      };
    }

    // 4 & 5. Hand Pools
    if (this.baseHandLayer) {
      this.baseHandPool = this.createHandPool(doc, this.baseHandLayer);
    }
    if (this.domHandLayer) {
      this.domHandPool = this.createHandPool(doc, this.domHandLayer);
    }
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

    const torsoPath = `M ${f1(pLeftShoulder.x)} ${f1(pLeftShoulder.y)} Q ${f1(pNeckBase.x)} ${f1(pNeckBase.y + 4)} ${f1(pRightShoulder.x)} ${f1(pRightShoulder.y)} L ${f1(pRightShoulder.x - 2)} ${f1(pRightShoulder.y + 28)} L ${f1(pWaistRight.x)} ${f1(pWaistRight.y)} L ${f1(pWaistLeft.x)} ${f1(pWaistLeft.y)} L ${f1(pLeftShoulder.x + 2)} ${f1(pLeftShoulder.y + 28)} Z`;
    const collarPath = `M ${f1(pNeckBase.x - 14)} ${f1(pNeckBase.y - 7)} Q ${f1(pNeckBase.x)} ${f1(pNeckBase.y + 9)} ${f1(pNeckBase.x + 14)} ${f1(pNeckBase.y - 7)}`;
    const clavicleLeft = `M ${f1(pNeckBase.x - 3)} ${f1(pNeckBase.y + 11)} Q ${f1(pLeftShoulder.x + 26)} ${f1(pLeftShoulder.y + 4)} ${f1(pLeftShoulder.x + 10)} ${f1(pLeftShoulder.y + 6)}`;
    const clavicleRight = `M ${f1(pNeckBase.x + 3)} ${f1(pNeckBase.y + 11)} Q ${f1(pRightShoulder.x - 26)} ${f1(pRightShoulder.y + 4)} ${f1(pRightShoulder.x - 10)} ${f1(pRightShoulder.y + 6)}`;
    // Rounded 3D-foreshortened upper-arm sleeve capsules stay twist-free at all IK angles
    const leftSleeve = buildCapsulePathD(
      pLeftShoulder.x + 2.5 * sLS,
      pLeftShoulder.y + 7.5 * sLS,
      9.6 * sLS,
      pLeftElbow.x,
      pLeftElbow.y,
      6.6 * sLE
    );
    const rightSleeve = buildCapsulePathD(
      pRightShoulder.x - 2.5 * sRS,
      pRightShoulder.y + 7.5 * sRS,
      9.6 * sRS,
      pRightElbow.x,
      pRightElbow.y,
      6.6 * sRE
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

    // Derive subtle live eye-gaze offset from explicit :gaze or active role-shift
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
    // Anatomically accurate BSL NMF brow articulation:
    // - Furrowed (browAngle > 0): inner brow corners knit DOWN & INWARD toward nose bridge (WH-questions / intense).
    // - Raised (browAngle < 0): mid-arch & inner brows lift cleanly UPWARD (Polar Yes/No questions / conditionals / topics).
    const browY = pHead.y - 5.5 + facial.brow.browDeltaY;
    const browAngle = facial.brow.browAngle;
    const furrowNorm = Math.max(0, browAngle / 5); // 0..1
    const raiseNorm = Math.max(0, -browAngle / 2); // 0..1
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

    // 5. Eyes, Expressive Lid Aperture (widen on raised brows, squint on furrowed, warm lift on smile) & Live Gaze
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

  private updateForearm(pool: RetainedHandPool, pElbow: Projected2D, pWrist: Projected2D, scale: number): void {
    const rElbow = 6.1 * scale;
    const rWrist = 4.4 * scale;
    const dx = pWrist.x - pElbow.x;
    const dy = pWrist.y - pElbow.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const cuffX = pElbow.x + (dx / len) * (3.2 * scale);
    const cuffY = pElbow.y + (dy / len) * (3.2 * scale);

    this.setAttr(pool.forearm, 'd', buildCapsulePathD(pElbow.x, pElbow.y, rElbow, pWrist.x, pWrist.y, rWrist));
    this.setAttr(pool.cuff, 'x1', f1(cuffX + nx * rElbow * 0.92));
    this.setAttr(pool.cuff, 'y1', f1(cuffY + ny * rElbow * 0.92));
    this.setAttr(pool.cuff, 'x2', f1(cuffX - nx * rElbow * 0.92));
    this.setAttr(pool.cuff, 'y2', f1(cuffY - ny * rElbow * 0.92));
    this.setAttr(pool.cuff, 'stroke-width', f1(2.2 * scale));
  }

  private updatePalm(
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

    this.setAttr(pool.palmPath, 'd', palmPath);
    this.setAttr(pool.palmPath, 'fill', `url(#${fillGrad})`);
    this.setAttr(pool.palmPath, 'stroke', strokeCol);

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

      this.setAttr(pool.crease1, 'display', '');
      this.setAttr(pool.crease1, 'stroke', strokeCol);
      this.setAttr(pool.crease1, 'd', `M ${f1(creaseStartX)} ${f1(creaseStartY)} Q ${f1(creaseMidX)} ${f1(creaseMidY)} ${f1(creaseEndX)} ${f1(creaseEndY)}`);

      this.setAttr(pool.crease2, 'display', '');
      this.setAttr(pool.crease2, 'stroke', strokeCol);
      this.setAttr(pool.crease2, 'd', `M ${f1(pThumbBase.x + (pPalmCenter.x - pThumbBase.x) * 0.32)} ${f1(pThumbBase.y + (pPalmCenter.y - pThumbBase.y) * 0.32)} Q ${f1(thenarArcCtrlX)} ${f1(thenarArcCtrlY)} ${f1(thenarArcEndX)} ${f1(thenarArcEndY)}`);

      for (let i = 0; i < 4; i++) {
        this.setAttr(pool.knuckles[i], 'display', 'none');
      }
    } else {
      this.setAttr(pool.crease1, 'display', 'none');
      this.setAttr(pool.crease2, 'display', 'none');
      const knR = 1.65 * scale;
      const pts = [pKIdx, pKMid, pKRing, pKPinky];
      const scales = [1, 1, 0.9, 0.8];
      for (let i = 0; i < 4; i++) {
        this.setAttr(pool.knuckles[i], 'display', '');
        this.setAttr(pool.knuckles[i], 'cx', f1(pts[i].x));
        this.setAttr(pool.knuckles[i], 'cy', f1(pts[i].y));
        this.setAttr(pool.knuckles[i], 'r', f1(knR * scales[i]));
      }
    }
  }

  private updateDigit(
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
    this.setAttr(dn.group, 'display', '');
    const fill = `url(#${fillGrad})`;
    this.setAttr(dn.prox, 'd', buildCapsulePathD(pBase.x, pBase.y, rBase, pMid.x, pMid.y, rMid));
    this.setAttr(dn.prox, 'fill', fill);
    this.setAttr(dn.prox, 'stroke', strokeCol);

    this.setAttr(dn.dist, 'd', buildCapsulePathD(pMid.x, pMid.y, rMid, pTip.x, pTip.y, rTip));
    this.setAttr(dn.dist, 'fill', fill);
    this.setAttr(dn.dist, 'stroke', strokeCol);

    this.setAttr(dn.joint, 'cx', f1(pMid.x));
    this.setAttr(dn.joint, 'cy', f1(pMid.y));
    this.setAttr(dn.joint, 'r', f1(rMid * 0.86));
    this.setAttr(dn.joint, 'fill', fill);

    const dx = pTip.x - pBase.x;
    const dy = pTip.y - pBase.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const creaseHalf = rMid * 0.62;
    this.setAttr(dn.crease, 'x1', f1(pMid.x - nx * creaseHalf));
    this.setAttr(dn.crease, 'y1', f1(pMid.y - ny * creaseHalf));
    this.setAttr(dn.crease, 'x2', f1(pMid.x + nx * creaseHalf));
    this.setAttr(dn.crease, 'y2', f1(pMid.y + ny * creaseHalf));
    this.setAttr(dn.crease, 'stroke', strokeCol);
    this.setAttr(dn.crease, 'opacity', isPalmFacing ? '0.45' : '0.32');

    const isCurled = curlAmount >= 0.65;
    if (!isCurled && !isPalmFacing && len > 4) {
      const ux = dx / len;
      const uy = dy / len;
      const nailX = pTip.x - ux * (rTip * 0.25);
      const nailY = pTip.y - uy * (rTip * 0.25);
      const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
      this.setAttr(dn.nail, 'display', '');
      this.setAttr(dn.nail, 'cx', f1(nailX));
      this.setAttr(dn.nail, 'cy', f1(nailY));
      this.setAttr(dn.nail, 'rx', f1(rTip * 0.68));
      this.setAttr(dn.nail, 'ry', f1(rTip * 0.48));
      this.setAttr(dn.nail, 'stroke', strokeCol);
      if (typeof SVGElement !== 'undefined' && dn.nail instanceof SVGElement && dn.nail.style) {
        this.setStyle(dn.nail, 'transformBox', 'fill-box');
        this.setStyle(dn.nail, 'transformOrigin', 'center');
        this.setStyle(dn.nail, 'willChange', 'transform');
        this.setStyle(dn.nail, 'transform', `rotate(${f1(angle)}deg)`);
      } else {
        this.setAttr(dn.nail, 'transform', `rotate(${f1(angle)} ${f1(nailX)} ${f1(nailY)})`);
      }
      this.setAttr(dn.pad, 'display', 'none');
    } else if (!isCurled && isPalmFacing) {
      this.setAttr(dn.nail, 'display', 'none');
      this.setAttr(dn.pad, 'display', '');
      this.setAttr(dn.pad, 'cx', f1(pTip.x));
      this.setAttr(dn.pad, 'cy', f1(pTip.y));
      this.setAttr(dn.pad, 'r', f1(rTip * 0.52));
    } else {
      this.setAttr(dn.nail, 'display', 'none');
      this.setAttr(dn.pad, 'display', 'none');
    }

    if (guide) {
      this.setAttr(dn.guideOuter, 'display', '');
      this.setAttr(dn.guideOuter, 'cx', f1(pTip.x));
      this.setAttr(dn.guideOuter, 'cy', f1(pTip.y));
      this.setAttr(dn.guideOuter, 'r', f1(guide.outerR));
      this.setAttr(dn.guideOuter, 'fill', guide.color);
      this.setAttr(dn.guideOuter, 'fill-opacity', guide.opacity);
      this.setAttr(dn.guideOuter, 'filter', guide.glow ? 'url(#bsl-glow)' : 'none');

      if (guide.innerR > 0) {
        this.setAttr(dn.guideInner, 'display', '');
        this.setAttr(dn.guideInner, 'cx', f1(pTip.x));
        this.setAttr(dn.guideInner, 'cy', f1(pTip.y));
        this.setAttr(dn.guideInner, 'r', f1(guide.innerR));
      } else {
        this.setAttr(dn.guideInner, 'display', 'none');
      }
    } else {
      this.setAttr(dn.guideOuter, 'display', 'none');
      this.setAttr(dn.guideInner, 'display', 'none');
    }
  }

  private reorderHandDigits(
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

  private renderBlendedHandIntoPool(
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

    this.updateForearm(pool, pElbow, pWrist, s);
    this.updatePalm(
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
      this.updateDigit(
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
    this.updateDigit(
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
    this.reorderHandDigits(
      pool,
      backList.map((d) => d.idx),
      frontList.map((d) => d.idx)
    );

    return pPalmCenter.depth;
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
    const solved = solveBlendedHandKinematics(
      wrist,
      knuckle,
      tip,
      prevShape,
      activeShape,
      prevPalm,
      activePalm,
      easeT
    );
    const depth = this.renderBlendedHandIntoPool(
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

  private updateBaseHandLayer(params: BslRetainedFrameParams): {
    liveBaseForearm: Point3D;
    liveBaseWrist: Point3D;
    liveBaseKnuckle: Point3D;
    liveBasePalm: Point3D;
    liveBaseTip: Point3D;
    depth: number;
  } {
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
    const res = this.computeBaseHandLayer(params);
    this.lastBaseHandKey = baseKey;
    this.lastBaseHandResult = res;
    return res;
  }

  private computeBaseHandLayer(params: BslRetainedFrameParams): {
    liveBaseForearm: Point3D;
    liveBaseWrist: Point3D;
    liveBaseKnuckle: Point3D;
    liveBasePalm: Point3D;
    liveBaseTip: Point3D;
    depth: number;
  } {
    const pool = this.baseHandPool;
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
        ? this.renderBlendedHandIntoPool(pool, solvedDom, leftElbow3D, true, cam, ox, oy)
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
        this.updateForearm(pool, pForearm, pWrist, s);
        this.updatePalm(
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
          this.updateDigit(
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
        this.reorderHandDigits(pool, [], [0, 1, 2, 3, 4]);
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
        ? this.renderBlendedHandIntoPool(pool, solvedHold, leftElbow3D, true, cam, ox, oy)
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
        ? this.renderBlendedHandIntoPool(pool, solvedBase, leftElbow3D, true, cam, ox, oy)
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
        this.updateForearm(pool, pF, pW, s);
        this.updatePalm(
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
          this.updateDigit(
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
        this.setAttr(pool.digits[4].group, 'display', 'none');
        this.reorderHandDigits(pool, [], [0, 1, 2, 3, 4]);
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
      ? this.renderBlendedHandIntoPool(pool, solvedMirror, leftElbow3D, true, cam, ox, oy)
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
}
