/**
 * Verification Suite: Shared Pure-SVG Filters & Color FX (`color-fx` + `ASTFilterHelper`)
 * & Pure-SVG Auto-Wrapping, RTL/BiDi & Editable Text (`text-box` + `ASTTextBoxHelper`)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');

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

function createMockDom() {
  const makeEl = (tag: string): any => {
    const attrs = new Map<string, string>();
    let _textContent = '';
    const el: any = {
      tagName: tag,
      nodeName: tag,
      children: [] as any[],
      parentNode: null,
      ownerDocument: null,
      ownerSVGElement: null,
      style: {} as Record<string, string>,
      get id() { return attrs.get('id') || ''; },
      set id(v: string) { attrs.set('id', String(v)); },
      get textContent() {
        if (el.children.length > 0) return el.children.map((c: any) => c.textContent).join('');
        return _textContent;
      },
      set textContent(v: string) {
        el.children = [];
        _textContent = String(v);
      },
      setAttribute(k: string, v: string) { attrs.set(k, String(v)); },
      getAttribute(k: string) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k: string) { return attrs.has(k); },
      removeAttribute(k: string) { attrs.delete(k); },
      appendChild(child: any) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = el;
        child.ownerSVGElement = el.tagName === 'svg' ? el : el.ownerSVGElement;
        el.children.push(child);
        return child;
      },
      insertBefore(child: any, ref: any) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = el;
        child.ownerSVGElement = el.tagName === 'svg' ? el : el.ownerSVGElement;
        const idx = ref ? el.children.indexOf(ref) : -1;
        if (idx >= 0) el.children.splice(idx, 0, child);
        else el.children.unshift(child);
        return child;
      },
      removeChild(child: any) {
        const idx = el.children.indexOf(child);
        if (idx >= 0) el.children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      get firstChild() { return el.children[0] || null; },
      closest(sel: string) {
        let cur: any = el;
        while (cur) {
          if (String(cur.tagName || '').toLowerCase() === sel.toLowerCase()) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelector(sel: string): any {
        if (sel.startsWith('#')) {
          const targetId = sel.slice(1);
          const walk = (n: any): any => {
            if (n.id === targetId) return n;
            for (const c of n.children || []) {
              const found = walk(c);
              if (found) return found;
            }
            return null;
          };
          return walk(el);
        }
        const tagLower = sel.toLowerCase();
        const walkTag = (n: any): any => {
          if (String(n.tagName || '').toLowerCase() === tagLower) return n;
          for (const c of n.children || []) {
            const found = walkTag(c);
            if (found) return found;
          }
          return null;
        };
        return walkTag(el);
      },
      querySelectorAll(sel: string): any[] {
        const out: any[] = [];
        const walk = (n: any) => {
          if (sel.startsWith('#') ? n.id === sel.slice(1) : String(n.tagName || '').toLowerCase() === sel.toLowerCase()) {
            out.push(n);
          }
          for (const c of n.children || []) walk(c);
        };
        walk(el);
        return out;
      }
    };
    return el;
  };

  const doc: any = {
    createElementNS(_ns: string, tag: string) {
      const el = makeEl(tag);
      el.ownerDocument = doc;
      return el;
    },
    getElementById(id: string) {
      return svg.querySelector('#' + id);
    }
  };
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'stage-svg';
  return { doc, svg };
}

function loadRuntime() {
  const { doc, svg } = createMockDom();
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
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout,
    clearTimeout,
    performance: { now: () => Date.now() },
    document: doc,
    window: null,
    globalThis: null,
    navigator: { userAgent: 'node-test' },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const files = [
    'ast-render-boundary.js',
    'site-gestures-profile.js',
    'site-gestures-hud.js',
    'site-gestures-actions.js',
    'site-gestures-compound.js',
    'site-gestures-drag.js',
    'site-gestures-keyboard.js',
    'site-gestures-input.js',
    'site-gestures.js',
    'ast-swf-shared.js',
    'ast-avm2-core.js',
    'ast-avm2-types.js',
    'ast-avm2-data.js',
    'ast-avm2-display.js',
    'ast-avm2-bitmapdata.js',
    'ast-avm2-builtins.js',
    'ast-avm2-exec.js',
    'ast-avm2-vm.js',
  ];
  for (const f of files) {
    const code = fs.readFileSync(path.join(PLAYER_DIR, f), 'utf8');
    vm.runInContext(code, sandbox, { filename: f });
  }
  return { sandbox, doc, svg };
}

console.log('=============================================================');
console.log('🎨 Shared Pure-SVG Color FX & Auto-Wrap / RTL Text-Box Suite');
console.log('=============================================================');

const { sandbox, doc, svg } = loadRuntime();
const Boundary = sandbox.ASTSharedRenderBoundary;
const FilterHelper = sandbox.ASTFilterHelper;
const TextBoxHelper = sandbox.ASTTextBoxHelper;
const GesturesProfile = sandbox.ASTGesturesProfile;

console.log('\n1. Testing Shared ASTFilterHelper & commitBindingValue(fx):');

test('ASTFilterHelper exports presets and generates cached pure-SVG <filter> nodes', () => {
  assert.ok(FilterHelper && typeof FilterHelper.resolveSvgFilterUrl === 'function');
  const gNode = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  gNode.id = 'test-cell';
  svg.appendChild(gNode);

  const url1 = FilterHelper.applyNodeColorFx(gNode, 'fluorescence');
  assert.ok(url1 && url1.startsWith('url(#ast-fx-'), `Expected url(#ast-fx-*), got ${url1}`);
  assert.equal(gNode.getAttribute('filter'), url1);

  const defs = svg.querySelector('#ast-master-defs');
  assert.ok(defs, 'Master <defs> should be created automatically');
  const filterCountAfterFirst = defs.children.filter((c: any) => c.tagName === 'filter').length;

  // Applying same spec to another node reuses cached <filter> without duplicating DOM nodes
  const gNode2 = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  gNode2.id = 'test-cell-2';
  svg.appendChild(gNode2);
  const url2 = FilterHelper.applyNodeColorFx(gNode2, 'fluorescence');
  assert.equal(url2, url1);
  assert.equal(defs.children.filter((c: any) => c.tagName === 'filter').length, filterCountAfterFirst);

  // Clearing with 'none' removes filter attribute
  Boundary.commitBindingValue(gNode, 'fx', 'none');
  assert.equal(gNode.getAttribute('filter'), null);
});

test('Parameterized glow/blur/shadow & LOW quality bypass work cleanly', () => {
  const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const glowUrl = FilterHelper.resolveSvgFilterUrl(doc, defs, 'glow:#38bdf8:6:0.8');
  assert.ok(glowUrl && glowUrl.startsWith('url(#ast-fx-'));
  const fl = defs.children[0];
  assert.equal(fl.children[0].tagName, 'feDropShadow');
  assert.equal(fl.children[0].getAttribute('flood-color'), '#38bdf8');

  // LOW quality bypasses expensive blur/glow filters while keeping ColorTransform tints
  const lowBlur = FilterHelper.resolveSvgFilterUrl(doc, defs, 'blur:4', null, { quality: 'LOW' });
  assert.equal(lowBlur, null);
  const lowTint = FilterHelper.resolveSvgFilterUrl(doc, defs, 'bright', null, { quality: 'LOW' });
  assert.ok(lowTint && lowTint.startsWith('url(#ast-fx-'));
});

test('AVM2Runtime._resolveFilterUrl delegates to shared ASTFilterHelper with parity', () => {
  const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
  let delegateHits = 0;
  const origResolve = FilterHelper.resolveSvgFilterUrl;
  FilterHelper.resolveSvgFilterUrl = function (...args: any[]) {
    delegateHits++;
    return origResolve.apply(this, args);
  };
  try {
    const avm2 = new sandbox.ASTAVM2Runtime();
    avm2._doc = doc;
    avm2._defsEl = defs;
    avm2._quality = 'HIGH';

    const urlA = avm2._resolveFilterUrl([{ t: 'gl', color: 0x22d3ee, blurX: 4, blurY: 4, alpha: 0.7 }], null);
    const urlB = avm2._resolveFilterUrl([{ t: 'gl', color: 0x22d3ee, blurX: 4, blurY: 4, alpha: 0.7 }], null);
    assert.ok(urlA && urlA.startsWith('url(#as3-fx-'));
    assert.equal(urlA, urlB, 'Cached AVM2 filter should return identical URL');
    assert.equal(defs.children.length, 1);
    assert.equal(defs.children[0].getAttribute('data-swf-vm-def'), '1');
    assert.equal(delegateHits, 2, 'AVM2 must delegate to shared ASTFilterHelper.resolveSvgFilterUrl');

    avm2._quality = 'LOW';
    const lowUrl = avm2._resolveFilterUrl([{ t: 'bl', blurX: 6, blurY: 6 }], null);
    assert.equal(lowUrl, null);
  } finally {
    FilterHelper.resolveSvgFilterUrl = origResolve;
  }
});

console.log('\n2. Testing Shared ASTTextBoxHelper (Auto-Wrap + RTL/BiDi + AVM2 Parity):');

test('hasRtlChars detects Arabic & Hebrew scripts and ignores Latin text', () => {
  assert.equal(TextBoxHelper.hasRtlChars('مرحبا بالعالم'), true);
  assert.equal(TextBoxHelper.hasRtlChars('שלום עולם'), true);
  assert.equal(TextBoxHelper.hasRtlChars('¡Buenos días! Bonjour !'), false);
});

test('wrapTextLines wraps paragraphs, breaks overly long tokens, and truncates with ellipsis', () => {
  const wrapped = Array.from(TextBoxHelper.wrapTextLines('To provide lodging or sufficient space for guests', 18));
  assert.ok(wrapped.length >= 3, `Expected >= 3 lines, got ${wrapped.length}`);
  assert.ok(wrapped.every((l: any) => String(l).length <= 18));

  const clipped = Array.from(TextBoxHelper.wrapTextLines('One two three four five six seven eight nine ten', 12, 2));
  assert.equal(clipped.length, 2);
  assert.ok(String(clipped[1]).endsWith('…'));

  const longWord = Array.from(TextBoxHelper.wrapTextLines('Supercalifragilistic', 8));
  assert.deepEqual(longWord, ['Supercal', 'ifragili', 'stic']);
});

test('commitBindingValue auto-wraps <text data-wrap-width> into pure <tspan> and sets RTL', () => {
  const txt = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
  txt.setAttribute('x', '14');
  txt.setAttribute('font-size', '12');
  txt.setAttribute('data-wrap-width', '140');
  txt.setAttribute('data-line-height', '16');
  txt.setAttribute('data-max-lines', '2');

  Boundary.commitBindingValue(txt, 'textContent', 'A very long KS3 curriculum definition that should wrap cleanly across two lines without clipping');
  assert.equal(txt.children.length, 2, 'Should render exactly 2 <tspan> children');
  assert.equal(txt.children[0].tagName, 'tspan');
  assert.equal(txt.children[0].getAttribute('x'), '14');
  assert.equal(txt.children[0].getAttribute('dy'), '0');
  assert.equal(txt.children[1].getAttribute('dy'), '16');
  assert.ok(txt.children[1].textContent.endsWith('…'));
  assert.equal(txt.getAttribute('direction'), null);

  // Switch to Arabic RTL text -> sets direction="rtl" & unicode-bidi="plaintext"
  Boundary.commitBindingValue(txt, 'textContent', 'مرحبا بكم في مختبر اللغات');
  assert.equal(txt.getAttribute('direction'), 'rtl');
  assert.equal(txt.getAttribute('unicode-bidi'), 'plaintext');

  // Switch back to Latin text -> clears direction & unicode-bidi
  Boundary.commitBindingValue(txt, 'textContent', 'Hello');
  assert.equal(txt.getAttribute('direction'), null);
  assert.equal(txt.getAttribute('unicode-bidi'), null);
});

test('AVM2 AS3TextField uses shared ASTTextBoxHelper for wrapping & RTL', () => {
  let wrapHits = 0;
  const origWrap = TextBoxHelper.wrapTextLines;
  TextBoxHelper.wrapTextLines = function (...args: any[]) {
    wrapHits++;
    return origWrap.apply(this, args);
  };
  try {
    const avm2 = new sandbox.ASTAVM2Runtime();
    avm2._doc = doc;
    const tf = new sandbox.__AST_AVM2__.AS3TextField(avm2);
    tf._width = 120;
    tf._height = 60;
    tf._wordWrap = true;
    tf._fontSize = 14;
    tf.text = 'مرحبا بالعالم الجميل جدا هنا';
    tf._ensureSvg(doc);
    tf._syncSvg(doc);
    assert.equal(wrapHits, 1, 'AS3TextField must delegate wrapping to shared ASTTextBoxHelper');
    assert.equal(tf._textEl.getAttribute('direction'), 'rtl');
    assert.equal(tf._textEl.getAttribute('unicode-bidi'), 'plaintext');
    assert.ok(tf._textEl.children.length >= 2, 'Wrapped AS3TextField should emit multiple <tspan> lines');
  } finally {
    TextBoxHelper.wrapTextLines = origWrap;
  }
});

console.log('\n3. Testing Declarative Skills (color-fx & text-box) & Policy Gating:');

function makeGestureSubsystem(engine: any, policy: any = null) {
  const sub = Object.create(sandbox.ASTDirectGestureSubsystem.prototype);
  sub.engine = engine;
  sub.stageSvg = svg;
  sub.gesturePolicy = policy;
  sub.sonificationEnabled = false;
  sub.playerProfile = GesturesProfile.createDefaultProfile();
  sub._isControlEnabled = () => true;
  sub._playNamedTone = () => {};
  sub.playAudioTone = () => {};
  sub._handleCheckpointModalKeys = () => false;
  sub._getSceneGestureCache = () => ({ keys: [], sequences: [], chords: [] });
  return sub;
}

test('color-fx skill expands and fx-cycle / fx-clear remain accessible under readOnly policy', () => {
  const engine: any = {
    vars: { fxMode: 'none' },
    progress: 0,
    scene: {
      id: 'fx-test',
      skills: [{ id: 'color-fx', params: { target: '#fx-stage', fxVar: 'fxMode', presets: 'none,infrared,ultraviolet' } }],
      vars: [],
      bindings: [],
      gestures: []
    },
    setVar(k: string, v: any) { this.vars[k] = v; },
    updateComputedVars() {},
    applyBindings() {}
  };
  const gestures = makeGestureSubsystem(engine, { readOnly: true });
  GesturesProfile.expandSceneSkills(engine.scene, gestures.playerProfile.skills);
  const expanded = gestures._resolveSkillGestures(engine.scene);
  assert.ok(expanded.some((g: any) => g.action === 'fx-cycle'));
  assert.ok(expanded.some((g: any) => g.action === 'fx-clear'));

  // Enforce readOnly policy — optical filters must stay usable for accessibility
  const cycleGesture = expanded.find((g: any) => g.action === 'fx-cycle' && g.type === 'clickable');
  assert.equal(gestures._checkGesturePolicyGate(cycleGesture, 'press'), true);
  gestures._applyGesturePress(cycleGesture, null, engine.scene, null);
  assert.equal(engine.vars.fxMode, 'infrared');
  gestures._applyGesturePress(cycleGesture, null, engine.scene, null);
  assert.equal(engine.vars.fxMode, 'ultraviolet');
  gestures._applyGesturePress(cycleGesture, null, engine.scene, null);
  assert.equal(engine.vars.fxMode, 'none');
});

test('text-box skill supports focus, typing, upper, maxChars, Backspace, Enter/Escape blur & readOnly block', () => {
  const engine: any = {
    vars: { wordBox: '', wordFocus: 0 },
    progress: 0,
    scene: {
      id: 'tb-test',
      skills: [{ id: 'text-box', params: { target: '#tb', textTarget: '#tb-val', textVar: 'wordBox', focusVar: 'wordFocus', maxChars: 5, upper: true } }],
      vars: [],
      bindings: [],
      gestures: []
    },
    setVar(k: string, v: any) { this.vars[k] = v; },
    updateComputedVars() {},
    applyBindings() {}
  };
  const gestures = makeGestureSubsystem(engine, null);
  GesturesProfile.expandSceneSkills(engine.scene, gestures.playerProfile.skills);
  const expanded = gestures._resolveSkillGestures(engine.scene);
  const focusGesture = expanded.find((g: any) => g.action === 'text-focus');
  assert.ok(focusGesture, 'text-box skill should emit text-focus clickable');

  // Focus and type "cats9x" -> uppercased & clamped to "CATS9"
  gestures._applyGesturePress(focusGesture, null, engine.scene, null);
  assert.equal(engine.vars.wordFocus, 1);

  for (const ch of ['c', 'a', 't', 's', '9', 'x']) {
    gestures.handleKeyDown({ key: ch, code: 'Key' + ch.toUpperCase(), preventDefault() {}, stopImmediatePropagation() {} });
  }
  assert.equal(engine.vars.wordBox, 'CATS9', 'Should uppercase and clamp at maxChars=5');

  gestures.handleKeyDown({ key: 'Backspace', code: 'Backspace', preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(engine.vars.wordBox, 'CATS');

  // readOnly blocks further typing while still permitting Escape blur
  gestures.gesturePolicy = { readOnly: true };
  gestures.handleKeyDown({ key: 'z', code: 'KeyZ', preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(engine.vars.wordBox, 'CATS', 'readOnly must block text-box typing');

  gestures.handleKeyDown({ key: 'Escape', code: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
  assert.equal(engine.vars.wordFocus, 0);
  assert.equal(gestures._activeTextBox, null);
});

console.log('\n4. Verifying Upgraded Showcase Cartridges (AST, Bytecode & SVG):');

test('cell-diagram-lab compiles to .astb with color-fx skill & microscope pill SVG', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'cell-diagram-lab.ast'), 'utf8');
  const svgText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'cell-diagram-lab.svg'), 'utf8');
  const bin = compileAstTextToBytecode(astText);
  const decoded: any = decompileBytecodeToScene(bin);
  assert.ok((decoded.skills || []).some((s: any) => s.id === 'color-fx'));
  const sub = makeGestureSubsystem({ vars: {}, scene: decoded });
  GesturesProfile.expandSceneSkills(decoded, sub.playerProfile.skills);
  const fxBinding = (decoded.bindings || []).find((b: any) => b.target === '#plant-cell-diagram' && b.attr === 'fx');
  assert.ok(fxBinding, 'color-fx skill must inject #plant-cell-diagram fx binding');
  assert.ok(svgText.includes('id="btn-fx-cycle"'));
  assert.ok(svgText.includes('id="fx-mode-label"'));
  assert.ok(svgText.includes('id="plant-cell-diagram"'));
});

test('solar-system compiles to .astb with color-fx skill & spectral telescope chip', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'solar-system.ast'), 'utf8');
  const svgText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'solar-system.svg'), 'utf8');
  const bin = compileAstTextToBytecode(astText);
  const decoded: any = decompileBytecodeToScene(bin);
  assert.ok((decoded.skills || []).some((s: any) => s.id === 'color-fx'));
  const sub = makeGestureSubsystem({ vars: {}, scene: decoded });
  GesturesProfile.expandSceneSkills(decoded, sub.playerProfile.skills);
  const fxBinding = (decoded.bindings || []).find((b: any) => b.target === '#solar-optics-layer' && b.attr === 'fx');
  assert.ok(fxBinding, 'color-fx skill must inject #solar-optics-layer fx binding');
  assert.ok(svgText.includes('id="solar-optics-layer"'));
  assert.ok(svgText.includes('id="btn-fx-cycle"'));
  assert.ok(svgText.includes('id="fx-mode-label"'));
});

test('languages & spelling-bee SVGs declare pure-SVG auto-wrap boundaries', () => {
  const langSvg = fs.readFileSync(path.join(CARTRIDGES_DIR, 'languages.svg'), 'utf8');
  assert.ok(langSvg.includes('id="phrase-cmp-es-txt"') && langSvg.includes('data-wrap-width="268"'));
  assert.ok(langSvg.includes('id="phrase-note-txt"') && langSvg.includes('data-wrap-width="890"'));
  assert.ok(langSvg.includes('id="quiz-feedback-sub"') && langSvg.includes('data-wrap-width="720"'));

  const beeSvg = fs.readFileSync(path.join(CARTRIDGES_DIR, 'spelling-bee.svg'), 'utf8');
  assert.ok(beeSvg.includes('id="bee-clue-definition"') && beeSvg.includes('data-wrap-width="512"'));
  assert.ok(beeSvg.includes('id="bee-feedback-banner"') && beeSvg.includes('data-wrap-width="736"'));
});

console.log('=============================================================');
console.log(`Results: ${passed} passed, ${process.exitCode ? 1 : 0} failed.`);
console.log('=============================================================');
