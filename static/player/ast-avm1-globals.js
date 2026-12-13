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
          vm._applyVisualFx(tgt.svgEl, cx, tgt._activeFilters || null);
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

      // Flash SharedObject in-memory stub
      const SharedObjectObj = {
        _stores: Object.create(null),
        getLocal(name) {
          if (!this._stores[name]) {
            this._stores[name] = { data: Object.create(null), flush() { return true; }, clear() { this.data = Object.create(null); } };
          }
          return this._stores[name];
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
      const flashGeom = {
        Point: function Point(x, y) {
          this.x = Number(x) || 0;
          this.y = Number(y) || 0;
          this.clone = () => new flashGeom.Point(this.x, this.y);
          return this;
        },
        Rectangle: function Rectangle(x, y, width, height) {
          this.x = Number(x) || 0;
          this.y = Number(y) || 0;
          this.width = Number(width) || 0;
          this.height = Number(height) || 0;
          this.clone = () => new flashGeom.Rectangle(this.x, this.y, this.width, this.height);
          return this;
        },
        Matrix: function Matrix(a, b, c, d, tx, ty) {
          this.a = a === undefined ? 1 : Number(a);
          this.b = b === undefined ? 0 : Number(b);
          this.c = c === undefined ? 0 : Number(c);
          this.d = d === undefined ? 1 : Number(d);
          this.tx = tx === undefined ? 0 : Number(tx);
          this.ty = ty === undefined ? 0 : Number(ty);
          return this;
        },
        ColorTransform: function ColorTransform(rm, gm, bm, am, ro, go, bo, ao) {
          this.redMultiplier = rm === undefined ? 1 : Number(rm);
          this.greenMultiplier = gm === undefined ? 1 : Number(gm);
          this.blueMultiplier = bm === undefined ? 1 : Number(bm);
          this.alphaMultiplier = am === undefined ? 1 : Number(am);
          this.redOffset = Number(ro) || 0;
          this.greenOffset = Number(go) || 0;
          this.blueOffset = Number(bo) || 0;
          this.alphaOffset = Number(ao) || 0;
          return this;
        },
        Transform: makeMissingApiCtor('flash.geom.Transform', 'api'),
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
        BevelFilter: makeMissingApiCtor('flash.filters.BevelFilter', 'api'),
        GradientGlowFilter: makeMissingApiCtor('flash.filters.GradientGlowFilter', 'api'),
        GradientBevelFilter: makeMissingApiCtor('flash.filters.GradientBevelFilter', 'api'),
      };
      g.flash = {
        display: makeFlashPkgStub('flash.display', ['BitmapData'], 'api'),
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
