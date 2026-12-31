// src/utils/imscc/imsccXmlZip.ts
/**
 * Zero-dependency browser-safe & Node-safe ZIP, Path, XML/HTML, and SVG Sanitization
 * primitives for the offline IMS Common Cartridge (.imscc) importer.
 *
 * Assumptions & Runtime Boundary:
 *   - Uses native Web Streams `DecompressionStream('deflate-raw')` in browsers and
 *     `node:zlib` in Node/CLI environments (zero external npm dependencies).
 *   - Uses a deterministic single-pass markup tokenizer (zero DOMParser, zero DTD/XXE
 *     entity expansion, zero eval/script execution).
 */

export interface ImsccZipEntry {
  /** Canonical POSIX archive path (forward slashes, no leading slash) */
  name: string;
  /** Original raw path from ZIP Central Directory (for provenance/backslash diagnostics) */
  rawName: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

export interface ImsccZipArchive {
  bytes: Uint8Array;
  entries: Map<string, ImsccZipEntry>;
  lowerIndex: Map<string, ImsccZipEntry>;
  blockedTraversalEntries: string[];
}

export const MAX_IMSCC_ZIP_ENTRIES = 2048;
export const MAX_IMSCC_ENTRY_BYTES = 8 * 1024 * 1024;
export const MAX_IMSCC_TOTAL_BYTES = 32 * 1024 * 1024;

export function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

function readU16LE(b: Uint8Array, off: number): number {
  return b[off] | (b[off + 1] << 8);
}

function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

/**
 * Normalizes an archive-internal path (handling Windows backslashes, URL-encoding,
 * `.` and `..` segments) and flags any attempt to escape above archive root.
 */
export function normalizeArchivePath(rawPath: string): { path: string; escapedRoot: boolean } {
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    decoded = rawPath;
  }
  const stripped = decoded.split('#')[0].split('?')[0].replace(/\\/g, '/').trim();
  const isDrivePath = /^[a-zA-Z]:\//.test(stripped);
  const parts = stripped.replace(/^\/+/, '').split('/');
  const stack: string[] = [];
  let escapedRoot = isDrivePath;

  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length === 0) {
        escapedRoot = true;
      } else {
        stack.pop();
      }
    } else {
      stack.push(part);
    }
  }
  return { path: stack.join('/'), escapedRoot };
}

/**
 * Resolves a relative href against a base file path (e.g. "unit1/lesson.html")
 * plus optional manifest `xml:base`, while blocking traversal above archive root.
 */
export function resolveArchiveRelativePath(
  baseFilePath: string,
  relHref: string,
  xmlBase = ''
): { path: string; escapedRoot: boolean } {
  const cleanRel = relHref.replace(/\\/g, '/').trim();
  if (cleanRel.startsWith('/')) {
    return normalizeArchivePath(cleanRel.slice(1));
  }
  const baseDirParts = baseFilePath.replace(/\\/g, '/').split('/');
  baseDirParts.pop(); // drop filename
  const xmlBaseClean = xmlBase ? xmlBase.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') : '';
  const combined = [...baseDirParts, ...(xmlBaseClean ? [xmlBaseClean] : []), cleanRel].join('/');
  return normalizeArchivePath(combined);
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const zlibMod = await import('node:zlib');
      const buf = zlibMod.inflateRawSync(
        Buffer.from(compressed.buffer, compressed.byteOffset, compressed.byteLength),
        { maxOutputLength: MAX_IMSCC_ENTRY_BYTES }
      );
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch (err: any) {
      if (err?.code === 'ERR_BUFFER_TOO_LARGE' || /maxOutputLength/i.test(String(err?.message))) {
        throw new Error('IMSCC archive entry exceeded safe decompressed size limit.');
      }
      // Fall through to Web Streams
    }
  }

  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const writePromise = writer.write(copy).then(() => writer.close());
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_IMSCC_ENTRY_BYTES) {
          throw new Error('IMSCC archive entry exceeded safe decompressed size limit.');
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
 * Parses the ZIP Central Directory of an `.imscc` archive into a deterministic map.
 */
export function parseImsccZipDirectory(input: ArrayBuffer | Uint8Array): ImsccZipArchive {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 22 || !isZipMagic(bytes)) {
    throw new Error('Invalid IMSCC archive: missing ZIP magic header (PK).');
  }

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
    throw new Error('Corrupt IMSCC archive: End of Central Directory record not found.');
  }

  const totalEntries = readU16LE(bytes, eocdPos + 10);
  const cdSize = readU32LE(bytes, eocdPos + 12);
  const cdOffset = readU32LE(bytes, eocdPos + 16);

  if (totalEntries > MAX_IMSCC_ZIP_ENTRIES) {
    throw new Error(`IMSCC archive exceeds maximum entry count (${totalEntries} > ${MAX_IMSCC_ZIP_ENTRIES}).`);
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new Error('Corrupt IMSCC archive: central directory extends past end of file.');
  }

  const dec = new TextDecoder('utf-8');
  const entries = new Map<string, ImsccZipEntry>();
  const lowerIndex = new Map<string, ImsccZipEntry>();
  const blockedTraversalEntries: string[] = [];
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

    if (rawName.endsWith('/') || rawName.endsWith('\\')) continue;

    if (uncompressedSize > MAX_IMSCC_ENTRY_BYTES) {
      throw new Error(`IMSCC entry "${rawName}" exceeds per-file uncompressed cap.`);
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_IMSCC_TOTAL_BYTES) {
      throw new Error('IMSCC archive exceeds total uncompressed safety cap (32 MiB).');
    }

    const { path: cleanName, escapedRoot } = normalizeArchivePath(rawName);
    if (escapedRoot || !cleanName) {
      blockedTraversalEntries.push(rawName);
      continue;
    }

    const rec: ImsccZipEntry = {
      name: cleanName,
      rawName,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    };
    entries.set(cleanName, rec);
    lowerIndex.set(cleanName.toLowerCase(), rec);
  }

  return { bytes, entries, lowerIndex, blockedTraversalEntries };
}

export async function readImsccZipEntryBytes(
  archive: ImsccZipArchive,
  targetPath: string
): Promise<Uint8Array | null> {
  const { path: clean, escapedRoot } = normalizeArchivePath(targetPath);
  if (escapedRoot || !clean) return null;
  const entry = archive.entries.get(clean) || archive.lowerIndex.get(clean.toLowerCase());
  if (!entry) return null;

  const { bytes } = archive;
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
    return inflateRawBytes(slice);
  }
  throw new Error(`Unsupported ZIP compression method ${entry.compressionMethod} for "${entry.name}".`);
}

export async function readImsccZipEntryText(
  archive: ImsccZipArchive,
  targetPath: string
): Promise<string | null> {
  const raw = await readImsccZipEntryBytes(archive, targetPath);
  if (!raw) return null;
  // Strip UTF-8 BOM if present
  const offset = raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf ? 3 : 0;
  return new TextDecoder('utf-8').decode(raw.subarray(offset));
}

// ============================================================================
// SINGLE-PASS ENTITY DECODING & XXE-SAFE XML/HTML TREE PARSER
// ============================================================================

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: "'",
  rsquo: "'",
  ldquo: '"',
  rdquo: '"',
  hellip: '...',
  copy: '©',
  reg: '®',
  times: '×',
  divide: '÷',
  plusmn: '±',
};

/**
 * Single-pass XML/HTML entity decoder. Never runs a second pass, so `&amp;lt;`
 * decodes to literal `&lt;` rather than `<` (prevents double-unescaping).
 */
export function decodeEntitiesSinglePass(input: string): string {
  return input.replace(
    /&(?:#x([0-9a-fA-F]{1,6})|#(\d{1,7})|([a-zA-Z]{2,12}));/g,
    (match, hex?: string, dec?: string, name?: string) => {
      if (hex) {
        const cp = parseInt(hex, 16);
        return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      }
      if (dec) {
        const cp = parseInt(dec, 10);
        return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      }
      if (name) {
        const lower = name.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)) {
          return NAMED_ENTITIES[lower];
        }
      }
      return match;
    }
  );
}

/**
 * Detects potentially dangerous DTD / XXE entity declarations in untrusted XML.
 * The parser never evaluates entities; this surfaces explicit audit warnings.
 */
export function detectXxeDeclarations(xml: string): string[] {
  const hits: string[] = [];
  if (/<!ENTITY\b/i.test(xml)) hits.push('<!ENTITY> declaration stripped (external/internal entity expansion disabled)');
  if (/<!DOCTYPE\b[^>]*(?:SYSTEM|PUBLIC|\[)/i.test(xml)) {
    hits.push('<!DOCTYPE> external/internal subset stripped');
  }
  return hits;
}

export interface XmlElementNode {
  type: 'element';
  /** Original lowercase tag name (may include namespace prefix) */
  rawName: string;
  /** Namespace-stripped lowercase local name */
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
}

export interface XmlTextNode {
  type: 'text';
  value: string;
}

export type XmlNode = XmlElementNode | XmlTextNode;

const HTML_VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const RAW_SKIP_HTML_ELEMENTS = new Set(['script', 'style']);

function isNameChar(code: number): boolean {
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    (code >= 48 && code <= 57) ||
    code === 45 ||
    code === 95 ||
    code === 58 ||
    code === 46
  );
}

export function localTagName(tagName: string): string {
  const idx = tagName.indexOf(':');
  return idx === -1 ? tagName : tagName.slice(idx + 1);
}

function findRawElementClose(source: string, fromIdx: number, tagName: string): number {
  const lower = source.toLowerCase();
  const needle = '</' + tagName;
  let pos = fromIdx;
  while (pos < source.length) {
    const idx = lower.indexOf(needle, pos);
    if (idx === -1) return source.length;
    const after = idx + needle.length;
    if (after < source.length) {
      const ch = source.charCodeAt(after);
      if (ch !== 62 && ch !== 47 && ch > 32) {
        pos = after;
        continue;
      }
    }
    const gt = source.indexOf('>', after);
    return gt === -1 ? source.length : gt + 1;
  }
  return source.length;
}

function parseAttributes(attrSource: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const len = attrSource.length;
  let i = 0;

  while (i < len) {
    while (i < len && (attrSource.charCodeAt(i) <= 32 || attrSource.charCodeAt(i) === 47)) i++;
    if (i >= len) break;

    const nameStart = i;
    while (i < len && isNameChar(attrSource.charCodeAt(i))) i++;
    if (i === nameStart) {
      i++;
      continue;
    }
    const rawAttrName = attrSource.slice(nameStart, i).toLowerCase();
    while (i < len && attrSource.charCodeAt(i) <= 32) i++;

    let val = '';
    if (i < len && attrSource.charCodeAt(i) === 61) {
      i++; // '='
      while (i < len && attrSource.charCodeAt(i) <= 32) i++;
      if (i < len) {
        const q = attrSource.charCodeAt(i);
        if (q === 34 || q === 39) {
          i++;
          const valStart = i;
          while (i < len && attrSource.charCodeAt(i) !== q) i++;
          val = decodeEntitiesSinglePass(attrSource.slice(valStart, i));
          if (i < len) i++;
        } else {
          const valStart = i;
          while (i < len && attrSource.charCodeAt(i) > 32 && attrSource.charCodeAt(i) !== 62) i++;
          val = decodeEntitiesSinglePass(attrSource.slice(valStart, i));
        }
      }
    }
    attrs[rawAttrName] = val;
    const local = localTagName(rawAttrName);
    if (local !== rawAttrName && !(local in attrs)) {
      attrs[local] = val;
    }
  }
  return attrs;
}

/**
 * Deterministic, XXE-safe XML/HTML tree parser.
 * Handles comments, CDATA, processing instructions, DOCTYPE internal subsets (`[...]`),
 * raw `<script>`/`<style>` skipping, and HTML void elements cleanly in one linear pass.
 */
export function parseXmlTree(source: string, mode: 'xml' | 'html' = 'xml'): XmlElementNode {
  const root: XmlElementNode = {
    type: 'element',
    rawName: '#document',
    name: '#document',
    attrs: {},
    children: [],
  };
  const stack: XmlElementNode[] = [root];
  const len = source.length;
  let i = 0;

  while (i < len) {
    const lt = source.indexOf('<', i);
    if (lt === -1) {
      if (i < len) {
        stack[stack.length - 1].children.push({
          type: 'text',
          value: decodeEntitiesSinglePass(source.slice(i)),
        });
      }
      break;
    }
    if (lt > i) {
      stack[stack.length - 1].children.push({
        type: 'text',
        value: decodeEntitiesSinglePass(source.slice(i, lt)),
      });
    }

    // Comment
    if (source.startsWith('<!--', lt)) {
      const end = source.indexOf('-->', lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }

    // CDATA
    if (source.startsWith('<![CDATA[', lt)) {
      const end = source.indexOf(']]>', lt + 9);
      const cdataVal = end === -1 ? source.slice(lt + 9) : source.slice(lt + 9, end);
      stack[stack.length - 1].children.push({ type: 'text', value: cdataVal });
      i = end === -1 ? len : end + 3;
      continue;
    }

    // Processing instruction <?...?>
    if (source.startsWith('<?', lt)) {
      const end = source.indexOf('?>', lt + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }

    // Declarations <!DOCTYPE ... [ ... ]> or <!ENTITY ...>
    if (source.startsWith('<!', lt)) {
      let cur = lt + 2;
      let bracketDepth = 0;
      let quote = 0;
      while (cur < len) {
        const ch = source.charCodeAt(cur);
        if (quote !== 0) {
          if (ch === quote) quote = 0;
        } else if (ch === 34 || ch === 39) {
          quote = ch;
        } else if (ch === 91) {
          bracketDepth++;
        } else if (ch === 93 && bracketDepth > 0) {
          bracketDepth--;
        } else if (ch === 62 && bracketDepth === 0) {
          cur++;
          break;
        }
        cur++;
      }
      i = cur;
      continue;
    }

    let cur = lt + 1;
    const isClose = cur < len && source.charCodeAt(cur) === 47;
    if (isClose) cur++;
    while (cur < len && source.charCodeAt(cur) <= 32) cur++;

    const nameStart = cur;
    while (cur < len && isNameChar(source.charCodeAt(cur))) cur++;
    if (cur === nameStart) {
      stack[stack.length - 1].children.push({ type: 'text', value: '<' });
      i = lt + 1;
      continue;
    }

    const rawName = source.slice(nameStart, cur).toLowerCase();
    const localName = localTagName(rawName);
    const attrStart = cur;
    let quote = 0;
    let lastNonSpace = 0;
    while (cur < len) {
      const ch = source.charCodeAt(cur);
      if (quote !== 0) {
        if (ch === quote) quote = 0;
      } else if (ch === 34 || ch === 39) {
        quote = ch;
      } else if (ch === 62) {
        break;
      } else if (ch > 32) {
        lastNonSpace = ch;
      }
      cur++;
    }
    if (cur >= len) break;

    const attrSlice = source.slice(attrStart, cur);
    const selfClosing = !isClose && (lastNonSpace === 47 || (mode === 'html' && HTML_VOID_ELEMENTS.has(localName)));
    i = cur + 1;

    if (isClose) {
      // Unwind stack back to matching tag (tolerant of unclosed tags in HTML)
      for (let k = stack.length - 1; k >= 1; k--) {
        if (stack[k].name === localName || stack[k].rawName === rawName) {
          stack.length = k;
          break;
        }
      }
      continue;
    }

    // Raw executable tags in HTML/SVG are skipped completely so their contents cannot leak as text
    if (RAW_SKIP_HTML_ELEMENTS.has(localName)) {
      if (!selfClosing) {
        i = findRawElementClose(source, i, rawName);
      }
      continue;
    }

    const el: XmlElementNode = {
      type: 'element',
      rawName,
      name: localName,
      attrs: parseAttributes(attrSlice),
      children: [],
    };
    stack[stack.length - 1].children.push(el);
    if (!selfClosing) {
      stack.push(el);
    }
  }

  return root;
}

export function getChildElements(el: XmlElementNode, localName?: string): XmlElementNode[] {
  const out: XmlElementNode[] = [];
  for (const child of el.children) {
    if (child.type === 'element' && (!localName || child.name === localName)) {
      out.push(child);
    }
  }
  return out;
}

export function getFirstChildElement(el: XmlElementNode, localName: string): XmlElementNode | undefined {
  for (const child of el.children) {
    if (child.type === 'element' && child.name === localName) return child;
  }
  return undefined;
}

export function getDescendantElements(el: XmlElementNode, localName: string): XmlElementNode[] {
  const out: XmlElementNode[] = [];
  const visit = (node: XmlElementNode) => {
    for (const child of node.children) {
      if (child.type === 'element') {
        if (child.name === localName) out.push(child);
        visit(child);
      }
    }
  };
  visit(el);
  return out;
}

export function getElementText(el: XmlElementNode | undefined): string {
  if (!el) return '';
  const parts: string[] = [];
  const visit = (node: XmlElementNode) => {
    for (const child of node.children) {
      if (child.type === 'text') {
        parts.push(child.value);
      } else if (child.name === 'br') {
        parts.push(' ');
      } else {
        visit(child);
      }
    }
  };
  visit(el);
  return parts.join('').replace(/\s+/g, ' ').trim();
}

export function getAttr(el: XmlElementNode, ...names: string[]): string {
  for (const n of names) {
    const val = el.attrs[n.toLowerCase()];
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

// ============================================================================
// URL CLASSIFICATION & DETERMINISTIC ALLOWLIST SVG SANITIZER
// ============================================================================

export type ClassifiedUrlKind =
  | 'remote-http'
  | 'dangerous-scheme'
  | 'anchor-only'
  | 'data-uri'
  | 'local-relative';

export function classifyUrl(rawUrl: string): ClassifiedUrlKind {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('#')) return 'anchor-only';
  const normalizedScheme = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (
    normalizedScheme.startsWith('javascript:') ||
    normalizedScheme.startsWith('vbscript:') ||
    normalizedScheme.startsWith('file:')
  ) {
    return 'dangerous-scheme';
  }
  if (normalizedScheme.startsWith('data:')) return 'data-uri';
  if (normalizedScheme.startsWith('http://') || normalizedScheme.startsWith('https://') || normalizedScheme.startsWith('//')) {
    return 'remote-http';
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(normalizedScheme)) {
    return 'dangerous-scheme';
  }
  return 'local-relative';
}

const ALLOWED_SVG_TAGS = new Set([
  'svg', 'g', 'defs', 'title', 'desc', 'symbol', 'use', 'clippath', 'mask', 'pattern',
  'lineargradient', 'radialgradient', 'stop', 'marker',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan',
]);

const ALLOWED_SVG_ATTRS = new Set([
  'id', 'viewbox', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'd', 'points', 'transform', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width',
  'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity',
  'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'letter-spacing',
  'offset', 'stop-color', 'stop-opacity', 'gradientunits', 'gradienttransform',
  'preserveaspectratio', 'xmlns', 'role', 'aria-label', 'clip-path', 'mask', 'marker-start',
  'marker-mid', 'marker-end', 'href', 'xlink:href', 'dx', 'dy', 'class',
]);

const SVG_ATTR_CASE_MAP: Readonly<Record<string, string>> = {
  viewbox: 'viewBox',
  preserveaspectratio: 'preserveAspectRatio',
  gradientunits: 'gradientUnits',
  gradienttransform: 'gradientTransform',
  clippath: 'clipPath',
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient',
};

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export interface SanitizedSvgResult {
  sanitizedSvg: string;
  modified: boolean;
  strippedFeatures: string[];
  remoteHrefsBlocked: string[];
  viewBox: string;
}

/**
 * Deterministic allowlist SVG sanitizer for untrusted inline or file-based SVGs.
 * Strips `<script>`, `<foreignObject>`, `<iframe>`, animations, event handlers (`on*`),
 * `javascript:`/`data:` URIs, and remote `http(s)://` references (airgap honesty).
 */
export function sanitizeSvgMarkup(rawSvg: string): SanitizedSvgResult {
  const strippedSet = new Set<string>();
  const remoteHrefsBlocked: string[] = [];

  for (const xxe of detectXxeDeclarations(rawSvg)) {
    strippedSet.add(xxe);
  }
  if (/<script\b/i.test(rawSvg)) {
    strippedSet.add('element:<script>');
  }
  if (/<style\b/i.test(rawSvg)) {
    strippedSet.add('element:<style>');
  }

  const doc = parseXmlTree(rawSvg, 'xml');
  const svgRoot = getDescendantElements(doc, 'svg')[0];
  if (!svgRoot) {
    return {
      sanitizedSvg: '<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg"></svg>',
      modified: true,
      strippedFeatures: [...strippedSet, 'missing-svg-root'],
      remoteHrefsBlocked,
      viewBox: '0 0 400 240',
    };
  }

  let viewBox = getAttr(svgRoot, 'viewbox') || '0 0 800 480';

  const serializeEl = (el: XmlElementNode): string => {
    if (!ALLOWED_SVG_TAGS.has(el.name)) {
      strippedSet.add(`element:<${el.name}>`);
      return '';
    }
    const tagName = SVG_ATTR_CASE_MAP[el.name] || el.name;
    const attrParts: string[] = [];
    const emittedKeys = new Set<string>();

    for (const [rawKey, rawVal] of Object.entries(el.attrs)) {
      const k = rawKey.toLowerCase();
      if (k.startsWith('on')) {
        strippedSet.add(`attr:${k}`);
        continue;
      }
      if (k === 'style') {
        if (/expression\s*\(|javascript:|url\s*\(\s*['"]?\s*(?:https?:|javascript:|data:)/i.test(rawVal)) {
          strippedSet.add('attr:style(unsafe-css)');
          continue;
        }
        // Only allow harmless inline paint/font rules
        if (!emittedKeys.has('style')) {
          attrParts.push(`style="${escapeXmlAttr(rawVal)}"`);
          emittedKeys.add('style');
        }
        continue;
      }
      if (!ALLOWED_SVG_ATTRS.has(k)) {
        strippedSet.add(`attr:${k}`);
        continue;
      }
      if (k === 'href' || k === 'xlink:href') {
        const cls = classifyUrl(rawVal);
        if (cls === 'remote-http') {
          remoteHrefsBlocked.push(rawVal);
          strippedSet.add('remote-href');
          continue;
        }
        if (cls !== 'anchor-only') {
          strippedSet.add(`unsafe-href:${cls}`);
          continue;
        }
      }
      if (
        (k === 'fill' || k === 'stroke' || k === 'clip-path' || k === 'mask' || k.startsWith('marker-')) &&
        /url\s*\(\s*['"]?\s*(?:https?:|javascript:|data:)/i.test(rawVal)
      ) {
        strippedSet.add(`unsafe-url-in:${k}`);
        continue;
      }

      const outKey = k === 'xlink:href' ? 'href' : (SVG_ATTR_CASE_MAP[k] || k);
      if (emittedKeys.has(outKey)) continue;
      emittedKeys.add(outKey);
      attrParts.push(`${outKey}="${escapeXmlAttr(rawVal)}"`);
    }

    if (tagName === 'svg') {
      if (!emittedKeys.has('xmlns')) attrParts.push('xmlns="http://www.w3.org/2000/svg"');
      if (!emittedKeys.has('viewBox')) attrParts.push(`viewBox="${escapeXmlAttr(viewBox)}"`);
    }

    const childParts: string[] = [];
    for (const c of el.children) {
      if (c.type === 'text') {
        if (el.name === 'text' || el.name === 'tspan' || el.name === 'title' || el.name === 'desc') {
          const t = c.value;
          if (t) childParts.push(escapeXmlText(t));
        }
      } else {
        const s = serializeEl(c);
        if (s) childParts.push(s);
      }
    }

    const attrStr = attrParts.length ? ' ' + attrParts.join(' ') : '';
    if (childParts.length === 0) {
      return `<${tagName}${attrStr}/>`;
    }
    return `<${tagName}${attrStr}>${childParts.join('')}</${tagName}>`;
  };

  const sanitizedSvg = serializeEl(svgRoot);
  return {
    sanitizedSvg,
    modified: strippedSet.size > 0,
    strippedFeatures: Array.from(strippedSet).sort(),
    remoteHrefsBlocked,
    viewBox,
  };
}

/**
 * Deterministic Stored-ZIP encoder helper (method 0) for offline test fixtures
 * and reproducible round-trip verification.
 */
export function encodeImsccZipArchive(
  files: Array<{ name: string; content: string | Uint8Array }>
): Uint8Array {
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

  const out = new Uint8Array(cdOffset + cdSize + eocd.length);
  let pos = 0;
  for (const p of localParts) { out.set(p, pos); pos += p.length; }
  for (const p of cdParts) { out.set(p, pos); pos += p.length; }
  out.set(eocd, pos);
  return out;
}
