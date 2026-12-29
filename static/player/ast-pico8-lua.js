/**
 * static/player/ast-pico8-lua.js
 *
 * Lumina Player — CSP-Safe Pure-JS PICO-8 Lua Lexer, Parser & Sandboxed Interpreter
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded ONLY when a (:pico8-vm "...") cartridge mounts (0 KB initial boot).
 * Zero eval / zero new Function — 100% compliant with strict Content-Security-Policy.
 * Includes a deterministic per-frame instruction budget guardrail to prevent infinite loops.
 */

(function (global) {
  'use strict';

  const KEYWORDS = new Set([
    'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for',
    'function', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat',
    'return', 'then', 'true', 'until', 'while'
  ]);

  const COMPOUND_OPS = Object.freeze({
    '+=': '+', '-=': '-', '*=': '*', '/=': '/', '\\=': '\\', '%=': '%', '..=': '..'
  });
  const _toFix16 = (v) => (Math.floor((Number(v) || 0) * 65536) | 0);

  // =========================================================================
  // 1. PICO-8 Lua Tokenizer (supports // comments, !=, compound ops, 0x/0b, [[...]])
  // =========================================================================
  function tokenize(src) {
    const tokens = [];
    const len = src.length;
    let i = 0;
    let line = 1;

    while (i < len) {
      const c = src[i];

      // Whitespace
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '\n') { tokens.push({ type: 'nl', val: '\n', line }); line++; i++; continue; }

      // Comments: --[[ ... ]], -- ..., or PICO-8 // ...
      if ((c === '-' && src[i + 1] === '-') || (c === '/' && src[i + 1] === '/')) {
        if (c === '-' && src[i + 2] === '[' && src[i + 3] === '[') {
          i += 4;
          while (i < len && !(src[i] === ']' && src[i + 1] === ']')) {
            if (src[i] === '\n') line++;
            i++;
          }
          i += 2;
          continue;
        }
        i += 2;
        while (i < len && src[i] !== '\n') i++;
        continue;
      }

      // Long strings [[ ... ]]
      if (c === '[' && src[i + 1] === '[') {
        i += 2;
        if (src[i] === '\n') { line++; i++; }
        let s = '';
        while (i < len && !(src[i] === ']' && src[i + 1] === ']')) {
          if (src[i] === '\n') line++;
          s += src[i++];
        }
        i += 2;
        tokens.push({ type: 'str', val: s, line });
        continue;
      }

      // Quoted strings
      if (c === '"' || c === "'") {
        const q = c;
        i++;
        let s = '';
        while (i < len && src[i] !== q) {
          if (src[i] === '\\' && i + 1 < len) {
            i++;
            const esc = src[i++];
            if (esc === 'n') s += '\n';
            else if (esc === 't') s += '\t';
            else if (esc === 'r') s += '\r';
            else if (esc === '\\') s += '\\';
            else if (esc === '"') s += '"';
            else if (esc === "'") s += "'";
            else if (esc === '0') s += '\0';
            else s += esc;
          } else {
            if (src[i] === '\n') line++;
            s += src[i++];
          }
        }
        if (src[i] === q) i++;
        tokens.push({ type: 'str', val: s, line });
        continue;
      }

      // Numbers (hex 0x..., binary 0b..., decimal/float)
      if ((c >= '0' && c <= '9') || (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
        let numStr = '';
        if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
          i += 2;
          let hex = '';
          while (i < len && /[0-9a-fA-F.]/.test(src[i])) hex += src[i++];
          const dotIdx = hex.indexOf('.');
          let val = 0;
          if (dotIdx === -1) {
            val = parseInt(hex || '0', 16);
          } else {
            const intPart = parseInt(hex.slice(0, dotIdx) || '0', 16);
            const fracStr = hex.slice(dotIdx + 1);
            const fracPart = fracStr ? parseInt(fracStr, 16) / Math.pow(16, fracStr.length) : 0;
            val = intPart + fracPart;
          }
          tokens.push({ type: 'num', val, line });
          continue;
        }
        if (c === '0' && (src[i + 1] === 'b' || src[i + 1] === 'B')) {
          i += 2;
          let bin = '';
          while (i < len && (src[i] === '0' || src[i] === '1')) bin += src[i++];
          tokens.push({ type: 'num', val: parseInt(bin || '0', 2), line });
          continue;
        }
        while (i < len && ((src[i] >= '0' && src[i] <= '9') || src[i] === '.')) {
          if (src[i] === '.' && src[i + 1] === '.') break;
          numStr += src[i++];
        }
        tokens.push({ type: 'num', val: parseFloat(numStr), line });
        continue;
      }

      // Identifiers & keywords
      if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_') {
        let id = '';
        while (i < len && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
        tokens.push({ type: KEYWORDS.has(id) ? 'kw' : 'id', val: id, line });
        continue;
      }

      // 3-char operators
      const three = src.slice(i, i + 3);
      if (three === '...' || three === '..=' || three === '>>>') {
        tokens.push({ type: 'op', val: three, line });
        i += 3;
        continue;
      }

      // 2-char operators
      const two = src.slice(i, i + 2);
      if (
        two === '==' || two === '~=' || two === '!=' || two === '<=' || two === '>=' ||
        two === '..' || two === '+=' || two === '-=' || two === '*=' || two === '/=' ||
        two === '\\=' || two === '%=' || two === '<<' || two === '>>' || two === '^^'
      ) {
        tokens.push({ type: 'op', val: two === '!=' ? '~=' : two, line });
        i += 2;
        continue;
      }

      // 1-char punctuation / operators
      tokens.push({ type: 'op', val: c, line });
      i++;
    }

    tokens.push({ type: 'eof', val: '', line });
    return tokens;
  }

  // =========================================================================
  // 2. Recursive-Descent PICO-8 Lua Parser -> Compact AST
  // =========================================================================
  function parsePico8Lua(src) {
    const rawTokens = tokenize(src);
    let pos = 0;

    function skipNl() {
      while (pos < rawTokens.length && rawTokens[pos].type === 'nl') pos++;
    }
    function peek(skipNewlines = true) {
      let idx = pos;
      if (skipNewlines) {
        while (idx < rawTokens.length && rawTokens[idx].type === 'nl') idx++;
      }
      return rawTokens[idx] || rawTokens[rawTokens.length - 1];
    }
    function next(skipNewlines = true) {
      if (skipNewlines) skipNl();
      return rawTokens[pos++] || rawTokens[rawTokens.length - 1];
    }
    function match(type, val, skipNewlines = true) {
      const t = peek(skipNewlines);
      if (t.type === type && (val === undefined || t.val === val)) {
        next(skipNewlines);
        return t;
      }
      return null;
    }
    function expect(type, val) {
      const t = next(true);
      if (t.type !== type || (val !== undefined && t.val !== val)) {
        throw new Error(`PICO-8 Lua parse error line ${t.line}: expected ${val || type}, got "${t.val || t.type}"`);
      }
      return t;
    }

    function parseBlock(stopKeywords) {
      const stmts = [];
      while (true) {
        while (match('op', ';') || (rawTokens[pos] && rawTokens[pos].type === 'nl')) {
          if (rawTokens[pos] && rawTokens[pos].type === 'nl') pos++;
        }
        const t = peek(true);
        if (t.type === 'eof') break;
        if (t.type === 'kw' && stopKeywords.has(t.val)) break;
        stmts.push(parseStatement());
        match('op', ';');
      }
      return stmts;
    }

    function parseStatement() {
      const t = peek(true);
      if (t.type === 'kw') {
        if (t.val === 'local') return parseLocal();
        if (t.val === 'function') return parseFuncDecl(false);
        if (t.val === 'if') return parseIf();
        if (t.val === 'while') return parseWhile();
        if (t.val === 'repeat') return parseRepeat();
        if (t.val === 'for') return parseFor();
        if (t.val === 'do') {
          next();
          const body = parseBlock(new Set(['end']));
          expect('kw', 'end');
          return { k: 'do', body };
        }
        if (t.val === 'return') {
          next();
          const vals = [];
          const nt = peek(false);
          if (nt.type !== 'eof' && nt.type !== 'nl' && nt.val !== ';' && !(nt.type === 'kw' && (nt.val === 'end' || nt.val === 'else' || nt.val === 'elseif' || nt.val === 'until'))) {
            vals.push(parseExpr());
            while (match('op', ',')) vals.push(parseExpr());
          }
          return { k: 'return', vals };
        }
        if (t.val === 'break') {
          next();
          return { k: 'break' };
        }
      }

      // PICO-8 shorthand `?expr` -> `print(expr)`
      if (t.type === 'op' && t.val === '?') {
        next();
        const args = [parseExpr()];
        while (match('op', ',')) args.push(parseExpr());
        return { k: 'expr', expr: { k: 'call', callee: { k: 'var', name: 'print' }, args } };
      }

      const first = parsePrimaryAndSuffix();
      const nt = peek(true);

      // Compound assignment: target += expr
      if (nt.type === 'op' && COMPOUND_OPS[nt.val]) {
        const op = COMPOUND_OPS[next().val];
        const rhs = parseExpr();
        return { k: 'assign', targets: [first], vals: [{ k: 'bin', op, l: first, r: rhs }] };
      }

      // Standard / multiple assignment: a, b = 1, 2
      if (nt.type === 'op' && (nt.val === '=' || nt.val === ',')) {
        const targets = [first];
        while (match('op', ',')) targets.push(parsePrimaryAndSuffix());
        expect('op', '=');
        const vals = [parseExpr()];
        while (match('op', ',')) vals.push(parseExpr());
        return { k: 'assign', targets, vals };
      }

      return { k: 'expr', expr: first };
    }

    function parseLocal() {
      expect('kw', 'local');
      if (peek().type === 'kw' && peek().val === 'function') {
        return parseFuncDecl(true);
      }
      const names = [expect('id').val];
      while (match('op', ',')) names.push(expect('id').val);
      const vals = [];
      if (match('op', '=')) {
        vals.push(parseExpr());
        while (match('op', ',')) vals.push(parseExpr());
      }
      return { k: 'local', names, vals };
    }

    function parseFuncParamsAndBody(implicitSelf) {
      expect('op', '(');
      const params = implicitSelf ? ['self'] : [];
      let vararg = false;
      if (!match('op', ')')) {
        while (true) {
          if (match('op', '...')) {
            vararg = true;
          } else {
            params.push(expect('id').val);
          }
          if (!match('op', ',')) break;
        }
        expect('op', ')');
      }
      const body = parseBlock(new Set(['end']));
      expect('kw', 'end');
      return { k: 'fn', params, vararg, body };
    }

    function parseFuncDecl(isLocal) {
      expect('kw', 'function');
      if (isLocal) {
        const name = expect('id').val;
        const fn = parseFuncParamsAndBody(false);
        return { k: 'localfn', name, fn };
      }
      let target = { k: 'var', name: expect('id').val };
      let isMethod = false;
      while (match('op', '.')) {
        target = { k: 'prop', obj: target, key: expect('id').val };
      }
      if (match('op', ':')) {
        target = { k: 'prop', obj: target, key: expect('id').val };
        isMethod = true;
      }
      const fn = parseFuncParamsAndBody(isMethod);
      return { k: 'assign', targets: [target], vals: [fn] };
    }

    function parseIf() {
      expect('kw', 'if');
      const cond = parseExpr();
      // PICO-8 single-line shorthand: `if (cond) stmt` (without `then`)
      if (!(peek(false).type === 'kw' && peek(false).val === 'then') && !(peek(true).type === 'kw' && peek(true).val === 'then')) {
        const inlineStmts = [];
        while (peek(false).type !== 'nl' && peek(false).type !== 'eof') {
          inlineStmts.push(parseStatement());
          if (!match('op', ';', false)) {
            if (peek(false).type === 'nl' || peek(false).type === 'eof') break;
          }
        }
        return { k: 'if', branches: [{ cond, body: inlineStmts }], elseBody: null };
      }
      expect('kw', 'then');
      const branches = [{ cond, body: parseBlock(new Set(['elseif', 'else', 'end'])) }];
      while (match('kw', 'elseif')) {
        const c2 = parseExpr();
        expect('kw', 'then');
        branches.push({ cond: c2, body: parseBlock(new Set(['elseif', 'else', 'end'])) });
      }
      let elseBody = null;
      if (match('kw', 'else')) {
        elseBody = parseBlock(new Set(['end']));
      }
      expect('kw', 'end');
      return { k: 'if', branches, elseBody };
    }

    function parseWhile() {
      expect('kw', 'while');
      const cond = parseExpr();
      // PICO-8 single-line shorthand `while (cond) stmt`
      if (!(peek(true).type === 'kw' && peek(true).val === 'do')) {
        const body = [parseStatement()];
        return { k: 'while', cond, body };
      }
      expect('kw', 'do');
      const body = parseBlock(new Set(['end']));
      expect('kw', 'end');
      return { k: 'while', cond, body };
    }

    function parseRepeat() {
      expect('kw', 'repeat');
      const body = parseBlock(new Set(['until']));
      expect('kw', 'until');
      const cond = parseExpr();
      return { k: 'repeat', body, cond };
    }

    function parseFor() {
      expect('kw', 'for');
      const firstName = expect('id').val;
      if (match('op', '=')) {
        const start = parseExpr();
        expect('op', ',');
        const stop = parseExpr();
        const step = match('op', ',') ? parseExpr() : null;
        expect('kw', 'do');
        const body = parseBlock(new Set(['end']));
        expect('kw', 'end');
        return { k: 'fornum', name: firstName, start, stop, step, body };
      }
      const names = [firstName];
      while (match('op', ',')) names.push(expect('id').val);
      expect('kw', 'in');
      const iters = [parseExpr()];
      while (match('op', ',')) iters.push(parseExpr());
      expect('kw', 'do');
      const body = parseBlock(new Set(['end']));
      expect('kw', 'end');
      return { k: 'forin', names, iters, body };
    }

    // Expressions with standard Lua operator precedence
    function parseExpr() { return parseOr(); }
    function parseOr() {
      let l = parseAnd();
      while (match('kw', 'or')) l = { k: 'log', op: 'or', l, r: parseAnd() };
      return l;
    }
    function parseAnd() {
      let l = parseCmp();
      while (match('kw', 'and')) l = { k: 'log', op: 'and', l, r: parseCmp() };
      return l;
    }
    function parseCmp() {
      let l = parseBitOr();
      while (peek().type === 'op' && (peek().val === '==' || peek().val === '~=' || peek().val === '<' || peek().val === '<=' || peek().val === '>' || peek().val === '>=')) {
        const op = next().val;
        l = { k: 'bin', op, l, r: parseBitOr() };
      }
      return l;
    }
    function parseBitOr() {
      let l = parseBitXor();
      while (match('op', '|')) l = { k: 'bin', op: '|', l, r: parseBitXor() };
      return l;
    }
    function parseBitXor() {
      let l = parseBitAnd();
      while (match('op', '^^')) l = { k: 'bin', op: '^^', l, r: parseBitAnd() };
      return l;
    }
    function parseBitAnd() {
      let l = parseShift();
      while (match('op', '&')) l = { k: 'bin', op: '&', l, r: parseShift() };
      return l;
    }
    function parseShift() {
      let l = parseConcat();
      while (peek().type === 'op' && (peek().val === '<<' || peek().val === '>>' || peek().val === '>>>')) {
        const op = next().val;
        l = { k: 'bin', op, l, r: parseConcat() };
      }
      return l;
    }
    function parseConcat() {
      const l = parseAdd();
      if (match('op', '..')) return { k: 'bin', op: '..', l, r: parseConcat() };
      return l;
    }
    function parseAdd() {
      let l = parseMul();
      while (peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
        const op = next().val;
        l = { k: 'bin', op, l, r: parseMul() };
      }
      return l;
    }
    function parseMul() {
      let l = parseUnary();
      while (peek().type === 'op' && (peek().val === '*' || peek().val === '/' || peek().val === '\\' || peek().val === '%')) {
        const op = next().val;
        l = { k: 'bin', op, l, r: parseUnary() };
      }
      return l;
    }
    function parseUnary() {
      const t = peek();
      if ((t.type === 'kw' && t.val === 'not') || (t.type === 'op' && (t.val === '-' || t.val === '#' || t.val === '~'))) {
        const op = next().val;
        return { k: 'un', op, a: parseUnary() };
      }
      return parsePow();
    }
    function parsePow() {
      const l = parsePrimaryAndSuffix();
      if (match('op', '^')) return { k: 'bin', op: '^', l, r: parseUnary() };
      return l;
    }

    function parsePrimaryAndSuffix() {
      let node = parsePrimary();
      while (true) {
        const t = peek(false);
        if (t.type === 'op' && t.val === '.') {
          next(false);
          node = { k: 'prop', obj: node, key: expect('id').val };
        } else if (t.type === 'op' && t.val === '[') {
          next(false);
          const idx = parseExpr();
          expect('op', ']');
          node = { k: 'idx', obj: node, idx };
        } else if (t.type === 'op' && t.val === ':') {
          next(false);
          const mName = expect('id').val;
          const args = parseCallArgs();
          node = { k: 'mcall', obj: node, name: mName, args };
        } else if (t.type === 'op' && (t.val === '(' || t.val === '{')) {
          const args = parseCallArgs();
          node = { k: 'call', callee: node, args };
        } else if (t.type === 'str') {
          const s = next(false).val;
          node = { k: 'call', callee: node, args: [{ k: 'lit', val: s }] };
        } else {
          break;
        }
      }
      return node;
    }

    function parseCallArgs() {
      const t = peek(false);
      if (t.type === 'str') return [{ k: 'lit', val: next(false).val }];
      if (t.type === 'op' && t.val === '{') return [parseTable()];
      expect('op', '(');
      const args = [];
      if (!match('op', ')')) {
        args.push(parseExpr());
        while (match('op', ',')) args.push(parseExpr());
        expect('op', ')');
      }
      return args;
    }

    function parseTable() {
      expect('op', '{');
      const entries = [];
      while (!match('op', '}')) {
        if (match('op', '[')) {
          const kExpr = parseExpr();
          expect('op', ']');
          expect('op', '=');
          entries.push({ kExpr, val: parseExpr() });
        } else if (peek().type === 'id') {
          const savedPos = pos;
          const idTok = next();
          if (match('op', '=')) {
            entries.push({ key: idTok.val, val: parseExpr() });
          } else {
            pos = savedPos;
            entries.push({ val: parseExpr() });
          }
        } else {
          entries.push({ val: parseExpr() });
        }
        if (!match('op', ',') && !match('op', ';')) {
          expect('op', '}');
          break;
        }
      }
      return { k: 'table', entries };
    }

    function parsePrimary() {
      const t = peek(true);
      if (t.type === 'num') { next(); return { k: 'lit', val: t.val }; }
      if (t.type === 'str') { next(); return { k: 'lit', val: t.val }; }
      if (t.type === 'kw') {
        if (t.val === 'nil') { next(); return { k: 'lit', val: null }; }
        if (t.val === 'true') { next(); return { k: 'lit', val: true }; }
        if (t.val === 'false') { next(); return { k: 'lit', val: false }; }
        if (t.val === 'function') { next(); return parseFuncParamsAndBody(false); }
      }
      if (t.type === 'op' && t.val === '{') return parseTable();
      if (t.type === 'op' && t.val === '...') { next(); return { k: 'vararg' }; }
      if (t.type === 'op' && t.val === '(') {
        next();
        const inner = parseExpr();
        expect('op', ')');
        return inner;
      }
      if (t.type === 'id') { next(); return { k: 'var', name: t.val }; }
      throw new Error(`PICO-8 Lua unexpected token "${t.val || t.type}" at line ${t.line}`);
    }

    return parseBlock(new Set());
  }

  // =========================================================================
  // 3. Sandboxed Tree-Walking Interpreter with Per-Frame Instruction Budget
  // =========================================================================
  const BREAK_SIG = { __p8Break: true };
  const RET_TAG = Symbol('p8Return');

  function makeTable() {
    const t = Object.create(null);
    Object.defineProperty(t, '__p8Table', { value: true, enumerable: false });
    Object.defineProperty(t, '__mt', { value: null, writable: true, enumerable: false });
    return t;
  }

  function isLuaTable(v) {
    return Boolean(v && typeof v === 'object' && v.__p8Table);
  }

  function isTruthy(v) {
    return v !== null && v !== undefined && v !== false;
  }

  function tableLength(t) {
    if (typeof t === 'string') return t.length;
    if (!isLuaTable(t)) return 0;
    let n = 0;
    while (t[n + 1] !== undefined && t[n + 1] !== null) n++;
    return n;
  }

  class Pico8LuaVM {
    constructor(envGlobals, options = {}) {
      this.globals = envGlobals || Object.create(null);
      this.maxStepsPerRun = options.maxStepsPerRun || 120000;
      this.stepsRemaining = this.maxStepsPerRun;
      this.budgetHits = 0;
      this.lastError = null;
      this._installStdLib();
    }

    _installStdLib() {
      const g = this.globals;

      g.add = (t, v, idx) => {
        if (!isLuaTable(t)) return v;
        const len = tableLength(t);
        if (typeof idx === 'number' && idx >= 1 && idx <= len) {
          for (let i = len; i >= idx; i--) t[i + 1] = t[i];
          t[idx] = v;
        } else {
          t[len + 1] = v;
        }
        return v;
      };

      g.del = (t, v) => {
        if (!isLuaTable(t)) return null;
        const len = tableLength(t);
        for (let i = 1; i <= len; i++) {
          if (t[i] === v) {
            for (let j = i; j < len; j++) t[j] = t[j + 1];
            delete t[len];
            return v;
          }
        }
        return null;
      };

      g.deli = (t, idx) => {
        if (!isLuaTable(t)) return null;
        const len = tableLength(t);
        const pos = idx === undefined || idx === null ? len : Math.floor(Number(idx));
        if (pos < 1 || pos > len) return null;
        const removed = t[pos];
        for (let j = pos; j < len; j++) t[j] = t[j + 1];
        delete t[len];
        return removed;
      };

      g.count = (t, v) => {
        if (!isLuaTable(t)) return 0;
        const len = tableLength(t);
        if (v === undefined) return len;
        let c = 0;
        for (let i = 1; i <= len; i++) if (t[i] === v) c++;
        return c;
      };

      g.all = (t) => {
        if (!isLuaTable(t)) return () => null;
        const snapshot = [];
        const len = tableLength(t);
        for (let i = 1; i <= len; i++) snapshot.push(t[i]);
        let i = 0;
        return () => (i < snapshot.length ? snapshot[i++] : null);
      };

      g.foreach = (t, fn) => {
        if (!isLuaTable(t) || typeof fn !== 'function') return;
        const len = tableLength(t);
        const snap = [];
        for (let i = 1; i <= len; i++) snap.push(t[i]);
        for (let i = 0; i < snap.length; i++) fn(snap[i]);
      };

      g.pairs = (t) => {
        if (!isLuaTable(t)) return () => [null, null];
        const keys = Object.keys(t);
        let i = 0;
        return () => {
          if (i >= keys.length) return [null, null];
          const k = keys[i++];
          const numK = /^\d+$/.test(k) ? Number(k) : k;
          return [numK, t[k]];
        };
      };

      g.ipairs = (t) => {
        if (!isLuaTable(t)) return () => [null, null];
        let i = 0;
        return () => {
          i++;
          const v = t[i];
          if (v === undefined || v === null) return [null, null];
          return [i, v];
        };
      };

      g.setmetatable = (t, mt) => {
        if (isLuaTable(t)) t.__mt = mt || null;
        return t;
      };
      g.getmetatable = (t) => (isLuaTable(t) ? t.__mt : null);

      g.type = (v) => {
        if (v === null || v === undefined) return 'nil';
        if (typeof v === 'boolean') return 'boolean';
        if (typeof v === 'number') return 'number';
        if (typeof v === 'string') return 'string';
        if (typeof v === 'function') return 'function';
        if (isLuaTable(v)) return 'table';
        return 'userdata';
      };

      g.tostr = (v, flags) => {
        if (v === null || v === undefined) return '[nil]';
        if (typeof v === 'boolean') return v ? 'true' : 'false';
        if (typeof v === 'number' && flags) {
          const fixed = Math.round(v * 65536) >>> 0;
          return '0x' + fixed.toString(16).padStart(8, '0').slice(0, 4) + '.' + fixed.toString(16).padStart(8, '0').slice(4);
        }
        return String(v);
      };

      g.tonum = (v) => {
        if (typeof v === 'number') return v;
        if (typeof v === 'boolean') return v ? 1 : 0;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };

      g.sub = (s, i, j) => {
        const str = String(s ?? '');
        let a = Math.floor(Number(i || 1));
        let b = j === undefined || j === null ? str.length : Math.floor(Number(j));
        if (a < 0) a = str.length + a + 1;
        if (b < 0) b = str.length + b + 1;
        if (a < 1) a = 1;
        if (b > str.length) b = str.length;
        if (a > b) return '';
        return str.slice(a - 1, b);
      };

      g.split = (s, sep = ',', convertNums = true) => {
        const out = makeTable();
        const parts = String(s ?? '').split(sep === '' ? '' : String(sep));
        for (let i = 0; i < parts.length; i++) {
          let val = parts[i];
          if (convertNums && val !== '' && !Number.isNaN(Number(val))) {
            val = Number(val);
          }
          out[i + 1] = val;
        }
        return out;
      };

      g.chr = (...codes) => codes.map((c) => String.fromCharCode(Number(c) & 0xff)).join('');
      g.ord = (s, idx = 1) => {
        const str = String(s ?? '');
        const p = Math.floor(Number(idx)) - 1;
        return p >= 0 && p < str.length ? str.charCodeAt(p) : null;
      };

      // PICO-8 Math API (with PICO-8 0..1 turn trigonometry and inverted sin!)
      g.flr = (x) => Math.floor(Number(x) || 0);
      g.ceil = (x) => Math.ceil(Number(x) || 0);
      g.abs = (x) => Math.abs(Number(x) || 0);
      g.sgn = (x) => (Number(x) < 0 ? -1 : 1);
      g.min = (a, b = 0) => Math.min(Number(a) || 0, Number(b) || 0);
      g.max = (a, b = 0) => Math.max(Number(a) || 0, Number(b) || 0);
      g.mid = (a, b, c) => {
        const x = Number(a) || 0;
        const y = Number(b) || 0;
        const z = Number(c) || 0;
        return x + y + z - Math.min(x, y, z) - Math.max(x, y, z);
      };
      g.sqrt = (x) => {
        const n = Number(x) || 0;
        return n <= 0 ? 0 : Math.sqrt(n);
      };
      g.sin = (x) => -Math.sin((Number(x) || 0) * Math.PI * 2);
      g.cos = (x) => Math.cos((Number(x) || 0) * Math.PI * 2);
      g.atan2 = (dx, dy) => {
        const a = Math.atan2(-(Number(dy) || 0), Number(dx) || 0) / (Math.PI * 2);
        return a < 0 ? a + 1 : a;
      };

      // Deterministic PRNG for PICO-8 rnd()/srand()
      let rngState = 0x12345678;
      g.srand = (seed) => {
        rngState = (Math.floor((Number(seed) || 1) * 65536) ^ 0x5a5a5a5a) >>> 0;
        if (rngState === 0) rngState = 1;
      };
      g.rnd = (x) => {
        rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
        const u = rngState / 4294967296;
        if (isLuaTable(x)) {
          const len = tableLength(x);
          return len > 0 ? x[Math.floor(u * len) + 1] : null;
        }
        const bound = x === undefined || x === null ? 1 : Number(x);
        return u * bound;
      };

      g.band = (a, b) => (_toFix16(a) & _toFix16(b)) / 65536;
      g.bor = (a, b) => (_toFix16(a) | _toFix16(b)) / 65536;
      g.bxor = (a, b) => (_toFix16(a) ^ _toFix16(b)) / 65536;
      g.bnot = (a) => (~_toFix16(a)) / 65536;
      g.shl = (a, b) => (_toFix16(a) << (Number(b) & 31)) / 65536;
      g.shr = (a, b) => (_toFix16(a) >> (Number(b) & 31)) / 65536;
      g.lshr = (a, b) => (((_toFix16(a) >>> 0) >>> (Number(b) & 31)) | 0) / 65536;
      g.rotl = (a, b) => {
        const x = _toFix16(a) >>> 0, s = Number(b) & 31;
        return (((x << s) | (s ? (x >>> (32 - s)) : 0)) | 0) / 65536;
      };
      g.rotr = (a, b) => {
        const x = _toFix16(a) >>> 0, s = Number(b) & 31;
        return (((x >>> s) | (s ? (x << (32 - s)) : 0)) | 0) / 65536;
      };
    }

    resetBudget(limit) {
      this.stepsRemaining = limit || this.maxStepsPerRun;
    }

    _tickStep() {
      if (--this.stepsRemaining <= 0) {
        this.budgetHits++;
        const err = new Error('PICO-8 frame instruction budget exceeded');
        err.__p8BudgetExceeded = true;
        throw err;
      }
    }

    _lookup(env, name) {
      let cur = env;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, name)) return cur.vars[name];
        cur = cur.parent;
      }
      return this.globals[name] !== undefined ? this.globals[name] : null;
    }

    _assignVar(env, name, val) {
      let cur = env;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, name)) {
          cur.vars[name] = val;
          return;
        }
        cur = cur.parent;
      }
      this.globals[name] = val;
    }

    _tableGet(obj, key) {
      if (obj === null || obj === undefined) return null;
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        return obj[key] === undefined ? null : obj[key];
      }
      if (isLuaTable(obj) && obj.__mt) {
        const idx = obj.__mt.__index;
        if (typeof idx === 'function') return idx(obj, key);
        if (isLuaTable(idx)) return this._tableGet(idx, key);
      }
      return null;
    }

    _tableSet(obj, key, val) {
      if (!obj || typeof obj !== 'object') return;
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
      if (val === null || val === undefined) delete obj[key];
      else obj[key] = val;
    }

    load(luaSource) {
      const ast = parsePico8Lua(luaSource || '');
      this.resetBudget(this.maxStepsPerRun * 2);
      const rootEnv = { vars: Object.create(null), parent: null, varargs: [] };
      this._execBlock(ast, rootEnv);
      return ast;
    }

    callGlobal(name, ...args) {
      const fn = this.globals[name];
      if (typeof fn !== 'function') return null;
      this.resetBudget(this.maxStepsPerRun);
      return fn(...args);
    }

    _execBlock(stmts, env) {
      for (let i = 0; i < stmts.length; i++) {
        const sig = this._execStmt(stmts[i], env);
        if (sig) return sig;
      }
      return null;
    }

    _execStmt(s, env) {
      this._tickStep();
      switch (s.k) {
        case 'local': {
          const evaluated = s.vals.map((v) => this._evalExpr(v, env));
          for (let i = 0; i < s.names.length; i++) {
            env.vars[s.names[i]] = evaluated[i] !== undefined ? evaluated[i] : null;
          }
          return null;
        }
        case 'localfn': {
          env.vars[s.name] = null;
          env.vars[s.name] = this._makeClosure(s.fn, env);
          return null;
        }
        case 'assign': {
          const vals = s.vals.map((v) => this._evalExpr(v, env));
          for (let i = 0; i < s.targets.length; i++) {
            const tgt = s.targets[i];
            const val = vals[i] !== undefined ? vals[i] : null;
            if (tgt.k === 'var') {
              this._assignVar(env, tgt.name, val);
            } else if (tgt.k === 'prop') {
              const obj = this._evalExpr(tgt.obj, env);
              this._tableSet(obj, tgt.key, val);
            } else if (tgt.k === 'idx') {
              const obj = this._evalExpr(tgt.obj, env);
              const key = this._evalExpr(tgt.idx, env);
              this._tableSet(obj, key, val);
            }
          }
          return null;
        }
        case 'expr': {
          this._evalExpr(s.expr, env);
          return null;
        }
        case 'do': {
          return this._execBlock(s.body, { vars: Object.create(null), parent: env, varargs: env.varargs });
        }
        case 'if': {
          for (let i = 0; i < s.branches.length; i++) {
            if (isTruthy(this._evalExpr(s.branches[i].cond, env))) {
              return this._execBlock(s.branches[i].body, { vars: Object.create(null), parent: env, varargs: env.varargs });
            }
          }
          if (s.elseBody) {
            return this._execBlock(s.elseBody, { vars: Object.create(null), parent: env, varargs: env.varargs });
          }
          return null;
        }
        case 'while': {
          while (isTruthy(this._evalExpr(s.cond, env))) {
            this._tickStep();
            const sig = this._execBlock(s.body, { vars: Object.create(null), parent: env, varargs: env.varargs });
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
          }
          return null;
        }
        case 'repeat': {
          while (true) {
            this._tickStep();
            const loopEnv = { vars: Object.create(null), parent: env, varargs: env.varargs };
            const sig = this._execBlock(s.body, loopEnv);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
            if (isTruthy(this._evalExpr(s.cond, loopEnv))) break;
          }
          return null;
        }
        case 'fornum': {
          const start = Number(this._evalExpr(s.start, env)) || 0;
          const stop = Number(this._evalExpr(s.stop, env)) || 0;
          const step = s.step ? Number(this._evalExpr(s.step, env)) : 1;
          if (step === 0) return null;
          for (let v = start; step > 0 ? v <= stop : v >= stop; v += step) {
            this._tickStep();
            const loopEnv = { vars: Object.create(null), parent: env, varargs: env.varargs };
            loopEnv.vars[s.name] = v;
            const sig = this._execBlock(s.body, loopEnv);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
          }
          return null;
        }
        case 'forin': {
          const iterFn = this._evalExpr(s.iters[0], env);
          const state = s.iters[1] ? this._evalExpr(s.iters[1], env) : null;
          let ctrl = s.iters[2] ? this._evalExpr(s.iters[2], env) : null;
          if (typeof iterFn !== 'function') return null;
          while (true) {
            this._tickStep();
            const res = iterFn(state, ctrl);
            const tuple = Array.isArray(res) ? res : [res];
            if (tuple[0] === null || tuple[0] === undefined) break;
            ctrl = tuple[0];
            const loopEnv = { vars: Object.create(null), parent: env, varargs: env.varargs };
            for (let i = 0; i < s.names.length; i++) {
              loopEnv.vars[s.names[i]] = tuple[i] !== undefined ? tuple[i] : null;
            }
            const sig = this._execBlock(s.body, loopEnv);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
          }
          return null;
        }
        case 'break':
          return BREAK_SIG;
        case 'return': {
          const val = s.vals.length > 0 ? this._evalExpr(s.vals[0], env) : null;
          return { [RET_TAG]: true, val };
        }
        default:
          return null;
      }
    }

    _makeClosure(fnNode, capturedEnv) {
      const vm = this;
      return function (...args) {
        const callEnv = { vars: Object.create(null), parent: capturedEnv, varargs: [] };
        for (let i = 0; i < fnNode.params.length; i++) {
          callEnv.vars[fnNode.params[i]] = args[i] !== undefined ? args[i] : null;
        }
        if (fnNode.vararg) {
          callEnv.varargs = args.slice(fnNode.params.length);
        }
        const sig = vm._execBlock(fnNode.body, callEnv);
        if (sig && sig[RET_TAG]) return sig.val;
        return null;
      };
    }

    _evalExpr(e, env) {
      this._tickStep();
      switch (e.k) {
        case 'lit': return e.val;
        case 'var': return this._lookup(env, e.name);
        case 'vararg': return env.varargs && env.varargs.length > 0 ? env.varargs[0] : null;
        case 'fn': return this._makeClosure(e, env);
        case 'table': {
          const t = makeTable();
          let arrIdx = 1;
          for (let i = 0; i < e.entries.length; i++) {
            const ent = e.entries[i];
            const val = this._evalExpr(ent.val, env);
            if (ent.key !== undefined) this._tableSet(t, ent.key, val);
            else if (ent.kExpr) this._tableSet(t, this._evalExpr(ent.kExpr, env), val);
            else this._tableSet(t, arrIdx++, val);
          }
          return t;
        }
        case 'prop': {
          const obj = this._evalExpr(e.obj, env);
          return this._tableGet(obj, e.key);
        }
        case 'idx': {
          const obj = this._evalExpr(e.obj, env);
          const key = this._evalExpr(e.idx, env);
          return this._tableGet(obj, key);
        }
        case 'call': {
          const fn = this._evalExpr(e.callee, env);
          if (typeof fn !== 'function') return null;
          const args = e.args.map((a) => this._evalExpr(a, env));
          return fn(...args);
        }
        case 'mcall': {
          const obj = this._evalExpr(e.obj, env);
          const fn = this._tableGet(obj, e.name);
          if (typeof fn !== 'function') return null;
          const args = e.args.map((a) => this._evalExpr(a, env));
          return fn(obj, ...args);
        }
        case 'un': {
          const v = this._evalExpr(e.a, env);
          if (e.op === '-') return -(Number(v) || 0);
          if (e.op === 'not') return !isTruthy(v);
          if (e.op === '#') return tableLength(v);
          if (e.op === '~') return ~(Number(v) | 0);
          return null;
        }
        case 'log': {
          const l = this._evalExpr(e.l, env);
          if (e.op === 'and') return isTruthy(l) ? this._evalExpr(e.r, env) : l;
          return isTruthy(l) ? l : this._evalExpr(e.r, env);
        }
        case 'bin': {
          const l = this._evalExpr(e.l, env);
          const r = this._evalExpr(e.r, env);
          switch (e.op) {
            case '+': return (Number(l) || 0) + (Number(r) || 0);
            case '-': return (Number(l) || 0) - (Number(r) || 0);
            case '*': return (Number(l) || 0) * (Number(r) || 0);
            case '/': return Number(r) === 0 ? 0 : (Number(l) || 0) / Number(r);
            case '\\': return Number(r) === 0 ? 0 : Math.floor((Number(l) || 0) / Number(r));
            case '%': {
              const b = Number(r);
              if (!b) return 0;
              const a = Number(l) || 0;
              return a - Math.floor(a / b) * b;
            }
            case '^': return Math.pow(Number(l) || 0, Number(r) || 0);
            case '..': return String(l ?? '') + String(r ?? '');
            case '==': return l === r;
            case '~=': return l !== r;
            case '<': return l < r;
            case '<=': return l <= r;
            case '>': return l > r;
            case '>=': return l >= r;
            case '&': return (_toFix16(l) & _toFix16(r)) / 65536;
            case '|': return (_toFix16(l) | _toFix16(r)) / 65536;
            case '^^': return (_toFix16(l) ^ _toFix16(r)) / 65536;
            case '<<': return (_toFix16(l) << (Number(r) & 31)) / 65536;
            case '>>': return (_toFix16(l) >> (Number(r) & 31)) / 65536;
            case '>>>': return (((_toFix16(l) >>> 0) >>> (Number(r) & 31)) | 0) / 65536;
            default: return null;
          }
        }
        default:
          return null;
      }
    }
  }

  const exportsObj = {
    tokenize,
    parsePico8Lua,
    Pico8LuaVM,
    makeTable,
  };

  global.__AST_PICO8_LUA__ = exportsObj;
  if (typeof window !== 'undefined') window.__AST_PICO8_LUA__ = exportsObj;
  if (typeof module !== 'undefined' && module.exports) module.exports = exportsObj;
})(typeof window !== 'undefined' ? window : globalThis);
