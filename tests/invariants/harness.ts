// scripts/invariants/harness.ts
/**
 * Shared headless sandbox & runtime loader helpers for St Joseph's
 * Simulation Engine & Physical Invariant test suites.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';

export const AST_PLAYER_RUNTIME_MODULES = [
  'ast-profiler.js',
  'ast-audio-speech.js',
  'ast-physics.js',
  'ast-chips.js',
  'ast-arcade-runtime.js',
  'ast-arcade-crossword.js',
  'ast-arcade-match.js',
  'ast-arcade-circuit-topology.js',
  'ast-arcade-circuit-solver.js',
  'ast-arcade-circuit.js',
  'ast-arcade-brick.js',
  'ast-script-vm.js',
  'ast-maths-batch.js',
  'ast-maths-grid.js',
  'ast-maths-engine.js',
  'ast-expr.js',
  'ast-bytecode-decoder.js',
  'ast-parser-gestures.js',
  'ast-parser-ext.js',
  'ast-parser.js',
  'ast-3d.js',
  'ast-bridge-playback.js',
  'ast-bridge-cartridge.js',
  'ast-bridge-telemetry.js',
  'ast-bridge.js',
  'ast-exporter.js',
  'ast-hud-controls.js',
  'ast-ai-director.js',
  'ast-file-ingest.js',
  'ast-svg-integrity.js',
  'ast-loader.js',
  'ast-state-scorm.js',
  'ast-lab-telemetry.js',
  'ast-scene-mount.js',
  'ast-binding-runtime.js',
  'ast-engine.js',
];

export function loadAstPlayerRuntimeIntoSandbox(sandbox: any, isExistingContext = false) {
  const ctx = isExistingContext ? sandbox : vm.createContext(sandbox);
  for (const mod of AST_PLAYER_RUNTIME_MODULES) {
    const filePath = path.join(process.cwd(), 'static', 'player', mod);
    const modCode = fs.readFileSync(filePath, 'utf8');
    vm.runInContext(modCode, ctx, { filename: `static/player/${mod}` });
  }
  return ctx;
}

export const SITE_GESTURES_RUNTIME_MODULES = [
  'site-gestures-profile.js',
  'site-gestures-whiteboard.js',
  'site-gestures-hud.js',
  'site-gestures-actions.js',
  'site-gestures-map.js',
  'site-gestures-compound.js',
  'site-gestures-drag.js',
  'site-gestures-keyboard.js',
  'site-gestures-input.js',
  'site-gestures.js',
];

export function loadSiteGesturesRuntimeIntoSandbox(sandbox: any, isExistingContext = false) {
  const ctx = isExistingContext ? sandbox : vm.createContext(sandbox);
  for (const mod of SITE_GESTURES_RUNTIME_MODULES) {
    const filePath = path.join(process.cwd(), 'static', 'player', mod);
    const modCode = fs.readFileSync(filePath, 'utf8');
    vm.runInContext(modCode, ctx, { filename: `static/player/${mod}` });
  }
  return ctx;
}

export const AVM1_RUNTIME_MODULES = [
  'ast-swf-shared.js',
  'ast-swf-shape-decoder.js',
  'ast-avm1-core.js',
  'ast-avm1-widgets.js',
  'ast-avm1-movieclip.js',
  'ast-avm1-globals.js',
  'ast-avm1-stage.js',
  'ast-avm1-exec.js',
  'ast-avm1-vm.js',
];

export function loadAvm1RuntimeIntoSandbox(sandbox: any, isExistingContext?: boolean) {
  const ctx = (isExistingContext ?? vm.isContext(sandbox)) ? sandbox : vm.createContext(sandbox);
  for (const mod of AVM1_RUNTIME_MODULES) {
    const filePath = path.join(process.cwd(), 'static', 'player', mod);
    const modCode = fs.readFileSync(filePath, 'utf8');
    vm.runInContext(modCode, ctx, { filename: `static/player/${mod}` });
  }
  return ctx;
}

export const AVM2_RUNTIME_MODULES = [
  'ast-event-bus.js',
  'ast-swf-shared.js',
  'ast-swf-shape-decoder.js',
  'ast-avm2-core.js',
  'ast-avm2-types.js',
  'ast-avm2-data.js',
  'ast-avm2-display.js',
  'ast-avm2-bitmapdata.js',
  'ast-avm2-builtins.js',
  'ast-avm2-exec.js',
  'ast-avm2-vm.js',
];

export function loadAvm2RuntimeIntoSandbox(sandbox: any, isExistingContext?: boolean) {
  const ctx = (isExistingContext ?? vm.isContext(sandbox)) ? sandbox : vm.createContext(sandbox);
  for (const mod of AVM2_RUNTIME_MODULES) {
    const filePath = path.join(process.cwd(), 'static', 'player', mod);
    const modCode = fs.readFileSync(filePath, 'utf8');
    vm.runInContext(modCode, ctx, { filename: `static/player/${mod}` });
  }
  return ctx;
}

export function createHeadlessEngine() {
  const sandbox: any = {
    console,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    WeakSet,
    ArrayBuffer,
    DataView,
    Float32Array,
    Float64Array,
    Int16Array,
    Int32Array,
    Uint8Array,
    TextDecoder,
    TextEncoder,
    RegExp,
    Error,
    JSON,
    URLSearchParams,
    parseFloat,
    parseInt,
    isNaN,
    isFinite,
    setTimeout,
    clearTimeout,
    performance: { now: () => Date.now() },
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  loadAstPlayerRuntimeIntoSandbox(sandbox);
  return new sandbox.ASTVectorPlayerEngine({ container: null, autoplay: false, voiceEnabled: false });
}
