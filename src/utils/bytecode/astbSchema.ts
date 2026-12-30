// src/utils/bytecode/astbSchema.ts
/**
 * AST Vector Bytecode (.astb) Format Constants & TypeScript Interfaces.
 *
 * Header Layout (16 bytes):
 * [0..3]   Magic Bytes: 0x41, 0x53, 0x54, 0x42 ('ASTB')
 * [4]      Version: 0x01
 * [5]      Cartridge Archetype: 0x01 (Sim), 0x02 (Slide), 0x03 (App), 0x04 (Film)
 * [6..7]   Duration in deciseconds (UInt16, e.g. 100 = 10.0s, 260 = 26.0s)
 * [8..9]   String Table Count (UInt16)
 * [10..13] String Table Byte Length (UInt32)
 * [14..15] Flags (bit 0: has3D, bit 1: hasVideo, bit 2: hasCheckpoints, bit 3: hasSubtitles)
 */

export const ASTB_MAGIC = [0x41, 0x53, 0x54, 0x42]; // 'A', 'S', 'T', 'B'
export const ASTB_VERSION = 1;

// Archetypes
export const ARCHETYPE_SIM = 0x01;
export const ARCHETYPE_SLIDE = 0x02;
export const ARCHETYPE_APP = 0x03;
export const ARCHETYPE_FILM = 0x04;

// Flags
export const FLAG_HAS_3D = 0x0001;
export const FLAG_HAS_VIDEO = 0x0002;
export const FLAG_HAS_CHECKPOINTS = 0x0004;
export const FLAG_HAS_SUBTITLES = 0x0008;
export const FLAG_HAS_SVG = 0x0010;
export const FLAG_COMPLETE_BINARY = 0x0020;
export const FLAG_HAS_VECTOR_DICT = 0x0040;
export const FLAG_HAS_T9000_EXPRS = 0x0080;

// Opcodes
export const OP_SCENE_META = 0x01; // [id_str: u16] [title_str: u16] [stage_str: u16] [video_str: u16] [video_fit_u8]
export const OP_KEYFRAME   = 0x10; // [t_u16 (normalized 0..65535)] [title_str: u16] [rule_str: u16]
export const OP_SUBTITLE   = 0x20; // [start_u16] [end_u16] [lang_count: u8] { [lang_str: u16] [text_str: u16] }*
export const OP_BINDING    = 0x30; // [target_str: u16] [attr_str: u16] [expr_str: u16]
export const OP_BINDING_WHEN = 0x31; // [target_str: u16] [attr_str: u16] [expr_str: u16] [when_str: u16]
export const OP_BINDING_VAR  = 0x32; // [var_str: u16] [expr_str: u16] [when_str: u16]
export const OP_3D_LINE      = 0x33; // [target,x1,y1,z1,x2,y2,z2,cap1,cap2,splitExpr,splineA,splineB,sortAfter: 13*u16] [baseR: f32] [splineIndex: u16 (0xFFFF=none)] [flags: u8] [zLayer?: f32] [zBias?: f32]
export const OP_3D_NODE      = 0x34; // [target,x,y,z,label,sortAfter: 6*u16] [baseR: f32] [flags: u8] [zLayer?: f32] [zBias?: f32]
export const OP_3D_RING      = 0x35; // [target,r,cx,cy,cz,tiltX,tiltY,tiltZ,sortAfter: 9*u16] [segments: u16] [flags: u8] [zLayer?: f32] [zBias?: f32]
export const OP_CHECKPOINT      = 0x40; // [t_u16] [prompt_str: u16] [correct_idx: u8] [expl_str: u16] [opt_count: u8] { [opt_str: u16] }*
export const OP_CHECKPOINT_GOAL = 0x41; // [cp_idx: u16] [title_str: u16] [pass_expr_str: u16] [hold_dur: f32] [wrong_count: u8] { [opt_idx: u8] [hint_str: u16] }*
export const OP_GESTURE         = 0x50; // [target_str: u16] [axis_u8 (1:x, 2:y, 3:xy)] [min_f32] [max_f32]
export const OP_VAR             = 0x60; // [name_str: u16] [type_u8 (1:num, 2:str, 3:bool)] [num_val: f32 / str_val: u16] [min_f32] [max_f32] [step_f32] [label_str: u16]
export const OP_COMPUTED        = 0x61; // [name_str: u16] [expr_str: u16]
export const OP_INPUT           = 0x70; // [kind_u8 (1:slider, 2:switch, 3:btn)] [var_str: u16] [label_str: u16] [min_f32] [max_f32] [step_f32]
export const OP_CAMERA          = 0x80; // [yaw_str: u16] [pitch: f32] [distance: f32] [fov: f32]
export const OP_SVG_COMPANION   = 0x81; // [svg_str: u16] (optional embedded Duo SVG stage vector)
export const OP_STYLE_TABLE     = 0x82; // [payload_len: u32] [style_count: u16] { solid | linearGradient | focalRadialGradient }*
export const OP_SHAPE_DEF       = 0x83; // [payload_len: u32] [sym_id_str: u16] [layer_count: u8] { fillIdx, strokeIdx, strokeW, flags, delta M/L/Q/C/Z }*
export const OP_STAMP           = 0x84; // [depth: u16] [sym_id_str: u16] [inst_id_str: u16] [matrix: 6*f32] [opacity: u8] [flags: u8] (fixed 32 B)
export const OP_SCOPE           = 0x90; // [target_str: u16] [x_expr_str: u16] [y_expr_str: u16] [samples: u16] [x_min: f32] [x_max: f32] [y_min: f32] [y_max: f32] [plot_x: f32] [plot_y: f32] [plot_w: f32] [plot_h: f32]
export const OP_LEDGER          = 0x91; // [id_str: u16] [target_str: u16] [unit_str: u16] [max_expr_str: u16] [x: f32] [y: f32] [w: f32] [h: f32] [term_count: u8] { [label_str: u16] [expr_str: u16] [color_str: u16] }*
export const OP_SCENE_EXT       = 0xA0; // [section_key_str: u16] [json_payload_str: u16] (legacy JSON fallback)
export const OP_SCENE_EXT_BIN   = 0xA1; // [payload_len: u32] [section_key_str: u16] [transputer 4+4 binary value...]
export const OP_EXPR_TABLE      = 0xA2; // [payload_len: u32] [const_count: uvarint] [f64*const_count] [expr_count: uvarint] { [expr_str: uvarint] [code_len: uvarint] [ops...] }*
export const OP_EOF             = 0xFF;

export interface AstScopeConfig {
  target: string;
  xExpr: string;
  yExpr: string;
  samples: number;
  xRange: [number, number];
  yRange: [number, number];
  plot?: [number, number, number, number];
}

export interface AstLedgerTerm {
  label: string;
  expr: string;
  color: string;
}

export interface AstLedgerConfig {
  id: string;
  target?: string;
  unit?: string;
  maxExpr?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  terms: AstLedgerTerm[];
}

export interface AstCheckpointConfig {
  t: number;
  title?: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  passExpr?: string;
  holdDuration?: number;
  onWrong?: Record<number, string>;
  rewindTo?: number;
  required?: boolean;
  autoRewind?: boolean;
  topic?: string;
  timeout?: number;
}

export interface AstAssessmentConfig {
  passMark?: number;
  summary?: boolean;
  requireAll?: boolean;
}

export interface AstEntityPoolConfig {
  id: string;
  symbol?: string;
  container?: string;
  capacity?: number;
  width?: number;
  height?: number;
  radius?: number;
  gravity?: number;
  drag?: number;
  bounds?: 'none' | 'despawn' | 'clamp' | 'wrap' | 'bounce' | string;
  boundsRect?: [number, number, number, number] | string;
  ttl?: number;
  hp?: number;
  autoSpawnRate?: number;
  initialCount?: number;
  spawnX?: number | string;
  spawnY?: number | string;
  spawnVx?: number | string;
  spawnVy?: number | string;
  spawnJitterX?: number;
  spawnJitterY?: number;
  spawnJitterVx?: number;
  spawnJitterVy?: number;
  countVar?: string;
  fill?: string;
}

export interface AstCollisionConfig {
  a: string;
  b?: string;
  target?: string;
  bX?: number | string;
  bY?: number | string;
  bR?: number;
  bW?: number;
  bH?: number;
  shape?: 'circle' | 'aabb' | string;
  despawnA?: boolean;
  despawnB?: boolean;
  damageA?: number;
  damageB?: number;
  incVar?: string;
  scoreVar?: string;
  delta?: number;
  setVar?: string;
  setVal?: any;
  spawnPool?: string;
  sound?: string;
  clipPlay?: string;
}

export interface AstGridConfig {
  id: string;
  target?: string;
  cols: number;
  rows: number;
  cellW?: number;
  cellH?: number;
  x?: number;
  y?: number;
  gap?: number;
  rx?: number;
  stroke?: string;
  palette?: string[];
  symbols?: string[];
  initial?: string | number[];
  rule?: 'none' | 'life' | 'brians-brain' | 'fall-sand' | string;
  stepHz?: number;
  wrap?: boolean;
  interactive?: boolean;
  countVar?: string;
}

export interface AstClipTimelineConfig {
  id: string;
  target?: string;
  mode?: 'visibility' | 'href' | 'morph' | string;
  frames: string[];
  fps?: number;
  loop?: boolean;
  autoplay?: boolean;
  frameVar?: string;
  playingVar?: string;
}

export interface AstVectorRgba {
  r: number;
  g: number;
  b: number;
  a: number; // 0..255
}

export interface AstVectorGradientStop {
  offset: number; // 0..1
  color: AstVectorRgba;
}

export type AstVectorStyleEntry =
  | { kind: 'solid'; color: AstVectorRgba }
  | {
      kind: 'linear';
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stops: AstVectorGradientStop[];
    }
  | {
      kind: 'radial';
      id: string;
      cx: number;
      cy: number;
      r: number;
      fx: number;
      fy: number;
      stops: AstVectorGradientStop[];
    };

export type AstVectorPathCmd =
  | { op: 'M'; x: number; y: number }
  | { op: 'L'; x: number; y: number }
  | { op: 'Q'; cx: number; cy: number; x: number; y: number }
  | { op: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { op: 'Z' };

export interface AstVectorShapeLayer {
  fillStyle?: number; // index into styles[]
  strokeStyle?: number; // index into styles[]
  strokeWidth?: number;
  evenOdd?: boolean;
  roundCap?: boolean;
  roundJoin?: boolean;
  ariaHidden?: boolean;
  commands: AstVectorPathCmd[];
}

export interface AstVectorShapeDef {
  id: string;
  layers: AstVectorShapeLayer[];
}

export interface AstVectorStamp {
  depth: number;
  symbolId: string;
  instanceId?: string;
  matrix: [number, number, number, number, number, number];
  opacity?: number; // 0..1
  ariaHidden?: boolean;
}

export interface AstVectorDictionary {
  viewBox?: string;
  styles: AstVectorStyleEntry[];
  shapes: AstVectorShapeDef[];
  stamps: AstVectorStamp[];
}

export interface AstShapePrimitiveSpec {
  kind: string;
  id?: string;
  target?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  r?: number;
  rx?: number;
  rotate?: number;
  scale?: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
  dash?: string;
  opacity?: number;
  label?: string;
  labelFill?: string;
  fontSize?: number;
  header?: number;
  headerFill?: string;
  ring?: boolean;
  ringTilt?: number;
  ringStroke?: string;
  rim?: boolean;
  shells?: number;
  mode?: string;
  nucleusR?: number;
  nucleusFill?: string;
  nucleusStroke?: string;
  ticks?: number;
  sides?: number;
  points?: number;
  innerR?: number;
  angleOffset?: number;
  head?: number;
  tail?: string;
  cols?: number;
  rows?: number;
  bolts?: boolean;
  rank?: string;
  suit?: string;
  pipFill?: string;
  backFill?: string;
  backStroke?: string;
  faceDown?: boolean;
  value?: string;
  currency?: string;
  rimFill?: string;
  rimStroke?: string;
  accent?: string;
  dataSlot?: string;
  dataVal?: string;
  role?: string;
  tabindex?: string | number;
  ariaLabel?: string;
  className?: string;
  pedagogical?: string;
  cursor?: string;
}

export interface AstMotionPrimitiveSpec {
  kind: string;
  id?: string;
  target?: string;
  ease?: string;
  waypoints?: string;
  whenVar?: string;
  triggerVar?: string;
  centerXVar?: string;
  centerYVar?: string;
  targetXVar?: string;
  targetYVar?: string;
  speedVar?: string;
  dirXVar?: string;
  dirYVar?: string;
  var?: string;
  varX?: string;
  varY?: string;
  varAngle?: string;
  varVx?: string;
  varVy?: string;
  varBounces?: string;
  varCol?: string;
  varRow?: string;
  x?: number;
  y?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  cx?: number;
  cy?: number;
  tx?: number;
  ty?: number;
  vx?: number;
  vy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  radius?: number;
  amp?: number;
  ampX?: number;
  ampY?: number;
  ampAngle?: number;
  ampScale?: number;
  freq?: number;
  phase?: number;
  speed?: number;
  maxSpeed?: number;
  turnRate?: number;
  lambda?: number;
  stopDist?: number;
  gravity?: number;
  drag?: number;
  restitution?: number;
  floorY?: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
  duration?: number;
  delay?: number;
  pause?: number;
  from?: number;
  to?: number;
  angle?: number;
  scale?: number;
  cols?: number;
  rows?: number;
  col?: number;
  row?: number;
  cellW?: number;
  cellH?: number;
  cellSize?: number;
  originX?: number;
  originY?: number;
  stepTime?: number;
  loop?: boolean;
  yoyo?: boolean;
  pingPong?: boolean;
  wrap?: boolean;
  faceDir?: boolean;
  faceTangent?: boolean;
  faceTarget?: boolean;
  active?: boolean;
}

export interface BytecodeCompiledScene {
  id: string;
  type: 'Sim' | 'Slide' | 'App' | 'Film';
  title: string;
  stage: string;
  duration: number;
  video?: string | null;
  videoFit?: 'contain' | 'cover' | 'fill';
  has3D?: boolean;
  hasVideo?: boolean;
  camera?: { distance: number; pitch: number | string; yaw: number | string; fov: number } | null;
  keyframes: Array<{ t: number; title: string; rule: string }>;
  subtitles: Array<{ start: number; end: number; en: string; es?: string; la?: string; [k: string]: any }>;
  bindings: Array<any>;
  checkpoints: AstCheckpointConfig[];
  assessment?: AstAssessmentConfig;
  scopes?: AstScopeConfig[];
  ledgers?: AstLedgerConfig[];
  gestures?: Array<any>;
  vars?: Record<string, any>;
  computed?: Array<{ name: string; expr: string }>;
  inputs?: Array<any>;
  uiControls?: Array<any>;
  bindInputs?: Array<any>;
  physics?: any;
  emitters?: Array<any>;
  stateMachines?: Array<any>;
  entityPools?: AstEntityPoolConfig[];
  collisions?: AstCollisionConfig[];
  grids?: AstGridConfig[];
  clipTimelines?: AstClipTimelineConfig[];
  crosswords?: Array<{
    id: string;
    target?: string;
    cluesTarget?: string;
    prefix?: string;
    cols?: number;
    rows?: number;
    cellSize?: number;
    x?: number;
    y?: number;
    gap?: number;
    rx?: number;
    clues: Array<{ num?: number; dir: 'across' | 'down'; row: number; col: number; answer: string; hint: string }>;
  }>;
  matchBoards?: Array<{
    id: string;
    zonesTarget?: string;
    trayTarget?: string;
    prefix?: string;
    mode?: 'match' | 'bucket' | 'order';
    instantCheck?: boolean;
    snapBack?: boolean;
    shuffle?: boolean;
    itemW?: number;
    itemH?: number;
    zoneW?: number;
    zoneH?: number;
    rx?: number;
    zones: Array<{ id: string; label: string; accept: string; x: number; y: number; w?: number; h?: number; capacity?: number; el?: string; hint?: string; color?: string }>;
    items: Array<{ id: string; label: string; group: string; x: number; y: number; w?: number; h?: number; el?: string; hint?: string; color?: string }>;
  }>;
  circuitLabs?: Array<{
    id: string;
    terminalsTarget?: string;
    wiresTarget?: string;
    icSocketTarget?: string;
    checklistTarget?: string;
    prefix?: string;
    views: Array<{ id: string; label: string; x: number; y: number; w: number; h: number }>;
    terminals: Array<{ id: string; label: string; part: string; color: string; x: number; y: number }>;
    stations: Array<{ khz: number; name: string; freq: number; pattern: string }>;
    ics?: Array<{ id: string; name: string; subtitle?: string; family?: string; pins: number; pinout: string[]; desc?: string }>;
    projects: Array<{ id: string; num: number; title: string; mode: string; ac: number; ic?: string; wires: Array<[string, string]>; hint: string; view?: string }>;
  }>;
  brickBuilders?: Array<{
    id: string;
    target?: string;
    prefix?: string;
    cols?: number;
    rows?: number;
    maxZ?: number;
    originX?: number;
    originY?: number;
    tileW?: number;
    tileH?: number;
    layerH?: number;
    initialPreset?: string;
    presets?: Array<{ id: string; label: string; bricks: Array<{ type: string; color: string; gx: number; gy: number; gz: number; rot: number }> }>;
  }>;
  scripts?: Array<{ id?: string; code: string; maxSteps?: number }>;
  shapes?: AstShapePrimitiveSpec[];
  motions?: AstMotionPrimitiveSpec[];
  trackers?: Array<any>;
  rasterLayers?: Array<any>;
  keyBindings?: Array<any>;
  palettes?: {
    var: string;
    default: string;
    order: string[];
    swatches: Record<string, { colors?: string[]; map?: Record<string, string> }>;
  } | null;
  coroutines?: Array<{
    id: string;
    autostart?: boolean;
    loop?: boolean;
    steps: Array<Record<string, any>>;
  }>;
  controls?: Record<string, any> | null;
  skills?: Array<any>;
  definedSkills?: string | Array<any>;
  cameraStops?: Array<any> | null;
  quests?: any;
  bootSound?: string | null;
  minEngine?: string | null;
  interactiveDisabled?: boolean;
  actors?: Array<any>;
  staticElements?: Array<any>;
  completeBinary?: boolean;
  svgMarkup?: string;
  vectorDict?: AstVectorDictionary;
}

export interface AstBytecodeCompileOptions {
  svgMarkup?: string;
  idOverride?: string;
  titleOverride?: string;
  stageOverride?: string;
  completeBinary?: boolean;
  compactScripts?: boolean;
  minifySvg?: boolean;
}
