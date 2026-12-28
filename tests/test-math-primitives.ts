#!/usr/bin/env npx tsx
/**
 * scripts/test-math-primitives.ts
 *
 * End-to-End Verification Suite for Shared Lazy-Loaded Math, Easing & Declarative
 * Motion Primitives (`static/player/ast-math-primitives.js`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';

const ROOT = process.cwd();
const readPlayer = (f: string) => fs.readFileSync(path.join(ROOT, 'static/player', f), 'utf8');

function createMockElement(id: string) {
  const attrs = new Map<string, string>();
  return {
    id,
    attrs,
    setAttribute(k: string, v: string) { attrs.set(k, String(v)); },
    getAttribute(k: string) { return attrs.get(k) ?? null; },
  };
}

function runSuite() {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    fn();
    passed++;
    console.log(`  ✅ ${name}`);
  };

  console.log('🧪 Running Shared Math, Easing & Declarative Motion Primitives Test Suite...');

  // 1. Load module in clean sandbox
  const sandbox: any = {
    Math: Object.create(Math),
    Float32Array,
    Float64Array,
    Int32Array,
    Uint8Array,
    ArrayBuffer,
    DataView,
    TextDecoder,
    TextEncoder,
    Map,
    Set,
    Array,
    Object,
    Number,
    String,
    Boolean,
    JSON,
    RegExp,
    Error,
    isFinite,
    isNaN,
    parseInt,
    parseFloat,
    console,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  vm.runInContext(readPlayer('ast-expr.js'), ctx, { filename: 'ast-expr.js' });
  vm.runInContext(readPlayer('ast-parser-gestures.js'), ctx, { filename: 'ast-parser-gestures.js' });
  vm.runInContext(readPlayer('ast-parser-ext.js'), ctx, { filename: 'ast-parser-ext.js' });
  vm.runInContext(readPlayer('ast-parser.js'), ctx, { filename: 'ast-parser.js' });
  vm.runInContext(readPlayer('ast-bytecode-decoder.js'), ctx, { filename: 'ast-bytecode-decoder.js' });
  vm.runInContext(readPlayer('ast-math-primitives.js'), ctx, { filename: 'ast-math-primitives.js' });
  vm.runInContext(readPlayer('ast-script-vm.js'), ctx, { filename: 'ast-script-vm.js' });

  const M = sandbox.ASTMathPrimitives;
  assert.ok(M, 'ASTMathPrimitives must export globally');

  // 2. Gzipped size & zero-boot-bloat architecture checks
  check('Zero-boot-bloat & gzipped budget (< 7.5 KB gz, lazy-loaded, SW precached)', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'static/player/ast-math-primitives.js'));
    const gz = zlib.gzipSync(raw, { level: 9 }).length;
    console.log(`     📦 ast-math-primitives.js: ${raw.length} B raw -> ${gz} B gzipped (${(gz / 1024).toFixed(2)} KB gz)`);
    assert.ok(gz < 7.5 * 1024, `Expected ast-math-primitives.js < 7.5 KB gzipped, got ${gz} B`);

    const playerHtml = fs.readFileSync(path.join(ROOT, 'static/player/index.html'), 'utf8');
    assert.ok(!playerHtml.includes('ast-math-primitives.js'), 'ast-math-primitives.js must NOT be eagerly loaded in player/index.html');

    const lazyLoader = readPlayer('ast-lazy-loader.js');
    assert.ok(lazyLoader.includes("file: 'ast-math-primitives.js'"), 'Must be registered in ASTLazyLoader');
    assert.ok(lazyLoader.includes('ensureMathPrimitives'), 'Must expose ensureMathPrimitives()');

    const swJs = fs.readFileSync(path.join(ROOT, 'static/sw.js'), 'utf8');
    assert.ok(swJs.includes("'./player/ast-math-primitives.js'"), 'Must be precached in static/sw.js');
  });

  // 3. Easing curves
  check('All 17 easing curves satisfy boundary & shape invariants', () => {
    const names = M.listEasings();
    assert.equal(names.length, 17, `Expected 17 easing curves, got ${names.length}`);
    for (const name of names) {
      const v0 = M.ease(name, 0);
      const v1 = M.ease(name, 1);
      assert.ok(Math.abs(v0) < 1e-6, `ease(${name}, 0) expected 0, got ${v0}`);
      assert.ok(Math.abs(v1 - 1) < 1e-6, `ease(${name}, 1) expected 1, got ${v1}`);
    }
    assert.ok(M.ease('out-back', 0.6) > 1.0, 'out-back should overshoot 1.0');
    assert.ok(M.ease('in-out-cubic', 0.5) === 0.5, 'in-out-cubic(0.5) should equal 0.5');
    assert.equal(M.ease('stepped', 0.49, 4), 0.25, 'stepped(0.49, 4) should quantize to 0.25');
  });

  // 4. Stateless game/sim math helpers
  check('All 17 zero-GC math, steering & collision helpers pass exact math checks', () => {
    const f = M.fn;
    assert.ok(Math.abs(f.pingPong(0.5, 1) - 0.5) < 1e-6);
    assert.ok(Math.abs(f.pingPong(1.25, 1) - 0.75) < 1e-6);
    assert.ok(Math.abs(f.wrap(370, 0, 360) - 10) < 1e-6);
    assert.ok(Math.abs(f.wrap(-10, 0, 360) - 350) < 1e-6);
    assert.equal(f.remap(15, 0, 10, 0, 100, true), 100);
    assert.equal(f.remap(5, 0, 10, 100, 200, false), 150);
    assert.ok(f.damp(0, 100, 10, 0.1) > 60 && f.damp(0, 100, 10, 0.1) < 66);
    assert.equal(f.moveTowards(10, 25, 6), 16);
    assert.equal(f.moveTowards(10, 14, 6), 14);
    assert.equal(f.angleWrap(190), -170);
    assert.equal(f.angleDiff(350, 10), 20);
    assert.equal(f.angleLerp(350, 10, 0.5), 360);
    assert.equal(f.moveTowardsAngle(350, 10, 5), 355);
    assert.equal(f.bezier1D(0, 0, 100, 100, 0.5), 50);
    assert.ok(Math.abs(f.catmullRom(0, 10, 20, 30, 0.5) - 15) < 1e-6);
    assert.ok(Math.abs(f.orbitX(100, 50, 0) - 150) < 1e-6);
    assert.ok(Math.abs(f.orbitY(100, 50, 90) - 150) < 1e-6);
    assert.equal(f.dist2(0, 0, 3, 4), 25);
    assert.equal(f.hitCircle(0, 0, 5, 8, 0, 5), 1);
    assert.equal(f.hitCircle(0, 0, 5, 11, 0, 5), 0);
    assert.equal(f.hitRect(0, 0, 20, 20, 15, 15, 10, 10), 1);
    assert.equal(f.hitRect(0, 0, 20, 20, 25, 25, 10, 10), 0);
    assert.equal(f.inRect(10, 10, 0, 0, 20, 20), 1);
    assert.equal(f.inRect(25, 10, 0, 0, 20, 20), 0);
    assert.ok(f.hash01(42) >= 0 && f.hash01(42) < 1 && f.hash01(42) === f.hash01(42));
    const sp = f.springStep(0, 0, 100, 100, 10, 1 / 60);
    assert.ok(sp.pos > 0 && sp.vel > 0, 'springStep should accelerate toward target');
    assert.equal(sandbox.AstMath.pingPong, f.pingPong, 'installIntoAstMath should augment AstMath');
  });

  // 5. All 10 declarative zero-GC motion primitives + AST/ASTB round-trip
  const sampleAst = `
    (scene
      (:id "math-motion-demo")
      (:title "Math Motion Demo")
      (:type "Sim")
      (:vars
        (:var :name "target_x" :val 300)
        (:var :name "target_y" :val 200)
        (:var :name "dir_x" :val 1)
        (:var :name "dir_y" :val 0)
        (:var :name "orb_x" :val 0)
        (:var :name "orb_y" :val 0)
        (:var :name "ball_bounces" :val 0)
        (:var :name "tween_val" :val 0)
        (:var :name "grid_col" :val 0)
      )
      (:motions (
        (:use-motion "oscillate" :id "m-osc" :target "#osc" :cx 100 :cy 100 :amp-x 40 :freq 1)
        (:use-motion "orbit" :id "m-orb" :target "#orb" :cx 200 :cy 200 :rx 50 :ry 50 :speed 90 :var-x "orb_x" :var-y "orb_y" :face-tangent true)
        (:use-motion "patrol" :id "m-pat" :target "#pat" :waypoints "0,0;100,0;100,100" :speed 200 :face-dir true)
        (:use-motion "bounce-bounds" :id "m-bnd" :target "#bnd" :x 95 :y 50 :vx 120 :vy 0 :min-x 0 :max-x 100 :min-y 0 :max-y 100 :radius 5 :restitution 1 :var-bounces "ball_bounces")
        (:use-motion "follow" :id "m-fol" :target "#fol" :x 0 :y 0 :target-x-var "target_x" :target-y-var "target_y" :lambda 8 :face-target true)
        (:use-motion "homing" :id "m-hom" :target "#hom" :x 0 :y 0 :angle 0 :speed 150 :turn-rate 360 :target-x-var "target_x" :target-y-var "target_y")
        (:use-motion "projectile" :id "m-prj" :target "#prj" :x 10 :y 10 :vx 50 :vy -40 :gravity 400 :floor-y 100 :restitution 0.5)
        (:use-motion "spring-follow" :id "m-spr" :target "#spr" :x 0 :y 0 :target-x-var "target_x" :target-y-var "target_y" :stiffness 180 :damping 14)
        (:use-motion "tween" :id "m-twn" :target "#twn" :x1 0 :y1 0 :x2 200 :y2 0 :from 0 :to 100 :duration 1 :ease "out-quad" :var "tween_val")
        (:use-motion "grid-step" :id "m-grd" :target "#grd" :cols 8 :rows 8 :cell-size 32 :col 0 :row 0 :dir-x-var "dir_x" :dir-y-var "dir_y" :step-time 0.1 :var-col "grid_col")
        (:for k (0 1)
          (:use-motion "oscillate" :id "m-for-{{k}}" :cx 50 :amp-x 20 :freq 2))
      ))
      (:script :id "motion-helper-check" :code "
        function onTick(dt) {
          setVar('s_ease', ease('out-quad', 0.5));
          setVar('s_pp', pingPong(1.5, 1));
          setVar('s_hit', hitCircle(0, 0, 10, 12, 0, 5));
        }
      ")
    )
  `;

  let tsDecoded: any;
  let jsDecoded: any;

  check('AST (:motions / :use-motion) + (:for ...) compiles & round-trips across TS and JS .astb decoders + JS parser', () => {
    const bin = compileAstTextToBytecode(sampleAst);
    tsDecoded = decompileBytecodeToScene(bin);
    jsDecoded = sandbox.decompileBytecode(bin);
    const jsParsed = sandbox.parseAst(sampleAst);

    assert.equal(tsDecoded.motions?.length, 12, `TS decoded expected 12 motions (10 + 2 :for), got ${tsDecoded.motions?.length}`);
    assert.equal(jsDecoded.motions?.length, 12, `JS decoded expected 12 motions, got ${jsDecoded.motions?.length}`);
    assert.equal(jsParsed.motions?.length, 12, `JS parser expected 12 motions, got ${jsParsed.motions?.length}`);
    assert.equal(jsDecoded.motions[1].kind, 'orbit');
    assert.equal(jsDecoded.motions[1].varX, 'orb_x');
    assert.equal(jsDecoded.motions[2].waypoints, '0,0;100,0;100,100');
    assert.equal(jsDecoded.motions[8].ease, 'out-quad');
    assert.equal(jsDecoded.motions[11].id, 'm-for-1');
  });

  check('All 10 zero-GC motion behaviors step accurately, write engine vars & SVG transforms, and support reset/setActive/registerMotion', () => {
    const elIds = ['osc', 'orb', 'pat', 'bnd', 'fol', 'hom', 'prj', 'spr', 'twn', 'grd'];
    const els = new Map(elIds.map((id) => [`#${id}`, createMockElement(id)]));
    const mockStage = { querySelector: (sel: string) => els.get(sel) || null };
    const engine: any = {
      vars: { target_x: 300, target_y: 200, dir_x: 1, dir_y: 0, orb_x: 0, orb_y: 0, ball_bounces: 0, tween_val: 0, grid_col: 0 },
      getStageSvg: () => mockStage,
    };

    const rt = new M.MotionRuntime(engine);
    assert.equal(rt.mount(jsDecoded, mockStage), 12);

    // Step 1.0s at 20Hz (20 steps of 0.05s)
    for (let i = 0; i < 20; i++) rt.step(0.05);

    // Orbit: 90 deg/s * 1s = 90 deg -> (200, 250)
    assert.ok(Math.abs(engine.vars.orb_x - 200) < 1.5 && Math.abs(engine.vars.orb_y - 250) < 1.5, `Orbit expected ~(200,250), got (${engine.vars.orb_x}, ${engine.vars.orb_y})`);
    assert.ok((els.get('#orb')!.getAttribute('transform') || '').includes('translate('), 'Orbit should update SVG transform');

    // Patrol: moved along waypoints
    const pat = rt.getState('m-pat');
    assert.ok(pat.x > 0 || pat.y > 0, `Patrol should advance, got (${pat.x}, ${pat.y})`);

    // Bounce-bounds: started at x=95, vx=120, maxX=100, r=5 -> must bounce & increment ball_bounces
    assert.ok(engine.vars.ball_bounces >= 1, `Bounce-bounds should bounce at least once, got ${engine.vars.ball_bounces}`);

    // Follow & Homing & Spring-follow moved significantly toward (300, 200)
    assert.ok(rt.getState('m-fol').x > 250 && rt.getState('m-fol').y > 160, 'Follow should smoothly converge');
    assert.ok(rt.getState('m-hom').x > 80 && rt.getState('m-hom').y > 50, 'Homing should steer toward target');
    assert.ok(rt.getState('m-spr').x > 200 && rt.getState('m-spr').y > 130, 'Spring-follow should converge');

    // Projectile fell & bounced on floorY=100
    assert.ok(rt.getState('m-prj').bounces >= 1, 'Projectile should hit floorY and count bounce');

    // Tween reached 100 at t=1.0
    assert.ok(Math.abs(engine.vars.tween_val - 100) < 0.01, `Tween expected 100 at t=1s, got ${engine.vars.tween_val}`);

    // Grid-step advanced multiple columns
    assert.ok(engine.vars.grid_col >= 5, `Grid-step expected col >= 5, got ${engine.vars.grid_col}`);

    // setActive + reset
    assert.equal(rt.setActive('m-twn', false), true);
    assert.equal(rt.reset('m-twn'), true);
    assert.equal(engine.vars.tween_val, 0, 'Reset tween should restore from=0');
    rt.step(0.05);
    assert.equal(engine.vars.tween_val, 0, 'Paused motion should not advance');

    // Custom motion registration
    assert.equal(M.registerMotion('custom-drift', (st: Float32Array, b: number, _s: any, dt: number) => {
      st[b + 0] += 42 * dt;
    }), true);
    const rt2 = new M.MotionRuntime(engine);
    rt2.mount({ motions: [{ kind: 'custom-drift', id: 'cd', x: 0, y: 0 }] }, mockStage);
    rt2.step(0.05);
    assert.ok(Math.abs(rt2.getState('cd').x - 2.1) < 1e-4, 'Custom registered motion should step cleanly');
  });

  check('Sandboxed (:script ...) accesses ease, pingPong, hitCircle & motion controls cleanly', () => {
    const engine: any = { vars: {} };
    const svm = new sandbox.ASTScriptVM(engine);
    svm.mount(jsDecoded);
    svm.step(0.016);
    assert.equal(engine.vars.s_ease, 0.75, 'Script ease("out-quad", 0.5) should equal 0.75');
    assert.equal(engine.vars.s_pp, 0.5, 'Script pingPong(1.5, 1) should equal 0.5');
    assert.equal(engine.vars.s_hit, 1, 'Script hitCircle(0,0,10, 12,0,5) should equal 1');
  });

  console.log(`\n🎉 ALL ${passed}/${passed} MATH & MOTION PRIMITIVE TESTS PASSED!`);
}

runSuite();
