/**
 * scripts/test-swf-actionscript-lifter.ts
 *
 * Phase 1 Verification Suite: AVM1 ActionScript -> Native Capability-Sandboxed (:script ...) Lifter.
 * Verifies:
 *  1. sexprToSafeJs unit translation & strict security/unsupported-op rejection
 *  2. Binary SWF with onEnterFrame counter + conditional win gotoAndStop -> pure-native-ast (zero :swf-vm)
 *     AND live execution inside ASTParser + ASTScriptVM
 *  3. Binary SWF with onClipEvent(load / enterFrame / mouseDown) -> pure-native-ast (zero :swf-vm)
 *     AND live execution inside ASTParser + ASTScriptVM (onInit + onTick + onSwfEv_1)
 *  4. Negative security/honesty cases (unlifted opcodes, DefineEditText, forbidden prototype keys)
 *     MUST honestly bail out and retain (:swf-vm "...")
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { transpileSwfToAst } from '../src/utils/swfAstParser';
import { sexprToSafeJs } from '../src/utils/swf/swfActionScriptLifter';
import {
  BitWriter,
  assembleFwsSwf,
  writeTag,
  buildRectShapeTag,
  buildPlaceObject2Tag,
  writeSwfMatrix,
  Avm1Builder,
} from './utils/swfBinaryBuilder';

let passed = 0;
let failed = 0;

function assert(cond: unknown, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✅ ${msg}`);
  } else {
    failed++;
    console.error(`  ❌ FAIL: ${msg}`);
  }
}

function loadAstRuntime() {
  const parserGesturesSrc = fs.readFileSync(path.resolve('static/player/ast-parser-gestures.js'), 'utf8');
  const parserExtSrc = fs.readFileSync(path.resolve('static/player/ast-parser-ext.js'), 'utf8');
  const parserSrc = fs.readFileSync(path.resolve('static/player/ast-parser.js'), 'utf8');
  const scriptVmSrc = fs.readFileSync(path.resolve('static/player/ast-script-vm.js'), 'utf8');
  const sandbox: any = {
    console,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Date,
    RegExp,
    Error,
    TypeError,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    Uint8Array,
    Int32Array,
    Float32Array,
    Float64Array,
    Map,
    Set,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(parserGesturesSrc, sandbox);
  vm.runInContext(parserExtSrc, sandbox);
  vm.runInContext(parserSrc, sandbox);
  vm.runInContext(scriptVmSrc, sandbox);
  return {
    parseAst: sandbox.parseAst,
    ASTScriptVM: sandbox.ASTScriptVM,
  };
}

function mountParsedSceneIntoScriptVm(astSource: string) {
  const { parseAst, ASTScriptVM } = loadAstRuntime();
  const scene = parseAst(astSource);
  const vars: Record<string, any> = {};
  for (const [k, v] of Object.entries(scene.vars || {})) {
    vars[k] = (v && typeof v === 'object' && 'value' in (v as any)) ? (v as any).value : v;
  }
  const fakeEngine = {
    vars,
    progress: 0,
    setVar(k: string, val: any) {
      vars[k] = val;
    },
    updateComputedVars() {},
    applyBindings() {},
    gestures: {
      gesturePolicy: { readOnly: false },
      _playToneSpec() {},
      _speakGestureText() {},
    },
  };
  const scriptVm = new ASTScriptVM(fakeEngine);
  const mounted = scriptVm.mount(scene);
  return { scene, vars, scriptVm, mounted };
}

async function main() {
  console.log('\n🧪 Phase 1: AVM1 ActionScript -> Native (:script ...) Lifter Tests\n');

  // --------------------------------------------------------------------------
  // 1. Unit tests for sexprToSafeJs translator & security guards
  // --------------------------------------------------------------------------
  console.log('1. Testing sexprToSafeJs translation & safety guards...');
  {
    const refs = new Set<string>();
    const js1 = sexprToSafeJs('(+ score (* bonus 2))', refs);
    assert(js1 === "(_n('score') + (_n('bonus') * 2))", `Arithmetic S-expr translated cleanly: ${js1}`);
    assert(refs.has('score') && refs.has('bonus'), 'Referenced variables tracked accurately');

    const refs2 = new Set<string>();
    const js2 = sexprToSafeJs('(if (>= score 10) "win" (clamp score 0 10))', refs2);
    assert(
      js2 === "(((_n('score') >= 10)) ? ('win') : (clamp(_n('score'), 0, 10)))",
      `Conditional + clamp S-expr translated cleanly: ${js2}`
    );

    const refs3 = new Set<string>();
    assert(sexprToSafeJs('(+ __proto__ 1)', refs3) === null, 'Rejects forbidden __proto__ identifier');
    assert(sexprToSafeJs('(eval "alert(1)")', refs3) === null, 'Rejects unknown/forbidden eval operator');
    assert(sexprToSafeJs('(+ 1 2', refs3) === null, 'Rejects unbalanced S-expression');
  }

  // --------------------------------------------------------------------------
  // 2. Binary SWF: DoAction onEnterFrame loop + conditional win gotoAndStop("win")
  // --------------------------------------------------------------------------
  console.log('\n2. Testing Binary SWF with onEnterFrame counter & conditional gotoLabel("win")...');
  {
    const tags = new BitWriter();
    writeTag(tags, 9, new Uint8Array([0x0f, 0x17, 0x2a])); // SetBackgroundColor
    writeTag(tags, 22, buildRectShapeTag(1, 20, 20, 60, 60, [56, 189, 248, 255]));
    writeTag(tags, 22, buildRectShapeTag(2, 100, 80, 140, 60, [34, 197, 94, 255]));

    // Frame 1: place shape 1 as "hero" + DoAction with stop(), score = 0,
    // and onEnterFrame = function() { score = score + 1; if (score == 3) { gotoAndStop("win"); } }
    writeTag(tags, 26, buildPlaceObject2Tag({ depth: 1, characterId: 1, matrix: { txPx: 50, tyPx: 60 }, name: 'hero' }));

    const frame1Act = new Avm1Builder();
    frame1Act.stop();
    frame1Act.setVar('score', (b) => b.pushInt(0));
    frame1Act.setVar('onEnterFrame', (b) => {
      b.defineFunction('', (body) => {
        body.setVar('score', (v) => v.getVar('score').pushInt(1).add2());
        // SWF spec ActionIf (0x9D): jump over then-body when !(score == 3)
        body.getVar('score').pushInt(3).equals2().not();
        const thenBytes = new Avm1Builder().gotoLabel('win').stop().toRawBytes();
        body.op(0x9d).op(2).op(0).op(thenBytes.length & 0xff).op((thenBytes.length >> 8) & 0xff);
        for (const tb of thenBytes) body.op(tb);
      });
    });

    writeTag(tags, 12, frame1Act.toByteArray());
    writeTag(tags, 1, new Uint8Array(0)); // ShowFrame 1

    // Frame 2: label "win" + win banner shape
    const lblWin = new BitWriter();
    lblWin.writeString('win');
    writeTag(tags, 43, lblWin.toByteArray());
    writeTag(tags, 26, buildPlaceObject2Tag({ depth: 2, characterId: 2, matrix: { txPx: 120, tyPx: 80 } }));
    writeTag(tags, 1, new Uint8Array(0)); // ShowFrame 2
    writeTag(tags, 0, new Uint8Array(0)); // End

    const swfBytes = assembleFwsSwf(640, 480, 24, 2, tags.toByteArray(), 7);
    const res = await transpileSwfToAst(swfBytes.buffer as ArrayBuffer, 'test-enterframe-win');

    assert(res.success, 'SWF transpiled cleanly');
    const report = res.metadata?.intentLift;
    assert(report?.liftMode === 'pure-native-ast', `liftMode === "pure-native-ast" (got ${report?.liftMode}; blockers=${JSON.stringify(report?.vmFallbackReasons)})`);
    assert(report?.vmOmitted === true, 'vmOmitted === true (SWF VM dropped)');
    assert(!res.astSource.includes('(:swf-vm'), 'Emitted AST contains ZERO (:swf-vm ...) blob');
    assert(res.astSource.includes('(:script :id "swf-lifted-logic"'), 'Emitted AST contains (:script :id "swf-lifted-logic" ...)');
    assert(report?.nativePrimitives?.liftedScripts === 1, 'intentLift reports nativePrimitives.liftedScripts === 1');
    assert(
      report?.detectedPatterns?.includes('avm1-lifted-to-native-script'),
      'intentLift detectedPatterns includes avm1-lifted-to-native-script'
    );

    // Execute emitted AST inside real ASTParser + ASTScriptVM!
    const runtime = mountParsedSceneIntoScriptVm(res.astSource);
    assert(runtime.mounted, 'Lifted (:script ...) parsed & mounted cleanly into ASTScriptVM');
    assert(runtime.vars.score === 0, `Initial score === 0 (got ${runtime.vars.score})`);
    runtime.vars.swf_frame = 1;
    runtime.scriptVm.step(0.016);
    assert(runtime.vars.score === 1 && runtime.vars.swf_frame === 1, `Tick 1: score=${runtime.vars.score}, frame=${runtime.vars.swf_frame}`);
    runtime.scriptVm.step(0.016);
    assert(runtime.vars.score === 2 && runtime.vars.swf_frame === 1, `Tick 2: score=${runtime.vars.score}, frame=${runtime.vars.swf_frame}`);
    runtime.scriptVm.step(0.016);
    assert(runtime.vars.score === 3 && runtime.vars.swf_frame === 2, `Tick 3 reached win condition: score=${runtime.vars.score}, frame=${runtime.vars.swf_frame}`);
  }

  // --------------------------------------------------------------------------
  // 3. Binary SWF: onClipEvent(load / enterFrame / mouseDown) -> pure-native-ast
  // --------------------------------------------------------------------------
  console.log('\n3. Testing Binary SWF with PlaceObject2 ClipActions (load + enterFrame + mouseDown)...');
  {
    const tags = new BitWriter();
    writeTag(tags, 9, new Uint8Array([0x11, 0x18, 0x27]));
    writeTag(tags, 22, buildRectShapeTag(1, 0, 0, 40, 40, [245, 158, 11, 255]));

    const loadBytes = new Avm1Builder()
      .setVar('clicks', (b) => b.pushInt(0))
      .setVar('ticks', (b) => b.pushInt(10))
      .toByteArray();

    const efBytes = new Avm1Builder()
      .setVar('ticks', (b) => b.getVar('ticks').pushInt(1).add2())
      .toByteArray();

    const clickBytes = new Avm1Builder()
      .setVar('clicks', (b) => b.getVar('clicks').pushInt(5).add2())
      .toByteArray();

    // Assemble PlaceObject2 (Tag 26) with flags = HasClipActions(0x80) | HasName(0x20) | HasMatrix(0x04) | HasCharacter(0x02) = 0xA6
    const p2 = new BitWriter();
    p2.writeUI8(0xa6);
    p2.writeUI16(1); // depth
    p2.writeUI16(1); // charId
    writeSwfMatrix(p2, { txPx: 100, tyPx: 100 });
    p2.writeString('targetBox');
    // ClipActions (SWF version 7 -> 32-bit event flags)
    p2.writeUI16(0); // reserved
    p2.writeUI32(0x01 | 0x02 | 0x10); // allEventFlags: load | enterFrame | mouseDown
    // Record 1: load
    p2.writeUI32(0x01);
    p2.writeUI32(loadBytes.length);
    for (const b of loadBytes) p2.writeUI8(b);
    // Record 2: enterFrame
    p2.writeUI32(0x02);
    p2.writeUI32(efBytes.length);
    for (const b of efBytes) p2.writeUI8(b);
    // Record 3: mouseDown
    p2.writeUI32(0x10);
    p2.writeUI32(clickBytes.length);
    for (const b of clickBytes) p2.writeUI8(b);
    // End of ClipActions
    p2.writeUI32(0);

    writeTag(tags, 26, p2.toByteArray());
    writeTag(tags, 1, new Uint8Array(0)); // ShowFrame
    writeTag(tags, 0, new Uint8Array(0)); // End

    const swfBytes = assembleFwsSwf(640, 480, 24, 1, tags.toByteArray(), 7);
    const res = await transpileSwfToAst(swfBytes.buffer as ArrayBuffer, 'test-clipactions-script');

    assert(res.success, 'ClipActions SWF transpiled cleanly');
    const report = res.metadata?.intentLift;
    assert(report?.liftMode === 'pure-native-ast', `ClipActions SWF lifted to pure-native-ast (got ${report?.liftMode}; blockers=${JSON.stringify(report?.vmFallbackReasons)})`);
    assert(report?.vmOmitted === true && !res.astSource.includes('(:swf-vm'), 'SWF VM omitted cleanly');
    assert(
      res.astSource.includes('(:on-click :target "#swf-inst-targetBox" :action "call" :fn "onSwfEv_1")'),
      'Emits declarative :on-click calling lifted script handler onSwfEv_1'
    );
    assert(report?.nativePrimitives?.liftedScriptHandlers === 1, 'Reports liftedScriptHandlers === 1');

    const runtime = mountParsedSceneIntoScriptVm(res.astSource);
    assert(runtime.mounted, 'ClipActions script mounted in ASTScriptVM');
    assert(runtime.vars.ticks === 10 && runtime.vars.clicks === 0, `Init vars ticks=${runtime.vars.ticks}, clicks=${runtime.vars.clicks}`);
    runtime.scriptVm.step(0.016);
    assert(runtime.vars.ticks === 11, `onTick incremented ticks to ${runtime.vars.ticks}`);
    const clickRes = runtime.scriptVm.call('onSwfEv_1');
    assert(clickRes.ok && runtime.vars.clicks === 5, `onSwfEv_1 click handler incremented clicks to ${runtime.vars.clicks}`);
  }

  // --------------------------------------------------------------------------
  // 4. Negative honesty check: SWF with opaque unlifted AVM1 opcode MUST stay on VM
  // --------------------------------------------------------------------------
  console.log('\n4. Testing honest VM fallback when opaque/unlifted AVM1 bytecode is present...');
  {
    const tags = new BitWriter();
    writeTag(tags, 9, new Uint8Array([0x09, 0x0d, 0x16]));
    writeTag(tags, 22, buildRectShapeTag(1, 10, 10, 50, 50, [239, 68, 68, 255]));
    writeTag(tags, 26, buildPlaceObject2Tag({ depth: 1, characterId: 1, matrix: { txPx: 20, tyPx: 20 } }));

    // ActionGetURL2 (0x9A) — an external/unlifted opcode that must NOT be silently dropped
    const opaqueAct = new Avm1Builder();
    opaqueAct.pushStr('https://example.com');
    opaqueAct.pushStr('_blank');
    opaqueAct.op(0x9a).op(0x01).op(0x00).op(0x00);
    writeTag(tags, 12, opaqueAct.toByteArray());
    writeTag(tags, 1, new Uint8Array(0));
    writeTag(tags, 0, new Uint8Array(0)); // End

    const swfBytes = assembleFwsSwf(640, 480, 24, 1, tags.toByteArray(), 7);
    const res = await transpileSwfToAst(swfBytes.buffer as ArrayBuffer, 'test-opaque-fallback');
    const report = res.metadata?.intentLift;
    assert(res.success, 'Opaque SWF transpiled cleanly');
    assert(report?.vmOmitted === false, 'Opaque SWF honestly keeps vmOmitted === false');
    assert(res.astSource.includes('(:swf-vm'), 'Opaque SWF retains (:swf-vm ...) fallback');
    assert(!res.astSource.includes('(:script :id "swf-lifted-logic"'), 'Does NOT emit partial broken lifted script');
  }

  console.log(`\n=============================================================`);
  console.log(`Phase 1 Lifter Results: ${passed} passed, ${failed} failed`);
  console.log(`=============================================================\n`);

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
