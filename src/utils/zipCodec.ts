// src/utils/zipCodec.ts
/**
 * Shared Zero-Dependency Browser & Node ZIP Central Directory + Deflate/Zlib Codec
 *
 * Used by lazy-loaded archive & media importers:
 * - EPUB2/EPUB3 book compiler (`src/utils/epub/epubParser.ts`)
 * - IMS Common Cartridge offline lifter (`src/utils/imscc/imsccXmlZip.ts`)
 * - PICO-8 `.p8.png` steganographic decoder (`src/utils/pico8/pico8PngDecoder.ts`)
 *
 * Uses native Web Streams `DecompressionStream` in browsers and dynamic `node:zlib`
 * in Node/CLI test runtimes, with strict uncompressed zip-bomb safety caps.
 */

export interface ZipCentralDirEntry {
  rawName: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

export interface ZipDirectoryOptions {
  maxEntries: number;
  maxEntryBytes: number;
  maxTotalBytes: number;
  label?: string;
  skipDirectories?: boolean;
}

export function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 && // 'P'
    bytes[1] === 0x4b && // 'K'
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

export function readU16LE(b: Uint8Array, off: number): number {
  return b[off] | (b[off + 1] << 8);
}

export function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

/**
 * Inflates raw DEFLATE (`'deflate-raw'`, ZIP) or zlib-wrapped DEFLATE (`'deflate'`, PNG)
 * with optional output size ceiling.
 */
export async function inflateDeflateBytes(
  compressed: Uint8Array,
  format: 'deflate-raw' | 'deflate',
  maxOutputBytes?: number,
  label = 'Archive'
): Promise<Uint8Array> {
  // 1. Node.js fast path (CLI / test environments; never bundled for browser)
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const zlibSpec = 'node:zlib';
      const zlibMod = await import(/* @vite-ignore */ zlibSpec);
      const inputBuf = Buffer.from(compressed.buffer, compressed.byteOffset, compressed.byteLength);
      const opts = maxOutputBytes ? { maxOutputLength: maxOutputBytes } : undefined;
      const buf: Buffer =
        format === 'deflate-raw'
          ? zlibMod.inflateRawSync(inputBuf, opts)
          : zlibMod.inflateSync(inputBuf, opts);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch (err: any) {
      if (err?.code === 'ERR_BUFFER_TOO_LARGE' || /maxOutputLength/i.test(String(err?.message))) {
        throw new Error(`${label} entry exceeded safe decompressed size limit.`);
      }
      // Fall through to Web Streams API if unavailable
    }
  }

  // 2. Native browser Web Streams API (zero external dependencies)
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const writePromise = writer.write(copy).then(() => writer.close()).catch(() => {});
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        total += value.byteLength;
        if (maxOutputBytes && total > maxOutputBytes) {
          try { await reader.cancel(); } catch {}
          throw new Error(`${label} entry exceeded safe decompressed size limit.`);
        }
        chunks.push(value);
      }
    }
    await writePromise;
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.byteLength;
    }
    return out;
  }

  throw new Error('Deflate decompression is unavailable in this runtime.');
}

/**
 * Parses the ZIP End of Central Directory & Central Directory entries with strict
 * zip-bomb guards (entry count, per-entry size, total uncompressed size).
 */
export function parseZipCentralDirectory(
  bytes: Uint8Array,
  opts: ZipDirectoryOptions
): ZipCentralDirEntry[] {
  const label = opts.label || 'ZIP';
  if (bytes.length < 22 || !isZipMagic(bytes)) {
    throw new Error(`Invalid ${label} archive: missing ZIP header (PK).`);
  }

  // Locate End of Central Directory (0x06054b50) scanning backward from EOF (up to 65 KB comment)
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdPos = -1;
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) {
    throw new Error(`Corrupt ${label} archive: End of Central Directory record not found.`);
  }

  const totalEntries = readU16LE(bytes, eocdPos + 10);
  const cdSize = readU32LE(bytes, eocdPos + 12);
  const cdOffset = readU32LE(bytes, eocdPos + 16);

  if (totalEntries > opts.maxEntries) {
    throw new Error(`${label} archive contains too many entries (${totalEntries} > ${opts.maxEntries}).`);
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new Error(`Corrupt ${label} archive: central directory extends past end of file.`);
  }

  const dec = new TextDecoder('utf-8');
  const out: ZipCentralDirEntry[] = [];
  let pos = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries && pos + 46 <= bytes.length; i++) {
    if (readU32LE(bytes, pos) !== 0x02014b50) break;
    const compressionMethod = readU16LE(bytes, pos + 10);
    const compressedSize = readU32LE(bytes, pos + 20);
    const uncompressedSize = readU32LE(bytes, pos + 24);
    const nameLen = readU16LE(bytes, pos + 28);
    const extraLen = readU16LE(bytes, pos + 30);
    const commentLen = readU16LE(bytes, pos + 32);
    const localHeaderOffset = readU32LE(bytes, pos + 42);
    const rawName = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (opts.skipDirectories && (rawName.endsWith('/') || rawName.endsWith('\\'))) {
      continue;
    }
    if (uncompressedSize > opts.maxEntryBytes) {
      throw new Error(`${label} entry "${rawName}" exceeds safe uncompressed size limit.`);
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > opts.maxTotalBytes) {
      throw new Error(`${label} archive exceeds total uncompressed safety limit.`);
    }

    out.push({
      rawName,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

  return out;
}

/**
 * Extracts and decompresses a single ZIP entry from its Local File Header offset.
 */
export async function readZipEntryBytesFromRecord(
  bytes: Uint8Array,
  entry: {
    name?: string;
    rawName?: string;
    compressionMethod: number;
    compressedSize: number;
    localHeaderOffset: number;
  },
  maxEntryBytes: number,
  label = 'ZIP'
): Promise<Uint8Array | null> {
  const lh = entry.localHeaderOffset;
  if (lh + 30 > bytes.length || readU32LE(bytes, lh) !== 0x04034b50) {
    return null;
  }
  const lhNameLen = readU16LE(bytes, lh + 26);
  const lhExtraLen = readU16LE(bytes, lh + 28);
  const dataStart = lh + 30 + lhNameLen + lhExtraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > bytes.length) return null;

  const slice = bytes.subarray(dataStart, dataEnd);
  if (entry.compressionMethod === 0) {
    return slice;
  }
  if (entry.compressionMethod === 8) {
    return inflateDeflateBytes(slice, 'deflate-raw', maxEntryBytes, label);
  }
  const entryName = entry.name || entry.rawName || 'entry';
  throw new Error(`Unsupported ZIP compression method ${entry.compressionMethod} for "${entryName}".`);
}
