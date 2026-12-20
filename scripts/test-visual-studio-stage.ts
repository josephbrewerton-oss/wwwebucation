// scripts/test-visual-studio-stage.ts
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
} from '../src/utils/astBytecode';

function loadPlayerScript(relPath: string, sandbox: Record<string, any>) {
  const fullPath = path.join(process.cwd(), 'static', 'player', relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  vm.runInNewContext(src, sandbox, { filename: `static/player/${relPath}` });
}

async function main() {
  const stagePath = path.join(process.cwd(), 'static', 'player', 'player-ui-studio-stage.js');
  const stageSrc = fs.readFileSync(stagePath, 'utf8');
  const gzBytes = zlib.gzipSync(Buffer.from(stageSrc, 'utf8'), { level: 9 }).byteLength;
  const gzKb = gzBytes / 1024;
  console.log(`📦 player-ui-studio-stage.js: ${stageSrc.length} B raw, ${gzBytes} B (${gzKb.toFixed(2)} KB) gzipped`);
  assert.ok(gzKb <= 14.0, `Expected player-ui-studio-stage.js <= 14.0 KB gzipped, got ${gzKb.toFixed(2)} KB`);

  // Verify 0 bytes eager boot impact
  const playerHtml = fs.readFileSync(path.join(process.cwd(), 'static', 'player.html'), 'utf8');
  const playerIdxHtml = fs.readFileSync(path.join(process.cwd(), 'static', 'player', 'index.html'), 'utf8');
  assert.ok(!playerHtml.includes('player-ui-studio-stage.js'), 'player.html must NOT eagerly load player-ui-studio-stage.js');
  assert.ok(!playerIdxHtml.includes('player-ui-studio-stage.js'), 'player/index.html must NOT eagerly load player-ui-studio-stage.js');

  // Boot sandbox with parser, primitives, math primitives, and visual studio stage
  const sb: Record<string, any> = { console, Math, Number, String, Array, Object, Set, Map, Float32Array, Int32Array, Uint8Array, RegExp, JSON, Error, Promise };
  sb.window = sb;
  sb.globalThis = sb;
  loadPlayerScript('ast-parser.js', sb);
  loadPlayerScript('ast-primitives.js', sb);
  loadPlayerScript('ast-math-primitives.js', sb);
  loadPlayerScript('player-ui-studio-stage.js', sb);
  loadPlayerScript('player-ui-studio-remix.js', sb);

  const stage = sb.ASTPlayerUIStudioStage;
  assert.ok(stage, 'ASTPlayerUIStudioStage must export cleanly');
  assert.strictEqual(stage.SHAPE_CATALOG.length, 19, 'Must expose all 19 shared vector primitives');
  assert.strictEqual(stage.MOTION_CATALOG.length, 10, 'Must expose all 10 declarative zero-GC motions');
  assert.strictEqual(stage.EASING_NAMES.length, 17, 'Must expose all 17 easing curves');

  // 1. Surgical AST patching preserves comments, strings with parens, :bindings, :script, and :swf-vm sentinels
  const complexAst = `(:scene :id "preserve-test" :title "Preserve (Parens) Test" :stage "STEM" :type "Sim" :duration 10.0
  ; Leading comment with (:shapes fake)
  (:bindings (
    (:target "#hud-txt" :attr "textContent" :expr "'Score: ' + (1 + 2)")
  ))
  (:swf-vm "__LUMINA_SWF_VM_PAYLOAD_128KB_PRESERVED__")
  (:script "state.ticks = (state.ticks || 0) + 1;")
)`;

  const shapeLines = stage.SHAPE_CATALOG.map((s: any, idx: number) =>
    stage.serializeShapeExpr({ ...s.defaults, kind: s.kind, id: `sh-${s.kind}-${idx + 1}`, x: 120 + (idx % 5) * 110, y: 100 + Math.floor(idx / 5) * 90 })
  );
  const motionLines = stage.MOTION_CATALOG.map((m: any, idx: number) => {
    const targetId = `sh-${stage.SHAPE_CATALOG[idx].kind}-${idx + 1}`;
    const spec = stage.buildSmartMotionDefault(m.kind, `#${targetId}`, { x: 200, y: 200, width: 60, height: 60 });
    spec.ease = stage.EASING_NAMES[idx % stage.EASING_NAMES.length];
    return stage.serializeMotionExpr(spec);
  });

  let patched = stage.patchAstSection(complexAst, 'shapes', shapeLines);
  patched = stage.patchAstSection(patched, 'motions', motionLines);

  assert.ok(patched.includes('__LUMINA_SWF_VM_PAYLOAD_128KB_PRESERVED__'), 'Surgical patch must preserve folded :swf-vm sentinel');
  assert.ok(patched.includes('(:target "#hud-txt"'), 'Surgical patch must preserve :bindings');
  assert.ok(patched.includes('state.ticks = (state.ticks || 0) + 1;'), 'Surgical patch must preserve :script');
  assert.ok(patched.includes('; Leading comment with (:shapes fake)'), 'Surgical patch must ignore comments');

  // 2. Round-trip all 19 shapes + all 10 motions through parseAst -> .astb bytecode -> decompile -> MotionRuntime
  const parsed = sb.parseAst(patched);
  assert.strictEqual(parsed.shapes.length, 19, 'parseAst must parse all 19 serialized :use-shape entries');
  assert.strictEqual(parsed.motions.length, 10, 'parseAst must parse all 10 serialized :use-motion entries');

  const cleanForBytecode = patched.replace(/\s*\(:swf-vm "[^"]+"\)/, '');
  const astb = compileAstTextToBytecode(cleanForBytecode, {
    svgMarkup: '<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"></svg>',
  });
  const decoded = decompileBytecodeToScene(astb);
  assert.strictEqual(decoded.shapes?.length, 19, '.astb round-trip must preserve all 19 shapes');
  assert.strictEqual(decoded.motions?.length, 10, '.astb round-trip must preserve all 10 motions');

  // Verify live MotionRuntime ticks cleanly across all 10 serialized motions
  const fakeNodes: Record<string, any> = {};
  for (const s of decoded.shapes || []) {
    const attrs: Record<string, string> = {};
    fakeNodes[`#${s.id}`] = {
      id: s.id,
      setAttribute(k: string, v: string) { attrs[k] = String(v); },
      getAttribute(k: string) { return attrs[k] ?? null; },
      _attrs: attrs,
    };
  }
  const fakeEngine = {
    scene: decoded,
    stageRoot: { querySelector: (sel: string) => fakeNodes[sel] || null },
    vars: {},
  };
  const runtime = new sb.ASTMathPrimitives.MotionRuntime(fakeEngine);
  runtime.mount(decoded, fakeEngine.stageRoot);
  assert.strictEqual(runtime.count, 10, 'MotionRuntime must compile all 10 visual studio motions');
  for (let i = 0; i < 15; i++) runtime.step(1 / 60);
  for (const m of decoded.motions || []) {
    const node = fakeNodes[m.target];
    assert.ok(node && typeof node._attrs.transform === 'string' && node._attrs.transform.includes('translate('), `Motion ${m.kind} must apply live translate transform`);
    assert.ok(!node._attrs.transform.includes('NaN'), `Motion ${m.kind} transform must never contain NaN`);
  }

  // 3. Removing sections cleanly strips only (:shapes) / (:motions)
  const stripped = stage.patchAstSection(stage.patchAstSection(patched, 'shapes', []), 'motions', []);
  assert.ok(!/\n\s*\(:shapes\b/.test(stripped), 'Removing shapes must strip top-level (:shapes ...)');
  assert.ok(!/\n\s*\(:motions\b/.test(stripped), 'Removing motions must strip top-level (:motions ...)');
  assert.ok(stripped.includes('(:target "#hud-txt"'), 'Removing shapes/motions must still preserve :bindings');

  // 4. Undo/Redo 30-step History Stack
  const hist = stage.createHistoryStack(30);
  hist.push({ ast: '(:scene :id "s1")', selectedId: 'a' });
  hist.push({ ast: '(:scene :id "s1")', selectedId: 'a' }); // duplicate no-op
  assert.strictEqual(hist.size(), 1, 'Duplicate AST snapshots must deduplicate');
  hist.push({ ast: '(:scene :id "s2")', selectedId: 'b' });
  hist.push({ ast: '(:scene :id "s3")', selectedId: 'c' });
  assert.strictEqual(hist.canUndo(), true);
  assert.strictEqual(hist.canRedo(), false);
  assert.strictEqual(hist.undo().ast, '(:scene :id "s2")');
  assert.strictEqual(hist.canRedo(), true);
  hist.push({ ast: '(:scene :id "s4")', selectedId: 'd' });
  assert.strictEqual(hist.canRedo(), false, 'Pushing after undo must truncate redo branch');
  assert.strictEqual(hist.undo().selectedId, 'b');
  assert.strictEqual(hist.redo().selectedId, 'd');

  // 5. Primitive- & Motion-Aware Offline Nano Co-Pilot
  const baseScene = '(:scene :id "nano-stage" :title "Nano Stage" :stage "STEM" :type "Sim" :duration 10.0)';
  const kitRes = stage.runPrimitiveAwareDeterministicRemix({ requestId: 'r1', prompt: 'Add a glowing sun and orbiting planet', currentAst: baseScene });
  assert.ok(kitRes && kitRes.mode === 'patch_ast' && kitRes.nextAst.includes(':use-shape "planet"') && kitRes.nextAst.includes(':use-motion "orbit"'), 'Nano kit prompt must emit :use-shape + :use-motion');
  const kitDecoded = decompileBytecodeToScene(compileAstTextToBytecode(kitRes.nextAst, { svgMarkup: '<svg viewBox="0 0 800 480"></svg>' }));
  assert.strictEqual(kitDecoded.shapes?.length, 2);
  assert.strictEqual(kitDecoded.motions?.length, 1);

  const shapeAndMotionRes = stage.runPrimitiveAwareDeterministicRemix({
    requestId: 'r2',
    prompt: 'Add a beaker and make it oscillate smoothly with outBounce',
    currentAst: baseScene,
  });
  assert.ok(shapeAndMotionRes && shapeAndMotionRes.nextAst.includes(':use-shape "beaker"') && shapeAndMotionRes.nextAst.includes(':use-motion "oscillate"') && shapeAndMotionRes.nextAst.includes(':ease "outBounce"'), 'Nano prompt must compose shape + motion + easing');

  const bounceRes = stage.runPrimitiveAwareDeterministicRemix({
    requestId: 'r3',
    prompt: 'Bounce this inside bounds',
    selectedSvgId: 'beaker-1',
    currentAst: shapeAndMotionRes.nextAst,
  });
  assert.ok(bounceRes && bounceRes.nextAst.includes(':use-motion "bounce-bounds"') && bounceRes.nextAst.includes(':target "#beaker-1"'), 'Nano prompt must attach bounce-bounds to selected shape');

  // 6. Verify /studio host bridge wiring
  const studioTs = fs.readFileSync(path.join(process.cwd(), 'src', 'pages', 'studio.ts'), 'utf8');
  assert.ok(studioTs.includes('SET_VISUAL_STAGE_MODE') && studioTs.includes('STUDIO_STAGE_SYNC'), '/studio must wire bidirectional Visual Stage postMessage bridge');

  console.log('✅ All Visual Lumina Stage & Motion Studio checks passed!');
}

main().catch((err) => {
  console.error('❌ Visual Studio Stage test failed:', err);
  process.exit(1);
});
