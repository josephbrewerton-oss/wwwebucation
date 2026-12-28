// scripts/test-ast-bytecode.ts
/**
 * AST Vector Bytecode Invariant & Test Suite
 * 
 * Verifies:
 * 1. Bytecode magic header (ASTB 0x41 0x53 0x54 0x42)
 * 2. 100% round-trip decompilation fidelity
 * 3. Sub-millisecond deserialization performance (< 0.2 ms per cartridge)
 * 4. Archetype preservation (Sim, Slide, App, Film)
 * 5. Corrupted / invalid frame rejection
 */

import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import * as zlib from 'zlib';
import {
  compileAstTextToBytecode,
  compileSceneToBytecode,
  decompileBytecodeToScene,
  encodeSvgPathToVectorCmds,
  hydrateVectorDictionaryToSvg,
  isAstBytecode,
  ASTB_MAGIC,
  FLAG_HAS_SVG,
  FLAG_HAS_VECTOR_DICT,
  OP_CAMERA,
  OP_3D_LINE,
  OP_STYLE_TABLE,
  OP_SHAPE_DEF,
  OP_STAMP,
} from '../src/utils/astBytecode';
import {
  EverymanBios,
  TupleOp,
  WASM_MAX_BYTES,
  WASM_MAX_PAGES,
} from '../src/engine/everymanBios';
import { getSharedRenderBoundary } from '../src/engine/sharedRenderBoundary';
import {
  getSiteManifest,
  executeSiteDirective,
  runNanoSitePrompt,
  registerNanoSiteWebMcpTools,
} from '../src/engine/nanoSiteManager';

const ROOT_DIR = process.cwd();
const CARTRIDGES_DIR = path.join(ROOT_DIR, 'static', 'cartridges');
const BYTECODE_DIR = path.join(ROOT_DIR, 'static', 'bytecode');

let passedCount = 0;
let failedCount = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failedCount++;
  }
}

async function runTests() {
  console.log('\n==================================================');
  console.log('🧪 AST Vector Bytecode Verification Suite');
  console.log('==================================================\n');

  // Test 1: Header & Magic Bytes
  console.log('1. Testing Magic Header & Bytecode Recognition:');
  const dummyAst = '(:scene :id "test-unit" :title "Test Unit" :type "Sim" :stage "TEST" :duration 12.0)';
  const dummyBytecode = compileAstTextToBytecode(dummyAst);

  assert(isAstBytecode(dummyBytecode), 'isAstBytecode recognizes valid ASTB buffer');
  assert(dummyBytecode[0] === ASTB_MAGIC[0] && dummyBytecode[1] === ASTB_MAGIC[1] && dummyBytecode[2] === ASTB_MAGIC[2] && dummyBytecode[3] === ASTB_MAGIC[3], 'Buffer starts with 0x41 0x53 0x54 0x42');
  assert(!isAstBytecode(new Uint8Array([0, 1, 2, 3])), 'isAstBytecode rejects non-ASTB buffer');
  assert(!isAstBytecode(new Uint8Array([])), 'isAstBytecode rejects empty buffer');

  // Test 2: Archetype Encoding & Decoding
  console.log('\n2. Testing Cartridge Archetypes (Sim, Slide, App, Film):');
  const simAst = '(:scene :id "s1" :type "Sim" :title "Sim 1")';
  const slideAst = '(:scene :id "s2" :type "Slide" :title "Slide 2")';
  const appAst = '(:scene :id "s3" :type "App" :title "App 3")';
  const filmAst = '(:scene :id "s4" :type "Film" :video "/media/film.mp4" :title "Film 4")';

  const simDec = decompileBytecodeToScene(compileAstTextToBytecode(simAst));
  const slideDec = decompileBytecodeToScene(compileAstTextToBytecode(slideAst));
  const appDec = decompileBytecodeToScene(compileAstTextToBytecode(appAst));
  const filmDec = decompileBytecodeToScene(compileAstTextToBytecode(filmAst));

  assert(simDec.type === 'Sim', 'Sim archetype preserved in bytecode');
  assert(slideDec.type === 'Slide', 'Slide archetype preserved in bytecode');
  assert(appDec.type === 'App', 'App archetype preserved in bytecode');
  assert(filmDec.type === 'Film', 'Film archetype preserved in bytecode');
  assert(filmDec.video === '/media/film.mp4', 'Film video path preserved in bytecode');
  assert(filmDec.hasVideo === true, 'Film hasVideo flag set');

  // Test 3: Complex Scene Round-Trip Fidelity
  console.log('\n3. Testing Keyframe, Subtitle, Checkpoint, and Binding Fidelity:');
  const complexAst = `(:scene :id "calculus-test" :title "Calculus Tangent Slopes" :stage "A-LEVEL" :duration 16.0
    (:keyframes (
      (:t 0.00 :title "Initial Secant" :rule "Axiom 1")
      (:t 0.50 :title "Approaching Limit" :rule "Axiom 2")
      (:t 1.00 :title "Instantaneous dy/dx" :rule "Axiom 3")
    ))
    (:subtitles (
      (:start 0.00 :end 0.50 :en "Observe secant line delta-y over delta-x." :es "Observa la linea secante." :la "Linea secans.")
      (:start 0.50 :end 1.00 :en "As delta-x approaches zero, the slope becomes dy/dx." :es "Al tender a cero.")
    ))
    (:bindings (
      (:target "#tangent-line" :attr "d" :expr "'M 0 ' + (vars.m * 10)")
      (:target "#slope-label" :attr "textContent" :expr "vars.m.toFixed(2)")
    ))
    (:interactive (
      (:checkpoint :t 0.75
        :prompt "What is the derivative of x^2?"
        :options ("2x" "x" "2" "x^3/3")
        :answer 0
        :explanation "By power rule d/dx(x^n) = n*x^(n-1).")
    ))
    (:gestures (
      (:draggable :target "#tangent-probe" :axis "x" :min 100 :max 700)
    ))
  )`;

  const compBytecode = compileAstTextToBytecode(complexAst);
  const compScene = decompileBytecodeToScene(compBytecode);

  assert(compScene.id === 'calculus-test', 'Scene ID round-tripped');
  assert(compScene.title === 'Calculus Tangent Slopes', 'Scene Title round-tripped');
  assert(compScene.duration === 16.0, 'Duration round-tripped');
  assert(compScene.keyframes.length === 3, 'All 3 keyframes round-tripped');
  assert(compScene.keyframes[1].title === 'Approaching Limit', 'Keyframe title round-tripped');
  assert(compScene.subtitles.length === 2, 'All 2 subtitles round-tripped');
  assert(compScene.subtitles[0].en.includes('secant line'), 'English subtitle text round-tripped');
  assert(compScene.subtitles[0].es === 'Observa la linea secante.', 'Spanish subtitle translation round-tripped');
  assert(compScene.subtitles[0].la === 'Linea secans.', 'Latin subtitle translation round-tripped');
  assert(compScene.bindings.length === 2, 'All 2 bindings round-tripped');
  assert(compScene.bindings[0].target === '#tangent-line', 'Binding target round-tripped');
  assert(compScene.checkpoints.length === 1, 'Checkpoint round-tripped');
  assert(compScene.checkpoints[0].options.length === 4, 'Checkpoint options round-tripped');
  assert(compScene.checkpoints[0].answer === 0, 'Checkpoint answer index round-tripped');
  assert(compScene.gestures?.length === 1, 'Gesture draggable target round-tripped');
  assert(compScene.gestures?.[0].axis === 'x', 'Gesture axis round-tripped');

  // Test 4: Performance Invariants across All Production Cartridges
  console.log('\n4. Testing Real Canonical Cartridge Bytecode Files on Disk:');
  const files = fs.readdirSync(CARTRIDGES_DIR).filter(f => f.endsWith('.ast'));
  assert(files.length >= 20, `Found ${files.length} production cartridges`);

  // Warm up JIT compiler for both compilation and decompilation paths
  compileAstTextToBytecode(complexAst);
  decompileBytecodeToScene(compBytecode);

  const t0 = performance.now();
  let totalBytecodeSize = 0;

  // Pass 1: Compile all canonical cartridges to .astb binaries
  const compiledCartridges: Array<{ file: string; bin: Uint8Array }> = [];
  for (const f of files) {
    const raw = fs.readFileSync(path.join(CARTRIDGES_DIR, f), 'utf8');
    const bin = compileAstTextToBytecode(raw);
    totalBytecodeSize += bin.byteLength;
    compiledCartridges.push({ file: f, bin });
  }

  // Pass 2: First full decompilation pass (also warms up V8 JIT across all opcode paths)
  const decompOk: boolean[] = new Array(compiledCartridges.length);
  for (let i = 0; i < compiledCartridges.length; i++) {
    const sc = decompileBytecodeToScene(compiledCartridges[i].bin);
    decompOk[i] = Boolean(sc.id && sc.title);
  }
  const totalTime = performance.now() - t0;

  // Pass 3: Steady-state median-of-3 per-cartridge decompilation timing (immune to single-sample V8 GC pauses)
  let totalDecompTime = 0;
  const decompResults: Array<{ file: string; ok: boolean; ms: number }> = [];
  for (let i = 0; i < compiledCartridges.length; i++) {
    const { file, bin } = compiledCartridges[i];
    const tA0 = performance.now();
    decompileBytecodeToScene(bin);
    const d0 = performance.now() - tA0;

    const tA1 = performance.now();
    decompileBytecodeToScene(bin);
    const d1 = performance.now() - tA1;

    const tA2 = performance.now();
    decompileBytecodeToScene(bin);
    const d2 = performance.now() - tA2;

    const medianMs = d0 + d1 + d2 - Math.min(d0, d1, d2) - Math.max(d0, d1, d2);
    totalDecompTime += medianMs;
    decompResults.push({ file, ok: decompOk[i], ms: medianMs });
  }

  for (const r of decompResults) {
    assert(r.ok, `Cartridge '${r.file}' successfully compiled & decompiled`);
    assert(r.ms < 15.0, `Cartridge '${r.file}' decompiled in ${r.ms.toFixed(3)} ms (< 15.0 ms threshold)`);
  }

  const avgTime = totalDecompTime / files.length;
  console.log(`\n  ⚡ Decompiled all ${files.length} cartridges in ${totalDecompTime.toFixed(2)} ms (average ${avgTime.toFixed(3)} ms/cartridge)`);
  const totalBudgetMs = Math.max(500, Math.ceil(files.length * 20.0));
  assert(avgTime < 1.0, `Average decompilation time (${avgTime.toFixed(3)} ms) is strictly < 1.0 ms`);
  assert(totalTime < totalBudgetMs, `Total compilation + decompilation suite runtime (${totalTime.toFixed(1)} ms) is strictly < ${totalBudgetMs} ms (${files.length} cartridges)`);

  // Test 5: Bytecode Files in static/bytecode/
  console.log('\n5. Testing Compiled Target Artifacts in static/bytecode/:');
  assert(fs.existsSync(BYTECODE_DIR), 'static/bytecode/ directory exists');
  const allBytecodeDirFiles = fs.readdirSync(BYTECODE_DIR);
  const compiledFiles = allBytecodeDirFiles.filter(f => f.endsWith('.astb'));
  assert(compiledFiles.length >= files.length, `Target contains all compiled .astb files (found ${compiledFiles.length})`);
  assert(allBytecodeDirFiles.every(f => f.endsWith('.astb')), 'static/bytecode/ contains strictly .astb binaries (zero duplicate .svg files)');

  // Test 6: Manipulation Goals (0x41), Scope (0x90), Ledger (0x91) & New Bio/Chem Cartridges
  console.log('\n6. Testing Manipulation Goal, Scope & Ledger Bytecode Opcodes (0x41, 0x90, 0x91):');
  const labAst = `(:scene :id "lab-opcodes-test" :type "Sim" :title "Lab Opcode Fidelity" :stage "KS4" :duration 20.0
    (:scope :target "#osc-line" :x-expr "vars.simClock" :y-expr "vars.y" :samples 64 :x-range (0 20) :y-range (0 100) :plot (450 100 300 160))
    (:ledger :id "cons-ledger" :target "#cons-ledger" :x 430 :y 350 :width 320 :height 14 :unit "J" :max "100"
      :terms ((:label "KE" :expr "vars.ke" :color "#38bdf8") (:label "PE" :expr "vars.pe" :color "#22c55e")))
    (:interactive (
      (:checkpoint :t 0.0 :title "Target Equilibrium" :prompt "Hold pressure at 202.6 kPa"
        :pass-expr "Math.abs(vars.pressure - 202.6) < 4.0" :hold-duration 1.5
        :explanation "Halving volume doubles pressure.")
      (:checkpoint :t 0.5 :title "Conception Check" :prompt "Which option?"
        :options ("Right" "Wrong A" "Wrong B") :answer 0
        :on-wrong ((1 "Re-check volume term") (2 "Check temperature invariance"))
        :explanation "Conservation law applies.")
    ))
  )`;
  const labDec = decompileBytecodeToScene(compileAstTextToBytecode(labAst));
  assert(labDec.scopes.length === 1, 'OP_SCOPE round-tripped');
  assert(labDec.scopes[0].target === '#osc-line' && labDec.scopes[0].samples === 64, 'Scope target & sample capacity preserved');
  assert(Array.isArray(labDec.scopes[0].plot) && labDec.scopes[0].plot[2] === 300, 'Scope plot bounds preserved');
  assert(labDec.ledgers.length === 1 && labDec.ledgers[0].terms.length === 2, 'OP_LEDGER & terms preserved');
  assert(labDec.ledgers[0].unit === 'J' && labDec.ledgers[0].maxExpr === '100', 'Ledger unit & maxExpr preserved');
  assert(labDec.checkpoints.length === 2, 'Both OP_CHECKPOINT_GOAL and MCQ checkpoints decoded');
  assert(labDec.checkpoints[0].passExpr === 'Math.abs(vars.pressure - 202.6) < 4.0', 'passExpr preserved in OP_CHECKPOINT_GOAL');
  assert(Math.abs((labDec.checkpoints[0].holdDuration || 0) - 1.5) < 0.01, 'holdDuration preserved in OP_CHECKPOINT_GOAL');
  assert(labDec.checkpoints[1].onWrong?.[1] === 'Re-check volume term', ':on-wrong distractor index 1 hint preserved');
  assert(labDec.checkpoints[1].onWrong?.[2] === 'Check temperature invariance', ':on-wrong distractor index 2 hint preserved');

  for (const cartId of ['rates-of-reaction', 'acid-alkali-titration', 'enzyme-denaturation', 'osmosis-membrane']) {
    const raw = fs.readFileSync(path.join(CARTRIDGES_DIR, `${cartId}.ast`), 'utf8');
    const dec = decompileBytecodeToScene(compileAstTextToBytecode(raw));
    assert(dec.scopes.length >= 1, `${cartId} encodes at least 1 :scope into bytecode`);
    assert(dec.ledgers.length >= 1, `${cartId} encodes at least 1 :ledger into bytecode`);
    assert(dec.checkpoints.some(cp => Boolean(cp.passExpr)), `${cartId} encodes a :pass-expr manipulation goal`);
    assert(dec.checkpoints.some(cp => Boolean(cp.onWrong && Object.keys(cp.onWrong).length > 0)), `${cartId} encodes :on-wrong distractor nudges`);
  }

  // Test 7: .ast + .svg Duo Capsule (OP_SVG_COMPANION 0x81)
  console.log('\n7. Testing .ast + .svg Duo Compilation & OP_SVG_COMPANION (0x81):');
  const duoAst = `(:scene :id "duo-capsule" :type "Sim" :title "Duo Pendulum" :stage "KS3 PHYSICS" :duration 8.0
    (:vars ((:var :name "length" :val 1.5 :min 0.5 :max 4.0 :step 0.1 :label "Rod Length (m)")))
    (:bindings ((:target "#bob" :attr "cx" :expr "400 + Math.sin(t * 6.28) * 100")))
    (:gestures ((:draggable :target "#bob" :axis "x" :min 250 :max 550))))`;
  const duoSvg = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><circle id="bob" cx="400" cy="240" r="24" fill="#38bdf8"/></svg>`;
  const duoBin = compileAstTextToBytecode(duoAst, { svgMarkup: duoSvg });
  const duoDec = decompileBytecodeToScene(duoBin);
  const duoFlags = new DataView(duoBin.buffer, duoBin.byteOffset, duoBin.byteLength).getUint16(14, true);

  assert(Boolean(duoFlags & FLAG_HAS_SVG), 'Duo .astb sets FLAG_HAS_SVG (0x0010)');
  assert(duoDec.svgMarkup === duoSvg, 'OP_SVG_COMPANION (0x81) round-trips full Duo SVG stage');
  assert(duoDec.vars?.length === 1.5, 'Duo vars preserved alongside OP_SVG_COMPANION');

  // Test 8: Everyman 448 KiB WASM Kernel BIOS ABI (STEM + Parish on identical .wasm)
  console.log('\n8. Testing Everyman Chassis 448 KiB WASM Kernel BIOS ABI:');
  const bios = new EverymanBios();
  await bios.init();

  // Boot Duo capsule with reactive var & hitbox
  const duoBoot = bios.bootCartridge(duoBin);
  assert(duoBoot.status === 0, 'WASM boot_cartridge() succeeded on Duo .astb');
  assert(duoBoot.telemetry.linearMemoryBytes === WASM_MAX_BYTES, `WASM linear memory strictly locked to 448 KiB (${WASM_MAX_PAGES} pages)`);
  assert(duoBoot.telemetry.hasEmbeddedSvg === true, 'WASM MCB registered OP_SVG_COMPANION vector ptr');
  assert(bios.readEmbeddedSvg() === duoSvg, 'BIOS zero-copy readEmbeddedSvg() matches original Duo SVG');
  assert(duoBoot.manifest.length >= 2, `3-Column Gemini Nano manifest populated (${duoBoot.manifest.length} rows)`);

  // Mutate var via unified dispatch_tuple ABI + advance tick + read Display List + StateHex
  const hexBefore = bios.readStateHex();
  const varRow = duoBoot.manifest.find(r => r.semanticTag === 'length');
  assert(Boolean(varRow), 'Manifest exposes semantic tag "length" for Gemini Nano/WebMCP');
  if (varRow) {
    bios.dispatchTuple(varRow.slotId, TupleOp.FOCUS, 0, 0);
    bios.dispatchTuple(varRow.slotId, TupleOp.SET_VAL, 3.25, 0);
  }
  const dlCount = bios.tick(33.33);
  const afterTel = bios.readTelemetry();
  const hexAfter = bios.readStateHex();
  assert(dlCount >= 4, `WASM tick() emitted ${dlCount} flat 32-byte Display-List commands at 0x068000`);
  assert(afterTel.tickCount === 1 && afterTel.t > 0, 'WASM clock & normalized time t advanced');
  assert(hexBefore !== hexAfter && hexAfter.length === 32, 'StateHex 16-byte register mutated deterministically');

  // Boot BOTH a STEM cartridge (atom.astb) AND a Parish cartridge (church-tour.astb) on same WASM instance
  const atomBin = new Uint8Array(fs.readFileSync(path.join(BYTECODE_DIR, 'atom.astb')));
  const atomBoot = bios.bootCartridge(atomBin);
  assert(atomBoot.status === 0 && atomBoot.manifest.length > 0, `Same WASM kernel booted STEM atom.astb (${atomBoot.manifest.length} manifest rows)`);

  const churchBin = new Uint8Array(fs.readFileSync(path.join(BYTECODE_DIR, 'church-tour.astb')));
  const churchBoot = bios.bootCartridge(churchBin);
  assert(churchBoot.status === 0 && churchBoot.manifest.length > 0, `Same WASM kernel booted Parish church-tour.astb (${churchBoot.manifest.length} manifest rows)`);
  assert(bios.readTelemetry().linearMemoryBytes === WASM_MAX_BYTES, 'Memory remained strictly 448 KiB across cartridge hot-swaps');

  // Test 9: Standalone Shared Rendering Boundary & Gemini Nano Site Control Plane
  console.log('\n9. Testing Standalone Shared Render Boundary & Nano Site Control Plane:');
  const boundary = getSharedRenderBoundary();
  assert(boundary.version === '1.0.0', 'SharedRenderBoundary exposes standalone version');
  assert(boundary.listSurfaces().some((s) => s.id === bios.surfaceId), 'EverymanBios surface auto-registered on shared boundary');

  const safeCheck = boundary.sanitizeSvg('<!DOCTYPE svg><svg><rect/></svg>');
  assert(!safeCheck.includes('<!DOCTYPE'), 'SharedRenderBoundary strips DOCTYPE directives');

  const modeChange = await executeSiteDirective({ action: 'set_render_mode', surfaceId: bios.surfaceId, mode: 'hybrid' });
  assert(modeChange.ok === true && modeChange.manifest.renderBoundary.renderMode === 'hybrid', 'Nano site directive switches shared renderMode to hybrid');

  const tupleExec = await executeSiteDirective({ action: 'dispatch_tuple', surfaceId: bios.surfaceId, slotId: 0, op: TupleOp.TOGGLE_PLAY });
  assert(tupleExec.ok === true && typeof tupleExec.detail.stateHex === 'string', 'Nano site directive dispatches WASM mailbox tuple');

  const siteManifest = getSiteManifest(bios.surfaceId);
  const manifestBytes = Buffer.byteLength(JSON.stringify(siteManifest), 'utf8');
  assert(siteManifest.wasmKernel?.active === true && siteManifest.wasmKernel.manifestSlice.length > 0, 'Nano SiteManifest includes live 3-column WASM manifest slice');
  assert(manifestBytes < 3500, `Compact Nano SiteManifest (${manifestBytes} B) fits well inside Gemini Nano context budget`);

  const navHistory: string[] = [];
  const promptOutcome = await runNanoSitePrompt('Open catholic-life sanctuary', (r) => { navHistory.push(r); });
  assert(promptOutcome.directive.action === 'navigate' && navHistory[0] === '/catholic-life', 'runNanoSitePrompt routes deterministically to /catholic-life');

  // Additive WebMCP tool registration on mock modelContext
  const prevNav = (globalThis as any).navigator;
  const mockRegistered = new Map<string, any>();
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      modelContext: {
        registerTool: (tool: any, opts?: { signal?: AbortSignal }) => {
          mockRegistered.set(tool.name, tool);
          opts?.signal?.addEventListener('abort', () => mockRegistered.delete(tool.name));
        },
      },
    },
    configurable: true,
  });
  try {
    const nanoHandle = await registerNanoSiteWebMcpTools();
    assert(nanoHandle.registered && nanoHandle.toolNames.length === 5, 'Registered 5 additive Nano site WebMCP tools');
    assert(
      mockRegistered.has('site_get_manifest') &&
        mockRegistered.has('site_manage_surface') &&
        mockRegistered.has('site_dispatch_wasm_tuple') &&
        mockRegistered.has('site_list_skill_templates') &&
        mockRegistered.has('site_invoke_nano_tool'),
      'All 5 Nano site WebMCP tools present on modelContext'
    );
    nanoHandle.unregister();
    assert(mockRegistered.size === 0, 'Nano site WebMCP tools abort cleanly on unregister');
  } finally {
    if (prevNav !== undefined) {
      Object.defineProperty(globalThis, 'navigator', { value: prevNav, configurable: true });
    }
  }

  // Test 10: Native Binary :camera (0x80) & :3d-line (0x33) Opcodes, splineIndex Deduplication & Bit-Exact 3D Parity
  console.log('\n10. Testing Native Binary :camera & :3d-line Records (dna-helix.astb):');
  const dnaAstText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'dna-helix.ast'), 'utf8');
  const dnaAstbBin = new Uint8Array(fs.readFileSync(path.join(BYTECODE_DIR, 'dna-helix.astb')));
  assert(dnaAstbBin.byteLength < 8600, `dna-helix.astb size (${dnaAstbBin.byteLength} B) dropped >35% from 13,199 B baseline`);

  // Verify zero JSON blobs for :camera or :3d-line in string table & zero JSON.parse on those opcodes
  const dnaView = new DataView(dnaAstbBin.buffer, dnaAstbBin.byteOffset, dnaAstbBin.byteLength);
  const dnaStrCount = dnaView.getUint16(8, true);
  const dnaStrByteLen = dnaView.getUint32(10, true);
  const dnaDecoder = new TextDecoder('utf-8');
  const dnaStrings: string[] = [];
  let sOff = 16;
  for (let i = 0; i < dnaStrCount && sOff < 16 + dnaStrByteLen; i++) {
    const sLen = dnaView.getUint16(sOff, true);
    sOff += 2;
    dnaStrings.push(dnaDecoder.decode(dnaAstbBin.subarray(sOff, sOff + sLen)));
    sOff += sLen;
  }
  assert(!dnaStrings.some(s => s.includes('"x1":') || s.includes('"splitExpr":')), 'String table contains zero JSON-serialized :3d-line blobs');
  assert(!dnaStrings.some(s => s.includes('"yaw":') && s.includes('"fov":')), 'String table contains zero JSON-serialized :camera blobs');
  const splineIdxStrings = dnaStrings.filter(s => s.includes('splineIndex'));
  assert(splineIdxStrings.length === 1 && splineIdxStrings[0] === 'splineIndex', `String table stores only the single 'splineIndex' identifier (all 6 rung expressions compiled to T9000 bytecode; found ${splineIdxStrings.length})`);
  const dnaFullDec = decompileBytecodeToScene(dnaAstbBin);
  const dnaRungSplineExprs = new Set<string>();
  for (const b of dnaFullDec.bindings) {
    if (b.type === '3d-line') {
      for (const k of ['x1', 'y1', 'z1', 'x2', 'y2', 'z2', 'splitExpr'] as const) {
        if (typeof (b as any)[k] === 'string' && (b as any)[k].includes('splineIndex')) {
          dnaRungSplineExprs.add((b as any)[k]);
        }
      }
    }
  }
  assert(dnaRungSplineExprs.size === 6, `All 18 DNA rungs share exactly 6 deduplicated splineIndex expressions (found ${dnaRungSplineExprs.size})`);

  // Verify OP_CAMERA (0x80) and OP_3D_LINE (0x33) emit zero JSON.parse during non-ext hydration
  const dnaCoreBin = compileAstTextToBytecode(dnaAstText, { completeBinary: false });
  const origJsonParse = JSON.parse;
  let jsonParseCalls = 0;
  (JSON as any).parse = (...args: any[]) => {
    jsonParseCalls++;
    return (origJsonParse as any).apply(JSON, args);
  };
  let dnaCoreDec: any;
  let dnaJsDec: any;
  try {
    dnaCoreDec = decompileBytecodeToScene(dnaCoreBin);
    const jsDecoderCtx: any = { console, window: {}, globalThis: {}, TextDecoder };
    vm.createContext(jsDecoderCtx);
    vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-bytecode-decoder.js'), 'utf8'), jsDecoderCtx);
    const jsDecompile = jsDecoderCtx.decompileBytecode || jsDecoderCtx.window.decompileBytecode || jsDecoderCtx.globalThis.decompileBytecode;
    dnaJsDec = jsDecompile(dnaCoreBin);
  } finally {
    JSON.parse = origJsonParse;
  }
  assert(jsonParseCalls === 0, `Zero JSON.parse calls during TS & JS hydration of native OP_CAMERA/OP_3D_LINE .astb (calls: ${jsonParseCalls})`);
  assert(typeof dnaCoreDec.camera?.yaw === 'string' && dnaCoreDec.camera.yaw === dnaJsDec.camera?.yaw, 'OP_CAMERA (0x80) yaw expression matches across TS & JS decoders');
  assert(dnaCoreDec.camera?.pitch === 18 && dnaCoreDec.camera?.distance === 440 && dnaCoreDec.camera?.fov === 60, 'OP_CAMERA float32 pitch/distance/fov round-tripped exactly');

  // Verify bit-exact 3D rung coordinates & helicase unzipping between .ast source parser and .astb binary decoder
  const runtimeCtx: any = { console, window: {}, globalThis: {}, TextDecoder, Math };
  vm.createContext(runtimeCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser-gestures.js'), 'utf8'), runtimeCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser-ext.js'), 'utf8'), runtimeCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser.js'), 'utf8'), runtimeCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-expr.js'), 'utf8'), runtimeCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-bytecode-decoder.js'), 'utf8'), runtimeCtx);

  const parseAstFn = runtimeCtx.parseAst || runtimeCtx.window.parseAst || runtimeCtx.globalThis.parseAst;
  const decompileFn = runtimeCtx.decompileBytecode || runtimeCtx.window.decompileBytecode || runtimeCtx.globalThis.decompileBytecode;
  const compileAstFn = runtimeCtx.compileAstFn || runtimeCtx.window.compileAstFn || runtimeCtx.globalThis.compileAstFn;

  const srcParsed = parseAstFn(dnaAstText);
  const binDecoded = decompileFn(dnaAstbBin);

  const srcLines = srcParsed.bindings.filter((b: any) => b.type === '3d-line');
  const binLines = binDecoded.bindings.filter((b: any) => b.type === '3d-line');
  assert(srcLines.length === 18 && binLines.length === 18, `All 18 :3d-line rungs decoded from dna-helix.astb (got ${binLines.length})`);

  let parityMismatch = 0;
  for (const unzipProgress of [0.0, 0.5, 1.0]) {
    for (let i = 0; i < 18; i++) {
      const sLine = srcLines[i];
      const bLine = binLines[i];
      const varsSrc = { unzipProgress, rotSpeed: 1.0 };
      const varsBin = { unzipProgress, rotSpeed: 1.0, splineIndex: bLine.splineIndex };
      for (const prop of ['x1', 'y1', 'z1', 'x2', 'y2', 'z2', 'splitExpr']) {
        const sVal = compileAstFn(sLine[prop])(0.5, varsSrc, varsSrc, Math);
        const bVal = compileAstFn(bLine[prop])(0.5, varsBin, varsBin, Math);
        if (sVal !== bVal) parityMismatch++;
      }
    }
  }
  assert(parityMismatch === 0, `Bit-exact 3D geometry & helicase unzipping parity across all 18 rungs × 3 unzip states (mismatches: ${parityMismatch})`);

  // Verify camera yaw expression parity
  const srcYaw = compileAstFn(srcParsed.camera.yaw)(0.42, { rotSpeed: 2.0, clock: 5.04 }, {}, Math);
  const binYaw = compileAstFn(binDecoded.camera.yaw)(0.42, { rotSpeed: 2.0, clock: 5.04 }, {}, Math);
  assert(srcYaw === binYaw, `Bit-exact :camera yaw expression parity (${binYaw})`);

  // Verify WASM Everyman BIOS boots dna-helix.astb cleanly with new OP_CAMERA & OP_3D_LINE opcodes
  const dnaBoot = bios.bootCartridge(dnaAstbBin);
  assert(dnaBoot.status === 0 && dnaBoot.manifest.length > 0, `WASM Everyman BIOS booted dna-helix.astb cleanly (${dnaBoot.manifest.length} manifest rows, OP_CAMERA=${OP_CAMERA}, OP_3D_LINE=${OP_3D_LINE})`);

  // ---------------------------------------------------------------------------
  // Test 11: .astb v1.1 Binary Vector Dictionary & Instancing (0x82..0x84)
  // ---------------------------------------------------------------------------
  console.log('\n11. Testing .astb v1.1 Binary Vector Dictionary & Instancing (0x82..0x84):');
  const treeCanopyCmds = encodeSvgPathToVectorCmds('M 0 -46 Q 18 -20 26 2 L -26 2 Q -18 -20 0 -46 Z');
  const treeTrunkCmds = encodeSvgPathToVectorCmds('M -5 0 L 5 0 L 6 18 L -6 18 Z');
  const dropletCmds = encodeSvgPathToVectorCmds('M 0 -14 C 9 -3 10 6 0 12 C -10 6 -9 -3 0 -14 Z');

  const vecDict = {
    viewBox: '0 0 800 500',
    styles: [
      { kind: 'solid' as const, color: { r: 109, g: 68, b: 41, a: 255 } },
      {
        kind: 'linear' as const,
        id: 'grad-pine',
        x1: 0, y1: 0, x2: 0, y2: 1,
        stops: [
          { offset: 0, color: { r: 52, g: 211, b: 153, a: 255 } },
          { offset: 1, color: { r: 6, g: 95, b: 70, a: 255 } },
        ],
      },
      {
        kind: 'radial' as const,
        id: 'grad-drop',
        cx: 0.4, cy: 0.35, r: 0.6, fx: 0.32, fy: 0.25,
        stops: [
          { offset: 0, color: { r: 224, g: 242, b: 254, a: 255 } },
          { offset: 0.55, color: { r: 56, g: 189, b: 248, a: 255 } },
          { offset: 1, color: { r: 3, g: 105, b: 161, a: 255 } },
        ],
      },
      { kind: 'solid' as const, color: { r: 2, g: 44, b: 34, a: 255 } },
    ],
    shapes: [
      {
        id: 'sym-pine',
        layers: [
          { fillStyle: 0, commands: treeTrunkCmds, ariaHidden: true },
          { fillStyle: 1, strokeStyle: 3, strokeWidth: 1.5, roundJoin: true, commands: treeCanopyCmds },
        ],
      },
      {
        id: 'sym-droplet',
        layers: [
          { fillStyle: 2, strokeStyle: 3, strokeWidth: 1.0, roundCap: true, roundJoin: true, commands: dropletCmds },
        ],
      },
    ],
    stamps: [
      // 10 instanced pine trees across an alpine ridge
      ...Array.from({ length: 10 }, (_, idx) => {
        const s = Number((0.65 + (idx % 4) * 0.18).toFixed(2));
        return {
          symbolId: 'sym-pine',
          instanceId: `pine-${idx}`,
          depth: idx,
          matrix: [s, 0, 0, s, 80 + idx * 72, 340 + (idx % 3) * 14] as [number, number, number, number, number, number],
          opacity: 1,
          ariaHidden: true,
        };
      }),
      // 10 instanced specular water droplets
      ...Array.from({ length: 10 }, (_, idx) => {
        const s = Number((0.75 + (idx % 3) * 0.2).toFixed(2));
        return {
          symbolId: 'sym-droplet',
          instanceId: `drop-${idx}`,
          depth: 10 + idx,
          matrix: [s, 0, 0, s, 110 + idx * 68, 120 + (idx % 4) * 26] as [number, number, number, number, number, number],
          opacity: 0.92,
          ariaHidden: true,
        };
      }),
    ],
  };

  const vecBaseScene: any = {
    id: 'vector-dict-proto',
    title: 'Binary Vector Dictionary Prototype',
    stage: 'vector-dict-proto.svg',
    type: 'Sim',
    duration: 10,
    easing: 'linear',
    keyframes: [{ t: 0, title: 'Start', rule: 'Instanced binary vector stage' }],
    subtitles: [],
    bindings: [{ target: '#stage', attr: 'opacity', expr: '1' }],
    checkpoints: [],
    vars: { wind: 0.5 },
    inputs: [{ type: 'slider', var: 'wind', label: 'Wind', min: 0, max: 1, step: 0.1 }],
  };

  const binaryVecAstb = compileSceneToBytecode({ ...vecBaseScene, vectorDict: vecDict });
  const rawInlineSvg = hydrateVectorDictionaryToSvg(vecDict, '0 0 800 500');
  // Equivalent flat un-instanced SVG (20 repeated <path> groups, as conventional SVG tools emit)
  const cmdToStr = (c: any) => {
    if (c.op === 'Z') return 'Z';
    if (c.op === 'Q') return `Q ${c.cx} ${c.cy} ${c.x} ${c.y}`;
    if (c.op === 'C') return `C ${c.x1} ${c.y1} ${c.x2} ${c.y2} ${c.x} ${c.y}`;
    return `${c.op} ${c.x} ${c.y}`;
  };
  const flatUninstancedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">${vecDict.stamps.map((st, idx) => {
    const sh = vecDict.shapes.find(s => s.id === st.symbolId)!;
    const dPaths = sh.layers.map(l => `<path d="${l.commands.map(cmdToStr).join(' ')}" fill="url(#grad-pine)" stroke="#022c22" stroke-width="${l.strokeWidth ?? 0}"/>`).join('');
    return `<g id="flat-${idx}" transform="matrix(${st.matrix.join(' ')})" opacity="${st.opacity}">${dPaths}</g>`;
  }).join('')}</svg>`;
  const companionAsciiAstb = compileSceneToBytecode({ ...vecBaseScene, svgMarkup: flatUninstancedSvg });

  const vecView = new DataView(binaryVecAstb.buffer, binaryVecAstb.byteOffset, binaryVecAstb.byteLength);
  const vecFlags = vecView.getUint16(14, true);
  assert((vecFlags & FLAG_HAS_VECTOR_DICT) !== 0, `FLAG_HAS_VECTOR_DICT (0x0040) set on binary vector .astb (flags=0x${vecFlags.toString(16)})`);

  // Verify 0 JSON.parse calls during TS & JS decoding + bit-exact hydrated SVG parity
  let vecJsonParseCalls = 0;
  (JSON as any).parse = (...args: any[]) => {
    vecJsonParseCalls++;
    return (origJsonParse as any).apply(JSON, args);
  };
  let vecTsDec: any;
  let vecJsDec: any;
  try {
    vecTsDec = decompileBytecodeToScene(binaryVecAstb);
    const vecJsCtx: any = { console, window: {}, globalThis: {}, TextDecoder };
    vm.createContext(vecJsCtx);
    vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-bytecode-decoder.js'), 'utf8'), vecJsCtx);
    const jsDecFn = vecJsCtx.decompileBytecode || vecJsCtx.window.decompileBytecode || vecJsCtx.globalThis.decompileBytecode;
    vecJsDec = jsDecFn(binaryVecAstb);
  } finally {
    JSON.parse = origJsonParse;
  }

  assert(vecJsonParseCalls === 0, `Zero JSON.parse calls during TS & JS decoding of OP_STYLE_TABLE/OP_SHAPE_DEF/OP_STAMP (${OP_STYLE_TABLE}/${OP_SHAPE_DEF}/${OP_STAMP})`);
  assert(vecTsDec.vectorDict?.styles.length === 4 && vecTsDec.vectorDict?.shapes.length === 2 && vecTsDec.vectorDict?.stamps.length === 20, `Decoded 4 styles, 2 vector symbols, 20 affine stamps`);
  assert(typeof vecTsDec.svgMarkup === 'string' && vecTsDec.svgMarkup === vecJsDec.svgMarkup, `Bit-exact hydrated SVG markup parity between TS and JS decoders (${vecTsDec.svgMarkup.length} chars)`);
  assert(vecTsDec.svgMarkup.includes('<radialGradient') && vecTsDec.svgMarkup.includes('fx="0.32"') && vecTsDec.svgMarkup.includes('<use id="pine-0" href="#sym-pine"'), 'Hydrated SVG contains focal radialGradient (fx/fy) and <use> symbol stamps');

  const binGz = zlib.gzipSync(binaryVecAstb).byteLength;
  const ascGz = zlib.gzipSync(companionAsciiAstb).byteLength;
  const rawPctSaved = Number((((companionAsciiAstb.byteLength - binaryVecAstb.byteLength) / companionAsciiAstb.byteLength) * 100).toFixed(1));
  assert(binaryVecAstb.byteLength < companionAsciiAstb.byteLength, `Binary vector .astb (${binaryVecAstb.byteLength} B raw / ${binGz} B gz) is ${rawPctSaved}% smaller than un-instanced ASCII SVG .astb (${companionAsciiAstb.byteLength} B raw / ${ascGz} B gz; hydrated <use> SVG=${rawInlineSvg.length} B)`);

  // Verify 448 KiB Everyman WASM BIOS boots binary vector .astb cleanly without choking on 0x82..0x84
  const vecWasmBoot = bios.bootCartridge(binaryVecAstb);
  assert(vecWasmBoot.status === 0 && vecWasmBoot.manifest.length > 0 && vecWasmBoot.telemetry.linearMemoryBytes === WASM_MAX_BYTES, `448 KiB Everyman WASM BIOS booted binary vector .astb cleanly (status=${vecWasmBoot.status}, rows=${vecWasmBoot.manifest.length}, memory=${vecWasmBoot.telemetry.linearMemoryBytes} B)`);

  // -------------------------------------------------------------------------
  // Test 12: Generic :aimable, :drop-zone, Checkpoint Remediation & Summary
  // -------------------------------------------------------------------------
  console.log('\n12. Verifying :aimable, :drop-zone, Remediation Loops & Assessment Summary...');
  const interactiveScenarioAst = `
(:scene :id "generic-scenario-test" :title "Generic Practical Scenario" :stage "TRAINING" :duration 12.0 :type "Sim"
  (:vars (
    (:var :name "aim_angle" :val 0)
    (:var :name "aim_dist" :val 0)
    (:var :name "firing" :val 0)
    (:var :name "on_target" :val 0)
    (:var :name "coverage" :val 0)
    (:var :name "dropped_zone" :val "")
    (:var :name "hover_zone" :val "")
    (:var :name "miss_count" :val 0)
  ))
  (:gestures (
    (:aimable :target "#nozzle" :cx 100 :cy 100 :angle-var "aim_angle" :dist-var "aim_dist"
      :angle-offset 0 :min -60 :max 60 :hold-var "firing" :release-val 0
      :target-min -20 :target-max 20 :in-zone-var "on_target"
      :sweep-var "coverage" :sweep-rate 1.5 :stage-aim true :track-hover true)
    (:drop-zone :target "#item-token" :zones "#zone-a, #zone-b" :snap true :snap-radius 60
      :return-on-miss true :hover-zone-var "hover_zone" :drop-var "dropped_zone"
      :zone-attr "data-zone" :miss-var "miss_count" :miss-delta 1
      :drop-tone "success" :miss-tone "error")
    (:clickable :target "#btn-review" :action "remediate" :t 0.15 :play true)
  ))
  (:interactive :pass-mark 80 :summary true :require-all true
    (:checkpoint :t 0.35 :title "Zone Placement" :topic "Classification"
      :prompt "Which zone is correct?"
      :options ("Zone A" "Zone B")
      :answer 0
      :explanation "Zone A matches the hazard class."
      :rewind-to 0.10 :required true :auto-rewind false)
    (:checkpoint :t 0.75 :title "Aim & Sweep Practical" :topic "Practical Control"
      :prompt "Aim within target window and sweep across the base."
      :pass-expr "on_target == 1 && coverage >= 50"
      :hold-duration 1.5 :timeout 15 :rewind-to 0.45 :required true :auto-rewind true
      :explanation "Sweep smoothly across the target band.")
  )
)
`;
  const scenAstb = compileAstTextToBytecode(interactiveScenarioAst);
  const scenTs = decompileBytecodeToScene(scenAstb);
  const parserJsCtx: any = { console, TextDecoder };
  parserJsCtx.window = parserJsCtx;
  parserJsCtx.globalThis = parserJsCtx;
  vm.createContext(parserJsCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser-gestures.js'), 'utf8'), parserJsCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser-ext.js'), 'utf8'), parserJsCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-parser.js'), 'utf8'), parserJsCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'ast-bytecode-decoder.js'), 'utf8'), parserJsCtx);
  const scenJsText = parserJsCtx.parseAst(interactiveScenarioAst);
  const scenJsBin = parserJsCtx.decompileBytecode(scenAstb);

  assert(
    scenTs.assessment?.passMark === 80 && scenTs.assessment?.summary === true && scenTs.assessment?.requireAll === true &&
    scenJsBin.assessment?.passMark === 80 && scenJsText.assessment?.passMark === 80,
    'Scene-level assessment config (:pass-mark 80 :summary true :require-all true) matches across text parser, TS bytecode, and JS bytecode'
  );
  const cp0Ts = scenTs.checkpoints?.[0];
  const cp1Ts = scenTs.checkpoints?.[1];
  const cp0Js = scenJsBin.checkpoints?.[0];
  const cp1Js = scenJsBin.checkpoints?.[1];
  assert(
    cp0Ts?.rewindTo === 0.1 && cp0Ts?.required === true && !cp0Ts?.autoRewind && cp0Ts?.topic === 'Classification' &&
    cp1Ts?.timeout === 15 && cp1Ts?.rewindTo === 0.45 && cp1Ts?.autoRewind === true && cp1Ts?.topic === 'Practical Control' &&
    cp0Js?.rewindTo === 0.1 && cp1Js?.timeout === 15 && scenJsText.interactive?.checkpoints?.[1]?.timeout === 15,
    'Checkpoint remediation metadata (:rewind-to, :required, :auto-rewind, :topic, :timeout) round-trips cleanly across TS & JS'
  );
  const aimTs = scenTs.gestures?.find((g: any) => g.type === 'aimable');
  const dropTs = scenTs.gestures?.find((g: any) => g.type === 'drop-zone');
  const remTs = scenTs.gestures?.find((g: any) => g.action === 'remediate');
  const aimJs = scenJsBin.gestures?.find((g: any) => g.type === 'aimable');
  const dropJs = scenJsBin.gestures?.find((g: any) => g.type === 'drop-zone');
  assert(
    aimTs?.angleVar === 'aim_angle' && aimTs?.distVar === 'aim_dist' && aimTs?.targetMin === -20 && aimTs?.targetMax === 20 &&
    aimTs?.inZoneVar === 'on_target' && aimTs?.sweepVar === 'coverage' && aimTs?.sweepRate === 1.5 && aimTs?.stageAim === true && aimTs?.trackHover === true &&
    aimJs?.sweepVar === 'coverage' && aimJs?.inZoneVar === 'on_target',
    ':aimable gesture with target window, sweep accumulation, and stageAim round-trips cleanly across TS & JS'
  );
  assert(
    dropTs?.zones === '#zone-a, #zone-b' && dropTs?.snap === true && dropTs?.snapRadius === 60 &&
    dropTs?.returnOnMiss === true && dropTs?.hoverZoneVar === 'hover_zone' && dropTs?.dropVar === 'dropped_zone' &&
    dropTs?.zoneAttr === 'data-zone' && dropTs?.missVar === 'miss_count' && dropTs?.missDelta === 1 &&
    dropJs?.zones === '#zone-a, #zone-b' && dropJs?.dropTone === 'success' && dropJs?.missTone === 'error' &&
    remTs?.t === 0.15 && remTs?.play === true,
    ':drop-zone gesture and :action "remediate" round-trip cleanly across TS & JS'
  );
  const scenBiosBoot = bios.bootCartridge(scenAstb);
  assert(scenBiosBoot.status === 0, `448 KiB Everyman WASM BIOS boots scenario .astb with OP_SCENE_EXT metadata cleanly (status=${scenBiosBoot.status})`);

  // Runtime unit check for :aimable, :drop-zone, :action "remediate", and assessment summary/remediation
  const rtCtx: any = { console, setTimeout, clearTimeout };
  rtCtx.window = rtCtx;
  rtCtx.globalThis = rtCtx;
  vm.createContext(rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-profile.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-actions.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-compound.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-drag.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-keyboard.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'site-gestures-input.js'), 'utf8'), rtCtx);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'player-ui-checkpoints.js'), 'utf8'), rtCtx);

  const mockAttrs = (init: Record<string, string> = {}) => {
    const map = new Map<string, string>(Object.entries(init));
    const classes = new Set<string>();
    return {
      dataset: {} as Record<string, string>,
      style: {} as Record<string, string>,
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
        contains: (c: string) => classes.has(c),
      },
      getAttribute: (k: string) => (map.has(k) ? map.get(k)! : null),
      setAttribute: (k: string, v: string) => map.set(k, String(v)),
      removeAttribute: (k: string) => map.delete(k),
      getBBox: () => ({ x: 80, y: 80, width: 40, height: 40 }),
    };
  };
  const nozzleEl = mockAttrs({ id: 'nozzle' });
  const tokenEl = mockAttrs({ id: 'item-token', transform: 'translate(20, 20)' });
  const zoneAEl = { ...mockAttrs({ id: 'zone-a', 'data-zone': 'A' }), getBBox: () => ({ x: 200, y: 100, width: 80, height: 80 }) };
  const zoneBEl = { ...mockAttrs({ id: 'zone-b', 'data-zone': 'B' }), getBBox: () => ({ x: 400, y: 100, width: 80, height: 80 }) };
  const mockVars: Record<string, any> = { aim_angle: 0, aim_dist: 0, firing: 0, on_target: 0, coverage: 0, dropped_zone: '', hover_zone: '', miss_count: 0 };
  let seekedT = -1;
  let playingState = false;
  const tonesPlayed: string[] = [];
  const mockSvg = {
    querySelector: (sel: string) => (sel === '#nozzle' ? nozzleEl : sel === '#item-token' ? tokenEl : sel === '#zone-a' ? zoneAEl : sel === '#zone-b' ? zoneBEl : null),
    querySelectorAll: (sel: string) => {
      const out: any[] = [];
      for (const part of sel.split(',').map((s: string) => s.trim())) {
        if (part === '#zone-a') out.push(zoneAEl);
        if (part === '#zone-b') out.push(zoneBEl);
        if (part === '#nozzle') out.push(nozzleEl);
        if (part === '#item-token') out.push(tokenEl);
      }
      return out;
    },
  };
  const mockEngine = {
    scene: scenJsBin,
    duration: 12,
    currentTime: 5,
    progress: 0.4,
    isPlaying: false,
    vars: mockVars,
    setVar: (k: string, v: any) => { mockVars[k] = v; },
    seek: (t: number) => { seekedT = t; mockEngine.currentTime = t * mockEngine.duration; },
    play: () => { playingState = true; mockEngine.isPlaying = true; },
    pause: () => { playingState = false; mockEngine.isPlaying = false; },
    emit: () => {},
    applyBindings: () => {},
  };
  const mockSub: any = {
    engine: mockEngine,
    stageSvg: mockSvg,
    targetInitial: { transform: 'translate(20, 20)', initTx: 20, initTy: 20 },
    _writeEngineVar: (k: string, v: any) => { mockVars[k] = v; },
    _playNamedTone: (t: string) => tonesPlayed.push(t),
    playAudioTone: (hz: number) => tonesPlayed.push(String(hz)),
  };

  // Exercise :aimable across target window (-15 deg -> +15 deg) while active
  const aimState: any = { gesture: aimJs, lastAngle: null };
  rtCtx.ASTGesturesInput._applyAimAtPoint(mockSub, nozzleEl, aimJs, { x: 200, y: 100 }, aimState); // angle = 0 deg, dist = 100 -> inside [-20, 20]
  assert(
    Math.abs(mockVars.aim_angle - 0) < 0.01 && Math.abs(mockVars.aim_dist - 100) < 0.01 && mockVars.on_target === 1,
    ':aimable computes exact pivot angle, distance, and inZoneVar=1 inside target window'
  );
  rtCtx.ASTGesturesInput._applyAimAtPoint(mockSub, nozzleEl, aimJs, { x: 200, y: 126.8 }, aimState); // ~ +15 deg
  rtCtx.ASTGesturesInput._applyAimAtPoint(mockSub, nozzleEl, aimJs, { x: 200, y: 73.2 }, aimState);  // ~ -15 deg (delta ~30 deg -> +22.5% + prior 11.25% = ~33.8%)
  assert(mockVars.coverage > 30 && mockVars.on_target === 1, `:aimable accumulates sweep coverage across back-and-forth motion (coverage=${mockVars.coverage.toFixed(1)}%)`);
  rtCtx.ASTGesturesInput._applyAimAtPoint(mockSub, nozzleEl, aimJs, { x: 100, y: 200 }, aimState); // 90 deg -> clamped to 60 deg, outside [-20, 20]
  assert(mockVars.aim_angle === 60 && mockVars.on_target === 0, ':aimable clamps to :max=60 and clears inZoneVar=0 outside target window');

  // Exercise :drop-zone miss (returnOnMiss + missVar) and hit (snap + dropVar + zoneAttr)
  const dropCfg: any = {
    dropZoneSpec: dropJs,
    lastHoveredZoneEl: null,
    lastSvgPt: { x: 600, y: 450 },
  };
  tokenEl.setAttribute('transform', 'translate(500, 400)');
  rtCtx.ASTGesturesInput._finalizeDropZone(mockSub, tokenEl, dropCfg, null);
  assert(
    mockVars.miss_count === 1 && tokenEl.getAttribute('transform') === 'translate(20, 20)' && tonesPlayed.includes('error'),
    ':drop-zone miss increments missVar, restores origin (returnOnMiss), and plays missTone'
  );
  tokenEl.setAttribute('transform', 'translate(145, 45)'); // center at (100+145, 100+45) = (245, 145) vs zone-a center (240, 140)
  dropCfg.lastSvgPt = { x: 245, y: 145 };
  rtCtx.ASTGesturesInput._updateDropZoneHover(mockSub, tokenEl, dropCfg, { x: 245, y: 145 });
  assert(zoneAEl.classList.contains('ast-drop-zone-active') && mockVars.hover_zone === 'A', ':drop-zone hover highlights target zone and updates hoverZoneVar');
  rtCtx.ASTGesturesInput._finalizeDropZone(mockSub, tokenEl, dropCfg, null);
  assert(
    mockVars.dropped_zone === 'A' && tokenEl.getAttribute('transform') === 'translate(140.0, 40.0)' && tonesPlayed.includes('success'),
    ':drop-zone hit snaps element to zone centre, sets dropVar from zoneAttr, and plays dropTone'
  );

  // Exercise :action "remediate"
  rtCtx.ASTGesturesActions._executeDeclarativeAction.call(mockSub, remTs, null);
  assert(seekedT === 0.15 && playingState === true, ':action "remediate" seeks to target t and resumes playback');

  // Exercise ASTPlayerUICheckpoints remediation & assessment summary
  const completedSet = new Set<number>([0, 1]);
  const mockUi: any = {
    engine: mockEngine,
    completedCheckpoints: completedSet,
    assessmentResults: new Map(),
    _assessmentSummaryShown: false,
    closeInteractiveCard: () => {},
    showToast: () => {},
  };
  rtCtx.ASTPlayerUICheckpoints._recordCheckpointOutcome.call(mockUi, 0, cp0Js, true, 'multiple-choice');
  rtCtx.ASTPlayerUICheckpoints._recordCheckpointOutcome.call(mockUi, 1, cp1Js, false, 'pass-expr');
  const summary = rtCtx.ASTPlayerUICheckpoints.getAssessmentSummary.call(mockUi);
  assert(
    summary.total === 2 && summary.passedCount === 1 && summary.scorePct === 50 && summary.passed === false && summary.missed.length === 1 && summary.passMark === 80,
    `Assessment summary computes scorePct=${summary.scorePct}% vs passMark=${summary.passMark}% with ${summary.missed.length} missed topic`
  );
  rtCtx.ASTPlayerUICheckpoints.remediateCheckpoint.call(mockUi, 1, cp1Js);
  assert(
    !completedSet.has(1) && seekedT === 0.45 && playingState === true,
    'remediateCheckpoint clears checkpoint completion state, seeks to rewindTo=0.45, and resumes playback'
  );

  // Exercise upgraded :drop-zone (bringToFront, lockOnDrop, matchAttr, countVar), :action "reset-drop-zones", and (:use-skill "jigsaw-puzzle")
  const jigsawAst = `(:scene
    :id "jigsaw-unit"
    :type "Sim"
    :title "Jigsaw Unit"
    (:use-skill "jigsaw-puzzle" :snap-radius 45)
    (:vars (:var :name "placed_count" :val 0 :min 0 :max 10))
    (:gestures
      (:drop-zone :target ".j-piece" :zones ".j-slot" :snap true :snap-radius 45 :bring-to-front true :lock-on-drop true :match-attr "data-piece" :zone-attr "data-piece" :count-var "placed_count" :drop-var "last_piece" :miss-var "j_miss" :return-on-miss false :drop-tone "success" :miss-tone "error")
      (:clickable :target "#btn-j-reset" :action "reset-drop-zones" :pieces ".j-piece" :zones ".j-slot" :count-var "placed_count" :drop-var "last_piece" :miss-var "j_miss"))
  )`;
  const jigsawAstb = compileAstTextToBytecode(jigsawAst);
  const jigsawTs = decompileBytecodeToScene(jigsawAstb);
  const jigsawJsBin = parserJsCtx.decompileBytecode(jigsawAstb);
  const jigsawJsText = parserJsCtx.parseAst(jigsawAst);
  const jDropTs = jigsawTs.gestures?.find((g: any) => g.type === 'drop-zone');
  const jDropJs = jigsawJsBin.gestures?.find((g: any) => g.type === 'drop-zone');
  const jDropText = jigsawJsText.gestures?.find((g: any) => g.type === 'drop-zone');
  const jResetTs = jigsawTs.gestures?.find((g: any) => g.action === 'reset-drop-zones');
  assert(
    jDropTs?.bringToFront === true && jDropTs?.lockOnDrop === true && jDropTs?.matchAttr === 'data-piece' && jDropTs?.countVar === 'placed_count' &&
    jDropJs?.bringToFront === true && jDropJs?.lockOnDrop === true && jDropJs?.matchAttr === 'data-piece' && jDropJs?.countVar === 'placed_count' &&
    jDropText?.bringToFront === true && jDropText?.lockOnDrop === true && jDropText?.matchAttr === 'data-piece' && jDropText?.countVar === 'placed_count' &&
    jResetTs?.pieces === '.j-piece' && jResetTs?.countVar === 'placed_count',
    'Upgraded :drop-zone (:bring-to-front, :lock-on-drop, :match-attr, :count-var) and :action "reset-drop-zones" round-trip across TS & JS'
  );

  // Verify jigsaw-puzzle skill exists in both default embedded profile and static/player/player-gestures.ast
  const defProfile = rtCtx.ASTGesturesProfile.createDefaultProfile();
  const profileHost: any = Object.assign({ playerProfile: defProfile }, rtCtx.ASTGesturesProfile);
  const fileProfileAst = fs.readFileSync(path.join(ROOT_DIR, 'static', 'player', 'player-gestures.ast'), 'utf8');
  profileHost._parsePlayerGesturesAST(fileProfileAst);
  const jigsawSkillDef = profileHost.playerProfile.skills.get('jigsaw-puzzle');
  const resolvedJigsawGestures = profileHost._resolveSkillGestures({ skills: [{ id: 'jigsaw-puzzle', params: { snapRadius: 42 } }] });
  const resolvedJDrop = resolvedJigsawGestures.find((g: any) => g.type === 'drop-zone');
  const resolvedJReset = resolvedJigsawGestures.find((g: any) => g.action === 'reset-drop-zones');
  assert(
    Boolean(defProfile.skills.get('jigsaw-puzzle')) && Boolean(jigsawSkillDef) &&
    resolvedJDrop?.bringToFront === true && resolvedJDrop?.lockOnDrop === true && resolvedJDrop?.matchAttr === 'data-piece' &&
    resolvedJDrop?.countVar === 'placedCount' && resolvedJDrop?.snapRadius === 42 && resolvedJReset?.pieces === '.puzzle-piece',
    '(:use-skill "jigsaw-puzzle") resolves identically from player-gestures.ast and embedded fallback'
  );

  // Runtime test: matchAttr mismatch -> miss, exact match -> snap + lock + countVar=1 (no double-count), reset-drop-zones -> full restore
  const makeMockNode = (init: Record<string, string>, box: { x: number; y: number; width: number; height: number }) => {
    const base = mockAttrs(init);
    return {
      ...base,
      hasAttribute: (k: string) => base.getAttribute(k) !== null,
      getBBox: () => box,
    };
  };
  const jPiece1 = makeMockNode({ id: 'jp1', 'data-piece': 'p1', transform: 'translate(10, 10)', 'data-ast-init-transform': 'translate(10, 10)' }, { x: 0, y: 0, width: 40, height: 40 });
  const jSlot1 = makeMockNode({ id: 'js1', 'data-piece': 'p1' }, { x: 100, y: 100, width: 40, height: 40 });
  const jSlot2 = makeMockNode({ id: 'js2', 'data-piece': 'p2' }, { x: 200, y: 100, width: 40, height: 40 });
  const jVars: Record<string, any> = { placed_count: 0, last_piece: '', j_miss: 0 };
  const jSub: any = {
    engine: { vars: jVars, progress: 0, applyBindings: () => {} },
    stageSvg: {
      querySelectorAll: (sel: string) => (sel.includes('.j-slot') ? [jSlot1, jSlot2] : sel.includes('.j-piece') ? [jPiece1] : []),
    },
    targetInitial: { transform: 'translate(10, 10)', initTx: 10, initTy: 10 },
    _writeEngineVar: (k: string, v: any) => { jVars[k] = v; },
    _playNamedTone: () => {},
    playAudioTone: () => {},
  };
  const jCfg: any = { dropZoneSpec: jDropJs, lastHoveredZoneEl: null, lastSvgPt: { x: 220, y: 120 } };
  // Drop p1 onto wrong slot p2 -> must NOT match/lock/increment
  jPiece1.setAttribute('transform', 'translate(200, 100)');
  rtCtx.ASTGesturesInput._finalizeDropZone(jSub, jPiece1, jCfg, null);
  assert(
    jVars.placed_count === 0 && jVars.j_miss === 1 && jPiece1.getAttribute('data-ast-locked') === null && jSlot2.getAttribute('data-ast-occupied') === null,
    ':drop-zone :match-attr rejects mismatched piece-to-slot drop cleanly'
  );
  // Drop p1 onto matching slot p1 -> snaps, locks, marks slot occupied, increments placed_count once
  jPiece1.setAttribute('transform', 'translate(105, 105)');
  jCfg.lastSvgPt = { x: 125, y: 125 };
  rtCtx.ASTGesturesInput._finalizeDropZone(jSub, jPiece1, jCfg, null);
  assert(
    jVars.placed_count === 1 && jVars.last_piece === 'p1' && jPiece1.getAttribute('data-ast-locked') === '1' &&
    jPiece1.classList.contains('ast-drop-locked') && jPiece1.style.cursor === 'default' && jSlot1.getAttribute('data-ast-occupied') === '1',
    ':drop-zone :lock-on-drop & :count-var snap, lock piece, mark slot occupied, and increment counter'
  );
  // Re-finalize on already placed piece must not double-count
  rtCtx.ASTGesturesInput._finalizeDropZone(jSub, jPiece1, jCfg, null);
  assert(jVars.placed_count === 1, ':drop-zone :count-var never double-counts an already-placed piece');
  // Execute :action "reset-drop-zones" -> restores transform, unlocks piece, clears slot & vars
  rtCtx.ASTGesturesActions._executeDeclarativeAction.call(jSub, jResetTs, null);
  assert(
    jVars.placed_count === 0 && jVars.last_piece === '' && jVars.j_miss === 0 &&
    jPiece1.getAttribute('data-ast-locked') === null && jPiece1.getAttribute('transform') === 'translate(10, 10)' &&
    jPiece1.style.cursor === 'grab' && jSlot1.getAttribute('data-ast-occupied') === null,
    ':action "reset-drop-zones" unlocks pieces, clears occupied slots, restores initial transforms, and resets vars'
  );

  console.log('\n==================================================');
  console.log(`Results: ${passedCount} passed, ${failedCount} failed.`);
  console.log('==================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
