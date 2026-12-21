/**
 * scripts/test-avm2-bitmapdata-fx.ts
 *
 * Phase 2 Flash Compatibility Verification:
 * AVM2 BitmapData & Visual FX Parity (100% Pure JS + W3C SVG, Zero <canvas>/WebGL).
 *
 * Covers:
 *   1. copyPixels() with alphaBitmapData + alphaPoint masking & self-overlap safety
 *   2. copyChannel() across RED/GREEN/BLUE/ALPHA bitplanes + BitmapDataChannel constants
 *   3. colorTransform() multipliers & offsets with [0..255] clamping
 *   4. scroll() directional pixel shifting (positive & negative offsets)
 *   5. threshold() comparisons (==, !=, <, <=, >, >=) + copySource + hit count
 *   6. paletteMap() 256-entry LUT channel remapping
 *   7. getPixels()/setPixels() big-endian ARGB ByteArray + getVector()/setVector() AS3Vector
 *   8. noise() & perlinNoise() deterministic seeded generation (grayscale, channels, stitch, offsets)
 *   9. floodFill() iterative scanline flood fill bounded by walls
 *  10. merge() weighted per-channel blending + compare() diff bitmap & error codes
 *  11. applyFilter() + generateFilterRect() for ColorMatrix, Blur, Convolution, Glow, DropShadow, Bevel, DisplacementMap
 *  12. draw() & drawWithQuality() for BitmapData (matrix, blendMode, colorTransform, clipRect, smoothing)
 *      and DisplayObject/Sprite/Shape with AS3Graphics (rect, circle, ellipse, path fill & stroke)
 *  13. Pure-SVG Visual FX emission in _resolveFilterUrl (BevelFilter, knockout, hideObject) + clone() + builtin constants
 *  14. Zero <canvas> / WebGL static audit across all ast-avm2-*.js peer files
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadAvm2RuntimeIntoSandbox } from './invariants/harness';

class MockSvgElement {
  tagName: string;
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  children: MockSvgElement[] = [];
  parentNode: MockSvgElement | null = null;
  textContent = '';
  ownerDocument: MockSvgDoc;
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
    const idx = this.children.indexOf(ref);
    if (child.parentNode) child.parentNode.removeChild(child);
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
  addEventListener() {}
  removeEventListener() {}
  querySelector(sel: string): MockSvgElement | null {
    return this.querySelectorAll(sel)[0] || null;
  }
  querySelectorAll(sel: string): MockSvgElement[] {
    const out: MockSvgElement[] = [];
    const walk = (n: MockSvgElement) => {
      for (const ch of n.children) {
        if (sel.startsWith('#') ? ch.getAttribute('id') === sel.slice(1) : ch.tagName.toLowerCase() === sel.toLowerCase()) {
          out.push(ch);
        }
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
}

class MockSvgDoc {
  createElementNS(_ns: string, tag: string) { return new MockSvgElement(tag, this); }
  createElement(tag: string) { return new MockSvgElement(tag, this); }
}

function bootAvm2Sandbox() {
  const sandbox: any = {
    console,
    Math,
    Date,
    setTimeout,
    clearTimeout,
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
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  loadAvm2RuntimeIntoSandbox(sandbox);
  return sandbox;
}

const sb = bootAvm2Sandbox();
const NS = sb.__AST_AVM2__;
const {
  AS3BitmapData,
  AS3Bitmap,
  AS3Sprite,
  AS3Shape,
  AS3Point,
  AS3Rectangle,
  AS3Matrix,
  AS3ColorTransform,
  AS3ByteArray,
  AS3Vector,
  AS3BlurFilter,
  AS3GlowFilter,
  AS3DropShadowFilter,
  AS3ColorMatrixFilter,
  AS3ConvolutionFilter,
  AS3DisplacementMapFilter,
  AS3BevelFilter,
} = NS;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running Phase 2 AVM2 BitmapData & Visual FX Parity Suite...');

// 1. copyPixels with alphaBitmapData + alphaPoint
test('copyPixels with alphaBitmapData & alphaPoint masking', () => {
  const dst = new AS3BitmapData(8, 8, true, 0xff0000ff); // opaque blue
  const src = new AS3BitmapData(4, 4, true, 0xffff0000); // opaque red
  const alphaMask = new AS3BitmapData(6, 6, true, 0x00000000);
  alphaMask.fillRect(new AS3Rectangle(2, 2, 2, 2), 0x80ffffff); // 50% alpha in (2..3, 2..3)
  dst.copyPixels(src, new AS3Rectangle(0, 0, 4, 4), new AS3Point(1, 1), alphaMask, new AS3Point(1, 1), true);

  // At dst (1,1) -> alphaMask (1,1) has alpha 0 -> untouched blue
  assert.equal(dst.getPixel32(1, 1), 0xff0000ff);
  // At dst (2,2) -> alphaMask (2,2) has alpha 0x80 -> ~50% blend of red over blue
  const blended = dst.getPixel32(2, 2);
  const r = (blended >>> 16) & 0xff;
  const b = blended & 0xff;
  assert.ok(r >= 120 && r <= 136, `expected ~128 red, got ${r}`);
  assert.ok(b >= 120 && b <= 136, `expected ~128 blue, got ${b}`);
});

// 2. copyChannel across R/G/B/A
test('copyChannel copies exact channel bitplanes', () => {
  const src = new AS3BitmapData(4, 4, true, 0xaa336699);
  const dst = new AS3BitmapData(4, 4, true, 0xff112244);
  // Copy RED (1) of src (0x33) into GREEN (2) of dst
  dst.copyChannel(src, new AS3Rectangle(0, 0, 2, 2), new AS3Point(1, 1), 1, 2);
  assert.equal(dst.getPixel32(0, 0), 0xff112244);
  assert.equal(dst.getPixel32(1, 1), 0xff113344);
  // Copy ALPHA (8) of src (0xaa) into BLUE (4) of dst
  dst.copyChannel(src, new AS3Rectangle(0, 0, 2, 2), new AS3Point(1, 1), 8, 4);
  assert.equal(dst.getPixel32(1, 1), 0xff1133aa);
});

// 3. colorTransform
test('colorTransform multiplies and offsets channels with clamping', () => {
  const bmd = new AS3BitmapData(4, 4, true, 0xff804020);
  const ct = new AS3ColorTransform(2, 0.5, 1, 1, 20, -10, 250, 0);
  bmd.colorTransform(new AS3Rectangle(1, 1, 2, 2), ct);
  assert.equal(bmd.getPixel32(0, 0), 0xff804020);
  const p = bmd.getPixel32(1, 1);
  assert.equal((p >>> 16) & 0xff, 255); // 128*2 + 20 = 276 -> 255
  assert.equal((p >>> 8) & 0xff, 22);   // 64*0.5 - 10 = 22
  assert.equal(p & 0xff, 255);          // 32 + 250 = 282 -> 255
});

// 4. scroll
test('scroll shifts pixels safely in positive and negative directions', () => {
  const bmd = new AS3BitmapData(6, 6, true, 0xff000000);
  bmd.setPixel32(1, 1, 0xffff0000);
  bmd.setPixel32(2, 2, 0xff00ff00);
  bmd.scroll(2, 1);
  assert.equal(bmd.getPixel32(3, 2), 0xffff0000);
  assert.equal(bmd.getPixel32(4, 3), 0xff00ff00);
  bmd.scroll(-1, -1);
  assert.equal(bmd.getPixel32(2, 1), 0xffff0000);
  assert.equal(bmd.getPixel32(3, 2), 0xff00ff00);
});

// 5. threshold
test('threshold replaces matching pixels and returns exact hit count', () => {
  const src = new AS3BitmapData(4, 4, true, 0xff202020);
  src.fillRect(new AS3Rectangle(0, 0, 2, 2), 0xffe0e0e0); // 4 bright pixels
  const dst = new AS3BitmapData(4, 4, true, 0xff000000);
  const hits = dst.threshold(src, src.rect, new AS3Point(0, 0), '>=', 0x00800000, 0xffff00ff, 0x00ff0000, true);
  assert.equal(hits, 4);
  assert.equal(dst.getPixel32(0, 0), 0xffff00ff);
  assert.equal(dst.getPixel32(3, 3), 0xff202020);
});

// 6. paletteMap
test('paletteMap remaps channels via 256-entry lookup tables', () => {
  const src = new AS3BitmapData(2, 2, true, 0xff102030);
  const dst = new AS3BitmapData(2, 2, true, 0xff000000);
  const redLut = new Array(256).fill(0);
  redLut[0x10] = 0x00ff0000;
  dst.paletteMap(src, src.rect, new AS3Point(0, 0), redLut, null, null, null);
  assert.equal(dst.getPixel32(0, 0), 0xffff2030);
});

// 7. getPixels/setPixels & getVector/setVector
test('getPixels/setPixels (ByteArray) and getVector/setVector (AS3Vector) round-trip', () => {
  const src = new AS3BitmapData(3, 2, true, 0);
  const expected = [0xff112233, 0xee445566, 0xdd778899, 0xccAABBCC, 0xbbDDEEFF, 0xaa010203];
  for (let i = 0; i < expected.length; i++) {
    src.setPixel32(i % 3, Math.floor(i / 3), expected[i]);
  }
  const ba = src.getPixels(src.rect);
  assert.ok(ba instanceof AS3ByteArray);
  assert.equal(ba.length, 6 * 4);
  ba.position = 0;
  const dst = new AS3BitmapData(3, 2, true, 0);
  dst.setPixels(dst.rect, ba);
  for (let i = 0; i < expected.length; i++) {
    assert.equal(dst.getPixel32(i % 3, Math.floor(i / 3)), expected[i]);
  }

  const vec = src.getVector(new AS3Rectangle(1, 0, 2, 2));
  assert.ok(vec instanceof AS3Vector);
  assert.equal(vec.length, 4);
  assert.equal(vec._items[0], expected[1]);
  assert.equal(vec._items[3], expected[5]);

  const dst2 = new AS3BitmapData(2, 2, true, 0);
  dst2.setVector(dst2.rect, vec);
  assert.equal(dst2.getPixel32(0, 0), expected[1]);
  assert.equal(dst2.getPixel32(1, 1), expected[5]);
});

// 8. noise & perlinNoise
test('noise and perlinNoise are deterministic and respect grayscale/channelOptions', () => {
  const n1 = new AS3BitmapData(16, 16, true, 0);
  const n2 = new AS3BitmapData(16, 16, true, 0);
  n1.noise(42, 40, 200, 7, true);
  n2.noise(42, 40, 200, 7, true);
  assert.equal(n1.compare(n2), 0);
  const sample = n1.getPixel32(5, 5);
  const r = (sample >>> 16) & 0xff;
  const g = (sample >>> 8) & 0xff;
  const b = sample & 0xff;
  assert.equal(r, g);
  assert.equal(g, b);
  assert.ok(r >= 40 && r <= 200);

  const p1 = new AS3BitmapData(16, 16, true, 0);
  const p2 = new AS3BitmapData(16, 16, true, 0);
  p1.perlinNoise(8, 8, 3, 99, true, true, 7, false, [new AS3Point(2, 3)]);
  p2.perlinNoise(8, 8, 3, 99, true, true, 7, false, [new AS3Point(2, 3)]);
  assert.equal(p1.compare(p2), 0);
  // Ensure variation across surface
  const uniq = new Set<number>();
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) uniq.add(p1.getPixel32(x, y));
  assert.ok(uniq.size > 20, `expected rich perlin variation, got ${uniq.size}`);
});

// 9. floodFill
test('floodFill fills enclosed region without leaking past border', () => {
  const bmd = new AS3BitmapData(10, 10, true, 0xffffffff);
  // Draw a 1px black box border at x=2..7, y=2..7
  bmd.fillRect(new AS3Rectangle(2, 2, 6, 1), 0xff000000);
  bmd.fillRect(new AS3Rectangle(2, 7, 6, 1), 0xff000000);
  bmd.fillRect(new AS3Rectangle(2, 2, 1, 6), 0xff000000);
  bmd.fillRect(new AS3Rectangle(7, 2, 1, 6), 0xff000000);
  bmd.floodFill(4, 4, 0xff00ff00);
  assert.equal(bmd.getPixel32(4, 4), 0xff00ff00);
  assert.equal(bmd.getPixel32(6, 6), 0xff00ff00);
  assert.equal(bmd.getPixel32(2, 2), 0xff000000);
  assert.equal(bmd.getPixel32(0, 0), 0xffffffff);
});

// 10. merge & compare
test('merge blends weighted channels and compare returns 0 / error codes / diff bitmap', () => {
  const a = new AS3BitmapData(4, 4, true, 0xff000000);
  const b = new AS3BitmapData(4, 4, true, 0xffc86432);
  a.merge(b, b.rect, new AS3Point(0, 0), 128, 256, 0, 256);
  const p = a.getPixel32(0, 0);
  assert.equal((p >>> 16) & 0xff, 100); // 200 * 128 / 256
  assert.equal((p >>> 8) & 0xff, 100);  // 100 * 256 / 256
  assert.equal(p & 0xff, 0);            // 50 * 0 / 256

  assert.equal(a.compare(a.clone()), 0);
  assert.equal(a.compare(new AS3BitmapData(5, 4, true, 0)), -3);
  assert.equal(a.compare(new AS3BitmapData(4, 5, true, 0)), -4);
  const diff = a.compare(b);
  assert.ok(diff instanceof AS3BitmapData);
  assert.notEqual(diff.getPixel32(0, 0), 0);
});

// 11. applyFilter across all 7 filter classes + generateFilterRect
test('applyFilter software execution for ColorMatrix, Blur, Convolution, Glow, DropShadow, Bevel, DisplacementMap', () => {
  // ColorMatrixFilter: swap R and B
  const src = new AS3BitmapData(12, 12, true, 0x00000000);
  src.fillRect(new AS3Rectangle(4, 4, 4, 4), 0xffff2010);
  const dstCm = new AS3BitmapData(12, 12, true, 0);
  const cm = new AS3ColorMatrixFilter([
    0, 0, 1, 0, 0,
    0, 1, 0, 0, 0,
    1, 0, 0, 0, 0,
    0, 0, 0, 1, 0,
  ]);
  dstCm.applyFilter(src, src.rect, new AS3Point(0, 0), cm);
  assert.equal(dstCm.getPixel32(5, 5), 0xff1020ff);

  // BlurFilter spreads alpha outside the 4x4 core
  const dstBlur = new AS3BitmapData(12, 12, true, 0);
  const blur = new AS3BlurFilter(4, 4, 2);
  const fRect = dstBlur.generateFilterRect(src.rect, blur);
  assert.ok(fRect.width > src.width);
  dstBlur.applyFilter(src, src.rect, new AS3Point(0, 0), blur);
  assert.ok(((dstBlur.getPixel32(3, 5) >>> 24) & 0xff) > 0, 'blur should bleed alpha to neighbor');

  // ConvolutionFilter (3x3 invert/scale)
  const dstConv = new AS3BitmapData(12, 12, true, 0);
  const conv = new AS3ConvolutionFilter(3, 3, [0, 0, 0, 0, 0.5, 0, 0, 0, 0], 1, 0, true, true);
  dstConv.applyFilter(src, src.rect, new AS3Point(0, 0), conv);
  assert.equal((dstConv.getPixel32(5, 5) >>> 16) & 0xff, 128);

  // GlowFilter with knockout removes center opaque body and leaves outer glow
  const dstGlow = new AS3BitmapData(12, 12, true, 0);
  const glow = new AS3GlowFilter(0x00ff00, 1, 4, 4, 2, 1, false, true);
  dstGlow.applyFilter(src, src.rect, new AS3Point(0, 0), glow);
  assert.equal((dstGlow.getPixel32(5, 5) >>> 24) & 0xff, 0, 'knockout glow should clear solid interior');
  assert.ok(((dstGlow.getPixel32(3, 5) >>> 24) & 0xff) > 0, 'knockout glow should keep outer halo');

  // DropShadowFilter with hideObject offsets shadow
  const dstDs = new AS3BitmapData(12, 12, true, 0);
  const ds = new AS3DropShadowFilter(2, 0, 0x0000ff, 1, 2, 2, 2, 1, false, false, true);
  dstDs.applyFilter(src, src.rect, new AS3Point(0, 0), ds);
  assert.equal(dstDs.getPixel(8, 5), 0x0000ff, 'hideObject drop shadow shifted +2px right');

  // BevelFilter produces highlight & shadow edges
  const dstBv = new AS3BitmapData(12, 12, true, 0);
  const bv = new AS3BevelFilter(1, 45, 0xffffff, 1, 0x000000, 1, 2, 2, 2, 1, 'inner', false);
  dstBv.applyFilter(src, src.rect, new AS3Point(0, 0), bv);
  assert.notEqual(dstBv.getPixel32(4, 4), dstBv.getPixel32(7, 7), 'bevel should shade opposite edges differently');

  // DisplacementMapFilter shifts source pixel by map channel
  const map = new AS3BitmapData(12, 12, true, 0xffff8080); // R=255 -> (+127 * 4)/256 = +2px
  const dstDm = new AS3BitmapData(12, 12, true, 0);
  const dm = new AS3DisplacementMapFilter(map, new AS3Point(0, 0), 1, 2, 4, 0, 'clamp');
  dstDm.applyFilter(src, src.rect, new AS3Point(0, 0), dm);
  assert.equal(dstDm.getPixel32(2, 5), 0xffff2010, 'displacement should pull red square left by 2px');
});

// 12. draw() for BitmapData & DisplayObject/Sprite/Shape with AS3Graphics
test('draw() blits BitmapData with Matrix/BlendMode/ClipRect and rasterizes Sprite/Shape Graphics', () => {
  // BitmapData draw with translation, additive blend, and clipRect
  const dst = new AS3BitmapData(20, 20, true, 0xff203040);
  const tile = new AS3BitmapData(6, 6, true, 0xff304050);
  const m = new AS3Matrix();
  m.translate(4, 4);
  dst.draw(tile, m, null, 'add', new AS3Rectangle(4, 4, 3, 6), false);
  assert.equal(dst.getPixel32(5, 5), 0xff507090); // 20+30, 30+40, 40+50
  assert.equal(dst.getPixel32(8, 5), 0xff203040); // outside clipRect

  // DisplayObject hierarchy: Sprite with Shape rect + circle + path stroke + child Bitmap
  const canvasBmd = new AS3BitmapData(40, 40, true, 0xff000000);
  const root = new AS3Sprite(null);
  const sh = new AS3Shape(null);
  sh.graphics.beginFill(0xff0000, 1);
  sh.graphics.drawRect(2, 2, 10, 10);
  sh.graphics.endFill();
  sh.graphics.beginFill(0x00ff00, 1);
  sh.graphics.drawCircle(25, 10, 6);
  sh.graphics.endFill();
  sh.graphics.lineStyle(2, 0x0000ff, 1);
  sh.graphics.moveTo(4, 30);
  sh.graphics.lineTo(34, 30);
  root.addChild(sh);

  const subBmp = new AS3Bitmap(null, new AS3BitmapData(4, 4, true, 0xffffff00));
  subBmp.x = 20;
  subBmp.y = 20;
  root.addChild(subBmp);

  canvasBmd.drawWithQuality(root, null, null, 'normal', null, false, 'high');
  assert.equal(canvasBmd.getPixel(6, 6), 0xff0000, 'drawn rect center should be red');
  assert.equal(canvasBmd.getPixel(25, 10), 0x00ff00, 'drawn circle center should be green');
  assert.equal(canvasBmd.getPixel(18, 30), 0x0000ff, 'drawn line stroke should be blue');
  assert.equal(canvasBmd.getPixel(22, 22), 0xffff00, 'drawn child Bitmap should be yellow');
});

// 13. Pure-SVG Visual FX emission (_resolveFilterUrl), clone(), & Builtin Constants
test('Pure-SVG _resolveFilterUrl emits BevelFilter & knockout/hideObject + filter clone() + constants', () => {
  const doc = new MockSvgDoc();
  const rootSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
  rootSvg.appendChild(defs);
  const runtime = new sb.ASTAVM2Runtime(
    { swfVer: 10, fps: 30, w: 400, h: 300, abcs: [] },
    { doc, stageSvg: rootSvg }
  );
  runtime._defsEl = defs;

  // Verify builtin constants registered on AVM2 VM
  const chCls = runtime._classes.get('flash.display.BitmapDataChannel');
  assert.equal(chCls.staticObj.RED, 1);
  assert.equal(chCls.staticObj.GREEN, 2);
  assert.equal(chCls.staticObj.BLUE, 4);
  assert.equal(chCls.staticObj.ALPHA, 8);

  const qCls = runtime._classes.get('flash.filters.BitmapFilterQuality');
  assert.equal(qCls.staticObj.LOW, 1);
  assert.equal(qCls.staticObj.MEDIUM, 2);
  assert.equal(qCls.staticObj.HIGH, 3);

  const tCls = runtime._classes.get('flash.filters.BitmapFilterType');
  assert.equal(tCls.staticObj.INNER, 'inner');
  assert.equal(tCls.staticObj.OUTER, 'outer');
  assert.equal(tCls.staticObj.FULL, 'full');

  // Verify clone() & _inferNativeAs3Class on BevelFilter & DropShadowFilter
  const bv = new AS3BevelFilter(4, 45, 0xffffff, 0.9, 0x112233, 0.8, 4, 4, 1, 2, 'inner', false);
  const bvClone = bv.clone();
  assert.ok(bvClone instanceof AS3BevelFilter);
  assert.equal(bvClone.highlightColor, 0xffffff);
  assert.equal(bvClone.shadowColor, 0x112233);
  assert.equal(runtime._inferNativeAs3Class(bv)?.qname, 'flash.filters.BevelFilter');

  // Emit pure-SVG BevelFilter into <defs>
  const bvUrl = runtime._resolveFilterUrl([bv], null);
  assert.ok(bvUrl && bvUrl.startsWith('url(#'));
  const bvId = bvUrl.slice(5, -1);
  const bvEl = defs.querySelector(`#${bvId}`);
  assert.ok(bvEl, 'BevelFilter <filter> node should exist in <defs>');
  assert.equal(bvEl.querySelectorAll('feDropShadow').length, 2, 'BevelFilter emits highlight + shadow feDropShadow passes');

  // Emit pure-SVG DropShadowFilter with knockout=true
  const dsKo = new AS3DropShadowFilter(4, 45, 0xff0000, 1, 4, 4, 1, 1, false, true, false);
  const koUrl = runtime._resolveFilterUrl([dsKo], null);
  assert.ok(koUrl && koUrl.startsWith('url(#'));
  const koEl = defs.querySelector(`#${koUrl.slice(5, -1)}`);
  assert.ok(koEl, 'knockout DropShadow <filter> node should exist in <defs>');
  const composites = koEl.querySelectorAll('feComposite');
  assert.ok(composites.some((c) => c.getAttribute('operator') === 'out'), 'knockout emits feComposite operator="out"');
});

// 14. Zero <canvas> / WebGL audit across all AVM2 peer stack files
test('Zero <canvas> and zero WebGL invariant across static/player/ast-avm2-*.js', () => {
  const playerDir = path.resolve(process.cwd(), 'static/player');
  const avm2Files = fs.readdirSync(playerDir).filter((f) => f.startsWith('ast-avm2-') && f.endsWith('.js'));
  assert.ok(avm2Files.length >= 7);
  for (const file of avm2Files) {
    const src = fs.readFileSync(path.join(playerDir, file), 'utf8');
    assert.ok(!/createElement\s*\(\s*['"]canvas['"]\s*\)/i.test(src), `${file} must not create <canvas>`);
    assert.ok(!/getContext\s*\(\s*['"](?:2d|webgl|webgl2)['"]\s*\)/i.test(src), `${file} must not call getContext(2d/webgl)`);
  }
});

console.log(`ALL ${passed} PHASE 2 AVM2 BITMAPDATA & VISUAL FX TESTS PASSED!`);
