/**
 * static/player/ast-ai-director.js
 *
 * St Joseph's AST Vector Media Player — Edge AI Visual Director & Spotlight Module
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted verbatim from static/player/ast-engine.js for isolated AI choreography maintenance:
 * - AI visual command sequencing (executeAiVisualCommand, _runSingleAiAction)
 * - Spotlight pulse styling & highlighting (ensureAiSpotlightStyles, applyAiHighlight, clearAiSpotlights)
 * - Smooth timeline & SVG viewBox camera tweens (tweenProgress, zoomToElement, resetViewBox, tweenViewBox)
 * - Pupil manual-control preemption (preemptAiDemonstration)
 */

(function (global) {
  'use strict';

  const SAFE_TUPLE_SEL_RE = /^#[a-zA-Z0-9_\-:]+$/;
  const ALLOWED_TUPLE_ACTIONS = new Set([
    'step-slide',
    'goto-slide',
    'reset-drop-zones',
    'remediate',
    'map-select',
    'map-layer',
    'map-mode',
    'map-zoom',
    'map-cycle',
    'map-speak',
    'map-quiz-hint',
    'viewport-zoom',
    'viewport-reset',
    'snapshot-undo',
    'snapshot-redo',
    'fx-cycle',
    'fx-clear',
    'text-clear',
    'store-save',
    'store-load',
    'store-clear',
    'store-select',
    'bit-set',
    'bit-clear',
    'bit-toggle',
    'call',
    'play',
    'pause',
    'toggle-play',
    'reset',
    'media-key',
    'media-type'
  ]);

  function normalizeSyntheticKeyEvent(rawKey) {
    const s = String(rawKey === undefined || rawKey === null ? '' : rawKey);
    if (!s || s.length > 24 || /[\x00-\x1f\x7f]/.test(s)) return null;
    if (s === 'Space' || s === ' ') return { key: ' ', code: 'Space', keyCode: 32, shiftKey: false, repeat: false, preventDefault() {} };
    if (s === 'Enter' || s === 'Return') return { key: 'Enter', code: 'Enter', keyCode: 13, shiftKey: false, repeat: false, preventDefault() {} };
    if (s === 'Escape' || s === 'Esc') return { key: 'Escape', code: 'Escape', keyCode: 27, shiftKey: false, repeat: false, preventDefault() {} };
    if (s === 'Backspace') return { key: 'Backspace', code: 'Backspace', keyCode: 8, shiftKey: false, repeat: false, preventDefault() {} };
    if (s === 'Tab') return { key: 'Tab', code: 'Tab', keyCode: 9, shiftKey: false, repeat: false, preventDefault() {} };
    if (/^Arrow(Left|Right|Up|Down)$/.test(s)) return { key: s, code: s, keyCode: 0, shiftKey: false, repeat: false, preventDefault() {} };
    const km = /^Key([A-Z])$/.exec(s);
    if (km) return { key: km[1].toLowerCase(), code: s, keyCode: km[1].charCodeAt(0), shiftKey: false, repeat: false, preventDefault() {} };
    const dm = /^Digit([0-9])$/.exec(s);
    if (dm) return { key: dm[1], code: s, keyCode: dm[1].charCodeAt(0), shiftKey: false, repeat: false, preventDefault() {} };
    if (s.length === 1) {
      const code = /^[a-zA-Z]$/.test(s) ? `Key${s.toUpperCase()}` : (/^[0-9]$/.test(s) ? `Digit${s}` : '');
      return { key: s, code, keyCode: s.charCodeAt(0), shiftKey: s >= 'A' && s <= 'Z', repeat: false, preventDefault() {} };
    }
    return null;
  }

  function dispatchSyntheticMediaInput(gestures, kind, rawVal) {
    if (!gestures || typeof gestures.routeMediaInputEvent !== 'function') return false;
    if (typeof gestures.hasActiveMediaInputSink === 'function' && !gestures.hasActiveMediaInputSink()) return false;
    if (kind === 'media-key') {
      const ev = normalizeSyntheticKeyEvent(rawVal);
      if (!ev) return false;
      const r = gestures.routeMediaInputEvent('keydown', ev);
      gestures.routeMediaInputEvent('keyup', ev);
      return Boolean(r && r.routed !== false);
    }
    if (kind === 'media-type') {
      const text = String(rawVal === undefined || rawVal === null ? '' : rawVal)
        .replace(/\r\n?/g, '\n')
        .replace(/[^\x20-\x7e\n]/g, '')
        .slice(0, 64);
      if (!text) return false;
      let anyRouted = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const ev = normalizeSyntheticKeyEvent(ch === '\n' ? 'Enter' : ch);
        if (!ev) continue;
        const r = gestures.routeMediaInputEvent('keydown', ev);
        gestures.routeMediaInputEvent('keyup', ev);
        if (r && r.routed !== false) anyRouted = true;
      }
      return anyRouted;
    }
    return false;
  }

  class ASTAiDirectorMethods {
    ensureAiSpotlightStyles() {
      if (typeof document === 'undefined' || document.getElementById('ai-spotlight-styles')) return;
      try {
        const st = document.createElement('style');
        st.id = 'ai-spotlight-styles';
        st.textContent = `
          @keyframes aiSpotlightPulse {
            0% { filter: drop-shadow(0 0 4px var(--ai-pulse-color, #38bdf8)); }
            50% { filter: drop-shadow(0 0 16px var(--ai-pulse-color, #38bdf8)) drop-shadow(0 0 28px rgba(56, 189, 248, 0.65)); stroke: var(--ai-pulse-color, #38bdf8) !important; }
            100% { filter: drop-shadow(0 0 4px var(--ai-pulse-color, #38bdf8)); }
          }
          .ai-spotlight-pulse {
            animation: aiSpotlightPulse 1.25s ease-in-out infinite alternate !important;
            vector-effect: non-scaling-stroke;
          }
        `;
        document.head.appendChild(st);
      } catch (_) {}
    }

    async executeAiVisualCommand(packet) {
      if (!packet || !Array.isArray(packet.actions)) return;
      this.isAiDemonstrating = true;
      this._aiPreempted = false;
      this.notifyParent({
        type: 'AI_DEMO_START',
        transactionId: packet.transactionId,
        pedagogicalIntent: packet.pedagogicalIntent,
        actions: packet.actions
      });

      try {
        for (const action of packet.actions) {
          if (this._aiPreempted) break;
          await this._runSingleAiAction(action);
        }
      } catch (err) {
        console.warn('[AST Engine] Error during AI demonstration:', err);
      } finally {
        if (!this._aiPreempted) {
          this.isAiDemonstrating = false;
          this.notifyParent({
            type: 'AI_DEMO_COMPLETE',
            transactionId: packet.transactionId
          });
        }
      }
    }

    async _runSingleAiAction(action) {
      if (!action || this._aiPreempted) return;

      switch (action.type) {
        case 'SEEK': {
          const target = typeof action.targetProgress === 'number' ? action.targetProgress : 0.5;
          const duration = action.durationMs || 800;
          await this.tweenProgress(target, duration);
          break;
        }

        case 'HIGHLIGHT': {
          if (action.selector) {
            this.applyAiHighlight(action.selector, action.pulseColor || '#38bdf8', action.durationMs || 4500);
          }
          break;
        }

        case 'ZOOM_ELEMENT': {
          if (action.selector) {
            await this.zoomToElement(action.selector, action.durationMs || 700);
          }
          break;
        }

        case 'RESET_VIEW': {
          await this.resetViewBox(action.durationMs || 600);
          break;
        }

        case 'SET_VARIABLE': {
          if (action.variable !== undefined) {
            this.setVar(action.variable, action.value, true);
          }
          break;
        }

        case 'STEP': {
          if (typeof action.stepIndex === 'number' && this.uiController && typeof this.uiController.stepToKeyframe === 'function') {
            this.uiController.stepToKeyframe(action.stepIndex);
          } else {
            this.step(0.1);
          }
          break;
        }

        case 'NARRATE': {
          if (action.text) {
            this.narrateText(action.text, action.language);
          }
          break;
        }

        case 'ROTATE_CAMERA':
        case 'ORBIT': {
          const targetTheta = action.theta !== undefined ? action.theta : this.cameraOrbit.yawOffset + (action.deltaTheta || 0);
          const targetPhi = action.phi !== undefined ? action.phi : this.cameraOrbit.pitchOffset + (action.deltaPhi || 0);
          await this.tweenCameraOrbit(targetTheta, targetPhi, action.durationMs || 600);
          break;
        }

        case 'NUDGE': {
          if (action.target && Array.isArray(action.dxyz)) {
            await this.tweenNudgeNode(action.target, action.dxyz, action.durationMs || 500);
          }
          break;
        }

        case 'PROBE_MOVE': {
          if (action.target && Array.isArray(action.xyz)) {
            await this.tweenProbeTo(action.target, action.xyz, action.durationMs || 500);
          }
          break;
        }

        case 'CAST_RAY': {
          this.emitSpatialTelemetry('ACTION_RAY', action.screenX, action.screenY);
          break;
        }

        case 'CLICK_TARGET': {
          if (action.selector) {
            this.triggerGestureClick(action.selector);
          }
          break;
        }

        case 'GESTURE_ACTION': {
          if (action.action) {
            this.triggerGestureAction(action.action, {
              target: action.target,
              value: action.value,
              delta: action.delta
            });
          }
          break;
        }

        default:
          break;
      }
    }

    /**
     * Triggers matching declarative :clickable/:button gestures for a safe #id selector
     * through the Gesture VM so Host Gesture Policy (readOnly, maxActionsPerSec) is enforced.
     */
    triggerGestureClick(selector) {
      if (typeof selector !== 'string' || !SAFE_TUPLE_SEL_RE.test(selector.trim())) return false;
      const sel = selector.trim();
      const gestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
      if (!gestures || !this.scene || typeof gestures._applyGesturePress !== 'function') return false;

      const list = typeof gestures._getNormalizedSceneGestures === 'function'
        ? gestures._getNormalizedSceneGestures(this.scene)
        : (Array.isArray(this.scene.gestures) ? this.scene.gestures : []);
      if (!Array.isArray(list) || list.length === 0) return false;

      const stage = typeof this.getStageSvg === 'function' ? this.getStageSvg() : null;
      const targetEl = stage && typeof stage.querySelector === 'function' ? stage.querySelector(sel) : null;

      let fired = false;
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        if (!g || (g.type !== 'clickable' && g.type !== 'button' && g.type !== 'toggleable' && g.type !== 'holdable')) {
          continue;
        }
        let matchedEl = null;
        if (g.target === sel || g.hitTarget === sel) {
          matchedEl = targetEl;
        } else if (targetEl && typeof targetEl.closest === 'function') {
          if (g.target) matchedEl = targetEl.closest(g.target);
          if (!matchedEl && g.hitTarget) matchedEl = targetEl.closest(g.hitTarget);
          if (!matchedEl) continue;
        } else {
          continue;
        }
        if (gestures._applyGesturePress(g, matchedEl, this.scene)) {
          fired = true;
        }
      }
      return fired;
    }

    /**
     * Executes an allowlisted declarative skill or playback action through the Gesture VM,
     * inheriting matching skill configuration (:slot, :vars, :count, :fn, etc.) and enforcing
     * the Host Gesture Policy Envelope.
     */
    triggerGestureAction(actionName, opts = {}) {
      const norm = String(actionName || '').trim().toLowerCase();
      if (!norm || !ALLOWED_TUPLE_ACTIONS.has(norm)) return false;

      const gestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
      const isReadOnly = Boolean(gestures && gestures.gesturePolicy && gestures.gesturePolicy.readOnly === true);

      if (norm === 'play') {
        if (typeof this.play === 'function') { this.play(); return true; }
        return false;
      }
      if (norm === 'pause') {
        if (typeof this.pause === 'function') { this.pause(); return true; }
        return false;
      }
      if (norm === 'toggle-play') {
        if (this.isPlaying && typeof this.pause === 'function') { this.pause(); return true; }
        if (!this.isPlaying && typeof this.play === 'function') { this.play(); return true; }
        return false;
      }
      if (norm === 'reset') {
        if (isReadOnly) return false;
        if (typeof this.reset === 'function') { this.reset(); return true; }
        if (typeof this.seek === 'function') { this.seek(0, true); return true; }
        return false;
      }
      if (norm === 'media-key' || norm === 'media-type') {
        if (isReadOnly) return false;
        return dispatchSyntheticMediaInput(gestures, norm, opts ? opts.value : undefined);
      }

      if (!gestures || !this.scene || typeof gestures._applyGesturePress !== 'function') return false;

      const list = typeof gestures._getNormalizedSceneGestures === 'function'
        ? gestures._getNormalizedSceneGestures(this.scene)
        : (Array.isArray(this.scene.gestures) ? this.scene.gestures : []);

      let matched = null;
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          const g = list[i];
          if (!g || g.action !== norm) continue;
          if (opts && opts.target && g.target === opts.target) {
            matched = g;
            break;
          }
          if (!matched) matched = g;
        }
      }

      const desc = matched ? Object.assign({}, matched) : { action: norm };
      if (opts && opts.target && SAFE_TUPLE_SEL_RE.test(opts.target)) desc.target = opts.target;
      if (opts && opts.value !== undefined) desc.val = opts.value;
      if (opts && typeof opts.delta === 'number' && Number.isFinite(opts.delta)) desc.delta = opts.delta;

      const stage = typeof this.getStageSvg === 'function' ? this.getStageSvg() : null;
      const matchedEl = (desc.target && stage && typeof stage.querySelector === 'function')
        ? stage.querySelector(desc.target)
        : null;

      return Boolean(gestures._applyGesturePress(desc, matchedEl, this.scene));
    }

    tweenProgress(targetProgress, durationMs = 800) {
      return new Promise((resolve) => {
        if (this._activeAiTweenId) {
          cancelAnimationFrame(this._activeAiTweenId);
          this._activeAiTweenId = null;
        }

        const startP = this.progress;
        const endP = Math.max(0.0, Math.min(1.0, targetProgress));
        if (Math.abs(startP - endP) < 0.002 || durationMs <= 20) {
          this.seek(endP, true);
          return resolve();
        }

        const startTime = performance.now();
        const duration = Math.max(100, durationMs);

        const step = (now) => {
          if (this._aiPreempted) {
            this._activeAiTweenId = null;
            return resolve();
          }

          const elapsed = now - startTime;
          const t = Math.min(1.0, elapsed / duration);
          // Ease in-out cubic
          const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const currentP = startP + (endP - startP) * ease;
          this.seek(currentP, true);

          if (t < 1.0) {
            this._activeAiTweenId = requestAnimationFrame(step);
          } else {
            this._activeAiTweenId = null;
            resolve();
          }
        };

        this._activeAiTweenId = requestAnimationFrame(step);
      });
    }

    applyAiHighlight(selector, pulseColor = '#38bdf8', durationMs = 4500) {
      this.ensureAiSpotlightStyles();
      if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.highlightTarget === 'function') {
        global.ASTSharedRenderBoundary.highlightTarget(selector, durationMs, 'player-stage');
      }
      const stage = this.getStageSvg();
      if (!stage) return;

      const nodes = Array.from(stage.querySelectorAll(selector));
      if (!nodes.length) return;

      if (!this._aiHighlightedNodes) this._aiHighlightedNodes = new Set();

      nodes.forEach((node) => {
        node.classList.add('ai-spotlight-pulse');
        node.style.setProperty('--ai-pulse-color', pulseColor);
        this._aiHighlightedNodes.add(node);
      });

      if (this._aiHighlightTimer) clearTimeout(this._aiHighlightTimer);
      this._aiHighlightTimer = setTimeout(() => {
        this.clearAiSpotlights();
      }, durationMs);
    }

    clearAiSpotlights() {
      if (this._aiHighlightTimer) {
        clearTimeout(this._aiHighlightTimer);
        this._aiHighlightTimer = null;
      }
      if (this._aiHighlightedNodes) {
        this._aiHighlightedNodes.forEach((node) => {
          if (node && node.classList) {
            node.classList.remove('ai-spotlight-pulse');
            node.style.removeProperty('--ai-pulse-color');
          }
        });
        this._aiHighlightedNodes.clear();
      }
    }

    zoomToElement(selector, durationMs = 700) {
      return new Promise((resolve) => {
        const stage = this.getStageSvg();
        if (!stage) return resolve();

        if (!this._defaultViewBox) {
          this._defaultViewBox = stage.getAttribute('viewBox') || '0 0 800 480';
        }

        const el = stage.querySelector(selector);
        if (!el || typeof el.getBBox !== 'function') return resolve();

        try {
          const bbox = el.getBBox();
          if (!bbox || bbox.width <= 0 || bbox.height <= 0) return resolve();

          // Calculate padded framing around target element
          const pad = Math.max(bbox.width, bbox.height) * 0.45 + 30;
          const targetX = Math.max(0, bbox.x - pad);
          const targetY = Math.max(0, bbox.y - pad);
          const targetW = bbox.width + pad * 2;
          const targetH = bbox.height + pad * 2;

          this.tweenViewBox(targetX, targetY, targetW, targetH, durationMs).then(resolve);
        } catch (_) {
          resolve();
        }
      });
    }

    resetViewBox(durationMs = 600) {
      return new Promise((resolve) => {
        const stage = this.getStageSvg();
        if (!stage || !this._defaultViewBox) return resolve();
        const parts = this._defaultViewBox.split(/\s+/).map(Number);
        if (parts.length === 4) {
          this.tweenViewBox(parts[0], parts[1], parts[2], parts[3], durationMs).then(resolve);
        } else {
          stage.setAttribute('viewBox', this._defaultViewBox);
          resolve();
        }
      });
    }

    tweenViewBox(targetX, targetY, targetW, targetH, durationMs = 600) {
      return new Promise((resolve) => {
        const stage = this.getStageSvg();
        if (!stage) return resolve();

        if (this._activeAiViewBoxTweenId) {
          cancelAnimationFrame(this._activeAiViewBoxTweenId);
          this._activeAiViewBoxTweenId = null;
        }

        const currentVb = (stage.getAttribute('viewBox') || this._defaultViewBox || '0 0 800 480').split(/\s+/).map(Number);
        const [startX, startY, startW, startH] = currentVb.length === 4 ? currentVb : [0, 0, 800, 480];

        const startTime = performance.now();
        const duration = Math.max(50, durationMs);

        const step = (now) => {
          if (this._aiPreempted) {
            this._activeAiViewBoxTweenId = null;
            return resolve();
          }

          const elapsed = now - startTime;
          const t = Math.min(1.0, elapsed / duration);
          const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

          const cx = startX + (targetX - startX) * ease;
          const cy = startY + (targetY - startY) * ease;
          const cw = startW + (targetW - startW) * ease;
          const ch = startH + (targetH - startH) * ease;

          stage.setAttribute('viewBox', `${cx.toFixed(1)} ${cy.toFixed(1)} ${cw.toFixed(1)} ${ch.toFixed(1)}`);

          if (t < 1.0) {
            this._activeAiViewBoxTweenId = requestAnimationFrame(step);
          } else {
            this._activeAiViewBoxTweenId = null;
            resolve();
          }
        };

        this._activeAiViewBoxTweenId = requestAnimationFrame(step);
      });
    }

    preemptAiDemonstration(reason = 'USER_INPUT') {
      if (!this.isAiDemonstrating && !this._activeAiTweenId && !this._activeAiViewBoxTweenId) return;
      this.isAiDemonstrating = false;
      this._aiPreempted = true;

      if (this._activeAiTweenId) {
        cancelAnimationFrame(this._activeAiTweenId);
        this._activeAiTweenId = null;
      }
      if (this._activeAiViewBoxTweenId) {
        cancelAnimationFrame(this._activeAiViewBoxTweenId);
        this._activeAiViewBoxTweenId = null;
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }

      this.clearAiSpotlights();
      this.resetViewBox(300);

      this.notifyParent({
        type: 'PUPIL_PREEMPTION',
        reason,
        timestamp: Date.now()
      });

      if (this.uiController && typeof this.uiController.showToast === 'function') {
        this.uiController.showToast('✋ Pupil in manual control', 1500);
      }
    }
  }

  const ASTAiDirector = {};
  const _proto = ASTAiDirectorMethods.prototype;
  const _names = Object.getOwnPropertyNames(_proto);
  for (let i = 0; i < _names.length; i++) {
    const _name = _names[i];
    if (_name !== 'constructor') {
      ASTAiDirector[_name] = _proto[_name];
    }
  }

  global.ASTAiDirector = ASTAiDirector;
  if (typeof window !== 'undefined') {
    window.ASTAiDirector = ASTAiDirector;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
