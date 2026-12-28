/**
 * src/utils/swf/swfTypes.ts
 *
 * Shared TypeScript interfaces and schema constants for the SWF-to-AST transcompiler.
 */

import type { SwfHeaderIndexRecord } from "../../services/dbStore";
import type { SwfBitmapDef, SwfSoundDef, SwfStartSoundEvent } from "../swfMediaDecoders";
import type { SwfVideoStreamInfo } from "./swfVideoRescue";
import type { SwfAudioLiftSummary } from "./swfAudioLifter";

/** Increment whenever SWF parser / AVM1 / AVM2 / distiller capabilities advance so indexed SWFs can be flagged for re-upgrade. */
export const SWF_PARSER_SCHEMA_VERSION = 2;

export interface SwfSurfaceFilter {
  /** 'ds'=DropShadow, 'bl'=Blur, 'gl'=Glow, 'cm'=ColorMatrix, 'cv'=Convolution, 'dm'=DisplacementMap, 'tb'=Turbulence, 'bv'=Bevel, 'gg'=GradientGlow, 'gb'=GradientBevel */
  t: 'ds' | 'bl' | 'gl' | 'cm' | 'cv' | 'dm' | 'tb' | 'bv' | 'gg' | 'gb';
  c?: string;
  hc?: string;
  sc?: string;
  bx?: number;
  by?: number;
  ang?: number;
  d?: number;
  s?: number;
  m?: number[];
  mx?: number;
  my?: number;
  dv?: number;
  bi?: number;
  pa?: boolean;
}

export interface SwfGradientDef {
  id: string;
  /** 'l'=linear, 'r'=radial */
  t: 'l' | 'r';
  m: number[];
  st: Array<[number, string]>;
  fp?: number;
}

export interface SwfBitmapPatternDef {
  id: string;
  b: number;
  m: number[];
}

export interface SwfFillDefsCollector {
  gradients: SwfGradientDef[];
  patterns: SwfBitmapPatternDef[];
}

export type SwfCentrifugeVerdict = 'signal' | 'suspect' | 'reject-low-value';

export interface SwfCentrifugeReport {
  verdict: SwfCentrifugeVerdict;
  signalReasons: string[];
  suspectReasons: string[];
  sludgeReasons: string[];
  bucketErrors: {
    config: number;
    assets: number;
    code: number;
    display: number;
  };
  binaryDataTagCount: number;
  binaryDataBytes: number;
  externalDependencyHits: string[];
  sponsorSignalHits: string[];
  scriptLimits?: {
    maxRecursionDepth: number;
    scriptTimeoutSeconds: number;
  };
  hasXmlMetadata?: boolean;
}

export interface SwfUnwrapInfo {
  wrapperKind: 'mochicrypt' | 'embedded-binary-swf' | 'zlib-embedded-swf';
  outerDocumentClass?: string;
  payloadClassName?: string;
  outerBytes: number;
  innerBytes: number;
  depth: number;
}

export interface SwfMetadata {
  signature: 'FWS' | 'CWS' | 'ZWS' | 'UNKNOWN';
  version: number;
  fileLength: number;
  width: number;
  height: number;
  frameRate: number;
  frameCount: number;
  backgroundColor: string;
  shapeCount: number;
  morphShapeCount?: number;
  fontCount?: number;
  staticTextCount?: number;
  spriteCount?: number;
  buttonCount?: number;
  actionCount?: number;
  ruleCount?: number;
  keyBindingCount?: number;
  poolSlotCount?: number;
  strippedPreloaderFrames?: number;
  entryFrame?: number;
  isActionScript3?: boolean;
  hasAvm1Bytecode?: boolean;
  abcCount?: number;
  documentClass?: string;
  as3Classes?: string[];
  traitCount?: number;
  executionModel?: 'sim-continuous' | 'sim-modal' | 'static-vector';
  labels: { frame: number; name: string }[];
  stateMachines?: { id: string; initial: string; states: string[]; transitionsCount: number }[];
  variables?: { name: string; value: any }[];
  centrifuge?: SwfCentrifugeReport;
  intentLift?: SwfIntentLiftReport;
  audioLift?: SwfAudioLiftSummary;
  videoStreams?: SwfVideoStreamInfo[];
  usesNetStream?: boolean;
  unwrappedFrom?: SwfUnwrapInfo;
  xmpMetadata?: SwfXmpMetadata;
  lazyShapeCount?: number;
  vmCompressed?: boolean;
  keyBindingDiagnostics?: SwfKeyBindingDiagnostics;
  importDebugSummary?: {
    totalTagsParsed: number;
    cachedDefsShapes: number;
    skippedTagIds: number[];
    bucketErrors?: SwfCentrifugeReport['bucketErrors'];
    centrifugeVerdict?: SwfCentrifugeVerdict;
  };
}

export interface SwfKeyBindingDiagnostics {
  declaredCount: number;
  hasRuntimeKeyboardApi: boolean;
  opaqueKeyWrapper: boolean;
  packedOrObfuscatedAs3: boolean;
  runtimePassthroughActive: boolean;
  note?: string;
}

export interface SwfXmpMetadata {
  title?: string;
  description?: string;
  creator?: string;
}

export interface SwfRawShapeDef {
  charId: number;
  tagVer: number;
  bbox: { x: number; y: number; w: number; h: number };
  b64: string;
}

export type SwfIntentLiftMode = 'pure-native-ast' | 'hybrid-vm' | 'vm-fallback';

export interface SwfIntentDetectedGrid {
  id: string;
  target: string;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  x: number;
  y: number;
  charIds: number[];
  instanceCount: number;
  depths: number[];
  symbols: string[];
  initial: string;
}

export interface SwfIntentDetectedClip {
  id: string;
  kind: 'morph' | 'sprite' | 'main-timeline';
  target: string;
  mode: 'morph' | 'visibility';
  frames: string[];
  fps: number;
  loop: boolean;
  autoplay: boolean;
  frameVar?: string;
}

export interface SwfIntentDetectedPool {
  id: string;
  sourceClip: string;
  charId: number;
  symbol: string;
  container: string;
  capacity: number;
  width: number;
  height: number;
  radius: number;
  spawnX: number;
  spawnY: number;
  spawnVx: number;
  spawnVy: number;
  bounds: 'despawn' | 'clamp' | 'bounce' | 'wrap';
  boundsRect: string;
  ttl: number;
  spawnOriginActor?: string;
}

export interface SwfIntentDetectedCollision {
  a: string;
  b?: string;
  target?: string;
  bX?: string | number;
  bY?: string | number;
  bW?: number;
  bH?: number;
  shape: 'aabb' | 'circle';
  despawnA?: boolean;
  despawnB?: boolean;
  incVar?: string;
  delta?: number;
  setVar?: string;
  setVal?: string | number;
  matchedWhenKeys?: string[];
}

export interface SwfSvgDedupStats {
  totalShapes: number;
  uniqueSymbols: number;
  deduplicatedShapes: number;
  useInstances: number;
  prunedUnusedDefs: number;
  estimatedBytesSaved: number;
}

export interface SwfIntentLiftReport {
  liftMode: SwfIntentLiftMode;
  canDropSwfVm: boolean;
  vmOmitted: boolean;
  nativePrimitives: {
    clipTimelines: number;
    morphTimelines: number;
    grids: number;
    entityPools: number;
    collisions: number;
    interactiveButtons: number;
    keyBindings: number;
    frameTimelines?: number;
    stateButtons?: number;
    liftedScripts?: number;
    liftedScriptHandlers?: number;
    liftedDynamicTexts?: number;
    liftedTimers?: number;
    liftedAs3Handlers?: number;
  };
  liftedSkills?: string[];
  recommendedSkills?: string[];
  takeoverSkillAst?: string[];
  detectedPatterns: string[];
  liftedReasons: string[];
  vmFallbackReasons: string[];
  detectedGrids?: SwfIntentDetectedGrid[];
  detectedClips?: SwfIntentDetectedClip[];
  detectedPools?: SwfIntentDetectedPool[];
  detectedCollisions?: SwfIntentDetectedCollision[];
  svgDedupStats?: SwfSvgDedupStats;
}

export interface SwfTranspileOptions {
  /**
   * When true (default), SWFs whose structural & behavioral intent lifts 100% into
   * native declarative .ast / .astb primitives omit (:swf-vm "...") completely so
   * they execute with zero AVM1/AVM2 VM overhead.
   */
  preferNativeIntentLift?: boolean;
  /**
   * Defer DefineShape1-4 edge decoding until runtime render via prog.rsh.
   * Defaults to automatic (enabled when decompressed SWF > 256 KB).
   */
  lazyShapes?: boolean;
  /**
   * Compress large (:swf-vm) JSON payloads using native gzip ("gz:<base64>").
   * Defaults to automatic (enabled when serialized JSON > 64 KB).
   */
  compressVmPayload?: boolean;
  /**
   * Strip liftable SWF DefineSound SFX & simple melodies into compact browser-native
   * Web Audio synth primitives ("patch:..." / "melody:..."). Defaults to true.
   */
  liftAudio?: boolean;
  /** Minimum raw audio bytes before stripping b64 (default 2048 B). */
  audioLiftMinBytes?: number;
  /** Force stripping even sub-threshold sounds (useful for explicit tests/tools). */
  forceLiftAudio?: boolean;
}

export interface SwfColorTransform {
  rMult: number;
  gMult: number;
  bMult: number;
  aMult: number;
  rAdd: number;
  gAdd: number;
  bAdd: number;
  aAdd: number;
  alpha: number;
}

export interface SwfTranspileResult {
  success: boolean;
  error?: string;
  metadata?: SwfMetadata;
  svgMarkup: string;
  astSource: string;
}

export interface SwfMatrix {
  scaleX: number;
  scaleY: number;
  rotateSkew0: number;
  rotateSkew1: number;
  transX: number;
  transY: number;
}

export interface SwfLineStyle {
  width: number;
  color: string;
  startCap?: number;
  joinStyle?: number;
  miterLimit?: number;
}

export interface SwfDirectedEdge {
  x0: number; // integer twips
  y0: number; // integer twips
  x1: number; // integer twips
  y1: number; // integer twips
  cx?: number; // integer twips (quadratic control point)
  cy?: number; // integer twips
  isCurve: boolean;
}

export type SwfShapePrimitive = [string, string, string, number]; // [d, fill, stroke, strokeWidth]

export type SwfGlyphCmd = ['M' | 'L', number, number] | ['Q', number, number, number, number];

export interface SwfVectorFontDef {
  fontId: number;
  name: string;
  isFont3: boolean;
  emScale: number;
  glyphs: SwfGlyphCmd[][];
  codeTable: number[];
  advances: number[];
}

export interface SwfMorphShape {
  id: string;
  shapeId: number;
  startD: string;
  endD: string;
  startFill: string;
  endFill: string;
  stroke: string;
  strokeWidth: number;
  svg: string;
  bbox: { x: number; y: number; w: number; h: number };
}

export interface Avm1LiftedStatement {
  kind:
    | 'setVar'
    | 'play'
    | 'stop'
    | 'gotoFrame'
    | 'gotoLabel'
    | 'nextFrame'
    | 'prevFrame'
    | 'spawnPool'
    | 'removePool'
    | 'startDrag'
    | 'stopDrag';
  varName?: string;
  expr?: string;
  rawVal?: any;
  targetPrefix?: string;
  frame?: number;
  label?: string;
  play?: boolean;
  poolBase?: string;
  sourceClip?: string;
  dragTarget?: string;
  when?: string;
}

export interface SwfKeyBindingSpec {
  keyCode: number;
  domCode: string;
  varName: string;
}

export interface SwfTimerRequest {
  fnName: string;
  intervalMs: number;
  statements: Avm1LiftedStatement[];
}

export interface SwfActionRecord {
  frame: number;
  stops?: boolean;
  plays?: boolean;
  gotoFrames?: number[];
  gotoLabels?: string[];
  setVariables?: { name: string; value: any }[];
  branches?: { condition: string; target: string | number }[];
  statements?: Avm1LiftedStatement[];
  enterFrameStatements?: Avm1LiftedStatement[];
  eventHandlers?: { target: string; event: string; statements: Avm1LiftedStatement[] }[];
  timerRequests?: SwfTimerRequest[];
  usedKeys?: SwfKeyBindingSpec[];
  usesRuntimeKeyboardApi?: boolean;
  hasOpaqueKeyWrapper?: boolean;
  referencedProps?: Set<string>;
  poolRequests?: { sourceClip: string; poolBase: string }[];
  dragTargets?: string[];
  dropTargets?: string[];
  usesSharedObject?: string[];
  usesPreloaderApi?: boolean;
  hasUnliftedBytecode?: boolean;
  unliftedReasons?: string[];
  rawBytecodeB64?: string;
}

export interface SwfClipAction {
  events: string[];
  eventFlags?: number;
  keyCode?: number;
  actionRecord: SwfActionRecord;
}

export interface SwfEditTextDef {
  charId: number;
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  color: string;
  align: number;
  varName: string;
  text: string;
  isHtml: boolean;
  editable?: boolean;
  password?: boolean;
  multiline?: boolean;
  border?: boolean;
  maxLength?: number;
}

export interface SwfDisplayEntry {
  depth: number;
  characterId: number;
  matrix?: SwfMatrix | null;
  cxform?: SwfColorTransform | null;
  filters?: SwfSurfaceFilter[];
  blendMode?: number;
  visible?: boolean;
  ratio?: number;
  name?: string;
  clipDepth?: number;
  clipActions?: SwfClipAction[];
  placementGen?: number;
}

export interface SwfFrameSnapshot {
  frame: number;
  entries: Map<number, SwfDisplayEntry>;
}

export interface SwfSpriteDefinition {
  spriteId: number;
  frameCount: number;
  frames: SwfFrameSnapshot[];
  labels: { frame: number; name: string }[];
  actions: SwfActionRecord[];
  sounds?: SwfStartSoundEvent[];
  hasTimelineMotion: boolean;
}

export interface SwfButtonRecord {
  states: number; // bit0=Up, bit1=Over, bit2=Down, bit3=HitTest
  characterId: number;
  depth: number;
  matrix: SwfMatrix;
  cxform?: SwfColorTransform | null;
  filters?: SwfSurfaceFilter[];
  blendMode?: number;
}

export interface SwfButtonCondAction {
  conditionFlags: number;
  keyCode: number;
  isClick: boolean;
  isOver: boolean;
  actionRecord: SwfActionRecord;
}

export interface SwfButtonSounds {
  /** Slot 0: OverUpToIdle (rollOut) */
  out?: SwfStartSoundEvent;
  /** Slot 1: IdleToOverUp (rollOver) */
  over?: SwfStartSoundEvent;
  /** Slot 2: OverUpToOverDown (press) */
  down?: SwfStartSoundEvent;
  /** Slot 3: OverDownToOverUp (release) */
  up?: SwfStartSoundEvent;
}

export interface SwfButtonDefinition {
  buttonId: number;
  isButton2: boolean;
  records: SwfButtonRecord[];
  actions: SwfButtonCondAction[];
  sounds?: SwfButtonSounds;
}

export interface ParsedPlaceTag {
  depth: number;
  hasMove: boolean;
  characterId?: number;
  matrix?: SwfMatrix;
  cxform?: SwfColorTransform;
  filters?: SwfSurfaceFilter[];
  blendMode?: number;
  visible?: boolean;
  ratio?: number;
  name?: string;
  clipDepth?: number;
  clipActions?: SwfClipAction[];
}

export interface SwfAbcBlock {
  n: string;
  f: number;
  b64: string;
}

export interface SwfAbcTraitSummary {
  name: string;
  superName: string;
  slots: Array<{ name: string; type: string; kind: string }>;
  methods: Array<{ name: string; returnType: string }>;
}

export interface SwfHeaderScanResult {
  success: boolean;
  error?: string;
  record?: SwfHeaderIndexRecord;
}

export interface SwfIndexedTranspileResult {
  headerScan: SwfHeaderScanResult;
  headerRecord?: SwfHeaderIndexRecord;
  transpileResult?: SwfTranspileResult;
}

export type SwfStaticTextRun = [
  fontId: number,
  color: string,
  scale: number,
  x: number,
  y: number,
  glyphPairs: number[]
];

export interface SwfStaticTextDef {
  m?: number[];
  r: SwfStaticTextRun[];
  alt?: string;
}

export interface SwfParsedShape {
  id: string;
  charId: number;
  svg: string;
  primitives?: SwfShapePrimitive[];
  staticText?: SwfStaticTextDef;
  bbox: { x: number; y: number; w: number; h: number };
}

export interface SwfParsedStageContext {
  sceneId: string;
  sig: "FWS" | "CWS" | "ZWS";
  version: number;
  fileLength: number;
  effectiveFileLength: number;
  frameRect: { xMin: number; xMax: number; yMin: number; yMax: number; width: number; height: number };
  frameRate: number;
  frameCount: number;
  currentFrame: number;
  backgroundColor: string;
  shapes: SwfParsedShape[];
  rawShapes?: Map<number, SwfRawShapeDef>;
  scalingGrids?: Map<number, [number, number, number, number]>;
  morphShapes: SwfMorphShape[];
  sprites: Map<number, SwfSpriteDefinition>;
  buttons: Map<number, SwfButtonDefinition>;
  editTexts: Map<number, SwfEditTextDef>;
  vectorFonts: Map<number, SwfVectorFontDef>;
  staticTextCount: number;
  sounds: Map<number, SwfSoundDef>;
  startSounds: SwfStartSoundEvent[];
  bitmaps: Map<number, SwfBitmapDef>;
  fillDefsCollector: SwfFillDefsCollector;
  exportsMap: Record<string, number>;
  initActions: { c: number; b64: string }[];
  actionBlocks: SwfActionRecord[];
  labels: { frame: number; name: string }[];
  activeDisplay: Map<number, SwfDisplayEntry>;
  timelineFrames: SwfFrameSnapshot[];
  hasMainTimelineMutations: boolean;
  isAs3Flag: boolean;
  hasDoAbcTag: boolean;
  documentClass: string;
  symbolClassMap: Record<number, string>;
  abcBlocks: SwfAbcBlock[];
  abcTraits: SwfAbcTraitSummary[];
  abcSignals?: string[];
  totalTagsParsed: number;
  skippedTagIdSet: Set<number>;
  bucketErrors: { config: number; assets: number; code: number; display: number };
  scriptLimits?: { maxRecursionDepth: number; scriptTimeoutSeconds: number };
  hasXmlMetadata: boolean;
  xmpMetadata?: SwfXmpMetadata;
  binaryDataTagCount: number;
  binaryDataBytes: number;
  binaryDatas: Map<number, string>;
  videoStreams?: SwfVideoStreamInfo[];
  usesNetStream?: boolean;
  unwrappedFrom?: SwfUnwrapInfo;
  audioLift?: SwfAudioLiftSummary;
}
