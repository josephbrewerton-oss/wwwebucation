/**
 * static/player/ast-pico8-vm.js — Lumina Pure-SVG 128x128 PICO-8 Runtime VM
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded on (:pico8-vm) mount (0 KB initial boot; 0 <canvas>; <= 16 RLE SVG <path>s).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PICO8_PALETTE = Object.freeze(
    '000000,1d2b53,7e2553,008751,ab5236,5f574f,c2c3c7,fff1e8,ff004d,ffa300,ffec27,00e436,29adff,83769c,ff77a8,ffccaa,291814,111d35,422136,125359,742f29,49333b,a28879,f3ef7d,be1250,ff6c24,a8e72e,00b543,065ab5,754665,ff6e59,ff9d81'
      .split(',').map((h) => '#' + h)
  );
  const mapScreenCol = (v) => { const n = Number(v) | 0; return (n & 0x80) ? (16 + (n & 15)) : (n & 15); };

  const FONT_3X5 = Object.create(null);
  {
    const ks = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_';
    const hx = '000024925a005fbe2f4f52952556240014914494055004e4000900e0000212947b6f262773e773cf5be979cf79ef72927bef7bcf0410041214890e0e448c72c27b872bef6bee79276b6e79e779e4796f5bed7497126e5bad49275fed7b6d7b6f7be47b797bed79cf74925b6f5b6a5b7f5aad5aa472a76926449132432a000007';
    for (let i = 0; i < ks.length; i++) FONT_3X5[ks[i]] = parseInt(hx.slice(i * 4, i * 4 + 4), 16);
  }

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

  function _b64Raw(b64) {
    if (!b64 || typeof b64 !== 'string') return new Uint8Array(0);
    if (typeof atob === 'function') {
      const bin = atob(b64), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(b64, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    return new Uint8Array(0);
  }
  function decodeBase64ToBytes(b64, targetLen) {
    const out = new Uint8Array(targetLen), raw = _b64Raw(b64);
    out.set(raw.subarray(0, Math.min(raw.length, targetLen)));
    return out;
  }
  function decodeBase64Json(payload) {
    if (payload && typeof payload === 'object') return payload;
    if (typeof payload !== 'string') return {};
    const bytes = _b64Raw(payload);
    return JSON.parse(typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8'));
  }

  class ASTPico8Runtime {
    constructor(programOrB64, options = {}) {
      this.program = decodeBase64Json(programOrB64);
      this.engine = options.engine || null;
      this.doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this.stageSvg = options.stageSvg || null;
      this.container = options.container || null;

      this._mounted = false;
      this._targetFps = 30;
      this._sinkId = 'pico8-vm';
      this._pointerCleanups = [];
      this.fb = new Uint8Array(128 * 128);
      this.gfx = new Uint8Array(0x2000);
      this.map = new Uint8Array(0x2000);
      this.gff = new Uint8Array(0x100);
      this.sfx = new Uint8Array(0x1100);
      this.music = new Uint8Array(0x100);
      this.rom = new Uint8Array(0x4300);
      this.userRam = new Uint8Array(0x1b00);
      this.cartBytes = new Uint8Array(256);
      this._cartDataKey = null;
      this.drawPal = new Uint8Array(16);
      this.screenPal = new Uint8Array(16);
      this.transp = new Uint8Array(16);
      this.btnHoldFrames = new Int32Array(6);
      this._padEls = [];
      this.rootGroup = this.bgRect = this.luaVm = this._lastError = null;
      this.colorPaths = [];
      this._sfxLog = [];
      this._musicLog = [];
      this._musicPat = -1;
      this._musicLoopStart = this._musicTicksLeft = this._musicChannelMask = 0;
      this._activeOscs = new Set();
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
      this.rom.set(this.gfx, 0);
      this.rom.set(this.map.subarray(0, 0x1000), 0x2000);
      this.rom.set(this.gff, 0x3000);
      this.rom.set(this.music, 0x3100);
      this.rom.set(this.sfx, 0x3200);
      this.userRam.fill(0);
      for (let i = 0; i < 16; i++) { this.drawPal[i] = this.screenPal[i] = i; this.transp[i] = i === 0 ? 1 : 0; }
      this.penColor = 7;
      this.fillPattern = this.cursorX = this.cursorY = this.camX = this.camY = this.clipX0 = this.clipY0 = this.bgColor = 0;
      this.clipX1 = this.clipY1 = 128;
      this.fillPatternTrans = this._pendingRunRestart = false;
      this.btnMask = this._keyBtnMask = this._ptrBtnMask = this._btnLatchMask = this._activeBtnMask = this.btnPrevMask = 0;
      this.btnHoldFrames.fill(0);
      this._tickCount = this._elapsedMs = this._accumSec = 0;
    }

    _buildApiGlobals() {
      const rt = this;
      const g = Object.create(null);

      const flr = (v) => Math.floor(Number(v) || 0);
      const useCol = (c) => {
        if (c !== undefined && c !== null) rt.penColor = (Number(c) | 0) & 15;
        return rt.drawPal[rt.penColor];
      };

      g.cls = (c = 0) => { const col = (Number(c) | 0) & 15; rt.bgColor = col; rt.fb.fill(col); rt.cursorX = rt.cursorY = 0; };
      g.color = (c = 6) => { const p = rt.penColor; rt.penColor = (Number(c) | 0) & 15; return p; };
      g.cursor = (x = 0, y = 0, c) => { rt.cursorX = flr(x); rt.cursorY = flr(y); if (c !== undefined && c !== null) rt.penColor = (Number(c) | 0) & 15; };
      g.camera = (x = 0, y = 0) => { rt.camX = flr(x); rt.camY = flr(y); };
      g.clip = (x, y, w, h) => {
        if (x === undefined || x === null) { rt.clipX0 = rt.clipY0 = 0; rt.clipX1 = rt.clipY1 = 128; return; }
        const cx = flr(x), cy = flr(y);
        rt.clipX0 = Math.max(0, Math.min(128, cx)); rt.clipY0 = Math.max(0, Math.min(128, cy));
        rt.clipX1 = Math.max(rt.clipX0, Math.min(128, cx + flr(w))); rt.clipY1 = Math.max(rt.clipY0, Math.min(128, cy + flr(h)));
      };
      g.pal = (c0, c1, p = 0) => {
        if (c0 === undefined || c0 === null) { for (let i = 0; i < 16; i++) rt.drawPal[i] = rt.screenPal[i] = i; return; }
        if (typeof c0 === 'object') {
          const isS = Number(c1) === 1, tgt = isS ? rt.screenPal : rt.drawPal;
          for (const k of Object.keys(c0)) { const i = Number(k); if (Number.isFinite(i)) tgt[(i | 0) & 15] = isS ? mapScreenCol(c0[k]) : ((Number(c0[k]) | 0) & 15); }
          return;
        }
        const a = (Number(c0) | 0) & 15;
        if (Number(p) === 1) rt.screenPal[a] = mapScreenCol(c1); else rt.drawPal[a] = (Number(c1) | 0) & 15;
      };
      g.fillp = (p = 0) => { const raw = Math.floor((Number(p) || 0) * 65536) | 0; rt.fillPattern = (raw >>> 16) & 0xffff; rt.fillPatternTrans = Boolean(raw & 0x8000); };
      g.palt = (c, t) => {
        if (c === undefined || c === null) { for (let i = 0; i < 16; i++) rt.transp[i] = i === 0 ? 1 : 0; return; }
        if (t === undefined || t === null) { const b = Number(c) | 0; for (let i = 0; i < 16; i++) rt.transp[i] = (b >> (15 - i)) & 1; return; }
        rt.transp[(Number(c) | 0) & 15] = t ? 1 : 0;
      };
      g.pset = (x, y, c) => rt._plot(flr(x) - rt.camX, flr(y) - rt.camY, useCol(c));
      g.pget = (x, y) => { const sx = flr(x) - rt.camX, sy = flr(y) - rt.camY; return (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) ? 0 : rt.fb[(sy << 7) | sx]; };
      const walkLine = (x0, y0, x1, y1, fn) => {
        let ax = flr(x0) - rt.camX, ay = flr(y0) - rt.camY;
        const bx = flr(x1) - rt.camX, by = flr(y1) - rt.camY;
        const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
        for (let err = dx + dy, n = 512; n-- > 0;) {
          fn(ax, ay);
          if (ax === bx && ay === by) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; ax += sx; }
          if (e2 <= dx) { err += dx; ay += sy; }
        }
      };
      g.line = (x0, y0, x1, y1, c) => {
        const m = useCol(c), ay = flr(y0) - rt.camY, by = flr(y1) - rt.camY;
        if (ay === by) { const ax = flr(x0) - rt.camX, bx = flr(x1) - rt.camX; rt._hline(ax <= bx ? ax : bx, ax <= bx ? bx : ax, ay, m); return; }
        walkLine(x0, y0, x1, y1, (x, y) => rt._plot(x, y, m));
      };
      g.tline = (x0, y0, x1, y1, mx = 0, my = 0, mdx = 0.125, mdy = 0, layers = 0) => {
        let u = Number(mx) || 0, v = Number(my) || 0;
        const du = mdx == null ? 0.125 : Number(mdx) || 0, dv = Number(mdy) || 0, mask = Number(layers) | 0;
        walkLine(x0, y0, x1, y1, (px, py) => {
          const fu = Math.floor(u), fv = Math.floor(v), tile = rt.map[((fv & 63) << 7) | (fu & 127)];
          if (tile && (!mask || (rt.gff[tile] & mask) === mask)) {
            const sx = ((tile & 15) << 3) + (Math.floor((u - fu) * 8) & 7), sy = ((tile >> 4) << 3) + (Math.floor((v - fv) * 8) & 7);
            const b = rt.gfx[(sy << 6) | (sx >> 1)], col = (sx & 1) ? ((b >> 4) & 15) : (b & 15);
            if (!rt.transp[col]) rt._plot(px, py, rt.drawPal[col]);
          }
          u += du; v += dv;
        });
      };
      const drawRect = (x0, y0, x1, y1, c, fill) => {
        const m = useCol(c);
        let ax = flr(x0) - rt.camX, ay = flr(y0) - rt.camY, bx = flr(x1) - rt.camX, by = flr(y1) - rt.camY;
        if (ax > bx) { const t = ax; ax = bx; bx = t; }
        if (ay > by) { const t = ay; ay = by; by = t; }
        if (fill) { for (let y = Math.max(rt.clipY0, ay), ye = Math.min(rt.clipY1 - 1, by); y <= ye; y++) rt._hline(ax, bx, y, m); return; }
        rt._hline(ax, bx, ay, m); rt._hline(ax, bx, by, m);
        for (let y = ay + 1; y < by; y++) { rt._plot(ax, y, m); rt._plot(bx, y, m); }
      };
      g.rect = (x0, y0, x1, y1, c) => drawRect(x0, y0, x1, y1, c, false);
      g.rectfill = (x0, y0, x1, y1, c) => drawRect(x0, y0, x1, y1, c, true);
      const drawCirc = (cx, cy, r, c, fill) => {
        const m = useCol(c), x0 = flr(cx) - rt.camX, y0 = flr(cy) - rt.camY, rad = flr(r);
        if (rad < 0) return;
        for (let x = rad, y = 0, err = 1 - x; x >= y;) {
          if (fill) {
            rt._hline(x0 - x, x0 + x, y0 + y, m); rt._hline(x0 - x, x0 + x, y0 - y, m);
            rt._hline(x0 - y, x0 + y, y0 + x, m); rt._hline(x0 - y, x0 + y, y0 - x, m);
          } else {
            rt._plot(x0 + x, y0 + y, m); rt._plot(x0 + y, y0 + x, m); rt._plot(x0 - y, y0 + x, m); rt._plot(x0 - x, y0 + y, m);
            rt._plot(x0 - x, y0 - y, m); rt._plot(x0 - y, y0 - x, m); rt._plot(x0 + y, y0 - x, m); rt._plot(x0 + x, y0 - y, m);
          }
          y++; err += err < 0 ? (2 * y + 1) : (2 * (y - --x + 1));
        }
      };
      g.circ = (cx, cy, r = 4, c) => drawCirc(cx, cy, r, c, false);
      g.circfill = (cx, cy, r = 4, c) => drawCirc(cx, cy, r, c, true);
      g.oval = (x0, y0, x1, y1, c) => g.circ((Number(x0) + Number(x1)) * 0.5, (Number(y0) + Number(y1)) * 0.5, Math.max(Math.abs(Number(x1) - Number(x0)), Math.abs(Number(y1) - Number(y0))) * 0.5, c);
      g.ovalfill = (x0, y0, x1, y1, c) => {
        const m = useCol(c), ax = flr(Math.min(x0, x1)) - rt.camX, bx = flr(Math.max(x0, x1)) - rt.camX, ay = flr(Math.min(y0, y1)) - rt.camY, by = flr(Math.max(y0, y1)) - rt.camY;
        const rx = Math.max(0.5, (bx - ax) * 0.5), ry = Math.max(0.5, (by - ay) * 0.5), cx = (ax + bx) * 0.5, cy = (ay + by) * 0.5;
        for (let y = Math.max(rt.clipY0, ay); y <= Math.min(rt.clipY1 - 1, by); y++) {
          const dy = (y - cy) / ry, sp = 1 - dy * dy;
          if (sp >= 0) { const dx = Math.floor(rx * Math.sqrt(sp)); rt._hline(Math.ceil(cx - dx), Math.floor(cx + dx), y, m); }
        }
      };
      g.sget = (x, y) => { const sx = flr(x), sy = flr(y); if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return 0; const b = rt.gfx[(sy << 6) | (sx >> 1)]; return (sx & 1) ? ((b >> 4) & 15) : (b & 15); };
      g.sset = (x, y, c) => {
        const sx = flr(x), sy = flr(y);
        if (sx < 0 || sx >= 128 || sy < 0 || sy >= 128) return;
        const col = (c != null ? Number(c) : rt.penColor) & 15, o = (sy << 6) | (sx >> 1);
        rt.gfx[o] = (sx & 1) ? ((rt.gfx[o] & 0x0f) | (col << 4)) : ((rt.gfx[o] & 0xf0) | col);
      };
      g.fget = (n, f) => { const fl = rt.gff[flr(n) & 255]; return f == null ? fl : Boolean((fl >> (Number(f) & 7)) & 1); };
      g.fset = (n, f, v) => { const i = flr(n) & 255; if (v == null) rt.gff[i] = Number(f) & 255; else { const b = 1 << (Number(f) & 7); rt.gff[i] = v ? (rt.gff[i] | b) : (rt.gff[i] & ~b); } };
      g.mget = (cx, cy) => { const x = flr(cx), y = flr(cy); return (x < 0 || x >= 128 || y < 0 || y >= 64) ? 0 : rt.map[(y << 7) | x]; };
      g.mset = (cx, cy, v) => { const x = flr(cx), y = flr(cy); if (x >= 0 && x < 128 && y >= 0 && y < 64) rt.map[(y << 7) | x] = Number(v) & 255; };
      g.sspr = (sx, sy, sw, sh, dx, dy, dw, dh, fx = false, fy = false) => {
        const sX = flr(sx), sY = flr(sy), sW = flr(sw), sH = flr(sh), dW = dw != null ? flr(dw) : sW, dH = dh != null ? flr(dh) : sH;
        if (sW <= 0 || sH <= 0 || dW <= 0 || dH <= 0) return;
        const dx0 = flr(dx) - rt.camX, dy0 = flr(dy) - rt.camY, same = dW === sW && dH === sH;
        for (let py = 0; py < dH; py++) {
          const ry = fy ? (dH - 1 - py) : py, uY = sY + (same ? ry : Math.floor((ry * sH) / dH)), oY = dy0 + py;
          if (uY < 0 || uY >= 128 || oY < rt.clipY0 || oY >= rt.clipY1) continue;
          for (let px = 0; px < dW; px++) {
            const rx = fx ? (dW - 1 - px) : px, uX = sX + (same ? rx : Math.floor((rx * sW) / dW));
            if (uX < 0 || uX >= 128) continue;
            const b = rt.gfx[(uY << 6) | (uX >> 1)], col = (uX & 1) ? ((b >> 4) & 15) : (b & 15);
            if (!rt.transp[col]) rt._plot(dx0 + px, oY, rt.drawPal[col]);
          }
        }
      };
      g.spr = (n, x = 0, y = 0, w = 1, h = 1, fx = false, fy = false) => {
        const i = flr(n); if (i < 0 || i > 255) return;
        const pw = Math.floor((Number(w) || 1) * 8), ph = Math.floor((Number(h) || 1) * 8);
        g.sspr((i & 15) * 8, (i >> 4) * 8, pw, ph, x, y, pw, ph, fx, fy);
      };
      g.map = (cx = 0, cy = 0, sx = 0, sy = 0, cw = 128, ch = 64, layer = 0) => {
        const cx0 = flr(cx), cy0 = flr(cy), px0 = flr(sx), py0 = flr(sy), w = flr(cw) || 128, h = flr(ch) || 64, mask = Number(layer) | 0;
        for (let ty = 0; ty < h; ty++) {
          const my = cy0 + ty; if (my < 0 || my >= 64) continue;
          for (let tx = 0; tx < w; tx++) {
            const mx = cx0 + tx; if (mx < 0 || mx >= 128) continue;
            const t = rt.map[(my << 7) | mx];
            if (t && (!mask || (rt.gff[t] & mask) === mask)) g.spr(t, px0 + tx * 8, py0 + ty * 8);
          }
        }
      };
      g.print = (str, x, y, c) => {
        const text = String(str ?? '');
        let px = x != null ? flr(x) : rt.cursorX, py = y != null ? flr(y) : rt.cursorY;
        const col = c != null ? ((Number(c) | 0) & 15) : rt.penColor, m = rt.drawPal[rt.penColor = col], x0 = px;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === '\n') { px = x0; py += 6; continue; }
          const p8 = FONT_P8_GLYPHS[ch.charCodeAt(0)];
          if (p8 !== undefined) {
            for (let r = 0; r < 5; r++) for (let b = (p8 >> ((4 - r) * 5)) & 31, k = 0; k < 5; k++) if (b & (16 >> k)) rt._plot(px + k - rt.camX, py + r - rt.camY, m);
            px += 6; continue;
          }
          const gl = FONT_3X5[ch.toUpperCase()] ?? 0;
          for (let r = 0; r < 5; r++) {
            const b = (gl >> ((4 - r) * 3)) & 7;
            if (b & 4) rt._plot(px - rt.camX, py + r - rt.camY, m);
            if (b & 2) rt._plot(px + 1 - rt.camX, py + r - rt.camY, m);
            if (b & 1) rt._plot(px + 2 - rt.camX, py + r - rt.camY, m);
          }
          px += 4;
        }
        rt.cursorX = x0; rt.cursorY = py + 6;
        return px;
      };
      g.btn = (i, p = 0) => {
        if (Number(p) > 0) return i === undefined ? 0 : false;
        const m = rt._activeBtnMask | rt.btnMask;
        if (i == null) return m;
        const k = Number(i) | 0;
        return k >= 0 && k <= 5 ? Boolean((m >> k) & 1) : false;
      };
      g.btnp = (i, p = 0) => {
        if (Number(p) > 0) return i === undefined ? 0 : false;
        const hit = (k) => { const f = rt.btnHoldFrames[k]; return f === 1 || (f >= 15 && (f - 15) % 4 === 0); };
        if (i == null) { let m = 0; for (let k = 0; k < 6; k++) if (hit(k)) m |= (1 << k); return m; }
        const k = Number(i) | 0;
        return k >= 0 && k <= 5 ? hit(k) : false;
      };
      g.sfx = (n, _ch = -1, off = 0, len = 32) => {
        const idx = Math.floor(Number(n) ?? -1);
        rt._sfxLog.push(idx);
        if (idx === -1) rt._stopAllAudio();
        else if (idx >= 0 && idx < 64) rt._playPico8Sfx(idx, Math.max(0, flr(off)), Math.max(1, flr(len) || 32));
      };
      g.music = (n = -1, _fade = 0, chMask = 0) => {
        const idx = Math.floor(Number(n) ?? -1);
        rt._musicLog.push(idx);
        if (idx < 0 || idx >= 64) { rt._musicPat = -1; rt._musicTicksLeft = 0; rt._stopAllAudio(); return; }
        rt._musicPat = rt._musicLoopStart = idx;
        rt._musicChannelMask = Number(chMask) | 0;
        rt._triggerMusicPattern(idx);
      };
      g.time = g.t = () => rt._elapsedMs / 1000;
      g.flip = () => rt.flushSvg();
      g.run = () => { rt._pendingRunRestart = true; };
      g.stat = (n) => {
        const id = Number(n) | 0;
        if (id === 7 || id === 8) return rt._targetFps;
        if (id === 32 || id === 33) return 64;
        if (id === 24 || id === 54) return rt._musicPat;
        if ((id >= 16 && id <= 19) || (id >= 46 && id <= 49)) return rt._musicPat >= 0 ? (rt.music[rt._musicPat * 4 + (id >= 46 ? id - 46 : id - 16)] & 0x3f) : -1;
        if ((id >= 20 && id <= 23) || (id >= 50 && id <= 53)) return rt._musicPat >= 0 ? 0 : -1;
        return 0;
      };
      const rb = (a) => {
        if (a < 0) return 0;
        if (a < 0x2000) return rt.gfx[a];
        if (a < 0x3000) return rt.map[a - 0x2000];
        if (a < 0x3100) return rt.gff[a - 0x3000];
        if (a < 0x3200) return rt.music[a - 0x3100];
        if (a < 0x4300) return rt.sfx[a - 0x3200];
        if (a < 0x5e00) return rt.userRam[a - 0x4300];
        if (a < 0x5f00) return rt.cartBytes[a - 0x5e00];
        if (a < 0x5f10) return rt.drawPal[a - 0x5f00] | (rt.transp[a - 0x5f00] ? 0x10 : 0);
        if (a < 0x5f20) { const s = rt.screenPal[a - 0x5f10]; return s >= 16 ? (0x80 | (s - 16)) : s; }
        if (a === 0x5f25) return rt.penColor;
        if (a >= 0x6000 && a < 0x8000) { const p = (a - 0x6000) << 1; return (rt.fb[p] & 15) | ((rt.fb[p + 1] & 15) << 4); }
        return 0;
      };
      const wb = (a, v) => {
        if (a < 0) return;
        const b = v & 0xff;
        if (a < 0x2000) { rt.gfx[a] = b; if (a >= 0x1000) rt.map[a] = b; }
        else if (a < 0x3000) rt.map[a - 0x2000] = b;
        else if (a < 0x3100) rt.gff[a - 0x3000] = b;
        else if (a < 0x3200) rt.music[a - 0x3100] = b;
        else if (a < 0x4300) rt.sfx[a - 0x3200] = b;
        else if (a < 0x5e00) rt.userRam[a - 0x4300] = b;
        else if (a < 0x5f00) rt.cartBytes[a - 0x5e00] = b;
        else if (a < 0x5f10) { rt.drawPal[a - 0x5f00] = b & 15; rt.transp[a - 0x5f00] = (b & 0x10) ? 1 : 0; }
        else if (a < 0x5f20) rt.screenPal[a - 0x5f10] = mapScreenCol(b);
        else if (a === 0x5f25) rt.penColor = b & 15;
        else if (a >= 0x6000 && a < 0x8000) { const p = (a - 0x6000) << 1; rt.fb[p] = b & 15; rt.fb[p + 1] = (b >> 4) & 15; }
      };
      g.reset = () => { g.pal(); g.palt(); g.clip(); g.camera(); g.color(6); g.fillp(0); };
      g.peek = (a) => rb(Number(a) | 0);
      g.poke = (a, v) => wb(Number(a) | 0, Number(v) | 0);
      g.peek2 = (a) => { const k = Number(a) | 0; return ((rb(k) | (rb(k + 1) << 8)) << 16) >> 16; };
      g.poke2 = (a, v) => { const k = Number(a) | 0, n = Number(v) | 0; wb(k, n); wb(k + 1, n >> 8); };
      g.peek4 = (a) => { const k = Number(a) | 0; return (rb(k) | (rb(k + 1) << 8) | (rb(k + 2) << 16) | (rb(k + 3) << 24)) / 65536; };
      g.poke4 = (a, v) => { const k = Number(a) | 0, w = Math.floor((Number(v) || 0) * 65536) | 0; wb(k, w); wb(k + 1, w >> 8); wb(k + 2, w >> 16); wb(k + 3, w >> 24); };
      g.memcpy = (dst, src, len) => {
        const d = Number(dst) | 0, s = Number(src) | 0, n = Math.min(0x8000, Math.max(0, Number(len) | 0)), tmp = new Uint8Array(n);
        for (let i = 0; i < n; i++) tmp[i] = rb(s + i);
        for (let i = 0; i < n; i++) wb(d + i, tmp[i]);
      };
      g.memset = (dst, val, len) => {
        for (let d = Number(dst) | 0, v = Number(val) & 0xff, n = Math.min(0x8000, Math.max(0, Number(len) | 0)), i = 0; i < n; i++) wb(d + i, v);
      };
      g.reload = (dst = 0, src = 0, len = 0x4300) => {
        for (let d = Number(dst) | 0, s = Number(src) | 0, n = Math.min(0x4300, Math.max(0, Number(len) | 0)), i = 0; i < n; i++) {
          if (s + i >= 0 && s + i < 0x4300) wb(d + i, rt.rom[s + i]);
        }
      };
      g.printh = g.menuitem = () => {};
      g.cartdata = (id) => {
        rt._cartDataKey = 'ast_p8_cd_' + String(id || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
        try {
          const arr = JSON.parse(global.localStorage && global.localStorage.getItem(rt._cartDataKey) || 'null');
          if (Array.isArray(arr)) for (let i = 0; i < 64 && i < arr.length; i++) g.poke4(0x5e00 + (i << 2), Number(arr[i]) || 0);
        } catch (_) {}
      };
      g.dget = (i) => { const k = Number(i) | 0; return k >= 0 && k < 64 ? g.peek4(0x5e00 + (k << 2)) : 0; };
      g.dset = (i, v) => {
        const k = Number(i) | 0;
        if (k < 0 || k >= 64) return;
        g.poke4(0x5e00 + (k << 2), Number(v) || 0);
        if (rt._cartDataKey) try {
          const out = []; for (let j = 0; j < 64; j++) out.push(g.peek4(0x5e00 + (j << 2)));
          global.localStorage && global.localStorage.setItem(rt._cartDataKey, JSON.stringify(out));
        } catch (_) {}
      };
      return g;
    }

    _plot(x, y, col) {
      if (x < this.clipX0 || x >= this.clipX1 || y < this.clipY0 || y >= this.clipY1) return;
      if (this.fillPattern && ((this.fillPattern >> (15 - (((y & 3) << 2) | (x & 3)))) & 1)) {
        if (!this.fillPatternTrans) this.fb[(y << 7) | x] = (col >> 4) & 15;
        return;
      }
      this.fb[(y << 7) | x] = col & 15;
    }

    _hline(x0, x1, y, col) {
      if (y < this.clipY0 || y >= this.clipY1) return;
      const sx = x0 > this.clipX0 ? x0 : this.clipX0, ex = x1 < this.clipX1 - 1 ? x1 : this.clipX1 - 1;
      if (sx > ex) return;
      const row = y << 7;
      if (!this.fillPattern) { this.fb.fill(col & 15, row + sx, row + ex + 1); return; }
      const c1 = col & 15, c2 = (col >> 4) & 15, yRow = (y & 3) << 2;
      for (let x = sx; x <= ex; x++) {
        if ((this.fillPattern >> (15 - (yRow | (x & 3)))) & 1) { if (!this.fillPatternTrans) this.fb[row + x] = c2; }
        else this.fb[row + x] = c1;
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
      let slow = 0;
      for (let c = 0; c < 4; c++) {
        const ch = this.music[base + c];
        if (ch & 0x40) continue;
        const sfxIdx = ch & 0x3f, spd = Math.max(1, this.sfx[sfxIdx * 68 + 65] || 16);
        if (spd > slow) slow = spd;
        this._playPico8Sfx(sfxIdx, 0, 32, 0.055);
      }
      this._musicTicksLeft = Math.max(1, Math.round((((slow || 16) * 32) / 128) * this._targetFps));
    }

    _stepMusicSequencer() {
      if (this._musicPat < 0 || --this._musicTicksLeft > 0) return;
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
        const ctx = (this.engine && this.engine.audioSynth && this.engine.audioSynth.ctx) || (typeof window !== 'undefined' && window.__astSharedAudioCtx) || null;
        if (!ctx || ctx.state === 'closed') return;
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
        const base = sfxIdx * 68, dur = Math.max(1, this.sfx[base + 65] || 16) / 128, tBase = ctx.currentTime + 0.005;
        const waves = ['triangle', 'sawtooth', 'sawtooth', 'square', 'square', 'sine', 'sawtooth', 'triangle'];
        for (let i = 0, max = Math.min(32 - noteOffset, noteCount, 32); i < max; i++) {
          const n = noteOffset + i, w = this.sfx[base + n * 2] | (this.sfx[base + n * 2 + 1] << 8), vol = (w >> 9) & 7;
          if (!vol) continue;
          const t0 = tBase + i * dur, osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = waves[(w >> 6) & 7] || 'square';
          osc.frequency.setValueAtTime(65.40639 * Math.pow(2, (w & 0x3f) / 12), t0);
          g.gain.setValueAtTime((vol / 7) * gainScale, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + Math.max(0.03, dur * 0.92));
          osc.connect(g); g.connect(ctx.destination);
          this._activeOscs.add(osc);
          osc.onended = () => this._activeOscs.delete(osc);
          osc.start(t0); osc.stop(t0 + Math.max(0.035, dur));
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
      if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') try { this.engine.play(); } catch (_) {}
    }

    _syncButtonVisuals() {
      const mask = this.btnMask | this._btnLatchMask;
      for (const p of this._padEls) if (p.el && p.el.setAttribute) p.el.setAttribute('opacity', (mask & p.mask) === p.mask ? '0.68' : '1');
    }

    _handleMediaInput(pkt) {
      if (!pkt) return false;
      const ch = pkt.channel;
      if (ch === 'key-down' || ch === 'key-up') {
        const bit = this._mapKeyToButtonBit(pkt.code, pkt.key);
        if (bit < 0) return false;
        const flag = 1 << bit;
        if (ch === 'key-down') { this._keyBtnMask |= flag; this._btnLatchMask |= flag; this._wakeEnginePlayback(); }
        else this._keyBtnMask &= ~flag;
        this.btnMask = this._keyBtnMask | this._ptrBtnMask;
        this._syncButtonVisuals();
        return { consumed: true, exclusive: true };
      }
      if (ch === 'release-all') { this.releaseAllInputs(); return true; }
      return false;
    }

    handleForwardedKeyEvent(kind, p) {
      return this._handleMediaInput({ channel: kind === 'keyup' ? 'key-up' : 'key-down', code: p && p.code || '', key: p && p.key || '' });
    }

    releaseAllInputs() {
      this._keyBtnMask = this._ptrBtnMask = this._btnLatchMask = this.btnMask = 0;
      this._syncButtonVisuals();
    }

    _getGestures() {
      return (this.engine && this.engine.gestures) || (typeof window !== 'undefined' ? window.__astGestures : null);
    }

    _bindOnStageTouchButtons() {
      this._padEls = [];
      if (!this.stageSvg || !this.stageSvg.querySelectorAll) return;
      const upEvs = ['pointerup', 'pointerleave', 'pointercancel'];
      for (const el of this.stageSvg.querySelectorAll('[data-p8-btn], [data-p8-chord]')) {
        const raw = el.getAttribute('data-p8-chord') || el.getAttribute('data-p8-btn');
        if (!raw) continue;
        let mask = 0;
        for (const s of String(raw).split(',')) { const b = parseInt(s.trim(), 10); if (b >= 0 && b <= 5) mask |= (1 << b); }
        if (!mask) continue;
        this._padEls.push({ el, mask });
        const onDown = (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (ev && ev.stopPropagation) ev.stopPropagation();
          this._ptrBtnMask |= mask; this._btnLatchMask |= mask;
          this.btnMask = this._keyBtnMask | this._ptrBtnMask;
          this._syncButtonVisuals(); this._wakeEnginePlayback();
          if (this.stageSvg && this.stageSvg.focus) try { this.stageSvg.focus({ preventScroll: true }); } catch (_) {}
        };
        const onUp = () => {
          if (!(this._ptrBtnMask & mask)) return;
          this._ptrBtnMask &= ~mask;
          this.btnMask = this._keyBtnMask | this._ptrBtnMask;
          this._syncButtonVisuals();
        };
        if (el.addEventListener) {
          el.addEventListener('pointerdown', onDown);
          for (const e of upEvs) el.addEventListener(e, onUp);
          this._pointerCleanups.push(() => { el.removeEventListener('pointerdown', onDown); for (const e of upEvs) el.removeEventListener(e, onUp); });
        }
      }
    }

    mount(container, stageSvg) {
      if (container) this.container = container;
      if (stageSvg) this.stageSvg = stageSvg;
      const doc = this.doc || (typeof document !== 'undefined' ? document : null);
      if (!doc) throw new Error('[AST PICO-8] Document unavailable');
      let root = this.stageSvg && this.stageSvg.querySelector ? this.stageSvg.querySelector('#pico8-root') : null;
      this.bgRect = this.stageSvg && this.stageSvg.querySelector ? this.stageSvg.querySelector('#pico8-bg-rect') : null;
      if (!root) {
        root = doc.createElementNS(SVG_NS, 'g');
        root.setAttribute('id', 'pico8-root');
        root.setAttribute('shape-rendering', 'crispEdges');
        if (this.container && this.container.appendChild) this.container.appendChild(root);
      }
      while (root.firstChild) root.removeChild(root.firstChild);
      this.rootGroup = root;
      this.colorPaths = new Array(16);
      for (let c = 0; c < 16; c++) {
        const p = doc.createElementNS(SVG_NS, 'path');
        p.setAttribute('fill', PICO8_PALETTE[c]); p.setAttribute('d', '');
        root.appendChild(p); this.colorPaths[c] = p;
      }
      const g = this._getGestures();
      if (g && g.registerMediaInputSink) g.registerMediaInputSink(this._sinkId, { exclusiveKeyboard: true, exclusivePointer: false, onInput: (pkt) => this._handleMediaInput(pkt) });
      this._bindOnStageTouchButtons();
      this._bootLua();
      this._mounted = true;
      this.flushSvg();
    }

    _bootLua() {
      const luaMod = global.__AST_PICO8_LUA__ || (typeof window !== 'undefined' ? window.__AST_PICO8_LUA__ : null);
      if (!luaMod || typeof luaMod.Pico8LuaVM !== 'function') throw new Error('[AST PICO-8] Missing ast-pico8-lua.js');
      const api = this._buildApiGlobals();
      this.luaVm = new luaMod.Pico8LuaVM(api, { maxStepsPerRun: 1000000 });
      this._lastError = null;
      try {
        this.luaVm.load(this.program.lua || '');
        const gl = this.luaVm.globals;
        if (typeof gl._init === 'function') this.luaVm.callGlobal('_init');
        this._targetFps = typeof gl._update60 === 'function' ? 60 : 30;
        if (this.engine && this.engine.vars) this.engine.vars.p8_fps = this._targetFps;
        if (typeof gl._draw === 'function') this.luaVm.callGlobal('_draw');
      } catch (err) {
        this._lastError = err && err.message ? err.message : String(err);
        api.cls(1);
        api.print('PICO-8 RUNTIME NOTICE', 4, 8, 10);
        api.print(this._lastError.slice(0, 30), 4, 22, 7);
        api.print(this._lastError.slice(30, 60), 4, 30, 7);
      }
    }

    step(deltaSec) {
      if (!this._mounted || !this.luaVm) return;
      const frameStep = 1 / this._targetFps;
      this._accumSec += Number.isFinite(deltaSec) && deltaSec > 0 ? Math.min(deltaSec, 0.1) : frameStep;
      for (let n = 0; this._accumSec >= frameStep * 0.92 && n < 2; n++) {
        this._accumSec = Math.max(0, this._accumSec - frameStep);
        this._stepSingleFrame();
      }
    }

    _stepSingleFrame() {
      const sampled = this.btnMask | this._btnLatchMask;
      this._btnLatchMask = 0;
      this._activeBtnMask = this.btnPrevMask = sampled;
      for (let b = 0; b < 6; b++) this.btnHoldFrames[b] = ((sampled >> b) & 1) ? this.btnHoldFrames[b] + 1 : 0;
      this._tickCount++;
      this._elapsedMs += 1000 / this._targetFps;
      this._stepMusicSequencer();
      try {
        const gl = this.luaVm.globals;
        if (typeof gl._update60 === 'function') { this._targetFps = 60; this.luaVm.callGlobal('_update60'); }
        else if (typeof gl._update === 'function') { this._targetFps = 30; this.luaVm.callGlobal('_update'); }
        if (this._pendingRunRestart) { this.reset(); return; }
        if (typeof gl._draw === 'function') this.luaVm.callGlobal('_draw');
      } catch (err) {
        this._lastError = err && err.message ? err.message : String(err);
      }
      if (this.engine && this.engine.vars) this.engine.vars.p8_frame = this._tickCount;
      this.flushSvg();
    }

    flushSvg() {
      if (!this.colorPaths || this.colorPaths.length !== 16) return;
      const fb = this.fb, sPal = this.screenPal, bgPalIdx = sPal[this.bgColor & 15];
      const bgFill = PICO8_PALETTE[bgPalIdx] || '#000000';
      if (this.bgRect && this.bgRect._lastFill !== bgFill) { this.bgRect._lastFill = bgFill; this.bgRect.setAttribute('fill', bgFill); }
      const buckets = Array.from({ length: 16 }, () => []);
      for (let y = 0; y < 128; y++) {
        const rowOff = y << 7;
        for (let x = 0; x < 128;) {
          const col = fb[rowOff + x] & 15;
          let xEnd = x + 1;
          while (xEnd < 128 && (fb[rowOff + xEnd] & 15) === col) xEnd++;
          if (sPal[col] !== bgPalIdx) buckets[col].push(`M${x} ${y}h${xEnd - x}v1h-${xEnd - x}z`);
          x = xEnd;
        }
      }
      for (let c = 0; c < 16; c++) {
        const node = this.colorPaths[c];
        if (!node) continue;
        const fill = PICO8_PALETTE[sPal[c]] || '#000000';
        if (node._lastFill !== fill) { node._lastFill = fill; node.setAttribute('fill', fill); }
        const d = buckets[c].join('');
        if (node._lastD !== d) { node._lastD = d; node.setAttribute('d', d); }
      }
    }

    reset() {
      this._resetStateBanks();
      if (this._mounted) { this._bootLua(); this.flushSvg(); }
    }

    getTelemetrySummary() {
      return { runtime: 'pico8', fps: this._targetFps, frame: this._tickCount, running: !!(this._mounted && this.luaVm && !this._lastError), btnMask: this.btnMask, error: this._lastError || null };
    }

    destroy() {
      this._mounted = false; this._musicPat = -1; this._stopAllAudio();
      const g = this._getGestures();
      if (g && g.unregisterMediaInputSink) g.unregisterMediaInputSink(this._sinkId);
      for (const fn of this._pointerCleanups) try { fn(); } catch (_) {}
      this._pointerCleanups = [];
      if (this.rootGroup) while (this.rootGroup.firstChild) this.rootGroup.removeChild(this.rootGroup.firstChild);
      this.colorPaths = []; this.luaVm = null;
    }
  }

  ASTPico8Runtime.PICO8_PALETTE = PICO8_PALETTE;

  global.ASTPico8Runtime = ASTPico8Runtime;
  if (typeof window !== 'undefined') window.ASTPico8Runtime = ASTPico8Runtime;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTPico8Runtime, PICO8_PALETTE };
})(typeof window !== 'undefined' ? window : globalThis);
