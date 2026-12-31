/**
 * static/player/ast-bbc-basic.js — Clean-Room CSP-Safe BBC BASIC II Interpreter
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:bbc-vm) mount (0 KB initial boot; zero dynamic code compilation; zero copyrighted ROMs).
 */

(function (global) {
  'use strict';

  const TWO_ARG_KW = new Set(['GOTO', 'GOSUB', 'THEN', 'ELSE', 'STEP', 'TO', 'UNTIL']);

  function splitStatements(lineText) {
    const out = [];
    let cur = '';
    let inStr = false;
    let i = 0;
    const n = lineText.length;

    while (i < n) {
      const ch = lineText[i];
      if (inStr) {
        cur += ch;
        if (ch === '"') {
          if (i + 1 < n && lineText[i + 1] === '"') { cur += '"'; i += 2; continue; }
          inStr = false;
        }
        i++;
        continue;
      }
      if (ch === '"') { inStr = true; cur += ch; i++; continue; }

      // Check REM / DATA / IF at statement start (consumes rest of line)
      const trimmed = cur.trim();
      if (trimmed.length === 0) {
        const rest = lineText.slice(i);
        const remM = /^REM\b/i.exec(rest);
        if (remM) { out.push(rest.trim()); return out; }
        const dataM = /^DATA\b/i.exec(rest);
        if (dataM) { out.push(rest.trim()); return out; }
        const starM = /^\*/.exec(rest);
        if (starM) { out.push(rest.trim()); return out; }
        const ifM = /^IF\b/i.exec(rest);
        if (ifM) { out.push(rest.trim()); return out; }
      }

      if (ch === ':') {
        const s = cur.trim();
        if (s) out.push(s);
        cur = '';
        i++;
        continue;
      }
      cur += ch;
      i++;
    }
    const tail = cur.trim();
    if (tail) out.push(tail);
    return out;
  }

  function findTopLevelKeyword(str, kw) {
    const upperKw = kw.toUpperCase();
    const len = upperKw.length;
    let inStr = false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        if (ch === '"') {
          if (str[i + 1] === '"') { i++; continue; }
          inStr = false;
        }
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '(') { depth++; continue; }
      if (ch === ')') { if (depth > 0) depth--; continue; }
      if (depth === 0 && str.slice(i, i + len).toUpperCase() === upperKw) {
        const prev = i > 0 ? str[i - 1] : ' ';
        const next = i + len < str.length ? str[i + len] : ' ';
        if (!/[A-Za-z0-9_$%]/.test(prev) && !/[A-Za-z0-9_$%]/.test(next)) {
          return i;
        }
      }
    }
    return -1;
  }

  function splitTopLevelCommas(str) {
    const parts = [];
    let cur = '';
    let inStr = false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        cur += ch;
        if (ch === '"') {
          if (str[i + 1] === '"') { cur += '"'; i++; continue; }
          inStr = false;
        }
        continue;
      }
      if (ch === '"') { inStr = true; cur += ch; continue; }
      if (ch === '(') { depth++; cur += ch; continue; }
      if (ch === ')') { if (depth > 0) depth--; cur += ch; continue; }
      if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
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

      if (ch === '"') {
        let s = '';
        i++;
        while (i < n) {
          if (src[i] === '"') {
            if (src[i + 1] === '"') { s += '"'; i += 2; continue; }
            i++;
            break;
          }
          s += src[i++];
        }
        tokens.push({ t: 'str', v: s });
        continue;
      }

      if (ch === '&') {
        i++;
        let hex = '';
        while (i < n && /[0-9A-Fa-f]/.test(src[i])) hex += src[i++];
        tokens.push({ t: 'num', v: parseInt(hex || '0', 16) | 0 });
        continue;
      }

      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && src[i + 1] >= '0' && src[i + 1] <= '9')) {
        let num = '';
        while (i < n && /[0-9.]/.test(src[i])) num += src[i++];
        if (i < n && (src[i] === 'E' || src[i] === 'e')) {
          num += src[i++];
          if (i < n && (src[i] === '+' || src[i] === '-')) num += src[i++];
          while (i < n && /[0-9]/.test(src[i])) num += src[i++];
        }
        tokens.push({ t: 'num', v: parseFloat(num) || 0 });
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let id = '';
        while (i < n && /[A-Za-z0-9_]/.test(src[i])) id += src[i++];
        if (i < n && (src[i] === '$' || src[i] === '%')) id += src[i++];
        const up = id.toUpperCase();
        if (up === 'AND' || up === 'OR' || up === 'EOR' || up === 'NOT' || up === 'DIV' || up === 'MOD') {
          tokens.push({ t: 'op', v: up });
        } else {
          tokens.push({ t: 'id', v: id, u: up });
        }
        continue;
      }

      const two = src.slice(i, i + 2);
      if (two === '<>' || two === '<=' || two === '>=' || two === '<<' || two === '>>') {
        tokens.push({ t: 'op', v: two });
        i += 2;
        continue;
      }
      if ('+-*/^=<>(),;~?!$#'.indexOf(ch) !== -1) {
        tokens.push({ t: ch === '(' || ch === ')' || ch === ',' || ch === ';' ? ch : 'op', v: ch });
        i++;
        continue;
      }
      i++;
    }
    return tokens;
  }

  class BbcBasicVM {
    constructor(host, options = {}) {
      this.host = host || {};
      this.maxStepsPerTick = Math.max(200, options.maxStepsPerTick || 3500);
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
      this.printHex = false;
      this.totalSteps = 0;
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
          num = autoNum;
          body = line;
          autoNum += 10;
        }
        const stmts = splitStatements(body);
        parsed.push({ num, text: body, stmts });
      }

      parsed.sort((a, b) => a.num - b.num);
      // Deduplicate same line number (last wins, matching BBC BASIC editor)
      const dedup = [];
      for (let i = 0; i < parsed.length; i++) {
        if (dedup.length && dedup[dedup.length - 1].num === parsed[i].num) {
          dedup[dedup.length - 1] = parsed[i];
        } else {
          dedup.push(parsed[i]);
        }
      }
      this.lines = dedup;

      for (let li = 0; li < this.lines.length; li++) {
        const ln = this.lines[li];
        this.lineIdxByNum.set(ln.num, li);
        this.dataLineOffsets.set(ln.num, this.dataItems.length);
        for (let si = 0; si < ln.stmts.length; si++) {
          const st = ln.stmts[si];
          const dm = /^DATA\s+(.*)$/i.exec(st);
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
          const pm = /^DEF\s+(PROC|FN)([A-Za-z0-9_$%]+)\s*(?:\(([^)]*)\))?(.*)$/i.exec(st);
          if (pm) {
            const kind = pm[1].toUpperCase();
            const name = pm[2].toUpperCase();
            const params = pm[3]
              ? pm[3].split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
              : [];
            const tail = (pm[4] || '').trim();
            const inlineRet = kind === 'FN' && tail.startsWith('=') ? tail.slice(1) : null;
            const entry = { lineIdx: li, stmtIdx: si, params, inlineRet };
            if (kind === 'PROC') this.procMap.set(name, entry);
            else this.fnMap.set(name, entry);
          }
        }
      }

      this.pcLine = 0;
      this.pcStmt = 0;
      this.running = this.lines.length > 0;
      this.halted = !this.running;
    }

    getCurrentLineNumber() {
      return this.lines[this.pcLine] ? this.lines[this.pcLine].num : 0;
    }

    _getTimeCs() {
      const base = this.host && this.host.getTimeCs ? this.host.getTimeCs() : Math.floor((Date.now() - this.timeBaseMs) / 10);
      return base + this.timeOffsetCs;
    }

    _defaultVarVal(name) {
      return name.endsWith('$') ? '' : 0;
    }

    _getVar(name) {
      const k = name.toUpperCase();
      return k in this.vars ? this.vars[k] : this._defaultVarVal(k);
    }

    _setVar(name, val) {
      const k = name.toUpperCase();
      if (k.endsWith('$')) this.vars[k] = String(val ?? '');
      else if (k.endsWith('%')) this.vars[k] = (Number(val) || 0) | 0;
      else this.vars[k] = Number(val) || 0;
    }

    _getArrayEl(name, indices) {
      const k = name.toUpperCase();
      const arr = this.arrays[k];
      if (!arr) return this._defaultVarVal(k);
      const flat = this._flatIndex(arr.dims, indices);
      return flat >= 0 && flat < arr.data.length ? arr.data[flat] : this._defaultVarVal(k);
    }

    _setArrayEl(name, indices, val) {
      const k = name.toUpperCase();
      let arr = this.arrays[k];
      if (!arr) {
        // Auto-dim default 10 per axis if un-DIMmed
        const dims = indices.map(() => 11);
        const total = dims.reduce((a, b) => a * b, 1);
        arr = { dims, data: new Array(total).fill(this._defaultVarVal(k)) };
        this.arrays[k] = arr;
      }
      const flat = this._flatIndex(arr.dims, indices);
      if (flat >= 0 && flat < arr.data.length) {
        if (k.endsWith('$')) arr.data[flat] = String(val ?? '');
        else if (k.endsWith('%')) arr.data[flat] = (Number(val) || 0) | 0;
        else arr.data[flat] = Number(val) || 0;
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
      const p = { toks: tokens, pos: 0 };
      return this._parseOr(p);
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
        if (!t || t.t !== 'op' || !['=', '<>', '<', '<=', '>', '>='].includes(t.v)) break;
        this._next(p);
        const right = this._parseAdd(p);
        const isStr = typeof left === 'string' && typeof right === 'string';
        const a = isStr ? left : (Number(left) || 0);
        const b = isStr ? right : (Number(right) || 0);
        let ok = false;
        if (t.v === '=') ok = a === b;
        else if (t.v === '<>') ok = a !== b;
        else if (t.v === '<') ok = a < b;
        else if (t.v === '<=') ok = a <= b;
        else if (t.v === '>') ok = a > b;
        else if (t.v === '>=') ok = a >= b;
        left = ok ? -1 : 0; // BBC BASIC TRUE = -1, FALSE = 0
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
        if (t.v === '+') {
          left = (typeof left === 'string' || typeof right === 'string')
            ? String(left ?? '') + String(right ?? '')
            : (Number(left) || 0) + (Number(right) || 0);
        } else {
          left = (Number(left) || 0) - (Number(right) || 0);
        }
      }
      return left;
    }

    _parseMul(p) {
      let left = this._parsePow(p);
      while (true) {
        const t = this._peek(p);
        if (!t || t.t !== 'op' || !['*', '/', 'DIV', 'MOD'].includes(t.v)) break;
        this._next(p);
        const right = this._parsePow(p);
        const a = Number(left) || 0, b = Number(right) || 0;
        if (t.v === '*') left = a * b;
        else if (t.v === '/') left = b === 0 ? 0 : a / b;
        else if (t.v === 'DIV') left = b === 0 ? 0 : Math.trunc(a / b);
        else left = b === 0 ? 0 : (a | 0) % (b | 0);
      }
      return left;
    }

    _parsePow(p) {
      let left = this._parseUnary(p);
      const t = this._peek(p);
      if (t && t.t === 'op' && t.v === '^') {
        this._next(p);
        const right = this._parsePow(p);
        return Math.pow(Number(left) || 0, Number(right) || 0);
      }
      return left;
    }

    _parseUnary(p) {
      const t = this._peek(p);
      if (t && t.t === 'op') {
        if (t.v === '-') { this._next(p); return -(Number(this._parseUnary(p)) || 0); }
        if (t.v === '+') { this._next(p); return Number(this._parseUnary(p)) || 0; }
        if (t.v === 'NOT') { this._next(p); return ~(Number(this._parseUnary(p)) | 0); }
        if (t.v === '?') { this._next(p); const a = Number(this._parseUnary(p)) | 0; return this.host.readByte ? this.host.readByte(a) : 0; }
        if (t.v === '!') { this._next(p); const a = Number(this._parseUnary(p)) | 0; return this.host.readWord ? this.host.readWord(a) : 0; }
        if (t.v === '$') { this._next(p); const a = Number(this._parseUnary(p)) | 0; return this.host.readStr ? this.host.readStr(a) : ''; }
      }
      let val = this._parsePrimary(p);
      while (this._peek(p) && this._peek(p).t === 'op' && (this._peek(p).v === '?' || this._peek(p).v === '!')) {
        const op = this._next(p).v;
        const off = Number(this._parsePrimary(p)) | 0;
        const addr = ((Number(val) | 0) + off) & 0xffff;
        val = op === '?' ? (this.host.readByte ? this.host.readByte(addr) : 0) : (this.host.readWord ? this.host.readWord(addr) : 0);
      }
      return val;
    }

    _parseArgList(p) {
      const args = [];
      if (!this._peek(p) || this._peek(p).t !== '(') return args;
      this._next(p); // '('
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
        if (u === 'PAGE') return 0x1900;
        if (u === 'LOMEM') return 0x2000;
        if (u === 'HIMEM') return 0x7c00;
        if (u === 'TOP') return 0x1d00;
        if (u === 'INKEY$' && (!this._peek(p) || this._peek(p).t !== '(')) {
          const code = this.host.inkey ? this.host.inkey(0) : -1;
          return code >= 0 ? String.fromCharCode(code) : '';
        }
        if (u === 'BGET' || u === 'EOF' || u === 'EXT') {
          if (this._peek(p) && this._peek(p).t === 'op' && this._peek(p).v === '#') this._next(p);
          const ch = Math.floor(Number(this._parseUnary(p)) || 0);
          if (u === 'BGET') return this.host.bget ? this.host.bget(ch) : 0;
          if (u === 'EOF') return this.host.eof && this.host.eof(ch) ? -1 : 0;
          return this.host.ext ? this.host.ext(ch) : 0;
        }
        if (u === 'RND' && (!this._peek(p) || this._peek(p).t !== '(')) {
          return (Math.random() * 0x7fffffff) | 0;
        }

        // User-defined FNname(...)
        if (u.startsWith('FN') && u.length > 2) {
          const fnName = u.slice(2);
          const args = (this._peek(p) && this._peek(p).t === '(') ? this._parseArgList(p) : [];
          return this._callUserFn(fnName, args);
        }

        // Built-in functions (BBC BASIC allows unary functions with or without parens, e.g. RND(6), SIN X, CHR$ 65, STR$~X)
        if (this._isBuiltinFn(u)) {
          if (u === 'STR$' && this._peek(p) && this._peek(p).t === 'op' && this._peek(p).v === '~') {
            this._next(p);
            return ((Number(this._parseUnary(p)) >>> 0).toString(16).toUpperCase());
          }
          let args;
          if (this._peek(p) && this._peek(p).t === '(') {
            args = this._parseArgList(p);
          } else {
            args = [this._parseUnary(p)];
          }
          return this._callBuiltin(u, args);
        }

        // Array access
        if (this._peek(p) && this._peek(p).t === '(') {
          const indices = this._parseArgList(p);
          return this._getArrayEl(u, indices);
        }

        return this._getVar(u);
      }
      return 0;
    }

    _isBuiltinFn(u) {
      return [
        'ABS', 'SGN', 'INT', 'SQR', 'SIN', 'COS', 'TAN', 'ASN', 'ACS', 'ATN',
        'RAD', 'DEG', 'LN', 'LOG', 'EXP', 'RND', 'LEN', 'ASC', 'CHR$', 'STR$',
        'VAL', 'LEFT$', 'RIGHT$', 'MID$', 'INSTR', 'STRING$', 'INKEY', 'INKEY$',
        'POINT', 'ADVAL', 'EVAL', 'USR', 'OPENIN', 'OPENOUT', 'OPENUP'
      ].includes(u);
    }

    _callBuiltin(u, args) {
      const n0 = Number(args[0]) || 0;
      const n1 = Number(args[1]) || 0;
      const s0 = String(args[0] ?? '');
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
          const needle = String(args[1] ?? '');
          const start = args.length >= 3 ? Math.max(0, Math.floor(Number(args[2]) || 1) - 1) : 0;
          const idx = s0.indexOf(needle, start);
          return idx >= 0 ? idx + 1 : 0;
        }
        case 'STRING$': {
          const count = Math.max(0, Math.min(255, Math.floor(n0)));
          return String(args[1] ?? '').repeat(count);
        }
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

    _callUserFn(name, args) {
      const def = this.fnMap.get(name.toUpperCase());
      if (!def) return 0;
      const savedPcLine = this.pcLine;
      const savedPcStmt = this.pcStmt;
      const savedQueue = this.inlineQueue;
      const savedLocals = new Map();

      for (let i = 0; i < def.params.length; i++) {
        const pn = def.params[i];
        savedLocals.set(pn, pn in this.vars ? this.vars[pn] : undefined);
        this._setVar(pn, args[i] !== undefined ? args[i] : this._defaultVarVal(pn));
      }

      const frame = { kind: 'FN', savedLocals, returnVal: 0, done: false };
      this.procStack.push(frame);
      this.inlineQueue = [];
      if (def.inlineRet !== null && def.inlineRet !== undefined) {
        frame.returnVal = this.evalExpr(def.inlineRet);
        frame.done = true;
      } else {
        this.pcLine = def.lineIdx;
        this.pcStmt = def.stmtIdx + 1;
        let guard = 600;
        while (!frame.done && guard-- > 0 && this.pcLine < this.lines.length) {
          this._stepOneStatement();
        }
      }
      // Restore locals & caller PC
      this._restoreLocals(frame.savedLocals);
      const idx = this.procStack.lastIndexOf(frame);
      if (idx >= 0) this.procStack.splice(idx, 1);
      this.pcLine = savedPcLine;
      this.pcStmt = savedPcStmt;
      this.inlineQueue = savedQueue;
      return frame.returnVal;
    }

    _restoreLocals(savedMap) {
      savedMap.forEach((val, key) => {
        if (val === undefined) delete this.vars[key];
        else this.vars[key] = val;
      });
    }

    runStepBudget(budget) {
      if (!this.running || this.halted) return;
      const limit = budget || this.maxStepsPerTick;

      // Handle non-blocking INPUT / GET / INKEY wait states
      if (this.waiting) {
        if (!this._pollWaitState()) return;
      }

      let steps = 0;
      while (this.running && !this.halted && !this.waiting && steps < limit) {
        this._stepOneStatement();
        steps++;
        this.totalSteps++;
      }
      if (steps >= limit && this.running && !this.halted && !this.waiting) {
        this.budgetHits++;
      }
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
          this._assignTarget(w.targets[i], w.targets[i].endsWith('$') ? val : (parseFloat(val) || 0));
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
      if (this.pcStmt >= ln.stmts.length) {
        this.pcLine++;
        this.pcStmt = 0;
      }
    }

    _jumpToLine(lineNum) {
      const target = Math.floor(Number(lineNum) || 0);
      let idx = this.lineIdxByNum.get(target);
      if (idx === undefined) {
        // Jump to next line >= target if exact line absent
        idx = this.lines.findIndex((l) => l.num >= target);
      }
      if (idx < 0 || idx >= this.lines.length) {
        this.running = false;
        this.halted = true;
        return;
      }
      this.inlineQueue = [];
      this.pcLine = idx;
      this.pcStmt = 0;
    }

    _stepOneStatement() {
      let stmt;
      let fromInline = false;
      if (this.inlineQueue.length > 0) {
        stmt = this.inlineQueue.shift();
        fromInline = true;
      } else {
        const ln = this.lines[this.pcLine];
        if (!ln) { this.running = false; this.halted = true; return; }
        if (this.pcStmt >= ln.stmts.length) {
          this.pcLine++;
          this.pcStmt = 0;
          return;
        }
        stmt = ln.stmts[this.pcStmt];
        this._advancePc();
      }
      if (!stmt) return;
      this._execStatement(stmt, fromInline);
    }

    _execStatement(stmt) {
      const s = stmt.trim();
      if (!s || /^REM\b/i.test(s) || /^DATA\b/i.test(s)) return;
      if (s.startsWith('*')) {
        if (this.host.oscli) this.host.oscli(s.slice(1).trim());
        return;
      }

      // Return from DEF FN: "=expr"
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

      // Skip inline DEF PROC / DEF FN definitions during normal sequential flow
      if (/^DEF\s+(PROC|FN)/i.test(s)) {
        // Advance until ENDPROC (for DEF PROC) or end of line (for DEF FN)
        if (/^DEF\s+PROC/i.test(s)) {
          while (this.pcLine < this.lines.length) {
            const ln = this.lines[this.pcLine];
            while (this.pcStmt < ln.stmts.length) {
              const cur = ln.stmts[this.pcStmt++];
              if (/^ENDPROC\b/i.test(cur)) {
                if (this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; }
                return;
              }
            }
            this.pcLine++;
            this.pcStmt = 0;
          }
        } else {
          this.pcLine++;
          this.pcStmt = 0;
        }
        return;
      }

      // PROC call
      const procCall = /^PROC([A-Za-z0-9_$%]+)\s*(?:\((.*)\))?$/i.exec(s);
      if (procCall) {
        const def = this.procMap.get(procCall[1].toUpperCase());
        if (!def) return;
        const argStrs = procCall[2] ? splitTopLevelCommas(procCall[2]) : [];
        const argVals = argStrs.map((a) => this.evalExpr(a));
        const savedLocals = new Map();
        for (let i = 0; i < def.params.length; i++) {
          const pn = def.params[i];
          const val = argVals[i] !== undefined ? argVals[i] : this._defaultVarVal(pn);
          if (pn.startsWith('$') || pn.startsWith('?') || pn.startsWith('!')) {
            this._assignTarget(pn, val);
          } else {
            savedLocals.set(pn, pn in this.vars ? this.vars[pn] : undefined);
            this._setVar(pn, val);
          }
        }
        this.procStack.push({
          kind: 'PROC',
          retLine: this.pcLine,
          retStmt: this.pcStmt,
          retQueue: this.inlineQueue.slice(),
          savedLocals
        });
        this.inlineQueue = [];
        this.pcLine = def.lineIdx;
        this.pcStmt = def.stmtIdx + 1;
        return;
      }

      if (/^ENDPROC\b/i.test(s)) {
        const frame = this.procStack.pop();
        if (frame && frame.kind === 'PROC') {
          this._restoreLocals(frame.savedLocals);
          this.pcLine = frame.retLine;
          this.pcStmt = frame.retStmt;
          this.inlineQueue = frame.retQueue || [];
        }
        return;
      }

      if (/^LOCAL\b/i.test(s)) {
        const top = this.procStack[this.procStack.length - 1];
        if (!top) return;
        const names = s.slice(5).split(',').map((v) => v.trim().toUpperCase()).filter(Boolean);
        for (let i = 0; i < names.length; i++) {
          const vn = names[i];
          if (!top.savedLocals.has(vn)) {
            top.savedLocals.set(vn, vn in this.vars ? this.vars[vn] : undefined);
          }
          this._setVar(vn, this._defaultVarVal(vn));
        }
        return;
      }

      // IF ... THEN ... [ELSE ...]
      if (/^IF\b/i.test(s)) {
        const body = s.slice(2).trim();
        const thenIdx = findTopLevelKeyword(body, 'THEN');
        const elseIdx = findTopLevelKeyword(body, 'ELSE');
        let condStr, thenPart, elsePart = '';
        if (thenIdx >= 0) {
          condStr = body.slice(0, thenIdx).trim();
          if (elseIdx > thenIdx) {
            thenPart = body.slice(thenIdx + 4, elseIdx).trim();
            elsePart = body.slice(elseIdx + 4).trim();
          } else {
            thenPart = body.slice(thenIdx + 4).trim();
          }
        } else {
          // BBC BASIC allows "IF cond GOTO 100" without THEN
          const gotoIdx = findTopLevelKeyword(body, 'GOTO');
          if (gotoIdx >= 0) {
            condStr = body.slice(0, gotoIdx).trim();
            thenPart = body.slice(gotoIdx).trim();
          } else {
            return;
          }
        }
        const cond = Number(this.evalExpr(condStr)) !== 0;
        const chosen = cond ? thenPart : elsePart;
        if (!chosen) return;
        if (/^\d+$/.test(chosen)) {
          this._jumpToLine(parseInt(chosen, 10));
        } else {
          const subStmts = splitStatements(chosen);
          this.inlineQueue = subStmts.concat(this.inlineQueue);
        }
        return;
      }

      // GOTO / GOSUB / RETURN / ON ... GOTO/GOSUB
      let m;
      if ((m = /^GOTO\s+(.+)$/i.exec(s))) {
        this._jumpToLine(this.evalExpr(m[1]));
        return;
      }
      if ((m = /^GOSUB\s+(.+)$/i.exec(s))) {
        this.gosubStack.push({ line: this.pcLine, stmt: this.pcStmt, queue: this.inlineQueue.slice() });
        this._jumpToLine(this.evalExpr(m[1]));
        return;
      }
      if (/^RETURN\b/i.test(s)) {
        const ret = this.gosubStack.pop();
        if (ret) {
          this.pcLine = ret.line;
          this.pcStmt = ret.stmt;
          this.inlineQueue = ret.queue || [];
        }
        return;
      }
      if (/^ON\s+ERROR\b/i.test(s)) return;
      if ((m = /^ON\s+(.+?)\s+(GOTO|GOSUB|PROC)\s*(.+)$/i.exec(s))) {
        const idx = Math.floor(Number(this.evalExpr(m[1])) || 0);
        const kind = m[2].toUpperCase();
        let rest = m[3];
        let elseClause = '';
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
          this.inlineQueue = splitStatements(elseClause).concat(this.inlineQueue);
        }
        return;
      }

      // FOR / NEXT
      if ((m = /^FOR\s+([A-Za-z][A-Za-z0-9_%]*)\s*=\s*(.+)$/i.exec(s))) {
        const vName = m[1].toUpperCase();
        const rest = m[2];
        const toIdx = findTopLevelKeyword(rest, 'TO');
        if (toIdx < 0) return;
        const startExpr = rest.slice(0, toIdx).trim();
        const afterTo = rest.slice(toIdx + 2).trim();
        const stepIdx = findTopLevelKeyword(afterTo, 'STEP');
        const endExpr = stepIdx >= 0 ? afterTo.slice(0, stepIdx).trim() : afterTo;
        const stepExpr = stepIdx >= 0 ? afterTo.slice(stepIdx + 4).trim() : '1';
        const startVal = Number(this.evalExpr(startExpr)) || 0;
        const endVal = Number(this.evalExpr(endExpr)) || 0;
        const stepVal = Number(this.evalExpr(stepExpr)) || 1;
        this._setVar(vName, startVal);
        // Replace existing FOR frame for same variable if re-entered
        for (let i = this.forStack.length - 1; i >= 0; i--) {
          if (this.forStack[i].varName === vName) { this.forStack.splice(i, 1); break; }
        }
        this.forStack.push({
          varName: vName,
          end: endVal,
          step: stepVal,
          loopLine: this.pcLine,
          loopStmt: this.pcStmt,
          loopQueue: this.inlineQueue.slice()
        });
        return;
      }
      if (/^NEXT\b/i.test(s)) {
        const varList = s.slice(4).trim();
        const names = varList ? varList.split(',').map((v) => v.trim().toUpperCase()).filter(Boolean) : [null];
        for (let k = 0; k < names.length; k++) {
          const want = names[k];
          let frame = null;
          if (want) {
            for (let i = this.forStack.length - 1; i >= 0; i--) {
              if (this.forStack[i].varName === want) {
                frame = this.forStack[i];
                this.forStack.length = i + 1;
                break;
              }
            }
          } else {
            frame = this.forStack[this.forStack.length - 1] || null;
          }
          if (!frame) return;
          const nextVal = (Number(this._getVar(frame.varName)) || 0) + frame.step;
          this._setVar(frame.varName, nextVal);
          const done = frame.step >= 0 ? nextVal > frame.end + 1e-9 : nextVal < frame.end - 1e-9;
          if (!done) {
            this.pcLine = frame.loopLine;
            this.pcStmt = frame.loopStmt;
            this.inlineQueue = frame.loopQueue.slice();
            return;
          }
          this.forStack.pop();
        }
        return;
      }

      // REPEAT / UNTIL (supports packed `REPEAT UNTIL ...` without colon)
      if (/^REPEAT\b/i.test(s)) {
        const rest = s.slice(6).trim();
        if (rest) this.inlineQueue = splitStatements(rest).concat(this.inlineQueue);
        this.repeatStack.push({
          loopLine: this.pcLine,
          loopStmt: this.pcStmt,
          loopQueue: this.inlineQueue.slice()
        });
        return;
      }
      if ((m = /^UNTIL\s+(.+)$/i.exec(s))) {
        const frame = this.repeatStack[this.repeatStack.length - 1];
        if (!frame) return;
        const cond = Number(this.evalExpr(m[1])) !== 0;
        if (cond) {
          this.repeatStack.pop();
        } else {
          this.pcLine = frame.loopLine;
          this.pcStmt = frame.loopStmt;
          this.inlineQueue = frame.loopQueue.slice();
        }
        return;
      }

      // WHILE / WEND (Classic/QBasic)
      if ((m = /^WHILE\s+(.+)$/i.exec(s))) {
        const condExpr = m[1].trim();
        if (Number(this.evalExpr(condExpr)) !== 0) {
          this.whileStack.push({ condExpr, loopLine: this.pcLine, loopStmt: this.pcStmt, loopQueue: this.inlineQueue.slice() });
        } else {
          // Skip forward to matching WEND
          let depth = 1;
          while (this.pcLine < this.lines.length && depth > 0) {
            const ln = this.lines[this.pcLine];
            while (this.pcStmt < ln.stmts.length && depth > 0) {
              const cur = ln.stmts[this.pcStmt++].trim();
              if (/^WHILE\b/i.test(cur)) depth++;
              else if (/^WEND\b/i.test(cur)) depth--;
            }
            if (depth > 0) { this.pcLine++; this.pcStmt = 0; }
            else if (this.pcStmt >= ln.stmts.length) { this.pcLine++; this.pcStmt = 0; }
          }
        }
        return;
      }
      if (/^WEND\b/i.test(s)) {
        const wf = this.whileStack[this.whileStack.length - 1];
        if (!wf) return;
        if (Number(this.evalExpr(wf.condExpr)) !== 0) {
          this.pcLine = wf.loopLine;
          this.pcStmt = wf.loopStmt;
          this.inlineQueue = wf.loopQueue.slice();
        } else {
          this.whileStack.pop();
        }
        return;
      }

      // DIM (arrays OR BBC BASIC byte-block allocation `DIM buf% 64`)
      if ((m = /^DIM\s+(.+)$/i.exec(s))) {
        const decls = splitTopLevelCommas(m[1]);
        for (let i = 0; i < decls.length; i++) {
          const dm = /^([A-Za-z][A-Za-z0-9_$%]*)\s*\((.+)\)$/.exec(decls[i]);
          if (dm) {
            const name = dm[1].toUpperCase();
            const dimExprs = splitTopLevelCommas(dm[2]);
            const dims = dimExprs.map((e) => Math.max(1, Math.min(4096, Math.floor(Number(this.evalExpr(e)) || 0) + 1)));
            const total = Math.min(65536, dims.reduce((a, b) => a * b, 1));
            this.arrays[name] = { dims, data: new Array(total).fill(this._defaultVarVal(name)) };
          } else {
            const bm = /^([A-Za-z][A-Za-z0-9_%]*)\s+(.+)$/.exec(decls[i]);
            if (bm && this.host.allocRam) {
              const sz = Math.max(1, Math.min(16384, (Math.floor(Number(this.evalExpr(bm[2])) || 0) + 1)));
              this._setVar(bm[1], this.host.allocRam(sz));
            }
          }
        }
        return;
      }

      // READ / RESTORE
      if ((m = /^READ\s+(.+)$/i.exec(s))) {
        const targets = splitTopLevelCommas(m[1]);
        for (let i = 0; i < targets.length; i++) {
          const raw = this.dataPtr < this.dataItems.length ? this.dataItems[this.dataPtr++] : '';
          const t = targets[i].trim();
          const isStr = /\$\s*(?:\(|$)/.test(t);
          this._assignTarget(t, isStr ? String(raw) : (parseFloat(raw) || 0));
        }
        return;
      }
      if (/^RESTORE\b/i.test(s)) {
        const arg = s.slice(7).trim();
        if (!arg) { this.dataPtr = 0; return; }
        const lnNum = Math.floor(Number(this.evalExpr(arg)) || 0);
        this.dataPtr = this.dataLineOffsets.get(lnNum) ?? 0;
        return;
      }

      // PRINT
      if (/^PRINT\b/i.test(s)) {
        this._execPrint(s.slice(5));
        return;
      }

      // INPUT
      if (/^INPUT\b/i.test(s)) {
        this._execInput(s.slice(5).trim());
        return;
      }

      // Graphics / VDU / Mode / Sound / Chain
      if ((m = /^MODE\s+(.+)$/i.exec(s))) {
        if (this.host.mode) this.host.mode(Math.floor(Number(this.evalExpr(m[1])) || 0));
        return;
      }
      if (/^CLS\b/i.test(s)) { if (this.host.cls) this.host.cls(); return; }
      if (/^CLG\b/i.test(s)) { if (this.host.clg) this.host.clg(); return; }
      if ((m = /^COLOU?R\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (args.length >= 2 && this.host.classicColor) this.host.classicColor(args[0], args[1]);
        else if (/^COLOR\b/i.test(s) && this.host.classicColor) this.host.classicColor(args[0]);
        else if (this.host.colour) this.host.colour(args[0] || 0);
        return;
      }
      if ((m = /^LOCATE\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 1));
        if (this.host.tabXY) this.host.tabXY(Math.max(0, (args[1] || 1) - 1), Math.max(0, (args[0] || 1) - 1));
        return;
      }
      if ((m = /^SCREEN\s+(.+)$/i.exec(s))) {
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
        const style = (extra[1] || '').trim().toUpperCase();
        if (this.host.classicLine) this.host.classicLine(p1[0] || 0, p1[1] || 0, p2[0] || 0, p2[1] || 0, col, style);
        return;
      }
      if ((m = /^CIRCLE\s*\(([^)]+)\)\s*,\s*(.+)$/i.exec(s))) {
        const c = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        const extra = splitTopLevelCommas(m[2]);
        const r = Number(this.evalExpr(extra[0])) || 10;
        const col = extra[1] ? Math.floor(Number(this.evalExpr(extra[1])) || 7) : null;
        if (this.host.classicCircle) this.host.classicCircle(c[0] || 0, c[1] || 0, r, col);
        return;
      }
      if ((m = /^PSET\s*\(([^)]+)\)(.*)$/i.exec(s))) {
        const p = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        const tail = m[2].trim().replace(/^,/, '');
        const col = tail ? Math.floor(Number(this.evalExpr(tail)) || 7) : null;
        if (this.host.classicPset) this.host.classicPset(p[0] || 0, p[1] || 0, col);
        return;
      }
      if (/^BEEP\b/i.test(s)) { if (this.host.sound) this.host.sound(1, -12, 100, 4); return; }
      if ((m = /^SWAP\s+(.+)$/i.exec(s))) {
        const pair = splitTopLevelCommas(m[1]);
        if (pair.length >= 2) {
          const a = this.evalExpr(pair[0]), b = this.evalExpr(pair[1]);
          this._assignTarget(pair[0], b);
          this._assignTarget(pair[1], a);
        }
        return;
      }
      if (/^RANDOMIZE\b/i.test(s)) { this.lastRnd = Math.random(); return; }
      if (/^SLEEP\b/i.test(s)) {
        const arg = s.slice(5).trim();
        const sec = arg ? Math.max(0.05, Math.min(5, Number(this.evalExpr(arg)) || 0.25)) : 0.25;
        this.waiting = { type: 'sleep', untilCs: this._getTimeCs() + Math.round(sec * 100) };
        return;
      }
      if ((m = /^OSCLI\s+(.+)$/i.exec(s))) {
        if (this.host.oscli) this.host.oscli(String(this.evalExpr(m[1]) || '').trim());
        return;
      }
      if ((m = /^CALL\s+(.+)$/i.exec(s))) {
        const addr = Math.floor(Number(this.evalExpr(m[1])) || 0) & 0xffff;
        if (this.host.call6502) this.host.call6502(addr, this._getVar('A%') | 0, this._getVar('X%') | 0, this._getVar('Y%') | 0);
        return;
      }
      if ((m = /^BPUT\s*#\s*(.+)$/i.exec(s))) {
        const parts = splitTopLevelCommas(m[1]);
        if (parts.length >= 2 && this.host.bput) {
          this.host.bput(Math.floor(Number(this.evalExpr(parts[0])) || 0), Math.floor(Number(this.evalExpr(parts[1])) || 0) & 0xff);
        }
        return;
      }
      if ((m = /^CLOSE\s*#\s*(.+)$/i.exec(s))) {
        if (this.host.closeFile) this.host.closeFile(Math.floor(Number(this.evalExpr(m[1])) || 0));
        return;
      }
      if ((m = /^GCOL\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (this.host.gcol) this.host.gcol(args[0] || 0, args[1] ?? 7);
        return;
      }
      if ((m = /^MOVE\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(4, args[0] || 0, args[1] || 0);
        return;
      }
      if ((m = /^DRAW\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(5, args[0] || 0, args[1] || 0);
        return;
      }
      if ((m = /^PLOT\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.plot) this.host.plot(args[0] | 0, args[1] || 0, args[2] || 0);
        return;
      }
      if ((m = /^VDU\s+(.+)$/i.exec(s))) {
        this._execVdu(m[1]);
        return;
      }
      if ((m = /^SOUND\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.sound) this.host.sound(args[0] | 0, args[1] | 0, args[2] | 0, args[3] | 0);
        return;
      }
      if ((m = /^ENVELOPE\s+(.+)$/i.exec(s))) {
        const args = splitTopLevelCommas(m[1]).map((a) => Number(this.evalExpr(a)) || 0);
        if (this.host.envelope) this.host.envelope(args);
        return;
      }
      if ((m = /^CHAIN\s+(.+)$/i.exec(s))) {
        const target = String(this.evalExpr(m[1]) || '').trim();
        if (this.host.chain && this.host.chain(target)) return;
        return;
      }
      if (/^RUN\b/i.test(s)) {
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
        return;
      }
      if (/^(?:END|STOP)\b/i.test(s)) {
        this.running = false;
        this.halted = true;
        return;
      }
      if (/^CLEAR\b/i.test(s)) {
        this.vars = Object.create(null);
        this.arrays = Object.create(null);
        return;
      }
      if ((m = /^TIME\s*=\s*(.+)$/i.exec(s))) {
        const desired = Math.floor(Number(this.evalExpr(m[1])) || 0);
        const raw = this.host && this.host.getTimeCs ? this.host.getTimeCs() : Math.floor((Date.now() - this.timeBaseMs) / 10);
        this.timeOffsetCs = desired - raw;
        return;
      }

      // LET / implicit assignment
      const assignSrc = /^LET\b/i.test(s) ? s.slice(3).trim() : s;
      const eqIdx = this._findTopLevelEquals(assignSrc);
      if (eqIdx > 0) {
        const lhs = assignSrc.slice(0, eqIdx).trim();
        const rhs = assignSrc.slice(eqIdx + 1).trim();
        // Handle non-blocking GET / GET$ directly
        if (/^GET\$?$/i.test(rhs) && this.host.pollKeyChar) {
          const ch = this.host.pollKeyChar();
          const isStr = rhs.endsWith('$');
          if (ch < 0) {
            this.waiting = { type: 'get', target: lhs, isStr };
            return;
          }
          this._assignTarget(lhs, isStr ? String.fromCharCode(ch) : ch);
          return;
        }
        const val = this.evalExpr(rhs);
        this._assignTarget(lhs, val);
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
      if (t.startsWith('?') && this.host.writeByte) {
        this.host.writeByte(Number(this.evalExpr(t.slice(1))) | 0, Number(val) | 0);
        return;
      }
      if (t.startsWith('!') && this.host.writeWord) {
        this.host.writeWord(Number(this.evalExpr(t.slice(1))) | 0, Number(val) | 0);
        return;
      }
      if (t.startsWith('$') && this.host.writeStr) {
        this.host.writeStr(Number(this.evalExpr(t.slice(1))) | 0, String(val ?? ''));
        return;
      }
      const indM = /^(.+?)([?!])([^?!]+)$/.exec(t);
      if (indM && (this.host.writeByte || this.host.writeWord)) {
        const addr = ((Number(this.evalExpr(indM[1])) | 0) + (Number(this.evalExpr(indM[3])) | 0)) & 0xffff;
        if (indM[2] === '?' && this.host.writeByte) this.host.writeByte(addr, Number(val) | 0);
        else if (indM[2] === '!' && this.host.writeWord) this.host.writeWord(addr, Number(val) | 0);
        return;
      }
      const m = /^([A-Za-z][A-Za-z0-9_$%]*)\s*\((.+)\)$/.exec(t);
      if (m) {
        const idxs = splitTopLevelCommas(m[2]).map((e) => Number(this.evalExpr(e)) || 0);
        this._setArrayEl(m[1], idxs, val);
      } else {
        this._setVar(t, val);
      }
    }

    _execVdu(argStr) {
      if (!this.host.vdu) return;
      let cur = '';
      let depth = 0;
      let inStr = false;
      const pushTerm = (expr, is16) => {
        const t = expr.trim();
        if (!t) return;
        const v = Math.floor(Number(this.evalExpr(t)) || 0);
        if (is16) {
          this.host.vdu(v & 0xff);
          this.host.vdu((v >> 8) & 0xff);
        } else {
          this.host.vdu(v & 0xff);
        }
      };
      for (let i = 0; i < argStr.length; i++) {
        const ch = argStr[i];
        if (inStr) { cur += ch; if (ch === '"') inStr = false; continue; }
        if (ch === '"') { inStr = true; cur += ch; continue; }
        if (ch === '(') { depth++; cur += ch; continue; }
        if (ch === ')') { if (depth > 0) depth--; cur += ch; continue; }
        if (depth === 0 && (ch === ',' || ch === ';')) {
          pushTerm(cur, ch === ';');
          cur = '';
          continue;
        }
        cur += ch;
      }
      if (cur.trim()) pushTerm(cur, false);
    }

    _execPrint(rest) {
      const s = rest.trim();
      if (!s) { if (this.host.printText) this.host.printText('\n'); return; }
      let i = 0;
      const n = s.length;
      let suppressNewline = false;
      let hexMode = false;

      const emit = (text) => { if (this.host.printText) this.host.printText(text); };

      while (i < n) {
        while (i < n && s[i] <= ' ') i++;
        if (i >= n) break;
        const ch = s[i];
        if (ch === ';') { suppressNewline = true; hexMode = false; i++; continue; }
        if (ch === ',') {
          suppressNewline = true;
          hexMode = false;
          const pos = this.host.getPos ? this.host.getPos() : 0;
          const spaces = 10 - (pos % 10);
          emit(' '.repeat(spaces));
          i++;
          continue;
        }
        if (ch === "'") { suppressNewline = false; hexMode = false; emit('\n'); i++; continue; }
        if (ch === '~') { hexMode = true; i++; continue; }

        suppressNewline = false;

        // TAB(x[,y]) / SPC(n)
        const tabM = /^TAB\s*\(([^)]+)\)/i.exec(s.slice(i));
        if (tabM) {
          const args = splitTopLevelCommas(tabM[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
          if (args.length >= 2 && this.host.tabXY) this.host.tabXY(args[0], args[1]);
          else if (this.host.tabX) this.host.tabX(args[0] || 0);
          i += tabM[0].length;
          continue;
        }
        const spcM = /^SPC(?:\s*\(([^)]+)\)|\s*(\d+))/i.exec(s.slice(i));
        if (spcM) {
          const cnt = Math.max(0, Math.min(80, Math.floor(Number(this.evalExpr(spcM[1] || spcM[2])) || 0)));
          emit(' '.repeat(cnt));
          i += spcM[0].length;
          continue;
        }

        // Read expression chunk until unquoted/unparenthesized ; , '
        let expr = '';
        let inStr = false;
        let depth = 0;
        while (i < n) {
          const c = s[i];
          if (inStr) {
            expr += c;
            if (c === '"') {
              if (s[i + 1] === '"') { expr += '"'; i += 2; continue; }
              inStr = false;
            }
            i++;
            continue;
          }
          if (c === '"') { inStr = true; expr += c; i++; continue; }
          if (c === '(') { depth++; expr += c; i++; continue; }
          if (c === ')') { if (depth > 0) depth--; expr += c; i++; continue; }
          if (depth === 0 && (c === ';' || c === ',' || c === "'")) break;
          // Adjacent string literal or TAB/SPC inside PRINT (BBC BASIC allows PRINT "A"X)
          if (depth === 0 && expr.trim().endsWith('"') && (c === '"' || /[A-Za-z~]/.test(c))) break;
          expr += c;
          i++;
        }
        if (expr.trim()) {
          const val = this.evalExpr(expr);
          if (typeof val === 'number') {
            emit(hexMode ? ((val >>> 0).toString(16).toUpperCase()) : String(Math.round(val * 1e9) / 1e9));
          } else {
            emit(String(val ?? ''));
          }
        }
      }
      if (!suppressNewline) emit('\n');
    }

    _execInput(rest) {
      let s = rest;
      let prompt = '?';
      // Optional TAB(x,y) before prompt
      const tabM = /^TAB\s*\(([^)]+)\)\s*[,;]?\s*/i.exec(s);
      if (tabM) {
        const args = splitTopLevelCommas(tabM[1]).map((a) => Math.floor(Number(this.evalExpr(a)) || 0));
        if (args.length >= 2 && this.host.tabXY) this.host.tabXY(args[0], args[1]);
        s = s.slice(tabM[0].length);
      }
      const pm = /^"([^"]*)"\s*([,;])?\s*/.exec(s);
      if (pm) {
        prompt = pm[1] + (pm[2] === ';' ? '?' : '');
        s = s.slice(pm[0].length);
      }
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
