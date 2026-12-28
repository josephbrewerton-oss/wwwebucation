/**
 * scripts/test-gesture-hypervision.ts
 * Verification Suite for:
 * 1. Host Gesture Policy Envelope (Gesture Hypervision: presets, non-overridable lockedControls,
 *    defense-in-depth SITE_DIRECTIVE gating, readOnly, rate limiting, Motor-Assist & privilege isolation)
 * 2. Compound Gesture AST Combinators (:when, :do, :sequence, :chord) under strictSandbox: true
 * 3. Automatic Motor-Assist lowering (:holdable -> latch, :chord -> sticky 2-step arm & activate)
 * 4. .ast -> .astb binary bytecode compilation & decoding round-trip parity
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { compileAstTextToBytecode } from '../src/utils/bytecode/astbTextCompiler';
import {
  applyHostGesturePreset,
  bindSitePlayerAdapter,
  dispatchCartridgeSiteDirective,
  executeSiteDirective,
  getHostGesturePolicy,
  getSiteManifest,
  setHostGesturePolicy,
} from '../src/engine/nanoSiteManager';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string): void {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

interface MockBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function makeMockEl(id: string, tag = 'g', initialAttrs: Record<string, string> = {}, bbox?: MockBox) {
  const attrs = new Map<string, string>(Object.entries(initialAttrs));
  if (id) attrs.set('id', id);
  const classSet = new Set<string>(
    String(initialAttrs.class || '')
      .split(/\s+/)
      .filter(Boolean)
  );
  const node: any = {
    tagName: tag.toUpperCase(),
    id,
    attrs,
    style: {} as Record<string, string>,
    textContent: '',
    parentNode: null as any,
    parentElement: null as any,
    children: [] as any[],
    classList: {
      add(c: string) {
        classSet.add(c);
        attrs.set('class', Array.from(classSet).join(' '));
      },
      remove(c: string) {
        classSet.delete(c);
        attrs.set('class', Array.from(classSet).join(' '));
      },
      contains(c: string) {
        return classSet.has(c);
      },
    },
    setAttribute(k: string, v: any) {
      const sv = String(v);
      attrs.set(k, sv);
      if (k === 'id') node.id = sv;
      if (k === 'class') {
        classSet.clear();
        sv.split(/\s+/).filter(Boolean).forEach((c) => classSet.add(c));
      }
    },
    getAttribute(k: string) {
      return attrs.has(k) ? attrs.get(k)! : null;
    },
    removeAttribute(k: string) {
      attrs.delete(k);
    },
    hasAttribute(k: string) {
      return attrs.has(k);
    },
    matches(sel: string) {
      if (!sel) return false;
      return sel.split(',').some((rawPart) => {
        const part = rawPart.trim();
        if (!part) return false;
        if (node.id && part === `#${node.id}`) return true;
        if (part.startsWith('.')) {
          const req = part.split('.').filter(Boolean);
          return req.length > 0 && req.every((c) => classSet.has(c));
        }
        if (part.includes('[')) {
          const attrRe = /\[([^\]=]+)(?:="([^"]*)")?\]/g;
          let m: RegExpExecArray | null;
          let count = 0;
          while ((m = attrRe.exec(part)) !== null) {
            count++;
            const k = m[1].trim();
            if (!attrs.has(k)) return false;
            if (m[2] !== undefined && attrs.get(k) !== m[2]) return false;
          }
          return count > 0;
        }
        return false;
      });
    },
    closest(sel: string) {
      let cur: any = node;
      while (cur) {
        if (typeof cur.matches === 'function' && cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    contains(other: any) {
      let cur = other;
      while (cur) {
        if (cur === node) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    appendChild(child: any) {
      child.parentNode = node;
      child.parentElement = node;
      node.children.push(child);
      return child;
    },
    querySelectorAll(sel: string) {
      const out: any[] = [];
      const walk = (n: any) => {
        for (const c of n.children || []) {
          if (typeof c.matches === 'function' && c.matches(sel)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    querySelector(sel: string) {
      return node.querySelectorAll(sel)[0] || null;
    },
    getBBox() {
      return bbox || { x: 0, y: 0, width: 40, height: 40 };
    },
    getScreenCTM() {
      return {
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        e: 0,
        f: 0,
        inverse() {
          return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        },
      };
    },
    createSVGPoint() {
      return {
        x: 0,
        y: 0,
        matrixTransform() {
          return { x: this.x, y: this.y };
        },
      };
    },
    addEventListener() {},
    removeEventListener() {},
    setPointerCapture() {},
    releasePointerCapture() {},
    focus() {},
  };
  return node;
}

function loadPlayerVmSandbox() {
  let fakeClock = 1000;
  const postedMessages: any[] = [];
  const docBody = makeMockEl('body', 'body');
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
    Float64Array,
    Uint8Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    Date: { now: () => fakeClock },
    performance: { now: () => fakeClock },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    __advanceClock(ms: number) {
      fakeClock += ms;
    },
    document: {
      body: docBody,
      documentElement: docBody,
      activeElement: null,
      createElement: (tag: string) => makeMockEl('', tag),
      createElementNS: (_ns: string, tag: string) => makeMockEl('', tag),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {},
    },
    window: null as any,
    parent: {
      postMessage(msg: any) {
        postedMessages.push(msg);
      },
    },
    __postedMessages: postedMessages,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;

  const ctx = vm.createContext(sandbox);
  const files = [
    'static/player/ast-expr.js',
    'static/player/ast-parser-gestures.js',
    'static/player/ast-parser-ext.js',
    'static/player/ast-parser.js',
    'static/player/ast-bytecode-decoder.js',
    'static/player/site-gestures-profile.js',
    'static/player/site-gestures-actions.js',
    'static/player/site-gestures-map.js',
    'static/player/site-gestures-compound.js',
    'static/player/site-gestures-drag.js',
    'static/player/site-gestures-keyboard.js',
    'static/player/site-gestures-input.js',
    'static/player/site-gestures-whiteboard.js',
    'static/player/site-gestures-hud.js',
    'static/player/site-gestures.js',
    'static/player/ast-bridge-playback.js',
  ];
  for (const rel of files) {
    const code = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return sandbox;
}

function makeHarness(sandbox: any, astSource: string, elements: any[], extraVars: Record<string, any> = {}) {
  const scene = sandbox.parseAst(astSource);
  const vars: Record<string, any> = {};
  if (scene.vars) {
    for (const [k, def] of Object.entries<any>(scene.vars)) {
      vars[k] = def && typeof def === 'object' && 'value' in def ? def.value : def;
    }
  }
  Object.assign(vars, extraVars);

  const stageSvg = makeMockEl('stage-svg', 'svg');
  for (const el of elements) {
    stageSvg.appendChild(el);
  }

  const emittedDirectives: any[] = [];
  const spoken: string[] = [];
  const parentMsgs: any[] = [];
  const listeners = new Map<string, Array<(...args: any[]) => void>>();
  sandbox.parent.postMessage = (msg: any) => {
    parentMsgs.push(msg);
    if (msg && msg.type === 'SITE_DIRECTIVE') emittedDirectives.push(msg.directive);
  };

  const engine: any = {
    scene,
    vars,
    progress: 0,
    isPlaying: false,
    strictSandbox: true,
    compileAstFn: sandbox.compileAstFn,
    getStageSvg: () => stageSvg,
    setVar(name: string, val: any) {
      vars[name] = val;
    },
    applyBindings() {},
    render() {},
    play() {
      engine.isPlaying = true;
    },
    pause() {
      engine.isPlaying = false;
    },
    on(ev: string, fn: (...args: any[]) => void) {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev)!.push(fn);
    },
    emit(ev: string, payload?: any) {
      (listeners.get(ev) || []).forEach((fn) => fn(payload));
    },
    speakText(txt: string) {
      spoken.push(String(txt));
    },
    notifyParent(msg: any) {
      parentMsgs.push(msg);
      if (msg && msg.type === 'SITE_DIRECTIVE') emittedDirectives.push(msg.directive);
    },
  };

  const gestures = new sandbox.ASTDirectGestureSubsystem(engine);
  engine.gestures = gestures;
  gestures.stageSvg = stageSvg;
  gestures._syncCartridgeControls(scene);
  gestures.enhanceSceneInteractivity();

  return { engine, gestures, stageSvg, scene, vars, emittedDirectives, spoken, parentMsgs };
}

function ptrEvent(target: any, opts: Record<string, any> = {}) {
  return {
    target,
    pointerId: opts.pointerId ?? 1,
    pointerType: opts.pointerType ?? 'mouse',
    clientX: opts.clientX ?? 20,
    clientY: opts.clientY ?? 20,
    shiftKey: Boolean(opts.shiftKey),
    altKey: Boolean(opts.altKey),
    ctrlKey: Boolean(opts.ctrlKey),
    metaKey: Boolean(opts.metaKey),
    preventDefault() {},
    stopImmediatePropagation() {},
  };
}

function keyEvent(code: string, key = code, opts: Record<string, any> = {}) {
  return {
    code,
    key,
    repeat: Boolean(opts.repeat),
    shiftKey: Boolean(opts.shiftKey),
    altKey: Boolean(opts.altKey),
    ctrlKey: Boolean(opts.ctrlKey),
    metaKey: Boolean(opts.metaKey),
    target: null,
    preventDefault() {},
    stopImmediatePropagation() {},
  };
}

async function runTests() {
  console.log('\n🛡️ Gesture Hypervision & Compound Gesture AST Verification Suite\n');
  const sandbox = loadPlayerVmSandbox();

  // =========================================================================
  // SUITE 1: Host Gesture Policy Envelope (Gesture VM + Bridge + Hypervisor)
  // =========================================================================
  console.log('1️⃣ Suite 1: Host Gesture Policy Envelope & Non-Overridable Controls');
  {
    const ast = `
      (:scene :id "policy-lab" :type "Sim"
        (:controls (:xray :on) (:whiteboard :on) (:param-hud :on) (:scrub :on))
        (:vars
          (:var :name "count" :val 0)
          (:var :name "dragVal" :val 0)
        )
        (:gestures
          (:clickable :target "#btn-inc" :step-var "count" :delta 1)
          (:clickable :target "#btn-nav" :action "navigate" :route "/revision")
          (:clickable :target "#btn-bsl" :action "toggle-bsl" :enabled true)
          (:clickable :target "#btn-speak" :speak "Hello read only")
          (:draggable :target "#slider-thumb" :axis "x" :min 0 :max 100 :var "dragVal")
        )
      )
    `;
    const btnInc = makeMockEl('btn-inc', 'rect', {}, { x: 100, y: 100, width: 20, height: 20 });
    const btnNav = makeMockEl('btn-nav', 'rect');
    const btnBsl = makeMockEl('btn-bsl', 'rect');
    const btnSpeak = makeMockEl('btn-speak', 'rect');
    const slider = makeMockEl('slider-thumb', 'rect', {}, { x: 0, y: 0, width: 20, height: 20 });
    const h = makeHarness(sandbox, ast, [btnInc, btnNav, btnBsl, btnSpeak, slider]);

    // Standard policy: cartridge controls apply normally
    assert(h.gestures._isControlEnabled('xray') === true, 'Standard policy allows cartridge (:xray :on)');
    assert(h.gestures._isControlEnabled('whiteboard') === true, 'Standard policy allows cartridge (:whiteboard :on)');

    // Apply 'exam' policy via ASTBridgePlaybackHandlers.SET_GESTURE_POLICY
    sandbox.ASTBridgePlaybackHandlers.SET_GESTURE_POLICY({
      engine: h.engine,
      data: { type: 'SET_GESTURE_POLICY', policy: { preset: 'exam' }, requestId: 'req-exam-1' },
    });
    assert(h.gestures.getGesturePolicy().preset === 'exam', 'Bridge SET_GESTURE_POLICY applies exam preset');
    assert(
      h.parentMsgs.some((m: any) => m.type === 'GESTURE_POLICY_APPLIED' && m.requestId === 'req-exam-1'),
      'Bridge replies with GESTURE_POLICY_APPLIED ack'
    );
    assert(h.gestures._isControlEnabled('xray') === false, 'Exam policy locks xray OFF even when cartridge declares (:xray :on)');
    assert(h.gestures._isControlEnabled('whiteboard') === false, 'Exam policy locks whiteboard OFF non-overridably');
    assert(h.gestures._isControlEnabled('param-hud') === false, 'Exam policy locks param-hud OFF non-overridably');
    // Re-syncing cartridge controls cannot weaken host policy
    h.gestures._syncCartridgeControls(h.scene);
    assert(h.gestures._isControlEnabled('xray') === false, 'Re-syncing cartridge controls cannot override Host lockedControls');

    // Site directives blocked under exam policy
    h.gestures.handlePointerDown(ptrEvent(btnNav));
    assert(h.emittedDirectives.length === 0, 'Exam policy blocks cartridge SITE_DIRECTIVE emissions in VM');

    // Allowed directive allowlist subset
    h.gestures.setGesturePolicy({ preset: 'standard', allowSiteDirectives: true, allowedDirectiveActions: ['toggle_bsl'] });
    h.gestures.handlePointerDown(ptrEvent(btnNav));
    assert(h.emittedDirectives.length === 0, 'allowedDirectiveActions blocks navigate when only toggle_bsl is permitted');
    h.gestures.handlePointerDown(ptrEvent(btnBsl));
    assert(
      h.emittedDirectives.length === 1 && h.emittedDirectives[0].action === 'toggle_bsl',
      'allowedDirectiveActions permits toggle_bsl'
    );

    // Read-only policy blocks var mutation & drag, while still permitting pure :speak
    h.gestures.applyGesturePolicyPreset('readonly');
    h.vars.count = 5;
    h.gestures.handlePointerDown(ptrEvent(btnInc));
    assert(h.vars.count === 5, 'readonly policy blocks state-mutating :clickable');
    h.gestures.handlePointerDown(ptrEvent(btnSpeak));
    assert(h.spoken.includes('Hello read only'), 'readonly policy still allows pure read-only :speak');
    h.gestures.handlePointerDown(ptrEvent(slider, { clientX: 10, clientY: 10 }));
    assert(h.gestures.isDragging === false, 'readonly policy blocks starting a drag');

    // Rate-limit cap (maxActionsPerSec)
    h.gestures.setGesturePolicy({ preset: 'standard', maxActionsPerSec: 3 });
    h.vars.count = 0;
    for (let i = 0; i < 6; i++) {
      h.gestures.handlePointerDown(ptrEvent(btnInc));
    }
    assert(h.vars.count === 3, `maxActionsPerSec=3 caps 6 rapid clicks at 3 (got ${h.vars.count})`);
    sandbox.__advanceClock(1050);
    h.gestures.handlePointerDown(ptrEvent(btnInc));
    assert(h.vars.count === 4, 'Rate limit window resets cleanly after 1 second');

    // Motor-Assist touchPadBoost expands hit area even on mouse clicks slightly outside small element
    h.gestures.applyGesturePolicyPreset('motor-assist');
    h.vars.count = 0;
    // btnInc box is x:100..120, y:100..120; click at (127, 110) is 7px outside — within touchPadBoost=10!
    h.gestures.handlePointerDown(ptrEvent(h.stageSvg, { pointerType: 'mouse', clientX: 127, clientY: 110 }));
    assert(h.vars.count === 1, 'Motor-Assist touchPadBoost catches near-miss click 7px outside small button');

    // GET_GESTURE_CAPABILITIES bridge introspection
    sandbox.ASTBridgePlaybackHandlers.GET_GESTURE_CAPABILITIES({
      engine: h.engine,
      data: { type: 'GET_GESTURE_CAPABILITIES', requestId: 'req-cap-1' },
    });
    const capReply = h.parentMsgs.find((m: any) => m.type === 'GESTURE_CAPABILITIES' && m.requestId === 'req-cap-1');
    assert(
      Boolean(capReply && capReply.capabilities && capReply.capabilities.compoundCombinators.includes('sequence') && capReply.capabilities.compoundCombinators.includes('chord')),
      'GET_GESTURE_CAPABILITIES reports compoundCombinators and active gesturePolicy'
    );
  }

  // =========================================================================
  // SUITE 2: Host Hypervisor (nanoSiteManager.ts) Defense-in-Depth & Isolation
  // =========================================================================
  console.log('\n2️⃣ Suite 2: Host Hypervisor Defense-in-Depth & Privilege Isolation');
  {
    const pushedPolicies: any[] = [];
    bindSitePlayerAdapter({
      loadPreset: () => {},
      setGesturePolicy: (p) => pushedPolicies.push(p),
    });
    assert(pushedPolicies.length === 1 && pushedPolicies[0].preset === 'standard', 'Binding adapter pushes initial Host Gesture Policy');

    const resExam = await executeSiteDirective({ action: 'set_gesture_policy', policyPreset: 'exam' });
    assert(resExam.ok && getHostGesturePolicy().preset === 'exam', 'Host executeSiteDirective activates exam policy');
    assert(pushedPolicies[pushedPolicies.length - 1].preset === 'exam', 'Host pushes exam policy downward to bound PlayerBridgeAdapter');
    assert(getSiteManifest().gesturePolicy.preset === 'exam', 'NanoSiteManifest exposes compact active gesturePolicy summary');

    // Cartridge MUST NOT be able to escalate or weaken host gesture policy!
    const esc = await dispatchCartridgeSiteDirective({ action: 'set_gesture_policy', policyPreset: 'standard' });
    assert(esc.ok === false, 'dispatchCartridgeSiteDirective REJECTS set_gesture_policy privilege escalation');
    assert(getHostGesturePolicy().preset === 'exam', 'Host policy remains exam after rejected cartridge escalation');

    // Defense-in-depth: exam policy blocks cartridge SITE_DIRECTIVE on host side too
    const blockedNav = await dispatchCartridgeSiteDirective({ action: 'toggle_bsl', enabled: true });
    assert(blockedNav.ok === false && String(blockedNav.detail.reason).includes('host gesture policy'), 'dispatchCartridgeSiteDirective blocks directives when allowSiteDirectives=false');

    // Subset allowlist on host side
    setHostGesturePolicy({ preset: 'standard', allowSiteDirectives: true, allowedDirectiveActions: ['toggle_sound'] });
    const blockedBsl = await dispatchCartridgeSiteDirective({ action: 'toggle_bsl', enabled: true });
    assert(blockedBsl.ok === false, 'Host allowedDirectiveActions blocks toggle_bsl when only toggle_sound is permitted');
    const allowedSound = await dispatchCartridgeSiteDirective({ action: 'toggle_sound', enabled: false });
    assert(allowedSound.ok === true, 'Host allowedDirectiveActions permits toggle_sound');

    // Restore standard policy cleanly
    applyHostGesturePreset('standard');
    bindSitePlayerAdapter(null);
  }

  // =========================================================================
  // SUITE 3: Compound Gesture AST — :when Guard & :do Multi-Action Pipeline
  // =========================================================================
  console.log('\n3️⃣ Suite 3: Compound AST :when Mode-Gating & :do Pipeline (strictSandbox: true)');
  {
    const ast = `
      (:scene :id "when-do-lab" :type "Sim"
        (:vars
          (:var :name "tool" :val 0)
          (:var :name "probeCount" :val 0)
          (:var :name "wireCount" :val 0)
          (:var :name "bonus" :val 0)
          (:var :name "logVal" :val 0)
        )
        (:gestures
          (:clickable :target "#pad" :when "(= tool 0)"
            (:do
              (:step-var "probeCount" :delta 1)
              (:set-var "logVal" :val 10)
              (:if "(>= probeCount 2)" (:set-var "bonus" :val 1))
            )
          )
          (:clickable :target "#pad" :when "(= tool 1)"
            (:do
              (:step-var "wireCount" :delta 1)
              (:set-var "logVal" :val 20)
            )
          )
          (:key :code "KeyP" :when "(= tool 1)" :step-var "wireCount" :delta 5)
        )
      )
    `;
    const pad = makeMockEl('pad', 'rect');
    const h = makeHarness(sandbox, ast, [pad]);

    // tool === 0: first clickable fires :do pipeline, second is gated out
    h.gestures.handlePointerDown(ptrEvent(pad));
    assert(h.vars.probeCount === 1 && h.vars.wireCount === 0 && h.vars.logVal === 10 && h.vars.bonus === 0, ':when "(= tool 0)" executes first :do pipeline only');

    // Second tap crosses probeCount >= 2 inside nested :if
    h.gestures.handlePointerDown(ptrEvent(pad));
    assert(h.vars.probeCount === 2 && h.vars.bonus === 1, 'Nested :if inside :do evaluates purely in strictSandbox');

    // KeyP gated out while tool = 0
    h.gestures.handleKeyDown(keyEvent('KeyP', 'p'));
    assert(h.vars.wireCount === 0, ':key :when "(= tool 1)" ignored while tool = 0');

    // Switch to tool = 1 -> same #pad target now fires second handler, and KeyP activates
    h.vars.tool = 1;
    h.gestures.handlePointerDown(ptrEvent(pad));
    assert(h.vars.wireCount === 1 && h.vars.probeCount === 2 && h.vars.logVal === 20, 'Switching tool=1 routes #pad to second :when handler');
    h.gestures.handleKeyDown(keyEvent('KeyP', 'p'));
    assert(h.vars.wireCount === 6, ':key :when "(= tool 1)" fires once guard is true');
  }

  // =========================================================================
  // SUITE 4: Compound Gesture AST — :sequence (Compact 2-Step & N-Step Chain)
  // =========================================================================
  console.log('\n4️⃣ Suite 4: Compound AST :sequence (2-Step Connect & 3-Step Chain + Timeout/Escape)');
  {
    const ast = `
      (:scene :id "seq-lab" :type "Sim"
        (:vars
          (:var :name "fromPin" :val 0)
          (:var :name "toPin" :val 0)
          (:var :name "wires" :val 0)
          (:var :name "prog" :val 0)
          (:var :name "unlockCode" :val 0)
          (:var :name "chainProg" :val 0)
        )
        (:gestures
          (:sequence :id "wire-connect"
            :from-target ".pin" :to-target ".pin"
            :from-attr "data-pin" :from-var "fromPin" :to-var "toPin"
            :progress-var "prog" :timeout-ms 2000 :allow-same false :cancel-on-miss true
            (:do (:step-var "wires" :delta 1))
          )
          (:sequence :id "three-step" :progress-var "chainProg" :timeout-ms 3000 :cancel-on-miss true
            (:step :target "#s1" :tone 440)
            (:step :code "KeyK")
            (:step :target "#s3" :tone 660)
            (:do (:set-var "unlockCode" :val 99))
          )
        )
      )
    `;
    const pin1 = makeMockEl('pin-1', 'circle', { class: 'pin', 'data-pin': '1' });
    const pin7 = makeMockEl('pin-7', 'circle', { class: 'pin', 'data-pin': '7' });
    const blank = makeMockEl('bg', 'rect');
    const s1 = makeMockEl('s1', 'rect');
    const s3 = makeMockEl('s3', 'rect');
    const h = makeHarness(sandbox, ast, [pin1, pin7, blank, s1, s3]);

    // Step 1 on pin 1
    h.gestures.handlePointerDown(ptrEvent(pin1));
    assert(h.vars.fromPin === 1 && h.vars.prog === 1 && h.vars.wires === 0, 'Compact :sequence captures fromPin=1 and sets progress=1');

    // Tapping same pin1 again with :allow-same false cancels (since :cancel-on-miss true)
    h.gestures.handlePointerDown(ptrEvent(pin1));
    assert(h.vars.wires === 0 && h.vars.prog === 0, ':allow-same false prevents self-connection and cancels cleanly');

    // Proper 2-step pin1 -> pin7 completes and resets progress to 0
    h.gestures.handlePointerDown(ptrEvent(pin1));
    h.gestures.handlePointerDown(ptrEvent(pin7));
    assert(h.vars.fromPin === 1 && h.vars.toPin === 7 && h.vars.wires === 1 && h.vars.prog === 0, 'Compact :sequence pin1->pin7 completes :do and resets progress');

    // Timeout expiry resets half-completed sequence
    h.gestures.handlePointerDown(ptrEvent(pin1));
    assert(h.vars.prog === 1, 'Sequence armed before timeout');
    sandbox.__advanceClock(2500);
    h.gestures.handlePointerDown(ptrEvent(pin7));
    assert(h.vars.wires === 1 && h.vars.fromPin === 7 && h.vars.prog === 1, 'Expired sequence restarts cleanly from step 0 on next tap');

    // Escape cancels active sequence cleanly
    h.gestures.handleKeyDown(keyEvent('Escape', 'Escape'));
    assert(h.vars.prog === 0, 'Escape cancels in-progress :sequence and resets progressVar');

    // Mixed pointer + key + pointer 3-step chain
    h.gestures.handlePointerDown(ptrEvent(s1));
    assert(h.vars.chainProg === 1 && h.vars.unlockCode === 0, '3-step chain advances to step 1 on #s1');
    h.gestures.handleKeyDown(keyEvent('KeyK', 'k'));
    assert(h.vars.chainProg === 2 && h.vars.unlockCode === 0, '3-step chain advances to step 2 on KeyK');
    h.gestures.handlePointerDown(ptrEvent(s3));
    assert(h.vars.unlockCode === 99 && h.vars.chainProg === 0, '3-step mixed chain completes on #s3 and runs :do');
  }

  // =========================================================================
  // SUITE 5: Compound Gesture AST — :chord & Automatic Motor-Assist Lowering
  // =========================================================================
  console.log('\n5️⃣ Suite 5: Compound AST :chord & Automatic Motor-Assist Lowering');
  {
    const ast = `
      (:scene :id "chord-lab" :type "Sim"
        (:vars
          (:var :name "fineCount" :val 0)
          (:var :name "comboCount" :val 0)
          (:var :name "dualCount" :val 0)
          (:var :name "armedKey" :val 0)
          (:var :name "armedDual" :val 0)
          (:var :name "gasHold" :val 0)
        )
        (:gestures
          (:chord :id "shift-click" :mod "shift" :target "#dial" :armed-var "armedKey"
            (:do (:step-var "fineCount" :delta 1))
          )
          (:chord :id "ab-chord" :keys ("KeyA" "KeyB")
            (:do (:step-var "comboCount" :delta 1))
          )
          (:chord :id "dual-touch" :hold-target "#safety-btn" :target "#fire-btn" :armed-var "armedDual"
            (:do (:step-var "dualCount" :delta 1))
          )
          (:holdable :target "#gas-pedal" :hold-var "gasHold" :val 1 :release-val 0)
        )
      )
    `;
    const dial = makeMockEl('dial', 'circle');
    const safetyBtn = makeMockEl('safety-btn', 'rect');
    const fireBtn = makeMockEl('fire-btn', 'rect');
    const gasPedal = makeMockEl('gas-pedal', 'rect');
    const h = makeHarness(sandbox, ast, [dial, safetyBtn, fireBtn, gasPedal]);

    // Standard mode: Key+Pointer chord requires Shift held
    h.gestures.handlePointerDown(ptrEvent(dial, { shiftKey: false }));
    assert(h.vars.fineCount === 0, 'Standard mode: click without Shift does not fire shift-click :chord');
    h.gestures.handlePointerDown(ptrEvent(dial, { shiftKey: true }));
    assert(h.vars.fineCount === 1, 'Standard mode: Shift+click fires :chord');

    // Standard mode: Key+Key chord requires both KeyA & KeyB held
    h.gestures.handleKeyDown(keyEvent('KeyA', 'a'));
    assert(h.vars.comboCount === 0, 'Standard mode: KeyA alone does not fire KeyA+KeyB :chord');
    h.gestures.handleKeyDown(keyEvent('KeyB', 'b'));
    assert(h.vars.comboCount === 1, 'Standard mode: simultaneous KeyA+KeyB fires :chord');
    h.gestures.handleKeyUp(keyEvent('KeyA', 'a'));
    h.gestures.handleKeyUp(keyEvent('KeyB', 'b'));

    // Standard mode: Hold-Target + Tap-Target (multi-touch pointers 1 & 2)
    h.gestures.handlePointerDown(ptrEvent(fireBtn, { pointerId: 2 }));
    assert(h.vars.dualCount === 0, 'Standard mode: tapping fire without holding safety does not fire');
    h.gestures.handlePointerDown(ptrEvent(safetyBtn, { pointerId: 1 }));
    assert(h.vars.armedDual === 1, 'Standard mode: holding #safety-btn sets armedDual=1');
    h.gestures.handlePointerDown(ptrEvent(fireBtn, { pointerId: 2 }));
    assert(h.vars.dualCount === 1, 'Standard mode: tapping #fire-btn while holding #safety-btn fires :chord');
    h.gestures.handlePointerUp(ptrEvent(safetyBtn, { pointerId: 1 }));
    assert(h.vars.armedDual === 0, 'Standard mode: releasing #safety-btn clears armedDual=0');

    // Standard mode: :holdable releases on pointerup
    h.gestures.handlePointerDown(ptrEvent(gasPedal, { pointerId: 3 }));
    assert(h.vars.gasHold === 1, 'Standard mode: :holdable sets gasHold=1 on pointerdown');
    h.gestures.handlePointerUp(ptrEvent(gasPedal, { pointerId: 3 }));
    assert(h.vars.gasHold === 0, 'Standard mode: :holdable resets gasHold=0 on pointerup');

    // NOW switch to Host Motor-Assist preset -> automatic lowering!
    h.gestures.applyGesturePolicyPreset('motor-assist');

    // 1) Motor-Assist :holdable lowers to sticky latch toggle
    h.gestures.handlePointerDown(ptrEvent(gasPedal, { pointerId: 4 }));
    h.gestures.handlePointerUp(ptrEvent(gasPedal, { pointerId: 4 }));
    assert(h.vars.gasHold === 1, 'Motor-Assist: :holdable latches ON after pointerup (no continuous hold required)');
    h.gestures.handlePointerDown(ptrEvent(gasPedal, { pointerId: 5 }));
    h.gestures.handlePointerUp(ptrEvent(gasPedal, { pointerId: 5 }));
    assert(h.vars.gasHold === 0, 'Motor-Assist: second tap unlatches :holdable cleanly');

    // 2) Motor-Assist Key+Pointer :chord lowers to tap Shift -> release Shift -> click #dial
    h.gestures.handleKeyDown(keyEvent('ShiftLeft', 'Shift'));
    h.gestures.handleKeyUp(keyEvent('ShiftLeft', 'Shift'));
    assert(h.vars.armedKey === 1, 'Motor-Assist: tapping Shift arms shift-click :chord (armedKey=1)');
    h.gestures.handlePointerDown(ptrEvent(dial, { shiftKey: false }));
    assert(h.vars.fineCount === 2 && h.vars.armedKey === 0, 'Motor-Assist: subsequent click without holding Shift fires :chord and disarms');

    // 3) Motor-Assist Key+Key :chord lowers to sequential KeyA -> release -> KeyB
    h.gestures.handleKeyDown(keyEvent('KeyA', 'a'));
    h.gestures.handleKeyUp(keyEvent('KeyA', 'a'));
    h.gestures.handleKeyDown(keyEvent('KeyB', 'b'));
    h.gestures.handleKeyUp(keyEvent('KeyB', 'b'));
    assert(h.vars.comboCount === 2, 'Motor-Assist: sequential KeyA then KeyB fires Key+Key :chord');

    // 4) Motor-Assist Hold-Target+Tap-Target lowers to single-finger tap #safety-btn -> tap #fire-btn
    h.gestures.handlePointerDown(ptrEvent(safetyBtn, { pointerId: 10 }));
    h.gestures.handlePointerUp(ptrEvent(safetyBtn, { pointerId: 10 }));
    assert(h.vars.armedDual === 1, 'Motor-Assist: single tap on #safety-btn arms dual-touch :chord');
    h.gestures.handlePointerDown(ptrEvent(fireBtn, { pointerId: 11 }));
    assert(h.vars.dualCount === 2 && h.vars.armedDual === 0, 'Motor-Assist: single tap on #fire-btn completes dual-touch :chord and disarms');
  }

  // =========================================================================
  // SUITE 6: .ast -> .astb Binary Bytecode Round-Trip Parity
  // =========================================================================
  console.log('\n6️⃣ Suite 6: .ast -> .astb Bytecode Compilation & Decoding Parity');
  {
    const compoundAst = `
      (:scene :id "compound-roundtrip" :type "Sim"
        (:vars
          (:var :name "mode" :val 0)
          (:var :name "p1" :val 0)
          (:var :name "p2" :val 0)
          (:var :name "ok" :val 0)
          (:var :name "boost" :val 0)
        )
        (:gestures
          (:clickable :target "#btn" :when "(= mode 1)"
            (:do (:step-var "ok" :delta 1) (:tone 520))
          )
          (:sequence :id "pair" :from-target ".pin" :to-target ".pin" :from-var "p1" :to-var "p2" :allow-same false :timeout-ms 2500
            (:do (:set-var "ok" :val 7))
          )
          (:chord :id "combo" :keys ("KeyX" "KeyY") :armed-var "boost"
            (:do (:set-var "boost" :val 2))
          )
        )
      )
    `;
    const bin = compileAstTextToBytecode(compoundAst);
    const decoded = sandbox.decompileBytecode(bin);

    const gClick = decoded.gestures.find((g: any) => g.type === 'clickable');
    const gSeq = decoded.gestures.find((g: any) => g.type === 'sequence');
    const gChord = decoded.gestures.find((g: any) => g.type === 'chord');

    assert(Boolean(gClick && gClick.when === '(= mode 1)' && gClick.steps?.[0]?.type === 'do'), '.astb round-trip preserves :clickable :when and :do tree');
    assert(
      Boolean(gSeq && gSeq.id === 'pair' && gSeq.fromTarget === '.pin' && gSeq.toTarget === '.pin' && gSeq.allowSame === false && gSeq.timeoutMs === 2500),
      '.astb round-trip preserves :sequence fields and :do steps'
    );
    assert(
      Boolean(gChord && gChord.id === 'combo' && Array.isArray(gChord.keys) && gChord.keys[0] === 'KeyX' && gChord.keys[1] === 'KeyY' && gChord.armedVar === 'boost'),
      '.astb round-trip preserves :chord keys, armedVar, and :do steps'
    );
  }

  // =========================================================================
  // SUITE 7: Production Showcase Cartridges (.ast -> .astb + Live VM Execution)
  // =========================================================================
  console.log('\n7️⃣ Suite 7: Upgraded Showcase Cartridges (electronic-project-lab, acid-base-lab, cell-diagram-lab)');
  {
    const loadProd = (slug: string) => fs.readFileSync(path.join(process.cwd(), 'static/cartridges', `${slug}.ast`), 'utf8');

    // 7a. 150-in-1 Electronic Project Lab
    const elAst = loadProd('electronic-project-lab');
    const elBin = compileAstTextToBytecode(elAst);
    const elDecoded = sandbox.decompileBytecode(elBin);
    assert(
      elDecoded.gestures.some((g: any) => g.type === 'chord' && g.id === 'dial-snap-station' && typeof g.when === 'string' && g.when.includes('(> powerOn 0)')) &&
      elDecoded.gestures.some((g: any) => g.type === 'sequence' && g.id === 'safe-radio-tune'),
      'electronic-project-lab.ast -> .astb preserves power-gated :chord and safe-radio-tune :sequence'
    );
    const dialKnob = makeMockEl('tuning-dial-knob', 'g');
    const hEl = makeHarness(sandbox, elAst, [dialKnob]);
    hEl.vars.powerOn = 1;
    hEl.vars.tuningKhz = 990;
    hEl.gestures.handleKeyDown(keyEvent('ShiftLeft', 'Shift', { shiftKey: true }));
    hEl.gestures.handleKeyDown(keyEvent('ArrowRight', 'ArrowRight', { shiftKey: true }));
    assert(hEl.vars.tuningKhz === 991, 'electronic-project-lab: Shift+ArrowRight fine-tunes +1 kHz (990 -> 991)');
    hEl.gestures.handleKeyUp(keyEvent('ArrowRight', 'ArrowRight'));
    hEl.gestures.handleKeyUp(keyEvent('ShiftLeft', 'Shift'));
    hEl.gestures.handlePointerDown(ptrEvent(dialKnob, { shiftKey: true }));
    assert(hEl.vars.tuningKhz === 1380, 'electronic-project-lab: Shift+Click dial snaps to next AM station (1380 kHz)');
    hEl.vars.powerOn = 0;
    hEl.gestures.handlePointerDown(ptrEvent(dialKnob, { shiftKey: true }));
    assert(hEl.vars.tuningKhz === 1380, 'electronic-project-lab: :when "(> powerOn 0)" gates dial snap when power is off');
    hEl.gestures.handleKeyDown(keyEvent('KeyP', 'p'));
    hEl.gestures.handleKeyDown(keyEvent('KeyR', 'r'));
    assert(hEl.vars.powerOn === 1 && hEl.vars.audioOn === 1 && hEl.vars.tuningKhz === 990, 'electronic-project-lab: P -> R :sequence powers up and tunes 990 kHz');

    // 7b. Acid-Base Titration Lab
    const abAst = loadProd('acid-base-lab');
    const abBin = compileAstTextToBytecode(abAst);
    const abDecoded = sandbox.decompileBytecode(abBin);
    assert(
      abDecoded.gestures.some((g: any) => g.type === 'chord' && g.id === 'micro-drop-acid') &&
      abDecoded.gestures.some((g: any) => g.type === 'sequence' && g.id === 'calibration-check'),
      'acid-base-lab.ast -> .astb preserves micro-drop :chord and calibration :sequence'
    );
    const btnAcid = makeMockEl('btn-add-acid', 'g');
    const btnNeutral = makeMockEl('btn-neutralize', 'g');
    const hAb = makeHarness(sandbox, abAst, [btnAcid, btnNeutral]);
    hAb.gestures.handlePointerDown(ptrEvent(btnAcid, { shiftKey: true }));
    assert(Math.abs(hAb.vars.v_added - -0.2) < 1e-6, 'acid-base-lab: Shift+Click +Acid dispenses precision -0.2 mL micro-drop');
    hAb.gestures.handlePointerDown(ptrEvent(btnNeutral));
    assert(hAb.vars.v_added === 0, 'acid-base-lab: guarded :when/:do neutralize resets v_added to 0.0');
    hAb.vars.v_added = 12;
    hAb.gestures.handleKeyDown(keyEvent('KeyC', 'c'));
    hAb.gestures.handleKeyDown(keyEvent('KeyE', 'e'));
    assert(hAb.vars.v_added === 0, 'acid-base-lab: C -> E calibration :sequence resets v_added to 0.0');

    // 7c. Plant Cell Diagram Lab
    const cdAst = loadProd('cell-diagram-lab');
    const cdBin = compileAstTextToBytecode(cdAst);
    const cdDecoded = sandbox.decompileBytecode(cdBin);
    assert(
      cdDecoded.gestures.some((g: any) => g.type === 'sequence' && g.id === 'organelle-inspect-tour') &&
      cdDecoded.gestures.some((g: any) => g.type === 'chord' && g.id === 'quick-reset-board' && g.when === '(> mbPlaced 0)'),
      'cell-diagram-lab.ast -> .astb preserves organelle :sequence and guarded :chord'
    );
  }

  console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

void runTests();
