/**
 * static/player/ast-avm1-exec.js
 *
 * Pure-SVG AVM1 Micro-VM — Value Coercion, Property Resolution & ActionScript 1/2 Bytecode Interpreter.
 * Peer lazy module loaded after ast-avm1-stage.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null);
  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;
  const { AVM1TextField, AVM1Button, AVM1MovieClip } = NS;

  class _Avm1ExecMethods {
    // =========================================================================
    // AVM1 Value Coercion & Object / MovieClip Property Access
    // =========================================================================

    _toNum(v) {
      return toAvm1Number(v);
    }

    _toBool(v) {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
      if (v === null || v === undefined) return false;
      if (typeof v === 'string') {
        if (this.swfVer <= 6) {
          const n = Number(v);
          return !Number.isNaN(n) && n !== 0;
        }
        return v.length > 0;
      }
      return true;
    }

    _toStr(v) {
      if (typeof v === 'string') return v;
      if (v === undefined) return this.swfVer <= 6 ? '' : 'undefined';
      if (v === null) return 'null';
      if (v._isMovieClip) return v.getDotPath ? v.getDotPath() : v.getTargetPath();
      return String(v);
    }

    _resolveTargetPath(pathStr, baseClip) {
      if (pathStr && (pathStr._isMovieClip || pathStr._isTextField || pathStr._isButton)) return pathStr;
      let s = String(pathStr == null ? '' : pathStr).trim();
      if (!s || s === '.' || s === 'this') return baseClip || this.rootClip;
      if (s === '/' || s === '_root' || s === '_level0') return this.rootClip;

      const base = baseClip || this.rootClip;
      const cacheKey = `${base ? base._uid : 0}|${s}`;
      const cached = this._targetPathCache.get(cacheKey);
      if (cached && cached.v === this._treeVersion) {
        return cached.res;
      }

      // Normalize slash paths (/a/b, ../foo, ..) and dot paths (_root.a.b) without breaking ".."
      let cur = base;
      let work = s;
      if (work.startsWith('/')) {
        cur = this.rootClip;
        work = work.slice(1);
      }
      const slashParts = work.split('/');
      for (let si = 0; si < slashParts.length; si++) {
        if (!cur) return undefined;
        const sp = slashParts[si];
        if (!sp || sp === '.') continue;
        if (sp === '..') {
          cur = cur._parent || this.rootClip;
          continue;
        }
        const dotParts = sp.split('.');
        for (let di = 0; di < dotParts.length; di++) {
          if (!cur) return undefined;
          const p = dotParts[di];
          if (!p) continue;
          const pl = p.toLowerCase();
          if (pl === '_root' || pl === '_level0') {
            cur = this.rootClip;
          } else if (pl === '_parent') {
            cur = cur._parent || this.rootClip;
          } else if (pl === 'this') {
            continue;
          } else {
            cur = this._getMember(cur, p);
          }
        }
      }
      if (cur && (cur._isMovieClip || cur._isTextField || cur._isButton)) {
        if (this._targetPathCache.size >= 512) this._targetPathCache.clear();
        this._targetPathCache.set(cacheKey, { v: this._treeVersion, res: cur });
      }
      return cur;
    }

    _hasVariablePath(varName, baseClip) {
      const s = String(varName || '');
      if (!s) return false;
      const checkOnClip = (obj, prop) => {
        if (!obj || typeof obj !== 'object') return false;
        const bag = obj._isMovieClip ? obj._vars : obj;
        if (!bag) return false;
        if (prop in bag) return true;
        if (this.caseInsensitive) {
          const pl = prop.toLowerCase();
          for (const k in bag) {
            if (k.toLowerCase() === pl) return true;
          }
        }
        return false;
      };
      const colonIdx = s.indexOf(':');
      if (colonIdx !== -1) {
        const target = this._resolveTargetPath(s.slice(0, colonIdx), baseClip);
        return checkOnClip(target, s.slice(colonIdx + 1));
      }
      if (s.includes('.')) {
        const parts = s.split('.');
        let cur = this._getVariable(parts[0], baseClip, null, null);
        for (let i = 1; i < parts.length - 1; i++) {
          if (cur == null) return false;
          cur = this._getMember(cur, parts[i]);
        }
        return checkOnClip(cur, parts[parts.length - 1]);
      }
      if (checkOnClip(baseClip, s)) return true;
      if (baseClip !== this.rootClip && checkOnClip(this.rootClip, s)) return true;
      return checkOnClip(this._global, s);
    }

    _resolveVariablePath(varName, baseClip, scopes = null, withStack = null, thisObj = null) {
      const s = String(varName || '');
      const colonIdx = s.indexOf(':');
      if (colonIdx !== -1) {
        const targetPart = s.slice(0, colonIdx);
        const propPart = s.slice(colonIdx + 1);
        const target = this._resolveTargetPath(targetPart, baseClip);
        return target ? this._getMember(target, propPart) : undefined;
      }
      if (s.includes('/') || s === '..') {
        return this._resolveTargetPath(s, baseClip);
      }
      if (s.includes('.')) {
        const parts = s.split('.');
        let cur = this._getVariable(parts[0], baseClip, scopes, withStack, thisObj);
        for (let i = 1; i < parts.length; i++) {
          if (cur == null) return undefined;
          cur = this._getMember(cur, parts[i]);
        }
        return cur;
      }
      return this._getVariable(s, baseClip, scopes, withStack, thisObj);
    }

    _getClipProp(clip, prop) {
      const pl = String(prop).toLowerCase();
      switch (pl) {
        case '_x': return clip._x;
        case '_y': return clip._y;
        case '_xscale': return clip._xscale;
        case '_yscale': return clip._yscale;
        case '_rotation': return clip._rotation;
        case '_alpha': return clip._alpha;
        case '_visible': return Boolean(clip._visible);
        case '_width': return clip._isMovieClip ? clip.getWorldBBox(true).w : (clip._width || 0);
        case '_height': return clip._isMovieClip ? clip.getWorldBBox(true).h : (clip._height || 0);
        case '_currentframe': return clip._currentframe || 1;
        case '_totalframes': return clip._totalframes || 1;
        case '_framesloaded': return clip._totalframes || 1;
        case '_bytesloaded':
        case '_bytestotal': return this.program.fl || 4096;
        case '_name': return clip._name || '';
        case '_target': return clip._isMovieClip ? clip.getTargetPath() : '';
        case '_parent': return clip._parent || undefined;
        case '_root':
        case '_level0': return this.rootClip;
        case '_xmouse': {
          if (!clip._isMovieClip) return this._mouseX;
          const inv = invertMatInto(_invMatScratch, clip.getWorldMatrix());
          return inv[0] * this._mouseX + inv[2] * this._mouseY + inv[4];
        }
        case '_ymouse': {
          if (!clip._isMovieClip) return this._mouseY;
          const inv = invertMatInto(_invMatScratch, clip.getWorldMatrix());
          return inv[1] * this._mouseX + inv[3] * this._mouseY + inv[5];
        }
        case '_droptarget': return clip._isMovieClip ? (clip._droptarget || '') : '';
        case '_url': return 'file:///swf';
        case '_quality': return this._quality || 'HIGH';
        case '_highquality': return this._quality === 'LOW' ? 0 : 1;
        case 'blendmode': return clip._blendMode || 'normal';
        case 'filters': return Array.isArray(clip._filters) ? clip._filters.slice() : [];
        case 'scale9grid': return clip._scale9Grid
          ? { x: clip._scale9Grid.x, y: clip._scale9Grid.y, width: clip._scale9Grid.width, height: clip._scale9Grid.height }
          : null;
        case 'transform': return this._getOrCreateClipTransform ? this._getOrCreateClipTransform(clip) : undefined;
        case '_focusrect': return true;
        case '_soundbuftime': return 5;
        default: return undefined;
      }
    }

    _setClipProp(clip, prop, val) {
      const pl = String(prop).toLowerCase();
      switch (pl) {
        case '_x': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_x'); if (clip._x !== n || !clip._scriptModifiedTransform || clip._customMatrix) { clip._customMatrix = null; clip._x = n; clip._scriptModifiedTransform = true; if (clip._markTransformDirty) { clip._markTransformDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case '_y': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_y'); if (clip._y !== n || !clip._scriptModifiedTransform || clip._customMatrix) { clip._customMatrix = null; clip._y = n; clip._scriptModifiedTransform = true; if (clip._markTransformDirty) { clip._markTransformDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case '_xscale': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_xscale'); if (clip._xscale !== n || !clip._scriptModifiedTransform || clip._customMatrix) { clip._customMatrix = null; clip._xscale = n; clip._scriptModifiedTransform = true; if (clip._markTransformDirty) { clip._markTransformDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case '_yscale': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_yscale'); if (clip._yscale !== n || !clip._scriptModifiedTransform || clip._customMatrix) { clip._customMatrix = null; clip._yscale = n; clip._scriptModifiedTransform = true; if (clip._markTransformDirty) { clip._markTransformDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case '_rotation': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_rotation'); if (clip._rotation !== n || !clip._scriptModifiedTransform || clip._customMatrix) { clip._customMatrix = null; clip._rotation = n; clip._scriptModifiedTransform = true; if (clip._markTransformDirty) { clip._markTransformDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case '_alpha': { const n = toAvm1Number(val); if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_alpha'); if (clip._alpha !== n || !clip._scriptModifiedAlpha) { clip._alpha = n; clip._scriptModifiedAlpha = true; if (clip._markSvgDirty) clip._markSvgDirty(); else clip.commitSvg(); } return true; }
        case '_visible': { const b = this._toBool(val); clip._scriptModifiedVisible = true; if (clip._visible !== b) { clip._visible = b; if (clip._markSubtreeDirty) { clip._markSubtreeDirty(); clip._markSvgDirty(); } else clip.commitSvg(); } return true; }
        case 'blendmode': { const name = this._normalizeBlendModeName(val); clip._blendMode = name; clip._scriptModifiedBlendMode = true; if (clip.svgEl) this._applyBlendMode(clip.svgEl, name); return true; }
        case 'filters': {
          clip._filters = Array.isArray(val) ? val.slice() : [];
          clip._scriptModifiedFilters = true;
          if (clip.svgEl) this._applyVisualFx(clip.svgEl, clip._scriptColorTransform || clip.svgEl._swfFxCx || null, clip._filters.length > 0 ? clip._filters : null);
          return true;
        }
        case 'scale9grid': {
          const nextS9 = (S && typeof S.normalizeScale9Grid === 'function') ? S.normalizeScale9Grid(val) : null;
          clip._scale9Grid = nextS9;
          clip._s9Dirty = true;
          if (clip._markSvgDirty) clip._markSvgDirty(); else if (clip.commitSvg) clip.commitSvg();
          return true;
        }
        case 'transform': {
          if (val && typeof val === 'object' && this._getOrCreateClipTransform) {
            const tr = this._getOrCreateClipTransform(clip);
            if (val.colorTransform) tr.colorTransform = val.colorTransform;
            if (val.matrix) tr.matrix = val.matrix;
          }
          return true;
        }
        case '_quality': this.setQuality(val); return true;
        case '_highquality': this.setQuality(Number(val) === 0 ? 'LOW' : 'HIGH'); return true;
        case '_name': clip._name = this._toStr(val); this._treeVersion++; return true;
        case '_width': {
          if (clip._isMovieClip) {
            const bb = clip.getLocalBBox(0, true);
            if (bb.w > 0) {
              const n = toAvm1Number(val);
              if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_width');
              clip._xscale = (n / bb.w) * 100;
              clip._scriptModifiedTransform = true;
              clip._markTransformDirty();
              clip._markSvgDirty();
            }
          } else if (clip._isTextField) {
            const n = toAvm1Number(val);
            if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_width');
            clip._width = n;
          }
          return true;
        }
        case '_height': {
          if (clip._isMovieClip) {
            const bb = clip.getLocalBBox(0, true);
            if (bb.h > 0) {
              const n = toAvm1Number(val);
              if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_height');
              clip._yscale = (n / bb.h) * 100;
              clip._scriptModifiedTransform = true;
              clip._markTransformDirty();
              clip._markSvgDirty();
            }
          } else if (clip._isTextField) {
            const n = toAvm1Number(val);
            if (Number.isNaN(n)) this._recordDbgNanFault(clip, '_height');
            clip._height = n;
          }
          return true;
        }
        default: return false;
      }
    }

    _getClipMethod(clip, name) {
      const vm = this;
      switch (name) {
        case 'play': return () => clip.play();
        case 'stop': return () => clip.stop();
        case 'gotoAndPlay': return (a, b) => {
          const target = b !== undefined && !clip._labelMap.has(String(a == null ? '' : a).trim().toLowerCase()) ? b : a;
          clip.gotoAndPlay(target);
        };
        case 'gotoAndStop': return (a, b) => {
          const target = b !== undefined && !clip._labelMap.has(String(a == null ? '' : a).trim().toLowerCase()) ? b : a;
          clip.gotoAndStop(target);
        };
        case 'nextFrame': return () => clip.nextFrame();
        case 'prevFrame': return () => clip.prevFrame();
        case 'attachMovie': return (lnk, nm, d, init) => clip.attachMovie(lnk, nm, d, init);
        case 'attachBitmap': return (bmp, d, snap, smooth) => clip.attachBitmap(bmp, d, snap, smooth);
        case 'duplicateMovieClip': return (nm, d, init) => clip.duplicateMovieClip(nm, d, init);
        case 'createEmptyMovieClip': return (nm, d) => clip.createEmptyMovieClip(nm, d);
        case 'createTextField': return (nm, d, x, y, w, h) => clip.createTextField(nm, d, x, y, w, h);
        case 'removeMovieClip': return () => clip.removeMovieClip();
        case 'unloadMovie': return () => clip.removeMovieClip();
        case 'loadMovie': return (url) => {
          if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`loadMovie(${String(url || '').slice(0, 64)})`);
        };
        case 'loadVariables': return (url) => {
          if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`loadVariables(${String(url || '').slice(0, 64)})`);
        };
        case 'swapDepths': return (t) => clip.swapDepths(t);
        case 'getNextHighestDepth': return () => clip.getNextHighestDepth();
        case 'getInstanceAtDepth': return (d) => clip.getInstanceAtDepth(d);
        case 'getDepth': return () => clip.getDepth();
        case 'getSWFVersion': return () => vm.swfVer || 8;
        case 'hitTest': return (a, b, c) => clip.hitTest(a, b, c);
        case 'getBounds': return (s) => clip.getBounds(s);
        case 'localToGlobal': return (p) => clip.localToGlobal(p);
        case 'globalToLocal': return (p) => clip.globalToLocal(p);
        case 'startDrag': return (lc, l, t, r, b) => vm.startDragClip(clip, vm._toBool(lc), l, t, r, b);
        case 'stopDrag': return () => vm.stopDragClip();
        case 'getBytesLoaded': return () => vm.program.fl || 4096;
        case 'getBytesTotal': return () => vm.program.fl || 4096;
        case 'clear': return () => clip.clear();
        case 'lineStyle': return (t, rgb, a) => clip.lineStyle(t, rgb, a);
        case 'beginFill': return (rgb, a) => clip.beginFill(rgb, a);
        case 'endFill': return () => clip.endFill();
        case 'moveTo': return (x, y) => clip.moveTo(x, y);
        case 'lineTo': return (x, y) => clip.lineTo(x, y);
        case 'curveTo': return (cx, cy, ax, ay) => clip.curveTo(cx, cy, ax, ay);
        case 'setMask': return (m) => clip.setMask(m);
        default: return undefined;
      }
    }

    _addProperty(target, propName, getter, setter) {
      if (!target || (typeof target !== 'object' && typeof target !== 'function')) return false;
      const name = String(propName || '');
      if (!name || typeof getter !== 'function') return false;
      let map = this._accessors.get(target);
      if (!map) {
        map = new Map();
        this._accessors.set(target, map);
      }
      const key = this.caseInsensitive ? name.toLowerCase() : name;
      map.set(key, {
        get: getter,
        set: typeof setter === 'function' ? setter : null,
        name,
      });
      this._hasAnyAccessors = true;
      return true;
    }

    _findAccessor(obj, key) {
      if (!this._hasAnyAccessors || !obj || (typeof obj !== 'object' && typeof obj !== 'function')) return null;
      const lookup = this.caseInsensitive ? key.toLowerCase() : key;
      const checkMap = (holder) => {
        const m = holder ? this._accessors.get(holder) : null;
        return m ? (m.get(lookup) || null) : null;
      };
      const own = checkMap(obj);
      if (own) return own;
      if (obj._isMovieClip) {
        let p = obj._proto;
        let guard = 0;
        while (p && guard++ < 16) {
          const hit = checkMap(p);
          if (hit) return hit;
          p = Object.getPrototypeOf(p);
        }
        return checkMap(this._mcProto);
      }
      let p = Object.getPrototypeOf(obj);
      let guard = 0;
      while (p && guard++ < 16) {
        const hit = checkMap(p);
        if (hit) return hit;
        p = Object.getPrototypeOf(p);
      }
      return null;
    }

    _isInstanceOf(obj, ctor) {
      if (typeof ctor !== 'function' || obj == null) return false;
      if (obj._isMovieClip) {
        if (ctor === this._global.MovieClip || ctor === this._global.Object) return true;
        if (ctor.prototype && obj._proto) {
          return obj._proto === ctor.prototype || ctor.prototype.isPrototypeOf(obj._proto);
        }
        return false;
      }
      if (obj._isTextField && (ctor === this._global.TextField || ctor === this._global.Object)) return true;
      try {
        return obj instanceof ctor;
      } catch (_) {
        return false;
      }
    }

    _getMember(obj, propName) {
      if (obj === null || obj === undefined) return undefined;
      const key = String(propName);

      if (obj._isMovieClip) {
        if (key === '__proto__' || (this.caseInsensitive && key.toLowerCase() === '__proto__')) {
          return obj._proto || this._mcProto;
        }
        if (key === 'addProperty' || (this.caseInsensitive && key.toLowerCase() === 'addproperty')) {
          return (p, g, s) => this._addProperty(obj, p, g, s);
        }
        if (key.startsWith('_')) {
          const special = this._getClipProp(obj, key);
          if (special !== undefined) return special;
        }
        const kl0 = key.toLowerCase();
        if (kl0 === 'filters' || kl0 === 'blendmode' || kl0 === 'scale9grid' || kl0 === 'transform') {
          return this._getClipProp(obj, kl0);
        }
        if (key === 'enabled') return obj.enabled;
        if (key === 'useHandCursor') return obj.useHandCursor;
        if (this._hasAnyAccessors) {
          const acc = this._findAccessor(obj, key);
          if (acc && acc.get) return this._invokeValue(acc.get, obj, EMPTY_ARR);
        }
        // Own defined variables first (never let an uninitialized `var foo;` = undefined shadow a named child clip)
        if (key in obj._vars && obj._vars[key] !== undefined) return obj._vars[key];
        if (this.caseInsensitive) {
          const kl = key.toLowerCase();
          for (const k in obj._vars) {
            if (k.toLowerCase() === kl && obj._vars[k] !== undefined) return obj._vars[k];
          }
        }
        // Named child MovieClip / Button / TextField
        const child = obj.getChildByName(key);
        if (child !== undefined) return child;
        // Built-in MovieClip methods
        const m = this._getClipMethod(obj, key);
        if (m !== undefined) return m;
        if (this.caseInsensitive) {
          const kl = key.toLowerCase();
          const mcMethods = [
            'play', 'stop', 'gotoAndPlay', 'gotoAndStop', 'nextFrame', 'prevFrame',
            'attachMovie', 'attachBitmap', 'duplicateMovieClip', 'createEmptyMovieClip', 'createTextField', 'removeMovieClip',
            'unloadMovie', 'swapDepths', 'getNextHighestDepth', 'getInstanceAtDepth', 'getDepth', 'getSWFVersion', 'hitTest',
            'getBounds', 'localToGlobal', 'globalToLocal', 'startDrag', 'stopDrag',
            'getBytesLoaded', 'getBytesTotal', 'clear', 'lineStyle', 'beginFill', 'endFill',
            'moveTo', 'lineTo', 'curveTo', 'setMask'
          ];
          for (let i = 0; i < mcMethods.length; i++) {
            if (mcMethods[i].toLowerCase() === kl) return this._getClipMethod(obj, mcMethods[i]);
          }
        }
        // Registered AS2 class prototype (Object.registerClass) and MovieClip.prototype
        if (obj._proto && typeof obj._proto === 'object') {
          if (key in obj._proto) return obj._proto[key];
          if (this.caseInsensitive) {
            const kl = key.toLowerCase();
            for (const k in obj._proto) {
              if (k.toLowerCase() === kl) return obj._proto[k];
            }
          }
        }
        if (this._mcProto) {
          if (key in this._mcProto) return this._mcProto[key];
          if (this.caseInsensitive) {
            const kl = key.toLowerCase();
            for (const k in this._mcProto) {
              if (k.toLowerCase() === kl) return this._mcProto[k];
            }
          }
        }
        return undefined;
      }

      if (obj._isTextField || obj._isButton) {
        if (key.startsWith('_')) {
          const special = this._getClipProp(obj, key);
          if (special !== undefined) return special;
        }
        if (key in obj) return obj[key];
        if (this.caseInsensitive) {
          const kl = key.toLowerCase();
          for (const k in obj) {
            if (k.toLowerCase() === kl) return obj[k];
          }
        }
        return undefined;
      }

      // Primitives (string, number, boolean): NEVER use `in` operator on JS primitives!
      const objType = typeof obj;
      if (objType !== 'object' && objType !== 'function') {
        const direct = obj[key];
        if (direct !== undefined) return direct;
        if (this.caseInsensitive) {
          const kl = key.toLowerCase();
          if (objType === 'string' && kl === 'length') return obj.length;
          const proto = objType === 'string'
            ? String.prototype
            : (objType === 'number' ? Number.prototype : (objType === 'boolean' ? Boolean.prototype : null));
          const ciMap = _getBuiltinProtoCiMap(proto);
          if (ciMap && kl in ciMap) return obj[ciMap[kl]];
        }
        return undefined;
      }

      if (obj._isAvm1Super) {
        return obj._proto ? this._getMember(obj._proto, key) : undefined;
      }

      // VM-isolated Object.prototype.addProperty (supports AS1/AS2 getters/setters without mutating JS Object.prototype)
      if ((key === 'addProperty' || (this.caseInsensitive && key.toLowerCase() === 'addproperty')) && !Object.prototype.hasOwnProperty.call(obj, key)) {
        return (p, g, s) => this._addProperty(obj, p, g, s);
      }

      if (this._hasAnyAccessors) {
        const acc = this._findAccessor(obj, key);
        if (acc && acc.get) return this._invokeValue(acc.get, obj, EMPTY_ARR);
      }

      // Flash Array.prototype.sort / sortOn shims (without mutating global Array.prototype)
      if (Array.isArray(obj)) {
        const kl = this.caseInsensitive ? key.toLowerCase() : key;
        if (kl === 'sortOn' || (this.caseInsensitive && kl === 'sorton')) {
          if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
          return (fields, options) => _flashArraySortOn(obj, fields, options);
        }
        if (kl === 'sort') {
          if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
          return (...sortArgs) => _flashArraySort(this, obj, ...sortArgs);
        }
      }

      // Standard JS Array / Object / Math / Function / Date
      if (key in obj) return obj[key];
      if (this.caseInsensitive) {
        const kl = key.toLowerCase();
        const ownNames = Object.getOwnPropertyNames(obj);
        for (let i = 0; i < ownNames.length; i++) {
          if (ownNames[i].toLowerCase() === kl) return obj[ownNames[i]];
        }
        let proto = Object.getPrototypeOf(obj);
        while (proto) {
          const ciMap = _getBuiltinProtoCiMap(proto);
          if (ciMap) {
            if (kl in ciMap) return obj[ciMap[kl]];
            break;
          }
          const pNames = Object.getOwnPropertyNames(proto);
          for (let i = 0; i < pNames.length; i++) {
            if (pNames[i].toLowerCase() === kl) return obj[pNames[i]];
          }
          proto = Object.getPrototypeOf(proto);
        }
      }
      return obj[key];
    }

    _setMember(obj, propName, val) {
      if (obj === null || obj === undefined) return;
      if (obj === this._mcProto) this._mcProtoEfTick = -1;
      const key = String(propName);
      if (typeof val === 'number' && Number.isNaN(val)) {
        this._recordDbgNanFault(obj, key);
      }

      if (obj._isMovieClip) {
        const kl = key.toLowerCase();
        if (kl === '__proto__') {
          obj._proto = (val && typeof val === 'object') ? val : null;
          if (typeof obj._markStepActive === 'function') obj._markStepActive();
          if (obj._hasInteractiveHandler()) obj._ensurePointerListeners();
          return;
        }
        if (key.startsWith('_') && this._setClipProp(obj, key, val)) return;
        if ((kl === 'filters' || kl === 'blendmode' || kl === 'scale9grid' || kl === 'transform') && this._setClipProp(obj, kl, val)) {
          return;
        }
        if (kl === 'enabled') {
          obj.enabled = this._toBool(val);
          obj._syncPointerEvents();
          return;
        }
        if (kl === 'usehandcursor') {
          obj.useHandCursor = this._toBool(val);
          obj._syncPointerEvents();
          return;
        }
        if (this._hasAnyAccessors) {
          const acc = this._findAccessor(obj, key);
          if (acc) {
            if (acc.set) this._invokeValue(acc.set, obj, [val]);
            return;
          }
        }
        const isPtrHandler = (
          kl === 'onpress' ||
          kl === 'onrelease' ||
          kl === 'onreleaseoutside' ||
          kl === 'onrollover' ||
          kl === 'onrollout' ||
          kl === 'ondragover' ||
          kl === 'ondragout'
        );
        const isEfHandler = kl === 'onenterframe';
        if (this.caseInsensitive) {
          for (const k in obj._vars) {
            if (k.toLowerCase() === kl) {
              obj._vars[k] = val;
              if (isEfHandler && val && typeof obj._markStepActive === 'function') obj._markStepActive();
              if (isPtrHandler) obj._ensurePointerListeners();
              return;
            }
          }
        }
        obj._vars[key] = val;
        if (isEfHandler && val && typeof obj._markStepActive === 'function') {
          obj._markStepActive();
        }
        if (isPtrHandler) {
          obj._ensurePointerListeners();
        }
        return;
      }

      if (obj._isTextField || obj._isButton) {
        if (key.startsWith('_') && this._setClipProp(obj, key, val)) return;
        if (obj._isButton) {
          const kl = key.toLowerCase();
          if (kl === 'enabled') {
            obj.enabled = this._toBool(val);
            obj.commitSvg();
            return;
          }
          const btnCanonical = {
            onpress: 'onPress',
            onrelease: 'onRelease',
            onreleaseoutside: 'onReleaseOutside',
            onrollover: 'onRollOver',
            onrollout: 'onRollOut',
            ondragover: 'onDragOver',
            ondragout: 'onDragOut',
          }[kl];
          if (btnCanonical) {
            obj[btnCanonical] = val;
            return;
          }
        }
        obj[key] = val;
        return;
      }

      if (typeof obj === 'object' || typeof obj === 'function') {
        if ((key === 'onEnterFrame' || (this.caseInsensitive && key.toLowerCase() === 'onenterframe')) && typeof val === 'function') {
          this._anyProtoHasEf = true;
        }
        if (this._hasAnyAccessors) {
          const acc = this._findAccessor(obj, key);
          if (acc) {
            if (acc.set) this._invokeValue(acc.set, obj, [val]);
            return;
          }
        }
        if (this.caseInsensitive && !Array.isArray(obj)) {
          const kl = key.toLowerCase();
          const keys = Object.keys(obj);
          for (let i = 0; i < keys.length; i++) {
            if (keys[i].toLowerCase() === kl) {
              obj[keys[i]] = val;
              return;
            }
          }
        }
        obj[key] = val;
      }
    }

    _resolveVariableWithReceiver(name, targetClip, scopes, withStack, thisObj) {
      const key = String(name || '');
      const fallbackReceiver = targetClip || this.rootClip;
      if (!key) return { value: undefined, receiver: fallbackReceiver };

      if (key.includes(':')) {
        return { value: this._resolveVariablePath(key, targetClip, scopes, withStack, thisObj), receiver: fallbackReceiver };
      }

      if (key.includes('/') || key === '..') {
        const resolved = this._resolveTargetPath(key, targetClip);
        return { value: resolved, receiver: (resolved && resolved._parent) || fallbackReceiver };
      }

      const kl = key.toLowerCase();
      if (kl === '_root' || kl === '_level0') return { value: this.rootClip, receiver: fallbackReceiver };
      if (kl === '_global') return { value: this._global, receiver: fallbackReceiver };
      if (kl === 'this') return { value: (thisObj !== undefined && thisObj !== null) ? thisObj : targetClip, receiver: fallbackReceiver };
      if (kl === '_parent') return { value: targetClip ? targetClip._parent : undefined, receiver: fallbackReceiver };

      // 1. With stack (innermost first)
      if (withStack && withStack.length > 0) {
        for (let i = withStack.length - 1; i >= 0; i--) {
          const wObj = withStack[i];
          const v = this._getMember(wObj, key);
          if (v !== undefined) return { value: v, receiver: wObj };
        }
      }

      // 2. Local lexical scope chain (innermost first)
      if (scopes && scopes.length > 0) {
        for (let i = scopes.length - 1; i >= 0; i--) {
          const sc = scopes[i];
          if (key in sc) return { value: sc[key], receiver: thisObj || fallbackReceiver };
          if (this.caseInsensitive) {
            for (const k in sc) {
              if (k.toLowerCase() === kl) return { value: sc[k], receiver: thisObj || fallbackReceiver };
            }
          }
        }
      }

      // 3. Active non-MovieClip thisObj members (AS2 class/listener methods)
      if (thisObj && !thisObj._isMovieClip && !thisObj._isButton && thisObj !== targetClip && typeof thisObj === 'object') {
        const tv = this._getMember(thisObj, key);
        if (tv !== undefined) return { value: tv, receiver: thisObj };
      }

      // 4. Target clip vars, children, special props, methods
      if (targetClip) {
        const v = this._getMember(targetClip, key);
        if (v !== undefined) return { value: v, receiver: targetClip };
      }

      // 5. _root (if different from targetClip)
      if (targetClip !== this.rootClip) {
        const rv = this._getMember(this.rootClip, key);
        if (rv !== undefined) return { value: rv, receiver: this.rootClip };
      }

      // 6. _global built-ins
      if (key in this._global) return { value: this._global[key], receiver: thisObj || fallbackReceiver };
      if (this.caseInsensitive) {
        for (const k in this._global) {
          if (k.toLowerCase() === kl) return { value: this._global[k], receiver: thisObj || fallbackReceiver };
        }
      }

      // 7. Fallback for dot-path variable names (e.g. "_root.preloader.pct")
      if (key.includes('.')) {
        return { value: this._resolveVariablePath(key, targetClip, scopes, withStack, thisObj), receiver: fallbackReceiver };
      }

      return { value: undefined, receiver: fallbackReceiver };
    }

    _getVariable(name, targetClip, scopes, withStack, thisObj) {
      return this._resolveVariableWithReceiver(name, targetClip, scopes, withStack, thisObj).value;
    }

    _setVariable(name, val, targetClip, scopes, withStack, thisObj) {
      const key = String(name || '');
      if (!key) return;

      // Handle colon paths ("/:score", "../:hp", ":localVar")
      const colonIdx = key.indexOf(':');
      if (colonIdx !== -1) {
        const targetPart = key.slice(0, colonIdx);
        const propPart = key.slice(colonIdx + 1);
        const tgt = this._resolveTargetPath(targetPart, targetClip);
        if (tgt) this._setMember(tgt, propPart, val);
        return;
      }

      // Handle Flash 4/5 slash variable paths ("/score", "../ready")
      if (key.includes('/')) {
        const lastSlash = key.lastIndexOf('/');
        const targetPart = key.slice(0, lastSlash) || '/';
        const propPart = key.slice(lastSlash + 1);
        if (propPart) {
          const tgt = this._resolveTargetPath(targetPart, targetClip);
          if (tgt) this._setMember(tgt, propPart, val);
          return;
        }
      }

      // Handle dot paths ("_root.answer", "_parent.score", "quiz.ans")
      if (key.includes('.')) {
        const parts = key.split('.');
        let cur = this._getVariable(parts[0], targetClip, scopes, withStack, thisObj);
        for (let i = 1; i < parts.length - 1; i++) {
          if (cur == null) return;
          cur = this._getMember(cur, parts[i]);
        }
        if (cur && typeof cur === 'object') {
          this._setMember(cur, parts[parts.length - 1], val);
          return;
        }
      }

      // 1. If variable exists in an active with-object, update it there
      if (withStack && withStack.length > 0) {
        for (let i = withStack.length - 1; i >= 0; i--) {
          const wObj = withStack[i];
          if (this._getMember(wObj, key) !== undefined) {
            this._setMember(wObj, key, val);
            return;
          }
        }
      }

      // 2. If variable exists in a local lexical scope, update it there
      if (scopes && scopes.length > 0) {
        const kl = this.caseInsensitive ? key.toLowerCase() : null;
        for (let i = scopes.length - 1; i >= 0; i--) {
          const sc = scopes[i];
          if (key in sc) {
            if (typeof val === 'number' && isNaN(val) && _isSwfDebugEnabled()) {
              this._recordDbgNanFault(targetClip, key);
            }
            sc[key] = val;
            return;
          }
          if (this.caseInsensitive) {
            for (const k in sc) {
              if (k.toLowerCase() === kl) {
                if (typeof val === 'number' && isNaN(val) && _isSwfDebugEnabled()) {
                  this._recordDbgNanFault(targetClip, k);
                }
                sc[k] = val;
                return;
              }
            }
          }
        }
      }

      // 3. If variable already exists on active non-MovieClip thisObj (AS2 class instance), update it there
      if (thisObj && !thisObj._isMovieClip && !thisObj._isButton && thisObj !== targetClip && typeof thisObj === 'object' && this._getMember(thisObj, key) !== undefined) {
        this._setMember(thisObj, key, val);
        return;
      }

      // 4. Otherwise set on active target clip (if valid; null means tellTarget missed so safely no-op)
      if (targetClip === null) return;
      this._setMember(targetClip || this.rootClip, key, val);
    }

    _recordRuntimeError(err) {
      const msg = err && err.message ? String(err.message) : String(err);
      if (this._dbgRuntimeErrors && !this._dbgRuntimeErrorSet.has(msg)) {
        this._dbgRuntimeErrorSet.add(msg);
        if (this._dbgRuntimeErrors.length < 16) this._dbgRuntimeErrors.push(msg);
        if (this._dbgRuntimeErrors.length <= 3) {
          console.warn('[AST AVM1] Non-fatal call fault:', err);
        }
      }
    }

    _invokeValue(fn, thisObj, args, superBaseProto) {
      if (fn && fn._isAvm1Super) {
        const sProto = fn._proto;
        const sThis = fn._thisObj || thisObj || this.rootClip;
        const superCtor = sProto && typeof sProto.constructor === 'function' ? sProto.constructor : null;
        if (!superCtor) return undefined;
        return this._invokeValue(superCtor, sThis, args, sProto);
      }
      if (typeof fn !== 'function') return undefined;
      if (this._callDepth >= MAX_CALL_DEPTH) return undefined;
      this._callDepth++;
      try {
        if (fn._isAvm1Fn) {
          return this._callAvm1Function(fn, thisObj, args, superBaseProto);
        }
        return fn.apply(thisObj, args);
      } catch (err) {
        this._recordRuntimeError(err);
        return undefined;
      } finally {
        this._callDepth--;
      }
    }

    _acquireRegs(minLen) {
      const pool = this._regsPool;
      let regs = pool.length > 0 ? pool.pop() : new Array(minLen);
      if (regs.length < minLen) regs.length = minLen;
      return regs;
    }

    _releaseRegs(regs) {
      if (!regs) return;
      for (let i = 0; i < regs.length; i++) regs[i] = undefined;
      if (regs.length <= 32 && this._regsPool.length < 64) {
        this._regsPool.push(regs);
      }
    }

    _createSuperObj(thisObj, superBaseProto) {
      if (!thisObj || typeof thisObj !== 'object') return undefined;
      let ownProto = superBaseProto;
      if (!ownProto) {
        ownProto = thisObj._isMovieClip ? (thisObj._proto || this._mcProto) : Object.getPrototypeOf(thisObj);
      }
      const nextProto = ownProto ? Object.getPrototypeOf(ownProto) : null;
      return {
        _isAvm1Super: true,
        _thisObj: thisObj,
        _proto: nextProto || null,
      };
    }

    _callAvm1Function(fn, thisObj, args, superBaseProto) {
      // Flash AVM1 spec: base_clip (targetClip) is the MovieClip where the function was defined,
      // while `this` is `thisObj`. Fallback to thisObj/rootClip only if _defClip is absent or removed.
      const targetClip = (fn._defClip && !fn._defClip._removed)
        ? fn._defClip
        : ((thisObj && thisObj._isMovieClip && !thisObj._removed)
          ? thisObj
          : (thisObj && thisObj._isButton && thisObj._parent && !thisObj._parent._removed)
          ? thisObj._parent
          : this.rootClip);
      const localScope = Object.create(null);
      const regLen = Math.max(4, fn._regCount || 4);
      const regs = this._acquireRegs(regLen);

      const needArgsObj = !fn._isFn2 || fn._preloadArguments || !fn._suppressArguments;
      let argsObj = null;
      if (needArgsObj) {
        argsObj = args.length > 0 ? args.slice() : [];
        argsObj.callee = fn;
      }

      if (fn._isFn2) {
        let r = 1;
        if (fn._preloadThis) regs[r++] = thisObj;
        else if (!fn._suppressThis) localScope.this = thisObj;
        if (fn._preloadArguments) regs[r++] = argsObj;
        else if (!fn._suppressArguments) localScope.arguments = argsObj;
        if (fn._preloadSuper) {
          regs[r++] = this._createSuperObj(thisObj, superBaseProto);
        } else if (!fn._suppressSuper) {
          localScope.super = this._createSuperObj(thisObj, superBaseProto);
        }
        if (fn._preloadRoot) regs[r++] = this.rootClip;
        if (fn._preloadParent) regs[r++] = targetClip ? targetClip._parent : undefined;
        if (fn._preloadGlobal) regs[r++] = this._global;

        const params = fn._params;
        for (let i = 0; i < params.length; i++) {
          const p = params[i];
          const val = i < args.length ? args[i] : undefined;
          if (p.reg > 0) regs[p.reg] = val;
          else if (p.name) localScope[p.name] = val;
        }
      } else {
        localScope.arguments = argsObj;
        localScope.super = this._createSuperObj(thisObj, superBaseProto);
        const params = fn._params;
        for (let i = 0; i < params.length; i++) {
          const pName = params[i];
          if (pName) localScope[pName] = i < args.length ? args[i] : undefined;
        }
      }

      const cScopes = fn._closureScopes;
      let nextScopes;
      if (!cScopes || cScopes.length === 0) {
        nextScopes = [localScope];
      } else {
        nextScopes = new Array(cScopes.length + 1);
        for (let i = 0; i < cScopes.length; i++) nextScopes[i] = cScopes[i];
        nextScopes[cScopes.length] = localScope;
      }
      try {
        return this._runDecoded(
          fn._bodyDecoded,
          targetClip,
          thisObj || targetClip,
          nextScopes,
          regs,
          fn._constPool || EMPTY_ARR,
          null,
          fn._closureWith || null
        );
      } finally {
        this._releaseRegs(regs);
      }
    }

    _avm1Equals2(b, a) {
      if (this.swfVer <= 5) {
        if ((b === undefined || b === null) && (a === undefined || a === null)) return true;
        if (b === undefined || b === null) return a === 0 || a === '' || a === false;
        if (a === undefined || a === null) return b === 0 || b === '' || b === false;
      }
      // eslint-disable-next-line eqeqeq
      return b == a;
    }

    // =========================================================================
    // AVM1 Bytecode Interpreter Core
    // =========================================================================

    execBytecode(b64, targetClip) {
      if (!b64) return undefined;
      let decoded = this._decodedCache.get(b64);
      if (!decoded) {
        const bytes = decodeBase64ToBytes(b64);
        decoded = decodeBytecodeSlice(bytes, 0, bytes.length);
        this._decodedCache.set(b64, decoded);
      }
      const regs = this._acquireRegs(4);
      const tgt = targetClip || this.rootClip;
      try {
        return this._runDecoded(decoded, tgt, tgt, EMPTY_ARR, regs, EMPTY_ARR, null, null);
      } catch (err) {
        if (!this._warnedExecErr) {
          this._warnedExecErr = true;
          console.warn('[AST AVM1] Non-fatal script execution fault:', err);
        }
        return undefined;
      } finally {
        this._releaseRegs(regs);
      }
    }

    _runDecoded(decoded, initialTarget, thisObj, scopes, regs, initialConstPool, retOut, initialWith) {
      const { bytes, instrs, offsetToIdx } = decoded;
      const fPool = this._execFramePool;
      const frame = fPool.length > 0 ? fPool.pop() : { stack: [], withStack: [], withEndOffsets: [] };
      const stack = frame.stack;
      const withStack = frame.withStack;
      const withEndOffsets = frame.withEndOffsets;
      if (initialWith && initialWith.length > 0) {
        for (let wi = 0; wi < initialWith.length; wi++) {
          withStack.push(initialWith[wi]);
          withEndOffsets.push(Infinity);
        }
      }
      let constPool = initialConstPool || EMPTY_ARR;
      let curTarget = initialTarget || this.rootClip;
      const getTimelineTarget = () => {
        for (let wi = withStack.length - 1; wi >= 0; wi--) {
          if (withStack[wi] && withStack[wi]._isMovieClip) return withStack[wi];
        }
        return curTarget;
      };
      let pc = 0;
      let ops = 0;
      const total = instrs.length;

      try {
      while (pc < total) {
        if (++ops > MAX_OPS_PER_EXEC || --this._tickOpsRemaining <= 0) {
          this._budgetExceededThisTick = true;
          break;
        }
        if ((ops & 511) === 0 && _nowMs() > this._tickDeadlineMs) {
          this._budgetExceededThisTick = true;
          break;
        }
        const ins = instrs[pc];

        // Pop expired With scopes
        while (withEndOffsets.length > 0 && ins.off >= withEndOffsets[withEndOffsets.length - 1]) {
          withEndOffsets.pop();
          withStack.pop();
        }

        const code = ins.code;
        pc++;

        switch (code) {
          // --- Timeline & Target Control (respect active ActionWith MovieClip scope) ---
          case 0x04: { // ActionNextFrame
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) tlTgt.nextFrame();
            break;
          }
          case 0x05: { // ActionPreviousFrame
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) tlTgt.prevFrame();
            break;
          }
          case 0x06: { // ActionPlay
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) tlTgt.play();
            break;
          }
          case 0x07: { // ActionStop
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) tlTgt.stop();
            break;
          }
          case 0x08: // ActionToggleQuality
            this.setQuality(this._quality === 'LOW' ? 'HIGH' : 'LOW');
            break;
          case 0x09: // ActionStopSounds
            this.stopAllSounds();
            break;
          case 0x81: { // ActionGotoFrame (0-based UI16); fuse trailing 0x06 ActionPlay into gotoAndPlay
            let frame1 = ins._frame1;
            if (frame1 === undefined) {
              frame1 = readUI16(bytes, ins.pStart) + 1;
              ins._frame1 = frame1;
            }
            const fusePlay = pc < total && instrs[pc].code === 0x06;
            if (fusePlay) pc++;
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) {
              if (fusePlay) tlTgt.gotoAndPlay(frame1);
              else tlTgt.gotoAndStop(frame1);
            }
            break;
          }
          case 0x8C: { // ActionGoToLabel; fuse trailing 0x06 ActionPlay into gotoAndPlay
            let lbl = ins._label;
            if (lbl === undefined) {
              lbl = readCString(bytes, ins.pStart, ins.pEnd).value;
              ins._label = lbl;
            }
            const fusePlay = pc < total && instrs[pc].code === 0x06;
            if (fusePlay) pc++;
            const tlTgt = getTimelineTarget();
            if (tlTgt && tlTgt._isMovieClip) {
              if (fusePlay) tlTgt.gotoAndPlay(lbl);
              else tlTgt.gotoAndStop(lbl);
            }
            break;
          }
          case 0x9F: { // ActionGotoFrame2
            const flags = bytes[ins.pStart];
            const playFlag = (flags & 0x01) !== 0;
            const hasBias = (flags & 0x02) !== 0;
            const bias = hasBias ? readUI16(bytes, ins.pStart + 1) : 0;
            let frameArg = stack.pop();
            let tlTgt = getTimelineTarget();
            if (typeof frameArg === 'string') {
              const colonIdx = frameArg.indexOf(':');
              if (colonIdx !== -1) {
                const targetPart = frameArg.slice(0, colonIdx);
                frameArg = frameArg.slice(colonIdx + 1);
                const resolvedTgt = this._resolveTargetPath(targetPart, tlTgt);
                if (resolvedTgt && resolvedTgt._isMovieClip) tlTgt = resolvedTgt;
              }
            }
            if (tlTgt && tlTgt._isMovieClip) {
              const target = (typeof frameArg === 'number' || (typeof frameArg === 'string' && /^\d+$/.test(frameArg.trim())))
                ? (Number(frameArg) + bias)
                : frameArg;
              if (playFlag) tlTgt.gotoAndPlay(target);
              else tlTgt.gotoAndStop(target);
            }
            break;
          }
          case 0x8B: { // ActionSetTarget
            let tName = ins._targetName;
            if (tName === undefined) {
              tName = readCString(bytes, ins.pStart, ins.pEnd).value;
              ins._targetName = tName;
            }
            if (!tName) {
              curTarget = initialTarget;
            } else {
              const resolved = this._resolveTargetPath(tName, curTarget || initialTarget);
              curTarget = (resolved && resolved._isMovieClip) ? resolved : null;
            }
            break;
          }
          case 0x20: { // ActionSetTarget2
            const tVal = stack.pop();
            const tName = this._toStr(tVal);
            if (!tName) {
              curTarget = initialTarget;
            } else {
              const resolved = this._resolveTargetPath(tName, curTarget || initialTarget);
              curTarget = (resolved && resolved._isMovieClip) ? resolved : null;
            }
            break;
          }
          case 0x8A: // ActionWaitForFrame (100% loaded offline -> never skip)
            break;
          case 0x8D: // ActionWaitForFrame2
            stack.pop();
            break;
          case 0x9E: { // ActionCall (execute actions on specified frame without moving playhead; supports target:frame)
            const frameVal = stack.pop();
            const baseTl = getTimelineTarget();
            let callTarget = baseTl;
            let frameSpec = frameVal;
            if (typeof frameVal === 'string') {
              const colonIdx = frameVal.indexOf(':');
              if (colonIdx !== -1) {
                const targetPart = frameVal.slice(0, colonIdx);
                frameSpec = frameVal.slice(colonIdx + 1);
                callTarget = this._resolveTargetPath(targetPart, baseTl);
              }
            }
            if (callTarget && callTarget._isMovieClip) {
              const fNum = callTarget._resolveFrameOrNull(frameSpec);
              if (fNum !== null) callTarget.runFrameActions(fNum);
            }
            break;
          }

          // --- Stack & Constants (memoized per instruction to eliminate per-tick re-parsing) ---
          case 0x88: { // ActionConstantPool
            let pool = ins._constPool;
            if (!pool) {
              const count = readUI16(bytes, ins.pStart);
              let p = ins.pStart + 2;
              pool = new Array(count);
              for (let i = 0; i < count && p < ins.pEnd; i++) {
                const r = readCString(bytes, p, ins.pEnd);
                pool[i] = r.value;
                p = r.next;
              }
              ins._constPool = pool;
            }
            constPool = pool;
            break;
          }
          case 0x96: { // ActionPush
            let items = ins._pushItems;
            if (!items) {
              items = [];
              let p = ins.pStart;
              while (p < ins.pEnd) {
                const t = bytes[p++];
                if (t === 0) {
                  const r = readCString(bytes, p, ins.pEnd);
                  items.push({ k: 0, v: r.value });
                  p = r.next;
                } else if (t === 1) {
                  items.push({ k: 0, v: readFloat32(bytes, p) });
                  p += 4;
                } else if (t === 2) {
                  items.push({ k: 0, v: null });
                } else if (t === 3) {
                  items.push({ k: 0, v: undefined });
                } else if (t === 4) {
                  items.push({ k: 1, v: bytes[p++] });
                } else if (t === 5) {
                  items.push({ k: 0, v: bytes[p++] !== 0 });
                } else if (t === 6) {
                  items.push({ k: 0, v: readSwfDouble(bytes, p) });
                  p += 8;
                } else if (t === 7) {
                  items.push({ k: 0, v: readSI32(bytes, p) });
                  p += 4;
                } else if (t === 8) {
                  items.push({ k: 2, v: bytes[p++] });
                } else if (t === 9) {
                  items.push({ k: 2, v: readUI16(bytes, p) });
                  p += 2;
                } else {
                  break;
                }
              }
              ins._pushItems = items;
            }
            for (let i = 0; i < items.length; i++) {
              const it = items[i];
              if (it.k === 0) stack.push(it.v);
              else if (it.k === 1) stack.push(regs[it.v]);
              else stack.push(constPool[it.v] !== undefined ? constPool[it.v] : '');
            }
            break;
          }
          case 0x17: // ActionPop
            stack.pop();
            break;
          case 0x4C: // ActionPushDuplicate
            stack.push(stack[stack.length - 1]);
            break;
          case 0x4D: { // ActionStackSwap
            const top = stack.pop();
            const second = stack.pop();
            stack.push(top, second);
            break;
          }
          case 0x87: { // ActionStoreRegister (peeks top of stack without popping)
            const regNum = bytes[ins.pStart];
            regs[regNum] = stack[stack.length - 1];
            break;
          }

          // --- Arithmetic, Comparison, Logic, Bitwise, String (Ruffle AVM1 toAvm1Number coercion) ---
          case 0x0A: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b + a); break; }
          case 0x0B: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b - a); break; }
          case 0x0C: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b * a); break; }
          case 0x0D: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(a === 0 ? (b === 0 ? NaN : Infinity) : b / a); break; }
          case 0x3F: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b % a); break; }
          case 0x0E: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b === a); break; }
          case 0x0F: { const a = toAvm1Number(stack.pop()); const b = toAvm1Number(stack.pop()); stack.push(b < a); break; }
          case 0x10: { const a = this._toBool(stack.pop()); const b = this._toBool(stack.pop()); stack.push(b && a); break; }
          case 0x11: { const a = this._toBool(stack.pop()); const b = this._toBool(stack.pop()); stack.push(b || a); break; }
          case 0x12: { stack.push(!this._toBool(stack.pop())); break; }
          case 0x13: { const a = this._toStr(stack.pop()); const b = this._toStr(stack.pop()); stack.push(b === a); break; }
          case 0x14:
          case 0x31: { stack.push(this._toStr(stack.pop()).length); break; }
          case 0x15:
          case 0x35: {
            const rawCount = Math.floor(toAvm1Number(stack.pop()));
            const idx = Math.max(1, Math.floor(toAvm1Number(stack.pop())));
            const s = this._toStr(stack.pop());
            stack.push(rawCount < 0 ? s.slice(idx - 1) : s.substr(idx - 1, rawCount));
            break;
          }
          case 0x18: { stack.push(Math.trunc(toAvm1Number(stack.pop()))); break; }
          case 0x21: { const a = this._toStr(stack.pop()); const b = this._toStr(stack.pop()); stack.push(b + a); break; }
          case 0x29: { const a = this._toStr(stack.pop()); const b = this._toStr(stack.pop()); stack.push(b < a); break; }
          case 0x68: { const a = this._toStr(stack.pop()); const b = this._toStr(stack.pop()); stack.push(b > a); break; }
          case 0x30: { const max = Math.floor(toAvm1Number(stack.pop())); stack.push(max > 0 ? Math.floor(Math.random() * max) : 0); break; }
          case 0x32:
          case 0x36: { const s = this._toStr(stack.pop()); stack.push(s.length > 0 ? s.charCodeAt(0) : 0); break; }
          case 0x33:
          case 0x37: { stack.push(String.fromCharCode(toAvm1Number(stack.pop()) & 0xffff)); break; }
          case 0x34: { stack.push(Math.max(1, Math.round(this._elapsedMs))); break; }
          case 0x47: { // ActionAdd2
            const a = stack.pop();
            const b = stack.pop();
            if (typeof a === 'string' || typeof b === 'string') {
              stack.push(this._toStr(b) + this._toStr(a));
            } else {
              stack.push(toAvm1Number(b) + toAvm1Number(a));
            }
            break;
          }
          case 0x48: { // ActionLess2
            const a = stack.pop();
            const b = stack.pop();
            if (typeof a === 'string' && typeof b === 'string') stack.push(b < a);
            else stack.push(toAvm1Number(b) < toAvm1Number(a));
            break;
          }
          case 0x67: { // ActionGreater
            const a = stack.pop();
            const b = stack.pop();
            if (typeof a === 'string' && typeof b === 'string') stack.push(b > a);
            else stack.push(toAvm1Number(b) > toAvm1Number(a));
            break;
          }
          case 0x49: { // ActionEquals2
            const a = stack.pop();
            const b = stack.pop();
            stack.push(this._avm1Equals2(b, a));
            break;
          }
          case 0x66: { // ActionStrictEquals
            const a = stack.pop();
            const b = stack.pop();
            stack.push(b === a);
            break;
          }
          case 0x4A: { stack.push(toAvm1Number(stack.pop())); break; }
          case 0x4B: { stack.push(this._toStr(stack.pop())); break; }
          case 0x50: { stack.push(toAvm1Number(stack.pop()) + 1); break; }
          case 0x51: { stack.push(toAvm1Number(stack.pop()) - 1); break; }
          case 0x60: { const a = toAvm1Number(stack.pop()) | 0; const b = toAvm1Number(stack.pop()) | 0; stack.push(b & a); break; }
          case 0x61: { const a = toAvm1Number(stack.pop()) | 0; const b = toAvm1Number(stack.pop()) | 0; stack.push(b | a); break; }
          case 0x62: { const a = toAvm1Number(stack.pop()) | 0; const b = toAvm1Number(stack.pop()) | 0; stack.push(b ^ a); break; }
          case 0x63: { const a = toAvm1Number(stack.pop()) & 31; const b = toAvm1Number(stack.pop()) | 0; stack.push(b << a); break; }
          case 0x64: { const a = toAvm1Number(stack.pop()) & 31; const b = toAvm1Number(stack.pop()) | 0; stack.push(b >> a); break; }
          case 0x65: { const a = toAvm1Number(stack.pop()) & 31; const b = toAvm1Number(stack.pop()) >>> 0; stack.push(b >>> a); break; }

          // --- Variables, Members, Properties, Objects, Arrays ---
          case 0x1C: { // ActionGetVariable
            const name = this._toStr(stack.pop());
            stack.push(this._getVariable(name, curTarget, scopes, withStack, thisObj));
            break;
          }
          case 0x1D: { // ActionSetVariable
            const val = stack.pop();
            const name = this._toStr(stack.pop());
            this._setVariable(name, val, curTarget, scopes, withStack, thisObj);
            break;
          }
          case 0x3C: { // ActionDefineLocal
            const val = stack.pop();
            const name = this._toStr(stack.pop());
            if (scopes.length > 0) scopes[scopes.length - 1][name] = val;
            else this._setMember(curTarget, name, val);
            break;
          }
          case 0x41: { // ActionDefineLocal2 (declare without clobbering existing var/param)
            const name = this._toStr(stack.pop());
            if (scopes.length > 0) {
              const local = scopes[scopes.length - 1];
              let exists = name in local;
              if (!exists && this.caseInsensitive) {
                const nl = name.toLowerCase();
                for (const k in local) {
                  if (k.toLowerCase() === nl) { exists = true; break; }
                }
              }
              if (!exists) local[name] = undefined;
            } else if (curTarget && curTarget._isMovieClip) {
              let exists = name in curTarget._vars;
              if (!exists && this.caseInsensitive) {
                const nl = name.toLowerCase();
                for (const k in curTarget._vars) {
                  if (k.toLowerCase() === nl) { exists = true; break; }
                }
              }
              if (!exists) curTarget._vars[name] = undefined;
            }
            break;
          }
          case 0x4E: { // ActionGetMember
            const prop = stack.pop();
            const obj = stack.pop();
            stack.push(this._getMember(obj, prop));
            break;
          }
          case 0x4F: { // ActionSetMember
            const val = stack.pop();
            const prop = stack.pop();
            const obj = stack.pop();
            this._setMember(obj, prop, val);
            break;
          }
          case 0x22: { // ActionGetProperty
            const idx = Math.floor(this._toNum(stack.pop()));
            const tgtVal = stack.pop();
            const tgt = this._resolveTargetPath(tgtVal, getTimelineTarget());
            const propName = PROP_BY_INDEX[idx];
            stack.push(tgt && propName ? this._getClipProp(tgt, propName) : undefined);
            break;
          }
          case 0x23: { // ActionSetProperty
            const val = stack.pop();
            const idx = Math.floor(this._toNum(stack.pop()));
            const tgtVal = stack.pop();
            const tgt = this._resolveTargetPath(tgtVal, getTimelineTarget());
            const propName = PROP_BY_INDEX[idx];
            if (tgt && propName) this._setClipProp(tgt, propName, val);
            break;
          }
          case 0x42: { // ActionInitArray
            const n = Math.max(0, Math.floor(this._toNum(stack.pop())));
            const arr = new Array(n);
            for (let i = 0; i < n; i++) arr[i] = stack.pop();
            stack.push(arr);
            break;
          }
          case 0x43: { // ActionInitObject
            const n = Math.max(0, Math.floor(this._toNum(stack.pop())));
            const obj = {};
            for (let i = 0; i < n; i++) {
              const v = stack.pop();
              const k = this._toStr(stack.pop());
              obj[k] = v;
            }
            stack.push(obj);
            break;
          }
          case 0x44: { // ActionTypeOf
            const v = stack.pop();
            if (v === null) stack.push('null');
            else if (v === undefined) stack.push('undefined');
            else if (v._isMovieClip) stack.push('movieclip');
            else stack.push(typeof v);
            break;
          }
          case 0x45: { // ActionTargetPath
            const v = stack.pop();
            stack.push(v && v._isMovieClip ? (v.getDotPath ? v.getDotPath() : v.getTargetPath()) : undefined);
            break;
          }
          case 0x46: { // ActionEnumerate
            const name = this._toStr(stack.pop());
            const obj = this._getVariable(name, curTarget, scopes, withStack, thisObj);
            stack.push(null);
            if (obj && typeof obj === 'object') {
              if (obj._isMovieClip) {
                const seen = new Set();
                const vKeys = Object.keys(obj._vars);
                for (let i = 0; i < vKeys.length; i++) {
                  seen.add(vKeys[i]);
                  stack.push(vKeys[i]);
                }
                const kids = obj._getChildrenSnapshot();
                for (let i = 0; i < kids.length; i++) {
                  const nm = kids[i] && kids[i].obj && kids[i].obj._name;
                  if (nm && !seen.has(nm)) {
                    seen.add(nm);
                    stack.push(nm);
                  }
                }
              } else {
                const keys = Object.keys(obj);
                for (let i = 0; i < keys.length; i++) stack.push(keys[i]);
              }
            }
            break;
          }
          case 0x55: { // ActionEnumerate2
            const obj = stack.pop();
            stack.push(null);
            if (obj && typeof obj === 'object') {
              if (obj._isMovieClip) {
                const seen = new Set();
                const vKeys = Object.keys(obj._vars);
                for (let i = 0; i < vKeys.length; i++) {
                  seen.add(vKeys[i]);
                  stack.push(vKeys[i]);
                }
                const kids = obj._getChildrenSnapshot();
                for (let i = 0; i < kids.length; i++) {
                  const nm = kids[i] && kids[i].obj && kids[i].obj._name;
                  if (nm && !seen.has(nm)) {
                    seen.add(nm);
                    stack.push(nm);
                  }
                }
              } else {
                const keys = Object.keys(obj);
                for (let i = 0; i < keys.length; i++) stack.push(keys[i]);
              }
            }
            break;
          }
          case 0x3A: { // ActionDelete
            const prop = this._toStr(stack.pop());
            const obj = stack.pop();
            let ok = false;
            if (obj && obj._isMovieClip) {
              if (prop in obj._vars) {
                ok = delete obj._vars[prop];
              } else if (this.caseInsensitive) {
                const pl = prop.toLowerCase();
                for (const k in obj._vars) {
                  if (k.toLowerCase() === pl) { ok = delete obj._vars[k]; break; }
                }
              }
            } else if (obj && typeof obj === 'object') {
              if (prop in obj) {
                ok = delete obj[prop];
              } else if (this.caseInsensitive) {
                const pl = prop.toLowerCase();
                const keys = Object.keys(obj);
                for (let i = 0; i < keys.length; i++) {
                  if (keys[i].toLowerCase() === pl) { ok = delete obj[keys[i]]; break; }
                }
              }
            }
            stack.push(ok);
            break;
          }
          case 0x3B: { // ActionDelete2
            const name = this._toStr(stack.pop());
            let ok = false;
            if (withStack && withStack.length > 0) {
              for (let wi = withStack.length - 1; wi >= 0 && !ok; wi--) {
                const wObj = withStack[wi];
                if (wObj && wObj._isMovieClip) {
                  if (name in wObj._vars) { ok = delete wObj._vars[name]; }
                  else if (this.caseInsensitive) {
                    const nl = name.toLowerCase();
                    for (const k in wObj._vars) {
                      if (k.toLowerCase() === nl) { ok = delete wObj._vars[k]; break; }
                    }
                  }
                } else if (wObj && typeof wObj === 'object') {
                  if (name in wObj) { ok = delete wObj[name]; }
                  else if (this.caseInsensitive) {
                    const nl = name.toLowerCase();
                    for (const k in wObj) {
                      if (k.toLowerCase() === nl) { ok = delete wObj[k]; break; }
                    }
                  }
                }
              }
            }
            if (!ok && scopes.length > 0) {
              const local = scopes[scopes.length - 1];
              if (name in local) {
                ok = delete local[name];
              } else if (this.caseInsensitive) {
                const nl = name.toLowerCase();
                for (const k in local) {
                  if (k.toLowerCase() === nl) { ok = delete local[k]; break; }
                }
              }
            }
            if (!ok && curTarget && curTarget._isMovieClip) {
              if (name in curTarget._vars) {
                ok = delete curTarget._vars[name];
              } else if (this.caseInsensitive) {
                const nl = name.toLowerCase();
                for (const k in curTarget._vars) {
                  if (k.toLowerCase() === nl) { ok = delete curTarget._vars[k]; break; }
                }
              }
            }
            stack.push(ok);
            break;
          }
          case 0x54: { // ActionInstanceOf
            const ctor = stack.pop();
            const obj = stack.pop();
            stack.push(this._isInstanceOf(obj, ctor));
            break;
          }
          case 0x69: { // ActionExtends
            const superCtor = stack.pop();
            const subCtor = stack.pop();
            if (typeof superCtor === 'function' && typeof subCtor === 'function') {
              subCtor.prototype = Object.create(superCtor.prototype);
              subCtor.prototype.constructor = subCtor;
            }
            break;
          }
          case 0x2B: { // ActionCastOp
            const ctor = stack.pop();
            const obj = stack.pop();
            stack.push(this._isInstanceOf(obj, ctor) ? obj : null);
            break;
          }
          case 0x2C: { // ActionImplementsOp
            const ctor = stack.pop();
            const n = Math.max(0, Math.floor(this._toNum(stack.pop())));
            for (let i = 0; i < n; i++) stack.pop();
            void ctor;
            break;
          }

          // --- Legacy Sprite / Drag / Trace / GetURL ---
          case 0x24: { // ActionCloneSprite
            const rawDepth = Math.floor(this._toNum(stack.pop()));
            const asDepth = rawDepth >= AS_DEPTH_OFFSET ? (rawDepth - AS_DEPTH_OFFSET) : rawDepth;
            const newName = this._toStr(stack.pop());
            const srcVal = stack.pop();
            const src = this._resolveTargetPath(srcVal, getTimelineTarget());
            if (src && src._isMovieClip) src.duplicateMovieClip(newName, asDepth);
            break;
          }
          case 0x25: { // ActionRemoveSprite
            const tgtVal = stack.pop();
            const tgt = this._resolveTargetPath(tgtVal, getTimelineTarget());
            if (tgt && tgt._isMovieClip) tgt.removeMovieClip();
            break;
          }
          case 0x26: { // ActionTrace
            this._pushTrace(this._toStr(stack.pop()));
            break;
          }
          case 0x27: { // ActionStartDrag
            const tgtVal = stack.pop();
            const lockCenter = this._toBool(stack.pop());
            const constrain = this._toNum(stack.pop());
            let left, top, right, bottom;
            if (constrain !== 0) {
              bottom = this._toNum(stack.pop());
              right = this._toNum(stack.pop());
              top = this._toNum(stack.pop());
              left = this._toNum(stack.pop());
            }
            const tgt = this._resolveTargetPath(tgtVal, getTimelineTarget());
            if (tgt && tgt._isMovieClip) {
              this.startDragClip(tgt, lockCenter, left, top, right, bottom);
            }
            break;
          }
          case 0x28: { // ActionEndDrag
            this.stopDragClip();
            break;
          }
          case 0x83: // ActionGetURL (safe offline no-op)
            break;
          case 0x9A: { // ActionGetURL2
            stack.pop(); // target
            stack.pop(); // url
            break;
          }

          // --- Branching & Scoping (pre-resolved jump targets for zero-lookup hot loops) ---
          case 0x99: { // ActionJump (unconditional SI16 relative offset)
            let targetPc = ins._jumpPc;
            if (targetPc === undefined) {
              targetPc = _resolveJump(offsetToIdx, instrs, total, ins.end + readSI16(bytes, ins.pStart));
              ins._jumpPc = targetPc;
            }
            pc = targetPc;
            break;
          }
          case 0x9D: { // ActionIf (conditional SI16 relative offset: jump if truthy!)
            const cond = stack.pop();
            if (this._toBool(cond)) {
              let targetPc = ins._jumpPc;
              if (targetPc === undefined) {
                targetPc = _resolveJump(offsetToIdx, instrs, total, ins.end + readSI16(bytes, ins.pStart));
                ins._jumpPc = targetPc;
              }
              pc = targetPc;
            }
            break;
          }
          case 0x94: { // ActionWith
            let endOff = ins._withEndOff;
            if (endOff === undefined) {
              endOff = ins.end + readUI16(bytes, ins.pStart);
              ins._withEndOff = endOff;
              ins._withEndPc = _resolveJump(offsetToIdx, instrs, total, endOff);
            }
            const obj = stack.pop();
            if (obj != null && (typeof obj === 'object' || typeof obj === 'function')) {
              withStack.push(obj);
              withEndOffsets.push(endOff);
            } else {
              pc = ins._withEndPc;
            }
            break;
          }
          case 0x8F: { // ActionTry (memoized decoded try/catch/finally sub-slices with catch var/reg binding & return propagation)
            let tm = ins._tryMeta;
            if (!tm) {
              const flags = bytes[ins.pStart] || 0;
              const hasCatch = (flags & 0x01) !== 0;
              const hasFinally = (flags & 0x02) !== 0;
              const catchInReg = (flags & 0x04) !== 0;
              const trySize = readUI16(bytes, ins.pStart + 1);
              const catchSize = readUI16(bytes, ins.pStart + 3);
              const finallySize = readUI16(bytes, ins.pStart + 5);
              let catchReg = -1;
              let catchName = '';
              if (catchInReg) {
                catchReg = bytes[ins.pStart + 7] || 0;
              } else {
                catchName = readCString(bytes, ins.pStart + 7, ins.pEnd).value;
              }
              const tryEnd = ins.end + trySize;
              const afterAll = tryEnd + catchSize + finallySize;
              tm = {
                hasCatch,
                hasFinally,
                catchInReg,
                catchReg,
                catchName,
                tryDecoded: decodeBytecodeSlice(bytes, ins.end, tryEnd),
                catchDecoded: (hasCatch && catchSize > 0) ? decodeBytecodeSlice(bytes, tryEnd, tryEnd + catchSize) : null,
                finDecoded: (hasFinally && finallySize > 0) ? decodeBytecodeSlice(bytes, tryEnd + catchSize, afterAll) : null,
                afterAll,
                afterPc: _resolveJump(offsetToIdx, instrs, total, afterAll),
              };
              ins._tryMeta = tm;
            }
            const subRet = { returned: false, value: undefined };
            const subWith = withStack.length > 0 ? withStack.slice() : null;
            let caughtErr = null;
            let hasUncaught = false;
            try {
              this._runDecoded(tm.tryDecoded, curTarget, thisObj, scopes, regs, constPool, subRet, subWith);
            } catch (err) {
              if (tm.hasCatch) {
                if (tm.catchDecoded) {
                  let catchScopes = scopes;
                  if (tm.catchInReg) {
                    regs[tm.catchReg] = err;
                  } else if (tm.catchName) {
                    const catchLocal = Object.create(null);
                    catchLocal[tm.catchName] = err;
                    catchScopes = scopes.length > 0 ? scopes.concat([catchLocal]) : [catchLocal];
                  }
                  this._runDecoded(tm.catchDecoded, curTarget, thisObj, catchScopes, regs, constPool, subRet, subWith);
                }
              } else {
                caughtErr = err;
                hasUncaught = true;
              }
            } finally {
              if (tm.finDecoded) {
                this._runDecoded(tm.finDecoded, curTarget, thisObj, scopes, regs, constPool, subRet, subWith);
              }
            }
            if (subRet.returned) {
              if (retOut) {
                retOut.returned = true;
                retOut.value = subRet.value;
              }
              return subRet.value;
            }
            if (hasUncaught) throw caughtErr;
            pc = tm.afterPc;
            break;
          }
          case 0x2A: { // ActionThrow
            const err = stack.pop();
            throw err;
          }

          // --- Functions & Method Calls (memoized decoded bodies) ---
          case 0x9B: { // ActionDefineFunction
            let fm = ins._fnMeta;
            if (!fm) {
              let p = ins.pStart;
              const nr = readCString(bytes, p, ins.pEnd);
              const fnName = nr.value;
              p = nr.next;
              const numParams = readUI16(bytes, p);
              p += 2;
              const params = [];
              for (let i = 0; i < numParams && p < ins.pEnd; i++) {
                const pr = readCString(bytes, p, ins.pEnd);
                params.push(pr.value);
                p = pr.next;
              }
              const codeSize = readUI16(bytes, p);
              const bodyStart = ins.end;
              const bodyEnd = Math.min(decoded.end, bodyStart + codeSize);
              fm = {
                fnName,
                params,
                bodyEnd,
                bodyEndPc: _resolveJump(offsetToIdx, instrs, total, bodyEnd),
                bodyDecoded: decodeBytecodeSlice(bytes, bodyStart, bodyEnd),
              };
              ins._fnMeta = fm;
            }
            const vm = this;
            const fnObj = function (...callArgs) {
              return vm._callAvm1Function(fnObj, this, callArgs);
            };
            fnObj._isAvm1Fn = true;
            fnObj._isFn2 = false;
            fnObj._params = fm.params;
            fnObj._bodyDecoded = fm.bodyDecoded;
            fnObj._constPool = constPool;
            fnObj._closureScopes = scopes.length > 0 ? scopes.slice() : EMPTY_ARR;
            fnObj._closureWith = withStack.length > 0 ? withStack.slice() : EMPTY_ARR;
            fnObj._defClip = curTarget;

            if (fm.fnName) {
              this._setVariable(fm.fnName, fnObj, curTarget, scopes, withStack, thisObj);
            } else {
              stack.push(fnObj);
            }
            pc = fm.bodyEndPc;
            break;
          }
          case 0x8E: { // ActionDefineFunction2
            let fm = ins._fn2Meta;
            if (!fm) {
              let p = ins.pStart;
              const nr = readCString(bytes, p, ins.pEnd);
              const fnName = nr.value;
              p = nr.next;
              const numParams = readUI16(bytes, p);
              p += 2;
              const regCount = bytes[p++];
              const flags1 = bytes[p++];
              const flags2 = bytes[p++];
              const params = [];
              for (let i = 0; i < numParams && p < ins.pEnd; i++) {
                const reg = bytes[p++];
                const pr = readCString(bytes, p, ins.pEnd);
                params.push({ reg, name: pr.value });
                p = pr.next;
              }
              const codeSize = readUI16(bytes, p);
              const bodyStart = ins.end;
              const bodyEnd = Math.min(decoded.end, bodyStart + codeSize);
              fm = {
                fnName,
                regCount,
                flags1,
                flags2,
                params,
                bodyEnd,
                bodyEndPc: _resolveJump(offsetToIdx, instrs, total, bodyEnd),
                bodyDecoded: decodeBytecodeSlice(bytes, bodyStart, bodyEnd),
              };
              ins._fn2Meta = fm;
            }
            const vm = this;
            const fnObj = function (...callArgs) {
              return vm._callAvm1Function(fnObj, this, callArgs);
            };
            fnObj._isAvm1Fn = true;
            fnObj._isFn2 = true;
            fnObj._regCount = fm.regCount;
            fnObj._preloadParent = (fm.flags1 & 0x80) !== 0;
            fnObj._preloadRoot = (fm.flags1 & 0x40) !== 0;
            fnObj._suppressSuper = (fm.flags1 & 0x20) !== 0;
            fnObj._preloadSuper = (fm.flags1 & 0x10) !== 0;
            fnObj._suppressArguments = (fm.flags1 & 0x08) !== 0;
            fnObj._preloadArguments = (fm.flags1 & 0x04) !== 0;
            fnObj._suppressThis = (fm.flags1 & 0x02) !== 0;
            fnObj._preloadThis = (fm.flags1 & 0x01) !== 0;
            fnObj._preloadGlobal = (fm.flags2 & 0x01) !== 0;
            fnObj._params = fm.params;
            fnObj._bodyDecoded = fm.bodyDecoded;
            fnObj._constPool = constPool;
            fnObj._closureScopes = scopes.length > 0 ? scopes.slice() : EMPTY_ARR;
            fnObj._closureWith = withStack.length > 0 ? withStack.slice() : EMPTY_ARR;
            fnObj._defClip = curTarget;

            if (fm.fnName) {
              this._setVariable(fm.fnName, fnObj, curTarget, scopes, withStack, thisObj);
            } else {
              stack.push(fnObj);
            }
            pc = fm.bodyEndPc;
            break;
          }
          case 0x3E: { // ActionReturn
            const retVal = stack.pop();
            if (retOut) {
              retOut.returned = true;
              retOut.value = retVal;
            }
            return retVal;
          }
          case 0x3D: { // ActionCallFunction
            const fnName = this._toStr(stack.pop());
            const numArgs = Math.max(0, Math.floor(this._toNum(stack.pop())));
            let args = EMPTY_ARR;
            if (numArgs > 0) {
              args = this._argsPool.length > 0 ? this._argsPool.pop() : [];
              args.length = numArgs;
              for (let i = 0; i < numArgs; i++) args[i] = stack.pop();
            }
            let res;
            try {
              if (fnName === 'eval' || (this.caseInsensitive && fnName.toLowerCase() === 'eval')) {
                const rawEval = args[0];
                const rawStr = rawEval === undefined || rawEval === null ? '' : String(rawEval).trim();
                if (!rawStr) {
                  res = undefined;
                } else if (rawStr.includes(':')) {
                  res = this._resolveVariablePath(rawStr, curTarget, scopes, withStack, thisObj);
                } else if (rawStr.includes('/') || rawStr === '..') {
                  res = this._resolveTargetPath(rawStr, curTarget);
                } else {
                  res = this._resolveVariablePath(rawStr, curTarget, scopes, withStack, thisObj);
                  if (res === undefined) {
                    res = this._resolveTargetPath(rawStr, curTarget);
                  }
                }
              } else {
                const found = this._resolveVariableWithReceiver(fnName, curTarget, scopes, withStack, thisObj);
                res = this._invokeValue(found.value, found.receiver, args);
              }
            } finally {
              if (args !== EMPTY_ARR) {
                args.length = 0;
                if (this._argsPool.length < 64) this._argsPool.push(args);
              }
            }
            stack.push(res);
            break;
          }
          case 0x52: { // ActionCallMethod
            const methodName = stack.pop();
            const obj = stack.pop();
            const numArgs = Math.max(0, Math.floor(this._toNum(stack.pop())));
            let args = EMPTY_ARR;
            if (numArgs > 0) {
              args = this._argsPool.length > 0 ? this._argsPool.pop() : [];
              args.length = numArgs;
              for (let i = 0; i < numArgs; i++) args[i] = stack.pop();
            }
            let res;
            try {
              if (obj && obj._isAvm1Super) {
                const sProto = obj._proto;
                const sThis = obj._thisObj || thisObj || curTarget;
                if (methodName === undefined || methodName === null || methodName === '') {
                  const superCtor = sProto && typeof sProto.constructor === 'function' ? sProto.constructor : null;
                  if (superCtor) res = this._invokeValue(superCtor, sThis, args, sProto);
                } else if (sProto) {
                  const fn = this._getMember(sProto, String(methodName));
                  res = this._invokeValue(fn, sThis, args, sProto);
                }
              } else if (methodName === undefined || methodName === null || methodName === '') {
                if (typeof obj === 'function') {
                  res = this._invokeValue(obj, curTarget, args);
                } else if (obj && typeof obj === 'object' && typeof obj.constructor === 'function' && obj.constructor._isAvm1Fn) {
                  res = this._invokeValue(obj.constructor, thisObj || curTarget, args);
                }
              } else {
                const fn = this._getMember(obj, String(methodName));
                res = this._invokeValue(fn, obj, args);
              }
            } finally {
              if (args !== EMPTY_ARR) {
                args.length = 0;
                if (this._argsPool.length < 64) this._argsPool.push(args);
              }
            }
            stack.push(res);
            break;
          }
          case 0x40: { // ActionNewObject
            const ctorName = this._toStr(stack.pop());
            const numArgs = Math.max(0, Math.floor(this._toNum(stack.pop())));
            let args = EMPTY_ARR;
            if (numArgs > 0) {
              args = this._argsPool.length > 0 ? this._argsPool.pop() : [];
              args.length = numArgs;
              for (let i = 0; i < numArgs; i++) args[i] = stack.pop();
            }
            const ctor = this._getVariable(ctorName, curTarget, scopes, withStack, thisObj);
            let instance;
            try {
              if (typeof ctor === 'function') {
                if (ctor._isAvm1Fn) {
                  instance = Object.create(ctor.prototype || Object.prototype);
                  const r = this._invokeValue(ctor, instance, args);
                  if (r && typeof r === 'object') instance = r;
                } else {
                  try { instance = new ctor(...args); } catch (_) { instance = {}; }
                }
              } else {
                if (ctorName && /^(BitmapData|LocalConnection|XMLSocket|NetConnection|NetStream|Camera|Microphone|PrintJob|FileReference|FileReferenceList|ContextMenu|ContextMenuItem|TextSnapshot|ExternalInterface)$/i.test(ctorName)) {
                  this._recordMissingApi(`new ${ctorName}()`);
                }
                instance = {};
              }
            } finally {
              if (args !== EMPTY_ARR) {
                args.length = 0;
                if (this._argsPool.length < 64) this._argsPool.push(args);
              }
            }
            stack.push(instance);
            break;
          }
          case 0x53: { // ActionNewMethod
            const methodName = stack.pop();
            const obj = stack.pop();
            const numArgs = Math.max(0, Math.floor(this._toNum(stack.pop())));
            let args = EMPTY_ARR;
            if (numArgs > 0) {
              args = this._argsPool.length > 0 ? this._argsPool.pop() : [];
              args.length = numArgs;
              for (let i = 0; i < numArgs; i++) args[i] = stack.pop();
            }
            const ctor = (methodName === undefined || methodName === null || methodName === '')
              ? obj
              : this._getMember(obj, String(methodName));
            let instance;
            try {
              if (typeof ctor === 'function') {
                if (ctor._isAvm1Fn) {
                  instance = Object.create(ctor.prototype || Object.prototype);
                  const r = this._invokeValue(ctor, instance, args);
                  if (r && typeof r === 'object') instance = r;
                } else {
                  try { instance = new ctor(...args); } catch (_) { instance = {}; }
                }
              } else {
                const mStr = methodName ? String(methodName) : '';
                if (mStr && /^(BitmapData|Point|Rectangle|Matrix|ColorTransform|Transform|BlurFilter|GlowFilter|DropShadowFilter|BevelFilter|ColorMatrixFilter|ConvolutionFilter|DisplacementMapFilter|FileReference|ExternalInterface)$/i.test(mStr)) {
                  this._recordMissingApi(`new ${mStr}()`);
                }
                instance = {};
              }
            } finally {
              if (args !== EMPTY_ARR) {
                args.length = 0;
                if (this._argsPool.length < 64) this._argsPool.push(args);
              }
            }
            stack.push(instance);
            break;
          }

          default:
            // Always record unrecognized opcodes (zero cost on handled opcodes, capped at 64)
            if (this._dbgUnhandledOpcodes.size < 64) {
              this._dbgUnhandledOpcodes.add(`0x${code.toString(16).toUpperCase().padStart(2, '0')}`);
            }
            break;
        }
      }

      return undefined;
      } finally {
        stack.length = 0;
        withStack.length = 0;
        withEndOffsets.length = 0;
        if (fPool.length < 64) fPool.push(frame);
      }
    }
  }

  NS.installExecMethods = function installExecMethods(proto) {
    S.installPrototypeMethods(proto, _Avm1ExecMethods);
  };
  if (typeof module !== "undefined" && module.exports) module.exports = { installExecMethods: NS.installExecMethods };
})(typeof window !== "undefined" ? window : globalThis);
