/**
 * static/player/ast-pico8-vm.js
 *
 * Lumina Player — Pure-SVG 128x128 PICO-8 Fantasy Console Runtime VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded ONLY when a (:pico8-vm "...") cartridge mounts (0 KB initial boot).
 * Features:
 *  - 100% Pure W3C SVG DOM rendering (0 <canvas>, 0 WebGL): flushes the 128x128 16-color
 *    framebuffer into <= 16 run-length-encoded SVG <path> elements + 1 background <rect>.
 *  - Full PICO-8 drawing API: cls, pset, pget, line, rect, rectfill, circ, circfill,
 *    oval, ovalfill, spr, sspr, map, mget, mset, fget, fset, sget, sset, pal, palt,
 *    camera, clip, color, cursor, print (compact 4x6 pixel font), peek, poke.
 *  - Procedural Web Audio PICO-8 chiptune SFX/Music synthesizer (0 KB external audio).
 *  - Decoupled universal media input sink on site-gestures.js (zero duplicate window listeners)
 *    plus on-stage touch D-Pad / O / X SVG buttons for mobile & smartboards.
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

      // Draw state
      this.drawPal = new Uint8Array(16);
      this.screenPal = new Uint8Array(16);
      this.transp = new Uint8Array(16);
      this.penColor = 7;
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
      this.btnPrevMask = 0;
      this.btnHoldFrames = new Int32Array(6);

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

      this._resetStateBanks();
    }

    _resetStateBanks() {
      this.fb.fill(0);
      this.gfx.set(decodeBase64ToBytes(this.program.gfx, 0x2000));
      this.map.set(decodeBase64ToBytes(this.program.map, 0x2000));
      this.gff.set(decodeBase64ToBytes(this.program.gff, 0x100));
      this.sfx.set(decodeBase64ToBytes(this.program.sfx, 0x1100));
      this.music.set(decodeBase64ToBytes(this.program.music, 0x100));

      for (let i = 0; i < 16; i++) {
        this.drawPal[i] = i;
        this.screenPal[i] = i;
        this.transp[i] = i === 0 ? 1 : 0;
      }
      this.penColor = 7;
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
      this.btnPrevMask = 0;
      this.btnHoldFrames.fill(0);
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._accumSec = 0;
    }

    _buildApiGlobals() {
      const rt = this;
      const g = Object.create(null);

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
        rt.cursorX = Math.floor(Number(x) || 0);
        rt.cursorY = Math.floor(Number(y) || 0);
        if (c !== undefined && c !== null) rt.penColor = (Number(c) | 0) & 15;
      };
      g.camera = (x = 0, y = 0) => {
        rt.camX = Math.floor(Number(x) || 0);
        rt.camY = Math.floor(Number(y) || 0);
      };
      g.clip = (x, y, w, h) => {
        if (x === undefined || x === null) {
          rt.clipX0 = 0; rt.clipY0 = 0; rt.clipX1 = 128; rt.clipY1 = 128;
          return;
        }
        const cx = Math.floor(Number(x) || 0);
        const cy = Math.floor(Number(y) || 0);
        const cw = Math.floor(Number(w) || 0);
        const ch = Math.floor(Number(h) || 0);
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
        const a = (Number(c0) | 0) & 15;
        const b = (Number(c1) | 0) & 15;
        if (Number(p) === 1) rt.screenPal[a] = b;
        else rt.drawPal[a] = b;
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

      g.pset = (x, y, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        rt._plot(Math.floor(Number(x) || 0) - rt.camX, Math.floor(Number(y) || 0) - rt.camY, rt.drawPal[col]);
      };
      g.pget = (x, y) => {
        const sx = Math.floor(Number(x) || 0) - rt.camX;
        const sy = Math.floor(Number(y) || 0) - rt.camY;
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return 0;
        return rt.fb[sy * 128 + sx];
      };
      g.line = (x0, y0, x1, y1, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        let ax = Math.floor(Number(x0) || 0) - rt.camX;
        let ay = Math.floor(Number(y0) || 0) - rt.camY;
        const bx = Math.floor(Number(x1) || 0) - rt.camX;
        const by = Math.floor(Number(y1) || 0) - rt.camY;
        const dx = Math.abs(bx - ax);
        const dy = -Math.abs(by - ay);
        const sx = ax < bx ? 1 : -1;
        const sy = ay < by ? 1 : -1;
        let err = dx + dy;
        let guard = 512;
        while (guard-- > 0) {
          rt._plot(ax, ay, mapped);
          if (ax === bx && ay === by) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; ax += sx; }
          if (e2 <= dx) { err += dx; ay += sy; }
        }
      };
      g.rect = (x0, y0, x1, y1, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        let ax = Math.floor(Number(x0) || 0) - rt.camX;
        let ay = Math.floor(Number(y0) || 0) - rt.camY;
        let bx = Math.floor(Number(x1) || 0) - rt.camX;
        let by = Math.floor(Number(y1) || 0) - rt.camY;
        if (ax > bx) { const tmp = ax; ax = bx; bx = tmp; }
        if (ay > by) { const tmp = ay; ay = by; by = tmp; }
        rt._hline(ax, bx, ay, mapped);
        rt._hline(ax, bx, by, mapped);
        for (let y = ay + 1; y < by; y++) {
          rt._plot(ax, y, mapped);
          rt._plot(bx, y, mapped);
        }
      };
      g.rectfill = (x0, y0, x1, y1, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        let ax = Math.floor(Number(x0) || 0) - rt.camX;
        let ay = Math.floor(Number(y0) || 0) - rt.camY;
        let bx = Math.floor(Number(x1) || 0) - rt.camX;
        let by = Math.floor(Number(y1) || 0) - rt.camY;
        if (ax > bx) { const tmp = ax; ax = bx; bx = tmp; }
        if (ay > by) { const tmp = ay; ay = by; by = tmp; }
        const yStart = Math.max(rt.clipY0, ay);
        const yEnd = Math.min(rt.clipY1 - 1, by);
        for (let y = yStart; y <= yEnd; y++) rt._hline(ax, bx, y, mapped);
      };
      g.circ = (cx, cy, r = 4, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        const x0 = Math.floor(Number(cx) || 0) - rt.camX;
        const y0 = Math.floor(Number(cy) || 0) - rt.camY;
        const rad = Math.floor(Number(r) || 0);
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
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        const x0 = Math.floor(Number(cx) || 0) - rt.camX;
        const y0 = Math.floor(Number(cy) || 0) - rt.camY;
        const rad = Math.floor(Number(r) || 0);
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
        const cx = (Number(x0) + Number(x1)) * 0.5;
        const cy = (Number(y0) + Number(y1)) * 0.5;
        const r = Math.max(Math.abs(Number(x1) - Number(x0)), Math.abs(Number(y1) - Number(y0))) * 0.5;
        g.circ(cx, cy, r, c);
      };
      g.ovalfill = (x0, y0, x1, y1, c) => {
        const col = c !== undefined && c !== null ? ((Number(c) | 0) & 15) : rt.penColor;
        rt.penColor = col;
        const mapped = rt.drawPal[col];
        const ax = Math.floor(Math.min(Number(x0), Number(x1))) - rt.camX;
        const bx = Math.floor(Math.max(Number(x0), Number(x1))) - rt.camX;
        const ay = Math.floor(Math.min(Number(y0), Number(y1))) - rt.camY;
        const by = Math.floor(Math.max(Number(y0), Number(y1))) - rt.camY;
        const rx = Math.max(0.5, (bx - ax) * 0.5);
        const ry = Math.max(0.5, (by - ay) * 0.5);
        const cx = (ax + bx) * 0.5;
        const cy = (ay + by) * 0.5;
        for (let y = Math.max(rt.clipY0, ay); y <= Math.min(rt.clipY1 - 1, by); y++) {
          const dy = (y - cy) / ry;
          const span = 1 - dy * dy;
          if (span < 0) continue;
          const dx = Math.floor(rx * Math.sqrt(span));
          rt._hline(Math.ceil(cx - dx), Math.floor(cx + dx), y, mapped);
        }
      };

      // Sprite sheet & tilemap
      g.sget = (x, y) => {
        const sx = Math.floor(Number(x) || 0);
        const sy = Math.floor(Number(y) || 0);
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return 0;
        const byte = rt.gfx[sy * 64 + (sx >> 1)];
        return (sx & 1) ? ((byte >> 4) & 15) : (byte & 15);
      };
      g.sset = (x, y, c) => {
        const sx = Math.floor(Number(x) || 0);
        const sy = Math.floor(Number(y) || 0);
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return;
        const col = (c !== undefined && c !== null ? Number(c) : rt.penColor) & 15;
        const off = sy * 64 + (sx >> 1);
        rt.gfx[off] = (sx & 1) ? ((rt.gfx[off] & 0x0f) | (col << 4)) : ((rt.gfx[off] & 0xf0) | col);
      };
      g.fget = (n, f) => {
        const idx = Math.floor(Number(n) || 0) & 255;
        const flags = rt.gff[idx];
        if (f === undefined || f === null) return flags;
        return Boolean((flags >> (Number(f) & 7)) & 1);
      };
      g.fset = (n, f, v) => {
        const idx = Math.floor(Number(n) || 0) & 255;
        if (v === undefined || v === null) {
          rt.gff[idx] = Number(f) & 255;
        } else {
          const bit = 1 << (Number(f) & 7);
          rt.gff[idx] = v ? (rt.gff[idx] | bit) : (rt.gff[idx] & ~bit);
        }
      };
      g.mget = (cx, cy) => {
        const x = Math.floor(Number(cx) || 0);
        const y = Math.floor(Number(cy) || 0);
        if (x < 0 || x >= 128 || y < 0 || y >= 64) return 0;
        return rt.map[y * 128 + x];
      };
      g.mset = (cx, cy, v) => {
        const x = Math.floor(Number(cx) || 0);
        const y = Math.floor(Number(cy) || 0);
        if (x < 0 || x >= 128 || y < 0 || y >= 64) return;
        rt.map[y * 128 + x] = Number(v) & 255;
      };
      g.spr = (n, x = 0, y = 0, w = 1, h = 1, flipX = false, flipY = false) => {
        const idx = Math.floor(Number(n) || 0);
        if (idx < 0 || idx > 255) return;
        const sx0 = (idx & 15) * 8;
        const sy0 = (idx >> 4) * 8;
        const pw = Math.floor((Number(w) || 1) * 8);
        const ph = Math.floor((Number(h) || 1) * 8);
        const dx0 = Math.floor(Number(x) || 0) - rt.camX;
        const dy0 = Math.floor(Number(y) || 0) - rt.camY;
        for (let py = 0; py < ph; py++) {
          const sy = sy0 + (flipY ? (ph - 1 - py) : py);
          if (sy < 0 || sy >= 128) continue;
          const dy = dy0 + py;
          if (dy < rt.clipY0 || dy >= rt.clipY1) continue;
          for (let px = 0; px < pw; px++) {
            const sx = sx0 + (flipX ? (pw - 1 - px) : px);
            if (sx < 0 || sx >= 128) continue;
            const b = rt.gfx[sy * 64 + (sx >> 1)];
            const col = (sx & 1) ? ((b >> 4) & 15) : (b & 15);
            if (rt.transp[col]) continue;
            rt._plot(dx0 + px, dy, rt.drawPal[col]);
          }
        }
      };
      g.sspr = (sx, sy, sw, sh, dx, dy, dw, dh, flipX = false, flipY = false) => {
        const srcX = Math.floor(Number(sx) || 0);
        const srcY = Math.floor(Number(sy) || 0);
        const srcW = Math.floor(Number(sw) || 0);
        const srcH = Math.floor(Number(sh) || 0);
        const dstW = Math.floor(dw !== undefined && dw !== null ? Number(dw) : srcW);
        const dstH = Math.floor(dh !== undefined && dh !== null ? Number(dh) : srcH);
        if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return;
        const dx0 = Math.floor(Number(dx) || 0) - rt.camX;
        const dy0 = Math.floor(Number(dy) || 0) - rt.camY;
        for (let py = 0; py < dstH; py++) {
          const uY = srcY + Math.floor(((flipY ? (dstH - 1 - py) : py) * srcH) / dstH);
          if (uY < 0 || uY >= 128) continue;
          const outY = dy0 + py;
          if (outY < rt.clipY0 || outY >= rt.clipY1) continue;
          for (let px = 0; px < dstW; px++) {
            const uX = srcX + Math.floor(((flipX ? (dstW - 1 - px) : px) * srcW) / dstW);
            if (uX < 0 || uX >= 128) continue;
            const b = rt.gfx[uY * 64 + (uX >> 1)];
            const col = (uX & 1) ? ((b >> 4) & 15) : (b & 15);
            if (rt.transp[col]) continue;
            rt._plot(dx0 + px, outY, rt.drawPal[col]);
          }
        }
      };
      g.map = (celX = 0, celY = 0, sx = 0, sy = 0, celW = 128, celH = 64, layer = 0) => {
        const cx0 = Math.floor(Number(celX) || 0);
        const cy0 = Math.floor(Number(celY) || 0);
        const px0 = Math.floor(Number(sx) || 0);
        const py0 = Math.floor(Number(sy) || 0);
        const w = Math.floor(Number(celW) || 128);
        const h = Math.floor(Number(celH) || 64);
        const mask = Number(layer) | 0;
        for (let ty = 0; ty < h; ty++) {
          const my = cy0 + ty;
          if (my < 0 || my >= 64) continue;
          for (let tx = 0; tx < w; tx++) {
            const mx = cx0 + tx;
            if (mx < 0 || mx >= 128) continue;
            const tile = rt.map[my * 128 + mx];
            if (tile === 0) continue;
            if (mask && (rt.gff[tile] & mask) !== mask) continue;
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
        if (i === undefined || i === null) return rt.btnMask;
        const idx = Number(i) | 0;
        if (idx < 0 || idx > 5) return false;
        return Boolean((rt.btnMask >> idx) & 1);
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

      // Audio: sfx / music (procedural Web Audio chiptune synthesis)
      g.sfx = (n, channel = -1, offset = 0, length = 32) => {
        const idx = Math.floor(Number(n) ?? -1);
        rt._sfxLog.push(idx);
        if (idx >= 0 && idx < 64) {
          rt._playPico8Sfx(idx, Math.floor(Number(offset) || 0), Math.floor(Number(length) || 32));
        }
      };
      g.music = (n) => {
        const idx = Math.floor(Number(n) ?? -1);
        if (idx >= 0 && idx < 64) {
          const base = idx * 4;
          for (let c = 0; c < 4; c++) {
            const chByte = rt.music[base + c];
            if ((chByte & 0x40) === 0) {
              rt._playPico8Sfx(chByte & 0x3f, 0, 32);
              break;
            }
          }
        }
      };

      // Timing, Memory & System helpers
      g.time = () => rt._elapsedMs / 1000;
      g.t = g.time;
      g.flip = () => rt.flushSvg();
      g.stat = (n) => {
        const id = Number(n) | 0;
        if (id === 7) return rt._targetFps;
        if (id === 8) return rt._targetFps;
        if (id === 32) return 64;
        if (id === 33) return 64;
        return 0;
      };
      g.peek = (addr) => {
        const a = Number(addr) | 0;
        if (a >= 0 && a < 0x2000) return rt.gfx[a];
        if (a >= 0x2000 && a < 0x3000) return rt.map[a - 0x2000];
        if (a >= 0x3000 && a < 0x3100) return rt.gff[a - 0x3000];
        return 0;
      };
      g.poke = (addr, val) => {
        const a = Number(addr) | 0;
        const v = Number(val) & 0xff;
        if (a >= 0 && a < 0x2000) rt.gfx[a] = v;
        else if (a >= 0x2000 && a < 0x3000) rt.map[a - 0x2000] = v;
        else if (a >= 0x3000 && a < 0x3100) rt.gff[a - 0x3000] = v;
      };
      g.printh = () => {};
      g.menuitem = () => {};
      g.cartdata = () => {};
      g.dget = () => 0;
      g.dset = () => {};

      return g;
    }

    _plot(x, y, col) {
      if (x < this.clipX0 || x >= this.clipX1 || y < this.clipY0 || y >= this.clipY1) return;
      this.fb[y * 128 + x] = col & 15;
    }

    _hline(x0, x1, y, col) {
      if (y < this.clipY0 || y >= this.clipY1) return;
      const sx = Math.max(this.clipX0, x0);
      const ex = Math.min(this.clipX1 - 1, x1);
      if (sx > ex) return;
      const c = col & 15;
      const row = y * 128;
      for (let x = sx; x <= ex; x++) this.fb[row + x] = c;
    }

    _playPico8Sfx(sfxIdx, noteOffset, noteCount) {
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

        const maxNotes = Math.min(32 - noteOffset, noteCount, 12);
        for (let i = 0; i < maxNotes; i++) {
          const n = noteOffset + i;
          const word = this.sfx[base + n * 2] | (this.sfx[base + n * 2 + 1] << 8);
          const pitch = word & 0x3f;
          const wave = (word >> 6) & 0x07;
          const vol = (word >> 9) & 0x07;
          if (vol === 0) continue;

          const freq = 65.40639 * Math.pow(2, pitch / 12);
          const t0 = startTime + i * noteDur;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = waveTypes[wave] || 'square';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime((vol / 7) * 0.09, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + Math.max(0.03, noteDur * 0.92));
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + Math.max(0.035, noteDur));
        }
      } catch (_) {}
    }

    _mapKeyToButtonBit(code, key) {
      const k = String(key || '').toLowerCase();
      if (code === 'ArrowLeft' || code === 'KeyA' || k === 'arrowleft') return 0;
      if (code === 'ArrowRight' || code === 'KeyD' || k === 'arrowright') return 1;
      if (code === 'ArrowUp' || code === 'KeyW' || k === 'arrowup') return 2;
      if (code === 'ArrowDown' || code === 'KeyS' || k === 'arrowdown') return 3;
      if (code === 'KeyZ' || code === 'KeyC' || code === 'KeyN' || code === 'Enter' || code === 'Space' || k === 'z' || k === 'c') return 4;
      if (code === 'KeyX' || code === 'KeyV' || code === 'KeyM' || code === 'ShiftLeft' || code === 'ShiftRight' || k === 'x' || k === 'v') return 5;
      return -1;
    }

    _handleMediaInput(packet) {
      if (!packet) return false;
      const ch = packet.channel;
      if (ch === 'key-down' || ch === 'key-up') {
        const bit = this._mapKeyToButtonBit(packet.code, packet.key);
        if (bit < 0) return false;
        if (ch === 'key-down') this.btnMask |= (1 << bit);
        else this.btnMask &= ~(1 << bit);
        return { consumed: true, exclusive: true };
      }
      if (ch === 'release-all') {
        this.btnMask = 0;
        return true;
      }
      return false;
    }

    _bindOnStageTouchButtons() {
      if (!this.stageSvg || typeof this.stageSvg.querySelectorAll !== 'function') return;
      const nodes = this.stageSvg.querySelectorAll('[data-p8-btn]');
      if (!nodes || !nodes.length) return;
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const bit = parseInt(el.getAttribute('data-p8-btn'), 10);
        if (!Number.isFinite(bit) || bit < 0 || bit > 5) continue;
        const onDown = (ev) => {
          if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
          this.btnMask |= (1 << bit);
        };
        const onUp = () => {
          this.btnMask &= ~(1 << bit);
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
      // Update button hold counters for btnp()
      for (let b = 0; b < 6; b++) {
        if ((this.btnMask >> b) & 1) this.btnHoldFrames[b]++;
        else this.btnHoldFrames[b] = 0;
      }
      this.btnPrevMask = this.btnMask;

      this._tickCount++;
      this._elapsedMs += 1000 / this._targetFps;

      try {
        if (this._hasUpdate60) this.luaVm.callGlobal('_update60');
        else if (this._hasUpdate) this.luaVm.callGlobal('_update');

        if (this._hasDraw) this.luaVm.callGlobal('_draw');
      } catch (err) {
        this._lastError = err && err.message ? err.message : String(err);
      }

      if (this.engine && this.engine.vars) {
        this.engine.vars.p8_frame = this._tickCount;
      }
      this.flushSvg();
    }

    /**
     * Flushes the 128x128 indexed framebuffer into <= 16 run-length-encoded SVG <path> nodes.
     * Skips pixels matching the dominant/background color so total path commands stay tiny.
     */
    flushSvg() {
      if (!this.colorPaths || this.colorPaths.length !== 16) return;
      const fb = this.fb;
      const sPal = this.screenPal;
      const bgIdx = sPal[this.bgColor & 15];
      if (this.bgRect) {
        this.bgRect.setAttribute('fill', PICO8_PALETTE[bgIdx]);
      }

      // Build compact horizontal run-length SVG path segments per active non-bg color
      const pathParts = new Array(16);
      for (let c = 0; c < 16; c++) pathParts[c] = '';

      for (let y = 0; y < 128; y++) {
        const rowOff = y * 128;
        let x = 0;
        while (x < 128) {
          const col = sPal[fb[rowOff + x] & 15];
          let xEnd = x + 1;
          while (xEnd < 128 && sPal[fb[rowOff + xEnd] & 15] === col) xEnd++;
          if (col !== bgIdx) {
            const w = xEnd - x;
            pathParts[col] += `M${x} ${y}h${w}v1h-${w}z`;
          }
          x = xEnd;
        }
      }

      for (let c = 0; c < 16; c++) {
        const node = this.colorPaths[c];
        if (!node) continue;
        const d = pathParts[c];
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
