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
    const speakOpts = Object.assign({ immediate: true }, opts || {});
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
    if (matchedEl && g.attr && typeof matchedEl.hasAttribute === 'function' && matchedEl.hasAttribute(g.attr)) {
      const rawAttr = matchedEl.getAttribute(g.attr);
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
   * Recursively executes a nested pure-AST gesture action step:
   * :seq, :if, :set-var, :toggle-var, :step-var, :clear-var, :reset-var, :action, :tone, :speak, :speak-var, :speak-attr.
   */
  function _executeGestureStep(step, matchedEl, attrVal, scene, audioQueue = null) {
    if (!step || !this.engine || !this.engine.vars) return false;
    if (step.type === 'seq') {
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
    return this._applyGesturePress(step, matchedEl, scene, audioQueue);
  }

  /**
   * Emits a typed, hypervisor-gated SITE_DIRECTIVE upward to the host site shell.
   * The host Hypervisor (nanoSiteManager.ts) enforces allowlists and route/preset validation.
   */
  function _emitSiteDirective(directive, scene) {
    if (!directive || typeof directive !== 'object' || !directive.action) return false;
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

  /**
   * Executes pure declarative AST actions natively in JS (zero inline JS in .ast files).
   * Returns true if the action was handled so legacy bare-:var fallbacks don't double-apply.
   */
  function _executeDeclarativeAction(g, matchedEl, attrVal, scene) {
    if (!g || !g.action || !this.engine) return false;
    const action = g.action;

    // 0. Check extensible Action Registry (instance or global)
    const globalCustom = _resolveGlobalCustomActions(this);
    const customHandler = (this._customActions && this._customActions.get(action))
      || (globalCustom && globalCustom.get(action));
    if (typeof customHandler === 'function') {
      return customHandler.call(this, g, scene, this, matchedEl, attrVal) !== false;
    }

    if (action === 'step-slide' || action === 'goto-slide') {
      const keyframeCount = scene && Array.isArray(scene.keyframes) && scene.keyframes.length >= 2
        ? scene.keyframes.length
        : 2;
      const parsedCount = Number(g.count);
      const count = Number.isFinite(parsedCount) && parsedCount >= 2 ? Math.round(parsedCount) : keyframeCount;
      const maxIdx = Math.max(1, count - 1);

      let targetIdx = 0;
      if (action === 'step-slide') {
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
        if (g.var) {
          this._writeEngineVar(g.var, targetIdx);
        }
        if (g.clearVar) {
          this._writeEngineVar(g.clearVar, '');
        }
        if (g.resetVar) {
          this._writeEngineVar(g.resetVar, g.resetVal !== undefined ? g.resetVal : '');
        }
        if (typeof this.engine.seek === 'function') {
          this.engine.seek(targetIdx / maxIdx);
        }
      } finally {
        this._syncingTimelineVar = false;
      }
      return true;
    }

    if (action === 'seek' || action === 'seek-if-paused') {
      if (action === 'seek-if-paused' && this.engine.isPlaying) return false;
      const rawT = g.t !== undefined ? g.t : (g.val !== undefined ? g.val : attrVal);
      const targetT = Number(rawT);
      if (!Number.isFinite(targetT) || typeof this.engine.seek !== 'function') return false;
      this.engine.seek(Math.max(0, Math.min(1, targetT)));
      return true;
    }

    if (action === 'reset-vars' || action === 'reset') {
      if (typeof this.engine.resetVars === 'function') {
        this.engine.resetVars();
      }
      if (action === 'reset' && typeof this.engine.resetCamera === 'function') {
        this.engine.resetCamera();
      }
      return true;
    }

    if (action === 'reset-camera') {
      if (typeof this.engine.resetCamera === 'function') {
        this.engine.resetCamera();
      }
      return true;
    }

    // Hypervisor-gated Site Directive Bridge (Cartridge -> Host Site Control Plane)
    if (action === 'navigate') {
      const route = String(g.route || attrVal || '').trim();
      if (!route) return false;
      return this._emitSiteDirective({ action: 'navigate', route }, scene);
    }

    if (action === 'load-cartridge') {
      const presetId = String(g.preset || g.presetId || attrVal || '').trim();
      if (!presetId) return false;
      return this._emitSiteDirective({
        action: 'load_cartridge',
        presetId,
        autoplay: Boolean(g.autoplay)
      }, scene);
    }

    if (action === 'toggle-bsl') {
      const directive = { action: 'toggle_bsl' };
      if (typeof g.enabled === 'boolean') directive.enabled = g.enabled;
      return this._emitSiteDirective(directive, scene);
    }

    if (action === 'toggle-sound') {
      const directive = { action: 'toggle_sound' };
      if (typeof g.enabled === 'boolean') directive.enabled = g.enabled;
      return this._emitSiteDirective(directive, scene);
    }

    if (action === 'open-tutor') {
      let prompt = typeof g.prompt === 'string' ? g.prompt : '';
      if (!prompt && g.speakVar && this.engine.vars && this.engine.vars[g.speakVar]) {
        prompt = String(this.engine.vars[g.speakVar]);
      }
      if (!prompt && attrVal !== undefined) {
        prompt = String(attrVal);
      }
      return this._emitSiteDirective({ action: 'open_tutor', prompt }, scene);
    }

    if (action === 'set-render-mode') {
      const mode = String(g.mode || g.renderMode || attrVal || '').trim();
      if (!mode) return false;
      return this._emitSiteDirective({ action: 'set_render_mode', mode }, scene);
    }

    if (action === 'site-directive') {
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
    }

    // Native Zero-JS Declarative Arcade Primitives (:entity-pool, :grid, :clip-timeline)
    if (action === 'spawn') {
      const poolId = String(g.pool || attrVal || '').trim();
      if (!poolId || !this.engine.arcade || typeof this.engine.arcade.spawn !== 'function') return false;
      this.engine.arcade.spawn(poolId, {
        x: g.x,
        y: g.y,
        vx: g.vx,
        vy: g.vy,
        ttl: g.ttl,
        hp: g.hp,
        radius: g.radius,
        rot: g.rot,
        scale: g.scale
      });
      return true;
    }

    if (action === 'despawn') {
      const poolId = String(g.pool || attrVal || '').trim();
      if (!poolId || !this.engine.arcade || typeof this.engine.arcade.despawnAll !== 'function') return false;
      return this.engine.arcade.despawnAll(poolId);
    }

    if (action === 'grid-set' || action === 'grid-toggle') {
      const gridId = String(g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-grid-id')) || '').trim();
      if (!gridId || !this.engine.arcade) return false;
      const rawCol = g.col !== undefined ? g.col : (matchedEl && matchedEl.getAttribute ? Number(matchedEl.getAttribute('data-col')) : NaN);
      const rawRow = g.row !== undefined ? g.row : (matchedEl && matchedEl.getAttribute ? Number(matchedEl.getAttribute('data-row')) : NaN);
      const col = Number(rawCol);
      const row = Number(rawRow);
      if (!Number.isFinite(col) || !Number.isFinite(row)) return false;
      if (action === 'grid-toggle') {
        return this.engine.arcade.toggleCell(gridId, col, row);
      }
      const cellVal = g.val !== undefined ? Number(g.val) : 1;
      return this.engine.arcade.setCell(gridId, col, row, Number.isFinite(cellVal) ? cellVal : 1);
    }

    if (action === 'grid-step') {
      const gridId = String(g.grid || attrVal || '').trim();
      if (!gridId || !this.engine.arcade || typeof this.engine.arcade.stepGrid !== 'function') return false;
      return this.engine.arcade.stepGrid(gridId);
    }

    if (action === 'grid-clear') {
      const gridId = String(g.grid || attrVal || '').trim();
      if (!gridId || !this.engine.arcade || typeof this.engine.arcade.clearGrid !== 'function') return false;
      return this.engine.arcade.clearGrid(gridId);
    }

    if (action === 'clip-play' || action === 'clip-stop' || action === 'clip-goto') {
      const clipId = String(g.clip || attrVal || '').trim();
      if (!clipId || !this.engine.arcade || typeof this.engine.arcade.controlClip !== 'function') return false;
      const cmd = action === 'clip-play' ? 'play' : (action === 'clip-stop' ? 'stop' : 'goto');
      const frame = g.frame !== undefined ? Number(g.frame) : (g.val !== undefined ? Number(g.val) : 0);
      return this.engine.arcade.controlClip(clipId, cmd, frame);
    }

    // Declarative Interactive Crossword Actions (:crossword)
    if (action.startsWith('crossword-')) {
      const cwId = String(g.cw || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cw-id')) || '').trim();
      const cw = this.engine.arcade && typeof this.engine.arcade.getCrossword === 'function'
        ? this.engine.arcade.getCrossword(cwId)
        : null;
      if (!cw) return false;

      if (action === 'crossword-select-cell') {
        const r = g.row !== undefined ? g.row : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-row') : -1);
        const c = g.col !== undefined ? g.col : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-col') : -1);
        return cw.selectCell(r, c);
      }
      if (action === 'crossword-select-clue') {
        const idx = g.val !== undefined ? g.val : (attrVal !== undefined ? attrVal : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-clue-idx') : -1));
        return cw.selectClue(idx);
      }
      if (action === 'crossword-type') {
        const ch = (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-key'))
          || (attrVal !== undefined && attrVal !== '' ? String(attrVal) : '')
          || (g.val !== undefined ? String(g.val) : '')
          || (this._lastKeyChar || '');
        const res = cw.typeChar(ch);
        if (res && res.changed) {
          if (res.puzzleSolved) {
            this._playToneSpec('523.25,659.25,783.99,1046.50');
            if (typeof this._speakGestureText === 'function') {
              this._speakGestureText('Crossword complete! Brilliant work!');
            }
          } else if (res.wordSolved) {
            this._playToneSpec('523.25,659.25,783.99');
          } else {
            this._playToneSpec('480');
          }
          return true;
        }
        return false;
      }
      if (action === 'crossword-backspace') {
        const ok = cw.backspace();
        if (ok) this._playToneSpec('280');
        return ok;
      }
      if (action === 'crossword-move') {
        const dir = String(g.val || g.dir || attrVal || '').toLowerCase();
        if (dir === 'up') return cw.moveCursor(-1, 0);
        if (dir === 'down') return cw.moveCursor(1, 0);
        if (dir === 'left') return cw.moveCursor(0, -1);
        if (dir === 'right') return cw.moveCursor(0, 1);
        return cw.moveCursor(g.dr || 0, g.dc || 0);
      }
      if (action === 'crossword-toggle-dir') {
        return cw.toggleDir();
      }
      if (action === 'crossword-next-clue') {
        return cw.nextClue(typeof g.delta === 'number' ? g.delta : 1);
      }
      if (action === 'crossword-check') {
        const res = cw.check();
        if (res) {
          if (res.allCorrect) {
            this._playToneSpec('523.25,659.25,783.99,1046.50');
          } else if (res.wrongCount > 0) {
            this._playToneSpec('220,196');
          } else {
            this._playToneSpec('523.25,659.25');
          }
        }
        return true;
      }
      if (action === 'crossword-hint') {
        const res = cw.hint();
        if (res && res.changed) {
          this._playToneSpec(res.puzzleSolved ? '523.25,659.25,783.99,1046.50' : '587.33,783.99');
          return true;
        }
        return false;
      }
      if (action === 'crossword-reveal') {
        this._playToneSpec('440,554.37,659.25');
        return cw.revealAll();
      }
      if (action === 'crossword-reset') {
        this._playToneSpec('330,261.63');
        return cw.reset();
      }
      return false;
    }

    // Declarative Drag-and-Drop Match / Label / Sort Actions (:match-board)
    if (action.startsWith('match-')) {
      const mbId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-mb-id')) || '').trim();
      const mb = this.engine.arcade && typeof this.engine.arcade.getMatchBoard === 'function'
        ? this.engine.arcade.getMatchBoard(mbId)
        : null;
      if (!mb) return false;

      if (action === 'match-pick') {
        const itemId = String(g.item || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
        if (!itemId) return false;
        const ptrPt = this._lastPointerSvgPt;
        const ptrEv = this._lastPointerEvent;
        if (ptrPt && matchedEl) {
          mb.beginDrag(itemId, ptrPt.x, ptrPt.y);
          this.isDragging = true;
          this.dragMode = 'match-board';
          this.dragTarget = matchedEl;
          this._activeMatchBoard = mb;
          this._activeMatchItemId = itemId;
          this._matchDragStartSvg = { x: ptrPt.x, y: ptrPt.y };
          this._matchDragMoved = false;
          if (ptrEv && ptrEv.pointerId !== undefined && this.stageSvg && typeof this.stageSvg.setPointerCapture === 'function') {
            try { this.stageSvg.setPointerCapture(ptrEv.pointerId); } catch {}
          }
          return true;
        }
        return mb.cancelDragToggleSelect(itemId);
      }

      if (action === 'match-drop-zone') {
        const zoneId = String(g.zone || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-zone-id')) || '').trim();
        if (!zoneId) return false;
        const res = mb.selectOrDropZone(zoneId);
        if (res && res.complete) {
          this._playToneSpec('523.25,659.25,783.99,1046.50');
          if (typeof this._speakDeclarativeText === 'function') {
            this._speakDeclarativeText('Brilliant work! Every label is matched correctly.');
          }
        } else if (res && res.bounced) {
          this._playToneSpec('220,185');
        } else if (res && res.placed) {
          this._playToneSpec(res.correct ? '587.33,783.99' : '493.88');
        }
        return Boolean(res && res.acted);
      }

      if (action === 'match-return-tray') {
        const itemId = String(g.item || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
        const ok = mb.returnItemToTray(itemId);
        if (ok) this._playToneSpec('330');
        return ok;
      }

      if (action === 'match-check') {
        const res = mb.check();
        if (res) {
          if (res.allCorrect) {
            this._playToneSpec('523.25,659.25,783.99,1046.50');
            if (typeof this._speakDeclarativeText === 'function') {
              this._speakDeclarativeText('Perfect score! All labels are matched accurately.');
            }
          } else if (res.wrongCount > 0) {
            this._playToneSpec('220,196');
          } else {
            this._playToneSpec('523.25,659.25');
          }
        }
        return true;
      }

      if (action === 'match-hint') {
        const res = mb.hint();
        if (res && res.changed) {
          this._playToneSpec(res.complete ? '523.25,659.25,783.99,1046.50' : '587.33,783.99');
          return true;
        }
        return false;
      }

      if (action === 'match-reveal') {
        this._playToneSpec('440,554.37,659.25');
        return mb.reveal();
      }

      if (action === 'match-reset') {
        this._playToneSpec('330,261.63');
        mb.reset();
        return true;
      }

      if (action === 'match-next-item') {
        return mb.selectNextItem(typeof g.delta === 'number' ? g.delta : 1);
      }

      if (action === 'match-next-zone') {
        return mb.selectNextZone(typeof g.delta === 'number' ? g.delta : 1);
      }

      if (action === 'match-place-selected') {
        const res = mb.placeSelectedInFocusedZone();
        if (res && typeof res === 'object') {
          if (res.complete) {
            this._playToneSpec('523.25,659.25,783.99,1046.50');
          } else if (res.bounced) {
            this._playToneSpec('220,185');
          } else if (res.placed) {
            this._playToneSpec('587.33,783.99');
          }
        }
        return Boolean(res);
      }

      return false;
    }

    // Declarative Spring-Terminal Electronic Circuit Lab Actions (:circuit-lab)
    if (action.startsWith('circuit-')) {
      const clId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cl-id')) || '').trim();
      const cl = this.engine.arcade && typeof this.engine.arcade.getCircuitLab === 'function'
        ? this.engine.arcade.getCircuitLab(clId)
        : null;
      if (!cl) return false;

      if (action === 'circuit-tap-terminal') {
        const tid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-term-id')) || '').trim();
        const res = cl.tapTerminal(tid);
        if (res && res.short) this._playToneSpec('196,155');
        else if (res && res.ready) this._playToneSpec('523.25,659.25,783.99');
        else if (res && res.added) this._playToneSpec('587.33');
        else if (res && res.removed) this._playToneSpec('330');
        else if (res && res.selected) this._playToneSpec('440');
        return Boolean(res && res.acted);
      }

      if (action === 'circuit-remove-wire') {
        const key = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-key')) || '').trim();
        const ok = cl.removeWire(key);
        if (ok) this._playToneSpec('330,261.63');
        return ok;
      }

      if (action === 'circuit-autowire') {
        const ok = cl.autoWire();
        if (ok) this._playToneSpec('440,554.37,659.25,880');
        return ok;
      }

      if (action === 'circuit-hint') {
        const res = cl.hintWire();
        if (res && res.changed) {
          this._playToneSpec(res.ready ? '523.25,659.25,783.99' : '587.33,783.99');
          return true;
        }
        return false;
      }

      if (action === 'circuit-clear') {
        cl.clearWires();
        this._playToneSpec('330,246.94');
        return true;
      }

      if (action === 'circuit-step-project') {
        const delta = typeof g.delta === 'number' ? g.delta : 1;
        cl.selectProject(delta, true);
        this._playToneSpec(delta >= 0 ? '523.25' : '392');
        return true;
      }

      if (action === 'circuit-select-project') {
        const idxRaw = g.val !== undefined ? g.val : (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-project'));
        const idx = Number(idxRaw);
        if (Number.isFinite(idx)) {
          cl.selectProject(idx, false);
          this._playToneSpec('493.88');
          return true;
        }
        return false;
      }

      if (action === 'circuit-zoom') {
        const vid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-view')) || 'full').trim();
        const ok = cl.setView(vid);
        if (ok) this._playToneSpec(vid === 'full' ? '392' : '659.25');
        return ok;
      }

      if (action === 'circuit-zoom-step') {
        const delta = typeof g.delta === 'number' ? g.delta : 1;
        cl.zoomStep(delta);
        this._playToneSpec(delta > 0 ? '659.25' : '440');
        return true;
      }

      if (action === 'circuit-select-ic') {
        const icId = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-ic-id')) || '').trim();
        if (icId && typeof cl.selectIc === 'function') {
          const ok = cl.selectIc(icId);
          if (ok) this._playToneSpec('587.33');
          return ok;
        }
        return false;
      }

      if (action === 'circuit-toggle-wire') {
        const a = String((matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-a')) || '').trim();
        const b = String((matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-b')) || '').trim();
        if (a && b && typeof cl.toggleWirePair === 'function') {
          const res = cl.toggleWirePair(a, b);
          if (res && res.short) this._playToneSpec('196,155');
          else if (res && res.ready) this._playToneSpec('523.25,659.25,783.99');
          else if (res && res.added) this._playToneSpec('587.33,783.99');
          else if (res && res.removed) this._playToneSpec('330,261.63');
          return Boolean(res && res.acted);
        }
        return false;
      }
      return false;
    }

    // Declarative Frame Timeline Control Actions (works with frame-timeline & legacy stage-timeline/swf_frame)
    if (
      action === 'timeline-play' ||
      action === 'timeline-stop' ||
      action === 'timeline-toggle' ||
      action === 'timeline-goto' ||
      action === 'timeline-next' ||
      action === 'timeline-prev'
    ) {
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
        if (Object.prototype.hasOwnProperty.call(vars, accVar)) {
          this._writeEngineVar(accVar, 0);
        }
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
        if (Object.prototype.hasOwnProperty.call(vars, loopVar)) {
          return Number(vars[loopVar]) > 0;
        }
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
        const shouldLoop = resolveLoop();
        if (!shouldLoop && curFrame >= maxFrames && maxFrames > minFrame) {
          this._writeEngineVar(frameVar, minFrame);
        }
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
        const isCurrentlyPlaying = Number(vars[playVar]) > 0;
        if (isCurrentlyPlaying) {
          resetAcc(false);
          this._writeEngineVar(playVar, 0);
        } else {
          const shouldLoop = resolveLoop();
          if (!shouldLoop && curFrame >= maxFrames && maxFrames > minFrame) {
            this._writeEngineVar(frameVar, minFrame);
          }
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
        if (!Number.isFinite(targetFrame) && hasExplicitFrame) {
          targetFrame = resolveFrameTarget(g.frame);
        }
        if (!Number.isFinite(targetFrame) && attrVal !== undefined && attrVal !== '') {
          targetFrame = resolveFrameTarget(attrVal);
        }
        if (!Number.isFinite(targetFrame) && g.val !== undefined && g.val !== '') {
          targetFrame = resolveFrameTarget(g.val);
        }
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

      if (action === 'timeline-next' || action === 'timeline-prev') {
        const baseDelta = typeof g.delta === 'number' && Number.isFinite(g.delta) && g.delta !== 0
          ? Math.round(g.delta)
          : (action === 'timeline-next' ? 1 : -1);
        const signedDelta = action === 'timeline-prev' && baseDelta > 0 ? -baseDelta : baseDelta;
        const shouldLoop = resolveLoop();
        const span = Math.max(1, maxFrames - minFrame + 1);
        let nextFrame;
        if (shouldLoop && span > 1) {
          nextFrame = ((((curFrame - minFrame) + signedDelta) % span) + span) % span + minFrame;
        } else {
          nextFrame = Math.max(minFrame, Math.min(maxFrames, curFrame + signedDelta));
        }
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
    }

    return false;
  }

  function _applyGesturePress(g, matchedEl, scene, audioQueue = null) {
    if (!this.engine || !this.engine.vars) return false;
    const attrVal = this._readMatchedElementAttr(g, matchedEl);
    const condExpr = g.ifExpr !== undefined ? g.ifExpr : g.if;
    if ((condExpr || g._compiledIfFn) && !this._evalConditionExpr(condExpr, matchedEl, attrVal, g._compiledIfFn || null)) {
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
      this._writeEngineVar(toggleKey, !this.engine.vars[toggleKey]);
      changed = true;
    }
    if (setKey) {
      let val = g.val;
      if (g.fromAttr && matchedEl && typeof matchedEl.getAttribute === 'function') {
        const fromVal = matchedEl.getAttribute(g.fromAttr);
        if (fromVal !== null) val = fromVal;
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
      let entry = this._activeHoldVars.get(holdKey);
      if (!entry) {
        entry = {
          gestures: new Map(),
          releaseVal: this._resolveHoldReleaseValue(scene, g, holdKey)
        };
        this._activeHoldVars.set(holdKey, entry);
      }
      entry.gestures.set(_gestureHoldId(g), activeVal);
      this._writeEngineVar(holdKey, activeVal);
      changed = true;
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
    if (!speakText && g.speakVar) {
      const vSpeech = this.engine.vars[g.speakVar];
      if (vSpeech !== undefined && vSpeech !== null && String(vSpeech).trim() !== '') {
        speakText = String(vSpeech);
      }
    }
    if (!speakText && g.fallbackVar) {
      const fSpeech = this.engine.vars[g.fallbackVar];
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
      if (g.speakRateVar && typeof this.engine.vars[g.speakRateVar] === 'number') {
        speechOpts.rate = this.engine.vars[g.speakRateVar];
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

  function _releaseHoldForGesture(g) {
    if (!g || !g.holdVar) return false;
    const entry = this._activeHoldVars.get(g.holdVar);
    if (!entry) return false;
    const holdId = _gestureHoldId(g);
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
    _playToneSpec,
    _flushPendingTouchAudio,
    handleTouchEnd,
    _readMatchedElementAttr,
    _evalGestureExpr,
    _evalConditionExpr,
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
