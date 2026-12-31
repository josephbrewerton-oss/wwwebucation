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

  function isGzipSwfPayload(raw) {
    return typeof raw === 'string' && raw.startsWith('gz:');
  }

  function decodeUtf8Bytes(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  function decompressGzipBytesSync(bytes) {
    if (!bytes || bytes.length === 0) return new Uint8Array(0);
    if (typeof require === 'function') {
      try {
        const zlib = require('node:zlib');
        const out = zlib.gunzipSync(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
        return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
      } catch (_) {}
    }
    return null;
  }

  async function decompressGzipBytesAsync(bytes) {
    const syncOut = decompressGzipBytesSync(bytes);
    if (syncOut) return syncOut;
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();
      const chunks = [];
      let totalLen = 0;
      const writePromise = writer.write(bytes).then(() => writer.close()).catch(() => {});
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          chunks.push(value);
          totalLen += value.byteLength;
        }
      }
      await writePromise;
      const out = new Uint8Array(totalLen);
      let off = 0;
      for (let i = 0; i < chunks.length; i++) {
        out.set(chunks[i], off);
        off += chunks[i].byteLength;
      }
      return out;
    }
    throw new Error('[AST SWF] Gzip decompression unavailable in this runtime.');
  }

  function decodeBase64Utf8(b64) {
    const bytes = decodeBase64ToBytes(b64);
    return decodeUtf8Bytes(bytes);
  }

  function decodeSwfVmProgramSync(raw) {
    if (raw && typeof raw === 'object') return raw;
    if (typeof raw !== 'string' || !raw) return {};
    if (raw.startsWith('gz:')) {
      const gzBytes = decodeBase64ToBytes(raw.slice(3));
      const inflated = decompressGzipBytesSync(gzBytes);
      if (!inflated) {
        throw new Error('[AST SWF] Synchronous gunzip unavailable in browser; use decodeSwfVmProgramAsync().');
      }
      return JSON.parse(decodeUtf8Bytes(inflated));
    }
    return JSON.parse(decodeBase64Utf8(raw));
  }

  async function decodeSwfVmProgramAsync(raw) {
    if (raw && typeof raw === 'object') return raw;
    if (typeof raw !== 'string' || !raw) return {};
    if (raw.startsWith('gz:')) {
      const gzBytes = decodeBase64ToBytes(raw.slice(3));
      const inflated = await decompressGzipBytesAsync(gzBytes);
      return JSON.parse(decodeUtf8Bytes(inflated));
    }
    return JSON.parse(decodeBase64Utf8(raw));
  }

  function decodeBase64Json(b64) {
    return decodeSwfVmProgramSync(b64);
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

  // MPEG-1 / MPEG-2 / MPEG-2.5 Layer III header tables for SWF MP3 framing & duration analysis
  const MP3_BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  const MP3_BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  const MP3_RATES_V1 = [44100, 48000, 32000, 0];
  const MP3_RATES_V2 = [22050, 24000, 16000, 0];
  const MP3_RATES_V25 = [11025, 12000, 8000, 0];

  function parseMpegAudioFrameHeader(bytes, offset) {
    if (!bytes || offset + 4 > bytes.length) return null;
    if (bytes[offset] !== 0xff || (bytes[offset + 1] & 0xe0) !== 0xe0) return null;
    const versionBits = (bytes[offset + 1] >>> 3) & 0x03; // 0=2.5, 1=res, 2=2, 3=1
    const layerBits = (bytes[offset + 1] >>> 1) & 0x03;   // 1=Layer III
    const bitrateIdx = (bytes[offset + 2] >>> 4) & 0x0f;
    const rateIdx = (bytes[offset + 2] >>> 2) & 0x03;
    const padding = (bytes[offset + 2] >>> 1) & 0x01;
    const channelMode = (bytes[offset + 3] >>> 6) & 0x03; // 3=mono, 0..2=stereo
    if (versionBits === 1 || layerBits !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || rateIdx === 3) {
      return null;
    }
    const isV1 = versionBits === 3;
    const bitrateKbps = isV1 ? MP3_BITRATES_V1_L3[bitrateIdx] : MP3_BITRATES_V2_L3[bitrateIdx];
    const sampleRate = versionBits === 3
      ? MP3_RATES_V1[rateIdx]
      : (versionBits === 2 ? MP3_RATES_V2[rateIdx] : MP3_RATES_V25[rateIdx]);
    if (!bitrateKbps || !sampleRate) return null;
    const samplesPerFrame = isV1 ? 1152 : 576;
    const frameBytes = Math.floor(((isV1 ? 144000 : 72000) * bitrateKbps) / sampleRate) + padding;
    if (frameBytes < 4) return null;
    return {
      versionBits,
      bitrateKbps,
      sampleRate,
      channels: channelMode === 3 ? 1 : 2,
      samplesPerFrame,
      frameBytes,
    };
  }

  /**
   * Strips SWF's 2-byte signed SeekSamples prefix (when present), locates the first
   * valid MPEG Layer III sync header, and scans frame headers to compute exact stream
   * metadata (sampleRate, channels, totalSamples, durationMs, frameCount).
   */
  function extractSwfMp3Payload(bytes, explicitSeek) {
    if (!bytes || bytes.length === 0) {
      return {
        mp3Bytes: new Uint8Array(0),
        seekSamples: 0,
        sampleRate: 44100,
        channels: 1,
        totalSamples: 0,
        durationMs: 0,
        frameCount: 0,
      };
    }

    let seekSamples = 0;
    let scanStart = 0;
    const hasRawSyncAt0 = parseMpegAudioFrameHeader(bytes, 0) !== null;
    if (explicitSeek !== undefined && explicitSeek !== null && hasRawSyncAt0) {
      seekSamples = Number(explicitSeek) | 0;
      scanStart = 0;
    } else if (bytes.length >= 2) {
      const rawSeek = bytes[0] | (bytes[1] << 8);
      seekSamples = explicitSeek !== undefined && explicitSeek !== null
        ? (Number(explicitSeek) | 0)
        : (rawSeek & 0x8000 ? rawSeek - 0x10000 : rawSeek);
      scanStart = 2;
    }

    // Locate first valid MPEG Layer III frame header (handles optional ID3 or padding bytes)
    let firstSync = -1;
    const maxScan = Math.min(bytes.length - 4, scanStart + 4096);
    for (let i = scanStart; i <= maxScan; i++) {
      const hdr = parseMpegAudioFrameHeader(bytes, i);
      if (hdr) {
        // Confirm next frame header if stream contains >= 2 frames for high-confidence sync
        if (i + hdr.frameBytes + 4 <= bytes.length) {
          if (parseMpegAudioFrameHeader(bytes, i + hdr.frameBytes)) {
            firstSync = i;
            break;
          }
        } else if (firstSync < 0) {
          firstSync = i;
        }
      }
    }
    if (firstSync < 0) firstSync = scanStart;

    const mp3Bytes = bytes.slice(firstSync);
    let pos = 0;
    let frameCount = 0;
    let totalSamples = 0;
    let sampleRate = 44100;
    let channels = 1;
    while (pos + 4 <= mp3Bytes.length && frameCount < 200000) {
      const hdr = parseMpegAudioFrameHeader(mp3Bytes, pos);
      if (!hdr) {
        pos++;
        continue;
      }
      if (frameCount === 0) {
        sampleRate = hdr.sampleRate;
        channels = hdr.channels;
      }
      frameCount++;
      totalSamples += hdr.samplesPerFrame;
      pos += hdr.frameBytes;
    }
    const effectiveSamples = Math.max(0, totalSamples - Math.max(0, seekSamples));
    const durationMs = sampleRate > 0 ? (effectiveSamples / sampleRate) * 1000 : 0;

    return {
      mp3Bytes,
      seekSamples,
      sampleRate,
      channels,
      totalSamples: effectiveSamples,
      durationMs,
      frameCount,
    };
  }

  /**
   * Trims leading MP3 encoder delay (seekSamples) and trailing padding (expectedSamples)
   * from a decoded Web Audio AudioBuffer for gapless SWF sound loops.
   */
  function trimAudioBufferForSeek(ctx, audioBuf, seekSamples, expectedSamples) {
    if (!ctx || !audioBuf || typeof ctx.createBuffer !== 'function') return audioBuf;
    const len = audioBuf.length | 0;
    if (len <= 0) return audioBuf;
    const trimStart = Math.max(0, Math.min(len - 1, Math.floor(Number(seekSamples) || 0)));
    const exp = Math.floor(Number(expectedSamples) || 0);
    const avail = len - trimStart;
    const outLen = exp > 0 && exp < avail ? exp : avail;
    if (trimStart === 0 && outLen === len) return audioBuf;
    if (outLen <= 0) return audioBuf;
    try {
      const chCount = audioBuf.numberOfChannels || 1;
      const trimmed = ctx.createBuffer(chCount, outLen, audioBuf.sampleRate);
      for (let c = 0; c < chCount; c++) {
        const srcCh = audioBuf.getChannelData(c);
        const dstCh = trimmed.getChannelData(c);
        dstCh.set(srcCh.subarray(trimStart, trimStart + outLen));
      }
      return trimmed;
    } catch (_) {
      return audioBuf;
    }
  }

  /**
   * Schedules SWF SOUNDINFO volume envelope points ([pos44k, left0_32768, right0_32768])
   * onto a Web Audio GainNode (and optional StereoPannerNode).
   */
  function scheduleSwfSoundEnvelope(ctx, gainNode, panNode, baseVolume, envPoints, startCtxTime) {
    if (!ctx || !gainNode || !Array.isArray(envPoints) || envPoints.length === 0) return;
    const t0 = startCtxTime !== undefined ? startCtxTime : (ctx.currentTime || 0);
    const param = gainNode.gain;
    if (!param || typeof param.setValueAtTime !== 'function') return;
    for (let i = 0; i < envPoints.length; i++) {
      const pt = envPoints[i];
      if (!Array.isArray(pt) || pt.length < 3) continue;
      const dtSec = Math.max(0, (Number(pt[0]) || 0) / 44100);
      const l = Math.max(0, Math.min(1, (Number(pt[1]) || 0) / 32768));
      const r = Math.max(0, Math.min(1, (Number(pt[2]) || 0) / 32768));
      const avgGain = Math.max(0, Math.min(2, ((l + r) * 0.5) * baseVolume));
      const atTime = t0 + dtSec;
      try {
        if (i === 0) param.setValueAtTime(avgGain, atTime);
        else if (typeof param.linearRampToValueAtTime === 'function') param.linearRampToValueAtTime(avgGain, atTime);
        else param.setValueAtTime(avgGain, atTime);
        if (panNode && panNode.pan && typeof panNode.pan.setValueAtTime === 'function') {
          const sum = l + r;
          const panVal = sum > 1e-6 ? Math.max(-1, Math.min(1, (r - l) / sum)) : 0;
          if (i === 0) panNode.pan.setValueAtTime(panVal, atTime);
          else if (typeof panNode.pan.linearRampToValueAtTime === 'function') panNode.pan.linearRampToValueAtTime(panVal, atTime);
        }
      } catch (_) {}
    }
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

  const KEY_NAME_TO_FLASH_KEY = {
    ArrowLeft: 37, Left: 37, ArrowUp: 38, Up: 38,
    ArrowRight: 39, Right: 39, ArrowDown: 40, Down: 40,
    ' ': 32, Spacebar: 32, Enter: 13, Escape: 27, Esc: 27,
    Shift: 16, Control: 17, Alt: 18, Tab: 9, Backspace: 8,
    Delete: 46, Del: 46, Insert: 45, Home: 36, End: 35,
    PageUp: 33, PageDown: 34, CapsLock: 20,
    '-': 189, '_': 189, '=': 187, '+': 187,
    '[': 219, '{': 219, ']': 221, '}': 221,
    '\\': 220, '|': 220, ';': 186, ':': 186,
    "'": 222, '"': 222, ',': 188, '<': 188,
    '.': 190, '>': 190, '/': 191, '?': 191,
    '`': 192, '~': 192,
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
    if (key && KEY_NAME_TO_FLASH_KEY[key]) return KEY_NAME_TO_FLASH_KEY[key];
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

  // --- Pure-JS Zero-Reflow Exact SVG Vector Hit-Testing (works on <defs>, display:none, Drawing API & Node) ---
  const _EMPTY_F64 = new Float64Array(0);
  const _EMPTY_HIT_PATH = { minX: 0, minY: 0, maxX: 0, maxY: 0, fillSegs: _EMPTY_F64, strokeSegs: _EMPTY_F64 };

  function compileSvgPathForHitTest(d) {
    if (!d || typeof d !== 'string') return _EMPTY_HIT_PATH;
    const len = d.length;
    let i = 0;
    const fillBuf = [];
    const strokeBuf = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    const addPtBounds = (x, y) => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    };
    const pushSeg = (x1, y1, x2, y2, toStroke) => {
      if (x1 === x2 && y1 === y2) return;
      fillBuf.push(x1, y1, x2, y2);
      if (toStroke) strokeBuf.push(x1, y1, x2, y2);
      addPtBounds(x1, y1);
      addPtBounds(x2, y2);
    };

    const skipSep = () => {
      while (i < len) {
        const c = d.charCodeAt(i);
        if (c === 32 || c === 44 || c === 9 || c === 10 || c === 13) i++;
        else break;
      }
    };
    const isNumStart = () => {
      skipSep();
      if (i >= len) return false;
      const c = d.charCodeAt(i);
      return (c >= 48 && c <= 57) || c === 43 || c === 45 || c === 46;
    };
    const readNum = () => {
      skipSep();
      const start = i;
      if (i < len && (d.charCodeAt(i) === 43 || d.charCodeAt(i) === 45)) i++;
      while (i < len && d.charCodeAt(i) >= 48 && d.charCodeAt(i) <= 57) i++;
      if (i < len && d.charCodeAt(i) === 46) {
        i++;
        while (i < len && d.charCodeAt(i) >= 48 && d.charCodeAt(i) <= 57) i++;
      }
      if (i < len && (d.charCodeAt(i) === 101 || d.charCodeAt(i) === 69)) {
        const ePos = i++;
        if (i < len && (d.charCodeAt(i) === 43 || d.charCodeAt(i) === 45)) i++;
        const dStart = i;
        while (i < len && d.charCodeAt(i) >= 48 && d.charCodeAt(i) <= 57) i++;
        if (i === dStart) i = ePos;
      }
      return i > start ? Number(d.slice(start, i)) : NaN;
    };

    let cmd = '';
    let cx = 0, cy = 0;
    let sx = 0, sy = 0;
    let hasSubpath = false;
    let lastCmd = '';
    let lastCtrlX = 0, lastCtrlY = 0;

    const closeOpenFillSubpath = () => {
      if (hasSubpath && (cx !== sx || cy !== sy)) {
        fillBuf.push(cx, cy, sx, sy);
        addPtBounds(cx, cy);
        addPtBounds(sx, sy);
      }
    };

    while (i < len) {
      skipSep();
      if (i >= len) break;
      const ch = d.charCodeAt(i);
      if ((ch >= 65 && ch <= 90) || (ch >= 97 && ch <= 122)) {
        cmd = d[i++];
      } else if (!cmd) {
        i++;
        continue;
      }

      if (cmd === 'Z' || cmd === 'z') {
        if (hasSubpath) {
          pushSeg(cx, cy, sx, sy, true);
          cx = sx;
          cy = sy;
          hasSubpath = false;
        }
        lastCmd = cmd;
        cmd = '';
        continue;
      }

      if (cmd === 'M' || cmd === 'm') {
        closeOpenFillSubpath();
        const x = readNum();
        const y = readNum();
        if (!Number.isFinite(x) || !Number.isFinite(y)) break;
        if (cmd === 'm') { cx += x; cy += y; } else { cx = x; cy = y; }
        sx = cx;
        sy = cy;
        hasSubpath = true;
        addPtBounds(cx, cy);
        lastCmd = cmd;
        cmd = cmd === 'm' ? 'l' : 'L';
        continue;
      }

      if (cmd === 'L' || cmd === 'l') {
        const x = readNum();
        const y = readNum();
        if (!Number.isFinite(x) || !Number.isFinite(y)) break;
        const nx = cmd === 'l' ? cx + x : x;
        const ny = cmd === 'l' ? cy + y : y;
        pushSeg(cx, cy, nx, ny, true);
        cx = nx; cy = ny;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      if (cmd === 'H' || cmd === 'h') {
        const x = readNum();
        if (!Number.isFinite(x)) break;
        const nx = cmd === 'h' ? cx + x : x;
        pushSeg(cx, cy, nx, cy, true);
        cx = nx;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      if (cmd === 'V' || cmd === 'v') {
        const y = readNum();
        if (!Number.isFinite(y)) break;
        const ny = cmd === 'v' ? cy + y : y;
        pushSeg(cx, cy, cx, ny, true);
        cy = ny;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      if (cmd === 'Q' || cmd === 'q' || cmd === 'T' || cmd === 't') {
        let qx, qy, x, y;
        if (cmd === 'Q' || cmd === 'q') {
          const rx1 = readNum(), ry1 = readNum(), rx2 = readNum(), ry2 = readNum();
          if (!Number.isFinite(rx1) || !Number.isFinite(ry1) || !Number.isFinite(rx2) || !Number.isFinite(ry2)) break;
          qx = cmd === 'q' ? cx + rx1 : rx1;
          qy = cmd === 'q' ? cy + ry1 : ry1;
          x = cmd === 'q' ? cx + rx2 : rx2;
          y = cmd === 'q' ? cy + ry2 : ry2;
        } else {
          const rx2 = readNum(), ry2 = readNum();
          if (!Number.isFinite(rx2) || !Number.isFinite(ry2)) break;
          if (lastCmd === 'Q' || lastCmd === 'q' || lastCmd === 'T' || lastCmd === 't') {
            qx = 2 * cx - lastCtrlX;
            qy = 2 * cy - lastCtrlY;
          } else {
            qx = cx;
            qy = cy;
          }
          x = cmd === 't' ? cx + rx2 : rx2;
          y = cmd === 't' ? cy + ry2 : ry2;
        }
        const dev = Math.max(Math.abs(qx - 0.5 * (cx + x)), Math.abs(qy - 0.5 * (cy + y)));
        const steps = dev < 0.35 ? 1 : (dev < 3 ? 3 : (dev < 18 ? 6 : 8));
        let px = cx, py = cy;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const nx = mt * mt * cx + 2 * mt * t * qx + t * t * x;
          const ny = mt * mt * cy + 2 * mt * t * qy + t * t * y;
          pushSeg(px, py, nx, ny, true);
          px = nx; py = ny;
        }
        lastCtrlX = qx; lastCtrlY = qy;
        cx = x; cy = y;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      if (cmd === 'C' || cmd === 'c' || cmd === 'S' || cmd === 's') {
        let c1x, c1y, c2x, c2y, x, y;
        if (cmd === 'C' || cmd === 'c') {
          const r1x = readNum(), r1y = readNum(), r2x = readNum(), r2y = readNum(), rx = readNum(), ry = readNum();
          if (!Number.isFinite(rx) || !Number.isFinite(ry)) break;
          c1x = cmd === 'c' ? cx + r1x : r1x;
          c1y = cmd === 'c' ? cy + r1y : r1y;
          c2x = cmd === 'c' ? cx + r2x : r2x;
          c2y = cmd === 'c' ? cy + r2y : r2y;
          x = cmd === 'c' ? cx + rx : rx;
          y = cmd === 'c' ? cy + ry : ry;
        } else {
          const r2x = readNum(), r2y = readNum(), rx = readNum(), ry = readNum();
          if (!Number.isFinite(rx) || !Number.isFinite(ry)) break;
          if (lastCmd === 'C' || lastCmd === 'c' || lastCmd === 'S' || lastCmd === 's') {
            c1x = 2 * cx - lastCtrlX;
            c1y = 2 * cy - lastCtrlY;
          } else {
            c1x = cx;
            c1y = cy;
          }
          c2x = cmd === 's' ? cx + r2x : r2x;
          c2y = cmd === 's' ? cy + r2y : r2y;
          x = cmd === 's' ? cx + rx : rx;
          y = cmd === 's' ? cy + ry : ry;
        }
        const dev = Math.max(
          Math.abs(c1x - (cx + (x - cx) / 3)),
          Math.abs(c1y - (cy + (y - cy) / 3)),
          Math.abs(c2x - (cx + (2 * (x - cx)) / 3)),
          Math.abs(c2y - (cy + (2 * (y - cy)) / 3))
        );
        const steps = dev < 0.35 ? 1 : (dev < 3 ? 4 : (dev < 18 ? 6 : 8));
        let px = cx, py = cy;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const mt2 = mt * mt;
          const t2 = t * t;
          const nx = mt2 * mt * cx + 3 * mt2 * t * c1x + 3 * mt * t2 * c2x + t2 * t * x;
          const ny = mt2 * mt * cy + 3 * mt2 * t * c1y + 3 * mt * t2 * c2y + t2 * t * y;
          pushSeg(px, py, nx, ny, true);
          px = nx; py = ny;
        }
        lastCtrlX = c2x; lastCtrlY = c2y;
        cx = x; cy = y;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      if (cmd === 'A' || cmd === 'a') {
        readNum(); readNum(); readNum(); readNum(); readNum();
        const rx = readNum(), ry = readNum();
        if (!Number.isFinite(rx) || !Number.isFinite(ry)) break;
        const nx = cmd === 'a' ? cx + rx : rx;
        const ny = cmd === 'a' ? cy + ry : ry;
        pushSeg(cx, cy, nx, ny, true);
        cx = nx; cy = ny;
        hasSubpath = true;
        lastCmd = cmd;
        continue;
      }

      // Unknown command guard
      if (!isNumStart()) break;
      readNum();
    }

    closeOpenFillSubpath();
    if (!Number.isFinite(minX)) return _EMPTY_HIT_PATH;
    return {
      minX,
      minY,
      maxX,
      maxY,
      fillSegs: fillBuf.length > 0 ? Float64Array.from(fillBuf) : _EMPTY_F64,
      strokeSegs: strokeBuf.length > 0 ? Float64Array.from(strokeBuf) : _EMPTY_F64,
    };
  }

  function pointInCompiledPathFill(cp, x, y, nonZero) {
    if (!cp || cp.fillSegs.length === 0) return false;
    if (x < cp.minX || x > cp.maxX || y < cp.minY || y > cp.maxY) return false;
    const segs = cp.fillSegs;
    const n = segs.length;
    if (nonZero) {
      let winding = 0;
      for (let i = 0; i < n; i += 4) {
        const x1 = segs[i], y1 = segs[i + 1], x2 = segs[i + 2], y2 = segs[i + 3];
        if ((y1 > y) !== (y2 > y)) {
          const xInt = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
          if (x < xInt) winding += (y2 > y1 ? 1 : -1);
        }
      }
      return winding !== 0;
    }
    let inside = false;
    for (let i = 0; i < n; i += 4) {
      const x1 = segs[i], y1 = segs[i + 1], x2 = segs[i + 2], y2 = segs[i + 3];
      if ((y1 > y) !== (y2 > y)) {
        const xInt = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
        if (x < xInt) inside = !inside;
      }
    }
    return inside;
  }

  function pointOnCompiledPathStroke(cp, x, y, strokeWidth) {
    if (!cp || cp.strokeSegs.length === 0) return false;
    const hw = Math.max(0.5, (Number(strokeWidth) || 1) * 0.5);
    if (x < cp.minX - hw || x > cp.maxX + hw || y < cp.minY - hw || y > cp.maxY + hw) return false;
    const hw2 = hw * hw;
    const segs = cp.strokeSegs;
    const n = segs.length;
    for (let i = 0; i < n; i += 4) {
      const x1 = segs[i], y1 = segs[i + 1], x2 = segs[i + 2], y2 = segs[i + 3];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len2 = dx * dx + dy * dy;
      let t = len2 > 1e-12 ? ((x - x1) * dx + (y - y1) * dy) / len2 : 0;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const px = x1 + t * dx - x;
      const py = y1 + t * dy - y;
      if (px * px + py * py <= hw2) return true;
    }
    return false;
  }

  function compileSwfPrimitivesForHitTest(prims) {
    if (!Array.isArray(prims) || prims.length === 0) return [];
    const out = [];
    for (let i = 0; i < prims.length; i++) {
      const pr = prims[i];
      if (!pr || !pr[0]) continue;
      const fill = pr[1];
      const stroke = pr[2];
      const hasFill = Boolean(fill && fill !== 'none');
      const hasStroke = Boolean(stroke && stroke !== 'none');
      if (!hasFill && !hasStroke) continue;
      const cp = compileSvgPathForHitTest(pr[0]);
      if (cp.fillSegs.length === 0 && cp.strokeSegs.length === 0) continue;
      out.push({
        cp,
        hasFill,
        hasStroke,
        sw: Number(pr[3]) || 1,
        nonZero: false,
      });
    }
    return out;
  }

  function testCompiledHitPrims(list, x, y) {
    if (!list || list.length === 0) return false;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.hasFill && pointInCompiledPathFill(it.cp, x, y, it.nonZero)) return true;
      if (it.hasStroke && pointOnCompiledPathStroke(it.cp, x, y, it.sw)) return true;
    }
    return false;
  }

  function testSvgGeomPoint(geomEl, x, y) {
    if (!geomEl || typeof geomEl.getAttribute !== 'function') return false;
    const tag = (geomEl.tagName || geomEl.nodeName || '').toLowerCase();
    const fillAttr = geomEl.getAttribute('fill');
    const strokeAttr = geomEl.getAttribute('stroke');
    const hasFill = fillAttr !== 'none';
    const hasStroke = Boolean(strokeAttr && strokeAttr !== 'none');
    if (!hasFill && !hasStroke) return false;
    const sw = hasStroke ? (Number(geomEl.getAttribute('stroke-width')) || 1) : 0;

    if (tag === 'path') {
      const d = geomEl.getAttribute('d') || '';
      if (!d) return false;
      if (geomEl._hitPathD !== d || !geomEl._hitCompiled) {
        geomEl._hitPathD = d;
        geomEl._hitCompiled = compileSvgPathForHitTest(d);
      }
      const nonZero = geomEl.getAttribute('fill-rule') === 'nonzero';
      if (hasFill && pointInCompiledPathFill(geomEl._hitCompiled, x, y, nonZero)) return true;
      if (hasStroke && pointOnCompiledPathStroke(geomEl._hitCompiled, x, y, sw)) return true;
      return false;
    }

    if (tag === 'rect') {
      const rx = Number(geomEl.getAttribute('x')) || 0;
      const ry = Number(geomEl.getAttribute('y')) || 0;
      const rw = Number(geomEl.getAttribute('width')) || 0;
      const rh = Number(geomEl.getAttribute('height')) || 0;
      if (rw <= 0 || rh <= 0) return false;
      if (hasFill && x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return true;
      if (hasStroke) {
        const hw = Math.max(0.5, sw * 0.5);
        const inOuter = x >= rx - hw && x <= rx + rw + hw && y >= ry - hw && y <= ry + rh + hw;
        const inInner = x > rx + hw && x < rx + rw - hw && y > ry + hw && y < ry + rh - hw;
        if (inOuter && !inInner) return true;
      }
      return false;
    }

    if (tag === 'circle') {
      const cx = Number(geomEl.getAttribute('cx')) || 0;
      const cy = Number(geomEl.getAttribute('cy')) || 0;
      const r = Number(geomEl.getAttribute('r')) || 0;
      if (r <= 0) return false;
      const dx = x - cx, dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (hasFill && d2 <= r * r) return true;
      if (hasStroke) {
        const hw = Math.max(0.5, sw * 0.5);
        const rOut = r + hw;
        const rIn = Math.max(0, r - hw);
        if (d2 <= rOut * rOut && d2 >= rIn * rIn) return true;
      }
      return false;
    }

    if (tag === 'ellipse') {
      const cx = Number(geomEl.getAttribute('cx')) || 0;
      const cy = Number(geomEl.getAttribute('cy')) || 0;
      const rx = Number(geomEl.getAttribute('rx')) || 0;
      const ry = Number(geomEl.getAttribute('ry')) || 0;
      if (rx <= 0 || ry <= 0) return false;
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      const v = nx * nx + ny * ny;
      if (hasFill && v <= 1) return true;
      if (hasStroke) {
        const hw = Math.max(0.5, sw * 0.5);
        const rxO = rx + hw, ryO = ry + hw;
        const rxI = Math.max(1e-3, rx - hw), ryI = Math.max(1e-3, ry - hw);
        const vO = ((x - cx) / rxO) ** 2 + ((y - cy) / ryO) ** 2;
        const vI = ((x - cx) / rxI) ** 2 + ((y - cy) / ryI) ** 2;
        if (vO <= 1 && vI >= 1) return true;
      }
      return false;
    }

    if (tag === 'polygon' || tag === 'polyline') {
      const ptsStr = geomEl.getAttribute('points') || '';
      if (!ptsStr) return false;
      const key = `${tag}:${ptsStr}`;
      if (geomEl._hitPathD !== key || !geomEl._hitCompiled) {
        const nums = ptsStr.trim().split(/[\s,]+/).map(Number).filter(Number.isFinite);
        let dStr = '';
        for (let k = 0; k + 1 < nums.length; k += 2) {
          dStr += (k === 0 ? 'M' : 'L') + nums[k] + ' ' + nums[k + 1] + ' ';
        }
        if (tag === 'polygon' && nums.length >= 4) dStr += 'Z';
        geomEl._hitPathD = key;
        geomEl._hitCompiled = compileSvgPathForHitTest(dStr);
      }
      const nonZero = geomEl.getAttribute('fill-rule') === 'nonzero';
      if (hasFill && tag === 'polygon' && pointInCompiledPathFill(geomEl._hitCompiled, x, y, nonZero)) return true;
      if (hasStroke && pointOnCompiledPathStroke(geomEl._hitCompiled, x, y, sw)) return true;
      return false;
    }

    return false;
  }

  function interpolateMorphPath(startD, endD, ratio) {
    const t = Math.max(0, Math.min(1, Number(ratio || 0) / 65535));
    if (!endD || t <= 0) return startD || '';
    if (t >= 1) return endD;
    const sTok = String(startD || '').trim().split(/\s+/);
    const eTok = String(endD || '').trim().split(/\s+/);
    if (sTok.length !== eTok.length) return t < 0.5 ? (startD || '') : endD;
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

  function _parseCssColorRgba(c) {
    if (!c || typeof c !== 'string' || c === 'none') return null;
    if (c[0] === '#' && c.length >= 7) {
      const r = parseInt(c.slice(1, 3), 16);
      const g = parseInt(c.slice(3, 5), 16);
      const b = parseInt(c.slice(5, 7), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b, 1];
    }
    const m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (m) {
      return [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0, m[4] !== undefined ? Number(m[4]) : 1];
    }
    return null;
  }

  function interpolateMorphColor(c1, c2, ratio) {
    const t = Math.max(0, Math.min(1, Number(ratio || 0) / 65535));
    if (t <= 0) return c1 || 'none';
    if (!c2 || c2 === 'none') return c1 || 'none';
    if (!c1 || c1 === 'none') return t >= 1 ? c2 : 'none';
    const p1 = _parseCssColorRgba(c1);
    const p2 = _parseCssColorRgba(c2);
    if (!p1 || !p2) return t < 0.5 ? c1 : c2;
    const r = Math.round(p1[0] + (p2[0] - p1[0]) * t);
    const g = Math.round(p1[1] + (p2[1] - p1[1]) * t);
    const b = Math.round(p1[2] + (p2[2] - p1[2]) * t);
    const a = p1[3] + (p2[3] - p1[3]) * t;
    if (a >= 0.999) {
      return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
    }
    return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`;
  }

  /**
   * Lazily expands a deduplicated DefineText staticText descriptor (`sh.tx`)
   * using the shared per-font glyph table (`program.fg`) into standard SVG
   * path primitives `[d, color, 'none', 0]`.
   */
  function expandStaticTextShape(tx, fgTable) {
    if (!tx || !Array.isArray(tx.r) || !fgTable) return [];
    const m = Array.isArray(tx.m) && tx.m.length === 6 ? tx.m : null;
    const a = m ? m[0] : 1;
    const b = m ? m[1] : 0;
    const c = m ? m[2] : 0;
    const d = m ? m[3] : 1;
    const tx0 = m ? m[4] : 0;
    const ty0 = m ? m[5] : 0;
    const fmtPx = (v) => String(Math.round(v * 100) / 100);
    const byColor = new Map();

    for (let ri = 0; ri < tx.r.length; ri++) {
      const run = tx.r[ri];
      if (!Array.isArray(run) || run.length < 6) continue;
      const fontId = run[0];
      const color = run[1] || '#ffffff';
      const scale = Number(run[2]) || 0.015625;
      let cx = Number(run[3]) || 0;
      const cy = Number(run[4]) || 0;
      const pairs = run[5];
      const fontGlyphs = fgTable[fontId] || fgTable[String(fontId)];
      if (!fontGlyphs || !Array.isArray(pairs)) continue;

      let bucket = byColor.get(color);
      for (let pi = 0; pi + 1 < pairs.length; pi += 2) {
        const gIdx = pairs[pi];
        const adv = Number(pairs[pi + 1]) || 0;
        if (gIdx >= 0) {
          const gPath = fontGlyphs[gIdx] || fontGlyphs[String(gIdx)];
          if (typeof gPath === 'string' && gPath.length > 0) {
            const tokens = gPath.split(' ');
            let parts = '';
            let ti = 0;
            while (ti < tokens.length) {
              const cmd = tokens[ti++];
              if (cmd === 'M' || cmd === 'L') {
                const lx = cx + Number(tokens[ti++]) * scale;
                const ly = cy + Number(tokens[ti++]) * scale;
                const wx = m ? (a * lx + c * ly + tx0) : lx;
                const wy = m ? (b * lx + d * ly + ty0) : ly;
                parts += (parts ? ' ' : '') + `${cmd} ${fmtPx(wx)} ${fmtPx(wy)}`;
              } else if (cmd === 'Q') {
                const lcx = cx + Number(tokens[ti++]) * scale;
                const lcy = cy + Number(tokens[ti++]) * scale;
                const lax = cx + Number(tokens[ti++]) * scale;
                const lay = cy + Number(tokens[ti++]) * scale;
                const wcx = m ? (a * lcx + c * lcy + tx0) : lcx;
                const wcy = m ? (b * lcx + d * lcy + ty0) : lcy;
                const wax = m ? (a * lax + c * lay + tx0) : lax;
                const way = m ? (b * lax + d * lay + ty0) : lay;
                parts += (parts ? ' ' : '') + `Q ${fmtPx(wcx)} ${fmtPx(wcy)} ${fmtPx(wax)} ${fmtPx(way)}`;
              } else if (cmd === 'Z') {
                parts += ' Z';
              }
            }
            if (parts) {
              if (!bucket) {
                bucket = [];
                byColor.set(color, bucket);
              }
              bucket.push(parts.endsWith(' Z') ? parts : `${parts} Z`);
            }
          }
        }
        cx += adv;
      }
    }

    const primitives = [];
    byColor.forEach((parts, color) => {
      const pathD = parts.join(' ');
      if (pathD) primitives.push([pathD, color, 'none', 0]);
    });
    return primitives;
  }

  /**
   * Normalizes a 9-slice grid from either a Flash Rectangle `{ x, y, width, height }`
   * or a compact `[x, y, w, h]` array into `[gx, gy, gw, gh]`, or null if invalid.
   */
  function normalizeScale9Grid(rect) {
    if (!rect) return null;
    if (Array.isArray(rect) && rect.length >= 4) {
      const gw = Number(rect[2]) || 0;
      const gh = Number(rect[3]) || 0;
      if (gw <= 0 || gh <= 0) return null;
      return { x: Number(rect[0]) || 0, y: Number(rect[1]) || 0, width: gw, height: gh };
    }
    if (typeof rect === 'object') {
      const gw = Number(rect.width ?? rect.w) || 0;
      const gh = Number(rect.height ?? rect.h) || 0;
      if (gw <= 0 || gh <= 0) return null;
      return { x: Number(rect.x) || 0, y: Number(rect.y) || 0, width: gw, height: gh };
    }
    return null;
  }

  /**
   * Pure-math 9-slice SVG path remapper (`scale9Grid` / SWF Tag 78 DefineScalingGrid).
   * Preserves crisp unstretched corner margins while stretching only the center band.
   */
  function remapSvgPathScale9(d, bbox, grid, sx, sy) {
    if (!d || typeof d !== 'string') return d || '';
    const g = normalizeScale9Grid(grid);
    if (!g || !bbox) return d;
    let bx, by, bw, bh;
    if (Array.isArray(bbox) && bbox.length >= 4) {
      bx = Number(bbox[0]) || 0;
      by = Number(bbox[1]) || 0;
      bw = Math.max(0.001, Number(bbox[2]) || 0);
      bh = Math.max(0.001, Number(bbox[3]) || 0);
    } else if (typeof bbox === 'object') {
      bx = Number(bbox.x) || 0;
      by = Number(bbox.y) || 0;
      bw = Math.max(0.001, Number(bbox.w ?? bbox.width) || 0);
      bh = Math.max(0.001, Number(bbox.h ?? bbox.height) || 0);
    } else {
      return d;
    }
    const scaleX = Math.abs(Number(sx));
    const scaleY = Math.abs(Number(sy));
    if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY) || (Math.abs(scaleX - 1) < 1e-4 && Math.abs(scaleY - 1) < 1e-4)) {
      return d;
    }
    const gx = g.x, gy = g.y, gw = g.width, gh = g.height;
    const gx2 = gx + gw, gy2 = gy + gh;
    const leftW = Math.max(0, gx - bx);
    const rightW = Math.max(0, (bx + bw) - gx2);
    const topH = Math.max(0, gy - by);
    const botH = Math.max(0, (by + bh) - gy2);
    const targetW = bw * scaleX;
    const targetH = bh * scaleY;
    const innerTargetW = targetW - leftW - rightW;
    const innerTargetH = targetH - topH - botH;

    const mapX = (x) => {
      if (innerTargetW <= 0.001) return bx + (x - bx) * scaleX;
      if (x <= gx) return x;
      if (x >= gx2) return bx + targetW - ((bx + bw) - x);
      return bx + leftW + ((x - gx) / gw) * innerTargetW;
    };
    const mapY = (y) => {
      if (innerTargetH <= 0.001) return by + (y - by) * scaleY;
      if (y <= gy) return y;
      if (y >= gy2) return by + targetH - ((by + bh) - y);
      return by + topH + ((y - gy) / gh) * innerTargetH;
    };
    const fmt = (v) => String(Math.round(v * 100) / 100);

    const tokens = d.match(/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    if (!tokens || tokens.length === 0) return d;
    const out = [];
    let i = 0;
    let cmd = '';
    while (i < tokens.length) {
      const tk = tokens[i];
      if (/^[A-Za-z]$/.test(tk)) {
        cmd = tk;
        out.push(cmd);
        i++;
        continue;
      }
      if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
        const x = Number(tokens[i++]);
        const y = Number(tokens[i++]);
        out.push(fmt(mapX(x)), fmt(mapY(y)));
      } else if (cmd === 'H') {
        out.push(fmt(mapX(Number(tokens[i++]))));
      } else if (cmd === 'V') {
        out.push(fmt(mapY(Number(tokens[i++]))));
      } else if (cmd === 'Q' || cmd === 'S') {
        const x1 = Number(tokens[i++]), y1 = Number(tokens[i++]);
        const x2 = Number(tokens[i++]), y2 = Number(tokens[i++]);
        out.push(fmt(mapX(x1)), fmt(mapY(y1)), fmt(mapX(x2)), fmt(mapY(y2)));
      } else if (cmd === 'C') {
        const x1 = Number(tokens[i++]), y1 = Number(tokens[i++]);
        const x2 = Number(tokens[i++]), y2 = Number(tokens[i++]);
        const x3 = Number(tokens[i++]), y3 = Number(tokens[i++]);
        out.push(fmt(mapX(x1)), fmt(mapY(y1)), fmt(mapX(x2)), fmt(mapY(y2)), fmt(mapX(x3)), fmt(mapY(y3)));
      } else {
        out.push(tokens[i++]);
      }
    }
    return out.join(' ');
  }

  /**
   * Walks descendant SVG `<path>` elements under `rootEl` (compatible with both browser DOM
   * and headless Node DOM trees) and remaps their `d` attributes with 9-slice scaling when
   * `grid` is active and scale differs from (1, 1), or restores original `_s9OrigD` otherwise.
   */
  function applyScale9ToSvgSubtree(rootEl, bbox, grid, sx, sy) {
    if (!rootEl) return false;
    const g = normalizeScale9Grid(grid);
    const active = Boolean(
      g &&
      Number.isFinite(sx) && Number.isFinite(sy) &&
      sx > 0 && sy > 0 &&
      (Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4)
    );
    if (!active && !rootEl._s9Applied) return false;
    const walk = (node) => {
      if (!node) return;
      const kids = node.childNodes || node.children;
      if (!kids || kids.length === 0) return;
      for (let i = 0; i < kids.length; i++) {
        const ch = kids[i];
        if (!ch) continue;
        const tag = (ch.tagName || ch.nodeName || '').toLowerCase();
        if (tag === 'path' && typeof ch.getAttribute === 'function' && typeof ch.setAttribute === 'function') {
          if (ch._s9OrigD === undefined) {
            ch._s9OrigD = ch.getAttribute('d') || '';
          }
          if (active) {
            const nextD = remapSvgPathScale9(ch._s9OrigD, bbox, g, sx, sy);
            if (nextD && nextD !== ch.getAttribute('d')) {
              ch.setAttribute('d', nextD);
            }
          } else if (ch._s9OrigD && ch.getAttribute('d') !== ch._s9OrigD) {
            ch.setAttribute('d', ch._s9OrigD);
          }
        } else if (tag === 'g') {
          walk(ch);
        }
      }
    };
    walk(rootEl);
    rootEl._s9Applied = active;
    return active;
  }

  const _RTL_RE = /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  function hasRtlChars(str) {
    return typeof str === 'string' && _RTL_RE.test(str);
  }

  function _decodeHtmlEntities(str) {
    return String(str || '')
      .replace(/&nbsp;/gi, '\u00A0')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#(\d+);/g, (_, n) => {
        const cp = parseInt(n, 10);
        return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      })
      .replace(/&amp;/gi, '&');
  }

  function _sanitizeCssColor(raw) {
    const s = String(raw || '').trim();
    if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) return s;
    if (/^[a-z]{3,20}$/i.test(s)) return s;
    return null;
  }

  function _extractHtmlAttr(attrStr, attrName) {
    const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
    const m = re.exec(attrStr || '');
    return m ? (m[1] ?? m[2] ?? m[3] ?? '') : '';
  }

  /**
   * Parses classic Flash `htmlText` into structured styled lines & runs
   * without touching `innerHTML` (100% XSS-safe allowlisted tag parser).
   */
  function parseFlashHtmlToLines(html, baseAlign, baseFontSize) {
    const src = String(html == null ? '' : html);
    const resolvedBaseSize = Math.max(8, Number(baseFontSize) || 14);
    const lines = [{ align: baseAlign || 'left', dir: null, runs: [] }];
    const stack = [];
    const curStyle = () => {
      const out = { bold: false, italic: false, underline: false, color: null, size: null, face: null, link: false };
      for (let i = 0; i < stack.length; i++) {
        const st = stack[i];
        if (st.bold) out.bold = true;
        if (st.italic) out.italic = true;
        if (st.underline) out.underline = true;
        if (st.color) out.color = st.color;
        if (st.size) out.size = st.size;
        if (st.face) out.face = st.face;
        if (st.link) out.link = true;
      }
      return out;
    };
    const pushNewLine = (align, dir) => {
      const prev = lines[lines.length - 1];
      if (prev.runs.length === 0 && lines.length === 1) {
        if (align) prev.align = align;
        if (dir) prev.dir = dir;
      } else {
        lines.push({ align: align || baseAlign || 'left', dir: dir || null, runs: [] });
      }
    };

    const plainParts = [];
    const tagRe = /<(\/?)([a-z0-9]+)\b([^>]*)>|([^<]+)/gi;
    let match;
    let skipContentTag = null;
    let pendingParaBreak = false;
    while ((match = tagRe.exec(src)) !== null) {
      if (match[4] !== undefined) {
        if (skipContentTag) continue;
        const text = _decodeHtmlEntities(match[4]);
        if (text.length > 0) {
          if (pendingParaBreak) {
            pendingParaBreak = false;
            if (lines[lines.length - 1].runs.length > 0) {
              pushNewLine(baseAlign || 'left', null);
              plainParts.push('\n');
            }
          }
          const splitLines = text.split(/\r\n|\r|\n/);
          for (let li = 0; li < splitLines.length; li++) {
            if (li > 0) {
              pushNewLine(lines[lines.length - 1].align, lines[lines.length - 1].dir);
              plainParts.push('\n');
            }
            const seg = splitLines[li];
            if (seg.length > 0) {
              lines[lines.length - 1].runs.push({ text: seg, style: curStyle() });
              plainParts.push(seg);
            }
          }
        }
        continue;
      }
      const isClose = match[1] === '/';
      const tag = (match[2] || '').toLowerCase();
      const attrs = match[3] || '';
      if (tag === 'script' || tag === 'style') {
        if (!isClose) skipContentTag = tag;
        else if (skipContentTag === tag) skipContentTag = null;
        continue;
      }
      if (skipContentTag) continue;
      if (tag === 'br') {
        pendingParaBreak = false;
        pushNewLine(lines[lines.length - 1].align, lines[lines.length - 1].dir);
        plainParts.push('\n');
      } else if (tag === 'p' || tag === 'li') {
        if (!isClose) {
          pendingParaBreak = false;
          const al = _extractHtmlAttr(attrs, 'align').toLowerCase();
          const dir = _extractHtmlAttr(attrs, 'dir').toLowerCase();
          const validAl = (al === 'left' || al === 'center' || al === 'right') ? al : (baseAlign || 'left');
          const validDir = (dir === 'rtl' || dir === 'ltr') ? dir : null;
          if (lines[lines.length - 1].runs.length > 0) {
            pushNewLine(validAl, validDir);
            plainParts.push('\n');
          } else {
            lines[lines.length - 1].align = validAl;
            if (validDir) lines[lines.length - 1].dir = validDir;
          }
          if (tag === 'li') {
            lines[lines.length - 1].runs.push({ text: '• ', style: curStyle() });
            plainParts.push('• ');
          }
        } else if (lines[lines.length - 1].runs.length > 0) {
          // End of paragraph: defer newline until next content starts so </p>Text breaks cleanly
          pendingParaBreak = true;
        }
      } else if (!isClose) {
        if (tag === 'b' || tag === 'strong') stack.push({ tag, bold: true });
        else if (tag === 'i' || tag === 'em') stack.push({ tag, italic: true });
        else if (tag === 'u') stack.push({ tag, underline: true });
        else if (tag === 'a') stack.push({ tag, underline: true, color: '#38bdf8', link: true });
        else if (tag === 'font' || tag === 'span') {
          const col = _sanitizeCssColor(_extractHtmlAttr(attrs, 'color'));
          const szStr = _extractHtmlAttr(attrs, 'size').trim();
          let size = null;
          if (szStr) {
            const isRel = szStr[0] === '+' || szStr[0] === '-';
            const szRaw = parseFloat(szStr);
            if (Number.isFinite(szRaw)) {
              const parentSize = curStyle().size || resolvedBaseSize;
              const resolved = isRel ? (parentSize + szRaw) : szRaw;
              if (resolved >= 4 && resolved <= 144) size = resolved;
            }
          }
          const faceRaw = _extractHtmlAttr(attrs, 'face').replace(/[^a-zA-Z0-9 ,_-]/g, '').trim();
          stack.push({ tag, color: col, size, face: faceRaw || null });
        }
      } else {
        for (let si = stack.length - 1; si >= 0; si--) {
          if (stack[si].tag === tag || (tag === 'b' && stack[si].tag === 'strong') || (tag === 'i' && stack[si].tag === 'em')) {
            stack.splice(si, 1);
            break;
          }
        }
      }
    }

    const plainText = plainParts.join('');
    const isRtl = lines.some((l) => l.dir === 'rtl') || _RTL_RE.test(plainText);
    return { lines, plainText, isRtl };
  }

  /**
   * Renders Flash `htmlText` into pure W3C SVG `<tspan>` children on `textEl`
   * with bold/italic/underline/color/size/face/align and automatic RTL/BiDi support.
   */
  function renderFlashHtmlToSvgText(doc, textEl, html, opts) {
    if (!doc || !textEl) return { plainText: '', lineCount: 0, isRtl: false };
    const o = opts || {};
    const bx = Number(o.bx) || 0;
    const by = Number(o.by) || 0;
    const bw = Math.max(20, Number(o.bw) || 120);
    const baseSize = Math.max(8, Number(o.fontSize) || 14);
    const baseAlign = String(o.align || 'left').toLowerCase();
    const lineH = Math.max(12, baseSize * 1.22);
    const parsed = parseFlashHtmlToLines(html, baseAlign, baseSize);

    while (textEl.firstChild) textEl.removeChild(textEl.firstChild);
    textEl.textContent = '';

    if (parsed.isRtl) {
      textEl.setAttribute('direction', 'rtl');
      textEl.setAttribute('unicode-bidi', 'plaintext');
    } else if (o.direction) {
      textEl.setAttribute('direction', String(o.direction));
      textEl.setAttribute('unicode-bidi', 'plaintext');
    } else {
      textEl.removeAttribute('direction');
      textEl.removeAttribute('unicode-bidi');
    }
    if (o.writingMode) {
      textEl.setAttribute('writing-mode', String(o.writingMode));
    } else {
      textEl.removeAttribute('writing-mode');
    }

    const fmt = (v) => String(Math.round(v * 100) / 100);
    const lines = parsed.lines;
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const al = line.align || baseAlign;
      const anchor = al === 'right' ? 'end' : al === 'center' ? 'middle' : 'start';
      const lx = al === 'right' ? bx + bw - 4 : al === 'center' ? bx + bw / 2 : bx + 4;
      const ly = by + baseSize + 2 + li * lineH;

      const runs = line.runs.length > 0 ? line.runs : [{ text: '\u00A0', style: {} }];
      for (let ri = 0; ri < runs.length; ri++) {
        const run = runs[ri];
        const ts = doc.createElementNS(SVG_NS, 'tspan');
        if (ri === 0) {
          ts.setAttribute('x', fmt(lx));
          ts.setAttribute('y', fmt(ly));
          ts.setAttribute('text-anchor', anchor);
        }
        const st = run.style || {};
        if (st.bold) ts.setAttribute('font-weight', '700');
        if (st.italic) ts.setAttribute('font-style', 'italic');
        if (st.underline) ts.setAttribute('text-decoration', 'underline');
        if (st.color) ts.setAttribute('fill', st.color);
        if (st.size) ts.setAttribute('font-size', String(st.size));
        if (st.face) ts.setAttribute('font-family', st.face);
        ts.textContent = run.text;
        textEl.appendChild(ts);
      }
    }
    return { plainText: parsed.plainText, lineCount: lines.length, isRtl: parsed.isRtl };
  }

  /**
   * Appends a single Flash/Lumina surface filter (`bl`, `ds`, `gl`, `cm`, `cv`, `dm`, `tb`)
   * as pure W3C SVG filter primitives onto `flEl` and returns the next result name.
   */
  function appendSurfaceFilterToSvgFilter(doc, flEl, f, prevRes, stepState, fmtFn) {
    if (!doc || !flEl || !f) return prevRes;
    const fmt = fmtFn || ((v) => String(Math.round((Number(v) || 0) * 1000) / 1000));
    const nextRes = () => `fx_${++stepState.i}`;
    const channelLetter = (ch, fallback) => {
      if (ch === 1 || ch === 'r' || ch === 'R') return 'R';
      if (ch === 2 || ch === 'g' || ch === 'G') return 'G';
      if (ch === 4 || ch === 'b' || ch === 'B') return 'B';
      if (ch === 8 || ch === 'a' || ch === 'A') return 'A';
      return fallback;
    };

    if (f.t === 'cv') {
      const mx = Math.max(1, Math.min(7, Number(f.mx ?? f.matrixX) || 3));
      const my = Math.max(1, Math.min(7, Number(f.my ?? f.matrixY) || 3));
      const rawMat = Array.isArray(f.m) ? f.m : (Array.isArray(f.matrix) ? f.matrix : null);
      const kernel = rawMat && rawMat.length >= mx * my
        ? rawMat.slice(0, mx * my)
        : [0, 0, 0, 0, 1, 0, 0, 0, 0].slice(0, mx * my);
      const fe = doc.createElementNS(SVG_NS, 'feConvolveMatrix');
      fe.setAttribute('in', prevRes);
      fe.setAttribute('order', `${mx} ${my}`);
      fe.setAttribute('kernelMatrix', kernel.map(fmt).join(' '));
      const div = Number(f.dv ?? f.divisor);
      if (Number.isFinite(div) && Math.abs(div) > 1e-6) fe.setAttribute('divisor', fmt(div));
      const bias = Number(f.bi ?? f.bias);
      if (Number.isFinite(bias) && Math.abs(bias) > 1e-6) fe.setAttribute('bias', fmt(bias / 255));
      fe.setAttribute('preserveAlpha', (f.pa ?? f.preserveAlpha) === false ? 'false' : 'true');
      const res = nextRes();
      fe.setAttribute('result', res);
      flEl.appendChild(fe);
      return res;
    }

    if (f.t === 'tb') {
      const turb = doc.createElementNS(SVG_NS, 'feTurbulence');
      turb.setAttribute('type', f.fractal === false ? 'turbulence' : 'fractalNoise');
      const bfX = Number(f.bfx ?? f.baseFrequency ?? 0.04) || 0.04;
      const bfY = Number(f.bfy ?? bfX) || bfX;
      turb.setAttribute('baseFrequency', `${fmt(bfX)} ${fmt(bfY)}`);
      turb.setAttribute('numOctaves', String(Math.max(1, Math.min(8, Number(f.oct ?? f.numOctaves) || 2))));
      if (f.seed !== undefined) turb.setAttribute('seed', String(Number(f.seed) | 0));
      const tRes = nextRes();
      turb.setAttribute('result', tRes);
      flEl.appendChild(turb);
      const scale = Number(f.scale ?? f.s ?? 0);
      if (Math.abs(scale) > 1e-3) {
        const disp = doc.createElementNS(SVG_NS, 'feDisplacementMap');
        disp.setAttribute('in', prevRes);
        disp.setAttribute('in2', tRes);
        disp.setAttribute('scale', fmt(scale));
        disp.setAttribute('xChannelSelector', channelLetter(f.cx ?? f.componentX, 'R'));
        disp.setAttribute('yChannelSelector', channelLetter(f.cy ?? f.componentY, 'G'));
        const dRes = nextRes();
        disp.setAttribute('result', dRes);
        flEl.appendChild(disp);
        return dRes;
      }
      return tRes;
    }

    if (f.t === 'dm') {
      const turb = doc.createElementNS(SVG_NS, 'feTurbulence');
      turb.setAttribute('type', 'fractalNoise');
      const bf = Number(f.bf ?? f.baseFrequency ?? 0.03) || 0.03;
      turb.setAttribute('baseFrequency', fmt(bf));
      turb.setAttribute('numOctaves', String(Math.max(1, Math.min(6, Number(f.oct) || 2))));
      const mapRes = nextRes();
      turb.setAttribute('result', mapRes);
      flEl.appendChild(turb);

      const disp = doc.createElementNS(SVG_NS, 'feDisplacementMap');
      disp.setAttribute('in', prevRes);
      disp.setAttribute('in2', mapRes);
      const sx = Number(f.sx ?? f.scaleX ?? 0) || 0;
      const sy = Number(f.sy ?? f.scaleY ?? 0) || 0;
      const mag = Math.max(Math.abs(sx), Math.abs(sy)) || 12;
      disp.setAttribute('scale', fmt(mag));
      disp.setAttribute('xChannelSelector', channelLetter(f.cx ?? f.componentX, 'R'));
      disp.setAttribute('yChannelSelector', channelLetter(f.cy ?? f.componentY, 'G'));
      const dRes = nextRes();
      disp.setAttribute('result', dRes);
      flEl.appendChild(disp);
      return dRes;
    }

    const toFilterColor = (c, fallback) => {
      if (typeof c === 'string' && c.length > 0) return c;
      if (typeof c === 'number' && Number.isFinite(c)) {
        return '#' + ((c >>> 0) & 0xffffff).toString(16).padStart(6, '0');
      }
      return fallback;
    };

    if (f.t === 'bv' || f.t === 'gb') {
      const rad = ((Number(f.angle ?? f.ang) || 45) * Math.PI) / 180;
      const dist = Number(f.distance ?? f.d) || 4;
      const bx = Number(f.blurX ?? f.bx) || 4;
      const by = Number(f.blurY ?? f.by) || 4;
      const cols = Array.isArray(f.colors) && f.colors.length > 0 ? f.colors : null;
      const alphas = Array.isArray(f.alphas) && f.alphas.length > 0 ? f.alphas : null;
      const hiCol = toFilterColor(
        f.hc ?? f.highlightColor ?? (cols ? cols[cols.length - 1] : undefined),
        '#ffffff'
      );
      const shCol = toFilterColor(
        f.sc ?? f.shadowColor ?? (cols ? cols[0] : undefined),
        '#000000'
      );
      const hiAlpha = f.highlightAlpha !== undefined
        ? Number(f.highlightAlpha)
        : (alphas ? Number(alphas[alphas.length - 1]) : 0.8);
      const shAlpha = f.shadowAlpha !== undefined
        ? Number(f.shadowAlpha)
        : (alphas ? Number(alphas[0]) : 0.8);
      const dx = Math.cos(rad) * dist;
      const dy = Math.sin(rad) * dist;
      const std = fmt(Math.max(0.5, (bx + by) / 4));

      const feHi = doc.createElementNS(SVG_NS, 'feDropShadow');
      feHi.setAttribute('in', prevRes);
      feHi.setAttribute('dx', fmt(-dx));
      feHi.setAttribute('dy', fmt(-dy));
      feHi.setAttribute('stdDeviation', std);
      feHi.setAttribute('flood-color', hiCol);
      feHi.setAttribute('flood-opacity', fmt(Number.isFinite(hiAlpha) ? hiAlpha : 0.8));
      const hiRes = nextRes();
      feHi.setAttribute('result', hiRes);
      flEl.appendChild(feHi);

      const feSh = doc.createElementNS(SVG_NS, 'feDropShadow');
      feSh.setAttribute('in', hiRes);
      feSh.setAttribute('dx', fmt(dx));
      feSh.setAttribute('dy', fmt(dy));
      feSh.setAttribute('stdDeviation', std);
      feSh.setAttribute('flood-color', shCol);
      feSh.setAttribute('flood-opacity', fmt(Number.isFinite(shAlpha) ? shAlpha : 0.8));
      const shRes = nextRes();
      feSh.setAttribute('result', shRes);
      flEl.appendChild(feSh);
      return shRes;
    }

    if (f.t === 'gg') {
      const rad = ((Number(f.angle ?? f.ang) || 45) * Math.PI) / 180;
      const dist = Number(f.distance ?? f.d) || 0;
      const bx = Number(f.blurX ?? f.bx) || 6;
      const by = Number(f.blurY ?? f.by) || 6;
      const cols = Array.isArray(f.colors) && f.colors.length > 0 ? f.colors : null;
      const alphas = Array.isArray(f.alphas) && f.alphas.length > 0 ? f.alphas : null;
      const glowCol = toFilterColor(
        f.c ?? f.color ?? (cols ? cols[cols.length - 1] : undefined),
        '#38bdf8'
      );
      const glowAlpha = f.alpha !== undefined
        ? Number(f.alpha)
        : (alphas ? Number(alphas[alphas.length - 1]) : 0.9);
      const fe = doc.createElementNS(SVG_NS, 'feDropShadow');
      fe.setAttribute('in', prevRes);
      fe.setAttribute('dx', fmt(Math.cos(rad) * dist));
      fe.setAttribute('dy', fmt(Math.sin(rad) * dist));
      fe.setAttribute('stdDeviation', fmt(Math.max(0.5, (bx + by) / 4)));
      fe.setAttribute('flood-color', glowCol);
      fe.setAttribute('flood-opacity', fmt(Number.isFinite(glowAlpha) ? glowAlpha : 0.9));
      const gRes = nextRes();
      fe.setAttribute('result', gRes);
      flEl.appendChild(fe);
      return gRes;
    }

    return prevRes;
  }

  let _pngCrcTable = null;
  function _pngCrc32(buf, start, len) {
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

  // --- Fast O(n) RFC 1951 Fixed-Huffman LZ77 Zlib Compressor for PNG Scanlines ---
  const _LEN_BASE = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
    35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
  ];
  const _LEN_EXTRA = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
    3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
  ];
  const _DIST_BASE = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
    257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
  ];
  const _DIST_EXTRA = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
    7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
  ];

  function _revBits(v, n) {
    let r = 0;
    for (let i = 0; i < n; i++) { r = (r << 1) | (v & 1); v >>>= 1; }
    return r;
  }

  let _litRevCodes = null;
  let _litBitLens = null;
  let _distRevCodes = null;
  function _ensureFixedHuffTables() {
    if (_litRevCodes) return;
    _litRevCodes = new Uint16Array(286);
    _litBitLens = new Uint8Array(286);
    for (let s = 0; s <= 143; s++) { _litRevCodes[s] = _revBits(0x30 + s, 8); _litBitLens[s] = 8; }
    for (let s = 144; s <= 255; s++) { _litRevCodes[s] = _revBits(0x190 + (s - 144), 9); _litBitLens[s] = 9; }
    for (let s = 256; s <= 279; s++) { _litRevCodes[s] = _revBits(s - 256, 7); _litBitLens[s] = 7; }
    for (let s = 280; s <= 285; s++) { _litRevCodes[s] = _revBits(0xc0 + (s - 280), 8); _litBitLens[s] = 8; }
    _distRevCodes = new Uint8Array(30);
    for (let d = 0; d < 30; d++) _distRevCodes[d] = _revBits(d, 5);
  }

  function _adler32Bytes(buf) {
    let s1 = 1;
    let s2 = 0;
    const len = buf.length;
    let i = 0;
    while (i < len) {
      const end = Math.min(len, i + 5552);
      for (; i < end; i++) { s1 += buf[i]; s2 += s1; }
      s1 %= 65521;
      s2 %= 65521;
    }
    return ((s2 << 16) | s1) >>> 0;
  }

  function _deflateStoredZlib(raw, adler) {
    const rawLen = raw.length;
    const maxBlock = 65535;
    const numBlocks = Math.max(1, Math.ceil(rawLen / maxBlock));
    const z = new Uint8Array(2 + rawLen + numBlocks * 5 + 4);
    let zp = 0;
    z[zp++] = 0x78;
    z[zp++] = 0x01;
    let rp = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = Math.min(maxBlock, rawLen - rp);
      z[zp++] = b === numBlocks - 1 ? 1 : 0;
      z[zp++] = len & 0xff;
      z[zp++] = (len >>> 8) & 0xff;
      const nlen = (~len) & 0xffff;
      z[zp++] = nlen & 0xff;
      z[zp++] = (nlen >>> 8) & 0xff;
      z.set(raw.subarray(rp, rp + len), zp);
      zp += len;
      rp += len;
    }
    z[zp++] = (adler >>> 24) & 0xff;
    z[zp++] = (adler >>> 16) & 0xff;
    z[zp++] = (adler >>> 8) & 0xff;
    z[zp++] = adler & 0xff;
    return z;
  }

  function _deflatePngZlib(raw, rowBytes) {
    _ensureFixedHuffTables();
    const n = raw.length;
    const adler = _adler32Bytes(raw);
    const maxCap = n + 32;
    const z = new Uint8Array(maxCap + 6);
    z[0] = 0x78;
    z[1] = 0x01;
    let zp = 2;
    let bitBuf = 0;
    let bitCnt = 0;
    let overflow = false;

    const writeBits = (val, cnt) => {
      bitBuf |= (val << bitCnt);
      bitCnt += cnt;
      while (bitCnt >= 8) {
        if (zp >= maxCap) { overflow = true; return; }
        z[zp++] = bitBuf & 0xff;
        bitBuf >>>= 8;
        bitCnt -= 8;
      }
    };

    // BFINAL=1, BTYPE=01 (fixed Huffman) -> 3 bits: 0b011
    writeBits(3, 3);

    const probes = rowBytes > 4 && rowBytes <= 32768 ? [1, 4, rowBytes] : [1, 4];
    let i = 0;
    while (i < n && !overflow) {
      let bestLen = 0;
      let bestDist = 0;
      const maxLen = Math.min(258, n - i);
      if (maxLen >= 3) {
        for (let pi = 0; pi < probes.length; pi++) {
          const dist = probes[pi];
          if (dist > i || dist > 32768) continue;
          const src = i - dist;
          if (raw[src] !== raw[i] || raw[src + 1] !== raw[i + 1] || raw[src + 2] !== raw[i + 2]) continue;
          let mLen = 3;
          while (mLen < maxLen && raw[src + mLen] === raw[i + mLen]) mLen++;
          if (mLen > bestLen) {
            bestLen = mLen;
            bestDist = dist;
            if (bestLen === maxLen) break;
          }
        }
      }
      if (bestLen >= 3) {
        let li = 28;
        if (bestLen < 258) {
          li = 0;
          while (li < 27 && bestLen >= _LEN_BASE[li + 1]) li++;
        }
        const lSym = 257 + li;
        writeBits(_litRevCodes[lSym], _litBitLens[lSym]);
        if (_LEN_EXTRA[li] > 0) writeBits(bestLen - _LEN_BASE[li], _LEN_EXTRA[li]);

        let di = 0;
        while (di < 29 && bestDist >= _DIST_BASE[di + 1]) di++;
        writeBits(_distRevCodes[di], 5);
        if (_DIST_EXTRA[di] > 0) writeBits(bestDist - _DIST_BASE[di], _DIST_EXTRA[di]);
        i += bestLen;
      } else {
        const b = raw[i++];
        writeBits(_litRevCodes[b], _litBitLens[b]);
      }
    }

    if (!overflow) {
      writeBits(_litRevCodes[256], _litBitLens[256]);
      if (bitCnt > 0) {
        if (zp >= maxCap) overflow = true;
        else z[zp++] = bitBuf & 0xff;
      }
    }

    if (overflow || zp >= n + 5) {
      return _deflateStoredZlib(raw, adler);
    }
    z[zp++] = (adler >>> 24) & 0xff;
    z[zp++] = (adler >>> 16) & 0xff;
    z[zp++] = (adler >>> 8) & 0xff;
    z[zp++] = adler & 0xff;
    return z.subarray(0, zp);
  }

  /**
   * Pure-JS zero-dependency RGBA PNG encoder with fast RFC 1951 fixed-Huffman
   * scanline compression (zero <canvas>, works identically in browser & Node).
   * Accepts an optional 0xAARRGGBB Uint32Array pixel buffer or a solid 0xAARRGGBB color.
   */
  function encodeRgbaToPngDataUrl(width, height, argbPixels, solidArgb) {
    const w = Math.max(1, width | 0);
    const h = Math.max(1, height | 0);
    const rowBytes = 1 + w * 4;
    const raw = new Uint8Array(rowBytes * h);
    const sr = (solidArgb >>> 16) & 0xff;
    const sg = (solidArgb >>> 8) & 0xff;
    const sb = solidArgb & 0xff;
    const sa = (solidArgb >>> 24) & 0xff;

    let rp = 0;
    for (let y = 0; y < h; y++) {
      raw[rp++] = 0; // PNG filter type 0 (None)
      if (argbPixels) {
        const rowBase = y * w;
        for (let x = 0; x < w; x++) {
          const c = argbPixels[rowBase + x] >>> 0;
          raw[rp++] = (c >>> 16) & 0xff;
          raw[rp++] = (c >>> 8) & 0xff;
          raw[rp++] = c & 0xff;
          raw[rp++] = (c >>> 24) & 0xff;
        }
      } else {
        for (let x = 0; x < w; x++) {
          raw[rp++] = sr;
          raw[rp++] = sg;
          raw[rp++] = sb;
          raw[rp++] = sa;
        }
      }
    }

    const zlibPayload = _deflatePngZlib(raw, rowBytes);
    const totalLen = 8 + 25 + 12 + zlibPayload.length + 12;
    const out = new Uint8Array(totalLen);
    const dv = new DataView(out.buffer);
    let p = 0;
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
      dv.setUint32(p, _pngCrc32(out, typeStart, 4 + payloadLen), false);
      p += 4;
    };

    writeChunk('IHDR', 13, (off) => {
      dv.setUint32(off, w, false);
      dv.setUint32(off + 4, h, false);
      out[off + 8] = 8;
      out[off + 9] = 6;
      out[off + 10] = 0;
      out[off + 11] = 0;
      out[off + 12] = 0;
    });

    writeChunk('IDAT', zlibPayload.length, (off) => {
      out.set(zlibPayload, off);
    });

    writeChunk('IEND', 0, () => {});
    return `data:image/png;base64,${bytesToBase64(out)}`;
  }

  // --- Unified Flash Geometry Primitives (shared between AVM1 & AVM2) ---
  function createFlashGeomPrimitives() {
    function Point(x, y) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      return this;
    }
    Object.defineProperty(Point.prototype, 'length', {
      enumerable: true,
      configurable: true,
      get() { return Math.hypot(this.x, this.y); },
    });
    Point.prototype.clone = function () { return new Point(this.x, this.y); };
    Point.prototype.offset = function (dx, dy) { this.x += Number(dx) || 0; this.y += Number(dy) || 0; };
    Point.prototype.equals = function (p) { return Boolean(p && Number(p.x) === this.x && Number(p.y) === this.y); };
    Point.prototype.add = function (v) { return new Point(this.x + (Number(v && v.x) || 0), this.y + (Number(v && v.y) || 0)); };
    Point.prototype.subtract = function (v) { return new Point(this.x - (Number(v && v.x) || 0), this.y - (Number(v && v.y) || 0)); };
    Point.prototype.normalize = function (thickness) {
      const len = Math.hypot(this.x, this.y);
      if (len > 0) {
        const s = (thickness === undefined ? 1 : Number(thickness)) / len;
        this.x *= s;
        this.y *= s;
      }
    };
    Point.prototype.toString = function () { return `(x=${this.x}, y=${this.y})`; };
    Point.distance = function (p1, p2) {
      return Math.hypot((Number(p1 && p1.x) || 0) - (Number(p2 && p2.x) || 0), (Number(p1 && p1.y) || 0) - (Number(p2 && p2.y) || 0));
    };
    Point.interpolate = function (p1, p2, f) {
      const t = Number(f) || 0;
      return new Point(
        (Number(p2 && p2.x) || 0) + t * ((Number(p1 && p1.x) || 0) - (Number(p2 && p2.x) || 0)),
        (Number(p2 && p2.y) || 0) + t * ((Number(p1 && p1.y) || 0) - (Number(p2 && p2.y) || 0))
      );
    };
    Point.polar = function (len, angle) {
      const r = Number(len) || 0;
      const a = Number(angle) || 0;
      return new Point(r * Math.cos(a), r * Math.sin(a));
    };

    function Rectangle(x, y, width, height) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      this.width = Number(width) || 0;
      this.height = Number(height) || 0;
      return this;
    }
    Object.defineProperties(Rectangle.prototype, {
      left: { enumerable: true, configurable: true, get() { return this.x; }, set(v) { const nv = Number(v) || 0; this.width += this.x - nv; this.x = nv; } },
      top: { enumerable: true, configurable: true, get() { return this.y; }, set(v) { const nv = Number(v) || 0; this.height += this.y - nv; this.y = nv; } },
      right: { enumerable: true, configurable: true, get() { return this.x + this.width; }, set(v) { this.width = (Number(v) || 0) - this.x; } },
      bottom: { enumerable: true, configurable: true, get() { return this.y + this.height; }, set(v) { this.height = (Number(v) || 0) - this.y; } },
      topLeft: { enumerable: true, configurable: true, get() { return new Point(this.x, this.y); } },
      bottomRight: { enumerable: true, configurable: true, get() { return new Point(this.x + this.width, this.y + this.height); } },
      size: { enumerable: true, configurable: true, get() { return new Point(this.width, this.height); } },
    });
    Rectangle.prototype.clone = function () { return new Rectangle(this.x, this.y, this.width, this.height); };
    Rectangle.prototype.isEmpty = function () { return this.width <= 0 || this.height <= 0; };
    Rectangle.prototype.setEmpty = function () { this.x = 0; this.y = 0; this.width = 0; this.height = 0; };
    Rectangle.prototype.offset = function (dx, dy) { this.x += Number(dx) || 0; this.y += Number(dy) || 0; };
    Rectangle.prototype.inflate = function (dx, dy) {
      const ix = Number(dx) || 0;
      const iy = Number(dy) || 0;
      this.x -= ix; this.width += 2 * ix;
      this.y -= iy; this.height += 2 * iy;
    };
    Rectangle.prototype.contains = function (px, py) {
      return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
    };
    Rectangle.prototype.containsPoint = function (pt) {
      return Boolean(pt && this.contains(Number(pt.x) || 0, Number(pt.y) || 0));
    };
    Rectangle.prototype.intersects = function (r) {
      if (!r || this.isEmpty() || r.width <= 0 || r.height <= 0) return false;
      return !(this.x + this.width <= r.x || r.x + r.width <= this.x || this.y + this.height <= r.y || r.y + r.height <= this.y);
    };
    Rectangle.prototype.intersection = function (r) {
      if (!this.intersects(r)) return new Rectangle(0, 0, 0, 0);
      const x0 = Math.max(this.x, r.x);
      const y0 = Math.max(this.y, r.y);
      const x1 = Math.min(this.x + this.width, r.x + r.width);
      const y1 = Math.min(this.y + this.height, r.y + r.height);
      return new Rectangle(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
    };
    Rectangle.prototype.union = function (r) {
      if (!r || r.width <= 0 || r.height <= 0) return this.clone();
      if (this.isEmpty()) return new Rectangle(r.x, r.y, r.width, r.height);
      const x0 = Math.min(this.x, r.x);
      const y0 = Math.min(this.y, r.y);
      const x1 = Math.max(this.x + this.width, r.x + r.width);
      const y1 = Math.max(this.y + this.height, r.y + r.height);
      return new Rectangle(x0, y0, x1 - x0, y1 - y0);
    };
    Rectangle.prototype.equals = function (r) {
      return Boolean(r && r.x === this.x && r.y === this.y && r.width === this.width && r.height === this.height);
    };

    function Matrix(a, b, c, d, tx, ty) {
      this.a = a === undefined ? 1 : Number(a);
      this.b = b === undefined ? 0 : Number(b);
      this.c = c === undefined ? 0 : Number(c);
      this.d = d === undefined ? 1 : Number(d);
      this.tx = tx === undefined ? 0 : Number(tx);
      this.ty = ty === undefined ? 0 : Number(ty);
      return this;
    }
    Matrix.prototype.identity = function () { this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.tx = 0; this.ty = 0; };
    Matrix.prototype.clone = function () { return new Matrix(this.a, this.b, this.c, this.d, this.tx, this.ty); };
    Matrix.prototype.translate = function (dx, dy) { this.tx += Number(dx) || 0; this.ty += Number(dy) || 0; };
    Matrix.prototype.scale = function (sx, sy) {
      const fx = Number(sx) || 0;
      const fy = Number(sy) || 0;
      this.a *= fx; this.c *= fx; this.tx *= fx;
      this.b *= fy; this.d *= fy; this.ty *= fy;
    };
    Matrix.prototype.rotate = function (rad) {
      const cos = Math.cos(Number(rad) || 0);
      const sin = Math.sin(Number(rad) || 0);
      const a0 = this.a, b0 = this.b, c0 = this.c, d0 = this.d, tx0 = this.tx, ty0 = this.ty;
      this.a = a0 * cos - b0 * sin;
      this.b = a0 * sin + b0 * cos;
      this.c = c0 * cos - d0 * sin;
      this.d = c0 * sin + d0 * cos;
      this.tx = tx0 * cos - ty0 * sin;
      this.ty = tx0 * sin + ty0 * cos;
    };
    Matrix.prototype.concat = function (m) {
      if (!m) return;
      const a0 = this.a, b0 = this.b, c0 = this.c, d0 = this.d, tx0 = this.tx, ty0 = this.ty;
      this.a = a0 * m.a + b0 * m.c;
      this.b = a0 * m.b + b0 * m.d;
      this.c = c0 * m.a + d0 * m.c;
      this.d = c0 * m.b + d0 * m.d;
      this.tx = tx0 * m.a + ty0 * m.c + m.tx;
      this.ty = tx0 * m.b + ty0 * m.d + m.ty;
    };
    Matrix.prototype.invert = function () {
      const det = this.a * this.d - this.b * this.c;
      if (!Number.isFinite(det) || Math.abs(det) < 1e-12) { this.identity(); return; }
      const a0 = this.a, b0 = this.b, c0 = this.c, d0 = this.d, tx0 = this.tx, ty0 = this.ty;
      this.a = d0 / det;
      this.b = -b0 / det;
      this.c = -c0 / det;
      this.d = a0 / det;
      this.tx = (c0 * ty0 - d0 * tx0) / det;
      this.ty = (b0 * tx0 - a0 * ty0) / det;
    };
    Matrix.prototype.createBox = function (sx, sy, rot, tx, ty) {
      this.identity();
      if (rot) this.rotate(rot);
      this.scale(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy);
      this.translate(tx || 0, ty || 0);
    };
    Matrix.prototype.transformPoint = function (pt) {
      const px = pt ? (Number(pt.x) || 0) : 0;
      const py = pt ? (Number(pt.y) || 0) : 0;
      return new Point(this.a * px + this.c * py + this.tx, this.b * px + this.d * py + this.ty);
    };
    Matrix.prototype.deltaTransformPoint = function (pt) {
      const px = pt ? (Number(pt.x) || 0) : 0;
      const py = pt ? (Number(pt.y) || 0) : 0;
      return new Point(this.a * px + this.c * py, this.b * px + this.d * py);
    };

    function ColorTransform(rm, gm, bm, am, ro, go, bo, ao) {
      this.redMultiplier = rm === undefined ? 1 : Number(rm);
      this.greenMultiplier = gm === undefined ? 1 : Number(gm);
      this.blueMultiplier = bm === undefined ? 1 : Number(bm);
      this.alphaMultiplier = am === undefined ? 1 : Number(am);
      this.redOffset = Number(ro) || 0;
      this.greenOffset = Number(go) || 0;
      this.blueOffset = Number(bo) || 0;
      this.alphaOffset = Number(ao) || 0;
      return this;
    }
    ColorTransform.prototype.concat = function (second) {
      if (!second) return;
      this.redOffset += this.redMultiplier * (Number(second.redOffset) || 0);
      this.greenOffset += this.greenMultiplier * (Number(second.greenOffset) || 0);
      this.blueOffset += this.blueMultiplier * (Number(second.blueOffset) || 0);
      this.alphaOffset += this.alphaMultiplier * (Number(second.alphaOffset) || 0);
      this.redMultiplier *= second.redMultiplier === undefined ? 1 : Number(second.redMultiplier);
      this.greenMultiplier *= second.greenMultiplier === undefined ? 1 : Number(second.greenMultiplier);
      this.blueMultiplier *= second.blueMultiplier === undefined ? 1 : Number(second.blueMultiplier);
      this.alphaMultiplier *= second.alphaMultiplier === undefined ? 1 : Number(second.alphaMultiplier);
    };
    Object.defineProperty(ColorTransform.prototype, 'rgb', {
      enumerable: true,
      configurable: true,
      get() {
        return ((((this.redOffset | 0) & 0xff) << 16) | (((this.greenOffset | 0) & 0xff) << 8) | ((this.blueOffset | 0) & 0xff)) >>> 0;
      },
      set(v) {
        const u = (Number(v) || 0) >>> 0;
        this.redMultiplier = 0; this.greenMultiplier = 0; this.blueMultiplier = 0;
        this.redOffset = (u >>> 16) & 0xff;
        this.greenOffset = (u >>> 8) & 0xff;
        this.blueOffset = u & 0xff;
      },
    });
    Object.defineProperty(ColorTransform.prototype, 'color', {
      enumerable: true,
      configurable: true,
      get() { return this.rgb; },
      set(v) { this.rgb = v; },
    });

    return { Point, Rectangle, Matrix, ColorTransform };
  }

  // --- Shared BitmapData ARGB Pixel Operations (Flash 8 AVM1 + AS3 AVM2) ---
  function _clampByte(v) {
    return v <= 0 ? 0 : (v >= 255 ? 255 : (v | 0));
  }

  function bmdCopyPixels(dstBmd, srcBmd, srcRect, destPt, alphaBmd, alphaPt, mergeAlpha) {
    if (!dstBmd || dstBmd._disposed || !srcBmd || !srcBmd._isBitmapData || srcBmd._disposed || !srcRect || !destPt) return false;
    const sx0 = Math.floor(Number(srcRect.x) || 0);
    const sy0 = Math.floor(Number(srcRect.y) || 0);
    const sw = Math.floor(Number(srcRect.width) || 0);
    const sh = Math.floor(Number(srcRect.height) || 0);
    const dx0 = Math.floor(Number(destPt.x) || 0);
    const dy0 = Math.floor(Number(destPt.y) || 0);
    if (sw <= 0 || sh <= 0) return false;
    const dst = dstBmd._ensurePixels();
    const rawSrc = srcBmd._ensurePixels();
    const src = srcBmd === dstBmd ? new Uint32Array(rawSrc) : rawSrc;
    const hasMask = Boolean(alphaBmd && alphaBmd._isBitmapData && !alphaBmd._disposed);
    const maskPx = hasMask ? (alphaBmd === dstBmd ? new Uint32Array(dst) : alphaBmd._ensurePixels()) : null;
    const ax0 = hasMask && alphaPt ? Math.floor(Number(alphaPt.x) || 0) : 0;
    const ay0 = hasMask && alphaPt ? Math.floor(Number(alphaPt.y) || 0) : 0;
    const doMerge = Boolean(mergeAlpha);
    for (let ry = 0; ry < sh; ry++) {
      const sy = sy0 + ry;
      const dy = dy0 + ry;
      if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= dstBmd.height) continue;
      const sRow = sy * srcBmd.width;
      const dRow = dy * dstBmd.width;
      const ay = hasMask ? (ay0 + ry) : 0;
      const aRow = hasMask ? ay * alphaBmd.width : 0;
      for (let rx = 0; rx < sw; rx++) {
        const sx = sx0 + rx;
        const dx = dx0 + rx;
        if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= dstBmd.width) continue;
        let sp = src[sRow + sx] >>> 0;
        let sa = (sp >>> 24) & 0xff;
        if (hasMask) {
          const ax = ax0 + rx;
          const ma = (ax >= 0 && ax < alphaBmd.width && ay >= 0 && ay < alphaBmd.height)
            ? ((maskPx[aRow + ax] >>> 24) & 0xff)
            : 0;
          sa = ((sa * ma) / 255) | 0;
          sp = ((sa << 24) | (sp & 0x00ffffff)) >>> 0;
        }
        if (doMerge && sa < 255) {
          if (sa === 0) continue;
          const dp = dst[dRow + dx] >>> 0;
          const inv = 255 - sa;
          const da = (dp >>> 24) & 0xff;
          const sr = (sp >>> 16) & 0xff, sg = (sp >>> 8) & 0xff, sb = sp & 0xff;
          const dr = (dp >>> 16) & 0xff, dg = (dp >>> 8) & 0xff, db = dp & 0xff;
          const outA = Math.min(255, sa + (((da * inv) / 255) | 0));
          const r = Math.min(255, (((sr * sa + dr * inv) / 255) | 0));
          const g = Math.min(255, (((sg * sa + dg * inv) / 255) | 0));
          const b = Math.min(255, (((sb * sa + db * inv) / 255) | 0));
          dst[dRow + dx] = (((dstBmd.transparent ? outA : 255) << 24) | (r << 16) | (g << 8) | b) >>> 0;
        } else {
          dst[dRow + dx] = dstBmd.transparent ? sp : ((sp | 0xff000000) >>> 0);
        }
      }
    }
    return true;
  }

  function bmdColorTransform(bmd, rect, ct) {
    if (!bmd || bmd._disposed || !rect || !ct) return false;
    const x0 = Math.max(0, Math.floor(Number(rect.x) || 0));
    const y0 = Math.max(0, Math.floor(Number(rect.y) || 0));
    const x1 = Math.min(bmd.width, Math.floor((Number(rect.x) || 0) + (Number(rect.width) || 0)));
    const y1 = Math.min(bmd.height, Math.floor((Number(rect.y) || 0) + (Number(rect.height) || 0)));
    if (x1 <= x0 || y1 <= y0) return false;
    const rm = ct.redMultiplier === undefined ? 1 : Number(ct.redMultiplier);
    const gm = ct.greenMultiplier === undefined ? 1 : Number(ct.greenMultiplier);
    const bm = ct.blueMultiplier === undefined ? 1 : Number(ct.blueMultiplier);
    const am = ct.alphaMultiplier === undefined ? 1 : Number(ct.alphaMultiplier);
    const ro = Number(ct.redOffset) || 0;
    const go = Number(ct.greenOffset) || 0;
    const bo = Number(ct.blueOffset) || 0;
    const ao = Number(ct.alphaOffset) || 0;
    const px = bmd._ensurePixels();
    for (let y = y0; y < y1; y++) {
      const row = y * bmd.width;
      for (let x = x0; x < x1; x++) {
        const c = px[row + x] >>> 0;
        const a = bmd.transparent ? _clampByte(((c >>> 24) & 0xff) * am + ao) : 255;
        const r = _clampByte(((c >>> 16) & 0xff) * rm + ro);
        const g = _clampByte(((c >>> 8) & 0xff) * gm + go);
        const b = _clampByte((c & 0xff) * bm + bo);
        px[row + x] = ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
      }
    }
    return true;
  }

  function bmdScroll(bmd, dx, dy) {
    if (!bmd || bmd._disposed) return false;
    const ix = dx | 0;
    const iy = dy | 0;
    if (ix === 0 && iy === 0) return false;
    const w = bmd.width;
    const h = bmd.height;
    const px = bmd._ensurePixels();
    const copy = new Uint32Array(px);
    for (let y = 0; y < h; y++) {
      const sy = y - iy;
      if (sy < 0 || sy >= h) continue;
      const dRow = y * w;
      const sRow = sy * w;
      for (let x = 0; x < w; x++) {
        const sx = x - ix;
        if (sx < 0 || sx >= w) continue;
        px[dRow + x] = copy[sRow + sx];
      }
    }
    return true;
  }

  function bmdFloodFill(bmd, x, y, color) {
    if (!bmd || bmd._disposed) return false;
    const sx = x | 0;
    const sy = y | 0;
    const w = bmd.width;
    const h = bmd.height;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
    const px = bmd._ensurePixels();
    const raw = Number(color) >>> 0;
    const fill = bmd.transparent ? raw : ((raw | 0xff000000) >>> 0);
    const target = px[sy * w + sx] >>> 0;
    if (target === fill) return false;
    const stack = [sx, sy];
    while (stack.length > 0) {
      const cy = stack.pop();
      const cx = stack.pop();
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      const idx = cy * w + cx;
      if ((px[idx] >>> 0) !== target) continue;
      let lx = cx;
      while (lx > 0 && (px[cy * w + lx - 1] >>> 0) === target) lx--;
      let rx = cx;
      while (rx + 1 < w && (px[cy * w + rx + 1] >>> 0) === target) rx++;
      let upSpan = false;
      let dnSpan = false;
      for (let i = lx; i <= rx; i++) {
        px[cy * w + i] = fill;
        if (cy > 0) {
          const matchUp = (px[(cy - 1) * w + i] >>> 0) === target;
          if (matchUp && !upSpan) { stack.push(i, cy - 1); upSpan = true; }
          else if (!matchUp) upSpan = false;
        }
        if (cy + 1 < h) {
          const matchDn = (px[(cy + 1) * w + i] >>> 0) === target;
          if (matchDn && !dnSpan) { stack.push(i, cy + 1); dnSpan = true; }
          else if (!matchDn) dnSpan = false;
        }
      }
    }
    return true;
  }

  function bmdNoise(bmd, randomSeed, low, high, channelOptions, grayScale) {
    if (!bmd || bmd._disposed) return false;
    const lo = _clampByte(low === undefined ? 0 : Number(low));
    const hi = Math.max(lo, _clampByte(high === undefined ? 255 : Number(high)));
    const span = hi - lo + 1;
    const ch = channelOptions === undefined ? 7 : (Number(channelOptions) | 0);
    const gray = Boolean(grayScale);
    let seed = (Number(randomSeed) | 0) || 1;
    const nextByte = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      return lo + (((seed >>> 16) & 0x7fff) % span);
    };
    const px = bmd._ensurePixels();
    const n = px.length;
    for (let i = 0; i < n; i++) {
      let r = 0, g = 0, b = 0;
      if (gray) {
        const v = nextByte();
        r = g = b = v;
      } else {
        if (ch & 1) r = nextByte();
        if (ch & 2) g = nextByte();
        if (ch & 4) b = nextByte();
      }
      const a = bmd.transparent && (ch & 8) ? nextByte() : 255;
      px[i] = ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
    }
    return true;
  }

  function bmdCopyChannel(dstBmd, srcBmd, srcRect, destPt, srcChannel, destChannel) {
    if (!dstBmd || dstBmd._disposed || !srcBmd || !srcBmd._isBitmapData || srcBmd._disposed || !srcRect || !destPt) return false;
    const shiftOf = (ch) => (ch === 1 ? 16 : ch === 2 ? 8 : ch === 4 ? 0 : ch === 8 ? 24 : -1);
    const sShift = shiftOf(Number(srcChannel) | 0);
    const dShift = shiftOf(Number(destChannel) | 0);
    if (sShift < 0 || dShift < 0) return false;
    const sx0 = Math.floor(Number(srcRect.x) || 0);
    const sy0 = Math.floor(Number(srcRect.y) || 0);
    const sw = Math.floor(Number(srcRect.width) || 0);
    const sh = Math.floor(Number(srcRect.height) || 0);
    const dx0 = Math.floor(Number(destPt.x) || 0);
    const dy0 = Math.floor(Number(destPt.y) || 0);
    if (sw <= 0 || sh <= 0) return false;
    const dst = dstBmd._ensurePixels();
    const rawSrc = srcBmd._ensurePixels();
    const src = srcBmd === dstBmd ? new Uint32Array(rawSrc) : rawSrc;
    const clearMask = (~(0xff << dShift)) >>> 0;
    for (let ry = 0; ry < sh; ry++) {
      const sy = sy0 + ry;
      const dy = dy0 + ry;
      if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= dstBmd.height) continue;
      const sRow = sy * srcBmd.width;
      const dRow = dy * dstBmd.width;
      for (let rx = 0; rx < sw; rx++) {
        const sx = sx0 + rx;
        const dx = dx0 + rx;
        if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= dstBmd.width) continue;
        const val = (src[sRow + sx] >>> sShift) & 0xff;
        const out = ((dst[dRow + dx] & clearMask) | (val << dShift)) >>> 0;
        dst[dRow + dx] = dstBmd.transparent ? out : ((out | 0xff000000) >>> 0);
      }
    }
    return true;
  }

  function bmdThreshold(dstBmd, srcBmd, srcRect, destPt, op, threshold, color, mask, copySource) {
    if (!dstBmd || dstBmd._disposed || !srcBmd || !srcBmd._isBitmapData || srcBmd._disposed || !srcRect || !destPt) return 0;
    const sx0 = Math.floor(Number(srcRect.x) || 0);
    const sy0 = Math.floor(Number(srcRect.y) || 0);
    const sw = Math.floor(Number(srcRect.width) || 0);
    const sh = Math.floor(Number(srcRect.height) || 0);
    const dx0 = Math.floor(Number(destPt.x) || 0);
    const dy0 = Math.floor(Number(destPt.y) || 0);
    if (sw <= 0 || sh <= 0) return 0;
    const dst = dstBmd._ensurePixels();
    const rawSrc = srcBmd._ensurePixels();
    const src = srcBmd === dstBmd ? new Uint32Array(rawSrc) : rawSrc;
    const m = mask === undefined ? 0xffffffff : (Number(mask) >>> 0);
    const th = ((Number(threshold) >>> 0) & m) >>> 0;
    const repRaw = Number(color) >>> 0;
    const rep = dstBmd.transparent ? repRaw : ((repRaw | 0xff000000) >>> 0);
    const doCopy = Boolean(copySource);
    let hits = 0;
    for (let ry = 0; ry < sh; ry++) {
      const sy = sy0 + ry;
      const dy = dy0 + ry;
      if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= dstBmd.height) continue;
      const sRow = sy * srcBmd.width;
      const dRow = dy * dstBmd.width;
      for (let rx = 0; rx < sw; rx++) {
        const sx = sx0 + rx;
        const dx = dx0 + rx;
        if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= dstBmd.width) continue;
        const sp = src[sRow + sx] >>> 0;
        const lhs = (sp & m) >>> 0;
        let pass = false;
        if (op === '<') pass = lhs < th;
        else if (op === '<=') pass = lhs <= th;
        else if (op === '>') pass = lhs > th;
        else if (op === '>=') pass = lhs >= th;
        else if (op === '==') pass = lhs === th;
        else if (op === '!=') pass = lhs !== th;
        if (pass) {
          dst[dRow + dx] = rep;
          hits++;
        } else if (doCopy) {
          dst[dRow + dx] = dstBmd.transparent ? sp : ((sp | 0xff000000) >>> 0);
        }
      }
    }
    return hits;
  }

  function bmdGetColorBoundsRect(bmd, mask, color, findColor, RectCtor) {
    const mkRect = (x, y, w, h) => (RectCtor ? new RectCtor(x, y, w, h) : { x, y, width: w, height: h });
    if (!bmd || bmd._disposed) return mkRect(0, 0, 0, 0);
    const m = Number(mask) >>> 0;
    const target = ((Number(color) >>> 0) & m) >>> 0;
    const wantMatch = findColor === undefined ? true : Boolean(findColor);
    let minX = bmd.width, minY = bmd.height, maxX = -1, maxY = -1;
    for (let y = 0; y < bmd.height; y++) {
      for (let x = 0; x < bmd.width; x++) {
        const v = (bmd.getPixel32(x, y) & m) >>> 0;
        if (wantMatch ? v === target : v !== target) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return mkRect(0, 0, 0, 0);
    return mkRect(minX, minY, maxX - minX + 1, maxY - minY + 1);
  }

  function bmdHitTest(bmd, firstPt, firstAlpha, secondObj, secondPt, secondAlpha) {
    if (!bmd || bmd._disposed || !firstPt || !secondObj) return false;
    const fx = Math.floor(Number(firstPt.x) || 0);
    const fy = Math.floor(Number(firstPt.y) || 0);
    const a1 = Number(firstAlpha) >>> 0;
    if (secondObj._isBitmapData && !secondObj._disposed) {
      const sx = secondPt ? Math.floor(Number(secondPt.x) || 0) : 0;
      const sy = secondPt ? Math.floor(Number(secondPt.y) || 0) : 0;
      const a2 = secondAlpha === undefined ? 1 : (Number(secondAlpha) >>> 0);
      const x0 = Math.max(fx, sx);
      const y0 = Math.max(fy, sy);
      const x1 = Math.min(fx + bmd.width, sx + secondObj.width);
      const y1 = Math.min(fy + bmd.height, sy + secondObj.height);
      for (let wy = y0; wy < y1; wy++) {
        for (let wx = x0; wx < x1; wx++) {
          if (((bmd.getPixel32(wx - fx, wy - fy) >>> 24) & 0xff) >= a1 &&
              ((secondObj.getPixel32(wx - sx, wy - sy) >>> 24) & 0xff) >= a2) {
            return true;
          }
        }
      }
      return false;
    }
    if (typeof secondObj.width === 'number' && typeof secondObj.height === 'number') {
      const x0 = Math.max(0, Math.floor(secondObj.x || 0) - fx);
      const y0 = Math.max(0, Math.floor(secondObj.y || 0) - fy);
      const x1 = Math.min(bmd.width, Math.ceil((secondObj.x || 0) + secondObj.width) - fx);
      const y1 = Math.min(bmd.height, Math.ceil((secondObj.y || 0) + secondObj.height) - fy);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (((bmd.getPixel32(x, y) >>> 24) & 0xff) >= a1) return true;
        }
      }
      return false;
    }
    const px = Math.floor(Number(secondObj.x) || 0) - fx;
    const py = Math.floor(Number(secondObj.y) || 0) - fy;
    if (px < 0 || py < 0 || px >= bmd.width || py >= bmd.height) return false;
    return ((bmd.getPixel32(px, py) >>> 24) & 0xff) >= a1;
  }

  const shared = {
    SVG_NS,
    nowMs,
    countSubtreeElements,
    decodeBase64ToBytes,
    decodeBase64Utf8,
    decodeBase64Json,
    isGzipSwfPayload,
    decompressGzipBytesSync,
    decompressGzipBytesAsync,
    decodeSwfVmProgramSync,
    decodeSwfVmProgramAsync,
    bytesToBase64,
    pngCrc32: _pngCrc32,
    encodeRgbaToPngDataUrl,
    createFlashGeomPrimitives,
    bmdCopyPixels,
    bmdColorTransform,
    bmdScroll,
    bmdFloodFill,
    bmdNoise,
    bmdCopyChannel,
    bmdThreshold,
    bmdGetColorBoundsRect,
    bmdHitTest,
    ADPCM_STEP_TABLE,
    decodeSwfAdpcm,
    parseMpegAudioFrameHeader,
    extractSwfMp3Payload,
    trimAudioBufferForSeek,
    scheduleSwfSoundEnvelope,
    normalizeBlendModeName,
    blendModeToCss,
    applyBlendMode,
    populateClipPathFromSvg,
    CODE_TO_FLASH_KEY,
    KEY_NAME_TO_FLASH_KEY,
    mapEventKeyToFlashCode,
    installPrototypeMethods,
    compileSvgPathForHitTest,
    pointInCompiledPathFill,
    pointOnCompiledPathStroke,
    compileSwfPrimitivesForHitTest,
    testCompiledHitPrims,
    testSvgGeomPoint,
    interpolateMorphPath,
    interpolateMorphColor,
    expandStaticTextShape,
    normalizeScale9Grid,
    remapSvgPathScale9,
    applyScale9ToSvgSubtree,
    hasRtlChars,
    parseFlashHtmlToLines,
    renderFlashHtmlToSvgText,
    appendSurfaceFilterToSvgFilter,
  };

  global.__AST_SWF_SHARED__ = shared;
  if (typeof window !== 'undefined') {
    window.__AST_SWF_SHARED__ = shared;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = shared;
  }
})(typeof window !== 'undefined' ? window : globalThis);
