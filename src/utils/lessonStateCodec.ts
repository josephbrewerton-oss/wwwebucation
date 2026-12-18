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

export interface GenericScriptState {
  kind: 'json';
  data: Record<string, unknown>;
}

export type LessonScriptState = CompactChessState | CompactDraughtsState | GenericScriptState;

export interface LessonStateSnapshot {
  presetId: string;
  progress?: number;
  vars?: Record<string, number | string | boolean>;
  scriptState?: LessonScriptState | null;
}

export interface EncodedLessonState {
  version: 2;
  presetId: string;
  token: string;
  hash: string;
  byteLength: number;
  mode: 'chess' | 'draughts' | 'vars' | 'script';
}

export interface DecodedLessonState {
  version: 2;
  presetId: string;
  progress?: number;
  vars: Record<string, number | string | boolean>;
  scriptState: LessonScriptState | null;
  byteLength: number;
}

const VERSION_BYTE = 0x02;
const FLAG_HAS_PROGRESS = 1 << 0;
const FLAG_HAS_VARS = 1 << 1;
const FLAG_HAS_JSON_SCRIPT = 1 << 2;
const FLAG_HAS_CHESS = 1 << 3;
const FLAG_HAS_DRAUGHTS = 1 << 4;

const VAR_TYPE_INT16 = 0;
const VAR_TYPE_FLOAT32 = 1;
const VAR_TYPE_BOOL = 2;
const VAR_TYPE_STRING = 3;

const MAX_PRESET_ID_LEN = 48;
const MAX_VARS = 28;
const MAX_VAR_KEY_LEN = 32;
const MAX_VAR_STR_LEN = 48;
const MAX_JSON_SCRIPT_BYTES = 384;
const MAX_TOKEN_CHARS = 768;

const SAFE_PRESET_RE = /^[a-zA-Z0-9_-]{1,48}$/;
const SAFE_VAR_KEY_RE = /^[a-zA-Z0-9_]{1,32}$/;

// Board coordinate / visual telemetry vars that are derived from scriptState and never need URL bytes
const DERIVED_BOARD_VAR_RE = /^(?:p\d+_(?:x|y|type)|c\d+_(?:x|y|king)|sq\d+_.*|hl_.*|sel_.*|last_.*|check_.*|status_text|turn_text|cap_.*|promo_.*|move_text|history_.*)$/;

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
  const chunks: number[] = [];

  let flags = 0;
  const hasProgress =
    typeof snapshot.progress === 'number' &&
    Number.isFinite(snapshot.progress) &&
    snapshot.progress > 0;
  if (hasProgress) flags |= FLAG_HAS_PROGRESS;

  const ss = snapshot.scriptState || null;
  let mode: EncodedLessonState['mode'] = 'vars';
  if (ss && ss.kind === 'chess' && Array.isArray(ss.board) && ss.board.length === 64) {
    flags |= FLAG_HAS_CHESS;
    mode = 'chess';
  } else if (ss && ss.kind === 'draughts' && Array.isArray(ss.board) && ss.board.length === 64) {
    flags |= FLAG_HAS_DRAUGHTS;
    mode = 'draughts';
  } else if (ss && ss.kind === 'json' && ss.data && typeof ss.data === 'object') {
    const rawJson = encodeUtf8(JSON.stringify(ss.data));
    if (rawJson.length > 0 && rawJson.length <= MAX_JSON_SCRIPT_BYTES) {
      flags |= FLAG_HAS_JSON_SCRIPT;
      mode = 'script';
    }
  }

  // Filter reactive vars (omit derived board-slot vars when compact board state is present)
  const varEntries: Array<[string, number | string | boolean]> = [];
  if (snapshot.vars && typeof snapshot.vars === 'object') {
    const hasCompactBoard = (flags & (FLAG_HAS_CHESS | FLAG_HAS_DRAUGHTS)) !== 0;
    const keys = Object.keys(snapshot.vars).sort();
    for (const key of keys) {
      if (varEntries.length >= MAX_VARS) break;
      if (!SAFE_VAR_KEY_RE.test(key) || key.startsWith('_')) continue;
      if (hasCompactBoard && DERIVED_BOARD_VAR_RE.test(key)) continue;
      const val = snapshot.vars[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        varEntries.push([key, val]);
      } else if (typeof val === 'boolean') {
        varEntries.push([key, val]);
      } else if (typeof val === 'string' && val.length <= MAX_VAR_STR_LEN) {
        if (hasCompactBoard) continue;
        varEntries.push([key, val]);
      }
    }
  }
  if (varEntries.length > 0) flags |= FLAG_HAS_VARS;

  // Header
  chunks.push(VERSION_BYTE, flags, presetBytes.length);
  for (let i = 0; i < presetBytes.length; i++) chunks.push(presetBytes[i]);

  // Progress (uint16 0..10000)
  if (hasProgress) {
    const p = Math.max(0, Math.min(1, Number(snapshot.progress) || 0));
    const scaled = Math.round(p * 10000);
    chunks.push((scaled >> 8) & 0xff, scaled & 0xff);
  }

  // Compact Chess board (38 bytes)
  if ((flags & FLAG_HAS_CHESS) !== 0 && ss && ss.kind === 'chess') {
    for (let i = 0; i < 64; i += 2) {
      const hi = encodeChessNibble(ss.board[i] || 0);
      const lo = encodeChessNibble(ss.board[i + 1] || 0);
      chunks.push(((hi & 0x0f) << 4) | (lo & 0x0f));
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
    chunks.push(turnByte, castlingMask, epByte, aiByte, halfMove, moveNum);
  }

  // Compact Draughts board (20 bytes)
  if ((flags & FLAG_HAS_DRAUGHTS) !== 0 && ss && ss.kind === 'draughts') {
    const darkVals: number[] = [];
    for (let sq = 0; sq < 64; sq++) {
      if (isDarkSquare(sq)) {
        darkVals.push(encodeDraughtsNibble(ss.board[sq] || 0));
      }
    }
    for (let i = 0; i < 32; i += 2) {
      chunks.push(((darkVals[i] & 0x0f) << 4) | (darkVals[i + 1] & 0x0f));
    }
    const turnByte = ss.turn === -1 ? 1 : 0;
    const aiByte = Math.max(0, Math.min(3, Math.trunc(ss.ai) || 0));
    const chainByte = ss.chainSq >= 0 && ss.chainSq < 64 ? ss.chainSq + 1 : 0;
    const moveNum = Math.max(1, Math.min(255, Math.trunc(ss.moveNum || 1)));
    chunks.push(turnByte, aiByte, chainByte, moveNum);
  }

  // Generic JSON scriptState
  if ((flags & FLAG_HAS_JSON_SCRIPT) !== 0 && ss && ss.kind === 'json') {
    const rawJson = encodeUtf8(JSON.stringify(ss.data));
    chunks.push((rawJson.length >> 8) & 0xff, rawJson.length & 0xff);
    for (let i = 0; i < rawJson.length; i++) chunks.push(rawJson[i]);
  }

  // Reactive vars
  if ((flags & FLAG_HAS_VARS) !== 0) {
    chunks.push(varEntries.length);
    const f32Buf = new ArrayBuffer(4);
    const f32View = new DataView(f32Buf);
    for (const [key, val] of varEntries) {
      const keyBytes = encodeUtf8(key);
      chunks.push(keyBytes.length);
      for (let i = 0; i < keyBytes.length; i++) chunks.push(keyBytes[i]);

      if (typeof val === 'boolean') {
        chunks.push(VAR_TYPE_BOOL, val ? 1 : 0);
      } else if (typeof val === 'number') {
        if (Number.isInteger(val) && val >= -32768 && val <= 32767) {
          chunks.push(VAR_TYPE_INT16, (val >> 8) & 0xff, val & 0xff);
        } else {
          f32View.setFloat32(0, val, false);
          chunks.push(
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
        chunks.push(VAR_TYPE_STRING, clipped.length);
        for (let i = 0; i < clipped.length; i++) chunks.push(clipped[i]);
      }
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
  return {
    version: 2,
    presetId,
    token,
    hash: `#st=${token}`,
    byteLength: full.length,
    mode,
  };
}

export function decodeLessonState(hashOrToken: string): DecodedLessonState | null {
  if (!hashOrToken || typeof hashOrToken !== 'string') return null;
  let token = hashOrToken.trim();
  if (token.startsWith('#') || token.includes('st=')) {
    const extracted = extractStateTokenFromHash(token);
    if (!extracted) return null;
    token = extracted;
  }
  if (!token.startsWith('v2.')) return null;

  const bytes = fromBase64Url(token.slice(3));
  if (!bytes || bytes.length < 6) return null;

  // Verify CRC-16/CCITT
  const bodyLen = bytes.length - 2;
  const expectedCrc = (bytes[bodyLen] << 8) | bytes[bodyLen + 1];
  const actualCrc = crc16Ccitt(bytes, bodyLen);
  if (expectedCrc !== actualCrc) return null;

  let pos = 0;
  const version = bytes[pos++];
  if (version !== VERSION_BYTE) return null;

  const flags = bytes[pos++];
  const presetLen = bytes[pos++];
  if (presetLen === 0 || presetLen > MAX_PRESET_ID_LEN || pos + presetLen > bodyLen) return null;

  const presetId = decodeUtf8(bytes.subarray(pos, pos + presetLen));
  pos += presetLen;
  if (!presetId || !SAFE_PRESET_RE.test(presetId)) return null;

  let progress: number | undefined;
  if ((flags & FLAG_HAS_PROGRESS) !== 0) {
    if (pos + 2 > bodyLen) return null;
    const scaled = (bytes[pos] << 8) | bytes[pos + 1];
    pos += 2;
    if (scaled > 10000) return null;
    progress = scaled / 10000;
  }

  let scriptState: LessonScriptState | null = null;

  if ((flags & FLAG_HAS_CHESS) !== 0) {
    if (pos + 38 > bodyLen) return null;
    const board = new Array<number>(64).fill(0);
    for (let i = 0; i < 32; i++) {
      const b = bytes[pos++];
      const hi = decodeChessNibble((b >> 4) & 0x0f);
      const lo = decodeChessNibble(b & 0x0f);
      if (hi === null || lo === null) return null;
      board[i * 2] = hi;
      board[i * 2 + 1] = lo;
    }
    const turnByte = bytes[pos++];
    const castlingMask = bytes[pos++];
    const epByte = bytes[pos++];
    const aiByte = bytes[pos++];
    const halfMove = bytes[pos++];
    const moveNum = bytes[pos++];
    if (turnByte > 1 || epByte > 64 || aiByte > 3) return null;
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
    if (pos + 20 > bodyLen) return null;
    const board = new Array<number>(64).fill(0);
    const darkVals: number[] = [];
    for (let i = 0; i < 16; i++) {
      const b = bytes[pos++];
      const hi = decodeDraughtsNibble((b >> 4) & 0x0f);
      const lo = decodeDraughtsNibble(b & 0x0f);
      if (hi === null || lo === null) return null;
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
    if (turnByte > 1 || aiByte > 3 || chainByte > 64) return null;
    scriptState = {
      kind: 'draughts',
      board,
      turn: turnByte === 1 ? -1 : 1,
      ai: aiByte,
      chainSq: chainByte === 0 ? -1 : chainByte - 1,
      moveNum: Math.max(1, moveNum),
    };
  } else if ((flags & FLAG_HAS_JSON_SCRIPT) !== 0) {
    if (pos + 2 > bodyLen) return null;
    const jsonLen = (bytes[pos] << 8) | bytes[pos + 1];
    pos += 2;
    if (jsonLen === 0 || jsonLen > MAX_JSON_SCRIPT_BYTES || pos + jsonLen > bodyLen) return null;
    const raw = decodeUtf8(bytes.subarray(pos, pos + jsonLen));
    pos += jsonLen;
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      scriptState = { kind: 'json', data: parsed as Record<string, unknown> };
    } catch {
      return null;
    }
  }

  const vars: Record<string, number | string | boolean> = {};
  if ((flags & FLAG_HAS_VARS) !== 0) {
    if (pos + 1 > bodyLen) return null;
    const varCount = bytes[pos++];
    if (varCount > MAX_VARS) return null;
    const f32View = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    for (let i = 0; i < varCount; i++) {
      if (pos + 1 > bodyLen) return null;
      const keyLen = bytes[pos++];
      if (keyLen === 0 || keyLen > MAX_VAR_KEY_LEN || pos + keyLen + 1 > bodyLen) return null;
      const key = decodeUtf8(bytes.subarray(pos, pos + keyLen));
      pos += keyLen;
      if (!key || !SAFE_VAR_KEY_RE.test(key) || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return null;
      }

      const vType = bytes[pos++];
      if (vType === VAR_TYPE_BOOL) {
        if (pos + 1 > bodyLen) return null;
        vars[key] = bytes[pos++] !== 0;
      } else if (vType === VAR_TYPE_INT16) {
        if (pos + 2 > bodyLen) return null;
        let val = (bytes[pos] << 8) | bytes[pos + 1];
        pos += 2;
        if (val >= 0x8000) val -= 0x10000;
        vars[key] = val;
      } else if (vType === VAR_TYPE_FLOAT32) {
        if (pos + 4 > bodyLen) return null;
        const val = f32View.getFloat32(pos, false);
        pos += 4;
        if (!Number.isFinite(val)) return null;
        vars[key] = Number(val.toPrecision(6));
      } else if (vType === VAR_TYPE_STRING) {
        if (pos + 1 > bodyLen) return null;
        const strLen = bytes[pos++];
        if (strLen > MAX_VAR_STR_LEN || pos + strLen > bodyLen) return null;
        const str = decodeUtf8(bytes.subarray(pos, pos + strLen));
        pos += strLen;
        if (str === null) return null;
        vars[key] = str;
      } else {
        return null;
      }
    }
  }

  if (pos !== bodyLen) return null;

  return {
    version: 2,
    presetId,
    ...(progress !== undefined ? { progress } : {}),
    vars,
    scriptState,
    byteLength: bytes.length,
  };
}

export function buildShareableStateUrl(
  snapshot: LessonStateSnapshot,
  baseHref?: string
): { url: string; hash: string; token: string; byteLength: number; mode: EncodedLessonState['mode'] } {
  const encoded = encodeLessonState(snapshot);
  const originHref =
    baseHref ||
    (typeof window !== 'undefined' && window.location ? window.location.href : 'https://lumina.local/player');
  const url = new URL(originHref);
  url.searchParams.set('preset', encoded.presetId);
  url.hash = encoded.hash;
  return {
    url: url.toString(),
    hash: encoded.hash,
    token: encoded.token,
    byteLength: encoded.byteLength,
    mode: encoded.mode,
  };
}
