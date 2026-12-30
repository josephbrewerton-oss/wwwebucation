// src/engine/actionTupleCodec.ts
/**
 * Unified quote- and parenthesis-aware S-Expression (:act ...) Tuple v2 Codec
 *
 * Shared single-source-of-truth parser & sanitizer for both:
 *  - Gemini Nano Co-Pilot (`src/engine/aicaller.ts`)
 *  - W3C WebMCP Player Bridge (`src/engine/simWebMcpBridge.ts`)
 *
 * Fixes legacy regex limitations:
 *  - Parentheses inside quoted :say / :var strings never truncate (:act ...) blocks.
 *  - Supports repeatable :var, :highlight, and :click slots within one tuple.
 *  - Supports the full unified 12-verb choreography & declarative skill grammar:
 *    :seek, :highlight/:spotlight, :zoom, :orbit, :nudge, :probe-move,
 *    :var, :step, :reset, :click, :action, :say/:narrate.
 */

export const SAFE_ID_SELECTOR_RE = /^#[a-zA-Z0-9_\-:]+$/;
export const SAFE_CLASS_OR_ID_RE = /^[#\.][a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;
export const SAFE_VAR_NAME_RE = /^[a-zA-Z0-9_]+$/;
export const SAFE_ACTION_NAME_RE = /^[a-zA-Z0-9_\-]+$/;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strict allowlist of declarative gesture/skill/playback actions invocable from (:act :action "...").
 * Privileged host directives (site-directive, navigate, load-cartridge, set_gesture_policy)
 * are intentionally excluded.
 */
export const ALLOWED_TUPLE_ACTIONS: ReadonlySet<string> = new Set([
  'step-slide',
  'goto-slide',
  'reset-drop-zones',
  'remediate',
  'map-select',
  'map-layer',
  'map-mode',
  'map-zoom',
  'map-cycle',
  'map-speak',
  'map-quiz-hint',
  'viewport-zoom',
  'viewport-reset',
  'snapshot-undo',
  'snapshot-redo',
  'fx-cycle',
  'fx-clear',
  'text-clear',
  'store-save',
  'store-load',
  'store-clear',
  'call',
  'play',
  'pause',
  'toggle-play',
  'reset',
  'media-key',
  'media-type',
]);

export interface ExtractedActTuple {
  raw: string;
  body: string;
  start: number;
  end: number;
}

export interface TupleToken {
  kind: 'keyword' | 'string' | 'vector' | 'atom';
  value: string;
}

export interface ParsedTupleGestureAction {
  action: string;
  target?: string;
  value?: number | string;
  delta?: number;
}

export interface ParsedTupleSlots {
  seek: number | null;
  highlights: string[];
  zooms: string[];
  orbits: Array<{ theta: number; phi: number }>;
  nudges: Array<{ target: string; dxyz: [number, number, number] }>;
  probes: Array<{ target: string; xyz: [number, number, number] }>;
  vars: Array<{ name: string; value: number | string; wasQuoted: boolean }>;
  steps: number[];
  reset: boolean;
  clicks: string[];
  gestureActions: ParsedTupleGestureAction[];
  says: string[];
  rejectedSelectors: string[];
  rejectedActions: string[];
  slotCount: number;
}

/**
 * Extracts every balanced `(:act ...)` block from arbitrary text without breaking on
 * parentheses inside quoted strings (e.g. `:say "Set voltage (5V)"`).
 */
export function extractActTuples(input: string): ExtractedActTuple[] {
  const results: ExtractedActTuple[] = [];
  if (!input || typeof input !== 'string') return results;

  const lower = input.toLowerCase();
  let searchFrom = 0;

  while (searchFrom < input.length) {
    const start = lower.indexOf('(:act', searchFrom);
    if (start < 0) break;

    const afterHead = start + 5;
    if (afterHead < input.length && !/[\s)]/.test(input[afterHead])) {
      searchFrom = afterHead;
      continue;
    }

    let depth = 0;
    let inQuote: '"' | "'" | null = null;
    let escaped = false;
    let end = -1;

    for (let i = start; i < input.length; i++) {
      const ch = input[i];
      if (inQuote) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === inQuote) {
          inQuote = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '(') {
        depth++;
      } else if (ch === ')') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }

    if (end > start) {
      results.push({
        raw: input.slice(start, end),
        body: input.slice(afterHead, end - 1).trim(),
        start,
        end,
      });
      searchFrom = end;
    } else {
      break;
    }
  }

  return results;
}

/**
 * Strips all balanced `(:act ...)` blocks from text (quote-aware) so prose outside
 * tuples can be recovered cleanly.
 */
export function stripActTuplesFromText(input: string): string {
  const blocks = extractActTuples(input);
  if (blocks.length === 0) return input;
  let out = '';
  let cursor = 0;
  for (const b of blocks) {
    out += input.slice(cursor, b.start);
    cursor = b.end;
  }
  out += input.slice(cursor);
  return out;
}

/**
 * Tokenizes the interior of a `(:act ...)` tuple into keywords, quoted strings,
 * bracket vectors (`[dx dy dz]`), and bare atoms.
 */
export function tokenizeTupleBody(body: string): TupleToken[] {
  const tokens: TupleToken[] = [];
  if (!body) return tokens;

  let i = 0;
  const n = body.length;

  while (i < n) {
    while (i < n && /\s/.test(body[i])) i++;
    if (i >= n) break;

    const ch = body[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let val = '';
      while (i < n) {
        const c = body[i];
        if (c === '\\' && i + 1 < n) {
          val += body[i + 1];
          i += 2;
        } else if (c === quote) {
          i++;
          break;
        } else {
          val += c;
          i++;
        }
      }
      tokens.push({ kind: 'string', value: val });
      continue;
    }

    if (ch === '[') {
      const start = i + 1;
      i++;
      while (i < n && body[i] !== ']') i++;
      const inner = body.slice(start, i).trim();
      if (i < n && body[i] === ']') i++;
      tokens.push({ kind: 'vector', value: inner });
      continue;
    }

    const start = i;
    while (i < n && !/[\s()[\]"']/.test(body[i])) i++;
    const word = body.slice(start, i);
    if (!word) {
      i++;
      continue;
    }
    if (word.startsWith(':')) {
      tokens.push({ kind: 'keyword', value: word.toLowerCase() });
    } else {
      tokens.push({ kind: 'atom', value: word });
    }
  }

  return tokens;
}

function parseVector3(raw: string): [number, number, number] | null {
  const nums = raw.split(/[\s,]+/).filter(Boolean).map(Number);
  if (nums.length !== 3 || nums.some((v) => !Number.isFinite(v))) return null;
  return [nums[0], nums[1], nums[2]];
}

export function sanitizeTupleSelector(
  raw: string,
  allowClassSelector = false
): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.trim().replace(/^['"]|['"]$/g, '');
  if (!clean || /[<>'"`;(){}]/.test(clean) || clean.toLowerCase().includes('script')) {
    return null;
  }
  if (allowClassSelector) {
    if (clean.includes(':')) return null;
    if (SAFE_CLASS_OR_ID_RE.test(clean)) return clean;
    if (/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(clean)) return `#${clean}`;
    return null;
  }
  return SAFE_ID_SELECTOR_RE.test(clean) ? clean : null;
}

/**
 * Parses a tokenized `(:act ...)` body into validated structured slots.
 */
export function parseTupleBodySlots(
  body: string,
  opts?: { allowClassSelector?: boolean }
): ParsedTupleSlots {
  const allowClass = Boolean(opts?.allowClassSelector);
  const tokens = tokenizeTupleBody(body);

  const out: ParsedTupleSlots = {
    seek: null,
    highlights: [],
    zooms: [],
    orbits: [],
    nudges: [],
    probes: [],
    vars: [],
    steps: [],
    reset: false,
    clicks: [],
    gestureActions: [],
    says: [],
    rejectedSelectors: [],
    rejectedActions: [],
    slotCount: 0,
  };

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.kind !== 'keyword') {
      i++;
      continue;
    }

    const kw = tok.value;

    if (kw === ':seek') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const p = parseFloat(next.value);
        if (Number.isFinite(p)) {
          out.seek = Math.max(0, Math.min(1, p));
          out.slotCount++;
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':highlight' || kw === ':spotlight') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const sel = sanitizeTupleSelector(next.value, allowClass);
        if (sel) {
          out.highlights.push(sel);
          out.slotCount++;
        } else {
          out.rejectedSelectors.push(next.value);
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':zoom') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const sel = sanitizeTupleSelector(next.value, allowClass);
        if (sel) {
          out.zooms.push(sel);
          out.slotCount++;
        } else {
          out.rejectedSelectors.push(next.value);
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':click') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const sel = sanitizeTupleSelector(next.value, allowClass);
        if (sel) {
          out.clicks.push(sel);
          out.slotCount++;
        } else {
          out.rejectedSelectors.push(next.value);
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':action') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const actName = next.value.trim().toLowerCase();
        let consumed = 2;
        const parsedAction: ParsedTupleGestureAction = { action: actName };

        // Parse optional trailing modifiers (:target, :val, :delta) scoped to this :action
        while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
          const mod = tokens[i + consumed].value;
          const modVal = tokens[i + consumed + 1];
          if (mod === ':target' && modVal && modVal.kind !== 'keyword') {
            const sel = sanitizeTupleSelector(modVal.value, allowClass);
            if (sel) parsedAction.target = sel;
            else out.rejectedSelectors.push(modVal.value);
            consumed += 2;
          } else if (mod === ':val' && modVal && modVal.kind !== 'keyword') {
            const num = Number(modVal.value);
            parsedAction.value = modVal.kind === 'string' || Number.isNaN(num) ? modVal.value : num;
            consumed += 2;
          } else if (mod === ':delta' && modVal && modVal.kind !== 'keyword') {
            const num = parseFloat(modVal.value);
            if (Number.isFinite(num)) parsedAction.delta = num;
            consumed += 2;
          } else {
            break;
          }
        }

        if (SAFE_ACTION_NAME_RE.test(actName) && ALLOWED_TUPLE_ACTIONS.has(actName)) {
          out.gestureActions.push(parsedAction);
          out.slotCount++;
        } else {
          out.rejectedActions.push(next.value);
        }
        i += consumed;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':orbit' || kw === ':rotate-camera' || kw === ':camera') {
      let theta: number | null = null;
      let phi: number | null = null;
      let consumed = 1;
      while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
        const sub = tokens[i + consumed].value;
        const val = tokens[i + consumed + 1];
        if (sub === ':theta' && val && val.kind !== 'keyword') {
          const n = parseFloat(val.value);
          if (Number.isFinite(n)) theta = n;
          consumed += 2;
        } else if (sub === ':phi' && val && val.kind !== 'keyword') {
          const n = parseFloat(val.value);
          if (Number.isFinite(n)) phi = n;
          consumed += 2;
        } else {
          break;
        }
      }
      if (theta !== null && phi !== null) {
        out.orbits.push({ theta, phi });
        out.slotCount++;
      }
      i += consumed;
      continue;
    }

    if (kw === ':nudge' || kw === ':probe-move') {
      const isNudge = kw === ':nudge';
      let target: string | null = null;
      let vec: [number, number, number] | null = null;
      let consumed = 1;
      while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
        const sub = tokens[i + consumed].value;
        const val = tokens[i + consumed + 1];
        if (sub === ':target' && val && val.kind !== 'keyword') {
          const sel = sanitizeTupleSelector(val.value, allowClass);
          if (sel) target = sel;
          else out.rejectedSelectors.push(val.value);
          consumed += 2;
        } else if ((isNudge ? sub === ':dxyz' : sub === ':xyz') && val && val.kind === 'vector') {
          vec = parseVector3(val.value);
          consumed += 2;
        } else {
          break;
        }
      }
      if (target && vec) {
        if (isNudge) out.nudges.push({ target, dxyz: vec });
        else out.probes.push({ target, xyz: vec });
        out.slotCount++;
      }
      i += consumed;
      continue;
    }

    if (kw === ':var') {
      const nameTok = tokens[i + 1];
      const valTok = tokens[i + 2];
      if (nameTok && valTok && nameTok.kind !== 'keyword' && valTok.kind !== 'keyword') {
        const vName = nameTok.value.trim();
        if (SAFE_VAR_NAME_RE.test(vName) && !FORBIDDEN_KEYS.has(vName)) {
          const numVal = Number(valTok.value);
          const wasQuoted = valTok.kind === 'string';
          const value: number | string = !wasQuoted && Number.isFinite(numVal) ? numVal : valTok.value;
          out.vars.push({ name: vName, value, wasQuoted });
          out.slotCount++;
        }
        i += 3;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':step') {
      const next = tokens[i + 1];
      if (next && next.kind !== 'keyword') {
        const idx = parseInt(next.value, 10);
        if (Number.isFinite(idx) && idx >= 0) {
          out.steps.push(idx);
          out.slotCount++;
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (kw === ':reset') {
      out.reset = true;
      out.slotCount++;
      i++;
      continue;
    }

    if (kw === ':say' || kw === ':narrate') {
      const next = tokens[i + 1];
      if (next && next.kind === 'string') {
        const text = next.value.trim();
        if (text) {
          out.says.push(text);
          out.slotCount++;
        }
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    i++;
  }

  return out;
}
