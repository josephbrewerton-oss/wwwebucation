// src/engine/cartridgeVerifier.ts
/**
 * Deterministic Zero-Eval AST Cartridge Verifier & Dry-Run Simulator
 *
 * Single canonical verification entry point shared by:
 *  1. Gemini Nano (`verify_cartridge` tool in `nanoToolBus.ts`)
 *  2. External WebMCP browser agents (`site_invoke_nano_tool` in `nanoSiteManager.ts`)
 *  3. Studio UI, CLI audits, and developer/agent smoke tests
 *
 * Guarantees:
 *  - Zero `eval` / `new Function` / DOM / Node-only dependencies (100% browser & Node safe).
 *  - Real `.astb` binary compilation & round-trip deserialization via `astBytecode.ts`.
 *  - Safe Pure-Lisp evaluation of `:computed` vars and `:pass-expr` lab goals across test cases.
 *  - Expanded SVG `#id` target cross-checking, inline-JS rejection, and performance advisories.
 */

import { hasBalancedParens } from './nanoRemixCopilot';
import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
  type BytecodeCompiledScene,
} from '../utils/astBytecode';

export interface CartridgeTestCase {
  label?: string;
  vars?: Record<string, number | string | boolean>;
  t?: number;
  expectPass?: boolean;
}

export interface VerifyCartridgeOptions {
  astText: string;
  svgText?: string;
  testCases?: CartridgeTestCase[];
  maxComputedKeys?: number;
}

export interface CartridgeCheckpointEval {
  index: number;
  title?: string;
  passExpr: string;
  passed: boolean;
}

export interface CartridgeSimulationCheck {
  label: string;
  t: number;
  vars: Record<string, number | string | boolean>;
  computed: Record<string, number | string | boolean>;
  checkpoints: CartridgeCheckpointEval[];
  expectPassMatched?: boolean;
  evalErrors: string[];
}

export interface CartridgeVerificationReport {
  ok: boolean;
  id: string;
  title: string;
  type: string;
  hostedVm?: 'bbc-vm' | 'pico8-vm' | 'swf-vm';
  astbBytes: number;
  counts: {
    vars: number;
    computed: number;
    bindings: number;
    gestures: number;
    checkpoints: number;
    goalCheckpoints: number;
    skills: number;
    svgIds: number;
  };
  errors: string[];
  warnings: string[];
  missingTargets: string[];
  simulations: CartridgeSimulationCheck[];
}

type LispNode =
  | { kind: 'num'; val: number }
  | { kind: 'str'; val: string }
  | { kind: 'bool'; val: boolean }
  | { kind: 'nil' }
  | { kind: 'sym'; name: string }
  | { kind: 'list'; items: LispNode[] };

const MAX_LISP_DEPTH = 48;
const MAX_TEST_CASES = 8;

const LEGACY_SKILL_ALIASES = ['stage-timeline', 'swf-timeline', 'sprite-timeline'];

const FORBIDDEN_EXPR_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /=>/, label: 'inline JS arrow function (=>)' },
  { re: /\bfunction\s*\(/, label: 'inline JS function()' },
  { re: /\bdocument\s*\./, label: 'raw DOM access (document.)' },
  { re: /\bwindow\s*\./, label: 'raw global access (window.)' },
  { re: /\beval\s*\(/, label: 'forbidden eval()' },
  { re: /\bnew\s+Function\b/, label: 'forbidden new Function' },
];

function tokenizeLispExpr(src: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch <= ' ') {
      i++;
      continue;
    }
    if (ch === ';') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let out = quote;
      i++;
      while (i < n && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < n) {
          out += src[i] + src[i + 1];
          i += 2;
        } else {
          out += src[i];
          i++;
        }
      }
      if (i >= n) throw new Error('Unterminated string literal in expression');
      out += quote;
      i++;
      tokens.push(out);
      continue;
    }
    let start = i;
    while (i < n && src[i] > ' ' && src[i] !== '(' && src[i] !== ')' && src[i] !== ';') {
      i++;
    }
    tokens.push(src.slice(start, i));
  }
  return tokens;
}

function unescapeStringToken(tok: string): string {
  const inner = tok.slice(1, -1);
  return inner.replace(/\\(["'\\nrt])/g, (_m, c: string) => {
    if (c === 'n') return '\n';
    if (c === 'r') return '\r';
    if (c === 't') return '\t';
    return c;
  });
}

function parseLispTokens(tokens: string[]): LispNode {
  let pos = 0;
  const parseOne = (depth: number): LispNode => {
    if (depth > MAX_LISP_DEPTH) throw new Error('Expression nesting depth exceeded');
    if (pos >= tokens.length) throw new Error('Unexpected end of expression');
    const tok = tokens[pos++];
    if (tok === '(') {
      const items: LispNode[] = [];
      while (pos < tokens.length && tokens[pos] !== ')') {
        items.push(parseOne(depth + 1));
      }
      if (pos >= tokens.length || tokens[pos] !== ')') {
        throw new Error('Missing closing parenthesis in expression');
      }
      pos++;
      return { kind: 'list', items };
    }
    if (tok === ')') {
      throw new Error('Unexpected closing parenthesis in expression');
    }
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      return { kind: 'str', val: unescapeStringToken(tok) };
    }
    if (tok === 'true') return { kind: 'bool', val: true };
    if (tok === 'false') return { kind: 'bool', val: false };
    if (tok === 'nil' || tok === 'null') return { kind: 'nil' };
    if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok)) {
      return { kind: 'num', val: Number(tok) };
    }
    return { kind: 'sym', name: tok };
  };

  const root = parseOne(0);
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token "${tokens[pos]}"`);
  }
  return root;
}

function toNum(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === null || v === undefined || v === '') return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

function isTruthy(v: unknown): boolean {
  return Boolean(v);
}

function evalLispNode(
  node: LispNode,
  env: Record<string, unknown>,
  computed: Record<string, unknown>,
  depth = 0
): unknown {
  if (depth > MAX_LISP_DEPTH) throw new Error('Evaluation recursion depth exceeded');

  switch (node.kind) {
    case 'num':
      return node.val;
    case 'str':
      return node.val;
    case 'bool':
      return node.val;
    case 'nil':
      return null;
    case 'sym': {
      const name = node.name;
      if (name === 'PI' || name === 'Math.PI') return Math.PI;
      if (name === 'TAU') return Math.PI * 2;
      if (name === 'E' || name === 'Math.E') return Math.E;
      if (name.startsWith('computed.')) {
        const key = name.slice(9);
        return key in computed ? computed[key] : env[key];
      }
      if (name.startsWith('vars.')) {
        return env[name.slice(5)];
      }
      if (name in env) return env[name];
      if (name in computed) return computed[name];
      return undefined;
    }
    case 'list': {
      if (node.items.length === 0) return null;
      const head = node.items[0];
      if (head.kind !== 'sym') {
        throw new Error('Expression head must be an operator symbol');
      }
      const op = head.name;
      const args = node.items.slice(1);
      const ev = (n: LispNode) => evalLispNode(n, env, computed, depth + 1);

      // Short-circuiting special forms
      if (op === 'if' || op === ':if') {
        if (args.length < 2) return null;
        return isTruthy(ev(args[0])) ? ev(args[1]) : args[2] ? ev(args[2]) : null;
      }
      if (op === 'let' || op === 'let*') {
        const localEnv: Record<string, unknown> = { ...env };
        const bindingsNode = args[0];
        if (bindingsNode && bindingsNode.kind === 'list') {
          for (const pair of bindingsNode.items) {
            if (pair.kind === 'list' && pair.items.length >= 2 && pair.items[0].kind === 'sym') {
              localEnv[pair.items[0].name] = evalLispNode(pair.items[1], localEnv, computed, depth + 1);
            }
          }
        }
        let result: unknown = null;
        for (let bi = 1; bi < args.length; bi++) {
          result = evalLispNode(args[bi], localEnv, computed, depth + 1);
        }
        return result;
      }
      if (op === 'cond') {
        for (const clause of args) {
          if (clause.kind !== 'list' || clause.items.length < 2) continue;
          const testNode = clause.items[0];
          const isElse = testNode.kind === 'sym' && (testNode.name === 'else' || testNode.name === ':else' || testNode.name === 'default' || testNode.name === ':default' || testNode.name === 'true');
          if (isElse || isTruthy(ev(testNode))) {
            return ev(clause.items[1]);
          }
        }
        return null;
      }
      if (op === 'case' || op === 'match') {
        const targetVal = args[0] ? ev(args[0]) : undefined;
        for (let ci = 1; ci < args.length; ci++) {
          const clause = args[ci];
          if (clause.kind !== 'list' || clause.items.length < 2) continue;
          const keyNode = clause.items[0];
          const isElse = keyNode.kind === 'sym' && (keyNode.name === 'else' || keyNode.name === ':else' || keyNode.name === 'default' || keyNode.name === ':default');
          if (isElse) return ev(clause.items[1]);
          if (keyNode.kind === 'list') {
            if (keyNode.items.some((kn) => ev(kn) === targetVal)) return ev(clause.items[1]);
          } else if (ev(keyNode) === targetVal) {
            return ev(clause.items[1]);
          }
        }
        return null;
      }
      if (op === 'and') {
        let last: unknown = true;
        for (const a of args) {
          last = ev(a);
          if (!isTruthy(last)) return last;
        }
        return last;
      }
      if (op === 'or') {
        let last: unknown = false;
        for (const a of args) {
          last = ev(a);
          if (isTruthy(last)) return last;
        }
        return last;
      }
      if (op === '??') {
        for (const a of args) {
          const val = ev(a);
          if (val !== null && val !== undefined) return val;
        }
        return null;
      }
      if (op === 'not') {
        return !isTruthy(args[0] ? ev(args[0]) : false);
      }

      // Eager operators
      const vals = args.map(ev);
      switch (op) {
        case '+':
          return vals.reduce<number>((acc, v) => acc + toNum(v), 0);
        case '-':
          if (vals.length === 0) return 0;
          if (vals.length === 1) return -toNum(vals[0]);
          return vals.slice(1).reduce<number>((acc, v) => acc - toNum(v), toNum(vals[0]));
        case '*':
          return vals.reduce<number>((acc, v) => acc * toNum(v), 1);
        case '/': {
          if (vals.length === 0) return 0;
          return vals.slice(1).reduce<number>((acc, v) => {
            const d = toNum(v);
            return d === 0 ? 0 : acc / d;
          }, toNum(vals[0]));
        }
        case '%':
        case 'mod': {
          const d = toNum(vals[1]);
          return d === 0 ? 0 : toNum(vals[0]) % d;
        }
        case 'pow':
          return Math.pow(toNum(vals[0]), toNum(vals[1]));
        case 'abs':
          return Math.abs(toNum(vals[0]));
        case 'round':
          return Math.round(toNum(vals[0]));
        case 'floor':
          return Math.floor(toNum(vals[0]));
        case 'ceil':
          return Math.ceil(toNum(vals[0]));
        case 'sqrt':
          return Math.sqrt(Math.max(0, toNum(vals[0])));
        case 'sin':
          return Math.sin(toNum(vals[0]));
        case 'cos':
          return Math.cos(toNum(vals[0]));
        case 'tan':
          return Math.tan(toNum(vals[0]));
        case 'asin':
          return Math.asin(Math.max(-1, Math.min(1, toNum(vals[0]))));
        case 'acos':
          return Math.acos(Math.max(-1, Math.min(1, toNum(vals[0]))));
        case 'atan':
          return Math.atan(toNum(vals[0]));
        case 'atan2':
          return Math.atan2(toNum(vals[0]), toNum(vals[1]));
        case 'exp':
          return Math.exp(toNum(vals[0]));
        case 'log':
          return Math.log(Math.max(1e-12, toNum(vals[0])));
        case 'log10':
          return Math.log10(Math.max(1e-12, toNum(vals[0])));
        case 'min':
          return Math.min(...vals.map(toNum));
        case 'max':
          return Math.max(...vals.map(toNum));
        case 'clamp': {
          const x = toNum(vals[0]);
          const lo = toNum(vals[1]);
          const hi = toNum(vals[2]);
          return Math.max(lo, Math.min(hi, x));
        }
        case 'lerp': {
          const a = toNum(vals[0]);
          const b = toNum(vals[1]);
          const f = toNum(vals[2]);
          return a + (b - a) * f;
        }
        case 'map': {
          const x = toNum(vals[0]);
          const inMin = toNum(vals[1]);
          const inMax = toNum(vals[2]);
          const outMin = toNum(vals[3]);
          const outMax = toNum(vals[4]);
          if (inMax === inMin) return outMin;
          return outMin + ((x - inMin) / (inMax - inMin)) * (outMax - outMin);
        }
        case 'rad':
          return (toNum(vals[0]) * Math.PI) / 180;
        case 'deg':
          return (toNum(vals[0]) * 180) / Math.PI;
        case 'dist':
          return Math.hypot(toNum(vals[2]) - toNum(vals[0]), toNum(vals[3]) - toNum(vals[1]));
        case 'smoothstep': {
          const e0 = toNum(vals[0]);
          const e1 = toNum(vals[1]);
          const x = toNum(vals[2]);
          const u = e1 === e0 ? 0 : Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
          return u * u * (3 - 2 * u);
        }
        case '=':
        case '==':
        case '===':
          return vals[0] === vals[1] || (typeof vals[0] === 'number' && typeof vals[1] === 'number' && vals[0] === vals[1]);
        case '!=':
        case '!==':
          return vals[0] !== vals[1];
        case '<':
          return toNum(vals[0]) < toNum(vals[1]);
        case '<=':
          return toNum(vals[0]) <= toNum(vals[1]);
        case '>':
          return toNum(vals[0]) > toNum(vals[1]);
        case '>=':
          return toNum(vals[0]) >= toNum(vals[1]);
        case 'str':
        case 'concat':
          return vals.map((v) => (v === null || v === undefined ? '' : String(v))).join('');
        case 'nth':
        case 'pick': {
          const list = vals.slice(1);
          if (list.length === 0) return '';
          const idx = Math.max(0, Math.min(list.length - 1, Math.round(toNum(vals[0]))));
          return list[idx];
        }
        case 'len': {
          const target = vals[0];
          return typeof target === 'string' || Array.isArray(target) ? target.length : 0;
        }
        case 'upper':
          return String(vals[0] ?? '').toUpperCase();
        case 'lower':
          return String(vals[0] ?? '').toLowerCase();
        case 'fixed':
          return toNum(vals[0]).toFixed(Math.max(0, Math.min(12, Math.floor(toNum(vals[1] ?? 1)))));
        case 'includes':
        case 'contains':
          return String(vals[0] ?? '').includes(String(vals[1] ?? ''));
        case 'substr':
        case 'slice':
          return String(vals[0] ?? '').slice(toNum(vals[1]), vals[2] !== undefined ? toNum(vals[2]) : undefined);
        case 'replace': {
          const s = String(vals[0] ?? '');
          const from = String(vals[1] ?? '');
          const to = String(vals[2] ?? '');
          return from ? s.split(from).join(to) : s;
        }
        case 'char-at': {
          const s = String(vals[0] ?? '');
          const idx = Math.trunc(toNum(vals[1]));
          return idx >= 0 && idx < s.length ? s.charAt(idx) : '';
        }
        case 'int':
          return Math.trunc(toNum(vals[0]));
        case 'num':
          return toNum(vals[0]);
        case 'bool':
          return Boolean(vals[0]);
        case 'hex':
          return Math.max(0, Math.round(toNum(vals[0]))).toString(16).toUpperCase();
        case 'pad-start': {
          const s = String(vals[0] ?? '');
          const n = Math.max(0, Math.min(32, Math.trunc(toNum(vals[1]))));
          const ch = String(vals[2] ?? '0');
          return s.padStart(n, ch);
        }
        case 'fmt-int':
          return Math.round(toNum(vals[0])).toLocaleString('en-US');
        case 'repeat': {
          const s = String(vals[0] ?? '');
          const n = Math.max(0, Math.min(64, Math.floor(toNum(vals[1]))));
          return s.repeat(n);
        }
        case 'bitand':
          return (Math.trunc(toNum(vals[0])) & Math.trunc(toNum(vals[1])));
        case 'bitor':
          return (Math.trunc(toNum(vals[0])) | Math.trunc(toNum(vals[1])));
        case 'bitxor':
          return (Math.trunc(toNum(vals[0])) ^ Math.trunc(toNum(vals[1])));
        case 'shl':
          return (Math.trunc(toNum(vals[0])) << Math.trunc(toNum(vals[1])));
        case 'shr':
          return (Math.trunc(toNum(vals[0])) >> Math.trunc(toNum(vals[1])));
        case 'sineWave': {
          const tVal = toNum(vals[0]);
          const freq = vals[1] !== undefined ? toNum(vals[1]) : 1;
          const amp = vals[2] !== undefined ? toNum(vals[2]) : 1;
          const phase = vals[3] !== undefined ? toNum(vals[3]) : 0;
          return amp * Math.sin(tVal * Math.PI * 2 * freq + phase);
        }
        case 'spring': {
          const p = Math.max(0, toNum(vals[0]));
          const damp = vals[1] !== undefined ? toNum(vals[1]) : 6;
          const freq = vals[2] !== undefined ? toNum(vals[2]) : 15;
          return Math.exp(-damp * p) * Math.cos(freq * p);
        }
        case 'step':
          return toNum(vals[1]) < toNum(vals[0]) ? 0 : 1;
        case 'translate':
          return `translate(${toNum(vals[0]).toFixed(2)}, ${toNum(vals[1] ?? 0).toFixed(2)})`;
        case 'rotate': {
          const d = toNum(vals[0]).toFixed(2);
          return vals[1] != null && vals[2] != null
            ? `rotate(${d} ${toNum(vals[1]).toFixed(2)} ${toNum(vals[2]).toFixed(2)})`
            : `rotate(${d})`;
        }
        case 'scale': {
          const sx = (vals[0] !== undefined ? toNum(vals[0]) : 1).toFixed(3);
          return vals[1] != null ? `scale(${sx}, ${toNum(vals[1]).toFixed(3)})` : `scale(${sx})`;
        }
        case 'morph-path':
          return String(toNum(vals[2]) >= 0.5 ? vals[1] ?? '' : vals[0] ?? '');
        case 'morph-color':
          return String(toNum(vals[2]) >= 0.5 ? vals[1] ?? '#ffffff' : vals[0] ?? '#000000');
        default:
          throw new Error(`Unsupported Lisp operator "${op}"`);
      }
    }
  }
}

/**
 * Safely evaluates a single Pure-Lisp AST expression with zero `eval` / `new Function`.
 */
export function evaluateSafeLispExpression(
  expr: string,
  env: Record<string, unknown>,
  computed: Record<string, unknown> = {}
): { ok: true; value: unknown } | { ok: false; error: string } {
  const trimmed = String(expr || '').trim();
  if (!trimmed) return { ok: true, value: '' };
  try {
    const tokens = tokenizeLispExpr(trimmed);
    if (tokens.length === 0) return { ok: true, value: '' };
    const ast = parseLispTokens(tokens);
    const value = evalLispNode(ast, env, computed, 0);
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return { ok: false, error: `Expression evaluated to non-finite number (${String(value)})` };
    }
    return { ok: true, value };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function collectDynamicPrefixes(scene: BytecodeCompiledScene): string[] {
  const prefixes: string[] = [];
  for (const cw of scene.crosswords || []) {
    if (cw.prefix) prefixes.push(`#${cw.prefix}`);
  }
  for (const mb of scene.matchBoards || []) {
    if (mb.prefix) prefixes.push(`#${mb.prefix}`);
  }
  for (const cl of scene.circuitLabs || []) {
    if (cl.prefix) prefixes.push(`#${cl.prefix}`);
  }
  for (const bb of scene.brickBuilders || []) {
    if (bb.prefix) prefixes.push(`#${bb.prefix}`);
  }
  return prefixes;
}

function stripQuotedLiterals(expr: string): string {
  let out = '';
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += ' ';
      i++;
      while (i < expr.length && expr[i] !== q) {
        if (expr[i] === '\\' && i + 1 < expr.length) i += 2;
        else i++;
      }
      if (i < expr.length) i++;
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

const SCRIPT_FORBIDDEN_IDENT_RE =
  /\b(?:window|document|globalThis|eval|Function|fetch|XMLHttpRequest|WebSocket|Worker|importScripts|localStorage|sessionStorage|indexedDB|__proto__|constructor|prototype|process|require|Reflect|Proxy)\b/g;

function stripJsCommentsAndStrings(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  let quote: string | null = null;
  while (i < n) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\' && i + 1 < n) {
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
        out += ' ';
      }
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ' ';
      i++;
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '*') {
      i += 2;
      while (i + 1 < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i = Math.min(n, i + 2);
      out += ' ';
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function checkBalancedJsDelimiters(codeNoStrings: string): string | null {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  for (let i = 0; i < codeNoStrings.length; i++) {
    const ch = codeNoStrings[i];
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (ch === ')' || ch === '}' || ch === ']') {
      const top = stack.pop();
      if (top !== pairs[ch]) {
        return `mismatched "${ch}"`;
      }
    }
  }
  if (stack.length > 0) {
    return `unclosed "${stack[stack.length - 1]}"`;
  }
  return null;
}

/**
 * Static Safe Mini-JS linter for `(:script ...)` blocks and `:action "call"` bindings.
 */
export function lintSafeScripts(
  scene: BytecodeCompiledScene,
  errors: string[],
  warnings: string[]
): void {
  const scripts = Array.isArray(scene.scripts) ? scene.scripts : [];
  const declaredFns = new Set<string>();

  for (let idx = 0; idx < scripts.length; idx++) {
    const sc = scripts[idx];
    const id = sc?.id || `script_${idx + 1}`;
    const code = typeof sc?.code === 'string' ? sc.code : '';
    if (!code.trim()) {
      warnings.push(`Empty (:script "${id}") block.`);
      continue;
    }
    const stripped = stripJsCommentsAndStrings(code);
    const balErr = checkBalancedJsDelimiters(stripped);
    if (balErr) {
      errors.push(`Syntax error in (:script "${id}"): ${balErr}.`);
    }
    SCRIPT_FORBIDDEN_IDENT_RE.lastIndex = 0;
    const forbidden = new Set<string>();
    let fm: RegExpExecArray | null;
    while ((fm = SCRIPT_FORBIDDEN_IDENT_RE.exec(stripped)) !== null) {
      forbidden.add(fm[0]);
    }
    if (forbidden.size > 0) {
      errors.push(
        `Forbidden sandbox identifier(s) in (:script "${id}"): ${Array.from(forbidden).join(', ')}.`
      );
    }
    const fnRe = /\bfunction\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g;
    let m: RegExpExecArray | null;
    while ((m = fnRe.exec(stripped)) !== null) {
      declaredFns.add(m[1]);
    }
  }

  // Cross-check every declarative (:action "call" :fn "...") against declared script functions
  const gestures = Array.isArray(scene.gestures) ? scene.gestures : [];
  const missingFns = new Set<string>();
  for (const g of gestures) {
    if (!g || typeof g !== 'object') continue;
    const act = typeof g.action === 'string' ? g.action.toLowerCase() : '';
    const fnName = typeof g.fn === 'string' ? g.fn.trim() : '';
    if (act === 'call' && fnName && !fnName.includes('{{')) {
      if (scripts.length === 0 || !declaredFns.has(fnName)) {
        missingFns.add(fnName);
      }
    }
  }
  if (missingFns.size > 0) {
    errors.push(
      `Gesture :action "call" references undeclared script function(s): ${Array.from(missingFns).join(', ')}.`
    );
  }
}

const PRIMITIVE_SUB_SUFFIXES = [
  'body', 'header', 'label', 'nucleus', 'ring', 'ring-back', 'rim', 'pivot', 'lines',
  'face', 'back', 'rank-tl', 'suit-tl', 'rank-br', 'suit-br', 'pip',
  'value', 'band', 'seal', 'badge', 'caption', 'liquid', 'needle', 'ticks',
];

/**
 * Reusable SVG <-> AST cross-validation helper shared by verifyCartridge() and CLI audits.
 */
export function auditCartridgeTargetsAndScripts(
  scene: BytecodeCompiledScene,
  svgText: string
): { errors: string[]; warnings: string[]; missingTargets: string[]; svgIdCount: number } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const missingTargets: string[] = [];
  const svgIdSet = new Set<string>();

  lintSafeScripts(scene, errors, warnings);

  if (svgText && svgText.trim()) {
    if (/<script\b/i.test(svgText)) {
      errors.push('Forbidden <script> element detected in SVG stage.');
    }
    if (/\son[a-z]+\s*=/i.test(svgText)) {
      errors.push('Forbidden inline DOM event handler (on*=) detected in SVG stage.');
    }
    if (/javascript:/i.test(svgText)) {
      errors.push('Forbidden javascript: URI detected in SVG stage.');
    }
    if (/<feGaussianBlur\b/i.test(svgText)) {
      warnings.push('SVG contains <feGaussianBlur>; prefer blur-free radial/linear gradients for 60 FPS on Chromebooks.');
    }

    const idRe = /\bid\s*=\s*["']([^"']+)["']/g;
    let m: RegExpExecArray | null;
    while ((m = idRe.exec(svgText)) !== null) {
      svgIdSet.add(m[1]);
    }

    const addPrimitiveSubIds = (baseId: string) => {
      if (!baseId) return;
      svgIdSet.add(baseId);
      for (const suf of PRIMITIVE_SUB_SUFFIXES) {
        svgIdSet.add(`${baseId}-${suf}`);
      }
      for (let oi = 0; oi < 6; oi++) svgIdSet.add(`${baseId}-orbit-${oi}`);
    };
    const primPlaceholderRe = /<[^>]*\bdata-primitive\s*=\s*["'][^"']+["'][^>]*>/g;
    let pm: RegExpExecArray | null;
    while ((pm = primPlaceholderRe.exec(svgText)) !== null) {
      const pidMatch = pm[0].match(/\bid\s*=\s*["']([^"']+)["']/);
      if (pidMatch) addPrimitiveSubIds(pidMatch[1]);
    }
    for (const sh of scene.shapes || []) {
      if (sh && typeof sh.id === 'string' && sh.id.trim()) {
        addPrimitiveSubIds(sh.id.trim());
      }
    }

    const dynamicPrefixes = collectDynamicPrefixes(scene);
    const runtimeBuiltins = new Set(['#stage-svg', '#scene-root', '#annotation-ink-root']);
    const seenMissing = new Set<string>();
    const checkTargetSelector = (rawTarget: unknown) => {
      const target = typeof rawTarget === 'string' ? rawTarget.trim() : '';
      if (!target.startsWith('#') || target.includes('{{')) return;
      const rootMatch = target.match(/^#([a-zA-Z_][a-zA-Z0-9_:-]*)/);
      if (!rootMatch) return;
      const rootTarget = `#${rootMatch[1]}`;
      if (runtimeBuiltins.has(rootTarget)) return;
      if (dynamicPrefixes.some((p) => rootTarget.startsWith(p))) return;
      if (!svgIdSet.has(rootMatch[1]) && !seenMissing.has(rootTarget)) {
        seenMissing.add(rootTarget);
        missingTargets.push(rootTarget);
      }
    };
    for (const b of scene.bindings || []) {
      checkTargetSelector(b?.target);
    }
    for (const g of scene.gestures || []) {
      checkTargetSelector(g?.target);
    }
    for (const sc of scene.scopes || []) {
      checkTargetSelector(sc?.target);
    }
    for (const ld of scene.ledgers || []) {
      checkTargetSelector(ld?.target);
    }
    for (const mo of scene.motions || []) {
      checkTargetSelector(mo?.target);
    }
    if (missingTargets.length > 0) {
      errors.push(
        `Missing ${missingTargets.length} SVG target ID(s) referenced by bindings/gestures: ${missingTargets.slice(0, 8).join(', ')}${missingTargets.length > 8 ? '…' : ''}`
      );
    }
  } else {
    warnings.push('No svgText provided; skipped SVG target ID cross-check.');
  }

  return { errors, warnings, missingTargets, svgIdCount: svgIdSet.size };
}

function scanSceneExpressionsForForbiddenJs(scene: BytecodeCompiledScene, errors: string[]): void {
  const check = (label: string, expr: unknown) => {
    if (typeof expr !== 'string' || !expr.trim()) return;
    const codeOnly = stripQuotedLiterals(expr);
    for (const pat of FORBIDDEN_EXPR_PATTERNS) {
      if (pat.re.test(codeOnly)) {
        errors.push(`Forbidden ${pat.label} in ${label}`);
      }
    }
  };

  for (const c of scene.computed || []) {
    check(`computed "${c.name}"`, c.expr);
  }
  for (const b of scene.bindings || []) {
    check(`binding "${b.target || b.var || 'unknown'}"`, b.expr);
    check(`binding :when "${b.target || 'unknown'}"`, b.when);
  }
  for (const cp of scene.checkpoints || []) {
    check(`checkpoint :pass-expr`, cp.passExpr);
  }
  for (const g of scene.gestures || []) {
    check(`gesture "${g.target || g.type || 'unknown'}"`, g.valExpr || g.expr);
    check(`gesture :if "${g.target || 'unknown'}"`, g.ifExpr || g.if);
  }
}

function runSimulationCase(
  scene: BytecodeCompiledScene,
  label: string,
  baseVars: Record<string, number | string | boolean>,
  overrideVars: Record<string, number | string | boolean> | undefined,
  t: number,
  expectPass: boolean | undefined,
  maxComputedKeys: number
): CartridgeSimulationCheck {
  const mergedVars: Record<string, number | string | boolean> = {
    ...baseVars,
    ...(overrideVars || {}),
  };
  const env: Record<string, unknown> = {
    ...mergedVars,
    t,
    clock: t * (scene.duration || 10),
    simClock: t * (scene.duration || 10),
    PI: Math.PI,
  };
  const computedAll: Record<string, unknown> = {};
  const evalErrors: string[] = [];

  for (const comp of scene.computed || []) {
    const res = evaluateSafeLispExpression(comp.expr, env, computedAll);
    if (!res.ok) {
      evalErrors.push(`computed "${comp.name}": ${res.error}`);
    } else {
      computedAll[comp.name] = res.value;
      env[comp.name] = res.value;
    }
  }

  const checkpoints: CartridgeCheckpointEval[] = [];
  (scene.checkpoints || []).forEach((cp, idx) => {
    if (!cp.passExpr) return;
    const res = evaluateSafeLispExpression(cp.passExpr, env, computedAll);
    if (!res.ok) {
      evalErrors.push(`checkpoint[${idx}] :pass-expr: ${res.error}`);
      checkpoints.push({ index: idx, title: cp.title, passExpr: cp.passExpr, passed: false });
    } else {
      checkpoints.push({
        index: idx,
        title: cp.title,
        passExpr: cp.passExpr,
        passed: Boolean(res.value),
      });
    }
  });

  // Compact computed snapshot for Nano prompt budget
  const computedCompact: Record<string, number | string | boolean> = {};
  let kept = 0;
  for (const [k, v] of Object.entries(computedAll)) {
    if (kept >= maxComputedKeys) break;
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
      computedCompact[k] = typeof v === 'string' && v.length > 96 ? `${v.slice(0, 93)}...` : v;
      kept++;
    }
  }

  let expectPassMatched: boolean | undefined;
  if (typeof expectPass === 'boolean') {
    const anyPassed = checkpoints.some((c) => c.passed);
    expectPassMatched = anyPassed === expectPass;
    if (!expectPassMatched) {
      evalErrors.push(
        `Test case "${label}" expected pass=${expectPass} but goal checkpoint evaluated to ${anyPassed}.`
      );
    }
  }

  return {
    label,
    t,
    vars: mergedVars,
    computed: computedCompact,
    checkpoints,
    expectPassMatched,
    evalErrors,
  };
}

/**
 * Compiles, round-trips, cross-checks SVG targets, and dry-run simulates a cartridge.
 * Works identically in the browser (Nano / WebMCP / Studio) and Node.js CLI tests.
 */
export function verifyCartridge(options: VerifyCartridgeOptions): CartridgeVerificationReport {
  const astText = String(options.astText || '').trim();
  const svgText = typeof options.svgText === 'string' ? options.svgText : '';
  const maxComputedKeys = Math.max(4, Math.min(32, options.maxComputedKeys ?? 12));

  const errors: string[] = [];
  const warnings: string[] = [];
  const missingTargets: string[] = [];
  const simulations: CartridgeSimulationCheck[] = [];

  if (!astText) {
    return {
      ok: false,
      id: 'unknown',
      title: 'Empty Cartridge',
      type: 'Sim',
      astbBytes: 0,
      counts: { vars: 0, computed: 0, bindings: 0, gestures: 0, checkpoints: 0, goalCheckpoints: 0, skills: 0, svgIds: 0 },
      errors: ['No .ast source text supplied to verify_cartridge.'],
      warnings,
      missingTargets,
      simulations,
    };
  }

  // 1. Structural parenthesis, hosted VM detection & header checks
  const hostedVm: CartridgeVerificationReport['hostedVm'] = /\(\s*:bbc-vm\b/.test(astText)
    ? 'bbc-vm'
    : /\(\s*:pico8-vm\b/.test(astText)
      ? 'pico8-vm'
      : /\(\s*:swf-vm\b/.test(astText)
        ? 'swf-vm'
        : undefined;

  if (!hasBalancedParens(astText)) {
    errors.push('Unbalanced parentheses in .ast S-expression source.');
  }
  const firstLines = astText.split(/\r?\n/).slice(0, 3);
  if (!hostedVm && !firstLines.some((l) => l.trim().startsWith(';; Cartridge:'))) {
    warnings.push('Missing canonical 3-line ;; Nano-readable cartridge header.');
  }
  for (const legacy of LEGACY_SKILL_ALIASES) {
    if (astText.includes(`:use-skill "${legacy}"`)) {
      errors.push(`Deprecated legacy skill "${legacy}" used; migrate to canonical Power Bank skill.`);
    }
  }

  // 2. Real .astb bytecode compilation & round-trip deserialization
  let astbBytes = 0;
  let scene: BytecodeCompiledScene | null = null;
  if (errors.length === 0) {
    try {
      const bin = compileAstTextToBytecode(astText);
      astbBytes = bin.byteLength;
      if (astbBytes < 16) {
        errors.push(`Compiled .astb binary too small (${astbBytes} B).`);
      } else {
        scene = decompileBytecodeToScene(bin);
      }
    } catch (err) {
      errors.push(`AST bytecode compile error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (!scene) {
    return {
      ok: false,
      id: 'unknown',
      title: 'Uncompiled Cartridge',
      type: 'Sim',
      astbBytes,
      counts: { vars: 0, computed: 0, bindings: 0, gestures: 0, checkpoints: 0, goalCheckpoints: 0, skills: 0, svgIds: 0 },
      errors,
      warnings,
      missingTargets,
      simulations,
    };
  }

  // 3. Scan compiled expressions for forbidden inline JavaScript
  scanSceneExpressionsForForbiddenJs(scene, errors);

  // 4. SVG hygiene, expanded binding/gesture/scope/ledger/motion target cross-check & (:script ...) lint
  const auditRes = auditCartridgeTargetsAndScripts(scene, svgText);
  for (const e of auditRes.errors) errors.push(e);
  for (const w of auditRes.warnings) warnings.push(w);
  for (const mt of auditRes.missingTargets) missingTargets.push(mt);
  const svgIdCount = auditRes.svgIdCount;

  // 5. Dry-run simulation of :computed & :pass-expr checkpoints
  const baseVars: Record<string, number | string | boolean> = {};
  for (const [k, raw] of Object.entries(scene.vars || {})) {
    const val = raw && typeof raw === 'object' && 'val' in raw ? (raw as any).val : raw;
    if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
      baseVars[k] = val;
    }
  }

  const defaultRun = runSimulationCase(scene, 'default', baseVars, undefined, 0.5, undefined, maxComputedKeys);
  simulations.push(defaultRun);
  for (const e of defaultRun.evalErrors) errors.push(`[default] ${e}`);

  const userCases = Array.isArray(options.testCases) ? options.testCases.slice(0, MAX_TEST_CASES) : [];
  userCases.forEach((tc, idx) => {
    const label = tc.label || `case-${idx + 1}`;
    const t = typeof tc.t === 'number' && Number.isFinite(tc.t) ? Math.max(0, Math.min(1, tc.t)) : 0.5;
    const run = runSimulationCase(scene!, label, baseVars, tc.vars, t, tc.expectPass, maxComputedKeys);
    simulations.push(run);
    for (const e of run.evalErrors) errors.push(`[${label}] ${e}`);
  });

  const goalCheckpoints = (scene.checkpoints || []).filter((c) => Boolean(c.passExpr)).length;

  return {
    ok: errors.length === 0,
    id: scene.id || 'unknown',
    title: scene.title || 'Untitled',
    type: scene.type || 'Sim',
    ...(hostedVm ? { hostedVm } : {}),
    astbBytes,
    counts: {
      vars: Object.keys(scene.vars || {}).length,
      computed: (scene.computed || []).length,
      bindings: (scene.bindings || []).length,
      gestures: (scene.gestures || []).length,
      checkpoints: (scene.checkpoints || []).length,
      goalCheckpoints,
      skills: (scene.skills || []).length,
      svgIds: svgIdCount,
    },
    errors,
    warnings,
    missingTargets,
    simulations,
  };
}
