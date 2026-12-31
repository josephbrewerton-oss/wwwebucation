// scripts/test-tuple-v2.ts
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import {
  buildSafeActionTuple,
  createPlayerWebMcpTools,
  type PlayerMcpTransport,
} from '../src/engine/simWebMcpBridge';
import { parseAiActionTuples, NANO_ACT_TUPLE_REGEX } from '../src/engine/aicaller';
import {
  bindSitePlayerAdapter,
  executeSiteDirective,
} from '../src/engine/nanoSiteManager';
import { loadAstPlayerRuntimeIntoSandbox } from './invariants/harness';

async function main() {
  console.log('=== Tuple v2 Unified Verification Suite ===');

  // 1. Quote/paren-aware parsing & repeatable :var / :highlight / :click
  {
    const raw =
      '(:act :var "temp" 999 :var "conc" 3.5 :highlight "#beaker" :highlight "#graph" :zoom "#beaker" :orbit :theta 25 :phi -10 :click "#btn-difficulty" :action "step-slide" :delta 1 :say "Set voltage (5V) across (R1 + R2)")';
    const built = buildSafeActionTuple(
      { tuple: raw },
      { temp: { val: 25, min: 10, max: 80 }, conc: { val: 1, min: 0.5, max: 5 } }
    );
    assert.strictEqual(built.rejectedSelectors.length, 0);
    assert.strictEqual(built.rejectedActions.length, 0);
    assert.strictEqual(built.validSlotCount, 9, `Expected 9 valid slots, got ${built.validSlotCount}`);
    assert(built.tuple.includes(':var "temp" 80'), 'First :var must clamp to max 80');
    assert(built.tuple.includes(':var "conc" 3.5'), 'Second :var must be preserved');
    assert(built.tuple.includes(':highlight "#beaker"') && built.tuple.includes(':highlight "#graph"'), 'Multiple :highlight slots must be preserved');
    assert(built.tuple.includes(':zoom "#beaker"'), ':zoom slot preserved');
    assert(built.tuple.includes(':orbit :theta 25 :phi -10'), ':orbit slot preserved');
    assert(built.tuple.includes(':click "#btn-difficulty"'), ':click slot preserved');
    assert(built.tuple.includes(':action "step-slide" :delta 1'), ':action slot with :delta preserved');
    assert.strictEqual(built.sayText, 'Set voltage (5V) across (R1 + R2)', 'Parentheses inside :say must not truncate tuple');

    const aiParsed = parseAiActionTuples(raw);
    const varActions = aiParsed.actions.filter((a) => a.type === 'SET_VARIABLE');
    const hiActions = aiParsed.actions.filter((a) => a.type === 'HIGHLIGHT');
    assert.strictEqual(varActions.length, 2, 'parseAiActionTuples must parse multiple :var slots');
    assert.strictEqual(hiActions.length, 2, 'parseAiActionTuples must parse multiple :highlight slots');
    assert(aiParsed.actions.some((a) => a.type === 'CLICK_TARGET' && a.selector === '#btn-difficulty'), 'parseAiActionTuples must emit CLICK_TARGET');
    assert(aiParsed.actions.some((a) => a.type === 'GESTURE_ACTION' && a.action === 'step-slide' && a.delta === 1), 'parseAiActionTuples must emit GESTURE_ACTION');
    assert.strictEqual(aiParsed.sayText, 'Set voltage (5V) across (R1 + R2)', 'parseAiActionTuples must preserve parens inside :say');
    assert(NANO_ACT_TUPLE_REGEX.test('(:act :click "#btn-difficulty" :action "step-slide" :say "Next slide")'), 'NANO_ACT_TUPLE_REGEX must allow :click and :action');
    console.log('[✅ PASS] 1. Quote/paren-aware parsing, multi-var/highlight, and :click/:action grammar verified.');
  }

  // 2. Strict rejection of bad raw tuples & disallowed actions (no silent :seek 0.000 rewind)
  {
    const badRaw = buildSafeActionTuple({ tuple: '(:act :highlight "svg onload=alert(1)")' });
    assert.strictEqual(badRaw.validSlotCount, 0);
    assert.strictEqual(badRaw.rejectedSelectors.length, 1);
    assert(!badRaw.tuple.includes(':seek 0.000'), 'Must never silently rewind to :seek 0.000 on rejected raw tuple');

    const badAction = buildSafeActionTuple({ tuple: '(:act :action "site-directive")' });
    assert.strictEqual(badAction.validSlotCount, 0);
    assert.strictEqual(badAction.rejectedActions.length, 1);

    const mockTransport: PlayerMcpTransport = {
      readState: async () => null,
      setVar: async (name, value) => ({ name, value, clamped: false }),
      execActionTuple: async () => ({ ok: true, executedActions: ['say'] }),
    };
    const dispatchTool = createPlayerWebMcpTools(mockTransport).find((t) => t.name === 'ast_dispatch_action')!;
    let rawRejected = false;
    try {
      await dispatchTool.execute({ tuple: '(:act :highlight "svg onload=alert(1)")' });
    } catch (err: any) {
      rawRejected = /Unsafe SVG selector rejected/i.test(String(err?.message || ''));
    }
    assert.strictEqual(rawRejected, true, 'ast_dispatch_action must reject raw tuples whose only selector is unsafe');

    let actionRejected = false;
    try {
      await dispatchTool.execute({ tuple: '(:act :action "site-directive")' });
    } catch (err: any) {
      actionRejected = /Disallowed tuple action rejected/i.test(String(err?.message || ''));
    }
    assert.strictEqual(actionRejected, true, 'ast_dispatch_action must reject non-allowlisted :action values');
    console.log('[✅ PASS] 2. Strict raw-tuple selector & privileged-action rejection verified (no silent :seek 0.000).');
  }

  // 3. Player EXEC_ACTION_TUPLE + ASTAiDirector + Gesture Policy + Standalone WebMCP parity
  {
    const windowListeners: Record<string, Array<(evt: any) => void>> = {};
    const postedMessages: Array<{ msg: any }> = [];
    const registeredStandalone = new Map<string, any>();

    const sb: any = {
      console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, WeakSet,
      ArrayBuffer, DataView, Float32Array, Float64Array, Int32Array, Uint8Array,
      TextDecoder, TextEncoder, RegExp, Error, JSON,
      URLSearchParams, parseFloat, parseInt, isNaN, isFinite,
      setTimeout, clearTimeout,
      performance: { now: () => Date.now() },
      requestAnimationFrame: (cb: Function) => setTimeout(() => cb(Date.now()), 1),
      cancelAnimationFrame: (id: any) => clearTimeout(id),
      addEventListener: (type: string, fn: (evt: any) => void) => {
        (windowListeners[type] = windowListeners[type] || []).push(fn);
      },
      location: { origin: 'https://localhost:3000', search: '' },
      navigator: {
        modelContext: {
          registerTool: (tool: any) => registeredStandalone.set(tool.name, tool),
        },
      },
      parent: {
        postMessage: (msg: any) => postedMessages.push({ msg }),
      },
      document: {
        getElementById: () => null,
        querySelector: () => null,
        createElement: () => ({ style: {}, setAttribute: () => {} }),
        head: { appendChild: () => {} },
      },
    };
    sb.globalThis = sb;
    sb.self = sb;
    sb.window = sb;
    vm.createContext(sb);
    loadAstPlayerRuntimeIntoSandbox(sb, true);

    const eng = new sb.ASTVectorPlayerEngine({ container: null, autoplay: false, voiceEnabled: false });
    const ratesAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'rates-of-reaction.ast'), 'utf8');
    await eng.loadSceneData(eng.parseAst(ratesAst), false);

    // Attach lightweight gesture subsystem mock with real Host Gesture Policy enforcement
    let skillClicks = 0;
    let currentReadOnly = false;
    eng.gestures = {
      get gesturePolicy() {
        return { readOnly: currentReadOnly };
      },
      _getNormalizedSceneGestures: () => [
        { type: 'clickable', target: '#btn-difficulty', setVar: 'temp', val: 60 },
        { type: 'clickable', target: '#btn-next', action: 'step-slide', delta: 1 },
      ],
      _applyGesturePress: (g: any) => {
        if (currentReadOnly) return false;
        if (g.setVar) eng.setMemoryVar(g.setVar, g.val, true);
        if (g.action === 'step-slide') skillClicks++;
        return true;
      },
    };

    sb.setupPostMessageBridge(eng, null);

    const sendMsg = (data: Record<string, any>) => {
      for (const fn of windowListeners['message'] || []) {
        fn({ origin: 'https://localhost:3000', data });
      }
    };

    sendMsg({
      type: 'EXEC_ACTION_TUPLE',
      requestId: 'v2-multi',
      tuple: '(:act :var "temp" 45 :var "conc" 2 :click "#btn-difficulty" :action "step-slide" :say "Checking (45C)")',
    });
    const resMulti = postedMessages.find((m) => m.msg.requestId === 'v2-multi')?.msg;
    assert.strictEqual(resMulti?.ok, true);
    assert.strictEqual(eng.vars.temp, 60, ':click "#btn-difficulty" should trigger declarative gesture setting temp=60');
    assert.strictEqual(eng.vars.conc, 2, 'Second :var must mutate conc=2');
    assert.strictEqual(skillClicks, 1, ':action "step-slide" must invoke declarative skill handler');
    assert(resMulti.executedActions.includes('click') && resMulti.executedActions.includes('action') && resMulti.executedActions.includes('say'));

    // Enforce Host Gesture Policy readOnly=true blocking :click and :action
    currentReadOnly = true;
    sendMsg({
      type: 'EXEC_ACTION_TUPLE',
      requestId: 'v2-readonly',
      tuple: '(:act :click "#btn-difficulty" :action "step-slide")',
    });
    const resReadOnly = postedMessages.find((m) => m.msg.requestId === 'v2-readonly')?.msg;
    assert.strictEqual(resReadOnly?.ok, false, 'readOnly policy must block :click and :action mutations');
    assert.strictEqual(skillClicks, 1, 'Skill action count must remain unchanged under readOnly policy');
    currentReadOnly = false;

    // Standalone WebMCP reporting parity
    sb.registerStandaloneWebMcp(eng, null);
    const standaloneTool = registeredStandalone.get('ast_dispatch_action');
    assert(standaloneTool, 'Standalone ast_dispatch_action must be registered');
    const badStandalone = await standaloneTool.execute({ tuple: '(:act :highlight "bad selector" :action "site-directive")' });
    assert.strictEqual(badStandalone.ok, false, 'Standalone ast_dispatch_action must report ok=false when no valid slot executed');
    assert.strictEqual(badStandalone.rejectedSelectors.length, 1, 'Standalone must report rejectedSelectors');
    assert.strictEqual(badStandalone.rejectedActions.length, 1, 'Standalone must report rejectedActions');
    console.log('[✅ PASS] 3. Unified EXEC_ACTION_TUPLE, policy-gated :click/:action, and standalone WebMCP parity verified.');
  }

  // 4. WASM BIOS dispatch_tuple transparent bridge to Lumina Player when no EverymanBios is mounted
  {
    const bridgedTuples: string[] = [];
    bindSitePlayerAdapter({
      loadPreset: () => {},
      getActivePreset: () => 'rates-of-reaction',
      execActionTuple: async (tuple: string) => {
        bridgedTuples.push(tuple);
        return { ok: true, executedActions: ['bridged'] };
      },
    });

    try {
      const rPlay = await executeSiteDirective({ action: 'dispatch_tuple', slotId: 0, op: 6 });
      assert.strictEqual(rPlay.ok, true, 'op 6 (TOGGLE_PLAY) must bridge to active Lumina Player');
      assert.strictEqual(rPlay.detail.bridgedToPlayer, true);
      assert.strictEqual(rPlay.detail.translatedTuple, '(:act :action "toggle-play")');

      const rSeek = await executeSiteDirective({ action: 'dispatch_tuple', slotId: 0, op: 7, arg1: 0.42 });
      assert.strictEqual(rSeek.ok, true, 'op 7 (SET_T) must bridge to :seek');
      assert.strictEqual(rSeek.detail.translatedTuple, '(:act :seek 0.420)');

      const rVar = await executeSiteDirective({ action: 'dispatch_tuple', slotId: 1, op: 4, arg1: 55, name: 'temp' });
      assert.strictEqual(rVar.ok, true, 'op 4 (SET_VAL with name) must bridge to :var');
      assert.strictEqual(rVar.detail.translatedTuple, '(:act :var "temp" 55)');

      const rVarNoName = await executeSiteDirective({ action: 'dispatch_tuple', slotId: 1, op: 4, arg1: 55 });
      assert.strictEqual(rVarNoName.ok, false, 'op 4 without name on SVG player must return clear error');

      assert.strictEqual(bridgedTuples.length, 3);
    } finally {
      bindSitePlayerAdapter(null);
    }
    console.log('[✅ PASS] 4. site_dispatch_wasm_tuple transparent Lumina Player bridge verified.');
  }

  // 5. Hosted VM WebMCP telemetry, policy-gated media-key/media-type, Site Manifest & Nano Tutor
  {
    const { getSiteManifest } = await import('../src/engine/nanoSiteManager');
    const { getQuickQuestions } = await import('../src/surfaces/player/components/player/NanoAiTutorDrawer');

    // 5a. Action Tuple v2 codec + NANO_ACT_TUPLE_REGEX for media-key & media-type
    const keyBuilt = buildSafeActionTuple({ action: 'media-key', actionValue: 'Enter' });
    assert.strictEqual(keyBuilt.validSlotCount, 1);
    assert.strictEqual(keyBuilt.rejectedActions.length, 0);
    assert(keyBuilt.tuple.includes(':action "media-key" :val "Enter"'), `Unexpected media-key tuple: ${keyBuilt.tuple}`);
    assert(NANO_ACT_TUPLE_REGEX.test(keyBuilt.tuple), `NANO_ACT_TUPLE_REGEX must allow ${keyBuilt.tuple}`);

    const typeBuilt = buildSafeActionTuple({ action: 'media-type', actionValue: '42' });
    assert.strictEqual(typeBuilt.validSlotCount, 1);
    assert(typeBuilt.tuple.includes(':action "media-type" :val "42"'), `Unexpected media-type tuple: ${typeBuilt.tuple}`);
    assert(NANO_ACT_TUPLE_REGEX.test(typeBuilt.tuple), `NANO_ACT_TUPLE_REGEX must allow ${typeBuilt.tuple}`);

    const parsedType = parseAiActionTuples('(:act :action "media-type" :val "HELLO" :say "Typing HELLO")');
    assert(
      parsedType.actions.some((a) => a.type === 'GESTURE_ACTION' && a.action === 'media-type' && a.value === 'HELLO'),
      'parseAiActionTuples must parse :action "media-type" :val "HELLO"'
    );

    // 5b. Hosted VM telemetry + EXEC_ACTION_TUPLE media-key/media-type routing & readOnly gate
    const winListeners5: Record<string, Array<(evt: any) => void>> = {};
    const posted5: Array<{ msg: any }> = [];
    const sb5: any = {
      console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, WeakSet,
      ArrayBuffer, DataView, Float32Array, Float64Array, Int32Array, Uint8Array,
      TextDecoder, TextEncoder, RegExp, Error, JSON,
      URLSearchParams, parseFloat, parseInt, isNaN, isFinite,
      setTimeout, clearTimeout,
      performance: { now: () => Date.now() },
      requestAnimationFrame: (cb: Function) => setTimeout(() => cb(Date.now()), 1),
      cancelAnimationFrame: (id: any) => clearTimeout(id),
      addEventListener: (type: string, fn: (evt: any) => void) => {
        (winListeners5[type] = winListeners5[type] || []).push(fn);
      },
      location: { origin: 'https://localhost:3000', search: '' },
      parent: { postMessage: (msg: any) => posted5.push({ msg }) },
      document: {
        getElementById: () => null,
        querySelector: () => null,
        createElement: () => ({ style: {}, setAttribute: () => {} }),
        head: { appendChild: () => {} },
      },
    };
    sb5.globalThis = sb5;
    sb5.self = sb5;
    sb5.window = sb5;
    vm.createContext(sb5);
    loadAstPlayerRuntimeIntoSandbox(sb5, true);

    const eng5 = new sb5.ASTVectorPlayerEngine({ container: null, autoplay: false, voiceEnabled: false });
    const ratesAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'rates-of-reaction.ast'), 'utf8');
    await eng5.loadSceneData(eng5.parseAst(ratesAst), false);

    // Mount lightweight hosted VM stub matching ASTBbcRuntime.getTelemetrySummary()
    eng5._bbcVm = {
      _mounted: true,
      getTelemetrySummary: () => ({
        runtime: 'bbc-basic',
        dialect: 'bbc',
        mode: 7,
        running: true,
        waitingForInput: true,
        cpu6502Active: false,
        line: 20,
        ticks: 12,
        error: null,
        screenText: 'HELLO BBC MICRO\nENTER GUESS?',
      }),
    };

    const routedKeys: Array<{ eventName: string; key: string; code: string }> = [];
    let ro5 = false;
    eng5.gestures = {
      get gesturePolicy() { return { readOnly: ro5 }; },
      hasActiveMediaInputSink: () => true,
      routeMediaInputEvent: (eventName: string, ev: any) => {
        routedKeys.push({ eventName, key: ev.key, code: ev.code });
        return { routed: true, consumed: true };
      },
    };

    const stateSummary = eng5.getEngineStateSummary(false);
    assert(stateSummary.hostedVm && stateSummary.hostedVm.runtime === 'bbc-basic', 'getEngineStateSummary must include hostedVm snapshot');
    assert(stateSummary.hostedVm.screenText.includes('HELLO BBC MICRO'), 'hostedVm snapshot must expose live screenText');

    // Verify ast_read_state WebMCP tool exposes hostedVm
    const readTool = createPlayerWebMcpTools({
      readState: async () => stateSummary,
      setVar: async (name, value) => ({ name, value, clamped: false }),
      execActionTuple: async () => ({ ok: true, executedActions: [] }),
    }).find((t) => t.name === 'ast_read_state')!;
    const readRes = await readTool.execute({ includeSvgBytes: false });
    assert.strictEqual(readRes.ok, true);
    assert.strictEqual(readRes.hostedVm?.runtime, 'bbc-basic');
    assert.strictEqual(readRes.hostedVm?.waitingForInput, true);

    sb5.setupPostMessageBridge(eng5, null);
    const send5 = (data: Record<string, any>) => {
      for (const fn of winListeners5['message'] || []) fn({ origin: 'https://localhost:3000', data });
    };

    send5({ type: 'EXEC_ACTION_TUPLE', requestId: 'm-key', tuple: '(:act :action "media-key" :val "Enter")' });
    const keyRes = posted5.find((m) => m.msg.requestId === 'm-key')?.msg;
    assert.strictEqual(keyRes?.ok, true, 'media-key must succeed when media sink is active');
    assert.deepStrictEqual(
      routedKeys.map((k) => `${k.eventName}:${k.key}`),
      ['keydown:Enter', 'keyup:Enter']
    );

    routedKeys.length = 0;
    send5({ type: 'EXEC_ACTION_TUPLE', requestId: 'm-type', tuple: '(:act :action "media-type" :val "42")' });
    const typeRes = posted5.find((m) => m.msg.requestId === 'm-type')?.msg;
    assert.strictEqual(typeRes?.ok, true, 'media-type must succeed when media sink is active');
    assert.deepStrictEqual(
      routedKeys.map((k) => `${k.eventName}:${k.key}`),
      ['keydown:4', 'keyup:4', 'keydown:2', 'keyup:2']
    );

    // Host Gesture Policy readOnly must block media-key & media-type
    ro5 = true;
    routedKeys.length = 0;
    send5({ type: 'EXEC_ACTION_TUPLE', requestId: 'm-ro', tuple: '(:act :action "media-key" :val "Enter" :action "media-type" :val "HI")' });
    const roRes = posted5.find((m) => m.msg.requestId === 'm-ro')?.msg;
    assert.strictEqual(roRes?.ok, false, 'readOnly policy must block media-key and media-type');
    assert.strictEqual(routedKeys.length, 0, 'No synthetic media keys may route when readOnly is true');

    // 5c. Site Manifest runtimeKind & byoRomsInstalled + Nano Tutor quick questions
    const prevLs = (globalThis as any).localStorage;
    try {
      (globalThis as any).localStorage = {
        getItem: (k: string) => (k === 'lumina_bbc_byo_roms' ? JSON.stringify({ os: 'AA==', basic: 'BB==' }) : null),
      };
      bindSitePlayerAdapter({
        loadPreset: () => {},
        getActivePreset: () => 'bbc-demo-game',
      });
      const manifest = getSiteManifest();
      assert.deepStrictEqual(manifest.catalog.byoRomsInstalled, ['basic', 'os'], 'Site manifest must report sorted BYO-ROM slot names without ROM bytes');
      assert.strictEqual(manifest.catalog.activeCartridge?.runtimeKind, 'bbc-basic', 'Site manifest must classify bbc-* cartridge runtimeKind');
    } finally {
      bindSitePlayerAdapter(null);
      (globalThis as any).localStorage = prevLs;
    }

    const bbcQs = getQuickQuestions('bbc-demo', { isImported: true, title: 'BBC Demo', hostedVm: { runtime: 'bbc-basic' } });
    assert(bbcQs.some((q) => /BASIC|6502|screen/i.test(q)), 'BBC quick questions must adapt to BBC BASIC runtime');
    const p8Qs = getQuickQuestions('pico8-demo', { isImported: true, title: 'PICO Cart', hostedVm: { runtime: 'pico8' } });
    assert(p8Qs.some((q) => /_update|_draw|sprites/i.test(q)), 'PICO-8 quick questions must adapt to PICO-8 runtime');
    const epubQs = getQuickQuestions('epub-book', { isImported: true, title: 'Treasure Island', skills: ['storybook-reader'] });
    assert(epubQs.some((q) => /vocabulary|comprehension|chapter|section/i.test(q)), 'EPUB quick questions must adapt to storybook-reader EPUB');

    console.log('[✅ PASS] 5. Hosted VM WebMCP telemetry, media-key/media-type policy gate, Site Manifest BYO-ROMs/runtimeKind & Nano Tutor verified.');
  }

  console.log('\n🎉 All 5 Tuple v2 verification suites passed!');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Tuple v2 verification failed:', err);
  process.exit(1);
});
