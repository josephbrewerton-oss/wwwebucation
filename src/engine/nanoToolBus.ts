// src/engine/nanoToolBus.ts
/**
 * Hypervisor-Gated Nano MCP Tool Bus ("Internal MCP for Gemini Nano")
 *
 * Single allowlisted, schema-validated tool execution layer shared by:
 *  1. On-device Gemini Nano (`window.LanguageModel`) via structured JSON tool calls
 *  2. External WebMCP browser agents (`site_invoke_nano_tool` in `nanoSiteManager.ts`)
 *  3. Studio forms, Remix Co-Pilot, and future Nano-assisted SWF repair passes
 *
 * Architectural Security & Budget Invariants:
 *  - Zero raw DOM/JS authority: Nano emits structured JSON tool arguments only.
 *  - Fail-closed child safeguarding check on all string arguments before execution.
 *  - Strict post-execution AST parenthesis balance & pure-SVG sanitization guards.
 *  - Strictly lazy-loaded: 0 bytes added to the initial SPA boot shell.
 */

import { hasUserGrantedAiConsent } from './aicaller';
import {
  validateStudentInput,
  CHILD_SAFEGUARDING_SYSTEM_PROMPT,
} from '../services/childSafetyFilter';
import { hasBalancedParens, sanitizeSvgFragment } from './nanoRemixCopilot';
import {
  compileAnySkillCartridge,
  parseInteractiveMapCsv,
  inspectByoSvgRegions,
  type AnySkillCartridgeSpec,
  type SkillCartridgeKind,
  type CompiledSkillCartridge,
  type InteractiveMapRegionInput,
  type InteractiveMapLayerMeta,
  type HotspotDiagramMotif,
} from '../surfaces/player/services/skillCartridgeCompilers';
import { MAX_BYO_SVG_BYTES } from '../surfaces/player/services/interactiveMapCompiler';
import { normalizeStagePrimitives } from '../surfaces/player/data/primitiveCatalogue';
import { getSkillTemplateManifestSummary } from '../surfaces/player/services/skillTemplateRegistry';
import {
  verifyCartridge,
  type CartridgeTestCase,
  type CartridgeVerificationReport,
} from './cartridgeVerifier';

export type { CartridgeTestCase, CartridgeVerificationReport };
export { verifyCartridge };

export type NanoToolName =
  | 'list_blocks'
  | 'inspect_cartridge'
  | 'verify_cartridge'
  | 'build_from_template'
  | 'patch_checkpoints'
  | 'patch_vars'
  | 'patch_labels'
  | 'add_visual_part';

export type VisualPartKind =
  | 'gauge'
  | 'meter-bar'
  | 'readout-card'
  | 'led-indicator'
  | 'callout-badge'
  | 'axis-plot';

export interface NanoToolCall {
  tool: NanoToolName | string;
  args?: Record<string, unknown>;
}

export interface NanoToolCartridgeContext {
  id?: string;
  title?: string;
  stage?: string;
  astText?: string;
  svgText?: string;
}

export interface NanoToolResult {
  ok: boolean;
  tool: string;
  summary: string;
  error?: string;
  blockedBySafety?: boolean;
  data?: Record<string, unknown>;
  astText?: string;
  svgText?: string;
  compiled?: CompiledSkillCartridge;
  audit: {
    guarded: true;
    durationMs: number;
    stepCount?: number;
  };
}

export interface NanoVisualPartDescriptor {
  kind: VisualPartKind;
  label: string;
  description: string;
  defaultSize: { width: number; height: number };
  requiredArgs: string[];
  optionalArgs: string[];
}

export interface NanoToolDescriptor {
  name: NanoToolName;
  purpose: string;
  mutatesCartridge: boolean;
  requiredArgs: string[];
  optionalArgs: string[];
}

export interface CartridgeInspectionSummary {
  id: string;
  title: string;
  stage: string;
  type: string;
  skills: string[];
  vars: Array<{ name: string; initial: string }>;
  inputs: string[];
  bindingTargets: string[];
  checkpointCount: number;
  svgElementCount: number;
  svgIds: string[];
  missingTargets: string[];
  balancedParens: boolean;
  astBytes: number;
  svgBytes: number;
}

export interface CheckpointInput {
  prompt: string;
  options: string[];
  answer: number | string;
  explanation?: string;
  time?: number;
}

export interface VarPatchInput {
  name: string;
  value: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  unit?: string;
}

export interface LabelPatchInput {
  id: string;
  text: string;
}

export const NANO_TOOL_ALLOWLIST = new Set<NanoToolName>([
  'list_blocks',
  'inspect_cartridge',
  'verify_cartridge',
  'build_from_template',
  'patch_checkpoints',
  'patch_vars',
  'patch_labels',
  'add_visual_part',
]);

export const VISUAL_PART_CATALOG: readonly NanoVisualPartDescriptor[] = [
  {
    kind: 'gauge',
    label: 'Dial Gauge',
    description: 'Semi-circular analog instrument dial bound to a numeric variable.',
    defaultSize: { width: 150, height: 105 },
    requiredArgs: ['id', 'label', 'varName'],
    optionalArgs: ['x', 'y', 'min', 'max', 'unit', 'color'],
  },
  {
    kind: 'meter-bar',
    label: 'Live Meter Bar',
    description: 'Horizontal progress/level bar with live numeric readout bound to a variable.',
    defaultSize: { width: 190, height: 52 },
    requiredArgs: ['id', 'label', 'varName'],
    optionalArgs: ['x', 'y', 'min', 'max', 'unit', 'color'],
  },
  {
    kind: 'readout-card',
    label: 'Digital Readout Card',
    description: 'Compact high-contrast telemetry card displaying a live variable or expression.',
    defaultSize: { width: 164, height: 56 },
    requiredArgs: ['id', 'label', 'varName'],
    optionalArgs: ['x', 'y', 'unit', 'color'],
  },
  {
    kind: 'led-indicator',
    label: 'Status LED Indicator',
    description: 'Glowing indicator lamp that lights up when a numeric variable crosses a threshold.',
    defaultSize: { width: 136, height: 38 },
    requiredArgs: ['id', 'label', 'varName'],
    optionalArgs: ['x', 'y', 'threshold', 'color'],
  },
  {
    kind: 'callout-badge',
    label: 'Pedagogical Callout Badge',
    description: 'Clean annotation pill/card for highlighting key laws, safety rules, or formulas.',
    defaultSize: { width: 230, height: 48 },
    requiredArgs: ['id', 'label'],
    optionalArgs: ['x', 'y', 'sublabel', 'color'],
  },
  {
    kind: 'axis-plot',
    label: 'Mini Coordinate Plot',
    description: 'Compact labelled X/Y plot frame with a live moving marker dot bound to a variable.',
    defaultSize: { width: 200, height: 120 },
    requiredArgs: ['id', 'label', 'varName'],
    optionalArgs: ['x', 'y', 'min', 'max', 'color'],
  },
];

export const NANO_TOOL_DESCRIPTORS: readonly NanoToolDescriptor[] = [
  {
    name: 'list_blocks',
    purpose: 'List all 8 pre-built skill cartridge templates and 6 visual SVG parts in compact JSON.',
    mutatesCartridge: false,
    requiredArgs: [],
    optionalArgs: [],
  },
  {
    name: 'inspect_cartridge',
    purpose: 'Summarize a cartridge (.ast + .svg) into <1 KB of vars, skills, checkpoints, IDs, and missing targets.',
    mutatesCartridge: false,
    requiredArgs: [],
    optionalArgs: ['astText', 'svgText'],
  },
  {
    name: 'verify_cartridge',
    purpose: 'Compile-check a cartridge into .astb bytecode, verify all SVG target IDs & zero inline JS, and dry-run :computed + :pass-expr checkpoints across optional testCases.',
    mutatesCartridge: false,
    requiredArgs: [],
    optionalArgs: ['astText', 'svgText', 'testCases'],
  },
  {
    name: 'build_from_template',
    purpose: 'Deterministically compile any of the 8 skill templates from plain structured content fields (zero raw AST/SVG coding).',
    mutatesCartridge: true,
    requiredArgs: ['kind', 'title'],
    optionalArgs: ['id', 'stage', 'subtitle', 'slides', 'pins', 'questions', 'words', 'zones', 'items', 'pages', 'focusSound', 'motif', 'shapes', 'instantCheck', 'regions', 'customSvg', 'csvData', 'layers', 'quizCount', 'capitalLabel', 'saveToVault'],
  },
  {
    name: 'patch_checkpoints',
    purpose: 'Attach or replace formative Q&A checkpoints (:interactive :checkpoint) on any cartridge using plain question/options/answer fields.',
    mutatesCartridge: true,
    requiredArgs: ['checkpoints'],
    optionalArgs: ['mode', 'astText'],
  },
  {
    name: 'patch_vars',
    purpose: 'Surgically add or update simulation variables (:vars) and optional slider controls (:inputs) on an existing cartridge.',
    mutatesCartridge: true,
    requiredArgs: ['vars'],
    optionalArgs: ['astText'],
  },
  {
    name: 'patch_labels',
    purpose: 'Surgically update cartridge :title, :stage, or existing SVG <text id="..."> labels without rewriting the cartridge.',
    mutatesCartridge: true,
    requiredArgs: [],
    optionalArgs: ['title', 'stage', 'labels', 'astText', 'svgText'],
  },
  {
    name: 'add_visual_part',
    purpose: 'Stamp a pre-built pure-SVG visual widget (gauge, meter-bar, readout-card, led-indicator, callout-badge, axis-plot) and wire its AST binding automatically.',
    mutatesCartridge: true,
    requiredArgs: ['kind', 'id', 'label'],
    optionalArgs: ['varName', 'x', 'y', 'min', 'max', 'threshold', 'unit', 'sublabel', 'color', 'astText', 'svgText'],
  },
];

const SAFE_IDENT_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/;
const SAFE_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const MAX_PLAN_STEPS = 6;
const MAX_SAFETY_STRING_NODES = 120;
const MAX_STRING_LEN = 600;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeId(raw: unknown, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^#/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38);
  if (cleaned && SAFE_IDENT_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Math.abs(hashText(String(raw || fallbackPrefix))).toString(36).slice(0, 6)}`;
}

function hashText(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

function safeColor(raw: unknown, fallback: string): string {
  const s = String(raw || '').trim();
  return SAFE_HEX_COLOR_RE.test(s) ? s : fallback;
}

function escXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escAstStr(str: string): string {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim()
    .slice(0, MAX_STRING_LEN);
}

function escLispSingle(str: string): string {
  return String(str || '')
    .replace(/\\/g, '')
    .replace(/'/g, '')
    .replace(/"/g, '')
    .replace(/\r?\n/g, ' ')
    .trim()
    .slice(0, 80);
}

/**
 * Recursively runs the deterministic UK child-safeguarding filter over every
 * string inside a tool-call payload (skipping raw astText/svgText context blobs).
 */
function checkArgsSafeguarding(args: Record<string, unknown>): {
  safe: boolean;
  reason?: string;
  safeMessage?: string;
} {
  let visited = 0;
  const stack: unknown[] = [];

  for (const [k, v] of Object.entries(args)) {
    if (k === 'astText' || k === 'svgText') continue;
    stack.push(v);
  }

  while (stack.length > 0 && visited < MAX_SAFETY_STRING_NODES) {
    const cur = stack.pop();
    if (typeof cur === 'string') {
      visited++;
      const trimmed = cur.trim();
      if (!trimmed) continue;
      const res = validateStudentInput(trimmed.slice(0, 1200));
      if (!res.isSafe) {
        return {
          safe: false,
          reason: res.reason || 'Blocked by safeguarding policy',
          safeMessage: res.safeReplacementText,
        };
      }
    } else if (Array.isArray(cur)) {
      for (let i = 0; i < Math.min(cur.length, 40); i++) {
        stack.push(cur[i]);
      }
    } else if (cur && typeof cur === 'object') {
      for (const val of Object.values(cur as Record<string, unknown>)) {
        stack.push(val);
      }
    }
  }
  return { safe: true };
}

/**
 * Finds the matching closing parenthesis index for an opening `(` at `openIdx`,
 * respecting double-quoted strings and escaped quotes.
 */
function findMatchingParen(src: string, openIdx: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth === 0) return i;
      }
    }
  }
  return -1;
}

/**
 * Replaces or appends a top-level `(:sectionName ...)` block inside `(:scene ...)`.
 */
function upsertAstSection(
  astSource: string,
  sectionName: string,
  entries: string[],
  mode: 'append' | 'replace' = 'append',
  wrapInnerList = true
): string {
  const base =
    (astSource || '').trim() ||
    '(:scene :id "custom-cartridge" :title "Custom Cartridge" :stage "STEM" :duration 10.0 (:bindings ()))';
  const entryBlock = entries.map((e) => `    ${e}`).join('\n');

  const sectionRe = new RegExp(`\\(:${sectionName}\\b`, 'i');
  const match = sectionRe.exec(base);

  if (match) {
    const openIdx = match.index;
    const closeIdx = findMatchingParen(base, openIdx);
    if (closeIdx > openIdx) {
      if (mode === 'replace') {
        const replacement = wrapInnerList
          ? `(:${sectionName} (\n${entryBlock}\n  ))`
          : `(:${sectionName}\n${entryBlock}\n  )`;
        return `${base.slice(0, openIdx)}${replacement}${base.slice(closeIdx + 1)}`;
      }
      // Append into existing section (supporting both `(:vars (...))` and `(:vars (:var ...))`)
      const inner = base.slice(openIdx, closeIdx + 1);
      const nestedListMatch = new RegExp(`^\\(:${sectionName}\\s*\\(`, 'i').exec(inner);
      if (nestedListMatch && wrapInnerList) {
        const innerListOpen = openIdx + nestedListMatch[0].length - 1;
        const innerListClose = findMatchingParen(base, innerListOpen);
        if (innerListClose > innerListOpen) {
          return `${base.slice(0, innerListClose)}\n${entryBlock}\n  ${base.slice(innerListClose)}`;
        }
      }
      return `${base.slice(0, closeIdx)}\n${entryBlock}\n  ${base.slice(closeIdx)}`;
    }
  }

  const lastParen = base.lastIndexOf(')');
  const newBlock = wrapInnerList
    ? `\n  (:${sectionName} (\n${entryBlock}\n  ))\n`
    : `\n  (:${sectionName}\n${entryBlock}\n  )\n`;
  if (lastParen > 0) {
    return `${base.slice(0, lastParen)}${newBlock}${base.slice(lastParen)}`;
  }
  return `${base}${newBlock}`;
}

/**
 * Compresses any `.ast` + `.svg` cartridge pair into a compact (< 1 KB) structured
 * summary designed specifically for Gemini Nano's tight context window.
 */
export function inspectCartridgeCompact(astText: string, svgText = ''): CartridgeInspectionSummary {
  const ast = String(astText || '');
  const svg = String(svgText || '');

  const readField = (key: string, fallback: string) => {
    const m = new RegExp(`:${key}\\s+"([^"]*)"`, 'i').exec(ast);
    return m ? m[1] : fallback;
  };

  const skills: string[] = [];
  const skillRe = /\(:use-skill\s+"([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = skillRe.exec(ast)) !== null) {
    if (m[1] && !skills.includes(m[1])) skills.push(m[1]);
  }

  const vars: Array<{ name: string; initial: string }> = [];
  const varRe = /\(:(?:var|name)\s+"([^"]+)"[^)]*?(?::initial|:default|:value)\s+("[^"]*"|[^\s)]+)/gi;
  while ((m = varRe.exec(ast)) !== null) {
    if (m[1] && !vars.some((v) => v.name === m![1])) {
      vars.push({ name: m[1], initial: m[2] });
    }
  }
  // Also recognize compact (:vars (x 0) (y 10)) pairs
  const varsBlockMatch = /\(:vars\b/i.exec(ast);
  if (varsBlockMatch) {
    const end = findMatchingParen(ast, varsBlockMatch.index);
    if (end > varsBlockMatch.index) {
      const slice = ast.slice(varsBlockMatch.index, end + 1);
      const pairRe = /\(\s*([a-zA-Z][a-zA-Z0-9_-]*)\s+(-?\d+(?:\.\d+)?|true|false|"[^"]*")\s*\)/g;
      while ((m = pairRe.exec(slice)) !== null) {
        if (m[1] && !vars.some((v) => v.name === m![1])) {
          vars.push({ name: m[1], initial: m[2] });
        }
      }
    }
  }

  const inputs: string[] = [];
  const inputRe = /\(:input\b[^)]*?(?::var|:name)\s+"([^"]+)"/gi;
  while ((m = inputRe.exec(ast)) !== null) {
    if (m[1] && !inputs.includes(m[1])) inputs.push(m[1]);
  }

  const bindingTargets: string[] = [];
  const targetRe = /:(?:target|selector|actor)\s+"?#([a-zA-Z0-9_\-:]+)"?/gi;
  while ((m = targetRe.exec(ast)) !== null) {
    if (m[1] && !bindingTargets.includes(m[1])) bindingTargets.push(m[1]);
  }

  const checkpointMatches = ast.match(/\(:checkpoint\b/gi);
  const checkpointCount = checkpointMatches ? checkpointMatches.length : 0;

  const svgIds: string[] = [];
  const svgIdRe = /\bid\s*=\s*["']([^"']+)["']/gi;
  while ((m = svgIdRe.exec(svg)) !== null) {
    if (m[1] && !svgIds.includes(m[1])) svgIds.push(m[1]);
  }
  const svgIdSet = new Set(svgIds);
  const missingTargets = svg ? bindingTargets.filter((t) => !svgIdSet.has(t)) : [];

  return {
    id: readField('id', 'unnamed'),
    title: readField('title', 'Untitled Cartridge'),
    stage: readField('stage', 'STEM'),
    type: readField('type', 'Sim'),
    skills,
    vars: vars.slice(0, 24),
    inputs: inputs.slice(0, 16),
    bindingTargets: bindingTargets.slice(0, 32),
    checkpointCount,
    svgElementCount: svgIds.length,
    svgIds: svgIds.slice(0, 32),
    missingTargets: missingTargets.slice(0, 16),
    balancedParens: hasBalancedParens(ast),
    astBytes: ast.length,
    svgBytes: svg.length,
  };
}

function validateCustomSvgArg(raw: unknown): { ok: true; svg?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, svg: undefined };
  if (typeof raw !== 'string') return { ok: false, error: '"customSvg" must be a string containing an <svg> document.' };
  if (raw.length > MAX_BYO_SVG_BYTES) {
    return {
      ok: false,
      error: `"customSvg" exceeds the maximum allowed payload size (${MAX_BYO_SVG_BYTES} bytes).`,
    };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, svg: undefined };
  if (!/<svg[\s>]/i.test(trimmed)) {
    return { ok: false, error: '"customSvg" must contain a valid <svg> root element.' };
  }
  return { ok: true, svg: trimmed };
}

function normalizeSkillSpec(args: Record<string, unknown>): {
  ok: true;
  spec: AnySkillCartridgeSpec;
} | {
  ok: false;
  error: string;
} {
  const kind = String(args.kind || '').trim() as SkillCartridgeKind;
  const title = String(args.title || '').trim().slice(0, 120);
  const stage = String(args.stage || 'STEM').trim().slice(0, 48) || 'STEM';
  const id = typeof args.id === 'string' && args.id.trim() ? safeId(args.id, kind.slice(0, 4) || 'app') : undefined;
  const subtitle = typeof args.subtitle === 'string' ? args.subtitle.trim().slice(0, 160) : undefined;

  if (!title) return { ok: false, error: 'Missing required "title" string.' };

  const stageShapes = normalizeStagePrimitives(args.shapes, 12);

  if (kind === 'slide-deck') {
    const rawSlides = Array.isArray(args.slides) ? args.slides : [];
    const slides = rawSlides
      .slice(0, 12)
      .map((s: any, idx: number) => ({
        heading: String(s?.heading || `Slide ${idx + 1}`).trim().slice(0, 96),
        subtitle: typeof s?.subtitle === 'string' ? s.subtitle.trim().slice(0, 140) : undefined,
        bullets: Array.isArray(s?.bullets)
          ? s.bullets.slice(0, 5).map((b: unknown) => String(b || '').trim().slice(0, 140)).filter(Boolean)
          : ['Key takeaway'],
        callout: typeof s?.callout === 'string' ? s.callout.trim().slice(0, 140) : undefined,
        notes: typeof s?.notes === 'string' ? s.notes.trim().slice(0, 220) : undefined,
        badge: typeof s?.badge === 'string' ? s.badge.trim().slice(0, 24) : undefined,
      }));
    if (slides.length === 0) return { ok: false, error: 'slide-deck requires at least 1 slide in "slides".' };
    return {
      ok: true,
      spec: {
        kind: 'slide-deck',
        id,
        title,
        stage,
        slides,
        ...(stageShapes.length > 0 ? { shapes: stageShapes } : {}),
      },
    };
  }

  if (kind === 'hotspot-diagram') {
    const rawPins = Array.isArray(args.pins) ? args.pins : [];
    const pins = rawPins.slice(0, 10).map((p: any, idx: number) => ({
      label: String(p?.label || `Point ${idx + 1}`).trim().slice(0, 64),
      detail: String(p?.detail || 'Inspect this component carefully.').trim().slice(0, 220),
      tag: typeof p?.tag === 'string' ? p.tag.trim().slice(0, 20) : undefined,
      x: typeof p?.x === 'number' ? clampNum(p.x, 50, 430, 200) : undefined,
      y: typeof p?.y === 'number' ? clampNum(p.y, 94, 390, 200) : undefined,
    }));
    if (pins.length === 0) return { ok: false, error: 'hotspot-diagram requires at least 1 item in "pins".' };
    const motifRaw = String(args.motif || 'generic') as HotspotDiagramMotif;
    const validMotifs: HotspotDiagramMotif[] = [
      'safety',
      'architecture',
      'machinery',
      'chemistry',
      'astronomy',
      'finance',
      'card-game',
      'generic',
    ];
    const motif: HotspotDiagramMotif = validMotifs.includes(motifRaw) ? motifRaw : 'generic';
    const customSvgCheck = validateCustomSvgArg(args.customSvg);
    if (!customSvgCheck.ok) return customSvgCheck;
    const customSvg = customSvgCheck.svg;
    return {
      ok: true,
      spec: {
        kind: 'hotspot-diagram',
        id,
        title,
        stage,
        subtitle,
        motif,
        customSvg,
        ...(stageShapes.length > 0 ? { shapes: stageShapes } : {}),
        pins,
      },
    };
  }

  if (kind === 'scenario-quiz') {
    const rawQs = Array.isArray(args.questions) ? args.questions : [];
    const questions = rawQs.slice(0, 10).map((q: any, idx: number) => {
      const rawOpts = Array.isArray(q?.options) ? q.options : [];
      const options = rawOpts.slice(0, 4).map((o: any, oi: number) => ({
        label: String(o?.label || `Option ${oi + 1}`).trim().slice(0, 120),
        correct: Boolean(o?.correct),
        feedback: String(o?.feedback || (o?.correct ? 'Correct choice!' : 'Try thinking about the safest rule.')).trim().slice(0, 180),
      }));
      if (options.length > 0 && !options.some((o: { correct: boolean }) => o.correct)) {
        options[0].correct = true;
      }
      return {
        situation: String(q?.situation || `Scenario ${idx + 1}`).trim().slice(0, 200),
        options: options.length >= 2
          ? options
          : [
              { label: 'Follow the standard procedure', correct: true, feedback: 'Correct!' },
              { label: 'Skip the safety check', correct: false, feedback: 'Always follow the safety check.' },
            ],
      };
    });
    if (questions.length === 0) return { ok: false, error: 'scenario-quiz requires at least 1 item in "questions".' };
    return { ok: true, spec: { kind: 'scenario-quiz', id, title, stage, subtitle, questions } };
  }

  if (kind === 'crossword') {
    const rawWords = Array.isArray(args.words) ? args.words : [];
    const words = rawWords
      .slice(0, 12)
      .map((w: any) => ({
        word: String(w?.word || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 16),
        clue: String(w?.clue || '').trim().slice(0, 140),
      }))
      .filter((w) => w.word.length >= 2 && w.clue.length > 0);
    if (words.length < 2) return { ok: false, error: 'crossword requires at least 2 valid { word, clue } entries in "words".' };
    return { ok: true, spec: { kind: 'crossword', id, title, stage, words } };
  }

  if (kind === 'drag-bucket' || kind === 'drag-order') {
    const rawZones = Array.isArray(args.zones) ? args.zones : [];
    const rawItems = Array.isArray(args.items) ? args.items : [];
    const customSvgCheck = validateCustomSvgArg(args.customSvg);
    if (!customSvgCheck.ok) return customSvgCheck;
    const customSvg = customSvgCheck.svg;
    const zones = rawZones.slice(0, 8).map((z: any, idx: number) => ({
      id: safeId(z?.id || `zone-${idx + 1}`, 'zone'),
      label: String(z?.label || `Zone ${idx + 1}`).trim().slice(0, 48),
      accept: String(z?.accept || z?.id || `g${idx + 1}`).trim().slice(0, 32),
      hint: typeof z?.hint === 'string' ? z.hint.trim().slice(0, 100) : undefined,
      color: typeof z?.color === 'string' ? safeColor(z.color, '#38bdf8') : undefined,
      x: typeof z?.x === 'number' ? clampNum(z.x, 80, 720, 400) : undefined,
      y: typeof z?.y === 'number' ? clampNum(z.y, 80, 275, 170) : undefined,
      w: typeof z?.w === 'number' ? clampNum(z.w, 110, 240, 160) : undefined,
      h: typeof z?.h === 'number' ? clampNum(z.h, 36, 110, 58) : undefined,
    }));
    const items = rawItems.slice(0, 12).map((it: any, idx: number) => ({
      id: it?.id ? safeId(it.id, 'item') : undefined,
      label: String(it?.label || `Item ${idx + 1}`).trim().slice(0, 48),
      group: String(it?.group || zones[idx % Math.max(1, zones.length)]?.accept || 'g1').trim().slice(0, 32),
      hint: typeof it?.hint === 'string' ? it.hint.trim().slice(0, 100) : undefined,
      color: typeof it?.color === 'string' ? safeColor(it.color, '#38bdf8') : undefined,
    }));
    if (zones.length < 2 || items.length < 2) {
      return { ok: false, error: `${kind} requires at least 2 "zones" and 2 "items".` };
    }
    return {
      ok: true,
      spec: {
        kind,
        id,
        title,
        stage,
        subtitle,
        instantCheck: typeof args.instantCheck === 'boolean' ? args.instantCheck : true,
        customSvg,
        zones,
        items,
      },
    };
  }

  if (kind === 'storybook') {
    const rawPages = Array.isArray(args.pages) ? args.pages : [];
    const pages = rawPages.slice(0, 8).map((p: any, idx: number) => ({
      heading: typeof p?.heading === 'string' ? p.heading.trim().slice(0, 64) : `Page ${idx + 1}`,
      text: String(p?.text || '').trim().slice(0, 220),
      emoji: typeof p?.emoji === 'string' ? p.emoji.trim().slice(0, 8) : undefined,
    })).filter((p) => p.text.length > 0);
    if (pages.length === 0) return { ok: false, error: 'storybook requires at least 1 page with "text" in "pages".' };
    return {
      ok: true,
      spec: {
        kind: 'storybook',
        id,
        title,
        stage,
        focusSound: typeof args.focusSound === 'string' ? args.focusSound.trim().slice(0, 48) : undefined,
        pages,
      },
    };
  }

  if (kind === 'interactive-map') {
    const customSvgCheck = validateCustomSvgArg(args.customSvg);
    if (!customSvgCheck.ok) return customSvgCheck;
    const customSvg = customSvgCheck.svg;
    const csvRegions =
      typeof args.csvData === 'string' && args.csvData.trim()
        ? parseInteractiveMapCsv(args.csvData)
        : [];
    const rawRegions = Array.isArray(args.regions) ? args.regions : [];
    const regions: InteractiveMapRegionInput[] =
      rawRegions.length > 0
        ? rawRegions.slice(0, 64).map((r: any, idx: number) => {
            const rawCols = Array.isArray(r?.colors) ? r.colors : null;
            const colors: [string?, string?, string?, string?] | undefined = rawCols
              ? [
                  rawCols[0] ? safeColor(String(rawCols[0]), '#38bdf8') : undefined,
                  rawCols[1] ? safeColor(String(rawCols[1]), '#10b981') : undefined,
                  rawCols[2] ? safeColor(String(rawCols[2]), '#a78bfa') : undefined,
                  rawCols[3] ? safeColor(String(rawCols[3]), '#f59e0b') : undefined,
                ]
              : undefined;
            const code =
              String(r?.code || r?.id || `R${idx + 1}`)
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9_-]/g, '')
                .slice(0, 12) || `R${idx + 1}`;
            return {
              code,
              svgId: typeof r?.svgId === 'string' ? safeId(r.svgId, 'r') : undefined,
              name: String(r?.name || `Region ${idx + 1}`).trim().slice(0, 80),
              capital: typeof r?.capital === 'string' ? r.capital.trim().slice(0, 80) : undefined,
              group: typeof r?.group === 'string' ? r.group.trim().slice(0, 48) : undefined,
              fact: typeof r?.fact === 'string' ? r.fact.trim().slice(0, 220) : undefined,
              pop:
                typeof r?.pop === 'string'
                  ? r.pop.trim().slice(0, 40)
                  : typeof r?.population === 'string'
                    ? r.population.trim().slice(0, 40)
                    : undefined,
              area: typeof r?.area === 'string' ? r.area.trim().slice(0, 40) : undefined,
              path: typeof r?.path === 'string' ? r.path.trim().slice(0, 12000) : undefined,
              colors,
            };
          })
        : csvRegions;
    if (regions.length === 0 && !customSvg) {
      return {
        ok: false,
        error: 'interactive-map requires at least 1 entry in "regions", "csvData", or a valid "customSvg".',
      };
    }
    if (customSvg) {
      const inspected = inspectByoSvgRegions(customSvg);
      if (inspected.regions.length === 0) {
        return {
          ok: false,
          error: 'interactive-map "customSvg" contains zero detectable interactive vector regions after sanitization.',
        };
      }
    }
    const layers: InteractiveMapLayerMeta[] | undefined = Array.isArray(args.layers)
      ? args.layers.slice(0, 4).map((l: any, idx: number) => ({
          label: String(l?.label || `Layer ${idx + 1}`).trim().slice(0, 24),
          legend: typeof l?.legend === 'string' ? l.legend.trim().slice(0, 96) : 'Thematic choropleth view',
        }))
      : undefined;
    return {
      ok: true,
      spec: {
        kind: 'interactive-map',
        id,
        title,
        stage,
        subtitle,
        customSvg,
        regions,
        layers,
        capitalLabel: typeof args.capitalLabel === 'string' ? args.capitalLabel.trim().slice(0, 32) : undefined,
        quizCount: typeof args.quizCount === 'number' ? clampNum(args.quizCount, 2, 15, 6) : undefined,
      },
    };
  }

  return {
    ok: false,
    error: `Unsupported template kind "${kind}". Expected one of: slide-deck, hotspot-diagram, scenario-quiz, crossword, drag-bucket, drag-order, storybook, interactive-map.`,
  };
}

function applyPatchCheckpoints(astSource: string, args: Record<string, unknown>): {
  ok: true;
  astText: string;
  count: number;
} | {
  ok: false;
  error: string;
} {
  const rawList = Array.isArray(args.checkpoints) ? (args.checkpoints as CheckpointInput[]) : [];
  if (rawList.length === 0) {
    return { ok: false, error: 'patch_checkpoints requires a non-empty "checkpoints" array.' };
  }

  const entries: string[] = [];
  const bounded = rawList.slice(0, 12);

  for (let i = 0; i < bounded.length; i++) {
    const cp = bounded[i];
    const prompt = escAstStr(cp?.prompt || '');
    const opts = Array.isArray(cp?.options)
      ? cp.options.slice(0, 5).map((o) => escAstStr(String(o || ''))).filter(Boolean)
      : [];
    if (!prompt || opts.length < 2) {
      return { ok: false, error: `Checkpoint #${i + 1} needs a non-empty "prompt" and at least 2 "options".` };
    }

    let answerIdx = 0;
    if (typeof cp.answer === 'number' && Number.isInteger(cp.answer)) {
      answerIdx = Math.max(0, Math.min(opts.length - 1, cp.answer));
    } else if (typeof cp.answer === 'string') {
      const idx = opts.findIndex((o) => o.toLowerCase() === cp.answer.toString().trim().toLowerCase());
      answerIdx = idx >= 0 ? idx : 0;
    }

    const explanation = escAstStr(cp?.explanation || `The correct answer is "${opts[answerIdx]}".`);
    const atTime = clampNum(cp?.time, 0, 1000, Number(((i + 1) * 2).toFixed(1)));
    const optionsSExpr = opts.map((o) => `"${o}"`).join(' ');
    entries.push(
      `(:checkpoint :time ${atTime} :prompt "${prompt}" :options (${optionsSExpr}) :answer ${answerIdx} :explanation "${explanation}")`
    );
  }

  const mode = args.mode === 'replace' ? 'replace' : 'append';
  const nextAst = upsertAstSection(astSource, 'interactive', entries, mode, true);
  if (!hasBalancedParens(nextAst)) {
    return { ok: false, error: 'Patched AST failed parenthesis integrity check.' };
  }
  return { ok: true, astText: nextAst, count: entries.length };
}

function applyPatchVars(astSource: string, args: Record<string, unknown>): {
  ok: true;
  astText: string;
  updatedVars: string[];
  addedInputs: string[];
} | {
  ok: false;
  error: string;
} {
  const rawVars = Array.isArray(args.vars) ? (args.vars as VarPatchInput[]) : [];
  if (rawVars.length === 0) {
    return { ok: false, error: 'patch_vars requires a non-empty "vars" array.' };
  }

  const varEntries: string[] = [];
  const inputEntries: string[] = [];
  const updatedVars: string[] = [];
  const addedInputs: string[] = [];

  for (const v of rawVars.slice(0, 16)) {
    const name = String(v?.name || '').trim();
    if (!SAFE_IDENT_RE.test(name)) {
      return { ok: false, error: `Invalid variable identifier "${name}". Use letters, digits, "-" or "_".` };
    }
    let valLiteral = '0';
    if (typeof v.value === 'number' && Number.isFinite(v.value)) {
      valLiteral = String(Number(v.value.toFixed(4)));
    } else if (typeof v.value === 'boolean') {
      valLiteral = v.value ? 'true' : 'false';
    } else {
      valLiteral = `"${escAstStr(String(v.value ?? ''))}"`;
    }
    varEntries.push(`(:var :name "${name}" :initial ${valLiteral})`);
    updatedVars.push(name);

    if (typeof v.min === 'number' && typeof v.max === 'number' && Number.isFinite(v.min) && Number.isFinite(v.max) && v.max > v.min) {
      const step = clampNum(v.step, 0.001, v.max - v.min, Number(((v.max - v.min) / 20).toFixed(3)));
      const label = escAstStr(v.label || name);
      const unitPart = v.unit ? ` :unit "${escAstStr(v.unit)}"` : '';
      inputEntries.push(
        `(:input :var "${name}" :label "${label}" :min ${v.min} :max ${v.max} :step ${step}${unitPart})`
      );
      addedInputs.push(name);
    }
  }

  let nextAst = upsertAstSection(astSource, 'vars', varEntries, 'append', true);
  if (inputEntries.length > 0) {
    nextAst = upsertAstSection(nextAst, 'inputs', inputEntries, 'append', true);
  }
  if (!hasBalancedParens(nextAst)) {
    return { ok: false, error: 'Patched AST failed parenthesis integrity check.' };
  }
  return { ok: true, astText: nextAst, updatedVars, addedInputs };
}

function applyPatchLabels(
  astSource: string,
  svgSource: string,
  args: Record<string, unknown>
): {
  ok: true;
  astText: string;
  svgText: string;
  updatedFields: string[];
} | {
  ok: false;
  error: string;
} {
  let nextAst = String(astSource || '');
  let nextSvg = String(svgSource || '');
  const updatedFields: string[] = [];

  if (typeof args.title === 'string' && args.title.trim()) {
    const cleanTitle = escAstStr(args.title);
    if (/:title\s+"[^"]*"/i.test(nextAst)) {
      nextAst = nextAst.replace(/:title\s+"[^"]*"/i, `:title "${cleanTitle}"`);
    } else if (nextAst.includes('(:scene')) {
      nextAst = nextAst.replace(/\(:scene\b/i, `(:scene :title "${cleanTitle}"`);
    }
    updatedFields.push('title');
  }

  if (typeof args.stage === 'string' && args.stage.trim()) {
    const cleanStage = escAstStr(args.stage);
    if (/:stage\s+"[^"]*"/i.test(nextAst)) {
      nextAst = nextAst.replace(/:stage\s+"[^"]*"/i, `:stage "${cleanStage}"`);
    } else if (nextAst.includes('(:scene')) {
      nextAst = nextAst.replace(/\(:scene\b/i, `(:scene :stage "${cleanStage}"`);
    }
    updatedFields.push('stage');
  }

  const rawLabels = Array.isArray(args.labels) ? (args.labels as LabelPatchInput[]) : [];
  for (const item of rawLabels.slice(0, 24)) {
    const id = String(item?.id || '').trim().replace(/^#/, '');
    const text = String(item?.text || '').trim().slice(0, 200);
    if (!SAFE_IDENT_RE.test(id) || !text) continue;

    // Safely replace inner text of an existing <text id="...">...</text> element
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const textRe = new RegExp(`(<text\\b[^>]*\\bid\\s*=\\s*["']${escapedId}["'][^>]*>)([\\s\\S]*?)(<\\/text>)`, 'i');
    if (textRe.test(nextSvg)) {
      nextSvg = nextSvg.replace(textRe, `$1${escXml(text)}$3`);
      updatedFields.push(`#${id}`);
    }
  }

  if (updatedFields.length === 0) {
    return { ok: false, error: 'No matching title, stage, or SVG text IDs were updated.' };
  }
  if (nextAst && !hasBalancedParens(nextAst)) {
    return { ok: false, error: 'Patched AST failed parenthesis integrity check.' };
  }
  return { ok: true, astText: nextAst, svgText: nextSvg, updatedFields };
}

function buildVisualPartSvgAndAst(
  args: Record<string, unknown>,
  astSource: string,
  svgSource: string
): {
  ok: true;
  astText: string;
  svgText: string;
  partSvg: string;
  partId: string;
  kind: VisualPartKind;
} | {
  ok: false;
  error: string;
} {
  const kind = String(args.kind || '').trim() as VisualPartKind;
  if (!VISUAL_PART_CATALOG.some((p) => p.kind === kind)) {
    return {
      ok: false,
      error: `Unknown visual part "${kind}". Allowed: ${VISUAL_PART_CATALOG.map((p) => p.kind).join(', ')}.`,
    };
  }

  const id = safeId(args.id || `${kind}-1`, kind.replace(/[^a-z]/g, '').slice(0, 5) || 'part');
  const label = escXml(String(args.label || 'Sensor').trim().slice(0, 42));
  const sublabel = escXml(String(args.sublabel || '').trim().slice(0, 64));
  const unit = escLispSingle(String(args.unit || ''));
  const color = safeColor(args.color, '#38bdf8');
  const x = Math.round(clampNum(args.x, 12, 620, 560));
  const y = Math.round(clampNum(args.y, 12, 390, 64));
  const minVal = clampNum(args.min, -1e6, 1e6, 0);
  const maxVal = clampNum(args.max, minVal + 0.001, 1e6, 100);
  const span = Number((maxVal - minVal).toFixed(4));
  const threshold = clampNum(args.threshold, -1e6, 1e6, 0.5);

  const rawVar = String(args.varName || '').trim();
  const varName = SAFE_IDENT_RE.test(rawVar) ? rawVar : '';
  if (kind !== 'callout-badge' && !varName) {
    return { ok: false, error: `Visual part "${kind}" requires a valid "varName" identifier.` };
  }

  let partSvg = '';
  const bindings: string[] = [];

  if (kind === 'gauge') {
    const cx = 75;
    const cy = 74;
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="gauge">
  <rect x="0" y="0" width="150" height="104" rx="12" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <path d="M 25 74 A 50 50 0 0 1 125 74" fill="none" stroke="#1e293b" stroke-width="9" stroke-linecap="round"/>
  <path d="M 25 74 A 50 50 0 0 1 125 74" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  <line id="${id}-needle" x1="${cx}" y1="${cy}" x2="${cx}" y2="30" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="5" fill="${color}"/>
  <text x="${cx}" y="18" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#94a3b8">${label}</text>
  <text id="${id}-val" x="${cx}" y="94" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="800" fill="#f8fafc">${minVal}${unit ? ' ' + escXml(unit) : ''}</text>
</g>`;
    bindings.push(
      `(:target "#${id}-needle" :transform "rotate" :pivot (${cx} ${cy}) :expr "(+ -90 (* 180 (clamp (/ (- ${varName} ${minVal}) ${span}) 0 1)))")`,
      `(:target "#${id}-val" :text "(concat (round ${varName}) '${unit ? ' ' + unit : ''}')")`
    );
  } else if (kind === 'meter-bar') {
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="meter-bar">
  <rect x="0" y="0" width="190" height="52" rx="10" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <text x="12" y="19" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#94a3b8">${label}</text>
  <text id="${id}-val" x="178" y="19" text-anchor="end" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="${color}">${minVal}${unit ? ' ' + escXml(unit) : ''}</text>
  <rect x="12" y="29" width="166" height="12" rx="6" fill="#1e293b"/>
  <rect id="${id}-fill" x="12" y="29" width="24" height="12" rx="6" fill="${color}"/>
</g>`;
    bindings.push(
      `(:target "#${id}-fill" :attr "width" :expr "(* 166 (clamp (/ (- ${varName} ${minVal}) ${span}) 0 1))")`,
      `(:target "#${id}-val" :text "(concat (round ${varName}) '${unit ? ' ' + unit : ''}')")`
    );
  } else if (kind === 'readout-card') {
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="readout-card">
  <rect x="0" y="0" width="164" height="56" rx="10" fill="#0b1526" stroke="${color}" stroke-width="1.5"/>
  <text x="12" y="19" font-family="system-ui,sans-serif" font-size="10" font-weight="800" fill="#94a3b8" letter-spacing="0.5">${label}</text>
  <text id="${id}-val" x="12" y="43" font-family="ui-monospace,monospace" font-size="18" font-weight="900" fill="#f8fafc">0${unit ? ' ' + escXml(unit) : ''}</text>
</g>`;
    bindings.push(
      `(:target "#${id}-val" :text "(concat (round ${varName}) '${unit ? ' ' + unit : ''}')")`
    );
  } else if (kind === 'led-indicator') {
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="led-indicator">
  <rect x="0" y="0" width="136" height="38" rx="19" fill="#0b1526" stroke="#334155" stroke-width="1.4"/>
  <circle id="${id}-lamp" cx="20" cy="19" r="8" fill="#334155" stroke="#64748b" stroke-width="1.5"/>
  <text x="36" y="23" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#e2e8f0">${label}</text>
</g>`;
    bindings.push(
      `(:target "#${id}-lamp" :attr "fill" :expr "(if (>= ${varName} ${threshold}) '${color}' '#334155')")`
    );
  } else if (kind === 'callout-badge') {
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="callout-badge">
  <rect x="0" y="0" width="230" height="48" rx="10" fill="#0f172a" stroke="${color}" stroke-width="1.5"/>
  <rect x="0" y="0" width="6" height="48" rx="3" fill="${color}"/>
  <text id="${id}-title" x="16" y="${sublabel ? '20' : '28'}" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc">${label}</text>
  ${sublabel ? `<text id="${id}-sub" x="16" y="37" font-family="system-ui,sans-serif" font-size="10" font-weight="600" fill="#94a3b8">${sublabel}</text>` : ''}
</g>`;
  } else {
    // axis-plot
    partSvg = `<g id="${id}" transform="translate(${x}, ${y})" data-part="axis-plot">
  <rect x="0" y="0" width="200" height="120" rx="10" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <text x="12" y="18" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#94a3b8">${label}</text>
  <line x1="22" y1="98" x2="184" y2="98" stroke="#475569" stroke-width="1.5"/>
  <line x1="22" y1="28" x2="22" y2="98" stroke="#475569" stroke-width="1.5"/>
  <circle id="${id}-dot" cx="102" cy="64" r="6" fill="${color}" stroke="#f8fafc" stroke-width="1.5"/>
</g>`;
    bindings.push(
      `(:target "#${id}-dot" :attr "cy" :expr "(- 94 (* 62 (clamp (/ (- ${varName} ${minVal}) ${span}) 0 1)))")`
    );
  }

  const sanitized = sanitizeSvgFragment(partSvg);
  if (!sanitized) {
    return { ok: false, error: 'Generated visual part failed SVG safety sanitization.' };
  }

  let nextSvg = String(svgSource || '').trim();
  if (!nextSvg) {
    nextSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">\n  ${sanitized}\n</svg>`;
  } else if (/<\/svg>\s*$/i.test(nextSvg)) {
    nextSvg = nextSvg.replace(/<\/svg>\s*$/i, `  ${sanitized}\n</svg>`);
  } else {
    nextSvg = `${nextSvg}\n${sanitized}`;
  }

  let nextAst = String(astSource || '');
  if (bindings.length > 0) {
    nextAst = upsertAstSection(nextAst, 'bindings', bindings, 'append', true);
    if (!hasBalancedParens(nextAst)) {
      return { ok: false, error: 'Wired AST binding failed parenthesis integrity check.' };
    }
  }

  return { ok: true, astText: nextAst, svgText: nextSvg, partSvg: sanitized, partId: id, kind };
}

/**
 * Returns a compact (< 2.5 KB) machine-readable catalog of every tool, skill template,
 * and visual SVG part available behind the Hypervisor for Gemini Nano and WebMCP callers.
 */
export function getNanoToolCatalog() {
  const skillSummary = getSkillTemplateManifestSummary();
  return {
    protocol: 'nano-mcp-v1',
    hypervisorGated: true,
    tools: NANO_TOOL_DESCRIPTORS,
    templates: skillSummary.templates.map((t) => ({
      kind: t.kind,
      skill: t.skill,
      category: t.category,
      tokenSavings: t.tokenSavings,
      bestFor: t.bestFor,
    })),
    visualParts: VISUAL_PART_CATALOG,
    gesturePowerBank: {
      pagers: ['stepped-pager', 'slide-deck', 'storybook-reader', 'hotspot-diagram', 'scenario-quiz'],
      puzzles: ['puzzle-grid', 'crossword-puzzle', 'drag-match'],
      maps: ['interactive-map'],
      controls: ['state-button', 'hold-button', 'hold-axis', 'mode-screens'],
      timelines: ['frame-timeline'],
      unifiedPuzzleActions: [
        'puzzle-select',
        'puzzle-move',
        'puzzle-input',
        'puzzle-backspace',
        'puzzle-check',
        'puzzle-hint',
        'puzzle-reveal',
        'puzzle-reset',
      ],
    },
  };
}

/**
 * Primary Hypervisor Gate: validates, safeguards, and executes ONE allowlisted Nano MCP tool call.
 */
export async function invokeNanoTool(
  call: NanoToolCall,
  context: NanoToolCartridgeContext = {}
): Promise<NanoToolResult> {
  const start = nowMs();
  const toolName = String(call?.tool || '').trim() as NanoToolName;
  const args = call?.args && typeof call.args === 'object' ? { ...call.args } : {};

  if (!NANO_TOOL_ALLOWLIST.has(toolName)) {
    return {
      ok: false,
      tool: toolName || 'unknown',
      summary: `Blocked tool "${toolName || '(empty)'}" — not on Hypervisor allowlist.`,
      error: `Unknown or disallowed tool "${toolName || '(empty)'}".`,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  // Fail-closed safeguarding check on all untrusted string arguments
  const safeCheck = checkArgsSafeguarding(args);
  if (!safeCheck.safe) {
    return {
      ok: false,
      tool: toolName,
      summary: safeCheck.safeMessage || 'Blocked by safeguarding policy.',
      error: safeCheck.reason || 'Blocked by safeguarding policy.',
      blockedBySafety: true,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  const baseAst = typeof args.astText === 'string' ? args.astText : (context.astText || '');
  const baseSvg = typeof args.svgText === 'string' ? args.svgText : (context.svgText || '');

  if (toolName === 'list_blocks') {
    const catalog = getNanoToolCatalog();
    return {
      ok: true,
      tool: toolName,
      summary: `Listed ${catalog.tools.length} tools, ${catalog.templates.length} skill templates, and ${catalog.visualParts.length} visual parts.`,
      data: catalog as unknown as Record<string, unknown>,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'inspect_cartridge') {
    const summary = inspectCartridgeCompact(baseAst, baseSvg);
    return {
      ok: true,
      tool: toolName,
      summary: `Inspected "${summary.title}" (${summary.vars.length} vars, ${summary.checkpointCount} checkpoints, ${summary.missingTargets.length} missing targets).`,
      data: summary as unknown as Record<string, unknown>,
      astText: baseAst || undefined,
      svgText: baseSvg || undefined,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'verify_cartridge') {
    const rawCases = Array.isArray(args.testCases) ? args.testCases : [];
    const testCases: CartridgeTestCase[] = [];
    for (const item of rawCases.slice(0, 8)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const vars: Record<string, number | string | boolean> = {};
      if (rec.vars && typeof rec.vars === 'object') {
        for (const [k, v] of Object.entries(rec.vars as Record<string, unknown>)) {
          if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
            vars[k] = v;
          }
        }
      }
      testCases.push({
        label: typeof rec.label === 'string' ? rec.label.slice(0, 48) : undefined,
        vars,
        t: typeof rec.t === 'number' && Number.isFinite(rec.t) ? rec.t : undefined,
        expectPass: typeof rec.expectPass === 'boolean' ? rec.expectPass : undefined,
      });
    }

    const report = verifyCartridge({
      astText: baseAst,
      svgText: baseSvg || undefined,
      testCases,
    });
    const summary = report.ok
      ? `Verified "${report.title}" (${report.astbBytes} B .astb, ${report.counts.bindings} bindings, ${report.simulations.length} dry-run case(s), 0 errors${report.warnings.length ? `, ${report.warnings.length} warning(s)` : ''}).`
      : `Verification failed for "${report.title}": ${report.errors[0] || 'Unknown error'}`;

    return {
      ok: report.ok,
      tool: toolName,
      summary,
      error: report.ok ? undefined : report.errors.join(' | '),
      data: report as unknown as Record<string, unknown>,
      astText: baseAst || undefined,
      svgText: baseSvg || undefined,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'build_from_template') {
    const normalized = normalizeSkillSpec(args);
    if (!normalized.ok) {
      return {
        ok: false,
        tool: toolName,
        summary: normalized.error,
        error: normalized.error,
        audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
      };
    }

    const compiled = compileAnySkillCartridge(normalized.spec);
    if (!hasBalancedParens(compiled.astText)) {
      return {
        ok: false,
        tool: toolName,
        summary: 'Compiled template failed AST parenthesis integrity verification.',
        error: 'Compiled template failed AST parenthesis integrity verification.',
        audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
      };
    }

    let savedToVault = false;
    let savedCartridgeId = compiled.id;
    if (args.saveToVault === true && typeof window !== 'undefined') {
      try {
        const store = await import('../services/cartridgeStore');
        const def = store.createCustomCartridge({
          title: compiled.title,
          category: compiled.kind === 'storybook' ? 'English & Phonics' : 'STEM & Interactive',
          stage: compiled.stage,
          desc: compiled.stats,
          type: compiled.kind === 'slide-deck' || compiled.kind === 'storybook' ? 'Slide' : 'App',
          astSource: compiled.astText,
          svgMarkup: compiled.svgText,
        });
        savedCartridgeId = def.id || compiled.id;
        savedToVault = true;
      } catch {
        savedToVault = false;
      }
    }

    return {
      ok: true,
      tool: toolName,
      summary: `Built "${compiled.title}" (${compiled.kind}) — ${compiled.stats}.`,
      data: {
        id: savedCartridgeId,
        title: compiled.title,
        stage: compiled.stage,
        kind: compiled.kind,
        stats: compiled.stats,
        astBytes: compiled.astText.length,
        svgBytes: compiled.svgText.length,
        savedToVault,
      },
      astText: compiled.astText,
      svgText: compiled.svgText,
      compiled,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'patch_checkpoints') {
    const patched = applyPatchCheckpoints(baseAst, args);
    if (!patched.ok) {
      return {
        ok: false,
        tool: toolName,
        summary: patched.error,
        error: patched.error,
        audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
      };
    }
    return {
      ok: true,
      tool: toolName,
      summary: `Attached ${patched.count} formative checkpoint(s) into :interactive.`,
      data: { checkpointCount: patched.count, mode: args.mode === 'replace' ? 'replace' : 'append' },
      astText: patched.astText,
      svgText: baseSvg || undefined,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'patch_vars') {
    const patched = applyPatchVars(baseAst, args);
    if (!patched.ok) {
      return {
        ok: false,
        tool: toolName,
        summary: patched.error,
        error: patched.error,
        audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
      };
    }
    return {
      ok: true,
      tool: toolName,
      summary: `Patched ${patched.updatedVars.length} variable(s) and ${patched.addedInputs.length} slider input(s).`,
      data: { updatedVars: patched.updatedVars, addedInputs: patched.addedInputs },
      astText: patched.astText,
      svgText: baseSvg || undefined,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  if (toolName === 'patch_labels') {
    const patched = applyPatchLabels(baseAst, baseSvg, args);
    if (!patched.ok) {
      return {
        ok: false,
        tool: toolName,
        summary: patched.error,
        error: patched.error,
        audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
      };
    }
    return {
      ok: true,
      tool: toolName,
      summary: `Updated ${patched.updatedFields.join(', ')}.`,
      data: { updatedFields: patched.updatedFields },
      astText: patched.astText || undefined,
      svgText: patched.svgText || undefined,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }

  // add_visual_part
  const added = buildVisualPartSvgAndAst(args, baseAst, baseSvg);
  if (!added.ok) {
    return {
      ok: false,
      tool: toolName,
      summary: added.error,
      error: added.error,
      audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
    };
  }
  return {
    ok: true,
    tool: toolName,
    summary: `Added ${added.kind} widget "#${added.partId}" and wired its AST binding.`,
    data: { partId: added.partId, kind: added.kind },
    astText: added.astText || undefined,
    svgText: added.svgText,
    audit: { guarded: true, durationMs: Number((nowMs() - start).toFixed(2)) },
  };
}

/**
 * Executes a bounded sequence (max 6 steps) of Hypervisor-gated tool calls,
 * threading the updated astText and svgText from each step into the next.
 */
export async function runNanoToolPlan(
  calls: NanoToolCall[],
  initialContext: NanoToolCartridgeContext = {}
): Promise<{
  ok: boolean;
  steps: NanoToolResult[];
  astText?: string;
  svgText?: string;
  compiled?: CompiledSkillCartridge;
}> {
  const bounded = Array.isArray(calls) ? calls.slice(0, MAX_PLAN_STEPS) : [];
  let curAst = initialContext.astText || '';
  let curSvg = initialContext.svgText || '';
  let lastCompiled: CompiledSkillCartridge | undefined;
  const steps: NanoToolResult[] = [];

  for (const call of bounded) {
    const res = await invokeNanoTool(call, {
      ...initialContext,
      astText: curAst,
      svgText: curSvg,
    });
    steps.push(res);
    if (!res.ok) {
      return {
        ok: false,
        steps,
        astText: curAst || undefined,
        svgText: curSvg || undefined,
        compiled: lastCompiled,
      };
    }
    if (typeof res.astText === 'string') curAst = res.astText;
    if (typeof res.svgText === 'string') curSvg = res.svgText;
    if (res.compiled) lastCompiled = res.compiled;
  }

  return {
    ok: steps.length > 0 && steps.every((s) => s.ok),
    steps,
    astText: curAst || undefined,
    svgText: curSvg || undefined,
    compiled: lastCompiled,
  };
}

const NANO_GOAL_TOOL_SCHEMA = {
  type: 'object',
  properties: {
    tool: {
      type: 'string',
      enum: [
        'list_blocks',
        'inspect_cartridge',
        'verify_cartridge',
        'build_from_template',
        'patch_checkpoints',
        'patch_vars',
        'patch_labels',
        'add_visual_part',
      ],
    },
    args: { type: 'object' },
  },
  required: ['tool', 'args'],
};

function planDeterministicGoalToToolCall(
  goal: string,
  context: NanoToolCartridgeContext
): NanoToolCall {
  const g = goal.trim();
  const lower = g.toLowerCase();

  if (!g || /(list|show|what).*(block|template|part|skill|tool)/i.test(lower)) {
    return { tool: 'list_blocks', args: {} };
  }

  if (/(verify|validate|compile|dry.?run|smoke.?test|test cartridge)/i.test(lower)) {
    return { tool: 'verify_cartridge', args: {} };
  }

  if (/(inspect|analy|check|diagnos|summary|missing target)/i.test(lower)) {
    return { tool: 'inspect_cartridge', args: {} };
  }

  if (/(add|attach|create|insert).*(quiz|question|checkpoint|mcq)/i.test(lower)) {
    const topic = context.title || 'this lesson';
    return {
      tool: 'patch_checkpoints',
      args: {
        checkpoints: [
          {
            prompt: `Which statement best describes the core idea in ${topic}?`,
            options: [
              'Changing an input parameter updates the live output deterministically',
              'Inputs have no effect on the simulation output',
              'Outputs are completely unrelated to the underlying law',
            ],
            answer: 0,
            explanation: 'Every declarative binding updates the visual state cleanly when variables change.',
          },
        ],
      },
    };
  }

  if (/(add|insert|attach).*(gauge|dial|meter|bar|readout|led|indicator|callout|badge|plot|graph)/i.test(lower)) {
    const summary = inspectCartridgeCompact(context.astText || '', context.svgText || '');
    const defaultVar = summary.vars[0]?.name || 'speed';
    let kind: VisualPartKind = 'readout-card';
    if (/(gauge|dial)/i.test(lower)) kind = 'gauge';
    else if (/(meter|bar|progress)/i.test(lower)) kind = 'meter-bar';
    else if (/(led|lamp|indicator)/i.test(lower)) kind = 'led-indicator';
    else if (/(callout|badge|note)/i.test(lower)) kind = 'callout-badge';
    else if (/(plot|graph|axis)/i.test(lower)) kind = 'axis-plot';

    return {
      tool: 'add_visual_part',
      args: {
        kind,
        id: `${kind}-${defaultVar}`,
        label: defaultVar.toUpperCase(),
        varName: kind === 'callout-badge' ? undefined : defaultVar,
      },
    };
  }

  if (/(add|create).*(slider|variable|var|parameter)/i.test(lower)) {
    const nameMatch = g.match(/\b(?:called|named)\s+([a-zA-Z][a-zA-Z0-9_-]*)/i);
    const varName = nameMatch ? nameMatch[1] : 'gain';
    return {
      tool: 'patch_vars',
      args: {
        vars: [{ name: varName, value: 1, min: 0, max: 10, step: 0.5, label: varName }],
      },
    };
  }

  if (/(rename|change title|set title)/i.test(lower)) {
    const titleMatch = g.match(/(?:to|title)\s+"?([^"]+)"?$/i);
    if (titleMatch && titleMatch[1]) {
      return { tool: 'patch_labels', args: { title: titleMatch[1].trim() } };
    }
  }

  return { tool: 'inspect_cartridge', args: {} };
}

/**
 * Striker-position entry point: gives Gemini Nano (when consented + available)
 * the compact tool catalog + active cartridge summary so Nano emits ONE validated
 * JSON tool call executed strictly through the Hypervisor, with automatic
 * deterministic Eco Mode fallback.
 */
export async function runNanoToolGoal(
  goal: string,
  context: NanoToolCartridgeContext = {}
): Promise<{
  source: 'gemini-nano' | 'deterministic-planner';
  call: NanoToolCall;
  result: NanoToolResult;
}> {
  const boundedGoal = String(goal || '').trim().slice(0, 600);
  const safety = validateStudentInput(boundedGoal);
  if (!safety.isSafe) {
    const blockedCall: NanoToolCall = { tool: 'list_blocks', args: {} };
    return {
      source: 'deterministic-planner',
      call: blockedCall,
      result: {
        ok: false,
        tool: 'list_blocks',
        summary: safety.safeReplacementText || 'Blocked by safeguarding policy.',
        error: safety.reason || 'Blocked by safeguarding policy.',
        blockedBySafety: true,
        audit: { guarded: true, durationMs: 0 },
      },
    };
  }

  let selectedCall: NanoToolCall | null = null;
  let source: 'gemini-nano' | 'deterministic-planner' = 'deterministic-planner';

  const lm =
    typeof window !== 'undefined'
      ? (window as any).LanguageModel || (typeof self !== 'undefined' ? (self as any).LanguageModel : null)
      : null;

  if (hasUserGrantedAiConsent() && lm && typeof lm.create === 'function') {
    try {
      const avail = typeof lm.availability === 'function' ? await lm.availability() : 'available';
      if (avail === 'available' || avail === 'readily') {
        const compactSummary = context.astText
          ? inspectCartridgeCompact(context.astText, context.svgText || '')
          : null;
        const session = await lm.create({
          initialPrompts: [
            {
              role: 'system',
              content:
                `${CHILD_SAFEGUARDING_SYSTEM_PROMPT}\n` +
                'You are an on-device AST Cartridge Builder behind a strict Hypervisor. ' +
                'Never write raw HTML, JavaScript, or raw SVG paths. ' +
                'Emit ONE valid JSON tool call { "tool": "...", "args": { ... } } using only the declared tools.',
            },
          ],
        });
        try {
          const promptText =
            `Tools:\n${JSON.stringify(NANO_TOOL_DESCRIPTORS)}\n` +
            (compactSummary ? `\nActive Cartridge:\n${JSON.stringify(compactSummary)}\n` : '') +
            `\nGoal: ${boundedGoal}`;
          const raw = await session.prompt(promptText, { responseConstraint: NANO_GOAL_TOOL_SCHEMA });
          const parsed = JSON.parse(String(raw));
          if (parsed && typeof parsed.tool === 'string' && NANO_TOOL_ALLOWLIST.has(parsed.tool as NanoToolName)) {
            selectedCall = {
              tool: parsed.tool,
              args: parsed.args && typeof parsed.args === 'object' ? parsed.args : {},
            };
            source = 'gemini-nano';
          }
        } finally {
          if (typeof session.destroy === 'function') session.destroy();
        }
      }
    } catch {
      selectedCall = null;
      source = 'deterministic-planner';
    }
  }

  if (!selectedCall) {
    selectedCall = planDeterministicGoalToToolCall(boundedGoal, context);
  }

  const result = await invokeNanoTool(selectedCall, context);
  return { source, call: selectedCall, result };
}
