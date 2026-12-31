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
  isPico8PngHeader,
  parsePico8Text,
} from '../src/utils/pico8/pico8PngDecoder';
import { buildPico8CartridgeAst } from '../src/utils/pico8/pico8AstBuilder';
import { importSingleCartridgeFileDetailed } from '../src/surfaces/player/services/cartridgeImporter';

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
  assert.ok(luaGz + vmGz < 20 * 1024, `Lazy PICO-8 runtime must stay < 20 KB gz (got ${((luaGz + vmGz) / 1024).toFixed(2)} KB)`);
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
  assert.equal(parsedAst.controls?.['arrow-step'], false, 'PICO-8 (:controls (:arrow-step :off)) must parse to false');
  assert.equal(parsedAst.controls?.['space-play'], false, 'PICO-8 (:controls (:space-play :off)) must parse to false');
  assert.equal(parsedAst.controls?.['media-input'], true, 'PICO-8 (:controls (:media-input :on)) must parse to true');

  // Legacy bare on/off syntax (already-vaulted PICO-8 cartridges) must also parse cleanly
  const legacyControlsAst = sandbox.parseAst('(:scene :id "legacy-p8" (:controls :arrow-step off :space-play off :media-input on))');
  assert.equal(legacyControlsAst.controls?.['arrow-step'], false, 'Legacy bare :arrow-step off must parse to false');
  assert.equal(legacyControlsAst.controls?.['media-input'], true, 'Legacy bare :media-input on must parse to true');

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

  let playWakeCalls = 0;
  const engine: any = {
    vars: { p8_frame: 0, p8_fps: 30 },
    scene: { id: 'star-hop', gestures: [], controls: parsedAst.controls },
    progress: 0,
    isPlaying: false,
    play() { this.isPlaying = true; playWakeCalls++; },
  };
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

  // Route ArrowRight + quick sub-frame KeyZ tap through decoupled site-gestures.js universal media input bus!
  gestures.handleKeyDown({ code: 'ArrowRight', key: 'ArrowRight', keyCode: 39, target: stageSvg, preventDefault() {} });
  gestures.handleKeyDown({ code: 'KeyZ', key: 'z', keyCode: 90, target: stageSvg, preventDefault() {} });
  // Release KeyZ immediately BEFORE step() to verify 30fps sub-frame tap latching never drops taps!
  gestures.handleKeyUp({ code: 'KeyZ', key: 'z', keyCode: 90, target: stageSvg, preventDefault() {} });
  assert.equal(engine.isPlaying, true, 'Pressing a mapped PICO-8 key must wake paused engine playback');
  assert.ok(playWakeCalls >= 1);
  rt.step(1 / 30);
  rt.step(1 / 30);
  assert.equal(rt.luaVm.globals.px, 20, '2 frames of ArrowRight via site-gestures.js must advance px by +4');
  assert.equal(rt.luaVm.globals.score, 10, 'Sub-frame quick KeyZ tap must latch into btnp(4) and increment score');
  assert.deepEqual(Array.from(rt._sfxLog), [0], 'sfx(0) must trigger cleanly');
  assert.equal(engine.vars.p8_frame, 2, 'engine.vars.p8_frame must track stepped frames');

  // Verify bridged fallback handleForwardedKeyEvent + PICO-8 button glyph rendering
  rt.handleForwardedKeyEvent('keydown', { code: 'KeyX', key: 'x' });
  assert.equal(Boolean(rt.btnMask & (1 << 5)), true, 'handleForwardedKeyEvent must set X button bit');
  rt.releaseAllInputs();
  assert.equal(rt.btnMask, 0, 'releaseAllInputs must clear all button bits');
  rt.luaVm.globals.cls(0);
  const endX = rt.luaVm.globals.print('\x8e+\x97\x8b\x91', 2, 2, 7);
  assert.ok(endX >= 28, 'PICO-8 PETSCII button glyphs must advance cursor cleanly');
  let glyphPixels = 0;
  for (let y = 2; y < 7; y++) {
    for (let x = 2; x < 30; x++) {
      if (rt.fb[y * 128 + x] === 7) glyphPixels++;
    }
  }
  assert.ok(glyphPixels >= 30, `PICO-8 button glyphs must draw crisp pixels (got ${glyphPixels})`);

  // Reset & clean teardown
  rt.reset();
  assert.equal(rt.luaVm.globals.px, 16, 'reset() must restore initial Lua state');
  rt.destroy();
  assert.equal(gestures.hasActiveMediaInputSink(), false, 'destroy() must unregister PICO-8 sink from gesture bus');
  console.log('  ✅ PASS: Pure-SVG 128×128 RLE rendering, Lua execution, sub-frame latching, glyphs & decoupled site-gestures.js bus verified');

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

  // 7. 16.16 fixed-point bitwise math, 4-channel music sequencer, run(), fillp, extended RAM & cartdata
  assert.equal(isPico8PngHeader(pngForRun), true, 'isPico8PngHeader must detect 160x205 PICO-8 PNGs');
  assert.equal(isPico8PngHeader(new Uint8Array(24)), false, 'isPico8PngHeader must reject non-PNG bytes');

  const advStore = new Map<string, string>();
  sandbox.localStorage = {
    getItem: (k: string) => (advStore.has(k) ? advStore.get(k)! : null),
    setItem: (k: string, v: string) => { advStore.set(k, String(v)); },
  };
  const advLua = [
    'function _init()',
    '  cartdata("lumina_p8_test")',
    '  dset(0, dget(0) + 1)',
    '  b_neg = band(-1.5, 0xffff)',
    '  b_pos = band(64.75, 0xffff)',
    '  s_frac = shl(0.5, 2)',
    '  poke(0x4300, 0xab)',
    '  poke2(0x4302, 0x1234)',
    '  poke4(0x4304, 3.5)',
    '  memcpy(0x4310, 0x4300, 2)',
    '  r_p1 = peek(0x4310)',
    '  r_p2 = peek2(0x4302)',
    '  r_p4 = peek4(0x4304)',
    '  music(0)',
    '  restarts = 0',
    'end',
    'function _update()',
    '  if btnp(5) then run() end',
    'end',
    'function _draw()',
    '  cls(0)',
    '  fillp(0x5a5a)',
    '  rectfill(0, 0, 7, 7, 11)',
    '  fillp(0)',
    '  line(0, 10, 15, 10, 8)',
    'end',
  ].join('\n');
  const advMusic = new Uint8Array(0x100);
  advMusic[0] = 0x80 | 0; // pattern 0: loop start, ch0 = sfx 0
  advMusic[1] = 0x80 | 0x40; // loop end, ch1 disabled
  advMusic[2] = 0x40;
  advMusic[3] = 0x40;
  const advSfx = new Uint8Array(0x1100);
  advSfx[65] = 1; // fast speed for pattern advance test
  const advPayload = Buffer.from(JSON.stringify({
    v: 1, title: 'adv-test', author: 'lumina', lua: advLua,
    gfx: '', map: '', gff: '',
    sfx: Buffer.from(advSfx).toString('base64'),
    music: Buffer.from(advMusic).toString('base64'),
  })).toString('base64');

  const advStage = new MockSvgNode('svg');
  const advRoot = new MockSvgNode('g');
  advRoot.setAttribute('id', 'pico8-root');
  advStage.appendChild(advRoot);
  const advRt = new sandbox.ASTPico8Runtime(advPayload, { engine: { vars: {} }, doc: mockDoc, stageSvg: advStage, container: advRoot });
  advRt.mount(advRoot, advStage);
  assert.equal(advRt.luaVm.globals.b_neg, -2, '16.16 fixed-point band(-1.5, 0xffff) must equal -2');
  assert.equal(advRt.luaVm.globals.b_pos, 64, '16.16 fixed-point band(64.75, 0xffff) must equal 64');
  assert.equal(advRt.luaVm.globals.s_frac, 2, '16.16 fixed-point shl(0.5, 2) must equal 2');
  assert.equal(advRt.luaVm.globals.r_p1, 0xab, 'poke/memcpy/peek in user RAM 0x4300 must round-trip');
  assert.equal(advRt.luaVm.globals.r_p2, 0x1234, 'poke2/peek2 must round-trip');
  assert.equal(advRt.luaVm.globals.r_p4, 3.5, 'poke4/peek4 16.16 fixed-point must round-trip');
  assert.equal(advRt.luaVm.globals.stat(54), 0, 'music(0) must report active pattern 0 via stat(54)');
  assert.equal(advRt.fb[0], 11, 'fillp(0x5a5a) checkerboard must draw pixel (0,0)');
  assert.equal(advRt.fb[1], 0, 'fillp(0x5a5a) checkerboard must alternate pixel (1,0)');
  assert.equal(advRt.fb[10 * 128 + 5], 8, 'Fast horizontal line() must plot row 10 in color 8');

  // Trigger run() restart via btn 5 -> cartdata persists and increments dget(0) to 2!
  advRt.btnMask = 1 << 5;
  advRt.step(1 / 30);
  advRt.btnMask = 0;
  assert.equal(advRt.luaVm.globals.dget(0), 2, 'run() restart must re-run _init() while preserving persistent cartdata');
  advRt.luaVm.globals.music(-1);
  assert.equal(advRt.luaVm.globals.stat(54), -1, 'music(-1) must stop pattern sequencer cleanly');
  advRt.destroy();

  // 8. P8SCII glyphs, multi-line return/calls, multi-return + unpack, coroutines, extended palette, 0x5e00/0x5f00 RAM, signed 16.16 hex & peek2, @/%/$ peek, tline(), reload() & dynamic _update60
  const compatLua = [
    'function pair(a, b)',
    '  return',
    '  a * 2, b + 3',
    'end',
    'function sum3(x, y, z) return x + y + z end',
    'function _init()',
    '  pal({[1] = 129}, 1)',
    '  px, py = pair',
    '  (4, 5)',
    '  u_sum = sum3(unpack({10, 20, 30}))',
    '  btns = {\x8b, \x91, \x94, \x83, \x8e, \x97}',
    '  reg7 = @0x5f07',
    '  hex_neg = 0xffff',
    '  poke2(0x4300, -256)',
    '  p2_neg = %0x4300',
    '  dset(8, 42)',
    '  cd_dollar = $0x5e20',
    '  tn_tbl = tonum({})',
    '  sp_n = split("abcdef", 2)',
    '  poke(0x3100, 0x55)',
    '  reload(0x3100, 0x3100, 4)',
    '  reloaded0 = peek(0x3100)',
    '  sset(8, 0, 11)',
    '  mset(2, 1, 1)',
    '  co_sum = 0',
    '  co = cocreate(function(step)',
    '    for i = 1, 3 do co_sum += i * step; yield() end',
    '  end)',
    '  while costatus(co) != "dead" do coresume(co, 2) end',
    '  dyn_ticks = 0',
    '  _update60 = function() dyn_ticks += 1 end',
    'end',
    'function _draw()',
    '  cls(1)',
    '  pset(4, 4, 7)',
    '  tline(10, 10, 13, 10, 2, 1, 0, 0)',
    'end',
  ].join('\n');
  const compatMusic = new Uint8Array(0x100);
  compatMusic[0] = 0x2a;
  const compatPayload = Buffer.from(JSON.stringify({ v: 1, title: 'compat', author: 'lumina', lua: compatLua, gfx: '', map: '', gff: '', sfx: '', music: Buffer.from(compatMusic).toString('base64') })).toString('base64');
  const cStage = new MockSvgNode('svg');
  const cBg = new MockSvgNode('rect'); cBg.setAttribute('id', 'pico8-bg-rect');
  const cRoot = new MockSvgNode('g'); cRoot.setAttribute('id', 'pico8-root');
  cStage.appendChild(cBg); cStage.appendChild(cRoot);
  const cRt = new sandbox.ASTPico8Runtime(compatPayload, { engine: { vars: {} }, doc: mockDoc, stageSvg: cStage, container: cRoot });
  cRt.mount(cRoot, cStage);
  assert.equal(cRt._lastError, null, 'P8SCII/multi-return/coroutine/extended-palette/tline test must run with zero errors');
  assert.equal(cRt.luaVm.globals.px, 8, 'Multi-line call & multi-return 1st value must equal 8');
  assert.equal(cRt.luaVm.globals.py, 8, 'Multi-line call & multi-return 2nd value must equal 8');
  assert.equal(cRt.luaVm.globals.u_sum, 60, 'unpack() in call args must expand all elements');
  assert.equal(cRt.luaVm.globals.btns[1], 0);
  assert.equal(cRt.luaVm.globals.btns[5], 4);
  assert.equal(cRt.luaVm.globals.btns[6], 5);
  assert.equal(cRt.luaVm.globals.reg7, 7, '@0x5f07 must read drawPal[7] = 7');
  assert.equal(cRt.luaVm.globals.hex_neg, -1, 'Signed 16.16 hex literal 0xffff must equal -1');
  assert.equal(cRt.luaVm.globals.p2_neg, -256, 'Signed peek2 / %0x4300 must return -256');
  assert.equal(cRt.luaVm.globals.cd_dollar, 42, '$0x5e20 must read persistent cartdata slot 8 written by dset(8, 42)');
  assert.equal(cRt.luaVm.globals.tn_tbl, null, 'tonum({}) must return nil without throwing');
  assert.equal(cRt.luaVm.globals.sp_n[2], 'cd', 'split("abcdef", 2) must chunk by fixed width');
  assert.equal(cRt.luaVm.globals.reloaded0, 0x2a, 'Partial reload(0x3100, 0x3100, 4) must restore music ROM bytes');
  assert.equal(cRt.fb[10 * 128 + 10], 11, 'tline() must sample tilemap sprite pixel color 11');
  assert.equal(cRt.luaVm.globals.co_sum, 12, 'cocreate/coresume/costatus/yield loop must accumulate 12');
  assert.equal(cRt._targetFps, 60, 'Dynamic _update60 assigned in _init() must select 60 FPS');
  cRt.step(1 / 60);
  assert.equal(cRt.luaVm.globals.dyn_ticks, 1, 'Dynamic _update60 assigned in _init() must execute on step()');
  assert.equal(cBg.getAttribute('fill'), '#111d35', 'Extended secret screen palette 129 must render as #111d35');
  assert.equal(cRt.colorPaths[1].getAttribute('fill'), '#111d35', 'colorPaths[1] fill must map to extended #111d35');
  cRt.destroy();

  // Optional real-world .p8.png smoke check when reference cartridges are present locally
  for (const relCart of [
    'public/assets/aistudio/dominion_ex.p8png_910532f6.md',
    'public/assets/aistudio/cake_factoryp8png_76bc9621.md',
    'public/assets/aistudio/triainsomnia-2.p8.png_82f02d33.md',
    'public/assets/aistudio/unlocked1-2.p8_3d2eba42.png',
    'public/assets/aistudio/barp_the_balldragon.p8.png_7e4f3159.md',
    'public/assets/aistudio/crowded_dungeon_crawler.p8_6aaf4330.png',
    'public/assets/aistudio/bunny_envmap.p8_a3b81f1c.png',
  ]) {
    if (!fs.existsSync(relCart)) continue;
    const raw = fs.readFileSync(relCart);
    assert.equal(isPico8PngHeader(raw), true, `${relCart} must match 160x205 PICO-8 PNG header`);
    const dec = await decodePico8Png(raw, relCart);
    const builtReal = buildPico8CartridgeAst(dec, 'real-cart');
    assert.ok(builtReal.luaChars > 5000);
    const parsedReal = sandbox.parseAst(builtReal.astSource);
    const rStage = new MockSvgNode('svg');
    const rRoot = new MockSvgNode('g');
    rRoot.setAttribute('id', 'pico8-root');
    rStage.appendChild(rRoot);
    const rRt = new sandbox.ASTPico8Runtime(parsedReal.pico8Vm, { engine: { vars: {} }, doc: mockDoc, stageSvg: rStage, container: rRoot });
    rRt.mount(rRoot, rStage);
    for (let f = 0; f < 5; f++) rRt.step(1 / rRt._targetFps);
    assert.equal(rRt._lastError, null, `Real cartridge "${dec.title}" must run 5 frames with zero runtime errors`);
    if (relCart.includes('dominion_ex')) {
      for (let f = 0; f < 65; f++) rRt.step(1 / 30);
      assert.equal(rRt.luaVm.globals.game_state, 'title_screen', 'Dominion EX must reach title_screen');
      rRt.handleForwardedKeyEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight' });
      rRt.handleForwardedKeyEvent('keyup', { code: 'ArrowRight', key: 'ArrowRight' });
      rRt.step(1 / 30);
      assert.equal(rRt.luaVm.globals.cur_function, 'select_difficulty', 'ArrowRight tap must select difficulty option');
      rRt.handleForwardedKeyEvent('keydown', { code: 'KeyX', key: 'x' });
      rRt.handleForwardedKeyEvent('keyup', { code: 'KeyX', key: 'x' });
      rRt.step(1 / 30);
      assert.equal(rRt.luaVm.globals.difficulty, 'hard', 'X tap must toggle Dominion EX difficulty to hard');
      rRt.handleForwardedKeyEvent('keydown', { code: 'ArrowLeft', key: 'ArrowLeft' });
      rRt.handleForwardedKeyEvent('keyup', { code: 'ArrowLeft', key: 'ArrowLeft' });
      rRt.step(1 / 30);
      assert.equal(rRt.luaVm.globals.cur_function, 'select_start', 'ArrowLeft tap must return to select_start');
      rRt.handleForwardedKeyEvent('keydown', { code: 'KeyZ', key: 'z' });
      rRt.handleForwardedKeyEvent('keydown', { code: 'KeyX', key: 'x' });
      rRt.step(1 / 30);
      rRt.releaseAllInputs();
      assert.equal(rRt.luaVm.globals.game_state, 'main', 'O+X chord (KeyZ+KeyX) must start Dominion EX gameplay');
      for (let f = 0; f < 10; f++) rRt.step(1 / 30);
      assert.equal(rRt._lastError, null, 'Dominion EX active gameplay frames must run with zero errors');
    }
    rRt.destroy();
  }
  console.log('  ✅ PASS: 16.16 fixed-point bitwise math, multi-return, coroutines, extended palette, 0x5f00 registers & real-cartridge smoke checks verified');

  console.log('🎉 All 8 PICO-8 (.p8.png & .p8) Pure-SVG Runtime verification checks passed!');
}

main().catch((err) => {
  console.error('❌ PICO-8 verification failed:', err);
  process.exit(1);
});
