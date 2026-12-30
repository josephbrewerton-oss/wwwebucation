/**
 * static/player/ast-pico8-lua.js — CSP-Safe Pure-JS PICO-8 Lua Lexer, Parser & VM
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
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
  const P8_BTN_CH = Object.freeze({
    0x8b: 0, 0x2b05: 0, 0x91: 1, 0x27a1: 1, 0x94: 2, 0x2b06: 2,
    0x83: 3, 0x2b07: 3, 0x8e: 4, 0x97: 5, 0x274e: 5
  });
  const _toFix16 = (v) => (Math.floor((Number(v) || 0) * 65536) | 0);
  const _childEnv = (p) => ({ vars: Object.create(null), parent: p, varargs: p ? p.varargs : [] });

  const ESC_MAP = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '0': '\0' };

  function tokenize(src) {
    const tokens = [];
    const len = src.length;
    let i = 0, line = 1;

    while (i < len) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '\n') { tokens.push({ type: 'nl', val: '\n', line }); line++; i++; continue; }
      if ((c === '-' && src[i + 1] === '-') || (c === '/' && src[i + 1] === '/')) {
        if (c === '-' && src[i + 2] === '[' && src[i + 3] === '[') {
          i += 4;
          while (i < len && !(src[i] === ']' && src[i + 1] === ']')) { if (src[i] === '\n') line++; i++; }
          i += 2;
          continue;
        }
        i += 2;
        while (i < len && src[i] !== '\n') i++;
        continue;
      }
      if (c === '[' && src[i + 1] === '[') {
        i += 2;
        if (src[i] === '\n') { line++; i++; }
        let s = '';
        while (i < len && !(src[i] === ']' && src[i + 1] === ']')) { if (src[i] === '\n') line++; s += src[i++]; }
        i += 2;
        tokens.push({ type: 'str', val: s, line });
        continue;
      }
      if (c === '"' || c === "'") {
        const q = c; i++; let s = '';
        while (i < len && src[i] !== q) {
          if (src[i] === '\\' && i + 1 < len) { i++; const e = src[i++]; s += ESC_MAP[e] !== undefined ? ESC_MAP[e] : e; }
          else { if (src[i] === '\n') line++; s += src[i++]; }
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
          const intPart = (parseInt((dotIdx === -1 ? hex : hex.slice(0, dotIdx)) || '0', 16) << 16) >> 16;
          const fracStr = dotIdx === -1 ? '' : hex.slice(dotIdx + 1);
          const fracPart = fracStr ? parseInt(fracStr, 16) / Math.pow(16, fracStr.length) : 0;
          tokens.push({ type: 'num', val: intPart + fracPart, line });
          continue;
        }
        if (c === '0' && (src[i + 1] === 'b' || src[i + 1] === 'B')) {
          i += 2;
          let bin = '';
          while (i < len && (src[i] === '0' || src[i] === '1')) bin += src[i++];
          tokens.push({ type: 'num', val: (parseInt(bin || '0', 2) << 16) >> 16, line });
          continue;
        }
        while (i < len && ((src[i] >= '0' && src[i] <= '9') || src[i] === '.')) {
          if (src[i] === '.' && src[i + 1] === '.') break;
          numStr += src[i++];
        }
        tokens.push({ type: 'num', val: parseFloat(numStr), line });
        continue;
      }

      const cc = c.charCodeAt(0);
      if (P8_BTN_CH[cc] !== undefined) {
        tokens.push({ type: 'num', val: P8_BTN_CH[cc], line });
        i += (src.charCodeAt(i + 1) === 0xfe0f ? 2 : 1);
        continue;
      }
      if (cc === 0xd83c && src.charCodeAt(i + 1) === 0xdd7e) {
        tokens.push({ type: 'num', val: 4, line });
        i += (src.charCodeAt(i + 2) === 0xfe0f ? 3 : 2);
        continue;
      }

      if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || cc >= 0x80) {
        let id = '';
        while (i < len && (/[a-zA-Z0-9_]/.test(src[i]) || src.charCodeAt(i) >= 0x80)) id += src[i++];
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

  function parsePico8Lua(src) {
    const rawTokens = tokenize(src);
    let pos = 0;
    let inlineDepth = 0;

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

    const END_SET = new Set(['end']), IF_SET = new Set(['elseif', 'else', 'end']), UNTIL_SET = new Set(['until']);
    const parseExprList = () => { const a = [parseExpr()]; while (match('op', ',')) a.push(parseExpr()); return a; };

    function parseBlock(stopKeywords) {
      const stmts = [];
      while (true) {
        while (match('op', ';') || (rawTokens[pos] && rawTokens[pos].type === 'nl')) {
          if (rawTokens[pos] && rawTokens[pos].type === 'nl') pos++;
        }
        const t = peek(true);
        if (t.type === 'eof' || (t.type === 'kw' && stopKeywords.has(t.val))) break;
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
        if (t.val === 'do') { next(); const body = parseBlock(END_SET); expect('kw', 'end'); return { k: 'do', body }; }
        if (t.val === 'return') {
          next();
          const nt = peek(inlineDepth === 0);
          const stop = nt.type === 'eof' || (inlineDepth > 0 && nt.type === 'nl') || nt.val === ';' || (nt.type === 'kw' && (IF_SET.has(nt.val) || nt.val === 'until'));
          return { k: 'return', vals: stop ? [] : parseExprList() };
        }
        if (t.val === 'break') { next(); return { k: 'break' }; }
      }
      if (t.type === 'op' && t.val === '?') {
        next();
        return { k: 'expr', expr: { k: 'call', callee: { k: 'var', name: 'print' }, args: parseExprList() } };
      }
      const first = parsePrimaryAndSuffix(), nt = peek(true);
      if (nt.type === 'op' && COMPOUND_OPS[nt.val]) {
        return { k: 'assign', targets: [first], vals: [{ k: 'bin', op: COMPOUND_OPS[next().val], l: first, r: parseExpr() }] };
      }
      if (nt.type === 'op' && (nt.val === '=' || nt.val === ',')) {
        const targets = [first];
        while (match('op', ',')) targets.push(parsePrimaryAndSuffix());
        expect('op', '=');
        return { k: 'assign', targets, vals: parseExprList() };
      }
      return { k: 'expr', expr: first };
    }

    function parseLocal() {
      expect('kw', 'local');
      if (peek().type === 'kw' && peek().val === 'function') return parseFuncDecl(true);
      const names = [expect('id').val];
      while (match('op', ',')) names.push(expect('id').val);
      return { k: 'local', names, vals: match('op', '=') ? parseExprList() : [] };
    }

    function parseFuncParamsAndBody(implicitSelf) {
      expect('op', '(');
      const params = implicitSelf ? ['self'] : [];
      let vararg = false;
      if (!match('op', ')')) {
        do { if (match('op', '...')) vararg = true; else params.push(expect('id').val); } while (match('op', ','));
        expect('op', ')');
      }
      const body = parseBlock(END_SET);
      expect('kw', 'end');
      return { k: 'fn', params, vararg, body };
    }

    function parseFuncDecl(isLocal) {
      expect('kw', 'function');
      if (isLocal) return { k: 'localfn', name: expect('id').val, fn: parseFuncParamsAndBody(false) };
      let target = { k: 'var', name: expect('id').val }, isMethod = false;
      while (match('op', '.')) target = { k: 'prop', obj: target, key: expect('id').val };
      if (match('op', ':')) { target = { k: 'prop', obj: target, key: expect('id').val }; isMethod = true; }
      return { k: 'assign', targets: [target], vals: [parseFuncParamsAndBody(isMethod)] };
    }

    function parseIf() {
      expect('kw', 'if');
      const cond = parseExpr();
      if (!(peek(true).type === 'kw' && peek(true).val === 'then')) {
        const inlineStmts = [];
        inlineDepth++;
        while (peek(false).type !== 'nl' && peek(false).type !== 'eof') {
          inlineStmts.push(parseStatement());
          if (!match('op', ';', false) && (peek(false).type === 'nl' || peek(false).type === 'eof')) break;
        }
        inlineDepth--;
        return { k: 'if', branches: [{ cond, body: inlineStmts }], elseBody: null };
      }
      expect('kw', 'then');
      const branches = [{ cond, body: parseBlock(IF_SET) }];
      while (match('kw', 'elseif')) {
        const c2 = parseExpr();
        expect('kw', 'then');
        branches.push({ cond: c2, body: parseBlock(IF_SET) });
      }
      const elseBody = match('kw', 'else') ? parseBlock(END_SET) : null;
      expect('kw', 'end');
      return { k: 'if', branches, elseBody };
    }

    function parseWhile() {
      expect('kw', 'while');
      const cond = parseExpr();
      if (!(peek(true).type === 'kw' && peek(true).val === 'do')) {
        inlineDepth++;
        const body = [parseStatement()];
        inlineDepth--;
        return { k: 'while', cond, body };
      }
      expect('kw', 'do');
      const body = parseBlock(END_SET);
      expect('kw', 'end');
      return { k: 'while', cond, body };
    }

    function parseRepeat() {
      expect('kw', 'repeat');
      const body = parseBlock(UNTIL_SET);
      expect('kw', 'until');
      return { k: 'repeat', body, cond: parseExpr() };
    }

    function parseFor() {
      expect('kw', 'for');
      const firstName = expect('id').val;
      if (match('op', '=')) {
        const start = parseExpr(); expect('op', ',');
        const stop = parseExpr(), step = match('op', ',') ? parseExpr() : null;
        expect('kw', 'do');
        const body = parseBlock(END_SET); expect('kw', 'end');
        return { k: 'fornum', name: firstName, start, stop, step, body };
      }
      const names = [firstName];
      while (match('op', ',')) names.push(expect('id').val);
      expect('kw', 'in');
      const iters = parseExprList();
      expect('kw', 'do');
      const body = parseBlock(END_SET); expect('kw', 'end');
      return { k: 'forin', names, iters, body };
    }

    const BIN_PREC = { or: 1, and: 2, '==': 3, '~=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '|': 4, '^^': 5, '&': 6, '<<': 7, '>>': 7, '>>>': 7, '..': 8, '+': 9, '-': 9, '*': 10, '/': 10, '\\': 10, '%': 10 };
    function parseExpr(minP = 1) {
      let l = parseUnary();
      while (true) {
        const t = peek();
        const p = (t.type === 'op' || t.type === 'kw') ? BIN_PREC[t.val] : 0;
        if (!p || p < minP) break;
        const op = next().val;
        const r = parseExpr(op === '..' ? p : p + 1);
        l = { k: p <= 2 ? 'log' : 'bin', op, l, r };
      }
      return l;
    }
    function parseUnary() {
      const t = peek();
      if ((t.type === 'kw' && t.val === 'not') || (t.type === 'op' && t.val.length === 1 && '-#~@%$'.includes(t.val))) {
        return { k: 'un', op: next().val, a: parseUnary() };
      }
      const l = parsePrimaryAndSuffix();
      return match('op', '^') ? { k: 'bin', op: '^', l, r: parseUnary() } : l;
    }

    function parsePrimaryAndSuffix() {
      let node = parsePrimary();
      while (true) {
        const snl = inlineDepth === 0;
        const t = peek(snl);
        if (t.type === 'op' && t.val === '.') {
          next(snl);
          node = { k: 'prop', obj: node, key: expect('id').val };
        } else if (t.type === 'op' && t.val === '[') {
          next(snl);
          const idx = parseExpr();
          expect('op', ']');
          node = { k: 'idx', obj: node, idx };
        } else if (t.type === 'op' && t.val === ':') {
          next(snl);
          const mName = expect('id').val;
          const args = parseCallArgs();
          node = { k: 'mcall', obj: node, name: mName, args };
        } else if (t.type === 'op' && (t.val === '(' || t.val === '{')) {
          const args = parseCallArgs();
          node = { k: 'call', callee: node, args };
        } else if (t.type === 'str') {
          const s = next(snl).val;
          node = { k: 'call', callee: node, args: [{ k: 'lit', val: s }] };
        } else {
          break;
        }
      }
      return node;
    }

    function parseCallArgs() {
      const snl = inlineDepth === 0;
      const t = peek(snl);
      if (t.type === 'str') return [{ k: 'lit', val: next(snl).val }];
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

  const BREAK_SIG = { __p8Break: true };
  const RET_TAG = Symbol('p8Return');
  const MULTI_TAG = Symbol('p8Multi');
  const YIELD_FN = () => null;
  const unwrapOne = (v) => (v && typeof v === 'object' && v[MULTI_TAG] ? (v.list.length ? v.list[0] : null) : v);
  const wrapMulti = (list) => (list.length <= 1 ? (list[0] !== undefined ? list[0] : null) : { [MULTI_TAG]: true, list });

  const TABLE_PROTO = Object.create(null);
  TABLE_PROTO.__p8Table = true;
  TABLE_PROTO.toString = () => 'table';
  TABLE_PROTO.valueOf = () => NaN;

  function makeTable() {
    const t = Object.create(TABLE_PROTO);
    Object.defineProperty(t, '__mt', { value: null, writable: true, enumerable: false });
    Object.defineProperty(t, '__len', { value: 0, writable: true, enumerable: false });
    return t;
  }
  const isLuaTable = (v) => Boolean(v && typeof v === 'object' && v.__p8Table);
  const isTruthy = (v) => v !== null && v !== undefined && v !== false;
  function tableLength(t) {
    if (typeof t === 'string') return t.length;
    if (!isLuaTable(t)) return 0;
    let n = t.__len || 0;
    if (n > 0 && t[n] == null) n = 0;
    while (t[n + 1] != null) n++;
    return (t.__len = n);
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
        if (typeof idx === 'number' && idx >= 1 && idx <= len) { for (let i = len; i >= idx; i--) t[i + 1] = t[i]; t[idx] = v; }
        else t[len + 1] = v;
        if (v != null) t.__len = len + 1;
        return v;
      };
      g.deli = (t, idx) => {
        if (!isLuaTable(t)) return null;
        const len = tableLength(t), pos = idx == null ? len : Math.floor(Number(idx));
        if (pos < 1 || pos > len) return null;
        const rem = t[pos];
        for (let j = pos; j < len; j++) t[j] = t[j + 1];
        delete t[len]; t.__len = len - 1;
        return rem;
      };
      g.del = (t, v) => {
        if (!isLuaTable(t)) return null;
        for (let i = 1, l = tableLength(t); i <= l; i++) if (t[i] === v) return g.deli(t, i);
        return null;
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
        const snap = []; for (let i = 1, l = tableLength(t); i <= l; i++) snap.push(t[i]);
        let i = 0; return () => (i < snap.length ? snap[i++] : null);
      };
      g.foreach = (t, fn) => {
        if (!isLuaTable(t) || typeof fn !== 'function') return;
        const snap = []; for (let i = 1, l = tableLength(t); i <= l; i++) snap.push(t[i]);
        for (const v of snap) fn(v);
      };
      g.pairs = (t) => {
        if (!isLuaTable(t)) return () => [null, null];
        const ks = Object.keys(t); let i = 0;
        return () => { if (i >= ks.length) return [null, null]; const k = ks[i++]; return [/^\d+$/.test(k) ? Number(k) : k, t[k]]; };
      };
      g.ipairs = (t) => {
        if (!isLuaTable(t)) return () => [null, null];
        let i = 0;
        return () => { const v = t[++i]; return v === undefined || v === null ? [null, null] : [i, v]; };
      };
      g.setmetatable = (t, mt) => { if (isLuaTable(t)) t.__mt = mt || null; return t; };
      g.getmetatable = (t) => (isLuaTable(t) ? t.__mt : null);
      g.type = (v) => (v === null || v === undefined ? 'nil' : isLuaTable(v) ? 'table' : (typeof v === 'object' ? 'userdata' : typeof v));
      g.tostr = (v, flags) => {
        if (v === null || v === undefined) return '[nil]';
        if (typeof v === 'number' && flags) {
          const h = (Math.round(v * 65536) >>> 0).toString(16).padStart(8, '0');
          return '0x' + h.slice(0, 4) + '.' + h.slice(4);
        }
        return String(v);
      };
      g.tonum = (v, fl = 0) => {
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (v === null || v === undefined || typeof v === 'object' || v === '') return (fl & 4) ? 0 : null;
        let n = (typeof v === 'string' && (fl & 1)) ? parseInt(v, 16) : Number(v);
        if (!Number.isFinite(n)) return (fl & 4) ? 0 : null;
        return (fl & 2) ? ((n | 0) / 65536) : n;
      };
      g.sub = (s, i, j) => {
        const str = String(s ?? '');
        let a = Math.floor(Number(i || 1)), b = j === undefined || j === null ? str.length : Math.floor(Number(j));
        if (a < 0) a += str.length + 1;
        if (b < 0) b += str.length + 1;
        a = Math.max(1, a); b = Math.min(str.length, b);
        return a > b ? '' : str.slice(a - 1, b);
      };
      g.split = (s, sep, cv) => {
        const str = String(s ?? ''), out = makeTable(), conv = cv === undefined || cv === null ? true : Boolean(cv);
        const parts = [];
        if (typeof sep === 'number') {
          const step = Math.max(1, Math.floor(sep));
          for (let i = 0; i < str.length; i += step) parts.push(str.slice(i, i + step));
        } else {
          const sp = sep === undefined || sep === null ? ',' : String(sep);
          for (const p of str.split(sp === '' ? '' : sp)) parts.push(p);
        }
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          out[i + 1] = (conv && p !== '' && !Number.isNaN(Number(p))) ? Number(p) : p;
        }
        out.__len = parts.length;
        return out;
      };
      g.chr = (...cs) => cs.map((c) => String.fromCharCode(Number(c) & 0xff)).join('');
      g.ord = (s, idx = 1) => { const str = String(s ?? ''), p = Math.floor(Number(idx)) - 1; return p >= 0 && p < str.length ? str.charCodeAt(p) : null; };
      g.flr = (x) => Math.floor(Number(x) || 0);
      g.ceil = (x) => Math.ceil(Number(x) || 0);
      g.abs = (x) => Math.abs(Number(x) || 0);
      g.sgn = (x) => (Number(x) < 0 ? -1 : 1);
      g.min = (a, b = 0) => Math.min(Number(a) || 0, Number(b) || 0);
      g.max = (a, b = 0) => Math.max(Number(a) || 0, Number(b) || 0);
      g.mid = (a, b, c) => { const x = Number(a) || 0, y = Number(b) || 0, z = Number(c) || 0; return x + y + z - Math.min(x, y, z) - Math.max(x, y, z); };
      g.sqrt = (x) => { const n = Number(x) || 0; return n <= 0 ? 0 : Math.sqrt(n); };
      g.sin = (x) => -Math.sin((Number(x) || 0) * Math.PI * 2);
      g.cos = (x) => Math.cos((Number(x) || 0) * Math.PI * 2);
      g.atan2 = (dx, dy) => { const a = Math.atan2(-(Number(dy) || 0), Number(dx) || 0) / (Math.PI * 2); return a < 0 ? a + 1 : a; };
      let rng = 0x12345678;
      g.srand = (s) => { rng = ((Math.floor((Number(s) || 1) * 65536) ^ 0x5a5a5a5a) >>> 0) || 1; };
      g.rnd = (x) => {
        rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
        const u = rng / 4294967296;
        if (isLuaTable(x)) { const l = tableLength(x); return l > 0 ? x[Math.floor(u * l) + 1] : null; }
        return u * (x === undefined || x === null ? 1 : Number(x));
      };
      g.band = (a, b) => (_toFix16(a) & _toFix16(b)) / 65536;
      g.bor = (a, b) => (_toFix16(a) | _toFix16(b)) / 65536;
      g.bxor = (a, b) => (_toFix16(a) ^ _toFix16(b)) / 65536;
      g.bnot = (a) => (~_toFix16(a)) / 65536;
      g.shl = (a, b) => (_toFix16(a) << (Number(b) & 31)) / 65536;
      g.shr = (a, b) => (_toFix16(a) >> (Number(b) & 31)) / 65536;
      g.lshr = (a, b) => (((_toFix16(a) >>> 0) >>> (Number(b) & 31)) | 0) / 65536;
      g.rotl = (a, b) => { const x = _toFix16(a) >>> 0, s = Number(b) & 31; return (((x << s) | (s ? (x >>> (32 - s)) : 0)) | 0) / 65536; };
      g.rotr = (a, b) => { const x = _toFix16(a) >>> 0, s = Number(b) & 31; return (((x >>> s) | (s ? (x << (32 - s)) : 0)) | 0) / 65536; };
      g.unpack = (t, i = 1, j) => {
        if (!isLuaTable(t)) return null;
        const a = Math.floor(Number(i) || 1);
        const b = j === undefined || j === null ? tableLength(t) : Math.floor(Number(j));
        const list = [];
        for (let k = a; k <= b; k++) list.push(t[k] !== undefined ? t[k] : null);
        return wrapMulti(list);
      };
      g.pack = (...args) => {
        const t = makeTable();
        for (let i = 0; i < args.length; i++) t[i + 1] = args[i];
        t.n = args.length;
        return t;
      };
      g.yield = YIELD_FN;
      g.cocreate = (fn) => ({ __p8Co: true, status: 'suspended', gen: null, fn });
      g.costatus = (co) => (co && co.__p8Co ? co.status : 'dead');
      g.coresume = (co, ...args) => {
        if (!co || !co.__p8Co || co.status === 'dead' || typeof co.fn !== 'function') {
          return wrapMulti([false, 'dead coroutine']);
        }
        try {
          if (!co.gen) co.gen = this._runCoGen(co.fn, args);
          co.status = 'running';
          const step = co.gen.next(args);
          if (step.done) {
            co.status = 'dead';
            const v = step.value;
            return wrapMulti(v && v[MULTI_TAG] ? [true, ...v.list] : (v !== undefined && v !== null ? [true, v] : [true]));
          }
          co.status = 'suspended';
          return wrapMulti([true, ...(step.value || [])]);
        } catch (err) {
          co.status = 'dead';
          if (err && err.__p8BudgetExceeded) throw err;
          return wrapMulti([false, err && err.message ? err.message : String(err)]);
        }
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
      if (val === null || val === undefined) {
        delete obj[key];
        if (obj.__len && typeof key === 'number' && key <= obj.__len) obj.__len = 0;
      } else obj[key] = val;
    }

    load(luaSource) {
      const ast = parsePico8Lua(luaSource || '');
      this.resetBudget(this.maxStepsPerRun * 4);
      const rootEnv = { vars: Object.create(null), parent: null, varargs: [] };
      this._execBlock(ast, rootEnv);
      return ast;
    }

    callGlobal(name, ...args) {
      const fn = this.globals[name];
      if (typeof fn !== 'function') return null;
      this.resetBudget(name === '_init' ? this.maxStepsPerRun * 4 : this.maxStepsPerRun);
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
          const vals = this._evalExprList(s.vals, env);
          for (let i = 0; i < s.names.length; i++) env.vars[s.names[i]] = vals[i] !== undefined ? vals[i] : null;
          return null;
        }
        case 'localfn': env.vars[s.name] = null; env.vars[s.name] = this._makeClosure(s.fn, env); return null;
        case 'assign': {
          const vals = this._evalExprList(s.vals, env);
          for (let i = 0; i < s.targets.length; i++) {
            const tgt = s.targets[i], val = vals[i] !== undefined ? vals[i] : null;
            if (tgt.k === 'var') this._assignVar(env, tgt.name, val);
            else if (tgt.k === 'prop') this._tableSet(this._evalExpr(tgt.obj, env), tgt.key, val);
            else if (tgt.k === 'idx') this._tableSet(this._evalExpr(tgt.obj, env), this._evalExpr(tgt.idx, env), val);
          }
          return null;
        }
        case 'expr': this._evalExpr(s.expr, env); return null;
        case 'do': return this._execBlock(s.body, _childEnv(env));
        case 'if': {
          for (let i = 0; i < s.branches.length; i++) if (isTruthy(this._evalExpr(s.branches[i].cond, env))) return this._execBlock(s.branches[i].body, _childEnv(env));
          return s.elseBody ? this._execBlock(s.elseBody, _childEnv(env)) : null;
        }
        case 'while':
        case 'repeat': {
          while (s.k === 'repeat' || isTruthy(this._evalExpr(s.cond, env))) {
            this._tickStep();
            const le = _childEnv(env), sig = this._execBlock(s.body, le);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
            if (s.k === 'repeat' && isTruthy(this._evalExpr(s.cond, le))) break;
          }
          return null;
        }
        case 'fornum': {
          const a = Number(this._evalExpr(s.start, env)) || 0, b = Number(this._evalExpr(s.stop, env)) || 0, st = s.step ? Number(this._evalExpr(s.step, env)) : 1;
          for (let v = a; st && (st > 0 ? v <= b : v >= b); v += st) {
            this._tickStep();
            const le = _childEnv(env); le.vars[s.name] = v;
            const sig = this._execBlock(s.body, le);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
          }
          return null;
        }
        case 'forin': {
          const fn = this._evalExpr(s.iters[0], env), st = s.iters[1] ? this._evalExpr(s.iters[1], env) : null;
          let ctrl = s.iters[2] ? this._evalExpr(s.iters[2], env) : null;
          while (typeof fn === 'function') {
            this._tickStep();
            const res = fn(st, ctrl), tup = res && res[MULTI_TAG] ? res.list : (Array.isArray(res) ? res : [res]);
            if (tup[0] == null) break;
            ctrl = tup[0];
            const le = _childEnv(env);
            for (let i = 0; i < s.names.length; i++) le.vars[s.names[i]] = tup[i] !== undefined ? tup[i] : null;
            const sig = this._execBlock(s.body, le);
            if (sig === BREAK_SIG) break;
            if (sig) return sig;
          }
          return null;
        }
        case 'break': return BREAK_SIG;
        case 'return': return { [RET_TAG]: true, val: wrapMulti(s.vals.length ? this._evalExprList(s.vals, env) : []) };
        default: return null;
      }
    }

    *_runCoGen(fn, args) {
      if (!fn.__p8Fn) return fn(...args);
      const n = fn.__p8Fn, ce = { vars: Object.create(null), parent: fn.__p8Env, varargs: n.vararg ? args.slice(n.params.length) : [] };
      for (let i = 0; i < n.params.length; i++) ce.vars[n.params[i]] = args[i] !== undefined ? args[i] : null;
      const sig = yield* this._execBlockGen(n.body, ce);
      return sig && sig[RET_TAG] ? sig.val : null;
    }

    *_execBlockGen(stmts, env) {
      for (let i = 0; i < stmts.length; i++) {
        const s = stmts[i];
        this._tickStep();
        let sig = null;
        if (s.k === 'expr' && (s.expr.k === 'call' || s.expr.k === 'mcall')) {
          const isM = s.expr.k === 'mcall';
          const obj = isM ? this._evalExpr(s.expr.obj, env) : null;
          const fn = isM ? this._tableGet(obj, s.expr.name) : this._evalExpr(s.expr.callee, env);
          const args = this._evalExprList(s.expr.args, env);
          const allArgs = isM ? [obj, ...args] : args;
          if (!isM && fn === YIELD_FN) yield args;
          else if (typeof fn === 'function' && fn.__p8Fn) yield* this._runCoGen(fn, allArgs);
          else if (typeof fn === 'function') fn(...allArgs);
        } else if (s.k === 'do') sig = yield* this._execBlockGen(s.body, _childEnv(env));
        else if (s.k === 'if') {
          let hit = false;
          for (let b = 0; b < s.branches.length; b++) {
            if (isTruthy(this._evalExpr(s.branches[b].cond, env))) {
              sig = yield* this._execBlockGen(s.branches[b].body, _childEnv(env));
              hit = true; break;
            }
          }
          if (!hit && s.elseBody) sig = yield* this._execBlockGen(s.elseBody, _childEnv(env));
        } else if (s.k === 'while' || s.k === 'repeat') {
          while (s.k === 'repeat' || isTruthy(this._evalExpr(s.cond, env))) {
            this._tickStep();
            const le = _childEnv(env), r = yield* this._execBlockGen(s.body, le);
            if (r === BREAK_SIG) break;
            if (r) { sig = r; break; }
            if (s.k === 'repeat' && isTruthy(this._evalExpr(s.cond, le))) break;
          }
        } else if (s.k === 'fornum') {
          const a = Number(this._evalExpr(s.start, env)) || 0, b = Number(this._evalExpr(s.stop, env)) || 0, st = s.step ? Number(this._evalExpr(s.step, env)) : 1;
          for (let v = a; st && (st > 0 ? v <= b : v >= b); v += st) {
            this._tickStep();
            const le = _childEnv(env); le.vars[s.name] = v;
            const r = yield* this._execBlockGen(s.body, le);
            if (r === BREAK_SIG) break;
            if (r) { sig = r; break; }
          }
        } else if (s.k === 'forin') {
          const fn = this._evalExpr(s.iters[0], env), st = s.iters[1] ? this._evalExpr(s.iters[1], env) : null;
          let ctrl = s.iters[2] ? this._evalExpr(s.iters[2], env) : null;
          while (typeof fn === 'function') {
            this._tickStep();
            const res = fn(st, ctrl), tup = res && res[MULTI_TAG] ? res.list : (Array.isArray(res) ? res : [res]);
            if (tup[0] === null || tup[0] === undefined) break;
            ctrl = tup[0];
            const le = _childEnv(env);
            for (let k = 0; k < s.names.length; k++) le.vars[s.names[k]] = tup[k] !== undefined ? tup[k] : null;
            const r = yield* this._execBlockGen(s.body, le);
            if (r === BREAK_SIG) break;
            if (r) { sig = r; break; }
          }
        } else sig = this._execStmt(s, env);
        if (sig) return sig;
      }
      return null;
    }

    _makeClosure(fnNode, capturedEnv) {
      const vm = this;
      const fn = function (...args) {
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
      fn.__p8Fn = fnNode;
      fn.__p8Env = capturedEnv;
      return fn;
    }

    _evalExprList(exprs, env) {
      const out = [];
      for (let i = 0; i < exprs.length; i++) {
        const isLast = i === exprs.length - 1;
        const v = isLast ? this._evalRaw(exprs[i], env) : this._evalExpr(exprs[i], env);
        if (isLast && v && typeof v === 'object' && v[MULTI_TAG]) {
          for (let j = 0; j < v.list.length; j++) out.push(v.list[j]);
        } else {
          out.push(v);
        }
      }
      return out;
    }

    _evalExpr(e, env) {
      return unwrapOne(this._evalRaw(e, env));
    }

    _evalRaw(e, env) {
      this._tickStep();
      switch (e.k) {
        case 'lit': return e.val;
        case 'var': return this._lookup(env, e.name);
        case 'vararg': return wrapMulti(env.varargs || []);
        case 'fn': return this._makeClosure(e, env);
        case 'table': {
          const t = makeTable();
          let arrIdx = 1;
          for (let i = 0; i < e.entries.length; i++) {
            const ent = e.entries[i];
            if (ent.key !== undefined) this._tableSet(t, ent.key, this._evalExpr(ent.val, env));
            else if (ent.kExpr) this._tableSet(t, this._evalExpr(ent.kExpr, env), this._evalExpr(ent.val, env));
            else if (i === e.entries.length - 1) {
              const v = this._evalRaw(ent.val, env);
              if (v && typeof v === 'object' && v[MULTI_TAG]) {
                for (let j = 0; j < v.list.length; j++) this._tableSet(t, arrIdx++, v.list[j]);
              } else this._tableSet(t, arrIdx++, v);
            } else this._tableSet(t, arrIdx++, this._evalExpr(ent.val, env));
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
          const args = this._evalExprList(e.args, env);
          return fn(...args);
        }
        case 'mcall': {
          const obj = this._evalExpr(e.obj, env);
          const fn = this._tableGet(obj, e.name);
          if (typeof fn !== 'function') return null;
          const args = this._evalExprList(e.args, env);
          return fn(obj, ...args);
        }
        case 'un': {
          const v = this._evalExpr(e.a, env);
          if (e.op === '-') return -(Number(v) || 0);
          if (e.op === 'not') return !isTruthy(v);
          if (e.op === '#') return tableLength(v);
          if (e.op === '~') return (~_toFix16(v)) / 65536;
          const pk = e.op === '@' ? this.globals.peek : e.op === '%' ? this.globals.peek2 : this.globals.peek4;
          return typeof pk === 'function' ? pk(v) : 0;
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
