/**
 * static/player/ast-avm2-data.js
 *
 * Pure-SVG AVM2 Data & Class Primitives: AS3Keyboard, AS3ClassDescriptor,
 * AVM2BudgetExceededError, AS3ByteArray + RFC 1950/1951 Zlib/Deflate,
 * E4X AS3XML / AS3XMLList, AS3SharedObject, AS3Vector, and keycode decoder.
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm().
 */
(function (global) {
  "use strict";

  const NS = global.__AST_AVM2__ || {};
  const {
    BaseDispatcher,
    clampNum,
    base64ToBytes,
    bytesToBase64,
  } = NS;

  const AS3Keyboard = Object.freeze({
    BACKSPACE: 8, TAB: 9, ENTER: 13, SHIFT: 16, CONTROL: 17, ESCAPE: 27, SPACE: 32,
    PAGE_UP: 33, PAGE_DOWN: 34, END: 35, HOME: 36,
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, DELETE: 46,
    NUMBER_0: 48, NUMBER_1: 49, NUMBER_2: 50, NUMBER_3: 51, NUMBER_4: 52,
    NUMBER_5: 53, NUMBER_6: 54, NUMBER_7: 55, NUMBER_8: 56, NUMBER_9: 57,
    A: 65, B: 66, C: 67, D: 68, E: 69, F: 70, G: 71, H: 72, I: 73, J: 74,
    K: 75, L: 76, M: 77, N: 78, O: 79, P: 80, Q: 81, R: 82, S: 83, T: 84,
    U: 85, V: 86, W: 87, X: 88, Y: 89, Z: 90,
  });

  // ---------------------------------------------------------------------------
  // 4. AS3 Class Descriptor & AVM2 Bytecode Execution Engine
  // ---------------------------------------------------------------------------
  let _classUidSeq = 0;

  class AS3ClassDescriptor {
    constructor(opts) {
      this._uid = ++_classUidSeq;
      this.qname = opts.qname;
      this.simpleName = opts.simpleName || opts.qname.split('.').pop();
      this.superClass = opts.superClass || null;
      this.interfaces = opts.interfaces || [];
      this.abc = opts.abc || null;
      this.instInfo = opts.instInfo || null;
      this.classInfo = opts.classInfo || null;
      this.nativeCtor = opts.nativeCtor || null;
      this.staticObj = opts.staticObj || {};
      if (this.staticObj && (typeof this.staticObj === 'object' || typeof this.staticObj === 'function')) {
        try {
          Object.defineProperty(this.staticObj, '_classDesc', {
            value: this,
            writable: true,
            configurable: true,
            enumerable: false,
          });
        } catch (_) {}
      }
      this.instanceTraits = new Map();
      this.privateTraits = new Map();
      this.staticTraits = new Map();
      this.instanceSlots = []; // 1-based slotId -> trait
      this.staticSlots = [];
      this.cinitDone = false;
      this.symbolCharId = opts.symbolCharId || 0;
      this.scopeChain = opts.scopeChain || [];
    }
    _privKey(name) {
      return `__p${this._uid}_${name}`;
    }
    toString() {
      return `[class ${this.simpleName || 'Object'}]`;
    }
  }

  class AVM2BudgetExceededError extends Error {
    constructor(limit) {
      super(`AVM2 instruction budget exceeded (${limit} ops)`);
      this.name = 'AVM2BudgetExceededError';
    }
  }

  // ---------------------------------------------------------------------------
  // 4b. Everyday AS3 Data & Offline Persistence APIs:
  //     flash.utils.Endian, flash.utils.ByteArray, flash.net.SharedObject,
  //     __AS3__.vec.Vector
  // ---------------------------------------------------------------------------
  const AS3Endian = {
    BIG_ENDIAN: 'bigEndian',
    LITTLE_ENDIAN: 'littleEndian',
  };

  const MAX_BYTEARRAY_BYTES = 32 * 1024 * 1024;

  function encodeUtf8Bytes(str) {
    const s = String(str == null ? '' : str);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function decodeUtf8Bytes(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      try { return new TextDecoder('utf-8').decode(bytes); } catch (_) {}
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  class AS3ByteArray {
    constructor() {
      this._buf = new Uint8Array(64);
      this._len = 0;
      this._pos = 0;
      this._endian = AS3Endian.BIG_ENDIAN;
      this.objectEncoding = 3;
    }
    get endian() { return this._endian; }
    set endian(v) { this._endian = v === AS3Endian.LITTLE_ENDIAN ? AS3Endian.LITTLE_ENDIAN : AS3Endian.BIG_ENDIAN; }
    get position() { return this._pos; }
    set position(v) { this._pos = Math.max(0, Math.min(MAX_BYTEARRAY_BYTES, Number(v) >>> 0)); }
    get length() { return this._len; }
    set length(v) {
      const next = Math.max(0, Math.min(MAX_BYTEARRAY_BYTES, Number(v) >>> 0));
      if (next > this._buf.length) this._ensureCap(next);
      if (next < this._len) this._buf.fill(0, next, this._len);
      this._len = next;
      if (this._pos > this._len) this._pos = this._len;
    }
    get bytesAvailable() { return Math.max(0, this._len - this._pos); }
    _isLE() { return this._endian === AS3Endian.LITTLE_ENDIAN; }
    _ensureCap(needed) {
      if (needed > MAX_BYTEARRAY_BYTES) throw new RangeError('ByteArray exceeds 32 MB offline safety cap');
      if (needed <= this._buf.length) return;
      let cap = Math.max(64, this._buf.length);
      while (cap < needed) cap = Math.min(MAX_BYTEARRAY_BYTES, cap * 2);
      const next = new Uint8Array(cap);
      next.set(this._buf.subarray(0, this._len), 0);
      this._buf = next;
    }
    _advanceWrite(n) {
      this._pos += n;
      if (this._pos > this._len) this._len = this._pos;
    }
    clear() { this._len = 0; this._pos = 0; }
    writeByte(v) {
      this._ensureCap(this._pos + 1);
      this._buf[this._pos] = Number(v) & 0xff;
      this._advanceWrite(1);
    }
    writeBoolean(v) { this.writeByte(v ? 1 : 0); }
    writeShort(v) {
      this._ensureCap(this._pos + 2);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setInt16(this._pos, Number(v) | 0, this._isLE());
      this._advanceWrite(2);
    }
    writeInt(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setInt32(this._pos, Number(v) | 0, this._isLE());
      this._advanceWrite(4);
    }
    writeUnsignedInt(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setUint32(this._pos, Number(v) >>> 0, this._isLE());
      this._advanceWrite(4);
    }
    writeFloat(v) {
      this._ensureCap(this._pos + 4);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setFloat32(this._pos, Number(v) || 0, this._isLE());
      this._advanceWrite(4);
    }
    writeDouble(v) {
      this._ensureCap(this._pos + 8);
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      dv.setFloat64(this._pos, Number(v) || 0, this._isLE());
      this._advanceWrite(8);
    }
    writeUTFBytes(str) {
      const bytes = encodeUtf8Bytes(str);
      this._ensureCap(this._pos + bytes.length);
      this._buf.set(bytes, this._pos);
      this._advanceWrite(bytes.length);
    }
    writeUTF(str) {
      const bytes = encodeUtf8Bytes(str);
      this.writeShort(bytes.length & 0xffff);
      this._ensureCap(this._pos + bytes.length);
      this._buf.set(bytes, this._pos);
      this._advanceWrite(bytes.length);
    }
    writeBytes(src, offset, len) {
      if (!(src instanceof AS3ByteArray)) return;
      const off = Math.max(0, Number(offset) >>> 0);
      const avail = Math.max(0, src._len - off);
      const count = len && Number(len) > 0 ? Math.min(avail, Number(len) >>> 0) : avail;
      if (count <= 0) return;
      this._ensureCap(this._pos + count);
      this._buf.set(src._buf.subarray(off, off + count), this._pos);
      this._advanceWrite(count);
    }
    readUnsignedByte() {
      if (this._pos + 1 > this._len) return 0;
      return this._buf[this._pos++];
    }
    readByte() {
      const b = this.readUnsignedByte();
      return b & 0x80 ? b - 256 : b;
    }
    readBoolean() { return this.readUnsignedByte() !== 0; }
    readUnsignedShort() {
      if (this._pos + 2 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getUint16(this._pos, this._isLE());
      this._pos += 2;
      return v;
    }
    readShort() {
      if (this._pos + 2 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getInt16(this._pos, this._isLE());
      this._pos += 2;
      return v;
    }
    readInt() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getInt32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readUnsignedInt() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getUint32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readFloat() {
      if (this._pos + 4 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getFloat32(this._pos, this._isLE());
      this._pos += 4;
      return v;
    }
    readDouble() {
      if (this._pos + 8 > this._len) { this._pos = this._len; return 0; }
      const dv = new DataView(this._buf.buffer, this._buf.byteOffset);
      const v = dv.getFloat64(this._pos, this._isLE());
      this._pos += 8;
      return v;
    }
    readUTFBytes(len) {
      const count = Math.min(this.bytesAvailable, Math.max(0, Number(len) >>> 0));
      const slice = this._buf.subarray(this._pos, this._pos + count);
      this._pos += count;
      return decodeUtf8Bytes(slice);
    }
    readUTF() {
      const byteLen = this.readUnsignedShort();
      return this.readUTFBytes(byteLen);
    }
    readBytes(dest, offset, len) {
      if (!(dest instanceof AS3ByteArray)) return;
      const count = len && Number(len) > 0 ? Math.min(this.bytesAvailable, Number(len) >>> 0) : this.bytesAvailable;
      if (count <= 0) return;
      const off = Math.max(0, Number(offset) >>> 0);
      dest._ensureCap(off + count);
      dest._buf.set(this._buf.subarray(this._pos, this._pos + count), off);
      if (off + count > dest._len) dest._len = off + count;
      this._pos += count;
    }
    compress(algorithm) {
      const alg = String(algorithm || 'zlib').toLowerCase();
      const wrapZlib = alg !== 'deflate';
      const out = _deflateStoredBytes(this._buf, this._len, wrapZlib);
      this._buf = out;
      this._len = out.length;
      this._pos = out.length;
    }
    uncompress(algorithm) {
      const alg = String(algorithm || 'zlib').toLowerCase();
      const raw = alg === 'deflate';
      const out = _inflateDeflateBytes(this._buf, this._len, raw);
      this._buf = out;
      this._len = out.length;
      this._pos = 0;
    }
    deflate() { this.compress('deflate'); }
    inflate() { this.uncompress('deflate'); }
    writeObject(val) {
      if (this.objectEncoding === 0) {
        _amf0WriteValue(this, val, new Map());
      } else {
        _amf3WriteValue(this, val, { strings: new Map(), objects: new Map(), traits: new Map() });
      }
    }
    readObject() {
      if (this.objectEncoding === 0) {
        return _amf0ReadValue(this, []);
      }
      return _amf3ReadValue(this, { strings: [], objects: [], traits: [] });
    }
    toString() {
      return decodeUtf8Bytes(this._buf.subarray(0, this._len));
    }
  }

  // Lightspark-parity AMF3 & AMF0 serializer/deserializer for ByteArray.writeObject()/readObject()
  const AS3ObjectEncoding = Object.freeze({
    AMF0: 0,
    AMF3: 3,
    DEFAULT: 3,
  });

  function _amf3WriteU29(ba, v) {
    const u = Number(v) >>> 0;
    if (u < 0x80) {
      ba.writeByte(u);
    } else if (u < 0x4000) {
      ba.writeByte(((u >>> 7) & 0x7f) | 0x80);
      ba.writeByte(u & 0x7f);
    } else if (u < 0x200000) {
      ba.writeByte(((u >>> 14) & 0x7f) | 0x80);
      ba.writeByte(((u >>> 7) & 0x7f) | 0x80);
      ba.writeByte(u & 0x7f);
    } else {
      ba.writeByte(((u >>> 22) & 0x7f) | 0x80);
      ba.writeByte(((u >>> 15) & 0x7f) | 0x80);
      ba.writeByte(((u >>> 8) & 0x7f) | 0x80);
      ba.writeByte(u & 0xff);
    }
  }

  function _amf3ReadU29(ba) {
    let b = ba.readUnsignedByte();
    if (b < 0x80) return b;
    let res = (b & 0x7f) << 7;
    b = ba.readUnsignedByte();
    if (b < 0x80) return res | b;
    res = (res | (b & 0x7f)) << 7;
    b = ba.readUnsignedByte();
    if (b < 0x80) return res | b;
    res = (res | (b & 0x7f)) << 8;
    b = ba.readUnsignedByte();
    return (res | b) >>> 0;
  }

  function _amf3WriteString(ba, str, ctx) {
    const s = String(str);
    if (s.length === 0) {
      _amf3WriteU29(ba, 0x01);
      return;
    }
    if (ctx.strings.has(s)) {
      _amf3WriteU29(ba, (ctx.strings.get(s) << 1));
      return;
    }
    ctx.strings.set(s, ctx.strings.size);
    const bytes = encodeUtf8Bytes(s);
    _amf3WriteU29(ba, (bytes.length << 1) | 1);
    if (bytes.length > 0) {
      ba._ensureCap(ba._pos + bytes.length);
      ba._buf.set(bytes, ba._pos);
      ba._pos += bytes.length;
      if (ba._pos > ba._len) ba._len = ba._pos;
    }
  }

  function _amf3ReadString(ba, ctx) {
    const ref = _amf3ReadU29(ba);
    if ((ref & 1) === 0) {
      return ctx.strings[ref >>> 1] || '';
    }
    const len = ref >>> 1;
    if (len === 0) return '';
    const start = ba._pos;
    const end = Math.min(ba._len, start + len);
    ba._pos = end;
    const s = decodeUtf8Bytes(ba._buf.subarray(start, end));
    ctx.strings.push(s);
    return s;
  }

  function _amf3WriteDoubleBE(ba, num) {
    const prev = ba._endian;
    ba._endian = AS3Endian.BIG_ENDIAN;
    ba.writeDouble(num);
    ba._endian = prev;
  }

  function _amf3ReadDoubleBE(ba) {
    const prev = ba._endian;
    ba._endian = AS3Endian.BIG_ENDIAN;
    const v = ba.readDouble();
    ba._endian = prev;
    return v;
  }

  function _amf3WriteValue(ba, val, ctx) {
    if (val === undefined) { ba.writeByte(0x00); return; }
    if (val === null) { ba.writeByte(0x01); return; }
    if (val === false) { ba.writeByte(0x02); return; }
    if (val === true) { ba.writeByte(0x03); return; }
    if (typeof val === 'number') {
      if (Number.isInteger(val) && !Object.is(val, -0) && val >= -0x10000000 && val <= 0x0fffffff) {
        ba.writeByte(0x04);
        _amf3WriteU29(ba, val & 0x1fffffff);
      } else {
        ba.writeByte(0x05);
        _amf3WriteDoubleBE(ba, val);
      }
      return;
    }
    if (typeof val === 'string') {
      ba.writeByte(0x06);
      _amf3WriteString(ba, val, ctx);
      return;
    }
    if (val instanceof Date) {
      ba.writeByte(0x08);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      _amf3WriteU29(ba, 0x01);
      _amf3WriteDoubleBE(ba, val.getTime());
      return;
    }
    if (val instanceof AS3XML) {
      ba.writeByte(0x0b);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      const bytes = encodeUtf8Bytes(val.toXMLString());
      _amf3WriteU29(ba, (bytes.length << 1) | 1);
      ba._ensureCap(ba._pos + bytes.length);
      ba._buf.set(bytes, ba._pos);
      ba._pos += bytes.length;
      if (ba._pos > ba._len) ba._len = ba._pos;
      return;
    }
    if (val instanceof AS3ByteArray) {
      ba.writeByte(0x0c);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      _amf3WriteU29(ba, (val._len << 1) | 1);
      if (val._len > 0) {
        ba._ensureCap(ba._pos + val._len);
        ba._buf.set(val._buf.subarray(0, val._len), ba._pos);
        ba._pos += val._len;
        if (ba._pos > ba._len) ba._len = ba._pos;
      }
      return;
    }
    if (val instanceof AS3Vector) {
      const et = val._elemType || '*';
      const marker = et === 'int' ? 0x0d : (et === 'uint' ? 0x0e : (et === 'Number' ? 0x0f : 0x10));
      ba.writeByte(marker);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      _amf3WriteU29(ba, (val._items.length << 1) | 1);
      ba.writeByte(val._fixed ? 1 : 0);
      const prevEndian = ba._endian;
      ba._endian = AS3Endian.BIG_ENDIAN;
      if (marker === 0x0d) {
        for (let i = 0; i < val._items.length; i++) ba.writeInt(val._items[i]);
      } else if (marker === 0x0e) {
        for (let i = 0; i < val._items.length; i++) ba.writeUnsignedInt(val._items[i]);
      } else if (marker === 0x0f) {
        for (let i = 0; i < val._items.length; i++) ba.writeDouble(val._items[i]);
      } else {
        ba._endian = prevEndian;
        _amf3WriteString(ba, et === '*' ? '' : et, ctx);
        for (let i = 0; i < val._items.length; i++) _amf3WriteValue(ba, val._items[i], ctx);
        return;
      }
      ba._endian = prevEndian;
      return;
    }
    if (val instanceof Map) {
      ba.writeByte(0x11);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      _amf3WriteU29(ba, (val.size << 1) | 1);
      ba.writeByte(val._weakKeys ? 1 : 0);
      val.forEach((v, k) => {
        _amf3WriteValue(ba, k, ctx);
        _amf3WriteValue(ba, v, ctx);
      });
      return;
    }
    if (Array.isArray(val)) {
      ba.writeByte(0x09);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      const denseLen = val.length;
      _amf3WriteU29(ba, (denseLen << 1) | 1);
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const idx = Number(k);
        if (Number.isInteger(idx) && idx >= 0 && idx < denseLen && String(idx) === k) continue;
        _amf3WriteString(ba, k, ctx);
        _amf3WriteValue(ba, val[k], ctx);
      }
      _amf3WriteString(ba, '', ctx);
      for (let i = 0; i < denseLen; i++) {
        _amf3WriteValue(ba, val[i], ctx);
      }
      return;
    }
    if (typeof val === 'object') {
      ba.writeByte(0x0a);
      if (ctx.objects.has(val)) { _amf3WriteU29(ba, ctx.objects.get(val) << 1); return; }
      ctx.objects.set(val, ctx.objects.size);
      // Dynamic anonymous object traits: inline object (1) | inline traits (2) | dynamic (8) = 0x0b
      _amf3WriteU29(ba, 0x0b);
      _amf3WriteString(ba, '', ctx);
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.startsWith('_as3') || k.startsWith('__') || typeof val[k] === 'function') continue;
        _amf3WriteString(ba, k, ctx);
        _amf3WriteValue(ba, val[k], ctx);
      }
      _amf3WriteString(ba, '', ctx);
      return;
    }
    ba.writeByte(0x00);
  }

  function _amf3ReadValue(ba, ctx) {
    if (ba._pos >= ba._len) return undefined;
    const marker = ba.readUnsignedByte();
    switch (marker) {
      case 0x00: return undefined;
      case 0x01: return null;
      case 0x02: return false;
      case 0x03: return true;
      case 0x04: {
        const u = _amf3ReadU29(ba);
        return (u & 0x10000000) ? (u | 0xe0000000) : u;
      }
      case 0x05: return _amf3ReadDoubleBE(ba);
      case 0x06: return _amf3ReadString(ba, ctx);
      case 0x07:
      case 0x0b: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const len = ref >>> 1;
        const start = ba._pos;
        const end = Math.min(ba._len, start + len);
        ba._pos = end;
        const xml = new AS3XML(decodeUtf8Bytes(ba._buf.subarray(start, end)));
        ctx.objects.push(xml);
        return xml;
      }
      case 0x08: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const d = new Date(_amf3ReadDoubleBE(ba));
        ctx.objects.push(d);
        return d;
      }
      case 0x09: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const denseLen = ref >>> 1;
        const arr = new Array(denseLen);
        ctx.objects.push(arr);
        while (ba._pos < ba._len) {
          const k = _amf3ReadString(ba, ctx);
          if (!k) break;
          arr[k] = _amf3ReadValue(ba, ctx);
        }
        for (let i = 0; i < denseLen; i++) {
          arr[i] = _amf3ReadValue(ba, ctx);
        }
        return arr;
      }
      case 0x0a: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        let trait;
        if ((ref & 2) === 0) {
          trait = ctx.traits[ref >>> 2] || { className: '', dynamic: true, sealed: [] };
        } else {
          const externalizable = Boolean(ref & 4);
          const dynamic = Boolean(ref & 8);
          const count = ref >>> 4;
          const className = _amf3ReadString(ba, ctx);
          const sealed = [];
          for (let i = 0; i < count; i++) sealed.push(_amf3ReadString(ba, ctx));
          trait = { className, externalizable, dynamic, sealed };
          ctx.traits.push(trait);
        }
        const obj = {};
        ctx.objects.push(obj);
        for (let i = 0; i < trait.sealed.length; i++) {
          obj[trait.sealed[i]] = _amf3ReadValue(ba, ctx);
        }
        if (trait.dynamic) {
          while (ba._pos < ba._len) {
            const k = _amf3ReadString(ba, ctx);
            if (!k) break;
            obj[k] = _amf3ReadValue(ba, ctx);
          }
        }
        return obj;
      }
      case 0x0c: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const len = ref >>> 1;
        const out = new AS3ByteArray();
        const start = ba._pos;
        const end = Math.min(ba._len, start + len);
        ba._pos = end;
        out._ensureCap(end - start);
        out._buf.set(ba._buf.subarray(start, end), 0);
        out._len = end - start;
        ctx.objects.push(out);
        return out;
      }
      case 0x0d:
      case 0x0e:
      case 0x0f:
      case 0x10: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const len = ref >>> 1;
        const fixed = Boolean(ba.readUnsignedByte());
        const elemType = marker === 0x0d ? 'int' : (marker === 0x0e ? 'uint' : (marker === 0x0f ? 'Number' : (_amf3ReadString(ba, ctx) || '*')));
        const vec = new AS3Vector(0, false, elemType);
        ctx.objects.push(vec);
        const prevEndian = ba._endian;
        ba._endian = AS3Endian.BIG_ENDIAN;
        for (let i = 0; i < len; i++) {
          if (marker === 0x0d) vec._items.push(ba.readInt());
          else if (marker === 0x0e) vec._items.push(ba.readUnsignedInt());
          else if (marker === 0x0f) vec._items.push(ba.readDouble());
          else {
            ba._endian = prevEndian;
            vec._items.push(_amf3ReadValue(ba, ctx));
            ba._endian = AS3Endian.BIG_ENDIAN;
          }
        }
        ba._endian = prevEndian;
        vec._fixed = fixed;
        return vec;
      }
      case 0x11: {
        const ref = _amf3ReadU29(ba);
        if ((ref & 1) === 0) return ctx.objects[ref >>> 1];
        const count = ref >>> 1;
        const weak = Boolean(ba.readUnsignedByte());
        const dict = new AS3Dictionary(weak);
        ctx.objects.push(dict);
        for (let i = 0; i < count; i++) {
          const k = _amf3ReadValue(ba, ctx);
          const v = _amf3ReadValue(ba, ctx);
          dict.set(k, v);
        }
        return dict;
      }
      default:
        return undefined;
    }
  }

  function _amf0WriteValue(ba, val, seen) {
    const prev = ba._endian;
    ba._endian = AS3Endian.BIG_ENDIAN;
    if (val === undefined) { ba.writeByte(0x06); ba._endian = prev; return; }
    if (val === null) { ba.writeByte(0x05); ba._endian = prev; return; }
    if (typeof val === 'boolean') { ba.writeByte(0x01); ba.writeByte(val ? 1 : 0); ba._endian = prev; return; }
    if (typeof val === 'number') { ba.writeByte(0x00); ba.writeDouble(val); ba._endian = prev; return; }
    if (typeof val === 'string') {
      const bytes = encodeUtf8Bytes(val);
      if (bytes.length < 65536) {
        ba.writeByte(0x02);
        ba.writeShort(bytes.length);
      } else {
        ba.writeByte(0x0c);
        ba.writeUnsignedInt(bytes.length);
      }
      ba._ensureCap(ba._pos + bytes.length);
      ba._buf.set(bytes, ba._pos);
      ba._pos += bytes.length;
      if (ba._pos > ba._len) ba._len = ba._pos;
      ba._endian = prev;
      return;
    }
    if (val instanceof Date) {
      ba.writeByte(0x0b);
      ba.writeDouble(val.getTime());
      ba.writeShort(0);
      ba._endian = prev;
      return;
    }
    if (typeof val === 'object') {
      if (seen.has(val)) {
        ba.writeByte(0x07);
        ba.writeShort(seen.get(val));
        ba._endian = prev;
        return;
      }
      seen.set(val, seen.size);
      if (Array.isArray(val)) {
        ba.writeByte(0x0a);
        ba.writeUnsignedInt(val.length);
        for (let i = 0; i < val.length; i++) _amf0WriteValue(ba, val[i], seen);
      } else {
        ba.writeByte(0x03);
        const keys = Object.keys(val);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          if (k.startsWith('_as3') || k.startsWith('__') || typeof val[k] === 'function') continue;
          const kb = encodeUtf8Bytes(k);
          ba.writeShort(kb.length);
          ba._ensureCap(ba._pos + kb.length);
          ba._buf.set(kb, ba._pos);
          ba._pos += kb.length;
          if (ba._pos > ba._len) ba._len = ba._pos;
          _amf0WriteValue(ba, val[k], seen);
        }
        ba.writeShort(0);
        ba.writeByte(0x09);
      }
      ba._endian = prev;
      return;
    }
    ba.writeByte(0x06);
    ba._endian = prev;
  }

  function _amf0ReadValue(ba, refs) {
    if (ba._pos >= ba._len) return undefined;
    const prev = ba._endian;
    ba._endian = AS3Endian.BIG_ENDIAN;
    const marker = ba.readUnsignedByte();
    let res;
    switch (marker) {
      case 0x00: res = ba.readDouble(); break;
      case 0x01: res = Boolean(ba.readUnsignedByte()); break;
      case 0x02: {
        const len = ba.readUnsignedShort();
        const start = ba._pos;
        const end = Math.min(ba._len, start + len);
        ba._pos = end;
        res = decodeUtf8Bytes(ba._buf.subarray(start, end));
        break;
      }
      case 0x03: {
        const obj = {};
        refs.push(obj);
        while (ba._pos < ba._len) {
          const klen = ba.readUnsignedShort();
          if (klen === 0 && ba._pos < ba._len && ba._buf[ba._pos] === 0x09) {
            ba._pos++;
            break;
          }
          const start = ba._pos;
          const end = Math.min(ba._len, start + klen);
          ba._pos = end;
          const k = decodeUtf8Bytes(ba._buf.subarray(start, end));
          obj[k] = _amf0ReadValue(ba, refs);
        }
        res = obj;
        break;
      }
      case 0x05: res = null; break;
      case 0x06: res = undefined; break;
      case 0x07: res = refs[ba.readUnsignedShort()]; break;
      case 0x08: {
        ba.readUnsignedInt(); // ecma count hint
        const arr = [];
        refs.push(arr);
        while (ba._pos < ba._len) {
          const klen = ba.readUnsignedShort();
          if (klen === 0 && ba._pos < ba._len && ba._buf[ba._pos] === 0x09) {
            ba._pos++;
            break;
          }
          const start = ba._pos;
          const end = Math.min(ba._len, start + klen);
          ba._pos = end;
          const k = decodeUtf8Bytes(ba._buf.subarray(start, end));
          arr[k] = _amf0ReadValue(ba, refs);
        }
        res = arr;
        break;
      }
      case 0x0a: {
        const count = ba.readUnsignedInt();
        const arr = new Array(count);
        refs.push(arr);
        for (let i = 0; i < count; i++) arr[i] = _amf0ReadValue(ba, refs);
        res = arr;
        break;
      }
      case 0x0b: {
        const ms = ba.readDouble();
        ba.readShort();
        res = new Date(ms);
        break;
      }
      case 0x0c: {
        const len = ba.readUnsignedInt();
        const start = ba._pos;
        const end = Math.min(ba._len, start + len);
        ba._pos = end;
        res = decodeUtf8Bytes(ba._buf.subarray(start, end));
        break;
      }
      case 0x11:
        res = _amf3ReadValue(ba, { strings: [], objects: [], traits: [] });
        break;
      default:
        res = undefined;
    }
    ba._endian = prev;
    return res;
  }

  // First-class flash.utils.Dictionary (preserves object identity keys + weakKeys flag)
  class AS3Dictionary extends Map {
    constructor(weakKeys) {
      super();
      this._weakKeys = Boolean(weakKeys);
    }
    hasOwnProperty(key) {
      return this.has(key);
    }
    toString() {
      return '[object Dictionary]';
    }
  }

  // First-class flash.utils.Proxy base class (Lightspark-parity flash_proxy VM traps)
  class AS3Proxy {
    getProperty(name) { return undefined; }
    setProperty(name, value) {}
    callProperty(name) { return undefined; }
    hasProperty(name) { return false; }
    deleteProperty(name) { return false; }
    nextNameIndex(index) { return 0; }
    nextName(index) { return ''; }
    nextValue(index) { return undefined; }
    isAttribute(name) { return false; }
    getDescendants(name) { return new AS3XMLList([]); }
  }

  // Pure-JS RFC 1950 (zlib) + RFC 1951 (DEFLATE / Inflate: stored, fixed & dynamic Huffman)
  const _INF_LEN_BASE = new Uint16Array([3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]);
  const _INF_LEN_EXTRA = new Uint8Array([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]);
  const _INF_DIST_BASE = new Uint16Array([1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]);
  const _INF_DIST_EXTRA = new Uint8Array([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]);
  const _INF_CL_ORDER = new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);

  function _buildHuffTable(lengths, numSyms) {
    const counts = new Int32Array(16);
    let maxLen = 0;
    for (let i = 0; i < numSyms; i++) {
      const l = lengths[i];
      if (l > 0) {
        counts[l]++;
        if (l > maxLen) maxLen = l;
      }
    }
    const offsets = new Int32Array(16);
    let total = 0;
    for (let l = 1; l <= maxLen; l++) {
      offsets[l] = total;
      total += counts[l];
    }
    const symbols = new Int32Array(total);
    for (let i = 0; i < numSyms; i++) {
      const l = lengths[i];
      if (l > 0) symbols[offsets[l]++] = i;
    }
    return { counts, symbols, maxLen };
  }

  let _fixedLitHuff = null;
  let _fixedDistHuff = null;
  function _ensureFixedHuffs() {
    if (_fixedLitHuff) return;
    const ll = new Uint8Array(288);
    for (let i = 0; i <= 143; i++) ll[i] = 8;
    for (let i = 144; i <= 255; i++) ll[i] = 9;
    for (let i = 256; i <= 279; i++) ll[i] = 7;
    for (let i = 280; i <= 287; i++) ll[i] = 8;
    _fixedLitHuff = _buildHuffTable(ll, 288);
    const dl = new Uint8Array(32);
    dl.fill(5);
    _fixedDistHuff = _buildHuffTable(dl, 32);
  }

  function _adler32Bytes(buf, len) {
    let a = 1, b = 0;
    for (let i = 0; i < len; i++) {
      a = (a + buf[i]) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  function _deflateStoredBytes(src, len, wrapZlib) {
    const numBlocks = Math.max(1, Math.ceil(len / 65535));
    const totalLen = (wrapZlib ? 6 : 0) + numBlocks * 5 + len;
    const out = new Uint8Array(totalLen);
    let op = 0;
    if (wrapZlib) {
      out[op++] = 0x78;
      out[op++] = 0x01;
    }
    let ip = 0;
    for (let b = 0; b < numBlocks; b++) {
      const chunk = Math.min(65535, len - ip);
      const isLast = (b === numBlocks - 1) ? 1 : 0;
      out[op++] = isLast;
      out[op++] = chunk & 0xff;
      out[op++] = (chunk >>> 8) & 0xff;
      const nchunk = (~chunk) & 0xffff;
      out[op++] = nchunk & 0xff;
      out[op++] = (nchunk >>> 8) & 0xff;
      if (chunk > 0) {
        out.set(src.subarray(ip, ip + chunk), op);
        op += chunk;
        ip += chunk;
      }
    }
    if (wrapZlib) {
      const adler = _adler32Bytes(src, len);
      out[op++] = (adler >>> 24) & 0xff;
      out[op++] = (adler >>> 16) & 0xff;
      out[op++] = (adler >>> 8) & 0xff;
      out[op++] = adler & 0xff;
    }
    return out;
  }

  function _inflateDeflateBytes(src, len, raw) {
    let pos = 0;
    if (!raw) {
      if (len < 2) throw new Error('Invalid zlib header');
      const cmf = src[0];
      const flg = src[1];
      if ((cmf & 0x0f) !== 8 || (((cmf << 8) | flg) % 31) !== 0) {
        throw new Error('Invalid zlib stream');
      }
      pos = (flg & 0x20) ? 6 : 2;
    }
    let bitBuf = 0;
    let bitCnt = 0;
    const readBits = (n) => {
      while (bitCnt < n) {
        if (pos >= len) throw new Error('Unexpected EOF in DEFLATE stream');
        bitBuf |= src[pos++] << bitCnt;
        bitCnt += 8;
      }
      const v = bitBuf & ((1 << n) - 1);
      bitBuf >>>= n;
      bitCnt -= n;
      return v;
    };
    const decodeHuff = (huff) => {
      let code = 0, first = 0, index = 0;
      for (let l = 1; l <= huff.maxLen; l++) {
        code |= readBits(1);
        const cnt = huff.counts[l];
        if (code - cnt < first) return huff.symbols[index + (code - first)];
        index += cnt;
        first = (first + cnt) << 1;
        code <<= 1;
      }
      throw new Error('Invalid DEFLATE Huffman symbol');
    };

    let outCap = Math.min(MAX_BYTEARRAY_BYTES, Math.max(256, len * 2));
    let out = new Uint8Array(outCap);
    let outLen = 0;
    const ensureOut = (need) => {
      if (need > MAX_BYTEARRAY_BYTES) throw new RangeError('Inflated ByteArray exceeds 8 MB safety cap');
      if (need <= out.length) return;
      let nextCap = out.length;
      while (nextCap < need) nextCap = Math.min(MAX_BYTEARRAY_BYTES, nextCap * 2);
      const next = new Uint8Array(nextCap);
      next.set(out.subarray(0, outLen));
      out = next;
    };

    let bfinal = 0;
    while (!bfinal) {
      bfinal = readBits(1);
      const btype = readBits(2);
      if (btype === 0) {
        bitBuf = 0;
        bitCnt = 0;
        if (pos + 4 > len) throw new Error('Truncated stored DEFLATE block');
        const blen = src[pos] | (src[pos + 1] << 8);
        const nlen = src[pos + 2] | (src[pos + 3] << 8);
        pos += 4;
        if (((blen ^ 0xffff) & 0xffff) !== nlen) throw new Error('Corrupt stored DEFLATE block length');
        if (pos + blen > len) throw new Error('Truncated stored DEFLATE payload');
        ensureOut(outLen + blen);
        out.set(src.subarray(pos, pos + blen), outLen);
        outLen += blen;
        pos += blen;
      } else if (btype === 1 || btype === 2) {
        let litHuff, distHuff;
        if (btype === 1) {
          _ensureFixedHuffs();
          litHuff = _fixedLitHuff;
          distHuff = _fixedDistHuff;
        } else {
          const hlit = readBits(5) + 257;
          const hdist = readBits(5) + 1;
          const hclen = readBits(4) + 4;
          const clLens = new Uint8Array(19);
          for (let i = 0; i < hclen; i++) clLens[_INF_CL_ORDER[i]] = readBits(3);
          const clHuff = _buildHuffTable(clLens, 19);
          const totalSyms = hlit + hdist;
          const allLens = new Uint8Array(totalSyms);
          let idx = 0;
          while (idx < totalSyms) {
            const sym = decodeHuff(clHuff);
            if (sym < 16) {
              allLens[idx++] = sym;
            } else if (sym === 16) {
              const rep = readBits(2) + 3;
              const prev = idx > 0 ? allLens[idx - 1] : 0;
              for (let r = 0; r < rep && idx < totalSyms; r++) allLens[idx++] = prev;
            } else if (sym === 17) {
              const rep = readBits(3) + 3;
              idx = Math.min(totalSyms, idx + rep);
            } else if (sym === 18) {
              const rep = readBits(7) + 11;
              idx = Math.min(totalSyms, idx + rep);
            }
          }
          litHuff = _buildHuffTable(allLens, hlit);
          distHuff = _buildHuffTable(allLens.subarray(hlit), hdist);
        }
        while (true) {
          const sym = decodeHuff(litHuff);
          if (sym < 256) {
            ensureOut(outLen + 1);
            out[outLen++] = sym;
          } else if (sym === 256) {
            break;
          } else {
            const li = sym - 257;
            if (li >= 29) throw new Error('Invalid DEFLATE length code');
            const matchLen = _INF_LEN_BASE[li] + (_INF_LEN_EXTRA[li] ? readBits(_INF_LEN_EXTRA[li]) : 0);
            const di = decodeHuff(distHuff);
            if (di >= 30) throw new Error('Invalid DEFLATE distance code');
            const dist = _INF_DIST_BASE[di] + (_INF_DIST_EXTRA[di] ? readBits(_INF_DIST_EXTRA[di]) : 0);
            if (dist > outLen) throw new Error('Invalid DEFLATE back-reference distance');
            ensureOut(outLen + matchLen);
            for (let k = 0; k < matchLen; k++) {
              out[outLen] = out[outLen - dist];
              outLen++;
            }
          }
        }
      } else {
        throw new Error('Invalid DEFLATE block type');
      }
    }
    return out.subarray(0, outLen);
  }

  // ---------------------------------------------------------------------------
  // 4d. Lightweight Pure-JS E4X XML & XMLList (Offline, Zero External Deps)
  // ---------------------------------------------------------------------------
  function _escapeXmlElem(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  function _escapeXmlAttr(v) {
    return _escapeXmlElem(v)
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '&#xA;')
      .replace(/\r/g, '&#xD;')
      .replace(/\t/g, '&#x9;');
  }
  function _unescapeXml(s) {
    return String(s || '').replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (_, ent) => {
      if (ent === 'amp') return '&';
      if (ent === 'lt') return '<';
      if (ent === 'gt') return '>';
      if (ent === 'quot') return '"';
      if (ent === 'apos') return "'";
      if (ent[0] === '#') {
        const cp = ent[1] === 'x' || ent[1] === 'X' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
      }
      return '';
    });
  }

  function _parseXmlNodes(rawSrc) {
    const src = String(rawSrc == null ? '' : rawSrc);
    const len = src.length;
    let i = 0;
    const roots = [];
    const stack = [];
    const pushNode = (node) => {
      if (stack.length > 0) {
        const parent = stack[stack.length - 1];
        node._parent = parent;
        parent._children.push(node);
      } else {
        roots.push(node);
      }
    };
    while (i < len) {
      const lt = src.indexOf('<', i);
      if (lt < 0) {
        const txt = src.slice(i);
        if (txt.trim().length > 0 || stack.length > 0) {
          const decoded = _unescapeXml(txt);
          if (decoded.length > 0 && (stack.length > 0 || decoded.trim().length > 0)) {
            if (stack.length > 0 || decoded.trim().length > 0) {
              const tNode = AS3XML._createText(decoded);
              if (stack.length > 0 || roots.length === 0) pushNode(tNode);
            }
          }
        }
        break;
      }
      if (lt > i) {
        const txt = src.slice(i, lt);
        if (txt.trim().length > 0) {
          pushNode(AS3XML._createText(_unescapeXml(txt)));
        }
      }
      if (src.startsWith('<!--', lt)) {
        const end = src.indexOf('-->', lt + 4);
        i = end < 0 ? len : end + 3;
      } else if (src.startsWith('<![CDATA[', lt)) {
        const end = src.indexOf(']]>', lt + 9);
        const body = end < 0 ? src.slice(lt + 9) : src.slice(lt + 9, end);
        pushNode(AS3XML._createText(body));
        i = end < 0 ? len : end + 3;
      } else if (src.startsWith('<?', lt)) {
        const end = src.indexOf('?>', lt + 2);
        i = end < 0 ? len : end + 2;
      } else if (src.startsWith('<!', lt)) {
        const end = src.indexOf('>', lt + 2);
        i = end < 0 ? len : end + 1;
      } else if (src[lt + 1] === '/') {
        const end = src.indexOf('>', lt + 2);
        if (stack.length > 0) stack.pop();
        i = end < 0 ? len : end + 1;
      } else {
        let p = lt + 1;
        while (p < len && !/[\s/>]/.test(src[p])) p++;
        const tagName = src.slice(lt + 1, p);
        const attrs = {};
        let selfClose = false;
        while (p < len) {
          while (p < len && /\s/.test(src[p])) p++;
          if (p >= len) break;
          if (src[p] === '/') {
            selfClose = true;
            p++;
            if (src[p] === '>') p++;
            break;
          }
          if (src[p] === '>') {
            p++;
            break;
          }
          const aStart = p;
          while (p < len && !/[\s=/>]/.test(src[p])) p++;
          const aName = src.slice(aStart, p);
          while (p < len && /\s/.test(src[p])) p++;
          let aVal = '';
          if (src[p] === '=') {
            p++;
            while (p < len && /\s/.test(src[p])) p++;
            const q = src[p];
            if (q === '"' || q === "'") {
              p++;
              const vStart = p;
              while (p < len && src[p] !== q) p++;
              aVal = _unescapeXml(src.slice(vStart, p));
              if (src[p] === q) p++;
            } else {
              const vStart = p;
              while (p < len && !/[\s/>]/.test(src[p])) p++;
              aVal = _unescapeXml(src.slice(vStart, p));
            }
          }
          if (aName) attrs[aName] = aVal;
        }
        const el = AS3XML._createElement(tagName, attrs);
        pushNode(el);
        if (!selfClose) stack.push(el);
        i = p;
      }
    }
    return roots;
  }

  class AS3XML {
    constructor(src) {
      if (src instanceof AS3XML) {
        const c = src.copy();
        this._kind = c._kind;
        this._name = c._name;
        this._attrs = c._attrs;
        this._children = c._children;
        this._text = c._text;
        this._parent = null;
        return;
      }
      if (src instanceof AS3XMLList) {
        const first = src._items[0];
        if (first) {
          const c = first.copy();
          this._kind = c._kind;
          this._name = c._name;
          this._attrs = c._attrs;
          this._children = c._children;
          this._text = c._text;
          this._parent = null;
          return;
        }
      }
      const str = src === undefined || src === null ? '' : String(src);
      const parsed = str.indexOf('<') >= 0 ? _parseXmlNodes(str) : [];
      const elem = parsed.find((n) => n._kind === 'element') || parsed[0];
      if (elem) {
        this._kind = elem._kind;
        this._name = elem._name;
        this._attrs = elem._attrs;
        this._children = elem._children;
        this._text = elem._text;
        this._parent = null;
        for (let k = 0; k < this._children.length; k++) this._children[k]._parent = this;
      } else {
        this._kind = 'text';
        this._name = '';
        this._attrs = {};
        this._children = [];
        this._text = str;
        this._parent = null;
      }
    }
    static _createElement(name, attrs) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'element';
      n._name = String(name || '');
      n._attrs = attrs || {};
      n._children = [];
      n._text = '';
      n._parent = null;
      return n;
    }
    static _createText(text) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'text';
      n._name = '';
      n._attrs = {};
      n._children = [];
      n._text = String(text == null ? '' : text);
      n._parent = null;
      return n;
    }
    static _createAttr(name, val, parent) {
      const n = Object.create(AS3XML.prototype);
      n._kind = 'attribute';
      n._name = String(name || '');
      n._attrs = {};
      n._children = [];
      n._text = String(val == null ? '' : val);
      n._parent = parent || null;
      return n;
    }
    nodeKind() { return this._kind; }
    name() { return this._kind === 'text' ? null : this._name; }
    localName() {
      if (this._kind === 'text') return null;
      const col = this._name.indexOf(':');
      return col >= 0 ? this._name.slice(col + 1) : this._name;
    }
    parent() { return this._parent; }
    length() { return 1; }
    hasSimpleContent() {
      if (this._kind !== 'element') return true;
      for (let i = 0; i < this._children.length; i++) {
        if (this._children[i]._kind === 'element') return false;
      }
      return true;
    }
    hasComplexContent() { return !this.hasSimpleContent(); }
    attribute(name) {
      const key = String(name == null ? '*' : name);
      const out = [];
      if (key === '*') {
        const ks = Object.keys(this._attrs);
        for (let i = 0; i < ks.length; i++) out.push(AS3XML._createAttr(ks[i], this._attrs[ks[i]], this));
      } else if (Object.prototype.hasOwnProperty.call(this._attrs, key)) {
        out.push(AS3XML._createAttr(key, this._attrs[key], this));
      }
      return new AS3XMLList(out);
    }
    attributes() { return this.attribute('*'); }
    _setAttr(name, val) {
      this._attrs[String(name)] = String(val == null ? '' : val);
    }
    child(name) {
      const key = String(name == null ? '*' : name);
      if (key === '*') return new AS3XMLList(this._children.slice());
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        const c = this._children[i];
        if (c._kind === 'element' && (c._name === key || c.localName() === key)) out.push(c);
      }
      return new AS3XMLList(out);
    }
    children() { return new AS3XMLList(this._children.slice()); }
    elements(name) {
      const key = name === undefined ? '*' : String(name);
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        const c = this._children[i];
        if (c._kind === 'element' && (key === '*' || c._name === key || c.localName() === key)) out.push(c);
      }
      return new AS3XMLList(out);
    }
    descendants(name) {
      const key = name === undefined ? '*' : String(name);
      const out = [];
      const walk = (node) => {
        for (let i = 0; i < node._children.length; i++) {
          const c = node._children[i];
          if (key === '*' || (c._kind === 'element' && (c._name === key || c.localName() === key))) out.push(c);
          if (c._children.length > 0) walk(c);
        }
      };
      walk(this);
      return new AS3XMLList(out);
    }
    text() {
      const out = [];
      for (let i = 0; i < this._children.length; i++) {
        if (this._children[i]._kind === 'text') out.push(this._children[i]);
      }
      return new AS3XMLList(out);
    }
    appendChild(child) {
      const node = child instanceof AS3XML ? child : new AS3XML(child);
      node._parent = this;
      this._children.push(node);
      return this;
    }
    prependChild(child) {
      const node = child instanceof AS3XML ? child : new AS3XML(child);
      node._parent = this;
      this._children.unshift(node);
      return this;
    }
    _setChild(name, val) {
      const key = String(name);
      const existingIdx = this._children.findIndex((c) => c._kind === 'element' && c._name === key);
      const node = val instanceof AS3XML ? val : AS3XML._createElement(key, {});
      if (!(val instanceof AS3XML)) {
        const t = AS3XML._createText(String(val == null ? '' : val));
        t._parent = node;
        node._children.push(t);
      }
      node._parent = this;
      if (existingIdx >= 0) this._children[existingIdx] = node;
      else this._children.push(node);
    }
    copy() {
      const n = Object.create(AS3XML.prototype);
      n._kind = this._kind;
      n._name = this._name;
      n._attrs = Object.assign({}, this._attrs);
      n._text = this._text;
      n._parent = null;
      n._children = this._children.map((c) => {
        const cc = c.copy();
        cc._parent = n;
        return cc;
      });
      return n;
    }
    toXMLString() {
      if (this._kind === 'text' || this._kind === 'attribute') return _escapeXmlElem(this._text);
      let s = `<${this._name}`;
      const ks = Object.keys(this._attrs);
      for (let i = 0; i < ks.length; i++) {
        s += ` ${ks[i]}="${_escapeXmlAttr(this._attrs[ks[i]])}"`;
      }
      if (this._children.length === 0) return `${s}/>`;
      s += '>';
      for (let i = 0; i < this._children.length; i++) s += this._children[i].toXMLString();
      s += `</${this._name}>`;
      return s;
    }
    toString() {
      if (this._kind === 'text' || this._kind === 'attribute') return this._text;
      if (this.hasSimpleContent()) {
        let s = '';
        for (let i = 0; i < this._children.length; i++) s += this._children[i]._text;
        return s;
      }
      return this.toXMLString();
    }
    valueOf() { return this.toString(); }
  }

  class AS3XMLList {
    constructor(src) {
      if (Array.isArray(src)) {
        this._items = src;
      } else if (src instanceof AS3XMLList) {
        this._items = src._items.slice();
      } else if (src instanceof AS3XML) {
        this._items = [src];
      } else if (typeof src === 'string' && src.trim().length > 0) {
        this._items = _parseXmlNodes(src);
      } else {
        this._items = [];
      }
    }
    length() { return this._items.length; }
    hasSimpleContent() {
      if (this._items.length === 0) return true;
      if (this._items.length === 1) return this._items[0].hasSimpleContent();
      return this._items.every((n) => n._kind !== 'element');
    }
    hasComplexContent() { return !this.hasSimpleContent(); }
    attribute(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].attribute(name)._items);
      return new AS3XMLList(out);
    }
    attributes() { return this.attribute('*'); }
    _setAttr(name, val) {
      if (this._items.length === 1) this._items[0]._setAttr(name, val);
    }
    child(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].child(name)._items);
      return new AS3XMLList(out);
    }
    children() {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i]._children);
      return new AS3XMLList(out);
    }
    elements(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].elements(name)._items);
      return new AS3XMLList(out);
    }
    descendants(name) {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].descendants(name)._items);
      return new AS3XMLList(out);
    }
    text() {
      const out = [];
      for (let i = 0; i < this._items.length; i++) out.push(...this._items[i].text()._items);
      return new AS3XMLList(out);
    }
    _setChild(name, val) {
      if (this._items.length === 1) this._items[0]._setChild(name, val);
    }
    copy() { return new AS3XMLList(this._items.map((n) => n.copy())); }
    toXMLString() { return this._items.map((n) => n.toXMLString()).join('\n'); }
    toString() {
      if (this.hasSimpleContent()) return this._items.map((n) => n.toString()).join('');
      return this.toXMLString();
    }
    valueOf() { return this.toString(); }
  }

  // Offline-only local SharedObject store (zero cloud egress)
  const _sharedObjectStore = new Map();

  function _sanitizeSoKey(name, localPath) {
    const cleanName = String(name || 'default').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 96);
    const cleanPath = String(localPath || '/').replace(/[^a-zA-Z0-9._/-]/g, '_').slice(0, 64);
    return `ast_swf_so_${cleanPath}_${cleanName}`;
  }

  class AS3SharedObject extends BaseDispatcher {
    constructor(storageKey, initialData) {
      super();
      this._storageKey = storageKey;
      this.data = initialData && typeof initialData === 'object' ? initialData : {};
    }
    get size() {
      try { return JSON.stringify(this.data || {}).length; } catch (_) { return 0; }
    }
    flush() {
      try {
        const serialized = JSON.stringify(this.data || {});
        if (serialized.length > 512 * 1024) return 'pending';
        _sharedObjectStore.set(this._storageKey, serialized);
        if (typeof global !== 'undefined' && global.localStorage) {
          try { global.localStorage.setItem(this._storageKey, serialized); } catch (_) {}
        }
        return 'flushed';
      } catch (_) {
        return 'pending';
      }
    }
    clear() {
      this.data = {};
      _sharedObjectStore.delete(this._storageKey);
      if (typeof global !== 'undefined' && global.localStorage) {
        try { global.localStorage.removeItem(this._storageKey); } catch (_) {}
      }
    }
    close() {}
    static getLocal(name, localPath) {
      const key = _sanitizeSoKey(name, localPath);
      let raw = _sharedObjectStore.get(key);
      if (raw === undefined && typeof global !== 'undefined' && global.localStorage) {
        try { raw = global.localStorage.getItem(key) || undefined; } catch (_) {}
      }
      let parsed = {};
      if (typeof raw === 'string' && raw.length > 0) {
        try {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj;
        } catch (_) {}
      }
      return new AS3SharedObject(key, parsed);
    }
  }

  function _coerceVectorElem(val, elemType) {
    if (!elemType || elemType === '*' || elemType === 'Object') return val;
    if (elemType === 'int') return Number(val) | 0;
    if (elemType === 'uint') return Number(val) >>> 0;
    if (elemType === 'Number') return Number(val);
    if (elemType === 'Boolean') return Boolean(val);
    if (elemType === 'String') return val === null || val === undefined ? null : String(val);
    return val;
  }

  function _defaultVectorElem(elemType) {
    if (elemType === 'int' || elemType === 'uint' || elemType === 'Number') return 0;
    if (elemType === 'Boolean') return false;
    return null;
  }

  class AS3Vector {
    constructor(length, fixed, elemType) {
      this._elemType = elemType || '*';
      this._fixed = Boolean(fixed);
      const len = Math.max(0, Math.min(100000, Number(length) >>> 0));
      this._items = new Array(len);
      const def = _defaultVectorElem(this._elemType);
      for (let i = 0; i < len; i++) this._items[i] = def;
    }
    get length() { return this._items.length; }
    set length(v) {
      if (this._fixed) return;
      const next = Math.max(0, Math.min(100000, Number(v) >>> 0));
      const prev = this._items.length;
      this._items.length = next;
      if (next > prev) {
        const def = _defaultVectorElem(this._elemType);
        for (let i = prev; i < next; i++) this._items[i] = def;
      }
    }
    get fixed() { return this._fixed; }
    set fixed(v) { this._fixed = Boolean(v); }
    _getAt(idx) { return this._items[idx]; }
    _setAt(idx, val) {
      if (idx < 0 || (this._fixed && idx >= this._items.length)) return;
      this._items[idx] = _coerceVectorElem(val, this._elemType);
    }
    push() {
      if (this._fixed) return this._items.length;
      for (let i = 0; i < arguments.length; i++) {
        this._items.push(_coerceVectorElem(arguments[i], this._elemType));
      }
      return this._items.length;
    }
    pop() { return this._fixed ? undefined : this._items.pop(); }
    shift() { return this._fixed ? undefined : this._items.shift(); }
    unshift() {
      if (this._fixed) return this._items.length;
      const vals = [];
      for (let i = 0; i < arguments.length; i++) vals.push(_coerceVectorElem(arguments[i], this._elemType));
      return this._items.unshift(...vals);
    }
    slice(s, e) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.slice(s, e);
      return out;
    }
    splice(start, deleteCount) {
      if (this._fixed) return new AS3Vector(0, false, this._elemType);
      const add = [];
      for (let i = 2; i < arguments.length; i++) add.push(_coerceVectorElem(arguments[i], this._elemType));
      const removed = this._items.splice(start, deleteCount === undefined ? this._items.length : deleteCount, ...add);
      const out = new AS3Vector(0, false, this._elemType);
      out._items = removed;
      return out;
    }
    concat() {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.slice();
      for (let i = 0; i < arguments.length; i++) {
        const a = arguments[i];
        if (a instanceof AS3Vector) out._items.push(...a._items);
        else if (Array.isArray(a)) out._items.push(...a.map((x) => _coerceVectorElem(x, this._elemType)));
        else out._items.push(_coerceVectorElem(a, this._elemType));
      }
      return out;
    }
    indexOf(val, from) { return this._items.indexOf(val, from); }
    lastIndexOf(val, from) { return from === undefined ? this._items.lastIndexOf(val) : this._items.lastIndexOf(val, from); }
    reverse() { this._items.reverse(); return this; }
    sort(cmp) {
      if (typeof cmp === 'function') this._items.sort(cmp);
      else if (this._elemType === 'int' || this._elemType === 'uint' || this._elemType === 'Number') this._items.sort((a, b) => a - b);
      else this._items.sort();
      return this;
    }
    join(sep) { return this._items.join(sep); }
    forEach(fn, thisArg) { this._items.forEach((v, i) => fn.call(thisArg, v, i, this)); }
    map(fn, thisArg) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.map((v, i) => _coerceVectorElem(fn.call(thisArg, v, i, this), this._elemType));
      return out;
    }
    filter(fn, thisArg) {
      const out = new AS3Vector(0, false, this._elemType);
      out._items = this._items.filter((v, i) => fn.call(thisArg, v, i, this));
      return out;
    }
    every(fn, thisArg) { return this._items.every((v, i) => fn.call(thisArg, v, i, this)); }
    some(fn, thisArg) { return this._items.some((v, i) => fn.call(thisArg, v, i, this)); }
    toString() { return this._items.join(','); }
  }

  function decodeKeyCode(key, code) {
    const shared = global.__AST_SWF_SHARED__;
    if (shared && typeof shared.mapEventKeyToFlashCode === 'function') {
      return shared.mapEventKeyToFlashCode({ key, code });
    }
    const map = {
      ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
      ' ': 32, Space: 32, Enter: 13, Escape: 27, Backspace: 8, Tab: 9, Shift: 16, Control: 17,
    };
    if (map[key]) return map[key];
    if (map[code]) return map[code];
    if (typeof key === 'string' && key.length === 1) return key.toUpperCase().charCodeAt(0);
    return 0;
  }

  Object.assign(NS, {
    AS3Keyboard,
    AS3ClassDescriptor,
    AVM2BudgetExceededError,
    AS3Endian,
    AS3ObjectEncoding,
    AS3Dictionary,
    AS3Proxy,
    MAX_BYTEARRAY_BYTES,
    encodeUtf8Bytes,
    decodeUtf8Bytes,
    _inflateDeflateBytes,
    AS3ByteArray,
    _escapeXmlElem,
    _escapeXmlAttr,
    AS3XML,
    AS3XMLList,
    AS3SharedObject,
    _coerceVectorElem,
    _defaultVectorElem,
    AS3Vector,
    decodeKeyCode,
  });
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
