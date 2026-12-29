/**
 * scripts/test-avm2-lightspark-parity.ts
 *
 * Phase 4 Verification Suite: Lightspark-Inspired AVM2 Compatibility Parity
 * 1. flash.utils.Dictionary (object-identity keys, in/delete/for..in/hasOwnProperty)
 * 2. flash.utils.Proxy & flash_proxy traps (get/set/call/has/delete/nextNameIndex/nextName/nextValue)
 * 3. ByteArray.writeObject()/readObject() AMF3 & AMF0 deep cloning (incl. circular refs, Vector, Dictionary, XML, Date)
 * 4. Exact two-phase AS3 frame lifecycle (FRAME_CONSTRUCTED -> frame scripts -> ENTER_FRAME -> EXIT_FRAME -> broadcast RENDER)
 * 5. Flash 10 pure-SVG Graphics.drawPath / cubicCurveTo / drawTriangles / drawGraphicsData / copyFrom
 * 6. Pure-SVG DisplayObject.scrollRect (<clipPath> + local translate offset + bounds + cleanup)
 * 7. Graceful offline ExternalInterface & isolated ApplicationDomain + LoaderContext
 * 8. Zero <canvas> / zero WebGL invariant across static/player/ast-avm2-*.js
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const PLAYER_DIR = path.resolve(process.cwd(), 'static/player');

// Minimal pure-SVG mock DOM for headless testing
function makeMockSvgDoc() {
  const docObj: any = {
    createElementNS(_ns: string, tag: string) { return new MockEl(tag); },
  };
  class MockEl {
    tagName: string;
    attrs: Record<string, string> = {};
    children: MockEl[] = [];
    parentNode: MockEl | null = null;
    style: Record<string, string> = {};
    textContent = '';
    ownerDocument = docObj;
    constructor(tag: string) { this.tagName = tag; }
    setAttribute(k: string, v: string) { this.attrs[k] = String(v); }
    getAttribute(k: string) { return k in this.attrs ? this.attrs[k] : null; }
    removeAttribute(k: string) { delete this.attrs[k]; }
    appendChild(ch: MockEl) {
      if (ch.parentNode) ch.parentNode.removeChild(ch);
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    }
    insertBefore(ch: MockEl, ref: MockEl | null) {
      if (ch.parentNode) ch.parentNode.removeChild(ch);
      ch.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, ch);
      else this.children.push(ch);
      return ch;
    }
    removeChild(ch: MockEl) {
      const idx = this.children.indexOf(ch);
      if (idx >= 0) {
        this.children.splice(idx, 1);
        ch.parentNode = null;
      }
      return ch;
    }
    querySelector(sel: string): MockEl | null {
      const isId = sel.startsWith('#');
      const target = isId ? sel.slice(1) : sel;
      for (const ch of this.children) {
        if (isId ? ch.attrs.id === target : ch.tagName === target) return ch;
        const found = ch.querySelector(sel);
        if (found) return found;
      }
      return null;
    }
    querySelectorAll(_sel: string): MockEl[] { return []; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 300 }; }
    get firstChild() { return this.children[0] || null; }
  }
  docObj.MockEl = MockEl;
  return docObj;
}

function loadAvm2Sandbox() {
  const sandbox: any = {
    console,
    Math,
    Date,
    RegExp,
    Error,
    TypeError,
    RangeError,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array,
    ArrayBuffer,
    DataView,
    TextEncoder,
    TextDecoder,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const files = [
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
  return sandbox;
}

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    throw err;
  }
}

console.log('Running Phase 4 Lightspark-Inspired AVM2 Parity Suite...');
const sb = loadAvm2Sandbox();
const NS = sb.__AST_AVM2__;

// 1. flash.utils.Dictionary
check('flash.utils.Dictionary preserves object-identity keys, in/delete/for..in & hasOwnProperty', () => {
  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] }, {});
  const dictCls = rt._resolveClass('flash.utils.Dictionary');
  const dict = rt._instantiateClass(dictCls, [true]);
  assert.ok(dict instanceof NS.AS3Dictionary);
  assert.equal(dict._weakKeys, true);

  const keyA = { id: 'A' };
  const keyB = { id: 'B' };
  rt._setProp(dict, String(keyA), 101, null, false, false, keyA);
  rt._setProp(dict, String(keyB), 202, null, false, false, keyB);

  assert.equal(rt._getProp(dict, String(keyA), '', null, false, false, keyA), 101);
  assert.equal(rt._getProp(dict, String(keyB), '', null, false, false, keyB), 202);
  assert.equal(rt._hasProp(dict, keyA), true);
  assert.equal(dict.hasOwnProperty(keyA), true);
  assert.equal(rt._hasProp(dict, { id: 'C' }), false);

  const keys = rt._getEnumKeys(dict);
  assert.equal(keys.length, 2);
  assert.equal(keys[0], keyA);
  assert.equal(keys[1], keyB);
  assert.equal(rt._getEnumVal(dict, keyB), 202);

  assert.equal(rt._deleteProp(dict, String(keyA), keyA, false), true);
  assert.equal(rt._hasProp(dict, keyA), false);
  assert.equal(dict.size, 1);
});

// 2. flash.utils.Proxy + flash_proxy VM traps
check('flash.utils.Proxy routes get/set/call/has/delete/enumeration traps through AVM2 VM', () => {
  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] }, {});
  assert.ok(rt._globalScope.flash_proxy && rt._globalScope.flash_proxy.name.includes('flash/proxy'));

  class MyProxy extends NS.AS3Proxy {
    _store: Record<string, any> = { alpha: 10, beta: 20 };
    _keys() { return Object.keys(this._store); }
    getProperty(name: any) { return this._store[String(name)]; }
    setProperty(name: any, val: any) { this._store[String(name)] = val; }
    callProperty(name: any, ...args: any[]) { return `${String(name)}(${args.join(',')})`; }
    hasProperty(name: any) { return String(name) in this._store; }
    deleteProperty(name: any) {
      const k = String(name);
      if (!(k in this._store)) return false;
      delete this._store[k];
      return true;
    }
    nextNameIndex(idx: number) {
      const ks = this._keys();
      return idx < ks.length ? idx + 1 : 0;
    }
    nextName(idx: number) { return this._keys()[idx - 1]; }
    nextValue(idx: number) { return this._store[this._keys()[idx - 1]]; }
  }

  const p = new MyProxy();
  assert.equal(rt._getProp(p, 'alpha', 'alpha'), 10);
  rt._setProp(p, 'gamma', 30);
  assert.equal(p._store.gamma, 30);
  assert.equal(rt._hasProp(p, 'gamma'), true);
  assert.equal(rt._hasProp(p, 'missing'), false);
  assert.equal(rt._opCallProp(0x46, { name: 'greet', qname: 'greet' }, p, ['Lumina', 4]), 'greet(Lumina,4)');

  const enumKeys = rt._getEnumKeys(p);
  assert.deepEqual(Array.from(enumKeys), ['alpha', 'beta', 'gamma']);
  assert.equal(rt._getEnumVal(p, 'gamma'), 30);

  assert.equal(rt._deleteProp(p, 'beta', 'beta', false), true);
  assert.equal(rt._hasProp(p, 'beta'), false);
});

// 3. ByteArray.writeObject() / readObject() AMF3 & AMF0 deep cloning
check('ByteArray.writeObject/readObject supports AMF3 & AMF0 deep cloning with circular refs, Vector, Dictionary & XML', () => {
  const ba = new NS.AS3ByteArray();
  assert.equal(ba.objectEncoding, 3);

  const vec = new NS.AS3Vector(0, false, 'int');
  vec.push(-42, 0, 123456);
  const dict = new NS.AS3Dictionary(false);
  dict.set('k1', 99);
  const innerBa = new NS.AS3ByteArray();
  innerBa.writeUTFBytes('HI');
  const root: any = {
    name: 'Lumina',
    repeat: 'Lumina',
    intVal: -12345,
    floatVal: 3.14159,
    flagT: true,
    flagF: false,
    nil: null,
    when: new Date(1700000000000),
    arr: [1, 'two', [3, 4]],
    vec,
    dict,
    xml: new NS.AS3XML('<node id="7">ok</node>'),
    bytes: innerBa,
  };
  root.self = root; // Circular reference!

  ba.writeObject(root);
  ba.position = 0;
  const clone = ba.readObject();

  assert.notEqual(clone, root);
  assert.equal(clone.self, clone, 'AMF3 must preserve circular object reference');
  assert.equal(clone.name, 'Lumina');
  assert.equal(clone.repeat, 'Lumina');
  assert.equal(clone.intVal, -12345);
  assert.ok(Math.abs(clone.floatVal - 3.14159) < 1e-9);
  assert.equal(clone.flagT, true);
  assert.equal(clone.flagF, false);
  assert.equal(clone.nil, null);
  assert.equal(clone.when.getTime(), 1700000000000);
  assert.equal(JSON.stringify(clone.arr), JSON.stringify([1, 'two', [3, 4]]));
  assert.ok(clone.vec instanceof NS.AS3Vector);
  assert.deepEqual(Array.from(clone.vec._items), [-42, 0, 123456]);
  assert.ok(clone.dict instanceof NS.AS3Dictionary);
  assert.equal(clone.dict.get('k1'), 99);
  assert.ok(clone.xml instanceof NS.AS3XML);
  assert.equal(clone.xml.toString(), 'ok');
  assert.ok(clone.bytes instanceof NS.AS3ByteArray);
  assert.equal(clone.bytes.toString(), 'HI');

  // AMF0 round-trip with circular reference
  const ba0 = new NS.AS3ByteArray();
  ba0.objectEncoding = NS.AS3ObjectEncoding.AMF0;
  const obj0: any = { title: 'AMF0', nums: [10, 20], active: true };
  obj0.loop = obj0;
  ba0.writeObject(obj0);
  ba0.position = 0;
  const clone0 = ba0.readObject();
  assert.equal(clone0.title, 'AMF0');
  assert.deepEqual(Array.from(clone0.nums), [10, 20]);
  assert.equal(clone0.active, true);
  assert.equal(clone0.loop, clone0);
});

// 4. Exact two-phase AS3 frame lifecycle & broadcast RENDER
check('Two-phase frame pipeline fires FRAME_CONSTRUCTED -> frameScript -> ENTER_FRAME -> EXIT_FRAME -> broadcast RENDER', () => {
  const doc = makeMockSvgDoc();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const rootG = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(rootG);

  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, fc: 2, fr: [[], []], abcs: [] }, { doc, stageSvg, container: rootG });
  rt.mount(rootG, stageSvg);

  const log: string[] = [];
  const child = new NS.AS3Sprite(rt);
  rt.rootDoc.addChild(child);

  rt.rootDoc.addFrameScript(1, function () {
    log.push(`frameScript:${this.currentFrame}`);
  });
  child.addEventListener(NS.AS3Event.FRAME_CONSTRUCTED, () => {
    log.push(`frameConstructed:${rt.rootDoc.currentFrame}`);
  });
  child.addEventListener(NS.AS3Event.ENTER_FRAME, () => {
    log.push('enterFrame');
    rt.stage.invalidate();
  });
  child.addEventListener(NS.AS3Event.EXIT_FRAME, () => {
    log.push('exitFrame');
  });
  child.addEventListener(NS.AS3Event.RENDER, () => {
    log.push('render:child');
  });

  rt.stepOneSwfFrame();
  assert.deepEqual(log, [
    'frameConstructed:2',
    'frameScript:2',
    'enterFrame',
    'exitFrame',
    'render:child',
  ]);
});

// 5. Flash 10 pure-SVG Graphics.drawPath / cubicCurveTo / drawTriangles / drawGraphicsData / copyFrom
check('Flash 10 pure-SVG Graphics.drawPath, cubicCurveTo, drawTriangles, drawGraphicsData & copyFrom', () => {
  const doc = makeMockSvgDoc();
  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] }, { doc });
  const sp = new NS.AS3Sprite(rt);

  const fill = new NS.AS3GraphicsSolidFill(0x38bdf8, 0.8);
  const stroke = new NS.AS3GraphicsStroke(2, false, 'normal', 'none', 'round', 3, new NS.AS3GraphicsSolidFill(0xffffff, 1));
  const pathObj = new NS.AS3GraphicsPath([], [], NS.AS3GraphicsPathWinding.NON_ZERO);
  pathObj.moveTo(10, 20);
  pathObj.lineTo(100, 20);
  pathObj.cubicCurveTo(120, 40, 120, 80, 100, 100);
  const triObj = new NS.AS3GraphicsTrianglePath(
    [0, 0, 50, 0, 25, 40, 0, 0, 25, 40, 50, 0], // tri 0 cross>0, tri 1 cross<0
    null,
    null,
    NS.AS3TriangleCulling.NEGATIVE
  );
  sp.graphics.drawGraphicsData([fill, stroke, pathObj, triObj, new NS.AS3GraphicsEndFill()]);

  const gEl = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  sp.graphics.syncToSvg(doc, gEl);
  assert.equal(gEl.children.length, 2, 'Expected 1 drawPath <path> + 1 drawTriangles <path>');
  assert.equal(gEl.children[0].tagName, 'path');
  assert.ok(gEl.children[0].attrs.d.includes('C120 40 120 80 100 100'), 'cubicCurveTo must emit SVG C command');
  assert.equal(gEl.children[0].attrs['fill-rule'], 'nonzero');
  assert.equal(gEl.children[0].attrs.fill, '#38bdf8');
  assert.equal(gEl.children[1].tagName, 'path');
  // Only 1 triangle should survive NEGATIVE backface culling
  assert.equal((gEl.children[1].attrs.d.match(/Z/g) || []).length, 1, 'Backface culling must skip culled triangle');

  // copyFrom clones draw commands onto another sprite cleanly
  const sp2 = new NS.AS3Sprite(rt);
  sp2.graphics.copyFrom(sp.graphics);
  const gEl2 = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  sp2.graphics.syncToSvg(doc, gEl2);
  assert.equal(gEl2.children.length, 2);
});

// 6. Pure-SVG DisplayObject.scrollRect
check('Pure-SVG DisplayObject.scrollRect emits <clipPath>, shifts transform & child global coords, and cleans up on null', () => {
  const doc = makeMockSvgDoc();
  const stageSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const rootG = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageSvg.appendChild(rootG);

  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] }, { doc, stageSvg, container: rootG });
  rt.mount(rootG, stageSvg);

  const viewport = new NS.AS3Sprite(rt);
  viewport.x = 100;
  viewport.y = 50;
  const inner = new NS.AS3Sprite(rt);
  inner.x = 25;
  inner.y = 25;
  viewport.addChild(inner);
  rt.rootDoc.addChild(viewport);

  viewport.scrollRect = new NS.AS3Rectangle(20, 10, 80, 60);
  // Copy-on-read semantics
  const srCopy = viewport.scrollRect;
  srCopy.x = 999;
  assert.equal(viewport.scrollRect.x, 20);
  assert.equal(viewport.width, 80);
  assert.equal(viewport.height, 60);

  // Global position of inner must reflect viewport (100,50) - scrollRect (20,10) + inner (25,25) = (105,65)
  const innerGlobal = inner._getGlobalPosition();
  assert.equal(innerGlobal.x, 105);
  assert.equal(innerGlobal.y, 65);

  rt.stage._syncSvg(doc);
  const vpEl = viewport._svgEl;
  assert.ok(vpEl.attrs['clip-path'] && vpEl.attrs['clip-path'].startsWith('url(#as3-sr-'), 'scrollRect must set clip-path');
  assert.ok(vpEl.attrs.transform.includes('translate(100 50)') && vpEl.attrs.transform.includes('translate(-20 -10)'));

  // Clearing scrollRect removes clip-path and restores global position
  viewport.scrollRect = null;
  rt.stage._syncSvg(doc);
  assert.equal(vpEl.attrs['clip-path'], undefined);
  assert.equal(inner._getGlobalPosition().x, 125);
});

// 7. Graceful offline ExternalInterface & isolated ApplicationDomain + LoaderContext
check('Offline ExternalInterface & isolated ApplicationDomain hierarchy + LoaderContext', () => {
  const rt = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] }, {});
  const ei = rt._resolveClass('flash.external.ExternalInterface').staticObj;
  assert.equal(ei.available, false);
  assert.equal(ei.call('getUserInfo', 123), null);
  let called = false;
  ei.addCallback('onHostPing', () => { called = true; });
  assert.equal(rt._externalCallbacks.has('onHostPing'), true);
  rt._externalCallbacks.get('onHostPing')();
  assert.equal(called, true);

  const adCls = rt._resolveClass('flash.system.ApplicationDomain');
  const curDom = adCls.staticObj.currentDomain;
  const childDom = rt._instantiateClass(adCls, [curDom]);
  const isolatedDom = rt._instantiateClass(adCls, []);
  const fakeCls = new NS.AS3ClassDescriptor({ qname: 'child.Hero', simpleName: 'Hero' });
  childDom._defineClass('child.Hero', fakeCls);

  assert.equal(childDom.hasDefinition('child.Hero'), true);
  assert.equal(childDom.getDefinition('child.Hero'), fakeCls);
  assert.equal(childDom.hasDefinition('flash.display.Sprite'), true, 'Child domain inherits parent definitions');
  assert.equal(curDom.hasDefinition('child.Hero'), false, 'Parent domain stays isolated from child definitions');
  assert.equal(isolatedDom.hasDefinition('child.Hero'), false);

  const lcCls = rt._resolveClass('flash.system.LoaderContext');
  const lc = rt._instantiateClass(lcCls, [false, childDom]);
  assert.equal(lc.applicationDomain, childDom);
});

// 8. Zero <canvas> / zero WebGL invariant
check('Zero <canvas> and zero WebGL invariant across static/player/ast-avm2-*.js', () => {
  const files = fs.readdirSync(PLAYER_DIR).filter((f) => f.startsWith('ast-avm2-') && f.endsWith('.js'));
  for (const f of files) {
    const src = fs.readFileSync(path.join(PLAYER_DIR, f), 'utf8');
    assert.ok(!/createElement\s*\(\s*['"]canvas['"]\s*\)/i.test(src), `${f} must not create <canvas>`);
    assert.ok(!/getContext\s*\(\s*['"](2d|webgl|webgl2)['"]\s*\)/i.test(src), `${f} must not use 2D/WebGL canvas context`);
  }
});

console.log(`ALL ${passed} PHASE 4 LIGHTSPARK-INSPIRED AVM2 PARITY TESTS PASSED!`);
