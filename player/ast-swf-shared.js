/**
 * static/player/ast-swf-shared.js
 *
 * St Joseph's AST Vector Media Player — Shared SWF Runtime Utilities
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Shared zero-dependency helpers consumed by both the pure-SVG AVM1 and AVM2
 * micro-VMs (base64 codecs, SWF IMA ADPCM audio decoding, SVG blend-mode &
 * <clipPath> geometry utilities, Flash keycode mapping, and prototype mixins).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function countSubtreeElements(el) {
    if (!el) return 0;
    const kids = el.children || el.childNodes;
    if (!kids || !kids.length) return 1;
    let total = 1;
    for (let i = 0; i < kids.length; i++) {
      total += countSubtreeElements(kids[i]);
    }
    return total;
  }

  function decodeBase64ToBytes(b64) {
    if (!b64 || typeof b64 !== 'string') return new Uint8Array(0);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      const buf = Buffer.from(b64, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(0);
  }

  function decodeBase64Utf8(b64) {
    const bytes = decodeBase64ToBytes(b64);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  function decodeBase64Json(b64) {
    const text = decodeBase64Utf8(b64);
    return JSON.parse(text);
  }

  function bytesToBase64(bytes) {
    if (!bytes || bytes.length === 0) return '';
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    }
    if (typeof btoa === 'function') {
      let s = '';
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return btoa(s);
    }
    const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i];
      const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      out += alpha[b0 >> 2] + alpha[((b0 & 3) << 4) | (b1 >> 4)]
        + (i + 1 < bytes.length ? alpha[((b1 & 15) << 2) | (b2 >> 6)] : '=')
        + (i + 2 < bytes.length ? alpha[b2 & 63] : '=');
    }
    return out;
  }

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
    if (!bytes || bytes.length * 8 < 24) return [new Float32Array(0)];
    let bitPos = 0;
    const totalBits = bytes.length * 8;
    const readBits = (n) => {
      let v = 0;
      for (let i = 0; i < n; i++) {
        if (bitPos >= totalBits) return v << (n - i);
        const bp = bitPos++;
        v = (v << 1) | ((bytes[bp >> 3] >> (7 - (bp & 7))) & 1);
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
    const signMask = 1 << (codeSize - 1);
    const magMask = signMask - 1;
    const maxSamples = sampleCount
      ? Math.min(Math.max(1, sampleCount), 44100 * 30)
      : 44100 * 30;
    const out = channels === 2 ? [[], []] : [[]];
    let outCount = 0;

    while (outCount < maxSamples && bitPos + channels * 22 <= totalBits) {
      const pred = new Int32Array(channels);
      const stepIdx = new Int32Array(channels);
      for (let c = 0; c < channels; c++) {
        let p = readBits(16);
        if (p & 0x8000) p -= 0x10000;
        pred[c] = p;
        stepIdx[c] = Math.max(0, Math.min(88, readBits(6)));
        out[c].push(p / 32768);
      }
      outCount++;
      for (let s = 1; s < 4096 && outCount < maxSamples && bitPos + channels * codeSize <= totalBits; s++) {
        for (let c = 0; c < channels; c++) {
          const delta = readBits(codeSize);
          const step = ADPCM_STEP_TABLE[stepIdx[c]];
          let diff = step >> (codeSize - 1);
          for (let b = 0; b < codeSize - 1; b++) {
            if (delta & (1 << b)) diff += step >> (codeSize - 2 - b);
          }
          let nextVal = (delta & signMask) ? (pred[c] - diff) : (pred[c] + diff);
          if (nextVal < -32768) nextVal = -32768;
          else if (nextVal > 32767) nextVal = 32767;
          pred[c] = nextVal;
          let nextIdx = stepIdx[c] + idxTable[delta & magMask];
          if (nextIdx < 0) nextIdx = 0;
          else if (nextIdx > 88) nextIdx = 88;
          stepIdx[c] = nextIdx;
          out[c].push(nextVal / 32768);
        }
        outCount++;
      }
    }
    return out.map((arr) => Float32Array.from(arr));
  }

  function normalizeBlendModeName(bm) {
    if (bm === undefined || bm === null || bm === '') return 'normal';
    if (typeof bm === 'number') {
      switch (bm | 0) {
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
    const s = String(bm).trim().toLowerCase();
    return s || 'normal';
  }

  function blendModeToCss(bm) {
    switch (normalizeBlendModeName(bm)) {
      case 'multiply': return 'multiply';
      case 'screen': return 'screen';
      case 'lighten': return 'lighten';
      case 'darken': return 'darken';
      case 'difference': return 'difference';
      case 'add': return 'plus-lighter';
      case 'subtract': return 'difference';
      case 'invert': return 'exclusion';
      case 'overlay': return 'overlay';
      case 'hardlight': return 'hard-light';
      default: return '';
    }
  }

  function applyBlendMode(el, bm) {
    if (!el || !el.style) return;
    const css = blendModeToCss(bm);
    if (css) {
      el.style.mixBlendMode = css;
      if (el.setAttribute) el.setAttribute('data-swf-blend', normalizeBlendModeName(bm));
    } else {
      el.style.mixBlendMode = '';
      if (el.removeAttribute) el.removeAttribute('data-swf-blend');
    }
  }

  function populateClipPathFromSvg(clipPathEl, sourceEl, rootTransformStr, skipRootTransform) {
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

  const CODE_TO_FLASH_KEY = {
    ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
    Space: 32, Enter: 13, NumpadEnter: 13, Escape: 27, Tab: 9,
    Backspace: 8, Delete: 46, Insert: 45, Home: 36, End: 35,
    PageUp: 33, PageDown: 34, ShiftLeft: 16, ShiftRight: 16,
    ControlLeft: 17, ControlRight: 17, AltLeft: 18, AltRight: 18,
    CapsLock: 20, Minus: 189, Equal: 187, BracketLeft: 219, BracketRight: 221,
    Backslash: 220, Semicolon: 186, Quote: 222, Comma: 188, Period: 190,
    Slash: 191, Backquote: 192,
    Numpad0: 96, Numpad1: 97, Numpad2: 98, Numpad3: 99, Numpad4: 100,
    Numpad5: 101, Numpad6: 102, Numpad7: 103, Numpad8: 104, Numpad9: 105,
    NumpadMultiply: 106, NumpadAdd: 107, NumpadSubtract: 109,
    NumpadDecimal: 110, NumpadDivide: 111,
    F1: 112, F2: 113, F3: 114, F4: 115, F5: 116, F6: 117,
    F7: 118, F8: 119, F9: 120, F10: 121, F11: 122, F12: 123,
  };

  function mapEventKeyToFlashCode(e) {
    if (!e) return 0;
    const code = e.code || '';
    if (code && CODE_TO_FLASH_KEY[code]) return CODE_TO_FLASH_KEY[code];
    if (code && code.startsWith('Key') && code.length === 4) return code.charCodeAt(3);
    if (code && code.startsWith('Digit') && code.length === 6) return code.charCodeAt(5);
    const key = e.key || '';
    if (key === 'ArrowLeft' || key === 'Left') return 37;
    if (key === 'ArrowUp' || key === 'Up') return 38;
    if (key === 'ArrowRight' || key === 'Right') return 39;
    if (key === 'ArrowDown' || key === 'Down') return 40;
    if (key === ' ' || key === 'Spacebar') return 32;
    if (key === 'Enter') return 13;
    if (key === 'Escape' || key === 'Esc') return 27;
    if (key === 'Shift') return 16;
    if (key === 'Control') return 17;
    if (key === 'Tab') return 9;
    if (key === 'Backspace') return 8;
    if (key.length === 1) return key.toUpperCase().charCodeAt(0);
    return e.keyCode || e.which || 0;
  }

  function installPrototypeMethods(targetProto, MixinClass) {
    if (!targetProto || !MixinClass || !MixinClass.prototype) return;
    const descs = Object.getOwnPropertyDescriptors(MixinClass.prototype);
    const keys = Object.keys(descs);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === 'constructor') continue;
      Object.defineProperty(targetProto, k, descs[k]);
    }
  }

  const shared = {
    SVG_NS,
    nowMs,
    countSubtreeElements,
    decodeBase64ToBytes,
    decodeBase64Utf8,
    decodeBase64Json,
    bytesToBase64,
    ADPCM_STEP_TABLE,
    decodeSwfAdpcm,
    normalizeBlendModeName,
    blendModeToCss,
    applyBlendMode,
    populateClipPathFromSvg,
    CODE_TO_FLASH_KEY,
    mapEventKeyToFlashCode,
    installPrototypeMethods,
  };

  global.__AST_SWF_SHARED__ = shared;
  if (typeof window !== 'undefined') {
    window.__AST_SWF_SHARED__ = shared;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = shared;
  }
})(typeof window !== 'undefined' ? window : globalThis);
