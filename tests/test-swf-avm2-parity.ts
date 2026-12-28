/**
 * scripts/test-swf-avm2-parity.ts
 *
 * Ruffle-Style ActionScript 3 (AVM2 / DoABC) & Shared Event/Trait Regression Suite.
 * Verifies:
 *   1. Real binary SWF v10 `as3-lab.swf` (FileAttributes + DoABC2 + SymbolClass + PCM Sound + GlowFilter + EditText)
 *      executing live on ASTAVM2Runtime with ENTER_FRAME, Graphics Drawing API, Timer, ColorTransform,
 *      ChimeSound.play(), KeyboardEvent, MouseEvent, Editable TextField, Reset hygiene, and Run-to-Convert.
 *   2. Shared ASTEventDispatcher (`capture -> target -> bubble`, priority, stopPropagation, stopImmediatePropagation).
 *   3. 100% Decoupled Universal Media Input Route (`site-gestures.js` -> `ASTAVM2Runtime`, 0 duplicate window listeners,
 *      Smartboard Whiteboard pen gating, clean destroy(), and static media-agnostic invariant).
 *   4. Strict Per-Tick Instruction Budget Safety against infinite-loop ABC bytecode.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { loadAvm1RuntimeIntoSandbox, loadAvm2RuntimeIntoSandbox } from './invariants/harness';
import { inspectSwfHeaderAndCensus, transpileSwfToAst } from '../src/utils/swfAstParser';
import {
  AbcBuilder,
  buildDoAbc2Tag,
  buildFileAttributesTag,
  buildFlashAs3LabSampleSwf,
  buildSymbolClassTag,
} from '../src/utils/swfSampleBuilder';
import { distillSwfStatesToNativeCartridge, normalizeCapturedSnapshot } from '../src/utils/swfNativeDistiller';

class MockSvgElement {
  tagName: string;
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  children: MockSvgElement[] = [];
  parentNode: MockSvgElement | null = null;
  textContent = '';
  ownerDocument: MockSvgDoc;
  private listeners = new Map<string, Set<Function>>();
  focus() {}

  constructor(tag: string, doc: MockSvgDoc) {
    this.tagName = tag;
    this.ownerDocument = doc;
  }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k: string, v: string) { this.attributes.set(k, String(v)); }
  getAttribute(k: string) { return this.attributes.has(k) ? this.attributes.get(k)! : null; }
  removeAttribute(k: string) { this.attributes.delete(k); }
  appendChild(child: MockSvgElement) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child: MockSvgElement, ref: MockSvgElement | null) {
    if (!ref) return this.appendChild(child);
    if (child.parentNode) child.parentNode.removeChild(child);
    const idx = this.children.indexOf(ref);
    child.parentNode = this;
    if (idx < 0) this.children.push(child);
    else this.children.splice(idx, 0, child);
    return child;
  }
  removeChild(child: MockSvgElement) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) this.children.splice(idx, 1);
    child.parentNode = null;
    return child;
  }
  cloneNode(deep = false): MockSvgElement {
    const copy = new MockSvgElement(this.tagName, this.ownerDocument);
    this.attributes.forEach((v, k) => copy.setAttribute(k, v));
    copy.textContent = this.textContent;
    if (deep) {
      for (const ch of this.children) copy.appendChild(ch.cloneNode(true));
    }
    return copy;
  }
  addEventListener(type: string, fn: Function) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: Function) {
    this.listeners.get(type)?.delete(fn);
  }
  dispatchEvent(ev: any) {
    const set = this.listeners.get(ev.type);
    if (set) set.forEach((fn) => fn(ev));
  }
  querySelector(sel: string): MockSvgElement | null {
    return this.querySelectorAll(sel)[0] || null;
  }
  querySelectorAll(sel: string): MockSvgElement[] {
    const out: MockSvgElement[] = [];
    const attrMatch = sel.match(/^\[([^=\]]+)="([^"]*)"\]$/);
    const walk = (n: MockSvgElement) => {
      for (const ch of n.children) {
        if (attrMatch) {
          if (ch.getAttribute(attrMatch[1]) === attrMatch[2]) out.push(ch);
        } else if (sel.startsWith('#')) {
          if (ch.getAttribute('id') === sel.slice(1)) out.push(ch);
        } else if (ch.tagName.toLowerCase() === sel.toLowerCase()) {
          out.push(ch);
        }
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 640, height: 400 };
  }
  hasAttribute(k: string) { return this.attributes.has(k); }
  closest() { return null; }
  createSVGPoint() {
    return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } };
  }
  getScreenCTM() {
    return { inverse: () => ({}) };
  }
  get outerHTML(): string {
    const attrs = Array.from(this.attributes.entries())
      .map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`)
      .join('');
    const inner = this.children.length > 0
      ? this.children.map((c) => c.outerHTML).join('')
      : this.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<${this.tagName}${attrs}>${inner}</${this.tagName}>`;
  }
}

class MockSvgDoc {
  head = new MockSvgElement('head', this);
  body = new MockSvgElement('body', this);
  documentElement = new MockSvgElement('html', this);
  activeElement: any = null;
  private docListeners = new Map<string, Set<Function>>();
  createElementNS(_ns: string, tag: string) { return new MockSvgElement(tag, this); }
  createElement(tag: string) { return new MockSvgElement(tag, this); }
  getElementById(id: string) { return this.body.querySelector(`#${id}`); }
  querySelector(sel: string) { return this.body.querySelector(sel); }
  querySelectorAll(sel: string) { return this.body.querySelectorAll(sel); }
  addEventListener(type: string, fn: Function) {
    if (!this.docListeners.has(type)) this.docListeners.set(type, new Set());
    this.docListeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: Function) {
    this.docListeners.get(type)?.delete(fn);
  }
}

function loadRuntimeSandbox() {
  const doc = new MockSvgDoc();
  const winListeners = new Map<string, Set<Function>>();
  const win: any = {
    document: doc,
    location: { pathname: '/player/index.html', search: '' },
    addEventListener(type: string, fn: Function) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      winListeners.get(type)?.delete(fn);
    },
    dispatchWindowEvent(type: string, ev: any) {
      const set = winListeners.get(type);
      if (set) set.forEach((fn) => fn(ev));
    },
    _winListeners: winListeners,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (fn: Function) => setTimeout(fn, 16),
    cancelAnimationFrame: clearTimeout,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    TextDecoder,
    TextEncoder,
    DecompressionStream,
    CompressionStream,
    Uint8Array,
    Int32Array,
    Float32Array,
    DataView,
    Map,
    Set,
    Math,
    Date,
    RegExp,
    Error,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    console,
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  const loadScript = (relPath: string) => {
    const abs = path.resolve(process.cwd(), relPath);
    const src = fs.readFileSync(abs, 'utf8');
    vm.runInContext(src, ctx, { filename: relPath });
  };
  loadAvm2RuntimeIntoSandbox(ctx);

  return { win, doc, ctx, loadScript };
}

function extractSwfVmB64(astSource: string): string {
  const m = astSource.match(/\(:swf-vm\s+"([^"]+)"\)/);
  assert.ok(m && m[1], 'Expected (:swf-vm "...") payload in transpiled AS3 AST');
  return m[1];
}

async function test1_As3LabEndToEnd() {
  console.log('--- Test 1: Real Binary SWF v10 as3-lab.swf (DoABC2 + SymbolClass + Pure SVG + Web Audio + Run-to-Convert) ---');
  const swfBytes = buildFlashAs3LabSampleSwf();
  const parsed = await transpileSwfToAst(swfBytes, 'as3-lab');
  assert.equal(parsed.success, true, parsed.error || 'transpileSwfToAst failed');
  assert.equal(parsed.metadata?.version, 10);
  assert.equal(parsed.metadata?.isActionScript3, true);
  assert.equal(parsed.metadata?.abcCount, 1);
  assert.equal(parsed.metadata?.documentClass, 'As3PhysicsLab');
  assert.ok(parsed.metadata?.as3Classes?.includes('As3PhysicsLab'), 'Missing As3PhysicsLab in metadata.as3Classes');
  assert.ok(parsed.metadata?.as3Classes?.includes('ChimeSound'), 'Missing ChimeSound in metadata.as3Classes');
  assert.ok((parsed.metadata?.traitCount || 0) >= 12, `Expected >= 12 extracted traits, got ${parsed.metadata?.traitCount}`);

  const vmB64 = extractSwfVmB64(parsed.astSource);
  const { win, doc } = loadRuntimeSandbox();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(container);

  const runtime = new win.ASTAVM2Runtime(vmB64, { doc, stageSvg, container });
  runtime.mount(container, stageSvg);

  // Boot & Document Class traits
  assert.ok(Array.from(runtime._traces).includes('as3_lab_ready'), 'Document Class constructor did not trace as3_lab_ready');
  const labTrait = runtime.traits.get('As3PhysicsLab');
  assert.ok(labTrait && labTrait.isDocumentClass, 'As3PhysicsLab blueprint missing in shared ASTTraitRegistry');
  assert.ok(labTrait.slots.some((s: any) => s.name === 'pulses'), 'Missing typed slot pulses');
  assert.ok(labTrait.methods.some((m: any) => m.name === 'onFrame'), 'Missing typed method onFrame');

  // Step 12 frames (~400ms at 30 FPS) -> ENTER_FRAME + Graphics API + Timer
  const startOrbX = runtime.rootDoc.orb.x;
  for (let i = 0; i < 12; i++) runtime.step(1 / 30);

  assert.ok(runtime.rootDoc.ticks >= 12, `Expected >= 12 ENTER_FRAME ticks, got ${runtime.rootDoc.ticks}`);
  assert.notEqual(runtime.rootDoc.orb.x, startOrbX, 'Expected orb.x to animate via ENTER_FRAME');
  assert.ok(runtime.rootDoc.timerCount >= 1, `Expected TimerEvent.TIMER to fire (>=1), got ${runtime.rootDoc.timerCount}`);
  assert.ok(Array.from(runtime._traces).includes('as3_timer'), 'Expected as3_timer trace');

  // Verify Graphics Drawing API rendered pure W3C SVG nodes
  const graphicsGroups = stageSvg.querySelectorAll('[data-as3-graphics="1"]');
  const drawnCircles = stageSvg.querySelectorAll('circle');
  const drawnPaths = stageSvg.querySelectorAll('path');
  assert.ok(graphicsGroups.length >= 1, 'Missing data-as3-graphics group');
  assert.ok(drawnCircles.length >= 1, 'Expected Graphics.drawCircle() to emit SVG <circle>');
  assert.ok(drawnPaths.length >= 2, 'Expected vector shapes + Graphics.lineTo() SVG <path> elements');

  // Verify KeyboardEvent steering (ArrowLeft=37, Space=32)
  runtime.handleUniversalMediaInput({ kind: 'key-down', key: 'ArrowLeft', keyCode: 37 });
  assert.equal(runtime.rootDoc.vx, -5, 'ArrowLeft should steer vx to -5');
  runtime.handleUniversalMediaInput({ kind: 'key-down', key: ' ', keyCode: 32 });
  assert.equal(runtime.rootDoc.pulses, 1, 'Space key should trigger onPulseClick');
  assert.equal(runtime._soundEngine._soundLog.length, 1, 'ChimeSound.play() should log sound trigger');
  assert.equal(runtime._soundEngine._soundLog[0].id, 20, 'ChimeSound should play DefineSound charId 20');

  // Verify ColorTransform created cached SVG <feColorMatrix> filter
  const colorMatrices = stageSvg.querySelectorAll('feColorMatrix');
  assert.ok(colorMatrices.length >= 1, 'ColorTransform should generate cached SVG <feColorMatrix>');

  // Verify MouseEvent.CLICK on pulseBtn (placed at x=468..608, y=342..380)
  runtime.handleUniversalMediaInput({ kind: 'pointer-down', stageX: 520, stageY: 360 });
  runtime.handleUniversalMediaInput({ kind: 'pointer-up', stageX: 520, stageY: 360 });
  assert.equal(runtime.rootDoc.pulses, 2, 'Clicking pulseBtn should increment pulses to 2');
  assert.equal(runtime._soundEngine._soundLog.length, 2, 'Second pulse click should trigger ChimeSound again');

  // Step 1 frame so HUD text refreshes
  runtime.step(1 / 30);
  assert.ok(runtime.rootDoc.hud.text.includes('PULSES: 2'), `Expected HUD to show PULSES: 2, got "${runtime.rootDoc.hud.text}"`);

  // Verify Editable Input TextField (`studentTag` at x=24..204, y=344..376)
  let changeEvents = 0;
  runtime.rootDoc.studentTag.addEventListener('change', () => { changeEvents++; });
  runtime.handleUniversalMediaInput({ kind: 'pointer-down', stageX: 60, stageY: 358 });
  runtime.handleUniversalMediaInput({ kind: 'key-down', key: 'X', keyCode: 88 });
  assert.equal(runtime.rootDoc.studentTag.text, 'LAB-01X', 'Editable AS3 TextField should accept keyboard input');
  assert.equal(changeEvents, 1, 'Editable AS3 TextField should dispatch Event.CHANGE');

  // Verify Hybrid Run-to-Convert Snapshot & Native AST Distillation
  const snapRaw = runtime.captureDistillationSnapshot({ label: 'AS3 Active Orbit' });
  assert.ok(snapRaw.svgMarkup.includes('<svg') && !snapRaw.svgMarkup.includes('<canvas'), 'Snapshot must be pure W3C SVG');
  assert.equal(snapRaw.variables.pulses, 2);
  assert.ok(Array.isArray(snapRaw.traits) && snapRaw.traits.length >= 2, 'Snapshot should carry extracted AS3 traits');

  const norm = normalizeCapturedSnapshot(snapRaw, 0, 'AS3 Vector Lab');
  const distilled = distillSwfStatesToNativeCartridge({
    id: 'as3-lab-native',
    title: 'AS3 Vector Lab',
    stage: 'STEM LAB',
    format: 'Slide',
    states: [norm],
    originalSwfBytes: swfBytes.length,
  });
  assert.ok(!distilled.astSource.includes(':swf-vm'), 'Distilled native AST cartridge must contain 0 bytes of Flash bytecode');
  assert.ok(distilled.svgMarkup.includes('<svg'), 'Distilled SVG must be valid W3C SVG');

  // Verify reset() hygiene (no duplicate data-swf-vm-def defs)
  const defsBefore = stageSvg.querySelectorAll('[data-swf-vm-def="1"]').length;
  runtime.reset();
  const defsAfter = stageSvg.querySelectorAll('[data-swf-vm-def="1"]').length;
  assert.equal(runtime.rootDoc.ticks, 0, 'Reset should reset ticks to 0');
  assert.equal(runtime.rootDoc.pulses, 0, 'Reset should reset pulses to 0');
  assert.ok(defsAfter <= defsBefore, `Reset must not leak SVG defs (${defsBefore} -> ${defsAfter})`);

  runtime.destroy();
  console.log(`  PASS: SWF v10 (${swfBytes.length} B), ticks=${snapRaw.variables.ticks}, pulses=2, traits=${snapRaw.traits.length}, native distilled=${distilled.metrics.nativeTotalBytes} B`);
}

async function test2_SharedEventDispatcherBubbling() {
  console.log('--- Test 2: Shared ASTEventDispatcher (capture -> target -> bubble, priority, stopPropagation) ---');
  const { win } = loadRuntimeSandbox();
  const { ASTEvent, ASTEventDispatcher } = win.ASTEventBus;

  const root = new ASTEventDispatcher();
  const panel = new ASTEventDispatcher();
  const button = new ASTEventDispatcher();
  panel._eventParent = root;
  button._eventParent = panel;

  const log: string[] = [];
  root.addEventListener('activate', (e: any) => log.push(`root:cap:${e.eventPhase}`), true, 0);
  panel.addEventListener('activate', (e: any) => log.push(`panel:cap:${e.eventPhase}`), true, 0);
  button.addEventListener('activate', (e: any) => log.push(`btn:low:${e.eventPhase}`), false, 0);
  button.addEventListener('activate', (e: any) => log.push(`btn:high:${e.eventPhase}`), false, 10);
  panel.addEventListener('activate', (e: any) => log.push(`panel:bub:${e.eventPhase}`), false, 0);
  root.addEventListener('activate', (e: any) => log.push(`root:bub:${e.eventPhase}`), false, 0);

  button.dispatchEvent(new ASTEvent('activate', true, true));
  assert.deepEqual(log, [
    'root:cap:1',
    'panel:cap:1',
    'btn:high:2',
    'btn:low:2',
    'panel:bub:3',
    'root:bub:3',
  ]);

  // Verify stopPropagation() halts bubbling after current node completes
  const log2: string[] = [];
  const p2 = new ASTEventDispatcher();
  const c2 = new ASTEventDispatcher();
  c2._eventParent = p2;
  c2.addEventListener('click', (e: any) => { log2.push('c2:first'); e.stopPropagation(); }, false, 5);
  c2.addEventListener('click', () => { log2.push('c2:second'); }, false, 0);
  p2.addEventListener('click', () => { log2.push('p2:bubble'); }, false, 0);
  c2.dispatchEvent(new ASTEvent('click', true, false));
  assert.deepEqual(log2, ['c2:first', 'c2:second']);

  // Verify stopImmediatePropagation() halts even sibling listeners on same node
  const log3: string[] = [];
  const c3 = new ASTEventDispatcher();
  c3.addEventListener('click', (e: any) => { log3.push('c3:first'); e.stopImmediatePropagation(); }, false, 5);
  c3.addEventListener('click', () => { log3.push('c3:second'); }, false, 0);
  c3.dispatchEvent(new ASTEvent('click', true, false));
  assert.deepEqual(log3, ['c3:first']);

  console.log('  PASS: Capture -> Target -> Bubble, priority sort, stopPropagation & stopImmediatePropagation verified');
}

async function test3_UniversalGestureBusIndependence() {
  console.log('--- Test 3: 100% Decoupled Universal Gesture Bus -> AVM2 Sink & Whiteboard Pen Gating ---');
  // Static check: site-gestures files must remain 100% media-agnostic
  const gCore = fs.readFileSync(path.resolve(process.cwd(), 'static/player/site-gestures.js'), 'utf8');
  const gInput = fs.readFileSync(path.resolve(process.cwd(), 'static/player/site-gestures-input.js'), 'utf8');
  const gKeyboard = fs.readFileSync(path.resolve(process.cwd(), 'static/player/site-gestures-keyboard.js'), 'utf8');
  assert.equal(/avm1|avm2|\bswf\b/i.test(gCore), false, 'site-gestures.js must have ZERO Flash/AVM1/AVM2 references');
  assert.equal(/avm1|avm2|\bswf\b/i.test(gKeyboard), false, 'site-gestures-keyboard.js must have ZERO Flash/AVM1/AVM2 references');
  assert.equal(/avm1|avm2|\bswf\b/i.test(gInput), false, 'site-gestures-input.js must have ZERO Flash/AVM1/AVM2 references');

  const swfBytes = buildFlashAs3LabSampleSwf();
  const parsed = await transpileSwfToAst(swfBytes, 'as3-lab');
  const vmB64 = extractSwfVmB64(parsed.astSource);

  const { win, doc, loadScript } = loadRuntimeSandbox();
  loadScript('static/player/site-gestures-profile.js');
  loadScript('static/player/site-gestures-compound.js');
  loadScript('static/player/site-gestures-drag.js');
  loadScript('static/player/site-gestures-keyboard.js');
  loadScript('static/player/site-gestures-input.js');
  loadScript('static/player/site-gestures.js');

  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(container);

  const mockEngine: any = {
    scene: { id: 'as3-lab', controls: { 'media-input': true } },
    vars: {},
    isPlaying: true,
    progress: 0,
    getStageSvg: () => stageSvg,
    getVar: (k: string) => mockEngine.vars[k],
    setVar: (k: string, v: any) => { mockEngine.vars[k] = v; },
    on: () => {},
    emit: () => {},
  };

  const gesturesAstSrc = fs.readFileSync(path.resolve(process.cwd(), 'static/player/player-gestures.ast'), 'utf8');
  const gestures = new win.ASTDirectGestureSubsystem(mockEngine);
  gestures.stageSvg = stageSvg;
  gestures._parsePlayerGesturesAST(gesturesAstSrc);
  gestures.setupEventListeners();
  const keyListenersBefore = (win._winListeners.get('keydown')?.size || 0);

  const runtime = new win.ASTAVM2Runtime(vmB64, { engine: mockEngine, doc, stageSvg, container });
  runtime.mount(container, stageSvg);

  const keyListenersAfter = (win._winListeners.get('keydown')?.size || 0);
  assert.equal(keyListenersAfter, keyListenersBefore, 'ASTAVM2Runtime must attach ZERO duplicate window keydown listeners when hosted');
  assert.equal(gestures.hasActiveMediaInputSink(), true, 'AVM2 sink should be active on site-gestures bus');

  // Route keyboard through site-gestures -> AVM2
  win.dispatchWindowEvent('keydown', {
    key: 'ArrowRight', code: 'ArrowRight', keyCode: 39,
    target: doc.body, preventDefault() {}, stopPropagation() {},
  });
  assert.equal(runtime.rootDoc.vx, 5, 'Universal gesture bus should route ArrowRight to AVM2 vx=5');

  // Smartboard Whiteboard Pen Gating: pen active must block clicks from reaching AVM2 pulseBtn
  gestures.isPenActive = true;
  const pulsesBeforePen = runtime.rootDoc.pulses;
  stageSvg.dispatchEvent({ type: 'pointerdown', clientX: 520, clientY: 360, button: 0, target: stageSvg, preventDefault() {} });
  win.dispatchWindowEvent('pointerup', { type: 'pointerup', clientX: 520, clientY: 360, button: 0, target: stageSvg, preventDefault() {} });
  assert.equal(runtime.rootDoc.pulses, pulsesBeforePen, 'Whiteboard pen mode must gate pointer events away from AVM2');

  // Switch back to pointer mode -> click reaches AVM2 pulseBtn
  gestures.isPenActive = false;
  stageSvg.dispatchEvent({ type: 'pointerdown', clientX: 520, clientY: 360, button: 0, target: stageSvg, preventDefault() {} });
  win.dispatchWindowEvent('pointerup', { type: 'pointerup', clientX: 520, clientY: 360, button: 0, target: stageSvg, preventDefault() {} });
  assert.equal(runtime.rootDoc.pulses, pulsesBeforePen + 1, 'Pointer mode should route click to AVM2 pulseBtn');

  runtime.destroy();
  assert.equal(gestures.hasActiveMediaInputSink(), false, 'destroy() must unregister AVM2 sink cleanly');
  console.log('  PASS: Zero duplicate window listeners, universal keyboard/pointer routing, whiteboard pen gating & clean teardown');
}

async function test4_InstructionBudgetSafety() {
  console.log('--- Test 4: Strict Per-Tick Instruction Budget Guardrail (Infinite Loop ABC) ---');
  const abc = new AbcBuilder();
  const loopInit = abc.addMethod({
    name: 'RogueLoop',
    build: (c) => {
      c.op(0xd0).op(0x30); // getlocal_0; pushscope
      c.op(0xd0).op(0x49).u30(0); // constructsuper 0
      c.label('spin');
      c.op(0x02); // nop
      c.branch(0x10, 'spin'); // jump spin (infinite loop!)
      c.op(0x47);
    },
  });
  const clsIdx = abc.addClass({
    ns: '',
    name: 'RogueLoop',
    superNs: 'flash.display',
    superName: 'Sprite',
    iinit: loopInit,
  });
  const sInit = abc.addMethod({ name: 'script_init', build: (c) => { c.op(0xd0).op(0x30).op(0x47); } });
  abc.addScript(sInit, [clsIdx]);

  // Wrap into minimal valid SWF v10
  const tagBytes: number[] = [];
  const pushTag = (code: number, payload: Uint8Array) => {
    if (payload.length < 63) {
      const hdr = ((code & 0x3ff) << 6) | payload.length;
      tagBytes.push(hdr & 0xff, (hdr >>> 8) & 0xff);
    } else {
      const hdr = ((code & 0x3ff) << 6) | 0x3f;
      tagBytes.push(hdr & 0xff, (hdr >>> 8) & 0xff);
      tagBytes.push(payload.length & 0xff, (payload.length >>> 8) & 0xff, (payload.length >>> 16) & 0xff, (payload.length >>> 24) & 0xff);
    }
    for (let i = 0; i < payload.length; i++) tagBytes.push(payload[i]);
  };
  pushTag(69, buildFileAttributesTag(true));
  pushTag(82, buildDoAbc2Tag('RogueLoop', abc.toUint8Array(), 1));
  pushTag(76, buildSymbolClassTag([{ id: 0, name: 'RogueLoop' }]));
  pushTag(1, new Uint8Array(0));
  pushTag(0, new Uint8Array(0));

  // Minimal FWS v10 header (rect = 1-bit zeros = 1 byte)
  const body = new Uint8Array([0x00, 0x00, 24, 1, 0, ...tagBytes]);
  const total = 8 + body.length;
  const swf = new Uint8Array(total);
  swf[0] = 0x46; swf[1] = 0x57; swf[2] = 0x53; swf[3] = 10;
  swf[4] = total & 0xff; swf[5] = (total >>> 8) & 0xff; swf[6] = (total >>> 16) & 0xff; swf[7] = (total >>> 24) & 0xff;
  swf.set(body, 8);

  const parsed = await transpileSwfToAst(swf, 'rogue-loop');
  assert.equal(parsed.success, true);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const { win, doc } = loadRuntimeSandbox();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(container);

  const t0 = Date.now();
  const runtime = new win.ASTAVM2Runtime(vmB64, { doc, stageSvg, container });
  let caughtBudget = false;
  try {
    runtime.mount(container, stageSvg);
  } catch (err: any) {
    if (err && err.name === 'AVM2BudgetExceededError') caughtBudget = true;
    else throw err;
  }
  const elapsed = Date.now() - t0;
  assert.equal(caughtBudget, true, 'Infinite-loop ABC must throw AVM2BudgetExceededError');
  assert.ok(runtime._budgetHits >= 1, 'Expected _budgetHits >= 1');
  assert.ok(elapsed < 500, `Infinite-loop abort should finish in <500ms, took ${elapsed}ms`);
  console.log(`  PASS: Infinite-loop ABC aborted safely in ${elapsed} ms (budgetHits=${runtime._budgetHits})`);
}

async function test5_NestedSwfUnwrapperAndLoaderLoadBytes() {
  console.log('--- Test 5: Nested SWF Preloader Unwrapping (Raw + MochiCrypt) & Runtime Loader.loadBytes(SWF) ---');

  const buildTag = (code: number, payload: Uint8Array): number[] => {
    const out: number[] = [];
    if (payload.length < 63) {
      const hdr = ((code & 0x3ff) << 6) | payload.length;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
    } else {
      const hdr = ((code & 0x3ff) << 6) | 0x3f;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
      out.push(
        payload.length & 0xff,
        (payload.length >>> 8) & 0xff,
        (payload.length >>> 16) & 0xff,
        (payload.length >>> 24) & 0xff
      );
    }
    for (let i = 0; i < payload.length; i++) out.push(payload[i]);
    return out;
  };

  const buildDefineBinaryDataTag = (charId: number, blob: Uint8Array): Uint8Array => {
    const out = new Uint8Array(6 + blob.length);
    out[0] = charId & 0xff;
    out[1] = (charId >>> 8) & 0xff;
    // reserved 4 zero bytes
    out.set(blob, 6);
    return out;
  };

  const wrapIntoPreloaderSwf = (
    payloadBlob: Uint8Array,
    docClass: string,
    payloadClass: string
  ): Uint8Array => {
    const tags: number[] = [
      ...buildTag(69, buildFileAttributesTag(true)),
      ...buildTag(87, buildDefineBinaryDataTag(1, payloadBlob)),
      ...buildTag(76, buildSymbolClassTag([
        { id: 0, name: docClass },
        { id: 1, name: payloadClass },
      ])),
      ...buildTag(1, new Uint8Array(0)),
      ...buildTag(0, new Uint8Array(0)),
    ];
    const body = new Uint8Array([0x00, 0x00, 24, 1, 0, ...tags]);
    const total = 8 + body.length;
    const swf = new Uint8Array(total);
    swf[0] = 0x46; swf[1] = 0x57; swf[2] = 0x53; swf[3] = 10;
    swf[4] = total & 0xff; swf[5] = (total >>> 8) & 0xff; swf[6] = (total >>> 16) & 0xff; swf[7] = (total >>> 24) & 0xff;
    swf.set(body, 8);
    return swf;
  };

  const innerLabSwf = buildFlashAs3LabSampleSwf();

  // 5A. Raw embedded SWF inside DefineBinaryData
  const rawWrapped = wrapIntoPreloaderSwf(innerLabSwf, 'PreloaderStub', 'EmbeddedPayload');
  const rawScan = await inspectSwfHeaderAndCensus(rawWrapped, 'raw-wrapped', 'raw-wrapped.swf');
  assert.equal(rawScan.success, true, 'Raw-wrapped SWF header scan should succeed');
  assert.equal(rawScan.record?.documentClass, 'As3PhysicsLab', 'Header scan should unwrap inner documentClass');
  const rawRes = await transpileSwfToAst(rawWrapped, 'raw-wrapped');
  assert.equal(rawRes.success, true, 'Raw-wrapped SWF transpile should succeed');
  assert.equal(rawRes.metadata?.unwrappedFrom?.wrapperKind, 'embedded-binary-swf');
  assert.equal(rawRes.metadata?.documentClass, 'As3PhysicsLab');

  // 5B. Standard MochiCrypt RC4 + Zlib wrapper
  const deflatedInner = zlib.deflateSync(Buffer.from(innerLabSwf));
  const key = new Uint8Array(32);
  for (let i = 0; i < 32; i++) key[i] = (i * 19 + 7) & 0xff;
  const encrypted = new Uint8Array(deflatedInner.length);
  encrypted.set(deflatedInner, 0);
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i & 31]) & 255;
    const t = S[i]; S[i] = S[j]; S[j] = t;
  }
  let i2 = 0; j = 0;
  for (let k = 0; k < Math.min(encrypted.length, 0x20000); k++) {
    i2 = (i2 + 1) & 255;
    j = (j + S[i2]) & 255;
    const t = S[i2]; S[i2] = S[j]; S[j] = t;
    encrypted[k] ^= S[(S[i2] + S[j]) & 255];
  }
  const mochiPayload = new Uint8Array(encrypted.length + 32);
  mochiPayload.set(encrypted, 0);
  mochiPayload.set(key, encrypted.length);

  const mochiWrapped = wrapIntoPreloaderSwf(mochiPayload, 'mochicrypt.Preloader', 'mochicrypt.Payload');
  const mochiScan = await inspectSwfHeaderAndCensus(mochiWrapped, 'mochi-wrapped', 'mochi-wrapped.swf');
  assert.equal(mochiScan.success, true, 'MochiCrypt header scan should succeed');
  assert.equal(mochiScan.record?.documentClass, 'As3PhysicsLab', 'MochiCrypt scan should unwrap inner documentClass');
  const mochiRes = await transpileSwfToAst(mochiWrapped, 'mochi-wrapped');
  assert.equal(mochiRes.success, true, 'MochiCrypt transpile should succeed');
  assert.equal(mochiRes.metadata?.unwrappedFrom?.wrapperKind, 'mochicrypt');
  assert.equal(mochiRes.metadata?.unwrappedFrom?.outerDocumentClass, 'mochicrypt.Preloader');
  assert.equal(mochiRes.metadata?.documentClass, 'As3PhysicsLab');

  // 5C. Runtime AVM2 Loader.loadBytes() with both FWS and CWS nested SWFs
  const childAbc = new AbcBuilder();
  const childInit = childAbc.addMethod({
    name: 'NestedChildApp',
    build: (c) => {
      const prop = childAbc.addQName('', 'nestedReady');
      c.op(0xd0).op(0x30); // getlocal_0; pushscope
      c.op(0xd0).op(0x49).u30(0); // constructsuper 0
      c.op(0xd0).op(0x24).u8(42).op(0x61).u30(prop); // this.nestedReady = 42
      c.op(0x47);
    },
  });
  const childClsIdx = childAbc.addClass({
    ns: '',
    name: 'NestedChildApp',
    superNs: 'flash.display',
    superName: 'MovieClip',
    iinit: childInit,
  });
  const childScriptInit = childAbc.addMethod({ name: 'script_init', build: (c) => { c.op(0xd0).op(0x30).op(0x47); } });
  childAbc.addScript(childScriptInit, [childClsIdx]);

  const childTags: number[] = [
    ...buildTag(69, buildFileAttributesTag(true)),
    ...buildTag(82, buildDoAbc2Tag('NestedChildApp', childAbc.toUint8Array(), 1)),
    ...buildTag(76, buildSymbolClassTag([{ id: 0, name: 'NestedChildApp' }])),
    ...buildTag(1, new Uint8Array(0)),
    ...buildTag(0, new Uint8Array(0)),
  ];
  const childBody = new Uint8Array([0x00, 0x00, 30, 1, 0, ...childTags]);
  const childTotal = 8 + childBody.length;
  const nestedFws = new Uint8Array(childTotal);
  nestedFws[0] = 0x46; nestedFws[1] = 0x57; nestedFws[2] = 0x53; nestedFws[3] = 10;
  nestedFws[4] = childTotal & 0xff; nestedFws[5] = (childTotal >>> 8) & 0xff; nestedFws[6] = (childTotal >>> 16) & 0xff; nestedFws[7] = (childTotal >>> 24) & 0xff;
  nestedFws.set(childBody, 8);

  const compressedBody = zlib.deflateSync(Buffer.from(childBody));
  const nestedCws = new Uint8Array(8 + compressedBody.length);
  nestedCws[0] = 0x43; nestedCws[1] = 0x57; nestedCws[2] = 0x53; nestedCws[3] = 10;
  nestedCws[4] = childTotal & 0xff; nestedCws[5] = (childTotal >>> 8) & 0xff; nestedCws[6] = (childTotal >>> 16) & 0xff; nestedCws[7] = (childTotal >>> 24) & 0xff;
  nestedCws.set(compressedBody, 8);

  const { win, doc } = loadRuntimeSandbox();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(container);
  const rt = new win.ASTAVM2Runtime({ as3: 1, w: 640, h: 400, fps: 30, bg: '#0f172a', abc: [], sym: {}, fr: [] }, { doc, stageSvg, container });
  rt.mount(container, stageSvg);

  for (const [label, swfBytes] of [['FWS', nestedFws], ['CWS', nestedCws]] as const) {
    const loader = new win.__AST_AVM2__.AS3Loader(rt);
    const events: string[] = [];
    loader.contentLoaderInfo.addEventListener('open', () => events.push('open'));
    loader.contentLoaderInfo.addEventListener('progress', () => events.push('progress'));
    loader.contentLoaderInfo.addEventListener('init', () => events.push('init'));
    loader.contentLoaderInfo.addEventListener('complete', () => events.push('complete'));
    loader.contentLoaderInfo.addEventListener('ioError', (e: any) => {
      throw new Error(`Unexpected ioError on ${label}: ${e?.text}`);
    });
    const ba = new win.__AST_AVM2__.AS3ByteArray();
    for (let i = 0; i < swfBytes.length; i++) ba.writeByte(swfBytes[i]);
    ba.position = 0;
    loader.loadBytes(ba);

    assert.deepEqual(events, ['open', 'progress', 'init', 'complete'], `${label} Loader.loadBytes must dispatch lifecycle events`);
    assert.equal(loader.contentLoaderInfo.contentType, 'application/x-shockwave-flash');
    assert.ok(loader.content, `${label} loader.content should be mounted`);
    assert.equal(loader.content.nestedReady, 42, `${label} nested ABC documentClass constructor must execute`);
    assert.equal(loader.content.loaderInfo, loader.contentLoaderInfo, `${label} child.loaderInfo must match contentLoaderInfo`);
  }

  rt.destroy();
  console.log('  PASS: Raw + MochiCrypt unwrapping and runtime FWS/CWS Loader.loadBytes() verified');
}

async function test6_ClassCoercionPackagesForwardSuperAndTag88() {
  console.log('--- Test 6: AS3 Class Type/Cast, Package Namespace Isolation, Forward Superclass, Lazy cinit & Tag 88 ---');

  const abc = new AbcBuilder();
  const noopCtor = abc.addMethod({ name: 'noop', build: (c) => { c.op(0xd0).op(0x30).op(0xd0).op(0x49).u30(0).op(0x47); } });

  // 1. Sub-package class named "Event" (must NOT clobber flash.events.Event!)
  const panelEventIdx = abc.addClass({
    ns: 'assets.panel',
    name: 'Event',
    superNs: '',
    superName: 'Object',
    iinit: noopCtor,
  });

  // 2. Forward-referenced superclass: SubView (index 1) extends BaseView (index 2, defined AFTER SubView!)
  const subViewIdx = abc.addClass({
    ns: 'ui',
    name: 'SubView',
    superNs: 'ui',
    superName: 'BaseView',
    iinit: noopCtor,
  });
  const baseViewIdx = abc.addClass({
    ns: 'ui',
    name: 'BaseView',
    superNs: 'flash.display',
    superName: 'Sprite',
    iinit: noopCtor,
  });

  // 3. Static cinit class whose static constant is accessed BEFORE its own script runs
  const staticValQn = abc.addQName('', 'MAGIC');
  const lazyHolderCinit = abc.addMethod({
    name: 'LazyHolder_cinit',
    build: (c) => {
      c.op(0xd0).op(0x30);
      c.op(0xd0).op(0x24).u8(77).op(0x61).u30(staticValQn);
      c.op(0x47);
    },
  });
  const lazyHolderIdx = abc.addClass({
    ns: 'cfg',
    name: 'LazyHolder',
    superNs: '',
    superName: 'Object',
    iinit: noopCtor,
    cinit: lazyHolderCinit,
    staticTraits: [{ name: 'MAGIC', kind: 0, slotId: 1 }],
  });

  // 4. Package class pkg.Item AND a class pkg.Owner that ALSO has an instance method named Item()!
  const itemCtor = abc.addMethod({
    name: 'Item_ctor',
    build: (c) => {
      const okProp = abc.addQName('', 'isRealItem');
      c.op(0xd0).op(0x30).op(0xd0).op(0x49).u30(0);
      c.op(0xd0).op(0x26).op(0x61).u30(okProp); // this.isRealItem = true
      c.op(0x47);
    },
  });
  const pkgItemIdx = abc.addClass({
    ns: 'pkg',
    name: 'Item',
    superNs: '',
    superName: 'Object',
    iinit: itemCtor,
  });

  // DocumentClass checks all invariants inside its constructor
  const qFlashEvent = abc.addQName('flash.events', 'Event');
  const qAddedToStage = abc.addQName('', 'ADDED_TO_STAGE');
  const qClass = abc.addQName('', 'Class');
  const qString = abc.addQName('', 'String');
  const qSubView = abc.addQName('ui', 'SubView');
  const qLazyHolder = abc.addQName('cfg', 'LazyHolder');
  const qPkgItem = abc.addQName('pkg', 'Item');
  const qOutEvent = abc.addQName('', 'outEventConst');
  const qOutIsClass = abc.addQName('', 'outIsClass');
  const qOutClassCast = abc.addQName('', 'outClassCastOk');
  const qOutStrClass = abc.addQName('', 'outClassStr');
  const qOutLazy = abc.addQName('', 'outLazyMagic');
  const qOutSubSprite = abc.addQName('', 'outSubIsSprite');
  const qOutItemOk = abc.addQName('', 'outPkgItemOk');
  const qIsRealItem = abc.addQName('', 'isRealItem');
  const qSprite = abc.addQName('flash.display', 'Sprite');

  const docCtor = abc.addMethod({
    name: 'SpecCheckDoc',
    build: (c) => {
      c.op(0xd0).op(0x30); // getlocal_0; pushscope
      c.op(0xd0).op(0x49).u30(0); // constructsuper 0

      // A. flash.events.Event.ADDED_TO_STAGE must NOT be clobbered by assets.panel.Event
      c.op(0xd0).op(0x60).u30(qFlashEvent).op(0x66).u30(qAddedToStage).op(0x61).u30(qOutEvent);

      // B. (SubView is Class) && (String is Class)
      c.op(0xd0).op(0x60).u30(qSubView).op(0x60).u30(qClass).op(0xb3).op(0x61).u30(qOutIsClass);

      // C. Class(String) === String (callable Class cast without throwing ES6 class error)
      c.op(0xd0).op(0x5d).u30(qClass).op(0x60).u30(qString).op(0x46).u30(qClass).u30(1)
        .op(0x60).u30(qString).op(0xac).op(0x61).u30(qOutClassCast);

      // D. String(SubView) === "[class SubView]"
      c.op(0xd0).op(0x5d).u30(qString).op(0x60).u30(qSubView).op(0x46).u30(qString).u30(1).op(0x61).u30(qOutStrClass);

      // E. Lazy cinit: cfg.LazyHolder.MAGIC === 77 before LazyHolder's script runs
      c.op(0xd0).op(0x60).u30(qLazyHolder).op(0x66).u30(staticValQn).op(0x61).u30(qOutLazy);

      // F. Forward superclass: (new ui.SubView()) is flash.display.Sprite
      c.op(0xd0).op(0x5d).u30(qSubView).op(0x4a).u30(qSubView).u30(0).op(0x60).u30(qSprite).op(0xb3).op(0x61).u30(qOutSubSprite);

      // G. PackageNamespace QName pkg.Item must construct pkg.Item even though `this` has method Item()!
      c.op(0xd0).op(0x5d).u30(qPkgItem).op(0x4a).u30(qPkgItem).u30(0).op(0x66).u30(qIsRealItem).op(0x61).u30(qOutItemOk);

      c.op(0x47);
    },
  });
  const collidingMethod = abc.addMethod({ name: 'Item', build: (c) => { c.op(0xd0).op(0x30).op(0x47); } });
  const docClsIdx = abc.addClass({
    ns: 'pkg',
    name: 'SpecCheckDoc',
    superNs: 'flash.display',
    superName: 'Sprite',
    iinit: docCtor,
    methods: [{ name: 'Item', methodIdx: collidingMethod }],
  });

  const emptyScript = abc.addMethod({ name: 'script_init', build: (c) => { c.op(0xd0).op(0x30).op(0x47); } });
  // Register scripts deliberately with SpecCheckDoc BEFORE LazyHolder and SubView BEFORE BaseView
  abc.addScript(emptyScript, [panelEventIdx]);
  abc.addScript(emptyScript, [subViewIdx]);
  abc.addScript(emptyScript, [baseViewIdx]);
  abc.addScript(emptyScript, [pkgItemIdx]);
  abc.addScript(emptyScript, [docClsIdx]);
  abc.addScript(emptyScript, [lazyHolderIdx]);

  // Build SWF v10 with Tag 88 (DefineFontName) to verify zero suspect/skipped noise
  const pushTag = (out: number[], code: number, payload: Uint8Array) => {
    if (payload.length < 63) {
      const hdr = ((code & 0x3ff) << 6) | payload.length;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
    } else {
      const hdr = ((code & 0x3ff) << 6) | 0x3f;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
      out.push(payload.length & 0xff, (payload.length >>> 8) & 0xff, (payload.length >>> 16) & 0xff, (payload.length >>> 24) & 0xff);
    }
    for (let i = 0; i < payload.length; i++) out.push(payload[i]);
  };
  const tag88Payload = new Uint8Array([
    0x01, 0x00, // FontID = 1
    ...Array.from(Buffer.from('TestFont\0', 'utf8')),
    ...Array.from(Buffer.from('Copyright 2026\0', 'utf8')),
  ]);
  const tagBytes: number[] = [];
  pushTag(tagBytes, 69, buildFileAttributesTag(true));
  pushTag(tagBytes, 88, tag88Payload);
  pushTag(tagBytes, 82, buildDoAbc2Tag('SpecCheck', abc.toUint8Array(), 1));
  pushTag(tagBytes, 76, buildSymbolClassTag([{ id: 0, name: 'pkg.SpecCheckDoc' }]));
  pushTag(tagBytes, 1, new Uint8Array(0));
  pushTag(tagBytes, 0, new Uint8Array(0));

  const body = new Uint8Array([0x00, 0x00, 30, 1, 0, ...tagBytes]);
  const total = 8 + body.length;
  const swf = new Uint8Array(total);
  swf[0] = 0x46; swf[1] = 0x57; swf[2] = 0x53; swf[3] = 10;
  swf[4] = total & 0xff; swf[5] = (total >>> 8) & 0xff; swf[6] = (total >>> 16) & 0xff; swf[7] = (total >>> 24) & 0xff;
  swf.set(body, 8);

  const parsed = await transpileSwfToAst(swf, 'spec-check');
  assert.equal(parsed.success, true, 'SpecCheck SWF transpile must succeed');
  assert.ok(
    !parsed.metadata?.importDebugSummary?.skippedTagIds.includes(88),
    'Tag 88 (DefineFontName) must be parsed cleanly and excluded from skippedTagIds'
  );

  const vmB64 = extractSwfVmB64(parsed.astSource);
  const { win, doc } = loadRuntimeSandbox();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(container);
  const rt = new win.ASTAVM2Runtime(vmB64, { doc, stageSvg, container });
  rt.mount(container, stageSvg);

  assert.equal(rt._rtErrors.size, 0, `Expected zero runtime errors, got: ${[...rt._rtErrors].join('; ')}`);
  assert.equal(rt.rootDoc.outEventConst, 'addedToStage', 'assets.panel.Event must not clobber flash.events.Event.ADDED_TO_STAGE');
  assert.equal(rt.rootDoc.outIsClass, true, 'User AS3ClassDescriptor must satisfy `is Class`');
  assert.equal(rt.rootDoc.outClassCastOk, true, 'Class(String) cast must succeed without throwing');
  assert.equal(rt.rootDoc.outClassStr, '[class SubView]', 'String(SubView) must format as [class SubView]');
  assert.equal(rt.rootDoc.outLazyMagic, 77, 'Lazy cinit must initialize static fields before script order reaches class');
  assert.equal(rt.rootDoc.outSubIsSprite, true, 'Forward-referenced superclass chain must resolve to flash.display.Sprite');
  assert.equal(rt.rootDoc.outPkgItemOk, true, 'PackageNamespace QName pkg.Item must not collide with instance method Item()');
  // Package-qualified _resolveClass must never fall back to an unrelated package
  assert.equal(rt._resolveClass('other.pkg.Event'), null, '_resolveClass(dotted) must not match unrelated package simpleName');
  assert.equal(rt._resolveClass('assets.panel.Event')?.qname, 'assets.panel.Event');

  rt.destroy();
  console.log('  PASS: Class coercion, package isolation, forward superclass, lazy cinit & Tag 88 verified');
}

/**
 * Test 7: Tag 77 XMP/RDF Metadata & Title Extraction, Native Gzip ("gz:") SWF VM Codec,
 * and Lazy On-Demand DefineShape3 Decoding (prog.rsh -> dynamic <defs> linearGradient).
 */
async function test7_XmpMetadataGzipAndLazyShapes() {
  console.log('--- Test 7: Tag 77 XMP Metadata, Native Gzip (:swf-vm), & Lazy prog.rsh Shape Decoding ---');

  // Helper bit writer for clean binary SWF DefineShape3 (Tag 32) synthesis
  class BitWriter {
    bytes: number[] = [];
    cur = 0;
    bits = 0;
    writeUBits(val: number, nbits: number) {
      for (let i = nbits - 1; i >= 0; i--) {
        this.cur = (this.cur << 1) | ((val >>> i) & 1);
        this.bits++;
        if (this.bits === 8) {
          this.bytes.push(this.cur);
          this.cur = 0;
          this.bits = 0;
        }
      }
    }
    writeSBits(val: number, nbits: number) {
      this.writeUBits(val < 0 ? (1 << nbits) + val : val, nbits);
    }
    syncBits() {
      if (this.bits > 0) {
        this.bytes.push(this.cur << (8 - this.bits));
        this.cur = 0;
        this.bits = 0;
      }
    }
    writeUI8(v: number) { this.syncBits(); this.bytes.push(v & 0xff); }
    writeUI16(v: number) { this.syncBits(); this.bytes.push(v & 0xff, (v >>> 8) & 0xff); }
    writeRect(xMin: number, xMax: number, yMin: number, yMax: number) {
      this.syncBits();
      const nbits = 15;
      this.writeUBits(nbits, 5);
      this.writeSBits(xMin, nbits);
      this.writeSBits(xMax, nbits);
      this.writeSBits(yMin, nbits);
      this.writeSBits(yMax, nbits);
      this.syncBits();
    }
    writeIdentityMatrix() {
      this.syncBits();
      this.writeUBits(0, 1); // hasScale = 0
      this.writeUBits(0, 1); // hasRotate = 0
      this.writeUBits(0, 5); // nTransBits = 0
      this.syncBits();
    }
  }

  // Build DefineShape3 (Tag 32) with charId, linear gradient fill (0x10) or solid fill (0x00), and 40x20 px rect
  const buildDefineShape3 = (charId: number, useLinearGradient: boolean): Uint8Array => {
    const bw = new BitWriter();
    bw.writeUI16(charId);
    bw.writeRect(0, 800, 0, 400); // 0..40 x 0..20 px (twips)
    bw.writeUI8(1); // 1 fill style
    if (useLinearGradient) {
      bw.writeUI8(0x10); // Linear gradient fill
      bw.writeIdentityMatrix();
      bw.writeUI8(2); // 2 stops (spread=0, interp=0)
      bw.writeUI8(0); bw.writeUI8(255); bw.writeUI8(0); bw.writeUI8(0); bw.writeUI8(255); // 0%: red
      bw.writeUI8(255); bw.writeUI8(0); bw.writeUI8(0); bw.writeUI8(255); bw.writeUI8(255); // 100%: blue
    } else {
      bw.writeUI8(0x00); // Solid fill
      bw.writeUI8(16); bw.writeUI8(185); bw.writeUI8(129); bw.writeUI8(255); // #10b981
    }
    bw.writeUI8(0); // 0 line styles
    bw.writeUBits(1, 4); // numFillBits = 1
    bw.writeUBits(0, 4); // numLineBits = 0
    // StyleChangeRecord: MoveTo(0,0) + FillStyle1 = 1
    bw.writeUBits(0, 1); // non-edge
    bw.writeUBits(0x05, 5); // stateMoveTo (0x01) | stateFillStyle1 (0x04)
    bw.writeUBits(1, 5); // moveBits = 1
    bw.writeSBits(0, 1);
    bw.writeSBits(0, 1);
    bw.writeUBits(1, 1); // fill1 = 1
    // 4 straight edges closing 800x400 twips rectangle
    const writeStraight = (dx: number, dy: number) => {
      bw.writeUBits(1, 1); // edge
      bw.writeUBits(1, 1); // straight
      bw.writeUBits(12 - 2, 4); // nbits = 12
      bw.writeUBits(1, 1); // general line
      bw.writeSBits(dx, 12);
      bw.writeSBits(dy, 12);
    };
    writeStraight(800, 0);
    writeStraight(0, 400);
    writeStraight(-800, 0);
    writeStraight(0, -400);
    // EndShapeRecord
    bw.writeUBits(0, 1);
    bw.writeUBits(0, 5);
    bw.syncBits();
    return new Uint8Array(bw.bytes);
  };

  const pushTag = (out: number[], code: number, payload: Uint8Array) => {
    if (payload.length < 63) {
      const hdr = ((code & 0x3ff) << 6) | payload.length;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
    } else {
      const hdr = ((code & 0x3ff) << 6) | 0x3f;
      out.push(hdr & 0xff, (hdr >>> 8) & 0xff);
      out.push(payload.length & 0xff, (payload.length >>> 8) & 0xff, (payload.length >>> 16) & 0xff, (payload.length >>> 24) & 0xff);
    }
    for (let i = 0; i < payload.length; i++) out.push(payload[i]);
  };

  // Tag 77 XMP/RDF Metadata XML
  const xmpXml = `<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">Solar System &amp; Orbit Lab</rdf:li></rdf:Alt></dc:title>
      <dc:creator><rdf:Seq><rdf:li>St Joseph&apos;s Archive</rdf:li></rdf:Seq></dc:creator>
      <dc:description>Interactive planetary motion.</dc:description>
    </rdf:Description>
  </rdf:RDF>\0`;

  // PlaceObject2 (Tag 26): place ONLY shape #1 at depth 1 (leave shape #2 unused!)
  const place1 = new Uint8Array([
    0x02,       // HasCharacter
    0x01, 0x00, // Depth = 1
    0x01, 0x00, // CharId = 1
  ]);
  // Minimal DoAction (Tag 12): ActionStop (0x07) + End (0x00) so AVM1 VM path stays active
  const stopAction = new Uint8Array([0x07, 0x00]);

  const tagBytes: number[] = [];
  pushTag(tagBytes, 77, new Uint8Array(Buffer.from(xmpXml, 'utf8')));
  pushTag(tagBytes, 32, buildDefineShape3(1, true));  // Gradient shape (placed)
  pushTag(tagBytes, 32, buildDefineShape3(2, false)); // Solid shape (unused at boot)
  pushTag(tagBytes, 26, place1);
  pushTag(tagBytes, 12, stopAction);
  pushTag(tagBytes, 1, new Uint8Array(0));
  pushTag(tagBytes, 0, new Uint8Array(0));

  const body = new Uint8Array([0x00, 0x00, 24, 1, 0, ...tagBytes]);
  const total = 8 + body.length;
  const swf = new Uint8Array(total);
  swf[0] = 0x46; swf[1] = 0x57; swf[2] = 0x53; swf[3] = 8;
  swf[4] = total & 0xff; swf[5] = (total >>> 8) & 0xff; swf[6] = (total >>> 16) & 0xff; swf[7] = (total >>> 24) & 0xff;
  swf.set(body, 8);

  const parsed = await transpileSwfToAst(swf, 'solar-test', {
    lazyShapes: true,
    compressVmPayload: true,
  });
  assert.equal(parsed.success, true, 'Tag 77 + Lazy + Gzip SWF transpile must succeed');
  assert.equal(parsed.metadata?.xmpMetadata?.title, 'Solar System & Orbit Lab', 'Must extract & unescape dc:title from Tag 77');
  assert.equal(parsed.metadata?.xmpMetadata?.creator, "St Joseph's Archive", 'Must extract dc:creator from Tag 77');
  assert.equal(parsed.metadata?.xmpMetadata?.description, 'Interactive planetary motion.', 'Must extract dc:description from Tag 77');
  assert.ok(parsed.astSource.includes(':title "Solar System & Orbit Lab"'), 'AST :title must reflect Tag 77 title');
  assert.equal(parsed.metadata?.lazyShapeCount, 2, 'Both shapes must be deferred into prog.rsh');
  assert.equal(parsed.metadata?.vmCompressed, true, 'Metadata must flag vmCompressed=true');

  const vmPayload = extractSwfVmB64(parsed.astSource);
  assert.ok(vmPayload.startsWith('gz:'), `Expected gz: prefix on compressed (:swf-vm), got ${vmPayload.slice(0, 12)}`);

  // Verify browser Web DecompressionStream('gzip') async decode inside sandbox
  const { win, doc, ctx } = loadRuntimeSandbox();
  loadAvm1RuntimeIntoSandbox(ctx, true);
  const decodedAsync = await win.__AST_SWF_SHARED__.decodeSwfVmProgramAsync(vmPayload);
  assert.ok(decodedAsync && decodedAsync.rsh && decodedAsync.rsh[1] && decodedAsync.rsh[2], 'Async DecompressionStream decode must recover prog.rsh[1..2]');
  assert.equal(Object.keys(decodedAsync.sh || {}).length, 0, 'prog.sh must start empty when all shapes are lazy');

  // Mount in AVM1Runtime and verify lazy decoding + dynamic <defs> linearGradient injection
  const stageSvg1 = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container1 = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg1.appendChild(container1);
  const avm1 = new win.ASTAVM1Runtime(JSON.parse(JSON.stringify(decodedAsync)), { doc, stageSvg: stageSvg1, container: container1 });
  avm1.mount(container1, stageSvg1);

  // Fast bbox query for unused shape #2 must NOT trigger lazy decode!
  const unusedBb = avm1._getShapeBBoxFast(2);
  assert.deepEqual(unusedBb, [0, 0, 40, 20], 'Fast bbox query on undecoded prog.rsh[2] must return exact bounds');
  assert.equal(avm1._lazyDecodedShapeCount, 1, 'Only placed shape #1 should be lazily decoded at mount');
  assert.ok(avm1.program.rsh[2] && !avm1.program.rsh[1], 'Shape #1 must migrate from rsh->sh while unused shape #2 stays lazy');
  const avm1Grads = stageSvg1.querySelectorAll('linearGradient');
  assert.equal(avm1Grads.length, 1, 'Lazy-decoded gradient shape must dynamically append <linearGradient> into <defs> (AVM1)');
  assert.ok(avm1Grads[0].getAttribute('id')?.startsWith('swf-lg-'), 'Lazy gradient id must use swf-lg- namespace');
  avm1.destroy();

  // Mount same lazy program in AVM2Runtime and verify lazy shape + gradient injection parity
  const stageSvg2 = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const container2 = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg2.appendChild(container2);
  const avm2Prog = JSON.parse(JSON.stringify(decodedAsync));
  avm2Prog.as3 = 1;
  const avm2 = new win.ASTAVM2Runtime(avm2Prog, { doc, stageSvg: stageSvg2, container: container2 });
  avm2.mount(container2, stageSvg2);

  assert.equal(avm2._lazyDecodedShapeCount, 1, 'AVM2 must lazily decode ONLY placed shape #1');
  assert.ok(avm2.program.rsh[2] && !avm2.program.rsh[1], 'AVM2 must leave unused shape #2 untouched in prog.rsh');
  const avm2Grads = stageSvg2.querySelectorAll('linearGradient');
  assert.equal(avm2Grads.length, 1, 'Lazy-decoded gradient shape must dynamically append <linearGradient> into <defs> (AVM2)');
  const avm2Paths = stageSvg2.querySelectorAll('path');
  assert.ok(avm2Paths.length >= 1 && avm2Paths[0].getAttribute('fill')?.startsWith('url(#swf-lg-'), 'AVM2 rendered path must bind lazy gradient fill');
  avm2.destroy();

  console.log('  PASS: Tag 77 XMP metadata, native gz: roundtrip, and AVM1/AVM2 lazy prog.rsh decoding verified');
}

/**
 * Test 8: AVM2 & AVM1 runtime audit regressions —
 * (a) dual-runtime DOM isolation (scoped clipPath/filter/mask IDs, no cross-instance def wipe),
 * (b) reset() + destroy() cleanup (dangling defs, _timelineByDepth, AVM1 watchdog state),
 * (c) stepOneSwfFrame() determinism & no clock/tick drift on thrown stepFrame(),
 * (d) headless Node require() compatibility, skewed matrix placement, transformed-container drag,
 *     color/morph interpolation guards, distillation sanitization, and nearest-rank p95FrameMs.
 */
async function test8_RuntimeAuditRegressions() {
  console.log('--- Test 8: AVM2/AVM1 Dual-Runtime Isolation, Cleanup, Transforms, Drag & Watchdog ---');

  // (d) Headless Node require() compatibility for both runtimes
  const cjsRequire = createRequire(import.meta.url);
  const reqAvm2 = cjsRequire(path.resolve(process.cwd(), 'static/player/ast-avm2-vm.js'));
  const reqAvm1 = cjsRequire(path.resolve(process.cwd(), 'static/player/ast-avm1-vm.js'));
  assert.equal(typeof reqAvm2.ASTAVM2Runtime, 'function', 'Node require(ast-avm2-vm.js) must export ASTAVM2Runtime');
  assert.equal(typeof reqAvm1.ASTAVM1Runtime, 'function', 'Node require(ast-avm1-vm.js) must export ASTAVM1Runtime');

  const { win, doc } = loadRuntimeSandbox();
  const { ASTAVM2Runtime } = win;
  const { AS3Sprite, AS3TextField } = win.__AST_AVM2__;
  const { ASTAVM1Runtime } = reqAvm1;

  // (a) Dual AVM2 runtime mounting in one shared SVG DOM
  const sharedSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const hostA = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  const hostB = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  sharedSvg.appendChild(hostA);
  sharedSvg.appendChild(hostB);

  const progWithSkewAndMask = {
    v: 2, swfVer: 10, w: 400, h: 300, fps: 24, bg: '#0f172a', fc: 2, as3: 1, l: [],
    sh: {
      1: { bb: [0, 0, 60, 40], p: [['M 0 0 L 60 0 L 60 40 L 0 40 Z', '#38bdf8', 'none', 0]] },
      2: { bb: [0, 0, 100, 100], p: [['M 0 0 L 100 0 L 100 100 L 0 100 Z', '#ffffff', 'none', 0]] },
    },
    fr: [
      [
        { d: 1, c: 2, cd: 3, m: [1, 0, 0, 1, 0, 0] },
        { d: 2, c: 1, n: 'skewBox', m: [1, 0.5, 0.25, 1.5, 30, 40], fl: [{ t: 'bl', bx: 4, by: 4 }] },
      ],
      [
        { d: 2, c: 1, n: 'skewBox', m: [1, 0.5, 0.25, 1.5, 30, 40] },
      ],
    ],
    abc: [],
  };

  const rtA = new ASTAVM2Runtime(JSON.parse(JSON.stringify(progWithSkewAndMask)), { doc, stageSvg: sharedSvg, container: hostA });
  const rtB = new ASTAVM2Runtime(JSON.parse(JSON.stringify(progWithSkewAndMask)), { doc, stageSvg: sharedSvg, container: hostB });
  rtA.mount(hostA, sharedSvg);
  rtB.mount(hostB, sharedSvg);

  assert.notEqual(rtA._stageClipId, rtB._stageClipId, 'Dual AVM2 instances must have distinct stage clipPath IDs');
  const defs = sharedSvg.querySelector('defs');
  const clipIds = defs.children.filter((n: any) => n.tagName === 'clipPath').map((n: any) => n.getAttribute('id'));
  assert.ok(clipIds.includes(rtA._stageClipId) && clipIds.includes(rtB._stageClipId), 'Both scoped stage clipPaths must coexist in shared <defs>');

  const urlA1 = rtA._resolveFilterUrl([{ t: 'bl', bx: 6, by: 6 }], null);
  const urlB1 = rtB._resolveFilterUrl([{ t: 'bl', bx: 6, by: 6 }], null);
  assert.ok(urlA1 && urlB1 && urlA1 !== urlB1, 'Dual AVM2 filter URLs must be instance-scoped');

  // Verify full 2D affine matrix (including skew m[1], m[2]) is preserved via transform.matrix setter
  const skewChild = rtA.rootDoc.skewBox;
  assert.ok(skewChild, 'Timeline child skewBox must be created');
  const rawMat = skewChild._matrix;
  assert.ok(rawMat, 'Timeline placement must delegate to transform.matrix (populating _matrix)');
  assert.equal(rawMat.a, 1);
  assert.equal(rawMat.b, 0.5, 'Timeline placement must preserve matrix b (skew/rotation)');
  assert.equal(rawMat.c, 0.25, 'Timeline placement must preserve matrix c (skew/rotation)');
  assert.equal(rawMat.d, 1.5);
  assert.equal(rawMat.tx, 30);
  assert.equal(rawMat.ty, 40);
  assert.ok(Math.abs(skewChild.rotation - (Math.atan2(0.5, 1) * 180 / Math.PI)) < 1e-6, 'Timeline placement must decompose rotation instead of dropping m[1]');

  // Verify morph color & path interpolation edge cases
  assert.equal(rtA._interpolateHexColor('#000', '#fff', 0.5), '#808080', 'Short hex #rgb must interpolate cleanly');
  assert.equal(rtA._interpolateHexColor('red', 'blue', 0.5), '#800080', 'Named CSS colors must interpolate cleanly');
  assert.equal(rtA._interpolateHexColor('rgba(0,0,0,0)', 'rgba(255,0,0,1)', 0.5), 'rgba(128,0,0,0.5)', 'rgba colors must interpolate alpha');
  assert.equal(rtA._interpolateHexColor('#ff0000', '#0000ff', Number.NaN), '#ff0000', 'NaN ratio must clamp safely to 0');
  assert.equal(rtA._interpolateMorphPath('M0,0L10,20', 'M10,10L30,40', 0.5), 'M 5 5 L 20 30', 'Compact SVG paths must interpolate cleanly');
  assert.equal(rtA._interpolateMorphPath('M 0 0 L 10 10', 'M 0 0 Q 5 5 10 10', 0.25), 'M 0 0 L 10 10', 'Mismatched morph paths must fall back deterministically');

  // Verify transformed-container dragging converts stage coords into parent-local coords
  const parentBox = new AS3Sprite(rtA);
  parentBox.x = 100;
  parentBox.y = 50;
  parentBox.scaleX = 2;
  parentBox.scaleY = 2;
  const draggedChild = new AS3Sprite(rtA);
  parentBox.addChild(draggedChild);
  rtA.rootDoc.addChild(parentBox);
  rtA._dragTarget = draggedChild;
  rtA.handleUniversalMediaInput({ kind: 'pointer-move', stageX: 140, stageY: 110 });
  assert.ok(Math.abs(draggedChild.x - 20) < 1e-6 && Math.abs(draggedChild.y - 30) < 1e-6, `Drag inside scaled/translated parent must map to local (20,30), got (${draggedChild.x},${draggedChild.y})`);
  rtA._dragTarget = null;

  // Verify AS3TextField focus works regardless of _type vs type
  const inputTf = new AS3TextField(rtA, { x: 0, y: 0, w: 120, h: 30, t: 'A', ed: 1 });
  rtA.stage.focus = inputTf;
  rtA.handleUniversalMediaInput({ kind: 'key-down', key: 'B', keyCode: 66 });
  assert.equal(inputTf.text, 'AB', 'Focused input AS3TextField must receive typed characters');

  // Verify quality boundary & reset() cleanup on rtA without harming rtB
  rtA.setQuality('LOW');
  assert.equal(rtA._resolveFilterUrl([{ t: 'bl', bx: 6, by: 6 }], null), null, 'LOW quality must disable blur filters');
  rtA.setQuality('HIGH');
  const prevRootDocA = rtA.rootDoc;
  rtA.reset();
  assert.equal(prevRootDocA._timelineByDepth.size, 0, 'AVM2 reset() must clear _timelineByDepth on previous rootDoc');
  const urlA2 = rtA._resolveFilterUrl([{ t: 'bl', bx: 6, by: 6 }], null);
  assert.ok(urlA2 && urlA2 !== urlA1, 'AVM2 filter URL after reset() must point to a fresh mounted <filter>');
  const filterIdA2 = urlA2.slice(5, -1);
  assert.ok(defs.children.some((n: any) => n.getAttribute('id') === filterIdA2), 'Filter URL returned after reset() must exist in <defs>');
  const filterIdB1 = urlB1.slice(5, -1);
  assert.ok(defs.children.some((n: any) => n.getAttribute('id') === filterIdB1), 'Resetting rtA must NOT remove sibling rtB defs');

  // Verify AVM2 distillation sanitization & NaN-bounds safety
  const badBtn = new AS3Sprite(rtA);
  badBtn.name = 'nanBtn';
  badBtn.buttonMode = true;
  badBtn.getBounds = () => ({ x: Number.NaN, y: Number.NaN, width: Number.NaN, height: Number.NaN });
  rtA.rootDoc.addChild(badBtn);
  const snapA = rtA.captureDistillationSnapshot();
  assert.ok(!snapA.svgMarkup.includes('data-as3-name='), 'Distilled AVM2 SVG must strip transient data-* debug attributes');
  const btnRec = snapA.observedButtons.find((b: any) => b.name === 'nanBtn');
  assert.ok(btnRec && Number.isFinite(btnRec.x) && Number.isFinite(btnRec.width), 'Distilled AVM2 buttons must guard NaN getBounds()');

  // Verify nearest-rank p95FrameMs & deduplicated normalized _rtErrors on AVM2
  rtA._rtFrameMsBuf.fill(0);
  for (let i = 0; i < 20; i++) rtA._rtFrameMsBuf[i] = i + 1;
  rtA._rtFrameBufCount = 20;
  rtA._recordRtError(new Error('  line1\n   line2  '));
  rtA._recordRtError(new Error('line1 line2'));
  const repA = rtA.getRuntimeHealthReport();
  assert.equal(repA.p95FrameMs, 19, 'Nearest-rank p95 of [1..20] must be 19 (not off-by-one 20)');
  assert.equal(repA.runtimeErrors.length, 1, 'Duplicate whitespace-variant errors must deduplicate');

  rtA.destroy();
  assert.equal(defs.children.filter((n: any) => n.getAttribute('data-swf-vm-owner') === rtA._defOwnerAttr).length, 0, 'destroy() must remove all owned defs');
  assert.ok(defs.children.some((n: any) => n.getAttribute('id') === rtB._stageClipId), 'Destroying rtA must preserve rtB defs');
  rtB.destroy();
  assert.equal(defs.children.length, 0, 'Destroying both runtimes must leave zero owned defs');

  // (b, c) AVM1 step/stepOneSwfFrame throw isolation, reset() watchdog cleanup & deterministic distillation
  const avm1Svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const avm1Host = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  avm1Svg.appendChild(avm1Host);
  const avm1Prog = { v: 2, swfVer: 6, w: 320, h: 240, fps: 20, bg: '#111827', fc: 1, sh: {}, sp: {}, bt: {}, et: {}, fr: [[]], ac: [[]] };
  const avm1 = new ASTAVM1Runtime(avm1Prog, { doc, stageSvg: avm1Svg, container: avm1Host });
  avm1.mount(avm1Host, avm1Svg);

  // Deterministic stepOneSwfFrame()
  avm1.stepOneSwfFrame();
  assert.equal(avm1._tickCount, 1);
  const elapsedAfter1 = avm1._elapsedMs;
  assert.ok(Math.abs(elapsedAfter1 - 50) < 1e-6);

  // If rootClip.stepFrame() throws, _tickCount and _elapsedMs must NOT advance, and latched keys clear
  const origStepFrame = avm1.rootClip.stepFrame.bind(avm1.rootClip);
  avm1._latchedKeysDown.add(32);
  avm1.rootClip.stepFrame = () => { throw new Error('boom\n  step'); };
  let threw = false;
  try { avm1.stepOneSwfFrame(); } catch (_) { threw = true; }
  assert.equal(threw, true, 'stepOneSwfFrame must propagate unexpected stepFrame throw');
  assert.equal(avm1._tickCount, 1, 'Failed stepOneSwfFrame must not increment _tickCount');
  assert.equal(avm1._elapsedMs, elapsedAfter1, 'Failed stepOneSwfFrame must not advance _elapsedMs');
  assert.equal(avm1._latchedKeysDown.size, 0, 'Latched keys must clear even when stepFrame throws');

  // step() catches throws without advancing _tickCount/_elapsedMs and deduplicates error string
  avm1.step(0.05);
  avm1.step(0.05);
  assert.equal(avm1._tickCount, 1, 'Failed step() must not increment _tickCount');
  assert.equal(avm1._elapsedMs, elapsedAfter1, 'Failed step() must not advance _elapsedMs');
  assert.equal(avm1._rtErrors.size, 1, 'Repeated identical step errors must deduplicate');

  // Nearest-rank p95 on AVM1
  avm1._rtFrameMsBuf.fill(0);
  for (let i = 0; i < 20; i++) avm1._rtFrameMsBuf[i] = i + 1;
  avm1._rtFrameBufCount = 20;
  assert.equal(avm1.getRuntimeHealthReport().p95FrameMs, 19, 'AVM1 nearest-rank p95 of [1..20] must be 19');

  // Restore & verify reset() clears all watchdog / timing buffers
  avm1.rootClip.stepFrame = origStepFrame;
  avm1._rtLastSvgNodes = 99;
  avm1._rtPeakSvgNodes = 123;
  avm1.reset();
  assert.equal(avm1._rtErrors.size, 0, 'AVM1 reset() must clear _rtErrors');
  assert.equal(avm1._rtLastSvgNodes, 0, 'AVM1 reset() must clear _rtLastSvgNodes');
  assert.equal(avm1._rtPeakSvgNodes, 0, 'AVM1 reset() must clear _rtPeakSvgNodes');
  assert.equal(avm1._rtFrameBufIdx, 0, 'AVM1 reset() must clear _rtFrameBufIdx');
  assert.equal(avm1._rtFrameBufCount, 0, 'AVM1 reset() must clear _rtFrameBufCount');

  // Verify AVM1 distillation guards missing _resolveShapeUseTarget and sorts observedVars deterministically
  avm1.rootClip._vars.zeta = 1;
  avm1.rootClip._vars.alpha = 2;
  const savedResolver = avm1._resolveShapeUseTarget;
  avm1._resolveShapeUseTarget = undefined;
  const snap1 = avm1.captureDistillationSnapshot();
  avm1._resolveShapeUseTarget = savedResolver;
  assert.deepEqual(Object.keys(snap1.observedVars), ['alpha', 'zeta'], 'AVM1 observedVars keys must be deterministically sorted');

  avm1.destroy();
  console.log('  PASS: Dual-runtime isolation, reset/destroy cleanup, transforms, drag, distillation & p95 verified');
}

async function main() {
  await test1_As3LabEndToEnd();
  await test2_SharedEventDispatcherBubbling();
  await test3_UniversalGestureBusIndependence();
  await test4_InstructionBudgetSafety();
  await test5_NestedSwfUnwrapperAndLoaderLoadBytes();
  await test6_ClassCoercionPackagesForwardSuperAndTag88();
  await test7_XmpMetadataGzipAndLazyShapes();
  await test8_RuntimeAuditRegressions();
  console.log('\nALL 8 AVM2 / AS3 PARITY & RUNTIME AUDIT REGRESSION TESTS PASSED!');
}

main().catch((err) => {
  console.error('AVM2 PARITY TEST FAILED:', err);
  process.exit(1);
});
