/**
 * static/player/ast-bbc-basic.js — Clean-Room CSP-Safe BBC BASIC II Interpreter
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:bbc-vm) mount (0 KB initial boot; zero dynamic code compilation; zero copyrighted ROMs).
 */

(function (global) {
  'use strict';

  function splitStatements(lineText) {
    const out = [];
    let cur = '', inStr = false, i = 0;
    const n = lineText.length;
    while (i < n) {
      const ch = lineText[i];
      if (inStr) {
        cur += ch;
        if (ch === '"') {
          if (i + 1 < n && lineText[i + 1] === '"') { cur += '"'; i += 2; continue; }
          inStr = false;
        }
        i++; continue;
      }
      if (ch === '"') { inStr = true; cur += ch; i++; continue; }
      if (cur.trim().length === 0) {
        const rest = lineText.slice(i);
        if (/^(?:REM\b|DATA\b|IF\b|ON\s+ERROR\b|\*)/i.test(rest)) { out.push(rest.trim()); return out; }
      }
      if (ch === ':') {
        const s = cur.trim();
        if (s) out.push(s);
        cur = ''; i++; continue;
      }
      cur += ch; i++;
    }
    const tail = cur.trim();
    if (tail) out.push(tail);
    return out;
  }

  function findTopLevelKeyword(str, kw) {
    const up = kw.toUpperCase(), len = up.length;
    let inStr = false, depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) { if (ch === '"') { if (str[i + 1] === '"') i++; else inStr = false; } continue; }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '(') { depth++; continue; }
      if (ch === ')') { if (depth > 0) depth--; continue; }
      if (depth === 0 && str.slice(i, i + len).toUpperCase() === up) {
        const prev = i > 0 ? str[i - 1] : ' ';
        const next = i + len < str.length ? str[i + len] : ' ';
        if (!/[A-Za-z0-9_$%]/.test(prev) && !/[A-Za-z0-9_$%]/.test(next)) return i;
      }
    }
    return -1;
  }

  function findMatchingElse(str) {
    let inStr = false, depth = 0, ifDepth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) { if (ch === '"') { if (str[i + 1] === '"') i++; else inStr = false; } continue; }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '(') { depth++; continue; }
      if (ch === ')') { if (depth > 0) depth--; continue; }
      if (depth !== 0) continue;
      const prev = i > 0 ? str[i - 1] : ' ';
      if (/[A-Za-z0-9_$%]/.test(prev)) continue;
      const sub2 = str.slice(i, i + 2).toUpperCase();
      if (sub2 === 'IF' && !/[A-Za-z0-9_$%]/.test(str[i + 2] || ' ')) { ifDepth++; i++; continue; }
      const sub4 = str.slice(i, i + 4).toUpperCase();
      if (sub4 === 'ELSE' && !/[A-Za-z0-9_$%]/.test(str[i + 4] || ' ')) {
        if (ifDepth === 0) return i;
        ifDepth--; i += 3;
      }
    }
    return -1;
  }

  function splitTopLevelCommas(str) {
    const parts = [];
    let cur = '', inStr = false, depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        cur += ch;
        if (ch === '"') { if (str[i + 1] === '"') { cur += '"'; i++; } else inStr = false; }
        continue;
      }
      if (ch === '"') { inStr = true; cur += ch; continue; }
      if (ch === '(') { depth++; cur += ch; continue; }
      if (ch === ')') { if (depth > 0) depth--; cur += ch; continue; }
      if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim().length > 0 || parts.length > 0) parts.push(cur.trim());
    return parts;
  }

  function tokenizeExpr(src) {
    const tokens = [];
    let i = 0;
    const n = src.length;
    while (i < n) {
      const ch = src[i];
      if (ch <= ' ') { i++; continue; }
      const s = i;

      if (ch === '"') {
        let str = '';
        i++;
        while (i < n) {
          if (src[i] === '"') {
            if (src[i + 1] === '"') { str += '"'; i += 2; continue; }
            i++; break;
          }
          str += src[i++];
        }
        tokens.push({ t: 'str', v: str, s, e: i });
        continue;
      }

      if (ch === '&') {
        i++;
        let hex = '';
        while (i < n && /[0-9A-Fa-f]/.test(src[i])) hex += src[i++];
        tokens.push({ t: 'num', v: parseInt(hex || '0', 16) | 0, s, e: i });
        continue;
      }

      if (ch === '@' && src[i + 1] === '%') {
        i += 2;
        tokens.push({ t: 'id', v: '@%', u: '@%', s, e: i });
        continue;
      }

      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && src[i + 1] >= '0' && src[i + 1] <= '9')) {
        let num = '';
        while (i < n && /[0-9.]/.test(src[i])) num += src[i++];
        if (i < n && /^[Ee][+-]?\d/.test(src.slice(i))) {
          num += src[i++];
          if (src[i] === '+' || src[i] === '-') num += src[i++];
          while (i < n && /[0-9]/.test(src[i])) num += src[i++];
        }
        tokens.push({ t: 'num', v: parseFloat(num) || 0, s, e: i });
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let id = '';
        while (i < n && /[A-Za-z0-9_]/.test(src[i])) id += src[i++];
        if (i < n && (src[i] === '$' || src[i] === '%')) id += src[i++];
        const up = id.toUpperCase();
        if (up === 'AND' || up === 'OR' || up === 'EOR' || up === 'NOT' || up === 'DIV' || up === 'MOD') {
          tokens.push({ t: 'op', v: up, s, e: i });
        } else {
          tokens.push({ t: 'id', v: id, u: up, s, e: i });
        }
        continue;
      }

      const two = src.slice(i, i + 2);
      if (two === '<>' || two === '<=' || two === '>=' || two === '<<' || two === '>>') {
        i += 2;
        tokens.push({ t: 'op', v: two, s, e: i });
        continue;
      }
      if ("+-*/^=<>(),;~?!$#':".indexOf(ch) !== -1) {
        const isPunct = "(),;':".indexOf(ch) !== -1;
        i++;
        tokens.push({ t: isPunct ? ch : 'op', v: ch, s, e: i });
        continue;
      }
      i++;
    }
    return tokens;
  }

  function parseDefHeader(st) {
    const m = /^DEF\s+(PROC|FN)([A-Za-z0-9_$%]+)\s*(.*)$/i.exec(st);
    if (!m) return null;
    const kind = m[1].toUpperCase(), name = m[2];
    let rest = (m[3] || '').trim(), params = [];
    if (rest.startsWith('(')) {
      let depth = 0, endIdx = -1;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '(') depth++;
        else if (rest[i] === ')') { depth--; if (depth === 0) { endIdx = i; break; } }
      }
      if (endIdx > 0) {
        params = splitTopLevelCommas(rest.slice(1, endIdx)).map((s) => s.trim()).filter(Boolean);
        rest = rest.slice(endIdx + 1).trim();
      }
    }
    return { kind, name, params, inlineRet: kind === 'FN' && rest.startsWith('=') ? rest.slice(1) : null };
  }

  const BUILTIN_FNS = new Set([
    'ABS', 'SGN', 'INT', 'SQR', 'SIN', 'COS', 'TAN', 'ASN', 'ACS', 'ATN',
    'RAD', 'DEG', 'LN', 'LOG', 'EXP', 'RND', 'LEN', 'ASC', 'CHR$', 'STR$',
    'VAL', 'LEFT$', 'RIGHT$', 'MID$', 'INSTR', 'STRING$', 'INKEY', 'INKEY$',
    'POINT', 'ADVAL', 'EVAL', 'USR', 'OPENIN', 'OPENOUT', 'OPENUP'
  ]);

  class BbcBasicVM {
    constructor(host, options = {}) {
      this.host = host || {};
      this.maxStepsPerTick = Math.max(200, options.maxStepsPerTick || 3500);
      this.caseSensitive = options.caseSensitive !== false;
      this.pageAddr = options.pageAddr || 0x1900;
      this.lomemAddr = 0x2000;
      this.himemAddr = 0x7c00;
      this.budgetHits = 0;
      this.resetAll();
    }

    resetAll() {
      this.lines = [];
      this.lineIdxByNum = new Map();
      this.procMap = new Map();
      this.fnMap = new Map();
      this.dataItems = [];
      this.dataLineOffsets = new Map();
      this.dataPtr = 0;

      this.vars = Object.create(null);
      this.arrays = Object.create(null);
      this.forStack = [];
      this.repeatStack = [];
      this.whileStack = [];
      this.gosubStack = [];
      this.procStack = [];
      this.inlineQueue = [];

      this.pcLine = 0;
      this.pcStmt = 0;
      this.running = false;
      this.halted = false;
      this.waiting = null;
      this.lastError = null;
      this.lastRnd = 0.5;
      this.timeBaseMs = Date.now();
      this.timeOffsetCs = 0;
      this.totalSteps = 0;
    }

    _restartProgram() {
      this.vars = Object.create(null);
      this.arrays = Object.create(null);
      this.forStack = [];
      this.repeatStack = [];
      this.whileStack = [];
      this.gosubStack = [];
      this.procStack = [];
      this.inlineQueue = [];
      this.dataPtr = 0;
      this.waiting = null;
      this.pcLine = 0;
      this.pcStmt = 0;
      this.running = this.lines.length > 0;
      this.halted = !this.running;
    }

    load(source) {
      this.resetAll();
      const rawLines = String(source || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
      const parsed = [];
      let autoNum = 10;

      for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i].trim();
        if (!line) continue;
        const m = /^(\d+)\s*(.*)$/.exec(line);
        let num, body;
        if (m) {
          num = parseInt(m[1], 10);
          body = m[2].trim();
          autoNum = Math.max(autoNum, num + 10);
        } else {
          num = autoNum; body = line; autoNum += 10;
        }
        parsed.push({ num, text: body, stmts: splitStatements(body) });
      }

      parsed.sort((a, b) => a.num - b.num);
      const dedup = [];
      for (let i = 0; i < parsed.length; i++) {
        if (dedup.length && dedup[dedup.length - 1].num === parsed[i].num) dedup[dedup.length - 1] = parsed[i];
        else dedup.push(parsed[i]);
      }
      this.lines = dedup;

      for (let li = 0; li < this.lines.length; li++) {
        const ln = this.lines[li];
        this.lineIdxByNum.set(ln.num, li);
        this.dataLineOffsets.set(ln.num, this.dataItems.length);
        for (let si = 0; si < ln.stmts.length; si++) {
          const st = ln.stmts[si];
          const dm = /^DATA\b\s*(.*)$/i.exec(st);
          if (dm) {
            const parts = splitTopLevelCommas(dm[1]);
            for (let k = 0; k < parts.length; k++) {
              let item = parts[k].trim();
              if (item.startsWith('"') && item.endsWith('"') && item.length >= 2) {
                item = item.slice(1, -1).replace(/""/g, '"');
              }
              this.dataItems.push(item);
            }
          }
          const ph = parseDefHeader(st);
          if (ph) {
            const entry = { lineIdx: li, stmtIdx: si, params: ph.params, inlineRet: ph.inlineRet };
            const map = ph.kind === 'PROC' ? this.procMap : this.fnMap;
            map.set(ph.name, entry);
            const up = ph.name.toUpperCase();
            if (!map.has(up)) map.set(up, entry);
          }
        }
      }

      this.pcLine = 0;
      this.pcStmt = 0;
      this.running = this.lines.length > 0;
      this.halted = !this.running;
    }

    getCurrentLineNumber() { return this.lines[this.pcLine] ? this.lines[this.pcLine].num : 0; }

    _getTimeCs() {
      const base = this.host && this.host.getTimeCs ? this.host.getTimeCs() : Math.floor((Date.now() - this.timeBaseMs) / 10);
      return base + this.timeOffsetCs;
    }

    _defaultVarVal(name) { return name.endsWith('$') ? '' : 0; }
    _varKey(name) { return this.caseSensitive ? name : name.toUpperCase(); }

    _resIntAddr(name) {
      if (name === '@%') return 0x0400;
      if (name.length === 2 && name[1] === '%') {
        const c = name.charCodeAt(0);
        if (c >= 65 && c <= 90) return 0x0404 + (c - 65) * 4;
      }
      return -1;
    }

    _getVar(name) {
      const ra = this._resIntAddr(name);
      if (ra >= 0 && this.host.readWord) return this.host.readWord(ra);
      const k = this._varKey(name);
      return k in this.vars ? this.vars[k] : this._defaultVarVal(k);
    }

    _setVar(name, val) {
      const k = this._varKey(name);
      let v;
      if (k.endsWith('$')) v = String(val ?? '');
      else if (k.endsWith('%')) v = (Number(val) || 0) | 0;
      else v = Number(val) || 0;
      this.vars[k] = v;
      const ra = this._resIntAddr(name);
      if (ra >= 0 && this.host.writeWord) this.host.writeWord(ra, v);
    }

    _getArrayEl(name, indices) {
      const k = this._varKey(name);
      const arr = this.arrays[k];
      if (!arr) return this._defaultVarVal(k);
      const flat = this._flatIndex(arr.dims, indices);
      return flat >= 0 && flat < arr.data.length ? arr.data[flat] : this._defaultVarVal(k);
    }

    _setArrayEl(name, indices, val) {
      const k = this._varKey(name);
      let arr = this.arrays[k];
      if (!arr) {
        const dims = indices.map(() => 11);
        arr = { dims, data: new Array(dims.reduce((a, b) => a * b, 1)).fill(this._defaultVarVal(k)) };
        this.arrays[k] = arr;
      }
      const flat = this._flatIndex(arr.dims, indices);
      if (flat >= 0 && flat < arr.data.length) {
        arr.data[flat] = k.endsWith('$') ? String(val ?? '') : k.endsWith('%') ? ((Number(val) || 0) | 0) : (Number(val) || 0);
      }
    }

    _flatIndex(dims, indices) {
      let idx = 0;
      for (let i = 0; i < dims.length; i++) {
        const v = Math.floor(Number(indices[i]) || 0);
        if (v < 0 || v >= dims[i]) return -1;
        idx = idx * dims[i] + v;
      }
      return idx;
    }

    evalExpr(src) {
      const tokens = tokenizeExpr(String(src || ''));
      if (!tokens.length) return 0;
      return this._parseOr({ toks: tokens, pos: 0 });
    }

    _peek(p) { return p.toks[p.pos] || null; }
    _next(p) { return p.toks[p.pos++] || null; }

    _parseOr(p) {
      let left = this._parseAnd(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || (t.v !== 'OR' && t.v !== 'EOR')) break;
        this._next(p);
        const right = this._parseAnd(p);
        left = t.v === 'OR' ? ((Number(left) | 0) | (Number(right) | 0)) : ((Number(left) | 0) ^ (Number(right) | 0));
      }
      return left;
    }

    _parseAnd(p) {
      let left = this._parseCmp(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || t.v !== 'AND') break;
        this._next(p);
        const right = this._parseCmp(p);
        left = (Number(left) | 0) & (Number(right) | 0);
      }
      return left;
    }

    _parseCmp(p) {
      let left = this._parseAdd(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || (t.v !== '=' && t.v !== '<>' && t.v !== '<' && t.v !== '<=' && t.v !== '>' && t.v !== '>=')) break;
        this._next(p);
        const right = this._parseAdd(p);
        const isStr = typeof left === 'string' && typeof right === 'string';
        const a = isStr ? left : (Number(left) || 0), b = isStr ? right : (Number(right) || 0);
        const ok = t.v === '=' ? a === b : t.v === '<>' ? a !== b : t.v === '<' ? a < b : t.v === '<=' ? a <= b : t.v === '>' ? a > b : a >= b;
        left = ok ? -1 : 0;
      }
      return left;
    }

    _parseAdd(p) {
      let left = this._parseMul(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || (t.v !== '+' && t.v !== '-')) break;
        this._next(p);
        const right = this._parseMul(p);
        left = t.v === '+'
          ? ((typeof left === 'string' || typeof right === 'string') ? String(left ?? '') + String(right ?? '') : (Number(left) || 0) + (Number(right) || 0))
          : (Number(left) || 0) - (Number(right) || 0);
      }
      return left;
    }

    _parseMul(p) {
      let left = this._parsePow(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || (t.v !== '*' && t.v !== '/' && t.v !== 'DIV' && t.v !== 'MOD')) break;
        this._next(p);
        const right = this._parsePow(p);
        const a = Number(left) || 0, b = Number(right) || 0;
        left = t.v === '*' ? a * b : b === 0 ? 0 : t.v === '/' ? a / b : t.v === 'DIV' ? Math.trunc(a / b) : ((a | 0) % (b | 0));
      }
      return left;
    }

    _parsePow(p) {
      const left = this._parseUnary(p);
      const t = this._peek(p);
      if (t && t.t === 'op' && t.v === '^') {
        this._next(p);
        return Math.pow(Number(left) || 0, Number(this._parsePow(p)) || 0);
      }
      return left;
    }

    _parseUnary(p) {
      const t = this._peek(p);
      if (t && t.t === 'op') {
        if (t.v === '-') { this._next(p); return -(Number(this._parseUnary(p)) || 0); }
        if (t.v === '+') { this._next(p); return Number(this._parseUnary(p)) || 0; }
        if (t.v === 'NOT') { this._next(p); return ~(Number(this._parseUnary(p)) | 0); }
        if (t.v === '?') { this._next(p); return this.host.readByte ? this.host.readByte(Number(this._parseUnary(p)) | 0) : 0; }
        if (t.v === '!') { this._next(p); return this.host.readWord ? this.host.readWord(Number(this._parseUnary(p)) | 0) : 0; }
        if (t.v === '$') { this._next(p); return this.host.readStr ? this.host.readStr(Number(this._parseUnary(p)) | 0) : ''; }
      }
      let val = this._parsePrimary(p);
      while (this._peek(p) && this._peek(p).t === 'op' && (this._peek(p).v === '?' || this._peek(p).v === '!')) {
        const op = this._next(p).v;
        const addr = ((Number(val) | 0) + (Number(this._parsePrimary(p)) | 0)) & 0xffff;
        val = op === '?' ? (this.host.readByte ? this.host.readByte(addr) : 0) : (this.host.readWord ? this.host.readWord(addr) : 0);
      }
      return val;
    }

    _parseArgList(p) {
      const args = [];
      if (!this._peek(p) || this._peek(p).t !== '(') return args;
      this._next(p);
      if (this._peek(p) && this._peek(p).t === ')') { this._next(p); return args; }
      while (this._peek(p)) {
        args.push(this._parseOr(p));
        if (this._peek(p) && this._peek(p).t === ',') { this._next(p); continue; }
        break;
      }
      if (this._peek(p) && this._peek(p).t === ')') this._next(p);
      return args;
    }

    _parsePrimary(p) {
      const t = this._next(p);
      if (!t) return 0;
      if (t.t === 'num' || t.t === 'str') return t.v;
      if (t.t === '(') {
        const v = this._parseOr(p);
        if (this._peek(p) && this._peek(p).t === ')') this._next(p);
        return v;
      }
      if (t.t === 'id') {
        const u = t.u;
        if (u === 'PI') return Math.PI;
        if (u === 'TRUE') return -1;
        if (u === 'FALSE') return 0;
        if (u === 'TIME') return this._getTimeCs();
        if (u === 'POS') return this.host.getPos ? this.host.getPos() : 0;
        if (u === 'VPOS') return this.host.getVpos ? this.host.getVpos() : 0;
        if (u === 'COUNT') return this.host.getCount ? this.host.getCount() : 0;
        if (u === 'GET') return this.host.readKeyChar ? this.host.readKeyChar() : 0;
        if (u === 'GET$') return String.fromCharCode(this.host.readKeyChar ? this.host.readKeyChar() : 0);
        if (u === 'PAGE') return this.pageAddr;
        if (u === 'LOMEM') return this.lomemAddr;
        if (u === 'HIMEM') return this.himemAddr;
        if (u === 'TOP') return this.host.getTop ? this.host.getTop(this.pageAddr) : (this.pageAddr + 0x400);
        if (u === 'ERR' || u === 'ERL') return 0;
        if (u === 'INKEY$' && (!this._peek(p) || this._peek(p).t !== '(')) {
          const code = this.host.inkey ? this.host.inkey(0) : -1;
          return code >= 0 ? String.fromCharCode(code) : '';
        }
        if (u === 'BGET' || u === 'EOF' || u === 'EXT') {
          if (this._peek(p) && this._peek(p).t === 'op' && this._peek(p).v === '#') this._next(p);
          const ch = Math.floor(Number(this._parseUnary(p)) || 0);
          return u === 'BGET' ? (this.host.bget ? this.host.bget(ch) : 0) : u === 'EOF' ? (this.host.eof && this.host.eof(ch) ? -1 : 0) : (this.host.ext ? this.host.ext(ch) : 0);
        }
        if (u === 'RND' && (!this._peek(p) || this._peek(p).t !== '(')) return (Math.random() * 0x7fffffff) | 0;

        if (u.startsWith('FN') && u.length > 2) {
          const fnName = t.v.slice(2);
          const args = (this._peek(p) && this._peek(p).t === '(') ? this._parseArgList(p) : [];
          return this._callUserFn(fnName, args);
        }

        if (BUILTIN_FNS.has(u)) {
          if (u === 'STR$' && this._peek(p) && this._peek(p).t === 'op' && this._peek(p).v === '~') {
            this._next(p);
            return ((Number(this._parseUnary(p)) >>> 0).toString(16).toUpperCase());
          }
          const args = (this._peek(p) && this._peek(p).t === '(') ? this._parseArgList(p) : [this._parseUnary(p)];
          return this._callBuiltin(u, args);
        }

        if (this._peek(p) && this._peek(p).t === '(') {
          return this._getArrayEl(t.v, this._parseArgList(p));
        }

        return this._getVar(t.v);
      }
      return 0;
    }

    _callBuiltin(u, args) {
      const n0 = Number(args[0]) || 0, n1 = Number(args[1]) || 0, s0 = String(args[0] ?? '');
      switch (u) {
        case 'ABS': return Math.abs(n0);
        case 'SGN': return n0 > 0 ? 1 : (n0 < 0 ? -1 : 0);
        case 'INT': return Math.floor(n0);
        case 'SQR': return Math.sqrt(Math.max(0, n0));
        case 'SIN': return Math.sin(n0);
        case 'COS': return Math.cos(n0);
        case 'TAN': return Math.tan(n0);
        case 'ASN': return Math.asin(Math.max(-1, Math.min(1, n0)));
        case 'ACS': return Math.acos(Math.max(-1, Math.min(1, n0)));
        case 'ATN': return Math.atan(n0);
        case 'RAD': return (n0 * Math.PI) / 180;
        case 'DEG': return (n0 * 180) / Math.PI;
        case 'LN': return n0 > 0 ? Math.log(n0) : 0;
        case 'LOG': return n0 > 0 ? Math.log10(n0) : 0;
        case 'EXP': return Math.exp(n0);
        case 'RND': {
          const k = Math.floor(n0);
          if (k === 0) return this.lastRnd;
          if (k === 1) { this.lastRnd = Math.random(); return this.lastRnd; }
          if (k > 1) { this.lastRnd = Math.random(); return Math.floor(this.lastRnd * k) + 1; }
          return (Math.random() * 0x7fffffff) | 0;
        }
        case 'LEN': return s0.length;
        case 'ASC': return s0.length ? s0.charCodeAt(0) : -1;
        case 'CHR$': return String.fromCharCode(n0 & 0xff);
        case 'STR$': return String(n0);
        case 'VAL': return parseFloat(s0) || 0;
        case 'LEFT$': return s0.slice(0, Math.max(0, Math.floor(n1)));
        case 'RIGHT$': return n1 <= 0 ? '' : s0.slice(-Math.floor(n1));
        case 'MID$': {
          const start = Math.max(0, Math.floor(n1) - 1);
          const count = args.length >= 3 ? Math.max(0, Math.floor(Number(args[2]) || 0)) : s0.length;
          return s0.slice(start, start + count);
        }
        case 'INSTR': {
          const start = args.length >= 3 ? Math.max(0, Math.floor(Number(args[2]) || 1) - 1) : 0;
          const idx = s0.indexOf(String(args[1] ?? ''), start);
          return idx >= 0 ? idx + 1 : 0;
        }
        case 'STRING$': return String(args[1] ?? '').repeat(Math.max(0, Math.min(255, Math.floor(n0))));
        case 'INKEY': return this.host.inkey ? this.host.inkey(Math.floor(n0)) : -1;
        case 'INKEY$': {
          const code = this.host.inkey ? this.host.inkey(Math.floor(n0)) : -1;
          return code >= 0 ? String.fromCharCode(code) : '';
        }
        case 'POINT': return this.host.point ? this.host.point(n0, n1) : 0;
        case 'ADVAL': return 0;
        case 'EVAL': return this.evalExpr(s0);
        case 'USR': return this.host.call6502 ? this.host.call6502(n0 & 0xffff, this._getVar('A%') | 0, this._getVar('X%') | 0, this._getVar('Y%') | 0) : 0;
        case 'OPENIN': return this.host.openFile ? this.host.openFile(s0, 'r') : 0;
        case 'OPENOUT': return this.host.openFile ? this.host.openFile(s0, 'w') : 0;
        case 'OPENUP': return this.host.openFile ? this.host.openFile(s0, 'rw') : 0;
        default: return 0;
      }
    }

    _bindParams(params, argVals) {
      const savedLocals = [];
      for (let i = 0; i < params.length; i++) {
        const pn = params[i];
        const val = argVals[i] !== undefined ? argVals[i] : this._defaultVarVal(pn);
        if (pn.startsWith('$') || pn.startsWith('?') || pn.startsWith('!')) {
          this._assignTarget(pn, val);
        } else if (pn.includes('(')) {
          savedLocals.push({ target: pn, val: this.evalExpr(pn) });
          this._assignTarget(pn, val);
        } else {
          const k = this._varKey(pn);
          const ra = this._resIntAddr(pn);
          const prev = ra >= 0 ? this._getVar(pn) : (k in this.vars ? this.vars[k] : undefined);
          savedLocals.push({ name: pn, k, val: prev, isRes: ra >= 0 });
          this._setVar(pn, val);
        }
      }
      return savedLocals;
    }

    _restoreLocals(saved) {
      for (let i = saved.length - 1; i >= 0; i--) {
        const s = saved[i];
        if (s.target) this._assignTarget(s.target, s.val);
        else if (s.val === undefined && !s.isRes) delete this.vars[s.k];
        else this._setVar(s.name, s.val);
      }
    }

    _callUserFn(name, args) {
      const def = this.fnMap.get(name) || this.fnMap.get(name.toUpperCase());
      if (!def) return 0;
      const savedPcLine = this.pcLine, savedPcStmt = this.pcStmt, savedQueue = this.inlineQueue;
      const savedLocals = this._bindParams(def.params, args);
      const frame = { kind: 'FN', savedLocals, returnVal: 0, done: false };
      this.procStack.push(frame);
      this.inlineQueue = [];
      if (def.inlineRet !== null && def.inlineRet !== undefined) {
        frame.returnVal = this.evalExpr(def.inlineRet);
        frame.done = true;
      } else {
        this.pcLine = def.lineIdx;
        this.pcStmt = def.stmtIdx + 1;
        let guard = 2000;
        while (!frame.done && guard-- > 0 && this.pcLine < this.lines.length) this._stepOneStatement();
      }
      this._restoreLocals(frame.savedLocals);
      const idx = this.procStack.lastIndexOf(frame);
      if (idx >= 0) this.procStack.splice(idx, 1);
      this.pcLine = savedPcLine; this.pcStmt = savedPcStmt; this.inlineQueue = savedQueue;
      return frame.returnVal;
    }

    runStepBudget(budget) {
      if (!this.running || this.halted) return;
      const limit = budget || this.maxStepsPerTick;
      if (this.waiting && !this._pollWaitState()) return;
      let steps = 0;
      while (this.running && !this.halted && !this.waiting && steps < limit) {
        this._stepOneStatement();
        steps++;
        this.totalSteps++;
        if (this.host.consumeYield && this.host.consumeYield()) break;
      }
      if (steps >= limit && this.running && !this.halted && !this.waiting) this.budgetHits++;
    }

    _pollWaitState() {
      const w = this.waiting;
      if (!w) return true;
      if (w.type === 'input') {
        if (!this.host.pollInputLine) return false;
        const line = this.host.pollInputLine();
        if (line === null || line === undefined) return false;
        const rawVals = w.targets.length === 1 ? [line] : line.split(',');
        for (let i = 0; i < w.targets.length; i++) {
          const val = rawVals[i] !== undefined ? rawVals[i].trim() : '';
          this._assignTarget(w.targets[i], /\$\s*(?:\(|$)/.test(w.targets[i]) ? val : (parseFloat(val) || 0));
        }
        this.waiting = null;
        return true;
      }
      if (w.type === 'get') {
        const ch = this.host.pollKeyChar ? this.host.pollKeyChar() : -1;
        if (ch < 0) return false;
        this._assignTarget(w.target, w.isStr ? String.fromCharCode(ch) : ch);
        this.waiting = null;
        return true;
      }
      if (w.type === 'inkey') {
        const ch = this.host.pollKeyChar ? this.host.pollKeyChar() : -1;
        if (ch >= 0) {
          this._assignTarget(w.target, w.isStr ? String.fromCharCode(ch) : ch);
          this.waiting = null;
          return true;
        }
        if (this._getTimeCs() >= w.untilCs) {
          this._assignTarget(w.target, w.isStr ? '' : -1);
          this.waiting = null;
          return true;
        }
        return false;
      }
      if (w.type === 'sleep') {
        if (this._getTimeCs() < w.untilCs) return false;
        this.waiting = null;
        return true;
      }
      return true;
    }

    _advancePc() {
      if (this.inlineQueue.length > 0) return;
      const ln = this.lines[this.pcLine];
      if (!ln) return;
      this.pcStmt++;
      if (this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; }
    }

    _jumpToLine(lineNum) {
      const target = Math.floor(Number(lineNum) || 0);
      let idx = this.lineIdxByNum.get(target);
      if (idx === undefined) idx = this.lines.findIndex((l) => l.num >= target);
      if (idx < 0 || idx >= this.lines.length) { this.running = false; this.halted = true; return; }
      this.inlineQueue = [];
      this.pcLine = idx;
      this.pcStmt = 0;
    }

    _stepOneStatement() {
      let stmt;
      if (this.inlineQueue.length > 0) {
        stmt = this.inlineQueue.shift();
      } else {
        const ln = this.lines[this.pcLine];
        if (!ln) { this.running = false; this.halted = true; return; }
        if (this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; return; }
        stmt = ln.stmts[this.pcStmt];
        this._advancePc();
      }
      if (stmt) this._execStatement(stmt);
    }

    _execIf(body) {
      const toks = tokenizeExpr(body);
      if (!toks.length) return;
      const p = { toks, pos: 0 };
      const cond = Number(this._parseOr(p)) !== 0;
      const nextTok = this._peek(p);
      if (!nextTok) return;
      let rest;
      if (nextTok.t === 'id' && nextTok.u === 'THEN') {
        rest = body.slice(nextTok.e).trim();
      } else if (nextTok.t === ':') {
        rest = body.slice(nextTok.e).trim();
      } else {
        rest = body.slice(nextTok.s).trim();
      }
      const elseIdx = findMatchingElse(rest);
      const thenPart = elseIdx >= 0 ? rest.slice(0, elseIdx).replace(/:$/, '').trim() : rest;
      const elsePart = elseIdx >= 0 ? rest.slice(elseIdx + 4).trim() : '';
      const chosen = cond ? thenPart : elsePart;
      if (!chosen) return;
      if (/^\d+$/.test(chosen)) this._jumpToLine(parseInt(chosen, 10));
      else this.inlineQueue = splitStatements(chosen).concat(this.inlineQueue);
    }

    _execStatement(stmt) {
      const s = stmt.trim();
      if (!s || /^REM\b/i.test(s) || /^DATA\b/i.test(s) || /^ELSE\b/i.test(s)) return;
      if (s.startsWith('*')) { if (this.host.oscli) this.host.oscli(s.slice(1).trim()); return; }

      if (s.startsWith('=')) {
        const val = this.evalExpr(s.slice(1));
        for (let i = this.procStack.length - 1; i >= 0; i--) {
          if (this.procStack[i].kind === 'FN') {
            this.procStack[i].returnVal = val;
            this.procStack[i].done = true;
            return;
          }
        }
        return;
      }

      if (/^DEF\s+(PROC|FN)/i.test(s)) {
        // Real BBC BASIC II allows one DEF PROC to fall straight through into another DEF PROC
        if (this.procStack.length > 0) return;
        if (/^DEF\s+PROC/i.test(s)) {
          while (this.pcLine < this.lines.length) {
            const ln = this.lines[this.pcLine];
            while (this.pcStmt < ln.stmts.length) {
              if (/^ENDPROC\b/i.test(ln.stmts[this.pcStmt++])) {
                if (this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; }
                return;
              }
            }
            this.pcLine++; this.pcStmt = 0;
          }
        } else { this.pcLine++; this.pcStmt = 0; }
        return;
      }

      const procCall = /^PROC([A-Za-z0-9_$%]+)\s*(?:\((.*)\))?$/i.exec(s);
      if (procCall) {
        const def = this.procMap.get(procCall[1]) || this.procMap.get(procCall[1].toUpperCase());
        if (!def) return;
        const argVals = procCall[2] ? splitTopLevelCommas(procCall[2]).map((a) => this.evalExpr(a)) : [];
        const savedLocals = this._bindParams(def.params, argVals);
        this.procStack.push({ kind: 'PROC', retLine: this.pcLine, retStmt: this.pcStmt, retQueue: this.inlineQueue.slice(), savedLocals });
        this.inlineQueue = [];
        this.pcLine = def.lineIdx;
        this.pcStmt = def.stmtIdx + 1;
        return;
      }

      if (/^ENDPROC\b/i.test(s)) {
        const frame = this.procStack.pop();
        if (frame && frame.kind === 'PROC') {
          this._restoreLocals(frame.savedLocals);
          this.pcLine = frame.retLine; this.pcStmt = frame.retStmt; this.inlineQueue = frame.retQueue || [];
        }
        return;
      }

      if (/^LOCAL\b/i.test(s)) {
        const top = this.procStack[this.procStack.length - 1];
        if (!top) return;
        const names = s.slice(5).split(',').map((v) => v.trim()).filter(Boolean);
        for (let i = 0; i < names.length; i++) {
          const vn = names[i], k = this._varKey(vn), ra = this._resIntAddr(vn);
          const prev = ra >= 0 ? this._getVar(vn) : (k in this.vars ? this.vars[k] : undefined);
          top.savedLocals.push({ name: vn, k, val: prev, isRes: ra >= 0 });
          this._setVar(vn, this._defaultVarVal(k));
        }
        return;
      }

      if (/^IF\b/i.test(s)) { this._execIf(s.slice(2).trim()); return; }

      let m;
      if ((m = /^GOTO\b\s*(.+)$/i.exec(s))) { this._jumpToLine(this.evalExpr(m[1])); return; }
      if ((m = /^GOSUB\b\s*(.+)$/i.exec(s))) {
        this.gosubStack.push({ line: this.pcLine, stmt: this.pcStmt, queue: this.inlineQueue.slice() });
        this._jumpToLine(this.evalExpr(m[1]));
        return;
      }
      if (/^RETURN\b/i.test(s)) {
        const ret = this.gosubStack.pop();
        if (ret) { this.pcLine = ret.line; this.pcStmt = ret.stmt; this.inlineQueue = ret.queue || []; }
        return;
      }
      if (/^ON\s+ERROR\b/i.test(s) || /^REPORT\b/i.test(s)) return;
      if ((m = /^ON\s+(.+?)\s+(GOTO|GOSUB|PROC)\s*(.+)$/i.exec(s))) {
        const idx = Math.floor(Number(this.evalExpr(m[1])) || 0);
        const kind = m[2].toUpperCase();
        let rest = m[3], elseClause = '';
        const ei = findTopLevelKeyword(rest, 'ELSE');
        if (ei >= 0) { elseClause = rest.slice(ei + 4).trim(); rest = rest.slice(0, ei).trim(); }
        const targets = splitTopLevelCommas(rest);
        if (idx >= 1 && idx <= targets.length) {
          if (kind === 'PROC') {
            const t = targets[idx - 1].trim();
            this._execStatement(/^PROC/i.test(t) ? t : ('PROC' + t));
          } else {
            if (kind === 'GOSUB') this.gosubStack.push({ line: this.pcLine, stmt: this.pcStmt, queue: this.inlineQueue.slice() });
            this._jumpToLine(this.evalExpr(targets[idx - 1]));
          }
        } else if (elseClause) {
          if (/^\d+$/.test(elseClause)) this._jumpToLine(parseInt(elseClause, 10));
          else this.inlineQueue = splitStatements(elseClause).concat(this.inlineQueue);
        }
        return;
      }

      if ((m = /^FOR\s+([A-Za-z][A-Za-z0-9_%]*)\s*=\s*(.+)$/i.exec(s))) {
        const vName = m[1], vKey = this._varKey(vName), rest = m[2];
        const toIdx = findTopLevelKeyword(rest, 'TO');
        if (toIdx < 0) return;
        const startVal = Number(this.evalExpr(rest.slice(0, toIdx))) || 0;
        const afterTo = rest.slice(toIdx + 2).trim();
        const stepIdx = findTopLevelKeyword(afterTo, 'STEP');
        const endVal = Number(this.evalExpr(stepIdx >= 0 ? afterTo.slice(0, stepIdx) : afterTo)) || 0;
        const stepVal = stepIdx >= 0 ? (Number(this.evalExpr(afterTo.slice(stepIdx + 4))) || 1) : 1;
        this._setVar(vName, startVal);
        for (let i = this.forStack.length - 1; i >= 0; i--) {
          if (this.forStack[i].vKey === vKey) { this.forStack.splice(i, 1); break; }
        }
        this.forStack.push({ varName: vName, vKey, end: endVal, step: stepVal, loopLine: this.pcLine, loopStmt: this.pcStmt, loopQueue: this.inlineQueue.slice() });
        return;
      }
      if (/^NEXT\b/i.test(s)) {
        const varList = s.slice(4).replace(/\bELSE\b.*$/i, '').trim();
        const names = varList ? varList.split(',').map((v) => this._varKey(v.trim())).filter(Boolean) : [null];
        for (let k = 0; k < names.length; k++) {
          const want = names[k];
          let frame = null;
          if (want) {
            for (let i = this.forStack.length - 1; i >= 0; i--) {
              if (this.forStack[i].vKey === want) { frame = this.forStack[i]; this.forStack.length = i + 1; break; }
            }
          } else { frame = this.forStack[this.forStack.length - 1] || null; }
          if (!frame) return;
          const nextVal = (Number(this._getVar(frame.varName)) || 0) + frame.step;
          this._setVar(frame.varName, nextVal);
          if (!(frame.step >= 0 ? nextVal > frame.end + 1e-9 : nextVal < frame.end - 1e-9)) {
            this.pcLine = frame.loopLine; this.pcStmt = frame.loopStmt; this.inlineQueue = frame.loopQueue.slice();
            return;
          }
          this.forStack.pop();
        }
        return;
      }

      if (/^REPEAT\b/i.test(s)) {
        const rest = s.slice(6).trim();
        if (rest) this.inlineQueue = splitStatements(rest).concat(this.inlineQueue);
        this.repeatStack.push({ loopLine: this.pcLine, loopStmt: this.pcStmt, loopQueue: this.inlineQueue.slice() });
        return;
      }
      if ((m = /^UNTIL\b\s*(.+)$/i.exec(s))) {
        const frame = this.repeatStack[this.repeatStack.length - 1];
        if (!frame) return;
        if (Number(this.evalExpr(m[1])) !== 0) this.repeatStack.pop();
        else { this.pcLine = frame.loopLine; this.pcStmt = frame.loopStmt; this.inlineQueue = frame.loopQueue.slice(); }
        return;
      }

      if ((m = /^WHILE\b\s*(.+)$/i.exec(s))) {
        const condExpr = m[1].trim();
        if (Number(this.evalExpr(condExpr)) !== 0) {
          this.whileStack.push({ condExpr, loopLine: this.pcLine, loopStmt: this.pcStmt, loopQueue: this.inlineQueue.slice() });
        } else {
          let depth = 1;
          while (this.pcLine < this.lines.length && depth > 0) {
            const ln = this.lines[this.pcLine];
            while (this.pcStmt < ln.stmts.length && depth > 0) {
              const cur = ln.stmts[this.pcStmt++].trim();
              if (/^WHILE\b/i.test(cur)) depth++;
              else if (/^WEND\b/i.test(cur)) depth--;
            }
            if (depth > 0 || this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; }
          }
        }
        return;
      }
      if (/^WEND\b/i.test(s)) {
        const wf = this.whileStack[this.whileStack.length - 1];
        if (!wf) return;
        if (Number(this.evalExpr(wf.condExpr)) !== 0) { this.pcLine = wf.loopLine; this.pcStmt = wf.loopStmt; this.inlineQueue = wf.loopQueue.slice(); }
        else this.whileStack.pop();
        return;
      }

      if ((m = /^DIM\b\s*(.+)$/i.exec(s))) {
        const decls = splitTopLevelCommas(m[1]);
        for (let i = 0; i < decls.length; i++) {
          const dm = /^([A-Za-z][A-Za-z0-9_$%]*)\s*\((.+)\)$/.exec(decls[i]);
          if (dm) {
            const name = this._varKey(dm[1]);
            const dims = splitTopLevelCommas(dm[2]).map((e) => Math.max(1, Math.min(4096, Math.floor(Number(this.evalExpr(e)) || 0) + 1)));
            this.arrays[name] = { dims, data: new Array(Math.min(65536, dims.reduce((a, b) => a * b, 1))).fill(this._defaultVarVal(name)) };
          } else {
            const bm = /^([A-Za-z][A-Za-z0-9_%]*)\s+(.+)$/.exec(decls[i]);
            if (bm && this.host.allocRam) {
              this._setVar(bm[1], this.host.allocRam(Math.max(1, Math.min(16384, Math.floor(Number(this.evalExpr(bm[2])) || 0) + 1))));
            }
          }
        }
        return;
      }

      if ((m = /^READ\b\s*(.+)$/i.exec(s))) {
        const targets = splitTopLevelCommas(m[1]);
        for (let i = 0; i < targets.length; i++) {
          const raw = this.dataPtr < this.dataItems.length ? this.dataItems[this.dataPtr++] : '';
          const t = targets[i].trim();
          const isStr = /\$\s*(?:\(|$)/.test(t) || t.startsWith('$');
          this._assignTarget(t, isStr ? String(raw) : (parseFloat(raw) || 0));
        }
        return;
      }
      if (/^RESTORE\b/i.test(s)) {
        const arg = s.slice(7).trim();
        if (!arg) { this.dataPtr = 0; return; }
        const lnNum = Math.floor(Number(this.evalExpr(arg)) || 0);
        if (this.dataLineOffsets.has(lnNum)) { this.dataPtr = this.dataLineOffsets.get(lnNum); return; }
        const hit = this.lines.find((l) => l.num >= lnNum);
        this.dataPtr = hit ? (this.dataLineOffsets.get(hit.num) ?? 0) : 0;
        return;
      }

      if (/^PRINT\b/i.test(s)) { this._execPrint(s.slice(5)); return; }
      if (/^INPUT\b/i.test(s)) { this._execInput(s.slice(5).trim()); return; }
      if ((m = /^MODE\b\s*(.+)$/i.exec(s))) { if (this.host.mode) this.host.mode(Math.floor(Number(this.evalExpr(m[1])) || 0)); return; }
      if (/^CLS\b/i.test(s)) { if (this.host.cls) this.host.cls(); return; }
      if (/^CLG\b/i.test(s)) { if (this.host.clg) this.host.clg(); return; }
      if ((m = /^COLOU?R\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (args.length >= 2 && this.host.classicColor) this.host.classicColor(args[0], args[1]);
        else if (/^COLOR\b/i.test(s) && this.host.classicColor) this.host.classicColor(args[0]);
        else if (this.host.colour) this.host.colour(args[0] || 0);
        return;
      }
      if ((m = /^LOCATE\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 1));
        if (this.host.tabXY) this.host.tabXY(Math.max(0, (args[1] || 1) - 1), Math.max(0, (args[0] || 1) - 1));
        return;
      }
      if ((m = /^SCREEN\b\s*(.+)$/i.exec(s))) {
        const sm = Math.floor(Number(this.evalExpr(m[1])) || 0);
        if (this.host.mode) this.host.mode(sm === 0 ? 7 : (sm === 2 || sm === 12 ? 1 : 2));
        return;
      }
      if ((m = /^LINE\s*\(([^)]+)\)\s*-\s*\(([^)]+)\)(.*)$/i.exec(s))) {
        const p1 = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        const p2 = splitTopLevelCommas(m[2]).map((a) => Number(this.evalExpr(a)) || 0);
        const tail = m[3].trim().replace(/^,/, '');
        const extra = tail ? splitTopLevelCommas(tail) : [];
        const col = extra[0] ? Math.floor(Number(this.evalExpr(extra[0])) || 7) : null;
        if (this.host.classicLine) this.host.classicLine(p1[0] || 0, p1[1] || 0, p2[0] || 0, p2[1] || 0, col, (extra[1] || '').trim().toUpperCase());
        return;
      }
      if ((m = /^CIRCLE\s*\(([^)]+)\)\s*,\s*(.+)$/i.exec(s))) {
        const c = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        const extra = splitTopLevelCommas(m[2]);
        if (this.host.classicCircle) this.host.classicCircle(c[0] || 0, c[1] || 0, Number(this.evalExpr(extra[0])) || 10, extra[1] ? Math.floor(Number(this.evalExpr(extra[1])) || 7) : null);
        return;
      }
      if ((m = /^PSET\s*\(([^)]+)\)(.*)$/i.exec(s))) {
        const p = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        const tail = m[2].trim().replace(/^,/, '');
        if (this.host.classicPset) this.host.classicPset(p[0] || 0, p[1] || 0, tail ? Math.floor(Number(this.evalExpr(tail)) || 7) : null);
        return;
      }
      if (/^BEEP\b/i.test(s)) { if (this.host.sound) this.host.sound(1, -12, 100, 4); return; }
      if ((m = /^SWAP\b\s*(.+)$/i.exec(s))) {
        const pair = splitTopLevelCommas(m[1]);
        if (pair.length >= 2) { const a = this.evalExpr(pair[0]), b = this.evalExpr(pair[1]); this._assignTarget(pair[0], b); this._assignTarget(pair[1], a); }
        return;
      }
      if (/^RANDOMIZE\b/i.test(s)) { this.lastRnd = Math.random(); return; }
      if (/^SLEEP\b/i.test(s)) {
        const arg = s.slice(5).trim();
        const sec = arg ? Math.max(0.05, Math.min(5, Number(this.evalExpr(arg)) || 0.25)) : 0.25;
        this.waiting = { type: 'sleep', untilCs: this._getTimeCs() + Math.round(sec * 100) };
        return;
      }
      if ((m = /^OSCLI\b\s*(.+)$/i.exec(s))) { if (this.host.oscli) this.host.oscli(String(this.evalExpr(m[1]) || '').trim()); return; }
      if ((m = /^CALL\b\s*(.+)$/i.exec(s))) {
        const addr = Math.floor(Number(this.evalExpr(m[1])) || 0) & 0xffff;
        if (this.host.call6502) this.host.call6502(addr, this._getVar('A%') | 0, this._getVar('X%') | 0, this._getVar('Y%') | 0);
        return;
      }
      if ((m = /^BPUT\s*#\s*(.+)$/i.exec(s))) {
        const parts = splitTopLevelCommas(m[1]);
        if (parts.length >= 2 && this.host.bput) this.host.bput(Math.floor(Number(this.evalExpr(parts[0])) || 0), Math.floor(Number(this.evalExpr(parts[1])) || 0) & 0xff);
        return;
      }
      if ((m = /^CLOSE\s*#\s*(.+)$/i.exec(s))) { if (this.host.closeFile) this.host.closeFile(Math.floor(Number(this.evalExpr(m[1])) || 0)); return; }
      if ((m = /^GCOL\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (this.host.gcol) this.host.gcol(args[0] || 0, args[1] ?? 7);
        return;
      }
      if ((m = /^MOVE\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(4, args[0] || 0, args[1] || 0);
        return;
      }
      if ((m = /^DRAW\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(5, args[0] || 0, args[1] || 0);
        return;
      }
      if ((m = /^PLOT\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(args[0] | 0, args[1] || 0, args[2] || 0);
        return;
      }
      if ((m = /^VDU\b\s*(.+)$/i.exec(s))) { this._execVdu(m[1]); return; }
      if ((m = /^SOUND\b\s*(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.sound) this.host.sound(args[0] | 0, args[1] | 0, args[2] | 0, args[3] | 0);
        return;
      }
      if ((m = /^ENVELOPE\b\s*(.+)$/i.exec(s))) {
        if (this.host.envelope) this.host.envelope(splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0));
        return;
      }
      if ((m = /^CHAIN\b\s*(.+)$/i.exec(s))) {
        const target = String(this.evalExpr(m[1]) || '').trim();
        if (this.host.chain) this.host.chain(target);
        return;
      }
      if (/^RUN\b/i.test(s)) { this._restartProgram(); return; }
      if (/^(?:END|STOP)\b/i.test(s)) {
        if (this.host.consumeAutoRun && this.host.consumeAutoRun()) { this._restartProgram(); return; }
        this.running = false; this.halted = true;
        return;
      }
      if (/^CLEAR\b/i.test(s)) { this.vars = Object.create(null); this.arrays = Object.create(null); return; }
      if ((m = /^TIME\s*=\s*(.+)$/i.exec(s))) {
        const desired = Math.floor(Number(this.evalExpr(m[1])) || 0);
        const raw = this.host && this.host.getTimeCs ? this.host.getTimeCs() : Math.floor((Date.now() - this.timeBaseMs) / 10);
        this.timeOffsetCs = desired - raw;
        return;
      }
      if ((m = /^(PAGE|LOMEM|HIMEM)\s*=\s*(.+)$/i.exec(s))) {
        const v = Math.floor(Number(this.evalExpr(m[2])) || 0) & 0xffff;
        const k = m[1].toUpperCase();
        if (k === 'PAGE') this.pageAddr = v;
        else if (k === 'LOMEM') this.lomemAddr = v;
        else this.himemAddr = v;
        return;
      }

      const assignSrc = /^LET\b/i.test(s) ? s.slice(3).trim() : s;
      const eqIdx = this._findTopLevelEquals(assignSrc);
      if (eqIdx > 0) {
        const lhs = assignSrc.slice(0, eqIdx).trim();
        const rhs = assignSrc.slice(eqIdx + 1).trim();
        if (/^GET\$?$/i.test(rhs) && this.host.pollKeyChar) {
          const ch = this.host.pollKeyChar(), isStr = rhs.endsWith('$');
          if (ch < 0) { this.waiting = { type: 'get', target: lhs, isStr }; return; }
          this._assignTarget(lhs, isStr ? String.fromCharCode(ch) : ch);
          return;
        }
        const inkeyM = /^INKEY(\$)?\s*(?:\((.+)\)|(\d+))$/i.exec(rhs);
        if (inkeyM && this.host.pollKeyChar) {
          const waitCs = Math.floor(Number(this.evalExpr(inkeyM[2] || inkeyM[3])) || 0);
          if (waitCs > 0) {
            const ch = this.host.pollKeyChar(), isStr = Boolean(inkeyM[1]);
            if (ch >= 0) { this._assignTarget(lhs, isStr ? String.fromCharCode(ch) : ch); return; }
            this.waiting = { type: 'inkey', target: lhs, isStr, untilCs: this._getTimeCs() + Math.min(waitCs, 500) };
            return;
          }
        }
        this._assignTarget(lhs, this.evalExpr(rhs));
      }
    }

    _findTopLevelEquals(str) {
      let inStr = false, depth = 0;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (inStr) { if (ch === '"') inStr = false; continue; }
        if (ch === '"') { inStr = true; continue; }
        if (ch === '(') depth++;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (ch === '=' && depth === 0) return i;
      }
      return -1;
    }

    _assignTarget(lhs, val) {
      const t = lhs.trim();
      if (t.startsWith('?') && this.host.writeByte) { this.host.writeByte(Number(this.evalExpr(t.slice(1))) | 0, Number(val) | 0); return; }
      if (t.startsWith('!') && this.host.writeWord) { this.host.writeWord(Number(this.evalExpr(t.slice(1))) | 0, Number(val) | 0); return; }
      if (t.startsWith('$') && this.host.writeStr) { this.host.writeStr(Number(this.evalExpr(t.slice(1))) | 0, String(val ?? '')); return; }
      const indM = /^(.+?)([?!])([^?!]+)$/.exec(t);
      if (indM && (this.host.writeByte || this.host.writeWord)) {
        const addr = ((Number(this.evalExpr(indM[1])) | 0) + (Number(this.evalExpr(indM[3])) | 0)) & 0xffff;
        if (indM[2] === '?' && this.host.writeByte) this.host.writeByte(addr, Number(val) | 0);
        else if (indM[2] === '!' && this.host.writeWord) this.host.writeWord(addr, Number(val) | 0);
        return;
      }
      const m = /^([A-Za-z][A-Za-z0-9_$%]*)\s*\((.+)\)$/.exec(t);
      if (m) this._setArrayEl(m[1], splitTopLevelCommas(m[2]).map((e) => Number(this.evalExpr(e)) || 0), val);
      else this._setVar(t, val);
    }

    _execVdu(argStr) {
      if (!this.host.vdu) return;
      const p = { toks: tokenizeExpr(argStr), pos: 0 };
      while (p.pos < p.toks.length) {
        const prevPos = p.pos;
        const v = Math.floor(Number(this._parseOr(p)) || 0);
        const sep = this._peek(p);
        if (sep && sep.t === ';') {
          this._next(p);
          this.host.vdu(v & 0xff);
          this.host.vdu((v >> 8) & 0xff);
        } else {
          if (sep && sep.t === ',') this._next(p);
          this.host.vdu(v & 0xff);
        }
        if (p.pos === prevPos) p.pos++;
      }
    }

    _execPrint(rest) {
      const s = rest.trim();
      const emit = (text) => { if (this.host.printText) this.host.printText(text); };
      if (!s) { emit('\n'); return; }
      const p = { toks: tokenizeExpr(s), pos: 0 };
      let suppressNewline = false, hexMode = false;

      while (p.pos < p.toks.length) {
        const t = this._peek(p);
        if (t.t === ';') { suppressNewline = true; hexMode = false; this._next(p); continue; }
        if (t.t === ',') {
          suppressNewline = true; hexMode = false; this._next(p);
          const pos = this.host.getPos ? this.host.getPos() : 0;
          emit(' '.repeat(10 - (pos % 10)));
          continue;
        }
        if (t.t === "'") { suppressNewline = false; hexMode = false; this._next(p); emit('\n'); continue; }
        if (t.t === 'op' && t.v === '~') { hexMode = true; this._next(p); continue; }
        suppressNewline = false;

        if (t.t === 'id' && t.u === 'TAB' && p.toks[p.pos + 1] && p.toks[p.pos + 1].t === '(') {
          this._next(p);
          const args = this._parseArgList(p).map((v) => Math.floor(Number(v) || 0));
          if (args.length >= 2 && this.host.tabXY) this.host.tabXY(args[0], args[1]);
          else if (this.host.tabX) this.host.tabX(args[0] || 0);
          continue;
        }
        if (t.t === 'id' && t.u === 'SPC') {
          this._next(p);
          const cnt = Math.max(0, Math.min(80, Math.floor(Number(this._parseUnary(p)) || 0)));
          emit(' '.repeat(cnt));
          continue;
        }

        const prevPos = p.pos;
        const val = this._parseOr(p);
        if (typeof val === 'number') {
          emit(hexMode ? ((val >>> 0).toString(16).toUpperCase()) : String(Math.round(val * 1e9) / 1e9));
        } else {
          emit(String(val ?? ''));
        }
        if (p.pos === prevPos) p.pos++;
      }
      if (!suppressNewline) emit('\n');
    }

    _execInput(rest) {
      let s = rest, prompt = '?';
      const tabM = /^TAB\s*\(([^)]+)\)\s*[,;]?\s*/i.exec(s);
      if (tabM) {
        const args = splitTopLevelCommas(tabM[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (args.length >= 2 && this.host.tabXY) this.host.tabXY(args[0], args[1]);
        s = s.slice(tabM[0].length);
      }
      const pm = /^"([^"]*)"\s*([,;])?\s*/.exec(s);
      if (pm) { prompt = pm[1] + (pm[2] === ';' ? '?' : ''); s = s.slice(pm[0].length); }
      if (this.host.printText) this.host.printText(prompt);
      const targets = splitTopLevelCommas(s).map((t) => t.trim()).filter(Boolean);
      if (!targets.length) return;
      if (this.host.beginInput) this.host.beginInput();
      this.waiting = { type: 'input', targets };
    }
  }

  global.__AST_BBC_BASIC__ = { BbcBasicVM, splitStatements };
  if (typeof window !== 'undefined') window.__AST_BBC_BASIC__ = global.__AST_BBC_BASIC__;
  if (typeof module !== 'undefined' && module.exports) module.exports = global.__AST_BBC_BASIC__;
})(typeof window !== 'undefined' ? window : globalThis);
