/**
 * static/player/ast-pico8-vm.js — Lumina Pure-SVG 128x128 PICO-8 Runtime VM
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:pico8-vm) mount (0 KB initial boot; 0 <canvas>; <= 16 RLE SVG <path>s).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Official PICO-8 16-color palette
  const PICO8_PALETTE = Object.freeze([
    '#000000', '#1d2b53', '#7e2553', '#008751',
    '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
    '#ff004d', '#ffa300', '#ffec27', '#00e436',
    '#29adff', '#83769c', '#ff77a8', '#ffccaa'
  ]);

  // Compact 3x5 uppercase/digit/symbol bitmap font (each char = 5 rows of 3-bit masks -> 15 bits)
  const FONT_3X5 = Object.freeze({
    ' ': 0x0000, '!': 0x2490 + 0x0002, '"': 0x5a00, '#': 0x5fbe, '$': 0x2f4f, '%': 0x5295,
    '&': 0x2556, "'": 0x2400, '(': 0x1491, ')': 0x4494, '*': 0x0550, '+': 0x04e4,
    ',': 0x0009, '-': 0x00e0, '.': 0x0002, '/': 0x1294,
    '0': 0x7b6f, '1': 0x2627, '2': 0x73e7, '3': 0x73cf, '4': 0x5be9,
    '5': 0x79cf, '6': 0x79ef, '7': 0x7292, '8': 0x7bef, '9': 0x7bcf,
    ':': 0x0410, ';': 0x0412, '<': 0x1489, '=': 0x0e0e, '>': 0x448c, '?': 0x72c2,
    '@': 0x7b87,
    'A': 0x2bef, 'B': 0x6bee, 'C': 0x7927, 'D': 0x6b6e, 'E': 0x79e7, 'F': 0x79e4,
    'G': 0x796f, 'H': 0x5bed, 'I': 0x7497, 'J': 0x126e, 'K': 0x5bad, 'L': 0x4927,
    'M': 0x5fed, 'N': 0x7b6d, 'O': 0x7b6f, 'P': 0x7be4, 'Q': 0x7b79, 'R': 0x7bed,
    'S': 0x79cf, 'T': 0x7492, 'U': 0x5b6f, 'V': 0x5b6a, 'W': 0x5b7f, 'X': 0x5aad,
    'Y': 0x5aa4, 'Z': 0x72a7,
    '[': 0x6926, '\\': 0x4491, ']': 0x3243, '^': 0x2a00, '_': 0x0007
  });

  const FONT_P8_GLYPHS = Object.freeze({
    0x83: 0x0427dc4, 0x87: 0x0affdc4, 0x89: 0x0effffe, 0x8b: 0x0467d84,
    0x8c: 0x1151151, 0x8e: 0x0e8c62e, 0x91: 0x0437cc4, 0x92: 0x04fb951,
    0x94: 0x0477c84, 0x97: 0x1151151
  });
  const KEY_TO_BTN = Object.freeze({
    arrowleft: 0, keya: 0, a: 0, arrowright: 1, keyd: 1, d: 1,
    arrowup: 2, keyw: 2, w: 2, arrowdown: 3, keys: 3, s: 3,
    keyz: 4, keyc: 4, keyn: 4, enter: 4, space: 4, z: 4, c: 4, n: 4, ' ': 4,
    keyx: 5, keyv: 5, keym: 5, shiftleft: 5, shiftright: 5, x: 5, v: 5, m: 5, shift: 5
  });

  function decodeBase64ToBytes(b64, targetLen) {
    const out = new Uint8Array(targetLen);
    if (!b64 || typeof b64 !== 'string') return out;
    let raw;
    if (typeof atob === 'function') {
      const bin = atob(b64);
      raw = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
    } else if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(b64, 'base64');
      raw = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } else {
      return out;
    }
    out.set(raw.subarray(0, Math.min(raw.length, targetLen)));
    return out;
  }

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

  class ASTPico8Runtime {
    constructor(programOrB64, options = {}) {
      this.program = decodeBase64Json(programOrB64);
      this.engine = options.engine || null;
      this.doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this.stageSvg = options.stageSvg || null;
      this.container = options.container || null;

      this._mounted = false;
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._accumSec = 0;
      this._targetFps = 30;
      this._sinkId = 'pico8-vm';
      this._pointerCleanups = [];

      // Framebuffer (128x128 4-bit color indices 0..15) + RAM banks
      this.fb = new Uint8Array(128 * 128);
      this.gfx = new Uint8Array(0x2000);
      this.map = new Uint8Array(0x2000);
      this.gff = new Uint8Array(0x100);
      this.sfx = new Uint8Array(0x1100);
      this.music = new Uint8Array(0x100);
      this.userRam = new Uint8Array(0x1b00); // 0x4300..0x5DFF general RAM
      this.cartData = new Float64Array(64);
      this._cartDataKey = null;

      // Draw state
      this.drawPal = new Uint8Array(16);
      this.screenPal = new Uint8Array(16);
      this.transp = new Uint8Array(16);
      this.penColor = 7;
      this.fillPattern = 0;
      this.fillPatternTrans = false;
      this.cursorX = 0;
      this.cursorY = 0;
      this.camX = 0;
      this.camY = 0;
      this.clipX0 = 0;
      this.clipY0 = 0;
      this.clipX1 = 128;
      this.clipY1 = 128;
      this.bgColor = 0;

      // Button state (6 PICO-8 buttons: 0=L, 1=R, 2=U, 3=D, 4=O, 5=X)
      this.btnMask = 0;
      this._keyBtnMask = 0;
      this._ptrBtnMask = 0;
      this._btnLatchMask = 0;
      this._activeBtnMask = 0;
      this.btnPrevMask = 0;
      this.btnHoldFrames = new Int32Array(6);
      this._padEls = [];

      // SVG DOM nodes (1 bg rect + 16 reusable color paths)
      this.rootGroup = null;
      this.bgRect = null;
      this.colorPaths = [];
      this.luaVm = null;
      this._hasUpdate60 = false;
      this._hasUpdate = false;
      this._hasDraw = false;
      this._lastError = null;
      this._sfxLog = [];
      this._musicLog = [];
      this._musicPat = -1;
      this._musicLoopStart = 0;
      this._musicTicksLeft = 0;
      this._musicChannelMask = 0;
      this._activeOscs = new Set();
      this._pendingRunRestart = false;

      this._resetStateBanks();
    }

    _resetStateBanks() {
      this._stopAllAudio();
      this.fb.fill(0);
      this.gfx.set(decodeBase64ToBytes(this.program.gfx, 0x2000));
      this.map.set(decodeBase64ToBytes(this.program.map, 0x2000));
      this.gff.set(decodeBase64ToBytes(this.program.gff, 0x100));
      this.sfx.set(decodeBase64ToBytes(this.program.sfx, 0x1100));
      this.music.set(decodeBase64ToBytes(this.program.music, 0x100));
      this.userRam.fill(0);

      for (let i = 0; i < 16; i++) {
        this.drawPal[i] = i;
        this.screenPal[i] = i;
        this.transp[i] = i === 0 ? 1 : 0;
      }
      this.penColor = 7;
      this.fillPattern = 0;
      this.fillPatternTrans = false;
      this.cursorX = 0;
      this.cursorY = 0;
      this.camX = 0;
      this.camY = 0;
      this.clipX0 = 0;
      this.clipY0 = 0;
      this.clipX1 = 128;
      this.clipY1 = 128;
      this.bgColor = 0;
      this.btnMask = 0;
      this._keyBtnMask = 0;
      this._ptrBtnMask = 0;
      this._btnLatchMask = 0;
      this._activeBtnMask = 0;
      this.btnPrevMask = 0;
      this.btnHoldFrames.fill(0);
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._accumSec = 0;
      this._pendingRunRestart = false;
    }

    _buildApiGlobals() {
      const rt = this;
      const g = Object.create(null);

      const flr = (v) => Math.floor(Number(v) || 0);
      const useCol = (c) => {
        if (c !== undefined && c !== null) rt.penColor = (Number(c) | 0) & 15;
        return rt.drawPal[rt.penColor];
      };

      // Graphics primitives
      g.cls = (c = 0) => {
        const col = (Number(c) | 0) & 15;
        rt.bgColor = col;
        rt.fb.fill(col);
        rt.cursorX = 0;
        rt.cursorY = 0;
      };
      g.color = (c = 6) => {
        const prev = rt.penColor;
        rt.penColor = (Number(c) | 0) & 15;
        return prev;
      };
      g.cursor = (x = 0, y = 0, c) => {
        rt.cursorX = flr(x);
        rt.cursorY = flr(y);
        if (c !== undefined && c !== null) rt.penColor = (Number(c) | 0) & 15;
      };
      g.camera = (x = 0, y = 0) => {
        rt.camX = flr(x);
        rt.camY = flr(y);
      };
      g.clip = (x, y, w, h) => {
        if (x === undefined || x === null) {
          rt.clipX0 = 0; rt.clipY0 = 0; rt.clipX1 = 128; rt.clipY1 = 128;
          return;
        }
        const cx = flr(x), cy = flr(y), cw = flr(w), ch = flr(h);
        rt.clipX0 = Math.max(0, Math.min(128, cx));
        rt.clipY0 = Math.max(0, Math.min(128, cy));
        rt.clipX1 = Math.max(rt.clipX0, Math.min(128, cx + cw));
        rt.clipY1 = Math.max(rt.clipY0, Math.min(128, cy + ch));
      };
      g.pal = (c0, c1, p = 0) => {
        if (c0 === undefined || c0 === null) {
          for (let i = 0; i < 16; i++) { rt.drawPal[i] = i; rt.screenPal[i] = i; }
          return;
        }
        if (typeof c0 === 'object') {
          const target = Number(c1) === 1 ? rt.screenPal : rt.drawPal;
          for (const k of Object.keys(c0)) {
            const idx = Number(k);
            if (Number.isFinite(idx)) target[(idx | 0) & 15] = (Number(c0[k]) | 0) & 15;
          }
          return;
        }
        const a = (Number(c0) | 0) & 15, b = (Number(c1) | 0) & 15;
        if (Number(p) === 1) rt.screenPal[a] = b;
        else rt.drawPal[a] = b;
      };
      g.fillp = (p = 0) => {
        const raw = Math.floor((Number(p) || 0) * 65536) | 0;
        rt.fillPattern = (raw >>> 16) & 0xffff;
        rt.fillPatternTrans = Boolean((raw & 0x8000) !== 0);
      };
      g.palt = (c, t) => {
        if (c === undefined || c === null) {
          for (let i = 0; i < 16; i++) rt.transp[i] = i === 0 ? 1 : 0;
          return;
        }
        if (t === undefined || t === null) {
          const bits = Number(c) | 0;
          for (let i = 0; i < 16; i++) rt.transp[i] = (bits >> (15 - i)) & 1;
          return;
        }
        rt.transp[(Number(c) | 0) & 15] = t ? 1 : 0;
      };

      g.pset = (x, y, c) => rt._plot(flr(x) - rt.camX, flr(y) - rt.camY, useCol(c));
      g.pget = (x, y) => {
        const sx = flr(x) - rt.camX, sy = flr(y) - rt.camY;
        return (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) ? 0 : rt.fb[(sy << 7) | sx];
      };
      g.line = (x0, y0, x1, y1, c) => {
        const mapped = useCol(c);
        let ax = flr(x0) - rt.camX, ay = flr(y0) - rt.camY;
        const bx = flr(x1) - rt.camX, by = flr(y1) - rt.camY;
        if (ay === by) {
          rt._hline(ax <= bx ? ax : bx, ax <= bx ? bx : ax, ay, mapped);
          return;
        }
        const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay);
        const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
        let err = dx + dy, guard = 512;
        while (guard-- > 0) {
          rt._plot(ax, ay, mapped);
          if (ax === bx && ay === by) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; ax += sx; }
          if (e2 <= dx) { err += dx; ay += sy; }
        }
      };
      g.rect = (x0, y0, x1, y1, c) => {
        const mapped = useCol(c);
        let ax = flr(x0) - rt.camX, ay = flr(y0) - rt.camY;
        let bx = flr(x1) - rt.camX, by = flr(y1) - rt.camY;
        if (ax > bx) { const t = ax; ax = bx; bx = t; }
        if (ay > by) { const t = ay; ay = by; by = t; }
        rt._hline(ax, bx, ay, mapped);
        rt._hline(ax, bx, by, mapped);
        for (let y = ay + 1; y < by; y++) { rt._plot(ax, y, mapped); rt._plot(bx, y, mapped); }
      };
      g.rectfill = (x0, y0, x1, y1, c) => {
        const mapped = useCol(c);
        let ax = flr(x0) - rt.camX, ay = flr(y0) - rt.camY;
        let bx = flr(x1) - rt.camX, by = flr(y1) - rt.camY;
        if (ax > bx) { const t = ax; ax = bx; bx = t; }
        if (ay > by) { const t = ay; ay = by; by = t; }
        const yEnd = Math.min(rt.clipY1 - 1, by);
        for (let y = Math.max(rt.clipY0, ay); y <= yEnd; y++) rt._hline(ax, bx, y, mapped);
      };
      g.circ = (cx, cy, r = 4, c) => {
        const mapped = useCol(c);
        const x0 = flr(cx) - rt.camX, y0 = flr(cy) - rt.camY, rad = flr(r);
        if (rad < 0) return;
        let x = rad, y = 0, err = 1 - x;
        while (x >= y) {
          rt._plot(x0 + x, y0 + y, mapped); rt._plot(x0 + y, y0 + x, mapped);
          rt._plot(x0 - y, y0 + x, mapped); rt._plot(x0 - x, y0 + y, mapped);
          rt._plot(x0 - x, y0 - y, mapped); rt._plot(x0 - y, y0 - x, mapped);
          rt._plot(x0 + y, y0 - x, mapped); rt._plot(x0 + x, y0 - y, mapped);
          y++;
          if (err < 0) err += 2 * y + 1;
          else { x--; err += 2 * (y - x + 1); }
        }
      };
      g.circfill = (cx, cy, r = 4, c) => {
        const mapped = useCol(c);
        const x0 = flr(cx) - rt.camX, y0 = flr(cy) - rt.camY, rad = flr(r);
        if (rad < 0) return;
        let x = rad, y = 0, err = 1 - x;
        while (x >= y) {
          rt._hline(x0 - x, x0 + x, y0 + y, mapped);
          rt._hline(x0 - x, x0 + x, y0 - y, mapped);
          rt._hline(x0 - y, x0 + y, y0 + x, mapped);
          rt._hline(x0 - y, x0 + y, y0 - x, mapped);
          y++;
          if (err < 0) err += 2 * y + 1;
          else { x--; err += 2 * (y - x + 1); }
        }
      };
      g.oval = (x0, y0, x1, y1, c) => {
        g.circ((Number(x0) + Number(x1)) * 0.5, (Number(y0) + Number(y1)) * 0.5, Math.max(Math.abs(Number(x1) - Number(x0)), Math.abs(Number(y1) - Number(y0))) * 0.5, c);
      };
      g.ovalfill = (x0, y0, x1, y1, c) => {
        const mapped = useCol(c);
        const ax = flr(Math.min(Number(x0), Number(x1))) - rt.camX;
        const bx = flr(Math.max(Number(x0), Number(x1))) - rt.camX;
        const ay = flr(Math.min(Number(y0), Number(y1))) - rt.camY;
        const by = flr(Math.max(Number(y0), Number(y1))) - rt.camY;
        const rx = Math.max(0.5, (bx - ax) * 0.5), ry = Math.max(0.5, (by - ay) * 0.5);
        const cx = (ax + bx) * 0.5, cy = (ay + by) * 0.5;
        for (let y = Math.max(rt.clipY0, ay); y <= Math.min(rt.clipY1 - 1, by); y++) {
          const dy = (y - cy) / ry, span = 1 - dy * dy;
          if (span < 0) continue;
          const dx = Math.floor(rx * Math.sqrt(span));
          rt._hline(Math.ceil(cx - dx), Math.floor(cx + dx), y, mapped);
        }
      };

      // Sprite sheet & tilemap
      g.sget = (x, y) => {
        const sx = flr(x), sy = flr(y);
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return 0;
        const byte = rt.gfx[sy * 64 + (sx >> 1)];
        return (sx & 1) ? ((byte >> 4) & 15) : (byte & 15);
      };
      g.sset = (x, y, c) => {
        const sx = flr(x), sy = flr(y);
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return;
        const col = (c !== undefined && c !== null ? Number(c) : rt.penColor) & 15;
        const off = sy * 64 + (sx >> 1);
        rt.gfx[off] = (sx & 1) ? ((rt.gfx[off] & 0x0f) | (col << 4)) : ((rt.gfx[off] & 0xf0) | col);
      };
      g.fget = (n, f) => {
        const flags = rt.gff[flr(n) & 255];
        return (f === undefined || f === null) ? flags : Boolean((flags >> (Number(f) & 7)) & 1);
      };
      g.fset = (n, f, v) => {
        const idx = flr(n) & 255;
        if (v === undefined || v === null) rt.gff[idx] = Number(f) & 255;
        else { const bit = 1 << (Number(f) & 7); rt.gff[idx] = v ? (rt.gff[idx] | bit) : (rt.gff[idx] & ~bit); }
      };
      g.mget = (cx, cy) => {
        const x = flr(cx), y = flr(cy);
        return (x < 0 || x >= 128 || y < 0 || y >= 64) ? 0 : rt.map[y * 128 + x];
      };
      g.mset = (cx, cy, v) => {
        const x = flr(cx), y = flr(cy);
        if (x >= 0 && x < 128 && y >= 0 && y < 64) rt.map[y * 128 + x] = Number(v) & 255;
      };
      g.spr = (n, x = 0, y = 0, w = 1, h = 1, flipX = false, flipY = false) => {
        const idx = flr(n);
        if (idx < 0 || idx > 255) return;
        const sx0 = (idx & 15) * 8, sy0 = (idx >> 4) * 8;
        const pw = Math.floor((Number(w) || 1) * 8), ph = Math.floor((Number(h) || 1) * 8);
        const dx0 = flr(x) - rt.camX, dy0 = flr(y) - rt.camY;
        for (let py = 0; py < ph; py++) {
          const sy = sy0 + (flipY ? (ph - 1 - py) : py);
          const dy = dy0 + py;
          if (sy < 0 || sy >= 128 || dy < rt.clipY0 || dy >= rt.clipY1) continue;
          for (let px = 0; px < pw; px++) {
            const sx = sx0 + (flipX ? (pw - 1 - px) : px);
            if (sx < 0 || sx >= 128) continue;
            const b = rt.gfx[sy * 64 + (sx >> 1)];
            const col = (sx & 1) ? ((b >> 4) & 15) : (b & 15);
            if (!rt.transp[col]) rt._plot(dx0 + px, dy, rt.drawPal[col]);
          }
        }
      };
      g.sspr = (sx, sy, sw, sh, dx, dy, dw, dh, flipX = false, flipY = false) => {
        const srcX = flr(sx), srcY = flr(sy), srcW = flr(sw), srcH = flr(sh);
        const dstW = dw !== undefined && dw !== null ? flr(dw) : srcW;
        const dstH = dh !== undefined && dh !== null ? flr(dh) : srcH;
        if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return;
        const dx0 = flr(dx) - rt.camX, dy0 = flr(dy) - rt.camY;
        for (let py = 0; py < dstH; py++) {
          const uY = srcY + Math.floor(((flipY ? (dstH - 1 - py) : py) * srcH) / dstH);
          const outY = dy0 + py;
          if (uY < 0 || uY >= 128 || outY < rt.clipY0 || outY >= rt.clipY1) continue;
          for (let px = 0; px < dstW; px++) {
            const uX = srcX + Math.floor(((flipX ? (dstW - 1 - px) : px) * srcW) / dstW);
            if (uX < 0 || uX >= 128) continue;
            const b = rt.gfx[uY * 64 + (uX >> 1)];
            const col = (uX & 1) ? ((b >> 4) & 15) : (b & 15);
            if (!rt.transp[col]) rt._plot(dx0 + px, outY, rt.drawPal[col]);
          }
        }
      };
      g.map = (celX = 0, celY = 0, sx = 0, sy = 0, celW = 128, celH = 64, layer = 0) => {
        const cx0 = flr(celX), cy0 = flr(celY), px0 = flr(sx), py0 = flr(sy);
        const w = flr(celW) || 128, h = flr(celH) || 64, mask = Number(layer) | 0;
        for (let ty = 0; ty < h; ty++) {
          const my = cy0 + ty;
          if (my < 0 || my >= 64) continue;
          for (let tx = 0; tx < w; tx++) {
            const mx = cx0 + tx;
            if (mx < 0 || mx >= 128) continue;
            const tile = rt.map[my * 128 + mx];
            if (tile === 0 || (mask && (rt.gff[tile] & mask) !== mask)) continue;
            g.spr(tile, px0 + tx * 8, py0 + ty * 8, 1, 1, false, false);
          }
        }
      };

      // Built-in 4x6 crisp pixel font print()
      g.print = (str, x, y, c) => {
        const text = String(str ?? '');
        let px = x !== undefined && x !== null ? Math.floor(Number(x) || 0) : rt.cursorX;
        let py = y !== undefined && y !== null ? Math.floor(Number(y) || 0) : rt.cursorY;
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        const startX = px;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === '\n') {
            px = startX;
            py += 6;
            continue;
          }
          const code = ch.charCodeAt(0);
          const p8Glyph = FONT_P8_GLYPHS[code];
          if (p8Glyph !== undefined) {
            for (let row = 0; row < 5; row++) {
              const bits = (p8Glyph >> ((4 - row) * 5)) & 31;
              for (let colBit = 0; colBit < 5; colBit++) {
                if (bits & (16 >> colBit)) rt._plot(px + colBit - rt.camX, py + row - rt.camY, mapped);
              }
            }
            px += 6;
            continue;
          }
          const glyph = FONT_3X5[ch.toUpperCase()] ?? 0;
          for (let row = 0; row < 5; row++) {
            const bits = (glyph >> ((4 - row) * 3)) & 7;
            if (bits & 4) rt._plot(px - rt.camX, py + row - rt.camY, mapped);
            if (bits & 2) rt._plot(px + 1 - rt.camX, py + row - rt.camY, mapped);
            if (bits & 1) rt._plot(px + 2 - rt.camX, py + row - rt.camY, mapped);
          }
          px += 4;
        }
        rt.cursorX = startX;
        rt.cursorY = py + 6;
        return px;
      };

      // Input: btn / btnp
      g.btn = (i, p = 0) => {
        if (Number(p) > 0) return i === undefined ? 0 : false;
        const mask = rt._activeBtnMask | rt.btnMask;
        if (i === undefined || i === null) return mask;
        const idx = Number(i) | 0;
        if (idx < 0 || idx > 5) return false;
        return Boolean((mask >> idx) & 1);
      };
      g.btnp = (i, p = 0) => {
        if (Number(p) > 0) return i === undefined ? 0 : false;
        const isPressed = (idx) => {
          const f = rt.btnHoldFrames[idx];
          return f === 1 || (f >= 15 && (f - 15) % 4 === 0);
        };
        if (i === undefined || i === null) {
          let m = 0;
          for (let k = 0; k < 6; k++) if (isPressed(k)) m |= (1 << k);
          return m;
        }
        const idx = Number(i) | 0;
        return idx >= 0 && idx <= 5 ? isPressed(idx) : false;
      };

      // Audio: sfx / music (4-channel PICO-8 pattern sequencer + Web Audio synth)
      g.sfx = (n, channel = -1, offset = 0, length = 32) => {
        const idx = Math.floor(Number(n) ?? -1);
        rt._sfxLog.push(idx);
        if (idx === -1) {
          rt._stopAllAudio();
          return;
        }
        if (idx >= 0 && idx < 64) {
          rt._playPico8Sfx(idx, Math.max(0, Math.floor(Number(offset) || 0)), Math.max(1, Math.floor(Number(length) || 32)));
        }
      };
      g.music = (n = -1, fadeLen = 0, channelMask = 0) => {
        const idx = Math.floor(Number(n) ?? -1);
        rt._musicLog.push(idx);
        if (idx < 0 || idx >= 64) {
          rt._musicPat = -1;
          rt._musicTicksLeft = 0;
          rt._stopAllAudio();
          return;
        }
        rt._musicPat = idx;
        rt._musicLoopStart = idx;
        rt._musicChannelMask = Number(channelMask) | 0;
        rt._triggerMusicPattern(idx);
      };

      // Timing, Memory & System helpers
      g.time = () => rt._elapsedMs / 1000;
      g.t = g.time;
      g.flip = () => rt.flushSvg();
      g.run = () => { rt._pendingRunRestart = true; };
      g.stat = (n) => {
        const id = Number(n) | 0;
        if (id === 7 || id === 8) return rt._targetFps;
        if (id === 32 || id === 33) return 64;
        if (id === 54) return rt._musicPat;
        if (id >= 46 && id <= 49) return rt._musicPat >= 0 ? (rt.music[rt._musicPat * 4 + (id - 46)] & 0x3f) : -1;
        return 0;
      };
      const readByte = (a) => {
        if (a >= 0 && a < 0x2000) return rt.gfx[a];
        if (a >= 0x2000 && a < 0x3000) return rt.map[a - 0x2000];
        if (a >= 0x3000 && a < 0x3100) return rt.gff[a - 0x3000];
        if (a >= 0x3100 && a < 0x3200) return rt.music[a - 0x3100];
        if (a >= 0x3200 && a < 0x4300) return rt.sfx[a - 0x3200];
        if (a >= 0x4300 && a < 0x5e00) return rt.userRam[a - 0x4300];
        if (a >= 0x6000 && a < 0x8000) {
          const p = (a - 0x6000) << 1;
          return (rt.fb[p] & 15) | ((rt.fb[p + 1] & 15) << 4);
        }
        return 0;
      };
      const writeByte = (a, v) => {
        const b = v & 0xff;
        if (a >= 0 && a < 0x2000) {
          rt.gfx[a] = b;
          if (a >= 0x1000) rt.map[a] = b; // shared gfx/map lower half
        } else if (a >= 0x2000 && a < 0x3000) rt.map[a - 0x2000] = b;
        else if (a >= 0x3000 && a < 0x3100) rt.gff[a - 0x3000] = b;
        else if (a >= 0x3100 && a < 0x3200) rt.music[a - 0x3100] = b;
        else if (a >= 0x3200 && a < 0x4300) rt.sfx[a - 0x3200] = b;
        else if (a >= 0x4300 && a < 0x5e00) rt.userRam[a - 0x4300] = b;
        else if (a >= 0x6000 && a < 0x8000) {
          const p = (a - 0x6000) << 1;
          rt.fb[p] = b & 15;
          rt.fb[p + 1] = (b >> 4) & 15;
        }
      };
      g.peek = (addr) => readByte(Number(addr) | 0);
      g.poke = (addr, val) => writeByte(Number(addr) | 0, Number(val) | 0);
      g.peek2 = (addr) => {
        const a = Number(addr) | 0;
        return readByte(a) | (readByte(a + 1) << 8);
      };
      g.poke2 = (addr, val) => {
        const a = Number(addr) | 0, v = Number(val) | 0;
        writeByte(a, v); writeByte(a + 1, v >> 8);
      };
      g.peek4 = (addr) => {
        const a = Number(addr) | 0;
        const w = readByte(a) | (readByte(a + 1) << 8) | (readByte(a + 2) << 16) | (readByte(a + 3) << 24);
        return w / 65536;
      };
      g.poke4 = (addr, val) => {
        const a = Number(addr) | 0, w = Math.floor((Number(val) || 0) * 65536) | 0;
        writeByte(a, w); writeByte(a + 1, w >> 8); writeByte(a + 2, w >> 16); writeByte(a + 3, w >> 24);
      };
      g.memcpy = (dst, src, len) => {
        const d = Number(dst) | 0, s = Number(src) | 0, n = Math.min(0x8000, Math.max(0, Number(len) | 0));
        const tmp = new Uint8Array(n);
        for (let i = 0; i < n; i++) tmp[i] = readByte(s + i);
        for (let i = 0; i < n; i++) writeByte(d + i, tmp[i]);
      };
      g.memset = (dst, val, len) => {
        const d = Number(dst) | 0, v = Number(val) & 0xff, n = Math.min(0x8000, Math.max(0, Number(len) | 0));
        for (let i = 0; i < n; i++) writeByte(d + i, v);
      };
      g.reload = (dst = 0, src = 0, len = 0x4300) => {
        if (dst === 0 && src === 0 && len >= 0x4300) {
          rt.gfx.set(decodeBase64ToBytes(rt.program.gfx, 0x2000));
          rt.map.set(decodeBase64ToBytes(rt.program.map, 0x2000));
          rt.gff.set(decodeBase64ToBytes(rt.program.gff, 0x100));
        }
      };
      g.printh = () => {};
      g.menuitem = () => {};
      g.cartdata = (id) => {
        rt._cartDataKey = 'ast_p8_cd_' + String(id || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
        try {
          if (typeof global.localStorage !== 'undefined') {
            const raw = global.localStorage.getItem(rt._cartDataKey);
            if (raw) {
              const arr = JSON.parse(raw);
              if (Array.isArray(arr)) for (let i = 0; i < 64 && i < arr.length; i++) rt.cartData[i] = Number(arr[i]) || 0;
            }
          }
        } catch (_) {}
      };
      g.dget = (i) => {
        const idx = Number(i) | 0;
        return idx >= 0 && idx < 64 ? rt.cartData[idx] : 0;
      };
      g.dset = (i, v) => {
        const idx = Number(i) | 0;
        if (idx < 0 || idx >= 64) return;
        rt.cartData[idx] = Number(v) || 0;
        if (rt._cartDataKey) {
          try {
            if (typeof global.localStorage !== 'undefined') {
              global.localStorage.setItem(rt._cartDataKey, JSON.stringify(Array.from(rt.cartData)));
            }
          } catch (_) {}
        }
      };

      return g;
    }

    _plot(x, y, col) {
      if (x < this.clipX0 || x >= this.clipX1 || y < this.clipY0 || y >= this.clipY1) return;
      if (this.fillPattern) {
        const bit = 15 - (((y & 3) << 2) | (x & 3));
        if ((this.fillPattern >> bit) & 1) {
          if (this.fillPatternTrans) return;
          this.fb[(y << 7) | x] = (col >> 4) & 15;
          return;
        }
      }
      this.fb[(y << 7) | x] = col & 15;
    }

    _hline(x0, x1, y, col) {
      if (y < this.clipY0 || y >= this.clipY1) return;
      const sx = x0 > this.clipX0 ? x0 : this.clipX0;
      const ex = x1 < this.clipX1 - 1 ? x1 : this.clipX1 - 1;
      if (sx > ex) return;
      const row = y << 7;
      if (!this.fillPattern) {
        this.fb.fill(col & 15, row + sx, row + ex + 1);
        return;
      }
      const c1 = col & 15;
      const c2 = (col >> 4) & 15;
      const yRow = (y & 3) << 2;
      for (let x = sx; x <= ex; x++) {
        if ((this.fillPattern >> (15 - (yRow | (x & 3)))) & 1) {
          if (!this.fillPatternTrans) this.fb[row + x] = c2;
        } else {
          this.fb[row + x] = c1;
        }
      }
    }

    _stopAllAudio() {
      if (!this._activeOscs) return;
      this._activeOscs.forEach((osc) => { try { osc.stop(); } catch (_) {} });
      this._activeOscs.clear();
    }

    _triggerMusicPattern(patIdx) {
      if (patIdx < 0 || patIdx >= 64) { this._musicPat = -1; return; }
      const base = patIdx * 4;
      if (this.music[base] & 0x80) this._musicLoopStart = patIdx;
      let slowestSpeed = 0;
      for (let c = 0; c < 4; c++) {
        const chByte = this.music[base + c];
        if ((chByte & 0x40) !== 0) continue;
        const sfxIdx = chByte & 0x3f;
        const spd = Math.max(1, this.sfx[sfxIdx * 68 + 65] || 16);
        if (spd > slowestSpeed) slowestSpeed = spd;
        this._playPico8Sfx(sfxIdx, 0, 32, 0.055);
      }
      const patSec = ((slowestSpeed || 16) * 32) / 128.0;
      this._musicTicksLeft = Math.max(1, Math.round(patSec * this._targetFps));
    }

    _stepMusicSequencer() {
      if (this._musicPat < 0) return;
      if (--this._musicTicksLeft > 0) return;
      const base = this._musicPat * 4;
      if (this.music[base + 2] & 0x80) { this._musicPat = -1; return; }
      const next = (this.music[base + 1] & 0x80) ? this._musicLoopStart : (this._musicPat + 1);
      if (next >= 64) { this._musicPat = -1; return; }
      this._musicPat = next;
      this._triggerMusicPattern(next);
    }

    _playPico8Sfx(sfxIdx, noteOffset, noteCount, gainScale = 0.085) {
      try {
        if (this.engine && this.engine.muted) return;
        const synth = this.engine && this.engine.audioSynth;
        const ctx = (synth && synth.ctx) || (typeof window !== 'undefined' && window.__astSharedAudioCtx) || null;
        if (!ctx || ctx.state === 'closed') return;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        const base = sfxIdx * 68;
        const speed = Math.max(1, this.sfx[base + 65] || 16);
        const noteDur = speed / 128.0;
        const startTime = ctx.currentTime + 0.005;
        const waveTypes = ['triangle', 'sawtooth', 'sawtooth', 'square', 'square', 'sine', 'sawtooth', 'triangle'];
        const maxNotes = Math.min(32 - noteOffset, noteCount, 32);
        for (let i = 0; i < maxNotes; i++) {
          const n = noteOffset + i;
          const word = this.sfx[base + n * 2] | (this.sfx[base + n * 2 + 1] << 8);
          const vol = (word >> 9) & 0x07;
          if (vol === 0) continue;
          const freq = 65.40639 * Math.pow(2, (word & 0x3f) / 12);
          const t0 = startTime + i * noteDur;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = waveTypes[(word >> 6) & 0x07] || 'square';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime((vol / 7) * gainScale, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + Math.max(0.03, noteDur * 0.92));
          osc.connect(gain);
          gain.connect(ctx.destination);
          this._activeOscs.add(osc);
          osc.onended = () => this._activeOscs.delete(osc);
          osc.start(t0);
          osc.stop(t0 + Math.max(0.035, noteDur));
        }
      } catch (_) {}
    }

    _mapKeyToButtonBit(code, key) {
      const c = KEY_TO_BTN[String(code || '').toLowerCase()];
      if (c !== undefined) return c;
      const k = KEY_TO_BTN[String(key || '').toLowerCase()];
      return k !== undefined ? k : -1;
    }

    _wakeEnginePlayback() {
      if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
        try { this.engine.play(); } catch (_) {}
      }
    }

    _syncButtonVisuals() {
      const mask = this.btnMask | this._btnLatchMask;
      for (let i = 0; i < this._padEls.length; i++) {
        const p = this._padEls[i];
        if (p.el && typeof p.el.setAttribute === 'function') {
          p.el.setAttribute('opacity', (mask & p.mask) === p.mask ? '0.68' : '1');
        }
      }
    }

    _handleMediaInput(packet) {
      if (!packet) return false;
      const ch = packet.channel;
      if (ch === 'key-down' || ch === 'key-up') {
        const bit = this._mapKeyToButtonBit(packet.code, packet.key);
        if (bit < 0) return false;
        const flag = 1 << bit;
        if (ch === 'key-down') {
          this._keyBtnMask |= flag;
          this._btnLatchMask |= flag;
          this._wakeEnginePlayback();
        } else {
          this._keyBtnMask &= ~flag;
        }
        this.btnMask = this._keyBtnMask | this._ptrBtnMask;
        this._syncButtonVisuals();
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
      this._keyBtnMask = 0;
      this._ptrBtnMask = 0;
      this._btnLatchMask = 0;
      this.btnMask = 0;
      this._syncButtonVisuals();
    }

    _bindOnStageTouchButtons() {
      this._padEls = [];
      if (!this.stageSvg || typeof this.stageSvg.querySelectorAll !== 'function') return;
      const nodes = this.stageSvg.querySelectorAll('[data-p8-btn], [data-p8-chord]');
      if (!nodes || !nodes.length) return;
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const raw = el.getAttribute('data-p8-chord') || el.getAttribute('data-p8-btn');
        if (!raw) continue;
        let mask = 0;
        for (const s of String(raw).split(',')) {
          const b = parseInt(s.trim(), 10);
          if (b >= 0 && b <= 5) mask |= (1 << b);
        }
        if (!mask) continue;
        this._padEls.push({ el, mask });
        const onDown = (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (ev && ev.stopPropagation) ev.stopPropagation();
          this._ptrBtnMask |= mask;
          this._btnLatchMask |= mask;
          this.btnMask = this._keyBtnMask | this._ptrBtnMask;
          this._syncButtonVisuals();
          this._wakeEnginePlayback();
          if (this.stageSvg && typeof this.stageSvg.focus === 'function') {
            try { this.stageSvg.focus({ preventScroll: true }); } catch (_) {}
          }
        };
        const onUp = () => {
          if ((this._ptrBtnMask & mask) === 0) return;
          this._ptrBtnMask &= ~mask;
          this.btnMask = this._keyBtnMask | this._ptrBtnMask;
          this._syncButtonVisuals();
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
    }

    mount(container, stageSvg) {
      if (container) this.container = container;
      if (stageSvg) this.stageSvg = stageSvg;

      const doc = this.doc || (typeof document !== 'undefined' ? document : null);
      if (!doc) throw new Error('[AST PICO-8] Document unavailable for pure-SVG mount.');

      let root = this.stageSvg && typeof this.stageSvg.querySelector === 'function'
        ? this.stageSvg.querySelector('#pico8-root')
        : null;
      this.bgRect = this.stageSvg && typeof this.stageSvg.querySelector === 'function'
        ? this.stageSvg.querySelector('#pico8-bg-rect')
        : null;

      if (!root) {
        root = doc.createElementNS(SVG_NS, 'g');
        root.setAttribute('id', 'pico8-root');
        root.setAttribute('shape-rendering', 'crispEdges');
        if (this.container && typeof this.container.appendChild === 'function') {
          this.container.appendChild(root);
        }
      }
      while (root.firstChild) root.removeChild(root.firstChild);
      this.rootGroup = root;

      // Pre-allocate <= 16 persistent SVG <path> elements (1 per PICO-8 palette index)
      this.colorPaths = new Array(16);
      for (let c = 0; c < 16; c++) {
        const p = doc.createElementNS(SVG_NS, 'path');
        p.setAttribute('fill', PICO8_PALETTE[c]);
        p.setAttribute('d', '');
        root.appendChild(p);
        this.colorPaths[c] = p;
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
      this._bindOnStageTouchButtons();

      // Compile & run PICO-8 Lua code inside our CSP-safe interpreter
      this._bootLua();
      this._mounted = true;
      this.flushSvg();
    }

    _bootLua() {
      const luaMod = global.__AST_PICO8_LUA__ || (typeof window !== 'undefined' ? window.__AST_PICO8_LUA__ : null);
      if (!luaMod || typeof luaMod.Pico8LuaVM !== 'function') {
        throw new Error('[AST PICO-8] Missing ast-pico8-lua.js peer module.');
      }
      const api = this._buildApiGlobals();
      this.luaVm = new luaMod.Pico8LuaVM(api, { maxStepsPerRun: 120000 });
      this._lastError = null;
      try {
        this.luaVm.load(this.program.lua || '');
        this._hasUpdate60 = typeof this.luaVm.globals._update60 === 'function';
        this._hasUpdate = typeof this.luaVm.globals._update === 'function';
        this._hasDraw = typeof this.luaVm.globals._draw === 'function';
        this._targetFps = this._hasUpdate60 ? 60 : 30;
        if (this.engine && this.engine.vars) this.engine.vars.p8_fps = this._targetFps;

        if (typeof this.luaVm.globals._init === 'function') {
          this.luaVm.callGlobal('_init');
        }
        if (this._hasDraw) {
          this.luaVm.callGlobal('_draw');
        }
      } catch (err) {
        this._lastError = err && err.message ? err.message : String(err);
        // Render concise diagnostic banner inside the 128x128 pure-SVG framebuffer
        api.cls(1);
        api.print('PICO-8 RUNTIME NOTICE', 4, 8, 10);
        api.print(this._lastError.slice(0, 30), 4, 22, 7);
        api.print(this._lastError.slice(30, 60), 4, 30, 7);
      }
    }

    step(deltaSec) {
      if (!this._mounted || !this.luaVm) return;
      const dt = Number.isFinite(deltaSec) && deltaSec > 0 ? Math.min(deltaSec, 0.1) : (1 / this._targetFps);
      this._accumSec += dt;
      const frameStep = 1 / this._targetFps;
      let stepsRun = 0;
      const maxCatchup = 2;

      while (this._accumSec >= frameStep * 0.92 && stepsRun < maxCatchup) {
        this._accumSec -= frameStep;
        if (this._accumSec < 0) this._accumSec = 0;
        this._stepSingleFrame();
        stepsRun++;
      }
    }

    _stepSingleFrame() {
      // Sample live holds + latched sub-frame taps so quick taps/clicks never drop between 30fps ticks
      const sampledMask = this.btnMask | this._btnLatchMask;
      this._btnLatchMask = 0;
      this._activeBtnMask = sampledMask;
      for (let b = 0; b < 6; b++) {
        if ((sampledMask >> b) & 1) this.btnHoldFrames[b]++;
        else this.btnHoldFrames[b] = 0;
      }
      this.btnPrevMask = sampledMask;

      this._tickCount++;
      this._elapsedMs += 1000 / this._targetFps;
      this._stepMusicSequencer();

      try {
        if (this._hasUpdate60) this.luaVm.callGlobal('_update60');
        else if (this._hasUpdate) this.luaVm.callGlobal('_update');

        if (this._pendingRunRestart) {
          this.reset();
          return;
        }
        if (this._hasDraw) this.luaVm.callGlobal('_draw');
      } catch (err) {
        this._lastError = err && err.message ? err.message : String(err);
      }

      if (this.engine && this.engine.vars) {
        this.engine.vars.p8_frame = this._tickCount;
      }
      this.flushSvg();
    }

    flushSvg() {
      if (!this.colorPaths || this.colorPaths.length !== 16) return;
      const fb = this.fb;
      const sPal = this.screenPal;
      const bgIdx = sPal[this.bgColor & 15];
      if (this.bgRect) this.bgRect.setAttribute('fill', PICO8_PALETTE[bgIdx]);

      const buckets = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []];
      for (let y = 0; y < 128; y++) {
        const rowOff = y << 7;
        let x = 0;
        while (x < 128) {
          const col = sPal[fb[rowOff + x] & 15];
          let xEnd = x + 1;
          while (xEnd < 128 && sPal[fb[rowOff + xEnd] & 15] === col) xEnd++;
          if (col !== bgIdx) {
            const w = xEnd - x;
            buckets[col].push(`M${x} ${y}h${w}v1h-${w}z`);
          }
          x = xEnd;
        }
      }

      for (let c = 0; c < 16; c++) {
        const node = this.colorPaths[c];
        if (!node) continue;
        const d = buckets[c].length ? buckets[c].join('') : '';
        if (node._lastD !== d) {
          node._lastD = d;
          node.setAttribute('d', d);
        }
      }
    }

    reset() {
      this._resetStateBanks();
      if (this._mounted) {
        this._bootLua();
        this.flushSvg();
      }
    }

    destroy() {
      this._mounted = false;
      this._musicPat = -1;
      this._stopAllAudio();
      const gestures = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' ? window.__astGestures : null);
      if (gestures && typeof gestures.unregisterMediaInputSink === 'function') {
        gestures.unregisterMediaInputSink(this._sinkId);
      }
      for (let i = 0; i < this._pointerCleanups.length; i++) {
        try { this._pointerCleanups[i](); } catch (_) {}
      }
      this._pointerCleanups = [];
      if (this.rootGroup) {
        while (this.rootGroup.firstChild) this.rootGroup.removeChild(this.rootGroup.firstChild);
      }
      this.colorPaths = [];
      this.luaVm = null;
    }
  }

  ASTPico8Runtime.PICO8_PALETTE = PICO8_PALETTE;

  global.ASTPico8Runtime = ASTPico8Runtime;
  if (typeof window !== 'undefined') window.ASTPico8Runtime = ASTPico8Runtime;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTPico8Runtime, PICO8_PALETTE };
})(typeof window !== 'undefined' ? window : globalThis);
