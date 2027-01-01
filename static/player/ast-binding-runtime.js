/**
 * static/player/ast-binding-runtime.js
 *
 * St Joseph's AST Vector Media Player — 60 FPS Reactive Binding Evaluator, Emitters, Scopes & Energy Ledgers
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted peer module for ASTVectorPlayerEngine.
 * Zero external dependencies; loaded before ast-engine.js.
 * All methods execute with `this` bound to the ASTVectorPlayerEngine instance.
 */

(function (global) {
  'use strict';

  const _EMPTY_AST_MATH = Object.create(null);
  const _getAstMath = () => global.AstMath || (typeof window !== 'undefined' ? window.AstMath : undefined) || _EMPTY_AST_MATH;
  const _getAST3D = () => global.AST3DEngine || (typeof window !== 'undefined' ? window.AST3DEngine : undefined);
  const _getASTMaths = () => global.ASTMathsEngine || (typeof window !== 'undefined' ? window.ASTMathsEngine : undefined);

  const _NATIVE_BLEND_CSS_MAP = Object.freeze({
    normal: '', none: '', layer: '', '0': '', '1': '', '2': '',
    multiply: 'multiply', '3': 'multiply',
    screen: 'screen', '4': 'screen',
    lighten: 'lighten', '5': 'lighten',
    darken: 'darken', '6': 'darken',
    difference: 'difference', '7': 'difference',
    add: 'plus-lighter', 'plus-lighter': 'plus-lighter', '8': 'plus-lighter',
    subtract: 'difference', '9': 'difference',
    invert: 'exclusion', exclusion: 'exclusion', '10': 'exclusion',
    overlay: 'overlay', '13': 'overlay',
    hardlight: 'hard-light', 'hard-light': 'hard-light', '14': 'hard-light',
    'soft-light': 'soft-light', softlight: 'soft-light',
    'color-dodge': 'color-dodge', 'color-burn': 'color-burn',
    hue: 'hue', saturation: 'saturation', color: 'color', luminosity: 'luminosity',
  });

  function _applyNativeBlendMode(node, val) {
    if (!node) return;
    const key = val === null || val === undefined || val === '' ? '' : String(val).trim().toLowerCase();
    const cssVal = key && Object.prototype.hasOwnProperty.call(_NATIVE_BLEND_CSS_MAP, key)
      ? _NATIVE_BLEND_CSS_MAP[key]
      : '';
    if (node._lastBlendCss === cssVal) return;
    node._lastBlendCss = cssVal;
    if (node.style) {
      node.style.mixBlendMode = cssVal;
    } else if (typeof node.setAttribute === 'function') {
      const prevStyle = typeof node.getAttribute === 'function' ? String(node.getAttribute('style') || '') : '';
      const stripped = prevStyle.replace(/mix-blend-mode\s*:[^;]+;?/gi, '').trim();
      const nextStyle = cssVal
        ? (stripped ? stripped.replace(/;?$/, ';') + 'mix-blend-mode:' + cssVal + ';' : 'mix-blend-mode:' + cssVal + ';')
        : stripped;
      if (nextStyle) node.setAttribute('style', nextStyle);
      else if (typeof node.removeAttribute === 'function') node.removeAttribute('style');
    }
  }

  // Fallback per-element dirty-check cache when ASTSharedRenderBoundary is not loaded
  let _fallbackDomCache = new WeakMap();
  function _getFallbackCache(node) {
    let rec = _fallbackDomCache.get(node);
    if (!rec) {
      rec = Object.create(null);
      _fallbackDomCache.set(node, rec);
    }
    return rec;
  }
  function _setFallbackAttr(node, attr, val) {
    const str = String(val);
    const rec = _getFallbackCache(node);
    const key = 'a:' + attr;
    if (rec[key] === str) return false;
    rec[key] = str;
    if (typeof node.setAttribute === 'function') node.setAttribute(attr, str);
    return true;
  }
  function _setFallbackText(node, val) {
    const str = String(val);
    const rec = _getFallbackCache(node);
    if (rec.t === str) return false;
    rec.t = str;
    if (!rec._trHint && typeof node.setAttribute === 'function') {
      rec._trHint = true;
      const tag = node.tagName ? node.tagName.toLowerCase() : '';
      if (tag === 'text' || tag === 'tspan') {
        const cur = typeof node.getAttribute === 'function' ? node.getAttribute('text-rendering') : null;
        if (!cur || cur === 'geometricPrecision') node.setAttribute('text-rendering', 'optimizeSpeed');
      }
    }
    node.textContent = str;
    return true;
  }

  class ASTBindingRuntimeMethods {
  invalidateBindingDomCache() {
    _fallbackDomCache = new WeakMap();
    this._bindingTickCount = 0;
    this._lastTextFlushVarsVer = -1;
    if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.invalidateDomCache === 'function') {
      global.ASTSharedRenderBoundary.invalidateDomCache();
    }
  }

  applyBindings(t, dt = 0.016, isTickStep = false) {
    // When the lazy-loaded pure-SVG AVM1 Micro-VM is driving an SWF cartridge, delegate frame stepping cleanly to it
    // and bypass static declarative DOM binding overwrites so ASTAVM1Runtime owns #avm1-root.
    if (this._avm1Vm && this._avm1Vm._mounted) {
      if (isTickStep && this.isPlaying) {
        this._avm1Vm.step(dt * (this.speed || 1.0));
      }
      return;
    }
    if (this._pico8Vm && this._pico8Vm._mounted) {
      if (isTickStep && this.isPlaying) {
        this._pico8Vm.step(dt * (this.speed || 1.0));
      }
      return;
    }
    if (this._bbcVm && this._bbcVm._mounted) {
      if (isTickStep && this.isPlaying) {
        this._bbcVm.step(dt * (this.speed || 1.0));
      }
      return;
    }
    if (this._avm1VmPending || this._pico8VmPending || this._bbcVmPending) {
      return;
    }

    const isFilmOrVideo = Boolean(this.scene && (this.scene.type === 'Film' || this.scene.cartridgeType === 'Film' || this.scene.video || this.scene.hasVideo));
    const isSim = !isFilmOrVideo && Boolean(this.isContinuousSim || (this.scene && (this.scene.type === 'Sim' || this.scene.cartridgeType === 'Sim')));
    const effectiveT = (isSim && this.vars && typeof this.vars.simClock === 'number') ? this.vars.simClock : t;
    this.updateComputedVars(effectiveT);

    if (isTickStep && this.isPlaying && this.activeVarBindings && this.activeVarBindings.length > 0 && this.vars) {
      const v = this.vars;
      const clampedDt = (typeof dt === 'number' && dt > 0) ? (dt > 0.1 ? 0.1 : dt) : 0.016666666666666666;
      v.sim_dt = clampedDt;
      v.sim_scale = clampedDt * 60;
      let varChanged = false;
      for (let i = 0; i < this.activeVarBindings.length; i++) {
        const vb = this.activeVarBindings[i];
        try {
          if (vb.whenFn) {
            const cond = Boolean(vb.whenFn(effectiveT, v, v, Math));
            if (vb.edge === 'enter') {
              if (!cond) {
                vb.lastEdge = false;
                continue;
              }
              if (vb.lastEdge) continue;
              vb.lastEdge = true;
            } else if (!cond) {
              continue;
            }
          }
          const nextVal = vb.evalFn(effectiveT, v, v, Math);
          if (nextVal !== undefined && (typeof nextVal !== 'number' || Number.isFinite(nextVal))) {
            if (v[vb.varName] !== nextVal) {
              v[vb.varName] = nextVal;
              varChanged = true;
            }
          }
        } catch (_) {}
      }
      if (varChanged) {
        this.updateComputedVars(effectiveT);
      }
    }

    if (!this._isMounting && this._container && (this._mountedSceneId !== this.activePresetId || this._mountedContainer !== this._container)) {
      if (this.scene) {
        this.mountSceneAsset(this.scene, this._container);
      }
    }

    const sceneCam = this.scene && this.scene.camera;
    const camera = this._cameraFrame || (this._cameraFrame = { distance: 500, pitch: 20, yaw: 0, roll: 0, fov: 60 });
    camera.distance = (sceneCam && sceneCam.distance !== undefined) ? sceneCam.distance : 500;
    camera.pitch = (sceneCam && sceneCam.pitch !== undefined) ? sceneCam.pitch : 20;
    camera.yaw = (sceneCam && sceneCam.yaw !== undefined) ? sceneCam.yaw : 0;
    camera.roll = (sceneCam && sceneCam.roll !== undefined) ? sceneCam.roll : 0;
    camera.fov = (sceneCam && sceneCam.fov !== undefined) ? sceneCam.fov : 60;

    if (typeof camera.yaw === 'string' || typeof camera.pitch === 'string') {
      const v = this.vars || {};
      const prevClock = v.clock;
      v.clock = this.realtimeSec != null ? this.realtimeSec : (effectiveT * (this.durationSec || 12.0));
      if (typeof camera.yaw === 'string') {
        try {
          if (this._camYawSrc !== camera.yaw) {
            this._camYawSrc = camera.yaw;
            this._camYawFn = this.compileAstFn(camera.yaw);
          }
          if (typeof this._camYawFn === 'function') camera.yaw = this._camYawFn(effectiveT, v, this.computed || v, Math);
        } catch {}
      }
      if (typeof camera.pitch === 'string') {
        try {
          if (this._camPitchSrc !== camera.pitch) {
            this._camPitchSrc = camera.pitch;
            this._camPitchFn = this.compileAstFn(camera.pitch);
          }
          if (typeof this._camPitchFn === 'function') camera.pitch = this._camPitchFn(effectiveT, v, this.computed || v, Math);
        } catch {}
      }
      if (prevClock !== undefined) v.clock = prevClock;
    }
    const totalScale = Math.max(0.2, Math.min(4.0, (this.cameraOrbit ? this.cameraOrbit.distanceScale : 1.0)));

    const hasSoftware3D = Boolean(this.active3DItems && this.active3DItems.length > 0);
    if (this._container && this._container.style) {
      let nextTransform = '';
      let nextTransition = '';
      if (!hasSoftware3D && (this.cameraOrbit && (this.cameraOrbit.yawOffset !== 0 || this.cameraOrbit.pitchOffset !== 0 || this.cameraOrbit.distanceScale !== 1.0))) {
        const orbitYaw = Math.max(-45, Math.min(45, this.cameraOrbit.yawOffset));
        const orbitPitch = Math.max(-45, Math.min(45, this.cameraOrbit.pitchOffset));
        nextTransform = `perspective(800px) rotateX(${orbitPitch.toFixed(1)}deg) rotateY(${orbitYaw.toFixed(1)}deg) scale(${totalScale.toFixed(2)})`;
        nextTransition = this.isOrbitDragging ? 'none' : 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)';
      }
      if (this._lastOrbitTransform !== nextTransform) {
        this._lastOrbitTransform = nextTransform;
        if (nextTransform) {
          this._container.style.transformOrigin = '400px 240px';
          this._container.style.transformBox = 'view-box';
        }
        this._container.style.transform = nextTransform;
      }
      if (this._lastOrbitTransition !== nextTransition) {
        this._lastOrbitTransition = nextTransition;
        this._container.style.transition = nextTransition;
      }
    }

    // Sync ASTMathsEngine register bank & non-clock var version once per frame
    const accel = this._mathsAccelerator || null;
    const frameVarsVersion = accel ? accel.syncVars(this.vars || {}, effectiveT, dt).varsVersion : -1;

    // 15 Hz (every 4th frame) HUD <text> write throttle during continuous 60 Hz animation ticks.
    // Discrete user interactions (!isTickStep), first commit, or discrete var changes ALWAYS flush immediately.
    if (isTickStep) {
      this._bindingTickCount = ((this._bindingTickCount || 0) + 1) | 0;
    }
    const allowContinuousTextFlush = !isTickStep || ((this._bindingTickCount & 3) === 0);

    // Evaluate 2D reactive bindings BEFORE 3D node projection so newly revealed 3D nodes/groups
    // have display="inline" and visibility state updated on the exact same frame.
    if (this.activeBindings && this.activeBindings.length) {
      const v = this.vars || {};
      const renderBoundary = global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.commitBindingValue === 'function'
        ? global.ASTSharedRenderBoundary
        : null;
      const varsVersion = frameVarsVersion;
      if (accel) {
        // Fast zero-GC typed-array batch pass: skip kernel.step() completely when all batch slots are
        // var-only and no watched var changed since the last synced version.
        if (accel.kernel && accel.slotCount > 0 && (accel.hasTimeDependentBatchSlots || accel.kernelSteppedVersion !== varsVersion)) {
          const stepRes = accel.kernel.step();
          accel.kernelSteppedVersion = varsVersion;
          const dirtyList = accel.kernel.dirtyIndices;
          const slotMap = accel.slotToBindingIdx;
          const dirtyCount = stepRes.dirtyCount;
          for (let d = 0; d < dirtyCount; d++) {
            const slotIdx = dirtyList[d];
            const b = this.activeBindings[slotMap[slotIdx]];
            if (!b || !b.node) continue;
            const val = accel.formatSlotValue(slotIdx);
            if (b.lastVal !== val) {
              b.lastVal = val;
              if (renderBoundary) {
                renderBoundary.commitBindingValue(b.node, b.attr, val);
              } else if (b.attr === 'mix-blend-mode' || b.attr === 'blend-mode' || b.attr === 'blend') {
                _applyNativeBlendMode(b.node, val);
              } else {
                const safeVal = typeof val === 'number' && !Number.isFinite(val) ? 0 : val;
                _setFallbackAttr(b.node, b.attr, safeVal);
              }
            }
          }
        }
      }

      // Select minimal binding index list:
      // - With accelerator & vars unchanged: ONLY time-dependent non-batch bindings (0 iterations on static scenes!)
      // - With accelerator & vars changed: ONLY non-batch bindings (batch slots already handled above)
      // - Without accelerator: full legacy loop over all activeBindings
      const needAllNonBatch = !accel || accel.allNonBatchSyncedVersion !== varsVersion;
      const indexList = accel
        ? (needAllNonBatch ? accel.nonBatchIndices : accel.nonBatchTimeDepIndices)
        : null;
      const loopLen = indexList ? indexList.length : this.activeBindings.length;

      if (loopLen > 0) {
        const whenCache = this._whenEvalCache;
        if (whenCache) whenCache.fill(-1);
        for (let k = 0; k < loopLen; k++) {
          const b = this.activeBindings[indexList ? indexList[k] : k];
          if (!b || !b.node) continue;
          const isTextAttr = b.attr === 'textContent' || b.attr === 'text' || b.attr === 'wrapped-text';
          if (isTextAttr && b._isTimeDependent !== false && !allowContinuousTextFlush && b._textCommittedOnce) {
            continue;
          }
          try {
            if (b.whenFn) {
              const wgId = b.whenGroupId;
              let allowed;
              if (whenCache && wgId >= 0 && wgId < whenCache.length) {
                const cached = whenCache[wgId];
                if (cached !== -1) {
                  allowed = cached === 1;
                } else {
                  allowed = Boolean(b.whenFn(effectiveT, v, v, Math));
                  whenCache[wgId] = allowed ? 1 : 0;
                }
              } else {
                allowed = Boolean(b.whenFn(effectiveT, v, v, Math));
              }
              if (!allowed) {
                if (accel && b._isTimeDependent === false) b._lastVarsVersion = varsVersion;
                continue;
              }
            }
            let val;
            if (b.affine) {
              const num = b.affine.m * effectiveT + b.affine.c;
              if (b.matrixBuf) {
                const mb = b.matrixBuf;
                if (b.affine.transform === 'translateX') {
                  mb[0] = 1; mb[1] = 0; mb[2] = 0; mb[3] = 1; mb[4] = num; mb[5] = 0;
                } else if (b.affine.transform === 'translateY') {
                  mb[0] = 1; mb[1] = 0; mb[2] = 0; mb[3] = 1; mb[4] = 0; mb[5] = num;
                } else if (b.affine.transform === 'rotate') {
                  const rad = num * (Math.PI / 180);
                  const cos = Math.cos(rad);
                  const sin = Math.sin(rad);
                  mb[0] = cos; mb[1] = sin; mb[2] = -sin; mb[3] = cos;
                  if (b.affine.originX != null && b.affine.originY != null) {
                    const cx = b.affine.originX;
                    const cy = b.affine.originY;
                    mb[4] = cx - cx * cos + cy * sin;
                    mb[5] = cy - cx * sin - cy * cos;
                  } else {
                    mb[4] = 0; mb[5] = 0;
                  }
                }
                val = `matrix(${mb[0]},${mb[1]},${mb[2]},${mb[3]},${mb[4]},${mb[5]})`;
              } else {
                val = num;
              }
            } else {
              val = b.evalFn(effectiveT, v, Math, v);
            }
            if (accel && b._isTimeDependent === false) {
              b._lastVarsVersion = varsVersion;
            }
            if (isTextAttr) b._textCommittedOnce = true;
            if (b.lastVal !== val) {
              b.lastVal = val;
              if (renderBoundary) {
                renderBoundary.commitBindingValue(b.node, b.attr, val);
              } else if (isTextAttr) {
                _setFallbackText(b.node, val);
              } else if (b.attr === 'mix-blend-mode' || b.attr === 'blend-mode' || b.attr === 'blend') {
                _applyNativeBlendMode(b.node, val);
              } else {
                const safeVal = typeof val === 'number' && !Number.isFinite(val) ? 0 : val;
                _setFallbackAttr(b.node, b.attr, safeVal);
              }
            }
          } catch (err) {}
        }
      }
      if (accel && needAllNonBatch) {
        accel.allNonBatchSyncedVersion = varsVersion;
      }
      if (allowContinuousTextFlush && frameVarsVersion >= 0) {
        this._lastTextFlushVarsVer = frameVarsVersion;
      }
    }

    if (hasSoftware3D) {
      const _3d = _getAST3D();
      if (_3d && typeof _3d.renderSoftware3D === 'function') {
        _3d.renderSoftware3D.call(this, effectiveT, camera, frameVarsVersion);
      }
    }

    // Generic declarative emitter expressions (:phase-expr, :clamp-x-expr, :count-expr, :speed-expr)
    if (this.emitters && this.emitters.size > 0) {
      const v = this.vars || {};
      const _M = _getAstMath();
      for (const em of this.emitters.values()) {
        if (em._phaseEval) {
          try {
            const nextPhase = String(em._phaseEval(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map) || 'gas').toLowerCase();
            if (nextPhase && nextPhase !== em.phaseState) {
              em.setPhaseState(nextPhase);
            }
          } catch (_) {}
        }
        if (em._clampXEval) {
          try {
            const nextClampX = Number(em._clampXEval(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
            if (Number.isFinite(nextClampX)) {
              em.clampToPistonX(nextClampX);
            }
          } catch (_) {}
        }
        if (em._countEval) {
          try {
            const nextCnt = Math.round(Number(em._countEval(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map)));
            if (Number.isFinite(nextCnt) && nextCnt !== em._lastCountEval) {
              em._lastCountEval = nextCnt;
              em.setCount(nextCnt);
            }
          } catch (_) {}
        }
        if (em._speedEval) {
          try {
            const nextSpd = Number(em._speedEval(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
            if (Number.isFinite(nextSpd) && Math.abs(nextSpd - em._lastSpeedEval) >= 2) {
              em._lastSpeedEval = nextSpd;
              em.setSpeed(nextSpd);
            }
          } catch (_) {}
        }
      }
    }

    // Update Zero-GC Live Vector Oscilloscopes (:scope) with per-slot cached coordinate tokens
    if (!this._isResetting && this.activeScopes && this.activeScopes.length > 0) {
      const v = this.vars || {};
      const _M = _getAstMath();
      for (let s = 0; s < this.activeScopes.length; s++) {
        const sc = this.activeScopes[s];
        if (accel && sc._isTimeDependent === false && sc._lastVarsVersion === frameVarsVersion && sc.hasLast) {
          continue;
        }
        try {
          const xv = Number(sc.evalX(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
          const yv = Number(sc.evalY(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
          if (accel && sc._isTimeDependent === false) sc._lastVarsVersion = frameVarsVersion;
          if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;

          const xSpan = Math.max(1e-6, sc.xMax - sc.xMin);
          const ySpan = Math.max(1e-6, sc.yMax - sc.yMin);
          if (sc.hasLast && xv < sc.lastSampleX - xSpan * 0.5) {
            sc.count = 0;
            sc.head = 0;
            sc.hasLast = false;
            if (sc.node) _setFallbackAttr(sc.node, 'points', '');
          }
          const minStepX = xSpan / Math.max(8, sc.capacity);
          const minStepY = ySpan * 0.015;
          const dx = Math.abs(xv - sc.lastSampleX);
          const dy = Math.abs(yv - sc.lastSampleY);

          if (!sc.hasLast || dx >= minStepX || dy >= minStepY) {
            const writeIdx = (sc.head + sc.count) % sc.capacity;
            if (sc.count < sc.capacity) {
              sc.count++;
            } else {
              sc.head = (sc.head + 1) % sc.capacity;
            }
            sc.rawX[writeIdx] = xv;
            sc.rawY[writeIdx] = yv;
            sc.lastSampleX = xv;
            sc.lastSampleY = yv;
            sc.hasLast = true;

            let nx = (xv - sc.xMin) / xSpan;
            let ny = (yv - sc.yMin) / ySpan;
            if (nx < 0) nx = 0; else if (nx > 1) nx = 1;
            if (ny < 0) ny = 0; else if (ny > 1) ny = 1;
            const px = sc.plotX + nx * sc.plotW;
            const py = sc.plotY + sc.plotH - ny * sc.plotH;
            if (!sc.slotTokens) sc.slotTokens = new Array(sc.capacity);
            sc.slotTokens[writeIdx] = `${px.toFixed(1)},${py.toFixed(1)}`;

            if (sc.node) {
              if (!sc._srHinted && typeof sc.node.setAttribute === 'function') {
                sc._srHinted = true;
                if (!sc.node.getAttribute || !sc.node.getAttribute('shape-rendering')) {
                  sc.node.setAttribute('shape-rendering', 'optimizeSpeed');
                }
              }
              const pts = sc.ptStrings;
              pts.length = sc.count;
              const cap = sc.capacity;
              const head = sc.head;
              const slots = sc.slotTokens;
              for (let k = 0; k < sc.count; k++) {
                pts[k] = slots[(head + k) % cap];
              }
              _setFallbackAttr(sc.node, 'points', pts.join(' '));
            }
          }
        } catch (_) {}
      }
    }

    // Update Zero-GC Conservation-Law & Energy-Ledger Meters (:ledger)
    if (this.activeLedgers && this.activeLedgers.length > 0) {
      const v = this.vars || {};
      const _M = _getAstMath();
      for (let l = 0; l < this.activeLedgers.length; l++) {
        const ld = this.activeLedgers[l];
        if (accel && ld._isTimeDependent === false && ld._lastVarsVersion === frameVarsVersion && ld.hasLast) {
          continue;
        }
        let total = 0;
        let changed = !ld.hasLast;
        const termCount = ld.evalFns.length;
        for (let ti = 0; ti < termCount; ti++) {
          let val = 0;
          try {
            val = Number(ld.evalFns[ti](effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
          } catch (_) { val = 0; }
          if (!Number.isFinite(val) || val < 0) val = 0;
          ld.values[ti] = val;
          total += val;
          if (!changed && Math.abs(val - ld.lastValues[ti]) > 1e-3) {
            changed = true;
          }
        }
        if (accel && ld._isTimeDependent === false) ld._lastVarsVersion = frameVarsVersion;
        if (changed) {
          let maxCap = total;
          if (ld.maxEvalFn) {
            try {
              const m = Number(ld.maxEvalFn(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
              if (Number.isFinite(m) && m > 0) maxCap = m;
            } catch (_) {}
          }
          if (maxCap < 1e-6) maxCap = 1;

          let cursorX = ld.x;
          const _maths = _getASTMaths();
          const useLedgerBox = Boolean(_maths && typeof _maths.ledgerSegmentBox === 'function');
          const lReq = useLedgerBox ? (this._ledgerReq || (this._ledgerReq = { cursorX: 0, trackX: 0, trackWidth: 0, value: 0, maxCap: 1 })) : null;
          const lOut = useLedgerBox ? (this._ledgerOut || (this._ledgerOut = {})) : null;
          for (let ti = 0; ti < termCount; ti++) {
            const val = ld.values[ti];
            ld.lastValues[ti] = val;
            let segW;
            let nextCursorX;
            if (useLedgerBox) {
              lReq.cursorX = cursorX;
              lReq.trackX = ld.x;
              lReq.trackWidth = ld.width;
              lReq.value = val;
              lReq.maxCap = maxCap;
              _maths.ledgerSegmentBox(lReq, lOut);
              segW = lOut.ok ? lOut.segmentWidth : 0;
              nextCursorX = lOut.ok ? lOut.nextCursorX : cursorX;
            } else {
              const frac = Math.min(1, val / maxCap);
              segW = Math.max(0, Math.min(ld.x + ld.width - cursorX, frac * ld.width));
              nextCursorX = cursorX + segW;
            }
            if (ld.rectNodes[ti]) {
              _setFallbackAttr(ld.rectNodes[ti], 'x', cursorX.toFixed(1));
              _setFallbackAttr(ld.rectNodes[ti], 'width', segW.toFixed(1));
            }
            if (ld.valueLabelNodes[ti] && (allowContinuousTextFlush || !ld.hasLast)) {
              const unitSuffix = ld.unit ? ` ${ld.unit}` : '';
              _setFallbackText(ld.valueLabelNodes[ti], `${ld.terms[ti].label}: ${val.toFixed(1)}${unitSuffix}`);
            }
            cursorX = nextCursorX;
          }
          if (ld.totalNode && (allowContinuousTextFlush || !ld.hasLast)) {
            const unitSuffix = ld.unit ? ` ${ld.unit}` : '';
            _setFallbackText(ld.totalNode, `Total: ${total.toFixed(1)}${unitSuffix}`);
          }
          ld.hasLast = true;
        }
      }
    }

    // Evaluate Manipulation-Based Goal Checkpoints (:pass-expr & :hold-duration)
    if (this.scene && this.scene.interactive && Array.isArray(this.scene.interactive.checkpoints)) {
      const cps = this.scene.interactive.checkpoints;
      const v = this.vars || {};
      const stepDt = isTickStep ? dt : 0;
      for (let ci = 0; ci < cps.length && ci < 32; ci++) {
        const cp = cps[ci];
        if (!cp || !cp.passExpr) continue;
        if (!cp._passEvalFn) {
          let evalFn = () => false;
          try {
            const rawPassFn = this.compileAstFn(cp.passExpr);
            evalFn = typeof rawPassFn === 'function'
              ? (t, vars, MathObj, computed, clamp, lerp, map) =>
                  Boolean(typeof rawPassFn === 'function' ? rawPassFn(t, vars, computed, MathObj, clamp, lerp, map) : false)
              : () => false;
          } catch (_) {
            evalFn = () => false;
          }
          Object.defineProperty(cp, '_passEvalFn', {
            value: evalFn,
            writable: true,
            configurable: true,
            enumerable: false
          });
        }
        let condMet = false;
        if (accel && cp._isTimeDependent === false && cp._lastVarsVersion === frameVarsVersion) {
          if (!cp._lastCondMet) continue;
          condMet = true;
        } else {
          try {
            const _M = _getAstMath();
            condMet = Boolean(cp._passEvalFn(effectiveT, v, Math, v, _M.clamp, _M.lerp, _M.map));
          } catch (_) {
            condMet = false;
          }
          if (accel && cp._isTimeDependent === false) {
            cp._lastVarsVersion = frameVarsVersion;
            cp._lastCondMet = condMet;
          }
        }
        const holdDur = Number(cp.holdDuration || 0);
        if (this._cpPassedMask[ci] === 0) {
          if (condMet) {
            if (holdDur <= 0) {
              this._cpHoldTimers[ci] = 0;
              this._cpPassedMask[ci] = 1;
              cp._holdProgress = 1;
              this.emit('checkpoint_goal_passed', { index: ci, checkpoint: cp });
              this.notifyParent({
                type: 'CHECKPOINT_GOAL_PASSED',
                sceneId: (this.scene && this.scene.id) || '',
                index: ci,
                prompt: cp.prompt
              });
            } else {
              this._cpHoldTimers[ci] = Math.min(holdDur, this._cpHoldTimers[ci] + stepDt);
              cp._holdProgress = Math.min(1, this._cpHoldTimers[ci] / holdDur);
              if (this._cpHoldTimers[ci] >= holdDur) {
                this._cpPassedMask[ci] = 1;
                cp._holdProgress = 1;
                this.emit('checkpoint_goal_passed', { index: ci, checkpoint: cp });
                this.notifyParent({
                  type: 'CHECKPOINT_GOAL_PASSED',
                  sceneId: (this.scene && this.scene.id) || '',
                  index: ci,
                  prompt: cp.prompt
                });
              }
            }
          } else {
            this._cpHoldTimers[ci] = 0;
            cp._holdProgress = 0;
          }
        } else {
          cp._holdProgress = 1;
        }
      }
    }

    // Periodic zero-GC sampling into Lab CSV columnar ring buffer during active tick
    if (isTickStep && this.isPlaying) {
      this._labLogClock = (this._labLogClock || 0) + dt;
      if (this._labLogClock >= 0.25) {
        this._labLogClock = 0;
        const sampleT = (this.vars && typeof this.vars.simClock === 'number') ? this.vars.simClock : (this.realtimeSec || 0);
        this._recordLabSample(sampleT);
      }
    }

    // O(1) dirty-checked zero-geometry palette sync (0 DOM writes when palette var is unchanged)
    if (this._paletteConfig && typeof this.applyPalette === 'function') {
      this.applyPalette(false);
    }

    if (this.scene && typeof this.scene.update === 'function' && this._cachedElements) {
      this.scene.update(t, this._cachedElements, this, dt);
    }
  }

  initKeyBindings(scene) {
    const list = [];
    const byCode = new Map();
    const byKey = new Map();
    const raw = (scene && Array.isArray(scene.keyBindings)) ? scene.keyBindings : [];
    for (let i = 0; i < raw.length; i++) {
      const b = raw[i];
      if (!b || (!b.code && !b.key)) continue;
      const entry = {
        code: b.code ? String(b.code) : '',
        key: b.key ? String(b.key) : '',
        flashKey: b.flashKey ?? b.keyCode ?? null,
        varName: b.var ? String(b.var) : '',
        pressVar: b.pressVar ? String(b.pressVar) : '',
        action: b.action ? String(b.action) : '',
        label: b.label ? String(b.label) : '',
        val: b.val !== undefined ? b.val : 1,
        releaseVal: b.releaseVal !== undefined ? b.releaseVal : 0,
        stateBinding: b.stateBinding !== false,
        latch: b.latch === true
      };
      list.push(entry);
      if (entry.code) {
        if (!byCode.has(entry.code)) byCode.set(entry.code, []);
        byCode.get(entry.code).push(entry);
      }
      if (entry.key) {
        if (!byKey.has(entry.key)) byKey.set(entry.key, []);
        byKey.get(entry.key).push(entry);
        const low = entry.key.length === 1 ? entry.key.toLowerCase() : '';
        if (low && low !== entry.key) {
          if (!byKey.has(low)) byKey.set(low, []);
          byKey.get(low).push(entry);
        }
      }
      if (entry.stateBinding && entry.varName && this.vars && !(entry.varName in this.vars)) {
        this.vars[entry.varName] = entry.releaseVal;
      }
      if (entry.pressVar && this.vars && !(entry.pressVar in this.vars)) {
        this.vars[entry.pressVar] = 0;
      }
    }
    this._keyBindingsList = list;
    this._keyBindingsByCode = byCode;
    this._keyBindingsByKey = byKey;
    this._kbDownSet = this._kbDownSet || new Set();
    this._kbDownSet.clear();
    this._kbTickSeen = this._kbTickSeen || new Set();
    this._kbTickSeen.clear();
    this._kbPendingRelease = this._kbPendingRelease || new Set();
    this._kbPendingRelease.clear();
    this._kbEdgeActive = this._kbEdgeActive || new Set();
    this._kbEdgeActive.clear();
    this._kbScratchMatched = this._kbScratchMatched || new Set();
    return list;
  }

  getKeyBindings() {
    return Array.isArray(this._keyBindingsList) ? this._keyBindingsList.slice() : [];
  }

  setKeyBindingState(code, key, isDown) {
    if (!this._keyBindingsList || this._keyBindingsList.length === 0 || !this.vars) return false;
    const matched = this._kbScratchMatched || (this._kbScratchMatched = new Set());
    matched.clear();
    if (code && this._keyBindingsByCode && this._keyBindingsByCode.has(code)) {
      const arr = this._keyBindingsByCode.get(code);
      for (let i = 0; i < arr.length; i++) matched.add(arr[i]);
    }
    if (key && this._keyBindingsByKey) {
      if (this._keyBindingsByKey.has(key)) {
        const arr = this._keyBindingsByKey.get(key);
        for (let i = 0; i < arr.length; i++) matched.add(arr[i]);
      }
      const low = key.length === 1 ? key.toLowerCase() : '';
      if (low && this._keyBindingsByKey.has(low)) {
        const arr = this._keyBindingsByKey.get(low);
        for (let i = 0; i < arr.length; i++) matched.add(arr[i]);
      }
    }
    if (matched.size === 0) return false;

    const downSet = this._kbDownSet || (this._kbDownSet = new Set());
    const tickSeen = this._kbTickSeen || (this._kbTickSeen = new Set());
    const pendingRel = this._kbPendingRelease || (this._kbPendingRelease = new Set());
    const edgeActive = this._kbEdgeActive || (this._kbEdgeActive = new Set());

    let changed = false;
    matched.forEach(entry => {
      if (isDown) {
        const wasPhysDown = downSet.has(entry);
        downSet.add(entry);
        pendingRel.delete(entry);
        if (!wasPhysDown) {
          tickSeen.delete(entry);
          if (entry.pressVar) {
            if (this.vars[entry.pressVar] !== 1) changed = true;
            this.vars[entry.pressVar] = 1;
            edgeActive.add(entry);
          }
        }
        if (entry.stateBinding && entry.varName) {
          if (this.vars[entry.varName] !== entry.val) {
            this.vars[entry.varName] = entry.val;
            changed = true;
          }
        }
      } else {
        downSet.delete(entry);
        if (!entry.stateBinding || !entry.varName) return;
        // Sub-frame hold latching (when :latch true is enabled on binding):
        // keeps hold var active through the next simulation tick so rapid taps never drop.
        if (entry.latch && this.isPlaying && !tickSeen.has(entry)) {
          pendingRel.add(entry);
          return;
        }
        // If another physically-held binding targets the same varName (e.g. shared axis SOCD),
        // immediately restore its value; otherwise reset to releaseVal.
        let fallbackOther = null;
        downSet.forEach(other => {
          if (other !== entry && other.stateBinding && other.varName === entry.varName) {
            fallbackOther = other;
          }
        });
        const nextVal = fallbackOther ? fallbackOther.val : entry.releaseVal;
        if (this.vars[entry.varName] !== nextVal) {
          this.vars[entry.varName] = nextVal;
          changed = true;
        }
      }
    });
    return changed;
  }

  flushKeyBindingsTick() {
    if (!this._keyBindingsList || this._keyBindingsList.length === 0 || !this.vars) return false;
    const downSet = this._kbDownSet;
    const tickSeen = this._kbTickSeen || (this._kbTickSeen = new Set());
    const pendingRel = this._kbPendingRelease;
    const edgeActive = this._kbEdgeActive;
    let changed = false;

    if (downSet && downSet.size > 0) {
      downSet.forEach(entry => { tickSeen.add(entry); });
    }
    if (pendingRel && pendingRel.size > 0) {
      pendingRel.forEach(entry => {
        tickSeen.add(entry);
        if (!entry.stateBinding || !entry.varName) return;
        let heldByOther = false;
        if (downSet && downSet.size > 0) {
          downSet.forEach(other => {
            if (other.stateBinding && other.varName === entry.varName) heldByOther = true;
          });
        }
        if (!heldByOther && this.vars[entry.varName] !== entry.releaseVal) {
          this.vars[entry.varName] = entry.releaseVal;
          changed = true;
        }
      });
      pendingRel.clear();
    }
    if (edgeActive && edgeActive.size > 0) {
      edgeActive.forEach(entry => {
        if (entry.pressVar && this.vars[entry.pressVar] !== 0) {
          this.vars[entry.pressVar] = 0;
          changed = true;
        }
      });
      edgeActive.clear();
    }
    return changed;
  }

  isKeyBindingLatched(varName) {
    if (!varName || !this._kbPendingRelease || this._kbPendingRelease.size === 0) return false;
    let latched = false;
    this._kbPendingRelease.forEach(entry => {
      if (entry && entry.varName === varName) latched = true;
    });
    return latched;
  }

  clearKeyBindingsState() {
    if (this._kbDownSet) this._kbDownSet.clear();
    if (this._kbTickSeen) this._kbTickSeen.clear();
    if (this._kbPendingRelease) this._kbPendingRelease.clear();
    if (this._kbEdgeActive) this._kbEdgeActive.clear();
    if (!this._keyBindingsList || this._keyBindingsList.length === 0 || !this.vars) return false;
    let changed = false;
    for (let i = 0; i < this._keyBindingsList.length; i++) {
      const entry = this._keyBindingsList[i];
      if (entry.stateBinding && entry.varName && this.vars[entry.varName] !== entry.releaseVal) {
        this.vars[entry.varName] = entry.releaseVal;
        changed = true;
      }
      if (entry.pressVar && this.vars[entry.pressVar] !== 0) {
        this.vars[entry.pressVar] = 0;
        changed = true;
      }
    }
    return changed;
  }

  // Zero-Geometry Declarative :palette Runtime (cached DOM nodes, O(1) dirty check, 0 forced reflows)
  initPalettes(scene) {
    const cfg = (scene && scene.palettes && typeof scene.palettes === 'object' && scene.palettes.swatches)
      ? scene.palettes
      : null;
    this._paletteConfig = cfg;
    this._paletteNodes = [];
    this._lastAppliedPalette = null;
    if (!cfg) return false;

    const varName = cfg.var || 'palette';
    const defName = cfg.default || (Array.isArray(cfg.order) && cfg.order[0]) || Object.keys(cfg.swatches)[0] || '';
    if (this.vars && (this.vars[varName] === undefined || this.vars[varName] === null || this.vars[varName] === '')) {
      this.vars[varName] = defName;
    }

    const root = (typeof this.getStageSvg === 'function' ? this.getStageSvg() : null) || this.container;
    if (root && typeof root.querySelectorAll === 'function') {
      const els = root.querySelectorAll('[data-pal],[data-pal-stroke],[data-pal-stop]');
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        this._paletteNodes.push({
          el,
          fillKey: el.getAttribute('data-pal'),
          strokeKey: el.getAttribute('data-pal-stroke'),
          stopKey: el.getAttribute('data-pal-stop'),
          lastFill: '',
          lastStroke: '',
          lastStop: ''
        });
      }
    }
    this.applyPalette(true);
    return true;
  }

  _resolvePaletteName(nameOrIndex) {
    const cfg = this._paletteConfig;
    if (!cfg || !cfg.swatches) return null;
    const order = Array.isArray(cfg.order) && cfg.order.length > 0 ? cfg.order : Object.keys(cfg.swatches);
    if (order.length === 0) return null;
    if (typeof nameOrIndex === 'number' && Number.isFinite(nameOrIndex)) {
      const idx = ((Math.trunc(nameOrIndex) % order.length) + order.length) % order.length;
      return order[idx];
    }
    const str = String(nameOrIndex ?? '').trim();
    if (str && cfg.swatches[str]) return str;
    if (/^-?\d+$/.test(str)) {
      const n = parseInt(str, 10);
      const idx = ((n % order.length) + order.length) % order.length;
      return order[idx];
    }
    return cfg.default && cfg.swatches[cfg.default] ? cfg.default : order[0];
  }

  applyPalette(force = false) {
    const cfg = this._paletteConfig;
    if (!cfg || !cfg.swatches) return false;
    const varName = cfg.var || 'palette';
    const rawVal = this.vars ? this.vars[varName] : cfg.default;
    const name = ASTBindingRuntimeMethods.prototype._resolvePaletteName.call(this, rawVal);
    if (!name) return false;
    if (!force && this._lastAppliedPalette === name) return false;
    const swatch = cfg.swatches[name];
    if (!swatch) return false;
    this._lastAppliedPalette = name;

    const colors = Array.isArray(swatch.colors) ? swatch.colors : null;
    const mapObj = swatch.map && typeof swatch.map === 'object' ? swatch.map : null;
    const pick = (key) => {
      if (key === null || key === undefined || key === '') return null;
      if (mapObj && Object.prototype.hasOwnProperty.call(mapObj, key)) return mapObj[key];
      if (colors) {
        const idx = Number(key);
        if (Number.isInteger(idx) && idx >= 0 && idx < colors.length) return colors[idx];
      }
      return null;
    };

    const nodes = this._paletteNodes;
    if (nodes && nodes.length > 0) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.fillKey !== null && n.fillKey !== undefined) {
          const c = pick(n.fillKey);
          if (c && c !== n.lastFill) {
            n.el.setAttribute('fill', c);
            n.lastFill = c;
          }
        }
        if (n.strokeKey !== null && n.strokeKey !== undefined) {
          const c = pick(n.strokeKey);
          if (c && c !== n.lastStroke) {
            n.el.setAttribute('stroke', c);
            n.lastStroke = c;
          }
        }
        if (n.stopKey !== null && n.stopKey !== undefined) {
          const c = pick(n.stopKey);
          if (c && c !== n.lastStop) {
            n.el.setAttribute('stop-color', c);
            n.lastStop = c;
          }
        }
      }
    }
    if (typeof this.emit === 'function') {
      this.emit('palettechange', { name, varName });
    }
    return true;
  }

  setPalette(nameOrIndex) {
    const cfg = this._paletteConfig;
    if (!cfg) return false;
    const resolved = ASTBindingRuntimeMethods.prototype._resolvePaletteName.call(this, nameOrIndex);
    if (!resolved) return false;
    const varName = cfg.var || 'palette';
    if (this.vars) this.vars[varName] = resolved;
    return this.applyPalette(false);
  }

  cyclePalette(delta = 1) {
    const cfg = this._paletteConfig;
    if (!cfg || !cfg.swatches) return false;
    const order = Array.isArray(cfg.order) && cfg.order.length > 0 ? cfg.order : Object.keys(cfg.swatches);
    if (order.length === 0) return false;
    const cur = this._lastAppliedPalette || ASTBindingRuntimeMethods.prototype._resolvePaletteName.call(this, this.vars ? this.vars[cfg.var || 'palette'] : cfg.default);
    const curIdx = Math.max(0, order.indexOf(cur));
    const step = Number.isFinite(Number(delta)) && Number(delta) !== 0 ? Math.trunc(Number(delta)) : 1;
    const nextIdx = ((curIdx + step) % order.length + order.length) % order.length;
    return this.setPalette(order[nextIdx]);
  }

  // Zero-GC Declarative :coroutine Scheduler
  initCoroutines(scene) {
    const defs = (scene && Array.isArray(scene.coroutines)) ? scene.coroutines : [];
    const list = [];
    const byId = new Map();
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      if (!d || !d.id || !Array.isArray(d.steps) || d.steps.length === 0) continue;
      const slot = {
        id: String(d.id),
        def: d,
        running: Boolean(d.autostart),
        stepIdx: 0,
        entered: false,
        waitRemaining: 0
      };
      list.push(slot);
      byId.set(slot.id, slot);
    }
    this._coroutineSlots = list;
    this._coroutineById = byId;
    return list.length;
  }

  resetCoroutines() {
    const list = this._coroutineSlots;
    if (!list || list.length === 0) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      s.running = Boolean(s.def.autostart);
      s.stepIdx = 0;
      s.entered = false;
      s.waitRemaining = 0;
    }
  }

  startCoroutine(id) {
    if (!this._coroutineById || !id) return false;
    const slot = this._coroutineById.get(String(id));
    if (!slot) return false;
    slot.running = true;
    slot.stepIdx = 0;
    slot.entered = false;
    slot.waitRemaining = 0;
    return true;
  }

  stopCoroutine(id) {
    if (!this._coroutineById) return false;
    if (!id || id === '*') {
      const list = this._coroutineSlots || [];
      for (let i = 0; i < list.length; i++) list[i].running = false;
      return list.length > 0;
    }
    const slot = this._coroutineById.get(String(id));
    if (!slot) return false;
    slot.running = false;
    return true;
  }

  hasActiveCoroutines() {
    const list = this._coroutineSlots;
    if (!list || list.length === 0) return false;
    for (let i = 0; i < list.length; i++) {
      if (list[i].running) return true;
    }
    return false;
  }

  stepCoroutines(dt) {
    const list = this._coroutineSlots;
    if (!list || list.length === 0 || !this.vars) return false;
    const safeDt = (typeof dt === 'number' && Number.isFinite(dt) && dt > 0) ? dt : 0;
    let mutated = false;

    for (let i = 0; i < list.length; i++) {
      const slot = list[i];
      if (!slot.running) continue;
      const steps = slot.def.steps;
      let dtLeft = safeDt;
      let guard = 0;
      let loopConsumedTime = false;

      while (slot.running && guard++ < 32) {
        if (slot.stepIdx >= steps.length) {
          if (slot.def.loop) {
            slot.stepIdx = 0;
            slot.entered = false;
            slot.waitRemaining = 0;
            // Prevent infinite spin within a single tick for zero-wait loops
            if (!loopConsumedTime) break;
            loopConsumedTime = false;
          } else {
            slot.running = false;
            break;
          }
        }
        const st = steps[slot.stepIdx];
        if (!slot.entered) {
          slot.entered = true;
          slot.waitRemaining = (typeof st.wait === 'number' && st.wait > 0) ? st.wait : 0;
          if (Array.isArray(st.set)) {
            for (let j = 0; j < st.set.length; j++) {
              const pair = st.set[j];
              if (pair && pair[0] && pair[0] !== '__proto__' && pair[0] !== 'constructor' && pair[0] !== 'prototype') {
                this.vars[pair[0]] = pair[1];
                mutated = true;
              }
            }
          }
          if (Array.isArray(st.add)) {
            for (let j = 0; j < st.add.length; j++) {
              const pair = st.add[j];
              if (pair && pair[0] && pair[0] !== '__proto__' && pair[0] !== 'constructor' && pair[0] !== 'prototype') {
                const cur = Number(this.vars[pair[0]] || 0);
                this.vars[pair[0]] = (Number.isFinite(cur) ? cur : 0) + Number(pair[1] || 0);
                mutated = true;
              }
            }
          }
          if (st.palette && typeof this.setPalette === 'function') {
            if (this.setPalette(st.palette)) mutated = true;
          }
          if (st.tone && typeof this.playTone === 'function') {
            try { this.playTone(st.tone, 0.14); } catch (_) {}
          }
          if (st.speak && typeof this.speak === 'function') {
            try { this.speak(st.speak); } catch (_) {}
          }
          if (st.start && st.start !== slot.id) {
            this.startCoroutine(st.start);
          }
          if (st.stop) {
            this.stopCoroutine(st.stop);
            if (st.stop === slot.id) break;
          }
        }

        // Check wait-var gate first (if declared)
        if (Array.isArray(st.waitVar) && st.waitVar.length >= 2) {
          const [wvName, wvTarget, wvOp = '=='] = st.waitVar;
          const actual = this.vars[wvName];
          let met = false;
          if (wvOp === '==' || wvOp === '=') met = actual == wvTarget;
          else if (wvOp === '!=') met = actual != wvTarget;
          else if (wvOp === '>=') met = Number(actual) >= Number(wvTarget);
          else if (wvOp === '<=') met = Number(actual) <= Number(wvTarget);
          else if (wvOp === '>') met = Number(actual) > Number(wvTarget);
          else if (wvOp === '<') met = Number(actual) < Number(wvTarget);
          if (!met) break;
        }

        // Advance time wait gate
        if (slot.waitRemaining > 0) {
          if (dtLeft < slot.waitRemaining) {
            slot.waitRemaining -= dtLeft;
            dtLeft = 0;
            break;
          }
          dtLeft -= slot.waitRemaining;
          slot.waitRemaining = 0;
          loopConsumedTime = true;
        }

        slot.stepIdx++;
        slot.entered = false;
      }
    }
    return mutated;
  }

  renderCurrentVector(container) {
    const target = container || this.container;
    if (target) {
      if (!this._isMounting && (this._mountedSceneId !== this.activePresetId || this._mountedContainer !== target)) {
        if (this.scene) {
          this.mountSceneAsset(this.scene, target);
        }
      }
      this.applyBindings(this.progress);
      return '';
    }

    if (this.scene && typeof this.scene.render === 'function') {
      return this.scene.render(this.progress);
    }
    return '';
  }
  }

  const ASTBindingRuntime = {};
  const _proto = ASTBindingRuntimeMethods.prototype;
  for (const _name of Object.getOwnPropertyNames(_proto)) {
    if (_name !== 'constructor' && typeof _proto[_name] === 'function') {
      ASTBindingRuntime[_name] = _proto[_name];
    }
  }

  global.ASTBindingRuntime = ASTBindingRuntime;
  if (typeof window !== 'undefined') {
    window.ASTBindingRuntime = ASTBindingRuntime;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTBindingRuntime };
  }
})(typeof window !== 'undefined' ? window : globalThis);
