/**
 * static/player/ast-avm2-vm.js
 *
 * St Joseph's Educational Media Suite — Pure-SVG ActionScript 3 (AVM2 / DoABC) Micro-VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency, lazy-loaded ActionScript 3 bytecode interpreter and pure W3C SVG
 * Flash DisplayList + Web Audio runtime:
 *   - Binary ABC parser (u30/s24/s32/d64, ConstantPool, Multinames, Traits, Scripts)
 *   - Stack + Register + Scope-Chain AVM2 bytecode executor with strict instruction budget
 *   - Built-in Flash packages: flash.events (backed by shared ASTEventDispatcher),
 *     flash.display (Stage, Sprite, MovieClip, Shape, Graphics, SimpleButton),
 *     flash.text (TextField, TextFormat), flash.geom (Point, Rectangle, ColorTransform),
 *     flash.filters (Blur/Glow/DropShadow/ColorMatrix -> SVG <filter>),
 *     flash.media (Sound, SoundChannel, SoundTransform -> Web Audio PCM/ADPCM/MP3),
 *     flash.utils (Timer, getTimer, Dictionary, getDefinitionByName), flash.ui.Keyboard
 *   - 100% decoupled universal input subscription via engine.gestures.registerMediaInputSink()
 *   - Hybrid Run-to-Convert pure-SVG & typed-trait snapshot support
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_OPS_PER_CALL = 40000000;
  const MAX_OPS_PER_TICK = 50000000;
  const MAX_CALL_DEPTH = 96;
  const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i;
  const _EMPTY_ARGS = Object.freeze([]);
  class AVM2ThrownValue {
    constructor(value) { this.value = value; }
  }

  // Fallback EventDispatcher if loaded standalone without ast-event-bus.js
  function getEventBus() {
    if (global.ASTEventBus) return global.ASTEventBus;
    if (typeof window !== 'undefined' && window.ASTEventBus) return window.ASTEventBus;
    if (typeof require === 'function') {
      try {
        return require('./ast-event-bus.js');
      } catch (_) {}
    }
    return null;
  }

  // Optional pure-math co-processor (full inline fallback if absent)
  let _cachedMathsEngine = null;
  let _checkedRequireMaths = false;
  function getMathsEngine() {
    if (_cachedMathsEngine) return _cachedMathsEngine;
    if (global.ASTMathsEngine) {
      _cachedMathsEngine = global.ASTMathsEngine;
      return _cachedMathsEngine;
    }
    if (typeof window !== 'undefined' && window.ASTMathsEngine) {
      _cachedMathsEngine = window.ASTMathsEngine;
      return _cachedMathsEngine;
    }
    if (!_checkedRequireMaths && typeof require === 'function') {
      _checkedRequireMaths = true;
      try {
        _cachedMathsEngine = require('./ast-maths-engine.js');
        return _cachedMathsEngine;
      } catch (_) {}
    }
    return null;
  }

  // Pre-allocated zero-GC scratch buffers for AS3 global transform & hitTest queries
  const _as3ChainScratch = [];
  const _as3GtScratch = { x: 0, y: 0, sx: 1, sy: 1 };
  const _as3BoundsScratchA = { x: 0, y: 0, w: 0, h: 0 };
  const _as3BoundsScratchB = { x: 0, y: 0, w: 0, h: 0 };

  class FallbackEvent {
    constructor(type, bubbles, cancelable) {
      this.type = String(type || '');
      this.bubbles = Boolean(bubbles);
      this.cancelable = Boolean(cancelable);
      this.target = null;
      this.currentTarget = null;
      this.eventPhase = 2;
      this._defaultPrevented = false;
      this._stopProp = false;
      this._stopImmediate = false;
    }
    stopPropagation() { this._stopProp = true; }
    stopImmediatePropagation() { this._stopProp = true; this._stopImmediate = true; }
    preventDefault() { if (this.cancelable) this._defaultPrevented = true; }
    isDefaultPrevented() { return this._defaultPrevented; }
    clone() { return new FallbackEvent(this.type, this.bubbles, this.cancelable); }
  }

  class FallbackEventDispatcher {
    constructor(targetOverride) {
      this._eventTarget = targetOverride || this;
      this._astListeners = new Map();
      this._astListenerSeq = 0;
    }
    getEventParent() { return this._eventParent || this.parent || null; }
    addEventListener(type, listener, useCapture, priority) {
      if (!type || typeof listener !== 'function') return;
      const k = String(type);
      const capture = Boolean(useCapture);
      const prio = Number.isFinite(Number(priority)) ? Number(priority) : 0;
      let list = this._astListeners.get(k);
      if (!list) {
        list = [];
        this._astListeners.set(k, list);
      }
      for (let i = 0; i < list.length; i++) {
        if (list[i].fn === listener && list[i].capture === capture) {
          list[i].priority = prio;
          list.sort((a, b) => (b.priority - a.priority) || (a.seq - b.seq));
          return;
        }
      }
      list.push({ fn: listener, capture, priority: prio, seq: ++this._astListenerSeq });
      list.sort((a, b) => (b.priority - a.priority) || (a.seq - b.seq));
    }
    removeEventListener(type, listener, useCapture) {
      if (!type || typeof listener !== 'function') return;
      const k = String(type);
      const capture = Boolean(useCapture);
      const list = this._astListeners.get(k);
      if (!list) return;
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].fn === listener && list[i].capture === capture) {
          list.splice(i, 1);
          break;
        }
      }
      if (list.length === 0) this._astListeners.delete(k);
    }
    hasEventListener(type) {
      const list = this._astListeners.get(String(type || ''));
      return Boolean(list && list.length > 0);
    }
    willTrigger(type) {
      let cur = this;
      const seen = new Set();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        if (typeof cur.hasEventListener === 'function' && cur.hasEventListener(type)) return true;
        cur = typeof cur.getEventParent === 'function' ? cur.getEventParent() : null;
      }
      return false;
    }
    _invokePhase(ev, captureOnly) {
      const list = this._astListeners.get(ev.type);
      if (!list || list.length === 0) return;
      const snapshot = list.slice();
      for (let i = 0; i < snapshot.length; i++) {
        if (snapshot[i].capture !== captureOnly) continue;
        snapshot[i].fn.call(this._eventTarget, ev);
        if (ev._stopImmediate) return;
      }
    }
    dispatchEvent(ev) {
      if (!ev || !ev.type) return false;
      ev.target = this._eventTarget;
      ev._stopProp = false;
      ev._stopImmediate = false;
      const ancestors = [];
      const seen = new Set([this]);
      let cur = typeof this.getEventParent === 'function' ? this.getEventParent() : null;
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        ancestors.push(cur);
        cur = typeof cur.getEventParent === 'function' ? cur.getEventParent() : null;
      }
      // 1. Capture phase (top ancestor down)
      ev.eventPhase = 1;
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const a = ancestors[i];
        ev.currentTarget = a._eventTarget || a;
        if (typeof a._invokePhase === 'function') a._invokePhase(ev, true);
        if (ev._stopProp) return !ev.isDefaultPrevented();
      }
      // 2. Target phase
      ev.eventPhase = 2;
      ev.currentTarget = this._eventTarget;
      this._invokePhase(ev, false);
      if (ev._stopProp) return !ev.isDefaultPrevented();
      // 3. Bubble phase (parent up)
      if (ev.bubbles) {
        ev.eventPhase = 3;
        for (let i = 0; i < ancestors.length; i++) {
          const a = ancestors[i];
          ev.currentTarget = a._eventTarget || a;
          if (typeof a._invokePhase === 'function') a._invokePhase(ev, false);
          if (ev._stopProp) break;
        }
      }
      return !ev.isDefaultPrevented();
    }
    removeAllEventListeners() { this._astListeners.clear(); }
  }

  function resolveBaseEvent() {
    const bus = getEventBus();
    return (bus && bus.ASTEvent) || FallbackEvent;
  }

  function resolveBaseDispatcher() {
    const bus = getEventBus();
    return (bus && bus.ASTEventDispatcher) || FallbackEventDispatcher;
  }

  function createTraitRegistry() {
    const bus = getEventBus();
    if (bus && bus.ASTTraitRegistry) return new bus.ASTTraitRegistry();
    const map = new Map();
    return {
      register(bp) { if (bp && bp.name) map.set(bp.name, bp); return bp; },
      get(n) { return map.get(n) || null; },
      has(n) { return map.has(n); },
      list() { return Array.from(map.values()); },
      clear() { map.clear(); },
      summarizeForDistiller() { return Array.from(map.values()); },
    };
  }

  // ---------------------------------------------------------------------------
  // Binary / Base64 / UTF-8 Utilities
  // ---------------------------------------------------------------------------
  function base64ToBytes(b64) {
    if (!b64 || typeof b64 !== 'string') return new Uint8Array(0);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      const buf = Buffer.from(b64, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function base64ToUtf8(b64) {
    const bytes = base64ToBytes(b64);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  function bytesToBase64(bytes) {
    if (!bytes || !bytes.length) return '';
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    }
    if (typeof btoa === 'function') {
      let bin = '';
      const chunk = 8192;
      for (let i = 0; i < bytes.length; i += chunk) {
        const end = Math.min(bytes.length, i + chunk);
        let sub = '';
        for (let j = i; j < end; j++) sub += String.fromCharCode(bytes[j]);
        bin += sub;
      }
      return btoa(bin);
    }
    return '';
  }

  // Pure-JS uncompressed PNG encoder (ZERO <canvas>, ZERO external deps) for AS3 BitmapData -> SVG <image>
  let _pngCrcTable = null;
  function pngCrc32(buf, start, len) {
    if (!_pngCrcTable) {
      _pngCrcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        _pngCrcTable[n] = c >>> 0;
      }
    }
    let crc = 0xffffffff;
    const end = start + len;
    for (let i = start; i < end; i++) {
      crc = _pngCrcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function encodeRgbaToPngDataUrl(width, height, argbPixels, solidArgb) {
    const w = Math.max(1, width | 0);
    const h = Math.max(1, height | 0);
    const rowBytes = 1 + w * 4;
    const rawLen = rowBytes * h;
    const maxBlock = 65535;
    const numBlocks = Math.max(1, Math.ceil(rawLen / maxBlock));
    const zlibLen = 2 + rawLen + numBlocks * 5 + 4;
    // PNG: 8 sig + (12+13) IHDR + (12+zlibLen) IDAT + 12 IEND
    const totalLen = 8 + 25 + 12 + zlibLen + 12;
    const out = new Uint8Array(totalLen);
    const dv = new DataView(out.buffer);
    let p = 0;
    // Signature
    out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], p);
    p += 8;

    const writeChunk = (typeStr, payloadLen, fillFn) => {
      dv.setUint32(p, payloadLen, false);
      p += 4;
      const typeStart = p;
      out[p++] = typeStr.charCodeAt(0);
      out[p++] = typeStr.charCodeAt(1);
      out[p++] = typeStr.charCodeAt(2);
      out[p++] = typeStr.charCodeAt(3);
      fillFn(p);
      p += payloadLen;
      dv.setUint32(p, pngCrc32(out, typeStart, 4 + payloadLen), false);
      p += 4;
    };

    // IHDR
    writeChunk('IHDR', 13, (off) => {
      dv.setUint32(off, w, false);
      dv.setUint32(off + 4, h, false);
      out[off + 8] = 8; // bit depth
      out[off + 9] = 6; // RGBA
      out[off + 10] = 0;
      out[off + 11] = 0;
      out[off + 12] = 0;
    });

    // IDAT (stored DEFLATE inside zlib stream)
    writeChunk('IDAT', zlibLen, (off) => {
      let q = off;
      out[q++] = 0x78;
      out[q++] = 0x01;
      let s1 = 1;
      let s2 = 0;
      const sr = (solidArgb >>> 16) & 0xff;
      const sg = (solidArgb >>> 8) & 0xff;
      const sb = solidArgb & 0xff;
      const sa = (solidArgb >>> 24) & 0xff;

      let rawCursor = 0;
      let y = 0;
      let x = -1; // -1 = filter byte for row y
      while (rawCursor < rawLen) {
        const chunkLen = Math.min(maxBlock, rawLen - rawCursor);
        const isLast = rawCursor + chunkLen >= rawLen ? 1 : 0;
        out[q++] = isLast;
        out[q++] = chunkLen & 0xff;
        out[q++] = (chunkLen >>> 8) & 0xff;
        const nlen = (~chunkLen) & 0xffff;
        out[q++] = nlen & 0xff;
        out[q++] = (nlen >>> 8) & 0xff;

        let written = 0;
        while (written < chunkLen) {
          if (x < 0) {
            out[q++] = 0; // filter None
            s1 = (s1 + 0) % 65521;
            s2 = (s2 + s1) % 65521;
            x = 0;
            written++;
          } else {
            const avail = chunkLen - written;
            const pxLeft = w - x;
            const pxThis = Math.min(pxLeft, avail >> 2);
            if (pxThis > 0) {
              let rowBase = y * w + x;
              for (let k = 0; k < pxThis; k++) {
                let r, g, b, a;
                if (argbPixels) {
                  const c = argbPixels[rowBase + k] >>> 0;
                  a = (c >>> 24) & 0xff;
                  r = (c >>> 16) & 0xff;
                  g = (c >>> 8) & 0xff;
                  b = c & 0xff;
                } else {
                  r = sr; g = sg; b = sb; a = sa;
                }
                out[q++] = r; s1 += r; s2 += s1;
                out[q++] = g; s1 += g; s2 += s1;
                out[q++] = b; s1 += b; s2 += s1;
                out[q++] = a; s1 += a; s2 += s1;
                if ((k & 511) === 511) { s1 %= 65521; s2 %= 65521; }
              }
              s1 %= 65521;
              s2 %= 65521;
              x += pxThis;
              written += pxThis * 4;
              if (x >= w) { x = -1; y++; }
            } else {
              // Edge case: split across 65535-byte stored block boundary mid-pixel
              const c = argbPixels ? (argbPixels[y * w + x] >>> 0) : (solidArgb >>> 0);
              const bytes4 = [(c >>> 16) & 0xff, (c >>> 8) & 0xff, c & 0xff, (c >>> 24) & 0xff];
              const offsetInRow = (rawCursor + written) % rowBytes;
              const compIdx = (offsetInRow - 1) & 3;
              const bv = bytes4[compIdx];
              out[q++] = bv;
              s1 = (s1 + bv) % 65521;
              s2 = (s2 + s1) % 65521;
              written++;
              if (compIdx === 3) {
                x++;
                if (x >= w) { x = -1; y++; }
              }
            }
          }
        }
        rawCursor += chunkLen;
      }
      dv.setUint32(q, (((s2 % 65521) << 16) | (s1 % 65521)) >>> 0, false);
    });

    // IEND
    writeChunk('IEND', 0, () => {});
    return `data:image/png;base64,${bytesToBase64(out)}`;
  }

  function sniffImageBytes(bytes) {
    if (!bytes || bytes.length < 10) return null;
    // PNG: 89 50 4E 47 0D 0A 1A 0A + IHDR
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes.length >= 24) {
      const w = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
      const h = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
      return { mime: 'image/png', width: w || 1, height: h || 1, dataUrl: `data:image/png;base64,${bytesToBase64(bytes)}` };
    }
    // GIF: GIF87a / GIF89a
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
      const w = bytes[6] | (bytes[7] << 8);
      const h = bytes[8] | (bytes[9] << 8);
      return { mime: 'image/gif', width: w || 1, height: h || 1, dataUrl: `data:image/gif;base64,${bytesToBase64(bytes)}` };
    }
    // JPEG: FF D8
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let w = 1, h = 1;
      let i = 2;
      while (i + 8 < bytes.length) {
        if (bytes[i] !== 0xff) { i++; continue; }
        const marker = bytes[i + 1];
        i += 2;
        if (marker === 0xd9 || marker === 0xda) break;
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
        if (i + 2 > bytes.length) break;
        const segLen = (bytes[i] << 8) | bytes[i + 1];
        if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb)) {
          if (i + 7 < bytes.length) {
            h = (bytes[i + 3] << 8) | bytes[i + 4];
            w = (bytes[i + 5] << 8) | bytes[i + 6];
          }
          break;
        }
        i += Math.max(2, segLen);
      }
      return { mime: 'image/jpeg', width: w || 1, height: h || 1, dataUrl: `data:image/jpeg;base64,${bytesToBase64(bytes)}` };
    }
    // WebP: RIFF....WEBP
    if (bytes.length >= 30 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
      let w = 1, h = 1;
      if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58) {
        w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
        h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      } else if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x20) {
        w = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
        h = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
      }
      return { mime: 'image/webp', width: w || 1, height: h || 1, dataUrl: `data:image/webp;base64,${bytesToBase64(bytes)}` };
    }
    return null;
  }

  function hexFromRgbInt(c) {
    const v = (Number(c) || 0) & 0xffffff;
    return '#' + v.toString(16).padStart(6, '0');
  }

  function clampNum(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : n > hi ? hi : n;
  }

  function fmtN(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) < 1e-6) return '0';
    return String(Number(n.toFixed(3)));
  }

  // ---------------------------------------------------------------------------
  // 1. Strict Bounds-Checked ABC Binary Parser (AVM2 Spec v46.16)
  // ---------------------------------------------------------------------------
  class AbcReader {
    constructor(bytes) {
      this.bytes = bytes;
      this.len = bytes ? bytes.length : 0;
      this.pos = 0;
      this._dv = bytes && bytes.length ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength) : null;
    }

    eof() {
      return this.pos >= this.len;
    }

    readU8() {
      if (this.pos >= this.len) return 0;
      return this.bytes[this.pos++];
    }

    readS8() {
      const b = this.readU8();
      return b & 0x80 ? b - 256 : b;
    }

    readU16() {
      if (this.pos + 2 > this.len) {
        this.pos = this.len;
        return 0;
      }
      const v = this.bytes[this.pos] | (this.bytes[this.pos + 1] << 8);
      this.pos += 2;
      return v;
    }

    readS24() {
      if (this.pos + 3 > this.len) {
        this.pos = this.len;
        return 0;
      }
      let v =
        this.bytes[this.pos] |
        (this.bytes[this.pos + 1] << 8) |
        (this.bytes[this.pos + 2] << 16);
      this.pos += 3;
      if (v & 0x800000) v |= ~0xffffff;
      return v;
    }

    readU30() {
      let res = 0;
      let shift = 0;
      for (let i = 0; i < 5; i++) {
        if (this.pos >= this.len) return res >>> 0;
        const b = this.bytes[this.pos++];
        res |= (b & 0x7f) << shift;
        if ((b & 0x80) === 0) break;
        shift += 7;
      }
      return res >>> 0;
    }

    readU32() {
      return this.readU30() >>> 0;
    }

    readS32() {
      let res = 0;
      let shift = 0;
      let b = 0;
      for (let i = 0; i < 5; i++) {
        if (this.pos >= this.len) break;
        b = this.bytes[this.pos++];
        res |= (b & 0x7f) << shift;
        shift += 7;
        if ((b & 0x80) === 0) {
          if (shift < 32 && (b & 0x40)) {
            res |= -(1 << shift);
          }
          break;
        }
      }
      return res | 0;
    }

    readD64() {
      if (!this._dv || this.pos + 8 > this.len) {
        this.pos = this.len;
        return NaN;
      }
      const v = this._dv.getFloat64(this.pos, true);
      this.pos += 8;
      return v;
    }

    readBytes(n) {
      const safe = Math.min(Math.max(0, n), this.len - this.pos);
      const out = this.bytes.subarray(this.pos, this.pos + safe);
      this.pos += safe;
      return out;
    }

    readUtf8(n) {
      const slice = this.readBytes(n);
      if (typeof TextDecoder !== 'undefined') {
        return new TextDecoder('utf-8', { fatal: false }).decode(slice);
      }
      let s = '';
      for (let i = 0; i < slice.length; i++) s += String.fromCharCode(slice[i]);
      return s;
    }
  }

  function parseTraits(r, cpool) {
    const count = Math.min(r.readU30(), 4096);
    const traits = [];
    for (let i = 0; i < count && !r.eof(); i++) {
      const nameIdx = r.readU30();
      const kindByte = r.readU8();
      const kind = kindByte & 0x0f;
      const attrs = (kindByte >> 4) & 0x0f;
      const mn = cpool.multinames[nameIdx] || { name: '', qname: '', ns: '', nsKind: 0 };
      const trait = {
        nameIdx,
        name: mn.name || '',
        qname: mn.qname || mn.name || '',
        ns: mn.ns || '',
        nsKind: mn.nsKind || 0,
        isPrivate: mn.nsKind === 0x05,
        kind,
        attrs,
        slotId: 0,
        typeIdx: 0,
        typeName: '*',
        vindex: 0,
        vkind: 0,
        dispId: 0,
        methodIdx: 0,
        classIdx: 0,
      };
      if (kind === 0 || kind === 6) {
        // Trait_Slot (0) / Trait_Const (6)
        trait.slotId = r.readU30();
        trait.typeIdx = r.readU30();
        trait.typeName = (cpool.multinames[trait.typeIdx] && cpool.multinames[trait.typeIdx].qname) || '*';
        trait.vindex = r.readU30();
        if (trait.vindex !== 0) trait.vkind = r.readU8();
      } else if (kind === 1 || kind === 2 || kind === 3) {
        // Method (1) / Getter (2) / Setter (3)
        trait.dispId = r.readU30();
        trait.methodIdx = r.readU30();
      } else if (kind === 4) {
        // Class (4)
        trait.slotId = r.readU30();
        trait.classIdx = r.readU30();
      } else if (kind === 5) {
        // Function (5)
        trait.slotId = r.readU30();
        trait.methodIdx = r.readU30();
      }
      if (attrs & 0x04) {
        const metaCount = Math.min(r.readU30(), 128);
        for (let m = 0; m < metaCount && !r.eof(); m++) r.readU30();
      }
      traits.push(trait);
    }
    return traits;
  }

  function resolveConstantValue(cpool, vindex, vkind) {
    if (!vindex) return undefined;
    switch (vkind) {
      case 0x03: return cpool.ints[vindex] | 0;
      case 0x04: return cpool.uints[vindex] >>> 0;
      case 0x06: return cpool.doubles[vindex];
      case 0x01: return cpool.strings[vindex] || '';
      case 0x0b: return true;
      case 0x0a: return false;
      case 0x0c: return null;
      case 0x00: return undefined;
      default: return undefined;
    }
  }

  function parseAbcFile(bytes, blockName) {
    const r = new AbcReader(bytes);
    const minor = r.readU16();
    const major = r.readU16();
    if (major < 46 || major > 47) {
      throw new Error(`Unsupported ABC version ${major}.${minor}`);
    }

    // Constant Pool
    const ints = [0];
    const intCount = Math.min(r.readU30(), 65536);
    for (let i = 1; i < intCount && !r.eof(); i++) ints.push(r.readS32());

    const uints = [0];
    const uintCount = Math.min(r.readU30(), 65536);
    for (let i = 1; i < uintCount && !r.eof(); i++) uints.push(r.readU32());

    const doubles = [NaN];
    const dblCount = Math.min(r.readU30(), 65536);
    for (let i = 1; i < dblCount && !r.eof(); i++) doubles.push(r.readD64());

    const strings = [''];
    const strCount = Math.min(r.readU30(), 131072);
    for (let i = 1; i < strCount && !r.eof(); i++) {
      strings.push(r.readUtf8(r.readU30()));
    }

    const namespaces = [{ kind: 0, name: '' }];
    const nsCount = Math.min(r.readU30(), 65536);
    for (let i = 1; i < nsCount && !r.eof(); i++) {
      const kind = r.readU8();
      const nameIdx = r.readU30();
      namespaces.push({ kind, name: strings[nameIdx] || '' });
    }

    const nsSets = [[]];
    const nsSetCount = Math.min(r.readU30(), 65536);
    for (let i = 1; i < nsSetCount && !r.eof(); i++) {
      const cnt = Math.min(r.readU30(), 256);
      const set = [];
      for (let j = 0; j < cnt && !r.eof(); j++) {
        const nsIdx = r.readU30();
        set.push(namespaces[nsIdx] || { kind: 0, name: '' });
      }
      nsSets.push(set);
    }

    const multinames = [{ kind: 0, ns: '', nsKind: 0, isPrivate: false, isAttr: false, name: '*', qname: '*', isRuntimeName: false, isRuntimeNs: false }];
    const mnCount = Math.min(r.readU30(), 131072);
    for (let i = 1; i < mnCount && !r.eof(); i++) {
      const kind = r.readU8();
      const isAttr = kind === 0x0d || kind === 0x0e || kind === 0x10 || kind === 0x12 || kind === 0x1c;
      if (kind === 0x07 || kind === 0x0d) {
        const nsIdx = r.readU30();
        const nameIdx = r.readU30();
        const nsObj = namespaces[nsIdx] || { kind: 0, name: '' };
        const ns = nsObj.name || '';
        const nsKind = nsObj.kind || 0;
        const name = strings[nameIdx] || '';
        multinames.push({
          kind,
          ns,
          nsKind,
          isPrivate: nsKind === 0x05,
          isAttr,
          name,
          qname: ns ? `${ns}.${name}` : name,
          isRuntimeName: false,
          isRuntimeNs: false,
        });
      } else if (kind === 0x0f || kind === 0x10) {
        const nameIdx = r.readU30();
        const name = strings[nameIdx] || '';
        multinames.push({ kind, ns: '', nsKind: 0, isPrivate: false, isAttr, name, qname: name, isRuntimeName: false, isRuntimeNs: true });
      } else if (kind === 0x11 || kind === 0x12) {
        multinames.push({ kind, ns: '', nsKind: 0, isPrivate: false, isAttr, name: '', qname: '*', isRuntimeName: true, isRuntimeNs: true });
      } else if (kind === 0x09 || kind === 0x0e) {
        const nameIdx = r.readU30();
        const nsSetIdx = r.readU30();
        const name = strings[nameIdx] || '';
        const nsSet = nsSets[nsSetIdx] || [];
        const firstNamed = nsSet.find((n) => n && n.name);
        const firstNs = firstNamed ? firstNamed.name : '';
        const hasPriv = nsSet.some((n) => n && n.kind === 0x05);
        const nsKind = nsSet.length === 1 && nsSet[0] ? (nsSet[0].kind || 0) : (hasPriv ? 0x05 : 0);
        multinames.push({
          kind,
          ns: firstNs,
          nsKind,
          isPrivate: hasPriv,
          isAttr,
          nsSet,
          name,
          qname: firstNs ? `${firstNs}.${name}` : name,
          isRuntimeName: false,
          isRuntimeNs: false,
        });
      } else if (kind === 0x1b || kind === 0x1c) {
        const nsSetIdx = r.readU30();
        multinames.push({
          kind,
          ns: '',
          isAttr,
          nsSet: nsSets[nsSetIdx] || [],
          name: '',
          qname: '*',
          isRuntimeName: true,
          isRuntimeNs: false,
        });
      } else if (kind === 0x1d) {
        const qnIdx = r.readU30();
        const paramCount = Math.min(r.readU30(), 16);
        const params = [];
        for (let p = 0; p < paramCount && !r.eof(); p++) params.push(r.readU30());
        const base = multinames[qnIdx] || { name: 'Vector', qname: 'Vector' };
        multinames.push({
          kind,
          ns: base.ns || '',
          name: base.name,
          qname: base.qname,
          params,
          isRuntimeName: false,
          isRuntimeNs: false,
        });
      } else {
        multinames.push({ kind, ns: '', name: '', qname: '*', isRuntimeName: false, isRuntimeNs: false });
      }
    }

    const cpool = { ints, uints, doubles, strings, namespaces, nsSets, multinames };

    // method_info
    const methods = [];
    const methodCount = Math.min(r.readU30(), 65536);
    for (let i = 0; i < methodCount && !r.eof(); i++) {
      const paramCount = Math.min(r.readU30(), 256);
      const returnTypeIdx = r.readU30();
      const paramTypes = [];
      for (let p = 0; p < paramCount && !r.eof(); p++) paramTypes.push(r.readU30());
      const nameIdx = r.readU30();
      const flags = r.readU8();
      const optionals = [];
      if (flags & 0x08) {
        const optCount = Math.min(r.readU30(), 256);
        for (let o = 0; o < optCount && !r.eof(); o++) {
          const valIdx = r.readU30();
          const valKind = r.readU8();
          optionals.push(resolveConstantValue(cpool, valIdx, valKind));
        }
      }
      if (flags & 0x80) {
        for (let p = 0; p < paramCount && !r.eof(); p++) r.readU30();
      }
      methods.push({
        index: i,
        paramCount,
        returnTypeIdx,
        returnType: (multinames[returnTypeIdx] && multinames[returnTypeIdx].qname) || '*',
        paramTypes,
        name: strings[nameIdx] || '',
        flags,
        optionals,
        body: null,
      });
    }

    // metadata_info
    const metaCount = Math.min(r.readU30(), 65536);
    for (let i = 0; i < metaCount && !r.eof(); i++) {
      r.readU30();
      const itemCount = Math.min(r.readU30(), 1024);
      for (let k = 0; k < itemCount && !r.eof(); k++) {
        r.readU30();
        r.readU30();
      }
    }

    // instance_info & class_info
    const classCount = Math.min(r.readU30(), 4096);
    const instances = [];
    for (let i = 0; i < classCount && !r.eof(); i++) {
      const nameIdx = r.readU30();
      const superIdx = r.readU30();
      const flags = r.readU8();
      const protectedNs = flags & 0x08 ? r.readU30() : 0;
      const ifaceCount = Math.min(r.readU30(), 128);
      const interfaces = [];
      for (let k = 0; k < ifaceCount && !r.eof(); k++) interfaces.push(r.readU30());
      const iinit = r.readU30();
      const traits = parseTraits(r, cpool);
      const nameMn = multinames[nameIdx] || { name: `Class_${i}`, qname: `Class_${i}` };
      const superMn = multinames[superIdx] || { name: 'Object', qname: 'Object' };
      instances.push({
        index: i,
        nameIdx,
        name: nameMn.name,
        qname: nameMn.qname,
        superName: superMn.qname,
        superSimpleName: superMn.name,
        flags,
        protectedNs,
        interfaces,
        iinit,
        traits,
      });
    }

    const classes = [];
    for (let i = 0; i < classCount && !r.eof(); i++) {
      const cinit = r.readU30();
      const traits = parseTraits(r, cpool);
      classes.push({ index: i, cinit, traits });
    }

    // script_info
    const scriptCount = Math.min(r.readU30(), 4096);
    const scripts = [];
    for (let i = 0; i < scriptCount && !r.eof(); i++) {
      const init = r.readU30();
      const traits = parseTraits(r, cpool);
      scripts.push({ index: i, init, traits });
    }

    // method_body_info
    const bodyCount = Math.min(r.readU30(), 65536);
    const bodies = [];
    for (let i = 0; i < bodyCount && !r.eof(); i++) {
      const methodIdx = r.readU30();
      const maxStack = r.readU30();
      const localCount = r.readU30();
      const initScopeDepth = r.readU30();
      const maxScopeDepth = r.readU30();
      const codeLen = r.readU30();
      const code = r.readBytes(codeLen);
      const excCount = Math.min(r.readU30(), 256);
      const exceptions = [];
      for (let e = 0; e < excCount && !r.eof(); e++) {
        exceptions.push({
          from: r.readU30(),
          to: r.readU30(),
          target: r.readU30(),
          excTypeIdx: r.readU30(),
          varNameIdx: r.readU30(),
        });
      }
      const traits = parseTraits(r, cpool);
      const body = {
        methodIdx,
        maxStack,
        localCount,
        initScopeDepth,
        maxScopeDepth,
        code,
        exceptions,
        traits,
      };
      bodies.push(body);
      if (methods[methodIdx]) {
        methods[methodIdx].body = body;
      }
    }

    return {
      name: blockName || 'abc',
      minor,
      major,
      cpool,
      methods,
      instances,
      classes,
      scripts,
      bodies,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Shared Web Audio Engine (PCM / SWF IMA ADPCM / MP3)
  // ---------------------------------------------------------------------------
  const ADPCM_INDEX_TABLE_2 = [-1, 2];
  const ADPCM_INDEX_TABLE_3 = [-1, -1, 2, 4];
  const ADPCM_INDEX_TABLE_4 = [-1, -1, -1, -1, 2, 4, 6, 8];
  const ADPCM_INDEX_TABLE_5 = [-1, -1, -1, -1, -1, -1, -1, -1, 1, 2, 4, 6, 8, 10, 13, 16];
  const ADPCM_STEP_TABLE = [
    7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45,
    50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230,
    253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
    1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327,
    3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487,
    12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
  ];

  function decodeSwfAdpcm(bytes, isStereo, sampleCount) {
    let bitPos = 0;
    const totalBits = bytes.length * 8;
    const readBits = (n) => {
      let v = 0;
      for (let i = 0; i < n; i++) {
        if (bitPos >= totalBits) return v << (n - i);
        const byteIdx = bitPos >> 3;
        const bitIdx = 7 - (bitPos & 7);
        v = (v << 1) | ((bytes[byteIdx] >> bitIdx) & 1);
        bitPos++;
      }
      return v;
    };
    const codeSize = readBits(2) + 2;
    const idxTable =
      codeSize === 2 ? ADPCM_INDEX_TABLE_2
      : codeSize === 3 ? ADPCM_INDEX_TABLE_3
      : codeSize === 4 ? ADPCM_INDEX_TABLE_4
      : ADPCM_INDEX_TABLE_5;
    const channels = isStereo ? 2 : 1;
    const maxSamples = Math.min(Math.max(1, sampleCount || 44100), 44100 * 30);
    const out = Array.from({ length: channels }, () => new Float32Array(maxSamples));
    const signMask = 1 << (codeSize - 1);
    const magMask = signMask - 1;
    let outIdx = 0;

    while (outIdx < maxSamples && bitPos + 22 * channels <= totalBits) {
      const pred = new Int32Array(channels);
      const stepIdx = new Int32Array(channels);
      for (let c = 0; c < channels; c++) {
        let p = readBits(16);
        if (p & 0x8000) p -= 0x10000;
        pred[c] = p;
        stepIdx[c] = Math.min(88, readBits(6));
        out[c][outIdx] = pred[c] / 32768;
      }
      outIdx++;
      for (let s = 1; s < 4096 && outIdx < maxSamples && bitPos + codeSize * channels <= totalBits; s++) {
        for (let c = 0; c < channels; c++) {
          const delta = readBits(codeSize);
          const step = ADPCM_STEP_TABLE[stepIdx[c]];
          let diff = step >> (codeSize - 1);
          for (let b = 0; b < codeSize - 1; b++) {
            if (delta & (1 << b)) diff += step >> (codeSize - 2 - b);
          }
          pred[c] = clampNum(delta & signMask ? pred[c] - diff : pred[c] + diff, -32768, 32767);
          stepIdx[c] = clampNum(stepIdx[c] + idxTable[delta & magMask], 0, 88);
          out[c][outIdx] = pred[c] / 32768;
        }
        outIdx++;
      }
    }
    return out.map((ch) => ch.subarray(0, outIdx));
  }

  class AVM2SoundEngine {
    constructor(soundMap) {
      this._defs = soundMap || {};
      this._ctx = null;
      this._decoded = new Map();
      this._activeSources = new Set();
      this._soundLog = [];
      this.muted = false;
    }

    _ensureCtx() {
      if (this._ctx) return this._ctx;
      const AudioCtx = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) || null;
      if (!AudioCtx) return null;
      try {
        this._ctx = new AudioCtx();
      } catch (_) {
        this._ctx = null;
      }
      return this._ctx;
    }

    _decodeDef(id, ctx) {
      if (this._decoded.has(id)) return this._decoded.get(id);
      const def = this._defs[id];
      if (!def || !def.b64) return null;
      const bytes = base64ToBytes(def.b64);
      const rate = def.rate || 22050;
      const channels = def.st ? 2 : 1;

      if (def.fmt === 2) {
        // MP3: async decodeAudioData
        const p = ctx
          .decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
          .then((buf) => {
            this._decoded.set(id, buf);
            return buf;
          })
          .catch(() => null);
        this._decoded.set(id, p);
        return p;
      }

      if (def.fmt === 1) {
        const chData = decodeSwfAdpcm(bytes, Boolean(def.st), def.sc);
        if (!chData.length || chData[0].length === 0) return null;
        const buf = ctx.createBuffer(channels, chData[0].length, rate);
        for (let c = 0; c < channels; c++) buf.copyToChannel(chData[c], c);
        this._decoded.set(id, buf);
        return buf;
      }

      // Uncompressed PCM (fmt 0 or 3)
      const bps = def.s16 ? 2 : 1;
      const frameBytes = bps * channels;
      const frames = Math.floor(bytes.length / frameBytes);
      if (frames <= 0) return null;
      const buf = ctx.createBuffer(channels, frames, rate);
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      for (let c = 0; c < channels; c++) {
        const dst = buf.getChannelData(c);
        for (let i = 0; i < frames; i++) {
          const off = i * frameBytes + c * bps;
          if (def.s16) {
            dst[i] = dv.getInt16(off, true) / 32768;
          } else {
            dst[i] = (bytes[off] - 128) / 128;
          }
        }
      }
      this._decoded.set(id, buf);
      return buf;
    }

    playSound(id, startTimeMs, loops, soundTransform, onComplete) {
      const def = this._defs[id];
      const vol = soundTransform ? clampNum(soundTransform.volume, 0, 2) : 1;
      const pan = soundTransform ? clampNum(soundTransform.pan, -1, 1) : 0;
      const entry = {
        id: Number(id) || 0,
        startTime: Number(startTimeMs) || 0,
        loops: Math.max(0, Number(loops) || 0),
        volume: vol,
        pan,
        t: Date.now(),
      };
      this._soundLog.push(entry);
      if (this._soundLog.length > 128) this._soundLog.shift();

      let stopped = false;
      let activeSrc = null;
      let gainNode = null;
      let panNode = null;

      const handle = {
        stop: () => {
          stopped = true;
          if (activeSrc) {
            try { activeSrc.stop(); } catch (_) {}
            this._activeSources.delete(activeSrc);
            activeSrc = null;
          }
        },
        setTransform: (tr) => {
          if (!tr) return;
          if (gainNode) gainNode.gain.value = this.muted ? 0 : clampNum(tr.volume, 0, 2);
          if (panNode && 'pan' in panNode) panNode.pan.value = clampNum(tr.pan, -1, 1);
        },
      };

      if (!def || this.muted) return handle;
      const ctx = this._ensureCtx();
      if (!ctx) return handle;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { ctx.resume(); } catch (_) {}
      }

      const startBuffer = (audioBuf) => {
        if (!audioBuf || stopped) return;
        try {
          const src = ctx.createBufferSource();
          src.buffer = audioBuf;
          src.loop = (Number(loops) || 0) > 0;
          gainNode = ctx.createGain();
          gainNode.gain.value = this.muted ? 0 : vol;
          if (typeof ctx.createStereoPanner === 'function') {
            panNode = ctx.createStereoPanner();
            panNode.pan.value = pan;
            src.connect(panNode);
            panNode.connect(gainNode);
          } else {
            src.connect(gainNode);
          }
          gainNode.connect(ctx.destination);
          src.onended = () => {
            this._activeSources.delete(src);
            if (!stopped && typeof onComplete === 'function') onComplete();
          };
          this._activeSources.add(src);
          activeSrc = src;
          src.start(0, Math.max(0, (Number(startTimeMs) || 0) / 1000));
        } catch (_) {}
      };

      const decoded = this._decodeDef(id, ctx);
      if (decoded && typeof decoded.then === 'function') {
        decoded.then(startBuffer);
      } else if (decoded) {
        startBuffer(decoded);
      }
      return handle;
    }

    stopAll() {
      this._activeSources.forEach((src) => {
        try { src.stop(); } catch (_) {}
      });
      this._activeSources.clear();
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Pure-SVG Flash Package Shims (flash.events / display / geom / filters / text / media / utils)
  // ---------------------------------------------------------------------------
  const BaseEvent = resolveBaseEvent();
  const BaseDispatcher = resolveBaseDispatcher();

  class AS3Event extends BaseEvent {
    constructor(type, bubbles, cancelable) {
      super(type, Boolean(bubbles), Boolean(cancelable));
    }
    clone() {
      return new AS3Event(this.type, this.bubbles, this.cancelable);
    }
  }
  AS3Event.ENTER_FRAME = 'enterFrame';
  AS3Event.ADDED = 'added';
  AS3Event.ADDED_TO_STAGE = 'addedToStage';
  AS3Event.REMOVED = 'removed';
  AS3Event.REMOVED_FROM_STAGE = 'removedFromStage';
  AS3Event.COMPLETE = 'complete';
  AS3Event.CHANGE = 'change';
  AS3Event.RESIZE = 'resize';
  AS3Event.SOUND_COMPLETE = 'soundComplete';
  AS3Event.ACTIVATE = 'activate';
  AS3Event.DEACTIVATE = 'deactivate';
  AS3Event.OPEN = 'open';
  AS3Event.INIT = 'init';
  AS3Event.UNLOAD = 'unload';
  AS3Event.RENDER = 'render';
  AS3Event.FRAME_CONSTRUCTED = 'frameConstructed';
  AS3Event.EXIT_FRAME = 'exitFrame';
  AS3Event.SELECT = 'select';
  AS3Event.CANCEL = 'cancel';
  AS3Event.CLOSE = 'close';
  AS3Event.CONNECT = 'connect';
  AS3Event.MOUSE_LEAVE = 'mouseLeave';

  class AS3MouseEvent extends AS3Event {
    constructor(type, bubbles, cancelable, localX, localY, stageX, stageY, delta) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.localX = Number(localX) || 0;
      this.localY = Number(localY) || 0;
      this.stageX = Number(stageX) || 0;
      this.stageY = Number(stageY) || 0;
      this.delta = Number(delta) || 0;
      this.buttonDown = false;
      this.ctrlKey = false;
      this.shiftKey = false;
      this.altKey = false;
    }
    clone() {
      return new AS3MouseEvent(this.type, this.bubbles, this.cancelable, this.localX, this.localY, this.stageX, this.stageY, this.delta);
    }
  }
  AS3MouseEvent.CLICK = 'click';
  AS3MouseEvent.DOUBLE_CLICK = 'doubleClick';
  AS3MouseEvent.MOUSE_DOWN = 'mouseDown';
  AS3MouseEvent.MOUSE_UP = 'mouseUp';
  AS3MouseEvent.MOUSE_MOVE = 'mouseMove';
  AS3MouseEvent.MOUSE_OVER = 'mouseOver';
  AS3MouseEvent.MOUSE_OUT = 'mouseOut';
  AS3MouseEvent.ROLL_OVER = 'rollOver';
  AS3MouseEvent.ROLL_OUT = 'rollOut';
  AS3MouseEvent.MOUSE_WHEEL = 'mouseWheel';

  class AS3KeyboardEvent extends AS3Event {
    constructor(type, bubbles, cancelable, charCodeValue, keyCodeValue) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.charCode = Number(charCodeValue) || 0;
      this.keyCode = Number(keyCodeValue) || 0;
      this.keyLocation = 0;
      this.ctrlKey = false;
      this.altKey = false;
      this.shiftKey = false;
    }
    clone() {
      return new AS3KeyboardEvent(this.type, this.bubbles, this.cancelable, this.charCode, this.keyCode);
    }
  }
  AS3KeyboardEvent.KEY_DOWN = 'keyDown';
  AS3KeyboardEvent.KEY_UP = 'keyUp';

  class AS3TimerEvent extends AS3Event {
    constructor(type, bubbles, cancelable) {
      super(type, Boolean(bubbles), Boolean(cancelable));
    }
    updateAfterEvent() {}
    clone() {
      return new AS3TimerEvent(this.type, this.bubbles, this.cancelable);
    }
  }
  AS3TimerEvent.TIMER = 'timer';
  AS3TimerEvent.TIMER_COMPLETE = 'timerComplete';

  class AS3FocusEvent extends AS3Event {
    constructor(type, bubbles, cancelable, relatedObject, shiftKey, keyCode) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.relatedObject = relatedObject || null;
      this.shiftKey = Boolean(shiftKey);
      this.keyCode = Number(keyCode) || 0;
    }
    clone() { return new AS3FocusEvent(this.type, this.bubbles, this.cancelable, this.relatedObject, this.shiftKey, this.keyCode); }
  }
  AS3FocusEvent.FOCUS_IN = 'focusIn';
  AS3FocusEvent.FOCUS_OUT = 'focusOut';
  AS3FocusEvent.KEY_FOCUS_CHANGE = 'keyFocusChange';
  AS3FocusEvent.MOUSE_FOCUS_CHANGE = 'mouseFocusChange';

  class AS3ProgressEvent extends AS3Event {
    constructor(type, bubbles, cancelable, bytesLoaded, bytesTotal) {
      super(type, Boolean(bubbles), Boolean(cancelable));
      this.bytesLoaded = Number(bytesLoaded) || 0;
      this.bytesTotal = Number(bytesTotal) || 0;
    }
    clone() { return new AS3ProgressEvent(this.type, this.bubbles, this.cancelable, this.bytesLoaded, this.bytesTotal); }
  }
  AS3ProgressEvent.PROGRESS = 'progress';
  AS3ProgressEvent.SOCKET_DATA = 'socketData';

  class AS3TextEvent extends AS3Event {
    constructor(type, bubbles, cancelable, text) {
      super(type, Boolean(bubbles), Boolean(cancelable));
      this.text = String(text || '');
    }
    clone() { return new AS3TextEvent(this.type, this.bubbles, this.cancelable, this.text); }
  }
  AS3TextEvent.TEXT_INPUT = 'textInput';
  AS3TextEvent.LINK = 'link';

  class AS3ErrorEvent extends AS3TextEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type, bubbles, cancelable, text);
      this.errorID = Number(id) || 0;
    }
    clone() { return new AS3ErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3ErrorEvent.ERROR = 'error';

  class AS3IOErrorEvent extends AS3ErrorEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type || 'ioError', bubbles, cancelable, text, id);
    }
    clone() { return new AS3IOErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3IOErrorEvent.IO_ERROR = 'ioError';

  class AS3SecurityErrorEvent extends AS3ErrorEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type || 'securityError', bubbles, cancelable, text, id);
    }
    clone() { return new AS3SecurityErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3SecurityErrorEvent.SECURITY_ERROR = 'securityError';

  class AS3Vector3D {
    constructor(x, y, z, w) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      this.z = Number(z) || 0;
      this.w = Number(w) || 0;
    }
    get lengthSquared() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    get length() { return Math.sqrt(this.lengthSquared); }
    clone() { return new AS3Vector3D(this.x, this.y, this.z, this.w); }
    add(a) { return new AS3Vector3D(this.x + (a ? a.x : 0), this.y + (a ? a.y : 0), this.z + (a ? a.z : 0), 0); }
    subtract(a) { return new AS3Vector3D(this.x - (a ? a.x : 0), this.y - (a ? a.y : 0), this.z - (a ? a.z : 0), 0); }
    dotProduct(a) { return a ? (this.x * a.x + this.y * a.y + this.z * a.z) : 0; }
    crossProduct(a) {
      if (!a) return new AS3Vector3D();
      return new AS3Vector3D(this.y * a.z - this.z * a.y, this.z * a.x - this.x * a.z, this.x * a.y - this.y * a.x, 1);
    }
    normalize() {
      const len = this.length;
      if (len > 1e-12) { this.x /= len; this.y /= len; this.z /= len; }
      return len;
    }
    scaleBy(s) { const k = Number(s) || 0; this.x *= k; this.y *= k; this.z *= k; }
    negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; }
    equals(o, allFour) { return Boolean(o && this.x === o.x && this.y === o.y && this.z === o.z && (!allFour || this.w === o.w)); }
    static distance(a, b) { return Math.hypot((a ? a.x : 0) - (b ? b.x : 0), (a ? a.y : 0) - (b ? b.y : 0), (a ? a.z : 0) - (b ? b.z : 0)); }
    static angleBetween(a, b) {
      if (!a || !b) return 0;
      const denom = a.length * b.length;
      if (!denom) return 0;
      return Math.acos(clampNum(a.dotProduct(b) / denom, -1, 1));
    }
  }
  AS3Vector3D.X_AXIS = new AS3Vector3D(1, 0, 0, 0);
  AS3Vector3D.Y_AXIS = new AS3Vector3D(0, 1, 0, 0);
  AS3Vector3D.Z_AXIS = new AS3Vector3D(0, 0, 1, 0);

  class AS3Matrix3D {
    constructor(v) {
      this.rawData = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      if (v && v.length >= 16) {
        for (let i = 0; i < 16; i++) this.rawData[i] = Number(v[i]) || 0;
      }
    }
    identity() {
      this.rawData.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    }
    clone() { return new AS3Matrix3D(this.rawData); }
    appendTranslation(x, y, z) {
      this.rawData[12] += Number(x) || 0;
      this.rawData[13] += Number(y) || 0;
      this.rawData[14] += Number(z) || 0;
    }
    appendScale(sx, sy, sz) {
      const a = Number(sx) || 0, b = Number(sy) || 0, c = Number(sz) || 0;
      for (let i = 0; i < 4; i++) {
        this.rawData[i * 4] *= a;
        this.rawData[i * 4 + 1] *= b;
        this.rawData[i * 4 + 2] *= c;
      }
    }
    transformVector(v) {
      const m = this.rawData;
      const x = v ? v.x : 0, y = v ? v.y : 0, z = v ? v.z : 0;
      return new AS3Vector3D(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
        m[3] * x + m[7] * y + m[11] * z + m[15]
      );
    }
    deltaTransformVector(v) {
      const m = this.rawData;
      const x = v ? v.x : 0, y = v ? v.y : 0, z = v ? v.z : 0;
      return new AS3Vector3D(
        m[0] * x + m[4] * y + m[8] * z,
        m[1] * x + m[5] * y + m[9] * z,
        m[2] * x + m[6] * y + m[10] * z,
        0
      );
    }
  }

  class AS3Point {
    constructor(x, y) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
    }
    get length() { return Math.hypot(this.x, this.y); }
    clone() { return new AS3Point(this.x, this.y); }
    offset(dx, dy) { this.x += Number(dx) || 0; this.y += Number(dy) || 0; }
    add(v) { return new AS3Point(this.x + (v ? v.x : 0), this.y + (v ? v.y : 0)); }
    subtract(v) { return new AS3Point(this.x - (v ? v.x : 0), this.y - (v ? v.y : 0)); }
    normalize(thickness) {
      const len = this.length;
      if (len > 0) {
        const s = (thickness === undefined ? 1 : Number(thickness)) / len;
        this.x *= s;
        this.y *= s;
      }
    }
    equals(o) { return Boolean(o && o.x === this.x && o.y === this.y); }
    toString() { return `(x=${this.x}, y=${this.y})`; }
  }
  AS3Point.distance = (p1, p2) => Math.hypot((p1.x || 0) - (p2.x || 0), (p1.y || 0) - (p2.y || 0));
  AS3Point.polar = (len, angle) => new AS3Point(len * Math.cos(angle), len * Math.sin(angle));
  AS3Point.interpolate = (p1, p2, f) => new AS3Point(p2.x + (p1.x - p2.x) * f, p2.y + (p1.y - p2.y) * f);

  class AS3Rectangle {
    constructor(x, y, width, height) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      this.width = Number(width) || 0;
      this.height = Number(height) || 0;
    }
    get left() { return this.x; }
    set left(v) { this.width += this.x - v; this.x = v; }
    get right() { return this.x + this.width; }
    set right(v) { this.width = v - this.x; }
    get top() { return this.y; }
    set top(v) { this.height += this.y - v; this.y = v; }
    get bottom() { return this.y + this.height; }
    set bottom(v) { this.height = v - this.y; }
    contains(px, py) {
      return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
    }
    intersects(r) {
      if (!r) return false;
      return !(r.x >= this.x + this.width || r.x + r.width <= this.x || r.y >= this.y + this.height || r.y + r.height <= this.y);
    }
    clone() { return new AS3Rectangle(this.x, this.y, this.width, this.height); }
    isEmpty() { return this.width <= 0 || this.height <= 0; }
    toString() { return `(x=${this.x}, y=${this.y}, w=${this.width}, h=${this.height})`; }
  }

  class AS3ColorTransform {
    constructor(rm, gm, bm, am, ro, go, bo, ao) {
      this.redMultiplier = rm === undefined ? 1 : Number(rm);
      this.greenMultiplier = gm === undefined ? 1 : Number(gm);
      this.blueMultiplier = bm === undefined ? 1 : Number(bm);
      this.alphaMultiplier = am === undefined ? 1 : Number(am);
      this.redOffset = Number(ro) || 0;
      this.greenOffset = Number(go) || 0;
      this.blueOffset = Number(bo) || 0;
      this.alphaOffset = Number(ao) || 0;
    }
    get color() {
      return ((clampNum(this.redOffset, 0, 255) & 0xff) << 16) |
        ((clampNum(this.greenOffset, 0, 255) & 0xff) << 8) |
        (clampNum(this.blueOffset, 0, 255) & 0xff);
    }
    set color(rgb) {
      const c = Number(rgb) || 0;
      this.redMultiplier = 0;
      this.greenMultiplier = 0;
      this.blueMultiplier = 0;
      this.redOffset = (c >> 16) & 0xff;
      this.greenOffset = (c >> 8) & 0xff;
      this.blueOffset = c & 0xff;
    }
  }

  class AS3Matrix {
    constructor(a, b, c, d, tx, ty) {
      this.a = a === undefined ? 1 : Number(a);
      this.b = Number(b) || 0;
      this.c = Number(c) || 0;
      this.d = d === undefined ? 1 : Number(d);
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    identity() { this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.tx = 0; this.ty = 0; }
    translate(dx, dy) { this.tx += dx; this.ty += dy; }
    scale(sx, sy) { this.a *= sx; this.b *= sy; this.c *= sx; this.d *= sy; this.tx *= sx; this.ty *= sy; }
    rotate(angle) {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = a * cos - b * sin;
      this.b = a * sin + b * cos;
      this.c = c * cos - d * sin;
      this.d = c * sin + d * cos;
      this.tx = tx * cos - ty * sin;
      this.ty = tx * sin + ty * cos;
    }
    concat(m) {
      if (!m) return;
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = a * m.a + b * m.c;
      this.b = a * m.b + b * m.d;
      this.c = c * m.a + d * m.c;
      this.d = c * m.b + d * m.d;
      this.tx = tx * m.a + ty * m.c + m.tx;
      this.ty = tx * m.b + ty * m.d + m.ty;
    }
    invert() {
      const det = this.a * this.d - this.b * this.c;
      if (Math.abs(det) < 1e-12) { this.identity(); return; }
      const inv = 1 / det;
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = d * inv;
      this.b = -b * inv;
      this.c = -c * inv;
      this.d = a * inv;
      this.tx = (c * ty - d * tx) * inv;
      this.ty = (b * tx - a * ty) * inv;
    }
    transformPoint(pt) {
      const px = pt ? Number(pt.x) || 0 : 0;
      const py = pt ? Number(pt.y) || 0 : 0;
      return new AS3Point(this.a * px + this.c * py + this.tx, this.b * px + this.d * py + this.ty);
    }
    deltaTransformPoint(pt) {
      const px = pt ? Number(pt.x) || 0 : 0;
      const py = pt ? Number(pt.y) || 0 : 0;
      return new AS3Point(this.a * px + this.c * py, this.b * px + this.d * py);
    }
    createBox(scaleX, scaleY, rotation, tx, ty) {
      const rad = Number(rotation) || 0;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const sx = scaleX === undefined ? 1 : Number(scaleX);
      const sy = scaleY === undefined ? 1 : Number(scaleY);
      this.a = cos * sx;
      this.b = sin * sx;
      this.c = -sin * sy;
      this.d = cos * sy;
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    setTo(a, b, c, d, tx, ty) {
      this.a = Number(a) || 0;
      this.b = Number(b) || 0;
      this.c = Number(c) || 0;
      this.d = Number(d) || 0;
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    copyFrom(m) {
      if (!m) return;
      this.a = m.a; this.b = m.b; this.c = m.c; this.d = m.d; this.tx = m.tx; this.ty = m.ty;
    }
    clone() { return new AS3Matrix(this.a, this.b, this.c, this.d, this.tx, this.ty); }
  }

  class AS3BlurFilter {
    constructor(blurX, blurY, quality) {
      this.t = 'bl';
      this.blurX = blurX === undefined ? 4 : Number(blurX);
      this.blurY = blurY === undefined ? 4 : Number(blurY);
      this.quality = quality === undefined ? 1 : Number(quality);
    }
  }

  class AS3GlowFilter {
    constructor(color, alpha, blurX, blurY, strength) {
      this.t = 'gl';
      this.color = color === undefined ? 0xff0000 : Number(color);
      this.alpha = alpha === undefined ? 1 : Number(alpha);
      this.blurX = blurX === undefined ? 6 : Number(blurX);
      this.blurY = blurY === undefined ? 6 : Number(blurY);
      this.strength = strength === undefined ? 2 : Number(strength);
    }
  }

  class AS3DropShadowFilter {
    constructor(distance, angle, color, alpha, blurX, blurY, strength) {
      this.t = 'ds';
      this.distance = distance === undefined ? 4 : Number(distance);
      this.angle = angle === undefined ? 45 : Number(angle);
      this.color = color === undefined ? 0x000000 : Number(color);
      this.alpha = alpha === undefined ? 1 : Number(alpha);
      this.blurX = blurX === undefined ? 4 : Number(blurX);
      this.blurY = blurY === undefined ? 4 : Number(blurY);
      this.strength = strength === undefined ? 1 : Number(strength);
    }
  }

  class AS3ColorMatrixFilter {
    constructor(matrix) {
      this.t = 'cm';
      this.matrix = Array.isArray(matrix) && matrix.length >= 20
        ? matrix.slice(0, 20)
        : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
    }
  }

  class AS3SoundTransform {
    constructor(vol, panning) {
      this.volume = vol === undefined ? 1 : Number(vol);
      this.pan = panning === undefined ? 0 : Number(panning);
    }
  }

  class AS3SoundChannel extends BaseDispatcher {
    constructor(handle, soundTransform) {
      super();
      this._handle = handle;
      this._soundTransform = soundTransform || new AS3SoundTransform(1, 0);
      this.position = 0;
    }
    get soundTransform() { return this._soundTransform; }
    set soundTransform(v) {
      this._soundTransform = v || new AS3SoundTransform(1, 0);
      if (this._handle && this._handle.setTransform) this._handle.setTransform(this._soundTransform);
    }
    stop() {
      if (this._handle && this._handle.stop) this._handle.stop();
    }
  }

  class AS3Sound extends BaseDispatcher {
    constructor(vm, soundId) {
      super();
      this._vm = vm;
      this._soundId = Number(soundId) || 0;
    }
    play(startTime, loops, sndTransform) {
      const tr = sndTransform || new AS3SoundTransform(1, 0);
      let channel = null;
      const handle = this._vm && this._vm._soundEngine
        ? this._vm._soundEngine.playSound(this._soundId, startTime || 0, loops || 0, tr, () => {
            if (channel) channel.dispatchEvent(new AS3Event(AS3Event.SOUND_COMPLETE));
          })
        : null;
      channel = new AS3SoundChannel(handle, tr);
      return channel;
    }
  }

  class AS3Timer extends BaseDispatcher {
    constructor(vm, delay, repeatCount) {
      super();
      this._vm = vm;
      this.delay = Math.max(1, Number(delay) || 1000);
      this.repeatCount = Math.max(0, Number(repeatCount) || 0);
      this.currentCount = 0;
      this.running = false;
      this._accMs = 0;
      if (vm && vm._timers) vm._timers.add(this);
    }
    start() { this.running = true; }
    stop() { this.running = false; }
    reset() { this.running = false; this.currentCount = 0; this._accMs = 0; }
    _step(dtMs) {
      if (!this.running) return;
      this._accMs += dtMs;
      let safety = 0;
      while (this.running && this._accMs >= this.delay && safety < 8) {
        this._accMs -= this.delay;
        this.currentCount++;
        safety++;
        this.dispatchEvent(new AS3TimerEvent(AS3TimerEvent.TIMER));
        if (this.repeatCount > 0 && this.currentCount >= this.repeatCount) {
          this.running = false;
          this.dispatchEvent(new AS3TimerEvent(AS3TimerEvent.TIMER_COMPLETE));
          break;
        }
      }
    }
  }

  class AS3TextFormat {
    constructor(font, size, color, bold, italic, underline, url, target, align) {
      this.font = font || 'system-ui, sans-serif';
      this.size = size !== undefined ? Number(size) : 14;
      this.color = color !== undefined ? Number(color) : 0xffffff;
      this.bold = Boolean(bold);
      this.italic = Boolean(italic);
      this.underline = Boolean(underline);
      this.align = align || 'left';
    }
  }

  // Pure W3C SVG Drawing API (`flash.display.Graphics`)
  class AS3Graphics {
    constructor(owner) {
      this._owner = owner;
      this._cmds = [];
      this._fill = null;
      this._fillAlpha = 1;
      this._stroke = null;
      this._strokeWidth = 0;
      this._strokeAlpha = 1;
      this._curPath = '';
      this._curX = 0;
      this._curY = 0;
      this._dirty = false;
      this._bbox = { x: 0, y: 0, w: 0, h: 0 };
    }

    _expandBounds(x, y, r) {
      const pad = Number(r) || 0;
      if (this._cmds.length === 0 && !this._curPath) {
        this._bbox = { x: x - pad, y: y - pad, w: pad * 2, h: pad * 2 };
      } else {
        const minX = Math.min(this._bbox.x, x - pad);
        const minY = Math.min(this._bbox.y, y - pad);
        const maxX = Math.max(this._bbox.x + this._bbox.w, x + pad);
        const maxY = Math.max(this._bbox.y + this._bbox.h, y + pad);
        this._bbox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
      }
    }

    _markDirty() {
      this._dirty = true;
      if (this._owner && typeof this._owner._markSubtreeDirty === 'function') {
        this._owner._markSubtreeDirty();
      }
    }

    _flushPath() {
      if (!this._curPath) return;
      this._cmds.push({
        kind: 'path',
        d: this._curPath,
        fill: this._fill,
        fillAlpha: this._fillAlpha,
        stroke: this._stroke,
        strokeWidth: this._strokeWidth,
        strokeAlpha: this._strokeAlpha,
      });
      this._curPath = '';
      this._markDirty();
    }

    clear() {
      this._cmds = [];
      this._curPath = '';
      this._fill = null;
      this._stroke = null;
      this._strokeWidth = 0;
      this._bbox = { x: 0, y: 0, w: 0, h: 0 };
      this._markDirty();
    }

    lineStyle(thickness, color, alpha) {
      this._flushPath();
      if (thickness === undefined || thickness === null || Number.isNaN(Number(thickness))) {
        this._stroke = null;
        this._strokeWidth = 0;
      } else {
        this._strokeWidth = Math.max(0.5, Number(thickness) || 1);
        this._stroke = hexFromRgbInt(color === undefined ? 0 : color);
        this._strokeAlpha = alpha === undefined ? 1 : clampNum(alpha, 0, 1);
      }
    }

    beginFill(color, alpha) {
      this._flushPath();
      this._fill = hexFromRgbInt(color === undefined ? 0 : color);
      this._fillAlpha = alpha === undefined ? 1 : clampNum(alpha, 0, 1);
    }

    endFill() {
      this._flushPath();
      this._fill = null;
      this._fillAlpha = 1;
    }

    moveTo(x, y) {
      const nx = Number(x) || 0;
      const ny = Number(y) || 0;
      this._curX = nx;
      this._curY = ny;
      this._curPath += `M${fmtN(nx)} ${fmtN(ny)} `;
      this._expandBounds(nx, ny, this._strokeWidth);
      this._markDirty();
    }

    lineTo(x, y) {
      const nx = Number(x) || 0;
      const ny = Number(y) || 0;
      if (!this._curPath) this._curPath = `M${fmtN(this._curX)} ${fmtN(this._curY)} `;
      this._curPath += `L${fmtN(nx)} ${fmtN(ny)} `;
      this._curX = nx;
      this._curY = ny;
      this._expandBounds(nx, ny, this._strokeWidth);
      this._markDirty();
    }

    curveTo(cx, cy, ax, ay) {
      const ncx = Number(cx) || 0;
      const ncy = Number(cy) || 0;
      const nax = Number(ax) || 0;
      const nay = Number(ay) || 0;
      if (!this._curPath) this._curPath = `M${fmtN(this._curX)} ${fmtN(this._curY)} `;
      this._curPath += `Q${fmtN(ncx)} ${fmtN(ncy)} ${fmtN(nax)} ${fmtN(nay)} `;
      this._curX = nax;
      this._curY = nay;
      this._expandBounds(ncx, ncy, this._strokeWidth);
      this._expandBounds(nax, nay, this._strokeWidth);
      this._markDirty();
    }

    drawRect(x, y, w, h) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Number(w) || 0, nh = Number(h) || 0;
      this._cmds.push({
        kind: 'rect',
        x: nx, y: ny, w: nw, h: nh, rx: 0,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    drawRoundRect(x, y, w, h, ew) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Number(w) || 0, nh = Number(h) || 0;
      this._cmds.push({
        kind: 'rect',
        x: nx, y: ny, w: nw, h: nh, rx: (Number(ew) || 0) / 2,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    drawCircle(x, y, r) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nr = Math.max(0, Number(r) || 0);
      this._cmds.push({
        kind: 'circle',
        cx: nx, cy: ny, r: nr,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, nr);
      this._markDirty();
    }

    drawEllipse(x, y, w, h) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Math.max(0, Number(w) || 0), nh = Math.max(0, Number(h) || 0);
      this._cmds.push({
        kind: 'ellipse',
        cx: nx + nw / 2, cy: ny + nh / 2, rx: nw / 2, ry: nh / 2,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    syncToSvg(doc, gEl) {
      if (!this._dirty || !doc || !gEl) return;
      this._flushPath();
      this._dirty = false;
      while (gEl.firstChild) gEl.removeChild(gEl.firstChild);
      for (let i = 0; i < this._cmds.length; i++) {
        const c = this._cmds[i];
        let el = null;
        if (c.kind === 'path') {
          el = doc.createElementNS(SVG_NS, 'path');
          el.setAttribute('d', c.d.trim());
          el.setAttribute('stroke-linecap', 'round');
          el.setAttribute('stroke-linejoin', 'round');
        } else if (c.kind === 'rect') {
          el = doc.createElementNS(SVG_NS, 'rect');
          el.setAttribute('x', fmtN(c.x));
          el.setAttribute('y', fmtN(c.y));
          el.setAttribute('width', fmtN(Math.max(0, c.w)));
          el.setAttribute('height', fmtN(Math.max(0, c.h)));
          if (c.rx > 0) el.setAttribute('rx', fmtN(c.rx));
        } else if (c.kind === 'circle') {
          el = doc.createElementNS(SVG_NS, 'circle');
          el.setAttribute('cx', fmtN(c.cx));
          el.setAttribute('cy', fmtN(c.cy));
          el.setAttribute('r', fmtN(c.r));
        } else if (c.kind === 'ellipse') {
          el = doc.createElementNS(SVG_NS, 'ellipse');
          el.setAttribute('cx', fmtN(c.cx));
          el.setAttribute('cy', fmtN(c.cy));
          el.setAttribute('rx', fmtN(c.rx));
          el.setAttribute('ry', fmtN(c.ry));
        }
        if (!el) continue;
        el.setAttribute('fill', c.fill || 'none');
        if (c.fill && c.fillAlpha < 0.999) el.setAttribute('fill-opacity', fmtN(c.fillAlpha));
        if (c.stroke && c.strokeWidth > 0) {
          el.setAttribute('stroke', c.stroke);
          el.setAttribute('stroke-width', fmtN(c.strokeWidth));
          if (c.strokeAlpha < 0.999) el.setAttribute('stroke-opacity', fmtN(c.strokeAlpha));
        } else {
          el.setAttribute('stroke', 'none');
        }
        gEl.appendChild(el);
      }
    }
  }

  class AS3DisplayObject extends BaseDispatcher {
    constructor(vm) {
      super();
      this._vm = vm;
      this._name = `instance${vm ? ++vm._instanceSeq : 1}`;
      this.parent = null;
      this._buttonOwner = null;
      this._x = 0;
      this._y = 0;
      this._scaleX = 1;
      this._scaleY = 1;
      this._rotation = 0;
      this._alpha = 1;
      this._visible = true;
      this._blendMode = 'normal';
      this._filters = [];
      this._colorTransform = new AS3ColorTransform();
      this._matrix = new AS3Matrix();
      this._localBBox = { x: 0, y: 0, w: 0, h: 0 };
      this._svgEl = null;
      this._transformDirty = true;
      this._subtreeDirty = true;
      this._fxDirty = false;
      this._blendDirty = false;
      this._mask = null;
      this._maskTarget = null;
      this._maskClipPathId = null;
      this._maskClipPathEl = null;
      this._maskDirty = false;
      this._timelineClipPathId = null;
      this.mouseEnabled = true;
      this._buttonMode = false;
      this.useHandCursor = true;
      this.tabEnabled = false;
      // Diff-cached SVG attributes to eliminate redundant DOM mutations per frame
      this._lastTransformStr = '';
      this._lastOpacityStr = '';
      this._lastHidden = false;
      this._lastMaskHide = false;
      this._lastAs3Name = '';
      this._lastCursorStr = '';
      this.transform = {
        get colorTransform() { return this._owner._colorTransform; },
        set colorTransform(v) {
          this._owner._colorTransform = v || new AS3ColorTransform();
          this._owner._fxDirty = true;
          this._owner._markSubtreeDirty();
          this._owner._syncSvgFx();
        },
        get matrix() { return this._owner._getLocalMatrix(); },
        set matrix(v) {
          const m = v ? v.clone() : new AS3Matrix();
          this._owner._matrix = m;
          this._owner._x = m.tx;
          this._owner._y = m.ty;
          const sx = Math.hypot(m.a, m.b);
          const sy = Math.hypot(m.c, m.d);
          const det = m.a * m.d - m.b * m.c;
          this._owner._scaleX = sx;
          this._owner._scaleY = det < 0 ? -sy : sy;
          this._owner._rotation = sx > 1e-9 ? (Math.atan2(m.b, m.a) * 180 / Math.PI) : 0;
          this._owner._transformDirty = true;
          this._owner._markSubtreeDirty();
        },
        get concatenatedMatrix() {
          const m = this._owner._getLocalMatrix();
          let cur = this._owner.parent;
          while (cur && !cur._isStage) {
            m.concat(cur._getLocalMatrix());
            cur = cur.parent;
          }
          return m;
        },
        _owner: this,
      };
    }

    _getLocalMatrix() {
      const rad = (this._rotation || 0) * Math.PI / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const sx = this._scaleX !== undefined ? this._scaleX : 1;
      const sy = this._scaleY !== undefined ? this._scaleY : 1;
      return new AS3Matrix(cos * sx, sin * sx, -sin * sy, cos * sy, this._x || 0, this._y || 0);
    }

    _markSubtreeDirty() {
      let cur = this;
      while (cur && !cur._subtreeDirty) {
        cur._subtreeDirty = true;
        if (cur._maskTarget && !cur._maskTarget._maskDirty) {
          cur._maskTarget._maskDirty = true;
          cur._maskTarget._markSubtreeDirty();
        }
        cur = cur.parent || cur._buttonOwner;
      }
    }

    get name() { return this._name; }
    set name(v) {
      const next = String(v ?? '');
      if (this._name !== next) {
        this._name = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }

    get buttonMode() { return this._buttonMode; }
    set buttonMode(v) {
      const next = Boolean(v);
      if (this._buttonMode !== next) {
        this._buttonMode = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }

    getEventParent() { return this.parent; }
    get stage() {
      let cur = this;
      while (cur) {
        if (cur._isStage) return cur;
        cur = cur.parent;
      }
      return null;
    }
    get root() { return this._vm ? this._vm.rootDoc : null; }
    get loaderInfo() { return this._vm ? this._vm.loaderInfo : null; }

    addEventListener(type, listener, useCapture, priority, useWeakReference) {
      super.addEventListener(type, listener, useCapture, priority, useWeakReference);
      if (type === AS3Event.ENTER_FRAME && this._vm && this._vm._enterFrameTargets) {
        this._vm._enterFrameTargets.add(this);
      }
    }

    removeEventListener(type, listener, useCapture) {
      super.removeEventListener(type, listener, useCapture);
      if (type === AS3Event.ENTER_FRAME && this._vm && this._vm._enterFrameTargets && !this.hasEventListener(AS3Event.ENTER_FRAME)) {
        this._vm._enterFrameTargets.delete(this);
      }
    }

    get x() { return this._x; }
    set x(v) {
      const next = Number(v) || 0;
      if (next !== this._x) {
        this._x = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get y() { return this._y; }
    set y(v) {
      const next = Number(v) || 0;
      if (next !== this._y) {
        this._y = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get scaleX() { return this._scaleX; }
    set scaleX(v) {
      let next = Number(v);
      if (!Number.isFinite(next)) next = 1;
      if (next !== this._scaleX) {
        this._scaleX = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get scaleY() { return this._scaleY; }
    set scaleY(v) {
      let next = Number(v);
      if (!Number.isFinite(next)) next = 1;
      if (next !== this._scaleY) {
        this._scaleY = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get rotation() { return this._rotation; }
    set rotation(v) {
      const next = Number(v) || 0;
      if (next !== this._rotation) {
        this._rotation = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get alpha() { return this._alpha; }
    set alpha(v) {
      const next = clampNum(v, 0, 1);
      if (next !== this._alpha) {
        this._alpha = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get visible() { return this._visible; }
    set visible(v) {
      const next = Boolean(v);
      if (next !== this._visible) {
        this._visible = next;
        this._transformDirty = true;
        this._markSubtreeDirty();
      }
    }
    get blendMode() { return this._blendMode; }
    set blendMode(v) {
      const next = this._vm && typeof this._vm._normalizeBlendModeName === 'function'
        ? this._vm._normalizeBlendModeName(v)
        : String(v || 'normal').trim().toLowerCase() || 'normal';
      if (this._blendMode !== next) {
        this._blendMode = next;
        this._blendDirty = true;
        this._markSubtreeDirty();
        if (this._svgEl && this._vm && typeof this._vm._applyBlendMode === 'function') {
          this._vm._applyBlendMode(this._svgEl, next);
          this._blendDirty = false;
        }
      }
    }
    get filters() { return this._filters; }
    set filters(arr) {
      this._filters = Array.isArray(arr) ? arr.slice() : [];
      this._fxDirty = true;
      this._markSubtreeDirty();
      this._syncSvgFx();
    }
    get mask() { return this._mask; }
    set mask(maskObj) {
      if (this._mask === maskObj) return;
      if (this._mask) {
        const prev = this._mask;
        this._mask = null;
        if (prev._maskTarget === this) {
          prev._maskTarget = null;
          prev._transformDirty = true;
          prev._markSubtreeDirty();
        }
      }
      if (this._maskClipPathEl) {
        if (this._maskClipPathEl.parentNode) {
          this._maskClipPathEl.parentNode.removeChild(this._maskClipPathEl);
        }
        this._maskClipPathEl = null;
      }
      this._maskClipPathId = null;
      if (this._svgEl) {
        if (this._timelineClipPathId) {
          this._svgEl.setAttribute('clip-path', `url(#${this._timelineClipPathId})`);
        } else {
          this._svgEl.removeAttribute('clip-path');
        }
      }
      if (maskObj && maskObj instanceof AS3DisplayObject && maskObj !== this) {
        if (maskObj._maskTarget && maskObj._maskTarget !== this) {
          maskObj._maskTarget.mask = null;
        }
        this._mask = maskObj;
        maskObj._maskTarget = this;
        maskObj._transformDirty = true;
        maskObj._markSubtreeDirty();
        this._maskDirty = true;
        this._markSubtreeDirty();
        if (this._vm && this._vm._doc) {
          this._syncDynamicMask(this._vm._doc);
        }
      }
    }

    get mouseX() {
      if (!this._vm) return 0;
      const g = this._writeGlobalTransformInto(_as3GtScratch);
      return this._vm._mouseX - g.x;
    }
    get mouseY() {
      if (!this._vm) return 0;
      const g = this._writeGlobalTransformInto(_as3GtScratch);
      return this._vm._mouseY - g.y;
    }

    get width() {
      const b = this._computeBounds();
      return b.w * Math.abs(this._scaleX);
    }
    set width(v) {
      const b = this._computeBounds();
      if (b.w > 0) this.scaleX = (Number(v) || 0) / b.w;
    }
    get height() {
      const b = this._computeBounds();
      return b.h * Math.abs(this._scaleY);
    }
    set height(v) {
      const b = this._computeBounds();
      if (b.h > 0) this.scaleY = (Number(v) || 0) / b.h;
    }

    _writeGlobalTransformInto(out) {
      let n = 0;
      let cur = this;
      while (cur && !cur._isStage) {
        _as3ChainScratch[n++] = cur;
        cur = cur.parent;
      }
      let gx = 0;
      let gy = 0;
      let sx = 1;
      let sy = 1;
      for (let i = n - 1; i >= 0; i--) {
        const node = _as3ChainScratch[i];
        _as3ChainScratch[i] = null;
        gx += (node._x || 0) * sx;
        gy += (node._y || 0) * sy;
        sx *= node._scaleX !== undefined ? node._scaleX : 1;
        sy *= node._scaleY !== undefined ? node._scaleY : 1;
      }
      _as3ChainScratch.length = 0;
      out.x = gx;
      out.y = gy;
      out.sx = sx;
      out.sy = sy;
      return out;
    }

    _getGlobalTransform() {
      const gt = this._writeGlobalTransformInto(_as3GtScratch);
      return { x: gt.x, y: gt.y, sx: gt.sx, sy: gt.sy };
    }

    _getGlobalPosition() {
      const gt = this._writeGlobalTransformInto(_as3GtScratch);
      return { x: gt.x, y: gt.y };
    }

    _computeBounds() {
      return this._localBBox || { x: 0, y: 0, w: 0, h: 0 };
    }

    _writeGlobalBoundsInto(out) {
      const b = this._computeBounds();
      const gt = this._writeGlobalTransformInto(_as3GtScratch);
      const x1 = gt.x + b.x * gt.sx;
      const y1 = gt.y + b.y * gt.sy;
      const x2 = x1 + b.w * gt.sx;
      const y2 = y1 + b.h * gt.sy;
      out.x = x1 < x2 ? x1 : x2;
      out.y = y1 < y2 ? y1 : y2;
      out.w = x2 >= x1 ? x2 - x1 : x1 - x2;
      out.h = y2 >= y1 ? y2 - y1 : y1 - y2;
      return out;
    }

    getBounds(targetCoordinateSpace) {
      if (targetCoordinateSpace === this) {
        const b = this._computeBounds();
        return new AS3Rectangle(b.x, b.y, b.w, b.h);
      }
      const gb = this._writeGlobalBoundsInto(_as3BoundsScratchA);
      if (targetCoordinateSpace && !targetCoordinateSpace._isStage && typeof targetCoordinateSpace._writeGlobalTransformInto === 'function') {
        const tg = targetCoordinateSpace._writeGlobalTransformInto(_as3GtScratch);
        const isx = tg.sx ? 1 / tg.sx : 1;
        const isy = tg.sy ? 1 / tg.sy : 1;
        const x1 = (gb.x - tg.x) * isx;
        const y1 = (gb.y - tg.y) * isy;
        const x2 = (gb.x + gb.w - tg.x) * isx;
        const y2 = (gb.y + gb.h - tg.y) * isy;
        return new AS3Rectangle(
          x1 < x2 ? x1 : x2,
          y1 < y2 ? y1 : y2,
          x2 >= x1 ? x2 - x1 : x1 - x2,
          y2 >= y1 ? y2 - y1 : y1 - y2
        );
      }
      return new AS3Rectangle(gb.x, gb.y, gb.w, gb.h);
    }

    getRect(targetCoordinateSpace) {
      return this.getBounds(targetCoordinateSpace);
    }

    hitTestObject(other) {
      if (!other) return false;
      if (typeof other._writeGlobalBoundsInto === 'function') {
        const a = this._writeGlobalBoundsInto(_as3BoundsScratchA);
        const b = other._writeGlobalBoundsInto(_as3BoundsScratchB);
        const maths = getMathsEngine();
        if (maths && typeof maths.aabbIntersects2D === 'function') {
          return maths.aabbIntersects2D(a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h);
        }
        return !(b.x >= a.x + a.w || b.x + b.w <= a.x || b.y >= a.y + a.h || b.y + b.h <= a.y);
      }
      if (typeof other.getBounds !== 'function') return false;
      return this.getBounds().intersects(other.getBounds());
    }

    hitTestPoint(px, py) {
      const x = Number(px) || 0;
      const y = Number(py) || 0;
      const a = this._writeGlobalBoundsInto(_as3BoundsScratchA);
      const maths = getMathsEngine();
      if (maths && typeof maths.rectContainsPt2D === 'function') {
        return maths.rectContainsPt2D(a.x, a.y, a.w, a.h, x, y);
      }
      return x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h;
    }

    _ensureSvg(doc) {
      if (!this._svgEl && doc) {
        this._svgEl = doc.createElementNS(SVG_NS, 'g');
        this._svgEl.setAttribute('data-as3-name', this._name);
        this._lastAs3Name = this._name;
      }
      return this._svgEl;
    }

    _syncSvgFx() {
      if (!this._svgEl || !this._vm) return;
      const fxUrl = this._vm._resolveFilterUrl(this._filters, this._colorTransform);
      if (fxUrl) {
        this._svgEl.setAttribute('filter', fxUrl);
      } else {
        this._svgEl.removeAttribute('filter');
      }
      this._fxDirty = false;
    }

    _syncDynamicMask(doc) {
      if (!this._mask || !this._vm || !this._vm._defsEl || !doc) return;
      const el = this._ensureSvg(doc);
      if (!el) return;
      const maskObj = this._mask;
      const maskEl = maskObj._ensureSvg(doc);
      if (maskObj.graphics && maskObj._graphicsEl) {
        maskObj.graphics.syncToSvg(doc, maskObj._graphicsEl);
      }
      if (!this._maskClipPathId) {
        this._maskClipPathId = `as3-dyn-mask-${++this._vm._maskSeq}`;
        const cp = doc.createElementNS(SVG_NS, 'clipPath');
        cp.setAttribute('id', this._maskClipPathId);
        cp.setAttribute('data-swf-vm-def', '1');
        this._vm._defsEl.appendChild(cp);
        this._maskClipPathEl = cp;
      }
      const cp = this._maskClipPathEl;
      while (cp.firstChild) cp.removeChild(cp.firstChild);

      const tg = this._getGlobalPosition();
      const mg = maskObj._getGlobalPosition();
      let relStr = '';
      const dx = mg.x - tg.x;
      const dy = mg.y - tg.y;
      if (dx !== 0 || dy !== 0) relStr = `translate(${fmtN(dx)} ${fmtN(dy)})`;
      if (maskObj._rotation !== 0) relStr = relStr ? `${relStr} rotate(${fmtN(maskObj._rotation)})` : `rotate(${fmtN(maskObj._rotation)})`;
      if (maskObj._scaleX !== 1 || maskObj._scaleY !== 1) relStr = relStr ? `${relStr} scale(${fmtN(maskObj._scaleX)} ${fmtN(maskObj._scaleY)})` : `scale(${fmtN(maskObj._scaleX)} ${fmtN(maskObj._scaleY)})`;
      this._vm._populateClipPathFromSvg(cp, maskEl, relStr, true);
      el.setAttribute('clip-path', `url(#${this._maskClipPathId})`);
      this._maskDirty = false;
    }

    _syncSvg(doc) {
      if (
        this._svgEl &&
        !this._subtreeDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty &&
        !(this._mask && this._mask.graphics && this._mask.graphics._dirty)
      ) {
        return;
      }
      const el = this._ensureSvg(doc);
      if (!el) return;
      const wasDirty = this._transformDirty;
      if (this._transformDirty) {
        let tStr = '';
        if (this._x !== 0 || this._y !== 0) tStr = `translate(${fmtN(this._x)} ${fmtN(this._y)})`;
        if (this._rotation !== 0) tStr = tStr ? `${tStr} rotate(${fmtN(this._rotation)})` : `rotate(${fmtN(this._rotation)})`;
        if (this._scaleX !== 1 || this._scaleY !== 1) tStr = tStr ? `${tStr} scale(${fmtN(this._scaleX)} ${fmtN(this._scaleY)})` : `scale(${fmtN(this._scaleX)} ${fmtN(this._scaleY)})`;
        if (tStr !== this._lastTransformStr) {
          if (tStr) el.setAttribute('transform', tStr);
          else el.removeAttribute('transform');
          this._lastTransformStr = tStr;
        }

        const opStr = this._alpha < 0.999 ? fmtN(this._alpha) : '';
        if (opStr !== this._lastOpacityStr) {
          if (opStr) el.setAttribute('opacity', opStr);
          else el.removeAttribute('opacity');
          this._lastOpacityStr = opStr;
        }

        const hideAsMask = Boolean(this._maskTarget);
        const hidden = !this._visible || hideAsMask;
        if (hidden !== this._lastHidden || hideAsMask !== this._lastMaskHide) {
          if (hidden) {
            el.setAttribute('display', 'none');
            if (hideAsMask) el.setAttribute('pointer-events', 'none');
            else el.removeAttribute('pointer-events');
          } else {
            el.removeAttribute('display');
            el.removeAttribute('pointer-events');
          }
          this._lastHidden = hidden;
          this._lastMaskHide = hideAsMask;
        }

        if (this._name && this._name !== this._lastAs3Name) {
          el.setAttribute('data-as3-name', this._name);
          this._lastAs3Name = this._name;
        }

        const hideCursor = Boolean(this._vm && this._vm._mouseHidden);
        const nextCursor = hideCursor ? 'none' : (this._buttonMode ? 'pointer' : '');
        if (nextCursor !== this._lastCursorStr) {
          if (nextCursor) {
            if (el.style) el.style.cursor = nextCursor;
            el.setAttribute('cursor', nextCursor);
          } else {
            if (el.style && el.style.cursor) el.style.cursor = '';
            el.removeAttribute('cursor');
          }
          this._lastCursorStr = nextCursor;
        }
        this._transformDirty = false;
      }
      if (this._blendDirty && this._vm && typeof this._vm._applyBlendMode === 'function') {
        this._vm._applyBlendMode(el, this._blendMode);
        this._blendDirty = false;
      }
      if (this._fxDirty) this._syncSvgFx();
      if (this._maskTarget && (wasDirty || (this.graphics && this.graphics._dirty))) {
        this._maskTarget._maskDirty = true;
        this._maskTarget._markSubtreeDirty();
      }
      if (this._mask && (this._maskDirty || wasDirty || (this._mask.graphics && this._mask.graphics._dirty))) {
        this._syncDynamicMask(doc);
      }
      this._subtreeDirty = false;
    }
  }

  class AS3DisplayObjectContainer extends AS3DisplayObject {
    constructor(vm) {
      super(vm);
      this._children = [];
      this.mouseChildren = true;
      this.tabChildren = true;
    }

    get numChildren() { return this._children.length; }

    addChild(child) {
      return this.addChildAt(child, this._children.length);
    }

    addChildAt(child, index) {
      if (!child || child === this) return child;
      if (child.parent && child.parent !== this && typeof child.parent.removeChild === 'function') {
        child.parent.removeChild(child);
      } else if (child.parent === this) {
        const oldIdx = this._children.indexOf(child);
        if (oldIdx >= 0) this._children.splice(oldIdx, 1);
      }
      const idx = clampNum(index, 0, this._children.length) | 0;
      const wasOnStage = Boolean(child.stage);
      child.parent = this;
      this._children.splice(idx, 0, child);
      this._markSubtreeDirty();

      if (this._vm && this._vm._doc) {
        const parentEl = this._ensureSvg(this._vm._doc);
        const childEl = child._ensureSvg(this._vm._doc);
        if (parentEl && childEl) {
          const refEl = this._children[idx + 1] ? this._children[idx + 1]._svgEl : null;
          if (refEl && refEl.parentNode === parentEl) parentEl.insertBefore(childEl, refEl);
          else parentEl.appendChild(childEl);
        }
        child._syncSvg(this._vm._doc);
      }

      child.dispatchEvent(new AS3Event(AS3Event.ADDED, true));
      if (!wasOnStage && this.stage) {
        this._notifyAddedToStageSubtree(child);
      }
      return child;
    }

    _notifyAddedToStageSubtree(node) {
      node.dispatchEvent(new AS3Event(AS3Event.ADDED_TO_STAGE, false));
      if (node._children) {
        for (let i = 0; i < node._children.length; i++) {
          this._notifyAddedToStageSubtree(node._children[i]);
        }
      }
    }

    removeChild(child) {
      const idx = this._children.indexOf(child);
      if (idx < 0) return child;
      return this.removeChildAt(idx);
    }

    removeChildAt(index) {
      const idx = Number(index) | 0;
      if (idx < 0 || idx >= this._children.length) return null;
      const child = this._children[idx];
      const wasOnStage = Boolean(child.stage);
      child.dispatchEvent(new AS3Event(AS3Event.REMOVED, true));
      if (wasOnStage) child.dispatchEvent(new AS3Event(AS3Event.REMOVED_FROM_STAGE, false));
      this._children.splice(idx, 1);
      child.parent = null;
      if (child._svgEl && child._svgEl.parentNode) {
        child._svgEl.parentNode.removeChild(child._svgEl);
      }
      return child;
    }

    getChildAt(index) {
      return this._children[Number(index) | 0] || null;
    }

    getChildByName(name) {
      const target = String(name || '');
      for (let i = 0; i < this._children.length; i++) {
        if (this._children[i].name === target) return this._children[i];
      }
      return null;
    }

    getChildIndex(child) { return this._children.indexOf(child); }
    contains(child) {
      let cur = child;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parent;
      }
      return false;
    }

    _computeBounds() {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const include = (b, ox, oy, sx, sy) => {
        if (!b || (b.w === 0 && b.h === 0)) return;
        const x1 = ox + b.x * sx;
        const y1 = oy + b.y * sy;
        const x2 = x1 + b.w * Math.abs(sx);
        const y2 = y1 + b.h * Math.abs(sy);
        if (x1 < minX) minX = x1;
        if (y1 < minY) minY = y1;
        if (x2 > maxX) maxX = x2;
        if (y2 > maxY) maxY = y2;
      };
      if (this._localBBox && (this._localBBox.w > 0 || this._localBBox.h > 0)) {
        include(this._localBBox, 0, 0, 1, 1);
      }
      if (this.graphics && (this.graphics._bbox.w > 0 || this.graphics._bbox.h > 0)) {
        include(this.graphics._bbox, 0, 0, 1, 1);
      }
      for (let i = 0; i < this._children.length; i++) {
        const ch = this._children[i];
        if (!ch._visible) continue;
        include(ch._computeBounds(), ch._x, ch._y, ch._scaleX, ch._scaleY);
      }
      if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 0, h: 0 };
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }

    _syncSvg(doc) {
      if (
        this._svgEl &&
        !this._subtreeDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty &&
        !(this.graphics && this.graphics._dirty) &&
        !(this._mask && this._mask.graphics && this._mask.graphics._dirty)
      ) {
        return;
      }
      super._syncSvg(doc);
      if (this.graphics && this._graphicsEl && this.graphics._dirty) {
        this.graphics.syncToSvg(doc, this._graphicsEl);
      }
      const children = this._children;
      const svgEl = this._svgEl;
      for (let i = 0; i < children.length; i++) {
        const ch = children[i];
        if (
          !ch._svgEl ||
          ch._subtreeDirty ||
          ch._transformDirty ||
          ch._blendDirty ||
          ch._fxDirty ||
          ch._maskDirty ||
          ch._textDirty ||
          ch._stateDirty ||
          (ch.graphics && ch.graphics._dirty) ||
          (ch._mask && ch._mask.graphics && ch._mask.graphics._dirty)
        ) {
          ch._syncSvg(doc);
        }
        if (ch._svgEl && svgEl && ch._svgEl.parentNode !== svgEl) {
          svgEl.appendChild(ch._svgEl);
        }
      }
      this._subtreeDirty = false;
    }
  }

  class AS3Shape extends AS3DisplayObject {
    constructor(vm) {
      super(vm);
      // In Flash AS3, Shape extends DisplayObject (not InteractiveObject), so static shapes & DefineText overlays never intercept clicks
      this.mouseEnabled = false;
      this.graphics = new AS3Graphics(this);
      this._graphicsEl = null;
    }
    _computeBounds() {
      if (this.graphics && (this.graphics._bbox.w > 0 || this.graphics._bbox.h > 0)) {
        return this.graphics._bbox;
      }
      return super._computeBounds();
    }
    _ensureSvg(doc) {
      const el = super._ensureSvg(doc);
      if (el && !this._graphicsEl && doc) {
        this._graphicsEl = doc.createElementNS(SVG_NS, 'g');
        this._graphicsEl.setAttribute('data-as3-graphics', '1');
        el.appendChild(this._graphicsEl);
      }
      return el;
    }
    _syncSvg(doc) {
      if (
        this._svgEl &&
        !this._subtreeDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty &&
        !(this.graphics && this.graphics._dirty)
      ) {
        return;
      }
      super._syncSvg(doc);
      if (this.graphics && this._graphicsEl && this.graphics._dirty) {
        this.graphics.syncToSvg(doc, this._graphicsEl);
      }
      this._subtreeDirty = false;
    }
  }

  class AS3Sprite extends AS3DisplayObjectContainer {
    constructor(vm) {
      super(vm);
      this.graphics = new AS3Graphics(this);
      this._graphicsEl = null;
      this._dragging = false;
    }
    _ensureSvg(doc) {
      const el = super._ensureSvg(doc);
      if (el && !this._graphicsEl && doc) {
        this._graphicsEl = doc.createElementNS(SVG_NS, 'g');
        this._graphicsEl.setAttribute('data-as3-graphics', '1');
        el.insertBefore(this._graphicsEl, el.firstChild);
      }
      return el;
    }
    startDrag() { this._dragging = true; if (this._vm) this._vm._dragTarget = this; }
    stopDrag() { this._dragging = false; if (this._vm && this._vm._dragTarget === this) this._vm._dragTarget = null; }
  }

  class AS3MovieClip extends AS3Sprite {
    constructor(vm, timelineDef) {
      super(vm);
      this._timelineDef = timelineDef || null;
      const frLen = timelineDef && Array.isArray(timelineDef.fr) ? timelineDef.fr.length : 0;
      this.totalFrames = Math.max(1, (timelineDef && timelineDef.fc) || frLen || 1);
      this.currentFrame = 1;
      this._playing = this.totalFrames > 1;
      this._frameScripts = new Map();
      this._labels = (timelineDef && timelineDef.l) || [];
      this._timelineMountedFrame = 0;
      this._timelineByDepth = new Map();
      this._lastScriptFrame = 0;
    }
    get currentLabel() {
      let lbl = null;
      for (let i = 0; i < this._labels.length; i++) {
        if (this._labels[i].frame <= this.currentFrame) lbl = this._labels[i].name;
      }
      return lbl;
    }
    play() { this._playing = true; }
    stop() { this._playing = false; }
    nextFrame() { this.gotoAndStop(Math.min(this.totalFrames, this.currentFrame + 1)); }
    prevFrame() { this.gotoAndStop(Math.max(1, this.currentFrame - 1)); }
    _resolveFrame(frame) {
      if (typeof frame === 'string') {
        const hit = this._labels.find((l) => l.name === frame || l.name.toLowerCase() === frame.toLowerCase());
        return hit ? hit.frame : 1;
      }
      return clampNum(Number(frame) || 1, 1, this.totalFrames) | 0;
    }
    _syncTimeline() {
      if (!this._vm || !this._timelineDef || !Array.isArray(this._timelineDef.fr) || this._timelineDef.fr.length === 0) {
        return;
      }
      if (this._timelineMountedFrame === this.currentFrame) return;
      this._timelineMountedFrame = this.currentFrame;
      this._vm._syncTimelineFrame(this, this._timelineDef, this.currentFrame);
    }
    gotoAndPlay(frame) {
      this.currentFrame = this._resolveFrame(frame);
      this._playing = true;
      this._syncTimeline();
      this._runFrameScript();
    }
    gotoAndStop(frame) {
      this.currentFrame = this._resolveFrame(frame);
      this._playing = false;
      this._syncTimeline();
      this._runFrameScript();
    }
    addFrameScript() {
      for (let i = 0; i + 1 < arguments.length; i += 2) {
        const frame1Based = (Number(arguments[i]) | 0) + 1;
        const fn = arguments[i + 1];
        if (typeof fn === 'function') this._frameScripts.set(frame1Based, fn);
        else this._frameScripts.delete(frame1Based);
      }
    }
    _runFrameScript() {
      const fn = this._frameScripts.get(this.currentFrame);
      this._lastScriptFrame = this.currentFrame;
      if (typeof fn === 'function') fn.call(this);
    }
    _stepTimeline() {
      if (this._lastScriptFrame === 0 && this._frameScripts.has(this.currentFrame)) {
        this._syncTimeline();
        this._runFrameScript();
      } else if (this._playing && this.totalFrames > 1) {
        this.currentFrame = this.currentFrame >= this.totalFrames ? 1 : this.currentFrame + 1;
        this._syncTimeline();
        this._runFrameScript();
      }
      for (let i = 0; i < this._children.length; i++) {
        if (typeof this._children[i]._stepTimeline === 'function') {
          this._children[i]._stepTimeline();
        }
      }
    }
  }

  class AS3SimpleButton extends AS3DisplayObject {
    constructor(vm, upState, overState, downState, hitTestState) {
      super(vm);
      this._upState = null;
      this._overState = null;
      this._downState = null;
      this.upState = upState || null;
      this.overState = overState || null;
      this.downState = downState || null;
      this.hitTestState = hitTestState || upState || null;
      this.enabled = true;
      this.buttonMode = true;
      this.__state = 'up';
      this._stateDirty = true;
      this._lastActiveState = null;
      this._lastActiveEl = null;
    }
    get upState() { return this._upState; }
    set upState(v) {
      if (this._upState === v) return;
      this._upState = v || null;
      if (this._upState) this._upState._buttonOwner = this;
      this._stateDirty = true;
      this._markSubtreeDirty();
    }
    get overState() { return this._overState; }
    set overState(v) {
      if (this._overState === v) return;
      this._overState = v || null;
      if (this._overState) this._overState._buttonOwner = this;
      this._stateDirty = true;
      this._markSubtreeDirty();
    }
    get downState() { return this._downState; }
    set downState(v) {
      if (this._downState === v) return;
      this._downState = v || null;
      if (this._downState) this._downState._buttonOwner = this;
      this._stateDirty = true;
      this._markSubtreeDirty();
    }
    get _state() { return this.__state; }
    set _state(v) {
      if (this.__state !== v) {
        this.__state = v;
        this._stateDirty = true;
        this._markSubtreeDirty();
      }
    }
    _computeBounds() {
      const target = this.hitTestState || this._upState;
      return target && typeof target._computeBounds === 'function' ? target._computeBounds() : super._computeBounds();
    }
    _syncSvg(doc) {
      const active =
        this.__state === 'down' && this._downState ? this._downState
        : this.__state === 'over' && this._overState ? this._overState
        : this._upState;
      const activeDirty = Boolean(active && (!active._svgEl || active._subtreeDirty));
      if (
        this._svgEl &&
        !this._subtreeDirty &&
        !this._stateDirty &&
        !activeDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty &&
        this._lastActiveState === active
      ) {
        return;
      }
      super._syncSvg(doc);
      if (!this._svgEl || !doc) return;
      if (active) active._syncSvg(doc);
      const nextEl = active ? active._svgEl : null;
      if (this._lastActiveState !== active || this._lastActiveEl !== nextEl || (nextEl && nextEl.parentNode !== this._svgEl)) {
        while (this._svgEl.firstChild) this._svgEl.removeChild(this._svgEl.firstChild);
        if (nextEl) this._svgEl.appendChild(nextEl);
        this._lastActiveState = active;
        this._lastActiveEl = nextEl;
      }
      this._stateDirty = false;
      this._subtreeDirty = false;
    }
  }

  class AS3TextField extends AS3DisplayObject {
    constructor(vm, def) {
      super(vm);
      this._text = (def && def.t) || '';
      this._type = def && def.ed ? 'input' : 'dynamic';
      this._width = (def && def.w) || 200;
      this._height = (def && def.h) || 28;
      this._fontSize = (def && def.fs) || 16;
      const parsedCol = def && def.col !== undefined && def.col !== null
        ? parseInt(String(def.col).replace('#', ''), 16)
        : NaN;
      this._textColor = Number.isNaN(parsedCol) ? 0xffffff : (parsedCol & 0xffffff);
      this._align = def && def.al === 1 ? 'right' : def && def.al === 2 ? 'center' : 'left';
      this._border = Boolean(def && def.bd);
      this._borderColor = 0x475569;
      this._background = false;
      this._backgroundColor = 0x0f172a;
      this._maxChars = (def && def.mx) || 0;
      this._displayAsPassword = Boolean(def && def.pw);
      this._multiline = Boolean(def && def.ml);
      this._wordWrap = Boolean(def && (def.ww || def.ml));
      this._selectable = true;
      this._defaultTextFormat = new AS3TextFormat('system-ui, sans-serif', this._fontSize, this._textColor, false, false, false, '', '', this._align);
      this._localBBox = { x: (def && def.x) || 0, y: (def && def.y) || 0, w: this._width, h: this._height };
      this._bgRectEl = null;
      this._textEl = null;
      this._caretEl = null;
      this._textDirty = true;
      this._focused = false;
    }
    _markTextDirty() {
      this._textDirty = true;
      this._markSubtreeDirty();
    }
    get text() { return this._text; }
    set text(v) {
      let next = v === null || v === undefined ? '' : String(v);
      if (this._maxChars > 0 && next.length > this._maxChars) next = next.slice(0, this._maxChars);
      if (next !== this._text) {
        this._text = next;
        this._markTextDirty();
      }
    }
    get length() { return this._text.length; }
    get numLines() { return this._text ? this._text.split(/\r\n|\r|\n/).length : 1; }
    get textWidth() { return this._text.length * this._fontSize * 0.6; }
    get textHeight() { return this.numLines * this._fontSize * 1.2; }
    get autoSize() { return this._autoSize || 'none'; }
    set autoSize(v) { this._autoSize = String(v || 'none'); }
    get wordWrap() { return Boolean(this._wordWrap); }
    set wordWrap(v) { this._wordWrap = Boolean(v); }
    get multiline() { return Boolean(this._multiline); }
    set multiline(v) { this._multiline = Boolean(v); }
    get selectable() { return this._selectable !== false; }
    set selectable(v) { this._selectable = Boolean(v); }
    get restrict() { return this._restrict !== undefined ? this._restrict : null; }
    set restrict(v) { this._restrict = v === null || v === undefined ? null : String(v); }
    get htmlText() { return this._text; }
    set htmlText(v) {
      let clean = String(v ?? '');
      let prev;
      do {
        prev = clean;
        clean = clean.replace(/<[^>]*>/g, '');
      } while (clean !== prev);
      this.text = clean.replace(/[<>]/g, '');
    }
    get type() { return this._type; }
    set type(v) { const next = v === 'input' ? 'input' : 'dynamic'; if (this._type !== next) { this._type = next; this._markTextDirty(); } }
    get width() { return this._width; }
    set width(v) { const next = Math.max(0, Number(v) || 0); if (this._width !== next) { this._width = next; this._localBBox.w = next; this._markTextDirty(); } }
    get height() { return this._height; }
    set height(v) { const next = Math.max(0, Number(v) || 0); if (this._height !== next) { this._height = next; this._localBBox.h = next; this._markTextDirty(); } }
    get textColor() { return this._textColor; }
    set textColor(v) { const next = Number(v) || 0; if (this._textColor !== next) { this._textColor = next; this._markTextDirty(); } }
    get border() { return this._border; }
    set border(v) { const next = Boolean(v); if (this._border !== next) { this._border = next; this._markTextDirty(); } }
    get borderColor() { return this._borderColor; }
    set borderColor(v) { const next = Number(v) || 0; if (this._borderColor !== next) { this._borderColor = next; this._markTextDirty(); } }
    get background() { return this._background; }
    set background(v) { const next = Boolean(v); if (this._background !== next) { this._background = next; this._markTextDirty(); } }
    get backgroundColor() { return this._backgroundColor; }
    set backgroundColor(v) { const next = Number(v) || 0; if (this._backgroundColor !== next) { this._backgroundColor = next; this._markTextDirty(); } }
    get maxChars() { return this._maxChars; }
    set maxChars(v) { this._maxChars = Math.max(0, Number(v) | 0); }
    get displayAsPassword() { return this._displayAsPassword; }
    set displayAsPassword(v) { const next = Boolean(v); if (this._displayAsPassword !== next) { this._displayAsPassword = next; this._markTextDirty(); } }
    get defaultTextFormat() { return this._defaultTextFormat; }
    set defaultTextFormat(fmt) { this.setTextFormat(fmt); }
    setTextFormat(fmt) {
      if (!fmt) return;
      this._defaultTextFormat = fmt;
      if (fmt.size) this._fontSize = Number(fmt.size) || this._fontSize;
      if (fmt.color !== undefined) this._textColor = Number(fmt.color) || 0;
      if (fmt.align) this._align = String(fmt.align);
      this._markTextDirty();
    }
    getTextFormat() {
      return this._defaultTextFormat || new AS3TextFormat(null, this._fontSize, this._textColor, false, false, false, null, null, this._align);
    }
    replaceText(beginIndex, endIndex, newText) {
      const len = this._text.length;
      const start = Math.max(0, Math.min(len, Number(beginIndex) | 0));
      const end = Math.max(start, Math.min(len, Number(endIndex) | 0));
      this.text = this._text.slice(0, start) + String(newText ?? '') + this._text.slice(end);
    }
    setSelection(beginIndex, endIndex) {
      const len = this._text.length;
      this._selectionBeginIndex = Math.max(0, Math.min(len, Number(beginIndex) | 0));
      this._selectionEndIndex = Math.max(this._selectionBeginIndex, Math.min(len, Number(endIndex) | 0));
    }
    get selectionBeginIndex() { return this._selectionBeginIndex || 0; }
    get selectionEndIndex() { return this._selectionEndIndex !== undefined ? this._selectionEndIndex : this._text.length; }
    get caretIndex() { return this._selectionEndIndex !== undefined ? this._selectionEndIndex : this._text.length; }
    appendText(s) { this.text = this._text + String(s ?? ''); }

    _handleCharInput(key) {
      if (this._type !== 'input') return false;
      let changed = false;
      if (key === 'Backspace' || key === 'Delete') {
        if (this._text.length > 0) {
          this._text = key === 'Delete' && this._selectionBeginIndex === 0 && this._selectionEndIndex === 0
            ? this._text.slice(1)
            : this._text.slice(0, -1);
          changed = true;
        }
      } else if (typeof key === 'string' && key.length === 1 && key >= ' ') {
        if (this._maxChars === 0 || this._text.length < this._maxChars) {
          this._text += key;
          changed = true;
        }
      }
      if (changed) {
        this._selectionBeginIndex = this._text.length;
        this._selectionEndIndex = this._text.length;
        this._markTextDirty();
        this.dispatchEvent(new AS3Event(AS3Event.CHANGE, true));
      }
      return changed;
    }

    _ensureSvg(doc) {
      const el = super._ensureSvg(doc);
      if (el && !this._textEl && doc) {
        this._bgRectEl = doc.createElementNS(SVG_NS, 'rect');
        this._bgRectEl.setAttribute('rx', '3');
        this._textEl = doc.createElementNS(SVG_NS, 'text');
        this._textEl.setAttribute('font-family', 'system-ui, sans-serif');
        this._caretEl = doc.createElementNS(SVG_NS, 'line');
        this._caretEl.setAttribute('stroke', '#38bdf8');
        this._caretEl.setAttribute('stroke-width', '1.5');
        this._caretEl.setAttribute('display', 'none');
        el.appendChild(this._bgRectEl);
        el.appendChild(this._textEl);
        el.appendChild(this._caretEl);
      }
      return el;
    }

    _syncSvg(doc) {
      if (
        this._svgEl &&
        !this._subtreeDirty &&
        !this._textDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty
      ) {
        return;
      }
      super._syncSvg(doc);
      if (!this._textEl) return;
      if (this._textDirty) {
        const bx = this._localBBox.x || 0;
        const by = this._localBBox.y || 0;
        const bw = Math.max(20, this._width || 120);
        const bh = Math.max(this._fontSize + 6, this._height || 24);
        const showBox = this._border || this._background || this._type === 'input';
        if (showBox) {
          this._bgRectEl.setAttribute('x', fmtN(bx));
          this._bgRectEl.setAttribute('y', fmtN(by));
          this._bgRectEl.setAttribute('width', fmtN(bw));
          this._bgRectEl.setAttribute('height', fmtN(bh));
          this._bgRectEl.setAttribute('fill', this._background ? hexFromRgbInt(this._backgroundColor) : 'transparent');
          if (this._focused) {
            this._bgRectEl.setAttribute('stroke', '#38bdf8');
            this._bgRectEl.setAttribute('stroke-width', '1.5');
          } else if (this._border) {
            this._bgRectEl.setAttribute('stroke', hexFromRgbInt(this._borderColor));
            this._bgRectEl.setAttribute('stroke-width', '1');
          } else {
            this._bgRectEl.setAttribute('stroke', 'none');
            this._bgRectEl.setAttribute('stroke-width', '0');
          }
          if (this._type === 'input') {
            this._bgRectEl.setAttribute('cursor', 'text');
          } else {
            this._bgRectEl.removeAttribute('cursor');
          }
          this._bgRectEl.removeAttribute('display');
        } else {
          this._bgRectEl.setAttribute('display', 'none');
        }

        const anchor = this._align === 'right' ? 'end' : this._align === 'center' ? 'middle' : 'start';
        const tx = this._align === 'right' ? bx + bw - 4 : this._align === 'center' ? bx + bw / 2 : bx + 4;
        const shown = this._displayAsPassword ? '•'.repeat(this._text.length) : this._text;
        const lineH = Math.max(12, this._fontSize * 1.18);
        const charW = Math.max(4, this._fontSize * 0.56);
        const maxCharsPerLine = Math.max(1, Math.floor((bw - 8) / charW));
        const shouldWrap = Boolean((this._multiline || this._wordWrap) && (shown.indexOf('\n') >= 0 || shown.indexOf('\r') >= 0 || shown.length > maxCharsPerLine));

        this._textEl.setAttribute('x', fmtN(tx));
        this._textEl.setAttribute('fill', hexFromRgbInt(this._textColor));
        this._textEl.setAttribute('font-size', String(this._fontSize));
        this._textEl.setAttribute('text-anchor', anchor);
        if (this._type === 'input') {
          this._textEl.setAttribute('cursor', 'text');
        } else {
          this._textEl.removeAttribute('cursor');
        }
        if (this._defaultTextFormat && this._defaultTextFormat.bold) {
          this._textEl.setAttribute('font-weight', '700');
        }

        while (this._textEl.firstChild) this._textEl.removeChild(this._textEl.firstChild);
        if (shouldWrap && doc) {
          const rawParas = shown.split(/\r\n|\r|\n/);
          const lines = [];
          for (let p = 0; p < rawParas.length; p++) {
            const words = rawParas[p].split(/\s+/);
            let cur = '';
            for (let w = 0; w < words.length; w++) {
              const word = words[w];
              if (!cur) {
                cur = word;
              } else if (cur.length + 1 + word.length <= maxCharsPerLine) {
                cur += ' ' + word;
              } else {
                lines.push(cur);
                cur = word;
              }
            }
            lines.push(cur);
          }
          const firstY = by + Math.min(bh - 2, Math.max(this._fontSize * 0.92, lineH * 0.85));
          this._textEl.setAttribute('y', fmtN(firstY));
          for (let li = 0; li < lines.length; li++) {
            const tsp = doc.createElementNS(SVG_NS, 'tspan');
            tsp.setAttribute('x', fmtN(tx));
            tsp.setAttribute('dy', li === 0 ? '0' : fmtN(lineH));
            tsp.textContent = lines[li];
            this._textEl.appendChild(tsp);
          }
        } else {
          const ty = by + Math.min(bh - 2, Math.max(this._fontSize * 0.88, bh * 0.72));
          this._textEl.setAttribute('y', fmtN(ty));
          this._textEl.textContent = shown;
        }

        if (this._focused && this._type === 'input') {
          const estX = Math.min(bx + bw - 3, tx + shown.length * charW + 2);
          this._caretEl.setAttribute('x1', fmtN(estX));
          this._caretEl.setAttribute('x2', fmtN(estX));
          this._caretEl.setAttribute('y1', fmtN(by + 3));
          this._caretEl.setAttribute('y2', fmtN(by + bh - 3));
          this._caretEl.removeAttribute('display');
        } else {
          this._caretEl.setAttribute('display', 'none');
        }
        this._textDirty = false;
      }
      this._subtreeDirty = false;
    }
  }

  class AS3BitmapData {
    constructor(width, height, transparent, fillColor, embeddedEntry) {
      const hasEmbedded = Boolean(embeddedEntry && embeddedEntry.u);
      const rawW = Number(width) || (hasEmbedded ? Number(embeddedEntry.w) : 1);
      const rawH = Number(height) || (hasEmbedded ? Number(embeddedEntry.h) : 1);
      this.width = clampNum(Math.floor(rawW), 1, 4096) | 0;
      this.height = clampNum(Math.floor(rawH), 1, 4096) | 0;
      this.transparent = transparent === undefined ? true : Boolean(transparent);
      const rawFill = fillColor === undefined ? 0xffffffff : (Number(fillColor) >>> 0);
      this._fillColor = this.transparent ? rawFill : ((rawFill | 0xff000000) >>> 0);
      this._pixels = null; // Lazy Uint32Array(w*h) in 0xAARRGGBB — 0 bytes allocated for embedded sprites!
      this._dataUrl = hasEmbedded ? String(embeddedEntry.u) : null;
      this._dirty = !hasEmbedded;
      this._rev = 1;
      this._locked = false;
      this._disposed = false;
    }

    get rect() { return new AS3Rectangle(0, 0, this.width, this.height); }

    _ensurePixels() {
      if (this._disposed) return null;
      if (!this._pixels) {
        this._pixels = new Uint32Array(this.width * this.height);
        this._pixels.fill(this._fillColor);
      }
      return this._pixels;
    }

    _touch() {
      this._dirty = true;
      this._dataUrl = null;
      if (!this._locked) this._rev++;
    }

    lock() { this._locked = true; }
    unlock() {
      this._locked = false;
      if (this._dirty) this._rev++;
    }

    dispose() {
      this._pixels = null;
      this._dataUrl = null;
      this._disposed = true;
      this.width = 0;
      this.height = 0;
      this._rev++;
    }

    getPixel32(x, y) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return 0;
      if (!this._pixels) return this._fillColor >>> 0;
      return this._pixels[iy * this.width + ix] >>> 0;
    }

    getPixel(x, y) {
      return this.getPixel32(x, y) & 0x00ffffff;
    }

    setPixel32(x, y, color) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
      const px = this._ensurePixels();
      const raw = Number(color) >>> 0;
      px[iy * this.width + ix] = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
      this._touch();
    }

    setPixel(x, y, color) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
      const px = this._ensurePixels();
      const idx = iy * this.width + ix;
      const alpha = this.transparent ? (px[idx] & 0xff000000) : 0xff000000;
      px[idx] = (alpha | (Number(color) & 0x00ffffff)) >>> 0;
      this._touch();
    }

    fillRect(rect, color) {
      if (this._disposed || !rect) return;
      const x0 = Math.max(0, Math.floor(Number(rect.x) || 0));
      const y0 = Math.max(0, Math.floor(Number(rect.y) || 0));
      const x1 = Math.min(this.width, Math.floor((Number(rect.x) || 0) + (Number(rect.width) || 0)));
      const y1 = Math.min(this.height, Math.floor((Number(rect.y) || 0) + (Number(rect.height) || 0)));
      if (x1 <= x0 || y1 <= y0) return;
      const raw = Number(color) >>> 0;
      const c = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
      if (!this._pixels && x0 === 0 && y0 === 0 && x1 === this.width && y1 === this.height) {
        this._fillColor = c;
        this._touch();
        return;
      }
      const px = this._ensurePixels();
      for (let y = y0; y < y1; y++) {
        px.fill(c, y * this.width + x0, y * this.width + x1);
      }
      this._touch();
    }

    copyPixels(srcBmd, srcRect, destPt, alphaBmd, alphaPt, mergeAlpha) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const dst = this._ensurePixels();
      const src = srcBmd._ensurePixels();
      const doMerge = Boolean(mergeAlpha);
      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          const sc = src[sRow + sx] >>> 0;
          if (!doMerge) {
            dst[dRow + dx] = this.transparent ? sc : ((sc | 0xff000000) >>> 0);
          } else {
            const sa = (sc >>> 24) & 0xff;
            if (sa === 0) continue;
            if (sa === 255) {
              dst[dRow + dx] = this.transparent ? sc : ((sc | 0xff000000) >>> 0);
            } else {
              const dc = dst[dRow + dx] >>> 0;
              const da = (dc >>> 24) & 0xff;
              const inv = 255 - sa;
              const outA = Math.min(255, sa + ((da * inv) >> 8));
              const outR = (((sc >>> 16) & 0xff) * sa + ((dc >>> 16) & 0xff) * inv) >> 8;
              const outG = (((sc >>> 8) & 0xff) * sa + ((dc >>> 8) & 0xff) * inv) >> 8;
              const outB = ((sc & 0xff) * sa + (dc & 0xff) * inv) >> 8;
              dst[dRow + dx] = (((this.transparent ? outA : 255) << 24) | (outR << 16) | (outG << 8) | outB) >>> 0;
            }
          }
        }
      }
      this._touch();
      void alphaBmd;
      void alphaPt;
    }

    getColorBoundsRect(mask, color, findColor) {
      if (this._disposed) return new AS3Rectangle(0, 0, 0, 0);
      const m = Number(mask) >>> 0;
      const target = ((Number(color) >>> 0) & m) >>> 0;
      const wantMatch = findColor === undefined ? true : Boolean(findColor);
      let minX = this.width, minY = this.height, maxX = -1, maxY = -1;
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const v = (this.getPixel32(x, y) & m) >>> 0;
          if (wantMatch ? v === target : v !== target) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX) return new AS3Rectangle(0, 0, 0, 0);
      return new AS3Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1);
    }

    hitTest(firstPt, firstAlphaThreshold, secondObj, secondBmdPt, secondAlphaThreshold) {
      if (this._disposed || !firstPt || !secondObj) return false;
      const fx = Math.floor(Number(firstPt.x) || 0);
      const fy = Math.floor(Number(firstPt.y) || 0);
      const a1 = Number(firstAlphaThreshold) >>> 0;
      if (secondObj instanceof AS3Point) {
        const px = Math.floor(secondObj.x) - fx;
        const py = Math.floor(secondObj.y) - fy;
        if (px < 0 || py < 0 || px >= this.width || py >= this.height) return false;
        return ((this.getPixel32(px, py) >>> 24) & 0xff) >= a1;
      }
      if (secondObj instanceof AS3Rectangle) {
        const x0 = Math.max(0, Math.floor(secondObj.x) - fx);
        const y0 = Math.max(0, Math.floor(secondObj.y) - fy);
        const x1 = Math.min(this.width, Math.ceil(secondObj.x + secondObj.width) - fx);
        const y1 = Math.min(this.height, Math.ceil(secondObj.y + secondObj.height) - fy);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            if (((this.getPixel32(x, y) >>> 24) & 0xff) >= a1) return true;
          }
        }
        return false;
      }
      if (secondObj instanceof AS3BitmapData && !secondObj._disposed) {
        const sx = secondBmdPt ? Math.floor(Number(secondBmdPt.x) || 0) : 0;
        const sy = secondBmdPt ? Math.floor(Number(secondBmdPt.y) || 0) : 0;
        const a2 = secondAlphaThreshold === undefined ? 1 : (Number(secondAlphaThreshold) >>> 0);
        const x0 = Math.max(fx, sx);
        const y0 = Math.max(fy, sy);
        const x1 = Math.min(fx + this.width, sx + secondObj.width);
        const y1 = Math.min(fy + this.height, sy + secondObj.height);
        for (let wy = y0; wy < y1; wy++) {
          for (let wx = x0; wx < x1; wx++) {
            const p1 = (this.getPixel32(wx - fx, wy - fy) >>> 24) & 0xff;
            if (p1 >= a1) {
              const p2 = (secondObj.getPixel32(wx - sx, wy - sy) >>> 24) & 0xff;
              if (p2 >= a2) return true;
            }
          }
        }
        return false;
      }
      return false;
    }

    clone() {
      const copy = new AS3BitmapData(this.width, this.height, this.transparent, this._fillColor);
      if (this._pixels) {
        copy._pixels = new Uint32Array(this._pixels);
        copy._dirty = true;
      } else if (this._dataUrl) {
        copy._dataUrl = this._dataUrl;
        copy._dirty = false;
      }
      return copy;
    }

    toDataUrl() {
      if (this._disposed || this.width <= 0 || this.height <= 0) return '';
      if (!this._dirty && this._dataUrl) return this._dataUrl;
      this._dataUrl = encodeRgbaToPngDataUrl(this.width, this.height, this._pixels, this._fillColor);
      this._dirty = false;
      return this._dataUrl;
    }
  }

  class AS3Bitmap extends AS3DisplayObject {
    constructor(vm, bitmapData, pixelSnapping, smoothing) {
      super(vm);
      this._bitmapData = bitmapData || null;
      this.pixelSnapping = pixelSnapping || 'auto';
      this.smoothing = Boolean(smoothing);
      this._imgEl = null;
      this._syncedRev = -1;
      this._updateBBoxFromBitmapData();
    }

    _updateBBoxFromBitmapData() {
      const bmd = this._bitmapData;
      if (bmd && !bmd._disposed) {
        this._localBBox = { x: 0, y: 0, w: bmd.width, h: bmd.height };
      } else {
        this._localBBox = { x: 0, y: 0, w: 0, h: 0 };
      }
    }

    get bitmapData() { return this._bitmapData; }
    set bitmapData(v) {
      this._bitmapData = v || null;
      this._syncedRev = -1;
      this._updateBBoxFromBitmapData();
      this._markSubtreeDirty();
    }

    _getLocalBounds() {
      this._updateBBoxFromBitmapData();
      return this._localBBox;
    }

    _ensureSvg(doc) {
      const el = super._ensureSvg(doc);
      if (el && doc && !this._imgEl) {
        this._imgEl = doc.createElementNS(SVG_NS, 'image');
        this._imgEl.setAttribute('x', '0');
        this._imgEl.setAttribute('y', '0');
        this._imgEl.setAttribute('preserveAspectRatio', 'none');
        el.appendChild(this._imgEl);
      }
      return el;
    }

    _syncSvg(doc) {
      const bmd = this._bitmapData;
      const bmdChanged = Boolean(bmd && bmd._rev !== this._syncedRev) || (!bmd && this._syncedRev !== 0);
      if (
        this._svgEl &&
        !bmdChanged &&
        !this._subtreeDirty &&
        !this._transformDirty &&
        !this._blendDirty &&
        !this._fxDirty &&
        !this._maskDirty
      ) {
        return;
      }
      super._syncSvg(doc);
      if (!this._imgEl) return;
      if (bmdChanged) {
        if (bmd && !bmd._disposed && bmd.width > 0 && bmd.height > 0) {
          const url = bmd.toDataUrl();
          this._imgEl.setAttribute('width', String(bmd.width));
          this._imgEl.setAttribute('height', String(bmd.height));
          this._imgEl.setAttribute('href', url);
          this._imgEl.setAttribute('image-rendering', this.smoothing ? 'auto' : 'pixelated');
          this._imgEl.removeAttribute('display');
          this._syncedRev = bmd._rev;
        } else {
          this._imgEl.setAttribute('display', 'none');
          this._syncedRev = 0;
        }
        this._updateBBoxFromBitmapData();
      }
      this._subtreeDirty = false;
    }
  }

  class AS3LoaderInfo extends BaseDispatcher {
    constructor(vm) {
      super();
      this._vm = vm;
      const prog = (vm && vm.program) || {};
      const totalBytes = Number(prog.fl) > 0 ? Number(prog.fl) : 65536;
      this.bytesLoaded = totalBytes;
      this.bytesTotal = totalBytes;
      this.swfVersion = prog.v || prog.swfVer || 10;
      this.actionScriptVersion = 3;
      this.frameRate = prog.fps || (vm && vm.fps) || 30;
      this.width = (vm && vm.width) || prog.w || 550;
      this.height = (vm && vm.height) || prog.h || 400;
      this.url = `http://localhost/${(prog.title || 'movie').replace(/[^a-zA-Z0-9._-]/g, '_')}.swf`;
      this.loaderURL = this.url;
      this.contentType = 'application/x-shockwave-flash';
      this.parameters = {};
      this.sharedEvents = new BaseDispatcher();
      this.uncaughtErrorEvents = new BaseDispatcher();
      this.childAllowsParent = true;
      this.parentAllowsChild = true;
      this.sameDomain = true;
      this.loader = null;
    }
    get content() { return this._vm ? this._vm.rootDoc : null; }
    get applicationDomain() { return this._vm ? this._vm._currentDomain : null; }
  }

  class AS3Loader extends AS3DisplayObjectContainer {
    constructor(vm) {
      super(vm);
      this.content = null;
      const info = new BaseDispatcher();
      info.loader = this;
      info.content = null;
      info.bytesLoaded = 0;
      info.bytesTotal = 0;
      info.width = 0;
      info.height = 0;
      info.url = '';
      info.contentType = '';
      this.contentLoaderInfo = info;
    }

    unload() {
      if (this.content && this.content.parent === this) {
        this.removeChild(this.content);
      }
      this.content = null;
      this.contentLoaderInfo.content = null;
      this.contentLoaderInfo.bytesLoaded = 0;
      this.contentLoaderInfo.bytesTotal = 0;
      this.contentLoaderInfo.width = 0;
      this.contentLoaderInfo.height = 0;
      this.contentLoaderInfo.dispatchEvent(new AS3Event(AS3Event.UNLOAD, false));
    }

    unloadAndStop() {
      this.unload();
    }

    loadBytes(byteArray) {
      let bytes = null;
      if (byteArray instanceof AS3ByteArray) {
        bytes = byteArray._buf.subarray(0, byteArray._len);
      } else if (byteArray instanceof Uint8Array) {
        bytes = byteArray;
      }
      if (!bytes || !bytes.length) {
        this.contentLoaderInfo.dispatchEvent(new AS3IOErrorEvent(AS3IOErrorEvent.IO_ERROR, false, false, 'Empty ByteArray in Loader.loadBytes'));
        return;
      }
      const img = sniffImageBytes(bytes);
      if (!img) {
        if (this._vm) this._vm._warnings.push('Loader.loadBytes: unsupported binary format (supports PNG/JPEG/GIF/WebP offline)');
        this.contentLoaderInfo.dispatchEvent(new AS3IOErrorEvent(AS3IOErrorEvent.IO_ERROR, false, false, 'Unsupported Loader.loadBytes format'));
        return;
      }
      if (this.content && this.content.parent === this) this.removeChild(this.content);
      const bmd = new AS3BitmapData(img.width, img.height, true, 0, { w: img.width, h: img.height, u: img.dataUrl });
      const bmp = new AS3Bitmap(this._vm, bmd, 'auto', true);
      if (this._vm) {
        const bmdCls = this._vm._classes.get('flash.display.BitmapData');
        const bmpCls = this._vm._classes.get('flash.display.Bitmap');
        if (bmdCls) bmd._as3Class = bmdCls;
        if (bmpCls) bmp._as3Class = bmpCls;
      }
      this.content = bmp;
      this.addChild(bmp);
      const info = this.contentLoaderInfo;
      info.content = bmp;
      info.width = img.width;
      info.height = img.height;
      info.bytesLoaded = bytes.length;
      info.bytesTotal = bytes.length;
      info.contentType = img.mime;
      info.dispatchEvent(new AS3Event(AS3Event.OPEN, false));
      info.dispatchEvent(new AS3ProgressEvent(AS3ProgressEvent.PROGRESS, false, false, bytes.length, bytes.length));
      info.dispatchEvent(new AS3Event(AS3Event.INIT, false));
      info.dispatchEvent(new AS3Event(AS3Event.COMPLETE, false));
    }

    load(req) {
      const url = (req && req.url) || 'unknown';
      if (this._vm) {
        this._vm._warnings.push(`Blocked offline Loader.load request: ${url}`);
        if (this._vm._rtExternalCalls.size < 16) this._vm._rtExternalCalls.add(`Loader(${String(url).slice(0, 64)})`);
      }
      this.contentLoaderInfo.dispatchEvent(new AS3IOErrorEvent(AS3IOErrorEvent.IO_ERROR, false, false, `Offline network blocked: ${url}`));
    }
  }

  class AS3Stage extends AS3DisplayObjectContainer {
    constructor(vm, w, h, fps) {
      super(vm);
      this._isStage = true;
      this.name = 'stage';
      this.stageWidth = w || 800;
      this.stageHeight = h || 480;
      this.frameRate = fps || 24;
      this.scaleMode = 'showAll';
      this.align = '';
      this._focus = null;
    }
    get quality() { return this._vm ? this._vm._quality : 'HIGH'; }
    set quality(v) { if (this._vm) this._vm.setQuality(v); }
    get focus() { return this._focus; }
    set focus(target) {
      if (this._focus && this._focus._focused) {
        this._focus._focused = false;
        if (typeof this._focus._markTextDirty === 'function') this._focus._markTextDirty();
        else this._focus._textDirty = true;
      }
      this._focus = target || null;
      if (this._focus && this._focus._type === 'input') {
        this._focus._focused = true;
        if (typeof this._focus._markTextDirty === 'function') this._focus._markTextDirty();
        else this._focus._textDirty = true;
      }
    }
    invalidate() {
      this._invalidated = true;
      this._markSubtreeDirty();
    }
  }

  const AS3Keyboard = Object.freeze({
    BACKSPACE: 8, TAB: 9, ENTER: 13, SHIFT: 16, CONTROL: 17, ESCAPE: 27, SPACE: 32,
    PAGE_UP: 33, PAGE_DOWN: 34, END: 35, HOME: 36,
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, DELETE: 46,
    NUMBER_0: 48, NUMBER_1: 49, NUMBER_2: 50, NUMBER_3: 51, NUMBER_4: 52,
    NUMBER_5: 53, NUMBER_6: 54, NUMBER_7: 55, NUMBER_8: 56, NUMBER_9: 57,
    A: 65, B: 66, C: 67, D: 68, E: 69, F: 70, G: 71, H: 72, I: 73, J: 74,
    K: 75, L: 76, M: 77, N: 78, O: 79, P: 80, Q: 81, R: 82, S: 83, T: 84,
    U: 85, V: 86, W: 87, X: 88, Y: 89, Z: 90,
  });

  // ---------------------------------------------------------------------------
  // 4. AS3 Class Descriptor & AVM2 Bytecode Execution Engine
  // ---------------------------------------------------------------------------
  let _classUidSeq = 0;

  class AS3ClassDescriptor {
    constructor(opts) {
      this._uid = ++_classUidSeq;
      this.qname = opts.qname;
      this.simpleName = opts.simpleName || opts.qname.split('.').pop();
      this.superClass = opts.superClass || null;
      this.interfaces = opts.interfaces || [];
      this.abc = opts.abc || null;
      this.instInfo = opts.instInfo || null;
      this.classInfo = opts.classInfo || null;
      this.nativeCtor = opts.nativeCtor || null;
      this.staticObj = opts.staticObj || {};
      if (this.staticObj && (typeof this.staticObj === 'object' || typeof this.staticObj === 'function')) {
        try {
          Object.defineProperty(this.staticObj, '_classDesc', {
            value: this,
            writable: true,
            configurable: true,
            enumerable: false,
          });
        } catch (_) {}
      }
      this.instanceTraits = new Map();
      this.privateTraits = new Map();
      this.staticTraits = new Map();
      this.instanceSlots = []; // 1-based slotId -> trait
      this.staticSlots = [];
      this.cinitDone = false;
      this.symbolCharId = opts.symbolCharId || 0;
      this.scopeChain = opts.scopeChain || [];
    }
    _privKey(name) {
      return `__p${this._uid}_${name}`;
    }
  }

  class AVM2BudgetExceededError extends Error {
    constructor(limit) {
      super(`AVM2 instruction budget exceeded (${limit} ops)`);
      this.name = 'AVM2BudgetExceededError';
    }
  }

  // ---------------------------------------------------------------------------
  // 4b. Everyday AS3 Data & Offline Persistence APIs:
  //     flash.utils.Endian, flash.utils.ByteArray, flash.net.SharedObject,
  //     __AS3__.vec.Vector
  // ---------------------------------------------------------------------------
  const AS3Endian = {
    BIG_ENDIAN: 'bigEndian',
    LITTLE_ENDIAN: 'littleEndian',
  };

  const MAX_BYTEARRAY_BYTES = 32 * 1024 * 1024;

  function encodeUtf8Bytes(str) {
    const s = String(str == null ? '' : str);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function decodeUtf8Bytes(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      try { return new TextDecoder('utf-8').decode(bytes); } catch (_) {}
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  class AS3ByteArray {
    constructor() {
      this._buf = new Uint8Array(64);
      this._len = 0;
      this._pos = 0;
      this._endian = AS3Endian.BIG_ENDIAN;
      this.objectEncoding = 3;
    }
    get endian() { return this._endian; }
    set endian(v) { this._endian = v === AS3Endian.LITTLE_ENDIAN ? AS3Endian.LITTLE_ENDIAN : AS3Endian.BIG_ENDIAN; }
    get position() { return this._pos; }
    set position(v) { this._pos = Math.max(0, Math.min(MAX_BYTEARRAY_BYTES, Number(v) >>> 0)); }
    get length() { return this._len; }
    set length(v) {
      const next = Math.max(0, Math.min(MAX_BYTEARRAY_BYTES, Number(v) >>> 0));
      if (next > this._buf.length) this._ensureCap(next);
      if (next < this._len) this._buf.fill(0, next, this._len);
      this._len = next;
      if (this._pos > this._len) this._pos = this._len;
    }
    get bytesAvailable() { return Math.max(0, this._len - this._pos); }
    _isLE() { return this._endian === AS3Endian.LITTLE_ENDIAN; }
    _ensureCap(needed) {
      if (needed > MAX_BYTEARRAY_BYTES) throw new RangeError('ByteArray exceeds 32 MB offline safety cap');
      if (needed <= this._buf.length) return;
      let cap = Math.max(64, this._buf.length);
      while (cap < needed) cap = Math.min(MAX_BYTEARRAY_BYTES, cap * 2);
      const next = new Uint8Array(cap);
      next.set(this._buf.subarray(0, this._len), 0);
      this._buf = next;
    }
    _advanceWrite(n) {
      this._pos += n;
      if (this._pos > this._len) this._len = this._pos;
    }
    clear() { this._len = 0; this._pos = 0; }
    writeByte(v) {
      this._ensureCap(this._pos + 1);
      this._buf[this._pos] = Number(v) & 0xff;
      this._advanceWrite(1);
    }
    writeBoolean(v) { this.writeByte(v ? 1 : 0); }
    writeShort(v) {
      this._ensureCap(this._pos + 2);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setInt16(this._pos, Number(v) | 0, this._isLE());
      this._advanceWrite(2);
    }
    writeInt(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setInt32(this._pos, Number(v) | 0, this._isLE());
      this._advanceWrite(4);
    }
    writeUnsignedInt(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setUint32(this._pos, Number(v) >>> 0, this._isLE());
      this._advanceWrite(4);
    }
    writeFloat(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setFloat32(this._pos, Number(v) || 0, this._isLE());
      this._advanceWrite(4);
    }
    writeDouble(v) {
      this._ensureCap(this._pos + 8);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setFloat64(this._pos, Number(v) || 0, this._isLE());
      this._advanceWrite(8);
    }
    writeUTFBytes(str) {
      const bytes = encodeUtf8Bytes(str);
      this._ensureCap(this._pos + bytes.length);
      this._buf.set(bytes, this._pos);
      this._advanceWrite(bytes.length);
    }
    writeUTF(str) {
      const bytes = encodeUtf8Bytes(str);
      this.writeShort(bytes.length & 0xffff);
      this._ensureCap(this._pos + bytes.length);
      this._buf.set(bytes, this._pos);
      this._advanceWrite(bytes.length);
    }
    writeBytes(src, offset, len) {
      if (!(src instanceof AS3ByteArray)) return;
      const off = Math.max(0, Number(offset) >>> 0);
      const avail = Math.max(0, src._len - off);
      const count = len && Number(len) > 0 ? Math.min(avail, Number(len) >>> 0) : avail;
      if (count <= 0) return;
      this._ensureCap(this._pos + count);
      this._buf.set(src._buf.subarray(off, off + count), this._pos);
      this._advanceWrite(count);
    }
    readUnsignedByte() {
      if (this._pos + 1 > this._len) return 0;
      return this._buf[this._pos++];
    }
    readByte() {
      const b = this.readUnsignedByte();
      return b & 0x80 ? b - 256 : b;
    }
    readBoolean() { return this.readUnsignedByte() !== 0; }
    readUnsignedShort() {
      if (this._pos + 2 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getUint16(this._pos, this._isLE());
      this._pos += 2;
      return v;
    }
    readShort() {
      if (this._pos + 2 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getInt16(this._pos, this._isLE());
      this._pos += 2;
      return v;
    }
    readInt() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getInt32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readUnsignedInt() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getUint32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readFloat() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getFloat32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readDouble() {
      if (this._pos + 8 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getFloat64(this._pos, this._isLE());
      this._pos += 8;
      return v;
    }
    readUTFBytes(len) {
      const count = Math.min(this.bytesAvailable, Math.max(0, Number(len) >>> 0));
      const slice = this._buf.subarray(this._pos, this._pos + count);
      this._pos += count;
      return decodeUtf8Bytes(slice);
    }
    readUTF() {
      const byteLen = this.readUnsignedShort();
      return this.readUTFBytes(byteLen);
    }
    readBytes(dest, offset, len) {
      if (!(dest instanceof AS3ByteArray)) return;
      const count = len && Number(len) > 0 ? Math.min(this.bytesAvailable, Number(len) >>> 0) : this.bytesAvailable;
      if (count <= 0) return;
      const off = Math.max(0, Number(offset) >>> 0);
      dest._ensureCap(off + count);
      dest._buf.set(this._buf.subarray(this._pos, this._pos + count), off);
      if (off + count > dest._len) dest._len = off + count;
      this._pos += count;
    }
    compress(algorithm) {
      const alg = String(algorithm || 'zlib').toLowerCase();
      const wrapZlib = alg !== 'deflate';
      const out = _deflateStoredBytes(this._buf, this._len, wrapZlib);
      this._buf = out;
      this._len = out.length;
      this._pos = out.length;
    }
    uncompress(algorithm) {
      const alg = String(algorithm || 'zlib').toLowerCase();
      const raw = alg === 'deflate';
      const out = _inflateDeflateBytes(this._buf, this._len, raw);
      this._buf = out;
      this._len = out.length;
      this._pos = 0;
    }
    deflate() { this.compress('deflate'); }
    inflate() { this.uncompress('deflate'); }
    toString() {
      return decodeUtf8Bytes(this._buf.subarray(0, this._len));
    }
  }

  // Pure-JS RFC 1950 (zlib) + RFC 1951 (DEFLATE / Inflate: stored, fixed & dynamic Huffman)
  const _INF_LEN_BASE = new Uint16Array([3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]);
  const _INF_LEN_EXTRA = new Uint8Array([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]);
  const _INF_DIST_BASE = new Uint16Array([1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]);
  const _INF_DIST_EXTRA = new Uint8Array([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]);
  const _INF_CL_ORDER = new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);

  function _buildHuffTable(lengths, numSyms) {
    const counts = new Int32Array(16);
    let maxLen = 0;
    for (let i = 0; i < numSyms; i++) {
      const l = lengths[i];
      if (l > 0) {
        counts[l]++;
        if (l > maxLen) maxLen = l;
      }
    }
    const offsets = new Int32Array(16);
    let total = 0;
    for (let l = 1; l <= maxLen; l++) {
      offsets[l] = total;
      total += counts[l];
    }
    const symbols = new Int32Array(total);
    for (let i = 0; i < numSyms; i++) {
      const l = lengths[i];
      if (l > 0) symbols[offsets[l]++] = i;
    }
    return { counts, symbols, maxLen };
  }

  let _fixedLitHuff = null;
  let _fixedDistHuff = null;
  function _ensureFixedHuffs() {
    if (_fixedLitHuff) return;
    const ll = new Uint8Array(288);
    for (let i = 0; i <= 143; i++) ll[i] = 8;
    for (let i = 144; i <= 255; i++) ll[i] = 9;
    for (let i = 256; i <= 279; i++) ll[i] = 7;
    for (let i = 280; i <= 287; i++) ll[i] = 8;
    _fixedLitHuff = _buildHuffTable(ll, 288);
    const dl = new Uint8Array(32);
    dl.fill(5);
    _fixedDistHuff = _buildHuffTable(dl, 32);
  }

  function _adler32Bytes(buf, len) {
    let a = 1, b = 0;
    for (let i = 0; i < len; i++) {
      a = (a + buf[i]) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  function _deflateStoredBytes(src, len, wrapZlib) {
    const numBlocks = Math.max(1, Math.ceil(len / 65535));
    const totalLen = (wrapZlib ? 6 : 0) + numBlocks * 5 + len;
    const out = new Uint8Array(totalLen);
    let op = 0;
    if (wrapZlib) {
      out[op++] = 0x78;
      out[op++] = 0x01;
    }
    let ip = 0;
    for (let b = 0; b < numBlocks; b++) {
      const chunk = Math.min(65535, len - ip);
      const isLast = (b === numBlocks - 1) ? 1 : 0;
      out[op++] = isLast;
      out[op++] = chunk & 0xff;
      out[op++] = (chunk >>> 8) & 0xff;
      const nchunk = (~chunk) & 0xffff;
      out[op++] = nchunk & 0xff;
      out[op++] = (nchunk >>> 8) & 0xff;
      if (chunk > 0) {
        out.set(src.subarray(ip, ip + chunk), op);
        op += chunk;
        ip += chunk;
      }
    }
    if (wrapZlib) {
      const adler = _adler32Bytes(src, len);
      out[op++] = (adler >>> 24) & 0xff;
      out[op++] = (adler >>> 16) & 0xff;
      out[op++] = (adler >>> 8) & 0xff;
      out[op++] = adler & 0xff;
    }
    return out;
  }

  function _inflateDeflateBytes(src, len, raw) {
    let pos = 0;
    if (!raw) {
      if (len < 2) throw new Error('Invalid zlib header');
      const cmf = src[0];
      const flg = src[1];
      if ((cmf & 0x0f) !== 8 || (((cmf << 8) | flg) % 31) !== 0) {
        throw new Error('Invalid zlib stream');
      }
      pos = (flg & 0x20) ? 6 : 2;
    }
    let bitBuf = 0;
    let bitCnt = 0;
    const readBits = (n) => {
      while (bitCnt < n) {
        if (pos >= len) throw new Error('Unexpected EOF in DEFLATE stream');
        bitBuf |= src[pos++] << bitCnt;
        bitCnt += 8;
      }
      const v = bitBuf & ((1 << n) - 1);
      bitBuf >>>= n;
      bitCnt -= n;
      return v;
    };
    const decodeHuff = (huff) => {
      let code = 0, first = 0, index = 0;
      for (let l = 1; l <= huff.maxLen; l++) {
        code |= readBits(1);
        const cnt = huff.counts[l];
        if (code - cnt < first) return huff.symbols[index + (code - first)];
        index += cnt;
        first = (first + cnt) << 1;
        code <<= 1;
      }
      throw new Error('Invalid DEFLATE Huffman symbol');
    };

    let outCap = Math.min(MAX_BYTEARRAY_BYTES, Math.max(256, len * 2));
    let out = new Uint8Array(outCap);
    let outLen = 0;
    const ensureOut = (need) => {
      if (need > MAX_BYTEARRAY_BYTES) throw new RangeError('Inflated ByteArray exceeds 8 MB safety cap');
      if (need <= out.length) return;
      let nextCap = out.length;
      while (nextCap < need) nextCap = Math.min(MAX_BYTEARRAY_BYTES, nextCap * 2);
      const next = new Uint8Array(nextCap);
      next.set(out.subarray(0, outLen));
      out = next;
    };

    let bfinal = 0;
    while (!bfinal) {
      bfinal = readBits(1);
      const btype = readBits(2);
      if (btype === 0) {
        bitBuf = 0;
        bitCnt = 0;
        if (pos + 4 > len) throw new Error('Truncated stored DEFLATE block');
        const blen = src[pos] | (src[pos + 1] << 8);
        const nlen = src[pos + 2] | (src[pos + 3] << 8);
        pos += 4;
        if (((blen ^ 0xffff) & 0xffff) !== nlen) throw new Error('Corrupt stored DEFLATE block length');
        if (pos + blen > len) throw new Error('Truncated stored DEFLATE payload');
        ensureOut(outLen + blen);
        out.set(src.subarray(pos, pos + blen), outLen);
        outLen += blen;
        pos += blen;
      } else if (btype === 1 || btype === 2) {
        let litHuff, distHuff;
        if (btype === 1) {
          _ensureFixedHuffs();
          litHuff = _fixedLitHuff;
          distHuff = _fixedDistHuff;
        } else {
          const hlit = readBits(5) + 257;
          const hdist = readBits(5) + 1;
          const hclen = readBits(4) + 4;
          const clLens = new Uint8Array(19);
          for (let i = 0; i < hclen; i++) clLens[_INF_CL_ORDER[i]] = readBits(3);
          const clHuff = _buildHuffTable(clLens, 19);
          const totalSyms = hlit + hdist;
          const allLens = new Uint8Array(totalSyms);
          let idx = 0;
          while (idx < totalSyms) {
            const sym = decodeHuff(clHuff);
            if (sym < 16) {
              allLens[idx++] = sym;
            } else if (sym === 16) {
              const rep = readBits(2) + 3;
              const prev = idx > 0 ? allLens[idx - 1] : 0;
              for (let r = 0; r < rep && idx < totalSyms; r++) allLens[idx++] = prev;
            } else if (sym === 17) {
              const rep = readBits(3) + 3;
              idx = Math.min(totalSyms, idx + rep);
            } else if (sym === 18) {
              const rep = readBits(7) + 11;
              idx = Math.min(totalSyms, idx + rep);
            }
          }
          litHuff = _buildHuffTable(allLens, hlit);
          distHuff = _buildHuffTable(allLens.subarray(hlit), hdist);
        }
        while (true) {
          const sym = decodeHuff(litHuff);
          if (sym < 256) {
            ensureOut(outLen + 1);
            out[outLen++] = sym;
          } else if (sym === 256) {
            break;
          } else {
            const li = sym - 257;
            if (li >= 29) throw new Error('Invalid DEFLATE length code');
            const matchLen = _INF_LEN_BASE[li] + (_INF_LEN_EXTRA[li] ? readBits(_INF_LEN_EXTRA[li]) : 0);
            const di = decodeHuff(distHuff);
            if (di >= 30) throw new Error('Invalid DEFLATE distance code');
            const dist = _INF_DIST_BASE[di] + (_INF_DIST_EXTRA[di] ? readBits(_INF_DIST_EXTRA[di]) : 0);
            if (dist > outLen) throw new Error('Invalid DEFLATE back-reference distance');
            ensureOut(outLen + matchLen);
            for (let k = 0; k < matchLen; k++) {
              out[outLen] = out[outLen - dist];
              outLen++;
            }
          }
        }
      } else {
        throw new Error('Invalid DEFLATE block type');
      }
    }
    return out.subarray(0, outLen);
  }

  // ---------------------------------------------------------------------------
  // 4d. Lightweight Pure-JS E4X XML & XMLList (Offline, Zero External Deps)
  // ---------------------------------------------------------------------------
  function _escapeXmlElem(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  function _escapeXmlAttr(v) {
    return _escapeXmlElem(v)
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '&#xA;')
      .replace(/\r/g, '&#xD;')
      .replace(/\t/g, '&#x9;');
  }
  function _unescapeXml(s) {
    return String(s || '').replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (_, ent) => {
      if (ent === 'amp') return '&';
      if (ent === 'lt') return '<';
      if (ent === 'gt') return '>';
      if (ent === 'quot') return '"';
      if (ent === 'apos') return "'";
      if (ent[0] === '#') {
        const cp = ent[1] === 'x' || ent[1] === 'X' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
      }
      return '';
    });
  }

  function _parseXmlNodes(rawSrc) {
    const src = String(rawSrc == null ? '' : rawSrc);
    const len = src.length;
    let i = 0;
    const roots = [];
    const stack = [];
    const pushNode = (node) => {
      if (stack.length > 0) {
        const parent = stack[stack.length - 1];
        node._parent = parent;
        parent._children.push(node);
      } else {
        roots.push(node);
      }
    };
    while (i < len) {
      const lt = src.indexOf('<', i);
      if (lt < 0) {
        const txt = src.slice(i);
        if (txt.trim().length > 0 || stack.length > 0) {
          const decoded = _unescapeXml(txt);
          if (decoded.length > 0 && (stack.length > 0 || decoded.trim().length > 0)) {
            if (stack.length > 0 || decoded.trim().length > 0) {
              const tNode = AS3XML._createText(decoded);
              if (stack.length > 0 || roots.length === 0) pushNode(tNode);
            }
          }
        }
        break;
      }
      if (lt > i) {
        const txt = src.slice(i, lt);
        if (txt.trim().length > 0) {
          pushNode(AS3XML._createText(_unescapeXml(txt)));
        }
      }
      if (src.startsWith('<!--', lt)) {
        const end = src.indexOf('-->', lt + 4);
        i = end < 0 ? len : end + 3;
      } else if (src.startsWith('<![CDATA[', lt)) {
        const end = src.indexOf(']]>', lt + 9);
        const body = end < 0 ? src.slice(lt + 9) : src.slice(lt + 9, end);
        pushNode(AS3XML._createText(body));
        i = end < 0 ? len : end + 3;
      } else if (src.startsWith('<?', lt)) {
        const end = src.indexOf('?>', lt + 2);
        i = end < 0 ? len : end + 2;
      } else if (src.startsWith('<!', lt)) {
        const end = src.indexOf('>', lt + 2);
        i = end < 0 ? len : end + 1;
      } else if (src[lt + 1] === '/') {
        const end = src.indexOf('>', lt + 2);
        if (stack.length > 0) stack.pop();
        i = end < 0 ? len : end + 1;
      } else {
        let p = lt + 1;
        while (p < len && !/[\s/>]/.test(src[p])) p++;
        const tagName = src.slice(lt + 1, p);
        const attrs = {};
        let selfClose = false;
        while (p < len) {
          while (p < len && /\s/.test(src[p])) p++;
          if (p >= len) break;
          if (src[p] === '/') {
            selfClose = true;
            p++;
            if (src[p] === '>') p++;
            break;
          }
          if (src[p] === '>') {
            p++;
            break;
          }
          const aStart = p;
          while (p < len && !/[\s=/>]/.test(src[p])) p++;
          const aName = src.slice(aStart, p);
          while (p < len && /\s/.test(src[p])) p++;
          let aVal = '';
          if (src[p] === '=') {
            p++;
            while (p < len && /\s/.test(src[p])) p++;
            const q = src[p];
            if (q === '"' || q === "'") {
              p++;
              const vStart = p;
              while (p < len && src[p] !== q) p++;
              aVal = _unescapeXml(src.slice(vStart, p));
              if (src[p] === q) p++;
            } else {
              const vStart = p;
              while (p < len && !/[\s/>]/.test(src[p])) p++;
              aVal = _unescapeXml(src.slice(vStart, p));
            }
          }
          if (aName) attrs[aName] = aVal;
        }
        const el = AS3XML._createElement(tagName, attrs);
        pushNode(el);
        if (!selfClose) stack.push(el);
        i = p;
      }
    }
    return roots;
  }

  class AS3XML {
    constructor(src) {
      if (src instanceof AS3XML) {
        const c = src.copy();
        this._kind = c._kind;
        this._name = c._name;
        this._attrs = c._attrs;
        this._children = c._children;
        this._text = c._text;
        this._parent = null;
        return;
      }
      if (src instanceof AS3XMLList) {
        const first = src._items[0];
        if (first) {
          const c = first.copy();
          this._kind = c._kind;
          this._name = c._name;
          this._attrs = c._attrs;
          this._children = c._children;
          this._text = c._text;
          this._parent = null;
          return;
        }
      }
      const str = src === undefined || src === null ? '' : String(src);
      const parsed = str.indexOf('<') >= 0 ? _parseXmlNodes(str) : [];
      const elem = parsed.find((n) => n._kind === 'element') || parsed[0];
      if (elem) {
        this._kind = elem._kind;
        this._name = elem._name;
        this._attrs = elem._attrs;
        this._children = elem._children;
        this._text = elem._text;
        this._parent = null;
        for (let k = 0; k < this._children.length; k++) this._children[k]._parent = this;
      } else {
        this._kind = 'text';
        this._name = '';
        this._attrs = {};
        this._children = [];
        this._text = str;
        this._parent = null;
      }
    }
    static _createElement(name, attrs) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'element';
      n._name = String(name || '');
      n._attrs = attrs || {};
      n._children = [];
      n._text = '';
      n._parent = null;
      return n;
    }
    static _createText(text) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'text';
      n._name = '';
      n._attrs = {};
      n._children = [];
      n._text = String(text == null ? '' : text);
      n._parent = null;
      return n;
    }
    static _createAttr(name, val, parent) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'attribute';
      n._name = String(name || '');
      n._attrs = {};
      n._children = [];
      n._text = String(val == null ? '' : val);
      n._parent = parent || null;
      return n;
    }
    nodeKind() { return this._kind; }
    name() { return this._kind === 'text' ? null : this._name; }
    localName() {
      if (this._kind === 'text') return null;
      const col = this._name.indexOf(':');
      return col >= 0 ? this._name.slice(col + 1) : this._name;
    }
    parent() { return this._parent; }
    length() { return 1; }
    hasSimpleContent() {
      if (this._kind !== 'element') return true;
      for (let i = 0; i < this._children.length; i++) {
        if (this._children[i]._kind === 'element') return false;
      }
      return true;
    }
    hasComplexContent() { return !this.hasSimpleContent(); }
    attribute(name) {
      const key = String(name == null ? '*' : name);
      const out = [];
      if (key === '*') {
        const ks = Object.keys(this._attrs);
        for (let i = 0; i < ks.length; i++) out.push(AS3XML._createAttr(ks[i], this._attrs[ks[i]], this));
      } else if (Object.prototype.hasOwnProperty.call(this._attrs, key)) {
        out.push(AS3XML._createAttr(key, this._attrs[key], this));
      }
      return new AS3XMLList(out);
    }
    attributes() { return this.attribute('*'); }
    _setAttr(name, val) {
      this._attrs[String(name)] = String(val == null ? '' : val);
    }
    child(name) {
      const key = String(name == null ? '*' : name);
      if (key === '*') return new AS3XMLList(this._children.slice());
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        const c = this._children[i];
        if (c._kind === 'element' && (c._name === key || c.localName() === key)) out.push(c);
      }
      return new AS3XMLList(out);
    }
    children() { return new AS3XMLList(this._children.slice()); }
    elements(name) {
      const key = name === undefined ? '*' : String(name);
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        const c = this._children[i];
        if (c._kind === 'element' && (key === '*' || c._name === key || c.localName() === key)) out.push(c);
      }
      return new AS3XMLList(out);
    }
    descendants(name) {
      const key = name === undefined ? '*' : String(name);
      const out = [];
      const walk = (node) => {
        for (let i = 0; i < node._children.length; i++) {
          const c = node._children[i];
          if (key === '*' || (c._kind === 'element' && (c._name === key || c.localName() === key))) out.push(c);
          if (c._children.length > 0) walk(c);
        }
      };
      walk(this);
      return new AS3XMLList(out);
    }
    text() {
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        if (this._children[i]._kind === 'text') out.push(this._children[i]);
      }
      return new AS3XMLList(out);
    }
    appendChild(child) {
      const node = child instanceof AS3XML ? child : new AS3XML(child);
      node._parent = this;
      this._children.push(node);
      return this;
    }
    prependChild(child) {
      const node = child instanceof AS3XML ? child : new AS3XML(child);
      node._parent = this;
      this._children.unshift(node);
      return this;
    }
    _setChild(name, val) {
      const key = String(name);
      const existingIdx = this._children.findIndex((c) => c._kind === 'element' && c._name === key);
      const node = val instanceof AS3XML ? val : AS3XML._createElement(key, {});
      if (!(val instanceof AS3XML)) {
        const t = AS3XML._createText(String(val == null ? '' : val));
        t._parent = node;
        node._children.push(t);
      }
      node._parent = this;
      if (existingIdx >= 0) this._children[existingIdx] = node;
      else this._children.push(node);
    }
    copy() {
      const n = Object.create(AS3XML.prototype);
      n._kind = this._kind;
      n._name = this._name;
      n._attrs = Object.assign({}, this._attrs);
      n._text = this._text;
      n._parent = null;
      n._children = this._children.map((c) => {
        const cc = c.copy();
        cc._parent = n;
        return cc;
      });
      return n;
    }
    toXMLString() {
      if (this._kind === 'text' || this._kind === 'attribute') return _escapeXmlElem(this._text);
      let s = `<${this._name}`;
      const ks = Object.keys(this._attrs);
      for (let i = 0; i < ks.length; i++) {
        s += ` ${ks[i]}="${_escapeXmlAttr(this._attrs[ks[i]])}"`;
      }
      if (this._children.length === 0) return `${s}/>`;
      s += '>';
      for (let i = 0; i < this._children.length; i++) s += this._children[i].toXMLString();
      s += `</${this._name}>`;
      return s;
    }
    toString() {
      if (this._kind === 'text' || this._kind === 'attribute') return this._text;
      if (this.hasSimpleContent()) {
        let s = '';
        for (let i = 0; i < this._children.length; i++) s += this._children[i]._text;
        return s;
      }
      return this.toXMLString();
    }
    valueOf() { return this.toString(); }
  }

  class AS3XMLList {
    constructor(src) {
      if (Array.isArray(src)) {
        this._items = src;
      } else if (src instanceof AS3XMLList) {
        this._items = src._items.slice();
      } else if (src instanceof AS3XML) {
        this._items = [src];
      } else if (typeof src === 'string' && src.trim().length > 0) {
        this._items = _parseXmlNodes(src);
      } else {
        this._items = [];
      }
    }
    length() { return this._items.length; }
    hasSimpleContent() {
      if (this._items.length === 0) return true;
      if (this._items.length === 1) return this._items[0].hasSimpleContent();
      return this._items.every((n) => n._kind !== 'element');
    }
    hasComplexContent() { return !this.hasSimpleContent(); }
    attribute(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].attribute(name)._items);
      return new AS3XMLList(out);
    }
    attributes() { return this.attribute('*'); }
    _setAttr(name, val) {
      if (this._items.length === 1) this._items[0]._setAttr(name, val);
    }
    child(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].child(name)._items);
      return new AS3XMLList(out);
    }
    children() {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i]._children);
      return new AS3XMLList(out);
    }
    elements(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].elements(name)._items);
      return new AS3XMLList(out);
    }
    descendants(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].descendants(name)._items);
      return new AS3XMLList(out);
    }
    text() {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].text()._items);
      return new AS3XMLList(out);
    }
    _setChild(name, val) {
      if (this._items.length === 1) this._items[0]._setChild(name, val);
    }
    copy() { return new AS3XMLList(this._items.map((n) => n.copy())); }
    toXMLString() { return this._items.map((n) => n.toXMLString()).join('\n'); }
    toString() {
      if (this.hasSimpleContent()) return this._items.map((n) => n.toString()).join('');
      return this.toXMLString();
    }
    valueOf() { return this.toString(); }
  }

  // Offline-only local SharedObject store (zero cloud egress)
  const _sharedObjectStore = new Map();

  function _sanitizeSoKey(name, localPath) {
    const cleanName = String(name || 'default').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 96);
    const cleanPath = String(localPath || '/').replace(/[^a-zA-Z0-9._/-]/g, '_').slice(0, 64);
    return `ast_swf_so_${cleanPath}_${cleanName}`;
  }

  class AS3SharedObject extends BaseDispatcher {
    constructor(storageKey, initialData) {
      super();
      this._storageKey = storageKey;
      this.data = initialData && typeof initialData === 'object' ? initialData : {};
    }
    get size() {
      try { return JSON.stringify(this.data || {}).length; } catch (_) { return 0; }
    }
    flush() {
      try {
        const serialized = JSON.stringify(this.data || {});
        if (serialized.length > 512 * 1024) return 'pending';
        _sharedObjectStore.set(this._storageKey, serialized);
        if (typeof global !== 'undefined' && global.localStorage) {
          try { global.localStorage.setItem(this._storageKey, serialized); } catch (_) {}
        }
        return 'flushed';
      } catch (_) {
        return 'pending';
      }
    }
    clear() {
      this.data = {};
      _sharedObjectStore.delete(this._storageKey);
      if (typeof global !== 'undefined' && global.localStorage) {
        try { global.localStorage.removeItem(this._storageKey); } catch (_) {}
      }
    }
    close() {}
    static getLocal(name, localPath) {
      const key = _sanitizeSoKey(name, localPath);
      let raw = _sharedObjectStore.get(key);
      if (raw === undefined && typeof global !== 'undefined' && global.localStorage) {
        try { raw = global.localStorage.getItem(key) || undefined; } catch (_) {}
      }
      let parsed = {};
      if (typeof raw === 'string' && raw.length > 0) {
        try {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj;
        } catch (_) {}
      }
      return new AS3SharedObject(key, parsed);
    }
  }

  function _coerceVectorElem(val, elemType) {
    if (!elemType || elemType === '*' || elemType === 'Object') return val;
    if (elemType === 'int') return Number(val) | 0;
    if (elemType === 'uint') return Number(val) >>> 0;
    if (elemType === 'Number') return Number(val);
    if (elemType === 'Boolean') return Boolean(val);
    if (elemType === 'String') return val === null || val === undefined ? null : String(val);
    return val;
  }

  function _defaultVectorElem(elemType) {
    if (elemType === 'int' || elemType === 'uint' || elemType === 'Number') return 0;
    if (elemType === 'Boolean') return false;
    return null;
  }

  class AS3Vector {
    constructor(length, fixed, elemType) {
      this._elemType = elemType || '*';
      this._fixed = Boolean(fixed);
      const len = Math.max(0, Math.min(100000, Number(length) >>> 0));
      this._items = new Array(len);
      const def = _defaultVectorElem(this._elemType);
      for (let i = 0; i < len; i++) this._items[i] = def;
    }
    get length() { return this._items.length; }
    set length(v) {
      if (this._fixed) return;
      const next = Math.max(0, Math.min(100000, Number(v) >>> 0));
      const prev = this._items.length;
      this._items.length = next;
      if (next > prev) {
        const def = _defaultVectorElem(this._elemType);
        for (let i = prev; i < next; i++) this._items[i] = def;
      }
    }
    get fixed() { return this._fixed; }
    set fixed(v) { this._fixed = Boolean(v); }
    _getAt(idx) { return this._items[idx]; }
    _setAt(idx, val) {
      if (idx < 0 || (this._fixed && idx >= this._items.length)) return;
      this._items[idx] = _coerceVectorElem(val, this._elemType);
    }
    push() {
      if (this._fixed) return this._items.length;
      for (let i = 0; i < arguments.length; i++) {
        this._items.push(_coerceVectorElem(arguments[i], this._elemType));
      }
      return this._items.length;
    }
    pop() { return this._fixed ? undefined : this._items.pop(); }
    shift() { return this._fixed ? undefined : this._items.shift(); }
    unshift() {
      if (this._fixed) return this._items.length;
      const vals = [];
      for (let i = 0; i < arguments.length; i++) vals.push(_coerceVectorElem(arguments[i], this._elemType));
      return this._items.unshift(...vals);
    }
    slice(s, e) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.slice(s, e);
      return out;
    }
    splice(start, deleteCount) {
      if (this._fixed) return new AS3Vector(0, false, this._elemType);
      const add = [];
      for (let i = 2; i < arguments.length; i++) add.push(_coerceVectorElem(arguments[i], this._elemType));
      const removed = this._items.splice(start, deleteCount === undefined ? this._items.length : deleteCount, ...add);
      const out = new AS3Vector(0, false, this._elemType);
      out._items = removed;
      return out;
    }
    concat() {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.slice();
      for (let i = 0; i < arguments.length; i++) {
        const a = arguments[i];
        if (a instanceof AS3Vector) out._items.push(...a._items);
        else if (Array.isArray(a)) out._items.push(...a.map((x) => _coerceVectorElem(x, this._elemType)));
        else out._items.push(_coerceVectorElem(a, this._elemType));
      }
      return out;
    }
    indexOf(val, from) { return this._items.indexOf(val, from); }
    lastIndexOf(val, from) { return from === undefined ? this._items.lastIndexOf(val) : this._items.lastIndexOf(val, from); }
    reverse() { this._items.reverse(); return this; }
    sort(cmp) {
      if (typeof cmp === 'function') this._items.sort(cmp);
      else if (this._elemType === 'int' || this._elemType === 'uint' || this._elemType === 'Number') this._items.sort((a, b) => a - b);
      else this._items.sort();
      return this;
    }
    join(sep) { return this._items.join(sep); }
    forEach(fn, thisArg) { this._items.forEach((v, i) => fn.call(thisArg, v, i, this)); }
    map(fn, thisArg) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.map((v, i) => _coerceVectorElem(fn.call(thisArg, v, i, this), this._elemType));
      return out;
    }
    filter(fn, thisArg) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.filter((v, i) => fn.call(thisArg, v, i, this));
      return out;
    }
    every(fn, thisArg) { return this._items.every((v, i) => fn.call(thisArg, v, i, this)); }
    some(fn, thisArg) { return this._items.some((v, i) => fn.call(thisArg, v, i, this)); }
    toString() { return this._items.join(','); }
  }

  function decodeKeyCode(key, code) {
    const map = {
      ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
      ' ': 32, Space: 32, Enter: 13, Escape: 27, Backspace: 8, Tab: 9, Shift: 16, Control: 17,
    };
    if (map[key]) return map[key];
    if (map[code]) return map[code];
    if (typeof key === 'string' && key.length === 1) return key.toUpperCase().charCodeAt(0);
    return 0;
  }

  // ---------------------------------------------------------------------------
  // 5. ASTAVM2Runtime — Host Pure-SVG ActionScript 3 Micro-VM
  // ---------------------------------------------------------------------------
  class ASTAVM2Runtime {
    constructor(programOrB64, opts) {
      const options = opts || {};
      this.engine = options.engine || null;
      this._doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this._stageSvg = options.stageSvg || null;
      this._container = options.container || null;

      if (typeof programOrB64 === 'string') {
        this.program = JSON.parse(base64ToUtf8(programOrB64));
      } else {
        this.program = programOrB64 || {};
      }

      this.swfVer = this.program.swfVer || 10;
      this.width = this.program.w || 800;
      this.height = this.program.h || 480;
      this.fps = this.program.fps || 24;
      this.bgColor = this.program.bg || '#0f172a';
      this.isAs3 = true;

      this._mounted = false;
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._frameAccSec = 0;
      this._instanceSeq = 0;
      this._mouseX = 0;
      this._mouseY = 0;
      this._dragTarget = null;
      this._keysDown = new Set();
      this._traces = [];
      this._warnings = [];
      this._budgetHits = 0;
      this._rtUnhandledOpcodes = new Set();
      this._rtMissingApis = new Set();
      this._rtExternalCalls = new Set();
      this._rtErrors = new Set();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._rtFrameMsBuf = new Float64Array(60);
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._budgetRemaining = MAX_OPS_PER_TICK;
      this._callDepth = 0;
      this._framePool = new Array(MAX_CALL_DEPTH + 4);
      this._irCompiledCount = 0;
      this._jitCompiledCount = 0;
      this._jitCalls = 0;
      this._irCalls = 0;
      this._jitDisabled = false;
      this._defaultXmlNs = '';
      this._currentDomain = null;
      this._domainMemBuf = null;
      this._domainMemDV = null;
      this._timers = new Set();
      this._enterFrameTargets = new Set();
      this._intervals = new Map();
      this._intervalSeq = 0;
      this._filterCache = new Map();
      this._filterSeq = 0;
      this._maskSeq = 0;
      this._defsEl = null;
      this._rootGroup = null;
      this._gestureUnregister = null;
      this._standaloneCleanup = null;
      this._quality = 'HIGH';
      this._mouseHidden = false;

      this._soundEngine = new AVM2SoundEngine(this.program.sn || {});
      this.traits = (this.engine && this.engine.traits) || createTraitRegistry();
      if (this.engine && !this.engine.traits) this.engine.traits = this.traits;

      this._classes = new Map();       // qname -> AS3ClassDescriptor
      this._simpleClasses = new Map(); // simpleName -> AS3ClassDescriptor
      this._globalScope = {};
      this._parsedAbcs = [];
      this.stage = null;
      this.rootDoc = null;
      this.rootClip = null; // alias for bridge/engine compatibility

      this._initBuiltinClasses();
    }

    _registerBuiltin(qname, nativeCtor, staticObj, superQName) {
      const simpleName = qname.split('.').pop();
      const desc = new AS3ClassDescriptor({
        qname,
        simpleName,
        superClass: superQName ? this._classes.get(superQName) || null : null,
        nativeCtor,
        staticObj: staticObj || nativeCtor || {},
      });
      this._classes.set(qname, desc);
      if (!this._simpleClasses.has(simpleName)) {
        this._simpleClasses.set(simpleName, desc);
      }
      this._globalScope[simpleName] = desc;
      this._globalScope[qname] = desc;
      return desc;
    }

    _initBuiltinClasses() {
      const self = this;

      // Global functions & primitives
      this._globalScope.trace = function () {
        const msg = Array.from(arguments).map((a) => (a === undefined ? 'undefined' : a === null ? 'null' : String(a))).join(' ');
        self._traces.push(msg);
        if (self._traces.length > 512) self._traces.shift();
      };
      this._globalScope.Math = Math;
      this._globalScope.Array = Array;
      this._globalScope.Object = Object;
      this._globalScope.String = String;
      this._globalScope.Number = Number;
      this._globalScope.Boolean = Boolean;
      this._globalScope.int = function int(v) { return Number(v) | 0; };
      this._globalScope.uint = function uint(v) { return Number(v) >>> 0; };
      class AS3Date extends Date {
        get time() { return this.getTime(); }
        set time(v) { this.setTime(Number(v)); }
        get fullYear() { return this.getFullYear(); }
        set fullYear(v) { this.setFullYear(Number(v)); }
        get month() { return this.getMonth(); }
        set month(v) { this.setMonth(Number(v)); }
        get date() { return this.getDate(); }
        set date(v) { this.setDate(Number(v)); }
        get day() { return this.getDay(); }
        get hours() { return this.getHours(); }
        set hours(v) { this.setHours(Number(v)); }
        get minutes() { return this.getMinutes(); }
        set minutes(v) { this.setMinutes(Number(v)); }
        get seconds() { return this.getSeconds(); }
        set seconds(v) { this.setSeconds(Number(v)); }
        get milliseconds() { return this.getMilliseconds(); }
        set milliseconds(v) { this.setMilliseconds(Number(v)); }
        get timezoneOffset() { return this.getTimezoneOffset(); }
        get fullYearUTC() { return this.getUTCFullYear(); }
        set fullYearUTC(v) { this.setUTCFullYear(Number(v)); }
        get monthUTC() { return this.getUTCMonth(); }
        set monthUTC(v) { this.setUTCMonth(Number(v)); }
        get dateUTC() { return this.getUTCDate(); }
        set dateUTC(v) { this.setUTCDate(Number(v)); }
        get hoursUTC() { return this.getUTCHours(); }
        set hoursUTC(v) { this.setUTCHours(Number(v)); }
        get minutesUTC() { return this.getUTCMinutes(); }
        set minutesUTC(v) { this.setUTCMinutes(Number(v)); }
        get secondsUTC() { return this.getUTCSeconds(); }
        set secondsUTC(v) { this.setUTCSeconds(Number(v)); }
        get millisecondsUTC() { return this.getUTCMilliseconds(); }
        set millisecondsUTC(v) { this.setUTCMilliseconds(Number(v)); }
      }
      this._globalScope.Date = AS3Date;
      this._globalScope.Namespace = class AS3Namespace {
        constructor(a, b) {
          if (b !== undefined) {
            this.prefix = String(a == null ? '' : a);
            this.uri = String(b == null ? '' : b);
          } else if (a && typeof a === 'object' && 'uri' in a) {
            this.prefix = a.prefix || '';
            this.uri = String(a.uri || '');
          } else {
            this.prefix = '';
            this.uri = String(a == null ? '' : a);
          }
          this.name = this.uri;
        }
        toString() { return this.uri; }
        valueOf() { return this.uri; }
      };
      this._globalScope.RegExp = RegExp;
      this._globalScope.Error = Error;
      this._globalScope.parseInt = parseInt;
      this._globalScope.parseFloat = parseFloat;
      this._globalScope.isNaN = isNaN;
      this._globalScope.isFinite = isFinite;
      this._globalScope.escape = escape;
      this._globalScope.unescape = unescape;
      this._globalScope.undefined = undefined;
      this._globalScope.NaN = NaN;
      this._globalScope.Infinity = Infinity;
      const formatQualifiedName = (qname) => {
        if (!qname) return 'Object';
        const dot = qname.lastIndexOf('.');
        return dot >= 0 ? `${qname.slice(0, dot)}::${qname.slice(dot + 1)}` : qname;
      };
      const getQualifiedClassName = (val) => {
        if (val === null || val === undefined) return 'null';
        if (val instanceof AS3ClassDescriptor) return formatQualifiedName(val.qname);
        if (typeof val === 'number') return (val | 0) === val ? 'int' : 'Number';
        if (typeof val === 'boolean') return 'Boolean';
        if (typeof val === 'string') return 'String';
        if (typeof val === 'function') return 'builtin.as$0::MethodClosure';
        if (Array.isArray(val)) return 'Array';
        const cls = (val && val._as3Class) || self._inferNativeAs3Class(val);
        return cls ? formatQualifiedName(cls.qname) : 'Object';
      };
      const getQualifiedSuperclassName = (val) => {
        if (val === null || val === undefined) return null;
        let cls = val instanceof AS3ClassDescriptor ? val : ((val && val._as3Class) || self._inferNativeAs3Class(val));
        if (!cls || !cls.superClass) return null;
        return formatQualifiedName(cls.superClass.qname);
      };
      const describeType = (val) => {
        const name = getQualifiedClassName(val);
        const base = getQualifiedSuperclassName(val) || 'Object';
        return new AS3XML(`<type name="${name}" base="${base}" isDynamic="true" isFinal="false" isStatic="false"/>`);
      };
      const getTimerFn = () => Math.round(self._elapsedMs);
      const getDefByNameFn = (name) => self._resolveClass(String(name || '').replace('::', '.'));
      const setTimeoutFn = (fn, ms) => {
        const id = ++self._intervalSeq;
        self._intervals.set(id, { fn, delay: Math.max(1, Number(ms) || 1), acc: 0, once: true });
        return id;
      };
      const clearTimeoutFn = (id) => self._intervals.delete(id);
      const setIntervalFn = (fn, ms) => {
        const id = ++self._intervalSeq;
        self._intervals.set(id, { fn, delay: Math.max(1, Number(ms) || 1), acc: 0, once: false });
        return id;
      };
      const clearIntervalFn = (id) => self._intervals.delete(id);

      this._globalScope.getTimer = getTimerFn;
      this._globalScope['flash.utils.getTimer'] = getTimerFn;
      this._globalScope.getDefinitionByName = getDefByNameFn;
      this._globalScope['flash.utils.getDefinitionByName'] = getDefByNameFn;
      this._globalScope.getQualifiedClassName = getQualifiedClassName;
      this._globalScope['flash.utils.getQualifiedClassName'] = getQualifiedClassName;
      this._globalScope.getQualifiedSuperclassName = getQualifiedSuperclassName;
      this._globalScope['flash.utils.getQualifiedSuperclassName'] = getQualifiedSuperclassName;
      this._globalScope.describeType = describeType;
      this._globalScope['flash.utils.describeType'] = describeType;
      this._globalScope.setTimeout = setTimeoutFn;
      this._globalScope['flash.utils.setTimeout'] = setTimeoutFn;
      this._globalScope.clearTimeout = clearTimeoutFn;
      this._globalScope['flash.utils.clearTimeout'] = clearTimeoutFn;
      this._globalScope.setInterval = setIntervalFn;
      this._globalScope['flash.utils.setInterval'] = setIntervalFn;
      this._globalScope.clearInterval = clearIntervalFn;
      this._globalScope['flash.utils.clearInterval'] = clearIntervalFn;

      // Global & flash.errors error classes
      const mkErr = (name) => function (msg, id) { const e = new Error(String(msg || '')); e.name = name; e.errorID = Number(id) || 0; return e; };
      this._globalScope.ArgumentError = mkErr('ArgumentError');
      this._globalScope.RangeError = RangeError;
      this._globalScope.TypeError = TypeError;
      this._globalScope.ReferenceError = ReferenceError;
      this._globalScope.SyntaxError = SyntaxError;
      this._globalScope.SecurityError = mkErr('SecurityError');
      this._registerBuiltin('flash.errors.EOFError', mkErr('EOFError'), {});
      this._registerBuiltin('flash.errors.IOError', mkErr('IOError'), {});
      this._registerBuiltin('flash.errors.IllegalOperationError', mkErr('IllegalOperationError'), {});
      this._registerBuiltin('flash.errors.MemoryError', mkErr('MemoryError'), {});
      this._registerBuiltin('flash.errors.ScriptTimeoutError', mkErr('ScriptTimeoutError'), {});
      this._registerBuiltin('XML', function (src) { return new AS3XML(src); }, {
        ignoreWhitespace: true, ignoreComments: true, ignoreProcessingInstructions: true, prettyPrinting: true,
      });
      this._registerBuiltin('XMLList', function (src) { return new AS3XMLList(src); }, {});

      // flash.events
      this._registerBuiltin('flash.events.Event', function (t, b, c) { return new AS3Event(t, b, c); }, AS3Event);
      this._registerBuiltin('flash.events.MouseEvent', function (t, b, c, lx, ly) { return new AS3MouseEvent(t, b, c, lx, ly); }, AS3MouseEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.KeyboardEvent', function (t, b, c, ch, kc) { return new AS3KeyboardEvent(t, b, c, ch, kc); }, AS3KeyboardEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.TimerEvent', function (t, b, c) { return new AS3TimerEvent(t, b, c); }, AS3TimerEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.FocusEvent', function (t, b, c, r, s, k) { return new AS3FocusEvent(t, b, c, r, s, k); }, AS3FocusEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.ProgressEvent', function (t, b, c, l, tot) { return new AS3ProgressEvent(t, b, c, l, tot); }, AS3ProgressEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.TextEvent', function (t, b, c, txt) { return new AS3TextEvent(t, b, c, txt); }, AS3TextEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.ErrorEvent', function (t, b, c, txt, id) { return new AS3ErrorEvent(t, b, c, txt, id); }, AS3ErrorEvent, 'flash.events.TextEvent');
      this._registerBuiltin('flash.events.IOErrorEvent', function (t, b, c, txt, id) { return new AS3IOErrorEvent(t, b, c, txt, id); }, AS3IOErrorEvent, 'flash.events.ErrorEvent');
      this._registerBuiltin('flash.events.SecurityErrorEvent', function (t, b, c, txt, id) { return new AS3SecurityErrorEvent(t, b, c, txt, id); }, AS3SecurityErrorEvent, 'flash.events.ErrorEvent');
      this._registerBuiltin('flash.events.EventPhase', function () { return {}; }, { CAPTURING_PHASE: 1, AT_TARGET: 2, BUBBLING_PHASE: 3 });
      this._registerBuiltin('flash.events.EventDispatcher', function (t) { return new BaseDispatcher(t); }, {});

      // flash.display
      this._registerBuiltin('flash.display.DisplayObject', function () { return new AS3DisplayObject(self); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.display.InteractiveObject', function () { return new AS3DisplayObject(self); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.DisplayObjectContainer', function () { return new AS3DisplayObjectContainer(self); }, {}, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.display.Shape', function () { return new AS3Shape(self); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.Sprite', function () { return new AS3Sprite(self); }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.MovieClip', function (def) { return new AS3MovieClip(self, def); }, {}, 'flash.display.Sprite');
      this._registerBuiltin('flash.display.SimpleButton', function (u, o, d, h) { return new AS3SimpleButton(self, u, o, d, h); }, {}, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.display.Stage', function () { return self.stage; }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.Graphics', function () { return new AS3Graphics(null); }, {});
      this._registerBuiltin('flash.display.BitmapData', function (w, h, tr, fc) { return new AS3BitmapData(w, h, tr, fc); }, {});
      this._registerBuiltin('flash.display.Bitmap', function (bmd, ps, sm) { return new AS3Bitmap(self, bmd, ps, sm); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.Loader', function () { return new AS3Loader(self); }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.LoaderInfo', function () { return new BaseDispatcher(); }, {}, 'flash.events.EventDispatcher');

      // flash.text
      this._registerBuiltin('flash.text.TextField', function () { return new AS3TextField(self); }, { TYPE_INPUT: 'input', TYPE_DYNAMIC: 'dynamic' }, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.text.TextFieldType', function () { return {}; }, { INPUT: 'input', DYNAMIC: 'dynamic' });
      this._registerBuiltin('flash.text.TextFieldAutoSize', function () { return {}; }, { NONE: 'none', LEFT: 'left', CENTER: 'center', RIGHT: 'right' });
      this._registerBuiltin('flash.text.TextFormat', function () { return new AS3TextFormat(...arguments); }, {});
      this._registerBuiltin('flash.text.TextFormatAlign', function () { return {}; }, { LEFT: 'left', CENTER: 'center', RIGHT: 'right', JUSTIFY: 'justify' });
      this._registerBuiltin('flash.text.AntiAliasType', function () { return {}; }, { NORMAL: 'normal', ADVANCED: 'advanced' });
      this._registerBuiltin('flash.text.Font', function () { return { fontName: 'sans-serif', fontStyle: 'regular', fontType: 'device' }; }, { enumerateFonts: () => [] });

      // flash.geom
      this._registerBuiltin('flash.geom.Point', function (x, y) { return new AS3Point(x, y); }, AS3Point);
      this._registerBuiltin('flash.geom.Rectangle', function (x, y, w, h) { return new AS3Rectangle(x, y, w, h); }, {});
      this._registerBuiltin('flash.geom.ColorTransform', function () { return new AS3ColorTransform(...arguments); }, {});
      this._registerBuiltin('flash.geom.Matrix', function () { return new AS3Matrix(...arguments); }, {});
      this._registerBuiltin('flash.geom.Transform', function (target) { return target && target.transform ? target.transform : { matrix: new AS3Matrix(), colorTransform: new AS3ColorTransform() }; }, {});
      this._registerBuiltin('flash.geom.Vector3D', function (x, y, z, w) { return new AS3Vector3D(x, y, z, w); }, AS3Vector3D);
      this._registerBuiltin('flash.geom.Matrix3D', function (v) { return new AS3Matrix3D(v); }, {});

      // flash.filters
      this._registerBuiltin('flash.filters.BlurFilter', function () { return new AS3BlurFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.GlowFilter', function () { return new AS3GlowFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.DropShadowFilter', function () { return new AS3DropShadowFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.ColorMatrixFilter', function () { return new AS3ColorMatrixFilter(...arguments); }, {});

      // flash.media
      this._registerBuiltin('flash.media.Sound', function (req) {
        return new AS3Sound(self, req && req._soundId ? req._soundId : 0);
      }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.media.SoundChannel', function () { return new AS3SoundChannel(null); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.media.SoundTransform', function (v, p) { return new AS3SoundTransform(v, p); }, {});
      this._registerBuiltin('flash.media.SoundMixer', function () { return {}; }, {
        stopAll: () => self._soundEngine.stopAll(),
      });

      // flash.display constants
      this._registerBuiltin('flash.display.BlendMode', function () { return {}; }, {
        NORMAL: 'normal', LAYER: 'layer', MULTIPLY: 'multiply', SCREEN: 'screen',
        LIGHTEN: 'lighten', DARKEN: 'darken', DIFFERENCE: 'difference', ADD: 'add',
        SUBTRACT: 'subtract', INVERT: 'invert', ALPHA: 'alpha', ERASE: 'erase',
        OVERLAY: 'overlay', HARDLIGHT: 'hardlight',
      });
      this._registerBuiltin('flash.display.StageQuality', function () { return {}; }, {
        LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH', BEST: 'HIGH',
      });
      this._registerBuiltin('flash.display.StageScaleMode', function () { return {}; }, {
        SHOW_ALL: 'showAll', EXACT_FIT: 'exactFit', NO_BORDER: 'noBorder', NO_SCALE: 'noScale',
      });
      this._registerBuiltin('flash.display.StageAlign', function () { return {}; }, {
        TOP: 'T', BOTTOM: 'B', LEFT: 'L', RIGHT: 'R', TOP_LEFT: 'TL', TOP_RIGHT: 'TR', BOTTOM_LEFT: 'BL', BOTTOM_RIGHT: 'BR',
      });
      this._registerBuiltin('flash.display.StageDisplayState', function () { return {}; }, {
        NORMAL: 'normal', FULL_SCREEN: 'fullScreen', FULL_SCREEN_INTERACTIVE: 'fullScreenInteractive',
      });
      this._registerBuiltin('flash.display.GradientType', function () { return {}; }, { LINEAR: 'linear', RADIAL: 'radial' });
      this._registerBuiltin('flash.display.SpreadMethod', function () { return {}; }, { PAD: 'pad', REFLECT: 'reflect', REPEAT: 'repeat' });
      this._registerBuiltin('flash.display.InterpolationMethod', function () { return {}; }, { RGB: 'rgb', LINEAR_RGB: 'linearRGB' });
      this._registerBuiltin('flash.display.CapsStyle', function () { return {}; }, { NONE: 'none', ROUND: 'round', SQUARE: 'square' });
      this._registerBuiltin('flash.display.JointStyle', function () { return {}; }, { BEVEL: 'bevel', MITER: 'miter', ROUND: 'round' });
      this._registerBuiltin('flash.display.LineScaleMode', function () { return {}; }, { NORMAL: 'normal', NONE: 'none', VERTICAL: 'vertical', HORIZONTAL: 'horizontal' });
      this._registerBuiltin('flash.display.PixelSnapping', function () { return {}; }, { NEVER: 'never', ALWAYS: 'always', AUTO: 'auto' });

      // flash.system
      const currentDomain = {
        domainMemory: null,
        hasDefinition: (name) => Boolean(self._resolveClass(String(name || '').replace('::', '.'))),
        getDefinition: (name) => self._resolveClass(String(name || '').replace('::', '.')),
      };
      this._currentDomain = currentDomain;
      this._registerBuiltin('flash.system.ApplicationDomain', function () { return currentDomain; }, {
        currentDomain,
        MIN_DOMAIN_MEMORY_LENGTH: 1024,
      });
      this._registerBuiltin('flash.system.Capabilities', function () { return {}; }, {
        playerType: 'PlugIn', version: 'WEB 32,0,0,0', os: 'Web', language: 'en',
        screenResolutionX: self.width || 800, screenResolutionY: self.height || 480,
        screenDPI: 96, isDebugger: false, hasAudio: true, hasMP3: true,
      });
      this._registerBuiltin('flash.system.Security', function () { return {}; }, {
        LOCAL_TRUSTED: 'localTrusted', REMOTE: 'remote', sandboxType: 'localTrusted', exactSettings: true,
        allowDomain: () => {}, allowInsecureDomain: () => {},
      });

      // flash.utils & flash.ui
      this._registerBuiltin('flash.utils.Timer', function (d, r) { return new AS3Timer(self, d, r); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.utils.Dictionary', function () { return new Map(); }, {});
      this._registerBuiltin('flash.utils.Endian', function () { return {}; }, AS3Endian);
      this._registerBuiltin('flash.utils.ByteArray', function () { return new AS3ByteArray(); }, {});
      this._registerBuiltin('mx.core.ByteArrayAsset', function () { return new AS3ByteArray(); }, {}, 'flash.utils.ByteArray');
      this._registerBuiltin('mx.core.BitmapAsset', function (b, p, s) { return new AS3Bitmap(self, b, p, s); }, {}, 'flash.display.Bitmap');
      this._registerBuiltin('mx.core.SoundAsset', function () { return new AS3Sound(self, 0); }, {}, 'flash.media.Sound');
      this._registerBuiltin('flash.utils.Proxy', function () { return {}; }, {});
      this._registerBuiltin('flash.ui.Keyboard', function () { return {}; }, AS3Keyboard);
      this._registerBuiltin('flash.ui.Mouse', function () { return {}; }, {
        hide: () => {
          self._mouseHidden = true;
          if (self._stageSvg && self._stageSvg.style) self._stageSvg.style.cursor = 'none';
          self._syncAllCursors();
        },
        show: () => {
          self._mouseHidden = false;
          if (self._stageSvg && self._stageSvg.style) self._stageSvg.style.cursor = '';
          self._syncAllCursors();
        },
        cursor: 'auto',
      });

      // __AS3__.vec.Vector
      this._registerBuiltin('__AS3__.vec.Vector', function (len, fixed) { return new AS3Vector(len, fixed, '*'); }, {});

      // Offline-safe flash.net (SharedObject = local offline persistence; zero external network requests)
      this._registerBuiltin('flash.net.SharedObject', function () { return AS3SharedObject.getLocal('default'); }, {
        getLocal: (name, localPath) => AS3SharedObject.getLocal(name, localPath),
      }, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.net.URLRequest', function (u) {
        return { url: String(u || ''), method: 'GET', data: null, contentType: 'application/x-www-form-urlencoded', requestHeaders: [] };
      }, {});
      this._registerBuiltin('flash.net.URLVariables', function (src) {
        const obj = {};
        obj.decode = (s) => {
          const str = String(s || '');
          if (!str) return;
          const parts = str.split('&');
          for (let i = 0; i < parts.length; i++) {
            const eq = parts[i].indexOf('=');
            if (eq >= 0) {
              try {
                obj[decodeURIComponent(parts[i].slice(0, eq).replace(/\+/g, ' '))] = decodeURIComponent(parts[i].slice(eq + 1).replace(/\+/g, ' '));
              } catch (_) {
                obj[parts[i].slice(0, eq)] = parts[i].slice(eq + 1);
              }
            }
          }
        };
        obj.toString = () => Object.keys(obj)
          .filter((k) => k !== 'decode' && k !== 'toString' && typeof obj[k] !== 'function')
          .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(obj[k]))}`)
          .join('&');
        if (typeof src === 'string' && src) obj.decode(src);
        return obj;
      }, {});
      this._registerBuiltin('flash.net.URLRequestMethod', function () { return {}; }, {
        GET: 'GET',
        POST: 'POST',
        PUT: 'PUT',
        DELETE: 'DELETE',
        HEAD: 'HEAD',
        OPTIONS: 'OPTIONS',
      });
      this._registerBuiltin('flash.net.URLLoaderDataFormat', function () { return {}; }, {
        BINARY: 'binary',
        TEXT: 'text',
        VARIABLES: 'variables',
      });
      this._registerBuiltin('flash.net.URLLoader', function () {
        const d = new BaseDispatcher();
        d.data = null;
        d.dataFormat = 'text';
        d.bytesLoaded = 0;
        d.bytesTotal = 0;
        d.load = (req) => {
          const url = (req && req.url) || 'unknown';
          self._warnings.push(`Blocked offline network request: ${url}`);
          if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`URLLoader(${String(url).slice(0, 64)})`);
        };
        d.close = () => {};
        return d;
      }, {}, 'flash.events.EventDispatcher');

      // Explicit diagnostic stubs for unsupported GPU/network/hardware APIs so failures are reported cleanly
      const regUnsupported = (qname, bucket = 'api') => {
        const stubFactory = function () {
          if (bucket === 'ext') {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(qname);
          } else if (self._rtMissingApis.size < 16) {
            self._rtMissingApis.add(qname);
          }
          self._warnings.push(`Unsupported Flash API: ${qname}`);
          return new BaseDispatcher();
        };
        const staticProxy = {
          available: false,
          call: (fn) => {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`${qname}.call(${String(fn || '').slice(0, 48)})`);
            return null;
          },
          addCallback: () => {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`${qname}.addCallback`);
          },
        };
        this._registerBuiltin(qname, stubFactory, staticProxy, 'flash.events.EventDispatcher');
      };
      regUnsupported('flash.external.ExternalInterface', 'ext');
      regUnsupported('flash.display.Stage3D', 'api');
      regUnsupported('flash.display.Shader', 'api');
      regUnsupported('flash.media.Video', 'api');
      regUnsupported('flash.media.Camera', 'api');
      regUnsupported('flash.media.Microphone', 'api');
      regUnsupported('flash.net.LocalConnection', 'api');
      regUnsupported('flash.net.Socket', 'ext');
      regUnsupported('flash.net.XMLSocket', 'ext');
      regUnsupported('flash.net.NetStream', 'api');
      regUnsupported('flash.net.NetConnection', 'ext');
      regUnsupported('flash.net.FileReference', 'api');
      this._globalScope.navigateToURL = (req) => {
        const url = req && req.url ? req.url : String(req || '');
        if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`navigateToURL(${url.slice(0, 64)})`);
      };
    }

    _nowMs() {
      return (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now()
        : Date.now();
    }

    _isFlashPackageQName(qname) {
      if (!qname || typeof qname !== 'string') return false;
      return /^(flash|fl|mx|spark|air|com\.adobe)\./.test(qname);
    }

    _recordMissingApi(apiName) {
      if (!apiName) return;
      if (this._rtMissingApis.size < 24) {
        this._rtMissingApis.add(String(apiName).slice(0, 80));
      }
    }

    _countTotalSvgNodes() {
      const root = this._rootGroup;
      if (!root) return 0;
      let count = 0;
      const walk = (el) => {
        if (!el || count >= 10000) return;
        count++;
        const kids = el.children || el.childNodes;
        if (kids && kids.length) {
          for (let i = 0; i < kids.length; i++) walk(kids[i]);
        }
      };
      walk(root);
      return count;
    }

    _recordRtFrameTiming(ms) {
      this._rtFrameMsBuf[this._rtFrameBufIdx] = ms >= 0 ? ms : 0;
      this._rtFrameBufIdx = (this._rtFrameBufIdx + 1) % 60;
      if (this._rtFrameBufCount < 60) this._rtFrameBufCount++;
      if ((this._tickCount & 7) === 1 || this._rtPeakSvgNodes === 0) {
        const nodes = this._countTotalSvgNodes();
        this._rtLastSvgNodes = nodes;
        if (nodes > this._rtPeakSvgNodes) this._rtPeakSvgNodes = nodes;
      }
    }

    _resolveClass(name) {
      if (!name) return null;
      const clean = String(name).replace(/::/g, '.');
      return this._classes.get(clean) || this._simpleClasses.get(clean) || this._simpleClasses.get(clean.split('.').pop()) || null;
    }

    _loadAbcBlocks() {
      const blocks = Array.isArray(this.program.abc) ? this.program.abc : [];
      this._parsedAbcs = [];
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b || !b.b64) continue;
        try {
          const bytes = base64ToBytes(b.b64);
          const abc = parseAbcFile(bytes, b.n || `abc_${i}`);
          this._parsedAbcs.push(abc);
          this._registerAbcBlueprintTraits(abc);
        } catch (err) {
          const msg = `ABC parse error (${b.n || i}): ${err.message}`;
          this._warnings.push(msg);
          if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
        }
      }

      // Pre-create per-script global objects & pre-register all script traits (slots, consts, package funcs, classes)
      const scriptEntries = [];
      for (let i = 0; i < this._parsedAbcs.length; i++) {
        const abc = this._parsedAbcs[i];
        for (let s = 0; s < abc.scripts.length; s++) {
          const script = abc.scripts[s];
          const scriptObj = Object.create(this._globalScope);
          const slotNames = [];
          Object.defineProperty(scriptObj, '_slotNames', { value: slotNames, enumerable: false, configurable: true });
          const scriptClasses = [];
          let nextSlot = 1;
          for (let t = 0; t < script.traits.length; t++) {
            const tr = script.traits[t];
            const isSlotTrait = tr.kind === 0 || tr.kind === 4 || tr.kind === 5 || tr.kind === 6;
            if (isSlotTrait) {
              const sid = tr.slotId > 0 ? tr.slotId : nextSlot++;
              if (sid >= nextSlot) nextSlot = sid + 1;
              slotNames[sid] = tr.name;
            }
            if (tr.kind === 4) {
              const desc = this._ensureAbcClass(abc, tr.classIdx, [scriptObj], true);
              if (desc) {
                scriptObj[tr.name] = desc;
                scriptClasses.push(desc);
              }
            } else if (tr.kind === 0 || tr.kind === 6) {
              scriptObj[tr.name] = resolveConstantValue(abc.cpool, tr.vindex, tr.vkind);
              const propName = tr.name;
              const qn = tr.qname;
              if (qn && !Object.prototype.hasOwnProperty.call(this._globalScope, qn)) {
                Object.defineProperty(this._globalScope, qn, {
                  get: () => scriptObj[propName],
                  set: (v) => { scriptObj[propName] = v; },
                  configurable: true,
                  enumerable: false,
                });
              }
              if (propName && !Object.prototype.hasOwnProperty.call(this._globalScope, propName)) {
                Object.defineProperty(this._globalScope, propName, {
                  get: () => scriptObj[propName],
                  set: (v) => { scriptObj[propName] = v; },
                  configurable: true,
                  enumerable: false,
                });
              }
            } else if (tr.kind === 1 || tr.kind === 5) {
              const mIdx = tr.methodIdx;
              const fn = (...args) => this._execMethod(abc, mIdx, scriptObj, args, [scriptObj]);
              scriptObj[tr.name] = fn;
              if (tr.qname && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.qname)) {
                this._globalScope[tr.qname] = fn;
              }
              if (tr.name && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.name)) {
                this._globalScope[tr.name] = fn;
              }
            } else if (tr.kind === 2 || tr.kind === 3) {
              const prevDesc = Object.getOwnPropertyDescriptor(scriptObj, tr.name);
              const existing = prevDesc && (prevDesc.get || prevDesc.set)
                ? { get: prevDesc.get, set: prevDesc.set, configurable: true, enumerable: true }
                : { configurable: true, enumerable: true };
              if (tr.kind === 2) existing.get = () => this._execMethod(abc, tr.methodIdx, scriptObj, [], [scriptObj]);
              else existing.set = (v) => this._execMethod(abc, tr.methodIdx, scriptObj, [v], [scriptObj]);
              Object.defineProperty(scriptObj, tr.name, existing);
              if (tr.qname && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.qname)) {
                Object.defineProperty(this._globalScope, tr.qname, existing);
              }
            }
          }
          scriptEntries.push({ abc, script, scriptObj, scriptClasses });
        }
      }

      // Run script initializers in order
      for (let e = 0; e < scriptEntries.length; e++) {
        const { abc, script, scriptObj, scriptClasses } = scriptEntries[e];
        if (abc.methods[script.init] && abc.methods[script.init].body) {
          this._execMethod(abc, script.init, scriptObj, [], [scriptObj]);
        }
        for (let ci = 0; ci < scriptClasses.length; ci++) {
          const desc = scriptClasses[ci];
          if (desc && !desc.cinitDone) {
            desc.cinitDone = true;
            if (desc.abc && desc.classInfo && desc.abc.methods[desc.classInfo.cinit] && desc.abc.methods[desc.classInfo.cinit].body) {
              this._execMethod(desc.abc, desc.classInfo.cinit, desc.staticObj, [], desc.scopeChain, desc);
            }
          }
        }
      }
    }

    _registerAbcBlueprintTraits(abc) {
      const sym = this.program.sym || {};
      const charByClass = new Map();
      Object.keys(sym).forEach((cid) => charByClass.set(sym[cid], Number(cid)));

      for (let i = 0; i < abc.instances.length; i++) {
        const inst = abc.instances[i];
        const slots = [];
        const methods = [];
        for (let t = 0; t < inst.traits.length; t++) {
          const tr = inst.traits[t];
          if (tr.kind === 0 || tr.kind === 6) {
            slots.push({ name: tr.name, type: tr.typeName, kind: tr.kind === 6 ? 'const' : 'var' });
          } else if (tr.kind === 1 || tr.kind === 2 || tr.kind === 3) {
            const m = abc.methods[tr.methodIdx];
            methods.push({
              name: tr.name,
              params: m ? m.paramTypes.map((pt) => (abc.cpool.multinames[pt] && abc.cpool.multinames[pt].qname) || '*') : [],
              returnType: m ? m.returnType : '*',
            });
          }
        }
        this.traits.register({
          name: inst.qname,
          superName: inst.superName,
          source: 'as3',
          charId: charByClass.get(inst.qname) ?? charByClass.get(inst.name),
          isDocumentClass: inst.qname === this.program.dc || inst.name === this.program.dc,
          slots,
          methods,
          events: [],
        });
      }
    }

    _ensureAbcClass(abc, classIdx, scopeChain, skipCinit) {
      const inst = abc.instances[classIdx];
      const cls = abc.classes[classIdx];
      if (!inst || !cls) return null;

      let desc = this._classes.get(inst.qname);
      if (desc && desc.abc === abc && desc.instInfo === inst) {
        if (!skipCinit && !desc.cinitDone) {
          if (scopeChain && scopeChain.length) desc.scopeChain = scopeChain.slice();
          if (!desc.superClass && inst.superName) desc.superClass = this._resolveClass(inst.superName);
          desc.cinitDone = true;
          if (abc.methods[cls.cinit] && abc.methods[cls.cinit].body) {
            this._execMethod(abc, cls.cinit, desc.staticObj, [], desc.scopeChain, desc);
          }
        }
        return desc;
      }

      const superCls = this._resolveClass(inst.superName);
      const sym = this.program.sym || {};
      let symCharId = 0;
      Object.keys(sym).forEach((cid) => {
        if (sym[cid] === inst.qname || sym[cid] === inst.name) symCharId = Number(cid);
      });

      const resolvedIfaces = [];
      if (Array.isArray(inst.interfaces)) {
        for (let k = 0; k < inst.interfaces.length; k++) {
          const imn = abc.cpool.multinames[inst.interfaces[k]];
          if (imn && (imn.qname || imn.name)) {
            resolvedIfaces.push({ name: imn.name || '', qname: imn.qname || imn.name || '' });
          }
        }
      }

      desc = new AS3ClassDescriptor({
        qname: inst.qname,
        simpleName: inst.name,
        superClass: superCls,
        interfaces: resolvedIfaces,
        abc,
        instInfo: inst,
        classInfo: cls,
        symbolCharId: symCharId,
        scopeChain: scopeChain ? scopeChain.slice() : [this._globalScope],
      });

      // Populate instance traits & slots (keeping getter+setter pairs intact and private traits isolated)
      let nextSlot = 1;
      for (let i = 0; i < inst.traits.length; i++) {
        const tr = inst.traits[i];
        const targetMap = tr.isPrivate ? desc.privateTraits : desc.instanceTraits;
        if (tr.kind === 2 || tr.kind === 3) {
          const prev = targetMap.get(tr.name);
          if (prev && prev._accessorPair) {
            if (tr.kind === 2) prev.getter = tr;
            else prev.setter = tr;
          } else {
            targetMap.set(tr.name, {
              _accessorPair: true,
              name: tr.name,
              isPrivate: tr.isPrivate,
              getter: tr.kind === 2 ? tr : null,
              setter: tr.kind === 3 ? tr : null,
            });
          }
        } else {
          targetMap.set(tr.name, tr);
        }
        if (tr.kind === 0 || tr.kind === 6) {
          const sid = tr.slotId || nextSlot++;
          desc.instanceSlots[sid] = tr;
        }
      }

      // Populate static traits & slots
      let nextStaticSlot = 1;
      for (let i = 0; i < cls.traits.length; i++) {
        const tr = cls.traits[i];
        desc.staticTraits.set(tr.name, tr);
        if (tr.kind === 0 || tr.kind === 6) {
          const sid = tr.slotId || nextStaticSlot++;
          desc.staticSlots[sid] = tr;
          desc.staticObj[tr.name] = resolveConstantValue(abc.cpool, tr.vindex, tr.vkind);
        } else if (tr.kind === 1) {
          desc.staticObj[tr.name] = (...args) => this._execMethod(abc, tr.methodIdx, desc.staticObj, args, desc.scopeChain, desc);
        } else if (tr.kind === 2 || tr.kind === 3) {
          const prevDesc = Object.getOwnPropertyDescriptor(desc.staticObj, tr.name);
          const existing = prevDesc && (prevDesc.get || prevDesc.set)
            ? { get: prevDesc.get, set: prevDesc.set, configurable: true, enumerable: true }
            : { configurable: true, enumerable: true };
          if (tr.kind === 2) existing.get = () => this._execMethod(abc, tr.methodIdx, desc.staticObj, [], desc.scopeChain, desc);
          else existing.set = (v) => this._execMethod(abc, tr.methodIdx, desc.staticObj, [v], desc.scopeChain, desc);
          Object.defineProperty(desc.staticObj, tr.name, existing);
        }
      }

      this._classes.set(desc.qname, desc);
      this._simpleClasses.set(desc.simpleName, desc);
      this._globalScope[desc.simpleName] = desc;
      this._globalScope[desc.qname] = desc;

      // Run cinit once (unless deferred until script.init executes newclass)
      if (!skipCinit && !desc.cinitDone) {
        desc.cinitDone = true;
        if (abc.methods[cls.cinit] && abc.methods[cls.cinit].body) {
          this._execMethod(abc, cls.cinit, desc.staticObj, [], desc.scopeChain, desc);
        }
      }

      return desc;
    }

    _instantiateClass(clsDesc, args) {
      if (!clsDesc) return {};
      if (!(clsDesc instanceof AS3ClassDescriptor) && clsDesc._classDesc) {
        clsDesc = clsDesc._classDesc;
      }
      if (typeof clsDesc === 'function') {
        return new clsDesc(...(args || []));
      }

      // Built-in native class directly
      if (clsDesc.nativeCtor && !clsDesc.abc) {
        const inst = clsDesc.nativeCtor.apply(null, args || []);
        if (inst && typeof inst === 'object') inst._as3Class = clsDesc;
        return inst;
      }

      // Find nearest native ancestor to allocate host backing object (Sprite / MovieClip / BitmapData / Bitmap / Sound / etc.)
      let nativeAncestor = clsDesc.superClass;
      while (nativeAncestor && !nativeAncestor.nativeCtor) {
        nativeAncestor = nativeAncestor.superClass;
      }

      let obj;
      if (nativeAncestor && nativeAncestor.qname === 'flash.display.BitmapData') {
        const bmEntry = clsDesc.symbolCharId > 0 && this.program.bm ? this.program.bm[clsDesc.symbolCharId] : null;
        const bw = args && args.length > 0 && Number(args[0]) > 0 ? Number(args[0]) : (bmEntry ? bmEntry.w : 1);
        const bh = args && args.length > 1 && Number(args[1]) > 0 ? Number(args[1]) : (bmEntry ? bmEntry.h : 1);
        const tr = args && args.length > 2 ? Boolean(args[2]) : true;
        const fc = args && args.length > 3 ? Number(args[3]) : 0xffffffff;
        obj = new AS3BitmapData(bw, bh, tr, fc, bmEntry);
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.display.Bitmap' || nativeAncestor.qname === 'mx.core.BitmapAsset')) {
        const bmEntry = clsDesc.symbolCharId > 0 && this.program.bm ? this.program.bm[clsDesc.symbolCharId] : null;
        const bmdArg = (args && args[0]) || (bmEntry ? new AS3BitmapData(bmEntry.w || 1, bmEntry.h || 1, true, 0xffffffff, bmEntry) : null);
        obj = new AS3Bitmap(this, bmdArg, args && args[1], args && args[2]);
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.media.Sound' || nativeAncestor.qname === 'mx.core.SoundAsset')) {
        obj = new AS3Sound(this, clsDesc.symbolCharId || 0);
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.utils.ByteArray' || nativeAncestor.qname === 'mx.core.ByteArrayAsset')) {
        obj = new AS3ByteArray();
        const bdB64 = clsDesc.symbolCharId > 0 && this.program.bd ? this.program.bd[clsDesc.symbolCharId] : null;
        if (bdB64) {
          const raw = base64ToBytes(bdB64);
          obj._ensureCap(raw.length);
          obj._buf.set(raw, 0);
          obj._len = raw.length;
          obj._pos = 0;
        }
      } else if (nativeAncestor && nativeAncestor.qname === 'flash.display.MovieClip') {
        const isRootDocClass = clsDesc.qname === this.program.dc || clsDesc.simpleName === this.program.dc;
        const tlDef = clsDesc.symbolCharId > 0
          ? (this.program.sp && this.program.sp[clsDesc.symbolCharId])
          : (isRootDocClass ? { fc: this.program.fc || 1, l: this.program.l || [], fr: this.program.fr || [] } : null);
        obj = new AS3MovieClip(this, tlDef);
      } else if (nativeAncestor && nativeAncestor.nativeCtor) {
        obj = nativeAncestor.nativeCtor.apply(null, []);
      } else {
        obj = {};
      }
      obj._as3Class = clsDesc;

      // Collect class chain [topAbcSuper, ..., clsDesc] so derived traits override base traits
      const chain = [];
      let cur = clsDesc;
      while (cur && cur.abc) {
        chain.push(cur);
        cur = cur.superClass;
      }
      chain.reverse();

      const defaultSlotValue = (c, tr) => {
        let defVal = resolveConstantValue(c.abc.cpool, tr.vindex, tr.vkind);
        if (defVal === undefined) {
          if (tr.typeName === 'int' || tr.typeName === 'uint' || tr.typeName === 'Number') defVal = 0;
          else if (tr.typeName === 'Boolean') defVal = false;
          else defVal = null;
        }
        return defVal;
      };

      for (let ci = 0; ci < chain.length; ci++) {
        const c = chain[ci];
        // Non-private traits on the object directly (derived overrides base)
        c.instanceTraits.forEach((entry, name) => {
          if (entry && entry._accessorPair) {
            const prevOwn = Object.getOwnPropertyDescriptor(obj, name);
            const existing = prevOwn && (prevOwn.get || prevOwn.set)
              ? { get: prevOwn.get, set: prevOwn.set, configurable: true, enumerable: true }
              : { configurable: true, enumerable: true };
            const abcRef = c.abc;
            const scRef = c.scopeChain;
            if (entry.getter) {
              const gIdx = entry.getter.methodIdx;
              existing.get = () => this._execMethod(abcRef, gIdx, obj, [], scRef, c);
            }
            if (entry.setter) {
              const sIdx = entry.setter.methodIdx;
              existing.set = (val) => this._execMethod(abcRef, sIdx, obj, [val], scRef, c);
            }
            if (!existing.get || !existing.set) {
              let proto = Object.getPrototypeOf(obj);
              while (proto && proto !== Object.prototype && (!existing.get || !existing.set)) {
                const pd = Object.getOwnPropertyDescriptor(proto, name);
                if (pd && (pd.get || pd.set)) {
                  if (!existing.get && pd.get) existing.get = pd.get;
                  if (!existing.set && pd.set) existing.set = pd.set;
                  break;
                }
                proto = Object.getPrototypeOf(proto);
              }
            }
            Object.defineProperty(obj, name, existing);
          } else if (entry.kind === 0 || entry.kind === 6) {
            if (!(name in obj)) obj[name] = defaultSlotValue(c, entry);
          } else if (entry.kind === 1) {
            const abcRef = c.abc;
            const mIdx = entry.methodIdx;
            const scRef = c.scopeChain;
            obj[name] = (...mArgs) => this._execMethod(abcRef, mIdx, obj, mArgs, scRef, c);
          }
        });

        // Private traits isolated per defining class c (zero base/derived collision!)
        if (c.privateTraits) c.privateTraits.forEach((entry, name) => {
          const pKey = c._privKey(name);
          if (entry && entry._accessorPair) {
            const prevOwn = Object.getOwnPropertyDescriptor(obj, pKey);
            const existing = prevOwn && (prevOwn.get || prevOwn.set)
              ? { get: prevOwn.get, set: prevOwn.set, configurable: true, enumerable: false }
              : { configurable: true, enumerable: false };
            const abcRef = c.abc;
            const scRef = c.scopeChain;
            if (entry.getter) {
              const gIdx = entry.getter.methodIdx;
              existing.get = () => this._execMethod(abcRef, gIdx, obj, [], scRef, c);
            }
            if (entry.setter) {
              const sIdx = entry.setter.methodIdx;
              existing.set = (val) => this._execMethod(abcRef, sIdx, obj, [val], scRef, c);
            }
            Object.defineProperty(obj, pKey, existing);
          } else if (entry.kind === 0 || entry.kind === 6) {
            Object.defineProperty(obj, pKey, {
              value: defaultSlotValue(c, entry),
              writable: true,
              configurable: true,
              enumerable: false,
            });
          } else if (entry.kind === 1) {
            const abcRef = c.abc;
            const mIdx = entry.methodIdx;
            const scRef = c.scopeChain;
            Object.defineProperty(obj, pKey, {
              value: (...mArgs) => this._execMethod(abcRef, mIdx, obj, mArgs, scRef, c),
              writable: true,
              configurable: true,
              enumerable: false,
            });
          }
        });
      }

      // If this class is bound to a SymbolClass Sprite or Document Class (charId === 0), attach timeline children
      const isRootDocClass = clsDesc.qname === this.program.dc || clsDesc.simpleName === this.program.dc;
      let attachedRootSilently = false;
      if (isRootDocClass && this.stage && !this.rootDoc && obj instanceof AS3DisplayObject) {
        this.rootDoc = obj;
        this.rootClip = obj;
        obj.parent = this.stage;
        if (!this.stage._children.includes(obj)) {
          this.stage._children.push(obj);
        }
        if (this._doc) {
          const parentEl = this.stage._ensureSvg(this._doc);
          const childEl = obj._ensureSvg(this._doc);
          if (parentEl && childEl && childEl.parentNode !== parentEl) {
            parentEl.appendChild(childEl);
          }
          obj._syncSvg(this._doc);
        }
        attachedRootSilently = true;
      }
      if (clsDesc.symbolCharId > 0 && this.program.sp && this.program.sp[clsDesc.symbolCharId]) {
        if (obj instanceof AS3MovieClip) obj._syncTimeline();
        else this._syncTimelineFrame(obj, this.program.sp[clsDesc.symbolCharId], 1);
      } else if (isRootDocClass) {
        if (obj instanceof AS3MovieClip) obj._syncTimeline();
        else this._syncTimelineFrame(obj, { fr: this.program.fr || [] }, 1);
      }

      // Run instance constructor (iinit) with ownerClass = clsDesc
      if (clsDesc.abc && clsDesc.instInfo && clsDesc.abc.methods[clsDesc.instInfo.iinit]) {
        const initM = clsDesc.abc.methods[clsDesc.instInfo.iinit];
        if (initM && initM.body) {
          this._execMethod(clsDesc.abc, clsDesc.instInfo.iinit, obj, args || [], clsDesc.scopeChain, clsDesc);
        }
      }

      if (attachedRootSilently && this.stage) {
        obj.dispatchEvent(new AS3Event(AS3Event.ADDED, true));
        this.stage._notifyAddedToStageSubtree(obj);
      }

      return obj;
    }

    _inferNativeAs3Class(val) {
      if (!val || typeof val !== 'object') return null;
      if (val._as3Class) return val._as3Class;
      if (val instanceof AS3Stage) return this._classes.get('flash.display.Stage') || null;
      if (val instanceof AS3MovieClip) return this._classes.get('flash.display.MovieClip') || null;
      if (val instanceof AS3Loader) return this._classes.get('flash.display.Loader') || null;
      if (val instanceof AS3Sprite) return this._classes.get('flash.display.Sprite') || null;
      if (val instanceof AS3Bitmap) return this._classes.get('flash.display.Bitmap') || null;
      if (val instanceof AS3BitmapData) return this._classes.get('flash.display.BitmapData') || null;
      if (val instanceof AS3SimpleButton) return this._classes.get('flash.display.SimpleButton') || null;
      if (val instanceof AS3TextField) return this._classes.get('flash.text.TextField') || null;
      if (val instanceof AS3Shape) return this._classes.get('flash.display.Shape') || null;
      if (val instanceof AS3DisplayObjectContainer) return this._classes.get('flash.display.DisplayObjectContainer') || null;
      if (val instanceof AS3DisplayObject) return this._classes.get('flash.display.DisplayObject') || null;
      if (val instanceof AS3MouseEvent) return this._classes.get('flash.events.MouseEvent') || null;
      if (val instanceof AS3KeyboardEvent) return this._classes.get('flash.events.KeyboardEvent') || null;
      if (val instanceof AS3TimerEvent) return this._classes.get('flash.events.TimerEvent') || null;
      if (val instanceof AS3FocusEvent) return this._classes.get('flash.events.FocusEvent') || null;
      if (val instanceof AS3ProgressEvent) return this._classes.get('flash.events.ProgressEvent') || null;
      if (val instanceof AS3IOErrorEvent) return this._classes.get('flash.events.IOErrorEvent') || null;
      if (val instanceof AS3SecurityErrorEvent) return this._classes.get('flash.events.SecurityErrorEvent') || null;
      if (val instanceof AS3ErrorEvent) return this._classes.get('flash.events.ErrorEvent') || null;
      if (val instanceof AS3TextEvent) return this._classes.get('flash.events.TextEvent') || null;
      if (val instanceof AS3Event) return this._classes.get('flash.events.Event') || null;
      if (val instanceof AS3Point) return this._classes.get('flash.geom.Point') || null;
      if (val instanceof AS3Rectangle) return this._classes.get('flash.geom.Rectangle') || null;
      if (val instanceof AS3Matrix) return this._classes.get('flash.geom.Matrix') || null;
      if (val instanceof AS3ColorTransform) return this._classes.get('flash.geom.ColorTransform') || null;
      if (val instanceof AS3Vector3D) return this._classes.get('flash.geom.Vector3D') || null;
      if (val instanceof AS3Matrix3D) return this._classes.get('flash.geom.Matrix3D') || null;
      if (val instanceof AS3ByteArray) return this._classes.get('flash.utils.ByteArray') || null;
      if (val instanceof AS3Timer) return this._classes.get('flash.utils.Timer') || null;
      if (val instanceof AS3Sound) return this._classes.get('flash.media.Sound') || null;
      if (val instanceof AS3SoundChannel) return this._classes.get('flash.media.SoundChannel') || null;
      if (val instanceof AS3SoundTransform) return this._classes.get('flash.media.SoundTransform') || null;
      if (val instanceof AS3Vector) return this._classes.get('__AS3__.vec.Vector') || null;
      if (val instanceof AS3XML) return this._classes.get('XML') || null;
      if (val instanceof AS3XMLList) return this._classes.get('XMLList') || null;
      if (val instanceof BaseDispatcher) return this._classes.get('flash.events.EventDispatcher') || null;
      return null;
    }

    _classImplements(cls, targetQName, targetSimple, depth) {
      if (!cls || depth > 16) return false;
      if (cls.qname === targetQName || cls.simpleName === targetSimple && (!targetQName || targetQName === targetSimple)) return true;
      const ifaces = cls.interfaces;
      if (ifaces && ifaces.length) {
        for (let i = 0; i < ifaces.length; i++) {
          const inf = ifaces[i];
          if (inf.qname === targetQName || (inf.name === targetSimple && (!targetQName || targetQName.indexOf('.') < 0))) return true;
          const infDesc = this._resolveClass(inf.qname) || this._resolveClass(inf.name);
          if (infDesc && this._classImplements(infDesc, targetQName, targetSimple, depth + 1)) return true;
        }
      }
      return false;
    }

    _isInstanceOf(val, targetType, targetNameFallback) {
      if (val === null || val === undefined) return false;
      if (targetType === Object || targetNameFallback === 'Object' || targetNameFallback === '*') return true;
      if (targetType === Number || targetNameFallback === 'Number') return typeof val === 'number';
      if (targetType === this._globalScope.int || targetNameFallback === 'int') {
        return typeof val === 'number' && Number.isFinite(val) && (val | 0) === val;
      }
      if (targetType === this._globalScope.uint || targetNameFallback === 'uint') {
        return typeof val === 'number' && Number.isFinite(val) && (val >>> 0) === val;
      }
      if (targetType === Boolean || targetNameFallback === 'Boolean') return typeof val === 'boolean';
      if (targetType === String || targetNameFallback === 'String') return typeof val === 'string';
      if (targetType === Array || targetNameFallback === 'Array') return Array.isArray(val);
      if (targetType === Function || targetNameFallback === 'Function') return typeof val === 'function';

      let targetDesc = targetType instanceof AS3ClassDescriptor ? targetType : null;
      if (!targetDesc && targetNameFallback) {
        targetDesc = this._resolveClass(targetNameFallback);
      }
      if (targetDesc) {
        let cur = (val && val._as3Class) || this._inferNativeAs3Class(val);
        while (cur) {
          if (cur === targetDesc || cur.qname === targetDesc.qname) return true;
          if (this._classImplements(cur, targetDesc.qname, targetDesc.simpleName, 0)) return true;
          cur = cur.superClass;
        }
        return false;
      }
      if (typeof targetType === 'function') {
        try { return val instanceof targetType; } catch (_) { return false; }
      }
      // Interface not yet instantiated as AS3ClassDescriptor — check by raw name/qname
      if (targetNameFallback && val && typeof val === 'object') {
        let cur = val._as3Class || this._inferNativeAs3Class(val);
        const simple = targetNameFallback.split('.').pop();
        while (cur) {
          if (cur.qname === targetNameFallback || cur.simpleName === simple) return true;
          if (this._classImplements(cur, targetNameFallback, simple, 0)) return true;
          cur = cur.superClass;
        }
      }
      return false;
    }

    _getSuperProp(ownerClass, receiver, name, qname) {
      if (receiver === null || receiver === undefined) return undefined;
      let cur = ownerClass ? ownerClass.superClass : (receiver._as3Class ? receiver._as3Class.superClass : null);
      while (cur) {
        if (cur.abc) {
          const tr = cur.instanceTraits.get(name);
          if (tr) {
            if (tr._accessorPair) {
              if (tr.getter) return this._execMethod(cur.abc, tr.getter.methodIdx, receiver, [], cur.scopeChain, cur);
              return undefined;
            }
            if (tr.kind === 1) {
              const cRef = cur;
              const mIdx = tr.methodIdx;
              return (...mArgs) => this._execMethod(cRef.abc, mIdx, receiver, mArgs, cRef.scopeChain, cRef);
            }
            return receiver[name];
          }
        } else {
          // Native superclass reached: look up on native prototype (bypassing own subclass overrides)
          let proto = Object.getPrototypeOf(receiver);
          while (proto && proto !== Object.prototype) {
            const desc = Object.getOwnPropertyDescriptor(proto, name);
            if (desc) {
              if (typeof desc.get === 'function') return desc.get.call(receiver);
              return typeof desc.value === 'function' ? desc.value.bind(receiver) : desc.value;
            }
            proto = Object.getPrototypeOf(proto);
          }
          break;
        }
        cur = cur.superClass;
      }
      return this._getProp(receiver, name, qname);
    }

    _setSuperProp(ownerClass, receiver, name, val) {
      if (receiver === null || receiver === undefined) return;
      let cur = ownerClass ? ownerClass.superClass : (receiver._as3Class ? receiver._as3Class.superClass : null);
      while (cur) {
        if (cur.abc) {
          const tr = cur.instanceTraits.get(name);
          if (tr && tr._accessorPair && tr.setter) {
            this._execMethod(cur.abc, tr.setter.methodIdx, receiver, [val], cur.scopeChain, cur);
            return;
          }
          if (tr && (tr.kind === 0 || tr.kind === 6)) {
            receiver[name] = val;
            return;
          }
        } else {
          let proto = Object.getPrototypeOf(receiver);
          while (proto && proto !== Object.prototype) {
            const desc = Object.getOwnPropertyDescriptor(proto, name);
            if (desc && typeof desc.set === 'function') {
              desc.set.call(receiver, val);
              return;
            }
            proto = Object.getPrototypeOf(proto);
          }
          break;
        }
        cur = cur.superClass;
      }
      this._setProp(receiver, name, val);
    }

    _resolveMultiname(cpool, idx, stack) {
      const mn = cpool.multinames[idx];
      if (!mn) return { name: '', qname: '', isPrivate: false, isAttr: false, rawKey: undefined };
      let name = mn.name;
      let rawKey = undefined;
      let ns = mn.ns || '';
      if (mn.isRuntimeName) {
        rawKey = stack.pop();
        name = rawKey === null || rawKey === undefined ? '' : String(rawKey);
      }
      if (mn.isRuntimeNs) {
        const rawNs = stack.pop();
        ns = rawNs && typeof rawNs === 'object' ? (rawNs.uri || rawNs.name || '') : String(rawNs || '');
      }
      return { name, rawKey, ns, qname: ns ? `${ns}.${name}` : name, isPrivate: Boolean(mn.isPrivate), isAttr: Boolean(mn.isAttr), mn };
    }

    _getDomainMemDV() {
      const mem = this._currentDomain && this._currentDomain.domainMemory;
      if (!(mem instanceof AS3ByteArray)) return null;
      if (this._domainMemBuf !== mem._buf) {
        this._domainMemBuf = mem._buf;
        this._domainMemDV = new DataView(mem._buf.buffer, mem._buf.byteOffset, mem._buf.byteLength);
      }
      return { dv: this._domainMemDV, len: mem._len };
    }

    _dmLoad(kind, addr) {
      const m = this._getDomainMemDV();
      const a = addr | 0;
      if (!m || a < 0) return 0;
      if (kind === 1) return a + 1 <= m.len ? m.dv.getUint8(a) : 0;
      if (kind === 2) return a + 2 <= m.len ? m.dv.getUint16(a, true) : 0;
      if (kind === 4) return a + 4 <= m.len ? m.dv.getInt32(a, true) : 0;
      if (kind === 5) return a + 4 <= m.len ? m.dv.getFloat32(a, true) : 0;
      if (kind === 8) return a + 8 <= m.len ? m.dv.getFloat64(a, true) : 0;
      return 0;
    }

    _dmStore(kind, val, addr) {
      const m = this._getDomainMemDV();
      const a = addr | 0;
      if (!m || a < 0) return;
      if (kind === 1 && a + 1 <= m.len) m.dv.setUint8(a, val & 0xff);
      else if (kind === 2 && a + 2 <= m.len) m.dv.setUint16(a, val & 0xffff, true);
      else if (kind === 4 && a + 4 <= m.len) m.dv.setInt32(a, val | 0, true);
      else if (kind === 5 && a + 4 <= m.len) m.dv.setFloat32(a, Number(val), true);
      else if (kind === 8 && a + 8 <= m.len) m.dv.setFloat64(a, Number(val), true);
    }

    _getEnumKeys(obj) {
      if (!obj || typeof obj !== 'object') return _EMPTY_ARGS;
      if (obj instanceof AS3XMLList) {
        const ks = new Array(obj._items.length);
        for (let i = 0; i < obj._items.length; i++) ks[i] = i;
        return ks;
      }
      if (obj instanceof AS3XML) return [0];
      if (obj instanceof AS3Vector) {
        const ks = new Array(obj._items.length);
        for (let i = 0; i < obj._items.length; i++) ks[i] = i;
        return ks;
      }
      if (obj instanceof Map) return Array.from(obj.keys());
      return Object.keys(obj);
    }

    _getEnumVal(obj, key) {
      if (!obj || typeof obj !== 'object') return undefined;
      if (obj instanceof AS3XMLList) return obj._items[key];
      if (obj instanceof AS3XML) return key === 0 ? obj : undefined;
      if (obj instanceof AS3Vector) return obj._items[key];
      if (obj instanceof Map) return obj.get(key);
      return obj[key];
    }

    _opCallMethod(receiver, dispId, callArgs, ownerCls) {
      if (!receiver || typeof receiver !== 'object') return undefined;
      const cls = receiver._as3Class || ownerCls;
      if (cls && cls.abc && cls.instInfo && cls.instInfo.traits) {
        const tr = cls.instInfo.traits.find((t) => (t.kind === 1 || t.kind === 2 || t.kind === 3) && t.dispId === dispId);
        if (tr) return this._execMethod(cls.abc, tr.methodIdx, receiver, callArgs, cls.scopeChain, cls);
      }
      return undefined;
    }

    _findInScopes(scopes, mnInfo, strict, ownerClass) {
      // Search scope chain top-down (skipping globalScope until after ownerClass static scope)
      for (let i = scopes.length - 1; i >= 0; i--) {
        const sc = scopes[i];
        if (!sc || sc === this._globalScope || (typeof sc !== 'object' && typeof sc !== 'function')) continue;
        if (sc instanceof AS3ClassDescriptor) {
          if (mnInfo.name in sc.staticObj || sc.staticTraits.has(mnInfo.name)) return sc.staticObj;
        } else {
          if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(mnInfo.name) && (mnInfo.isPrivate || sc._as3Class)) {
            const pk = ownerClass._privKey(mnInfo.name);
            if (pk in sc) return sc;
          }
          if (mnInfo.name in sc) return sc;
          if (mnInfo.qname && mnInfo.qname in sc) return sc;
        }
      }
      // Lexical class static scope (instance methods can reference static traits of their class & superclasses)
      let curCls = ownerClass;
      while (curCls) {
        if (curCls.staticObj && (mnInfo.name in curCls.staticObj || (curCls.staticTraits && curCls.staticTraits.has(mnInfo.name)))) {
          return curCls.staticObj;
        }
        curCls = curCls.superClass;
      }
      // Check registered classes (e.g. flash.events.Event / Sprite / DocumentClass)
      if (mnInfo.mn && mnInfo.mn.isRuntimeNs && mnInfo.ns) {
        // Explicit runtime namespace lookup (e.g. ns::["ApplicationDomain"]) must match the namespace!
        if (this._classes.has(mnInfo.qname) || (mnInfo.qname in this._globalScope)) {
          return this._globalScope;
        }
        if (strict) {
          throw new AVM2ThrownValue(new ReferenceError(`Error #1065: Variable ${mnInfo.qname} is not defined.`));
        }
        return this._globalScope;
      }
      const cls = this._resolveClass(mnInfo.qname) || this._resolveClass(mnInfo.name);
      if (cls) return this._globalScope;
      if (mnInfo.qname && mnInfo.qname in this._globalScope) return this._globalScope;
      if (mnInfo.name in this._globalScope) return this._globalScope;
      if (strict) return this._globalScope;
      return this._globalScope;
    }

    _getProp(obj, name, qname, ownerClass, isPrivateAccess, isAttr, rawKey) {
      if (obj === null || obj === undefined) return undefined;
      if (obj instanceof AS3XML || obj instanceof AS3XMLList) {
        if (isAttr) return obj.attribute(name);
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          return obj instanceof AS3XMLList ? obj._items[nIdx] : (nIdx === 0 ? obj : undefined);
        }
        if (typeof obj[name] === 'function') return obj[name];
        return obj.child(name);
      }
      if (obj instanceof AS3ClassDescriptor) {
        if (name in obj.staticObj) return obj.staticObj[name];
        return obj[name];
      }
      if (obj === this._globalScope) {
        if (qname && this._classes.has(qname)) return this._classes.get(qname);
        if (qname && qname in this._globalScope) return this._globalScope[qname];
        if (name in this._globalScope) return this._globalScope[name];
        const c = this._resolveClass(qname) || this._resolveClass(name);
        if (c) return c;
        if (this._isFlashPackageQName(qname)) {
          this._recordMissingApi(qname);
        }
      }
      if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(name) && typeof obj === 'object') {
        const pk = ownerClass._privKey(name);
        if (isPrivateAccess || (pk in obj && !(name in obj))) {
          if (pk in obj) return obj[pk];
        }
      }
      if (obj instanceof Map) return obj.get(rawKey !== undefined ? rawKey : name);
      if (obj instanceof AS3Vector) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) return obj._getAt(nIdx);
      }
      if (obj instanceof AS3ByteArray) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          return nIdx < obj._len ? obj._buf[nIdx] : 0;
        }
      }
      if (typeof obj !== 'object' && typeof obj !== 'function') return obj[name];
      if (name in obj) return obj[name];
      if (typeof obj.getChildByName === 'function') {
        const ch = obj.getChildByName(name);
        if (ch) return ch;
      }
      return obj[name];
    }

    _setProp(obj, name, val, ownerClass, isPrivateAccess, isAttr, rawKey) {
      if (obj === null || obj === undefined) return;
      if (obj instanceof AS3XML || obj instanceof AS3XMLList) {
        if (isAttr) { obj._setAttr(name, val); return; }
        obj._setChild(name, val);
        return;
      }
      if (obj instanceof AS3ClassDescriptor) {
        obj.staticObj[name] = val;
        return;
      }
      if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(name) && typeof obj === 'object') {
        const pk = ownerClass._privKey(name);
        if (isPrivateAccess || (pk in obj && !(name in obj))) {
          if (pk in obj) {
            obj[pk] = val;
            return;
          }
        }
      }
      if (obj instanceof Map) {
        obj.set(rawKey !== undefined ? rawKey : name, val);
        return;
      }
      if (obj instanceof AS3Vector) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          obj._setAt(nIdx, val);
          return;
        }
      }
      if (obj instanceof AS3ByteArray) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          obj._ensureCap(nIdx + 1);
          obj._buf[nIdx] = Number(val) & 0xff;
          if (nIdx + 1 > obj._len) obj._len = nIdx + 1;
          return;
        }
      }
      obj[name] = val;
    }

    _coerceType(val, typeName) {
      if (!typeName || typeName === '*') return val;
      if (typeName === 'int') return Number(val) | 0;
      if (typeName === 'uint') return Number(val) >>> 0;
      if (typeName === 'Number') return Number(val);
      if (typeName === 'Boolean') return Boolean(val);
      if (typeName === 'String') return val === null || val === undefined ? null : String(val);
      if (typeName === 'XML') return val instanceof AS3XML ? val : new AS3XML(val);
      if (typeName === 'XMLList') return val instanceof AS3XMLList ? val : new AS3XMLList(val);
      return val;
    }

    _getFrame(depth) {
      let frame = this._framePool[depth];
      if (!frame) {
        frame = { locals: [], stack: [], scopes: [] };
        this._framePool[depth] = frame;
      }
      return frame;
    }

    _opCallValue(fn, receiver, callArgs) {
      if (typeof fn === 'function') return fn.apply(receiver, callArgs);
      if (fn instanceof AS3ClassDescriptor) {
        if (fn.simpleName && fn.simpleName.startsWith('Vector.<') && typeof fn.nativeCtor === 'function') {
          return fn.nativeCtor.apply(null, callArgs);
        }
        return this._coerceType(callArgs[0], fn.simpleName);
      }
      return undefined;
    }

    _opCallProp(op, mn, receiver, callArgs, ownerClass) {
      const fn = this._getProp(receiver, mn.name, mn.qname, ownerClass, mn.isPrivate);
      let ret;
      if (typeof fn === 'function') {
        ret = fn.apply(op === 0x4c ? null : receiver, callArgs);
      } else if (fn instanceof AS3ClassDescriptor) {
        ret = this._opCallValue(fn, null, callArgs);
      } else if (mn.name) {
        if (receiver === this._globalScope && this._isFlashPackageQName(mn.qname)) {
          this._recordMissingApi(`${mn.qname}()`);
        } else if (receiver instanceof AS3ClassDescriptor && this._isFlashPackageQName(receiver.qname)) {
          this._recordMissingApi(`${receiver.qname}.${mn.name}()`);
        } else if (receiver && receiver._as3Class && this._isFlashPackageQName(receiver._as3Class.qname)) {
          this._recordMissingApi(`${receiver._as3Class.qname}.${mn.name}()`);
        } else if (receiver && (
          receiver instanceof AS3DisplayObject ||
          receiver instanceof AS3Graphics ||
          receiver instanceof AS3TextField ||
          receiver instanceof AS3ByteArray ||
          receiver instanceof AS3Sound ||
          receiver instanceof AS3BitmapData
        )) {
          const clsLabel = (receiver.constructor && receiver.constructor.name)
            ? receiver.constructor.name.replace(/^AS3/, 'flash.')
            : 'flash.Object';
          this._recordMissingApi(`${clsLabel}.${mn.name}()`);
        }
      }
      return ret;
    }

    _opConstructProp(mn, obj, callArgs, ownerClass) {
      const ctor = this._getProp(obj, mn.name, mn.qname, ownerClass, mn.isPrivate) || this._resolveClass(mn.qname) || this._resolveClass(mn.name);
      if (!ctor && this._isFlashPackageQName(mn.qname)) {
        this._recordMissingApi(`new ${mn.qname}()`);
      }
      return this._instantiateClass(ctor, callArgs);
    }

    _opConstructSuper(ownerClass, obj, callArgs) {
      const superCls = ownerClass ? ownerClass.superClass : (obj && obj._as3Class ? obj._as3Class.superClass : null);
      if (!superCls || !obj) return;
      if (superCls.abc && superCls.instInfo) {
        this._execMethod(superCls.abc, superCls.instInfo.iinit, obj, callArgs, superCls.scopeChain, superCls);
        return;
      }
      // Native Flash superclass constructor argument forwarding (Event, EventDispatcher, geom, Timer, Error)
      const qn = superCls.qname || '';
      if (obj instanceof AS3Event) {
        if (callArgs.length > 0 && callArgs[0] !== undefined) obj.type = String(callArgs[0]);
        if (callArgs.length > 1) obj.bubbles = Boolean(callArgs[1]);
        if (callArgs.length > 2) obj.cancelable = Boolean(callArgs[2]);
        if (obj instanceof AS3TextEvent && callArgs.length > 3) obj.text = String(callArgs[3] ?? '');
        if (obj instanceof AS3ErrorEvent && callArgs.length > 3) obj.text = String(callArgs[3] ?? '');
        if (obj instanceof AS3ProgressEvent) {
          if (callArgs.length > 3) obj.bytesLoaded = Number(callArgs[3]) || 0;
          if (callArgs.length > 4) obj.bytesTotal = Number(callArgs[4]) || 0;
        }
      } else if (qn === 'flash.events.EventDispatcher' || (obj instanceof BaseDispatcher && !(obj instanceof AS3DisplayObject))) {
        if (callArgs.length > 0 && callArgs[0]) obj._eventTarget = callArgs[0];
      } else if (obj instanceof AS3Point) {
        if (callArgs.length > 0) obj.x = Number(callArgs[0]) || 0;
        if (callArgs.length > 1) obj.y = Number(callArgs[1]) || 0;
      } else if (obj instanceof AS3Rectangle) {
        if (callArgs.length > 0) obj.x = Number(callArgs[0]) || 0;
        if (callArgs.length > 1) obj.y = Number(callArgs[1]) || 0;
        if (callArgs.length > 2) obj.width = Number(callArgs[2]) || 0;
        if (callArgs.length > 3) obj.height = Number(callArgs[3]) || 0;
      } else if (obj instanceof AS3Matrix) {
        if (callArgs.length > 0) obj.a = Number(callArgs[0]);
        if (callArgs.length > 1) obj.b = Number(callArgs[1]);
        if (callArgs.length > 2) obj.c = Number(callArgs[2]);
        if (callArgs.length > 3) obj.d = Number(callArgs[3]);
        if (callArgs.length > 4) obj.tx = Number(callArgs[4]);
        if (callArgs.length > 5) obj.ty = Number(callArgs[5]);
      } else if (obj instanceof AS3Timer) {
        if (callArgs.length > 0) obj._delay = Math.max(1, Number(callArgs[0]) || 16);
        if (callArgs.length > 1) obj._repeatCount = Math.max(0, Number(callArgs[1]) | 0);
      } else if (obj instanceof Error) {
        if (callArgs.length > 0 && callArgs[0] !== undefined) obj.message = String(callArgs[0]);
        if (callArgs.length > 1 && callArgs[1] !== undefined) obj.errorID = Number(callArgs[1]) | 0;
      }
    }

    _opCallSuper(ownerClass, receiver, mn, callArgs) {
      const fn = this._getSuperProp(ownerClass, receiver, mn.name, mn.qname);
      return typeof fn === 'function' ? fn.apply(receiver, callArgs) : undefined;
    }

    _opApplyType(baseType, typeArgs) {
      const elemTypeObj = typeArgs[0];
      const elemTypeName =
        elemTypeObj instanceof AS3ClassDescriptor
          ? elemTypeObj.simpleName
          : (typeof elemTypeObj === 'function' ? elemTypeObj.name : '*');
      return new AS3ClassDescriptor({
        qname: `${(baseType && baseType.qname) || '__AS3__.vec.Vector'}.<${elemTypeName}>`,
        simpleName: `Vector.<${elemTypeName}>`,
        nativeCtor: function (len, fixed) {
          if (Array.isArray(len)) {
            const v = new AS3Vector(0, false, elemTypeName);
            for (let i = 0; i < len.length; i++) v.push(len[i]);
            return v;
          }
          return new AS3Vector(len, fixed, elemTypeName);
        },
      });
    }

    _opGetSlot(obj, sid) {
      if (!obj || typeof obj !== 'object') return undefined;
      if (obj._slotNames && obj._slotNames[sid]) return obj[obj._slotNames[sid]];
      const scls = obj._classDesc;
      if (scls && scls.staticSlots[sid]) {
        const str = scls.staticSlots[sid];
        return str.isPrivate ? obj[scls._privKey(str.name)] : obj[str.name];
      }
      const cls = obj._as3Class;
      const tr = cls && cls.instanceSlots[sid];
      if (tr) return tr.isPrivate ? obj[cls._privKey(tr.name)] : obj[tr.name];
      return obj[`__slot_${sid}`];
    }

    _opSetSlot(obj, sid, val) {
      if (!obj || typeof obj !== 'object') return;
      if (obj._slotNames && obj._slotNames[sid]) {
        obj[obj._slotNames[sid]] = val;
        return;
      }
      const scls = obj._classDesc;
      if (scls && scls.staticSlots[sid]) {
        const str = scls.staticSlots[sid];
        if (str.isPrivate) obj[scls._privKey(str.name)] = val;
        else obj[str.name] = val;
        return;
      }
      const cls = obj._as3Class;
      const tr = cls && cls.instanceSlots[sid];
      if (tr) {
        if (tr.isPrivate) obj[cls._privKey(tr.name)] = val;
        else obj[tr.name] = val;
      } else {
        obj[`__slot_${sid}`] = val;
      }
    }

    // -------------------------------------------------------------------------
    // 5b. Pre-Decoded Flat ABC Method IR + Lazy Basic-Block Native JS JIT
    // -------------------------------------------------------------------------
    _compileMethodIR(abc, method) {
      const body = method.body;
      const code = body.code;
      const codeLen = code.length;
      const cpool = abc.cpool;

      const opsArr = [];
      const arg1Arr = [];
      const arg2Arr = [];
      const pcsArr = [];
      const rawBranchTargets = []; // { idx, targetPc }
      const rawSwitches = []; // { idx, opPc, defOff, offsets }
      const pcToIdx = new Int32Array(codeLen + 1);
      pcToIdx.fill(-1);

      let pc = 0;
      const readU8 = () => (pc < codeLen ? code[pc++] : 0);
      const readS8 = () => { const b = readU8(); return b & 0x80 ? b - 256 : b; };
      const readS24 = () => {
        if (pc + 3 > codeLen) { pc = codeLen; return 0; }
        let v = code[pc] | (code[pc + 1] << 8) | (code[pc + 2] << 16);
        pc += 3;
        if (v & 0x800000) v |= ~0xffffff;
        return v;
      };
      const readU30 = () => {
        let res = 0, shift = 0;
        for (let i = 0; i < 5; i++) {
          if (pc >= codeLen) return res >>> 0;
          const b = code[pc++];
          res |= (b & 0x7f) << shift;
          if ((b & 0x80) === 0) break;
          shift += 7;
        }
        return res >>> 0;
      };

      const mnCache = [];
      const cacheStaticMn = (idx, mnIdx) => {
        const mn = cpool.multinames[mnIdx];
        if (mn && !mn.isRuntimeName && !mn.isRuntimeNs) {
          mnCache[idx] = { name: mn.name, ns: mn.ns || '', qname: mn.qname, isPrivate: Boolean(mn.isPrivate), isAttr: Boolean(mn.isAttr), mn };
        } else {
          mnCache[idx] = null;
        }
      };

      let jitEligible = !(body.exceptions && body.exceptions.length > 0);
      let usesScopes = false;

      while (pc < codeLen) {
        const opPc = pc;
        const idx = opsArr.length;
        pcToIdx[opPc] = idx;
        const op = code[pc++];
        let a1 = 0, a2 = 0;

        switch (op) {
          case 0x01: case 0x02: case 0x07: case 0x09: case 0x03:
          case 0x1d: case 0x1e: case 0x1f: case 0x20: case 0x21:
          case 0x23: case 0x26: case 0x27: case 0x28:
          case 0x29: case 0x2a: case 0x2b: case 0x30:
          case 0x35: case 0x36: case 0x37: case 0x38: case 0x39:
          case 0x3a: case 0x3b: case 0x3c: case 0x3d: case 0x3e:
          case 0x47: case 0x48: case 0x50: case 0x51: case 0x52:
          case 0x57: case 0x64: case 0x6b:
          case 0x70: case 0x71: case 0x72: case 0x73: case 0x74: case 0x75: case 0x76: case 0x77: case 0x78:
          case 0x81: case 0x82: case 0x83: case 0x84: case 0x85: case 0x87: case 0x88: case 0x89:
          case 0x90: case 0x91: case 0x93: case 0x95: case 0x96: case 0x97:
          case 0xa0: case 0xa1: case 0xa2: case 0xa3: case 0xa4:
          case 0xa5: case 0xa6: case 0xa7: case 0xa8: case 0xa9: case 0xaa:
          case 0xab: case 0xac: case 0xad: case 0xae: case 0xaf: case 0xb0:
          case 0xb1: case 0xb3: case 0xb4:
          case 0xc0: case 0xc1: case 0xc4: case 0xc5: case 0xc6: case 0xc7:
          case 0xd0: case 0xd1: case 0xd2: case 0xd3:
          case 0xd4: case 0xd5: case 0xd6: case 0xd7:
            if (op === 0x30 || op === 0x1d || op === 0x64) usesScopes = true;
            if (op === 0x57 || op === 0x1e || op === 0x1f || op === 0x23) jitEligible = false;
            break;

          case 0x1c: // pushwith
            usesScopes = true;
            jitEligible = false;
            break;

          case 0x04: case 0x05: // getsuper / setsuper
          case 0x59: // getdescendants
          case 0x5d: case 0x5e: case 0x5f: // findprop*
          case 0x60: case 0x61: case 0x66: case 0x68: case 0x6a: // getlex / setprop / getprop / initprop / delprop
          case 0x80: case 0x86: case 0xb2: // coerce / astype / istype
            a1 = readU30();
            cacheStaticMn(idx, a1);
            if (op === 0x5d || op === 0x5e || op === 0x5f || op === 0x60) usesScopes = true;
            break;

          case 0x45: case 0x46: case 0x4a: case 0x4c: case 0x4e: case 0x4f: // callsuper/callprop/constructprop
            a1 = readU30();
            a2 = readU30();
            cacheStaticMn(idx, a1);
            break;

          case 0x43: case 0x44: // callmethod / callstatic
            a1 = readU30();
            a2 = readU30();
            if (op === 0x44) usesScopes = true;
            break;

          case 0x06: case 0x08: case 0x25: case 0x2c: case 0x2d: case 0x2e: case 0x2f: case 0x31:
          case 0x40: case 0x41: case 0x42: case 0x49: case 0x53:
          case 0x55: case 0x56: case 0x58: case 0x5a:
          case 0x62: case 0x63: case 0x67: case 0x6c: case 0x6d: case 0x6e: case 0x6f:
          case 0x92: case 0x94: case 0xc2: case 0xc3: case 0xf0: case 0xf1:
            a1 = readU30();
            if (op === 0x40 || op === 0x58 || op === 0x67 || op === 0x6e || op === 0x6f) usesScopes = true;
            if (op === 0x5a) jitEligible = false;
            break;

          case 0x24: // pushbyte (s8)
            a1 = readS8();
            break;

          case 0x65: // getscopeobject (u8)
            a1 = readU8();
            usesScopes = true;
            break;

          case 0x32: // hasnext2
            a1 = readU30();
            a2 = readU30();
            jitEligible = false;
            break;

          case 0x0c: case 0x0d: case 0x0e: case 0x0f:
          case 0x10: case 0x11: case 0x12: case 0x13:
          case 0x14: case 0x15: case 0x16: case 0x17:
          case 0x18: case 0x19: case 0x1a: {
            const off = readS24();
            rawBranchTargets.push({ idx, targetPc: pc + off });
            break;
          }

          case 0x1b: { // lookupswitch
            const defOff = readS24();
            const maxIdx = readU30();
            const offsets = [];
            for (let k = 0; k <= maxIdx; k++) offsets.push(readS24());
            rawSwitches.push({ idx, opPc, defOff, offsets });
            jitEligible = false;
            break;
          }

          case 0xef: // debug
            readU8(); readU30(); readU8(); readU30();
            break;

          default:
            jitEligible = false;
            break;
        }

        opsArr.push(op);
        arg1Arr.push(a1);
        arg2Arr.push(a2);
        pcsArr.push(opPc);
      }

      const instCount = opsArr.length;
      pcToIdx[codeLen] = instCount;

      const ops = new Uint8Array(opsArr);
      const arg1 = new Int32Array(arg1Arr);
      const arg2 = new Int32Array(arg2Arr);
      const pcs = new Int32Array(pcsArr);

      for (let i = 0; i < rawBranchTargets.length; i++) {
        const bt = rawBranchTargets[i];
        const tIdx = (bt.targetPc >= 0 && bt.targetPc <= codeLen) ? pcToIdx[bt.targetPc] : instCount;
        arg1[bt.idx] = tIdx >= 0 ? tIdx : instCount;
      }

      let switchTables = null;
      if (rawSwitches.length > 0) {
        switchTables = new Map();
        for (let i = 0; i < rawSwitches.length; i++) {
          const sw = rawSwitches[i];
          const defPc = sw.opPc + sw.defOff;
          const defIdx = (defPc >= 0 && defPc <= codeLen && pcToIdx[defPc] >= 0) ? pcToIdx[defPc] : instCount;
          const targets = new Int32Array(sw.offsets.length);
          for (let k = 0; k < sw.offsets.length; k++) {
            const tp = sw.opPc + sw.offsets[k];
            targets[k] = (tp >= 0 && tp <= codeLen && pcToIdx[tp] >= 0) ? pcToIdx[tp] : instCount;
          }
          switchTables.set(sw.idx, { defIdx, targets });
        }
      }

      let exceptions = null;
      if (body.exceptions && body.exceptions.length > 0) {
        exceptions = body.exceptions.map((ex) => {
          const excMn = ex.excTypeIdx > 0 ? cpool.multinames[ex.excTypeIdx] : null;
          return {
            fromPc: ex.from,
            toPc: ex.to,
            excType: excMn ? (excMn.qname || excMn.name || '*') : '*',
            targetIdx: (ex.target >= 0 && ex.target <= codeLen && pcToIdx[ex.target] >= 0) ? pcToIdx[ex.target] : instCount,
          };
        });
      }

      let activationSlotNames = null;
      if (body.traits && body.traits.length > 0) {
        activationSlotNames = [];
        let nextSid = 1;
        for (let ti = 0; ti < body.traits.length; ti++) {
          const tr = body.traits[ti];
          const sid = tr.slotId > 0 ? tr.slotId : nextSid++;
          activationSlotNames[sid] = tr.name;
          if (sid >= nextSid) nextSid = sid + 1;
        }
      }

      const localCount = Math.max(body.localCount || 0, method.paramCount + 2);
      if (instCount === 0 || instCount > 512 || localCount > 48) jitEligible = false;

      const ir = {
        ops,
        arg1,
        arg2,
        pcs,
        instCount,
        mnCache,
        switchTables,
        exceptions,
        activationSlotNames,
        localCount,
        usesScopes,
        jitEligible,
      };
      method._ir = ir;
      method._callCount = 0;
      method._jitState = 0;
      method._jitFn = null;
      this._irCompiledCount++;
      return ir;
    }

    _tryCompileMethodToJs(abc, method, ir) {
      if (this._jitDisabled || !ir.jitEligible) {
        method._jitState = -1;
        return null;
      }
      const { ops, arg1, arg2, instCount, mnCache, localCount, usesScopes } = ir;
      const isBranchOp = (op) => op >= 0x0c && op <= 0x1a;

      // Identify basic-block leaders
      const isLeader = new Uint8Array(instCount + 1);
      isLeader[0] = 1;
      let hasBranch = false;
      for (let i = 0; i < instCount; i++) {
        const op = ops[i];
        if (isBranchOp(op)) {
          hasBranch = true;
          const t = arg1[i];
          if (t >= 0 && t < instCount) isLeader[t] = 1;
          if (i + 1 < instCount) isLeader[i + 1] = 1;
        } else if (op === 0x47 || op === 0x48 || op === 0x03) {
          if (i + 1 < instCount) isLeader[i + 1] = 1;
        }
      }

      const blockStart = [];
      const instToBlock = new Int32Array(instCount + 1);
      instToBlock.fill(-1);
      for (let i = 0; i < instCount; i++) {
        if (isLeader[i]) {
          instToBlock[i] = blockStart.length;
          blockStart.push(i);
        }
      }
      instToBlock[instCount] = blockStart.length; // exit sentinel

      const L = (r) => `l${r}`;
      const lines = [];
      lines.push('"use strict";');
      // Declare locals in real JS variables so V8 TurboFan keeps loop counters in CPU registers!
      const localDecls = [];
      for (let r = 0; r < localCount; r++) localDecls.push(`l${r}`);
      lines.push(`let ${localDecls.join(',')};`);
      lines.push('l0 = thisObj !== undefined ? thisObj : rt._globalScope;');
      const optStart = method.paramCount - (method.optionals ? method.optionals.length : 0);
      if (method.paramCount > 0) {
        lines.push('const _al = args ? args.length : 0;');
        for (let i = 0; i < method.paramCount; i++) {
          if (i >= optStart && method.optionals) {
            lines.push(`l${i + 1} = _al > ${i} ? args[${i}] : opts[${i - optStart}];`);
          } else {
            lines.push(`l${i + 1} = _al > ${i} ? args[${i}] : undefined;`);
          }
        }
      }
      if (method.flags & 0x04) {
        lines.push(`l${method.paramCount + 1} = args ? args.slice(${method.paramCount}) : [];`);
      } else if (method.flags & 0x01) {
        lines.push(`l${method.paramCount + 1} = args ? args.slice() : [];`);
      }

      lines.push('const st = frame.stack; let sp = 0, callOps = 0, _a, _b, _c, _mn, _args;');
      if (usesScopes) {
        lines.push('const sc = frame.scopes; sc.length = 0;');
        lines.push('if (outerScopes) { for (let _i = 0; _i < outerScopes.length; _i++) sc.push(outerScopes[_i]); } else { sc.push(rt._globalScope); }');
        lines.push('const _scBase = sc.length;');
      }

      const emitMnExpr = (i) => {
        if (mnCache[i]) return `mnCache[${i}]`;
        return `(st.length = sp, _mn = rt._resolveMultiname(cpool, ${arg1[i]}, st), sp = st.length, _mn)`;
      };
      const emitPopArgs = (argc) => {
        if (argc === 0) return '_args = _EMPTY;';
        if (argc === 1) return '_args = [st[--sp]];';
        if (argc === 2) return '_b = st[--sp]; _a = st[--sp]; _args = [_a, _b];';
        return `_args = new Array(${argc}); for (let _k = ${argc - 1}; _k >= 0; _k--) _args[_k] = st[--sp];`;
      };

      const emitInst = (i, blkEnd) => {
        const op = ops[i];
        const a1 = arg1[i];
        const a2 = arg2[i];
        switch (op) {
          case 0x01: case 0x02: case 0x09: case 0x82: case 0xef: case 0xf0: case 0xf1: return;
          case 0x03: lines.push('throw new ThrownVal(st[--sp]);'); return;
          case 0x04: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._getSuperProp(ownerCls, _a, _mn.name, _mn.qname);`); return;
          case 0x05: lines.push(`_b = st[--sp]; _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._setSuperProp(ownerCls, _a, _mn.name, _b);`); return;
          case 0x06: lines.push(`rt._defaultXmlNs = cpool.strings[${a1}] || "";`); return;
          case 0x07: lines.push('rt._defaultXmlNs = String(st[--sp] || "");'); return;
          case 0x08: lines.push(`${L(a1)} = undefined;`); return;

          case 0x20: lines.push('st[sp++] = null;'); return;
          case 0x21: lines.push('st[sp++] = undefined;'); return;
          case 0x24: case 0x25: lines.push(`st[sp++] = ${a1};`); return;
          case 0x26: lines.push('st[sp++] = true;'); return;
          case 0x27: lines.push('st[sp++] = false;'); return;
          case 0x28: lines.push('st[sp++] = NaN;'); return;
          case 0x29: lines.push('sp--;'); return;
          case 0x2a: lines.push('st[sp] = st[sp - 1]; sp++;'); return;
          case 0x2b: lines.push('_a = st[sp - 1]; st[sp - 1] = st[sp - 2]; st[sp - 2] = _a;'); return;
          case 0x2c: lines.push(`st[sp++] = cpool.strings[${a1}] || "";`); return;
          case 0x2d: lines.push(`st[sp++] = cpool.ints[${a1}] | 0;`); return;
          case 0x2e: lines.push(`st[sp++] = cpool.uints[${a1}] >>> 0;`); return;
          case 0x2f: lines.push(`st[sp++] = cpool.doubles[${a1}];`); return;
          case 0x31: lines.push(`st[sp++] = cpool.namespaces[${a1}] || { kind: 0, name: "" };`); return;

          case 0x30: lines.push('sc.push(st[--sp]);'); return;
          case 0x1d: lines.push('sc.pop();'); return;

          // Alchemy / FlasCC Domain Memory + Sign Extensions
          case 0x35: lines.push('st[sp - 1] = rt._dmLoad(1, st[sp - 1]);'); return;
          case 0x36: lines.push('st[sp - 1] = rt._dmLoad(2, st[sp - 1]);'); return;
          case 0x37: lines.push('st[sp - 1] = rt._dmLoad(4, st[sp - 1]);'); return;
          case 0x38: lines.push('st[sp - 1] = rt._dmLoad(5, st[sp - 1]);'); return;
          case 0x39: lines.push('st[sp - 1] = rt._dmLoad(8, st[sp - 1]);'); return;
          case 0x3a: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(1, _a, _b);'); return;
          case 0x3b: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(2, _a, _b);'); return;
          case 0x3c: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(4, _a, _b);'); return;
          case 0x3d: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(5, _a, _b);'); return;
          case 0x3e: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(8, _a, _b);'); return;
          case 0x50: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 31) >> 31;'); return;
          case 0x51: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 24) >> 24;'); return;
          case 0x52: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 16) >> 16;'); return;

          case 0x40: lines.push(`{ const _cap = sc.slice(); st[sp++] = (..._fa) => rt._execMethod(abc, ${a1}, rt._globalScope, _fa, _cap, ownerCls); }`); return;
          case 0x41: lines.push(`${emitPopArgs(a1)} _b = st[--sp]; _a = st[--sp]; st[sp++] = rt._opCallValue(_a, _b, _args);`); return;
          case 0x42: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; st[sp++] = rt._instantiateClass(_a, _args);`); return;
          case 0x43: lines.push(`${emitPopArgs(a2)} _a = st[--sp]; st[sp++] = rt._opCallMethod(_a, ${a1}, _args, ownerCls);`); return;
          case 0x44: lines.push(`${emitPopArgs(a2)} _a = st[--sp]; st[sp++] = rt._execMethod(abc, ${a1}, _a, _args, sc, ownerCls);`); return;
          case 0x45: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opCallSuper(ownerCls, _a, _mn, _args);`); return;
          case 0x4e: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._opCallSuper(ownerCls, _a, _mn, _args);`); return;
          case 0x46: case 0x4c: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opCallProp(${op}, _mn, _a, _args, ownerCls);`); return;
          case 0x4f: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._opCallProp(0x4f, _mn, _a, _args, ownerCls);`); return;
          case 0x47: lines.push('return undefined;'); return;
          case 0x48: lines.push('return st[--sp];'); return;
          case 0x49: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; rt._opConstructSuper(ownerCls, _a, _args);`); return;
          case 0x4a: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opConstructProp(_mn, _a, _args, ownerCls);`); return;
          case 0x53: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; st[sp++] = rt._opApplyType(_a, _args);`); return;
          case 0x55: lines.push(`{ const _o = {}; const _n = ${a1}; const _base = sp - _n * 2; for (let _k = 0; _k < _n * 2; _k += 2) _o[String(st[_base + _k])] = st[_base + _k + 1]; sp = _base; st[sp++] = _o; }`); return;
          case 0x56: lines.push(`${emitPopArgs(a1)} st[sp++] = _args === _EMPTY ? [] : _args;`); return;
          case 0x58: lines.push(`sp--; st[sp++] = rt._ensureAbcClass(abc, ${a1}, sc);`); return;
          case 0x59: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = (_a && typeof _a.descendants === "function") ? _a.descendants(_mn.name) : rt._instantiateClass(rt._classes.get("XMLList"), _EMPTY);`); return;

          case 0x5d: case 0x5e: case 0x5f: lines.push(`_mn = ${emitMnExpr(i)}; st[sp++] = rt._findInScopes(sc, _mn, ${op === 0x5d}, ownerCls);`); return;
          case 0x60: lines.push(`_mn = ${emitMnExpr(i)}; _a = rt._findInScopes(sc, _mn, true, ownerCls); st[sp++] = rt._getProp(_a, _mn.name, _mn.qname, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey);`); return;
          case 0x61: case 0x68: {
            const rawMn = abc.cpool.multinames[a1];
            if (rawMn && rawMn.kind === 0x1b && !rawMn.isRuntimeNs) {
              // Fast inline path for arr[i] = val and dict[obj] = val (MultinameL 0x1b)
              lines.push('_c = st[--sp]; _b = st[--sp]; _a = st[--sp]; if (Array.isArray(_a) && typeof _b === "number") _a[_b] = _c; else if (_a instanceof Map) _a.set(_b, _c); else rt._setProp(_a, String(_b), _c, ownerCls, false, false, _b);');
            } else {
              lines.push(`_b = st[--sp]; _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._setProp(_a, _mn.name, _b, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey);`);
            }
            return;
          }
          case 0x62: lines.push(`st[sp++] = ${L(a1)};`); return;
          case 0x63: lines.push(`${L(a1)} = st[--sp];`); return;
          case 0x64: lines.push('st[sp++] = sc[0] || rt._globalScope;'); return;
          case 0x65: lines.push(`st[sp++] = sc[_scBase + ${a1}] !== undefined ? sc[_scBase + ${a1}] : (sc[${a1}] || rt._globalScope);`); return;
          case 0x67: lines.push(`st[sp++] = sc[${a1}] || rt._globalScope;`); return;
          case 0x66: {
            const rawMn = abc.cpool.multinames[a1];
            if (rawMn && rawMn.kind === 0x1b && !rawMn.isRuntimeNs) {
              // Fast inline path for arr[i] and dict[obj] (MultinameL 0x1b)
              lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = (Array.isArray(_a) && typeof _b === "number") ? _a[_b] : (_a instanceof Map ? _a.get(_b) : rt._getProp(_a, String(_b), String(_b), ownerCls, false, false, _b));');
            } else {
              lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._getProp(_a, _mn.name, _mn.qname, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey);`);
            }
            return;
          }
          case 0x6a: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = (_a && typeof _a === "object") ? (_a instanceof Map ? _a.delete(_mn.rawKey !== undefined ? _mn.rawKey : _mn.name) : delete _a[_mn.name]) : false;`); return;
          case 0x6b: lines.push('_b = st[--sp]; _a = st[--sp]; st[sp++] = (_a && typeof _a === "object") ? (_a instanceof Map ? _a.delete(_b) : delete _a[String(_b)]) : false;'); return;
          case 0x6c: lines.push(`st[sp - 1] = rt._opGetSlot(st[sp - 1], ${a1});`); return;
          case 0x6d: lines.push(`_b = st[--sp]; _a = st[--sp]; rt._opSetSlot(_a, ${a1}, _b);`); return;
          case 0x6e: lines.push(`st[sp++] = rt._opGetSlot(sc[0] || rt._globalScope, ${a1});`); return;
          case 0x6f: lines.push(`rt._opSetSlot(sc[0] || rt._globalScope, ${a1}, st[--sp]);`); return;

          case 0x70: lines.push('_a = st[sp - 1]; st[sp - 1] = _a === null ? "null" : _a === undefined ? "undefined" : String(_a);'); return;
          case 0x71: lines.push('_a = st[sp - 1]; st[sp - 1] = (_a && typeof _a.toXMLString === "function") ? _a.toXMLString() : escElem(_a);'); return;
          case 0x72: lines.push('st[sp - 1] = escAttr(st[sp - 1]);'); return;
          case 0x73: case 0x83: lines.push('st[sp - 1] = Number(st[sp - 1]) | 0;'); return;
          case 0x74: case 0x88: lines.push('st[sp - 1] = Number(st[sp - 1]) >>> 0;'); return;
          case 0x75: case 0x84: lines.push('st[sp - 1] = Number(st[sp - 1]);'); return;
          case 0x76: case 0x81: lines.push('st[sp - 1] = Boolean(st[sp - 1]);'); return;
          case 0x77: lines.push('_a = st[sp - 1]; if (_a === null || _a === undefined) throw new ThrownVal(new TypeError("Cannot convert null or undefined to Object"));'); return;
          case 0x78: lines.push('_a = st[sp - 1]; if (!(_a && typeof _a.toXMLString === "function")) throw new ThrownVal(new TypeError("Filter operator not supported on type"));'); return;
          case 0x80: lines.push(`_mn = mnCache[${i}]; if (_mn) st[sp - 1] = rt._coerceType(st[sp - 1], _mn.name);`); return;
          case 0x85: lines.push('_a = st[sp - 1]; st[sp - 1] = (_a === null || _a === undefined) ? null : String(_a);'); return;
          case 0x86: lines.push(`_mn = mnCache[${i}]; _a = st[sp - 1]; st[sp - 1] = (_mn && rt._isInstanceOf(_a, null, _mn.qname || _mn.name)) ? _a : null;`); return;
          case 0x87: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = rt._isInstanceOf(_a, _b) ? _a : null;'); return;
          case 0x89: lines.push('if (st[sp - 1] === undefined) st[sp - 1] = null;'); return;

          case 0x90: lines.push('st[sp - 1] = -Number(st[sp - 1]);'); return;
          case 0x91: lines.push('st[sp - 1] = Number(st[sp - 1]) + 1;'); return;
          case 0x92: lines.push(`${L(a1)} = Number(${L(a1)}) + 1;`); return;
          case 0x93: lines.push('st[sp - 1] = Number(st[sp - 1]) - 1;'); return;
          case 0x94: lines.push(`${L(a1)} = Number(${L(a1)}) - 1;`); return;
          case 0x95: lines.push('_a = st[sp - 1]; st[sp - 1] = _a === null ? "object" : typeof _a;'); return;
          case 0x96: lines.push('st[sp - 1] = !Boolean(st[sp - 1]);'); return;
          case 0x97: lines.push('st[sp - 1] = ~(Number(st[sp - 1]) | 0);'); return;

          case 0xa0: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = (typeof _a === "string" || typeof _b === "string") ? String(_a) + String(_b) : Number(_a) + Number(_b);'); return;
          case 0xa1: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) - Number(_b);'); return;
          case 0xa2: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) * Number(_b);'); return;
          case 0xa3: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) / Number(_b);'); return;
          case 0xa4: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) % Number(_b);'); return;
          case 0xa5: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) << (Number(_b) & 31);'); return;
          case 0xa6: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) >> (Number(_b) & 31);'); return;
          case 0xa7: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) >>> 0) >>> (Number(_b) & 31);'); return;
          case 0xa8: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) & (Number(_b) | 0);'); return;
          case 0xa9: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) | (Number(_b) | 0);'); return;
          case 0xaa: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) ^ (Number(_b) | 0);'); return;
          case 0xab: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] == _b;'); return;
          case 0xac: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] === _b;'); return;
          case 0xad: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] < _b;'); return;
          case 0xae: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] <= _b;'); return;
          case 0xaf: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] > _b;'); return;
          case 0xb0: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] >= _b;'); return;
          case 0xb1: case 0xb3: lines.push('_b = st[--sp]; st[sp - 1] = rt._isInstanceOf(st[sp - 1], _b);'); return;
          case 0xb2: lines.push(`_mn = mnCache[${i}]; st[sp - 1] = _mn ? rt._isInstanceOf(st[sp - 1], null, _mn.qname || _mn.name) : false;`); return;
          case 0xb4: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = Boolean(_b && typeof _b === "object" && (_b instanceof Map ? _b.has(_a) : (_a in _b)));'); return;

          case 0xc0: lines.push('st[sp - 1] = ((st[sp - 1] | 0) + 1) | 0;'); return;
          case 0xc1: lines.push('st[sp - 1] = ((st[sp - 1] | 0) - 1) | 0;'); return;
          case 0xc2: lines.push(`${L(a1)} = ((${L(a1)} | 0) + 1) | 0;`); return;
          case 0xc3: lines.push(`${L(a1)} = ((${L(a1)} | 0) - 1) | 0;`); return;
          case 0xc4: lines.push('st[sp - 1] = (-(st[sp - 1] | 0)) | 0;'); return;
          case 0xc5: lines.push('_b = st[--sp]; st[sp - 1] = ((st[sp - 1] | 0) + (_b | 0)) | 0;'); return;
          case 0xc6: lines.push('_b = st[--sp]; st[sp - 1] = ((st[sp - 1] | 0) - (_b | 0)) | 0;'); return;
          case 0xc7: lines.push('_b = st[--sp]; st[sp - 1] = Math.imul(st[sp - 1] | 0, _b | 0);'); return;

          case 0xd0: lines.push('st[sp++] = l0;'); return;
          case 0xd1: lines.push('st[sp++] = l1;'); return;
          case 0xd2: lines.push('st[sp++] = l2;'); return;
          case 0xd3: lines.push('st[sp++] = l3;'); return;
          case 0xd4: lines.push('l0 = st[--sp];'); return;
          case 0xd5: lines.push('l1 = st[--sp];'); return;
          case 0xd6: lines.push('l2 = st[--sp];'); return;
          case 0xd7: lines.push('l3 = st[--sp];'); return;

          // Branches (only reached in multi-block mode)
          case 0x10: lines.push(`bb = ${instToBlock[a1]}; continue;`); return;
          case 0x11: lines.push(`if (Boolean(st[--sp])) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x12: lines.push(`if (!Boolean(st[--sp])) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0c: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a < _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0d: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a <= _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0e: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a > _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0f: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a >= _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x13: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a == _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x14: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a != _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x15: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a < _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x16: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a <= _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x17: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a > _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x18: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a >= _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x19: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a === _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x1a: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a !== _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          default: void blkEnd; return;
        }
      };

      if (!hasBranch) {
        // Straight-line fast path: zero loop/switch overhead!
        lines.push(`callOps += ${instCount}; rt._budgetRemaining -= ${instCount}; if (callOps > MAX_OPS || rt._budgetRemaining <= 0) { rt._budgetHits++; throw new BudgetErr(MAX_TICK); }`);
        for (let i = 0; i < instCount; i++) emitInst(i, instCount);
        lines.push('return undefined;');
      } else {
        lines.push('let bb = 0;');
        lines.push('while (true) { switch (bb) {');
        for (let b = 0; b < blockStart.length; b++) {
          const start = blockStart[b];
          const end = b + 1 < blockStart.length ? blockStart[b + 1] : instCount;
          const bLen = end - start;
          lines.push(`case ${b}:`);
          lines.push(`callOps += ${bLen}; rt._budgetRemaining -= ${bLen}; if (callOps > MAX_OPS || rt._budgetRemaining <= 0) { rt._budgetHits++; throw new BudgetErr(MAX_TICK); }`);
          for (let i = start; i < end; i++) emitInst(i, end);
          const lastOp = ops[end - 1];
          if (lastOp !== 0x10 && lastOp !== 0x47 && lastOp !== 0x48 && lastOp !== 0x03) {
            lines.push(`bb = ${b + 1}; continue;`);
          }
        }
        lines.push(`default: return undefined; } }`);
      }

      try {
        const fn = new Function(
          'rt', 'abc', 'cpool', 'mnCache', 'opts', 'ownerCls', 'thisObj', 'args', 'outerScopes', 'frame', 'BudgetErr', 'ThrownVal', 'escElem', 'escAttr', 'MAX_OPS', 'MAX_TICK', '_EMPTY',
          lines.join('\n')
        );
        method._jitFn = fn;
        method._jitState = 1;
        this._jitCompiledCount++;
        return fn;
      } catch (_) {
        // Strict CSP environment without unsafe-eval: fall back cleanly to Flat IR interpreter
        this._jitDisabled = true;
        method._jitState = -1;
        return null;
      }
    }

    _execMethod(abc, methodIdx, thisObj, args, outerScopes, ownerClass) {
      const method = abc.methods[methodIdx];
      if (!method || !method.body) return undefined;
      if (this._callDepth >= MAX_CALL_DEPTH) {
        this._warnings.push('AVM2 max call stack depth reached');
        return undefined;
      }

      const ir = method._ir || this._compileMethodIR(abc, method);
      method._callCount = (method._callCount || 0) + 1;
      if (method._jitState === 0 && method._callCount >= 4 && ir.jitEligible && !this._jitDisabled) {
        this._tryCompileMethodToJs(abc, method, ir);
      }

      const frame = this._getFrame(this._callDepth);
      this._callDepth++;

      // Fast Path: Lazy Basic-Block Native JS JIT
      if (method._jitState === 1 && method._jitFn) {
        this._jitCalls++;
        try {
          return method._jitFn(
            this, abc, abc.cpool, ir.mnCache, method.optionals, ownerClass || null,
            thisObj, args, outerScopes, frame, AVM2BudgetExceededError, AVM2ThrownValue,
            _escapeXmlElem, _escapeXmlAttr, MAX_OPS_PER_CALL, MAX_OPS_PER_TICK, _EMPTY_ARGS
          );
        } catch (err) {
          if (err instanceof AVM2BudgetExceededError) throw err;
          // Unwind uncaught exceptions to any enclosing AVM2 try/catch frame!
          if (this._callDepth > 1) throw err;
          const rawErr = err instanceof AVM2ThrownValue ? err.value : err;
          const errMsg = `AVM2 runtime exception: ${rawErr && rawErr.message ? rawErr.message : String(rawErr)}`;
          this._warnings.push(errMsg);
          if (this._rtErrors.size < 16) this._rtErrors.add(errMsg.slice(0, 120));
          return undefined;
        } finally {
          frame.stack.length = 0;
          frame.scopes.length = 0;
          this._callDepth--;
        }
      }

      // General Path: Pre-Decoded Flat ABC IR Interpreter (Zero per-call closure/array GC!)
      this._irCalls++;
      const cpool = abc.cpool;
      const { ops, arg1, arg2, pcs, instCount, mnCache, switchTables, exceptions } = ir;
      const locals = frame.locals;
      const stack = frame.stack;
      const scopes = frame.scopes;
      stack.length = 0;
      scopes.length = 0;

      if (outerScopes && outerScopes.length) {
        for (let i = 0; i < outerScopes.length; i++) scopes.push(outerScopes[i]);
      } else {
        scopes.push(this._globalScope);
      }
      const baseScopeLen = scopes.length;

      const lc = ir.localCount;
      locals[0] = thisObj !== undefined ? thisObj : this._globalScope;
      const argArr = args || _EMPTY_ARGS;
      const optStart = method.paramCount - (method.optionals ? method.optionals.length : 0);
      for (let i = 0; i < method.paramCount; i++) {
        if (i < argArr.length) locals[i + 1] = argArr[i];
        else if (i >= optStart && method.optionals) locals[i + 1] = method.optionals[i - optStart];
        else locals[i + 1] = undefined;
      }
      for (let i = method.paramCount + 1; i < lc; i++) locals[i] = undefined;
      if (method.flags & 0x04) {
        locals[method.paramCount + 1] = argArr.slice(method.paramCount);
      } else if (method.flags & 0x01) {
        locals[method.paramCount + 1] = argArr.slice();
      }

      let ip = 0;
      let callOps = 0;
      const ownerCls = ownerClass || null;

      try {
        while (ip < instCount) {
          if (++callOps > MAX_OPS_PER_CALL || --this._budgetRemaining <= 0) {
            this._budgetHits++;
            throw new AVM2BudgetExceededError(MAX_OPS_PER_TICK);
          }

          const curIp = ip++;
          const op = ops[curIp];

          try {
            switch (op) {
              case 0x01: case 0x02: case 0x09: case 0x82: case 0xef: case 0xf0: case 0xf1:
                break;

              case 0x03: throw new AVM2ThrownValue(stack.pop());

              case 0x04: { // getsuper
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._getSuperProp(ownerCls, obj, mn.name, mn.qname));
                break;
              }
              case 0x05: { // setsuper
                const val = stack.pop();
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                this._setSuperProp(ownerCls, obj, mn.name, val);
                break;
              }
              case 0x06: this._defaultXmlNs = cpool.strings[arg1[curIp]] || ''; break;
              case 0x07: this._defaultXmlNs = String(stack.pop() || ''); break;
              case 0x08: locals[arg1[curIp]] = undefined; break;

              // Branching (pre-resolved flat instruction index targets!)
              case 0x0c: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 < v2)) ip = arg1[curIp]; break; }
              case 0x0d: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 <= v2)) ip = arg1[curIp]; break; }
              case 0x0e: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 > v2)) ip = arg1[curIp]; break; }
              case 0x0f: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 >= v2)) ip = arg1[curIp]; break; }
              case 0x10: ip = arg1[curIp]; break;
              case 0x11: { if (Boolean(stack.pop())) ip = arg1[curIp]; break; }
              case 0x12: { if (!Boolean(stack.pop())) ip = arg1[curIp]; break; }
              case 0x13: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 == v2) ip = arg1[curIp]; break; }
              case 0x14: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 != v2) ip = arg1[curIp]; break; }
              case 0x15: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 < v2) ip = arg1[curIp]; break; }
              case 0x16: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 <= v2) ip = arg1[curIp]; break; }
              case 0x17: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 > v2) ip = arg1[curIp]; break; }
              case 0x18: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 >= v2) ip = arg1[curIp]; break; }
              case 0x19: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 === v2) ip = arg1[curIp]; break; }
              case 0x1a: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 !== v2) ip = arg1[curIp]; break; }
              case 0x1b: { // lookupswitch
                const sw = switchTables && switchTables.get(curIp);
                const idx = stack.pop() | 0;
                if (sw) ip = (idx >= 0 && idx < sw.targets.length) ? sw.targets[idx] : sw.defIdx;
                break;
              }

              case 0x1c: case 0x30: scopes.push(stack.pop()); break;
              case 0x1d: scopes.pop(); break;

              case 0x1e: { // nextname
                const idx = (stack.pop() | 0) - 1;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(idx >= 0 && idx < keys.length ? keys[idx] : '');
                break;
              }
              case 0x1f: { // hasnext
                const curIdx = stack.pop() | 0;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(curIdx >= 0 && curIdx < keys.length ? curIdx + 1 : 0);
                break;
              }
              case 0x23: { // nextvalue
                const idx = (stack.pop() | 0) - 1;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(idx >= 0 && idx < keys.length ? this._getEnumVal(obj, keys[idx]) : undefined);
                break;
              }
              case 0x32: { // hasnext2
                const objReg = arg1[curIp];
                const idxReg = arg2[curIp];
                const obj = locals[objReg];
                const curIdx = (locals[idxReg] | 0);
                const keys = this._getEnumKeys(obj);
                if (curIdx < keys.length) {
                  locals[idxReg] = curIdx + 1;
                  stack.push(true);
                } else {
                  locals[objReg] = null;
                  locals[idxReg] = 0;
                  stack.push(false);
                }
                break;
              }

              // Constants & stack manipulation
              case 0x20: stack.push(null); break;
              case 0x21: stack.push(undefined); break;
              case 0x24: stack.push(arg1[curIp]); break;
              case 0x25: stack.push(arg1[curIp] | 0); break;
              case 0x26: stack.push(true); break;
              case 0x27: stack.push(false); break;
              case 0x28: stack.push(NaN); break;
              case 0x29: stack.pop(); break;
              case 0x2a: stack.push(stack[stack.length - 1]); break;
              case 0x2b: { const a = stack.pop(), b = stack.pop(); stack.push(a, b); break; }
              case 0x2c: stack.push(cpool.strings[arg1[curIp]] || ''); break;
              case 0x2d: stack.push(cpool.ints[arg1[curIp]] | 0); break;
              case 0x2e: stack.push(cpool.uints[arg1[curIp]] >>> 0); break;
              case 0x2f: stack.push(cpool.doubles[arg1[curIp]]); break;
              case 0x31: stack.push(cpool.namespaces[arg1[curIp]] || { kind: 0, name: '' }); break;

              // Alchemy / FlasCC Domain Memory & Sign Extension
              case 0x35: stack.push(this._dmLoad(1, stack.pop())); break;
              case 0x36: stack.push(this._dmLoad(2, stack.pop())); break;
              case 0x37: stack.push(this._dmLoad(4, stack.pop())); break;
              case 0x38: stack.push(this._dmLoad(5, stack.pop())); break;
              case 0x39: stack.push(this._dmLoad(8, stack.pop())); break;
              case 0x3a: { const addr = stack.pop(), val = stack.pop(); this._dmStore(1, val, addr); break; }
              case 0x3b: { const addr = stack.pop(), val = stack.pop(); this._dmStore(2, val, addr); break; }
              case 0x3c: { const addr = stack.pop(), val = stack.pop(); this._dmStore(4, val, addr); break; }
              case 0x3d: { const addr = stack.pop(), val = stack.pop(); this._dmStore(5, val, addr); break; }
              case 0x3e: { const addr = stack.pop(), val = stack.pop(); this._dmStore(8, val, addr); break; }
              case 0x50: stack.push(((stack.pop() | 0) << 31) >> 31); break;
              case 0x51: stack.push(((stack.pop() | 0) << 24) >> 24); break;
              case 0x52: stack.push(((stack.pop() | 0) << 16) >> 16); break;

              // Functions & calls
              case 0x40: { // newfunction
                const mIdx = arg1[curIp];
                const capturedScopes = scopes.slice();
                const fn = (...fnArgs) => this._execMethod(abc, mIdx, this._globalScope, fnArgs, capturedScopes, ownerCls);
                stack.push(fn);
                break;
              }
              case 0x41: { // call
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                const fn = stack.pop();
                stack.push(this._opCallValue(fn, receiver, callArgs));
                break;
              }
              case 0x42: { // construct
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const ctor = stack.pop();
                stack.push(this._instantiateClass(ctor, callArgs));
                break;
              }
              case 0x43: { // callmethod
                const dispId = arg1[curIp];
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                stack.push(this._opCallMethod(receiver, dispId, callArgs, ownerCls));
                break;
              }
              case 0x44: { // callstatic
                const mIdx = arg1[curIp];
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                stack.push(this._execMethod(abc, mIdx, receiver, callArgs, scopes, ownerCls));
                break;
              }
              case 0x45: case 0x4e: { // callsuper / callsupervoid
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const receiver = stack.pop();
                const ret = this._opCallSuper(ownerCls, receiver, mn, callArgs);
                if (op === 0x45) stack.push(ret);
                break;
              }
              case 0x46: case 0x4c: case 0x4f: { // callproperty / callproplex / callpropvoid
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const receiver = stack.pop();
                const ret = this._opCallProp(op, mn, receiver, callArgs, ownerCls);
                if (op !== 0x4f) stack.push(ret);
                break;
              }
              case 0x47: return undefined;
              case 0x48: return stack.pop();
              case 0x49: { // constructsuper
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const obj = stack.pop();
                this._opConstructSuper(ownerCls, obj, callArgs);
                break;
              }
              case 0x4a: { // constructprop
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._opConstructProp(mn, obj, callArgs, ownerCls));
                break;
              }
              case 0x53: { // applytype
                const argCount = arg1[curIp];
                const typeArgs = argCount > 0 ? stack.splice(stack.length - argCount, argCount) : _EMPTY_ARGS;
                const baseType = stack.pop();
                stack.push(this._opApplyType(baseType, typeArgs));
                break;
              }
              case 0x55: { // newobject
                const argc = arg1[curIp];
                const o = {};
                const pairs = stack.splice(stack.length - argc * 2, argc * 2);
                for (let k = 0; k < pairs.length; k += 2) o[String(pairs[k])] = pairs[k + 1];
                stack.push(o);
                break;
              }
              case 0x56: { // newarray
                const argc = arg1[curIp];
                stack.push(argc > 0 ? stack.splice(stack.length - argc, argc) : []);
                break;
              }
              case 0x57: { // newactivation
                const act = {};
                if (ir.activationSlotNames) {
                  Object.defineProperty(act, '_slotNames', { value: ir.activationSlotNames, enumerable: false, configurable: true });
                  for (let si = 1; si < ir.activationSlotNames.length; si++) {
                    const sn = ir.activationSlotNames[si];
                    if (sn) act[sn] = undefined;
                  }
                }
                stack.push(act);
                break;
              }
              case 0x58: { // newclass
                stack.pop();
                stack.push(this._ensureAbcClass(abc, arg1[curIp], scopes));
                break;
              }
              case 0x59: { // getdescendants
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push((obj instanceof AS3XML || obj instanceof AS3XMLList) ? obj.descendants(mn.name) : new AS3XMLList([]));
                break;
              }
              case 0x5a: { // newcatch
                const catchScope = {};
                const exIdx = arg1[curIp];
                const rawEx = method.body && method.body.exceptions && method.body.exceptions[exIdx];
                if (rawEx && rawEx.varNameIdx > 0) {
                  const vmn = cpool.multinames[rawEx.varNameIdx];
                  if (vmn && vmn.name) catchScope[vmn.name] = undefined;
                }
                stack.push(catchScope);
                break;
              }

              // Scope & property lookup
              case 0x5d: case 0x5e: case 0x5f: {
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                stack.push(this._findInScopes(scopes, mn, op === 0x5d, ownerCls));
                break;
              }
              case 0x60: { // getlex
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const owner = this._findInScopes(scopes, mn, true, ownerCls);
                stack.push(this._getProp(owner, mn.name, mn.qname, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey));
                break;
              }
              case 0x61: case 0x68: { // setproperty / initproperty
                const val = stack.pop();
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                this._setProp(obj, mn.name, val, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey);
                break;
              }
              case 0x62: stack.push(locals[arg1[curIp]]); break;
              case 0x63: locals[arg1[curIp]] = stack.pop(); break;
              case 0x64: stack.push(scopes[0] || this._globalScope); break;
              case 0x65: {
                const si = baseScopeLen + arg1[curIp];
                stack.push(si < scopes.length ? scopes[si] : (scopes[arg1[curIp]] || this._globalScope));
                break;
              }
              case 0x67: stack.push(scopes[arg1[curIp]] || this._globalScope); break;
              case 0x66: { // getproperty
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._getProp(obj, mn.name, mn.qname, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey));
                break;
              }
              case 0x6a: { // deleteproperty
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                if (obj && typeof obj === 'object') {
                  if (obj instanceof AS3XML && mn.isAttr) {
                    delete obj._attrs[mn.name];
                    stack.push(true);
                  } else {
                    stack.push(obj instanceof Map ? obj.delete(mn.rawKey !== undefined ? mn.rawKey : mn.name) : delete obj[mn.name]);
                  }
                } else {
                  stack.push(false);
                }
                break;
              }
              case 0x6b: { // deletepropertylate
                const key = stack.pop();
                const obj = stack.pop();
                if (obj && typeof obj === 'object') {
                  stack.push(obj instanceof Map ? obj.delete(key) : delete obj[String(key)]);
                } else {
                  stack.push(false);
                }
                break;
              }
              case 0x6c: stack.push(this._opGetSlot(stack.pop(), arg1[curIp])); break;
              case 0x6d: { const val = stack.pop(), obj = stack.pop(); this._opSetSlot(obj, arg1[curIp], val); break; }
              case 0x6e: stack.push(this._opGetSlot(scopes[0] || this._globalScope, arg1[curIp])); break;
              case 0x6f: this._opSetSlot(scopes[0] || this._globalScope, arg1[curIp], stack.pop()); break;

              // Coercions, XML escaping & type tests
              case 0x70: { const v = stack.pop(); stack.push(v === null ? 'null' : v === undefined ? 'undefined' : String(v)); break; }
              case 0x71: { const v = stack.pop(); stack.push((v instanceof AS3XML || v instanceof AS3XMLList) ? v.toXMLString() : _escapeXmlElem(v)); break; }
              case 0x72: stack.push(_escapeXmlAttr(stack.pop())); break;
              case 0x73: case 0x83: stack.push(Number(stack.pop()) | 0); break;
              case 0x74: case 0x88: stack.push(Number(stack.pop()) >>> 0); break;
              case 0x75: case 0x84: stack.push(Number(stack.pop())); break;
              case 0x76: case 0x81: stack.push(Boolean(stack.pop())); break;
              case 0x77: {
                const v = stack.pop();
                if (v === null || v === undefined) throw new AVM2ThrownValue(new TypeError('Cannot convert null or undefined to Object'));
                stack.push(v);
                break;
              }
              case 0x78: {
                const v = stack.pop();
                if (!(v instanceof AS3XML || v instanceof AS3XMLList)) throw new AVM2ThrownValue(new TypeError('Filter operator not supported on type'));
                stack.push(v);
                break;
              }
              case 0x80: {
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                stack.push(this._coerceType(stack.pop(), mn ? mn.name : '*'));
                break;
              }
              case 0x85: { const v = stack.pop(); stack.push(v === null || v === undefined ? null : String(v)); break; }
              case 0x86: { // astype
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                const v = stack.pop();
                const ok = mn ? this._isInstanceOf(v, null, mn.qname || mn.name) : false;
                stack.push(ok ? v : null);
                break;
              }
              case 0x87: { // astypelate
                const t = stack.pop();
                const v = stack.pop();
                stack.push(this._isInstanceOf(v, t) ? v : null);
                break;
              }
              case 0x89: { const v = stack.pop(); stack.push(v === undefined ? null : v); break; }

              // Arithmetic & logic
              case 0x90: stack.push(-Number(stack.pop())); break;
              case 0x91: stack.push(Number(stack.pop()) + 1); break;
              case 0x92: { const r = arg1[curIp]; locals[r] = Number(locals[r]) + 1; break; }
              case 0x93: stack.push(Number(stack.pop()) - 1); break;
              case 0x94: { const r = arg1[curIp]; locals[r] = Number(locals[r]) - 1; break; }
              case 0x95: { const v = stack.pop(); stack.push(v === null ? 'object' : typeof v); break; }
              case 0x96: stack.push(!Boolean(stack.pop())); break;
              case 0x97: stack.push(~(Number(stack.pop()) | 0)); break;

              case 0xa0: { const b = stack.pop(), a = stack.pop(); stack.push((typeof a === 'string' || typeof b === 'string') ? String(a) + String(b) : Number(a) + Number(b)); break; }
              case 0xa1: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) - Number(b)); break; }
              case 0xa2: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) * Number(b)); break; }
              case 0xa3: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) / Number(b)); break; }
              case 0xa4: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) % Number(b)); break; }
              case 0xa5: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) << (Number(b) & 0x1f)); break; }
              case 0xa6: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) >> (Number(b) & 0x1f)); break; }
              case 0xa7: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) >>> 0) >>> (Number(b) & 0x1f)); break; }
              case 0xa8: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) & (Number(b) | 0)); break; }
              case 0xa9: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) | (Number(b) | 0)); break; }
              case 0xaa: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) ^ (Number(b) | 0)); break; }
              case 0xab: { const b = stack.pop(), a = stack.pop(); stack.push(a == b); break; }
              case 0xac: { const b = stack.pop(), a = stack.pop(); stack.push(a === b); break; }
              case 0xad: { const b = stack.pop(), a = stack.pop(); stack.push(a < b); break; }
              case 0xae: { const b = stack.pop(), a = stack.pop(); stack.push(a <= b); break; }
              case 0xaf: { const b = stack.pop(), a = stack.pop(); stack.push(a > b); break; }
              case 0xb0: { const b = stack.pop(), a = stack.pop(); stack.push(a >= b); break; }
              case 0xb1: case 0xb3: {
                const t = stack.pop();
                const v = stack.pop();
                stack.push(this._isInstanceOf(v, t));
                break;
              }
              case 0xb2: {
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                const v = stack.pop();
                stack.push(mn ? this._isInstanceOf(v, null, mn.qname || mn.name) : false);
                break;
              }
              case 0xb4: {
                const obj = stack.pop();
                const k = stack.pop();
                stack.push(Boolean(obj && typeof obj === 'object' && (obj instanceof Map ? obj.has(k) : (k in obj))));
                break;
              }

              // Integer arithmetic
              case 0xc0: stack.push((Number(stack.pop()) | 0) + 1 | 0); break;
              case 0xc1: stack.push((Number(stack.pop()) | 0) - 1 | 0); break;
              case 0xc2: { const r = arg1[curIp]; locals[r] = ((Number(locals[r]) | 0) + 1) | 0; break; }
              case 0xc3: { const r = arg1[curIp]; locals[r] = ((Number(locals[r]) | 0) - 1) | 0; break; }
              case 0xc4: stack.push(-(Number(stack.pop()) | 0) | 0); break;
              case 0xc5: { const b = stack.pop(), a = stack.pop(); stack.push(((a | 0) + (b | 0)) | 0); break; }
              case 0xc6: { const b = stack.pop(), a = stack.pop(); stack.push(((a | 0) - (b | 0)) | 0); break; }
              case 0xc7: { const b = stack.pop(), a = stack.pop(); stack.push(Math.imul(a | 0, b | 0)); break; }

              // Fast local opcodes
              case 0xd0: stack.push(locals[0]); break;
              case 0xd1: stack.push(locals[1]); break;
              case 0xd2: stack.push(locals[2]); break;
              case 0xd3: stack.push(locals[3]); break;
              case 0xd4: locals[0] = stack.pop(); break;
              case 0xd5: locals[1] = stack.pop(); break;
              case 0xd6: locals[2] = stack.pop(); break;
              case 0xd7: locals[3] = stack.pop(); break;

              default: {
                const hexOp = `0x${op.toString(16).toUpperCase().padStart(2, '0')}`;
                if (this._rtUnhandledOpcodes.size < 32) this._rtUnhandledOpcodes.add(hexOp);
                this._warnings.push(`Unsupported AVM2 opcode ${hexOp} at pc=${pcs[curIp]}`);
                break;
              }
            }
          } catch (innerErr) {
            if (innerErr instanceof AVM2BudgetExceededError) throw innerErr;
            const rawVal = innerErr instanceof AVM2ThrownValue ? innerErr.value : innerErr;
            let caught = false;
            if (exceptions && exceptions.length > 0) {
              const opPc = pcs[curIp];
              for (let ei = 0; ei < exceptions.length; ei++) {
                const ex = exceptions[ei];
                if (opPc >= ex.fromPc && opPc < ex.toPc) {
                  const typeOk = !ex.excType || ex.excType === '*' || ex.excType === 'Object' || this._isInstanceOf(rawVal, null, ex.excType);
                  if (typeOk) {
                    stack.length = 0;
                    scopes.length = baseScopeLen;
                    stack.push(rawVal);
                    ip = ex.targetIdx;
                    caught = true;
                    break;
                  }
                }
              }
            }
            if (!caught) {
              // Unwind uncaught exceptions to enclosing AVM2 try/catch frames!
              if (this._callDepth > 1) throw innerErr;
              const errMsg = `AVM2 runtime exception: ${rawVal && rawVal.message ? rawVal.message : String(rawVal)}`;
              this._warnings.push(errMsg);
              if (this._rtErrors.size < 16) this._rtErrors.add(errMsg.slice(0, 120));
              return undefined;
            }
          }
        }
      } finally {
        for (let i = 0; i < lc; i++) locals[i] = undefined;
        stack.length = 0;
        scopes.length = 0;
        this._callDepth--;
      }
      return undefined;
    }

    // -------------------------------------------------------------------------
    // 6. Pure-SVG Defs, Shapes, Filters & Timeline Hydration
    // -------------------------------------------------------------------------
    _mountSharedDefs(doc, stageSvg) {
      if (!doc || !stageSvg) return;
      let defs = stageSvg.querySelector('defs');
      if (!defs) {
        defs = doc.createElementNS(SVG_NS, 'defs');
        stageSvg.insertBefore(defs, stageSvg.firstChild);
      }
      // Clean previous VM defs (idempotent on reset!)
      const oldDefs = Array.from(defs.querySelectorAll('[data-swf-vm-def="1"]'));
      for (let i = 0; i < oldDefs.length; i++) oldDefs[i].parentNode.removeChild(oldDefs[i]);
      this._defsEl = defs;
      this._filterCache.clear();

      // Flash Stage Viewport Clip (prevents off-stage tweens/physics bodies from bleeding past stage bounds)
      const stageClip = doc.createElementNS(SVG_NS, 'clipPath');
      stageClip.setAttribute('id', 'swf-stage-clip');
      stageClip.setAttribute('data-swf-vm-def', '1');
      const clipRect = doc.createElementNS(SVG_NS, 'rect');
      clipRect.setAttribute('x', '0');
      clipRect.setAttribute('y', '0');
      clipRect.setAttribute('width', String(this.width));
      clipRect.setAttribute('height', String(this.height));
      stageClip.appendChild(clipRect);
      defs.appendChild(stageClip);

      // Gradients
      const grads = Array.isArray(this.program.gr) ? this.program.gr : [];
      for (let i = 0; i < grads.length; i++) {
        const g = grads[i];
        const el = doc.createElementNS(SVG_NS, g.t === 'r' ? 'radialGradient' : 'linearGradient');
        el.setAttribute('id', g.id);
        el.setAttribute('data-swf-vm-def', '1');
        el.setAttribute('gradientUnits', 'userSpaceOnUse');
        if (g.t === 'r') {
          el.setAttribute('cx', '0'); el.setAttribute('cy', '0'); el.setAttribute('r', '819.2');
        } else {
          el.setAttribute('x1', '-819.2'); el.setAttribute('y1', '0'); el.setAttribute('x2', '819.2'); el.setAttribute('y2', '0');
        }
        if (Array.isArray(g.m) && g.m.length === 6) {
          el.setAttribute('gradientTransform', `matrix(${g.m.join(' ')})`);
        }
        const stops = Array.isArray(g.st) ? g.st : [];
        for (let s = 0; s < stops.length; s++) {
          const st = doc.createElementNS(SVG_NS, 'stop');
          st.setAttribute('offset', `${Number(stops[s][0]) * 100}%`);
          st.setAttribute('stop-color', String(stops[s][1] || '#ffffff'));
          el.appendChild(st);
        }
        defs.appendChild(el);
      }

      // Bitmap Patterns (strict data:image/* allowlist)
      const pats = Array.isArray(this.program.bp) ? this.program.bp : [];
      const bms = this.program.bm || {};
      for (let i = 0; i < pats.length; i++) {
        const p = pats[i];
        const bm = bms[p.b];
        if (!bm || !bm.u || !SAFE_DATA_IMAGE_RE.test(bm.u)) continue;
        const pat = doc.createElementNS(SVG_NS, 'pattern');
        pat.setAttribute('id', p.id);
        pat.setAttribute('data-swf-vm-def', '1');
        pat.setAttribute('patternUnits', 'userSpaceOnUse');
        pat.setAttribute('width', String(bm.w || 64));
        pat.setAttribute('height', String(bm.h || 64));
        if (Array.isArray(p.m) && p.m.length === 6) {
          pat.setAttribute('patternTransform', `matrix(${p.m.join(' ')})`);
        }
        const img = doc.createElementNS(SVG_NS, 'image');
        img.setAttribute('href', bm.u);
        img.setAttribute('width', String(bm.w || 64));
        img.setAttribute('height', String(bm.h || 64));
        pat.appendChild(img);
        defs.appendChild(pat);
      }
    }

    _normalizeBlendModeName(bm) {
      if (typeof bm === 'number') {
        switch (bm) {
          case 2: return 'layer';
          case 3: return 'multiply';
          case 4: return 'screen';
          case 5: return 'lighten';
          case 6: return 'darken';
          case 7: return 'difference';
          case 8: return 'add';
          case 9: return 'subtract';
          case 10: return 'invert';
          case 11: return 'alpha';
          case 12: return 'erase';
          case 13: return 'overlay';
          case 14: return 'hardlight';
          default: return 'normal';
        }
      }
      return String(bm || 'normal').trim().toLowerCase() || 'normal';
    }

    _applyBlendMode(el, bm) {
      if (!el) return;
      const name = this._normalizeBlendModeName(bm);
      let css = '';
      switch (name) {
        case 'multiply': css = 'multiply'; break;
        case 'screen': css = 'screen'; break;
        case 'lighten': css = 'lighten'; break;
        case 'darken': css = 'darken'; break;
        case 'difference': css = 'difference'; break;
        case 'add': css = 'plus-lighter'; break;
        case 'subtract': css = 'difference'; break;
        case 'invert': css = 'exclusion'; break;
        case 'overlay': css = 'overlay'; break;
        case 'hardlight': css = 'hard-light'; break;
        default: css = ''; break;
      }
      if (el._lastBlendCss === css) return;
      el._lastBlendCss = css;
      if (el.style) {
        el.style.mixBlendMode = css;
      } else if (typeof el.setAttribute === 'function') {
        if (css) el.setAttribute('style', `mix-blend-mode:${css}`);
        else if (typeof el.removeAttribute === 'function') el.removeAttribute('style');
      }
    }

    _syncAllCursors() {
      const walk = (node) => {
        if (!node) return;
        node._transformDirty = true;
        node._subtreeDirty = true;
        if (node._children) {
          for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
        }
      };
      if (this.stage) {
        walk(this.stage);
        if (this._doc) this.stage._syncSvg(this._doc);
      }
    }

    setQuality(quality) {
      const raw = String(quality || 'HIGH').trim().toUpperCase();
      const next = raw === 'LOW' ? 'LOW' : (raw === 'MEDIUM' || raw === 'MED' ? 'MEDIUM' : 'HIGH');
      const changed = this._quality !== next;
      this._quality = next;
      if (this._stageSvg && typeof this._stageSvg.setAttribute === 'function') {
        const sr = next === 'LOW' ? 'optimizeSpeed' : (next === 'MEDIUM' ? 'auto' : 'geometricPrecision');
        this._stageSvg.setAttribute('shape-rendering', sr);
      }
      if (changed && this.stage) {
        const walk = (node) => {
          if (!node) return;
          if (node._filters && node._filters.length > 0) {
            node._fxDirty = true;
            node._syncSvgFx();
          }
          if (node._children) {
            for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
          }
        };
        walk(this.stage);
      }
      return this._quality;
    }

    _resolveFilterUrl(filters, colorTransform) {
      // Classic Flash LOW quality mode bypasses expensive SVG filter passes while preserving ColorTransform tints
      const hasFilters = this._quality !== 'LOW' && Array.isArray(filters) && filters.length > 0;
      const cx = colorTransform;
      const hasCx = Boolean(
        cx &&
        (cx.redMultiplier !== 1 || cx.greenMultiplier !== 1 || cx.blueMultiplier !== 1 || cx.alphaMultiplier !== 1 ||
         cx.redOffset !== 0 || cx.greenOffset !== 0 || cx.blueOffset !== 0 || cx.alphaOffset !== 0)
      );
      if (!hasFilters && !hasCx) return null;
      if (!this._defsEl || !this._doc) return null;

      const key = JSON.stringify({ f: hasFilters ? filters : null, c: hasCx ? cx : null });
      if (this._filterCache.has(key)) return `url(#${this._filterCache.get(key)})`;

      const fid = `as3-fx-${++this._filterSeq}`;
      const flEl = this._doc.createElementNS(SVG_NS, 'filter');
      flEl.setAttribute('id', fid);
      flEl.setAttribute('data-swf-vm-def', '1');
      flEl.setAttribute('x', '-35%');
      flEl.setAttribute('y', '-35%');
      flEl.setAttribute('width', '170%');
      flEl.setAttribute('height', '170%');

      if (hasFilters) {
        for (let i = 0; i < filters.length; i++) {
          const f = filters[i];
          if (!f) continue;
          if (f.t === 'bl') {
            const fe = this._doc.createElementNS(SVG_NS, 'feGaussianBlur');
            fe.setAttribute('stdDeviation', `${fmtN((f.blurX || 4) / 2)} ${fmtN((f.blurY || 4) / 2)}`);
            flEl.appendChild(fe);
          } else if (f.t === 'gl' || f.t === 'ds') {
            const rad = ((f.angle || 45) * Math.PI) / 180;
            const dist = f.t === 'ds' ? (f.distance || 4) : 0;
            const fe = this._doc.createElementNS(SVG_NS, 'feDropShadow');
            fe.setAttribute('dx', fmtN(Math.cos(rad) * dist));
            fe.setAttribute('dy', fmtN(Math.sin(rad) * dist));
            fe.setAttribute('stdDeviation', fmtN(Math.max(1, ((f.blurX || 6) + (f.blurY || 6)) / 4)));
            fe.setAttribute('flood-color', hexFromRgbInt(f.color || 0));
            fe.setAttribute('flood-opacity', fmtN(f.alpha === undefined ? 1 : f.alpha));
            flEl.appendChild(fe);
          } else if (f.t === 'cm' && Array.isArray(f.matrix) && f.matrix.length >= 20) {
            const m = f.matrix.slice(0, 20);
            m[4] /= 255; m[9] /= 255; m[14] /= 255; m[19] /= 255;
            const fe = this._doc.createElementNS(SVG_NS, 'feColorMatrix');
            fe.setAttribute('type', 'matrix');
            fe.setAttribute('values', m.map(fmtN).join(' '));
            flEl.appendChild(fe);
          }
        }
      }

      if (hasCx) {
        const fe = this._doc.createElementNS(SVG_NS, 'feColorMatrix');
        fe.setAttribute('type', 'matrix');
        const vals = [
          cx.redMultiplier, 0, 0, 0, cx.redOffset / 255,
          0, cx.greenMultiplier, 0, 0, cx.greenOffset / 255,
          0, 0, cx.blueMultiplier, 0, cx.blueOffset / 255,
          0, 0, 0, cx.alphaMultiplier, cx.alphaOffset / 255,
        ];
        fe.setAttribute('values', vals.map(fmtN).join(' '));
        flEl.appendChild(fe);
      }

      this._defsEl.appendChild(flEl);
      this._filterCache.set(key, fid);
      return `url(#${fid})`;
    }

    _populateClipPathFromSvg(clipPathEl, sourceEl, rootTransformStr, skipRootTransform) {
      if (!clipPathEl || !sourceEl) return;
      const collect = (el, chain, isRoot) => {
        if (!el) return;
        const tag = (el.nodeName || el.tagName || '').toLowerCase();
        const ownT = (!isRoot || !skipRootTransform) && el.getAttribute ? el.getAttribute('transform') : '';
        const nextChain = ownT ? (chain ? `${chain} ${ownT}` : ownT) : chain;
        if (tag === 'path' || tag === 'rect' || tag === 'circle' || tag === 'ellipse' || tag === 'polygon' || tag === 'polyline') {
          const clone = el.cloneNode(false);
          if (clone.removeAttribute) {
            clone.removeAttribute('id');
            clone.removeAttribute('fill');
            clone.removeAttribute('stroke');
          }
          if (nextChain && clone.setAttribute) clone.setAttribute('transform', nextChain);
          clipPathEl.appendChild(clone);
          return;
        }
        const kids = el.childNodes || el.children || [];
        for (let i = 0; i < kids.length; i++) collect(kids[i], nextChain, false);
      };
      collect(sourceEl, rootTransformStr || '', true);
    }

    _buildShapeDisplayObject(charId) {
      const shDef = this.program.sh && this.program.sh[charId];
      if (!shDef) return null;
      const shape = new AS3Shape(this);
      if (Array.isArray(shDef.bb) && shDef.bb.length === 4) {
        shape._localBBox = { x: shDef.bb[0], y: shDef.bb[1], w: shDef.bb[2], h: shDef.bb[3] };
      }
      if (this._doc) {
        const el = shape._ensureSvg(this._doc);
        const prims = Array.isArray(shDef.p) ? shDef.p : [];
        for (let i = 0; i < prims.length; i++) {
          const p = prims[i];
          const d = Array.isArray(p) ? (p[0] || '') : (p.d || '');
          const fill = Array.isArray(p) ? (p[1] || 'none') : (p.f || 'none');
          const stroke = Array.isArray(p) ? (p[2] || 'none') : (p.s || 'none');
          const sw = Array.isArray(p) ? (p[3] || 0) : (p.sw || 1);
          const fillRule = Array.isArray(p) ? 'evenodd' : (p.fr || '');
          const path = this._doc.createElementNS(SVG_NS, 'path');
          path.setAttribute('d', d);
          path.setAttribute('fill', fill);
          if (fillRule) path.setAttribute('fill-rule', fillRule);
          if (stroke && stroke !== 'none') {
            path.setAttribute('stroke', stroke);
            path.setAttribute('stroke-width', String(sw || 1));
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('stroke-linejoin', 'round');
          } else {
            path.setAttribute('stroke', 'none');
          }
          el.appendChild(path);
        }
        if (prims.length === 0 && typeof shDef.svg === 'string' && shDef.svg.trim()) {
          try {
            if (typeof DOMParser !== 'undefined') {
              const parsed = new DOMParser().parseFromString(
                `<svg xmlns="${SVG_NS}">${shDef.svg}</svg>`,
                'image/svg+xml'
              );
              const rootSvg = parsed && parsed.documentElement;
              if (rootSvg && !rootSvg.querySelector('parsererror')) {
                const nodes = Array.from(rootSvg.childNodes);
                for (let k = 0; k < nodes.length; k++) {
                  const imported = this._doc.importNode ? this._doc.importNode(nodes[k], true) : nodes[k].cloneNode(true);
                  el.appendChild(imported);
                }
              }
            }
          } catch (_) {}
        }
      }
      return shape;
    }

    _interpolateMorphPath(startD, endD, t) {
      if (!endD || t <= 0) return startD || '';
      if (t >= 1) return endD;
      const sTok = String(startD || '').trim().split(/\s+/);
      const eTok = String(endD || '').trim().split(/\s+/);
      if (sTok.length !== eTok.length) return t < 0.5 ? startD : endD;
      const out = new Array(sTok.length);
      for (let i = 0; i < sTok.length; i++) {
        const sn = Number(sTok[i]);
        const en = Number(eTok[i]);
        if (sTok[i] !== '' && eTok[i] !== '' && Number.isFinite(sn) && Number.isFinite(en)) {
          out[i] = String(Math.round((sn + (en - sn) * t) * 100) / 100);
        } else {
          out[i] = sTok[i];
        }
      }
      return out.join(' ');
    }

    _interpolateHexColor(c1, c2, t) {
      if (!c1 || !c2 || c1[0] !== '#' || c2[0] !== '#' || c1.length < 7 || c2.length < 7) return t < 0.5 ? (c1 || 'none') : (c2 || 'none');
      const r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
      const r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const b = Math.round(b1 + (b2 - b1) * t);
      return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
    }

    _buildMorphDisplayObject(charId, ratio) {
      const moDef = this.program.mo && this.program.mo[charId];
      if (!moDef) return null;
      const shape = new AS3Shape(this);
      if (Array.isArray(moDef.bb) && moDef.bb.length === 4) {
        shape._localBBox = { x: moDef.bb[0], y: moDef.bb[1], w: moDef.bb[2], h: moDef.bb[3] };
      }
      if (this._doc) {
        const el = shape._ensureSvg(this._doc);
        const path = this._doc.createElementNS(SVG_NS, 'path');
        path.setAttribute('stroke', moDef.st && moDef.st !== 'none' ? moDef.st : 'none');
        if (moDef.st && moDef.st !== 'none') path.setAttribute('stroke-width', String(moDef.sw || 1));
        el.appendChild(path);
        shape._morphPathEl = path;
        this._updateMorphDisplayObject(shape, moDef, ratio);
      }
      return shape;
    }

    _updateMorphDisplayObject(shape, moDef, ratio) {
      if (!shape || !shape._morphPathEl || !moDef) return;
      const t = Math.max(0, Math.min(1, Number(ratio || 0) / 65535));
      shape._morphPathEl.setAttribute('d', this._interpolateMorphPath(moDef.s, moDef.e, t));
      shape._morphPathEl.setAttribute('fill', this._interpolateHexColor(moDef.sf, moDef.ef, t));
    }

    _buildButtonStateContainer(records, stateMask) {
      const matching = [];
      for (let i = 0; i < records.length; i++) {
        if ((records[i].s & stateMask) !== 0) matching.push(records[i]);
      }
      if (matching.length === 0) return null;
      const container = new AS3Sprite(this);
      container.mouseChildren = false;
      for (let i = 0; i < matching.length; i++) {
        const rec = matching[i];
        let part = null;
        if (this.program.et && this.program.et[rec.c]) {
          part = new AS3TextField(this, this.program.et[rec.c]);
        } else if (this.program.sp && this.program.sp[rec.c]) {
          part = new AS3MovieClip(this, this.program.sp[rec.c]);
          part._syncTimeline();
        } else if (this.program.sh && this.program.sh[rec.c]) {
          part = this._buildShapeDisplayObject(rec.c);
        }
        if (!part) continue;
        if (Array.isArray(rec.m) && rec.m.length === 6) {
          part._scaleX = rec.m[0];
          part._scaleY = rec.m[3];
          part._x = rec.m[4];
          part._y = rec.m[5];
          part._transformDirty = true;
          part._markSubtreeDirty();
        }
        if (rec.a !== undefined && rec.a < 1) {
          part.alpha = rec.a;
        }
        container.addChild(part);
      }
      return container;
    }

    _buildSimpleButtonFromDef(charId) {
      const def = this.program.bt && this.program.bt[charId];
      if (!def) return null;
      const recs = (def.r || []).slice().sort((a, b) => (a.d || 0) - (b.d || 0));
      const upState = this._buildButtonStateContainer(recs, 0x01);
      const overState = this._buildButtonStateContainer(recs, 0x02);
      const downState = this._buildButtonStateContainer(recs, 0x04);
      const hitTestState = this._buildButtonStateContainer(recs, 0x08)
        || upState
        || (recs.length > 0 ? this._buildButtonStateContainer([recs[0]], recs[0].s || 0x0f) : null);

      const symName = this.program.sym && this.program.sym[charId];
      const clsDesc = symName ? this._resolveClass(symName) : null;
      let btn = null;
      if (clsDesc) {
        btn = this._instantiateClass(clsDesc, []);
      }
      if (!btn || !(btn instanceof AS3SimpleButton)) {
        btn = new AS3SimpleButton(this, upState, overState, downState, hitTestState);
      } else {
        if (!btn.upState && upState) btn.upState = upState;
        if (!btn.overState && overState) btn.overState = overState;
        if (!btn.downState && downState) btn.downState = downState;
        if (!btn.hitTestState && hitTestState) btn.hitTestState = hitTestState;
      }
      return btn;
    }

    _resolveTimelineFrameEntries(timelineDef, frame1Based) {
      if (!timelineDef || !Array.isArray(timelineDef.fr) || timelineDef.fr.length === 0) return [];
      const fr = timelineDef.fr;
      let idx = Math.max(0, Math.min(fr.length - 1, (frame1Based | 0) - 1));
      while (idx > 0 && fr[idx] === '=') idx--;
      return Array.isArray(fr[idx]) ? fr[idx] : [];
    }

    _syncTimelineFrame(parentContainer, timelineDef, frame1Based) {
      const frameEntries = this._resolveTimelineFrameEntries(timelineDef, frame1Based);
      if (!parentContainer._timelineByDepth) parentContainer._timelineByDepth = new Map();
      const byDepth = parentContainer._timelineByDepth;

      const nextByDepth = new Map();
      for (let i = 0; i < frameEntries.length; i++) {
        const item = frameEntries[i];
        if (item) nextByDepth.set(item.d !== undefined ? item.d : i, item);
      }

      // 1. Remove stale timeline depth entries (leaving script-added addChild children untouched)
      byDepth.forEach((slot, depth) => {
        const nextItem = nextByDepth.get(depth);
        const nextIsMask = Boolean(nextItem && nextItem.cd && nextItem.cd > depth);
        if (!nextItem || nextItem.c !== slot.charId || Boolean(slot.clipDepth) !== nextIsMask) {
          if (slot.child && slot.child.parent === parentContainer) {
            parentContainer.removeChild(slot.child);
          }
          if (slot.maskEl && slot.maskEl.parentNode) {
            slot.maskEl.parentNode.removeChild(slot.maskEl);
          }
          byDepth.delete(depth);
        }
      });

      // 2. Reconcile active timeline entries in ascending depth order with clipDepth SVG <clipPath> masking
      const activeMasks = [];
      for (let i = 0; i < frameEntries.length; i++) {
        const item = frameEntries[i];
        if (!item) continue;
        const depth = item.d !== undefined ? item.d : i;

        if (item.cd && item.cd > depth) {
          let slot = byDepth.get(depth);
          const matStr = Array.isArray(item.m) && item.m.length === 6
            ? `matrix(${item.m.map(fmtN).join(' ')})`
            : '';
          if (!slot && this._doc && this._defsEl) {
            const maskId = `as3-tl-mask-${++this._maskSeq}`;
            const cp = this._doc.createElementNS(SVG_NS, 'clipPath');
            cp.setAttribute('id', maskId);
            cp.setAttribute('data-swf-vm-def', '1');
            const maskShape = this._buildShapeDisplayObject(item.c);
            if (maskShape && maskShape._svgEl) {
              this._populateClipPathFromSvg(cp, maskShape._svgEl, matStr, true);
            }
            this._defsEl.appendChild(cp);
            slot = { depth, charId: item.c, clipDepth: item.cd, maskId, maskEl: cp, maskShape, lastMatStr: matStr };
            byDepth.set(depth, slot);
          } else if (slot && slot.maskEl && slot.lastMatStr !== matStr) {
            slot.lastMatStr = matStr;
            if (typeof slot.maskEl.replaceChildren === 'function') slot.maskEl.replaceChildren();
            else while (slot.maskEl.firstChild) slot.maskEl.removeChild(slot.maskEl.firstChild);
            if (slot.maskShape && slot.maskShape._svgEl) {
              this._populateClipPathFromSvg(slot.maskEl, slot.maskShape._svgEl, matStr, true);
            }
          }
          if (slot) activeMasks.push({ clipDepth: item.cd, maskId: slot.maskId });
          continue;
        }

        let maskId = null;
        for (let mi = activeMasks.length - 1; mi >= 0; mi--) {
          if (depth <= activeMasks[mi].clipDepth) {
            maskId = activeMasks[mi].maskId;
            break;
          }
        }

        let slot = byDepth.get(depth);
        let child = slot ? slot.child : null;
        if (!child) {
          if (this.program.et && this.program.et[item.c]) {
            child = new AS3TextField(this, this.program.et[item.c]);
          } else if (this.program.bt && this.program.bt[item.c]) {
            child = this._buildSimpleButtonFromDef(item.c);
          } else if (this.program.sp && this.program.sp[item.c]) {
            const symName = this.program.sym && this.program.sym[item.c];
            const clsDesc = symName ? this._resolveClass(symName) : null;
            if (clsDesc) {
              child = this._instantiateClass(clsDesc, []);
            } else {
              child = new AS3MovieClip(this, this.program.sp[item.c]);
              child._syncTimeline();
            }
          } else if (this.program.sh && this.program.sh[item.c]) {
            child = this._buildShapeDisplayObject(item.c);
          } else if (this.program.mo && this.program.mo[item.c]) {
            child = this._buildMorphDisplayObject(item.c, item.r || 0);
          }
          if (!child) continue;
          if (item.n) {
            child.name = item.n;
            parentContainer[item.n] = child;
          }
          parentContainer.addChild(child);
          slot = { depth, charId: item.c, child, lastRatio: item.r || 0 };
          byDepth.set(depth, slot);
        } else if (this.program.mo && this.program.mo[item.c] && slot.lastRatio !== (item.r || 0)) {
          slot.lastRatio = item.r || 0;
          this._updateMorphDisplayObject(child, this.program.mo[item.c], slot.lastRatio);
        }

        if (Array.isArray(item.m) && item.m.length === 6) {
          if (
            child._scaleX !== item.m[0] ||
            child._scaleY !== item.m[3] ||
            child._x !== item.m[4] ||
            child._y !== item.m[5]
          ) {
            child._scaleX = item.m[0];
            child._scaleY = item.m[3];
            child._x = item.m[4];
            child._y = item.m[5];
            child._transformDirty = true;
            child._markSubtreeDirty();
          }
        }
        if (item.a !== undefined) child.alpha = item.a;
        if (item.bm && item.bm > 1) child.blendMode = item.bm;
        if (item.vis === 0) child.visible = false;
        if (Array.isArray(item.fl) && item.fl.length > 0) child.filters = item.fl;
        if (Array.isArray(item.cx) && item.cx.length >= 8) {
          child.transform.colorTransform = new AS3ColorTransform(
            item.cx[0] / 256, item.cx[1] / 256, item.cx[2] / 256, item.cx[3] / 256,
            item.cx[4], item.cx[5], item.cx[6], item.cx[7]
          );
        }

        child._timelineClipPathId = maskId;
        if (!child._mask && this._doc) {
          const el = child._ensureSvg(this._doc);
          if (el) {
            if (maskId) el.setAttribute('clip-path', `url(#${maskId})`);
            else el.removeAttribute('clip-path');
          }
        }
      }
    }

    _populateTimelineFrame(parentContainer, frameEntries) {
      this._syncTimelineFrame(parentContainer, { fr: [frameEntries || []] }, 1);
    }

    // -------------------------------------------------------------------------
    // 7. Lifecycle: mount / step / reset / destroy
    // -------------------------------------------------------------------------
    mount(container, stageSvg) {
      this._container = container || this._container;
      this._stageSvg = stageSvg || this._stageSvg;
      if (!this._doc && this._stageSvg) this._doc = this._stageSvg.ownerDocument;
      const doc = this._doc;

      if (this._stageSvg) {
        this._stageSvg.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);
        this._mountSharedDefs(doc, this._stageSvg);
      }

      if (doc && this._container) {
        while (this._container.firstChild) this._container.removeChild(this._container.firstChild);
        const bgRect = doc.createElementNS(SVG_NS, 'rect');
        bgRect.setAttribute('id', 'avm2-stage-bg');
        bgRect.setAttribute('x', '0');
        bgRect.setAttribute('y', '0');
        bgRect.setAttribute('width', String(this.width));
        bgRect.setAttribute('height', String(this.height));
        bgRect.setAttribute('fill', this.bgColor);
        this._container.appendChild(bgRect);

        const clipWrap = doc.createElementNS(SVG_NS, 'g');
        clipWrap.setAttribute('id', 'avm2-stage-clip-root');
        clipWrap.setAttribute('clip-path', 'url(#swf-stage-clip)');

        this._rootGroup = doc.createElementNS(SVG_NS, 'g');
        this._rootGroup.setAttribute('id', 'avm2-root');
        if (this._rootGroup.style) this._rootGroup.style.isolation = 'isolate';
        else if (typeof this._rootGroup.setAttribute === 'function') this._rootGroup.setAttribute('style', 'isolation:isolate');
        clipWrap.appendChild(this._rootGroup);
        this._container.appendChild(clipWrap);
      }

      this._budgetRemaining = MAX_OPS_PER_TICK;
      this.loaderInfo = new AS3LoaderInfo(this);
      this._loaderCompleteDispatched = false;
      this.stage = new AS3Stage(this, this.width, this.height, this.fps);
      if (this._rootGroup) this.stage._svgEl = this._rootGroup;
      this.setQuality(this._quality);

      // Parse & execute DoABC scripts
      this._loadAbcBlocks();

      // Instantiate Document Class (SymbolClass charId === 0) or fallback root MovieClip
      let docInst = null;
      if (this.program.dc) {
        const dcDesc = this._resolveClass(this.program.dc);
        if (dcDesc) {
          docInst = this._instantiateClass(dcDesc, []);
        }
      }
      if (!docInst) {
        docInst = new AS3MovieClip(this, { fc: this.program.fc || 1, l: this.program.l || [], fr: this.program.fr || [] });
        docInst._syncTimeline();
      }

      this.rootDoc = docInst;
      this.rootClip = docInst;
      this.rootClip._totalframes = docInst.totalFrames || this.program.fc || 1;
      if (docInst.parent !== this.stage) this.stage.addChild(docInst);

      if (doc) this.stage._syncSvg(doc);

      // Register active AVM2 runtime for shared console debug inspection
      if (!global.__SWF_DEBUG_STATE__) {
        global.__SWF_DEBUG_STATE__ = { importSummary: { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] }, activeRuntime: null };
      }
      global.__SWF_DEBUG_STATE__.activeRuntime = this;

      // Register independently on Universal Media Input Bus (zero duplicate window listeners!)
      this._bindUniversalInputSink();
      this._mounted = true;
      return this;
    }

    getDebugReport() {
      const root = this.rootDoc;
      return {
        runtime: 'avm2',
        runtimeSnapshot: {
          swfVer: this.program && this.program.swfVer ? this.program.swfVer : 9,
          fps: this.fps || 24,
          documentClass: (this.program && this.program.dc) || '',
          rootFrame: root ? (root.currentFrame || 1) : 0,
          totalFrames: root ? (root.totalFrames || 1) : 0,
          playing: root ? Boolean(root._playing) : false,
          tickCount: this._tickCount || 0,
          elapsedMs: Math.round(this._elapsedMs || 0),
          activeTimers: this._timers ? this._timers.size : 0,
          activeIntervals: this._intervals ? this._intervals.size : 0,
          stageChildren: this.stage && this.stage._children ? this.stage._children.length : 0,
          rootChildren: root && root._children ? root._children.length : 0,
          warnings: this._warnings ? this._warnings.slice(-20) : [],
          recentTraces: this._traces ? this._traces.slice(-20) : [],
          budgetHits: this._budgetHits || 0,
          irCompiledMethods: this._irCompiledCount || 0,
          jitCompiledMethods: this._jitCompiledCount || 0,
          jitCalls: this._jitCalls || 0,
          irCalls: this._irCalls || 0,
        },
      };
    }

    _bindUniversalInputSink() {
      if (this._gestureUnregister) {
        try { this._gestureUnregister(); } catch (_) {}
        this._gestureUnregister = null;
      }
      if (this._standaloneCleanup) {
        try { this._standaloneCleanup(); } catch (_) {}
        this._standaloneCleanup = null;
      }

      const gestures =
        (this.engine && this.engine.gestures) ||
        (typeof window !== 'undefined' ? window.__astGestures : null);

      if (gestures && typeof gestures.registerMediaInputSink === 'function') {
        const sinkId = `avm2-runtime-${++this._instanceSeq}`;
        gestures.registerMediaInputSink(sinkId, {
          exclusiveKeyboard: true,
          exclusivePointer: true,
          onInput: (payload) => {
            if (!payload || !payload.channel) return false;
            const orig = payload.originalEvent || {};
            const handled = this.handleUniversalMediaInput({
              kind: payload.channel,
              key: payload.key !== undefined ? payload.key : orig.key,
              code: payload.code !== undefined ? payload.code : orig.code,
              keyCode: payload.keyCode !== undefined ? payload.keyCode : orig.keyCode,
              ctrlKey: Boolean(orig.ctrlKey),
              shiftKey: Boolean(orig.shiftKey),
              altKey: Boolean(orig.altKey),
              stageX: payload.svgPt && Number.isFinite(payload.svgPt.x) ? payload.svgPt.x : undefined,
              stageY: payload.svgPt && Number.isFinite(payload.svgPt.y) ? payload.svgPt.y : undefined,
              deltaY: payload.deltaY !== undefined ? payload.deltaY : orig.deltaY,
            });
            return handled ? { consumed: true, exclusive: payload.channel === 'key-down' || payload.channel === 'key-up' } : false;
          },
        });
        this._gestureUnregister = () => {
          if (typeof gestures.unregisterMediaInputSink === 'function') {
            gestures.unregisterMediaInputSink(sinkId);
          }
        };
        return;
      }

      // Standalone / headless fallback when mounted without site-gestures.js
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onKeyDown = (e) => {
          this.handleUniversalMediaInput({
            kind: 'key-down',
            key: e.key,
            code: e.code,
            keyCode: e.keyCode || decodeKeyCode(e.key, e.code),
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
          });
        };
        const onKeyUp = (e) => {
          this.handleUniversalMediaInput({
            kind: 'key-up',
            key: e.key,
            code: e.code,
            keyCode: e.keyCode || decodeKeyCode(e.key, e.code),
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
          });
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        this._standaloneCleanup = () => {
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
        };
      }
    }

    _hitTestOwnGraphics(node, sx, sy) {
      if (!node || !node.graphics || !node.graphics._bbox) return false;
      const b = node.graphics._bbox;
      if (b.w <= 0 && b.h <= 0) return false;
      const gt = node._writeGlobalTransformInto(_as3GtScratch);
      const x1 = gt.x + b.x * gt.sx;
      const y1 = gt.y + b.y * gt.sy;
      const x2 = x1 + b.w * gt.sx;
      const y2 = y1 + b.h * gt.sy;
      const rx = x1 < x2 ? x1 : x2;
      const ry = y1 < y2 ? y1 : y2;
      const rw = x2 >= x1 ? x2 - x1 : x1 - x2;
      const rh = y2 >= y1 ? y2 - y1 : y1 - y2;
      return sx >= rx && sx < rx + rw && sy >= ry && sy < ry + rh;
    }

    _hasVisibleContentAt(node, sx, sy) {
      if (!node || !node._visible) return false;
      if (node instanceof AS3SimpleButton) {
        return Boolean(node.enabled && node.hitTestPoint(sx, sy));
      }
      if (node instanceof AS3TextField || node instanceof AS3Bitmap || node instanceof AS3Shape) {
        return typeof node.hitTestPoint === 'function' && node.hitTestPoint(sx, sy);
      }
      if (node.hitArea && typeof node.hitArea.hitTestPoint === 'function' && node.hitArea.hitTestPoint(sx, sy)) {
        return true;
      }
      if (this._hitTestOwnGraphics(node, sx, sy)) return true;
      if (node._children) {
        for (let i = node._children.length - 1; i >= 0; i--) {
          if (this._hasVisibleContentAt(node._children[i], sx, sy)) return true;
        }
      }
      return false;
    }

    _hitTestDeepest(node, sx, sy) {
      if (!node || !node._visible) return null;
      if (node instanceof AS3SimpleButton) {
        return node.enabled && node.hitTestPoint(sx, sy) ? node : null;
      }
      if (node._children) {
        if (node.mouseChildren !== false) {
          for (let i = node._children.length - 1; i >= 0; i--) {
            const hit = this._hitTestDeepest(node._children[i], sx, sy);
            if (hit) return hit;
          }
        }
        if (node._isStage) return node;
        if (node.mouseEnabled === false) return null;
        if (node.hitArea && typeof node.hitArea.hitTestPoint === 'function' && node.hitArea.hitTestPoint(sx, sy)) {
          return node;
        }
        if (this._hitTestOwnGraphics(node, sx, sy)) {
          return node;
        }
        if (node.mouseChildren === false) {
          for (let i = node._children.length - 1; i >= 0; i--) {
            if (this._hasVisibleContentAt(node._children[i], sx, sy)) return node;
          }
        } else {
          for (let i = node._children.length - 1; i >= 0; i--) {
            const ch = node._children[i];
            if (!ch || !ch._visible) continue;
            if (ch instanceof AS3Shape && typeof ch.hitTestPoint === 'function' && ch.hitTestPoint(sx, sy)) {
              return node;
            }
          }
        }
        return null;
      }
      if (node._isStage) return node;
      const shapeHasMouseListener =
        node instanceof AS3Shape &&
        node._astListeners &&
        (node._astListeners.has('click') ||
          node._astListeners.has('mouseDown') ||
          node._astListeners.has('mouseUp') ||
          node._astListeners.has('mouseOver') ||
          node._astListeners.has('mouseOut') ||
          node._astListeners.has('rollOver') ||
          node._astListeners.has('rollOut'));
      if (
        (node.mouseEnabled !== false || shapeHasMouseListener) &&
        typeof node.hitTestPoint === 'function' &&
        node.hitTestPoint(sx, sy)
      ) {
        return node;
      }
      return null;
    }

    handleUniversalMediaInput(ev) {
      if (!this._mounted || !this.stage || !ev) return false;
      this._budgetRemaining = MAX_OPS_PER_TICK;

      if (ev.kind === 'release-all') {
        this.releaseAllInputs();
        return true;
      }

      if (ev.kind === 'key-down' || ev.kind === 'key-up') {
        const prevFrame = this.rootDoc ? this.rootDoc.currentFrame : 1;
        const prevPlaying = this.rootDoc ? Boolean(this.rootDoc._playing) : false;
        const kc = Number(ev.keyCode) || decodeKeyCode(ev.key, ev.code);
        const ch = typeof ev.key === 'string' && ev.key.length === 1 ? ev.key.charCodeAt(0) : 0;
        if (ev.kind === 'key-down') {
          this._keysDown.add(kc);
          if (this.stage.focus && this.stage.focus._type === 'input') {
            this.stage.focus._handleCharInput(ev.key);
          }
        } else {
          this._keysDown.delete(kc);
        }
        const kbEv = new AS3KeyboardEvent(
          ev.kind === 'key-down' ? AS3KeyboardEvent.KEY_DOWN : AS3KeyboardEvent.KEY_UP,
          true,
          false,
          ch,
          kc
        );
        kbEv.ctrlKey = Boolean(ev.ctrlKey);
        kbEv.shiftKey = Boolean(ev.shiftKey);
        kbEv.altKey = Boolean(ev.altKey);
        const target = this.stage.focus || this.stage;
        target.dispatchEvent(kbEv);
        if (this._doc) this.stage._syncSvg(this._doc);
        if (this.rootDoc && ((this.rootDoc.currentFrame !== prevFrame) || (!prevPlaying && this.rootDoc._playing))) {
          if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
            this.engine.play();
          }
        }
        return true;
      }

      if (ev.kind === 'pointer-move' || ev.kind === 'pointer-down' || ev.kind === 'pointer-up' || ev.kind === 'wheel') {
        const prevFrame = this.rootDoc ? this.rootDoc.currentFrame : 1;
        const prevPlaying = this.rootDoc ? Boolean(this.rootDoc._playing) : false;
        if (Number.isFinite(ev.stageX)) this._mouseX = ev.stageX;
        if (Number.isFinite(ev.stageY)) this._mouseY = ev.stageY;

        if (this._dragTarget && ev.kind === 'pointer-move') {
          this._dragTarget.x = this._mouseX;
          this._dragTarget.y = this._mouseY;
        }

        const target = this._hitTestDeepest(this.stage, this._mouseX, this._mouseY) || this.stage;
        const g = target._getGlobalPosition ? target._getGlobalPosition() : { x: 0, y: 0 };
        const lx = this._mouseX - g.x;
        const ly = this._mouseY - g.y;

        try {
          if (ev.kind === 'pointer-down') {
            this._pressedTarget = target;
            if (target instanceof AS3SimpleButton && target.enabled) {
              target._state = 'down';
            }
            if (target instanceof AS3TextField && target.type === 'input') {
              this.stage.focus = target;
            } else if (this.stage.focus) {
              this.stage.focus = null;
            }
            target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_DOWN, true, false, lx, ly, this._mouseX, this._mouseY));
          } else if (ev.kind === 'pointer-up') {
            const pressed = this._pressedTarget;
            this._pressedTarget = null;
            if (pressed instanceof AS3SimpleButton) {
              pressed._state = pressed === target ? 'over' : 'up';
            }
            target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_UP, true, false, lx, ly, this._mouseX, this._mouseY));
            let clickTarget = target;
            if (pressed && pressed !== target && pressed instanceof AS3SimpleButton && pressed.enabled && pressed.hitTestPoint(this._mouseX, this._mouseY)) {
              clickTarget = pressed;
            }
            clickTarget.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.CLICK, true, false, lx, ly, this._mouseX, this._mouseY));
          } else if (ev.kind === 'pointer-move') {
            if (this._hoverTarget && this._hoverTarget !== target && this._hoverTarget instanceof AS3SimpleButton) {
              this._hoverTarget._state = 'up';
            }
            this._hoverTarget = target;
            if (target instanceof AS3SimpleButton && target.enabled) {
              target._state = this._pressedTarget === target ? 'down' : 'over';
            }
            target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_MOVE, true, false, lx, ly, this._mouseX, this._mouseY));
          } else if (ev.kind === 'wheel') {
            target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_WHEEL, true, false, lx, ly, this._mouseX, this._mouseY, ev.deltaY || 0));
          }
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
        }
        if (this._doc) this.stage._syncSvg(this._doc);
        if (this.rootDoc && ((this.rootDoc.currentFrame !== prevFrame) || (!prevPlaying && this.rootDoc._playing))) {
          if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
            this.engine.play();
          }
        }
        return true;
      }

      return false;
    }

    handleForwardedKeyEvent(kind, payload) {
      return this.handleUniversalMediaInput({
        kind: kind === 'keyup' ? 'key-up' : 'key-down',
        key: payload && payload.key,
        code: payload && payload.code,
        keyCode: payload && payload.keyCode,
      });
    }

    releaseAllInputs() {
      const held = Array.from(this._keysDown);
      this._keysDown.clear();
      if (!this.stage) return;
      for (let i = 0; i < held.length; i++) {
        this.stage.dispatchEvent(new AS3KeyboardEvent(AS3KeyboardEvent.KEY_UP, true, false, 0, held[i]));
      }
    }

    _dispatchEnterFrameSubtree(node, visited) {
      if (!node || typeof node.hasEventListener !== 'function') return;
      if (visited) visited.add(node);
      if (node.hasEventListener(AS3Event.ENTER_FRAME)) {
        node.dispatchEvent(new AS3Event(AS3Event.ENTER_FRAME, false));
      }
      const ch = node._children;
      if (ch && ch.length > 0) {
        const snapshot = ch.slice();
        for (let i = 0; i < snapshot.length; i++) {
          this._dispatchEnterFrameSubtree(snapshot[i], visited);
        }
      }
    }

    _dispatchAllEnterFrame() {
      const visited = new Set();
      this._dispatchEnterFrameSubtree(this.stage, visited);
      if (this._enterFrameTargets && this._enterFrameTargets.size > 0) {
        const detached = Array.from(this._enterFrameTargets);
        for (let i = 0; i < detached.length; i++) {
          const obj = detached[i];
          if (!obj || visited.has(obj)) continue;
          if (typeof obj.hasEventListener === 'function' && obj.hasEventListener(AS3Event.ENTER_FRAME)) {
            obj.dispatchEvent(new AS3Event(AS3Event.ENTER_FRAME, false));
          } else {
            this._enterFrameTargets.delete(obj);
          }
        }
      }
    }

    step(dtSec) {
      if (!this._mounted || !this.stage) return;
      const safeDt = clampNum(dtSec, 0, 0.1);
      const dtMs = safeDt * 1000;
      this._elapsedMs += dtMs;
      this._budgetRemaining = MAX_OPS_PER_TICK;

      // Update active Timers
      if (this._timers.size > 0) {
        this._timers.forEach((tmr) => {
          if (tmr && tmr.running) {
            try { tmr._step(dtMs); } catch (err) {
              const msg = err && err.message ? err.message : String(err);
              if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
            }
          }
        });
      }

      // Update setTimeout / setInterval
      if (this._intervals.size > 0) {
        this._intervals.forEach((item, id) => {
          item.acc += dtMs;
          if (item.acc >= item.delay) {
            item.acc -= item.delay;
            if (item.once) this._intervals.delete(id);
            try { item.fn(); } catch (_) {}
          }
        });
      }

      const framePeriod = 1 / Math.max(1, Math.min(60, this.fps || 24));
      this._frameAccSec += safeDt;
      let steps = 0;
      while (this._frameAccSec >= framePeriod - 1e-6 && steps < 4) {
        this._frameAccSec -= framePeriod;
        this._tickCount++;
        steps++;
        const rtT0 = this._nowMs();
        try {
          if (this.rootDoc && typeof this.rootDoc._stepTimeline === 'function') {
            this.rootDoc._stepTimeline();
          }
          // Fire root LoaderInfo PROGRESS + INIT + COMPLETE once Frame 1 scripts have registered listeners
          if (!this._loaderCompleteDispatched && this.loaderInfo) {
            this._loaderCompleteDispatched = true;
            try {
              this.loaderInfo.dispatchEvent(new AS3ProgressEvent(
                AS3ProgressEvent.PROGRESS, false, false, this.loaderInfo.bytesLoaded, this.loaderInfo.bytesTotal
              ));
              this.loaderInfo.dispatchEvent(new AS3Event(AS3Event.INIT, false));
              this.loaderInfo.dispatchEvent(new AS3Event(AS3Event.COMPLETE, false));
            } catch (err) {
              const msg = `loaderInfo COMPLETE dispatch error: ${err && err.message ? err.message : err}`;
              if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
            }
          }
          this._dispatchAllEnterFrame();
          if (this.stage && this.stage._invalidated) {
            this.stage._invalidated = false;
            this.stage.dispatchEvent(new AS3Event(AS3Event.RENDER, false));
          }
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
        }
        if (this._doc && this.stage._subtreeDirty) {
          this.stage._syncSvg(this._doc);
        }
        this._recordRtFrameTiming(this._nowMs() - rtT0);
      }

      if (steps === 0 && this._doc && this.stage._subtreeDirty) {
        this.stage._syncSvg(this._doc);
      }
      this._maybeEmitRuntimeVerdict();
    }

    /**
     * Executes exactly one AS3 SWF frame step synchronously (for deterministic tests & corpus benchmarks).
     */
    stepOneSwfFrame() {
      if (!this._mounted) return;
      const framePeriod = 1 / Math.max(1, Math.min(60, this.fps || 24));
      this.step(framePeriod);
    }

    _countVisibleStageNodes() {
      if (this._rootGroup && typeof this._rootGroup.querySelectorAll === 'function') {
        try {
          const leaves = this._rootGroup.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text, image, use');
          let visible = 0;
          for (let i = 0; i < leaves.length; i++) {
            const el = leaves[i];
            if (typeof el.getAttribute === 'function') {
              const disp = el.getAttribute('display');
              const vis = el.getAttribute('visibility');
              const op = el.getAttribute('opacity');
              if (disp === 'none' || vis === 'hidden' || op === '0') continue;
            }
            visible++;
            if (visible >= 12) return visible;
          }
          return visible;
        } catch (_) {}
      }
      // Headless / minimal DOM fallback: count display tree descendants
      let count = 0;
      const walk = (node) => {
        if (!node || count >= 12) return;
        if (node._graphics && node._graphics._cmds && node._graphics._cmds.length > 0) count++;
        if (node._text) count++;
        if (node._shapeId) count++;
        if (Array.isArray(node._children)) {
          for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
        }
      };
      walk(this.stage);
      return count;
    }

    getRuntimeHealthReport() {
      const visibleNodes = this._countVisibleStageNodes();
      const unhandledOpcodes = Array.from(this._rtUnhandledOpcodes);
      const missingApis = Array.from(this._rtMissingApis);
      const externalCalls = Array.from(this._rtExternalCalls);
      const runtimeErrors = Array.from(this._rtErrors);
      const totalFrames = (this.rootDoc && this.rootDoc.totalFrames) || 1;
      const curFrame = (this.rootDoc && this.rootDoc.currentFrame) || 1;
      const stalledPreloader = totalFrames > 2 && curFrame <= 2 && visibleNodes <= 2 && (this._tickCount >= 24 || this._elapsedMs >= 1800);

      const reasons = [];
      let verdict = 'playable';

      if (visibleNodes === 0 && (this._tickCount >= 18 || this._elapsedMs >= 1500)) {
        verdict = 'cannot-play';
        reasons.push('Blank stage: 0 visible vector shapes rendered after AS3 startup.');
      }
      if (stalledPreloader) {
        verdict = 'cannot-play';
        reasons.push(`Stalled on preloader frame ${curFrame}/${totalFrames} with almost no stage geometry.`);
      }
      if (missingApis.length > 0) {
        if (visibleNodes <= 2 || missingApis.some((a) => a.includes('Stage3D') || a.includes('NetStream') || a.includes('Shader'))) {
          verdict = 'cannot-play';
        } else if (verdict === 'playable') {
          verdict = 'degraded';
        }
        reasons.push(`Unsupported AS3 Flash API(s): ${missingApis.slice(0, 4).join(', ')}`);
      }
      if (externalCalls.length > 0) {
        const preview = externalCalls.slice(0, 3).join(', ');
        if (visibleNodes <= 2 || stalledPreloader) {
          verdict = 'cannot-play';
          reasons.push(`Blocked offline external dependency: ${preview}`);
        } else {
          if (verdict === 'playable') verdict = 'degraded';
          reasons.push(`External AS3 call ignored offline: ${preview}`);
        }
      }
      if (unhandledOpcodes.length >= 2 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`Unsupported AVM2 opcodes (${unhandledOpcodes.slice(0, 6).join(', ')}) prevented rendering.`);
      } else if (unhandledOpcodes.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Encountered ${unhandledOpcodes.length} unsupported AVM2 opcode(s): ${unhandledOpcodes.slice(0, 5).join(', ')}`);
      }
      if (runtimeErrors.length >= 2 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`AS3 startup/runtime failure: ${runtimeErrors[0]}`);
      } else if (runtimeErrors.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`AS3 runtime warning: ${runtimeErrors[0]}`);
      }

      const svgNodeCount = this._countTotalSvgNodes();
      this._rtLastSvgNodes = svgNodeCount;
      if (svgNodeCount > this._rtPeakSvgNodes) this._rtPeakSvgNodes = svgNodeCount;
      const peakSvgNodes = this._rtPeakSvgNodes;

      const sampleCount = this._rtFrameBufCount;
      let avgFrameMs = 0;
      let p95FrameMs = 0;
      if (sampleCount > 0) {
        let sum = 0;
        const sorted = [];
        for (let i = 0; i < sampleCount; i++) {
          const v = this._rtFrameMsBuf[i];
          sum += v;
          sorted.push(v);
        }
        sorted.sort((a, b) => a - b);
        avgFrameMs = Math.round((sum / sampleCount) * 100) / 100;
        const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
        p95FrameMs = Math.round(sorted[p95Idx] * 100) / 100;
      }
      if (sampleCount >= 12 && p95FrameMs > 33) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Heavy frame time (p95 ${p95FrameMs.toFixed(1)}ms > 33ms budget).`);
      }
      if (peakSvgNodes > 2500) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`High SVG DOM complexity (${peakSvgNodes} peak SVG nodes).`);
      }

      return {
        vm: 'avm2',
        verdict,
        reasons,
        framesElapsed: this._tickCount || 0,
        visibleNodes,
        svgNodeCount,
        peakSvgNodes,
        avgFrameMs,
        p95FrameMs,
        unhandledOpcodes,
        missingApis,
        externalCalls,
        runtimeErrors,
        scriptThrottled: (this._budgetHits || 0) >= 8,
        stalledPreloader,
        checkedAt: Date.now(),
      };
    }

    _maybeEmitRuntimeVerdict(forceCheck = false) {
      if (!forceCheck && this._tickCount < 24 && this._elapsedMs < 1800) return;
      const report = this.getRuntimeHealthReport();
      const severity = report.verdict === 'cannot-play' ? 3 : report.verdict === 'degraded' ? 2 : 1;
      if (this._rtVerdictSent && severity <= this._rtLastSeverity) return;
      this._rtVerdictSent = true;
      this._rtLastSeverity = severity;
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
          window.parent.postMessage({ type: 'SWF_RUNTIME_VERDICT', report }, '*');
        }
      } catch (_) {}
    }

    reset() {
      this._mouseHidden = false;
      if (this._stageSvg && this._stageSvg.style) this._stageSvg.style.cursor = '';
      this._soundEngine.stopAll();
      this._timers.forEach((t) => t.stop());
      this._timers.clear();
      this._intervals.clear();
      this._keysDown.clear();
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._frameAccSec = 0;
      this._traces = [];
      this._warnings = [];
      this._budgetHits = 0;
      this._rtUnhandledOpcodes.clear();
      this._rtMissingApis.clear();
      this._rtExternalCalls.clear();
      this._rtErrors.clear();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._filterCache.clear();
      this._filterSeq = 0;
      this._maskSeq = 0;
      this.mount(this._container, this._stageSvg);
    }

    destroy() {
      this._mounted = false;
      this._mouseHidden = false;
      if (this._stageSvg && this._stageSvg.style) this._stageSvg.style.cursor = '';
      if (this._stageSvg && typeof this._stageSvg.removeAttribute === 'function') {
        this._stageSvg.removeAttribute('shape-rendering');
      }
      this._soundEngine.stopAll();
      this._timers.forEach((t) => t.stop());
      this._timers.clear();
      this._intervals.clear();
      this._keysDown.clear();
      if (this._gestureUnregister) {
        try { this._gestureUnregister(); } catch (_) {}
        this._gestureUnregister = null;
      }
      if (this._standaloneCleanup) {
        try { this._standaloneCleanup(); } catch (_) {}
        this._standaloneCleanup = null;
      }
    }

    // -------------------------------------------------------------------------
    // 8. Hybrid Run-to-Convert Pure-SVG & Typed-Trait Distillation Snapshots
    // -------------------------------------------------------------------------
    _serializeSvgNode(node) {
      if (!node) return '';
      if (typeof node.outerHTML === 'string') return node.outerHTML;
      if (typeof XMLSerializer !== 'undefined') {
        try { return new XMLSerializer().serializeToString(node); } catch (_) {}
      }
      return '';
    }

    captureDistillationSnapshot(opts) {
      const options = opts || {};
      if (this._doc && this.stage) this.stage._syncSvg(this._doc);

      const vars = {};
      if (this.rootDoc && typeof this.rootDoc === 'object') {
        Object.keys(this.rootDoc).forEach((k) => {
          if (k.startsWith('_')) return;
          const v = this.rootDoc[k];
          if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
            vars[k] = v;
          }
        });
      }

      const textSamples = [];
      const observedButtons = [];
      const walkStage = (node) => {
        if (!node || !node._visible) return;
        if (node instanceof AS3TextField && node.text) textSamples.push(node.text);
        if (
          !node._isStage &&
          (node instanceof AS3SimpleButton || node.buttonMode || node.hasEventListener(AS3MouseEvent.CLICK))
        ) {
          const b = node.getBounds();
          observedButtons.push({
            id: node.name || `btn_${observedButtons.length + 1}`,
            name: node.name || `button_${observedButtons.length + 1}`,
            label: node.name || 'Action',
            charId: 0,
            x: Math.round(b.x),
            y: Math.round(b.y),
            width: Math.max(24, Math.round(b.width || 100)),
            height: Math.max(20, Math.round(b.height || 36)),
          });
        }
        if (node._children) node._children.forEach(walkStage);
      };
      walkStage(this.stage);

      const svgInner = this._rootGroup ? this._serializeSvgNode(this._rootGroup) : '';
      const svgMarkup = `<svg xmlns="${SVG_NS}" viewBox="0 0 ${this.width} ${this.height}"><rect width="${this.width}" height="${this.height}" fill="${this.bgColor}"/>${svgInner}</svg>`;
      const pathMatches = svgInner.match(/<(path|rect|circle|ellipse|polygon)\b/g);
      const nodeMatches = svgInner.match(/<[a-zA-Z]+/g);

      return {
        label: options.label || `AS3 View F${(this.rootDoc && this.rootDoc.currentFrame) || 1}`,
        frameNumber: (this.rootDoc && this.rootDoc.currentFrame) || 1,
        totalFrames: (this.rootDoc && this.rootDoc.totalFrames) || this.program.fc || 1,
        frameLabel: (this.rootDoc && this.rootDoc.currentLabel) || '',
        width: this.width,
        height: this.height,
        bg: this.bgColor,
        backgroundColor: this.bgColor,
        svgMarkup,
        nodeCount: nodeMatches ? nodeMatches.length : 0,
        pathCount: pathMatches ? pathMatches.length : 0,
        observedVars: vars,
        observedTexts: textSamples,
        observedButtons,
        variables: vars,
        textSamples,
        traits: this.traits.summarizeForDistiller(),
        fingerprint: `as3_${this._tickCount}_${textSamples.join('|').length}_${svgInner.length}`,
        runtime: 'avm2',
      };
    }

    sweepDistillationStates(opts) {
      const options = opts || {};
      const maxStates = Math.min(12, Math.max(1, Number(options.maxStates) || 4));
      const stepSec = 1 / Math.max(1, this.fps || 24);
      const out = [];
      for (let i = 0; i < maxStates; i++) {
        if (i > 0) this.step(stepSec * 3);
        out.push(this.captureDistillationSnapshot({ label: `AS3 State ${i + 1}` }));
      }
      return out;
    }
  }

  function __getSwfDebugReportAvm2() {
    const shared = global.__SWF_DEBUG_STATE__;
    if (shared && shared.activeRuntime && typeof shared.activeRuntime.getDebugReport === 'function') {
      return shared.activeRuntime.getDebugReport();
    }
    return { runtime: 'avm2', runtimeSnapshot: null };
  }

  global.ASTAVM2Runtime = ASTAVM2Runtime;
  if (typeof global.__getSwfDebugReport !== 'function') {
    global.__getSwfDebugReport = __getSwfDebugReportAvm2;
  }
  if (typeof window !== 'undefined') {
    window.ASTAVM2Runtime = ASTAVM2Runtime;
    if (typeof window.__getSwfDebugReport !== 'function') {
      window.__getSwfDebugReport = __getSwfDebugReportAvm2;
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      ASTAVM2Runtime,
      parseAbcFile,
      AS3Event,
      AS3MouseEvent,
      AS3KeyboardEvent,
      AS3TimerEvent,
      AS3Sprite,
      AS3MovieClip,
      AS3Shape,
      AS3BitmapData,
      AS3Bitmap,
      AS3Loader,
      AS3TextField,
      AS3Graphics,
      AS3Point,
      AS3Rectangle,
      AS3Vector3D,
      AS3Matrix3D,
      AS3ColorTransform,
      AS3Timer,
      AS3Sound,
      AS3Keyboard,
      AS3ByteArray,
      AS3XML,
      AS3XMLList,
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
