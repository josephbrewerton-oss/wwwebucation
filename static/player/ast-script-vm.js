/**
 * static/player/ast-script-vm.js
 *
 * Lumina Player — Lazy-Loaded Capability-Sandboxed Safe Mini-JS VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency, zero-`eval`, zero-`new Function` sandboxed interpreter for
 * declarative inline cartridge scripts `(:script ...)`.
 *
 * Security invariants:
 * - Zero `eval`, zero `Function`, zero DOM/window/document/fetch/storage access.
 * - All script objects and scopes are `Object.create(null)` (zero prototype chain).
 * - Forbidden keys (`__proto__`, `constructor`, `prototype`, etc.) are unconditionally blocked.
 * - Array/String/Number methods are dispatched via an explicit allowlisted table (never raw prototype methods).
 * - Hard per-invocation step budget, call-stack depth cap, and array/string/object size caps prevent DoS.
 * - Capabilities are strictly allowlisted to engine vars, procedural audio/speech, and arcade primitives.
 * - Loaded strictly on demand by ASTLazyLoader ONLY when a scene declares `(:script ...)`.
 */

(function (global) {
  'use strict';

  const DEFAULT_MAX_STEPS = 25000;
  const HARD_MAX_STEPS = 50000;
  const MAX_CALL_DEPTH = 64;
  const MAX_ARRAY_LEN = 2048;
  const MAX_STRING_LEN = 16384;
  const MAX_OBJ_KEYS = 256;
  const MAX_JSON_DEPTH = 16;

  const FORBIDDEN_KEYS = new Set([
    '__proto__', 'constructor', 'prototype',
    '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__',
    'eval', 'Function', 'globalThis', 'window', 'document', 'self', 'top', 'parent', 'frames',
    'fetch', 'XMLHttpRequest', 'WebSocket', 'Worker', 'importScripts',
    'localStorage', 'sessionStorage', 'indexedDB', 'cookie', 'location', 'navigator',
    'process', 'require', 'module', 'exports', 'Reflect', 'Proxy'
  ]);

  const KEYWORDS = new Set([
    'let', 'const', 'var', 'function', 'return', 'if', 'else',
    'for', 'of', 'in', 'while', 'do', 'break', 'continue',
    'switch', 'case', 'default', 'true', 'false', 'null', 'undefined',
    'typeof', 'void', 'try', 'catch'
  ]);

  class ASTScriptError extends Error {
    constructor(message, code) {
      super(message);
      this.name = 'ASTScriptError';
      this.code = code || 'RUNTIME';
      this.fatal = code === 'SECURITY' || code === 'BUDGET';
    }
  }

  function makeNullObj() {
    return Object.create(null);
  }

  function assertSafeKey(key) {
    const s = String(key);
    if (FORBIDDEN_KEYS.has(s)) {
      throw new ASTScriptError(`Security: forbidden property "${s}"`, 'SECURITY');
    }
    return s;
  }

  function assertStringCap(str) {
    if (typeof str === 'string' && str.length > MAX_STRING_LEN) {
      throw new ASTScriptError(`Budget: string exceeds ${MAX_STRING_LEN} chars`, 'BUDGET');
    }
    return str;
  }

  function assertArrayCap(arr) {
    if (Array.isArray(arr) && arr.length > MAX_ARRAY_LEN) {
      throw new ASTScriptError(`Budget: array exceeds ${MAX_ARRAY_LEN} items`, 'BUDGET');
    }
    return arr;
  }

  function sanitizePlainValue(val, depth) {
    if (depth > MAX_JSON_DEPTH) {
      throw new ASTScriptError('Budget: maximum object nesting depth exceeded', 'BUDGET');
    }
    if (val === null || val === undefined) return val;
    const t = typeof val;
    if (t === 'boolean' || t === 'number') return val;
    if (t === 'string') return assertStringCap(val);
    if (Array.isArray(val)) {
      assertArrayCap(val);
      const out = new Array(val.length);
      for (let i = 0; i < val.length; i++) {
        out[i] = sanitizePlainValue(val[i], depth + 1);
      }
      return out;
    }
    if (t === 'object') {
      const out = makeNullObj();
      const keys = Object.keys(val);
      if (keys.length > MAX_OBJ_KEYS) {
        throw new ASTScriptError(`Budget: object exceeds ${MAX_OBJ_KEYS} keys`, 'BUDGET');
      }
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (FORBIDDEN_KEYS.has(k)) continue;
        out[k] = sanitizePlainValue(val[k], depth + 1);
      }
      return out;
    }
    return undefined;
  }

  // =========================================================================
  // 1. LEXER
  // =========================================================================

  function tokenize(source) {
    const tokens = [];
    const src = String(source || '');
    const len = src.length;
    let i = 0;
    let line = 1;

    const isIdentStart = (c) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$';
    const isIdentPart = (c) => isIdentStart(c) || (c >= '0' && c <= '9');
    const isDigit = (c) => c >= '0' && c <= '9';
    const isHex = (c) => isDigit(c) || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');

    function readEscape() {
      const ch = src[i++];
      if (ch === 'n') return '\n';
      if (ch === 'r') return '\r';
      if (ch === 't') return '\t';
      if (ch === '0') return '\0';
      if (ch === '\\') return '\\';
      if (ch === '\'') return '\'';
      if (ch === '"') return '"';
      if (ch === '`') return '`';
      if (ch === '$') return '$';
      return ch || '';
    }

    while (i < len) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '\n') { i++; line++; continue; }

      // Comments
      if (c === '/' && src[i + 1] === '/') {
        i += 2;
        while (i < len && src[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < len && !(src[i] === '*' && src[i + 1] === '/')) {
          if (src[i] === '\n') line++;
          i++;
        }
        i += 2;
        continue;
      }

      // Numbers
      if (isDigit(c) || (c === '.' && isDigit(src[i + 1]))) {
        const start = i;
        if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
          i += 2;
          while (i < len && isHex(src[i])) i++;
          tokens.push({ t: 'num', v: parseInt(src.slice(start, i), 16), line });
          continue;
        }
        while (i < len && isDigit(src[i])) i++;
        if (src[i] === '.' && isDigit(src[i + 1])) {
          i++;
          while (i < len && isDigit(src[i])) i++;
        }
        if (src[i] === 'e' || src[i] === 'E') {
          i++;
          if (src[i] === '+' || src[i] === '-') i++;
          while (i < len && isDigit(src[i])) i++;
        }
        tokens.push({ t: 'num', v: Number(src.slice(start, i)), line });
        continue;
      }

      // Strings
      if (c === '"' || c === '\'') {
        const quote = c;
        i++;
        let out = '';
        while (i < len && src[i] !== quote) {
          if (src[i] === '\\') {
            i++;
            out += readEscape();
          } else {
            if (src[i] === '\n') line++;
            out += src[i++];
          }
        }
        if (src[i] !== quote) throw new ASTScriptError(`Syntax: unterminated string at line ${line}`, 'SYNTAX');
        i++;
        tokens.push({ t: 'str', v: out, line });
        continue;
      }

      // Template literals `text ${expr} text`
      if (c === '`') {
        i++;
        const parts = [];
        let buf = '';
        while (i < len && src[i] !== '`') {
          if (src[i] === '\\') {
            i++;
            buf += readEscape();
          } else if (src[i] === '$' && src[i + 1] === '{') {
            if (buf.length > 0) {
              parts.push({ kind: 'str', v: buf });
              buf = '';
            }
            i += 2;
            let depth = 1;
            const exprStart = i;
            while (i < len && depth > 0) {
              const ch = src[i];
              if (ch === '"' || ch === '\'' || ch === '`') {
                const q = ch;
                i++;
                while (i < len && src[i] !== q) {
                  if (src[i] === '\\') i++;
                  if (src[i] === '\n') line++;
                  i++;
                }
                i++;
                continue;
              }
              if (ch === '{') depth++;
              else if (ch === '}') {
                depth--;
                if (depth === 0) break;
              }
              if (ch === '\n') line++;
              i++;
            }
            if (depth !== 0) throw new ASTScriptError(`Syntax: unterminated template expression at line ${line}`, 'SYNTAX');
            const exprSrc = src.slice(exprStart, i);
            i++; // consume '}'
            parts.push({ kind: 'expr', v: exprSrc });
          } else {
            if (src[i] === '\n') line++;
            buf += src[i++];
          }
        }
        if (src[i] !== '`') throw new ASTScriptError(`Syntax: unterminated template literal at line ${line}`, 'SYNTAX');
        i++;
        if (buf.length > 0 || parts.length === 0) parts.push({ kind: 'str', v: buf });
        tokens.push({ t: 'tpl', v: parts, line });
        continue;
      }

      // Identifiers / Keywords
      if (isIdentStart(c)) {
        const start = i;
        while (i < len && isIdentPart(src[i])) i++;
        const word = src.slice(start, i);
        tokens.push({ t: KEYWORDS.has(word) ? 'kw' : 'id', v: word, line });
        continue;
      }

      // 3-char operators
      const three = src.slice(i, i + 3);
      if (three === '===' || three === '!==' || three === '>>>') {
        tokens.push({ t: 'op', v: three, line });
        i += 3;
        continue;
      }

      // 2-char operators
      const two = src.slice(i, i + 2);
      if (
        two === '==' || two === '!=' || two === '<=' || two === '>=' ||
        two === '&&' || two === '||' || two === '??' || two === '**' ||
        two === '++' || two === '--' || two === '+=' || two === '-=' ||
        two === '*=' || two === '/=' || two === '%=' || two === '=>' ||
        two === '<<' || two === '>>'
      ) {
        tokens.push({ t: 'op', v: two, line });
        i += 2;
        continue;
      }

      // 1-char punctuation/operators
      if ('+-*/%!~&|^<>=?:.,;(){}[]'.indexOf(c) !== -1) {
        tokens.push({ t: 'op', v: c, line });
        i++;
        continue;
      }

      throw new ASTScriptError(`Syntax: unexpected character "${c}" at line ${line}`, 'SYNTAX');
    }

    tokens.push({ t: 'eof', v: '', line });
    return tokens;
  }

  // =========================================================================
  // 2. RECURSIVE-DESCENT PARSER
  // =========================================================================

  function parseProgram(source) {
    const tokens = tokenize(source);
    let pos = 0;

    const peek = (offset = 0) => tokens[Math.min(pos + offset, tokens.length - 1)];
    const isOp = (v) => peek().t === 'op' && peek().v === v;
    const isKw = (v) => peek().t === 'kw' && peek().v === v;
    const matchOp = (v) => { if (isOp(v)) { pos++; return true; } return false; };
    const matchKw = (v) => { if (isKw(v)) { pos++; return true; } return false; };

    function expectOp(v) {
      if (!matchOp(v)) {
        const tk = peek();
        throw new ASTScriptError(`Syntax: expected "${v}", got "${tk.v || tk.t}" at line ${tk.line}`, 'SYNTAX');
      }
    }

    function expectId() {
      const tk = peek();
      if (tk.t !== 'id') {
        throw new ASTScriptError(`Syntax: expected identifier, got "${tk.v || tk.t}" at line ${tk.line}`, 'SYNTAX');
      }
      pos++;
      return assertSafeKey(tk.v);
    }

    function eatSemi() {
      matchOp(';');
    }

    function parseParamList() {
      expectOp('(');
      const params = [];
      if (!isOp(')')) {
        do {
          const name = expectId();
          let def = null;
          if (matchOp('=')) def = parseAssign();
          params.push({ name, def });
        } while (matchOp(','));
      }
      expectOp(')');
      return params;
    }

    function parseBlock() {
      expectOp('{');
      const body = [];
      while (peek().t !== 'eof' && !isOp('}')) {
        body.push(parseStmt());
      }
      expectOp('}');
      return { k: 'Block', body };
    }

    function parseVarDecl(kind, eatEndSemi) {
      const decls = [];
      do {
        const name = expectId();
        let init = null;
        if (matchOp('=')) init = parseAssign();
        decls.push({ name, init });
      } while (matchOp(','));
      if (eatEndSemi) eatSemi();
      return { k: 'VarDecl', kind, decls };
    }

    function parseFuncDecl() {
      const name = expectId();
      const params = parseParamList();
      const body = parseBlock();
      return { k: 'FuncDecl', name, params, body };
    }

    function parseStmt() {
      if (isOp('{')) return parseBlock();
      if (matchOp(';')) return { k: 'Empty' };

      if (matchKw('let')) return parseVarDecl('let', true);
      if (matchKw('const')) return parseVarDecl('const', true);
      if (matchKw('var')) return parseVarDecl('var', true);
      if (matchKw('function')) return parseFuncDecl();

      if (matchKw('if')) {
        expectOp('(');
        const test = parseExpr();
        expectOp(')');
        const cons = parseStmt();
        const alt = matchKw('else') ? parseStmt() : null;
        return { k: 'If', test, cons, alt };
      }

      if (matchKw('while')) {
        expectOp('(');
        const test = parseExpr();
        expectOp(')');
        const body = parseStmt();
        return { k: 'While', test, body };
      }

      if (matchKw('do')) {
        const body = parseStmt();
        if (!matchKw('while')) throw new ASTScriptError(`Syntax: expected "while" at line ${peek().line}`, 'SYNTAX');
        expectOp('(');
        const test = parseExpr();
        expectOp(')');
        eatSemi();
        return { k: 'DoWhile', test, body };
      }

      if (matchKw('for')) {
        expectOp('(');
        // Check for (let/const/var x of/in expr)
        if ((isKw('let') || isKw('const') || isKw('var')) && peek(1).t === 'id' && (peek(2).t === 'kw' && (peek(2).v === 'of' || peek(2).v === 'in'))) {
          const kind = peek().v; pos++;
          const name = expectId();
          const mode = peek().v; pos++;
          const iter = parseExpr();
          expectOp(')');
          const body = parseStmt();
          return { k: mode === 'of' ? 'ForOf' : 'ForIn', kind, name, iter, body };
        }
        let init = null;
        if (!isOp(';')) {
          if (matchKw('let')) init = parseVarDecl('let', false);
          else if (matchKw('const')) init = parseVarDecl('const', false);
          else if (matchKw('var')) init = parseVarDecl('var', false);
          else init = parseExpr();
        }
        expectOp(';');
        const test = isOp(';') ? null : parseExpr();
        expectOp(';');
        const upd = isOp(')') ? null : parseExpr();
        expectOp(')');
        const body = parseStmt();
        return { k: 'For', init, test, upd, body };
      }

      if (matchKw('switch')) {
        expectOp('(');
        const disc = parseExpr();
        expectOp(')');
        expectOp('{');
        const cases = [];
        while (peek().t !== 'eof' && !isOp('}')) {
          let test = null;
          if (matchKw('case')) {
            test = parseExpr();
            expectOp(':');
          } else if (matchKw('default')) {
            expectOp(':');
          } else {
            throw new ASTScriptError(`Syntax: expected "case" or "default" at line ${peek().line}`, 'SYNTAX');
          }
          const stmts = [];
          while (peek().t !== 'eof' && !isOp('}') && !isKw('case') && !isKw('default')) {
            stmts.push(parseStmt());
          }
          cases.push({ test, stmts });
        }
        expectOp('}');
        return { k: 'Switch', disc, cases };
      }

      if (matchKw('return')) {
        const tk = peek();
        let arg = null;
        if (!isOp(';') && !isOp('}') && tk.t !== 'eof' && tk.line === tokens[pos - 1].line) {
          arg = parseExpr();
        }
        eatSemi();
        return { k: 'Return', arg };
      }

      if (matchKw('break')) { eatSemi(); return { k: 'Break' }; }
      if (matchKw('continue')) { eatSemi(); return { k: 'Continue' }; }

      if (matchKw('try')) {
        const block = parseBlock();
        let param = null;
        let handler = null;
        if (matchKw('catch')) {
          if (matchOp('(')) {
            param = expectId();
            expectOp(')');
          }
          handler = parseBlock();
        }
        return { k: 'Try', block, param, handler };
      }

      const expr = parseExpr();
      eatSemi();
      return { k: 'ExprStmt', expr };
    }

    function parseExpr() {
      let left = parseAssign();
      while (matchOp(',')) {
        left = { k: 'Seq', left, right: parseAssign() };
      }
      return left;
    }

    function tryParseArrow() {
      const save = pos;
      // Single-arg arrow: x => ...
      if (peek().t === 'id' && peek(1).t === 'op' && peek(1).v === '=>') {
        const name = expectId();
        pos++; // consume '=>'
        const body = isOp('{') ? parseBlock() : { k: 'Return', arg: parseAssign() };
        return { k: 'FuncExpr', params: [{ name, def: null }], body };
      }
      // Paren arrow: (a, b) => ...
      if (isOp('(')) {
        try {
          const params = parseParamList();
          if (matchOp('=>')) {
            const body = isOp('{') ? parseBlock() : { k: 'Return', arg: parseAssign() };
            return { k: 'FuncExpr', params, body };
          }
        } catch (_) {
          // Not an arrow function — backtrack
        }
        pos = save;
      }
      return null;
    }

    function parseAssign() {
      const arrow = tryParseArrow();
      if (arrow) return arrow;

      const left = parseTernary();
      const tk = peek();
      if (tk.t === 'op' && (tk.v === '=' || tk.v === '+=' || tk.v === '-=' || tk.v === '*=' || tk.v === '/=' || tk.v === '%=')) {
        pos++;
        const right = parseAssign();
        return { k: 'Assign', op: tk.v, left, right };
      }
      return left;
    }

    function parseTernary() {
      let test = parseNullish();
      if (matchOp('?')) {
        const cons = parseAssign();
        expectOp(':');
        const alt = parseAssign();
        return { k: 'Cond', test, cons, alt };
      }
      return test;
    }

    function parseNullish() {
      let left = parseOr();
      while (matchOp('??')) left = { k: 'Logic', op: '??', left, right: parseOr() };
      return left;
    }

    function parseOr() {
      let left = parseAnd();
      while (matchOp('||')) left = { k: 'Logic', op: '||', left, right: parseAnd() };
      return left;
    }

    function parseAnd() {
      let left = parseBitOr();
      while (matchOp('&&')) left = { k: 'Logic', op: '&&', left, right: parseBitOr() };
      return left;
    }

    function parseBitOr() {
      let left = parseBitXor();
      while (matchOp('|')) left = { k: 'Bin', op: '|', left, right: parseBitXor() };
      return left;
    }

    function parseBitXor() {
      let left = parseBitAnd();
      while (matchOp('^')) left = { k: 'Bin', op: '^', left, right: parseBitAnd() };
      return left;
    }

    function parseBitAnd() {
      let left = parseEq();
      while (matchOp('&')) left = { k: 'Bin', op: '&', left, right: parseEq() };
      return left;
    }

    function parseEq() {
      let left = parseRel();
      while (peek().t === 'op' && (peek().v === '==' || peek().v === '!=' || peek().v === '===' || peek().v === '!==')) {
        const op = peek().v; pos++;
        left = { k: 'Bin', op, left, right: parseRel() };
      }
      return left;
    }

    function parseRel() {
      let left = parseShift();
      while (peek().t === 'op' && (peek().v === '<' || peek().v === '<=' || peek().v === '>' || peek().v === '>=')) {
        const op = peek().v; pos++;
        left = { k: 'Bin', op, left, right: parseShift() };
      }
      return left;
    }

    function parseShift() {
      let left = parseAdd();
      while (peek().t === 'op' && (peek().v === '<<' || peek().v === '>>' || peek().v === '>>>')) {
        const op = peek().v; pos++;
        left = { k: 'Bin', op, left, right: parseAdd() };
      }
      return left;
    }

    function parseAdd() {
      let left = parseMul();
      while (peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = peek().v; pos++;
        left = { k: 'Bin', op, left, right: parseMul() };
      }
      return left;
    }

    function parseMul() {
      let left = parsePow();
      while (peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const op = peek().v; pos++;
        left = { k: 'Bin', op, left, right: parsePow() };
      }
      return left;
    }

    function parsePow() {
      let left = parseUnary();
      if (matchOp('**')) {
        return { k: 'Bin', op: '**', left, right: parsePow() };
      }
      return left;
    }

    function parseUnary() {
      const tk = peek();
      if (tk.t === 'op' && (tk.v === '!' || tk.v === '-' || tk.v === '+' || tk.v === '~')) {
        pos++;
        return { k: 'Unary', op: tk.v, arg: parseUnary() };
      }
      if (tk.t === 'kw' && (tk.v === 'typeof' || tk.v === 'void')) {
        pos++;
        return { k: 'Unary', op: tk.v, arg: parseUnary() };
      }
      if (tk.t === 'op' && (tk.v === '++' || tk.v === '--')) {
        pos++;
        return { k: 'Update', op: tk.v, prefix: true, arg: parseUnary() };
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let expr = parseCallMember();
      if (peek().t === 'op' && (peek().v === '++' || peek().v === '--')) {
        const op = peek().v; pos++;
        expr = { k: 'Update', op, prefix: false, arg: expr };
      }
      return expr;
    }

    function parseCallMember() {
      let expr = parsePrimary();
      while (true) {
        if (matchOp('(')) {
          const args = [];
          if (!isOp(')')) {
            do { args.push(parseAssign()); } while (matchOp(','));
          }
          expectOp(')');
          expr = { k: 'Call', callee: expr, args };
        } else if (matchOp('.')) {
          const tk = peek();
          if (tk.t !== 'id' && tk.t !== 'kw') {
            throw new ASTScriptError(`Syntax: expected property name at line ${tk.line}`, 'SYNTAX');
          }
          pos++;
          expr = { k: 'Member', obj: expr, prop: assertSafeKey(tk.v), computed: false };
        } else if (matchOp('[')) {
          const prop = parseExpr();
          expectOp(']');
          expr = { k: 'Member', obj: expr, prop, computed: true };
        } else {
          break;
        }
      }
      return expr;
    }

    function parsePrimary() {
      const tk = peek();
      if (tk.t === 'num' || tk.t === 'str') { pos++; return { k: 'Lit', v: tk.v }; }
      if (tk.t === 'tpl') {
        pos++;
        const compiled = tk.v.map((p) => (
          p.kind === 'str' ? { k: 'Lit', v: p.v } : parseProgram(p.v).body[0]?.expr || { k: 'Lit', v: '' }
        ));
        return { k: 'Tpl', parts: compiled };
      }
      if (matchKw('true')) return { k: 'Lit', v: true };
      if (matchKw('false')) return { k: 'Lit', v: false };
      if (matchKw('null')) return { k: 'Lit', v: null };
      if (matchKw('undefined')) return { k: 'Lit', v: undefined };
      if (tk.t === 'id') { pos++; return { k: 'Id', name: assertSafeKey(tk.v) }; }

      if (matchOp('(')) {
        const e = parseExpr();
        expectOp(')');
        return e;
      }

      if (matchOp('[')) {
        const items = [];
        while (!isOp(']') && peek().t !== 'eof') {
          items.push(parseAssign());
          if (!matchOp(',')) break;
        }
        expectOp(']');
        return { k: 'Arr', items };
      }

      if (matchOp('{')) {
        const props = [];
        while (!isOp('}') && peek().t !== 'eof') {
          const pt = peek();
          let key;
          if (pt.t === 'id' || pt.t === 'kw' || pt.t === 'str' || pt.t === 'num') {
            pos++;
            key = assertSafeKey(pt.v);
          } else {
            throw new ASTScriptError(`Syntax: expected object key at line ${pt.line}`, 'SYNTAX');
          }
          let val;
          if (matchOp(':')) {
            val = parseAssign();
          } else if (pt.t === 'id') {
            val = { k: 'Id', name: key };
          } else {
            throw new ASTScriptError(`Syntax: expected ":" after key "${key}" at line ${pt.line}`, 'SYNTAX');
          }
          props.push({ key, val });
          if (!matchOp(',')) break;
        }
        expectOp('}');
        return { k: 'Obj', props };
      }

      if (matchKw('function')) {
        let name = null;
        if (peek().t === 'id') name = expectId();
        const params = parseParamList();
        const body = parseBlock();
        return { k: 'FuncExpr', name, params, body };
      }

      throw new ASTScriptError(`Syntax: unexpected token "${tk.v || tk.t}" at line ${tk.line}`, 'SYNTAX');
    }

    const body = [];
    while (peek().t !== 'eof') {
      body.push(parseStmt());
    }
    return { k: 'Program', body };
  }

  // =========================================================================
  // 3. SANDBOXED SCOPE & ALLOWLISTED METHOD DISPATCH
  // =========================================================================

  class Env {
    constructor(parent) {
      this.parent = parent || null;
      this.vars = makeNullObj();
      this.consts = makeNullObj();
    }
    define(name, val, isConst) {
      const k = assertSafeKey(name);
      this.vars[k] = val;
      if (isConst) this.consts[k] = true;
    }
    get(name) {
      const k = assertSafeKey(name);
      let cur = this;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, k)) return cur.vars[k];
        cur = cur.parent;
      }
      return undefined;
    }
    set(name, val) {
      const k = assertSafeKey(name);
      let cur = this;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, k)) {
          if (cur.consts[k]) throw new ASTScriptError(`Type: cannot reassign const "${k}"`, 'TYPE');
          cur.vars[k] = val;
          return val;
        }
        cur = cur.parent;
      }
      // Strict-mode semantics: disallow implicit global creation
      throw new ASTScriptError(`Reference: undeclared variable "${k}"`, 'REFERENCE');
    }
  }

  const BREAK_SIG = Object.freeze({ sig: 'break' });
  const CONT_SIG = Object.freeze({ sig: 'continue' });

  function isCallableToken(v) {
    return v && typeof v === 'object' && (v.__astFn === true || v.__astNative === true || v.__astMethod === true);
  }

  function makeNative(fn) {
    return { __astNative: true, fn };
  }

  function makeBoundMethod(target, methodName, kind) {
    return { __astMethod: true, target, methodName, kind };
  }

  const ARRAY_METHODS = new Set([
    'push', 'pop', 'shift', 'unshift', 'slice', 'splice', 'indexOf', 'lastIndexOf',
    'includes', 'join', 'concat', 'reverse', 'fill', 'sort',
    'map', 'filter', 'forEach', 'find', 'findIndex', 'some', 'every', 'reduce'
  ]);

  const STRING_METHODS = new Set([
    'slice', 'substring', 'substr', 'indexOf', 'lastIndexOf', 'includes',
    'startsWith', 'endsWith', 'toLowerCase', 'toUpperCase', 'trim', 'trimStart', 'trimEnd',
    'split', 'replace', 'replaceAll', 'charAt', 'charCodeAt', 'padStart', 'padEnd', 'repeat'
  ]);

  const NUMBER_METHODS = new Set(['toFixed', 'toString']);

  function getProp(obj, rawKey) {
    if (obj === null || obj === undefined) {
      throw new ASTScriptError(`Type: cannot read property "${String(rawKey)}" of ${String(obj)}`, 'TYPE');
    }
    const key = assertSafeKey(rawKey);

    if (isCallableToken(obj)) {
      throw new ASTScriptError('Security: property access on functions is disabled', 'SECURITY');
    }

    if (Array.isArray(obj)) {
      if (key === 'length') return obj.length;
      if (ARRAY_METHODS.has(key)) return makeBoundMethod(obj, key, 'array');
      const idx = Number(key);
      if (Number.isInteger(idx) && idx >= 0 && idx < obj.length) return obj[idx];
      return undefined;
    }

    if (typeof obj === 'string') {
      if (key === 'length') return obj.length;
      if (STRING_METHODS.has(key)) return makeBoundMethod(obj, key, 'string');
      const idx = Number(key);
      if (Number.isInteger(idx) && idx >= 0 && idx < obj.length) return obj[idx];
      return undefined;
    }

    if (typeof obj === 'number') {
      if (NUMBER_METHODS.has(key)) return makeBoundMethod(obj, key, 'number');
      return undefined;
    }

    if (typeof obj === 'object' && Object.getPrototypeOf(obj) === null) {
      return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
    }

    return undefined;
  }

  function setProp(obj, rawKey, val) {
    if (obj === null || obj === undefined || typeof obj !== 'object' || isCallableToken(obj)) {
      throw new ASTScriptError('Type: cannot set property on non-object', 'TYPE');
    }
    const key = assertSafeKey(rawKey);
    if (Array.isArray(obj)) {
      const idx = Number(key);
      if (!Number.isInteger(idx) || idx < 0) {
        throw new ASTScriptError(`Type: invalid array index "${key}"`, 'TYPE');
      }
      if (idx >= MAX_ARRAY_LEN) {
        throw new ASTScriptError(`Budget: array index ${idx} exceeds limit ${MAX_ARRAY_LEN}`, 'BUDGET');
      }
      obj[idx] = val;
      return val;
    }
    if (Object.getPrototypeOf(obj) !== null) {
      throw new ASTScriptError('Security: cannot mutate host object', 'SECURITY');
    }
    if (!Object.prototype.hasOwnProperty.call(obj, key) && Object.keys(obj).length >= MAX_OBJ_KEYS) {
      throw new ASTScriptError(`Budget: object exceeds ${MAX_OBJ_KEYS} keys`, 'BUDGET');
    }
    obj[key] = val;
    return val;
  }

  function invokeBoundMethod(m, args, ctx) {
    const t = m.target;
    const name = m.methodName;

    if (m.kind === 'array') {
      switch (name) {
        case 'push':
          if (t.length + args.length > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: array push limit exceeded', 'BUDGET');
          return t.push(...args);
        case 'pop': return t.pop();
        case 'shift': return t.shift();
        case 'unshift':
          if (t.length + args.length > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: array unshift limit exceeded', 'BUDGET');
          return t.unshift(...args);
        case 'slice': return assertArrayCap(t.slice(args[0], args[1]));
        case 'splice': {
          const added = Math.max(0, args.length - 2);
          if (t.length + added > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: array splice limit exceeded', 'BUDGET');
          return t.splice(...args);
        }
        case 'indexOf': return t.indexOf(args[0], args[1]);
        case 'lastIndexOf': return t.lastIndexOf(args[0], args[1]);
        case 'includes': return t.includes(args[0], args[1]);
        case 'join': return assertStringCap(t.join(args[0] === undefined ? ',' : String(args[0])));
        case 'concat': {
          const out = t.slice();
          for (let i = 0; i < args.length; i++) {
            if (Array.isArray(args[i])) {
              if (out.length + args[i].length > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: concat limit exceeded', 'BUDGET');
              for (let j = 0; j < args[i].length; j++) out.push(args[i][j]);
            } else {
              if (out.length + 1 > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: concat limit exceeded', 'BUDGET');
              out.push(args[i]);
            }
          }
          return out;
        }
        case 'reverse': return t.reverse();
        case 'fill': return t.fill(args[0], args[1], args[2]);
        case 'sort': {
          const cmp = args[0];
          if (cmp && isCallableToken(cmp)) {
            return t.sort((a, b) => Number(callValue(cmp, [a, b], ctx)) || 0);
          }
          return t.sort();
        }
        case 'map': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: map callback must be a function', 'TYPE');
          const out = new Array(t.length);
          for (let i = 0; i < t.length; i++) out[i] = callValue(fn, [t[i], i, t], ctx);
          return out;
        }
        case 'filter': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: filter callback must be a function', 'TYPE');
          const out = [];
          for (let i = 0; i < t.length; i++) {
            if (callValue(fn, [t[i], i, t], ctx)) out.push(t[i]);
          }
          return out;
        }
        case 'forEach': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: forEach callback must be a function', 'TYPE');
          for (let i = 0; i < t.length; i++) callValue(fn, [t[i], i, t], ctx);
          return undefined;
        }
        case 'find': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: find callback must be a function', 'TYPE');
          for (let i = 0; i < t.length; i++) {
            if (callValue(fn, [t[i], i, t], ctx)) return t[i];
          }
          return undefined;
        }
        case 'findIndex': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: findIndex callback must be a function', 'TYPE');
          for (let i = 0; i < t.length; i++) {
            if (callValue(fn, [t[i], i, t], ctx)) return i;
          }
          return -1;
        }
        case 'some': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: some callback must be a function', 'TYPE');
          for (let i = 0; i < t.length; i++) {
            if (callValue(fn, [t[i], i, t], ctx)) return true;
          }
          return false;
        }
        case 'every': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: every callback must be a function', 'TYPE');
          for (let i = 0; i < t.length; i++) {
            if (!callValue(fn, [t[i], i, t], ctx)) return false;
          }
          return true;
        }
        case 'reduce': {
          const fn = args[0];
          if (!isCallableToken(fn)) throw new ASTScriptError('Type: reduce callback must be a function', 'TYPE');
          let acc = args.length >= 2 ? args[1] : t[0];
          let start = args.length >= 2 ? 0 : 1;
          for (let i = start; i < t.length; i++) acc = callValue(fn, [acc, t[i], i, t], ctx);
          return acc;
        }
        default: return undefined;
      }
    }

    if (m.kind === 'string') {
      switch (name) {
        case 'slice': return t.slice(args[0], args[1]);
        case 'substring': return t.substring(args[0], args[1]);
        case 'substr': return t.substr(args[0], args[1]);
        case 'indexOf': return t.indexOf(String(args[0]), args[1]);
        case 'lastIndexOf': return t.lastIndexOf(String(args[0]), args[1]);
        case 'includes': return t.includes(String(args[0]), args[1]);
        case 'startsWith': return t.startsWith(String(args[0]), args[1]);
        case 'endsWith': return t.endsWith(String(args[0]), args[1]);
        case 'toLowerCase': return t.toLowerCase();
        case 'toUpperCase': return t.toUpperCase();
        case 'trim': return t.trim();
        case 'trimStart': return t.trimStart();
        case 'trimEnd': return t.trimEnd();
        case 'split': return assertArrayCap(t.split(args[0] === undefined ? '' : String(args[0]), args[1] !== undefined ? Math.min(Number(args[1]) || 0, MAX_ARRAY_LEN) : MAX_ARRAY_LEN));
        case 'replace': return assertStringCap(t.replace(String(args[0]), String(args[1] ?? '')));
        case 'replaceAll': return assertStringCap(t.split(String(args[0])).join(String(args[1] ?? '')));
        case 'charAt': return t.charAt(Number(args[0]) || 0);
        case 'charCodeAt': return t.charCodeAt(Number(args[0]) || 0);
        case 'padStart': return assertStringCap(t.padStart(Math.min(Number(args[0]) || 0, MAX_STRING_LEN), args[1] !== undefined ? String(args[1]) : ' '));
        case 'padEnd': return assertStringCap(t.padEnd(Math.min(Number(args[0]) || 0, MAX_STRING_LEN), args[1] !== undefined ? String(args[1]) : ' '));
        case 'repeat': {
          const n = Math.max(0, Math.floor(Number(args[0]) || 0));
          if (t.length * n > MAX_STRING_LEN) throw new ASTScriptError('Budget: string repeat limit exceeded', 'BUDGET');
          return t.repeat(n);
        }
        default: return undefined;
      }
    }

    if (m.kind === 'number') {
      if (name === 'toFixed') return t.toFixed(Math.max(0, Math.min(12, Number(args[0]) || 0)));
      if (name === 'toString') return t.toString(args[0] ? Math.max(2, Math.min(36, Number(args[0]))) : 10);
    }

    return undefined;
  }

  // =========================================================================
  // 4. BOUNDED TREE-WALKING EVALUATOR
  // =========================================================================

  function tickStep(ctx) {
    if (++ctx.steps > ctx.maxSteps) {
      throw new ASTScriptError(`Budget: script exceeded ${ctx.maxSteps} execution steps`, 'BUDGET');
    }
  }

  function callValue(callee, args, ctx) {
    tickStep(ctx);
    if (!isCallableToken(callee)) {
      throw new ASTScriptError('Type: attempted to call a non-function value', 'TYPE');
    }
    if (callee.__astNative) {
      return callee.fn(args, ctx);
    }
    if (callee.__astMethod) {
      return invokeBoundMethod(callee, args, ctx);
    }
    if (ctx.depth >= MAX_CALL_DEPTH) {
      throw new ASTScriptError(`Budget: max call depth (${MAX_CALL_DEPTH}) exceeded`, 'BUDGET');
    }
    const fnEnv = new Env(callee.closure);
    if (callee.name) fnEnv.define(callee.name, callee, true);
    for (let i = 0; i < callee.params.length; i++) {
      const p = callee.params[i];
      let val = i < args.length ? args[i] : undefined;
      if (val === undefined && p.def) val = evalExpr(p.def, fnEnv, ctx);
      fnEnv.define(p.name, val, false);
    }
    ctx.depth++;
    try {
      const res = evalStmt(callee.body, fnEnv, ctx);
      if (res && res.sig === 'return') return res.v;
      return undefined;
    } finally {
      ctx.depth--;
    }
  }

  function hoistFunctions(stmts, env) {
    for (let i = 0; i < stmts.length; i++) {
      const s = stmts[i];
      if (s && s.k === 'FuncDecl') {
        const fnVal = { __astFn: true, name: s.name, params: s.params, body: s.body, closure: env };
        env.define(s.name, fnVal, false);
      }
    }
  }

  function evalStmt(node, env, ctx) {
    if (!node) return null;
    tickStep(ctx);

    switch (node.k) {
      case 'Empty':
      case 'FuncDecl':
        return null;

      case 'Block': {
        const blockEnv = new Env(env);
        hoistFunctions(node.body, blockEnv);
        for (let i = 0; i < node.body.length; i++) {
          const r = evalStmt(node.body[i], blockEnv, ctx);
          if (r) return r;
        }
        return null;
      }

      case 'VarDecl': {
        for (let i = 0; i < node.decls.length; i++) {
          const d = node.decls[i];
          const v = d.init ? evalExpr(d.init, env, ctx) : undefined;
          env.define(d.name, v, node.kind === 'const');
        }
        return null;
      }

      case 'ExprStmt':
        evalExpr(node.expr, env, ctx);
        return null;

      case 'Return':
        return { sig: 'return', v: node.arg ? evalExpr(node.arg, env, ctx) : undefined };

      case 'Break':
        return BREAK_SIG;

      case 'Continue':
        return CONT_SIG;

      case 'If': {
        if (evalExpr(node.test, env, ctx)) {
          return evalStmt(node.cons, env, ctx);
        }
        return node.alt ? evalStmt(node.alt, env, ctx) : null;
      }

      case 'While': {
        while (evalExpr(node.test, env, ctx)) {
          tickStep(ctx);
          const r = evalStmt(node.body, env, ctx);
          if (r) {
            if (r.sig === 'break') break;
            if (r.sig === 'continue') continue;
            return r;
          }
        }
        return null;
      }

      case 'DoWhile': {
        do {
          tickStep(ctx);
          const r = evalStmt(node.body, env, ctx);
          if (r) {
            if (r.sig === 'break') break;
            if (r.sig === 'continue') continue;
            return r;
          }
        } while (evalExpr(node.test, env, ctx));
        return null;
      }

      case 'For': {
        const loopEnv = new Env(env);
        if (node.init) {
          if (node.init.k === 'VarDecl') evalStmt(node.init, loopEnv, ctx);
          else evalExpr(node.init, loopEnv, ctx);
        }
        while (!node.test || evalExpr(node.test, loopEnv, ctx)) {
          tickStep(ctx);
          const r = evalStmt(node.body, loopEnv, ctx);
          if (r) {
            if (r.sig === 'break') break;
            if (r.sig === 'return') return r;
          }
          if (node.upd) evalExpr(node.upd, loopEnv, ctx);
        }
        return null;
      }

      case 'ForOf': {
        const seq = evalExpr(node.iter, env, ctx);
        if (!Array.isArray(seq) && typeof seq !== 'string') return null;
        for (let i = 0; i < seq.length; i++) {
          tickStep(ctx);
          const iterEnv = new Env(env);
          iterEnv.define(node.name, seq[i], node.kind === 'const');
          const r = evalStmt(node.body, iterEnv, ctx);
          if (r) {
            if (r.sig === 'break') break;
            if (r.sig === 'return') return r;
          }
        }
        return null;
      }

      case 'ForIn': {
        const target = evalExpr(node.iter, env, ctx);
        if (!target || typeof target !== 'object' || isCallableToken(target)) return null;
        const keys = Array.isArray(target)
          ? target.map((_, idx) => String(idx))
          : (Object.getPrototypeOf(target) === null ? Object.keys(target) : []);
        for (let i = 0; i < keys.length; i++) {
          tickStep(ctx);
          const iterEnv = new Env(env);
          iterEnv.define(node.name, keys[i], node.kind === 'const');
          const r = evalStmt(node.body, iterEnv, ctx);
          if (r) {
            if (r.sig === 'break') break;
            if (r.sig === 'return') return r;
          }
        }
        return null;
      }

      case 'Switch': {
        const disc = evalExpr(node.disc, env, ctx);
        let matched = false;
        let defIdx = -1;
        for (let i = 0; i < node.cases.length; i++) {
          const c = node.cases[i];
          if (c.test === null) { defIdx = i; continue; }
          if (!matched && evalExpr(c.test, env, ctx) === disc) matched = true;
          if (matched) {
            for (let j = 0; j < c.stmts.length; j++) {
              const r = evalStmt(c.stmts[j], env, ctx);
              if (r) {
                if (r.sig === 'break') return null;
                return r;
              }
            }
          }
        }
        if (!matched && defIdx !== -1) {
          for (let i = defIdx; i < node.cases.length; i++) {
            const stmts = node.cases[i].stmts;
            for (let j = 0; j < stmts.length; j++) {
              const r = evalStmt(stmts[j], env, ctx);
              if (r) {
                if (r.sig === 'break') return null;
                return r;
              }
            }
          }
        }
        return null;
      }

      case 'Try': {
        try {
          return evalStmt(node.block, env, ctx);
        } catch (err) {
          // NEVER allow scripts to catch SECURITY or BUDGET aborts
          if (err && err.fatal) throw err;
          if (node.handler) {
            const catchEnv = new Env(env);
            if (node.param) catchEnv.define(node.param, err ? String(err.message || err) : 'Error', false);
            return evalStmt(node.handler, catchEnv, ctx);
          }
          return null;
        }
      }

      default:
        return null;
    }
  }

  function applyAssignOp(op, cur, rhs) {
    if (op === '=') return rhs;
    if (op === '+=') {
      const res = cur + rhs;
      return typeof res === 'string' ? assertStringCap(res) : res;
    }
    if (op === '-=') return cur - rhs;
    if (op === '*=') return cur * rhs;
    if (op === '/=') return cur / rhs;
    if (op === '%=') return cur % rhs;
    return rhs;
  }

  function evalExpr(node, env, ctx) {
    tickStep(ctx);
    switch (node.k) {
      case 'Lit': return node.v;
      case 'Id': return env.get(node.name);
      case 'Tpl': {
        let out = '';
        for (let i = 0; i < node.parts.length; i++) {
          const v = evalExpr(node.parts[i], env, ctx);
          out += v === undefined ? 'undefined' : (v === null ? 'null' : String(v));
          assertStringCap(out);
        }
        return out;
      }
      case 'Arr': {
        if (node.items.length > MAX_ARRAY_LEN) throw new ASTScriptError('Budget: array literal limit exceeded', 'BUDGET');
        const arr = new Array(node.items.length);
        for (let i = 0; i < node.items.length; i++) arr[i] = evalExpr(node.items[i], env, ctx);
        return arr;
      }
      case 'Obj': {
        if (node.props.length > MAX_OBJ_KEYS) throw new ASTScriptError('Budget: object literal limit exceeded', 'BUDGET');
        const obj = makeNullObj();
        for (let i = 0; i < node.props.length; i++) {
          obj[node.props[i].key] = evalExpr(node.props[i].val, env, ctx);
        }
        return obj;
      }
      case 'FuncExpr':
        return { __astFn: true, name: node.name || null, params: node.params, body: node.body, closure: env };

      case 'Seq':
        evalExpr(node.left, env, ctx);
        return evalExpr(node.right, env, ctx);

      case 'Unary': {
        if (node.op === 'typeof') {
          if (node.arg.k === 'Id') {
            const v = env.get(node.arg.name);
            return isCallableToken(v) ? 'function' : typeof v;
          }
          const v = evalExpr(node.arg, env, ctx);
          return isCallableToken(v) ? 'function' : typeof v;
        }
        const a = evalExpr(node.arg, env, ctx);
        if (node.op === '!') return !a;
        if (node.op === '-') return -a;
        if (node.op === '+') return +a;
        if (node.op === '~') return ~a;
        if (node.op === 'void') return undefined;
        return a;
      }

      case 'Update': {
        const delta = node.op === '++' ? 1 : -1;
        if (node.arg.k === 'Id') {
          const oldVal = Number(env.get(node.arg.name));
          const newVal = oldVal + delta;
          env.set(node.arg.name, newVal);
          return node.prefix ? newVal : oldVal;
        }
        if (node.arg.k === 'Member') {
          const obj = evalExpr(node.arg.obj, env, ctx);
          const key = node.arg.computed ? evalExpr(node.arg.prop, env, ctx) : node.arg.prop;
          const oldVal = Number(getProp(obj, key));
          const newVal = oldVal + delta;
          setProp(obj, key, newVal);
          return node.prefix ? newVal : oldVal;
        }
        throw new ASTScriptError('Syntax: invalid update target', 'SYNTAX');
      }

      case 'Assign': {
        if (node.left.k === 'Id') {
          const rhs = evalExpr(node.right, env, ctx);
          const next = node.op === '=' ? rhs : applyAssignOp(node.op, env.get(node.left.name), rhs);
          return env.set(node.left.name, next);
        }
        if (node.left.k === 'Member') {
          const obj = evalExpr(node.left.obj, env, ctx);
          const key = node.left.computed ? evalExpr(node.left.prop, env, ctx) : node.left.prop;
          const rhs = evalExpr(node.right, env, ctx);
          const next = node.op === '=' ? rhs : applyAssignOp(node.op, getProp(obj, key), rhs);
          return setProp(obj, key, next);
        }
        throw new ASTScriptError('Syntax: invalid assignment target', 'SYNTAX');
      }

      case 'Cond':
        return evalExpr(node.test, env, ctx)
          ? evalExpr(node.cons, env, ctx)
          : evalExpr(node.alt, env, ctx);

      case 'Logic': {
        const l = evalExpr(node.left, env, ctx);
        if (node.op === '&&') return l ? evalExpr(node.right, env, ctx) : l;
        if (node.op === '||') return l ? l : evalExpr(node.right, env, ctx);
        if (node.op === '??') return (l !== null && l !== undefined) ? l : evalExpr(node.right, env, ctx);
        return l;
      }

      case 'Bin': {
        const l = evalExpr(node.left, env, ctx);
        const r = evalExpr(node.right, env, ctx);
        switch (node.op) {
          case '+': {
            const res = l + r;
            return typeof res === 'string' ? assertStringCap(res) : res;
          }
          case '-': return l - r;
          case '*': return l * r;
          case '/': return l / r;
          case '%': return l % r;
          case '**': return Math.pow(l, r);
          case '==': return l == r; // eslint-disable-line eqeqeq
          case '!=': return l != r; // eslint-disable-line eqeqeq
          case '===': return l === r;
          case '!==': return l !== r;
          case '<': return l < r;
          case '<=': return l <= r;
          case '>': return l > r;
          case '>=': return l >= r;
          case '&': return l & r;
          case '|': return l | r;
          case '^': return l ^ r;
          case '<<': return l << r;
          case '>>': return l >> r;
          case '>>>': return l >>> r;
          default: return undefined;
        }
      }

      case 'Member': {
        const obj = evalExpr(node.obj, env, ctx);
        const key = node.computed ? evalExpr(node.prop, env, ctx) : node.prop;
        return getProp(obj, key);
      }

      case 'Call': {
        const callee = evalExpr(node.callee, env, ctx);
        const args = new Array(node.args.length);
        for (let i = 0; i < node.args.length; i++) args[i] = evalExpr(node.args[i], env, ctx);
        return callValue(callee, args, ctx);
      }

      default:
        return undefined;
    }
  }

  // =========================================================================
  // 5. CAPABILITY-SANDBOXED BUILTINS & ENGINE RUNTIME
  // =========================================================================

  function createSafeMathObj() {
    const m = makeNullObj();
    m.PI = Math.PI;
    m.E = Math.E;
    m.SQRT2 = Math.SQRT2;
    m.LN2 = Math.LN2;
    const fns = [
      'abs', 'acos', 'asin', 'atan', 'atan2', 'ceil', 'clz32', 'cos', 'exp',
      'floor', 'hypot', 'imul', 'log', 'log10', 'log2', 'max', 'min', 'pow',
      'random', 'round', 'sign', 'sin', 'sqrt', 'tan', 'trunc'
    ];
    for (let i = 0; i < fns.length; i++) {
      const fn = Math[fns[i]];
      m[fns[i]] = makeNative((args) => fn.apply(Math, args));
    }
    return m;
  }

  function createSafeObjectHelper() {
    const o = makeNullObj();
    o.keys = makeNative((args) => {
      const target = args[0];
      if (!target || typeof target !== 'object' || isCallableToken(target)) return [];
      return Object.getPrototypeOf(target) === null ? Object.keys(target) : (Array.isArray(target) ? target.map((_, i) => String(i)) : []);
    });
    o.values = makeNative((args) => {
      const target = args[0];
      if (!target || typeof target !== 'object' || isCallableToken(target)) return [];
      return Object.getPrototypeOf(target) === null ? Object.values(target) : (Array.isArray(target) ? target.slice() : []);
    });
    o.entries = makeNative((args) => {
      const target = args[0];
      if (!target || typeof target !== 'object' || isCallableToken(target)) return [];
      return Object.getPrototypeOf(target) === null ? Object.entries(target) : [];
    });
    o.assign = makeNative((args) => {
      const dst = args[0];
      if (!dst || typeof dst !== 'object' || Object.getPrototypeOf(dst) !== null) {
        throw new ASTScriptError('Security: Object.assign target must be a script object', 'SECURITY');
      }
      for (let i = 1; i < args.length; i++) {
        const src = args[i];
        if (!src || typeof src !== 'object' || Object.getPrototypeOf(src) !== null) continue;
        const keys = Object.keys(src);
        for (let j = 0; j < keys.length; j++) {
          setProp(dst, keys[j], src[keys[j]]);
        }
      }
      return dst;
    });
    return o;
  }

  function createSafeArrayHelper() {
    const a = makeNullObj();
    a.isArray = makeNative((args) => Array.isArray(args[0]));
    a.from = makeNative((args) => {
      const src = args[0];
      if (Array.isArray(src)) return src.slice();
      if (typeof src === 'string') return assertArrayCap(src.split(''));
      if (src && typeof src === 'object' && Object.getPrototypeOf(src) === null && typeof src.length === 'number') {
        const n = Math.max(0, Math.min(Math.floor(src.length), MAX_ARRAY_LEN));
        const out = new Array(n);
        for (let i = 0; i < n; i++) out[i] = undefined;
        return out;
      }
      return [];
    });
    return a;
  }

  function createSafeJsonHelper() {
    const j = makeNullObj();
    j.stringify = makeNative((args) => {
      const safe = sanitizePlainValue(args[0], 0);
      return assertStringCap(JSON.stringify(safe));
    });
    j.parse = makeNative((args) => {
      const raw = assertStringCap(String(args[0] ?? ''));
      return sanitizePlainValue(JSON.parse(raw), 0);
    });
    return j;
  }

  class ASTScriptVM {
    constructor(engine) {
      this.engine = engine || null;
      this.programs = [];
      this.env = null;
      this.maxSteps = DEFAULT_MAX_STEPS;
      this._undoStack = [];
      this._redoStack = [];
      this.stats = {
        scriptCount: 0,
        calls: 0,
        ticks: 0,
        lastSteps: 0,
        maxObservedSteps: 0,
        errors: 0,
        lastError: null
      };
      this._dirty = false;
    }

    _buildGlobalEnv() {
      const env = new Env(null);
      const engine = this.engine;
      const self = this;

      env.define('Math', createSafeMathObj(), true);
      env.define('Object', createSafeObjectHelper(), true);
      env.define('Array', createSafeArrayHelper(), true);
      env.define('JSON', createSafeJsonHelper(), true);

      env.define('Number', makeNative((args) => Number(args[0])), true);
      env.define('String', makeNative((args) => assertStringCap(args.length ? String(args[0]) : '')), true);
      env.define('Boolean', makeNative((args) => Boolean(args[0])), true);
      env.define('parseInt', makeNative((args) => parseInt(String(args[0]), args[1] !== undefined ? Number(args[1]) : 10)), true);
      env.define('parseFloat', makeNative((args) => parseFloat(String(args[0]))), true);
      env.define('isNaN', makeNative((args) => Number.isNaN(Number(args[0]))), true);
      env.define('isFinite', makeNative((args) => Number.isFinite(Number(args[0]))), true);
      env.define('Infinity', Infinity, true);
      env.define('NaN', NaN, true);

      env.define('clamp', makeNative((args) => {
        const x = Number(args[0]) || 0;
        const lo = Number(args[1]);
        const hi = Number(args[2]);
        return Math.max(lo, Math.min(hi, x));
      }), true);

      env.define('lerp', makeNative((args) => {
        const a = Number(args[0]) || 0;
        const b = Number(args[1]) || 0;
        const t = Number(args[2]) || 0;
        return a + (b - a) * t;
      }), true);

      env.define('randInt', makeNative((args) => {
        const lo = Math.ceil(Number(args[0]) || 0);
        const hi = Math.floor(Number(args[1]) || 0);
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      }), true);

      const getMathKit = () => (global.ASTMathPrimitives && global.ASTMathPrimitives.fn) || null;
      env.define('ease', makeNative((args) => {
        const kit = getMathKit();
        const t = Math.max(0, Math.min(1, Number(args[1]) || 0));
        return kit ? kit.ease(String(args[0] || 'linear'), t, args[2]) : t;
      }), true);
      env.define('pingPong', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.pingPong(args[0], args[1] !== undefined ? args[1] : 1);
        const L = Number(args[1] !== undefined ? args[1] : 1) || 1;
        let m = (Number(args[0]) || 0) % (L * 2);
        if (m < 0) m += L * 2;
        return L - Math.abs(m - L);
      }), true);
      env.define('wrap', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.wrap(args[0], args[1], args[2]);
        const lo = Number(args[1]) || 0;
        const span = (Number(args[2]) || 1) - lo;
        if (!span) return lo;
        let r = ((Number(args[0]) || 0) - lo) % span;
        return lo + (r < 0 ? r + span : r);
      }), true);
      env.define('damp', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.damp(args[0], args[1], args[2], args[3]);
        const c = Number(args[0]) || 0;
        const tgt = Number(args[1]) || 0;
        const f = 1 - Math.exp(-Math.max(0, Number(args[2]) || 0) * Math.max(0, Number(args[3]) || 0));
        return c + (tgt - c) * f;
      }), true);
      env.define('moveTowards', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.moveTowards(args[0], args[1], args[2]);
        const c = Number(args[0]) || 0;
        const tgt = Number(args[1]) || 0;
        const md = Math.max(0, Number(args[2]) || 0);
        const d = tgt - c;
        return Math.abs(d) <= md ? tgt : c + (d > 0 ? md : -md);
      }), true);
      env.define('angleLerp', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.angleLerp(args[0], args[1], args[2]);
        let diff = (((Number(args[1]) || 0) - (Number(args[0]) || 0) + 180) % 360);
        if (diff < 0) diff += 360;
        return (Number(args[0]) || 0) + (diff - 180) * Math.max(0, Math.min(1, Number(args[2]) || 0));
      }), true);
      env.define('hitCircle', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.hitCircle(args[0], args[1], args[2], args[3], args[4], args[5]);
        const dx = (Number(args[3]) || 0) - (Number(args[0]) || 0);
        const dy = (Number(args[4]) || 0) - (Number(args[1]) || 0);
        const rr = Math.max(0, Number(args[2]) || 0) + Math.max(0, Number(args[5]) || 0);
        return dx * dx + dy * dy <= rr * rr ? 1 : 0;
      }), true);
      env.define('hitRect', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.hitRect(args[0], args[1], args[2], args[3], args[4], args[5], args[6], args[7]);
        const ax = Number(args[0]) || 0, ay = Number(args[1]) || 0, aw = Number(args[2]) || 0, ah = Number(args[3]) || 0;
        const bx = Number(args[4]) || 0, by = Number(args[5]) || 0, bw = Number(args[6]) || 0, bh = Number(args[7]) || 0;
        return (ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by) ? 1 : 0;
      }), true);
      env.define('inRect', makeNative((args) => {
        const kit = getMathKit();
        if (kit) return kit.inRect(args[0], args[1], args[2], args[3], args[4], args[5]);
        const px = Number(args[0]) || 0, py = Number(args[1]) || 0;
        const rx = Number(args[2]) || 0, ry = Number(args[3]) || 0;
        return (px >= rx && px <= rx + (Number(args[4]) || 0) && py >= ry && py <= ry + (Number(args[5]) || 0)) ? 1 : 0;
      }), true);
      env.define('resetMotions', makeNative((args) => {
        if (!engine || !engine.mathMotion || typeof engine.mathMotion.reset !== 'function') return false;
        const ok = engine.mathMotion.reset(args[0]);
        self._dirty = true;
        return ok;
      }), true);
      env.define('setMotionActive', makeNative((args) => {
        if (!engine || !engine.mathMotion || typeof engine.mathMotion.setActive !== 'function') return false;
        const ok = engine.mathMotion.setActive(String(args[0] || ''), Boolean(args[1]));
        self._dirty = true;
        return ok;
      }), true);

      // Allowlisted Cartridge Capability API
      env.define('getVar', makeNative((args) => {
        const key = assertSafeKey(args[0]);
        if (!engine || !engine.vars) return undefined;
        return Object.prototype.hasOwnProperty.call(engine.vars, key) ? engine.vars[key] : undefined;
      }), true);

      env.define('setVar', makeNative((args) => {
        const key = assertSafeKey(args[0]);
        const val = args[1];
        if (!engine || !engine.vars) return false;
        if (engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return false;
        }
        const tv = typeof val;
        if (tv !== 'number' && tv !== 'string' && tv !== 'boolean') return false;
        const safeVal = tv === 'string' ? assertStringCap(val) : (tv === 'number' && !Number.isFinite(val) ? 0 : val);
        if (typeof engine.setVar === 'function') {
          engine.setVar(key, safeVal);
        } else {
          engine.vars[key] = safeVal;
        }
        self._dirty = true;
        return true;
      }), true);

      env.define('stepVar', makeNative((args) => {
        const key = assertSafeKey(args[0]);
        const delta = Number(args[1]);
        if (!engine || !engine.vars || !Number.isFinite(delta)) return 0;
        if (engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return Number(engine.vars[key]) || 0;
        }
        const next = (Number(engine.vars[key]) || 0) + delta;
        if (typeof engine.setVar === 'function') engine.setVar(key, next);
        else engine.vars[key] = next;
        self._dirty = true;
        return next;
      }), true);

      env.define('playTone', makeNative((args) => {
        const spec = args[0];
        if (!engine || spec === undefined || spec === null) return false;
        if (engine.gestures && typeof engine.gestures._playToneSpec === 'function') {
          engine.gestures._playToneSpec(String(spec));
          return true;
        }
        return false;
      }), true);

      env.define('speak', makeNative((args) => {
        const text = assertStringCap(String(args[0] ?? '')).trim();
        if (!engine || !text) return false;
        if (engine.gestures && typeof engine.gestures._speakGestureText === 'function') {
          engine.gestures._speakGestureText(text, {});
          return true;
        }
        return false;
      }), true);

      env.define('spawn', makeNative((args) => {
        const poolId = String(args[0] || '').trim();
        if (!poolId || !engine || !engine.arcade || typeof engine.arcade.spawn !== 'function') return false;
        const opts = args[1] && typeof args[1] === 'object' && Object.getPrototypeOf(args[1]) === null ? sanitizePlainValue(args[1], 0) : {};
        engine.arcade.spawn(poolId, opts);
        self._dirty = true;
        return true;
      }), true);

      env.define('despawn', makeNative((args) => {
        const poolId = String(args[0] || '').trim();
        if (!poolId || !engine || !engine.arcade || typeof engine.arcade.despawnAll !== 'function') return false;
        const ok = engine.arcade.despawnAll(poolId);
        self._dirty = true;
        return ok;
      }), true);

      env.define('setGrid', makeNative((args) => {
        const gridId = String(args[0] || '').trim();
        const col = Number(args[1]);
        const row = Number(args[2]);
        const val = Number(args[3]);
        if (!gridId || !Number.isFinite(col) || !Number.isFinite(row) || !engine || !engine.arcade || typeof engine.arcade.setCell !== 'function') return false;
        const ok = engine.arcade.setCell(gridId, col, row, Number.isFinite(val) ? val : 0);
        self._dirty = true;
        return ok;
      }), true);

      env.define('clipPlay', makeNative((args) => {
        const clipId = String(args[0] || '').trim();
        if (!clipId || !engine || !engine.arcade || typeof engine.arcade.controlClip !== 'function') return false;
        return engine.arcade.controlClip(clipId, 'play', 0);
      }), true);

      env.define('clipGoto', makeNative((args) => {
        const clipId = String(args[0] || '').trim();
        const frame = Number(args[1]) || 0;
        if (!clipId || !engine || !engine.arcade || typeof engine.arcade.controlClip !== 'function') return false;
        return engine.arcade.controlClip(clipId, 'goto', frame);
      }), true);

      // Capability-sandboxed State Snapshots & Undo/Redo (bounded 32-deep plain-data clones)
      const MAX_SNAPS = 32;
      env.define('saveSnapshot', makeNative((args) => {
        if (engine && engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return self._undoStack.length;
        }
        const snap = sanitizePlainValue(args.length > 0 ? args[0] : (engine && engine.vars ? engine.vars : null), 0);
        self._undoStack.push(snap);
        if (self._undoStack.length > MAX_SNAPS) self._undoStack.shift();
        self._redoStack.length = 0;
        return self._undoStack.length;
      }), true);

      env.define('undoSnapshot', makeNative((args) => {
        if (engine && engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return null;
        }
        if (self._undoStack.length === 0) return null;
        if (args.length > 0 && args[0] !== undefined) {
          self._redoStack.push(sanitizePlainValue(args[0], 0));
          if (self._redoStack.length > MAX_SNAPS) self._redoStack.shift();
        }
        return sanitizePlainValue(self._undoStack.pop(), 0);
      }), true);

      env.define('redoSnapshot', makeNative((args) => {
        if (engine && engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return null;
        }
        if (self._redoStack.length === 0) return null;
        if (args.length > 0 && args[0] !== undefined) {
          self._undoStack.push(sanitizePlainValue(args[0], 0));
          if (self._undoStack.length > MAX_SNAPS) self._undoStack.shift();
        }
        return sanitizePlainValue(self._redoStack.pop(), 0);
      }), true);

      env.define('clearSnapshots', makeNative(() => {
        self._undoStack.length = 0;
        self._redoStack.length = 0;
        return true;
      }), true);

      env.define('getUndoDepth', makeNative(() => self._undoStack.length), true);
      env.define('getRedoDepth', makeNative(() => self._redoStack.length), true);

      env.define('snapMotion', makeNative(() => {
        if (engine && typeof engine.snapMotionBriefly === 'function') {
          engine.snapMotionBriefly();
          return true;
        }
        return false;
      }), true);

      // Batch variable update (skips unchanged values and flushes engine bindings once)
      env.define('setVarsBatch', makeNative((args) => {
        const map = args[0];
        if (!map || typeof map !== 'object' || !engine || !engine.vars) return 0;
        if (engine.gestures && engine.gestures.gesturePolicy && engine.gestures.gesturePolicy.readOnly === true) {
          return 0;
        }
        const keys = Object.keys(map);
        if (keys.length > MAX_OBJ_KEYS) {
          throw new ASTScriptError(`Budget: batch exceeds ${MAX_OBJ_KEYS} keys`, 'BUDGET');
        }
        let changed = 0;
        for (let i = 0; i < keys.length; i++) {
          const key = assertSafeKey(keys[i]);
          const val = map[key];
          const tv = typeof val;
          if (tv !== 'number' && tv !== 'string' && tv !== 'boolean') continue;
          const safeVal = tv === 'string' ? assertStringCap(val) : (tv === 'number' && !Number.isFinite(val) ? 0 : val);
          if (engine.vars[key] === safeVal) continue;
          engine.vars[key] = safeVal;
          changed++;
        }
        if (changed > 0) self._dirty = true;
        return changed;
      }), true);

      // Generic 2D Grid, Raycast & Weighted Evaluation Math Offload (delegated to ASTMathsEngine)
      const resolveMaths = () => global.ASTMathsEngine || (typeof window !== 'undefined' ? window.ASTMathsEngine : null);

      env.define('gridFindFirst', makeNative((args) => {
        const grid = args[0];
        if (!Array.isArray(grid)) return -1;
        const m = resolveMaths();
        if (m && typeof m.gridFindFirst === 'function') return m.gridFindFirst(grid, args[1], args[2]);
        const start = Math.max(0, Number(args[2]) | 0);
        for (let i = start; i < grid.length; i++) { if (grid[i] === args[1]) return i; }
        return -1;
      }), true);

      env.define('gridCollectSide', makeNative((args) => {
        const grid = args[0];
        if (!Array.isArray(grid)) return [];
        const m = resolveMaths();
        if (m && typeof m.gridCollectSide === 'function') return assertArrayCap(m.gridCollectSide(grid, args[1]));
        const out = [];
        const s = Number(args[1]) | 0;
        for (let i = 0; i < grid.length; i++) {
          const v = grid[i];
          if ((s > 0 && v > 0) || (s < 0 && v < 0) || (s === 0 && v !== 0)) out.push(i);
        }
        return assertArrayCap(out);
      }), true);

      env.define('gridCountSigned', makeNative((args) => {
        const grid = args[0];
        const weights = args[1];
        const m = resolveMaths();
        if (m && typeof m.gridCountSigned === 'function') return m.gridCountSigned(grid, weights);
        const out = makeNullObj();
        let pc = 0, nc = 0, pw = 0, nw = 0;
        if (Array.isArray(grid)) {
          const hasW = Array.isArray(weights);
          for (let i = 0; i < grid.length; i++) {
            const v = grid[i];
            if (v > 0) { pc++; if (hasW) pw += Number(weights[v]) || 0; }
            else if (v < 0) { nc++; if (hasW) nw += Number(weights[-v]) || 0; }
          }
        }
        out.posCount = pc; out.negCount = nc; out.posWeight = pw; out.negWeight = nw; out.total = pc + nc;
        return out;
      }), true);

      env.define('gridEvalSigned', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridEvalSigned === 'function') {
          return m.gridEvalSigned(args[0], args[1], args[2], args[3], args[4]);
        }
        const grid = args[0];
        if (!Array.isArray(grid)) return 0;
        const cols = Math.max(1, Number(args[1]) | 0);
        const rows = Math.max(1, Number(args[2]) | 0);
        const weights = Array.isArray(args[3]) ? args[3] : null;
        const tables = Array.isArray(args[4]) ? args[4] : null;
        const len = Math.min(grid.length, cols * rows);
        let score = 0;
        for (let i = 0; i < len; i++) {
          const v = grid[i];
          if (!v) continue;
          const side = v > 0 ? 1 : -1;
          const absV = side > 0 ? v : -v;
          let s = weights ? (Number(weights[absV]) || 0) : absV;
          if (tables && tables[absV] && tables[absV].length >= len) {
            const idx = side > 0 ? i : ((rows - 1 - ((i / cols) | 0)) * cols + (i % cols));
            s += Number(tables[absV][idx]) || 0;
          }
          score += side * s;
        }
        return score;
      }), true);

      const fallbackRayHits = (grid, cols, rows, sq, dirs, sign, mask, maxDist) => {
        const limit = maxDist > 0 ? (Number(maxDist) | 0) : Math.max(cols, rows);
        if (!Array.isArray(grid) || !Array.isArray(dirs) || sq < 0 || sq >= cols * rows) return false;
        const sr = (sq / cols) | 0, sc = sq % cols;
        for (let d = 0; d < dirs.length; d++) {
          const dir = dirs[d];
          if (!dir || dir.length < 2) continue;
          const dr = Number(dir[0]) | 0, dc = Number(dir[1]) | 0;
          if (dr === 0 && dc === 0) continue;
          let nr = sr + dr, nc = sc + dc, step = 0;
          while (step < limit && nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const v = grid[nr * cols + nc];
            if (v !== 0) {
              const vs = v > 0 ? 1 : -1, av = vs > 0 ? v : -v;
              if ((sign === 0 || vs === sign) && (mask === 0 || (av < 31 && ((mask & (1 << av)) !== 0)))) return true;
              break;
            }
            nr += dr; nc += dc; step++;
          }
        }
        return false;
      };

      env.define('gridRayHits', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridRayHits === 'function') {
          return m.gridRayHits(args[0], args[1], args[2], args[3], args[4], args[5], args[6], args[7]);
        }
        return fallbackRayHits(
          args[0], Math.max(1, Number(args[1]) | 0), Math.max(1, Number(args[2]) | 0),
          Number(args[3]) | 0, args[4], Number(args[5]) | 0, Number(args[6]) | 0, args[7]
        );
      }), true);

      env.define('gridRayHitsMulti', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridRayHitsMulti === 'function') {
          return m.gridRayHitsMulti(args[0], args[1], args[2], args[3], args[4], args[5]);
        }
        const specs = args[5];
        if (!Array.isArray(specs)) return false;
        const cols = Math.max(1, Number(args[1]) | 0), rows = Math.max(1, Number(args[2]) | 0);
        const sq = Number(args[3]) | 0, sign = Number(args[4]) | 0;
        for (let i = 0; i < specs.length; i++) {
          const sp = specs[i];
          if (sp && sp.length >= 3 && fallbackRayHits(args[0], cols, rows, sq, sp[0], sign, Number(sp[1]) | 0, sp[2])) {
            return true;
          }
        }
        return false;
      }), true);

      env.define('gridSlideTargets', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridSlideTargets === 'function') {
          return assertArrayCap(m.gridSlideTargets(args[0], args[1], args[2], args[3], args[4], args[5], args[6]));
        }
        const out = [];
        const grid = args[0], cols = Math.max(1, Number(args[1]) | 0), rows = Math.max(1, Number(args[2]) | 0);
        const sq = Number(args[3]) | 0, dirs = args[4], side = Number(args[5]) > 0 ? 1 : (Number(args[5]) < 0 ? -1 : 0);
        const limit = args[6] > 0 ? (Number(args[6]) | 0) : Math.max(cols, rows);
        if (!Array.isArray(grid) || !Array.isArray(dirs) || sq < 0 || sq >= cols * rows) return out;
        const sr = (sq / cols) | 0, sc = sq % cols;
        for (let d = 0; d < dirs.length; d++) {
          const dir = dirs[d];
          if (!dir || dir.length < 2) continue;
          const dr = Number(dir[0]) | 0, dc = Number(dir[1]) | 0;
          if (dr === 0 && dc === 0) continue;
          let nr = sr + dr, nc = sc + dc, step = 0;
          while (step < limit && nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const toSq = nr * cols + nc, v = grid[toSq];
            if (v === 0) {
              const rec = makeNullObj(); rec.from = sq; rec.to = toSq; rec.cap = -1; out.push(rec);
            } else {
              const vs = v > 0 ? 1 : -1;
              if (side === 0 || vs === -side) {
                const rec = makeNullObj(); rec.from = sq; rec.to = toSq; rec.cap = toSq; out.push(rec);
              }
              break;
            }
            nr += dr; nc += dc; step++;
          }
        }
        return assertArrayCap(out);
      }), true);

      env.define('gridSortByScoreDesc', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridSortByScoreDesc === 'function') {
          return assertArrayCap(m.gridSortByScoreDesc(args[0], args[1]));
        }
        const items = args[0], scores = args[1];
        if (!Array.isArray(items) || items.length <= 1 || !Array.isArray(scores)) {
          return Array.isArray(items) ? items.slice() : [];
        }
        const idx = items.map((_, i) => i);
        idx.sort((a, b) => (Number(scores[b]) || 0) - (Number(scores[a]) || 0));
        return assertArrayCap(idx.map((i) => items[i]));
      }), true);

      env.define('gridCollectMoves', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridCollectMoves === 'function') {
          return assertArrayCap(m.gridCollectMoves(args[0], args[1], args[2], args[3], args[4], args[5]));
        }
        return [];
      }), true);

      env.define('gridFilterSafeMoves', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridFilterSafeMoves === 'function') {
          return assertArrayCap(m.gridFilterSafeMoves(args[0], args[1], args[2], args[3], args[4], args[5], args[6]));
        }
        return Array.isArray(args[3]) ? args[3].slice() : [];
      }), true);

      env.define('gridEvalMoves', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridEvalMoves === 'function') {
          return m.gridEvalMoves(args[0], args[1], args[2], args[3], args[4], args[5], args[6]);
        }
        const out = makeNullObj();
        out.scores = []; out.maxScore = 0; out.minScore = 0; out.bestIdx = -1; out.worstIdx = -1;
        return out;
      }), true);

      env.define('gridHashPosition', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridHashPosition === 'function') {
          return m.gridHashPosition(args[0], args[1], args[2]);
        }
        return 0;
      }), true);

      env.define('gridSearchBestMove', makeNative((args) => {
        const m = resolveMaths();
        if (m && typeof m.gridSearchBestMove === 'function') {
          return m.gridSearchBestMove(args[0]);
        }
        const out = makeNullObj();
        out.move = null; out.score = 0; out.depth = 0; out.nodes = 0; out.ttHits = 0; out.arenaBytes = 0;
        return out;
      }), true);

      return env;
    }

    _runWithBudget(fn, maxStepsOverride) {
      const ctx = {
        steps: 0,
        maxSteps: Math.max(100, Math.min(HARD_MAX_STEPS, Number(maxStepsOverride) || this.maxSteps || DEFAULT_MAX_STEPS)),
        depth: 0
      };
      try {
        const out = fn(ctx);
        this.stats.lastSteps = ctx.steps;
        if (ctx.steps > this.stats.maxObservedSteps) this.stats.maxObservedSteps = ctx.steps;
        return { ok: true, value: out, steps: ctx.steps };
      } catch (err) {
        this.stats.errors++;
        this.stats.lastError = err ? `${err.code || err.name}: ${err.message}` : 'Unknown script error';
        this.stats.lastSteps = ctx.steps;
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[ASTScriptVM]', this.stats.lastError);
        }
        return { ok: false, error: err, steps: ctx.steps };
      }
    }

    _bootEnv(runResetHook) {
      this.env = this._buildGlobalEnv();
      this._dirty = false;
      for (let i = 0; i < this.programs.length; i++) {
        const prog = this.programs[i];
        const res = this._runWithBudget((ctx) => {
          hoistFunctions(prog.ast.body, this.env);
          for (let j = 0; j < prog.ast.body.length; j++) {
            evalStmt(prog.ast.body[j], this.env, ctx);
          }
        }, prog.maxSteps);
        if (!res.ok) return res;
      }
      const hookName = runResetHook && this.hasFunction('onReset')
        ? 'onReset'
        : (this.hasFunction('onInit') ? 'onInit' : null);
      if (hookName) {
        this.call(hookName);
      } else if (this._dirty) {
        this._flushEngine();
      }
      return { ok: true };
    }

    _flushEngine() {
      this._dirty = false;
      const engine = this.engine;
      if (!engine) return;
      if (typeof engine.updateComputedVars === 'function') {
        engine.updateComputedVars(engine.progress || 0);
      }
      if (typeof engine.applyBindings === 'function') {
        engine.applyBindings(engine.progress || 0, 0, false);
      }
    }

    mount(scene) {
      this.programs = [];
      this.env = null;
      this.maxSteps = DEFAULT_MAX_STEPS;
      this.stats = {
        scriptCount: 0,
        calls: 0,
        ticks: 0,
        lastSteps: 0,
        maxObservedSteps: 0,
        errors: 0,
        lastError: null
      };

      const rawScripts = scene && Array.isArray(scene.scripts) ? scene.scripts : [];
      if (rawScripts.length === 0) return false;

      for (let i = 0; i < rawScripts.length; i++) {
        const entry = rawScripts[i];
        const code = typeof entry === 'string' ? entry : (entry && typeof entry.code === 'string' ? entry.code : '');
        if (!code.trim()) continue;
        const requestedMax = entry && typeof entry.maxSteps === 'number' ? entry.maxSteps : DEFAULT_MAX_STEPS;
        const clampedMax = Math.max(100, Math.min(HARD_MAX_STEPS, Math.floor(requestedMax)));
        try {
          const ast = parseProgram(code);
          this.programs.push({
            id: (entry && entry.id) || `script_${i + 1}`,
            ast,
            maxSteps: clampedMax
          });
          if (clampedMax > this.maxSteps) this.maxSteps = clampedMax;
        } catch (err) {
          this.stats.errors++;
          this.stats.lastError = err ? `${err.code || err.name}: ${err.message}` : 'Syntax error';
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[ASTScriptVM] Parse error:', this.stats.lastError);
          }
        }
      }

      this.stats.scriptCount = this.programs.length;
      if (this.programs.length === 0) return false;
      this._bootEnv(false);
      return true;
    }

    reset() {
      if (this.programs.length === 0) return false;
      this._undoStack.length = 0;
      this._redoStack.length = 0;
      this._bootEnv(true);
      return true;
    }

    hasFunction(name) {
      if (!this.env || !name) return false;
      try {
        const v = this.env.get(String(name));
        return isCallableToken(v);
      } catch (_) {
        return false;
      }
    }

    hasTick() {
      return this.hasFunction('onTick');
    }

    step(dtSec) {
      if (!this.env || !this.hasTick()) return false;
      this.stats.ticks++;
      this._dirty = false;
      const fn = this.env.get('onTick');
      const res = this._runWithBudget((ctx) => callValue(fn, [Number(dtSec) || 0], ctx));
      return res.ok && this._dirty;
    }

    call(fnName, arg, attr) {
      if (!this.env || !fnName) return { ok: false, error: new ASTScriptError('VM not mounted or missing fnName', 'RUNTIME') };
      let fn;
      try {
        fn = this.env.get(String(fnName));
      } catch (err) {
        this.stats.errors++;
        this.stats.lastError = err.message;
        return { ok: false, error: err };
      }
      if (!isCallableToken(fn)) {
        return { ok: false, error: new ASTScriptError(`Reference: function "${fnName}" is not defined`, 'REFERENCE') };
      }
      this.stats.calls++;
      this._dirty = false;
      const safeArg = sanitizePlainValue(arg, 0);
      const safeAttr = sanitizePlainValue(attr, 0);
      const res = this._runWithBudget((ctx) => callValue(fn, [safeArg, safeAttr], ctx));
      if (this._dirty) {
        this._flushEngine();
      }
      return res;
    }

    getStats() {
      return { ...this.stats };
    }
  }

  /**
   * Registers declarative `:action "call"` and `:action "script-call"` handlers on ASTDirectGestureSubsystem.
   */
  ASTScriptVM.registerWithGestures = function registerWithGestures(GestureClass) {
    const Target = GestureClass || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!Target || typeof Target.registerAction !== 'function') return false;
    const handler = function (g, scene, subsystem, matchedEl, attrVal) {
      const engine = this && this.engine ? this.engine : (subsystem && subsystem.engine);
      if (!engine || !engine.scriptVm) return false;
      const fnName = String(g.fn || g.func || g.method || '').trim();
      if (!fnName) return false;
      const primaryArg = g.arg !== undefined ? g.arg : attrVal;
      const res = engine.scriptVm.call(fnName, primaryArg, attrVal);
      return Boolean(res && res.ok);
    };
    Target.registerAction('call', handler);
    Target.registerAction('script-call', handler);
    return true;
  };

  ASTScriptVM.parseProgram = parseProgram;
  ASTScriptVM.ASTScriptError = ASTScriptError;
  ASTScriptVM.LIMITS = Object.freeze({
    DEFAULT_MAX_STEPS,
    HARD_MAX_STEPS,
    MAX_CALL_DEPTH,
    MAX_ARRAY_LEN,
    MAX_STRING_LEN,
    MAX_OBJ_KEYS
  });

  // Auto-register if site-gestures.js is already loaded
  ASTScriptVM.registerWithGestures();

  global.ASTScriptVM = ASTScriptVM;
  if (typeof window !== 'undefined') {
    window.ASTScriptVM = ASTScriptVM;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTScriptVM;
  }
})(typeof window !== 'undefined' ? window : globalThis);
