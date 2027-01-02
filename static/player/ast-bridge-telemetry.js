/**
 * static/player/ast-bridge-telemetry.js
 *
 * St Joseph's AST Vector Media Player — Bridge Telemetry, Profiler, Spatial Actuation & WebMCP AI Handlers
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Peer module loaded strictly before static/player/ast-bridge.js.
 * Zero external dependencies; every handler receives (ctx) = { engine, uiController, data, event, global }.
 */

(function (global) {
  'use strict';

  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function resolveProfilerCtor() {
    return global.ASTProfiler || (typeof window !== 'undefined' ? window.ASTProfiler : undefined);
  }

  function resolveLazyLoader() {
    return global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : undefined);
  }

  const handlers = Object.create(null);

  // --- Spatial Actuation, Voice & AI Co-Pilot ---
  handlers.ACTUATE_OPCODE = ({ engine, data }) => {
    if (typeof engine.actuateOpcode === 'function') engine.actuateOpcode(data.opcode);
  };

  handlers.CAST_CAMERA_RAY = ({ engine }) => {
    if (typeof engine.castCameraRay === 'function') engine.castCameraRay();
  };

  handlers.NUDGE_NODE = ({ engine, data }) => {
    if (typeof engine.actuateNode === 'function') {
      const dxyz = Array.isArray(data.dxyz) ? data.dxyz : [0, 0, 0];
      engine.actuateNode(data.target, Number(dxyz[0]) || 0, Number(dxyz[1]) || 0, Number(dxyz[2]) || 0, true);
    }
  };

  handlers.VOICE_COMMAND = ({ engine, data }) => {
    if (typeof engine.handleVoiceCommand === 'function') engine.handleVoiceCommand(data.command);
  };

  const handleToggleVoiceCommands = ({ engine }) => {
    if (typeof engine.toggleVoiceRecognition === 'function') engine.toggleVoiceRecognition();
  };
  handlers.TOGGLE_VOICE_COMMANDS = handleToggleVoiceCommands;
  handlers.START_VOICE_COMMANDS = handleToggleVoiceCommands;
  handlers.STOP_VOICE_COMMANDS = handleToggleVoiceCommands;

  handlers.AI_VISUAL_COMMAND = ({ engine, data }) => {
    if (typeof engine.executeAiVisualCommand === 'function') {
      engine.executeAiVisualCommand(data.packet || data);
    }
  };

  handlers.PUPIL_INTERRUPT = ({ engine }) => {
    if (typeof engine.preemptAiDemonstration === 'function') {
      engine.preemptAiDemonstration('PUPIL_INTERRUPT');
    } else if (typeof engine.cancelSpeech === 'function') {
      engine.cancelSpeech();
    }
  };

  // --- Performance HUD & Profiler Capture ---
  const handlePerfHud = ({ engine, data }) => {
    const hudStore = typeof globalThis !== 'undefined' ? globalThis.ASTLocalStore : null;
    const enabled = typeof data.enabled === 'boolean' ? data.enabled : (!engine.profiler || engine.profiler.silent);

    const finishHud = () => {
      if (hudStore) {
        try {
          hudStore.setItem('app_perf_hud_enabled', String(enabled));
          if (data.mode) hudStore.setItem('app_hud_verbosity', data.mode);
          if (typeof data.strictAlarm === 'boolean') hudStore.setItem('app_frame_budget_alert', String(data.strictAlarm));
        } catch (_) {}
      }
      if (typeof engine.notifyParent === 'function') {
        engine.notifyParent({
          type: 'PERF_HUD_UPDATED',
          enabled: Boolean(engine.profiler && !engine.profiler.silent),
          mode: engine.profiler ? engine.profiler.mode : 'minimal'
        });
      }
    };

    if (!enabled) {
      if (engine.profiler && typeof engine.profiler.destroy === 'function') {
        engine.profiler.destroy();
      }
      engine.profiler = null;
      finishHud();
      return;
    }

    const mode = data.mode || (hudStore && hudStore.getItem('app_hud_verbosity')) || 'minimal';
    const strictAlarm = typeof data.strictAlarm === 'boolean'
      ? data.strictAlarm
      : Boolean(hudStore && hudStore.getItem('app_frame_budget_alert') === 'true');

    const mountHud = (ProfCtor) => {
      if (!engine.profiler) {
        engine.profiler = ProfCtor ? new ProfCtor({ mode, strictAlarm, silent: false }) : null;
      } else {
        engine.profiler.silent = false;
        engine.profiler.mode = mode;
        engine.profiler.strictAlarm = strictAlarm;
      }
      const stage = typeof engine.getStageSvg === 'function' ? engine.getStageSvg() : null;
      if (stage && engine.profiler && typeof engine.profiler.mount === 'function') {
        engine.profiler.mount(stage);
      }
      finishHud();
    };

    const existingCtor = resolveProfilerCtor();
    const lazy = resolveLazyLoader();
    if (!existingCtor && lazy && typeof lazy.ensureProfiler === 'function') {
      lazy.ensureProfiler().then(mountHud).catch(() => finishHud());
    } else {
      mountHud(existingCtor);
    }
  };
  handlers.SET_PERF_HUD = handlePerfHud;
  handlers.TOGGLE_PERF_HUD = handlePerfHud;
  handlers.UPDATE_PERF_HUD = handlePerfHud;

  handlers.START_PROF_CAPTURE = ({ engine, data }) => {
    const beginCapture = (ProfCtor) => {
      if (!engine.profiler) {
        engine.profiler = ProfCtor ? new ProfCtor({ mode: 'minimal', strictAlarm: false, silent: true }) : null;
      }
      if (engine.profiler && typeof engine.profiler.startCapture === 'function') {
        engine.profiler.startCapture();
      }
      if (data.ensurePlaying !== false && !engine.isPlaying && typeof engine.play === 'function') {
        engine.play();
      }
      if (typeof engine.notifyParent === 'function') {
        engine.notifyParent({
          type: 'PROF_CAPTURE_STARTED',
          requestId: data.requestId || null
        });
      }
    };

    const existingCtor = resolveProfilerCtor();
    const lazy = resolveLazyLoader();
    if (!existingCtor && lazy && typeof lazy.ensureProfiler === 'function') {
      lazy.ensureProfiler().then(beginCapture).catch(() => beginCapture(null));
    } else {
      beginCapture(existingCtor);
    }
  };

  handlers.STOP_PROF_CAPTURE = ({ engine, data }) => {
    const vsyncBudgetMs = typeof data.vsyncBudgetMs === 'number' && Number.isFinite(data.vsyncBudgetMs) && data.vsyncBudgetMs > 0
      ? data.vsyncBudgetMs
      : 16.67;
    const stats = engine.profiler && typeof engine.profiler.stopCapture === 'function'
      ? engine.profiler.stopCapture(vsyncBudgetMs)
      : {
          sampleCount: 0,
          meanMs: null,
          p95Ms: null,
          p99Ms: null,
          maxMs: null,
          maxActiveFrameMs: null,
          hiddenFrameCount: 0,
          visibilityTransitions: 0,
          framesOver16_67ms: 0,
          overBudgetPct: null,
          vsyncBudgetMs: Number(vsyncBudgetMs.toFixed(2)),
          rawVsyncOverruns: 0,
          rawVsyncOverrunPct: null,
          severeFrameDrops: 0,
          severeFrameDropPct: null,
          estimatedFps: null,
          meanComputeMs: null,
          p95ComputeMs: null
        };

    const memObj = (typeof performance !== 'undefined' && performance.memory) ? performance.memory : null;
    let emitterParticles = 0;
    if (engine.emitters && typeof engine.emitters.values === 'function') {
      for (const em of engine.emitters.values()) {
        emitterParticles += Number(em.activeCount || em.count || (Array.isArray(em.particles) ? em.particles.length : 0) || 0);
      }
    }

    if (typeof engine.notifyParent === 'function') {
      engine.notifyParent({
        type: 'PROF_CAPTURE_RESULT',
        requestId: data.requestId || null,
        stats,
        memory: {
          wasmPoolBytes: 458752,
          wasmPages: 7,
          usedJsHeapBytes: memObj ? Number(memObj.usedJSHeapSize || 0) : 0,
          totalJsHeapBytes: memObj ? Number(memObj.totalJSHeapSize || 0) : 0
        },
        activeMetrics: {
          activeScopes: Array.isArray(engine.activeScopes) ? engine.activeScopes.length : 0,
          activeLedgers: Array.isArray(engine.activeLedgers) ? engine.activeLedgers.length : 0,
          physicsBodies: engine.physics && Array.isArray(engine.physics.bodies) ? engine.physics.bodies.length : 0,
          physicsSprings: engine.physics && Array.isArray(engine.physics.springs) ? engine.physics.springs.length : 0,
          substeps: engine.physics ? Number(engine.physics.substeps || 4) : 4,
          emitterParticles
        }
      });
    }
  };

  // --- State Snapshot & WebMCP Tuple Execution ---
  const handleStateRequest = ({ engine, data }) => {
    const state = typeof engine.getEngineStateSummary === 'function'
      ? engine.getEngineStateSummary(Boolean(data.includeSvgBytes))
      : null;
    if (typeof engine.notifyParent !== 'function') return;
    if (data.type === 'GET_CONTEXT_SNAPSHOT') {
      engine.notifyParent({ type: 'CONTEXT_SNAPSHOT', requestId: data.requestId || null, snapshot: state });
    } else {
      engine.notifyParent({ type: 'ENGINE_STATE_RESPONSE', requestId: data.requestId || null, state });
    }
  };
  handlers.GET_CONTEXT_SNAPSHOT = handleStateRequest;
  handlers.GET_ENGINE_STATE = handleStateRequest;

  function toPlainClone(val, depth) {
    if (depth > 6) return null;
    if (val === null || val === undefined) return val;
    const t = typeof val;
    if (t === 'number') return Number.isFinite(val) ? val : 0;
    if (t === 'string' || t === 'boolean') return val;
    if (Array.isArray(val)) {
      const out = new Array(val.length);
      for (let i = 0; i < val.length; i++) out[i] = toPlainClone(val[i], depth + 1);
      return out;
    }
    if (t === 'object') {
      const out = {};
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (FORBIDDEN_KEYS.has(k)) continue;
        out[k] = toPlainClone(val[k], depth + 1);
      }
      return out;
    }
    return null;
  }

  handlers.EXPORT_LESSON_STATE = ({ engine, data }) => {
    if (!engine || typeof engine.notifyParent !== 'function') return;
    const sceneId = String((engine.scene && engine.scene.id) || engine.activePresetId || '').trim();
    const varsOut = {};
    if (engine.vars && typeof engine.vars === 'object') {
      const keys = Object.keys(engine.vars);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!k || k.startsWith('_') || FORBIDDEN_KEYS.has(k)) continue;
        const v = engine.vars[k];
        if (typeof v === 'number' && Number.isFinite(v)) varsOut[k] = v;
        else if (typeof v === 'boolean' || typeof v === 'string') varsOut[k] = v;
      }
    }
    let scriptState = null;
    if (engine.scriptVm && typeof engine.scriptVm.hasFunction === 'function' && engine.scriptVm.hasFunction('onExportState')) {
      try {
        const res = engine.scriptVm.call('onExportState');
        if (res && res.ok && res.value && typeof res.value === 'object') {
          scriptState = toPlainClone(res.value, 0);
        }
      } catch (_) {}
    }
    if (!scriptState && engine.arcade && engine.arcade.circuitLabs && engine.arcade.circuitLabs.size > 0) {
      try {
        const firstCl = engine.arcade.circuitLabs.values().next().value;
        if (firstCl && typeof firstCl.exportState === 'function') {
          scriptState = toPlainClone(firstCl.exportState(), 0);
        }
      } catch (_) {}
    }
    engine.notifyParent({
      type: 'LESSON_STATE_EXPORTED',
      requestId: data.requestId || null,
      snapshot: {
        presetId: sceneId,
        progress: typeof engine.progress === 'number' && Number.isFinite(engine.progress) ? engine.progress : 0,
        vars: varsOut,
        scriptState
      }
    });
  };

  handlers.RESTORE_LESSON_STATE = ({ engine, data }) => {
    if (!engine) return;
    const snap = data && data.snapshot && typeof data.snapshot === 'object' ? data.snapshot : null;
    if (!snap) {
      if (typeof engine.notifyParent === 'function') {
        engine.notifyParent({ type: 'LESSON_STATE_RESTORED', requestId: data.requestId || null, ok: false });
      }
      return;
    }

    // Suppress smooth piece glide CSS transitions during instant state restore
    const stageSvg = typeof engine.getStageSvg === 'function' ? engine.getStageSvg() : engine.stageSvg;
    if (stageSvg && stageSvg.classList) {
      stageSvg.classList.add('lumina-glide-snap');
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (stageSvg && stageSvg.classList) stageSvg.classList.remove('lumina-glide-snap');
          });
        });
      } else {
        stageSvg.classList.remove('lumina-glide-snap');
      }
    }

    let ok = true;
    if (typeof snap.progress === 'number' && Number.isFinite(snap.progress)) {
      const p = Math.max(0, Math.min(1, snap.progress));
      engine.progress = p;
      if (typeof engine.seek === 'function') {
        try { engine.seek(p); } catch (_) {}
      }
    }

    if (snap.vars && typeof snap.vars === 'object' && engine.vars) {
      const declared = (engine.scene && engine.scene.vars) || {};
      const keys = Object.keys(snap.vars);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!SAFE_VAR_RE.test(k) || FORBIDDEN_KEYS.has(k) || k.startsWith('_')) continue;
        let v = snap.vars[k];
        const tv = typeof v;
        if (tv !== 'number' && tv !== 'string' && tv !== 'boolean') continue;
        if (tv === 'number') {
          if (!Number.isFinite(v)) continue;
          const decl = declared[k];
          if (decl && typeof decl === 'object') {
            if (typeof decl.min === 'number' && v < decl.min) v = decl.min;
            if (typeof decl.max === 'number' && v > decl.max) v = decl.max;
          }
        }
        engine.vars[k] = v;
      }
    }

    if (snap.scriptState && engine.scriptVm && typeof engine.scriptVm.hasFunction === 'function' && engine.scriptVm.hasFunction('onRestoreState')) {
      try {
        const res = engine.scriptVm.call('onRestoreState', snap.scriptState);
        if (!res || !res.ok || res.value === false) ok = false;
      } catch (_) {
        ok = false;
      }
    } else if (snap.scriptState && snap.scriptState.kind === 'circuit' && engine.arcade && engine.arcade.circuitLabs && engine.arcade.circuitLabs.size > 0) {
      try {
        const firstCl = engine.arcade.circuitLabs.values().next().value;
        if (firstCl && typeof firstCl.restoreState === 'function') {
          if (!firstCl.restoreState(snap.scriptState)) ok = false;
        }
      } catch (_) {
        ok = false;
      }
    }

    if (typeof engine.updateComputedVars === 'function') {
      engine.updateComputedVars(engine.progress || 0);
    }
    if (typeof engine.applyBindings === 'function') {
      engine.applyBindings(engine.progress || 0, 0, false);
    }

    if (typeof engine.notifyParent === 'function') {
      engine.notifyParent({
        type: 'LESSON_STATE_RESTORED',
        requestId: data.requestId || null,
        ok
      });
    }
  };

  const SAFE_VAR_RE = /^[a-zA-Z0-9_]+$/;
  const SAFE_SEL_RE = /^#[a-zA-Z0-9_\-:]+$/;
  const SAFE_ACT_RE = /^[a-zA-Z0-9_\-]+$/;
  const ALLOWED_TUPLE_ACTIONS = new Set([
    'step-slide', 'goto-slide', 'reset-drop-zones', 'remediate',
    'map-select', 'map-layer', 'map-mode', 'map-zoom', 'map-cycle', 'map-speak', 'map-quiz-hint',
    'viewport-zoom', 'viewport-reset', 'snapshot-undo', 'snapshot-redo',
    'fx-cycle', 'fx-clear', 'text-clear', 'store-save', 'store-load', 'store-clear',
    'call', 'play', 'pause', 'toggle-play', 'reset', 'media-key', 'media-type'
  ]);

  function _normalizeMediaKeyEv(rawKey) {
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

  function _dispatchMediaInputFallback(gSub, kind, rawVal) {
    if (!gSub || typeof gSub.routeMediaInputEvent !== 'function') return false;
    if (typeof gSub.hasActiveMediaInputSink === 'function' && !gSub.hasActiveMediaInputSink()) return false;
    if (kind === 'media-key') {
      const ev = _normalizeMediaKeyEv(rawVal);
      if (!ev) return false;
      const r = gSub.routeMediaInputEvent('keydown', ev);
      gSub.routeMediaInputEvent('keyup', ev);
      return Boolean(r && r.routed !== false);
    }
    if (kind === 'media-type') {
      const text = String(rawVal === undefined || rawVal === null ? '' : rawVal)
        .replace(/\r\n?/g, '\n')
        .replace(/[^\x20-\x7e\n]/g, '')
        .slice(0, 64);
      if (!text) return false;
      let any = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const ev = _normalizeMediaKeyEv(ch === '\n' ? 'Enter' : ch);
        if (!ev) continue;
        const r = gSub.routeMediaInputEvent('keydown', ev);
        gSub.routeMediaInputEvent('keyup', ev);
        if (r && r.routed !== false) any = true;
      }
      return any;
    }
    return false;
  }

  function tokenizeTupleBody(body) {
    const tokens = [];
    let i = 0;
    const n = body.length;
    while (i < n) {
      while (i < n && /\s/.test(body[i])) i++;
      if (i >= n) break;
      const ch = body[i];
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i++;
        let val = '';
        while (i < n) {
          const c = body[i];
          if (c === '\\' && i + 1 < n) { val += body[i + 1]; i += 2; }
          else if (c === quote) { i++; break; }
          else { val += c; i++; }
        }
        tokens.push({ kind: 'string', value: val });
        continue;
      }
      if (ch === '[') {
        const start = i + 1;
        i++;
        while (i < n && body[i] !== ']') i++;
        const inner = body.slice(start, i).trim();
        if (i < n && body[i] === ']') i++;
        tokens.push({ kind: 'vector', value: inner });
        continue;
      }
      const start = i;
      while (i < n && !/[\s()[\]"']/.test(body[i])) i++;
      const word = body.slice(start, i);
      if (!word) { i++; continue; }
      tokens.push({ kind: word[0] === ':' ? 'keyword' : 'atom', value: word[0] === ':' ? word.toLowerCase() : word });
    }
    return tokens;
  }

  function extractTupleBodies(input) {
    const bodies = [];
    const str = String(input || '').trim();
    if (!str) return bodies;
    const lower = str.toLowerCase();
    let searchFrom = 0;
    while (searchFrom < str.length) {
      const start = lower.indexOf('(:act', searchFrom);
      if (start < 0) break;
      const afterHead = start + 5;
      if (afterHead < str.length && !/[\s)]/.test(str[afterHead])) {
        searchFrom = afterHead;
        continue;
      }
      let depth = 0;
      let inQuote = null;
      let escaped = false;
      let end = -1;
      for (let i = start; i < str.length; i++) {
        const ch = str[i];
        if (inQuote) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === inQuote) inQuote = null;
          continue;
        }
        if (ch === '"' || ch === "'") inQuote = ch;
        else if (ch === '(') depth++;
        else if (ch === ')') {
          depth--;
          if (depth === 0) { end = i + 1; break; }
        }
      }
      if (end > start) {
        bodies.push(str.slice(afterHead, end - 1).trim());
        searchFrom = end;
      } else {
        break;
      }
    }
    if (bodies.length === 0 && lower.startsWith('(:act')) {
      bodies.push(str.replace(/^\(:act\s*/i, '').replace(/\)\s*$/, ''));
    }
    return bodies;
  }

  function parseVec3(raw) {
    const nums = String(raw || '').split(/[\s,]+/).filter(Boolean).map(Number);
    if (nums.length !== 3 || nums.some((v) => !Number.isFinite(v))) return null;
    return nums;
  }

  function parseActionTupleForEngine(tupleStr, engine) {
    const actions = [];
    const rejectedSelectors = [];
    const rejectedActions = [];
    const bodies = extractTupleBodies(tupleStr);

    for (let b = 0; b < bodies.length; b++) {
      const tokens = tokenizeTupleBody(bodies[b]);
      let i = 0;
      while (i < tokens.length) {
        const tok = tokens[i];
        if (tok.kind !== 'keyword') { i++; continue; }
        const kw = tok.value;

        if (kw === ':seek' && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const p = parseFloat(tokens[i + 1].value);
          if (Number.isFinite(p)) {
            actions.push({ type: 'SEEK', slot: 'seek', targetProgress: Math.max(0, Math.min(1, p)), durationMs: 650 });
          }
          i += 2;
          continue;
        }
        if ((kw === ':highlight' || kw === ':spotlight') && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const sel = tokens[i + 1].value.trim();
          if (SAFE_SEL_RE.test(sel)) {
            actions.push({ type: 'HIGHLIGHT', slot: 'highlight', selector: sel, pulseColor: '#38bdf8', durationMs: 2400 });
          } else {
            rejectedSelectors.push(sel);
          }
          i += 2;
          continue;
        }
        if (kw === ':zoom' && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const sel = tokens[i + 1].value.trim();
          if (SAFE_SEL_RE.test(sel)) {
            actions.push({ type: 'ZOOM_ELEMENT', slot: 'zoom', selector: sel, durationMs: 650 });
          } else {
            rejectedSelectors.push(sel);
          }
          i += 2;
          continue;
        }
        if ((kw === ':orbit' || kw === ':rotate-camera' || kw === ':camera')) {
          let theta = null;
          let phi = null;
          let consumed = 1;
          while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
            const sub = tokens[i + consumed].value;
            const val = tokens[i + consumed + 1];
            if (sub === ':theta' && val && val.kind !== 'keyword') {
              const n = parseFloat(val.value);
              if (Number.isFinite(n)) theta = n;
              consumed += 2;
            } else if (sub === ':phi' && val && val.kind !== 'keyword') {
              const n = parseFloat(val.value);
              if (Number.isFinite(n)) phi = n;
              consumed += 2;
            } else break;
          }
          if (theta !== null && phi !== null) {
            actions.push({ type: 'ROTATE_CAMERA', slot: 'orbit', theta, phi, durationMs: 650 });
          }
          i += consumed;
          continue;
        }
        if (kw === ':nudge' || kw === ':probe-move') {
          const isNudge = kw === ':nudge';
          let target = null;
          let vec = null;
          let consumed = 1;
          while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
            const sub = tokens[i + consumed].value;
            const val = tokens[i + consumed + 1];
            if (sub === ':target' && val && val.kind !== 'keyword') {
              const sel = val.value.trim();
              if (SAFE_SEL_RE.test(sel)) target = sel;
              else rejectedSelectors.push(sel);
              consumed += 2;
            } else if ((isNudge ? sub === ':dxyz' : sub === ':xyz') && val && val.kind === 'vector') {
              vec = parseVec3(val.value);
              consumed += 2;
            } else break;
          }
          if (target && vec) {
            actions.push(isNudge
              ? { type: 'NUDGE', slot: 'nudge', target, dxyz: vec, durationMs: 550 }
              : { type: 'PROBE_MOVE', slot: 'probe-move', target, xyz: vec, durationMs: 550 });
          }
          i += consumed;
          continue;
        }
        if (kw === ':var' && tokens[i + 1] && tokens[i + 2] && tokens[i + 1].kind !== 'keyword' && tokens[i + 2].kind !== 'keyword') {
          const vName = tokens[i + 1].value.trim();
          if (SAFE_VAR_RE.test(vName) && !FORBIDDEN_KEYS.has(vName)) {
            const rawTok = tokens[i + 2];
            const nVal = Number(rawTok.value);
            let finalVal = (rawTok.kind !== 'string' && Number.isFinite(nVal)) ? nVal : rawTok.value;
            const metaEntry = engine && engine.scene && engine.scene.vars && Object.prototype.hasOwnProperty.call(engine.scene.vars, vName)
              ? engine.scene.vars[vName]
              : null;
            if (typeof finalVal === 'number' && Number.isFinite(finalVal) && metaEntry && typeof metaEntry === 'object') {
              if (typeof metaEntry.min === 'number') finalVal = Math.max(metaEntry.min, finalVal);
              if (typeof metaEntry.max === 'number') finalVal = Math.min(metaEntry.max, finalVal);
            }
            actions.push({ type: 'SET_VARIABLE', slot: 'var', variable: vName, value: finalVal });
          }
          i += 3;
          continue;
        }
        if (kw === ':step' && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const idx = parseInt(tokens[i + 1].value, 10);
          if (Number.isFinite(idx) && idx >= 0) {
            actions.push({ type: 'STEP', slot: 'step', stepIndex: idx });
          }
          i += 2;
          continue;
        }
        if (kw === ':reset') {
          actions.push({ type: 'RESET_VIEW', slot: 'reset', durationMs: 500 });
          i++;
          continue;
        }
        if (kw === ':click' && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const sel = tokens[i + 1].value.trim();
          if (SAFE_SEL_RE.test(sel)) {
            actions.push({ type: 'CLICK_TARGET', slot: 'click', selector: sel });
          } else {
            rejectedSelectors.push(sel);
          }
          i += 2;
          continue;
        }
        if (kw === ':action' && tokens[i + 1] && tokens[i + 1].kind !== 'keyword') {
          const actName = tokens[i + 1].value.trim().toLowerCase();
          let consumed = 2;
          const actObj = { type: 'GESTURE_ACTION', slot: 'action', action: actName };
          while (i + consumed < tokens.length && tokens[i + consumed].kind === 'keyword') {
            const mod = tokens[i + consumed].value;
            const modVal = tokens[i + consumed + 1];
            if (mod === ':target' && modVal && modVal.kind !== 'keyword') {
              const sel = modVal.value.trim();
              if (SAFE_SEL_RE.test(sel)) actObj.target = sel;
              else rejectedSelectors.push(sel);
              consumed += 2;
            } else if (mod === ':val' && modVal && modVal.kind !== 'keyword') {
              const num = Number(modVal.value);
              actObj.value = (modVal.kind === 'string' || !Number.isFinite(num)) ? modVal.value : num;
              consumed += 2;
            } else if (mod === ':delta' && modVal && modVal.kind !== 'keyword') {
              const num = parseFloat(modVal.value);
              if (Number.isFinite(num)) actObj.delta = num;
              consumed += 2;
            } else break;
          }
          if (SAFE_ACT_RE.test(actName) && ALLOWED_TUPLE_ACTIONS.has(actName)) {
            actions.push(actObj);
          } else {
            rejectedActions.push(tokens[i + 1].value);
          }
          i += consumed;
          continue;
        }
        if ((kw === ':say' || kw === ':narrate') && tokens[i + 1] && tokens[i + 1].kind === 'string') {
          const text = tokens[i + 1].value.trim();
          if (text) {
            actions.push({ type: 'NARRATE', slot: 'say', text });
          }
          i += 2;
          continue;
        }
        i++;
      }
    }

    return { actions, rejectedSelectors, rejectedActions };
  }

  handlers.EXEC_ACTION_TUPLE = ({ engine, data }) => {
    const tuple = String(data.tuple || '').trim();
    const parsed = parseActionTupleForEngine(tuple, engine);
    const executedActions = [];

    if (data.animate === true && parsed.actions.length > 0 && typeof engine.executeAiVisualCommand === 'function') {
      for (let i = 0; i < parsed.actions.length; i++) {
        executedActions.push(parsed.actions[i].slot);
      }
      engine.executeAiVisualCommand({
        type: 'AI_VISUAL_COMMAND',
        transactionId: data.requestId || `tuple_${Date.now()}`,
        pedagogicalIntent: 'STEP_BY_STEP_DEMO',
        actions: parsed.actions
      });
    } else {
      for (let i = 0; i < parsed.actions.length; i++) {
        const a = parsed.actions[i];
        switch (a.type) {
          case 'SEEK':
            if (typeof engine.seek === 'function') {
              engine.seek(a.targetProgress);
              executedActions.push('seek');
            }
            break;
          case 'HIGHLIGHT':
            if (typeof engine.applyAiHighlight === 'function') {
              engine.applyAiHighlight(a.selector, a.pulseColor || '#38bdf8', a.durationMs || 2400);
            } else if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.highlightTarget === 'function') {
              global.ASTSharedRenderBoundary.highlightTarget(a.selector, a.durationMs || 2400, 'player-stage');
            } else {
              const stage = typeof engine.getStageSvg === 'function' ? engine.getStageSvg() : null;
              const targetEl = stage && stage.querySelector ? stage.querySelector(a.selector) : null;
              if (targetEl && targetEl.classList) {
                targetEl.classList.add('ai-spotlight-pulse');
                setTimeout(() => targetEl.classList.remove('ai-spotlight-pulse'), a.durationMs || 2400);
              }
            }
            executedActions.push('highlight');
            break;
          case 'ZOOM_ELEMENT':
            if (typeof engine.zoomToElement === 'function') {
              engine.zoomToElement(a.selector, a.durationMs || 650);
              executedActions.push('zoom');
            }
            break;
          case 'ROTATE_CAMERA':
            if (typeof engine.tweenCameraOrbit === 'function') {
              engine.tweenCameraOrbit(a.theta, a.phi, a.durationMs || 650);
              executedActions.push('orbit');
            }
            break;
          case 'NUDGE':
            if (typeof engine.tweenNudgeNode === 'function') {
              engine.tweenNudgeNode(a.target, a.dxyz, a.durationMs || 550);
              executedActions.push('nudge');
            }
            break;
          case 'PROBE_MOVE':
            if (typeof engine.tweenProbeTo === 'function') {
              engine.tweenProbeTo(a.target, a.xyz, a.durationMs || 550);
              executedActions.push('probe-move');
            }
            break;
          case 'SET_VARIABLE':
            if (typeof engine.setMemoryVar === 'function') {
              engine.setMemoryVar(a.variable, a.value, true);
              executedActions.push('var');
            } else if (typeof engine.setVar === 'function') {
              engine.setVar(a.variable, a.value, true);
              executedActions.push('var');
            }
            break;
          case 'STEP':
            if (engine.uiController && typeof engine.uiController.stepToKeyframe === 'function') {
              engine.uiController.stepToKeyframe(a.stepIndex);
              executedActions.push('step');
            } else if (typeof engine.step === 'function') {
              engine.step(0.1);
              executedActions.push('step');
            }
            break;
          case 'RESET_VIEW':
            if (typeof engine.resetViewBox === 'function') {
              engine.resetViewBox(a.durationMs || 500);
              executedActions.push('reset');
            }
            break;
          case 'CLICK_TARGET': {
            let clicked = false;
            if (typeof engine.triggerGestureClick === 'function' && (global.ASTAiDirector || (typeof window !== 'undefined' && window.ASTAiDirector))) {
              clicked = Boolean(engine.triggerGestureClick(a.selector));
            } else {
              const gSub = engine.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
              if (gSub && engine.scene && typeof gSub._applyGesturePress === 'function') {
                const list = typeof gSub._getNormalizedSceneGestures === 'function'
                  ? gSub._getNormalizedSceneGestures(engine.scene)
                  : (Array.isArray(engine.scene.gestures) ? engine.scene.gestures : []);
                const stage = typeof engine.getStageSvg === 'function' ? engine.getStageSvg() : null;
                const el = stage && typeof stage.querySelector === 'function' ? stage.querySelector(a.selector) : null;
                for (let k = 0; k < list.length; k++) {
                  const g = list[k];
                  if (g && (g.type === 'clickable' || g.type === 'button' || g.type === 'toggleable' || g.type === 'holdable') && (g.target === a.selector || g.hitTarget === a.selector)) {
                    if (gSub._applyGesturePress(g, el, engine.scene)) clicked = true;
                  }
                }
              }
            }
            if (clicked) executedActions.push('click');
            break;
          }
          case 'GESTURE_ACTION': {
            let acted = false;
            if (typeof engine.triggerGestureAction === 'function' && (global.ASTAiDirector || (typeof window !== 'undefined' && window.ASTAiDirector))) {
              acted = Boolean(engine.triggerGestureAction(a.action, { target: a.target, value: a.value, delta: a.delta }));
            } else {
              const gSub = engine.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
              const isRO = Boolean(gSub && gSub.gesturePolicy && gSub.gesturePolicy.readOnly === true);
              if (a.action === 'play' && typeof engine.play === 'function') { engine.play(); acted = true; }
              else if (a.action === 'pause' && typeof engine.pause === 'function') { engine.pause(); acted = true; }
              else if (a.action === 'toggle-play') {
                if (engine.isPlaying && typeof engine.pause === 'function') { engine.pause(); acted = true; }
                else if (!engine.isPlaying && typeof engine.play === 'function') { engine.play(); acted = true; }
              } else if (a.action === 'reset' && !isRO) {
                if (typeof engine.reset === 'function') { engine.reset(); acted = true; }
                else if (typeof engine.seek === 'function') { engine.seek(0, true); acted = true; }
              } else if ((a.action === 'media-key' || a.action === 'media-type') && !isRO) {
                acted = _dispatchMediaInputFallback(gSub, a.action, a.value);
              } else if (gSub && engine.scene && typeof gSub._applyGesturePress === 'function') {
                const list = typeof gSub._getNormalizedSceneGestures === 'function'
                  ? gSub._getNormalizedSceneGestures(engine.scene)
                  : (Array.isArray(engine.scene.gestures) ? engine.scene.gestures : []);
                let matched = null;
                for (let k = 0; k < list.length; k++) {
                  if (list[k] && list[k].action === a.action) { matched = list[k]; break; }
                }
                const desc = matched ? Object.assign({}, matched) : { action: a.action };
                if (a.target) desc.target = a.target;
                if (a.value !== undefined) desc.val = a.value;
                if (typeof a.delta === 'number') desc.delta = a.delta;
                acted = Boolean(gSub._applyGesturePress(desc, null, engine.scene));
              }
            }
            if (acted) executedActions.push('action');
            break;
          }
          case 'NARRATE':
            if ((engine.voiceEnabled || (engine.uiController && typeof engine.uiController.showToast === 'function')) && typeof engine.narrateText === 'function') {
              engine.narrateText(a.text);
            }
            executedActions.push('say');
            break;
          default:
            break;
        }
      }
    }

    const result = {
      type: 'EXEC_ACTION_RESULT',
      requestId: data.requestId || null,
      ok: executedActions.length > 0,
      executedActions,
      rejectedSelectors: parsed.rejectedSelectors,
      rejectedActions: parsed.rejectedActions,
      state: typeof engine.getEngineStateSummary === 'function' ? engine.getEngineStateSummary(false) : null
    };

    if (typeof engine.notifyParent === 'function') {
      engine.notifyParent(result);
    }
    return result;
  };

  // --- Standalone W3C WebMCP Self-Registration (for direct /player/index.html & ?embed=1 iframes) ---
  function registerStandaloneWebMcp(engine, ui) {
    if (!engine || typeof navigator === 'undefined') return { registered: [], surface: 'none' };
    const api = navigator.modelContext || navigator.webmcp || null;
    if (!api || typeof api.registerTool !== 'function') {
      return { registered: [], surface: 'none' };
    }
    if (typeof window !== 'undefined' && window.__AST_STANDALONE_WEBMCP_REGISTERED__) {
      return { registered: window.__AST_STANDALONE_WEBMCP_REGISTERED__, surface: 'cached' };
    }

    const tools = [
      {
        name: 'ast_read_state',
        description: 'Returns compact current Lumina Player state: active cartridge id, progress, :vars, bounds, computed values, and checkpoints.',
        annotations: { readOnlyHint: true },
        inputSchema: {
          type: 'object',
          properties: {
            includeSvgBytes: { type: 'boolean', description: 'Include raw SVG byte size alongside compact telemetry.' }
          },
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          description: 'Compact standalone player state snapshot.',
          properties: {
            ok: { type: 'boolean', description: 'True when state was read successfully.' },
            state: { type: ['object', 'null'], description: 'Engine state summary including active id, progress, vars, and metadata.', additionalProperties: true }
          },
          required: ['ok', 'state'],
          additionalProperties: false
        },
        execute: async (args = {}) => {
          const summary = typeof engine.getEngineStateSummary === 'function'
            ? engine.getEngineStateSummary(Boolean(args && args.includeSvgBytes))
            : { id: engine.activePresetId || null, vars: engine.vars || {}, progress: engine.progress || 0 };
          return { ok: true, state: summary };
        }
      },
      {
        name: 'ast_set_var',
        description: 'Mutates a declared cartridge :var strictly clamped to its [min, max] bounds and updates reactive SVG bindings.',
        annotations: { readOnlyHint: false },
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              pattern: '^[a-zA-Z0-9_]+$',
              description: 'Declared cartridge variable identifier to update (alphanumeric/underscore only).'
            },
            value: {
              oneOf: [{ type: 'number' }, { type: 'string' }, { type: 'boolean' }],
              description: 'Target value to assign; finite numeric values are clamped to declared [min, max] bounds.'
            }
          },
          required: ['name', 'value'],
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          description: 'Confirmation of variable mutation and clamping state.',
          properties: {
            ok: { type: 'boolean', description: 'True when the variable update succeeded.' },
            name: { type: 'string', description: 'Variable identifier that was updated.' },
            appliedValue: {
              oneOf: [{ type: 'number' }, { type: 'string' }, { type: 'boolean' }],
              description: 'Final applied value after [min, max] clamping.'
            },
            clamped: { type: 'boolean', description: 'True if a numeric value was clamped to declared bounds.' }
          },
          required: ['ok', 'name', 'appliedValue', 'clamped'],
          additionalProperties: false
        },
        execute: async (args = {}) => {
          const name = String(args.name || '').trim();
          if (!SAFE_VAR_RE.test(name) || FORBIDDEN_KEYS.has(name)) {
            throw new Error(`Invalid variable name: "${name}"`);
          }
          let val = args.value;
          if (typeof val === 'number' && !Number.isFinite(val)) {
            throw new Error('Numeric variable value must be finite.');
          }
          let clamped = false;
          const metaEntry = engine.scene && engine.scene.vars && Object.prototype.hasOwnProperty.call(engine.scene.vars, name)
            ? engine.scene.vars[name]
            : null;
          if (typeof val === 'number' && metaEntry && typeof metaEntry === 'object') {
            if (typeof metaEntry.min === 'number' && val < metaEntry.min) { val = metaEntry.min; clamped = true; }
            if (typeof metaEntry.max === 'number' && val > metaEntry.max) { val = metaEntry.max; clamped = true; }
          }
          if (typeof engine.setMemoryVar === 'function') {
            engine.setMemoryVar(name, val, true);
          } else if (engine.vars) {
            engine.vars[name] = val;
            if (typeof engine.applyBindings === 'function') engine.applyBindings(engine.progress || 0);
          }
          return { ok: true, name, appliedValue: val, clamped };
        }
      },
      {
        name: 'ast_dispatch_action',
        description: 'Executes a unified (:act ...) AST player choreography & skill action tuple (:seek, :highlight, :zoom, :orbit, :var, :step, :reset, :click, :action, :say) with strict #id allowlisting and policy gating.',
        annotations: { readOnlyHint: false },
        inputSchema: {
          type: 'object',
          properties: {
            tuple: { type: 'string', description: 'Optional raw (:act ...) S-expression tuple to execute directly.' },
            seek: { type: 'number', minimum: 0, maximum: 1, description: 'Normalized timeline progress in [0.0, 1.0].' },
            highlight: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$', description: 'SVG element ID selector (e.g. #piston-head) to spotlight on stage.' },
            highlights: { type: 'array', items: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$' }, description: 'Multiple SVG ID selectors to spotlight simultaneously.' },
            zoom: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$', description: 'SVG element ID selector to smoothly frame/zoom.' },
            orbit: {
              type: 'object',
              properties: { theta: { type: 'number' }, phi: { type: 'number' } },
              required: ['theta', 'phi'],
              additionalProperties: false
            },
            varName: { type: 'string', pattern: '^[a-zA-Z0-9_]+$', description: 'Declared variable name for simultaneous :var mutation.' },
            varValue: { oneOf: [{ type: 'number' }, { type: 'string' }], description: 'Value to assign to varName during the action tuple.' },
            vars: { type: 'object', description: 'Multiple variable mutations applied together in one tuple.', additionalProperties: true },
            step: { type: 'number', minimum: 0, description: 'Keyframe/slide index to jump to.' },
            reset: { type: 'boolean', description: 'Reset camera viewBox back to default framing.' },
            click: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$', description: 'SVG element ID to trigger its declarative :clickable skill/gesture.' },
            action: { type: 'string', pattern: '^[a-zA-Z0-9_\\-]+$', description: 'Allowlisted declarative skill/playback/media-input action (e.g. step-slide, toggle-play, media-key, media-type).' },
            actionTarget: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$', description: 'Optional SVG element ID target modifier (:target) for :action.' },
            actionValue: { oneOf: [{ type: 'number' }, { type: 'string' }], description: 'Optional value modifier (:val) for :action (e.g. key name for media-key or bounded ASCII text for media-type).' },
            actionDelta: { type: 'number', description: 'Optional numeric delta modifier (:delta) for :action.' },
            say: { type: 'string', description: 'Short utterance string routed to captions & narration.' }
          },
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          description: 'Result of executing the unified (:act ...) AST player action tuple.',
          properties: {
            ok: { type: 'boolean', description: 'True when at least one valid action slot executed.' },
            tuple: { type: 'string', description: 'Final (:act ...) S-expression tuple executed.' },
            executedActions: { type: 'array', items: { type: 'string' }, description: 'Executed action slot names.' },
            rejectedSelectors: { type: 'array', items: { type: 'string' }, description: 'Any unsafe SVG selectors rejected.' },
            rejectedActions: { type: 'array', items: { type: 'string' }, description: 'Any non-allowlisted actions rejected.' },
            state: { type: ['object', 'null'], description: 'Post-action compact engine state summary, or null if unavailable.', additionalProperties: true }
          },
          required: ['ok', 'tuple', 'executedActions', 'rejectedSelectors', 'state'],
          additionalProperties: false
        },
        execute: async (args = {}) => {
          const parts = [];
          const preRejectedSelectors = [];
          const preRejectedActions = [];
          const qStr = (s) => `"${String(s).replace(/\\/g, '').replace(/"/g, "'")}"`;

          if (typeof args.tuple === 'string' && args.tuple.trim()) {
            parts.push(args.tuple.trim());
          } else {
            if (typeof args.seek === 'number' && Number.isFinite(args.seek)) {
              parts.push(`:seek ${Math.max(0, Math.min(1, args.seek))}`);
            }
            const hiList = [];
            if (typeof args.highlight === 'string' && args.highlight.trim()) hiList.push(args.highlight.trim());
            if (Array.isArray(args.highlights)) {
              for (let k = 0; k < args.highlights.length; k++) {
                if (typeof args.highlights[k] === 'string' && args.highlights[k].trim()) hiList.push(args.highlights[k].trim());
              }
            }
            for (let k = 0; k < hiList.length; k++) {
              const sel = hiList[k].startsWith('#') ? hiList[k] : `#${hiList[k]}`;
              if (SAFE_SEL_RE.test(sel)) parts.push(`:highlight ${qStr(sel)}`);
              else preRejectedSelectors.push(hiList[k]);
            }
            if (typeof args.zoom === 'string' && args.zoom.trim()) {
              const sel = args.zoom.trim().startsWith('#') ? args.zoom.trim() : `#${args.zoom.trim()}`;
              if (SAFE_SEL_RE.test(sel)) parts.push(`:zoom ${qStr(sel)}`);
              else preRejectedSelectors.push(args.zoom);
            }
            if (args.orbit && typeof args.orbit.theta === 'number' && Number.isFinite(args.orbit.theta) && typeof args.orbit.phi === 'number' && Number.isFinite(args.orbit.phi)) {
              parts.push(`:orbit :theta ${args.orbit.theta} :phi ${args.orbit.phi}`);
            }
            const varPairs = [];
            if (typeof args.varName === 'string' && args.varValue !== undefined) varPairs.push([args.varName.trim(), args.varValue]);
            if (args.vars && typeof args.vars === 'object') {
              const keys = Object.keys(args.vars);
              for (let k = 0; k < keys.length; k++) {
                const v = args.vars[keys[k]];
                if (typeof v === 'number' || typeof v === 'string') varPairs.push([keys[k].trim(), v]);
              }
            }
            for (let k = 0; k < varPairs.length; k++) {
              const vName = varPairs[k][0];
              const vVal = varPairs[k][1];
              if (SAFE_VAR_RE.test(vName) && !FORBIDDEN_KEYS.has(vName)) {
                const vStr = typeof vVal === 'number' && Number.isFinite(vVal) ? String(vVal) : qStr(vVal);
                parts.push(`:var ${qStr(vName)} ${vStr}`);
              }
            }
            if (typeof args.step === 'number' && Number.isFinite(args.step) && args.step >= 0) {
              parts.push(`:step ${Math.floor(args.step)}`);
            }
            if (args.reset === true) parts.push(':reset');
            if (typeof args.click === 'string' && args.click.trim()) {
              const sel = args.click.trim().startsWith('#') ? args.click.trim() : `#${args.click.trim()}`;
              if (SAFE_SEL_RE.test(sel)) parts.push(`:click ${qStr(sel)}`);
              else preRejectedSelectors.push(args.click);
            }
            if (typeof args.action === 'string' && args.action.trim()) {
              const act = args.action.trim().toLowerCase();
              if (SAFE_ACT_RE.test(act) && ALLOWED_TUPLE_ACTIONS.has(act)) {
                let seg = `:action ${qStr(act)}`;
                if (typeof args.actionTarget === 'string' && args.actionTarget.trim()) {
                  const cand = args.actionTarget.trim().startsWith('#') ? args.actionTarget.trim() : `#${args.actionTarget.trim()}`;
                  if (SAFE_SEL_RE.test(cand)) seg += ` :target ${qStr(cand)}`;
                  else preRejectedSelectors.push(args.actionTarget);
                }
                if (typeof args.actionValue === 'number' && Number.isFinite(args.actionValue)) {
                  seg += ` :val ${args.actionValue}`;
                } else if (typeof args.actionValue === 'string' && args.actionValue.length > 0) {
                  seg += ` :val ${qStr(args.actionValue)}`;
                }
                if (typeof args.actionDelta === 'number' && Number.isFinite(args.actionDelta)) {
                  seg += ` :delta ${args.actionDelta}`;
                }
                parts.push(seg);
              } else preRejectedActions.push(args.action);
            }
            if (typeof args.say === 'string' && args.say.trim()) {
              parts.push(`:say ${qStr(args.say.trim())}`);
            }
          }

          const tuple = parts.length === 1 && parts[0].startsWith('(') ? parts[0] : `(:act ${parts.join(' ')})`;
          const res = handlers.EXEC_ACTION_TUPLE({ engine, ui, data: { tuple } });
          const rejectedSelectors = preRejectedSelectors.concat(res.rejectedSelectors || []);
          const rejectedActions = preRejectedActions.concat(res.rejectedActions || []);
          return {
            ok: Boolean(res.ok),
            tuple,
            executedActions: res.executedActions || [],
            rejectedSelectors,
            rejectedActions,
            state: res.state
          };
        }
      },
      {
        name: 'ast_load_cartridge',
        description: 'Loads a registered preset cartridge by ID or an external HTTPS federated .ast/.astb cartridge URL in strictSandbox mode.',
        annotations: { readOnlyHint: false },
        inputSchema: {
          type: 'object',
          properties: {
            preset: { type: 'string', description: 'Registered cartridge preset ID (e.g. fractions, solar-system).' },
            url: { type: 'string', description: 'HTTPS URL to an external .ast, .astb, or .ast.svg cartridge.' },
            autoplay: { type: 'boolean', description: 'Whether to start playback after loading (honors prefers-reduced-motion).' }
          },
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          description: 'Confirmation of the newly mounted cartridge.',
          properties: {
            ok: { type: 'boolean', description: 'True when the cartridge loaded successfully.' },
            source: { type: 'string', enum: ['url', 'preset'], description: 'Whether the cartridge was loaded from a remote URL or a registered preset.' },
            id: { type: ['string', 'null'], description: 'Loaded cartridge scene ID, or null if unnamed.' }
          },
          required: ['ok', 'source', 'id'],
          additionalProperties: false
        },
        execute: async (args = {}) => {
          const wantPlay = Boolean(args.autoplay) && !engine.prefersReducedMotion;
          if (typeof args.url === 'string' && args.url.trim()) {
            await engine.loadFromUrl(args.url.trim(), wantPlay);
            return { ok: true, source: 'url', id: (engine.scene && engine.scene.id) || engine.activePresetId || null };
          }
          if (typeof args.preset === 'string' && args.preset.trim()) {
            await engine.loadScene(args.preset.trim(), wantPlay, true);
            return { ok: true, source: 'preset', id: (engine.scene && engine.scene.id) || engine.activePresetId || null };
          }
          throw new Error('Provide either "preset" or "url".');
        }
      }
    ];

    const registered = [];
    for (let i = 0; i < tools.length; i++) {
      try {
        api.registerTool(tools[i]);
        registered.push(tools[i].name);
      } catch (_) {}
    }
    if (typeof window !== 'undefined' && registered.length > 0) {
      window.__AST_STANDALONE_WEBMCP_REGISTERED__ = registered;
    }
    return { registered, surface: navigator.modelContext ? 'navigator.modelContext' : 'navigator.webmcp' };
  }

  handlers.registerStandaloneWebMcp = registerStandaloneWebMcp;
  global.ASTBridgeTelemetryHandlers = handlers;
  global.registerStandaloneWebMcp = registerStandaloneWebMcp;
  if (typeof window !== 'undefined') {
    window.ASTBridgeTelemetryHandlers = handlers;
    window.registerStandaloneWebMcp = registerStandaloneWebMcp;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
