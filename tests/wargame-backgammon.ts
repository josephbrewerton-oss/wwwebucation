/**
 * scripts/wargame-backgammon.ts
 *
 * Adversarial War-Game & 100-Game Monte Carlo Stress Harness for Backgammon (.ast + .astb + ASTScriptVM).
 * Tests classical rules compliance, checker conservation, VM step budgets, multi-hop chaining,
 * turn-scoped Undo/Snapshot integrity, bar stacking geometry, and match scoring.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');

// Deterministic PRNG for reproducible war-game fuzzing
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createBackgammonSession(seed = 42) {
  const rng = mulberry32(seed);
  const mathProxy = Object.create(Math);
  mathProxy.random = rng;

  const sb: any = {
    console,
    Math: mathProxy,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    Error,
    TypeError,
    RangeError,
    RegExp,
    Date,
    parseInt,
    parseFloat,
    isNaN,
    isFinite
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);

  const vmCode = fs.readFileSync(path.join(PLAYER_DIR, 'ast-script-vm.js'), 'utf8');
  vm.runInContext(vmCode, sb, { filename: 'ast-script-vm.js' });

  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  const compiled = compileAstTextToBytecode(astText);
  const scene: any = decompileBytecodeToScene(compiled);

  const vars: Record<string, any> = {};
  for (const [k, meta] of Object.entries<any>(scene.vars || {})) {
    vars[k] = (meta && typeof meta === 'object')
      ? ('defaultValue' in meta ? meta.defaultValue : ('val' in meta ? meta.val : meta))
      : meta;
  }

  const engine: any = {
    scene,
    vars,
    progress: 0,
    audioSynth: { playTone() {} },
    updateComputedVars() {},
    applyBindings() {},
    setVar(name: string, val: any) {
      vars[name] = val;
    }
  };

  const vmInst = new sb.ASTScriptVM(engine);
  const mounted = vmInst.mount(scene);
  assert.strictEqual(mounted, true, 'Backgammon script must mount');
  return { vmInst, engine, vars, rng };
}

function snapshotVisuals(vars: Record<string, any>) {
  const checkers: Array<[number, number, number]> = [];
  for (let i = 0; i < 30; i++) {
    checkers.push([vars[`c${i}_x`], vars[`c${i}_y`], vars[`c${i}_sy`]]);
  }
  return {
    w_pips: vars.w_pips,
    b_pips: vars.b_pips,
    w_off: vars.w_off,
    b_off: vars.b_off,
    moves_left: vars.moves_left,
    d1_used: vars.d1_used,
    d2_used: vars.d2_used,
    checkers
  };
}

function assertInvariants(vars: Record<string, any>, vmInst: any, ctxLabel: string) {
  const stats = vmInst.getStats();
  assert.strictEqual(stats.errors, 0, `[${ctxLabel}] VM runtime error: ${stats.lastError}`);
  assert.ok(vars.w_pips >= 0 && vars.w_pips <= 375, `[${ctxLabel}] Invalid w_pips=${vars.w_pips}`);
  assert.ok(vars.b_pips >= 0 && vars.b_pips <= 375, `[${ctxLabel}] Invalid b_pips=${vars.b_pips}`);
  assert.ok(vars.w_off >= 0 && vars.w_off <= 15, `[${ctxLabel}] Invalid w_off=${vars.w_off}`);
  assert.ok(vars.b_off >= 0 && vars.b_off <= 15, `[${ctxLabel}] Invalid b_off=${vars.b_off}`);
  if (vars.w_off === 15) assert.strictEqual(vars.w_pips, 0, `[${ctxLabel}] w_off=15 must have w_pips=0`);
  if (vars.b_off === 15) assert.strictEqual(vars.b_pips, 0, `[${ctxLabel}] b_off=15 must have b_pips=0`);
  if (vars.w_pips === 0) assert.strictEqual(vars.w_off, 15, `[${ctxLabel}] w_pips=0 must have w_off=15`);
  if (vars.b_pips === 0) assert.strictEqual(vars.b_off, 15, `[${ctxLabel}] b_pips=0 must have b_off=15`);

  // Check all 30 SVG checkers stay within board/bar/tray bounds
  for (let i = 0; i < 30; i++) {
    const cx = vars[`c${i}_x`];
    const cy = vars[`c${i}_y`];
    assert.ok(Number.isFinite(cx) && cx >= 50 && cx <= 755, `[${ctxLabel}] chk-${i} x out of bounds: ${cx}`);
    assert.ok(Number.isFinite(cy) && cy >= 68 && cy <= 430, `[${ctxLabel}] chk-${i} y out of bounds: ${cy}`);
  }
}

console.log('\n⚔️  WAR-GAMING BACKGAMMON CARTRIDGE...\n');

const findings: string[] = [];

// =========================================================================
// PART 1: 100 FULL SIMULATED GAMES (RANDOM PLAYER + UNDO + HINTS vs AI)
// =========================================================================
{
  const { vmInst, vars, rng } = createBackgammonSession(20261216);
  let ivoryWins = 0;
  let ebonyWins = 0;
  let singles = 0;
  let gammons = 0;
  let backgammons = 0;
  let totalTurns = 0;
  let totalUndoTests = 0;
  let totalMoves = 0;
  let maxStepsSeen = 0;

  for (let g = 1; g <= 100; g++) {
    const prevW = vars.w_wins;
    const prevB = vars.b_wins;
    if (g > 1) vmInst.call('onNewGame');
    assertInvariants(vars, vmInst, `G${g}:init`);

    let guard = 0;
    let gameEnded = false;
    while (!gameEnded && guard < 4000) {
      guard++;
      if (vars.phase === 3) {
        gameEnded = true;
        break;
      }

      if (vars.turn === 1 && vars.phase === 0) {
        // Test that Undo is safely a no-op before rolling
        const noOp = vmInst.call('onUndo');
        assert.strictEqual(noOp.value, false, `G${g}: onUndo before rolling must return false`);
        if (rng() < 0.1) vmInst.call('onHint');
        vmInst.call('onRoll');
        totalTurns++;
        assertInvariants(vars, vmInst, `G${g}:roll#${guard}`);
      } else if (vars.turn === 1 && vars.phase === 1) {
        let didHint = false;
        if (rng() < 0.15) {
          vmInst.call('onHint');
          didHint = true;
        }
        if (didHint) {
          // Verify hint highlight (4) was preserved and not overwritten by selection/target highlights
          const hintedPts: number[] = [];
          for (let p = 0; p <= 25; p++) {
            if (vars[`hl_${p}`] === 4) hintedPts.push(p);
          }
          assert.ok(hintedPts.length === 2, `G${g}: onHint must preserve 2 hint-highlighted points (got ${hintedPts.length})`);
          vmInst.call('onClearSel');
        }
        // Find all highlighted legal source points (hl_p === 1 or 2)
        const sources: number[] = [];
        for (let p = 1; p <= 25; p++) {
          if (vars[`hl_${p}`] === 1 || vars[`hl_${p}`] === 2) {
            sources.push(p);
          }
        }
        assert.ok(sources.length > 0, `G${g}: Ivory phase=1 must always have >= 1 selectable source (moves_left=${vars.moves_left})`);

        // If already selected (e.g. bar), either use it or pick another source
        let chosenSrc = sources[Math.floor(rng() * sources.length)];
        if (vars[`hl_${chosenSrc}`] !== 2) {
          vmInst.call('onPointClick', String(chosenSrc));
        }
        const dests: number[] = [];
        for (let p = 0; p <= 25; p++) {
          if (vars[`hl_${p}`] === 3) dests.push(p);
        }
        assert.ok(dests.length > 0, `G${g}: Selected source pt ${chosenSrc} must have >= 1 legal destination`);
        const chosenDest = dests[Math.floor(rng() * dests.length)];

        const beforeMove = snapshotVisuals(vars);
        vmInst.call('onPointClick', String(chosenDest));
        totalMoves++;
        assertInvariants(vars, vmInst, `G${g}:move ${chosenSrc}->${chosenDest}`);

        // 25% of the time when mid-turn (still Ivory phase 1 & can_undo === 1), test Undo exact restoration!
        if (vars.turn === 1 && vars.phase === 1 && vars.can_undo === 1 && rng() < 0.25) {
          const uRes = vmInst.call('onUndo');
          assert.strictEqual(uRes.ok, true);
          assert.strictEqual(uRes.value, true, `G${g}: mid-turn onUndo must succeed`);
          const afterUndo = snapshotVisuals(vars);
          assert.deepStrictEqual(afterUndo, beforeMove, `G${g}: onUndo must restore exact board/dice/checker visuals`);
          totalUndoTests++;
          assertInvariants(vars, vmInst, `G${g}:afterUndo`);
        }
      } else if (vars.turn === -1 && vars.phase === 2) {
        // Test that Undo is safely a no-op during AI turn
        const noOp = vmInst.call('onUndo');
        assert.strictEqual(noOp.value, false, `G${g}: onUndo during AI turn must return false`);
        vmInst.step(0.4);
        assertInvariants(vars, vmInst, `G${g}:aiTick#${guard}`);
      } else {
        throw new Error(`G${g}: Unexpected state turn=${vars.turn} phase=${vars.phase}`);
      }

      const st = vmInst.getStats();
      if (st.maxObservedSteps > maxStepsSeen) maxStepsSeen = st.maxObservedSteps;
    }

    assert.strictEqual(gameEnded, true, `G${g}: Game failed to finish within 4000 steps (turn=${vars.turn}, phase=${vars.phase}, w_pips=${vars.w_pips}, b_pips=${vars.b_pips})`);
    assert.ok(vars.winner === 1 || vars.winner === -1, `G${g}: winner must be 1 or -1`);
    assert.ok([1, 2, 3].includes(vars.win_points), `G${g}: win_points must be 1, 2, or 3`);

    if (vars.winner === 1) {
      ivoryWins++;
      assert.strictEqual(vars.w_off, 15);
      assert.strictEqual(vars.w_wins, prevW + vars.win_points, `G${g}: w_wins must increment by win_points`);
      assert.strictEqual(vars.b_wins, prevB, `G${g}: b_wins must stay unchanged on Ivory win`);
    } else {
      ebonyWins++;
      assert.strictEqual(vars.b_off, 15);
      assert.strictEqual(vars.b_wins, prevB + vars.win_points, `G${g}: b_wins must increment by win_points`);
      assert.strictEqual(vars.w_wins, prevW, `G${g}: w_wins must stay unchanged on Ebony win`);
    }
    if (vars.win_points === 1) singles++;
    else if (vars.win_points === 2) gammons++;
    else backgammons++;
  }

  console.log(`  ✅ 100 Full Simulated Games Completed cleanly!`);
  console.log(`     Ivory: ${ivoryWins} wins | Ebony AI: ${ebonyWins} wins`);
  console.log(`     Scoring breakdown: ${singles} Single, ${gammons} Gammon, ${backgammons} Backgammon`);
  console.log(`     Total Ivory moves: ${totalMoves} | Mid-turn Undo round-trips verified: ${totalUndoTests}`);
  console.log(`     Max observed VM steps in any single call: ${maxStepsSeen} / 80,000 (${((maxStepsSeen / 80000) * 100).toFixed(1)}%)`);
  if (maxStepsSeen > 50000) {
    findings.push(`HIGH STEP USAGE: Peak single-call steps hit ${maxStepsSeen}/80000`);
  }
}

// =========================================================================
// PART 2: ADVERSARIAL RULEBOOK & EDGE-CASE TORTURE TESTS
// =========================================================================
function advTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
  } catch (err: any) {
    console.error(`  ❌ ${name}`);
    console.error('    ', err?.message || err);
    findings.push(`FAIL: ${name} -> ${err?.message || err}`);
  }
}

console.log('\n🔍 Running Adversarial Edge-Case & Torture Checks...\n');

advTest('A. Worst-case 4-move Doubles DFS budget (spread board where max 3 moves exist)', () => {
  const { vmInst, vars } = createBackgammonSession(101);
  // 8 Ivory checkers spread out, all landing spots except 3 moves blocked by Ebony primes
  const pts = new Array(26).fill(0);
  // Put Ivory on 24, 22, 20, 18, 16, 14, 12, 10 (1 each) + 7 on pt 6
  pts[24] = 1; pts[22] = 1; pts[20] = 1; pts[18] = 1;
  pts[16] = 1; pts[14] = 1; pts[12] = 1; pts[10] = 1;
  pts[6] = 7;
  // Block 22-2=20 (wait 20 has Ivory), let's roll (1,1) and block odd points except 19, 17, 15
  pts[23] = -2; pts[21] = -2; pts[19] = 0; pts[17] = 0; pts[15] = 0;
  pts[13] = -2; pts[11] = -2; pts[9] = -2; pts[5] = -2;
  // Only 20->19, 18->17, 16->15 are open (and 19->18, 17->16, 15->14 lead onto Ivory, then 14->13 blocked!).
  // Actually let's make 15->14->13 blocked so max depth is 4? No, 20->19->18->17->16 has depth 4!
  // Let's block 13, 11, 9, 5, 23, 21, 17, 15 so ONLY 20->19->18 (depth 2) + 12->11 blocked.
  // Better: put 15 Ivory on 24, 21, 18, 15, 12, 9, 6 and block 22, 19, 16, 13, 10, 7, 4 with Ebony (-2) -> with (1,1):
  // Every checker can move 1 step (24->23, 21->20, 18->17, 15->14, 12->11, 9->8, 6->5), then ALL 2nd steps are blocked!
  // Wait: there are 7 checkers so 4 different checkers CAN each move 1 step (depth 4)!
  // To force max depth = 3 across MANY branching moves: only 3 checkers can move 1 step, and each has 1 step -> small tree.
  // What about 6 checkers where 5 checkers can move 1 step onto blocked points, except 1 checker can move 2 steps?
  // Still 4 total moves! Wait: if only 3 moves exist total on the whole board with doubles, there can be at most 3 movable checkers total,
  // UNLESS a single stack of 3 checkers moves into a 2-step corridor!
  const ptsTrap = new Array(26).fill(0);
  ptsTrap[24] = 3; // Only 3 checkers on 24; 23 open, 22 blocked (-2)! Wait: 24->23 x3 = 3 moves!
  ptsTrap[22] = -2;
  ptsTrap[1] = 12; // 12 checkers on pt 1 (cannot bear off because pt 24 is occupied!)
  ptsTrap[20] = -13;
  vmInst.call('setTestBoard', ptsTrap, { wo: 0, bo: 0 });
  vmInst.call('setTestDice', 1, 1);
  assertInvariants(vars, vmInst, 'AdvA');
  const st = vmInst.getStats();
  assert.ok(st.lastSteps < 60000, `DFS step count too high: ${st.lastSteps}`);
  assert.strictEqual(vars.hl_24, 1, 'pt 24 must be selectable');
  assert.strictEqual(vars.hl_1, 0, 'pt 1 cannot bear off while pt 24 is occupied');
});

advTest('B. Mandatory Max-Dice Doubles: playing wrong checker yields 2 moves, right checker unlocks 4 moves', () => {
  const { vmInst, vars } = createBackgammonSession(102);
  // Ivory has 1 checker on pt 24, 1 checker on pt 10, 13 borne off? No, keep 13 on pt 1 so no bear-off.
  // Roll (2, 2):
  // - pt 24 can go 24->22->20->18->16 (ALL 4 dice!)
  // - pt 10 can go 10->8, then 6 is BLOCKED (-2)! Wait: if you play 10->8 first, you STILL have 3 dice left on pt 24 (24->22->20->18), total 4!
  // How do you make playing checker A first allow ONLY 2 moves while playing checker B allows 4?
  // Suppose pt 10 has 1 checker, pt 12 has 1 checker, and pt 10 -> 8 -> 6 (blocked at 4), while pt 12 -> 10 -> 8 -> 6 (blocked at 4). Still 4!
  // Only way moving A blocks B is if A IS THE ONLY WAY TO REACH ALL 4, e.g.:
  // 1 checker on pt 9, 1 checker on pt 6, all others on pt 1 (no bear-off). Roll (3, 3):
  // Wait: moving 9->6->3->0? Can't bear off while on 9. Once 9->6 (die 3), allInHome becomes TRUE!
  // Then 6->3, 3->0, 6->3 or 6->0... wait: with (3,3) on 9 & 6:
  // If you move 6->3 first (die 1), then 9->6 (die 2, now all in home!), then 6->3 (die 3), then 3->0 (die 4) -> 4 moves.
  // What if pt 3 is BLOCKED (-2), pt 6 has 1 checker, pt 12 has 1 checker, pt 9 open, pt 6 open, pt 1 has 13 checkers, roll (6, 6)?
  // 12->6 (now allInHome=true!), then 6->0, 6->0 (3 moves!). If you didn't move 12->6, 6->0 is ILLEGAL!
  const pts = new Array(26).fill(0);
  pts[12] = 1;
  pts[6] = 2;
  pts[1] = 12;
  pts[19] = -15;
  vmInst.call('setTestBoard', pts, { wo: 0, bo: 0 });
  vmInst.call('setTestDice', 6, 6);
  // With roll (6,6): pt 6 CANNOT bear off until pt 12 moves 12->6!
  assert.strictEqual(vars.hl_12, 1, 'pt 12 MUST be selectable to enter home');
  assert.strictEqual(vars.hl_6, 0, 'pt 6 MUST NOT be selectable before pt 12 enters home');
  // Click 12 -> 6 (1st die 6), then 6 -> 0 should become legal for remaining 3 dice!
  vmInst.call('onPointClick', '12');
  assert.strictEqual(vars.hl_6, 3, '12->6 must be legal');
  // Also check if direct chained bear-off 12 -> 0 (using 2 dice: 12->6->0) is legal!
  assert.strictEqual(vars.hl_0, 3, 'Chained 12->6->0 bear-off must be legal when 12 is the last outer checker!');
  vmInst.call('onPointClick', '0');
  assert.strictEqual(vars.w_off, 1, 'Chained 12->6->0 must bear off 1 checker');
  assert.strictEqual(vars.moves_left, 2, 'Chained 12->6->0 must consume 2 of the 4 sixes');
  // Undo that chained bear-off!
  const u = vmInst.call('onUndo');
  assert.strictEqual(u.value, true);
  assert.strictEqual(vars.w_off, 0, 'Undo must restore w_off=0');
  assert.strictEqual(vars.moves_left, 4, 'Undo must restore all 4 sixes');
});

advTest('C. Undo after chained move with intermediate HIT restores Ebony blot off the bar', () => {
  const { vmInst, vars } = createBackgammonSession(103);
  const pts = new Array(26).fill(0);
  pts[13] = 1;
  pts[10] = -1; // Ebony blot on 10!
  pts[8] = -2;  // Block 13-5=8 so ONLY path 13->10 (die 3, HIT!) -> 5 (die 5) works!
  pts[1] = 14;
  pts[20] = -12;
  vmInst.call('setTestBoard', pts, { wo: 0, bo: 0 });
  vmInst.call('setTestDice', 3, 5);
  const bPipsBefore = vars.b_pips;
  const wPipsBefore = vars.w_pips;
  // Chain 13 -> 5 (hits blot on 10 using die 3, then lands on 5 using die 5) -> wait: that uses BOTH dice and ends turn!
  // Let's use Doubles (3, 3) with blot on 10 and open 7 so 2 dice remain after chaining 13 -> 7!
  vmInst.call('setTestDice', 3, 3);
  vmInst.call('onPointClick', '13');
  assert.strictEqual(vars.hl_7, 3, 'Chained 13->10(hit)->7 must be highlighted');
  vmInst.call('onPointClick', '7');
  assert.strictEqual(vars.moves_left, 2, '2 dice remain after 2-step chain');
  assert.ok(vars.b_pips > bPipsBefore, 'Hitting blot on 10 must increase Ebony pips (sent to bar)');
  // Undo!
  assert.strictEqual(vmInst.call('onUndo').value, true);
  assert.strictEqual(vars.b_pips, bPipsBefore, 'Undo must restore Ebony blot off the bar back onto pt 10!');
  assert.strictEqual(vars.w_pips, wPipsBefore, 'Undo must restore Ivory checker back onto pt 13!');
  assert.strictEqual(vars.moves_left, 4, 'Undo must restore all 4 dice!');
});

advTest('D. 6+ Checkers on Bar simultaneously — check vertical stacking & no collision with BAR label / opponent', () => {
  const { vmInst, vars } = createBackgammonSession(104);
  const pts = new Array(26).fill(0);
  pts[1] = 8;
  pts[24] = -8;
  vmInst.call('setTestBoard', pts, { wb: 7, bb: 7, wo: 0, bo: 0 });
  // Inspect White bar checker Y coords (indices 8..14) and Black bar checker Y coords (indices 23..29)
  let maxWhiteBarY = 0;
  for (let i = 0; i < 15; i++) {
    if (vars[`c${i}_x`] === 355 && vars[`c${i}_y`] > maxWhiteBarY) {
      maxWhiteBarY = vars[`c${i}_y`];
    }
  }
  let minBlackBarY = 999;
  for (let i = 15; i < 30; i++) {
    if (vars[`c${i}_x`] === 355 && vars[`c${i}_y`] < minBlackBarY) {
      minBlackBarY = vars[`c${i}_y`];
    }
  }
  // White bar checkers should stay above y=232 (BAR label at y=250), Black bar checkers below y=268!
  assert.ok(maxWhiteBarY <= 232, `White bar stack overflows into BAR label/Ebony bar! maxWhiteBarY=${maxWhiteBarY}`);
  assert.ok(minBlackBarY >= 268, `Black bar stack overflows into BAR label/Ivory bar! minBlackBarY=${minBlackBarY}`);
});

advTest('E. 2 Checkers on Bar: cannot chain entered checker before 2nd bar checker enters', () => {
  const { vmInst, vars } = createBackgammonSession(105);
  const pts = new Array(26).fill(0);
  pts[6] = 13;
  pts[1] = -15;
  vmInst.call('setTestBoard', pts, { wb: 2, wo: 0, bo: 0 });
  vmInst.call('setTestDice', 6, 2);
  vmInst.call('onPointClick', '25');
  assert.strictEqual(vars.hl_19, 3, '25->19 (die 6) legal');
  assert.strictEqual(vars.hl_23, 3, '25->23 (die 2) legal');
  assert.strictEqual(vars.hl_17, 0, 'Chained 25->19->17 MUST BE ILLEGAL while 2nd checker is still on Bar!');
});

advTest('F. Single playable die MUST force higher die (neither die allows follow-up)', () => {
  const { vmInst, vars } = createBackgammonSession(106);
  const pts = new Array(26).fill(0);
  pts[12] = 1; // Only movable checker
  pts[1] = 14; // Locked in home (cannot bear off while 12 occupied)
  pts[9] = 0;  // 12-3 = 9 open
  pts[7] = 0;  // 12-5 = 7 open
  pts[4] = -2; // 12-3-5 = 4 BLOCKED! So playing 3 blocks 5, and playing 5 blocks 3!
  pts[19] = -13;
  vmInst.call('setTestBoard', pts, { wo: 0, bo: 0 });
  vmInst.call('setTestDice', 3, 5);
  vmInst.call('onPointClick', '12');
  assert.strictEqual(vars.hl_7, 3, 'Higher die 5 (12->7) MUST be legal');
  assert.strictEqual(vars.hl_9, 0, 'Lower die 3 (12->9) MUST BE ILLEGAL when only 1 die can be played');
});

advTest('G. Mandatory both-dice rule: playing higher die first blocks lower die -> MUST play lower die first', () => {
  const { vmInst, vars } = createBackgammonSession(107);
  const pts = new Array(26).fill(0);
  pts[12] = 1;
  pts[1] = 14;
  pts[9] = 0;  // 12-3=9 open
  pts[7] = -2; // 12-5=7 blocked -> wait, better: make BOTH 12->7 and 12->9 open, but on 2 checkers!
  // Checker A on 12, Checker B on 7. Roll (5, 3):
  // - Block 4 (-2) and block 2 (-2), leave 9 (0) and 6 (0) open... wait:
  // Checker A on 10, Checker B on 6. Roll (4, 2):
  // - If A moves 4 (10->6), then can move 6->4 (die 2) -> both work.
  // Standard trap: 1 checker on pt 20, 1 checker on pt 7, 13 on pt 1.
  // Roll (6, 2):
  // - Block pt 18 (-2), pt 12 (-2), pt 1 (-2? no pt 1 has Ivory!). Wait: block pt 5 (-2), block pt 14 (-2)? No:
  // Leave pt 14 (20-6=14) OPEN, block pt 12 (14-2=12) (-2), block pt 5 (7-2=5) (-2)!
  // Wait: then if you play 6 on pt 20 (20->14), NO checker can play 2 (14->12 blocked, 7->5 blocked)!
  // Instead, if you play 6 on pt 7 (7->1, Ivory), NO checker can play 2 (20->18 blocked)!
  // Make pt 18 OPEN, pt 12 OPEN, pt 14 OPEN, pt 5 BLOCKED, pt 8 BLOCKED?
  // Let's make 1 single checker on pt 12 (others on pt 1), roll (5, 3):
  // - pt 9 (12-3) OPEN, pt 7 (12-5) OPEN? No, 9-5=4 and 7-3=4 are the same!
  // With TWO checkers (A on pt 12, B on pt 8), roll (5, 3):
  // - Block pt 5 (8-3) = -2, block pt 3 (8-5) = -2, block pt 4 (12-3-5) = -2!
  // Wait: if B can't move at all, only A moves.
  // Make B able to move 5 ONLY after A? No, B can't depend on A.
  // When DOES order matter between 2 checkers? When checker A LANDS on a point that doesn't block B — checkers never block your own checkers!
  // Order matters for a SINGLE checker when one intermediate point is blocked, OR when bringing last checker into home!
  // YES! Bringing last checker into home:
  // Checker A on pt 8, Checker B on pt 3, 13 borne off. Roll (5, 4):
  // - Play 4 on pt 8 (8->4): now all in home, highest is 4, play 5 on pt 4 (4->0) -> BOTH DICE USED!
  // - Play 5 on pt 8 (8->3): now all in home, highest is 3, play 4 on pt 3 (3->0) -> BOTH DICE USED!
  // - What if Checker A is on pt 9, Checker B on pt 2, 13 borne off, roll (5, 4)?
  //   - Play 4 on pt 9 (9->5): all in home! Then play 5 on pt 5 (5->0) -> BOTH DICE USED!
  //   - Play 5 on pt 9 (9->4): all in home! Then play 4 on pt 4 (4->0) -> BOTH DICE USED!
  // - What if Checker A is on pt 8, Checker B on pt 4, pt 3 BLOCKED (-2), pt 2 BLOCKED (-2), pt 1 BLOCKED (-2), roll (4, 1)?
  //   - Play 4 on pt 8 (8->4): allInHome=true! Then die 1: 4->3 BLOCKED! ONLY 1 DIE USED!
  //   - Wait: what about play 4 on pt 4 -> illegal (8 still out)!
  // - What if Checker A is on pt 7, Checker B on pt 6, pt 5 BLOCKED (-2), pt 4 BLOCKED (-2), pt 2 BLOCKED (-2), pt 1 BLOCKED (-2), roll (3, 1)?
  //   - Play 1 on pt 7 (7->6): allInHome=true! Then die 3: 6->3 OPEN -> BOTH DICE USED!
  //   - Play 3 on pt 7 (7->4): BLOCKED! Play 3 on pt 6 (6->3): then die 1 on pt 7 (7->6) -> BOTH DICE USED!
  // - Here is the REAL classic 2-checker mandatory both-dice trap:
  //   Checker A on pt 8, Checker B on pt 5, pt 6 OPEN, pt 3 BLOCKED (-2), pt 4 BLOCKED (-2), pt 2 BLOCKED (-2), pt 1 BLOCKED (-2), roll (5, 2):
  //   - If you play 2 on pt 8 (8->6): now allInHome=true! Then die 5 on pt 6 -> 6-5=1 BLOCKED! Die 5 on pt 5 -> 5-5=0 BEARS OFF! BOTH DICE USED!
  //   - Wait: what if Checker B is on pt 6, pt 4 BLOCKED (-2), pt 1 BLOCKED (-2), Checker A on pt 8, roll (5, 2)?
  //     - Play 2 on pt 8 (8->6): allInHome=true, die 5 on pt 6 -> 6-5=1 BLOCKED! (Only 1 die!)
  //     - Wait: if you play 5 on pt 8 (8->3, OPEN!): allInHome=true, then die 2 on pt 3 (3->1 BLOCKED), die 2 on pt 6 (6->4 BLOCKED) -> Only 1 die!
  //   - Flip it: Checker A on pt 8, Checker B on pt 4, pt 6 OPEN, pt 3 OPEN, pt 2 BLOCKED (-2), pt 1 BLOCKED (-2), roll (5, 2), 13 borne off:
  //     - Move 5 on pt 8 (8->3): allInHome=true, highest=4, die 2 on 4->2 BLOCKED, die 2 on 3->1 BLOCKED -> ONLY 1 DIE!
  //     - Move 2 on pt 8 (8->6): allInHome=true, highest=6, die 5 on 6->1 BLOCKED, die 5 on 4->0 ILLEGAL (6 is higher)! -> ONLY 1 DIE!
  //   - Make Checker B on pt 5 instead, pt 3 OPEN, pt 6 OPEN, pt 2 BLOCKED, pt 1 BLOCKED, roll (5, 2):
  //     - Move 5 on pt 8 (8->3): allInHome=true, highest=5, die 2 on 5->3 OPEN! -> BOTH DICE!
  //     - Move 2 on pt 8 (8->6): allInHome=true, highest=6, die 5 on 6->1 BLOCKED, die 5 on 5->0 (EXACT!) -> BOTH DICE!
  //   - Make Checker B on pt 5, pt 3 BLOCKED (-2), pt 4 BLOCKED (-2), pt 1 BLOCKED (-2), Checker A on pt 7, roll (5, 1):
  //     - Move 1 on pt 7 (7->6): allInHome=true! Die 5 on pt 5 -> 5-5=0 (EXACT BEAR-OFF!) -> BOTH DICE!
  //     - Move 5 on pt 7 (7->2): allInHome=true! Die 1 on pt 2 -> 2-1=1 BLOCKED! Die 1 on pt 5 -> 5-1=4 BLOCKED! -> ONLY 1 DIE!
  //     - Move 1 on pt 5 (5->4): BLOCKED!
  //   BINGO!! THAT'S THE EXACT TRAP: 7->2 (die 5, HIGHER die!) only allows 1 die, whereas 7->6 (die 1, LOWER die!) unlocks 5->0 (BOTH dice)!
  const trap = new Array(26).fill(0);
  trap[7] = 1;
  trap[5] = 1;
  trap[4] = -2;
  trap[1] = -2;
  trap[20] = -11;
  vmInst.call('setTestBoard', trap, { wo: 13, bo: 0 });
  vmInst.call('setTestDice', 5, 1);
  vmInst.call('onPointClick', '7');
  assert.strictEqual(vars.hl_6, 3, 'Lower die 1 (7->6) MUST be legal because it unlocks 5->0 (both dice)');
  assert.strictEqual(vars.hl_2, 0, 'Higher die 5 (7->2) MUST BE ILLEGAL because it strands die 1!');
});

advTest('H. Multiple consecutive Undos during Doubles (4 -> 3 -> 2 -> 1 -> undo x3 -> 4)', () => {
  const { vmInst, vars } = createBackgammonSession(108);
  vmInst.call('setTestDice', 2, 2);
  const startSnap = snapshotVisuals(vars);
  // Make 3 separate single-die moves: 24->22, 22->20, 13->11
  vmInst.call('onPointClick', '24');
  vmInst.call('onPointClick', '22');
  assert.strictEqual(vars.moves_left, 3);
  vmInst.call('onPointClick', '22');
  vmInst.call('onPointClick', '20');
  assert.strictEqual(vars.moves_left, 2);
  vmInst.call('onPointClick', '13');
  vmInst.call('onPointClick', '11');
  assert.strictEqual(vars.moves_left, 1);
  assert.strictEqual(vars.can_undo, 1);
  // Undo all 3 moves back to start of turn!
  assert.strictEqual(vmInst.call('onUndo').value, true);
  assert.strictEqual(vars.moves_left, 2);
  assert.strictEqual(vmInst.call('onUndo').value, true);
  assert.strictEqual(vars.moves_left, 3);
  assert.strictEqual(vmInst.call('onUndo').value, true);
  assert.strictEqual(vars.moves_left, 4);
  assert.strictEqual(vars.can_undo, 0);
  assert.strictEqual(vmInst.call('onUndo').value, false, '4th undo must return false when stack empty');
  assert.deepStrictEqual(snapshotVisuals(vars), startSnap, 'Unwinding 3 doubles moves must match exact start state');
});

advTest('I. SVG HUD text consistency & clickability check', () => {
  const svg = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.svg'), 'utf8');
  const ast = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  // Check every clickable selector in backgammon.ast exists in backgammon.svg
  const idTargets = [...ast.matchAll(/:target\s+"#([a-zA-Z0-9_-]+)"/g)].map(m => m[1]);
  for (const id of idTargets) {
    if (id.includes('{{')) continue;
    assert.ok(svg.includes(`id="${id}"`), `Missing SVG element #${id} referenced by backgammon.ast`);
  }
  // Check all 30 checkers chk-0..chk-29 and highlights hl-0..hl-26 + hl-bbar + btn-difficulty exist
  for (let i = 0; i < 30; i++) assert.ok(svg.includes(`id="chk-${i}"`), `Missing #chk-${i}`);
  for (let p = 0; p <= 26; p++) assert.ok(svg.includes(`id="hl-${p}"`), `Missing #hl-${p}`);
  assert.ok(svg.includes('id="hl-bbar"'), 'Missing #hl-bbar');
  assert.ok(svg.includes('id="btn-difficulty"'), 'Missing #btn-difficulty');
});

advTest('J. Difficulty tiers (Easy / Hard) & 2-Player Pass & Play (Ebony roll, bar re-entry, bear-off, Undo)', () => {
  const { vmInst, vars } = createBackgammonSession(109);
  // Test Easy (1) and Hard (3) AI execute cleanly
  for (const lvl of [1, 3]) {
    vars.ai_level = lvl;
    vmInst.call('onDifficultyChange');
    vmInst.call('setTestAiDice', 6, 4);
    vmInst.step(1.0);
    vmInst.step(1.0);
    assertInvariants(vars, vmInst, `DiffLvl${lvl}`);
  }

  // Test 2-Player Pass & Play (ai_level = 0)
  const pts = new Array(26).fill(0);
  pts[1] = 1; // 1 Ivory checker left
  pts[22] = -1; // 1 Ebony checker ready to bear off with 3+
  vmInst.call('setTestBoard', pts, { wo: 14, bo: 14, turn: -1 });
  vars.ai_level = 0;
  vmInst.call('onDifficultyChange');
  assert.strictEqual(vars.turn, -1);
  assert.strictEqual(vars.phase, 0, 'Switching to 2P on unrolled Ebony turn puts Ebony in human roll phase 0');
  // Tick must NOT auto-roll for Ebony in 2P mode
  vmInst.step(2.0);
  assert.strictEqual(vars.phase, 0, 'AI must NOT auto-roll in 2P mode');
  // P2 clicks ROLL -> enters phase 1 (or finishes if blocked; here Ebony on pt 22 is never blocked!)
  vmInst.call('onRoll');
  assert.strictEqual(vars.phase, 1, 'P2 onRoll enters human move phase 1');
  assert.strictEqual(vars.hl_22, 1, 'Ebony checker on pt 22 must be highlighted green for P2');

  // Test Ebony Bar re-entry via clicking Central Bar (data-pt="25") in 2P mode
  const barPts = new Array(26).fill(0);
  barPts[6] = 15;
  barPts[19] = -14;
  vmInst.call('setTestBoard', barPts, { wb: 0, bb: 1, wo: 0, bo: 0, turn: -1 });
  vars.ai_level = 0;
  vmInst.call('onDifficultyChange');
  vmInst.call('onRoll');
  assert.strictEqual(vars.hl_bbar, 2, 'Ebony Bar must auto-select & light up #hl-bbar (not #hl-0)');
  assert.strictEqual(vars.hl_0, 0, 'Ivory Bear-Off #hl-0 must NOT light up for Ebony Bar');

  // Test Ebony human bear-off win via clicking Black Bear-Off Tray (data-pt="26")
  const winPts = new Array(26).fill(0);
  winPts[1] = 15;
  winPts[24] = -1;
  vmInst.call('setTestBoard', winPts, { wo: 0, bo: 14, turn: -1 });
  vars.ai_level = 0;
  vmInst.call('onDifficultyChange');
  vmInst.call('onRoll'); // Any roll 1..6 bears off from pt 24!
  vmInst.call('onPointClick', '24');
  assert.strictEqual(vars.hl_26, 3, 'Black Bear-Off Tray #hl-26 must highlight cyan as legal target');
  vmInst.call('onPointClick', '26');
  assert.strictEqual(vars.winner, -1, 'Ebony must win in 2P mode');
  assert.strictEqual(vars.win_headline, 'EBONY WINS!', '2P headline must read EBONY WINS! without (AI)');
});

console.log('\n=============================================================');
if (findings.length === 0) {
  console.log('🎉 WAR GAME PASSED WITH 0 ERRORS & 0 ANOMALIES!');
} else {
  console.log(`⚠️  WAR GAME FOUND ${findings.length} ISSUE(S):`);
  for (const f of findings) console.log('   •', f);
  process.exitCode = 1;
}
console.log('=============================================================\n');
