// src/utils/epub/epubParser.ts
/**
 * Zero-dependency EPUB2 / EPUB3 (.epub) ZIP & XHTML Book Parser
 *
 * Extracts metadata (title, author, language), spine order, chapter headings,
 * and clean paginated plain-text spreads directly from any standard .epub archive
 * using native browser DecompressionStream('deflate-raw') (with Node zlib fallback).
 *
 * Strictly lazy-imported on file upload (0 KB added to initial SPA boot).
 */

export interface EpubBookPage {
  index: number;
  chapterTitle: string;
  lines: string[];
  spokenText: string;
}

export interface ParsedEpubBook {
  title: string;
  author: string;
  language: string;
  chapterCount: number;
  pages: EpubBookPage[];
  truncated: boolean;
}

interface ZipEntryRecord {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

const MAX_ZIP_ENTRIES = 1024;
const MAX_ENTRY_UNCOMPRESSED_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 16 * 1024 * 1024;
const MAX_PAGES = 64;
const MAX_CHARS_PER_LINE = 66;
const MAX_LINES_PER_PAGE = 12;

export function isZipMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 && // 'P'
    bytes[1] === 0x4b && // 'K'
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  // 1. Node.js fast path (CLI / test environments)
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const zlibMod = await import('node:zlib');
      const buf = zlibMod.inflateRawSync(Buffer.from(compressed.buffer, compressed.byteOffset, compressed.byteLength));
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch {
      // Fall through to Web Streams if unavailable
    }
  }
  // 2. Native Web Streams API (modern browsers, zero external deps)
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const writePromise = writer.write(copy).then(() => writer.close());
    const chunks: Uint8Array[] = [];
    const reader = ds.readable.getReader();
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_ENTRY_UNCOMPRESSED_BYTES) {
          throw new Error('EPUB entry exceeded safe uncompressed size limit.');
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
  throw new Error('Deflate decompression is unavailable in this environment.');
}

function readU16LE(b: Uint8Array, off: number): number {
  return b[off] | (b[off + 1] << 8);
}

function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

function parseZipDirectory(bytes: Uint8Array): Map<string, ZipEntryRecord> {
  if (!isZipMagicBytes(bytes)) {
    throw new Error('Invalid EPUB file: missing ZIP header (PK).');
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
    throw new Error('Invalid EPUB archive: End of Central Directory record not found.');
  }

  const totalEntries = readU16LE(bytes, eocdPos + 10);
  const cdSize = readU32LE(bytes, eocdPos + 12);
  const cdOffset = readU32LE(bytes, eocdPos + 16);
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error(`EPUB archive contains too many entries (${totalEntries} > ${MAX_ZIP_ENTRIES}).`);
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new Error('Invalid EPUB archive: corrupt central directory bounds.');
  }

  const dec = new TextDecoder('utf-8');
  const entries = new Map<string, ZipEntryRecord>();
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
    const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));

    if (uncompressedSize > MAX_ENTRY_UNCOMPRESSED_BYTES) {
      throw new Error(`EPUB entry "${name}" exceeds safe size limit.`);
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error('EPUB archive exceeds total uncompressed safety limit (16 MB).');
    }

    entries.set(name, {
      name,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function readZipEntryText(
  bytes: Uint8Array,
  entries: Map<string, ZipEntryRecord>,
  targetPath: string
): Promise<string | null> {
  const normalized = targetPath.replace(/^\/+/, '');
  let entry = entries.get(normalized);
  if (!entry) {
    const lower = normalized.toLowerCase();
    for (const [k, v] of entries.entries()) {
      if (k.toLowerCase() === lower) {
        entry = v;
        break;
      }
    }
  }
  if (!entry) return null;

  const lh = entry.localHeaderOffset;
  if (lh + 30 > bytes.length || readU32LE(bytes, lh) !== 0x04034b50) {
    return null;
  }
  const lhNameLen = readU16LE(bytes, lh + 26);
  const lhExtraLen = readU16LE(bytes, lh + 28);
  const dataStart = lh + 30 + lhNameLen + lhExtraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > bytes.length) return null;

  const rawSlice = bytes.subarray(dataStart, dataEnd);
  let plain: Uint8Array;
  if (entry.compressionMethod === 0) {
    plain = rawSlice;
  } else if (entry.compressionMethod === 8) {
    plain = await inflateRawBytes(rawSlice);
  } else {
    throw new Error(`Unsupported ZIP compression method ${entry.compressionMethod} in EPUB.`);
  }
  return new TextDecoder('utf-8').decode(plain);
}

function resolveRelativePath(baseFile: string, relHref: string): string {
  const cleanHref = decodeURIComponent(relHref.split('#')[0].split('?')[0]);
  if (cleanHref.startsWith('/')) return cleanHref.slice(1);
  const baseParts = baseFile.split('/');
  baseParts.pop();
  const relParts = cleanHref.split('/');
  const out = [...baseParts];
  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&lsquo;/gi, "'")
    .replace(/&rsquo;/gi, "'")
    .replace(/&ldquo;/gi, '"')
    .replace(/&rdquo;/gi, '"')
    .replace(/&hellip;/gi, '...')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 ? String.fromCodePoint(cp) : '';
    });
}

function stripTagsToCleanText(raw: string): string {
  return decodeXmlEntities(raw.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTagText(xml: string, tagPattern: string): string {
  const re = new RegExp(`<(?:[a-z0-9_-]+:)?${tagPattern}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9_-]+:)?${tagPattern}>`, 'i');
  const m = xml.match(re);
  return m ? stripTagsToCleanText(m[1]) : '';
}

function extractAttr(tag: string, attrName: string): string {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tag.match(re);
  return m ? (m[1] ?? m[2] ?? '') : '';
}

function extractChapterContent(xhtml: string, fallbackHeading: string): { heading: string; paragraphs: string[] } {
  const bodyMatch = xhtml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  let body = bodyMatch ? bodyMatch[1] : xhtml;
  body = body
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const hMatch = body.match(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i);
  const heading = (hMatch ? stripTagsToCleanText(hMatch[1]) : '') || fallbackHeading;

  const paragraphs: string[] = [];
  const blockRe = /<(p|h[1-6]|li|blockquote|div)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let bm: RegExpExecArray | null;
  while ((bm = blockRe.exec(body)) !== null) {
    const tag = bm[1].toLowerCase();
    const inner = bm[2];
    if (tag === 'div' && /<(p|h[1-6]|div|blockquote|ul|ol)\b/i.test(inner)) continue;
    const clean = stripTagsToCleanText(inner);
    if (!clean) continue;
    if (paragraphs.length === 0 && clean.toLowerCase() === heading.toLowerCase()) continue;
    paragraphs.push(clean);
  }

  if (paragraphs.length === 0) {
    const fallback = stripTagsToCleanText(body);
    if (fallback && fallback.toLowerCase() !== heading.toLowerCase()) {
      paragraphs.push(fallback);
    }
  }
  return { heading: heading.slice(0, 56), paragraphs };
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function parseEpubArchive(
  input: ArrayBuffer | Uint8Array,
  fileName = 'book.epub'
): Promise<ParsedEpubBook> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const entries = parseZipDirectory(bytes);

  // 1. Locate OPF package path from META-INF/container.xml
  const containerXml = await readZipEntryText(bytes, entries, 'META-INF/container.xml');
  let opfPath = '';
  if (containerXml) {
    const rfMatch = containerXml.match(/<rootfile\b[^>]*>/i);
    if (rfMatch) opfPath = extractAttr(rfMatch[0], 'full-path');
  }
  if (!opfPath) {
    for (const k of entries.keys()) {
      if (k.toLowerCase().endsWith('.opf')) {
        opfPath = k;
        break;
      }
    }
  }
  if (!opfPath) {
    throw new Error(`Invalid EPUB "${fileName}": missing OPF package manifest.`);
  }

  const opfXml = await readZipEntryText(bytes, entries, opfPath);
  if (!opfXml) {
    throw new Error(`Invalid EPUB "${fileName}": could not read OPF file "${opfPath}".`);
  }

  const stemTitle = fileName.replace(/\.epub$/i, '').replace(/[-_]+/g, ' ').trim() || 'EPUB Book';
  const title = extractXmlTagText(opfXml, 'title') || stemTitle;
  const author = extractXmlTagText(opfXml, 'creator') || 'EPUB Author';
  const language = (extractXmlTagText(opfXml, 'language') || 'en').slice(0, 12);

  // 2. Parse <manifest> items & <spine> reading order
  const manifestMap = new Map<string, { href: string; mediaType: string }>();
  const itemRe = /<item\b[^>]*>/gi;
  let im: RegExpExecArray | null;
  while ((im = itemRe.exec(opfXml)) !== null) {
    const id = extractAttr(im[0], 'id');
    const href = extractAttr(im[0], 'href');
    const mediaType = extractAttr(im[0], 'media-type');
    if (id && href) manifestMap.set(id, { href, mediaType });
  }

  const spinePaths: string[] = [];
  const itemrefRe = /<itemref\b[^>]*>/gi;
  let ir: RegExpExecArray | null;
  while ((ir = itemrefRe.exec(opfXml)) !== null) {
    const idref = extractAttr(ir[0], 'idref');
    const item = idref ? manifestMap.get(idref) : null;
    if (item && (!item.mediaType || /html|xml/i.test(item.mediaType))) {
      spinePaths.push(resolveRelativePath(opfPath, item.href));
    }
  }

  if (spinePaths.length === 0) {
    for (const item of manifestMap.values()) {
      if (/html/i.test(item.mediaType) || /\.(x?html?|htm)$/i.test(item.href)) {
        spinePaths.push(resolveRelativePath(opfPath, item.href));
      }
    }
  }

  // 3. Extract chapters & paginate cleanly into crisp book spreads
  const pages: EpubBookPage[] = [];
  let chapterCount = 0;
  let truncated = false;

  for (let s = 0; s < spinePaths.length; s++) {
    if (pages.length >= MAX_PAGES) {
      truncated = true;
      break;
    }
    const html = await readZipEntryText(bytes, entries, spinePaths[s]);
    if (!html) continue;
    const { heading, paragraphs } = extractChapterContent(html, `Chapter ${chapterCount + 1}`);
    if (paragraphs.length === 0) continue;
    chapterCount++;

    let curLines: string[] = [];
    let curSpoken: string[] = [];

    const flushPage = () => {
      if (curLines.length === 0) return;
      pages.push({
        index: pages.length,
        chapterTitle: heading,
        lines: curLines,
        spokenText: curSpoken.join(' ').trim(),
      });
      curLines = [];
      curSpoken = [];
    };

    for (const para of paragraphs) {
      const wrapped = wrapTextLines(para, MAX_CHARS_PER_LINE);
      if (wrapped.length === 0) continue;
      // Add blank line between paragraphs if room allows
      const gap = curLines.length > 0 ? 1 : 0;
      if (curLines.length > 0 && curLines.length + gap + wrapped.length > MAX_LINES_PER_PAGE) {
        flushPage();
        if (pages.length >= MAX_PAGES) {
          truncated = true;
          break;
        }
      }
      if (curLines.length > 0 && curLines.length < MAX_LINES_PER_PAGE) {
        curLines.push('');
      }
      for (const line of wrapped) {
        if (curLines.length >= MAX_LINES_PER_PAGE) {
          flushPage();
          if (pages.length >= MAX_PAGES) {
            truncated = true;
            break;
          }
        }
        curLines.push(line);
      }
      if (truncated) break;
      curSpoken.push(para);
    }
    if (!truncated) flushPage();
  }

  if (pages.length === 0) {
    pages.push({
      index: 0,
      chapterTitle: title,
      lines: ['This EPUB archive did not contain extractable text chapters.'],
      spokenText: `${title}. No readable text chapters were found in this EPUB file.`,
    });
  }

  return {
    title,
    author,
    language,
    chapterCount: Math.max(1, chapterCount),
    pages,
    truncated,
  };
}

/**
 * Helper utility (for deterministic tests & offline EPUB export) that packs files
 * into a standards-compliant Stored (method 0) ZIP / .epub byte array.
 */
export function encodeStoredZipArchive(files: Array<{ name: string; content: string | Uint8Array }>): Uint8Array {
  const enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (data: Uint8Array) => {
    let c = 0xffffffff;
    for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const writeU16 = (arr: Uint8Array, off: number, v: number) => {
    arr[off] = v & 0xff;
    arr[off + 1] = (v >> 8) & 0xff;
  };
  const writeU32 = (arr: Uint8Array, off: number, v: number) => {
    arr[off] = v & 0xff;
    arr[off + 1] = (v >> 8) & 0xff;
    arr[off + 2] = (v >> 16) & 0xff;
    arr[off + 3] = (v >>> 24) & 0xff;
  };

  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const dataBytes = typeof f.content === 'string' ? enc.encode(f.content) : f.content;
    const crc = crc32(dataBytes);

    const lh = new Uint8Array(30 + nameBytes.length);
    writeU32(lh, 0, 0x04034b50);
    writeU16(lh, 4, 20);
    writeU16(lh, 8, 0);
    writeU32(lh, 14, crc);
    writeU32(lh, 18, dataBytes.length);
    writeU32(lh, 22, dataBytes.length);
    writeU16(lh, 26, nameBytes.length);
    lh.set(nameBytes, 30);
    localParts.push(lh, dataBytes);

    const cd = new Uint8Array(46 + nameBytes.length);
    writeU32(cd, 0, 0x02014b50);
    writeU16(cd, 4, 20);
    writeU16(cd, 6, 20);
    writeU16(cd, 10, 0);
    writeU32(cd, 16, crc);
    writeU32(cd, 20, dataBytes.length);
    writeU32(cd, 24, dataBytes.length);
    writeU16(cd, 28, nameBytes.length);
    writeU32(cd, 42, offset);
    cd.set(nameBytes, 46);
    cdParts.push(cd);

    offset += lh.length + dataBytes.length;
  }

  const cdOffset = offset;
  let cdSize = 0;
  for (const p of cdParts) cdSize += p.length;

  const eocd = new Uint8Array(22);
  writeU32(eocd, 0, 0x06054b50);
  writeU16(eocd, 8, files.length);
  writeU16(eocd, 10, files.length);
  writeU32(eocd, 12, cdSize);
  writeU32(eocd, 16, cdOffset);

  const totalLen = cdOffset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) { out.set(p, pos); pos += p.length; }
  for (const p of cdParts) { out.set(p, pos); pos += p.length; }
  out.set(eocd, pos);
  return out;
}
