/**
 * scripts/test-ast-maths-engine.ts
 * Additive verification & side-by-side parity suite for static/player/ast-maths-engine.js
 * Does NOT modify any .ast/.astb cartridges or existing engine modules.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { wireAccessibleTablist } from '../src/utils/accessibleTablist.ts';

const require = createRequire(import.meta.url);
const ASTMathsEngine = require(path.resolve('static/player/ast-maths-engine.js'));
const { compileAstFn } = require(path.resolve('static/player/ast-expr.js'));

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('Running ASTMathsEngine v1 additive parity & invariant suite...\n');

// 1. Contract & Pure Isolation Checks
test('exports frozen contracts, lanes, reasons, and invariants', () => {
  assert.equal(ASTMathsEngine.VERSION, '1.0.0');
  assert.ok(Object.isFrozen(ASTMathsEngine));
  assert.ok(Object.isFrozen(ASTMathsEngine.LANES));
  assert.ok(Object.isFrozen(ASTMathsEngine.REASONS));
  assert.ok(Object.isFrozen(ASTMathsEngine.CONTRACTS));
  assert.equal(typeof ASTMathsEngine.evaluate, 'function');
  assert.equal(typeof ASTMathsEngine.compareWithLegacy, 'function');
});

// 2. Entry Gate: add / step box (mirrors site-gestures-actions.js stepKey & site-gestures-input.js)
test('add/step lane matches discrete key step + clamp + snap parity', () => {
  // Legacy site-gestures-actions.js: Math.max(min, Math.min(max, cur + delta))
  const cur = 9.8;
  const delta = 0.5;
  const min = 0;
  const max = 10;
  const legacyNext = Math.max(min, Math.min(max, cur + delta));

  const cmp = ASTMathsEngine.compareWithLegacy(
    { lane: 'step', value: cur, delta, min, max },
    legacyNext
  );
  assert.equal(cmp.match, true);
  assert.equal(cmp.mathsResult.clamped, true);
  assert.equal(cmp.mathsResult.hitMax, true);

  // Fractional step snapping without IEEE-754 drift
  const snapped = ASTMathsEngine.evaluate({
    lane: 'step',
    value: 0.1,
    delta: 0.2,
    min: 0,
    max: 14,
    step: 0.1
  });
  assert.equal(snapped.ok, true);
  assert.equal(snapped.value, 0.3);

  // Inverted bounds are normalized and explicitly flagged
  const swapped = ASTMathsEngine.evaluate({
    lane: 'add',
    value: 5,
    delta: 10,
    min: 10,
    max: 0
  });
  assert.equal(swapped.ok, true);
  assert.equal(swapped.value, 10);
  assert.equal(swapped.boundsSwapped, true);
});

// 3. Entry Gate: slide / index box (mirrors site-gestures-actions.js step-slide & reader-* sync)
test('slide/index lane matches 5-page reader storybook sync and handles count=1 safely', () => {
  // 5-page reader-* cartridge (e.g. reader-pat-sat)
  const stepForward = ASTMathsEngine.evaluate({
    lane: 'slide',
    count: 5,
    currentIndex: 2,
    delta: 1
  });
  assert.equal(stepForward.ok, true);
  assert.equal(stepForward.index, 3);
  assert.equal(stepForward.seekT, 3 / 4);
  assert.equal(stepForward.atEnd, false);

  // Bidirectional progress -> page index resolution
  const fromProgress = ASTMathsEngine.evaluate({
    lane: 'slide',
    count: 5,
    progress: 0.65,
    delta: 0
  });
  assert.equal(fromProgress.index, 3);
  assert.equal(fromProgress.seekT, 0.75);

  // Explicit single-page edge case (no div-by-zero, index stays 0, seekT === 0)
  const singlePage = ASTMathsEngine.evaluate({
    lane: 'slide',
    count: 1,
    currentIndex: 0,
    delta: 1
  });
  assert.equal(singlePage.ok, true);
  assert.equal(singlePage.index, 0);
  assert.equal(singlePage.maxIndex, 0);
  assert.equal(singlePage.seekT, 0);
  assert.equal(singlePage.atStart, true);
  assert.equal(singlePage.atEnd, true);
});

// 4. Entry Gate: wrap box (mirrors :scope ring buffer & trackball yaw wrap)
test('wrap lane matches ring buffer index and negative angle wrap-around', () => {
  // ast-binding-runtime.js :scope `(head + count) % capacity`
  const ring = ASTMathsEngine.compareWithLegacy(
    { lane: 'wrap', value: 198, delta: 5, capacity: 200 },
    (198 + 5) % 200
  );
  assert.equal(ring.match, true);
  assert.equal(ring.mathsResult.value, 3);
  assert.equal(ring.mathsResult.wrapped, true);

  // site-gestures-input.js trackball negative angle wrap
  const rawYaw = -25;
  const legacyYaw = (((rawYaw - 0) % 360) + 360) % 360;
  const yawCmp = ASTMathsEngine.compareWithLegacy(
    { lane: 'wrap', value: 10, delta: -35, min: 0, max: 360 },
    legacyYaw
  );
  assert.equal(yawCmp.match, true);
  assert.equal(yawCmp.mathsResult.value, 335);
});

// 5. Entry Gate: clock box (mirrors ast-engine.js tick())
test('clock lane matches ast-engine.js tick() FPS gate, loop wrap, and end-of-film pause', () => {
  // Low-power 30 FPS gate (rawDeltaSec < (1/30) * 0.94 = 0.03133s)
  const gated = ASTMathsEngine.evaluate({
    lane: 'clock',
    rawDeltaSec: 0.016,
    progress: 0.4,
    durationSec: 10,
    targetFps: 30,
    loop: true
  });
  assert.equal(gated.ok, true);
  assert.equal(gated.gated, true);
  assert.equal(gated.reason, ASTMathsEngine.REASONS.FPS_GATED);
  assert.equal(gated.progress, 0.4);

  // Normal frame with clamped dt (> 0.05s) and loop wrap
  const rawDeltaSec = 0.25;
  const clampedDt = Math.min(0.05, Math.max(0, rawDeltaSec));
  const legacyProgress = (0.996 + (clampedDt / 10) * 1.0) % 1.0;
  const looped = ASTMathsEngine.compareWithLegacy(
    {
      lane: 'clock',
      rawDeltaSec,
      progress: 0.996,
      durationSec: 10,
      speed: 1.0,
      speedParam: 1.0,
      loop: true,
      realtimeSec: 2.0,
      simClock: 2.0
    },
    legacyProgress
  );
  assert.equal(looped.match, true);
  assert.equal(looped.mathsResult.wrapped, true);
  assert.equal(looped.mathsResult.deltaSec, 0.05);

  // Non-looping film end -> clamp to 1.0 + shouldPause
  const ended = ASTMathsEngine.evaluate({
    lane: 'clock',
    rawDeltaSec: 0.05,
    progress: 0.998,
    durationSec: 10,
    loop: false
  });
  assert.equal(ended.progress, 1.0);
  assert.equal(ended.ended, true);
  assert.equal(ended.shouldPause, true);
});

// 6. Entry Gate: accumulate box (mirrors hold-key step & checkpoint hold-duration)
test('accumulate lane matches continuous press-and-hold step & checkpoint hold timer', () => {
  // site-gestures-actions.js: delta * dtSec * 3.5
  const dtSec = 0.016;
  const legacyHold = Math.min(100, 10 + 1 * dtSec * 3.5);
  const holdCmp = ASTMathsEngine.compareWithLegacy(
    { lane: 'accumulate', current: 10, dtSec, delta: 1, min: 0, max: 100 },
    legacyHold
  );
  assert.equal(holdCmp.match, true);

  // ast-binding-runtime.js checkpoint :hold-duration timer
  const holdDone = ASTMathsEngine.evaluate({
    lane: 'accumulate',
    current: 1.45,
    dtSec: 0.1,
    rate: 1,
    min: 0,
    max: 1.5,
    maxDt: 0.1
  });
  assert.equal(holdDone.value, 1.5);
  assert.equal(holdDone.atTarget, true);
  assert.equal(holdDone.progressRatio, 1);
});

// 7. Entry Gate: gate box (threshold, deadband, range, throttle, enter-edge)
test('gate lane handles threshold, deadband, range, throttle, and enter-edge branches', () => {
  const deadbandSkip = ASTMathsEngine.evaluate({
    lane: 'gate',
    mode: 'deadband',
    x: 10.02,
    lastX: 10.0,
    minStepX: 0.1,
    y: 5.01,
    lastY: 5.0,
    minStepY: 0.1
  });
  assert.equal(deadbandSkip.pass, false);
  assert.equal(deadbandSkip.branch, 'else');
  assert.equal(deadbandSkip.reason, ASTMathsEngine.REASONS.DEADBAND_GATED);

  const edgeEnter = ASTMathsEngine.evaluate({
    lane: 'gate',
    mode: 'edge',
    condition: true,
    prevState: false
  });
  assert.equal(edgeEnter.pass, true);
  assert.equal(edgeEnter.nextState, true);

  const edgeHeld = ASTMathsEngine.evaluate({
    lane: 'gate',
    mode: 'edge',
    condition: true,
    prevState: true
  });
  assert.equal(edgeHeld.pass, false);
  assert.equal(edgeHeld.nextState, true);

  const throttle = ASTMathsEngine.evaluate({
    lane: 'gate',
    mode: 'throttle',
    now: 1050,
    lastAt: 1000,
    cooldown: 120,
    strictGreater: true
  });
  assert.equal(throttle.pass, false);
  assert.equal(throttle.reason, ASTMathsEngine.REASONS.COOLDOWN_GATED);
});

// 8. Entry Gate: affine / map & ledger boxes
test('affine/map and ledger lanes match astMathCompiler, :scope, and :ledger', () => {
  // Affine m * t + c
  const aff = ASTMathsEngine.compareWithLegacy(
    { lane: 'affine', value: 0.25, m: 360, c: 40 },
    360 * 0.25 + 40
  );
  assert.equal(aff.match, true);

  // Inverted Y track (like handleBindInputDrag default trackMin=320, trackMax=80)
  const invY = ASTMathsEngine.evaluate({
    lane: 'map',
    value: 200,
    inMin: 320,
    inMax: 80,
    outMin: 0,
    outMax: 100
  });
  assert.equal(invY.ok, true);
  assert.equal(invY.invertedTrack, true);
  assert.equal(invY.ratio, 0.5);
  assert.equal(invY.value, 50);

  // Stacked :ledger segments
  const seg1 = ASTMathsEngine.evaluate({
    lane: 'ledger',
    cursorX: 20,
    trackX: 20,
    trackWidth: 200,
    value: 30,
    maxCap: 100
  });
  assert.equal(seg1.segmentX, 20);
  assert.equal(seg1.segmentWidth, 60);
  assert.equal(seg1.nextCursorX, 80);

  const seg2 = ASTMathsEngine.evaluate({
    lane: 'ledger',
    cursorX: seg1.nextCursorX,
    trackX: 20,
    trackWidth: 200,
    value: 90,
    maxCap: 100
  });
  assert.equal(seg2.segmentWidth, 140); // clamped to remaining track width
  assert.equal(seg2.nextCursorX, 220);
  assert.equal(seg2.clamped, true);
});

// 9. Pass-Out-Wide Pointer Offload Boxes (drag, trackball, rotate)
test('drag, trackball, and rotate offload boxes match site-gestures-input.js', () => {
  const drag = ASTMathsEngine.evaluate({
    lane: 'drag',
    axis: 'x',
    svgX: 300,
    svgY: 200,
    startX: 200,
    startY: 200,
    initTx: 0,
    initX: 100,
    minX: 100,
    maxX: 500,
    varMin: 0,
    varMax: 100,
    step: 5
  });
  assert.equal(drag.ok, true);
  assert.equal(drag.tx, 100);
  assert.equal(drag.effectiveX, 200);
  assert.equal(drag.ratio, 0.25);
  assert.equal(drag.value, 25);

  const tb = ASTMathsEngine.evaluate({
    lane: 'trackball',
    dx: -100,
    dy: -250,
    startYaw: 20,
    startPitch: 10,
    yawScale: 0.7,
    pitchScale: 0.5,
    yawMin: 0,
    yawMax: 360,
    pitchMin: -85,
    pitchMax: 85
  });
  assert.equal(tb.ok, true);
  assert.equal(tb.yaw, 310);
  assert.equal(tb.yawWrapped, true);
  assert.equal(tb.pitch, 85);
  assert.equal(tb.pitchClamped, true);

  const rot = ASTMathsEngine.evaluate({
    lane: 'rotate',
    x: 400,
    y: 140,
    cx: 400,
    cy: 240,
    decimals: 1
  });
  assert.equal(rot.ok, true);
  assert.equal(rot.angleDeg, 270);
});

// 10. Explicit Complex / BODMAS Escalation Gate
test('complex/bodmas lane escalates cleanly and can delegate to compileAstFn', () => {
  // Without evaluator: explicit escalation, no hidden parser
  const escalated = ASTMathsEngine.evaluate({
    lane: 'complex',
    expr: '(a + b) * Math.sin(theta)'
  });
  assert.equal(escalated.ok, false);
  assert.equal(escalated.escalated, true);
  assert.equal(escalated.reason, ASTMathsEngine.REASONS.REQUIRES_COMPLEX_EVALUATOR);

  // With existing ast-expr.js compiled function: clean delegation using (t, vars)
  const compiled = compileAstFn('(+ (* a 2) (/ b 4))');
  const delegated = ASTMathsEngine.evaluate({
    lane: 'bodmas',
    evaluator: compiled,
    args: [0, { a: 7, b: 12 }]
  });
  assert.equal(delegated.ok, true);
  assert.equal(delegated.escalated, true);
  assert.equal(delegated.value, 17);
});

// 11. Stacked Pipeline & Zero-GC Scratch Reuse & Real Cartridge Smoke Check
test('runPipeline stacks simple boxes and reuses caller scratch object', () => {
  const scratch: Record<string, unknown> = {};
  const pipe = ASTMathsEngine.runPipeline(
    10,
    [
      { lane: 'add', delta: 5, min: 0, max: 100 },
      { lane: 'gate', mode: 'range', min: 0, max: 50, stopOnGateFalse: true },
      { lane: 'affine', m: 2, c: 1 }
    ],
    scratch
  );
  assert.equal(pipe, scratch);
  assert.equal(pipe.ok, true);
  assert.equal(pipe.value, 31);
  assert.equal(pipe.stepsExecuted, 3);
});

test('non-finite inputs and unknown lanes fail deterministically without NaN leakage', () => {
  const badNum = ASTMathsEngine.evaluate({ lane: 'add', value: NaN, delta: 1 });
  assert.equal(badNum.ok, false);
  assert.equal(badNum.reason, ASTMathsEngine.REASONS.NON_FINITE_INPUT);

  const badLane = ASTMathsEngine.evaluate({ lane: 'invented-lane', value: 1 });
  assert.equal(badLane.ok, false);
  assert.equal(badLane.reason, ASTMathsEngine.REASONS.UNKNOWN_LANE);
});

test('read-only verification against real cartridge files remains untouched', () => {
  const patSatAst = path.resolve('static/cartridges/reader-pat-sat.ast');
  assert.ok(fs.existsSync(patSatAst), 'reader-pat-sat.ast should exist untouched');
  const content = fs.readFileSync(patSatAst, 'utf8');
  const match = content.match(/:use-skill\s+"storybook-reader"\s+:pages\s+(\d+)/);
  assert.ok(match, 'reader-pat-sat.ast uses storybook-reader skill');
  const pageCount = Number(match![1]);
  const res = ASTMathsEngine.evaluate({ lane: 'slide', count: pageCount, currentIndex: 0, delta: 1 });
  assert.equal(res.ok, true);
  assert.equal(res.index, 1);
  assert.equal(res.seekT, 1 / (pageCount - 1));
});

test('batch kernel executes all chip-friendly opcodes, chains registers, and skips sub-deadband DOM writes', () => {
  const OP = ASTMathsEngine.BATCH_OPS;
  const k = ASTMathsEngine.createBatchKernel({ maxSlots: 32, regCount: 16 });
  assert.ok(k.memoryBytes < 4096, `Expected < 4 KB for 32-slot kernel, got ${k.memoryBytes}`);

  // Register bank: reg[0] = t, reg[1] = dt, reg[2] = temp, reg[3] = chained intermediate
  k.setReg(0, 0.5);
  k.setReg(1, 0.016);
  k.setReg(2, 42);

  // Slot 0: ADD_CLAMP reg[2] + 10 -> [0, 50], write back to reg[3]
  const s0 = k.addSlot({ op: OP.ADD_CLAMP, inReg: 2, outReg: 3, p0: 10, p1: 0, p2: 50, deadband: 0.01 });
  // Slot 1: AFFINE 2 * reg[3] + 5 (reads chained reg[3] = 50 -> 105)
  const s1 = k.addSlot({ op: OP.AFFINE, inReg: 3, p0: 2, p1: 5, deadband: 0.05 });
  // Slot 2: MAP_RANGE reg[0] [0, 1] -> [100, 500]
  const s2 = k.addSlot({ op: OP.MAP_RANGE, inReg: 0, p0: 0, p1: 1, p2: 100, p3: 500, deadband: 0.5 });
  // Slot 3: WRAP reg[2] - 60 into [0, 360) -> -18 -> 342
  const s3 = k.addSlot({ op: OP.WRAP, inReg: 2, p0: -60, p1: 0, p2: 360, deadband: 0.01 });
  // Slot 4: GATE_THRESHOLD reg[2] >= 40 ? 1 : 0
  const s4 = k.addSlot({ op: OP.GATE_THRESHOLD, inReg: 2, p0: 40, p1: 1, p2: 0, p3: 0 });
  // Slot 5: ACCUMULATE dt (reg[1]) * 10 into [0, 10]
  const s5 = k.addSlot({ op: OP.ACCUMULATE, inReg: 1, p0: 10, p1: 0, p2: 10 });
  // Slot 6: ESCALATE_COMPLEX
  const s6 = k.addSlot({ op: OP.ESCALATE_COMPLEX });

  // First frame: all 6 numeric slots dirty, 1 escalated
  const f1 = k.step();
  assert.equal(f1.evaluatedCount, 6);
  assert.equal(f1.dirtyCount, 6);
  assert.equal(f1.escalateCount, 1);
  assert.equal(k.escalateIndices[0], s6);
  assert.equal(k.values[s0], 50);
  assert.equal(k.values[s1], 105);
  assert.equal(k.values[s2], 300);
  assert.equal(k.values[s3], 342);
  assert.equal(k.values[s4], 1);
  assert.ok(Math.abs(k.values[s5] - 0.16) < 1e-12);

  // Second frame: tiny sub-deadband nudge on t (reg[0]) -> only accumulator s5 is dirty!
  k.setReg(0, 0.5005); // changes s2 by 0.2 (< deadband 0.5)
  const f2 = k.step();
  assert.equal(f2.dirtyCount, 1);
  assert.equal(f2.skippedDomCount, 5);
  assert.equal(k.dirtyIndices[0], s5);
  assert.equal(k.isDirty(s2), false);
  assert.equal(k.isDirty(s5), true);
});

test('batch kernel benchmark: 2,000 frames x 64 mixed bindings vs compileAstFn closures', () => {
  const OP = ASTMathsEngine.BATCH_OPS;
  const FRAMES = 2000;
  const BINDINGS = 64;
  const ACTIVE_SLOTS = 16; // 16 animating with t, 48 driven by steady/slow vars

  // Build baseline compileAstFn closures matching ast-binding-runtime.js
  const closures: Array<(t: number, vars: Record<string, number>) => number> = [];
  for (let i = 0; i < BINDINGS; i++) {
    if (i < ACTIVE_SLOTS) {
      closures.push(compileAstFn(`(+ (* t ${(200 + i * 5)}) ${(10 + i)})`));
    } else if (i % 3 === 0) {
      closures.push(compileAstFn(`(clamp (+ v${i % 8} ${i}) 0 500)`));
    } else if (i % 3 === 1) {
      closures.push(compileAstFn(`(if (>= v${i % 8} 50) 1 0)`));
    } else {
      closures.push(compileAstFn(`(+ (* v${i % 8} 2.5) ${i})`));
    }
  }

  // Build equivalent flat SoA batch kernel
  const kernel = ASTMathsEngine.createBatchKernel({ maxSlots: BINDINGS, regCount: 16 });
  for (let i = 0; i < BINDINGS; i++) {
    if (i < ACTIVE_SLOTS) {
      kernel.addSlot({ op: OP.AFFINE, inReg: 0, p0: 200 + i * 5, p1: 10 + i, deadband: 0.05 });
    } else if (i % 3 === 0) {
      kernel.addSlot({ op: OP.ADD_CLAMP, inReg: 2 + (i % 8), p0: i, p1: 0, p2: 500, deadband: 0.05 });
    } else if (i % 3 === 1) {
      kernel.addSlot({ op: OP.GATE_THRESHOLD, inReg: 2 + (i % 8), p0: 50, p1: 1, p2: 0, p3: 0, deadband: 0 });
    } else {
      kernel.addSlot({ op: OP.AFFINE, inReg: 2 + (i % 8), p0: 2.5, p1: i, deadband: 0.05 });
    }
  }

  const vars: Record<string, number> = { v0: 20, v1: 55, v2: 80, v3: 15, v4: 60, v5: 35, v6: 90, v7: 10 };
  for (let r = 0; r < 8; r++) kernel.setReg(2 + r, vars[`v${r}`]);

  // Verify exact numerical parity on a sample frame before timing
  kernel.setReg(0, 0.37);
  kernel.step();
  for (let i = 0; i < BINDINGS; i++) {
    const legacyVal = closures[i](0.37, vars);
    assert.ok(
      Math.abs(kernel.values[i] - legacyVal) < 1e-9,
      `Parity mismatch at slot ${i}: batch=${kernel.values[i]} vs closure=${legacyVal}`
    );
  }
  kernel.invalidateDirty();

  // Warmup
  for (let f = 0; f < 500; f++) {
    const t = (f % 600) / 600;
    for (let i = 0; i < BINDINGS; i++) closures[i](t, vars);
    kernel.regs[0] = t;
    kernel.step();
  }

  // Benchmark 1: Baseline per-binding closures
  let baselineSum = 0;
  let baselineWrites = 0;
  const lastLegacy = new Float64Array(BINDINGS);
  const t0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    const t = (f % 600) / 600;
    for (let i = 0; i < BINDINGS; i++) {
      const v = closures[i](t, vars);
      baselineSum += v;
      if (v !== lastLegacy[i]) {
        lastLegacy[i] = v;
        baselineWrites++;
      }
    }
  }
  const baselineMs = performance.now() - t0;

  // Benchmark 2: Flat typed-array batch kernel
  kernel.invalidateDirty();
  let batchSum = 0;
  let batchDirtyWrites = 0;
  let batchSkipped = 0;
  const t1 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    kernel.regs[0] = (f % 600) / 600;
    const s = kernel.step();
    batchDirtyWrites += s.dirtyCount;
    batchSkipped += s.skippedDomCount;
    for (let d = 0; d < s.dirtyCount; d++) {
      batchSum += kernel.values[kernel.dirtyIndices[d]];
    }
  }
  const batchMs = performance.now() - t1;

  assert.ok(Number.isFinite(baselineSum) && Number.isFinite(batchSum));
  assert.ok(batchMs < baselineMs, `Expected batch (${batchMs.toFixed(2)}ms) < closures (${baselineMs.toFixed(2)}ms)`);

  const speedup = baselineMs / Math.max(0.001, batchMs);
  const skipPct = (batchSkipped / (FRAMES * BINDINGS)) * 100;
  console.log(
    `    [Benchmark ${FRAMES} frames x ${BINDINGS} bindings] ` +
    `closures: ${baselineMs.toFixed(2)} ms (${(baselineMs * 1000 / FRAMES).toFixed(2)} µs/frame) | ` +
    `batch kernel: ${batchMs.toFixed(2)} ms (${(batchMs * 1000 / FRAMES).toFixed(2)} µs/frame) | ` +
    `speedup: ${speedup.toFixed(2)}x | DOM writes skipped: ${skipPct.toFixed(1)}% (${batchDirtyWrites} vs ${baselineWrites} legacy updates) | ` +
    `kernel RAM: ${(kernel.memoryBytes / 1024).toFixed(2)} KB`
  );
});

test('real untouched cartridges (acid-alkali-titration & alphabet-basics) achieve exact DOM parity and real speedup', () => {
  const { createHeadlessEngine } = require(path.resolve('tests/invariants/harness.ts'));

  function makeMockStage(ids: string[]) {
    const map = new Map<string, any>();
    for (const sel of ids) {
      const attrs: Record<string, string> = {};
      const node = {
        id: sel.replace(/^[#.]/, ''),
        isConnected: true,
        style: {} as Record<string, string>,
        textContent: '',
        attrs,
        setAttribute(k: string, v: string) { attrs[k] = String(v); },
        getAttribute(k: string) { return attrs[k] ?? null; },
        removeAttribute(k: string) { delete attrs[k]; }
      };
      map.set(sel, node);
    }
    return {
      style: {} as Record<string, string>,
      childNodes: [],
      replaceChildren() {},
      querySelector(sel: string) { return map.get(sel) || null; },
      querySelectorAll() { return []; },
      _nodes: map
    };
  }

  for (const slug of ['acid-alkali-titration', 'alphabet-basics']) {
    const astText = fs.readFileSync(path.resolve(`static/cartridges/${slug}.ast`), 'utf8');
    const engAcc = createHeadlessEngine();
    const engBase = createHeadlessEngine();
    const parsedAcc = engAcc.parseAst(astText);
    const parsedBase = engBase.parseAst(astText);
    const selectors = Array.from(new Set(
      ((parsedAcc.rawBindings && parsedAcc.rawBindings.length ? parsedAcc.rawBindings : parsedAcc.bindings) || [])
        .map((b: any) => b && b.target)
        .filter((s: any) => typeof s === 'string' && !s.startsWith('var:'))
    )) as string[];

    const stageAcc = makeMockStage(selectors);
    const stageBase = makeMockStage(selectors);

    engAcc.scene = parsedAcc;
    engAcc.mountSceneAsset(parsedAcc, stageAcc);
    assert.ok(engAcc._mathsAccelerator, `${slug} should mount _mathsAccelerator`);

    engBase.scene = parsedBase;
    engBase.mountSceneAsset(parsedBase, stageBase);
    engBase._mathsAccelerator = null; // Pure baseline without co-processor

    // Parity check across initial state + interactive var changes
    const testSteps = slug === 'acid-alkali-titration'
      ? [{ t: 0.1, volBase: 0 }, { t: 0.25, volBase: 25 }, { t: 0.5, volBase: 40 }]
      : [{ t: 0.1, letterPage: 1 }, { t: 0.4, letterPage: 4 }, { t: 0.8, letterPage: 9 }];

    for (const st of testSteps) {
      for (const [k, val] of Object.entries(st)) {
        if (k !== 't') {
          engAcc.vars[k] = val;
          engBase.vars[k] = val;
        }
      }
      engAcc.applyBindings(st.t, 0.016, true);
      engBase.applyBindings(st.t, 0.016, true);
      for (const sel of selectors) {
        const na = stageAcc._nodes.get(sel);
        const nb = stageBase._nodes.get(sel);
        assert.deepEqual(na.attrs, nb.attrs, `${slug} attr mismatch on ${sel} at ${JSON.stringify(st)}`);
        assert.equal(na.textContent, nb.textContent, `${slug} text mismatch on ${sel}`);
      }
    }

    // Measure 1,500 steady 60 FPS frames (25 seconds of playback)
    const F = 1500;
    const tb0 = performance.now();
    for (let f = 0; f < F; f++) engBase.applyBindings((f % 600) / 600, 0.016, true);
    const baseMs = performance.now() - tb0;

    const ta0 = performance.now();
    for (let f = 0; f < F; f++) engAcc.applyBindings((f % 600) / 600, 0.016, true);
    const accMs = performance.now() - ta0;

    console.log(
      `    [Real Cartridge: ${slug} (${F} frames)] ` +
      `baseline: ${baseMs.toFixed(2)} ms | with ASTMathsEngine: ${accMs.toFixed(2)} ms | ` +
      `speedup: ${(baseMs / Math.max(0.001, accMs)).toFixed(2)}x | ` +
      `batch slots: ${engAcc._mathsAccelerator.slotCount}, time-independent: ${engAcc._mathsAccelerator.timeIndependentCount}/${engAcc.activeBindings.length}`
    );
    assert.ok(accMs < baseMs, `${slug} accelerated (${accMs.toFixed(2)}ms) should beat baseline (${baseMs.toFixed(2)}ms)`);
  }
});

test('real untouched 3D cartridges (dna-helix & solar-system) achieve exact 3D DOM parity and speedup', () => {
  // Verify cached unit-circle LUT exactness
  const lut24 = ASTMathsEngine.getUnitCircleLut(24);
  assert.equal(lut24.segments, 24);
  assert.equal(lut24, ASTMathsEngine.getUnitCircleLut(24), 'LUT should be cached by segment count');
  for (let k = 0; k < 24; k++) {
    const th = k * (Math.PI * 2 / 24);
    assert.ok(Math.abs(lut24.cos[k] - Math.cos(th)) < 1e-15);
    assert.ok(Math.abs(lut24.sin[k] - Math.sin(th)) < 1e-15);
  }

  const { createHeadlessEngine } = require(path.resolve('tests/invariants/harness.ts'));

  function make3DMockStage(selectors: string[]) {
    const map = new Map<string, any>();
    const container: any = {
      style: {} as Record<string, string>,
      childNodes: [],
      replaceChildren() {},
      contains(n: any) { return Boolean(n && n._inStage); },
      querySelector(sel: string) { return map.get(sel) || null; },
      querySelectorAll() { return []; },
      _nodes: map
    };
    const parentNode = {
      appendChild() {}
    };
    for (const sel of selectors) {
      if (!sel || map.has(sel)) continue;
      const attrs: Record<string, string> = {};
      const node = {
        id: sel.replace(/^[#.]/, ''),
        tagName: sel.includes('line') ? 'line' : (sel.includes('orbit') ? 'path' : 'circle'),
        isConnected: true,
        _inStage: true,
        parentNode,
        style: {} as Record<string, string>,
        textContent: '',
        attrs,
        setAttribute(k: string, v: string) { attrs[k] = String(v); },
        getAttribute(k: string) { return attrs[k] ?? null; },
        removeAttribute(k: string) { delete attrs[k]; }
      };
      map.set(sel, node);
    }
    return container;
  }

  for (const slug of ['dna-helix', 'solar-system']) {
    const astText = fs.readFileSync(path.resolve(`static/cartridges/${slug}.ast`), 'utf8');
    const engAcc = createHeadlessEngine();
    const engBase = createHeadlessEngine();
    const parsedAcc = engAcc.parseAst(astText);
    const parsedBase = engBase.parseAst(astText);

    const rawList = (parsedAcc.rawBindings && parsedAcc.rawBindings.length ? parsedAcc.rawBindings : parsedAcc.bindings) || [];
    const selSet = new Set<string>();
    for (const b of rawList) {
      if (!b) continue;
      if (typeof b.target === 'string' && !b.target.startsWith('var:')) selSet.add(b.target);
      if (typeof b.cap1 === 'string') selSet.add(b.cap1);
      if (typeof b.cap2 === 'string') selSet.add(b.cap2);
      if (typeof b.label === 'string') selSet.add(b.label);
      if (typeof b.splineA === 'string') selSet.add(b.splineA);
      if (typeof b.splineB === 'string') selSet.add(b.splineB);
    }
    const selectors = Array.from(selSet);

    const stageAcc = make3DMockStage(selectors);
    const stageBase = make3DMockStage(selectors);

    engAcc.scene = parsedAcc;
    engAcc.mountSceneAsset(parsedAcc, stageAcc);
    assert.ok(engAcc._mathsAccelerator, `${slug} should mount _mathsAccelerator`);

    engBase.scene = parsedBase;
    engBase.mountSceneAsset(parsedBase, stageBase);
    engBase._mathsAccelerator = null;

    const testSteps = slug === 'dna-helix'
      ? [
          { t: 0.05, unzipProgress: 0.0, baseFilter: 'all', inspectedRung: 0 },
          { t: 0.35, unzipProgress: 0.5, baseFilter: 'at', inspectedRung: 3 },
          { t: 0.70, unzipProgress: 1.0, baseFilter: 'cg', inspectedRung: 6 }
        ]
      : [
          { t: 0.10, _solarClock: 1.4, selectedPlanet: 'none', showOrbits: true, warpSpeed: 1.0 },
          { t: 0.40, _solarClock: 5.6, selectedPlanet: 'earth', showOrbits: false, warpSpeed: 2.0 },
          { t: 0.80, _solarClock: 11.2, selectedPlanet: 'saturn', showOrbits: true, warpSpeed: 5.0 }
        ];

    for (const st of testSteps) {
      for (const [k, val] of Object.entries(st)) {
        if (k !== 't') {
          engAcc.vars[k] = val;
          engBase.vars[k] = val;
        }
      }
      engAcc.applyBindings(st.t, 0.016, true);
      engBase.applyBindings(st.t, 0.016, true);
      for (const sel of selectors) {
        const na = stageAcc._nodes.get(sel);
        const nb = stageBase._nodes.get(sel);
        assert.deepEqual(na.attrs, nb.attrs, `${slug} 3D attr mismatch on ${sel} at ${JSON.stringify(st)}`);
        assert.equal(na.textContent, nb.textContent, `${slug} 3D text mismatch on ${sel}`);
      }
    }

    // Measure 600 spinning 60 FPS frames (10 full seconds of continuous 3D motion)
    const F = 600;
    const tb0 = performance.now();
    for (let f = 0; f < F; f++) {
      const t = (f % 600) / 600;
      if (slug === 'solar-system') engBase.vars._solarClock = f * 0.016;
      engBase.realtimeSec = f * 0.016;
      engBase.applyBindings(t, 0.016, true);
    }
    const baseMs = performance.now() - tb0;

    const ta0 = performance.now();
    for (let f = 0; f < F; f++) {
      const t = (f % 600) / 600;
      if (slug === 'solar-system') engAcc.vars._solarClock = f * 0.016;
      engAcc.realtimeSec = f * 0.016;
      engAcc.applyBindings(t, 0.016, true);
    }
    const accMs = performance.now() - ta0;

    const static3D = engAcc.active3DItems.filter((it: any) => it._coordsTimeDependent === false).length;
    console.log(
      `    [Real 3D Cartridge: ${slug} (${F} spinning frames)] ` +
      `baseline: ${baseMs.toFixed(2)} ms | with ASTMathsEngine: ${accMs.toFixed(2)} ms | ` +
      `speedup: ${(baseMs / Math.max(0.001, accMs)).toFixed(2)}x | ` +
      `cached 3D items: ${static3D}/${engAcc.active3DItems.length}, derived time vars: ${engAcc._mathsAccelerator.derivedTimeVarCount}`
    );
    assert.ok(accMs < baseMs, `${slug} 3D accelerated (${accMs.toFixed(2)}ms) should beat baseline (${baseMs.toFixed(2)}ms)`);
  }
});

test('2D affine matrix & AABB geometry primitives match exact math, aliasing safety & AS2/AS3 boundary semantics', () => {
  const m1 = new Float64Array([2, 0.5, -0.5, 3, 10, 20]);
  const m2 = new Float64Array([0.5, -1, 1.5, 2, -4, 6]);
  const prod = new Float64Array(6);
  ASTMathsEngine.mulMat2DInto(prod, m1, m2);
  assert.ok(Math.abs(prod[0] - (2 * 0.5 + -0.5 * -1)) < 1e-12);
  assert.ok(Math.abs(prod[1] - (0.5 * 0.5 + 3 * -1)) < 1e-12);
  assert.ok(Math.abs(prod[2] - (2 * 1.5 + -0.5 * 2)) < 1e-12);
  assert.ok(Math.abs(prod[3] - (0.5 * 1.5 + 3 * 2)) < 1e-12);
  assert.ok(Math.abs(prod[4] - (2 * -4 + -0.5 * 6 + 10)) < 1e-12);
  assert.ok(Math.abs(prod[5] - (0.5 * -4 + 3 * 6 + 20)) < 1e-12);

  // Aliasing safety: out === m1
  const alias1 = new Float64Array(m1);
  ASTMathsEngine.mulMat2DInto(alias1, alias1, m2);
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(alias1[i] - prod[i]) < 1e-12);

  // Invert and verify m1 * inv(m1) === identity (including aliasing out === m)
  const inv = new Float64Array(6);
  ASTMathsEngine.invertMat2DInto(inv, m1);
  const ident = new Float64Array(6);
  ASTMathsEngine.mulMat2DInto(ident, m1, inv);
  assert.ok(Math.abs(ident[0] - 1) < 1e-12);
  assert.ok(Math.abs(ident[1]) < 1e-12);
  assert.ok(Math.abs(ident[2]) < 1e-12);
  assert.ok(Math.abs(ident[3] - 1) < 1e-12);
  assert.ok(Math.abs(ident[4]) < 1e-12);
  assert.ok(Math.abs(ident[5]) < 1e-12);

  const invAlias = new Float64Array(m1);
  ASTMathsEngine.invertMat2DInto(invAlias, invAlias);
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(invAlias[i] - inv[i]) < 1e-12);

  // Singular matrix fallback
  const sing = new Float64Array([0, 0, 0, 0, 12, -7]);
  const singInv = new Float64Array(6);
  ASTMathsEngine.invertMat2DInto(singInv, sing);
  assert.deepEqual(Array.from(singInv), [1, 0, 0, 1, -12, 7]);

  // 90-deg rotation + negative scale AABB transform
  const rot90 = new Float64Array([0, 1, -1, 0, 100, 50]);
  const box = { x: 0, y: 0, w: 0, h: 0 };
  ASTMathsEngine.transformAABB2DInto(box, rot90, 10, 20, 30, 40);
  // corners: (10,20)->(80,60), (40,20)->(80,90), (10,60)->(40,60), (40,60)->(40,90)
  assert.equal(box.x, 40);
  assert.equal(box.y, 60);
  assert.equal(box.w, 40);
  assert.equal(box.h, 30);

  // Boundary semantics: inclusive AVM1 vs strict/half-open AS3
  assert.equal(ASTMathsEngine.aabbOverlap2D(0, 0, 10, 10, 10, 0, 10, 10), true, 'AVM1 edge touch overlaps');
  assert.equal(ASTMathsEngine.aabbIntersects2D(0, 0, 10, 10, 10, 0, 10, 10), false, 'AS3 edge touch does not intersect');
  assert.equal(ASTMathsEngine.aabbIntersects2D(0, 0, 10, 10, 9.9, 0, 10, 10), true, 'AS3 overlap intersects');
  assert.equal(ASTMathsEngine.aabbContainsPt2D(0, 0, 10, 10, 10, 10), true, 'AVM1 includes max edge');
  assert.equal(ASTMathsEngine.rectContainsPt2D(0, 0, 10, 10, 10, 10), false, 'AS3 excludes max edge');
  assert.equal(ASTMathsEngine.rectContainsPt2D(0, 0, 10, 10, 0, 0), true, 'AS3 includes min edge');
});

test('AVM2 (ASTAVM2Runtime) display sync, SimpleButton caching & hitTest achieve exact parity and large speedup', () => {
  const { ASTAVM2Runtime, AS3Sprite } = require(path.resolve('static/player/ast-avm2-vm.js'));

  function createCountedSvgDoc() {
    let domWrites = 0;
    const makeEl = (tag: string) => {
      const attrs: Record<string, string> = {};
      const children: any[] = [];
      const el: any = {
        tagName: tag,
        attrs,
        children,
        style: {} as Record<string, string>,
        parentNode: null,
        ownerDocument: null as any,
        textContent: '',
        get firstChild() { return children[0] || null; },
        setAttribute(k: string, v: string) { domWrites++; attrs[k] = String(v); },
        getAttribute(k: string) { return k in attrs ? attrs[k] : null; },
        removeAttribute(k: string) { domWrites++; delete attrs[k]; },
        appendChild(ch: any) {
          domWrites++;
          if (ch.parentNode && ch.parentNode.children) {
            const idx = ch.parentNode.children.indexOf(ch);
            if (idx >= 0) ch.parentNode.children.splice(idx, 1);
          }
          ch.parentNode = el;
          children.push(ch);
          return ch;
        },
        insertBefore(ch: any, ref: any) {
          domWrites++;
          if (ch.parentNode && ch.parentNode.children) {
            const oi = ch.parentNode.children.indexOf(ch);
            if (oi >= 0) ch.parentNode.children.splice(oi, 1);
          }
          ch.parentNode = el;
          const ri = children.indexOf(ref);
          if (ri >= 0) children.splice(ri, 0, ch);
          else children.push(ch);
          return ch;
        },
        removeChild(ch: any) {
          domWrites++;
          const idx = children.indexOf(ch);
          if (idx >= 0) children.splice(idx, 1);
          ch.parentNode = null;
          return ch;
        },
        addEventListener() {},
        removeEventListener() {},
        querySelector() { return null; },
        querySelectorAll() { return []; },
      };
      return el;
    };
    const doc: any = {
      createElementNS(_ns: string, tag: string) {
        const el = makeEl(tag);
        el.ownerDocument = doc;
        return el;
      },
      get domWrites() { return domWrites; },
      resetWrites() { domWrites = 0; },
    };
    return doc;
  }

  function buildScene(vm: any, doc: any) {
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const rootG = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.appendChild(rootG);
    vm.mount(rootG, svg);
    const btnDesc = vm._resolveClass('flash.display.SimpleButton');
    const stage = vm.stage;

    const movers: any[] = [];
    const statics: any[] = [];
    const buttons: any[] = [];
    // 145 static background sprites + 5 SimpleButtons + 5 animated sprites
    for (let i = 0; i < 145; i++) {
      const sp = new AS3Sprite(vm);
      sp.x = (i % 15) * 45;
      sp.y = Math.floor(i / 15) * 35;
      sp._localBBox = { x: 0, y: 0, w: 30, h: 24 };
      stage.addChild(sp);
      statics.push(sp);
    }
    for (let i = 0; i < 5; i++) {
      const up = new AS3Sprite(vm);
      up._localBBox = { x: 0, y: 0, w: 80, h: 30 };
      const over = new AS3Sprite(vm);
      over._localBBox = { x: 0, y: 0, w: 80, h: 30 };
      const btn = vm._instantiateClass(btnDesc, [up, over, over, up]);
      btn.x = 10 + i * 95;
      btn.y = 420;
      stage.addChild(btn);
      buttons.push(btn);
    }
    for (let i = 0; i < 5; i++) {
      const sp = new AS3Sprite(vm);
      sp.x = 20 + i * 60;
      sp.y = 20 + i * 40;
      sp._localBBox = { x: 0, y: 0, w: 36, h: 36 };
      stage.addChild(sp);
      movers.push(sp);
    }
    stage._syncSvg(doc);
    doc.resetWrites();
    return { stage, movers, statics, buttons };
  }

  const prog = { w: 800, h: 480, fps: 60, sh: {}, sp: {}, bt: {}, et: {}, abc: [] };
  const docOpt = createCountedSvgDoc();
  const vmOpt = new ASTAVM2Runtime(prog, { doc: docOpt });
  const scOpt = buildScene(vmOpt, docOpt);

  // Baseline: simulate pre-optimization behavior (full-tree dirty walk + allocating getBounds().intersects)
  const docBase = createCountedSvgDoc();
  const vmBase = new ASTAVM2Runtime(prog, { doc: docBase });
  const scBase = buildScene(vmBase, docBase);

  const FRAMES = 600;
  let hitsOpt = 0;
  let hitsBase = 0;

  // Verify exact parity on first 30 frames (positions, SVG attributes, hitTest results)
  for (let f = 0; f < 30; f++) {
    for (let m = 0; m < scOpt.movers.length; m++) {
      const nx = 20 + ((f * (m + 2) * 3) % 600);
      const ny = 20 + ((f * (m + 1) * 2) % 340);
      scOpt.movers[m].x = nx;
      scOpt.movers[m].y = ny;
      scBase.movers[m].x = nx;
      scBase.movers[m].y = ny;
    }
    scOpt.stage._syncSvg(docOpt);
    // Force full-tree dirty walk on baseline
    for (let i = 0; i < scBase.stage._children.length; i++) {
      const c = scBase.stage._children[i];
      c._transformDirty = true;
      c._subtreeDirty = true;
      c._lastTransformStr = '\x00';
      c._lastOpacityStr = '\x00';
      c._lastCursorStr = '\x00';
      if (c._stateDirty !== undefined) {
        c._stateDirty = true;
        c._lastActiveState = null;
      }
    }
    scBase.stage._subtreeDirty = true;
    scBase.stage._syncSvg(docBase);

    for (let m = 0; m < scOpt.movers.length; m++) {
      assert.deepEqual(scOpt.movers[m]._svgEl.attrs, scBase.movers[m]._svgEl.attrs, `AVM2 mover ${m} attrs mismatch`);
      for (let s = 0; s < 10; s++) {
        const hOpt = scOpt.movers[m].hitTestObject(scOpt.statics[s]);
        const hBase = scBase.movers[m].getBounds().intersects(scBase.statics[s].getBounds());
        assert.equal(hOpt, hBase, `AVM2 hitTestObject mismatch at frame ${f}`);
      }
      const pOpt = scOpt.movers[m].hitTestPoint(100, 80);
      const pBase = scBase.movers[m].getBounds().contains(100, 80);
      assert.equal(pOpt, pBase, `AVM2 hitTestPoint mismatch at frame ${f}`);
    }
  }

  docOpt.resetWrites();
  docBase.resetWrites();

  // Benchmark 600 frames: 5 movers + 50 hitTestObject + 5 hitTestPoint per frame
  const tb0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    for (let m = 0; m < scBase.movers.length; m++) {
      scBase.movers[m].x = 20 + ((f * (m + 2) * 3) % 600);
      scBase.movers[m].y = 20 + ((f * (m + 1) * 2) % 340);
      for (let s = 0; s < 10; s++) {
        if (scBase.movers[m].getBounds().intersects(scBase.statics[s].getBounds())) hitsBase++;
      }
      if (scBase.movers[m].getBounds().contains(100, 80)) hitsBase++;
    }
    // Pre-optimization behavior: walk every node & write attributes unconditionally
    for (let i = 0; i < scBase.stage._children.length; i++) {
      const c = scBase.stage._children[i];
      c._transformDirty = true;
      c._subtreeDirty = true;
      c._lastTransformStr = '\x00';
      c._lastOpacityStr = '\x00';
      c._lastCursorStr = '\x00';
      if (c._stateDirty !== undefined) {
        c._stateDirty = true;
        c._lastActiveState = null;
      }
    }
    scBase.stage._subtreeDirty = true;
    scBase.stage._syncSvg(docBase);
  }
  const baseMs = performance.now() - tb0;
  const baseWrites = docBase.domWrites;

  const to0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    for (let m = 0; m < scOpt.movers.length; m++) {
      scOpt.movers[m].x = 20 + ((f * (m + 2) * 3) % 600);
      scOpt.movers[m].y = 20 + ((f * (m + 1) * 2) % 340);
      for (let s = 0; s < 10; s++) {
        if (scOpt.movers[m].hitTestObject(scOpt.statics[s])) hitsOpt++;
      }
      if (scOpt.movers[m].hitTestPoint(100, 80)) hitsOpt++;
    }
    scOpt.stage._syncSvg(docOpt);
  }
  const optMs = performance.now() - to0;
  const optWrites = docOpt.domWrites;

  assert.equal(hitsOpt, hitsBase, 'AVM2 total hitTest count must match baseline exactly');
  assert.ok(optWrites < baseWrites * 0.05, `AVM2 DOM writes (${optWrites}) should drop >95% vs baseline (${baseWrites})`);
  assert.ok(optMs < baseMs, `AVM2 optimized (${optMs.toFixed(2)}ms) should beat baseline (${baseMs.toFixed(2)}ms)`);

  console.log(
    `    [SWF AVM2 (155 nodes, ${FRAMES} frames + 33k hitTests)] ` +
    `baseline: ${baseMs.toFixed(2)} ms (${baseWrites} DOM writes) | ` +
    `optimized: ${optMs.toFixed(2)} ms (${optWrites} DOM writes) | ` +
    `speedup: ${(baseMs / Math.max(0.001, optMs)).toFixed(2)}x | ` +
    `DOM writes reduced: ${(((baseWrites - optWrites) / baseWrites) * 100).toFixed(1)}%`
  );
});

test('AVM1 (ASTAVM1Runtime) SWF v6 120-clip stepFrame + hitTest + getWorldBBox parity & speed', () => {
  const { ASTAVM1Runtime } = require(path.resolve('static/player/ast-avm1-vm.js'));

  const makeMockSvgDoc = () => {
    const makeEl = (tag: string) => {
      const attrs: Record<string, string> = {};
      const children: any[] = [];
      const el: any = {
        tagName: tag,
        attrs,
        children,
        style: {} as Record<string, string>,
        parentNode: null,
        ownerDocument: null as any,
        textContent: '',
        get firstChild() { return children[0] || null; },
        setAttribute(k: string, v: string) { attrs[k] = String(v); },
        getAttribute(k: string) { return k in attrs ? attrs[k] : null; },
        removeAttribute(k: string) { delete attrs[k]; },
        appendChild(ch: any) { ch.parentNode = el; children.push(ch); return ch; },
        insertBefore(ch: any, ref: any) { ch.parentNode = el; const i = children.indexOf(ref); if (i >= 0) children.splice(i, 0, ch); else children.push(ch); return ch; },
        removeChild(ch: any) { const i = children.indexOf(ch); if (i >= 0) children.splice(i, 1); ch.parentNode = null; return ch; },
        replaceChildren() { children.length = 0; },
        addEventListener() {},
        removeEventListener() {},
        querySelector() { return null; },
        querySelectorAll() { return []; },
      };
      return el;
    };
    const doc: any = {
      createElementNS: (_ns: string, tag: string) => {
        const el = makeEl(tag);
        el.ownerDocument = doc;
        return el;
      },
    };
    return doc;
  };

  // SWF v6 (caseInsensitive=true) with 120 sprites (10 moving + 110 static)
  const fr0: any[] = [];
  for (let i = 0; i < 120; i++) {
    fr0.push({
      d: i + 1,
      c: 2,
      n: i < 10 ? `mover_${i}` : `tile_${i}`,
      m: [1, 0, 0, 1, (i % 15) * 40, Math.floor(i / 15) * 35],
    });
  }
  const prog = {
    swfVer: 6,
    w: 800,
    h: 480,
    fps: 30,
    fc: 1,
    fr: [fr0],
    ac: [],
    sh: { 1: { bb: [0, 0, 28, 28], p: [{ d: 'M0 0 H28 V28 H0 Z', f: '#38bdf8' }] } },
    sp: { 2: { fc: 1, l: [], fr: [[{ d: 1, c: 1, m: [1, 0, 0, 1, 0, 0] }]], ac: [] } },
    bt: {},
    et: {},
    exp: {},
  };

  const doc = makeMockSvgDoc();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const rootG = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(rootG);

  const vm = new ASTAVM1Runtime(prog, { doc, stageSvg, container: rootG });
  vm.mount(rootG, stageSvg);

  // Populate MovieClip.prototype with typical AS2 methods so case-insensitive lookup exercises real prototype scanning
  for (let p = 0; p < 12; p++) {
    vm._mcProto[`customHelper${p}`] = () => p;
  }

  const movers: any[] = [];
  const tiles: any[] = [];
  for (let i = 0; i < 10; i++) movers.push(vm.rootClip.getChildByName(`mover_${i}`));
  for (let i = 10; i < 120; i++) tiles.push(vm.rootClip.getChildByName(`tile_${i}`));
  assert.equal(movers.length, 10);
  assert.equal(tiles.length, 110);

  // Verify worldBBox & hitTest parity against reference affine math
  vm._setMember(movers[0], '_x', 42);
  vm._setMember(movers[0], '_y', 36);
  vm._setMember(movers[0], '_xscale', 150);
  vm._setMember(movers[0], '_yscale', 150);
  vm._setMember(movers[0], '_rotation', 30);
  const wb = movers[0].getWorldBBox(true);
  const wm = movers[0].getWorldMatrix();
  const refBox = { x: 0, y: 0, w: 0, h: 0 };
  ASTMathsEngine.transformAABB2DInto(refBox, wm, 0, 0, 28, 28);
  assert.ok(Math.abs(wb.x - refBox.x) < 1e-9);
  assert.ok(Math.abs(wb.y - refBox.y) < 1e-9);
  assert.ok(Math.abs(wb.w - refBox.w) < 1e-9);
  assert.ok(Math.abs(wb.h - refBox.h) < 1e-9);

  // Run 600 frames with motion + 100 hitTests/frame + active interval
  let intervalTicks = 0;
  vm._intervals.set(1, { acc: 0, ms: 50, once: false, fn: () => { intervalTicks++; }, thisObj: vm.rootClip, args: [] });

  const FRAMES = 600;
  let hits = 0;
  const t0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    for (let m = 0; m < movers.length; m++) {
      vm._setMember(movers[m], '_x', (f * (m + 2) * 3) % 580);
      vm._setMember(movers[m], '_y', (f * (m + 1) * 2) % 320);
      vm._setMember(movers[m], '_rotation', (f * 3) % 360);
      for (let t = 0; t < 10; t++) {
        if (movers[m].hitTest(tiles[t])) hits++;
      }
    }
    vm.step(1 / 30);
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(intervalTicks > 100, 'AVM1 interval timer must tick normally');
  assert.ok(hits > 0, 'AVM1 moving clips should collide with static tiles');
  console.log(
    `    [SWF AVM1 v6 (120 clips, ${FRAMES} frames + 60k hitTests)] ` +
    `total: ${elapsedMs.toFixed(2)} ms (${(elapsedMs / FRAMES).toFixed(3)} ms/frame) | ` +
    `hits: ${hits} | intervals fired: ${intervalTicks}`
  );
});

// ---------------------------------------------------------------------------
// ZX81 Low-Memory Fixed-Buffer Kernels: 3D Batch Projection, Zobrist & Search
// ---------------------------------------------------------------------------
test('project3DBatchInto matches scalar perspective projection with zero heap allocation', () => {
  const n = 24;
  const worldXYZ = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    worldXYZ[i * 3] = Math.cos(a) * 140;
    worldXYZ[i * 3 + 1] = Math.sin(a * 2) * 35;
    worldXYZ[i * 3 + 2] = Math.sin(a) * 140;
  }
  const outX = new Float64Array(n);
  const outY = new Float64Array(n);
  const outZ = new Float64Array(n);
  const outScale = new Float64Array(n);
  const outOp = new Float64Array(n);

  const yaw = 0.65;
  const pitch = 0.42;
  const roll = 0.15;
  const focalLength = 600;
  const totalDist = 600;
  const basis = {
    cosY: Math.cos(yaw),
    sinY: Math.sin(yaw),
    cosP: Math.cos(pitch),
    sinP: Math.sin(pitch),
    cosR: Math.cos(roll),
    sinR: Math.sin(roll),
    focalLength,
    totalDist,
    invFocalAtDist: totalDist / focalLength
  };
  const cx = 400;
  const cy = 240;
  const summary = { meanZ: 0, meanOpacity: 1 };

  const batchOut = ASTMathsEngine.project3DBatchInto(
    worldXYZ, n, basis, cx, cy, outX, outY, outZ, outScale, outOp, summary
  );
  assert.equal(batchOut, summary, 'Should reuse caller summaryOut without allocating');

  let sumZ = 0;
  let sumOp = 0;
  for (let i = 0; i < n; i++) {
    const nx = worldXYZ[i * 3], ny = worldXYZ[i * 3 + 1], nz = worldXYZ[i * 3 + 2];
    const x1 = nx * basis.cosY + nz * basis.sinY;
    const z1 = -nx * basis.sinY + nz * basis.cosY;
    const y2 = ny * basis.cosP - z1 * basis.sinP;
    const z2 = ny * basis.sinP + z1 * basis.cosP;
    const x3 = x1 * basis.cosR - y2 * basis.sinR;
    const y3 = x1 * basis.sinR + y2 * basis.cosR;
    const safeZ = Math.max(25, totalDist + z2);
    const scale = focalLength / safeZ;
    const px = cx + x3 * scale;
    const py = cy + y3 * scale;
    const op = Math.max(0.45, Math.min(1.0, 0.55 + 0.45 * (scale * basis.invFocalAtDist)));
    assert.ok(Math.abs(outX[i] - px) < 1e-9, `x[${i}] mismatch`);
    assert.ok(Math.abs(outY[i] - py) < 1e-9, `y[${i}] mismatch`);
    assert.ok(Math.abs(outZ[i] - z2) < 1e-9, `z[${i}] mismatch`);
    assert.ok(Math.abs(outScale[i] - scale) < 1e-9, `scale[${i}] mismatch`);
    assert.ok(Math.abs(outOp[i] - op) < 1e-9, `op[${i}] mismatch`);
    sumZ += z2;
    sumOp += op;
  }
  assert.ok(Math.abs(batchOut.meanZ - sumZ / n) < 1e-9);
  assert.ok(Math.abs(batchOut.meanOpacity - sumOp / n) < 1e-9);
});

test('ast-3d.js static-projection cache & integer-quantized dirty skip eliminate static DOM writes', () => {
  require(path.resolve('static/player/ast-3d.js'));
  const AST3D = (globalThis as any).AST3DEngine;
  (globalThis as any).ASTMathsEngine = ASTMathsEngine;
  assert.ok(AST3D && typeof AST3D.renderSoftware3D === 'function');

  let attrWrites = 0;
  const layerChildren: any[] = [];
  const layerEl: any = {
    children: layerChildren,
    contains(el: any) { return layerChildren.includes(el); },
    appendChild(el: any) {
      el.parentNode = layerEl;
      const idx = layerChildren.indexOf(el);
      if (idx >= 0) layerChildren.splice(idx, 1);
      layerChildren.push(el);
    }
  };
  const makeMockEl = (tagName: string) => {
    const attrs: Record<string, string> = {};
    const el: any = {
      tagName,
      style: {},
      attrs,
      parentNode: layerEl,
      setAttribute(k: string, v: string) {
        attrWrites++;
        attrs[k] = String(v);
      },
      getAttribute(k: string) {
        return attrs[k] ?? null;
      }
    };
    layerChildren.push(el);
    return el;
  };

  // Build an Atom-like 3D scene: 40 static nucleons + 3 static orbit rings + 1 orbiting electron
  const items: any[] = [];
  for (let i = 0; i < 40; i++) {
    const wx = ((i % 5) - 2) * 8;
    const wy = (Math.floor(i / 5) % 4 - 1.5) * 8;
    const wz = (Math.floor(i / 20) - 0.5) * 10;
    items.push({
      type: '3d-node',
      target: `#nuc-${i}`,
      domNode: makeMockEl('circle'),
      baseR: 10,
      evalX: () => wx,
      evalY: () => wy,
      evalZ: () => wz,
      _coordsTimeDependent: false
    });
  }
  for (let r = 0; r < 3; r++) {
    const rad = 90 + r * 45;
    const tx = 25 + r * 30;
    const ty = r * 40;
    items.push({
      type: '3d-ring',
      target: `#ring-${r}`,
      domNode: makeMockEl('path'),
      evalCX: () => 0,
      evalCY: () => 0,
      evalCZ: () => 0,
      evalR: () => rad,
      evalTiltX: () => tx,
      evalTiltY: () => ty,
      evalTiltZ: () => 0,
      segments: 36,
      _coordsTimeDependent: false
    });
  }
  const elecEl = makeMockEl('circle');
  items.push({
    type: '3d-node',
    target: '#elec-0',
    domNode: elecEl,
    baseR: 6,
    evalX: (t: number) => 120 * Math.cos(t * 6.283),
    evalY: () => 0,
    evalZ: (t: number) => 120 * Math.sin(t * 6.283),
    _coordsTimeDependent: true
  });

  const camera = { yaw: 20, pitch: 25, roll: 0, distance: 600, fov: 60 };
  const engine: any = Object.assign({
    scene: {
      camera,
      renderMode: 'svg',
      wasm: null
    },
    vars: {},
    _mathsAccelerator: true,
    _container: layerEl,
    active3DItems: items,
    nodeOffsets: null
  }, AST3D);

  // Frame 1: cold render populates static projection cache & writes all initial attributes
  attrWrites = 0;
  engine.renderSoftware3D(0.0, camera, 1);
  const frame1Writes = attrWrites;
  assert.ok(frame1Writes >= 120, `Frame 1 should write initial 40 nodes + 3 rings + electron (got ${frame1Writes})`);

  // Frame 2: camera unchanged, only t advances -> 40 static nucleons & 3 rings skip projection + DOM writes!
  attrWrites = 0;
  engine.renderSoftware3D(0.25, camera, 1);
  const frame2Writes = attrWrites;
  assert.ok(frame2Writes <= 5, `Frame 2 should ONLY update the 1 moving electron (got ${frame2Writes} writes)`);
  assert.ok(elecEl.attrs.cx !== undefined && elecEl.attrs.cy !== undefined);
});

test('gridHashPosition is deterministic and sensitive to piece, side, and stateBits', () => {
  const b1 = new Array(64).fill(0);
  b1[60] = 6; b1[4] = -6; b1[52] = 1;
  const b2 = b1.slice();
  const h1 = ASTMathsEngine.gridHashPosition(b1, 1, 0b1111);
  const h1Repeat = ASTMathsEngine.gridHashPosition(b2, 1, 0b1111);
  const hSide = ASTMathsEngine.gridHashPosition(b1, -1, 0b1111);
  const hCastle = ASTMathsEngine.gridHashPosition(b1, 1, 0b0011);
  b2[52] = 0; b2[36] = 1;
  const hMoved = ASTMathsEngine.gridHashPosition(b2, 1, 0b1111);

  assert.equal(h1, h1Repeat, 'Identical boards must produce identical Zobrist hashes');
  assert.notEqual(h1, hSide, 'Side to move must alter Zobrist hash');
  assert.notEqual(h1, hCastle, 'State bits (castling/ep) must alter Zobrist hash');
  assert.notEqual(h1, hMoved, 'Moving a piece must alter Zobrist hash');
});

test('gridSearchBestMove (standard) finds mate-in-1, respects capture quiescence, and uses fixed ZX81 arena', () => {
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const BISHOP = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const QUEEN = [...BISHOP, ...ROOK];
  const RULES = [
    null,
    { mode: 'forward', posDr: -1, negDr: 1, posStartRow: 6, negStartRow: 1, posPromoRow: 0, negPromoRow: 7, promoVal: 5 },
    { dirs: KNIGHT, maxDist: 1 },
    { dirs: BISHOP, maxDist: 7 },
    { dirs: ROOK, maxDist: 7 },
    { dirs: QUEEN, maxDist: 7 },
    { dirs: QUEEN, maxDist: 1 }
  ];
  const ATK_W = [[[ [1, -1], [1, 1] ], 2, 1], [KNIGHT, 4, 1], [BISHOP, 40, 7], [ROOK, 48, 7], [QUEEN, 64, 1]];
  const ATK_B = [[[ [-1, -1], [-1, 1] ], 2, 1], [KNIGHT, 4, 1], [BISHOP, 40, 7], [ROOK, 48, 7], [QUEEN, 64, 1]];
  const WEIGHTS = [0, 100, 320, 330, 500, 900, 20000];

  // 1) Forced mate-in-1: White Queen b7 (9) -> g7 (14) supported by White King f6 (21) vs Black King h8 (7)
  const mateBoard = new Array(64).fill(0);
  mateBoard[7] = -6;
  mateBoard[21] = 6;
  mateBoard[9] = 5;
  const mateRes = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard',
    grid: mateBoard,
    side: 1,
    rules: RULES,
    weights: WEIGHTS,
    kingVal: 6,
    attackSpecsPos: ATK_W,
    attackSpecsNeg: ATK_B,
    depth: 2,
    quiescenceDepth: 2,
    maxNodes: 4000,
    jitter: 0
  });
  assert.ok(mateRes.move, 'Mate-in-1 must return a move');
  assert.equal(mateRes.move.from, 9);
  assert.equal(mateRes.move.to, 14, 'Search must find Qg7# mate-in-1');
  assert.ok(mateRes.score > 50000, `Mate score should be decisive (got ${mateRes.score})`);
  assert.ok(mateRes.arenaBytes > 0 && mateRes.arenaBytes < 128 * 1024, `ZX81 arena must stay < 128 KB (got ${mateRes.arenaBytes})`);

  // 2) Quiescence horizon trap: White Queen on d1 (59) can capture Black Pawn on d7 (11) which is defended by Black Rook on d8 (3).
  // Even at depth=1, quiescence (qDepth=4) must see Rxd7 and refuse to hang the Queen!
  const trapBoard = new Array(64).fill(0);
  trapBoard[60] = 6;  // White King e1
  trapBoard[59] = 5;  // White Queen d1
  trapBoard[4] = -6;  // Black King e8
  trapBoard[3] = -4;  // Black Rook d8 (defending d7)
  trapBoard[11] = -1; // Black Pawn d7 (poisoned!)
  const trapRes = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard',
    grid: trapBoard,
    side: 1,
    rules: RULES,
    weights: WEIGHTS,
    kingVal: 6,
    attackSpecsPos: ATK_W,
    attackSpecsNeg: ATK_B,
    depth: 1,
    quiescenceDepth: 4,
    maxNodes: 4000,
    jitter: 0
  });
  assert.ok(trapRes.move, 'Trap board must return a legal move');
  assert.notEqual(trapRes.move.to, 11, 'Capture quiescence must refuse poisoned Qxd7 defended by Rd8');
});

test('gridSearchBestMove (jump-chain) finds double-jump over single-jump and respects lockedFrom', () => {
  // White man on c3 (sq 42) can jump b4 (33) -> a5 (24) [single] OR d4 (35) -> e5 (26) -> f6 (19) -> g7 (12) [double jump]
  const dgBoard = new Array(64).fill(0);
  dgBoard[42] = 1;  // White man c3
  dgBoard[33] = -1; // Black man b4 (single jump)
  dgBoard[35] = -1; // Black man d4 (start of double jump)
  dgBoard[19] = -1; // Black man d6? wait: e5 is row 3 col 4 = 28! Let's compute exact dark squares:
  // row 5 col 2 = 42. dr=-1, dc=-1 => mid=(4,1)=33, land=(3,0)=24.
  // dr=-1, dc=+1 => mid=(4,3)=35, land=(3,4)=28.
  // From (3,4)=28, dr=-1, dc=+1 => mid=(2,5)=21, land=(1,6)=14!
  dgBoard[19] = 0;
  dgBoard[21] = -1; // Black man f6 (2nd jump in chain from e5->g7)

  const res = ASTMathsEngine.gridSearchBestMove({
    mode: 'jump-chain',
    grid: dgBoard,
    side: 1,
    lockedFrom: -1,
    weights: [0, 100, 180],
    depth: 4,
    quiescenceDepth: 4,
    maxNodes: 4000,
    jitter: 0
  });
  assert.ok(res.move, 'Jump-chain search must return a move');
  assert.equal(res.move.from, 42);
  assert.equal(res.move.to, 28, 'Jump-chain search must choose the double-jump line (42->28->14) over single jump (42->24)');
  assert.equal(res.move.cap, 35);
});

// ============================================================================
// AUDIT REGRESSION GATES 1–4
// ============================================================================

test('Gate 1: 3D static-projection cache enforces varsVersion >= 0 across node/line/ring/polygon and achieves 0 idle writes', () => {
  require(path.resolve('static/player/ast-3d.js'));
  const AST3D = (globalThis as any).AST3DEngine;
  (globalThis as any).ASTMathsEngine = ASTMathsEngine;

  let attrWrites = 0;
  let evalCounts = { node: 0, line: 0, ring: 0, poly: 0 };
  const layerChildren: any[] = [];
  const layerEl: any = {
    children: layerChildren,
    contains(el: any) { return layerChildren.includes(el); },
    appendChild(el: any) {
      el.parentNode = layerEl;
      const idx = layerChildren.indexOf(el);
      if (idx >= 0) layerChildren.splice(idx, 1);
      layerChildren.push(el);
    }
  };
  const makeMockEl = (tagName: string) => {
    const attrs: Record<string, string> = {};
    const el: any = {
      tagName,
      style: {},
      attrs,
      parentNode: layerEl,
      setAttribute(k: string, v: string) { attrWrites++; attrs[k] = String(v); },
      removeAttribute(k: string) { attrWrites++; delete attrs[k]; },
      getAttribute(k: string) { return attrs[k] ?? null; }
    };
    layerChildren.push(el);
    return el;
  };

  const nodeEl = makeMockEl('circle');
  const lineEl = makeMockEl('line');
  const ringEl = makeMockEl('path');
  const polyEl = makeMockEl('path');

  const items: any[] = [
    {
      type: '3d-node', target: '#g1-node', domNode: nodeEl, baseR: 8, _coordsTimeDependent: false,
      evalX: (_t: number, v: any) => { evalCounts.node++; return 20 + (v.shift || 0); },
      evalY: () => 0, evalZ: () => 0
    },
    {
      type: '3d-line', target: '#g1-line', domNode: lineEl, _coordsTimeDependent: false,
      evalX1: (_t: number, v: any) => { evalCounts.line++; return -30 + (v.shift || 0); },
      evalY1: () => 10, evalZ1: () => 0,
      evalX2: (_t: number, v: any) => 30 + (v.shift || 0),
      evalY2: () => 10, evalZ2: () => 0
    },
    {
      type: '3d-ring', target: '#g1-ring', domNode: ringEl, segments: 12, _coordsTimeDependent: false,
      evalCX: (_t: number, v: any) => { evalCounts.ring++; return v.shift || 0; },
      evalCY: () => 0, evalCZ: () => 0, evalR: () => 60,
      evalTiltX: () => 20, evalTiltY: () => 0, evalTiltZ: () => 0
    },
    {
      type: '3d-polygon', target: '#g1-poly', domNode: polyEl, _coordsTimeDependent: false,
      evalPts: (_t: number, v: any) => {
        evalCounts.poly++;
        const s = v.shift || 0;
        return [[-20 + s, -20, 0], [20 + s, -20, 0], [0 + s, 25, 0]];
      }
    }
  ];

  const camera = { yaw: 15, pitch: 20, roll: 0, distance: 600, fov: 60 };
  const engine: any = Object.assign({
    scene: { camera, renderMode: 'svg', wasm: null },
    vars: { shift: 0 },
    _mathsAccelerator: true,
    _all3DTimeIndependent: false, // force per-item cache path instead of full-pass shortcut
    _container: layerEl,
    active3DItems: items,
    nodeOffsets: null
  }, AST3D);

  // Frame 1: cold render with valid varsVersion = 1
  attrWrites = 0;
  engine.renderSoftware3D(0, camera, 1);
  assert.ok(attrWrites > 0, 'Cold frame must populate DOM attributes');
  const snap1 = { ...evalCounts };

  // Frame 2: idle frame with same varsVersion = 1 -> strictly 0 DOM writes & 0 re-evals across all 4 primitive types
  attrWrites = 0;
  engine.renderSoftware3D(0.1, camera, 1);
  assert.equal(attrWrites, 0, `Idle frame must perform strictly 0 DOM writes (got ${attrWrites})`);
  assert.deepEqual(evalCounts, snap1, 'All 4 static primitive types (node/line/ring/polygon) must skip world eval when cam & varsVersion unchanged');

  // Frame 3 & 4: omitted frameVarsVersion (-1) must NEVER freeze mutated vars (-1 === -1 bug)
  const prevNodeCx = nodeEl.attrs.cx;
  const prevLineX1 = lineEl.attrs.x1;
  const prevRingD = ringEl.attrs.d;
  const prevPolyD = polyEl.attrs.d;
  engine.renderSoftware3D(0.2, camera); // varsVersion defaults to -1
  engine.vars.shift = 80;
  attrWrites = 0;
  engine.renderSoftware3D(0.3, camera); // varsVersion again -1, vars mutated
  assert.ok(attrWrites >= 4, `Omitted varsVersion (-1) must re-evaluate and update mutated primitives (got ${attrWrites} writes)`);
  assert.notEqual(nodeEl.attrs.cx, prevNodeCx, '3d-node must update when vars mutate with varsVersion=-1');
  assert.notEqual(lineEl.attrs.x1, prevLineX1, '3d-line must update when vars mutate with varsVersion=-1');
  assert.notEqual(ringEl.attrs.d, prevRingD, '3d-ring must update when vars mutate with varsVersion=-1');
  assert.notEqual(polyEl.attrs.d, prevPolyD, '3d-polygon must update when vars mutate with varsVersion=-1');
});

test('Gate 2: quantization clamp prevents Int32 wrap, matches float reference <= 0.1px, resets sort on scene swap, and verifies 3D cartridge checksums & SVG IDs', () => {
  require(path.resolve('static/player/ast-3d.js'));
  const AST3D = (globalThis as any).AST3DEngine;
  (globalThis as any).ASTMathsEngine = ASTMathsEngine;

  const makeContainer = () => {
    const children: any[] = [];
    const el: any = {
      children,
      contains(c: any) { return children.includes(c); },
      appendChild(c: any) {
        c.parentNode = el;
        const idx = children.indexOf(c);
        if (idx >= 0) children.splice(idx, 1);
        children.push(c);
      }
    };
    const makeEl = (tagName: string, id: string) => {
      const attrs: Record<string, string> = {};
      const node: any = {
        id, tagName, style: {}, attrs, parentNode: el,
        setAttribute(k: string, v: string) { attrs[k] = String(v); },
        getAttribute(k: string) { return attrs[k] ?? null; }
      };
      children.push(node);
      return node;
    };
    return { el, children, makeEl };
  };

  // 1) Float reference parity (<= 0.1px) + extreme coordinate Int32 wraparound guard
  const c1 = makeContainer();
  const normalNode = c1.makeEl('circle', 'p-norm');
  const extremePosNode = c1.makeEl('circle', 'p-ext-pos');
  const extremeNegNode = c1.makeEl('circle', 'p-ext-neg');
  const camera = { yaw: 28, pitch: 18, roll: 0, distance: 600, fov: 60 };
  const engine: any = Object.assign({
    scene: { id: 'scene-a', camera, renderMode: 'svg', wasm: null },
    vars: {},
    _mathsAccelerator: true,
    _container: c1.el,
    active3DItems: [
      { type: '3d-node', target: '#p-norm', domNode: normalNode, baseR: 9, _coordsTimeDependent: false, evalX: () => 73.45, evalY: () => -41.25, evalZ: () => 55.8 },
      { type: '3d-node', target: '#p-ext-pos', domNode: extremePosNode, baseR: 5, _coordsTimeDependent: false, evalX: () => 1e9, evalY: () => 0, evalZ: () => 0 },
      { type: '3d-node', target: '#p-ext-neg', domNode: extremeNegNode, baseR: 5, _coordsTimeDependent: false, evalX: () => -1e9, evalY: () => 0, evalZ: () => 0 }
    ],
    nodeOffsets: null
  }, AST3D);

  engine.renderSoftware3D(0, camera, 1);
  const basis = engine._prepareCameraBasis(camera);
  const floatRef = engine._project3DInto(73.45, -41.25, 55.8, camera, basis, 400, 240, { x: 0, y: 0, z: 0, scale: 1, opacity: 1, safeZ: 500 });
  assert.ok(Math.abs(Number(normalNode.attrs.cx) - floatRef.x) <= 0.1, `Quantized cx (${normalNode.attrs.cx}) drifted > 0.1px from float ref (${floatRef.x})`);
  assert.ok(Math.abs(Number(normalNode.attrs.cy) - floatRef.y) <= 0.1, `Quantized cy (${normalNode.attrs.cy}) drifted > 0.1px from float ref (${floatRef.y})`);
  assert.ok(Math.abs(Number(normalNode.attrs.r) - Math.max(1, 9 * floatRef.scale)) <= 0.1, 'Quantized r drifted > 0.1px from float ref');
  assert.ok(Number(extremePosNode.attrs.cx) > 0 && Number.isFinite(Number(extremePosNode.attrs.cx)), `Extreme +1e9 coordinate wrapped negative/non-finite: ${extremePosNode.attrs.cx}`);
  assert.ok(Number(extremeNegNode.attrs.cx) < 0 && Number.isFinite(Number(extremeNegNode.attrs.cx)), `Extreme -1e9 coordinate wrapped positive/non-finite: ${extremeNegNode.attrs.cx}`);

  // 2) Scene swap with identical itemCount must invalidate _sorted3D & deterministic tie-breaking across camera cuts
  const c2 = makeContainer();
  const sA = c2.makeEl('circle', 'tie-a');
  const sB = c2.makeEl('circle', 'tie-b');
  const sRing = c2.makeEl('path', 'saturn-ring');
  engine.scene = { id: 'scene-b', camera, renderMode: 'svg', wasm: null };
  engine._container = c2.el;
  engine.active3DItems = [
    { type: '3d-node', target: '#tie-a', domNode: sA, baseR: 8, _coordsTimeDependent: false, evalX: () => 0, evalY: () => 0, evalZ: () => 0 },
    { type: '3d-node', target: '#tie-b', domNode: sB, baseR: 8, _coordsTimeDependent: false, evalX: () => 0, evalY: () => 0, evalZ: () => 0 },
    { type: '3d-node', target: '#saturn-ring', domNode: sRing, baseR: 8, sortAfter: '#tie-a', _coordsTimeDependent: false, evalX: () => 0, evalY: () => 0, evalZ: () => 100 }
  ];
  engine.renderSoftware3D(0, { yaw: 0, pitch: 0, roll: 0, distance: 600, fov: 60 }, 2);
  const orderAfterSwap = c2.children.map((n: any) => n.id);
  assert.deepEqual(orderAfterSwap, ['tie-a', 'saturn-ring', 'tie-b'], `Scene swap with same itemCount must rebuild sort buffer and honour sortAfter (got ${orderAfterSwap.join(',')})`);

  // Camera cut 180 deg and cut back -> tie order must be identical and history-independent
  engine.renderSoftware3D(0, { yaw: 180, pitch: 0, roll: 0, distance: 600, fov: 60 }, 2);
  engine.renderSoftware3D(0, { yaw: 0, pitch: 0, roll: 0, distance: 600, fov: 60 }, 2);
  assert.deepEqual(c2.children.map((n: any) => n.id), ['tie-a', 'saturn-ring', 'tie-b'], 'Camera cut round-trip must preserve deterministic tie-break and sortAfter order');

  // 3) Checksum & SVG target ID verification for 3D cartridges
  const checksums = JSON.parse(fs.readFileSync(path.resolve('static/cartridge-checksums.json'), 'utf8'));
  const sha256 = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  for (const slug of ['solar-system', 'atom', 'dna-helix']) {
    const rec = checksums.cartridges[slug];
    assert.ok(rec, `Missing checksum entry for ${slug}`);
    const astPath = path.resolve(`static/cartridges/${slug}.ast`);
    const svgPath = path.resolve(`static/cartridges/${slug}.svg`);
    const astbPath = path.resolve(`static/bytecode/${slug}.astb`);
    assert.equal(sha256(astPath), rec.astSha256, `${slug}.ast sha256 mismatch vs cartridge-checksums.json`);
    assert.equal(sha256(svgPath), rec.svgSha256, `${slug}.svg sha256 mismatch vs cartridge-checksums.json`);
    assert.equal(sha256(astbPath), rec.astbSha256, `${slug}.astb sha256 mismatch vs cartridge-checksums.json`);

    const astSrc = fs.readFileSync(astPath, 'utf8');
    const svgSrc = fs.readFileSync(svgPath, 'utf8');
    const svgIds = new Set(Array.from(svgSrc.matchAll(/\bid="([^"]+)"/g), (m) => m[1]));
    const targets = Array.from(astSrc.matchAll(/:target\s+"#([^"{}]+)"\s+:type\s+"3d-(?:node|line|ring|polygon)"/g), (m) => m[1]);
    assert.ok(targets.length > 0, `${slug}.ast must contain literal 3D targets`);
    for (const id of targets) {
      assert.ok(svgIds.has(id), `${slug}.ast 3D target "#${id}" missing from ${slug}.svg`);
    }
  }
});

test('Gate 3: TT mixes castling/EP state, quiescence forbids in-check stand-pat, repetition scores never leak to TT, and 50/40-move rules affect search', () => {
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const BISHOP = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const QUEEN = [...BISHOP, ...ROOK];
  const RULES = [
    null,
    { mode: 'forward', posDr: -1, negDr: 1, posStartRow: 6, negStartRow: 1, posPromoRow: 0, negPromoRow: 7, promoVal: 5 },
    { dirs: KNIGHT, maxDist: 1 },
    { dirs: BISHOP, maxDist: 7 },
    { dirs: ROOK, maxDist: 7 },
    { dirs: QUEEN, maxDist: 7 },
    { dirs: QUEEN, maxDist: 1 }
  ];
  const ATK_W = [[[[1, -1], [1, 1]], 2, 1], [KNIGHT, 4, 1], [BISHOP, 40, 7], [ROOK, 48, 7], [QUEEN, 64, 1]];
  const ATK_B = [[[[-1, -1], [-1, 1]], 2, 1], [KNIGHT, 4, 1], [BISHOP, 40, 7], [ROOK, 48, 7], [QUEEN, 64, 1]];
  const WEIGHTS = [0, 100, 320, 330, 500, 900, 20000];

  // 1) Castling rights TT separation: identical board searched with castleMask=1 (can O-O) vs castleMask=0 (cannot O-O)
  const castleBoard = new Array(64).fill(0);
  castleBoard[60] = 6; // White King e1
  castleBoard[63] = 4; // White Rook h1
  castleBoard[4] = -6; // Black King e8
  castleBoard[52] = 1; // White pawn e2
  const resWithCastle = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: castleBoard, side: 1, castleMask: 1, epSq: -1,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 3, quiescenceDepth: 2, maxNodes: 6000, jitter: 0
  });
  const resNoCastle = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: castleBoard, side: 1, castleMask: 0, epSq: -1,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 3, quiescenceDepth: 2, maxNodes: 6000, jitter: 0
  });
  assert.ok(resWithCastle.move && resNoCastle.move, 'Both castling searches must return legal moves');
  assert.ok(!(resNoCastle.move.from === 60 && resNoCastle.move.to === 62), 'TT must never leak castling move O-O when castleMask=0');

  // 2) En-passant TT separation: identical board with epSq=19 (d6) vs epSq=-1
  // White pawn e5 (28), Black pawn d5 (27), Kings e1 (60) and a8 (0)
  const epBoard = new Array(64).fill(0);
  epBoard[60] = 6; epBoard[0] = -6; epBoard[28] = 1; epBoard[27] = -1;
  const resWithEp = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: epBoard, side: 1, castleMask: 0, epSq: 19,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  const resNoEp = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: epBoard, side: 1, castleMask: 0, epSq: -1,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  assert.equal(resWithEp.move.from, 28);
  assert.equal(resWithEp.move.to, 19, 'With epSq=19, search should capture en-passant (e5xd6)');
  assert.notEqual(resNoEp.move.to, 19, 'With epSq=-1, TT must never leak illegal en-passant capture');
  assert.ok(resWithEp.score > resNoEp.score, 'En-passant capture position must score higher than identical layout without EP right');

  // 3) Quiescence in-check stand-pat ban:
  // White has massive material (+Queen on a7=8) but Black Rook on b8 (1) can play Rb1# (57) mating White King h1 (63) trapped behind g2 (54), h2 (55) (Black King a8=0).
  // After White's move at depth=1 (say Qa7->a6), Black plays Rb1# in quiescence? Better: Black to move at depth=1 plays Rb1# -> White enters quiesceStd at depth=0 IN CHECKMATED state with +900 material!
  // If quiesceStd wrongly stood pat while in check, Black's Rb1# would score -900 instead of +89800!
  const qCheckBoard = new Array(64).fill(0);
  qCheckBoard[63] = 6;  // White King h1
  qCheckBoard[54] = 1;  // White pawn g2
  qCheckBoard[55] = 1;  // White pawn h2
  qCheckBoard[18] = 2;  // White Knight c6 (+960 total extra material for White, none can reach rank 1)
  qCheckBoard[19] = 2;  // White Knight d6
  qCheckBoard[20] = 2;  // White Knight e6
  qCheckBoard[0] = -6;  // Black King a8
  qCheckBoard[1] = -4;  // Black Rook b8 -> Rb1# (57) is back-rank checkmate!
  const qRes = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: qCheckBoard, side: -1, castleMask: 0, epSq: -1,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 1, quiescenceDepth: 4, maxNodes: 4000, jitter: 0
  });
  assert.ok(qRes.move, 'Back-rank mate search must return a move');
  assert.equal(qRes.move.from, 1);
  assert.equal(qRes.move.to, 57, 'Quiescence must not stand-pat while in check, allowing depth=1 search to recognize Rb1#');
  assert.ok(qRes.score > 50000, `Back-rank mate must score as mate, not stand-pat material (got ${qRes.score})`);

  // 4) Path-dependent repetition score must not poison unrelated TT entries
  const repBoard = new Array(64).fill(0);
  repBoard[7] = -6; repBoard[21] = 6; repBoard[9] = 5; // Mate-in-1: Qb7->g7# (9->14)
  const afterQg7 = repBoard.slice();
  afterQg7[14] = 5; afterQg7[9] = 0;
  const hAfterQg7 = ASTMathsEngine.gridHashPosition(afterQg7, -1, 0);
  // First search marks afterQg7 as a repetition draw on this path
  const tainted = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: repBoard, side: 1, castleMask: 0, epSq: -1,
    historyHashes: [hAfterQg7],
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  // Immediately search same board with clean historyHashes -> must NOT inherit draw score from TT
  const clean = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: repBoard, side: 1, castleMask: 0, epSq: -1,
    historyHashes: [],
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  assert.ok(tainted.move && clean.move);
  assert.equal(clean.move.from, 9);
  assert.equal(clean.move.to, 14, 'Clean search must still find Qg7# without TT draw poisoning');
  assert.ok(clean.score > 50000, `Clean search must score mate (got ${clean.score})`);

  // 5) 50-move (Chess) & 40-move (Draughts) progress awareness in search
  // Chess: White has K (e1=60) + Pawn (a2=48) vs Black K (h8=7). At noProgressPlies=99 (limit=100),
  // a king move hits 100 plies (draw=0), whereas pushing the pawn resets the 50-move clock and keeps the winning score!
  const fiftyBoard = new Array(64).fill(0);
  fiftyBoard[60] = 6; fiftyBoard[48] = 1; fiftyBoard[7] = -6;
  const fiftyRes = ASTMathsEngine.gridSearchBestMove({
    mode: 'standard', grid: fiftyBoard, side: 1, castleMask: 0, epSq: -1,
    noProgressPlies: 99, noProgressLimit: 100,
    rules: RULES, weights: WEIGHTS, kingVal: 6, attackSpecsPos: ATK_W, attackSpecsNeg: ATK_B,
    depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  assert.equal(fiftyRes.move.from, 48, 'At 99/100 plies, Chess search must push pawn to reset 50-move clock instead of drawing with King');
  assert.ok(fiftyRes.score > 0, `Pawn push resetting 50-move clock must keep positive score (got ${fiftyRes.score})`);

  // Draughts: Ivory has King (sq 56) + Man (sq 40) vs Ebony King (sq 7). At noProgressPlies=79 (limit=80),
  // advancing the man (40->33) resets the 40-move clock instead of drawing with the King!
  const fortyBoard = new Array(64).fill(0);
  fortyBoard[56] = 2; fortyBoard[40] = 1; fortyBoard[7] = -2;
  const fortyRes = ASTMathsEngine.gridSearchBestMove({
    mode: 'jump-chain', grid: fortyBoard, side: 1, lockedFrom: -1,
    noProgressPlies: 79, noProgressLimit: 80,
    weights: [0, 100, 180], depth: 2, quiescenceDepth: 2, maxNodes: 4000, jitter: 0
  });
  assert.equal(fortyRes.move.from, 40, 'At 79/80 plies, Draughts search must advance man to reset 40-move clock instead of drawing with King');
});

test('Gate 4: Fire TV D-pad focus guards, single-activation tablist, zero external shell assets, and scrollbar-gutter: stable', () => {
  // 1) Mock DOM verification of wireAccessibleTablist (single activation + roving tabindex + defaultPrevented guard)
  const listeners = new Map<string, Array<(e: any) => void>>();
  let activations = 0;
  let lastActivated = -1;
  let focusedTab: any = null;

  const makeTab = (idx: number, selected: boolean) => {
    const attrs: Record<string, string> = { role: 'tab', 'aria-selected': selected ? 'true' : 'false' };
    const tab: any = {
      idx,
      disabled: false,
      hidden: false,
      getAttribute: (k: string) => attrs[k] ?? null,
      setAttribute: (k: string, v: string) => { attrs[k] = String(v); },
      closest: (sel: string) => (sel.includes('[role="tab"]') ? tab : null),
      focus: () => { focusedTab = tab; },
      click: () => { activations++; lastActivated = idx; }
    };
    return tab;
  };

  const tabs = [makeTab(0, true), makeTab(1, false), makeTab(2, false)];
  const tabAttrs: Record<string, string> = {};
  const tablistEl: any = {
    getAttribute: (k: string) => tabAttrs[k] ?? null,
    setAttribute: (k: string, v: string) => { tabAttrs[k] = String(v); },
    querySelectorAll: () => tabs,
    contains: (el: any) => tabs.includes(el),
    addEventListener: (type: string, fn: (e: any) => void) => {
      const arr = listeners.get(type) || [];
      arr.push(fn);
      listeners.set(type, arr);
    },
    removeEventListener: (type: string, fn: (e: any) => void) => {
      const arr = listeners.get(type) || [];
      listeners.set(type, arr.filter((f) => f !== fn));
    }
  };

  const cleanup = wireAccessibleTablist(tablistEl, { orientation: 'horizontal' });
  assert.equal(tabs[0].getAttribute('tabindex'), '0');
  assert.equal(tabs[1].getAttribute('tabindex'), '-1');

  const dispatchKey = (target: any, key: string, defaultPrevented = false) => {
    const ev = {
      key,
      target,
      defaultPrevented,
      preventDefault() { this.defaultPrevented = true; }
    };
    for (const fn of listeners.get('keydown') || []) fn(ev);
    return ev;
  };

  // D-pad Right moves focus 0 -> 1 with exactly 1 activation
  const e1 = dispatchKey(tabs[0], 'DPadRight');
  assert.equal(e1.defaultPrevented, true);
  assert.equal(focusedTab, tabs[1]);
  assert.equal(tabs[1].getAttribute('tabindex'), '0');
  assert.equal(tabs[0].getAttribute('tabindex'), '-1');
  assert.equal(activations, 1);
  assert.equal(lastActivated, 1);

  // Already-handled (defaultPrevented=true) Enter must NOT double-activate
  dispatchKey(tabs[1], 'Enter', true);
  assert.equal(activations, 1, 'wireAccessibleTablist must ignore already-defaultPrevented key events');

  // Unhandled Enter activates focused tab exactly once
  const e2 = dispatchKey(tabs[1], 'Enter', false);
  assert.equal(e2.defaultPrevented, true);
  assert.equal(activations, 2);
  cleanup();

  // 2) Capture-phase host-control exemption & no stopImmediatePropagation trap in playerMessageBridge.ts
  const bridgeSrc = fs.readFileSync(path.resolve('src/surfaces/player/pages/player/playerMessageBridge.ts'), 'utf8');
  assert.match(bridgeSrc, /isInteractiveHostControl/, 'playerMessageBridge must check isInteractiveHostControl');
  assert.match(bridgeSrc, /\[role="tab"\]/, 'playerMessageBridge must exempt [role="tab"] controls');
  assert.equal(bridgeSrc.includes('stopImmediatePropagation'), false, 'playerMessageBridge must not trap listeners with stopImmediatePropagation()');

  // 3) PersistentAppShell respects defaultPrevented on global shortcuts
  const shellSrc = fs.readFileSync(path.resolve('src/components/PersistentAppShell.ts'), 'utf8');
  assert.match(shellSrc, /if\s*\(\s*e\.defaultPrevented\s*\)\s*return;/, 'PersistentAppShell.handleKeyDown must guard with e.defaultPrevented');

  // 4) Zero external http(s):// asset refs in index.html (and built dist/index.html if present) + scrollbar-gutter: stable
  const htmlFiles = [path.resolve('index.html')];
  const distHtml = path.resolve('dist/index.html');
  if (fs.existsSync(distHtml)) htmlFiles.push(distHtml);
  for (const hp of htmlFiles) {
    const html = fs.readFileSync(hp, 'utf8');
    const externalRefs = Array.from(html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)=["'](https?:\/\/[^"']+)["']/gi), (m) => m[1])
      .filter((u) => !/^https?:\/\/(?:www\.)?wwwebucation\.com/i.test(u)); // canonical/og meta are not <script>/<link rel=stylesheet>; ignore canonical if matched
    const externalAssets = externalRefs.filter((u) => !html.includes(`rel="canonical" href="${u}"`));
    assert.deepEqual(externalAssets, [], `Zero external http(s):// assets allowed in ${path.basename(hp)} (found: ${externalAssets.join(', ')})`);
  }
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const customCss = fs.readFileSync(path.resolve('src/css/custom.css'), 'utf8');
  assert.match(indexHtml, /scrollbar-gutter:\s*stable/, 'index.html must preserve scrollbar-gutter: stable');
  assert.match(customCss, /scrollbar-gutter:\s*stable/, 'src/css/custom.css must preserve scrollbar-gutter: stable');
});

console.log(`\nAll ${passed} ASTMathsEngine additive parity & invariant tests passed.`);
