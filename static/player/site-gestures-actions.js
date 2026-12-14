/**
 * static/player/site-gestures-actions.js
 *
 * St Joseph's Educational Media Suite - Declarative Action Engine, Hold Loop & Sonification
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency UMD/IIFE peer module for ASTDirectGestureSubsystem.
 * Provides zero-JS declarative action execution (:action "step-slide", "goto-slide",
 * hypervisor-gated SITE_DIRECTIVE bridge), continuous press/hold RAF kinematics,
 * variable/bound resolution, procedural WebAudio sonification, and Android/PWA
 * touch-activation audio/TTS flushing.
 * Loaded strictly before site-gestures.js.
 */

(function (global) {
  'use strict';

  function _getGesturesProfile() {
    return global.ASTGesturesProfile || (typeof window !== 'undefined' ? window.ASTGesturesProfile : undefined);
  }

  function _resolveGlobalCustomActions(ctx) {
    if (ctx && ctx.constructor && ctx.constructor._customActions) {
      return ctx.constructor._customActions;
    }
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : undefined);
    return ctor && ctor._customActions ? ctor._customActions : null;
  }

  function _resolveVarBounds(scene, g, varName) {
    const vMeta = scene && scene.vars && scene.vars[varName];
    const min = typeof g.min === 'number' ? g.min : (vMeta && typeof vMeta.min === 'number' ? vMeta.min : -Infinity);
    const max = typeof g.max === 'number' ? g.max : (vMeta && typeof vMeta.max === 'number' ? vMeta.max : Infinity);
    return { min, max };
  }

  function _resolveHoldReleaseValue(scene, g, holdVarName) {
    if (g && g.releaseVal !== undefined) return g.releaseVal;
    const vMeta = scene && scene.vars && scene.vars[holdVarName];
    if (vMeta && typeof vMeta === 'object' && vMeta.defaultValue !== undefined) {
      return vMeta.defaultValue;
    }
    const cur = this.engine && this.engine.vars ? this.engine.vars[holdVarName] : undefined;
    return typeof cur === 'boolean' ? false : 0;
  }

  function _writeEngineVar(varName, value) {
    if (!this.engine || !varName) return;
    if (typeof this.engine.setVar === 'function') {
      this.engine.setVar(varName, value);
    } else if (this.engine.vars) {
      this.engine.vars[varName] = value;
    }
  }

  function _speakGestureText(rawText, opts = {}) {
    if (!this._isControlEnabled('audio')) return;
    if (!rawText || !this.engine) return;
    const text = String(rawText).trim();
    if (!text) return;
    // If a pupil taps an interactive word tile or Sound Out button while a Slide / decodable book
    // is auto-playing, pause auto-play so the page never turns out from under their finger.
    const isSlide = Boolean(
      this.engine && (
        this.engine._isSlideScene ||
        (this.engine.scene && (this.engine.scene.type === 'Slide' || this.engine.scene.cartridgeType === 'Slide'))
      )
    );
    if (isSlide && this.engine.isPlaying && typeof this.engine.pause === 'function') {
      this.engine.pause();
    }
    const speakOpts = Object.assign({ immediate: true, interactive: true }, opts || {});
    if (typeof this.engine.speak === 'function') {
      this.engine.speak(text, speakOpts);
    } else if (typeof this.engine.speakText === 'function') {
      this.engine.speakText(text, speakOpts);
    }
  }

  function _playNamedTone(eventName) {
    const _p = _getGesturesProfile();
    const defaultTones = _p && _p.DEFAULT_TONES ? _p.DEFAULT_TONES : {};
    const t = (this.playerProfile && this.playerProfile.tones && this.playerProfile.tones[eventName]) || defaultTones[eventName];
    if (t) {
      this.playAudioTone(t.freq, t.wave, t.duration, t.gain);
    }
  }

  function playAudioTone(frequency = 440, type = 'sine', duration = 0.1, gainVal = 0.15) {
    if (
      !this._isControlEnabled('audio') ||
      !this.sonificationEnabled ||
      (this.engine && (this.engine.muted || this.engine.volume === 0))
    ) {
      return;
    }
    const volScale = this.engine && typeof this.engine.volume === 'number' && Number.isFinite(this.engine.volume)
      ? Math.max(0, Math.min(1.0, this.engine.volume))
      : 1.0;
    const scaledGain = Math.max(0.002, Math.min(0.6, (Number(gainVal) || 0.15) * volScale));
    const scheduleTone = (ctx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(scaledGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    };
    try {
      if (this.engine && this.engine.audioSynth && typeof this.engine.audioSynth.withRunningContext === 'function') {
        this.engine.audioSynth.unlock();
        this.engine.audioSynth.withRunningContext(scheduleTone);
        return;
      }
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        const shared = typeof window !== 'undefined' ? window.__astSharedAudioCtx : null;
        if (shared && shared.state !== 'closed') {
          this.audioCtx = shared;
        } else if (typeof window !== 'undefined') {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (AudioContextClass) {
            this.audioCtx = new AudioContextClass();
            window.__astSharedAudioCtx = this.audioCtx;
          }
        }
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'running') {
        scheduleTone(this.audioCtx);
      } else if (this.audioCtx.state === 'suspended' || this.audioCtx.state === 'interrupted') {
        const ctx = this.audioCtx;
        ctx.resume().then(() => {
          if (ctx.state === 'running') scheduleTone(ctx);
        }).catch(() => {});
      }
    } catch {}
  }

  function _playToneSpec(toneSpec) {
    if (!toneSpec || typeof this.playAudioTone !== 'function') return;
    const freqs = String(toneSpec).split(',');
    for (let idx = 0; idx < freqs.length; idx++) {
      const hz = parseFloat(freqs[idx].trim());
      if (Number.isNaN(hz)) continue;
      // Play the first note synchronously inside the user-activation stack so
      // suspended mobile AudioContexts resume cleanly on Android Chrome / PWAs.
      if (idx === 0) {
        this.playAudioTone(hz, 'sine', 0.12, 0.2);
      } else {
        setTimeout(() => this.playAudioTone(hz, 'sine', 0.12, 0.2), idx * 70);
      }
    }
  }

  /**
   * Value-mapped continuous sonification (exponential pitch interpolation across ratio in [0, 1])
   * plus distinct low boundary stop cue when hitting min/max bounds.
   */
  function playValueTone(ratio, toneRange = null, hitBoundary = false) {
    if (typeof this.playAudioTone !== 'function') return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (hitBoundary) {
      if (!this._lastBoundaryToneAt || now - this._lastBoundaryToneAt > 90) {
        this._lastBoundaryToneAt = now;
        this._playNamedTone('boundary');
      }
      return;
    }
    if (this._lastValueToneAt && now - this._lastValueToneAt < 45) return;
    this._lastValueToneAt = now;

    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    let fMin = 261.63;
    let fMax = 523.25;
    if (typeof toneRange === 'string' && toneRange.trim()) {
      const parts = toneRange.split(',');
      const p0 = parseFloat(parts[0]);
      const p1 = parts.length > 1 ? parseFloat(parts[1]) : NaN;
      if (Number.isFinite(p0) && p0 > 40) {
        fMin = p0;
        fMax = (Number.isFinite(p1) && p1 > 40) ? p1 : (p0 * 2);
      }
    } else if (Array.isArray(toneRange) && toneRange.length >= 2) {
      const p0 = Number(toneRange[0]);
      const p1 = Number(toneRange[1]);
      if (Number.isFinite(p0) && p0 > 40 && Number.isFinite(p1) && p1 > 40) {
        fMin = p0;
        fMax = p1;
      }
    }
    const freq = fMin * Math.pow(fMax / fMin, clamped);
    this.playAudioTone(Math.round(freq * 10) / 10, 'triangle', 0.045, 0.11);
  }

  /**
   * Debounced polite ARIA live region announcer (prevents screen-reader queue flooding
   * during continuous drags while giving immediate feedback for grab/drop/cancel).
   */
  function announceLive(message, options = {}) {
    if (!message || typeof document === 'undefined' || !document.body) return;
    const text = String(message).trim();
    if (!text) return;

    const immediate = Boolean(options && options.immediate);
    const delayMs = (options && typeof options.delayMs === 'number' && options.delayMs >= 0) ? options.delayMs : 180;
    const politeness = (options && options.politeness === 'assertive') ? 'assertive' : 'polite';

    const flush = () => {
      this._announceTimer = null;
      let liveEl = this._ariaLiveEl;
      if (!liveEl || (typeof document.contains === 'function' && !document.contains(liveEl))) {
        liveEl = document.getElementById && document.getElementById('ast-gesture-aria-live');
        if (!liveEl && typeof document.createElement === 'function') {
          liveEl = document.createElement('div');
          liveEl.id = 'ast-gesture-aria-live';
          liveEl.setAttribute('role', 'status');
          liveEl.setAttribute('aria-atomic', 'true');
          if (liveEl.style) {
            liveEl.style.position = 'absolute';
            liveEl.style.width = '1px';
            liveEl.style.height = '1px';
            liveEl.style.overflow = 'hidden';
            liveEl.style.clip = 'rect(0 0 0 0)';
            liveEl.style.clipPath = 'inset(50%)';
            liveEl.style.whiteSpace = 'nowrap';
            liveEl.style.pointerEvents = 'none';
          }
          if (typeof document.body.appendChild === 'function') {
            document.body.appendChild(liveEl);
          }
        }
        this._ariaLiveEl = liveEl || null;
      }
      if (!liveEl) return;
      if (typeof liveEl.setAttribute === 'function') {
        liveEl.setAttribute('aria-live', politeness);
      }
      // Force re-announcement when identical text is emitted intentionally
      liveEl.textContent = text === this._lastAnnouncedText ? `${text}\u200B` : text;
      this._lastAnnouncedText = text;
    };

    if (this._announceTimer) {
      clearTimeout(this._announceTimer);
      this._announceTimer = null;
    }
    if (immediate || delayMs === 0 || typeof setTimeout !== 'function') {
      flush();
    } else {
      this._announceTimer = setTimeout(flush, delayMs);
    }
  }

  function _flushPendingTouchAudio(pointerId = null) {
    if (!this._pendingTouchAudio || this._pendingTouchAudio.size === 0) return;
    let queued = null;
    if (pointerId !== null && pointerId !== undefined && this._pendingTouchAudio.has(pointerId)) {
      queued = this._pendingTouchAudio.get(pointerId);
      this._pendingTouchAudio.delete(pointerId);
    } else if (pointerId === null || pointerId === undefined) {
      const firstKey = this._pendingTouchAudio.keys().next().value;
      if (firstKey !== undefined) {
        queued = this._pendingTouchAudio.get(firstKey);
        this._pendingTouchAudio.delete(firstKey);
      }
    }
    if (!queued || !queued.length) return;

    try {
      const primeFn = (typeof window !== 'undefined' && typeof window.primeMobileAudioAndTts === 'function')
        ? window.primeMobileAudioAndTts
        : (typeof global !== 'undefined' && typeof global.primeMobileAudioAndTts === 'function' ? global.primeMobileAudioAndTts : null);
      if (primeFn) {
        primeFn(this.engine && this.engine.audioSynth);
      } else if (this.engine && this.engine.audioSynth && typeof this.engine.audioSynth.unlock === 'function') {
        this.engine.audioSynth.unlock();
      }
    } catch (_) {}

    for (let i = 0; i < queued.length; i++) {
      const item = queued[i];
      if (!item) continue;
      if (item.toneSpec) {
        this._playToneSpec(item.toneSpec);
      } else if (item.namedTone) {
        this._playNamedTone(item.namedTone);
      }
      if (item.speakText) {
        this._speakGestureText(item.speakText, item.speechOpts || {});
      }
    }
  }

  function handleTouchEnd() {
    this._flushPendingTouchAudio(null);
  }

  function _readMatchedElementAttr(g, matchedEl) {
    const attrName = (g && (g.fromAttr || g.attr)) || null;
    if (matchedEl && attrName && typeof matchedEl.hasAttribute === 'function' && matchedEl.hasAttribute(attrName)) {
      const rawAttr = matchedEl.getAttribute(attrName);
      return (rawAttr !== '' && !isNaN(Number(rawAttr))) ? Number(rawAttr) : rawAttr;
    }
    return undefined;
  }

  const _legacyExprFnCache = new Map();
  const _legacyHoldExprFnCache = new Map();

  function _getCachedLegacyExprFn(exprText, asReturnValue) {
    const key = (asReturnValue ? 'R:' : 'S:') + exprText;
    let fn = _legacyExprFnCache.get(key);
    if (!fn) {
      const body = asReturnValue ? `return (${exprText})` : exprText;
      fn = new Function('vars', 'el', 'engine', 'computed', '_attr', body);
      if (_legacyExprFnCache.size >= 256) _legacyExprFnCache.clear();
      _legacyExprFnCache.set(key, fn);
    }
    return fn;
  }

  function _getCachedLegacyHoldFn(exprText) {
    let fn = _legacyHoldExprFnCache.get(exprText);
    if (!fn) {
      fn = new Function('vars', 'el', 'engine', 'dt', 'computed', exprText);
      if (_legacyHoldExprFnCache.size >= 256) _legacyHoldExprFnCache.clear();
      _legacyHoldExprFnCache.set(exprText, fn);
    }
    return fn;
  }

  function _callAstFnWithAttr(fn, engine, attrVal, matchedEl) {
    const vars = (engine && engine.vars) || {};
    const computed = (engine && engine.computed) || vars;
    const progress = (engine && engine.progress) || 0;
    const bindAttr = attrVal !== undefined;
    const bindEl = matchedEl !== undefined && matchedEl !== null;
    if (!bindAttr && !bindEl) {
      return fn(progress, vars, computed, Math);
    }
    const hadAttr = bindAttr && Object.prototype.hasOwnProperty.call(vars, '_attr');
    const prevAttr = bindAttr ? vars._attr : undefined;
    const hadEl = bindEl && Object.prototype.hasOwnProperty.call(vars, '_el');
    const prevEl = bindEl ? vars._el : undefined;
    if (bindAttr) vars._attr = attrVal;
    if (bindEl) vars._el = matchedEl;
    try {
      return fn(progress, vars, computed, Math);
    } finally {
      if (bindAttr) {
        if (hadAttr) vars._attr = prevAttr;
        else delete vars._attr;
      }
      if (bindEl) {
        if (hadEl) vars._el = prevEl;
        else delete vars._el;
      }
    }
  }

  function _evalGestureExpr(exprText, matchedEl, attrVal, asReturnValue = true, precompiledFn = null) {
    if (!this.engine) return undefined;
    if (typeof precompiledFn === 'function') {
      return _callAstFnWithAttr(precompiledFn, this.engine, attrVal, matchedEl);
    }
    if (!exprText) return undefined;
    const trimmed = String(exprText).trim();
    const compileFn = (typeof this.engine.compileAstFn === 'function')
      ? this.engine.compileAstFn.bind(this.engine)
      : (typeof global !== 'undefined' && typeof global.compileAstFn === 'function' ? global.compileAstFn : null);
    if (asReturnValue && compileFn && trimmed.startsWith('(') && trimmed.endsWith(')')) {
      try {
        const fn = compileFn(trimmed);
        if (typeof fn === 'function') {
          return _callAstFnWithAttr(fn, this.engine, attrVal, matchedEl);
        }
      } catch (_) {}
    }
    // Untrusted / external / embed strictSandbox mode: NEVER invoke dynamic new Function()
    if (this.engine.strictSandbox) {
      if (asReturnValue && compileFn) {
        try {
          const safeInfixFn = compileFn(trimmed);
          if (typeof safeInfixFn === 'function') {
            return _callAstFnWithAttr(safeInfixFn, this.engine, attrVal, matchedEl);
          }
        } catch (_) {}
      }
      console.warn('[SiteGestures][Sandbox] Blocked legacy JS gesture expression in strictSandbox mode:', trimmed);
      return undefined;
    }
    const fn = _getCachedLegacyExprFn(exprText, asReturnValue);
    return fn(
      this.engine.vars || {},
      matchedEl || null,
      this.engine,
      this.engine.computed || {},
      attrVal
    );
  }

  function _evalConditionExpr(condExpr, matchedEl, attrVal, precompiledFn = null) {
    if (typeof precompiledFn === 'function') {
      try {
        return Boolean(_callAstFnWithAttr(precompiledFn, this.engine, attrVal, matchedEl));
      } catch (err) {
        console.warn('[SiteGestures] Condition :if error:', condExpr, err);
        return false;
      }
    }
    if (!condExpr) return true;
    const trimmed = String(condExpr).trim();
    try {
      // Pure Lisp S-expression predicates (e.g. "(= score 10)", "(and showButtons (> page 0))")
      const compileFn = (this.engine && typeof this.engine.compileAstFn === 'function')
        ? this.engine.compileAstFn.bind(this.engine)
        : (typeof global !== 'undefined' && typeof global.compileAstFn === 'function' ? global.compileAstFn : null);
      if (compileFn && trimmed.startsWith('(') && trimmed.endsWith(')')) {
        const fn = compileFn(trimmed);
        if (typeof fn === 'function') {
          return Boolean(_callAstFnWithAttr(fn, this.engine, attrVal, matchedEl));
        }
      }
      return Boolean(this._evalGestureExpr(trimmed, matchedEl, attrVal, true));
    } catch (err) {
      console.warn('[SiteGestures] Condition :if error:', condExpr, err);
      return false;
    }
  }

  /**
   * Evaluates combined declarative guards (:when and :if) using the safe S-expression evaluator.
   * Zero inline JS required — works cleanly under strictSandbox mode.
   */
  function _evalGestureGuard(g, matchedEl, attrVal) {
    if (!g || typeof g !== 'object') return true;
    const resolvedAttr = attrVal !== undefined ? attrVal : this._readMatchedElementAttr(g, matchedEl);
    if (g.when !== undefined || g._compiledWhenFn) {
      if (!this._evalConditionExpr(g.when, matchedEl, resolvedAttr, g._compiledWhenFn || null)) {
        return false;
      }
    }
    const condExpr = g.ifExpr !== undefined ? g.ifExpr : g.if;
    if (condExpr !== undefined || g._compiledIfFn) {
      if (!this._evalConditionExpr(condExpr, matchedEl, resolvedAttr, g._compiledIfFn || null)) {
        return false;
      }
    }
    return true;
  }

  const READ_ONLY_SAFE_ACTIONS = new Set([
    'stop-speech',
    'map-speak'
  ]);

  /**
   * Enforces the Host Gesture Policy Envelope (readOnly lock & maxActionsPerSec rate cap)
   * directly inside the Gesture VM with zero per-frame allocations.
   */
  function _checkGesturePolicyGate(g, kind = 'press') {
    const policy = this.gesturePolicy;
    if (!policy) return true;

    if (policy.readOnly === true && kind !== 'hover') {
      const hasMutation = Boolean(
        g &&
        (
          g.setVar ||
          g.set ||
          g.toggleVar ||
          g.toggle ||
          g.stepVar ||
          typeof g.step === 'string' ||
          g.holdVar ||
          g.var ||
          g.expr ||
          (Array.isArray(g.steps) && g.steps.length > 0) ||
          (g.action && !READ_ONLY_SAFE_ACTIONS.has(g.action))
        )
      );
      if (hasMutation) return false;
    }

    if (policy.maxActionsPerSec > 0 && kind === 'press') {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!this._actionWindowStart || (now - this._actionWindowStart) >= 1000) {
        this._actionWindowStart = now;
        this._actionWindowCount = 0;
      }
      if (this._actionWindowCount >= policy.maxActionsPerSec) {
        return false;
      }
      this._actionWindowCount += 1;
    }

    return true;
  }

  /**
   * Recursively executes a nested pure-AST gesture action step:
   * :seq / :do, :if, :set-var, :toggle-var, :step-var, :clear-var, :reset-var, :action, :tone, :speak, :speak-var, :speak-attr.
   */
  function _executeGestureStep(step, matchedEl, attrVal, scene, audioQueue = null) {
    if (!step || !this.engine || !this.engine.vars) return false;
    if (step.type === 'seq' || step.type === 'do') {
      let anyChanged = false;
      const list = Array.isArray(step.steps) ? step.steps : [];
      for (let i = 0; i < list.length; i++) {
        if (_executeGestureStep.call(this, list[i], matchedEl, attrVal, scene, audioQueue)) {
          anyChanged = true;
        }
      }
      return anyChanged;
    }
    if (step.type === 'if') {
      const pass = this._evalConditionExpr(step.cond, matchedEl, attrVal, step._compiledIfFn || null);
      const branch = pass ? step.then : step.else;
      return branch ? _executeGestureStep.call(this, branch, matchedEl, attrVal, scene, audioQueue) : false;
    }
    if (step.type === 'clear-var' && step.var) {
      this._writeEngineVar(step.var, '');
      return true;
    }
    if (step.type === 'reset-var' && step.var) {
      this._writeEngineVar(step.var, step.val !== undefined ? step.val : '');
      return true;
    }
    // Delegate leaf step forms (:set-var, :toggle-var, :step-var, :action, :tone, :speak, :speak-var, :speak-attr)
    return this._applyGesturePress(step, matchedEl, scene, audioQueue, true);
  }

  /**
   * Emits a typed, hypervisor-gated SITE_DIRECTIVE upward to the host site shell.
   * Enforces local Host Gesture Policy Envelope (allowSiteDirectives / allowedDirectiveActions)
   * before postMessage, mirrored by defense-in-depth checks in nanoSiteManager.ts.
   */
  function _emitSiteDirective(directive, scene) {
    if (!directive || typeof directive !== 'object' || !directive.action) return false;
    const policy = this.gesturePolicy;
    if (policy) {
      if (policy.allowSiteDirectives === false) {
        return false;
      }
      if (Array.isArray(policy.allowedDirectiveActions)) {
        const normAction = String(directive.action).trim().replace(/-/g, '_');
        if (!policy.allowedDirectiveActions.includes(normAction)) {
          return false;
        }
      }
    }
    const payload = {
      type: 'SITE_DIRECTIVE',
      source: 'ast-cartridge',
      sceneId: (scene && scene.id) || (this.engine && this.engine.scene && this.engine.scene.id) || '',
      directive
    };
    try {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
        window.parent.postMessage(payload, '*');
      } else if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('stj:site-directive', { detail: payload }));
      }
      return true;
    } catch {
      return false;
    }
  }

  function _handleSlideAction(g, matchedEl, attrVal, scene) {
    const keyframeCount = scene && Array.isArray(scene.keyframes) && scene.keyframes.length >= 2
      ? scene.keyframes.length
      : 2;
    const parsedCount = Number(g.count);
    const count = Number.isFinite(parsedCount) && parsedCount >= 2 ? Math.round(parsedCount) : keyframeCount;
    const maxIdx = Math.max(1, count - 1);

    let targetIdx = 0;
    if (g.action === 'step-slide') {
      const delta = typeof g.delta === 'number' ? g.delta : 1;
      const rawVarCur = g.var && this.engine.vars ? Number(this.engine.vars[g.var]) : NaN;
      const curIdx = Number.isFinite(rawVarCur)
        ? Math.max(0, Math.min(maxIdx, Math.round(rawVarCur)))
        : Math.max(0, Math.min(maxIdx, Math.floor((this.engine.progress || 0) * count)));
      targetIdx = Math.max(0, Math.min(maxIdx, curIdx + delta));
    } else {
      const rawTarget = attrVal !== undefined ? attrVal : g.val;
      const numTarget = Number(rawTarget);
      targetIdx = Math.max(0, Math.min(maxIdx, Number.isFinite(numTarget) ? Math.round(numTarget) : 0));
    }

    this._syncingTimelineVar = true;
    try {
      this._lastSyncedTimelineVal = targetIdx;
      if (g.var) this._writeEngineVar(g.var, targetIdx);
      if (g.clearVar) this._writeEngineVar(g.clearVar, '');
      if (g.resetVar) this._writeEngineVar(g.resetVar, g.resetVal !== undefined ? g.resetVal : '');
      // When a multi-page book/deck has 1-to-1 subtitles per page, seek to the exact start
      // of that page's subtitle slice so Page N lands at e.g. 0.80 (not 1.00 end-of-timeline).
      let targetSeek = targetIdx / maxIdx;
      if (scene && Array.isArray(scene.subtitles) && scene.subtitles.length === count) {
        const sub = scene.subtitles[targetIdx];
        if (sub && Number.isFinite(Number(sub.start))) {
          targetSeek = Math.max(0, Math.min(0.995, Number(sub.start)));
        }
      }
      if (typeof this.engine.seek === 'function') this.engine.seek(targetSeek);
    } finally {
      this._syncingTimelineVar = false;
    }
    return true;
  }

  function _handleTimelineAction(g, matchedEl, attrVal, scene) {
    const action = g.action;
    const vars = this.engine.vars;
    if (!vars || typeof vars !== 'object') return false;

    let prefix = typeof g.timeline === 'string' ? g.timeline.trim() : '';
    if (!prefix) {
      if (Object.prototype.hasOwnProperty.call(vars, 'stage_frame')) prefix = 'stage';
      else if (Object.prototype.hasOwnProperty.call(vars, 'swf_frame')) prefix = 'swf';
      else prefix = 'stage';
    }

    const frameVar = `${prefix}_frame`;
    const playVar = `${prefix}_playing`;
    const accVar = `${prefix}_acc`;
    const loopVar = `${prefix}_loop`;
    const framesVar = `${prefix}_frames`;

    const sceneVars = scene && scene.vars && typeof scene.vars === 'object' ? scene.vars : null;
    const frameMeta = sceneVars && sceneVars[frameVar];
    let maxFrames = Number(vars[framesVar]);
    if (!Number.isFinite(maxFrames) || maxFrames < 1) {
      maxFrames = (frameMeta && typeof frameMeta === 'object' && typeof frameMeta.max === 'number')
        ? frameMeta.max
        : (prefix === 'swf' && Number.isFinite(Number(vars.swf_totalframes)) ? Number(vars.swf_totalframes) : Number(g.count));
    }
    if (!Number.isFinite(maxFrames) || maxFrames < 1) maxFrames = 1;
    maxFrames = Math.round(maxFrames);

    const minFrame = (frameMeta && typeof frameMeta === 'object' && typeof frameMeta.min === 'number' && Number.isFinite(frameMeta.min) && frameMeta.min >= 1)
      ? Math.round(frameMeta.min)
      : 1;
    const curRaw = Number(vars[frameVar]);
    const curFrame = Number.isFinite(curRaw) && curRaw >= minFrame ? Math.round(curRaw) : minFrame;

    const parseOptBool = (raw) => {
      if (typeof raw === 'boolean') return raw;
      if (raw === 1 || raw === '1' || raw === 'true' || raw === ':on' || raw === 'on') return true;
      if (raw === 0 || raw === '0' || raw === 'false' || raw === ':off' || raw === 'off') return false;
      return null;
    };

    const resetAcc = (preservePrimedLegacyAcc = false) => {
      if (Object.prototype.hasOwnProperty.call(vars, accVar)) this._writeEngineVar(accVar, 0);
      if (prefix === 'swf') {
        if (Object.prototype.hasOwnProperty.call(vars, 'stage_anim_acc')) this._writeEngineVar('stage_anim_acc', 0);
        if (!preservePrimedLegacyAcc && Object.prototype.hasOwnProperty.call(vars, 'swf_anim_acc')) {
          this._writeEngineVar('swf_anim_acc', 0);
        }
      }
    };

    const resolveLoop = () => {
      const explicitLoop = parseOptBool(g.loop);
      if (explicitLoop !== null) return explicitLoop;
      if (Object.prototype.hasOwnProperty.call(vars, loopVar)) return Number(vars[loopVar]) > 0;
      return false;
    };

    const lookupFrameLabel = (rawName) => {
      if (rawName === undefined || rawName === null) return NaN;
      const key = String(rawName).trim().toLowerCase();
      if (!key) return NaN;
      const tlLabels = scene && scene._timelineLabels && scene._timelineLabels[prefix];
      if (tlLabels && typeof tlLabels[key] === 'number') return tlLabels[key];
      if (scene && scene.frameLabels && typeof scene.frameLabels === 'object') {
        if (typeof scene.frameLabels[key] === 'number') return scene.frameLabels[key];
        if (typeof scene.frameLabels[String(rawName).trim()] === 'number') return scene.frameLabels[String(rawName).trim()];
      }
      return NaN;
    };

    const resolveFrameTarget = (candidate) => {
      if (candidate === undefined || candidate === null || candidate === '') return NaN;
      if (typeof candidate === 'number' && Number.isFinite(candidate)) return Math.round(candidate);
      const s = String(candidate).trim();
      if (!s) return NaN;
      const n = Number(s);
      if (Number.isFinite(n)) return Math.round(n);
      return lookupFrameLabel(s);
    };

    if (action === 'timeline-play') {
      if (!resolveLoop() && curFrame >= maxFrames && maxFrames > minFrame) this._writeEngineVar(frameVar, minFrame);
      resetAcc(true);
      this._writeEngineVar(playVar, 1);
      this._ensureInteractiveSimPlaying();
      return true;
    }

    if (action === 'timeline-stop') {
      resetAcc(false);
      this._writeEngineVar(playVar, 0);
      return true;
    }

    if (action === 'timeline-toggle') {
      if (Number(vars[playVar]) > 0) {
        resetAcc(false);
        this._writeEngineVar(playVar, 0);
      } else {
        if (!resolveLoop() && curFrame >= maxFrames && maxFrames > minFrame) this._writeEngineVar(frameVar, minFrame);
        resetAcc(true);
        this._writeEngineVar(playVar, 1);
        this._ensureInteractiveSimPlaying();
      }
      return true;
    }

    if (action === 'timeline-goto') {
      const rawLabel = g.frameLabel !== undefined ? g.frameLabel : g['frame-label'];
      const hasExplicitLabel = rawLabel !== undefined && rawLabel !== null && String(rawLabel).trim() !== '';
      const hasExplicitFrame = g.frame !== undefined && g.frame !== '';
      let targetFrame = NaN;
      if (hasExplicitLabel) {
        targetFrame = lookupFrameLabel(rawLabel);
        if (!Number.isFinite(targetFrame) && !hasExplicitFrame) return false;
      }
      if (!Number.isFinite(targetFrame) && hasExplicitFrame) targetFrame = resolveFrameTarget(g.frame);
      if (!Number.isFinite(targetFrame) && attrVal !== undefined && attrVal !== '') targetFrame = resolveFrameTarget(attrVal);
      if (!Number.isFinite(targetFrame) && g.val !== undefined && g.val !== '') targetFrame = resolveFrameTarget(g.val);
      if (!Number.isFinite(targetFrame)) return false;

      const clamped = Math.max(minFrame, Math.min(maxFrames, Math.round(targetFrame)));
      resetAcc(false);
      this._writeEngineVar(frameVar, clamped);

      const playOpt = parseOptBool(g.play);
      if (playOpt === true) {
        this._writeEngineVar(playVar, 1);
        this._ensureInteractiveSimPlaying();
      } else if (playOpt === false) {
        this._writeEngineVar(playVar, 0);
      }
      return true;
    }

    const baseDelta = typeof g.delta === 'number' && Number.isFinite(g.delta) && g.delta !== 0
      ? Math.round(g.delta)
      : (action === 'timeline-next' ? 1 : -1);
    const signedDelta = action === 'timeline-prev' && baseDelta > 0 ? -baseDelta : baseDelta;
    const shouldLoop = resolveLoop();
    const span = Math.max(1, maxFrames - minFrame + 1);
    const nextFrame = (shouldLoop && span > 1)
      ? ((((curFrame - minFrame) + signedDelta) % span) + span) % span + minFrame
      : Math.max(minFrame, Math.min(maxFrames, curFrame + signedDelta));
    resetAcc(false);
    this._writeEngineVar(frameVar, nextFrame);
    const playOpt = parseOptBool(g.play);
    if (playOpt === true) {
      this._writeEngineVar(playVar, 1);
      this._ensureInteractiveSimPlaying();
    } else {
      this._writeEngineVar(playVar, 0);
    }
    return true;
  }

  function _wrapMapLines(text, maxChars = 34, maxLines = 3) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ');
    if (!clean) return ['', '', ''];
    const words = clean.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const next = cur ? `${cur} ${w}` : w;
      if (next.length <= maxChars || !cur) {
        cur = next;
      } else {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines - 1) {
          const rest = words.slice(i).join(' ');
          cur = rest.length > maxChars ? `${rest.slice(0, maxChars - 1)}…` : rest;
          break;
        }
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    while (lines.length < maxLines) lines.push('');
    return lines;
  }

  function _resolveMapSkillSelector(scene, g, camelKey, kebabKey, fallback, prevVal) {
    const fromG = g && (g[camelKey] || g[kebabKey]);
    if (typeof fromG === 'string' && fromG.trim()) return fromG.trim();
    if (typeof prevVal === 'string' && prevVal.trim()) return prevVal.trim();
    if (scene && Array.isArray(scene.skills)) {
      for (let i = 0; i < scene.skills.length; i++) {
        const s = scene.skills[i];
        if (!s || (s.id !== 'interactive-map' && s.name !== 'interactive-map')) continue;
        const fromSkill = s[camelKey] || s[kebabKey] || (s.params && (s.params[camelKey] || s.params[kebabKey]));
        if (typeof fromSkill === 'string' && fromSkill.trim()) return fromSkill.trim();
      }
    }
    return fallback;
  }

  function _getInteractiveMapState(ctx, scene, g) {
    const svg = ctx.stageSvg || (ctx.engine && ctx.engine.container);
    if (!svg || typeof svg.querySelectorAll !== 'function') return null;
    const prev = ctx._interactiveMapState;
    const sameScene = Boolean(prev && prev.scene === scene && prev.svg === svg);
    const regionSel = _resolveMapSkillSelector(scene, g, 'regionTarget', 'region-target', '.map-region', sameScene ? prev.regionSel : '');
    const pinSel = _resolveMapSkillSelector(scene, g, 'pinTarget', 'pin-target', '.map-pin', sameScene ? prev.pinSel : '');
    const viewportSel = _resolveMapSkillSelector(scene, g, 'viewportTarget', 'viewport-target', '#map-viewport', sameScene ? prev.viewportSel : '');

    if (sameScene && prev.regionSel === regionSel && prev.pinSel === pinSel && prev.viewportSel === viewportSel && prev.regions.length > 0) {
      return prev;
    }
    const rawRegions = Array.from(svg.querySelectorAll(regionSel) || []);
    const byCode = new Map();
    const regions = [];
    for (let i = 0; i < rawRegions.length; i++) {
      const el = rawRegions[i];
      if (!el || typeof el.getAttribute !== 'function') continue;
      const code = String(el.getAttribute('data-code') || el.id || `R${i}`).trim();
      if (!code || byCode.has(code)) continue;
      byCode.set(code, el);
      regions.push(el);
    }
    const pinsByCode = new Map();
    const rawPins = Array.from(svg.querySelectorAll(pinSel) || []);
    for (let i = 0; i < rawPins.length; i++) {
      const pin = rawPins[i];
      if (!pin || typeof pin.getAttribute !== 'function') continue;
      const targetCode = String(pin.getAttribute('data-for') || pin.getAttribute('data-code') || '').trim();
      if (targetCode) pinsByCode.set(targetCode, pin);
    }
    const viewport = typeof svg.querySelector === 'function' ? svg.querySelector(viewportSel) : null;
    const state = {
      scene,
      svg,
      regionSel,
      pinSel,
      viewportSel,
      viewport,
      regions,
      byCode,
      pinsByCode,
      visited: new Set(),
      selectedCode: '',
      selectedIndex: -1,
      quizQueue: [],
      quizCursor: 0,
      mastered: new Set(),
      wrongCode: ''
    };
    ctx._interactiveMapState = state;
    if (ctx.engine && ctx.engine.vars && Object.prototype.hasOwnProperty.call(ctx.engine.vars, 'mapTotalCount')) {
      ctx._writeEngineVar('mapTotalCount', regions.length);
    }
    return state;
  }

  function _paintInteractiveMap(state, vars) {
    if (!state || !state.regions.length) return;
    const mode = Number(vars.mapMode) === 1 ? 1 : 0;
    const layer = Math.max(0, Math.min(3, Math.round(Number(vars.mapLayer) || 0)));
    const hintLevel = Math.max(0, Math.min(2, Math.round(Number(vars.mapQuizHintLevel) || 0)));
    const targetEl = (mode === 1 && state.quizCursor < state.quizQueue.length) ? state.quizQueue[state.quizCursor] : null;
    const targetCode = targetEl ? String(targetEl.getAttribute('data-code') || targetEl.id || '') : '';
    const targetGroup = targetEl ? String(targetEl.getAttribute('data-group') || '') : '';

    for (let i = 0; i < state.regions.length; i++) {
      const el = state.regions[i];
      const code = String(el.getAttribute('data-code') || el.id || '');
      const baseFill = el.getAttribute(`data-color-${layer}`) || el.getAttribute('data-color-0') || el.getAttribute('data-base-fill') || '#3b5575';
      const baseStroke = el.getAttribute('data-base-stroke') || '#0f172a';
      let fill = baseFill;
      let stroke = baseStroke;
      let strokeW = '0.85';
      let opacity = '0.96';

      if (mode === 0) {
        if (code && code === state.selectedCode) {
          stroke = '#fde047';
          strokeW = '2.4';
          opacity = '1';
        }
      } else {
        if (state.mastered.has(code)) {
          fill = '#10b981';
          stroke = '#d1fae5';
          strokeW = '1.25';
        } else if (hintLevel >= 2 && code && code === targetCode) {
          fill = '#f59e0b';
          stroke = '#fef08a';
          strokeW = '2.5';
        } else if (code && code === state.wrongCode) {
          fill = '#9f1239';
          stroke = '#fda4af';
          strokeW = '1.9';
        } else if (hintLevel >= 1 && targetGroup && el.getAttribute('data-group') === targetGroup) {
          fill = '#1d4ed8';
          stroke = '#7dd3fc';
          strokeW = '1.35';
        } else {
          fill = '#334e6f';
          stroke = '#0f172a';
          strokeW = '0.85';
        }
      }

      el.setAttribute('fill', fill);
      el.setAttribute('stroke', stroke);
      el.setAttribute('stroke-width', strokeW);
      el.setAttribute('fill-opacity', opacity);

      const pin = state.pinsByCode.get(code);
      if (pin) {
        const isHot = (mode === 0 && code === state.selectedCode) || (mode === 1 && hintLevel >= 2 && code === targetCode);
        pin.setAttribute('fill', mode === 1 && state.mastered.has(code) ? '#10b981' : (isHot ? '#fde047' : fill));
        pin.setAttribute('stroke', isHot ? '#ffffff' : '#e2e8f0');
        pin.setAttribute('stroke-width', isHot ? '2.2' : '1.2');
      }
    }
  }

  function _applyMapViewportTransform(state, zoomVal, focusEl) {
    if (!state || !state.viewport || typeof state.viewport.getAttribute !== 'function') return;
    const vp = state.viewport;
    const baseTx = parseFloat(vp.getAttribute('data-base-tx') || '0');
    const baseTy = parseFloat(vp.getAttribute('data-base-ty') || '0');
    const baseScale = parseFloat(vp.getAttribute('data-base-scale') || '1');
    const boxCx = parseFloat(vp.getAttribute('data-box-cx') || '265');
    const boxCy = parseFloat(vp.getAttribute('data-box-cy') || '248');
    const mapCx = parseFloat(vp.getAttribute('data-map-cx') || '500');
    const mapCy = parseFloat(vp.getAttribute('data-map-cy') || '350');
    const z = Math.max(1.0, Math.min(2.5, Number.isFinite(zoomVal) ? zoomVal : 1.0));
    const scale = baseScale * z;

    if (z <= 1.01) {
      vp.setAttribute('transform', `translate(${baseTx.toFixed(2)}, ${baseTy.toFixed(2)}) scale(${baseScale.toFixed(4)})`);
      return;
    }

    let cx = mapCx;
    let cy = mapCy;
    if (focusEl && typeof focusEl.getAttribute === 'function') {
      const fcx = parseFloat(focusEl.getAttribute('data-cx') || '');
      const fcy = parseFloat(focusEl.getAttribute('data-cy') || '');
      if (Number.isFinite(fcx) && Number.isFinite(fcy)) {
        cx = fcx;
        cy = fcy;
      }
    }
    const tx = boxCx - cx * scale;
    const ty = boxCy - cy * scale;
    vp.setAttribute('transform', `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})`);
  }

  function _populateRegionDossier(ctx, state, regionEl, speakShort) {
    if (!regionEl || typeof regionEl.getAttribute !== 'function') return;
    const code = String(regionEl.getAttribute('data-code') || regionEl.id || '').trim();
    const name = String(regionEl.getAttribute('data-name') || code).trim();
    const capital = String(regionEl.getAttribute('data-capital') || '—').trim();
    const group = String(regionEl.getAttribute('data-group') || '—').trim();
    const pop = String(regionEl.getAttribute('data-pop') || '—').trim();
    const area = String(regionEl.getAttribute('data-area') || '—').trim();
    const lang = String(regionEl.getAttribute('data-lang') || '—').trim();
    const currency = String(regionEl.getAttribute('data-currency') || '—').trim();
    const bloc = String(regionEl.getAttribute('data-bloc') || '—').trim();
    const fact = String(regionEl.getAttribute('data-fact') || '').trim();
    const lines = _wrapMapLines(fact, 34, 3);

    state.selectedCode = code;
    state.selectedIndex = state.regions.indexOf(regionEl);
    if (code) state.visited.add(code);

    const summary = `${name}. Capital: ${capital}. ${group}. Population: ${pop}. Language: ${lang}. Currency: ${currency}. ${fact}`.trim();
    ctx._writeEngineVar('mapSelectedCode', code);
    ctx._writeEngineVar('mapSelectedName', name);
    ctx._writeEngineVar('mapSelectedCapital', capital);
    ctx._writeEngineVar('mapSelectedGroup', group);
    ctx._writeEngineVar('mapSelectedPop', pop);
    ctx._writeEngineVar('mapSelectedArea', area);
    ctx._writeEngineVar('mapSelectedLang', lang);
    ctx._writeEngineVar('mapSelectedCurrency', currency);
    ctx._writeEngineVar('mapSelectedBloc', bloc);
    ctx._writeEngineVar('mapSelectedFact', fact);
    ctx._writeEngineVar('mapFactLine1', lines[0]);
    ctx._writeEngineVar('mapFactLine2', lines[1]);
    ctx._writeEngineVar('mapFactLine3', lines[2]);
    ctx._writeEngineVar('mapSpeakSummary', summary);
    ctx._writeEngineVar('mapVisitedCount', state.visited.size);
    ctx._writeEngineVar('mapTotalCount', state.regions.length);

    if (speakShort) {
      ctx._speakGestureText(`${name}. Capital: ${capital}.`);
    }
  }

  function _setMapQuizFeedback(ctx, msg) {
    const clean = String(msg || '').trim();
    const lines = _wrapMapLines(clean, 34, 2);
    ctx._writeEngineVar('mapQuizFeedback', clean);
    ctx._writeEngineVar('mapFeedbackLine1', lines[0]);
    ctx._writeEngineVar('mapFeedbackLine2', lines[1]);
  }

  function _syncMapQuizPrompt(ctx, state, speakPrompt) {
    const vars = ctx.engine.vars;
    const total = state.quizQueue.length || 1;
    if (state.quizCursor >= state.quizQueue.length) {
      ctx._writeEngineVar('mapQuizDone', 1);
      ctx._writeEngineVar('mapQuizIndex', total);
      ctx._writeEngineVar('mapQuizPrompt', `Round Complete! ${vars.mapQuizScore} / ${total}`);
      ctx._writeEngineVar('mapQuizSubPrompt', 'Tap New Round or switch to Explore');
      _setMapQuizFeedback(ctx, 'Great geography work! Switch to Explore anytime.');
      if (speakPrompt) {
        ctx._speakGestureText(`Round complete! You scored ${vars.mapQuizScore} out of ${total}.`);
      }
      return;
    }
    const target = state.quizQueue[state.quizCursor];
    const name = String(target.getAttribute('data-name') || '').trim();
    const capital = String(target.getAttribute('data-capital') || '').trim();
    const style = Number(vars.mapQuizStyle) === 1 ? 1 : 0;
    const prompt = style === 1 ? `Capital: ${capital}` : `Find: ${name}`;
    const subPrompt = style === 1 ? 'Tap the country with this capital' : 'Tap this country on the map';
    ctx._writeEngineVar('mapQuizDone', 0);
    ctx._writeEngineVar('mapQuizIndex', state.quizCursor + 1);
    ctx._writeEngineVar('mapQuizTotal', total);
    ctx._writeEngineVar('mapQuizPrompt', prompt);
    ctx._writeEngineVar('mapQuizSubPrompt', subPrompt);
    ctx._writeEngineVar('mapQuizHintLevel', 0);
    if (speakPrompt) {
      ctx._speakGestureText(style === 1 ? `Which country has the capital ${capital}?` : `Find ${name} on the map.`);
    }
  }

  function _startMapQuizRound(ctx, state, requestedCount) {
    const eligible = state.regions.filter(el => el.getAttribute('data-quiz') !== '0');
    const pool = eligible.length > 0 ? eligible.slice() : state.regions.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const count = Math.max(1, Math.min(pool.length, Number.isFinite(requestedCount) && requestedCount > 0 ? Math.round(requestedCount) : 10));
    state.quizQueue = pool.slice(0, count);
    state.quizCursor = 0;
    state.mastered.clear();
    state.wrongCode = '';
    ctx._writeEngineVar('mapQuizScore', 0);
    ctx._writeEngineVar('mapQuizStreak', 0);
    ctx._writeEngineVar('mapQuizHintLevel', 0);
    ctx._writeEngineVar('mapQuizDone', 0);
    _setMapQuizFeedback(ctx, 'Tap the matching country on the map.');
    _syncMapQuizPrompt(ctx, state, true);
  }

  function _handleInteractiveMapAction(g, matchedEl, attrVal, scene) {
    const vars = this.engine && this.engine.vars;
    if (!vars) return false;
    const state = _getInteractiveMapState(this, scene, g);
    if (!state || state.regions.length === 0) return false;

    const action = g.action;

    if (action === 'map-select') {
      let regionEl = matchedEl;
      if (regionEl && typeof regionEl.getAttribute === 'function') {
        const refCode = regionEl.getAttribute('data-for');
        if (refCode && state.byCode.has(refCode)) {
          regionEl = state.byCode.get(refCode);
        }
      }
      if (!regionEl || !state.regions.includes(regionEl)) return false;

      const mode = Number(vars.mapMode) === 1 ? 1 : 0;
      if (mode === 0) {
        state.wrongCode = '';
        _populateRegionDossier(this, state, regionEl, true);
        _paintInteractiveMap(state, vars);
        if (Number(vars.mapZoom) > 1.01) {
          _applyMapViewportTransform(state, Number(vars.mapZoom), regionEl);
        }
        this._playToneSpec('523.25');
        return true;
      }

      // Quiz mode evaluation
      if (Number(vars.mapQuizDone) === 1 || state.quizCursor >= state.quizQueue.length) {
        _populateRegionDossier(this, state, regionEl, true);
        return true;
      }
      const target = state.quizQueue[state.quizCursor];
      const clickedCode = String(regionEl.getAttribute('data-code') || regionEl.id || '');
      const targetCode = String(target.getAttribute('data-code') || target.id || '');
      const clickedName = String(regionEl.getAttribute('data-name') || clickedCode);
      const clickedCap = String(regionEl.getAttribute('data-capital') || '');

      if (clickedCode && clickedCode === targetCode) {
        state.wrongCode = '';
        state.mastered.add(targetCode);
        const nextScore = (Number(vars.mapQuizScore) || 0) + 1;
        const nextStreak = (Number(vars.mapQuizStreak) || 0) + 1;
        this._writeEngineVar('mapQuizScore', nextScore);
        this._writeEngineVar('mapQuizStreak', nextStreak);
        _populateRegionDossier(this, state, target, false);
        _setMapQuizFeedback(this, `Correct! ${clickedName} (${clickedCap})`);
        this._playToneSpec('523.25,659.25,783.99');
        state.quizCursor += 1;
        _syncMapQuizPrompt(this, state, state.quizCursor >= state.quizQueue.length);
        if (state.quizCursor < state.quizQueue.length) {
          const nextEl = state.quizQueue[state.quizCursor];
          const nextLabel = Number(vars.mapQuizStyle) === 1
            ? `Next: capital ${nextEl.getAttribute('data-capital')}`
            : `Next: find ${nextEl.getAttribute('data-name')}`;
          this._speakGestureText(`Correct, ${clickedName}! ${nextLabel}.`);
        }
        _paintInteractiveMap(state, vars);
        return true;
      }

      state.wrongCode = clickedCode;
      this._writeEngineVar('mapQuizStreak', 0);
      _setMapQuizFeedback(this, `That is ${clickedName} (${clickedCap}). Try again!`);
      this._playToneSpec('220');
      this._speakGestureText(`That is ${clickedName}. Try again.`);
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-layer') {
      const raw = attrVal !== undefined ? Number(attrVal) : Number(g.val);
      const nextLayer = Number.isFinite(raw) ? Math.max(0, Math.min(3, Math.round(raw))) : 0;
      this._writeEngineVar('mapLayer', nextLayer);
      if (Number(vars.mapMode) === 1) {
        this._writeEngineVar('mapMode', 0);
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-mode') {
      const nextMode = Number(g.val) === 1 ? 1 : 0;
      this._writeEngineVar('mapMode', nextMode);
      if (nextMode === 1) {
        const count = Number(g.count) || Number(vars.mapQuizTotal) || 10;
        if (state.quizQueue.length === 0 || Number(vars.mapQuizDone) === 1) {
          _startMapQuizRound(this, state, count);
        } else {
          _syncMapQuizPrompt(this, state, true);
        }
      } else {
        state.wrongCode = '';
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-quiz-style') {
      const nextStyle = Number(vars.mapQuizStyle) === 1 ? 0 : 1;
      this._writeEngineVar('mapQuizStyle', nextStyle);
      if (Number(vars.mapMode) === 1 && state.quizQueue.length > 0 && Number(vars.mapQuizDone) !== 1) {
        _syncMapQuizPrompt(this, state, true);
      }
      return true;
    }

    if (action === 'map-quiz-hint') {
      if (Number(vars.mapMode) !== 1 || state.quizCursor >= state.quizQueue.length) return false;
      const target = state.quizQueue[state.quizCursor];
      const nextHint = Math.min(2, (Number(vars.mapQuizHintLevel) || 0) + 1);
      const group = String(target.getAttribute('data-group') || 'this region');
      const capital = String(target.getAttribute('data-capital') || '');
      const name = String(target.getAttribute('data-name') || '');
      this._writeEngineVar('mapQuizHintLevel', nextHint);
      if (nextHint === 1) {
        const clue = Number(vars.mapQuizStyle) === 1
          ? `Hint: ${group} · Starts with "${name.charAt(0)}"`
          : `Hint: ${group} · Capital is ${capital}`;
        _setMapQuizFeedback(this, clue);
        this._speakGestureText(clue);
      } else {
        _setMapQuizFeedback(this, 'Highlighted in gold! Tap it to continue.');
        this._speakGestureText(`Look at the country highlighted in gold in ${group}.`);
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-quiz-next') {
      if (Number(vars.mapMode) !== 1 || state.quizQueue.length === 0) return false;
      if (state.quizCursor < state.quizQueue.length) {
        const skipped = state.quizQueue[state.quizCursor];
        _populateRegionDossier(this, state, skipped, false);
        state.wrongCode = '';
        state.quizCursor += 1;
        this._writeEngineVar('mapQuizStreak', 0);
        _setMapQuizFeedback(this, `Skipped: ${skipped.getAttribute('data-name')} (${skipped.getAttribute('data-capital')})`);
        _syncMapQuizPrompt(this, state, true);
        _paintInteractiveMap(state, vars);
      }
      return true;
    }

    if (action === 'map-quiz-restart') {
      const count = Number(g.count) || Number(vars.mapQuizTotal) || 10;
      this._writeEngineVar('mapMode', 1);
      _startMapQuizRound(this, state, count);
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-zoom') {
      const curZoom = Number(vars.mapZoom) || 1.0;
      let nextZoom = curZoom;
      if (g.val !== undefined && Number.isFinite(Number(g.val))) {
        nextZoom = Number(g.val);
      } else if (typeof g.delta === 'number' && Number.isFinite(g.delta)) {
        nextZoom = curZoom + g.delta;
      }
      nextZoom = Math.round(Math.max(1.0, Math.min(2.5, nextZoom)) * 100) / 100;
      this._writeEngineVar('mapZoom', nextZoom);
      const focusEl = state.selectedCode ? state.byCode.get(state.selectedCode) : null;
      _applyMapViewportTransform(state, nextZoom, focusEl);
      return true;
    }

    if (action === 'map-cycle') {
      if (Number(vars.mapMode) === 1) return false;
      const delta = typeof g.delta === 'number' && g.delta < 0 ? -1 : 1;
      const len = state.regions.length;
      const nextIdx = state.selectedIndex < 0
        ? (delta > 0 ? 0 : len - 1)
        : ((state.selectedIndex + delta) % len + len) % len;
      const nextEl = state.regions[nextIdx];
      _populateRegionDossier(this, state, nextEl, true);
      _paintInteractiveMap(state, vars);
      if (Number(vars.mapZoom) > 1.01) {
        _applyMapViewportTransform(state, Number(vars.mapZoom), nextEl);
      }
      this._playToneSpec('440');
      return true;
    }

    if (action === 'map-speak') {
      if (Number(vars.mapMode) === 1 && state.quizCursor < state.quizQueue.length && Number(vars.mapQuizDone) !== 1) {
        _syncMapQuizPrompt(this, state, true);
      } else {
        this._speakGestureText(vars.mapSpeakSummary || vars.mapSelectedName || '');
      }
      return true;
    }

    return false;
  }

  // O(1) Core Declarative Action Jump Table (domain widgets register via registerAction)
  const CORE_ACTION_HANDLERS = Object.assign(Object.create(null), {
    'step-slide': _handleSlideAction,
    'goto-slide': _handleSlideAction,
    'seek': function (g, matchedEl, attrVal) {
      const rawT = g.t !== undefined ? g.t : (g.val !== undefined ? g.val : attrVal);
      const targetT = Number(rawT);
      if (!Number.isFinite(targetT) || typeof this.engine.seek !== 'function') return false;
      this.engine.seek(Math.max(0, Math.min(1, targetT)));
      if (g.play === true && typeof this.engine.play === 'function') this.engine.play();
      else if (g.play === false && typeof this.engine.pause === 'function') this.engine.pause();
      return true;
    },
    'remediate': function (g, matchedEl, attrVal) {
      const rawT = g.t !== undefined ? g.t : (g.val !== undefined ? g.val : attrVal);
      const targetT = Number(rawT);
      if (!Number.isFinite(targetT) || typeof this.engine.seek !== 'function') return false;
      const clampedT = Math.max(0, Math.min(1, targetT));
      this.engine.seek(clampedT);
      if (typeof this.engine.play === 'function' && g.play !== false) this.engine.play();
      if (typeof this.engine.emit === 'function') {
        this.engine.emit('remediate', { t: clampedT, target: g.target || '' });
      }
      return true;
    },
    'seek-if-paused': function (g, matchedEl, attrVal) {
      if (this.engine.isPlaying) return false;
      const rawT = g.t !== undefined ? g.t : (g.val !== undefined ? g.val : attrVal);
      const targetT = Number(rawT);
      if (!Number.isFinite(targetT) || typeof this.engine.seek !== 'function') return false;
      this.engine.seek(Math.max(0, Math.min(1, targetT)));
      return true;
    },
    'reset-vars': function () {
      if (typeof this.engine.resetVars === 'function') this.engine.resetVars();
      return true;
    },
    'reset': function () {
      if (typeof this.engine.resetVars === 'function') this.engine.resetVars();
      if (typeof this.engine.resetCamera === 'function') this.engine.resetCamera();
      return true;
    },
    'reset-camera': function () {
      if (typeof this.engine.resetCamera === 'function') this.engine.resetCamera();
      return true;
    },
    'reset-drop-zones': function (g) {
      const svg = this.stageSvg;
      if (!svg || typeof svg.querySelectorAll !== 'function') return false;
      const pieceSel = String(g.pieces || g.resetTarget || '[data-ast-locked], [data-ast-placed], [data-ast-init-transform]').trim();
      let pieces = [];
      try { pieces = svg.querySelectorAll(pieceSel); } catch (_) { pieces = []; }
      for (let i = 0; i < pieces.length; i++) {
        const el = pieces[i];
        if (!el) continue;
        if (typeof el.removeAttribute === 'function') {
          el.removeAttribute('data-ast-locked');
          el.removeAttribute('data-ast-placed');
        }
        if (el.classList) el.classList.remove('ast-drop-locked');
        if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-ast-init-transform')) {
          const initTr = el.getAttribute('data-ast-init-transform') || '';
          if (initTr) el.setAttribute('transform', initTr);
          else if (typeof el.removeAttribute === 'function') el.removeAttribute('transform');
        }
        if (el.style) el.style.cursor = 'grab';
      }
      const zoneSel = String(g.zones || '[data-ast-occupied]').trim();
      let zones = [];
      try { zones = svg.querySelectorAll(zoneSel); } catch (_) { zones = []; }
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (z && typeof z.removeAttribute === 'function') z.removeAttribute('data-ast-occupied');
        if (z && z.classList) z.classList.remove('ast-drop-zone-active');
      }
      if (this.engine && this.engine.vars) {
        if (g.countVar && (g.countVar in this.engine.vars)) this._writeEngineVar(g.countVar, 0);
        if (g.dropVar && (g.dropVar in this.engine.vars)) this._writeEngineVar(g.dropVar, '');
        if (g.missVar && (g.missVar in this.engine.vars)) this._writeEngineVar(g.missVar, 0);
        if (g.hoverZoneVar && (g.hoverZoneVar in this.engine.vars)) this._writeEngineVar(g.hoverZoneVar, 0);
      }
      if (typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
      return true;
    },
    'stop-speech': function () {
      if (typeof this.engine.stopSpeech === 'function') {
        this.engine.stopSpeech();
      } else if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      if (typeof this.engine.notifyParent === 'function') {
        this.engine.notifyParent({ type: 'SPEECH_END' });
      }
      return true;
    },
    'navigate': function (g, matchedEl, attrVal, scene) {
      const route = String(g.route || attrVal || '').trim();
      return route ? this._emitSiteDirective({ action: 'navigate', route }, scene) : false;
    },
    'load-cartridge': function (g, matchedEl, attrVal, scene) {
      const presetId = String(g.preset || g.presetId || attrVal || '').trim();
      return presetId ? this._emitSiteDirective({ action: 'load_cartridge', presetId, autoplay: Boolean(g.autoplay) }, scene) : false;
    },
    'toggle-bsl': function (g, matchedEl, attrVal, scene) {
      const directive = { action: 'toggle_bsl' };
      if (typeof g.enabled === 'boolean') directive.enabled = g.enabled;
      return this._emitSiteDirective(directive, scene);
    },
    'toggle-sound': function (g, matchedEl, attrVal, scene) {
      const directive = { action: 'toggle_sound' };
      if (typeof g.enabled === 'boolean') directive.enabled = g.enabled;
      return this._emitSiteDirective(directive, scene);
    },
    'open-tutor': function (g, matchedEl, attrVal, scene) {
      let prompt = typeof g.prompt === 'string' ? g.prompt : '';
      if (!prompt && g.speakVar && this.engine.vars && this.engine.vars[g.speakVar]) prompt = String(this.engine.vars[g.speakVar]);
      if (!prompt && attrVal !== undefined) prompt = String(attrVal);
      return this._emitSiteDirective({ action: 'open_tutor', prompt }, scene);
    },
    'set-render-mode': function (g, matchedEl, attrVal, scene) {
      const mode = String(g.mode || g.renderMode || attrVal || '').trim();
      return mode ? this._emitSiteDirective({ action: 'set_render_mode', mode }, scene) : false;
    },
    'site-directive': function (g, matchedEl, attrVal, scene) {
      const subAction = String(g.directive || '').trim().replace(/-/g, '_');
      if (!subAction) return false;
      const directive = { action: subAction };
      if (g.route) directive.route = String(g.route);
      if (g.preset || g.presetId) directive.presetId = String(g.preset || g.presetId);
      if (typeof g.enabled === 'boolean') directive.enabled = g.enabled;
      if (g.mode || g.renderMode) directive.mode = String(g.mode || g.renderMode);
      if (g.prompt) directive.prompt = String(g.prompt);
      if (g.selector) directive.selector = String(g.selector);
      return this._emitSiteDirective(directive, scene);
    },
    'spawn': function (g, matchedEl, attrVal) {
      const poolId = String(g.pool || attrVal || '').trim();
      if (!poolId || !this.engine.arcade || typeof this.engine.arcade.spawn !== 'function') return false;
      this.engine.arcade.spawn(poolId, {
        x: g.x, y: g.y, vx: g.vx, vy: g.vy, ttl: g.ttl, hp: g.hp, radius: g.radius, rot: g.rot, scale: g.scale
      });
      return true;
    },
    'despawn': function (g, matchedEl, attrVal) {
      const poolId = String(g.pool || attrVal || '').trim();
      if (!poolId || !this.engine.arcade || typeof this.engine.arcade.despawnAll !== 'function') return false;
      return this.engine.arcade.despawnAll(poolId);
    },
    'grid-set': function (g, matchedEl) {
      const gridId = String(g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-grid-id')) || '').trim();
      if (!gridId || !this.engine.arcade) return false;
      const col = Number(g.col !== undefined ? g.col : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-col') : NaN));
      const row = Number(g.row !== undefined ? g.row : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-row') : NaN));
      if (!Number.isFinite(col) || !Number.isFinite(row)) return false;
      const cellVal = g.val !== undefined ? Number(g.val) : 1;
      return this.engine.arcade.setCell(gridId, col, row, Number.isFinite(cellVal) ? cellVal : 1);
    },
    'grid-toggle': function (g, matchedEl) {
      const gridId = String(g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-grid-id')) || '').trim();
      if (!gridId || !this.engine.arcade) return false;
      const col = Number(g.col !== undefined ? g.col : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-col') : NaN));
      const row = Number(g.row !== undefined ? g.row : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-row') : NaN));
      if (!Number.isFinite(col) || !Number.isFinite(row)) return false;
      return this.engine.arcade.toggleCell(gridId, col, row);
    },
    'grid-step': function (g, matchedEl, attrVal) {
      const gridId = String(g.grid || attrVal || '').trim();
      if (!gridId || !this.engine.arcade || typeof this.engine.arcade.stepGrid !== 'function') return false;
      return this.engine.arcade.stepGrid(gridId);
    },
    'grid-clear': function (g, matchedEl, attrVal) {
      const gridId = String(g.grid || attrVal || '').trim();
      if (!gridId || !this.engine.arcade || typeof this.engine.arcade.clearGrid !== 'function') return false;
      return this.engine.arcade.clearGrid(gridId);
    },
    'clip-play': function (g, matchedEl, attrVal) {
      const clipId = String(g.clip || attrVal || '').trim();
      if (!clipId || !this.engine.arcade || typeof this.engine.arcade.controlClip !== 'function') return false;
      return this.engine.arcade.controlClip(clipId, 'play', 0);
    },
    'clip-stop': function (g, matchedEl, attrVal) {
      const clipId = String(g.clip || attrVal || '').trim();
      if (!clipId || !this.engine.arcade || typeof this.engine.arcade.controlClip !== 'function') return false;
      return this.engine.arcade.controlClip(clipId, 'stop', 0);
    },
    'clip-goto': function (g, matchedEl, attrVal) {
      const clipId = String(g.clip || attrVal || '').trim();
      if (!clipId || !this.engine.arcade || typeof this.engine.arcade.controlClip !== 'function') return false;
      const frame = g.frame !== undefined ? Number(g.frame) : (g.val !== undefined ? Number(g.val) : 0);
      return this.engine.arcade.controlClip(clipId, 'goto', frame);
    },
    'timeline-play': _handleTimelineAction,
    'timeline-stop': _handleTimelineAction,
    'timeline-toggle': _handleTimelineAction,
    'timeline-goto': _handleTimelineAction,
    'timeline-next': _handleTimelineAction,
    'timeline-prev': _handleTimelineAction,
    'map-select': _handleInteractiveMapAction,
    'map-layer': _handleInteractiveMapAction,
    'map-mode': _handleInteractiveMapAction,
    'map-zoom': _handleInteractiveMapAction,
    'map-cycle': _handleInteractiveMapAction,
    'map-speak': _handleInteractiveMapAction,
    'map-quiz-style': _handleInteractiveMapAction,
    'map-quiz-hint': _handleInteractiveMapAction,
    'map-quiz-next': _handleInteractiveMapAction,
    'map-quiz-restart': _handleInteractiveMapAction
  });

  /**
   * Executes pure declarative AST actions natively in JS via O(1) dispatch (zero inline JS in .ast files).
   * Returns true if the action was handled so legacy bare-:var fallbacks don't double-apply.
   */
  function _executeDeclarativeAction(g, matchedEl, attrVal, scene) {
    if (!g || !g.action || !this.engine) return false;
    const action = g.action;

    // 0. Check extensible Action Registry (instance or global plugin handlers)
    const globalCustom = _resolveGlobalCustomActions(this);
    const customHandler = (this._customActions && this._customActions.get(action))
      || (globalCustom && globalCustom.get(action));
    if (typeof customHandler === 'function') {
      return customHandler.call(this, g, scene, this, matchedEl, attrVal) !== false;
    }

    // 1. O(1) Core Action Jump Table
    const coreHandler = CORE_ACTION_HANDLERS[action];
    if (typeof coreHandler === 'function') {
      return coreHandler.call(this, g, matchedEl, attrVal, scene);
    }

    return false;
  }

  function _applyGesturePress(g, matchedEl, scene, audioQueue = null, isNestedStep = false) {
    if (!this.engine || !this.engine.vars) return false;
    const attrVal = this._readMatchedElementAttr(g, matchedEl);
    if (!this._evalGestureGuard(g, matchedEl, attrVal)) {
      return false;
    }
    if (!this._checkGesturePolicyGate(g, isNestedStep ? 'step' : 'press')) {
      return false;
    }

    let changed = false;
    let exprConsumedBySetVar = false;

    // 1. Native JS execution of pure declarative AST actions (:action "step-slide", "goto-slide", etc.)
    const actionHandled = this._executeDeclarativeAction(g, matchedEl, attrVal, scene);
    if (actionHandled) {
      changed = true;
    }

    const toggleKey = g.toggleVar || g.toggle;
    const setKey = g.setVar || g.set || (!actionHandled && g.var && (g.val !== undefined || g.fromAttr !== undefined || g.valExpr !== undefined || g.expr !== undefined || attrVal !== undefined) ? g.var : null);
    const stepKey = g.stepVar || (typeof g.step === 'string' ? g.step : null) || (!actionHandled && !setKey && g.var && g.delta !== undefined ? g.var : null);
    const holdKey = g.holdVar;

    if (toggleKey) {
      const cur = this.engine.vars[toggleKey];
      if (g.onVal !== undefined || g.offVal !== undefined) {
        const onVal = g.onVal !== undefined ? g.onVal : 1;
        const offVal = g.offVal !== undefined ? g.offVal : 0;
        const isOn = cur === onVal || (typeof cur === 'number' && typeof onVal === 'number' && cur >= onVal && onVal > offVal);
        this._writeEngineVar(toggleKey, isOn ? offVal : onVal);
      } else {
        this._writeEngineVar(toggleKey, !cur);
      }
      changed = true;
    }
    if (setKey) {
      let val = g.val;
      if (g.fromAttr && matchedEl && typeof matchedEl.getAttribute === 'function') {
        const fromVal = matchedEl.getAttribute(g.fromAttr);
        if (fromVal !== null) {
          const curVal = this.engine && this.engine.vars ? this.engine.vars[setKey] : undefined;
          const trimmed = String(fromVal).trim();
          val = (typeof curVal === 'number' && /^-?\d+(?:\.\d+)?$/.test(trimmed)) ? Number(trimmed) : fromVal;
        }
      } else if (attrVal !== undefined) {
        val = attrVal;
      }
      if (g.valExpr || g._compiledValFn) {
        try {
          val = this._evalGestureExpr(g.valExpr, matchedEl, attrVal, true, g._compiledValFn || null);
        } catch (err) {
          console.warn('[SiteGestures] Gesture :val-expr error:', g.valExpr, err);
        }
      } else if (val === undefined && g.expr) {
        try {
          val = this._evalGestureExpr(g.expr, matchedEl, attrVal, true);
          exprConsumedBySetVar = true;
        } catch (err) {
          // Fall through to statement execution below if expr wasn't a pure expression
        }
      }
      if (val !== undefined) {
        this._writeEngineVar(setKey, val);
        changed = true;
      }
    }
    if (holdKey) {
      const activeVal = g.val !== undefined ? g.val : true;
      const holdId = _gestureHoldId(g);
      const motorAssistLatch = Boolean(this.gesturePolicy && this.gesturePolicy.motorAssist === true && g.latch !== false);
      if (motorAssistLatch) {
        if (!this._latchedHolds) this._latchedHolds = new Map();
        if (this._latchedHolds.has(holdId)) {
          // Second press unlatches cleanly back to releaseVal
          this._latchedHolds.delete(holdId);
          this._releaseHoldForGesture(g);
          if (typeof this.announceLive === 'function') {
            this.announceLive(`${g.label || holdKey} released`, { immediate: true });
          }
          changed = true;
        } else {
          let entry = this._activeHoldVars.get(holdKey);
          if (!entry) {
            entry = {
              gestures: new Map(),
              releaseVal: this._resolveHoldReleaseValue(scene, g, holdKey)
            };
            this._activeHoldVars.set(holdKey, entry);
          }
          entry.gestures.set(holdId, activeVal);
          this._latchedHolds.set(holdId, { gesture: g, holdVar: holdKey });
          this._writeEngineVar(holdKey, activeVal);
          if (typeof this.announceLive === 'function') {
            this.announceLive(`${g.label || holdKey} latched on`, { immediate: true });
          }
          changed = true;
        }
      } else {
        let entry = this._activeHoldVars.get(holdKey);
        if (!entry) {
          entry = {
            gestures: new Map(),
            releaseVal: this._resolveHoldReleaseValue(scene, g, holdKey)
          };
          this._activeHoldVars.set(holdKey, entry);
        }
        entry.gestures.set(holdId, activeVal);
        this._writeEngineVar(holdKey, activeVal);
        changed = true;
      }
    }
    if (stepKey) {
      const cur = typeof this.engine.vars[stepKey] === 'number' ? this.engine.vars[stepKey] : 0;
      const delta = typeof g.delta === 'number' ? g.delta : 1;
      const { min, max } = this._resolveVarBounds(scene, g, stepKey);
      const next = Math.max(min, Math.min(max, cur + delta));
      this._writeEngineVar(stepKey, next);
      changed = true;
    }
    if (changed && typeof this.engine.updateComputedVars === 'function') {
      this.engine.updateComputedVars(this.engine.progress || 0);
    }
    if (g.expr && !exprConsumedBySetVar) {
      try {
        _getCachedLegacyExprFn(g.expr, false)(
          this.engine.vars,
          matchedEl,
          this.engine,
          this.engine.computed || {},
          attrVal
        );
        if (typeof this.engine.updateComputedVars === 'function') {
          this.engine.updateComputedVars(this.engine.progress || 0);
        }
        changed = true;
      } catch (err) {
        console.warn('[SiteGestures] Gesture expr error:', g.expr, err);
      }
    }

    let toneSpec = g.tone;
    if (g.toneExpr || g._compiledToneFn) {
      try {
        const evaluatedTone = this._evalGestureExpr(g.toneExpr, matchedEl, attrVal, true, g._compiledToneFn || null);
        if (evaluatedTone !== undefined && evaluatedTone !== null) {
          toneSpec = String(evaluatedTone);
        }
      } catch (err) {
        console.warn('[SiteGestures] Gesture :tone-expr error:', g.toneExpr, err);
      }
    }
    if (toneSpec) {
      if (Array.isArray(audioQueue)) {
        audioQueue.push({ toneSpec });
      } else {
        this._playToneSpec(toneSpec);
      }
    }

    let speakText = g.speak;
    if (!speakText && g.speakAttr && matchedEl && typeof matchedEl.getAttribute === 'function') {
      const attrSpeech = matchedEl.getAttribute(g.speakAttr);
      if (attrSpeech !== null && String(attrSpeech).trim() !== '') {
        speakText = String(attrSpeech);
      }
    }
    const readSpeechStateVar = (key) => {
      if (!key) return undefined;
      if (this.engine.computed && this.engine.computed[key] !== undefined && this.engine.computed[key] !== null) {
        return this.engine.computed[key];
      }
      return this.engine.vars[key];
    };
    if (!speakText && g.speakVar) {
      const vSpeech = readSpeechStateVar(g.speakVar);
      if (vSpeech !== undefined && vSpeech !== null && String(vSpeech).trim() !== '') {
        speakText = String(vSpeech);
      }
    }
    if (!speakText && g.fallbackVar) {
      const fSpeech = readSpeechStateVar(g.fallbackVar);
      if (fSpeech !== undefined && fSpeech !== null && String(fSpeech).trim() !== '') {
        speakText = String(fSpeech);
      }
    }
    if (g.speakExpr || g._compiledSpeakFn) {
      try {
        const evaluatedSpeak = this._evalGestureExpr(g.speakExpr, matchedEl, attrVal, true, g._compiledSpeakFn || null);
        if (evaluatedSpeak !== undefined && evaluatedSpeak !== null) {
          speakText = String(evaluatedSpeak);
        }
      } catch (err) {
        console.warn('[SiteGestures] Gesture :speak-expr error:', g.speakExpr, err);
      }
    }
    if (speakText) {
      const speechOpts = {};
      if (typeof g.speakLang === 'string' && g.speakLang.trim()) {
        speechOpts.lang = g.speakLang.trim();
      }
      if (typeof g.speakLangVar === 'string' && g.speakLangVar.trim()) {
        const dynLang = readSpeechStateVar(g.speakLangVar.trim());
        if (typeof dynLang === 'string' && dynLang.trim()) {
          speechOpts.lang = dynLang.trim();
        }
      }
      if (typeof g.speakRate === 'number' && Number.isFinite(g.speakRate)) {
        speechOpts.rate = g.speakRate;
      }
      if (g.speakRateVar) {
        const dynRate = readSpeechStateVar(g.speakRateVar);
        if (typeof dynRate === 'number' && Number.isFinite(dynRate)) {
          speechOpts.rate = dynRate;
        }
      }
      if (typeof g.speakPitch === 'number') {
        speechOpts.pitch = g.speakPitch;
      }
      if (Array.isArray(audioQueue)) {
        audioQueue.push({ speakText, speechOpts });
      } else {
        this._speakGestureText(speakText, speechOpts);
      }
    }

    if (Array.isArray(g.steps) && g.steps.length > 0) {
      for (let si = 0; si < g.steps.length; si++) {
        if (_executeGestureStep.call(this, g.steps[si], matchedEl, attrVal, scene, audioQueue)) {
          changed = true;
        }
      }
      if (changed && typeof this.engine.updateComputedVars === 'function') {
        this.engine.updateComputedVars(this.engine.progress || 0);
      }
    }

    return changed;
  }

  function _applyContinuousGestureStep(g, scene, dtSec, matchedEl = null) {
    if (!this.engine || !this.engine.vars) return false;
    let changed = false;

    if (g.holdVar) {
      const holdVal = g.val !== undefined ? g.val : true;
      if (this.engine.vars[g.holdVar] !== holdVal) {
        this._writeEngineVar(g.holdVar, holdVal);
        changed = true;
      }
    }

    // When discrete :repeat-ms is active, stepping is handled at exact cadence in stepHoldLoop
    if (!(typeof g.repeatMs === 'number' && g.repeatMs > 0)) {
      const stepKey = g.stepVar || (typeof g.step === 'string' ? g.step : null) || (!g.setVar && g.var && g.delta !== undefined ? g.var : null);
      if (stepKey) {
        const cur = typeof this.engine.vars[stepKey] === 'number' ? this.engine.vars[stepKey] : 0;
        const delta = typeof g.delta === 'number' ? g.delta : 1;
        const stepIncrement = typeof g.rate === 'number' ? (g.rate * dtSec) : (delta * dtSec * 3.5);
        const { min, max } = this._resolveVarBounds(scene, g, stepKey);
        const next = Math.max(min, Math.min(max, cur + stepIncrement));
        if (next !== cur) {
          this._writeEngineVar(stepKey, next);
          changed = true;
        }
      }
    }

    if (g.expr && (g.type === 'holdable' || g.hold === true)) {
      if (this.engine.strictSandbox) {
        console.warn('[SiteGestures][Sandbox] Blocked legacy JS holdable :expr in strictSandbox mode.');
      } else {
        try {
          _getCachedLegacyHoldFn(g.expr)(
            this.engine.vars,
            matchedEl,
            this.engine,
            dtSec,
            this.engine.computed || {}
          );
          if (typeof this.engine.updateComputedVars === 'function') {
            this.engine.updateComputedVars(this.engine.progress || 0);
          }
          changed = true;
        } catch (err) {
          console.warn('[SiteGestures] Hold expr error:', g.expr, err);
        }
      }
    }

    return changed;
  }

  function _gestureHoldId(g) {
    if (!g) return '';
    if (g._holdId) return g._holdId;
    return `${g.type || ''}|${g.code || ''}|${g.key || ''}|${g.target || ''}|${g.holdVar || ''}|${g.val !== undefined ? String(g.val) : ''}`;
  }

  function _releaseHoldForGesture(g, forceRelease = false) {
    if (!g || !g.holdVar) return false;
    const holdId = _gestureHoldId(g);
    // Under Motor-Assist latch lowering, pointerup/keyup preserves the latched hold until pressed again or cancelled
    if (!forceRelease && this._latchedHolds && this._latchedHolds.has(holdId)) {
      return false;
    }
    const entry = this._activeHoldVars.get(g.holdVar);
    if (!entry) return false;
    if (!entry.gestures.delete(holdId)) return false;
    if (entry.gestures.size === 0) {
      this._activeHoldVars.delete(g.holdVar);
      this._writeEngineVar(g.holdVar, entry.releaseVal);
      return true;
    }
    // Another input is still holding the same holdVar — restore its active value immediately
    let fallbackVal;
    for (const val of entry.gestures.values()) {
      fallbackVal = val;
    }
    if (this.engine && this.engine.vars && this.engine.vars[g.holdVar] !== fallbackVal) {
      this._writeEngineVar(g.holdVar, fallbackVal);
      return true;
    }
    return false;
  }

  function _releasePointerEntry(pointerId) {
    const entry = this._heldPointerEntries.get(pointerId);
    if (!entry) return false;
    this._heldPointerEntries.delete(pointerId);
    let resetOccurred = false;
    for (let i = 0; i < entry.gestures.length; i++) {
      if (this._releaseHoldForGesture(entry.gestures[i])) {
        resetOccurred = true;
      }
    }
    if (this._heldKeys.size === 0 && (!this._heldKeyMeta || this._heldKeyMeta.size === 0) && this._heldPointerEntries.size === 0) {
      this._stopHoldLoop();
    }
    return resetOccurred;
  }

  function _releaseAllHeldInputs(resetHoldVars = true) {
    this._heldKeys.clear();
    this._heldKeyCodeMap.clear();
    if (this._heldKeyMeta) this._heldKeyMeta.clear();
    this._heldPointerEntries.clear();
    if (this._latchedHolds) this._latchedHolds.clear();

    let resetOccurred = false;
    if (resetHoldVars && this._activeHoldVars.size > 0) {
      for (const [varName, entry] of this._activeHoldVars.entries()) {
        this._writeEngineVar(varName, entry.releaseVal);
        resetOccurred = true;
      }
    }
    this._activeHoldVars.clear();
    this._stopHoldLoop();

    if (resetOccurred && this.engine && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }
  }

  function _ensureHoldLoop() {
    if (this._holdRafId !== null) return;
    const hasKeys = this._heldKeys.size > 0 || (this._heldKeyMeta && this._heldKeyMeta.size > 0);
    if (!hasKeys && this._heldPointerEntries.size === 0) return;
    if (typeof requestAnimationFrame === 'undefined') return;
    this._holdLastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._holdRafId = requestAnimationFrame(this._runHoldLoop);
  }

  function _stopHoldLoop() {
    if (this._holdRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this._holdRafId);
    }
    this._holdRafId = null;
    this._holdLastTs = 0;
  }

  function _resolveGestureHoldDelayMs(g, isDiscreteRepeat) {
    if (typeof g.holdDelayMs === 'number' && Number.isFinite(g.holdDelayMs) && g.holdDelayMs >= 0) {
      return g.holdDelayMs;
    }
    if (isDiscreteRepeat) return 160;
    if (g.type === 'clickable' && !g.holdVar && g.hold !== true) return 160;
    return 0;
  }

  /**
   * Advances all currently held keyboard & pointer gestures by dtMs (zero per-tick allocations).
   * Supports both fixed-cadence discrete repeat (:hold-delay-ms + :repeat-ms) and continuous stepping.
   */
  function stepHoldLoop(dtMs) {
    const clampedMs = typeof dtMs === 'number' && Number.isFinite(dtMs)
      ? Math.min(50, Math.max(0.5, dtMs))
      : (1000 / 60);
    const dtSec = clampedMs / 1000;

    const hasKeyMeta = Boolean(this._heldKeyMeta && this._heldKeyMeta.size > 0);
    if (!hasKeyMeta && this._heldKeys.size === 0 && this._heldPointerEntries.size === 0) {
      return false;
    }

    const scene = this.engine && this.engine.scene;
    if (!scene || !this.engine || !this.engine.vars) {
      this._stopHoldLoop();
      return false;
    }

    let changed = false;

    // 1. Held keyboard gestures (O(heldKeys) via _heldKeyMeta; fallback to _heldKeys scan for legacy tests)
    if (hasKeyMeta) {
      for (const [g, meta] of this._heldKeyMeta.entries()) {
        const prevElapsed = meta.elapsedMs;
        meta.elapsedMs = prevElapsed + clampedMs;
        const isRepeat = typeof g.repeatMs === 'number' && g.repeatMs > 0;
        const delayMs = _resolveGestureHoldDelayMs(g, isRepeat);

        if (isRepeat) {
          if (g.holdVar) {
            const holdVal = g.val !== undefined ? g.val : true;
            if (this.engine.vars[g.holdVar] !== holdVal) {
              this._writeEngineVar(g.holdVar, holdVal);
              changed = true;
            }
          }
          if (meta.elapsedMs >= delayMs) {
            const activeDt = prevElapsed < delayMs ? (meta.elapsedMs - delayMs) : clampedMs;
            meta.repeatAccMs += activeDt;
            let guard = 0;
            while (meta.repeatAccMs + 1e-6 >= g.repeatMs && guard < 4) {
              meta.repeatAccMs = Math.max(0, meta.repeatAccMs - g.repeatMs);
              if (this._applyGesturePress(g, null, scene, null)) {
                changed = true;
              }
              guard++;
            }
          }
        } else if (meta.elapsedMs >= delayMs || g.holdVar) {
          const isContinuous = Boolean(g.holdVar || ((g.stepVar || typeof g.step === 'string') && g.hold !== false));
          if (isContinuous && this._applyContinuousGestureStep(g, scene, dtSec, null)) {
            changed = true;
          }
        }
      }
    } else if (this._heldKeys.size > 0) {
      const keyGestures = typeof this._getSceneGestureCache === 'function'
        ? this._getSceneGestureCache(scene).keys
        : this._getNormalizedSceneGestures(scene);
      for (let i = 0; i < keyGestures.length; i++) {
        const g = keyGestures[i];
        if (g.type !== 'key') continue;
        const keyMatched = this._heldKeys.has(g.code) ||
          this._heldKeys.has(g.key) ||
          (typeof g.key === 'string' && g.key.length === 1 && this._heldKeys.has(g.key.toLowerCase()));
        if (!keyMatched) continue;
        const isContinuous = Boolean(g.holdVar || ((g.stepVar || typeof g.step === 'string') && g.hold !== false));
        if (isContinuous && this._applyContinuousGestureStep(g, scene, dtSec, null)) {
          changed = true;
        }
      }
    }

    // 2. Held pointer & focused-keyboard SVG button entries
    if (this._heldPointerEntries.size > 0) {
      for (const entry of this._heldPointerEntries.values()) {
        const prevElapsed = typeof entry.elapsedMs === 'number' ? entry.elapsedMs : 0;
        const nextElapsed = prevElapsed + clampedMs;
        entry.elapsedMs = nextElapsed;
        const repeatAccs = entry.repeatAccMs;

        for (let i = 0; i < entry.gestures.length; i++) {
          const g = entry.gestures[i];
          const matchedEl = entry.matchedEls ? entry.matchedEls[i] : null;
          const isRepeat = typeof g.repeatMs === 'number' && g.repeatMs > 0;
          const delayMs = _resolveGestureHoldDelayMs(g, isRepeat);

          if (isRepeat) {
            if (g.holdVar) {
              const holdVal = g.val !== undefined ? g.val : true;
              if (this.engine.vars[g.holdVar] !== holdVal) {
                this._writeEngineVar(g.holdVar, holdVal);
                changed = true;
              }
            }
            if (nextElapsed >= delayMs) {
              const activeDt = prevElapsed < delayMs ? (nextElapsed - delayMs) : clampedMs;
              let acc = (repeatAccs ? repeatAccs[i] : 0) + activeDt;
              let guard = 0;
              while (acc + 1e-6 >= g.repeatMs && guard < 4) {
                acc = Math.max(0, acc - g.repeatMs);
                if (this._applyGesturePress(g, matchedEl, scene, null)) {
                  changed = true;
                }
                guard++;
              }
              if (repeatAccs) repeatAccs[i] = acc;
            }
          } else {
            const hasStep = Boolean(g.stepVar || typeof g.step === 'string');
            const wantsContinuous = Boolean(
              g.holdVar ||
              g.type === 'holdable' ||
              g.hold === true ||
              (hasStep && g.hold !== false && nextElapsed >= delayMs)
            );
            if (wantsContinuous && this._applyContinuousGestureStep(g, scene, dtSec, matchedEl)) {
              changed = true;
            }
          }
        }
      }
    }

    if (changed && typeof this.engine.applyBindings === 'function') {
      this.engine.applyBindings(this.engine.progress || 0, 0, false);
    }

    return changed;
  }

  function _runHoldLoop(ts) {
    this._holdRafId = null;
    const now = ts || (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const dtMs = this._holdLastTs ? Math.min(50, Math.max(1, now - this._holdLastTs)) : (1000 / 60);
    this._holdLastTs = now;

    const hasKeys = this._heldKeys.size > 0 || (this._heldKeyMeta && this._heldKeyMeta.size > 0);
    if (!hasKeys && this._heldPointerEntries.size === 0) {
      return;
    }

    this.stepHoldLoop(dtMs);

    const stillHasKeys = this._heldKeys.size > 0 || (this._heldKeyMeta && this._heldKeyMeta.size > 0);
    if (stillHasKeys || this._heldPointerEntries.size > 0) {
      this._holdRafId = requestAnimationFrame(this._runHoldLoop);
    } else {
      this._stopHoldLoop();
    }
  }

  function _gestureMatchesKey(g, e) {
    if (!g) return false;
    if (g.code && e.code && g.code === e.code) return true;
    if (g.key && e.key) {
      if (g.key === e.key) return true;
      if (g.key === '[A-Z]' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /^[a-zA-Z]$/.test(e.key)) {
        return true;
      }
      if (g.key === '[0-9]' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /^[0-9]$/.test(e.key)) {
        return true;
      }
      if (g.key.length === 1 && e.key.length === 1 && g.key.toLowerCase() === e.key.toLowerCase()) {
        return true;
      }
    }
    return false;
  }

  function _ensureInteractiveSimPlaying() {
    if (
      this.engine &&
      !this.engine.isPlaying &&
      this.engine.isContinuousSim &&
      Array.isArray(this.engine.activeVarBindings) &&
      this.engine.activeVarBindings.length > 0 &&
      typeof this.engine.play === 'function'
    ) {
      this.engine.play();
    }
  }

  const ASTGesturesActions = {
    _resolveVarBounds,
    _resolveHoldReleaseValue,
    _writeEngineVar,
    _speakGestureText,
    _playNamedTone,
    playAudioTone,
    playValueTone,
    announceLive,
    _playToneSpec,
    _flushPendingTouchAudio,
    handleTouchEnd,
    _readMatchedElementAttr,
    _evalGestureExpr,
    _evalConditionExpr,
    _evalGestureGuard,
    _checkGesturePolicyGate,
    _executeGestureStep,
    _emitSiteDirective,
    _executeDeclarativeAction,
    _applyGesturePress,
    _applyContinuousGestureStep,
    _releaseHoldForGesture,
    _releasePointerEntry,
    _releaseAllHeldInputs,
    _ensureHoldLoop,
    _stopHoldLoop,
    stepHoldLoop,
    _runHoldLoop,
    _gestureMatchesKey,
    _ensureInteractiveSimPlaying
  };

  global.ASTGesturesActions = ASTGesturesActions;
  if (typeof window !== 'undefined') window.ASTGesturesActions = ASTGesturesActions;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesActions;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
