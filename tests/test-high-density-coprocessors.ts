// tests/test-high-density-coprocessors.ts
// Regression & budget verification for Lumina's two lazy high-density coprocessors:
// 1. Declarative Multi-Channel Adaptive Pattern Tracker (static/player/ast-audio-tracker.js)
// 2. Hybrid WebGL2 / Canvas2D High-Density Raster Coprocessor (static/player/ast-raster-layer.js)

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
} from '../src/utils/astBytecode';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');

function loadModuleIntoSandbox(filename: string, extraGlobals: Record<string, any> = {}): any {
  const code = fs.readFileSync(path.join(PLAYER_DIR, filename), 'utf8');
  const sb: any = {
    console,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    Error,
    JSON,
    Date,
    Float32Array,
    Uint8Array,
    Uint32Array,
    Int16Array,
    Int32Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    window: {},
    ...extraGlobals,
  };
  sb.globalThis = sb;
  sb.self = sb.window;
  vm.runInNewContext(code, sb, { filename: `static/player/${filename}` });
  return sb;
}

function run() {
  let passed = 0;

  // ── 1. Zero-Boot-Penalty, Size Budgets & Registration Checks ──
  const trackerPath = path.join(PLAYER_DIR, 'ast-audio-tracker.js');
  const rasterPath = path.join(PLAYER_DIR, 'ast-raster-layer.js');
  assert.ok(fs.existsSync(trackerPath), 'static/player/ast-audio-tracker.js must exist');
  assert.ok(fs.existsSync(rasterPath), 'static/player/ast-raster-layer.js must exist');

  const trackerGz = zlib.gzipSync(fs.readFileSync(trackerPath)).length;
  const rasterGz = zlib.gzipSync(fs.readFileSync(rasterPath)).length;
  assert.ok(trackerGz <= 8200, `ast-audio-tracker.js gzipped budget exceeded: ${trackerGz} B > 8200 B`);
  assert.ok(rasterGz <= 10500, `ast-raster-layer.js gzipped budget exceeded: ${rasterGz} B > 10500 B`);
  passed++;

  const playerHtml = fs.readFileSync(path.join(ROOT, 'static', 'player.html'), 'utf8');
  const playerIndexHtml = fs.readFileSync(path.join(ROOT, 'static', 'player', 'index.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'static', 'sw.js'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(PLAYER_DIR, 'package.json'), 'utf8'));
  const lazyLoader = fs.readFileSync(path.join(PLAYER_DIR, 'ast-lazy-loader.js'), 'utf8');

  for (const mod of ['ast-audio-tracker.js', 'ast-raster-layer.js']) {
    assert.ok(!playerHtml.includes(mod), `static/player.html must NOT eagerly load ${mod}`);
    assert.ok(!playerIndexHtml.includes(mod), `static/player/index.html must NOT eagerly load ${mod}`);
    assert.ok(swJs.includes(`player/${mod}`), `static/sw.js must precache player/${mod}`);
    assert.ok(Array.isArray(pkg.files) && pkg.files.includes(mod), `static/player/package.json must list ${mod}`);
    assert.ok(lazyLoader.includes(mod), `static/player/ast-lazy-loader.js must register ${mod}`);
  }
  passed++;

  // ── 2. Bytecode (.ast -> .astb -> TS & JS Decoder) Round-Trip Parity ──
  const jsDecSb = loadModuleIntoSandbox('ast-bytecode-decoder.js');
  const decompileJs = jsDecSb.decompileBytecode;

  for (const slug of ['gpu-wave-particle-lab', 'times-tables-football', 'solar-system', 'pixel-crypt-quest']) {
    const astSrc = fs.readFileSync(path.join(CARTRIDGES_DIR, `${slug}.ast`), 'utf8');
    const astb = compileAstTextToBytecode(astSrc);
    const tsScene = decompileBytecodeToScene(astb);
    const jsScene = decompileJs(astb);

    assert.ok(Array.isArray(tsScene.trackers) && tsScene.trackers.length >= 1, `${slug} TS decoder must preserve trackers`);
    assert.ok(Array.isArray(jsScene.trackers) && jsScene.trackers.length >= 1, `${slug} JS decoder must preserve trackers`);
    assert.deepStrictEqual(
      JSON.parse(JSON.stringify(jsScene.trackers)),
      JSON.parse(JSON.stringify(tsScene.trackers)),
      `${slug} JS/TS tracker bytecode parity mismatch`
    );
    assert.ok(Array.isArray(tsScene.rasterLayers) && tsScene.rasterLayers.length >= 1, `${slug} TS decoder must preserve rasterLayers`);
    assert.deepStrictEqual(
      JSON.parse(JSON.stringify(jsScene.rasterLayers)),
      JSON.parse(JSON.stringify(tsScene.rasterLayers)),
      `${slug} JS/TS rasterLayers bytecode parity mismatch`
    );

    if (slug === 'gpu-wave-particle-lab') {
      assert.ok(!tsScene.scripts || tsScene.scripts.length === 0, 'gpu-wave-particle-lab must be pure S-expression (0 scripts)');
      assert.strictEqual(tsScene.rasterLayers[0].presetVar, 'gpuPreset', 'rasterLayer presetVar must round-trip');
      assert.strictEqual(tsScene.rasterLayers[0].count, 8000, 'rasterLayer count must round-trip');
    }
    if (slug === 'pixel-crypt-quest') {
      assert.strictEqual(tsScene.rasterLayers[0].mode, 'tilemap', 'pixel-crypt-quest must use tilemap mode');
      assert.strictEqual(tsScene.rasterLayers[0].mapVar, 'roomMap', 'pixel-crypt-quest mapVar must round-trip');
    }
    if (slug === 'times-tables-football') {
      assert.strictEqual(tsScene.rasterLayers[0].z, 'over', 'times-tables-football confetti must be an over-stage layer');
      assert.strictEqual(tsScene.rasterLayers[0].opacityVar, 'confetti_op', 'times-tables-football opacityVar must round-trip');
    }
  }
  passed++;

  // ── 3. Adaptive Pattern Tracker Runtime (Headless Determinism + Reactivity) ──
  const registeredActions: Record<string, Function> = {};
  const trkSb = loadModuleIntoSandbox('ast-audio-tracker.js', {
    ASTDirectGestureSubsystem: {
      registerAction(name: string, fn: Function) {
        registeredActions[name] = fn;
      },
    },
  });
  const Tracker = trkSb.ASTAudioTracker;
  assert.ok(Tracker && typeof Tracker.TrackerRuntime === 'function', 'ASTAudioTracker must export TrackerRuntime');
  assert.ok(Math.abs(Tracker.noteToFreq('A4') - 440) < 0.01, 'A4 must equal 440 Hz');
  assert.ok(Math.abs(Tracker.noteToFreq('C4') - 261.63) < 0.1, 'C4 must equal ~261.63 Hz');
  assert.strictEqual(Tracker.noteToFreq('.'), 0, 'Rest token "." must equal 0 Hz');
  assert.strictEqual(Tracker.noteToFreq('-'), -1, 'Sustain tie token "-" must equal -1');

  const steps = Tracker.parsePatternSteps('C4 . - G4');
  assert.strictEqual(steps.length, 4, 'parsePatternSteps must parse 4 steps');
  assert.strictEqual(steps[0].kind, 1, 'Note token must have kind 1');
  assert.strictEqual(steps[1].kind, 0, 'Rest token must have kind 0');
  assert.strictEqual(steps[2].kind, 2, 'Tie token must have kind 2');

  const gpuAst = fs.readFileSync(path.join(CARTRIDGES_DIR, 'gpu-wave-particle-lab.ast'), 'utf8');
  const gpuScene = decompileBytecodeToScene(compileAstTextToBytecode(gpuAst));

  const mockEngine: any = {
    vars: {
      synthIntensity: 1,
      tempoScale: 1.0,
      musicPattern: 'A',
      sfx_on: 1,
    },
    muted: false,
    volume: 1.0,
  };
  const rt = new Tracker.TrackerRuntime(mockEngine);
  mockEngine.audioTracker = rt;
  assert.strictEqual(rt.mount(gpuScene), true, 'TrackerRuntime must mount gpu-wave-particle-lab tracker');
  assert.strictEqual(rt.playing, false, 'autoplay: false must start paused');

  // Register gesture actions & toggle via declarative action (both legacy direct & live site-gestures-actions call signatures)
  assert.strictEqual(Tracker.registerWithGestures(), true);
  assert.strictEqual(typeof registeredActions['tracker-toggle'], 'function');
  const mockSubsystem = { engine: mockEngine };
  registeredActions['tracker-toggle'].call(mockSubsystem, { action: 'tracker-toggle' }, gpuScene, mockSubsystem);
  assert.strictEqual(rt.playing, true, 'tracker-toggle invoked with site-gestures-actions signature must start playback');
  registeredActions['tracker-toggle'].call(mockSubsystem, { action: 'tracker-toggle' }, gpuScene, mockSubsystem);
  assert.strictEqual(rt.playing, false, 'second tracker-toggle call must pause playback');
  registeredActions['tracker-toggle']({ engine: mockEngine }, {});
  assert.strictEqual(rt.playing, true, 'tracker-toggle legacy (host, g) signature must still start playback');

  const stepTicks = (count: number) => {
    rt.lastEvents.length = 0;
    let total = 0;
    for (let i = 0; i < count; i++) total += rt.step(0.2);
    return { total, events: rt.lastEvents.slice() };
  };

  // Level 1 intensity: only channels with minIntensity <= 1 fire (sub + arp, NOT kick/hats)
  const evLow = stepTicks(5);
  assert.ok(evLow.total > 0, 'Headless step() must schedule notes');
  assert.ok(evLow.events.every((e: any) => e.channel === 'sub' || e.channel === 'arp'), 'Intensity 1 must gate out kick & hihat channels');

  // Level 3 intensity: kick & hihat layers activate dynamically
  mockEngine.vars.synthIntensity = 3;
  const evHigh = stepTicks(6);
  assert.ok(evHigh.events.some((e: any) => e.channel === 'kick' || e.channel === 'hats'), 'Intensity 3 must activate kick & hihat channels');

  // Pattern var switching to 'B'
  mockEngine.vars.musicPattern = 'B';
  const evPatB = stepTicks(6);
  assert.ok(evPatB.events.some((e: any) => e.channel === 'lead' || e.channel === 'drums'), 'musicPattern="B" must switch to pattern B channels');

  // Tempo var scaling
  const bpmNormal = rt.getEffectiveBpm();
  mockEngine.vars.tempoScale = 1.5;
  assert.ok(rt.getEffectiveBpm() > bpmNormal * 1.4, 'tempoScale=1.5 must scale effective BPM');

  // Master engine mute silences output
  mockEngine.muted = true;
  assert.strictEqual(rt.isMuted(), true, 'Engine master mute must mute tracker');
  const evMuted = stepTicks(4);
  assert.strictEqual(evMuted.total, 0, 'Muted tracker must emit 0 note events');
  rt.stop();
  passed++;

  // ── 4. Hybrid WebGL2 / Canvas2D Raster Layer Coprocessor ──
  let putImageDataCalls = 0;
  let fillRectCalls = 0;
  const makeMockCanvas = () => {
    const mockCtx2d = {
      fillStyle: '',
      globalAlpha: 1,
      createImageData(w: number, h: number) {
        return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
      },
      putImageData() { putImageDataCalls++; },
      clearRect() {},
      fillRect() { fillRectCalls++; },
    };
    return {
      width: 800,
      height: 480,
      style: {} as Record<string, string>,
      parentNode: null as any,
      setAttribute() {},
      getContext(type: string) {
        return type === '2d' ? mockCtx2d : null; // Simulate Canvas2D software fallback
      },
    };
  };
  const mockStageSvg: any = { style: {}, parentNode: null as any };
  const mockContainer: any = {
    style: { position: '' },
    children: [] as any[],
    querySelector(sel: string) {
      return sel === 'svg' ? mockStageSvg : null;
    },
    insertBefore(el: any, ref: any) {
      el.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, el);
      else this.children.push(el);
      return el;
    },
    appendChild(el: any) {
      el.parentNode = this;
      this.children.push(el);
      return el;
    },
    removeChild(el: any) {
      const idx = this.children.indexOf(el);
      if (idx >= 0) this.children.splice(idx, 1);
      el.parentNode = null;
      return el;
    },
  };
  mockContainer.appendChild(mockStageSvg);

  const rasterSb = loadModuleIntoSandbox('ast-raster-layer.js', {
    Uint8ClampedArray,
    document: {
      createElement(tag: string) {
        return tag === 'canvas' ? makeMockCanvas() : { style: {} };
      },
    },
  });
  const Raster = rasterSb.ASTRasterLayer;
  assert.ok(Raster && typeof Raster.RasterLayerRuntime === 'function', 'ASTRasterLayer must export RasterLayerRuntime');

  // Verify zero-GC particle physics pool across all presets
  const testPal = new Float32Array([0.2, 0.7, 1.0, 0.7, 0.3, 1.0, 1.0, 0.8, 0.2]);
  for (const preset of Raster.PARTICLE_PRESETS) {
    const pool = Raster.createParticlePool(2000);
    assert.strictEqual(pool.cap, 2000);
    Raster.stepParticlePool(pool, preset, 2000, 0.016, 0.5, 0.5, 0.5, 0.5, testPal);
    let finite = true;
    for (let i = 0; i < 200; i++) {
      if (!Number.isFinite(pool.px[i]) || !Number.isFinite(pool.py[i])) {
        finite = false;
        break;
      }
    }
    assert.ok(finite, `Particle preset "${preset}" must produce finite coordinates`);
  }

  // Mount gpu-wave-particle-lab with live browser DOM shape: container = <g id="scene-root"> inside <svg> inside <main id="player-stage">
  const gpuEngine: any = {
    scene: gpuScene,
    renderQuality: 'HIGH',
    vars: {
      gpuPreset: 'wave-interference',
      uFreq: 0.45,
      uSep: 0.4,
      uDamp: 0.3,
      uSpeed: 0.4,
      particleCount: 8000,
    },
  };
  const mockSceneRootG: any = {
    tagName: 'g',
    namespaceURI: 'http://www.w3.org/2000/svg',
    ownerSVGElement: mockStageSvg,
    style: {},
    children: [] as any[],
    appendChild(el: any) { this.children.push(el); return el; },
  };
  mockStageSvg.tagName = 'svg';
  mockStageSvg.namespaceURI = 'http://www.w3.org/2000/svg';
  mockStageSvg.parentElement = mockContainer;

  const rRt = new Raster.RasterLayerRuntime(gpuEngine);
  assert.strictEqual(rRt.mount(gpuScene, mockSceneRootG, mockStageSvg), true, 'RasterLayerRuntime must mount gpu-wave-particle-lab');
  assert.strictEqual(mockSceneRootG.children.length, 0, 'Canvas must NOT be appended inside SVG <g id="scene-root">');
  assert.strictEqual(mockContainer.children[0].style.pointerEvents, 'none', 'Raster canvas must mount in HTML stage host before <svg> with pointer-events: none');
  assert.strictEqual(mockContainer.children[1], mockStageSvg, 'Stage SVG must sit above under-layer raster canvas');
  assert.strictEqual(mockStageSvg.style.zIndex, '2', 'Stage SVG must keep z-index 2 above z-index 1 under-canvas');
  assert.ok(putImageDataCalls >= 1, 'Shader fallback must paint via Canvas2D putImageData');

  // Switch dynamically to 8,000-star GPU galaxy preset, then scale up to 12,000 particles
  gpuEngine.vars.gpuPreset = 'orbit-galaxy';
  rRt.render(0.016);
  const statsHigh = rRt.getStats();
  assert.strictEqual(statsHigh.mode, 'particles', 'Switching presetVar to orbit-galaxy must switch to particle mode');
  assert.strictEqual(statsHigh.activeParticles, 8000, 'HIGH quality must render full 8,000 particles');
  assert.ok(fillRectCalls >= 100, 'Canvas2D particle fallback must draw particles');

  gpuEngine.vars.particleCount = 12000;
  rRt.render(0.016);
  assert.strictEqual(rRt.getStats().activeParticles, 12000, 'countVar max (12,000) must unlock full 12,000 GPU particles');

  // Quality scaling LOW reduces particle load automatically for low-spec hardware
  gpuEngine.renderQuality = 'LOW';
  gpuEngine.vars.particleCount = 8000;
  rRt.render(0.016);
  const statsLow = rRt.getStats();
  assert.ok(statsLow.activeParticles <= 2800, `LOW quality must scale down active particles (got ${statsLow.activeParticles})`);

  rRt.unmount();
  assert.strictEqual(rRt.hasActive(), false, 'unmount() must release layers');
  passed++;

  // ── 5. Reactive Tilemap Room Switching + Transparent Overlay Zero-Cost Skip ──
  const cryptAst = fs.readFileSync(path.join(CARTRIDGES_DIR, 'pixel-crypt-quest.ast'), 'utf8');
  const cryptScene = decompileBytecodeToScene(compileAstTextToBytecode(cryptAst));
  fillRectCalls = 0;
  const cryptEngine: any = {
    renderQuality: 'HIGH',
    vars: {
      roomMap: '11111111111111111111;10000000000000000001;11111111111111111111',
    },
  };
  const tRt = new Raster.RasterLayerRuntime(cryptEngine);
  assert.strictEqual(tRt.mount(cryptScene, mockContainer), true, 'RasterLayerRuntime must mount pixel-crypt-quest tilemap');
  const afterFirstPaint = fillRectCalls;
  assert.ok(afterFirstPaint > 100, 'Tilemap mount must paint pixel tiles via Canvas2D');
  tRt.render(0.016);
  assert.strictEqual(fillRectCalls, afterFirstPaint, 'Unchanged roomMap must skip redundant tilemap repaints (0.00ms cache)');
  cryptEngine.vars.roomMap = '11111111111111111111;12222222222222222281;11111111111111111111';
  tRt.render(0.016);
  assert.ok(fillRectCalls > afterFirstPaint, 'Updating roomMap var must immediately repaint the new dungeon room');
  tRt.unmount();

  const fbAst = fs.readFileSync(path.join(CARTRIDGES_DIR, 'times-tables-football.ast'), 'utf8');
  const fbScene = decompileBytecodeToScene(compileAstTextToBytecode(fbAst));
  fillRectCalls = 0;
  const fbEngine: any = {
    renderQuality: 'HIGH',
    vars: { confetti_op: 0 },
  };
  const cRt = new Raster.RasterLayerRuntime(fbEngine);
  assert.strictEqual(cRt.mount(fbScene, mockContainer), true, 'RasterLayerRuntime must mount times-tables-football confetti overlay');
  assert.strictEqual(fillRectCalls, 0, 'confetti_op=0 must skip stepping & painting (0% CPU/GPU overhead)');
  fbEngine.vars.confetti_op = 0.95;
  cRt.render(0.016);
  assert.ok(fillRectCalls >= 100, 'confetti_op=0.95 must draw transparent overlay confetti burst');
  cRt.unmount();
  passed++;

  console.log(
    `✅ High-Density Coprocessors verified (${passed} suites): ` +
    `ast-audio-tracker.js=${(trackerGz / 1024).toFixed(2)} KB gz, ` +
    `ast-raster-layer.js=${(rasterGz / 1024).toFixed(2)} KB gz, ` +
    `0 KB initial boot cost.`
  );
}

run();
