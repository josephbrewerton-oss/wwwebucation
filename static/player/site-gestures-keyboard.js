/**
 * static/player/site-gestures-keyboard.js
 *
 * St Joseph's Educational Media Suite - Keyboard, Switch & TV-Remote Navigation VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency UMD/IIFE peer module for ASTDirectGestureSubsystem.
 * Provides Priority 1/2/3 keyboard & switch navigation, checkpoint modal hotkeys,
 * TV-remote D-pad normalization, universal key action routing, and window blur cleanup.
 * Loaded strictly before site-gestures-input.js and site-gestures.js.
 */

(function (global) {
  'use strict';

  function _getInputHelpers(helpers) {
    if (helpers) return helpers;
    const inp = global.ASTGesturesInput || (typeof window !== 'undefined' ? window.ASTGesturesInput : null);
    return (inp && inp._helpers) ? inp._helpers : {};
  }

  function _resolveGlobalCustomActions(ctx) {
    if (ctx && ctx.constructor && ctx.constructor._customActions) {
      return ctx.constructor._customActions;
    }
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : undefined);
    return ctor && ctor._customActions ? ctor._customActions : null;
  }

  // =========================================================================
  // Priority 1, 2 & 3 Keyboard & Switch Navigation Helpers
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
  // TV Remote Normalization & Keyboard Lifecycle Handlers
  // =========================================================================

  const TV_REMOTE_KEY_MAP = Object.assign(Object.create(null), {
    DPadUp: { key: 'ArrowUp', code: 'ArrowUp' },
    Up: { key: 'ArrowUp', code: 'ArrowUp' },
    DPadDown: { key: 'ArrowDown', code: 'ArrowDown' },
    Down: { key: 'ArrowDown', code: 'ArrowDown' },
    DPadLeft: { key: 'ArrowLeft', code: 'ArrowLeft' },
    Left: { key: 'ArrowLeft', code: 'ArrowLeft' },
    DPadRight: { key: 'ArrowRight', code: 'ArrowRight' },
    Right: { key: 'ArrowRight', code: 'ArrowRight' },
    Select: { key: 'Enter', code: 'Enter' },
    DPadCenter: { key: 'Enter', code: 'Enter' },
    Ok: { key: 'Enter', code: 'Enter' },
    MediaPlayPause: { key: ' ', code: 'Space' },
    GoBack: { key: 'Escape', code: 'Escape' },
    BrowserBack: { key: 'Escape', code: 'Escape' },
  });

  const TV_REMOTE_KEYCODE_MAP = Object.assign(Object.create(null), {
    19: { key: 'ArrowUp', code: 'ArrowUp' },
    20: { key: 'ArrowDown', code: 'ArrowDown' },
    21: { key: 'ArrowLeft', code: 'ArrowLeft' },
    22: { key: 'ArrowRight', code: 'ArrowRight' },
    23: { key: 'Enter', code: 'Enter' },
    179: { key: ' ', code: 'Space' },
  });

  function _normalizeTvRemoteEvent(e) {
    if (!e) return e;
    const mapped =
      (e.key && TV_REMOTE_KEY_MAP[e.key]) ||
      (e.code && TV_REMOTE_KEY_MAP[e.code]) ||
      ((!e.key || e.key === 'Unidentified') && typeof e.keyCode === 'number' ? TV_REMOTE_KEYCODE_MAP[e.keyCode] : null);
    if (!mapped) return e;
    return {
      key: mapped.key,
      code: mapped.code,
      keyCode: e.keyCode,
      target: e.target,
      repeat: Boolean(e.repeat),
      ctrlKey: Boolean(e.ctrlKey),
      metaKey: Boolean(e.metaKey),
      altKey: Boolean(e.altKey),
      shiftKey: Boolean(e.shiftKey),
      preventDefault: () => { if (typeof e.preventDefault === 'function') e.preventDefault(); },
      stopPropagation: () => { if (typeof e.stopPropagation === 'function') e.stopPropagation(); },
      stopImmediatePropagation: () => { if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation(); },
    };
  }

  function handleKeyDown(e, helpers) {
    const h = _getInputHelpers(helpers);
    if (_isEditableEventTarget(e && e.target)) {
      return;
    }
    e = _normalizeTvRemoteEvent(e);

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
    const activeDragsSize = typeof h._getActiveDragsMap === 'function' ? h._getActiveDragsMap(this).size : 0;
    const pendingTapSize = typeof h._getPendingTapMap === 'function' ? h._getPendingTapMap(this).size : 0;
    if ((e.code === 'Escape' || e.key === 'Escape') && (this._activeKeyboardGrab || activeDragsSize > 0 || pendingTapSize > 0 || hasActiveCompound)) {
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
      if (preCache && preCache.chords && preCache.chords.length > 0 && typeof h._handleChordKeyDown === 'function') {
        if (h._handleChordKeyDown(this, e, preScene, preCache)) {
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

    // Yield to open Developer Studio / Inspector / Visual Stage overlays so Escape and editor actions aren't captured by background VMs
    if (typeof document !== 'undefined') {
      if (document.body && document.body.classList && document.body.classList.contains('visual-stage-active')) {
        return;
      }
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

    // Priority 1.8: Focused Pure-SVG Declarative Text-Box Input
    const tb = this._activeTextBox;
    if (tb) {
      if (tb.scene && tb.scene !== scene) {
        this._activeTextBox = null;
      } else if (e.key === 'Escape' || e.key === 'Enter') {
        this._activeTextBox = null;
        if (tb.focusVar in this.engine.vars) this._writeEngineVar(tb.focusVar, 0);
        if (typeof this.engine.applyBindings === 'function') this.engine.applyBindings(this.engine.progress || 0, 0, false);
        if (e.preventDefault) e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        return;
      } else if (!(this.gesturePolicy && this.gesturePolicy.readOnly === true)) {
        const tbH = (typeof globalThis !== 'undefined' && globalThis.ASTTextBoxHelper) || (typeof window !== 'undefined' && window.ASTTextBoxHelper);
        const next = tbH && tbH.applyKeyInput ? tbH.applyKeyInput(tb, e.key, this.engine.vars[tb.varName]) : null;
        if (next !== null) {
          this._writeEngineVar(tb.varName, next);
          if (typeof this.engine.applyBindings === 'function') this.engine.applyBindings(this.engine.progress || 0, 0, false);
          if (e.preventDefault) e.preventDefault();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          return;
        }
      }
    }

    // Priority 2: Cartridge Explicit (:sequence / :key) Rules (O(1) indexed per mounted scene)
    const cache = this._getSceneGestureCache(scene);
    if (!e.repeat && cache.sequences && cache.sequences.length > 0 && typeof h._handleSequenceInput === 'function') {
      if (h._handleSequenceInput(this, 'key', null, e, null, scene, cache)) {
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
        if (typeof h._gestureNeedsHoldLoop === 'function' && h._gestureNeedsHoldLoop(g)) {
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
            if (typeof h._gestureNeedsHoldLoop === 'function' && h._gestureNeedsHoldLoop(g)) {
              if (!this._heldKeyMeta) this._heldKeyMeta = new Map();
              this._heldKeyMeta.set(g, {
                elapsedMs: 0,
                repeatAccMs: typeof h._initialRepeatAccMs === 'function' ? h._initialRepeatAccMs(g) : 0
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
      const inStage = Boolean(focusedEl && (!this.stageSvg || (typeof h._isDescendantOf === 'function' && h._isDescendantOf(this.stageSvg, focusedEl))));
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
          const hitEl = typeof h._matchGestureTarget === 'function' ? h._matchGestureTarget(focusedEl, g) : null;
          if (!hitEl || (typeof h._isNodeBlocked === 'function' && h._isNodeBlocked(this.stageSvg, hitEl))) continue;
          if (typeof this._evalGestureGuard === 'function' && !this._evalGestureGuard(g, hitEl)) continue;
          matchedG.push(g);
          matchedE.push(hitEl);
        }
        if (typeof h._pruneOverlappingMatches === 'function') h._pruneOverlappingMatches(matchedG, matchedE);
        if (matchedG.length > 0) {
          e.preventDefault();
          if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
          }
          let needsHoldLoop = false;
          for (let i = 0; i < matchedG.length; i++) {
            if (typeof h._gestureNeedsHoldLoop === 'function' && h._gestureNeedsHoldLoop(matchedG[i])) needsHoldLoop = true;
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
              if (typeof h._syncStateButtonAria === 'function') h._syncStateButtonAria(this, g, matchedE[i]);
            }
            if (needsHoldLoop && typeof h._createHeldEntry === 'function') {
              const kbdId = 'kbd:' + (e.code || e.key);
              const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
              this._heldPointerEntries.set(kbdId, h._createHeldEntry(matchedG, matchedE, now));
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
      const inStage = Boolean(focusedDragEl && (!this.stageSvg || (typeof h._isDescendantOf === 'function' && h._isDescendantOf(this.stageSvg, focusedDragEl))));
      if (inStage && typeof h._handleFocusedDraggableKey === 'function' && h._handleFocusedDraggableKey(this, focusedDragEl, e, scene)) {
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

  function handleKeyUp(e, helpers) {
    const h = _getInputHelpers(helpers);
    e = _normalizeTvRemoteEvent(e);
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
      if (this._activePressVars && this._activePressVars.size > 0 && typeof h._clearActivePressVars === 'function') {
        if (h._clearActivePressVars.call(this, false)) kbdBtnReset = true;
      }
      if (e.code && this._releasePointerEntry('kbd:' + e.code)) kbdBtnReset = true;
      if (e.key && this._releasePointerEntry('kbd:' + e.key)) kbdBtnReset = true;
      if (kbdBtnReset && this.engine && typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
    }

    if (this.engine && typeof this.engine.setKeyBindingState === 'function') {
      this.engine.setKeyBindingState(e.code, e.key, false);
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

  function handleWindowBlur(helpers) {
    const h = _getInputHelpers(helpers);
    if (typeof h._clearActiveHoverVars === 'function') h._clearActiveHoverVars.call(this, false);
    if (typeof h._clearActivePressVars === 'function') h._clearActivePressVars.call(this, false);
    if (this._activeKeyboardGrab) {
      this.cancelActiveDrag(null);
    }
    const pending = typeof h._getPendingTapMap === 'function' ? h._getPendingTapMap(this) : null;
    if (pending && pending.size > 0) pending.clear();
    this._releaseAllHeldInputs(true);
    if (this.engine && typeof this.engine.clearKeyBindingsState === 'function') {
      this.engine.clearKeyBindingsState();
    }
    if (typeof this.routeMediaInputEvent === 'function') {
      this.routeMediaInputEvent('blur', null);
    }
  }

  const ASTGesturesKeyboard = {
    _handleCheckpointModalKeys,
    _collectMatchingKeys,
    _findUniversalKeyRule,
    _applyPrimaryVarAction,
    _executeUniversalKeyRule,
    _isEditableEventTarget,
    _normalizeTvRemoteEvent,
    handleKeyDown,
    handleKeyUp,
    handleWindowBlur
  };

  global.ASTGesturesKeyboard = ASTGesturesKeyboard;
  if (typeof window !== 'undefined') window.ASTGesturesKeyboard = ASTGesturesKeyboard;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesKeyboard;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
