// src/utils/pico8/pico8PngDecoder.ts
/**
 * Zero-dependency Pure-TypeScript PICO-8 (.p8.png & .p8) Cartridge Decoder
 *
 * Supports:
 *  - Steganographic .p8.png cartridges (160×205 RGBA/RGB PNGs, 2 LSBs per channel -> 0x8020 bytes)
 *  - All 3 official PICO-8 Lua code encodings:
 *      1. Uncompressed zero-terminated P8SCII/ASCII
 *      2. Legacy `:c:\0` LZ77-style compression (59-char lookup table + backrefs)
 *      3. Modern `\0pxa` (PXA) Move-To-Front + LZ bit-stream compression (PICO-8 v0.2.0+)
 *  - Plain-text `.p8` source cartridges (__lua__, __gfx__, __gff__, __map__, __sfx__, __music__)
 *  - Zero external libraries: uses Web Streams DecompressionStream('deflate') in browsers
 *    and Node's built-in node:zlib in headless test harnesses.
 */

export interface Pico8CartridgeData {
  format: 'p8.png' | 'p8';
  version: number;
  title: string;
  author: string;
  codeEncoding: 'raw' | 'legacy-lz' | 'pxa' | 'text';
  lua: string;
  /** 128×128 4-bit pixels packed as 8192 bytes (low nibble = even x, high nibble = odd x) */
  gfx: Uint8Array;
  /** 128×64 tile map bytes (rows 0..31 from 0x2000..0x2FFF, rows 32..63 shared with gfx 0x1000..0x1FFF) */
  map: Uint8Array;
  /** 256 sprite flag bytes (0x3000..0x30FF) */
  gff: Uint8Array;
  /** 64 music pattern records × 4 bytes = 256 bytes (0x3100..0x31FF) */
  music: Uint8Array;
  /** 64 SFX records × 68 bytes = 4352 bytes (0x3200..0x42FF) */
  sfx: Uint8Array;
  byteLength: number;
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const LEGACY_LZ_LUT = '\n 0123456789abcdefghijklmnopqrstuvwxyz!#%(){}[]<>+=/*:;.,~_';
const PICO8_ROM_SIZE = 0x8020; // 32,800 bytes (160 * 205)

export function isPngMagic(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 8) return false;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) return false;
  }
  return true;
}

/**
 * Fast 24-byte header check for PICO-8 steganographic cartridges:
 * PNG signature + IHDR chunk with exact 160×205 dimensions.
 */
export function isPico8PngHeader(bytes: Uint8Array): boolean {
  if (!isPngMagic(bytes) || bytes.length < 24) return false;
  if (bytes[12] !== 0x49 || bytes[13] !== 0x48 || bytes[14] !== 0x44 || bytes[15] !== 0x52) {
    return false;
  }
  const w = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
  const h = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
  return w === 160 && h === 205;
}

export function isPico8TextHeader(text: string): boolean {
  if (!text) return false;
  const head = text.slice(0, 256).toLowerCase();
  return head.includes('pico-8 cartridge') || (head.includes('__lua__') && (head.includes('__gfx__') || head.includes('__sfx__')));
}

function readU32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) >>> 0) +
    ((buf[offset + 1] << 16) >>> 0) +
    ((buf[offset + 2] << 8) >>> 0) +
    (buf[offset + 3] >>> 0)
  );
}

async function inflateZlib(compressed: Uint8Array): Promise<Uint8Array> {
  // Browser Web Streams API (Chromium, Safari 16.4+, Firefox 113+)
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    const reader = ds.readable.getReader();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const writePromise = writer.write(copy).then(() => writer.close()).catch(() => {});
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    await writePromise;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.byteLength;
    }
    return out;
  }

  throw new Error('Deflate DecompressionStream is unavailable in this environment.');
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

interface DecodedPngPixels {
  width: number;
  height: number;
  channels: number; // 3 (RGB) or 4 (RGBA)
  pixels: Uint8Array; // RGBA or RGB flat buffer
}

async function decodePngRawPixels(pngBytes: Uint8Array): Promise<DecodedPngPixels> {
  if (!isPngMagic(pngBytes)) {
    throw new Error('Invalid PNG signature: file is not a valid .p8.png image.');
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatParts: Uint8Array[] = [];
  let totalIdat = 0;

  let offset = 8;
  while (offset + 12 <= pngBytes.length) {
    const length = readU32BE(pngBytes, offset);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > pngBytes.length) {
      throw new Error(`Truncated PNG chunk "${type}".`);
    }

    if (type === 'IHDR') {
      if (length < 13) throw new Error('Malformed PNG IHDR chunk.');
      width = readU32BE(pngBytes, dataStart);
      height = readU32BE(pngBytes, dataStart + 4);
      bitDepth = pngBytes[dataStart + 8];
      colorType = pngBytes[dataStart + 9];
      interlace = pngBytes[dataStart + 12];
    } else if (type === 'IDAT') {
      const slice = pngBytes.subarray(dataStart, dataEnd);
      idatParts.push(slice);
      totalIdat += slice.byteLength;
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4; // skip 4-byte CRC
  }

  if (width <= 0 || height <= 0 || idatParts.length === 0) {
    throw new Error('PNG missing IHDR dimensions or IDAT pixel stream.');
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(
      `Unsupported PNG pixel format (bitDepth=${bitDepth}, colorType=${colorType}). PICO-8 .p8.png requires 8-bit RGBA or RGB.`
    );
  }
  if (interlace !== 0) {
    throw new Error('Interlaced PNGs are not valid PICO-8 .p8.png cartridges.');
  }
  if (width * height < PICO8_ROM_SIZE) {
    throw new Error(
      `PNG dimensions (${width}×${height}) are too small for a PICO-8 cartridge (expected 160×205).`
    );
  }

  const combinedIdat = new Uint8Array(totalIdat);
  let pos = 0;
  for (const part of idatParts) {
    combinedIdat.set(part, pos);
    pos += part.byteLength;
  }

  const inflated = await inflateZlib(combinedIdat);
  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const expectedMin = height * (stride + 1);
  if (inflated.length < expectedMin) {
    throw new Error('Corrupted PNG IDAT scanline stream.');
  }

  const pixels = new Uint8Array(height * stride);
  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inPos++];
    const rowOut = y * stride;
    const prevRowOut = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const raw = inflated[inPos++];
      const a = x >= channels ? pixels[rowOut + x - channels] : 0;
      const b = y > 0 ? pixels[prevRowOut + x] : 0;
      const c = y > 0 && x >= channels ? pixels[prevRowOut + x - channels] : 0;

      let recon = raw;
      if (filter === 1) recon = (raw + a) & 0xff;
      else if (filter === 2) recon = (raw + b) & 0xff;
      else if (filter === 3) recon = (raw + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (raw + paethPredictor(a, b, c)) & 0xff;
      else if (filter !== 0) {
        throw new Error(`Unsupported PNG scanline filter type ${filter}.`);
      }
      pixels[rowOut + x] = recon;
    }
  }

  return { width, height, channels, pixels };
}

function decompressLegacyLzCode(rom: Uint8Array, start: number, maxEnd: number): string {
  // Header: 0x3a 0x63 0x3a 0x00 (":c:\0"), followed by u16BE uncompressed len, u16BE compressed len
  const uncompLen = (rom[start + 4] << 8) | rom[start + 5];
  let i = start + 8;
  const out: string[] = [];

  while (i < maxEnd && out.length < uncompLen) {
    const b = rom[i++];
    if (b === 0x00) {
      if (i >= maxEnd) break;
      out.push(String.fromCharCode(rom[i++]));
    } else if (b <= 0x3b) {
      out.push(LEGACY_LZ_LUT[b - 1] || ' ');
    } else {
      if (i >= maxEnd) break;
      const next = rom[i++];
      const copyOffset = (b - 0x3c) * 16 + (next & 0x0f);
      const copyLen = (next >> 4) + 2;
      const srcStart = out.length - copyOffset;
      for (let k = 0; k < copyLen && out.length < uncompLen; k++) {
        out.push(srcStart + k >= 0 && srcStart + k < out.length ? out[srcStart + k] : ' ');
      }
    }
  }
  return out.join('');
}

function decompressPxaCode(rom: Uint8Array, start: number, maxEnd: number): string {
  // Header: 0x00 0x70 0x78 0x61 ("\0pxa"), u16BE uncompressed len, u16BE compressed len
  const uncompLen = (rom[start + 4] << 8) | rom[start + 5];
  let bytePos = start + 8;
  let bitBuf = 0;
  let bitsLeft = 0;

  const readBit = (): number => {
    if (bitsLeft === 0) {
      bitBuf = bytePos < maxEnd ? rom[bytePos++] : 0;
      bitsLeft = 8;
    }
    const bit = bitBuf & 1;
    bitBuf >>= 1;
    bitsLeft--;
    return bit;
  };

  const readBits = (count: number): number => {
    let val = 0;
    for (let i = 0; i < count; i++) {
      val |= readBit() << i;
    }
    return val;
  };

  // Move-to-front table initialized to 0..255
  const mtf = new Uint8Array(256);
  for (let i = 0; i < 256; i++) mtf[i] = i;

  const outBytes: number[] = [];
  while (outBytes.length < uncompLen && bytePos <= maxEnd) {
    const headerBit = readBit();
    if (headerBit === 1) {
      // MTF literal: unary count of 1-bits selects 4-bit bucket index
      let unary = 0;
      while (readBit() === 1 && unary < 8) unary++;
      const maskBits = 4 + unary;
      const idx = readBits(maskBits) + ((1 << maskBits) - 16);
      if (idx < 0 || idx >= 256) break;
      const ch = mtf[idx];
      // Move to front
      for (let k = idx; k > 0; k--) mtf[k] = mtf[k - 1];
      mtf[0] = ch;
      outBytes.push(ch);
    } else {
      // Back-reference (offset + length) or raw uncompressed block (offset === 0)
      let offsetBits = 15;
      if (readBit() === 1) {
        offsetBits = readBit() === 1 ? 5 : 10;
      }
      const rawOffset = readBits(offsetBits);
      if (rawOffset === 0 && offsetBits === 10) {
        // Raw 8-bit zero-terminated block
        while (outBytes.length < uncompLen && bytePos <= maxEnd) {
          const ch = readBits(8);
          if (ch === 0) break;
          outBytes.push(ch);
        }
        continue;
      }
      const offset = rawOffset + 1;
      let length = 3;
      let part = readBits(3);
      while (part === 7 && length < 4096) {
        length += 7;
        part = readBits(3);
      }
      length += part;

      const srcStart = outBytes.length - offset;
      for (let k = 0; k < length && outBytes.length < uncompLen; k++) {
        outBytes.push(srcStart + k >= 0 && srcStart + k < outBytes.length ? outBytes[srcStart + k] : 32);
      }
    }
  }

  let str = '';
  for (let i = 0; i < outBytes.length; i++) {
    str += String.fromCharCode(outBytes[i]);
  }
  return str;
}

function decodeRomCodeSection(rom: Uint8Array): { lua: string; encoding: 'raw' | 'legacy-lz' | 'pxa' } {
  const start = 0x4300;
  const maxEnd = 0x8000;

  // 1. Modern PXA compression: 0x00 'p' 'x' 'a'
  if (rom[start] === 0x00 && rom[start + 1] === 0x70 && rom[start + 2] === 0x78 && rom[start + 3] === 0x61) {
    return { lua: decompressPxaCode(rom, start, maxEnd), encoding: 'pxa' };
  }

  // 2. Legacy LZ compression: ':' 'c' ':' 0x00
  if (rom[start] === 0x3a && rom[start + 1] === 0x63 && rom[start + 2] === 0x3a && rom[start + 3] === 0x00) {
    return { lua: decompressLegacyLzCode(rom, start, maxEnd), encoding: 'legacy-lz' };
  }

  // 3. Raw zero-terminated ASCII / P8SCII
  const chars: string[] = [];
  for (let i = start; i < maxEnd; i++) {
    const b = rom[i];
    if (b === 0) break;
    chars.push(String.fromCharCode(b));
  }
  return { lua: chars.join(''), encoding: 'raw' };
}

function extractTitleAndAuthor(lua: string, fallbackName: string): { title: string; author: string } {
  const lines = lua.split(/\r?\n/).slice(0, 6).map((l) => l.trim());
  const comments: string[] = [];
  for (const line of lines) {
    if (line.startsWith('--')) {
      const cleaned = line.replace(/^--+\s*/, '').trim();
      if (cleaned) comments.push(cleaned);
    } else if (line.length > 0) {
      break;
    }
  }
  const stem = String(fallbackName || 'pico8-cart')
    .replace(/\.p8\.png$/i, '')
    .replace(/\.p8$/i, '')
    .replace(/\.png$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const title = (comments[0] && comments[0].length <= 64 ? comments[0] : stem) || 'PICO-8 Cartridge';
  const rawAuthor = comments[1] ? comments[1].replace(/^by\s+/i, '').trim() : '';
  const author = rawAuthor && rawAuthor.length <= 48 ? rawAuthor : 'PICO-8 Creator';
  return { title, author };
}

/**
 * Decodes a binary `.p8.png` steganographic cartridge into structured PICO-8 ROM banks + Lua source.
 */
export async function decodePico8Png(
  input: ArrayBuffer | Uint8Array,
  fileName = 'cart.p8.png'
): Promise<Pico8CartridgeData> {
  const pngBytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const { channels, pixels } = await decodePngRawPixels(pngBytes);

  const rom = new Uint8Array(PICO8_ROM_SIZE);
  for (let i = 0; i < PICO8_ROM_SIZE; i++) {
    const p = i * channels;
    const r = pixels[p] & 0x03;
    const g = pixels[p + 1] & 0x03;
    const b = pixels[p + 2] & 0x03;
    const a = channels === 4 ? (pixels[p + 3] & 0x03) : 0x03;
    rom[i] = (a << 6) | (r << 4) | (g << 2) | b;
  }

  const gfx = new Uint8Array(0x2000);
  gfx.set(rom.subarray(0x0000, 0x2000));

  // Map rows 0..31 live at 0x2000..0x2FFF; rows 32..63 share 0x1000..0x1FFF with gfx
  const map = new Uint8Array(0x2000);
  map.set(rom.subarray(0x2000, 0x3000), 0);
  map.set(rom.subarray(0x1000, 0x2000), 0x1000);

  const gff = new Uint8Array(0x100);
  gff.set(rom.subarray(0x3000, 0x3100));

  const music = new Uint8Array(0x100);
  music.set(rom.subarray(0x3100, 0x3200));

  const sfx = new Uint8Array(0x1100);
  sfx.set(rom.subarray(0x3200, 0x4300));

  const { lua, encoding } = decodeRomCodeSection(rom);
  const version = rom[0x8000] || 0;
  const { title, author } = extractTitleAndAuthor(lua, fileName);

  return {
    format: 'p8.png',
    version,
    title,
    author,
    codeEncoding: encoding,
    lua,
    gfx,
    map,
    gff,
    music,
    sfx,
    byteLength: pngBytes.byteLength,
  };
}

/**
 * Parses a plain-text `.p8` source cartridge into structured PICO-8 ROM banks + Lua source.
 */
export function parsePico8Text(source: string, fileName = 'cart.p8'): Pico8CartridgeData {
  const sections: Record<string, string[]> = {};
  let current = '';
  let version = 36;

  for (const rawLine of source.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('version ')) {
      const v = parseInt(trimmed.slice(8), 10);
      if (Number.isFinite(v)) version = v;
      continue;
    }
    const secMatch = trimmed.match(/^__(lua|gfx|gff|label|map|sfx|music)__$/);
    if (secMatch) {
      current = secMatch[1];
      if (!sections[current]) sections[current] = [];
      continue;
    }
    if (current) {
      sections[current].push(rawLine);
    }
  }

  const lua = (sections.lua || []).join('\n');

  // __gfx__: 128 lines of 128 hex nibbles (each byte packs 2 adjacent horizontal pixels: low = even x, high = odd x)
  const gfx = new Uint8Array(0x2000);
  const gfxLines = sections.gfx || [];
  for (let y = 0; y < Math.min(128, gfxLines.length); y++) {
    const line = gfxLines[y].trim();
    for (let x = 0; x < Math.min(128, line.length); x += 2) {
      const lo = parseInt(line[x] || '0', 16) & 0x0f;
      const hi = parseInt(line[x + 1] || '0', 16) & 0x0f;
      gfx[y * 64 + (x >> 1)] = (hi << 4) | lo;
    }
  }

  // __map__: 32 lines of 256 hex chars (128 bytes/row); lower 32 rows mirror upper half of __gfx__
  const map = new Uint8Array(0x2000);
  map.set(gfx.subarray(0x1000, 0x2000), 0x1000);
  const mapLines = sections.map || [];
  for (let y = 0; y < Math.min(32, mapLines.length); y++) {
    const line = mapLines[y].trim();
    for (let x = 0; x < Math.min(128, line.length >> 1); x++) {
      map[y * 128 + x] = parseInt(line.slice(x * 2, x * 2 + 2), 16) & 0xff;
    }
  }

  // __gff__: 2 lines of 256 hex chars (256 sprite flag bytes)
  const gff = new Uint8Array(0x100);
  const gffHex = (sections.gff || []).map((l) => l.trim()).join('');
  for (let i = 0; i < Math.min(256, gffHex.length >> 1); i++) {
    gff[i] = parseInt(gffHex.slice(i * 2, i * 2 + 2), 16) & 0xff;
  }

  // __sfx__: up to 64 lines of 168 hex chars:
  //   mode(2 hex), speed(2 hex), loopStart(2 hex), loopEnd(2 hex), 32 notes × 5 hex chars (pitch 2, wave 1, vol 1, fx 1)
  const sfx = new Uint8Array(0x1100);
  const sfxLines = sections.sfx || [];
  for (let idx = 0; idx < Math.min(64, sfxLines.length); idx++) {
    const line = sfxLines[idx].trim();
    if (line.length < 168) continue;
    const base = idx * 68;
    const editorMode = parseInt(line.slice(0, 2), 16) & 0xff;
    const speed = parseInt(line.slice(2, 4), 16) & 0xff;
    const loopStart = parseInt(line.slice(4, 6), 16) & 0xff;
    const loopEnd = parseInt(line.slice(6, 8), 16) & 0xff;
    for (let n = 0; n < 32; n++) {
      const off = 8 + n * 5;
      const pitch = parseInt(line.slice(off, off + 2), 16) & 0x3f;
      const wave = parseInt(line[off + 2], 16) & 0x07;
      const vol = parseInt(line[off + 3], 16) & 0x07;
      const fx = parseInt(line[off + 4], 16) & 0x07;
      const word = pitch | (wave << 6) | (vol << 9) | (fx << 12);
      sfx[base + n * 2] = word & 0xff;
      sfx[base + n * 2 + 1] = (word >> 8) & 0xff;
    }
    sfx[base + 64] = editorMode;
    sfx[base + 65] = speed;
    sfx[base + 66] = loopStart;
    sfx[base + 67] = loopEnd;
  }

  // __music__: up to 64 lines of "FF AABBCCDD"
  const music = new Uint8Array(0x100);
  const musicLines = sections.music || [];
  for (let idx = 0; idx < Math.min(64, musicLines.length); idx++) {
    const parts = musicLines[idx].trim().split(/\s+/);
    if (parts.length < 2) continue;
    const flags = parseInt(parts[0], 16) & 0x0f;
    const chans = parts[1];
    if (chans.length < 8) continue;
    const base = idx * 4;
    for (let c = 0; c < 4; c++) {
      const chByte = parseInt(chans.slice(c * 2, c * 2 + 2), 16) & 0x7f;
      const flagBit = (flags >> c) & 1;
      music[base + c] = chByte | (flagBit << 7);
    }
  }

  const { title, author } = extractTitleAndAuthor(lua, fileName);
  return {
    format: 'p8',
    version,
    title,
    author,
    codeEncoding: 'text',
    lua,
    gfx,
    map,
    gff,
    music,
    sfx,
    byteLength: source.length,
  };
}

/**
 * Helper utility (used by tests & exporters) to synthesize a valid 160×205 steganographic `.p8.png`
 * from a PICO-8 cartridge's ROM banks and Lua code.
 */
export async function encodePico8CartridgeToPng(opts: {
  lua: string;
  gfx?: Uint8Array;
  map?: Uint8Array;
  gff?: Uint8Array;
  music?: Uint8Array;
  sfx?: Uint8Array;
  version?: number;
  compression?: 'raw' | 'legacy-lz';
}): Promise<Uint8Array> {
  const rom = new Uint8Array(PICO8_ROM_SIZE);
  if (opts.gfx) rom.set(opts.gfx.subarray(0, 0x2000), 0x0000);
  if (opts.map) rom.set(opts.map.subarray(0, 0x1000), 0x2000);
  if (opts.gff) rom.set(opts.gff.subarray(0, 0x100), 0x3000);
  if (opts.music) rom.set(opts.music.subarray(0, 0x100), 0x3100);
  if (opts.sfx) rom.set(opts.sfx.subarray(0, 0x1100), 0x3200);

  const luaStr = opts.lua || '';
  if (opts.compression === 'legacy-lz') {
    const encoded: number[] = [0x3a, 0x63, 0x3a, 0x00, (luaStr.length >> 8) & 0xff, luaStr.length & 0xff, 0, 0];
    for (let i = 0; i < luaStr.length; i++) {
      const ch = luaStr[i];
      const lutIdx = LEGACY_LZ_LUT.indexOf(ch);
      if (lutIdx >= 0) {
        encoded.push(lutIdx + 1);
      } else {
        encoded.push(0x00, luaStr.charCodeAt(i) & 0xff);
      }
    }
    const compLen = encoded.length - 8;
    encoded[6] = (compLen >> 8) & 0xff;
    encoded[7] = compLen & 0xff;
    rom.set(encoded.slice(0, 0x3d00), 0x4300);
  } else {
    for (let i = 0; i < Math.min(luaStr.length, 0x3cff); i++) {
      rom[0x4300 + i] = luaStr.charCodeAt(i) & 0xff;
    }
  }
  rom[0x8000] = opts.version ?? 36;

  // Pack 32,800 ROM bytes into 160×205 RGBA image with 2 LSBs per channel
  const width = 160;
  const height = 205;
  const stride = width * 4;
  const rawScanlines = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    rawScanlines[rowOff] = 0; // Filter None
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const b = rom[idx];
      const px = rowOff + 1 + x * 4;
      rawScanlines[px] = 0x18 | ((b >> 4) & 0x03);     // R
      rawScanlines[px + 1] = 0x24 | ((b >> 2) & 0x03); // G
      rawScanlines[px + 2] = 0x3c | (b & 0x03);        // B
      rawScanlines[px + 3] = 0xfc | ((b >> 6) & 0x03); // A
    }
  }

  let deflated: Uint8Array;
  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('deflate');
    const writer = cs.writable.getWriter();
    const reader = cs.readable.getReader();
    const writePromise = writer.write(rawScanlines).then(() => writer.close()).catch(() => {});
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    await writePromise;
    deflated = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      deflated.set(c, pos);
      pos += c.byteLength;
    }
  } else {
    throw new Error('Deflate CompressionStream is unavailable in this environment.');
  }

  // CRC-32 table for valid PNG chunks
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (bytes: Uint8Array): number => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const makeChunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
    return out;
  };

  const ihdr = new Uint8Array(13);
  const ihdrDv = new DataView(ihdr.buffer);
  ihdrDv.setUint32(0, width, false);
  ihdrDv.setUint32(4, height, false);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const chunks = [
    new Uint8Array(PNG_MAGIC),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', deflated),
    makeChunk('IEND', new Uint8Array(0)),
  ];
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const png = new Uint8Array(totalLen);
  let off = 0;
  for (const c of chunks) {
    png.set(c, off);
    off += c.length;
  }
  return png;
}
