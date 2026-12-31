// src/data/primitiveCatalogue.ts
/**
 * Pure-Data Shared Empty Vector Primitive Catalogue for Build & Lift Studio & Gemini Nano
 *
 * Strictly decoupled from `static/player/ast-primitives.js` (0 runtime imports across
 * the Lumina Player barrier, 0 bytes added to the initial SPA boot shell).
 * Emits declarative `data-primitive="..."` SVG placeholders and `(:use-shape ...)`
 * AST specs that Lumina Player hydrates lazily on demand inside its own isolated runtime.
 */

export type PrimitiveKind =
  | 'card'
  | 'pill'
  | 'panel'
  | 'button'
  | 'speech-bubble'
  | 'shield'
  | 'playing-card'
  | 'coin'
  | 'banknote'
  | 'planet'
  | 'atom'
  | 'beaker'
  | 'flask'
  | 'dial'
  | 'hexagon'
  | 'polygon'
  | 'star'
  | 'arrow'
  | 'grid-frame';

export type PrimitiveCategory = 'science' | 'instrument' | 'ui' | 'game' | 'finance' | 'geometry' | 'diagram' | 'emblem';

export interface StagePrimitiveSpec {
  kind: PrimitiveKind;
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
  className?: string;
  role?: string;
  tabindex?: string | number;
  cursor?: string;
}

export interface PrimitiveDescriptor {
  kind: PrimitiveKind;
  label: string;
  icon: string;
  category: PrimitiveCategory;
  origin: 'top-left' | 'center';
  description: string;
  defaults: Partial<StagePrimitiveSpec>;
  snippet: string;
}

export interface PrimitiveKitPreset {
  id: string;
  label: string;
  desc: string;
  shapes: StagePrimitiveSpec[];
}

export const PRIMITIVE_KINDS: readonly PrimitiveKind[] = [
  'card',
  'pill',
  'panel',
  'button',
  'speech-bubble',
  'shield',
  'playing-card',
  'coin',
  'banknote',
  'planet',
  'atom',
  'beaker',
  'flask',
  'dial',
  'hexagon',
  'polygon',
  'star',
  'arrow',
  'grid-frame',
] as const;

const VALID_KIND_SET = new Set<string>(PRIMITIVE_KINDS);

export const PRIMITIVE_CATALOG: readonly PrimitiveDescriptor[] = [
  // Science & Lab
  {
    kind: 'beaker',
    label: 'Lab Beaker',
    icon: '🧪',
    category: 'science',
    origin: 'top-left',
    description: 'Graduated laboratory beaker with spout and tick marks',
    defaults: { x: 110, y: 175, w: 84, h: 110, ticks: 5, fill: '#0c2440', fillOpacity: 0.45, stroke: '#38bdf8' },
    snippet: '(:use-shape "beaker" :id "beaker-1" :x 110 :y 175 :w 84 :h 110 :ticks 5 :stroke "#38bdf8")',
  },
  {
    kind: 'flask',
    label: 'Conical Flask',
    icon: '⚗️',
    category: 'science',
    origin: 'top-left',
    description: 'Erlenmeyer chemistry flask outline for reactions & titrations',
    defaults: { x: 250, y: 170, w: 96, h: 116, fill: '#064e3b', fillOpacity: 0.35, stroke: '#34d399' },
    snippet: '(:use-shape "flask" :id "flask-1" :x 250 :y 170 :w 96 :h 116 :stroke "#34d399")',
  },
  {
    kind: 'atom',
    label: 'Atom / Orbitals',
    icon: '⚛️',
    category: 'science',
    origin: 'center',
    description: 'Nucleus with orbital or Bohr electron shells',
    defaults: { x: 240, y: 235, r: 58, shells: 3, mode: 'orbital', nucleusR: 11, nucleusFill: '#ef4444', stroke: '#22d3ee', label: 'Atom' },
    snippet: '(:use-shape "atom" :id "atom-1" :x 240 :y 235 :r 58 :shells 3 :nucleus-fill "#ef4444" :stroke "#22d3ee")',
  },
  {
    kind: 'planet',
    label: 'Planet & Ring',
    icon: '🪐',
    category: 'science',
    origin: 'center',
    description: 'Planet sphere shell with optional tilted planetary ring',
    defaults: { x: 240, y: 235, r: 46, ring: true, ringTilt: -18, fill: '#1e3a5f', stroke: '#fbbf24', label: 'Saturn' },
    snippet: '(:use-shape "planet" :id "planet-1" :x 240 :y 235 :r 46 :ring true :stroke "#fbbf24" :label "Saturn")',
  },

  // Instruments & Diagrams
  {
    kind: 'dial',
    label: 'Gauge Dial',
    icon: '🧭',
    category: 'instrument',
    origin: 'center',
    description: 'Circular scientific instrument dial with radial tick marks',
    defaults: { x: 240, y: 235, r: 52, ticks: 9, fill: '#0b1526', stroke: '#38bdf8' },
    snippet: '(:use-shape "dial" :id "gauge-1" :x 240 :y 235 :r 52 :ticks 9 :stroke "#38bdf8")',
  },
  {
    kind: 'panel',
    label: 'Instrument Panel',
    icon: '🎛️',
    category: 'ui',
    origin: 'top-left',
    description: 'Bolted hardware chassis / equipment control panel',
    defaults: { x: 64, y: 110, w: 354, h: 254, rx: 10, bolts: true, fill: '#0f172a', stroke: '#64748b' },
    snippet: '(:use-shape "panel" :id "panel-1" :x 64 :y 110 :w 354 :h 254 :bolts true :stroke "#64748b")',
  },
  {
    kind: 'grid-frame',
    label: 'Grid Frame',
    icon: '▦',
    category: 'diagram',
    origin: 'top-left',
    description: 'Configurable M×N coordinate grid or board frame',
    defaults: { x: 96, y: 116, w: 288, h: 240, cols: 6, rows: 5, rx: 6, fill: '#091322', stroke: '#334155' },
    snippet: '(:use-shape "grid-frame" :id "grid-1" :x 96 :y 116 :w 288 :h 240 :cols 6 :rows 5 :stroke "#334155")',
  },
  {
    kind: 'arrow',
    label: 'Vector Arrow',
    icon: '➡️',
    category: 'diagram',
    origin: 'top-left',
    description: 'Directional force, current, or workflow arrow',
    defaults: { x: 185, y: 222, w: 104, h: 28, head: 24, fill: '#0284c7', fillOpacity: 0.35, stroke: '#38bdf8' },
    snippet: '(:use-shape "arrow" :id "arrow-1" :x 185 :y 222 :w 104 :h 28 :stroke "#38bdf8")',
  },

  // UI & Callouts
  {
    kind: 'card',
    label: 'Header Card',
    icon: '🃏',
    category: 'ui',
    origin: 'top-left',
    description: 'Rounded container card with optional tinted header strip',
    defaults: { x: 120, y: 155, w: 220, h: 136, rx: 12, header: 28, fill: '#0f172a', stroke: '#38bdf8', label: 'Data Card' },
    snippet: '(:use-shape "card" :id "card-1" :x 120 :y 155 :w 220 :h 136 :header 28 :label "Data Card")',
  },
  {
    kind: 'pill',
    label: 'Badge Pill',
    icon: '🏷️',
    category: 'ui',
    origin: 'top-left',
    description: 'Capsule status tag or live telemetry readout pill',
    defaults: { x: 170, y: 120, w: 140, h: 32, fill: '#0c2440', stroke: '#38bdf8', label: 'STATUS OK', labelFill: '#e0f2fe' },
    snippet: '(:use-shape "pill" :id "pill-1" :x 170 :y 120 :w 140 :h 32 :label "STATUS OK")',
  },
  {
    kind: 'button',
    label: 'Stage Button',
    icon: '🔘',
    category: 'ui',
    origin: 'top-left',
    description: 'Interactive stage button shell with centred label',
    defaults: { x: 176, y: 318, w: 130, h: 36, rx: 8, fill: '#0284c7', stroke: '#38bdf8', label: 'Action', labelFill: '#ffffff' },
    snippet: '(:use-shape "button" :id "btn-1" :x 176 :y 318 :w 130 :h 36 :label "Action")',
  },
  {
    kind: 'speech-bubble',
    label: 'Speech Bubble',
    icon: '💬',
    category: 'ui',
    origin: 'top-left',
    description: 'Dialogue callout bubble with directional tail',
    defaults: { x: 126, y: 128, w: 224, h: 74, rx: 12, tail: 'bl', fill: '#0c2440', stroke: '#38bdf8', label: 'Check here!' },
    snippet: '(:use-shape "speech-bubble" :id "bubble-1" :x 126 :y 128 :w 224 :h 74 :tail "bl" :label "Check here!")',
  },

  // Games & Finance
  {
    kind: 'playing-card',
    label: 'Playing Card',
    icon: '🂡',
    category: 'game',
    origin: 'top-left',
    description: 'Standard playing card with corner indices, pip & reversible back',
    defaults: { x: 196, y: 186, w: 72, h: 102, rx: 7, fill: '#ffffff', stroke: '#cbd5e1', rank: 'A', suit: '♥' },
    snippet: '(:use-shape "playing-card" :id "card-a" :x 196 :y 186 :w 72 :h 102 :fill "#ffffff" :rank "A" :suit "♥")',
  },
  {
    kind: 'coin',
    label: 'Currency Coin',
    icon: '🪙',
    category: 'finance',
    origin: 'center',
    description: 'Circular or polygonal coin (e.g. 7-sided 50p) with milled rim',
    defaults: { x: 176, y: 240, r: 32, sides: 7, rim: true, fill: '#1e293b', stroke: '#f59e0b', value: '50p', labelFill: '#fde68a' },
    snippet: '(:use-shape "coin" :id "coin-50p" :x 176 :y 240 :r 32 :sides 7 :value "50p" :stroke "#f59e0b")',
  },
  {
    kind: 'banknote',
    label: 'Banknote',
    icon: '💷',
    category: 'finance',
    origin: 'top-left',
    description: 'Currency banknote shell with foil band, seal & denomination',
    defaults: { x: 220, y: 204, w: 150, h: 74, rx: 6, fill: '#064e3b', stroke: '#34d399', currency: '£', value: '10', labelFill: '#ecfdf5' },
    snippet: '(:use-shape "banknote" :id "note-10" :x 220 :y 204 :w 150 :h 74 :currency "£" :value "10" :stroke "#34d399")',
  },

  // Geometry & Emblems
  {
    kind: 'hexagon',
    label: 'Hexagon Tile',
    icon: '⬡',
    category: 'geometry',
    origin: 'center',
    description: 'Regular 6-sided hexagon for molecular rings or hex maps',
    defaults: { x: 240, y: 235, r: 44, fill: '#1e293b', fillOpacity: 0.4, stroke: '#a78bfa' },
    snippet: '(:use-shape "hexagon" :id "hex-1" :x 240 :y 235 :r 44 :stroke "#a78bfa")',
  },
  {
    kind: 'polygon',
    label: 'N-Polygon',
    icon: '⬠',
    category: 'geometry',
    origin: 'center',
    description: 'Regular N-sided geometric polygon (triangle to 32-gon)',
    defaults: { x: 240, y: 235, sides: 5, r: 44, fill: '#1e293b', fillOpacity: 0.4, stroke: '#38bdf8' },
    snippet: '(:use-shape "polygon" :id "poly-1" :x 240 :y 235 :sides 5 :r 44 :stroke "#38bdf8")',
  },
  {
    kind: 'star',
    label: 'Star Emblem',
    icon: '⭐',
    category: 'geometry',
    origin: 'center',
    description: 'N-point star shell for astronomy, badges, or rewards',
    defaults: { x: 240, y: 235, points: 5, r: 42, innerR: 18, fill: '#78350f', fillOpacity: 0.45, stroke: '#fbbf24' },
    snippet: '(:use-shape "star" :id "star-1" :x 240 :y 235 :points 5 :r 42 :stroke "#fbbf24")',
  },
  {
    kind: 'shield',
    label: 'Crest Shield',
    icon: '🛡️',
    category: 'emblem',
    origin: 'top-left',
    description: 'Heraldic crest, safety badge, or security emblem outline',
    defaults: { x: 200, y: 186, w: 82, h: 98, fill: '#1e293b', fillOpacity: 0.45, stroke: '#fbbf24' },
    snippet: '(:use-shape "shield" :id "shield-1" :x 200 :y 186 :w 82 :h 98 :stroke "#fbbf24")',
  },
];

export const PRIMITIVE_KITS: readonly PrimitiveKitPreset[] = [
  {
    id: 'chemistry-bench',
    label: 'Chemistry Bench',
    desc: 'Graduated beaker, conical flask, reaction arrow & gauge dial',
    shapes: [
      { kind: 'panel', id: 'kit-chem-bench', x: 46, y: 96, w: 388, h: 292, rx: 10, bolts: true, fill: '#091322', stroke: '#334155' },
      { kind: 'beaker', id: 'kit-chem-beaker', x: 76, y: 186, w: 84, h: 112, ticks: 5, fill: '#0c2440', fillOpacity: 0.55, stroke: '#38bdf8' },
      { kind: 'arrow', id: 'kit-chem-arrow', x: 182, y: 234, w: 72, h: 24, head: 18, fill: '#0284c7', fillOpacity: 0.4, stroke: '#38bdf8' },
      { kind: 'flask', id: 'kit-chem-flask', x: 274, y: 182, w: 96, h: 116, fill: '#064e3b', fillOpacity: 0.45, stroke: '#34d399' },
      { kind: 'dial', id: 'kit-chem-dial', x: 356, y: 142, r: 30, ticks: 7, fill: '#0f172a', stroke: '#f59e0b' },
    ],
  },
  {
    id: 'solar-atom',
    label: 'Physics & Space',
    desc: 'Ringed planet, orbital atom, star & force vector arrow',
    shapes: [
      { kind: 'planet', id: 'kit-space-saturn', x: 142, y: 186, r: 44, ring: true, ringTilt: -18, fill: '#1e3a5f', stroke: '#fbbf24', label: 'Saturn' },
      { kind: 'atom', id: 'kit-space-atom', x: 334, y: 282, r: 54, shells: 3, mode: 'orbital', nucleusR: 10, nucleusFill: '#ef4444', stroke: '#22d3ee', label: 'Atom' },
      { kind: 'star', id: 'kit-space-star', x: 354, y: 132, points: 5, r: 24, innerR: 10, fill: '#78350f', fillOpacity: 0.5, stroke: '#fde047' },
      { kind: 'arrow', id: 'kit-space-vec', x: 112, y: 310, w: 112, h: 24, head: 20, fill: '#0ea5e9', fillOpacity: 0.35, stroke: '#38bdf8' },
    ],
  },
  {
    id: 'instrument-rack',
    label: 'Control Rack',
    desc: 'Bolted instrument chassis, dual dials & status pill',
    shapes: [
      { kind: 'panel', id: 'kit-rack-chassis', x: 46, y: 96, w: 388, h: 292, rx: 10, bolts: true, fill: '#091322', stroke: '#475569' },
      { kind: 'dial', id: 'kit-rack-dial-1', x: 152, y: 212, r: 52, ticks: 9, fill: '#0f172a', stroke: '#38bdf8' },
      { kind: 'dial', id: 'kit-rack-dial-2', x: 322, y: 212, r: 52, ticks: 9, fill: '#0f172a', stroke: '#10b981' },
      { kind: 'pill', id: 'kit-rack-status', x: 162, y: 312, w: 156, h: 32, fill: '#064e3b', stroke: '#34d399', label: 'SYSTEM NOMINAL', labelFill: '#d1fae5' },
    ],
  },
  {
    id: 'finance-kit',
    label: 'UK Money Pack',
    desc: '£10 banknote, 50p heptagon coin, £1 coin & budget card',
    shapes: [
      { kind: 'banknote', id: 'kit-fin-note', x: 76, y: 126, w: 164, h: 82, rx: 6, fill: '#78350f', fillOpacity: 0.4, stroke: '#f59e0b', currency: '£', value: '10', labelFill: '#fef3c7' },
      { kind: 'coin', id: 'kit-fin-50p', x: 332, y: 168, r: 34, sides: 7, rim: true, fill: '#1e293b', stroke: '#cbd5e1', value: '50p', labelFill: '#f8fafc' },
      { kind: 'coin', id: 'kit-fin-1p', x: 148, y: 292, r: 32, sides: 12, rim: true, fill: '#713f12', stroke: '#facc15', currency: '£', value: '1', labelFill: '#fef08a' },
      { kind: 'card', id: 'kit-fin-card', x: 224, y: 248, w: 184, h: 108, rx: 10, header: 26, fill: '#0f172a', stroke: '#38bdf8', label: 'Budget Summary', labelFill: '#e0f2fe' },
    ],
  },
  {
    id: 'card-table',
    label: 'Probability Cards',
    desc: 'Three playing cards (Ace, King, hidden back) & odds pill',
    shapes: [
      { kind: 'playing-card', id: 'kit-card-1', x: 86, y: 156, w: 78, h: 112, rx: 7, fill: '#ffffff', stroke: '#cbd5e1', rank: 'A', suit: '♠' },
      { kind: 'playing-card', id: 'kit-card-2', x: 196, y: 156, w: 78, h: 112, rx: 7, fill: '#ffffff', stroke: '#cbd5e1', rank: 'K', suit: '♥' },
      { kind: 'playing-card', id: 'kit-card-3', x: 306, y: 156, w: 78, h: 112, rx: 7, fill: '#1e3a8a', stroke: '#93c5fd', backFill: '#1d4ed8', backStroke: '#bfdbfe', faceDown: true },
      { kind: 'pill', id: 'kit-card-odds', x: 150, y: 312, w: 174, h: 32, fill: '#0c2440', stroke: '#38bdf8', label: 'P(Draw) = 1 / 52', labelFill: '#e0f2fe' },
    ],
  },
];

export function isValidPrimitiveKind(kind: unknown): kind is PrimitiveKind {
  return typeof kind === 'string' && VALID_KIND_SET.has(kind.trim().toLowerCase());
}

export function getPrimitiveDescriptor(kind: PrimitiveKind): PrimitiveDescriptor {
  return PRIMITIVE_CATALOG.find((p) => p.kind === kind) || PRIMITIVE_CATALOG[0];
}

function escXmlAttr(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escAstStr(val: unknown): string {
  return String(val ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function safeId(raw: unknown, fallback: string): string {
  const clean = String(raw ?? '').replace(/[^a-zA-Z0-9_:-]/g, '').slice(0, 48);
  return clean || fallback;
}

function safeColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  if (!s) return undefined;
  if (
    s === 'none' ||
    /^#[0-9a-f]{3,8}$/i.test(s) ||
    /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(s) ||
    /^[a-z]{3,20}$/i.test(s)
  ) {
    return s;
  }
  return undefined;
}

function clampNum(raw: unknown, min: number, max: number): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.round(Math.max(min, Math.min(max, n)) * 100) / 100;
}

/**
 * Sanitizes and clamps untrusted primitive specs (from Gemini Nano, WebMCP,
 * saved drafts, or Studio edits) so every stamped primitive stays safely inside
 * the 800×480 stage with zero scriptable attributes.
 */
export function normalizeStagePrimitives(rawShapes: unknown, maxCount = 12): StagePrimitiveSpec[] {
  if (!Array.isArray(rawShapes)) return [];
  const out: StagePrimitiveSpec[] = [];
  for (let i = 0; i < rawShapes.length && out.length < maxCount; i++) {
    const item = rawShapes[i];
    if (!item || typeof item !== 'object') continue;
    const rawKind = String((item as any).kind || (item as any).shape || '').trim().toLowerCase();
    if (!isValidPrimitiveKind(rawKind)) continue;
    const desc = getPrimitiveDescriptor(rawKind);
    const spec: StagePrimitiveSpec = {
      kind: rawKind,
      id: safeId((item as any).id, `prim-${rawKind}-${out.length + 1}`),
    };
    const x = clampNum((item as any).x, 0, 790);
    const y = clampNum((item as any).y, 0, 470);
    spec.x = x !== undefined ? x : (desc.defaults.x ?? 180);
    spec.y = y !== undefined ? y : (desc.defaults.y ?? 180);

    const w = clampNum((item as any).w, 16, 760);
    const h = clampNum((item as any).h, 12, 420);
    const r = clampNum((item as any).r, 6, 180);
    const rx = clampNum((item as any).rx, 0, 60);
    const rotate = clampNum((item as any).rotate, -360, 360);
    const scale = clampNum((item as any).scale, 0.2, 3);
    const strokeWidth = clampNum((item as any).strokeWidth, 0.5, 8);
    const opacity = clampNum((item as any).opacity, 0, 1);
    const fillOpacity = clampNum((item as any).fillOpacity, 0, 1);
    const strokeOpacity = clampNum((item as any).strokeOpacity, 0, 1);
    const fontSize = clampNum((item as any).fontSize, 7, 36);
    const header = clampNum((item as any).header, 0, 80);
    const ringTilt = clampNum((item as any).ringTilt, -80, 80);
    const shells = clampNum((item as any).shells, 1, 6);
    const nucleusR = clampNum((item as any).nucleusR, 3, 40);
    const ticks = clampNum((item as any).ticks, 0, 25);
    const sides = clampNum((item as any).sides, 0, 32);
    const points = clampNum((item as any).points, 3, 24);
    const innerR = clampNum((item as any).innerR, 2, 160);
    const head = clampNum((item as any).head, 8, 80);
    const cols = clampNum((item as any).cols, 1, 24);
    const rows = clampNum((item as any).rows, 1, 24);

    if (w !== undefined) spec.w = w;
    else if (desc.defaults.w !== undefined) spec.w = desc.defaults.w;
    if (h !== undefined) spec.h = h;
    else if (desc.defaults.h !== undefined) spec.h = desc.defaults.h;
    if (r !== undefined) spec.r = r;
    else if (desc.defaults.r !== undefined) spec.r = desc.defaults.r;
    if (rx !== undefined) spec.rx = rx;
    if (rotate !== undefined && rotate !== 0) spec.rotate = rotate;
    if (scale !== undefined && scale !== 1) spec.scale = scale;
    if (strokeWidth !== undefined) spec.strokeWidth = strokeWidth;
    if (opacity !== undefined) spec.opacity = opacity;
    if (fillOpacity !== undefined) spec.fillOpacity = fillOpacity;
    if (strokeOpacity !== undefined) spec.strokeOpacity = strokeOpacity;
    if (fontSize !== undefined) spec.fontSize = fontSize;
    if (header !== undefined) spec.header = header;
    if (ringTilt !== undefined) spec.ringTilt = ringTilt;
    if (shells !== undefined) spec.shells = Math.round(shells);
    if (nucleusR !== undefined) spec.nucleusR = nucleusR;
    if (ticks !== undefined) spec.ticks = Math.round(ticks);
    if (sides !== undefined) spec.sides = Math.round(sides);
    if (points !== undefined) spec.points = Math.round(points);
    if (innerR !== undefined) spec.innerR = innerR;
    if (head !== undefined) spec.head = head;
    if (cols !== undefined) spec.cols = Math.round(cols);
    if (rows !== undefined) spec.rows = Math.round(rows);

    const fill = safeColor((item as any).fill) ?? desc.defaults.fill;
    const stroke = safeColor((item as any).stroke) ?? desc.defaults.stroke;
    const labelFill = safeColor((item as any).labelFill) ?? desc.defaults.labelFill;
    const headerFill = safeColor((item as any).headerFill);
    const ringStroke = safeColor((item as any).ringStroke);
    const nucleusFill = safeColor((item as any).nucleusFill) ?? desc.defaults.nucleusFill;
    const nucleusStroke = safeColor((item as any).nucleusStroke);
    const pipFill = safeColor((item as any).pipFill);
    const backFill = safeColor((item as any).backFill) ?? desc.defaults.backFill;
    const backStroke = safeColor((item as any).backStroke) ?? desc.defaults.backStroke;
    const rimFill = safeColor((item as any).rimFill);
    const rimStroke = safeColor((item as any).rimStroke);
    const accent = safeColor((item as any).accent);

    if (fill) spec.fill = fill;
    if (stroke) spec.stroke = stroke;
    if (labelFill) spec.labelFill = labelFill;
    if (headerFill) spec.headerFill = headerFill;
    if (ringStroke) spec.ringStroke = ringStroke;
    if (nucleusFill) spec.nucleusFill = nucleusFill;
    if (nucleusStroke) spec.nucleusStroke = nucleusStroke;
    if (pipFill) spec.pipFill = pipFill;
    if (backFill) spec.backFill = backFill;
    if (backStroke) spec.backStroke = backStroke;
    if (rimFill) spec.rimFill = rimFill;
    if (rimStroke) spec.rimStroke = rimStroke;
    if (accent) spec.accent = accent;

    if (typeof (item as any).label === 'string' && (item as any).label.trim()) {
      spec.label = (item as any).label.trim().slice(0, 32);
    }
    if (typeof (item as any).rank === 'string' && (item as any).rank.trim()) {
      spec.rank = (item as any).rank.trim().toUpperCase().slice(0, 3);
    }
    if (typeof (item as any).suit === 'string' && (item as any).suit.trim()) {
      const rawSuit = (item as any).suit.trim();
      const suitKey = rawSuit.toLowerCase();
      const suitMap: Record<string, string> = {
        h: '♥', heart: '♥', hearts: '♥', '♥': '♥',
        d: '♦', diamond: '♦', diamonds: '♦', '♦': '♦',
        s: '♠', spade: '♠', spades: '♠', '♠': '♠',
        c: '♣', club: '♣', clubs: '♣', '♣': '♣',
      };
      spec.suit = suitMap[suitKey] ?? rawSuit.slice(0, 2);
    }
    if (typeof (item as any).value === 'string' && (item as any).value.trim()) {
      spec.value = (item as any).value.trim().slice(0, 10);
    }
    if (typeof (item as any).currency === 'string' && (item as any).currency.trim()) {
      spec.currency = (item as any).currency.trim().slice(0, 3);
    }
    if (typeof (item as any).mode === 'string' && ((item as any).mode === 'orbital' || (item as any).mode === 'bohr')) {
      spec.mode = (item as any).mode;
    }
    if (typeof (item as any).tail === 'string' && ['bl', 'br', 'bc'].includes((item as any).tail)) {
      spec.tail = (item as any).tail;
    }
    if (typeof (item as any).ring === 'boolean') spec.ring = (item as any).ring;
    if (typeof (item as any).rim === 'boolean') spec.rim = (item as any).rim;
    if (typeof (item as any).bolts === 'boolean') spec.bolts = (item as any).bolts;
    if (typeof (item as any).faceDown === 'boolean') spec.faceDown = (item as any).faceDown;
    if (typeof (item as any).target === 'string' && /^#[a-zA-Z0-9_:-]+$/.test((item as any).target.trim())) {
      spec.target = (item as any).target.trim();
    }

    out.push(spec);
  }
  return out;
}

/**
 * Emits a compact pure-SVG `data-primitive="..."` placeholder `<g>` that
 * Lumina Player's lazy `ast-primitives.js` hydrates deterministically on mount.
 */
export function serializePrimitivePlaceholder(
  spec: StagePrimitiveSpec,
  extraAttrs?: Record<string, string | number | undefined>,
  innerSvg?: string
): string {
  const attrs: string[] = [];
  if (spec.id) attrs.push(`id="${escXmlAttr(spec.id)}"`);
  if (spec.className) attrs.push(`class="${escXmlAttr(spec.className)}"`);
  attrs.push(`data-primitive="${escXmlAttr(spec.kind)}"`);

  const tfParts: string[] = [];
  if (spec.x !== undefined || spec.y !== undefined) {
    tfParts.push(`translate(${spec.x ?? 0}, ${spec.y ?? 0})`);
  }
  if (spec.rotate !== undefined && spec.rotate !== 0) {
    tfParts.push(`rotate(${spec.rotate})`);
  }
  if (spec.scale !== undefined && spec.scale !== 1) {
    tfParts.push(`scale(${spec.scale})`);
  }
  if (tfParts.length > 0) attrs.push(`transform="${tfParts.join(' ')}"`);

  const pushAttr = (name: string, val: unknown) => {
    if (val !== undefined && val !== null && val !== '') {
      attrs.push(`${name}="${escXmlAttr(val)}"`);
    }
  };

  pushAttr('data-w', spec.w);
  pushAttr('data-h', spec.h);
  pushAttr('data-r', spec.r);
  pushAttr('data-rx', spec.rx);
  pushAttr('data-fill', spec.fill);
  pushAttr('data-fill-opacity', spec.fillOpacity);
  pushAttr('data-stroke', spec.stroke);
  pushAttr('data-stroke-opacity', spec.strokeOpacity);
  pushAttr('data-stroke-width', spec.strokeWidth);
  pushAttr('data-dash', spec.dash);
  pushAttr('opacity', spec.opacity);
  pushAttr('data-label', spec.label);
  pushAttr('data-label-fill', spec.labelFill);
  pushAttr('data-font-size', spec.fontSize);
  pushAttr('data-header', spec.header);
  pushAttr('data-header-fill', spec.headerFill);
  pushAttr('data-ring', spec.ring);
  pushAttr('data-ring-tilt', spec.ringTilt);
  pushAttr('data-ring-stroke', spec.ringStroke);
  pushAttr('data-rim', spec.rim);
  pushAttr('data-shells', spec.shells);
  pushAttr('data-mode', spec.mode);
  pushAttr('data-nucleus-r', spec.nucleusR);
  pushAttr('data-nucleus-fill', spec.nucleusFill);
  pushAttr('data-nucleus-stroke', spec.nucleusStroke);
  pushAttr('data-ticks', spec.ticks);
  pushAttr('data-sides', spec.sides);
  pushAttr('data-points', spec.points);
  pushAttr('data-inner-r', spec.innerR);
  pushAttr('data-angle-offset', spec.angleOffset);
  pushAttr('data-head', spec.head);
  pushAttr('data-tail', spec.tail);
  pushAttr('data-cols', spec.cols);
  pushAttr('data-rows', spec.rows);
  pushAttr('data-bolts', spec.bolts);
  pushAttr('data-rank', spec.rank);
  pushAttr('data-suit', spec.suit);
  pushAttr('data-pip-fill', spec.pipFill);
  pushAttr('data-back-fill', spec.backFill);
  pushAttr('data-back-stroke', spec.backStroke);
  pushAttr('data-face-down', spec.faceDown);
  pushAttr('data-value', spec.value);
  pushAttr('data-currency', spec.currency);
  pushAttr('data-rim-fill', spec.rimFill);
  pushAttr('data-rim-stroke', spec.rimStroke);
  pushAttr('data-accent', spec.accent);
  pushAttr('role', spec.role);
  pushAttr('tabindex', spec.tabindex);
  if (spec.cursor) attrs.push(`style="cursor:${escXmlAttr(spec.cursor.replace(/[;<>"]/g, ''))}"`);

  if (extraAttrs) {
    for (const [k, v] of Object.entries(extraAttrs)) {
      if (v !== undefined && v !== '') attrs.push(`${k}="${escXmlAttr(v)}"`);
    }
  }

  if (innerSvg && innerSvg.trim()) {
    return `<g ${attrs.join(' ')}>${innerSvg}</g>`;
  }
  return `<g ${attrs.join(' ')}/>`;
}

/**
 * Emits a 1-line `(:use-shape "kind" ...)` AST S-expression for `.ast` / `.astb` compilation.
 */
export function serializePrimitiveAst(spec: StagePrimitiveSpec): string {
  const parts: string[] = [`(:use-shape "${escAstStr(spec.kind)}"`];
  const pushStr = (k: string, v: unknown) => {
    if (typeof v === 'string' && v !== '') parts.push(`:${k} "${escAstStr(v)}"`);
  };
  const pushNum = (k: string, v: unknown) => {
    if (typeof v === 'number' && Number.isFinite(v)) parts.push(`:${k} ${v}`);
  };
  const pushBool = (k: string, v: unknown) => {
    if (typeof v === 'boolean') parts.push(`:${k} ${v ? 'true' : 'false'}`);
  };

  pushStr('id', spec.id);
  pushStr('target', spec.target);
  pushNum('x', spec.x);
  pushNum('y', spec.y);
  pushNum('w', spec.w);
  pushNum('h', spec.h);
  pushNum('r', spec.r);
  pushNum('rx', spec.rx);
  pushNum('rotate', spec.rotate);
  pushNum('scale', spec.scale);
  pushStr('fill', spec.fill);
  pushNum('fill-opacity', spec.fillOpacity);
  pushStr('stroke', spec.stroke);
  pushNum('stroke-opacity', spec.strokeOpacity);
  pushNum('stroke-width', spec.strokeWidth);
  pushStr('dash', spec.dash);
  pushNum('opacity', spec.opacity);
  pushStr('label', spec.label);
  pushStr('label-fill', spec.labelFill);
  pushNum('font-size', spec.fontSize);
  pushNum('header', spec.header);
  pushStr('header-fill', spec.headerFill);
  pushBool('ring', spec.ring);
  pushNum('ring-tilt', spec.ringTilt);
  pushStr('ring-stroke', spec.ringStroke);
  pushBool('rim', spec.rim);
  pushNum('shells', spec.shells);
  pushStr('mode', spec.mode);
  pushNum('nucleus-r', spec.nucleusR);
  pushStr('nucleus-fill', spec.nucleusFill);
  pushStr('nucleus-stroke', spec.nucleusStroke);
  pushNum('ticks', spec.ticks);
  pushNum('sides', spec.sides);
  pushNum('points', spec.points);
  pushNum('inner-r', spec.innerR);
  pushNum('angle-offset', spec.angleOffset);
  pushNum('head', spec.head);
  pushStr('tail', spec.tail);
  pushNum('cols', spec.cols);
  pushNum('rows', spec.rows);
  pushBool('bolts', spec.bolts);
  pushStr('rank', spec.rank);
  pushStr('suit', spec.suit);
  pushStr('pip-fill', spec.pipFill);
  pushStr('back-fill', spec.backFill);
  pushStr('back-stroke', spec.backStroke);
  pushBool('face-down', spec.faceDown);
  pushStr('value', spec.value);
  pushStr('currency', spec.currency);
  pushStr('rim-fill', spec.rimFill);
  pushStr('rim-stroke', spec.rimStroke);
  pushStr('accent', spec.accent);

  return `${parts.join(' ')})`;
}

/**
 * Renders a list of stage primitives into a clean `<g id="stage-primitives-layer">` SVG block
 * plus an optional `(:shapes ...)` AST section.
 */
export function compileStagePrimitivesBlock(rawShapes: StagePrimitiveSpec[] | undefined): {
  svgLayer: string;
  astBlock: string;
  count: number;
} {
  const shapes = normalizeStagePrimitives(rawShapes, 16);
  if (shapes.length === 0) {
    return { svgLayer: '', astBlock: '', count: 0 };
  }
  const svgLines = shapes.map(
    (s) => `    ${serializePrimitivePlaceholder({ ...s, target: undefined }, { 'pointer-events': 'none' })}`
  );
  const astLines = shapes.map((s) => `    ${serializePrimitiveAst({ ...s, target: s.target || '#stage-primitives-layer' })}`);
  return {
    svgLayer: `  <!-- Shared Empty Vector Primitives Layer (${shapes.length} stamped shape${shapes.length === 1 ? '' : 's'}) -->\n  <g id="stage-primitives-layer">\n${svgLines.join('\n')}\n  </g>`,
    astBlock: `\n  (:shapes (\n${astLines.join('\n')}\n  ))\n`,
    count: shapes.length,
  };
}
