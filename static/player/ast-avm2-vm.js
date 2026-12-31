/**
 * static/player/ast-avm2-vm.js
 *
 * St Joseph's Educational Media Suite — Pure-SVG ActionScript 3 (AVM2 / DoABC) Micro-VM Coordinator
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Thin runtime coordinator that composes the modular lazy-loaded AVM2 peer stack:
 *   ast-event-bus.js -> ast-swf-shared.js -> ast-avm2-core.js -> ast-avm2-types.js ->
 *   ast-avm2-data.js -> ast-avm2-display.js -> ast-avm2-bitmapdata.js ->
 *   ast-avm2-builtins.js -> ast-avm2-exec.js -> ast-avm2-vm.js
 *
 * Owns ASTAVM2Runtime lifecycle, SVG stage mounting, filters/masks/morphs/timeline sync,
 * universal media input sink, stepping, health watchdog, and Run-to-Convert distillation.
 */

(function (global) {
  "use strict";

  // CommonJS auto-require fallback when ast-avm2-vm.js is required directly in Node tests
  if ((!global.__AST_AVM2__ || !global.__AST_AVM2__._Avm2ExecMethods) && typeof require === "function") {
    try { require("./ast-event-bus.js"); } catch (_) {}
    try { require("./ast-swf-shared.js"); } catch (_) {}
    try { require("./ast-swf-shape-decoder.js"); } catch (_) {}
    try { require("./ast-avm2-core.js"); } catch (_) {}
    try { require("./ast-avm2-types.js"); } catch (_) {}
    try { require("./ast-avm2-data.js"); } catch (_) {}
    try { require("./ast-avm2-display.js"); } catch (_) {}
    try { require("./ast-avm2-bitmapdata.js"); } catch (_) {}
    try { require("./ast-avm2-builtins.js"); } catch (_) {}
    try { require("./ast-avm2-exec.js"); } catch (_) {}
  }

  const SWF_SHARED = global.__AST_SWF_SHARED__ || {};
  const NS = global.__AST_AVM2__ || {};
  const {
    SVG_NS,
    MAX_OPS_PER_TICK,
    TICK_TIME_BUDGET_MS,
    BOOT_TIME_BUDGET_MS,
    MAX_CALL_DEPTH,
    _nowMs,
    SAFE_DATA_IMAGE_RE,
    _as3GtScratch,
    createTraitRegistry,
    base64ToUtf8,
    hexFromRgbInt,
    clampNum,
    fmtN,
    parseAbcFile,
    AVM2SoundEngine,
    AS3Event,
    AS3MouseEvent,
    AS3KeyboardEvent,
    AS3TimerEvent,
    AS3FocusEvent,
    AS3ProgressEvent,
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
    AS3Sound,
    AS3Timer,
    AS3Graphics,
    AS3DisplayObject,
    AS3DisplayObjectContainer,
    AS3Shape,
    AS3Sprite,
    AS3MovieClip,
    AS3SimpleButton,
    AS3TextField,
    AS3BitmapData,
    AS3Bitmap,
    AS3LoaderInfo,
    AS3Loader,
    AS3Stage,
    AS3Keyboard,
    AS3ClassDescriptor,
    AS3ByteArray,
    AS3XML,
    AS3XMLList,
    decodeKeyCode,
    _Avm2BuiltinsMethods,
    _Avm2ExecMethods,
  } = NS;

  let _avm2RuntimeSeq = 0;

  class ASTAVM2Runtime {
    constructor(programOrB64, opts) {
      const options = opts || {};
      this.engine = options.engine || null;
      this._doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this._stageSvg = options.stageSvg || null;
      this._container = options.container || null;

      this._runtimeId = ++_avm2RuntimeSeq;
      this._defOwnerAttr = `avm2-${this._runtimeId}`;
      this._stageClipId = `swf-stage-clip-${this._runtimeId}`;
      this._filterPrefix = `as3-fx-${this._runtimeId}-`;
      this._maskPrefix = `as3-tl-mask-${this._runtimeId}-`;
      this._mountEpoch = 0;

      if (typeof programOrB64 === 'string') {
        this.program = SWF_SHARED.decodeBase64Json
          ? SWF_SHARED.decodeBase64Json(programOrB64)
          : JSON.parse(base64ToUtf8(programOrB64));
      } else {
        this.program = programOrB64 || {};
      }
      this._lazyDefsState = { gradSeq: 0, patSeq: 0 };
      this._lazyDecodedShapeCount = 0;

      this.swfVer = this.program.swfVer || 10;
      this.width = this.program.w || 800;
      this.height = this.program.h || 480;
      this.fps = this.program.fps || 24;
      this.bgColor = this.program.bg || '#0f172a';
      this.isAs3 = true;

      this._mounted = false;
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._frameAccSec = 0;
      this._instanceSeq = 0;
      this._mouseX = 0;
      this._mouseY = 0;
      this._dragTarget = null;
      this._pressedTarget = null;
      this._hoverTarget = null;
      this._keysDown = new Set();
      this._traces = [];
      this._warnings = [];
      this._budgetHits = 0;
      this._rtUnhandledOpcodes = new Set();
      this._rtMissingApis = new Set();
      this._rtExternalCalls = new Set();
      this._rtErrors = new Set();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._lastVerdictCheckMs = 0;
      this._rtLastFaultCount = 0;
      this._efDispatchBuf = [];
      this._rtFrameMsBuf = new Float64Array(60);
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._budgetRemaining = MAX_OPS_PER_TICK;
      this._tickDeadlineMs = _nowMs() + TICK_TIME_BUDGET_MS;
      this._inTickBudget = false;
      this._callDepth = 0;
      this._framePool = new Array(MAX_CALL_DEPTH + 4);
      this._irCompiledCount = 0;
      this._jitCompiledCount = 0;
      this._jitCalls = 0;
      this._irCalls = 0;
      this._jitDisabled = false;
      this._defaultXmlNs = '';
      this._currentDomain = null;
      this._domainMemBuf = null;
      this._domainMemDV = null;
      this._timers = new Set();
      this._enterFrameTargets = new Set();
      this._frameConstructedTargets = new Set();
      this._exitFrameTargets = new Set();
      this._renderTargets = new Set();
      this._intervals = new Map();
      this._intervalSeq = 0;
      this._filterCache = new Map();
      this._filterSeq = 0;
      this._maskSeq = 0;
      this._defsEl = null;
      this._rootGroup = null;
      this._gestureUnregister = null;
      this._standaloneCleanup = null;
      this._quality = 'HIGH';
      this._mouseHidden = false;

      this._soundEngine = new AVM2SoundEngine(this.program.sn || {});
      this.traits = (this.engine && this.engine.traits) || createTraitRegistry();
      if (this.engine && !this.engine.traits) this.engine.traits = this.traits;

      this._classes = new Map();       // qname -> AS3ClassDescriptor
      this._simpleClasses = new Map(); // simpleName -> AS3ClassDescriptor
      this._globalScope = {};
      this._parsedAbcs = [];
      this.stage = null;
      this.rootDoc = null;
      this.rootClip = null; // alias for bridge/engine compatibility

      this._initBuiltinClasses();
    }

    _resetTickBudget(timeBudgetMs = TICK_TIME_BUDGET_MS) {
      this._budgetRemaining = MAX_OPS_PER_TICK;
      this._tickDeadlineMs = _nowMs() + timeBudgetMs;
    }

    _recordRtError(err, prefix) {
      if (!this._rtErrors) return;
      const raw = err && err.message !== undefined ? String(err.message) : String(err || '');
      const normalized = (prefix ? `${prefix}${raw}` : raw).replace(/\s+/g, ' ').trim().slice(0, 120);
      if (normalized && !this._rtErrors.has(normalized) && this._rtErrors.size < 16) {
        this._rtErrors.add(normalized);
      }
    }

    _clearOwnedDefs(defsOverride) {
      const defs = defsOverride || this._defsEl ||
        (this._stageSvg && typeof this._stageSvg.querySelector === 'function' ? this._stageSvg.querySelector('defs') : null);
      if (defs) {
        const owner = this._defOwnerAttr;
        const removed = new Set();
        if (typeof defs.querySelectorAll === 'function') {
          try {
            const owned = Array.from(defs.querySelectorAll(`[data-swf-vm-owner="${owner}"]`));
            for (let i = 0; i < owned.length; i++) {
              const node = owned[i];
              if (node && node.parentNode) {
                node.parentNode.removeChild(node);
                removed.add(node);
              }
            }
          } catch (_) {}
        }
        const kids = Array.from(defs.childNodes || defs.children || []);
        for (let i = 0; i < kids.length; i++) {
          const node = kids[i];
          if (!node || removed.has(node) || typeof node.getAttribute !== 'function') continue;
          const nodeOwner = node.getAttribute('data-swf-vm-owner');
          if (nodeOwner === owner) {
            if (node.parentNode) node.parentNode.removeChild(node);
          }
        }
      }
      if (this._filterCache) this._filterCache.clear();
    }

    _clearTimelineTree(node) {
      if (!node) return;
      if (node._timelineByDepth && typeof node._timelineByDepth.forEach === 'function') {
        node._timelineByDepth.forEach((slot) => {
          if (slot && slot.maskEl && slot.maskEl.parentNode) {
            slot.maskEl.parentNode.removeChild(slot.maskEl);
          }
        });
        node._timelineByDepth.clear();
      }
      node._timelineClipPathId = null;
      node._lastAppliedTlMaskId = null;
      if (node._mask) {
        if (node._mask._maskTarget === node) node._mask._maskTarget = null;
        node._mask = null;
      }
      if (node._maskTarget) {
        if (node._maskTarget._mask === node) node._maskTarget._mask = null;
        node._maskTarget = null;
      }
      if (node._maskClipEl && node._maskClipEl.parentNode) {
        node._maskClipEl.parentNode.removeChild(node._maskClipEl);
      }
      node._maskClipEl = null;
      if (node._scrollClipEl && node._scrollClipEl.parentNode) {
        node._scrollClipEl.parentNode.removeChild(node._scrollClipEl);
      }
      node._scrollClipEl = null;
      if (node._svgEl && typeof node._svgEl.removeAttribute === 'function') {
        node._svgEl.removeAttribute('clip-path');
      }
      if (Array.isArray(node._children)) {
        for (let i = 0; i < node._children.length; i++) {
          this._clearTimelineTree(node._children[i]);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 6. Pure-SVG Defs, Shapes, Filters & Timeline Hydration
    // -------------------------------------------------------------------------
    _mountSharedDefs(doc, stageSvg) {
      if (!doc || !stageSvg) return;
      let defs = stageSvg.querySelector('defs');
      if (!defs) {
        defs = doc.createElementNS(SVG_NS, 'defs');
        stageSvg.insertBefore(defs, stageSvg.firstChild);
      }
      // Clean previous defs owned by this runtime instance (safe when multiple runtimes share a DOM)
      this._mountEpoch++;
      this._clearOwnedDefs(defs);
      this._defsEl = defs;

      // Flash Stage Viewport Clip (scoped per runtime instance to avoid cross-instance ID collisions)
      const stageClip = doc.createElementNS(SVG_NS, 'clipPath');
      stageClip.setAttribute('id', this._stageClipId);
      stageClip.setAttribute('data-swf-vm-def', '1');
      stageClip.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
      const clipRect = doc.createElementNS(SVG_NS, 'rect');
      clipRect.setAttribute('x', '0');
      clipRect.setAttribute('y', '0');
      clipRect.setAttribute('width', String(this.width));
      clipRect.setAttribute('height', String(this.height));
      stageClip.appendChild(clipRect);
      defs.appendChild(stageClip);

      // Gradients
      const grads = Array.isArray(this.program.gr) ? this.program.gr : [];
      for (let i = 0; i < grads.length; i++) {
        this._appendGradientDef(defs, grads[i], doc);
      }

      // Bitmap Patterns (strict data:image/* allowlist)
      const pats = Array.isArray(this.program.bp) ? this.program.bp : [];
      for (let i = 0; i < pats.length; i++) {
        this._appendBitmapPatternDef(defs, pats[i], doc);
      }
    }

    _appendGradientDef(defs, g, docOverride) {
      const doc = docOverride || this._doc;
      if (!defs || !doc || !g || !g.id || !Array.isArray(g.st)) return;
      const el = doc.createElementNS(SVG_NS, g.t === 'r' ? 'radialGradient' : 'linearGradient');
      el.setAttribute('id', g.id);
      el.setAttribute('data-swf-vm-def', '1');
      el.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
      el.setAttribute('gradientUnits', 'userSpaceOnUse');
      if (g.t === 'r') {
        el.setAttribute('cx', '0'); el.setAttribute('cy', '0'); el.setAttribute('r', '819.2');
        if (g.fp) el.setAttribute('fx', fmtN(g.fp * 819.2));
      } else {
        el.setAttribute('x1', '-819.2'); el.setAttribute('y1', '0'); el.setAttribute('x2', '819.2'); el.setAttribute('y2', '0');
      }
      if (Array.isArray(g.m) && g.m.length === 6) {
        el.setAttribute('gradientTransform', `matrix(${g.m.join(' ')})`);
      }
      const stops = Array.isArray(g.st) ? g.st : [];
      for (let s = 0; s < stops.length; s++) {
        const st = doc.createElementNS(SVG_NS, 'stop');
        st.setAttribute('offset', `${Number(stops[s][0]) * 100}%`);
        st.setAttribute('stop-color', String(stops[s][1] || '#ffffff'));
        el.appendChild(st);
      }
      defs.appendChild(el);
    }

    _appendBitmapPatternDef(defs, p, docOverride) {
      const doc = docOverride || this._doc;
      if (!defs || !doc || !p) return;
      const bms = this.program.bm || {};
      const bm = bms[p.b];
      if (!bm || !bm.u || !SAFE_DATA_IMAGE_RE.test(bm.u)) return;
      const w = bm.w || 64;
      const h = bm.h || 64;
      let maskId = '';
      if (bm.a && SAFE_DATA_IMAGE_RE.test(bm.a)) {
        maskId = `${p.id}-amask`;
        const maskEl = doc.createElementNS(SVG_NS, 'mask');
        maskEl.setAttribute('id', maskId);
        maskEl.setAttribute('data-swf-vm-def', '1');
        maskEl.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
        maskEl.setAttribute('maskUnits', 'userSpaceOnUse');
        maskEl.setAttribute('mask-type', 'luminance');
        maskEl.setAttribute('x', '0');
        maskEl.setAttribute('y', '0');
        maskEl.setAttribute('width', String(w));
        maskEl.setAttribute('height', String(h));
        const mImg = doc.createElementNS(SVG_NS, 'image');
        mImg.setAttribute('href', bm.a);
        mImg.setAttribute('width', String(w));
        mImg.setAttribute('height', String(h));
        mImg.setAttribute('preserveAspectRatio', 'none');
        maskEl.appendChild(mImg);
        defs.appendChild(maskEl);
      }
      const pat = doc.createElementNS(SVG_NS, 'pattern');
      pat.setAttribute('id', p.id);
      pat.setAttribute('data-swf-vm-def', '1');
      pat.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
      pat.setAttribute('patternUnits', 'userSpaceOnUse');
      pat.setAttribute('width', String(w));
      pat.setAttribute('height', String(h));
      if (Array.isArray(p.m) && p.m.length === 6) {
        pat.setAttribute('patternTransform', `matrix(${p.m.join(' ')})`);
      }
      const img = doc.createElementNS(SVG_NS, 'image');
      img.setAttribute('href', bm.u);
      img.setAttribute('width', String(w));
      img.setAttribute('height', String(h));
      img.setAttribute('preserveAspectRatio', 'none');
      if (maskId) img.setAttribute('mask', `url(#${maskId})`);
      pat.appendChild(img);
      defs.appendChild(pat);
    }

    _hasShapeDef(charId) {
      return Boolean(
        (this.program.sh && this.program.sh[charId]) ||
        (this.program.rsh && this.program.rsh[charId])
      );
    }

    _resolveShapeDef(charId) {
      const existing = this.program.sh && this.program.sh[charId];
      if (existing) {
        if (existing.tx && !existing.p && SWF_SHARED && typeof SWF_SHARED.expandStaticTextShape === 'function') {
          existing.p = SWF_SHARED.expandStaticTextShape(existing.tx, this.program.fg);
          delete existing.tx;
        }
        return existing;
      }
      const raw = this.program.rsh && this.program.rsh[charId];
      if (!raw) return null;
      const decoder =
        global.__AST_SWF_SHAPE_DECODER__ ||
        (typeof window !== 'undefined' ? window.__AST_SWF_SHAPE_DECODER__ : null);
      if (!decoder || typeof decoder.decodeRawShape !== 'function') return null;
      if (!this._lazyDefsState) this._lazyDefsState = { gradSeq: 0, patSeq: 0 };
      const decoded = decoder.decodeRawShape(charId, raw, this._lazyDefsState);
      const entry = { p: decoded.p || [], bb: decoded.bb || raw.bb || [0, 0, 0, 0] };
      if (!this.program.sh) this.program.sh = {};
      this.program.sh[charId] = entry;
      delete this.program.rsh[charId];
      this._lazyDecodedShapeCount = (this._lazyDecodedShapeCount || 0) + 1;

      if (decoded.newGradients && decoded.newGradients.length > 0) {
        if (this._defsEl && this._doc) {
          for (let i = 0; i < decoded.newGradients.length; i++) {
            this._appendGradientDef(this._defsEl, decoded.newGradients[i]);
          }
        } else {
          if (!Array.isArray(this.program.gr)) this.program.gr = [];
          for (let i = 0; i < decoded.newGradients.length; i++) {
            this.program.gr.push(decoded.newGradients[i]);
          }
        }
      }
      if (decoded.newPatterns && decoded.newPatterns.length > 0) {
        if (this._defsEl && this._doc) {
          for (let i = 0; i < decoded.newPatterns.length; i++) {
            this._appendBitmapPatternDef(this._defsEl, decoded.newPatterns[i]);
          }
        } else {
          if (!Array.isArray(this.program.bp)) this.program.bp = [];
          for (let i = 0; i < decoded.newPatterns.length; i++) {
            this.program.bp.push(decoded.newPatterns[i]);
          }
        }
      }
      return entry;
    }

    _normalizeBlendModeName(bm) {
      if (SWF_SHARED.normalizeBlendModeName) return SWF_SHARED.normalizeBlendModeName(bm);
      return String(bm || "normal").trim().toLowerCase() || "normal";
    }

    _applyBlendMode(el, bm) {
      if (!el) return;
      const css = SWF_SHARED.blendModeToCss ? SWF_SHARED.blendModeToCss(bm) : "";
      if (el._lastBlendCss === css) return;
      el._lastBlendCss = css;
      if (el.style) {
        el.style.mixBlendMode = css;
      } else if (typeof el.setAttribute === "function") {
        if (css) el.setAttribute("style", `mix-blend-mode:${css}`);
        else if (typeof el.removeAttribute === "function") el.removeAttribute("style");
      }
    }

    _syncAllCursors() {
      const walk = (node) => {
        if (!node) return;
        node._transformDirty = true;
        node._subtreeDirty = true;
        if (node._children) {
          for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
        }
      };
      if (this.stage) {
        walk(this.stage);
        if (this._doc) this.stage._syncSvg(this._doc);
      }
    }

    setQuality(quality) {
      const raw = String(quality || 'HIGH').trim().toUpperCase();
      const next = raw === 'LOW' ? 'LOW' : (raw === 'MEDIUM' || raw === 'MED' ? 'MEDIUM' : 'HIGH');
      const changed = this._quality !== next;
      this._quality = next;
      if (this._stageSvg && typeof this._stageSvg.setAttribute === 'function') {
        const sr = next === 'LOW' ? 'optimizeSpeed' : (next === 'MEDIUM' ? 'auto' : 'geometricPrecision');
        this._stageSvg.setAttribute('shape-rendering', sr);
      }
      if (changed && this.stage) {
        const walk = (node) => {
          if (!node) return;
          if (node._filters && node._filters.length > 0) {
            node._fxDirty = true;
            node._syncSvgFx();
          }
          if (node._children) {
            for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
          }
        };
        walk(this.stage);
      }
      return this._quality;
    }

    _resolveFilterUrl(filters, colorTransform) {
      const qualityTag = String(this._quality || 'HIGH').toLowerCase();
      // Delegate to shared pure-SVG filter engine (ASTFilterHelper in ast-render-boundary.js) when loaded
      const sharedFx = (typeof globalThis !== 'undefined' && globalThis.ASTFilterHelper) ||
        (typeof window !== 'undefined' && window.ASTFilterHelper) || null;
      if (sharedFx && typeof sharedFx.resolveSvgFilterUrl === 'function' && this._defsEl && this._doc) {
        return sharedFx.resolveSvgFilterUrl(this._doc, this._defsEl, filters, colorTransform, {
          prefix: `${this._filterPrefix}e${this._mountEpoch}-${qualityTag}-`,
          quality: this._quality,
          extraAttrs: {
            'data-swf-vm-def': '1',
            'data-swf-vm-owner': this._defOwnerAttr,
          },
          appendSurfaceFilter: SWF_SHARED && typeof SWF_SHARED.appendSurfaceFilterToSvgFilter === 'function'
            ? SWF_SHARED.appendSurfaceFilterToSvgFilter
            : null,
        });
      }

      // Standalone fallback when ast-render-boundary.js is not loaded (e.g., isolated headless tests)
      const hasFilters = this._quality !== 'LOW' && Array.isArray(filters) && filters.length > 0;
      const cx = colorTransform;
      const hasCx = Boolean(
        cx &&
        (cx.redMultiplier !== 1 || cx.greenMultiplier !== 1 || cx.blueMultiplier !== 1 || cx.alphaMultiplier !== 1 ||
         cx.redOffset !== 0 || cx.greenOffset !== 0 || cx.blueOffset !== 0 || cx.alphaOffset !== 0)
      );
      if (!hasFilters && !hasCx) return null;
      if (!this._defsEl || !this._doc) return null;

      const key = JSON.stringify({
        o: this._defOwnerAttr,
        m: this._mountEpoch,
        q: this._quality,
        f: hasFilters ? filters : null,
        c: hasCx ? cx : null,
      });
      if (this._filterCache.has(key)) {
        const cached = this._filterCache.get(key);
        if (cached && cached.el && cached.el.parentNode === this._defsEl) {
          return `url(#${cached.id})`;
        }
        this._filterCache.delete(key);
      }

      const fid = `${this._filterPrefix}e${this._mountEpoch}-${++this._filterSeq}`;
      const flEl = this._doc.createElementNS(SVG_NS, 'filter');
      flEl.setAttribute('id', fid);
      flEl.setAttribute('data-swf-vm-def', '1');
      flEl.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
      flEl.setAttribute('x', '-35%');
      flEl.setAttribute('y', '-35%');
      flEl.setAttribute('width', '170%');
      flEl.setAttribute('height', '170%');

      let prevRes = 'SourceGraphic';
      const stepState = { i: 0 };

      if (hasFilters) {
        for (let i = 0; i < filters.length; i++) {
          const f = filters[i];
          if (!f) continue;
          if (f.t === 'bl') {
            const bx = Number(f.blurX ?? f.bx) || 4;
            const by = Number(f.blurY ?? f.by) || 4;
            const fe = this._doc.createElementNS(SVG_NS, 'feGaussianBlur');
            fe.setAttribute('in', prevRes);
            fe.setAttribute('stdDeviation', `${fmtN(bx / 2)} ${fmtN(by / 2)}`);
            prevRes = `fx_${++stepState.i}`;
            fe.setAttribute('result', prevRes);
            flEl.appendChild(fe);
          } else if (f.t === 'gl' || f.t === 'ds') {
            const rad = ((Number(f.angle ?? f.ang) || 45) * Math.PI) / 180;
            const dist = f.t === 'ds' ? (Number(f.distance ?? f.d) || 4) : 0;
            const bx = Number(f.blurX ?? f.bx) || 6;
            const by = Number(f.blurY ?? f.by) || 6;
            const floodCol = typeof f.c === 'string' && f.c ? f.c : hexFromRgbInt(f.color || 0);
            const floodAlpha = fmtN(f.alpha === undefined ? 1 : f.alpha);
            if (f.knockout || f.hideObject) {
              const off = this._doc.createElementNS(SVG_NS, 'feOffset');
              off.setAttribute('in', prevRes);
              off.setAttribute('dx', fmtN(Math.cos(rad) * dist));
              off.setAttribute('dy', fmtN(Math.sin(rad) * dist));
              const offRes = `fx_${++stepState.i}`;
              off.setAttribute('result', offRes);
              flEl.appendChild(off);

              const bl = this._doc.createElementNS(SVG_NS, 'feGaussianBlur');
              bl.setAttribute('in', offRes);
              bl.setAttribute('stdDeviation', `${fmtN(Math.max(0.5, bx / 2))} ${fmtN(Math.max(0.5, by / 2))}`);
              const blRes = `fx_${++stepState.i}`;
              bl.setAttribute('result', blRes);
              flEl.appendChild(bl);

              const fl = this._doc.createElementNS(SVG_NS, 'feFlood');
              fl.setAttribute('flood-color', floodCol);
              fl.setAttribute('flood-opacity', floodAlpha);
              const flRes = `fx_${++stepState.i}`;
              fl.setAttribute('result', flRes);
              flEl.appendChild(fl);

              const tint = this._doc.createElementNS(SVG_NS, 'feComposite');
              tint.setAttribute('in', flRes);
              tint.setAttribute('in2', blRes);
              tint.setAttribute('operator', 'in');
              const tintRes = `fx_${++stepState.i}`;
              tint.setAttribute('result', tintRes);
              flEl.appendChild(tint);

              if (f.knockout) {
                const ko = this._doc.createElementNS(SVG_NS, 'feComposite');
                ko.setAttribute('in', tintRes);
                ko.setAttribute('in2', prevRes);
                ko.setAttribute('operator', 'out');
                prevRes = `fx_${++stepState.i}`;
                ko.setAttribute('result', prevRes);
                flEl.appendChild(ko);
              } else {
                prevRes = tintRes;
              }
            } else {
              const fe = this._doc.createElementNS(SVG_NS, 'feDropShadow');
              fe.setAttribute('in', prevRes);
              fe.setAttribute('dx', fmtN(Math.cos(rad) * dist));
              fe.setAttribute('dy', fmtN(Math.sin(rad) * dist));
              fe.setAttribute('stdDeviation', fmtN(Math.max(1, (bx + by) / 4)));
              fe.setAttribute('flood-color', floodCol);
              fe.setAttribute('flood-opacity', floodAlpha);
              prevRes = `fx_${++stepState.i}`;
              fe.setAttribute('result', prevRes);
              flEl.appendChild(fe);
            }
          } else if (f.t === 'bv') {
            const rad = ((Number(f.angle) || 45) * Math.PI) / 180;
            const dist = Number(f.distance) || 4;
            const bx = Number(f.blurX) || 4;
            const by = Number(f.blurY) || 4;
            const hiCol = hexFromRgbInt(f.highlightColor === undefined ? 0xffffff : f.highlightColor);
            const shCol = hexFromRgbInt(f.shadowColor === undefined ? 0x000000 : f.shadowColor);
            const dx = Math.cos(rad) * dist;
            const dy = Math.sin(rad) * dist;

            const feHi = this._doc.createElementNS(SVG_NS, 'feDropShadow');
            feHi.setAttribute('in', prevRes);
            feHi.setAttribute('dx', fmtN(-dx));
            feHi.setAttribute('dy', fmtN(-dy));
            feHi.setAttribute('stdDeviation', fmtN(Math.max(0.5, (bx + by) / 4)));
            feHi.setAttribute('flood-color', hiCol);
            feHi.setAttribute('flood-opacity', fmtN(f.highlightAlpha === undefined ? 0.8 : f.highlightAlpha));
            const hiRes = `fx_${++stepState.i}`;
            feHi.setAttribute('result', hiRes);
            flEl.appendChild(feHi);

            const feSh = this._doc.createElementNS(SVG_NS, 'feDropShadow');
            feSh.setAttribute('in', hiRes);
            feSh.setAttribute('dx', fmtN(dx));
            feSh.setAttribute('dy', fmtN(dy));
            feSh.setAttribute('stdDeviation', fmtN(Math.max(0.5, (bx + by) / 4)));
            feSh.setAttribute('flood-color', shCol);
            feSh.setAttribute('flood-opacity', fmtN(f.shadowAlpha === undefined ? 0.8 : f.shadowAlpha));
            prevRes = `fx_${++stepState.i}`;
            feSh.setAttribute('result', prevRes);
            flEl.appendChild(feSh);
          } else if (f.t === 'cm') {
            const rawM = Array.isArray(f.matrix) ? f.matrix : (Array.isArray(f.m) ? f.m : null);
            if (rawM && rawM.length >= 20) {
              const m = rawM.slice(0, 20);
              m[4] /= 255; m[9] /= 255; m[14] /= 255; m[19] /= 255;
              const fe = this._doc.createElementNS(SVG_NS, 'feColorMatrix');
              fe.setAttribute('in', prevRes);
              fe.setAttribute('type', 'matrix');
              fe.setAttribute('values', m.map(fmtN).join(' '));
              prevRes = `fx_${++stepState.i}`;
              fe.setAttribute('result', prevRes);
              flEl.appendChild(fe);
            }
          } else if ((f.t === 'cv' || f.t === 'dm' || f.t === 'tb' || f.t === 'gg' || f.t === 'gb') && SWF_SHARED && typeof SWF_SHARED.appendSurfaceFilterToSvgFilter === 'function') {
            prevRes = SWF_SHARED.appendSurfaceFilterToSvgFilter(this._doc, flEl, f, prevRes, stepState, fmtN);
          }
        }
      }

      if (hasCx) {
        const fe = this._doc.createElementNS(SVG_NS, 'feColorMatrix');
        fe.setAttribute('in', prevRes);
        fe.setAttribute('type', 'matrix');
        const vals = [
          cx.redMultiplier, 0, 0, 0, cx.redOffset / 255,
          0, cx.greenMultiplier, 0, 0, cx.greenOffset / 255,
          0, 0, cx.blueMultiplier, 0, cx.blueOffset / 255,
          0, 0, 0, cx.alphaMultiplier, cx.alphaOffset / 255,
        ];
        fe.setAttribute('values', vals.map(fmtN).join(' '));
        prevRes = `fx_${++stepState.i}`;
        fe.setAttribute('result', prevRes);
        flEl.appendChild(fe);
      }

      this._defsEl.appendChild(flEl);
      this._filterCache.set(key, { id: fid, el: flEl });
      return `url(#${fid})`;
    }

    _populateClipPathFromSvg(clipPathEl, sourceEl, rootTransformStr, skipRootTransform) {
      if (SWF_SHARED.populateClipPathFromSvg) {
        SWF_SHARED.populateClipPathFromSvg(clipPathEl, sourceEl, rootTransformStr, skipRootTransform);
      }
    }

    _buildShapeDisplayObject(charId) {
      const shDef = this._resolveShapeDef(charId);
      if (!shDef) return null;
      const shape = new AS3Shape(this);
      if (Array.isArray(shDef.bb) && shDef.bb.length === 4) {
        shape._localBBox = { x: shDef.bb[0], y: shDef.bb[1], w: shDef.bb[2], h: shDef.bb[3] };
      }
      if (this._doc) {
        const el = shape._ensureSvg(this._doc);
        const prims = Array.isArray(shDef.p) ? shDef.p : [];
        for (let i = 0; i < prims.length; i++) {
          const p = prims[i];
          const d = Array.isArray(p) ? (p[0] || '') : (p.d || '');
          const fill = Array.isArray(p) ? (p[1] || 'none') : (p.f || 'none');
          const stroke = Array.isArray(p) ? (p[2] || 'none') : (p.s || 'none');
          const sw = Array.isArray(p) ? (p[3] || 0) : (p.sw || 1);
          const fillRule = Array.isArray(p) ? 'evenodd' : (p.fr || '');
          const path = this._doc.createElementNS(SVG_NS, 'path');
          path.setAttribute('d', d);
          path.setAttribute('fill', fill);
          if (fillRule) path.setAttribute('fill-rule', fillRule);
          if (stroke && stroke !== 'none') {
            path.setAttribute('stroke', stroke);
            path.setAttribute('stroke-width', String(sw || 1));
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('stroke-linejoin', 'round');
          } else {
            path.setAttribute('stroke', 'none');
          }
          el.appendChild(path);
        }
        if (prims.length === 0 && typeof shDef.svg === 'string' && shDef.svg.trim()) {
          try {
            if (typeof DOMParser !== 'undefined') {
              const parsed = new DOMParser().parseFromString(
                `<svg xmlns="${SVG_NS}">${shDef.svg}</svg>`,
                'image/svg+xml'
              );
              const rootSvg = parsed && parsed.documentElement;
              if (rootSvg && !rootSvg.querySelector('parsererror')) {
                const nodes = Array.from(rootSvg.childNodes);
                for (let k = 0; k < nodes.length; k++) {
                  const imported = this._doc.importNode ? this._doc.importNode(nodes[k], true) : nodes[k].cloneNode(true);
                  el.appendChild(imported);
                }
              }
            }
          } catch (_) {}
        }
      }
      return shape;
    }

    _interpolateMorphPath(startD, endD, t) {
      const startStr = typeof startD === 'string' ? startD : '';
      const endStr = typeof endD === 'string' ? endD : '';
      const ratio = Number.isFinite(Number(t)) ? Math.max(0, Math.min(1, Number(t))) : 0;
      if (!endStr || ratio <= 0) return startStr;
      if (!startStr || ratio >= 1) return endStr;
      const tokRe = /[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
      const sTok = startStr.match(tokRe);
      const eTok = endStr.match(tokRe);
      if (!sTok || !eTok || sTok.length !== eTok.length) {
        return ratio < 0.5 ? startStr : endStr;
      }
      const out = new Array(sTok.length);
      for (let i = 0; i < sTok.length; i++) {
        const sIsCmd = /^[a-zA-Z]$/.test(sTok[i]);
        const eIsCmd = /^[a-zA-Z]$/.test(eTok[i]);
        if (sIsCmd || eIsCmd) {
          if (sTok[i] !== eTok[i]) return ratio < 0.5 ? startStr : endStr;
          out[i] = sTok[i];
          continue;
        }
        const sn = Number(sTok[i]);
        const en = Number(eTok[i]);
        if (Number.isFinite(sn) && Number.isFinite(en)) {
          const v = sn + (en - sn) * ratio;
          out[i] = Number.isFinite(v) ? String(Math.round(v * 100) / 100) : sTok[i];
        } else {
          out[i] = ratio < 0.5 ? sTok[i] : eTok[i];
        }
      }
      return out.join(' ');
    }

    _parseCssColorRgba(color) {
      if (typeof color !== 'string') return null;
      const s = color.trim().toLowerCase();
      if (!s || s === 'none') return null;
      if (s === 'transparent') return [0, 0, 0, 0];
      const NAMED = {
        black: [0, 0, 0, 1],
        white: [255, 255, 255, 1],
        red: [255, 0, 0, 1],
        green: [0, 128, 0, 1],
        blue: [0, 0, 255, 1],
        yellow: [255, 255, 0, 1],
        cyan: [0, 255, 255, 1],
        aqua: [0, 255, 255, 1],
        magenta: [255, 0, 255, 1],
        fuchsia: [255, 0, 255, 1],
        gray: [128, 128, 128, 1],
        grey: [128, 128, 128, 1],
        silver: [192, 192, 192, 1],
        orange: [255, 165, 0, 1],
        purple: [128, 0, 128, 1],
        pink: [255, 192, 203, 1],
        brown: [165, 42, 42, 1],
        navy: [0, 0, 128, 1],
        teal: [0, 128, 128, 1],
        lime: [0, 255, 0, 1],
        maroon: [128, 0, 0, 1],
        olive: [128, 128, 0, 1],
      };
      if (Object.prototype.hasOwnProperty.call(NAMED, s)) return NAMED[s];
      if (s[0] === '#') {
        const hex = s.slice(1);
        if (/^[0-9a-f]{3}$/.test(hex) || /^[0-9a-f]{4}$/.test(hex)) {
          const r = parseInt(hex[0] + hex[0], 16);
          const g = parseInt(hex[1] + hex[1], 16);
          const b = parseInt(hex[2] + hex[2], 16);
          const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
          return [r, g, b, a];
        }
        if (/^[0-9a-f]{6}$/.test(hex) || /^[0-9a-f]{8}$/.test(hex)) {
          const r = parseInt(hex.slice(0, 2), 16);
          const g = parseInt(hex.slice(2, 4), 16);
          const b = parseInt(hex.slice(4, 6), 16);
          const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
          return [r, g, b, a];
        }
        return null;
      }
      const m = /^rgba?\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)(?:\s*,\s*([+-]?\d*\.?\d+))?\s*\)$/.exec(s);
      if (m) {
        const r = clampNum(Number(m[1]), 0, 255);
        const g = clampNum(Number(m[2]), 0, 255);
        const b = clampNum(Number(m[3]), 0, 255);
        const a = m[4] !== undefined ? clampNum(Number(m[4]), 0, 1) : 1;
        return [r, g, b, a];
      }
      return null;
    }

    _interpolateHexColor(c1, c2, t) {
      const ratio = Number.isFinite(Number(t)) ? Math.max(0, Math.min(1, Number(t))) : 0;
      const rgba1 = this._parseCssColorRgba(c1);
      const rgba2 = this._parseCssColorRgba(c2);
      if (!rgba1 || !rgba2) {
        return ratio < 0.5 ? (c1 || 'none') : (c2 || 'none');
      }
      const r = Math.max(0, Math.min(255, Math.round(rgba1[0] + (rgba2[0] - rgba1[0]) * ratio)));
      const g = Math.max(0, Math.min(255, Math.round(rgba1[1] + (rgba2[1] - rgba1[1]) * ratio)));
      const b = Math.max(0, Math.min(255, Math.round(rgba1[2] + (rgba2[2] - rgba1[2]) * ratio)));
      const a = Math.max(0, Math.min(1, rgba1[3] + (rgba2[3] - rgba1[3]) * ratio));
      if (a < 0.999) {
        return `rgba(${r},${g},${b},${Math.round(a * 1000) / 1000})`;
      }
      return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
    }

    _applyPlacementMatrix(obj, m, prevMat) {
      if (!obj || !Array.isArray(m) || m.length !== 6) return prevMat || null;
      const a = Number.isFinite(Number(m[0])) ? Number(m[0]) : 1;
      const b = Number.isFinite(Number(m[1])) ? Number(m[1]) : 0;
      const c = Number.isFinite(Number(m[2])) ? Number(m[2]) : 0;
      const d = Number.isFinite(Number(m[3])) ? Number(m[3]) : 1;
      const tx = Number.isFinite(Number(m[4])) ? Number(m[4]) : 0;
      const ty = Number.isFinite(Number(m[5])) ? Number(m[5]) : 0;
      if (
        prevMat &&
        prevMat[0] === a && prevMat[1] === b &&
        prevMat[2] === c && prevMat[3] === d &&
        prevMat[4] === tx && prevMat[5] === ty
      ) {
        return prevMat;
      }
      if (obj.transform && AS3Matrix) {
        obj.transform.matrix = new AS3Matrix(a, b, c, d, tx, ty);
      } else {
        const sx = Math.hypot(a, b);
        const det = a * d - b * c;
        const sy = Math.hypot(c, d) * (det < 0 ? -1 : 1);
        obj._x = tx;
        obj._y = ty;
        obj._scaleX = sx;
        obj._scaleY = sy;
        obj._rotation = Math.atan2(b, a) * (180 / Math.PI);
        obj._transformDirty = true;
        if (typeof obj._markSubtreeDirty === 'function') obj._markSubtreeDirty();
      }
      return [a, b, c, d, tx, ty];
    }

    _buildMorphDisplayObject(charId, ratio) {
      const moDef = this.program.mo && this.program.mo[charId];
      if (!moDef) return null;
      const shape = new AS3Shape(this);
      if (Array.isArray(moDef.bb) && moDef.bb.length === 4) {
        shape._localBBox = { x: moDef.bb[0], y: moDef.bb[1], w: moDef.bb[2], h: moDef.bb[3] };
      }
      if (this._doc) {
        const el = shape._ensureSvg(this._doc);
        const path = this._doc.createElementNS(SVG_NS, 'path');
        path.setAttribute('stroke', moDef.st && moDef.st !== 'none' ? moDef.st : 'none');
        if (moDef.st && moDef.st !== 'none') path.setAttribute('stroke-width', String(moDef.sw || 1));
        el.appendChild(path);
        shape._morphPathEl = path;
        this._updateMorphDisplayObject(shape, moDef, ratio);
      }
      return shape;
    }

    _updateMorphDisplayObject(shape, moDef, ratio) {
      if (!shape || !shape._morphPathEl || !moDef) return;
      const t = Math.max(0, Math.min(1, Number(ratio || 0) / 65535));
      shape._morphPathEl.setAttribute('d', this._interpolateMorphPath(moDef.s, moDef.e, t));
      shape._morphPathEl.setAttribute('fill', this._interpolateHexColor(moDef.sf, moDef.ef, t));
    }

    _buildButtonStateContainer(records, stateMask) {
      const matching = [];
      for (let i = 0; i < records.length; i++) {
        if ((records[i].s & stateMask) !== 0) matching.push(records[i]);
      }
      if (matching.length === 0) return null;
      const container = new AS3Sprite(this);
      container.mouseChildren = false;
      for (let i = 0; i < matching.length; i++) {
        const rec = matching[i];
        let part = null;
        if (this.program.et && this.program.et[rec.c]) {
          part = new AS3TextField(this, this.program.et[rec.c]);
        } else if (this.program.sp && this.program.sp[rec.c]) {
          part = new AS3MovieClip(this, this.program.sp[rec.c]);
          part._syncTimeline();
        } else if (this._hasShapeDef(rec.c)) {
          part = this._buildShapeDisplayObject(rec.c);
        }
        if (!part) continue;
        if (Array.isArray(rec.m) && rec.m.length === 6) {
          this._applyPlacementMatrix(part, rec.m, null);
        }
        if (rec.a !== undefined && rec.a < 1) {
          part.alpha = rec.a;
        }
        if (Array.isArray(rec.cx) && rec.cx.length >= 8 && part.transform && AS3ColorTransform) {
          part.transform.colorTransform = new AS3ColorTransform(
            rec.cx[0] / 256,
            rec.cx[1] / 256,
            rec.cx[2] / 256,
            rec.cx[3] / 256,
            rec.cx[4],
            rec.cx[5],
            rec.cx[6],
            rec.cx[7]
          );
        }
        if (Array.isArray(rec.fl) && rec.fl.length > 0) {
          part.filters = rec.fl;
        }
        if (rec.bm && rec.bm > 1) {
          part.blendMode = rec.bm;
        }
        container.addChild(part);
      }
      return container;
    }

    _buildSimpleButtonFromDef(charId) {
      const def = this.program.bt && this.program.bt[charId];
      if (!def) return null;
      const recs = (def.r || []).slice().sort((a, b) => (a.d || 0) - (b.d || 0));
      const upState = this._buildButtonStateContainer(recs, 0x01);
      const overState = this._buildButtonStateContainer(recs, 0x02);
      const downState = this._buildButtonStateContainer(recs, 0x04);
      const hitTestState = this._buildButtonStateContainer(recs, 0x08)
        || upState
        || (recs.length > 0 ? this._buildButtonStateContainer([recs[0]], recs[0].s || 0x0f) : null);

      const symName = this.program.sym && this.program.sym[charId];
      const clsDesc = symName ? this._resolveClass(symName) : null;
      let btn = null;
      if (clsDesc) {
        btn = this._instantiateClass(clsDesc, []);
      }
      if (!btn || !(btn instanceof AS3SimpleButton)) {
        btn = new AS3SimpleButton(this, upState, overState, downState, hitTestState);
      } else {
        if (!btn.upState && upState) btn.upState = upState;
        if (!btn.overState && overState) btn.overState = overState;
        if (!btn.downState && downState) btn.downState = downState;
        if (!btn.hitTestState && hitTestState) btn.hitTestState = hitTestState;
      }
      if (def.snd) btn._buttonSounds = def.snd;
      return btn;
    }

    _playButtonSound(btn, slot) {
      const snd = btn && btn._buttonSounds && btn._buttonSounds[slot];
      if (!snd || !snd.id || !this._soundEngine) return;
      this._soundEngine.playTimelineEvent(snd);
    }

    _resolveTimelineFrameEntries(timelineDef, frame1Based) {
      if (!timelineDef || !Array.isArray(timelineDef.fr) || timelineDef.fr.length === 0) return [];
      const fr = timelineDef.fr;
      let idx = Math.max(0, Math.min(fr.length - 1, (frame1Based | 0) - 1));
      while (idx > 0 && fr[idx] === '=') idx--;
      return Array.isArray(fr[idx]) ? fr[idx] : [];
    }

    _syncTimelineFrame(parentContainer, timelineDef, frame1Based) {
      const frameEntries = this._resolveTimelineFrameEntries(timelineDef, frame1Based);
      if (!parentContainer._timelineByDepth) parentContainer._timelineByDepth = new Map();
      const byDepth = parentContainer._timelineByDepth;

      const nextByDepth = new Map();
      for (let i = 0; i < frameEntries.length; i++) {
        const item = frameEntries[i];
        if (item) nextByDepth.set(item.d !== undefined ? item.d : i, item);
      }

      // 1. Remove stale timeline depth entries (leaving script-added addChild children untouched)
      byDepth.forEach((slot, depth) => {
        const nextItem = nextByDepth.get(depth);
        const nextIsMask = Boolean(nextItem && nextItem.cd && nextItem.cd > depth);
        const nextGen = nextItem ? (nextItem.g || 0) : -1;
        if (
          !nextItem ||
          nextItem.c !== slot.charId ||
          Boolean(slot.clipDepth) !== nextIsMask ||
          nextGen !== (slot.placementGen || 0)
        ) {
          if (slot.child && slot.child.parent === parentContainer) {
            parentContainer.removeChild(slot.child);
          }
          if (slot.maskEl && slot.maskEl.parentNode) {
            slot.maskEl.parentNode.removeChild(slot.maskEl);
          }
          byDepth.delete(depth);
        }
      });

      // 2. Reconcile active timeline entries in ascending depth order with clipDepth SVG <clipPath> masking
      const activeMasks = [];
      for (let i = 0; i < frameEntries.length; i++) {
        const item = frameEntries[i];
        if (!item) continue;
        const depth = item.d !== undefined ? item.d : i;

        if (item.cd && item.cd > depth) {
          let slot = byDepth.get(depth);
          const nextRatio = item.r || 0;
          const isMorphMask = Boolean(this.program.mo && this.program.mo[item.c]);
          const matStr = Array.isArray(item.m) && item.m.length === 6
            ? `matrix(${item.m.map(fmtN).join(' ')})`
            : '';
          if (!slot && this._doc && this._defsEl) {
            const maskId = `${this._maskPrefix}e${this._mountEpoch}-${++this._maskSeq}`;
            const cp = this._doc.createElementNS(SVG_NS, 'clipPath');
            cp.setAttribute('id', maskId);
            cp.setAttribute('data-swf-vm-def', '1');
            cp.setAttribute('data-swf-vm-owner', this._defOwnerAttr);
            const maskShape = isMorphMask
              ? this._buildMorphDisplayObject(item.c, nextRatio)
              : this._buildShapeDisplayObject(item.c);
            if (maskShape && maskShape._svgEl) {
              this._populateClipPathFromSvg(cp, maskShape._svgEl, matStr, true);
            }
            this._defsEl.appendChild(cp);
            slot = {
              depth,
              charId: item.c,
              clipDepth: item.cd,
              maskId,
              maskEl: cp,
              maskShape,
              lastMatStr: matStr,
              lastRatio: nextRatio,
              placementGen: item.g || 0,
            };
            byDepth.set(depth, slot);
          } else if (slot && slot.maskEl && (slot.lastMatStr !== matStr || (isMorphMask && (slot.lastRatio || 0) !== nextRatio))) {
            slot.lastMatStr = matStr;
            slot.lastRatio = nextRatio;
            if (isMorphMask && slot.maskShape) {
              this._updateMorphDisplayObject(slot.maskShape, this.program.mo[item.c], nextRatio);
            }
            if (typeof slot.maskEl.replaceChildren === 'function') slot.maskEl.replaceChildren();
            else while (slot.maskEl.firstChild) slot.maskEl.removeChild(slot.maskEl.firstChild);
            if (slot.maskShape && slot.maskShape._svgEl) {
              this._populateClipPathFromSvg(slot.maskEl, slot.maskShape._svgEl, matStr, true);
            }
          }
          if (slot) activeMasks.push({ clipDepth: item.cd, maskId: slot.maskId });
          continue;
        }

        let maskId = null;
        for (let mi = activeMasks.length - 1; mi >= 0; mi--) {
          if (depth <= activeMasks[mi].clipDepth) {
            maskId = activeMasks[mi].maskId;
            break;
          }
        }

        let slot = byDepth.get(depth);
        let child = slot ? slot.child : null;
        if (!child) {
          if (this.program.et && this.program.et[item.c]) {
            child = new AS3TextField(this, this.program.et[item.c]);
          } else if (this.program.bt && this.program.bt[item.c]) {
            child = this._buildSimpleButtonFromDef(item.c);
          } else if (this.program.sp && this.program.sp[item.c]) {
            const symName = this.program.sym && this.program.sym[item.c];
            const clsDesc = symName ? this._resolveClass(symName) : null;
            if (clsDesc) {
              child = this._instantiateClass(clsDesc, []);
            } else {
              child = new AS3MovieClip(this, this.program.sp[item.c]);
              child._syncTimeline();
            }
          } else if (this._hasShapeDef(item.c)) {
            child = this._buildShapeDisplayObject(item.c);
          } else if (this.program.mo && this.program.mo[item.c]) {
            child = this._buildMorphDisplayObject(item.c, item.r || 0);
          }
          if (!child) continue;
          if (this.program.s9 && this.program.s9[item.c]) {
            child.scale9Grid = this.program.s9[item.c];
          }
          if (item.n) {
            child.name = item.n;
            parentContainer[item.n] = child;
          }
          parentContainer.addChild(child);
          slot = { depth, charId: item.c, child, lastRatio: item.r || 0, placementGen: item.g || 0 };
          byDepth.set(depth, slot);
        } else if (this.program.mo && this.program.mo[item.c] && slot.lastRatio !== (item.r || 0)) {
          slot.lastRatio = item.r || 0;
          this._updateMorphDisplayObject(child, this.program.mo[item.c], slot.lastRatio);
        }

        if (Array.isArray(item.m) && item.m.length === 6) {
          slot.lastMat = this._applyPlacementMatrix(child, item.m, slot.lastMat);
        }
        if (item.a !== undefined && child.alpha !== item.a) child.alpha = item.a;
        if (item.bm && item.bm > 1 && child.blendMode !== item.bm) child.blendMode = item.bm;
        if (item.vis === 0 && child.visible !== false) child.visible = false;
        if (Array.isArray(item.fl) && item.fl.length > 0) {
          const flKey = JSON.stringify(item.fl);
          if (slot.lastFlKey !== flKey) {
            slot.lastFlKey = flKey;
            slot.hadFl = true;
            child.filters = item.fl;
          }
        } else if (slot.hadFl) {
          slot.hadFl = false;
          slot.lastFlKey = '';
          child.filters = [];
        }
        if (Array.isArray(item.cx) && item.cx.length >= 8) {
          const prevCx = slot.lastCx;
          let cxChanged = !prevCx;
          if (prevCx) {
            for (let ci = 0; ci < 8; ci++) {
              if (prevCx[ci] !== item.cx[ci]) { cxChanged = true; break; }
            }
          }
          if (cxChanged) {
            slot.lastCx = item.cx.slice(0, 8);
            slot.hadCx = true;
            child.transform.colorTransform = new AS3ColorTransform(
              item.cx[0] / 256, item.cx[1] / 256, item.cx[2] / 256, item.cx[3] / 256,
              item.cx[4], item.cx[5], item.cx[6], item.cx[7]
            );
          }
        } else if (slot.hadCx) {
          slot.hadCx = false;
          slot.lastCx = null;
          child.transform.colorTransform = new AS3ColorTransform();
        }

        child._timelineClipPathId = maskId;
        if (!child._mask && this._doc && child._lastAppliedTlMaskId !== maskId) {
          const el = child._ensureSvg(this._doc);
          if (el) {
            if (maskId) el.setAttribute('clip-path', `url(#${maskId})`);
            else el.removeAttribute('clip-path');
            child._lastAppliedTlMaskId = maskId;
          }
        }
      }

      // Trigger timeline StartSound (15), StartSound2 (89), and stitched SoundStream events on frame entry
      if (this._soundEngine && timelineDef && Array.isArray(timelineDef.sf) && timelineDef.sf.length > 0) {
        const resolveClassSoundId = (clsName) => {
          const desc = this._resolveClass(clsName);
          if (desc && desc.symbolCharId) return desc.symbolCharId;
          const symMap = this.program && this.program.sym;
          if (symMap && clsName) {
            const norm = String(clsName).replace(/::|:/g, '.');
            const keys = Object.keys(symMap);
            for (let k = 0; k < keys.length; k++) {
              const name = symMap[keys[k]];
              if (name === clsName || String(name).replace(/::|:/g, '.') === norm) {
                return Number(keys[k]) || 0;
              }
            }
          }
          return 0;
        };
        for (let i = 0; i < timelineDef.sf.length; i++) {
          const ev = timelineDef.sf[i];
          if (ev && ev.f === frame1Based) {
            this._soundEngine.playTimelineEvent(ev, resolveClassSoundId);
          }
        }
      }
    }

    _populateTimelineFrame(parentContainer, frameEntries) {
      this._syncTimelineFrame(parentContainer, { fr: [frameEntries || []] }, 1);
    }

    // -------------------------------------------------------------------------
    // 7. Lifecycle: mount / step / reset / destroy
    // -------------------------------------------------------------------------
    mount(container, stageSvg) {
      this._container = container || this._container;
      this._stageSvg = stageSvg || this._stageSvg;
      if (!this._doc && this._stageSvg) this._doc = this._stageSvg.ownerDocument;
      const doc = this._doc;

      if (this._stageSvg) {
        this._stageSvg.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);
        this._mountSharedDefs(doc, this._stageSvg);
      }

      if (doc && this._container) {
        while (this._container.firstChild) this._container.removeChild(this._container.firstChild);
        const bgRect = doc.createElementNS(SVG_NS, 'rect');
        bgRect.setAttribute('id', 'avm2-stage-bg');
        bgRect.setAttribute('x', '0');
        bgRect.setAttribute('y', '0');
        bgRect.setAttribute('width', String(this.width));
        bgRect.setAttribute('height', String(this.height));
        bgRect.setAttribute('fill', this.bgColor);
        this._container.appendChild(bgRect);

        const clipWrap = doc.createElementNS(SVG_NS, 'g');
        clipWrap.setAttribute('id', 'avm2-stage-clip-root');
        clipWrap.setAttribute('clip-path', `url(#${this._stageClipId})`);

        this._rootGroup = doc.createElementNS(SVG_NS, 'g');
        this._rootGroup.setAttribute('id', 'avm2-root');
        if (this._rootGroup.style) this._rootGroup.style.isolation = 'isolate';
        else if (typeof this._rootGroup.setAttribute === 'function') this._rootGroup.setAttribute('style', 'isolation:isolate');
        clipWrap.appendChild(this._rootGroup);
        this._container.appendChild(clipWrap);
      }

      this._resetTickBudget(BOOT_TIME_BUDGET_MS);
      this._inTickBudget = true;
      try {
        this.loaderInfo = new AS3LoaderInfo(this);
        this._loaderCompleteDispatched = false;
        this.stage = new AS3Stage(this, this.width, this.height, this.fps);
        if (this._rootGroup) this.stage._svgEl = this._rootGroup;
        this.setQuality(this._quality);

        // Parse & execute DoABC scripts
        this._loadAbcBlocks();

        // Grant fresh cold-boot budget after heavy ABC parsing for DocumentClass construction
        this._resetTickBudget(BOOT_TIME_BUDGET_MS);

        // Instantiate Document Class (SymbolClass charId === 0) or fallback root MovieClip
        let docInst = null;
        if (this.program.dc) {
          const dcDesc = this._resolveClass(this.program.dc);
          if (dcDesc) {
            docInst = this._instantiateClass(dcDesc, []);
          }
        }
        if (!docInst) {
          docInst = new AS3MovieClip(this, { fc: this.program.fc || 1, l: this.program.l || [], fr: this.program.fr || [], sf: this.program.sf || [] });
          docInst._syncTimeline();
        }

        this.rootDoc = docInst;
        this.rootClip = docInst;
        this.rootClip._totalframes = docInst.totalFrames || this.program.fc || 1;
        if (docInst.parent !== this.stage) this.stage.addChild(docInst);

        if (doc) this.stage._syncSvg(doc);

        // Register active AVM2 runtime for shared console debug inspection
        if (!global.__SWF_DEBUG_STATE__) {
          global.__SWF_DEBUG_STATE__ = { importSummary: { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] }, activeRuntime: null };
        }
        global.__SWF_DEBUG_STATE__.activeRuntime = this;

        // Register independently on Universal Media Input Bus (zero duplicate window listeners!)
        this._bindUniversalInputSink();
        this._mounted = true;
        return this;
      } finally {
        this._inTickBudget = false;
      }
    }

    getDebugReport() {
      const root = this.rootDoc;
      return {
        runtime: 'avm2',
        runtimeSnapshot: {
          swfVer: this.program && this.program.swfVer ? this.program.swfVer : 9,
          fps: this.fps || 24,
          documentClass: (this.program && this.program.dc) || '',
          rootFrame: root ? (root.currentFrame || 1) : 0,
          totalFrames: root ? (root.totalFrames || 1) : 0,
          playing: root ? Boolean(root._playing) : false,
          tickCount: this._tickCount || 0,
          elapsedMs: Math.round(this._elapsedMs || 0),
          activeTimers: this._timers ? this._timers.size : 0,
          activeIntervals: this._intervals ? this._intervals.size : 0,
          stageChildren: this.stage && this.stage._children ? this.stage._children.length : 0,
          rootChildren: root && root._children ? root._children.length : 0,
          warnings: this._warnings ? this._warnings.slice(-20) : [],
          recentTraces: this._traces ? this._traces.slice(-20) : [],
          budgetHits: this._budgetHits || 0,
          irCompiledMethods: this._irCompiledCount || 0,
          jitCompiledMethods: this._jitCompiledCount || 0,
          jitCalls: this._jitCalls || 0,
          irCalls: this._irCalls || 0,
        },
      };
    }

    _bindUniversalInputSink() {
      if (this._gestureUnregister) {
        try { this._gestureUnregister(); } catch (_) {}
        this._gestureUnregister = null;
      }
      if (this._standaloneCleanup) {
        try { this._standaloneCleanup(); } catch (_) {}
        this._standaloneCleanup = null;
      }

      const gestures =
        (this.engine && this.engine.gestures) ||
        (typeof window !== 'undefined' ? window.__astGestures : null);

      if (gestures && typeof gestures.registerMediaInputSink === 'function') {
        const sinkId = `avm2-runtime-${++this._instanceSeq}`;
        gestures.registerMediaInputSink(sinkId, {
          exclusiveKeyboard: true,
          exclusivePointer: true,
          onInput: (payload) => {
            if (!payload || !payload.channel) return false;
            const orig = payload.originalEvent || {};
            const handled = this.handleUniversalMediaInput({
              kind: payload.channel,
              key: payload.key !== undefined ? payload.key : orig.key,
              code: payload.code !== undefined ? payload.code : orig.code,
              keyCode: payload.keyCode !== undefined ? payload.keyCode : orig.keyCode,
              ctrlKey: Boolean(orig.ctrlKey),
              shiftKey: Boolean(orig.shiftKey),
              altKey: Boolean(orig.altKey),
              stageX: payload.svgPt && Number.isFinite(payload.svgPt.x) ? payload.svgPt.x : undefined,
              stageY: payload.svgPt && Number.isFinite(payload.svgPt.y) ? payload.svgPt.y : undefined,
              deltaY: payload.deltaY !== undefined ? payload.deltaY : orig.deltaY,
            });
            return handled ? { consumed: true, exclusive: payload.channel === 'key-down' || payload.channel === 'key-up' } : false;
          },
        });
        this._gestureUnregister = () => {
          if (typeof gestures.unregisterMediaInputSink === 'function') {
            gestures.unregisterMediaInputSink(sinkId);
          }
        };
        return;
      }

      // Standalone / headless fallback when mounted without site-gestures.js
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onKeyDown = (e) => {
          this.handleUniversalMediaInput({
            kind: 'key-down',
            key: e.key,
            code: e.code,
            keyCode: e.keyCode || decodeKeyCode(e.key, e.code),
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
          });
        };
        const onKeyUp = (e) => {
          this.handleUniversalMediaInput({
            kind: 'key-up',
            key: e.key,
            code: e.code,
            keyCode: e.keyCode || decodeKeyCode(e.key, e.code),
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
          });
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        this._standaloneCleanup = () => {
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
        };
      }
    }

    _hitTestOwnGraphics(node, sx, sy) {
      if (!node || !node.graphics || !node.graphics._bbox) return false;
      const b = node.graphics._bbox;
      if (b.w <= 0 && b.h <= 0) return false;
      const gt = node._writeGlobalTransformInto(_as3GtScratch);
      const x1 = gt.x + b.x * gt.sx;
      const y1 = gt.y + b.y * gt.sy;
      const x2 = x1 + b.w * gt.sx;
      const y2 = y1 + b.h * gt.sy;
      const rx = x1 < x2 ? x1 : x2;
      const ry = y1 < y2 ? y1 : y2;
      const rw = x2 >= x1 ? x2 - x1 : x1 - x2;
      const rh = y2 >= y1 ? y2 - y1 : y1 - y2;
      return sx >= rx && sx < rx + rw && sy >= ry && sy < ry + rh;
    }

    _hasVisibleContentAt(node, sx, sy) {
      if (!node || !node._visible) return false;
      if (node instanceof AS3SimpleButton) {
        return Boolean(node.enabled && node.hitTestPoint(sx, sy));
      }
      if (node instanceof AS3TextField || node instanceof AS3Bitmap || node instanceof AS3Shape) {
        return typeof node.hitTestPoint === 'function' && node.hitTestPoint(sx, sy);
      }
      if (node.hitArea && typeof node.hitArea.hitTestPoint === 'function' && node.hitArea.hitTestPoint(sx, sy)) {
        return true;
      }
      if (this._hitTestOwnGraphics(node, sx, sy)) return true;
      if (node._children) {
        for (let i = node._children.length - 1; i >= 0; i--) {
          if (this._hasVisibleContentAt(node._children[i], sx, sy)) return true;
        }
      }
      return false;
    }

    _hitTestDeepest(node, sx, sy) {
      if (!node || !node._visible) return null;
      if (node instanceof AS3SimpleButton) {
        return node.enabled && node.hitTestPoint(sx, sy) ? node : null;
      }
      if (node._children) {
        if (node.mouseChildren !== false) {
          for (let i = node._children.length - 1; i >= 0; i--) {
            const hit = this._hitTestDeepest(node._children[i], sx, sy);
            if (hit) return hit;
          }
        }
        if (node._isStage) return node;
        if (node.mouseEnabled === false) return null;
        if (node.hitArea && typeof node.hitArea.hitTestPoint === 'function' && node.hitArea.hitTestPoint(sx, sy)) {
          return node;
        }
        if (this._hitTestOwnGraphics(node, sx, sy)) {
          return node;
        }
        if (node.mouseChildren === false) {
          for (let i = node._children.length - 1; i >= 0; i--) {
            if (this._hasVisibleContentAt(node._children[i], sx, sy)) return node;
          }
        } else {
          for (let i = node._children.length - 1; i >= 0; i--) {
            const ch = node._children[i];
            if (!ch || !ch._visible) continue;
            if (ch instanceof AS3Shape && typeof ch.hitTestPoint === 'function' && ch.hitTestPoint(sx, sy)) {
              return node;
            }
          }
        }
        return null;
      }
      if (node._isStage) return node;
      const shapeHasMouseListener =
        node instanceof AS3Shape &&
        node._astListeners &&
        (node._astListeners.has('click') ||
          node._astListeners.has('mouseDown') ||
          node._astListeners.has('mouseUp') ||
          node._astListeners.has('mouseOver') ||
          node._astListeners.has('mouseOut') ||
          node._astListeners.has('rollOver') ||
          node._astListeners.has('rollOut'));
      if (
        (node.mouseEnabled !== false || shapeHasMouseListener) &&
        typeof node.hitTestPoint === 'function' &&
        node.hitTestPoint(sx, sy)
      ) {
        return node;
      }
      return null;
    }

    _stageToParentLocal(parent, sx, sy) {
      if (!parent || parent._isStage) return { x: sx, y: sy };
      const chain = [];
      let cur = parent;
      while (cur && !cur._isStage) {
        chain.push(cur);
        cur = cur.parent;
      }
      // Compose world matrix M = M_top * ... * M_parent
      let a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0;
      for (let i = chain.length - 1; i >= 0; i--) {
        const node = chain[i];
        const lm = node.transform && node.transform.matrix;
        let la, lb, lc, ld, ltx, lty;
        if (lm) {
          la = lm.a; lb = lm.b; lc = lm.c; ld = lm.d; ltx = lm.tx; lty = lm.ty;
        } else {
          const rad = ((node._rotation || 0) * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const scaleX = node._scaleX !== undefined ? node._scaleX : 1;
          const scaleY = node._scaleY !== undefined ? node._scaleY : 1;
          la = cos * scaleX;
          lb = sin * scaleX;
          lc = -sin * scaleY;
          ld = cos * scaleY;
          ltx = node._x || 0;
          lty = node._y || 0;
        }
        const na = a * la + c * lb;
        const nb = b * la + d * lb;
        const nc = a * lc + c * ld;
        const nd = b * lc + d * ld;
        const ntx = a * ltx + c * lty + tx;
        const nty = b * ltx + d * lty + ty;
        a = na; b = nb; c = nc; d = nd; tx = ntx; ty = nty;
      }
      const det = a * d - b * c;
      if (!Number.isFinite(det) || Math.abs(det) <= 1e-9) {
        return { x: sx - tx, y: sy - ty };
      }
      const dx = sx - tx;
      const dy = sy - ty;
      return {
        x: (d * dx - c * dy) / det,
        y: (-b * dx + a * dy) / det,
      };
    }

    handleUniversalMediaInput(ev) {
      if (!this._mounted || !this.stage || !ev) return false;
      this._resetTickBudget();
      this._inTickBudget = true;
      const isInputTextField = (tf) => Boolean(tf && (tf.type === 'input' || tf._type === 'input'));
      try {
        if (ev.kind === 'release-all') {
          this.releaseAllInputs();
          return true;
        }

        if (ev.kind === 'key-down' || ev.kind === 'key-up') {
          const prevFrame = this.rootDoc ? this.rootDoc.currentFrame : 1;
          const prevPlaying = this.rootDoc ? Boolean(this.rootDoc._playing) : false;
          const kc = Number(ev.keyCode) || decodeKeyCode(ev.key, ev.code);
          const ch = typeof ev.key === 'string' && ev.key.length === 1 ? ev.key.charCodeAt(0) : 0;
          if (ev.kind === 'key-down') {
            this._keysDown.add(kc);
            if (isInputTextField(this.stage.focus) && typeof this.stage.focus._handleCharInput === 'function') {
              this.stage.focus._handleCharInput(ev.key);
            }
          } else {
            this._keysDown.delete(kc);
          }
          const kbEv = new AS3KeyboardEvent(
            ev.kind === 'key-down' ? AS3KeyboardEvent.KEY_DOWN : AS3KeyboardEvent.KEY_UP,
            true,
            false,
            ch,
            kc
          );
          kbEv.ctrlKey = Boolean(ev.ctrlKey);
          kbEv.shiftKey = Boolean(ev.shiftKey);
          kbEv.altKey = Boolean(ev.altKey);
          const target = this.stage.focus || this.stage;
          target.dispatchEvent(kbEv);
          if (this._doc) this.stage._syncSvg(this._doc);
          if (this.rootDoc && ((this.rootDoc.currentFrame !== prevFrame) || (!prevPlaying && this.rootDoc._playing))) {
            if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
              this.engine.play();
            }
          }
          return true;
        }

        if (ev.kind === 'pointer-move' || ev.kind === 'pointer-down' || ev.kind === 'pointer-up' || ev.kind === 'wheel') {
          const prevFrame = this.rootDoc ? this.rootDoc.currentFrame : 1;
          const prevPlaying = this.rootDoc ? Boolean(this.rootDoc._playing) : false;
          if (Number.isFinite(ev.stageX)) this._mouseX = ev.stageX;
          if (Number.isFinite(ev.stageY)) this._mouseY = ev.stageY;

          if (this._dragTarget && ev.kind === 'pointer-move') {
            const localPt = this._stageToParentLocal(this._dragTarget.parent, this._mouseX, this._mouseY);
            if (Number.isFinite(localPt.x)) this._dragTarget.x = localPt.x;
            if (Number.isFinite(localPt.y)) this._dragTarget.y = localPt.y;
          }

          const target = this._hitTestDeepest(this.stage, this._mouseX, this._mouseY) || this.stage;
          const g = target._getGlobalPosition ? target._getGlobalPosition() : { x: 0, y: 0 };
          const lx = this._mouseX - g.x;
          const ly = this._mouseY - g.y;

          try {
            if (ev.kind === 'pointer-down') {
              this._pressedTarget = target;
              if (target instanceof AS3SimpleButton && target.enabled) {
                target._state = 'down';
                this._playButtonSound(target, 'down');
              }
              if (target instanceof AS3TextField && isInputTextField(target)) {
                this.stage.focus = target;
              } else if (this.stage.focus) {
                this.stage.focus = null;
              }
              target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_DOWN, true, false, lx, ly, this._mouseX, this._mouseY));
            } else if (ev.kind === 'pointer-up') {
              const pressed = this._pressedTarget;
              this._pressedTarget = null;
              if (pressed instanceof AS3SimpleButton) {
                const overPressed = pressed === target || (pressed.enabled && pressed.hitTestPoint(this._mouseX, this._mouseY));
                pressed._state = overPressed ? 'over' : 'up';
                if (overPressed) this._playButtonSound(pressed, 'up');
              }
              target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_UP, true, false, lx, ly, this._mouseX, this._mouseY));
              let clickTarget = target;
              if (pressed && pressed !== target && pressed instanceof AS3SimpleButton && pressed.enabled && pressed.hitTestPoint(this._mouseX, this._mouseY)) {
                clickTarget = pressed;
              }
              clickTarget.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.CLICK, true, false, lx, ly, this._mouseX, this._mouseY));
            } else if (ev.kind === 'pointer-move') {
              const prevHover = this._hoverTarget;
              if (prevHover && prevHover !== target && prevHover instanceof AS3SimpleButton) {
                prevHover._state = 'up';
                if (this._pressedTarget !== prevHover) this._playButtonSound(prevHover, 'out');
              }
              this._hoverTarget = target;
              if (target instanceof AS3SimpleButton && target.enabled) {
                target._state = this._pressedTarget === target ? 'down' : 'over';
                if (prevHover !== target && this._pressedTarget !== target) {
                  this._playButtonSound(target, 'over');
                }
              }
              target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_MOVE, true, false, lx, ly, this._mouseX, this._mouseY));
            } else if (ev.kind === 'wheel') {
              target.dispatchEvent(new AS3MouseEvent(AS3MouseEvent.MOUSE_WHEEL, true, false, lx, ly, this._mouseX, this._mouseY, ev.deltaY || 0));
            }
          } catch (err) {
            this._recordRtError(err);
          }
          if (this._doc) this.stage._syncSvg(this._doc);
          if (this.rootDoc && ((this.rootDoc.currentFrame !== prevFrame) || (!prevPlaying && this.rootDoc._playing))) {
            if (this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
              this.engine.play();
            }
          }
          return true;
        }

        return false;
      } finally {
        this._inTickBudget = false;
      }
    }

    handleForwardedKeyEvent(kind, payload) {
      return this.handleUniversalMediaInput({
        kind: kind === 'keyup' ? 'key-up' : 'key-down',
        key: payload && payload.key,
        code: payload && payload.code,
        keyCode: payload && payload.keyCode,
        shiftKey: Boolean(payload && payload.shiftKey),
        ctrlKey: Boolean(payload && payload.ctrlKey),
        altKey: Boolean(payload && payload.altKey),
      });
    }

    releaseAllInputs() {
      const held = Array.from(this._keysDown);
      this._keysDown.clear();
      if (!this.stage) return;
      for (let i = 0; i < held.length; i++) {
        this.stage.dispatchEvent(new AS3KeyboardEvent(AS3KeyboardEvent.KEY_UP, true, false, 0, held[i]));
      }
    }

    _dispatchLifecycleEvent(eventType, targets) {
      if (!targets || targets.size === 0) return;
      const buf = this._efDispatchBuf || (this._efDispatchBuf = []);
      buf.length = 0;
      targets.forEach((obj) => {
        if (obj) buf.push(obj);
      });
      const len = buf.length;
      for (let i = 0; i < len; i++) {
        const obj = buf[i];
        buf[i] = null;
        if (!obj) continue;
        if (typeof obj.hasEventListener === 'function' && obj.hasEventListener(eventType)) {
          obj.dispatchEvent(new AS3Event(eventType, false));
        } else {
          targets.delete(obj);
        }
      }
      buf.length = 0;
    }

    _dispatchAllEnterFrame() {
      this._dispatchLifecycleEvent(AS3Event.ENTER_FRAME, this._enterFrameTargets);
    }

    step(dtSec) {
      if (!this._mounted || !this.stage) return;
      const safeDt = clampNum(dtSec, 0, 0.1);
      const dtMs = safeDt * 1000;
      this._elapsedMs += dtMs;
      this._resetTickBudget();
      this._inTickBudget = true;
      try {
        // Update active Timers
        if (this._timers.size > 0) {
          this._timers.forEach((tmr) => {
            if (tmr && tmr.running) {
              try { tmr._step(dtMs); } catch (err) {
                this._recordRtError(err);
              }
            }
          });
        }

        // Update setTimeout / setInterval
        if (this._intervals.size > 0) {
          this._intervals.forEach((item, id) => {
            item.acc += dtMs;
            if (item.acc >= item.delay) {
              item.acc -= item.delay;
              if (item.once) this._intervals.delete(id);
              try { item.fn(); } catch (_) {}
            }
          });
        }

        if (this._soundEngine && typeof this._soundEngine.step === 'function') {
          this._soundEngine.step(safeDt * 1000);
        }

        const framePeriod = 1 / Math.max(1, Math.min(60, this.fps || 24));
        this._frameAccSec += safeDt;
        let steps = 0;
        while (this._frameAccSec >= framePeriod - 1e-6 && steps < 4) {
          this._frameAccSec -= framePeriod;
          this._tickCount++;
          steps++;
          const rtT0 = this._nowMs();
          try {
            // Lightspark/Flash Player two-phase frame pipeline:
            // 1. Advance timelines & construct placed children
            if (this.rootDoc && typeof this.rootDoc._advanceTimelineOnly === 'function') {
              this.rootDoc._advanceTimelineOnly();
            } else if (this.rootDoc && typeof this.rootDoc._stepTimeline === 'function') {
              this.rootDoc._stepTimeline();
            }
            // 2. Dispatch Event.FRAME_CONSTRUCTED before frame scripts run
            this._dispatchLifecycleEvent(AS3Event.FRAME_CONSTRUCTED, this._frameConstructedTargets);
            // 3. Execute pending timeline frame scripts
            if (this.rootDoc && typeof this.rootDoc._runPendingFrameScripts === 'function') {
              this.rootDoc._runPendingFrameScripts();
            }
            // 4. Fire root LoaderInfo PROGRESS + INIT + COMPLETE once Frame 1 scripts have registered listeners
            if (!this._loaderCompleteDispatched && this.loaderInfo) {
              this._loaderCompleteDispatched = true;
              try {
                this.loaderInfo.dispatchEvent(new AS3ProgressEvent(
                  AS3ProgressEvent.PROGRESS, false, false, this.loaderInfo.bytesLoaded, this.loaderInfo.bytesTotal
                ));
                this.loaderInfo.dispatchEvent(new AS3Event(AS3Event.INIT, false));
                this.loaderInfo.dispatchEvent(new AS3Event(AS3Event.COMPLETE, false));
              } catch (err) {
                this._recordRtError(err, 'loaderInfo COMPLETE dispatch error: ');
              }
            }
            // 5. Dispatch Event.ENTER_FRAME
            this._dispatchAllEnterFrame();
            // 6. Dispatch Event.EXIT_FRAME
            this._dispatchLifecycleEvent(AS3Event.EXIT_FRAME, this._exitFrameTargets);
            // 7. If stage.invalidate() was requested, broadcast Event.RENDER to all listeners
            if (this.stage && this.stage._invalidated) {
              this.stage._invalidated = false;
              if (this._renderTargets && this._renderTargets.size > 0) {
                this._dispatchLifecycleEvent(AS3Event.RENDER, this._renderTargets);
              } else {
                this.stage.dispatchEvent(new AS3Event(AS3Event.RENDER, false));
              }
            }
          } catch (err) {
            this._recordRtError(err);
          }
          const isLastExpectedStep = steps >= 4 || (this._frameAccSec < framePeriod - 1e-6);
          if (isLastExpectedStep && this._doc && this.stage._subtreeDirty) {
            this.stage._syncSvg(this._doc);
          }
          this._recordRtFrameTiming(this._nowMs() - rtT0);
        }

        if (this._doc && this.stage._subtreeDirty) {
          this.stage._syncSvg(this._doc);
        }
        if (steps > 0 || (!this._rtVerdictSent && this._elapsedMs >= 1800)) {
          this._maybeEmitRuntimeVerdict();
        }
      } finally {
        this._inTickBudget = false;
      }
    }

    /**
     * Executes exactly one AS3 SWF frame step synchronously (for deterministic tests & corpus benchmarks).
     */
    stepOneSwfFrame() {
      if (!this._mounted) return;
      const framePeriod = 1 / Math.max(1, Math.min(60, this.fps || 24));
      this.step(framePeriod);
    }

    _countVisibleStageNodes() {
      if (this._rootGroup && typeof this._rootGroup.querySelectorAll === 'function') {
        try {
          const leaves = this._rootGroup.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text, image, use');
          let visible = 0;
          for (let i = 0; i < leaves.length; i++) {
            const el = leaves[i];
            if (typeof el.getAttribute === 'function') {
              const disp = el.getAttribute('display');
              const vis = el.getAttribute('visibility');
              const op = el.getAttribute('opacity');
              if (disp === 'none' || vis === 'hidden' || op === '0') continue;
            }
            visible++;
            if (visible >= 12) return visible;
          }
          return visible;
        } catch (_) {}
      }
      // Headless / minimal DOM fallback: count display tree descendants
      let count = 0;
      const walk = (node) => {
        if (!node || count >= 12) return;
        if (node._graphics && node._graphics._cmds && node._graphics._cmds.length > 0) count++;
        if (node._text) count++;
        if (node._shapeId) count++;
        if (Array.isArray(node._children)) {
          for (let i = 0; i < node._children.length; i++) walk(node._children[i]);
        }
      };
      walk(this.stage);
      return count;
    }

    getRuntimeHealthReport() {
      const visibleNodes = this._countVisibleStageNodes();
      const unhandledOpcodes = Array.from(this._rtUnhandledOpcodes);
      const missingApis = Array.from(this._rtMissingApis);
      const externalCalls = Array.from(this._rtExternalCalls);
      const runtimeErrors = Array.from(this._rtErrors);
      const totalFrames = (this.rootDoc && this.rootDoc.totalFrames) || 1;
      const curFrame = (this.rootDoc && this.rootDoc.currentFrame) || 1;
      const stalledPreloader = totalFrames > 2 && curFrame <= 2 && visibleNodes <= 2 && (this._tickCount >= 24 || this._elapsedMs >= 1800);

      const reasons = [];
      let verdict = 'playable';

      if (visibleNodes === 0 && (this._tickCount >= 18 || this._elapsedMs >= 1500)) {
        verdict = 'cannot-play';
        reasons.push('Blank stage: 0 visible vector shapes rendered after AS3 startup.');
      }
      if (stalledPreloader) {
        verdict = 'cannot-play';
        reasons.push(`Stalled on preloader frame ${curFrame}/${totalFrames} with almost no stage geometry.`);
      }
      if (missingApis.length > 0) {
        if (visibleNodes <= 2 || missingApis.some((a) => a.includes('Stage3D') || a.includes('NetStream') || a.includes('Shader'))) {
          verdict = 'cannot-play';
        } else if (verdict === 'playable') {
          verdict = 'degraded';
        }
        reasons.push(`Unsupported AS3 Flash API(s): ${missingApis.slice(0, 4).join(', ')}`);
      }
      if (externalCalls.length > 0) {
        const preview = externalCalls.slice(0, 3).join(', ');
        if (visibleNodes <= 2 || stalledPreloader) {
          verdict = 'cannot-play';
          reasons.push(`Blocked offline external dependency: ${preview}`);
        } else {
          if (verdict === 'playable') verdict = 'degraded';
          reasons.push(`External AS3 call ignored offline: ${preview}`);
        }
      }
      if (unhandledOpcodes.length >= 2 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`Unsupported AVM2 opcodes (${unhandledOpcodes.slice(0, 6).join(', ')}) prevented rendering.`);
      } else if (unhandledOpcodes.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Encountered ${unhandledOpcodes.length} unsupported AVM2 opcode(s): ${unhandledOpcodes.slice(0, 5).join(', ')}`);
      }
      if (runtimeErrors.length >= 2 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`AS3 startup/runtime failure: ${runtimeErrors[0]}`);
      } else if (runtimeErrors.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`AS3 runtime warning: ${runtimeErrors[0]}`);
      }

      const svgNodeCount = this._countTotalSvgNodes();
      this._rtLastSvgNodes = svgNodeCount;
      if (svgNodeCount > this._rtPeakSvgNodes) this._rtPeakSvgNodes = svgNodeCount;
      const peakSvgNodes = this._rtPeakSvgNodes;

      const sampleCount = Math.min(this._rtFrameMsBuf.length, Math.max(0, this._rtFrameBufCount | 0));
      let avgFrameMs = 0;
      let p95FrameMs = 0;
      if (sampleCount > 0) {
        let sum = 0;
        const sorted = [];
        for (let i = 0; i < sampleCount; i++) {
          const v = this._rtFrameMsBuf[i];
          if (Number.isFinite(v) && v >= 0) {
            sum += v;
            sorted.push(v);
          }
        }
        if (sorted.length > 0) {
          sorted.sort((a, b) => a - b);
          avgFrameMs = Math.round((sum / sorted.length) * 100) / 100;
          const p95Idx = Math.max(0, Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1));
          p95FrameMs = Math.round(sorted[p95Idx] * 100) / 100;
        }
      }
      if (sampleCount >= 12 && p95FrameMs > 33) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Heavy frame time (p95 ${p95FrameMs.toFixed(1)}ms > 33ms budget).`);
      }
      if (peakSvgNodes > 2500) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`High SVG DOM complexity (${peakSvgNodes} peak SVG nodes).`);
      }

      return {
        vm: 'avm2',
        verdict,
        reasons,
        framesElapsed: this._tickCount || 0,
        visibleNodes,
        svgNodeCount,
        peakSvgNodes,
        avgFrameMs,
        p95FrameMs,
        unhandledOpcodes,
        missingApis,
        externalCalls,
        runtimeErrors,
        scriptThrottled: (this._budgetHits || 0) >= 8,
        stalledPreloader,
        checkedAt: Date.now(),
      };
    }

    _maybeEmitRuntimeVerdict(forceCheck = false) {
      if (!forceCheck && this._tickCount < 24 && this._elapsedMs < 1800) return;
      const faultSig =
        this._rtUnhandledOpcodes.size +
        this._rtMissingApis.size +
        this._rtExternalCalls.size +
        this._rtErrors.size +
        ((this._budgetHits || 0) >= 8 ? 1 : 0);
      if (!forceCheck && this._rtVerdictSent) {
        if (this._rtLastSeverity >= 3) return;
        if (faultSig === this._rtLastFaultCount && (this._elapsedMs - this._lastVerdictCheckMs) < 3000) {
          return;
        }
      }
      this._lastVerdictCheckMs = this._elapsedMs;
      this._rtLastFaultCount = faultSig;
      const report = this.getRuntimeHealthReport();
      const severity = report.verdict === 'cannot-play' ? 3 : report.verdict === 'degraded' ? 2 : 1;
      if (this._rtVerdictSent && severity <= this._rtLastSeverity) return;
      this._rtVerdictSent = true;
      this._rtLastSeverity = severity;
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
          window.parent.postMessage({ type: 'SWF_RUNTIME_VERDICT', report }, '*');
        }
      } catch (_) {}
    }

    reset() {
      this._mouseHidden = false;
      if (this._stageSvg && this._stageSvg.style) this._stageSvg.style.cursor = '';
      this._soundEngine.stopAll();
      this._timers.forEach((t) => t.stop());
      this._timers.clear();
      this._intervals.clear();
      this._keysDown.clear();
      this._dragTarget = null;
      this._pressedTarget = null;
      this._hoverTarget = null;
      this._enterFrameTargets.clear();
      this._frameConstructedTargets.clear();
      this._exitFrameTargets.clear();
      this._renderTargets.clear();
      this._clearTimelineTree(this.stage || this.rootDoc);
      this._clearOwnedDefs();
      this._mountEpoch++;
      this._tickCount = 0;
      this._elapsedMs = 0;
      this._frameAccSec = 0;
      this._traces = [];
      this._warnings = [];
      this._budgetHits = 0;
      this._rtUnhandledOpcodes.clear();
      this._rtMissingApis.clear();
      this._rtExternalCalls.clear();
      this._rtErrors.clear();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._lastVerdictCheckMs = 0;
      this._rtLastFaultCount = 0;
      this._rtFrameMsBuf.fill(0);
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._filterSeq = 0;
      this._maskSeq = 0;
      this.mount(this._container, this._stageSvg);
    }

    destroy() {
      this._mounted = false;
      this._mouseHidden = false;
      if (this._stageSvg && this._stageSvg.style) this._stageSvg.style.cursor = '';
      if (this._stageSvg && typeof this._stageSvg.removeAttribute === 'function') {
        this._stageSvg.removeAttribute('shape-rendering');
      }
      this._soundEngine.stopAll();
      this._timers.forEach((t) => t.stop());
      this._timers.clear();
      this._intervals.clear();
      this._keysDown.clear();
      this._dragTarget = null;
      this._pressedTarget = null;
      this._hoverTarget = null;
      this._enterFrameTargets.clear();
      this._frameConstructedTargets.clear();
      this._exitFrameTargets.clear();
      this._renderTargets.clear();
      this._clearTimelineTree(this.stage || this.rootDoc);
      this._clearOwnedDefs();
      this._mountEpoch++;
      if (this._container) {
        while (this._container.firstChild) this._container.removeChild(this._container.firstChild);
      }
      this._defsEl = null;
      this._rootGroup = null;
      this.stage = null;
      this.rootDoc = null;
      this.rootClip = null;
      if (global.__SWF_DEBUG_STATE__ && global.__SWF_DEBUG_STATE__.activeRuntime === this) {
        global.__SWF_DEBUG_STATE__.activeRuntime = null;
      }
      if (this._gestureUnregister) {
        try { this._gestureUnregister(); } catch (_) {}
        this._gestureUnregister = null;
      }
      if (this._standaloneCleanup) {
        try { this._standaloneCleanup(); } catch (_) {}
        this._standaloneCleanup = null;
      }
    }

    // -------------------------------------------------------------------------
    // 8. Hybrid Run-to-Convert Pure-SVG & Typed-Trait Distillation Snapshots
    // -------------------------------------------------------------------------
    _serializeSvgNode(node) {
      if (!node) return '';
      if (typeof node.outerHTML === 'string') return node.outerHTML;
      if (typeof XMLSerializer !== 'undefined') {
        try { return new XMLSerializer().serializeToString(node); } catch (_) {}
      }
      return '';
    }

    _sanitizeDistilledSvg(svgStr) {
      if (!svgStr) return '';
      return String(svgStr)
        .replace(/\s+data-[a-z0-9_-]+="[^"]*"/gi, '')
        .replace(/\s+data-[a-z0-9_-]+='[^']*'/gi, '')
        .replace(/\s+style=""/gi, '');
    }

    captureDistillationSnapshot(opts) {
      const options = opts || {};
      if (this._doc && this.stage) this.stage._syncSvg(this._doc);

      const vars = {};
      if (this.rootDoc && typeof this.rootDoc === 'object') {
        const docKeys = Object.keys(this.rootDoc).sort();
        for (let i = 0; i < docKeys.length; i++) {
          const k = docKeys[i];
          if (k.startsWith('_')) continue;
          const v = this.rootDoc[k];
          if (typeof v === 'number' && Number.isFinite(v)) {
            vars[k] = v;
          } else if (typeof v === 'string' || typeof v === 'boolean') {
            vars[k] = v;
          }
        }
      }

      const textSamples = [];
      const observedButtons = [];
      const walkStage = (node) => {
        if (!node || !node._visible) return;
        if (node instanceof AS3TextField && node.text) textSamples.push(node.text);
        if (
          !node._isStage &&
          (node instanceof AS3SimpleButton || node.buttonMode || (typeof node.hasEventListener === 'function' && node.hasEventListener(AS3MouseEvent.CLICK)))
        ) {
          let b = null;
          if (typeof node.getBounds === 'function') {
            try { b = node.getBounds(); } catch (_) { b = null; }
          }
          const bx = b && Number.isFinite(b.x) ? b.x : (Number.isFinite(node._x) ? node._x : 0);
          const by = b && Number.isFinite(b.y) ? b.y : (Number.isFinite(node._y) ? node._y : 0);
          const bw = b && Number.isFinite(b.width) && b.width > 0 ? b.width : 100;
          const bh = b && Number.isFinite(b.height) && b.height > 0 ? b.height : 36;
          observedButtons.push({
            id: node.name || `btn_${observedButtons.length + 1}`,
            name: node.name || `button_${observedButtons.length + 1}`,
            label: node.name || 'Action',
            charId: 0,
            x: Math.round(bx),
            y: Math.round(by),
            width: Math.max(24, Math.round(bw)),
            height: Math.max(20, Math.round(bh)),
          });
        }
        if (node._children) node._children.forEach(walkStage);
      };
      walkStage(this.stage);

      const rawSvgInner = this._rootGroup ? this._serializeSvgNode(this._rootGroup) : '';
      const svgInner = this._sanitizeDistilledSvg(rawSvgInner);
      const svgMarkup = `<svg xmlns="${SVG_NS}" viewBox="0 0 ${this.width} ${this.height}"><rect width="${this.width}" height="${this.height}" fill="${this.bgColor}"/>${svgInner}</svg>`;
      const pathMatches = svgInner.match(/<(path|rect|circle|ellipse|polygon)\b/g);
      const nodeMatches = svgInner.match(/<[a-zA-Z]+/g);

      return {
        label: options.label || `AS3 View F${(this.rootDoc && this.rootDoc.currentFrame) || 1}`,
        frameNumber: (this.rootDoc && this.rootDoc.currentFrame) || 1,
        totalFrames: (this.rootDoc && this.rootDoc.totalFrames) || this.program.fc || 1,
        frameLabel: (this.rootDoc && this.rootDoc.currentLabel) || '',
        width: this.width,
        height: this.height,
        bg: this.bgColor,
        backgroundColor: this.bgColor,
        svgMarkup,
        nodeCount: nodeMatches ? nodeMatches.length : 0,
        pathCount: pathMatches ? pathMatches.length : 0,
        observedVars: vars,
        observedTexts: textSamples,
        observedButtons,
        variables: vars,
        textSamples,
        traits: this.traits.summarizeForDistiller(),
        fingerprint: `as3_${this._tickCount}_${textSamples.join('|').length}_${svgInner.length}`,
        runtime: 'avm2',
      };
    }

    sweepDistillationStates(opts) {
      const options = opts || {};
      const maxStates = Math.min(12, Math.max(1, Number(options.maxStates) || 4));
      const stepSec = 1 / Math.max(1, this.fps || 24);
      const out = [];
      for (let i = 0; i < maxStates; i++) {
        if (i > 0) this.step(stepSec * 3);
        out.push(this.captureDistillationSnapshot({ label: `AS3 State ${i + 1}` }));
      }
      return out;
    }
  }

  // Install prototype mixins from peer AVM2 modules
  const installMixin = SWF_SHARED.installPrototypeMethods || function (targetProto, sourceCtor) {
    if (!targetProto || !sourceCtor || !sourceCtor.prototype) return;
    const keys = Object.getOwnPropertyNames(sourceCtor.prototype);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === "constructor") continue;
      const desc = Object.getOwnPropertyDescriptor(sourceCtor.prototype, k);
      if (desc) Object.defineProperty(targetProto, k, desc);
    }
  };
  if (_Avm2BuiltinsMethods) installMixin(ASTAVM2Runtime.prototype, _Avm2BuiltinsMethods);
  if (_Avm2ExecMethods) installMixin(ASTAVM2Runtime.prototype, _Avm2ExecMethods);

  function __getSwfDebugReportAvm2() {
    const shared = global.__SWF_DEBUG_STATE__;
    if (shared && shared.activeRuntime && typeof shared.activeRuntime.getDebugReport === 'function') {
      return shared.activeRuntime.getDebugReport();
    }
    return { runtime: 'avm2', runtimeSnapshot: null };
  }

  global.ASTAVM2Runtime = ASTAVM2Runtime;
  if (typeof global.__getSwfDebugReport !== 'function') {
    global.__getSwfDebugReport = __getSwfDebugReportAvm2;
  }
  if (typeof window !== 'undefined') {
    window.ASTAVM2Runtime = ASTAVM2Runtime;
    if (typeof window.__getSwfDebugReport !== 'function') {
      window.__getSwfDebugReport = __getSwfDebugReportAvm2;
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      ASTAVM2Runtime,
      parseAbcFile,
      AS3Event,
      AS3MouseEvent,
      AS3KeyboardEvent,
      AS3TimerEvent,
      AS3Sprite,
      AS3MovieClip,
      AS3Shape,
      AS3BitmapData: NS.AS3BitmapData,
      AS3Bitmap,
      AS3Loader,
      AS3TextField,
      AS3Graphics,
      AS3Point,
      AS3Rectangle,
      AS3Vector3D,
      AS3Matrix3D,
      AS3ColorTransform,
      AS3Timer,
      AS3Sound,
      AS3Keyboard,
      AS3ByteArray,
      AS3XML,
      AS3XMLList,
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
