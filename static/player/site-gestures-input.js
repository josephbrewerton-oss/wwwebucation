/**
 * static/player/site-gestures-input.js
 *
 * St Joseph's Educational Media Suite - Keyboard, Switch, Stage Enhancement & Pointer Drag Input VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency UMD/IIFE peer module for ASTDirectGestureSubsystem.
 * Provides Priority 1/2/3 keyboard & switch navigation, declarative SVG stage interactivity
 * enhancement, screen-to-SVG projection, and pointer/trackball/generic/rotate/bind-input handlers.
 * Loaded strictly before site-gestures.js.
 */

(function (global) {
  'use strict';

  function _resolveGlobalCustomActions(ctx) {
    if (ctx && ctx.constructor && ctx.constructor._customActions) {
      return ctx.constructor._customActions;
    }
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : undefined);
    return ctor && ctor._customActions ? ctor._customActions : null;
  }

  function _resolveGlobalCustomGestureSkills(ctx) {
    if (ctx && ctx.constructor && ctx.constructor._customGestureSkills) {
      return ctx.constructor._customGestureSkills;
    }
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : undefined);
    return ctor && ctor._customGestureSkills ? ctor._customGestureSkills : null;
  }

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

  function _isDescendantOf(ancestor, node) {
    if (!ancestor || !node || ancestor === node) return false;
    if (typeof ancestor.contains === 'function') {
      try { return ancestor.contains(node); } catch (_) {}
    }
    let cur = node.parentNode;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  function _preserveAllPointerEvents(node) {
    if (!node) return false;
    return (typeof node.getAttribute === 'function' && node.getAttribute('pointer-events') === 'all') ||
      (node.style && node.style.pointerEvents === 'all');
  }

  function _matchGestureTarget(targetEl, g) {
    if (!targetEl || typeof targetEl.closest !== 'function' || !g) return null;
    let hitEl = g.target ? targetEl.closest(g.target) : null;
    if (!hitEl && g.hitTarget) {
      hitEl = targetEl.closest(g.hitTarget);
    }
    return hitEl;
  }

  /**
   * Prunes outer ancestor matches when a nested descendant target also matched,
   * preventing overlapping/nested button double-firing while preserving multiple
   * gestures bound to the exact same element (or ancestors opting in via :bubble true).
   */
  function _pruneOverlappingMatches(gesturesArr, elsArr) {
    const len = gesturesArr.length;
    if (len <= 1) return;
    let writeIdx = 0;
    for (let i = 0; i < len; i++) {
      const g = gesturesArr[i];
      const el = elsArr[i];
      let shadowed = false;
      if (g && g.bubble !== true && el) {
        for (let j = 0; j < len; j++) {
          if (i === j) continue;
          const otherEl = elsArr[j];
          if (otherEl && otherEl !== el && _isDescendantOf(el, otherEl)) {
            shadowed = true;
            break;
          }
        }
      }
      if (!shadowed) {
        gesturesArr[writeIdx] = g;
        elsArr[writeIdx] = el;
        writeIdx++;
      }
    }
    gesturesArr.length = writeIdx;
    elsArr.length = writeIdx;
  }

  function _syncStateButtonAria(ctx, g, matchedEl) {
    if (!g || !g.stateButton || !g.activeVar || !g.toggleVar || g.toggleVar !== g.activeVar) return;
    if (!ctx || !ctx.engine || !ctx.engine.vars) return;
    const targetEl = (ctx.stageSvg && g.target && typeof ctx.stageSvg.querySelector === 'function')
      ? (ctx.stageSvg.querySelector(g.target) || matchedEl)
      : matchedEl;
    if (targetEl && typeof targetEl.setAttribute === 'function') {
      targetEl.setAttribute('aria-pressed', ctx.engine.vars[g.activeVar] ? 'true' : 'false');
    }
  }

  function _gestureNeedsHoldLoop(g) {
    if (!g || g.hold === false) return false;
    if (g.type === 'holdable' || g.hold === true || g.holdVar) return true;
    if (typeof g.repeatMs === 'number' && g.repeatMs > 0) return true;
    if (g.stepVar || typeof g.step === 'string') return true;
    return false;
  }

  function _initialRepeatAccMs(g) {
    if (!(typeof g.repeatMs === 'number' && g.repeatMs > 0)) return 0;
    const delayMs = (typeof g.holdDelayMs === 'number' && Number.isFinite(g.holdDelayMs) && g.holdDelayMs >= 0)
      ? g.holdDelayMs
      : 160;
    return delayMs > 0 ? g.repeatMs : 0;
  }

  function _createHeldEntry(gestures, matchedEls, now) {
    const gCopy = gestures.slice();
    const eCopy = matchedEls.slice();
    const repeatAccMs = new Float64Array(gCopy.length);
    for (let i = 0; i < gCopy.length; i++) {
      repeatAccMs[i] = _initialRepeatAccMs(gCopy[i]);
    }
    return {
      gestures: gCopy,
      matchedEls: eCopy,
      pressedAt: now,
      elapsedMs: 0,
      repeatAccMs
    };
  }

  // =========================================================================
  // Priority 1, 2 & 3 Keyboard & Switch Navigation Handler
  // =========================================================================

  function _handleCheckpointModalKeys(e) {
    if (!this._isControlEnabled('quiz-keys')) return false;

    const modal = document.querySelector(
      '.interactive-card:not(.hidden), #interactive-modal:not(.hidden), [data-checkpoint-modal="true"]'
    );
    if (!modal || modal.offsetParent === null) return false;

    const keyLower = (e.key || '').toLowerCase();
    const optionMap = { '1': 0, 'a': 0, '2': 1, 'b': 1, '3': 2, 'c': 2, '4': 3, 'd': 3 };

    if (keyLower in optionMap) {
      const options = modal.querySelectorAll('.interactive-opt-btn, button[data-option], .checkpoint-option, .quiz-option');
      const targetBtn = options[optionMap[keyLower]];
      if (targetBtn && !targetBtn.disabled && targetBtn.offsetParent !== null) {
        e.preventDefault();
        targetBtn.click();
        this._playNamedTone('click');
        return true;
      }
    }

    if (e.code === 'Enter' || e.code === 'Space') {
      const confirmBtn = modal.querySelector(
        '#interactive-continue-btn, #btn-checkpoint-continue, #btn-checkpoint-close, [data-checkpoint-confirm], button.primary'
      );
      if (confirmBtn && !confirmBtn.disabled && confirmBtn.offsetParent !== null) {
        e.preventDefault();
        confirmBtn.click();
        this._playNamedTone('click');
        return true;
      }
    }

    return false;
  }

  function _resolveDragModeHandler(host, mode) {
    if (!mode) return null;
    if (host._customDragModes && host._customDragModes.has(mode)) {
      return host._customDragModes.get(mode);
    }
    const ctor = (host && host.constructor && host.constructor._customDragModes)
      ? host.constructor
      : (global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null));
    if (ctor && ctor._customDragModes && ctor._customDragModes.has(mode)) {
      return ctor._customDragModes.get(mode);
    }
    return null;
  }

  function _collectMatchingKeys(host, cache, e, out) {
    out.length = 0;
    if (!cache) return out;
    const byCode = cache.keysByCode;
    const byKey = cache.keysByKey;
    const wild = cache.keysWildcard;
    if (!byCode && !byKey) {
      const keyGestures = cache.keys || [];
      for (let i = 0; i < keyGestures.length; i++) {
        const g = keyGestures[i];
        if (host._gestureMatchesKey(g, e)) out.push(g);
      }
      return out;
    }
    if (e.code && byCode) {
      const bucket = byCode.get(e.code);
      if (bucket) {
        for (let i = 0; i < bucket.length; i++) {
          const g = bucket[i];
          if (host._gestureMatchesKey(g, e)) out.push(g);
        }
      }
    }
    if (e.key && byKey) {
      const bucket = byKey.get(String(e.key).toLowerCase());
      if (bucket) {
        for (let i = 0; i < bucket.length; i++) {
          const g = bucket[i];
          if (out.indexOf(g) === -1 && host._gestureMatchesKey(g, e)) out.push(g);
        }
      }
    }
    if (wild && wild.length > 0) {
      for (let i = 0; i < wild.length; i++) {
        const g = wild[i];
        if (out.indexOf(g) === -1 && host._gestureMatchesKey(g, e)) out.push(g);
      }
    }
    return out;
  }

  function _findUniversalKeyRule(host, e) {
    const profile = host.playerProfile;
    const list = profile && profile.universalKeys;
    if (!Array.isArray(list) || list.length === 0) return null;
    if (profile._uKeyIndexSource !== list || profile._uKeyIndexLen !== list.length) {
      const byCode = new Map();
      const byKey = new Map();
      const rest = [];
      const add = (m, k, r) => {
        let b = m.get(k);
        if (!b) { b = []; m.set(k, b); }
        b.push(r);
      };
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (r && r.code) add(byCode, r.code, r);
        else if (r && r.key) add(byKey, String(r.key).toLowerCase(), r);
        else if (r) rest.push(r);
      }
      profile._uKeyByCode = byCode;
      profile._uKeyByKey = byKey;
      profile._uKeyRest = rest;
      profile._uKeyIndexSource = list;
      profile._uKeyIndexLen = list.length;
    }
    const checkBucket = (bucket) => {
      if (!bucket) return null;
      for (let i = 0; i < bucket.length; i++) {
        const rule = bucket[i];
        if (rule.switch && !host._isControlEnabled(rule.switch)) continue;
        if (host._gestureMatchesKey(rule, e)) return rule;
      }
      return null;
    };
    return (e.code && checkBucket(profile._uKeyByCode.get(e.code)))
      || (e.key && checkBucket(profile._uKeyByKey.get(String(e.key).toLowerCase())))
      || checkBucket(profile._uKeyRest)
      || null;
  }

  function _applyPrimaryVarAction(host, rule, scene, mode) {
    if (mode === 'step') {
      const delta = typeof rule.delta === 'number' ? rule.delta : 1;
      const btnSelector = delta > 0 ? '#btn-next-page, #btn-next' : '#btn-prev-page, #btn-prev';
      const navBtn = document.querySelector(btnSelector);
      if (navBtn && !navBtn.disabled && navBtn.offsetParent !== null) {
        navBtn.click();
        if (typeof rule.tone === 'number') host.playAudioTone(rule.tone, 'triangle', 0.04, 0.12);
        return true;
      }
    }
    const primary = host._findPrimarySteppedVar(scene);
    if (!primary || !host.engine.vars) return false;
    const cur = typeof host.engine.vars[primary.name] === 'number' ? host.engine.vars[primary.name] : primary.min;
    let next = cur;
    if (mode === 'step') {
      const delta = typeof rule.delta === 'number' ? rule.delta : 1;
      next = Math.max(primary.min, Math.min(primary.max, cur + delta));
    } else if (mode === 'set') {
      const targetVal = typeof rule.val === 'number' ? rule.val : primary.min;
      if (targetVal < primary.min || targetVal > primary.max) return false;
      next = targetVal;
    } else if (mode === 'min') {
      next = primary.min;
    } else if (mode === 'max') {
      next = primary.max;
    } else {
      return false;
    }
    host._writeEngineVar(primary.name, next);
    if (typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    if (typeof rule.tone === 'number') {
      host.playAudioTone(rule.tone, 'triangle', 0.04, 0.12);
    }
    return true;
  }

  const UNIVERSAL_ACTION_HANDLERS = Object.assign(Object.create(null), {
    'toggle-play': function () {
      if (typeof this.engine.togglePlay === 'function') { this.engine.togglePlay(); return true; }
      if (this.engine.isPlaying && typeof this.engine.pause === 'function') { this.engine.pause(); return true; }
      if (!this.engine.isPlaying && typeof this.engine.play === 'function') { this.engine.play(); return true; }
      return false;
    },
    'toggle-pen': function () {
      if (!this._isControlEnabled('whiteboard')) return false;
      this.togglePen();
      return true;
    },
    'toggle-xray': function () {
      if (!this._isControlEnabled('xray')) return false;
      this.isXRayActive = !this.isXRayActive;
      const xrayBtn = document.getElementById('stage-hud-xray-btn');
      if (xrayBtn) {
        xrayBtn.style.background = this.isXRayActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)';
        xrayBtn.style.color = this.isXRayActive ? '#090d16' : '#ffffff';
      }
      if (!this.isXRayActive) this.hideXRayPopup();
      this.playAudioTone(this.isXRayActive ? 784 : 392, 'sine', 0.08);
      return true;
    },
    'toggle-audio': function () {
      if (!this._isControlEnabled('audio')) return false;
      this.sonificationEnabled = !this.sonificationEnabled;
      const soundBtn = document.getElementById('stage-hud-sound-btn');
      if (soundBtn) {
        soundBtn.textContent = this.sonificationEnabled ? '🔊' : '🔇';
        soundBtn.style.opacity = this.sonificationEnabled ? '1.0' : '0.5';
      }
      if (this.sonificationEnabled) this.playAudioTone(523, 'sine', 0.05);
      return true;
    },
    'reset-vars': function () {
      if (typeof this.engine.resetVars !== 'function') return false;
      this.engine.resetVars();
      if (typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
      this._playNamedTone('release');
      return true;
    },
    'step-primary-var': function (rule, scene) { return _applyPrimaryVarAction(this, rule, scene, 'step'); },
    'set-primary-var':  function (rule, scene) { return _applyPrimaryVarAction(this, rule, scene, 'set'); },
    'jump-primary-min': function (rule, scene) { return _applyPrimaryVarAction(this, rule, scene, 'min'); },
    'jump-primary-max': function (rule, scene) { return _applyPrimaryVarAction(this, rule, scene, 'max'); }
  });

  function _executeUniversalKeyRule(rule, scene) {
    if (!rule || !this.engine) return false;
    const action = rule.action;

    // 0. Check extensible Action Registry (instance or global)
    const globalCustom = _resolveGlobalCustomActions(this);
    const customHandler = (this._customActions && this._customActions.get(action))
      || (globalCustom && globalCustom.get(action));
    if (typeof customHandler === 'function') {
      return customHandler.call(this, rule, scene, this) !== false;
    }

    // 1. O(1) Universal Key Jump Table
    const handler = UNIVERSAL_ACTION_HANDLERS[action];
    return typeof handler === 'function' ? handler.call(this, rule, scene) : false;
  }

  function _isEditableEventTarget(target) {
    if (!target) return false;
    const tag = typeof target.tagName === 'string' ? target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
      return true;
    }
    if (typeof target.closest === 'function') {
      try {
        if (target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) {
          return true;
        }
      } catch (_) {}
    }
    return false;
  }

  // =========================================================================
  // Multi-Touch Drag Session Pool, Rollback, Touch-Pad & Parent-Space Helpers
  // =========================================================================

  function _getActiveDragsMap(host) {
    if (!host._activeDrags || !(host._activeDrags instanceof Map)) {
      host._activeDrags = new Map();
    }
    return host._activeDrags;
  }

  function _getPendingTapMap(host) {
    if (!host._pendingTapOrDrag || !(host._pendingTapOrDrag instanceof Map)) {
      host._pendingTapOrDrag = new Map();
    }
    return host._pendingTapOrDrag;
  }

  function _resolvePointerId(e) {
    return (e && e.pointerId !== undefined && e.pointerId !== null) ? e.pointerId : 'mouse';
  }

  function _resolveSessionKey(map, e) {
    const pid = _resolvePointerId(e);
    if (map.has(pid)) return pid;
    if ((!e || e.pointerId === undefined || e.pointerId === null) && map.size === 1) {
      return map.keys().next().value;
    }
    return pid;
  }

  function _syncPrimaryDragMirror(host) {
    const drags = _getActiveDragsMap(host);
    let primary = null;
    for (const s of drags.values()) {
      primary = s;
    }
    if (primary) {
      host.isDragging = true;
      host.dragTarget = primary.target;
      host.dragMode = primary.mode;
      host.dragStart = primary.dragStart;
      host.targetInitial = primary.targetInitial;
      host._genericDragCfg = primary.genericCfg || null;
      host._activeAimState = primary.aimState || null;
      host._wasPlayingBeforeDrag = Boolean(primary.wasPlayingBeforeDrag);
      if (primary.trackball) {
        host.trackballYawVar = primary.trackball.yawVar;
        host.trackballPitchVar = primary.trackball.pitchVar;
        host.trackballPitchMin = primary.trackball.pitchMin;
        host.trackballPitchMax = primary.trackball.pitchMax;
        host.trackballStartYaw = primary.trackball.startYaw;
        host.trackballStartPitch = primary.trackball.startPitch;
        host.trackballStartCamYaw = primary.trackball.startCamYaw;
        host.trackballStartCamPitch = primary.trackball.startCamPitch;
      }
    } else {
      host.isDragging = false;
      host.dragTarget = null;
      host.dragMode = null;
      host._genericDragCfg = null;
      host._activeAimState = null;
      host._wasPlayingBeforeDrag = false;
    }
  }

  function _withSessionContext(host, session, fn) {
    if (!session) return fn();
    host.isDragging = true;
    host.dragTarget = session.target;
    host.dragMode = session.mode;
    host.dragStart = session.dragStart;
    host.targetInitial = session.targetInitial;
    host._genericDragCfg = session.genericCfg || null;
    host._activeAimState = session.aimState || null;
    host._wasPlayingBeforeDrag = Boolean(session.wasPlayingBeforeDrag);
    host._activeDragSession = session;
    if (session.trackball) {
      host.trackballYawVar = session.trackball.yawVar;
      host.trackballPitchVar = session.trackball.pitchVar;
      host.trackballPitchMin = session.trackball.pitchMin;
      host.trackballPitchMax = session.trackball.pitchMax;
      host.trackballStartYaw = session.trackball.startYaw;
      host.trackballStartPitch = session.trackball.startPitch;
      host.trackballStartCamYaw = session.trackball.startCamYaw;
      host.trackballStartCamPitch = session.trackball.startCamPitch;
    }
    try {
      return fn();
    } finally {
      session.genericCfg = host._genericDragCfg;
      session.aimState = host._activeAimState;
      session.targetInitial = host.targetInitial;
      session.wasPlayingBeforeDrag = host._wasPlayingBeforeDrag;
      host._activeDragSession = null;
      _syncPrimaryDragMirror(host);
    }
  }

  function _isTargetDraggedByOtherPointer(host, el, pointerId) {
    const drags = _getActiveDragsMap(host);
    if (drags.size === 0 || !el) return false;
    for (const [pid, session] of drags.entries()) {
      if (pid !== pointerId && session && session.target === el) {
        return true;
      }
    }
    return false;
  }

  function _clientToParentSvg(host, target, clientX, clientY) {
    if (
      target &&
      target.parentNode &&
      host.stageSvg &&
      target.parentNode !== host.stageSvg &&
      typeof target.parentNode.getScreenCTM === 'function' &&
      typeof host.stageSvg.createSVGPoint === 'function' &&
      typeof host.stageSvg.getScreenCTM === 'function'
    ) {
      try {
        const parentCtm = target.parentNode.getScreenCTM();
        const stageCtm = host.stageSvg.getScreenCTM();
        if (
          parentCtm &&
          stageCtm &&
          (Math.abs(parentCtm.a - stageCtm.a) > 1e-4 ||
            Math.abs(parentCtm.b - stageCtm.b) > 1e-4 ||
            Math.abs(parentCtm.c - stageCtm.c) > 1e-4 ||
            Math.abs(parentCtm.d - stageCtm.d) > 1e-4 ||
            Math.abs(parentCtm.e - stageCtm.e) > 1e-4 ||
            Math.abs(parentCtm.f - stageCtm.f) > 1e-4)
        ) {
          const pt = host.stageSvg.createSVGPoint();
          pt.x = clientX;
          pt.y = clientY;
          const localPt = pt.matrixTransform(parentCtm.inverse());
          if (Number.isFinite(localPt.x) && Number.isFinite(localPt.y)) {
            return { x: localPt.x, y: localPt.y };
          }
        }
      } catch (_) {}
    }
    return host.screenToSvg(clientX, clientY);
  }

  function _getControlLabel(el, fallbackVar) {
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

  function _captureRollbackSnapshot(host, target, varNames) {
    const varsSnap = {};
    if (host.engine && host.engine.vars && Array.isArray(varNames)) {
      for (let i = 0; i < varNames.length; i++) {
        const vn = varNames[i];
        if (vn && Object.prototype.hasOwnProperty.call(host.engine.vars, vn)) {
          varsSnap[vn] = host.engine.vars[vn];
        }
      }
    }
    return {
      transform: target && typeof target.getAttribute === 'function' ? (target.getAttribute('transform') || '') : '',
      vars: varsSnap,
      progress: host.engine && typeof host.engine.progress === 'number' ? host.engine.progress : null,
      hadAriaVal: target && typeof target.getAttribute === 'function' ? target.getAttribute('aria-valuenow') : null
    };
  }

  function _restoreRollbackSnapshot(host, target, snap, isSeek) {
    if (!snap) return;
    if (target && typeof target.setAttribute === 'function') {
      if (snap.transform) target.setAttribute('transform', snap.transform);
      else if (typeof target.removeAttribute === 'function') target.removeAttribute('transform');
      if (snap.hadAriaVal !== null && snap.hadAriaVal !== undefined) {
        target.setAttribute('aria-valuenow', snap.hadAriaVal);
      }
    }
    if (snap.vars && host.engine) {
      const keys = Object.keys(snap.vars);
      for (let i = 0; i < keys.length; i++) {
        host._writeEngineVar(keys[i], snap.vars[keys[i]]);
      }
    }
    if (isSeek && typeof snap.progress === 'number' && host.engine && typeof host.engine.seek === 'function') {
      host.engine.seek(snap.progress);
    } else if (host.engine && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
  }

  function _resetCursorAfterDrag(target, mode, cfg, stageSvg) {
    if (!target || !target.style || target === stageSvg) return;
    if (mode === 'generic') {
      const axis = (cfg && cfg.axis) || (typeof target.getAttribute === 'function' ? target.getAttribute('data-gesture-axis') : '') || 'xy';
      target.style.cursor = axis === 'y' ? 'ns-resize' : (axis === 'x' ? 'ew-resize' : 'grab');
    } else if (mode === 'aim') {
      target.style.cursor = 'crosshair';
    } else {
      target.style.cursor = 'grab';
    }
  }

  function _rollbackDragSession(host, pointerId, session) {
    if (!session) return false;
    const cfg = session.genericCfg;
    if (cfg && cfg.lastHoveredZoneEl && cfg.lastHoveredZoneEl.classList) {
      cfg.lastHoveredZoneEl.classList.remove('ast-drop-zone-active');
      cfg.lastHoveredZoneEl = null;
    }
    if (cfg && cfg.dropZoneSpec && cfg.dropZoneSpec.hoverZoneVar) {
      host._writeEngineVar(cfg.dropZoneSpec.hoverZoneVar, 0);
    }
    _restoreRollbackSnapshot(host, session.target, session.rollbackSnap, Boolean(cfg && cfg.isSeek));
    _resetCursorAfterDrag(session.target, session.mode, cfg, host.stageSvg);
    if (session.mode === 'aim' && session.aimState && session.aimState.gesture && session.aimState.gesture.holdVar) {
      const rel = session.aimState.gesture.releaseVal !== undefined ? session.aimState.gesture.releaseVal : 0;
      host._writeEngineVar(session.aimState.gesture.holdVar, rel);
    }
    if (host.engine && !host.engine.isPlaying && session.wasPlayingBeforeDrag && typeof host.engine.play === 'function') {
      host.engine.play();
    }
    if (pointerId !== 'mouse' && pointerId !== undefined && host.stageSvg && typeof host.stageSvg.releasePointerCapture === 'function') {
      try { host.stageSvg.releasePointerCapture(pointerId); } catch {}
    }
    return true;
  }

  /**
   * Cancels and rolls back either a specific pointer's drag, an active keyboard grab, or all active drags.
   */
  function cancelActiveDrag(pointerId = null) {
    let cancelled = false;
    if (pointerId === null && this._activeKeyboardGrab) {
      const grab = this._activeKeyboardGrab;
      this._activeKeyboardGrab = null;
      if (grab.cfg && grab.cfg.lastHoveredZoneEl && grab.cfg.lastHoveredZoneEl.classList) {
        grab.cfg.lastHoveredZoneEl.classList.remove('ast-drop-zone-active');
        grab.cfg.lastHoveredZoneEl = null;
      }
      if (grab.cfg && grab.cfg.dropZoneSpec && grab.cfg.dropZoneSpec.hoverZoneVar) {
        this._writeEngineVar(grab.cfg.dropZoneSpec.hoverZoneVar, 0);
      }
      _restoreRollbackSnapshot(this, grab.target, grab.rollbackSnap, Boolean(grab.cfg && grab.cfg.isSeek));
      if (grab.target && typeof grab.target.setAttribute === 'function') {
        grab.target.setAttribute('aria-grabbed', 'false');
      }
      if (grab.target && grab.target.classList) {
        grab.target.classList.remove('ast-keyboard-grabbed');
      }
      this._playNamedTone('undo');
      if (typeof this.announceLive === 'function') {
        this.announceLive(`${_getControlLabel(grab.target)} cancelled`, { immediate: true });
      }
      cancelled = true;
    }

    const drags = _getActiveDragsMap(this);
    const pending = _getPendingTapMap(this);
    if (pointerId !== null && pointerId !== undefined) {
      if (pending.has(pointerId)) {
        pending.delete(pointerId);
        cancelled = true;
      }
      if (drags.has(pointerId)) {
        const session = drags.get(pointerId);
        drags.delete(pointerId);
        _rollbackDragSession(this, pointerId, session);
        cancelled = true;
      }
    } else {
      if (pending.size > 0) {
        pending.clear();
        cancelled = true;
      }
      if (drags.size > 0) {
        const entries = Array.from(drags.entries());
        drags.clear();
        for (let i = 0; i < entries.length; i++) {
          _rollbackDragSession(this, entries[i][0], entries[i][1]);
        }
        cancelled = true;
      }
    }

    if (cancelled) {
      _syncPrimaryDragMirror(this);
      this._playNamedTone('undo');
      if (typeof this.announceLive === 'function') {
        this.announceLive('Cancelled', { immediate: true });
      }
    }
    return cancelled;
  }

  function _findTouchPaddedTarget(host, svgPt, options = {}) {
    if (!host || !host.stageSvg || !svgPt || typeof host.stageSvg.querySelectorAll !== 'function') return null;
    const selector = options.onlySnag
      ? '[data-touch-snag="true"]'
      : '[data-draggable], [data-bind-input], [data-declarative-clickable], [data-declarative-holdable]';
    let candidates;
    try {
      candidates = host.stageSvg.querySelectorAll(selector);
    } catch (_) {
      return null;
    }
    if (!candidates || candidates.length === 0) return null;

    const defaultPad = typeof options.defaultPad === 'number' ? options.defaultPad : 14;
    let bestEl = null;
    let bestDist = Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el || el === host.stageSvg || _isNodeBlocked(host.stageSvg, el)) continue;
      if (typeof el.getAttribute === 'function' && el.getAttribute('data-ast-locked') === '1') continue;
      if (options.pointerId !== undefined && _isTargetDraggedByOtherPointer(host, el, options.pointerId)) continue;

      const rawPad = typeof el.getAttribute === 'function' ? el.getAttribute('data-touch-pad') : null;
      const basePad = (rawPad !== null && rawPad !== '') ? parseFloat(rawPad) : defaultPad;
      const padBoost = (host.gesturePolicy && typeof host.gesturePolicy.touchPadBoost === 'number' && host.gesturePolicy.touchPadBoost > 0)
        ? host.gesturePolicy.touchPadBoost
        : 0;
      const pad = (Number.isFinite(basePad) ? basePad : defaultPad) + padBoost;
      if (!Number.isFinite(pad) || pad <= 0) continue;

      const box = _getElementSvgBoxCenter(el);
      if (!box) continue;
      if (
        svgPt.x >= (box.x - pad) &&
        svgPt.x <= (box.x + box.width + pad) &&
        svgPt.y >= (box.y - pad) &&
        svgPt.y <= (box.y + box.height + pad)
      ) {
        const clampedX = Math.max(box.x, Math.min(box.x + box.width, svgPt.x));
        const clampedY = Math.max(box.y, Math.min(box.y + box.height, svgPt.y));
        const edgeDist = Math.hypot(svgPt.x - clampedX, svgPt.y - clampedY);
        const score = edgeDist * 1000 + Math.hypot(svgPt.x - box.cx, svgPt.y - box.cy);
        if (score < bestDist) {
          bestDist = score;
          bestEl = el;
        }
      }
    }
    return bestEl;
  }

  // =========================================================================
  // Compound Gesture AST Recognizers (:sequence & :chord + Motor-Assist)
  // =========================================================================

  function _isMotorAssistActive(host) {
    return Boolean(host && host.gesturePolicy && host.gesturePolicy.motorAssist === true);
  }

  function _nowMs() {
    return (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
  }

  function _keyEventMatchesToken(e, token) {
    if (!e || !token) return false;
    const t = String(token);
    const tl = t.toLowerCase();
    if (e.code && e.code === t) return true;
    if (e.key && String(e.key).toLowerCase() === tl) return true;
    if (tl === 'shift' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift')) return true;
    if (tl === 'alt' && (e.code === 'AltLeft' || e.code === 'AltRight' || e.key === 'Alt')) return true;
    if ((tl === 'ctrl' || tl === 'control') && (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.key === 'Control')) return true;
    if (tl === 'meta' && (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.key === 'Meta')) return true;
    return false;
  }

  function _isTokenHeld(host, token, e) {
    if (!token) return false;
    if (e && _keyEventMatchesToken(e, token)) return true;
    const held = host && host._heldKeys;
    const t = String(token);
    const tl = t.toLowerCase();
    if (held && (held.has(t) || held.has(tl))) return true;
    if (tl === 'shift' || t === 'ShiftLeft' || t === 'ShiftRight') {
      if (e && e.shiftKey) {
        if (t === 'ShiftLeft' && held && held.has('ShiftRight') && !held.has('ShiftLeft')) return false;
        if (t === 'ShiftRight' && held && held.has('ShiftLeft') && !held.has('ShiftRight')) return false;
        return true;
      }
      if (tl === 'shift' && held && (held.has('ShiftLeft') || held.has('ShiftRight') || held.has('Shift'))) return true;
    }
    if (tl === 'alt' || t === 'AltLeft' || t === 'AltRight') {
      if (e && e.altKey) return true;
      if (tl === 'alt' && held && (held.has('AltLeft') || held.has('AltRight') || held.has('Alt'))) return true;
    }
    if (tl === 'ctrl' || tl === 'control' || t === 'ControlLeft' || t === 'ControlRight') {
      if (e && e.ctrlKey) return true;
      if ((tl === 'ctrl' || tl === 'control') && held && (held.has('ControlLeft') || held.has('ControlRight') || held.has('Control'))) return true;
    }
    if (tl === 'meta' || t === 'MetaLeft' || t === 'MetaRight') {
      if (e && e.metaKey) return true;
      if (tl === 'meta' && held && (held.has('MetaLeft') || held.has('MetaRight') || held.has('Meta'))) return true;
    }
    return false;
  }

  function _isChordModifierSatisfied(host, g, e) {
    if (!g) return false;
    if (g.mod) return _isTokenHeld(host, g.mod, e);
    if (g.code) return _isTokenHeld(host, g.code, e);
    if (g.key) return _isTokenHeld(host, g.key, e);
    return false;
  }

  function _trackHeldKeyToken(host, e) {
    if (!host || !e) return;
    if (!host._heldKeys) host._heldKeys = new Set();
    if (!host._heldKeyCodeMap) host._heldKeyCodeMap = new Map();
    if (e.code) {
      host._heldKeys.add(e.code);
      if (e.key) host._heldKeyCodeMap.set(e.code, e.key);
    }
    if (e.key) {
      host._heldKeys.add(e.key);
      if (e.key.length === 1 || e.key === 'Shift' || e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') {
        host._heldKeys.add(e.key.toLowerCase());
      }
    }
  }

  function _playStepTone(host, toneSpec) {
    if (!host) return;
    if (toneSpec) {
      const hz = parseFloat(String(toneSpec));
      if (Number.isFinite(hz) && hz > 0 && typeof host.playAudioTone === 'function') {
        host.playAudioTone(hz, 'sine', 0.05, 0.12);
        return;
      }
      if (typeof host._playNamedTone === 'function') {
        host._playNamedTone(String(toneSpec));
        return;
      }
    }
    if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
  }

  function _handleSequenceInput(host, mode, targetEl, keyEv, svgPt, scene, cache) {
    const seqs = cache && cache.sequences;
    if (!seqs || seqs.length === 0 || !host.engine || !host.engine.vars) return false;
    if (host.gesturePolicy && host.gesturePolicy.readOnly === true) return false;
    if (!host._sequenceStates) host._sequenceStates = new Map();

    const now = _nowMs();
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < seqs.length; i++) {
      const g = seqs[i];
      if (!g || !Array.isArray(g.seqSteps) || g.seqSteps.length === 0) continue;
      if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, mode === 'pointer' ? targetEl : null)) {
        continue;
      }

      const seqKey = g.id || ('seq_' + i);
      let st = host._sequenceStates.get(seqKey);
      if (!st) {
        st = { stepIndex: 0, lastStepAt: 0, lastEl: null, progressVar: g.progressVar || null };
        host._sequenceStates.set(seqKey, st);
      }

      const timeoutMs = (typeof g.timeoutMs === 'number' && Number.isFinite(g.timeoutMs)) ? g.timeoutMs : 4000;
      if (st.stepIndex > 0 && timeoutMs > 0 && (now - st.lastStepAt) > timeoutMs) {
        st.stepIndex = 0;
        st.lastStepAt = 0;
        st.lastEl = null;
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, 0);
          bindingsDirty = true;
        }
      }

      const expected = g.seqSteps[st.stepIndex];
      if (!expected) {
        st.stepIndex = 0;
        continue;
      }

      let matched = false;
      let hitEl = null;
      if (mode === 'pointer' && expected.target) {
        hitEl = _matchGestureTarget(targetEl, expected);
        if (hitEl && !_isNodeBlocked(host.stageSvg, hitEl)) {
          const stepGuardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(expected, hitEl);
          const sameBlocked = g.allowSame === false && st.stepIndex > 0 && st.lastEl && hitEl === st.lastEl;
          if (stepGuardOk && !sameBlocked) {
            matched = true;
          }
        }
      } else if (mode === 'key' && (expected.code || expected.key)) {
        if (host._gestureMatchesKey(expected, keyEv)) {
          const stepGuardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(expected, null);
          if (stepGuardOk) matched = true;
        }
      }

      if (!matched) {
        if (st.stepIndex > 0 && g.cancelOnMiss === true) {
          // Only cancel if input belongs to this modality (pointer click missed, or key press missed)
          const sameModality = (mode === 'pointer' && expected.target) || (mode === 'key' && (expected.code || expected.key));
          if (sameModality) {
            st.stepIndex = 0;
            st.lastStepAt = 0;
            st.lastEl = null;
            if (g.progressVar) {
              host._writeEngineVar(g.progressVar, 0);
              bindingsDirty = true;
            }
            if (typeof host._playNamedTone === 'function') host._playNamedTone('undo');
          }
        }
        continue;
      }

      // Step matched! Capture step value if :store-var declared
      if (expected.storeVar) {
        let storeVal = expected.val;
        if (expected.fromAttr && hitEl && typeof hitEl.getAttribute === 'function') {
          const rawAttr = hitEl.getAttribute(expected.fromAttr);
          if (rawAttr !== null) {
            const numAttr = Number(rawAttr);
            storeVal = (rawAttr !== '' && Number.isFinite(numAttr)) ? numAttr : rawAttr;
          }
        } else if (storeVal === undefined) {
          storeVal = (hitEl && hitEl.id) ? hitEl.id : (st.stepIndex + 1);
        }
        host._writeEngineVar(expected.storeVar, storeVal);
        bindingsDirty = true;
      }

      st.stepIndex += 1;
      st.lastStepAt = now;
      st.lastEl = hitEl;

      if (st.stepIndex < g.seqSteps.length) {
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, st.stepIndex);
          bindingsDirty = true;
        }
        _playStepTone(host, expected.tone);
        if (typeof host.announceLive === 'function' && (expected.label || g.label)) {
          host.announceLive(String(expected.label || g.label) + ' step ' + st.stepIndex + ' of ' + g.seqSteps.length);
        }
        if (svgPt && typeof host.createTouchRipple === 'function') {
          host.createTouchRipple(svgPt.x, svgPt.y);
        }
        consumed = true;
      } else {
        // Sequence completed!
        host._ensureInteractiveSimPlaying();
        host._applyGesturePress(g, hitEl, scene);
        st.stepIndex = 0;
        st.lastStepAt = 0;
        st.lastEl = null;
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, 0);
        }
        bindingsDirty = true;
        if (!g.tone && !g.toneExpr) {
          _playStepTone(host, expected.tone);
        }
        if (svgPt && typeof host.createTouchRipple === 'function') {
          host.createTouchRipple(svgPt.x, svgPt.y);
        }
        consumed = true;
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function _handleChordKeyDown(host, e, scene, cache) {
    const chords = cache && cache.chords;
    if (!chords || chords.length === 0 || !host.engine || !host.engine.vars) return false;
    if (!host._armedChords) host._armedChords = new Map();

    // Track keys referenced by any scene chord so simultaneous detection works even for pure modifier/combo keys
    let keyReferencedByChord = false;
    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      if (Array.isArray(g.keys) && g.keys.some(tok => _keyEventMatchesToken(e, tok))) {
        keyReferencedByChord = true;
        break;
      }
      if ((g.code && _keyEventMatchesToken(e, g.code)) || (g.key && _keyEventMatchesToken(e, g.key)) || (g.mod && _keyEventMatchesToken(e, g.mod))) {
        keyReferencedByChord = true;
        break;
      }
    }
    if (!keyReferencedByChord) return false;
    _trackHeldKeyToken(host, e);

    if (e.repeat) return false;
    const now = _nowMs();
    const motorAssist = _isMotorAssistActive(host);
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, null)) continue;
      const chordKey = g.id || ('chord_' + i);
      const assistMs = (typeof g.chordAssistMs === 'number' && g.chordAssistMs > 0) ? g.chordAssistMs : 4000;

      // Case A: Key+Key chord (:keys ("KeyA" "KeyB"))
      if (Array.isArray(g.keys) && g.keys.length >= 2) {
        const matchedIdx = g.keys.findIndex(tok => _keyEventMatchesToken(e, tok));
        if (matchedIdx === -1) continue;
        const matchedTok = g.keys[matchedIdx];

        const allHeld = g.keys.every(tok => _isTokenHeld(host, tok, e));
        if (allHeld) {
          const prevArmed = host._armedChords.get(chordKey);
          if (prevArmed) {
            host._armedChords.delete(chordKey);
            if (g.armedVar) host._writeEngineVar(g.armedVar, 0);
          }
          host._ensureInteractiveSimPlaying();
          if (host._applyGesturePress(g, null, scene)) bindingsDirty = true;
          if (!g.tone && !g.toneExpr && typeof host._playNamedTone === 'function') host._playNamedTone('key');
          consumed = true;
          continue;
        }

        if (motorAssist) {
          const armed = host._armedChords.get(chordKey);
          if (armed && (now - armed.armedAt) <= assistMs && armed.firstToken !== matchedTok) {
            host._armedChords.delete(chordKey);
            if (g.armedVar) host._writeEngineVar(g.armedVar, 0);
            host._ensureInteractiveSimPlaying();
            host._applyGesturePress(g, null, scene);
            bindingsDirty = true;
            if (!g.tone && !g.toneExpr && typeof host._playNamedTone === 'function') host._playNamedTone('key');
            consumed = true;
          } else {
            host._armedChords.set(chordKey, { gesture: g, armedAt: now, firstToken: matchedTok, armedVar: g.armedVar || null });
            if (g.armedVar) {
              host._writeEngineVar(g.armedVar, 1);
              bindingsDirty = true;
            }
            if (typeof host.announceLive === 'function') {
              host.announceLive((g.label || 'Chord') + ' armed — press second key');
            }
            if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
            consumed = true;
          }
        }
        continue;
      }

      // Case B: Key+Pointer chord in Motor-Assist mode (press modifier/key once to arm for next click)
      if (motorAssist && g.target && (g.code || g.key || g.mod)) {
        const matchesModKey = (g.code && _keyEventMatchesToken(e, g.code)) ||
          (g.key && _keyEventMatchesToken(e, g.key)) ||
          (g.mod && _keyEventMatchesToken(e, g.mod));
        if (matchesModKey) {
          host._armedChords.set(chordKey, { gesture: g, armedAt: now, firstToken: g.code || g.key || g.mod, armedVar: g.armedVar || null });
          if (g.armedVar) {
            host._writeEngineVar(g.armedVar, 1);
            bindingsDirty = true;
          }
          if (typeof host.announceLive === 'function') {
            host.announceLive((g.label || 'Chord') + ' armed — activate target');
          }
          if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
          consumed = true;
        }
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function _handleChordPointerDown(host, targetEl, e, svgPt, scene, cache) {
    const chords = cache && cache.chords;
    if (!chords || chords.length === 0 || !host.engine || !host.engine.vars) return false;
    if (!host._armedChords) host._armedChords = new Map();
    if (!host._heldChordTargets) host._heldChordTargets = new Map();

    const now = _nowMs();
    const motorAssist = _isMotorAssistActive(host);
    const pointerId = _resolvePointerId(e);
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      const chordKey = g.id || ('chord_' + i);
      const assistMs = (typeof g.chordAssistMs === 'number' && g.chordAssistMs > 0) ? g.chordAssistMs : 4000;

      // Case 1: Hold-Target + Tap-Target chord (:hold-target "#a" :target "#b")
      if (g.holdTarget && g.target) {
        const tapEl = _matchGestureTarget(targetEl, g);
        if (tapEl && !_isNodeBlocked(host.stageSvg, tapEl)) {
          const guardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(g, tapEl);
          if (guardOk) {
            let holdActive = false;
            host._heldChordTargets.forEach((entry, pid) => {
              if (entry && entry.chordKey === chordKey && pid !== pointerId) holdActive = true;
            });
            const armed = host._armedChords.get(chordKey);
            const isArmed = Boolean(armed && (now - armed.armedAt) <= assistMs);
            if (holdActive || isArmed) {
              if (isArmed) {
                host._armedChords.delete(chordKey);
                if (g.armedVar) host._writeEngineVar(g.armedVar, 0);
              }
              host._ensureInteractiveSimPlaying();
              host._applyGesturePress(g, tapEl, scene);
              bindingsDirty = true;
              if (!g.tone && !g.toneExpr && typeof host._playNamedTone === 'function') host._playNamedTone('click');
              if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
              consumed = true;
              continue;
            }
          }
        }

        const holdEl = (targetEl && typeof targetEl.closest === 'function') ? targetEl.closest(g.holdTarget) : null;
        if (holdEl && !_isNodeBlocked(host.stageSvg, holdEl)) {
          const guardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(g, holdEl);
          if (guardOk) {
            if (motorAssist) {
              host._armedChords.set(chordKey, { gesture: g, armedAt: now, firstToken: g.holdTarget, armedVar: g.armedVar || null });
              if (g.armedVar) {
                host._writeEngineVar(g.armedVar, 1);
                bindingsDirty = true;
              }
              if (typeof host.announceLive === 'function') {
                host.announceLive((g.label || 'Chord') + ' armed — tap second control');
              }
              if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
              if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
              consumed = true;
              continue;
            } else {
              host._heldChordTargets.set(pointerId, { chordKey, gesture: g, el: holdEl, armedVar: g.armedVar || null });
              if (g.armedVar) {
                host._writeEngineVar(g.armedVar, 1);
                bindingsDirty = true;
              }
              if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
              consumed = true;
              continue;
            }
          }
        }
        continue;
      }

      // Case 2: Key+Pointer chord (:code/:key/:mod + :target)
      if (g.target && (g.code || g.key || g.mod)) {
        const hitEl = _matchGestureTarget(targetEl, g);
        if (!hitEl || _isNodeBlocked(host.stageSvg, hitEl)) continue;
        if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, hitEl)) continue;
        const modHeld = _isChordModifierSatisfied(host, g, e);
        const armed = host._armedChords.get(chordKey);
        const isArmed = Boolean(armed && (now - armed.armedAt) <= assistMs);
        if (modHeld || isArmed) {
          if (isArmed) {
            host._armedChords.delete(chordKey);
            if (g.armedVar) host._writeEngineVar(g.armedVar, 0);
          }
          host._ensureInteractiveSimPlaying();
          host._applyGesturePress(g, hitEl, scene);
          bindingsDirty = true;
          if (!g.tone && !g.toneExpr && typeof host._playNamedTone === 'function') host._playNamedTone('click');
          if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
          consumed = true;
        }
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function _releaseChordPointerHold(host, pointerId) {
    if (!host || !host._heldChordTargets || !host._heldChordTargets.has(pointerId)) return false;
    const entry = host._heldChordTargets.get(pointerId);
    host._heldChordTargets.delete(pointerId);
    if (entry && entry.armedVar && host.engine && host.engine.vars && host.engine.vars[entry.armedVar] !== 0) {
      host._writeEngineVar(entry.armedVar, 0);
      return true;
    }
    return false;
  }

  function handleKeyDown(e) {
    if (_isEditableEventTarget(e && e.target)) {
      return;
    }

    // Priority 1: Checkpoint Modal Hotkeys
    if (this._handleCheckpointModalKeys(e)) {
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      return;
    }

    // Priority 1.1: Escape cancels active pointer drag, keyboard GrabDrag, or in-progress compound gestures
    const hasActiveCompound = Boolean(
      (this._sequenceStates && Array.from(this._sequenceStates.values()).some(s => s && s.stepIndex > 0)) ||
      (this._armedChords && this._armedChords.size > 0) ||
      (this._latchedHolds && this._latchedHolds.size > 0)
    );
    if ((e.code === 'Escape' || e.key === 'Escape') && (this._activeKeyboardGrab || _getActiveDragsMap(this).size > 0 || _getPendingTapMap(this).size > 0 || hasActiveCompound)) {
      let didCancel = this.cancelActiveDrag(null);
      if (hasActiveCompound && typeof this.resetCompoundGestureState === 'function') {
        if (this.resetCompoundGestureState('cancel')) didCancel = true;
      }
      if (didCancel) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        return;
      }
    }

    const preScene = this.engine && this.engine.scene;
    if (preScene && this.engine && this.engine.vars) {
      const preCache = this._getSceneGestureCache(preScene);
      if (preCache && preCache.chords && preCache.chords.length > 0) {
        if (_handleChordKeyDown(this, e, preScene, preCache)) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }
      }
    }

    // Do not intercept browser/studio modifier combos (Ctrl+Z, Cmd+R, Ctrl+I, etc.)
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    const scene = this.engine && this.engine.scene;

    // Priority 1.4: Sync declarative scene keyboard binding vars (100% media-agnostic)
    if (scene && this.engine && typeof this.engine.setKeyBindingState === 'function') {
      this.engine.setKeyBindingState(e.code, e.key, true);
    }

    // Yield to open Developer Studio / Inspector overlays so Escape and editor actions aren't captured by background VMs
    if (typeof document !== 'undefined') {
      const studioEl = document.getElementById('dev-studio-drawer');
      if (studioEl && !studioEl.classList.contains('hidden')) {
        return;
      }
    }

    // Priority 1.5: Universal Media Input Route (100% media-agnostic; driven by (:media-routes ...) in player-gestures.ast)
    if (typeof this.routeMediaInputEvent === 'function') {
      const mediaRes = this.routeMediaInputEvent('keydown', e);
      if (mediaRes && (mediaRes.consumed || mediaRes.exclusive)) {
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        return;
      }
    }

    if (!scene || !this.engine.vars) return;

    // Priority 2: Cartridge Explicit (:sequence / :key) Rules (O(1) indexed per mounted scene)
    const cache = this._getSceneGestureCache(scene);
    if (!e.repeat && cache.sequences && cache.sequences.length > 0) {
      if (_handleSequenceInput(this, 'key', null, e, null, scene, cache)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        return;
      }
    }

    const rawMatchingKeys = _collectMatchingKeys(this, cache, e, this._keyMatchedScratch || (this._keyMatchedScratch = []));
    const matchingKeys = (typeof this._evalGestureGuard === 'function')
      ? rawMatchingKeys.filter(g => this._evalGestureGuard(g, null))
      : rawMatchingKeys;

    if (matchingKeys.length > 0) {
      e.preventDefault();
      if (typeof e.stopImmediatePropagation === 'function') {
        e.stopImmediatePropagation();
      }

      if (e.code) {
        this._heldKeys.add(e.code);
        if (e.key) this._heldKeyCodeMap.set(e.code, e.key);
      }
      if (e.key) {
        this._heldKeys.add(e.key);
        if (e.key.length === 1) this._heldKeys.add(e.key.toLowerCase());
      }

      let needsHoldLoop = false;
      for (let i = 0; i < matchingKeys.length; i++) {
        const g = matchingKeys[i];
        if (_gestureNeedsHoldLoop(g)) {
          needsHoldLoop = true;
        }
      }

      this._ensureInteractiveSimPlaying();

      if (!e.repeat) {
        let changed = false;
        let hasCustomTone = false;
        const prevKeyChar = this._lastKeyChar;
        this._lastKeyChar = typeof e.key === 'string' ? e.key : '';
        try {
          for (let i = 0; i < matchingKeys.length; i++) {
            const g = matchingKeys[i];
            if (g.tone || g.toneExpr) hasCustomTone = true;
            if (_gestureNeedsHoldLoop(g)) {
              if (!this._heldKeyMeta) this._heldKeyMeta = new Map();
              this._heldKeyMeta.set(g, {
                elapsedMs: 0,
                repeatAccMs: _initialRepeatAccMs(g)
              });
            }
            if (this._applyGesturePress(g, null, scene)) {
              changed = true;
            }
          }
        } finally {
          this._lastKeyChar = prevKeyChar;
        }
        if (changed && typeof this.engine.applyBindings === 'function') {
          this.engine.applyBindings(this.engine.progress || 0, 0, false);
        }
        if (!hasCustomTone && changed) {
          this._playNamedTone('key');
        }
      }

      if (needsHoldLoop) {
        this._ensureHoldLoop();
      }
      return;
    }

    // Priority 2.5: Keyboard Enter / Space Activation (and Hold/Repeat) on Focused SVG Stage Buttons
    if (e.code === 'Enter' || e.code === 'Space' || e.key === 'Enter' || e.key === ' ') {
      const docActive = (typeof document !== 'undefined' && document.activeElement) ? document.activeElement : null;
      const bodyEl = typeof document !== 'undefined' ? document.body : null;
      const docEl = typeof document !== 'undefined' ? document.documentElement : null;
      let focusedEl = (docActive && docActive !== this.stageSvg && docActive !== bodyEl && docActive !== docEl)
        ? docActive
        : null;
      if (!focusedEl && e && e.target && e.target !== this.stageSvg && e.target !== bodyEl && e.target !== docEl) {
        focusedEl = e.target;
      }
      const inStage = Boolean(focusedEl && (!this.stageSvg || _isDescendantOf(this.stageSvg, focusedEl)));
      const isFocusableButton = Boolean(
        inStage &&
        typeof focusedEl.getAttribute === 'function' &&
        (
          focusedEl.getAttribute('role') === 'button' ||
          focusedEl.getAttribute('data-state-button') === 'true' ||
          focusedEl.getAttribute('data-declarative-clickable') === 'true' ||
          focusedEl.getAttribute('data-declarative-holdable') === 'true'
        )
      );
      if (isFocusableButton && cache.pointer.length > 0) {
        const matchedG = this._pointerMatchedGestures || (this._pointerMatchedGestures = []);
        const matchedE = this._pointerMatchedEls || (this._pointerMatchedEls = []);
        matchedG.length = 0;
        matchedE.length = 0;
        const ptrList = cache.pointer;
        for (let i = 0; i < ptrList.length; i++) {
          const g = ptrList[i];
          const hitEl = _matchGestureTarget(focusedEl, g);
          if (!hitEl || _isNodeBlocked(this.stageSvg, hitEl)) continue;
          if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, hitEl)) continue;
          matchedG.push(g);
          matchedE.push(hitEl);
        }
        _pruneOverlappingMatches(matchedG, matchedE);
        if (matchedG.length > 0) {
          e.preventDefault();
          if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
          }
          let needsHoldLoop = false;
          for (let i = 0; i < matchedG.length; i++) {
            if (_gestureNeedsHoldLoop(matchedG[i])) needsHoldLoop = true;
          }
          if (!e.repeat) {
            this._ensureInteractiveSimPlaying();
            let hasCustomTone = false;
            for (let i = 0; i < matchedG.length; i++) {
              const g = matchedG[i];
              if (g.tone || g.toneExpr) hasCustomTone = true;
              if (g.pressVar && this.engine && this.engine.vars) {
                if (!this._activePressVars) this._activePressVars = new Map();
                this._activePressVars.set(g.pressVar, 0);
                this._writeEngineVar(g.pressVar, 1);
              }
              this._applyGesturePress(g, matchedE[i], scene, null);
              _syncStateButtonAria(this, g, matchedE[i]);
            }
            if (needsHoldLoop) {
              const kbdId = 'kbd:' + (e.code || e.key);
              const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
              this._heldPointerEntries.set(kbdId, _createHeldEntry(matchedG, matchedE, now));
              this._ensureHoldLoop();
            }
            if (typeof this.engine.applyBindings === 'function') {
              this.engine.applyBindings(this.engine.progress || 0, 0, false);
            } else if (typeof this.engine.render === 'function') {
              this.engine.render();
            }
            if (!hasCustomTone) {
              this._playNamedTone('click');
            }
          }
          return;
        }
      }
    }

    // Priority 2.6: Keyboard Dragging, Slider Control & GrabDragInteraction on Focused SVG Draggables
    if (this._isControlEnabled('scrub')) {
      const docActive = (typeof document !== 'undefined' && document.activeElement) ? document.activeElement : null;
      const bodyEl = typeof document !== 'undefined' ? document.body : null;
      const docEl = typeof document !== 'undefined' ? document.documentElement : null;
      let focusedDragEl = (docActive && docActive !== this.stageSvg && docActive !== bodyEl && docActive !== docEl)
        ? docActive
        : null;
      if (!focusedDragEl && e && e.target && e.target !== this.stageSvg && e.target !== bodyEl && e.target !== docEl) {
        focusedDragEl = e.target;
      }
      if (!focusedDragEl && this._activeKeyboardGrab && this._activeKeyboardGrab.target) {
        focusedDragEl = this._activeKeyboardGrab.target;
      }
      const inStage = Boolean(focusedDragEl && (!this.stageSvg || _isDescendantOf(this.stageSvg, focusedDragEl)));
      if (inStage && _handleFocusedDraggableKey(this, focusedDragEl, e, scene)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        return;
      }
    }

    // Priority 3: Universal Keys from player-gestures.ast (gated by active :controls switches & :player-keys)
    if (!this._isControlEnabled('player-keys')) {
      return;
    }
    const universalMatch = _findUniversalKeyRule(this, e);

    if (universalMatch) {
      if (e.repeat) {
        e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }
        return;
      }
      if (this._executeUniversalKeyRule(universalMatch, scene)) {
        e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }
      }
    }
  }

  function handleKeyUp(e) {
    if (e.code) {
      this._heldKeys.delete(e.code);
      const mappedKey = this._heldKeyCodeMap.get(e.code);
      if (mappedKey) {
        this._heldKeys.delete(mappedKey);
        this._heldKeys.delete(mappedKey.toLowerCase());
        this._heldKeys.delete(mappedKey.toUpperCase());
        this._heldKeyCodeMap.delete(e.code);
      }
    }
    if (e.key) {
      this._heldKeys.delete(e.key);
      this._heldKeys.delete(e.key.toLowerCase());
      this._heldKeys.delete(e.key.toUpperCase());
    }

    if (e.code === 'Enter' || e.code === 'Space' || e.key === 'Enter' || e.key === ' ') {
      let kbdBtnReset = false;
      if (this._activePressVars && this._activePressVars.size > 0) {
        if (_clearActivePressVars.call(this, false)) kbdBtnReset = true;
      }
      if (e.code && this._releasePointerEntry('kbd:' + e.code)) kbdBtnReset = true;
      if (e.key && this._releasePointerEntry('kbd:' + e.key)) kbdBtnReset = true;
      if (kbdBtnReset && this.engine && typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
    }

    const scene = this.engine && this.engine.scene;
    if (scene) {
      const matchingKeys = _collectMatchingKeys(this, this._getSceneGestureCache(scene), e, this._keyMatchedScratch || (this._keyMatchedScratch = []));
      if (matchingKeys.length > 0 && typeof e.stopImmediatePropagation === 'function') {
        e.stopImmediatePropagation();
      }
      if (this._heldKeyMeta && this._heldKeyMeta.size > 0) {
        for (let i = 0; i < matchingKeys.length; i++) {
          this._heldKeyMeta.delete(matchingKeys[i]);
        }
      }
      if (this._activeHoldVars.size > 0) {
        let resetOccurred = false;
        for (let i = 0; i < matchingKeys.length; i++) {
          if (this._releaseHoldForGesture(matchingKeys[i])) {
            resetOccurred = true;
          }
        }
        if (resetOccurred && typeof this.engine.applyBindings === 'function') {
          this.engine.applyBindings(this.engine.progress || 0, 0, false);
        }
      }
    }

    if (this.engine && typeof this.engine.setKeyBindingState === 'function') {
      this.engine.setKeyBindingState(e.code, e.key, false);
    }

    if (typeof this.routeMediaInputEvent === 'function') {
      const mediaUpRes = this.routeMediaInputEvent('keyup', e);
      if (mediaUpRes && (mediaUpRes.consumed || mediaUpRes.exclusive) && typeof e.stopImmediatePropagation === 'function') {
        e.stopImmediatePropagation();
      }
    }

    if (this._heldKeys.size === 0 && (!this._heldKeyMeta || this._heldKeyMeta.size === 0) && this._heldPointerEntries.size === 0) {
      this._stopHoldLoop();
    }
  }

  function handleWindowBlur() {
    _clearActiveHoverVars.call(this, false);
    _clearActivePressVars.call(this, false);
    if (this._activeKeyboardGrab) {
      this.cancelActiveDrag(null);
    }
    const pending = _getPendingTapMap(this);
    if (pending.size > 0) pending.clear();
    this._releaseAllHeldInputs(true);
    if (this.engine && typeof this.engine.clearKeyBindingsState === 'function') {
      this.engine.clearKeyBindingsState();
    }
    if (typeof this.routeMediaInputEvent === 'function') {
      this.routeMediaInputEvent('blur', null);
    }
  }

  function _clearActivePressVars(apply = true) {
    if (!this._activePressVars || this._activePressVars.size === 0) return false;
    let changed = false;
    this._activePressVars.forEach((resetVal, varName) => {
      if (this.engine && this.engine.vars && this.engine.vars[varName] !== resetVal) {
        this._writeEngineVar(varName, resetVal);
        changed = true;
      }
    });
    this._activePressVars.clear();
    if (changed && apply && this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
    return changed;
  }

  function _clearActiveHoverVars(apply = true) {
    this._lastHoverTargetEl = null;
    this._lastHoverCache = null;
    let changed = false;
    if (this._activeHoverVars && this._activeHoverVars.size > 0) {
      this._activeHoverVars.forEach((leaveVal, varName) => {
        if (this.engine && this.engine.vars && this.engine.vars[varName] !== leaveVal) {
          this._writeEngineVar(varName, leaveVal);
          changed = true;
        }
      });
      this._activeHoverVars.clear();
    }
    if (this._activeHoverActions && this._activeHoverActions.size > 0) {
      this._activeHoverActions.forEach((prevScene, prevG) => {
        if (prevG && prevG._hoverLeaveAction && typeof this._applyGesturePress === 'function') {
          const leaveDesc = prevG._leaveDescriptor || (prevG._leaveDescriptor = Object.assign({}, prevG, { action: prevG._hoverLeaveAction }));
          if (this._applyGesturePress(leaveDesc, null, prevScene || (this.engine && this.engine.scene))) {
            changed = true;
          }
        }
      });
      this._activeHoverActions.clear();
    }
    if (changed && apply && this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
    return changed;
  }

  function _updateHoverStates(targetEl, scene, ev) {
    if (!this.engine || !this.engine.vars || !scene) return false;
    const cache = this._getSceneGestureCache(scene);
    const hoverGestures = cache.hover;
    if (!hoverGestures || hoverGestures.length === 0) return false;
    if (!cache.hasHoverAction && targetEl === this._lastHoverTargetEl && cache === this._lastHoverCache) {
      return false;
    }
    if (!this._activeHoverVars) this._activeHoverVars = new Map();
    if (!this._activeHoverActions) this._activeHoverActions = new Map();
    if (ev) this._lastPointerEvent = ev;

    const matchedG = this._hoverMatchedGestures || (this._hoverMatchedGestures = []);
    const matchedE = this._hoverMatchedEls || (this._hoverMatchedEls = []);
    matchedG.length = 0;
    matchedE.length = 0;

    for (let i = 0; i < hoverGestures.length; i++) {
      const g = hoverGestures[i];
      const hitEl = _matchGestureTarget(targetEl, g);
      if (!hitEl || _isNodeBlocked(this.stageSvg, hitEl)) continue;
      if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, hitEl)) continue;
      matchedG.push(g);
      matchedE.push(hitEl);
    }
    _pruneOverlappingMatches(matchedG, matchedE);

    const scratchMap = this._hoverScratchMap || (this._hoverScratchMap = new Map());
    const scratchValMap = this._hoverScratchValMap || (this._hoverScratchValMap = new Map());
    const actionScratch = this._hoverActionScratch || (this._hoverActionScratch = new Set());
    scratchMap.clear();
    scratchValMap.clear();
    actionScratch.clear();

    let changed = false;
    for (let i = 0; i < matchedG.length; i++) {
      const g = matchedG[i];
      const spec = g._hoverSpec;
      if (spec) {
        scratchMap.set(spec.varName, spec);
        let enterVal = spec.enterVal;
        if (spec.fromAttr && matchedE[i] && typeof matchedE[i].getAttribute === 'function') {
          const attrVal = matchedE[i].getAttribute(spec.fromAttr);
          if (attrVal !== null) enterVal = attrVal;
        }
        scratchValMap.set(spec.varName, enterVal);
      }
      if (g._hoverAction || g._hoverLeaveAction) {
        actionScratch.add(g);
        this._activeHoverActions.set(g, scene);
        if (g._hoverAction && typeof this._applyGesturePress === 'function') {
          if (this._applyGesturePress(g, matchedE[i], scene)) {
            changed = true;
          }
        }
      }
    }

    // Leave previously hovered action gestures that are no longer hovered
    if (this._activeHoverActions.size > 0) {
      this._activeHoverActions.forEach((prevScene, prevG) => {
        if (!actionScratch.has(prevG)) {
          this._activeHoverActions.delete(prevG);
          if (prevG && prevG._hoverLeaveAction && typeof this._applyGesturePress === 'function') {
            const leaveDesc = prevG._leaveDescriptor || (prevG._leaveDescriptor = Object.assign({}, prevG, { action: prevG._hoverLeaveAction }));
            if (this._applyGesturePress(leaveDesc, null, prevScene || scene)) {
              changed = true;
            }
          }
        }
      });
    }

    // Leave previously hovered vars that are no longer hovered
    this._activeHoverVars.forEach((leaveVal, varName) => {
      if (!scratchMap.has(varName)) {
        if (this.engine.vars[varName] !== leaveVal) {
          this._writeEngineVar(varName, leaveVal);
          changed = true;
        }
        this._activeHoverVars.delete(varName);
      }
    });

    // Enter newly hovered vars
    if (scratchMap.size > 0) {
      scratchMap.forEach((spec, varName) => {
        const wasHovered = this._activeHoverVars.has(varName);
        const enterVal = scratchValMap.has(varName) ? scratchValMap.get(varName) : spec.enterVal;
        this._activeHoverVars.set(varName, spec.leaveVal);
        if (this.engine.vars[varName] !== enterVal) {
          this._writeEngineVar(varName, enterVal);
          changed = true;
        }
        if (!wasHovered && spec.toneHz > 0 && typeof this.playAudioTone === 'function') {
          this.playAudioTone(spec.toneHz, 'sine', 0.03, 0.08);
        }
      });
    }

    this._lastHoverTargetEl = targetEl;
    this._lastHoverCache = cache;

    if (changed && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
    return changed;
  }

  function handleContextMenu(e) {
    if (!this.engine || !this.engine.scene) return;
    if (this.isWhiteboardActive && this._isControlEnabled('whiteboard')) return;
    const scene = this.engine.scene;
    const cache = this._getSceneGestureCache(scene);
    const ctxGestures = cache.context;
    if (!ctxGestures || ctxGestures.length === 0) return;

    const matchedG = this._pointerMatchedGestures || (this._pointerMatchedGestures = []);
    const matchedE = this._pointerMatchedEls || (this._pointerMatchedEls = []);
    matchedG.length = 0;
    matchedE.length = 0;

    for (let i = 0; i < ctxGestures.length; i++) {
      const g = ctxGestures[i];
      const hitEl = _matchGestureTarget(e && e.target, g);
      if (!hitEl || _isNodeBlocked(this.stageSvg, hitEl)) continue;
      if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, hitEl)) continue;
      matchedG.push(g);
      matchedE.push(hitEl);
    }
    if (matchedG.length === 0) return;
    _pruneOverlappingMatches(matchedG, matchedE);

    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    this._lastPointerEvent = e;
    if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      this._lastPointerSvgPt = this.screenToSvg(e.clientX, e.clientY);
    }

    let acted = false;
    for (let i = 0; i < matchedG.length; i++) {
      if (this._applyGesturePress(matchedG[i], matchedE[i], scene)) {
        acted = true;
      }
    }
    if (acted && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
  }

  function handlePointerLeave(e) {
    _clearActiveHoverVars.call(this, true);
    _clearActivePressVars.call(this, true);
    if (this._heldPointerEntries.size === 0) return;
    const pointerId = e && e.pointerId !== undefined ? e.pointerId : 'mouse';
    if (this._heldPointerEntries.has(pointerId)) {
      const didReset = this._releasePointerEntry(pointerId);
      if (didReset && this.engine && typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
    } else {
      this._releaseAllHeldInputs(true);
    }
  }

  /**
   * Converts client screen coordinates into precise SVG coordinate space (0..800, 0..480)
   */
  function screenToSvg(clientX, clientY) {
    if (!this.stageSvg || typeof this.stageSvg.createSVGPoint !== 'function') {
      return { x: clientX || 0, y: clientY || 0 };
    }
    const pt = this.stageSvg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = typeof this.stageSvg.getScreenCTM === 'function' ? this.stageSvg.getScreenCTM() : null;
    if (!ctm) return { x: clientX || 0, y: clientY || 0 };
    const svgPt = pt.matrixTransform(ctm.inverse());
    return { x: svgPt.x, y: svgPt.y };
  }

  /**
   * Compiles declarative scene gesture bindings onto SVG stage nodes
   */
  function enhanceSceneInteractivity() {
    if (!this.stageSvg) return;

    this.restoreInkFromSession();
    this.setupSimParametersHud();

    const scene = this.engine && this.engine.scene;
    if (scene && typeof this.stageSvg.setAttribute === 'function') {
      const stageTitle = scene.title || (scene.id ? String(scene.id).replace(/[-_]+/g, ' ') : 'Interactive Simulation Stage');
      if (!this.stageSvg.hasAttribute || !this.stageSvg.hasAttribute('role')) {
        this.stageSvg.setAttribute('role', 'application');
      }
      this.stageSvg.setAttribute('aria-label', String(stageTitle));
    }
    const gestures = this._getSceneGestureCache(scene).all;
    const scrubAllowed = this._isControlEnabled('scrub');
    const globalSkills = _resolveGlobalCustomGestureSkills(this);

    gestures.forEach(g => {
      if (!g.target) return;
      const matchedList = [];
      if (this.stageSvg.matches && this.stageSvg.matches(g.target)) {
        matchedList.push(this.stageSvg);
      }
      this.stageSvg.querySelectorAll(g.target).forEach(node => matchedList.push(node));

      matchedList.forEach(el => {
        const isHiddenInit =
          (typeof el.getAttribute === 'function' && (el.getAttribute('visibility') === 'hidden' || el.getAttribute('pointer-events') === 'none' || el.getAttribute('display') === 'none')) ||
          (el.style && (el.style.visibility === 'hidden' || el.style.pointerEvents === 'none' || el.style.display === 'none'));
        if (!isHiddenInit && !_preserveAllPointerEvents(el)) {
          el.style.pointerEvents = 'auto';
        }
        el.style.touchAction = 'none';
        if (el !== this.stageSvg && g.type !== 'trackball' && g.axis !== 'trackball' && !isHiddenInit) {
          el.querySelectorAll('*').forEach(child => {
            if (!child || !child.style) return;
            const childHidden = typeof child.getAttribute === 'function' && (child.getAttribute('visibility') === 'hidden' || child.getAttribute('pointer-events') === 'none');
            if (!childHidden && !_preserveAllPointerEvents(child)) child.style.pointerEvents = 'auto';
          });
        }

        const customSkill = (this._customGestureSkills && this._customGestureSkills.get(g.type))
          || (globalSkills && globalSkills.get(g.type));
        if (customSkill && typeof customSkill.enhance === 'function') {
          customSkill.enhance.call(this, el, g, scene, this);
        } else if (g.type === 'clickable' || g.type === 'holdable' || g.type === 'hoverable') {
          el.style.cursor = 'pointer';
          if (g.touchPad !== undefined) el.setAttribute('data-touch-pad', String(g.touchPad));
          if (g.dragThreshold !== undefined) el.setAttribute('data-drag-threshold', String(g.dragThreshold));
          if (g.type === 'hoverable' || g.hoverVar) {
            el.setAttribute('data-declarative-hoverable', 'true');
          }
          if (g.type === 'holdable') {
            el.setAttribute('data-declarative-holdable', 'true');
          } else if (g.type === 'clickable') {
            el.setAttribute('data-declarative-clickable', 'true');
          }
          // Universal WCAG 2.1/2.2 keyboard & screen-reader semantics for every interactive SVG control
          if ((g.type === 'clickable' || g.type === 'holdable' || g.stateButton) && el !== this.stageSvg) {
            if (g.stateButton) {
              el.setAttribute('data-state-button', 'true');
            }
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('role')) {
              el.setAttribute('role', 'button');
            }
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) {
              el.setAttribute('tabindex', '0');
            }
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-label')) {
              const rawText = typeof el.textContent === 'string' ? el.textContent.replace(/\s+/g, ' ').trim() : '';
              const fallbackLabel =
                g.label ||
                (typeof el.getAttribute === 'function' &&
                  (el.getAttribute('data-label') ||
                    el.getAttribute('data-title') ||
                    el.getAttribute('data-word') ||
                    el.getAttribute('data-pedagogical'))) ||
                (rawText && rawText.length <= 64 ? rawText : '') ||
                (el.id ? el.id.replace(/[-_]+/g, ' ') : '');
              if (fallbackLabel) el.setAttribute('aria-label', String(fallbackLabel));
            }
            if (g.stateButton) {
              _syncStateButtonAria(this, g, el);
            }
          }
        } else if (g.type === 'trackball' || g.axis === 'trackball') {
          if (el !== this.stageSvg) el.style.cursor = scrubAllowed ? 'grab' : 'default';
          el.setAttribute('data-declarative-trackball', 'true');
          if (g.yawVar) el.setAttribute('data-yaw-var', g.yawVar);
          if (g.pitchVar) el.setAttribute('data-pitch-var', g.pitchVar);
          el.setAttribute('data-pitch-min', String(g.pitchMin !== undefined ? g.pitchMin : -65));
          el.setAttribute('data-pitch-max', String(g.pitchMax !== undefined ? g.pitchMax : 65));
        } else if (g.type === 'aimable') {
          el.style.cursor = scrubAllowed ? 'crosshair' : 'default';
          el.setAttribute('data-draggable', 'aim');
          if (g.cx !== undefined) el.setAttribute('data-gesture-cx', String(g.cx));
          if (g.cy !== undefined) el.setAttribute('data-gesture-cy', String(g.cy));
          if (g.angleVar || g.var) el.setAttribute('data-gesture-var', String(g.angleVar || g.var));
          if (g.touchPad !== undefined) el.setAttribute('data-touch-pad', String(g.touchPad));
          if (el !== this.stageSvg && scrubAllowed) {
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-label')) {
              el.setAttribute('aria-label', g.label || _getControlLabel(el, g.angleVar || g.var));
            }
          }
        } else if (g.type === 'rotatable' || g.type === 'rotate' || g.action === 'rotate' || g.axis === 'rotate' || g.axis === 'angular') {
          el.style.cursor = scrubAllowed ? 'grab' : 'default';
          el.setAttribute('data-draggable', 'rotate');
          el.setAttribute('data-gesture-cx', String(g.cx !== undefined ? g.cx : 400));
          el.setAttribute('data-gesture-cy', String(g.cy !== undefined ? g.cy : 240));
          if (g.var) el.setAttribute('data-gesture-var', g.var);
          if (typeof g.step === 'number') el.setAttribute('data-gesture-step', String(g.step));
          if (typeof g.fineStep === 'number') el.setAttribute('data-fine-step', String(g.fineStep));
          if (typeof g.coarseStep === 'number') el.setAttribute('data-coarse-step', String(g.coarseStep));
          if (g.tone) el.setAttribute('data-gesture-tone', String(g.tone));
          if (g.toneRange) el.setAttribute('data-gesture-tone-range', String(g.toneRange));
          if (g.touchPad !== undefined) el.setAttribute('data-touch-pad', String(g.touchPad));
          if (g.touchSnag === true) el.setAttribute('data-touch-snag', 'true');
          if (g.cancelRollback === true) el.setAttribute('data-cancel-rollback', 'true');
          if (g.unit) el.setAttribute('data-unit', String(g.unit));
          if (g.announce !== undefined) el.setAttribute('data-announce', g.announce ? 'true' : 'false');
          if (el !== this.stageSvg && scrubAllowed) {
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('role')) el.setAttribute('role', 'slider');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-valuemin')) el.setAttribute('aria-valuemin', '0');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-valuemax')) el.setAttribute('aria-valuemax', '360');
            if (g.var && this.engine && this.engine.vars && typeof this.engine.vars[g.var] === 'number') {
              el.setAttribute('aria-valuenow', String(this.engine.vars[g.var]));
            }
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-label')) {
              el.setAttribute('aria-label', g.label || _getControlLabel(el, g.var));
            }
          }
        } else {
          const axis = g.axis || 'xy';
          el.style.cursor = !scrubAllowed ? 'default' : (axis === 'y' ? 'ns-resize' : (axis === 'x' ? 'ew-resize' : 'grab'));
          el.setAttribute('data-draggable', 'generic');
          el.setAttribute('data-gesture-axis', axis);
          if (g.minX !== undefined) el.setAttribute('data-gesture-min-x', String(g.minX));
          if (g.maxX !== undefined) el.setAttribute('data-gesture-max-x', String(g.maxX));
          if (g.minY !== undefined) el.setAttribute('data-gesture-min-y', String(g.minY));
          if (g.maxY !== undefined) el.setAttribute('data-gesture-max-y', String(g.maxY));
          if (typeof g.step === 'number') el.setAttribute('data-gesture-step', String(g.step));
          if (typeof g.fineStep === 'number') el.setAttribute('data-fine-step', String(g.fineStep));
          if (typeof g.coarseStep === 'number') el.setAttribute('data-coarse-step', String(g.coarseStep));
          if (g.invert === true) el.setAttribute('data-gesture-invert', 'true');
          if (g.relative === true) el.setAttribute('data-gesture-relative', 'true');
          if (g.seek === true) el.setAttribute('data-gesture-seek', 'true');
          if (g.tone) el.setAttribute('data-gesture-tone', String(g.tone));
          if (g.toneRange) el.setAttribute('data-gesture-tone-range', String(g.toneRange));
          if (g.touchPad !== undefined) el.setAttribute('data-touch-pad', String(g.touchPad));
          if (g.touchSnag === true) el.setAttribute('data-touch-snag', 'true');
          if (g.dragThreshold !== undefined) el.setAttribute('data-drag-threshold', String(g.dragThreshold));
          if (g.cancelRollback === true) el.setAttribute('data-cancel-rollback', 'true');
          if (g.unit) el.setAttribute('data-unit', String(g.unit));
          if (g.announce !== undefined) el.setAttribute('data-announce', g.announce ? 'true' : 'false');
          if (g.var) el.setAttribute('data-gesture-var', g.var);
          if (g.varX) el.setAttribute('data-gesture-var-x', g.varX);
          if (g.varY) el.setAttribute('data-gesture-var-y', g.varY);
          if (g.zones || g.dropZone) el.setAttribute('data-drop-zone', String(g.zones || g.dropZone));
          if (el !== this.stageSvg && scrubAllowed) {
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-label')) {
              el.setAttribute('aria-label', g.label || _getControlLabel(el, g.var || g.varX || g.varY));
            }
            if ((axis === 'x' || axis === 'y') && !(g.zones || g.dropZone)) {
              const cfgPreview = _buildGenericDragCfg(this, el);
              if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('role')) el.setAttribute('role', 'slider');
              el.setAttribute('aria-orientation', axis === 'y' ? 'vertical' : 'horizontal');
              el.setAttribute('aria-valuemin', String(cfgPreview.varName ? cfgPreview.vMin : (axis === 'y' ? cfgPreview.minY : cfgPreview.minX)));
              el.setAttribute('aria-valuemax', String(cfgPreview.varName ? cfgPreview.vMax : (axis === 'y' ? cfgPreview.maxY : cfgPreview.maxX)));
              if (cfgPreview.varName && this.engine && this.engine.vars && typeof this.engine.vars[cfgPreview.varName] === 'number') {
                el.setAttribute('aria-valuenow', String(this.engine.vars[cfgPreview.varName]));
              }
            } else {
              if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-roledescription')) {
                el.setAttribute('aria-roledescription', 'movable object');
              }
              if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-grabbed')) {
                el.setAttribute('aria-grabbed', 'false');
              }
            }
          }
        }
      });

      // Click-on-track slider rail enhancement (:track-target)
      if (g.trackTarget && g.target && scrubAllowed && typeof this.stageSvg.querySelectorAll === 'function') {
        try {
          this.stageSvg.querySelectorAll(g.trackTarget).forEach(trackNode => {
            if (!trackNode || trackNode === this.stageSvg || _isNodeBlocked(this.stageSvg, trackNode)) return;
            if (typeof trackNode.setAttribute === 'function') {
              trackNode.setAttribute('data-track-for', String(g.target));
            }
            if (trackNode.style) {
              if (!_preserveAllPointerEvents(trackNode)) trackNode.style.pointerEvents = 'auto';
              trackNode.style.cursor = 'pointer';
              trackNode.style.touchAction = 'none';
            }
          });
        } catch (_) {}
      }

      // Invisible hit-test regions (opacity="0" with pointer-events="all")
      if (g.hitTarget && typeof this.stageSvg.querySelectorAll === 'function') {
        try {
          this.stageSvg.querySelectorAll(g.hitTarget).forEach(hitNode => {
            if (!hitNode || hitNode === this.stageSvg) return;
            const hitHidden =
              (typeof hitNode.getAttribute === 'function' && (hitNode.getAttribute('visibility') === 'hidden' || hitNode.getAttribute('pointer-events') === 'none' || hitNode.getAttribute('display') === 'none')) ||
              (hitNode.style && (hitNode.style.visibility === 'hidden' || hitNode.style.pointerEvents === 'none' || hitNode.style.display === 'none'));
            if (hitHidden) return;
            if (typeof hitNode.setAttribute === 'function') {
              hitNode.setAttribute('pointer-events', 'all');
              hitNode.setAttribute('data-state-button-hit', 'true');
            }
            if (hitNode.style) {
              hitNode.style.pointerEvents = 'all';
              hitNode.style.cursor = 'pointer';
              hitNode.style.touchAction = 'none';
            }
          });
        } catch (_) {}
      }
    });

    // Enhance targets referenced by compound :sequence and :chord combinators
    const compoundSelectors = [];
    const sceneCache = this._getSceneGestureCache(scene);
    if (sceneCache.sequences) {
      sceneCache.sequences.forEach(sg => {
        if (sg && Array.isArray(sg.seqSteps)) {
          sg.seqSteps.forEach(st => { if (st && st.target) compoundSelectors.push(st.target); });
        }
      });
    }
    if (sceneCache.chords) {
      sceneCache.chords.forEach(cg => {
        if (cg && cg.target) compoundSelectors.push(cg.target);
        if (cg && cg.holdTarget) compoundSelectors.push(cg.holdTarget);
      });
    }
    if (compoundSelectors.length > 0 && typeof this.stageSvg.querySelectorAll === 'function') {
      compoundSelectors.forEach(sel => {
        try {
          this.stageSvg.querySelectorAll(sel).forEach(el => {
            if (!el || el === this.stageSvg || _isNodeBlocked(this.stageSvg, el)) return;
            if (el.style) {
              if (!_preserveAllPointerEvents(el)) el.style.pointerEvents = 'auto';
              el.style.cursor = 'pointer';
              el.style.touchAction = 'none';
            }
            if (typeof el.setAttribute === 'function') {
              el.setAttribute('data-declarative-clickable', 'true');
              if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('role')) el.setAttribute('role', 'button');
              if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
            }
          });
        } catch (_) {}
      });
    }

    // Enhance legacy [data-bind-input] slider handles with WCAG slider keyboard attributes
    if (scrubAllowed && typeof this.stageSvg.querySelectorAll === 'function') {
      try {
        this.stageSvg.querySelectorAll('[data-bind-input]').forEach(el => {
          if (!el || el === this.stageSvg || _isNodeBlocked(this.stageSvg, el)) return;
          if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
          if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('role')) el.setAttribute('role', 'slider');
          const b = this.engine && Array.isArray(this.engine.activeBindInputs)
            ? this.engine.activeBindInputs.find(item => item.node === el || item.target === '#' + el.id || (el.id && item.target === el.id))
            : null;
          if (b) {
            if (typeof b.min === 'number') el.setAttribute('aria-valuemin', String(b.min));
            if (typeof b.max === 'number') el.setAttribute('aria-valuemax', String(b.max));
            if (b.var && this.engine.vars && typeof this.engine.vars[b.var] === 'number') {
              el.setAttribute('aria-valuenow', String(this.engine.vars[b.var]));
            }
            el.setAttribute('aria-orientation', b.axis === 'y' ? 'vertical' : 'horizontal');
            if (typeof el.hasAttribute !== 'function' || !el.hasAttribute('aria-label')) {
              el.setAttribute('aria-label', _getControlLabel(el, b.var));
            }
          }
        });
      } catch (_) {}
    }
  }

  function _executeClickableBatch(host, matchedPointerGestures, matchedEls, e, svgPt, scene, pedNode, needsHoldLoop, fromPointerUp = false) {
    let hasCustomTone = false;
    for (let i = 0; i < matchedPointerGestures.length; i++) {
      const g = matchedPointerGestures[i];
      if (g.tone || g.toneExpr) hasCustomTone = true;
    }
    const isTouchPointer = e && e.pointerType === 'touch';
    // On Android Chrome / PWAs, touch pointerdown does NOT grant transient user activation
    // (Chromium grants activation on pointerup/touchend/click). Defer audio & TTS for touch
    // taps until pointerup/touchend while applying visual/var updates immediately, and avoid
    // e.preventDefault() on pure non-holdable touch taps (touch-action: none already prevents scroll).
    if ((!isTouchPointer || needsHoldLoop) && e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    host._ensureInteractiveSimPlaying();

    const deferTouchAudio = isTouchPointer && !needsHoldLoop && !fromPointerUp;
    const pendingAudio = deferTouchAudio ? [] : null;
    const prevPtrEv = host._lastPointerEvent;
    const prevPtrSvg = host._lastPointerSvgPt;
    host._lastPointerEvent = e;
    host._lastPointerSvgPt = svgPt;
    try {
      for (let i = 0; i < matchedPointerGestures.length; i++) {
        const g = matchedPointerGestures[i];
        if (g.pressVar && host.engine && host.engine.vars) {
          if (!host._activePressVars) host._activePressVars = new Map();
          host._activePressVars.set(g.pressVar, 0);
          host._writeEngineVar(g.pressVar, 1);
        }
        host._applyGesturePress(g, matchedEls[i], scene, pendingAudio);
        _syncStateButtonAria(host, g, matchedEls[i]);
      }
    } finally {
      host._lastPointerEvent = prevPtrEv;
      host._lastPointerSvgPt = prevPtrSvg;
    }

    if (needsHoldLoop) {
      const pointerId = _resolvePointerId(e);
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      host._heldPointerEntries.set(pointerId, _createHeldEntry(matchedPointerGestures, matchedEls, now));
      if (e && e.pointerId !== undefined && host.stageSvg && typeof host.stageSvg.setPointerCapture === 'function') {
        try { host.stageSvg.setPointerCapture(e.pointerId); } catch {}
      }
      host._ensureHoldLoop();
    }

    if (host.engine) {
      if (typeof host.engine.applyBindings === 'function') {
        host.engine.applyBindings(host.engine.progress || 0);
      } else if (typeof host.engine.render === 'function') {
        host.engine.render();
      }
    }
    if (!hasCustomTone) {
      if (pendingAudio) {
        pendingAudio.push({ namedTone: 'click' });
      } else {
        host._playNamedTone('click');
      }
    }
    if (pendingAudio && pendingAudio.length > 0) {
      const pointerId = (e && e.pointerId !== undefined) ? e.pointerId : 'touch';
      host._pendingTouchAudio.set(pointerId, pendingAudio);
    }
    if (pedNode) {
      host.showXRayPopup(pedNode.getAttribute('data-pedagogical'), svgPt.x, svgPt.y, pedNode);
    }
    host.createTouchRipple(svgPt.x, svgPt.y);
  }

  function _beginDragOnTarget(host, target, e, svgPt, cache, pedNode, opts = {}) {
    if (!target) return null;
    if (host && host.gesturePolicy && host.gesturePolicy.readOnly === true) {
      return null;
    }
    if (target.getAttribute('data-ast-locked') === '1' || (target.closest && target.closest('[data-ast-locked="1"]'))) {
      return null;
    }
    if (cache && Array.isArray(cache.all) && typeof host._evalGestureGuard === 'function') {
      let sawDragGesture = false;
      let anyDragGuardPassed = false;
      for (let i = 0; i < cache.all.length; i++) {
        const g = cache.all[i];
        if (!g || !g.target) continue;
        if (g.type === 'clickable' || g.type === 'holdable' || g.type === 'hoverable' || g.type === 'contextmenu' || g.type === 'key' || g.type === 'sequence' || g.type === 'chord') continue;
        const m = _matchGestureTarget(target, g);
        if (m) {
          sawDragGesture = true;
          if (host._evalGestureGuard(g, m)) {
            anyDragGuardPassed = true;
            break;
          }
        }
      }
      if (sawDragGesture && !anyDragGuardPassed) {
        return null;
      }
    }
    const pointerId = _resolvePointerId(e);
    if (_isTargetDraggedByOtherPointer(host, target, pointerId)) {
      return null;
    }
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (e && e.pointerId !== undefined && host.stageSvg && typeof host.stageSvg.setPointerCapture === 'function') {
      try { host.stageSvg.setPointerCapture(e.pointerId); } catch {}
    }

    const drags = _getActiveDragsMap(host);
    const localPt = (e && typeof e.clientX === 'number' && typeof e.clientY === 'number')
      ? _clientToParentSvg(host, target, e.clientX, e.clientY)
      : svgPt;
    const session = {
      pointerId,
      target,
      mode: null,
      dragStart: { x: localPt.x, y: localPt.y },
      targetInitial: { x: 0, y: 0 },
      genericCfg: null,
      aimState: null,
      trackball: null,
      wasPlayingBeforeDrag: false,
      rollbackSnap: null,
      cancelRollback: typeof target.getAttribute === 'function' && target.getAttribute('data-cancel-rollback') === 'true',
      grabOffsetX: 0,
      grabOffsetY: 0,
      lastWasBoundary: false
    };

    if (
      target.hasAttribute('data-bind-input') ||
      (host.engine && host.engine.activeBindInputs && host.engine.activeBindInputs.some(b => b.node === target || b.target === '#' + target.id || (target.id && b.target === target.id)))
    ) {
      session.mode = 'bind-input';
      const binding = host.engine && host.engine.activeBindInputs
        ? host.engine.activeBindInputs.find(b => b.node === target || b.target === '#' + target.id || (target.id && b.target === target.id))
        : null;
      session.rollbackSnap = _captureRollbackSnapshot(host, target, binding && binding.var ? [binding.var] : []);
      if (binding && !opts.fromTrack) {
        const tr = target.getAttribute('transform') || '';
        const trM = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
        if (trM) {
          const curTx = parseFloat(trM[1]) || 0;
          const curTy = trM[2] ? (parseFloat(trM[2]) || 0) : 0;
          if ((binding.axis || 'x') === 'y') session.grabOffsetY = localPt.y - curTy;
          else if ((binding.axis || 'x') === 'x') session.grabOffsetX = localPt.x - curTx;
        }
      }
      if (target.style) target.style.cursor = 'grabbing';
      host._playNamedTone('grab');
    } else if (target.getAttribute('data-draggable') === 'generic' || (target.closest && target.closest('[data-draggable="generic"]'))) {
      const genTarget = target.getAttribute('data-draggable') === 'generic' ? target : target.closest('[data-draggable="generic"]');
      session.target = genTarget;
      session.mode = 'generic';
      if (genTarget.style) genTarget.style.cursor = 'grabbing';
      const isContinuousScene = Boolean(host.engine && (host.engine.isContinuousSim || (host.engine.scene && (host.engine.scene.continuous || host.engine.scene.isContinuous || host.engine.scene.type === 'Sim'))));
      if (host.engine && !isContinuousScene && host.engine.isPlaying) {
        session.wasPlayingBeforeDrag = true;
        host.engine.pause();
      }
      let initX = 0;
      let initY = 0;
      const tr = genTarget.getAttribute('transform') || '';
      const trM = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
      const initTx = trM ? parseFloat(trM[1]) : 0;
      const initTy = (trM && trM[2]) ? parseFloat(trM[2]) : 0;
      try {
        const bbox = genTarget.getBBox();
        initX = bbox.x;
        initY = bbox.y;
      } catch {
        initX = parseFloat(genTarget.getAttribute('x') || genTarget.getAttribute('cx') || '0');
        initY = parseFloat(genTarget.getAttribute('y') || genTarget.getAttribute('cy') || '0');
      }
      const gVarName = genTarget.getAttribute('data-gesture-var');
      const initVarVal = (gVarName && host.engine && host.engine.vars && typeof host.engine.vars[gVarName] === 'number')
        ? host.engine.vars[gVarName]
        : undefined;
      if (typeof genTarget.hasAttribute === 'function' && !genTarget.hasAttribute('data-ast-init-transform')) {
        genTarget.setAttribute('data-ast-init-transform', tr);
      }
      session.targetInitial = {
        transform: tr,
        initTx,
        initTy,
        x: initX,
        y: initY,
        initVarVal
      };
      session.genericCfg = _buildGenericDragCfg(host, genTarget);
      if (session.genericCfg && session.genericCfg.dropZoneSpec) {
        session.cancelRollback = true;
      }
      session.rollbackSnap = _captureRollbackSnapshot(host, genTarget, [
        session.genericCfg.varName,
        session.genericCfg.varX,
        session.genericCfg.varY
      ]);
      if (
        session.genericCfg &&
        session.genericCfg.dropZoneSpec &&
        session.genericCfg.dropZoneSpec.bringToFront === true &&
        genTarget.parentNode &&
        typeof genTarget.parentNode.appendChild === 'function' &&
        genTarget.parentNode.lastChild !== genTarget
      ) {
        genTarget.parentNode.appendChild(genTarget);
      }
      // Track-click jump: immediately align thumb to clicked point along slider axis
      if (opts.fromTrack && !session.genericCfg.isRelative) {
        const cfg = session.genericCfg;
        const useAbsX = cfg.hasBoundsX && initTx === 0 && cfg.minX >= 0 && initX >= cfg.minX - 20;
        const useAbsY = cfg.hasBoundsY && initTy === 0 && cfg.minY >= 0 && initY >= cfg.minY - 20;
        session.dragStart = {
          x: cfg.axis !== 'y' && cfg.hasBoundsX ? (useAbsX ? initX : initTx) : localPt.x,
          y: cfg.axis !== 'x' && cfg.hasBoundsY ? (useAbsY ? initY : initTy) : localPt.y
        };
      }
      host._playNamedTone('grab');
    } else if (target.getAttribute('data-draggable') === 'aim' || (target.closest && target.closest('[data-draggable="aim"]'))) {
      const aimTarget = target.getAttribute('data-draggable') === 'aim' ? target : target.closest('[data-draggable="aim"]');
      const aimGesture = _findAimGestureForEl(host, aimTarget, cache);
      session.target = aimTarget;
      session.mode = 'aim';
      session.rollbackSnap = _captureRollbackSnapshot(host, aimTarget, [
        aimGesture && (aimGesture.angleVar || aimGesture.var),
        aimGesture && aimGesture.distVar
      ]);
      if (aimTarget.style) aimTarget.style.cursor = 'crosshair';
      session.aimState = _startAimSession(host, aimTarget, aimGesture, svgPt);
      host._ensureInteractiveSimPlaying();
      if (aimGesture && aimGesture.tone && typeof host.playAudioTone === 'function') {
        const hz = parseFloat(String(aimGesture.tone));
        if (Number.isFinite(hz) && hz > 0) host.playAudioTone(hz, 'triangle', 0.05, 0.12);
      } else {
        host._playNamedTone('grab');
      }
    } else if (target.getAttribute('data-draggable') === 'rotate' || (target.closest && target.closest('[data-draggable="rotate"]'))) {
      const rotTarget = target.getAttribute('data-draggable') === 'rotate' ? target : target.closest('[data-draggable="rotate"]');
      session.target = rotTarget;
      session.mode = 'rotate';
      session.rollbackSnap = _captureRollbackSnapshot(host, rotTarget, [rotTarget.getAttribute('data-gesture-var')]);
      if (rotTarget.style) rotTarget.style.cursor = 'grabbing';
      host._playNamedTone('grab');
    } else {
      return null;
    }

    drags.set(pointerId, session);
    _syncPrimaryDragMirror(host);

    if (opts.fromTrack && (session.mode === 'generic' || session.mode === 'bind-input')) {
      _withSessionContext(host, session, () => {
        if (session.mode === 'generic') host.handleGenericDrag(session.target, localPt);
        else host.handleBindInputDrag(session.target, localPt);
      });
    }

    if (pedNode) {
      host.showXRayPopup(pedNode.getAttribute('data-pedagogical'), svgPt.x, svgPt.y, pedNode);
    }
    host.createTouchRipple(svgPt.x, svgPt.y);
    return session;
  }

  /**
   * Primary PointerDown Handler
   */
  function handlePointerDown(e) {
    if (this.engine && this.engine.isAiDemonstrating) {
      this.engine.preemptAiDemonstration('USER_CANVAS_TOUCH');
    }

    if (
      e.target &&
      typeof e.target.closest === 'function' &&
      (e.target.closest('#stage-glass-hud-ui') ||
        e.target.closest('.interactive-card') ||
        e.target.closest('.dev-studio-drawer') ||
        e.target.closest('.dev-inspector-drawer'))
    ) {
      return;
    }

    if (this.stageSvg && typeof this.stageSvg.focus === 'function' && document.activeElement !== this.stageSvg) {
      try { this.stageSvg.focus({ preventScroll: true }); } catch {
        try { this.stageSvg.focus(); } catch {}
      }
    }
    if (
      typeof window !== 'undefined' &&
      typeof window.focus === 'function' &&
      (typeof document === 'undefined' || typeof document.hasFocus !== 'function' || !document.hasFocus()) &&
      (typeof navigator === 'undefined' || !navigator.userActivation || navigator.userActivation.isActive)
    ) {
      try { window.focus(); } catch {}
    }

    const svgPt = this.screenToSvg(e.clientX, e.clientY);

    // A. Whiteboard Pen Mode (only if :whiteboard switch is :on)
    if (this.isPenActive && this._isControlEnabled('whiteboard')) {
      if (this.currentTool === 'eraser') {
        e.preventDefault();
        this.eraseStrokeAt(svgPt);
        return;
      }
      if (!(this.stylusOnlyMode && e.pointerType !== 'pen')) {
        e.preventDefault();
        this.isDrawing = true;
        this.startInkStroke(svgPt);
        return;
      }
    }

    // A2. Universal Media Input Route (non-whiteboard stage pointer routed generically to active media sink)
    if (typeof this.routeMediaInputEvent === 'function') {
      const mediaRes = this.routeMediaInputEvent('pointerdown', e, svgPt);
      if (mediaRes && (mediaRes.consumed || mediaRes.exclusive)) {
        return;
      }
    }

    const scene = this.engine && this.engine.scene;
    const cache = this._getSceneGestureCache(scene);
    const gestures = cache.all;
    const globalSkills = _resolveGlobalCustomGestureSkills(this);
    const hasCustomSkills = Boolean(
      (this._customGestureSkills && this._customGestureSkills.size > 0) ||
      (globalSkills && globalSkills.size > 0)
    );

    let effectiveTarget = e.target;

    // B0. Custom Registered Gesture Skills
    if (hasCustomSkills) {
      for (let i = 0; i < gestures.length; i++) {
        const g = gestures[i];
        const customSkill = (this._customGestureSkills && this._customGestureSkills.get(g.type))
          || (globalSkills && globalSkills.get(g.type));
        if (customSkill && typeof customSkill.onPointerDown === 'function' && g.target) {
          const hitEl = effectiveTarget && typeof effectiveTarget.closest === 'function' ? effectiveTarget.closest(g.target) : null;
          if (hitEl && !_isNodeBlocked(this.stageSvg, hitEl) && customSkill.onPointerDown.call(this, e, g, hitEl, svgPt, scene, this) === true) {
            return;
          }
        }
      }
    }

    const pedNode = (this.isXRayActive && this._isControlEnabled('xray') && effectiveTarget && typeof effectiveTarget.closest === 'function')
      ? effectiveTarget.closest('[data-pedagogical]')
      : null;

    // B0b. Touch-dilated hit fallback when a touch/pen tap (or Motor-Assist pad boost) lands slightly outside a small SVG handle/button
    const pointerId = _resolvePointerId(e);
    const isTouchOrPen = Boolean(e && (e.pointerType === 'touch' || e.pointerType === 'pen'));
    const hasPadBoost = Boolean(this.gesturePolicy && (this.gesturePolicy.touchPadBoost > 0 || this.gesturePolicy.motorAssist === true));
    const directHitInteractive = Boolean(
      effectiveTarget &&
      effectiveTarget !== this.stageSvg &&
      typeof effectiveTarget.closest === 'function' &&
      effectiveTarget.closest('[data-draggable], [data-bind-input], [data-declarative-clickable], [data-declarative-holdable], [data-track-for]')
    );
    if ((isTouchOrPen || hasPadBoost) && !directHitInteractive) {
      const paddedEl = _findTouchPaddedTarget(this, svgPt, { pointerId, defaultPad: isTouchOrPen ? 14 : 0 });
      if (paddedEl) {
        effectiveTarget = paddedEl;
      }
    }

    // B0c. Compound :chord (Key+Pointer or Hold-Target+Tap-Target, with Motor-Assist lowering)
    if (cache.chords && cache.chords.length > 0) {
      if (_handleChordPointerDown(this, effectiveTarget, e, svgPt, scene, cache)) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        return;
      }
    }

    // B0d. Compound :sequence (multi-step pointer chains)
    if (cache.sequences && cache.sequences.length > 0) {
      if (_handleSequenceInput(this, 'pointer', effectiveTarget, null, svgPt, scene, cache)) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        return;
      }
    }

    // B1. Declarative :clickable / :holdable tuples (cached per mount + :when-filtered + overlap-pruned)
    const matchedPointerGestures = this._pointerMatchedGestures || (this._pointerMatchedGestures = []);
    const matchedEls = this._pointerMatchedEls || (this._pointerMatchedEls = []);
    matchedPointerGestures.length = 0;
    matchedEls.length = 0;
    const ptrGestures = cache.pointer;
    for (let i = 0; i < ptrGestures.length; i++) {
      const g = ptrGestures[i];
      const hitEl = _matchGestureTarget(effectiveTarget, g);
      if (!hitEl || _isNodeBlocked(this.stageSvg, hitEl)) continue;
      if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, hitEl)) continue;
      matchedPointerGestures.push(g);
      matchedEls.push(hitEl);
    }
    _pruneOverlappingMatches(matchedPointerGestures, matchedEls);

    if (matchedPointerGestures.length > 0) {
      let needsHoldLoop = false;
      for (let i = 0; i < matchedPointerGestures.length; i++) {
        if (_gestureNeedsHoldLoop(matchedPointerGestures[i])) {
          needsHoldLoop = true;
        }
      }

      // Tap-vs-Drag Disambiguation: if the same element is BOTH clickable (non-holdable) AND draggable,
      // wait for a tiny movement threshold before committing to drag vs tap!
      const dualDragTarget = (!needsHoldLoop && this._isControlEnabled('scrub') && effectiveTarget && typeof effectiveTarget.closest === 'function')
        ? effectiveTarget.closest('[data-draggable], [data-bind-input]')
        : null;
      if (dualDragTarget && matchedEls.some(el => el === dualDragTarget || _isDescendantOf(dualDragTarget, el) || _isDescendantOf(el, dualDragTarget))) {
        const rawThresh = dualDragTarget.getAttribute('data-drag-threshold') ||
          (matchedEls[0] && typeof matchedEls[0].getAttribute === 'function' ? matchedEls[0].getAttribute('data-drag-threshold') : null);
        const parsedThresh = rawThresh !== null && rawThresh !== '' ? parseFloat(rawThresh) : NaN;
        const baseThreshold = Number.isFinite(parsedThresh) && parsedThresh > 0
          ? parsedThresh
          : (e && e.pointerType === 'touch' ? 9 : 5);
        const policyDragThresh = (this.gesturePolicy && typeof this.gesturePolicy.dragThresholdOverride === 'number')
          ? this.gesturePolicy.dragThresholdOverride
          : null;
        const threshold = policyDragThresh !== null ? Math.max(baseThreshold, policyDragThresh) : baseThreshold;
        _getPendingTapMap(this).set(pointerId, {
          pointerId,
          startClientX: typeof e.clientX === 'number' ? e.clientX : 0,
          startClientY: typeof e.clientY === 'number' ? e.clientY : 0,
          startSvgPt: svgPt,
          startEvent: e,
          dragTarget: dualDragTarget,
          gestures: matchedPointerGestures.slice(),
          matchedEls: matchedEls.slice(),
          scene,
          cache,
          pedNode,
          threshold
        });
        if (e && e.pointerId !== undefined && this.stageSvg && typeof this.stageSvg.setPointerCapture === 'function') {
          try { this.stageSvg.setPointerCapture(e.pointerId); } catch {}
        }
        return;
      }

      _executeClickableBatch(this, matchedPointerGestures, matchedEls, e, svgPt, scene, pedNode, needsHoldLoop);
      return;
    }

    // B2. Drag / Scrubbing Targets (gated by :scrub switch & non-readOnly policy)
    if (this._isControlEnabled('scrub') && !(this.gesturePolicy && this.gesturePolicy.readOnly === true)) {
      let activeTrackball = null;
      const tbGestures = cache.trackball;
      for (let i = 0; i < tbGestures.length; i++) {
        const g = tbGestures[i];
        if (pedNode) break;
        const tbEl = effectiveTarget && typeof effectiveTarget.closest === 'function' ? effectiveTarget.closest(g.target) : null;
        if (!tbEl) continue;
        if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, tbEl)) continue;
        const childControl = effectiveTarget.closest('[data-declarative-clickable], [data-declarative-holdable], [data-draggable], [data-interactive], [data-bind-input], [data-track-for], .ast-hotspot');
        if (childControl && childControl !== tbEl && tbEl.contains(childControl)) {
          continue;
        }
        activeTrackball = g;
        break;
      }

      if (activeTrackball) {
        const tbTarget = effectiveTarget.closest(activeTrackball.target);
        if (_isTargetDraggedByOtherPointer(this, tbTarget, pointerId)) return;
        e.preventDefault();
        const hasVars = Boolean(this.engine && this.engine.vars);
        const yawVar = activeTrackball.yawVar || activeTrackball['yaw-var'] || null;
        const pitchVar = activeTrackball.pitchVar || activeTrackball['pitch-var'] || null;
        const pitchMin = typeof activeTrackball.pitchMin === 'number' ? activeTrackball.pitchMin : -65;
        const pitchMax = typeof activeTrackball.pitchMax === 'number' ? activeTrackball.pitchMax : 65;
        const startYaw = (yawVar && hasVars && typeof this.engine.vars[yawVar] === 'number') ? this.engine.vars[yawVar] : 0;
        const startPitch = (pitchVar && hasVars && typeof this.engine.vars[pitchVar] === 'number') ? this.engine.vars[pitchVar] : 32;
        const startCamYaw = (this.engine && this.engine.cameraOrbit) ? (Number(this.engine.cameraOrbit.yawOffset) || 0) : 0;
        const startCamPitch = (this.engine && this.engine.cameraOrbit) ? (Number(this.engine.cameraOrbit.pitchOffset) || 0) : 0;
        if (hasVars && 'autoSpin' in this.engine.vars) {
          if (typeof this.engine.setVar === 'function') this.engine.setVar('autoSpin', false);
          else this.engine.vars.autoSpin = false;
        }
        if (e.pointerId !== undefined && this.stageSvg && typeof this.stageSvg.setPointerCapture === 'function') {
          try { this.stageSvg.setPointerCapture(e.pointerId); } catch {}
        }
        if (tbTarget && tbTarget !== this.stageSvg && tbTarget.style) {
          tbTarget.style.cursor = 'grabbing';
        }
        const tbSession = {
          pointerId,
          target: tbTarget,
          mode: 'trackball',
          dragStart: { x: e.clientX, y: e.clientY },
          targetInitial: { x: 0, y: 0 },
          genericCfg: null,
          aimState: null,
          wasPlayingBeforeDrag: false,
          rollbackSnap: _captureRollbackSnapshot(this, tbTarget, [yawVar, pitchVar]),
          trackball: { yawVar, pitchVar, pitchMin, pitchMax, startYaw, startPitch, startCamYaw, startCamPitch }
        };
        _getActiveDragsMap(this).set(pointerId, tbSession);
        _syncPrimaryDragMirror(this);
        this.createTouchRipple(svgPt.x, svgPt.y);
        return;
      }

      // Click-on-track slider rail (:track-target) jumps thumb and immediately enters drag
      const trackNode = (effectiveTarget && typeof effectiveTarget.closest === 'function')
        ? effectiveTarget.closest('[data-track-for]')
        : null;
      if (trackNode && !effectiveTarget.closest('[data-draggable], [data-bind-input]')) {
        const thumbSel = trackNode.getAttribute('data-track-for');
        const thumbEl = thumbSel && this.stageSvg && typeof this.stageSvg.querySelector === 'function'
          ? this.stageSvg.querySelector(thumbSel)
          : null;
        if (thumbEl && !_isNodeBlocked(this.stageSvg, thumbEl)) {
          if (_beginDragOnTarget(this, thumbEl, e, svgPt, cache, pedNode, { fromTrack: true })) {
            return;
          }
        }
      }

      const target = effectiveTarget && typeof effectiveTarget.closest === 'function'
        ? effectiveTarget.closest('[data-draggable], [data-bind-input]')
        : null;
      if (target) {
        if (_beginDragOnTarget(this, target, e, svgPt, cache, pedNode)) {
          return;
        }
      }

      // B2b. Stage-wide :aimable (:stage-aim true) — press anywhere on stage to aim & activate tool
      if (cache.aimable && cache.aimable.length > 0 && !pedNode) {
        for (let i = 0; i < cache.aimable.length; i++) {
          const ag = cache.aimable[i];
          if (!ag || !ag.stageAim) continue;
          const aimEl = this.stageSvg && ag.target ? this.stageSvg.querySelector(ag.target) : null;
          if (!aimEl || _isNodeBlocked(this.stageSvg, aimEl) || _isTargetDraggedByOtherPointer(this, aimEl, pointerId)) continue;
          if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(ag, aimEl)) continue;
          e.preventDefault();
          try { if (e.pointerId !== undefined) this.stageSvg.setPointerCapture(e.pointerId); } catch {}
          const aimSession = {
            pointerId,
            target: aimEl,
            mode: 'aim',
            dragStart: { x: svgPt.x, y: svgPt.y },
            targetInitial: { x: 0, y: 0 },
            genericCfg: null,
            aimState: _startAimSession(this, aimEl, ag, svgPt),
            wasPlayingBeforeDrag: false,
            rollbackSnap: _captureRollbackSnapshot(this, aimEl, [ag.angleVar || ag.var, ag.distVar])
          };
          _getActiveDragsMap(this).set(pointerId, aimSession);
          _syncPrimaryDragMirror(this);
          this._ensureInteractiveSimPlaying();
          this.createTouchRipple(svgPt.x, svgPt.y);
          return;
        }
      }
    }

    // C. Pedagogical X-Ray Tap Inspection (gated by :xray switch)
    if (pedNode) {
      this.showXRayPopup(pedNode.getAttribute('data-pedagogical'), svgPt.x, svgPt.y, pedNode);
    }
  }

  function handlePointerMove(e) {
    const rawEvents = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : [e];
    const eventsToProcess = (rawEvents && rawEvents.length > 0) ? rawEvents : [e];

    if (this.isDrawing && this.currentStroke) {
      e.preventDefault();
      for (let i = 0; i < eventsToProcess.length; i++) {
        const subEv = eventsToProcess[i];
        const svgPt = this.screenToSvg(subEv.clientX, subEv.clientY);
        this.continueInkStroke(svgPt);
      }
      return;
    }

    if (this.isPenActive && this._isControlEnabled('whiteboard') && this.currentTool === 'eraser' && (e.buttons > 0 || (e.pressure && e.pressure > 0))) {
      e.preventDefault();
      for (let i = 0; i < eventsToProcess.length; i++) {
        const subEv = eventsToProcess[i];
        const svgPt = this.screenToSvg(subEv.clientX, subEv.clientY);
        this.eraseStrokeAt(svgPt);
      }
      return;
    }

    const latestEv = eventsToProcess[eventsToProcess.length - 1];
    const pointerId = _resolvePointerId(latestEv);

    // Promote pending tap-vs-drag gesture into drag once movement exceeds threshold
    const pendingMap = _getPendingTapMap(this);
    const pendingKey = _resolveSessionKey(pendingMap, latestEv);
    if (pendingMap.has(pendingKey)) {
      const pending = pendingMap.get(pendingKey);
      const dist = Math.hypot((latestEv.clientX || 0) - pending.startClientX, (latestEv.clientY || 0) - pending.startClientY);
      if (dist < pending.threshold) {
        return;
      }
      pendingMap.delete(pendingKey);
      const started = _beginDragOnTarget(this, pending.dragTarget, pending.startEvent, pending.startSvgPt, pending.cache, pending.pedNode);
      if (!started) return;
      // Fall through so this very move updates the newly started drag session!
    }

    const drags = _getActiveDragsMap(this);
    const dragKey = _resolveSessionKey(drags, latestEv);
    const activeSession = drags.get(dragKey) || null;
    if (activeSession) {
      e.preventDefault();
      _withSessionContext(this, activeSession, () => {
        if (activeSession.mode === 'trackball') {
          this.handleTrackballDrag(latestEv);
          return;
        }
        const svgPt = (activeSession.mode === 'generic' || activeSession.mode === 'bind-input')
          ? _clientToParentSvg(this, activeSession.target, latestEv.clientX, latestEv.clientY)
          : this.screenToSvg(latestEv.clientX, latestEv.clientY);
        const moveHandler = DRAG_MOVE_HANDLERS[activeSession.mode];
        if (typeof moveHandler === 'function') {
          moveHandler.call(this, activeSession.target, svgPt, latestEv);
        } else {
          const customDrag = _resolveDragModeHandler(this, activeSession.mode);
          if (customDrag && typeof customDrag.onMove === 'function') {
            customDrag.onMove.call(this, svgPt, latestEv, this);
          }
        }
      });
      return;
    }

    // Legacy fallback: support direct single-slot drag setup in external tests/plugins
    if (drags.size === 0 && this.isDragging && this.dragTarget) {
      e.preventDefault();
      if (this.dragMode === 'trackball') {
        this.handleTrackballDrag(e);
        return;
      }
      const svgPt = this.screenToSvg(latestEv.clientX, latestEv.clientY);
      const moveHandler = DRAG_MOVE_HANDLERS[this.dragMode];
      if (typeof moveHandler === 'function') {
        moveHandler.call(this, this.dragTarget, svgPt, latestEv);
      } else {
        const customDrag = _resolveDragModeHandler(this, this.dragMode);
        if (customDrag && typeof customDrag.onMove === 'function') {
          customDrag.onMove.call(this, svgPt, latestEv, this);
        }
      }
      return;
    }

    // Touch-Snag: sliding an active finger onto a :touch-snag draggable grabs it seamlessly
    if (
      latestEv &&
      latestEv.pointerType === 'touch' &&
      this._isControlEnabled('scrub') &&
      this.engine &&
      this.engine.scene &&
      !this._heldPointerEntries.has(pointerId)
    ) {
      const sceneCache = this._getSceneGestureCache(this.engine.scene);
      if (sceneCache.hasTouchSnag) {
        const snagPt = this.screenToSvg(latestEv.clientX, latestEv.clientY);
        const snagTarget = _findTouchPaddedTarget(this, snagPt, { onlySnag: true, pointerId, defaultPad: 14 });
        if (snagTarget) {
          _beginDragOnTarget(this, snagTarget, latestEv, snagPt, sceneCache, null);
          return;
        }
      }
    }

    // Hover states run on DOM targets without needing an SVG CTM inverse matrix multiply
    if (this.engine && this.engine.scene) {
      _updateHoverStates.call(this, e.target, this.engine.scene, latestEv);
    }

    const hoverAimNeedsPt = Boolean(
      this.engine && this.engine.scene &&
      this._getSceneGestureCache(this.engine.scene).aimable.some(ag => ag && ag.trackHover)
    );
    const xrayNeedsPt = this.isXRayActive && this._isControlEnabled('xray');
    const mediaNeedsPt = Boolean(this._mediaInputSinks && this._mediaInputSinks.size > 0 && typeof this.routeMediaInputEvent === 'function');
    let rayDue = false;
    let rayNow = 0;
    if (this.engine && typeof this.engine.updateCursorRay === 'function') {
      rayNow = performance.now();
      if (!this._lastRayCastTime || (rayNow - this._lastRayCastTime > 120)) {
        rayDue = true;
      }
    }

    // Hot-path optimization: skip expensive getScreenCTM().inverse() on idle mousemove
    if (!xrayNeedsPt && !mediaNeedsPt && !rayDue && !hoverAimNeedsPt) {
      return;
    }

    const svgPt = this.screenToSvg(latestEv.clientX, latestEv.clientY);

    if (hoverAimNeedsPt) {
      const aimList = this._getSceneGestureCache(this.engine.scene).aimable;
      for (let i = 0; i < aimList.length; i++) {
        const ag = aimList[i];
        if (!ag || !ag.trackHover || !ag.target) continue;
        const aimEl = this.stageSvg ? this.stageSvg.querySelector(ag.target) : null;
        if (!aimEl || _isNodeBlocked(this.stageSvg, aimEl)) continue;
        const hoverState = ag._hoverAimState || (ag._hoverAimState = { lastAngle: null });
        _applyAimAtPoint(this, aimEl, ag, svgPt, hoverState);
      }
    }

    if (xrayNeedsPt) {
      const pedNode = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-pedagogical]') : null;
      if (pedNode) {
        this.showXRayPopup(pedNode.getAttribute('data-pedagogical'), svgPt.x, svgPt.y, pedNode);
      } else {
        this.hideXRayPopup();
      }
    }

    if (mediaNeedsPt) {
      this.routeMediaInputEvent('pointermove', latestEv, svgPt);
    }

    if (rayDue) {
      this._lastRayCastTime = rayNow;
      this.engine.updateCursorRay(svgPt.x, svgPt.y);
    }
  }

  const DRAG_MOVE_HANDLERS = Object.assign(Object.create(null), {
    'bind-input': function (target, svgPt) { this.handleBindInputDrag(target, svgPt); },
    'generic':    function (target, svgPt) { this.handleGenericDrag(target, svgPt); },
    'rotate':     function (target, svgPt) { this.handleRotateDrag(target, svgPt); },
    'aim':        function (target, svgPt) { this.handleAimDrag(target, svgPt); }
  });

  const DRAG_END_HANDLERS = Object.assign(Object.create(null), {
    'bind-input': function (target) {
      if (target && target.style) target.style.cursor = 'grab';
      this._playNamedTone('release');
    },
    'generic': function (target, e) {
      const cfg = this._genericDragCfg;
      const axis = (cfg && cfg.axis) || target.getAttribute('data-gesture-axis') || 'xy';
      if (target && target.style) target.style.cursor = axis === 'y' ? 'ns-resize' : (axis === 'x' ? 'ew-resize' : 'grab');
      const handledDrop = _finalizeDropZone(this, target, cfg, e);
      if (!handledDrop) {
        this._playNamedTone('release');
      }
      if (this.engine && !this.engine.isPlaying && this._wasPlayingBeforeDrag) {
        this.engine.play();
      }
    },
    'aim': function (target) {
      if (target && target.style) target.style.cursor = 'crosshair';
      const st = this._activeAimState;
      const g = st && st.gesture;
      if (g && g.holdVar) {
        const rel = g.releaseVal !== undefined ? g.releaseVal : 0;
        this._writeEngineVar(g.holdVar, rel);
      }
      if (g && g.inZoneVar && g.resetZoneOnRelease === true) {
        this._writeEngineVar(g.inZoneVar, 0);
      }
      this._activeAimState = null;
      if (this.engine && typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
      this._playNamedTone('release');
    },
    'rotate': function (target) {
      if (target && target.style) target.style.cursor = 'grab';
      this._playNamedTone('release');
    },
    'trackball': function (target) {
      if (target && target !== this.stageSvg && target.style) target.style.cursor = 'grab';
      this._playNamedTone('release');
    }
  });

  function handlePointerUp(e) {
    const pointerId = _resolvePointerId(e);
    this._flushPendingTouchAudio(pointerId);

    // If pointer stayed under tap-vs-drag threshold, execute deferred :clickable batch cleanly!
    const pendingMap = _getPendingTapMap(this);
    const pendingKey = _resolveSessionKey(pendingMap, e);
    if (pendingMap.has(pendingKey)) {
      const pending = pendingMap.get(pendingKey);
      pendingMap.delete(pendingKey);
      if (e && e.pointerId !== undefined && this.stageSvg && typeof this.stageSvg.releasePointerCapture === 'function') {
        try { this.stageSvg.releasePointerCapture(e.pointerId); } catch {}
      }
      _executeClickableBatch(this, pending.gestures, pending.matchedEls, e, pending.startSvgPt, pending.scene, pending.pedNode, false, true);
      _clearActivePressVars.call(this, true);
      return;
    }

    const didResetPress = _clearActivePressVars.call(this, false);
    const didResetHold = this._releasePointerEntry(pointerId);
    const didResetChordHold = _releaseChordPointerHold(this, pointerId);
    if ((didResetHold || didResetPress || didResetChordHold) && this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
    if (e && e.pointerId !== undefined && this.stageSvg && typeof this.stageSvg.releasePointerCapture === 'function') {
      try { this.stageSvg.releasePointerCapture(e.pointerId); } catch {}
    }

    if (this.isDrawing) {
      this.isDrawing = false;
      this.endInkStroke();
    }

    const drags = _getActiveDragsMap(this);
    const dragKey = _resolveSessionKey(drags, e);
    if (drags.has(dragKey)) {
      const session = drags.get(dragKey);
      drags.delete(dragKey);
      _withSessionContext(this, session, () => {
        const endHandler = DRAG_END_HANDLERS[session.mode];
        if (typeof endHandler === 'function') {
          endHandler.call(this, session.target, e);
        } else {
          const customDrag = _resolveDragModeHandler(this, session.mode);
          if (customDrag && typeof customDrag.onEnd === 'function') {
            customDrag.onEnd.call(this, e, this);
          }
        }
      });
      _syncPrimaryDragMirror(this);
    } else if (drags.size === 0 && this.isDragging && this.dragTarget) {
      const endHandler = DRAG_END_HANDLERS[this.dragMode];
      if (typeof endHandler === 'function') {
        endHandler.call(this, this.dragTarget, e);
      } else {
        const customDrag = _resolveDragModeHandler(this, this.dragMode);
        if (customDrag && typeof customDrag.onEnd === 'function') {
          customDrag.onEnd.call(this, e, this);
        }
      }

      this.isDragging = false;
      this.dragTarget = null;
      this.dragMode = null;
      this._genericDragCfg = null;
      this._wasPlayingBeforeDrag = false;
    }

    if (this._mediaInputSinks && this._mediaInputSinks.size > 0 && typeof this.routeMediaInputEvent === 'function') {
      const upPt = e && typeof e.clientX === 'number' ? this.screenToSvg(e.clientX, e.clientY) : null;
      this.routeMediaInputEvent('pointerup', e, upPt);
    }
  }

  function handlePointerCancel(e) {
    const pointerId = _resolvePointerId(e);
    if (this._pendingTouchAudio) {
      if (e && e.pointerId !== undefined) this._pendingTouchAudio.delete(e.pointerId);
      else this._pendingTouchAudio.clear();
    }
    const pendingMap = _getPendingTapMap(this);
    const pendingKey = _resolveSessionKey(pendingMap, e);
    if (pendingMap.has(pendingKey)) {
      pendingMap.delete(pendingKey);
    }
    const drags = _getActiveDragsMap(this);
    const dragKey = _resolveSessionKey(drags, e);
    if (drags.has(dragKey)) {
      const session = drags.get(dragKey);
      if (session && session.cancelRollback) {
        drags.delete(dragKey);
        _rollbackDragSession(this, dragKey, session);
        _syncPrimaryDragMirror(this);
      }
    }
    const didClearHover = _clearActiveHoverVars.call(this, false);
    this._releaseAllHeldInputs(true);
    if (typeof this.routeMediaInputEvent === 'function') {
      this.routeMediaInputEvent('pointercancel', e);
    }
    this.handlePointerUp(e);
    if (didClearHover && this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
  }

  function handleWheel(e) {
    if (this.isPenActive && this._isControlEnabled('whiteboard')) return;
    if (typeof this.routeMediaInputEvent === 'function') {
      this.routeMediaInputEvent('wheel', e);
    }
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

  function _buildGenericDragCfg(host, target) {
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
    const dropZoneSpec = _findDropZoneGestureForEl(host, target);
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
      : _buildGenericDragCfg(this, target);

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
      target.setAttribute('transform', `translate(${targetTx.toFixed(1)}, ${targetTy.toFixed(1)})`);
    }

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
          const lbl = _getControlLabel(target, varName);
          this.announceLive(`${lbl}: ${finalVal}${unit ? ' ' + unit : ''}`);
        }
      }
    }

    if (this.engine && Array.isArray(this.engine.activeBindings)) {
      for (let i = 0; i < this.engine.activeBindings.length; i++) {
        const b = this.engine.activeBindings[i];
        if (b && b.node === target) b.lastVal = undefined;
      }
    }

    if (cfg.dropZoneSpec) {
      cfg.lastSvgPt = svgPt;
      _updateDropZoneHover(this, target, cfg, svgPt);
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
    target.setAttribute('transform', `rotate(${roundedDeg.toFixed(1)} ${cx} ${cy})`);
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
      target.setAttribute('transform', `translate(0, ${clampedY.toFixed(1)})`);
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
      target.setAttribute('transform', `rotate(${angleDeg.toFixed(1)} ${center.x} ${center.y})`);
    } else {
      const minX = Math.min(tMin, tMax);
      const maxX = Math.max(tMin, tMax);
      const clampedX = Math.max(minX, Math.min(maxX, svgPt.x - offX));
      ratio = (clampedX - tMin) / ((tMax - tMin) || 1);
      target.setAttribute('transform', `translate(${clampedX.toFixed(1)}, 0)`);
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
        this.announceLive(`${_getControlLabel(target, binding.var)}: ${val}`);
      }
    }
  }

  // =========================================================================
  // Accessible Keyboard Dragging, Slider Control & GrabDragInteraction
  // =========================================================================

  function _applySliderValueToTarget(host, target, cfg, nextVal) {
    const clamped = Math.max(cfg.vMin, Math.min(cfg.vMax, nextVal));
    const rounded = Number(clamped.toFixed(cfg.decimals));
    const spanVal = (cfg.vMax - cfg.vMin) || 1;
    let ratio = Math.max(0, Math.min(1, (rounded - cfg.vMin) / spanVal));
    const physRatio = cfg.isInverted ? (1 - ratio) : ratio;

    if (!cfg.isRelative) {
      let curTx = 0;
      let curTy = 0;
      const tr = typeof target.getAttribute === 'function' ? (target.getAttribute('transform') || '') : '';
      const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
      if (tm) {
        curTx = parseFloat(tm[1]) || 0;
        curTy = tm[2] ? (parseFloat(tm[2]) || 0) : 0;
      }
      let initX = 0;
      let initY = 0;
      try {
        const b = target.getBBox();
        initX = b.x;
        initY = b.y;
      } catch {
        initX = parseFloat(target.getAttribute('x') || target.getAttribute('cx') || '0') || 0;
        initY = parseFloat(target.getAttribute('y') || target.getAttribute('cy') || '0') || 0;
      }
      if (cfg.axis === 'y' && cfg.hasBoundsY) {
        const targetCoord = cfg.minY + physRatio * (cfg.maxY - cfg.minY);
        const useAbsY = curTy === 0 && cfg.minY >= 0 && initY >= cfg.minY - 20;
        curTy = useAbsY ? (targetCoord - initY) : targetCoord;
      } else if (cfg.axis === 'x' && cfg.hasBoundsX) {
        const targetCoord = cfg.minX + physRatio * (cfg.maxX - cfg.minX);
        const useAbsX = curTx === 0 && cfg.minX >= 0 && initX >= cfg.minX - 20;
        curTx = useAbsX ? (targetCoord - initX) : targetCoord;
      }
      target.setAttribute('transform', `translate(${curTx.toFixed(1)}, ${curTy.toFixed(1)})`);
    }

    if (cfg.varName) {
      host._writeEngineVar(cfg.varName, rounded);
    }
    if (typeof target.setAttribute === 'function') {
      target.setAttribute('aria-valuenow', String(rounded));
    }
    if (host.engine && Array.isArray(host.engine.activeBindings)) {
      for (let i = 0; i < host.engine.activeBindings.length; i++) {
        const b = host.engine.activeBindings[i];
        if (b && b.node === target) b.lastVal = undefined;
      }
    }
    if (cfg.isSeek && host.engine && typeof host.engine.seek === 'function') {
      host.engine.seek(ratio);
    } else if (host.engine && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return { val: rounded, ratio };
  }

  function _handleFocusedDraggableKey(host, focusedEl, e, scene) {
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

    // 1. Legacy [data-bind-input] Slider Keyboard Control
    if (isBindInput && (isArrow || isPage || isHomeEnd)) {
      const binding = host.engine.activeBindInputs.find(b => b.node === focusedEl || b.target === '#' + focusedEl.id || (focusedEl.id && b.target === focusedEl.id));
      if (!binding) return false;
      const span = (binding.max - binding.min) || 100;
      const baseStep = typeof binding.step === 'number' && binding.step > 0 ? binding.step : (span / 20);
      const step = e.shiftKey ? (baseStep * 0.2) : (isPage ? baseStep * 5 : baseStep);
      const cur = (host.engine.vars && typeof host.engine.vars[binding.var] === 'number') ? host.engine.vars[binding.var] : binding.min;
      let next = cur;
      if (code === 'Home' || key === 'Home') next = binding.min;
      else if (code === 'End' || key === 'End') next = binding.max;
      else if (code === 'ArrowRight' || code === 'ArrowUp' || code === 'PageUp' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageUp') next = cur + step;
      else next = cur - step;

      const clamped = Number(Math.max(binding.min, Math.min(binding.max, next)).toFixed(2));
      const ratio = Math.max(0, Math.min(1, (clamped - binding.min) / span));
      const axis = binding.axis || 'x';
      const tMin = binding.trackMin !== undefined ? binding.trackMin : (axis === 'y' ? 320 : 60);
      const tMax = binding.trackMax !== undefined ? binding.trackMax : (axis === 'y' ? 80 : 440);
      const pos = tMin + ratio * (tMax - tMin);
      if (axis === 'y') focusedEl.setAttribute('transform', `translate(0, ${pos.toFixed(1)})`);
      else if (axis === 'rotary') focusedEl.setAttribute('transform', `rotate(${(-135 + ratio * 270).toFixed(1)} ${binding.originX || 0} ${binding.originY || 0})`);
      else focusedEl.setAttribute('transform', `translate(${pos.toFixed(1)}, 0)`);
      host.engine.setVar(binding.var, clamped);
      focusedEl.setAttribute('aria-valuenow', String(clamped));
      if (typeof host.engine.applyBindings === 'function') host.engine.applyBindings(host.engine.progress || 0, 0, false);
      const hitBound = (clamped <= binding.min || clamped >= binding.max);
      if (typeof host.playValueTone === 'function') {
        host.playValueTone(ratio, focusedEl.getAttribute('data-gesture-tone-range') || '261.63,523.25', hitBound);
      }
      if (typeof host.announceLive === 'function') {
        host.announceLive(`${_getControlLabel(focusedEl, binding.var)}: ${clamped}`);
      }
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
      else if (code === 'ArrowRight' || code === 'ArrowUp' || code === 'PageUp' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageUp') next = (cur + step) % 360;
      else next = ((cur - step) % 360 + 360) % 360;
      const rounded = parseFloat(next.toFixed(1));
      focusedEl.setAttribute('transform', `rotate(${rounded.toFixed(1)} ${cx} ${cy})`);
      if (varName) host._writeEngineVar(varName, rounded);
      focusedEl.setAttribute('aria-valuenow', String(rounded));
      if (host.engine && typeof host.engine.applyBindings === 'function') host.engine.applyBindings(host.engine.progress || 0, 0, false);
      if (typeof host.playValueTone === 'function') {
        host.playValueTone(rounded / 360, focusedEl.getAttribute('data-gesture-tone-range') || '261.63,523.25', false);
      }
      if (typeof host.announceLive === 'function') {
        const unit = focusedEl.getAttribute('data-unit') || 'degrees';
        host.announceLive(`${_getControlLabel(focusedEl, varName)}: ${rounded} ${unit}`);
      }
      return true;
    }

    // 3. Generic Draggable: 1D Slider vs 2D GrabDragInteraction
    if (dragKind === 'generic') {
      const cfg = _buildGenericDragCfg(host, focusedEl);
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
        let next = cur;
        if (code === 'Home' || key === 'Home') next = cfg.vMin;
        else if (code === 'End' || key === 'End') next = cfg.vMax;
        else {
          const posDir = (code === 'ArrowRight' || code === 'ArrowUp' || code === 'PageUp' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageUp');
          next = cur + (posDir ? step : -step);
        }
        const res = _applySliderValueToTarget(host, focusedEl, cfg, next);
        const hitBound = (res.val <= cfg.vMin || res.val >= cfg.vMax);
        if (typeof host.playValueTone === 'function') {
          host.playValueTone(res.ratio, cfg.toneRange || '261.63,523.25', hitBound);
        }
        if (cfg.announceEnabled && typeof host.announceLive === 'function') {
          host.announceLive(`${_getControlLabel(focusedEl, cfg.varName)}: ${res.val}${cfg.unit ? ' ' + cfg.unit : ''}`);
        }
        return true;
      }

      // 2D Draggable / :drop-zone GrabDragInteraction (Space/Enter to grab/drop, Arrows to move, Escape to cancel)
      const isGrabbed = Boolean(host._activeKeyboardGrab && host._activeKeyboardGrab.target === focusedEl);
      if (isActivate) {
        if (e.repeat) return true;
        if (!isGrabbed) {
          const tr = focusedEl.getAttribute('transform') || '';
          const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
          const initTx = tm ? (parseFloat(tm[1]) || 0) : 0;
          const initTy = tm && tm[2] ? (parseFloat(tm[2]) || 0) : 0;
          let initX = 0;
          let initY = 0;
          try {
            const b = focusedEl.getBBox();
            initX = b.x;
            initY = b.y;
          } catch {
            initX = parseFloat(focusedEl.getAttribute('x') || focusedEl.getAttribute('cx') || '0') || 0;
            initY = parseFloat(focusedEl.getAttribute('y') || focusedEl.getAttribute('cy') || '0') || 0;
          }
          if (cfg.dropZoneSpec && cfg.dropZoneSpec.bringToFront === true && focusedEl.parentNode && typeof focusedEl.parentNode.appendChild === 'function') {
            focusedEl.parentNode.appendChild(focusedEl);
          }
          host._activeKeyboardGrab = {
            target: focusedEl,
            cfg,
            curTx: initTx,
            curTy: initTy,
            initX,
            initY,
            targetInitial: {
              transform: tr,
              initTx,
              initTy,
              x: initX,
              y: initY,
              initVarVal: (cfg.varName && host.engine && host.engine.vars) ? host.engine.vars[cfg.varName] : undefined
            },
            rollbackSnap: _captureRollbackSnapshot(host, focusedEl, [cfg.varName, cfg.varX, cfg.varY])
          };
          focusedEl.setAttribute('aria-grabbed', 'true');
          if (focusedEl.classList) focusedEl.classList.add('ast-keyboard-grabbed');
          host._playNamedTone('grab');
          if (typeof host.announceLive === 'function') {
            host.announceLive(`Grabbed ${_getControlLabel(focusedEl)}. Use arrow keys to move, Space to drop, Escape to cancel.`, { immediate: true });
          }
          return true;
        }
        // Drop active keyboard grab
        const grab = host._activeKeyboardGrab;
        host._activeKeyboardGrab = null;
        focusedEl.setAttribute('aria-grabbed', 'false');
        if (focusedEl.classList) focusedEl.classList.remove('ast-keyboard-grabbed');
        const prevTargetInit = host.targetInitial;
        host.targetInitial = grab.targetInitial;
        let handledDrop = false;
        try {
          const box = _getElementSvgBoxCenter(focusedEl);
          grab.cfg.lastSvgPt = box ? { x: box.cx, y: box.cy } : null;
          handledDrop = _finalizeDropZone(host, focusedEl, grab.cfg, null);
        } finally {
          host.targetInitial = prevTargetInit;
        }
        if (!handledDrop) {
          host._playNamedTone('release');
        }
        if (typeof host.announceLive === 'function') {
          host.announceLive(`Dropped ${_getControlLabel(focusedEl)}`, { immediate: true });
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

        const tr = focusedEl.getAttribute('transform') || '';
        const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
        let nextTx = (grab ? grab.curTx : (tm ? (parseFloat(tm[1]) || 0) : 0)) + (activeCfg.axis !== 'y' ? dx : 0);
        let nextTy = (grab ? grab.curTy : (tm && tm[2] ? (parseFloat(tm[2]) || 0) : 0)) + (activeCfg.axis !== 'x' ? dy : 0);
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
        focusedEl.setAttribute('transform', `translate(${nextTx.toFixed(1)}, ${nextTy.toFixed(1)})`);
        if (activeCfg.varX && activeCfg.axis !== 'y') host._writeEngineVar(activeCfg.varX, Math.round(effectiveX));
        if (activeCfg.varY && activeCfg.axis !== 'x') host._writeEngineVar(activeCfg.varY, Math.round(effectiveY));

        if (activeCfg.dropZoneSpec) {
          const box = _getElementSvgBoxCenter(focusedEl);
          const pt = box ? { x: box.cx, y: box.cy } : { x: effectiveX, y: effectiveY };
          activeCfg.lastSvgPt = pt;
          const prevZone = activeCfg.lastHoveredZoneEl;
          _updateDropZoneHover(host, focusedEl, activeCfg, pt);
          if (activeCfg.lastHoveredZoneEl && activeCfg.lastHoveredZoneEl !== prevZone && typeof host.announceLive === 'function') {
            const zLbl = _getControlLabel(activeCfg.lastHoveredZoneEl, activeCfg.lastHoveredZoneEl.getAttribute('data-zone') || 'drop zone');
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

  function _findAimGestureForEl(host, targetEl, cache) {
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

  function _startAimSession(host, aimEl, aimGesture, svgPt) {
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
    _applyAimAtPoint(host, aimEl, aimGesture, svgPt, state);
    return state;
  }

  function _applyAimAtPoint(host, targetEl, g, svgPt, state) {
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
      // Signed range normalization [-180, 180]
      while (angleDeg > 180) angleDeg -= 360;
      while (angleDeg < -180) angleDeg += 360;
    } else {
      angleDeg = ((angleDeg % 360) + 360) % 360;
    }
    if (hasMin && angleDeg < g.min) angleDeg = g.min;
    if (hasMax && angleDeg > g.max) angleDeg = g.max;

    const roundedAngle = parseFloat(angleDeg.toFixed(1));
    if (!g || g.noTransform !== true) {
      targetEl.setAttribute('transform', `rotate(${roundedAngle.toFixed(1)} ${cx} ${cy})`);
      if (host.engine && Array.isArray(host.engine.activeBindings)) {
        for (let i = 0; i < host.engine.activeBindings.length; i++) {
          const b = host.engine.activeBindings[i];
          if (b && b.node === targetEl) b.lastVal = undefined;
        }
      }
    }

    const angleVar = (g && (g.angleVar || g.var)) || (typeof targetEl.getAttribute === 'function' ? targetEl.getAttribute('data-gesture-var') : null);
    if (angleVar) {
      host._writeEngineVar(angleVar, roundedAngle);
    }
    if (g && g.distVar) {
      host._writeEngineVar(g.distVar, Math.round(dist));
    }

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
    const g = (st && st.gesture) || (typeof this._getSceneGestureCache === 'function' ? _findAimGestureForEl(this, target, this._getSceneGestureCache(this.engine && this.engine.scene)) : null);
    _applyAimAtPoint(this, target, g, svgPt, st);
  }

  function _findDropZoneGestureForEl(host, targetEl) {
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

  function _getElementSvgBoxCenter(el) {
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
    const tr = typeof el.getAttribute === 'function' ? (el.getAttribute('transform') || '') : '';
    const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
    const tx = tm ? (parseFloat(tm[1]) || 0) : 0;
    const ty = tm && tm[2] ? (parseFloat(tm[2]) || 0) : 0;
    return {
      x: bx + tx,
      y: by + ty,
      width: bw,
      height: bh,
      cx: bx + tx + bw * 0.5,
      cy: by + ty + bh * 0.5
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

    const draggedBox = _getElementSvgBoxCenter(targetEl);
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
      const zb = _getElementSvgBoxCenter(zEl);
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

  function _updateDropZoneHover(host, targetEl, cfg, svgPt) {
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

  function _finalizeDropZone(host, targetEl, cfg, e) {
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
        const curBox = _getElementSvgBoxCenter(targetEl);
        if (curBox) {
          const tr = typeof targetEl.getAttribute === 'function' ? (targetEl.getAttribute('transform') || '') : '';
          const tm = /translate\(\s*([\d.-]+)(?:[\s,]+([\d.-]+))?\s*\)/i.exec(tr);
          const curTx = tm ? (parseFloat(tm[1]) || 0) : 0;
          const curTy = tm && tm[2] ? (parseFloat(tm[2]) || 0) : 0;
          const snapTx = curTx + (match.cx - curBox.cx);
          const snapTy = curTy + (match.cy - curBox.cy);
          targetEl.setAttribute('transform', `translate(${snapTx.toFixed(1)}, ${snapTy.toFixed(1)})`);
          if (cfg.varX) host._writeEngineVar(cfg.varX, Math.round(match.cx));
          if (cfg.varY) host._writeEngineVar(cfg.varY, Math.round(match.cy));
        }
      }
      if (spec.dropVar) {
        const dropValue = spec.dropVal !== undefined ? spec.dropVal : match.zoneValue;
        host._writeEngineVar(spec.dropVar, dropValue);
      }
      const wasPlaced = typeof targetEl.getAttribute === 'function' && targetEl.getAttribute('data-ast-placed') === '1';
      if (typeof targetEl.setAttribute === 'function') {
        targetEl.setAttribute('data-ast-placed', '1');
      }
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
        targetEl.setAttribute('transform', host.targetInitial.transform || `translate(${(host.targetInitial.initTx || 0).toFixed(1)}, ${(host.targetInitial.initTy || 0).toFixed(1)})`);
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

  const ASTGesturesInput = {
    _handleCheckpointModalKeys,
    _executeUniversalKeyRule,
    _applyAimAtPoint,
    _updateDropZoneHover,
    _finalizeDropZone,
    cancelActiveDrag,
    handleKeyDown,
    handleKeyUp,
    handleWindowBlur,
    handlePointerLeave,
    handleContextMenu,
    screenToSvg,
    enhanceSceneInteractivity,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleWheel,
    handleTrackballDrag,
    handleGenericDrag,
    handleRotateDrag,
    handleAimDrag,
    handleBindInputDrag
  };

  global.ASTGesturesInput = ASTGesturesInput;
  if (typeof window !== 'undefined') window.ASTGesturesInput = ASTGesturesInput;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesInput;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
