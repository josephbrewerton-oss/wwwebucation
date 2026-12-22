// src/utils/swf/swfAudioLifter.ts
/**
 * SWF DefineSound Audio Intent Lifter
 *
 * Strips bloated SWF DefineSound PCM (fmt 0/3), IMA ADPCM (fmt 1), and MP3 (fmt 2)
 * sound effects & simple melodies into ~120-500 byte browser-native Web Audio synth
 * primitives ("patch:..." / "melody:..."), dramatically reducing imported SWF size.
 *
 * Complex vocals, polyphonic tracks, or tiny sub-threshold buffers are left untouched
 * so original AudioBuffer playback and existing SWF parity tests stay 100% intact.
 */

import type { SwfSoundDef } from "../swfMediaDecoders";
import {
  decodeAudioArrayBufferToPcm,
  liftPcmToAudioPrimitive,
  type AudioLiftResult,
} from "../audioIntentLifter";

export interface SwfAudioLiftSummary {
  totalSounds: number;
  liftedCount: number;
  fallbackCount: number;
  originalBytes: number;
  liftedBytes: number;
  savedBytes: number;
  details: Array<{
    id: number;
    kind: AudioLiftResult['kind'];
    originalBytes: number;
    liftedBytes: number;
    confidence: number;
  }>;
}

export interface SwfAudioLiftOptions {
  /** Minimum raw audio bytes before stripping b64 (default 2048 B to avoid stripping tiny test buffers) */
  minStripBytes?: number;
  /** Strip even small sounds when explicitly requested (e.g., tests or aggressive strip mode) */
  forceStrip?: boolean;
}

function base64ToUint8(b64: string): Uint8Array {
  if (!b64) return new Uint8Array(0);
  if (typeof Buffer !== "undefined" && typeof Buffer.from === "function") {
    const buf = Buffer.from(b64, "base64");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// SWF IMA ADPCM step tables (identical to static/player/ast-swf-shared.js)
const IMA_STEP_TABLE = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45,
  50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230,
  253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
  1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327,
  3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487,
  12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
];
const IMA_INDEX_TABLES: Record<number, number[]> = {
  2: [-1, 2],
  3: [-1, -1, 2, 4],
  4: [-1, -1, -1, -1, 2, 4, 6, 8],
  5: [-1, -1, -1, -1, -1, -1, -1, -1, 1, 2, 4, 6, 8, 10, 13, 16],
};

function decodeSwfAdpcmMono(bytes: Uint8Array, stereo: boolean, sampleCount: number): Float32Array {
  let bitPos = 0;
  const totalBits = bytes.length * 8;
  const readBits = (n: number): number => {
    if (bitPos + n > totalBits) return 0;
    let val = 0;
    for (let i = 0; i < n; i++) {
      const b = (bytes[bitPos >>> 3] >>> (7 - (bitPos & 7))) & 1;
      val = (val << 1) | b;
      bitPos++;
    }
    return val;
  };

  const codeSize = readBits(2) + 2;
  const idxTable = IMA_INDEX_TABLES[codeSize] || IMA_INDEX_TABLES[4];
  const signBit = 1 << (codeSize - 1);
  const magMask = signBit - 1;
  const channels = stereo ? 2 : 1;
  const maxSamples = Math.min(Math.max(sampleCount || 4096, 64), 44100 * 15);
  const out = new Float32Array(maxSamples);
  let outPos = 0;

  while (outPos < maxSamples && bitPos + channels * 22 <= totalBits) {
    const preds = new Int32Array(channels);
    const idxs = new Int32Array(channels);
    let sum0 = 0;
    for (let c = 0; c < channels; c++) {
      let init = readBits(16);
      if (init & 0x8000) init -= 0x10000;
      preds[c] = init;
      idxs[c] = Math.min(88, Math.max(0, readBits(6)));
      sum0 += init / 32768;
    }
    out[outPos++] = sum0 / channels;

    for (let k = 0; k < 4095 && outPos < maxSamples && bitPos + channels * codeSize <= totalBits; k++) {
      let sum = 0;
      for (let c = 0; c < channels; c++) {
        const code = readBits(codeSize);
        const step = IMA_STEP_TABLE[idxs[c]];
        let diff = step >> (codeSize - 1);
        for (let b = 0; b < codeSize - 1; b++) {
          if (code & (1 << b)) diff += step >> (codeSize - 2 - b);
        }
        preds[c] = code & signBit ? preds[c] - diff : preds[c] + diff;
        if (preds[c] > 32767) preds[c] = 32767;
        else if (preds[c] < -32768) preds[c] = -32768;
        let nextIdx = idxs[c] + idxTable[code & magMask];
        if (nextIdx < 0) nextIdx = 0;
        else if (nextIdx > 88) nextIdx = 88;
        idxs[c] = nextIdx;
        sum += preds[c] / 32768;
      }
      out[outPos++] = sum / channels;
    }
  }

  return out.subarray(0, outPos);
}

function decodeSwfPcmMono(bytes: Uint8Array, is16Bit: boolean, stereo: boolean, littleEndian: boolean): Float32Array {
  const ch = stereo ? 2 : 1;
  const bps = is16Bit ? 2 : 1;
  const stride = ch * bps;
  const frames = Math.floor(bytes.length / stride);
  const out = new Float32Array(frames);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < ch; c++) {
      const off = i * stride + c * bps;
      if (is16Bit) {
        sum += view.getInt16(off, littleEndian) / 32768;
      } else {
        sum += (bytes[off] - 128) / 128;
      }
    }
    out[i] = sum / ch;
  }
  return out;
}

async function decodeSwfSoundDefToPcm(def: SwfSoundDef): Promise<{ samples: Float32Array; sampleRate: number } | null> {
  if (!def.b64) return null;
  const bytes = base64ToUint8(def.b64);
  if (bytes.length === 0) return null;

  if (def.fmt === 0 || def.fmt === 3) {
    return {
      samples: decodeSwfPcmMono(bytes, def.s16 === 1, def.st === 1, def.fmt === 3),
      sampleRate: def.rate || 22050,
    };
  }
  if (def.fmt === 1) {
    return {
      samples: decodeSwfAdpcmMono(bytes, def.st === 1, def.sc || 4096),
      sampleRate: def.rate || 22050,
    };
  }
  if (def.fmt === 2) {
    // MP3 DefineSound: slice clean ArrayBuffer and decode via browser native AudioContext
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return decodeAudioArrayBufferToPcm(ab);
  }
  return null;
}

/**
 * Analyzes SWF DefineSound definitions and strips liftable SFX / simple melodies
 * into compact browser-native Web Audio synth specs ("patch:..." / "melody:...").
 */
export async function liftSwfSoundsMap(
  sounds: Map<number, SwfSoundDef>,
  opts: SwfAudioLiftOptions = {}
): Promise<SwfAudioLiftSummary> {
  const minStripBytes = opts.minStripBytes ?? 2048;
  const forceStrip = Boolean(opts.forceStrip);
  const summary: SwfAudioLiftSummary = {
    totalSounds: sounds.size,
    liftedCount: 0,
    fallbackCount: 0,
    originalBytes: 0,
    liftedBytes: 0,
    savedBytes: 0,
    details: [],
  };

  for (const [id, def] of sounds.entries()) {
    const origB64Len = def.b64 ? def.b64.length : 0;
    const estRawBytes = Math.floor((origB64Len * 3) / 4);
    summary.originalBytes += estRawBytes;

    // Preserve tiny test fixtures unless forceStrip is explicitly enabled
    if (!forceStrip && estRawBytes < minStripBytes) {
      summary.fallbackCount++;
      summary.liftedBytes += estRawBytes;
      summary.details.push({ id, kind: 'raw-fallback', originalBytes: estRawBytes, liftedBytes: estRawBytes, confidence: 0 });
      continue;
    }

    try {
      const decoded = await decodeSwfSoundDefToPcm(def);
      if (!decoded || decoded.samples.length < 32) {
        summary.fallbackCount++;
        summary.liftedBytes += estRawBytes;
        summary.details.push({ id, kind: 'raw-fallback', originalBytes: estRawBytes, liftedBytes: estRawBytes, confidence: 0 });
        continue;
      }

      const lifted = liftPcmToAudioPrimitive(decoded.samples, decoded.sampleRate, {
        originalBytes: estRawBytes,
      });

      const worthwhile =
        (lifted.kind === 'sfx' || lifted.kind === 'melody') &&
        lifted.confidence >= 0.58 &&
        lifted.spec.length > 0 &&
        (forceStrip || lifted.spec.length < estRawBytes * 0.45);

      if (worthwhile) {
        def.lifted = lifted.spec;
        def.b64 = '';
        summary.liftedCount++;
        summary.liftedBytes += lifted.spec.length;
        summary.savedBytes += Math.max(0, estRawBytes - lifted.spec.length);
        summary.details.push({
          id,
          kind: lifted.kind,
          originalBytes: estRawBytes,
          liftedBytes: lifted.spec.length,
          confidence: lifted.confidence,
        });
      } else {
        summary.fallbackCount++;
        summary.liftedBytes += estRawBytes;
        summary.details.push({
          id,
          kind: 'raw-fallback',
          originalBytes: estRawBytes,
          liftedBytes: estRawBytes,
          confidence: lifted.confidence,
        });
      }
    } catch {
      summary.fallbackCount++;
      summary.liftedBytes += estRawBytes;
      summary.details.push({ id, kind: 'raw-fallback', originalBytes: estRawBytes, liftedBytes: estRawBytes, confidence: 0 });
    }
  }

  return summary;
}
