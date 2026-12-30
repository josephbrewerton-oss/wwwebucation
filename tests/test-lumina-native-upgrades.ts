/**
 * Verification Suite: Native Lumina Runtime Upgrades
 *
 * Tests the 3 core engine & gesture VM upgrades inspired by PICO-8:
 *  1. Zero-Geometry Declarative :palette Swapping (AST + .astb parity + cached DOM updates + O(1) dirty check)
 *  2. Declarative Step-by-Step :coroutine Timelines (AST + .astb parity + :wait + :wait-var + :set + :add + :palette + :loop + reset)
 *  3. Zero-Drop Sub-Frame Key Latching, Edge-Trigger :press-var & .astb keyBindings Parity + Toggle-Key Protection
 *  4. Declarative site-gestures actions ('set-palette', 'cycle-palette', 'start-coroutine', 'stop-coroutine')
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { compileAstTextToBytecode } from '../src/utils/bytecode/astbTextCompiler';
import { decompileBytecodeToScene } from '../src/utils/bytecode/astbDecoder';

let passed = 0;
let failed = 0;

function assert(cond: unknown, msg: string): void {
  if (cond) {
    passed++;
    console.log(`  PASS: ${msg}`);
  } else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function createMockElement(tag: string, attrs: Record<string, string> = {}) {
  const attrMap = new Map<string, string>(Object.entries(attrs));
  let setCount = 0;
  return {
    tagName: tag,
    id: attrs.id || '',
    getAttribute(k: string) {
      return attrMap.has(k) ? attrMap.get(k)! : null;
    },
    setAttribute(k: string, v: string) {
      attrMap.set(k, String(v));
      setCount++;
    },
    hasAttribute(k: string) {
      return attrMap.has(k);
    },
    removeAttribute(k: string) {
      attrMap.delete(k);
    },
    get _setCount() {
      return setCount;
    },
    _resetSetCount() {
      setCount = 0;
    },
    classList: {
      add() {},
      remove() {},
      contains() { return false; }
    }
  };
}

function bootRuntimeSandbox() {
  const playerDir = path.resolve(process.cwd(), 'static/player');
  const sandbox: any = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    JSON,
    Uint8Array,
    Int16Array,
    Float32Array,
    Float64Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    performance: { now: () => Date.now() },
    setTimeout,
    clearTimeout,
    URL,
    URLSearchParams,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    location: { search: '', href: 'http://localhost/' },
    document: {
      body: { classList: { contains: () => false } },
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {}
    },
    window: null as any,
    globalThis: null as any
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  const loadScript = (name: string) => {
    const code = fs.readFileSync(path.join(playerDir, name), 'utf8');
    vm.runInContext(code, ctx, { filename: name });
  };

  loadScript('ast-parser-gestures.js');
  loadScript('ast-parser-ext.js');
  loadScript('ast-parser.js');
  loadScript('ast-bytecode-decoder.js');
  loadScript('ast-binding-runtime.js');
  loadScript('ast-engine.js');
  loadScript('site-gestures-profile.js');
  loadScript('site-gestures-actions.js');
  loadScript('site-gestures-compound.js');
  loadScript('site-gestures-drag.js');
  loadScript('site-gestures-keyboard.js');
  loadScript('site-gestures-input.js');
  loadScript('site-gestures.js');

  return sandbox;
}

async function run() {
  console.log('\n=== Native Lumina Runtime Upgrades Test Suite ===\n');
  const sb = bootRuntimeSandbox();

  const SAMPLE_AST = `
(scene
  :id "native-upgrade-lab"
  :title "Native Upgrade Lab"
  :type "Sim"
  :duration 10
  :vars (
    (score :val 0 :min 0 :max 100)
    (phase :val 0 :min 0 :max 5)
    (ready :val 0 :min 0 :max 1)
    (mute :val 0 :min 0 :max 1)
  )
  (:palette
    :var "theme"
    :default "day"
    (:swatch "day" :colors ("#0f172a" "#38bdf8" "#f8fafc") :map (("bg" "#0f172a") ("accent" "#38bdf8")))
    (:swatch "night" :colors ("#020617" "#818cf8" "#e2e8f0") :map (("bg" "#020617") ("accent" "#818cf8")))
    (:swatch "contrast" :colors ("#000000" "#ffff00" "#ffffff") :map (("bg" "#000000") ("accent" "#ffff00")))
  )
  (:coroutine "intro"
    :autostart true
    :loop false
    (:step :set ("phase" 1) :add ("score" 10) :palette "night" :wait 0.5)
    (:step :set ("phase" 2) :wait-var ("ready" ">=" 1))
    (:step :set ("phase" 3) :add ("score" 25) :palette "contrast")
  )
  (:coroutine "pulse"
    :autostart false
    :loop true
    (:step :add ("score" 1) :wait 0.25)
  )
  (:key-bindings
    (:bind :code "Space" :key " " :var "jump_hold" :press-var "jump_pressed" :latch true :label "Jump")
    (:bind :code "ArrowRight" :key "ArrowRight" :var "move_right" :press-var "right_pressed")
  )
  (:gestures
    (:key :code "KeyM" :key "m" :toggle-var "mute")
    (:clickable :target "#btn-night" :action "set-palette" :palette "night")
    (:clickable :target "#btn-cycle" :action "cycle-palette" :delta 1)
    (:clickable :target "#btn-pulse" :action "start-coroutine" :coroutine "pulse")
    (:clickable :target "#btn-stop" :action "stop-coroutine" :coroutine "pulse")
  )
)
`;

  // 1. AST Parsing
  console.log('1. AST Parsing (palettes, coroutines, keyBindings + press-var)');
  const parsed = sb.parseAst(SAMPLE_AST);
  assert(parsed && parsed.palettes && parsed.palettes.var === 'theme', 'Parsed :palette var="theme"');
  assert(parsed.palettes.default === 'day', 'Parsed :palette default="day"');
  assert(Array.isArray(parsed.palettes.order) && parsed.palettes.order.length === 3, 'Parsed 3 palette swatches in deterministic order');
  assert(parsed.palettes.swatches.contrast.map.accent === '#ffff00', 'Parsed named :map swatch entries');
  assert(Array.isArray(parsed.coroutines) && parsed.coroutines.length === 2, 'Parsed 2 :coroutine definitions');
  assert(parsed.coroutines[0].id === 'intro' && parsed.coroutines[0].autostart === true, 'Parsed autostart coroutine "intro"');
  assert(parsed.coroutines[0].steps.length === 3, 'Parsed 3 steps in "intro" coroutine');
  assert(parsed.coroutines[0].steps[1].waitVar[0] === 'ready' && parsed.coroutines[0].steps[1].waitVar[2] === '>=', 'Parsed :wait-var with comparison operator');
  const jumpKb = parsed.keyBindings.find((k: any) => k.code === 'Space');
  const muteKb = parsed.keyBindings.find((k: any) => k.code === 'KeyM');
  assert(jumpKb && jumpKb.var === 'jump_hold' && jumpKb.pressVar === 'jump_pressed' && jumpKb.stateBinding === true, 'Parsed :key-bindings with :var and :press-var');
  assert(muteKb && muteKb.stateBinding === false, 'Mirrored :toggle-var key gesture marked stateBinding=false so keyup will not clobber it');

  // 2. .astb Binary Bytecode Round-Trip Parity (TS decoder + Browser JS decoder)
  console.log('\n2. .astb Binary Bytecode Round-Trip Parity');
  const astbBytes = compileAstTextToBytecode(SAMPLE_AST);
  assert(astbBytes instanceof Uint8Array && astbBytes.length > 32, `Compiled .astb bytecode (${astbBytes.length} bytes)`);

  const tsDecoded = decompileBytecodeToScene(astbBytes);
  assert(tsDecoded.palettes?.var === 'theme' && tsDecoded.palettes.order.length === 3, 'TS .astb decoder restored palettes');
  assert(Array.isArray(tsDecoded.coroutines) && tsDecoded.coroutines.length === 2, 'TS .astb decoder restored coroutines');
  assert(Array.isArray(tsDecoded.keyBindings) && tsDecoded.keyBindings.some((k: any) => k.pressVar === 'jump_pressed'), 'TS .astb decoder restored keyBindings with pressVar');

  const jsDecoded = sb.decompileBytecode(astbBytes);
  assert(jsDecoded.palettes?.var === 'theme' && jsDecoded.palettes.swatches.night.colors[1] === '#818cf8', 'Browser JS .astb decoder restored palettes');
  assert(Array.isArray(jsDecoded.coroutines) && jsDecoded.coroutines[0].steps[1].waitVar[2] === '>=', 'Browser JS .astb decoder restored coroutines');
  assert(Array.isArray(jsDecoded.keyBindings) && jsDecoded.keyBindings.some((k: any) => k.code === 'Space' && k.pressVar === 'jump_pressed'), 'Browser JS .astb decoder restored keyBindings');

  // 3. Live Zero-Geometry :palette Runtime
  console.log('\n3. Zero-Geometry :palette Runtime & O(1) Dirty Check');
  const bgEl = createMockElement('rect', { id: 'bg', 'data-pal': 'bg' });
  const ringEl = createMockElement('circle', { id: 'ring', 'data-pal': '1', 'data-pal-stroke': '2' });
  const stopEl = createMockElement('stop', { id: 'st0', 'data-pal-stop': 'accent' });
  const mockSvg = {
    querySelectorAll(sel: string) {
      if (sel.includes('data-pal')) return [bgEl, ringEl, stopEl];
      return [];
    },
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {}
  };

  const engine = new sb.ASTVectorPlayerEngine();
  engine.getStageSvg = () => mockSvg;
  engine.scene = jsDecoded;
  engine.vars = { score: 0, phase: 0, ready: 0, mute: 0 };
  engine.initKeyBindings(jsDecoded);
  engine.initPalettes(jsDecoded);
  engine.initCoroutines(jsDecoded);

  assert(engine.vars.theme === 'day', 'Default palette var initialized to "day"');
  assert(bgEl.getAttribute('fill') === '#0f172a', 'Mapped data-pal="bg" applied day fill #0f172a');
  assert(ringEl.getAttribute('fill') === '#38bdf8' && ringEl.getAttribute('stroke') === '#f8fafc', 'Indexed data-pal & data-pal-stroke applied');
  assert(stopEl.getAttribute('stop-color') === '#38bdf8', 'Mapped data-pal-stop applied');

  bgEl._resetSetCount();
  ringEl._resetSetCount();
  const redundant = engine.applyPalette(false);
  assert(redundant === false && bgEl._setCount === 0 && ringEl._setCount === 0, 'O(1) dirty check performs 0 DOM writes when palette is unchanged');

  engine.setPalette('night');
  assert(engine.vars.theme === 'night' && bgEl.getAttribute('fill') === '#020617' && ringEl.getAttribute('fill') === '#818cf8', 'setPalette("night") recoloured SVG cleanly');

  engine.cyclePalette(1);
  assert(engine.vars.theme === 'contrast' && bgEl.getAttribute('fill') === '#000000' && ringEl.getAttribute('fill') === '#ffff00', 'cyclePalette(1) advanced to "contrast"');

  engine.cyclePalette(1);
  assert(engine.vars.theme === 'day' && bgEl.getAttribute('fill') === '#0f172a', 'cyclePalette(1) wrapped back to "day"');

  // Reactive var mutation triggers palette sync in applyBindings
  engine.vars.theme = 'night';
  engine.applyBindings(0, 0.016, false);
  assert(bgEl.getAttribute('fill') === '#020617', 'Mutating engine.vars.theme recolours via applyBindings');

  // 4. Declarative :coroutine Runtime
  console.log('\n4. Declarative :coroutine Scheduler (:wait, :wait-var, :set, :add, :palette, :loop, reset)');
  engine.setPalette('day');
  assert(engine.hasActiveCoroutines() === true, 'Autostart coroutine "intro" is active on mount');
  engine.stepCoroutines(0.2);
  assert(engine.vars.phase === 1 && engine.vars.score === 10 && engine.vars.theme === 'night', 'Step 1 executed :set, :add, :palette and paused on :wait 0.5');
  engine.stepCoroutines(0.2);
  assert(engine.vars.phase === 1, 'Coroutine stayed on Step 1 at t=0.4s (< 0.5s)');
  engine.stepCoroutines(0.2);
  assert(engine.vars.phase === 2, 'Coroutine advanced to Step 2 after 0.5s elapsed');
  engine.stepCoroutines(1.0);
  assert(engine.vars.phase === 2, 'Coroutine paused cleanly on :wait-var ("ready" >= 1)');
  engine.vars.ready = 1;
  engine.stepCoroutines(0.016);
  assert(engine.vars.phase === 3 && engine.vars.score === 35 && engine.vars.theme === 'contrast', 'Coroutine resumed when wait-var met and executed Step 3');
  assert(engine.hasActiveCoroutines() === false, 'Non-looping coroutine stopped cleanly after final step');

  // Looping coroutine start/stop + reset
  engine.startCoroutine('pulse');
  assert(engine.hasActiveCoroutines() === true, 'startCoroutine("pulse") activated looping coroutine');
  engine.stepCoroutines(0.6); // t=0 (+1), wait 0.25 (+1), wait 0.25 (+1) -> +3 total
  assert(engine.vars.score === 38, `Looping coroutine pulsed 3 times in 0.6s (score=${engine.vars.score})`);
  engine.stopCoroutine('pulse');
  engine.stepCoroutines(0.5);
  assert(engine.vars.score === 38 && engine.hasActiveCoroutines() === false, 'stopCoroutine("pulse") halted coroutine cleanly');

  engine.resetVars();
  assert(engine.vars.score === 0 && engine.vars.phase === 0 && engine.hasActiveCoroutines() === true, 'resetVars() reset vars and re-armed autostart coroutines');

  // 5. Sub-Frame Key Latching, Edge-Trigger pressVar & Toggle Protection
  console.log('\n5. Zero-Drop Sub-Frame Key Latching & Edge-Trigger pressVar');
  engine.isPlaying = true;
  // Sub-frame tap: keydown AND keyup happen BEFORE next tick!
  engine.setKeyBindingState('Space', ' ', true);
  engine.setKeyBindingState('Space', ' ', false);
  assert(engine.vars.jump_hold === 1, 'Sub-frame Space tap stays latched (=1) until simulation tick observes it');
  assert(engine.vars.jump_pressed === 1, 'Edge-trigger jump_pressed=1 stays active until simulation tick observes it');
  assert(engine.isKeyBindingLatched('jump_hold') === true, 'isKeyBindingLatched("jump_hold") reports active latch');

  // End of tick flushes latch & edge pulse
  engine.flushKeyBindingsTick();
  assert(engine.vars.jump_hold === 0 && engine.vars.jump_pressed === 0, 'flushKeyBindingsTick() releases latched hold var and clears edge pulse after 1 tick');

  // Non-latched key with :press-var: hold var releases immediately on keyup, while :press-var stays latched until tick!
  engine.setKeyBindingState('ArrowRight', 'ArrowRight', true);
  engine.setKeyBindingState('ArrowRight', 'ArrowRight', false);
  assert(engine.vars.move_right === 0 && engine.vars.right_pressed === 1, 'Non-latched hold var releases immediately while :press-var edge stays latched (=1) until tick');
  engine.flushKeyBindingsTick();
  assert(engine.vars.right_pressed === 0, 'flushKeyBindingsTick() clears right_pressed edge pulse to 0');

  // OS key repeat while held must NOT re-trigger jump_pressed
  engine.setKeyBindingState('Space', ' ', true);
  assert(engine.vars.jump_pressed === 1, 'Fresh keydown sets jump_pressed=1');
  engine.flushKeyBindingsTick();
  assert(engine.vars.jump_hold === 1 && engine.vars.jump_pressed === 0, 'Held key remains 1 across ticks while jump_pressed clears to 0');
  engine.setKeyBindingState('Space', ' ', true); // OS key repeat
  assert(engine.vars.jump_pressed === 0, 'OS auto-repeat keydown does NOT re-trigger jump_pressed');
  engine.setKeyBindingState('Space', ' ', false);
  assert(engine.vars.jump_hold === 0, 'Releasing a held key after >=1 tick releases immediately with zero extra lag');

  // Blur safety clears everything
  engine.setKeyBindingState('Space', ' ', true);
  engine.setKeyBindingState('Space', ' ', false);
  engine.clearKeyBindingsState();
  assert(engine.vars.jump_hold === 0 && engine.vars.jump_pressed === 0, 'clearKeyBindingsState() clears latched keys immediately on blur');

  // Toggle key protection: setKeyBindingState must NOT overwrite toggle-var on keyup
  engine.vars.mute = 1;
  engine.setKeyBindingState('KeyM', 'm', true);
  engine.setKeyBindingState('KeyM', 'm', false);
  assert(engine.vars.mute === 1, 'Toggle key KeyM is NOT clobbered to 0 by setKeyBindingState on keyup');

  // 6. Declarative site-gestures actions & capabilities + keyboard latch cooperation
  console.log('\n6. Declarative site-gestures Actions & Keyboard Latch Cooperation');
  const gvm = new sb.ASTDirectGestureSubsystem(engine, mockSvg);
  const caps = gvm.getCapabilities();
  assert(caps.universalActions.includes('set-palette'), 'getCapabilities() exposes set-palette');
  assert(caps.universalActions.includes('cycle-palette'), 'getCapabilities() exposes cycle-palette');
  assert(caps.universalActions.includes('start-coroutine'), 'getCapabilities() exposes start-coroutine');
  assert(caps.universalActions.includes('stop-coroutine'), 'getCapabilities() exposes stop-coroutine');

  gvm._executeDeclarativeAction({ action: 'set-palette', palette: 'night' }, null);
  assert(engine.vars.theme === 'night', 'Declarative action set-palette switches palette to "night"');
  gvm._executeDeclarativeAction({ action: 'cycle-palette', delta: 1 }, null);
  assert(engine.vars.theme === 'contrast', 'Declarative action cycle-palette cycles to "contrast"');
  gvm._executeDeclarativeAction({ action: 'stop-coroutine', coroutine: 'intro' }, null);
  engine.vars.score = 0;
  gvm._executeDeclarativeAction({ action: 'start-coroutine', coroutine: 'pulse' }, null);
  assert(engine.hasActiveCoroutines() === true && engine.vars.score === 1, 'Declarative action start-coroutine starts and fires step 0 immediately');
  gvm._executeDeclarativeAction({ action: 'stop-coroutine', coroutine: 'pulse' }, null);
  assert(engine.hasActiveCoroutines() === false, 'Declarative action stop-coroutine stops coroutines cleanly');

  // Rapid keydown + keyup routed through full site-gestures keyboard handler
  const fakeEvent = (code: string, key: string) => ({
    code,
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    repeat: false,
    target: null,
    preventDefault() {},
    stopImmediatePropagation() {}
  });
  engine.isPlaying = true;
  gvm.handleKeyDown(fakeEvent('Space', ' '));
  gvm.handleKeyUp(fakeEvent('Space', ' '));
  assert(engine.vars.jump_hold === 1 && engine.vars.jump_pressed === 1, 'Full site-gestures keydown+keyup preserves sub-frame key latch until tick');
  engine.flushKeyBindingsTick();
  assert(engine.vars.jump_hold === 0 && engine.vars.jump_pressed === 0, 'Full site-gestures key latch clears cleanly after tick');

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
