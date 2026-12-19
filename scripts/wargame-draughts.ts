/**
 * scripts/wargame-draughts.ts
 *
 * Adversarial War-Game & Monte Carlo Stress Harness for English Draughts (.ast + .astb + ASTScriptVM).
 * Tests SVG/AST target integrity, mandatory captures, multi-jump chains, promotion-ends-turn,
 * King movement/jumps, capture & blockade win states, 40-move draw rule, Undo/Hint/Match scoring,
 * and 40 full simulated games (random + minimax vs minimax) within the 80k VM step budget.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';
import { hasBalancedParens } from '../src/engine/nanoRemixCopilot';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDraughtsSession(seed = 42) {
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

  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'draughts.ast'), 'utf8');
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
  assert.strictEqual(mounted, true, 'Draughts script must mount');
  return { vmInst, engine, vars, rng };
}

function assertInvariants(vars: Record<string, any>, vmInst: any, ctxLabel: string) {
  const stats = vmInst.getStats();
  assert.strictEqual(stats.errors, 0, `[${ctxLabel}] VM runtime error: ${stats.lastError}`);
  assert.ok(vars.w_rem >= 0 && vars.w_rem <= 12, `[${ctxLabel}] Invalid w_rem=${vars.w_rem}`);
  assert.ok(vars.b_rem >= 0 && vars.b_rem <= 12, `[${ctxLabel}] Invalid b_rem=${vars.b_rem}`);
  assert.ok(vars.w_kings >= 0 && vars.w_kings <= vars.w_rem, `[${ctxLabel}] w_kings=${vars.w_kings} > w_rem=${vars.w_rem}`);
  assert.ok(vars.b_kings >= 0 && vars.b_kings <= vars.b_rem, `[${ctxLabel}] b_kings=${vars.b_kings} > b_rem=${vars.b_rem}`);
  assert.ok(vars.no_progress >= 0 && vars.no_progress <= 80, `[${ctxLabel}] Invalid no_progress=${vars.no_progress}`);
  assert.ok([-1, 0, 1, 2].includes(vars.winner), `[${ctxLabel}] Invalid winner=${vars.winner}`);

  let onBoardW = 0;
  let onBoardB = 0;
  for (let i = 0; i < 12; i++) {
    const x = vars[`c${i}_x`];
    const y = vars[`c${i}_y`];
    if (x >= 180) {
      assert.ok(x >= 200 && x <= 525, `[${ctxLabel}] Ivory chk-${i} x out of board: ${x}`);
      assert.ok(y >= 80 && y <= 410, `[${ctxLabel}] Ivory chk-${i} y out of board: ${y}`);
      onBoardW++;
    }
  }
  for (let i = 12; i < 24; i++) {
    const x = vars[`c${i}_x`];
    const y = vars[`c${i}_y`];
    if (x >= 180) {
      assert.ok(x >= 200 && x <= 525, `[${ctxLabel}] Ebony chk-${i} x out of board: ${x}`);
      assert.ok(y >= 80 && y <= 410, `[${ctxLabel}] Ebony chk-${i} y out of board: ${y}`);
      onBoardB++;
    }
  }
  assert.strictEqual(onBoardW, vars.w_rem, `[${ctxLabel}] Visible Ivory pieces (${onBoardW}) !== w_rem (${vars.w_rem})`);
  assert.strictEqual(onBoardB, vars.b_rem, `[${ctxLabel}] Visible Ebony pieces (${onBoardB}) !== b_rem (${vars.b_rem})`);
}

console.log('\n⚔️  WAR-GAMING ENGLISH DRAUGHTS CARTRIDGE...\n');

const findings: string[] = [];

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

// =========================================================================
// PART 1: RULEBOOK, SVG INTEGRITY & WIN/DRAW EDGE-CASE SUITE
// =========================================================================
advTest('1. SVG & AST structural integrity (closed SVG, balanced AST, all #ids present)', () => {
  const svg = fs.readFileSync(path.join(CARTRIDGES_DIR, 'draughts.svg'), 'utf8');
  const ast = fs.readFileSync(path.join(CARTRIDGES_DIR, 'draughts.ast'), 'utf8');
  assert.ok(svg.trim().endsWith('</svg>'), 'draughts.svg must end with </svg>');
  assert.ok(hasBalancedParens(ast), 'draughts.ast must have balanced parentheses');

  const idTargets = [...ast.matchAll(/:target\s+"#([a-zA-Z0-9_-]+)"/g)].map(m => m[1]);
  for (const id of idTargets) {
    if (id.includes('{{')) continue;
    assert.ok(svg.includes(`id="${id}"`), `Missing SVG element #${id} referenced by draughts.ast`);
  }
  for (let i = 0; i < 24; i++) {
    assert.ok(svg.includes(`id="chk-${i}"`), `Missing #chk-${i}`);
    assert.ok(svg.includes(`id="chk-${i}-king"`), `Missing #chk-${i}-king`);
  }
  for (let s = 0; s < 64; s++) {
    assert.ok(svg.includes(`id="sq-${s}"`), `Missing #sq-${s}`);
    assert.ok(svg.includes(`id="hl-${s}"`), `Missing #hl-${s}`);
  }
});

advTest('2. Initial setup: 12 vs 12 on dark squares, Ivory moves first', () => {
  const { vmInst, vars } = createDraughtsSession(1);
  assertInvariants(vars, vmInst, 'Init');
  assert.strictEqual(vars.w_rem, 12);
  assert.strictEqual(vars.b_rem, 12);
  assert.strictEqual(vars.w_kings, 0);
  assert.strictEqual(vars.b_kings, 0);
  assert.strictEqual(vars.turn, 1);
  assert.strictEqual(vars.winner, 0);
  assert.strictEqual(vars.no_progress, 0);
  // Row 5 dark squares (40, 42, 44, 46) must be movable (hl=1)
  for (const sq of [40, 42, 44, 46]) {
    assert.strictEqual(vars[`hl_${sq}`], 1, `Opening piece sq-${sq} must be highlighted`);
  }
});

advTest('3. Mandatory capture enforcement, auto-select forced jumper & direct target click', () => {
  const { vmInst, vars } = createDraughtsSession(2);
  const grid = new Array(64).fill(0);
  grid[42] = 1; // Ivory man on C3 (can jump 35 -> 28)
  grid[35] = -1; // Ebony man on D4
  grid[46] = 1; // Ivory man on G3 (has quiet step, NO jump)
  grid[10] = -1; // Extra Ebony piece so game continues
  vmInst.call('setTestBoard', grid, { turn: 1 });

  assert.strictEqual(vars.hl_42, 1, 'Jumper C3 (42) must be highlighted');
  assert.strictEqual(vars.hl_46, 0, 'Non-jumper G3 (46) MUST NOT be selectable when jump exists');

  // Clicking non-jumper G3 warns AND auto-selects the single forced jumper C3 -> lights E5 cyan!
  vmInst.call('onSquareClick', '46');
  assert.ok(/mandatory jump/i.test(String(vars.status_msg)), `Expected mandatory jump nudge, got: ${vars.status_msg}`);
  assert.strictEqual(vars.hl_42, 2, 'Single forced jumper C3 (42) auto-selects in gold');
  assert.strictEqual(vars.hl_28, 3, 'Jump landing E5 (28) immediately lights up cyan');
  assert.strictEqual(vars.hl_33, 0, 'Quiet step B4 (33) must be forbidden during mandatory capture');

  // Clicking E5 (28) executes jump C3 -> E5 capturing D4 (35)
  vmInst.call('onSquareClick', '28');
  assert.strictEqual(vars.b_rem, 1, 'Ebony man on D4 must be captured');
  assert.strictEqual(vars.turn, -1, 'Turn passes to Ebony after single jump');

  // Direct destination-square click (exact screenshot scenario: E1 -> C3 over D2 without clicking E1 first)
  const gShot = new Array(64).fill(0);
  gShot[60] = 1;  // E1 Ivory
  gShot[58] = 1;  // C1 Ivory (blocked by E3)
  gShot[44] = 1;  // E3 Ivory
  gShot[51] = -1; // D2 Ebony
  gShot[3] = -1;  // D8 Ebony
  vmInst.call('setTestBoard', gShot, { turn: 1 });
  assert.strictEqual(vars.hl_60, 1, 'E1 (60) is the sole forced jumper');
  // Clicking C3 (42) directly without selecting E1 first must execute E1 -> C3 immediately!
  vmInst.call('onSquareClick', '42');
  assert.strictEqual(vars.b_rem, 1, 'Direct click on C3 must capture D2 immediately');
  assert.strictEqual(vars.turn, -1, 'Turn must pass to Ebony after direct C3 capture');
});

advTest('4. Multi-jump chain locks jumping piece until chain completes', () => {
  const { vmInst, vars } = createDraughtsSession(3);
  const grid = new Array(64).fill(0);
  grid[49] = 1; // B2
  grid[42] = -1; // C3
  grid[28] = -1; // E5
  grid[1] = -1;  // Extra Ebony piece on B8
  vmInst.call('setTestBoard', grid, { turn: 1 });

  // Jump 1: B2 (49) -> D4 (35) capturing C3 (42)
  vmInst.call('onSquareClick', '49');
  vmInst.call('onSquareClick', '35');
  assert.strictEqual(vars.turn, 1, 'Must remain Ivory turn mid-multi-jump');
  assert.strictEqual(vars.locked_from, 35, 'Must lock jumping piece on D4 (35)');
  assert.strictEqual(vars.hl_21, 3, 'Second jump target F6 (21) must be highlighted');

  // Undo must be blocked mid-multi-jump
  assert.strictEqual(vmInst.call('onUndo').value, false, 'Undo forbidden mid-multi-jump');

  // Jump 2: D4 (35) -> F6 (21) capturing E5 (28)
  vmInst.call('onSquareClick', '21');
  assert.strictEqual(vars.locked_from, -1);
  assert.strictEqual(vars.b_rem, 1);
  assert.strictEqual(vars.turn, -1);
});

advTest('5. English Draughts crowning rule: promotion immediately ends turn even with follow-up jump', () => {
  const { vmInst, vars } = createDraughtsSession(4);
  const grid = new Array(64).fill(0);
  grid[17] = 1; // B6 Ivory man
  grid[10] = -1; // C7 Ebony man -> jump to D8 (3) crowns King!
  grid[12] = -1; // E7 Ebony man -> if Kings could continue jumping after crowning, D8 could jump E7->F6 (21)
  vmInst.call('setTestBoard', grid, { turn: 1 });

  vmInst.call('onSquareClick', '17');
  vmInst.call('onSquareClick', '3');
  assert.strictEqual(vars.w_kings, 1, 'Ivory man must be crowned King on D8');
  assert.strictEqual(vars.locked_from, -1, 'Crowning MUST end turn immediately in English Draughts');
  assert.strictEqual(vars.turn, -1, 'Turn must pass to Ebony after crowning');
  assert.ok(/crowned king/i.test(String(vars.status_msg)), `Expected crowning feedback, got: ${vars.status_msg}`);
});

advTest('6. King moves & jumps backwards cleanly', () => {
  const { vmInst, vars } = createDraughtsSession(5);
  const grid = new Array(64).fill(0);
  grid[19] = 2;  // D6 Ivory King
  grid[28] = -1; // E5 Ebony man (diagonal down-right!)
  grid[1] = -1;  // Extra Ebony piece
  vmInst.call('setTestBoard', grid, { turn: 1 });

  vmInst.call('onSquareClick', '19');
  assert.strictEqual(vars.hl_37, 3, 'King on D6 (19) must be able to jump backwards to F4 (37)');
  vmInst.call('onSquareClick', '37');
  assert.strictEqual(vars.b_rem, 1);
  assert.strictEqual(vars.w_kings, 1);
});

advTest('7. Win by capturing last opponent piece (Ivory & Ebony)', () => {
  // Ivory wins by capture
  const s1 = createDraughtsSession(6);
  const g1 = new Array(64).fill(0);
  g1[42] = 1;
  g1[35] = -1;
  s1.vmInst.call('setTestBoard', g1, { turn: 1 });
  s1.vmInst.call('onSquareClick', '42');
  s1.vmInst.call('onSquareClick', '28');
  assert.strictEqual(s1.vars.winner, 1, 'Ivory must win when last Ebony piece is captured');
  assert.strictEqual(s1.vars.w_wins, 1);
  assert.strictEqual(s1.vars.win_headline, 'IVORY WINS!');

  // Ebony wins by capture
  const s2 = createDraughtsSession(7);
  const g2 = new Array(64).fill(0);
  g2[28] = -1;
  g2[35] = 1;
  s2.vmInst.call('setTestBoard', g2, { turn: -1 });
  s2.vmInst.call('onAiStep');
  assert.strictEqual(s2.vars.winner, -1, 'Ebony must win when last Ivory piece is captured');
  assert.strictEqual(s2.vars.b_wins, 1);
  assert.strictEqual(s2.vars.win_headline, 'EBONY (AI) WINS!');
});

advTest('8. Win by blockade (opponent still has pieces, 0 legal moves)', () => {
  const { vmInst, vars } = createDraughtsSession(8);
  const grid = new Array(64).fill(0);
  // Ebony man pinned on A1? No, Ebony moves DOWN (row + 1), so pin Ebony man on H6 (23):
  // Only down-left square is G5 (30); jump landing is F4 (37). Put Ivory on F4 (37) and Ivory moves to G5 (30)!
  grid[23] = -1; // H6 Ebony man (can only move down-left to G5=30)
  grid[39] = 1;  // H4 Ivory man -> steps up-left to G5 (30)
  grid[37] = 1;  // F4 Ivory man -> blocks jump H6->F4!
  vmInst.call('setTestBoard', grid, { turn: 1 });

  vmInst.call('onSquareClick', '39');
  vmInst.call('onSquareClick', '30');
  assert.strictEqual(vars.b_rem, 1, 'Ebony still has 1 piece on board');
  assert.strictEqual(vars.winner, 1, 'Ivory must win immediately by blockade!');
  assert.ok(/blocked/i.test(String(vars.win_subtext)), `Expected blockade subtext, got: ${vars.win_subtext}`);
});

advTest('9. Draw by 40-move / 80-ply quiet King rule + counter reset on man move', () => {
  const { vmInst, vars } = createDraughtsSession(9);
  const grid = new Array(64).fill(0);
  grid[56] = 2; // A1 Ivory King
  grid[7] = -2; // H8 Ebony King
  vmInst.call('setTestBoard', grid, { turn: 1, noProgress: 79 });

  // 80th quiet king ply -> triggers Draw!
  vmInst.call('onSquareClick', '56');
  vmInst.call('onSquareClick', '49');
  assert.strictEqual(vars.winner, 2, '80th quiet king ply must trigger winner=2 (Draw)');
  assert.strictEqual(vars.d_draws, 1, 'd_draws must increment');
  assert.strictEqual(vars.win_headline, 'DRAW GAME!');
  assert.strictEqual(vars.draw_clock_txt, '40 / 40 moves');

  // Reset score zeroes wins & draws
  vmInst.call('onResetScore');
  assert.strictEqual(vars.w_wins, 0);
  assert.strictEqual(vars.b_wins, 0);
  assert.strictEqual(vars.d_draws, 0);
  assert.strictEqual(vars.winner, 0);

  // Moving a man resets noProgress back to 0
  const g2 = new Array(64).fill(0);
  g2[56] = 1; // A1 Ivory MAN
  g2[7] = -2; // H8 Ebony King
  vmInst.call('setTestBoard', g2, { turn: 1, noProgress: 70 });
  vmInst.call('onSquareClick', '56');
  vmInst.call('onSquareClick', '49');
  assert.strictEqual(vars.no_progress, 0, 'Advancing a man must reset 40-move draw clock to 0');
});

advTest('10. Undo restores board & noProgress; Hint highlights valid move', () => {
  const { vmInst, vars } = createDraughtsSession(10);
  const grid = new Array(64).fill(0);
  grid[56] = 2; // A1 Ivory King
  grid[7] = -2; // H8 Ebony King
  vmInst.call('setTestBoard', grid, { turn: 1, noProgress: 12 });

  vmInst.call('onHint');
  assert.strictEqual(vars.hl_56, 4, 'Hint highlights source square with hint state (4)');
  assert.ok(/hint:/i.test(String(vars.status_msg)));

  // Move King A1 -> B2, let AI respond, then Undo back to start of Ivory's turn!
  vmInst.call('onSquareClick', '49');
  assert.strictEqual(vars.no_progress, 13);
  vmInst.call('onAiStep');
  assert.strictEqual(vars.turn, 1);
  assert.strictEqual(vars.no_progress, 14);
  assert.strictEqual(vars.can_undo, 1);

  const u = vmInst.call('onUndo');
  assert.strictEqual(u.value, true, 'Undo must succeed on Ivory turn');
  assert.strictEqual(vars.no_progress, 12, 'Undo must restore exact noProgress clock');
  assert.strictEqual(vars.can_undo, 0);
});

// =========================================================================
// PART 2: 40 FULL SIMULATED GAMES (MINIMAX & RANDOM IVORY vs MINIMAX EBONY)
// =========================================================================
console.log('\n🤖 Running 40 Full Simulated Games (20 Random + 20 Minimax-Hint vs Minimax AI)...\n');
{
  const { vmInst, vars, rng } = createDraughtsSession(20261217);
  let ivoryWins = 0;
  let ebonyWins = 0;
  let draws = 0;
  let totalPlies = 0;
  let maxStepsSeen = 0;

  for (let g = 1; g <= 40; g++) {
    const useSmartIvory = g > 20;
    const prevW = vars.w_wins;
    const prevB = vars.b_wins;
    const prevD = vars.d_draws;
    if (g > 1) vmInst.call('onNewGame');
    assertInvariants(vars, vmInst, `G${g}:init`);

    let guard = 0;
    while (vars.winner === 0 && guard < 600) {
      guard++;
      if (vars.turn === 1) {
        if (useSmartIvory) {
          // Use onHint() to ask minimax for Ivory's best move, then execute it via click!
          vmInst.call('onHint');
          const dests: number[] = [];
          const m = /->\s*([A-H][1-8])/i.exec(String(vars.status_msg));
          if (m) {
            const col = m[1].toUpperCase().charCodeAt(0) - 65;
            const row = 8 - parseInt(m[1][1], 10);
            const hintedDst = row * 8 + col;
            if (vars[`hl_${hintedDst}`] === 4) dests.push(hintedDst);
          }
          for (let s = 0; s < 64; s++) {
            if (vars[`hl_${s}`] === 3) dests.push(s);
          }
          assert.ok(dests.length > 0, `G${g}: Smart Ivory hint must yield >= 1 legal target`);
          // Pick the hinted destination (or first legal target)
          vmInst.call('onSquareClick', String(dests[0]));
        } else {
          // Random legal move via click path
          const sources: number[] = [];
          for (let s = 0; s < 64; s++) {
            if (vars[`hl_${s}`] === 1 || vars[`hl_${s}`] === 2) sources.push(s);
          }
          assert.ok(sources.length > 0, `G${g}: Ivory turn must have >= 1 selectable source`);
          const chosenSrc = sources[Math.floor(rng() * sources.length)];
          if (vars[`hl_${chosenSrc}`] !== 2) {
            vmInst.call('onSquareClick', String(chosenSrc));
          }
          const dests: number[] = [];
          for (let s = 0; s < 64; s++) {
            if (vars[`hl_${s}`] === 3) dests.push(s);
          }
          assert.ok(dests.length > 0, `G${g}: Selected Ivory sq-${chosenSrc} must have >= 1 target`);
          const chosenDest = dests[Math.floor(rng() * dests.length)];
          vmInst.call('onSquareClick', String(chosenDest));
        }
        totalPlies++;
        assertInvariants(vars, vmInst, `G${g}:ivory#${guard}`);
      } else {
        vmInst.step(0.6);
        totalPlies++;
        assertInvariants(vars, vmInst, `G${g}:ebony#${guard}`);
      }
      const st = vmInst.getStats();
      if (st.maxObservedSteps > maxStepsSeen) maxStepsSeen = st.maxObservedSteps;
    }

    assert.ok(vars.winner !== 0, `G${g}: Game failed to reach win/draw within 600 steps (w=${vars.w_rem}, b=${vars.b_rem}, noProg=${vars.no_progress})`);
    if (vars.winner === 1) {
      ivoryWins++;
      assert.strictEqual(vars.w_wins, prevW + 1);
    } else if (vars.winner === -1) {
      ebonyWins++;
      assert.strictEqual(vars.b_wins, prevB + 1);
    } else if (vars.winner === 2) {
      draws++;
      assert.strictEqual(vars.d_draws, prevD + 1);
    }
  }

  console.log(`  ✅ 40 Full Simulated Draughts Games Completed cleanly!`);
  console.log(`     Ivory wins: ${ivoryWins} | Ebony AI wins: ${ebonyWins} | Draws (40-move): ${draws}`);
  console.log(`     Total plies played: ${totalPlies}`);
  console.log(`     Max observed VM steps in any single call: ${maxStepsSeen} / 50,000 (${((maxStepsSeen / 50000) * 100).toFixed(1)}%)`);
  if (maxStepsSeen > 45000) {
    findings.push(`HIGH STEP USAGE: Peak single-call steps hit ${maxStepsSeen}/50000`);
  }
}

advTest('11. Difficulty tiers (Easy / Hard) & 2-Player Pass & Play (Ebony human moves, Undo, Win)', () => {
  const { vmInst, vars } = createDraughtsSession(77);
  // Easy AI (ai_level = 1)
  vars.ai_level = 1;
  vmInst.call('onDifficultyChange');
  assert.ok(/easy/i.test(String(vars.status_msg)), `Expected Easy mode status, got: ${vars.status_msg}`);
  vmInst.call('onSquareClick', '40');
  vmInst.call('onSquareClick', '33');
  assert.strictEqual(vars.turn, -1);
  vmInst.step(0.6);
  assert.strictEqual(vars.turn, 1, 'Easy AI must complete its turn cleanly');

  // Hard AI (ai_level = 3) step budget check across 8 full plies
  vars.ai_level = 3;
  vmInst.call('onDifficultyChange');
  assert.ok(/hard/i.test(String(vars.status_msg)), `Expected Hard mode status, got: ${vars.status_msg}`);
  for (let p = 0; p < 6 && vars.winner === 0; p++) {
    if (vars.turn === 1) {
      vmInst.call('onHint');
      let dst = -1;
      const hm = /->\s*([A-H][1-8])/i.exec(String(vars.status_msg));
      if (hm) {
        const col = hm[1].toUpperCase().charCodeAt(0) - 65;
        const row = 8 - parseInt(hm[1][1], 10);
        dst = row * 8 + col;
      }
      if (dst >= 0) vmInst.call('onSquareClick', String(dst));
    } else {
      vmInst.step(0.6);
      const st = vmInst.getStats();
      assert.ok(st.lastSteps < 45000, `Hard AI exceeded safe step budget: ${st.lastSteps}/50000`);
    }
  }

  // 2-Player Pass & Play (ai_level = 0): Ebony does NOT auto-move on tick; human clicks Ebony!
  vmInst.call('onNewGame');
  vars.ai_level = 0;
  vmInst.call('onDifficultyChange');
  assert.strictEqual(vars.turn_txt, 'IVORY TURN');
  // Ivory moves A3 (40) -> B4 (33)
  vmInst.call('onSquareClick', '40');
  vmInst.call('onSquareClick', '33');
  assert.strictEqual(vars.turn, -1);
  assert.strictEqual(vars.turn_txt, 'EBONY TURN');
  // Tick must NOT auto-move Ebony in 2P mode
  vmInst.step(1.5);
  assert.strictEqual(vars.turn, -1, 'AI must NOT auto-play in 2P Pass & Play mode');
  assert.strictEqual(vars.hl_17, 1, 'Ebony opening piece B6 (17) must be highlighted for P2');
  // P2 moves B6 (17) -> A5 (24)
  vmInst.call('onSquareClick', '17');
  vmInst.call('onSquareClick', '24');
  assert.strictEqual(vars.turn, 1, 'Turn returns to Ivory after P2 move');
  // Undo in 2P restores P2 turn cleanly
  assert.strictEqual(vmInst.call('onUndo').value, true);
  assert.strictEqual(vars.turn, -1, 'Undo in 2P must restore Ebony turn');
});

console.log('\n=============================================================');
if (findings.length === 0) {
  console.log('🎉 DRAUGHTS WAR GAME PASSED WITH 0 ERRORS & 0 ANOMALIES!');
} else {
  console.log(`⚠️  DRAUGHTS WAR GAME FOUND ${findings.length} ISSUE(S):`);
  for (const f of findings) console.log('   •', f);
  process.exitCode = 1;
}
console.log('=============================================================\n');
