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

  function _playToneSpec(toneSpec, toneOpts) {
    if (!toneSpec || typeof this.playAudioTone !== 'function') return;
    let raw = String(toneSpec).trim();
    if (!raw) return;

    // Resolve reusable sound assets stored in the Unified Asset Vault ("vault:<id>")
    if (raw.toLowerCase().startsWith('vault:')) {
      const vaultStore = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
      const asset = vaultStore && typeof vaultStore.getVaultAssetSync === 'function'
        ? vaultStore.getVaultAssetSync(raw)
        : null;
      if (!asset || asset.kind !== 'sound' || !asset.payload) return;
      raw = String(asset.payload).trim();
      if (!raw) return;
    }

    // Support compact procedural synth patches & lifted melodies ("patch:..." / "melody:...")
    if (raw.startsWith('patch:') || raw.startsWith('melody:')) {
      const noteVar = toneOpts && toneOpts.noteVar ? String(toneOpts.noteVar) : '';
      const existingSynth = global.ASTAudioSynth || (typeof window !== 'undefined' ? window.ASTAudioSynth : null);

      // Re-clicking an active melody button toggles playback off cleanly
      if (
        raw.startsWith('melody:') &&
        noteVar &&
        this.engine &&
        this.engine.vars &&
        Number(this.engine.vars[noteVar] || 0) > 0
      ) {
        if (existingSynth && typeof existingSynth.stopActiveMelody === 'function') {
          existingSynth.stopActiveMelody();
        }
        this.engine.vars[noteVar] = 0;
        if (typeof this.engine.updateComputedVars === 'function') this.engine.updateComputedVars(this.engine.progress || 0);
        if (typeof this.engine.applyBindings === 'function') this.engine.applyBindings(this.engine.progress || 0);
        return;
      }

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

      const setNoteIdx = (val) => {
        if (!noteVar || !this.engine || !this.engine.vars) return;
        this.engine.vars[noteVar] = val;
        if (typeof this.engine.updateComputedVars === 'function') this.engine.updateComputedVars(this.engine.progress || 0);
        if (typeof this.engine.applyBindings === 'function') this.engine.applyBindings(this.engine.progress || 0);
      };

      const runWithSynth = (synth) => {
        if (!synth || typeof synth.playSpec !== 'function') return;
        const schedule = (ctx) => {
          try {
            synth.playSpec(ctx, raw, {
              volume: volScale,
              ...(noteVar ? {
                onNote: (idx) => setNoteIdx(idx + 1),
                onEnd: () => setNoteIdx(0),
              } : {}),
            });
          } catch {}
        };
        try {
          if (this.engine && this.engine.audioSynth && typeof this.engine.audioSynth.withRunningContext === 'function') {
            this.engine.audioSynth.unlock();
            this.engine.audioSynth.withRunningContext(schedule);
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
            schedule(this.audioCtx);
          } else if (this.audioCtx.state === 'suspended' || this.audioCtx.state === 'interrupted') {
            const ctx = this.audioCtx;
            ctx.resume().then(() => {
              if (ctx.state === 'running') schedule(ctx);
            }).catch(() => {});
          }
        } catch {}
      };

      if (existingSynth) {
        runWithSynth(existingSynth);
      } else {
        const loader = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
        if (loader && typeof loader.ensureAudioSynth === 'function') {
          loader.ensureAudioSynth().then(runWithSynth).catch(() => {});
        }
      }
      return;
    }

    const freqs = raw.split(',');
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
        this._playToneSpec(item.toneSpec, item.toneOpts);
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
    'map-speak',
    'viewport-zoom',
    'viewport-pan',
    'viewport-focus',
    'viewport-reset',
    'fx-set',
    'fx-cycle',
    'fx-clear',
    'text-blur'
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

  // =========================================================================
  // Shared Pure-SVG Viewport Helper (used by native scroll-viewport skill & AVM2 scrollRect)
  // =========================================================================
  const SVG_NS_VP = 'http://www.w3.org/2000/svg';

  function _clampViewportPan(panX, panY, width, height, zoom) {
    const z = Number.isFinite(Number(zoom)) ? Math.max(1, Number(zoom)) : 1;
    const w = Number.isFinite(Number(width)) && Number(width) > 0 ? Number(width) : 800;
    const h = Number.isFinite(Number(height)) && Number(height) > 0 ? Number(height) : 480;
    const maxPanX = (w * (z - 1)) * 0.5;
    const maxPanY = (h * (z - 1)) * 0.5;
    const nx = Number.isFinite(Number(panX)) ? Math.max(-maxPanX, Math.min(maxPanX, Number(panX))) : 0;
    const ny = Number.isFinite(Number(panY)) ? Math.max(-maxPanY, Math.min(maxPanY, Number(panY))) : 0;
    return { x: (Math.round(nx * 10) / 10) || 0, y: (Math.round(ny * 10) / 10) || 0, maxPanX, maxPanY };
  }

  function _syncViewportClipRect(doc, defsEl, stateRef, clipId, rect, extraAttrs) {
    if (!doc || !defsEl || !rect) return stateRef || null;
    const ref = stateRef && typeof stateRef === 'object' ? stateRef : {};
    if (!ref.clipPathEl) {
      const cp = doc.createElementNS(SVG_NS_VP, 'clipPath');
      cp.setAttribute('id', clipId);
      if (extraAttrs && typeof extraAttrs === 'object') {
        const keys = Object.keys(extraAttrs);
        for (let i = 0; i < keys.length; i++) cp.setAttribute(keys[i], String(extraAttrs[keys[i]]));
      }
      const rEl = doc.createElementNS(SVG_NS_VP, 'rect');
      cp.appendChild(rEl);
      defsEl.appendChild(cp);
      ref.clipPathEl = cp;
      ref.clipRectEl = rEl;
      ref.clipPathId = clipId;
    }
    const fmt = (v) => String(Math.round((Number(v) || 0) * 100) / 100);
    ref.clipRectEl.setAttribute('x', fmt(rect.x));
    ref.clipRectEl.setAttribute('y', fmt(rect.y));
    ref.clipRectEl.setAttribute('width', fmt(Math.max(0, rect.width)));
    ref.clipRectEl.setAttribute('height', fmt(Math.max(0, rect.height)));
    if (rect.rx !== undefined && Number(rect.rx) > 0) {
      ref.clipRectEl.setAttribute('rx', fmt(rect.rx));
    }
    return ref;
  }

  const ASTViewportHelper = {
    clampPan: _clampViewportPan,
    syncClipRect: _syncViewportClipRect
  };

  function _resolveViewportSpec(scene, g) {
    let skill = null;
    if (scene && Array.isArray(scene.skills)) {
      for (let i = 0; i < scene.skills.length; i++) {
        const s = scene.skills[i];
        if (s && (s.id === 'scroll-viewport' || s.name === 'scroll-viewport')) {
          skill = s;
          break;
        }
      }
    }
    const p = (skill && skill.params) || {};
    const pick = (camel, kebab, def) => {
      if (g && g[camel] !== undefined && g[camel] !== '') return g[camel];
      if (g && g[kebab] !== undefined && g[kebab] !== '') return g[kebab];
      if (skill && skill[camel] !== undefined && skill[camel] !== '') return skill[camel];
      if (skill && skill[kebab] !== undefined && skill[kebab] !== '') return skill[kebab];
      if (p[camel] !== undefined && p[camel] !== '') return p[camel];
      if (p[kebab] !== undefined && p[kebab] !== '') return p[kebab];
      return def;
    };
    const num = (v, def) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : def;
    };
    return {
      zoomVar: String(pick('zoomVar', 'zoom-var', 'vpZoom')),
      xVar: String(pick('xVar', 'x-var', 'vpX')),
      yVar: String(pick('yVar', 'y-var', 'vpY')),
      minZoom: Math.max(0.5, num(pick('minZoom', 'min-zoom', 1.0), 1.0)),
      maxZoom: Math.max(1.0, num(pick('maxZoom', 'max-zoom', 3.0), 3.0)),
      width: num(pick('width', 'width', 800), 800),
      height: num(pick('height', 'height', 480), 480),
      cx: num(pick('cx', 'cx', 400), 400),
      cy: num(pick('cy', 'cy', 240), 240)
    };
  }

  function _handleViewportAction(g, matchedEl, attrVal, scene) {
    if (!this.engine || !this.engine.vars) return false;
    const spec = _resolveViewportSpec(scene, g);
    const vars = this.engine.vars;
    const curZoom = Number.isFinite(Number(vars[spec.zoomVar])) ? Number(vars[spec.zoomVar]) : 1.0;
    const curX = Number.isFinite(Number(vars[spec.xVar])) ? Number(vars[spec.xVar]) : 0;
    const curY = Number.isFinite(Number(vars[spec.yVar])) ? Number(vars[spec.yVar]) : 0;
    const action = g.action;

    if (action === 'viewport-reset') {
      this._writeEngineVar(spec.zoomVar, Math.round(spec.minZoom * 100) / 100);
      this._writeEngineVar(spec.xVar, 0);
      this._writeEngineVar(spec.yVar, 0);
      return true;
    }

    if (action === 'viewport-zoom') {
      let nextZoom = curZoom;
      if (g.val !== undefined && g.val !== '') {
        nextZoom = Number(g.val);
      } else {
        const delta = Number(g.delta !== undefined ? g.delta : 0.4);
        nextZoom = curZoom + (Number.isFinite(delta) ? delta : 0.4);
      }
      nextZoom = Math.round(Math.max(spec.minZoom, Math.min(spec.maxZoom, nextZoom)) * 100) / 100;
      const scaleRatio = curZoom > 0 ? (nextZoom / curZoom) : 1;
      const clamped = nextZoom <= spec.minZoom + 0.001
        ? { x: 0, y: 0 }
        : _clampViewportPan(curX * scaleRatio, curY * scaleRatio, spec.width, spec.height, nextZoom);
      this._writeEngineVar(spec.zoomVar, nextZoom);
      this._writeEngineVar(spec.xVar, clamped.x);
      this._writeEngineVar(spec.yVar, clamped.y);
      return true;
    }

    if (action === 'viewport-pan') {
      const dx = Number(g.dx !== undefined ? g.dx : 0) || 0;
      const dy = Number(g.dy !== undefined ? g.dy : 0) || 0;
      const clamped = _clampViewportPan(curX + dx, curY + dy, spec.width, spec.height, curZoom);
      this._writeEngineVar(spec.xVar, clamped.x);
      this._writeEngineVar(spec.yVar, clamped.y);
      return true;
    }

    if (action === 'viewport-focus') {
      let fx = g.fx !== undefined && g.fx !== '' ? Number(g.fx) : NaN;
      let fy = g.fy !== undefined && g.fy !== '' ? Number(g.fy) : NaN;
      if ((!Number.isFinite(fx) || !Number.isFinite(fy)) && matchedEl && typeof matchedEl.getAttribute === 'function') {
        const ax = Number(matchedEl.getAttribute('data-fx'));
        const ay = Number(matchedEl.getAttribute('data-fy'));
        if (Number.isFinite(ax) && Number.isFinite(ay)) {
          fx = ax;
          fy = ay;
        }
      }
      const rawZ = g.zoom !== undefined && g.zoom !== '' ? Number(g.zoom) : (g.val !== undefined && g.val !== '' ? Number(g.val) : Math.max(curZoom, 1.8));
      const nextZoom = Math.round(Math.max(spec.minZoom, Math.min(spec.maxZoom, Number.isFinite(rawZ) ? rawZ : 1.8)) * 100) / 100;
      const desiredX = Number.isFinite(fx) ? (spec.cx - fx) * nextZoom : curX;
      const desiredY = Number.isFinite(fy) ? (spec.cy - fy) * nextZoom : curY;
      const clamped = _clampViewportPan(desiredX, desiredY, spec.width, spec.height, nextZoom);
      this._writeEngineVar(spec.zoomVar, nextZoom);
      this._writeEngineVar(spec.xVar, clamped.x);
      this._writeEngineVar(spec.yVar, clamped.y);
      return true;
    }

    return false;
  }

  // =========================================================================
  // Shared Declarative State Snapshots & Undo/Redo Stack (Zero-JS .ast History)
  // =========================================================================
  const MAX_STATE_SNAPSHOTS = 40;

  function _ensureStateHistory(ctx, scene) {
    if (!ctx._stateUndoStack || ctx._stateHistoryScene !== scene) {
      ctx._stateUndoStack = [];
      ctx._stateRedoStack = [];
      ctx._stateHistoryScene = scene;
    }
  }

  function _resolveHistoryVars(g) {
    const undoVar = (g && (g.undoVar || g['undo-var'])) || 'undoCount';
    const redoVar = (g && (g.redoVar || g['redo-var'])) || 'redoCount';
    const rawKeys = g && (g.vars || g.keys);
    let keyList = null;
    if (typeof rawKeys === 'string' && rawKeys.trim()) {
      keyList = rawKeys.split(',').map((k) => k.trim()).filter(Boolean);
    } else if (Array.isArray(rawKeys) && rawKeys.length > 0) {
      keyList = rawKeys.map((k) => String(k).trim()).filter(Boolean);
    }
    return { undoVar: String(undoVar), redoVar: String(redoVar), keyList };
  }

  function _captureVarsSnapshot(vars, keyList, skipSet) {
    const snap = Object.create(null);
    const keys = keyList || Object.keys(vars);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!k || (skipSet && skipSet.has(k))) continue;
      if (!Object.prototype.hasOwnProperty.call(vars, k)) continue;
      const v = vars[k];
      const tv = typeof v;
      if (tv === 'number' || tv === 'string' || tv === 'boolean' || v === null) {
        snap[k] = v;
      }
    }
    return snap;
  }

  function _syncHistoryCounters(ctx, undoVar, redoVar) {
    if (!ctx.engine || !ctx.engine.vars) return;
    if (Object.prototype.hasOwnProperty.call(ctx.engine.vars, undoVar)) {
      ctx._writeEngineVar(undoVar, ctx._stateUndoStack.length);
    }
    if (Object.prototype.hasOwnProperty.call(ctx.engine.vars, redoVar)) {
      ctx._writeEngineVar(redoVar, ctx._stateRedoStack.length);
    }
  }

  function _handleSnapshotAction(g, matchedEl, attrVal, scene) {
    if (!this.engine || !this.engine.vars) return false;
    _ensureStateHistory(this, scene);
    const { undoVar, redoVar, keyList } = _resolveHistoryVars(g);
    const skipSet = new Set([undoVar, redoVar, '_attr', '_el']);
    const vars = this.engine.vars;
    const action = g.action;

    if (action === 'snapshot-clear') {
      this._stateUndoStack.length = 0;
      this._stateRedoStack.length = 0;
      _syncHistoryCounters(this, undoVar, redoVar);
      return true;
    }

    if (action === 'snapshot-save') {
      const snap = _captureVarsSnapshot(vars, keyList, skipSet);
      this._stateUndoStack.push(snap);
      if (this._stateUndoStack.length > MAX_STATE_SNAPSHOTS) {
        this._stateUndoStack.shift();
      }
      this._stateRedoStack.length = 0;
      _syncHistoryCounters(this, undoVar, redoVar);
      return true;
    }

    if (action === 'snapshot-undo') {
      if (this._stateUndoStack.length === 0) {
        this._playNamedTone('boundary');
        return false;
      }
      const current = _captureVarsSnapshot(vars, keyList, skipSet);
      const prev = this._stateUndoStack.pop();
      this._stateRedoStack.push(current);
      if (this._stateRedoStack.length > MAX_STATE_SNAPSHOTS) this._stateRedoStack.shift();
      const keys = Object.keys(prev);
      for (let i = 0; i < keys.length; i++) {
        this._writeEngineVar(keys[i], prev[keys[i]]);
      }
      _syncHistoryCounters(this, undoVar, redoVar);
      this._playNamedTone('undo');
      return true;
    }

    if (action === 'snapshot-redo') {
      if (this._stateRedoStack.length === 0) {
        this._playNamedTone('boundary');
        return false;
      }
      const current = _captureVarsSnapshot(vars, keyList, skipSet);
      const next = this._stateRedoStack.pop();
      this._stateUndoStack.push(current);
      if (this._stateUndoStack.length > MAX_STATE_SNAPSHOTS) this._stateUndoStack.shift();
      const keys = Object.keys(next);
      for (let i = 0; i < keys.length; i++) {
        this._writeEngineVar(keys[i], next[keys[i]]);
      }
      _syncHistoryCounters(this, undoVar, redoVar);
      this._playNamedTone('redo');
      return true;
    }

    return false;
  }

  function _handleFxAction(g, matchedEl, attrVal) {
    if (!this.engine || !this.engine.vars) return false;
    const v = String(g.fxVar || g['fx-var'] || 'fxMode');
    const fxH = global.ASTFilterHelper || (typeof window !== 'undefined' && window.ASTFilterHelper);
    let next = 'none';
    if (g.action === 'fx-set') next = String(g.val ?? attrVal ?? 'none').trim() || 'none';
    else if (g.action === 'fx-cycle') {
      next = fxH && fxH.cyclePreset ? fxH.cyclePreset(this.engine.vars[v], g.presets, g.delta) : 'none';
    }
    this._writeEngineVar(v, next);
    const t = g.fxTarget || g['fx-target'];
    if (t && this.stageSvg && fxH && fxH.applyNodeColorFx) {
      const el = this.stageSvg.querySelector(String(t));
      if (el) fxH.applyNodeColorFx(el, next);
    }
    return true;
  }

  function _handleTextBoxAction(g, matchedEl, attrVal, scene) {
    const vars = this.engine && this.engine.vars;
    if (!vars) return false;
    const v = String(g.textVar || g['text-var'] || g.var || 'textInput');
    const fv = String(g.focusVar || g['focus-var'] || 'textFocused');
    const max = Math.max(1, Number(g.maxChars || g['max-chars']) || 64);
    const up = g.upper === true || g.upper === 'true';
    const a = g.action;
    if (a === 'text-focus') {
      this._activeTextBox = { varName: v, focusVar: fv, maxChars: max, upper: up, restrict: g.restrict ? String(g.restrict) : '', scene };
      if (fv in vars) this._writeEngineVar(fv, 1);
    } else if (a === 'text-blur') {
      const k = (this._activeTextBox && this._activeTextBox.focusVar) || fv;
      this._activeTextBox = null;
      if (k in vars) this._writeEngineVar(k, 0);
    } else if (a === 'text-clear') this._writeEngineVar(v, '');
    else if (a === 'text-backspace') this._writeEngineVar(v, String(vars[v] || '').slice(0, -1));
    else if (a === 'text-append') {
      const cur = String(vars[v] || '');
      let ch = String(g.val ?? attrVal ?? '');
      if (up) ch = ch.toUpperCase();
      if (ch && cur.length + ch.length <= max) this._writeEngineVar(v, cur + ch);
    } else return false;
    return true;
  }

  function _handleBitAction(g, matchedEl, attrVal) {
    const vars = this.engine && this.engine.vars;
    if (!vars) return false;
    const varName = String(g.var || g.setVar || g.targetVar || '').trim();
    if (!varName || !(varName in vars)) return false;
    let mask = 0;
    const rawMask = g.mask;
    if (rawMask !== undefined && rawMask !== null && rawMask !== '') {
      const mNum = typeof rawMask === 'number' ? rawMask : Number(String(rawMask).trim());
      if (!Number.isFinite(mNum)) return false;
      mask = mNum | 0;
    } else {
      const rawBit = g.bit !== undefined && g.bit !== null && g.bit !== ''
        ? g.bit
        : (g.val !== undefined && g.val !== null && g.val !== '' ? g.val : attrVal);
      if (rawBit === undefined || rawBit === null || String(rawBit).trim() === '') return false;
      const bNum = typeof rawBit === 'number' ? rawBit : Number(String(rawBit).trim());
      if (!Number.isFinite(bNum)) return false;
      mask = 1 << ((bNum | 0) & 31);
    }
    const cur = (Number(vars[varName]) || 0) | 0;
    let next = cur;
    if (g.action === 'bit-set') next = (cur | mask) | 0;
    else if (g.action === 'bit-clear') next = (cur & ~mask) | 0;
    else if (g.action === 'bit-toggle') next = (cur ^ mask) | 0;
    else return false;
    this._writeEngineVar(varName, next);
    return true;
  }

  function _resolveStoreBackend() {
    const st = global.ASTLocalStore || (typeof window !== 'undefined' && window.ASTLocalStore);
    if (st && typeof st.getItem === 'function' && typeof st.setItem === 'function') return st;
    try {
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
        return localStorage;
      }
    } catch (_) {}
    return null;
  }

  function _handleStoreAction(g, matchedEl, attrVal, scene) {
    const vars = this.engine && this.engine.vars;
    if (!vars) return false;
    const st = _resolveStoreBackend();
    const mem = this._memStore || (this._memStore = Object.create(null));
    const safeGet = (k) => {
      if (Object.prototype.hasOwnProperty.call(mem, k)) return mem[k];
      if (st && typeof st.getItem === 'function') {
        try {
          const v = st.getItem(k);
          if (v !== null && v !== undefined && v !== '') return v;
        } catch (_) {}
      }
      return null;
    };
    const safeSet = (k, val) => {
      mem[k] = val;
      if (st && typeof st.setItem === 'function') {
        try { st.setItem(k, val); } catch (_) {}
      }
    };
    const safeRemove = (k) => {
      delete mem[k];
      if (st && typeof st.removeItem === 'function') {
        try { st.removeItem(k); } catch (_) {}
      }
    };

    const isGlobal = g.global === true || g.global === 'true';
    const activeScene = scene || (this.engine && this.engine.scene) || null;
    const rawNs = g.namespace || (activeScene && (activeScene.id || activeScene.slug || activeScene.title)) || '';
    const ns = String(rawNs).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    const makeKey = (slotId) => {
      const cleanSlot = String(slotId === undefined || slotId === null || slotId === '' ? 'default' : slotId)
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '_') || 'default';
      return (!isGlobal && ns) ? ('ast_slot_' + ns + '_' + cleanSlot) : ('ast_slot_' + cleanSlot);
    };
    const legacyKey = (slotId) => 'ast_slot_' + (String(slotId === undefined || slotId === null || slotId === '' ? 'default' : slotId)
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_') || 'default');

    const slotVar = String(g.slotVar || g['slot-var'] || '').trim();
    const slotMaskVar = String(g.slotMaskVar || g['slot-mask-var'] || '').trim();
    const statusVar = String(g.statusVar || g['status-var'] || '').trim();
    const sv = String(g.scoreVar || g['score-var'] || '').trim();
    const bv = String(g.bestVar || g['best-var'] || '').trim();
    const action = g.action;

    const setStatus = (code) => {
      if (statusVar && statusVar in vars) this._writeEngineVar(statusVar, code);
    };
    const syncSlotMask = () => {
      if (!slotMaskVar || !(slotMaskVar in vars)) return;
      const rawSlots = String(g.slots || '').split(',').map((s) => s.trim()).filter(Boolean);
      const list = rawSlots.length > 0 ? rawSlots : ['0', '1', '2'];
      let mask = 0;
      const limit = Math.min(31, list.length);
      for (let i = 0; i < limit; i++) {
        if (safeGet(makeKey(list[i])) !== null) mask |= (1 << i);
      }
      this._writeEngineVar(slotMaskVar, mask | 0);
    };

    let activeSlot;
    if (action === 'store-select') {
      const chosen = g.slot !== undefined && g.slot !== ''
        ? g.slot
        : (g.val !== undefined && g.val !== '' ? g.val : (attrVal !== undefined && attrVal !== '' ? attrVal : '0'));
      activeSlot = chosen;
      if (slotVar && slotVar in vars) {
        const curSlotVal = vars[slotVar];
        const trimmed = String(chosen).trim();
        const coerced = (typeof curSlotVal === 'number' && /^-?\d+(?:\.\d+)?$/.test(trimmed)) ? Number(trimmed) : chosen;
        this._writeEngineVar(slotVar, coerced);
      }
    } else if (slotVar && slotVar in vars && vars[slotVar] !== undefined && vars[slotVar] !== '') {
      activeSlot = vars[slotVar];
    } else if (g.fromAttr && attrVal !== undefined && attrVal !== '') {
      activeSlot = attrVal;
    } else {
      activeSlot = g.slot !== undefined && g.slot !== '' ? g.slot : 'default';
    }

    const key = makeKey(activeSlot);

    if (action === 'store-clear') {
      safeRemove(key);
      if (bv && bv in vars) this._writeEngineVar(bv, 0);
      setStatus(0);
      syncSlotMask();
      return true;
    }

    if (action === 'store-load' || action === 'store-select') {
      const shouldLoad = action === 'store-load' || (g.autoload !== false && g.autoload !== 'false');
      if (!shouldLoad) {
        syncSlotMask();
        return true;
      }
      let raw = safeGet(key);
      // Backward compatibility for pre-namespaced single-slot local-save cartridges
      if (raw === null && !isGlobal && ns && !slotVar && g.legacyFallback !== false) {
        raw = safeGet(legacyKey(activeSlot));
      }
      if (!raw) {
        const shouldReset = action === 'store-select' && (
          g.resetEmpty === true || g.resetEmpty === 'true' ||
          g['reset-empty'] === true || g['reset-empty'] === 'true'
        );
        if (shouldReset) {
          const metaMap = (activeScene && activeScene.vars) || Object.create(null);
          const resetVarToDefault = (k) => {
            if (!k || !(k in vars) || k === slotVar || k === slotMaskVar || k === statusVar) return;
            const meta = metaMap[k];
            let def;
            if (meta && typeof meta === 'object') {
              if (meta.val !== undefined) def = meta.val;
              else if (meta.defaultValue !== undefined) def = meta.defaultValue;
            } else if (meta !== undefined) {
              def = meta;
            }
            if (def === undefined) {
              def = typeof vars[k] === 'number' ? 0 : (typeof vars[k] === 'boolean' ? false : '');
            }
            this._writeEngineVar(k, def);
          };
          if (bv) resetVarToDefault(bv);
          for (const k of String(g.vars || '').split(',').map((s) => s.trim()).filter(Boolean)) {
            resetVarToDefault(k);
          }
        }
        setStatus(0);
        syncSlotMask();
        return true;
      }
      try {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          for (const k of Object.keys(d)) {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
            if (k === slotVar || k === slotMaskVar || k === statusVar) continue;
            if (k in vars) this._writeEngineVar(k, d[k]);
          }
        }
        setStatus(1);
      } catch (_) {
        setStatus(0);
      }
      syncSlotMask();
      return true;
    }

    // store-save
    const out = Object.create(null);
    if (bv && bv in vars) {
      const best = sv && sv in vars ? Math.max(Number(vars[bv]) || 0, Number(vars[sv]) || 0) : vars[bv];
      this._writeEngineVar(bv, best);
      out[bv] = best;
    }
    for (const k of String(g.vars || '').split(',').map((s) => s.trim()).filter(Boolean)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (k in vars) out[k] = vars[k];
    }
    const json = JSON.stringify(out);
    safeSet(key, json);
    setStatus(1);
    syncSlotMask();
    return true;
  }

  // O(1) Core Declarative Action Jump Table (domain widgets & lazy plugins register via registerAction)
  const CORE_ACTION_HANDLERS = Object.assign(Object.create(null), {
    'step-slide': _handleSlideAction,
    'goto-slide': _handleSlideAction,
    'viewport-zoom': _handleViewportAction,
    'viewport-pan': _handleViewportAction,
    'viewport-focus': _handleViewportAction,
    'viewport-reset': _handleViewportAction,
    'snapshot-save': _handleSnapshotAction,
    'snapshot-undo': _handleSnapshotAction,
    'snapshot-redo': _handleSnapshotAction,
    'snapshot-clear': _handleSnapshotAction,
    'fx-set': _handleFxAction,
    'fx-cycle': _handleFxAction,
    'fx-clear': _handleFxAction,
    'text-focus': _handleTextBoxAction,
    'text-blur': _handleTextBoxAction,
    'text-clear': _handleTextBoxAction,
    'text-append': _handleTextBoxAction,
    'text-backspace': _handleTextBoxAction,
    'bit-set': _handleBitAction,
    'bit-clear': _handleBitAction,
    'bit-toggle': _handleBitAction,
    'store-save': _handleStoreAction,
    'store-load': _handleStoreAction,
    'store-clear': _handleStoreAction,
    'store-select': _handleStoreAction,
    'stop-melody': function (g) {
      const synth = global.ASTAudioSynth || (typeof window !== 'undefined' ? window.ASTAudioSynth : null);
      if (synth && typeof synth.stopActiveMelody === 'function') synth.stopActiveMelody();
      if (g && g.noteVar && this.engine && this.engine.vars) {
        this.engine.vars[g.noteVar] = 0;
        return true;
      }
      return false;
    },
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
    'set-palette': function (g, matchedEl, attrVal) {
      if (typeof this.engine.setPalette !== 'function') return false;
      const targetPal = g.palette !== undefined ? g.palette : (g.val !== undefined ? g.val : attrVal);
      if (targetPal === undefined || targetPal === null || targetPal === '') return false;
      return Boolean(this.engine.setPalette(targetPal));
    },
    'cycle-palette': function (g) {
      if (typeof this.engine.cyclePalette !== 'function') return false;
      const delta = g.delta !== undefined ? Number(g.delta) : (g.step !== undefined ? Number(g.step) : 1);
      return Boolean(this.engine.cyclePalette(Number.isFinite(delta) && delta !== 0 ? delta : 1));
    },
    'start-coroutine': function (g, matchedEl, attrVal) {
      if (typeof this.engine.startCoroutine !== 'function') return false;
      const coroId = g.coroutine || (typeof g.val === 'string' ? g.val : '') || (typeof attrVal === 'string' ? attrVal : '');
      if (!coroId) return false;
      const started = Boolean(this.engine.startCoroutine(coroId));
      if (started && typeof this.engine.stepCoroutines === 'function') {
        this.engine.stepCoroutines(0);
      }
      return started;
    },
    'stop-coroutine': function (g, matchedEl, attrVal) {
      if (typeof this.engine.stopCoroutine !== 'function') return false;
      const coroId = g.coroutine || (typeof g.val === 'string' ? g.val : '') || (typeof attrVal === 'string' ? attrVal : '') || '*';
      return Boolean(this.engine.stopCoroutine(coroId));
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
    'timeline-prev': _handleTimelineAction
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

    // 2. Lazy plugin bridge for interactive-map actions if triggered before scene preload completes
    if (typeof action === 'string' && action.startsWith('map-')) {
      const mapMod = global.ASTGesturesMap || (typeof window !== 'undefined' ? window.ASTGesturesMap : null);
      if (mapMod && typeof mapMod.handleInteractiveMapAction === 'function') {
        if (typeof mapMod.registerWithGestures === 'function') mapMod.registerWithGestures();
        return mapMod.handleInteractiveMapAction.call(this, g, matchedEl, attrVal, scene);
      }
      const ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (ll && typeof ll.ensureMapSkill === 'function') {
        ll.ensureMapSkill().then((loaded) => {
          if (loaded && typeof loaded.handleInteractiveMapAction === 'function') {
            loaded.handleInteractiveMapAction.call(this, g, matchedEl, attrVal, scene);
            if (this.engine && typeof this.engine.applyBindings === 'function') {
              this.engine.applyBindings(this.engine.progress || 0, 0, false);
            }
          }
        }).catch(() => {});
        return true;
      }
    }

    // 3. Lazy plugin bridge for sandboxed inline script calls (:action "call" :fn "...")
    if (action === 'call' || action === 'script-call') {
      const fnName = String(g.fn || g.func || g.method || '').trim();
      if (!fnName) return false;
      const primaryArg = g.arg !== undefined ? g.arg : attrVal;
      const vmMod = global.ASTScriptVM || (typeof window !== 'undefined' ? window.ASTScriptVM : null);
      if (vmMod) {
        if (typeof vmMod.registerWithGestures === 'function') vmMod.registerWithGestures();
        if (!this.engine.scriptVm) {
          this.engine.scriptVm = new vmMod(this.engine);
          if (scene && Array.isArray(scene.scripts) && scene.scripts.length > 0) {
            this.engine.scriptVm.mount(scene);
          }
        }
        const res = this.engine.scriptVm.call(fnName, primaryArg, attrVal);
        return Boolean(res && res.ok);
      }
      const ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (ll && typeof ll.ensureScriptVm === 'function') {
        ll.ensureScriptVm(this.engine).then((LoadedVm) => {
          if (!LoadedVm || !this.engine) return;
          if (!this.engine.scriptVm) this.engine.scriptVm = new LoadedVm(this.engine);
          if (scene && Array.isArray(scene.scripts) && scene.scripts.length > 0 && this.engine.scriptVm.programs.length === 0) {
            this.engine.scriptVm.mount(scene);
          }
          this.engine.scriptVm.call(fnName, primaryArg, attrVal);
        }).catch(() => {});
        return true;
      }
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
    const setKey = g.setVar || g.set || (!actionHandled && !toggleKey && g.var && (g.val !== undefined || g.fromAttr !== undefined || g.valExpr !== undefined || g.expr !== undefined || attrVal !== undefined) ? g.var : null);
    const stepKey = g.stepVar || (typeof g.step === 'string' ? g.step : null) || (!actionHandled && !toggleKey && !setKey && g.var && g.delta !== undefined ? g.var : null);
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
      const toneOpts = g.noteVar ? { noteVar: g.noteVar } : undefined;
      if (Array.isArray(audioQueue)) {
        audioQueue.push({ toneSpec, toneOpts });
      } else {
        this._playToneSpec(toneSpec, toneOpts);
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
      if (!forceRelease && this.engine && typeof this.engine.isKeyBindingLatched === 'function' && this.engine.isKeyBindingLatched(g.holdVar)) {
        return false;
      }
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
    _ensureInteractiveSimPlaying,
    viewportHelper: ASTViewportHelper
  };

  global.ASTGesturesActions = ASTGesturesActions;
  global.ASTViewportHelper = ASTViewportHelper;
  if (typeof window !== 'undefined') {
    window.ASTGesturesActions = ASTGesturesActions;
    window.ASTViewportHelper = ASTViewportHelper;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesActions;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
