#!/usr/bin/env npx tsx
/**
 * scripts/migrate-legacy-js-to-lisp.ts
 *
 * Verified Recursive-Descent JS-Infix -> Pure-Lisp Transpiler for `.ast` Cartridges.
 *
 * - Operates on raw `/static/cartridges/*.ast` files (preserving formatting, comments,
 *   `:for` macros, and `{{...}}` placeholders 100% intact).
 * - Structurally scopes edits ONLY to true AST expression slots.
 * - Verifies EVERY converted expression against:
 *     1) Original JS evaluated via `static/player/ast-expr.js` (`compileAstFn`)
 *     2) Generated Pure Lisp evaluated via `static/player/ast-expr.js` (`compileAstFn`)
 *     3) Generated Pure Lisp evaluated via zero-eval `src/engine/cartridgeVerifier.ts` (`evaluateSafeLispExpression`)
 *   across multiple `(t, vars, computed)` states before accepting any rewrite.
 *
 * Usage:
 *   npx tsx scripts/migrate-legacy-js-to-lisp.ts --dry-run
 *   npx tsx scripts/migrate-legacy-js-to-lisp.ts --write
 *   npx tsx scripts/migrate-legacy-js-to-lisp.ts --dry-run --only times-tables
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { evaluateSafeLispExpression } from '../src/engine/cartridgeVerifier';

// ---------------------------------------------------------------------------
// 1. Load real static/player/ast-expr.js for ground-truth JS + Lisp eval
// ---------------------------------------------------------------------------
interface AstExprRuntime {
  compileAstFn: (expr: string) => (t: number, vars: Record<string, any>, computed: Record<string, any>, M?: any) => any;
  compileAstExpr: (expr: string) => string;
  AstMath: Record<string, (...args: any[]) => any>;
}

function loadAstExprRuntime(): AstExprRuntime {
  const code = fs.readFileSync(path.resolve('static/player/ast-expr.js'), 'utf8');
  const sandbox: Record<string, any> = {
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    console,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'static/player/ast-expr.js' });
  const exp = sandbox.ASTExpr || sandbox;
  const AstMathObj = exp.AstMath || sandbox.AstMath;
  AstMathObj._morphPath = exp.astMorphPath || sandbox.astMorphPath;
  AstMathObj._morphColor = exp.astMorphColor || sandbox.astMorphColor;
  return {
    compileAstFn: exp.compileAstFn || sandbox.compileAstFn,
    compileAstExpr: exp.compileAstExpr || sandbox.compileAstExpr,
    AstMath: AstMathObj,
  };
}

const AST_RUNTIME = loadAstExprRuntime();

function compileTrueJsFn(expr: string): (t: number, vars: Record<string, any>, computed: Record<string, any>) => any {
  const src = `(function(t, vars, computed, M) {
    const { sin, cos, tan, asin, acos, atan, atan2, sqrt, abs, round, floor, ceil, min, max, pow, exp, log, log10, trunc, random } = Math;
    const { clamp, lerp, map, rad, deg, dist, sineWave, smoothstep, step, spring, translate, rotate, scale, fixed } = M;
    const AstMath = M;
    const astMorphPath = M._morphPath;
    const astMorphColor = M._morphColor;
    const PI = Math.PI, E = Math.E;
    with (computed) { with (vars) { return (${expr}); } }
  })`;
  const fn = vm.runInNewContext(src, { Math, Number, String, Boolean, parseInt, parseFloat, isNaN, isFinite });
  return (t, vars, computed) => fn(t, vars, computed, AST_RUNTIME.AstMath);
}

// ---------------------------------------------------------------------------
// 2. Known Lisp Operators (for detecting already-Pure-Lisp expressions)
// ---------------------------------------------------------------------------
const LISP_OPS = new Set([
  '+', '-', '*', '/', '%', 'mod',
  '>', '<', '>=', '<=', '=', '==', '===', '!=', '!==',
  'and', 'or', 'not', '??', 'if', ':if',
  'let', 'let*', 'cond', 'case', 'match', 'nth', 'pick',
  'clamp', 'lerp', 'map', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
  'sqrt', 'abs', 'round', 'floor', 'ceil', 'min', 'max', 'pow', 'exp', 'log', 'log10',
  'random', 'bitand', 'bitor', 'bitxor', 'shl', 'shr',
  'concat', 'str', 'rad', 'deg', 'dist', 'sineWave', 'smoothstep', 'fixed',
  'translate', 'rotate', 'scale', 'step', 'spring',
  'len', 'upper', 'lower', 'slice', 'substr', 'replace', 'contains', 'includes',
  'int', 'num', 'bool', 'char-at', 'hex', 'pad-start', 'fmt-int', 'repeat',
  'morph-path', 'morph-color', 'set-char',
]);

function isAtomicLisp(expr: string): boolean {
  const s = expr.trim();
  if (!s) return true;
  if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return true;
  if (s === 'true' || s === 'false' || s === 'null' || s === 't' || s === 'PI' || s === 'E') return true;
  if (/^[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(s)) return true;
  if (/^\{\{[^}]+\}\}$/.test(s)) return true;
  if (/^'(?:[^'\\]|\\.)*'$/.test(s)) return true;
  return false;
}

function isPureLispSExpr(expr: string): boolean {
  const s = expr.trim();
  if (!s.startsWith('(') || !s.endsWith(')')) return false;
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuote) {
      if (ch === '\\' && i + 1 < s.length) { i++; continue; }
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { inQuote = ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0 && i < s.length - 1) return false; // e.g. (a + b) * c
      if (depth < 0) return false;
    }
  }
  if (depth !== 0 || inQuote !== null) return false;
  const inner = s.slice(1, -1).trim();
  const firstTok = inner.match(/^[^\s()'"`]+/)?.[0] || '';
  return LISP_OPS.has(firstTok);
}

/**
 * Strip `vars.` / `computed.` prefixes inside an already-Pure-Lisp S-expression
 * (ignoring anything inside single/double-quoted string literals).
 */
function stripPrefixesInLisp(expr: string): string {
  let out = '';
  let i = 0;
  let inQuote: string | null = null;
  while (i < expr.length) {
    const ch = expr[i];
    if (inQuote) {
      out += ch;
      if (ch === '\\' && i + 1 < expr.length) {
        out += expr[i + 1];
        i += 2;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      out += ch;
      i++;
      continue;
    }
    if (/[a-zA-Z_$]/.test(ch) && (i === 0 || /[\s(]/.test(expr[i - 1]))) {
      const m = expr.slice(i).match(/^(?:vars|computed)\.([a-zA-Z_$][a-zA-Z0-9_$-]*)/);
      if (m) {
        out += m[1];
        i += m[0].length;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Recursive-Descent JS Expression Tokenizer & Parser
// ---------------------------------------------------------------------------
type TokKind = 'NUM' | 'STR' | 'IDENT' | 'TPL' | 'OP' | 'PUNC' | 'EOF';
interface Tok {
  kind: TokKind;
  val: string;
  raw: string;
}

const MULTI_OPS = ['===', '!==', '>>>', '<=', '>=', '==', '!=', '&&', '||', '??', '**', '<<', '>>'];

function tokenizeJs(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }

    // Template placeholder {{...}}
    if (ch === '{' && src[i + 1] === '{') {
      const end = src.indexOf('}}', i + 2);
      if (end === -1) throw new Error(`Unterminated template placeholder in: ${src}`);
      const raw = src.slice(i, end + 2);
      toks.push({ kind: 'TPL', val: raw, raw });
      i = end + 2;
      continue;
    }

    // String literal
    if (ch === "'" || ch === '"') {
      const quote = ch;
      const start = i++;
      let val = '';
      while (i < n && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < n) {
          const nx = src[i + 1];
          if (nx === 'n') val += '\n';
          else if (nx === 'r') val += '\r';
          else if (nx === 't') val += '\t';
          else if (nx === 'u' && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
            val += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
            i += 6;
            continue;
          } else {
            val += nx;
          }
          i += 2;
        } else {
          val += src[i++];
        }
      }
      if (i >= n) throw new Error(`Unterminated string literal in: ${src}`);
      i++;
      toks.push({ kind: 'STR', val, raw: src.slice(start, i) });
      continue;
    }

    // Number literal (hex, float, leading dot)
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < n && /[0-9]/.test(src[i + 1]))) {
      const start = i;
      if (ch === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        i += 2;
        while (i < n && /[0-9a-fA-F]/.test(src[i])) i++;
      } else {
        while (i < n && /[0-9]/.test(src[i])) i++;
        if (src[i] === '.') {
          i++;
          while (i < n && /[0-9]/.test(src[i])) i++;
        }
        if (src[i] === 'e' || src[i] === 'E') {
          i++;
          if (src[i] === '+' || src[i] === '-') i++;
          while (i < n && /[0-9]/.test(src[i])) i++;
        }
      }
      const raw = src.slice(start, i);
      toks.push({ kind: 'NUM', val: raw, raw });
      continue;
    }

    // Identifier
    if (/[a-zA-Z_$]/.test(ch)) {
      const start = i++;
      while (i < n && /[a-zA-Z0-9_$]/.test(src[i])) i++;
      const raw = src.slice(start, i);
      toks.push({ kind: 'IDENT', val: raw, raw });
      continue;
    }

    // Multi-char operators
    let matchedMulti = false;
    for (const op of MULTI_OPS) {
      if (src.startsWith(op, i)) {
        toks.push({ kind: 'OP', val: op, raw: op });
        i += op.length;
        matchedMulti = true;
        break;
      }
    }
    if (matchedMulti) continue;

    // Single-char ops / punctuators
    if ('+-*/%<>!&|^~?:'.includes(ch)) {
      toks.push({ kind: 'OP', val: ch, raw: ch });
      i++;
      continue;
    }
    if ('()[],.'.includes(ch)) {
      toks.push({ kind: 'PUNC', val: ch, raw: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected char '${ch}' at ${i} in: ${src}`);
  }
  toks.push({ kind: 'EOF', val: '', raw: '' });
  return toks;
}

type JsNode =
  | { type: 'num'; val: number; raw: string }
  | { type: 'str'; val: string }
  | { type: 'bool'; val: boolean }
  | { type: 'null' }
  | { type: 'ident'; name: string }
  | { type: 'tpl'; raw: string }
  | { type: 'array'; items: JsNode[] }
  | { type: 'unary'; op: string; arg: JsNode }
  | { type: 'binary'; op: string; left: JsNode; right: JsNode }
  | { type: 'ternary'; cond: JsNode; cons: JsNode; alt: JsNode }
  | { type: 'member'; obj: JsNode; prop: string }
  | { type: 'index'; obj: JsNode; idx: JsNode }
  | { type: 'call'; callee: JsNode; args: JsNode[] };

function parseJsExpr(src: string): JsNode {
  const toks = tokenizeJs(src);
  let pos = 0;
  const peek = () => toks[pos];
  const consume = () => toks[pos++];
  const expect = (val: string) => {
    const t = consume();
    if (t.val !== val) throw new Error(`Expected '${val}', got '${t.val}' in: ${src}`);
    return t;
  };

  function parseTernary(): JsNode {
    const cond = parseOr();
    if (peek().kind === 'OP' && peek().val === '?') {
      consume();
      const cons = parseTernary();
      expect(':');
      const alt = parseTernary();
      return { type: 'ternary', cond, cons, alt };
    }
    return cond;
  }

  function parseOr(): JsNode {
    let left = parseAnd();
    while (peek().kind === 'OP' && (peek().val === '||' || peek().val === '??')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseAnd() };
    }
    return left;
  }

  function parseAnd(): JsNode {
    let left = parseBitOr();
    while (peek().kind === 'OP' && peek().val === '&&') {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseBitOr() };
    }
    return left;
  }

  function parseBitOr(): JsNode {
    let left = parseBitXor();
    while (peek().kind === 'OP' && peek().val === '|') {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseBitXor() };
    }
    return left;
  }

  function parseBitXor(): JsNode {
    let left = parseBitAnd();
    while (peek().kind === 'OP' && peek().val === '^') {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseBitAnd() };
    }
    return left;
  }

  function parseBitAnd(): JsNode {
    let left = parseEq();
    while (peek().kind === 'OP' && peek().val === '&') {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseEq() };
    }
    return left;
  }

  function parseEq(): JsNode {
    let left = parseRel();
    while (peek().kind === 'OP' && (peek().val === '===' || peek().val === '!==' || peek().val === '==' || peek().val === '!=')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseRel() };
    }
    return left;
  }

  function parseRel(): JsNode {
    let left = parseShift();
    while (peek().kind === 'OP' && (peek().val === '<' || peek().val === '<=' || peek().val === '>' || peek().val === '>=')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseShift() };
    }
    return left;
  }

  function parseShift(): JsNode {
    let left = parseAdd();
    while (peek().kind === 'OP' && (peek().val === '<<' || peek().val === '>>' || peek().val === '>>>')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseAdd() };
    }
    return left;
  }

  function parseAdd(): JsNode {
    let left = parseMul();
    while (peek().kind === 'OP' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseMul() };
    }
    return left;
  }

  function parseMul(): JsNode {
    let left = parseExp();
    while (peek().kind === 'OP' && (peek().val === '*' || peek().val === '/' || peek().val === '%')) {
      const op = consume().val;
      left = { type: 'binary', op, left, right: parseExp() };
    }
    return left;
  }

  function parseExp(): JsNode {
    const left = parseUnary();
    if (peek().kind === 'OP' && peek().val === '**') {
      consume();
      return { type: 'binary', op: '**', left, right: parseExp() };
    }
    return left;
  }

  function parseUnary(): JsNode {
    if (peek().kind === 'OP' && (peek().val === '!' || peek().val === '-' || peek().val === '+' || peek().val === '~')) {
      const op = consume().val;
      return { type: 'unary', op, arg: parseUnary() };
    }
    return parsePostfix();
  }

  function parsePostfix(): JsNode {
    let node = parsePrimary();
    while (true) {
      if (peek().kind === 'PUNC' && peek().val === '.') {
        consume();
        const propTok = consume();
        if (propTok.kind !== 'IDENT') throw new Error(`Expected property name after '.' in: ${src}`);
        node = { type: 'member', obj: node, prop: propTok.val };
      } else if (peek().kind === 'PUNC' && peek().val === '[') {
        consume();
        const idx = parseTernary();
        expect(']');
        node = { type: 'index', obj: node, idx };
      } else if (peek().kind === 'PUNC' && peek().val === '(') {
        consume();
        const args: JsNode[] = [];
        if (!(peek().kind === 'PUNC' && peek().val === ')')) {
          args.push(parseTernary());
          while (peek().kind === 'PUNC' && peek().val === ',') {
            consume();
            if (peek().kind === 'PUNC' && peek().val === ')') break;
            args.push(parseTernary());
          }
        }
        expect(')');
        node = { type: 'call', callee: node, args };
      } else {
        break;
      }
    }
    return node;
  }

  function parsePrimary(): JsNode {
    const t = peek();
    if (t.kind === 'NUM') {
      consume();
      const val = t.raw.startsWith('0x') || t.raw.startsWith('0X') ? parseInt(t.raw, 16) : Number(t.raw);
      return { type: 'num', val, raw: t.raw };
    }
    if (t.kind === 'STR') {
      consume();
      return { type: 'str', val: t.val };
    }
    if (t.kind === 'TPL') {
      consume();
      return { type: 'tpl', raw: t.raw };
    }
    if (t.kind === 'IDENT') {
      consume();
      if (t.val === 'true') return { type: 'bool', val: true };
      if (t.val === 'false') return { type: 'bool', val: false };
      if (t.val === 'null') return { type: 'null' };
      return { type: 'ident', name: t.val };
    }
    if (t.kind === 'PUNC' && t.val === '(') {
      consume();
      const inner = parseTernary();
      expect(')');
      return inner;
    }
    if (t.kind === 'PUNC' && t.val === '[') {
      consume();
      const items: JsNode[] = [];
      if (!(peek().kind === 'PUNC' && peek().val === ']')) {
        items.push(parseTernary());
        while (peek().kind === 'PUNC' && peek().val === ',') {
          consume();
          if (peek().kind === 'PUNC' && peek().val === ']') break;
          items.push(parseTernary());
        }
      }
      expect(']');
      return { type: 'array', items };
    }
    throw new Error(`Unexpected token '${t.raw || t.kind}' in: ${src}`);
  }

  const ast = parseTernary();
  if (peek().kind !== 'EOF') {
    throw new Error(`Trailing token '${peek().raw}' in: ${src}`);
  }
  return ast;
}

// ---------------------------------------------------------------------------
// 4. Pure-Lisp Emitter (with String-Type Inference & Special Patterns)
// ---------------------------------------------------------------------------
function formatLispStr(val: string): string {
  // Emit single-quoted Lisp string literal that stays valid inside `.ast` double quotes `:expr "..."`.
  // Recall: extractQuoted ONLY unescapes `\"` -> `"`; it preserves `\'`, `\\`, `\n`, `\t`.
  // And Lisp tokenizers unescape `\'`, `\"`, `\\`, `\n`, `\t`.
  let esc = '';
  for (let i = 0; i < val.length; i++) {
    const ch = val[i];
    if (ch === '\\') esc += '\\\\';
    else if (ch === "'") esc += "\\'";
    else if (ch === '"') esc += '\\"';
    else if (ch === '\n') esc += '\\n';
    else if (ch === '\r') esc += '\\r';
    else if (ch === '\t') esc += '\\t';
    else esc += ch;
  }
  return `'${esc}'`;
}

function formatLispNum(n: number, raw?: string): string {
  if (Object.is(n, -0)) return '0';
  if (raw && /^-?\d+(?:\.\d+)?$/.test(raw)) return raw;
  return String(n);
}

function isIdentName(node: JsNode, name: string): boolean {
  return node.type === 'ident' && node.name === name;
}

function nodesStructurallyEqual(a: JsNode, b: JsNode): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function isStringNode(node: JsNode, strVars: Set<string>): boolean {
  switch (node.type) {
    case 'str':
      return true;
    case 'num':
    case 'bool':
    case 'null':
    case 'tpl':
    case 'array':
      return false;
    case 'ident':
      return strVars.has(node.name);
    case 'member':
      if ((isIdentName(node.obj, 'vars') || isIdentName(node.obj, 'computed')) && strVars.has(node.prop)) {
        return true;
      }
      return false;
    case 'index': {
      // Unwrap nested indexing like arr[i][j][k]
      let root: JsNode = node;
      while (root.type === 'index') root = root.obj;
      if (root.type === 'array') {
        const allLeavesStr = (n: JsNode): boolean =>
          n.type === 'array' ? n.items.length > 0 && n.items.every(allLeavesStr) : isStringNode(n, strVars);
        return allLeavesStr(root);
      }
      return false;
    }
    case 'ternary':
      return isStringNode(node.cons, strVars) || isStringNode(node.alt, strVars);
    case 'binary':
      if (node.op === '+') return isStringNode(node.left, strVars) || isStringNode(node.right, strVars);
      if (node.op === '||') return isStringNode(node.left, strVars) || isStringNode(node.right, strVars);
      return false;
    case 'call': {
      if (node.callee.type === 'ident') {
        const fn = node.callee.name;
        if (fn === 'String' || fn === 'astMorphPath' || fn === 'astMorphColor') return true;
      }
      if (node.callee.type === 'member') {
        const m = node.callee.prop;
        if (
          m === 'toFixed' ||
          m === 'toUpperCase' ||
          m === 'toLowerCase' ||
          m === 'padStart' ||
          m === 'toLocaleString' ||
          m === 'charAt' ||
          m === 'repeat' ||
          m === 'join' ||
          m === 'toString' ||
          m === 'replace'
        ) {
          return true;
        }
        if (m === 'slice' && isStringNode(node.callee.obj, strVars)) return true;
      }
      return false;
    }
    default:
      return false;
  }
}

function flattenBinary(op: string, node: JsNode, out: JsNode[], checkStr?: { isStr: boolean; strVars: Set<string> }): void {
  if (node.type === 'binary' && node.op === op) {
    if (op === '+' && checkStr) {
      const nodeIsStr = isStringNode(node, checkStr.strVars);
      if (nodeIsStr !== checkStr.isStr) {
        out.push(node);
        return;
      }
      // For string concat `+`, left-associativity matters if an inner sub-tree is numeric!
      // e.g. (a + b) + 'px' -> a + b MUST stay numeric (+ a b), NOT (str a b 'px')!
      if (checkStr.isStr && !isStringNode(node.left, checkStr.strVars) && !isStringNode(node.right, checkStr.strVars)) {
        out.push(node);
        return;
      }
    }
    flattenBinary(op, node.left, out, checkStr);
    flattenBinary(op, node.right, out, checkStr);
  } else {
    out.push(node);
  }
}

function emitLisp(node: JsNode, strVars: Set<string>): string {
  switch (node.type) {
    case 'num':
      return formatLispNum(node.val, node.raw);
    case 'str':
      return formatLispStr(node.val);
    case 'bool':
      return node.val ? 'true' : 'false';
    case 'null':
      return 'null';
    case 'tpl':
      return node.raw;
    case 'ident':
      return node.name;
    case 'unary': {
      if (node.op === '-') {
        if (node.arg.type === 'num') {
          return formatLispNum(-node.arg.val);
        }
        return `(- 0 ${emitLisp(node.arg, strVars)})`;
      }
      if (node.op === '+') {
        if (node.arg.type === 'num') return formatLispNum(node.arg.val, node.arg.raw);
        return `(num ${emitLisp(node.arg, strVars)})`;
      }
      if (node.op === '!') {
        return `(not ${emitLisp(node.arg, strVars)})`;
      }
      throw new Error(`Unsupported unary op: ${node.op}`);
    }
    case 'member': {
      if (isIdentName(node.obj, 'vars') || isIdentName(node.obj, 'computed')) {
        return node.prop;
      }
      if (isIdentName(node.obj, 'Math')) {
        if (node.prop === 'PI') return 'PI';
        if (node.prop === 'E') return 'E';
        if (node.prop === 'SQRT2') return '1.4142135623730951';
        if (node.prop === 'LN2') return '0.6931471805599453';
        if (node.prop === 'LN10') return '2.302585092994046';
        throw new Error(`Unsupported Math constant: Math.${node.prop}`);
      }
      if (node.prop === 'length') {
        return `(len ${emitLisp(node.obj, strVars)})`;
      }
      throw new Error(`Unsupported member access: .${node.prop}`);
    }
    case 'index': {
      // Collect chained index dimensions: arr[i][j][k] -> root=arr, indices=[i, j, k]
      const indices: JsNode[] = [];
      let root: JsNode = node;
      while (root.type === 'index') {
        indices.unshift(root.idx);
        root = root.obj;
      }
      if (root.type === 'array' && root.items.length > 0) {
        const emitNestedArr = (arrNode: JsNode, dim: number): string => {
          if (dim >= indices.length) return emitLisp(arrNode, strVars);
          if (arrNode.type !== 'array' || arrNode.items.length === 0) {
            throw new Error(`Array depth mismatch at index dimension ${dim}`);
          }
          const idxLisp = emitLisp(indices[dim], strVars);
          const itemsLisp = arrNode.items.map((it) => emitNestedArr(it, dim + 1)).join(' ');
          return `(nth ${idxLisp} ${itemsLisp})`;
        };
        return emitNestedArr(root, 0);
      }
      // String indexing s[i] -> (char-at s i)
      if (indices.length === 1 && isStringNode(root, strVars)) {
        return `(char-at ${emitLisp(root, strVars)} ${emitLisp(indices[0], strVars)})`;
      }
      throw new Error(`Unsupported indexing on non-array/non-string`);
    }
    case 'ternary': {
      // Flatten chained right-nested ternaries of depth >= 3 into clean (cond ...)
      const clauses: Array<{ cond: JsNode; val: JsNode }> = [];
      let cur: JsNode = node;
      while (cur.type === 'ternary') {
        clauses.push({ cond: cur.cond, val: cur.cons });
        cur = cur.alt;
      }
      if (clauses.length >= 3) {
        const parts = clauses.map((c) => `(${emitLisp(c.cond, strVars)} ${emitLisp(c.val, strVars)})`);
        parts.push(`(else ${emitLisp(cur, strVars)})`);
        return `(cond ${parts.join(' ')})`;
      }
      return `(if ${emitLisp(node.cond, strVars)} ${emitLisp(node.cons, strVars)} ${emitLisp(node.alt, strVars)})`;
    }
    case 'binary': {
      // Special pattern: `[a, b, ...][idx] || fallback` where idx could be out-of-bounds
      if (node.op === '||' && node.left.type === 'index' && node.left.obj.type === 'array') {
        const arr = node.left.obj;
        const idxNode = node.left.idx;
        const idxLisp = emitLisp(idxNode, strVars);
        const itemsLisp = arr.items.map((it) => emitLisp(it, strVars)).join(' ');
        const fbLisp = emitLisp(node.right, strVars);
        // Preserve exact JS semantics: if idx in [0, len-1], take nth (and fallback if falsy like ''), else fallback
        return `(if (and (>= ${idxLisp} 0) (< ${idxLisp} ${arr.items.length})) (or (nth ${idxLisp} ${itemsLisp}) ${fbLisp}) ${fbLisp})`;
      }

      if (node.op === '+') {
        const isStr = isStringNode(node, strVars);
        if (isStr) {
          // Careful: in JS, `(a + b) + 'px'` evaluates `a + b` as numeric addition first,
          // then converts to string! Only flatten operands along the string-concat spine.
          const parts: JsNode[] = [];
          const collectStrPlus = (n: JsNode) => {
            if (n.type === 'binary' && n.op === '+' && isStringNode(n, strVars)) {
              // If n.left itself is string-typed, we can keep flattening n.left; otherwise n.left is an atomic numeric sum!
              if (isStringNode(n.left, strVars)) {
                collectStrPlus(n.left);
              } else {
                parts.push(n.left);
              }
              if (isStringNode(n.right, strVars) && n.right.type === 'binary' && n.right.op === '+') {
                collectStrPlus(n.right);
              } else {
                parts.push(n.right);
              }
            } else {
              parts.push(n);
            }
          };
          collectStrPlus(node);
          return `(str ${parts.map((p) => emitLisp(p, strVars)).join(' ')})`;
        } else {
          const parts: JsNode[] = [];
          flattenBinary('+', node, parts, { isStr: false, strVars });
          return `(+ ${parts.map((p) => emitLisp(p, strVars)).join(' ')})`;
        }
      }
      if (node.op === '*' || node.op === '&&' || node.op === '||' || node.op === '??') {
        const parts: JsNode[] = [];
        flattenBinary(node.op, node, parts);
        const opName = node.op === '&&' ? 'and' : node.op === '||' ? 'or' : node.op === '??' ? '??' : '*';
        return `(${opName} ${parts.map((p) => emitLisp(p, strVars)).join(' ')})`;
      }
      const opMap: Record<string, string> = {
        '-': '-',
        '/': '/',
        '%': '%',
        '**': 'pow',
        '===': '=',
        '==': '=',
        '!==': '!=',
        '!=': '!=',
        '<': '<',
        '<=': '<=',
        '>': '>',
        '>=': '>=',
        '&': 'bitand',
        '|': 'bitor',
        '^': 'bitxor',
        '<<': 'shl',
        '>>': 'shr',
      };
      const mapped = opMap[node.op];
      if (!mapped) throw new Error(`Unsupported binary op: ${node.op}`);
      return `(${mapped} ${emitLisp(node.left, strVars)} ${emitLisp(node.right, strVars)})`;
    }
    case 'call': {
      // Global functions
      if (node.callee.type === 'ident') {
        const fn = node.callee.name;
        const args = node.args.map((a) => emitLisp(a, strVars));
        if (fn === 'Number' || fn === 'parseFloat') return `(num ${args[0]})`;
        if (fn === 'String') return `(str ${args[0]})`;
        if (fn === 'Boolean') return `(bool ${args[0]})`;
        if (fn === 'parseInt') return `(int ${args[0]})`;
        if (fn === 'astMorphPath') return `(morph-path ${args.join(' ')})`;
        if (fn === 'astMorphColor') return `(morph-color ${args.join(' ')})`;
        if (LISP_OPS.has(fn)) return `(${fn}${args.length ? ' ' + args.join(' ') : ''})`;
        throw new Error(`Unsupported global call: ${fn}(...)`);
      }

      // Member calls
      if (node.callee.type === 'member') {
        const obj = node.callee.obj;
        const prop = node.callee.prop;

        // Math.<fn>(...)
        if (isIdentName(obj, 'Math')) {
          // Optimize Math.max(lo, Math.min(hi, x)) -> (clamp x lo hi)
          if (
            prop === 'max' &&
            node.args.length === 2 &&
            node.args[1].type === 'call' &&
            node.args[1].callee.type === 'member' &&
            isIdentName(node.args[1].callee.obj, 'Math') &&
            node.args[1].callee.prop === 'min' &&
            node.args[1].args.length === 2
          ) {
            const lo = emitLisp(node.args[0], strVars);
            const hi = emitLisp(node.args[1].args[0], strVars);
            const x = emitLisp(node.args[1].args[1], strVars);
            return `(clamp ${x} ${lo} ${hi})`;
          }
          if (prop === 'trunc') return `(int ${emitLisp(node.args[0], strVars)})`;
          if (LISP_OPS.has(prop)) {
            const args = node.args.map((a) => emitLisp(a, strVars));
            return `(${prop}${args.length ? ' ' + args.join(' ') : ''})`;
          }
          throw new Error(`Unsupported Math method: Math.${prop}`);
        }

        // AstMath.<fn>(...)
        if (isIdentName(obj, 'AstMath')) {
          if (LISP_OPS.has(prop)) {
            const args = node.args.map((a) => emitLisp(a, strVars));
            return `(${prop}${args.length ? ' ' + args.join(' ') : ''})`;
          }
          throw new Error(`Unsupported AstMath method: AstMath.${prop}`);
        }

        // Pattern: x.toString(16).toUpperCase() -> (hex x)
        if (
          prop === 'toUpperCase' &&
          node.args.length === 0 &&
          obj.type === 'call' &&
          obj.callee.type === 'member' &&
          obj.callee.prop === 'toString' &&
          obj.args.length === 1 &&
          obj.args[0].type === 'num' &&
          obj.args[0].val === 16
        ) {
          return `(hex ${emitLisp(obj.callee.obj, strVars)})`;
        }

        // Pattern: [x, x, ..., x].slice(0, n).join(sep)
        if (
          prop === 'join' &&
          node.args.length === 1 &&
          node.args[0].type === 'str' &&
          obj.type === 'call' &&
          obj.callee.type === 'member' &&
          obj.callee.prop === 'slice' &&
          obj.args.length === 2 &&
          obj.args[0].type === 'num' &&
          obj.args[0].val === 0 &&
          obj.callee.obj.type === 'array' &&
          obj.callee.obj.items.length > 0 &&
          obj.callee.obj.items.every((it) => nodesStructurallyEqual(it, obj.callee.obj.type === 'array' ? obj.callee.obj.items[0] : it))
        ) {
          const elemLisp = emitLisp(obj.callee.obj.items[0], strVars);
          const countLisp = emitLisp(obj.args[1], strVars);
          const sep = node.args[0].val;
          const maxLen = obj.callee.obj.items.length;
          const clampedCount = `(clamp ${countLisp} 0 ${maxLen})`;
          if (sep.length === 0) {
            return `(repeat (str ${elemLisp}) ${clampedCount})`;
          }
          return `(if (> ${clampedCount} 0) (substr (repeat (str ${elemLisp} ${formatLispStr(sep)}) ${clampedCount}) 0 -${sep.length}) '')`;
        }

        const objLisp = emitLisp(obj, strVars);
        const args = node.args.map((a) => emitLisp(a, strVars));

        if (prop === 'toFixed') return `(fixed ${objLisp} ${args[0] ?? '0'})`;
        if (prop === 'toUpperCase') return `(upper ${objLisp})`;
        if (prop === 'toLowerCase') return `(lower ${objLisp})`;
        if (prop === 'padStart') return `(pad-start ${objLisp} ${args[0]} ${args[1] ?? "'0'"})`;
        if (prop === 'toLocaleString') return `(fmt-int ${objLisp})`;
        if (prop === 'charAt') return `(char-at ${objLisp} ${args[0] ?? '0'})`;
        if (prop === 'slice') return `(substr ${objLisp} ${args.join(' ')})`;
        if (prop === 'repeat') return `(repeat ${objLisp} ${args[0]})`;
        if (prop === 'includes') return `(contains ${objLisp} ${args[0]})`;
        if (prop === 'replace') return `(replace ${objLisp} ${args[0]} ${args[1]})`;
        if (prop === 'toString') {
          if (node.args.length === 1 && node.args[0].type === 'num' && node.args[0].val === 16) {
            return `(lower (hex ${objLisp}))`;
          }
          return `(str ${objLisp})`;
        }

        throw new Error(`Unsupported method call: .${prop}(...)`);
      }
      throw new Error(`Unsupported call expression`);
    }
    case 'array':
      throw new Error(`Bare array literal outside index expression`);
  }
}

// ---------------------------------------------------------------------------
// 5. Structural `.ast` Scanner (Preserves Exact Offsets, Comments, Formatting)
// ---------------------------------------------------------------------------
interface ExprSlot {
  file: string;
  line: number;
  formHead: string;
  keyword: string;
  /** Exact span in file INCLUDING outer quotes `"..."` */
  quoteStart: number;
  quoteEnd: number;
  /** Unescaped expression string (same semantics as extractQuoted) */
  rawExpr: string;
  /** Optional computed var name if inside (:name "foo" :expr "...") */
  computedName?: string;
}

const ALWAYS_EXPR_KEYS = new Set([
  ':expr',
  ':when',
  ':if',
  ':pass-expr',
  ':passExpr',
  ':val-expr',
  ':valExpr',
  ':tone-expr',
  ':toneExpr',
  ':speak-expr',
  ':speakExpr',
  ':split-expr',
  ':splitExpr',
  ':x-expr',
  ':xExpr',
  ':y-expr',
  ':yExpr',
  ':speed-expr',
  ':speedExpr',
  ':count-expr',
  ':countExpr',
  ':phase-expr',
  ':phaseExpr',
  ':clamp-x-expr',
  ':clampXExpr',
]);

const FORM_3D_COORD_KEYS = new Set([
  ':x', ':y', ':z', ':x1', ':y1', ':z1', ':x2', ':y2', ':z2',
  ':cx', ':cy', ':cz', ':r', ':tilt-x', ':tilt-y', ':tilt-z',
]);

const FORM_3D_HEADS = new Set([':3d-node', ':3d-line', ':3d-ring', ':3d-polygon']);

function isExpressionSlot(formStack: string[], keyword: string): boolean {
  const head = formStack[formStack.length - 1] || '';
  // Never touch strings inside :slides, :subtitles, :glossary, :narration
  if (formStack.some((f) => f === ':slides' || f === ':subtitles' || f === ':glossary')) {
    return false;
  }
  if (ALWAYS_EXPR_KEYS.has(keyword)) return true;
  if (keyword === ':text' && head === ':target') return true;
  if (keyword === ':max' && head === ':ledger') return true;
  if ((keyword === ':yaw' || keyword === ':pitch') && head === ':camera') return true;
  if (FORM_3D_COORD_KEYS.has(keyword) && FORM_3D_HEADS.has(head)) return true;
  return false;
}

function scanAstFile(file: string, text: string): {
  slots: ExprSlot[];
  varDefs: Array<{ name: string; val: any; min?: number; max?: number; step?: number }>;
  strVarNames: Set<string>;
} {
  const slots: ExprSlot[] = [];
  const varDefs: Array<{ name: string; val: any; min?: number; max?: number; step?: number }> = [];
  const strVarNames = new Set<string>();

  // Quick pre-scan of :var definitions so we know initial types and test ranges
  const varRe = /\(:var\s+([^)]+)\)/g;
  let vmMatch: RegExpExecArray | null;
  while ((vmMatch = varRe.exec(text)) !== null) {
    const body = vmMatch[1];
    const nameM = body.match(/:name\s+"([^"]+)"/);
    if (!nameM) continue;
    const name = nameM[1];
    const strValM = body.match(/:(?:val|initial)\s+"((?:[^"\\]|\\.)*)"/);
    const numValM = body.match(/:(?:val|initial)\s+(-?(?:\d+\.?\d*|\.\d+))/);
    const boolValM = body.match(/:(?:val|initial)\s+(true|false)\b/);
    const minM = body.match(/:min\s+(-?(?:\d+\.?\d*|\.\d+))/);
    const maxM = body.match(/:max\s+(-?(?:\d+\.?\d*|\.\d+))/);
    const stepM = body.match(/:step\s+(-?(?:\d+\.?\d*|\.\d+))/);
    let val: any = 0;
    if (strValM) {
      val = strValM[1].replace(/\\"/g, '"');
      strVarNames.add(name);
    } else if (boolValM) {
      val = boolValM[1] === 'true';
    } else if (numValM) {
      val = Number(numValM[1]);
    }
    varDefs.push({
      name,
      val,
      min: minM ? Number(minM[1]) : undefined,
      max: maxM ? Number(maxM[1]) : undefined,
      step: stepM ? Number(stepM[1]) : undefined,
    });
  }

  // Structural S-expression scan
  let i = 0;
  const n = text.length;
  let line = 1;
  const formStack: string[] = [];
  let awaitingHead = false;
  let lastKeyword: string | null = null;
  let lastComputedName: string | undefined;

  while (i < n) {
    const ch = text[i];
    if (ch === '\n') { line++; i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }

    // Line comment ;; ...
    if (ch === ';') {
      while (i < n && text[i] !== '\n') i++;
      continue;
    }

    if (ch === '(') {
      formStack.push('');
      awaitingHead = true;
      lastKeyword = null;
      i++;
      continue;
    }

    if (ch === ')') {
      const popped = formStack.pop();
      if (popped === ':name' || popped === ':computed') lastComputedName = undefined;
      awaitingHead = false;
      lastKeyword = null;
      i++;
      continue;
    }

    if (ch === '"') {
      const quoteStart = i;
      const startLine = line;
      i++;
      let rawInner = '';
      while (i < n && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < n) {
          rawInner += text[i] + text[i + 1];
          if (text[i + 1] === '\n') line++;
          i += 2;
        } else {
          if (text[i] === '\n') line++;
          rawInner += text[i++];
        }
      }
      const quoteEnd = i + 1;
      i = quoteEnd;
      const unescaped = rawInner.replace(/\\"/g, '"');

      if (awaitingHead) {
        awaitingHead = false;
      } else if (lastKeyword) {
        const head = formStack[formStack.length - 1] || '';
        if (lastKeyword === ':name' && head === ':name') {
          lastComputedName = unescaped;
        }
        if (isExpressionSlot(formStack, lastKeyword)) {
          slots.push({
            file,
            line: startLine,
            formHead: head,
            keyword: lastKeyword,
            quoteStart,
            quoteEnd,
            rawExpr: unescaped,
            computedName: head === ':name' && lastKeyword === ':expr' ? lastComputedName : undefined,
          });
        }
        lastKeyword = null;
      }
      continue;
    }

    // Atom / keyword
    const start = i;
    while (i < n && !/[\s();"']/.test(text[i])) i++;
    const tok = text.slice(start, i);
    if (awaitingHead) {
      formStack[formStack.length - 1] = tok;
      awaitingHead = false;
      if (tok === ':name') {
        lastKeyword = ':name';
      }
    } else if (tok.startsWith(':')) {
      lastKeyword = tok;
    } else {
      lastKeyword = null;
    }
  }

  return { slots, varDefs, strVarNames };
}

// ---------------------------------------------------------------------------
// 6. Dual-Engine Equivalence Verification
// ---------------------------------------------------------------------------
function valuesEquivalent(a: any, b: any): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    return Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  // Treat boolean vs truthy in `:when` / `:if`? No, require strict match unless both numeric-equal
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  return false;
}

function substituteTplForTest(expr: string, sampleIdx: number): string {
  return expr.replace(/\{\{([^}]+)\}\}/g, (_m, inner: string) => {
    // Evaluate simple loop template arithmetic like `i`, `i + 1`, `i * 10`
    const replaced = inner.replace(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g, String(sampleIdx));
    try {
      const val = vm.runInNewContext(replaced);
      return String(val);
    } catch {
      return String(sampleIdx);
    }
  });
}

function buildSampleStates(varDefs: Array<{ name: string; val: any; min?: number; max?: number; step?: number }>): Array<{ t: number; vars: Record<string, any> }> {
  const base: Record<string, any> = {};
  const lo: Record<string, any> = {};
  const hi: Record<string, any> = {};
  const mid: Record<string, any> = {};

  for (const v of varDefs) {
    base[v.name] = v.val;
    if (typeof v.val === 'boolean') {
      lo[v.name] = false;
      hi[v.name] = true;
      mid[v.name] = !v.val;
    } else if (typeof v.val === 'number') {
      lo[v.name] = v.min !== undefined ? v.min : v.val;
      hi[v.name] = v.max !== undefined ? v.max : v.val + 1;
      if (v.min !== undefined && v.max !== undefined) {
        const rawMid = (v.min + v.max) / 2;
        if (v.step !== undefined && v.step > 0) {
          mid[v.name] = v.min + Math.round((rawMid - v.min) / v.step) * v.step;
        } else if (Number.isInteger(v.val) && Number.isInteger(v.min) && Number.isInteger(v.max)) {
          mid[v.name] = Math.floor(rawMid);
        } else {
          mid[v.name] = Math.round(rawMid * 100) / 100;
        }
      } else {
        mid[v.name] = v.val;
      }
    } else {
      lo[v.name] = v.val;
      hi[v.name] = v.val;
      mid[v.name] = v.val;
    }
  }

  return [
    { t: 0, vars: base },
    { t: 0.25, vars: lo },
    { t: 0.5, vars: mid },
    { t: 0.75, vars: hi },
    { t: 1.0, vars: base },
  ];
}

// ---------------------------------------------------------------------------
// 7. Main Migration Driver
// ---------------------------------------------------------------------------
function main() {
  const args = process.argv.slice(2);
  const doWrite = args.includes('--write');
  const onlyIdx = args.indexOf('--only');
  const onlyFilter = onlyIdx >= 0 ? args[onlyIdx + 1] : null;

  const cartDir = path.resolve('static/cartridges');
  const files = fs
    .readdirSync(cartDir)
    .filter((f) => f.endsWith('.ast'))
    .filter((f) => (!onlyFilter ? true : f.includes(onlyFilter)))
    .sort();

  let totalSlots = 0;
  let alreadyPure = 0;
  let convertedCount = 0;
  let cleanedPrefixCount = 0;
  let filesModified = 0;
  const failures: Array<{ file: string; line: number; keyword: string; orig: string; lisp?: string; reason: string }> = [];

  for (const fname of files) {
    const fullPath = path.join(cartDir, fname);
    const source = fs.readFileSync(fullPath, 'utf8');
    const { slots, varDefs, strVarNames } = scanAstFile(fname, source);

    const sampleStates = buildSampleStates(varDefs);
    // Track computed values per sample state using ORIGINAL JS so downstream bindings have real computed context
    const origComputedPerState: Array<Record<string, any>> = sampleStates.map(() => ({}));
    const lispComputedPerState: Array<Record<string, any>> = sampleStates.map(() => ({}));

    // Track edits as { start, end, replacement }
    const edits: Array<{ start: number; end: number; replacement: string }> = [];

    for (const slot of slots) {
      totalSlots++;
      const orig = slot.rawExpr.trim();
      if (!orig) {
        alreadyPure++;
        continue;
      }

      // Case A: Already atomic (and not vars.foo / computed.bar)
      if (isAtomicLisp(orig)) {
        alreadyPure++;
        if (slot.computedName) {
          try {
            const fn = AST_RUNTIME.compileAstFn(orig);
            sampleStates.forEach((st, idx) => {
              const v = fn(st.t, st.vars, origComputedPerState[idx], AST_RUNTIME.AstMath);
              origComputedPerState[idx][slot.computedName!] = v;
              lispComputedPerState[idx][slot.computedName!] = v;
              if (typeof v === 'string') strVarNames.add(slot.computedName!);
            });
          } catch {
            // ignore
          }
        }
        continue;
      }

      // Case B: Already Pure Lisp S-expression
      if (isPureLispSExpr(orig)) {
        const cleaned = stripPrefixesInLisp(orig);
        if (slot.computedName) {
          try {
            const fn = AST_RUNTIME.compileAstFn(cleaned);
            sampleStates.forEach((st, idx) => {
              const v = fn(st.t, st.vars, origComputedPerState[idx], AST_RUNTIME.AstMath);
              origComputedPerState[idx][slot.computedName!] = v;
              lispComputedPerState[idx][slot.computedName!] = v;
              if (typeof v === 'string') strVarNames.add(slot.computedName!);
            });
          } catch {
            // ignore
          }
        }
        if (cleaned !== orig) {
          cleanedPrefixCount++;
          edits.push({
            start: slot.quoteStart,
            end: slot.quoteEnd,
            replacement: `"${cleaned}"`,
          });
        } else {
          alreadyPure++;
        }
        continue;
      }

      // Case C: Legacy JS expression -> parse, infer string type, emit Pure Lisp, dual-verify!
      let jsAst: JsNode;
      let lispExpr: string;
      try {
        jsAst = parseJsExpr(orig);
        lispExpr = emitLisp(jsAst, strVarNames);
      } catch (err: any) {
        failures.push({
          file: fname,
          line: slot.line,
          keyword: slot.keyword,
          orig,
          reason: `Transpile error: ${err?.message || String(err)}`,
        });
        continue;
      }

      // Sanity check: ensure no unescaped double quotes break outer `:expr "..."`
      if (/(^|[^\\])"/.test(lispExpr)) {
        failures.push({
          file: fname,
          line: slot.line,
          keyword: slot.keyword,
          orig,
          lisp: lispExpr,
          reason: 'Emitted Lisp contains unescaped double quote',
        });
        continue;
      }

      // Simulate what extractQuoted will read back after writing `"${lispExpr}"`
      const roundTrippedLisp = lispExpr.replace(/\\"/g, '"');

      // Dual-engine equivalence check across sample states (and template indices if {{...}} present)
      const hasTpl = orig.includes('{{');
      const tplIndices = hasTpl ? [0, 1, 2] : [0];
      let verifiedOk = true;
      let failReason = '';

      for (const tplIdx of tplIndices) {
        const testOrig = hasTpl ? substituteTplForTest(orig, tplIdx) : orig;
        const testLisp = hasTpl ? substituteTplForTest(roundTrippedLisp, tplIdx) : roundTrippedLisp;

        let origFn: (t: number, vars: Record<string, any>, computed: Record<string, any>) => any;
        let lispFn: ReturnType<AstExprRuntime['compileAstFn']>;
        try {
          origFn = compileTrueJsFn(testOrig);
          lispFn = AST_RUNTIME.compileAstFn(testLisp);
        } catch (err: any) {
          verifiedOk = false;
          failReason = `Compile error: ${err?.message || String(err)}`;
          break;
        }

        for (let si = 0; si < sampleStates.length; si++) {
          const st = sampleStates[si];
          const compOrig = origComputedPerState[si];
          const compLisp = lispComputedPerState[si];

          let origVal: any;
          let lispVal: any;
          try {
            const mergedVarsOrig = { ...st.vars, ...compOrig };
            origVal = origFn(st.t, mergedVarsOrig, compOrig);
            lispVal = lispFn(st.t, st.vars, compLisp, AST_RUNTIME.AstMath);
          } catch (err: any) {
            verifiedOk = false;
            failReason = `Runtime eval error: ${err?.message || String(err)}`;
            break;
          }

          if (!valuesEquivalent(origVal, lispVal)) {
            verifiedOk = false;
            failReason = `trueJS vs ast-expr(Lisp) mismatch at state#${si} (t=${st.t}): orig=${JSON.stringify(origVal)} vs lisp=${JSON.stringify(lispVal)}`;
            break;
          }

          // Also verify zero-eval cartridgeVerifier evaluator!
          try {
            const verifierRes = evaluateSafeLispExpression(testLisp, { ...st.vars, t: st.t }, compLisp);
            if (!verifierRes.ok) {
              verifiedOk = false;
              failReason = `cartridgeVerifier failed: ${verifierRes.error}`;
              break;
            }
            const usesMorph = testLisp.includes('morph-path') || testLisp.includes('morph-color');
            if (!usesMorph && !valuesEquivalent(lispVal, verifierRes.value)) {
              verifiedOk = false;
              failReason = `cartridgeVerifier mismatch at state#${si} (t=${st.t}): ast-expr=${JSON.stringify(lispVal)} vs verifier=${JSON.stringify(verifierRes.value)}`;
              break;
            }
          } catch (err: any) {
            verifiedOk = false;
            failReason = `cartridgeVerifier threw: ${err?.message || String(err)}`;
            break;
          }

          if (slot.computedName && tplIdx === 0) {
            compOrig[slot.computedName] = origVal;
            compLisp[slot.computedName] = lispVal;
            if (typeof origVal === 'string') strVarNames.add(slot.computedName);
          }
        }
        if (!verifiedOk) break;
      }

      if (!verifiedOk) {
        failures.push({
          file: fname,
          line: slot.line,
          keyword: slot.keyword,
          orig,
          lisp: lispExpr,
          reason: failReason,
        });
        continue;
      }

      convertedCount++;
      edits.push({
        start: slot.quoteStart,
        end: slot.quoteEnd,
        replacement: `"${lispExpr}"`,
      });
    }

    if (edits.length > 0) {
      filesModified++;
      if (doWrite) {
        // Apply edits back-to-front so offsets remain exact
        edits.sort((a, b) => b.start - a.start);
        let updated = source;
        for (const e of edits) {
          updated = updated.slice(0, e.start) + e.replacement + updated.slice(e.end);
        }
        fs.writeFileSync(fullPath, updated, 'utf8');
      }
    }
  }

  console.log(`\n=== JS -> Pure Lisp Migration Summary (${doWrite ? 'WRITE' : 'DRY-RUN'}) ===`);
  console.log(`Files scanned:       ${files.length}`);
  console.log(`Files with edits:    ${filesModified}`);
  console.log(`Total expr slots:    ${totalSlots}`);
  console.log(`Already Pure Lisp:   ${alreadyPure}`);
  console.log(`Converted JS->Lisp:  ${convertedCount}`);
  console.log(`Cleaned var prefix:  ${cleanedPrefixCount}`);
  console.log(`Failures/Mismatches: ${failures.length}`);

  if (failures.length > 0) {
    console.log('\n--- Failures ---');
    for (const f of failures.slice(0, 120)) {
      console.log(`[${f.file}:${f.line} ${f.keyword}] ${f.reason}`);
      console.log(`  ORIG: ${f.orig.slice(0, 180)}`);
      if (f.lisp) console.log(`  LISP: ${f.lisp.slice(0, 180)}`);
    }
    process.exitCode = 1;
  }
}

main();
