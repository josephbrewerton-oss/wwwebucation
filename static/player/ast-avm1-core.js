/**
 * static/player/ast-avm1-core.js
 *
 * Pure-SVG AVM1 Micro-VM — Core Constants, Coercion, Matrix Math, Bytecode Decoder & SVG Helpers.
 * Peer lazy module loaded before ast-avm1-widgets.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null) || {};
  const SVG_NS = S.SVG_NS || "http://www.w3.org/2000/svg";
  const AS_DEPTH_OFFSET = 16384;
  const MAX_OPS_PER_EXEC = 1500000;
  const TICK_OPS_BUDGET = 600000;
  const BOOT_OPS_BUDGET = 2500000;
  const TICK_TIME_BUDGET_MS = 250;
  const BOOT_TIME_BUDGET_MS = 1500;
  const MAX_CALL_DEPTH = 128;
  const MAX_LIVE_CLIPS = 4000;
  const MAX_CHILDREN_PER_CLIP = 2500;
  const MAX_DRAW_PATHS = 1024;
  const MAX_TRACES = 200;

  let _sharedDomParser = null;
  function _nowMs() { return S.nowMs ? S.nowMs() : Date.now(); }
  function toAvm1Number(val) {
    if (typeof val === 'number') return val;
    if (val === undefined || val === null) return 0;
    if (typeof val === 'boolean') return val ? 1 : 0;
    if (typeof val === 'string') {
      const s = val.trim();
      if (s === '') return 0;
      const n = Number(s);
      return Number.isNaN(n) ? 0 : n;
    }
    const n = Number(val);
    return Number.isNaN(n) ? 0 : n;
  }

  // Zero-overhead opt-in SWF diagnostic flag & shared state registry (default false)
  if (typeof global.__SWF_DEBUG__ === 'undefined') {
    global.__SWF_DEBUG__ = false;
  }
  function _isSwfDebugEnabled() {
    return global.__SWF_DEBUG__ === true;
  }
  function _getSwfDebugSharedState() {
    if (!global.__SWF_DEBUG_STATE__) {
      global.__SWF_DEBUG_STATE__ = {
        importSummary: { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] },
        activeRuntime: null,
      };
    }
    return global.__SWF_DEBUG_STATE__;
  }
  function _countSubtreeElements(el) { return S.countSubtreeElements ? S.countSubtreeElements(el) : 0; }
  function matEquals(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length < 6 || b.length < 6) return false;
    return (
      a[0] === b[0] && a[1] === b[1] && a[2] === b[2] &&
      a[3] === b[3] && a[4] === b[4] && a[5] === b[5]
    );
  }

  // ClipEventFlags bitmasks (SWF 5/6+)
  const CE_LOAD = 0x0001;
  const CE_ENTER_FRAME = 0x0002;
  const CE_UNLOAD = 0x0004;
  const CE_MOUSE_MOVE = 0x0008;
  const CE_MOUSE_DOWN = 0x0010;
  const CE_MOUSE_UP = 0x0020;
  const CE_KEY_DOWN = 0x0040;
  const CE_KEY_UP = 0x0080;
  const CE_DATA = 0x0100;
  const CE_INITIALIZE = 0x0200;
  const CE_PRESS = 0x0400;
  const CE_RELEASE = 0x0800;
  const CE_RELEASE_OUTSIDE = 0x1000;
  const CE_ROLL_OVER = 0x2000;
  const CE_ROLL_OUT = 0x4000;
  const CE_DRAG_OVER = 0x8000;
  const CE_DRAG_OUT = 0x10000;
  const CE_KEY_PRESS = 0x20000;
  const CE_CONSTRUCT = 0x40000;

  // Flash ButtonCondAction flags
  const BTN_IDLE_TO_OVER_UP = 0x0001;
  const BTN_OVER_UP_TO_IDLE = 0x0002;
  const BTN_OVER_UP_TO_OVER_DOWN = 0x0004;
  const BTN_OVER_DOWN_TO_OVER_UP = 0x0008;
  const BTN_OVER_DOWN_TO_OUT_DOWN = 0x0010;
  const BTN_OUT_DOWN_TO_OVER_DOWN = 0x0020;
  const BTN_OUT_DOWN_TO_IDLE = 0x0040;
  const BTN_IDLE_TO_OVER_DOWN = 0x0080;
  const BTN_OVER_DOWN_TO_IDLE = 0x0100;

  // Flash ActionGetProperty / ActionSetProperty index table (0..21)
  const PROP_BY_INDEX = [
    '_x', '_y', '_xscale', '_yscale', '_currentframe', '_totalframes',
    '_alpha', '_visible', '_width', '_height', '_rotation', '_target',
    '_framesloaded', '_name', '_droptarget', '_url', '_highquality',
    '_focusrect', '_soundbuftime', '_quality', '_xmouse', '_ymouse'
  ];

  // Flash Button CondKeyPress codes (1..19 special, 32..126 ASCII) -> DOM keyCode
  const BTN_KEY_TO_FLASH_CODE = {
    1: 37, 2: 39, 3: 36, 4: 35, 5: 45, 6: 46,
    8: 8, 13: 13, 14: 38, 15: 40, 16: 33, 17: 34, 18: 9, 19: 27
  };

  function decodeBase64ToBytes(b64) { return S.decodeBase64ToBytes ? S.decodeBase64ToBytes(b64) : new Uint8Array(0); }
  function decodeBase64Json(b64) { return S.decodeBase64Json ? S.decodeBase64Json(b64) : {}; }
  function readCString(bytes, pos, end) {
    let s = '';
    while (pos < end) {
      const b = bytes[pos++];
      if (b === 0) break;
      s += String.fromCharCode(b);
    }
    return { value: s, next: pos };
  }

  function readUI16(bytes, pos) {
    return (bytes[pos] | (bytes[pos + 1] << 8)) & 0xffff;
  }

  function readSI16(bytes, pos) {
    const v = readUI16(bytes, pos);
    return v & 0x8000 ? v - 0x10000 : v;
  }

  function readSI32(bytes, pos) {
    return (
      bytes[pos] |
      (bytes[pos + 1] << 8) |
      (bytes[pos + 2] << 16) |
      (bytes[pos + 3] << 24)
    ) | 0;
  }

  const _f32Buf = new ArrayBuffer(4);
  const _f32U8 = new Uint8Array(_f32Buf);
  const _f32View = new DataView(_f32Buf);
  function readFloat32(bytes, pos) {
    _f32U8[0] = bytes[pos];
    _f32U8[1] = bytes[pos + 1];
    _f32U8[2] = bytes[pos + 2];
    _f32U8[3] = bytes[pos + 3];
    return _f32View.getFloat32(0, true);
  }

  const _f64Buf = new ArrayBuffer(8);
  const _f64U8 = new Uint8Array(_f64Buf);
  const _f64View = new DataView(_f64Buf);
  function readSwfDouble(bytes, pos) {
    // SWF stores high 32-bit word first, then low 32-bit word (little-endian within each word)
    _f64U8[4] = bytes[pos];
    _f64U8[5] = bytes[pos + 1];
    _f64U8[6] = bytes[pos + 2];
    _f64U8[7] = bytes[pos + 3];
    _f64U8[0] = bytes[pos + 4];
    _f64U8[1] = bytes[pos + 5];
    _f64U8[2] = bytes[pos + 6];
    _f64U8[3] = bytes[pos + 7];
    return _f64View.getFloat64(0, true);
  }

  function fmtNum(n) {
    if (!Number.isFinite(n)) return '0';
    const c = Math.abs(n) < 1e-5 ? 0 : Math.round(n * 1000) / 1000;
    return String(c === 0 ? 0 : c);
  }

  const EMPTY_ARR = Object.freeze([]);
  const IDENTITY_MAT = Object.freeze([1, 0, 0, 1, 0, 0]);
  const _invMatScratch = new Float64Array(6);
  const _invMatScratch2 = new Float64Array(6);
  const _relMatScratch = new Float64Array(6);
  const _intervalScratch = [];

  // Optional pure-math co-processor (full inline fallback if absent)
  let _cachedMathsEngine = null;
  let _checkedRequireMaths = false;
  function _getMathsEngine() {
    if (_cachedMathsEngine) return _cachedMathsEngine;
    if (typeof global !== 'undefined' && global.ASTMathsEngine) {
      _cachedMathsEngine = global.ASTMathsEngine;
      return _cachedMathsEngine;
    }
    if (typeof window !== 'undefined' && window.ASTMathsEngine) {
      _cachedMathsEngine = window.ASTMathsEngine;
      return _cachedMathsEngine;
    }
    if (!_checkedRequireMaths && typeof require === 'function') {
      _checkedRequireMaths = true;
      try {
        _cachedMathsEngine = require('./ast-maths-engine.js');
        return _cachedMathsEngine;
      } catch (_) {}
    }
    return null;
  }

  // Closure-free event handler lookup helper (eliminates per-clip closure allocation every frame)
  function _lookupEventFn(obj, name, ci, nl) {
    if (!obj) return undefined;
    const direct = obj[name];
    if (typeof direct === 'function') return direct;
    if (ci) {
      for (const k in obj) {
        if (k.toLowerCase() === nl && typeof obj[k] === 'function') return obj[k];
      }
    }
    return undefined;
  }

  // Built-in immutable prototype lowercase lookup caches (for SWF <= 6 case-insensitive access without mutating globals)
  const _BUILTIN_PROTOS = new Set([
    String.prototype,
    Number.prototype,
    Boolean.prototype,
    Array.prototype,
    Date.prototype,
    Object.prototype,
  ]);
  const _PROTO_CI_CACHE = new WeakMap();
  function _getBuiltinProtoCiMap(proto) {
    if (!proto || !_BUILTIN_PROTOS.has(proto)) return null;
    let map = _PROTO_CI_CACHE.get(proto);
    if (map) return map;
    map = Object.create(null);
    const names = Object.getOwnPropertyNames(proto);
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      const nl = n.toLowerCase();
      if (!(nl in map)) map[nl] = n;
    }
    if (proto !== Object.prototype) {
      const objNames = Object.getOwnPropertyNames(Object.prototype);
      for (let i = 0; i < objNames.length; i++) {
        const n = objNames[i];
        const nl = n.toLowerCase();
        if (!(nl in map)) map[nl] = n;
      }
    }
    _PROTO_CI_CACHE.set(proto, map);
    return map;
  }

  function _flashArraySortOn(arr, fields, options) {
    const fieldList = Array.isArray(fields) ? fields : [fields];
    const optList = Array.isArray(options) ? options : fieldList.map(() => (Number(options) || 0));
    const returnIndexed = (Number(optList[0]) & 8) !== 0;
    const indices = arr.map((_, i) => i);
    indices.sort((ia, ib) => {
      const a = arr[ia];
      const b = arr[ib];
      for (let i = 0; i < fieldList.length; i++) {
        const f = String(fieldList[i]);
        const opt = Number(optList[i]) || 0;
        const ci = (opt & 1) !== 0;
        const desc = (opt & 2) !== 0;
        const numeric = (opt & 16) !== 0;
        const va = a && typeof a === 'object' ? a[f] : undefined;
        const vb = b && typeof b === 'object' ? b[f] : undefined;
        let cmp = 0;
        if (numeric) {
          cmp = toAvm1Number(va) - toAvm1Number(vb);
        } else {
          let sa = String(va == null ? '' : va);
          let sb = String(vb == null ? '' : vb);
          if (ci) { sa = sa.toLowerCase(); sb = sb.toLowerCase(); }
          cmp = sa < sb ? -1 : (sa > sb ? 1 : 0);
        }
        if (cmp !== 0) return desc ? -cmp : cmp;
      }
      return 0;
    });
    if (returnIndexed) return indices;
    const copy = indices.map((i) => arr[i]);
    for (let i = 0; i < copy.length; i++) arr[i] = copy[i];
    return arr;
  }

  function _flashArraySort(vm, arr, ...sortArgs) {
    let cmpFn = null;
    let flags = 0;
    if (typeof sortArgs[0] === 'function') {
      cmpFn = sortArgs[0];
      if (sortArgs.length > 1) flags = Number(sortArgs[1]) | 0;
    } else if (sortArgs.length > 0 && sortArgs[0] !== undefined) {
      flags = Number(sortArgs[0]) | 0;
    }
    const ci = (flags & 1) !== 0;
    const desc = (flags & 2) !== 0;
    const uniqueSort = (flags & 4) !== 0;
    const returnIndexed = (flags & 8) !== 0;
    const numeric = (flags & 16) !== 0;
    const compareVals = (va, vb) => {
      let cmp = 0;
      if (cmpFn) {
        cmp = Number(vm._invokeValue(cmpFn, null, [va, vb])) || 0;
      } else if (numeric) {
        cmp = toAvm1Number(va) - toAvm1Number(vb);
      } else {
        let sa = String(va == null ? '' : va);
        let sb = String(vb == null ? '' : vb);
        if (ci) { sa = sa.toLowerCase(); sb = sb.toLowerCase(); }
        cmp = sa < sb ? -1 : (sa > sb ? 1 : 0);
      }
      return desc ? -cmp : cmp;
    };
    const indices = arr.map((_, i) => i);
    indices.sort((ia, ib) => compareVals(arr[ia], arr[ib]));
    if (uniqueSort) {
      for (let i = 1; i < indices.length; i++) {
        if (compareVals(arr[indices[i - 1]], arr[indices[i]]) === 0) return 0;
      }
    }
    if (returnIndexed) return indices;
    const copy = indices.map((i) => arr[i]);
    for (let i = 0; i < copy.length; i++) arr[i] = copy[i];
    return arr;
  }

  // Matrix math: [a, b, c, d, tx, ty]
  function mulMat(m1, m2) {
    return [
      m1[0] * m2[0] + m1[2] * m2[1],
      m1[1] * m2[0] + m1[3] * m2[1],
      m1[0] * m2[2] + m1[2] * m2[3],
      m1[1] * m2[2] + m1[3] * m2[3],
      m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
      m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
    ];
  }

  function mulMatInto(out, m1, m2) {
    const maths = _getMathsEngine();
    if (maths && typeof maths.mulMat2DInto === 'function') {
      return maths.mulMat2DInto(out, m1, m2);
    }
    const a0 = m1[0] * m2[0] + m1[2] * m2[1];
    const a1 = m1[1] * m2[0] + m1[3] * m2[1];
    const a2 = m1[0] * m2[2] + m1[2] * m2[3];
    const a3 = m1[1] * m2[2] + m1[3] * m2[3];
    const a4 = m1[0] * m2[4] + m1[2] * m2[5] + m1[4];
    const a5 = m1[1] * m2[4] + m1[3] * m2[5] + m1[5];
    out[0] = a0; out[1] = a1; out[2] = a2; out[3] = a3; out[4] = a4; out[5] = a5;
    return out;
  }

  function invertMat(m) {
    const det = m[0] * m[3] - m[1] * m[2];
    if (Math.abs(det) < 1e-9) return [1, 0, 0, 1, -m[4], -m[5]];
    const inv = 1 / det;
    return [
      m[3] * inv,
      -m[1] * inv,
      -m[2] * inv,
      m[0] * inv,
      (m[2] * m[5] - m[3] * m[4]) * inv,
      (m[1] * m[4] - m[0] * m[5]) * inv,
    ];
  }

  function invertMatInto(out, m) {
    const maths = _getMathsEngine();
    if (maths && typeof maths.invertMat2DInto === 'function') {
      return maths.invertMat2DInto(out, m);
    }
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
    const det = m0 * m3 - m1 * m2;
    if (Math.abs(det) < 1e-9) {
      out[0] = 1; out[1] = 0; out[2] = 0; out[3] = 1; out[4] = -m4; out[5] = -m5;
      return out;
    }
    const inv = 1 / det;
    out[0] = m3 * inv;
    out[1] = -m1 * inv;
    out[2] = -m2 * inv;
    out[3] = m0 * inv;
    out[4] = (m2 * m5 - m3 * m4) * inv;
    out[5] = (m1 * m4 - m0 * m5) * inv;
    return out;
  }

  function applyMatPt(m, x, y) {
    return {
      x: m[0] * x + m[2] * y + m[4],
      y: m[1] * x + m[3] * y + m[5],
    };
  }

  function decomposeMat(m) {
    if (!m) return { x: 0, y: 0, xscale: 100, yscale: 100, rotation: 0 };
    const a = m[0], b = m[1], c = m[2], d = m[3], tx = m[4], ty = m[5];
    const sx = Math.hypot(a, b);
    const det = a * d - b * c;
    let sy = Math.hypot(c, d);
    if (det < 0) sy = -sy;
    const rot = Math.atan2(b, a) * (180 / Math.PI);
    return {
      x: tx,
      y: ty,
      xscale: sx * 100,
      yscale: sy * 100,
      rotation: rot,
    };
  }

  function composeMatInto(out, x, y, xscale, yscale, rotation) {
    const rot = rotation || 0;
    const sx = (xscale === undefined ? 100 : xscale) / 100;
    const sy = (yscale === undefined ? 100 : yscale) / 100;
    if (rot === 0) {
      out[0] = sx;
      out[1] = 0;
      out[2] = 0;
      out[3] = sy;
      out[4] = x || 0;
      out[5] = y || 0;
      return out;
    }
    const rad = rot * (Math.PI / 180);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    out[0] = cos * sx;
    out[1] = sin * sx;
    out[2] = -sin * sy;
    out[3] = cos * sy;
    out[4] = x || 0;
    out[5] = y || 0;
    return out;
  }

  function composeMat(x, y, xscale, yscale, rotation) {
    const out = [1, 0, 0, 1, 0, 0];
    return composeMatInto(out, x, y, xscale, yscale, rotation);
  }

  function _resolveJump(offsetToIdx, instrs, total, targetByteOff) {
    const direct = offsetToIdx.get(targetByteOff);
    if (direct !== undefined) return direct;
    for (let k = 0; k < total; k++) {
      if (instrs[k].off >= targetByteOff) return k;
    }
    return total;
  }

  function decodeBytecodeSlice(bytes, start, end) {
    const instrs = [];
    const offsetToIdx = new Map();
    let pos = start;
    while (pos < end) {
      const off = pos;
      const code = bytes[pos++];
      if (code === 0) break;
      let len = 0;
      if (code >= 0x80) {
        if (pos + 1 >= end) break;
        len = readUI16(bytes, pos);
        pos += 2;
      }
      const pStart = pos;
      const pEnd = Math.min(end, pos + len);
      offsetToIdx.set(off, instrs.length);
      instrs.push({ off, end: pEnd, code, pStart, pEnd });
      pos = pEnd;
      // Skip inline nested bodies so an ActionEnd (0x00) inside a function or try block
      // never prematurely terminates decoding of the enclosing script block.
      if ((code === 0x9B || code === 0x8E) && pEnd - pStart >= 2) {
        const codeSize = readUI16(bytes, pEnd - 2);
        pos = Math.min(end, pEnd + codeSize);
      } else if (code === 0x8F && pEnd - pStart >= 7) {
        const trySize = readUI16(bytes, pStart + 1);
        const catchSize = readUI16(bytes, pStart + 3);
        const finallySize = readUI16(bytes, pStart + 5);
        pos = Math.min(end, pEnd + trySize + catchSize + finallySize);
      }
    }
    offsetToIdx.set(pos, instrs.length);
    return { bytes, start, end, instrs, offsetToIdx };
  }

  const CODE_TO_FLASH_KEY = S.CODE_TO_FLASH_KEY || {};
  function mapEventKeyToFlashCode(e) { return S.mapEventKeyToFlashCode ? S.mapEventKeyToFlashCode(e) : 0; }
  function createSvgEl(doc, tag) {
    if (doc && typeof doc.createElementNS === 'function') {
      return doc.createElementNS(SVG_NS, tag);
    }
    const attrs = new Map();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      nodeName: tag,
      nodeType: 1,
      id: '',
      attrs,
      children,
      childNodes: children,
      parentNode: null,
      style: {},
      _textContent: '',
      get textContent() { return this._textContent; },
      set textContent(v) { this._textContent = String(v == null ? '' : v); },
      setAttribute(k, v) {
        const s = String(v);
        attrs.set(k, s);
        if (k === 'id') this.id = s;
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) { attrs.delete(k); if (k === 'id') this.id = ''; },
      hasAttribute(k) { return attrs.has(k); },
      appendChild(child) {
        if (!child) return child;
        if (child.parentNode && child.parentNode !== this && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = children.indexOf(child);
        if (idx !== -1) {
          children.splice(idx, 1);
          child.parentNode = null;
        }
        return child;
      },
      insertBefore(child, ref) {
        if (!ref) return this.appendChild(child);
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        const idx = children.indexOf(ref);
        child.parentNode = this;
        if (idx === -1) children.push(child);
        else children.splice(idx, 0, child);
        return child;
      },
      replaceChildren(...nodes) {
        for (let i = 0; i < children.length; i++) children[i].parentNode = null;
        children.length = 0;
        for (let i = 0; i < nodes.length; i++) this.appendChild(nodes[i]);
      },
      addEventListener(ev, fn) {
        if (!this._listeners) this._listeners = new Map();
        if (!this._listeners.has(ev)) this._listeners.set(ev, []);
        this._listeners.get(ev).push(fn);
      },
      removeEventListener(ev, fn) {
        if (!this._listeners || !this._listeners.has(ev)) return;
        const arr = this._listeners.get(ev);
        const i = arr.indexOf(fn);
        if (i !== -1) arr.splice(i, 1);
      },
      dispatchEvent(ev) {
        const list = this._listeners && this._listeners.get(ev.type);
        if (list) {
          for (let i = 0; i < list.length; i++) list[i](ev);
        }
        return true;
      },
      cloneNode(deep) {
        const c = createSvgEl(null, tag);
        attrs.forEach((v, k) => c.setAttribute(k, v));
        c._textContent = this._textContent;
        if (deep) {
          for (let i = 0; i < children.length; i++) {
            c.appendChild(children[i].cloneNode(true));
          }
        }
        return c;
      },
      querySelector(sel) {
        if (!sel) return null;
        if (sel.startsWith('#')) {
          const tid = sel.slice(1);
          if (this.id === tid) return this;
          for (let i = 0; i < children.length; i++) {
            const hit = children[i].querySelector(sel);
            if (hit) return hit;
          }
          return null;
        }
        for (let i = 0; i < children.length; i++) {
          if (children[i].nodeName === sel || children[i].tagName === sel.toUpperCase()) return children[i];
          const hit = children[i].querySelector(sel);
          if (hit) return hit;
        }
        return null;
      },
    };
    return el;
  }

  const _FLAT_SVG_SHAPE_RE = /^(?:\s*<(path|rect|circle|ellipse|polygon|polyline|line)\b([^>]*?)\/>\s*)+$/i;
  const _OUTER_G_WRAP_RE = /^\s*<g\b[^>]*>([\s\S]*?)<\/g>\s*$/i;
  const _EMPTY_G_RE = /^\s*<g\b[^>]*\/>\s*$/i;
  const _SINGLE_TAG_RE = /<(path|rect|circle|ellipse|polygon|polyline|line)\b([^>]*?)\/>/gi;
  const _ATTR_RE = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;

  function parseSvgSnippetToNode(doc, svgSnippet) {
    if (!svgSnippet) return createSvgEl(doc, 'g');
    if (_EMPTY_G_RE.test(svgSnippet)) return createSvgEl(doc, 'g');
    let candidate = svgSnippet;
    const gWrap = _OUTER_G_WRAP_RE.exec(candidate);
    if (gWrap) candidate = gWrap[1];
    // Fast zero-DOMParser path for flat self-closing vector primitives emitted by swfAstParser
    if (!candidate.includes('&') && _FLAT_SVG_SHAPE_RE.test(candidate)) {
      const g = createSvgEl(doc, 'g');
      _SINGLE_TAG_RE.lastIndex = 0;
      let m;
      while ((m = _SINGLE_TAG_RE.exec(candidate)) !== null) {
        const node = createSvgEl(doc, m[1].toLowerCase());
        _ATTR_RE.lastIndex = 0;
        let am;
        while ((am = _ATTR_RE.exec(m[2])) !== null) {
          if (!/^on/i.test(am[1])) node.setAttribute(am[1], am[2]);
        }
        g.appendChild(node);
      }
      return g;
    }
    const wrapped = `<svg xmlns="${SVG_NS}">${svgSnippet}</svg>`;
    if (typeof DOMParser !== 'undefined' && doc && typeof doc.importNode === 'function') {
      try {
        if (!_sharedDomParser) _sharedDomParser = new DOMParser();
        const parsed = _sharedDomParser.parseFromString(wrapped, 'image/svg+xml');
        const root = parsed && parsed.documentElement;
        if (root && !root.querySelector('parsererror')) {
          // Strip unsafe elements/attrs defensively
          const bad = root.querySelectorAll('script, foreignObject');
          for (let i = 0; i < bad.length; i++) bad[i].remove();
          const all = root.querySelectorAll('*');
          for (let i = 0; i < all.length; i++) {
            const attrs = all[i].attributes;
            if (!attrs) continue;
            for (let j = attrs.length - 1; j >= 0; j--) {
              if (/^on/i.test(attrs[j].name)) all[i].removeAttribute(attrs[j].name);
            }
          }
          const g = createSvgEl(doc, 'g');
          while (root.firstChild) {
            g.appendChild(doc.importNode(root.firstChild, true));
          }
          return g;
        }
      } catch (_) {}
    }
    // Lightweight fallback parser for headless Node testing
    const g = createSvgEl(doc, 'g');
    const tagRe = /<(path|rect|circle|ellipse|polygon|polyline|line|text|g)\b([^>]*?)(\/?)>/gi;
    let m;
    while ((m = tagRe.exec(svgSnippet)) !== null) {
      const node = createSvgEl(doc, m[1].toLowerCase());
      const aRe = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
      let am;
      while ((am = aRe.exec(m[2])) !== null) {
        if (!/^on/i.test(am[1])) node.setAttribute(am[1], am[2]);
      }
      g.appendChild(node);
    }
    return g;
  }

  const NS = global.__AST_AVM1__ || {};
  Object.assign(NS, {
    SVG_NS,
    AS_DEPTH_OFFSET,
    MAX_OPS_PER_EXEC,
    TICK_OPS_BUDGET,
    BOOT_OPS_BUDGET,
    TICK_TIME_BUDGET_MS,
    BOOT_TIME_BUDGET_MS,
    MAX_CALL_DEPTH,
    MAX_LIVE_CLIPS,
    MAX_CHILDREN_PER_CLIP,
    MAX_DRAW_PATHS,
    MAX_TRACES,
    _nowMs,
    toAvm1Number,
    _isSwfDebugEnabled,
    _getSwfDebugSharedState,
    _countSubtreeElements,
    matEquals,
    CE_LOAD,
    CE_ENTER_FRAME,
    CE_UNLOAD,
    CE_MOUSE_MOVE,
    CE_MOUSE_DOWN,
    CE_MOUSE_UP,
    CE_KEY_DOWN,
    CE_KEY_UP,
    CE_DATA,
    CE_INITIALIZE,
    CE_PRESS,
    CE_RELEASE,
    CE_RELEASE_OUTSIDE,
    CE_ROLL_OVER,
    CE_ROLL_OUT,
    CE_DRAG_OVER,
    CE_DRAG_OUT,
    CE_KEY_PRESS,
    CE_CONSTRUCT,
    BTN_IDLE_TO_OVER_UP,
    BTN_OVER_UP_TO_IDLE,
    BTN_OVER_UP_TO_OVER_DOWN,
    BTN_OVER_DOWN_TO_OVER_UP,
    BTN_OVER_DOWN_TO_OUT_DOWN,
    BTN_OUT_DOWN_TO_OVER_DOWN,
    BTN_OUT_DOWN_TO_IDLE,
    BTN_IDLE_TO_OVER_DOWN,
    BTN_OVER_DOWN_TO_IDLE,
    PROP_BY_INDEX,
    BTN_KEY_TO_FLASH_CODE,
    decodeBase64ToBytes,
    decodeBase64Json,
    readCString,
    readUI16,
    readSI16,
    readSI32,
    readFloat32,
    readSwfDouble,
    fmtNum,
    EMPTY_ARR,
    IDENTITY_MAT,
    _invMatScratch,
    _invMatScratch2,
    _relMatScratch,
    _intervalScratch,
    _getMathsEngine,
    _lookupEventFn,
    _BUILTIN_PROTOS,
    _PROTO_CI_CACHE,
    _getBuiltinProtoCiMap,
    _flashArraySortOn,
    _flashArraySort,
    mulMat,
    mulMatInto,
    invertMat,
    invertMatInto,
    applyMatPt,
    decomposeMat,
    composeMatInto,
    composeMat,
    _resolveJump,
    decodeBytecodeSlice,
    CODE_TO_FLASH_KEY,
    mapEventKeyToFlashCode,
    createSvgEl,
    parseSvgSnippetToNode
  });
  global.__AST_AVM1__ = NS;
  if (typeof window !== "undefined") window.__AST_AVM1__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
