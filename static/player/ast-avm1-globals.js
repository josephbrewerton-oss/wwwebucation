/**
 * static/player/ast-avm1-globals.js
 *
 * Pure-SVG AVM1 Micro-VM — Flash Standard Globals (Stage, Key, Mouse, Sound, Color, Math, SharedObject).
 * Peer lazy module loaded after ast-avm1-movieclip.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null);
  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;
  const { AVM1TextField, AVM1Button, AVM1MovieClip } = NS;

  class _Avm1GlobalsMethods {
    _createFlashGlobals() {
      const vm = this;
      const g = Object.create(null);

      // Key object (aligned with Ruffle / Flash AVM1 Key specification)
      const KeyObj = {
        LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40,
        SPACE: 32, ENTER: 13, SHIFT: 16, CONTROL: 17, ALT: 18,
        ESCAPE: 27, BACKSPACE: 8, TAB: 9, CAPSLOCK: 20,
        DELETEKEY: 46, INSERT: 45, HOME: 36, END: 35,
        PGUP: 33, PGDN: 34, NUMLOCK: 144, SCROLLLOCK: 145,
        isDown(code) {
          const kc = Number(code) | 0;
          if (vm._dbgPolledKeys && vm._dbgPolledKeys.size < 64) vm._dbgPolledKeys.add(kc);
          const down = vm._keysDown.has(kc) || (vm._inFrameStep && vm._latchedKeysDown.has(kc));
          if (down && vm._dbgKeyDownHits) {
            vm._dbgKeyDownHits[kc] = (vm._dbgKeyDownHits[kc] || 0) + 1;
          }
          return down;
        },
        getCode() {
          vm._dbgKeyGetCodeCalls = (vm._dbgKeyGetCodeCalls || 0) + 1;
          return vm._lastKeyCode;
        },
        getAscii() { return vm._lastKeyAscii; },
        isToggled(code) { return vm._toggledKeys.has(Number(code) | 0); },
        addListener(obj) {
          if (obj && vm._keyListeners.indexOf(obj) === -1) vm._keyListeners.push(obj);
        },
        removeListener(obj) {
          const i = vm._keyListeners.indexOf(obj);
          if (i !== -1) vm._keyListeners.splice(i, 1);
          return i !== -1;
        },
      };

      // Selection object (Flash keyboard focus API with editable SVG TextField caret sync)
      const SelectionObj = {
        getFocus() { return vm._focusedTarget ? (vm._focusedTarget._name || vm._focusedTarget) : null; },
        setFocus(target) {
          const prev = vm._focusedTarget;
          if (prev && prev !== target && typeof prev._setFocused === 'function') {
            prev._setFocused(false);
          }
          vm._focusedTarget = target || null;
          if (vm._focusedTarget && typeof vm._focusedTarget._setFocused === 'function') {
            vm._focusedTarget._setFocused(true);
          }
          for (let i = 0; i < vm._selectionListeners.length; i++) {
            const l = vm._selectionListeners[i];
            if (l && typeof l.onSetFocus === 'function') vm._invokeValue(l.onSetFocus, l, [prev, vm._focusedTarget]);
          }
          return Boolean(target);
        },
        addListener(obj) {
          if (obj && vm._selectionListeners.indexOf(obj) === -1) vm._selectionListeners.push(obj);
        },
        removeListener(obj) {
          const i = vm._selectionListeners.indexOf(obj);
          if (i !== -1) vm._selectionListeners.splice(i, 1);
          return i !== -1;
        },
      };

      // Mouse object (supports custom vector cursors by hiding/restoring stage & interactive cursors)
      const MouseObj = {
        show() {
          vm._mouseHidden = false;
          if (vm.stageSvg && vm.stageSvg.style) vm.stageSvg.style.cursor = '';
          vm._syncAllCursors();
          return 1;
        },
        hide() {
          vm._mouseHidden = true;
          if (vm.stageSvg && vm.stageSvg.style) vm.stageSvg.style.cursor = 'none';
          vm._syncAllCursors();
          return 0;
        },
        addListener(obj) {
          if (obj && vm._mouseListeners.indexOf(obj) === -1) vm._mouseListeners.push(obj);
        },
        removeListener(obj) {
          const i = vm._mouseListeners.indexOf(obj);
          if (i !== -1) vm._mouseListeners.splice(i, 1);
          return i !== -1;
        },
      };

      // Stage object
      const StageObj = {
        get width() { return vm.stageWidth; },
        get height() { return vm.stageHeight; },
        get quality() { return vm._quality; },
        set quality(q) { vm.setQuality(q); },
        scaleMode: 'showAll',
        align: '',
        showMenu: true,
        addListener() {},
        removeListener() {},
      };

      // Flash Color class -> drives live SVG <feColorMatrix> ColorTransform on target MovieClip
      function FlashColor(target) {
        this._target = typeof target === 'string'
          ? (vm._resolveTargetPath(target, vm.rootClip) || null)
          : target;
        this._rgb = 0;
        this._transform = { ra: 100, rb: 0, ga: 100, gb: 0, ba: 100, bb: 0, aa: 100, ab: 0 };
      }
      FlashColor.prototype.setRGB = function (rgb) {
        const val = (Number(rgb) || 0) & 0xffffff;
        this._rgb = val;
        const r = (val >>> 16) & 0xff;
        const g = (val >>> 8) & 0xff;
        const b = val & 0xff;
        this.setTransform({ ra: 0, rb: r, ga: 0, gb: g, ba: 0, bb: b, aa: 100, ab: 0 });
      };
      FlashColor.prototype.getRGB = function () { return this._rgb; };
      FlashColor.prototype.setTransform = function (t) {
        if (!t || typeof t !== 'object') return;
        const next = {
          ra: t.ra !== undefined ? Number(t.ra) : this._transform.ra,
          rb: t.rb !== undefined ? Number(t.rb) : this._transform.rb,
          ga: t.ga !== undefined ? Number(t.ga) : this._transform.ga,
          gb: t.gb !== undefined ? Number(t.gb) : this._transform.gb,
          ba: t.ba !== undefined ? Number(t.ba) : this._transform.ba,
          bb: t.bb !== undefined ? Number(t.bb) : this._transform.bb,
          aa: t.aa !== undefined ? Number(t.aa) : this._transform.aa,
          ab: t.ab !== undefined ? Number(t.ab) : this._transform.ab,
        };
        this._transform = next;
        const tgt = this._target;
        if (tgt && tgt.svgEl) {
          const cx = [
            Math.round((next.ra / 100) * 256),
            Math.round((next.ga / 100) * 256),
            Math.round((next.ba / 100) * 256),
            Math.round((next.aa / 100) * 256),
            Math.round(next.rb),
            Math.round(next.gb),
            Math.round(next.bb),
            Math.round(next.ab),
          ];
          tgt._scriptColorTransform = cx;
          const activeFl = (Array.isArray(tgt._filters) && tgt._filters.length > 0)
            ? tgt._filters
            : (tgt.svgEl._swfFxFilters || null);
          vm._applyVisualFx(tgt.svgEl, cx, activeFl);
        }
      };
      FlashColor.prototype.getTransform = function () { return { ...this._transform }; };

      // Flash Sound class -> zero-dependency Web Audio API (PCM / SWF IMA ADPCM / MP3)
      function FlashSound(target) {
        this._target = target;
        this._id = null;
        this._soundId = null;
        this._volume = 100;
        this._pan = 0;
        this._startMs = -1;
        this._isPlaying = false;
        this._completed = false;
        this._durationMs = 0;
        this._playGen = 0;
      }
      Object.defineProperty(FlashSound.prototype, 'duration', {
        get() { return this._durationMs || 0; },
        enumerable: true,
        configurable: true,
      });
      Object.defineProperty(FlashSound.prototype, 'position', {
        get() {
          if (this._completed) return this._durationMs || 0;
          if (!this._isPlaying || this._startMs < 0) return 0;
          const elapsed = Math.max(0, vm._elapsedMs - this._startMs);
          return this._durationMs > 0 ? Math.min(this._durationMs, elapsed) : elapsed;
        },
        enumerable: true,
        configurable: true,
      });
      FlashSound.prototype.attachSound = function (linkageId) {
        this._id = String(linkageId || '');
        const resolved = vm._lookupExport(this._id);
        this._soundId = resolved !== undefined ? resolved : (Number(this._id) || null);
        const def = this._soundId != null && vm.program.sn ? vm.program.sn[this._soundId] : null;
        this._durationMs = (def && def.sc && def.rate) ? Math.round((def.sc / def.rate) * 1000) : 400;
        this._completed = false;
      };
      FlashSound.prototype.start = function (secondOffset, loops) {
        const self = this;
        const gen = ++this._playGen;
        const loopsN = Math.max(1, Number(loops) || 1);
        const offsetMs = Math.max(0, Number(secondOffset) || 0) * 1000;
        this._startMs = Math.max(0, vm._elapsedMs - offsetMs);
        this._isPlaying = true;
        this._completed = false;
        const onComplete = () => {
          if (self._playGen !== gen) return;
          self._isPlaying = false;
          self._completed = true;
          const cb = vm._getMember(self, 'onSoundComplete');
          if (typeof cb === 'function') {
            vm._invokeValue(cb, self, []);
          }
        };
        if (this._soundId == null) {
          vm._scheduleSoundComplete(Math.min(400, this._durationMs || 250), onComplete);
          return;
        }
        vm._playSwfSound(this._soundId, {
          offsetSec: Math.max(0, Number(secondOffset) || 0),
          loops: loopsN,
          volume: this._volume,
          pan: this._pan,
          onComplete,
        });
      };
      FlashSound.prototype.stop = function (linkageId) {
        this._playGen++;
        this._isPlaying = false;
        this._completed = false;
        if (linkageId) {
          const resolved = vm._lookupExport(String(linkageId));
          if (resolved !== undefined) vm._stopSwfSound(resolved);
        } else if (this._soundId != null) {
          vm._stopSwfSound(this._soundId);
        } else {
          vm.stopAllSounds();
        }
      };
      FlashSound.prototype.setVolume = function (v) {
        this._volume = Math.max(0, Math.min(100, Number(v) || 0));
        if (this._soundId != null) vm._updateSwfSoundParams(this._soundId, this._volume, null);
      };
      FlashSound.prototype.getVolume = function () { return this._volume; };
      FlashSound.prototype.setPan = function (p) {
        this._pan = Math.max(-100, Math.min(100, Number(p) || 0));
        if (this._soundId != null) vm._updateSwfSoundParams(this._soundId, null, this._pan);
      };
      FlashSound.prototype.getPan = function () { return this._pan; };

      // Flash SharedObject — offline-only localStorage persistence with safe in-memory fallback (zero network egress)
      const _soMemStores = Object.create(null);
      const _sanitizeAvm1SoKey = (name, localPath) => {
        const cleanName = String(name || 'default').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 96);
        const cleanPath = String(localPath || '/').replace(/[^a-zA-Z0-9._/-]/g, '_').slice(0, 64);
        return `ast_avm1_so_${cleanPath}_${cleanName}`;
      };
      const _readSoStorage = (key) => {
        try {
          if (typeof global !== 'undefined' && global.localStorage) {
            const raw = global.localStorage.getItem(key);
            if (typeof raw === 'string' && raw.length > 0) {
              const obj = JSON.parse(raw);
              if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
            }
          }
        } catch (_) {}
        return null;
      };
      const SharedObjectObj = {
        _stores: _soMemStores,
        getLocal(name, localPath) {
          const key = _sanitizeAvm1SoKey(name, localPath);
          if (!_soMemStores[key]) {
            const restored = _readSoStorage(key);
            const initialData = Object.assign(Object.create(null), restored || {});
            _soMemStores[key] = {
              _storageKey: key,
              data: initialData,
              getSize() {
                try { return JSON.stringify(this.data || {}).length; } catch (_) { return 0; }
              },
              flush() {
                try {
                  const serialized = JSON.stringify(this.data || {});
                  if (serialized.length > 512 * 1024) return 'pending';
                  if (typeof global !== 'undefined' && global.localStorage) {
                    try { global.localStorage.setItem(key, serialized); } catch (_) {}
                  }
                  return true;
                } catch (_) {
                  return false;
                }
              },
              clear() {
                this.data = Object.create(null);
                if (typeof global !== 'undefined' && global.localStorage) {
                  try { global.localStorage.removeItem(key); } catch (_) {}
                }
              },
            };
          }
          return _soMemStores[key];
        },
      };

      // VM-isolated Object & MovieClip constructors (supports AS2 Object.registerClass & MovieClip.prototype safely)
      function FlashObject(val) {
        return val !== undefined ? Object(val) : {};
      }
      FlashObject.prototype = Object.prototype;
      FlashObject.registerClass = function (linkageId, ctor) {
        if (!linkageId) return false;
        const key = String(linkageId).toLowerCase();
        if (typeof ctor === 'function') {
          vm._registeredClasses.set(key, ctor);
          return true;
        }
        vm._registeredClasses.delete(key);
        return true;
      };

      function FlashMovieClip() {}
      FlashMovieClip.prototype = vm._mcProto;

      // Flash ASBroadcaster (used widely by Flash MX/8 preloaders and UI components)
      const ASBroadcasterObj = {
        initialize(obj) {
          if (!obj || (typeof obj !== 'object' && typeof obj !== 'function')) return;
          obj._listeners = [];
          obj.addListener = function (listener) {
            if (!listener) return false;
            this.removeListener(listener);
            this._listeners.push(listener);
            return true;
          };
          obj.removeListener = function (listener) {
            const idx = this._listeners.indexOf(listener);
            if (idx !== -1) {
              this._listeners.splice(idx, 1);
              return true;
            }
            return false;
          };
          obj.broadcastMessage = function (eventName, ...bArgs) {
            const list = this._listeners ? this._listeners.slice() : [];
            for (let i = 0; i < list.length; i++) {
              const fn = vm._getMember(list[i], eventName);
              if (typeof fn === 'function') vm._invokeValue(fn, list[i], bArgs);
            }
          };
        },
      };

      const SystemObj = {
        capabilities: {
          version: 'LNX 10,0,0,0',
          playerType: 'PlugIn',
          language: 'en',
          os: 'Web',
          screenResolutionX: vm.stageWidth,
          screenResolutionY: vm.stageHeight,
        },
        security: {
          allowDomain() {},
          allowInsecureDomain() {},
        },
        useCodepage: false,
      };

      function FlashMovieClipLoader() {
        this._listeners = [];
      }
      FlashMovieClipLoader.prototype.addListener = function (l) {
        if (l && this._listeners.indexOf(l) === -1) this._listeners.push(l);
        return true;
      };
      FlashMovieClipLoader.prototype.removeListener = function (l) {
        const i = this._listeners.indexOf(l);
        if (i !== -1) this._listeners.splice(i, 1);
        return i !== -1;
      };
      FlashMovieClipLoader.prototype.getProgress = function () {
        const fl = vm.program.fl || 4096;
        return { bytesLoaded: fl, bytesTotal: fl };
      };
      FlashMovieClipLoader.prototype.loadClip = function (_url, target) {
        const tgt = vm._resolveTargetPath(target, vm.rootClip) || target;
        const fl = vm.program.fl || 4096;
        const list = this._listeners.slice();
        for (let i = 0; i < list.length; i++) {
          const l = list[i];
          if (l && typeof l.onLoadStart === 'function') vm._invokeValue(l.onLoadStart, l, [tgt]);
          if (l && typeof l.onLoadProgress === 'function') vm._invokeValue(l.onLoadProgress, l, [tgt, fl, fl]);
          if (l && typeof l.onLoadComplete === 'function') vm._invokeValue(l.onLoadComplete, l, [tgt, 200]);
          if (l && typeof l.onLoadInit === 'function') vm._invokeValue(l.onLoadInit, l, [tgt]);
        }
        return true;
      };
      FlashMovieClipLoader.prototype.unloadClip = function () { return true; };

      function FlashArray(...args) {
        if (args.length === 1 && typeof args[0] === 'number' && Number.isFinite(args[0]) && args[0] >= 0 && Math.floor(args[0]) === args[0]) {
          return new Array(args[0]);
        }
        return args.slice();
      }
      FlashArray.prototype = Array.prototype;
      FlashArray.CASEINSENSITIVE = 1;
      FlashArray.DESCENDING = 2;
      FlashArray.UNIQUESORT = 4;
      FlashArray.RETURNINDEXEDARRAY = 8;
      FlashArray.NUMERIC = 16;

      function FlashNumber(v) {
        if (new.target) return new Number(arguments.length === 0 ? 0 : toAvm1Number(v));
        return arguments.length === 0 ? 0 : toAvm1Number(v);
      }
      FlashNumber.prototype = Number.prototype;
      FlashNumber.MAX_VALUE = Number.MAX_VALUE;
      FlashNumber.MIN_VALUE = Number.MIN_VALUE;
      FlashNumber.NaN = NaN;
      FlashNumber.NEGATIVE_INFINITY = -Infinity;
      FlashNumber.POSITIVE_INFINITY = Infinity;

      function FlashString(v) {
        if (new.target) return new String(arguments.length === 0 ? '' : vm._toStr(v));
        return arguments.length === 0 ? '' : vm._toStr(v);
      }
      FlashString.prototype = String.prototype;
      FlashString.fromCharCode = String.fromCharCode;

      function FlashBoolean(v) {
        if (new.target) return new Boolean(arguments.length === 0 ? false : vm._toBool(v));
        return arguments.length === 0 ? false : vm._toBool(v);
      }
      FlashBoolean.prototype = Boolean.prototype;

      g.Math = Math;
      g.Key = KeyObj;
      g.Mouse = MouseObj;
      g.Selection = SelectionObj;
      g.Stage = StageObj;
      g.System = SystemObj;
      g.ASBroadcaster = ASBroadcasterObj;
      g.MovieClipLoader = FlashMovieClipLoader;
      g.Color = FlashColor;
      g.Sound = FlashSound;
      g.SharedObject = SharedObjectObj;
      g.Array = FlashArray;
      g.Object = FlashObject;
      g.String = FlashString;
      g.Number = FlashNumber;
      g.Boolean = FlashBoolean;
      g.Date = Date;
      function FlashTextFormat(font, size, color, bold, italic, underline, url, target, align) {
        if (font !== undefined) this.font = font;
        if (size !== undefined) this.size = size;
        if (color !== undefined) this.color = color;
        if (bold !== undefined) this.bold = bold;
        if (italic !== undefined) this.italic = italic;
        if (underline !== undefined) this.underline = underline;
        if (url !== undefined) this.url = url;
        if (target !== undefined) this.target = target;
        if (align !== undefined) this.align = align;
      }

      // Lightweight offline LoadVars & XML stubs so SWFs loading remote high-scores/configs never hang waiting on callbacks
      function FlashLoadVars() {
        this.loaded = false;
      }
      FlashLoadVars.prototype.decode = function (qs) {
        const s = String(qs || '');
        if (!s) return;
        const pairs = s.split('&');
        for (let i = 0; i < pairs.length; i++) {
          const eq = pairs[i].indexOf('=');
          if (eq <= 0) continue;
          try {
            this[decodeURIComponent(pairs[i].slice(0, eq))] = decodeURIComponent(pairs[i].slice(eq + 1));
          } catch (_) {
            this[pairs[i].slice(0, eq)] = pairs[i].slice(eq + 1);
          }
        }
      };
      FlashLoadVars.prototype.load = function () {
        const self = this;
        vm._scheduleSoundComplete(50, () => {
          self.loaded = false;
          const onData = vm._getMember(self, 'onData');
          if (typeof onData === 'function') vm._invokeValue(onData, self, [undefined]);
          else {
            const onLoad = vm._getMember(self, 'onLoad');
            if (typeof onLoad === 'function') vm._invokeValue(onLoad, self, [false]);
          }
        });
        return true;
      };
      FlashLoadVars.prototype.send = function () { return true; };
      FlashLoadVars.prototype.sendAndLoad = function (_url, target) {
        const t = target || this;
        if (t && typeof t.load === 'function') t.load();
        return true;
      };
      FlashLoadVars.prototype.getBytesLoaded = function () { return 0; };
      FlashLoadVars.prototype.getBytesTotal = function () { return 0; };

      function FlashXML(src) {
        this.ignoreWhite = false;
        this.loaded = false;
        this.status = 0;
        this.nodeType = 1;
        this.nodeName = null;
        this.nodeValue = null;
        this.attributes = {};
        this.childNodes = [];
        this.firstChild = null;
        this.lastChild = null;
        if (typeof src === 'string' && src.trim()) this.parseXML(src);
      }
      FlashXML.prototype.parseXML = function (str) {
        this.childNodes = [];
        this.firstChild = null;
        this.lastChild = null;
        this.loaded = true;
        this.status = 0;
        const raw = String(str || '').trim();
        if (!raw) return;
        const linkSiblings = (node) => {
          const kids = node.childNodes || [];
          for (let i = 0; i < kids.length; i++) {
            kids[i].parentNode = node;
            kids[i].previousSibling = i > 0 ? kids[i - 1] : null;
            kids[i].nextSibling = i + 1 < kids.length ? kids[i + 1] : null;
          }
          node.firstChild = kids[0] || null;
          node.lastChild = kids[kids.length - 1] || null;
        };
        if (typeof DOMParser !== 'undefined') {
          try {
            const doc = new DOMParser().parseFromString(raw, 'text/xml');
            const wrapNode = (domNode) => {
              if (!domNode) return null;
              if (domNode.nodeType === 3) {
                const txt = domNode.nodeValue || '';
                if (this.ignoreWhite && !txt.trim()) return null;
                return { nodeType: 3, nodeName: null, nodeValue: txt, attributes: {}, childNodes: [], firstChild: null, lastChild: null, parentNode: null, previousSibling: null, nextSibling: null, toString() { return txt; } };
              }
              if (domNode.nodeType !== 1) return null;
              const attrs = {};
              if (domNode.attributes) {
                for (let i = 0; i < domNode.attributes.length; i++) {
                  attrs[domNode.attributes[i].name] = domNode.attributes[i].value;
                }
              }
              const kids = [];
              const rawKids = domNode.childNodes || [];
              for (let i = 0; i < rawKids.length; i++) {
                const k = wrapNode(rawKids[i]);
                if (k) kids.push(k);
              }
              const el = {
                nodeType: 1,
                nodeName: domNode.nodeName,
                nodeValue: null,
                attributes: attrs,
                childNodes: kids,
                firstChild: null,
                lastChild: null,
                parentNode: null,
                previousSibling: null,
                nextSibling: null,
                toString() { return domNode.outerHTML || ''; },
              };
              linkSiblings(el);
              return el;
            };
            const rootEl = doc && doc.documentElement && !doc.querySelector('parsererror') ? wrapNode(doc.documentElement) : null;
            if (rootEl) {
              this.childNodes = [rootEl];
              linkSiblings(this);
              return;
            }
          } catch (_) {}
        }
        // Pure-JS linear O(n) XML parser fallback (for environments without DOMParser; zero regex backtracking)
        const stack = [this];
        const len = raw.length;
        let pos = 0;
        const isSpace = (ch) => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
        const isNameStart = (ch) => (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || ch === '_';
        const isNameChar = (ch) => isNameStart(ch) || (ch >= '0' && ch <= '9') || ch === ':' || ch === '.' || ch === '-';

        while (pos < len) {
          const lt = raw.indexOf('<', pos);
          if (lt === -1) {
            const txt = raw.slice(pos);
            if (!this.ignoreWhite || txt.trim()) {
              const parent = stack[stack.length - 1];
              parent.childNodes.push({
                nodeType: 3, nodeName: null, nodeValue: txt, attributes: {},
                childNodes: [], firstChild: null, lastChild: null,
                parentNode: parent, previousSibling: null, nextSibling: null,
                toString() { return txt; },
              });
            }
            break;
          }
          if (lt > pos) {
            const txt = raw.slice(pos, lt);
            if (!this.ignoreWhite || txt.trim()) {
              const parent = stack[stack.length - 1];
              parent.childNodes.push({
                nodeType: 3, nodeName: null, nodeValue: txt, attributes: {},
                childNodes: [], firstChild: null, lastChild: null,
                parentNode: parent, previousSibling: null, nextSibling: null,
                toString() { return txt; },
              });
            }
          }
          pos = lt;
          if (raw.startsWith('<!--', pos)) {
            const end = raw.indexOf('-->', pos + 4);
            pos = end === -1 ? len : end + 3;
            continue;
          }
          if (raw.startsWith('<?', pos)) {
            const end = raw.indexOf('?>', pos + 2);
            pos = end === -1 ? len : end + 2;
            continue;
          }
          if (raw.startsWith('<![CDATA[', pos)) {
            const end = raw.indexOf(']]>', pos + 9);
            const txt = end === -1 ? raw.slice(pos + 9) : raw.slice(pos + 9, end);
            if (!this.ignoreWhite || txt.trim()) {
              const parent = stack[stack.length - 1];
              parent.childNodes.push({
                nodeType: 3, nodeName: null, nodeValue: txt, attributes: {},
                childNodes: [], firstChild: null, lastChild: null,
                parentNode: parent, previousSibling: null, nextSibling: null,
                toString() { return txt; },
              });
            }
            pos = end === -1 ? len : end + 3;
            continue;
          }
          if (raw.startsWith('</', pos)) {
            const end = raw.indexOf('>', pos + 2);
            if (stack.length > 1) linkSiblings(stack.pop());
            pos = end === -1 ? len : end + 1;
            continue;
          }
          // Opening or self-closing tag
          let i = pos + 1;
          if (i < len && isNameStart(raw[i])) {
            const nameStart = i;
            i++;
            while (i < len && isNameChar(raw[i])) i++;
            const tagName = raw.slice(nameStart, i);
            const attrs = {};
            let selfClose = false;
            while (i < len) {
              while (i < len && isSpace(raw[i])) i++;
              if (i >= len) break;
              if (raw[i] === '>') { i++; break; }
              if (raw[i] === '/' && i + 1 < len && raw[i + 1] === '>') {
                selfClose = true;
                i += 2;
                break;
              }
              if (!isNameStart(raw[i])) {
                const gt = raw.indexOf('>', i);
                i = gt === -1 ? len : gt + 1;
                break;
              }
              const kStart = i;
              i++;
              while (i < len && isNameChar(raw[i])) i++;
              const attrKey = raw.slice(kStart, i);
              while (i < len && isSpace(raw[i])) i++;
              if (i < len && raw[i] === '=') {
                i++;
                while (i < len && isSpace(raw[i])) i++;
                let attrVal = '';
                if (i < len && (raw[i] === '"' || raw[i] === "'")) {
                  const quote = raw[i++];
                  const vStart = i;
                  const vEnd = raw.indexOf(quote, vStart);
                  if (vEnd === -1) {
                    attrVal = raw.slice(vStart);
                    i = len;
                  } else {
                    attrVal = raw.slice(vStart, vEnd);
                    i = vEnd + 1;
                  }
                } else {
                  const vStart = i;
                  while (i < len && !isSpace(raw[i]) && raw[i] !== '>' && raw[i] !== '/') i++;
                  attrVal = raw.slice(vStart, i);
                }
                attrs[attrKey] = attrVal;
              }
            }
            const parent = stack[stack.length - 1];
            const el = {
              nodeType: 1, nodeName: tagName, nodeValue: null, attributes: attrs,
              childNodes: [], firstChild: null, lastChild: null,
              parentNode: parent, previousSibling: null, nextSibling: null,
              toString() { return `<${this.nodeName}/>`; },
            };
            parent.childNodes.push(el);
            if (!selfClose) stack.push(el);
            pos = i;
          } else {
            // Malformed '<' character; skip safely
            pos = lt + 1;
          }
        }
        while (stack.length > 0) linkSiblings(stack.pop());
      };
      FlashXML.prototype.load = function () {
        const self = this;
        vm._scheduleSoundComplete(50, () => {
          self.loaded = false;
          const onLoad = vm._getMember(self, 'onLoad');
          if (typeof onLoad === 'function') vm._invokeValue(onLoad, self, [false]);
        });
        return true;
      };
      FlashXML.prototype.send = function () { return true; };
      FlashXML.prototype.sendAndLoad = function (_url, target) {
        const t = target || this;
        if (t && typeof t.load === 'function') t.load();
        return true;
      };
      FlashXML.prototype.getBytesLoaded = function () { return 0; };
      FlashXML.prototype.getBytesTotal = function () { return 0; };

      g.MovieClip = FlashMovieClip;
      g.TextField = AVM1TextField;
      g.TextFormat = FlashTextFormat;
      g.LoadVars = FlashLoadVars;
      g.XML = FlashXML;
      g.Function = Function;
      g.Error = Error;
      g.NaN = NaN;
      g.Infinity = Infinity;
      g.isNaN = isNaN;
      g.isFinite = isFinite;
      g.parseInt = parseInt;
      g.parseFloat = parseFloat;
      g.escape = escape;
      g.unescape = unescape;
      g.int = (v) => Math.trunc(vm._toNum(v));
      g.random = (n) => Math.floor(Math.random() * Math.max(1, Math.floor(vm._toNum(n))));
      g.getTimer = () => Math.max(1, Math.round(vm._elapsedMs));
      g.trace = (m) => { vm._pushTrace(String(m)); };
      g.updateAfterEvent = () => {};
      g.ASSetPropFlags = () => {};
      g.fscommand = (cmd) => {
        if (cmd && vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`fscommand(${String(cmd).slice(0, 48)})`);
      };
      g.getURL = (url) => {
        if (url && vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`getURL(${String(url).slice(0, 64)})`);
      };
      g.loadMovieNum = (url) => {
        if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`loadMovieNum(${String(url || '').slice(0, 64)})`);
      };
      g.loadVariablesNum = (url) => {
        if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(`loadVariablesNum(${String(url || '').slice(0, 64)})`);
      };
      g.stopAllSounds = () => { vm.stopAllSounds(); };
      g.duplicateMovieClip = function (target, newName, depth) {
        const src = vm._resolveTargetPath(target, (this && this._isMovieClip) ? this : vm.rootClip);
        if (src && src._isMovieClip) return src.duplicateMovieClip(vm._toStr(newName), Math.floor(vm._toNum(depth)));
        return undefined;
      };
      g.removeMovieClip = function (target) {
        const tgt = vm._resolveTargetPath(target, (this && this._isMovieClip) ? this : vm.rootClip);
        if (tgt && tgt._isMovieClip) tgt.removeMovieClip();
      };
      g.getProperty = function (target, prop) {
        const tgt = vm._resolveTargetPath(target, (this && this._isMovieClip) ? this : vm.rootClip);
        if (!tgt) return undefined;
        const pName = typeof prop === 'number' ? PROP_BY_INDEX[Math.floor(prop)] : String(prop || '');
        return pName ? vm._getClipProp(tgt, pName) : undefined;
      };
      g.setProperty = function (target, prop, val) {
        const tgt = vm._resolveTargetPath(target, (this && this._isMovieClip) ? this : vm.rootClip);
        if (!tgt) return;
        const pName = typeof prop === 'number' ? PROP_BY_INDEX[Math.floor(prop)] : String(prop || '');
        if (pName) vm._setClipProp(tgt, pName, val);
      };
      g.targetPath = function (target) {
        const tgt = vm._resolveTargetPath(target, (this && this._isMovieClip) ? this : vm.rootClip);
        return tgt && tgt._isMovieClip ? (tgt.getDotPath ? tgt.getDotPath() : tgt.getTargetPath()) : undefined;
      };
      g.setInterval = function (...args) {
        const id = vm._nextIntervalId++;
        if (typeof args[0] === 'function') {
          const fn = args[0];
          const ms = Math.max(10, Number(args[1]) || 16);
          vm._intervals.set(id, { fn, thisObj: fn._defClip || vm.rootClip, args: args.slice(2), ms, acc: 0 });
        } else if (args[0] && typeof args[1] === 'string') {
          const obj = args[0];
          const methodName = args[1];
          const ms = Math.max(10, Number(args[2]) || 16);
          vm._intervals.set(id, { obj, methodName, args: args.slice(3), ms, acc: 0 });
        }
        return id;
      };
      g.clearInterval = function (id) { vm._intervals.delete(Number(id)); };
      g.setTimeout = function (...args) {
        const id = g.setInterval(...args);
        const rec = vm._intervals.get(id);
        if (rec) rec.once = true;
        return id;
      };
      g.clearTimeout = g.clearInterval;

      // Diagnostic stubs for unsupported Flash 6-8 / AS2 APIs so silent missing-API failures surface in watchdog telemetry
      const makeMissingApiCtor = (apiName, bucket) => {
        return function UnsupportedFlashApiStub() {
          if (bucket === 'ext') {
            if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add(apiName);
          } else {
            vm._recordMissingApi(apiName);
          }
          return this;
        };
      };
      g.LocalConnection = makeMissingApiCtor('LocalConnection', 'api');
      g.XMLSocket = makeMissingApiCtor('XMLSocket', 'ext');
      g.NetConnection = makeMissingApiCtor('NetConnection', 'ext');
      g.NetStream = makeMissingApiCtor('NetStream', 'api');
      g.Camera = { get: () => { vm._recordMissingApi('Camera.get'); return null; } };
      g.Microphone = { get: () => { vm._recordMissingApi('Microphone.get'); return null; } };
      g.PrintJob = makeMissingApiCtor('PrintJob', 'api');
      g.FileReference = makeMissingApiCtor('FileReference', 'api');
      g.FileReferenceList = makeMissingApiCtor('FileReferenceList', 'api');

      const makeFlashPkgStub = (pkgPrefix, names, bucket) => {
        const pkg = {};
        for (let i = 0; i < names.length; i++) {
          const n = names[i];
          const full = `${pkgPrefix}.${n}`;
          const ctor = makeMissingApiCtor(full, bucket);
          ctor.loadBitmap = () => { vm._recordMissingApi(`${full}.loadBitmap`); return {}; };
          pkg[n] = ctor;
        }
        return pkg;
      };
      const rgbHex = (c) => '#' + ((Number(c) || 0) & 0xffffff).toString(16).padStart(6, '0');
      const sharedGeom = S && typeof S.createFlashGeomPrimitives === 'function'
        ? S.createFlashGeomPrimitives()
        : null;
      const flashGeom = {
        Point: sharedGeom ? sharedGeom.Point : function Point(x, y) { this.x = Number(x) || 0; this.y = Number(y) || 0; return this; },
        Rectangle: sharedGeom ? sharedGeom.Rectangle : function Rectangle(x, y, width, height) { this.x = Number(x) || 0; this.y = Number(y) || 0; this.width = Number(width) || 0; this.height = Number(height) || 0; return this; },
        Matrix: sharedGeom ? sharedGeom.Matrix : function Matrix(a, b, c, d, tx, ty) { this.a = a === undefined ? 1 : Number(a); this.b = Number(b) || 0; this.c = Number(c) || 0; this.d = d === undefined ? 1 : Number(d); this.tx = Number(tx) || 0; this.ty = Number(ty) || 0; return this; },
        ColorTransform: sharedGeom ? sharedGeom.ColorTransform : function ColorTransform(rm, gm, bm, am, ro, go, bo, ao) { this.redMultiplier = rm === undefined ? 1 : Number(rm); this.greenMultiplier = gm === undefined ? 1 : Number(gm); this.blueMultiplier = bm === undefined ? 1 : Number(bm); this.alphaMultiplier = am === undefined ? 1 : Number(am); this.redOffset = Number(ro) || 0; this.greenOffset = Number(go) || 0; this.blueOffset = Number(bo) || 0; this.alphaOffset = Number(ao) || 0; return this; },
        Transform: function Transform(mc) {
          const target = typeof mc === 'string'
            ? (vm._resolveTargetPath(mc, vm.rootClip) || null)
            : (mc || null);
          this._target = target;
          const readColorTransform = (clip) => {
            const cx = clip && (clip._scriptColorTransform || (clip.svgEl && clip.svgEl._swfFxCx));
            if (Array.isArray(cx) && cx.length >= 8) {
              return new flashGeom.ColorTransform(
                cx[0] / 256, cx[1] / 256, cx[2] / 256, cx[3] / 256,
                cx[4], cx[5], cx[6], cx[7]
              );
            }
            return new flashGeom.ColorTransform(1, 1, 1, 1, 0, 0, 0, 0);
          };
          Object.defineProperties(this, {
            colorTransform: {
              enumerable: true,
              configurable: true,
              get() { return readColorTransform(target); },
              set(ct) {
                if (!target || !ct || typeof ct !== 'object') return;
                const rm = ct.redMultiplier === undefined ? 1 : Number(ct.redMultiplier);
                const gm = ct.greenMultiplier === undefined ? 1 : Number(ct.greenMultiplier);
                const bm = ct.blueMultiplier === undefined ? 1 : Number(ct.blueMultiplier);
                const am = ct.alphaMultiplier === undefined ? 1 : Number(ct.alphaMultiplier);
                const ro = Number(ct.redOffset) || 0;
                const go = Number(ct.greenOffset) || 0;
                const bo = Number(ct.blueOffset) || 0;
                const ao = Number(ct.alphaOffset) || 0;
                const cx = [
                  Math.round(rm * 256), Math.round(gm * 256), Math.round(bm * 256), Math.round(am * 256),
                  Math.round(ro), Math.round(go), Math.round(bo), Math.round(ao),
                ];
                target._scriptColorTransform = cx;
                if (target.svgEl) {
                  const activeFl = (Array.isArray(target._filters) && target._filters.length > 0)
                    ? target._filters
                    : (target.svgEl._swfFxFilters || null);
                  vm._applyVisualFx(target.svgEl, cx, activeFl);
                }
              },
            },
            concatenatedColorTransform: {
              enumerable: true,
              configurable: true,
              get() {
                const chain = [];
                let cur = target;
                let guard = 0;
                while (cur && guard++ < 32) {
                  chain.push(cur);
                  cur = cur._parent || null;
                }
                const acc = new flashGeom.ColorTransform(1, 1, 1, 1, 0, 0, 0, 0);
                for (let i = chain.length - 1; i >= 0; i--) {
                  acc.concat(readColorTransform(chain[i]));
                }
                return acc;
              },
            },
            matrix: {
              enumerable: true,
              configurable: true,
              get() {
                const m = target && typeof target.getLocalMatrix === 'function' ? target.getLocalMatrix() : IDENTITY_MAT;
                return new flashGeom.Matrix(m[0], m[1], m[2], m[3], m[4], m[5]);
              },
              set(m) {
                if (!target || !m || typeof m !== 'object') return;
                const arr = [
                  m.a === undefined ? 1 : Number(m.a),
                  m.b === undefined ? 0 : Number(m.b),
                  m.c === undefined ? 0 : Number(m.c),
                  m.d === undefined ? 1 : Number(m.d),
                  m.tx === undefined ? 0 : Number(m.tx),
                  m.ty === undefined ? 0 : Number(m.ty),
                ];
                target._customMatrix = arr;
                target._scriptModifiedTransform = true;
                const dec = decomposeMat(arr);
                target._x = dec.x;
                target._y = dec.y;
                target._xscale = dec.xscale;
                target._yscale = dec.yscale;
                target._rotation = dec.rotation;
                if (typeof target._markTransformDirty === 'function') {
                  target._markTransformDirty();
                  target._markSvgDirty();
                } else if (typeof target.commitSvg === 'function') {
                  target.commitSvg();
                }
              },
            },
            concatenatedMatrix: {
              enumerable: true,
              configurable: true,
              get() {
                const m = target && typeof target.getWorldMatrix === 'function' ? target.getWorldMatrix() : IDENTITY_MAT;
                return new flashGeom.Matrix(m[0], m[1], m[2], m[3], m[4], m[5]);
              },
            },
            pixelBounds: {
              enumerable: true,
              configurable: true,
              get() {
                if (target && typeof target.getWorldBBox === 'function') {
                  const bb = target.getWorldBBox(true);
                  return new flashGeom.Rectangle(bb.x, bb.y, bb.w, bb.h);
                }
                return new flashGeom.Rectangle(0, 0, 0, 0);
              },
            },
          });
          return this;
        },
      };
      vm._getOrCreateClipTransform = (clip) => {
        if (!clip) return new flashGeom.Transform(null);
        if (!clip._transformObj) clip._transformObj = new flashGeom.Transform(clip);
        return clip._transformObj;
      };

      // Pure-SVG Flash 8 flash.display.BitmapData (zero <canvas>, shared pure-JS PNG encoder)
      function AVM1BitmapData(width, height, transparent, fillColor, embeddedEntry) {
        const hasEmbedded = Boolean(embeddedEntry && embeddedEntry.u);
        const rawW = Number(width) || (hasEmbedded ? Number(embeddedEntry.w) : 1);
        const rawH = Number(height) || (hasEmbedded ? Number(embeddedEntry.h) : 1);
        this._isBitmapData = true;
        this.width = Math.max(1, Math.min(4096, Math.floor(rawW))) | 0;
        this.height = Math.max(1, Math.min(4096, Math.floor(rawH))) | 0;
        this.transparent = transparent === undefined ? true : Boolean(transparent);
        const rawFill = fillColor === undefined ? 0xffffffff : (Number(fillColor) >>> 0);
        this._fillColor = this.transparent ? rawFill : ((rawFill | 0xff000000) >>> 0);
        this._pixels = null;
        this._dataUrl = hasEmbedded ? String(embeddedEntry.u) : null;
        this._alphaMaskUrl = hasEmbedded && embeddedEntry.a ? String(embeddedEntry.a) : null;
        this._dirty = !hasEmbedded;
        this._rev = 1;
        this._disposed = false;
        this._owners = null;
        Object.defineProperty(this, 'rectangle', {
          enumerable: true,
          configurable: true,
          get: () => new flashGeom.Rectangle(0, 0, this.width, this.height),
        });
        return this;
      }
      AVM1BitmapData.prototype._attachOwner = function (clip) {
        if (!clip) return;
        if (!this._owners) this._owners = new Set();
        this._owners.add(clip);
      };
      AVM1BitmapData.prototype._detachOwner = function (clip) {
        if (this._owners) this._owners.delete(clip);
      };
      AVM1BitmapData.prototype._ensurePixels = function () {
        if (this._disposed) return null;
        if (!this._pixels) {
          this._pixels = new Uint32Array(this.width * this.height);
          this._pixels.fill(this._fillColor);
        }
        return this._pixels;
      };
      AVM1BitmapData.prototype._touch = function () {
        this._dirty = true;
        this._dataUrl = null;
        this._rev++;
        if (this._locked) {
          this._pendingNotify = true;
          return;
        }
        if (this._owners) {
          this._owners.forEach((clip) => {
            if (clip && !clip._removed && typeof clip._markSvgDirty === 'function') {
              clip._markSvgDirty();
            }
          });
        }
      };
      AVM1BitmapData.prototype.lock = function () {
        this._locked = true;
      };
      AVM1BitmapData.prototype.unlock = function () {
        this._locked = false;
        if (this._pendingNotify) {
          this._pendingNotify = false;
          if (this._owners) {
            this._owners.forEach((clip) => {
              if (clip && !clip._removed && typeof clip._markSvgDirty === 'function') {
                clip._markSvgDirty();
              }
            });
          }
        }
      };
      AVM1BitmapData.prototype.dispose = function () {
        this._pixels = null;
        this._dataUrl = null;
        this._disposed = true;
        this._locked = false;
        this._pendingNotify = false;
        this.width = 0;
        this.height = 0;
        this._rev++;
        if (this._owners) {
          this._owners.forEach((clip) => {
            if (clip && !clip._removed && typeof clip._markSvgDirty === 'function') {
              clip._markSvgDirty();
            }
          });
          this._owners.clear();
        }
      };
      AVM1BitmapData.prototype.getPixel32 = function (x, y) {
        const ix = x | 0, iy = y | 0;
        if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return 0;
        if (!this._pixels) return this._fillColor >>> 0;
        return this._pixels[iy * this.width + ix] >>> 0;
      };
      AVM1BitmapData.prototype.getPixel = function (x, y) {
        return this.getPixel32(x, y) & 0x00ffffff;
      };
      AVM1BitmapData.prototype.setPixel32 = function (x, y, color) {
        const ix = x | 0, iy = y | 0;
        if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
        const px = this._ensurePixels();
        const raw = Number(color) >>> 0;
        px[iy * this.width + ix] = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
        this._touch();
      };
      AVM1BitmapData.prototype.setPixel = function (x, y, color) {
        const ix = x | 0, iy = y | 0;
        if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
        const px = this._ensurePixels();
        const idx = iy * this.width + ix;
        const alpha = this.transparent ? (px[idx] & 0xff000000) : 0xff000000;
        px[idx] = (alpha | (Number(color) & 0x00ffffff)) >>> 0;
        this._touch();
      };
      AVM1BitmapData.prototype.fillRect = function (rect, color) {
        if (this._disposed || !rect) return;
        const x0 = Math.max(0, Math.floor(Number(rect.x) || 0));
        const y0 = Math.max(0, Math.floor(Number(rect.y) || 0));
        const x1 = Math.min(this.width, Math.floor((Number(rect.x) || 0) + (Number(rect.width) || 0)));
        const y1 = Math.min(this.height, Math.floor((Number(rect.y) || 0) + (Number(rect.height) || 0)));
        if (x1 <= x0 || y1 <= y0) return;
        const raw = Number(color) >>> 0;
        const c = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
        if (!this._pixels && x0 === 0 && y0 === 0 && x1 === this.width && y1 === this.height) {
          this._fillColor = c;
          this._touch();
          return;
        }
        const px = this._ensurePixels();
        for (let y = y0; y < y1; y++) {
          px.fill(c, y * this.width + x0, y * this.width + x1);
        }
        this._touch();
      };
      AVM1BitmapData.prototype.copyPixels = function (srcBmd, srcRect, destPt, alphaBmd, alphaPt, mergeAlpha) {
        if (S && S.bmdCopyPixels(this, srcBmd, srcRect, destPt, alphaBmd, alphaPt, mergeAlpha)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.colorTransform = function (rect, ct) {
        if (S && S.bmdColorTransform(this, rect, ct)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.scroll = function (x, y) {
        if (S && S.bmdScroll(this, x, y)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.floodFill = function (x, y, color) {
        if (S && S.bmdFloodFill(this, x, y, color)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.noise = function (randomSeed, low, high, channelOptions, grayScale) {
        if (S && S.bmdNoise(this, randomSeed, low, high, channelOptions, grayScale)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.copyChannel = function (srcBmd, srcRect, destPt, srcChannel, destChannel) {
        if (S && S.bmdCopyChannel(this, srcBmd, srcRect, destPt, srcChannel, destChannel)) {
          this._touch();
        }
      };
      AVM1BitmapData.prototype.threshold = function (srcBmd, srcRect, destPt, op, threshold, color, mask, copySource) {
        if (!S) return 0;
        const hits = S.bmdThreshold(this, srcBmd, srcRect, destPt, op, threshold, color, mask, copySource);
        if (hits > 0 || copySource) this._touch();
        return hits;
      };
      AVM1BitmapData.prototype.draw = function (source, matrix, colorTransform, blendMode, clipRect) {
        if (this._disposed || !source) return;
        const srcBmd = source._isBitmapData ? source : (source._attachedBitmapData || null);
        if (srcBmd && srcBmd._isBitmapData && !srcBmd._disposed) {
          const sx = clipRect ? Math.max(0, Math.floor(Number(clipRect.x) || 0)) : 0;
          const sy = clipRect ? Math.max(0, Math.floor(Number(clipRect.y) || 0)) : 0;
          const sw = clipRect ? Math.floor(Number(clipRect.width) || 0) : srcBmd.width;
          const sh = clipRect ? Math.floor(Number(clipRect.height) || 0) : srcBmd.height;
          const dx = matrix ? Math.floor(Number(matrix.tx) || 0) : 0;
          const dy = matrix ? Math.floor(Number(matrix.ty) || 0) : 0;
          if (S && S.bmdCopyPixels(this, srcBmd, { x: sx, y: sy, width: sw, height: sh }, { x: dx, y: dy }, null, null, true)) {
            if (colorTransform) {
              S.bmdColorTransform(this, { x: dx, y: dy, width: sw, height: sh }, colorTransform);
            }
            this._touch();
          }
        }
      };
      AVM1BitmapData.prototype.getColorBoundsRect = function (mask, color, findColor) {
        return S
          ? S.bmdGetColorBoundsRect(this, mask, color, findColor, flashGeom.Rectangle)
          : new flashGeom.Rectangle(0, 0, 0, 0);
      };
      AVM1BitmapData.prototype.hitTest = function (firstPt, firstAlpha, secondObj, secondPt, secondAlpha) {
        return S ? S.bmdHitTest(this, firstPt, firstAlpha, secondObj, secondPt, secondAlpha) : false;
      };
      AVM1BitmapData.prototype.clone = function () {
        const copy = new AVM1BitmapData(this.width, this.height, this.transparent, this._fillColor);
        if (this._pixels) {
          copy._pixels = new Uint32Array(this._pixels);
          copy._dirty = true;
        } else if (this._dataUrl) {
          copy._dataUrl = this._dataUrl;
          copy._alphaMaskUrl = this._alphaMaskUrl;
          copy._dirty = false;
        }
        return copy;
      };
      AVM1BitmapData.prototype.toDataUrl = function () {
        if (this._disposed || this.width <= 0 || this.height <= 0) return '';
        if (!this._dirty && this._dataUrl) return this._dataUrl;
        if (S && typeof S.encodeRgbaToPngDataUrl === 'function') {
          this._dataUrl = S.encodeRgbaToPngDataUrl(this.width, this.height, this._pixels, this._fillColor);
          this._dirty = false;
          return this._dataUrl;
        }
        return '';
      };
      AVM1BitmapData.loadBitmap = function (linkageId) {
        const charId = vm._lookupExport(String(linkageId || ''));
        if (charId === undefined) return null;
        const bmEntry = vm.program && vm.program.bm && vm.program.bm[charId];
        if (!bmEntry || !bmEntry.u) return null;
        return new AVM1BitmapData(bmEntry.w || 1, bmEntry.h || 1, true, 0xffffffff, bmEntry);
      };

      const flashFilters = {
        BitmapFilter: function BitmapFilter() { return this; },
        BlurFilter: function BlurFilter(blurX, blurY, quality) {
          this.t = 'bl';
          this.blurX = this.bx = blurX === undefined ? 4 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 4 : Number(blurY);
          this.quality = quality === undefined ? 1 : Number(quality);
          return this;
        },
        GlowFilter: function GlowFilter(color, alpha, blurX, blurY, strength) {
          this.t = 'gl';
          this.color = color === undefined ? 0xff0000 : Number(color);
          this.alpha = alpha === undefined ? 1 : Number(alpha);
          this.c = rgbHex(this.color);
          this.blurX = this.bx = blurX === undefined ? 6 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 6 : Number(blurY);
          this.strength = strength === undefined ? 2 : Number(strength);
          return this;
        },
        DropShadowFilter: function DropShadowFilter(distance, angle, color, alpha, blurX, blurY, strength) {
          this.t = 'ds';
          this.distance = this.d = distance === undefined ? 4 : Number(distance);
          this.angle = this.ang = angle === undefined ? 45 : Number(angle);
          this.color = color === undefined ? 0x000000 : Number(color);
          this.alpha = alpha === undefined ? 1 : Number(alpha);
          this.c = rgbHex(this.color);
          this.blurX = this.bx = blurX === undefined ? 4 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 4 : Number(blurY);
          this.strength = strength === undefined ? 1 : Number(strength);
          return this;
        },
        ColorMatrixFilter: function ColorMatrixFilter(matrix) {
          this.t = 'cm';
          const arr = Array.isArray(matrix) && matrix.length >= 20
            ? matrix.slice(0, 20)
            : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
          this.matrix = this.m = arr;
          return this;
        },
        ConvolutionFilter: function ConvolutionFilter(matrixX, matrixY, matrix, divisor, bias, preserveAlpha, clamp, color, alpha) {
          this.t = 'cv';
          this.matrixX = this.mx = Math.max(1, Number(matrixX) || 3);
          this.matrixY = this.my = Math.max(1, Number(matrixY) || 3);
          this.matrix = this.m = Array.isArray(matrix) ? matrix.slice() : [0, 0, 0, 0, 1, 0, 0, 0, 0];
          this.divisor = this.dv = divisor === undefined ? 1 : Number(divisor);
          this.bias = this.bi = bias === undefined ? 0 : Number(bias);
          this.preserveAlpha = this.pa = preserveAlpha === undefined ? true : Boolean(preserveAlpha);
          this.clamp = clamp === undefined ? true : Boolean(clamp);
          this.color = color === undefined ? 0 : Number(color);
          this.alpha = alpha === undefined ? 0 : Number(alpha);
          return this;
        },
        DisplacementMapFilter: function DisplacementMapFilter(mapBitmap, mapPoint, componentX, componentY, scaleX, scaleY, mode, color, alpha) {
          this.t = 'dm';
          this.mapBitmap = mapBitmap || null;
          this.mapPoint = mapPoint || null;
          this.componentX = this.cx = componentX === undefined ? 1 : componentX;
          this.componentY = this.cy = componentY === undefined ? 2 : componentY;
          this.scaleX = this.sx = scaleX === undefined ? 0 : Number(scaleX);
          this.scaleY = this.sy = scaleY === undefined ? 0 : Number(scaleY);
          this.mode = mode || 'wrap';
          this.color = color === undefined ? 0 : Number(color);
          this.alpha = alpha === undefined ? 0 : Number(alpha);
          return this;
        },
        BevelFilter: function BevelFilter(distance, angle, highlightColor, highlightAlpha, shadowColor, shadowAlpha, blurX, blurY, strength, quality, type, knockout) {
          this.t = 'bv';
          this.distance = this.d = distance === undefined ? 4 : Number(distance);
          this.angle = this.ang = angle === undefined ? 45 : Number(angle);
          this.highlightColor = highlightColor === undefined ? 0xffffff : Number(highlightColor);
          this.highlightAlpha = highlightAlpha === undefined ? 1 : Number(highlightAlpha);
          this.shadowColor = shadowColor === undefined ? 0x000000 : Number(shadowColor);
          this.shadowAlpha = shadowAlpha === undefined ? 1 : Number(shadowAlpha);
          this.hc = rgbHex(this.highlightColor);
          this.sc = rgbHex(this.shadowColor);
          this.blurX = this.bx = blurX === undefined ? 4 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 4 : Number(blurY);
          this.strength = strength === undefined ? 1 : Number(strength);
          this.quality = quality === undefined ? 1 : Number(quality);
          this.type = type || 'inner';
          this.knockout = Boolean(knockout);
          return this;
        },
        GradientGlowFilter: function GradientGlowFilter(distance, angle, colors, alphas, ratios, blurX, blurY, strength, quality, type, knockout) {
          this.t = 'gg';
          this.distance = this.d = distance === undefined ? 4 : Number(distance);
          this.angle = this.ang = angle === undefined ? 45 : Number(angle);
          this.colors = Array.isArray(colors) ? colors.slice() : [0x38bdf8];
          this.alphas = Array.isArray(alphas) ? alphas.slice() : [1];
          this.ratios = Array.isArray(ratios) ? ratios.slice() : [255];
          const primaryCol = this.colors.length > 0 ? this.colors[this.colors.length - 1] : 0x38bdf8;
          this.c = rgbHex(primaryCol);
          this.alpha = this.alphas.length > 0 ? Number(this.alphas[this.alphas.length - 1]) : 1;
          this.blurX = this.bx = blurX === undefined ? 4 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 4 : Number(blurY);
          this.strength = strength === undefined ? 1 : Number(strength);
          this.quality = quality === undefined ? 1 : Number(quality);
          this.type = type || 'inner';
          this.knockout = Boolean(knockout);
          return this;
        },
        GradientBevelFilter: function GradientBevelFilter(distance, angle, colors, alphas, ratios, blurX, blurY, strength, quality, type, knockout) {
          this.t = 'gb';
          this.distance = this.d = distance === undefined ? 4 : Number(distance);
          this.angle = this.ang = angle === undefined ? 45 : Number(angle);
          this.colors = Array.isArray(colors) ? colors.slice() : [0x000000, 0xffffff];
          this.alphas = Array.isArray(alphas) ? alphas.slice() : [1, 1];
          this.ratios = Array.isArray(ratios) ? ratios.slice() : [0, 255];
          this.hc = rgbHex(this.colors[this.colors.length - 1] ?? 0xffffff);
          this.sc = rgbHex(this.colors[0] ?? 0x000000);
          this.highlightAlpha = this.alphas[this.alphas.length - 1] ?? 1;
          this.shadowAlpha = this.alphas[0] ?? 1;
          this.blurX = this.bx = blurX === undefined ? 4 : Number(blurX);
          this.blurY = this.by = blurY === undefined ? 4 : Number(blurY);
          this.strength = strength === undefined ? 1 : Number(strength);
          this.quality = quality === undefined ? 1 : Number(quality);
          this.type = type || 'inner';
          this.knockout = Boolean(knockout);
          return this;
        },
      };
      g.flash = {
        display: { BitmapData: AVM1BitmapData },
        geom: flashGeom,
        filters: flashFilters,
        net: makeFlashPkgStub('flash.net', ['FileReference', 'FileReferenceList'], 'api'),
        text: makeFlashPkgStub('flash.text', ['TextRenderer'], 'api'),
        external: {
          ExternalInterface: {
            available: false,
            call: (fn) => {
              if (vm._rtExternalCalls.size < 16) {
                vm._rtExternalCalls.add(`ExternalInterface.call(${String(fn || '').slice(0, 48)})`);
              }
              return null;
            },
            addCallback: () => {
              if (vm._rtExternalCalls.size < 16) vm._rtExternalCalls.add('ExternalInterface.addCallback');
              return false;
            },
          },
        },
      };

      g._global = g;
      return g;
    }
  }

  NS.installGlobalsMethods = function installGlobalsMethods(proto) {
    S.installPrototypeMethods(proto, _Avm1GlobalsMethods);
  };
  if (typeof module !== "undefined" && module.exports) module.exports = { installGlobalsMethods: NS.installGlobalsMethods };
})(typeof window !== "undefined" ? window : globalThis);
