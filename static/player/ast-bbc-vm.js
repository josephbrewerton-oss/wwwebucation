/**
 * static/player/ast-bbc-vm.js — Lumina Clean-Room Pure-SVG BBC Micro VDU + SN76489 Runtime
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:bbc-vm) mount (0 KB initial boot; pure SVG vector graphics; zero copyrighted ROMs).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_GFX_NODES = 2400;
  const BBC_PALETTE = Object.freeze(['#000000', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff']);
  const P2 = [0, 7], P4 = [0, 1, 3, 7], P8 = [0, 1, 2, 3, 4, 5, 6, 7];
  const BBC_MODES = Object.freeze({
    0: { cols: 80, rows: 32, pal: P2 },
    1: { cols: 40, rows: 32, pal: P4 },
    2: { cols: 20, rows: 32, pal: P8.concat(P8) },
    3: { cols: 80, rows: 25, pal: P2 },
    4: { cols: 40, rows: 32, pal: P2 },
    5: { cols: 20, rows: 32, pal: P4 },
    6: { cols: 40, rows: 25, pal: P2 },
    7: { cols: 40, rows: 25, pal: P8 }
  });

  const CODE_TO_BBC_INKEY = (() => {
    const m = Object.create(null);
    const pairs = (
      'shiftleft:1,shiftright:1,shift:1,controlleft:2,controlright:2,control:2,' +
      'arrowleft:26,arrowright:122,arrowup:58,arrowdown:42,space:99, :99,enter:74,escape:113,backspace:90,tab:97,' +
      'q:17,w:34,e:35,r:52,t:36,y:69,u:54,i:38,o:55,p:56,a:66,s:82,d:51,f:68,g:84,h:85,j:70,k:71,l:87,' +
      'z:98,x:67,c:83,v:100,b:101,n:86,m:102,0:40,1:49,2:50,3:18,4:19,5:20,6:53,7:37,8:22,9:39,' +
      ',:103,.:104,/:105,?:105,slash:105,;:73,::73,*:73,semicolon:73,quote:73'
    ).split(',');
    for (let i = 0; i < pairs.length; i++) {
      const idx = pairs[i].lastIndexOf(':');
      m[pairs[i].slice(0, idx)] = -parseInt(pairs[i].slice(idx + 1), 10);
    }
    return Object.freeze(m);
  })();

  const VDU_QUEUE_LEN = Object.freeze({ 1: 1, 17: 1, 18: 2, 19: 5, 22: 1, 23: 9, 24: 8, 25: 5, 28: 4, 29: 4, 31: 2 });
  const CLASSIC_COL = [0, 4, 2, 6, 1, 5, 3, 7];
  const SPECIAL_KEY = { Enter: 13, Escape: 27, Backspace: 127, Space: 32, ' ': 32, ArrowLeft: 136, ArrowRight: 137, ArrowDown: 138, ArrowUp: 139 };
  const MOSAIC_MASKS = [1, 2, 4, 8, 16, 64];

  const f1 = (n) => n.toFixed(1);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clearKids = (el) => { if (el) while (el.firstChild) el.removeChild(el.firstChild); };
  const normName = (s) => String(s || '').replace(/^["']|["']$/g, '').trim().replace(/^:\d+\./, '').replace(/^(?:\$\.|[A-Za-z]\.)/, '').toUpperCase();

  function decodeB64Bytes(b64) {
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') return new Uint8Array(Buffer.from(b64, 'base64'));
    const bin = atob(b64), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function decodeBase64Json(payload) {
    if (payload && typeof payload === 'object') return payload;
    return typeof payload === 'string' ? JSON.parse(new TextDecoder('utf-8').decode(decodeB64Bytes(payload))) : {};
  }

  class ASTBbcRuntime {
    constructor(programOrB64, options = {}) {
      this.program = decodeBase64Json(programOrB64);
      this.engine = options.engine || null;
      this.doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this.stageSvg = options.stageSvg || null;
      this.container = options.container || null;

      this._mounted = false;
      this._sinkId = 'bbc-vm';
      this._pointerCleanups = [];
      this._activeOscs = new Set();
      this._soundLog = [];
      this._envelopes = Object.create(null);
      this._soundMuted = false;

      this._pressedInkeys = new Set();
      this._keyQueue = [];
      this._inputActive = false;
      this._inputBuffer = '';
      this._completedInputLines = [];
      this._capsLock = (this.program && this.program.dialect) !== 'classic-basic';
      this._pendingAutoRun = false;
      this._yieldBasic = false;

      this.modeNum = 7; this.cols = 40; this.rows = 25;
      this.palette = P8.slice();
      this.textFg = 7; this.textBg = 0; this.gfxFg = 7; this.gfxBg = 0; this.gfxMode = 0;
      this.curCol = 0; this.curRow = 0; this.printCount = 0;
      this.gx = 0; this.gy = 0; this.prevGx = 0; this.prevGy = 0; this.origX = 0; this.origY = 0;
      this._vduCmd = -1; this._vduArgs = []; this._vduNeed = 0;

      this.grid = []; this.dirtyRows = new Set();
      this.gfxRoot = null; this.textRoot = null; this.bgRect = null; this.rowGroups = [];
      this.gfxNodeCount = 0; this._gfxShapes = []; this._xorMap = new Map();
      this._udgs = Object.create(null); this._vdu5 = false;
      this._win = { l: 0, b: 24, r: 39, t: 0 };
      this._gwin = { l: 0, b: 0, r: 1279, t: 1023 };
      this.ram = new Uint8Array(65536); this._ramAllocPtr = 0x2000;
      this._fileHandles = new Map(); this._nextHandle = 1;
      this.cpu6502 = null; this._cpuMode = false;
      this._tickCount = 0; this._simTimeSec = 0;
      this.basicVm = null; this._lastError = null;
    }

    _resolveColour(logical) {
      const len = this.palette.length || 8;
      return BBC_PALETTE[(this.palette[((logical | 0) & 15) % len] ?? 7) & 7] || '#ffffff';
    }

    _toSvgX(bbcX) { return (bbcX + this.origX) * 0.5; }
    _toSvgY(bbcY) { return 512 - (bbcY + this.origY) * 0.5; }
    _svgEl(tag, attrs) {
      const el = this.doc.createElementNS(SVG_NS, tag);
      for (const k in attrs) el.setAttribute(k, String(attrs[k]));
      return el;
    }

    _syncUlaPalette() {
      if (!this.cpu6502) return;
      const m = this.modeNum, p = this.palette, u = this.cpu6502.ulaPalette;
      if (m === 1 || m === 5) { u[0] = p[0] ?? 0; u[2] = p[1] ?? 1; u[8] = p[2] ?? 3; u[10] = p[3] ?? 7; }
      else if (m === 0 || m === 4) { u[0] = p[0] ?? 0; u[8] = p[1] ?? 7; }
      else for (let i = 0; i < 16; i++) u[i] = p[i % p.length] ?? (i & 7);
      this.cpu6502.screenDirty = true;
    }

    _initMode(modeNum) {
      const m = (modeNum | 0) & 7, spec = BBC_MODES[m] || BBC_MODES[7];
      this.modeNum = m; this.cols = spec.cols; this.rows = spec.rows;
      this.palette = spec.pal.slice();
      this.textFg = this.gfxFg = spec.pal.length - 1;
      this.textBg = this.gfxBg = this.origX = this.origY = this.gx = this.gy = this.prevGx = this.prevGy = 0;
      this._vdu5 = false;
      this._win = { l: 0, b: this.rows - 1, r: this.cols - 1, t: 0 };
      this._gwin = { l: 0, b: 0, r: 1279, t: 1023 };
      this._resetGrid();
      this._clearGfx(true);
      this._rebuildRowNodes();
      if (this.cpu6502) {
        this.cpu6502.ulaCtrl = m === 7 ? 0x4b : m === 5 ? 0xc4 : m === 2 ? 0xf4 : m === 1 ? 0xd8 : m === 4 ? 0x88 : 0x9c;
        this._syncUlaPalette();
        if (m !== 7) this.ram.fill(0, m === 4 || m === 5 ? 0x5800 : 0x3000, 0x8000);
      }
      if (this.engine && this.engine.vars) this.engine.vars.bbc_mode = m;
    }

    _resetGrid() {
      this.grid = Array.from({ length: this.rows }, (_, r) => {
        this.dirtyRows.add(r);
        return Array.from({ length: this.cols }, () => ({ ch: ' ', fg: this.textFg, bg: this.textBg, raw: 32 }));
      });
      this.curCol = this.curRow = this.printCount = 0;
    }

    _clearGfx(full) {
      const gw = this._gwin;
      if (!full && (gw.l > 0 || gw.b > 0 || gw.r < 1279 || gw.t < 1023) && this.doc && this.gfxRoot) {
        this._appendGfxNode(this._svgEl('rect', {
          x: f1(gw.l * 0.5), y: f1(512 - gw.t * 0.5),
          width: f1(Math.max(1, (gw.r - gw.l) * 0.5)), height: f1(Math.max(1, (gw.t - gw.b) * 0.5)),
          fill: this._resolveColour(this.gfxBg)
        }));
        this._gfxShapes.push({ t: 'box', x0: gw.l, x1: gw.r, y0: gw.b, y1: gw.t, c: this.gfxBg });
        return;
      }
      this.gfxNodeCount = 0; this._gfxShapes = []; this._xorMap.clear();
      if (this.bgRect) this.bgRect.setAttribute('fill', this._resolveColour(this.gfxBg));
      clearKids(this.gfxRoot);
    }

    _rebuildRowNodes() {
      if (!this.textRoot || !this.doc) return;
      clearKids(this.textRoot);
      this.rowGroups = Array.from({ length: this.rows }, (_, r) => {
        const g = this.doc.createElementNS(SVG_NS, 'g');
        this.textRoot.appendChild(g);
        this.dirtyRows.add(r);
        return g;
      });
    }

    _clearCell(cell) { cell.ch = ' '; cell.fg = this.textFg; cell.bg = this.textBg; cell.raw = 32; }

    _scrollUp() {
      const { l, r: right, t: top, b: bot } = this._win;
      for (let r = top; r < bot; r++) {
        for (let c = l; c <= right; c++) Object.assign(this.grid[r][c], this.grid[r + 1][c]);
        this.dirtyRows.add(r);
      }
      for (let c = l; c <= right; c++) this._clearCell(this.grid[bot][c]);
      this.dirtyRows.add(bot);
      this.curRow = bot;
    }

    _putChar(code) {
      if (this._vdu5) {
        const stepX = 1280 / this.cols, stepY = 1024 / this.rows;
        if (code === 8) this.gx -= stepX;
        else if (code === 9) this.gx += stepX;
        else if (code === 10) this.gy -= stepY;
        else if (code === 11) this.gy += stepY;
        else if (code === 13) this.gx = this._gwin.l;
        else if (code >= 32 && this.doc && this.gfxRoot) {
          const sx = this._toSvgX(this.gx), sy = this._toSvgY(this.gy), cw = 640 / this.cols, ch = 512 / this.rows;
          const col = this._resolveColour(this.gfxFg), udg = this._udgs[code];
          if (udg) this._appendGfxNode(this._buildUdgPath(udg, sx, sy, cw, ch, col));
          else if (code < 127) {
            const t = this._svgEl('text', { x: f1(sx), y: f1(sy + ch * 0.84), fill: col, 'font-size': f1(Math.min(ch * 0.88, cw * 1.45)), 'font-family': "ui-monospace,'Courier New',monospace" });
            t.textContent = String.fromCharCode(code);
            this._appendGfxNode(t);
          }
          this.gx += stepX;
        }
        return;
      }

      const w = this._win;
      if (code === 10) { this.curCol = w.l; if (++this.curRow > w.b) this._scrollUp(); return; }
      if (code === 13) { this.curCol = w.l; return; }
      if (code === 8) { if (this.curCol > w.l) this.curCol--; return; }
      if (code === 9) { this.curCol = Math.min(w.r, this.curCol + 1); return; }
      if (code === 11) { if (this.curRow > w.t) this.curRow--; return; }
      if (code === 127) {
        if (this.curCol > w.l) { this._clearCell(this.grid[this.curRow][--this.curCol]); this.dirtyRows.add(this.curRow); }
        return;
      }

      if (this.curRow > w.b) this._scrollUp();
      const cell = this.grid[this.curRow][this.curCol];
      cell.raw = code; cell.fg = this.textFg; cell.bg = this.textBg;
      cell.ch = (code >= 32 && code < 127) ? String.fromCharCode(code) : ' ';
      this.dirtyRows.add(this.curRow);
      this.printCount++;
      if (++this.curCol > w.r) { this.curCol = w.l; if (++this.curRow > w.b) this._scrollUp(); }
    }

    _buildUdgPath(bytes, x, y, w, h, fill) {
      const pw = w / 8, ph = h / 8;
      let d = '';
      for (let row = 0; row < 8; row++) {
        const bits = bytes[row] & 0xff;
        if (!bits) continue;
        for (let col = 0; col < 8;) {
          if (!(bits & (0x80 >> col))) { col++; continue; }
          const st = col;
          while (col < 8 && (bits & (0x80 >> col))) col++;
          const rw = f1((col - st) * pw);
          d += `M${f1(x + st * pw)} ${f1(y + row * ph)}h${rw}v${f1(ph)}h-${rw}z`;
        }
      }
      return this._svgEl('path', { d: d || 'M0 0', fill });
    }

    _buildMosaicPath(code, x, y, w, h, fill) {
      const bits = code & 0x7f, hw = w / 2, hh = h / 3;
      let d = '';
      for (let i = 0; i < 6; i++) {
        if (bits & MOSAIC_MASKS[i]) d += `M${f1(x + (i & 1) * hw)} ${f1(y + (i >> 1) * hh)}h${f1(hw)}v${f1(hh)}h-${f1(hw)}z`;
      }
      return d ? this._svgEl('path', { d, fill }) : null;
    }

    _vdu(byte) {
      const b = byte & 0xff;
      if (this._vduNeed > 0) {
        this._vduArgs.push(b);
        if (--this._vduNeed === 0) this._execVduCommand(this._vduCmd, this._vduArgs);
        return;
      }
      if (VDU_QUEUE_LEN[b]) { this._vduCmd = b; this._vduArgs = []; this._vduNeed = VDU_QUEUE_LEN[b]; return; }
      if (b === 4 || b === 5) { this._vdu5 = b === 5; return; }
      if (b === 7) { this._sound(1, -12, 100, 3); return; }
      if (b === 12) {
        for (let r = this._win.t; r <= this._win.b; r++) {
          for (let c = this._win.l; c <= this._win.r; c++) this._clearCell(this.grid[r][c]);
          this.dirtyRows.add(r);
        }
        this.curCol = this._win.l; this.curRow = this._win.t; return;
      }
      if (b === 16) { this._clearGfx(false); return; }
      if (b === 26) {
        this._win = { l: 0, b: this.rows - 1, r: this.cols - 1, t: 0 };
        this._gwin = { l: 0, b: 0, r: 1279, t: 1023 };
        this.origX = this.origY = 0; return;
      }
      if (b === 30) { this.curCol = this._win.l; this.curRow = this._win.t; return; }
      if ((b >= 8 && b <= 13) || b >= 32) this._putChar(b);
    }

    _execVduCommand(cmd, a) {
      const s16 = (i) => { const v = (a[i] & 0xff) | ((a[i + 1] & 0xff) << 8); return v >= 0x8000 ? v - 0x10000 : v; };
      switch (cmd) {
        case 17: { const c = a[0] & 0xff; if (c < 128) this.textFg = c; else this.textBg = c - 128; break; }
        case 18: { this.gfxMode = a[0] & 7; const c = a[1] & 0xff; if (c < 128) this.gfxFg = c; else this.gfxBg = c - 128; break; }
        case 19: {
          const l = a[0] & 15, p = a[1] & 7;
          if (l < this.palette.length) {
            this.palette[l] = p;
            if (this.bgRect && l === this.gfxBg) this.bgRect.setAttribute('fill', BBC_PALETTE[p]);
            for (let r = 0; r < this.rows; r++) this.dirtyRows.add(r);
            this._syncUlaPalette();
          }
          break;
        }
        case 22: this._initMode(a[0]); break;
        case 23: if (a[0] >= 32 && a[0] <= 255) this._udgs[a[0]] = a.slice(1, 9); break;
        case 24: this._gwin = { l: s16(0), b: s16(2), r: s16(4), t: s16(6) }; break;
        case 25: this._plot(a[0], s16(1), s16(3)); break;
        case 28:
          this._win = { l: clamp(a[0] | 0, 0, this.cols - 1), b: clamp(a[1] | 0, 0, this.rows - 1), r: clamp(a[2] | 0, 0, this.cols - 1), t: clamp(a[3] | 0, 0, this.rows - 1) };
          this.curCol = this._win.l; this.curRow = this._win.t; break;
        case 29: this.origX = s16(0); this.origY = s16(2); break;
        case 31:
          this.curCol = clamp(this._win.l + (a[0] | 0), this._win.l, this._win.r);
          this.curRow = clamp(this._win.t + (a[1] | 0), this._win.t, this._win.b); break;
      }
    }

    _putStr(str) { const s = String(str ?? ''); for (let i = 0; i < s.length; i++) this._putChar(s.charCodeAt(i)); }

    _appendGfxNode(el) {
      if (!this.gfxRoot) return;
      if (this.gfxNodeCount >= MAX_GFX_NODES) {
        let victim = this.gfxRoot.firstChild;
        if (victim && victim.getAttribute && victim.getAttribute('id') === 'bbc-6502-fb') victim = victim.nextSibling || null;
        if (victim) { this.gfxRoot.removeChild(victim); this.gfxNodeCount--; }
      }
      this.gfxRoot.appendChild(el);
      this.gfxNodeCount++;
    }

    _plot(k, x, y) {
      const code = k & 0xff, isAbs = (code & 4) !== 0;
      const nx = isAbs ? x : this.gx + x, ny = isAbs ? y : this.gy + y;
      const act = code & 3, grp = code & 0xf8;
      const x0 = this._toSvgX(this.gx), y0 = this._toSvgY(this.gy);
      const x1 = this._toSvgX(nx), y1 = this._toSvgY(ny);
      const colIdx = act === 3 ? this.gfxBg : this.gfxFg, col = this._resolveColour(colIdx);

      if (act !== 0 && this.doc && this.gfxRoot) {
        if (grp <= 24) {
          const sx0 = f1(x0), sy0 = f1(y0), sx1 = f1(x1), sy1 = f1(y1);
          if (this.gfxMode === 3) {
            const xk = sx0 <= sx1 ? `${sx0},${sy0},${sx1},${sy1}` : `${sx1},${sy1},${sx0},${sy0}`;
            const prev = this._xorMap.get(xk);
            if (prev) {
              try { this.gfxRoot.removeChild(prev); this.gfxNodeCount = Math.max(0, this.gfxNodeCount - 1); } catch (_) {}
              this._xorMap.delete(xk);
            } else {
              const el = this._svgEl('line', { x1: sx0, y1: sy0, x2: sx1, y2: sy1, stroke: col, 'stroke-width': 2, 'stroke-linecap': 'square' });
              this._appendGfxNode(el); this._xorMap.set(xk, el);
            }
          } else {
            const attrs = { x1: sx0, y1: sy0, x2: sx1, y2: sy1, stroke: col, 'stroke-width': 2, 'stroke-linecap': 'square' };
            if (grp === 16 || grp === 24) attrs['stroke-dasharray'] = '3,3';
            this._appendGfxNode(this._svgEl('line', attrs));
            this._gfxShapes.push({ t: 'pt', x: nx, y: ny, c: colIdx });
          }
        } else if (grp === 64) {
          this._appendGfxNode(this._svgEl('rect', { x: f1(x1 - 1), y: f1(y1 - 1), width: 2, height: 2, fill: col }));
          this._gfxShapes.push({ t: 'pt', x: nx, y: ny, c: colIdx });
        } else if (grp === 80) {
          const px = this._toSvgX(this.prevGx), py = this._toSvgY(this.prevGy);
          this._appendGfxNode(this._svgEl('polygon', { points: `${f1(px)},${f1(py)} ${f1(x0)},${f1(y0)} ${f1(x1)},${f1(y1)}`, fill: col }));
          this._gfxShapes.push({ t: 'box', x0: Math.min(this.prevGx, this.gx, nx), x1: Math.max(this.prevGx, this.gx, nx), y0: Math.min(this.prevGy, this.gy, ny), y1: Math.max(this.prevGy, this.gy, ny), c: colIdx });
        } else if (grp === 96) {
          this._appendGfxNode(this._svgEl('rect', { x: f1(Math.min(x0, x1)), y: f1(Math.min(y0, y1)), width: f1(Math.max(1, Math.abs(x1 - x0))), height: f1(Math.max(1, Math.abs(y1 - y0))), fill: col }));
          this._gfxShapes.push({ t: 'box', x0: Math.min(this.gx, nx), x1: Math.max(this.gx, nx), y0: Math.min(this.gy, ny), y1: Math.max(this.gy, ny), c: colIdx });
        } else if (grp === 144 || grp === 152) {
          const attrs = { cx: f1(x0), cy: f1(y0), r: f1(Math.max(1, Math.hypot(x1 - x0, y1 - y0))), fill: grp === 152 ? col : 'none' };
          if (grp !== 152) { attrs.stroke = col; attrs['stroke-width'] = 2; }
          this._appendGfxNode(this._svgEl('circle', attrs));
        }
      }
      this.prevGx = this.gx; this.prevGy = this.gy; this.gx = nx; this.gy = ny;
    }

    _point(x, y) {
      for (let i = this._gfxShapes.length - 1; i >= 0; i--) {
        const s = this._gfxShapes[i];
        if (s.t === 'box' && x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return s.c;
        if (s.t === 'pt' && Math.abs(x - s.x) <= 4 && Math.abs(y - s.y) <= 4) return s.c;
      }
      const col = Math.floor((x + this.origX) / (1280 / this.cols));
      const row = Math.floor((1023 - (y + this.origY)) / (1024 / this.rows));
      const cell = this.grid[row] && this.grid[row][col];
      return (cell && cell.raw !== 32) ? cell.fg : this.gfxBg;
    }

    _sound(channel, amp, pitch, dur) {
      this._soundLog.push({ channel, amp, pitch, dur });
      try {
        if (this._soundMuted || (this.engine && this.engine.muted)) return;
        const ctx = (this.engine && this.engine.audioSynth && this.engine.audioSynth.ctx) || (typeof window !== 'undefined' && window.__astSharedAudioCtx) || null;
        if (!ctx || ctx.state === 'closed') return;
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
        const sec = clamp(Math.abs(dur || 1) * 0.05, 0.03, 3.0);
        const vol = amp < 0 ? Math.min(1, Math.abs(amp) / 15) : (amp > 0 ? 0.65 : 0);
        if (vol <= 0) return;
        const ch = channel & 3;
        const freq = ch === 0 ? 90 + (pitch & 7) * 55 : clamp(440 * Math.pow(2, (pitch - 101) / 48), 55, 4400);
        const osc = ctx.createOscillator(), gain = ctx.createGain(), t0 = ctx.currentTime + 0.004;
        osc.type = ch === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(vol * 0.09, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + sec);
        osc.connect(gain); gain.connect(ctx.destination);
        this._activeOscs.add(osc);
        osc.onended = () => this._activeOscs.delete(osc);
        osc.start(t0); osc.stop(t0 + sec + 0.01);
      } catch (_) {}
    }

    _stopAllAudio() { this._activeOscs.forEach((o) => { try { o.stop(); } catch (_) {} }); this._activeOscs.clear(); }
    _decodeBinB64(b64) { return decodeB64Bytes(b64); }

    _findBinaryEntry(name) {
      const bins = this.program && this.program.bins;
      if (!bins) return null;
      const clean = normName(name);
      for (const k of Object.keys(bins)) if (normName(k) === clean) return { key: k, entry: bins[k] };
      return null;
    }

    _openVirtualFile(name, mode) {
      const clean = normName(name);
      let bytes = null;
      const hit = this._findBinaryEntry(clean);
      if (hit) bytes = Array.from(decodeB64Bytes(hit.entry.b64));
      else if (this.program && this.program.files) {
        for (const k of Object.keys(this.program.files)) {
          if (normName(k) === clean) { bytes = Array.from(String(this.program.files[k]), (ch) => ch.charCodeAt(0) & 0xff); break; }
        }
      }
      if (!bytes) { if (mode === 'r') return 0; bytes = []; }
      const h = this._nextHandle++;
      this._fileHandles.set(h, { name: clean, data: bytes, pos: 0, mode });
      return h;
    }

    _ensure6502Sync() {
      if (this.cpu6502) return this.cpu6502;
      const mod = global.__AST_BBC_6502__ || (typeof window !== 'undefined' && window.__AST_BBC_6502__);
      if (mod && typeof mod.BbcModelB6502 === 'function') {
        this.cpu6502 = new mod.BbcModelB6502(this);
        if (typeof localStorage !== 'undefined') {
          try {
            const p = JSON.parse(localStorage.getItem('lumina_bbc_byo_roms') || 'null');
            if (p) for (const k of ['os', 'basic', 'dfs']) if (p[k]) this.cpu6502.loadRom(k, decodeB64Bytes(p[k]));
          } catch (_) {}
        }
      }
      return this.cpu6502;
    }

    attachByoRom(kind, bytes) {
      const cpu = this._ensure6502Sync();
      const ok = Boolean(cpu && cpu.loadRom(kind, bytes));
      const lbl = ok && this.stageSvg && this.stageSvg.querySelector && this.stageSvg.querySelector('#bbc-status-label');
      if (lbl) lbl.textContent = `MODEL B · BYO-ROM (${kind.toUpperCase()})`;
      return ok;
    }

    _scanTokenisedTop(pageAddr) {
      let p = pageAddr & 0xffff, guard = 4096;
      if (this.ram[p] !== 0x0d) return (p + 0x400) & 0xffff;
      while (p + 1 < 0x8000 && guard-- > 0 && this.ram[p] === 0x0d) {
        if (this.ram[p + 1] === 0xff) return (p + 2) & 0xffff;
        const len = this.ram[p + 3];
        if (len < 4) break;
        p += len;
      }
      return p & 0xffff;
    }

    _oscli(cmdStr) {
      const m = /^(\/|[A-Za-z.]+)\s*(.*)$/.exec(String(cmdStr || '').trim());
      if (!m) return;
      const verb = m[1].toUpperCase(), rest = m[2].trim();
      if (verb === 'FX' || verb === 'OPT') {
        const [fx, p1, p2] = rest.split(',').map((n) => parseInt(n.trim(), 10) || 0);
        if (fx === 15 || fx === 21) this._keyQueue = [];
        else if (fx === 19) this._yieldBasic = true;
        else if (fx === 210) this._soundMuted = p1 !== 0;
        else if (fx === 138 && p1 === 0) {
          const ch = p2 & 0xff;
          if (ch === 249) this._pendingAutoRun = true;
          else if ((ch === 13 || (ch >= 32 && ch < 127)) && this._keyQueue.length < 32) this._keyQueue.push(ch);
        }
      } else if (verb === 'CAT' || verb === '.') {
        this._putStr([...Object.keys((this.program && this.program.files) || {}), ...Object.keys((this.program && this.program.bins) || {})].join('  ') + '\n');
      } else if (verb === 'LOAD' && rest) {
        const parts = rest.split(/\s+/), hit = this._findBinaryEntry(parts[0]);
        if (hit) {
          const data = decodeB64Bytes(hit.entry.b64);
          const addr = (parts[1] ? parseInt(parts[1].replace(/^&/, '0x'), 16) : hit.entry.loadAddr) & 0x7fff;
          this.ram.set(data.subarray(0, Math.min(data.length, 0x8000 - addr)), addr);
        }
      } else if (verb === 'RUN' || verb === '/') {
        const hit = this._findBinaryEntry(rest);
        if (hit) this._runBinaryEntry(hit.entry);
      }
    }

    _runBinaryEntry(entry) {
      const data = decodeB64Bytes(entry.b64), load = entry.loadAddr & 0x7fff;
      this.ram.set(data.subarray(0, Math.min(data.length, 0x8000 - load)), load);
      const cpu = this._ensure6502Sync();
      if (cpu) {
        this._cpuMode = true;
        cpu.startAt(entry.execAddr & 0xffff);
        cpu.stepBudget(80000);
        if (cpu.halted) this._cpuMode = false; else cpu._execReplaced = true;
      }
    }

    _buildHostBridge() {
      const rt = this;
      const cc = (c) => CLASSIC_COL[(c | 0) & 7] ?? 7;
      const cxy = (x, y) => [x * 2, Math.max(0, 1024 - y * 2.56)];
      return {
        mode: (m) => rt._initMode(m),
        cls: () => rt._resetGrid(),
        clg: () => rt._clearGfx(false),
        colour: (c) => { if (c < 128) rt.textFg = c; else rt.textBg = c - 128; },
        classicColor: (fg, bg) => { if (fg != null) rt.textFg = cc(fg); if (bg != null) rt.textBg = cc(bg); },
        classicLine: (x1, y1, x2, y2, col, st) => {
          if (col != null) rt.gfxFg = cc(col);
          const [bx1, by1] = cxy(x1, y1), [bx2, by2] = cxy(x2, y2);
          rt._plot(4, bx1, by1);
          if (st === 'BF') rt._plot(101, bx2, by2);
          else if (st === 'B') { rt._plot(5, bx2, by1); rt._plot(5, bx2, by2); rt._plot(5, bx1, by2); rt._plot(5, bx1, by1); }
          else rt._plot(5, bx2, by2);
        },
        classicCircle: (x, y, r, col) => { if (col != null) rt.gfxFg = cc(col); const [bx, by] = cxy(x, y); rt._plot(4, bx, by); rt._plot(149, bx + r * 2, by); },
        classicPset: (x, y, col) => { if (col != null) rt.gfxFg = cc(col); const [bx, by] = cxy(x, y); rt._plot(69, bx, by); },
        gcol: (m, c) => { rt.gfxMode = m & 7; if (c < 128) rt.gfxFg = c; else rt.gfxBg = c - 128; },
        plot: (k, x, y) => rt._plot(k, x, y),
        vdu: (b) => rt._vdu(b),
        point: (x, y) => rt._point(x, y),
        sound: (ch, a, p, d) => rt._sound(ch, a, p, d),
        envelope: (a) => { if (a && a.length) rt._envelopes[a[0] | 0] = a; },
        allocRam: (sz) => { const b = rt._ramAllocPtr; if (b + sz < 0x7c00) rt._ramAllocPtr += sz; return b; },
        getTop: (p) => rt._scanTokenisedTop(p),
        consumeAutoRun: () => { const v = rt._pendingAutoRun; rt._pendingAutoRun = false; return v; },
        consumeYield: () => { const v = rt._yieldBasic; rt._yieldBasic = false; return v; },
        readByte: (a) => rt.ram[a & 0xffff],
        writeByte: (a, v) => { rt.ram[a & 0xffff] = v & 0xff; },
        readWord: (a) => (rt.ram[a & 0xffff] | (rt.ram[(a + 1) & 0xffff] << 8) | (rt.ram[(a + 2) & 0xffff] << 16) | (rt.ram[(a + 3) & 0xffff] << 24)) | 0,
        writeWord: (a, v) => { for (let k = 0; k < 4; k++) rt.ram[(a + k) & 0xffff] = (v >> (k * 8)) & 0xff; },
        readStr: (a) => {
          let s = '';
          for (let n = 0; n < 255; n++) { const b = rt.ram[(a + n) & 0xffff]; if (b === 13) break; s += String.fromCharCode(b); }
          return s;
        },
        writeStr: (a, s) => {
          const str = String(s || '').slice(0, 254);
          for (let n = 0; n < str.length; n++) rt.ram[(a + n) & 0xffff] = str.charCodeAt(n) & 0xff;
          rt.ram[(a + str.length) & 0xffff] = 13;
        },
        openFile: (n, m) => rt._openVirtualFile(n, m),
        bget: (h) => { const f = rt._fileHandles.get(h); return f && f.pos < f.data.length ? f.data[f.pos++] : 0; },
        bput: (h, b) => { const f = rt._fileHandles.get(h); if (f) f.data[f.pos++] = b & 0xff; },
        eof: (h) => { const f = rt._fileHandles.get(h); return !f || f.pos >= f.data.length; },
        ext: (h) => { const f = rt._fileHandles.get(h); return f ? f.data.length : 0; },
        closeFile: (h) => { if (h === 0) rt._fileHandles.clear(); else rt._fileHandles.delete(h); },
        oscli: (c) => rt._oscli(c),
        call6502: (addr, a, x, y) => {
          const cpu = rt._ensure6502Sync();
          if (!cpu) return 0;
          const res = cpu.callSubroutine(addr, a, x, y, 120000);
          if (cpu._vsyncHit) rt._yieldBasic = true;
          return res;
        },
        printText: (t) => rt._putStr(t),
        tabX: (x) => { const t = clamp(x | 0, 0, rt.cols - 1); if (t < rt.curCol) rt._putChar(10); while (rt.curCol < t) rt._putChar(32); },
        tabXY: (x, y) => { rt.curCol = clamp(rt._win.l + (x | 0), rt._win.l, rt._win.r); rt.curRow = clamp(rt._win.t + (y | 0), rt._win.t, rt._win.b); },
        getPos: () => rt.curCol, getVpos: () => rt.curRow, getCount: () => rt.printCount,
        inkey: (n) => n === -256 ? ((rt.program && rt.program.osId) || 0) : n < 0 ? (rt._pressedInkeys.has(n) ? -1 : 0) : (rt._keyQueue.length ? rt._keyQueue.shift() : -1),
        readKeyChar: () => (rt._keyQueue.length ? rt._keyQueue.shift() : 0),
        pollKeyChar: () => (rt._keyQueue.length ? rt._keyQueue.shift() : -1),
        beginInput: () => { rt._inputActive = true; rt._inputBuffer = ''; },
        pollInputLine: () => (rt._completedInputLines.length ? rt._completedInputLines.shift() : null),
        getTimeCs: () => (rt._cpuMode && rt.cpu6502) ? rt.cpu6502.centisecs : Math.floor(rt._simTimeSec * 100),
        chain: (name) => {
          const files = rt.program && rt.program.files;
          if (!files || !rt.basicVm) return false;
          const clean = normName(name);
          const hit = Object.keys(files).find((k) => { const n = normName(k); return n === clean || n.replace(/\.BAS$/i, '') === clean; });
          if (!hit) return false;
          rt.basicVm.load(files[hit]);
          return true;
        }
      };
    }

    flushSvg() {
      if (!this.doc || !this.textRoot || this.dirtyRows.size === 0) return;
      const cellW = 640 / this.cols, cellH = 512 / this.rows;
      const fontSize = Math.min(cellH * 0.84, cellW * 1.52), isTT = this.modeNum === 7;
      const bgDef = this._resolveColour(this.gfxBg);

      this.dirtyRows.forEach((r) => {
        const g = this.rowGroups[r], row = this.grid[r];
        if (!g || !row) return;
        clearKids(g);
        let curFg = this._resolveColour(row[0].fg), curBg = this._resolveColour(row[0].bg);
        let dblH = false, gfx = false, txt = '', startC = 0, rFg = curFg, rBg = curBg;

        const flush = (endC) => {
          if (!txt.length) return;
          const x = startC * cellW, y = r * cellH;
          if (rBg !== '#000000' && rBg !== bgDef) g.appendChild(this._svgEl('rect', { x: f1(x), y: f1(y), width: f1((endC - startC) * cellW), height: f1(cellH), fill: rBg }));
          if (txt.trim().length > 0) {
            const el = this._svgEl('text', { x: f1(x), y: f1(y + cellH * 0.82), fill: rFg, 'font-size': f1(dblH ? fontSize * 1.45 : fontSize), 'xml:space': 'preserve' });
            el.textContent = txt; g.appendChild(el);
          }
          txt = '';
        };

        for (let c = 0; c < this.cols; c++) {
          const cell = row[c], raw = cell.raw;
          if (isTT && raw >= 128 && raw <= 159) {
            flush(c);
            if (raw >= 129 && raw <= 135) { curFg = BBC_PALETTE[raw - 128]; gfx = false; }
            else if (raw >= 145 && raw <= 151) { curFg = BBC_PALETTE[raw - 144]; gfx = true; }
            else if (raw === 141 || raw === 140) dblH = raw === 141;
            else if (raw === 156) curBg = '#000000';
            else if (raw === 157) curBg = curFg;
            startC = c + 1; rFg = curFg; rBg = curBg; continue;
          }
          const cFg = isTT ? curFg : this._resolveColour(cell.fg), cBg = isTT ? curBg : this._resolveColour(cell.bg);
          if (isTT && gfx && raw >= 160) {
            flush(c);
            const mp = this._buildMosaicPath(raw, c * cellW, r * cellH, cellW, cellH, cFg);
            if (mp) g.appendChild(mp);
            startC = c + 1; continue;
          }
          if (!isTT && this._udgs[raw]) {
            flush(c);
            const ux = c * cellW, uy = r * cellH;
            if (cBg !== '#000000' && cBg !== bgDef) g.appendChild(this._svgEl('rect', { x: f1(ux), y: f1(uy), width: f1(cellW), height: f1(cellH), fill: cBg }));
            g.appendChild(this._buildUdgPath(this._udgs[raw], ux, uy, cellW, cellH, cFg));
            startC = c + 1; continue;
          }
          if (!txt.length || cFg !== rFg || cBg !== rBg) { flush(c); startC = c; rFg = cFg; rBg = cBg; }
          txt += cell.ch;
        }
        flush(this.cols);
      });
      this.dirtyRows.clear();
    }

    _mapKeyToInkey(code, key) {
      const c = String(code || '').toLowerCase();
      return CODE_TO_BBC_INKEY[c] ?? CODE_TO_BBC_INKEY[c.replace(/^(?:key|digit)/, '')] ?? CODE_TO_BBC_INKEY[String(key || '').toLowerCase()] ?? 0;
    }

    _handleMediaInput(pkt) {
      if (!pkt) return false;
      if (pkt.channel === 'release-all') { this.releaseAllInputs(); return true; }
      if (pkt.channel !== 'key-down' && pkt.channel !== 'key-up') return false;
      const inkey = this._mapKeyToInkey(pkt.code, pkt.key);
      if (pkt.channel === 'key-up') { if (inkey < 0) this._pressedInkeys.delete(inkey); return { consumed: true, exclusive: true }; }

      let ks = String(pkt.key || '');
      if (ks === 'CapsLock' || pkt.code === 'CapsLock') { this._capsLock = !this._capsLock; return { consumed: true, exclusive: true }; }
      if (this._capsLock && ks.length === 1 && ks >= 'a' && ks <= 'z') ks = ks.toUpperCase();
      if (inkey < 0) this._pressedInkeys.add(inkey);
      if (this.engine && !this.engine.isPlaying && this.engine.play) { try { this.engine.play(); } catch (_) {} }

      if (this._inputActive) {
        if (ks === 'Enter' || pkt.code === 'Enter') {
          this._putChar(10); this._completedInputLines.push(this._inputBuffer); this._inputBuffer = ''; this._inputActive = false;
        } else if (ks === 'Backspace' || pkt.code === 'Backspace') {
          if (this._inputBuffer.length) { this._inputBuffer = this._inputBuffer.slice(0, -1); this._putChar(127); }
        } else if (ks.length === 1) { this._inputBuffer += ks; this._putChar(ks.charCodeAt(0)); }
      } else {
        const ascii = SPECIAL_KEY[ks] ?? SPECIAL_KEY[pkt.code] ?? (ks.length === 1 ? ks.charCodeAt(0) : -1);
        if (ascii >= 0 && this._keyQueue.length < 32) this._keyQueue.push(ascii);
      }
      this.flushSvg();
      return { consumed: true, exclusive: true };
    }

    handleForwardedKeyEvent(kind, p) {
      return this._handleMediaInput({ channel: kind === 'keyup' ? 'key-up' : 'key-down', code: (p && p.code) || '', key: (p && p.key) || '' });
    }
    releaseAllInputs() { this._pressedInkeys.clear(); }

    _bindOnStageButtons() {
      if (!this.stageSvg || !this.stageSvg.querySelectorAll) return;
      const bind = (el, evs, fn) => {
        if (!el.addEventListener) return;
        for (const e of evs) el.addEventListener(e, fn);
        this._pointerCleanups.push(() => { for (const e of evs) el.removeEventListener(e, fn); });
      };
      for (const el of this.stageSvg.querySelectorAll('[data-bbc-key]')) {
        const code = el.getAttribute('data-bbc-key') || '', key = code === 'Space' ? ' ' : code;
        bind(el, ['pointerdown'], (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (ev && ev.stopPropagation) ev.stopPropagation();
          el.setAttribute('opacity', '0.68');
          this._handleMediaInput({ channel: 'key-down', code, key });
          if (this.stageSvg && this.stageSvg.focus) { try { this.stageSvg.focus({ preventScroll: true }); } catch (_) {} }
        });
        bind(el, ['pointerup', 'pointerleave', 'pointercancel'], () => { el.setAttribute('opacity', '1'); this._handleMediaInput({ channel: 'key-up', code, key }); });
      }
      for (const el of this.stageSvg.querySelectorAll('[data-bbc-act]')) {
        const act = el.getAttribute('data-bbc-act');
        bind(el, ['pointerdown'], (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (act === 'run') this.reset();
          else if (act === 'break' && this.basicVm) { this.basicVm.running = false; this.basicVm.halted = true; this._stopAllAudio(); this._putStr('\nEscape\n'); this.flushSvg(); }
        });
      }
    }

    mount(container, stageSvg) {
      if (container) this.container = container;
      if (stageSvg) this.stageSvg = stageSvg;
      const doc = this.doc || (typeof document !== 'undefined' ? document : null);
      if (!doc) throw new Error('[AST BBC] Document unavailable.');
      const qs = (sel) => (this.stageSvg && this.stageSvg.querySelector ? this.stageSvg.querySelector(sel) : null);
      const ensureLayer = (id) => {
        let el = qs('#' + id);
        if (!el) { el = this._svgEl('g', { id }); if (this.container && this.container.appendChild) this.container.appendChild(el); }
        return el;
      };
      this.bgRect = qs('#bbc-bg-rect');
      this.gfxRoot = ensureLayer('bbc-gfx-root');
      this.textRoot = ensureLayer('bbc-text-root');

      const g = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' && window.__astGestures);
      if (g && g.registerMediaInputSink) g.registerMediaInputSink(this._sinkId, { exclusiveKeyboard: true, exclusivePointer: false, onInput: (p) => this._handleMediaInput(p) });
      this._bindOnStageButtons();
      this._bootBasic();
      this._mounted = true;
      this.flushSvg();
    }

    _bootBasic() {
      const mod = global.__AST_BBC_BASIC__ || (typeof window !== 'undefined' && window.__AST_BBC_BASIC__);
      if (!mod || !mod.BbcBasicVM) throw new Error('[AST BBC] Missing ast-bbc-basic.js.');
      this._stopAllAudio();
      this._pressedInkeys.clear(); this._keyQueue = [];
      this._inputActive = this._pendingAutoRun = this._yieldBasic = this._soundMuted = this._cpuMode = false;
      this._inputBuffer = ''; this._completedInputLines = [];
      this._tickCount = this._simTimeSec = 0; this._ramAllocPtr = 0x2000;
      this.ram.fill(0); this._fileHandles.clear(); this._udgs = Object.create(null);
      this._initMode(7);

      const pageAddr = (this.program && this.program.pageAddr) || 0x1900;
      if (this.program && this.program.entryRaw) {
        const raw = decodeB64Bytes(this.program.entryRaw), st = pageAddr & 0x7fff;
        this.ram.set(raw.subarray(0, Math.min(raw.length, 0x7c00 - st)), st);
        this._ramAllocPtr = Math.min(0x7000, Math.max(0x2000, st + raw.length + 16));
      }

      const startVm = () => {
        if (this.program && this.program.entryBinary && this.program.bins && this.program.bins[this.program.entryBinary]) {
          this._runBinaryEntry(this.program.bins[this.program.entryBinary]);
          this.flushSvg(); return;
        }
        this.basicVm = new mod.BbcBasicVM(this._buildHostBridge(), { maxStepsPerTick: 3500, pageAddr, caseSensitive: (this.program && this.program.dialect) !== 'classic-basic' });
        this._lastError = null;
        try { this.basicVm.load(this.program.basic || ''); this.basicVm.runStepBudget(3500); }
        catch (err) { this._lastError = (err && err.message) || String(err); this._putStr('BASIC ERROR: ' + this._lastError); }
      };

      const needs6502 = Boolean(this.program && (this.program.needs6502 || this.program.entryBinary));
      const lazy = global.ASTLazyLoader || (typeof window !== 'undefined' && window.ASTLazyLoader);
      if (needs6502 && !this._ensure6502Sync() && lazy && lazy.ensureBbc6502) {
        lazy.ensureBbc6502().then(() => { if (this._mounted) { this._ensure6502Sync(); startVm(); this.flushSvg(); } }).catch(() => startVm());
        return;
      }
      startVm();
    }

    step(dtSec) {
      if (!this._mounted) return;
      const dt = (typeof dtSec === 'number' && dtSec > 0) ? Math.min(0.05, dtSec) : 0.02;
      this._tickCount++; this._simTimeSec += dt;
      if (this._cpuMode && this.cpu6502 && !this.cpu6502.halted) {
        this.cpu6502.stepTime(dt);
        if (this.cpu6502.screenDirty && this.cpu6502.flushScreenRamToSvg) this.cpu6502.flushScreenRamToSvg();
      } else if (this.basicVm && this.basicVm.running && !this.basicVm.halted) {
        try { this.basicVm.runStepBudget(clamp(Math.round(dt * 175000), 200, 8000)); }
        catch (err) { this._lastError = (err && err.message) || String(err); this.basicVm.running = false; this.basicVm.halted = true; }
      }
      if (this.engine && this.engine.vars) {
        this.engine.vars.bbc_ticks = this._tickCount;
        this.engine.vars.bbc_line = this.basicVm ? this.basicVm.getCurrentLineNumber() : (this.cpu6502 ? this.cpu6502.PC : 0);
      }
      this.flushSvg();
    }

    reset() { if (this._mounted) { this._bootBasic(); this.flushSvg(); } }

    getTelemetrySummary() {
      const lines = [];
      for (let r = 0; r < this.rows && lines.length < 14; r++) {
        const t = (this.grid[r] || []).map((c) => (c && c.ch) || ' ').join('').trimEnd();
        if (t) lines.push(t);
      }
      return {
        runtime: this._cpuMode ? 'bbc-6502' : 'bbc-basic',
        dialect: (this.program && this.program.dialect) || 'bbc',
        mode: this.modeNum,
        running: Boolean(this._cpuMode ? (this.cpu6502 && !this.cpu6502.halted) : (this.basicVm && this.basicVm.running && !this.basicVm.halted)),
        waitingForInput: Boolean(this._inputActive),
        cpu6502Active: Boolean(this._cpuMode),
        line: this.basicVm ? this.basicVm.getCurrentLineNumber() : (this.cpu6502 ? this.cpu6502.PC : 0),
        ticks: this._tickCount,
        error: this._lastError || null,
        screenText: lines.join('\n').slice(0, 640)
      };
    }

    destroy() {
      this._mounted = false;
      this._stopAllAudio();
      const g = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' && window.__astGestures);
      if (g && g.unregisterMediaInputSink) g.unregisterMediaInputSink(this._sinkId);
      for (const fn of this._pointerCleanups) { try { fn(); } catch (_) {} }
      this._pointerCleanups = [];
      clearKids(this.gfxRoot); clearKids(this.textRoot);
      this.basicVm = null;
    }
  }

  ASTBbcRuntime.BBC_PALETTE = BBC_PALETTE;
  ASTBbcRuntime.CODE_TO_BBC_INKEY = CODE_TO_BBC_INKEY;
  global.ASTBbcRuntime = ASTBbcRuntime;
  if (typeof window !== 'undefined') window.ASTBbcRuntime = ASTBbcRuntime;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTBbcRuntime, BBC_PALETTE, CODE_TO_BBC_INKEY };
})(typeof window !== 'undefined' ? window : globalThis);
