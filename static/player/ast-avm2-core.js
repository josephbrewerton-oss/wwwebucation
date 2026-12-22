/**
 * static/player/ast-avm2-core.js
 *
 * Pure-SVG AVM2 Core Constants, EventBus/Maths Bridges, PNG/Image Encoders,
 * Binary ABC Parser, and Web Audio AVM2SoundEngine.
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm().
 */
(function (global) {
  "use strict";

  const SWF_SHARED = global.__AST_SWF_SHARED__ || {};

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_OPS_PER_CALL = 25000000;
  const MAX_OPS_PER_TICK = 50000000;
  const TICK_TIME_BUDGET_MS = 200;
  const BOOT_TIME_BUDGET_MS = 8000;
  const MAX_CALL_DEPTH = 96;
  function _nowMs() { return SWF_SHARED.nowMs ? SWF_SHARED.nowMs() : Date.now(); }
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
    if (SWF_SHARED.decodeBase64ToBytes) return SWF_SHARED.decodeBase64ToBytes(b64);
    if (!b64) return new Uint8Array(0);
    if (typeof atob === "function") {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(0);
  }

  function base64ToUtf8(b64) {
    if (SWF_SHARED.decodeBase64Utf8) return SWF_SHARED.decodeBase64Utf8(b64);
    const bytes = base64ToBytes(b64);
    if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8").decode(bytes);
    let out = "";
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  function bytesToBase64(bytes) {
    if (SWF_SHARED.bytesToBase64) return SWF_SHARED.bytesToBase64(bytes);
    if (!bytes || !bytes.length) return "";
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return typeof btoa === "function" ? btoa(bin) : "";
  }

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

  function decodeSwfAdpcm(bytes, isStereo, sampleCount) {
    if (SWF_SHARED.decodeSwfAdpcm) return SWF_SHARED.decodeSwfAdpcm(bytes, isStereo, sampleCount);
    return [new Float32Array(0)];
  }

  function _extractSwfMp3Payload(bytes, explicitSeek) {
    if (SWF_SHARED.extractSwfMp3Payload) return SWF_SHARED.extractSwfMp3Payload(bytes, explicitSeek);
    const mp3Bytes = bytes.length > 2 ? bytes.slice(2) : bytes.slice();
    const rawSeek = bytes.length >= 2 ? (bytes[0] | (bytes[1] << 8)) : 0;
    const seekSamples = explicitSeek !== undefined && explicitSeek !== null
      ? (Number(explicitSeek) | 0)
      : (rawSeek & 0x8000 ? rawSeek - 0x10000 : rawSeek);
    return { mp3Bytes, seekSamples, sampleRate: 44100, channels: 1, totalSamples: 0, durationMs: 0, frameCount: 0 };
  }

  function _trimAudioBufferForSeek(ctx, audioBuf, seekSamples, expectedSamples) {
    if (SWF_SHARED.trimAudioBufferForSeek) {
      return SWF_SHARED.trimAudioBufferForSeek(ctx, audioBuf, seekSamples, expectedSamples);
    }
    return audioBuf;
  }

  function _scheduleSwfSoundEnvelope(ctx, gainNode, panNode, baseVolume, envPoints, startCtxTime) {
    if (SWF_SHARED.scheduleSwfSoundEnvelope) {
      SWF_SHARED.scheduleSwfSoundEnvelope(ctx, gainNode, panNode, baseVolume, envPoints, startCtxTime);
    }
  }

  function _effectiveStereoGains(tr, masterTr, muted) {
    if (muted) return { left: 0, right: 0, volume: 0, pan: 0 };
    const chVol = tr ? clampNum(tr.volume === undefined ? 1 : tr.volume, 0, 2) : 1;
    const chPan = tr ? clampNum(tr.pan === undefined ? 0 : tr.pan, -1, 1) : 0;
    const mVol = masterTr ? clampNum(masterTr.volume === undefined ? 1 : masterTr.volume, 0, 2) : 1;
    const mPan = masterTr ? clampNum(masterTr.pan === undefined ? 0 : masterTr.pan, -1, 1) : 0;
    const effVol = clampNum(chVol * mVol, 0, 2);
    const effPan = clampNum(chPan + mPan, -1, 1);
    const lGain = effVol * Math.min(1, 1 - effPan);
    const rGain = effVol * Math.min(1, 1 + effPan);
    return { left: lGain, right: rGain, volume: effVol, pan: effPan };
  }

  class AVM2SoundEngine {
    constructor(soundMap) {
      this._defs = Object.assign({}, soundMap || {});
      this._nextDynamicId = 900000;
      this._ctx = null;
      this._decoded = new Map();
      this._decodedPcm = new Map(); // id -> { sampleRate, channels: Float32Array[] } for extract() & headless peaks
      this._mp3InfoCache = new Map();
      this._activeSources = new Set();
      this._activeChannels = new Set();
      this._pendingTimers = new Set();
      this._soundLog = [];
      this._masterTransform = { volume: 1, pan: 0, leftToLeft: 1, leftToRight: 0, rightToLeft: 0, rightToRight: 1 };
      this.muted = false;
    }

    getSoundTransform() {
      return this._masterTransform;
    }

    setSoundTransform(tr) {
      if (!tr) return;
      this._masterTransform = tr;
      this._activeChannels.forEach((ch) => {
        if (ch && typeof ch._syncGainPan === 'function') ch._syncGainPan();
      });
    }

    registerDynamicSound(def, decodedPcm) {
      const id = ++this._nextDynamicId;
      this._defs[id] = def;
      if (decodedPcm) this._decodedPcm.set(id, decodedPcm);
      return id;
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

    _getMp3Info(id) {
      if (this._mp3InfoCache.has(id)) return this._mp3InfoCache.get(id);
      const def = this._defs[id];
      if (!def || def.fmt !== 2 || !def.b64) return null;
      const bytes = base64ToBytes(def.b64);
      const info = _extractSwfMp3Payload(bytes, def.seek);
      this._mp3InfoCache.set(id, info);
      return info;
    }

    getSoundInfo(id) {
      const def = this._defs[id];
      if (!def) {
        return { lengthMs: 0, bytesTotal: 0, sampleRate: 44100, channels: 1, seekSamples: 0 };
      }
      const bytesTotal = def.b64 ? Math.floor((def.b64.length * 3) / 4) : 0;
      const cachedBuf = this._decoded.get(id);
      if (cachedBuf && typeof cachedBuf.duration === 'number') {
        return {
          lengthMs: cachedBuf.duration * 1000,
          bytesTotal,
          sampleRate: cachedBuf.sampleRate || def.rate || 44100,
          channels: cachedBuf.numberOfChannels || (def.st ? 2 : 1),
          seekSamples: Number(def.seek) || 0,
        };
      }
      const cachedPcm = this._decodedPcm.get(id);
      if (cachedPcm && cachedPcm.channels && cachedPcm.channels[0]) {
        const sr = cachedPcm.sampleRate || def.rate || 44100;
        return {
          lengthMs: (cachedPcm.channels[0].length / sr) * 1000,
          bytesTotal,
          sampleRate: sr,
          channels: cachedPcm.channels.length,
          seekSamples: Number(def.seek) || 0,
        };
      }
      if (def.fmt === 2) {
        const info = this._getMp3Info(id);
        const rate = (info && info.sampleRate) || def.rate || 44100;
        const durationMs = (info && info.durationMs > 0)
          ? info.durationMs
          : (def.sc && rate ? (def.sc / rate) * 1000 : 0);
        return {
          lengthMs: durationMs,
          bytesTotal,
          sampleRate: rate,
          channels: (info && info.channels) || (def.st ? 2 : 1),
          seekSamples: info ? info.seekSamples : (Number(def.seek) || 0),
        };
      }
      const rate = def.rate || 22050;
      const ch = def.st ? 2 : 1;
      let samples = def.sc || 0;
      if (!samples && def.b64 && (def.fmt === 0 || def.fmt === 3)) {
        const bps = (def.s16 ? 2 : 1) * ch;
        samples = Math.floor(bytesTotal / bps);
      }
      return {
        lengthMs: rate > 0 ? (samples / rate) * 1000 : 0,
        bytesTotal,
        sampleRate: rate,
        channels: ch,
        seekSamples: 0,
      };
    }

    _decodePcmSync(id) {
      if (this._decodedPcm.has(id)) return this._decodedPcm.get(id);
      const cachedBuf = this._decoded.get(id);
      if (cachedBuf && typeof cachedBuf.getChannelData === 'function') {
        const chs = [];
        for (let c = 0; c < (cachedBuf.numberOfChannels || 1); c++) {
          chs.push(cachedBuf.getChannelData(c));
        }
        const entry = { sampleRate: cachedBuf.sampleRate || 44100, channels: chs };
        this._decodedPcm.set(id, entry);
        return entry;
      }
      const def = this._defs[id];
      if (!def || !def.b64 || def.fmt === 2) return null;
      const bytes = base64ToBytes(def.b64);
      const rate = def.rate || 22050;
      const channels = def.st ? 2 : 1;
      if (def.fmt === 1) {
        const chData = decodeSwfAdpcm(bytes, Boolean(def.st), def.sc);
        if (!chData.length || chData[0].length === 0) return null;
        const entry = { sampleRate: rate, channels: chData };
        this._decodedPcm.set(id, entry);
        return entry;
      }
      // Uncompressed PCM: fmt 0 = big/native endian (Flash spec: 16-bit is BE when fmt===0 in SWF<4, LE for fmt===3)
      const isLittleEndian = def.fmt !== 0;
      const bps = def.s16 ? 2 : 1;
      const frameBytes = bps * channels;
      const frames = Math.floor(bytes.length / frameBytes);
      if (frames <= 0) return null;
      const chData = [];
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      for (let c = 0; c < channels; c++) {
        const dst = new Float32Array(frames);
        for (let i = 0; i < frames; i++) {
          const off = i * frameBytes + c * bps;
          if (def.s16) {
            dst[i] = dv.getInt16(off, isLittleEndian) / 32768;
          } else {
            dst[i] = (bytes[off] - 128) / 128;
          }
        }
        chData.push(dst);
      }
      const entry = { sampleRate: rate, channels: chData };
      this._decodedPcm.set(id, entry);
      return entry;
    }

    _decodeDef(id, ctx) {
      if (this._decoded.has(id)) return this._decoded.get(id);
      const def = this._defs[id];
      if (!def) return null;

      if (def.fmt === 2) {
        if (!def.b64 || !ctx || typeof ctx.decodeAudioData !== 'function') return null;
        const info = this._getMp3Info(id);
        if (!info || info.mp3Bytes.length === 0) return null;
        const ab = info.mp3Bytes.buffer.slice(info.mp3Bytes.byteOffset, info.mp3Bytes.byteOffset + info.mp3Bytes.byteLength);
        const p = ctx
          .decodeAudioData(ab)
          .then((rawBuf) => {
            const buf = _trimAudioBufferForSeek(ctx, rawBuf, info.seekSamples, def.sc);
            this._decoded.set(id, buf);
            if (buf && typeof buf.getChannelData === 'function') {
              const chs = [];
              for (let c = 0; c < (buf.numberOfChannels || 1); c++) chs.push(buf.getChannelData(c));
              this._decodedPcm.set(id, { sampleRate: buf.sampleRate || info.sampleRate, channels: chs });
            }
            return buf;
          })
          .catch(() => null);
        this._decoded.set(id, p);
        return p;
      }

      const pcm = this._decodePcmSync(id);
      if (!pcm || !pcm.channels.length || pcm.channels[0].length === 0) return null;
      if (!ctx || typeof ctx.createBuffer !== 'function') return null;
      const buf = ctx.createBuffer(pcm.channels.length, pcm.channels[0].length, pcm.sampleRate);
      for (let c = 0; c < pcm.channels.length; c++) {
        if (typeof buf.copyToChannel === 'function') buf.copyToChannel(pcm.channels[c], c);
        else buf.getChannelData(c).set(pcm.channels[c]);
      }
      this._decoded.set(id, buf);
      return buf;
    }

    extractPcm(id, targetByteArray, lengthSamples, startPosition) {
      if (!targetByteArray || typeof targetByteArray.writeFloat !== 'function') return 0;
      const req = Math.max(0, Math.min(44100 * 30, Math.floor(Number(lengthSamples) || 0)));
      if (req <= 0) return 0;
      const pcm = this._decodePcmSync(id);
      if (!pcm || !pcm.channels.length || pcm.channels[0].length === 0) return 0;
      const srcRate = pcm.sampleRate || 44100;
      const leftCh = pcm.channels[0];
      const rightCh = pcm.channels[1] || leftCh;
      const totalOutSamples = Math.floor((leftCh.length * 44100) / srcRate);
      const start = Math.max(0, Math.floor(Number(startPosition) || 0));
      if (start >= totalOutSamples) return 0;
      const count = Math.min(req, totalOutSamples - start);
      const ratio = srcRate / 44100;
      for (let i = 0; i < count; i++) {
        const fIdx = (start + i) * ratio;
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(leftCh.length - 1, i0 + 1);
        const frac = fIdx - i0;
        const sL = leftCh[i0] + (leftCh[i1] - leftCh[i0]) * frac;
        const sR = rightCh[i0] + (rightCh[i1] - rightCh[i0]) * frac;
        targetByteArray.writeFloat(sL);
        targetByteArray.writeFloat(sR);
      }
      return count;
    }

    computeSpectrum(outputByteArray, fftMode, stretchFactor) {
      if (!outputByteArray || typeof outputByteArray.writeFloat !== 'function') return;
      const stretch = Math.max(0, Math.min(8, Math.floor(Number(stretchFactor) || 0)));
      const step = 1 << stretch;
      const left = new Float32Array(256);
      const right = new Float32Array(256);

      this._activeChannels.forEach((ch) => {
        if (!ch || ch._stopped) return;
        const pcm = ch._pcm || this._decodePcmSync(ch.soundId);
        if (!pcm || !pcm.channels.length || pcm.channels[0].length === 0) return;
        const posMs = ch.getPosition();
        const sr = pcm.sampleRate || 44100;
        const baseIdx = Math.floor((posMs / 1000) * sr);
        const lBuf = pcm.channels[0];
        const rBuf = pcm.channels[1] || lBuf;
        const gains = _effectiveStereoGains(ch._transform, this._masterTransform, this.muted);
        for (let i = 0; i < 256; i++) {
          const idx = baseIdx + i * step;
          if (idx >= 0 && idx < lBuf.length) {
            left[i] += lBuf[idx] * gains.left;
            right[i] += rBuf[idx] * gains.right;
          }
        }
      });

      if (fftMode) {
        // Compact 256-bin real-input DFT magnitude (normalized 0..1)
        const magL = new Float32Array(256);
        const magR = new Float32Array(256);
        const twoPiOverN = (Math.PI * 2) / 256;
        for (let k = 0; k < 128; k++) {
          let reL = 0, imL = 0, reR = 0, imR = 0;
          const angStep = twoPiOverN * k;
          for (let n = 0; n < 256; n += 2) {
            const ang = angStep * n;
            const c = Math.cos(ang);
            const s = Math.sin(ang);
            reL += left[n] * c; imL -= left[n] * s;
            reR += right[n] * c; imR -= right[n] * s;
          }
          const mL = Math.min(1, Math.hypot(reL, imL) / 64);
          const mR = Math.min(1, Math.hypot(reR, imR) / 64);
          magL[k * 2] = mL; magL[k * 2 + 1] = mL;
          magR[k * 2] = mR; magR[k * 2 + 1] = mR;
        }
        left.set(magL);
        right.set(magR);
      }

      outputByteArray.clear();
      for (let i = 0; i < 256; i++) outputByteArray.writeFloat(clampNum(left[i], -1, 1));
      for (let i = 0; i < 256; i++) outputByteArray.writeFloat(clampNum(right[i], -1, 1));
      outputByteArray.position = 0;
    }

    step(dtMs) {
      if (this._pendingTimers.size === 0) return;
      const stepMs = Math.max(0, Number(dtMs) || 0);
      this._pendingTimers.forEach((timer) => {
        timer.elapsed += stepMs;
        if (timer.elapsed >= timer.delayMs) {
          this._pendingTimers.delete(timer);
          timer.fire();
        }
      });
    }

    playSound(id, startTimeMs, loops, soundTransform, onComplete, extraOpts) {
      const numId = Number(id) || 0;
      const def = this._defs[numId];
      const opts = extraOpts || {};
      const tr = soundTransform || { volume: 1, pan: 0, leftToLeft: 1, leftToRight: 0, rightToLeft: 0, rightToRight: 1 };
      const rawLoops = Math.max(0, Math.floor(Number(loops) || 0));
      const playCount = rawLoops <= 1 ? 1 : rawLoops; // Flash spec: loops 0 or 1 both play once!
      const isInfiniteLoop = playCount >= 1000;
      const startMs = Math.max(0, Number(startTimeMs) || (opts.inPt ? (opts.inPt / 44100) * 1000 : 0));
      const endMsLimit = opts.outPt ? (opts.outPt / 44100) * 1000 : 0;

      if (opts.noMult) {
        for (const ch of this._activeChannels) {
          if (ch.soundId === numId && !ch._stopped) return ch;
        }
      }

      const info = this.getSoundInfo(numId);
      const entry = {
        id: numId,
        startTime: startMs,
        loops: rawLoops,
        volume: clampNum(tr.volume === undefined ? 1 : tr.volume, 0, 2),
        pan: clampNum(tr.pan === undefined ? 0 : tr.pan, -1, 1),
        t: Date.now(),
      };
      this._soundLog.push(entry);
      if (this._soundLog.length > 128) this._soundLog.shift();

      let activeSrc = null;
      let gainNode = null;
      let panNode = null;
      let completeFired = false;
      let timerRec = null;
      let startedCtxTime = -1;
      let startedWallMs = _nowMs();
      let durationMs = info.lengthMs || 0;
      let frozenPosMs = startMs;

      const cancelTimer = () => {
        if (timerRec) {
          this._pendingTimers.delete(timerRec);
          timerRec = null;
        }
      };

      const fireCompleteOnce = () => {
        if (completeFired) return;
        completeFired = true;
        cancelTimer();
        handle._stopped = true;
        frozenPosMs = durationMs > 0 ? durationMs : frozenPosMs;
        this._activeChannels.delete(handle);
        if (typeof onComplete === 'function') onComplete();
      };

      const armFallbackTimer = (ms) => {
        if (completeFired || isInfiniteLoop) return;
        cancelTimer();
        timerRec = {
          elapsed: 0,
          delayMs: Math.max(40, Math.min(30000, Math.round(ms))),
          fire: fireCompleteOnce,
        };
        this._pendingTimers.add(timerRec);
      };

      const handle = {
        soundId: numId,
        _stopped: false,
        _transform: tr,
        _pcm: this._decodePcmSync(numId),
        _syncGainPan: () => {
          const gains = _effectiveStereoGains(handle._transform, this._masterTransform, this.muted);
          if (gainNode && gainNode.gain) gainNode.gain.value = gains.volume;
          if (panNode && panNode.pan) panNode.pan.value = gains.pan;
        },
        getPosition: () => {
          if (handle._stopped) return frozenPosMs;
          const elapsedMs = (startedCtxTime >= 0 && this._ctx && this._ctx.state === 'running')
            ? Math.max(0, (this._ctx.currentTime - startedCtxTime) * 1000)
            : Math.max(0, _nowMs() - startedWallMs);
          const rawPos = startMs + elapsedMs;
          if (durationMs > 0) {
            if (playCount > 1) return rawPos % durationMs;
            return Math.min(durationMs, rawPos);
          }
          return rawPos;
        },
        getPeaks: () => {
          if (handle._stopped || this.muted) return { left: 0, right: 0 };
          const pcm = handle._pcm || this._decodePcmSync(numId);
          if (!pcm || !pcm.channels.length || pcm.channels[0].length === 0) return { left: 0, right: 0 };
          const sr = pcm.sampleRate || 44100;
          const idx0 = Math.max(0, Math.floor((handle.getPosition() / 1000) * sr));
          const win = Math.min(256, pcm.channels[0].length - idx0);
          if (win <= 0) return { left: 0, right: 0 };
          const lBuf = pcm.channels[0];
          const rBuf = pcm.channels[1] || lBuf;
          let maxL = 0, maxR = 0;
          for (let i = 0; i < win; i++) {
            const aL = Math.abs(lBuf[idx0 + i]);
            const aR = Math.abs(rBuf[idx0 + i]);
            if (aL > maxL) maxL = aL;
            if (aR > maxR) maxR = aR;
          }
          const gains = _effectiveStereoGains(handle._transform, this._masterTransform, this.muted);
          return {
            left: clampNum(maxL * gains.left, 0, 1),
            right: clampNum(maxR * gains.right, 0, 1),
          };
        },
        stop: () => {
          if (handle._stopped) return;
          frozenPosMs = handle.getPosition();
          handle._stopped = true;
          cancelTimer();
          this._activeChannels.delete(handle);
          if (activeSrc) {
            try { activeSrc.stop(); } catch (_) {}
            this._activeSources.delete(activeSrc);
            activeSrc = null;
          }
        },
        setTransform: (nextTr) => {
          if (!nextTr) return;
          handle._transform = nextTr;
          handle._syncGainPan();
        },
      };

      this._activeChannels.add(handle);

      if (!def) {
        if (!isInfiniteLoop) armFallbackTimer(Math.max(80, durationMs));
        return handle;
      }

      const ctx = this._ensureCtx();
      if (!ctx || this.muted) {
        if (!isInfiniteLoop) {
          const singleDur = Math.max(80, (endMsLimit > startMs ? endMsLimit : durationMs) - startMs);
          armFallbackTimer(singleDur * Math.min(playCount, 8));
        }
        return handle;
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { ctx.resume(); } catch (_) {}
      }

      if (def.lifted && !def.b64) {
        const synth = global.ASTAudioSynth || (typeof window !== 'undefined' ? window.ASTAudioSynth : null);
        const gains = _effectiveStereoGains(handle._transform, this._masterTransform, this.muted);
        const durMs = synth && typeof synth.playSpec === 'function'
          ? synth.playSpec(ctx, def.lifted, { volume: gains.volume, pan: gains.pan })
          : Math.max(120, durationMs);
        durationMs = durMs || durationMs;
        if (!isInfiniteLoop) armFallbackTimer(Math.max(60, durationMs));
        return handle;
      }

      const startBuffer = (audioBuf) => {
        if (!audioBuf || handle._stopped) return;
        durationMs = audioBuf.duration * 1000;
        if (!handle._pcm && typeof audioBuf.getChannelData === 'function') {
          const chs = [];
          for (let c = 0; c < (audioBuf.numberOfChannels || 1); c++) chs.push(audioBuf.getChannelData(c));
          handle._pcm = { sampleRate: audioBuf.sampleRate || 44100, channels: chs };
        }
        try {
          const src = ctx.createBufferSource();
          src.buffer = audioBuf;
          src.loop = playCount > 1;
          const effEndSec = endMsLimit > startMs ? Math.min(audioBuf.duration, endMsLimit / 1000) : audioBuf.duration;
          const offsetSec = Math.min(Math.max(0, startMs / 1000), Math.max(0, effEndSec - 0.001));
          if (src.loop) {
            src.loopStart = offsetSec;
            src.loopEnd = effEndSec;
          }
          gainNode = ctx.createGain();
          const gains = _effectiveStereoGains(handle._transform, this._masterTransform, this.muted);
          gainNode.gain.value = gains.volume;
          if (typeof ctx.createStereoPanner === 'function') {
            panNode = ctx.createStereoPanner();
            panNode.pan.value = gains.pan;
            src.connect(panNode);
            panNode.connect(gainNode);
          } else {
            src.connect(gainNode);
          }
          gainNode.connect(ctx.destination);
          if (Array.isArray(opts.env) && opts.env.length > 0) {
            _scheduleSwfSoundEnvelope(ctx, gainNode, panNode, gains.volume, opts.env, ctx.currentTime || 0);
          }
          src.onended = () => {
            this._activeSources.delete(src);
            if (!handle._stopped) fireCompleteOnce();
          };
          this._activeSources.add(src);
          activeSrc = src;
          startedCtxTime = ctx.currentTime || 0;
          startedWallMs = _nowMs();

          const singleSpanSec = Math.max(0.01, effEndSec - offsetSec);
          if (isInfiniteLoop) {
            src.start(0, offsetSec);
          } else if (playCount > 1) {
            const totalSec = singleSpanSec * playCount;
            src.start(0, offsetSec, totalSec);
            armFallbackTimer(totalSec * 1000 + 200);
          } else if (endMsLimit > startMs) {
            src.start(0, offsetSec, singleSpanSec);
            armFallbackTimer(singleSpanSec * 1000 + 200);
          } else {
            src.start(0, offsetSec);
            armFallbackTimer(singleSpanSec * 1000 + 200);
          }
        } catch (_) {
          if (!isInfiniteLoop) armFallbackTimer(Math.max(80, durationMs));
        }
      };

      const decoded = this._decodeDef(numId, ctx);
      if (decoded && typeof decoded.then === 'function') {
        if (!isInfiniteLoop) armFallbackTimer(Math.max(250, durationMs * Math.min(playCount, 8) + 250));
        decoded.then(startBuffer);
      } else if (decoded) {
        startBuffer(decoded);
      } else if (!isInfiniteLoop) {
        armFallbackTimer(Math.max(80, durationMs));
      }
      return handle;
    }

    stopSound(id) {
      const numId = Number(id) || 0;
      Array.from(this._activeChannels).forEach((ch) => {
        if (ch && ch.soundId === numId) ch.stop();
      });
    }

    playTimelineEvent(ev, resolveClassId) {
      if (!ev) return null;
      let sid = Number(ev.id) || 0;
      if (!sid && ev.cls && typeof resolveClassId === 'function') {
        sid = Number(resolveClassId(ev.cls)) || 0;
      }
      if (!sid) return null;
      if (ev.stop) {
        this.stopSound(sid);
        return null;
      }
      const startMs = ev.inPt ? (ev.inPt / 44100) * 1000 : 0;
      return this.playSound(sid, startMs, ev.loops || 1, null, null, {
        noMult: Boolean(ev.noMult),
        inPt: ev.inPt,
        outPt: ev.outPt,
        env: ev.env,
      });
    }

    stopAll() {
      Array.from(this._activeChannels).forEach((ch) => {
        if (ch && typeof ch.stop === 'function') ch.stop();
      });
      this._activeChannels.clear();
      this._activeSources.forEach((src) => {
        try { src.stop(); } catch (_) {}
      });
      this._activeSources.clear();
      this._pendingTimers.clear();
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Pure-SVG Flash Package Shims (flash.events / display / geom / filters / text / media / utils)
  // ---------------------------------------------------------------------------
  const BaseEvent = resolveBaseEvent();
  const BaseDispatcher = resolveBaseDispatcher();

  const NS = global.__AST_AVM2__ || {};
  Object.assign(NS, {
    SVG_NS,
    MAX_OPS_PER_CALL,
    MAX_OPS_PER_TICK,
    TICK_TIME_BUDGET_MS,
    BOOT_TIME_BUDGET_MS,
    MAX_CALL_DEPTH,
    _nowMs,
    SAFE_DATA_IMAGE_RE,
    _EMPTY_ARGS,
    AVM2ThrownValue,
    getEventBus,
    getMathsEngine,
    _as3ChainScratch,
    _as3GtScratch,
    _as3BoundsScratchA,
    _as3BoundsScratchB,
    FallbackEvent,
    FallbackEventDispatcher,
    resolveBaseEvent,
    resolveBaseDispatcher,
    BaseEvent,
    BaseDispatcher,
    createTraitRegistry,
    base64ToBytes,
    base64ToUtf8,
    bytesToBase64,
    pngCrc32,
    encodeRgbaToPngDataUrl,
    sniffImageBytes,
    hexFromRgbInt,
    clampNum,
    fmtN,
    AbcReader,
    parseTraits,
    resolveConstantValue,
    parseAbcFile,
    decodeSwfAdpcm,
    AVM2SoundEngine,
  });
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
