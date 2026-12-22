/**
 * src/utils/mp4AtomParser.ts
 *
 * Zero-Dependency Pure-TypeScript ISOBMFF / MP4 / QuickTime Atom Parser
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on .mp4/.m4v/.mov drop (0 B added to initial SPA boot, 0 npm deps).
 * Uses zero-copy Blob.slice() header walking so 250 MB videos never load `mdat` into JS RAM:
 *  - Reads `ftyp` brand, `mvhd` duration, `tkhd`/`stsd` video/audio codec & dimensions
 *  - Extracts `moov/udta/meta/ilst` tags (title, artist, album, description, year, genre)
 *  - Extracts Nero/FFmpeg `chpl` chapters AND QuickTime `tref/chap` chapter tracks
 *  - Extracts embedded `tx3g` / `text` / `wvtt` subtitle/caption cues directly from sample tables
 */

export interface Mp4Tags {
  title?: string;
  artist?: string;
  album?: string;
  description?: string;
  year?: string;
  genre?: string;
}

export interface Mp4ChapterCue {
  startSec: number;
  endSec?: number;
  title: string;
}

export interface Mp4SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
  lang?: string;
}

export interface Mp4ParsedMetadata {
  brand: string;
  durationSec: number;
  width: number;
  height: number;
  videoCodec?: string;
  audioCodec?: string;
  tags: Mp4Tags;
  chapters: Mp4ChapterCue[];
  subtitles: Mp4SubtitleCue[];
}

interface RawBox {
  type: string;
  start: number;
  headerSize: number;
  end: number;
}

interface TrackSampleTiming {
  offset: number;
  size: number;
  startSec: number;
  endSec: number;
}

interface ParsedTrack {
  trackId: number;
  handler: string; // 'vide' | 'soun' | 'sbtl' | 'text' | 'subt' | ...
  codec: string;
  timescale: number;
  durationSec: number;
  width: number;
  height: number;
  lang: string;
  chapRefIds: number[];
  samples: TrackSampleTiming[];
}

const MAX_MOOV_BYTES = 12 * 1024 * 1024;
const MAX_TOP_BOXES = 512;
const MAX_CHILD_BOXES = 2048;
const MAX_TEXT_CUES = 200;
const MAX_SAMPLE_TEXT_BYTES = 4096;

const utf8Decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;
const utf16BeDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-16be', { fatal: false }) : null;

function readFourCC(view: DataView, offset: number): string {
  if (offset + 4 > view.byteLength) return '';
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3)
  );
}

function readUint64AsNumber(view: DataView, offset: number): number {
  if (offset + 8 > view.byteLength) return 0;
  const hi = view.getUint32(offset, false);
  const lo = view.getUint32(offset + 4, false);
  return hi * 4294967296 + lo;
}

function decodeUtf8(bytes: Uint8Array): string {
  if (!bytes.length) return '';
  if (utf8Decoder) {
    return utf8Decoder.decode(bytes);
  }
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function decodeTextBytes(bytes: Uint8Array, isUtf16 = false): string {
  if (!bytes.length) return '';
  if (isUtf16 || (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff)) {
    const slice = bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff ? bytes.subarray(2) : bytes;
    if (utf16BeDecoder) return utf16BeDecoder.decode(slice);
  }
  return decodeUtf8(bytes);
}

function cleanText(raw: string): string {
  return String(raw || '')
    .replace(/\u0000+/g, '')
    .replace(/\r\n/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function decodeIso639Lang(packed: number): string {
  const c1 = ((packed >> 10) & 0x1f) + 0x60;
  const c2 = ((packed >> 5) & 0x1f) + 0x60;
  const c3 = (packed & 0x1f) + 0x60;
  if (c1 < 97 || c1 > 122 || c2 < 97 || c2 > 122 || c3 < 97 || c3 > 122) return 'und';
  return String.fromCharCode(c1, c2, c3);
}

function iterBoxes(view: DataView, start: number, end: number): RawBox[] {
  const out: RawBox[] = [];
  let pos = start;
  let guard = 0;
  while (pos + 8 <= end && guard < MAX_CHILD_BOXES) {
    guard++;
    const rawSize = view.getUint32(pos, false);
    const type = readFourCC(view, pos + 4);
    let headerSize = 8;
    let size = rawSize;
    if (rawSize === 1) {
      if (pos + 16 > end) break;
      size = readUint64AsNumber(view, pos + 8);
      headerSize = 16;
    } else if (rawSize === 0) {
      size = end - pos;
    }
    if (!Number.isFinite(size) || size < headerSize || pos + size > end) {
      break;
    }
    out.push({ type, start: pos, headerSize, end: pos + size });
    pos += size;
  }
  return out;
}

function parseMvhd(view: DataView, start: number, end: number): { timescale: number; durationSec: number } {
  if (start + 20 > end) return { timescale: 0, durationSec: 0 };
  const version = view.getUint8(start);
  if (version === 1) {
    if (start + 32 > end) return { timescale: 0, durationSec: 0 };
    const timescale = view.getUint32(start + 20, false);
    const duration = readUint64AsNumber(view, start + 24);
    return { timescale, durationSec: timescale > 0 ? duration / timescale : 0 };
  }
  const timescale = view.getUint32(start + 12, false);
  const duration = view.getUint32(start + 16, false);
  return { timescale, durationSec: timescale > 0 ? duration / timescale : 0 };
}

function parseIlstTags(view: DataView, bytes: Uint8Array, start: number, end: number, tags: Mp4Tags): void {
  const items = iterBoxes(view, start, end);
  for (const item of items) {
    const children = iterBoxes(view, item.start + item.headerSize, item.end);
    const dataBox = children.find((b) => b.type === 'data');
    if (!dataBox) continue;
    // data box payload: 4-byte type indicator + 4-byte locale + value bytes
    const valStart = dataBox.start + dataBox.headerSize + 8;
    if (valStart >= dataBox.end) continue;
    const typeIndicator = view.getUint32(dataBox.start + dataBox.headerSize, false);
    const isUtf16 = typeIndicator === 2;
    if (typeIndicator !== 1 && typeIndicator !== 2 && typeIndicator !== 0) continue;
    const text = cleanText(decodeTextBytes(bytes.subarray(valStart, dataBox.end), isUtf16));
    if (!text) continue;

    switch (item.type) {
      case '\u00a9nam':
        if (!tags.title) tags.title = text;
        break;
      case '\u00a9ART':
      case 'aART':
        if (!tags.artist) tags.artist = text;
        break;
      case '\u00a9alb':
        if (!tags.album) tags.album = text;
        break;
      case '\u00a9cmt':
      case 'desc':
      case 'ldes':
        if (!tags.description || text.length > tags.description.length) tags.description = text;
        break;
      case '\u00a9day':
        if (!tags.year) tags.year = text;
        break;
      case '\u00a9gen':
        if (!tags.genre) tags.genre = text;
        break;
      default:
        break;
    }
  }
}

function parseChpl(view: DataView, bytes: Uint8Array, start: number, end: number): Mp4ChapterCue[] {
  if (start + 5 > end) return [];
  const version = view.getUint8(start);
  let pos = start + 4; // version (1) + flags (3)
  let count = 0;
  if (version === 1) {
    if (pos + 5 > end) return [];
    pos += 4; // reserved uint32 in Nero v1 chpl
    count = view.getUint8(pos);
    pos += 1;
  } else {
    if (pos + 4 > end) return [];
    count = view.getUint32(pos, false);
    pos += 4;
  }
  const chapters: Mp4ChapterCue[] = [];
  const safeCount = Math.min(count, MAX_TEXT_CUES);
  for (let i = 0; i < safeCount && pos + 9 <= end; i++) {
    const start100ns = readUint64AsNumber(view, pos);
    pos += 8;
    const len = view.getUint8(pos);
    pos += 1;
    if (pos + len > end) break;
    const title = cleanText(decodeUtf8(bytes.subarray(pos, pos + len)));
    pos += len;
    if (title) {
      chapters.push({
        startSec: Math.max(0, Number((start100ns / 10_000_000).toFixed(3))),
        title,
      });
    }
  }
  return chapters;
}

function parseUdta(view: DataView, bytes: Uint8Array, start: number, end: number, tags: Mp4Tags, chapters: Mp4ChapterCue[]): void {
  const boxes = iterBoxes(view, start, end);
  for (const b of boxes) {
    const payloadStart = b.start + b.headerSize;
    if (b.type === 'meta') {
      // ISO `meta` is a FullBox (4 bytes version/flags); QuickTime `meta` skips them.
      const hasFullBoxHeader =
        payloadStart + 12 <= b.end &&
        ['hdlr', 'ilst', 'keys', 'mhdr'].includes(readFourCC(view, payloadStart + 8));
      const metaStart = hasFullBoxHeader ? payloadStart + 4 : payloadStart;
      const metaChildren = iterBoxes(view, metaStart, b.end);
      for (const mc of metaChildren) {
        if (mc.type === 'ilst') {
          parseIlstTags(view, bytes, mc.start + mc.headerSize, mc.end, tags);
        }
      }
    } else if (b.type === 'chpl') {
      const parsed = parseChpl(view, bytes, payloadStart, b.end);
      chapters.push(...parsed);
    } else if (b.type === '\u00a9nam' || b.type === '\u00a9cmt' || b.type === '\u00a9ART') {
      // QuickTime international text atom: [2-byte length][2-byte lang][text]
      if (payloadStart + 4 < b.end) {
        const strLen = view.getUint16(payloadStart, false);
        const textStart = payloadStart + 4;
        const textEnd = Math.min(b.end, textStart + strLen);
        const text = cleanText(decodeUtf8(bytes.subarray(textStart, textEnd)));
        if (text) {
          if (b.type === '\u00a9nam' && !tags.title) tags.title = text;
          else if (b.type === '\u00a9cmt' && !tags.description) tags.description = text;
          else if (b.type === '\u00a9ART' && !tags.artist) tags.artist = text;
        }
      }
    }
  }
}

function parseSampleTable(
  view: DataView,
  stblStart: number,
  stblEnd: number,
  timescale: number
): { codec: string; samples: TrackSampleTiming[] } {
  const boxes = iterBoxes(view, stblStart, stblEnd);
  let codec = '';
  const stts: Array<{ count: number; delta: number }> = [];
  const stsc: Array<{ firstChunk: number; samplesPerChunk: number }> = [];
  let sampleSizes: number[] = [];
  let uniformSize = 0;
  let totalSampleCount = 0;
  const chunkOffsets: number[] = [];

  for (const b of boxes) {
    const p = b.start + b.headerSize;
    if (b.type === 'stsd' && p + 16 <= b.end) {
      const entryCount = view.getUint32(p + 4, false);
      if (entryCount > 0 && p + 16 <= b.end) {
        codec = readFourCC(view, p + 12).trim();
      }
    } else if (b.type === 'stts' && p + 8 <= b.end) {
      const count = Math.min(view.getUint32(p + 4, false), 4096);
      let cursor = p + 8;
      for (let i = 0; i < count && cursor + 8 <= b.end; i++, cursor += 8) {
        stts.push({
          count: view.getUint32(cursor, false),
          delta: view.getUint32(cursor + 4, false),
        });
      }
    } else if (b.type === 'stsc' && p + 8 <= b.end) {
      const count = Math.min(view.getUint32(p + 4, false), 4096);
      let cursor = p + 8;
      for (let i = 0; i < count && cursor + 12 <= b.end; i++, cursor += 12) {
        stsc.push({
          firstChunk: view.getUint32(cursor, false),
          samplesPerChunk: view.getUint32(cursor + 4, false),
        });
      }
    } else if (b.type === 'stsz' && p + 12 <= b.end) {
      uniformSize = view.getUint32(p + 4, false);
      totalSampleCount = Math.min(view.getUint32(p + 8, false), MAX_TEXT_CUES * 4);
      if (uniformSize === 0) {
        sampleSizes = [];
        let cursor = p + 12;
        for (let i = 0; i < totalSampleCount && cursor + 4 <= b.end; i++, cursor += 4) {
          sampleSizes.push(view.getUint32(cursor, false));
        }
      }
    } else if (b.type === 'stco' && p + 8 <= b.end) {
      const count = Math.min(view.getUint32(p + 4, false), MAX_TEXT_CUES * 4);
      let cursor = p + 8;
      for (let i = 0; i < count && cursor + 4 <= b.end; i++, cursor += 4) {
        chunkOffsets.push(view.getUint32(cursor, false));
      }
    } else if (b.type === 'co64' && p + 8 <= b.end) {
      const count = Math.min(view.getUint32(p + 4, false), MAX_TEXT_CUES * 4);
      let cursor = p + 8;
      for (let i = 0; i < count && cursor + 8 <= b.end; i++, cursor += 8) {
        chunkOffsets.push(readUint64AsNumber(view, cursor));
      }
    }
  }

  // Only build per-sample file-offset tables for lightweight text/subtitle/chapter tracks
  const isTextCodec = ['tx3g', 'text', 'wvtt', 'stpp'].includes(codec);
  if (!isTextCodec || totalSampleCount === 0 || chunkOffsets.length === 0 || timescale <= 0) {
    return { codec, samples: [] };
  }

  // Expand per-sample durations from stts
  const deltas: number[] = [];
  for (const e of stts) {
    for (let i = 0; i < e.count && deltas.length < totalSampleCount; i++) {
      deltas.push(e.delta);
    }
    if (deltas.length >= totalSampleCount) break;
  }

  // Expand per-sample byte offsets from stsc + stco/co64 + stsz
  const samples: TrackSampleTiming[] = [];
  let sampleIdx = 0;
  let timeTicks = 0;
  for (let chunkIdx = 0; chunkIdx < chunkOffsets.length && sampleIdx < totalSampleCount && samples.length < MAX_TEXT_CUES; chunkIdx++) {
    const chunkOneBased = chunkIdx + 1;
    let spc = 1;
    for (let j = 0; j < stsc.length; j++) {
      if (stsc[j].firstChunk <= chunkOneBased) {
        spc = Math.max(1, stsc[j].samplesPerChunk);
      } else {
        break;
      }
    }
    let byteCursor = chunkOffsets[chunkIdx];
    for (let k = 0; k < spc && sampleIdx < totalSampleCount && samples.length < MAX_TEXT_CUES; k++) {
      const size = uniformSize > 0 ? uniformSize : (sampleSizes[sampleIdx] || 0);
      const delta = deltas[sampleIdx] ?? 0;
      const startSec = timeTicks / timescale;
      timeTicks += delta;
      const endSec = timeTicks / timescale;
      if (size > 0 && size <= MAX_SAMPLE_TEXT_BYTES) {
        samples.push({
          offset: byteCursor,
          size,
          startSec: Number(startSec.toFixed(3)),
          endSec: Number(Math.max(startSec + 0.25, endSec).toFixed(3)),
        });
      }
      byteCursor += size;
      sampleIdx++;
    }
  }

  return { codec, samples };
}

function parseTrak(view: DataView, start: number, end: number): ParsedTrack {
  const track: ParsedTrack = {
    trackId: 0,
    handler: '',
    codec: '',
    timescale: 0,
    durationSec: 0,
    width: 0,
    height: 0,
    lang: 'und',
    chapRefIds: [],
    samples: [],
  };

  const boxes = iterBoxes(view, start, end);
  for (const b of boxes) {
    const p = b.start + b.headerSize;
    if (b.type === 'tkhd' && p + 84 <= b.end) {
      const version = view.getUint8(p);
      if (version === 1 && p + 96 <= b.end) {
        track.trackId = view.getUint32(p + 20, false);
        track.width = Math.round(view.getUint32(p + 88, false) / 65536);
        track.height = Math.round(view.getUint32(p + 92, false) / 65536);
      } else {
        track.trackId = view.getUint32(p + 12, false);
        track.width = Math.round(view.getUint32(p + 76, false) / 65536);
        track.height = Math.round(view.getUint32(p + 80, false) / 65536);
      }
    } else if (b.type === 'tref') {
      const refs = iterBoxes(view, p, b.end);
      for (const r of refs) {
        if (r.type === 'chap') {
          for (let pos = r.start + r.headerSize; pos + 4 <= r.end; pos += 4) {
            track.chapRefIds.push(view.getUint32(pos, false));
          }
        }
      }
    } else if (b.type === 'mdia') {
      const mdiaBoxes = iterBoxes(view, p, b.end);
      for (const mb of mdiaBoxes) {
        const mp = mb.start + mb.headerSize;
        if (mb.type === 'mdhd' && mp + 22 <= mb.end) {
          const ver = view.getUint8(mp);
          if (ver === 1 && mp + 34 <= mb.end) {
            track.timescale = view.getUint32(mp + 20, false);
            const dur = readUint64AsNumber(view, mp + 24);
            track.durationSec = track.timescale > 0 ? dur / track.timescale : 0;
            track.lang = decodeIso639Lang(view.getUint16(mp + 32, false));
          } else {
            track.timescale = view.getUint32(mp + 12, false);
            const dur = view.getUint32(mp + 16, false);
            track.durationSec = track.timescale > 0 ? dur / track.timescale : 0;
            track.lang = decodeIso639Lang(view.getUint16(mp + 20, false));
          }
        } else if (mb.type === 'hdlr' && mp + 12 <= mb.end) {
          track.handler = readFourCC(view, mp + 8);
        } else if (mb.type === 'minf') {
          const minfBoxes = iterBoxes(view, mp, mb.end);
          for (const sb of minfBoxes) {
            if (sb.type === 'stbl') {
              const parsed = parseSampleTable(view, sb.start + sb.headerSize, sb.end, track.timescale || 1000);
              track.codec = parsed.codec;
              track.samples = parsed.samples;
            }
          }
        }
      }
    }
  }

  return track;
}

function decodeTextSamplePayload(bytes: Uint8Array, codec: string): string {
  if (!bytes.length) return '';
  if (codec === 'wvtt') {
    // WebVTT-in-MP4 sample contains `vttc` -> `payl` box
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const boxes = iterBoxes(view, 0, bytes.byteLength);
    for (const b of boxes) {
      if (b.type === 'vttc') {
        const inner = iterBoxes(view, b.start + b.headerSize, b.end);
        const payl = inner.find((x) => x.type === 'payl');
        if (payl) {
          return cleanText(decodeUtf8(bytes.subarray(payl.start + payl.headerSize, payl.end)));
        }
      } else if (b.type === 'payl') {
        return cleanText(decodeUtf8(bytes.subarray(b.start + b.headerSize, b.end)));
      }
    }
    return '';
  }

  // tx3g / QuickTime `text`: 2-byte big-endian text length followed by UTF-8 (or UTF-16 BOM)
  if (bytes.length >= 2) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const len = view.getUint16(0, false);
    if (len > 0 && 2 + len <= bytes.length) {
      return cleanText(decodeTextBytes(bytes.subarray(2, 2 + len)));
    }
  }
  return cleanText(decodeTextBytes(bytes));
}

async function parseMoovInternal(
  moovBytes: Uint8Array,
  brand: string,
  readRange: (offset: number, size: number) => Promise<Uint8Array | null>
): Promise<Mp4ParsedMetadata> {
  const view = new DataView(moovBytes.buffer, moovBytes.byteOffset, moovBytes.byteLength);
  const top = iterBoxes(view, 0, moovBytes.byteLength);

  let durationSec = 0;
  let width = 0;
  let height = 0;
  let videoCodec: string | undefined;
  let audioCodec: string | undefined;
  const tags: Mp4Tags = {};
  const chapters: Mp4ChapterCue[] = [];
  const subtitles: Mp4SubtitleCue[] = [];
  const tracks: ParsedTrack[] = [];

  for (const b of top) {
    const p = b.start + b.headerSize;
    if (b.type === 'mvhd') {
      const mvhd = parseMvhd(view, p, b.end);
      if (mvhd.durationSec > 0) durationSec = Number(mvhd.durationSec.toFixed(2));
    } else if (b.type === 'udta') {
      parseUdta(view, moovBytes, p, b.end, tags, chapters);
    } else if (b.type === 'trak') {
      tracks.push(parseTrak(view, p, b.end));
    }
  }

  const chapterTrackIds = new Set<number>();
  for (const tr of tracks) {
    for (const refId of tr.chapRefIds) chapterTrackIds.add(refId);
    if (tr.handler === 'vide') {
      if (tr.width > 0 && tr.height > 0 && width === 0) {
        width = tr.width;
        height = tr.height;
      }
      if (tr.codec && !videoCodec) videoCodec = tr.codec;
      if (durationSec <= 0 && tr.durationSec > 0) durationSec = Number(tr.durationSec.toFixed(2));
    } else if (tr.handler === 'soun') {
      if (tr.codec && !audioCodec) audioCodec = tr.codec;
    }
  }

  // Extract QuickTime chapter track samples (only if `chpl` wasn't already present)
  // and embedded subtitle/caption track samples (`sbtl` / `tx3g` / `wvtt`).
  for (const tr of tracks) {
    if (!tr.samples.length) continue;
    const isChapterTrack = chapterTrackIds.has(tr.trackId) || (tr.handler === 'text' && chapters.length === 0 && tr.codec === 'text');
    const isSubtitleTrack = tr.handler === 'sbtl' || tr.handler === 'subt' || (tr.codec === 'tx3g' && !isChapterTrack) || tr.codec === 'wvtt';
    if (!isChapterTrack && !isSubtitleTrack) continue;
    if (isChapterTrack && chapters.length > 0) continue;
    if (isSubtitleTrack && subtitles.length > 0) continue;

    for (const s of tr.samples) {
      const raw = await readRange(s.offset, s.size);
      if (!raw) continue;
      const text = decodeTextSamplePayload(raw, tr.codec);
      if (!text) continue;
      if (isChapterTrack) {
        chapters.push({ startSec: s.startSec, endSec: s.endSec, title: text });
      } else if (isSubtitleTrack) {
        subtitles.push({
          startSec: s.startSec,
          endSec: s.endSec,
          text,
          lang: tr.lang !== 'und' ? tr.lang : undefined,
        });
      }
    }
  }

  // Sort & deduplicate chapters chronologically
  chapters.sort((a, b) => a.startSec - b.startSec);
  const dedupedChapters: Mp4ChapterCue[] = [];
  for (const ch of chapters) {
    const prev = dedupedChapters[dedupedChapters.length - 1];
    if (prev && Math.abs(prev.startSec - ch.startSec) < 0.05 && prev.title === ch.title) continue;
    dedupedChapters.push(ch);
  }

  subtitles.sort((a, b) => a.startSec - b.startSec);

  return {
    brand,
    durationSec,
    width,
    height,
    videoCodec,
    audioCodec,
    tags,
    chapters: dedupedChapters,
    subtitles,
  };
}

/**
 * Parses MP4/ISOBMFF metadata directly from an in-memory ArrayBuffer/Uint8Array.
 * Ideal for small buffers and deterministic Node.js tests.
 */
export async function parseMp4MetadataFromBuffer(input: ArrayBuffer | Uint8Array): Promise<Mp4ParsedMetadata | null> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 16) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const topBoxes = iterBoxes(view, 0, bytes.byteLength);
  const ftyp = topBoxes.find((b) => b.type === 'ftyp');
  const moov = topBoxes.find((b) => b.type === 'moov');
  if (!moov) return null;

  const brand = ftyp && ftyp.start + ftyp.headerSize + 4 <= ftyp.end
    ? readFourCC(view, ftyp.start + ftyp.headerSize).trim()
    : 'mp42';
  const moovSlice = bytes.subarray(moov.start + moov.headerSize, moov.end);

  return parseMoovInternal(moovSlice, brand, async (offset, size) => {
    if (offset < 0 || size <= 0 || offset + size > bytes.byteLength) return null;
    return bytes.subarray(offset, offset + size);
  });
}

/**
 * Zero-copy streaming MP4 atom parser for browser File/Blob objects (up to 250+ MB).
 * Walks ONLY 16-byte box headers across the file—skipping `mdat` video bytes completely—
 * and slices only `ftyp`, `moov`, and tiny embedded text/chapter sample ranges.
 */
export async function parseMp4MetadataFromBlob(blob: Blob): Promise<Mp4ParsedMetadata | null> {
  if (!blob || blob.size < 16 || typeof blob.slice !== 'function') return null;

  let pos = 0;
  let guard = 0;
  let brand = '';
  let moovRange: { start: number; end: number } | null = null;

  while (pos + 8 <= blob.size && guard < MAX_TOP_BOXES) {
    guard++;
    const hdrBuf = await blob.slice(pos, Math.min(blob.size, pos + 16)).arrayBuffer();
    if (hdrBuf.byteLength < 8) break;
    const hdrView = new DataView(hdrBuf);
    const rawSize = hdrView.getUint32(0, false);
    const type = readFourCC(hdrView, 4);
    let headerSize = 8;
    let size = rawSize;
    if (rawSize === 1) {
      if (hdrBuf.byteLength < 16) break;
      size = readUint64AsNumber(hdrView, 8);
      headerSize = 16;
    } else if (rawSize === 0) {
      size = blob.size - pos;
    }
    if (!Number.isFinite(size) || size < headerSize || pos + size > blob.size) {
      break;
    }

    if (type === 'ftyp' && !brand) {
      const ftypBuf = await blob.slice(pos + headerSize, Math.min(pos + size, pos + headerSize + 16)).arrayBuffer();
      if (ftypBuf.byteLength >= 4) {
        brand = readFourCC(new DataView(ftypBuf), 0).trim();
      }
    } else if (type === 'moov') {
      const payloadSize = size - headerSize;
      if (payloadSize > 0 && payloadSize <= MAX_MOOV_BYTES) {
        moovRange = { start: pos + headerSize, end: pos + size };
      }
    }

    pos += size;
    if (brand && moovRange) break;
  }

  if (!moovRange) return null;
  const moovBuf = await blob.slice(moovRange.start, moovRange.end).arrayBuffer();
  const moovBytes = new Uint8Array(moovBuf);

  return parseMoovInternal(moovBytes, brand || 'mp42', async (offset, size) => {
    if (offset < 0 || size <= 0 || offset + size > blob.size) return null;
    const sampleBuf = await blob.slice(offset, offset + size).arrayBuffer();
    return new Uint8Array(sampleBuf);
  });
}
