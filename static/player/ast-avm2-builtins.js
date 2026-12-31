/**
 * static/player/ast-avm2-builtins.js
 *
 * AVM2 Built-in Flash Package Registration, ABC Blueprint Hydration,
 * Class Instantiation, Multiname/Scope/Super/Slot Resolution & Domain Memory.
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm().
 */
(function (global) {
  "use strict";

  const NS = global.__AST_AVM2__ || {};
  const {
    SVG_NS,
    MAX_OPS_PER_CALL,
    MAX_OPS_PER_TICK,
    MAX_CALL_DEPTH,
    _EMPTY_ARGS,
    AVM2ThrownValue,
    BaseEvent,
    BaseDispatcher,
    base64ToBytes,
    base64ToUtf8,
    bytesToBase64,
    parseAbcFile,
    resolveConstantValue,
    clampNum,
    AS3Event,
    AS3MouseEvent,
    AS3KeyboardEvent,
    AS3TimerEvent,
    AS3FocusEvent,
    AS3ProgressEvent,
    AS3TextEvent,
    AS3ErrorEvent,
    AS3IOErrorEvent,
    AS3SecurityErrorEvent,
    AS3Vector3D,
    AS3Matrix3D,
    AS3Point,
    AS3Rectangle,
    AS3ColorTransform,
    AS3Matrix,
    AS3BlurFilter,
    AS3GlowFilter,
    AS3DropShadowFilter,
    AS3ColorMatrixFilter,
    AS3ConvolutionFilter,
    AS3DisplacementMapFilter,
    AS3BevelFilter,
    AS3SoundTransform,
    AS3SoundChannel,
    AS3Sound,
    AS3Timer,
    AS3TextFormat,
    AS3Graphics,
    AS3GraphicsPathCommand,
    AS3GraphicsPathWinding,
    AS3TriangleCulling,
    AS3GraphicsPath,
    AS3GraphicsSolidFill,
    AS3GraphicsGradientFill,
    AS3GraphicsStroke,
    AS3GraphicsEndFill,
    AS3GraphicsTrianglePath,
    AS3DisplayObject,
    AS3DisplayObjectContainer,
    AS3Shape,
    AS3Sprite,
    AS3MovieClip,
    AS3SimpleButton,
    AS3TextField,
    AS3Bitmap,
    AS3LoaderInfo,
    AS3Loader,
    AS3Stage,
    AS3Keyboard,
    AS3ClassDescriptor,
    AVM2BudgetExceededError,
    AS3Endian,
    AS3ObjectEncoding,
    AS3Dictionary,
    AS3Proxy,
    AS3ByteArray,
    AS3XML,
    AS3XMLList,
    AS3SharedObject,
    AS3Vector,
  } = NS;

  const _PROXY_INTERNAL_NAMES = new Set([
    'getProperty', 'setProperty', 'callProperty', 'hasProperty', 'deleteProperty',
    'nextNameIndex', 'nextName', 'nextValue', 'isAttribute', 'getDescendants',
    'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', 'toString', 'valueOf',
  ]);

  class _Avm2BuiltinsMethods {
    _registerBuiltin(qname, nativeCtor, staticObj, superQName) {
      const simpleName = qname.split('.').pop();
      const desc = new AS3ClassDescriptor({
        qname,
        simpleName,
        superClass: superQName ? this._classes.get(superQName) || null : null,
        nativeCtor,
        staticObj: staticObj || nativeCtor || {},
      });
      this._classes.set(qname, desc);
      if (!this._simpleClasses.has(simpleName)) {
        this._simpleClasses.set(simpleName, desc);
      }
      this._globalScope[simpleName] = desc;
      this._globalScope[qname] = desc;
      return desc;
    }

    _initBuiltinClasses() {
      const self = this;

      // Global functions & primitives
      this._globalScope.trace = function () {
        const msg = Array.from(arguments).map((a) => (a === undefined ? 'undefined' : a === null ? 'null' : String(a))).join(' ');
        self._traces.push(msg);
        if (self._traces.length > 512) self._traces.shift();
      };
      this._globalScope.Math = Math;
      this._globalScope.Array = Array;
      this._globalScope.Object = Object;
      this._globalScope.String = String;
      this._globalScope.Number = Number;
      this._globalScope.Boolean = Boolean;
      this._globalScope.Function = Function;
      const AS3ClassType = function Class(v) {
        if (v === null || v === undefined) return null;
        if (
          v instanceof AS3ClassDescriptor ||
          (self._builtinClassNames && self._builtinClassNames.has(v)) ||
          (typeof v === 'function' && (v._isAS3Class || v._isVectorClass || v === self._globalScope.Vector)) ||
          (v && typeof v === 'object' && v._classDesc instanceof AS3ClassDescriptor)
        ) {
          return v;
        }
        throw new TypeError(`TypeError: Error #1034: Type Coercion failed: cannot convert ${v} to Class.`);
      };
      AS3ClassType._isAS3Class = true;
      AS3ClassType._qname = 'Class';
      this._globalScope.Class = AS3ClassType;
      this._globalScope.int = function int(v) { return Number(v) | 0; };
      this._globalScope.uint = function uint(v) { return Number(v) >>> 0; };
      class AS3Date extends Date {
        get time() { return this.getTime(); }
        set time(v) { this.setTime(Number(v)); }
        get fullYear() { return this.getFullYear(); }
        set fullYear(v) { this.setFullYear(Number(v)); }
        get month() { return this.getMonth(); }
        set month(v) { this.setMonth(Number(v)); }
        get date() { return this.getDate(); }
        set date(v) { this.setDate(Number(v)); }
        get day() { return this.getDay(); }
        get hours() { return this.getHours(); }
        set hours(v) { this.setHours(Number(v)); }
        get minutes() { return this.getMinutes(); }
        set minutes(v) { this.setMinutes(Number(v)); }
        get seconds() { return this.getSeconds(); }
        set seconds(v) { this.setSeconds(Number(v)); }
        get milliseconds() { return this.getMilliseconds(); }
        set milliseconds(v) { this.setMilliseconds(Number(v)); }
        get timezoneOffset() { return this.getTimezoneOffset(); }
        get fullYearUTC() { return this.getUTCFullYear(); }
        set fullYearUTC(v) { this.setUTCFullYear(Number(v)); }
        get monthUTC() { return this.getUTCMonth(); }
        set monthUTC(v) { this.setUTCMonth(Number(v)); }
        get dateUTC() { return this.getUTCDate(); }
        set dateUTC(v) { this.setUTCDate(Number(v)); }
        get hoursUTC() { return this.getUTCHours(); }
        set hoursUTC(v) { this.setUTCHours(Number(v)); }
        get minutesUTC() { return this.getUTCMinutes(); }
        set minutesUTC(v) { this.setUTCMinutes(Number(v)); }
        get secondsUTC() { return this.getUTCSeconds(); }
        set secondsUTC(v) { this.setUTCSeconds(Number(v)); }
        get millisecondsUTC() { return this.getUTCMilliseconds(); }
        set millisecondsUTC(v) { this.setUTCMilliseconds(Number(v)); }
      }
      this._globalScope.Date = AS3Date;
      this._globalScope.Namespace = class AS3Namespace {
        constructor(a, b) {
          if (b !== undefined) {
            this.prefix = String(a == null ? '' : a);
            this.uri = String(b == null ? '' : b);
          } else if (a && typeof a === 'object' && 'uri' in a) {
            this.prefix = a.prefix || '';
            this.uri = String(a.uri || '');
          } else {
            this.prefix = '';
            this.uri = String(a == null ? '' : a);
          }
          this.name = this.uri;
        }
        toString() { return this.uri; }
        valueOf() { return this.uri; }
      };
      this._globalScope.RegExp = RegExp;
      this._globalScope.Error = Error;
      this._globalScope.parseInt = parseInt;
      this._globalScope.parseFloat = parseFloat;
      this._globalScope.isNaN = isNaN;
      this._globalScope.isFinite = isFinite;
      this._globalScope.escape = escape;
      this._globalScope.unescape = unescape;
      this._globalScope.undefined = undefined;
      this._globalScope.NaN = NaN;
      this._globalScope.Infinity = Infinity;
      const formatQualifiedName = (qname) => {
        if (!qname) return 'Object';
        const dot = qname.lastIndexOf('.');
        return dot >= 0 ? `${qname.slice(0, dot)}::${qname.slice(dot + 1)}` : qname;
      };
      this._builtinClassNames = new Map([
        [Object, 'Object'],
        [Array, 'Array'],
        [String, 'String'],
        [Number, 'Number'],
        [Boolean, 'Boolean'],
        [Function, 'Function'],
        [AS3ClassType, 'Class'],
        [AS3ClassDescriptor, 'Class'],
        [this._globalScope.int, 'int'],
        [this._globalScope.uint, 'uint'],
        [AS3Date, 'Date'],
        [this._globalScope.Namespace, 'Namespace'],
        [RegExp, 'RegExp'],
        [Error, 'Error'],
        [RangeError, 'RangeError'],
        [TypeError, 'TypeError'],
        [AS3XML, 'XML'],
        [AS3XMLList, 'XMLList'],
        [AS3Vector, '__AS3__.vec::Vector'],
      ]);
      const getQualifiedClassName = (val) => {
        if (val === null || val === undefined) return 'null';
        if (val instanceof AS3ClassDescriptor) return formatQualifiedName(val.qname);
        if (self._builtinClassNames && self._builtinClassNames.has(val)) {
          return self._builtinClassNames.get(val);
        }
        if (val && typeof val === 'function' && val._isAS3Class) {
          return val._qname || val.name || 'Class';
        }
        if (typeof val === 'number') return (val | 0) === val ? 'int' : 'Number';
        if (typeof val === 'boolean') return 'Boolean';
        if (typeof val === 'string') return 'String';
        if (typeof val === 'function') return 'builtin.as$0::MethodClosure';
        if (Array.isArray(val)) return 'Array';
        const cls = (val && val._as3Class) || self._inferNativeAs3Class(val);
        return cls ? formatQualifiedName(cls.qname) : 'Object';
      };
      const getQualifiedSuperclassName = (val) => {
        if (val === null || val === undefined) return null;
        let cls = val instanceof AS3ClassDescriptor ? val : ((val && val._as3Class) || self._inferNativeAs3Class(val));
        if (!cls || !cls.superClass) return null;
        return formatQualifiedName(cls.superClass.qname);
      };
      const describeType = (val) => {
        const name = getQualifiedClassName(val);
        const base = getQualifiedSuperclassName(val) || 'Object';
        return new AS3XML(`<type name="${name}" base="${base}" isDynamic="true" isFinal="false" isStatic="false"/>`);
      };
      const getTimerFn = () => Math.round(self._elapsedMs);
      const getDefByNameFn = (name) => self._resolveClass(String(name || '').replace('::', '.'));
      const setTimeoutFn = (fn, ms) => {
        const id = ++self._intervalSeq;
        self._intervals.set(id, { fn, delay: Math.max(1, Number(ms) || 1), acc: 0, once: true });
        return id;
      };
      const clearTimeoutFn = (id) => self._intervals.delete(id);
      const setIntervalFn = (fn, ms) => {
        const id = ++self._intervalSeq;
        self._intervals.set(id, { fn, delay: Math.max(1, Number(ms) || 1), acc: 0, once: false });
        return id;
      };
      const clearIntervalFn = (id) => self._intervals.delete(id);

      this._globalScope.getTimer = getTimerFn;
      this._globalScope['flash.utils.getTimer'] = getTimerFn;
      this._globalScope.getDefinitionByName = getDefByNameFn;
      this._globalScope['flash.utils.getDefinitionByName'] = getDefByNameFn;
      this._globalScope.getQualifiedClassName = getQualifiedClassName;
      this._globalScope['flash.utils.getQualifiedClassName'] = getQualifiedClassName;
      this._globalScope.getQualifiedSuperclassName = getQualifiedSuperclassName;
      this._globalScope['flash.utils.getQualifiedSuperclassName'] = getQualifiedSuperclassName;
      this._globalScope.describeType = describeType;
      this._globalScope['flash.utils.describeType'] = describeType;
      this._globalScope.setTimeout = setTimeoutFn;
      this._globalScope['flash.utils.setTimeout'] = setTimeoutFn;
      this._globalScope.clearTimeout = clearTimeoutFn;
      this._globalScope['flash.utils.clearTimeout'] = clearTimeoutFn;
      this._globalScope.setInterval = setIntervalFn;
      this._globalScope['flash.utils.setInterval'] = setIntervalFn;
      this._globalScope.clearInterval = clearIntervalFn;
      this._globalScope['flash.utils.clearInterval'] = clearIntervalFn;

      // Global & flash.errors error classes
      const mkErr = (name) => {
        const fn = function (msg, id) { const e = new Error(String(msg || '')); e.name = name; e.errorID = Number(id) || 0; return e; };
        fn._isAS3Class = true;
        fn._qname = name;
        return fn;
      };
      this._globalScope.ArgumentError = mkErr('ArgumentError');
      this._globalScope.RangeError = RangeError;
      this._globalScope.TypeError = TypeError;
      this._globalScope.ReferenceError = ReferenceError;
      this._globalScope.SyntaxError = SyntaxError;
      this._globalScope.SecurityError = mkErr('SecurityError');
      this._registerBuiltin('flash.errors.EOFError', mkErr('EOFError'), {});
      this._registerBuiltin('flash.errors.IOError', mkErr('IOError'), {});
      this._registerBuiltin('flash.errors.IllegalOperationError', mkErr('IllegalOperationError'), {});
      this._registerBuiltin('flash.errors.MemoryError', mkErr('MemoryError'), {});
      this._registerBuiltin('flash.errors.ScriptTimeoutError', mkErr('ScriptTimeoutError'), {});
      this._registerBuiltin('XML', function (src) { return new AS3XML(src); }, {
        ignoreWhitespace: true, ignoreComments: true, ignoreProcessingInstructions: true, prettyPrinting: true,
      });
      this._registerBuiltin('XMLList', function (src) { return new AS3XMLList(src); }, {});

      // flash.events
      this._registerBuiltin('flash.events.Event', function (t, b, c) { return new AS3Event(t, b, c); }, AS3Event);
      this._registerBuiltin('flash.events.MouseEvent', function (t, b, c, lx, ly) { return new AS3MouseEvent(t, b, c, lx, ly); }, AS3MouseEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.KeyboardEvent', function (t, b, c, ch, kc) { return new AS3KeyboardEvent(t, b, c, ch, kc); }, AS3KeyboardEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.TimerEvent', function (t, b, c) { return new AS3TimerEvent(t, b, c); }, AS3TimerEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.FocusEvent', function (t, b, c, r, s, k) { return new AS3FocusEvent(t, b, c, r, s, k); }, AS3FocusEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.ProgressEvent', function (t, b, c, l, tot) { return new AS3ProgressEvent(t, b, c, l, tot); }, AS3ProgressEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.TextEvent', function (t, b, c, txt) { return new AS3TextEvent(t, b, c, txt); }, AS3TextEvent, 'flash.events.Event');
      this._registerBuiltin('flash.events.ErrorEvent', function (t, b, c, txt, id) { return new AS3ErrorEvent(t, b, c, txt, id); }, AS3ErrorEvent, 'flash.events.TextEvent');
      this._registerBuiltin('flash.events.IOErrorEvent', function (t, b, c, txt, id) { return new AS3IOErrorEvent(t, b, c, txt, id); }, AS3IOErrorEvent, 'flash.events.ErrorEvent');
      this._registerBuiltin('flash.events.SecurityErrorEvent', function (t, b, c, txt, id) { return new AS3SecurityErrorEvent(t, b, c, txt, id); }, AS3SecurityErrorEvent, 'flash.events.ErrorEvent');
      this._registerBuiltin('flash.events.EventPhase', function () { return {}; }, { CAPTURING_PHASE: 1, AT_TARGET: 2, BUBBLING_PHASE: 3 });
      this._registerBuiltin('flash.events.EventDispatcher', function (t) { return new BaseDispatcher(t); }, {});

      // flash.display
      this._registerBuiltin('flash.display.DisplayObject', function () { return new AS3DisplayObject(self); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.display.InteractiveObject', function () { return new AS3DisplayObject(self); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.DisplayObjectContainer', function () { return new AS3DisplayObjectContainer(self); }, {}, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.display.Shape', function () { return new AS3Shape(self); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.Sprite', function () { return new AS3Sprite(self); }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.MovieClip', function (def) { return new AS3MovieClip(self, def); }, {}, 'flash.display.Sprite');
      this._registerBuiltin('flash.display.SimpleButton', function (u, o, d, h) { return new AS3SimpleButton(self, u, o, d, h); }, {}, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.display.Stage', function () { return self.stage; }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.Graphics', function () { return new AS3Graphics(null); }, {});
      this._registerBuiltin('flash.display.BitmapData', function (w, h, tr, fc) {
        const Ctor = NS.AS3BitmapData;
        return Ctor ? new Ctor(w, h, tr, fc) : null;
      }, {});
      this._registerBuiltin('flash.display.Bitmap', function (bmd, ps, sm) { return new AS3Bitmap(self, bmd, ps, sm); }, {}, 'flash.display.DisplayObject');
      this._registerBuiltin('flash.display.Loader', function () { return new AS3Loader(self); }, {}, 'flash.display.DisplayObjectContainer');
      this._registerBuiltin('flash.display.LoaderInfo', function () { return new BaseDispatcher(); }, {}, 'flash.events.EventDispatcher');

      // flash.text
      this._registerBuiltin('flash.text.TextField', function () { return new AS3TextField(self); }, { TYPE_INPUT: 'input', TYPE_DYNAMIC: 'dynamic' }, 'flash.display.InteractiveObject');
      this._registerBuiltin('flash.text.TextFieldType', function () { return {}; }, { INPUT: 'input', DYNAMIC: 'dynamic' });
      this._registerBuiltin('flash.text.TextFieldAutoSize', function () { return {}; }, { NONE: 'none', LEFT: 'left', CENTER: 'center', RIGHT: 'right' });
      this._registerBuiltin('flash.text.TextFormat', function () { return new AS3TextFormat(...arguments); }, {});
      this._registerBuiltin('flash.text.TextFormatAlign', function () { return {}; }, { LEFT: 'left', CENTER: 'center', RIGHT: 'right', JUSTIFY: 'justify' });
      this._registerBuiltin('flash.text.AntiAliasType', function () { return {}; }, { NORMAL: 'normal', ADVANCED: 'advanced' });
      this._registerBuiltin('flash.text.Font', function () { return { fontName: 'sans-serif', fontStyle: 'regular', fontType: 'device' }; }, { enumerateFonts: () => [] });

      // flash.geom
      this._registerBuiltin('flash.geom.Point', function (x, y) { return new AS3Point(x, y); }, AS3Point);
      this._registerBuiltin('flash.geom.Rectangle', function (x, y, w, h) { return new AS3Rectangle(x, y, w, h); }, {});
      this._registerBuiltin('flash.geom.ColorTransform', function () { return new AS3ColorTransform(...arguments); }, {});
      this._registerBuiltin('flash.geom.Matrix', function () { return new AS3Matrix(...arguments); }, {});
      this._registerBuiltin('flash.geom.Transform', function (target) { return target && target.transform ? target.transform : { matrix: new AS3Matrix(), colorTransform: new AS3ColorTransform() }; }, {});
      this._registerBuiltin('flash.geom.Vector3D', function (x, y, z, w) { return new AS3Vector3D(x, y, z, w); }, AS3Vector3D);
      this._registerBuiltin('flash.geom.Matrix3D', function (v) { return new AS3Matrix3D(v); }, {});

      // flash.filters
      this._registerBuiltin('flash.filters.BlurFilter', function () { return new AS3BlurFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.GlowFilter', function () { return new AS3GlowFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.DropShadowFilter', function () { return new AS3DropShadowFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.ColorMatrixFilter', function () { return new AS3ColorMatrixFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.ConvolutionFilter', function () { return new AS3ConvolutionFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.DisplacementMapFilter', function () { return new AS3DisplacementMapFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.BevelFilter', function () { return new AS3BevelFilter(...arguments); }, {});
      this._registerBuiltin('flash.filters.BitmapFilterQuality', function () { return {}; }, { LOW: 1, MEDIUM: 2, HIGH: 3 });
      this._registerBuiltin('flash.filters.BitmapFilterType', function () { return {}; }, { INNER: 'inner', OUTER: 'outer', FULL: 'full' });

      // flash.media
      this._registerBuiltin('flash.media.Sound', function (req) {
        return new AS3Sound(self, req && req._soundId ? req._soundId : 0);
      }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.media.SoundChannel', function () { return new AS3SoundChannel(null); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.media.SoundTransform', function (v, p) { return new AS3SoundTransform(v, p); }, {});
      const soundMixerStatics = {
        stopAll: () => self._soundEngine.stopAll(),
        areSoundsInaccessible: () => false,
        bufferTime: 1000,
        computeSpectrum: (outputArray, fftMode, stretchFactor) => {
          if (self._soundEngine && typeof self._soundEngine.computeSpectrum === 'function') {
            self._soundEngine.computeSpectrum(outputArray, Boolean(fftMode), Number(stretchFactor) || 0);
          }
        },
        get soundTransform() {
          const cur = self._soundEngine && self._soundEngine.getSoundTransform
            ? self._soundEngine.getSoundTransform()
            : null;
          if (cur instanceof AS3SoundTransform) return cur;
          return new AS3SoundTransform(cur ? cur.volume : 1, cur ? cur.pan : 0);
        },
        set soundTransform(v) {
          const next = v instanceof AS3SoundTransform
            ? v
            : new AS3SoundTransform(v ? v.volume : 1, v ? v.pan : 0);
          if (self._soundEngine && self._soundEngine.setSoundTransform) {
            self._soundEngine.setSoundTransform(next);
          }
        },
      };
      this._registerBuiltin('flash.media.SoundMixer', function () { return {}; }, soundMixerStatics);

      // flash.display constants
      this._registerBuiltin('flash.display.BlendMode', function () { return {}; }, {
        NORMAL: 'normal', LAYER: 'layer', MULTIPLY: 'multiply', SCREEN: 'screen',
        LIGHTEN: 'lighten', DARKEN: 'darken', DIFFERENCE: 'difference', ADD: 'add',
        SUBTRACT: 'subtract', INVERT: 'invert', ALPHA: 'alpha', ERASE: 'erase',
        OVERLAY: 'overlay', HARDLIGHT: 'hardlight',
      });
      this._registerBuiltin('flash.display.StageQuality', function () { return {}; }, {
        LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH', BEST: 'HIGH',
      });
      this._registerBuiltin('flash.display.StageScaleMode', function () { return {}; }, {
        SHOW_ALL: 'showAll', EXACT_FIT: 'exactFit', NO_BORDER: 'noBorder', NO_SCALE: 'noScale',
      });
      this._registerBuiltin('flash.display.StageAlign', function () { return {}; }, {
        TOP: 'T', BOTTOM: 'B', LEFT: 'L', RIGHT: 'R', TOP_LEFT: 'TL', TOP_RIGHT: 'TR', BOTTOM_LEFT: 'BL', BOTTOM_RIGHT: 'BR',
      });
      this._registerBuiltin('flash.display.StageDisplayState', function () { return {}; }, {
        NORMAL: 'normal', FULL_SCREEN: 'fullScreen', FULL_SCREEN_INTERACTIVE: 'fullScreenInteractive',
      });
      this._registerBuiltin('flash.display.GradientType', function () { return {}; }, { LINEAR: 'linear', RADIAL: 'radial' });
      this._registerBuiltin('flash.display.SpreadMethod', function () { return {}; }, { PAD: 'pad', REFLECT: 'reflect', REPEAT: 'repeat' });
      this._registerBuiltin('flash.display.InterpolationMethod', function () { return {}; }, { RGB: 'rgb', LINEAR_RGB: 'linearRGB' });
      this._registerBuiltin('flash.display.CapsStyle', function () { return {}; }, { NONE: 'none', ROUND: 'round', SQUARE: 'square' });
      this._registerBuiltin('flash.display.JointStyle', function () { return {}; }, { BEVEL: 'bevel', MITER: 'miter', ROUND: 'round' });
      this._registerBuiltin('flash.display.LineScaleMode', function () { return {}; }, { NORMAL: 'normal', NONE: 'none', VERTICAL: 'vertical', HORIZONTAL: 'horizontal' });
      this._registerBuiltin('flash.display.PixelSnapping', function () { return {}; }, { NEVER: 'never', ALWAYS: 'always', AUTO: 'auto' });
      this._registerBuiltin('flash.display.BitmapDataChannel', function () { return {}; }, { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8 });
      this._registerBuiltin('flash.display.GraphicsPathCommand', function () { return {}; }, AS3GraphicsPathCommand);
      this._registerBuiltin('flash.display.GraphicsPathWinding', function () { return {}; }, AS3GraphicsPathWinding);
      this._registerBuiltin('flash.display.TriangleCulling', function () { return {}; }, AS3TriangleCulling);
      this._registerBuiltin('flash.display.GraphicsPath', function (c, d, w) { return new AS3GraphicsPath(c, d, w); }, {});
      this._registerBuiltin('flash.display.GraphicsSolidFill', function (c, a) { return new AS3GraphicsSolidFill(c, a); }, {});
      this._registerBuiltin('flash.display.GraphicsGradientFill', function (t, c, a, r, m, sm, im, f) { return new AS3GraphicsGradientFill(t, c, a, r, m, sm, im, f); }, {});
      this._registerBuiltin('flash.display.GraphicsStroke', function (t, ph, sm, cap, j, ml, f) { return new AS3GraphicsStroke(t, ph, sm, cap, j, ml, f); }, {});
      this._registerBuiltin('flash.display.GraphicsEndFill', function () { return new AS3GraphicsEndFill(); }, {});
      this._registerBuiltin('flash.display.GraphicsTrianglePath', function (v, i, u, c) { return new AS3GraphicsTrianglePath(v, i, u, c); }, {});

      // flash.system — isolated ApplicationDomain hierarchy + LoaderContext
      const makeAppDomain = (parentDom, isRoot) => {
        const localClasses = new Map();
        const dom = {
          parentDomain: parentDom || null,
          domainMemory: null,
          _localClasses: localClasses,
          _isRoot: Boolean(isRoot),
          _defineClass(qname, desc) {
            if (qname && desc) localClasses.set(String(qname).replace('::', '.'), desc);
          },
          hasDefinition(name) {
            const norm = String(name || '').replace('::', '.');
            if (localClasses.has(norm)) return true;
            if (dom.parentDomain && typeof dom.parentDomain.hasDefinition === 'function') {
              if (dom.parentDomain.hasDefinition(norm)) return true;
            }
            return dom._isRoot ? Boolean(self._resolveClass(norm)) : false;
          },
          getDefinition(name) {
            const norm = String(name || '').replace('::', '.');
            if (localClasses.has(norm)) return localClasses.get(norm);
            if (dom.parentDomain && typeof dom.parentDomain.getDefinition === 'function') {
              const fromParent = dom.parentDomain.getDefinition(norm);
              if (fromParent) return fromParent;
            }
            return dom._isRoot ? self._resolveClass(norm) : null;
          },
          getQualifiedDefinitionNames() {
            const out = new AS3Vector(0, false, 'String');
            const seen = new Set();
            localClasses.forEach((_, k) => { seen.add(k); out.push(k); });
            if (dom._isRoot && self._classes) {
              self._classes.forEach((_, k) => { if (!seen.has(k)) { seen.add(k); out.push(k); } });
            }
            return out;
          },
        };
        return dom;
      };
      const currentDomain = makeAppDomain(null, true);
      this._currentDomain = currentDomain;
      this._makeAppDomain = makeAppDomain;
      this._registerBuiltin('flash.system.ApplicationDomain', function (parentDom) {
        return makeAppDomain(parentDom || null, false);
      }, {
        currentDomain,
        MIN_DOMAIN_MEMORY_LENGTH: 1024,
      });
      this._registerBuiltin('flash.system.LoaderContext', function (checkPolicyFile, applicationDomain, securityDomain) {
        return {
          checkPolicyFile: Boolean(checkPolicyFile),
          applicationDomain: applicationDomain || null,
          securityDomain: securityDomain || null,
          allowCodeImport: true,
        };
      }, {});
      this._registerBuiltin('flash.system.Capabilities', function () { return {}; }, {
        playerType: 'PlugIn', version: 'WEB 32,0,0,0', os: 'Web', language: 'en',
        screenResolutionX: self.width || 800, screenResolutionY: self.height || 480,
        screenDPI: 96, isDebugger: false, hasAudio: true, hasMP3: true,
      });
      this._registerBuiltin('flash.system.Security', function () { return {}; }, {
        LOCAL_TRUSTED: 'localTrusted', REMOTE: 'remote', sandboxType: 'localTrusted', exactSettings: true,
        allowDomain: () => {}, allowInsecureDomain: () => {},
      });

      // flash.utils & flash.ui
      this._registerBuiltin('flash.utils.Timer', function (d, r) { return new AS3Timer(self, d, r); }, {}, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.utils.Dictionary', function (weakKeys) { return new AS3Dictionary(weakKeys); }, {});
      this._registerBuiltin('flash.utils.Endian', function () { return {}; }, AS3Endian);
      this._registerBuiltin('flash.utils.ByteArray', function () { return new AS3ByteArray(); }, { defaultObjectEncoding: 3 });
      this._registerBuiltin('mx.core.ByteArrayAsset', function () { return new AS3ByteArray(); }, {}, 'flash.utils.ByteArray');
      this._registerBuiltin('mx.core.BitmapAsset', function (b, p, s) { return new AS3Bitmap(self, b, p, s); }, {}, 'flash.display.Bitmap');
      this._registerBuiltin('mx.core.SoundAsset', function () { return new AS3Sound(self, 0); }, {}, 'flash.media.Sound');
      this._registerBuiltin('flash.utils.Proxy', function () { return new AS3Proxy(); }, {});
      const flashProxyNs = { kind: 0x08, name: 'http://www.adobe.com/2006/actionscript/flash/proxy', uri: 'http://www.adobe.com/2006/actionscript/flash/proxy' };
      this._globalScope.flash_proxy = flashProxyNs;
      this._globalScope['flash.utils.flash_proxy'] = flashProxyNs;
      this._registerBuiltin('flash.ui.Keyboard', function () { return {}; }, AS3Keyboard);
      this._registerBuiltin('flash.ui.Mouse', function () { return {}; }, {
        hide: () => {
          self._mouseHidden = true;
          if (self._stageSvg && self._stageSvg.style) self._stageSvg.style.cursor = 'none';
          self._syncAllCursors();
        },
        show: () => {
          self._mouseHidden = false;
          if (self._stageSvg && self._stageSvg.style) self._stageSvg.style.cursor = '';
          self._syncAllCursors();
        },
        cursor: 'auto',
      });

      // __AS3__.vec.Vector
      this._registerBuiltin('__AS3__.vec.Vector', function (len, fixed) { return new AS3Vector(len, fixed, '*'); }, {});

      // Offline-safe flash.net (SharedObject = local offline persistence; zero external network requests)
      this._registerBuiltin('flash.net.ObjectEncoding', function () { return {}; }, AS3ObjectEncoding);
      this._registerBuiltin('flash.net.SharedObject', function () { return AS3SharedObject.getLocal('default'); }, {
        getLocal: (name, localPath) => AS3SharedObject.getLocal(name, localPath),
        defaultObjectEncoding: 3,
      }, 'flash.events.EventDispatcher');
      this._registerBuiltin('flash.net.URLRequest', function (u) {
        return { url: String(u || ''), method: 'GET', data: null, contentType: 'application/x-www-form-urlencoded', requestHeaders: [] };
      }, {});
      this._registerBuiltin('flash.net.URLVariables', function (src) {
        const obj = {};
        obj.decode = (s) => {
          const str = String(s || '');
          if (!str) return;
          const parts = str.split('&');
          for (let i = 0; i < parts.length; i++) {
            const eq = parts[i].indexOf('=');
            if (eq >= 0) {
              try {
                obj[decodeURIComponent(parts[i].slice(0, eq).replace(/\+/g, ' '))] = decodeURIComponent(parts[i].slice(eq + 1).replace(/\+/g, ' '));
              } catch (_) {
                obj[parts[i].slice(0, eq)] = parts[i].slice(eq + 1);
              }
            }
          }
        };
        obj.toString = () => Object.keys(obj)
          .filter((k) => k !== 'decode' && k !== 'toString' && typeof obj[k] !== 'function')
          .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(obj[k]))}`)
          .join('&');
        if (typeof src === 'string' && src) obj.decode(src);
        return obj;
      }, {});
      this._registerBuiltin('flash.net.URLRequestMethod', function () { return {}; }, {
        GET: 'GET',
        POST: 'POST',
        PUT: 'PUT',
        DELETE: 'DELETE',
        HEAD: 'HEAD',
        OPTIONS: 'OPTIONS',
      });
      this._registerBuiltin('flash.net.URLLoaderDataFormat', function () { return {}; }, {
        BINARY: 'binary',
        TEXT: 'text',
        VARIABLES: 'variables',
      });
      this._registerBuiltin('flash.net.URLLoader', function () {
        const d = new BaseDispatcher();
        d.data = null;
        d.dataFormat = 'text';
        d.bytesLoaded = 0;
        d.bytesTotal = 0;
        d.load = (req) => {
          const url = (req && req.url) || 'unknown';
          self._warnings.push(`Blocked offline network request: ${url}`);
          if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`URLLoader(${String(url).slice(0, 64)})`);
        };
        d.close = () => {};
        return d;
      }, {}, 'flash.events.EventDispatcher');

      // Explicit diagnostic stubs for unsupported GPU/network/hardware APIs so failures are reported cleanly
      const regUnsupported = (qname, bucket = 'api') => {
        const stubFactory = function () {
          if (bucket === 'ext') {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(qname);
          } else if (self._rtMissingApis.size < 16) {
            self._rtMissingApis.add(qname);
          }
          self._warnings.push(`Unsupported Flash API: ${qname}`);
          return new BaseDispatcher();
        };
        const staticProxy = {
          available: false,
          call: (fn) => {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`${qname}.call(${String(fn || '').slice(0, 48)})`);
            return null;
          },
          addCallback: () => {
            if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`${qname}.addCallback`);
          },
        };
        this._registerBuiltin(qname, stubFactory, staticProxy, 'flash.events.EventDispatcher');
      };
      // Graceful air-gapped ExternalInterface shim (available=false, safe callback registry, zero exceptions)
      this._externalCallbacks = new Map();
      this._registerBuiltin('flash.external.ExternalInterface', function () { return {}; }, {
        available: false,
        marshallExceptions: false,
        objectID: 'lumina-swf',
        call: (fn) => {
          const fname = String(fn || '').slice(0, 48);
          if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`flash.external.ExternalInterface.call(${fname})`);
          return null;
        },
        addCallback: (name, closure) => {
          if (name && typeof closure === 'function') self._externalCallbacks.set(String(name), closure);
          if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`flash.external.ExternalInterface.addCallback(${String(name || '').slice(0, 48)})`);
        },
      });
      regUnsupported('flash.display.Stage3D', 'api');
      regUnsupported('flash.display.Shader', 'api');
      regUnsupported('flash.media.Video', 'api');
      regUnsupported('flash.media.Camera', 'api');
      regUnsupported('flash.media.Microphone', 'api');
      regUnsupported('flash.net.LocalConnection', 'api');
      regUnsupported('flash.net.Socket', 'ext');
      regUnsupported('flash.net.XMLSocket', 'ext');
      regUnsupported('flash.net.NetStream', 'api');
      regUnsupported('flash.net.NetConnection', 'ext');
      regUnsupported('flash.net.FileReference', 'api');
      this._globalScope.navigateToURL = (req) => {
        const url = req && req.url ? req.url : String(req || '');
        if (self._rtExternalCalls.size < 16) self._rtExternalCalls.add(`navigateToURL(${url.slice(0, 64)})`);
      };
    }

    _nowMs() {
      return (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now()
        : Date.now();
    }

    _isFlashPackageQName(qname) {
      if (!qname || typeof qname !== 'string') return false;
      return /^(flash|fl|mx|spark|air|com\.adobe)\./.test(qname);
    }

    _recordMissingApi(apiName) {
      if (!apiName) return;
      if (this._rtMissingApis.size < 24) {
        this._rtMissingApis.add(String(apiName).slice(0, 80));
      }
    }

    _countTotalSvgNodes() {
      const root = this._rootGroup;
      if (!root) return 0;
      let count = 0;
      const walk = (el) => {
        if (!el || count >= 10000) return;
        count++;
        const kids = el.children || el.childNodes;
        if (kids && kids.length) {
          for (let i = 0; i < kids.length; i++) walk(kids[i]);
        }
      };
      walk(root);
      return count;
    }

    _recordRtFrameTiming(ms) {
      this._rtFrameMsBuf[this._rtFrameBufIdx] = ms >= 0 ? ms : 0;
      this._rtFrameBufIdx = (this._rtFrameBufIdx + 1) % 60;
      if (this._rtFrameBufCount < 60) this._rtFrameBufCount++;
      if ((this._tickCount & 63) === 1 || this._rtPeakSvgNodes === 0) {
        const nodes = this._countTotalSvgNodes();
        this._rtLastSvgNodes = nodes;
        if (nodes > this._rtPeakSvgNodes) this._rtPeakSvgNodes = nodes;
      }
    }

    _resolveClass(name) {
      if (!name) return null;
      const clean = String(name).replace(/::/g, '.');
      const exact = this._classes.get(clean);
      if (exact) return exact;
      if (clean.indexOf('.') >= 0) return null;
      return this._simpleClasses.get(clean) || null;
    }

    _loadAbcBlocks() {
      const blocks = Array.isArray(this.program.abc) ? this.program.abc : [];
      this._parsedAbcs = [];
      const entries = [];
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b || !b.b64) continue;
        try {
          entries.push({ name: b.n || `abc_${i}`, bytes: base64ToBytes(b.b64) });
        } catch (err) {
          const msg = `ABC decode error (${b.n || i}): ${err.message}`;
          this._warnings.push(msg);
          if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
        }
      }
      this._loadAbcBuffers(entries);
    }

    _loadAbcBuffers(abcEntries) {
      if (!Array.isArray(abcEntries) || abcEntries.length === 0) return [];
      const newlyParsed = [];
      for (let i = 0; i < abcEntries.length; i++) {
        const entry = abcEntries[i];
        if (!entry || !entry.bytes || !entry.bytes.length) continue;
        try {
          const abc = parseAbcFile(entry.bytes, entry.name || `abc_${this._parsedAbcs.length}`);
          this._parsedAbcs.push(abc);
          newlyParsed.push(abc);
          this._registerAbcBlueprintTraits(abc);
        } catch (err) {
          const msg = `ABC parse error (${entry.name || i}): ${err.message}`;
          this._warnings.push(msg);
          if (this._rtErrors.size < 16) this._rtErrors.add(msg.slice(0, 120));
        }
      }

      // Pre-create per-script global objects & pre-register all script traits (slots, consts, package funcs, classes)
      const scriptEntries = [];
      for (let i = 0; i < newlyParsed.length; i++) {
        const abc = newlyParsed[i];
        for (let s = 0; s < abc.scripts.length; s++) {
          const script = abc.scripts[s];
          const scriptObj = Object.create(this._globalScope);
          const slotNames = [];
          Object.defineProperty(scriptObj, '_slotNames', { value: slotNames, enumerable: false, configurable: true });
          const scriptClasses = [];
          let nextSlot = 1;
          for (let t = 0; t < script.traits.length; t++) {
            const tr = script.traits[t];
            const isSlotTrait = tr.kind === 0 || tr.kind === 4 || tr.kind === 5 || tr.kind === 6;
            if (isSlotTrait) {
              const sid = tr.slotId > 0 ? tr.slotId : nextSlot++;
              if (sid >= nextSlot) nextSlot = sid + 1;
              slotNames[sid] = tr.name;
            }
            if (tr.kind === 4) {
              const desc = this._ensureAbcClass(abc, tr.classIdx, [scriptObj], true);
              if (desc) {
                scriptObj[tr.name] = desc;
                if (tr.qname && tr.qname !== tr.name) scriptObj[tr.qname] = desc;
                scriptClasses.push(desc);
              }
            } else if (tr.kind === 0 || tr.kind === 6) {
              scriptObj[tr.name] = resolveConstantValue(abc.cpool, tr.vindex, tr.vkind);
              const propName = tr.name;
              const qn = tr.qname;
              if (qn && !Object.prototype.hasOwnProperty.call(this._globalScope, qn)) {
                Object.defineProperty(this._globalScope, qn, {
                  get: () => scriptObj[propName],
                  set: (v) => { scriptObj[propName] = v; },
                  configurable: true,
                  enumerable: false,
                });
              }
              if (propName && !Object.prototype.hasOwnProperty.call(this._globalScope, propName)) {
                Object.defineProperty(this._globalScope, propName, {
                  get: () => scriptObj[propName],
                  set: (v) => { scriptObj[propName] = v; },
                  configurable: true,
                  enumerable: false,
                });
              }
            } else if (tr.kind === 1 || tr.kind === 5) {
              const mIdx = tr.methodIdx;
              const fn = (...args) => this._execMethod(abc, mIdx, scriptObj, args, [scriptObj]);
              scriptObj[tr.name] = fn;
              if (tr.qname && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.qname)) {
                this._globalScope[tr.qname] = fn;
              }
              if (tr.name && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.name)) {
                this._globalScope[tr.name] = fn;
              }
            } else if (tr.kind === 2 || tr.kind === 3) {
              const prevDesc = Object.getOwnPropertyDescriptor(scriptObj, tr.name);
              const existing = prevDesc && (prevDesc.get || prevDesc.set)
                ? { get: prevDesc.get, set: prevDesc.set, configurable: true, enumerable: true }
                : { configurable: true, enumerable: true };
              if (tr.kind === 2) existing.get = () => this._execMethod(abc, tr.methodIdx, scriptObj, [], [scriptObj]);
              else existing.set = (v) => this._execMethod(abc, tr.methodIdx, scriptObj, [v], [scriptObj]);
              Object.defineProperty(scriptObj, tr.name, existing);
              if (tr.qname && !Object.prototype.hasOwnProperty.call(this._globalScope, tr.qname)) {
                Object.defineProperty(this._globalScope, tr.qname, existing);
              }
            }
          }
          scriptEntries.push({ abc, script, scriptObj, scriptClasses });
        }
      }

      // Link forward-referenced superClass pointers now that every ABC class is registered
      this._classes.forEach((desc) => {
        if (!desc.superClass && desc.instInfo && desc.instInfo.superName) {
          desc.superClass = this._resolveClass(desc.instInfo.superName);
        }
      });

      // Run script initializers in order
      for (let e = 0; e < scriptEntries.length; e++) {
        const { abc, script, scriptObj, scriptClasses } = scriptEntries[e];
        if (abc.methods[script.init] && abc.methods[script.init].body) {
          this._execMethod(abc, script.init, scriptObj, [], [scriptObj]);
        }
        for (let ci = 0; ci < scriptClasses.length; ci++) {
          const desc = scriptClasses[ci];
          if (desc && !desc.cinitDone) {
            this._ensureClassCinit(desc);
          }
        }
      }
      return newlyParsed;
    }

    _registerAbcBlueprintTraits(abc) {
      const sym = this.program.sym || {};
      const charByClass = new Map();
      Object.keys(sym).forEach((cid) => charByClass.set(sym[cid], Number(cid)));

      for (let i = 0; i < abc.instances.length; i++) {
        const inst = abc.instances[i];
        const slots = [];
        const methods = [];
        for (let t = 0; t < inst.traits.length; t++) {
          const tr = inst.traits[t];
          if (tr.kind === 0 || tr.kind === 6) {
            slots.push({ name: tr.name, type: tr.typeName, kind: tr.kind === 6 ? 'const' : 'var' });
          } else if (tr.kind === 1 || tr.kind === 2 || tr.kind === 3) {
            const m = abc.methods[tr.methodIdx];
            methods.push({
              name: tr.name,
              params: m ? m.paramTypes.map((pt) => (abc.cpool.multinames[pt] && abc.cpool.multinames[pt].qname) || '*') : [],
              returnType: m ? m.returnType : '*',
            });
          }
        }
        this.traits.register({
          name: inst.qname,
          superName: inst.superName,
          source: 'as3',
          charId: charByClass.get(inst.qname) ?? charByClass.get(inst.name),
          isDocumentClass: inst.qname === this.program.dc || inst.name === this.program.dc,
          slots,
          methods,
          events: [],
        });
      }
    }

    _ensureAbcClass(abc, classIdx, scopeChain, skipCinit) {
      const inst = abc.instances[classIdx];
      const cls = abc.classes[classIdx];
      if (!inst || !cls) return null;

      let desc = this._classes.get(inst.qname);
      if (desc && desc.abc === abc && desc.instInfo === inst) {
        if (!skipCinit && !desc.cinitDone) {
          if (scopeChain && scopeChain.length) desc.scopeChain = scopeChain.slice();
          if (!desc.superClass && inst.superName) desc.superClass = this._resolveClass(inst.superName);
          desc.cinitDone = true;
          if (abc.methods[cls.cinit] && abc.methods[cls.cinit].body) {
            this._execMethod(abc, cls.cinit, desc.staticObj, [], desc.scopeChain, desc);
          }
        }
        return desc;
      }

      const superCls = this._resolveClass(inst.superName);
      const sym = this.program.sym || {};
      let symCharId = 0;
      Object.keys(sym).forEach((cid) => {
        if (sym[cid] === inst.qname || sym[cid] === inst.name) symCharId = Number(cid);
      });

      const resolvedIfaces = [];
      if (Array.isArray(inst.interfaces)) {
        for (let k = 0; k < inst.interfaces.length; k++) {
          const imn = abc.cpool.multinames[inst.interfaces[k]];
          if (imn && (imn.qname || imn.name)) {
            resolvedIfaces.push({ name: imn.name || '', qname: imn.qname || imn.name || '' });
          }
        }
      }

      desc = new AS3ClassDescriptor({
        qname: inst.qname,
        simpleName: inst.name,
        superClass: superCls,
        interfaces: resolvedIfaces,
        abc,
        instInfo: inst,
        classInfo: cls,
        symbolCharId: symCharId,
        scopeChain: scopeChain ? scopeChain.slice() : [this._globalScope],
      });

      // Populate instance traits & slots (keeping getter+setter pairs intact and private traits isolated)
      let nextSlot = 1;
      for (let i = 0; i < inst.traits.length; i++) {
        const tr = inst.traits[i];
        const targetMap = tr.isPrivate ? desc.privateTraits : desc.instanceTraits;
        if (tr.kind === 2 || tr.kind === 3) {
          const prev = targetMap.get(tr.name);
          if (prev && prev._accessorPair) {
            if (tr.kind === 2) prev.getter = tr;
            else prev.setter = tr;
          } else {
            targetMap.set(tr.name, {
              _accessorPair: true,
              name: tr.name,
              isPrivate: tr.isPrivate,
              getter: tr.kind === 2 ? tr : null,
              setter: tr.kind === 3 ? tr : null,
            });
          }
        } else {
          targetMap.set(tr.name, tr);
        }
        if (tr.kind === 0 || tr.kind === 6) {
          const sid = tr.slotId || nextSlot++;
          desc.instanceSlots[sid] = tr;
        }
      }

      // Populate static traits & slots
      let nextStaticSlot = 1;
      for (let i = 0; i < cls.traits.length; i++) {
        const tr = cls.traits[i];
        desc.staticTraits.set(tr.name, tr);
        if (tr.kind === 0 || tr.kind === 6) {
          const sid = tr.slotId || nextStaticSlot++;
          desc.staticSlots[sid] = tr;
          desc.staticObj[tr.name] = resolveConstantValue(abc.cpool, tr.vindex, tr.vkind);
        } else if (tr.kind === 1) {
          desc.staticObj[tr.name] = (...args) => this._execMethod(abc, tr.methodIdx, desc.staticObj, args, desc.scopeChain, desc);
        } else if (tr.kind === 2 || tr.kind === 3) {
          const prevDesc = Object.getOwnPropertyDescriptor(desc.staticObj, tr.name);
          const existing = prevDesc && (prevDesc.get || prevDesc.set)
            ? { get: prevDesc.get, set: prevDesc.set, configurable: true, enumerable: true }
            : { configurable: true, enumerable: true };
          if (tr.kind === 2) existing.get = () => this._execMethod(abc, tr.methodIdx, desc.staticObj, [], desc.scopeChain, desc);
          else existing.set = (v) => this._execMethod(abc, tr.methodIdx, desc.staticObj, [v], desc.scopeChain, desc);
          Object.defineProperty(desc.staticObj, tr.name, existing);
        }
      }

      this._classes.set(desc.qname, desc);
      this._globalScope[desc.qname] = desc;
      const isTopLevelPkg = desc.qname === desc.simpleName;
      if (isTopLevelPkg || !this._simpleClasses.has(desc.simpleName)) {
        this._simpleClasses.set(desc.simpleName, desc);
      }
      if (isTopLevelPkg) {
        this._globalScope[desc.simpleName] = desc;
      }

      // Run cinit once (unless deferred until script.init executes newclass)
      if (!skipCinit && !desc.cinitDone) {
        this._ensureClassCinit(desc);
      }

      return desc;
    }

    _ensureClassCinit(desc) {
      if (!desc || desc.cinitDone || !desc.abc || !desc.classInfo) return;
      if (!desc.superClass && desc.instInfo && desc.instInfo.superName) {
        desc.superClass = this._resolveClass(desc.instInfo.superName);
      }
      desc.cinitDone = true;
      if (desc.superClass && desc.superClass !== desc) {
        this._ensureClassCinit(desc.superClass);
      }
      const cinitIdx = desc.classInfo.cinit;
      if (desc.abc.methods[cinitIdx] && desc.abc.methods[cinitIdx].body) {
        this._execMethod(desc.abc, cinitIdx, desc.staticObj, [], desc.scopeChain, desc);
      }
    }

    _instantiateClass(clsDesc, args) {
      if (!clsDesc) return {};
      if (!(clsDesc instanceof AS3ClassDescriptor) && clsDesc._classDesc) {
        clsDesc = clsDesc._classDesc;
      }
      if (clsDesc instanceof AS3ClassDescriptor && !clsDesc.cinitDone) {
        this._ensureClassCinit(clsDesc);
      }
      if (typeof clsDesc === 'function') {
        if (clsDesc.prototype !== undefined) {
          return new clsDesc(...(args || []));
        }
        const inst = {};
        const ret = clsDesc.apply(inst, args || []);
        return (ret && (typeof ret === 'object' || typeof ret === 'function')) ? ret : inst;
      }

      // Built-in native class directly
      if (clsDesc.nativeCtor && !clsDesc.abc) {
        const inst = clsDesc.nativeCtor.apply(null, args || []);
        if (inst && typeof inst === 'object') inst._as3Class = clsDesc;
        return inst;
      }

      // Find nearest native ancestor to allocate host backing object (Sprite / MovieClip / BitmapData / Bitmap / Sound / etc.)
      let nativeAncestor = clsDesc.superClass;
      while (nativeAncestor && !nativeAncestor.nativeCtor) {
        nativeAncestor = nativeAncestor.superClass;
      }

      let obj;
      if (nativeAncestor && nativeAncestor.qname === 'flash.display.BitmapData') {
        const bmEntry = clsDesc.symbolCharId > 0 && this.program.bm ? this.program.bm[clsDesc.symbolCharId] : null;
        const bw = args && args.length > 0 && Number(args[0]) > 0 ? Number(args[0]) : (bmEntry ? bmEntry.w : 1);
        const bh = args && args.length > 1 && Number(args[1]) > 0 ? Number(args[1]) : (bmEntry ? bmEntry.h : 1);
        const tr = args && args.length > 2 ? Boolean(args[2]) : true;
        const fc = args && args.length > 3 ? Number(args[3]) : 0xffffffff;
        const BmdCtor = NS.AS3BitmapData;
        obj = BmdCtor ? new BmdCtor(bw, bh, tr, fc, bmEntry) : { width: bw, height: bh, transparent: tr };
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.display.Bitmap' || nativeAncestor.qname === 'mx.core.BitmapAsset')) {
        const bmEntry = clsDesc.symbolCharId > 0 && this.program.bm ? this.program.bm[clsDesc.symbolCharId] : null;
        const BmdCtor = NS.AS3BitmapData;
        const bmdArg = (args && args[0]) || (bmEntry && BmdCtor ? new BmdCtor(bmEntry.w || 1, bmEntry.h || 1, true, 0xffffffff, bmEntry) : null);
        obj = new AS3Bitmap(this, bmdArg, args && args[1], args && args[2]);
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.media.Sound' || nativeAncestor.qname === 'mx.core.SoundAsset')) {
        obj = new AS3Sound(this, clsDesc.symbolCharId || 0);
      } else if (nativeAncestor && (nativeAncestor.qname === 'flash.utils.ByteArray' || nativeAncestor.qname === 'mx.core.ByteArrayAsset')) {
        obj = new AS3ByteArray();
        const bdB64 = clsDesc.symbolCharId > 0 && this.program.bd ? this.program.bd[clsDesc.symbolCharId] : null;
        if (bdB64) {
          const raw = base64ToBytes(bdB64);
          obj._ensureCap(raw.length);
          obj._buf.set(raw, 0);
          obj._len = raw.length;
          obj._pos = 0;
        }
      } else if (nativeAncestor && nativeAncestor.qname === 'flash.display.MovieClip') {
        const isRootDocClass = clsDesc.qname === this.program.dc || clsDesc.simpleName === this.program.dc;
        const tlDef = clsDesc.symbolCharId > 0
          ? (this.program.sp && this.program.sp[clsDesc.symbolCharId])
          : (isRootDocClass ? { fc: this.program.fc || 1, l: this.program.l || [], fr: this.program.fr || [], sf: this.program.sf || [] } : null);
        obj = new AS3MovieClip(this, tlDef);
      } else if (nativeAncestor && nativeAncestor.nativeCtor) {
        obj = nativeAncestor.nativeCtor.apply(null, []);
      } else {
        obj = {};
      }
      obj._as3Class = clsDesc;

      // Collect class chain [topAbcSuper, ..., clsDesc] so derived traits override base traits
      const chain = [];
      let cur = clsDesc;
      while (cur && cur.abc) {
        chain.push(cur);
        cur = cur.superClass;
      }
      chain.reverse();

      const defaultSlotValue = (c, tr) => {
        let defVal = resolveConstantValue(c.abc.cpool, tr.vindex, tr.vkind);
        if (defVal === undefined) {
          if (tr.typeName === 'int' || tr.typeName === 'uint' || tr.typeName === 'Number') defVal = 0;
          else if (tr.typeName === 'Boolean') defVal = false;
          else defVal = null;
        }
        return defVal;
      };

      for (let ci = 0; ci < chain.length; ci++) {
        const c = chain[ci];
        // Non-private traits on the object directly (derived overrides base)
        c.instanceTraits.forEach((entry, name) => {
          if (entry && entry._accessorPair) {
            const prevOwn = Object.getOwnPropertyDescriptor(obj, name);
            const existing = prevOwn && (prevOwn.get || prevOwn.set)
              ? { get: prevOwn.get, set: prevOwn.set, configurable: true, enumerable: true }
              : { configurable: true, enumerable: true };
            const abcRef = c.abc;
            const scRef = c.scopeChain;
            if (entry.getter) {
              const gIdx = entry.getter.methodIdx;
              existing.get = () => this._execMethod(abcRef, gIdx, obj, [], scRef, c);
            }
            if (entry.setter) {
              const sIdx = entry.setter.methodIdx;
              existing.set = (val) => this._execMethod(abcRef, sIdx, obj, [val], scRef, c);
            }
            if (!existing.get || !existing.set) {
              let proto = Object.getPrototypeOf(obj);
              while (proto && proto !== Object.prototype && (!existing.get || !existing.set)) {
                const pd = Object.getOwnPropertyDescriptor(proto, name);
                if (pd && (pd.get || pd.set)) {
                  if (!existing.get && pd.get) existing.get = pd.get;
                  if (!existing.set && pd.set) existing.set = pd.set;
                  break;
                }
                proto = Object.getPrototypeOf(proto);
              }
            }
            Object.defineProperty(obj, name, existing);
          } else if (entry.kind === 0 || entry.kind === 6) {
            if (!(name in obj)) obj[name] = defaultSlotValue(c, entry);
          } else if (entry.kind === 1) {
            const abcRef = c.abc;
            const mIdx = entry.methodIdx;
            const scRef = c.scopeChain;
            obj[name] = (...mArgs) => this._execMethod(abcRef, mIdx, obj, mArgs, scRef, c);
          }
        });

        // Private traits isolated per defining class c (zero base/derived collision!)
        if (c.privateTraits) c.privateTraits.forEach((entry, name) => {
          const pKey = c._privKey(name);
          if (entry && entry._accessorPair) {
            const prevOwn = Object.getOwnPropertyDescriptor(obj, pKey);
            const existing = prevOwn && (prevOwn.get || prevOwn.set)
              ? { get: prevOwn.get, set: prevOwn.set, configurable: true, enumerable: false }
              : { configurable: true, enumerable: false };
            const abcRef = c.abc;
            const scRef = c.scopeChain;
            if (entry.getter) {
              const gIdx = entry.getter.methodIdx;
              existing.get = () => this._execMethod(abcRef, gIdx, obj, [], scRef, c);
            }
            if (entry.setter) {
              const sIdx = entry.setter.methodIdx;
              existing.set = (val) => this._execMethod(abcRef, sIdx, obj, [val], scRef, c);
            }
            Object.defineProperty(obj, pKey, existing);
          } else if (entry.kind === 0 || entry.kind === 6) {
            Object.defineProperty(obj, pKey, {
              value: defaultSlotValue(c, entry),
              writable: true,
              configurable: true,
              enumerable: false,
            });
          } else if (entry.kind === 1) {
            const abcRef = c.abc;
            const mIdx = entry.methodIdx;
            const scRef = c.scopeChain;
            Object.defineProperty(obj, pKey, {
              value: (...mArgs) => this._execMethod(abcRef, mIdx, obj, mArgs, scRef, c),
              writable: true,
              configurable: true,
              enumerable: false,
            });
          }
        });
      }

      // If this class is bound to a SymbolClass Sprite or Document Class (charId === 0), attach timeline children
      const isRootDocClass = clsDesc.qname === this.program.dc || clsDesc.simpleName === this.program.dc;
      let attachedRootSilently = false;
      if (isRootDocClass && this.stage && !this.rootDoc && obj instanceof AS3DisplayObject) {
        this.rootDoc = obj;
        this.rootClip = obj;
        obj.parent = this.stage;
        if (!this.stage._children.includes(obj)) {
          this.stage._children.push(obj);
        }
        if (this._doc) {
          const parentEl = this.stage._ensureSvg(this._doc);
          const childEl = obj._ensureSvg(this._doc);
          if (parentEl && childEl && childEl.parentNode !== parentEl) {
            parentEl.appendChild(childEl);
          }
          obj._syncSvg(this._doc);
        }
        attachedRootSilently = true;
      }
      if (clsDesc.symbolCharId > 0 && this.program.sp && this.program.sp[clsDesc.symbolCharId]) {
        if (obj instanceof AS3MovieClip) obj._syncTimeline();
        else this._syncTimelineFrame(obj, this.program.sp[clsDesc.symbolCharId], 1);
      } else if (isRootDocClass) {
        if (obj instanceof AS3MovieClip) obj._syncTimeline();
        else this._syncTimelineFrame(obj, { fr: this.program.fr || [] }, 1);
      }

      // Run instance constructor (iinit) with ownerClass = clsDesc
      if (clsDesc.abc && clsDesc.instInfo && clsDesc.abc.methods[clsDesc.instInfo.iinit]) {
        const initM = clsDesc.abc.methods[clsDesc.instInfo.iinit];
        if (initM && initM.body) {
          this._execMethod(clsDesc.abc, clsDesc.instInfo.iinit, obj, args || [], clsDesc.scopeChain, clsDesc);
        }
      }

      if (attachedRootSilently && this.stage) {
        obj.dispatchEvent(new AS3Event(AS3Event.ADDED, true));
        this.stage._notifyAddedToStageSubtree(obj);
      }

      return obj;
    }

    _inferNativeAs3Class(val) {
      if (!val || typeof val !== 'object') return null;
      if (val._as3Class) return val._as3Class;
      if (val instanceof AS3Stage) return this._classes.get('flash.display.Stage') || null;
      if (val instanceof AS3MovieClip) return this._classes.get('flash.display.MovieClip') || null;
      if (val instanceof AS3Loader) return this._classes.get('flash.display.Loader') || null;
      if (val instanceof AS3Sprite) return this._classes.get('flash.display.Sprite') || null;
      if (val instanceof AS3Bitmap) return this._classes.get('flash.display.Bitmap') || null;
      if (NS.AS3BitmapData && val instanceof NS.AS3BitmapData) return this._classes.get('flash.display.BitmapData') || null;
      if (val instanceof AS3SimpleButton) return this._classes.get('flash.display.SimpleButton') || null;
      if (val instanceof AS3TextField) return this._classes.get('flash.text.TextField') || null;
      if (val instanceof AS3Shape) return this._classes.get('flash.display.Shape') || null;
      if (val instanceof AS3DisplayObjectContainer) return this._classes.get('flash.display.DisplayObjectContainer') || null;
      if (val instanceof AS3DisplayObject) return this._classes.get('flash.display.DisplayObject') || null;
      if (val instanceof AS3MouseEvent) return this._classes.get('flash.events.MouseEvent') || null;
      if (val instanceof AS3KeyboardEvent) return this._classes.get('flash.events.KeyboardEvent') || null;
      if (val instanceof AS3TimerEvent) return this._classes.get('flash.events.TimerEvent') || null;
      if (val instanceof AS3FocusEvent) return this._classes.get('flash.events.FocusEvent') || null;
      if (val instanceof AS3ProgressEvent) return this._classes.get('flash.events.ProgressEvent') || null;
      if (val instanceof AS3IOErrorEvent) return this._classes.get('flash.events.IOErrorEvent') || null;
      if (val instanceof AS3SecurityErrorEvent) return this._classes.get('flash.events.SecurityErrorEvent') || null;
      if (val instanceof AS3ErrorEvent) return this._classes.get('flash.events.ErrorEvent') || null;
      if (val instanceof AS3TextEvent) return this._classes.get('flash.events.TextEvent') || null;
      if (val instanceof AS3Event) return this._classes.get('flash.events.Event') || null;
      if (val instanceof AS3Point) return this._classes.get('flash.geom.Point') || null;
      if (val instanceof AS3Rectangle) return this._classes.get('flash.geom.Rectangle') || null;
      if (val instanceof AS3Matrix) return this._classes.get('flash.geom.Matrix') || null;
      if (val instanceof AS3ColorTransform) return this._classes.get('flash.geom.ColorTransform') || null;
      if (val instanceof AS3Vector3D) return this._classes.get('flash.geom.Vector3D') || null;
      if (val instanceof AS3Matrix3D) return this._classes.get('flash.geom.Matrix3D') || null;
      if (val instanceof AS3ByteArray) return this._classes.get('flash.utils.ByteArray') || null;
      if (val instanceof AS3Timer) return this._classes.get('flash.utils.Timer') || null;
      if (val instanceof AS3Sound) return this._classes.get('flash.media.Sound') || null;
      if (val instanceof AS3SoundChannel) return this._classes.get('flash.media.SoundChannel') || null;
      if (val instanceof AS3SoundTransform) return this._classes.get('flash.media.SoundTransform') || null;
      if (val instanceof AS3Vector) return this._classes.get('__AS3__.vec.Vector') || null;
      if (val instanceof AS3XML) return this._classes.get('XML') || null;
      if (val instanceof AS3XMLList) return this._classes.get('XMLList') || null;
      if (val instanceof AS3BlurFilter) return this._classes.get('flash.filters.BlurFilter') || null;
      if (val instanceof AS3GlowFilter) return this._classes.get('flash.filters.GlowFilter') || null;
      if (val instanceof AS3DropShadowFilter) return this._classes.get('flash.filters.DropShadowFilter') || null;
      if (val instanceof AS3ColorMatrixFilter) return this._classes.get('flash.filters.ColorMatrixFilter') || null;
      if (val instanceof AS3ConvolutionFilter) return this._classes.get('flash.filters.ConvolutionFilter') || null;
      if (val instanceof AS3DisplacementMapFilter) return this._classes.get('flash.filters.DisplacementMapFilter') || null;
      if (val instanceof AS3BevelFilter) return this._classes.get('flash.filters.BevelFilter') || null;
      if (val instanceof BaseDispatcher) return this._classes.get('flash.events.EventDispatcher') || null;
      return null;
    }

    _classImplements(cls, targetQName, targetSimple, depth) {
      if (!cls || depth > 16) return false;
      if (cls.qname === targetQName || cls.simpleName === targetSimple && (!targetQName || targetQName === targetSimple)) return true;
      const ifaces = cls.interfaces;
      if (ifaces && ifaces.length) {
        for (let i = 0; i < ifaces.length; i++) {
          const inf = ifaces[i];
          if (inf.qname === targetQName || (inf.name === targetSimple && (!targetQName || targetQName.indexOf('.') < 0))) return true;
          const infDesc = this._resolveClass(inf.qname) || this._resolveClass(inf.name);
          if (infDesc && this._classImplements(infDesc, targetQName, targetSimple, depth + 1)) return true;
        }
      }
      return false;
    }

    _isInstanceOf(val, targetType, targetNameFallback) {
      if (val === null || val === undefined) return false;
      if (targetType === Object || targetNameFallback === 'Object' || targetNameFallback === '*') return true;
      if (targetType === Number || targetNameFallback === 'Number') return typeof val === 'number';
      if (targetType === this._globalScope.int || targetNameFallback === 'int') {
        return typeof val === 'number' && Number.isFinite(val) && (val | 0) === val;
      }
      if (targetType === this._globalScope.uint || targetNameFallback === 'uint') {
        return typeof val === 'number' && Number.isFinite(val) && (val >>> 0) === val;
      }
      if (targetType === Boolean || targetNameFallback === 'Boolean') return typeof val === 'boolean';
      if (targetType === String || targetNameFallback === 'String') return typeof val === 'string';
      if (targetType === Array || targetNameFallback === 'Array') return Array.isArray(val);
      if (targetType === Function || targetNameFallback === 'Function') return typeof val === 'function';
      if (targetType === this._globalScope.Class || targetType === AS3ClassDescriptor || targetNameFallback === 'Class') {
        if (val instanceof AS3ClassDescriptor) return true;
        if (this._builtinClassNames && this._builtinClassNames.has(val)) return true;
        if (val && typeof val === 'object' && val._classDesc instanceof AS3ClassDescriptor) return true;
        if (val && typeof val === 'function' && (val._isAS3Class || val._isVectorClass || val === this._globalScope.Vector)) return true;
        return false;
      }

      let targetDesc = targetType instanceof AS3ClassDescriptor ? targetType : null;
      if (!targetDesc && targetNameFallback) {
        targetDesc = this._resolveClass(targetNameFallback);
      }
      if (targetDesc) {
        let cur = (val && val._as3Class) || this._inferNativeAs3Class(val);
        while (cur) {
          if (cur === targetDesc || cur.qname === targetDesc.qname) return true;
          if (this._classImplements(cur, targetDesc.qname, targetDesc.simpleName, 0)) return true;
          cur = cur.superClass;
        }
        return false;
      }
      if (typeof targetType === 'function') {
        try { return val instanceof targetType; } catch (_) { return false; }
      }
      // Interface not yet instantiated as AS3ClassDescriptor — check by raw name/qname
      if (targetNameFallback && val && typeof val === 'object') {
        let cur = val._as3Class || this._inferNativeAs3Class(val);
        const simple = targetNameFallback.split('.').pop();
        while (cur) {
          if (cur.qname === targetNameFallback || cur.simpleName === simple) return true;
          if (this._classImplements(cur, targetNameFallback, simple, 0)) return true;
          cur = cur.superClass;
        }
      }
      return false;
    }

    _getSuperProp(ownerClass, receiver, name, qname) {
      if (receiver === null || receiver === undefined) return undefined;
      let cur = ownerClass ? ownerClass.superClass : (receiver._as3Class ? receiver._as3Class.superClass : null);
      while (cur) {
        if (cur.abc) {
          const tr = cur.instanceTraits.get(name);
          if (tr) {
            if (tr._accessorPair) {
              if (tr.getter) return this._execMethod(cur.abc, tr.getter.methodIdx, receiver, [], cur.scopeChain, cur);
              return undefined;
            }
            if (tr.kind === 1) {
              const cRef = cur;
              const mIdx = tr.methodIdx;
              return (...mArgs) => this._execMethod(cRef.abc, mIdx, receiver, mArgs, cRef.scopeChain, cRef);
            }
            return receiver[name];
          }
        } else {
          // Native superclass reached: look up on native prototype (bypassing own subclass overrides)
          let proto = Object.getPrototypeOf(receiver);
          while (proto && proto !== Object.prototype) {
            const desc = Object.getOwnPropertyDescriptor(proto, name);
            if (desc) {
              if (typeof desc.get === 'function') return desc.get.call(receiver);
              return typeof desc.value === 'function' ? desc.value.bind(receiver) : desc.value;
            }
            proto = Object.getPrototypeOf(proto);
          }
          break;
        }
        cur = cur.superClass;
      }
      return this._getProp(receiver, name, qname);
    }

    _setSuperProp(ownerClass, receiver, name, val) {
      if (receiver === null || receiver === undefined) return;
      let cur = ownerClass ? ownerClass.superClass : (receiver._as3Class ? receiver._as3Class.superClass : null);
      while (cur) {
        if (cur.abc) {
          const tr = cur.instanceTraits.get(name);
          if (tr && tr._accessorPair && tr.setter) {
            this._execMethod(cur.abc, tr.setter.methodIdx, receiver, [val], cur.scopeChain, cur);
            return;
          }
          if (tr && (tr.kind === 0 || tr.kind === 6)) {
            receiver[name] = val;
            return;
          }
        } else {
          let proto = Object.getPrototypeOf(receiver);
          while (proto && proto !== Object.prototype) {
            const desc = Object.getOwnPropertyDescriptor(proto, name);
            if (desc && typeof desc.set === 'function') {
              desc.set.call(receiver, val);
              return;
            }
            proto = Object.getPrototypeOf(proto);
          }
          break;
        }
        cur = cur.superClass;
      }
      this._setProp(receiver, name, val);
    }

    _resolveMultiname(cpool, idx, stack) {
      const mn = cpool.multinames[idx];
      if (!mn) return { name: '', qname: '', isPrivate: false, isAttr: false, rawKey: undefined };
      let name = mn.name;
      let rawKey = undefined;
      let ns = mn.ns || '';
      if (mn.isRuntimeName) {
        rawKey = stack.pop();
        name = rawKey === null || rawKey === undefined ? '' : String(rawKey);
      }
      if (mn.isRuntimeNs) {
        const rawNs = stack.pop();
        ns = rawNs && typeof rawNs === 'object' ? (rawNs.uri || rawNs.name || '') : String(rawNs || '');
      }
      return { name, rawKey, ns, qname: ns ? `${ns}.${name}` : name, isPrivate: Boolean(mn.isPrivate), isAttr: Boolean(mn.isAttr), mn };
    }

    _getDomainMemDV() {
      const mem = this._currentDomain && this._currentDomain.domainMemory;
      if (!(mem instanceof AS3ByteArray)) return null;
      if (this._domainMemBuf !== mem._buf) {
        this._domainMemBuf = mem._buf;
        this._domainMemDV = new DataView(mem._buf.buffer, mem._buf.byteOffset, mem._buf.byteLength);
      }
      return { dv: this._domainMemDV, len: mem._len };
    }

    _dmLoad(kind, addr) {
      const m = this._getDomainMemDV();
      const a = addr | 0;
      if (!m || a < 0) return 0;
      if (kind === 1) return a + 1 <= m.len ? m.dv.getUint8(a) : 0;
      if (kind === 2) return a + 2 <= m.len ? m.dv.getUint16(a, true) : 0;
      if (kind === 4) return a + 4 <= m.len ? m.dv.getInt32(a, true) : 0;
      if (kind === 5) return a + 4 <= m.len ? m.dv.getFloat32(a, true) : 0;
      if (kind === 8) return a + 8 <= m.len ? m.dv.getFloat64(a, true) : 0;
      return 0;
    }

    _dmStore(kind, val, addr) {
      const m = this._getDomainMemDV();
      const a = addr | 0;
      if (!m || a < 0) return;
      if (kind === 1 && a + 1 <= m.len) m.dv.setUint8(a, val & 0xff);
      else if (kind === 2 && a + 2 <= m.len) m.dv.setUint16(a, val & 0xffff, true);
      else if (kind === 4 && a + 4 <= m.len) m.dv.setInt32(a, val | 0, true);
      else if (kind === 5 && a + 4 <= m.len) m.dv.setFloat32(a, Number(val), true);
      else if (kind === 8 && a + 8 <= m.len) m.dv.setFloat64(a, Number(val), true);
    }

    _getEnumKeys(obj) {
      if (!obj || typeof obj !== 'object') return _EMPTY_ARGS;
      if (obj instanceof AS3XMLList) {
        const ks = new Array(obj._items.length);
        for (let i = 0; i < obj._items.length; i++) ks[i] = i;
        return ks;
      }
      if (obj instanceof AS3XML) return [0];
      if (obj instanceof AS3Vector) {
        const ks = new Array(obj._items.length);
        for (let i = 0; i < obj._items.length; i++) ks[i] = i;
        return ks;
      }
      if (obj instanceof AS3Proxy && typeof obj.nextNameIndex === 'function') {
        const ks = [];
        const vals = [];
        let idx = obj.nextNameIndex(0) | 0;
        let guard = 0;
        while (idx > 0 && guard < 10000) {
          guard++;
          ks.push(obj.nextName(idx));
          vals.push(obj.nextValue(idx));
          idx = obj.nextNameIndex(idx) | 0;
        }
        obj._lastProxyEnumKeys = ks;
        obj._lastProxyEnumVals = vals;
        return ks;
      }
      if (obj instanceof Map) return Array.from(obj.keys());
      return Object.keys(obj);
    }

    _getEnumVal(obj, key) {
      if (!obj || typeof obj !== 'object') return undefined;
      if (obj instanceof AS3XMLList) return obj._items[key];
      if (obj instanceof AS3XML) return key === 0 ? obj : undefined;
      if (obj instanceof AS3Vector) return obj._items[key];
      if (obj instanceof AS3Proxy) {
        if (Array.isArray(obj._lastProxyEnumKeys)) {
          const pos = obj._lastProxyEnumKeys.indexOf(key);
          if (pos >= 0 && Array.isArray(obj._lastProxyEnumVals)) return obj._lastProxyEnumVals[pos];
        }
        return typeof obj.getProperty === 'function' ? obj.getProperty(key) : undefined;
      }
      if (obj instanceof Map) return obj.get(key);
      return obj[key];
    }

    _deleteProp(obj, name, rawKey, isAttr) {
      if (!obj || typeof obj !== 'object') return false;
      if (obj instanceof AS3XML && isAttr) {
        delete obj._attrs[name];
        return true;
      }
      if (obj instanceof AS3Proxy && !_PROXY_INTERNAL_NAMES.has(name) && !(name in obj)) {
        return typeof obj.deleteProperty === 'function'
          ? Boolean(obj.deleteProperty(rawKey !== undefined ? rawKey : name))
          : false;
      }
      if (obj instanceof Map) return obj.delete(rawKey !== undefined ? rawKey : name);
      return delete obj[name];
    }

    _hasProp(obj, key) {
      if (!obj || typeof obj !== 'object') return false;
      if (obj instanceof AS3Proxy) {
        const name = String(key);
        if (name in obj) return true;
        return typeof obj.hasProperty === 'function' ? Boolean(obj.hasProperty(key)) : false;
      }
      if (obj instanceof Map) return obj.has(key);
      return key in obj;
    }

    _opCallMethod(receiver, dispId, callArgs, ownerCls) {
      if (!receiver || typeof receiver !== 'object') return undefined;
      const cls = receiver._as3Class || ownerCls;
      if (cls && cls.abc && cls.instInfo && cls.instInfo.traits) {
        const tr = cls.instInfo.traits.find((t) => (t.kind === 1 || t.kind === 2 || t.kind === 3) && t.dispId === dispId);
        if (tr) return this._execMethod(cls.abc, tr.methodIdx, receiver, callArgs, cls.scopeChain, cls);
      }
      return undefined;
    }

    _findInScopes(scopes, mnInfo, strict, ownerClass) {
      // Explicit non-empty PackageNamespace QName (e.g. pkg.Item, flash.events.Event):
      // package-level declarations live in global/script scope, never as public instance traits on `this`.
      const rawMn = mnInfo && mnInfo.mn;
      if (rawMn && rawMn.nsKind === 0x16 && mnInfo.ns && !rawMn.isRuntimeNs) {
        if (this._classes.has(mnInfo.qname) || (mnInfo.qname in this._globalScope)) {
          return this._globalScope;
        }
        for (let i = scopes.length - 1; i >= 0; i--) {
          const sc = scopes[i];
          if (sc && typeof sc === 'object' && Object.getPrototypeOf(sc) === this._globalScope && Object.prototype.hasOwnProperty.call(sc, mnInfo.qname)) {
            return sc;
          }
        }
        return this._globalScope;
      }
      // Search scope chain top-down (skipping globalScope until after ownerClass static scope)
      for (let i = scopes.length - 1; i >= 0; i--) {
        const sc = scopes[i];
        if (!sc || sc === this._globalScope || (typeof sc !== 'object' && typeof sc !== 'function')) continue;
        if (sc instanceof AS3ClassDescriptor) {
          if (mnInfo.name in sc.staticObj || sc.staticTraits.has(mnInfo.name)) {
            this._ensureClassCinit(sc);
            return sc.staticObj;
          }
        } else {
          if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(mnInfo.name) && (mnInfo.isPrivate || sc._as3Class)) {
            const pk = ownerClass._privKey(mnInfo.name);
            if (pk in sc) return sc;
          }
          if (Object.getPrototypeOf(sc) === this._globalScope) {
            if (mnInfo.qname && Object.prototype.hasOwnProperty.call(sc, mnInfo.qname)) return sc;
            if ((!mnInfo.qname || mnInfo.qname.indexOf('.') < 0) && Object.prototype.hasOwnProperty.call(sc, mnInfo.name)) {
              const ownVal = sc[mnInfo.name];
              if (!(ownVal instanceof AS3ClassDescriptor && ownVal.qname !== mnInfo.name)) return sc;
            }
          } else {
            if (mnInfo.name in sc) return sc;
            if (mnInfo.qname && mnInfo.qname in sc) return sc;
          }
        }
      }
      // Lexical class static scope (instance methods can reference static traits of their class & superclasses)
      let curCls = ownerClass;
      while (curCls) {
        if (curCls.staticObj && (mnInfo.name in curCls.staticObj || (curCls.staticTraits && curCls.staticTraits.has(mnInfo.name)))) {
          this._ensureClassCinit(curCls);
          return curCls.staticObj;
        }
        curCls = curCls.superClass;
      }
      // Check registered classes (e.g. flash.events.Event / Sprite / DocumentClass)
      if (mnInfo.mn && mnInfo.mn.isRuntimeNs && mnInfo.ns) {
        // Explicit runtime namespace lookup (e.g. ns::["ApplicationDomain"]) must match the namespace!
        if (this._classes.has(mnInfo.qname) || (mnInfo.qname in this._globalScope)) {
          return this._globalScope;
        }
        if (strict) {
          throw new AVM2ThrownValue(new ReferenceError(`Error #1065: Variable ${mnInfo.qname} is not defined.`));
        }
        return this._globalScope;
      }
      const cls = mnInfo.qname && mnInfo.qname.indexOf('.') >= 0
        ? this._resolveClass(mnInfo.qname)
        : (this._resolveClass(mnInfo.qname) || this._resolveClass(mnInfo.name));
      if (cls) return this._globalScope;
      if (mnInfo.qname && mnInfo.qname in this._globalScope) return this._globalScope;
      if (mnInfo.name in this._globalScope) return this._globalScope;
      if (strict) return this._globalScope;
      return this._globalScope;
    }

    _getProp(obj, name, qname, ownerClass, isPrivateAccess, isAttr, rawKey, mnObj) {
      if (obj === null || obj === undefined) return undefined;
      if (obj instanceof AS3XML || obj instanceof AS3XMLList) {
        if (isAttr) return obj.attribute(name);
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          return obj instanceof AS3XMLList ? obj._items[nIdx] : (nIdx === 0 ? obj : undefined);
        }
        if (typeof obj[name] === 'function') return obj[name];
        return obj.child(name);
      }
      if (obj instanceof AS3ClassDescriptor) {
        let cur = obj;
        while (cur) {
          this._ensureClassCinit(cur);
          if (name in cur.staticObj) return cur.staticObj[name];
          cur = cur.superClass;
        }
        return obj[name];
      }
      if (obj === this._globalScope) {
        if (qname && this._classes.has(qname)) return this._classes.get(qname);
        if (qname && qname in this._globalScope) {
          const direct = this._globalScope[qname];
          if (qname.indexOf('.') >= 0 || !(direct instanceof AS3ClassDescriptor && direct.qname !== qname)) {
            return direct;
          }
        }
        const rawMn = mnObj && (mnObj.mn || mnObj);
        if (rawMn && rawMn.nsSet && rawMn.nsSet.length > 0 && name) {
          for (let i = 0; i < rawMn.nsSet.length; i++) {
            const nsEntry = rawMn.nsSet[i];
            if (!nsEntry) continue;
            if (nsEntry.name) {
              const cand = `${nsEntry.name}.${name}`;
              if (this._classes.has(cand)) return this._classes.get(cand);
              if (cand in this._globalScope) return this._globalScope[cand];
            } else {
              if (this._classes.has(name)) return this._classes.get(name);
              if (name in this._globalScope) {
                const topVal = this._globalScope[name];
                if (!(topVal instanceof AS3ClassDescriptor && topVal.qname !== name)) {
                  return topVal;
                }
              }
            }
          }
        }
        if (name in this._globalScope && (!qname || qname.indexOf('.') < 0)) return this._globalScope[name];
        const c = qname && qname.indexOf('.') >= 0
          ? this._resolveClass(qname)
          : (this._resolveClass(qname) || this._resolveClass(name));
        if (c) return c;
        if (this._isFlashPackageQName(qname)) {
          this._recordMissingApi(qname);
        }
      }
      if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(name) && typeof obj === 'object') {
        const pk = ownerClass._privKey(name);
        if (isPrivateAccess || (pk in obj && !(name in obj))) {
          if (pk in obj) return obj[pk];
        }
      }
      if (obj instanceof Map) {
        const k = rawKey !== undefined ? rawKey : name;
        if (obj.has(k)) return obj.get(k);
        if (rawKey === undefined && (name === 'hasOwnProperty' || name === 'toString' || name === 'valueOf') && typeof obj[name] === 'function') {
          return obj[name];
        }
        return undefined;
      }
      if (obj instanceof AS3Proxy && !_PROXY_INTERNAL_NAMES.has(name) && !(name in obj)) {
        return typeof obj.getProperty === 'function' ? obj.getProperty(rawKey !== undefined ? rawKey : name) : undefined;
      }
      if (obj instanceof AS3Vector) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) return obj._getAt(nIdx);
      }
      if (obj instanceof AS3ByteArray) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          return nIdx < obj._len ? obj._buf[nIdx] : 0;
        }
      }
      if (typeof obj !== 'object' && typeof obj !== 'function') return obj[name];
      if (name in obj) return obj[name];
      if (typeof obj.getChildByName === 'function') {
        const ch = obj.getChildByName(name);
        if (ch) return ch;
      }
      return obj[name];
    }

    _setProp(obj, name, val, ownerClass, isPrivateAccess, isAttr, rawKey) {
      if (obj === null || obj === undefined) return;
      if (obj instanceof AS3XML || obj instanceof AS3XMLList) {
        if (isAttr) { obj._setAttr(name, val); return; }
        obj._setChild(name, val);
        return;
      }
      if (obj instanceof AS3ClassDescriptor) {
        obj.staticObj[name] = val;
        return;
      }
      if (ownerClass && ownerClass.privateTraits && ownerClass.privateTraits.has(name) && typeof obj === 'object') {
        const pk = ownerClass._privKey(name);
        if (isPrivateAccess || (pk in obj && !(name in obj))) {
          if (pk in obj) {
            obj[pk] = val;
            return;
          }
        }
      }
      if (obj instanceof Map) {
        obj.set(rawKey !== undefined ? rawKey : name, val);
        return;
      }
      if (obj instanceof AS3Proxy && !_PROXY_INTERNAL_NAMES.has(name) && !(name in obj)) {
        if (typeof obj.setProperty === 'function') obj.setProperty(rawKey !== undefined ? rawKey : name, val);
        return;
      }
      if (obj instanceof AS3Vector) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          obj._setAt(nIdx, val);
          return;
        }
      }
      if (obj instanceof AS3ByteArray) {
        const nIdx = Number(name);
        if (Number.isInteger(nIdx) && nIdx >= 0 && String(nIdx) === String(name)) {
          obj._ensureCap(nIdx + 1);
          obj._buf[nIdx] = Number(val) & 0xff;
          if (nIdx + 1 > obj._len) obj._len = nIdx + 1;
          return;
        }
      }
      obj[name] = val;
    }

    _coerceType(val, typeName) {
      if (!typeName || typeName === '*') return val;
      if (typeName === 'int') return Number(val) | 0;
      if (typeName === 'uint') return Number(val) >>> 0;
      if (typeName === 'Number') return Number(val);
      if (typeName === 'Boolean') return Boolean(val);
      if (typeName === 'String') return val === null || val === undefined ? null : String(val);
      if (typeName === 'XML') return val instanceof AS3XML ? val : new AS3XML(val);
      if (typeName === 'XMLList') return val instanceof AS3XMLList ? val : new AS3XMLList(val);
      return val;
    }

    _getFrame(depth) {
      let frame = this._framePool[depth];
      if (!frame) {
        frame = { locals: [], stack: [], scopes: [] };
        this._framePool[depth] = frame;
      }
      return frame;
    }

    _opCallValue(fn, receiver, callArgs) {
      if (typeof fn === 'function') {
        if (fn === AS3XML) return callArgs[0] instanceof AS3XML ? callArgs[0] : new AS3XML(callArgs[0]);
        if (fn === AS3XMLList) return callArgs[0] instanceof AS3XMLList ? callArgs[0] : new AS3XMLList(callArgs[0]);
        if (fn === this._globalScope.Date) return new fn(...callArgs).toString();
        if (fn === this._globalScope.Namespace) return callArgs[0] instanceof fn ? callArgs[0] : new fn(...callArgs);
        return fn.apply(receiver, callArgs);
      }
      if (fn instanceof AS3ClassDescriptor) {
        if (fn.simpleName && fn.simpleName.startsWith('Vector.<') && typeof fn.nativeCtor === 'function') {
          return fn.nativeCtor.apply(null, callArgs);
        }
        return this._coerceType(callArgs[0], fn.simpleName);
      }
      return undefined;
    }

    _opCallProp(op, mn, receiver, callArgs, ownerClass) {
      if (receiver instanceof AS3Proxy && !_PROXY_INTERNAL_NAMES.has(mn.name) && !(mn.name in receiver)) {
        if (typeof receiver.callProperty === 'function') {
          const pArgs = [mn.rawKey !== undefined ? mn.rawKey : mn.name];
          for (let i = 0; i < callArgs.length; i++) pArgs.push(callArgs[i]);
          return receiver.callProperty.apply(receiver, pArgs);
        }
      }
      const fn = this._getProp(receiver, mn.name, mn.qname, ownerClass, mn.isPrivate, mn.isAttr, undefined, mn);
      let ret;
      if (typeof fn === 'function') {
        if (fn === AS3XML || fn === AS3XMLList || fn === this._globalScope.Date || fn === this._globalScope.Namespace) {
          ret = this._opCallValue(fn, null, callArgs);
        } else {
          ret = fn.apply(op === 0x4c ? null : receiver, callArgs);
        }
      } else if (fn instanceof AS3ClassDescriptor) {
        ret = this._opCallValue(fn, null, callArgs);
      } else if (mn.name) {
        if (receiver === this._globalScope && this._isFlashPackageQName(mn.qname)) {
          this._recordMissingApi(`${mn.qname}()`);
        } else if (receiver instanceof AS3ClassDescriptor && this._isFlashPackageQName(receiver.qname)) {
          this._recordMissingApi(`${receiver.qname}.${mn.name}()`);
        } else if (receiver && receiver._as3Class && this._isFlashPackageQName(receiver._as3Class.qname)) {
          this._recordMissingApi(`${receiver._as3Class.qname}.${mn.name}()`);
        } else if (receiver && (
          receiver instanceof AS3DisplayObject ||
          receiver instanceof AS3Graphics ||
          receiver instanceof AS3TextField ||
          receiver instanceof AS3ByteArray ||
          receiver instanceof AS3Sound ||
          (NS.AS3BitmapData && receiver instanceof NS.AS3BitmapData)
        )) {
          const clsLabel = (receiver.constructor && receiver.constructor.name)
            ? receiver.constructor.name.replace(/^AS3/, 'flash.')
            : 'flash.Object';
          this._recordMissingApi(`${clsLabel}.${mn.name}()`);
        }
      }
      return ret;
    }

    _opConstructProp(mn, obj, callArgs, ownerClass) {
      const hasPkg = Boolean(mn.qname && mn.qname.indexOf('.') >= 0);
      const ctor = this._getProp(obj, mn.name, mn.qname, ownerClass, mn.isPrivate, mn.isAttr, undefined, mn)
        || this._resolveClass(mn.qname)
        || (hasPkg ? null : this._resolveClass(mn.name));
      if (!ctor && this._isFlashPackageQName(mn.qname)) {
        this._recordMissingApi(`new ${mn.qname}()`);
      }
      return this._instantiateClass(ctor, callArgs);
    }

    _opConstructSuper(ownerClass, obj, callArgs) {
      const superCls = ownerClass ? ownerClass.superClass : (obj && obj._as3Class ? obj._as3Class.superClass : null);
      if (!superCls || !obj) return;
      if (superCls.abc && superCls.instInfo) {
        this._execMethod(superCls.abc, superCls.instInfo.iinit, obj, callArgs, superCls.scopeChain, superCls);
        return;
      }
      // Native Flash superclass constructor argument forwarding (Event, EventDispatcher, geom, Timer, Error)
      const qn = superCls.qname || '';
      if (obj instanceof AS3Event) {
        if (callArgs.length > 0 && callArgs[0] !== undefined) obj.type = String(callArgs[0]);
        if (callArgs.length > 1) obj.bubbles = Boolean(callArgs[1]);
        if (callArgs.length > 2) obj.cancelable = Boolean(callArgs[2]);
        if (obj instanceof AS3TextEvent && callArgs.length > 3) obj.text = String(callArgs[3] ?? '');
        if (obj instanceof AS3ErrorEvent && callArgs.length > 3) obj.text = String(callArgs[3] ?? '');
        if (obj instanceof AS3ProgressEvent) {
          if (callArgs.length > 3) obj.bytesLoaded = Number(callArgs[3]) || 0;
          if (callArgs.length > 4) obj.bytesTotal = Number(callArgs[4]) || 0;
        }
      } else if (qn === 'flash.events.EventDispatcher' || (obj instanceof BaseDispatcher && !(obj instanceof AS3DisplayObject))) {
        if (callArgs.length > 0 && callArgs[0]) obj._eventTarget = callArgs[0];
      } else if (obj instanceof AS3Point) {
        if (callArgs.length > 0) obj.x = Number(callArgs[0]) || 0;
        if (callArgs.length > 1) obj.y = Number(callArgs[1]) || 0;
      } else if (obj instanceof AS3Rectangle) {
        if (callArgs.length > 0) obj.x = Number(callArgs[0]) || 0;
        if (callArgs.length > 1) obj.y = Number(callArgs[1]) || 0;
        if (callArgs.length > 2) obj.width = Number(callArgs[2]) || 0;
        if (callArgs.length > 3) obj.height = Number(callArgs[3]) || 0;
      } else if (obj instanceof AS3Matrix) {
        if (callArgs.length > 0) obj.a = Number(callArgs[0]);
        if (callArgs.length > 1) obj.b = Number(callArgs[1]);
        if (callArgs.length > 2) obj.c = Number(callArgs[2]);
        if (callArgs.length > 3) obj.d = Number(callArgs[3]);
        if (callArgs.length > 4) obj.tx = Number(callArgs[4]);
        if (callArgs.length > 5) obj.ty = Number(callArgs[5]);
      } else if (obj instanceof AS3Timer) {
        if (callArgs.length > 0) obj._delay = Math.max(1, Number(callArgs[0]) || 16);
        if (callArgs.length > 1) obj._repeatCount = Math.max(0, Number(callArgs[1]) | 0);
      } else if (obj instanceof Error) {
        if (callArgs.length > 0 && callArgs[0] !== undefined) obj.message = String(callArgs[0]);
        if (callArgs.length > 1 && callArgs[1] !== undefined) obj.errorID = Number(callArgs[1]) | 0;
      }
    }

    _opCallSuper(ownerClass, receiver, mn, callArgs) {
      const fn = this._getSuperProp(ownerClass, receiver, mn.name, mn.qname);
      return typeof fn === 'function' ? fn.apply(receiver, callArgs) : undefined;
    }

    _opApplyType(baseType, typeArgs) {
      const elemTypeObj = typeArgs[0];
      const elemTypeName =
        elemTypeObj instanceof AS3ClassDescriptor
          ? elemTypeObj.simpleName
          : (typeof elemTypeObj === 'function' ? elemTypeObj.name : '*');
      return new AS3ClassDescriptor({
        qname: `${(baseType && baseType.qname) || '__AS3__.vec.Vector'}.<${elemTypeName}>`,
        simpleName: `Vector.<${elemTypeName}>`,
        nativeCtor: function (len, fixed) {
          if (Array.isArray(len)) {
            const v = new AS3Vector(0, false, elemTypeName);
            for (let i = 0; i < len.length; i++) v.push(len[i]);
            return v;
          }
          return new AS3Vector(len, fixed, elemTypeName);
        },
      });
    }

    _opGetSlot(obj, sid) {
      if (!obj || typeof obj !== 'object') return undefined;
      if (obj._slotNames && obj._slotNames[sid]) return obj[obj._slotNames[sid]];
      const scls = obj._classDesc;
      if (scls && scls.staticSlots[sid]) {
        const str = scls.staticSlots[sid];
        return str.isPrivate ? obj[scls._privKey(str.name)] : obj[str.name];
      }
      const cls = obj._as3Class;
      const tr = cls && cls.instanceSlots[sid];
      if (tr) return tr.isPrivate ? obj[cls._privKey(tr.name)] : obj[tr.name];
      return obj[`__slot_${sid}`];
    }

    _opSetSlot(obj, sid, val) {
      if (!obj || typeof obj !== 'object') return;
      if (obj._slotNames && obj._slotNames[sid]) {
        obj[obj._slotNames[sid]] = val;
        return;
      }
      const scls = obj._classDesc;
      if (scls && scls.staticSlots[sid]) {
        const str = scls.staticSlots[sid];
        if (str.isPrivate) obj[scls._privKey(str.name)] = val;
        else obj[str.name] = val;
        return;
      }
      const cls = obj._as3Class;
      const tr = cls && cls.instanceSlots[sid];
      if (tr) {
        if (tr.isPrivate) obj[cls._privKey(tr.name)] = val;
        else obj[tr.name] = val;
      } else {
        obj[`__slot_${sid}`] = val;
      }
    }
  }

  NS._Avm2BuiltinsMethods = _Avm2BuiltinsMethods;
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = { _Avm2BuiltinsMethods };
})(typeof window !== "undefined" ? window : globalThis);
