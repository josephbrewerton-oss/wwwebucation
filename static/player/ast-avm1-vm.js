/**
 * static/player/ast-avm1-vm.js
 *
 * St Joseph's AST Vector Media Player — Pure-SVG AVM1 (ActionScript 1.0 / 2.0) Runtime Coordinator
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Modular peer stack loaded lazily on demand via ASTLazyLoader.ensureAvm1Vm():
 *   ast-swf-shared.js -> ast-avm1-core.js -> ast-avm1-widgets.js -> ast-avm1-movieclip.js
 *   -> ast-avm1-globals.js -> ast-avm1-stage.js -> ast-avm1-exec.js -> ast-avm1-vm.js
 */
(function (global) {
  "use strict";

  // CommonJS auto-loader fallback so direct Node require("./ast-avm1-vm.js") works seamlessly
  if ((!global.__AST_AVM1__ || !global.__AST_AVM1__.installExecMethods) && typeof require === "function") {
    try {
      require("./ast-swf-shared.js");
      require("./ast-swf-shape-decoder.js");
      require("./ast-avm1-core.js");
      require("./ast-avm1-widgets.js");
      require("./ast-avm1-movieclip.js");
      require("./ast-avm1-globals.js");
      require("./ast-avm1-stage.js");
      require("./ast-avm1-exec.js");
    } catch (_) {}
  }

  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  if (!NS) {
    throw new Error("[AST AVM1] Missing peer modules. Load via ASTLazyLoader.ensureAvm1Vm().");
  }
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;
  const { AVM1TextField, AVM1Button, AVM1MovieClip } = NS;

  /**
   * Main AVM1 Runtime Host driving an SVG stage container at the SWF's native FPS.
   */
  class ASTAVM1Runtime {
    constructor(payloadOrObj, options = {}) {
      this.program = typeof payloadOrObj === 'string'
        ? decodeBase64Json(payloadOrObj)
        : payloadOrObj;
      this.swfVer = this.program.swfVer || 6;
      this.caseInsensitive = this.swfVer <= 6;
      this.fps = Math.max(1, Math.min(60, this.program.fps || 24));
      this.frameStepSec = 1 / this.fps;
      this.stageWidth = this.program.w || 550;
      this.stageHeight = this.program.h || 400;
      this.engine = options.engine || null;
      this.doc = options.doc || (typeof document !== 'undefined' ? document : null);
      this.stageSvg = options.stageSvg || null;
      this.container = options.container || null;

      this._instCounter = 0;
      this._uidCounter = 0;
      this._maskCounter = 0;
      this._decodedCache = new Map();
      this._shapeTemplateCache = new Map();
      this._shapeDefsMap = new Map();
      this._lazyDefsState = { gradSeq: 0, patSeq: 0 };
      this._lazyDecodedShapeCount = 0;
      this._targetPathCache = new Map();
      this._treeVersion = 1;
      this._lastTelemetrySyncMs = 0;
      this._exportLookup = new Map();
      this._initedSprites = new Set();
      this._liveButtons = new Set();
      this._astKeyByCode = new Map();
      this._astKeyByKey = new Map();
      this._staticLayerEl = null;
      this._dynamicLayerEl = null;

      // Zero-GC execution & display-list scratch pools
      this._execFramePool = [];
      this._regsPool = [];
      this._reconcilePool = [];
      this._argsPool = [];
      this._reorderScratch = [];
      this._dirtySvgClips = [];
      this._deferSvgCommit = false;
      this._quality = 'HIGH';
      this._mouseHidden = false;

      // Zero-overhead diagnostic collector state (active ONLY when window.__SWF_DEBUG__ === true)
      this._dbgActiveThisTick = false;
      this._tickSvgRenderMs = 0;
      this._dbgUnhandledOpcodes = new Set();
      this._dbgNanMap = new Map();
      this._dbgAvm1MsBuf = new Float64Array(60);
      this._dbgSvgMsBuf = new Float64Array(60);
      this._dbgBufIdx = 0;
      this._dbgBufCount = 0;
      this._dbgActiveDynamicNodes = 0;
      this._dbgRuntimeErrors = [];
      this._dbgRuntimeErrorSet = new Set();
      // Always-on lightweight runtime failure watchdog (bounded Sets, 0 hot-loop allocations)
      this._rtExternalCalls = new Set();
      this._rtMissingApis = new Set();
      this._rtErrors = new Set();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0; // 0=none, 1=playable, 2=degraded, 3=cannot-play
      this._lastVerdictCheckMs = 0;
      this._rtLastFaultCount = 0;
      this._rtFrameMsBuf = new Float64Array(60);
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._dbgImportSummary = {
        totalTagsParsed: (this.program.dbg && this.program.dbg.tt) || 0,
        cachedDefsShapes: (this.program.dbg && this.program.dbg.ds) || 0,
        skippedTagIds: (this.program.dbg && Array.isArray(this.program.dbg.sk)) ? this.program.dbg.sk.slice() : [],
      };
      this._loadAstKeyBindings();

      // Build export linkage lookup (exact + case-insensitive)
      this._exportByCharId = new Map();
      this._registeredClasses = new Map();
      this._accessors = new WeakMap();
      this._hasAnyAccessors = false;
      this._mcProto = Object.create(null);
      this._mcProtoEfTick = -1;
      this._mcProtoEfVal = undefined;
      const exps = this.program.exp || {};
      for (const k of Object.keys(exps)) {
        this._exportLookup.set(k, exps[k]);
        this._exportLookup.set(k.toLowerCase(), exps[k]);
        if (!this._exportByCharId.has(exps[k])) {
          this._exportByCharId.set(exps[k], k.toLowerCase());
        }
      }

      // Runtime clock, input, drag, timers
      this._startTimeMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this._elapsedMs = 0;
      this._frameAcc = 0;
      this._tickCount = 0;
      this._mouseX = 0;
      this._mouseY = 0;
      this._mouseDown = false;
      this._pressedInteractive = null;
      this._focusedTarget = null;
      this._keysDown = new Set();
      this._latchedKeysDown = new Set();
      this._inFrameStep = false;
      this._toggledKeys = new Set();
      this._lastKeyCode = 0;
      this._lastKeyAscii = 0;
      this._dbgKeyLog = [];
      this._dbgPolledKeys = new Set();
      this._dbgKeyDownHits = Object.create(null);
      this._dbgKeyGetCodeCalls = 0;
      this._dbgKeyListenerDownCalls = 0;
      this._dbgKeyListenerUpCalls = 0;
      this._dbgHitClipCalls = 0;
      this._dbgHitClipHits = 0;
      this._dbgHitPtCalls = 0;
      this._dbgHitPtHits = 0;
      this._dbgClipHitPairs = new Map();
      this._keyListeners = [];
      this._mouseListeners = [];
      this._selectionListeners = [];
      this._dragClip = null;
      this._dragOpts = null;
      this._intervals = new Map();
      this._nextIntervalId = 1;
      this._callDepth = 0;
      this._traces = [];
      this._liveClipCount = 0;
      this._tickOpsRemaining = BOOT_OPS_BUDGET;
      this._tickDeadlineMs = Infinity;
      this._budgetExceededThisTick = false;
      this._consecutiveBudgetExceeds = 0;
      this._scriptThrottled = false;
      this._throttleCounter = 0;
      this._skipBgScriptsThisTick = false;
      this._warnedThrottle = false;

      this._fxFilterCache = new Map();
      this._fxFilterCounter = 0;
      this._soundBufferCache = new Map();
      this._activeSoundNodes = new Set();
      this._soundLog = [];
      this._audioCtx = null;

      // Built-in Flash globals
      this._global = this._createFlashGlobals();

      // Root MovieClip (_root / _level0)
      this.rootClip = new AVM1MovieClip(
        this,
        0,
        {
          fc: this.program.fc || 1,
          l: this.program.l || [],
          fr: this.program.fr || [[]],
          ac: this.program.ac || [],
          sf: this.program.sf || [],
        },
        null,
        0,
        '',
        []
      );
      this._mounted = false;
    }

    _lookupExport(name) {
      if (name == null) return undefined;
      const s = String(name);
      if (this._exportLookup.has(s)) return this._exportLookup.get(s);
      return this._exportLookup.get(s.toLowerCase());
    }


    // Programmatic & DOM input helpers (also called directly by headless tests!)
    _invokeListenerMethod(listener, eventName, args, skipMovieClip) {
      if (!listener) return;
      if (skipMovieClip && listener._isMovieClip) return;
      const fn = this._getMember(listener, eventName);
      if (typeof fn === 'function') this._invokeValue(fn, listener, args);
    }

    setMousePosition(x, y) {
      this._mouseX = Number(x) || 0;
      this._mouseY = Number(y) || 0;
      this._updateDrag();
      this._beginTickBudget(TICK_OPS_BUDGET, TICK_TIME_BUDGET_MS);
      this._broadcastClipEvent(this.rootClip, CE_MOUSE_MOVE, 'onMouseMove');
      for (let i = 0; i < this._mouseListeners.length; i++) {
        if (this._isOverBudget()) break;
        this._invokeListenerMethod(this._mouseListeners[i], 'onMouseMove', EMPTY_ARR, true);
      }
    }

    _postInteractionCommit(prevFrame, prevPlaying) {
      if (!this._mounted || !this.rootClip) return;
      const syncTextSubtree = (clip) => {
        if (!clip || clip._removed) return;
        const kids = clip._getChildrenSnapshot ? clip._getChildrenSnapshot() : [];
        for (let i = 0; i < kids.length; i++) {
          const obj = kids[i] && kids[i].obj;
          if (!obj) continue;
          if (obj._isTextField) obj.syncVariableFromScope();
          else if (obj._isMovieClip) syncTextSubtree(obj);
        }
      };
      syncTextSubtree(this.rootClip);
      this._flushDirtySvgClips();
      if (this.rootClip._svgDirty) this.rootClip.commitSvg();
      this._syncTelemetry(true);
      const frameChanged = prevFrame !== undefined && this.rootClip._currentframe !== prevFrame;
      const startedPlaying = !prevPlaying && this.rootClip._playing;
      if ((frameChanged || startedPlaying) && this.engine && !this.engine.isPlaying && typeof this.engine.play === 'function') {
        this.engine.play();
      }
    }

    triggerMouseDown() {
      this._mouseDown = true;
      const prevFrame = this.rootClip ? this.rootClip._currentframe : 1;
      const prevPlaying = this.rootClip ? this.rootClip._playing : false;
      this._beginEventBudget();
      this._broadcastClipEvent(this.rootClip, CE_MOUSE_DOWN, 'onMouseDown');
      for (let i = 0; i < this._mouseListeners.length; i++) {
        if (this._isOverBudget()) break;
        this._invokeListenerMethod(this._mouseListeners[i], 'onMouseDown', EMPTY_ARR, true);
      }
      this._postInteractionCommit(prevFrame, prevPlaying);
    }

    triggerMouseUp() {
      this._mouseDown = false;
      const prevFrame = this.rootClip ? this.rootClip._currentframe : 1;
      const prevPlaying = this.rootClip ? this.rootClip._playing : false;
      this._beginEventBudget();
      if (this._pressedInteractive) {
        const pressed = this._pressedInteractive;
        this._pressedInteractive = null;
        const stillOver = pressed._isMouseOver ||
          (typeof pressed._containsStagePoint === 'function' && pressed._containsStagePoint(this._mouseX, this._mouseY));
        if (stillOver && typeof pressed._fireReleaseFromStage === 'function') {
          pressed._fireReleaseFromStage();
        } else if (!stillOver && typeof pressed._fireReleaseOutside === 'function') {
          pressed._fireReleaseOutside();
        }
      }
      this._broadcastClipEvent(this.rootClip, CE_MOUSE_UP, 'onMouseUp');
      for (let i = 0; i < this._mouseListeners.length; i++) {
        if (this._isOverBudget()) break;
        this._invokeListenerMethod(this._mouseListeners[i], 'onMouseUp', EMPTY_ARR, true);
      }
      this._postInteractionCommit(prevFrame, prevPlaying);
    }

    triggerMouseWheel(delta) {
      const d = Number(delta) || 0;
      if (!d) return;
      this._beginEventBudget();
      for (let i = 0; i < this._mouseListeners.length; i++) {
        if (this._isOverBudget()) break;
        this._invokeListenerMethod(this._mouseListeners[i], 'onMouseWheel', [d, null], false);
      }
    }

    triggerKeyDown(flashKeyCode, ascii) {
      const kc = Number(flashKeyCode) | 0;
      const prevFrame = this.rootClip ? this.rootClip._currentframe : 1;
      const prevPlaying = this.rootClip ? this.rootClip._playing : false;
      this._keysDown.add(kc);
      this._latchedKeysDown.add(kc);
      this._lastKeyCode = kc;
      this._lastKeyAscii = ascii !== undefined
        ? ascii
        : ((kc === 8 || kc === 9 || kc === 13 || kc === 27 || kc === 32) ? kc : (kc === 46 ? 127 : (kc >= 48 && kc <= 90 ? kc : 0)));
      if (this._dbgKeyLog) {
        if (this._dbgKeyLog.length >= 24) this._dbgKeyLog.shift();
        this._dbgKeyLog.push({ kind: 'down', kc, tick: this._tickCount });
      }
      this._beginEventBudget();
      const notified = new Set();
      this._broadcastClipEvent(this.rootClip, CE_KEY_DOWN, 'onKeyDown', undefined, notified);
      this._broadcastClipEvent(this.rootClip, CE_KEY_PRESS, null, kc);
      this._liveButtons.forEach((btn) => { if (!this._isOverBudget()) btn._fireKeyPress(kc); });
      for (let i = 0; i < this._keyListeners.length; i++) {
        if (this._isOverBudget()) break;
        const listener = this._keyListeners[i];
        if (listener && notified.has(listener)) continue;
        this._dbgKeyListenerDownCalls = (this._dbgKeyListenerDownCalls || 0) + 1;
        this._invokeListenerMethod(listener, 'onKeyDown', EMPTY_ARR, false);
      }
      this._postInteractionCommit(prevFrame, prevPlaying);
    }

    triggerKeyUp(flashKeyCode) {
      const kc = Number(flashKeyCode) | 0;
      this._keysDown.delete(kc);
      this._lastKeyCode = kc;
      if (this._dbgKeyLog) {
        if (this._dbgKeyLog.length >= 24) this._dbgKeyLog.shift();
        this._dbgKeyLog.push({ kind: 'up', kc, tick: this._tickCount });
      }
      this._beginEventBudget();
      const notified = new Set();
      this._broadcastClipEvent(this.rootClip, CE_KEY_UP, 'onKeyUp', undefined, notified);
      for (let i = 0; i < this._keyListeners.length; i++) {
        if (this._isOverBudget()) break;
        const listener = this._keyListeners[i];
        if (listener && notified.has(listener)) continue;
        this._dbgKeyListenerUpCalls = (this._dbgKeyListenerUpCalls || 0) + 1;
        this._invokeListenerMethod(listener, 'onKeyUp', EMPTY_ARR, false);
      }
    }

    _broadcastClipEvent(clip, flagMask, handlerProp, keyCode, notifiedSet) {
      if (!clip || clip._removed || this._isOverBudget()) return;
      clip._fireClipEvents(flagMask, keyCode);
      if (clip._removed || this._isOverBudget()) return;
      if (handlerProp) {
        const fn = clip._getEventHandler(handlerProp);
        if (typeof fn === 'function') {
          if (notifiedSet) notifiedSet.add(clip);
          this._invokeValue(fn, clip, EMPTY_ARR);
        }
      }
      if (clip._childrenByDepth.size === 0) return;
      const kids = clip._getChildrenSnapshot();
      for (let i = 0; i < kids.length; i++) {
        if (this._isOverBudget()) break;
        if (kids[i].obj && kids[i].obj._isMovieClip) {
          this._broadcastClipEvent(kids[i].obj, flagMask, handlerProp, keyCode, notifiedSet);
        }
      }
    }

    _updateDrag() {
      const mc = this._dragClip;
      if (!mc || mc._removed) {
        this._dragClip = null;
        return;
      }
      const opts = this._dragOpts || {};
      const parentInv = mc._parent ? invertMatInto(_invMatScratch, mc._parent.getWorldMatrix()) : IDENTITY_MAT;
      let nx = parentInv[0] * this._mouseX + parentInv[2] * this._mouseY + parentInv[4] + (opts.offsetX || 0);
      let ny = parentInv[1] * this._mouseX + parentInv[3] * this._mouseY + parentInv[5] + (opts.offsetY || 0);
      if (opts.constrain) {
        nx = Math.max(opts.left, Math.min(opts.right, nx));
        ny = Math.max(opts.top, Math.min(opts.bottom, ny));
      }
      mc._x = nx;
      mc._y = ny;
      mc._scriptModifiedTransform = true;
      mc._markTransformDirty();
      mc._markSvgDirty();
      mc._droptarget = this._computeDropTarget(mc);
    }

    _collectEditableTextFields(clip, out) {
      if (!clip || clip._removed || !clip._visible) return;
      if (!clip._childrenByDepth || clip._childrenByDepth.size === 0) return;
      const entries = Array.from(clip._childrenByDepth.entries()).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < entries.length; i++) {
        const obj = entries[i][1] && entries[i][1].obj;
        if (!obj || !obj._visible) continue;
        if (obj._isTextField && obj._editable) {
          const pMat = clip.getWorldMatrix();
          const pt = applyMatPt(pMat, (obj._x || 0) + (obj.def.x || 0), (obj._y || 0) + (obj.def.y || 0));
          out.push({ tf: obj, x: pt.x, y: pt.y });
        } else if (obj._isMovieClip) {
          this._collectEditableTextFields(obj, out);
        }
      }
    }

    _cycleEditableTextFocus(dir) {
      if (!this.rootClip || !this._global || !this._global.Selection) return false;
      const list = [];
      this._collectEditableTextFields(this.rootClip, list);
      if (list.length === 0) return false;
      list.sort((a, b) => {
        const ta = typeof a.tf.tabIndex === 'number' ? a.tf.tabIndex : Infinity;
        const tb = typeof b.tf.tabIndex === 'number' ? b.tf.tabIndex : Infinity;
        if (ta !== tb) return ta - tb;
        if (Math.abs(a.y - b.y) > 8) return a.y - b.y;
        return a.x - b.x;
      });
      const curIdx = list.findIndex((it) => it.tf === this._focusedTarget);
      let nextIdx;
      if (curIdx === -1) {
        nextIdx = dir < 0 ? list.length - 1 : 0;
      } else {
        nextIdx = (curIdx + (dir < 0 ? -1 : 1) + list.length) % list.length;
      }
      this._global.Selection.setFocus(list[nextIdx].tf);
      return true;
    }

    _computeDropTarget(draggedClip) {
      if (!draggedClip || !this.rootClip) return '';
      const mx = this._mouseX;
      const my = this._mouseY;
      const walkTopDown = (clip) => {
        if (!clip || clip._removed || !clip._visible || clip === draggedClip) return null;
        if (clip._childrenByDepth && clip._childrenByDepth.size > 0) {
          const entries = Array.from(clip._childrenByDepth.entries()).sort((a, b) => b[0] - a[0]);
          for (let i = 0; i < entries.length; i++) {
            const slot = entries[i][1];
            if (!slot || !slot.obj) continue;
            if (slot.obj._isMovieClip) {
              const hit = walkTopDown(slot.obj);
              if (hit) return hit;
            }
          }
        }
        if (clip !== this.rootClip && clip.hitTest(mx, my, true)) {
          return clip;
        }
        return null;
      };
      const hitClip = walkTopDown(this.rootClip);
      return hitClip ? hitClip.getTargetPath() : '';
    }

    startDragClip(mc, lockCenter, left, top, right, bottom) {
      if (!mc || !mc._isMovieClip || mc._removed) return;
      const parentInv = mc._parent ? invertMatInto(_invMatScratch, mc._parent.getWorldMatrix()) : IDENTITY_MAT;
      const localPtX = parentInv[0] * this._mouseX + parentInv[2] * this._mouseY + parentInv[4];
      const localPtY = parentInv[1] * this._mouseX + parentInv[3] * this._mouseY + parentInv[5];
      const hasBounds = left !== undefined && top !== undefined && right !== undefined && bottom !== undefined;
      this._dragClip = mc;
      this._dragOpts = {
        offsetX: lockCenter ? 0 : (mc._x - localPtX),
        offsetY: lockCenter ? 0 : (mc._y - localPtY),
        constrain: hasBounds,
        left: hasBounds ? Math.min(Number(left), Number(right)) : 0,
        right: hasBounds ? Math.max(Number(left), Number(right)) : 0,
        top: hasBounds ? Math.min(Number(top), Number(bottom)) : 0,
        bottom: hasBounds ? Math.max(Number(top), Number(bottom)) : 0,
      };
      this._updateDrag();
    }

    stopDragClip() {
      if (this._dragClip && !this._dragClip._removed) {
        this._dragClip._droptarget = this._computeDropTarget(this._dragClip);
      }
      this._dragClip = null;
      this._dragOpts = null;
    }

    _recordRtError(err) {
      if (!this._rtErrors) return;
      const raw = err && err.message !== undefined ? String(err.message) : String(err || '');
      const normalized = raw.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (normalized && !this._rtErrors.has(normalized) && this._rtErrors.size < 16) {
        this._rtErrors.add(normalized);
      }
    }

    /**
     * Advances the SWF runtime by `dtSec` (called from AST engine 60 FPS tick loop).
     * Paces Flash frames at the SWF's exact native FPS independently of monitor refresh rate,
     * with a strict shared op + wall-clock budget so runaway SWF scripts can never hang the browser.
     */
    step(dtSec) {
      if (!this._mounted) return;
      try {
        const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0.0166667));
        const dtMs = dt * 1000;
        this._beginTickBudget(TICK_OPS_BUDGET, TICK_TIME_BUDGET_MS);

        if (this._scriptThrottled) {
          this._throttleCounter = (this._throttleCounter + 1) % 15;
          this._skipBgScriptsThisTick = this._throttleCounter !== 0;
        } else {
          this._skipBgScriptsThisTick = false;
        }

        // Run setInterval timers (sound completion timers always advance even under script throttle)
        if (this._intervals.size > 0) {
          _intervalScratch.length = 0;
          this._intervals.forEach((rec, id) => {
            _intervalScratch.push(id, rec);
          });
          const len = _intervalScratch.length;
          for (let i = 0; i < len; i += 2) {
            if (this._isOverBudget()) break;
            const id = _intervalScratch[i];
            const rec = _intervalScratch[i + 1];
            if (!this._intervals.has(id)) continue;
            if (this._skipBgScriptsThisTick && !rec.isSoundComplete) continue;
            rec.acc += dtMs;
            if (rec.acc >= rec.ms) {
              rec.acc %= rec.ms;
              if (rec.once) this._intervals.delete(id);
              if (rec.fn) {
                this._invokeValue(rec.fn, rec.thisObj, rec.args);
              } else if (rec.obj && rec.methodName) {
                const m = this._getMember(rec.obj, rec.methodName);
                if (typeof m === 'function') this._invokeValue(m, rec.obj, rec.args);
              }
            }
          }
          _intervalScratch.length = 0;
        }

        this._updateDrag();

        // Native-FPS frame pacing (cap catchup to 2 SWF frames per render tick; abort immediately on budget overrun)
        this._frameAcc += dt;
        let steps = 0;
        const dbgEnabled = _isSwfDebugEnabled();
        if (this._frameAcc >= this.frameStepSec - 1e-5) {
          this._deferSvgCommit = true;
          try {
            while (this._frameAcc >= this.frameStepSec - 1e-5 && steps < 2) {
              if (this._isOverBudget()) {
                this._frameAcc = 0;
                break;
              }
              const nextFrameAcc = this._frameAcc - this.frameStepSec;
              const rtT0 = _nowMs();
              const isLastExpectedStep = steps === 1 || (nextFrameAcc < this.frameStepSec - 1e-5);
              if (dbgEnabled) {
                this._dbgActiveThisTick = true;
                this._tickSvgRenderMs = 0;
                this._inFrameStep = true;
                try {
                  this.rootClip.stepFrame();
                } finally {
                  this._inFrameStep = false;
                  this._dbgActiveThisTick = false;
                  if (this._latchedKeysDown.size > 0) this._latchedKeysDown.clear();
                }
                this._frameAcc = nextFrameAcc;
                this._tickCount++;
                if (isLastExpectedStep) this._flushDirtySvgClips();
                const totalMs = _nowMs() - rtT0;
                this._recordDbgFrameTiming(totalMs, this._tickSvgRenderMs);
                this._recordRtFrameTiming(totalMs);
              } else {
                this._inFrameStep = true;
                try {
                  this.rootClip.stepFrame();
                } finally {
                  this._inFrameStep = false;
                  if (this._latchedKeysDown.size > 0) this._latchedKeysDown.clear();
                }
                this._frameAcc = nextFrameAcc;
                this._tickCount++;
                if (isLastExpectedStep) this._flushDirtySvgClips();
                this._recordRtFrameTiming(_nowMs() - rtT0);
              }
              steps++;
            }
          } finally {
            this._deferSvgCommit = false;
            this._flushDirtySvgClips();
          }
        }
        if (this._frameAcc > this.frameStepSec * 2) {
          this._frameAcc = 0;
        }
        this._elapsedMs += dtMs;

        if (this._budgetExceededThisTick) {
          this._consecutiveBudgetExceeds++;
          if (this._consecutiveBudgetExceeds >= 10 && !this._scriptThrottled) {
            this._scriptThrottled = true;
            if (!this._warnedThrottle) {
              this._warnedThrottle = true;
              console.warn('[AST AVM1] Runaway ActionScript loop detected; throttling background scripts to keep browser responsive.');
            }
          }
        } else if (steps > 0) {
          this._consecutiveBudgetExceeds = 0;
        }

        if (steps > 0) {
          this._syncTelemetry(false);
          this._maybeEmitRuntimeVerdict();
        } else if (!this._rtVerdictSent && this._elapsedMs >= 1800) {
          this._maybeEmitRuntimeVerdict();
        }
      } catch (err) {
        this._dbgActiveThisTick = false;
        this._recordRtError(err);
        this._maybeEmitRuntimeVerdict(true);
        if (!this._warnedStepErr) {
          this._warnedStepErr = true;
          console.warn('[AST AVM1] Non-fatal frame step exception:', err);
        }
      }
    }

    _countVisibleStageNodes() {
      const rootEl = this.rootClip && this.rootClip.svgEl;
      if (!rootEl) return 0;
      if (typeof rootEl.querySelectorAll === 'function') {
        try {
          const leaves = rootEl.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text, image, use');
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
      // Headless / minimal DOM fallback: inspect active children on rootClip
      let count = 0;
      if (this.rootClip && this.rootClip._children) {
        count += this.rootClip._children.size || 0;
      }
      if (this._staticLayerEl && this._staticLayerEl.childNodes) {
        count += this._staticLayerEl.childNodes.length || 0;
      }
      return count;
    }

    getRuntimeHealthReport() {
      const visibleNodes = this._countVisibleStageNodes();
      const unhandledOpcodes = Array.from(this._dbgUnhandledOpcodes);
      const missingApis = Array.from(this._rtMissingApis);
      const externalCalls = Array.from(this._rtExternalCalls);
      const runtimeErrors = Array.from(this._rtErrors);
      const totalFrames = (this.rootClip && this.rootClip._totalframes) || 1;
      const curFrame = (this.rootClip && this.rootClip._currentframe) || 1;
      const stalledPreloader = totalFrames > 2 && curFrame <= 2 && visibleNodes <= 2 && (this._tickCount >= 24 || this._elapsedMs >= 1800);

      const reasons = [];
      let verdict = 'playable';

      if (visibleNodes === 0 && (this._tickCount >= 18 || this._elapsedMs >= 1500)) {
        verdict = 'cannot-play';
        reasons.push('Blank stage: 0 visible vector shapes rendered after startup.');
      }
      if (stalledPreloader) {
        verdict = 'cannot-play';
        reasons.push(`Stalled on preloader frame ${curFrame}/${totalFrames} with almost no stage geometry.`);
      }
      if (externalCalls.length > 0) {
        const preview = externalCalls.slice(0, 3).join(', ');
        if (visibleNodes <= 2 || stalledPreloader) {
          verdict = 'cannot-play';
          reasons.push(`Blocked offline external dependency: ${preview}`);
        } else {
          if (verdict === 'playable') verdict = 'degraded';
          reasons.push(`External call ignored offline: ${preview}`);
        }
      }
      if (unhandledOpcodes.length >= 3 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`Unsupported AVM1 opcodes (${unhandledOpcodes.slice(0, 6).join(', ')}) prevented rendering.`);
      } else if (unhandledOpcodes.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Encountered ${unhandledOpcodes.length} unsupported AVM1 opcode(s): ${unhandledOpcodes.slice(0, 5).join(', ')}`);
      }
      if (missingApis.length > 0) {
        if (visibleNodes <= 2) verdict = 'cannot-play';
        else if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Unsupported Flash API(s): ${missingApis.slice(0, 4).join(', ')}`);
      }
      if (runtimeErrors.length >= 3 && visibleNodes <= 2) {
        verdict = 'cannot-play';
        reasons.push(`Repeated runtime script errors: ${runtimeErrors[0]}`);
      } else if (runtimeErrors.length > 0) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push(`Runtime script error: ${runtimeErrors[0]}`);
      }
      if (this._scriptThrottled) {
        if (verdict === 'playable') verdict = 'degraded';
        reasons.push('Runaway ActionScript loop detected and throttled to keep browser responsive.');
      }

      // Compute frame budget & SVG DOM complexity telemetry
      const svgNodeCount = _countSubtreeElements(this.rootClip && this.rootClip.svgEl);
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
        vm: 'avm1',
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
        scriptThrottled: Boolean(this._scriptThrottled),
        stalledPreloader,
        checkedAt: Date.now(),
      };
    }

    _maybeEmitRuntimeVerdict(forceCheck = false) {
      if (!forceCheck && this._tickCount < 24 && this._elapsedMs < 1800) return;
      const faultSig =
        this._dbgUnhandledOpcodes.size +
        this._rtMissingApis.size +
        this._rtExternalCalls.size +
        this._rtErrors.size +
        (this._scriptThrottled ? 1 : 0);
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

    _flushDirtySvgClips() {
      const list = this._dirtySvgClips;
      const len = list.length;
      if (len === 0) return;
      for (let i = 0; i < len; i++) {
        const clip = list[i];
        list[i] = null;
        if (clip) {
          clip._svgQueued = false;
          if (!clip._removed && clip._svgDirty) {
            clip.commitSvg();
          }
        }
      }
      list.length = 0;
    }

    /**
     * Executes exactly one SWF frame step synchronously (handy for deterministic tests).
     */
    stepOneSwfFrame() {
      if (!this._mounted) return;
      this._skipBgScriptsThisTick = false;
      this._beginTickBudget(BOOT_OPS_BUDGET, BOOT_TIME_BUDGET_MS);
      const rtT0 = _nowMs();
      this._deferSvgCommit = true;
      try {
        this._updateDrag();
        if (_isSwfDebugEnabled()) {
          this._dbgActiveThisTick = true;
          this._tickSvgRenderMs = 0;
          this._inFrameStep = true;
          try {
            this.rootClip.stepFrame();
          } finally {
            this._inFrameStep = false;
            this._dbgActiveThisTick = false;
            if (this._latchedKeysDown.size > 0) this._latchedKeysDown.clear();
          }
          this._elapsedMs += this.frameStepSec * 1000;
          this._tickCount++;
          this._flushDirtySvgClips();
          const totalMs = _nowMs() - rtT0;
          this._recordDbgFrameTiming(totalMs, this._tickSvgRenderMs);
          this._recordRtFrameTiming(totalMs);
        } else {
          this._inFrameStep = true;
          try {
            this.rootClip.stepFrame();
          } finally {
            this._inFrameStep = false;
            if (this._latchedKeysDown.size > 0) this._latchedKeysDown.clear();
          }
          this._elapsedMs += this.frameStepSec * 1000;
          this._tickCount++;
          this._flushDirtySvgClips();
          this._recordRtFrameTiming(_nowMs() - rtT0);
        }
      } finally {
        this._deferSvgCommit = false;
        this._flushDirtySvgClips();
      }
      this._syncTelemetry(true);
    }

    _recordDbgFrameTiming(totalMs, svgMs) {
      const safeSvg = Math.max(0, Math.min(totalMs, svgMs));
      const avm1Ms = Math.max(0, totalMs - safeSvg);
      this._dbgAvm1MsBuf[this._dbgBufIdx] = avm1Ms;
      this._dbgSvgMsBuf[this._dbgBufIdx] = safeSvg;
      this._dbgBufIdx = (this._dbgBufIdx + 1) % 60;
      if (this._dbgBufCount < 60) this._dbgBufCount++;
      this._dbgActiveDynamicNodes = _countSubtreeElements(this._dynamicLayerEl || (this.rootClip && this.rootClip.svgEl));
    }

    _recordDbgNanFault(obj, varName) {
      if (!_isSwfDebugEnabled()) return;
      const targetPath = (obj && typeof obj.getTargetPath === 'function')
        ? obj.getTargetPath()
        : (obj && obj._name ? `/${obj._name}` : '/');
      const variable = String(varName || '');
      const key = `${targetPath}::${variable}`;
      if (!this._dbgNanMap.has(key)) {
        this._dbgNanMap.set(key, { targetPath, variable });
      }
    }

    getDebugReport() {
      const n = this._dbgBufCount;
      let sumAvm1 = 0;
      let sumSvg = 0;
      for (let i = 0; i < n; i++) {
        sumAvm1 += this._dbgAvm1MsBuf[i];
        sumSvg += this._dbgSvgMsBuf[i];
      }
      const round3 = (v) => Math.round(v * 1000) / 1000;
      const sharedImport = _getSwfDebugSharedState().importSummary || {};
      const totalTagsParsed = this._dbgImportSummary.totalTagsParsed || sharedImport.totalTagsParsed || 0;
      const cachedDefsShapes = Math.max(
        this._shapeDefsMap.size,
        this._dbgImportSummary.cachedDefsShapes || 0,
        sharedImport.cachedDefsShapes || 0
      );
      const skippedTagIds = this._dbgImportSummary.skippedTagIds.length > 0
        ? this._dbgImportSummary.skippedTagIds.slice()
        : (Array.isArray(sharedImport.skippedTagIds) ? sharedImport.skippedTagIds.slice() : []);
      const root = this.rootClip;
      const summarizeVal = (v, depth = 0) => {
        if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) return v;
        if (typeof v === 'string') return v.length > 60 ? `${v.slice(0, 57)}...` : v;
        if (Array.isArray(v)) return `[Array(${v.length})]`;
        if (v && v._isMovieClip) return `[MovieClip ${v.getTargetPath()}]`;
        if (typeof v === 'function') return '[Function]';
        if (depth === 0 && v && typeof v === 'object') {
          const keys = Object.keys(v);
          if (keys.length === 0) return '{}';
          const out = {};
          for (let j = 0; j < keys.length && j < 12; j++) {
            out[keys[j]] = summarizeVal(v[keys[j]], 1);
          }
          if (keys.length > 12) out.__more = keys.length - 12;
          return out;
        }
        return '[Object]';
      };
      const fmtBBox = (mc) => {
        if (!mc || typeof mc.getWorldBBox !== 'function') return null;
        const bb = mc.getWorldBBox(true);
        return [
          Math.round(bb.x * 10) / 10,
          Math.round(bb.y * 10) / 10,
          Math.round(bb.w * 10) / 10,
          Math.round(bb.h * 10) / 10,
        ];
      };
      const summarizeClipVars = (mc, limit = 24) => {
        if (!mc || !mc._vars) return undefined;
        const keys = Object.keys(mc._vars);
        if (keys.length === 0) return undefined;
        const out = {};
        let added = 0;
        for (let i = 0; i < keys.length && added < limit; i++) {
          const k = keys[i];
          const v = mc._vars[k];
          if (typeof v === 'function') continue;
          out[k] = summarizeVal(v, 0);
          added++;
        }
        return added > 0 ? out : undefined;
      };
      const rootVarsPreview = {};
      const rootVarKeys = root && root._vars ? Object.keys(root._vars) : [];
      let rootVarsAdded = 0;
      for (let i = 0; i < rootVarKeys.length && rootVarsAdded < 160; i++) {
        const k = rootVarKeys[i];
        const v = root._vars[k];
        if (typeof v === 'function') continue;
        rootVarsPreview[k] = summarizeVal(v, 0);
        rootVarsAdded++;
      }
      const keyListenerDetails = [];
      if (Array.isArray(this._keyListeners)) {
        for (let i = 0; i < this._keyListeners.length && i < 8; i++) {
          const l = this._keyListeners[i];
          if (!l) continue;
          if (l._isMovieClip) {
            keyListenerDetails.push({
              kind: 'MovieClip',
              path: l.getTargetPath(),
              hasOnKeyDown: typeof this._getMember(l, 'onKeyDown') === 'function',
              hasOnKeyUp: typeof this._getMember(l, 'onKeyUp') === 'function',
              vars: summarizeClipVars(l, 16),
            });
          } else if (typeof l === 'object') {
            const props = {};
            const lKeys = Object.keys(l);
            for (let j = 0; j < lKeys.length && j < 24; j++) {
              props[lKeys[j]] = summarizeVal(l[lKeys[j]], 1);
            }
            keyListenerDetails.push({
              kind: 'Object',
              hasOnKeyDown: typeof this._getMember(l, 'onKeyDown') === 'function',
              hasOnKeyUp: typeof this._getMember(l, 'onKeyUp') === 'function',
              props,
            });
          }
        }
      }
      const clipPairs = {};
      if (this._dbgClipHitPairs && this._dbgClipHitPairs.size > 0) {
        this._dbgClipHitPairs.forEach((rec, key) => {
          clipPairs[key] = { calls: rec.calls, hits: rec.hits };
        });
      }
      const childClips = [];
      const textFields = [];
      if (root && root._childrenByDepth) {
        const kids = root._getChildrenSnapshot();
        for (let i = 0; i < kids.length; i++) {
          const s = kids[i];
          const o = s && s.obj;
          if (!o) continue;
          if (o._isMovieClip && childClips.length < 40) {
            const ownVars = o._vars ? Object.keys(o._vars).slice(0, 16) : [];
            const varVals = summarizeClipVars(o, 24);
            const subClips = [];
            if (o._childrenByDepth && o._childrenByDepth.size > 0) {
              const gk = o._getChildrenSnapshot();
              for (let j = 0; j < gk.length && subClips.length < 24; j++) {
                const go = gk[j] && gk[j].obj;
                if (go && go._isMovieClip) {
                  const subVarVals = summarizeClipVars(go, 12);
                  subClips.push({
                    name: go._name || '',
                    frame: go._currentframe,
                    totalFrames: go._totalframes,
                    playing: Boolean(go._playing),
                    visible: Boolean(go._visible),
                    x: Math.round((go._x || 0) * 10) / 10,
                    y: Math.round((go._y || 0) * 10) / 10,
                    worldBBox: fmtBBox(go),
                    hasEnterFrame: Boolean(go._getEventHandler('onEnterFrame') || (go._clipActions && go._clipActions.some((ca) => (ca.f & CE_ENTER_FRAME) !== 0))),
                    clipActions: go._clipActions ? go._clipActions.length : 0,
                    clipActionMask: go._clipActionMask || 0,
                    children: go._childrenByDepth ? go._childrenByDepth.size : 0,
                    varVals: subVarVals,
                  });
                }
              }
            }
            childClips.push({
              name: o._name || '',
              charId: o.charId,
              depth: s.depth - AS_DEPTH_OFFSET,
              frame: o._currentframe,
              totalFrames: o._totalframes,
              playing: Boolean(o._playing),
              visible: Boolean(o._visible),
              x: Math.round((o._x || 0) * 10) / 10,
              y: Math.round((o._y || 0) * 10) / 10,
              worldBBox: fmtBBox(o),
              hasEnterFrame: Boolean(o._getEventHandler('onEnterFrame') || (o._clipActions && o._clipActions.some((ca) => (ca.f & CE_ENTER_FRAME) !== 0))),
              clipActions: o._clipActions ? o._clipActions.length : 0,
              clipActionMask: o._clipActionMask || 0,
              children: o._childrenByDepth ? o._childrenByDepth.size : 0,
              vars: ownVars,
              varVals,
              subClips: subClips.length > 0 ? subClips : undefined,
            });
          } else if (o._isTextField && textFields.length < 20) {
            textFields.push({
              name: o._name || '',
              variable: o._variable || '',
              text: String(o._text || '').slice(0, 60),
              visible: Boolean(o._visible),
            });
          }
        }
      }
      return {
        runtime: 'avm1',
        enabled: _isSwfDebugEnabled(),
        importSummary: {
          totalTagsParsed,
          cachedDefsShapes,
          skippedTagIds,
        },
        avm1Faults: {
          unhandledOpcodes: Array.from(this._dbgUnhandledOpcodes).sort(),
          nanProperties: Array.from(this._dbgNanMap.values()),
          runtimeErrors: this._dbgRuntimeErrors ? this._dbgRuntimeErrors.slice() : [],
        },
        frameTiming: {
          sampleCount: n,
          avgAvm1ExecMs: n > 0 ? round3(sumAvm1 / n) : 0,
          avgSvgRenderMs: n > 0 ? round3(sumSvg / n) : 0,
          activeDynamicDomNodes: this._dbgActiveDynamicNodes || _countSubtreeElements(this._dynamicLayerEl || (root && root.svgEl)),
        },
        runtimeSnapshot: {
          swfVer: this.swfVer,
          fps: this.fps,
          rootFrame: root ? root._currentframe : 0,
          totalFrames: root ? root._totalframes : 0,
          playing: root ? Boolean(root._playing) : false,
          rootX: root ? Math.round((root._x || 0) * 10) / 10 : 0,
          rootY: root ? Math.round((root._y || 0) * 10) / 10 : 0,
          rootXScale: root ? Math.round((root._xscale || 100) * 10) / 10 : 100,
          rootYScale: root ? Math.round((root._yscale || 100) * 10) / 10 : 100,
          entryFrame: Number(this.program.ef) || 1,
          preloaderStripped: Boolean(this.program.ps),
          tickCount: this._tickCount,
          elapsedMs: Math.round(this._elapsedMs),
          liveClips: this._liveClipCount || 0,
          liveButtons: this._liveButtons ? this._liveButtons.size : 0,
          scriptThrottled: Boolean(this._scriptThrottled),
          budgetExceeded: Boolean(this._budgetExceededThisTick),
          activeIntervals: this._intervals ? this._intervals.size : 0,
          keyListeners: this._keyListeners ? this._keyListeners.length : 0,
          keyListenerDownCalls: this._dbgKeyListenerDownCalls || 0,
          keyListenerUpCalls: this._dbgKeyListenerUpCalls || 0,
          keyGetCodeCalls: this._dbgKeyGetCodeCalls || 0,
          keyListenerDetails,
          mouseListeners: this._mouseListeners ? this._mouseListeners.length : 0,
          keysDown: Array.from(this._keysDown),
          lastKeyCode: this._lastKeyCode || 0,
          polledKeyCodes: this._dbgPolledKeys ? Array.from(this._dbgPolledKeys).sort((a, b) => a - b) : [],
          keyIsDownTrueCounts: this._dbgKeyDownHits ? { ...this._dbgKeyDownHits } : {},
          recentKeyEvents: this._dbgKeyLog ? this._dbgKeyLog.slice(-16) : [],
          hitTestSummary: {
            clipCalls: this._dbgHitClipCalls || 0,
            clipHits: this._dbgHitClipHits || 0,
            ptCalls: this._dbgHitPtCalls || 0,
            ptHits: this._dbgHitPtHits || 0,
            clipPairs,
          },
          registeredClasses: this._registeredClasses ? Array.from(this._registeredClasses.keys()).slice(0, 30) : [],
          exports: this.program && this.program.exp ? Object.keys(this.program.exp).slice(0, 40) : [],
          rootVars: rootVarsPreview,
          rootVarCount: rootVarKeys.length,
          childClips,
          textFields,
          recentSounds: this._soundLog ? this._soundLog.slice(-10) : [],
          recentTraces: this._traces ? this._traces.slice(-20) : [],
        },
      };
    }

    _syncTelemetry(force = false) {
      if (!this.engine || !this.engine.vars) return;
      if (!force) {
        const now = _nowMs();
        if (now - this._lastTelemetrySyncMs < 100) return;
        this._lastTelemetrySyncMs = now;
      } else {
        this._lastTelemetrySyncMs = _nowMs();
      }
      this.engine.vars.swf_frame = this.rootClip._currentframe;
      this.engine.vars.swf_playing = this.rootClip._playing ? 1 : 0;
      this.engine.vars.swf_totalframes = this.rootClip._totalframes;
      this.engine.vars.swf_framesloaded = this.rootClip._totalframes;
      this.engine.vars.swf_tick = this._tickCount;
    }

    reset() {
      const container = this.container;
      const stageSvg = this.stageSvg;
      this.destroy(true);
      this._initedSprites.clear();
      this._liveButtons.clear();
      this._intervals.clear();
      this._keysDown.clear();
      this._latchedKeysDown.clear();
      this._inFrameStep = false;
      if (this._dbgKeyLog) this._dbgKeyLog.length = 0;
      if (this._dbgPolledKeys) this._dbgPolledKeys.clear();
      this._dbgKeyDownHits = Object.create(null);
      this._dbgKeyGetCodeCalls = 0;
      this._dbgKeyListenerDownCalls = 0;
      this._dbgKeyListenerUpCalls = 0;
      this._dbgHitClipCalls = 0;
      this._dbgHitClipHits = 0;
      this._dbgHitPtCalls = 0;
      this._dbgHitPtHits = 0;
      if (this._dbgClipHitPairs) this._dbgClipHitPairs.clear();
      this._elapsedMs = 0;
      this._frameAcc = 0;
      this._tickCount = 0;
      this._instCounter = 0;
      this._uidCounter = 0;
      this._maskCounter = 0;
      this._liveClipCount = 0;
      this._consecutiveBudgetExceeds = 0;
      this._scriptThrottled = false;
      this._skipBgScriptsThisTick = false;
      this._warnedThrottle = false;
      this._warnedStepErr = false;
      this._rtErrors.clear();
      this._rtMissingApis.clear();
      this._rtExternalCalls.clear();
      this._dbgUnhandledOpcodes.clear();
      this._dbgNanMap.clear();
      this._dbgRuntimeErrors.length = 0;
      this._dbgRuntimeErrorSet.clear();
      this._dbgAvm1MsBuf.fill(0);
      this._dbgSvgMsBuf.fill(0);
      this._dbgBufIdx = 0;
      this._dbgBufCount = 0;
      this._dbgActiveDynamicNodes = 0;
      this._rtFrameMsBuf.fill(0);
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._lastVerdictCheckMs = 0;
      this._rtLastFaultCount = 0;
      this._soundLog.length = 0;
      this.rootClip = new AVM1MovieClip(
        this,
        0,
        {
          fc: this.program.fc || 1,
          l: this.program.l || [],
          fr: this.program.fr || [[]],
          ac: this.program.ac || [],
          sf: this.program.sf || [],
        },
        null,
        0,
        '',
        []
      );
      if (container) this.mount(container, stageSvg);
    }

    /**
     * Captures a sanitized, visible-only pure W3C SVG snapshot + live metadata from the running AVM1 stage
     * for Hybrid "Run-to-Convert" distillation into a bytecode-free native AST cartridge.
     */
    captureDistillationSnapshot(opts = {}) {
      const maxNodes = Math.max(40, Math.min(1200, Number(opts.maxNodes) || 450));
      const maxChars = Math.max(4096, Math.min(120000, Number(opts.maxChars) || 56000));
      const allowedTags = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'tspan']);
      const allowedAttrs = new Set([
        'd', 'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap',
        'stroke-linejoin', 'stroke-opacity', 'opacity', 'transform', 'x', 'y', 'dx', 'dy',
        'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points',
        'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'letter-spacing'
      ]);

      const escXml = (s) => String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      const observedTexts = [];
      const textSeen = new Set();
      let nodeCount = 0;
      let pathCount = 0;
      let charCount = 0;
      let truncated = false;

      const serializeNode = (el, depth) => {
        if (!el || depth > 20 || nodeCount >= maxNodes || charCount >= maxChars) {
          if (nodeCount >= maxNodes || charCount >= maxChars) truncated = true;
          return '';
        }
        const rawTag = (el.tagName || el.nodeName || '').toLowerCase();
        if (rawTag === 'use') {
          if (typeof this._resolveShapeUseTarget !== 'function') return '';
          const targetDef = this._resolveShapeUseTarget(el);
          if (!targetDef) return '';
          return serializeNode(targetDef, depth + 1);
        }
        if (!rawTag || !allowedTags.has(rawTag)) return '';

        const getAttr = (k) => (typeof el.getAttribute === 'function' ? el.getAttribute(k) : (el.attrs ? el.attrs[k] : null));
        if (getAttr('data-avm1-hit') === '1') return '';
        const disp = String(getAttr('display') || '').toLowerCase();
        const vis = String(getAttr('visibility') || '').toLowerCase();
        const opAttr = getAttr('opacity');
        if (disp === 'none' || vis === 'hidden') return '';
        if (opAttr !== null && opAttr !== '' && Number(opAttr) <= 0.001) return '';

        let attrsOut = '';
        if (el.attributes && typeof el.attributes.length === 'number') {
          const pairs = [];
          for (let i = 0; i < el.attributes.length; i++) {
            const a = el.attributes[i];
            if (!a || !a.name) continue;
            const name = a.name.toLowerCase();
            if (!allowedAttrs.has(name)) continue;
            const val = String(a.value || '');
            if (!val) continue;
            if (name === 'opacity' && val === '1') continue;
            if (name === 'transform' && (val === 'matrix(1 0 0 1 0 0)' || val === 'translate(0, 0)')) continue;
            pairs.push([name, val]);
          }
          pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
          for (let i = 0; i < pairs.length; i++) {
            attrsOut += ` ${pairs[i][0]}="${escXml(pairs[i][1])}"`;
          }
        } else if (el.attrs && typeof el.attrs === 'object') {
          const keys = Object.keys(el.attrs).sort();
          for (let i = 0; i < keys.length; i++) {
            const name = keys[i].toLowerCase();
            if (!allowedAttrs.has(name)) continue;
            const val = String(el.attrs[keys[i]] || '');
            if (!val) continue;
            if (name === 'opacity' && val === '1') continue;
            if (name === 'transform' && (val === 'matrix(1 0 0 1 0 0)' || val === 'translate(0, 0)')) continue;
            attrsOut += ` ${name}="${escXml(val)}"`;
          }
        }

        if (rawTag === 'text' || rawTag === 'tspan') {
          const txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt) return '';
          if (rawTag === 'text' && txt.length <= 160 && !textSeen.has(txt) && observedTexts.length < 24) {
            textSeen.add(txt);
            observedTexts.push(txt);
          }
          nodeCount++;
          const chunk = `<${rawTag}${attrsOut}>${escXml(txt)}</${rawTag}>`;
          charCount += chunk.length;
          return chunk;
        }

        if (rawTag === 'g') {
          const kids = el.children || el.childNodes || [];
          let inner = '';
          for (let i = 0; i < kids.length; i++) {
            const child = kids[i];
            if (!child || (child.nodeType !== undefined && child.nodeType !== 1)) continue;
            inner += serializeNode(child, depth + 1);
            if (nodeCount >= maxNodes || charCount >= maxChars) break;
          }
          if (!inner) return '';
          if (!attrsOut) return inner;
          nodeCount++;
          const chunk = `<g${attrsOut}>${inner}</g>`;
          charCount += chunk.length;
          return chunk;
        }

        nodeCount++;
        if (rawTag === 'path') pathCount++;
        const chunk = `<${rawTag}${attrsOut}/>`;
        charCount += chunk.length;
        return chunk;
      };

      const svgMarkup = this.rootClip && this.rootClip.svgEl
        ? serializeNode(this.rootClip.svgEl, 0)
        : '';

      // Extract visible interactive buttons with approximate stage coordinates
      const observedButtons = [];
      let btnIdx = 0;
      this._liveButtons.forEach((btn) => {
        if (!btn || btn._removed || !btn._visible || observedButtons.length >= 12) return;
        let x = Number(btn._x) || 0;
        let y = Number(btn._y) || 0;
        let width = 110;
        let height = 38;
        try {
          if (btn.svgEl && typeof btn.svgEl.getBBox === 'function') {
            const bb = btn.svgEl.getBBox();
            if (bb && Number.isFinite(bb.width) && bb.width > 2 && bb.height > 2) {
              const wm = btn._parent ? btn._parent.getWorldMatrix() : [1, 0, 0, 1, 0, 0];
              const pt = applyMatPt(wm, (Number(btn._x) || 0) + bb.x, (Number(btn._y) || 0) + bb.y);
              x = Math.round(pt.x);
              y = Math.round(pt.y);
              width = Math.round(Math.max(24, Math.min(this.stageWidth, bb.width)));
              height = Math.round(Math.max(20, Math.min(this.stageHeight, bb.height)));
            }
          }
        } catch (_) {}

        let btnText = '';
        try {
          btnText = String((btn._upGroup && btn._upGroup.textContent) || (btn.svgEl && btn.svgEl.textContent) || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60);
        } catch (_) {}

        btnIdx++;
        const label = btnText || (btn._name ? String(btn._name).replace(/[_-]+/g, ' ') : `Interactive Button ${btnIdx}`);
        observedButtons.push({
          id: `btn_${btnIdx}`,
          name: btn._name || `button_${btnIdx}`,
          label,
          charId: Number(btn.charId) || 0,
          x: Math.max(0, Math.min(this.stageWidth - 20, Math.round(x))),
          y: Math.max(0, Math.min(this.stageHeight - 20, Math.round(y))),
          width,
          height,
        });
      });

      // Extract primitive _root variables (excluding internal keys and functions)
      const observedVars = {};
      const rootVars = (this.rootClip && this.rootClip._vars) ? this.rootClip._vars : {};
      const varKeys = Object.keys(rootVars).sort();
      let varCount = 0;
      for (let i = 0; i < varKeys.length && varCount < 16; i++) {
        const k = varKeys[i];
        if (!k || k.startsWith('_') || k.startsWith('on') || k === 'this' || k === 'super') continue;
        const v = rootVars[k];
        if (typeof v === 'number' && Number.isFinite(v)) {
          observedVars[k] = Math.round(v * 1000) / 1000;
          varCount++;
        } else if (typeof v === 'string' && v.length <= 64) {
          observedVars[k] = v;
          varCount++;
        } else if (typeof v === 'boolean') {
          observedVars[k] = v ? 1 : 0;
          varCount++;
        }
      }

      const frameNumber = this.rootClip ? (this.rootClip._currentframe || 1) : 1;
      const totalFrames = this.rootClip ? (this.rootClip._totalframes || 1) : 1;
      let frameLabel = '';
      if (this.rootClip && this.rootClip._labelMap) {
        this.rootClip._labelMap.forEach((fNum, name) => {
          if (fNum === frameNumber && !frameLabel) frameLabel = name;
        });
      }

      // Lightweight visual fingerprint for deduplication across states
      const sample = svgMarkup.length > 512
        ? (svgMarkup.slice(0, 256) + '|' + svgMarkup.slice(svgMarkup.length - 256))
        : svgMarkup;
      let hash = 2166136261;
      const sigStr = `${frameNumber}|${pathCount}|${nodeCount}|${svgMarkup.length}|${observedTexts.join(';')}|${sample}`;
      for (let i = 0; i < sigStr.length; i++) {
        hash ^= sigStr.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }

      return {
        frameNumber,
        totalFrames,
        frameLabel,
        width: this.stageWidth,
        height: this.stageHeight,
        bg: this.program.bg || '#0f172a',
        svgMarkup,
        nodeCount,
        pathCount,
        truncated,
        observedTexts,
        observedButtons,
        observedVars,
        fingerprint: (hash >>> 0).toString(36),
      };
    }

    /**
     * Bounded automated sweep across labeled frames and distinct timeline keyframes.
     * Strictly time-budgeted so complex SWFs can never hang the browser.
     */
    sweepDistillationStates(opts = {}) {
      const maxStates = Math.max(2, Math.min(16, Number(opts.maxStates) || 10));
      const budgetMs = Math.max(150, Math.min(2000, Number(opts.budgetMs) || 900));
      const startMs = _nowMs();
      const snapshots = [];
      const seenFingerprints = new Set();

      const addSnap = (snap) => {
        if (!snap || !snap.svgMarkup || snap.nodeCount === 0) return false;
        if (seenFingerprints.has(snap.fingerprint)) return false;
        seenFingerprints.add(snap.fingerprint);
        snapshots.push(snap);
        return true;
      };

      // Always capture current settled state first
      addSnap(this.captureDistillationSnapshot(opts));

      if (!this.rootClip || this.rootClip._totalframes <= 1) {
        // For single-frame procedural / Drawing-API simulations (e.g. Pendulum), step a few ticks to capture motion phases
        const phases = Math.min(4, maxStates - snapshots.length);
        for (let p = 0; p < phases; p++) {
          if (_nowMs() - startMs > budgetMs || snapshots.length >= maxStates) break;
          for (let s = 0; s < 6; s++) {
            this.stepOneSwfFrame();
          }
          addSnap(this.captureDistillationSnapshot(opts));
        }
        return snapshots;
      }

      const savedFrame = this.rootClip._currentframe || 1;
      const savedPlaying = Boolean(this.rootClip._playing);
      const total = this.rootClip._totalframes || 1;
      const entryFrame = Math.max(1, Math.min(total, Number(this.program.ef) || 1));

      // Candidate frames: labeled frames first, then evenly spaced samples across [entryFrame..total]
      const candidates = [];
      const seenCand = new Set([savedFrame]);
      if (this.rootClip._labelMap) {
        this.rootClip._labelMap.forEach((fNum) => {
          const n = Math.max(entryFrame, Math.min(total, Number(fNum) || 1));
          if (!seenCand.has(n)) {
            seenCand.add(n);
            candidates.push(n);
          }
        });
      }
      const span = Math.max(1, total - entryFrame);
      const sampleCount = Math.min(total, maxStates * 2);
      for (let i = 0; i < sampleCount; i++) {
        const f = entryFrame + Math.round((i / Math.max(1, sampleCount - 1)) * span);
        if (!seenCand.has(f)) {
          seenCand.add(f);
          candidates.push(f);
        }
      }
      candidates.sort((a, b) => a - b);

      for (let i = 0; i < candidates.length; i++) {
        if (_nowMs() - startMs > budgetMs || snapshots.length >= maxStates) break;
        const targetFrame = candidates[i];
        try {
          this._beginTickBudget(BOOT_OPS_BUDGET, 60);
          this.rootClip.gotoAndStop(targetFrame);
          this.rootClip.commitSvg();
          addSnap(this.captureDistillationSnapshot(opts));
        } catch (_) {}
      }

      // Restore root timeline cleanly
      try {
        this._beginTickBudget(BOOT_OPS_BUDGET, 60);
        if (savedPlaying) this.rootClip.gotoAndPlay(savedFrame);
        else this.rootClip.gotoAndStop(savedFrame);
        this.rootClip.commitSvg();
        this._syncTelemetry();
      } catch (_) {}

      return snapshots;
    }

    destroy(keepCaches = false) {
      this._mounted = false;
      this._mouseHidden = false;
      if (this.stageSvg && this.stageSvg.style) this.stageSvg.style.cursor = '';
      if (!keepCaches && this.stageSvg && typeof this.stageSvg.removeAttribute === 'function') {
        this.stageSvg.removeAttribute('shape-rendering');
      }
      this.stopAllSounds();
      this._intervals.clear();
      this._dragClip = null;
      this._pressedInteractive = null;
      this._focusedTarget = null;
      if (this._fxFilterCache) this._fxFilterCache.clear();
      if (this._boundGestureBus && this._inputSinkId && typeof this._boundGestureBus.unregisterMediaInputSink === 'function') {
        this._boundGestureBus.unregisterMediaInputSink(this._inputSinkId);
        this._boundGestureBus = null;
      }
      const target = this.stageSvg || this.container;
      const win = typeof window !== 'undefined' ? window : null;
      if (this._standaloneListenersBound) {
        if (target && typeof target.removeEventListener === 'function') {
          if (this._onPointerMove) target.removeEventListener('pointermove', this._onPointerMove);
          if (this._onPointerDown) target.removeEventListener('pointerdown', this._onPointerDown);
          if (this._onWheel) target.removeEventListener('wheel', this._onWheel);
        }
        if (win && typeof win.removeEventListener === 'function') {
          if (this._onPointerUp) win.removeEventListener('pointerup', this._onPointerUp);
          if (this._onWindowBlur) {
            win.removeEventListener('pointercancel', this._onWindowBlur);
            win.removeEventListener('blur', this._onWindowBlur);
          }
          if (this._onKeyDown) win.removeEventListener('keydown', this._onKeyDown);
          if (this._onKeyUp) win.removeEventListener('keyup', this._onKeyUp);
        }
        this._standaloneListenersBound = false;
      }
      if (this.rootClip) this.rootClip.destroy();
      this._liveButtons.clear();
      this._shapeDefsMap.clear();
      this._targetPathCache.clear();
      if (_getSwfDebugSharedState().activeRuntime === this) {
        _getSwfDebugSharedState().activeRuntime = null;
      }
      if (!keepCaches) {
        this._shapeTemplateCache.clear();
        this._decodedCache.clear();
        this._traces.length = 0;
        this._execFramePool.length = 0;
        this._regsPool.length = 0;
        this._reconcilePool.length = 0;
        this._argsPool.length = 0;
        this._reorderScratch.length = 0;
      }
    }

  }

  if (typeof NS.installGlobalsMethods === "function") NS.installGlobalsMethods(ASTAVM1Runtime.prototype);
  if (typeof NS.installStageMethods === "function") NS.installStageMethods(ASTAVM1Runtime.prototype);
  if (typeof NS.installExecMethods === "function") NS.installExecMethods(ASTAVM1Runtime.prototype);

  ASTAVM1Runtime.toAvm1Number = toAvm1Number;

  function __getSwfDebugReport() {
    const shared = _getSwfDebugSharedState();
    if (shared.activeRuntime && typeof shared.activeRuntime.getDebugReport === 'function') {
      return shared.activeRuntime.getDebugReport();
    }
    const imp = shared.importSummary || { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] };
    return {
      enabled: _isSwfDebugEnabled(),
      importSummary: {
        totalTagsParsed: imp.totalTagsParsed || 0,
        cachedDefsShapes: imp.cachedDefsShapes || 0,
        skippedTagIds: Array.isArray(imp.skippedTagIds) ? imp.skippedTagIds.slice() : [],
      },
      avm1Faults: {
        unhandledOpcodes: [],
        nanProperties: [],
      },
      frameTiming: {
        sampleCount: 0,
        avgAvm1ExecMs: 0,
        avgSvgRenderMs: 0,
        activeDynamicDomNodes: 0,
      },
    };
  }

  global.ASTAVM1Runtime = ASTAVM1Runtime;
  global.toAvm1Number = toAvm1Number;
  global.__getSwfDebugReport = __getSwfDebugReport;
  if (typeof window !== 'undefined') {
    window.ASTAVM1Runtime = ASTAVM1Runtime;
    window.toAvm1Number = toAvm1Number;
    window.__getSwfDebugReport = __getSwfDebugReport;
    if (typeof window.__SWF_DEBUG__ === 'undefined') {
      window.__SWF_DEBUG__ = false;
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTAVM1Runtime, AVM1MovieClip, AVM1Button, AVM1TextField, toAvm1Number, __getSwfDebugReport };
  }
})(typeof window !== 'undefined' ? window : globalThis);
