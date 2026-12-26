// src/utils/astbsPackCodec.ts
/**
 * Lumina Self-Verifying Offline Subject Pack Codec (.astbs)
 *
 * Strictly lazy-loaded on demand (0 bytes added to initial SPA boot shell).
 * Zero third-party dependencies: uses native Web Crypto SHA-256 and native
 * CompressionStream('gzip') / DecompressionStream('gzip') with raw fallback.
 *
 * Binary Format ("ASTP" v1):
 *   [0..3]   Magic: 0x41 0x53 0x54 0x50 ('ASTP')
 *   [4..5]   Version: uint16 BE (1)
 *   [6..7]   Flags: uint16 BE (bit 0 = gzipped body)
 *   [8..11]  Uncompressed body byte length: uint32 BE
 *   [12..]   Body (raw or gzip):
 *              [0..3]               Manifest UTF-8 byte length (uint32 BE)
 *              [4..4+manifestLen)   Manifest JSON (metadata + entry offsets + SHA-256 table)
 *              [4+manifestLen..]    Concatenated cartridge .astb + .svg + optional .ast blobs
 */

import {
  CURRICULUM_AUTHORITY_NAME,
  computeSha256,
  getRegisteredRecord,
} from './cartridgeIntegrity';

export const ASTBS_PACK_MAGIC = [0x41, 0x53, 0x54, 0x50] as const; // 'A','S','T','P'
export const ASTBS_PACK_VERSION = 1;
export const ASTBS_FLAG_GZIP = 0x0001;
export const MAX_ASTBS_UNCOMPRESSED_BYTES = 32 * 1024 * 1024; // 32 MiB classroom safety cap

export interface AstbsPackInputEntry {
  id: string;
  title: string;
  stage?: string;
  category?: string;
  type?: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data';
  desc?: string;
  icon?: string;
  svgMarkup: string;
  astbBytes?: Uint8Array;
  astSource?: string;
}

export interface AstbsPackEntryMeta {
  id: string;
  title: string;
  stage: string;
  category: string;
  type: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data';
  desc?: string;
  icon?: string;
  astbOffset: number;
  astbLength: number;
  svgOffset: number;
  svgLength: number;
  astOffset: number;
  astLength: number;
  astbSha256?: string;
  svgSha256: string;
  astSha256?: string;
  officialRegistryMatch: boolean;
}

export interface AstbsPackManifest {
  format: 'lumina-astbs-pack';
  version: 1;
  packId: string;
  title: string;
  description: string;
  keyStage?: string;
  subject?: string;
  createdAt: string;
  authority: string;
  packSha256: string;
  entries: AstbsPackEntryMeta[];
}

export interface AstbsDecodedEntry {
  meta: AstbsPackEntryMeta;
  svgMarkup: string;
  astbBytes?: Uint8Array;
  astSource?: string;
  officialVerified: boolean;
}

export interface AstbsDecodedPack {
  manifest: AstbsPackManifest;
  entries: AstbsDecodedEntry[];
  verifiedCount: number;
  allOfficialSigned: boolean;
  byteLength: number;
  uncompressedLength: number;
  compressed: boolean;
}

export interface CuratedSubjectPackSpec {
  id: string;
  title: string;
  keyStage: string;
  subject: string;
  description: string;
  cartridgeIds: string[];
}

export const CURATED_SUBJECT_PACKS: CuratedSubjectPackSpec[] = [
  {
    id: 'eyfs-ks1-phonics-readers',
    title: 'EYFS/KS1 Decodable Phonics Readers (7-in-1)',
    keyStage: 'EYFS / KS1',
    subject: 'English & Phonics',
    description: 'All 7 illustrated decodable storybooks (Levels 1–7) in one verified offline capsule.',
    cartridgeIds: [
      'reader-pat-sat',
      'reader-red-dog',
      'reader-ship-rain',
      'reader-frog-log',
      'reader-cake-lake',
      'reader-star-train',
      'reader-cloud-owl',
    ],
  },
  {
    id: 'ks3-ks4-science-labs',
    title: 'KS3/KS4 Science Laboratories (8-in-1)',
    keyStage: 'KS3 / KS4',
    subject: 'Science',
    description: "Ohm's Law, Faraday's Induction, Pendulum, Titration, Rates, Enzymes, Osmosis, and Kinetic Gas.",
    cartridgeIds: [
      'electric-circuits',
      'faraday-induction',
      'pendulum-lab',
      'acid-alkali-titration',
      'rates-of-reaction',
      'enzyme-denaturation',
      'osmosis-membrane',
      'kinetic-gas',
    ],
  },
  {
    id: 'maths-strategy-suite',
    title: 'Mathematics & Strategy Suite (6-in-1)',
    keyStage: 'KS2 / KS3 / KS4',
    subject: 'Mathematics',
    description: 'Algebra Balance, Fractions, Pythagoras, plus Pure-SVG Chess, Draughts, and Backgammon.',
    cartridgeIds: [
      'algebra-balance',
      'fractions',
      'pythagoras',
      'chess',
      'draughts',
      'backgammon',
    ],
  },
  {
    id: 'stem-starter-capsule',
    title: 'Complete STEM Classroom Starter (8-in-1)',
    keyStage: 'KS2 / KS3 / KS4',
    subject: 'STEM',
    description: 'Core maths, circuits, electronics, biology, and kinematics labs for offline classrooms.',
    cartridgeIds: [
      'algebra-balance',
      'electric-circuits',
      'bodmas',
      'times-tables',
      'photosynthesis',
      'velocity',
      'calculus-curves',
      'electronic-project-lab',
    ],
  },
];

export class AstbsIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AstbsIntegrityError';
  }
}

export function isAstbsPackMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    bytes[0] === ASTBS_PACK_MAGIC[0] &&
    bytes[1] === ASTBS_PACK_MAGIC[1] &&
    bytes[2] === ASTBS_PACK_MAGIC[2] &&
    bytes[3] === ASTBS_PACK_MAGIC[3]
  );
}

async function gzipCompress(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'function') {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      let writeErr: unknown = null;
      const writePromise = writer
        .write(data as unknown as BufferSource)
        .then(() => writer.close())
        .catch((err) => {
          writeErr = err;
        });
      const reader = cs.readable.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          total += value.byteLength;
        }
      }
      await writePromise;
      if (writeErr) throw writeErr;
      const out = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) {
        out.set(c, off);
        off += c.byteLength;
      }
      return out;
    } catch {
      // Fall through to Node zlib or uncompressed
    }
  }
  if (typeof globalThis !== 'undefined' && (globalThis as any).process?.versions?.node) {
    try {
      const modName = 'zlib';
      const zlib = await import(/* @vite-ignore */ modName);
      const buf = zlib.gzipSync(data);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch {}
  }
  return null;
}

async function gzipDecompress(data: Uint8Array, maxBytes: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'function') {
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    let writeErr: unknown = null;
    const writePromise = writer
      .write(data as unknown as BufferSource)
      .then(() => writer.close())
      .catch((err) => {
        writeErr = err;
      });
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel().catch(() => {});
            await writePromise;
            throw new AstbsIntegrityError('Pack exceeds safe decompressed size limit.');
          }
          chunks.push(value);
        }
      }
      await writePromise;
      if (writeErr) {
        throw new AstbsIntegrityError('Corrupted gzip stream in .astbs pack.');
      }
      const out = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) {
        out.set(c, off);
        off += c.byteLength;
      }
      return out;
    } catch (err) {
      await writePromise;
      if (err instanceof AstbsIntegrityError) throw err;
      throw new AstbsIntegrityError(
        `Corrupted gzip stream in .astbs pack: ${(err as Error)?.message || 'invalid deflate data'}`
      );
    }
  }
  if (typeof globalThis !== 'undefined' && (globalThis as any).process?.versions?.node) {
    try {
      const modName = 'zlib';
      const zlib = await import(/* @vite-ignore */ modName);
      const buf = zlib.gunzipSync(data);
      if (buf.byteLength > maxBytes) {
        throw new AstbsIntegrityError('Pack exceeds safe decompressed size limit.');
      }
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch (err) {
      if (err instanceof AstbsIntegrityError) throw err;
      throw new AstbsIntegrityError(
        `Corrupted gzip stream in .astbs pack: ${(err as Error)?.message || 'invalid deflate data'}`
      );
    }
  }
  throw new AstbsIntegrityError('Gzip decompression is unavailable in this runtime.');
}

async function computePackDigest(
  packId: string,
  title: string,
  entries: AstbsPackEntryMeta[]
): Promise<string> {
  const canonical = entries
    .map(
      (e) =>
        `${e.id}|${e.astbLength}:${e.astbSha256 || ''}|${e.svgLength}:${e.svgSha256}|${e.astLength}:${e.astSha256 || ''}`
    )
    .join('\n');
  return computeSha256(`ASTP:v1:${packId}:${title}\n${canonical}`);
}

export interface EncodeAstbsPackOptions {
  packId: string;
  title: string;
  description?: string;
  keyStage?: string;
  subject?: string;
  compress?: boolean;
}

export async function encodeAstbsSubjectPack(
  entries: AstbsPackInputEntry[],
  options: EncodeAstbsPackOptions
): Promise<{
  bytes: Uint8Array;
  manifest: AstbsPackManifest;
  compressed: boolean;
  uncompressedLength: number;
}> {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Cannot build an .astbs subject pack with zero cartridges.');
  }

  const encoder = new TextEncoder();
  const payloadChunks: Uint8Array[] = [];
  const metaEntries: AstbsPackEntryMeta[] = [];
  let cursor = 0;

  for (const item of entries) {
    const cleanId = String(item.id || '').trim().toLowerCase();
    if (!cleanId) throw new Error('Every cartridge in an .astbs pack must have an id.');

    const svgBytes = encoder.encode(item.svgMarkup || '');
    const astbBytes = item.astbBytes && item.astbBytes.byteLength > 0 ? item.astbBytes : new Uint8Array(0);
    const astBytes = item.astSource ? encoder.encode(item.astSource) : new Uint8Array(0);

    const svgSha256 = await computeSha256(svgBytes);
    const astbSha256 = astbBytes.byteLength > 0 ? await computeSha256(astbBytes) : undefined;
    const astSha256 = astBytes.byteLength > 0 ? await computeSha256(astBytes) : undefined;

    const officialRec = getRegisteredRecord(cleanId);
    let officialRegistryMatch = false;
    if (officialRec) {
      const svgOk = officialRec.svgSha256.toLowerCase() === svgSha256.toLowerCase();
      const astbOk = !astbSha256 || !officialRec.astbSha256 || officialRec.astbSha256.toLowerCase() === astbSha256.toLowerCase();
      const astOk = !astSha256 || officialRec.astSha256.toLowerCase() === astSha256.toLowerCase();
      officialRegistryMatch = svgOk && astbOk && astOk && Boolean(astbSha256 || astSha256);
    }

    const astbOffset = cursor;
    if (astbBytes.byteLength > 0) {
      payloadChunks.push(astbBytes);
      cursor += astbBytes.byteLength;
    }

    const svgOffset = cursor;
    if (svgBytes.byteLength > 0) {
      payloadChunks.push(svgBytes);
      cursor += svgBytes.byteLength;
    }

    const astOffset = cursor;
    if (astBytes.byteLength > 0) {
      payloadChunks.push(astBytes);
      cursor += astBytes.byteLength;
    }

    metaEntries.push({
      id: cleanId,
      title: item.title || cleanId,
      stage: item.stage || 'CURRICULUM',
      category: item.category || options.subject || 'Curriculum',
      type: item.type || 'Sim',
      ...(item.desc ? { desc: item.desc } : {}),
      ...(item.icon ? { icon: item.icon } : {}),
      astbOffset,
      astbLength: astbBytes.byteLength,
      svgOffset,
      svgLength: svgBytes.byteLength,
      astOffset,
      astLength: astBytes.byteLength,
      ...(astbSha256 ? { astbSha256 } : {}),
      svgSha256,
      ...(astSha256 ? { astSha256 } : {}),
      officialRegistryMatch,
    });
  }

  const packSha256 = await computePackDigest(options.packId, options.title, metaEntries);
  const manifest: AstbsPackManifest = {
    format: 'lumina-astbs-pack',
    version: 1,
    packId: options.packId,
    title: options.title,
    description: options.description || '',
    ...(options.keyStage ? { keyStage: options.keyStage } : {}),
    ...(options.subject ? { subject: options.subject } : {}),
    createdAt: new Date().toISOString(),
    authority: CURRICULUM_AUTHORITY_NAME,
    packSha256,
    entries: metaEntries,
  };

  const manifestBytes = encoder.encode(JSON.stringify(manifest));
  const uncompressedBody = new Uint8Array(4 + manifestBytes.byteLength + cursor);
  const bodyView = new DataView(uncompressedBody.buffer);
  bodyView.setUint32(0, manifestBytes.byteLength, false);
  uncompressedBody.set(manifestBytes, 4);

  let writePos = 4 + manifestBytes.byteLength;
  for (const chunk of payloadChunks) {
    uncompressedBody.set(chunk, writePos);
    writePos += chunk.byteLength;
  }

  let bodyToWrite: Uint8Array = uncompressedBody;
  let flags = 0;
  if (options.compress !== false) {
    const gz = await gzipCompress(uncompressedBody);
    if (gz && gz.byteLength < uncompressedBody.byteLength) {
      bodyToWrite = gz;
      flags |= ASTBS_FLAG_GZIP;
    }
  }

  const out = new Uint8Array(12 + bodyToWrite.byteLength);
  out[0] = ASTBS_PACK_MAGIC[0];
  out[1] = ASTBS_PACK_MAGIC[1];
  out[2] = ASTBS_PACK_MAGIC[2];
  out[3] = ASTBS_PACK_MAGIC[3];
  const hdrView = new DataView(out.buffer);
  hdrView.setUint16(4, ASTBS_PACK_VERSION, false);
  hdrView.setUint16(6, flags, false);
  hdrView.setUint32(8, uncompressedBody.byteLength, false);
  out.set(bodyToWrite, 12);

  return {
    bytes: out,
    manifest,
    compressed: (flags & ASTBS_FLAG_GZIP) !== 0,
    uncompressedLength: uncompressedBody.byteLength,
  };
}

export interface DecodeAstbsPackOptions {
  /** When true (Signed-Only Institutional Mode), every bundled cartridge must match the authoritative curriculum registry. */
  requireOfficialSigned?: boolean;
}

const ASTBS_KNOWN_FLAGS_MASK = ASTBS_FLAG_GZIP;

const ALLOWED_MANIFEST_KEYS = new Set([
  'format',
  'version',
  'packId',
  'title',
  'description',
  'keyStage',
  'subject',
  'authority',
  'createdAt',
  'packSha256',
  'entries',
]);

const ALLOWED_ENTRY_KEYS = new Set([
  'id',
  'title',
  'stage',
  'category',
  'type',
  'desc',
  'icon',
  'astbOffset',
  'astbLength',
  'svgOffset',
  'svgLength',
  'astOffset',
  'astLength',
  'astbSha256',
  'svgSha256',
  'astSha256',
  'officialRegistryMatch',
]);

export async function decodeAndVerifyAstbsSubjectPack(
  rawBytes: Uint8Array | ArrayBuffer,
  options: DecodeAstbsPackOptions = {}
): Promise<AstbsDecodedPack> {
  const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  if (!isAstbsPackMagic(bytes)) {
    throw new AstbsIntegrityError('Invalid .astbs subject pack header (missing ASTP magic bytes).');
  }

  const hdr = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = hdr.getUint16(4, false);
  if (version > ASTBS_PACK_VERSION) {
    throw new AstbsIntegrityError(
      `Unsupported newer .astbs pack container v${version} (this Lumina Player supports up to v${ASTBS_PACK_VERSION}). Please update Lumina Player before importing this pack.`
    );
  }
  if (version < 1 || version !== ASTBS_PACK_VERSION) {
    throw new AstbsIntegrityError(`Invalid .astbs pack version ${version}.`);
  }
  const flags = hdr.getUint16(6, false);
  const unknownFlags = flags & ~ASTBS_KNOWN_FLAGS_MASK;
  if (unknownFlags !== 0) {
    throw new AstbsIntegrityError(
      `Unsupported .astbs header feature flags (0x${unknownFlags.toString(16).padStart(4, '0')}) from a newer Lumina Player version. Please update Lumina Player to import this pack.`
    );
  }
  const expectedUncompressed = hdr.getUint32(8, false);
  if (expectedUncompressed < 8 || expectedUncompressed > MAX_ASTBS_UNCOMPRESSED_BYTES) {
    throw new AstbsIntegrityError('Invalid or unsafe uncompressed pack length.');
  }

  const rawBody = bytes.subarray(12);
  const compressed = (flags & ASTBS_FLAG_GZIP) !== 0;
  let body: Uint8Array;
  try {
    body = compressed ? await gzipDecompress(rawBody, MAX_ASTBS_UNCOMPRESSED_BYTES) : rawBody;
  } catch (err: any) {
    throw new AstbsIntegrityError(`Failed to decompress .astbs pack: ${err?.message || 'corrupted stream'}`);
  }

  if (body.byteLength !== expectedUncompressed) {
    throw new AstbsIntegrityError(
      `Pack length mismatch: expected ${expectedUncompressed} bytes, decoded ${body.byteLength} bytes.`
    );
  }

  const bodyView = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const manifestLen = bodyView.getUint32(0, false);
  if (manifestLen < 2 || 4 + manifestLen > body.byteLength) {
    throw new AstbsIntegrityError('Corrupted .astbs manifest bounds.');
  }

  const decoder = new TextDecoder();
  let rawManifest: Record<string, unknown>;
  try {
    const parsed = JSON.parse(decoder.decode(body.subarray(4, 4 + manifestLen)), (k, v) =>
      k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v
    );
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Manifest is not an object');
    }
    rawManifest = parsed as Record<string, unknown>;
  } catch {
    throw new AstbsIntegrityError('Corrupted .astbs manifest JSON.');
  }

  if (rawManifest.format !== 'lumina-astbs-pack') {
    throw new AstbsIntegrityError(
      `Unrecognized .astbs pack format "${String(rawManifest.format || '')}" (expected "lumina-astbs-pack").`
    );
  }

  const manifestVersion = Number(rawManifest.version);
  if (!Number.isInteger(manifestVersion) || manifestVersion < 1) {
    throw new AstbsIntegrityError('Invalid .astbs manifest schema version.');
  }
  if (manifestVersion > ASTBS_PACK_VERSION) {
    throw new AstbsIntegrityError(
      `Unsupported newer .astbs manifest schema v${manifestVersion} (this Lumina Player supports v${ASTBS_PACK_VERSION}). Update Lumina Player to import without losing fields.`
    );
  }

  // Strict unknown-field guard: fail loudly instead of silently dropping fields from a newer schema
  const unknownManifestKeys = Object.keys(rawManifest).filter((k) => !ALLOWED_MANIFEST_KEYS.has(k));
  if (unknownManifestKeys.length > 0) {
    throw new AstbsIntegrityError(
      `Incompatible .astbs manifest schema: unrecognized field(s) [${unknownManifestKeys.join(', ')}]. Update Lumina Player to import this pack safely.`
    );
  }

  const manifest = rawManifest as unknown as AstbsPackManifest;
  if (!Array.isArray(manifest.entries) || manifest.entries.length === 0) {
    throw new AstbsIntegrityError('Invalid .astbs pack manifest: missing cartridge entries.');
  }

  for (const rawEntry of manifest.entries as unknown as Array<Record<string, unknown>>) {
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
      throw new AstbsIntegrityError('Invalid .astbs manifest entry object.');
    }
    const unknownEntryKeys = Object.keys(rawEntry).filter((k) => !ALLOWED_ENTRY_KEYS.has(k));
    if (unknownEntryKeys.length > 0) {
      throw new AstbsIntegrityError(
        `Incompatible .astbs entry schema for "${String(rawEntry.id || 'unknown')}": unrecognized field(s) [${unknownEntryKeys.join(', ')}]. Update Lumina Player to import this pack safely.`
      );
    }
  }

  const expectedPackDigest = await computePackDigest(manifest.packId, manifest.title, manifest.entries);
  if (!manifest.packSha256 || manifest.packSha256.toLowerCase() !== expectedPackDigest.toLowerCase()) {
    throw new AstbsIntegrityError('Pack manifest SHA-256 checksum failed — this .astbs file may have been altered.');
  }

  const payloadBase = 4 + manifestLen;
  const payloadLen = body.byteLength - payloadBase;
  const decodedEntries: AstbsDecodedEntry[] = [];
  let allOfficialSigned = true;

  for (const meta of manifest.entries) {
    const checkSlice = (offset: number, length: number, label: string): Uint8Array => {
      if (offset < 0 || length < 0 || offset + length > payloadLen) {
        throw new AstbsIntegrityError(`Cartridge "${meta.id}" has out-of-bounds ${label} slice.`);
      }
      return body.subarray(payloadBase + offset, payloadBase + offset + length);
    };

    const astbSlice = meta.astbLength > 0 ? checkSlice(meta.astbOffset, meta.astbLength, 'astb') : undefined;
    const svgSlice = checkSlice(meta.svgOffset, meta.svgLength, 'svg');
    const astSlice = meta.astLength > 0 ? checkSlice(meta.astOffset, meta.astLength, 'ast') : undefined;

    const svgHash = await computeSha256(svgSlice);
    if (svgHash.toLowerCase() !== String(meta.svgSha256 || '').toLowerCase()) {
      throw new AstbsIntegrityError(
        `SHA-256 mismatch on SVG artwork for "${meta.id}" — pack rejected to protect classroom integrity.`
      );
    }

    let astbHash: string | undefined;
    if (astbSlice) {
      astbHash = await computeSha256(astbSlice);
      if (astbHash.toLowerCase() !== String(meta.astbSha256 || '').toLowerCase()) {
        throw new AstbsIntegrityError(
          `SHA-256 mismatch on compiled bytecode for "${meta.id}" — pack rejected.`
        );
      }
    }

    let astHash: string | undefined;
    if (astSlice) {
      astHash = await computeSha256(astSlice);
      if (astHash.toLowerCase() !== String(meta.astSha256 || '').toLowerCase()) {
        throw new AstbsIntegrityError(
          `SHA-256 mismatch on AST source for "${meta.id}" — pack rejected.`
        );
      }
    }

    const officialRec = getRegisteredRecord(meta.id);
    let officialVerified = false;
    if (officialRec) {
      const svgOk = officialRec.svgSha256.toLowerCase() === svgHash.toLowerCase();
      const astbOk = !astbHash || !officialRec.astbSha256 || officialRec.astbSha256.toLowerCase() === astbHash.toLowerCase();
      const astOk = !astHash || officialRec.astSha256.toLowerCase() === astHash.toLowerCase();
      officialVerified = svgOk && astbOk && astOk && Boolean(astbHash || astHash);
    }

    if (!officialVerified) {
      allOfficialSigned = false;
      if (options.requireOfficialSigned) {
        throw new AstbsIntegrityError(
          `Signed-Only Policy active: cartridge "${meta.id}" does not match the official signed curriculum registry.`
        );
      }
    }

    decodedEntries.push({
      meta,
      svgMarkup: decoder.decode(svgSlice),
      astbBytes: astbSlice ? new Uint8Array(astbSlice) : undefined,
      astSource: astSlice ? decoder.decode(astSlice) : undefined,
      officialVerified,
    });
  }

  return {
    manifest,
    entries: decodedEntries,
    verifiedCount: decodedEntries.length,
    allOfficialSigned,
    byteLength: bytes.byteLength,
    uncompressedLength: expectedUncompressed,
    compressed,
  };
}
