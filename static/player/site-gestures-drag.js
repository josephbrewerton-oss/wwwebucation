/**
 * static/player/site-gestures-drag.js
 *
 * St Joseph's Educational Media Suite — Direct Manipulation Drag, Rotate, Trackball, Aim, Drop-Zone & Keyboard Slider VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency UMD/IIFE peer module for site-gestures-input.js / ASTDirectGestureSubsystem.
 * Handles 1D/2D generic drag, rotary dials, 3D trackball orbit, legacy bind-input sliders,
 * accessible keyboard slider/GrabDragInteraction, :aimable pivot aiming, and :drop-zone snapping.
 * Loaded strictly before site-gestures-input.js.
 */

(function (global) {
  'use strict';

  function _isNodeBlocked(stageSvg, node) {
    let cur = node;
    while (cur && cur !== stageSvg) {
      if (typeof cur.getAttribute === 'function') {
        if (cur.getAttribute('visibility') === 'hidden' || cur.getAttribute('pointer-events') === 'none' || cur.getAttribute('display') === 'none') {
          return true;
        }
      }
      if (cur.style) {
        if (cur.style.visibility === 'hidden' || cur.style.pointerEvents === 'none' || cur.style.display === 'none') {
          return true;
        }
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function _matchGestureTarget(targetEl, g) {
    if (!targetEl || typeof targetEl.closest !== 'function' || !g) return null;
    let hitEl = g.target ? targetEl.closest(g.target) : null;
    if (!hitEl && g.hitTarget) {
      hitEl = targetEl.closest(g.hitTarget);
    }
    return hitEl;
  }

  function _parseTranslateTransform(el) {
    const rawAttr = (el && typeof el.getAttribute === 'function') ? (el.getAttribute('transform') || '') : '';
    const tr = el
      ? ((el._astGpuPromoted && el._astTransformStr) ? el._astTransformStr : (rawAttr || el._astTransformStr || ''))
      : '';
    const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
    return {
      transform: tr,
      tx: tm ? (parseFloat(tm[1]) || 0) : 0,
      ty: tm && tm[2] ? (parseFloat(tm[2]) || 0) : 0
    };
  }

  function _writeSvgTransform(target, transformStr) {
    if (!target) return;
    if (
      target._astGpuPromoted &&
      global.ASTSharedRenderBoundary &&
      typeof global.ASTSharedRenderBoundary.commitSvgTransform === 'function'
    ) {
      global.ASTSharedRenderBoundary.commitSvgTransform(target, transformStr);
      return;
    }
    if (typeof target.setAttribute === 'function') {
      target.setAttribute('transform', transformStr);
    }
    if (target._astGpuPromoted) {
      target._astTransformStr = transformStr;
    }
  }

  function _getElementBaseOrigin(el) {
    let x = 0;
    let y = 0;
    if (!el) return { x, y };
    try {
      const b = el.getBBox();
      x = b.x;
      y = b.y;
    } catch {
      x = parseFloat(el.getAttribute('x') || el.getAttribute('cx') || '0') || 0;
      y = parseFloat(el.getAttribute('y') || el.getAttribute('cy') || '0') || 0;
    }
    return { x, y };
  }

  function _invalidateNodeBindings(host, node) {
    if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.clearDomCache === 'function') {
      global.ASTSharedRenderBoundary.clearDomCache(node);
    }
    if (!host || !host.engine || !Array.isArray(host.engine.activeBindings)) return;
    for (let i = 0; i < host.engine.activeBindings.length; i++) {
      const b = host.engine.activeBindings[i];
      if (b && b.node === node) b.lastVal = undefined;
    }
  }

  function getControlLabel(el, fallbackVar) {
    if (el && typeof el.getAttribute === 'function') {
      const lbl = el.getAttribute('aria-label') ||
        el.getAttribute('data-label') ||
        el.getAttribute('data-title') ||
        el.getAttribute('data-pedagogical');
      if (lbl && String(lbl).trim()) return String(lbl).trim();
    }
    if (fallbackVar) return String(fallbackVar).replace(/[-_]+/g, ' ');
    if (el && el.id) return String(el.id).replace(/[-_]+/g, ' ');
    return 'Control';
  }

  function captureRollbackSnapshot(host, target, varNames) {
    const varsSnap = {};
    if (host.engine && host.engine.vars && Array.isArray(varNames)) {
      for (let i = 0; i < varNames.length; i++) {
        const vn = varNames[i];
        if (vn && Object.prototype.hasOwnProperty.call(host.engine.vars, vn)) {
          varsSnap[vn] = host.engine.vars[vn];
        }
      }
    }
    const rawAttr = target && typeof target.getAttribute === 'function' ? (target.getAttribute('transform') || '') : '';
    return {
      transform: target
        ? ((target._astGpuPromoted && target._astTransformStr) ? target._astTransformStr : (rawAttr || target._astTransformStr || ''))
        : '',
      vars: varsSnap,
      progress: host.engine && typeof host.engine.progress === 'number' ? host.engine.progress : null,
      hadAriaVal: target && typeof target.getAttribute === 'function' ? target.getAttribute('aria-valuenow') : null
    };
  }

  function handleTrackballDrag(e) {
    if (!this.engine) return;
    const dx = e.clientX - this.dragStart.x;
    const dy = e.clientY - this.dragStart.y;
    const yawKey = this.trackballYawVar;
    const pitchKey = this.trackballPitchVar;
    const pMin = typeof this.trackballPitchMin === 'number' ? this.trackballPitchMin : -65;
    const pMax = typeof this.trackballPitchMax === 'number' ? this.trackballPitchMax : 65;
    const scene = this.engine.scene;
    const _maths = (typeof globalThis !== 'undefined' && globalThis.ASTMathsEngine) || (typeof window !== 'undefined' ? window.ASTMathsEngine : null);
    const useTrackballBox = Boolean(_maths && typeof _maths.trackballBox === 'function');
    const tbReq = useTrackballBox ? (this._tbReq || (this._tbReq = {})) : null;
    const tbOut = useTrackballBox ? (this._tbOut || (this._tbOut = {})) : null;

    if ((yawKey || pitchKey) && this.engine.vars) {
      if (useTrackballBox) {
        const bounds = yawKey ? this._resolveVarBounds(scene, {}, yawKey) : null;
        const hasNegRange = Boolean(bounds && Number.isFinite(bounds.min) && Number.isFinite(bounds.max) && bounds.min < 0);
        tbReq.dx = dx;
        tbReq.dy = dy;
        tbReq.startYaw = this.trackballStartYaw || 0;
        tbReq.startPitch = this.trackballStartPitch || 0;
        tbReq.yawScale = 0.8;
        tbReq.pitchScale = 0.5;
        tbReq.yawMin = hasNegRange ? bounds.min : 0;
        tbReq.yawMax = hasNegRange ? bounds.max : 360;
        tbReq.pitchMin = pMin;
        tbReq.pitchMax = pMax;
        _maths.trackballBox(tbReq, tbOut);
        if (yawKey && tbOut.ok) this._writeEngineVar(yawKey, Math.round(tbOut.yaw));
        if (pitchKey && tbOut.ok) this._writeEngineVar(pitchKey, Math.round(tbOut.pitch));
      } else {
        if (yawKey) {
          const bounds = this._resolveVarBounds(scene, {}, yawKey);
          const rawYaw = this.trackballStartYaw + dx * 0.8;
          let nextYaw;
          if (Number.isFinite(bounds.min) && Number.isFinite(bounds.max) && bounds.min < 0) {
            const span = bounds.max - bounds.min || 360;
            const wrapped = ((((rawYaw - bounds.min) % span) + span) % span) + bounds.min;
            nextYaw = Math.round(wrapped);
          } else {
            nextYaw = Math.round(((rawYaw % 360) + 360) % 360);
          }
          this._writeEngineVar(yawKey, nextYaw);
        }
        if (pitchKey) {
          const newPitch = Math.max(pMin, Math.min(pMax, this.trackballStartPitch - dy * 0.5));
          this._writeEngineVar(pitchKey, Math.round(newPitch));
        }
      }
    }

    if (scene && (scene.camera || scene.has3D)) {
      if (!this.engine.cameraOrbit) {
        this.engine.cameraOrbit = { yawOffset: 0, pitchOffset: 0, distanceScale: 1.0 };
      }
      if (!yawKey) {
        this.engine.cameraOrbit.yawOffset = (this.trackballStartCamYaw || 0) + dx * 0.7;
      }
      if (!pitchKey) {
        if (useTrackballBox) {
          tbReq.dx = 0;
          tbReq.dy = dy;
          tbReq.startYaw = 0;
          tbReq.startPitch = this.trackballStartCamPitch || 0;
          tbReq.yawScale = 0.7;
          tbReq.pitchScale = 0.5;
          tbReq.yawMin = 0;
          tbReq.yawMax = 360;
          tbReq.pitchMin = pMin;
          tbReq.pitchMax = pMax;
          _maths.trackballBox(tbReq, tbOut);
          this.engine.cameraOrbit.pitchOffset = tbOut.ok ? tbOut.pitch : Math.max(pMin, Math.min(pMax, (this.trackballStartCamPitch || 0) - dy * 0.5));
        } else {
          this.engine.cameraOrbit.pitchOffset = Math.max(
            pMin,
            Math.min(pMax, (this.trackballStartCamPitch || 0) - dy * 0.5)
          );
        }
      }
    }

    if (typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0);
    }
  }

  function buildGenericDragCfg(host, target) {
    const axis = target.getAttribute('data-gesture-axis') || 'xy';
    const minX = parseFloat(target.getAttribute('data-gesture-min-x') || '0');
    const maxX = parseFloat(target.getAttribute('data-gesture-max-x') || '800');
    const minY = parseFloat(target.getAttribute('data-gesture-min-y') || '0');
    const maxY = parseFloat(target.getAttribute('data-gesture-max-y') || '480');
    const varName = target.getAttribute('data-gesture-var');
    const varX = target.getAttribute('data-gesture-var-x');
    const varY = target.getAttribute('data-gesture-var-y');
    const attrStepRaw = target.getAttribute('data-gesture-step');
    const attrStep = attrStepRaw !== null ? parseFloat(attrStepRaw) : NaN;
    const fineStepRaw = target.getAttribute('data-fine-step');
    const fineStep = fineStepRaw !== null ? parseFloat(fineStepRaw) : NaN;
    const coarseStepRaw = target.getAttribute('data-coarse-step');
    const coarseStep = coarseStepRaw !== null ? parseFloat(coarseStepRaw) : NaN;
    const isInverted = target.getAttribute('data-gesture-invert') === 'true';
    const isRelative = target.getAttribute('data-gesture-relative') === 'true';
    const isSeek = target.getAttribute('data-gesture-seek') === 'true';
    const dragToneRaw = target.getAttribute('data-gesture-tone');
    const dragToneHz = dragToneRaw ? parseFloat(dragToneRaw) : NaN;
    const toneRange = target.getAttribute('data-gesture-tone-range') || (dragToneRaw === 'scale' || dragToneRaw === 'pitch' ? '261.63,523.25' : null);
    const unit = target.getAttribute('data-unit') || '';
    const announceAttr = target.getAttribute('data-announce');
    const announceEnabled = announceAttr !== 'false';

    let vMin = 0;
    let vMax = 100;
    let stepVal = (!Number.isNaN(attrStep) && attrStep > 0) ? attrStep : 1;
    if (varName) {
      let foundConfig = false;
      const sceneInputs = host.engine && host.engine.scene && host.engine.scene.inputs;
      if (Array.isArray(sceneInputs)) {
        for (let i = 0; i < sceneInputs.length; i++) {
          const inp = sceneInputs[i];
          if (inp && inp.var === varName) {
            if (typeof inp.min === 'number') vMin = inp.min;
            if (typeof inp.max === 'number') vMax = inp.max;
            if (typeof inp.step === 'number' && Number.isNaN(attrStep)) stepVal = inp.step;
            foundConfig = true;
            break;
          }
        }
      }
      if (!foundConfig && host.engine && host.engine.scene && host.engine.scene.vars) {
        const rawVar = host.engine.scene.vars[varName];
        if (rawVar && typeof rawVar === 'object') {
          if (typeof rawVar.min === 'number') vMin = rawVar.min;
          if (typeof rawVar.max === 'number') vMax = rawVar.max;
          if (typeof rawVar.step === 'number' && Number.isNaN(attrStep)) stepVal = rawVar.step;
        }
      }
    }
    const decimals = Math.min(6, (String(stepVal).split('.')[1] || '').length);
    const dropZoneSpec = findDropZoneGestureForEl(host, target);
    return {
      target, axis, minX, maxX, minY, maxY,
      hasBoundsX: !Number.isNaN(minX) && !Number.isNaN(maxX) && maxX > minX,
      hasBoundsY: !Number.isNaN(minY) && !Number.isNaN(maxY) && maxY > minY,
      varName, varX, varY, vMin, vMax, stepVal,
      fineStep: (!Number.isNaN(fineStep) && fineStep > 0) ? fineStep : null,
      coarseStep: (!Number.isNaN(coarseStep) && coarseStep > 0) ? coarseStep : null,
      decimals,
      isInverted, isRelative, isSeek, dragToneHz, toneRange, unit, announceEnabled,
      dropZoneSpec,
      lastSvgPt: null,
      lastHoveredZoneEl: null,
      lastWasBoundary: false
    };
  }

  function handleGenericDrag(target, svgPt) {
    if (!target) return;

    const cfg = (this._genericDragCfg && this._genericDragCfg.target === target)
      ? this._genericDragCfg
      : buildGenericDragCfg(this, target);

    const { axis, minX, maxX, minY, maxY, hasBoundsX, hasBoundsY, varName, varX, varY, vMin, vMax, stepVal, decimals, isInverted, isRelative, isSeek, dragToneHz, toneRange, unit, announceEnabled } = cfg;

    const initTx = (this.targetInitial && this.targetInitial.initTx) || 0;
    const initTy = (this.targetInitial && this.targetInitial.initTy) || 0;
    const initX = (this.targetInitial && this.targetInitial.x) || 0;
    const initY = (this.targetInitial && this.targetInitial.y) || 0;

    const dx = svgPt.x - this.dragStart.x;
    const dy = svgPt.y - this.dragStart.y;

    let targetTx = initTx + (axis !== 'y' ? dx : 0);
    let targetTy = initTy + (axis !== 'x' ? dy : 0);
    let effectiveX = targetTx;
    let effectiveY = targetTy;

    const useAbsX = hasBoundsX && initTx === 0 && minX >= 0 && initX >= minX - 20;
    if ((axis === 'x' || axis === 'xy') && hasBoundsX) {
      if (useAbsX) {
        const absX = Math.max(minX, Math.min(maxX, initX + dx));
        targetTx = absX - initX;
        effectiveX = absX;
      } else {
        targetTx = Math.max(minX, Math.min(maxX, targetTx));
        effectiveX = targetTx;
      }
    }

    const useAbsY = hasBoundsY && initTy === 0 && minY >= 0 && initY >= minY - 20;
    if ((axis === 'y' || axis === 'xy') && hasBoundsY) {
      if (useAbsY) {
        const absY = Math.max(minY, Math.min(maxY, initY + dy));
        targetTy = absY - initY;
        effectiveY = absY;
      } else {
        targetTy = Math.max(minY, Math.min(maxY, targetTy));
        effectiveY = targetTy;
      }
    }

    if (!isRelative) {
      _writeSvgTransform(target, `translate(${targetTx.toFixed(1)}, ${targetTy.toFixed(1)})`);
    }

    const initVarX = this.targetInitial && this.targetInitial.initVarX;
    const initVarY = this.targetInitial && this.targetInitial.initVarY;
    if (isRelative && (typeof initVarX === 'number' || typeof initVarY === 'number')) {
      let nextX = (typeof initVarX === 'number' ? initVarX : 0) + (axis !== 'y' ? dx : 0);
      let nextY = (typeof initVarY === 'number' ? initVarY : 0) + (axis !== 'x' ? dy : 0);
      const vpHelper = global.ASTViewportHelper || (typeof window !== 'undefined' ? window.ASTViewportHelper : null);
      const zoomVar = target.getAttribute('data-gesture-zoom-var') || (this.engine && this.engine.vars && 'vpZoom' in this.engine.vars ? 'vpZoom' : '');
      const vpZoom = zoomVar && this.engine && this.engine.vars ? Number(this.engine.vars[zoomVar]) : NaN;
      if (vpHelper && Number.isFinite(vpZoom) && vpZoom >= 1) {
        const vpW = parseFloat(target.getAttribute('data-gesture-vp-w') || '') || (hasBoundsX ? (maxX - minX) : 800);
        const vpH = parseFloat(target.getAttribute('data-gesture-vp-h') || '') || (hasBoundsY ? (maxY - minY) : 480);
        const cl = vpHelper.clampPan(nextX, nextY, vpW, vpH, vpZoom);
        nextX = cl.x;
        nextY = cl.y;
      } else {
        if (hasBoundsX) nextX = Math.max(minX, Math.min(maxX, nextX));
        if (hasBoundsY) nextY = Math.max(minY, Math.min(maxY, nextY));
      }
      if (varX && axis !== 'y') this._writeEngineVar(varX, Math.round(nextX));
      if (varY && axis !== 'x') this._writeEngineVar(varY, Math.round(nextY));
    } else {
      if (varX && axis !== 'y') {
        const coordX = (initTx !== 0 || (hasBoundsX && minX < 0) || useAbsX)
          ? effectiveX
          : (hasBoundsX ? Math.max(minX, Math.min(maxX, svgPt.x)) : svgPt.x);
        this._writeEngineVar(varX, Math.round(coordX));
      }

      if (varY && axis !== 'x') {
        const coordY = (initTy !== 0 || (hasBoundsY && minY < 0) || useAbsY)
          ? effectiveY
          : (hasBoundsY ? Math.max(minY, Math.min(maxY, svgPt.y)) : svgPt.y);
        this._writeEngineVar(varY, Math.round(coordY));
      }
    }

    let ratio;
    if (axis === 'xy' && isSeek && hasBoundsX && hasBoundsY) {
      const sy = isInverted ? maxY : minY;
      const ey = isInverted ? minY : maxY;
      const segDx = maxX - minX;
      const segDy = ey - sy;
      const segLenSq = (segDx * segDx + segDy * segDy) || 1;
      const px = (initTx !== 0 ? initTx + dx : svgPt.x) - minX;
      const py = (initTy !== 0 ? initTy + dy : svgPt.y) - sy;
      ratio = Math.max(0, Math.min(1, (px * segDx + py * segDy) / segLenSq));
    } else {
      ratio = axis === 'y'
        ? Math.max(0, Math.min(1, (effectiveY - minY) / ((maxY - minY) || 1)))
        : Math.max(0, Math.min(1, (effectiveX - minX) / ((maxX - minX) || 1)));
      if (isInverted) ratio = 1 - ratio;
    }

    if (varName) {
      let mapped;
      if (isRelative && this.targetInitial && typeof this.targetInitial.initVarVal === 'number') {
        const spanPx = axis === 'y' ? ((maxY - minY) || 1) : ((maxX - minX) || 1);
        const rawDelta = axis === 'y' ? (isInverted ? -dy : dy) : (isInverted ? -dx : dx);
        mapped = this.targetInitial.initVarVal + (rawDelta / spanPx) * (vMax - vMin);
      } else {
        mapped = vMin + ratio * (vMax - vMin);
      }
      const rawStepped = stepVal > 0 ? (vMin + Math.round((mapped - vMin) / stepVal) * stepVal) : mapped;
      const clampedVal = Math.max(vMin, Math.min(vMax, rawStepped));
      const finalVal = Number(clampedVal.toFixed(decimals));
      const prevVal = this.engine && this.engine.vars ? this.engine.vars[varName] : undefined;
      this._writeEngineVar(varName, finalVal);
      if (typeof target.setAttribute === 'function' && target.getAttribute('role') === 'slider') {
        target.setAttribute('aria-valuenow', String(finalVal));
      }

      const atBoundary = (finalVal <= vMin || finalVal >= vMax);
      const justHitBoundary = atBoundary && !cfg.lastWasBoundary && finalVal !== prevVal;
      cfg.lastWasBoundary = atBoundary;

      if (finalVal !== prevVal) {
        if (toneRange && typeof this.playValueTone === 'function') {
          this.playValueTone(ratio, toneRange, justHitBoundary);
        } else if (!Number.isNaN(dragToneHz) && typeof this.playAudioTone === 'function') {
          const now = Date.now();
          if (!this._lastDragToneAt || now - this._lastDragToneAt > 45) {
            this._lastDragToneAt = now;
            this.playAudioTone(dragToneHz, 'triangle', 0.04, 0.1);
          }
        }
        if (announceEnabled && typeof this.announceLive === 'function') {
          const lbl = getControlLabel(target, varName);
          this.announceLive(`${lbl}: ${finalVal}${unit ? ' ' + unit : ''}`);
        }
      }
    }

    _invalidateNodeBindings(this, target);

    if (cfg.dropZoneSpec) {
      cfg.lastSvgPt = svgPt;
      updateDropZoneHover(this, target, cfg, svgPt);
    }

    if (isSeek && this.engine && typeof this.engine.seek === 'function') {
      this.engine.seek(ratio);
    } else if (this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0);
    }
  }

  function handleRotateDrag(target, svgPt) {
    if (!target) return;
    const cx = parseFloat(target.getAttribute('data-gesture-cx') || '400');
    const cy = parseFloat(target.getAttribute('data-gesture-cy') || '240');
    const varName = target.getAttribute('data-gesture-var');
    const toneRange = target.getAttribute('data-gesture-tone-range') || null;
    const _maths = (typeof globalThis !== 'undefined' && globalThis.ASTMathsEngine) || (typeof window !== 'undefined' ? window.ASTMathsEngine : null);
    let angleDeg;
    if (_maths && typeof _maths.rotateDialBox === 'function') {
      const rReq = this._rotReq || (this._rotReq = {});
      const rOut = this._rotOut || (this._rotOut = {});
      rReq.x = svgPt.x;
      rReq.y = svgPt.y;
      rReq.cx = cx;
      rReq.cy = cy;
      rReq.offsetDeg = 0;
      rReq.minDeg = undefined;
      rReq.maxDeg = undefined;
      rReq.normalize360 = true;
      rReq.decimals = undefined;
      _maths.rotateDialBox(rReq, rOut);
      angleDeg = rOut.ok ? rOut.angleDeg : 0;
    } else {
      const angleRad = Math.atan2(svgPt.y - cy, svgPt.x - cx);
      angleDeg = angleRad * (180 / Math.PI);
      if (angleDeg < 0) angleDeg += 360;
    }
    const roundedDeg = parseFloat(angleDeg.toFixed(1));
    _writeSvgTransform(target, `rotate(${roundedDeg.toFixed(1)} ${cx} ${cy})`);
    if (varName) {
      const prevVal = this.engine && this.engine.vars ? this.engine.vars[varName] : undefined;
      this._writeEngineVar(varName, roundedDeg);
      if (typeof target.setAttribute === 'function' && target.getAttribute('role') === 'slider') {
        target.setAttribute('aria-valuenow', String(roundedDeg));
      }
      if (toneRange && roundedDeg !== prevVal && typeof this.playValueTone === 'function') {
        this.playValueTone(roundedDeg / 360, toneRange, false);
      }
    }
    if (this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0);
    }
  }

  function handleBindInputDrag(target, svgPt) {
    if (!this.engine || !this.engine.activeBindInputs) return;
    const binding = this.engine.activeBindInputs.find(b => b.node === target || b.target === '#' + target.id || (target.id && b.target === target.id));
    if (!binding) return;

    const session = this._activeDragSession || null;
    const offX = session ? (session.grabOffsetX || 0) : 0;
    const offY = session ? (session.grabOffsetY || 0) : 0;

    const axis = binding.axis || 'x';
    const tMin = binding.trackMin !== undefined ? binding.trackMin : (axis === 'y' ? 320 : 60);
    const tMax = binding.trackMax !== undefined ? binding.trackMax : (axis === 'y' ? 80 : 440);
    let ratio = 0;

    if (axis === 'y') {
      const minY = Math.min(tMin, tMax);
      const maxY = Math.max(tMin, tMax);
      const clampedY = Math.max(minY, Math.min(maxY, svgPt.y - offY));
      ratio = (clampedY - tMin) / ((tMax - tMin) || 1);
      _writeSvgTransform(target, `translate(0, ${clampedY.toFixed(1)})`);
    } else if (axis === 'rotary') {
      const center = { x: binding.originX || 0, y: binding.originY || 0 };
      const _maths = (typeof globalThis !== 'undefined' && globalThis.ASTMathsEngine) || (typeof window !== 'undefined' ? window.ASTMathsEngine : null);
      let angleDeg;
      if (_maths && typeof _maths.rotateDialBox === 'function') {
        const rReq = this._rotReq || (this._rotReq = {});
        const rOut = this._rotOut || (this._rotOut = {});
        rReq.x = svgPt.x;
        rReq.y = svgPt.y;
        rReq.cx = center.x;
        rReq.cy = center.y;
        rReq.offsetDeg = 90;
        rReq.minDeg = -135;
        rReq.maxDeg = 135;
        rReq.normalize360 = false;
        rReq.decimals = undefined;
        _maths.rotateDialBox(rReq, rOut);
        angleDeg = rOut.ok ? rOut.angleDeg : 0;
        ratio = rOut.ok ? rOut.ratio : 0;
      } else {
        const angleRad = Math.atan2(svgPt.y - center.y, svgPt.x - center.x);
        angleDeg = (angleRad * 180 / Math.PI) + 90;
        if (angleDeg < -135) angleDeg = -135;
        if (angleDeg > 135) angleDeg = 135;
        ratio = (angleDeg + 135) / 270;
      }
      _writeSvgTransform(target, `rotate(${angleDeg.toFixed(1)} ${center.x} ${center.y})`);
    } else {
      const minX = Math.min(tMin, tMax);
      const maxX = Math.max(tMin, tMax);
      const clampedX = Math.max(minX, Math.min(maxX, svgPt.x - offX));
      ratio = (clampedX - tMin) / ((tMax - tMin) || 1);
      _writeSvgTransform(target, `translate(${clampedX.toFixed(1)}, 0)`);
    }

    ratio = Math.max(0, Math.min(1, ratio));
    const prevVal = this.engine.vars ? this.engine.vars[binding.var] : undefined;
    const val = Number((binding.min + ratio * (binding.max - binding.min)).toFixed(2));
    this.engine.setVar(binding.var, val);
    if (typeof target.setAttribute === 'function' && target.getAttribute('role') === 'slider') {
      target.setAttribute('aria-valuenow', String(val));
    }
    if (val !== prevVal) {
      const atBoundary = (val <= binding.min || val >= binding.max);
      const justHitBoundary = session ? (atBoundary && !session.lastWasBoundary) : false;
      if (session) session.lastWasBoundary = atBoundary;
      const toneRange = typeof target.getAttribute === 'function' ? target.getAttribute('data-gesture-tone-range') : null;
      if (toneRange && typeof this.playValueTone === 'function') {
        this.playValueTone(ratio, toneRange, justHitBoundary);
      } else if (justHitBoundary && typeof this._playNamedTone === 'function') {
        this._playNamedTone('boundary');
      }
      if (typeof this.announceLive === 'function') {
        this.announceLive(`${getControlLabel(target, binding.var)}: ${val}`);
      }
    }
  }

  // =========================================================================
  // Accessible Keyboard Dragging, Slider Control & GrabDragInteraction
  // =========================================================================

  function _emitKeyboardSliderFeedback(host, el, varName, val, ratio, toneRange, hitBound, unit, announceEnabled) {
    if (typeof host.playValueTone === 'function') {
      host.playValueTone(ratio, toneRange || '261.63,523.25', hitBound);
    }
    if (announceEnabled !== false && typeof host.announceLive === 'function') {
      host.announceLive(`${getControlLabel(el, varName)}: ${val}${unit ? ' ' + unit : ''}`);
    }
  }

  function _applySliderValueToTarget(host, target, cfg, nextVal) {
    const clamped = Math.max(cfg.vMin, Math.min(cfg.vMax, nextVal));
    const rounded = Number(clamped.toFixed(cfg.decimals));
    const spanVal = (cfg.vMax - cfg.vMin) || 1;
    const ratio = Math.max(0, Math.min(1, (rounded - cfg.vMin) / spanVal));
    const physRatio = cfg.isInverted ? (1 - ratio) : ratio;

    if (!cfg.isRelative) {
      const tr = _parseTranslateTransform(target);
      let curTx = tr.tx;
      let curTy = tr.ty;
      const base = _getElementBaseOrigin(target);
      if (cfg.axis === 'y' && cfg.hasBoundsY) {
        const targetCoord = cfg.minY + physRatio * (cfg.maxY - cfg.minY);
        const useAbsY = curTy === 0 && cfg.minY >= 0 && base.y >= cfg.minY - 20;
        curTy = useAbsY ? (targetCoord - base.y) : targetCoord;
      } else if (cfg.axis === 'x' && cfg.hasBoundsX) {
        const targetCoord = cfg.minX + physRatio * (cfg.maxX - cfg.minX);
        const useAbsX = curTx === 0 && cfg.minX >= 0 && base.x >= cfg.minX - 20;
        curTx = useAbsX ? (targetCoord - base.x) : targetCoord;
      }
      _writeSvgTransform(target, `translate(${curTx.toFixed(1)}, ${curTy.toFixed(1)})`);
    }

    if (cfg.varName) host._writeEngineVar(cfg.varName, rounded);
    if (typeof target.setAttribute === 'function') target.setAttribute('aria-valuenow', String(rounded));
    _invalidateNodeBindings(host, target);
    if (cfg.isSeek && host.engine && typeof host.engine.seek === 'function') {
      host.engine.seek(ratio);
    } else if (host.engine && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return { val: rounded, ratio };
  }

  function handleFocusedDraggableKey(host, focusedEl, e, scene) {
    if (!focusedEl || !e || typeof focusedEl.getAttribute !== 'function') return false;
    if (focusedEl.getAttribute('data-ast-locked') === '1') return false;

    const dragKind = focusedEl.getAttribute('data-draggable');
    const isBindInput = focusedEl.hasAttribute('data-bind-input') || Boolean(
      host.engine && Array.isArray(host.engine.activeBindInputs) &&
      host.engine.activeBindInputs.some(b => b.node === focusedEl || b.target === '#' + focusedEl.id || (focusedEl.id && b.target === focusedEl.id))
    );
    if (!dragKind && !isBindInput) return false;

    const code = e.code || '';
    const key = e.key || '';
    const isArrow = code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' ||
      key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
    const isPage = code === 'PageUp' || code === 'PageDown' || key === 'PageUp' || key === 'PageDown';
    const isHomeEnd = code === 'Home' || code === 'End' || key === 'Home' || key === 'End';
    const isActivate = code === 'Space' || code === 'Enter' || key === ' ' || key === 'Enter';
    const isPosDir = code === 'ArrowRight' || code === 'ArrowUp' || code === 'PageUp' ||
      key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageUp';

    // 1. Legacy [data-bind-input] Slider Keyboard Control
    if (isBindInput && (isArrow || isPage || isHomeEnd)) {
      const binding = host.engine.activeBindInputs.find(b => b.node === focusedEl || b.target === '#' + focusedEl.id || (focusedEl.id && b.target === focusedEl.id));
      if (!binding) return false;
      const span = (binding.max - binding.min) || 100;
      const baseStep = typeof binding.step === 'number' && binding.step > 0 ? binding.step : (span / 20);
      const step = e.shiftKey ? (baseStep * 0.2) : (isPage ? baseStep * 5 : baseStep);
      const cur = (host.engine.vars && typeof host.engine.vars[binding.var] === 'number') ? host.engine.vars[binding.var] : binding.min;
      const next = (code === 'Home' || key === 'Home')
        ? binding.min
        : ((code === 'End' || key === 'End') ? binding.max : (cur + (isPosDir ? step : -step)));

      const clamped = Number(Math.max(binding.min, Math.min(binding.max, next)).toFixed(2));
      const ratio = Math.max(0, Math.min(1, (clamped - binding.min) / span));
      const axis = binding.axis || 'x';
      const tMin = binding.trackMin !== undefined ? binding.trackMin : (axis === 'y' ? 320 : 60);
      const tMax = binding.trackMax !== undefined ? binding.trackMax : (axis === 'y' ? 80 : 440);
      const pos = tMin + ratio * (tMax - tMin);
      if (axis === 'y') _writeSvgTransform(focusedEl, `translate(0, ${pos.toFixed(1)})`);
      else if (axis === 'rotary') _writeSvgTransform(focusedEl, `rotate(${(-135 + ratio * 270).toFixed(1)} ${binding.originX || 0} ${binding.originY || 0})`);
      else _writeSvgTransform(focusedEl, `translate(${pos.toFixed(1)}, 0)`);
      host.engine.setVar(binding.var, clamped);
      focusedEl.setAttribute('aria-valuenow', String(clamped));
      if (typeof host.engine.applyBindings === 'function') host.engine.applyBindings(host.engine.progress || 0, 0, false);
      _emitKeyboardSliderFeedback(
        host, focusedEl, binding.var, clamped, ratio,
        focusedEl.getAttribute('data-gesture-tone-range'),
        clamped <= binding.min || clamped >= binding.max,
        '', true
      );
      return true;
    }

    // 2. Rotatable Dial Keyboard Control
    if (dragKind === 'rotate' && (isArrow || isPage || isHomeEnd)) {
      const cx = parseFloat(focusedEl.getAttribute('data-gesture-cx') || '400');
      const cy = parseFloat(focusedEl.getAttribute('data-gesture-cy') || '240');
      const varName = focusedEl.getAttribute('data-gesture-var');
      const rawStep = parseFloat(focusedEl.getAttribute('data-gesture-step') || '15');
      const baseStep = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 15;
      const rawFine = parseFloat(focusedEl.getAttribute('data-fine-step') || '');
      const rawCoarse = parseFloat(focusedEl.getAttribute('data-coarse-step') || '');
      const step = e.shiftKey
        ? (Number.isFinite(rawFine) && rawFine > 0 ? rawFine : 1)
        : (isPage ? (Number.isFinite(rawCoarse) && rawCoarse > 0 ? rawCoarse : 45) : baseStep);
      const cur = (varName && host.engine && host.engine.vars && typeof host.engine.vars[varName] === 'number')
        ? host.engine.vars[varName]
        : 0;
      let next = cur;
      if (code === 'Home' || key === 'Home') next = 0;
      else if (code === 'End' || key === 'End') next = 360;
      else if (isPosDir) next = (cur + step) % 360;
      else next = ((cur - step) % 360 + 360) % 360;
      const rounded = parseFloat(next.toFixed(1));
      _writeSvgTransform(focusedEl, `rotate(${rounded.toFixed(1)} ${cx} ${cy})`);
      if (varName) host._writeEngineVar(varName, rounded);
      focusedEl.setAttribute('aria-valuenow', String(rounded));
      if (host.engine && typeof host.engine.applyBindings === 'function') host.engine.applyBindings(host.engine.progress || 0, 0, false);
      _emitKeyboardSliderFeedback(
        host, focusedEl, varName, rounded, rounded / 360,
        focusedEl.getAttribute('data-gesture-tone-range'),
        false,
        focusedEl.getAttribute('data-unit') || 'degrees',
        true
      );
      return true;
    }

    // 3. Generic Draggable: 1D Slider vs 2D GrabDragInteraction
    if (dragKind === 'generic') {
      const cfg = buildGenericDragCfg(host, focusedEl);
      const is1DSlider = (cfg.axis === 'x' || cfg.axis === 'y') && !cfg.dropZoneSpec;

      if (is1DSlider && (isArrow || isPage || isHomeEnd)) {
        const span = (cfg.vMax - cfg.vMin) || 100;
        const baseStep = cfg.stepVal > 0 ? cfg.stepVal : (span / 20);
        const fine = cfg.fineStep || Math.max(0.01, baseStep * 0.1);
        const coarse = cfg.coarseStep || Math.min(span, baseStep * 5);
        const step = e.shiftKey ? fine : (isPage ? coarse : baseStep);
        const cur = (cfg.varName && host.engine && host.engine.vars && typeof host.engine.vars[cfg.varName] === 'number')
          ? host.engine.vars[cfg.varName]
          : cfg.vMin;
        const next = (code === 'Home' || key === 'Home')
          ? cfg.vMin
          : ((code === 'End' || key === 'End') ? cfg.vMax : (cur + (isPosDir ? step : -step)));
        const res = _applySliderValueToTarget(host, focusedEl, cfg, next);
        _emitKeyboardSliderFeedback(
          host, focusedEl, cfg.varName, res.val, res.ratio,
          cfg.toneRange,
          res.val <= cfg.vMin || res.val >= cfg.vMax,
          cfg.unit,
          cfg.announceEnabled
        );
        return true;
      }

      // 2D Draggable / :drop-zone GrabDragInteraction (Space/Enter to grab/drop, Arrows to move, Escape to cancel)
      const isGrabbed = Boolean(host._activeKeyboardGrab && host._activeKeyboardGrab.target === focusedEl);
      if (isActivate) {
        if (e.repeat) return true;
        if (!isGrabbed) {
          const tr = _parseTranslateTransform(focusedEl);
          const base = _getElementBaseOrigin(focusedEl);
          if (cfg.dropZoneSpec && cfg.dropZoneSpec.bringToFront === true && focusedEl.parentNode && typeof focusedEl.parentNode.appendChild === 'function') {
            focusedEl.parentNode.appendChild(focusedEl);
          }
          host._activeKeyboardGrab = {
            target: focusedEl,
            cfg,
            curTx: tr.tx,
            curTy: tr.ty,
            initX: base.x,
            initY: base.y,
            targetInitial: {
              transform: tr.transform,
              initTx: tr.tx,
              initTy: tr.ty,
              x: base.x,
              y: base.y,
              initVarVal: (cfg.varName && host.engine && host.engine.vars) ? host.engine.vars[cfg.varName] : undefined
            },
            rollbackSnap: captureRollbackSnapshot(host, focusedEl, [cfg.varName, cfg.varX, cfg.varY])
          };
          focusedEl.setAttribute('aria-grabbed', 'true');
          if (focusedEl.classList) focusedEl.classList.add('ast-keyboard-grabbed');
          host._playNamedTone('grab');
          if (typeof host.announceLive === 'function') {
            host.announceLive(`Grabbed ${getControlLabel(focusedEl)}. Use arrow keys to move, Space to drop, Escape to cancel.`, { immediate: true });
          }
          return true;
        }
        const grab = host._activeKeyboardGrab;
        host._activeKeyboardGrab = null;
        focusedEl.setAttribute('aria-grabbed', 'false');
        if (focusedEl.classList) focusedEl.classList.remove('ast-keyboard-grabbed');
        const prevTargetInit = host.targetInitial;
        host.targetInitial = grab.targetInitial;
        let handledDrop = false;
        try {
          const box = getElementSvgBoxCenter(focusedEl);
          grab.cfg.lastSvgPt = box ? { x: box.cx, y: box.cy } : null;
          handledDrop = finalizeDropZone(host, focusedEl, grab.cfg, null);
        } finally {
          host.targetInitial = prevTargetInit;
        }
        if (!handledDrop) host._playNamedTone('release');
        if (typeof host.announceLive === 'function') {
          host.announceLive(`Dropped ${getControlLabel(focusedEl)}`, { immediate: true });
        }
        return true;
      }

      if ((isArrow || isPage) && (isGrabbed || !cfg.dropZoneSpec)) {
        const grab = isGrabbed ? host._activeKeyboardGrab : null;
        const activeCfg = grab ? grab.cfg : cfg;
        const nudge = e.shiftKey ? 3 : (isPage ? 32 : 12);
        let dx = 0;
        let dy = 0;
        if (code === 'ArrowLeft' || key === 'ArrowLeft') dx = -nudge;
        else if (code === 'ArrowRight' || key === 'ArrowRight') dx = nudge;
        else if (code === 'ArrowUp' || code === 'PageUp' || key === 'ArrowUp' || key === 'PageUp') dy = -nudge;
        else if (code === 'ArrowDown' || code === 'PageDown' || key === 'ArrowDown' || key === 'PageDown') dy = nudge;

        const tr = _parseTranslateTransform(focusedEl);
        let nextTx = (grab ? grab.curTx : tr.tx) + (activeCfg.axis !== 'y' ? dx : 0);
        let nextTy = (grab ? grab.curTy : tr.ty) + (activeCfg.axis !== 'x' ? dy : 0);
        const initX = grab ? grab.initX : 0;
        const initY = grab ? grab.initY : 0;

        let effectiveX = nextTx;
        let effectiveY = nextTy;
        if (activeCfg.hasBoundsX) {
          const absX = Math.max(activeCfg.minX, Math.min(activeCfg.maxX, initX + nextTx));
          if (initX >= activeCfg.minX - 20 && activeCfg.minX >= 0) {
            nextTx = absX - initX;
            effectiveX = absX;
          } else {
            nextTx = Math.max(activeCfg.minX, Math.min(activeCfg.maxX, nextTx));
            effectiveX = nextTx;
          }
        }
        if (activeCfg.hasBoundsY) {
          const absY = Math.max(activeCfg.minY, Math.min(activeCfg.maxY, initY + nextTy));
          if (initY >= activeCfg.minY - 20 && activeCfg.minY >= 0) {
            nextTy = absY - initY;
            effectiveY = absY;
          } else {
            nextTy = Math.max(activeCfg.minY, Math.min(activeCfg.maxY, nextTy));
            effectiveY = nextTy;
          }
        }

        if (grab) {
          grab.curTx = nextTx;
          grab.curTy = nextTy;
        }
        _writeSvgTransform(focusedEl, `translate(${nextTx.toFixed(1)}, ${nextTy.toFixed(1)})`);
        if (activeCfg.varX && activeCfg.axis !== 'y') host._writeEngineVar(activeCfg.varX, Math.round(effectiveX));
        if (activeCfg.varY && activeCfg.axis !== 'x') host._writeEngineVar(activeCfg.varY, Math.round(effectiveY));

        if (activeCfg.dropZoneSpec) {
          const box = getElementSvgBoxCenter(focusedEl);
          const pt = box ? { x: box.cx, y: box.cy } : { x: effectiveX, y: effectiveY };
          activeCfg.lastSvgPt = pt;
          const prevZone = activeCfg.lastHoveredZoneEl;
          updateDropZoneHover(host, focusedEl, activeCfg, pt);
          if (activeCfg.lastHoveredZoneEl && activeCfg.lastHoveredZoneEl !== prevZone && typeof host.announceLive === 'function') {
            const zLbl = getControlLabel(activeCfg.lastHoveredZoneEl, activeCfg.lastHoveredZoneEl.getAttribute('data-zone') || 'drop zone');
            host.announceLive(`Over ${zLbl}`, { immediate: true });
          }
        }
        if (host.engine && typeof host.engine.applyBindings === 'function') {
          host.engine.applyBindings(host.engine.progress || 0, 0, false);
        }
        host._playNamedTone('key');
        return true;
      }
    }
    return false;
  }

  // =========================================================================
  // Generic :aimable (Pivot-to-Pointer, Target Window & Sweep) & :drop-zone
  // =========================================================================

  function findAimGestureForEl(host, targetEl, cache) {
    if (!targetEl || !cache || !Array.isArray(cache.aimable)) return null;
    for (let i = 0; i < cache.aimable.length; i++) {
      const g = cache.aimable[i];
      if (!g || !g.target) continue;
      if ((typeof targetEl.matches === 'function' && targetEl.matches(g.target)) || _matchGestureTarget(targetEl, g) === targetEl) {
        return g;
      }
    }
    return null;
  }

  function _resolveAimPivot(el, g) {
    if (g && typeof g.cx === 'number' && Number.isFinite(g.cx) && typeof g.cy === 'number' && Number.isFinite(g.cy)) {
      return { cx: g.cx, cy: g.cy };
    }
    const attrCx = el && typeof el.getAttribute === 'function' ? parseFloat(el.getAttribute('data-gesture-cx') || '') : NaN;
    const attrCy = el && typeof el.getAttribute === 'function' ? parseFloat(el.getAttribute('data-gesture-cy') || '') : NaN;
    if (Number.isFinite(attrCx) && Number.isFinite(attrCy)) {
      return { cx: attrCx, cy: attrCy };
    }
    if (el && typeof el.getBBox === 'function') {
      try {
        const b = el.getBBox();
        if (Number.isFinite(b.x) && Number.isFinite(b.y)) {
          return { cx: b.x + (b.width || 0) * 0.5, cy: b.y + (b.height || 0) * 0.5 };
        }
      } catch (_) {}
    }
    return { cx: 400, cy: 240 };
  }

  function startAimSession(host, aimEl, aimGesture, svgPt) {
    const pivot = _resolveAimPivot(aimEl, aimGesture);
    const state = {
      gesture: aimGesture || null,
      cx: pivot.cx,
      cy: pivot.cy,
      lastAngle: null
    };
    if (aimGesture && aimGesture.holdVar) {
      const activeVal = aimGesture.val !== undefined ? aimGesture.val : 1;
      host._writeEngineVar(aimGesture.holdVar, activeVal);
    }
    applyAimAtPoint(host, aimEl, aimGesture, svgPt, state);
    return state;
  }

  function applyAimAtPoint(host, targetEl, g, svgPt, state) {
    if (!targetEl || !svgPt) return;
    const pivot = (state && Number.isFinite(state.cx) && Number.isFinite(state.cy))
      ? state
      : _resolveAimPivot(targetEl, g);
    const cx = pivot.cx;
    const cy = pivot.cy;
    const dx = svgPt.x - cx;
    const dy = svgPt.y - cy;
    const dist = Math.hypot(dx, dy);
    const offsetDeg = (g && typeof g.angleOffset === 'number' && Number.isFinite(g.angleOffset)) ? g.angleOffset : 0;
    let angleDeg = (Math.atan2(dy, dx) * (180 / Math.PI)) + offsetDeg;

    const hasMin = g && typeof g.min === 'number' && Number.isFinite(g.min);
    const hasMax = g && typeof g.max === 'number' && Number.isFinite(g.max);
    if (hasMin && g.min < 0) {
      while (angleDeg > 180) angleDeg -= 360;
      while (angleDeg < -180) angleDeg += 360;
    } else {
      angleDeg = ((angleDeg % 360) + 360) % 360;
    }
    if (hasMin && angleDeg < g.min) angleDeg = g.min;
    if (hasMax && angleDeg > g.max) angleDeg = g.max;

    const roundedAngle = parseFloat(angleDeg.toFixed(1));
    if (!g || g.noTransform !== true) {
      _writeSvgTransform(targetEl, `rotate(${roundedAngle.toFixed(1)} ${cx} ${cy})`);
      _invalidateNodeBindings(host, targetEl);
    }

    const angleVar = (g && (g.angleVar || g.var)) || (typeof targetEl.getAttribute === 'function' ? targetEl.getAttribute('data-gesture-var') : null);
    if (angleVar) host._writeEngineVar(angleVar, roundedAngle);
    if (g && g.distVar) host._writeEngineVar(g.distVar, Math.round(dist));

    const hasWindow = Boolean(
      g &&
      typeof g.targetMin === 'number' && Number.isFinite(g.targetMin) &&
      typeof g.targetMax === 'number' && Number.isFinite(g.targetMax)
    );
    const inZone = hasWindow ? (roundedAngle >= g.targetMin && roundedAngle <= g.targetMax) : true;
    if (g && g.inZoneVar && hasWindow) {
      host._writeEngineVar(g.inZoneVar, inZone ? 1 : 0);
    }

    if (g && g.sweepVar && host.engine && host.engine.vars) {
      if (state && typeof state.lastAngle === 'number' && inZone) {
        const deltaDeg = Math.abs(roundedAngle - state.lastAngle);
        if (deltaDeg > 0.25 && deltaDeg < 90) {
          const rate = (typeof g.sweepRate === 'number' && Number.isFinite(g.sweepRate) && g.sweepRate > 0) ? g.sweepRate : 1.0;
          const curSweep = Number(host.engine.vars[g.sweepVar]) || 0;
          const nextSweep = Math.min(100, parseFloat((curSweep + deltaDeg * 0.5 * rate).toFixed(1)));
          host._writeEngineVar(g.sweepVar, nextSweep);
        }
      }
      if (state) state.lastAngle = roundedAngle;
    }

    if (host.engine && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0);
    }
  }

  function handleAimDrag(target, svgPt) {
    const st = this._activeAimState;
    const g = (st && st.gesture) || (typeof this._getSceneGestureCache === 'function' ? findAimGestureForEl(this, target, this._getSceneGestureCache(this.engine && this.engine.scene)) : null);
    applyAimAtPoint(this, target, g, svgPt, st);
  }

  function findDropZoneGestureForEl(host, targetEl) {
    if (!host || !targetEl || !host.engine || !host.engine.scene || typeof host._getSceneGestureCache !== 'function') return null;
    const cache = host._getSceneGestureCache(host.engine.scene);
    const dzList = cache && cache.dropZones;
    if (!Array.isArray(dzList) || dzList.length === 0) return null;
    for (let i = 0; i < dzList.length; i++) {
      const g = dzList[i];
      if (!g || !g.target) continue;
      if ((typeof targetEl.matches === 'function' && targetEl.matches(g.target)) || _matchGestureTarget(targetEl, g) === targetEl) {
        return g;
      }
    }
    return null;
  }

  function getElementSvgBoxCenter(el) {
    if (!el) return null;
    let bx = 0, by = 0, bw = 0, bh = 0;
    let ok = false;
    if (typeof el.getBBox === 'function') {
      try {
        const b = el.getBBox();
        if (Number.isFinite(b.x) && Number.isFinite(b.y)) {
          bx = b.x; by = b.y; bw = b.width || 0; bh = b.height || 0;
          ok = true;
        }
      } catch (_) {}
    }
    if (!ok && typeof el.getAttribute === 'function') {
      const ax = parseFloat(el.getAttribute('x') || el.getAttribute('cx') || '');
      const ay = parseFloat(el.getAttribute('y') || el.getAttribute('cy') || '');
      const aw = parseFloat(el.getAttribute('width') || '0') || 0;
      const ah = parseFloat(el.getAttribute('height') || '0') || 0;
      if (Number.isFinite(ax) && Number.isFinite(ay)) {
        bx = ax; by = ay; bw = aw; bh = ah;
        ok = true;
      }
    }
    if (!ok) return null;
    const tr = _parseTranslateTransform(el);
    return {
      x: bx + tr.tx,
      y: by + tr.ty,
      width: bw,
      height: bh,
      cx: bx + tr.tx + bw * 0.5,
      cy: by + tr.ty + bh * 0.5
    };
  }

  function _matchDropZoneAt(host, spec, targetEl, svgPt) {
    if (!host || !host.stageSvg || !spec) return null;
    const selector = spec.zones || spec.dropZone;
    if (!selector || typeof host.stageSvg.querySelectorAll !== 'function') return null;
    let zoneNodes;
    try {
      zoneNodes = host.stageSvg.querySelectorAll(selector);
    } catch (_) {
      return null;
    }
    if (!zoneNodes || zoneNodes.length === 0) return null;

    const draggedBox = getElementSvgBoxCenter(targetEl);
    const probeX = draggedBox ? draggedBox.cx : (svgPt ? svgPt.x : 0);
    const probeY = draggedBox ? draggedBox.cy : (svgPt ? svgPt.y : 0);
    const pad = (typeof spec.snapRadius === 'number' && Number.isFinite(spec.snapRadius) && spec.snapRadius >= 0) ? spec.snapRadius : 24;

    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < zoneNodes.length; i++) {
      const zEl = zoneNodes[i];
      if (!zEl || zEl === targetEl || _isNodeBlocked(host.stageSvg, zEl)) continue;
      if (spec.lockOnDrop === true && typeof zEl.getAttribute === 'function' && zEl.getAttribute('data-ast-occupied') === '1') {
        continue;
      }
      if (spec.matchAttr && typeof targetEl.getAttribute === 'function' && typeof zEl.getAttribute === 'function') {
        const pieceKey = targetEl.getAttribute(spec.matchAttr);
        const zoneKey = zEl.getAttribute(spec.matchAttr);
        if (pieceKey === null || zoneKey === null || String(pieceKey).trim() !== String(zoneKey).trim()) {
          continue;
        }
      }
      const zb = getElementSvgBoxCenter(zEl);
      if (!zb) continue;
      const insideExpanded =
        probeX >= (zb.x - pad) &&
        probeX <= (zb.x + zb.width + pad) &&
        probeY >= (zb.y - pad) &&
        probeY <= (zb.y + zb.height + pad);
      const dist = Math.hypot(probeX - zb.cx, probeY - zb.cy);
      if (insideExpanded || dist <= pad) {
        if (dist < bestDist) {
          bestDist = dist;
          const attrName = spec.zoneAttr || 'data-zone-id';
          const rawAttr = typeof zEl.getAttribute === 'function' ? zEl.getAttribute(attrName) : null;
          let zoneValue = rawAttr !== null && rawAttr !== '' ? rawAttr : (i + 1);
          if (typeof zoneValue === 'string' && /^-?\d+(?:\.\d+)?$/.test(zoneValue.trim())) {
            zoneValue = Number(zoneValue.trim());
          }
          best = { el: zEl, index: i, cx: zb.cx, cy: zb.cy, zoneValue };
        }
      }
    }
    return best;
  }

  function updateDropZoneHover(host, targetEl, cfg, svgPt) {
    const spec = cfg && cfg.dropZoneSpec;
    if (!spec) return;
    const match = _matchDropZoneAt(host, spec, targetEl, svgPt);
    const prevEl = cfg.lastHoveredZoneEl;
    if (prevEl && prevEl !== (match && match.el) && prevEl.classList) {
      prevEl.classList.remove('ast-drop-zone-active');
    }
    if (match && match.el && match.el.classList) {
      match.el.classList.add('ast-drop-zone-active');
    }
    cfg.lastHoveredZoneEl = match ? match.el : null;
    if (spec.hoverZoneVar) {
      host._writeEngineVar(spec.hoverZoneVar, match ? match.zoneValue : 0);
    }
  }

  function finalizeDropZone(host, targetEl, cfg, e) {
    const spec = cfg && cfg.dropZoneSpec;
    if (!spec) return false;
    if (cfg.lastHoveredZoneEl && cfg.lastHoveredZoneEl.classList) {
      cfg.lastHoveredZoneEl.classList.remove('ast-drop-zone-active');
      cfg.lastHoveredZoneEl = null;
    }
    if (spec.hoverZoneVar) {
      host._writeEngineVar(spec.hoverZoneVar, 0);
    }
    const upPt = (e && typeof e.clientX === 'number') ? host.screenToSvg(e.clientX, e.clientY) : cfg.lastSvgPt;
    const match = _matchDropZoneAt(host, spec, targetEl, upPt);

    if (match) {
      if (spec.snap !== false) {
        const curBox = getElementSvgBoxCenter(targetEl);
        if (curBox) {
          const tr = _parseTranslateTransform(targetEl);
          const snapTx = tr.tx + (match.cx - curBox.cx);
          const snapTy = tr.ty + (match.cy - curBox.cy);
          _writeSvgTransform(targetEl, `translate(${snapTx.toFixed(1)}, ${snapTy.toFixed(1)})`);
          if (cfg.varX) host._writeEngineVar(cfg.varX, Math.round(match.cx));
          if (cfg.varY) host._writeEngineVar(cfg.varY, Math.round(match.cy));
        }
      }
      if (spec.dropVar) {
        const dropValue = spec.dropVal !== undefined ? spec.dropVal : match.zoneValue;
        host._writeEngineVar(spec.dropVar, dropValue);
      }
      const wasPlaced = typeof targetEl.getAttribute === 'function' && targetEl.getAttribute('data-ast-placed') === '1';
      if (typeof targetEl.setAttribute === 'function') targetEl.setAttribute('data-ast-placed', '1');
      if (spec.lockOnDrop === true) {
        if (typeof targetEl.setAttribute === 'function') targetEl.setAttribute('data-ast-locked', '1');
        if (targetEl.classList) targetEl.classList.add('ast-drop-locked');
        if (targetEl.style) targetEl.style.cursor = 'default';
        if (match.el && typeof match.el.setAttribute === 'function') match.el.setAttribute('data-ast-occupied', '1');
      }
      if (spec.countVar && !wasPlaced && host.engine && host.engine.vars) {
        const curCount = Number(host.engine.vars[spec.countVar]) || 0;
        host._writeEngineVar(spec.countVar, curCount + 1);
      }
      if (spec.dropTone) {
        const hz = parseFloat(String(spec.dropTone));
        if (Number.isFinite(hz) && hz > 0 && typeof host.playAudioTone === 'function') {
          host.playAudioTone(hz, 'triangle', 0.08, 0.16);
        } else if (typeof host._playNamedTone === 'function') {
          host._playNamedTone(String(spec.dropTone));
        }
      } else if (typeof host.playAudioTone === 'function') {
        host.playAudioTone(784, 'triangle', 0.08, 0.16);
      }
    } else {
      if (spec.returnOnMiss === true && host.targetInitial) {
        _writeSvgTransform(targetEl, host.targetInitial.transform || `translate(${(host.targetInitial.initTx || 0).toFixed(1)}, ${(host.targetInitial.initTy || 0).toFixed(1)})`);
        if (cfg.varName && host.targetInitial.initVarVal !== undefined) {
          host._writeEngineVar(cfg.varName, host.targetInitial.initVarVal);
        }
      }
      if (spec.missVar && host.engine && host.engine.vars) {
        const curMiss = Number(host.engine.vars[spec.missVar]) || 0;
        const delta = (typeof spec.missDelta === 'number' && Number.isFinite(spec.missDelta)) ? spec.missDelta : 1;
        host._writeEngineVar(spec.missVar, curMiss + delta);
      }
      if (spec.missTone) {
        const hz = parseFloat(String(spec.missTone));
        if (Number.isFinite(hz) && hz > 0 && typeof host.playAudioTone === 'function') {
          host.playAudioTone(hz, 'sawtooth', 0.07, 0.16);
        } else if (typeof host._playNamedTone === 'function') {
          host._playNamedTone(String(spec.missTone));
        }
      } else if (typeof host._playNamedTone === 'function') {
        host._playNamedTone('release');
      }
    }

    if (host.engine && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return true;
  }

  const ASTGesturesDrag = {
    getControlLabel,
    captureRollbackSnapshot,
    handleTrackballDrag,
    buildGenericDragCfg,
    handleGenericDrag,
    handleRotateDrag,
    handleBindInputDrag,
    handleFocusedDraggableKey,
    findAimGestureForEl,
    startAimSession,
    applyAimAtPoint,
    handleAimDrag,
    findDropZoneGestureForEl,
    getElementSvgBoxCenter,
    updateDropZoneHover,
    finalizeDropZone
  };

  global.ASTGesturesDrag = ASTGesturesDrag;
  if (typeof window !== 'undefined') window.ASTGesturesDrag = ASTGesturesDrag;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesDrag;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
