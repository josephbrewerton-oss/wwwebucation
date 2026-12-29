/**
 * Verification Suite: Native Lumina AST Bitwise/Bitmask Ops & Multi-Slot Cartridge Persistence
 *
 * Covers:
 *  1. ASTExpr compileAstExpr / compileAstFn bitwise & flag ops + hex (0x..) & binary (0b..) literals
 *  2. T9000 AOT bytecode compilation, .astb round-trip, TypeScript + browser decompiler & VM parity
 *  3. SWF AVM1 0x63/0x64/0x65 (shl/shr/lshr) ActionScript lifting
 *  4. Declarative bit-set / bit-clear / bit-toggle gesture parsing, execution, & flag-bits skill
 *  5. Cartridge-scoped multi-slot store-save / store-load / store-clear / store-select,
 *     slot-mask-var occupancy bitmask, status-var, reset-empty, localStorage fallback,
 *     legacy local-save compatibility, readonly policy lock, & save-slots skill
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';
import { parseDoAction } from '../src/utils/swf/swfActionAndTagDecoders';
import { BitReader } from '../src/utils/swf/swfBinaryReader';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ ${name}`);
  } catch (err: any) {
    console.error(`  ❌ ${name}`);
    console.error('    ', err?.stack || err);
    process.exitCode = 1;
  }
}

function loadPlayerRuntime(opts: { withLocalStore?: boolean; withLocalStorage?: boolean } = {}) {
  const backing = new Map<string, string>();
  const mockStore = {
    getItem: (k: string) => (backing.has(k) ? backing.get(k)! : null),
    setItem: (k: string, v: string) => { backing.set(k, String(v)); },
    removeItem: (k: string) => { backing.delete(k); },
  };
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
    WeakMap,
    JSON,
    RegExp,
    Date,
    Error,
    TypeError,
    RangeError,
    Uint8Array,
    Int32Array,
    Float32Array,
    Float64Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    performance: { now: () => Date.now() },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    document: {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  if (opts.withLocalStore) sandbox.ASTLocalStore = mockStore;
  if (opts.withLocalStorage) sandbox.localStorage = mockStore;

  const ctx = vm.createContext(sandbox);
  const files = [
    'ast-expr.js',
    'ast-bytecode-decoder.js',
    'ast-parser-gestures.js',
    'ast-parser-ext.js',
    'ast-parser.js',
    'site-gestures-profile.js',
    'site-gestures-hud.js',
    'site-gestures-actions.js',
    'site-gestures-compound.js',
    'site-gestures-drag.js',
    'site-gestures-keyboard.js',
    'site-gestures-input.js',
    'site-gestures.js',
  ];
  for (const f of files) {
    const src = fs.readFileSync(path.join(PLAYER_DIR, f), 'utf8');
    vm.runInContext(src, ctx, { filename: f });
  }
  return { sandbox, backing };
}

console.log('Bitwise & Multi-Slot Persistence Verification Suite');

// ---------------------------------------------------------------------------
// 1. ASTExpr Bitwise & Flag Operations + Hex/Binary Literals
// ---------------------------------------------------------------------------
test('1. ASTExpr evaluates bitwise, shift, bitmask, popcount & hex/binary literals', () => {
  const { sandbox } = loadPlayerRuntime();
  const { compileAstExpr, compileAstFn } = sandbox;
  const vars = { flags: 0b10101, neg: -8, bitIdx: 3 };

  const cases: Array<[string, any]> = [
    ['(band 0xFF 0x0F)', 15],
    ['(bitand flags 0b00111)', 5],
    ['(bor 0b1000 0b0011)', 11],
    ['(bitor flags 0x02)', 23],
    ['(bxor 0xF0 0xAA)', 0x5A],
    ['(bitxor flags 0b11111)', 0b01010],
    ['(bnot 0)', -1],
    ['(bitnot -1)', 0],
    ['(shl 1 4)', 16],
    ['(shr neg 1)', -4],
    ['(lshr neg 1)', 2147483644],
    ['(ushr -1 24)', 255],
    ['(bit-has flags 0)', true],
    ['(bit-has flags 1)', false],
    ['(bit-has flags 4)', true],
    ['(bit-set flags 1)', 0b10111],
    ['(bit-clear flags 2)', 0b10001],
    ['(bit-toggle flags 0)', 0b10100],
    ['(bit-toggle flags bitIdx)', 0b11101],
    ['(bit-count flags)', 3],
    ['(popcount 0xFF)', 8],
    ['(popcount -1)', 32],
    ['(- 0x20 0b10000)', 16],
  ];

  for (const [expr, expected] of cases) {
    const jsStr = compileAstExpr(expr);
    assert.equal(typeof jsStr, 'string', `compileAstExpr should return transpiled JS string for ${expr}`);
    const fn = compileAstFn(expr);
    assert.equal(typeof fn, 'function', `compileAstFn failed for ${expr}`);
    assert.equal(fn(0, vars), expected, `compileAstFn mismatch for ${expr}`);
  }

  // Test let + bitmask composition inside compileAstFn
  const fnCompiled = compileAstFn('(let ((m (bit-set flags 1))) (if (bit-has m 1) (bit-count m) 0))');
  assert.equal(typeof fnCompiled, 'function', 'compileAstFn failed for let+bitmask helper');
  assert.equal(fnCompiled(0, vars), 4);
});

// ---------------------------------------------------------------------------
// 2. T9000 AOT Bytecode Compilation, .astb Round-Trip & VM Parity
// ---------------------------------------------------------------------------
test('2. T9000 AOT bytecode round-trip & browser decoder parity for 0x38..0x3e opcodes', () => {
  const { sandbox } = loadPlayerRuntime();
  const astSource = `(:scene
    :id "bitwise-t9k-test"
    :type "Sim"
    :vars (
      (:var :name "flags" :val 5 :min -2147483648 :max 2147483647)
      (:var :name "signedVal" :val -16 :min -2147483648 :max 2147483647)
    )
    :bindings (
      (:target "#t-lshr"   :attr "textContent" :expr "(lshr signedVal 2)")
      (:target "#t-bnot"   :attr "textContent" :expr "(bnot flags)")
      (:target "#t-has"    :attr "textContent" :expr "(if (bit-has flags 2) 'YES' 'NO')")
      (:target "#t-set"    :attr "textContent" :expr "(bit-set flags 1)")
      (:target "#t-clear"  :attr "textContent" :expr "(bit-clear flags 0)")
      (:target "#t-toggle" :attr "textContent" :expr "(bit-toggle flags 3)")
      (:target "#t-count"  :attr "textContent" :expr "(bit-count (bor flags 0b1000))")
      (:target "#t-hex"    :attr "textContent" :expr "(band 0xFF 0x3C)")
    )
  )`;

  const bin = compileAstTextToBytecode(astSource);
  assert.ok(bin.byteLength > 32, 'compiled .astb should be non-empty');

  // TypeScript decompiler round-trip
  const tsScene: any = decompileBytecodeToScene(bin);
  assert.equal(tsScene.bindings.length, 8);
  assert.ok(tsScene._t9000Exprs && tsScene._t9000Exprs.codes.length >= 8, 'all 8 bitwise expressions must AOT-compile to T9000 bytecode');

  // Browser decoder + browser T9000 VM execution parity
  const jsScene = sandbox.decompileBytecode(bin);
  assert.equal(jsScene.bindings.length, 8);
  assert.ok(jsScene._t9000Exprs && jsScene._t9000Exprs.map, 'browser decoded scene missing _t9000Exprs table');

  const vars = { flags: 5, signedVal: -16 };
  const expected = [
    (-16) >>> 2,
    ~5,
    'YES',
    7,
    4,
    13,
    3,
    0x3C,
  ];
  for (let i = 0; i < jsScene.bindings.length; i++) {
    const b = jsScene.bindings[i];
    assert.ok(jsScene._t9000Exprs.map.has(b.expr), `binding ${i} (${b.expr}) must hit T9000 AOT table`);
    // Fast Path 0 (T9000 bytecode VM evaluator via scene._t9000Exprs)
    const t9kFn = sandbox.compileAstFn.call({ scene: jsScene, _exprCache: new Map() }, b.expr);
    // Pure Lisp AST evaluator (no _t9000Exprs table)
    const exprFn = sandbox.compileAstFn.call({ _exprCache: new Map() }, b.expr);
    const t9kVal = t9kFn(0, vars);
    const exprVal = exprFn(0, vars);
    assert.equal(t9kVal, expected[i], `T9000 VM mismatch at binding ${i} (${b.expr})`);
    assert.equal(exprVal, expected[i], `decompiled expr mismatch at binding ${i} (${b.expr})`);
  }
});

// ---------------------------------------------------------------------------
// 3. SWF AVM1 0x63 / 0x64 / 0x65 Bit-Shift Lifting
// ---------------------------------------------------------------------------
test('3. SWF AVM1 lifter emits native shl/shr/lshr S-expressions for 0x63..0x65', () => {
  // Build raw DoAction bytecode:
  // Push(type=7 int32: 16), Push(type=7 int32: 2), BitLShift (0x63) -> SetVariable "a"
  // Push(type=7 int32: -16), Push(type=7 int32: 2), BitRShift (0x64) -> SetVariable "b"
  // Push(type=7 int32: -16), Push(type=7 int32: 2), BitURShift (0x65) -> SetVariable "c"
  const bytes: number[] = [];
  const pushStr = (s: string) => {
    const enc = [...Buffer.from(s, 'utf8'), 0];
    bytes.push(0x96, (1 + enc.length) & 0xff, ((1 + enc.length) >> 8) & 0xff, 0, ...enc);
  };
  const pushInt = (n: number) => {
    bytes.push(0x96, 5, 0, 7, n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff);
  };

  pushStr('a'); pushInt(16); pushInt(2); bytes.push(0x63, 0x1d);
  pushStr('b'); pushInt(-16); pushInt(2); bytes.push(0x64, 0x1d);
  pushStr('c'); pushInt(-16); pushInt(2); bytes.push(0x65, 0x1d);
  bytes.push(0x00);

  const buf = new Uint8Array(bytes);
  const rec = parseDoAction(new BitReader(buf, 0), buf.length);
  const byName = new Map(
    (rec.statements || [])
      .filter((s) => s.kind === 'setVar' && s.varName)
      .map((s) => [s.varName!, s.expr])
  );
  assert.equal(byName.get('a'), '(shl 16 2)');
  assert.equal(byName.get('b'), '(shr -16 2)');
  assert.equal(byName.get('c'), '(lshr -16 2)');
});

// ---------------------------------------------------------------------------
// 4. Declarative Bit Actions & flag-bits Skill
// ---------------------------------------------------------------------------
test('4. Declarative bit-set/bit-clear/bit-toggle gesture parsing, execution & flag-bits skill', () => {
  const { sandbox } = loadPlayerRuntime();
  const ast = `(:scene
    :id "bit-gesture-test"
    :type "Sim"
    :vars ((:var :name "flags" :val 0))
    :gestures (
      (:clickable :target "#btn-set-2" :action "bit-set" :var "flags" :bit 2)
      (:clickable :target "#btn-toggle-attr" :action "bit-toggle" :var "flags" :from-attr "data-bit")
      (:clickable :target "#btn-clear-mask" :action "bit-clear" :var "flags" :mask "0x05")
    )
  )`;
  const parsed = sandbox.parseAst(ast);
  assert.equal(parsed.gestures.length, 3);
  assert.equal(parsed.gestures[0].bit, 2);
  assert.equal(parsed.gestures[1].fromAttr, 'data-bit');
  assert.equal(parsed.gestures[2].mask, '0x05');

  const engine = {
    scene: parsed,
    vars: { flags: 0 },
    setVar(k: string, v: any) { this.vars[k] = v; },
    applyBindings() {},
  };
  const sub = new sandbox.ASTDirectGestureSubsystem(engine, null);

  // bit-set bit 2 -> 0b100 (4)
  sub._applyGesturePress(parsed.gestures[0], null, parsed);
  assert.equal(engine.vars.flags, 0b100);

  // bit-toggle bit 3 via data-bit="3" -> 0b1100 (12)
  const fakeEl = {
    hasAttribute: (k: string) => k === 'data-bit',
    getAttribute: (k: string) => (k === 'data-bit' ? '3' : null),
  };
  sub._applyGesturePress(parsed.gestures[1], fakeEl, parsed);
  assert.equal(engine.vars.flags, 0b1100);

  // bit-clear mask 0x05 (clears bits 0 & 2) -> 0b1000 (8)
  sub._applyGesturePress(parsed.gestures[2], null, parsed);
  assert.equal(engine.vars.flags, 0b1000);

  // flag-bits skill expansion check
  const skillAst = `(:scene :id "flag-skill-demo" :type "Sim" (:use-skill "flag-bits" :var "doors"))`;
  const skillScene = sandbox.parseAst(skillAst);
  const mutatedFlag = sandbox.ASTGesturesProfile.expandSceneSkills(skillScene);
  assert.equal(mutatedFlag, true, 'flag-bits skill must expand');
  assert.ok(skillScene.vars.doors, 'flag-bits should inject doors var');
  assert.ok(skillScene.vars.flagCount, 'flag-bits should inject flagCount var');
  const flagGestures = sandbox.ASTGesturesProfile._resolveSkillGestures(skillScene);
  assert.ok(flagGestures.some((g: any) => g.action === 'bit-toggle' && g.var === 'doors'));
  assert.ok(skillScene.bindings.some((b: any) => b.varName === 'flagCount' && b.expr === '(bit-count doors)'));
});

// ---------------------------------------------------------------------------
// 5. Multi-Slot Cartridge-Scoped Persistence & save-slots Skill
// ---------------------------------------------------------------------------
test('5. Multi-slot persistence: cartridge scoping, store-select, slot-mask-var, reset-empty, localStorage fallback & readonly gate', () => {
  // Use localStorage fallback (no ASTLocalStore)
  const { sandbox, backing } = loadPlayerRuntime({ withLocalStore: false, withLocalStorage: true });

  const skillAstA = `(:scene
    :id "quest-alpha"
    :type "Sim"
    :vars (
      (:var :name "score" :val 0)
      (:var :name "level" :val 1)
      (:var :name "flags" :val 0)
    )
    (:use-skill "save-slots" :slots "0,1,2" :vars "score,level,flags")
  )`;
  const sceneA = sandbox.parseAst(skillAstA);
  const mutatedSave = sandbox.ASTGesturesProfile.expandSceneSkills(sceneA);
  assert.equal(mutatedSave, true, 'save-slots skill must expand');
  const varsA: Record<string, any> = {};
  for (const [k, meta] of Object.entries<any>(sceneA.vars)) {
    varsA[k] = (meta && typeof meta === 'object') ? (meta.val ?? meta.defaultValue ?? 0) : meta;
  }
  const engineA = {
    scene: sceneA,
    vars: varsA,
    setVar(k: string, v: any) { this.vars[k] = v; },
    applyBindings() {},
  };
  const subA = new sandbox.ASTDirectGestureSubsystem(engineA, null);
  const gesturesA = sandbox.ASTGesturesProfile._resolveSkillGestures(sceneA);

  const gSelect = gesturesA.find((g: any) => g.action === 'store-select');
  const gSave = gesturesA.find((g: any) => g.action === 'store-save');
  const gLoad = gesturesA.find((g: any) => g.action === 'store-load');
  const gClear = gesturesA.find((g: any) => g.action === 'store-clear');
  assert.ok(gSelect && gSave && gLoad && gClear, 'save-slots skill must provide select/save/load/clear gestures');

  // Save state into Slot 0
  engineA.vars.score = 250;
  engineA.vars.level = 3;
  engineA.vars.flags = 0b1011;
  subA._applyGesturePress(gSave, null, sceneA);
  assert.equal(engineA.vars.saveStatus, 1);
  assert.equal(engineA.vars.savedSlotsMask, 0b001, 'slot 0 bit should be set');
  assert.ok(backing.has('ast_slot_quest-alpha_0'), 'key should be cartridge-scoped in localStorage fallback');

  // Select empty Slot 2 -> reset-empty resets score/level/flags to defaults
  const slotEl = (s: string) => ({
    hasAttribute: (k: string) => k === 'data-save-slot',
    getAttribute: (k: string) => (k === 'data-save-slot' ? s : null),
  });
  subA._applyGesturePress(gSelect, slotEl('2'), sceneA);
  assert.equal(engineA.vars.saveSlot, 2);
  assert.equal(engineA.vars.saveStatus, 0);
  assert.equal(engineA.vars.score, 0);
  assert.equal(engineA.vars.level, 1);
  assert.equal(engineA.vars.flags, 0);

  // Save different state into Slot 2 -> mask becomes 0b101 (5)
  engineA.vars.score = 999;
  engineA.vars.level = 7;
  engineA.vars.flags = 0b1111;
  subA._applyGesturePress(gSave, null, sceneA);
  assert.equal(engineA.vars.savedSlotsMask, 0b101, 'slots 0 and 2 bits should be set');

  // Switch back to Slot 0 -> autoload restores 250 / 3 / 0b1011
  subA._applyGesturePress(gSelect, slotEl('0'), sceneA);
  assert.equal(engineA.vars.saveSlot, 0);
  assert.equal(engineA.vars.saveStatus, 1);
  assert.equal(engineA.vars.score, 250);
  assert.equal(engineA.vars.level, 3);
  assert.equal(engineA.vars.flags, 0b1011);

  // Clear Slot 0 -> mask becomes 0b100 (4)
  subA._applyGesturePress(gClear, null, sceneA);
  assert.equal(engineA.vars.savedSlotsMask, 0b100, 'slot 0 bit should clear after store-clear');

  // Cartridge B isolation: same slot "2" in quest-beta must NOT see quest-alpha's data
  const sceneB = {
    id: 'quest-beta',
    vars: { score: { defaultValue: 0 }, saveSlot: { defaultValue: 2 }, savedSlotsMask: { defaultValue: 0 }, saveStatus: { defaultValue: 0 } },
    gestures: [],
  };
  const engineB = {
    scene: sceneB,
    vars: { score: 0, saveSlot: 2, savedSlotsMask: 0, saveStatus: 0 },
    setVar(k: string, v: any) { this.vars[k] = v; },
    applyBindings() {},
  };
  const subB = new sandbox.ASTDirectGestureSubsystem(engineB, null);
  subB._applyGesturePress(gLoad, null, sceneB);
  assert.equal(engineB.vars.score, 0, 'quest-beta must not read quest-alpha slot');
  assert.equal(engineB.vars.savedSlotsMask, 0, 'quest-beta slot mask must be 0');
  assert.equal(engineB.vars.saveStatus, 0);

  // Legacy single-slot local-save fallback compatibility
  backing.set('ast_slot_default', JSON.stringify({ bestScore: 777, score: 420 }));
  const legacyScene = { id: 'legacy-game', vars: { score: { defaultValue: 0 }, bestScore: { defaultValue: 0 } } };
  const legacyEngine = { scene: legacyScene, vars: { score: 0, bestScore: 0 }, setVar(k: string, v: any) { this.vars[k] = v; } };
  const subLegacy = new sandbox.ASTDirectGestureSubsystem(legacyEngine, null);
  subLegacy._applyGesturePress({ action: 'store-load', slot: 'default', vars: 'score', bestVar: 'bestScore' }, null, legacyScene);
  assert.equal(legacyEngine.vars.bestScore, 777, 'legacy pre-namespaced ast_slot_default should still load');
  assert.equal(legacyEngine.vars.score, 420);

  // ReadOnly policy lock blocks store-save and bit-toggle
  subA.setGesturePolicy({ preset: 'readonly' });
  engineA.vars.score = 12345;
  subA._applyGesturePress(gSave, null, sceneA);
  assert.equal(backing.has('ast_slot_quest-alpha_0'), false, 'readonly policy must block store-save');
});

console.log(`\nSummary: ${passed} test(s) passed.`);
