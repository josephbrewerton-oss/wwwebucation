/**
 * static/player/ast-avm1-movieclip.js
 *
 * Pure-SVG AVM1 Micro-VM — AVM1MovieClip Hierarchy, Timeline Reconciliation & Drawing API.
 * Peer lazy module loaded after ast-avm1-widgets.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null) || {};
  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;
  const { AVM1TextField, AVM1Button } = NS;

  class AVM1MovieClip {
    constructor(vm, charId, timelineDef, parentClip, depth, instName, clipActions) {
      this._vm = vm;
      this._uid = ++vm._uidCounter;
      this._isMovieClip = true;
      this.charId = charId;
      this._def = timelineDef || { fc: 1, l: [], fr: [[]], ac: [] };
      this._parent = parentClip || null;
      this._clipDepth = parentClip ? (parentClip._clipDepth || 0) + 1 : 0;
      this._depth = depth;
      this._name = instName || (parentClip ? `instance${++vm._instCounter}` : '');
      this._clipActions = clipActions || [];
      let caMask = 0;
      for (let i = 0; i < this._clipActions.length; i++) {
        caMask |= (this._clipActions[i].f || 0);
      }
      this._clipActionMask = caMask;
      this._vars = Object.create(null);
      this._childrenByDepth = new Map(); // depth -> { charId, obj, svgWrap, clipDepth, maskId }
      this._childrenSnapshot = EMPTY_ARR;
      this._childrenDirty = false;
      this._maxDomDepth = null;
      this._childNameCache = null;
      this._childNameVersion = -1;
      this._localMatBuf = new Float64Array(6);
      this._worldMatBuf = new Float64Array(6);
      this._localBBoxBuf = { x: 0, y: 0, w: 0, h: 0 };
      this._worldBBoxBuf = { x: 0, y: 0, w: 0, h: 0 };
      this._lmValid = false;
      this._lmX = NaN;
      this._lmY = NaN;
      this._lmXS = NaN;
      this._lmYS = NaN;
      this._lmR = NaN;
      this._cm0 = NaN; this._cm1 = NaN; this._cm2 = NaN;
      this._cm3 = NaN; this._cm4 = NaN; this._cm5 = NaN;
      this._removed = false;
      this._droptarget = '';
      vm._liveClipCount = (vm._liveClipCount || 0) + 1;

      // Expand deduplicated "=" hold-frame markers once into shared direct array references (O(F), 0 per-frame GC)
      const rawFrames = this._def.fr || [[]];
      if (!this._def._expandedFr) {
        const expanded = new Array(rawFrames.length);
        let prevArr = [];
        for (let fi = 0; fi < rawFrames.length; fi++) {
          const cur = rawFrames[fi];
          if (cur === '=' || cur == null) {
            expanded[fi] = prevArr;
          } else {
            expanded[fi] = cur;
            prevArr = cur;
          }
        }
        this._def._expandedFr = expanded;
      }
      this._frames = this._def._expandedFr;
      this._lastReconciledEntries = null;

      // Timeline state
      this._totalframes = Math.max(1, this._def.fc || (this._frames ? this._frames.length : 1));
      this._currentframe = 1;
      this._playing = this._totalframes > 1;
      this._justSpawned = true;
      this._pendingFrame = null;
      this._frameChangedThisTick = false;

      // Transform & display state
      this._x = 0;
      this._y = 0;
      this._xscale = 100;
      this._yscale = 100;
      this._rotation = 0;
      this._alpha = 100;
      this._visible = true;
      this._blendMode = 'normal';
      this._filters = [];
      this._scriptModifiedFilters = false;
      this._scale9Grid = (vm && vm.program && vm.program.s9 && vm.program.s9[charId] && S && typeof S.normalizeScale9Grid === 'function')
        ? S.normalizeScale9Grid(vm.program.s9[charId])
        : null;
      this._s9Dirty = Boolean(this._scale9Grid);
      this._s9LastKey = '';
      this.enabled = true;
      this.useHandCursor = true;
      this._rawMatrix = null;
      this._scriptModifiedTransform = false;
      this._scriptModifiedAlpha = false;
      this._scriptModifiedVisible = false;
      this._scriptModifiedBlendMode = false;
      this._lastTransform = '';
      this._lastOpacity = '';
      this._lastVis = '';
      // Per-clip transform/BBox epoch caches & deferred SVG dirty flag (zero-GC hot-loop speedup)
      this._localTransformEpoch = 1;
      this._subtreeEpoch = 1;
      this._worldMatSeq = 1;
      this._worldMatCachedEpoch = 0;
      this._worldMatParentSeq = 0;
      this._lbCachedSubtree = 0;
      this._lbCachedHidden = false;
      this._wbCachedSubtree = 0;
      this._wbCachedWorldSeq = 0;
      this._wbCachedHidden = false;
      this._svgDirty = true;
      this._svgQueued = false;
      this._subtreeNeedsStep = true;

      // Label map (case-insensitive per Flash spec)
      this._labelMap = new Map();
      const lbls = this._def.l || [];
      for (let i = 0; i < lbls.length; i++) {
        this._labelMap.set(String(lbls[i].name).toLowerCase(), lbls[i].frame);
      }

      // Pure SVG <g> container for this MovieClip
      this.svgEl = createSvgEl(vm.doc, 'g');
      if (this._name) this.svgEl.setAttribute('data-swf-name', this._name);
      this.svgEl.setAttribute('data-avm1-mc', String(charId));

      // Drawing API container (renders below/above timeline children)
      this._drawGroup = null;
      this._drawState = null;

      // Pointer handlers for script-assigned onPress / onRelease / onRollOver / onRollOut and clipActions
      this._pointerBound = false;
      this._isMouseOver = false;
      this._isMouseDown = false;
      this._proto = null;
      if ((this._clipActionMask & (CE_PRESS | CE_RELEASE | CE_RELEASE_OUTSIDE | CE_ROLL_OVER | CE_ROLL_OUT | CE_DRAG_OUT | CE_DRAG_OVER)) !== 0) {
        this._ensurePointerListeners();
      }
    }

    _getEventHandler(name, lowerName) {
      const vm = this._vm;
      const ci = Boolean(vm && vm.caseInsensitive);
      const nl = ci ? (lowerName || name.toLowerCase()) : null;
      const own = _lookupEventFn(this._vars, name, ci, nl);
      if (own) return own;
      if (this._proto) {
        const pr = _lookupEventFn(this._proto, name, ci, nl);
        if (pr) return pr;
      }
      if (!vm || !vm._mcProto) return undefined;
      if (name === 'onEnterFrame') {
        if (vm._mcProtoEfTick !== vm._tickCount) {
          vm._mcProtoEfVal = _lookupEventFn(vm._mcProto, name, ci, 'onenterframe');
          vm._mcProtoEfTick = vm._tickCount;
        }
        return vm._mcProtoEfVal;
      }
      return _lookupEventFn(vm._mcProto, name, ci, nl);
    }

    _hasInteractiveHandler() {
      if ((this._clipActionMask & (CE_PRESS | CE_RELEASE | CE_RELEASE_OUTSIDE | CE_ROLL_OVER | CE_ROLL_OUT | CE_DRAG_OUT | CE_DRAG_OVER)) !== 0) {
        return true;
      }
      return Boolean(
        this._getEventHandler('onPress') ||
        this._getEventHandler('onRelease') ||
        this._getEventHandler('onReleaseOutside') ||
        this._getEventHandler('onRollOver') ||
        this._getEventHandler('onRollOut') ||
        this._getEventHandler('onDragOver') ||
        this._getEventHandler('onDragOut')
      );
    }

    _syncPointerEvents() {
      const isHiddenMask = Boolean(this._maskTargetClip);
      const hideCursor = Boolean(this._vm && this._vm._mouseHidden);
      if (!this._visible || isHiddenMask) {
        this.svgEl.setAttribute('pointer-events', 'none');
        if (this.svgEl.style) this.svgEl.style.cursor = hideCursor ? 'none' : '';
      } else if (this._pointerBound && this.enabled) {
        this.svgEl.setAttribute('pointer-events', 'all');
        if (this.svgEl.style) this.svgEl.style.cursor = hideCursor ? 'none' : (this.useHandCursor ? 'pointer' : '');
      } else if (!this._parent) {
        // #avm1-root defaults to pointer-events="none" so non-interactive overlays never block Start buttons underneath
        this.svgEl.setAttribute('pointer-events', 'none');
        if (this.svgEl.style) this.svgEl.style.cursor = hideCursor ? 'none' : '';
      } else {
        this.svgEl.removeAttribute('pointer-events');
        if (this.svgEl.style) this.svgEl.style.cursor = hideCursor ? 'none' : '';
      }
    }

    _containsStagePoint(sx, sy) {
      const wb = this.getWorldBBox();
      if (wb.w <= 0 && wb.h <= 0) return false;
      return sx >= wb.x && sx <= wb.x + wb.w && sy >= wb.y && sy <= wb.y + wb.h;
    }

    _ensurePointerListeners() {
      if (this._pointerBound) {
        this._syncPointerEvents();
        return;
      }
      this._pointerBound = true;
      this._syncPointerEvents();
      this._onPtrDown = (e) => {
        if (!this.enabled || !this._visible || this._removed) return;
        if (this._vm._pressedInteractive && this._vm._pressedInteractive !== this) return;
        if (e && typeof e.clientX === 'number') {
          const pt = this._vm._clientToStage(e.clientX, e.clientY);
          this._vm._mouseX = pt.x;
          this._vm._mouseY = pt.y;
        }
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._vm._beginEventBudget();
        this._isMouseOver = true;
        this._isMouseDown = true;
        this._vm._pressedInteractive = this;
        const fn = this._getEventHandler('onPress');
        if (typeof fn === 'function') {
          this._vm._invokeValue(fn, this, []);
        }
        this._fireClipEvents(CE_PRESS);
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this._onPtrUp = (e) => {
        if (!this.enabled || !this._visible || this._removed) return;
        if (this._vm._pressedInteractive && this._vm._pressedInteractive !== this) return;
        if (e && typeof e.clientX === 'number') {
          const pt = this._vm._clientToStage(e.clientX, e.clientY);
          this._vm._mouseX = pt.x;
          this._vm._mouseY = pt.y;
        }
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._vm._beginEventBudget();
        const wasDown = this._isMouseDown || this._vm._pressedInteractive === this;
        this._isMouseDown = false;
        if (this._vm._pressedInteractive === this) this._vm._pressedInteractive = null;
        if (wasDown) {
          const fn = this._getEventHandler('onRelease');
          if (typeof fn === 'function') {
            this._vm._invokeValue(fn, this, []);
          }
          this._fireClipEvents(CE_RELEASE);
          this._vm._postInteractionCommit(prevFrame, prevPlaying);
        }
      };
      this._fireReleaseFromStage = () => {
        this._isMouseDown = false;
        if (!this.enabled || !this._visible || this._removed) return;
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        const fn = this._getEventHandler('onRelease');
        if (typeof fn === 'function') {
          this._vm._invokeValue(fn, this, []);
        }
        this._fireClipEvents(CE_RELEASE);
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this._onPtrEnter = () => {
        if (!this.enabled || !this._visible || this._removed) return;
        this._vm._beginEventBudget();
        this._isMouseOver = true;
        if (this._vm._pressedInteractive === this && this._vm._mouseDown) {
          const fn = this._getEventHandler('onDragOver');
          if (typeof fn === 'function') {
            this._vm._invokeValue(fn, this, []);
          }
          this._fireClipEvents(CE_DRAG_OVER);
        } else {
          const fn = this._getEventHandler('onRollOver');
          if (typeof fn === 'function') {
            this._vm._invokeValue(fn, this, []);
          }
          this._fireClipEvents(CE_ROLL_OVER);
        }
      };
      this._onPtrLeave = () => {
        if (!this.enabled || this._removed) return;
        this._vm._beginEventBudget();
        this._isMouseOver = false;
        if (this._vm._pressedInteractive === this && this._vm._mouseDown) {
          const fn = this._getEventHandler('onDragOut');
          if (typeof fn === 'function') {
            this._vm._invokeValue(fn, this, []);
          }
          this._fireClipEvents(CE_DRAG_OUT);
        } else {
          const fn = this._getEventHandler('onRollOut');
          if (typeof fn === 'function') {
            this._vm._invokeValue(fn, this, []);
          }
          this._fireClipEvents(CE_ROLL_OUT);
        }
      };
      this._fireReleaseOutside = () => {
        this._isMouseDown = false;
        if (!this.enabled || this._removed) return;
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        const fn = this._getEventHandler('onReleaseOutside');
        if (typeof fn === 'function') {
          this._vm._invokeValue(fn, this, []);
        }
        this._fireClipEvents(CE_RELEASE_OUTSIDE);
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this.svgEl.addEventListener('pointerdown', this._onPtrDown);
      this.svgEl.addEventListener('pointerup', this._onPtrUp);
      this.svgEl.addEventListener('pointerenter', this._onPtrEnter);
      this.svgEl.addEventListener('pointerleave', this._onPtrLeave);
    }

    _getChildrenSnapshot() {
      if (!this._childrenDirty) return this._childrenSnapshot;
      this._childrenDirty = false;
      if (this._childrenByDepth.size === 0) {
        this._childrenSnapshot = EMPTY_ARR;
      } else {
        this._childrenSnapshot = Array.from(this._childrenByDepth.values());
      }
      return this._childrenSnapshot;
    }

    getLocalMatrix() {
      if (this._customMatrix) {
        return this._customMatrix;
      }
      if (this._scriptModifiedTransform) {
        if (
          !this._lmValid ||
          this._lmX !== this._x ||
          this._lmY !== this._y ||
          this._lmXS !== this._xscale ||
          this._lmYS !== this._yscale ||
          this._lmR !== this._rotation
        ) {
          this._lmX = this._x;
          this._lmY = this._y;
          this._lmXS = this._xscale;
          this._lmYS = this._yscale;
          this._lmR = this._rotation;
          this._lmValid = true;
          composeMatInto(this._localMatBuf, this._x, this._y, this._xscale, this._yscale, this._rotation);
        }
        return this._localMatBuf;
      }
      return this._rawMatrix || IDENTITY_MAT;
    }

    _markSubtreeDirty() {
      let p = this;
      while (p) {
        p._subtreeEpoch++;
        p = p._parent;
      }
    }

    _markStepActive() {
      let p = this;
      while (p && !p._subtreeNeedsStep) {
        p._subtreeNeedsStep = true;
        p = p._parent;
      }
    }

    _markTransformDirty() {
      this._localTransformEpoch++;
      this._markSubtreeDirty();
    }

    _markSvgDirty() {
      this._svgDirty = true;
      if (this._vm && this._vm._deferSvgCommit) {
        if (!this._svgQueued) {
          this._svgQueued = true;
          this._vm._dirtySvgClips.push(this);
        }
      } else {
        this.commitSvg();
      }
    }

    getWorldMatrix() {
      if (!this._parent) {
        if (this._worldMatCachedEpoch === this._localTransformEpoch) return this._worldMatBuf;
        const local = this.getLocalMatrix();
        const buf = this._worldMatBuf;
        buf[0] = local[0]; buf[1] = local[1]; buf[2] = local[2];
        buf[3] = local[3]; buf[4] = local[4]; buf[5] = local[5];
        this._worldMatCachedEpoch = this._localTransformEpoch;
        this._worldMatSeq++;
        return buf;
      }
      const pm = this._parent.getWorldMatrix();
      const pSeq = this._parent._worldMatSeq;
      if (this._worldMatCachedEpoch === this._localTransformEpoch && this._worldMatParentSeq === pSeq) {
        return this._worldMatBuf;
      }
      const local = this.getLocalMatrix();
      mulMatInto(this._worldMatBuf, pm, local);
      this._worldMatCachedEpoch = this._localTransformEpoch;
      this._worldMatParentSeq = pSeq;
      this._worldMatSeq++;
      return this._worldMatBuf;
    }

    getLocalBBox(depth = 0, includeHidden = false) {
      const out = this._localBBoxBuf;
      if (depth > 24) {
        out.x = 0; out.y = 0; out.w = 0; out.h = 0;
        return out;
      }
      const incH = Boolean(includeHidden);
      if (this._lbCachedSubtree === this._subtreeEpoch && this._lbCachedHidden === incH) {
        return out;
      }
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const kids = this._getChildrenSnapshot();
      for (let i = 0; i < kids.length; i++) {
        const slot = kids[i];
        if (slot.clipDepth) continue;
        const obj = slot.obj;
        let rx, ry, rw, rh, m;
        if (obj && obj._isMovieClip) {
          if (!incH && !obj._visible) continue;
          const bb = obj.getLocalBBox(depth + 1, incH);
          if (bb.w <= 0 && bb.h <= 0) continue;
          rx = bb.x; ry = bb.y; rw = bb.w; rh = bb.h;
          m = obj.getLocalMatrix();
        } else if (obj && obj._isButton) {
          if (!incH && !obj._visible) continue;
          const bb = obj.getLocalBBox();
          if (!bb || (bb.w <= 0 && bb.h <= 0)) continue;
          rx = bb.x; ry = bb.y; rw = bb.w; rh = bb.h;
          m = obj.getLocalMatrix();
        } else if (obj && obj._isTextField) {
          if (!incH && !obj._visible) continue;
          rx = obj.def.x; ry = obj.def.y; rw = obj.def.w; rh = obj.def.h;
          if (rw <= 0 && rh <= 0) continue;
          m = typeof obj.getLocalMatrix === 'function' ? obj.getLocalMatrix() : (obj._rawMatrix || IDENTITY_MAT);
        } else if (slot.bbox) {
          rx = slot.bbox[0]; ry = slot.bbox[1]; rw = slot.bbox[2]; rh = slot.bbox[3];
          if (rw <= 0 && rh <= 0) continue;
          m = slot.matrix || IDENTITY_MAT;
        } else {
          continue;
        }
        const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
        const rx2 = rx + rw, ry2 = ry + rh;
        const x1 = m0 * rx + m2 * ry + m4, y1 = m1 * rx + m3 * ry + m5;
        const x2 = m0 * rx2 + m2 * ry + m4, y2 = m1 * rx2 + m3 * ry + m5;
        const x3 = m0 * rx + m2 * ry2 + m4, y3 = m1 * rx + m3 * ry2 + m5;
        const x4 = m0 * rx2 + m2 * ry2 + m4, y4 = m1 * rx2 + m3 * ry2 + m5;
        if (x1 < minX) minX = x1; if (x1 > maxX) maxX = x1;
        if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
        if (x3 < minX) minX = x3; if (x3 > maxX) maxX = x3;
        if (x4 < minX) minX = x4; if (x4 > maxX) maxX = x4;
        if (y1 < minY) minY = y1; if (y1 > maxY) maxY = y1;
        if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
        if (y3 < minY) minY = y3; if (y3 > maxY) maxY = y3;
        if (y4 < minY) minY = y4; if (y4 > maxY) maxY = y4;
      }

      if (this._drawBBox) {
        const db = this._drawBBox;
        if (db.w > 0 || db.h > 0) {
          const x1 = db.x, y1 = db.y, x2 = db.x + db.w, y2 = db.y + db.h;
          if (x1 < minX) minX = x1; if (x2 > maxX) maxX = x2;
          if (y1 < minY) minY = y1; if (y2 > maxY) maxY = y2;
        }
      }

      if (!Number.isFinite(minX)) {
        out.x = 0; out.y = 0; out.w = 0; out.h = 0;
      } else {
        out.x = minX; out.y = minY; out.w = maxX - minX; out.h = maxY - minY;
      }
      this._lbCachedSubtree = this._subtreeEpoch;
      this._lbCachedHidden = incH;
      return out;
    }

    getWorldBBox(includeHidden = false) {
      const wm = this.getWorldMatrix();
      const incH = Boolean(includeHidden);
      if (
        this._wbCachedSubtree === this._subtreeEpoch &&
        this._wbCachedWorldSeq === this._worldMatSeq &&
        this._wbCachedHidden === incH
      ) {
        return this._worldBBoxBuf;
      }
      const bb = this.getLocalBBox(0, incH);
      const bx = bb.x, by = bb.y, bw = bb.w, bh = bb.h;
      const out = this._worldBBoxBuf;
      if (bw <= 0 && bh <= 0) {
        out.x = wm[4]; out.y = wm[5]; out.w = 0; out.h = 0;
        this._wbCachedSubtree = this._subtreeEpoch;
        this._wbCachedWorldSeq = this._worldMatSeq;
        this._wbCachedHidden = incH;
        return out;
      }
      const maths = _getMathsEngine();
      if (maths && typeof maths.transformAABB2DInto === 'function') {
        maths.transformAABB2DInto(out, wm, bx, by, bw, bh);
      } else {
        const m0 = wm[0], m1 = wm[1], m2 = wm[2], m3 = wm[3], m4 = wm[4], m5 = wm[5];
        const bx2 = bx + bw, by2 = by + bh;
        const x1 = m0 * bx + m2 * by + m4, y1 = m1 * bx + m3 * by + m5;
        const x2 = m0 * bx2 + m2 * by + m4, y2 = m1 * bx2 + m3 * by + m5;
        const x3 = m0 * bx + m2 * by2 + m4, y3 = m1 * bx + m3 * by2 + m5;
        const x4 = m0 * bx2 + m2 * by2 + m4, y4 = m1 * bx2 + m3 * by2 + m5;
        let minX = x1, maxX = x1, minY = y1, maxY = y1;
        if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
        if (x3 < minX) minX = x3; if (x3 > maxX) maxX = x3;
        if (x4 < minX) minX = x4; if (x4 > maxX) maxX = x4;
        if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
        if (y3 < minY) minY = y3; if (y3 > maxY) maxY = y3;
        if (y4 < minY) minY = y4; if (y4 > maxY) maxY = y4;
        out.x = minX; out.y = minY; out.w = maxX - minX; out.h = maxY - minY;
      }
      this._wbCachedSubtree = this._subtreeEpoch;
      this._wbCachedWorldSeq = this._worldMatSeq;
      this._wbCachedHidden = incH;
      return out;
    }

    getTargetPath() {
      if (!this._parent) return '/';
      const parts = [];
      let cur = this;
      while (cur && cur._parent) {
        parts.unshift(cur._name || '');
        cur = cur._parent;
      }
      return '/' + parts.join('/');
    }

    getDotPath() {
      if (!this._parent) return '_level0';
      const parts = [];
      let cur = this;
      while (cur && cur._parent) {
        parts.unshift(cur._name || '');
        cur = cur._parent;
      }
      return '_level0.' + parts.join('.');
    }

    toString() {
      return this.getDotPath();
    }

    getChildByName(name) {
      if (!name || this._childrenByDepth.size === 0) return undefined;
      const ci = this._vm.caseInsensitive;
      const lookupKey = ci ? String(name).toLowerCase() : String(name);
      if (this._childNameVersion !== this._vm._treeVersion || !this._childNameCache) {
        const map = this._childNameCache || (this._childNameCache = new Map());
        map.clear();
        this._childrenByDepth.forEach((slot) => {
          const obj = slot.obj;
          if (!obj || !obj._name) return;
          const k = ci ? obj._name.toLowerCase() : obj._name;
          if (!map.has(k)) map.set(k, obj);
        });
        this._childNameVersion = this._vm._treeVersion;
      }
      return this._childNameCache.get(lookupKey);
    }

    _resolveFrameOrNull(target) {
      if (typeof target === 'number' && Number.isFinite(target)) {
        return Math.max(1, Math.min(this._totalframes, Math.floor(target)));
      }
      if (target === undefined || target === null) return null;
      const s = String(target).trim();
      if (s === '') return null;
      const asNum = Number(s);
      if (Number.isFinite(asNum)) {
        return Math.max(1, Math.min(this._totalframes, Math.floor(asNum)));
      }
      const lbl = this._labelMap.get(s.toLowerCase());
      if (lbl !== undefined) return Math.max(1, Math.min(this._totalframes, lbl));
      return null;
    }

    resolveFrameNumber(target) {
      const resolved = this._resolveFrameOrNull(target);
      return resolved !== null ? resolved : this._currentframe;
    }

    play() {
      this._playing = true;
      if (this._totalframes > 1) this._markStepActive();
    }
    stop() { this._playing = false; }

    gotoAndPlay(target) {
      const next = this._resolveFrameOrNull(target);
      if (next === null) return;
      this._playing = true;
      if (this._totalframes > 1) this._markStepActive();
      this._jumpToFrame(next);
    }

    gotoAndStop(target) {
      const next = this._resolveFrameOrNull(target);
      if (next === null) return;
      this._playing = false;
      this._jumpToFrame(next);
    }

    nextFrame() {
      this._playing = false;
      if (this._currentframe < this._totalframes) {
        this._jumpToFrame(this._currentframe + 1);
      }
    }

    prevFrame() {
      this._playing = false;
      if (this._currentframe > 1) {
        this._jumpToFrame(this._currentframe - 1);
      }
    }

    _jumpToFrame(nextFrame) {
      if (nextFrame === this._currentframe && !this._justSpawned) return;
      const depth = (this._jumpDepth || 0);
      if (depth >= 32) return;
      this._jumpDepth = depth + 1;
      try {
        if (this === this._vm.rootClip) {
          this._vm._grantFrameTransitionBudget();
        }
        this._currentframe = nextFrame;
        this._frameChangedThisTick = true;
        const pendingChildren = [];
        this.reconcileDisplayList(this._currentframe, true, pendingChildren);
        this.runFrameActions(this._currentframe);
        if (!this._removed && pendingChildren.length > 0) {
          this._finishNewlySpawnedClips(pendingChildren);
        }
      } finally {
        this._jumpDepth = depth;
      }
    }

    applyMatrix(m, alpha) {
      let changed = false;
      if (!this._scriptModifiedTransform) {
        if (!matEquals(m || null, this._rawMatrix)) {
          this._rawMatrix = m ? m.slice() : null;
          const dec = decomposeMat(m);
          this._x = dec.x;
          this._y = dec.y;
          this._xscale = dec.xscale;
          this._yscale = dec.yscale;
          this._rotation = dec.rotation;
          this._markTransformDirty();
          changed = true;
        }
      }
      if (alpha !== undefined && !this._scriptModifiedAlpha) {
        const nextAlpha = alpha * 100;
        if (nextAlpha !== this._alpha) {
          this._alpha = nextAlpha;
          changed = true;
        }
      }
      if (changed || this._svgDirty) this._markSvgDirty();
    }

    commitSvg() {
      this._svgDirty = false;
      this._svgQueued = false;
      const dbgT0 = this._vm && this._vm._dbgActiveThisTick ? _nowMs() : 0;
      const mat = this.getLocalMatrix();
      const s9 = this._scale9Grid;
      const sx9 = (this._xscale || 100) / 100;
      const sy9 = (this._yscale || 100) / 100;
      const useS9 = Boolean(
        s9 && S && typeof S.applyScale9ToSvgSubtree === 'function' &&
        sx9 > 0 && sy9 > 0 && (Math.abs(sx9 - 1) > 1e-4 || Math.abs(sy9 - 1) > 1e-4)
      );
      if (
        this._s9Dirty ||
        mat[0] !== this._cm0 || mat[1] !== this._cm1 || mat[2] !== this._cm2 ||
        mat[3] !== this._cm3 || mat[4] !== this._cm4 || mat[5] !== this._cm5
      ) {
        this._cm0 = mat[0]; this._cm1 = mat[1]; this._cm2 = mat[2];
        this._cm3 = mat[3]; this._cm4 = mat[4]; this._cm5 = mat[5];
        let tStr;
        if (useS9) {
          const rot = this._rotation || 0;
          if (Math.abs(rot) > 1e-4) {
            tStr = `translate(${fmtNum(this._x)} ${fmtNum(this._y)}) rotate(${fmtNum(rot)})`;
          } else {
            tStr = (this._x === 0 && this._y === 0) ? '' : `translate(${fmtNum(this._x)} ${fmtNum(this._y)})`;
          }
        } else if (mat[0] === 1 && mat[1] === 0 && mat[2] === 0 && mat[3] === 1) {
          tStr = (mat[4] === 0 && mat[5] === 0) ? '' : `translate(${fmtNum(mat[4])} ${fmtNum(mat[5])})`;
        } else {
          tStr = `matrix(${fmtNum(mat[0])} ${fmtNum(mat[1])} ${fmtNum(mat[2])} ${fmtNum(mat[3])} ${fmtNum(mat[4])} ${fmtNum(mat[5])})`;
        }
        if (tStr !== this._lastTransform) {
          this._lastTransform = tStr;
          if (tStr) this.svgEl.setAttribute('transform', tStr);
          else if (typeof this.svgEl.removeAttribute === 'function') this.svgEl.removeAttribute('transform');
        }
      }
      if (useS9) {
        const s9Key = `${s9.x},${s9.y},${s9.width},${s9.height}:${fmtNum(sx9)}:${fmtNum(sy9)}`;
        if (this._s9Dirty || s9Key !== this._s9LastKey) {
          this._s9LastKey = s9Key;
          this._s9Dirty = false;
          // Materialize any shared <use href="#swf-shape-..."> inside this 9-sliced clip
          // so per-instance path remapping never mutates shared <defs> geometry.
          if (this._vm && this._vm.defsEl) {
            const expandUses = (node) => {
              const kids = node && (node.childNodes || node.children);
              if (!kids) return;
              for (let i = 0; i < kids.length; i++) {
                const ch = kids[i];
                if (!ch) continue;
                const tag = (ch.tagName || ch.nodeName || '').toLowerCase();
                if (tag === 'use' && typeof ch.getAttribute === 'function') {
                  const href = ch.getAttribute('href') || ch.getAttribute('xlink:href') || '';
                  if (href.startsWith('#swf-shape-')) {
                    const defId = href.slice(1);
                    const defKids = this._vm.defsEl.childNodes || this._vm.defsEl.children || [];
                    let defNode = null;
                    for (let di = 0; di < defKids.length; di++) {
                      if (defKids[di] && typeof defKids[di].getAttribute === 'function' && defKids[di].getAttribute('id') === defId) {
                        defNode = defKids[di];
                        break;
                      }
                    }
                    if (defNode && typeof defNode.cloneNode === 'function') {
                      const clone = defNode.cloneNode(true);
                      if (typeof clone.removeAttribute === 'function') clone.removeAttribute('id');
                      node.insertBefore(clone, ch);
                      node.removeChild(ch);
                    }
                  }
                } else if (tag === 'g') {
                  expandUses(ch);
                }
              }
            };
            expandUses(this.svgEl);
          }
          const bb = this.getLocalBBox(0, true);
          S.applyScale9ToSvgSubtree(this.svgEl, bb, s9, sx9, sy9);
        }
      } else if (this.svgEl._s9Applied && S && typeof S.applyScale9ToSvgSubtree === 'function') {
        this._s9LastKey = '';
        this._s9Dirty = false;
        S.applyScale9ToSvgSubtree(this.svgEl, null, null, 1, 1);
      } else {
        this._s9Dirty = false;
      }
      if (this._hasAttachedBitmaps && this._childrenByDepth && this._childrenByDepth.size > 0) {
        this._childrenByDepth.forEach((slot) => {
          if (!slot || !slot.bitmapData || !slot.svgEl) return;
          const bmd = slot.bitmapData;
          if (bmd._rev !== slot.bitmapRev) {
            slot.bitmapRev = bmd._rev;
            if (bmd._disposed || bmd.width <= 0 || bmd.height <= 0) {
              slot.svgEl.setAttribute('display', 'none');
            } else {
              const url = bmd.toDataUrl();
              if (url) slot.svgEl.setAttribute('href', url);
              slot.svgEl.setAttribute('width', String(bmd.width));
              slot.svgEl.setAttribute('height', String(bmd.height));
              if (typeof slot.svgEl.removeAttribute === 'function') slot.svgEl.removeAttribute('display');
              slot.bbox = [0, 0, bmd.width, bmd.height];
            }
          }
        });
      }
      const alphaClamped = this._alpha <= 0 ? 0 : (this._alpha >= 100 ? 1 : this._alpha / 100);
      if (alphaClamped !== this._lastAlphaNum) {
        this._lastAlphaNum = alphaClamped;
        const op = fmtNum(alphaClamped);
        if (op !== this._lastOpacity) {
          this._lastOpacity = op;
          this.svgEl.setAttribute('opacity', op);
        }
      }
      const isHiddenMask = Boolean(this._maskTargetClip);
      const visKey = `${(this._visible && !isHiddenMask) ? '1' : '0'}:${this._pointerBound ? '1' : '0'}:${this.enabled ? '1' : '0'}`;
      if (visKey !== this._lastVis) {
        this._lastVis = visKey;
        this.svgEl.setAttribute('visibility', (this._visible && !isHiddenMask) ? 'visible' : 'hidden');
        this.svgEl.setAttribute('display', (this._visible && !isHiddenMask) ? 'inline' : 'none');
        this._syncPointerEvents();
      }
      if (this._maskTargetClip && !this._maskTargetClip._removed) {
        this._maskTargetClip._syncDynamicMask();
      }
      if (this._maskClip && !this._maskClip._removed) {
        this._syncDynamicMask();
      }
      if (dbgT0) {
        this._vm._tickSvgRenderMs += _nowMs() - dbgT0;
      }
    }

    _fireClipEvents(flagMask, keyCode) {
      if (this._removed || (this._clipActionMask & flagMask) === 0 || !this._clipActions || this._clipActions.length === 0) return;
      for (let i = 0; i < this._clipActions.length; i++) {
        const ca = this._clipActions[i];
        if ((ca.f & flagMask) === 0) continue;
        if (flagMask === CE_KEY_PRESS && ca.k !== undefined && keyCode !== undefined) {
          const mapped = BTN_KEY_TO_FLASH_CODE[ca.k] || ca.k;
          if (mapped !== keyCode && !(ca.k >= 97 && ca.k <= 122 && (ca.k - 32) === keyCode)) continue;
        }
        const b64 = this._vm._resolveB64(ca);
        if (b64) {
          this._vm.execBytecode(b64, this);
        }
      }
    }

    /**
     * Reconciles timeline display list for `frameNum` (1-based) against live depth slots.
     * Preserves dynamic script-created depths (>= 16384 or created via attachMovie/duplicateMovieClip)
     * and preserves script-modified transforms on continuing timeline instances.
     */
    reconcileDisplayList(frameNum, force = false, deferChildInitOut = null) {
      if (this._clipDepth > 24) return;
      const frames = this._frames || [];
      const idx = Math.max(0, Math.min(frames.length - 1, frameNum - 1));
      const entries = frames[idx] || [];
      // True Flash hold frame (identical display list array reference) -> 0-cost skip on sequential playback
      if (!force && this._lastReconciledEntries === entries) return;
      this._lastReconciledEntries = entries;
      const dbgT0 = this._vm && this._vm._dbgActiveThisTick ? _nowMs() : 0;
      const frozenDepths = this._staticFrozenDepths;
      const rPool = this._vm._reconcilePool;
      const rf = rPool && rPool.length > 0
        ? rPool.pop()
        : { wantedByDepth: new Map(), toRemove: [], activeMasks: [], newlySpawnedClips: [] };
      const { wantedByDepth, toRemove, activeMasks, newlySpawnedClips } = rf;
      try {
      for (let i = 0; i < entries.length; i++) {
        if (frozenDepths && frozenDepths.has(entries[i].d)) continue;
        wantedByDepth.set(entries[i].d, entries[i]);
      }

      // 1. Remove timeline children no longer present on this frame (or replaced by a different charId, placementGen, or clipActions)
      this._childrenByDepth.forEach((slot, depth) => {
        if (slot.isDynamic) return; // Keep attachMovie / duplicateMovieClip / createEmptyMovieClip instances!
        const nextEntry = wantedByDepth.get(depth);
        const nextGen = nextEntry ? (nextEntry.g || 0) : -1;
        const nextCi = nextEntry && nextEntry.ci !== undefined ? nextEntry.ci : -1;
        if (
          !nextEntry ||
          nextEntry.c !== slot.charId ||
          Boolean(nextEntry.cd) !== Boolean(slot.clipDepth) ||
          nextGen !== (slot.placementGen || 0) ||
          nextCi !== (slot.clipActionId !== undefined ? slot.clipActionId : -1)
        ) {
          toRemove.push(depth);
        }
      });
      for (let i = 0; i < toRemove.length; i++) {
        this._removeSlotAtDepth(toRemove[i]);
      }

      let childrenMutated = toRemove.length > 0;

      // 3. Create or update entries in ascending depth order (skipping frozen static layer depths)
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const depth = e.d;
        if (frozenDepths && frozenDepths.has(depth)) continue;

        // ClipDepth mask layer -> register SVG <clipPath> in stage <defs>
        if (e.cd && e.cd > depth) {
          let slot = this._childrenByDepth.get(depth);
          const nextRatio = e.r || 0;
          if (!slot) {
            const maskId = `avm1-mask-${++this._vm._maskCounter}`;
            const cp = createSvgEl(this._vm.doc, 'clipPath');
            cp.setAttribute('id', maskId);
            cp.setAttribute('data-swf-vm-def', '1');
            this._vm._populateClipPath(cp, e.c, e.m || null, nextRatio);
            if (this._vm.defsEl) this._vm.defsEl.appendChild(cp);
            slot = {
              depth,
              charId: e.c,
              isDynamic: false,
              clipDepth: e.cd,
              maskId,
              maskEl: cp,
              matrix: e.m || null,
              ratio: nextRatio,
              placementGen: e.g || 0,
              clipActionId: e.ci !== undefined ? e.ci : -1,
            };
            this._childrenByDepth.set(depth, slot);
            this._childrenDirty = true;
          } else {
            const matChanged = !matEquals(e.m || null, slot.matrix);
            const ratioChanged = (slot.ratio || 0) !== nextRatio;
            if (matChanged || ratioChanged) {
              slot.matrix = e.m || null;
              slot.ratio = nextRatio;
              if (slot.maskEl) {
                const firstChild = slot.maskEl.firstChild;
                const isMorph = Boolean(this._vm.program.mo && this._vm.program.mo[e.c]);
                if (isMorph && !matChanged && firstChild && !firstChild.nextSibling && typeof firstChild.setAttribute === 'function') {
                  const mo = this._vm.program.mo[e.c];
                  const nextD = S && typeof S.interpolateMorphPath === 'function'
                    ? S.interpolateMorphPath(mo.s, mo.e, nextRatio)
                    : mo.s;
                  firstChild.setAttribute('d', nextD);
                } else {
                  while (slot.maskEl.firstChild) slot.maskEl.removeChild(slot.maskEl.firstChild);
                  this._vm._populateClipPath(slot.maskEl, e.c, e.m || null, nextRatio);
                }
              }
            }
          }
          activeMasks.push({ clipDepth: e.cd, maskId: slot.maskId });
          continue;
        }

        // Check if this depth is covered by an active mask
        let maskId = null;
        for (let mi = activeMasks.length - 1; mi >= 0; mi--) {
          if (depth <= activeMasks[mi].clipDepth) {
            maskId = activeMasks[mi].maskId;
            break;
          }
        }

        let slot = this._childrenByDepth.get(depth);
        if (slot && slot.isDynamic) continue; // Never clobber dynamic script-owned clip
        if (!slot) {
          if (this._clipDepth > 0 && this._vm._isOverBudget()) break;
          const resolvedCa = this._vm._resolveClipActions(e);
          slot = this._createSlot(
            depth,
            e.c,
            e.m || null,
            e.a !== undefined ? e.a : 1,
            e.n || '',
            resolvedCa,
            false,
            maskId,
            e.r || 0,
            e.g || 0,
            e.ci !== undefined ? e.ci : -1
          );
          if (slot) {
            childrenMutated = true;
            if (e.cx || e.fl) {
              this._vm._applyVisualFx(slot.svgEl, e.cx || null, e.fl || null);
            }
            if (e.bm && e.bm > 1) {
              this._vm._applyBlendMode(slot.svgEl, e.bm);
              if (slot.obj && slot.obj._isMovieClip) {
                slot.obj._blendMode = this._vm._normalizeBlendModeName(e.bm);
              }
            }
            if (e.vis === 0) {
              if (slot.obj && slot.obj._isMovieClip) {
                slot.obj._visible = false;
                slot.obj._markSubtreeDirty();
                slot.obj._markSvgDirty();
              } else if (slot.svgEl) {
                slot.svgEl.setAttribute('display', 'none');
                slot.svgEl.setAttribute('visibility', 'hidden');
              }
            }
            if (slot.obj && slot.obj._isMovieClip) {
              newlySpawnedClips.push(slot.obj);
            }
          }
        } else {
          // Update transform, alpha, and morph ratio only when changed
          if (slot.obj && typeof slot.obj.applyMatrix === 'function') {
            slot.obj.applyMatrix(e.m || null, e.a !== undefined ? e.a : 1);
          } else if (slot.svgEl) {
            if (!matEquals(e.m || null, slot.matrix)) {
              slot.matrix = e.m || null;
              this._markSubtreeDirty();
              const mat = e.m || [1, 0, 0, 1, 0, 0];
              const tStr = `matrix(${fmtNum(mat[0])} ${fmtNum(mat[1])} ${fmtNum(mat[2])} ${fmtNum(mat[3])} ${fmtNum(mat[4])} ${fmtNum(mat[5])})`;
              if (tStr !== slot._lastTransform) {
                slot._lastTransform = tStr;
                slot.svgEl.setAttribute('transform', tStr);
              }
            }
            const nextAlpha = e.a !== undefined ? fmtNum(e.a) : '1';
            if (nextAlpha !== slot._lastOpacity) {
              slot._lastOpacity = nextAlpha;
              slot.svgEl.setAttribute('opacity', nextAlpha);
            }
            const nextRatio = e.r || 0;
            if (slot.morphPathEl && (slot.ratio || 0) !== nextRatio) {
              slot.ratio = nextRatio;
              this._vm._updateMorphPathEl(slot.morphPathEl, slot.charId, nextRatio);
            }
          }
          // Apply RGB ColorTransform & Flash 8+ SVG filters (unless script Color/filters override is active)
          if (slot.svgEl && !(slot.obj && (slot.obj._scriptColorTransform || slot.obj._scriptModifiedFilters))) {
            this._vm._applyVisualFx(slot.svgEl, e.cx || null, e.fl || null);
          }
          // Apply PlaceObject3 blendMode (unless overridden by script)
          if (slot.svgEl && !(slot.obj && slot.obj._scriptModifiedBlendMode)) {
            this._vm._applyBlendMode(slot.svgEl, e.bm || 1);
            if (slot.obj && slot.obj._isMovieClip) {
              slot.obj._blendMode = this._vm._normalizeBlendModeName(e.bm || 1);
            }
          }
          // Apply PlaceObject3 visible flag (unless overridden by script)
          if (e.vis !== undefined && !(slot.obj && slot.obj._scriptModifiedVisible)) {
            const wantVis = e.vis !== 0;
            if (slot.obj && slot.obj._isMovieClip) {
              if (slot.obj._visible !== wantVis) {
                slot.obj._visible = wantVis;
                slot.obj._markSubtreeDirty();
                slot.obj._markSvgDirty();
              }
            } else if (slot.svgEl) {
              slot.svgEl.setAttribute('display', wantVis ? 'inline' : 'none');
              slot.svgEl.setAttribute('visibility', wantVis ? 'visible' : 'hidden');
            }
          }
          // Update mask wrapper if mask assignment changed
          if (slot.maskId !== maskId) {
            slot.maskId = maskId;
            if (maskId) slot.svgOuter.setAttribute('clip-path', `url(#${maskId})`);
            else slot.svgOuter.removeAttribute('clip-path');
          }
        }
      }

      if (childrenMutated) {
        if (this._scale9Grid) {
          this._s9Dirty = true;
          this._markSvgDirty();
        }
        this._markSubtreeDirty();
        this._reorderSvgChildren();
      }
      if (dbgT0) {
        this._vm._tickSvgRenderMs += _nowMs() - dbgT0;
      }

      // Phase 1 of newly spawned MovieClip init: DoInitAction, frame-1 display list, registered AS2 class, initialize/construct.
      // Phase 2 (onClipEvent(load), onLoad, frame-1 DoAction) runs AFTER parent frame DoAction when deferChildInitOut is provided
      // so child scripts can read variables/functions defined in the parent's current frame (exact Flash Player order).
      const immediatePending = deferChildInitOut ? null : [];
      const pendingBucket = deferChildInitOut || immediatePending;
      for (let i = 0; i < newlySpawnedClips.length; i++) {
        if (this._vm._isOverBudget()) break;
        const mc = newlySpawnedClips[i];
        if (mc._removed) continue;
        mc._justSpawned = false;
        this._vm._ensureSpriteInitAction(mc.charId, mc);
        const childPending = [];
        mc.reconcileDisplayList(1, true, childPending);
        this._vm._applyRegisteredClass(mc);
        if (!this._vm._isOverBudget()) {
          mc._fireClipEvents(CE_INITIALIZE | CE_CONSTRUCT);
        }
        if (!mc._removed) {
          pendingBucket.push({ mc, childPending });
        }
      }
      if (immediatePending && immediatePending.length > 0) {
        this._finishNewlySpawnedClips(immediatePending);
      }
      } finally {
        wantedByDepth.clear();
        toRemove.length = 0;
        activeMasks.length = 0;
        newlySpawnedClips.length = 0;
        if (rPool && rPool.length < 32) rPool.push(rf);
      }
    }

    _finishNewlySpawnedClips(list) {
      if (!list || list.length === 0) return;
      for (let i = 0; i < list.length; i++) {
        if (this._vm._isOverBudget()) break;
        const item = list[i];
        const mc = item && item.mc;
        if (!mc || mc._removed) continue;
        mc._fireClipEvents(CE_LOAD);
        const loadFn = mc._getEventHandler('onLoad');
        if (!mc._removed && !this._vm._isOverBudget() && typeof loadFn === 'function') {
          this._vm._invokeValue(loadFn, mc, EMPTY_ARR);
        }
        if (!mc._removed && !this._vm._isOverBudget() && mc._currentframe === 1) {
          mc.runFrameActions(1);
        }
        if (!mc._removed && !this._vm._isOverBudget() && item.childPending && item.childPending.length > 0) {
          mc._finishNewlySpawnedClips(item.childPending);
        }
        if (!mc._removed) mc._markSvgDirty();
      }
    }

    _createSlot(depth, charId, matrix, alpha, instName, clipActions, isDynamic, maskId, ratio = 0, placementGen = 0, clipActionId = -1) {
      const prog = this._vm.program;
      let obj = null;
      let svgEl = null;
      let bbox = null;
      let morphPathEl = null;

      if (prog.sp && prog.sp[charId]) {
        if ((this._vm._liveClipCount || 0) >= MAX_LIVE_CLIPS || this._clipDepth >= 24) {
          return null;
        }
        obj = new AVM1MovieClip(this._vm, charId, prog.sp[charId], this, depth, instName, clipActions);
        obj.applyMatrix(matrix, alpha);
        svgEl = obj.svgEl;
      } else if (prog.bt && prog.bt[charId]) {
        obj = new AVM1Button(this._vm, charId, prog.bt[charId], this, depth, instName);
        obj.applyMatrix(matrix, alpha);
        svgEl = obj.svgEl;
      } else if (prog.et && prog.et[charId]) {
        obj = new AVM1TextField(this._vm, charId, prog.et[charId], this, depth, instName);
        obj.applyMatrix(matrix, alpha);
        obj.syncVariableFromScope();
        svgEl = obj.svgEl;
      } else {
        svgEl = createSvgEl(this._vm.doc, 'g');
        const inner = this._vm._instantiateStaticCharSvg(charId, null, 0, ratio || 0);
        if (inner) {
          svgEl.appendChild(inner);
          if (prog.mo && prog.mo[charId]) morphPathEl = inner;
        }
        const mat = matrix || [1, 0, 0, 1, 0, 0];
        svgEl.setAttribute('transform', `matrix(${mat.map(fmtNum).join(' ')})`);
        if (alpha !== undefined && alpha < 1) svgEl.setAttribute('opacity', fmtNum(alpha));
        const shBb = this._vm._getShapeBBoxFast ? this._vm._getShapeBBoxFast(charId) : (prog.sh && prog.sh[charId] && prog.sh[charId].bb);
        const mo = prog.mo && prog.mo[charId];
        bbox = shBb || (mo && mo.bb) || null;
      }

      // Outer un-transformed wrapper allows clip-path in parent coordinate space!
      const svgOuter = maskId ? createSvgEl(this._vm.doc, 'g') : svgEl;
      if (maskId) {
        svgOuter.setAttribute('clip-path', `url(#${maskId})`);
        svgOuter.appendChild(svgEl);
      }

      const initMat = matrix || [1, 0, 0, 1, 0, 0];
      const initTStr = obj ? '' : `matrix(${fmtNum(initMat[0])} ${fmtNum(initMat[1])} ${fmtNum(initMat[2])} ${fmtNum(initMat[3])} ${fmtNum(initMat[4])} ${fmtNum(initMat[5])})`;
      const initOpStr = obj ? '' : (alpha !== undefined ? fmtNum(alpha) : '1');
      const slot = {
        depth,
        charId,
        isDynamic: Boolean(isDynamic),
        obj,
        svgEl,
        svgOuter,
        matrix: matrix || null,
        bbox,
        maskId: maskId || null,
        ratio: ratio || 0,
        morphPathEl,
        placementGen: placementGen || 0,
        clipActionId: clipActionId !== undefined ? clipActionId : -1,
        _lastTransform: initTStr,
        _lastOpacity: initOpStr,
      };
      this._childrenByDepth.set(depth, slot);
      this._childrenDirty = true;
      this._markSubtreeDirty();
      this._markStepActive();
      const prevTreeVer = this._vm._treeVersion;
      this._vm._treeVersion++;
      if (this._childNameCache && this._childNameVersion === prevTreeVer) {
        if (obj && obj._name) {
          const nk = this._vm.caseInsensitive ? obj._name.toLowerCase() : obj._name;
          if (!this._childNameCache.has(nk)) this._childNameCache.set(nk, obj);
        }
        this._childNameVersion = this._vm._treeVersion;
      }
      const hostEl = this._dynamicLayerEl || this.svgEl;
      hostEl.appendChild(svgOuter);
      return slot;
    }

    _removeSlotAtDepth(depth) {
      const slot = this._childrenByDepth.get(depth);
      if (!slot) return;
      this._childrenByDepth.delete(depth);
      this._childrenDirty = true;
      this._markSubtreeDirty();
      if (this._maxDomDepth !== null && depth >= this._maxDomDepth) this._maxDomDepth = null;
      this._vm._treeVersion++;
      if (slot.maskEl && slot.maskEl.parentNode) {
        slot.maskEl.parentNode.removeChild(slot.maskEl);
      }
      if (slot.bitmapData && typeof slot.bitmapData._detachOwner === 'function') {
        slot.bitmapData._detachOwner(this);
      }
      if (slot.obj) {
        if (slot.obj._isMovieClip) slot.obj.destroy();
        else if (typeof slot.obj.destroy === 'function') slot.obj.destroy();
      }
      if (slot.svgOuter && slot.svgOuter.parentNode) {
        slot.svgOuter.parentNode.removeChild(slot.svgOuter);
      }
    }

    _reorderSvgChildren() {
      const hostEl = this._dynamicLayerEl || this.svgEl;
      const sorted = this._vm._reorderScratch || [];
      sorted.length = 0;
      const kids = this._getChildrenSnapshot();
      for (let i = 0; i < kids.length; i++) {
        const s = kids[i];
        if (!s.clipDepth && s.svgOuter) sorted.push(s);
      }
      if (sorted.length > 1) sorted.sort((a, b) => a.depth - b.depth);
      this._maxDomDepth = sorted.length > 0 ? sorted[sorted.length - 1].depth : null;
      let prev = null;
      for (let i = sorted.length - 1; i >= 0; i--) {
        const el = sorted[i].svgOuter;
        if (el.parentNode !== hostEl || el.nextSibling !== prev) {
          hostEl.insertBefore(el, prev);
        }
        prev = el;
      }
      sorted.length = 0;
    }

    runFrameActions(frameNum) {
      const sounds = this._def.sf || [];
      for (let i = 0; i < sounds.length; i++) {
        if (sounds[i].f === frameNum) {
          if (sounds[i].stop) {
            this._vm._stopSwfSound(sounds[i].id);
          } else {
            this._vm._playSwfSound(sounds[i].id, {
              loops: sounds[i].loops || 1,
              noMultiple: Boolean(sounds[i].noMult),
              inPt: sounds[i].inPt,
              outPt: sounds[i].outPt,
              env: sounds[i].env,
            });
          }
        }
      }
      const acts = this._def.ac || [];
      for (let i = 0; i < acts.length; i++) {
        if (acts[i].f === frameNum) {
          const b64 = this._vm._resolveB64(acts[i]);
          if (b64) {
            this._vm.execBytecode(b64, this);
            if (this._removed) return;
          }
        }
      }
    }

    stepFrame() {
      const vm = this._vm;
      if (this._removed || vm._isOverBudget()) return;
      this._frameChangedThisTick = false;
      this._subtreeNeedsStep = false;

      // 1. Advance timeline if playing and multi-frame
      if (this._playing && this._totalframes > 1) {
        const next = this._currentframe >= this._totalframes ? 1 : this._currentframe + 1;
        if (this === vm.rootClip && next !== this._currentframe) {
          vm._grantFrameTransitionBudget();
        }
        this._currentframe = next;
        const pendingChildren = [];
        this.reconcileDisplayList(this._currentframe, false, pendingChildren);
        if (!vm._isOverBudget()) {
          this.runFrameActions(this._currentframe);
        }
        if (!this._removed && pendingChildren.length > 0) {
          this._finishNewlySpawnedClips(pendingChildren);
        }
        if (this._removed) return;
      }

      // 2. Fire onClipEvent(enterFrame) and clip.onEnterFrame() (respect runaway-script throttle)
      let hasEf = (this._clipActionMask & CE_ENTER_FRAME) !== 0;
      if (!vm._skipBgScriptsThisTick && !vm._isOverBudget()) {
        if (hasEf) {
          this._fireClipEvents(CE_ENTER_FRAME);
          if (this._removed) return;
        }
        const efFn = this._getEventHandler('onEnterFrame', 'onenterframe');
        if (typeof efFn === 'function') {
          hasEf = true;
          if (!vm._isOverBudget()) {
            vm._invokeValue(efFn, this, EMPTY_ARR);
            if (this._removed) return;
          }
        }
      }

      // 3. Step active child MovieClips and variable-bound DefineEditText fields (skipping inert subtrees)
      let childActive = false;
      if (this._childrenByDepth.size > 0) {
        if (vm._mcProtoEfTick !== vm._tickCount) {
          vm._mcProtoEfVal = vm._mcProto ? _lookupEventFn(vm._mcProto, 'onEnterFrame', Boolean(vm.caseInsensitive), 'onenterframe') : undefined;
          vm._mcProtoEfTick = vm._tickCount;
        }
        const mcProtoHasEf = typeof vm._mcProtoEfVal === 'function';
        const anyProtoHasEf = Boolean(vm._anyProtoHasEf);
        const snapshot = this._getChildrenSnapshot();
        for (let i = 0; i < snapshot.length; i++) {
          if (vm._isOverBudget()) {
            childActive = true;
            break;
          }
          const obj = snapshot[i].obj;
          if (!obj) continue;
          if (obj._isMovieClip && !obj._removed) {
            if (obj._subtreeNeedsStep || mcProtoHasEf || (anyProtoHasEf && obj._proto)) {
              obj.stepFrame();
            }
            if (!obj._removed && obj._subtreeNeedsStep) {
              childActive = true;
            }
          } else if (obj._isTextField && obj._variable) {
            obj.syncVariableFromScope();
            childActive = true;
          }
        }
      }
      if (
        this._subtreeNeedsStep ||
        childActive ||
        hasEf ||
        (this._playing && this._totalframes > 1) ||
        vm._skipBgScriptsThisTick ||
        vm._isOverBudget()
      ) {
        this._subtreeNeedsStep = true;
      }
      if (!vm._deferSvgCommit && this._svgDirty) {
        this.commitSvg();
      }
    }

    // --- MovieClip Dynamic Manipulation APIs ---

    attachMovie(linkageName, newName, depth, initObj) {
      const charId = this._vm._lookupExport(linkageName);
      if (charId === undefined) return undefined;
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      if (!this._childrenByDepth.has(d)) {
        if ((this._vm._liveClipCount || 0) >= MAX_LIVE_CLIPS || this._childrenByDepth.size >= MAX_CHILDREN_PER_CLIP) {
          return undefined;
        }
      }
      this._removeSlotAtDepth(d);
      const isAscending = this._maxDomDepth !== null && d > this._maxDomDepth;
      const wasEmpty = this._childrenByDepth.size === 0;
      const instName = newName !== undefined && newName !== null ? String(newName) : '';
      const slot = this._createSlot(d, charId, null, 1, instName, [], true, null);
      if (isAscending || wasEmpty) {
        this._maxDomDepth = d;
      } else {
        this._reorderSvgChildren();
      }
      const mc = slot && slot.obj;
      if (mc && mc._isMovieClip) {
        mc._justSpawned = false;
        this._vm._ensureSpriteInitAction(mc.charId, mc);
        const regCtor = this._vm._attachRegisteredClassProto(mc, linkageName);
        if (initObj && typeof initObj === 'object') {
          for (const k in initObj) {
            this._vm._setMember(mc, k, initObj[k]);
          }
        }
        const subPending = [];
        mc.reconcileDisplayList(1, true, subPending);
        if (regCtor) {
          this._vm._invokeValue(regCtor, mc, EMPTY_ARR);
          if (mc._hasInteractiveHandler()) mc._ensurePointerListeners();
        }
        mc._fireClipEvents(CE_INITIALIZE | CE_CONSTRUCT);
        if (!mc._removed) mc._fireClipEvents(CE_LOAD);
        const loadFn = mc._getEventHandler('onLoad');
        if (!mc._removed && typeof loadFn === 'function') {
          this._vm._invokeValue(loadFn, mc, EMPTY_ARR);
        }
        if (!mc._removed && mc._currentframe === 1) {
          mc.runFrameActions(1);
        }
        if (!mc._removed && subPending.length > 0) {
          mc._finishNewlySpawnedClips(subPending);
        }
        mc._markSvgDirty();
      }
      return mc;
    }

    duplicateMovieClip(newName, depth, initObj) {
      if (!this._parent) return undefined;
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      if (!this._parent._childrenByDepth.has(d)) {
        if ((this._vm._liveClipCount || 0) >= MAX_LIVE_CLIPS || this._parent._childrenByDepth.size >= MAX_CHILDREN_PER_CLIP) {
          return undefined;
        }
      }
      this._parent._removeSlotAtDepth(d);
      const isAscending = this._parent._maxDomDepth !== null && d > this._parent._maxDomDepth;
      const wasEmpty = this._parent._childrenByDepth.size === 0;
      const instName = newName !== undefined && newName !== null ? String(newName) : '';
      const slot = this._parent._createSlot(
        d,
        this.charId,
        this.getLocalMatrix(),
        this._alpha / 100,
        instName,
        this._clipActions.slice(),
        true,
        null
      );
      if (isAscending || wasEmpty) {
        this._parent._maxDomDepth = d;
      } else {
        this._parent._reorderSvgChildren();
      }
      const dup = slot && slot.obj;
      if (dup && dup._isMovieClip) {
        dup._x = this._x;
        dup._y = this._y;
        dup._xscale = this._xscale;
        dup._yscale = this._yscale;
        dup._rotation = this._rotation;
        dup._alpha = this._alpha;
        dup._visible = this._visible;
        dup._scriptModifiedTransform = true;
        dup._justSpawned = false;
        this._vm._ensureSpriteInitAction(dup.charId, dup);
        const regCtor = this._vm._attachRegisteredClassProto(dup);
        if (initObj && typeof initObj === 'object') {
          for (const k in initObj) {
            this._vm._setMember(dup, k, initObj[k]);
          }
        }
        const subPending = [];
        dup.reconcileDisplayList(1, true, subPending);
        if (regCtor) {
          this._vm._invokeValue(regCtor, dup, EMPTY_ARR);
          if (dup._hasInteractiveHandler()) dup._ensurePointerListeners();
        }
        dup._fireClipEvents(CE_INITIALIZE | CE_CONSTRUCT);
        if (!dup._removed) dup._fireClipEvents(CE_LOAD);
        const loadFn = dup._getEventHandler('onLoad');
        if (!dup._removed && typeof loadFn === 'function') {
          this._vm._invokeValue(loadFn, dup, EMPTY_ARR);
        }
        if (!dup._removed && dup._currentframe === 1) {
          dup.runFrameActions(1);
        }
        if (!dup._removed && subPending.length > 0) {
          dup._finishNewlySpawnedClips(subPending);
        }
        dup._markSvgDirty();
      }
      return dup;
    }

    createEmptyMovieClip(newName, depth) {
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      if (!this._childrenByDepth.has(d)) {
        if ((this._vm._liveClipCount || 0) >= MAX_LIVE_CLIPS || this._childrenByDepth.size >= MAX_CHILDREN_PER_CLIP) {
          return undefined;
        }
      }
      this._removeSlotAtDepth(d);
      const isAscending = this._maxDomDepth !== null && d > this._maxDomDepth;
      const wasEmpty = this._childrenByDepth.size === 0;
      const instName = newName !== undefined && newName !== null ? String(newName) : '';
      const mc = new AVM1MovieClip(this._vm, 0, { fc: 1, l: [], fr: [[]], ac: [] }, this, d, instName, []);
      mc._justSpawned = false;
      const slot = {
        depth: d,
        charId: 0,
        isDynamic: true,
        obj: mc,
        svgEl: mc.svgEl,
        svgOuter: mc.svgEl,
        matrix: null,
        bbox: null,
        maskId: null,
      };
      this._childrenByDepth.set(d, slot);
      this._childrenDirty = true;
      this._markSubtreeDirty();
      this._markStepActive();
      this._vm._treeVersion++;
      const hostEl = this._dynamicLayerEl || this.svgEl;
      hostEl.appendChild(mc.svgEl);
      if (isAscending || wasEmpty) {
        this._maxDomDepth = d;
      } else {
        this._reorderSvgChildren();
      }
      return mc;
    }

    attachBitmap(bmp, depth, pixelSnapping, smoothing) {
      if (!bmp || !bmp._isBitmapData || bmp._disposed) return;
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      if (!this._childrenByDepth.has(d)) {
        if (this._childrenByDepth.size >= MAX_CHILDREN_PER_CLIP) return;
      }
      this._removeSlotAtDepth(d);
      const isAscending = this._maxDomDepth !== null && d > this._maxDomDepth;
      const wasEmpty = this._childrenByDepth.size === 0;
      const imgEl = createSvgEl(this._vm.doc, 'image');
      imgEl.setAttribute('data-avm1-bitmap', '1');
      imgEl.setAttribute('x', '0');
      imgEl.setAttribute('y', '0');
      imgEl.setAttribute('width', String(bmp.width));
      imgEl.setAttribute('height', String(bmp.height));
      imgEl.setAttribute('preserveAspectRatio', 'none');
      if (!smoothing) imgEl.setAttribute('image-rendering', 'pixelated');
      const url = bmp.toDataUrl();
      if (url) imgEl.setAttribute('href', url);
      if (bmp._alphaMaskUrl && this._vm.defsEl) {
        const maskId = `avm1-bmd-amask-${++this._vm._maskCounter}`;
        const maskEl = createSvgEl(this._vm.doc, 'mask');
        maskEl.setAttribute('id', maskId);
        maskEl.setAttribute('data-swf-vm-def', '1');
        maskEl.setAttribute('maskUnits', 'userSpaceOnUse');
        maskEl.setAttribute('mask-type', 'luminance');
        maskEl.setAttribute('x', '0');
        maskEl.setAttribute('y', '0');
        maskEl.setAttribute('width', String(bmp.width));
        maskEl.setAttribute('height', String(bmp.height));
        const mImg = createSvgEl(this._vm.doc, 'image');
        mImg.setAttribute('href', bmp._alphaMaskUrl);
        mImg.setAttribute('width', String(bmp.width));
        mImg.setAttribute('height', String(bmp.height));
        mImg.setAttribute('preserveAspectRatio', 'none');
        maskEl.appendChild(mImg);
        this._vm.defsEl.appendChild(maskEl);
        imgEl.setAttribute('mask', `url(#${maskId})`);
      }
      const slot = {
        depth: d,
        charId: 0,
        isDynamic: true,
        obj: null,
        bitmapData: bmp,
        bitmapRev: bmp._rev,
        svgEl: imgEl,
        svgOuter: imgEl,
        matrix: null,
        bbox: [0, 0, bmp.width, bmp.height],
        maskId: null,
      };
      this._hasAttachedBitmaps = true;
      if (typeof bmp._attachOwner === 'function') bmp._attachOwner(this);
      this._childrenByDepth.set(d, slot);
      this._childrenDirty = true;
      this._markSubtreeDirty();
      this._markStepActive();
      this._vm._treeVersion++;
      const hostEl = this._dynamicLayerEl || this.svgEl;
      hostEl.appendChild(imgEl);
      if (isAscending || wasEmpty) {
        this._maxDomDepth = d;
      } else {
        this._reorderSvgChildren();
      }
    }

    removeMovieClip() {
      if (!this._parent) return;
      this._parent._removeSlotAtDepth(this._depth);
    }

    swapDepths(targetOrDepth) {
      if (!this._parent) return;
      const parent = this._parent;
      const mySlot = parent._childrenByDepth.get(this._depth);
      if (!mySlot) return;
      let targetDepth;
      if (targetOrDepth && targetOrDepth._isMovieClip && targetOrDepth._parent === parent) {
        targetDepth = targetOrDepth._depth;
      } else {
        targetDepth = Math.floor(Number(targetOrDepth) || 0) + AS_DEPTH_OFFSET;
      }
      if (targetDepth === this._depth) return;
      const otherSlot = parent._childrenByDepth.get(targetDepth);
      parent._childrenByDepth.delete(this._depth);
      if (otherSlot) {
        otherSlot.depth = this._depth;
        if (otherSlot.obj) otherSlot.obj._depth = this._depth;
        parent._childrenByDepth.set(this._depth, otherSlot);
      }
      mySlot.depth = targetDepth;
      this._depth = targetDepth;
      mySlot.isDynamic = true;
      parent._childrenByDepth.set(targetDepth, mySlot);
      parent._childrenDirty = true;
      parent._reorderSvgChildren();
    }

    getNextHighestDepth() {
      let maxAs = 0;
      this._childrenByDepth.forEach((_, d) => {
        const asD = d - AS_DEPTH_OFFSET;
        if (asD >= maxAs) maxAs = asD + 1;
      });
      return maxAs;
    }

    createTextField(instanceName, depth, x, y, width, height) {
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      if (!this._childrenByDepth.has(d)) {
        if ((this._vm._liveClipCount || 0) >= MAX_LIVE_CLIPS || this._childrenByDepth.size >= MAX_CHILDREN_PER_CLIP) {
          return undefined;
        }
      }
      this._removeSlotAtDepth(d);
      const isAscending = this._maxDomDepth !== null && d > this._maxDomDepth;
      const wasEmpty = this._childrenByDepth.size === 0;
      const instName = instanceName !== undefined && instanceName !== null ? String(instanceName) : '';
      const def = {
        x: 0,
        y: 0,
        w: Math.max(1, Number(width) || 100),
        h: Math.max(1, Number(height) || 20),
        fs: 12,
        col: '#ffffff',
        t: '',
        v: '',
        al: 0,
        bd: false,
        ed: false,
        pw: false,
        ml: false,
        mx: 0,
      };
      const tf = new AVM1TextField(this._vm, 0, def, this, d, instName);
      tf._x = Number(x) || 0;
      tf._y = Number(y) || 0;
      tf._scriptModifiedTransform = true;
      tf.commitSvg();
      const slot = {
        depth: d,
        charId: 0,
        isDynamic: true,
        obj: tf,
        svgEl: tf.svgEl,
        svgOuter: tf.svgEl,
        matrix: null,
        bbox: null,
        maskId: null,
      };
      this._childrenByDepth.set(d, slot);
      this._childrenDirty = true;
      this._markSubtreeDirty();
      this._markStepActive();
      this._vm._treeVersion++;
      const hostEl = this._dynamicLayerEl || this.svgEl;
      hostEl.appendChild(tf.svgEl);
      if (isAscending || wasEmpty) {
        this._maxDomDepth = d;
      } else {
        this._reorderSvgChildren();
      }
      return tf;
    }

    getInstanceAtDepth(depth) {
      const d = Math.floor(Number(depth) || 0) + AS_DEPTH_OFFSET;
      const slot = this._childrenByDepth.get(d);
      return slot && slot.obj ? slot.obj : undefined;
    }

    getDepth() {
      return this._depth - AS_DEPTH_OFFSET;
    }

    setMask(maskClip) {
      if (this._maskClip) {
        const prev = this._maskClip;
        this._maskClip = null;
        if (prev._maskTargetClip === this) {
          prev._maskTargetClip = null;
          prev._lastVis = '';
          prev.commitSvg();
        }
      }
      if (this._maskClipPathEl) {
        if (this._maskClipPathEl.parentNode) {
          this._maskClipPathEl.parentNode.removeChild(this._maskClipPathEl);
        }
        this._maskClipPathEl = null;
      }
      this._maskClipPathId = null;
      if (this.svgEl && this.svgEl.removeAttribute) {
        this.svgEl.removeAttribute('clip-path');
      }
      if (!maskClip || !maskClip._isMovieClip || maskClip === this || maskClip._removed) {
        return;
      }
      if (maskClip._maskTargetClip && maskClip._maskTargetClip !== this) {
        maskClip._maskTargetClip.setMask(null);
      }
      const maskId = `avm1-dyn-mask-${++this._vm._maskCounter}`;
      const cp = createSvgEl(this._vm.doc, 'clipPath');
      cp.setAttribute('id', maskId);
      cp.setAttribute('data-swf-vm-def', '1');
      if (this._vm.defsEl) this._vm.defsEl.appendChild(cp);
      this._maskClip = maskClip;
      this._maskClipPathId = maskId;
      this._maskClipPathEl = cp;
      maskClip._maskTargetClip = this;
      maskClip._lastVis = '';
      maskClip.commitSvg();
      this._syncDynamicMask();
    }

    _syncDynamicMask() {
      if (!this._maskClip || !this._maskClipPathEl || !this._maskClipPathId || !this.svgEl) return;
      const invW = invertMatInto(_invMatScratch, this.getWorldMatrix());
      const relMat = mulMatInto(_relMatScratch, invW, this._maskClip.getWorldMatrix());
      const relStr = `matrix(${fmtNum(relMat[0])} ${fmtNum(relMat[1])} ${fmtNum(relMat[2])} ${fmtNum(relMat[3])} ${fmtNum(relMat[4])} ${fmtNum(relMat[5])})`;
      if (this._maskClipPathEl.replaceChildren) {
        this._maskClipPathEl.replaceChildren();
      } else {
        while (this._maskClipPathEl.firstChild) this._maskClipPathEl.removeChild(this._maskClipPathEl.firstChild);
      }
      this._vm._populateClipPathFromElement(this._maskClipPathEl, this._maskClip.svgEl, relStr, true);
      this.svgEl.setAttribute('clip-path', `url(#${this._maskClipPathId})`);
    }

    hitTest(arg0, arg1, shapeFlag) {
      if (this._removed) return false;
      const maths = _getMathsEngine();
      if (typeof arg0 === 'string' && arg1 === undefined) {
        const resolved = this._vm._resolveTargetPath(arg0, this);
        if (resolved && resolved._isMovieClip) arg0 = resolved;
        else return false;
      }
      if (arg0 && arg0._isMovieClip) {
        if (arg0._removed) return false;
        const vm = this._vm;
        if (vm) vm._dbgHitClipCalls = (vm._dbgHitClipCalls || 0) + 1;
        const a = this.getWorldBBox(true);
        const b = arg0.getWorldBBox(true);
        let hit = false;
        if ((a.w !== 0 || a.h !== 0) && (b.w !== 0 || b.h !== 0)) {
          hit = (maths && typeof maths.aabbOverlap2D === 'function')
            ? maths.aabbOverlap2D(a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h)
            : (a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y);
        }
        if (vm) {
          if (hit) vm._dbgHitClipHits = (vm._dbgHitClipHits || 0) + 1;
          if (vm._dbgClipHitPairs) {
            const pKey = `${this.getTargetPath()} -> ${arg0.getTargetPath()}`;
            let rec = vm._dbgClipHitPairs.get(pKey);
            if (!rec && vm._dbgClipHitPairs.size < 32) {
              rec = { calls: 0, hits: 0 };
              vm._dbgClipHitPairs.set(pKey, rec);
            }
            if (rec) {
              rec.calls++;
              if (hit) rec.hits++;
            }
          }
        }
        return hit;
      }
      const px = Number(arg0);
      const py = Number(arg1);
      if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
      const vmPt = this._vm;
      if (vmPt) vmPt._dbgHitPtCalls = (vmPt._dbgHitPtCalls || 0) + 1;
      const bb = this.getWorldBBox(true);
      if (bb.w === 0 && bb.h === 0) return false;
      const inBBox = (maths && typeof maths.aabbContainsPt2D === 'function')
        ? maths.aabbContainsPt2D(bb.x, bb.y, bb.w, bb.h, px, py)
        : (px >= bb.x && px <= bb.x + bb.w && py >= bb.y && py <= bb.y + bb.h);
      if (!inBBox) return false;
      // Pure-JS zero-reflow shape-accurate W3C SVG vector hit-test:
      // Works identically on <defs> shapes, _visible=false clips, Drawing API paths, and headless Node
      // without triggering browser LayoutObject dependencies or forced style/layout recalculations.
      if (shapeFlag && typeof S.testSvgGeomPoint === 'function') {
        const vm = this._vm;
        const prog = vm.program || {};
        let testedAny = false;

        const getGeoms = (el) => {
          if (!el) return EMPTY_ARR;
          if (el._hitGeomCache) return el._hitGeomCache;
          const list = typeof el.querySelectorAll === 'function'
            ? Array.from(el.querySelectorAll('path, circle, ellipse, rect, polygon, polyline'))
            : [];
          el._hitGeomCache = list;
          return list;
        };

        const testShapeChar = (charId, sx, sy) => {
          const sh = vm._resolveShapeDef ? vm._resolveShapeDef(charId) : (prog.sh && prog.sh[charId]);
          if (sh && Array.isArray(sh.p)) {
            if (!sh._hitPrims) {
              sh._hitPrims = S.compileSwfPrimitivesForHitTest(sh.p);
            }
            if (sh._hitPrims.length > 0) {
              testedAny = true;
              return S.testCompiledHitPrims(sh._hitPrims, sx, sy);
            }
          }
          const mo = prog.mo && prog.mo[charId];
          if (mo && mo.s) {
            if (!mo._hitPrims) {
              mo._hitPrims = S.compileSwfPrimitivesForHitTest([[mo.s, mo.sf || 'none', mo.st || 'none', mo.sw || 1]]);
            }
            if (mo._hitPrims.length > 0) {
              testedAny = true;
              return S.testCompiledHitPrims(mo._hitPrims, sx, sy);
            }
          }
          const defG = vm._shapeDefsMap.get(charId);
          if (defG) {
            const geoms = getGeoms(defG);
            for (let j = 0; j < geoms.length; j++) {
              testedAny = true;
              if (S.testSvgGeomPoint(geoms[j], sx, sy)) return true;
            }
          }
          return false;
        };

        const testClip = (clip, depth) => {
          if (!clip || clip._removed || depth > 16) return false;
          if (clip !== this) {
            const cbb = clip.getWorldBBox(true);
            if (
              (cbb.w === 0 && cbb.h === 0) ||
              !(maths && typeof maths.aabbContainsPt2D === 'function'
                ? maths.aabbContainsPt2D(cbb.x, cbb.y, cbb.w, cbb.h, px, py)
                : (px >= cbb.x && px <= cbb.x + cbb.w && py >= cbb.y && py <= cbb.y + cbb.h))
            ) {
              return false;
            }
          }
          const inv = invertMatInto(_invMatScratch, clip.getWorldMatrix());
          const lx = inv[0] * px + inv[2] * py + inv[4];
          const ly = inv[1] * px + inv[3] * py + inv[5];

          if (clip._drawGroup && clip._drawGroup.children) {
            const dKids = clip._drawGroup.children;
            for (let i = 0; i < dKids.length; i++) {
              testedAny = true;
              if (S.testSvgGeomPoint(dKids[i], lx, ly)) return true;
            }
          }

          const kids = clip._getChildrenSnapshot();
          for (let i = 0; i < kids.length; i++) {
            const slot = kids[i];
            if (!slot || slot.clipDepth) continue;
            if (slot.obj && slot.obj._isMovieClip) {
              if (testClip(slot.obj, depth + 1)) return true;
            } else if (slot.obj && slot.obj._isButton) {
              const btnBb = slot.obj.getWorldBBox ? slot.obj.getWorldBBox() : null;
              if (btnBb && (btnBb.w > 0 || btnBb.h > 0)) {
                testedAny = true;
                if (px >= btnBb.x && px <= btnBb.x + btnBb.w && py >= btnBb.y && py <= btnBb.y + btnBb.h) {
                  return true;
                }
              }
            } else if (!slot.obj) {
              let sx = lx;
              let sy = ly;
              if (slot.matrix) {
                const invS = invertMatInto(_invMatScratch2, slot.matrix);
                sx = invS[0] * lx + invS[2] * ly + invS[4];
                sy = invS[1] * lx + invS[3] * ly + invS[5];
              }
              if (testShapeChar(slot.charId, sx, sy)) return true;
              if (!vm._shapeDefsMap.has(slot.charId) && !(prog.sh && prog.sh[slot.charId] && prog.sh[slot.charId].p) && slot.svgEl) {
                const geoms = getGeoms(slot.svgEl);
                for (let j = 0; j < geoms.length; j++) {
                  testedAny = true;
                  if (S.testSvgGeomPoint(geoms[j], sx, sy)) return true;
                }
              }
            }
          }
          return false;
        };

        if (testClip(this, 0)) {
          if (vmPt) vmPt._dbgHitPtHits = (vmPt._dbgHitPtHits || 0) + 1;
          return true;
        }
        if (testedAny) return false;
      }
      if (vmPt) vmPt._dbgHitPtHits = (vmPt._dbgHitPtHits || 0) + 1;
      return true;
    }

    getBounds(targetSpace) {
      if (!targetSpace || !targetSpace._isMovieClip || targetSpace === this) {
        const lb = this.getLocalBBox(0, true);
        return { xMin: lb.x, xMax: lb.x + lb.w, yMin: lb.y, yMax: lb.y + lb.h };
      }
      const bb = this.getWorldBBox(true);
      const x1 = bb.x, y1 = bb.y, x2 = bb.x + bb.w, y2 = bb.y + bb.h;
      const inv = invertMatInto(_invMatScratch, targetSpace.getWorldMatrix());
      const m0 = inv[0], m1 = inv[1], m2 = inv[2], m3 = inv[3], m4 = inv[4], m5 = inv[5];
      const px1 = m0 * x1 + m2 * y1 + m4, py1 = m1 * x1 + m3 * y1 + m5;
      const px2 = m0 * x2 + m2 * y1 + m4, py2 = m1 * x2 + m3 * y1 + m5;
      const px3 = m0 * x1 + m2 * y2 + m4, py3 = m1 * x1 + m3 * y2 + m5;
      const px4 = m0 * x2 + m2 * y2 + m4, py4 = m1 * x2 + m3 * y2 + m5;
      let minX = px1, maxX = px1, minY = py1, maxY = py1;
      if (px2 < minX) minX = px2; if (px2 > maxX) maxX = px2;
      if (px3 < minX) minX = px3; if (px3 > maxX) maxX = px3;
      if (px4 < minX) minX = px4; if (px4 > maxX) maxX = px4;
      if (py2 < minY) minY = py2; if (py2 > maxY) maxY = py2;
      if (py3 < minY) minY = py3; if (py3 > maxY) maxY = py3;
      if (py4 < minY) minY = py4; if (py4 > maxY) maxY = py4;
      return { xMin: minX, xMax: maxX, yMin: minY, yMax: maxY };
    }

    localToGlobal(pt) {
      if (!pt || typeof pt !== 'object') return;
      const m = this.getWorldMatrix();
      const x = Number(pt.x) || 0;
      const y = Number(pt.y) || 0;
      pt.x = m[0] * x + m[2] * y + m[4];
      pt.y = m[1] * x + m[3] * y + m[5];
    }

    globalToLocal(pt) {
      if (!pt || typeof pt !== 'object') return;
      const inv = invertMatInto(_invMatScratch, this.getWorldMatrix());
      const x = Number(pt.x) || 0;
      const y = Number(pt.y) || 0;
      pt.x = inv[0] * x + inv[2] * y + inv[4];
      pt.y = inv[1] * x + inv[3] * y + inv[5];
    }

    // --- Flash Drawing API -> Pure W3C SVG <path> ---
    _ensureDrawLayer() {
      if (!this._drawGroup) {
        this._drawGroup = createSvgEl(this._vm.doc, 'g');
        this._drawGroup.setAttribute('data-avm1-draw', '1');
        const hostEl = this._dynamicLayerEl || this.svgEl;
        hostEl.appendChild(this._drawGroup);
      }
      if (!this._drawState) {
        this._drawState = {
          stroke: 'none', strokeWidth: 0, strokeAlpha: 1,
          fill: 'none', fillAlpha: 1,
          curX: 0, curY: 0, pathD: '', pathEl: null
        };
      }
    }

    _expandDrawBBox(x, y) {
      if (!this._drawBBox) {
        this._drawBBox = { x, y, w: 1, h: 1 };
      } else {
        const x2 = Math.max(this._drawBBox.x + this._drawBBox.w, x);
        const y2 = Math.max(this._drawBBox.y + this._drawBBox.h, y);
        const x1 = Math.min(this._drawBBox.x, x);
        const y1 = Math.min(this._drawBBox.y, y);
        this._drawBBox = { x: x1, y: y1, w: Math.max(1, x2 - x1), h: Math.max(1, y2 - y1) };
      }
      this._markSubtreeDirty();
    }

    _flushDrawPath() {
      if (!this._drawState || !this._drawState.pathD) return;
      const st = this._drawState;
      if (st.pathEl) {
        st.pathEl.setAttribute('d', st.pathD);
        st.pathEl = null;
        st.pathD = '';
        return;
      }
      const existingCount = (this._drawGroup.children && this._drawGroup.children.length) || 0;
      if (existingCount >= MAX_DRAW_PATHS) {
        st.pathD = '';
        return;
      }
      const p = createSvgEl(this._vm.doc, 'path');
      p.setAttribute('d', st.pathD);
      p.setAttribute('fill', st.fill);
      if (st.fill !== 'none' && st.fillAlpha < 1) p.setAttribute('fill-opacity', fmtNum(st.fillAlpha));
      p.setAttribute('stroke', st.stroke);
      if (st.stroke !== 'none') {
        p.setAttribute('stroke-width', fmtNum(st.strokeWidth || 1));
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-linejoin', 'round');
        if (st.strokeAlpha < 1) p.setAttribute('stroke-opacity', fmtNum(st.strokeAlpha));
      }
      this._drawGroup.appendChild(p);
      st.pathD = '';
    }

    _syncLiveStrokePath() {
      const st = this._drawState;
      if (!st || !st.pathD) return;
      if (!st.pathEl) {
        const existingCount = (this._drawGroup.children && this._drawGroup.children.length) || 0;
        if (existingCount >= MAX_DRAW_PATHS) {
          st.pathD = '';
          return;
        }
        const p = createSvgEl(this._vm.doc, 'path');
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', st.stroke);
        if (st.stroke !== 'none') {
          p.setAttribute('stroke-width', fmtNum(st.strokeWidth || 1));
          p.setAttribute('stroke-linecap', 'round');
          p.setAttribute('stroke-linejoin', 'round');
          if (st.strokeAlpha < 1) p.setAttribute('stroke-opacity', fmtNum(st.strokeAlpha));
        }
        this._drawGroup.appendChild(p);
        st.pathEl = p;
      }
      st.pathEl.setAttribute('d', st.pathD);
      if (st.pathD.length > 16384) {
        st.pathEl = null;
        st.pathD = '';
      }
    }

    clear() {
      if (this._drawGroup) this._drawGroup.replaceChildren();
      this._drawState = null;
      this._drawBBox = null;
      this._markSubtreeDirty();
    }

    lineStyle(thickness, rgb, alpha) {
      this._ensureDrawLayer();
      this._flushDrawPath();
      if (thickness === undefined || thickness === null) {
        this._drawState.stroke = 'none';
        this._drawState.strokeWidth = 0;
      } else {
        const hex = '#' + ((Number(rgb) || 0) & 0xffffff).toString(16).padStart(6, '0');
        this._drawState.stroke = hex;
        this._drawState.strokeWidth = Math.max(0.5, Number(thickness) || 1);
        this._drawState.strokeAlpha = alpha !== undefined ? Math.max(0, Math.min(1, Number(alpha) / 100)) : 1;
      }
    }

    beginFill(rgb, alpha) {
      this._ensureDrawLayer();
      this._flushDrawPath();
      const hex = '#' + ((Number(rgb) || 0) & 0xffffff).toString(16).padStart(6, '0');
      this._drawState.fill = hex;
      this._drawState.fillAlpha = alpha !== undefined ? Math.max(0, Math.min(1, Number(alpha) / 100)) : 1;
    }

    endFill() {
      if (!this._drawState) return;
      this._flushDrawPath();
      this._drawState.fill = 'none';
    }

    moveTo(x, y) {
      this._ensureDrawLayer();
      const nx = Number(x) || 0, ny = Number(y) || 0;
      this._drawState.curX = nx;
      this._drawState.curY = ny;
      this._drawState.pathD += `M ${fmtNum(nx)} ${fmtNum(ny)} `;
      this._expandDrawBBox(nx, ny);
    }

    lineTo(x, y) {
      this._ensureDrawLayer();
      const nx = Number(x) || 0, ny = Number(y) || 0;
      if (!this._drawState.pathD) {
        this._drawState.pathD = `M ${fmtNum(this._drawState.curX)} ${fmtNum(this._drawState.curY)} `;
      }
      this._drawState.pathD += `L ${fmtNum(nx)} ${fmtNum(ny)} `;
      this._drawState.curX = nx;
      this._drawState.curY = ny;
      this._expandDrawBBox(nx, ny);
      if (this._drawState.fill === 'none') this._syncLiveStrokePath();
    }

    curveTo(cx, cy, ax, ay) {
      this._ensureDrawLayer();
      const ncx = Number(cx) || 0, ncy = Number(cy) || 0;
      const nax = Number(ax) || 0, nay = Number(ay) || 0;
      if (!this._drawState.pathD) {
        this._drawState.pathD = `M ${fmtNum(this._drawState.curX)} ${fmtNum(this._drawState.curY)} `;
      }
      this._drawState.pathD += `Q ${fmtNum(ncx)} ${fmtNum(ncy)} ${fmtNum(nax)} ${fmtNum(nay)} `;
      this._drawState.curX = nax;
      this._drawState.curY = nay;
      this._expandDrawBBox(ncx, ncy);
      this._expandDrawBBox(nax, nay);
      if (this._drawState.fill === 'none') this._syncLiveStrokePath();
    }

    destroy() {
      if (this._removed) return;
      this._removed = true;
      this._vm._liveClipCount = Math.max(0, (this._vm._liveClipCount || 1) - 1);
      this._fireClipEvents(CE_UNLOAD);
      if (typeof this._vars.onUnload === 'function') {
        try { this._vm._invokeValue(this._vars.onUnload, this, EMPTY_ARR); } catch (_) {}
      }
      if (this._pointerBound) {
        this.svgEl.removeEventListener('pointerdown', this._onPtrDown);
        this.svgEl.removeEventListener('pointerup', this._onPtrUp);
        this.svgEl.removeEventListener('pointerenter', this._onPtrEnter);
        this.svgEl.removeEventListener('pointerleave', this._onPtrLeave);
      }
      if (this._vm._dragClip === this) this._vm._dragClip = null;
      const kids = this._getChildrenSnapshot();
      for (let i = 0; i < kids.length; i++) {
        this._removeSlotAtDepth(kids[i].depth);
      }
      this._childrenSnapshot = EMPTY_ARR;
      this._childrenDirty = false;
    }
  }

  NS.AVM1MovieClip = AVM1MovieClip;
  if (typeof module !== "undefined" && module.exports) module.exports = { AVM1MovieClip };
})(typeof window !== "undefined" ? window : globalThis);
