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
