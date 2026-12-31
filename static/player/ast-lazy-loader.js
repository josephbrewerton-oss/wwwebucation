/**
 * static/player/ast-lazy-loader.js
 *
 * St Joseph's AST Vector Media Player — On-Demand Peer Module Lazy Loader
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Defers non-critical authoring, broadcast, export, voice, profiler,
 * and AI-director scripts off the initial cartridge boot path while keeping
 * 100% offline/air-gapped compatibility via Service Worker precaching.
 */

(function (global) {
  'use strict';

  const LAZY_MODULES = Object.freeze({
    registryFallbacks: { file: 'ast-registry-fallbacks.js', check: () => Boolean(global.ASTSceneRegistryFallbacks) },
    parserGestures: { file: 'ast-parser-gestures.js', check: () => Boolean(global.ASTParserGestures) },
    parserExt: { file: 'ast-parser-ext.js', check: () => Boolean(global.ASTParserExt) },
    parser: { file: 'ast-parser.js', check: () => typeof global.parseAst === 'function' },
    primitives: { file: 'ast-primitives.js', check: () => Boolean(global.ASTShapePrimitives) },
    mathPrimitives: { file: 'ast-math-primitives.js', check: () => Boolean(global.ASTMathPrimitives) },
    physics: { file: 'ast-physics.js', check: () => Boolean(global.VectorMicroPhysics && global.VectorVerletPhysics && global.VectorEmitterCollection) },
    chips: { file: 'ast-chips.js', check: () => Boolean(global.ASTChipBus) },
    arcade: { file: 'ast-arcade-runtime.js', check: () => Boolean(global.ASTArcadeRuntime) },
    arcadeCrossword: { file: 'ast-arcade-crossword.js', check: () => Boolean(global.ASTCrosswordGrid) },
    arcadeMatch: { file: 'ast-arcade-match.js', check: () => Boolean(global.ASTMatchBoard) },
    arcadeCircuitTopology: { file: 'ast-arcade-circuit-topology.js', check: () => Boolean(global.ASTCircuitLabTopology) },
    arcadeCircuitSolver: { file: 'ast-arcade-circuit-solver.js', check: () => Boolean(global.ASTCircuitLabSolver) },
    arcadeCircuit: { file: 'ast-arcade-circuit.js', check: () => Boolean(global.ASTCircuitLab) },
    arcadeBrick: { file: 'ast-arcade-brick.js', check: () => Boolean(global.ASTBrickBuilder) },
    audioSynth: { file: 'ast-audio-synth.js', check: () => Boolean(global.ASTAudioSynth) },
    audioTracker: { file: 'ast-audio-tracker.js', check: () => Boolean(global.ASTAudioTracker) },
    rasterLayer: { file: 'ast-raster-layer.js', check: () => Boolean(global.ASTRasterLayer) },
    scriptVm: { file: 'ast-script-vm.js', check: () => Boolean(global.ASTScriptVM) },
    threeD: { file: 'ast-3d.js', check: () => Boolean(global.AST3DEngine) },
    fileIngest: { file: 'ast-file-ingest.js', check: () => Boolean(global.ASTFileIngest) },
    stateScorm: { file: 'ast-state-scorm.js', check: () => Boolean(global.ASTStateMachine && global.MicroSCORMBridge) },
    checkpoints: { file: 'player-ui-checkpoints.js', check: () => Boolean(global.ASTPlayerUICheckpoints) },
    whiteboard: { file: 'site-gestures-whiteboard.js', check: () => Boolean(global.ASTGesturesWhiteboard) },
    mapSkill: { file: 'site-gestures-map.js', check: () => Boolean(global.ASTGesturesMap) },
    compiler: { file: 'ast-compiler.js', check: () => Boolean(global.ASTSlideScriptCompiler) },
    profiler: { file: 'ast-profiler.js', check: () => Boolean(global.ASTProfiler) },
    exporter: { file: 'ast-exporter.js', check: () => Boolean(global.ASTExporter) },
    aiDirector: { file: 'ast-ai-director.js', check: () => Boolean(global.ASTAiDirector) },
    webrtc: { file: 'ast-webrtc-bus.js', check: () => Boolean(global.ASTWebRTCBus) },
    obs: { file: 'obs-controller.js', check: () => Boolean(global.OBSBroadcastController) },
    studioMatcher: { file: 'player-ui-studio-matcher.js', check: () => Boolean(global.ASTPlayerUIStudioMatcher) },
    studioRemix: { file: 'player-ui-studio-remix.js', check: () => Boolean(global.ASTPlayerUIStudioRemix) },
    studioStage: { file: 'player-ui-studio-stage.js', check: () => Boolean(global.ASTPlayerUIStudioStage) },
    studio: { file: 'player-ui-studio.js', check: () => Boolean(global.ASTPlayerUIStudio) },
    voice: { file: 'player-ui-voice.js', check: () => Boolean(global.ASTPlayerUIVoice) },
    broadcast: { file: 'player-ui-broadcast.js', check: () => Boolean(global.ASTPlayerUIBroadcast) },
    eventBus: { file: 'ast-event-bus.js', check: () => Boolean(global.ASTEventBus) },
    swfShared: { file: 'ast-swf-shared.js', check: () => Boolean(global.__AST_SWF_SHARED__) },
    swfShapeDecoder: { file: 'ast-swf-shape-decoder.js', check: () => Boolean(global.__AST_SWF_SHAPE_DECODER__) },
    avm1Core: { file: 'ast-avm1-core.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.decodeBytecodeSlice) },
    avm1Widgets: { file: 'ast-avm1-widgets.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.AVM1Button) },
    avm1MovieClip: { file: 'ast-avm1-movieclip.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.AVM1MovieClip) },
    avm1Globals: { file: 'ast-avm1-globals.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.installGlobalsMethods) },
    avm1Stage: { file: 'ast-avm1-stage.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.installStageMethods) },
    avm1Exec: { file: 'ast-avm1-exec.js', check: () => Boolean(global.__AST_AVM1__ && global.__AST_AVM1__.installExecMethods) },
    avm1Vm: { file: 'ast-avm1-vm.js', check: () => Boolean(global.ASTAVM1Runtime) },
    avm2Core: { file: 'ast-avm2-core.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.parseAbcFile) },
    avm2Types: { file: 'ast-avm2-types.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.AS3Graphics) },
    avm2Data: { file: 'ast-avm2-data.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.AS3ByteArray) },
    avm2Display: { file: 'ast-avm2-display.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.AS3Stage) },
    avm2BitmapData: { file: 'ast-avm2-bitmapdata.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.AS3BitmapData) },
    avm2Builtins: { file: 'ast-avm2-builtins.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__._Avm2BuiltinsMethods) },
    avm2Exec: { file: 'ast-avm2-exec.js', check: () => Boolean(global.__AST_AVM2__ && global.__AST_AVM2__._Avm2ExecMethods) },
    avm2Vm: { file: 'ast-avm2-vm.js', check: () => Boolean(global.ASTAVM2Runtime) },
    pico8Lua: { file: 'ast-pico8-lua.js', check: () => Boolean(global.__AST_PICO8_LUA__ && global.__AST_PICO8_LUA__.Pico8LuaVM) },
    pico8Vm: { file: 'ast-pico8-vm.js', check: () => Boolean(global.ASTPico8Runtime) },
    bbcBasic: { file: 'ast-bbc-basic.js', check: () => Boolean(global.__AST_BBC_BASIC__ && global.__AST_BBC_BASIC__.BbcBasicVM) },
    bbc6502: { file: 'ast-bbc-6502.js', check: () => Boolean(global.__AST_BBC_6502__ && global.__AST_BBC_6502__.BbcModelB6502) },
    bbcVm: { file: 'ast-bbc-vm.js', check: () => Boolean(global.ASTBbcRuntime) },
  });

  const SCRIPT_BASE_URL = (() => {
    try {
      if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
        return document.currentScript.src.replace(/[^/]+$/, '');
      }
      if (typeof window !== 'undefined' && window.location && window.location.pathname) {
        return window.location.pathname.includes('/player/') ? './' : './player/';
      }
    } catch (_) {}
    return './player/';
  })();

  const inflight = new Map();

  function loadScript(filename, globalCheck) {
    try {
      if (typeof globalCheck === 'function' && globalCheck()) {
        return Promise.resolve(true);
      }
    } catch (_) {}

    if (inflight.has(filename)) {
      return inflight.get(filename);
    }

    if (typeof document === 'undefined' || !document.createElement) {
      return Promise.resolve(false);
    }

    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `${SCRIPT_BASE_URL}${filename}`;
      s.async = false;
      s.onload = () => resolve(true);
      s.onerror = () => {
        inflight.delete(filename);
        reject(new Error(`[ASTLazyLoader] Failed to load ${filename}`));
      };
      (document.head || document.body || document.documentElement).appendChild(s);
    });

    inflight.set(filename, p);
    return p;
  }

  async function loadKeys(keys) {
    for (const key of keys) {
      const entry = LAZY_MODULES[key];
      if (!entry) continue;
      await loadScript(entry.file, entry.check);
    }
    return true;
  }

  async function ensureRegistryFallbacks() {
    await loadKeys(['registryFallbacks']);
    const fb = global.ASTSceneRegistryFallbacks || (typeof window !== 'undefined' ? window.ASTSceneRegistryFallbacks : null);
    const reg = global.ASTSceneRegistry || (typeof window !== 'undefined' ? window.ASTSceneRegistry : null);
    if (fb && reg && typeof reg.registerFallbacks === 'function') {
      reg.registerFallbacks(fb);
    }
    return fb || null;
  }

  async function ensureParser() {
    await loadKeys(['parserGestures', 'parserExt', 'parser']);
    return global.parseAst || (typeof window !== 'undefined' ? window.parseAst : null) || null;
  }

  async function ensurePrimitives() {
    await loadKeys(['primitives']);
    return global.ASTShapePrimitives || (typeof window !== 'undefined' ? window.ASTShapePrimitives : null) || null;
  }

  async function ensureMathPrimitives(engine) {
    await loadKeys(['mathPrimitives']);
    const mod = global.ASTMathPrimitives || (typeof window !== 'undefined' ? window.ASTMathPrimitives : null);
    if (mod && typeof mod.installIntoAstMath === 'function') {
      mod.installIntoAstMath();
    }
    if (engine && mod && mod.MotionRuntime && !engine.mathMotion) {
      engine.mathMotion = new mod.MotionRuntime(engine);
    }
    return mod || null;
  }

  async function ensurePhysics(engine) {
    await loadKeys(['physics']);
    if (engine) {
      const _Micro = global.VectorMicroPhysics || (typeof window !== 'undefined' ? window.VectorMicroPhysics : undefined);
      if (_Micro && !engine.physics) {
        engine.physics = new _Micro(engine, (engine.options && engine.options.physics) || {});
      }
      const _Verlet = global.VectorVerletPhysics || (typeof window !== 'undefined' ? window.VectorVerletPhysics : undefined);
      if (_Verlet && !engine.verletPhysics) {
        engine.verletPhysics = new _Verlet(engine);
      }
    }
    return global.VectorMicroPhysics || null;
  }

  async function ensure3D() {
    await loadKeys(['threeD']);
    return global.AST3DEngine || (typeof window !== 'undefined' ? window.AST3DEngine : null) || null;
  }

  async function ensureChips() {
    await loadKeys(['chips']);
    return global.ASTChipBus || (typeof window !== 'undefined' ? window.ASTChipBus : null) || null;
  }

  function _sceneUsesSkill(scene, skillId) {
    if (!scene || !Array.isArray(scene.skills)) return false;
    return scene.skills.some((s) => s && (s.id === skillId || s.name === skillId));
  }

  function getArcadeKeysForScene(scene) {
    const keys = [];
    const needsChips = Boolean(
      scene && (
        (Array.isArray(scene.chips) && scene.chips.length > 0) ||
        (Array.isArray(scene.circuitLabs) && scene.circuitLabs.length > 0) ||
        _sceneUsesSkill(scene, 'electronic-lab')
      )
    );
    if (needsChips) keys.push('chips');
    keys.push('arcade');
    if (scene) {
      if ((Array.isArray(scene.crosswords) && scene.crosswords.length > 0) || _sceneUsesSkill(scene, 'crossword-puzzle')) {
        keys.push('arcadeCrossword');
      }
      if ((Array.isArray(scene.matchBoards) && scene.matchBoards.length > 0) || _sceneUsesSkill(scene, 'drag-match')) {
        keys.push('arcadeMatch');
      }
      if ((Array.isArray(scene.circuitLabs) && scene.circuitLabs.length > 0) || _sceneUsesSkill(scene, 'electronic-lab')) {
        keys.push('arcadeCircuitTopology', 'arcadeCircuitSolver', 'arcadeCircuit');
      }
      if ((Array.isArray(scene.brickBuilders) && scene.brickBuilders.length > 0) || _sceneUsesSkill(scene, 'brick-builder')) {
        keys.push('arcadeBrick');
      }
    }
    return keys;
  }

  function hasArcadeForScene(scene) {
    const keys = getArcadeKeysForScene(scene);
    for (let i = 0; i < keys.length; i++) {
      const entry = LAZY_MODULES[keys[i]];
      if (!entry || typeof entry.check !== 'function' || !entry.check()) {
        return false;
      }
    }
    return true;
  }

  async function ensureArcade(engine, scene) {
    const targetScene = scene || (engine && engine.scene) || null;
    const keys = getArcadeKeysForScene(targetScene);
    await loadKeys(keys);
    const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
    if (_Arcade && typeof _Arcade.registerWithGestures === 'function') {
      _Arcade.registerWithGestures();
    }
    if (engine && _Arcade && !engine.arcade) {
      engine.arcade = new _Arcade(engine);
    }
    return _Arcade || null;
  }

  async function ensureArcadeCrossword(engine) {
    await loadKeys(['arcade', 'arcadeCrossword']);
    const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
    if (_Arcade && typeof _Arcade.registerWithGestures === 'function') _Arcade.registerWithGestures();
    if (engine && _Arcade && !engine.arcade) engine.arcade = new _Arcade(engine);
    return global.ASTCrosswordGrid || (typeof window !== 'undefined' ? window.ASTCrosswordGrid : null) || null;
  }

  async function ensureArcadeMatch(engine) {
    await loadKeys(['arcade', 'arcadeMatch']);
    const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
    if (_Arcade && typeof _Arcade.registerWithGestures === 'function') _Arcade.registerWithGestures();
    if (engine && _Arcade && !engine.arcade) engine.arcade = new _Arcade(engine);
    return global.ASTMatchBoard || (typeof window !== 'undefined' ? window.ASTMatchBoard : null) || null;
  }

  async function ensureArcadeCircuit(engine) {
    await loadKeys(['chips', 'arcade', 'arcadeCircuitTopology', 'arcadeCircuitSolver', 'arcadeCircuit']);
    const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
    if (_Arcade && typeof _Arcade.registerWithGestures === 'function') _Arcade.registerWithGestures();
    if (engine && _Arcade && !engine.arcade) engine.arcade = new _Arcade(engine);
    return global.ASTCircuitLab || (typeof window !== 'undefined' ? window.ASTCircuitLab : null) || null;
  }

  async function ensureArcadeBrick(engine) {
    await loadKeys(['arcade', 'arcadeBrick']);
    const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
    if (_Arcade && typeof _Arcade.registerWithGestures === 'function') _Arcade.registerWithGestures();
    if (engine && _Arcade && !engine.arcade) engine.arcade = new _Arcade(engine);
    return global.ASTBrickBuilder || (typeof window !== 'undefined' ? window.ASTBrickBuilder : null) || null;
  }

  async function ensureAudioSynth() {
    await loadKeys(['audioSynth']);
    return global.ASTAudioSynth || (typeof window !== 'undefined' ? window.ASTAudioSynth : null) || null;
  }

  async function ensureAudioTracker(engine) {
    await loadKeys(['audioTracker']);
    const mod = global.ASTAudioTracker || (typeof window !== 'undefined' ? window.ASTAudioTracker : null);
    if (mod && typeof mod.registerWithGestures === 'function') {
      mod.registerWithGestures();
    }
    if (engine && mod && mod.TrackerRuntime && !engine.audioTracker) {
      engine.audioTracker = new mod.TrackerRuntime(engine);
    }
    return mod || null;
  }

  async function ensureRasterLayer(engine) {
    await loadKeys(['rasterLayer']);
    const mod = global.ASTRasterLayer || (typeof window !== 'undefined' ? window.ASTRasterLayer : null);
    if (engine && mod && mod.RasterLayerRuntime && !engine.rasterLayer) {
      engine.rasterLayer = new mod.RasterLayerRuntime(engine);
    }
    return mod || null;
  }

  async function ensureScriptVm(engine) {
    await loadKeys(['audioSynth', 'scriptVm']);
    const _ScriptVm = global.ASTScriptVM || (typeof window !== 'undefined' ? window.ASTScriptVM : null);
    if (_ScriptVm && typeof _ScriptVm.registerWithGestures === 'function') {
      _ScriptVm.registerWithGestures();
    }
    if (engine && _ScriptVm && !engine.scriptVm) {
      engine.scriptVm = new _ScriptVm(engine);
    }
    return _ScriptVm || null;
  }

  async function ensureFileIngest() {
    await loadKeys(['parserGestures', 'parserExt', 'parser', 'fileIngest']);
    return global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null) || null;
  }

  async function ensureStateScorm(engine) {
    await loadKeys(['stateScorm']);
    if (engine) {
      const _Scorm = global.MicroSCORMBridge || (typeof window !== 'undefined' ? window.MicroSCORMBridge : undefined);
      if (_Scorm && !engine.scormBridge) {
        engine.scormBridge = new _Scorm(engine);
        if (typeof engine.scormBridge.init === 'function') {
          engine.scormBridge.init();
        }
      }
    }
    return global.ASTStateMachine || (typeof window !== 'undefined' ? window.ASTStateMachine : null) || null;
  }

  async function ensureCheckpoints() {
    await loadKeys(['checkpoints']);
    return global.ASTPlayerUICheckpoints || (typeof window !== 'undefined' ? window.ASTPlayerUICheckpoints : null) || null;
  }

  async function ensureWhiteboard() {
    await loadKeys(['whiteboard']);
    return global.ASTGesturesWhiteboard || (typeof window !== 'undefined' ? window.ASTGesturesWhiteboard : null) || null;
  }

  async function ensureMapSkill() {
    await loadKeys(['mapSkill']);
    const mod = global.ASTGesturesMap || (typeof window !== 'undefined' ? window.ASTGesturesMap : null);
    if (mod && typeof mod.registerWithGestures === 'function') {
      mod.registerWithGestures();
    }
    return mod || null;
  }

  async function ensureStudio(ui) {
    await loadKeys(['parserGestures', 'parserExt', 'parser', 'compiler', 'exporter', 'studioMatcher', 'studioRemix', 'studioStage', 'studio']);
    if (ui) {
      const studioMod = global.ASTPlayerUIStudio || (typeof window !== 'undefined' ? window.ASTPlayerUIStudio : null);
      if (studioMod && Array.isArray(studioMod.DEFAULT_STARTER_TEMPLATES) && (!ui.starterTemplates || ui.starterTemplates.length === 0)) {
        ui.starterTemplates = studioMod.DEFAULT_STARTER_TEMPLATES.map((t) => ({ ...t }));
      }
      if (!ui._studioEventsBound && typeof ui.bindStudioDOMEvents === 'function') {
        ui.bindStudioDOMEvents(ui.elements && ui.elements.stageSvg);
      }
    }
    return global.ASTPlayerUIStudio || null;
  }

  async function ensureBroadcast(ui) {
    await loadKeys(['obs', 'webrtc', 'broadcast']);
    if (ui) {
      if (!ui._broadcastEventsBound && typeof ui.bindBroadcastDOMEvents === 'function') {
        ui.bindBroadcastDOMEvents();
      }
      if (!ui._obsBroadcastInitialized && typeof ui.initObsBroadcast === 'function') {
        ui._obsBroadcastInitialized = true;
        ui.initObsBroadcast();
      }
    }
    return global.ASTPlayerUIBroadcast || null;
  }

  async function ensureVoice() {
    await loadKeys(['voice']);
    return global.ASTPlayerUIVoice || null;
  }

  async function ensureExporter() {
    await loadKeys(['exporter']);
    return global.ASTExporter || null;
  }

  async function ensureAiDirector() {
    await loadKeys(['aiDirector']);
    return global.ASTAiDirector || null;
  }

  async function ensureProfiler() {
    await loadKeys(['profiler']);
    return global.ASTProfiler || null;
  }

  async function ensureCompiler() {
    await loadKeys(['parserGestures', 'parserExt', 'parser', 'compiler']);
    return global.ASTSlideScriptCompiler || null;
  }

  async function ensureEventBus() {
    await loadKeys(['eventBus']);
    return global.ASTEventBus || null;
  }

  async function ensureAvm1Vm() {
    await loadKeys([
      'audioSynth',
      'swfShared',
      'swfShapeDecoder',
      'avm1Core',
      'avm1Widgets',
      'avm1MovieClip',
      'avm1Globals',
      'avm1Stage',
      'avm1Exec',
      'avm1Vm',
    ]);
    return global.ASTAVM1Runtime || null;
  }

  async function ensureAvm2Vm(opts) {
    const skipBitmapData = Boolean(opts && opts.skipBitmapData);
    const keys = [
      'eventBus',
      'audioSynth',
      'swfShared',
      'swfShapeDecoder',
      'avm2Core',
      'avm2Types',
      'avm2Data',
      'avm2Display',
    ];
    if (!skipBitmapData) keys.push('avm2BitmapData');
    keys.push('avm2Builtins', 'avm2Exec', 'avm2Vm');
    await loadKeys(keys);
    return global.ASTAVM2Runtime || null;
  }

  async function ensureAvm2BitmapData() {
    await loadKeys(['avm2BitmapData']);
    return (global.__AST_AVM2__ && global.__AST_AVM2__.AS3BitmapData) || null;
  }

  async function ensurePico8Vm() {
    await loadKeys([
      'audioSynth',
      'pico8Lua',
      'pico8Vm',
    ]);
    return global.ASTPico8Runtime || null;
  }

  async function ensureBbcVm() {
    await loadKeys([
      'audioSynth',
      'bbcBasic',
      'bbcVm',
    ]);
    return global.ASTBbcRuntime || null;
  }

  async function ensureBbc6502() {
    await loadKeys(['bbc6502']);
    return (global.__AST_BBC_6502__ && global.__AST_BBC_6502__.BbcModelB6502) || null;
  }

  const ASTLazyLoader = {
    LAZY_MODULES,
    SCRIPT_BASE_URL,
    loadScript,
    loadKeys,
    ensureRegistryFallbacks,
    ensureParser,
    ensurePrimitives,
    ensureMathPrimitives,
    ensurePhysics,
    ensureChips,
    getArcadeKeysForScene,
    hasArcadeForScene,
    ensureArcade,
    ensureArcadeCrossword,
    ensureArcadeMatch,
    ensureArcadeCircuit,
    ensureArcadeBrick,
    ensureAudioSynth,
    ensureAudioTracker,
    ensureRasterLayer,
    ensureScriptVm,
    ensure3D,
    ensureFileIngest,
    ensureStateScorm,
    ensureCheckpoints,
    ensureWhiteboard,
    ensureMapSkill,
    ensureStudio,
    ensureBroadcast,
    ensureVoice,
    ensureExporter,
    ensureAiDirector,
    ensureProfiler,
    ensureCompiler,
    ensureEventBus,
    ensureAvm1Vm,
    ensureAvm2Vm,
    ensureAvm2BitmapData,
    ensurePico8Vm,
    ensureBbcVm,
    ensureBbc6502,
  };

  global.ASTLazyLoader = ASTLazyLoader;
  if (typeof window !== 'undefined') {
    window.ASTLazyLoader = ASTLazyLoader;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTLazyLoader };
  }
})(typeof window !== 'undefined' ? window : globalThis);
