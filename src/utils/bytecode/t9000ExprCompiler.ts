// src/utils/bytecode/t9000ExprCompiler.ts
/**
 * T9000 "Grouper" Ahead-Of-Time S-Expression -> Flat Stack & Fused Super-Op Bytecode Compiler.
 *
 * Inspired by the INMOS T9000 instruction grouper, this compiler lowers declarative
 * Lumina S-expressions (and simple atoms/numbers) into compact 1-byte stack bytecode
 * with fused single-instruction super-ops (FMA, var-default coalesce, threshold-branch
 * string dispatch, harmonic sin/cos) stored directly inside .astb (OP_EXPR_TABLE = 0xA2).
 *
 * Benefits:
 *  - Zero runtime tokenization / AST parsing at cartridge boot
 *  - Zero nested JS closure trees
 *  - 100% shared string table indices (var names & string literals cost 0 duplicate string bytes)
 *  - Exact IEEE-754 numeric & JS truthiness parity with static/player/ast-expr.js
 */

import type { StringTableBuilder } from './astbTables';
import { writeUVarint } from './astbBinaryExt';

export const T9K = {
  // Loads & literals
  LOAD_T: 0x01,
  LOAD_VAR: 0x02,
  PUSH_CONST: 0x03,
  PUSH_STR: 0x04,
  PUSH_TRUE: 0x05,
  PUSH_FALSE: 0x06,
  PUSH_NULL: 0x07,
  PUSH_UNDEF: 0x08,
  PUSH_I8: 0x09,

  // T9000 Fused Super-Ops
  SUPER_OR_VAR_NUM: 0x10,          // [varStr, constIdx] -> (var || const)
  SUPER_FMA_VAR: 0x11,             // [varStr, kMulIdx, kAddIdx] -> var * kMul + kAdd
  SUPER_FMA_OR_VAR: 0x12,          // [varStr, defIdx, kMulIdx, kAddIdx] -> (var || def) * kMul + kAdd
  SUPER_FMA_T: 0x13,               // [kMulIdx, kAddIdx] -> t * kMul + kAdd
  SUPER_IF_EQ_VAR_K_STR: 0x14,     // [varStr, kIdx, sTrueStr, sFalseStr] -> var === k ? sTrue : sFalse
  SUPER_IF_CMP_OR_VAR_K_STR: 0x15, // [cmpOp, varStr, defIdx, kIdx, sTrueStr, sFalseStr] -> (var||def) op k ? sT : sF
  SUPER_FIXED_N: 0x16,             // [u8 decimals] -> (Number(top) || 0).toFixed(decimals)
  SUPER_SIN_T_FMA: 0x17,           // [kFreq, kPhase, kAmp, kOff] -> kAmp * Math.sin(t * kFreq + kPhase) + kOff
  SUPER_COS_T_FMA: 0x18,           // [kFreq, kPhase, kAmp, kOff] -> kAmp * Math.cos(t * kFreq + kPhase) + kOff
  SUPER_VAR_EQ_K: 0x19,            // [varStr, kIdx] -> var === k
  SUPER_IF_EQ_VAR_STR_STR: 0x1a,   // [varStr, kStr, sTrueStr, sFalseStr] -> var === kStr ? sTrue : sFalse

  // Arithmetic & logic
  ADD: 0x20,
  SUB: 0x21,
  MUL: 0x22,
  DIV: 0x23,
  REM: 0x24,
  MOD: 0x25,
  POW: 0x26,
  NEG: 0x27,
  NOT: 0x28,
  NUM: 0x29,
  INT: 0x2a,
  BOOL: 0x2b,
  EQ: 0x2c,
  NEQ: 0x2d,
  LT: 0x2e,
  LTE: 0x2f,
  GT: 0x30,
  GTE: 0x31,
  BITAND: 0x32,
  BITOR: 0x33,
  BITXOR: 0x34,
  SHL: 0x35,
  SHR: 0x36,
  UNARY_PLUS: 0x37,
  LSHR: 0x38,
  BITNOT: 0x39,
  BIT_HAS: 0x3a,
  BIT_SET: 0x3b,
  BIT_CLEAR: 0x3c,
  BIT_TOGGLE: 0x3d,
  POPCOUNT: 0x3e,

  // Control flow (u16 LE forward relative byte offset)
  JMP_IF_FALSE: 0x40,
  JMP: 0x41,
  JMP_IF_TRUTHY_KEEP: 0x42,
  JMP_IF_FALSY_KEEP: 0x43,
  JMP_IF_NOT_NULLISH_KEEP: 0x44,

  // Math builtins
  SIN: 0x50,
  COS: 0x51,
  TAN: 0x52,
  ASIN: 0x53,
  ACOS: 0x54,
  ATAN: 0x55,
  ATAN2: 0x56,
  SQRT: 0x57,
  ABS: 0x58,
  ROUND: 0x59,
  FLOOR: 0x5a,
  CEIL: 0x5b,
  EXP: 0x5c,
  LOG: 0x5d,
  LOG10: 0x5e,
  MIN2: 0x5f,
  MAX2: 0x60,
  CLAMP: 0x61,
  LERP: 0x62,
  MAP: 0x63,
  RAD: 0x64,
  DEG: 0x65,
  DIST: 0x66,
  STEP: 0x67,
  SMOOTHSTEP: 0x68,
  SINEWAVE: 0x69,
  SPRING: 0x6a,

  // String, transform, pick, locals
  STR_CONCAT: 0x70,
  FIXED_DYN: 0x71,
  TRANSLATE2: 0x72,
  ROTATE1: 0x73,
  ROTATE3: 0x74,
  SCALE1: 0x75,
  SCALE2: 0x76,
  PICK: 0x77,
  LOAD_LOCAL: 0x78,
  STORE_LOCAL: 0x79,
  STR_LEN: 0x7a,
  STR_UPPER: 0x7b,
  STR_LOWER: 0x7c,
  STR_FMT_INT: 0x7d,
  STR_HEX: 0x7e,
  STR_CONTAINS: 0x7f,
  TRANSLATE1: 0x80,
} as const;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'Function', 'eval']);

const CMP_MAP: Record<string, number> = {
  '=': 0, '==': 0, '===': 0,
  '!=': 1, '!==': 1,
  '<': 2, '<=': 3, '>': 4, '>=': 5,
};

const UNARY_MATH_OP: Record<string, number> = {
  sin: T9K.SIN, cos: T9K.COS, tan: T9K.TAN,
  asin: T9K.ASIN, acos: T9K.ACOS, atan: T9K.ATAN,
  sqrt: T9K.SQRT, abs: T9K.ABS, round: T9K.ROUND,
  floor: T9K.FLOOR, ceil: T9K.CEIL, exp: T9K.EXP,
  log: T9K.LOG, log10: T9K.LOG10,
  rad: T9K.RAD, deg: T9K.DEG,
};

type Tok = { type: '(' | ')' | 'str' | 'atom'; val: string };
type SNode = Tok | SNode[];

function tokenizeLisp(src: string): Tok[] {
  const tokens: Tok[] = [];
  let i = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
    if (ch === '(' || ch === ')') { tokens.push({ type: ch, val: ch }); i++; continue; }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let s = '';
      i++;
      while (i < len) {
        if (src[i] === '\\' && i + 1 < len) {
          const next = src[i + 1];
          if (next === 'n') s += '\n';
          else if (next === 't') s += '\t';
          else s += next;
          i += 2;
        } else if (src[i] === quote) {
          i++;
          break;
        } else {
          s += src[i++];
        }
      }
      tokens.push({ type: 'str', val: s });
      continue;
    }
    let atom = '';
    while (i < len && src[i] !== ' ' && src[i] !== '\t' && src[i] !== '\n' && src[i] !== '\r' && src[i] !== '(' && src[i] !== ')') {
      atom += src[i++];
    }
    tokens.push({ type: 'atom', val: atom });
  }
  return tokens;
}

function parseLispForm(src: string): SNode | null {
  const tokens = tokenizeLisp(src);
  if (tokens.length < 3 || tokens[0].type !== '(') return null;
  let pos = 0;
  const parse = (): SNode => {
    if (pos >= tokens.length) throw new Error('EOF');
    const tok = tokens[pos++];
    if (tok.type === '(') {
      const list: SNode[] = [];
      while (pos < tokens.length && tokens[pos].type !== ')') {
        list.push(parse());
      }
      if (pos >= tokens.length || tokens[pos].type !== ')') throw new Error('Unbalanced');
      pos++;
      return list;
    }
    return tok;
  };
  try {
    const ast = parse();
    if (pos !== tokens.length || !Array.isArray(ast) || ast.length === 0) return null;
    const head = ast[0];
    if (Array.isArray(head) || head.type !== 'atom') return null;
    return ast;
  } catch {
    return null;
  }
}

function asConstNumber(node: SNode | undefined): number | null {
  if (!node || Array.isArray(node) || node.type !== 'atom') return null;
  const a = node.val;
  if (a === 'PI' || a === 'Math.PI') return Math.PI;
  if (a === 'E' || a === 'Math.E') return Math.E;
  if (/^-?0[xX][0-9a-fA-F]+$/.test(a)) {
    const neg = a.charCodeAt(0) === 45;
    const n = parseInt(neg ? a.slice(3) : a.slice(2), 16);
    return Number.isFinite(n) ? (neg ? -n : n) : null;
  }
  if (/^0[bB][01]+$/.test(a)) {
    const n = parseInt(a.slice(2), 2);
    return Number.isFinite(n) ? n : null;
  }
  if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(a)) {
    const n = Number(a);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asStringLiteral(node: SNode | undefined): string | null {
  if (!node || Array.isArray(node) || node.type !== 'str') return null;
  return node.val;
}

function asVarName(node: SNode | undefined, locals: Map<string, number> | null): string | null {
  if (!node || Array.isArray(node) || node.type !== 'atom') return null;
  const a = node.val;
  if (locals && locals.has(a)) return null;
  if (a === 't' || a === 'true' || a === 'false' || a === 'null' || a === 'undefined' || a === 'NaN' || a === 'Infinity' || a === 'PI' || a === 'E' || a === 'Math.PI' || a === 'Math.E' || a === 'vars' || a === 'computed' || a === 'Math') {
    return null;
  }
  if (/^(?:vars|computed)\.[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(a)) {
    const prop = a.split('.')[1];
    return FORBIDDEN_KEYS.has(prop) ? null : prop;
  }
  if (/^[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(a)) {
    return FORBIDDEN_KEYS.has(a) ? null : a;
  }
  return null;
}

function isTAtom(node: SNode | undefined, locals: Map<string, number> | null): boolean {
  return Boolean(node && !Array.isArray(node) && node.type === 'atom' && node.val === 't' && (!locals || !locals.has('t')));
}

/** Matches (or <var> <num>) -> { varName, defNum } */
function matchOrVarNum(node: SNode | undefined, locals: Map<string, number> | null): { varName: string; defNum: number } | null {
  if (!Array.isArray(node) || node.length !== 3) return null;
  const h = node[0];
  if (Array.isArray(h) || h.type !== 'atom' || h.val !== 'or') return null;
  const vn = asVarName(node[1], locals);
  const dn = asConstNumber(node[2]);
  if (vn !== null && dn !== null) return { varName: vn, defNum: dn };
  return null;
}

/** Matches linear term: var*k | k*var | (or var def)*k | t*k */
function matchLinearMul(node: SNode | undefined, locals: Map<string, number> | null):
  | { kind: 'var'; varName: string; mul: number }
  | { kind: 'orVar'; varName: string; defNum: number; mul: number }
  | { kind: 't'; mul: number }
  | null {
  if (!Array.isArray(node) || node.length !== 3) return null;
  const h = node[0];
  if (Array.isArray(h) || h.type !== 'atom' || h.val !== '*') return null;
  const a = node[1];
  const b = node[2];
  const kB = asConstNumber(b);
  const kA = asConstNumber(a);
  const check = (lhs: SNode, k: number) => {
    if (isTAtom(lhs, locals)) return { kind: 't' as const, mul: k };
    const vn = asVarName(lhs, locals);
    if (vn !== null) return { kind: 'var' as const, varName: vn, mul: k };
    const ov = matchOrVarNum(lhs, locals);
    if (ov) return { kind: 'orVar' as const, varName: ov.varName, defNum: ov.defNum, mul: k };
    return null;
  };
  if (kB !== null) return check(a, kB);
  if (kA !== null) return check(b, kA);
  return null;
}

export class T9000ExprTableBuilder {
  private consts: number[] = [];
  private constMap = new Map<string, number>();
  private entries: number[][] = [];
  private exprToSlot = new Map<string, number>();

  internConst(val: number): number {
    const key = Object.is(val, -0) ? '-0' : String(val);
    const existing = this.constMap.get(key);
    if (existing !== undefined) return existing;
    const idx = this.consts.length;
    this.consts.push(val);
    this.constMap.set(key, idx);
    return idx;
  }

  get count(): number {
    return this.entries.length;
  }

  /**
   * Ahead-of-time compiles a Lumina S-expression into T9000 flat bytecode.
   * Returns its 0-based slot index (< 32768) when compiled, or -1 if left as text.
   */
  tryCompile(rawExpr: string | undefined | null, strTable: StringTableBuilder): number {
    if (typeof rawExpr !== 'string') return -1;
    const expr = rawExpr.trim();
    if (!expr) return -1;
    const existing = this.exprToSlot.get(expr);
    if (existing !== undefined) return existing;
    if (this.entries.length >= 32767) return -1;

    // Skip trivial bare numbers or bare identifiers: tiny as text and 1-op in compileAstFn
    if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(expr)) return -1;
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(expr)) return -1;

    // Only pre-compile S-expressions (which represent 93.8% of all cartridge expressions)
    if (!(expr.startsWith('(') && expr.endsWith(')'))) return -1;

    const ast = parseLispForm(expr);
    if (!ast) return -1;

    const code: number[] = [];
    let nextLocalSlot = 0;

    const emitConstNum = (n: number) => {
      if (Number.isInteger(n) && !Object.is(n, -0) && n >= -128 && n <= 127) {
        code.push(T9K.PUSH_I8, n & 0xff);
      } else {
        code.push(T9K.PUSH_CONST);
        writeUVarint(code, this.internConst(n));
      }
    };

    const emitPatchableJump = (opcode: number): number => {
      code.push(opcode, 0, 0);
      return code.length - 2;
    };

    const patchJump = (patchPos: number): boolean => {
      const rel = code.length - (patchPos + 2);
      if (rel < 0 || rel > 0xffff) return false;
      code[patchPos] = rel & 0xff;
      code[patchPos + 1] = (rel >> 8) & 0xff;
      return true;
    };

    const emitNode = (node: SNode, locals: Map<string, number> | null): boolean => {
      if (!Array.isArray(node)) {
        if (node.type === 'str') {
          code.push(T9K.PUSH_STR);
          writeUVarint(code, strTable.intern(node.val, 4));
          return true;
        }
        const a = node.val;
        if (locals && locals.has(a)) {
          code.push(T9K.LOAD_LOCAL, locals.get(a)!);
          return true;
        }
        if (a === 't') { code.push(T9K.LOAD_T); return true; }
        if (a === 'true') { code.push(T9K.PUSH_TRUE); return true; }
        if (a === 'false') { code.push(T9K.PUSH_FALSE); return true; }
        if (a === 'null') { code.push(T9K.PUSH_NULL); return true; }
        if (a === 'undefined') { code.push(T9K.PUSH_UNDEF); return true; }
        if (a === 'PI' || a === 'Math.PI') { emitConstNum(Math.PI); return true; }
        if (a === 'E' || a === 'Math.E') { emitConstNum(Math.E); return true; }
        const num = asConstNumber(node);
        if (num !== null) { emitConstNum(num); return true; }
        const vn = asVarName(node, locals);
        if (vn !== null) {
          code.push(T9K.LOAD_VAR);
          writeUVarint(code, strTable.intern(vn, 4));
          return true;
        }
        return false;
      }

      if (node.length === 0) return false;
      const headTok = node[0];
      if (Array.isArray(headTok) || headTok.type !== 'atom') return false;
      const op = headTok.val;

      // ---- T9000 GROUPER FUSED SUPER-OP RECOGNITION ----

      // 1. (or <var> <num>) -> SUPER_OR_VAR_NUM
      if (op === 'or' && node.length === 3) {
        const ov = matchOrVarNum(node, locals);
        if (ov) {
          code.push(T9K.SUPER_OR_VAR_NUM);
          writeUVarint(code, strTable.intern(ov.varName, 4));
          writeUVarint(code, this.internConst(ov.defNum));
          return true;
        }
      }

      // 2. (= <var> <num>) -> SUPER_VAR_EQ_K
      if ((op === '=' || op === '==' || op === '===') && node.length === 3) {
        const vn = asVarName(node[1], locals);
        const kn = asConstNumber(node[2]);
        if (vn !== null && kn !== null) {
          code.push(T9K.SUPER_VAR_EQ_K);
          writeUVarint(code, strTable.intern(vn, 4));
          writeUVarint(code, this.internConst(kn));
          return true;
        }
      }

      // 3. (+ <linear> <k>) or (+ <k> <linear>) or (- <k> <linear>) -> SUPER_FMA_*
      if ((op === '+' || op === '-') && node.length === 3) {
        const k1 = asConstNumber(node[1]);
        const k2 = asConstNumber(node[2]);
        // Pure constant folding (exact safe addition/subtraction)
        if (k1 !== null && k2 !== null) {
          emitConstNum(op === '+' ? k1 + k2 : k1 - k2);
          return true;
        }
        let lin = matchLinearMul(node[1], locals);
        let addK = k2 !== null ? (op === '+' ? k2 : -k2) : null;
        if (!lin && k1 !== null) {
          lin = matchLinearMul(node[2], locals);
          if (lin) {
            if (op === '-') {
              lin = { ...lin, mul: -lin.mul };
            }
            addK = k1;
          }
        }
        if (lin && addK !== null) {
          if (lin.kind === 't') {
            code.push(T9K.SUPER_FMA_T);
            writeUVarint(code, this.internConst(lin.mul));
            writeUVarint(code, this.internConst(addK));
            return true;
          }
          if (lin.kind === 'var') {
            code.push(T9K.SUPER_FMA_VAR);
            writeUVarint(code, strTable.intern(lin.varName, 4));
            writeUVarint(code, this.internConst(lin.mul));
            writeUVarint(code, this.internConst(addK));
            return true;
          }
          if (lin.kind === 'orVar') {
            code.push(T9K.SUPER_FMA_OR_VAR);
            writeUVarint(code, strTable.intern(lin.varName, 4));
            writeUVarint(code, this.internConst(lin.defNum));
            writeUVarint(code, this.internConst(lin.mul));
            writeUVarint(code, this.internConst(addK));
            return true;
          }
        }
      }

      // 4. (if (= <var> <num|str>) <strTrue> <strFalse>) or (if (<cmp> (or <var> <def>) <num>) <strTrue> <strFalse>)
      if ((op === 'if' || op === ':if') && node.length === 4) {
        const cond = node[1];
        const sTrue = asStringLiteral(node[2]);
        const sFalse = asStringLiteral(node[3]);
        if (Array.isArray(cond) && cond.length === 3 && sTrue !== null && sFalse !== null) {
          const ch = cond[0];
          if (!Array.isArray(ch) && ch.type === 'atom' && Object.prototype.hasOwnProperty.call(CMP_MAP, ch.val)) {
            const cmpCode = CMP_MAP[ch.val];
            const vn = asVarName(cond[1], locals);
            const kn = asConstNumber(cond[2]);
            const ks = asStringLiteral(cond[2]);
            if (cmpCode === 0 && vn !== null && kn !== null) {
              code.push(T9K.SUPER_IF_EQ_VAR_K_STR);
              writeUVarint(code, strTable.intern(vn, 4));
              writeUVarint(code, this.internConst(kn));
              writeUVarint(code, strTable.intern(sTrue, 4));
              writeUVarint(code, strTable.intern(sFalse, 4));
              return true;
            }
            if (cmpCode === 0 && vn !== null && ks !== null) {
              code.push(T9K.SUPER_IF_EQ_VAR_STR_STR);
              writeUVarint(code, strTable.intern(vn, 4));
              writeUVarint(code, strTable.intern(ks, 4));
              writeUVarint(code, strTable.intern(sTrue, 4));
              writeUVarint(code, strTable.intern(sFalse, 4));
              return true;
            }
            const ov = matchOrVarNum(cond[1], locals);
            if (ov && kn !== null) {
              code.push(T9K.SUPER_IF_CMP_OR_VAR_K_STR, cmpCode);
              writeUVarint(code, strTable.intern(ov.varName, 4));
              writeUVarint(code, this.internConst(ov.defNum));
              writeUVarint(code, this.internConst(kn));
              writeUVarint(code, strTable.intern(sTrue, 4));
              writeUVarint(code, strTable.intern(sFalse, 4));
              return true;
            }
          }
        }
      }

      // 5. (fixed <expr> <constIntDecimals>) -> <expr> + SUPER_FIXED_N
      if (op === 'fixed' && (node.length === 2 || node.length === 3)) {
        const dec = node.length === 3 ? asConstNumber(node[2]) : 0;
        if (dec !== null && Number.isInteger(dec) && dec >= 0 && dec <= 12) {
          if (!emitNode(node[1], locals)) return false;
          code.push(T9K.SUPER_FIXED_N, dec);
          return true;
        }
        if (node.length === 3) {
          if (!emitNode(node[1], locals)) return false;
          if (!emitNode(node[2], locals)) return false;
          code.push(T9K.FIXED_DYN);
          return true;
        }
      }

      // 6. Harmonic sin/cos super-op: (+ kOff (* kAmp (sin (+ (* t kFreq) kPhase))))
      if ((op === '+' || op === '-') && node.length === 3) {
        const checkHarmonic = (trigTerm: SNode, off: number, sign: number): boolean => {
          let amp = sign;
          let callNode: SNode = trigTerm;
          if (Array.isArray(trigTerm) && trigTerm.length === 3 && !Array.isArray(trigTerm[0]) && trigTerm[0].val === '*') {
            const ka = asConstNumber(trigTerm[1]);
            const kb = asConstNumber(trigTerm[2]);
            if (ka !== null) { amp = sign * ka; callNode = trigTerm[2]; }
            else if (kb !== null) { amp = sign * kb; callNode = trigTerm[1]; }
          }
          if (!Array.isArray(callNode) || callNode.length !== 2 || Array.isArray(callNode[0])) return false;
          const fnName = callNode[0].val;
          if (fnName !== 'sin' && fnName !== 'cos') return false;
          const arg = callNode[1];
          let freq = 1, phase = 0;
          if (isTAtom(arg, locals)) {
            freq = 1; phase = 0;
          } else {
            const lin = matchLinearMul(arg, locals);
            if (lin && lin.kind === 't') {
              freq = lin.mul; phase = 0;
            } else if (Array.isArray(arg) && arg.length === 3 && !Array.isArray(arg[0]) && (arg[0].val === '+' || arg[0].val === '-')) {
              const ka = asConstNumber(arg[1]);
              const kb = asConstNumber(arg[2]);
              const linA = matchLinearMul(arg[1], locals);
              const linB = matchLinearMul(arg[2], locals);
              if (linA && linA.kind === 't' && kb !== null) {
                freq = linA.mul; phase = arg[0].val === '+' ? kb : -kb;
              } else if (linB && linB.kind === 't' && ka !== null) {
                freq = arg[0].val === '+' ? linB.mul : -linB.mul; phase = ka;
              } else {
                return false;
              }
            } else {
              return false;
            }
          }
          code.push(fnName === 'sin' ? T9K.SUPER_SIN_T_FMA : T9K.SUPER_COS_T_FMA);
          writeUVarint(code, this.internConst(freq));
          writeUVarint(code, this.internConst(phase));
          writeUVarint(code, this.internConst(amp));
          writeUVarint(code, this.internConst(off));
          return true;
        };
        const k1 = asConstNumber(node[1]);
        const k2 = asConstNumber(node[2]);
        if (k1 !== null && checkHarmonic(node[2], k1, op === '+' ? 1 : -1)) return true;
        if (k2 !== null && checkHarmonic(node[1], op === '+' ? k2 : -k2, 1)) return true;
      }

      // ---- GENERAL S-EXPRESSION LOWERING ----

      // let / let*
      if (op === 'let' || op === 'let*') {
        const bindingsNode = node[1];
        if (!Array.isArray(bindingsNode)) return false;
        const nextLocals = new Map<string, number>(locals || []);
        for (let bi = 0; bi < bindingsNode.length; bi++) {
          const pair = bindingsNode[bi];
          if (!Array.isArray(pair) || pair.length < 2 || Array.isArray(pair[0]) || pair[0].type !== 'atom') {
            return false;
          }
          if (nextLocalSlot >= 16) return false;
          const rhsEnv = op === 'let*' ? nextLocals : locals;
          if (!emitNode(pair[1], rhsEnv)) return false;
          const slot = nextLocalSlot++;
          code.push(T9K.STORE_LOCAL, slot);
          nextLocals.set(pair[0].val, slot);
        }
        const bodyNodes = node.slice(2);
        if (bodyNodes.length === 0) { code.push(T9K.PUSH_UNDEF); return true; }
        return emitNode(bodyNodes[bodyNodes.length - 1], nextLocals);
      }

      // if / :if
      if (op === 'if' || op === ':if') {
        if (node.length < 3 || node.length > 4) return false;
        if (!emitNode(node[1], locals)) return false;
        const jFalse = emitPatchableJump(T9K.JMP_IF_FALSE);
        if (!emitNode(node[2], locals)) return false;
        const jEnd = emitPatchableJump(T9K.JMP);
        if (!patchJump(jFalse)) return false;
        if (node.length === 4) {
          if (!emitNode(node[3], locals)) return false;
        } else {
          code.push(T9K.PUSH_UNDEF);
        }
        return patchJump(jEnd);
      }

      // cond
      if (op === 'cond') {
        const clauses = node.slice(1);
        const endJumps: number[] = [];
        let sawElse = false;
        for (let ci = 0; ci < clauses.length; ci++) {
          const cl = clauses[ci];
          if (!Array.isArray(cl) || cl.length < 2) return false;
          const testNode = cl[0];
          const isElse = !Array.isArray(testNode) && testNode.type === 'atom' &&
            (testNode.val === 'else' || testNode.val === ':else' || testNode.val === 'true' || testNode.val === 'default' || testNode.val === ':default');
          if (isElse) {
            if (!emitNode(cl[1], locals)) return false;
            sawElse = true;
            break;
          }
          if (!emitNode(testNode, locals)) return false;
          const jNext = emitPatchableJump(T9K.JMP_IF_FALSE);
          if (!emitNode(cl[1], locals)) return false;
          endJumps.push(emitPatchableJump(T9K.JMP));
          if (!patchJump(jNext)) return false;
        }
        if (!sawElse) code.push(T9K.PUSH_UNDEF);
        for (let i = 0; i < endJumps.length; i++) {
          if (!patchJump(endJumps[i])) return false;
        }
        return true;
      }

      // case / match
      if (op === 'case' || op === 'match') {
        if (node.length < 3 || nextLocalSlot >= 16) return false;
        if (!emitNode(node[1], locals)) return false;
        const targetSlot = nextLocalSlot++;
        code.push(T9K.STORE_LOCAL, targetSlot);
        const clauses = node.slice(2);
        const endJumps: number[] = [];
        let sawElse = false;
        for (let ci = 0; ci < clauses.length; ci++) {
          const cl = clauses[ci];
          if (!Array.isArray(cl) || cl.length < 2) return false;
          const keyNode = cl[0];
          const isElse = !Array.isArray(keyNode) && keyNode.type === 'atom' &&
            (keyNode.val === 'else' || keyNode.val === ':else' || keyNode.val === 'default' || keyNode.val === ':default');
          if (isElse) {
            if (!emitNode(cl[1], locals)) return false;
            sawElse = true;
            break;
          }
          if (Array.isArray(keyNode)) {
            if (keyNode.length === 0) continue;
            const hitJumps: number[] = [];
            for (let ki = 0; ki < keyNode.length; ki++) {
              code.push(T9K.LOAD_LOCAL, targetSlot);
              if (!emitNode(keyNode[ki], locals)) return false;
              code.push(T9K.EQ);
              if (ki < keyNode.length - 1) {
                hitJumps.push(emitPatchableJump(T9K.JMP_IF_TRUTHY_KEEP));
              }
            }
            for (let hi = 0; hi < hitJumps.length; hi++) {
              if (!patchJump(hitJumps[hi])) return false;
            }
          } else {
            code.push(T9K.LOAD_LOCAL, targetSlot);
            if (!emitNode(keyNode, locals)) return false;
            code.push(T9K.EQ);
          }
          const jNext = emitPatchableJump(T9K.JMP_IF_FALSE);
          if (!emitNode(cl[1], locals)) return false;
          endJumps.push(emitPatchableJump(T9K.JMP));
          if (!patchJump(jNext)) return false;
        }
        if (!sawElse) code.push(T9K.PUSH_UNDEF);
        for (let i = 0; i < endJumps.length; i++) {
          if (!patchJump(endJumps[i])) return false;
        }
        return true;
      }

      // Short-circuit and / or / ??
      if (op === 'or' || op === 'and' || op === '??') {
        const args = node.slice(1);
        if (args.length === 0) { code.push(op === 'and' ? T9K.PUSH_TRUE : T9K.PUSH_FALSE); return true; }
        const jmpOp = op === 'or' ? T9K.JMP_IF_TRUTHY_KEEP : op === 'and' ? T9K.JMP_IF_FALSY_KEEP : T9K.JMP_IF_NOT_NULLISH_KEEP;
        const doneJumps: number[] = [];
        for (let i = 0; i < args.length; i++) {
          if (!emitNode(args[i], locals)) return false;
          if (i < args.length - 1) {
            doneJumps.push(emitPatchableJump(jmpOp));
          }
        }
        for (let i = 0; i < doneJumps.length; i++) {
          if (!patchJump(doneJumps[i])) return false;
        }
        return true;
      }

      // Arithmetic n-ary & binary
      if (op === '+' || op === '-' || op === '*' || op === '/') {
        const args = node.slice(1);
        if (args.length === 0) return false;
        if (args.length === 1) {
          if (!emitNode(args[0], locals)) return false;
          if (op === '-') code.push(T9K.NEG);
          else if (op === '+') code.push(T9K.UNARY_PLUS);
          else return false;
          return true;
        }
        if (!emitNode(args[0], locals)) return false;
        const bOp = op === '+' ? T9K.ADD : op === '-' ? T9K.SUB : op === '*' ? T9K.MUL : T9K.DIV;
        for (let i = 1; i < args.length; i++) {
          if (!emitNode(args[i], locals)) return false;
          code.push(bOp);
        }
        return true;
      }

      if (op === '%' || op === 'mod' || op === 'pow' || op === 'atan2' || op === 'step' ||
          op === 'bitand' || op === 'band' || op === 'bitor' || op === 'bor' || op === 'bitxor' || op === 'bxor' ||
          op === 'shl' || op === 'shr' || op === 'lshr' || op === 'ushr' ||
          op === 'bit-has' || op === 'bit-set' || op === 'bit-clear' || op === 'bit-toggle' ||
          op === '=' || op === '==' || op === '===' || op === '!=' || op === '!==' ||
          op === '<' || op === '<=' || op === '>' || op === '>=') {
        if (node.length !== 3) return false;
        if (!emitNode(node[1], locals)) return false;
        if (!emitNode(node[2], locals)) return false;
        const opMap: Record<string, number> = {
          '%': T9K.REM, mod: T9K.MOD, pow: T9K.POW, atan2: T9K.ATAN2, step: T9K.STEP,
          bitand: T9K.BITAND, band: T9K.BITAND, bitor: T9K.BITOR, bor: T9K.BITOR, bitxor: T9K.BITXOR, bxor: T9K.BITXOR,
          shl: T9K.SHL, shr: T9K.SHR, lshr: T9K.LSHR, ushr: T9K.LSHR,
          'bit-has': T9K.BIT_HAS, 'bit-set': T9K.BIT_SET, 'bit-clear': T9K.BIT_CLEAR, 'bit-toggle': T9K.BIT_TOGGLE,
          '=': T9K.EQ, '==': T9K.EQ, '===': T9K.EQ, '!=': T9K.NEQ, '!==': T9K.NEQ,
          '<': T9K.LT, '<=': T9K.LTE, '>': T9K.GT, '>=': T9K.GTE,
        };
        code.push(opMap[op]);
        return true;
      }

      // Unary ops
      if (op === 'not' || op === 'num' || op === 'int' || op === 'bool' ||
          op === 'bnot' || op === 'bitnot' || op === 'bit-count' || op === 'popcount' ||
          op === 'len' || op === 'upper' || op === 'lower' || op === 'fmt-int' || op === 'hex') {
        if (node.length !== 2) return false;
        if (!emitNode(node[1], locals)) return false;
        const uMap: Record<string, number> = {
          not: T9K.NOT, num: T9K.NUM, int: T9K.INT, bool: T9K.BOOL,
          bnot: T9K.BITNOT, bitnot: T9K.BITNOT, 'bit-count': T9K.POPCOUNT, popcount: T9K.POPCOUNT,
          len: T9K.STR_LEN, upper: T9K.STR_UPPER, lower: T9K.STR_LOWER,
          'fmt-int': T9K.STR_FMT_INT, hex: T9K.STR_HEX,
        };
        code.push(uMap[op]);
        return true;
      }

      if (op === 'contains' || op === 'includes') {
        if (node.length !== 3) return false;
        if (!emitNode(node[1], locals) || !emitNode(node[2], locals)) return false;
        code.push(T9K.STR_CONTAINS);
        return true;
      }

      // Unary Math builtins
      if (Object.prototype.hasOwnProperty.call(UNARY_MATH_OP, op)) {
        if (node.length !== 2) return false;
        if (!emitNode(node[1], locals)) return false;
        code.push(UNARY_MATH_OP[op]);
        return true;
      }

      // min / max (2+ args)
      if (op === 'min' || op === 'max') {
        if (node.length < 3) return false;
        if (!emitNode(node[1], locals)) return false;
        const mOp = op === 'min' ? T9K.MIN2 : T9K.MAX2;
        for (let i = 2; i < node.length; i++) {
          if (!emitNode(node[i], locals)) return false;
          code.push(mOp);
        }
        return true;
      }

      // clamp / lerp / smoothstep (3 args, with default bounds for clamp)
      if (op === 'clamp') {
        if (node.length < 2 || node.length > 4) return false;
        if (!emitNode(node[1], locals)) return false;
        if (node.length >= 3) { if (!emitNode(node[2], locals)) return false; } else emitConstNum(0);
        if (node.length >= 4) { if (!emitNode(node[3], locals)) return false; } else emitConstNum(1);
        code.push(T9K.CLAMP);
        return true;
      }
      if (op === 'lerp' || op === 'smoothstep') {
        if (node.length !== 4) return false;
        if (!emitNode(node[1], locals) || !emitNode(node[2], locals) || !emitNode(node[3], locals)) return false;
        code.push(op === 'lerp' ? T9K.LERP : T9K.SMOOTHSTEP);
        return true;
      }
      if (op === 'map') {
        if (node.length !== 6) return false;
        for (let i = 1; i <= 5; i++) if (!emitNode(node[i], locals)) return false;
        code.push(T9K.MAP);
        return true;
      }
      if (op === 'dist') {
        if (node.length !== 5) return false;
        for (let i = 1; i <= 4; i++) if (!emitNode(node[i], locals)) return false;
        code.push(T9K.DIST);
        return true;
      }
      if (op === 'sineWave') {
        if (node.length < 2 || node.length > 5) return false;
        if (!emitNode(node[1], locals)) return false;
        if (node.length >= 3) { if (!emitNode(node[2], locals)) return false; } else emitConstNum(1);
        if (node.length >= 4) { if (!emitNode(node[3], locals)) return false; } else emitConstNum(1);
        if (node.length >= 5) { if (!emitNode(node[4], locals)) return false; } else emitConstNum(0);
        code.push(T9K.SINEWAVE);
        return true;
      }
      if (op === 'spring') {
        if (node.length < 2 || node.length > 4) return false;
        if (!emitNode(node[1], locals)) return false;
        if (node.length >= 3) { if (!emitNode(node[2], locals)) return false; } else emitConstNum(6);
        if (node.length >= 4) { if (!emitNode(node[3], locals)) return false; } else emitConstNum(15);
        code.push(T9K.SPRING);
        return true;
      }

      // concat / str
      if (op === 'str' || op === 'concat') {
        const cnt = node.length - 1;
        if (cnt === 0) {
          code.push(T9K.PUSH_STR);
          writeUVarint(code, strTable.intern(''));
          return true;
        }
        if (cnt > 32) return false;
        for (let i = 1; i <= cnt; i++) {
          if (!emitNode(node[i], locals)) return false;
        }
        code.push(T9K.STR_CONCAT, cnt);
        return true;
      }

      // SVG transforms
      if (op === 'translate') {
        if (node.length === 2) {
          if (!emitNode(node[1], locals)) return false;
          code.push(T9K.TRANSLATE1);
          return true;
        }
        if (node.length === 3) {
          if (!emitNode(node[1], locals) || !emitNode(node[2], locals)) return false;
          code.push(T9K.TRANSLATE2);
          return true;
        }
        return false;
      }
      if (op === 'rotate') {
        if (node.length === 2) {
          if (!emitNode(node[1], locals)) return false;
          code.push(T9K.ROTATE1);
          return true;
        }
        if (node.length === 4) {
          if (!emitNode(node[1], locals) || !emitNode(node[2], locals) || !emitNode(node[3], locals)) return false;
          code.push(T9K.ROTATE3);
          return true;
        }
        return false;
      }
      if (op === 'scale') {
        if (node.length === 2) {
          if (!emitNode(node[1], locals)) return false;
          code.push(T9K.SCALE1);
          return true;
        }
        if (node.length === 3) {
          if (!emitNode(node[1], locals) || !emitNode(node[2], locals)) return false;
          code.push(T9K.SCALE2);
          return true;
        }
        return false;
      }

      // nth / pick
      if (op === 'nth' || op === 'pick') {
        const itemsCount = node.length - 2;
        if (itemsCount <= 0 || itemsCount > 32) return false;
        if (!emitNode(node[1], locals)) return false;
        for (let i = 2; i < node.length; i++) {
          if (!emitNode(node[i], locals)) return false;
        }
        code.push(T9K.PICK, itemsCount);
        return true;
      }

      return false;
    };

    if (!emitNode(ast, null)) return -1;
    if (code.length === 0 || code.length > 4096) return -1;

    const slot = this.entries.length;
    this.exprToSlot.set(expr, slot);
    this.entries.push(code);
    return slot;
  }

  /**
   * Serializes the OP_EXPR_TABLE payload bytes (v2 compact format):
   *   [constCount: uvarint] { [0:i16 | 1:f32 | 2:f64] [bytes] }*
   *   [exprCount: uvarint]  { [codeLen: uvarint] [code...] }*
   */
  serializePayload(): number[] {
    const out: number[] = [];
    writeUVarint(out, this.consts.length);
    const fBuf = new ArrayBuffer(8);
    const fView = new DataView(fBuf);
    const fU8 = new Uint8Array(fBuf);
    for (let i = 0; i < this.consts.length; i++) {
      const n = this.consts[i];
      if (Number.isInteger(n) && !Object.is(n, -0) && n >= -32768 && n <= 32767) {
        out.push(0, n & 0xff, (n >> 8) & 0xff);
      } else if (Math.fround(n) === n) {
        fView.setFloat32(0, n, true);
        out.push(1, fU8[0], fU8[1], fU8[2], fU8[3]);
      } else {
        fView.setFloat64(0, n, true);
        out.push(2, fU8[0], fU8[1], fU8[2], fU8[3], fU8[4], fU8[5], fU8[6], fU8[7]);
      }
    }
    writeUVarint(out, this.entries.length);
    for (let i = 0; i < this.entries.length; i++) {
      const code = this.entries[i];
      writeUVarint(out, code.length);
      for (let k = 0; k < code.length; k++) out.push(code[k]);
    }
    return out;
  }
}

const _CMP_STR = ['=', '!=', '<', '<=', '>', '>='];

const _DECOMP_BIN_OPS: Array<string | undefined> = [];
_DECOMP_BIN_OPS[T9K.ADD] = '+';
_DECOMP_BIN_OPS[T9K.SUB] = '-';
_DECOMP_BIN_OPS[T9K.MUL] = '*';
_DECOMP_BIN_OPS[T9K.DIV] = '/';
_DECOMP_BIN_OPS[T9K.REM] = '%';
_DECOMP_BIN_OPS[T9K.MOD] = 'mod';
_DECOMP_BIN_OPS[T9K.POW] = 'pow';
_DECOMP_BIN_OPS[T9K.EQ] = '=';
_DECOMP_BIN_OPS[T9K.NEQ] = '!=';
_DECOMP_BIN_OPS[T9K.LT] = '<';
_DECOMP_BIN_OPS[T9K.LTE] = '<=';
_DECOMP_BIN_OPS[T9K.GT] = '>';
_DECOMP_BIN_OPS[T9K.GTE] = '>=';
_DECOMP_BIN_OPS[T9K.BITAND] = 'bitand';
_DECOMP_BIN_OPS[T9K.BITOR] = 'bitor';
_DECOMP_BIN_OPS[T9K.BITXOR] = 'bitxor';
_DECOMP_BIN_OPS[T9K.SHL] = 'shl';
_DECOMP_BIN_OPS[T9K.SHR] = 'shr';
_DECOMP_BIN_OPS[T9K.LSHR] = 'lshr';
_DECOMP_BIN_OPS[T9K.BIT_HAS] = 'bit-has';
_DECOMP_BIN_OPS[T9K.BIT_SET] = 'bit-set';
_DECOMP_BIN_OPS[T9K.BIT_CLEAR] = 'bit-clear';
_DECOMP_BIN_OPS[T9K.BIT_TOGGLE] = 'bit-toggle';
_DECOMP_BIN_OPS[T9K.ATAN2] = 'atan2';
_DECOMP_BIN_OPS[T9K.MIN2] = 'min';
_DECOMP_BIN_OPS[T9K.MAX2] = 'max';
_DECOMP_BIN_OPS[T9K.STEP] = 'step';
_DECOMP_BIN_OPS[T9K.FIXED_DYN] = 'fixed';
_DECOMP_BIN_OPS[T9K.TRANSLATE2] = 'translate';
_DECOMP_BIN_OPS[T9K.SCALE2] = 'scale';
_DECOMP_BIN_OPS[T9K.STR_CONTAINS] = 'contains';

const _DECOMP_UN_OPS: Array<string | undefined> = [];
_DECOMP_UN_OPS[T9K.NEG] = '-';
_DECOMP_UN_OPS[T9K.UNARY_PLUS] = '+';
_DECOMP_UN_OPS[T9K.NOT] = 'not';
_DECOMP_UN_OPS[T9K.BITNOT] = 'bnot';
_DECOMP_UN_OPS[T9K.POPCOUNT] = 'bit-count';
_DECOMP_UN_OPS[T9K.NUM] = 'num';
_DECOMP_UN_OPS[T9K.INT] = 'int';
_DECOMP_UN_OPS[T9K.BOOL] = 'bool';
_DECOMP_UN_OPS[T9K.SIN] = 'sin';
_DECOMP_UN_OPS[T9K.COS] = 'cos';
_DECOMP_UN_OPS[T9K.TAN] = 'tan';
_DECOMP_UN_OPS[T9K.ASIN] = 'asin';
_DECOMP_UN_OPS[T9K.ACOS] = 'acos';
_DECOMP_UN_OPS[T9K.ATAN] = 'atan';
_DECOMP_UN_OPS[T9K.SQRT] = 'sqrt';
_DECOMP_UN_OPS[T9K.ABS] = 'abs';
_DECOMP_UN_OPS[T9K.ROUND] = 'round';
_DECOMP_UN_OPS[T9K.FLOOR] = 'floor';
_DECOMP_UN_OPS[T9K.CEIL] = 'ceil';
_DECOMP_UN_OPS[T9K.EXP] = 'exp';
_DECOMP_UN_OPS[T9K.LOG] = 'log';
_DECOMP_UN_OPS[T9K.LOG10] = 'log10';
_DECOMP_UN_OPS[T9K.RAD] = 'rad';
_DECOMP_UN_OPS[T9K.DEG] = 'deg';
_DECOMP_UN_OPS[T9K.TRANSLATE1] = 'translate';
_DECOMP_UN_OPS[T9K.ROTATE1] = 'rotate';
_DECOMP_UN_OPS[T9K.SCALE1] = 'scale';
_DECOMP_UN_OPS[T9K.STR_LEN] = 'len';
_DECOMP_UN_OPS[T9K.STR_UPPER] = 'upper';
_DECOMP_UN_OPS[T9K.STR_LOWER] = 'lower';
_DECOMP_UN_OPS[T9K.STR_FMT_INT] = 'fmt-int';
_DECOMP_UN_OPS[T9K.STR_HEX] = 'hex';

const _DECOMP_TRI_OPS: Array<string | undefined> = [];
_DECOMP_TRI_OPS[T9K.CLAMP] = 'clamp';
_DECOMP_TRI_OPS[T9K.LERP] = 'lerp';
_DECOMP_TRI_OPS[T9K.SMOOTHSTEP] = 'smoothstep';
_DECOMP_TRI_OPS[T9K.SPRING] = 'spring';
_DECOMP_TRI_OPS[T9K.ROTATE3] = 'rotate';

function _quoteLispStr(s: string): string {
  if (s.indexOf("'") === -1 && s.indexOf('\\') === -1 && s.indexOf('\n') === -1 && s.indexOf('\t') === -1) {
    return "'" + s + "'";
  }
  return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\t/g, '\\t') + "'";
}

const _DEC_ST = { pc: 0 };

function _readUvar(code: Uint8Array, st: { pc: number }, end: number): number {
  let b = code[st.pc++];
  if (b < 0x80) return b;
  let res = b & 0x7f;
  let sh = 7;
  while (st.pc < end) {
    b = code[st.pc++];
    res |= (b & 0x7f) << sh;
    if (b < 0x80) return res >>> 0;
    sh += 7;
  }
  return res >>> 0;
}

function _decompileRange(
  code: Uint8Array,
  start: number,
  end: number,
  consts: Float64Array,
  strings: readonly string[],
  localNames: string[] | null
): string {
  const stack: string[] = [];
  let letBinds: string[] | null = null;
  let pc = start;
  while (pc < end) {
    const op = code[pc++];
    switch (op) {
      case T9K.LOAD_T: stack.push('t'); break;
      case T9K.LOAD_VAR: {
        let b = code[pc++];
        if (b >= 0x80) {
          _DEC_ST.pc = pc - 1; b = _readUvar(code, _DEC_ST, end); pc = _DEC_ST.pc;
        }
        stack.push(strings[b] || '');
        break;
      }
      case T9K.PUSH_CONST: {
        let b = code[pc++];
        if (b >= 0x80) {
          _DEC_ST.pc = pc - 1; b = _readUvar(code, _DEC_ST, end); pc = _DEC_ST.pc;
        }
        stack.push(String(consts[b]));
        break;
      }
      case T9K.PUSH_STR: {
        let b = code[pc++];
        if (b >= 0x80) {
          _DEC_ST.pc = pc - 1; b = _readUvar(code, _DEC_ST, end); pc = _DEC_ST.pc;
        }
        stack.push(_quoteLispStr(strings[b] || ''));
        break;
      }
      case T9K.PUSH_TRUE: stack.push('true'); break;
      case T9K.PUSH_FALSE: stack.push('false'); break;
      case T9K.PUSH_NULL: stack.push('null'); break;
      case T9K.PUSH_UNDEF: stack.push('undefined'); break;
      case T9K.PUSH_I8: { const u = code[pc++]; stack.push(String(u >= 128 ? u - 256 : u)); break; }
      case T9K.SUPER_OR_VAR_NUM: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const dn = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(or ' + vn + ' ' + dn + ')');
        break;
      }
      case T9K.SUPER_FMA_VAR: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const km = consts[_readUvar(code, _DEC_ST, end)];
        const ka = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(+ (* ' + vn + ' ' + km + ') ' + ka + ')');
        break;
      }
      case T9K.SUPER_FMA_OR_VAR: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const dn = consts[_readUvar(code, _DEC_ST, end)];
        const km = consts[_readUvar(code, _DEC_ST, end)];
        const ka = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(+ (* (or ' + vn + ' ' + dn + ') ' + km + ') ' + ka + ')');
        break;
      }
      case T9K.SUPER_FMA_T: {
        _DEC_ST.pc = pc;
        const km = consts[_readUvar(code, _DEC_ST, end)];
        const ka = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(+ (* t ' + km + ') ' + ka + ')');
        break;
      }
      case T9K.SUPER_IF_EQ_VAR_K_STR: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const kn = consts[_readUvar(code, _DEC_ST, end)];
        const sT = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        const sF = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        pc = _DEC_ST.pc;
        stack.push('(if (= ' + vn + ' ' + kn + ') ' + sT + ' ' + sF + ')');
        break;
      }
      case T9K.SUPER_IF_EQ_VAR_STR_STR: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const ks = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        const sT = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        const sF = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        pc = _DEC_ST.pc;
        stack.push('(if (= ' + vn + ' ' + ks + ') ' + sT + ' ' + sF + ')');
        break;
      }
      case T9K.SUPER_IF_CMP_OR_VAR_K_STR: {
        const cmp = _CMP_STR[code[pc++]] || '=';
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const dn = consts[_readUvar(code, _DEC_ST, end)];
        const kn = consts[_readUvar(code, _DEC_ST, end)];
        const sT = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        const sF = _quoteLispStr(strings[_readUvar(code, _DEC_ST, end)] || '');
        pc = _DEC_ST.pc;
        stack.push('(if (' + cmp + ' (or ' + vn + ' ' + dn + ') ' + kn + ') ' + sT + ' ' + sF + ')');
        break;
      }
      case T9K.SUPER_FIXED_N: {
        const d = code[pc++];
        const a = stack.pop() || '0';
        stack.push('(fixed ' + a + ' ' + d + ')');
        break;
      }
      case T9K.SUPER_SIN_T_FMA:
      case T9K.SUPER_COS_T_FMA: {
        const fn = op === T9K.SUPER_SIN_T_FMA ? 'sin' : 'cos';
        _DEC_ST.pc = pc;
        const kf = consts[_readUvar(code, _DEC_ST, end)];
        const kp = consts[_readUvar(code, _DEC_ST, end)];
        const ka = consts[_readUvar(code, _DEC_ST, end)];
        const ko = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(+ (* ' + ka + ' (' + fn + ' (+ (* t ' + kf + ') ' + kp + '))) ' + ko + ')');
        break;
      }
      case T9K.SUPER_VAR_EQ_K: {
        _DEC_ST.pc = pc;
        const vn = strings[_readUvar(code, _DEC_ST, end)] || '';
        const kn = consts[_readUvar(code, _DEC_ST, end)];
        pc = _DEC_ST.pc;
        stack.push('(= ' + vn + ' ' + kn + ')');
        break;
      }
      case T9K.JMP_IF_FALSE: {
        const relFalse = code[pc] | (code[pc + 1] << 8); pc += 2;
        const condStr = stack.pop() || 'false';
        const falseStart = pc + relFalse;
        if (falseStart >= pc + 3 && code[falseStart - 3] === T9K.JMP) {
          const relEnd = code[falseStart - 2] | (code[falseStart - 1] << 8);
          const thenStr = _decompileRange(code, pc, falseStart - 3, consts, strings, localNames);
          const elseEnd = Math.min(end, falseStart + relEnd);
          const elseStr = _decompileRange(code, falseStart, elseEnd, consts, strings, localNames);
          stack.push('(if ' + condStr + ' ' + thenStr + ' ' + elseStr + ')');
          pc = elseEnd;
        } else {
          const thenEnd = Math.min(end, falseStart);
          const thenStr = _decompileRange(code, pc, thenEnd, consts, strings, localNames);
          stack.push('(if ' + condStr + ' ' + thenStr + ' undefined)');
          pc = thenEnd;
        }
        break;
      }
      case T9K.JMP_IF_TRUTHY_KEEP:
      case T9K.JMP_IF_FALSY_KEEP:
      case T9K.JMP_IF_NOT_NULLISH_KEEP: {
        const relEnd = code[pc] | (code[pc + 1] << 8); pc += 2;
        const sym = op === T9K.JMP_IF_TRUTHY_KEEP ? 'or' : op === T9K.JMP_IF_FALSY_KEEP ? 'and' : '??';
        const lhs = stack.pop() || 'false';
        const joinEnd = Math.min(end, pc + relEnd);
        const rhs = _decompileRange(code, pc, joinEnd, consts, strings, localNames);
        stack.push('(' + sym + ' ' + lhs + ' ' + rhs + ')');
        pc = joinEnd;
        break;
      }
      case T9K.JMP: {
        const rel = code[pc] | (code[pc + 1] << 8);
        pc += 2 + rel;
        break;
      }
      case T9K.LOAD_LOCAL: {
        const slot = code[pc++];
        stack.push((localNames && localNames[slot]) || ('_l' + slot));
        break;
      }
      case T9K.STORE_LOCAL: {
        const slot = code[pc++];
        const nm = '_l' + slot;
        if (!localNames) localNames = [];
        localNames[slot] = nm;
        const rhs = stack.pop() || '0';
        if (!letBinds) letBinds = [];
        letBinds.push('(' + nm + ' ' + rhs + ')');
        break;
      }
      case T9K.STR_CONCAT: {
        const cnt = code[pc++];
        const base = Math.max(0, stack.length - cnt);
        let joined = '(str';
        for (let k = base; k < stack.length; k++) joined += ' ' + stack[k];
        stack.length = base;
        stack.push(joined + ')');
        break;
      }
      case T9K.PICK: {
        const cnt = code[pc++];
        const base = Math.max(0, stack.length - cnt - 1);
        let joined = '(pick';
        for (let k = base; k < stack.length; k++) joined += ' ' + stack[k];
        stack.length = base;
        stack.push(joined + ')');
        break;
      }
      default: {
        const binSym = _DECOMP_BIN_OPS[op];
        if (binSym !== undefined) {
          const b = stack.pop() || '0';
          const a = stack.pop() || '0';
          stack.push('(' + binSym + ' ' + a + ' ' + b + ')');
        } else {
          const unSym = _DECOMP_UN_OPS[op];
          if (unSym !== undefined) {
            const a = stack.pop() || '0';
            stack.push('(' + unSym + ' ' + a + ')');
          } else {
            const triSym = _DECOMP_TRI_OPS[op];
            if (triSym !== undefined) {
              const c = stack.pop() || '0';
              const b = stack.pop() || '0';
              const a = stack.pop() || '0';
              stack.push('(' + triSym + ' ' + a + ' ' + b + ' ' + c + ')');
            } else if (op === T9K.DIST || op === T9K.SINEWAVE) {
              const d = stack.pop() || '0'; const c = stack.pop() || '0'; const b = stack.pop() || '0'; const a = stack.pop() || '0';
              stack.push('(' + (op === T9K.DIST ? 'dist' : 'sineWave') + ' ' + a + ' ' + b + ' ' + c + ' ' + d + ')');
            } else if (op === T9K.MAP) {
              const e = stack.pop() || '0'; const d = stack.pop() || '0'; const c = stack.pop() || '0'; const b = stack.pop() || '0'; const a = stack.pop() || '0';
              stack.push('(map ' + a + ' ' + b + ' ' + c + ' ' + d + ' ' + e + ')');
            }
          }
        }
        break;
      }
    }
  }
  const body = stack.length > 0 ? stack[stack.length - 1] : '0';
  return letBinds !== null ? '(let* (' + letBinds.join(' ') + ') ' + body + ')' : body;
}

/**
 * Losslessly reconstructs a canonical Lisp S-expression string from T9000 flat bytecode.
 * Preserves exact variable references, time dependencies, and semantic equivalence for
 * tooling, lab sheets, and ast-maths-engine.js static analysis.
 */
export function decompileT9000Expr(
  code: Uint8Array,
  consts: Float64Array,
  strings: readonly string[]
): string {
  const len = code.length;
  if (len === 0) return '0';
  const op0 = code[0];
  if (len === 1 && op0 === T9K.LOAD_T) return 't';
  if (len === 2) {
    const b1 = code[1];
    if (op0 === T9K.PUSH_I8) return String(b1 >= 128 ? b1 - 256 : b1);
    if (b1 < 0x80) {
      if (op0 === T9K.LOAD_VAR) return strings[b1] || '';
      if (op0 === T9K.PUSH_CONST) return String(consts[b1]);
      if (op0 === T9K.PUSH_STR) return _quoteLispStr(strings[b1] || '');
    }
  }
  if (len === 3 && code[1] < 0x80 && code[2] < 0x80) {
    if (op0 === T9K.SUPER_OR_VAR_NUM) return '(or ' + (strings[code[1]] || '') + ' ' + consts[code[2]] + ')';
    if (op0 === T9K.SUPER_VAR_EQ_K) return '(= ' + (strings[code[1]] || '') + ' ' + consts[code[2]] + ')';
    if (op0 === T9K.SUPER_FMA_T) return '(+ (* t ' + consts[code[1]] + ') ' + consts[code[2]] + ')';
  }
  if (len === 4 && op0 === T9K.SUPER_FMA_VAR && code[1] < 0x80 && code[2] < 0x80 && code[3] < 0x80) {
    return '(+ (* ' + (strings[code[1]] || '') + ' ' + consts[code[2]] + ') ' + consts[code[3]] + ')';
  }
  if (len === 5 && code[1] < 0x80 && code[2] < 0x80 && code[3] < 0x80 && code[4] < 0x80) {
    if (op0 === T9K.SUPER_FMA_OR_VAR) {
      return '(+ (* (or ' + (strings[code[1]] || '') + ' ' + consts[code[2]] + ') ' + consts[code[3]] + ') ' + consts[code[4]] + ')';
    }
    if (op0 === T9K.SUPER_IF_EQ_VAR_K_STR) {
      return '(if (= ' + (strings[code[1]] || '') + ' ' + consts[code[2]] + ') ' + _quoteLispStr(strings[code[3]] || '') + ' ' + _quoteLispStr(strings[code[4]] || '') + ')';
    }
    if (op0 === T9K.SUPER_IF_EQ_VAR_STR_STR) {
      return '(if (= ' + (strings[code[1]] || '') + ' ' + _quoteLispStr(strings[code[2]] || '') + ') ' + _quoteLispStr(strings[code[3]] || '') + ' ' + _quoteLispStr(strings[code[4]] || '') + ')';
    }
  }
  return _decompileRange(code, 0, len, consts, strings, null);
}

