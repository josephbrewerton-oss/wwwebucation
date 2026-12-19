/**
 * src/utils/swf/swfBinaryReader.ts
 *
 * Low-level SWF bitstream reader, zlib decompression, base64 codecs,
 * surface filter list parsing, blend-mode CSS mapping, and Flash keycode helpers.
 */

import type {
  SwfColorTransform,
  SwfKeyBindingSpec,
  SwfMatrix,
  SwfSurfaceFilter,
  SwfXmpMetadata,
} from "./swfTypes";

export class BitReader {
  private buffer: Uint8Array;
  private bytePos: number = 0;
  private bitPos: number = 0;

  constructor(buffer: Uint8Array, startOffset = 0) {
    this.buffer = buffer;
    this.bytePos = startOffset;
    this.bitPos = 0;
  }

  get length(): number {
    return this.buffer.length;
  }

  get bytes(): Uint8Array {
    return this.buffer;
  }

  get offset(): number {
    return this.bytePos;
  }

  set offset(val: number) {
    this.bytePos = val;
    this.bitPos = 0;
  }

  readUI8(): number {
    this.syncBits();
    if (this.bytePos >= this.buffer.length) return 0;
    return this.buffer[this.bytePos++];
  }

  readUI16(): number {
    this.syncBits();
    if (this.bytePos + 1 >= this.buffer.length) return 0;
    const v = this.buffer[this.bytePos] | (this.buffer[this.bytePos + 1] << 8);
    this.bytePos += 2;
    return v;
  }

  readSI16(): number {
    const v = this.readUI16();
    return v & 0x8000 ? v - 0x10000 : v;
  }

  readUI32(): number {
    this.syncBits();
    if (this.bytePos + 3 >= this.buffer.length) return 0;
    const v = (
      this.buffer[this.bytePos] |
      (this.buffer[this.bytePos + 1] << 8) |
      (this.buffer[this.bytePos + 2] << 16) |
      (this.buffer[this.bytePos + 3] << 24)
    ) >>> 0;
    this.bytePos += 4;
    return v;
  }

  readSI32(): number {
    const u = this.readUI32();
    return u > 0x7fffffff ? u - 0x100000000 : u;
  }

  readFloat32(): number {
    this.syncBits();
    if (this.bytePos + 3 >= this.buffer.length) return 0;
    const buf = new ArrayBuffer(4);
    const u8 = new Uint8Array(buf);
    u8[0] = this.buffer[this.bytePos++];
    u8[1] = this.buffer[this.bytePos++];
    u8[2] = this.buffer[this.bytePos++];
    u8[3] = this.buffer[this.bytePos++];
    return new DataView(buf).getFloat32(0, true);
  }

  /**
   * Reads a SWF AVM1 IEEE-754 double (swapped 32-bit words: high word first, low word second).
   */
  readDouble(): number {
    this.syncBits();
    if (this.bytePos + 7 >= this.buffer.length) return 0;
    const buf = new ArrayBuffer(8);
    const u8 = new Uint8Array(buf);
    // SWF stores bytes [4,5,6,7, 0,1,2,3] relative to standard little-endian float64
    u8[4] = this.buffer[this.bytePos++];
    u8[5] = this.buffer[this.bytePos++];
    u8[6] = this.buffer[this.bytePos++];
    u8[7] = this.buffer[this.bytePos++];
    u8[0] = this.buffer[this.bytePos++];
    u8[1] = this.buffer[this.bytePos++];
    u8[2] = this.buffer[this.bytePos++];
    u8[3] = this.buffer[this.bytePos++];
    return new DataView(buf).getFloat64(0, true);
  }

  readString(): string {
    this.syncBits();
    let str = '';
    while (this.bytePos < this.buffer.length) {
      const b = this.buffer[this.bytePos++];
      if (b === 0) break;
      str += String.fromCharCode(b);
    }
    return str;
  }

  readBytes(count: number): Uint8Array {
    this.syncBits();
    const end = Math.min(this.bytePos + count, this.buffer.length);
    const sub = this.buffer.slice(this.bytePos, end);
    this.bytePos = end;
    return sub;
  }

  sliceBytes(start: number, end: number): Uint8Array {
    const s = Math.max(0, Math.min(start, this.buffer.length));
    const e = Math.max(s, Math.min(end, this.buffer.length));
    return this.buffer.subarray(s, e);
  }

  syncBits(): void {
    if (this.bitPos > 0) {
      this.bytePos++;
      this.bitPos = 0;
    }
  }

  readUBits(nbits: number): number {
    if (nbits === 0) return 0;
    let res = 0;
    for (let i = 0; i < nbits; i++) {
      if (this.bytePos >= this.buffer.length) return res;
      const bit = (this.buffer[this.bytePos] >> (7 - this.bitPos)) & 1;
      res = res * 2 + bit;
      this.bitPos++;
      if (this.bitPos === 8) {
        this.bitPos = 0;
        this.bytePos++;
      }
    }
    return res;
  }

  readSBits(nbits: number): number {
    if (nbits === 0) return 0;
    const val = this.readUBits(nbits);
    const signBit = Math.pow(2, nbits - 1);
    if (val >= signBit) {
      return val - Math.pow(2, nbits);
    }
    return val;
  }

  readRect(): { xMin: number; xMax: number; yMin: number; yMax: number; width: number; height: number } {
    this.syncBits();
    const nbits = this.readUBits(5);
    const xMin = this.readSBits(nbits) / 20; // 20 twips = 1 pixel
    const xMax = this.readSBits(nbits) / 20;
    const yMin = this.readSBits(nbits) / 20;
    const yMax = this.readSBits(nbits) / 20;
    this.syncBits();
    return {
      xMin,
      xMax,
      yMin,
      yMax,
      width: Math.abs(xMax - xMin),
      height: Math.abs(yMax - yMin),
    };
  }

  readMatrix(): { scaleX: number; scaleY: number; rotateSkew0: number; rotateSkew1: number; transX: number; transY: number } {
    this.syncBits();
    let scaleX = 1;
    let scaleY = 1;
    const hasScale = this.readUBits(1) === 1;
    if (hasScale) {
      const nScaleBits = this.readUBits(5);
      scaleX = this.readSBits(nScaleBits) / 65536;
      scaleY = this.readSBits(nScaleBits) / 65536;
    }

    let rotateSkew0 = 0;
    let rotateSkew1 = 0;
    const hasRotate = this.readUBits(1) === 1;
    if (hasRotate) {
      const nRotateBits = this.readUBits(5);
      rotateSkew0 = this.readSBits(nRotateBits) / 65536;
      rotateSkew1 = this.readSBits(nRotateBits) / 65536;
    }

    const nTransBits = this.readUBits(5);
    const transX = this.readSBits(nTransBits) / 20;
    const transY = this.readSBits(nTransBits) / 20;
    this.syncBits();

    return { scaleX, scaleY, rotateSkew0, rotateSkew1, transX, transY };
  }

  readCXForm(withAlpha = true): SwfColorTransform {
    this.syncBits();
    const hasAddTerms = this.readUBits(1) === 1;
    const hasMultTerms = this.readUBits(1) === 1;
    const nBits = this.readUBits(4);
    let rMult = 256, gMult = 256, bMult = 256, aMult = 256;
    let rAdd = 0, gAdd = 0, bAdd = 0, aAdd = 0;
    if (hasMultTerms) {
      rMult = this.readSBits(nBits);
      gMult = this.readSBits(nBits);
      bMult = this.readSBits(nBits);
      if (withAlpha) aMult = this.readSBits(nBits);
    }
    if (hasAddTerms) {
      rAdd = this.readSBits(nBits);
      gAdd = this.readSBits(nBits);
      bAdd = this.readSBits(nBits);
      if (withAlpha) aAdd = this.readSBits(nBits);
    }
    this.syncBits();
    const alpha = Math.max(0, Math.min(1, (aMult / 256) + (aAdd / 255)));
    return { rMult, gMult, bMult, aMult, rAdd, gAdd, bAdd, aAdd, alpha };
  }

  readRGBA(withAlpha = true): string {
    this.syncBits();
    const r = this.readUI8();
    const g = this.readUI8();
    const b = this.readUI8();
    const a = withAlpha ? (this.readUI8() / 255) : 1;
    return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})` : `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
}

/**
 * Decompresses CWS (zlib-compressed) SWF payloads using Node zlib or browser's DecompressionStream.
 */
export async function decompressSwfPayload(compressed: Uint8Array): Promise<Uint8Array> {
  // 1. Try Node.js native zlib if running in server / test environment
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const zlibModule = await import('node:zlib');
      const zlib = zlibModule.default || zlibModule;
      const buf = Buffer.from(compressed);
      try {
        const decomp = zlib.inflateSync(buf);
        return new Uint8Array(decomp.buffer, decomp.byteOffset, decomp.byteLength);
      } catch {
        const rawDeflate = buf.subarray(2, buf.length - 4);
        const decomp = zlib.inflateRawSync(rawDeflate);
        return new Uint8Array(decomp.buffer, decomp.byteOffset, decomp.byteLength);
      }
    } catch (_) {}
  }

  // 2. Try native Web DecompressionStream API in browser (with timeout guard against trailing-byte stalls)
  if (typeof DecompressionStream !== 'undefined') {
    const inflateWithStream = async (bytes: Uint8Array, format: 'deflate' | 'deflate-raw'): Promise<Uint8Array> => {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();
      const chunks: Uint8Array[] = [];
      let totalLen = 0;

      const writePromise = writer.write(bytes as unknown as BufferSource).then(() => writer.close()).catch(() => {});
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        reader.cancel().catch(() => {});
      }, 4000);

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            chunks.push(value);
            totalLen += value.byteLength;
          }
        }
      } catch (readErr) {
        if (totalLen === 0 || timedOut) {
          clearTimeout(timer);
          throw readErr;
        }
        // Tolerate trailing garbage bytes after a valid zlib stream end (common in real Flash CWS files)
      } finally {
        clearTimeout(timer);
        await writePromise;
      }

      if (timedOut && totalLen === 0) {
        throw new Error(`DecompressionStream(${format}) timed out.`);
      }
      const out = new Uint8Array(totalLen);
      let off = 0;
      for (const c of chunks) {
        out.set(c, off);
        off += c.byteLength;
      }
      return out;
    };

    try {
      return await inflateWithStream(compressed, 'deflate');
    } catch {
      try {
        const rawDeflate = compressed.length > 6 ? compressed.slice(2, compressed.length - 4) : compressed.slice(2);
        return await inflateWithStream(rawDeflate, 'deflate-raw');
      } catch (err) {
        console.warn('[SWF-Parser] DecompressionStream error, trying fallback:', err);
      }
    }
  }

  throw new Error('Could not decompress zlib-encoded SWF binary in this environment.');
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (!bytes || bytes.length === 0) return '';
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    out += alphabet[b0 >> 2];
    out += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < len ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < len ? alphabet[b2 & 63] : '=';
  }
  return out;
}

export function utf8ToBase64(str: string): string {
  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  if (typeof TextEncoder !== 'undefined') {
    return bytesToBase64(new TextEncoder().encode(str));
  }
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i) & 0xff;
  return bytesToBase64(bytes);
}

/**
 * Compresses a UTF-8 string using zero-dependency native gzip (Node zlib or Web CompressionStream).
 * Returns null if gzip is unavailable in the current environment.
 */
export async function compressGzipUtf8(str: string): Promise<Uint8Array | null> {
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const zlibModule = await import('node:zlib');
      const zlib = zlibModule.default || zlibModule;
      const out = zlib.gzipSync(Buffer.from(str, 'utf8'), { level: 6 });
      return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
    } catch (_) {}
  }

  if (typeof CompressionStream !== 'undefined' && typeof TextEncoder !== 'undefined') {
    try {
      const input = new TextEncoder().encode(str);
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      const reader = cs.readable.getReader();
      const chunks: Uint8Array[] = [];
      let totalLen = 0;
      const writePromise = writer.write(input as unknown as BufferSource).then(() => writer.close()).catch(() => {});
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          chunks.push(value);
          totalLen += value.byteLength;
        }
      }
      await writePromise;
      const merged = new Uint8Array(totalLen);
      let off = 0;
      for (const c of chunks) {
        merged.set(c, off);
        off += c.byteLength;
      }
      return merged;
    } catch (_) {}
  }

  return null;
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function extractRdfElementValue(xml: string, tagNames: string[], maxLen: number): string | undefined {
  for (const tag of tagNames) {
    const openRe = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
    const match = openRe.exec(xml);
    if (!match || !match[1]) continue;
    const inner = match[1];
    // Prefer <rdf:li> entries inside rdf:Alt / rdf:Seq / rdf:Bag when present
    const liMatches: string[] = [];
    const liRe = /<rdf:li(?:\s[^>]*)?>([\s\S]*?)<\/rdf:li>/gi;
    let lm: RegExpExecArray | null;
    while ((lm = liRe.exec(inner)) !== null) {
      const cleaned = decodeXmlEntities(lm[1].replace(/<[^>]*>/g, ' '))
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned) liMatches.push(cleaned);
    }
    let val = '';
    if (liMatches.length > 0) {
      val = tag.toLowerCase().includes('creator') ? liMatches.join(', ') : liMatches[0];
    } else {
      val = decodeXmlEntities(inner.replace(/<[^>]*>/g, ' '))
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    if (val) {
      return val.length > maxLen ? val.slice(0, maxLen).trim() : val;
    }
  }
  return undefined;
}

/**
 * Extracts Dublin Core / XMP title, description, and creator from SWF Tag 77 (Metadata) XML.
 */
export function parseSwfXmpMetadata(xml: string): SwfXmpMetadata | undefined {
  if (!xml || xml.length < 10) return undefined;
  const bounded = xml.length > 128 * 1024 ? xml.slice(0, 128 * 1024) : xml;
  const title = extractRdfElementValue(bounded, ['dc:title', 'xmp:Title', 'rdf:title'], 120);
  const description = extractRdfElementValue(bounded, ['dc:description', 'xmp:Description'], 320);
  const creator = extractRdfElementValue(bounded, ['dc:creator', 'xmp:CreatorTool'], 120);
  if (!title && !description && !creator) return undefined;
  const out: SwfXmpMetadata = {};
  if (title) out.title = title;
  if (description) out.description = description;
  if (creator) out.creator = creator;
  return out;
}

export function swfBlendModeToCss(bm?: number): string {
  switch (bm) {
    case 3: return 'multiply';
    case 4: return 'screen';
    case 5: return 'lighten';
    case 6: return 'darken';
    case 7: return 'difference';
    case 8: return 'plus-lighter';
    case 9: return 'difference';
    case 10: return 'exclusion';
    case 13: return 'overlay';
    case 14: return 'hard-light';
    default: return '';
  }
}

export function sanitizeAstIdent(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+/, '');
  return cleaned || 'v';
}

/**
 * Sanitizes an ActionScript variable identifier while preserving a legitimate leading
 * underscore (e.g. `_score` stays distinct from `score`) and blocking prototype-hazard keys.
 */
export function sanitizeAstVarIdent(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed === '__proto__' || trimmed === 'constructor' || trimmed === 'prototype') {
    return 'v';
  }
  const hasLeadingUnderscore = trimmed.startsWith('_');
  const cleaned = trimmed.replace(/[^a-zA-Z0-9_]/g, '_');
  const result = hasLeadingUnderscore ? cleaned.replace(/^_+/, '_') : cleaned.replace(/^_+/, '');
  if (!result || result === '_' || result === '__proto__' || result === 'constructor' || result === 'prototype') {
    return 'v';
  }
  return result;
}

export function mapFlashKeyCode(keyCode: number): SwfKeyBindingSpec {
  switch (keyCode) {
    case 37: return { keyCode, domCode: 'ArrowLeft', varName: 'key_left' };
    case 38: return { keyCode, domCode: 'ArrowUp', varName: 'key_up' };
    case 39: return { keyCode, domCode: 'ArrowRight', varName: 'key_right' };
    case 40: return { keyCode, domCode: 'ArrowDown', varName: 'key_down' };
    case 32: return { keyCode, domCode: 'Space', varName: 'key_space' };
    case 8: return { keyCode, domCode: 'Backspace', varName: 'key_backspace' };
    case 9: return { keyCode, domCode: 'Tab', varName: 'key_tab' };
    case 13: return { keyCode, domCode: 'Enter', varName: 'key_enter' };
    case 16: return { keyCode, domCode: 'ShiftLeft', varName: 'key_shift' };
    case 17: return { keyCode, domCode: 'ControlLeft', varName: 'key_ctrl' };
    case 27: return { keyCode, domCode: 'Escape', varName: 'key_escape' };
    case 46: return { keyCode, domCode: 'Delete', varName: 'key_delete' };
    default: {
      if (keyCode >= 65 && keyCode <= 90) {
        const ch = String.fromCharCode(keyCode);
        return { keyCode, domCode: `Key${ch}`, varName: `key_${ch.toLowerCase()}` };
      }
      if (keyCode >= 97 && keyCode <= 122) {
        const ch = String.fromCharCode(keyCode - 32);
        return { keyCode, domCode: `Key${ch}`, varName: `key_${ch.toLowerCase()}` };
      }
      if (keyCode >= 48 && keyCode <= 57) {
        const ch = String.fromCharCode(keyCode);
        return { keyCode, domCode: `Digit${ch}`, varName: `key_${ch}` };
      }
      return { keyCode, domCode: `KeyCode${keyCode}`, varName: `key_${keyCode}` };
    }
  }
}

export function domKeyFromDomCode(domCode: string): string {
  if (/^Key([A-Z])$/.test(domCode)) return domCode.slice(3).toLowerCase();
  if (/^Digit([0-9])$/.test(domCode)) return domCode.slice(5);
  if (domCode === 'Space') return ' ';
  return domCode;
}

export function mapSwfButtonKeyCode(btnKeyCode: number): SwfKeyBindingSpec {
  // SWF DefineButton2 CondKeyPress uses Flash special codes 1..19 and ASCII 32..126
  switch (btnKeyCode) {
    case 1: return mapFlashKeyCode(37); // Left
    case 2: return mapFlashKeyCode(39); // Right
    case 8: return mapFlashKeyCode(8);  // Backspace
    case 13: return mapFlashKeyCode(13); // Enter
    case 14: return mapFlashKeyCode(38); // Up
    case 15: return mapFlashKeyCode(40); // Down
    case 18: return mapFlashKeyCode(9);  // Tab
    case 19: return mapFlashKeyCode(27); // Escape
    default: return mapFlashKeyCode(btnKeyCode);
  }
}

export function parseSwfFilterList(reader: BitReader, tagEndOffset: number): SwfSurfaceFilter[] {
  const filters: SwfSurfaceFilter[] = [];
  if (reader.offset >= tagEndOffset) return filters;
  const count = reader.readUI8();
  const readFixed16 = () => {
    const lo = reader.readUI16();
    const hi = reader.readSI16();
    return Number((hi + lo / 65536).toFixed(2));
  };
  const readFixed8 = () => {
    const v = reader.readSI16();
    return Number((v / 256).toFixed(2));
  };
  const readF32 = () => {
    const b = reader.readBytes(4);
    const dv = new DataView(b.buffer, b.byteOffset, 4);
    return Number(dv.getFloat32(0, true).toFixed(4));
  };

  for (let i = 0; i < count && reader.offset < tagEndOffset; i++) {
    const filterId = reader.readUI8();
    if (filterId === 0 && reader.offset + 23 <= tagEndOffset) {
      // DropShadowFilter: RGBA(4)+BlurX(4)+BlurY(4)+Angle(4)+Dist(4)+Strength(2)+Flags(1) = 23
      const c = reader.readRGBA(true);
      const bx = Math.max(0, readFixed16());
      const by = Math.max(0, readFixed16());
      const ang = readFixed16();
      const d = readFixed16();
      const s = readFixed8();
      reader.readUI8(); // flags
      filters.push({ t: 'ds', c, bx, by, ang, d, s });
    } else if (filterId === 1 && reader.offset + 9 <= tagEndOffset) {
      // BlurFilter: BlurX(4)+BlurY(4)+Flags(1) = 9
      const bx = Math.max(0, readFixed16());
      const by = Math.max(0, readFixed16());
      reader.readUI8(); // flags
      filters.push({ t: 'bl', bx, by });
    } else if (filterId === 2 && reader.offset + 15 <= tagEndOffset) {
      // GlowFilter: RGBA(4)+BlurX(4)+BlurY(4)+Strength(2)+Flags(1) = 15
      const c = reader.readRGBA(true);
      const bx = Math.max(0, readFixed16());
      const by = Math.max(0, readFixed16());
      const s = readFixed8();
      reader.readUI8(); // flags
      filters.push({ t: 'gl', c, bx, by, s });
    } else if (filterId === 3) {
      // BevelFilter: 27 bytes
      reader.readBytes(27);
    } else if (filterId === 4 || filterId === 7) {
      // GradientGlowFilter / GradientBevelFilter
      const numColors = reader.readUI8();
      reader.readBytes(numColors * 5 + 19);
    } else if (filterId === 5 && reader.offset + 2 <= tagEndOffset) {
      // ConvolutionFilter: MatrixX(1)+MatrixY(1)+Divisor(f32)+Bias(f32)+Matrix(mx*my*f32)+DefaultColor(RGBA)+Flags(1)
      const mx = reader.readUI8();
      const my = reader.readUI8();
      const needed = 8 + mx * my * 4 + 5;
      if (reader.offset + needed <= tagEndOffset) {
        const dv = readF32();
        const bi = readF32();
        const m: number[] = [];
        for (let k = 0; k < mx * my; k++) m.push(readF32());
        const c = reader.readRGBA(true);
        const flags = reader.readUI8();
        const pa = (flags & 0x01) !== 0;
        if (mx >= 1 && mx <= 7 && my >= 1 && my <= 7) {
          filters.push({ t: 'cv', mx, my, dv, bi, m, c, pa });
        }
      } else {
        break;
      }
    } else if (filterId === 6 && reader.offset + 80 <= tagEndOffset) {
      // ColorMatrixFilter: 20 float32 values
      const m: number[] = [];
      for (let k = 0; k < 20; k++) m.push(readF32());
      filters.push({ t: 'cm', m });
    } else {
      break;
    }
  }
  return filters;
}

export function skipSwfFilterList(reader: BitReader, tagEndOffset: number): void {
  parseSwfFilterList(reader, tagEndOffset);
}

export function formatSwfNum(n: number): string {
  const cleaned = Math.abs(n) < 1e-6 ? 0 : Number(n.toFixed(4));
  return String(cleaned === 0 ? 0 : cleaned);
}

export function formatMatrixAttr(m: SwfMatrix): string {
  return `matrix(${formatSwfNum(m.scaleX)} ${formatSwfNum(m.rotateSkew0)} ${formatSwfNum(m.rotateSkew1)} ${formatSwfNum(m.scaleY)} ${formatSwfNum(m.transX)} ${formatSwfNum(m.transY)})`;
}
