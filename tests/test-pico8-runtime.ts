// tests/test-pico8-runtime.ts
/**
 * End-to-End Verification Suite for Part 3B:
 *   - Steganographic .p8.png PNG decode & encode (raw + legacy :c:\0 LZ compression)
 *   - Plain-text .p8 cartridge parser (__lua__, __gfx__, __map__, __gff__, __sfx__, __music__)
 *   - Pure-SVG Lumina stage + (:pico8-vm) AST emission & O(N) ast-parser extraction
 *   - CSP-safe sandboxed Lua interpreter (zero eval / zero new Function) + budget guardrail
 *   - Pure-SVG 128x128 RLE path flushing (<= 16 SVG <path> nodes, 0 <canvas>)
 *   - Decoupled site-gestures.js universal media input bus routing (ArrowRight -> btn(1))
 *   - Unified cartridgeImporter end-to-end (.p8.png & .p8) + lean gzipped payload check
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

import {
  decodePico8Png,
  encodePico8CartridgeToPng,
  parsePico8Text,
} from '../src/utils/pico8/pico8PngDecoder';
import { buildPico8CartridgeAst } from '../src/utils/pico8/pico8AstBuilder';
import { importSingleCartridgeFileDetailed } from '../src/services/cartridgeImporter';

class MockSvgNode {
  tagName: string;
  attrs: Record<string, string> = {};
  children: MockSvgNode[] = [];
  parentNode: MockSvgNode | null = null;
  style: Record<string, string> = {};
  textContent = '';

  constructor(tag: string) {
    this.tagName = tag;
  }
  get firstChild() {
    return this.children[0] || null;
  }
  setAttribute(k: string, v: string) {
    this.attrs[k] = String(v);
  }
  getAttribute(k: string) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
  hasAttribute(k: string) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k);
  }
  appendChild(child: MockSvgNode) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child: MockSvgNode) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) this.children.splice(idx, 1);
    child.parentNode = null;
    return child;
  }
  querySelector(sel: string): MockSvgNode | null {
    if (sel === '#pico8-root' && this.attrs.id === 'pico8-root') return this;
    if (sel === '#pico8-bg-rect' && this.attrs.id === 'pico8-bg-rect') return this;
    for (const c of this.children) {
      const hit = c.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
  querySelectorAll() {
    return [];
  }
  addEventListener() {}
  removeEventListener() {}
  closest() {
    return null;
  }
}

async function main() {
  console.log('🕹️ Running PICO-8 (.p8.png & .p8) Pure-SVG Runtime Verification Suite...');

  // 1. Static CSP & zero-canvas security checks on runtime + decoder
  const luaSrc = fs.readFileSync(path.resolve('static/player/ast-pico8-lua.js'), 'utf8');
  const vmSrc = fs.readFileSync(path.resolve('static/player/ast-pico8-vm.js'), 'utf8');
  const decSrc = fs.readFileSync(path.resolve('src/utils/pico8/pico8PngDecoder.ts'), 'utf8');

  for (const [name, src] of [
    ['ast-pico8-lua.js', luaSrc],
    ['ast-pico8-vm.js', vmSrc],
    ['pico8PngDecoder.ts', decSrc],
  ]) {
    assert.equal(/\beval\s*\(/.test(src), false, `${name} must contain ZERO eval() calls`);
    assert.equal(/\bnew\s+Function\s*\(/.test(src), false, `${name} must contain ZERO new Function() calls`);
    assert.equal(/createElement\s*\(\s*['"]canvas['"]|getContext\s*\(\s*['"]2d['"]/i.test(src), false, `${name} must remain 100% pure W3C SVG (0 canvas rendering)`);
  }
  const luaGz = zlib.gzipSync(Buffer.from(luaSrc)).byteLength;
  const vmGz = zlib.gzipSync(Buffer.from(vmSrc)).byteLength;
  assert.ok(luaGz + vmGz < 18 * 1024, `Lazy PICO-8 runtime must stay < 18 KB gz (got ${((luaGz + vmGz) / 1024).toFixed(2)} KB)`);
  console.log(`  ✅ PASS: CSP-safe (0 eval/new Function/canvas) & ultra-compact (${(luaGz / 1024).toFixed(2)} KB + ${(vmGz / 1024).toFixed(2)} KB = ${((luaGz + vmGz) / 1024).toFixed(2)} KB gz)`);

  // 2. Steganographic .p8.png round-trip (raw & legacy :c:\0 LZ compression)
  const sampleLua = [
    '-- star hop demo',
    '-- by lumina lab',
    'function _init()',
    '  px = 16',
    '  py = 40',
    '  score = 0',
    'end',
    'function _update()',
    '  if btn(1) then px += 2 end',
    '  if btn(0) then px -= 2 end',
    '  if btnp(4) then score += 10; sfx(0) end',
    'end',
    'function _draw()',
    '  cls(1)',
    '  rectfill(px, py, px + 7, py + 7, 10)',
    '  spr(1, px, py + 12)',
    '  print("score:"..score, 4, 4, 7)',
    'end',
  ].join('\n');

  // Put a small 8x8 sprite #1 in gfx (x=8..15, y=0..7)
  const gfx = new Uint8Array(0x2000);
  for (let y = 0; y < 8; y++) {
    for (let x = 8; x < 16; x += 2) {
      gfx[y * 64 + (x >> 1)] = (8 << 4) | 11; // alternating red/green pixels
    }
  }
  const gff = new Uint8Array(0x100);
  gff[1] = 0b00000101;
  const map = new Uint8Array(0x2000);
  map[0] = 1;

  for (const mode of ['raw', 'legacy-lz'] as const) {
    const pngBytes = await encodePico8CartridgeToPng({
      lua: sampleLua,
      gfx,
      gff,
      map,
      version: 38,
      compression: mode,
    });
    const decoded = await decodePico8Png(pngBytes, 'star-hop.p8.png');
    assert.equal(decoded.format, 'p8.png');
    assert.equal(decoded.version, 38);
    assert.equal(decoded.codeEncoding, mode);
    assert.equal(decoded.title, 'star hop demo');
    assert.equal(decoded.author, 'lumina lab');
    assert.equal(decoded.lua, sampleLua);
    assert.equal(decoded.gff[1], 0b00000101);
    assert.equal(decoded.map[0], 1);
    assert.equal(decoded.gfx[4], (8 << 4) | 11);
  }
  console.log('  ✅ PASS: Steganographic 160×205 .p8.png encode/decode verified (raw & :c:\\0 LZ)');

  // 3. Plain-text .p8 source parser
  const textP8 = [
    'pico-8 cartridge // http://www.pico-8.com',
    'version 41',
    '__lua__',
    '-- math hopper',
    '-- by st josephs',
    'x = 5',
    'function _draw() cls(0) circfill(64,64,10,12) end',
    '__gfx__',
    '0000000088888888' + '0'.repeat(112),
    '__gff__',
    '0003' + '0'.repeat(252),
    '__map__',
    '0102' + '0'.repeat(252),
  ].join('\n');
  const parsedP8 = parsePico8Text(textP8, 'math-hopper.p8');
  assert.equal(parsedP8.version, 41);
  assert.equal(parsedP8.title, 'math hopper');
  assert.equal(parsedP8.author, 'st josephs');
  assert.equal(parsedP8.gff[1], 3);
  assert.equal(parsedP8.map[0], 1);
  assert.equal(parsedP8.map[1], 2);
  console.log('  ✅ PASS: Plain-text .p8 cartridge sections (__lua__, __gfx__, __gff__, __map__) parsed cleanly');

  // 4. AST Builder + O(N) ast-parser extraction + pure-SVG live execution + site-gestures.js universal input bus
  const pngForRun = await encodePico8CartridgeToPng({ lua: sampleLua, gfx, gff, map, version: 38 });
  const decForRun = await decodePico8Png(pngForRun, 'star-hop.p8.png');
  const built = buildPico8CartridgeAst(decForRun, 'star-hop');
  assert.ok(built.svgMarkup.includes('id="pico8-root"'), 'SVG stage must include #pico8-root');
  assert.ok(built.svgMarkup.includes('data-p8-btn="4"'), 'SVG stage must include touch O button');
  assert.ok(built.astSource.includes('(:pico8-vm "'), 'AST must embed (:pico8-vm "...")');

  // Load ast-parser.js, site-gestures stack, ast-pico8-lua.js, ast-pico8-vm.js into clean VM sandbox
  const windowListeners: Record<string, Function[]> = {};
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
    querySelector: () => null,
    getElementById: () => null,
  };
  const sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON, Symbol,
    Uint8Array, Int32Array, Float32Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    addEventListener(ev: string, fn: Function) {
      if (!windowListeners[ev]) windowListeners[ev] = [];
      windowListeners[ev].push(fn);
    },
    removeEventListener(ev: string, fn: Function) {
      if (windowListeners[ev]) windowListeners[ev] = windowListeners[ev].filter((f) => f !== fn);
    },
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;

  for (const rel of [
    'static/player/ast-parser-gestures.js',
    'static/player/ast-parser-ext.js',
    'static/player/ast-parser.js',
    'static/player/site-gestures-profile.js',
    'static/player/site-gestures-compound.js',
    'static/player/site-gestures-drag.js',
    'static/player/site-gestures-keyboard.js',
    'static/player/site-gestures-input.js',
    'static/player/site-gestures.js',
    'static/player/ast-pico8-lua.js',
    'static/player/ast-pico8-vm.js',
  ]) {
    vm.runInNewContext(fs.readFileSync(path.resolve(rel), 'utf8'), sandbox, { filename: rel });
  }

  const parsedAst = sandbox.parseAst(built.astSource);
  assert.ok(parsedAst && parsedAst.pico8Vm && parsedAst.pico8Vm.length > 40, 'ast-parser.js must linearly extract (:pico8-vm)');

  const stageSvg = new MockSvgNode('svg');
  const bgRect = new MockSvgNode('rect');
  bgRect.setAttribute('id', 'pico8-bg-rect');
  const p8Root = new MockSvgNode('g');
  p8Root.setAttribute('id', 'pico8-root');
  stageSvg.appendChild(bgRect);
  stageSvg.appendChild(p8Root);
  (stageSvg as any).getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 480 });
  (stageSvg as any).createSVGPoint = () => ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } });
  (stageSvg as any).getScreenCTM = () => ({ inverse: () => ({}) });

  const engine: any = { vars: { p8_frame: 0, p8_fps: 30 }, scene: { id: 'star-hop', gestures: [] }, progress: 0 };
  const gestures = new sandbox.ASTDirectGestureSubsystem(engine);
  gestures.stageSvg = stageSvg;
  gestures._parsePlayerGesturesAST(fs.readFileSync(path.resolve('static/player/player-gestures.ast'), 'utf8'));
  gestures.setupEventListeners();

  const keyListenersBefore = (windowListeners.keydown || []).length;
  const rt = new sandbox.ASTPico8Runtime(parsedAst.pico8Vm, { engine, doc: mockDoc, stageSvg, container: p8Root });
  rt.mount(p8Root, stageSvg);

  assert.equal((windowListeners.keydown || []).length, keyListenersBefore, 'ASTPico8Runtime must attach ZERO duplicate window keydown listeners');
  assert.equal(p8Root.children.length, 16, 'Pure-SVG RLE renderer must mount exactly 16 reusable palette <path> elements');
  assert.equal(bgRect.getAttribute('fill'), '#1d2b53', 'cls(1) must set background rect to PICO-8 dark blue (#1d2b53)');
  assert.ok(rt.colorPaths[10].getAttribute('d').length > 0, 'rectfill(..., 10) must emit yellow SVG RLE path commands');
  assert.ok(rt.colorPaths[7].getAttribute('d').length > 0, 'print(..., 7) must emit white pixel-font SVG RLE path commands');
  assert.equal(rt.luaVm.globals.px, 16);

  // Route ArrowRight + KeyZ through decoupled site-gestures.js universal media input bus!
  gestures.handleKeyDown({ code: 'ArrowRight', key: 'ArrowRight', keyCode: 39, target: stageSvg, preventDefault() {} });
  gestures.handleKeyDown({ code: 'KeyZ', key: 'z', keyCode: 90, target: stageSvg, preventDefault() {} });
  rt.step(1 / 30);
  rt.step(1 / 30);
  assert.equal(rt.luaVm.globals.px, 20, '2 frames of ArrowRight via site-gestures.js must advance px by +4');
  assert.equal(rt.luaVm.globals.score, 10, 'btnp(4) via KeyZ must trigger once on press and increment score');
  assert.deepEqual(Array.from(rt._sfxLog), [0], 'sfx(0) must trigger cleanly');
  assert.equal(engine.vars.p8_frame, 2, 'engine.vars.p8_frame must track stepped frames');

  // Reset & clean teardown
  rt.reset();
  assert.equal(rt.luaVm.globals.px, 16, 'reset() must restore initial Lua state');
  rt.destroy();
  assert.equal(gestures.hasActiveMediaInputSink(), false, 'destroy() must unregister PICO-8 sink from gesture bus');
  console.log('  ✅ PASS: Pure-SVG 128×128 RLE rendering, Lua execution & decoupled site-gestures.js bus verified');

  // 5. Infinite-loop instruction budget guardrail
  const loopLua = 'function _init() while true do x = 1 end end';
  const loopVm = new sandbox.__AST_PICO8_LUA__.Pico8LuaVM({}, { maxStepsPerRun: 500 });
  loopVm.load(loopLua);
  let budgetCaught = false;
  try {
    loopVm.callGlobal('_init');
  } catch (e: any) {
    budgetCaught = Boolean(e && e.__p8BudgetExceeded);
  }
  assert.equal(budgetCaught, true, 'Infinite loop must abort safely via per-frame instruction budget');
  assert.ok(loopVm.budgetHits >= 1);
  console.log('  ✅ PASS: Per-frame instruction budget guardrail aborted infinite Lua loop safely');

  // 6. Unified "One Plughole" cartridgeImporter end-to-end (.p8.png & .p8)
  const saved: any[] = [];
  const makeMockFile = (name: string, data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    return {
      name,
      size: bytes.byteLength,
      type: name.endsWith('.png') ? 'image/png' : 'text/plain',
      slice: (s = 0, e = bytes.byteLength) => ({
        arrayBuffer: async () => bytes.slice(s, e).buffer,
      }),
      arrayBuffer: async () => bytes.slice().buffer,
      text: async () => new TextDecoder().decode(bytes),
    } as unknown as File;
  };

  const resPng = await importSingleCartridgeFileDetailed(makeMockFile('star-hop.p8.png', pngForRun), (c) => saved.push(c));
  assert.equal(resPng.detectedFormat, 'pico8');
  assert.equal(resPng.cartridge.title, 'star hop demo');
  assert.ok(resPng.cartridge.astSource?.includes('(:pico8-vm "'));

  const resTxt = await importSingleCartridgeFileDetailed(makeMockFile('math-hopper.p8', textP8), (c) => saved.push(c));
  assert.equal(resTxt.detectedFormat, 'pico8');
  assert.equal(resTxt.cartridge.title, 'math hopper');
  assert.equal(saved.length, 2);
  console.log('  ✅ PASS: Unified cartridgeImporter auto-detected and saved both .p8.png and .p8 into Vault');

  console.log('🎉 All 6 PICO-8 (.p8.png & .p8) Pure-SVG Runtime verification checks passed!');
}

main().catch((err) => {
  console.error('❌ PICO-8 verification failed:', err);
  process.exit(1);
});
