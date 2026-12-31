/**
 * static/player/ast-bbc-vm.js — Lumina Clean-Room Pure-SVG BBC Micro VDU + SN76489 Runtime
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:bbc-vm) mount (0 KB initial boot; pure SVG vector graphics; zero copyrighted ROMs).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_GFX_NODES = 600;

  // Authentic BBC Micro 8-colour physical palette
  const BBC_PALETTE = Object.freeze([
    '#000000', '#ff0000', '#00ff00', '#ffff00',
    '#0000ff', '#ff00ff', '#00ffff', '#ffffff'
  ]);

  // BBC Micro screen modes (cols, rows, palette defaults)
  const BBC_MODES = Object.freeze({
    0: { cols: 80, rows: 32, pal: [0, 7] },
    1: { cols: 40, rows: 32, pal: [0, 1, 3, 7] },
    2: { cols: 20, rows: 32, pal: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7] },
    3: { cols: 80, rows: 25, pal: [0, 7] },
    4: { cols: 40, rows: 32, pal: [0, 7] },
    5: { cols: 20, rows: 32, pal: [0, 1, 3, 7] },
    6: { cols: 40, rows: 25, pal: [0, 7] },
    7: { cols: 40, rows: 25, pal: [0, 1, 2, 3, 4, 5, 6, 7], teletext: true }
  });

  const CODE_TO_BBC_INKEY = Object.freeze({
    shiftleft: -1, shiftright: -1, shift: -1, controlleft: -2, controlright: -2, control: -2,
    arrowleft: -26, arrowright: -122, arrowup: -58, arrowdown: -42,
    space: -99, ' ': -99, enter: -74, escape: -113, backspace: -90, tab: -97,
    q: -17, w: -34, e: -35, r: -52, t: -36, y: -69, u: -54, i: -38, o: -55, p: -56,
    a: -66, s: -82, d: -51, f: -68, g: -84, h: -85, j: -70, k: -71, l: -87,
    z: -98, x: -67, c: -83, v: -100, b: -101, n: -86, m: -102,
    '0': -40, '1': -49, '2': -50, '3': -18, '4': -19, '5': -20, '6': -53, '7': -37, '8': -22, '9': -39,
    ',': -103, '.': -104, '/': -105, ';': -73
  });

  // VDU parameter byte counts
  const VDU_QUEUE_LEN = Object.freeze({ 1: 1, 17: 1, 18: 2, 19: 5, 22: 1, 23: 9, 25: 5, 28: 4, 29: 4, 31: 2 });

  function decodeBase64Json(payload) {
    if (payload && typeof payload === 'object') return payload;
    if (typeof payload !== 'string') return {};
    let str = '';
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      str = Buffer.from(payload, 'base64').toString('utf8');
    } else if (typeof atob === 'function') {
      const bin = atob(payload);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      str = new TextDecoder('utf-8').decode(bytes);
    }
    return JSON.parse(str);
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
      this._padEls = [];
      this._activeOscs = new Set();
      this._soundLog = [];
      this._envelopes = Object.create(null);

      // Input state
      this._pressedInkeys = new Set();
      this._keyQueue = [];
      this._inputActive = false;
      this._inputBuffer = '';
      this._completedInputLines = [];

      // VDU / Display state
      this.modeNum = 7;
      this.cols = 40;
      this.rows = 25;
      this.palette = [0, 1, 2, 3, 4, 5, 6, 7];
      this.textFg = 7;
      this.textBg = 0;
      this.gfxFg = 7;
      this.gfxBg = 0;
      this.gfxMode = 0;
      this.curCol = 0;
      this.curRow = 0;
      this.printCount = 0;

      // BBC 1280x1024 graphics cursor & origin
      this.gx = 0;
      this.gy = 0;
      this.prevGx = 0;
      this.prevGy = 0;
      this.origX = 0;
      this.origY = 0;

      // VDU multi-byte state machine
      this._vduCmd = -1;
      this._vduArgs = [];
      this._vduNeed = 0;

      // Text grid & SVG DOM nodes
      this.grid = [];
      this.dirtyRows = new Set();
      this.gfxRoot = null;
      this.textRoot = null;
      this.bgRect = null;
      this.rowGroups = [];
      this.gfxNodeCount = 0;
      this._gfxShapes = []; // lightweight hit records for POINT(x,y)
      this._udgs = Object.create(null); // VDU 23 user-defined 8x8 glyphs
      this._vdu5 = false; // VDU 5 writes text at graphics cursor
      this._win = { l: 0, b: 24, r: 39, t: 0 };
      this.ram = new Uint8Array(65536);
      this._ramAllocPtr = 0x2000;
      this._fileHandles = new Map();
      this._nextHandle = 1;
      this.cpu6502 = null;
      this._cpuMode = false;
      this._tickCount = 0;
      this.basicVm = null;
      this._lastError = null;
    }

    _resolveColour(logical) {
      const len = this.palette.length || 8;
      const phys = this.palette[((logical | 0) & 15) % len] ?? 7;
      return BBC_PALETTE[phys & 7] || '#ffffff';
    }

    _toSvgX(bbcX) { return (bbcX + this.origX) * 0.5; }
    _toSvgY(bbcY) { return 512 - (bbcY + this.origY) * 0.5; }

    _initMode(modeNum) {
      const m = ((modeNum | 0) & 7);
      const spec = BBC_MODES[m] || BBC_MODES[7];
      this.modeNum = m;
      this.cols = spec.cols;
      this.rows = spec.rows;
      this.palette = spec.pal.slice();
      this.textFg = spec.pal.length - 1;
      this.textBg = 0;
      this.gfxFg = spec.pal.length - 1;
      this.gfxBg = 0;
      this.origX = 0;
      this.origY = 0;
      this.gx = 0;
      this.gy = 0;
      this.prevGx = 0;
      this.prevGy = 0;
      this._vdu5 = false;
      this._win = { l: 0, b: this.rows - 1, r: this.cols - 1, t: 0 };
      this._resetGrid();
      this._clearGfx();
      this._rebuildRowNodes();
      if (this.cpu6502) this.cpu6502.ulaCtrl = m === 7 ? 0x4b : m === 5 ? 0xc4 : m === 2 ? 0xf4 : m === 1 ? 0xd8 : m === 4 ? 0x88 : 0x9c;
      if (this.engine && this.engine.vars) this.engine.vars.bbc_mode = m;
    }

    _resetGrid() {
      this.grid = new Array(this.rows);
      for (let r = 0; r < this.rows; r++) {
        this.grid[r] = new Array(this.cols);
        for (let c = 0; c < this.cols; c++) {
          this.grid[r][c] = { ch: ' ', fg: this.textFg, bg: this.textBg, raw: 32 };
        }
        this.dirtyRows.add(r);
      }
      this.curCol = 0;
      this.curRow = 0;
      this.printCount = 0;
    }

    _clearGfx() {
      this.gfxNodeCount = 0;
      this._gfxShapes = [];
      if (this.bgRect) this.bgRect.setAttribute('fill', this._resolveColour(this.gfxBg));
      if (this.gfxRoot) {
        while (this.gfxRoot.firstChild) this.gfxRoot.removeChild(this.gfxRoot.firstChild);
      }
    }

    _rebuildRowNodes() {
      if (!this.textRoot || !this.doc) return;
      while (this.textRoot.firstChild) this.textRoot.removeChild(this.textRoot.firstChild);
      this.rowGroups = new Array(this.rows);
      for (let r = 0; r < this.rows; r++) {
        const g = this.doc.createElementNS(SVG_NS, 'g');
        this.textRoot.appendChild(g);
        this.rowGroups[r] = g;
        this.dirtyRows.add(r);
      }
    }

    _clearCell(cell) { cell.ch = ' '; cell.fg = this.textFg; cell.bg = this.textBg; cell.raw = 32; }

    _scrollUp() {
      const top = this._win.t, bot = this._win.b;
      for (let r = top; r < bot; r++) {
        for (let c = this._win.l; c <= this._win.r; c++) Object.assign(this.grid[r][c], this.grid[r + 1][c]);
        this.dirtyRows.add(r);
      }
      for (let c = this._win.l; c <= this._win.r; c++) this._clearCell(this.grid[bot][c]);
      this.dirtyRows.add(bot);
      this.curRow = bot;
    }

    _putChar(code) {
      if (code === 10) {
        this.curCol = this._win.l;
        this.curRow++;
        if (this.curRow > this._win.b) this._scrollUp();
        return;
      }
      if (code === 13) { this.curCol = this._win.l; return; }
      if (code === 8) { if (this.curCol > 0) this.curCol--; return; }
      if (code === 9) { this.curCol = Math.min(this.cols - 1, this.curCol + 1); return; }
      if (code === 11) { if (this.curRow > 0) this.curRow--; return; }
      if (code === 127) {
        if (this.curCol > 0) {
          this.curCol--;
          const cell = this.grid[this.curRow][this.curCol];
          cell.ch = ' ';
          cell.raw = 32;
          this.dirtyRows.add(this.curRow);
        }
        return;
      }

      if (this._vdu5 && code >= 32 && this.doc && this.gfxRoot) {
        const sx = this._toSvgX(this.gx), sy = this._toSvgY(this.gy);
        const col = this._resolveColour(this.gfxFg);
        const udg = this._udgs[code];
        if (udg) {
          this._appendGfxNode(this._buildUdgPath(udg, sx, sy, 16, 16, col));
        } else if (code < 127) {
          const t = this.doc.createElementNS(SVG_NS, 'text');
          t.setAttribute('x', sx.toFixed(1));
          t.setAttribute('y', (sy + 14).toFixed(1));
          t.setAttribute('fill', col);
          t.setAttribute('font-size', '14');
          t.setAttribute('font-family', "ui-monospace, 'Courier New', monospace");
          t.textContent = String.fromCharCode(code);
          this._appendGfxNode(t);
        }
        this.gx += 32;
        return;
      }

      if (this.curRow > this._win.b) this._scrollUp();
      const cell = this.grid[this.curRow][this.curCol];
      cell.raw = code;
      cell.fg = this.textFg;
      cell.bg = this.textBg;
      cell.ch = (code >= 32 && code < 127) ? String.fromCharCode(code) : ' ';
      this.dirtyRows.add(this.curRow);
      this.printCount++;
      this.curCol++;
      if (this.curCol > this._win.r) {
        this.curCol = this._win.l;
        this.curRow++;
        if (this.curRow > this._win.b) this._scrollUp();
      }
    }

    _buildUdgPath(bytes, x, y, w, h, fill) {
      const pw = w / 8, ph = h / 8;
      let d = '';
      for (let row = 0; row < 8; row++) {
        const bits = bytes[row] & 0xff;
        if (!bits) continue;
        let col = 0;
        while (col < 8) {
          if ((bits & (0x80 >> col)) === 0) { col++; continue; }
          const start = col;
          while (col < 8 && (bits & (0x80 >> col)) !== 0) col++;
          d += `M${(x + start * pw).toFixed(1)} ${(y + row * ph).toFixed(1)}h${((col - start) * pw).toFixed(1)}v${ph.toFixed(1)}h-${((col - start) * pw).toFixed(1)}z`;
        }
      }
      const p = this.doc.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d || 'M0 0');
      p.setAttribute('fill', fill);
      return p;
    }

    _vdu(byte) {
      const b = byte & 0xff;
      if (this._vduNeed > 0) {
        this._vduArgs.push(b);
        this._vduNeed--;
        if (this._vduNeed === 0) this._execVduCommand(this._vduCmd, this._vduArgs);
        return;
      }
      if (VDU_QUEUE_LEN[b]) {
        this._vduCmd = b;
        this._vduArgs = [];
        this._vduNeed = VDU_QUEUE_LEN[b];
        return;
      }
      if (b === 4) { this._vdu5 = false; return; }
      if (b === 5) { this._vdu5 = true; return; }
      if (b === 7) { this._sound(1, -12, 100, 3); return; }
      if (b === 12) {
        for (let r = this._win.t; r <= this._win.b; r++) {
          for (let c = this._win.l; c <= this._win.r; c++) this._clearCell(this.grid[r][c]);
          this.dirtyRows.add(r);
        }
        this.curCol = this._win.l; this.curRow = this._win.t;
        return;
      }
      if (b === 16) { this._clearGfx(); return; }
      if (b === 26) { this._win = { l: 0, b: this.rows - 1, r: this.cols - 1, t: 0 }; this.origX = 0; this.origY = 0; return; }
      if (b === 30) { this.curCol = this._win.l; this.curRow = this._win.t; return; }
      if (b >= 8 && b <= 13) { this._putChar(b); return; }
      if (b >= 32) { this._putChar(b); }
    }

    _execVduCommand(cmd, a) {
      const s16 = (lo, hi) => {
        const v = (lo & 0xff) | ((hi & 0xff) << 8);
        return v >= 0x8000 ? v - 0x10000 : v;
      };
      switch (cmd) {
        case 17: {
          const c = a[0] & 0xff;
          if (c < 128) this.textFg = c;
          else this.textBg = c - 128;
          break;
        }
        case 18: {
          this.gfxMode = a[0] & 7;
          const c = a[1] & 0xff;
          if (c < 128) this.gfxFg = c;
          else this.gfxBg = c - 128;
          break;
        }
        case 19: {
          const logical = a[0] & 15;
          const physical = a[1] & 7;
          if (logical < this.palette.length) {
            this.palette[logical] = physical;
            if (this.bgRect && logical === this.gfxBg) {
              this.bgRect.setAttribute('fill', BBC_PALETTE[physical]);
            }
            for (let r = 0; r < this.rows; r++) this.dirtyRows.add(r);
          }
          break;
        }
        case 22: this._initMode(a[0]); break;
        case 23:
          if (a[0] >= 32 && a[0] <= 255) this._udgs[a[0]] = a.slice(1, 9);
          break;
        case 25: this._plot(a[0], s16(a[1], a[2]), s16(a[3], a[4])); break;
        case 28:
          this._win = {
            l: Math.max(0, Math.min(this.cols - 1, a[0] | 0)),
            b: Math.max(0, Math.min(this.rows - 1, a[1] | 0)),
            r: Math.max(0, Math.min(this.cols - 1, a[2] | 0)),
            t: Math.max(0, Math.min(this.rows - 1, a[3] | 0)),
          };
          this.curCol = this._win.l;
          this.curRow = this._win.t;
          break;
        case 29: this.origX = s16(a[0], a[1]); this.origY = s16(a[2], a[3]); break;
        case 31:
          this.curCol = Math.max(this._win.l, Math.min(this._win.r, this._win.l + (a[0] | 0)));
          this.curRow = Math.max(this._win.t, Math.min(this._win.b, this._win.t + (a[1] | 0)));
          break;
        default: break;
      }
    }

    _appendGfxNode(el) {
      if (!this.gfxRoot) return;
      if (this.gfxNodeCount >= MAX_GFX_NODES && this.gfxRoot.firstChild) {
        this.gfxRoot.removeChild(this.gfxRoot.firstChild);
        this.gfxNodeCount--;
      }
      this.gfxRoot.appendChild(el);
      this.gfxNodeCount++;
    }

    _plot(k, x, y) {
      const code = k & 0xff;
      const isAbs = (code & 4) !== 0;
      const nx = isAbs ? x : (this.gx + x);
      const ny = isAbs ? y : (this.gy + y);
      const colourAction = code & 3;
      const group = code & 0xf8;

      const x0 = this._toSvgX(this.gx), y0 = this._toSvgY(this.gy);
      const x1 = this._toSvgX(nx), y1 = this._toSvgY(ny);
      const col = colourAction === 3 ? this._resolveColour(this.gfxBg) : this._resolveColour(this.gfxFg);
      const colIdx = colourAction === 3 ? this.gfxBg : this.gfxFg;

      if (colourAction !== 0 && this.doc && this.gfxRoot) {
        if (group === 0 || group === 8 || group === 16 || group === 24) {
          // Line draw (PLOT 1/5 etc.)
          const line = this.doc.createElementNS(SVG_NS, 'line');
          line.setAttribute('x1', x0.toFixed(1));
          line.setAttribute('y1', y0.toFixed(1));
          line.setAttribute('x2', x1.toFixed(1));
          line.setAttribute('y2', y1.toFixed(1));
          line.setAttribute('stroke', col);
          line.setAttribute('stroke-width', '2');
          line.setAttribute('stroke-linecap', 'square');
          this._appendGfxNode(line);
          this._gfxShapes.push({ t: 'pt', x: nx, y: ny, c: colIdx });
        } else if (group === 64) {
          // Point (PLOT 65/69)
          const rect = this.doc.createElementNS(SVG_NS, 'rect');
          rect.setAttribute('x', (x1 - 1).toFixed(1));
          rect.setAttribute('y', (y1 - 1).toFixed(1));
          rect.setAttribute('width', '2');
          rect.setAttribute('height', '2');
          rect.setAttribute('fill', col);
          this._appendGfxNode(rect);
          this._gfxShapes.push({ t: 'pt', x: nx, y: ny, c: colIdx });
        } else if (group === 80) {
          // Filled triangle (PLOT 81/85) using prevGx/prevGy, gx/gy, nx/ny
          const px = this._toSvgX(this.prevGx), py = this._toSvgY(this.prevGy);
          const poly = this.doc.createElementNS(SVG_NS, 'polygon');
          poly.setAttribute('points', `${px.toFixed(1)},${py.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`);
          poly.setAttribute('fill', col);
          this._appendGfxNode(poly);
          this._gfxShapes.push({ t: 'box', x0: Math.min(this.prevGx, this.gx, nx), x1: Math.max(this.prevGx, this.gx, nx), y0: Math.min(this.prevGy, this.gy, ny), y1: Math.max(this.prevGy, this.gy, ny), c: colIdx });
        } else if (group === 96) {
          // Filled rectangle (PLOT 97/101)
          const rx = Math.min(x0, x1), ry = Math.min(y0, y1);
          const rw = Math.max(1, Math.abs(x1 - x0)), rh = Math.max(1, Math.abs(y1 - y0));
          const rect = this.doc.createElementNS(SVG_NS, 'rect');
          rect.setAttribute('x', rx.toFixed(1));
          rect.setAttribute('y', ry.toFixed(1));
          rect.setAttribute('width', rw.toFixed(1));
          rect.setAttribute('height', rh.toFixed(1));
          rect.setAttribute('fill', col);
          this._appendGfxNode(rect);
          this._gfxShapes.push({ t: 'box', x0: Math.min(this.gx, nx), x1: Math.max(this.gx, nx), y0: Math.min(this.gy, ny), y1: Math.max(this.gy, ny), c: colIdx });
        } else if (group === 144 || group === 152) {
          // Circle outline (145/149) or filled circle (153/157), center (gx,gy), radius to (nx,ny)
          const rad = Math.hypot(x1 - x0, y1 - y0);
          const circ = this.doc.createElementNS(SVG_NS, 'circle');
          circ.setAttribute('cx', x0.toFixed(1));
          circ.setAttribute('cy', y0.toFixed(1));
          circ.setAttribute('r', Math.max(1, rad).toFixed(1));
          if (group === 152) {
            circ.setAttribute('fill', col);
          } else {
            circ.setAttribute('fill', 'none');
            circ.setAttribute('stroke', col);
            circ.setAttribute('stroke-width', '2');
          }
          this._appendGfxNode(circ);
        }
      }

      this.prevGx = this.gx;
      this.prevGy = this.gy;
      this.gx = nx;
      this.gy = ny;
    }

    _point(x, y) {
      for (let i = this._gfxShapes.length - 1; i >= 0; i--) {
        const s = this._gfxShapes[i];
        if (s.t === 'box' && x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return s.c;
        if (s.t === 'pt' && Math.abs(x - s.x) <= 4 && Math.abs(y - s.y) <= 4) return s.c;
      }
      return this.gfxBg;
    }

    _sound(channel, amp, pitch, dur) {
      this._soundLog.push({ channel, amp, pitch, dur });
      try {
        if (this.engine && this.engine.muted) return;
        const synth = this.engine && this.engine.audioSynth;
        const ctx = (synth && synth.ctx) || (typeof window !== 'undefined' && window.__astSharedAudioCtx) || null;
        if (!ctx || ctx.state === 'closed') return;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') ctx.resume().catch(() => {});

        const sec = Math.max(0.03, Math.min(3.0, Math.abs(dur || 1) * 0.05));
        const vol = amp < 0 ? Math.min(1, Math.abs(amp) / 15) : 0.7;
        if (vol <= 0) return;

        const ch = channel & 3;
        const freq = ch === 0
          ? 90 + ((pitch & 7) * 55)
          : Math.max(55, Math.min(4400, 440 * Math.pow(2, (pitch - 101) / 48)));

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = ch === 0 ? 'sawtooth' : 'square';
        const t0 = ctx.currentTime + 0.004;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(vol * 0.09, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + sec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        this._activeOscs.add(osc);
        osc.onended = () => this._activeOscs.delete(osc);
        osc.start(t0);
        osc.stop(t0 + sec + 0.01);
      } catch (_) {}
    }

    _stopAllAudio() {
      this._activeOscs.forEach((o) => { try { o.stop(); } catch (_) {} });
      this._activeOscs.clear();
    }

    _classicColorToBbc(c) {
      // Map CGA/QBasic 0..15 palette to nearest BBC 8-colour index
      const map = [0, 4, 2, 6, 1, 5, 3, 7, 0, 4, 2, 6, 1, 5, 3, 7];
      return map[(c | 0) & 15] ?? 7;
    }

    _classicToBbcXY(x, y) {
      // Map classic top-left 320x200 / 640x400 coords into BBC 1280x1024 bottom-left coords
      return [x * 2, Math.max(0, 1024 - y * 2.56)];
    }

    _decodeBinB64(b64) {
      if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
        return new Uint8Array(Buffer.from(b64, 'base64'));
      }
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    _findBinaryEntry(name) {
      const bins = this.program && this.program.bins;
      if (!bins || typeof bins !== 'object') return null;
      const clean = String(name || '').replace(/^["']|["']$/g, '').trim().replace(/^:\d+\./, '').replace(/^(?:\$\.|[A-Za-z]\.)/, '').toUpperCase();
      const keys = Object.keys(bins);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.replace(/^\$\./, '').toUpperCase() === clean) return { key: k, entry: bins[k] };
      }
      return null;
    }

    _openVirtualFile(name, mode) {
      const clean = String(name || '').replace(/^\$\./, '').trim();
      let bytes = null;
      const binHit = this._findBinaryEntry(clean);
      if (binHit) {
        bytes = Array.from(this._decodeBinB64(binHit.entry.b64));
      } else if (this.program && this.program.files) {
        const keys = Object.keys(this.program.files);
        for (let i = 0; i < keys.length; i++) {
          if (keys[i].replace(/^\$\./, '').toUpperCase() === clean.toUpperCase()) {
            const s = String(this.program.files[keys[i]]);
            bytes = Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
            break;
          }
        }
      }
      if (!bytes) {
        if (mode === 'r') return 0;
        bytes = [];
      }
      const h = this._nextHandle++;
      this._fileHandles.set(h, { name: clean, data: bytes, pos: 0, mode });
      return h;
    }

    _ensure6502Sync() {
      if (this.cpu6502) return this.cpu6502;
      const mod = global.__AST_BBC_6502__ || (typeof window !== 'undefined' ? window.__AST_BBC_6502__ : null);
      if (mod && typeof mod.BbcModelB6502 === 'function') {
        this.cpu6502 = new mod.BbcModelB6502(this);
        this._attachStoredByoRoms();
        return this.cpu6502;
      }
      return null;
    }

    _attachStoredByoRoms() {
      if (!this.cpu6502 || typeof localStorage === 'undefined') return;
      try {
        const raw = localStorage.getItem('lumina_bbc_byo_roms');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (parsed.os) this.cpu6502.loadRom('os', this._decodeBinB64(parsed.os));
          if (parsed.basic) this.cpu6502.loadRom('basic', this._decodeBinB64(parsed.basic));
          if (parsed.dfs) this.cpu6502.loadRom('dfs', this._decodeBinB64(parsed.dfs));
        }
      } catch (_) {}
    }

    attachByoRom(kind, bytes) {
      const cpu = this._ensure6502Sync();
      if (!cpu) return false;
      const ok = cpu.loadRom(kind, bytes);
      if (ok && this.stageSvg) {
        const lbl = this.stageSvg.querySelector && this.stageSvg.querySelector('#bbc-status-label');
        if (lbl) lbl.textContent = `MODEL B · BYO-ROM (${kind.toUpperCase()})`;
      }
      return ok;
    }

    _oscli(cmdStr) {
      const cmd = String(cmdStr || '').trim();
      if (!cmd) return;
      const m = /^(\/|[A-Za-z.]+)\s*(.*)$/.exec(cmd);
      if (!m) return;
      const verb = m[1].toUpperCase();
      const rest = m[2].trim();
      if (verb === 'FX' || verb === 'OPT') {
        if ((parseInt(rest, 10) || 0) === 21) this._keyQueue = [];
        return;
      }
      if (verb === 'CAT' || verb === '.') {
        const names = [
          ...Object.keys((this.program && this.program.files) || {}),
          ...Object.keys((this.program && this.program.bins) || {})
        ];
        const line = names.join('  ') + '\n';
        for (let i = 0; i < line.length; i++) this._putChar(line.charCodeAt(i));
        return;
      }
      if (verb === 'LOAD' && rest) {
        const parts = rest.split(/\s+/);
        const hit = this._findBinaryEntry(parts[0]);
        if (hit) {
          const data = this._decodeBinB64(hit.entry.b64);
          const addr = parts[1] ? parseInt(parts[1].replace(/^&/, '0x'), 16) : hit.entry.loadAddr;
          this.ram.set(data.subarray(0, Math.min(data.length, 0x8000 - (addr & 0x7fff))), addr & 0x7fff);
        }
        return;
      }
      if (verb === 'RUN' || verb === '/') {
        const hit = this._findBinaryEntry(rest);
        if (hit) this._runBinaryEntry(hit.entry);
      }
    }

    _runBinaryEntry(entry) {
      const data = this._decodeBinB64(entry.b64);
      const load = entry.loadAddr & 0x7fff;
      const exec = entry.execAddr & 0xffff;
      this.ram.set(data.subarray(0, Math.min(data.length, 0x8000 - load)), load);
      const cpu = this._ensure6502Sync();
      if (cpu) {
        this._cpuMode = true;
        cpu.startAt(exec);
        cpu.stepBudget(80000);
        if (cpu.halted) this._cpuMode = false;
        else cpu._execReplaced = true;
      }
    }

    _buildHostBridge() {
      const rt = this;
      return {
        mode: (m) => rt._initMode(m),
        cls: () => rt._resetGrid(),
        clg: () => rt._clearGfx(),
        colour: (c) => { if (c < 128) rt.textFg = c; else rt.textBg = c - 128; },
        classicColor: (fg, bg) => {
          if (fg !== undefined && fg !== null) rt.textFg = rt._classicColorToBbc(fg);
          if (bg !== undefined && bg !== null) rt.textBg = rt._classicColorToBbc(bg);
        },
        classicLine: (x1, y1, x2, y2, col, style) => {
          if (col !== null && col !== undefined) rt.gfxFg = rt._classicColorToBbc(col);
          const [bx1, by1] = rt._classicToBbcXY(x1, y1);
          const [bx2, by2] = rt._classicToBbcXY(x2, y2);
          if (style === 'BF') {
            rt._plot(4, bx1, by1); rt._plot(101, bx2, by2);
          } else if (style === 'B') {
            rt._plot(4, bx1, by1); rt._plot(5, bx2, by1); rt._plot(5, bx2, by2); rt._plot(5, bx1, by2); rt._plot(5, bx1, by1);
          } else {
            rt._plot(4, bx1, by1); rt._plot(5, bx2, by2);
          }
        },
        classicCircle: (x, y, r, col) => {
          if (col !== null && col !== undefined) rt.gfxFg = rt._classicColorToBbc(col);
          const [bx, by] = rt._classicToBbcXY(x, y);
          rt._plot(4, bx, by); rt._plot(149, bx + r * 2, by);
        },
        classicPset: (x, y, col) => {
          if (col !== null && col !== undefined) rt.gfxFg = rt._classicColorToBbc(col);
          const [bx, by] = rt._classicToBbcXY(x, y);
          rt._plot(69, bx, by);
        },
        gcol: (m, c) => { rt.gfxMode = m & 7; if (c < 128) rt.gfxFg = c; else rt.gfxBg = c - 128; },
        plot: (k, x, y) => rt._plot(k, x, y),
        vdu: (b) => rt._vdu(b),
        point: (x, y) => rt._point(x, y),
        sound: (ch, amp, pitch, dur) => rt._sound(ch, amp, pitch, dur),
        envelope: (args) => { if (args && args.length) rt._envelopes[args[0] | 0] = args; },
        allocRam: (sz) => {
          const base = rt._ramAllocPtr;
          if (base + sz < 0x7c00) rt._ramAllocPtr += sz;
          return base;
        },
        readByte: (a) => rt.ram[a & 0xffff],
        writeByte: (a, v) => { rt.ram[a & 0xffff] = v & 0xff; },
        readWord: (a) => {
          const i = a & 0xffff;
          return (rt.ram[i] | (rt.ram[(i + 1) & 0xffff] << 8) | (rt.ram[(i + 2) & 0xffff] << 16) | (rt.ram[(i + 3) & 0xffff] << 24)) | 0;
        },
        writeWord: (a, v) => {
          const i = a & 0xffff;
          rt.ram[i] = v & 0xff; rt.ram[(i + 1) & 0xffff] = (v >> 8) & 0xff;
          rt.ram[(i + 2) & 0xffff] = (v >> 16) & 0xff; rt.ram[(i + 3) & 0xffff] = (v >> 24) & 0xff;
        },
        readStr: (a) => {
          let s = '', p = a & 0xffff;
          for (let n = 0; n < 255; n++) {
            const b = rt.ram[(p + n) & 0xffff];
            if (b === 13 || b === 0) break;
            s += String.fromCharCode(b);
          }
          return s;
        },
        writeStr: (a, s) => {
          const p = a & 0xffff;
          const str = String(s || '').slice(0, 254);
          for (let n = 0; n < str.length; n++) rt.ram[(p + n) & 0xffff] = str.charCodeAt(n) & 0xff;
          rt.ram[(p + str.length) & 0xffff] = 13;
        },
        openFile: (n, m) => rt._openVirtualFile(n, m),
        bget: (h) => { const f = rt._fileHandles.get(h); return f && f.pos < f.data.length ? f.data[f.pos++] : 0; },
        bput: (h, b) => { const f = rt._fileHandles.get(h); if (f) { f.data[f.pos++] = b & 0xff; } },
        eof: (h) => { const f = rt._fileHandles.get(h); return !f || f.pos >= f.data.length; },
        ext: (h) => { const f = rt._fileHandles.get(h); return f ? f.data.length : 0; },
        closeFile: (h) => { if (h === 0) rt._fileHandles.clear(); else rt._fileHandles.delete(h); },
        oscli: (c) => rt._oscli(c),
        call6502: (addr, a, x, y) => {
          const cpu = rt._ensure6502Sync();
          return cpu ? cpu.callSubroutine(addr, a, x, y, 25000) : 0;
        },
        printText: (text) => {
          const s = String(text ?? '');
          for (let i = 0; i < s.length; i++) rt._putChar(s.charCodeAt(i));
        },
        tabX: (x) => {
          const target = Math.max(0, Math.min(rt.cols - 1, x | 0));
          if (target < rt.curCol) rt._putChar(10);
          while (rt.curCol < target) rt._putChar(32);
        },
        tabXY: (x, y) => {
          rt.curCol = Math.max(0, Math.min(rt.cols - 1, x | 0));
          rt.curRow = Math.max(0, Math.min(rt.rows - 1, y | 0));
        },
        getPos: () => rt.curCol,
        getVpos: () => rt.curRow,
        getCount: () => rt.printCount,
        inkey: (n) => {
          if (n < 0) return rt._pressedInkeys.has(n) ? -1 : 0;
          return rt._keyQueue.length ? rt._keyQueue.shift() : -1;
        },
        readKeyChar: () => (rt._keyQueue.length ? rt._keyQueue.shift() : 0),
        pollKeyChar: () => (rt._keyQueue.length ? rt._keyQueue.shift() : -1),
        beginInput: () => { rt._inputActive = true; rt._inputBuffer = ''; },
        pollInputLine: () => (rt._completedInputLines.length ? rt._completedInputLines.shift() : null),
        chain: (targetName) => rt._chainProgram(targetName)
      };
    }

    _chainProgram(targetName) {
      const files = this.program && this.program.files;
      if (!files || typeof files !== 'object') return false;
      const clean = String(targetName || '').replace(/^\$\./, '').trim().toUpperCase();
      let foundKey = null;
      const keys = Object.keys(files);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const norm = k.replace(/^\$\./, '').toUpperCase();
        if (norm === clean || norm.replace(/\.BAS$/i, '') === clean) { foundKey = k; break; }
      }
      if (!foundKey || !this.basicVm) return false;
      this.basicVm.load(files[foundKey]);
      return true;
    }

    flushSvg() {
      if (!this.doc || !this.textRoot || this.dirtyRows.size === 0) return;
      const cellW = 640 / this.cols;
      const cellH = 512 / this.rows;
      const fontSize = Math.min(cellH * 0.84, cellW * 1.52);
      const isTeletext = this.modeNum === 7;

      this.dirtyRows.forEach((r) => {
        const g = this.rowGroups[r];
        const row = this.grid[r];
        if (!g || !row) return;
        while (g.firstChild) g.removeChild(g.firstChild);

        let curFg = this._resolveColour(row[0].fg);
        let curBg = this._resolveColour(row[0].bg);
        let doubleH = false;
        let runText = '';
        let runStartCol = 0;
        let runFg = curFg;
        let runBg = curBg;

        const flushRun = (endCol) => {
          if (!runText.length) return;
          const x = runStartCol * cellW;
          const y = r * cellH;
          if (runBg !== '#000000' && runBg !== this._resolveColour(this.gfxBg)) {
            const bgR = this.doc.createElementNS(SVG_NS, 'rect');
            bgR.setAttribute('x', x.toFixed(1));
            bgR.setAttribute('y', y.toFixed(1));
            bgR.setAttribute('width', ((endCol - runStartCol) * cellW).toFixed(1));
            bgR.setAttribute('height', cellH.toFixed(1));
            bgR.setAttribute('fill', runBg);
            g.appendChild(bgR);
          }
          if (runText.trim().length > 0) {
            const txt = this.doc.createElementNS(SVG_NS, 'text');
            txt.setAttribute('x', x.toFixed(1));
            txt.setAttribute('y', (y + cellH * 0.82).toFixed(1));
            txt.setAttribute('fill', runFg);
            txt.setAttribute('font-size', (doubleH ? fontSize * 1.45 : fontSize).toFixed(1));
            txt.setAttribute('xml:space', 'preserve');
            txt.textContent = runText;
            g.appendChild(txt);
          }
          runText = '';
        };

        for (let c = 0; c < this.cols; c++) {
          const cell = row[c];
          if (isTeletext && cell.raw >= 128 && cell.raw <= 159) {
            flushRun(c);
            const code = cell.raw;
            if (code >= 129 && code <= 135) curFg = BBC_PALETTE[code - 128];
            else if (code >= 145 && code <= 151) curFg = BBC_PALETTE[code - 144];
            else if (code === 141) doubleH = true;
            else if (code === 140) doubleH = false;
            else if (code === 156) curBg = '#000000';
            else if (code === 157) curBg = curFg;
            runStartCol = c + 1;
            runFg = curFg;
            runBg = curBg;
            continue;
          }
          const cellFg = isTeletext ? curFg : this._resolveColour(cell.fg);
          const cellBg = isTeletext ? curBg : this._resolveColour(cell.bg);
          if (!isTeletext && this._udgs[cell.raw]) {
            flushRun(c);
            const ux = c * cellW, uy = r * cellH;
            if (cellBg !== '#000000' && cellBg !== this._resolveColour(this.gfxBg)) {
              const bgR = this.doc.createElementNS(SVG_NS, 'rect');
              bgR.setAttribute('x', ux.toFixed(1)); bgR.setAttribute('y', uy.toFixed(1));
              bgR.setAttribute('width', cellW.toFixed(1)); bgR.setAttribute('height', cellH.toFixed(1));
              bgR.setAttribute('fill', cellBg);
              g.appendChild(bgR);
            }
            g.appendChild(this._buildUdgPath(this._udgs[cell.raw], ux, uy, cellW, cellH, cellFg));
            runStartCol = c + 1;
            continue;
          }
          if (runText.length === 0) {
            runStartCol = c;
            runFg = cellFg;
            runBg = cellBg;
          } else if (cellFg !== runFg || cellBg !== runBg) {
            flushRun(c);
            runStartCol = c;
            runFg = cellFg;
            runBg = cellBg;
          }
          runText += cell.ch;
        }
        flushRun(this.cols);
      });
      this.dirtyRows.clear();
    }

    _wakeEnginePlayback() {
      if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
        try { this.engine.play(); } catch (_) {}
      }
    }

    _mapKeyToInkey(code, key) {
      const cRaw = String(code || '').toLowerCase();
      const cNorm = cRaw.replace(/^(?:key|digit)/, '');
      const c = CODE_TO_BBC_INKEY[cRaw] ?? CODE_TO_BBC_INKEY[cNorm];
      if (c !== undefined) return c;
      const k = CODE_TO_BBC_INKEY[String(key || '').toLowerCase()];
      return k !== undefined ? k : 0;
    }

    _handleMediaInput(packet) {
      if (!packet) return false;
      const ch = packet.channel;
      if (ch === 'key-down' || ch === 'key-up') {
        const inkey = this._mapKeyToInkey(packet.code, packet.key);
        const keyStr = String(packet.key || '');
        if (ch === 'key-down') {
          if (inkey < 0) this._pressedInkeys.add(inkey);
          this._wakeEnginePlayback();
          // Live INPUT line editor & ASCII key queue
          if (this._inputActive) {
            if (keyStr === 'Enter' || packet.code === 'Enter') {
              this._putChar(10);
              this._completedInputLines.push(this._inputBuffer);
              this._inputBuffer = '';
              this._inputActive = false;
            } else if (keyStr === 'Backspace' || packet.code === 'Backspace') {
              if (this._inputBuffer.length > 0) {
                this._inputBuffer = this._inputBuffer.slice(0, -1);
                this._putChar(127);
              }
            } else if (keyStr.length === 1) {
              this._inputBuffer += keyStr;
              this._putChar(keyStr.charCodeAt(0));
            }
          } else {
            const special = { Enter: 13, Escape: 27, Backspace: 127, Space: 32, ' ': 32, ArrowLeft: 136, ArrowRight: 137, ArrowDown: 138, ArrowUp: 139 };
            const ascii = special[keyStr] ?? special[packet.code] ?? (keyStr.length === 1 ? keyStr.charCodeAt(0) : -1);
            if (ascii >= 0 && this._keyQueue.length < 32) this._keyQueue.push(ascii);
          }
          this.flushSvg();
          return { consumed: true, exclusive: true };
        }
        if (inkey < 0) this._pressedInkeys.delete(inkey);
        return { consumed: true, exclusive: true };
      }
      if (ch === 'release-all') {
        this.releaseAllInputs();
        return true;
      }
      return false;
    }

    handleForwardedKeyEvent(kind, payload) {
      return this._handleMediaInput({
        channel: kind === 'keyup' ? 'key-up' : 'key-down',
        code: payload && payload.code ? payload.code : '',
        key: payload && payload.key ? payload.key : ''
      });
    }

    releaseAllInputs() {
      this._pressedInkeys.clear();
    }

    _bindOnStageButtons() {
      if (!this.stageSvg || typeof this.stageSvg.querySelectorAll !== 'function') return;
      const keyBtns = this.stageSvg.querySelectorAll('[data-bbc-key]');
      for (let i = 0; i < keyBtns.length; i++) {
        const el = keyBtns[i];
        const code = el.getAttribute('data-bbc-key') || '';
        const key = code === 'Space' ? ' ' : code;
        const onDown = (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (ev && ev.stopPropagation) ev.stopPropagation();
          el.setAttribute('opacity', '0.68');
          this._handleMediaInput({ channel: 'key-down', code, key });
          if (this.stageSvg && typeof this.stageSvg.focus === 'function') {
            try { this.stageSvg.focus({ preventScroll: true }); } catch (_) {}
          }
        };
        const onUp = () => {
          el.setAttribute('opacity', '1');
          this._handleMediaInput({ channel: 'key-up', code, key });
        };
        if (typeof el.addEventListener === 'function') {
          el.addEventListener('pointerdown', onDown);
          el.addEventListener('pointerup', onUp);
          el.addEventListener('pointerleave', onUp);
          el.addEventListener('pointercancel', onUp);
          this._pointerCleanups.push(() => {
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointerleave', onUp);
            el.removeEventListener('pointercancel', onUp);
          });
        }
      }
      const actBtns = this.stageSvg.querySelectorAll('[data-bbc-act]');
      for (let i = 0; i < actBtns.length; i++) {
        const el = actBtns[i];
        const act = el.getAttribute('data-bbc-act');
        const onClick = (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (act === 'run') this.reset();
          else if (act === 'break' && this.basicVm) {
            this.basicVm.running = false;
            this.basicVm.halted = true;
            this._stopAllAudio();
            this._putChar(10);
            const msg = 'Escape';
            for (let k = 0; k < msg.length; k++) this._putChar(msg.charCodeAt(k));
            this._putChar(10);
            this.flushSvg();
          }
        };
        if (typeof el.addEventListener === 'function') {
          el.addEventListener('pointerdown', onClick);
          this._pointerCleanups.push(() => el.removeEventListener('pointerdown', onClick));
        }
      }
    }

    mount(container, stageSvg) {
      if (container) this.container = container;
      if (stageSvg) this.stageSvg = stageSvg;

      const doc = this.doc || (typeof document !== 'undefined' ? document : null);
      if (!doc) throw new Error('[AST BBC] Document unavailable for pure-SVG mount.');

      const qs = (sel) => (this.stageSvg && typeof this.stageSvg.querySelector === 'function' ? this.stageSvg.querySelector(sel) : null);
      this.bgRect = qs('#bbc-bg-rect');
      this.gfxRoot = qs('#bbc-gfx-root');
      this.textRoot = qs('#bbc-text-root');

      if (!this.gfxRoot) {
        this.gfxRoot = doc.createElementNS(SVG_NS, 'g');
        this.gfxRoot.setAttribute('id', 'bbc-gfx-root');
        if (this.container && typeof this.container.appendChild === 'function') this.container.appendChild(this.gfxRoot);
      }
      if (!this.textRoot) {
        this.textRoot = doc.createElementNS(SVG_NS, 'g');
        this.textRoot.setAttribute('id', 'bbc-text-root');
        if (this.container && typeof this.container.appendChild === 'function') this.container.appendChild(this.textRoot);
      }

      // Register cleanly as a decoupled media input sink on site-gestures.js (0 duplicate window listeners)
      const gestures = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' ? window.__astGestures : null);
      if (gestures && typeof gestures.registerMediaInputSink === 'function') {
        gestures.registerMediaInputSink(this._sinkId, {
          exclusiveKeyboard: true,
          exclusivePointer: false,
          onInput: (pkt) => this._handleMediaInput(pkt)
        });
      }
      this._bindOnStageButtons();

      this._bootBasic();
      this._mounted = true;
      this.flushSvg();
    }

    _bootBasic() {
      const mod = global.__AST_BBC_BASIC__ || (typeof window !== 'undefined' ? window.__AST_BBC_BASIC__ : null);
      if (!mod || typeof mod.BbcBasicVM !== 'function') {
        throw new Error('[AST BBC] Missing ast-bbc-basic.js peer module.');
      }
      this._stopAllAudio();
      this._pressedInkeys.clear();
      this._keyQueue = [];
      this._inputActive = false;
      this._inputBuffer = '';
      this._completedInputLines = [];
      this._tickCount = 0;
      this._ramAllocPtr = 0x2000;
      this.ram.fill(0);
      this._fileHandles.clear();
      this._udgs = Object.create(null);
      this._cpuMode = false;
      this._initMode(7);

      const startVm = () => {
        if (this.program && this.program.entryBinary && this.program.bins && this.program.bins[this.program.entryBinary]) {
          this._runBinaryEntry(this.program.bins[this.program.entryBinary]);
          this.flushSvg();
          return;
        }
        this.basicVm = new mod.BbcBasicVM(this._buildHostBridge(), { maxStepsPerTick: 3500 });
        this._lastError = null;
        try {
          this.basicVm.load(this.program.basic || '');
          this.basicVm.runStepBudget(3500);
        } catch (err) {
          this._lastError = err && err.message ? err.message : String(err);
          const msg = 'BASIC ERROR: ' + this._lastError;
          for (let i = 0; i < msg.length; i++) this._putChar(msg.charCodeAt(i));
        }
      };

      const needs6502 = Boolean(this.program && (this.program.needs6502 || this.program.entryBinary));
      const lazy = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (needs6502 && !this._ensure6502Sync() && lazy && typeof lazy.ensureBbc6502 === 'function') {
        lazy.ensureBbc6502().then(() => {
          if (this._mounted) {
            this._ensure6502Sync();
            startVm();
            this.flushSvg();
          }
        }).catch(() => startVm());
        return;
      }
      startVm();
    }

    step() {
      if (!this._mounted) return;
      this._tickCount++;
      if (this._cpuMode && this.cpu6502 && !this.cpu6502.halted) {
        this.cpu6502.stepBudget(32000);
        if (this.cpu6502.screenDirty && typeof this.cpu6502.flushScreenRamToSvg === 'function') {
          this.cpu6502.flushScreenRamToSvg();
        }
      } else if (this.basicVm && this.basicVm.running && !this.basicVm.halted) {
        try {
          this.basicVm.runStepBudget(3500);
        } catch (err) {
          this._lastError = err && err.message ? err.message : String(err);
          this.basicVm.running = false;
          this.basicVm.halted = true;
        }
      }
      if (this.engine && this.engine.vars) {
        this.engine.vars.bbc_ticks = this._tickCount;
        this.engine.vars.bbc_line = this.basicVm ? this.basicVm.getCurrentLineNumber() : (this.cpu6502 ? this.cpu6502.PC : 0);
      }
      this.flushSvg();
    }

    reset() {
      if (this._mounted) {
        this._bootBasic();
        this.flushSvg();
      }
    }

    getTelemetrySummary() {
      const lines = [];
      for (let r = 0; r < this.rows && lines.length < 14; r++) {
        const row = this.grid[r];
        if (!row) continue;
        let s = '';
        for (let c = 0; c < this.cols; c++) s += (row[c] && row[c].ch) || ' ';
        const t = s.trimEnd();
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
        screenText: lines.join('\n').slice(0, 640),
      };
    }

    destroy() {
      this._mounted = false;
      this._stopAllAudio();
      const gestures = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' ? window.__astGestures : null);
      if (gestures && typeof gestures.unregisterMediaInputSink === 'function') {
        gestures.unregisterMediaInputSink(this._sinkId);
      }
      for (let i = 0; i < this._pointerCleanups.length; i++) {
        try { this._pointerCleanups[i](); } catch (_) {}
      }
      this._pointerCleanups = [];
      if (this.gfxRoot) while (this.gfxRoot.firstChild) this.gfxRoot.removeChild(this.gfxRoot.firstChild);
      if (this.textRoot) while (this.textRoot.firstChild) this.textRoot.removeChild(this.textRoot.firstChild);
      this.basicVm = null;
    }
  }

  ASTBbcRuntime.BBC_PALETTE = BBC_PALETTE;
  ASTBbcRuntime.CODE_TO_BBC_INKEY = CODE_TO_BBC_INKEY;

  global.ASTBbcRuntime = ASTBbcRuntime;
  if (typeof window !== 'undefined') window.ASTBbcRuntime = ASTBbcRuntime;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTBbcRuntime, BBC_PALETTE, CODE_TO_BBC_INKEY };
})(typeof window !== 'undefined' ? window : globalThis);
