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
          meanMs: vsyncBudgetMs,
          p95Ms: vsyncBudgetMs,
          p99Ms: vsyncBudgetMs,
          maxMs: vsyncBudgetMs,
          framesOver16_67ms: 0,
          overBudgetPct: 0,
          vsyncBudgetMs: Number(vsyncBudgetMs.toFixed(2)),
          rawVsyncOverruns: 0,
          rawVsyncOverrunPct: 0,
          severeFrameDrops: 0,
          severeFrameDropPct: 0,
          estimatedFps: Number((1000 / vsyncBudgetMs).toFixed(1)),
          meanComputeMs: 0,
          p95ComputeMs: 0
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

  handlers.EXEC_ACTION_TUPLE = ({ engine, data }) => {
    const executedActions = [];
    const tuple = String(data.tuple || '').trim();

    const seekM = tuple.match(/:seek\s+([0-9.]+)/i);
    if (seekM) {
      const p = Math.max(0, Math.min(1, parseFloat(seekM[1])));
      if (Number.isFinite(p) && typeof engine.seek === 'function') {
        engine.seek(p);
        executedActions.push('seek');
      }
    }

    const hiM = tuple.match(/:highlight\s+"([^"]+)"/i);
    if (hiM && /^#[a-zA-Z0-9_\-:]+$/.test(hiM[1])) {
      if (typeof engine.ensureAiSpotlightStyles === 'function') engine.ensureAiSpotlightStyles();
      if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.highlightTarget === 'function') {
        global.ASTSharedRenderBoundary.highlightTarget(hiM[1], 2000, 'player-stage');
      } else {
        const stage = typeof engine.getStageSvg === 'function' ? engine.getStageSvg() : null;
        const targetEl = stage && stage.querySelector ? stage.querySelector(hiM[1]) : null;
        if (targetEl && targetEl.classList) {
          targetEl.classList.add('ai-spotlight-pulse');
          setTimeout(() => targetEl.classList.remove('ai-spotlight-pulse'), 2000);
        }
      }
      executedActions.push('highlight');
    }

    const varM = tuple.match(/:var\s+"([a-zA-Z0-9_]+)"\s+([0-9.-]+|"[^"]*")/i);
    if (varM) {
      const vName = varM[1];
      if (!FORBIDDEN_KEYS.has(vName)) {
        const rawVal = varM[2].replace(/^"|"$/g, '');
        const nVal = Number(rawVal);
        let finalVal = Number.isNaN(nVal) ? rawVal : nVal;
        const metaEntry = engine.scene && engine.scene.vars && Object.prototype.hasOwnProperty.call(engine.scene.vars, vName)
          ? engine.scene.vars[vName]
          : null;
        if (typeof finalVal === 'number' && Number.isFinite(finalVal) && metaEntry && typeof metaEntry === 'object') {
          if (typeof metaEntry.min === 'number') finalVal = Math.max(metaEntry.min, finalVal);
          if (typeof metaEntry.max === 'number') finalVal = Math.min(metaEntry.max, finalVal);
        }
        if (typeof engine.setMemoryVar === 'function') engine.setMemoryVar(vName, finalVal, true);
        executedActions.push('var');
      }
    }

    const sayM = tuple.match(/:say\s+"([^"]*)"/i);
    if (sayM) {
      executedActions.push('say');
    }

    if (typeof engine.notifyParent === 'function') {
      engine.notifyParent({
        type: 'EXEC_ACTION_RESULT',
        requestId: data.requestId || null,
        ok: executedActions.length > 0,
        executedActions,
        state: typeof engine.getEngineStateSummary === 'function' ? engine.getEngineStateSummary(false) : null
      });
    }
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

    const SAFE_VAR_RE = /^[a-zA-Z0-9_]+$/;
    const SAFE_SEL_RE = /^#[a-zA-Z0-9_\-:]+$/;

    const tools = [
      {
        name: 'ast_read_state',
        description: 'Returns compact current AST Vector Player state: active cartridge id, progress, :vars, bounds, computed values, and checkpoints.',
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
        description: 'Executes a safe 4-slot AST player action (:seek, :highlight, :var, :say) with strict #id selector allowlisting.',
        annotations: { readOnlyHint: false },
        inputSchema: {
          type: 'object',
          properties: {
            tuple: { type: 'string', description: 'Optional raw (:act ...) S-expression tuple to execute directly.' },
            seek: { type: 'number', minimum: 0, maximum: 1, description: 'Normalized timeline progress in [0.0, 1.0].' },
            highlight: { type: 'string', pattern: '^#[a-zA-Z0-9_\\-:]+$', description: 'SVG element ID selector (e.g. #piston-head) to spotlight on stage.' },
            varName: { type: 'string', pattern: '^[a-zA-Z0-9_]+$', description: 'Declared variable name for simultaneous :var mutation.' },
            varValue: { oneOf: [{ type: 'number' }, { type: 'string' }], description: 'Value to assign to varName during the action tuple.' },
            say: { type: 'string', description: 'Short utterance string attached to the :say action slot.' }
          },
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          description: 'Result of executing the 4-slot AST player action tuple.',
          properties: {
            ok: { type: 'boolean', description: 'True when the action tuple was dispatched.' },
            tuple: { type: 'string', description: 'Final (:act ...) S-expression tuple executed.' },
            state: { type: ['object', 'null'], description: 'Post-action compact engine state summary, or null if unavailable.', additionalProperties: true }
          },
          required: ['ok', 'tuple', 'state'],
          additionalProperties: false
        },
        execute: async (args = {}) => {
          const parts = [];
          if (typeof args.tuple === 'string' && args.tuple.trim()) {
            parts.push(args.tuple.trim());
          } else {
            if (typeof args.seek === 'number' && Number.isFinite(args.seek)) {
              parts.push(`:seek ${Math.max(0, Math.min(1, args.seek))}`);
            }
            if (typeof args.highlight === 'string' && SAFE_SEL_RE.test(args.highlight.trim())) {
              parts.push(`:highlight "${args.highlight.trim()}"`);
            }
            if (typeof args.varName === 'string' && SAFE_VAR_RE.test(args.varName.trim()) && !FORBIDDEN_KEYS.has(args.varName.trim()) && args.varValue !== undefined) {
              const vStr = typeof args.varValue === 'number' ? String(args.varValue) : `"${String(args.varValue).replace(/"/g, '')}"`;
              parts.push(`:var "${args.varName.trim()}" ${vStr}`);
            }
            if (typeof args.say === 'string' && args.say.trim()) {
              parts.push(`:say "${args.say.trim().replace(/"/g, '')}"`);
            }
          }
          const tuple = parts.length === 1 && parts[0].startsWith('(') ? parts[0] : `(:act ${parts.join(' ')})`;
          handlers.EXEC_ACTION_TUPLE({ engine, ui, data: { tuple } });
          return {
            ok: true,
            tuple,
            state: typeof engine.getEngineStateSummary === 'function' ? engine.getEngineStateSummary(false) : null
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
