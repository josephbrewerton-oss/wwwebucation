// src/utils/lessonStateCodec.ts
/**
 * Deterministic Lesson State Codec (v2) — Compact URL-Hash Serializer (#st=v2.<payload>)
 *
 * Encodes an exact simulation parameter set or board game position (Chess / Draughts)
 * into a ~40–140 byte URL-safe base64url payload with a CRC-16/CCITT integrity trailer.
 * Zero external dependencies; strictly lazy-loaded on Share State click or #st= restore.
 */

export interface CompactChessState {
  kind: 'chess';
  board: number[]; // length 64, values -6..6
  turn: 1 | -1;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  ep: number; // -1 or 0..63
  ai: number; // 0 = 2P, 1 = vs AI
  halfMove?: number;
  moveNum?: number;
}

export interface CompactDraughtsState {
  kind: 'draughts';
  board: number[]; // length 64, values -2..2 on dark squares
  turn: 1 | -1;
  ai: number; // 0 = 2P, 1 = vs AI
  chainSq: number; // -1 or 0..63
  moveNum?: number;
}

export interface CompactCircuitState {
  kind: 'circuit';
  projectIdx: number; // 0..63
  icId: string; // e.g. 'ne555', '74hc00', '74hc86', 'cd4017', 'lm741', 'lm386'
  viewId?: string; // e.g. 'full', 'rf', 'active', 'meter', 'ic', 'controls'
  wires: Array<[number, number]>; // spring pairs [a, b], each 1..63
}

export interface GenericScriptState {
  kind: 'json';
  data: Record<string, unknown>;
}

export type LessonScriptState =
  | CompactChessState
  | CompactDraughtsState
  | CompactCircuitState
  | GenericScriptState;

export interface LessonStateSnapshot {
  presetId: string;
  progress?: number;
  vars?: Record<string, number | string | boolean>;
  scriptState?: LessonScriptState | null;
}

export const LESSON_STATE_VERSION = 2;
export const MAX_SAFE_URL_CHARS = 1500;
export const MAX_QR_URL_BYTES = 271; // ISO/IEC 18004 QR v10-L Byte mode ceiling
export const MAX_TOKEN_CHARS = 768;

export class LessonStateCapacityError extends Error {
  readonly code: 'exceeds_token_cap' | 'exceeds_url_cap';
  readonly actualLength: number;
  readonly maxLength: number;

  constructor(code: 'exceeds_token_cap' | 'exceeds_url_cap', actualLength: number, maxLength: number, message: string) {
    super(message);
    this.name = 'LessonStateCapacityError';
    this.code = code;
    this.actualLength = actualLength;
    this.maxLength = maxLength;
  }
}

export interface EncodedLessonState {
  version: 2;
  presetId: string;
  token: string;
  hash: string;
  byteLength: number;
  mode: 'chess' | 'draughts' | 'circuit' | 'vars' | 'script';
  truncatedVars: number;
  omittedScriptState: boolean;
}

export interface DecodedLessonState {
  version: 2;
  presetId: string;
  progress?: number;
  vars: Record<string, number | string | boolean>;
  scriptState: LessonScriptState | null;
  byteLength: number;
}

export type LessonStateDecodeResult =
  | { ok: true; state: DecodedLessonState }
  | {
      ok: false;
      code: 'empty' | 'unsupported_version' | 'too_long' | 'corrupted_checksum' | 'malformed';
      message: string;
      foundVersion?: number;
    };

export interface BuiltShareableStateUrl {
  url: string;
  hash: string;
  token: string;
  byteLength: number;
  mode: EncodedLessonState['mode'];
  urlByteLength: number;
  qrCompatible: boolean;
  maxQrBytes: number;
  exceedsSafeUrlLimit: boolean;
  maxSafeUrlChars: number;
  truncatedVars: number;
  omittedScriptState: boolean;
  fallbackReason?: string;
}

const VERSION_BYTE = 0x02;
const FLAG_HAS_PROGRESS = 1 << 0;
const FLAG_HAS_VARS = 1 << 1;
const FLAG_HAS_JSON_SCRIPT = 1 << 2;
const FLAG_HAS_CHESS = 1 << 3;
const FLAG_HAS_DRAUGHTS = 1 << 4;
const FLAG_HAS_CIRCUIT = 1 << 5;

const CANONICAL_CIRCUIT_ICS = ['ne555', '74hc00', '74hc86', 'cd4017', 'lm741', 'lm386'] as const;
const CANONICAL_CIRCUIT_VIEWS = ['full', 'rf', 'active', 'meter', 'ic', 'controls'] as const;
const MAX_CIRCUIT_WIRES = 24;

const VAR_TYPE_INT16 = 0;
const VAR_TYPE_FLOAT32 = 1;
const VAR_TYPE_BOOL = 2;
const VAR_TYPE_STRING = 3;

const MAX_PRESET_ID_LEN = 48;
const MAX_VARS = 28;
const MAX_VAR_KEY_LEN = 32;
const MAX_VAR_STR_LEN = 48;
const MAX_JSON_SCRIPT_BYTES = 384;
const MAX_PAYLOAD_BYTES = Math.floor((MAX_TOKEN_CHARS - 3) * 3 / 4); // ~573 bytes max so `v2.<b64>` <= MAX_TOKEN_CHARS

const SAFE_PRESET_RE = /^[a-zA-Z0-9_-]{1,48}$/;
const SAFE_VAR_KEY_RE = /^[a-zA-Z0-9_]{1,32}$/;

// Board coordinate / visual telemetry vars that are derived from scriptState and never need URL bytes
const DERIVED_BOARD_VAR_RE = /^(?:p\d+_(?:x|y|type)|c\d+_(?:x|y|king)|sq\d+_.*|hl_.*|sel_.*|last_.*|check_.*|status_text|turn_text|cap_.*|promo_.*|move_text|history_.*)$/;
// Circuit lab computed/readout vars derived from topology & solver (user knobs like powerOn/acMode/tuningKhz ARE preserved)
const DERIVED_CIRCUIT_VAR_RE = /^cl[A-Z].*$/;

function crc16Ccitt(bytes: Uint8Array, length = bytes.length): number {
  let crc = 0xffff;
  for (let i = 0; i < length; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(bin)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  if (!input || input.length > MAX_TOKEN_CHARS) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  try {
    if (typeof atob === 'function') {
      const bin = atob(padded);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(padded, 'base64'));
  } catch {
    return null;
  }
}

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function encodeChessNibble(piece: number): number {
  const clamped = Math.max(-6, Math.min(6, Math.trunc(piece) || 0));
  if (clamped === 0) return 0;
  return clamped > 0 ? clamped : (8 + (-clamped));
}

function decodeChessNibble(nib: number): number | null {
  if (nib === 0) return 0;
  if (nib >= 1 && nib <= 6) return nib;
  if (nib >= 9 && nib <= 14) return -(nib - 8);
  return null;
}

function encodeDraughtsNibble(piece: number): number {
  const clamped = Math.max(-2, Math.min(2, Math.trunc(piece) || 0));
  if (clamped === 0) return 0;
  return clamped > 0 ? clamped : (8 + (-clamped));
}

function decodeDraughtsNibble(nib: number): number | null {
  if (nib === 0) return 0;
  if (nib === 1 || nib === 2) return nib;
  if (nib === 9 || nib === 10) return -(nib - 8);
  return null;
}

function isDarkSquare(sq: number): boolean {
  const r = (sq / 8) | 0;
  const c = sq & 7;
  return ((r + c) & 1) === 1;
}

export function extractStateTokenFromHash(hash: string): string | null {
  if (!hash || typeof hash !== 'string') return null;
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!clean) return null;
  const parts = clean.split('&');
  for (const part of parts) {
    if (part.startsWith('st=')) {
      const val = part.slice(3).trim();
      return val || null;
    }
  }
  return null;
}

export function encodeLessonState(snapshot: LessonStateSnapshot): EncodedLessonState {
  const presetId = String(snapshot.presetId || '').trim().slice(0, MAX_PRESET_ID_LEN);
  if (!SAFE_PRESET_RE.test(presetId)) {
    throw new Error(`Invalid presetId for lesson state encoding: "${presetId}"`);
  }

  const presetBytes = encodeUtf8(presetId);

  let baseFlags = 0;
  const hasProgress =
    typeof snapshot.progress === 'number' &&
    Number.isFinite(snapshot.progress) &&
    snapshot.progress > 0;
  if (hasProgress) baseFlags |= FLAG_HAS_PROGRESS;

  const ss = snapshot.scriptState || null;
  let mode: EncodedLessonState['mode'] = 'vars';
  let omittedScriptState = false;
  let jsonScriptBytes: Uint8Array | null = null;

  if (ss && ss.kind === 'chess' && Array.isArray(ss.board) && ss.board.length === 64) {
    baseFlags |= FLAG_HAS_CHESS;
    mode = 'chess';
  } else if (ss && ss.kind === 'draughts' && Array.isArray(ss.board) && ss.board.length === 64) {
    baseFlags |= FLAG_HAS_DRAUGHTS;
    mode = 'draughts';
  } else if (ss && ss.kind === 'circuit' && Array.isArray(ss.wires)) {
    baseFlags |= FLAG_HAS_CIRCUIT;
    mode = 'circuit';
  } else if (ss && ss.kind === 'json' && ss.data && typeof ss.data === 'object') {
    const rawJson = encodeUtf8(JSON.stringify(ss.data));
    if (rawJson.length > 0 && rawJson.length <= MAX_JSON_SCRIPT_BYTES) {
      baseFlags |= FLAG_HAS_JSON_SCRIPT;
      jsonScriptBytes = rawJson;
      mode = 'script';
    } else if (rawJson.length > MAX_JSON_SCRIPT_BYTES) {
      omittedScriptState = true;
    }
  }

  // Filter reactive vars (omit derived board-slot or circuit-readout vars when compact state is present)
  const allValidVars: Array<[string, number | string | boolean]> = [];
  if (snapshot.vars && typeof snapshot.vars === 'object') {
    const hasCompactBoard = (baseFlags & (FLAG_HAS_CHESS | FLAG_HAS_DRAUGHTS)) !== 0;
    const hasCompactCircuit = (baseFlags & FLAG_HAS_CIRCUIT) !== 0;
    const keys = Object.keys(snapshot.vars).sort();
    for (const key of keys) {
      if (!SAFE_VAR_KEY_RE.test(key) || key.startsWith('_')) continue;
      if (hasCompactBoard && DERIVED_BOARD_VAR_RE.test(key)) continue;
      if (hasCompactCircuit && DERIVED_CIRCUIT_VAR_RE.test(key)) continue;
      const val = snapshot.vars[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        allValidVars.push([key, val]);
      } else if (typeof val === 'boolean') {
        allValidVars.push([key, val]);
      } else if (typeof val === 'string' && val.length <= MAX_VAR_STR_LEN) {
        if (hasCompactBoard || hasCompactCircuit) continue;
        allValidVars.push([key, val]);
      }
    }
  }

  let truncatedVars = Math.max(0, allValidVars.length - MAX_VARS);
  const selectedVars = allValidVars.slice(0, MAX_VARS);

  // Build fixed header + progress + scriptState section
  const coreChunks: number[] = [];
  if (hasProgress) {
    const p = Math.max(0, Math.min(1, Number(snapshot.progress) || 0));
    const scaled = Math.round(p * 10000);
    coreChunks.push((scaled >> 8) & 0xff, scaled & 0xff);
  }

  // Compact Chess board (38 bytes)
  if ((baseFlags & FLAG_HAS_CHESS) !== 0 && ss && ss.kind === 'chess') {
    for (let i = 0; i < 64; i += 2) {
      const hi = encodeChessNibble(ss.board[i] || 0);
      const lo = encodeChessNibble(ss.board[i + 1] || 0);
      coreChunks.push(((hi & 0x0f) << 4) | (lo & 0x0f));
    }
    const turnByte = ss.turn === -1 ? 1 : 0;
    const castlingMask =
      (ss.castling?.wK ? 1 : 0) |
      (ss.castling?.wQ ? 2 : 0) |
      (ss.castling?.bK ? 4 : 0) |
      (ss.castling?.bQ ? 8 : 0);
    const epByte = ss.ep >= 0 && ss.ep < 64 ? ss.ep + 1 : 0;
    const aiByte = Math.max(0, Math.min(3, Math.trunc(ss.ai) || 0));
    const halfMove = Math.max(0, Math.min(255, Math.trunc(ss.halfMove || 0)));
    const moveNum = Math.max(1, Math.min(255, Math.trunc(ss.moveNum || 1)));
    coreChunks.push(turnByte, castlingMask, epByte, aiByte, halfMove, moveNum);
  }

  // Compact Draughts board (20 bytes)
  if ((baseFlags & FLAG_HAS_DRAUGHTS) !== 0 && ss && ss.kind === 'draughts') {
    const darkVals: number[] = [];
    for (let sq = 0; sq < 64; sq++) {
      if (isDarkSquare(sq)) {
        darkVals.push(encodeDraughtsNibble(ss.board[sq] || 0));
      }
    }
    for (let i = 0; i < 32; i += 2) {
      coreChunks.push(((darkVals[i] & 0x0f) << 4) | (darkVals[i + 1] & 0x0f));
    }
    const turnByte = ss.turn === -1 ? 1 : 0;
    const aiByte = Math.max(0, Math.min(3, Math.trunc(ss.ai) || 0));
    const chainByte = ss.chainSq >= 0 && ss.chainSq < 64 ? ss.chainSq + 1 : 0;
    const moveNum = Math.max(1, Math.min(255, Math.trunc(ss.moveNum || 1)));
    coreChunks.push(turnByte, aiByte, chainByte, moveNum);
  }

  // Compact Circuit Lab state (4 bytes header + 2 bytes per wire pair)
  if ((baseFlags & FLAG_HAS_CIRCUIT) !== 0 && ss && ss.kind === 'circuit') {
    const projIdx = Math.max(0, Math.min(63, Math.trunc(ss.projectIdx) || 0));
    coreChunks.push(projIdx);

    const cleanIc = String(ss.icId || 'ne555').trim().toLowerCase().slice(0, 24);
    const icLookup = CANONICAL_CIRCUIT_ICS.indexOf(cleanIc as (typeof CANONICAL_CIRCUIT_ICS)[number]);
    if (icLookup >= 0) {
      coreChunks.push(icLookup);
    } else {
      const icBytes = encodeUtf8(cleanIc || 'ne555');
      coreChunks.push(0xff, icBytes.length);
      for (let i = 0; i < icBytes.length; i++) coreChunks.push(icBytes[i]);
    }

    const cleanView = String(ss.viewId || 'full').trim().toLowerCase().slice(0, 24);
    const viewLookup = CANONICAL_CIRCUIT_VIEWS.indexOf(cleanView as (typeof CANONICAL_CIRCUIT_VIEWS)[number]);
    if (viewLookup >= 0) {
      coreChunks.push(viewLookup);
    } else {
      const viewBytes = encodeUtf8(cleanView || 'full');
      coreChunks.push(0xff, viewBytes.length);
      for (let i = 0; i < viewBytes.length; i++) coreChunks.push(viewBytes[i]);
    }

    const validWires: Array<[number, number]> = [];
    for (let i = 0; i < ss.wires.length && validWires.length < MAX_CIRCUIT_WIRES; i++) {
      const pair = ss.wires[i];
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const a = Math.trunc(Number(pair[0]) || 0);
      const b = Math.trunc(Number(pair[1]) || 0);
      if (a >= 1 && a <= 63 && b >= 1 && b <= 63 && a !== b) {
        validWires.push([a, b]);
      }
    }
    coreChunks.push(validWires.length);
    for (const [a, b] of validWires) {
      coreChunks.push(a, b);
    }
  }

  // Generic JSON scriptState
  if ((baseFlags & FLAG_HAS_JSON_SCRIPT) !== 0 && jsonScriptBytes) {
    coreChunks.push((jsonScriptBytes.length >> 8) & 0xff, jsonScriptBytes.length & 0xff);
    for (let i = 0; i < jsonScriptBytes.length; i++) coreChunks.push(jsonScriptBytes[i]);
  }

  // Pack reactive vars while enforcing MAX_PAYLOAD_BYTES (including 3-byte header + presetBytes + 2-byte CRC)
  const fixedOverhead = 3 + presetBytes.length + coreChunks.length + 2;
  if (fixedOverhead > MAX_PAYLOAD_BYTES) {
    throw new LessonStateCapacityError(
      'exceeds_token_cap',
      fixedOverhead,
      MAX_PAYLOAD_BYTES,
      `Lesson state (${fixedOverhead} B) exceeds maximum shareable link budget (${MAX_PAYLOAD_BYTES} B).`
    );
  }

  const varByteBlocks: number[][] = [];
  const f32Buf = new ArrayBuffer(4);
  const f32View = new DataView(f32Buf);
  let varBytesUsed = 1; // 1 byte for varCount

  for (const [key, val] of selectedVars) {
    const entryBytes: number[] = [];
    const keyBytes = encodeUtf8(key);
    entryBytes.push(keyBytes.length);
    for (let i = 0; i < keyBytes.length; i++) entryBytes.push(keyBytes[i]);

    if (typeof val === 'boolean') {
      entryBytes.push(VAR_TYPE_BOOL, val ? 1 : 0);
    } else if (typeof val === 'number') {
      if (Number.isInteger(val) && val >= -32768 && val <= 32767) {
        entryBytes.push(VAR_TYPE_INT16, (val >> 8) & 0xff, val & 0xff);
      } else {
        f32View.setFloat32(0, val, false);
        entryBytes.push(
          VAR_TYPE_FLOAT32,
          f32View.getUint8(0),
          f32View.getUint8(1),
          f32View.getUint8(2),
          f32View.getUint8(3)
        );
      }
    } else {
      const strBytes = encodeUtf8(val);
      const clipped = strBytes.length > MAX_VAR_STR_LEN ? strBytes.slice(0, MAX_VAR_STR_LEN) : strBytes;
      entryBytes.push(VAR_TYPE_STRING, clipped.length);
      for (let i = 0; i < clipped.length; i++) entryBytes.push(clipped[i]);
    }

    if (fixedOverhead + varBytesUsed + entryBytes.length <= MAX_PAYLOAD_BYTES) {
      varByteBlocks.push(entryBytes);
      varBytesUsed += entryBytes.length;
    } else {
      truncatedVars++;
    }
  }

  let flags = baseFlags;
  if (varByteBlocks.length > 0) flags |= FLAG_HAS_VARS;

  const chunks: number[] = [VERSION_BYTE, flags, presetBytes.length];
  for (let i = 0; i < presetBytes.length; i++) chunks.push(presetBytes[i]);
  for (let i = 0; i < coreChunks.length; i++) chunks.push(coreChunks[i]);
  if (varByteBlocks.length > 0) {
    chunks.push(varByteBlocks.length);
    for (const blk of varByteBlocks) {
      for (let i = 0; i < blk.length; i++) chunks.push(blk[i]);
    }
  }

  // Append 2-byte CRC-16/CCITT checksum
  const payloadWithoutCrc = new Uint8Array(chunks);
  const crc = crc16Ccitt(payloadWithoutCrc);
  const full = new Uint8Array(payloadWithoutCrc.length + 2);
  full.set(payloadWithoutCrc, 0);
  full[payloadWithoutCrc.length] = (crc >> 8) & 0xff;
  full[payloadWithoutCrc.length + 1] = crc & 0xff;

  const token = `v2.${toBase64Url(full)}`;
  if (token.length > MAX_TOKEN_CHARS) {
    throw new LessonStateCapacityError(
      'exceeds_token_cap',
      token.length,
      MAX_TOKEN_CHARS,
      `Encoded state token (${token.length} chars) exceeds safe URL hash budget (${MAX_TOKEN_CHARS} chars).`
    );
  }

  return {
    version: 2,
    presetId,
    token,
    hash: `#st=${token}`,
    byteLength: full.length,
    mode,
    truncatedVars,
    omittedScriptState,
  };
}

export function decodeLessonStateWithReason(hashOrToken: string): LessonStateDecodeResult {
  if (!hashOrToken || typeof hashOrToken !== 'string') {
    return { ok: false, code: 'empty', message: 'No lesson state token found.' };
  }
  let token = hashOrToken.trim();
  if (token.startsWith('#') || token.includes('st=')) {
    const extracted = extractStateTokenFromHash(token);
    if (!extracted) {
      return { ok: false, code: 'empty', message: 'No #st= lesson state hash found.' };
    }
    token = extracted;
  }

  const versionMatch = /^v(\d+)\.(.*)$/.exec(token);
  if (!versionMatch) {
    return { ok: false, code: 'malformed', message: 'Malformed lesson state link.' };
  }
  const foundVersion = Number.parseInt(versionMatch[1], 10);
  if (foundVersion !== LESSON_STATE_VERSION) {
    return {
      ok: false,
      code: 'unsupported_version',
      foundVersion,
      message:
        foundVersion > LESSON_STATE_VERSION
          ? `This lesson state link uses newer format v${foundVersion} (this player supports v${LESSON_STATE_VERSION}). Update Lumina Player to restore it.`
          : `Unsupported legacy lesson state format v${foundVersion}.`,
    };
  }

  const b64Part = versionMatch[2];
  if (token.length > MAX_TOKEN_CHARS || b64Part.length > MAX_TOKEN_CHARS) {
    return {
      ok: false,
      code: 'too_long',
      message: `Lesson state token exceeds maximum safe length (${MAX_TOKEN_CHARS} characters).`,
    };
  }

  const bytes = fromBase64Url(b64Part);
  if (!bytes || bytes.length < 6) {
    return { ok: false, code: 'malformed', message: 'Lesson state token could not be decoded.' };
  }

  // Verify CRC-16/CCITT
  const bodyLen = bytes.length - 2;
  const expectedCrc = (bytes[bodyLen] << 8) | bytes[bodyLen + 1];
  const actualCrc = crc16Ccitt(bytes, bodyLen);
  if (expectedCrc !== actualCrc) {
    return {
      ok: false,
      code: 'corrupted_checksum',
      message: 'Lesson state link failed CRC-16 integrity check (link may be truncated or altered).',
    };
  }

  let pos = 0;
  const version = bytes[pos++];
  if (version !== VERSION_BYTE) {
    return {
      ok: false,
      code: 'unsupported_version',
      foundVersion: version,
      message: `Unsupported binary state payload version ${version}.`,
    };
  }

  const flags = bytes[pos++];
  const presetLen = bytes[pos++];
  if (presetLen === 0 || presetLen > MAX_PRESET_ID_LEN || pos + presetLen > bodyLen) {
    return { ok: false, code: 'malformed', message: 'Invalid preset identifier length in lesson state.' };
  }

  const presetId = decodeUtf8(bytes.subarray(pos, pos + presetLen));
  pos += presetLen;
  if (!presetId || !SAFE_PRESET_RE.test(presetId)) {
    return { ok: false, code: 'malformed', message: 'Invalid preset identifier in lesson state.' };
  }

  let progress: number | undefined;
  if ((flags & FLAG_HAS_PROGRESS) !== 0) {
    if (pos + 2 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated progress field.' };
    const scaled = (bytes[pos] << 8) | bytes[pos + 1];
    pos += 2;
    if (scaled > 10000) return { ok: false, code: 'malformed', message: 'Out-of-range progress value.' };
    progress = scaled / 10000;
  }

  let scriptState: LessonScriptState | null = null;

  if ((flags & FLAG_HAS_CHESS) !== 0) {
    if (pos + 38 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated Chess state payload.' };
    const board = new Array<number>(64).fill(0);
    for (let i = 0; i < 32; i++) {
      const b = bytes[pos++];
      const hi = decodeChessNibble((b >> 4) & 0x0f);
      const lo = decodeChessNibble(b & 0x0f);
      if (hi === null || lo === null) return { ok: false, code: 'malformed', message: 'Invalid Chess piece code.' };
      board[i * 2] = hi;
      board[i * 2 + 1] = lo;
    }
    const turnByte = bytes[pos++];
    const castlingMask = bytes[pos++];
    const epByte = bytes[pos++];
    const aiByte = bytes[pos++];
    const halfMove = bytes[pos++];
    const moveNum = bytes[pos++];
    if (turnByte > 1 || epByte > 64 || aiByte > 3) {
      return { ok: false, code: 'malformed', message: 'Invalid Chess metadata in lesson state.' };
    }
    scriptState = {
      kind: 'chess',
      board,
      turn: turnByte === 1 ? -1 : 1,
      castling: {
        wK: (castlingMask & 1) !== 0,
        wQ: (castlingMask & 2) !== 0,
        bK: (castlingMask & 4) !== 0,
        bQ: (castlingMask & 8) !== 0,
      },
      ep: epByte === 0 ? -1 : epByte - 1,
      ai: aiByte,
      halfMove,
      moveNum: Math.max(1, moveNum),
    };
  } else if ((flags & FLAG_HAS_DRAUGHTS) !== 0) {
    if (pos + 20 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated Draughts state payload.' };
    const board = new Array<number>(64).fill(0);
    const darkVals: number[] = [];
    for (let i = 0; i < 16; i++) {
      const b = bytes[pos++];
      const hi = decodeDraughtsNibble((b >> 4) & 0x0f);
      const lo = decodeDraughtsNibble(b & 0x0f);
      if (hi === null || lo === null) return { ok: false, code: 'malformed', message: 'Invalid Draughts piece code.' };
      darkVals.push(hi, lo);
    }
    let idx = 0;
    for (let sq = 0; sq < 64; sq++) {
      if (isDarkSquare(sq)) {
        board[sq] = darkVals[idx++];
      }
    }
    const turnByte = bytes[pos++];
    const aiByte = bytes[pos++];
    const chainByte = bytes[pos++];
    const moveNum = bytes[pos++];
    if (turnByte > 1 || aiByte > 3 || chainByte > 64) {
      return { ok: false, code: 'malformed', message: 'Invalid Draughts metadata in lesson state.' };
    }
    scriptState = {
      kind: 'draughts',
      board,
      turn: turnByte === 1 ? -1 : 1,
      ai: aiByte,
      chainSq: chainByte === 0 ? -1 : chainByte - 1,
      moveNum: Math.max(1, moveNum),
    };
  } else if ((flags & FLAG_HAS_CIRCUIT) !== 0) {
    if (pos + 4 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated circuit lab state payload.' };
    const projectIdx = bytes[pos++];
    if (projectIdx > 63) return { ok: false, code: 'malformed', message: 'Out-of-range circuit project index.' };

    const icByte = bytes[pos++];
    let icId = 'ne555';
    if (icByte === 0xff) {
      if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated custom IC identifier.' };
      const icLen = bytes[pos++];
      if (icLen === 0 || icLen > 24 || pos + icLen > bodyLen) {
        return { ok: false, code: 'malformed', message: 'Invalid custom IC identifier length.' };
      }
      const decodedIc = decodeUtf8(bytes.subarray(pos, pos + icLen));
      pos += icLen;
      if (!decodedIc || !SAFE_PRESET_RE.test(decodedIc)) {
        return { ok: false, code: 'malformed', message: 'Invalid custom IC identifier.' };
      }
      icId = decodedIc;
    } else if (icByte < CANONICAL_CIRCUIT_ICS.length) {
      icId = CANONICAL_CIRCUIT_ICS[icByte];
    } else {
      return { ok: false, code: 'malformed', message: 'Unknown canonical IC code in circuit state.' };
    }

    if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated circuit view field.' };
    const viewByte = bytes[pos++];
    let viewId = 'full';
    if (viewByte === 0xff) {
      if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated custom view identifier.' };
      const viewLen = bytes[pos++];
      if (viewLen === 0 || viewLen > 24 || pos + viewLen > bodyLen) {
        return { ok: false, code: 'malformed', message: 'Invalid custom view identifier length.' };
      }
      const decodedView = decodeUtf8(bytes.subarray(pos, pos + viewLen));
      pos += viewLen;
      if (!decodedView || !SAFE_PRESET_RE.test(decodedView)) {
        return { ok: false, code: 'malformed', message: 'Invalid custom view identifier.' };
      }
      viewId = decodedView;
    } else if (viewByte < CANONICAL_CIRCUIT_VIEWS.length) {
      viewId = CANONICAL_CIRCUIT_VIEWS[viewByte];
    } else {
      return { ok: false, code: 'malformed', message: 'Unknown canonical view code in circuit state.' };
    }

    if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated circuit wire count.' };
    const wireCount = bytes[pos++];
    if (wireCount > MAX_CIRCUIT_WIRES || pos + wireCount * 2 > bodyLen) {
      return { ok: false, code: 'malformed', message: 'Invalid circuit wire count bounds.' };
    }
    const wires: Array<[number, number]> = [];
    for (let i = 0; i < wireCount; i++) {
      const a = bytes[pos++];
      const b = bytes[pos++];
      if (a < 1 || a > 63 || b < 1 || b > 63 || a === b) {
        return { ok: false, code: 'malformed', message: 'Invalid terminal pair in circuit state.' };
      }
      wires.push([a, b]);
    }
    scriptState = {
      kind: 'circuit',
      projectIdx,
      icId,
      viewId,
      wires,
    };
  } else if ((flags & FLAG_HAS_JSON_SCRIPT) !== 0) {
    if (pos + 2 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated script state length.' };
    const jsonLen = (bytes[pos] << 8) | bytes[pos + 1];
    pos += 2;
    if (jsonLen === 0 || jsonLen > MAX_JSON_SCRIPT_BYTES || pos + jsonLen > bodyLen) {
      return { ok: false, code: 'malformed', message: 'Invalid script state payload bounds.' };
    }
    const raw = decodeUtf8(bytes.subarray(pos, pos + jsonLen));
    pos += jsonLen;
    if (!raw) return { ok: false, code: 'malformed', message: 'Invalid UTF-8 in script state.' };
    try {
      const parsed = JSON.parse(raw, (k, v) =>
        k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v
      );
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, code: 'malformed', message: 'Script state must be a JSON object.' };
      }
      scriptState = { kind: 'json', data: parsed as Record<string, unknown> };
    } catch {
      return { ok: false, code: 'malformed', message: 'Corrupted JSON in script state.' };
    }
  }

  const vars: Record<string, number | string | boolean> = {};
  if ((flags & FLAG_HAS_VARS) !== 0) {
    if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated variable count.' };
    const varCount = bytes[pos++];
    if (varCount > MAX_VARS) return { ok: false, code: 'malformed', message: 'Variable count exceeds safe limit.' };
    const f32View = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    for (let i = 0; i < varCount; i++) {
      if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated variable key.' };
      const keyLen = bytes[pos++];
      if (keyLen === 0 || keyLen > MAX_VAR_KEY_LEN || pos + keyLen + 1 > bodyLen) {
        return { ok: false, code: 'malformed', message: 'Invalid variable key bounds.' };
      }
      const key = decodeUtf8(bytes.subarray(pos, pos + keyLen));
      pos += keyLen;
      if (!key || !SAFE_VAR_KEY_RE.test(key) || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return { ok: false, code: 'malformed', message: 'Unsafe variable name in lesson state.' };
      }

      const vType = bytes[pos++];
      if (vType === VAR_TYPE_BOOL) {
        if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated boolean variable.' };
        vars[key] = bytes[pos++] !== 0;
      } else if (vType === VAR_TYPE_INT16) {
        if (pos + 2 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated int16 variable.' };
        let val = (bytes[pos] << 8) | bytes[pos + 1];
        pos += 2;
        if (val >= 0x8000) val -= 0x10000;
        vars[key] = val;
      } else if (vType === VAR_TYPE_FLOAT32) {
        if (pos + 4 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated float32 variable.' };
        const val = f32View.getFloat32(pos, false);
        pos += 4;
        if (!Number.isFinite(val)) return { ok: false, code: 'malformed', message: 'Non-finite float32 variable.' };
        vars[key] = Number(val.toPrecision(6));
      } else if (vType === VAR_TYPE_STRING) {
        if (pos + 1 > bodyLen) return { ok: false, code: 'malformed', message: 'Truncated string variable length.' };
        const strLen = bytes[pos++];
        if (strLen > MAX_VAR_STR_LEN || pos + strLen > bodyLen) {
          return { ok: false, code: 'malformed', message: 'Invalid string variable bounds.' };
        }
        const str = decodeUtf8(bytes.subarray(pos, pos + strLen));
        pos += strLen;
        if (str === null) return { ok: false, code: 'malformed', message: 'Invalid UTF-8 string variable.' };
        vars[key] = str;
      } else {
        return { ok: false, code: 'malformed', message: `Unknown variable type tag ${vType}.` };
      }
    }
  }

  if (pos !== bodyLen) {
    return { ok: false, code: 'malformed', message: 'Unexpected trailing bytes in lesson state payload.' };
  }

  return {
    ok: true,
    state: {
      version: 2,
      presetId,
      ...(progress !== undefined ? { progress } : {}),
      vars,
      scriptState,
      byteLength: bytes.length,
    },
  };
}

export function decodeLessonState(hashOrToken: string): DecodedLessonState | null {
  const res = decodeLessonStateWithReason(hashOrToken);
  return res.ok ? res.state : null;
}

export function buildShareableStateUrl(
  snapshot: LessonStateSnapshot,
  baseHref?: string
): BuiltShareableStateUrl {
  const encoded = encodeLessonState(snapshot);
  const originHref =
    baseHref ||
    (typeof window !== 'undefined' && window.location ? window.location.href : 'https://lumina.local/player');
  const url = new URL(originHref);
  url.searchParams.set('preset', encoded.presetId);
  url.hash = encoded.hash;
  const fullUrl = url.toString();
  const urlByteLength = encodeUtf8(fullUrl).byteLength;
  const qrCompatible = urlByteLength <= MAX_QR_URL_BYTES;
  const exceedsSafeUrlLimit = fullUrl.length > MAX_SAFE_URL_CHARS;

  let fallbackReason: string | undefined;
  if (exceedsSafeUrlLimit) {
    fallbackReason = `Full URL (${fullUrl.length} chars) exceeds safe cross-browser link length (${MAX_SAFE_URL_CHARS} chars).`;
  } else if (!qrCompatible) {
    fallbackReason = `Full link is ${urlByteLength} bytes (offline QR ceiling is ${MAX_QR_URL_BYTES} bytes). Share using Copy Lesson Link instead.`;
  } else if (encoded.omittedScriptState) {
    fallbackReason = 'Extended script state exceeded compact URL budget; shared core lab parameters instead.';
  } else if (encoded.truncatedVars > 0) {
    fallbackReason = `Trimmed ${encoded.truncatedVars} extra variable(s) to stay inside the compact URL hash budget.`;
  }

  return {
    url: fullUrl,
    hash: encoded.hash,
    token: encoded.token,
    byteLength: encoded.byteLength,
    mode: encoded.mode,
    urlByteLength,
    qrCompatible,
    maxQrBytes: MAX_QR_URL_BYTES,
    exceedsSafeUrlLimit,
    maxSafeUrlChars: MAX_SAFE_URL_CHARS,
    truncatedVars: encoded.truncatedVars,
    omittedScriptState: encoded.omittedScriptState,
    ...(fallbackReason ? { fallbackReason } : {}),
  };
}
