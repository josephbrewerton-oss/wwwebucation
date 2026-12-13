// src/utils/bytecode/astbBinaryExt.ts
/**
 * Transputer-Inspired 4+4 Prefix Binary Value Codec for .astb Scene Extensions (OP_SCENE_EXT_BIN = 0xA1).
 *
 * Replaces raw JSON.stringify blobs inside .astb string tables with a lossless,
 * zero-JSON.parse binary encoding modeled on INMOS Transputer byte-compact
 * 4-bit-opcode + 4-bit-immediate instructions:
 *
 *   High nibble (tag) | Low nibble (imm4)
 *   -------------------------------------
 *   0x0_ : Primitives & wide numbers
 *          0x00 = null
 *          0x01 = false
 *          0x02 = true
 *          0x03 = undefined (omitted cell in schema-packed record arrays)
 *          0x04 = float64 (8B LE)
 *          0x05 = float32 (4B LE, exact fround numbers)
 *          0x06 = int16 (2B LE)
 *          0x07 = int32 (4B LE)
 *          0x08 = int8 (1B signed)
 *   0x1_ : Inline tiny signed int [-4 .. 11] (val = imm4 - 4) -> 1 byte total!
 *   0x2_ : Interned string index into shared .astb StringTable
 *          imm4 < 15 -> index = imm4 (1 byte total!)
 *          imm4 == 15 -> followed by unsigned LEB128 varint index
 *   0x3_ : Array
 *          imm4 < 15 -> len = imm4 (1 byte header)
 *          imm4 == 15 -> followed by unsigned LEB128 varint len
 *   0x4_ : Object / Record
 *          imm4 < 15 -> keyCount = imm4 (1 byte header)
 *          imm4 == 15 -> followed by unsigned LEB128 varint keyCount
 *          Followed by keyCount pairs: [uvarint keyStrIdx] [encoded value]
 *   0x5_ : Schema-Packed Record Array (Transputer Struct-of-Fields)
 *          imm4 < 15 -> colCount = imm4 (1 byte header)
 *          imm4 == 15 -> followed by unsigned LEB128 varint colCount
 *          Followed by: [uvarint rowCount] [uvarint colKeyIdx * colCount]
 *                       [rowCount * colCount encoded values (0x03 = omitted)]
 */

import type { StringTableBuilder, StringTableReader } from './astbTables';

const _f64Buf = new ArrayBuffer(8);
const _f64View = new DataView(_f64Buf);
const _f64U8 = new Uint8Array(_f64Buf);

export function writeUVarint(out: number[], value: number): void {
  let v = value >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v & 0x7f);
}

export function readUVarint(bytes: Uint8Array, state: { pos: number }, end: number): number {
  if (state.pos >= end) return 0;
  const b0 = bytes[state.pos++];
  if (b0 < 0x80) return b0;
  let result = b0 & 0x7f;
  let shift = 7;
  while (state.pos < end) {
    const b = bytes[state.pos++];
    result |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) return result >>> 0;
    shift += 7;
    if (shift > 35) break;
  }
  return result >>> 0;
}

function isPlainObject(v: any): v is Record<string, any> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/**
 * Checks whether an array of plain objects benefits from Schema-Packed Record Array encoding (0x5_).
 * Returns the deduplicated ordered schema key list when beneficial, or null to fall back to regular 0x3_ array.
 */
function detectRecordArraySchema(arr: any[]): string[] | null {
  const n = arr.length;
  if (n < 2) return null;
  const keySet = new Set<string>();
  let totalDefinedFields = 0;
  for (let i = 0; i < n; i++) {
    const item = arr[i];
    if (!isPlainObject(item)) return null;
    const keys = Object.keys(item);
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      if (item[key] === undefined) continue;
      keySet.add(key);
      totalDefinedFields++;
      if (keySet.size > 24) return null;
    }
  }
  const colCount = keySet.size;
  if (colCount === 0) return null;
  // Compare estimated overhead:
  // Regular objects: ~1B obj header + ~2B per defined field key = n + 2 * totalDefinedFields
  // Schema table:    ~1B hdr + 1B rowCount + 2B * colCount + 1B per omitted cell (0x03)
  const omittedCells = n * colCount - totalDefinedFields;
  const regularOverhead = n + 2 * totalDefinedFields;
  const schemaOverhead = 2 + 2 * colCount + omittedCells;
  if (schemaOverhead >= regularOverhead) return null;
  return Array.from(keySet);
}

export function encodeBinaryExtValue(value: any, strTable: StringTableBuilder, out: number[]): void {
  if (value === null) {
    out.push(0x00);
    return;
  }
  if (value === undefined) {
    out.push(0x03);
    return;
  }
  const t = typeof value;
  if (t === 'boolean') {
    out.push(value ? 0x02 : 0x01);
    return;
  }
  if (t === 'number') {
    if (!Number.isFinite(value)) {
      // JSON.stringify serializes NaN/Infinity as null
      out.push(0x00);
      return;
    }
    if (Number.isInteger(value) && !Object.is(value, -0)) {
      if (value >= -4 && value <= 11) {
        out.push(0x10 | ((value + 4) & 0x0f));
        return;
      }
      if (value >= -128 && value <= 127) {
        out.push(0x08, value & 0xff);
        return;
      }
      if (value >= -32768 && value <= 32767) {
        out.push(0x06, value & 0xff, (value >> 8) & 0xff);
        return;
      }
      if (value >= -2147483648 && value <= 2147483647) {
        out.push(
          0x07,
          value & 0xff,
          (value >> 8) & 0xff,
          (value >> 16) & 0xff,
          (value >> 24) & 0xff
        );
        return;
      }
    }
    // Exact IEEE-754 float32 check (saves 4 bytes whenever float32 is lossless)
    if (Math.fround(value) === value) {
      _f64View.setFloat32(0, value, true);
      out.push(0x05, _f64U8[0], _f64U8[1], _f64U8[2], _f64U8[3]);
      return;
    }
    _f64View.setFloat64(0, value, true);
    out.push(
      0x04,
      _f64U8[0], _f64U8[1], _f64U8[2], _f64U8[3],
      _f64U8[4], _f64U8[5], _f64U8[6], _f64U8[7]
    );
    return;
  }
  if (t === 'string') {
    const idx = strTable.intern(value, 4);
    if (idx < 128) {
      out.push(0x80 | idx);
    } else if (idx < 128 + 15 * 256) {
      const adj = idx - 128;
      out.push(0x20 | (adj >> 8), adj & 0xff);
    } else {
      out.push(0x2f);
      writeUVarint(out, idx);
    }
    return;
  }
  if (Array.isArray(value)) {
    const schema = detectRecordArraySchema(value);
    if (schema) {
      const colCount = schema.length;
      if (colCount < 15) {
        out.push(0x50 | colCount);
      } else {
        out.push(0x5f);
        writeUVarint(out, colCount);
      }
      writeUVarint(out, value.length);
      for (let c = 0; c < colCount; c++) {
        writeUVarint(out, strTable.intern(schema[c], 4));
      }
      for (let r = 0; r < value.length; r++) {
        const row = value[r];
        for (let c = 0; c < colCount; c++) {
          const cell = row[schema[c]];
          if (cell === undefined) {
            out.push(0x03);
          } else {
            encodeBinaryExtValue(cell, strTable, out);
          }
        }
      }
      return;
    }
    const len = value.length;
    if (len < 15) {
      out.push(0x30 | len);
    } else {
      out.push(0x3f);
      writeUVarint(out, len);
    }
    for (let i = 0; i < len; i++) {
      const item = value[i];
      // JSON.stringify turns undefined inside arrays into null
      encodeBinaryExtValue(item === undefined ? null : item, strTable, out);
    }
    return;
  }
  if (t === 'object') {
    const entries: Array<[string, any]> = [];
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined || typeof v === 'function') continue;
      entries.push([k, v]);
    }
    const count = entries.length;
    if (count < 15) {
      out.push(0x40 | count);
    } else {
      out.push(0x4f);
      writeUVarint(out, count);
    }
    for (let i = 0; i < count; i++) {
      writeUVarint(out, strTable.intern(entries[i][0], 4));
      encodeBinaryExtValue(entries[i][1], strTable, out);
    }
    return;
  }
  out.push(0x00);
}

function _decodeBinExt(
  bytes: Uint8Array,
  view: DataView,
  state: { pos: number },
  end: number,
  rawStrs: readonly string[]
): any {
  if (state.pos >= end) return undefined;
  const tagByte = bytes[state.pos++];
  if (tagByte >= 0x80) {
    return rawStrs[tagByte & 0x7f] || '';
  }
  const hi = tagByte & 0xf0;
  const lo = tagByte & 0x0f;

  if (hi === 0x10) {
    return lo - 4;
  }
  if (hi === 0x20) {
    const idx = lo < 15 ? 128 + (lo << 8) + bytes[state.pos++] : readUVarint(bytes, state, end);
    return rawStrs[idx] || '';
  }
  if (hi === 0x00) {
    switch (lo) {
      case 0: return null;
      case 1: return false;
      case 2: return true;
      case 3: return undefined;
      case 4: {
        const val = view.getFloat64(state.pos, true);
        state.pos += 8;
        return val;
      }
      case 5: {
        const val = view.getFloat32(state.pos, true);
        state.pos += 4;
        return val;
      }
      case 6: {
        const p = state.pos;
        const u = bytes[p] | (bytes[p + 1] << 8);
        state.pos = p + 2;
        return u >= 0x8000 ? u - 0x10000 : u;
      }
      case 7: {
        const val = view.getInt32(state.pos, true);
        state.pos += 4;
        return val;
      }
      case 8: {
        const raw = bytes[state.pos++];
        return raw >= 128 ? raw - 256 : raw;
      }
      default:
        return null;
    }
  }
  if (hi === 0x30) {
    const len = lo < 15 ? lo : readUVarint(bytes, state, end);
    const arr = new Array(len);
    for (let i = 0; i < len; i++) {
      arr[i] = _decodeBinExt(bytes, view, state, end, rawStrs);
    }
    return arr;
  }
  if (hi === 0x40) {
    const count = lo < 15 ? lo : readUVarint(bytes, state, end);
    const obj: Record<string, any> = {};
    for (let i = 0; i < count; i++) {
      const kIdx = readUVarint(bytes, state, end);
      const key = rawStrs[kIdx] || '';
      const val = _decodeBinExt(bytes, view, state, end, rawStrs);
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
        obj[key] = val;
      }
    }
    return obj;
  }
  if (hi === 0x50) {
    const colCount = lo < 15 ? lo : readUVarint(bytes, state, end);
    const rowCount = readUVarint(bytes, state, end);
    const cols: string[] = new Array(colCount);
    for (let c = 0; c < colCount; c++) {
      cols[c] = rawStrs[readUVarint(bytes, state, end)] || '';
    }
    const rows = new Array(rowCount);
    for (let r = 0; r < rowCount; r++) {
      const obj: Record<string, any> = {};
      for (let c = 0; c < colCount; c++) {
        const val = _decodeBinExt(bytes, view, state, end, rawStrs);
        if (val !== undefined) {
          const key = cols[c];
          if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
            obj[key] = val;
          }
        }
      }
      rows[r] = obj;
    }
    return rows;
  }
  return null;
}

export function decodeBinaryExtValue(
  bytes: Uint8Array,
  view: DataView,
  state: { pos: number },
  end: number,
  strTable: StringTableReader | readonly string[]
): any {
  const rawStrs = Array.isArray(strTable) ? strTable : (strTable as StringTableReader).rawArray();
  return _decodeBinExt(bytes, view, state, end, rawStrs);
}
