/**
 * scripts/test-script-vm.ts
 *
 * Security, Sandbox & Functional Verification Suite for Lumina's Lazy Safe Mini-JS VM
 * (`static/player/ast-script-vm.js`) and the Pure-SVG Backgammon Showcase Cartridge.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import assert from 'assert';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');
const BYTECODE_DIR = path.join(ROOT, 'static', 'bytecode');

let passed = 0;
function check(label: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ ${label}`);
  } catch (err: any) {
    console.error(`  ❌ ${label}:`, err?.message || err);
    process.exitCode = 1;
    throw err;
  }
}

function loadVmRuntime() {
  const sb: any = {
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    Error,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    Uint8Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    Float64Array,
    Int32Array,
    window: {}
  };
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const files = [
    'ast-expr.js',
    'ast-bytecode-decoder.js',
    'ast-parser-gestures.js',
    'ast-parser-ext.js',
    'ast-parser.js',
    'ast-script-vm.js',
  ];
  for (const f of files) {
    const src = fs.readFileSync(path.join(PLAYER_DIR, f), 'utf8');
    vm.runInContext(src, ctx, { filename: `static/player/${f}` });
  }
  return ctx;
}

function makeMockEngine(initialVars: Record<string, any> = {}, opts: { strictSandbox?: boolean; readOnly?: boolean } = {}) {
  const vars: Record<string, any> = { ...initialVars };
  const tones: string[] = [];
  const speeches: string[] = [];
  const engine: any = {
    vars,
    computed: {},
    progress: 0,
    strictSandbox: opts.strictSandbox !== undefined ? opts.strictSandbox : true,
    setVar(k: string, v: any) {
      vars[k] = v;
    },
    updateComputedVars() {},
    applyBindings() {},
    gestures: {
      gesturePolicy: { readOnly: Boolean(opts.readOnly) },
      _playToneSpec(spec: string) { tones.push(spec); },
      _speakGestureText(text: string) { speeches.push(text); },
    },
    _tones: tones,
    _speeches: speeches,
  };
  return engine;
}

console.log('\n🧪 Running Lumina Safe Mini-JS VM & Backgammon Verification Suite...\n');

// 1. Zero-bloat size & zero-eval static audit
check('ast-script-vm.js contains zero eval / new Function / DOM sinks and is < 16 KB gzipped', () => {
  const src = fs.readFileSync(path.join(PLAYER_DIR, 'ast-script-vm.js'), 'utf8');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.ok(!/\beval\s*\(/.test(codeOnly), 'ast-script-vm.js must NEVER invoke eval()');
  assert.ok(!/\bnew\s+Function\b/.test(codeOnly), 'ast-script-vm.js must NEVER invoke new Function');
  assert.ok(!/\bdocument\./.test(codeOnly), 'ast-script-vm.js must NEVER touch document');
  assert.ok(!/\bfetch\s*\(/.test(codeOnly), 'ast-script-vm.js must NEVER invoke fetch()');
  const gzBytes = zlib.gzipSync(Buffer.from(src, 'utf8')).length;
  assert.ok(gzBytes < 16384, `ast-script-vm.js gzipped size (${gzBytes} B) must stay under 16 KB`);
  console.log(`     (gzipped size: ${(gzBytes / 1024).toFixed(2)} KB)`);
});

const ctx = loadVmRuntime();
const ASTScriptVM = ctx.ASTScriptVM || ctx.window.ASTScriptVM;
const parseAst = ctx.parseAst || ctx.window.parseAst;
const decodeJs = (u8: Uint8Array) => parseAst(u8);

// 2. Security: Prototype pollution, constructor escape, and host access attempts
check('Security: constructor / __proto__ / prototype / window / document / fetch escapes all fail safely', () => {
  const attacks = [
    `function run() { return ({}).constructor.constructor('return 1')(); }`,
    `function run() { let o = {}; o.__proto__.polluted = 1; }`,
    `function run() { let a = [1]; return a.push.constructor('return 1')(); }`,
    `function run() { let f = () => 1; return f.constructor; }`,
    `function run() { let p = JSON.parse('{"__proto__":{"pwn":1},"ok":7}'); return p.ok; }`,
    `function run() { return window; }`,
    `function run() { return document; }`,
    `function run() { return fetch('https://evil.example'); }`,
    `function run() { return globalThis; }`,
    `function run() { return eval('1+1'); }`,
    `function run() { return Function('return 1')(); }`,
  ];

  const engine = makeMockEngine({ sentinel: 0 }, { strictSandbox: true });
  for (let i = 0; i < attacks.length; i++) {
    const vmInst = new ASTScriptVM(engine);
    vmInst.mount({ scripts: [{ id: `atk_${i}`, code: attacks[i] }] });
    const res = vmInst.call('run');
    if (i === 4) {
      // JSON.parse strips __proto__ cleanly and preserves safe keys
      assert.strictEqual(res.ok, true, 'JSON.parse should strip __proto__ and preserve safe keys');
      assert.strictEqual(res.value, 7);
      assert.strictEqual(({} as any).pwn, undefined, 'Object.prototype must never be polluted');
    } else {
      assert.strictEqual(res.ok, false, `Attack #${i} must fail safely: ${attacks[i]}`);
    }
  }
  assert.strictEqual(({} as any).polluted, undefined, 'Global Object.prototype must remain clean');
});

// 3. DoS Resource Guards: infinite loop, stack overflow, array/string bomb, non-catchable fatal errors
check('Security: infinite loops, deep recursion, memory bombs, and try/catch bypasses abort cleanly', () => {
  const engine = makeMockEngine();

  // Infinite loop cannot be caught by script try/catch!
  const loopVm = new ASTScriptVM(engine);
  loopVm.mount({
    scripts: [{
      id: 'loop',
      maxSteps: 500,
      code: `function run() { try { while (true) {} } catch (e) { setVar('escaped', 1); } }`
    }]
  });
  const r1 = loopVm.call('run');
  assert.strictEqual(r1.ok, false, 'Infinite loop must abort');
  assert.strictEqual(r1.error.code, 'BUDGET');
  assert.strictEqual(engine.vars.escaped, undefined, 'try/catch must NOT swallow BUDGET errors');

  // Deep recursion
  const recVm = new ASTScriptVM(engine);
  recVm.mount({ scripts: [{ id: 'rec', code: `function dive(n) { return dive(n + 1); }` }] });
  const r2 = recVm.call('dive', 0);
  assert.strictEqual(r2.ok, false, 'Unbounded recursion must abort');
  assert.strictEqual(r2.error.code, 'BUDGET');

  // Array bomb
  const arrVm = new ASTScriptVM(engine);
  arrVm.mount({ scripts: [{ id: 'arr', code: `function run() { let a = []; for (let i = 0; i < 5000; i++) a.push(i); }` }] });
  const r3 = arrVm.call('run');
  assert.strictEqual(r3.ok, false, 'Oversized array push must abort');
  assert.strictEqual(r3.error.code, 'BUDGET');

  // String bomb
  const strVm = new ASTScriptVM(engine);
  strVm.mount({ scripts: [{ id: 'str', code: `function run() { return 'x'.repeat(100000); }` }] });
  const r4 = strVm.call('run');
  assert.strictEqual(r4.ok, false, 'Oversized string repeat must abort');
  assert.strictEqual(r4.error.code, 'BUDGET');

  // Hard ceiling clamp: cartridge requesting 999999999 steps is clamped to HARD_MAX_STEPS (50000)
  const capVm = new ASTScriptVM(engine);
  capVm.mount({ scripts: [{ id: 'cap', maxSteps: 999999999, code: `function run() { while (true) {} }` }] });
  assert.strictEqual(capVm.maxSteps, ASTScriptVM.LIMITS.HARD_MAX_STEPS, 'maxSteps must clamp to HARD_MAX_STEPS');
});

// 4. ReadOnly Host Gesture Policy Enforcement
check('Security: Host Gesture Policy readOnly blocks setVar/stepVar mutations inside scripts', () => {
  const roEngine = makeMockEngine({ score: 10 }, { strictSandbox: true, readOnly: true });
  const vmInst = new ASTScriptVM(roEngine);
  vmInst.mount({
    scripts: [{ id: 'ro', code: `function bump() { setVar('score', 999); stepVar('score', 5); }` }]
  });
  const res = vmInst.call('bump');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(roEngine.vars.score, 10, 'readOnly policy must prevent script var mutation');
});

// 5. Parser + Binary .astb Round-Trip Parity (TS Encoder -> TS Decoder & JS Decoder)
check('Parser & Bytecode: backgammon.ast compiles to .astb and round-trips identically in TS and JS decoders', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  const parsedJs = parseAst(astText);
  assert.ok(parsedJs && Array.isArray(parsedJs.scripts) && parsedJs.scripts.length === 1, 'ast-parser.js must extract (:script ...)');
  assert.strictEqual(parsedJs.scripts[0].id, 'backgammon-rules');
  assert.ok(parsedJs.gestures.some((g: any) => g.action === 'call' && g.fn === 'onPointClick' && g.fromAttr === 'data-pt'), 'ast-parser.js must preserve :action "call" :fn :from-attr');

  const astbBytes = compileAstTextToBytecode(astText, { completeBinary: true });
  const decodedTs = decompileBytecodeToScene(astbBytes);
  const decodedJs = decodeJs(astbBytes);

  assert.ok(Array.isArray(decodedTs.scripts) && decodedTs.scripts.length === 1, 'TS decoder must restore scripts[]');
  assert.ok(Array.isArray(decodedJs.scripts) && decodedJs.scripts.length === 1, 'JS decoder must restore scripts[]');
  assert.strictEqual(decodedTs.scripts[0].code, parsedJs.scripts[0].code, 'TS decoded script code must match source');
  assert.strictEqual(decodedJs.scripts[0].code, parsedJs.scripts[0].code, 'JS decoded script code must match source');

  const compiledDiskPath = path.join(BYTECODE_DIR, 'backgammon.astb');
  assert.ok(fs.existsSync(compiledDiskPath), 'static/bytecode/backgammon.astb must exist on disk');
  const diskBytes = fs.readFileSync(compiledDiskPath);
  const diskDecoded = decodeJs(new Uint8Array(diskBytes));
  assert.strictEqual(diskDecoded.scripts.length, 1, 'On-disk backgammon.astb must contain compiled script');
});

// 6. Full End-to-End Backgammon Gameplay inside strictSandbox
check('Backgammon Cartridge: full rules loop (init, roll, legal moves, move, hit, hint, AI turn, reset) in strictSandbox', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  const scene = parseAst(astText);
  const initVars: Record<string, any> = {};
  for (const [k, meta] of Object.entries<any>(scene.vars || {})) {
    initVars[k] = meta && typeof meta === 'object' && 'defaultValue' in meta ? meta.defaultValue : meta;
  }

  const engine = makeMockEngine(initVars, { strictSandbox: true });
  const vmInst = new ASTScriptVM(engine);
  assert.strictEqual(vmInst.mount(scene), true, 'Backgammon script must mount cleanly');
  assert.strictEqual(vmInst.hasTick(), true, 'Backgammon must expose onTick(dt) for paced AI turns');

  // Initial standard pip counts = 167 each
  assert.strictEqual(engine.vars.w_pips, 167, 'Initial Ivory pip count must be 167');
  assert.strictEqual(engine.vars.b_pips, 167, 'Initial Ebony pip count must be 167');
  assert.strictEqual(engine.vars.turn, 1);
  assert.strictEqual(engine.vars.phase, 0);

  // Set deterministic dice (3, 1) -> classic opening move 8->5 and 6->5 makes the 5-point!
  assert.strictEqual(vmInst.call('setTestDice', 3, 1).ok, true);
  assert.strictEqual(engine.vars.phase, 1);
  assert.strictEqual(engine.vars.moves_left, 2);
  assert.strictEqual(engine.vars.hl_8, 1, 'Point 8 must highlight as selectable source');

  // Hint highlights a valid move and auto-selects it
  assert.strictEqual(vmInst.call('onHint').ok, true);
  assert.ok(String(engine.vars.status_msg).startsWith('Hint:'), 'Hint must update status_msg');
  assert.strictEqual(vmInst.call('onClearSel').ok, true);

  // Execute opening moves: Pt 8 -> Pt 5 (uses 3), Pt 6 -> Pt 5 (uses 1)
  vmInst.call('onPointClick', '8');
  assert.strictEqual(engine.vars.hl_8, 2, 'Point 8 must be selected (gold)');
  assert.strictEqual(engine.vars.hl_5, 3, 'Point 5 must be legal destination (cyan)');

  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.w_pips, 164, 'After 8->5, Ivory pips must drop by 3 to 164');
  assert.strictEqual(engine.vars.moves_left, 1);

  vmInst.call('onPointClick', '6');
  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.w_pips, 163, 'After 6->5, Ivory pips must drop by 1 to 163');

  // Turn must automatically hand off to Ebony (AI)
  assert.strictEqual(engine.vars.turn, -1, 'Turn must advance to Ebony (AI)');
  assert.strictEqual(engine.vars.phase, 2, 'Phase must be AI thinking (2)');

  // Step onTick(dt) until AI completes its turn and hands back to Ivory
  let ticks = 0;
  while (engine.vars.turn === -1 && ticks < 20) {
    vmInst.step(0.5);
    ticks++;
  }
  assert.strictEqual(engine.vars.turn, 1, 'Ebony AI must complete its turn and hand back to Ivory');
  assert.strictEqual(engine.vars.phase, 0, 'Phase must return to wait-for-roll (0)');
  assert.ok(engine.vars.b_pips < 167 || engine.vars.w_pips > 163, 'AI must have moved checkers (changing pips)');
  assert.ok(engine._tones.length >= 4, 'Procedural audio tones must fire on moves & AI steps');

  // Reset restores 167/167 cleanly
  vmInst.reset();
  assert.strictEqual(engine.vars.w_pips, 167);
  assert.strictEqual(engine.vars.b_pips, 167);
  assert.strictEqual(engine.vars.turn, 1);
  assert.strictEqual(engine.vars.phase, 0);
  assert.strictEqual(engine.vars.opening_roll, 1, 'Reset restores opening roll-off state');
  assert.strictEqual(vmInst.getStats().errors, 0, 'Zero runtime errors across full game loop');
});

// 7. Opening Roll-Off (Your Throw vs Their Throw) & Official Backgammon Throw Mathematics
check('Backgammon Rules Math: opening roll-off, mandatory both-dice/higher-die, exact bear-off die & combined hops', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  const scene = parseAst(astText);
  const initVars: Record<string, any> = {};
  for (const [k, meta] of Object.entries<any>(scene.vars || {})) {
    initVars[k] = meta && typeof meta === 'object' && 'defaultValue' in meta ? meta.defaultValue : meta;
  }
  const engine = makeMockEngine(initVars, { strictSandbox: true });
  const vmInst = new ASTScriptVM(engine);
  assert.strictEqual(vmInst.mount(scene), true);

  // 7a. Opening Roll-Off: Tie stays in opening roll; higher die wins & plays both dice
  const tieRes = vmInst.call('setTestOpening', 4, 4);
  assert.strictEqual(tieRes.value, 0, 'Opening tie must return 0 and stay in opening_roll=1');
  assert.strictEqual(engine.vars.opening_roll, 1);
  assert.strictEqual(engine.vars.d1, 4);
  assert.strictEqual(engine.vars.ad1, 4);

  const aiWin = vmInst.call('setTestOpening', 2, 6);
  assert.strictEqual(aiWin.value, -1, 'Higher Their throw (6 vs 2) must award first turn to Ebony');
  assert.strictEqual(engine.vars.opening_roll, 0);
  assert.strictEqual(engine.vars.turn, -1);
  assert.strictEqual(engine.vars.ad1, 6);
  assert.strictEqual(engine.vars.ad2, 2);
  assert.strictEqual(engine.vars.moves_left, 2);

  const youWin = vmInst.call('setTestOpening', 5, 3);
  assert.strictEqual(youWin.value, 1, 'Higher Your throw (5 vs 3) must award first turn to Ivory');
  assert.strictEqual(engine.vars.turn, 1);
  assert.strictEqual(engine.vars.phase, 1);
  assert.strictEqual(engine.vars.d1, 5);
  assert.strictEqual(engine.vars.d2, 3);
  assert.strictEqual(engine.vars.moves_left, 2);

  // 7b. Combined 2-die single-checker hop (standard start + 5 & 2: 13 -> 6 in one click!)
  vmInst.reset();
  vmInst.call('setTestDice', 5, 2);
  vmInst.call('onPointClick', '13');
  assert.strictEqual(engine.vars.hl_8, 3, 'Single-die target 13->8 must highlight cyan');
  assert.strictEqual(engine.vars.hl_11, 3, 'Single-die target 13->11 must highlight cyan');
  assert.strictEqual(engine.vars.hl_6, 3, 'Combined 2-die target 13->6 (5+2) must highlight cyan');
  vmInst.call('onPointClick', '6');
  assert.strictEqual(engine.vars.w_pips, 160, 'Combined 13->6 move must deduct 7 pips (167 -> 160)');
  assert.strictEqual(engine.vars.turn, -1, 'Using both dice via combined hop must hand turn to Ebony');

  // 7c. Mandatory Both-Dice Rule: forbid 7->4 (strands die 4), allow 7->3 (allows 10->7)
  const ptsBoth = new Array(26).fill(0);
  ptsBoth[10] = 1;
  ptsBoth[7] = 1;
  ptsBoth[2] = -2; ptsBoth[5] = -2; ptsBoth[6] = -2; ptsBoth[8] = -2; ptsBoth[9] = -2;
  vmInst.call('setTestBoard', ptsBoth, { wo: 13, bo: 5 });
  vmInst.call('setTestDice', 3, 4);
  vmInst.call('onPointClick', '7');
  assert.strictEqual(engine.vars.hl_3, 3, 'Mandatory both-dice: 7->3 (allowing 10->7) must be legal');
  assert.strictEqual(engine.vars.hl_4, 0, 'Mandatory both-dice: 7->4 (stranding die 4) MUST be forbidden');

  // 7d. Mandatory Higher-Die Rule: when only one of (5, 4) can be played, MUST play 5 (not 4!)
  const ptsHigh = new Array(26).fill(0);
  ptsHigh[10] = 1;
  ptsHigh[1] = -2;
  vmInst.call('setTestBoard', ptsHigh, { wo: 14, bo: 13 });
  vmInst.call('setTestDice', 4, 5);
  vmInst.call('onPointClick', '10');
  assert.strictEqual(engine.vars.hl_5, 3, 'Mandatory higher-die: 10->5 (die 5) must be legal');
  assert.strictEqual(engine.vars.hl_6, 0, 'Mandatory higher-die: 10->6 (lower die 4) MUST be forbidden');

  // 7e. Exact Bear-Off Die Priority: with (6, 3) on Pt 3 & Pt 2, bearing off Pt 3 must use exact 3, keeping 6!
  const ptsBear = new Array(26).fill(0);
  ptsBear[3] = 1;
  ptsBear[2] = 1;
  vmInst.call('setTestBoard', ptsBear, { wo: 13, bo: 15 });
  vmInst.call('setTestDice', 6, 3);
  vmInst.call('onPointClick', '3');
  vmInst.call('onPointClick', '0');
  assert.strictEqual(engine.vars.w_off, 14, 'Point 3 checker must bear off');
  assert.strictEqual(engine.vars.d1_used, 0, 'Over-roll die 6 must remain unused');
  assert.strictEqual(engine.vars.d2_used, 1, 'Exact bear-off die 3 must be consumed first');
  assert.strictEqual(vmInst.getStats().errors, 0, 'Zero runtime errors across all math rules checks');
});

// 8. Full Classical Backgammon Spec Verification (Sections 1-4)
check('Backgammon Classical Rules (Sections 1-4): ad2 varMeta, doubles, illegal-stop blocking, bar priority/hitting, bearing-off & Single/Gammon/Backgammon', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.ast'), 'utf8');
  const scene = parseAst(astText);
  // 8a. Verify varMeta clamping bounds (specifically ad2 max === 6 so AI die 2 never clamps to 1)
  assert.strictEqual(scene.vars.ad1.max, 6, 'ad1 varMeta max must be 6');
  assert.strictEqual(scene.vars.ad2.max, 6, 'ad2 varMeta max must be 6');
  assert.strictEqual(scene.vars.d1.max, 6, 'd1 varMeta max must be 6');
  assert.strictEqual(scene.vars.d2.max, 6, 'd2 varMeta max must be 6');

  const initVars: Record<string, any> = {};
  for (const [k, meta] of Object.entries<any>(scene.vars || {})) {
    initVars[k] = meta && typeof meta === 'object' && 'defaultValue' in meta ? meta.defaultValue : meta;
  }
  const engine = makeMockEngine(initVars, { strictSandbox: true });
  const vmInst = new ASTScriptVM(engine);
  assert.strictEqual(vmInst.mount(scene), true);

  // 8b. Combined hop MUST NOT bypass two blocked intermediate points (roll 3 & 5 from pt 13 -> pt 5 open, but pt 10 & pt 8 blocked)
  const ptsBlockedMid = new Array(26).fill(0);
  ptsBlockedMid[13] = 1;
  ptsBlockedMid[10] = -2;
  ptsBlockedMid[8] = -2;
  vmInst.call('setTestBoard', ptsBlockedMid, { wo: 14, bo: 11 });
  vmInst.call('setTestDice', 3, 5);
  vmInst.call('onPointClick', '13');
  assert.strictEqual(engine.vars.hl_5, 0, 'Cannot jump 13->5 when BOTH intermediate stops (10 and 8) are blocked');
  assert.strictEqual(engine.vars.hl_13, 0, 'Completely blocked checker on 13 must not highlight as legal source');

  // If one intermediate stop (10) opens up (single blot -1), 13->5 becomes legal AND hits the blot on 10!
  ptsBlockedMid[10] = -1;
  vmInst.call('setTestBoard', ptsBlockedMid, { wo: 14, bo: 12 });
  vmInst.call('setTestDice', 3, 5);
  vmInst.call('onPointClick', '13');
  assert.strictEqual(engine.vars.hl_10, 3, 'Single opponent blot on 10 must be open');
  assert.strictEqual(engine.vars.hl_5, 3, 'Combined 13->5 via legal intermediate blot on 10 must be legal');
  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.b_pips, 59, 'Hitting Ebony blot on pt 10 mid-hop must send it to Ebony bar (2*17 on pt 8 + 25 on bar = 59 pips)');

  // 8c. Doubles rule: 4 moves of die value
  vmInst.reset();
  vmInst.call('setTestDice', 4, 4);
  assert.strictEqual(engine.vars.moves_left, 4, 'Doubles must grant 4 moves');
  assert.strictEqual(engine.vars.is_doubles, 1, 'Doubles flag must be set');

  // 8d. Bar re-entry highest priority: cannot move board checkers until ALL bar checkers re-enter
  const ptsBar = new Array(26).fill(0);
  ptsBar[6] = 14;
  ptsBar[22] = -1; // Ebony blot on 22 (Ivory die 3 enters 25-3=22 and hits!)
  ptsBar[20] = -2; // Ebony made point on 20 (Ivory die 5 blocked!)
  vmInst.call('setTestBoard', ptsBar, { wb: 1, wo: 0, bo: 12 });
  vmInst.call('setTestDice', 3, 5);
  assert.strictEqual(engine.vars.hl_25, 1, 'Bar (25) must be highlighted when Ivory has checker on bar');
  assert.strictEqual(engine.vars.hl_6, 0, 'Board checker on pt 6 MUST NOT be selectable while checker is on bar');
  vmInst.call('onPointClick', '25');
  assert.strictEqual(engine.vars.hl_22, 3, 'Die 3 must allow bar entry on pt 22 (hitting Ebony blot)');
  assert.strictEqual(engine.vars.hl_20, 0, 'Die 5 must be blocked by 2 Ebony checkers on pt 20');
  vmInst.call('onPointClick', '22');
  assert.strictEqual(engine.vars.moves_left, 1, 'Re-entering and hitting blot costs 1 die (1 left)');
  assert.strictEqual(engine.vars.hl_6, 1, 'Once bar is empty, board checker on pt 6 becomes selectable');

  // 8e. Bearing-off prerequisite: blocked if even 1 checker is outside home board (pt 7) or on bar
  const ptsNoBear = new Array(26).fill(0);
  ptsNoBear[7] = 1;
  ptsNoBear[2] = 1;
  vmInst.call('setTestBoard', ptsNoBear, { wo: 13, bo: 15 });
  vmInst.call('setTestDice', 2, 1);
  vmInst.call('onPointClick', '2');
  assert.strictEqual(engine.vars.hl_0, 0, 'Cannot bear off from pt 2 while a checker remains on pt 7');

  // 8f. Bearing-off overshoot rule: higher die CANNOT bear off lower point while higher point is occupied
  const ptsBearOrder = new Array(26).fill(0);
  ptsBearOrder[5] = 1;
  ptsBearOrder[2] = 1;
  vmInst.call('setTestBoard', ptsBearOrder, { wo: 13, bo: 15 });
  vmInst.call('setTestDice', 4, 1);
  vmInst.call('onPointClick', '2');
  assert.strictEqual(engine.vars.hl_0, 0, 'Die 4 MUST NOT bear off pt 2 while pt 5 is occupied');
  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.hl_1, 3, 'Lower die 4 must move pt 5 -> pt 1 normally inside home board');

  // 8g. Immediate win on last checker: 1 checker on pt 4 with roll (6, 3) allows immediate 4->0 bear-off win!
  const ptsLast = new Array(26).fill(0);
  ptsLast[4] = 1;
  ptsLast[20] = -1; // Ebony has borne off 14 -> Single win (1 pt)
  vmInst.call('setTestBoard', ptsLast, { wo: 14, bo: 14 });
  vmInst.call('setTestDice', 6, 3);
  vmInst.call('onPointClick', '4');
  assert.strictEqual(engine.vars.hl_0, 3, 'Immediate winning bear-off 4->0 (die 6) must be legal even with unused die 3');
  vmInst.call('onPointClick', '0');
  assert.strictEqual(engine.vars.winner, 1, 'Ivory wins immediately upon bearing off 15th checker');
  assert.strictEqual(engine.vars.win_points, 1, 'Single win (opponent bore off >= 1) must award 1 point');

  // 8h. Gammon (2 points): opponent has 0 borne off, none on bar, none in winner home board (1..6)
  const ptsGammon = new Array(26).fill(0);
  ptsGammon[3] = 1;
  ptsGammon[19] = -15; // All Ebony checkers outside Ivory home board, 0 borne off
  vmInst.call('setTestBoard', ptsGammon, { wo: 14, bo: 0 });
  vmInst.call('setTestDice', 3, 2);
  vmInst.call('onPointClick', '3');
  vmInst.call('onPointClick', '0');
  assert.strictEqual(engine.vars.winner, 1);
  assert.strictEqual(engine.vars.win_points, 2, 'Gammon (0 borne off, none on bar/winner home) must award 2 points');

  // 8i. Backgammon (3 points): opponent has 0 borne off AND a checker in winner home board (1..6)
  const ptsBgHome = new Array(26).fill(0);
  ptsBgHome[3] = 1;
  ptsBgHome[2] = -1;
  ptsBgHome[19] = -14;
  vmInst.call('setTestBoard', ptsBgHome, { wo: 14, bo: 0 });
  vmInst.call('setTestDice', 3, 2);
  vmInst.call('onPointClick', '3');
  vmInst.call('onPointClick', '0');
  assert.strictEqual(engine.vars.winner, 1);
  assert.strictEqual(engine.vars.win_points, 3, 'Backgammon (0 borne off + opponent in winner home board) must award 3 points');

  // 8j. Backgammon (3 points) via Bar for Ebony AI winning
  const ptsBgBar = new Array(26).fill(0);
  ptsBgBar[23] = -1; // Ebony 1 checker left on pt 23 (distance 2 to bear off)
  ptsBgBar[12] = 14;
  vmInst.call('setTestBoard', ptsBgBar, { wb: 1, wo: 0, bo: 14, turn: -1 });
  vmInst.call('setTestAiDice', 2, 5);
  vmInst.call('onAiStep');
  assert.strictEqual(engine.vars.winner, -1, 'Ebony AI must win upon bearing off 15th checker');
  assert.strictEqual(engine.vars.win_points, 3, 'Backgammon (Ivory 0 borne off + 1 on bar) must award 3 points to Ebony');
  assert.strictEqual(engine.vars.w_wins, 6, 'Cumulative Ivory match score must equal 1 (Single) + 2 (Gammon) + 3 (Backgammon) = 6');
  assert.strictEqual(engine.vars.b_wins, 3, 'Cumulative Ebony match score must equal 3 (Backgammon)');
  assert.strictEqual(engine.vars.win_headline, 'EBONY (AI) WINS!');
  assert.strictEqual(engine.vars.win_type_txt, 'BACKGAMMON · +3 PTS');
  assert.ok(String(engine.vars.win_subtext).length > 0);

  // 8k. PLAY NEXT GAME preserves cumulative match score & hides victory overlay; RESET MATCH zeroes both scores
  vmInst.call('onNewGame');
  assert.strictEqual(engine.vars.winner, 0, 'New game clears victory overlay');
  assert.strictEqual(engine.vars.w_wins, 6, 'New game preserves Ivory match score');
  assert.strictEqual(engine.vars.b_wins, 3, 'New game preserves Ebony match score');
  vmInst.call('onResetScore');
  assert.strictEqual(engine.vars.w_wins, 0, 'Reset Match zeroes Ivory match score');
  assert.strictEqual(engine.vars.b_wins, 0, 'Reset Match zeroes Ebony match score');

  // 8l. Turn-scoped Undo Move (ASTScriptVM saveSnapshot / undoSnapshot / clearSnapshots)
  vmInst.reset();
  vmInst.call('setTestDice', 3, 1);
  assert.strictEqual(engine.vars.can_undo, 0, 'Undo must be disabled before moving a checker');
  const pipsBeforeMove = engine.vars.w_pips;
  // Move Ivory checker from pt 8 -> pt 5 (die 3)
  vmInst.call('onPointClick', '8');
  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.moves_left, 1, 'One die must remain after first move');
  assert.strictEqual(engine.vars.w_pips, pipsBeforeMove - 3, 'Pips must decrease by 3');
  assert.strictEqual(engine.vars.can_undo, 1, 'Undo must be enabled after making a mid-turn move');
  // Undo that move
  const undoRes = vmInst.call('onUndo');
  assert.strictEqual(undoRes.ok, true);
  assert.strictEqual(undoRes.value, true, 'onUndo must return true when reverting a mid-turn move');
  assert.strictEqual(engine.vars.moves_left, 2, 'Undoing move must restore both dice');
  assert.strictEqual(engine.vars.w_pips, pipsBeforeMove, 'Undoing move must restore exact pip count');
  assert.strictEqual(engine.vars.can_undo, 0, 'Undo disables again once stack is empty');
  // Complete full turn (8->5 then 6->5) -> passes to AI -> snapshots cleared
  vmInst.call('onPointClick', '8');
  vmInst.call('onPointClick', '5');
  vmInst.call('onPointClick', '6');
  vmInst.call('onPointClick', '5');
  assert.strictEqual(engine.vars.turn, -1, 'Turn passes to Ebony AI after using both dice');
  assert.strictEqual(engine.vars.can_undo, 0, 'Undo must clear & disable once turn passes to opponent');

  const svgText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'backgammon.svg'), 'utf8');
  assert.ok(svgText.includes('id="match-score-txt"'), 'SVG must include top-bar match scoreboard');
  assert.ok(svgText.includes('id="win-overlay"'), 'SVG must include victory overlay banner');
  assert.ok(svgText.includes('id="btn-undo"') && svgText.includes('id="btn-undo-bg"'), 'SVG must include top-bar Undo button');
  assert.ok(svgText.includes('id="btn-rematch"') && svgText.includes('id="btn-reset-score"'), 'SVG overlay must include Play Next Game & Reset Match buttons');
  assert.strictEqual(vmInst.getStats().errors, 0, 'Zero runtime errors across all classical rules checks');
});

check('ASTScriptVM native snapshot helpers (saveSnapshot / undoSnapshot / redoSnapshot / clearSnapshots)', () => {
  const eng: any = { vars: { score: 0 }, updateComputedVars() {}, applyBindings() {} };
  const snapVm = new ASTScriptVM(eng);
  snapVm.mount({
    scripts: [{
      id: 'snap-test',
      code: `
        let state = { x: 1, items: [10] };
        function pushState(nx, item) {
          saveSnapshot({ x: state.x, items: state.items.slice() });
          state.x = nx;
          state.items.push(item);
          return getUndoDepth();
        }
        function doUndo() {
          let prev = undoSnapshot({ x: state.x, items: state.items.slice() });
          if (prev) state = prev;
          return { x: state.x, len: state.items.length, u: getUndoDepth(), r: getRedoDepth() };
        }
        function doRedo() {
          let next = redoSnapshot({ x: state.x, items: state.items.slice() });
          if (next) state = next;
          return { x: state.x, len: state.items.length, u: getUndoDepth(), r: getRedoDepth() };
        }
        function doClear() {
          clearSnapshots();
          return getUndoDepth() + getRedoDepth();
        }
      `
    }]
  });
  assert.strictEqual(snapVm.call('pushState', 2, 20).value, 1);
  assert.strictEqual(snapVm.call('pushState', 3, 30).value, 2);
  const u1 = snapVm.call('doUndo').value;
  assert.strictEqual(u1.x, 2);
  assert.strictEqual(u1.len, 2);
  assert.strictEqual(u1.u, 1);
  assert.strictEqual(u1.r, 1);
  const r1 = snapVm.call('doRedo').value;
  assert.strictEqual(r1.x, 3);
  assert.strictEqual(r1.len, 3);
  assert.strictEqual(r1.u, 2);
  assert.strictEqual(r1.r, 0);
  // Read-only host policy blocks mutations
  eng.gestures = { gesturePolicy: { readOnly: true } };
  assert.strictEqual(snapVm.call('doUndo').value.x, 3, 'readOnly policy blocks undoSnapshot');
  eng.gestures = null;
  assert.strictEqual(snapVm.call('doClear').value, 0, 'clearSnapshots empties both stacks');
});

console.log(`\n🎉 Safe Mini-JS VM & Backgammon Suite Complete: ${passed}/${passed} checks passed!\n`);
