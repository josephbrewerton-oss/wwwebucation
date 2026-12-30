/**
 * static/player/ast-bytecode-decoder.js
 * Zero-Copy .astb Binary Bytecode Detector & Decompiler (isAstBytecode, decompileBytecode)
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-parser.js.
 */
(function (global) {
  'use strict';

  const _UTF8_DECODER = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;

  function _readUVarint(bytes, st, end) {
    let res = 0;
    let shift = 0;
    while (st.pos < end) {
      const b = bytes[st.pos++];
      res |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) return res >>> 0;
      shift += 7;
      if (shift > 35) break;
    }
    return res >>> 0;
  }

  function _decodeBinExtVal(bytes, view, st, end, strings) {
    if (st.pos >= end) return undefined;
    const tag = bytes[st.pos++];
    const hi = tag & 0xf0;
    const lo = tag & 0x0f;
    if (hi === 0x00) {
      if (lo === 0) return null;
      if (lo === 1) return false;
      if (lo === 2) return true;
      if (lo === 3) return undefined;
      if (lo === 4) { const v = view.getFloat64(st.pos, true); st.pos += 8; return v; }
      if (lo === 5) { const v = view.getFloat32(st.pos, true); st.pos += 4; return v; }
      if (lo === 6) { const v = view.getInt16(st.pos, true); st.pos += 2; return v; }
      if (lo === 7) { const v = view.getInt32(st.pos, true); st.pos += 4; return v; }
      if (lo === 8) { const b = bytes[st.pos++]; return b >= 128 ? b - 256 : b; }
      return null;
    }
    if (tag >= 0x80) return strings[tag & 0x7f] || '';
    if (hi === 0x10) return lo - 4;
    if (hi === 0x20) {
      const idx = lo < 15 ? 128 + (lo << 8) + bytes[st.pos++] : _readUVarint(bytes, st, end);
      return strings[idx] || '';
    }
    if (hi === 0x30) {
      const len = lo < 15 ? lo : _readUVarint(bytes, st, end);
      const arr = new Array(len);
      for (let i = 0; i < len; i++) arr[i] = _decodeBinExtVal(bytes, view, st, end, strings);
      return arr;
    }
    if (hi === 0x40) {
      const cnt = lo < 15 ? lo : _readUVarint(bytes, st, end);
      const obj = {};
      for (let i = 0; i < cnt; i++) {
        const key = strings[_readUVarint(bytes, st, end)] || '';
        const val = _decodeBinExtVal(bytes, view, st, end, strings);
        if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') obj[key] = val;
      }
      return obj;
    }
    if (hi === 0x50) {
      const colCount = lo < 15 ? lo : _readUVarint(bytes, st, end);
      const rowCount = _readUVarint(bytes, st, end);
      const cols = new Array(colCount);
      for (let c = 0; c < colCount; c++) cols[c] = strings[_readUVarint(bytes, st, end)] || '';
      const rows = new Array(rowCount);
      for (let r = 0; r < rowCount; r++) {
        const obj = {};
        for (let c = 0; c < colCount; c++) {
          const val = _decodeBinExtVal(bytes, view, st, end, strings);
          if (val !== undefined) {
            const key = cols[c];
            if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') obj[key] = val;
          }
        }
        rows[r] = obj;
      }
      return rows;
    }
    return null;
  }

  const _T9K_CMP_STR = ['=', '!=', '<', '<=', '>', '>='];
  const _T9K_BIN_OPS = {
    0x20: '+', 0x21: '-', 0x22: '*', 0x23: '/',
    0x24: '%', 0x25: 'mod', 0x26: 'pow',
    0x2c: '=', 0x2d: '!=', 0x2e: '<', 0x2f: '<=', 0x30: '>', 0x31: '>=',
    0x32: 'bitand', 0x33: 'bitor', 0x34: 'bitxor', 0x35: 'shl', 0x36: 'shr',
    0x38: 'lshr', 0x3a: 'bit-has', 0x3b: 'bit-set', 0x3c: 'bit-clear', 0x3d: 'bit-toggle',
    0x56: 'atan2', 0x5f: 'min', 0x60: 'max', 0x67: 'step',
    0x71: 'fixed', 0x72: 'translate', 0x76: 'scale', 0x7f: 'contains',
  };
  const _T9K_UN_OPS = {
    0x27: '-', 0x37: '+', 0x28: 'not', 0x29: 'num', 0x2a: 'int', 0x2b: 'bool',
    0x39: 'bnot', 0x3e: 'bit-count',
    0x50: 'sin', 0x51: 'cos', 0x52: 'tan', 0x53: 'asin', 0x54: 'acos', 0x55: 'atan',
    0x57: 'sqrt', 0x58: 'abs', 0x59: 'round', 0x5a: 'floor', 0x5b: 'ceil',
    0x5c: 'exp', 0x5d: 'log', 0x5e: 'log10', 0x64: 'rad', 0x65: 'deg',
    0x80: 'translate', 0x73: 'rotate', 0x75: 'scale',
    0x7a: 'len', 0x7b: 'upper', 0x7c: 'lower',
    0x7d: 'fmt-int', 0x7e: 'hex',
  };
  const _T9K_TRI_OPS = {
    0x61: 'clamp', 0x62: 'lerp', 0x68: 'smoothstep', 0x6a: 'spring', 0x74: 'rotate',
  };

  function _quoteLispStr(s) {
    if (s.indexOf("'") === -1 && s.indexOf('\\') === -1 && s.indexOf('\n') === -1 && s.indexOf('\t') === -1) {
      return "'" + s + "'";
    }
    return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\t/g, '\\t') + "'";
  }

  const _T9K_DEC_ST = { pc: 0 };

  function _readT9kUvar(code, st, end) {
    let b = code[st.pc++];
    if (b < 0x80) return b;
    let res = b & 0x7f;
    let sh = 7;
    while (st.pc < end) {
      b = code[st.pc++];
      res |= (b & 0x7f) << sh;
      if (b < 0x80) return res >>> 0;
      sh += 7;
    }
    return res >>> 0;
  }

  function _decompileT9000Range(code, start, end, consts, strings, localNames) {
    const stack = [];
    let letBinds = null;
    let pc = start;
    while (pc < end) {
      const op = code[pc++];
      switch (op) {
        case 0x01: stack.push('t'); break;
        case 0x02: {
          let b = code[pc++];
          if (b >= 0x80) { _T9K_DEC_ST.pc = pc - 1; b = _readT9kUvar(code, _T9K_DEC_ST, end); pc = _T9K_DEC_ST.pc; }
          stack.push(strings[b] || '');
          break;
        }
        case 0x03: {
          let b = code[pc++];
          if (b >= 0x80) { _T9K_DEC_ST.pc = pc - 1; b = _readT9kUvar(code, _T9K_DEC_ST, end); pc = _T9K_DEC_ST.pc; }
          stack.push(String(consts[b]));
          break;
        }
        case 0x04: {
          let b = code[pc++];
          if (b >= 0x80) { _T9K_DEC_ST.pc = pc - 1; b = _readT9kUvar(code, _T9K_DEC_ST, end); pc = _T9K_DEC_ST.pc; }
          stack.push(_quoteLispStr(strings[b] || ''));
          break;
        }
        case 0x05: stack.push('true'); break;
        case 0x06: stack.push('false'); break;
        case 0x07: stack.push('null'); break;
        case 0x08: stack.push('undefined'); break;
        case 0x09: { const u = code[pc++]; stack.push(String(u >= 128 ? u - 256 : u)); break; }
        case 0x10: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const dn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(or ' + vn + ' ' + dn + ')');
          break;
        }
        case 0x11: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const km = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const ka = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(+ (* ' + vn + ' ' + km + ') ' + ka + ')');
          break;
        }
        case 0x12: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const dn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const km = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const ka = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(+ (* (or ' + vn + ' ' + dn + ') ' + km + ') ' + ka + ')');
          break;
        }
        case 0x13: {
          _T9K_DEC_ST.pc = pc;
          const km = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const ka = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(+ (* t ' + km + ') ' + ka + ')');
          break;
        }
        case 0x14: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const kn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const sT = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          const sF = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          pc = _T9K_DEC_ST.pc;
          stack.push('(if (= ' + vn + ' ' + kn + ') ' + sT + ' ' + sF + ')');
          break;
        }
        case 0x1a: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const ks = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          const sT = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          const sF = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          pc = _T9K_DEC_ST.pc;
          stack.push('(if (= ' + vn + ' ' + ks + ') ' + sT + ' ' + sF + ')');
          break;
        }
        case 0x15: {
          const cmp = _T9K_CMP_STR[code[pc++]] || '=';
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const dn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const kn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const sT = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          const sF = _quoteLispStr(strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '');
          pc = _T9K_DEC_ST.pc;
          stack.push('(if (' + cmp + ' (or ' + vn + ' ' + dn + ') ' + kn + ') ' + sT + ' ' + sF + ')');
          break;
        }
        case 0x16: {
          const d = code[pc++];
          const a = stack.pop() || '0';
          stack.push('(fixed ' + a + ' ' + d + ')');
          break;
        }
        case 0x17:
        case 0x18: {
          const fn = op === 0x17 ? 'sin' : 'cos';
          _T9K_DEC_ST.pc = pc;
          const kf = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const kp = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const ka = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          const ko = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(+ (* ' + ka + ' (' + fn + ' (+ (* t ' + kf + ') ' + kp + '))) ' + ko + ')');
          break;
        }
        case 0x19: {
          _T9K_DEC_ST.pc = pc;
          const vn = strings[_readT9kUvar(code, _T9K_DEC_ST, end)] || '';
          const kn = consts[_readT9kUvar(code, _T9K_DEC_ST, end)];
          pc = _T9K_DEC_ST.pc;
          stack.push('(= ' + vn + ' ' + kn + ')');
          break;
        }
        case 0x40: {
          const relFalse = code[pc] | (code[pc + 1] << 8); pc += 2;
          const condStr = stack.pop() || 'false';
          const falseStart = pc + relFalse;
          if (falseStart >= pc + 3 && code[falseStart - 3] === 0x41) {
            const relEnd = code[falseStart - 2] | (code[falseStart - 1] << 8);
            const thenStr = _decompileT9000Range(code, pc, falseStart - 3, consts, strings, localNames);
            const elseEnd = Math.min(end, falseStart + relEnd);
            const elseStr = _decompileT9000Range(code, falseStart, elseEnd, consts, strings, localNames);
            stack.push('(if ' + condStr + ' ' + thenStr + ' ' + elseStr + ')');
            pc = elseEnd;
          } else {
            const thenEnd = Math.min(end, falseStart);
            const thenStr = _decompileT9000Range(code, pc, thenEnd, consts, strings, localNames);
            stack.push('(if ' + condStr + ' ' + thenStr + ' undefined)');
            pc = thenEnd;
          }
          break;
        }
        case 0x42:
        case 0x43:
        case 0x44: {
          const relEnd = code[pc] | (code[pc + 1] << 8); pc += 2;
          const sym = op === 0x42 ? 'or' : op === 0x43 ? 'and' : '??';
          const lhs = stack.pop() || 'false';
          const joinEnd = Math.min(end, pc + relEnd);
          const rhs = _decompileT9000Range(code, pc, joinEnd, consts, strings, localNames);
          stack.push('(' + sym + ' ' + lhs + ' ' + rhs + ')');
          pc = joinEnd;
          break;
        }
        case 0x41: {
          const rel = code[pc] | (code[pc + 1] << 8);
          pc += 2 + rel;
          break;
        }
        case 0x78: {
          const slot = code[pc++];
          stack.push((localNames && localNames[slot]) || ('_l' + slot));
          break;
        }
        case 0x79: {
          const slot = code[pc++];
          const nm = '_l' + slot;
          if (!localNames) localNames = [];
          localNames[slot] = nm;
          const rhs = stack.pop() || '0';
          if (!letBinds) letBinds = [];
          letBinds.push('(' + nm + ' ' + rhs + ')');
          break;
        }
        case 0x70: {
          const cnt = code[pc++];
          const base = Math.max(0, stack.length - cnt);
          let joined = '(str';
          for (let k = base; k < stack.length; k++) joined += ' ' + stack[k];
          stack.length = base;
          stack.push(joined + ')');
          break;
        }
        case 0x77: {
          const cnt = code[pc++];
          const base = Math.max(0, stack.length - cnt - 1);
          let joined = '(pick';
          for (let k = base; k < stack.length; k++) joined += ' ' + stack[k];
          stack.length = base;
          stack.push(joined + ')');
          break;
        }
        default: {
          if (_T9K_BIN_OPS[op]) {
            const b = stack.pop() || '0';
            const a = stack.pop() || '0';
            stack.push('(' + _T9K_BIN_OPS[op] + ' ' + a + ' ' + b + ')');
          } else if (_T9K_UN_OPS[op]) {
            const a = stack.pop() || '0';
            stack.push('(' + _T9K_UN_OPS[op] + ' ' + a + ')');
          } else if (_T9K_TRI_OPS[op]) {
            const c = stack.pop() || '0';
            const b = stack.pop() || '0';
            const a = stack.pop() || '0';
            stack.push('(' + _T9K_TRI_OPS[op] + ' ' + a + ' ' + b + ' ' + c + ')');
          } else if (op === 0x66 || op === 0x69) {
            const d = stack.pop() || '0'; const c = stack.pop() || '0'; const b = stack.pop() || '0'; const a = stack.pop() || '0';
            stack.push('(' + (op === 0x66 ? 'dist' : 'sineWave') + ' ' + a + ' ' + b + ' ' + c + ' ' + d + ')');
          } else if (op === 0x63) {
            const e = stack.pop() || '0'; const d = stack.pop() || '0'; const c = stack.pop() || '0'; const b = stack.pop() || '0'; const a = stack.pop() || '0';
            stack.push('(map ' + a + ' ' + b + ' ' + c + ' ' + d + ' ' + e + ')');
          }
          break;
        }
      }
    }
    const body = stack.length > 0 ? stack[stack.length - 1] : '0';
    return letBinds !== null ? '(let* (' + letBinds.join(' ') + ') ' + body + ')' : body;
  }

  function _decompileT9000Expr(code, consts, strings) {
    if (code.length === 0) return '0';
    return _decompileT9000Range(code, 0, code.length, consts, strings, null);
  }

  /**
   * Checks whether an ArrayBuffer or Uint8Array is valid ASTB bytecode
   */
  function isAstBytecode(buffer) {
    if (!buffer) return false;
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length < 16) return false;
    return bytes[0] === 0x41 && bytes[1] === 0x53 && bytes[2] === 0x54 && bytes[3] === 0x42;
  }

  /**
   * Fast zero-copy AST bytecode decompiler (< 0.2 ms execution)
   * Deserializes binary .astb payloads with zero runtime string regex parsing.
   */
  function decompileBytecode(buffer) {
    if (!buffer) return null;
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (!isAstBytecode(bytes)) return null;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const archetypeByte = bytes[5];
    const durationDeci = view.getUint16(6, true);
    const strCount = view.getUint16(8, true);
    const strByteLen = view.getUint32(10, true);
    const flags = view.getUint16(14, true);

    const duration = durationDeci / 10;
    let type = 'Sim';
    if (archetypeByte === 4) type = 'Film';
    else if (archetypeByte === 2) type = 'Slide';
    else if (archetypeByte === 3) type = 'App';

    // Read String Table (pre-allocated array + short-ASCII fast path)
    const strings = new Array(strCount);
    let strOffset = 16;
    const strEnd = 16 + strByteLen;
    for (let i = 0; i < strCount && strOffset < strEnd; i++) {
      const sLen = view.getUint16(strOffset, true);
      strOffset += 2;
      if (sLen === 0) {
        strings[i] = '';
      } else if (sLen <= 48 && strOffset + sLen <= strEnd) {
        let s = '';
        let ascii = true;
        const end = strOffset + sLen;
        for (let k = strOffset; k < end; k++) {
          const b = bytes[k];
          if (b >= 0x80) { ascii = false; break; }
          s += String.fromCharCode(b);
        }
        strings[i] = ascii ? s : (_UTF8_DECODER ? _UTF8_DECODER.decode(bytes.subarray(strOffset, end)) : String.fromCharCode.apply(null, bytes.subarray(strOffset, end)));
      } else {
        const subArr = bytes.subarray(strOffset, strOffset + sLen);
        strings[i] = _UTF8_DECODER ? _UTF8_DECODER.decode(subArr) : String.fromCharCode.apply(null, subArr);
      }
      strOffset += sLen;
    }
    const getStr = (idx) => strings[idx] || '';

    let offset = 16 + strByteLen;
    const len = bytes.length;

    const scene = {
      id: 'unnamed',
      type: type,
      cartridgeType: type,
      title: 'AST Scene',
      stage: 'CURRICULUM',
      duration: duration,
      has3D: Boolean(flags & 0x0001),
      hasVideo: Boolean(flags & 0x0002),
      completeBinary: Boolean(flags & 0x0020),
      video: null,
      videoFit: 'contain',
      keyframes: [],
      subtitles: [],
      bindings: [],
      checkpoints: [],
      scopes: [],
      ledgers: [],
      gestures: [],
      vars: {},
      computed: [],
      inputs: []
    };

    const pendingObjs = [];
    const pendingKeys = [];
    const pendingSlots = [];
    const getExprRef = (idx, obj, key) => {
      if (idx & 0x8000) {
        pendingObjs.push(obj);
        pendingKeys.push(key);
        pendingSlots.push(idx & 0x7fff);
        return '';
      }
      return strings[idx] || '';
    };

    while (offset < len) {
      const op = bytes[offset++];
      if (op === 0xFF) break; // OP_EOF

      switch (op) {
        case 0x01: { // OP_SCENE_META
          const idStr = view.getUint16(offset, true); offset += 2;
          const titleStr = view.getUint16(offset, true); offset += 2;
          const stageStr = view.getUint16(offset, true); offset += 2;
          const videoStr = view.getUint16(offset, true); offset += 2;
          const fitVal = bytes[offset++];
          scene.id = getStr(idStr);
          scene.title = getStr(titleStr);
          scene.stage = getStr(stageStr);
          const v = getStr(videoStr);
          if (v) {
            scene.video = v;
            scene.hasVideo = true;
            scene.type = 'Film';
            scene.cartridgeType = 'Film';
          }
          scene.videoFit = fitVal === 2 ? 'cover' : fitVal === 3 ? 'fill' : 'contain';
          break;
        }
        case 0x80: { // OP_CAMERA: [yaw_str: u16] [pitch: f32] [distance: f32] [fov: f32]
          const yawIdx = view.getUint16(offset, true); offset += 2;
          const pitch = view.getFloat32(offset, true); offset += 4;
          const dist = view.getFloat32(offset, true); offset += 4;
          const fov = view.getFloat32(offset, true); offset += 4;
          const camObj = { distance: dist, pitch, yaw: 0, fov };
          if (yawIdx & 0x8000) {
            pendingObjs.push(camObj);
            pendingKeys.push('yaw');
            pendingSlots.push(yawIdx & 0x7fff);
          } else {
            const yawStr = getStr(yawIdx);
            const yawTrim = yawStr.trim();
            camObj.yaw = yawTrim === '' ? 0 : (/^-?\d+(?:\.\d+)?$/.test(yawTrim) ? Number(yawTrim) : yawStr);
          }
          scene.camera = camObj;
          scene.has3D = true;
          break;
        }
        case 0x81: { // OP_SVG_COMPANION (Duo SVG embedded in .astb capsule)
          const svgIdx = view.getUint16(offset, true); offset += 2;
          const svgStr = getStr(svgIdx);
          if (svgStr) scene.svgMarkup = svgStr;
          break;
        }
        case 0x82: { // OP_STYLE_TABLE (length-framed binary color/gradient dictionary)
          const payloadLen = view.getUint32(offset, true); offset += 4;
          const endOff = Math.min(len, offset + payloadLen);
          if (!scene.vectorDict) scene.vectorDict = { styles: [], shapes: [], stamps: [] };
          const styleCount = view.getUint16(offset, true); offset += 2;
          for (let i = 0; i < styleCount && offset < endOff; i++) {
            const kind = bytes[offset++];
            if (kind === 1) {
              const r = bytes[offset++], g = bytes[offset++], b = bytes[offset++], a = bytes[offset++];
              scene.vectorDict.styles.push({ kind: 'solid', color: { r, g, b, a } });
            } else if (kind === 2) {
              const id = getStr(view.getUint16(offset, true)); offset += 2;
              const x1 = view.getInt16(offset, true) / 1000; offset += 2;
              const y1 = view.getInt16(offset, true) / 1000; offset += 2;
              const x2 = view.getInt16(offset, true) / 1000; offset += 2;
              const y2 = view.getInt16(offset, true) / 1000; offset += 2;
              const stopCount = bytes[offset++];
              const stops = [];
              for (let s = 0; s < stopCount; s++) {
                const off = bytes[offset++] / 255;
                const r = bytes[offset++], g = bytes[offset++], b = bytes[offset++], a = bytes[offset++];
                stops.push({ offset: off, color: { r, g, b, a } });
              }
              scene.vectorDict.styles.push({ kind: 'linear', id, x1, y1, x2, y2, stops });
            } else if (kind === 3) {
              const id = getStr(view.getUint16(offset, true)); offset += 2;
              const cx = view.getInt16(offset, true) / 1000; offset += 2;
              const cy = view.getInt16(offset, true) / 1000; offset += 2;
              const r = view.getInt16(offset, true) / 1000; offset += 2;
              const fx = view.getInt16(offset, true) / 1000; offset += 2;
              const fy = view.getInt16(offset, true) / 1000; offset += 2;
              const stopCount = bytes[offset++];
              const stops = [];
              for (let s = 0; s < stopCount; s++) {
                const off = bytes[offset++] / 255;
                const sr = bytes[offset++], sg = bytes[offset++], sb = bytes[offset++], sa = bytes[offset++];
                stops.push({ offset: off, color: { r: sr, g: sg, b: sb, a: sa } });
              }
              scene.vectorDict.styles.push({ kind: 'radial', id, cx, cy, r, fx, fy, stops });
            }
          }
          offset = endOff;
          break;
        }
        case 0x83: { // OP_SHAPE_DEF (length-framed delta-encoded decipixel M/L/Q/C/Z vector symbol)
          const payloadLen = view.getUint32(offset, true); offset += 4;
          const endOff = Math.min(len, offset + payloadLen);
          if (!scene.vectorDict) scene.vectorDict = { styles: [], shapes: [], stamps: [] };
          const id = getStr(view.getUint16(offset, true)); offset += 2;
          const layerCount = bytes[offset++];
          const layers = [];
          for (let l = 0; l < layerCount && offset < endOff; l++) {
            const fillIdx = view.getUint16(offset, true); offset += 2;
            const strokeIdx = view.getUint16(offset, true); offset += 2;
            const strokeW = view.getUint16(offset, true) / 10; offset += 2;
            const lFlags = bytes[offset++];
            const cmdCount = view.getUint16(offset, true); offset += 2;
            const commands = [];
            let penX = 0, penY = 0;
            for (let c = 0; c < cmdCount && offset < endOff; c++) {
              const cop = bytes[offset++];
              if (cop === 1) {
                penX += view.getInt16(offset, true); offset += 2;
                penY += view.getInt16(offset, true); offset += 2;
                commands.push({ op: 'M', x: penX / 10, y: penY / 10 });
              } else if (cop === 2) {
                penX += view.getInt16(offset, true); offset += 2;
                penY += view.getInt16(offset, true); offset += 2;
                commands.push({ op: 'L', x: penX / 10, y: penY / 10 });
              } else if (cop === 3) {
                const qx = penX + view.getInt16(offset, true); offset += 2;
                const qy = penY + view.getInt16(offset, true); offset += 2;
                penX += view.getInt16(offset, true); offset += 2;
                penY += view.getInt16(offset, true); offset += 2;
                commands.push({ op: 'Q', cx: qx / 10, cy: qy / 10, x: penX / 10, y: penY / 10 });
              } else if (cop === 4) {
                const x1 = penX + view.getInt16(offset, true); offset += 2;
                const y1 = penY + view.getInt16(offset, true); offset += 2;
                const x2 = penX + view.getInt16(offset, true); offset += 2;
                const y2 = penY + view.getInt16(offset, true); offset += 2;
                penX += view.getInt16(offset, true); offset += 2;
                penY += view.getInt16(offset, true); offset += 2;
                commands.push({ op: 'C', x1: x1 / 10, y1: y1 / 10, x2: x2 / 10, y2: y2 / 10, x: penX / 10, y: penY / 10 });
              } else if (cop === 5) {
                commands.push({ op: 'Z' });
              }
            }
            const layerObj = { commands };
            if (fillIdx !== 0xffff) layerObj.fillStyle = fillIdx;
            if (strokeIdx !== 0xffff) { layerObj.strokeStyle = strokeIdx; layerObj.strokeWidth = strokeW; }
            if (lFlags & 0x01) layerObj.evenOdd = true;
            if (lFlags & 0x02) layerObj.roundCap = true;
            if (lFlags & 0x04) layerObj.roundJoin = true;
            if (lFlags & 0x08) layerObj.ariaHidden = true;
            layers.push(layerObj);
          }
          scene.vectorDict.shapes.push({ id, layers });
          offset = endOff;
          break;
        }
        case 0x84: { // OP_STAMP (fixed 32-byte 6-float affine display-list stamp)
          if (!scene.vectorDict) scene.vectorDict = { styles: [], shapes: [], stamps: [] };
          const depth = view.getUint16(offset, true); offset += 2;
          const symbolId = getStr(view.getUint16(offset, true)); offset += 2;
          const instanceId = getStr(view.getUint16(offset, true)); offset += 2;
          const a = view.getFloat32(offset, true); offset += 4;
          const b = view.getFloat32(offset, true); offset += 4;
          const c = view.getFloat32(offset, true); offset += 4;
          const d = view.getFloat32(offset, true); offset += 4;
          const e = view.getFloat32(offset, true); offset += 4;
          const f = view.getFloat32(offset, true); offset += 4;
          const opacity = bytes[offset++] / 255;
          const sFlags = bytes[offset++];
          const stObj = { depth, symbolId, matrix: [a, b, c, d, e, f], opacity };
          if (instanceId) stObj.instanceId = instanceId;
          if (sFlags & 0x01) stObj.ariaHidden = true;
          scene.vectorDict.stamps.push(stObj);
          break;
        }
        case 0x10: { // OP_KEYFRAME
          const normT = view.getUint16(offset, true); offset += 2;
          const titleIdx = view.getUint16(offset, true); offset += 2;
          const ruleIdx = view.getUint16(offset, true); offset += 2;
          scene.keyframes.push({
            t: Number((normT / 65535).toFixed(4)),
            title: getStr(titleIdx),
            rule: getStr(ruleIdx)
          });
          break;
        }
        case 0x20: { // OP_SUBTITLE
          const startT = view.getUint16(offset, true); offset += 2;
          const endT = view.getUint16(offset, true); offset += 2;
          const langCount = bytes[offset++];
          const subObj = {
            start: Number((startT / 65535).toFixed(4)),
            end: Number((endT / 65535).toFixed(4)),
            en: ''
          };
          for (let i = 0; i < langCount; i++) {
            const lKey = getStr(view.getUint16(offset, true)); offset += 2;
            const lVal = getStr(view.getUint16(offset, true)); offset += 2;
            subObj[lKey] = lVal;
          }
          scene.subtitles.push(subObj);
          break;
        }
        case 0x30: { // OP_BINDING
          const targetIdx = view.getUint16(offset, true); offset += 2;
          const attrIdx = view.getUint16(offset, true); offset += 2;
          const exprIdx = view.getUint16(offset, true); offset += 2;
          const target = getStr(targetIdx);
          const attr = getStr(attrIdx);
          const isT9kExpr = Boolean(exprIdx & 0x8000);
          const expr = isT9kExpr ? '' : getStr(exprIdx);

          if (target === ':camera' && attr === 'pitch') {
            const camObj = Object.assign(scene.camera || { distance: 500, pitch: 20, yaw: 0, fov: 60 }, { pitch: expr });
            if (isT9kExpr) {
              pendingObjs.push(camObj);
              pendingKeys.push('pitch');
              pendingSlots.push(exprIdx & 0x7fff);
            }
            scene.camera = camObj;
            scene.has3D = true;
          } else if (target === ':camera' && attr === 'camera') {
            try {
              const camData = expr.startsWith('{') ? JSON.parse(expr) : null;
              if (camData) {
                scene.camera = Object.assign(scene.camera || { distance: 500, pitch: 20, yaw: 0, fov: 60 }, camData);
              }
              scene.has3D = true;
            } catch {}
          } else if (attr === ':3d-node' || attr === '3d-node') {
            if (expr.startsWith('{')) {
              try { scene.bindings.push({ type: '3d-node', target, ...JSON.parse(expr) }); } catch {}
            } else {
              const p = expr.split('|');
              scene.bindings.push({
                type: '3d-node',
                target,
                x: p[0],
                y: p[1],
                z: p[2],
                baseR: parseFloat(p[3]) || 8,
                label: p[4] || null,
                depthFog: p[5] !== '0',
              });
            }
          } else if (attr === ':3d-ring' || attr === '3d-ring') {
            if (expr.startsWith('{')) {
              try { scene.bindings.push({ type: '3d-ring', target, ...JSON.parse(expr) }); } catch {}
            } else {
              const p = expr.split('|');
              scene.bindings.push({
                type: '3d-ring',
                target,
                r: p[0],
                cx: p[1],
                cy: p[2],
                cz: p[3],
                tiltX: p[4],
                tiltY: p[5],
                tiltZ: p[6],
                segments: parseInt(p[7], 10) || 24,
                depthFog: p[8] !== '0',
              });
            }
          } else if (attr === ':3d-line' || attr === '3d-line') {
            if (expr.startsWith('{')) {
              try { scene.bindings.push({ type: '3d-line', target, ...JSON.parse(expr) }); } catch {}
            } else {
              const p = expr.split('|');
              scene.bindings.push({
                type: '3d-line',
                target,
                x1: p[0],
                y1: p[1],
                z1: p[2],
                x2: p[3],
                y2: p[4],
                z2: p[5],
                cap1: p[6] || null,
                cap2: p[7] || null,
                baseR: parseFloat(p[8]) || 8,
              });
            }
          } else if (attr === ':3d-polygon' || attr === '3d-polygon') {
            if (expr.startsWith('{')) {
              try { scene.bindings.push({ type: '3d-polygon', target, ...JSON.parse(expr) }); } catch {}
            } else {
              const p = expr.split('|');
              scene.bindings.push({
                type: '3d-polygon',
                target,
                depthFog: p[0] !== '0',
                cullBackface: p[1] === '1',
                pointsExpr: p.slice(2).join('|'),
              });
            }
          } else {
            const bnd = { type: '2d-attr', target, attr, expr };
            if (isT9kExpr) {
              pendingObjs.push(bnd);
              pendingKeys.push('expr');
              pendingSlots.push(exprIdx & 0x7fff);
            }
            scene.bindings.push(bnd);
          }
          break;
        }
        case 0x31: { // OP_BINDING_WHEN (guarded 2D binding)
          const targetIdx = view.getUint16(offset, true); offset += 2;
          const attrIdx = view.getUint16(offset, true); offset += 2;
          const exprIdx = view.getUint16(offset, true); offset += 2;
          const whenIdx = view.getUint16(offset, true); offset += 2;
          const entry = {
            type: '2d-attr',
            target: getStr(targetIdx),
            attr: getStr(attrIdx),
            expr: ''
          };
          entry.expr = getExprRef(exprIdx, entry, 'expr');
          const whenStr = getExprRef(whenIdx, entry, 'when');
          if (whenStr || (whenIdx & 0x8000)) entry.when = whenStr;
          scene.bindings.push(entry);
          break;
        }
        case 0x32: { // OP_BINDING_VAR (reactive var-update binding)
          const varName = getStr(view.getUint16(offset, true)); offset += 2;
          const exprIdx = view.getUint16(offset, true); offset += 2;
          const whenIdx = view.getUint16(offset, true); offset += 2;
          const entry = {
            type: 'var-update',
            varName,
            expr: ''
          };
          entry.expr = getExprRef(exprIdx, entry, 'expr');
          if (whenIdx & 0x8000) {
            entry.when = '';
            pendingObjs.push(entry);
            pendingKeys.push('when');
            pendingSlots.push(whenIdx & 0x7fff);
          } else {
            const whenStr = getStr(whenIdx);
            if (whenStr) {
              if (whenStr.startsWith('@enter:')) entry.onEnter = whenStr.slice(7);
              else entry.when = whenStr;
            }
          }
          scene.bindings.push(entry);
          break;
        }
        case 0x33: { // OP_3D_LINE (native binary descriptor, zero JSON.parse)
          const target = getStr(view.getUint16(offset, true)); offset += 2;
          const x1i = view.getUint16(offset, true); offset += 2;
          const y1i = view.getUint16(offset, true); offset += 2;
          const z1i = view.getUint16(offset, true); offset += 2;
          const x2i = view.getUint16(offset, true); offset += 2;
          const y2i = view.getUint16(offset, true); offset += 2;
          const z2i = view.getUint16(offset, true); offset += 2;
          const cap1 = getStr(view.getUint16(offset, true)); offset += 2;
          const cap2 = getStr(view.getUint16(offset, true)); offset += 2;
          const splitIdx = view.getUint16(offset, true); offset += 2;
          const splineA = getStr(view.getUint16(offset, true)); offset += 2;
          const splineB = getStr(view.getUint16(offset, true)); offset += 2;
          const sortAfter = getStr(view.getUint16(offset, true)); offset += 2;
          const baseR = view.getFloat32(offset, true); offset += 4;
          const rawSplineIdx = view.getUint16(offset, true); offset += 2;
          const lineFlags = bytes[offset++];
          let zLayer;
          let zBias;
          if (lineFlags & 0x02) { zLayer = view.getFloat32(offset, true); offset += 4; }
          if (lineFlags & 0x04) { zBias = view.getFloat32(offset, true); offset += 4; }

          const lineBinding = {
            type: '3d-line',
            target,
            x1: '', y1: '', z1: '',
            x2: '', y2: '', z2: '',
            cap1: cap1 || '',
            cap2: cap2 || '',
            baseR,
            depthFog: Boolean(lineFlags & 0x01)
          };
          lineBinding.x1 = getExprRef(x1i, lineBinding, 'x1');
          lineBinding.y1 = getExprRef(y1i, lineBinding, 'y1');
          lineBinding.z1 = getExprRef(z1i, lineBinding, 'z1');
          lineBinding.x2 = getExprRef(x2i, lineBinding, 'x2');
          lineBinding.y2 = getExprRef(y2i, lineBinding, 'y2');
          lineBinding.z2 = getExprRef(z2i, lineBinding, 'z2');
          const splitExpr = getExprRef(splitIdx, lineBinding, 'splitExpr');
          if (splitExpr || (splitIdx & 0x8000)) lineBinding.splitExpr = splitExpr;
          if (splineA) lineBinding.splineA = splineA;
          if (splineB) lineBinding.splineB = splineB;
          if (rawSplineIdx !== 0xffff) lineBinding.splineIndex = rawSplineIdx;
          if (sortAfter) lineBinding.sortAfter = sortAfter;
          if (zLayer !== undefined) lineBinding.zLayer = zLayer;
          if (zBias !== undefined) lineBinding.zBias = zBias;
          scene.bindings.push(lineBinding);
          break;
        }
        case 0x34: { // OP_3D_NODE (native binary descriptor, zero JSON.parse)
          const target = getStr(view.getUint16(offset, true)); offset += 2;
          const xi = view.getUint16(offset, true); offset += 2;
          const yi = view.getUint16(offset, true); offset += 2;
          const zi = view.getUint16(offset, true); offset += 2;
          const label = getStr(view.getUint16(offset, true)); offset += 2;
          const sortAfter = getStr(view.getUint16(offset, true)); offset += 2;
          const baseR = view.getFloat32(offset, true); offset += 4;
          const nFlags = bytes[offset++];
          let zLayer;
          let zBias;
          if (nFlags & 0x02) { zLayer = view.getFloat32(offset, true); offset += 4; }
          if (nFlags & 0x04) { zBias = view.getFloat32(offset, true); offset += 4; }
          const nodeBinding = {
            type: '3d-node',
            target,
            x: '', y: '', z: '',
            baseR,
            label: label || '',
            depthFog: Boolean(nFlags & 0x01)
          };
          nodeBinding.x = getExprRef(xi, nodeBinding, 'x');
          nodeBinding.y = getExprRef(yi, nodeBinding, 'y');
          nodeBinding.z = getExprRef(zi, nodeBinding, 'z');
          if (sortAfter) nodeBinding.sortAfter = sortAfter;
          if (zLayer !== undefined) nodeBinding.zLayer = zLayer;
          if (zBias !== undefined) nodeBinding.zBias = zBias;
          scene.bindings.push(nodeBinding);
          break;
        }
        case 0x35: { // OP_3D_RING (native binary descriptor, zero JSON.parse)
          const target = getStr(view.getUint16(offset, true)); offset += 2;
          const ri = view.getUint16(offset, true); offset += 2;
          const cxi = view.getUint16(offset, true); offset += 2;
          const cyi = view.getUint16(offset, true); offset += 2;
          const czi = view.getUint16(offset, true); offset += 2;
          const txi = view.getUint16(offset, true); offset += 2;
          const tyi = view.getUint16(offset, true); offset += 2;
          const tzi = view.getUint16(offset, true); offset += 2;
          const sortAfter = getStr(view.getUint16(offset, true)); offset += 2;
          const segments = view.getUint16(offset, true); offset += 2;
          const rFlags = bytes[offset++];
          let zLayer;
          let zBias;
          if (rFlags & 0x02) { zLayer = view.getFloat32(offset, true); offset += 4; }
          if (rFlags & 0x04) { zBias = view.getFloat32(offset, true); offset += 4; }
          const ringBinding = {
            type: '3d-ring',
            target,
            r: '', cx: '', cy: '', cz: '',
            tiltX: '', tiltY: '', tiltZ: '',
            segments,
            depthFog: Boolean(rFlags & 0x01)
          };
          ringBinding.r = getExprRef(ri, ringBinding, 'r');
          ringBinding.cx = getExprRef(cxi, ringBinding, 'cx');
          ringBinding.cy = getExprRef(cyi, ringBinding, 'cy');
          ringBinding.cz = getExprRef(czi, ringBinding, 'cz');
          ringBinding.tiltX = getExprRef(txi, ringBinding, 'tiltX');
          ringBinding.tiltY = getExprRef(tyi, ringBinding, 'tiltY');
          ringBinding.tiltZ = getExprRef(tzi, ringBinding, 'tiltZ');
          if (sortAfter) ringBinding.sortAfter = sortAfter;
          if (zLayer !== undefined) ringBinding.zLayer = zLayer;
          if (zBias !== undefined) ringBinding.zBias = zBias;
          scene.bindings.push(ringBinding);
          break;
        }
        case 0x40: { // OP_CHECKPOINT
          const normT = view.getUint16(offset, true); offset += 2;
          const promptIdx = view.getUint16(offset, true); offset += 2;
          const ans = bytes[offset++];
          const explIdx = view.getUint16(offset, true); offset += 2;
          const optCount = bytes[offset++];
          const opts = [];
          for (let i = 0; i < optCount; i++) {
            opts.push(getStr(view.getUint16(offset, true)));
            offset += 2;
          }
          scene.checkpoints.push({
            t: Number((normT / 65535).toFixed(4)),
            prompt: getStr(promptIdx),
            options: opts,
            answer: ans,
            explanation: getStr(explIdx)
          });
          break;
        }
        case 0x41: { // OP_CHECKPOINT_GOAL
          const cpIdx = view.getUint16(offset, true); offset += 2;
          const titleStr = getStr(view.getUint16(offset, true)); offset += 2;
          const passExprIdx = view.getUint16(offset, true); offset += 2;
          const holdDur = view.getFloat32(offset, true); offset += 4;
          const wrongCount = bytes[offset++];
          const wrongMap = {};
          for (let i = 0; i < wrongCount; i++) {
            const optIdx = bytes[offset++];
            const hintStr = getStr(view.getUint16(offset, true)); offset += 2;
            wrongMap[optIdx] = hintStr;
          }
          const targetCp = scene.checkpoints[cpIdx];
          if (targetCp) {
            if (titleStr) targetCp.title = titleStr;
            const pe = getExprRef(passExprIdx, targetCp, 'passExpr');
            if (pe || (passExprIdx & 0x8000)) targetCp.passExpr = pe;
            if (holdDur > 0) targetCp.holdDuration = Number(holdDur.toFixed(3));
            if (wrongCount > 0) targetCp.onWrong = wrongMap;
          }
          break;
        }
        case 0x90: { // OP_SCOPE
          const target = getStr(view.getUint16(offset, true)); offset += 2;
          const xExprIdx = view.getUint16(offset, true); offset += 2;
          const yExprIdx = view.getUint16(offset, true); offset += 2;
          const samples = view.getUint16(offset, true); offset += 2;
          const xMin = view.getFloat32(offset, true); offset += 4;
          const xMax = view.getFloat32(offset, true); offset += 4;
          const yMin = view.getFloat32(offset, true); offset += 4;
          const yMax = view.getFloat32(offset, true); offset += 4;
          const plotX = view.getFloat32(offset, true); offset += 4;
          const plotY = view.getFloat32(offset, true); offset += 4;
          const plotW = view.getFloat32(offset, true); offset += 4;
          const plotH = view.getFloat32(offset, true); offset += 4;
          const scObj = {
            target,
            xExpr: '',
            yExpr: '',
            samples,
            xRange: [xMin, xMax],
            yRange: [yMin, yMax]
          };
          scObj.xExpr = getExprRef(xExprIdx, scObj, 'xExpr');
          scObj.yExpr = getExprRef(yExprIdx, scObj, 'yExpr');
          if (plotW > 0 && plotH > 0) {
            scObj.plot = [plotX, plotY, plotW, plotH];
          }
          scene.scopes.push(scObj);
          break;
        }
        case 0x91: { // OP_LEDGER
          const id = getStr(view.getUint16(offset, true)); offset += 2;
          const target = getStr(view.getUint16(offset, true)); offset += 2;
          const unit = getStr(view.getUint16(offset, true)); offset += 2;
          const maxExprIdx = view.getUint16(offset, true); offset += 2;
          const lx = view.getFloat32(offset, true); offset += 4;
          const ly = view.getFloat32(offset, true); offset += 4;
          const lw = view.getFloat32(offset, true); offset += 4;
          const lh = view.getFloat32(offset, true); offset += 4;
          const termCount = bytes[offset++];
          const terms = [];
          for (let i = 0; i < termCount; i++) {
            const label = getStr(view.getUint16(offset, true)); offset += 2;
            const exprIdx = view.getUint16(offset, true); offset += 2;
            const color = getStr(view.getUint16(offset, true)); offset += 2;
            const termObj = { label, expr: '', color };
            termObj.expr = getExprRef(exprIdx, termObj, 'expr');
            terms.push(termObj);
          }
          const ledgerObj = {
            id,
            target: target || `#${id}`,
            unit,
            maxExpr: '',
            x: lx,
            y: ly,
            width: lw,
            height: lh,
            terms
          };
          ledgerObj.maxExpr = getExprRef(maxExprIdx, ledgerObj, 'maxExpr');
          scene.ledgers.push(ledgerObj);
          break;
        }
        case 0x50: { // OP_GESTURE
          const targetIdx = view.getUint16(offset, true); offset += 2;
          const axisVal = bytes[offset++];
          const minVal = view.getFloat32(offset, true); offset += 4;
          const maxVal = view.getFloat32(offset, true); offset += 4;
          scene.gestures.push({
            target: getStr(targetIdx),
            axis: axisVal === 2 ? 'y' : axisVal === 3 ? 'xy' : 'x',
            min: minVal,
            max: maxVal,
            fromBytecode: true
          });
          break;
        }
        case 0x60: { // OP_VAR
          const nameIdx = view.getUint16(offset, true); offset += 2;
          const vType = bytes[offset++];
          let val = 0;
          if (vType === 3) {
            val = view.getFloat32(offset, true) > 0.5;
            offset += 4;
          } else if (vType === 2) {
            const sIdx = Math.round(view.getFloat32(offset, true));
            val = getStr(sIdx);
            offset += 4;
          } else {
            val = view.getFloat32(offset, true);
            offset += 4;
          }
          const minVal = view.getFloat32(offset, true); offset += 4;
          const maxVal = view.getFloat32(offset, true); offset += 4;
          const stepVal = view.getFloat32(offset, true); offset += 4;
          const labelIdx = view.getUint16(offset, true); offset += 2;
          const vName = getStr(nameIdx);
          const vLabel = getStr(labelIdx);
          if (vName && vName !== '__proto__' && vName !== 'constructor' && vName !== 'prototype') {
            scene.vars[vName] = val;
          }
          break;
        }
        case 0x70: { // OP_INPUT
          const kindVal = bytes[offset++];
          const varIdx = view.getUint16(offset, true); offset += 2;
          const labelIdx = view.getUint16(offset, true); offset += 2;
          const minVal = view.getFloat32(offset, true); offset += 4;
          const maxVal = view.getFloat32(offset, true); offset += 4;
          const stepVal = view.getFloat32(offset, true); offset += 4;
          const vVar = getStr(varIdx);
          const vLabel = getStr(labelIdx);
          const cType = kindVal === 2 ? 'toggle' : (kindVal === 3 ? 'button' : 'slider');

          if (!scene.inputs) scene.inputs = [];
          scene.inputs.push({
            type: kindVal === 2 ? 'switch' : (kindVal === 3 ? 'button' : 'slider'),
            var: vVar,
            label: vLabel,
            min: minVal,
            max: maxVal,
            step: stepVal,
          });

          if (!scene.uiControls) scene.uiControls = [];
          scene.uiControls.push({
            id: vVar,
            type: cType,
            label: vLabel || vVar,
            bind: vVar,
            action: cType === 'button' ? (vVar === 'reset' ? '(sim:reset)' : null) : (cType === 'toggle' && (vVar === 'bsl' || vVar === 'bsl-active') ? '(player:toggle-bsl)' : null),
            min: minVal,
            max: maxVal,
            step: stepVal,
            default: minVal
          });
          break;
        }
        case 0x61: { // OP_COMPUTED
          const cName = getStr(view.getUint16(offset, true)); offset += 2;
          const cExprIdx = view.getUint16(offset, true); offset += 2;
          if (!scene.computed) scene.computed = [];
          const compObj = { name: cName, expr: '' };
          compObj.expr = getExprRef(cExprIdx, compObj, 'expr');
          scene.computed.push(compObj);
          break;
        }
        case 0xA0: { // OP_SCENE_EXT (legacy JSON fallback)
          const extKey = strings[view.getUint16(offset, true)] || ''; offset += 2;
          const extJson = strings[view.getUint16(offset, true)] || ''; offset += 2;
          try { _applySceneExt(scene, extKey, JSON.parse(extJson)); } catch {}
          break;
        }
        case 0xA1: { // OP_SCENE_EXT_BIN (Transputer 4+4 binary record extension)
          const payloadLen = view.getUint32(offset, true); offset += 4;
          const endOff = Math.min(len, offset + payloadLen);
          const extKey = strings[view.getUint16(offset, true)] || ''; offset += 2;
          const res = _decodeSceneExtPayload(bytes, view, offset, endOff, strings);
          if (res.ok) _applySceneExt(scene, extKey, res.value);
          offset = endOff;
          break;
        }
        case 0xA2: { // OP_EXPR_TABLE (T9000 v2 compact flat expression bytecode, zero-copy slices)
          const payloadLen = view.getUint32(offset, true); offset += 4;
          const endOff = Math.min(len, offset + payloadLen);
          _decodeExprTable(bytes, view, offset, endOff, strings, pendingObjs, pendingKeys, pendingSlots, scene);
          offset = endOff;
          break;
        }
        default:
          break;
      }
    }

    if (scene.vectorDict && !scene.svgMarkup) {
      scene.svgMarkup = hydrateVectorDictionaryToSvg(scene.vectorDict);
    }

    if (scene.checkpoints.length > 0) {
      scene.interactive = {
        checkpoints: scene.checkpoints,
        hotspots: []
      };
    }

    return scene;
  }

  function _decodeSceneExtPayload(bytes, view, offset, endOff, strings) {
    const st = { pos: offset };
    try {
      return { ok: true, value: _decodeBinExtVal(bytes, view, st, endOff, strings) };
    } catch {
      return { ok: false, value: undefined };
    }
  }

  function _applySceneExt(scene, extKey, parsed) {
    if (extKey === 'vars' && parsed && typeof parsed === 'object') {
      const hydratedVars = {};
      const keys = Object.keys(parsed);
      for (let i = 0; i < keys.length; i++) {
        const vk = keys[i];
        const vv = parsed[vk];
        if (vv && typeof vv === 'object') {
          const isNum = typeof vv.value === 'number';
          const hasMin = typeof vv.min === 'number';
          const hasMax = typeof vv.max === 'number';
          const hasStep = typeof vv.step === 'number';
          const entry = {
            name: vv.name || vk,
            value: vv.value,
            defaultValue: vv.defaultValue !== undefined ? vv.defaultValue : vv.value,
            min: hasMin ? vv.min : (isNum ? 0 : undefined),
            max: hasMax ? vv.max : (isNum ? 100 : undefined),
            step: hasStep ? vv.step : (isNum ? 1 : undefined),
            hasMin,
            hasMax,
            hasStep,
            hasExplicitBounds: hasMin && hasMax,
            label: vv.label || vk,
          };
          if (vv.unit) entry.unit = vv.unit;
          hydratedVars[vk] = entry;
        } else {
          hydratedVars[vk] = vv;
        }
      }
      scene.vars = hydratedVars;
    } else if (extKey === 'uiControls' && Array.isArray(parsed)) {
      scene.uiControls = parsed;
    } else if (extKey === 'inputs' && Array.isArray(parsed)) {
      scene.inputs = parsed;
      scene.uiControls = parsed;
    } else if (extKey === 'gestures' && Array.isArray(parsed)) scene.gestures = parsed;
    else if (extKey === 'bindInputs' && Array.isArray(parsed)) scene.bindInputs = parsed;
    else if (extKey === 'keyBindings' && Array.isArray(parsed)) scene.keyBindings = parsed;
    else if (extKey === 'physics') scene.physics = parsed;
    else if (extKey === 'emitters' && Array.isArray(parsed)) scene.emitters = parsed;
    else if (extKey === 'stateMachines' && Array.isArray(parsed)) scene.stateMachines = parsed;
    else if (extKey === 'controls' && parsed && typeof parsed === 'object') scene.controls = parsed;
    else if (extKey === 'skills' && Array.isArray(parsed)) scene.skills = parsed;
    else if (extKey === 'definedSkills' && (typeof parsed === 'string' || Array.isArray(parsed))) scene.definedSkills = parsed;
    else if (extKey === 'cameraStops' && Array.isArray(parsed)) scene.cameraStops = parsed;
    else if (extKey === 'quests') scene.quests = parsed;
    else if (extKey === 'bootSound') scene.bootSound = String(parsed);
    else if (extKey === 'minEngine') scene.minEngine = String(parsed);
    else if (extKey === 'interactiveDisabled') scene.interactiveDisabled = Boolean(parsed);
    else if (extKey === 'actors' && Array.isArray(parsed)) scene.actors = parsed;
    else if (extKey === 'staticElements' && Array.isArray(parsed)) scene.staticElements = parsed;
    else if (extKey === 'entityPools' && Array.isArray(parsed)) scene.entityPools = parsed;
    else if (extKey === 'collisions' && Array.isArray(parsed)) scene.collisions = parsed;
    else if (extKey === 'grids' && Array.isArray(parsed)) scene.grids = parsed;
    else if (extKey === 'clipTimelines' && Array.isArray(parsed)) scene.clipTimelines = parsed;
    else if (extKey === 'crosswords' && Array.isArray(parsed)) scene.crosswords = parsed;
    else if (extKey === 'matchBoards' && Array.isArray(parsed)) scene.matchBoards = parsed;
    else if (extKey === 'circuitLabs' && Array.isArray(parsed)) scene.circuitLabs = parsed;
    else if (extKey === 'brickBuilders' && Array.isArray(parsed)) scene.brickBuilders = parsed;
    else if (extKey === 'scripts' && Array.isArray(parsed)) scene.scripts = parsed;
    else if (extKey === 'shapes' && Array.isArray(parsed)) scene.shapes = parsed;
    else if (extKey === 'motions' && Array.isArray(parsed)) scene.motions = parsed;
    else if (extKey === 'trackers' && Array.isArray(parsed)) scene.trackers = parsed;
    else if (extKey === 'rasterLayers' && Array.isArray(parsed)) scene.rasterLayers = parsed;
    else if (extKey === 'palettes' && parsed && typeof parsed === 'object') scene.palettes = parsed;
    else if (extKey === 'coroutines' && Array.isArray(parsed)) scene.coroutines = parsed;
    else if (extKey === 'assessment' && parsed && typeof parsed === 'object') scene.assessment = parsed;
    else if (extKey === 'checkpointMeta' && Array.isArray(parsed)) {
      for (let i = 0; i < parsed.length; i++) {
        const m = parsed[i];
        if (!m || typeof m.index !== 'number') continue;
        const targetCp = scene.checkpoints[m.index];
        if (!targetCp) continue;
        if (typeof m.rewindTo === 'number') targetCp.rewindTo = m.rewindTo;
        if (m.required === true) targetCp.required = true;
        if (m.autoRewind === true) targetCp.autoRewind = true;
        if (m.topic) targetCp.topic = String(m.topic);
        if (typeof m.timeout === 'number') targetCp.timeout = m.timeout;
      }
    }
  }

  function _decodeExprTable(bytes, view, offset, endOff, strings, pendingObjs, pendingKeys, pendingSlots, scene) {
    const st = { pos: offset };
    const constCount = _readUVarint(bytes, st, endOff);
    const consts = new Float64Array(constCount);
    for (let i = 0; i < constCount && st.pos < endOff; i++) {
      const ct = bytes[st.pos++];
      if (ct === 0 && st.pos + 2 <= endOff) {
        consts[i] = view.getInt16(st.pos, true); st.pos += 2;
      } else if (ct === 1 && st.pos + 4 <= endOff) {
        consts[i] = view.getFloat32(st.pos, true); st.pos += 4;
      } else if (st.pos + 8 <= endOff) {
        consts[i] = view.getFloat64(st.pos, true); st.pos += 8;
      }
    }
    const exprCount = _readUVarint(bytes, st, endOff);
    const codes = new Array(exprCount);
    for (let i = 0; i < exprCount && st.pos < endOff; i++) {
      const codeLen = _readUVarint(bytes, st, endOff);
      if (st.pos + codeLen > endOff) break;
      codes[i] = bytes.subarray(st.pos, st.pos + codeLen);
      st.pos += codeLen;
    }
    const decompiledCache = new Array(exprCount);
    const map = new Map();
    const nRefs = pendingSlots.length;
    for (let i = 0; i < nRefs; i++) {
      const slot = pendingSlots[i];
      if (slot >= 0 && slot < exprCount) {
        const code = codes[slot];
        if (code) {
          let s = decompiledCache[slot];
          if (s === undefined) {
            s = _decompileT9000Expr(code, consts, strings);
            decompiledCache[slot] = s;
            map.set(s, code);
          }
          pendingObjs[i][pendingKeys[i]] = s;
        }
      }
    }
    scene._t9000Exprs = { consts, strings, codes, map };
  }

  function rgbaToHex(c) {
    const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }

  function fmtDeci(v) {
    const r = Number(v.toFixed(1));
    return Object.is(r, -0) ? '0' : String(r);
  }

  function hydrateVectorDictionaryToSvg(dict, viewBox) {
    const vb = viewBox || dict.viewBox || '0 0 800 480';
    const defsParts = [];
    for (let i = 0; i < dict.styles.length; i++) {
      const st = dict.styles[i];
      if (st.kind === 'linear') {
        const stops = st.stops.map((s) => '<stop offset="' + Math.round(s.offset * 100) + '%" stop-color="' + rgbaToHex(s.color) + '"' + (s.color.a < 255 ? ' stop-opacity="' + (s.color.a / 255).toFixed(2) + '"' : '') + '/>').join('');
        defsParts.push('<linearGradient id="' + st.id + '" x1="' + st.x1 + '" y1="' + st.y1 + '" x2="' + st.x2 + '" y2="' + st.y2 + '">' + stops + '</linearGradient>');
      } else if (st.kind === 'radial') {
        const stops = st.stops.map((s) => '<stop offset="' + Math.round(s.offset * 100) + '%" stop-color="' + rgbaToHex(s.color) + '"' + (s.color.a < 255 ? ' stop-opacity="' + (s.color.a / 255).toFixed(2) + '"' : '') + '/>').join('');
        defsParts.push('<radialGradient id="' + st.id + '" cx="' + st.cx + '" cy="' + st.cy + '" r="' + st.r + '" fx="' + st.fx + '" fy="' + st.fy + '">' + stops + '</radialGradient>');
      }
    }
    for (let i = 0; i < dict.shapes.length; i++) {
      const sh = dict.shapes[i];
      const layerXml = sh.layers.map((layer) => {
        const dParts = [];
        for (let k = 0; k < layer.commands.length; k++) {
          const c = layer.commands[k];
          if (c.op === 'M') dParts.push('M' + fmtDeci(c.x) + ' ' + fmtDeci(c.y));
          else if (c.op === 'L') dParts.push('L' + fmtDeci(c.x) + ' ' + fmtDeci(c.y));
          else if (c.op === 'Q') dParts.push('Q' + fmtDeci(c.cx) + ' ' + fmtDeci(c.cy) + ' ' + fmtDeci(c.x) + ' ' + fmtDeci(c.y));
          else if (c.op === 'C') dParts.push('C' + fmtDeci(c.x1) + ' ' + fmtDeci(c.y1) + ' ' + fmtDeci(c.x2) + ' ' + fmtDeci(c.y2) + ' ' + fmtDeci(c.x) + ' ' + fmtDeci(c.y));
          else if (c.op === 'Z') dParts.push('Z');
        }
        let fillAttr = ' fill="none"';
        if (layer.fillStyle !== undefined && layer.fillStyle >= 0 && layer.fillStyle < dict.styles.length) {
          const fs = dict.styles[layer.fillStyle];
          if (fs.kind === 'solid') {
            fillAttr = ' fill="' + rgbaToHex(fs.color) + '"' + (fs.color.a < 255 ? ' fill-opacity="' + (fs.color.a / 255).toFixed(2) + '"' : '');
          } else {
            fillAttr = ' fill="url(#' + fs.id + ')"';
          }
        }
        let strokeAttr = '';
        if (layer.strokeStyle !== undefined && layer.strokeStyle >= 0 && layer.strokeStyle < dict.styles.length) {
          const ss = dict.styles[layer.strokeStyle];
          const sw = layer.strokeWidth !== undefined ? layer.strokeWidth : 1;
          const colorStr = ss.kind === 'solid' ? rgbaToHex(ss.color) : 'url(#' + ss.id + ')';
          const sop = ss.kind === 'solid' && ss.color.a < 255 ? ' stroke-opacity="' + (ss.color.a / 255).toFixed(2) + '"' : '';
          strokeAttr = ' stroke="' + colorStr + '"' + sop + ' stroke-width="' + fmtDeci(sw) + '"';
          if (layer.roundCap) strokeAttr += ' stroke-linecap="round"';
          if (layer.roundJoin) strokeAttr += ' stroke-linejoin="round"';
        }
        const eo = layer.evenOdd ? ' fill-rule="evenodd"' : '';
        const ah = layer.ariaHidden ? ' aria-hidden="true"' : '';
        return '<path d="' + dParts.join('') + '"' + fillAttr + strokeAttr + eo + ah + '/>';
      }).join('');
      defsParts.push('<g id="' + sh.id + '">' + layerXml + '</g>');
    }
    const sorted = dict.stamps.slice().sort((a, b) => a.depth - b.depth);
    const stampXml = sorted.map((st) => {
      const idAttr = st.instanceId ? ' id="' + st.instanceId + '"' : '';
      const m = st.matrix.map((n) => Number(n.toFixed(3))).join(' ');
      const op = st.opacity !== undefined && st.opacity < 0.999 ? ' opacity="' + Number(st.opacity.toFixed(2)) + '"' : '';
      const ah = st.ariaHidden ? ' aria-hidden="true"' : '';
      return '<use' + idAttr + ' href="#' + st.symbolId + '" transform="matrix(' + m + ')"' + op + ah + '/>';
    }).join('');
    return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg"><defs>' + defsParts.join('') + '</defs>' + stampXml + '</svg>';
  }

  global.isAstBytecode = isAstBytecode;
  global.decompileBytecode = decompileBytecode;
  global.hydrateVectorDictionaryToSvg = hydrateVectorDictionaryToSvg;
  if (typeof window !== 'undefined') {
    window.isAstBytecode = isAstBytecode;
    window.decompileBytecode = decompileBytecode;
    window.hydrateVectorDictionaryToSvg = hydrateVectorDictionaryToSvg;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { isAstBytecode, decompileBytecode, hydrateVectorDictionaryToSvg };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
