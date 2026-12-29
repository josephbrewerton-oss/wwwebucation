// scripts/test-swf-ruffle-parity.ts
/**
 * Ruffle-Style End-to-End Binary SWF & Trace-Diff Regression Harness
 * Verifies:
 *  1. Zero-Dependency Web Audio SWF Sound Engine (DefineSound PCM/ADPCM, StartSound, FlashSound, ActionStopSounds)
 *  2. Pure-SVG Visual FX (RGB ColorTransform, Flash 8+ Blur/DropShadow/Glow Filters, Linear Gradients, DefineBitsLossless2 Bitmap Fills, live new Color(mc).setRGB)
 *  3. Interactive Editable DefineEditText Fields (SVG hit rect + caret line, Selection.setFocus, typing, maxChars, Backspace, var sync, onChanged, password masking)
 *  4. Deterministic Ruffle-style Frame Trace-Diff Assertions & Reset Hygiene
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {
  AVM2_RUNTIME_MODULES,
  loadAvm1RuntimeIntoSandbox,
  loadAvm2RuntimeIntoSandbox,
} from './invariants/harness';
import { transpileSwfToAst } from '../src/utils/swfAstParser';

// ============================================================================
// Minimal Binary SWF Builder Utilities (Real SWF v8 Binary Fixtures)
// ============================================================================

class BitWriter {
  private bytes: number[] = [];
  private cur = 0;
  private bitCount = 0;

  writeBits(val: number, n: number) {
    for (let i = n - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((val >>> i) & 1);
      this.bitCount++;
      if (this.bitCount === 8) {
        this.bytes.push(this.cur);
        this.cur = 0;
        this.bitCount = 0;
      }
    }
  }

  writeSBits(val: number, n: number) {
    const mask = (1 << n) - 1;
    this.writeBits(val & mask, n);
  }

  align() {
    if (this.bitCount > 0) {
      this.bytes.push(this.cur << (8 - this.bitCount));
      this.cur = 0;
      this.bitCount = 0;
    }
  }

  toUint8Array(): Uint8Array {
    this.align();
    return new Uint8Array(this.bytes);
  }
}

function u16le(v: number): number[] {
  return [v & 0xff, (v >>> 8) & 0xff];
}

function u32le(v: number): number[] {
  return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
}

function fixed16_16(v: number): number[] {
  return u32le(Math.round(v * 65536));
}

function fixed8_8(v: number): number[] {
  return u16le(Math.round(v * 256));
}

function cstr(s: string): number[] {
  return [...Buffer.from(s, 'utf8'), 0];
}

function encodeRect(xmin: number, xmax: number, ymin: number, ymax: number): Uint8Array {
  const vals = [xmin, xmax, ymin, ymax];
  let nbits = 2;
  for (const v of vals) {
    const abs = v < 0 ? -v : v + 1;
    const needed = Math.ceil(Math.log2(Math.max(2, abs))) + 1;
    if (needed > nbits) nbits = needed;
  }
  const bw = new BitWriter();
  bw.writeBits(nbits, 5);
  bw.writeSBits(xmin, nbits);
  bw.writeSBits(xmax, nbits);
  bw.writeSBits(ymin, nbits);
  bw.writeSBits(ymax, nbits);
  return bw.toUint8Array();
}

function encodeIdentityMatrix(txTwips = 0, tyTwips = 0, scaleX?: number, scaleY?: number): Uint8Array {
  const bw = new BitWriter();
  if (scaleX !== undefined && scaleY !== undefined) {
    bw.writeBits(1, 1); // hasScale
    const sx = Math.round(scaleX * 65536);
    const sy = Math.round(scaleY * 65536);
    bw.writeBits(24, 5);
    bw.writeSBits(sx, 24);
    bw.writeSBits(sy, 24);
  } else {
    bw.writeBits(0, 1); // hasScale = 0
  }
  bw.writeBits(0, 1); // hasRotate = 0
  if (txTwips === 0 && tyTwips === 0) {
    bw.writeBits(0, 5);
  } else {
    bw.writeBits(16, 5);
    bw.writeSBits(txTwips, 16);
    bw.writeSBits(tyTwips, 16);
  }
  return bw.toUint8Array();
}

function encodeCxformWithAlpha(
  rm: number, gm: number, bm: number, am: number,
  ra: number, ga: number, ba: number, aa: number
): Uint8Array {
  const bw = new BitWriter();
  bw.writeBits(1, 1); // hasAdd
  bw.writeBits(1, 1); // hasMult
  bw.writeBits(10, 4); // nbits = 10 (-512..511)
  bw.writeSBits(rm, 10);
  bw.writeSBits(gm, 10);
  bw.writeSBits(bm, 10);
  bw.writeSBits(am, 10);
  bw.writeSBits(ra, 10);
  bw.writeSBits(ga, 10);
  bw.writeSBits(ba, 10);
  bw.writeSBits(aa, 10);
  return bw.toUint8Array();
}

function makeTag(code: number, payload: number[] | Uint8Array): Uint8Array {
  const data = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
  if (data.length < 63) {
    const out = new Uint8Array(2 + data.length);
    const hdr = (code << 6) | data.length;
    out[0] = hdr & 0xff;
    out[1] = (hdr >>> 8) & 0xff;
    out.set(data, 2);
    return out;
  }
  const out = new Uint8Array(6 + data.length);
  const hdr = (code << 6) | 0x3f;
  out[0] = hdr & 0xff;
  out[1] = (hdr >>> 8) & 0xff;
  out[2] = data.length & 0xff;
  out[3] = (data.length >>> 8) & 0xff;
  out[4] = (data.length >>> 16) & 0xff;
  out[5] = (data.length >>> 24) & 0xff;
  out.set(data, 6);
  return out;
}

function buildSwf(tags: Uint8Array[], opts: { width?: number; height?: number; fps?: number; version?: number } = {}): Uint8Array {
  const w = (opts.width || 600) * 20;
  const h = (opts.height || 400) * 20;
  const fps = opts.fps || 30;
  const version = opts.version || 8;
  const rect = encodeRect(0, w, 0, h);
  const frameCount = tags.filter((t) => ((t[0] | (t[1] << 8)) >>> 6) === 1).length || 1;
  const endTag = makeTag(0, []);
  const bgTag = makeTag(9, [0x0f, 0x17, 0x2a]);
  const allTags = [bgTag, ...tags, endTag];
  const bodyLen = rect.length + 4 + allTags.reduce((s, t) => s + t.length, 0);
  const totalLen = 8 + bodyLen;
  const out = new Uint8Array(totalLen);
  out[0] = 0x46; out[1] = 0x57; out[2] = 0x53; // FWS
  out[3] = version;
  out.set(u32le(totalLen), 4);
  let pos = 8;
  out.set(rect, pos); pos += rect.length;
  out[pos++] = 0; out[pos++] = fps; // 8.8 fixed FPS
  out[pos++] = frameCount & 0xff; out[pos++] = (frameCount >>> 8) & 0xff;
  for (const t of allTags) {
    out.set(t, pos);
    pos += t.length;
  }
  return out;
}

// ============================================================================
// AVM1 Bytecode Assembler Helpers
// ============================================================================

function actionPush(items: Array<{ t: 'str'; v: string } | { t: 'int'; v: number } | { t: 'bool'; v: boolean }>): number[] {
  const body: number[] = [];
  for (const it of items) {
    if (it.t === 'str') {
      body.push(0, ...cstr(it.v));
    } else if (it.t === 'int') {
      body.push(7, ...u32le(it.v));
    } else if (it.t === 'bool') {
      body.push(5, it.v ? 1 : 0);
    }
  }
  return [0x96, ...u16le(body.length), ...body];
}

function actionTrace(str: string): number[] {
  return [...actionPush([{ t: 'str', v: str }]), 0x26];
}

// ============================================================================
// Rich Mock SVG DOM for Node Runtime Verification
// ============================================================================

class MockSvgNode {
  tagName: string;
  nodeName: string;
  attrs: Record<string, string> = {};
  children: MockSvgNode[] = [];
  parentNode: MockSvgNode | null = null;
  textContent = '';
  style: Record<string, string> = {};
  listeners: Record<string, Function[]> = {};

  constructor(tag: string) {
    this.tagName = tag;
    this.nodeName = tag;
  }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 && i + 1 < this.parentNode.children.length ? this.parentNode.children[i + 1] : null;
  }
  get attributes() {
    return Object.entries(this.attrs).map(([name, value]) => ({ name, value }));
  }
  setAttribute(k: string, v: string) { this.attrs[k] = String(v); }
  getAttribute(k: string) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k: string) { delete this.attrs[k]; }
  appendChild(c: MockSvgNode) {
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this;
    this.children.push(c);
    return c;
  }
  removeChild(c: MockSvgNode) {
    const i = this.children.indexOf(c);
    if (i !== -1) { this.children.splice(i, 1); c.parentNode = null; }
    return c;
  }
  insertBefore(c: MockSvgNode, ref: MockSvgNode | null) {
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this;
    if (!ref) { this.children.push(c); return c; }
    const i = this.children.indexOf(ref);
    if (i === -1) this.children.push(c);
    else this.children.splice(i, 0, c);
    return c;
  }
  replaceChildren(...nodes: MockSvgNode[]) {
    for (const c of this.children) c.parentNode = null;
    this.children = [];
    for (const n of nodes) this.appendChild(n);
  }
  cloneNode(deep = false): MockSvgNode {
    const copy = new MockSvgNode(this.tagName);
    copy.attrs = { ...this.attrs };
    copy.textContent = this.textContent;
    if (deep) {
      for (const ch of this.children) copy.appendChild(ch.cloneNode(true));
    }
    return copy;
  }
  addEventListener(ev: string, fn: Function) {
    if (!this.listeners[ev]) this.listeners[ev] = [];
    this.listeners[ev].push(fn);
  }
  removeEventListener(ev: string, fn: Function) {
    if (!this.listeners[ev]) return;
    this.listeners[ev] = this.listeners[ev].filter((f) => f !== fn);
  }
  querySelector(sel: string): MockSvgNode | null {
    return this.querySelectorAll(sel)[0] || null;
  }
  querySelectorAll(sel: string): MockSvgNode[] {
    const out: MockSvgNode[] = [];
    const wantTags = sel.split(',').map((p) => p.trim().split(/\s+/).pop()!.toLowerCase());
    const walk = (n: MockSvgNode) => {
      if (wantTags.includes(n.tagName.toLowerCase())) out.push(n);
      for (const c of n.children) walk(c);
    };
    for (const c of this.children) walk(c);
    return out;
  }
  findAllByTag(tag: string): MockSvgNode[] {
    const out: MockSvgNode[] = [];
    const t = tag.toLowerCase();
    const walk = (n: MockSvgNode) => {
      if (n.tagName.toLowerCase() === t) out.push(n);
      for (const c of n.children) walk(c);
    };
    walk(this);
    return out;
  }
}

function createAvm1Sandbox() {
  const mockDoc = {
    createElementNS(_ns: string, tag: string) {
      return new MockSvgNode(tag);
    },
    createElement(tag: string) {
      return new MockSvgNode(tag);
    },
  };
  const sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, DataView, ArrayBuffer, TextDecoder, TextEncoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  loadAvm1RuntimeIntoSandbox(sandbox);
  return { ASTAVM1Runtime: sandbox.ASTAVM1Runtime, mockDoc, sb: sandbox };
}

function extractSwfVmB64(astSource: string): string {
  const m = astSource.match(/\(:swf-vm\s+"([^"]+)"\)/);
  assert.ok(m && m[1], 'Transpiled AST must contain (:swf-vm "...") payload');
  return m[1];
}

// ============================================================================
// TEST 1: Web Audio SWF Sound Engine (PCM + IMA ADPCM + StartSound + FlashSound + StopSounds)
// ============================================================================

async function testSwfSoundEngine() {
  // Sound ID 1: 16-bit LE PCM (fmt=3), 22050Hz (rateCode=2), 16-bit (1), mono (0)
  // Header flags byte: (3 << 4) | (2 << 2) | (1 << 1) | 0 = 0x3a
  const pcmSamples = 16;
  const pcmData: number[] = [];
  for (let i = 0; i < pcmSamples; i++) {
    const val = Math.round(Math.sin((i / pcmSamples) * Math.PI * 2) * 16000);
    const u = val < 0 ? val + 0x10000 : val;
    pcmData.push(u & 0xff, (u >>> 8) & 0xff);
  }
  const defineSoundPcm = makeTag(14, [
    ...u16le(1), // soundId = 1
    0x3a,        // fmt=3 (LE PCM), rate=22050, 16-bit, mono
    ...u32le(pcmSamples),
    ...pcmData,
  ]);

  // Sound ID 2: SWF 4-bit IMA ADPCM (fmt=1), 11025Hz (rateCode=1), 16-bit (1), mono (0)
  // Header flags byte: (1 << 4) | (1 << 2) | (1 << 1) | 0 = 0x16
  const adpcmBw = new BitWriter();
  adpcmBw.writeBits(2, 2); // codeSize = 2 + 2 = 4 bits
  adpcmBw.writeSBits(1200, 16); // initial sample
  adpcmBw.writeBits(10, 6);     // initial step index
  for (let i = 0; i < 8; i++) {
    adpcmBw.writeBits(i % 2 === 0 ? 3 : 11, 4); // alternating positive/negative deltas
  }
  const defineSoundAdpcm = makeTag(14, [
    ...u16le(2),
    0x16,
    ...u32le(9),
    ...adpcmBw.toUint8Array(),
  ]);

  // ExportAssets (Tag 56): export ID 1 as "beep"
  const exportTag = makeTag(56, [...u16le(1), ...u16le(1), ...cstr('beep')]);

  // StartSound (Tag 15): soundId=1, hasLoops=1 (flag 0x04), loopCount=2
  const startSoundTag = makeTag(15, [...u16le(1), 0x04, ...u16le(2)]);

  // Frame 1 DoAction:
  // trace("frame1");
  // var s = new Sound();
  // s.attachSound("beep");
  // s.setVolume(65);
  // s.setPan(-25);
  // s.start(0, 3);
  // trace("sound_started");
  const f1Actions = [
    ...actionTrace('frame1'),
    // new Sound(): push 0, push "Sound", ActionNewObject (0x40), store in var s
    ...actionPush([{ t: 'str', v: 's' }, { t: 'int', v: 0 }, { t: 'str', v: 'Sound' }]),
    0x40, // ActionNewObject
    0x1d, // ActionSetVariable (s = new Sound())
    // s.attachSound("beep"): push "beep", push 1, getVar "s", push "attachSound", ActionCallMethod (0x52), pop
    ...actionPush([{ t: 'str', v: 'beep' }, { t: 'int', v: 1 }, { t: 'str', v: 's' }]),
    0x1c, // GetVariable -> s
    ...actionPush([{ t: 'str', v: 'attachSound' }]),
    0x52, // CallMethod
    0x17, // Pop
    // s.setVolume(65)
    ...actionPush([{ t: 'int', v: 65 }, { t: 'int', v: 1 }, { t: 'str', v: 's' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'setVolume' }]),
    0x52, 0x17,
    // s.setPan(-25)
    ...actionPush([{ t: 'int', v: -25 }, { t: 'int', v: 1 }, { t: 'str', v: 's' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'setPan' }]),
    0x52, 0x17,
    // s.start(0, 3) -> stack args in AVM1 CallMethod are pushed right-to-left (loops=3, offset=0)
    ...actionPush([{ t: 'int', v: 3 }, { t: 'int', v: 0 }, { t: 'int', v: 2 }, { t: 'str', v: 's' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'start' }]),
    0x52, 0x17,
    ...actionTrace('sound_started'),
    0x00, // End
  ];

  // Frame 2 DoAction: ActionStopSounds (0x09), trace("frame2_stopped"), stop() (0x07)
  const f2Actions = [
    0x09, // ActionStopSounds
    ...actionTrace('frame2_stopped'),
    0x07, // ActionStop
    0x00,
  ];

  const swf = buildSwf([
    defineSoundPcm,
    defineSoundAdpcm,
    exportTag,
    startSoundTag,
    makeTag(12, f1Actions),
    makeTag(1, []), // ShowFrame 1
    makeTag(12, f2Actions),
    makeTag(1, []), // ShowFrame 2
  ]);

  const parsed = await transpileSwfToAst(swf.buffer.slice(swf.byteOffset, swf.byteOffset + swf.byteLength), 'sound_test.swf');
  assert.equal(parsed.success, true, `transpileSwfToAst failed: ${parsed.error}`);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const vmProg = JSON.parse(Buffer.from(vmB64, 'base64').toString('utf8'));

  assert.ok(vmProg.sn && vmProg.sn['1'] && vmProg.sn['2'], 'DefineSound IDs 1 & 2 must be serialized in vmProgram.sn');
  assert.equal(vmProg.sn['1'].fmt, 3);
  assert.equal(vmProg.sn['1'].rate, 22050);
  assert.equal(vmProg.sn['2'].fmt, 1);
  assert.equal(vmProg.sn['2'].rate, 11025);
  assert.ok(Array.isArray(vmProg.sf) && vmProg.sf[0] && vmProg.sf[0].id === 1 && vmProg.sf[0].loops === 2, 'Frame 1 StartSound must be serialized in vmProgram.sf');

  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const stage = new MockSvgNode('svg');
  const runtime = new ASTAVM1Runtime(vmB64, { engine: { vars: {}, isMuted: false } });
  runtime.mount(stage, stage);

  // Verify PCM & IMA ADPCM decoders directly produce valid non-empty Float32 waveforms
  const pcmBytes = Uint8Array.from(Buffer.from(vmProg.sn['1'].b64, 'base64'));
  const pcmWave = runtime._decodeSwfPcm(pcmBytes, true, false, true);
  assert.equal(pcmWave.length, 1);
  assert.equal(pcmWave[0].length, 16);
  assert.ok(Math.abs(pcmWave[0][4]) > 0.4, 'Decoded 16-bit PCM sine peak should exceed 0.4');

  const adpcmBytes = Uint8Array.from(Buffer.from(vmProg.sn['2'].b64, 'base64'));
  const adpcmWave = runtime._decodeSwfAdpcm(adpcmBytes, false);
  assert.equal(adpcmWave.length, 1);
  assert.equal(adpcmWave[0].length, 9);
  assert.ok(adpcmWave[0][0] > 0.03, 'Decoded SWF IMA ADPCM initial predictor sample must match');

  // Step Frame 2 (fps=30 -> 34ms)
  runtime.step(0.034);

  // Ruffle-style trace-diff check
  assert.deepEqual(Array.from(runtime._traces), ['frame1', 'sound_started', 'frame2_stopped']);

  // Sound execution log check: timeline StartSound(id=1, loops=2), FlashSound.start(id=1, vol=65, pan=-25, loops=3), ActionStopSounds
  assert.ok(
    runtime._soundLog.some((e: any) => e.op === 'start' && e.id === 1 && e.loops === 2 && e.volume === 100),
    `Expected Frame 1 StartSound event in _soundLog: ${JSON.stringify(runtime._soundLog)}`
  );
  assert.ok(
    runtime._soundLog.some((e: any) => e.op === 'start' && e.id === 1 && e.loops === 3 && e.volume === 65 && e.pan === -25),
    `Expected FlashSound.start(vol=65, pan=-25, loops=3) in _soundLog: ${JSON.stringify(runtime._soundLog)}`
  );
  assert.ok(
    runtime._soundLog.some((e: any) => e.op === 'stopAll'),
    `Expected ActionStopSounds stopAll in _soundLog: ${JSON.stringify(runtime._soundLog)}`
  );

  // Reset check: Frame 1 StartSound must replay cleanly on reset()
  runtime.reset();
  assert.ok(
    runtime._soundLog.some((e: any) => e.op === 'start' && e.id === 1 && e.loops === 2),
    'Frame 1 StartSound must replay after runtime.reset()'
  );
  runtime.destroy();
  console.log('✓ Test 1 passed: Web Audio SWF Sound Engine (PCM, IMA ADPCM, StartSound, FlashSound, ActionStopSounds, Reset)');
}

// ============================================================================
// TEST 2: Pure-SVG Visual FX (ColorTransform, Flash 8 Filters, Gradients, Bitmap Fills, Color.setRGB)
// ============================================================================

async function testPureSvgVisualFx() {
  // 1. DefineBitsLossless2 (Tag 36, ID 10): 2x2 ARGB 32-bit format=5 (premultiplied alpha)
  const rawPixels = Buffer.from([
    255, 255, 0, 0,     // opaque red
    128, 0, 128, 0,     // 50% green (premultiplied -> unpremultiplied 0,255,0,128)
    255, 0, 0, 255,     // opaque blue
    255, 255, 255, 0,   // opaque yellow
  ]);
  const zPixels = zlib.deflateSync(rawPixels);
  const defineBitmap = makeTag(36, [
    ...u16le(10), // bitmap ID 10
    5,            // format 5 = 32-bit ARGB
    ...u16le(2),  // width 2
    ...u16le(2),  // height 2
    ...zPixels,
  ]);

  // 2. DefineShape3 (Tag 32, ID 11): Fill 1 = Linear Gradient (0x10), Fill 2 = Clipped Bitmap Fill (0x41 -> ID 10)
  const shapeBounds = encodeRect(0, 2000, 0, 1000); // 100x50 px
  const gradMatrix = encodeIdentityMatrix(1000, 500, 0.06, 0.06);
  const bmpMatrix = encodeIdentityMatrix(0, 0, 20, 20);

  const shapeBody: number[] = [
    ...u16le(11),
    ...shapeBounds,
    2, // FillStyleCount = 2
    // Fill 1: Linear Gradient (0x10)
    0x10,
    ...gradMatrix,
    2, // numGradients = 2 (spreadMode=0, interp=0)
    0, 255, 0, 0, 255,     // ratio 0 -> rgba(255,0,0,1)
    255, 0, 0, 255, 255,   // ratio 255 -> rgba(0,0,255,1)
    // Fill 2: Clipped Bitmap Fill (0x41) referencing bitmap ID 10
    0x41,
    ...u16le(10),
    ...bmpMatrix,
    0, // LineStyleCount = 0
  ];

  // Shape records: 2 bits fillBits, 0 bits lineBits
  const sbw = new BitWriter();
  sbw.writeBits(2, 4); // numFillBits = 2
  sbw.writeBits(0, 4); // numLineBits = 0
  // StyleChange: moveTo(0,0), fillStyle1 = 1 (gradient)
  sbw.writeBits(0, 1); // non-edge
  sbw.writeBits(0, 1); // newStyles
  sbw.writeBits(0, 1); // lineStyle
  sbw.writeBits(1, 1); // fillStyle1
  sbw.writeBits(0, 1); // fillStyle0
  sbw.writeBits(1, 1); // moveTo
  sbw.writeBits(2, 5); // moveBits
  sbw.writeSBits(0, 2);
  sbw.writeSBits(0, 2);
  sbw.writeBits(1, 2); // fillStyle1 = 1
  // Draw 50x50 square (1000 twips) with straight edges
  const writeH = (dx: number) => {
    sbw.writeBits(1, 1); sbw.writeBits(1, 1); sbw.writeBits(10, 4); // straight, nbits=12
    sbw.writeBits(0, 1); sbw.writeBits(0, 1); // horizontal
    sbw.writeSBits(dx, 12);
  };
  const writeV = (dy: number) => {
    sbw.writeBits(1, 1); sbw.writeBits(1, 1); sbw.writeBits(10, 4);
    sbw.writeBits(0, 1); sbw.writeBits(1, 1); // vertical
    sbw.writeSBits(dy, 12);
  };
  writeH(1000); writeV(1000); writeH(-1000); writeV(-1000);
  // StyleChange: moveTo(1000,0), fillStyle1 = 2 (bitmap fill)
  sbw.writeBits(0, 1);
  sbw.writeBits(0, 1); sbw.writeBits(0, 1); sbw.writeBits(1, 1); sbw.writeBits(0, 1); sbw.writeBits(1, 1);
  sbw.writeBits(12, 5);
  sbw.writeSBits(1000, 12); sbw.writeSBits(0, 12);
  sbw.writeBits(2, 2); // fillStyle1 = 2
  writeH(1000); writeV(1000); writeH(-1000); writeV(-1000);
  // EndShapeRecord (6 zero bits)
  sbw.writeBits(0, 6);
  shapeBody.push(...sbw.toUint8Array());
  const defineShape = makeTag(32, shapeBody);

  // DefineSprite (Tag 39, ID 12) wrapping Shape 11 so `new Color(hero)` targets a MovieClip
  const spritePlace = makeTag(26, [
    0x06, // hasCharacter | hasMatrix
    ...u16le(1), // depth 1
    ...u16le(11),
    ...encodeIdentityMatrix(0, 0),
  ]);
  const defineSprite = makeTag(39, [
    ...u16le(12),
    ...u16le(1),
    ...spritePlace,
    ...makeTag(1, []),
    ...makeTag(0, []),
  ]);

  // 3. PlaceObject3 (Tag 70): places Sprite 12 at depth 1 with name "hero", ColorTransform, and 3 Flash 8 Filters (Blur, DropShadow, Glow)
  const cx = encodeCxformWithAlpha(256, 128, 128, 256, 30, 0, 0, 0);
  const filtersBytes: number[] = [
    3, // 3 filters
    // Filter 1: BlurFilter (id=1)
    1,
    ...fixed16_16(6), // blurX
    ...fixed16_16(6), // blurY
    0x08,             // passes=1
    // Filter 2: DropShadowFilter (id=0)
    0,
    0, 0, 0, 180,     // RGBA black 70%
    ...fixed16_16(4), // blurX
    ...fixed16_16(4), // blurY
    ...fixed16_16(Math.PI / 4), // 45 deg
    ...fixed16_16(5), // distance
    ...fixed8_8(1),   // strength
    0x01,             // flags
    // Filter 3: GlowFilter (id=2)
    2,
    0, 255, 255, 255, // cyan glow
    ...fixed16_16(8),
    ...fixed16_16(8),
    ...fixed8_8(1.5),
    0x01,
  ];
  const place3 = makeTag(70, [
    0x2e, // flags1: hasName(0x20) | hasColorTransform(0x08) | hasMatrix(0x04) | hasCharacter(0x02)
    0x01, // flags2: hasFilterList(0x01)
    ...u16le(1),  // depth 1
    ...u16le(12), // charId 12
    ...encodeIdentityMatrix(400, 400),
    ...cx,
    ...cstr('hero'),
    ...filtersBytes,
  ]);

  // Frame 2 DoAction: var c = new Color(hero); c.setRGB(0xff3300); trace("tinted"); stop();
  const f2Tint = [
    ...actionPush([{ t: 'str', v: 'c' }, { t: 'str', v: 'hero' }]),
    0x1c, // GetVariable hero
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'Color' }]),
    0x40, // new Color(hero)
    0x1d, // c = ...
    ...actionPush([{ t: 'int', v: 0xff3300 }, { t: 'int', v: 1 }, { t: 'str', v: 'c' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'setRGB' }]),
    0x52, 0x17,
    ...actionTrace('tinted'),
    0x07, // stop
    0x00,
  ];

  const swf = buildSwf([
    defineBitmap,
    defineShape,
    defineSprite,
    place3,
    makeTag(1, []), // ShowFrame 1
    makeTag(12, f2Tint),
    makeTag(1, []), // ShowFrame 2
  ]);

  const parsed = await transpileSwfToAst(swf.buffer.slice(swf.byteOffset, swf.byteOffset + swf.byteLength), 'fx_test.swf');
  assert.equal(parsed.success, true, `transpileSwfToAst failed: ${parsed.error}`);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const vmProg = JSON.parse(Buffer.from(vmB64, 'base64').toString('utf8'));

  // Parser verification
  assert.ok(vmProg.bm && vmProg.bm['10'], 'DefineBitsLossless2 must populate vmProgram.bm["10"]');
  assert.ok(vmProg.bm['10'].u.startsWith('data:image/png;base64,'), 'Lossless2 bitmap must encode as valid pure-JS PNG data URI');
  assert.ok(Array.isArray(vmProg.gr) && vmProg.gr.length === 1 && vmProg.gr[0].t === 'l', 'Linear gradient must be extracted into vmProgram.gr');
  assert.ok(Array.isArray(vmProg.bp) && vmProg.bp.length === 1 && vmProg.bp[0].b === 10, 'Bitmap fill pattern must reference bitmap ID 10');

  const frame1Entry = vmProg.fr[0].find((e: any) => e.n === 'hero');
  assert.ok(frame1Entry, 'PlaceObject3 hero placement must exist in Frame 1');
  assert.ok(Array.isArray(frame1Entry.cx) && frame1Entry.cx[1] === 128 && frame1Entry.cx[4] === 30, 'Full RGB ColorTransform must be preserved');
  assert.ok(Array.isArray(frame1Entry.fl) && frame1Entry.fl.length === 3, 'All 3 Flash 8 surface filters must be parsed');
  assert.deepEqual(frame1Entry.fl.map((f: any) => f.t), ['bl', 'ds', 'gl']);

  // Runtime SVG DOM verification
  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const stage = new MockSvgNode('svg');
  const runtime = new ASTAVM1Runtime(vmB64, { engine: { vars: {} } });
  runtime.mount(stage, stage);

  const defs = stage.findAllByTag('defs')[0];
  assert.ok(defs, 'Mounted stage must contain <defs>');
  const grads = defs.findAllByTag('linearGradient');
  assert.equal(grads.length, 1, 'Linear gradient def must be installed in <defs>');
  assert.equal(grads[0].findAllByTag('stop').length, 2, 'Gradient must contain 2 <stop> elements');

  const patterns = defs.findAllByTag('pattern');
  assert.equal(patterns.length, 1, 'Bitmap fill <pattern> must be installed in <defs>');
  const patImg = patterns[0].findAllByTag('image')[0];
  assert.ok(patImg && patImg.getAttribute('href')?.startsWith('data:image/png;base64,'), '<pattern><image> must carry validated PNG data URI');

  const filters = defs.findAllByTag('filter');
  assert.ok(filters.length >= 1, 'PlaceObject3 ColorTransform + Filters must generate SVG <filter>');
  const fxFilter = filters[0];
  assert.ok(fxFilter.findAllByTag('feColorMatrix').length >= 1, 'RGB ColorTransform must emit <feColorMatrix>');
  assert.ok(fxFilter.findAllByTag('feGaussianBlur').length >= 2, 'BlurFilter + GlowFilter must emit <feGaussianBlur>');
  assert.ok(fxFilter.findAllByTag('feDropShadow').length >= 1, 'DropShadowFilter must emit <feDropShadow>');
  assert.ok(fxFilter.findAllByTag('feMerge').length >= 1, 'GlowFilter must emit <feMerge>');

  const heroClip = runtime.rootClip._childrenByDepth.get(1)?.obj;
  assert.ok(heroClip, 'hero clip must exist at depth 1');
  const initialFilterAttr = heroClip.svgEl.getAttribute('filter');
  assert.ok(initialFilterAttr && initialFilterAttr.startsWith('url(#avm1-fx-'), 'hero clip must apply SVG filter URL');

  // Step to Frame 2 -> new Color(hero).setRGB(0xff3300) updates SVG filter live
  runtime.step(0.034);
  assert.deepEqual(Array.from(runtime._traces), ['tinted']);
  const updatedFilterAttr = heroClip.svgEl.getAttribute('filter');
  assert.ok(updatedFilterAttr && updatedFilterAttr !== initialFilterAttr, 'new Color(hero).setRGB() must generate and apply updated <feColorMatrix> filter');

  // Reset must NOT duplicate <linearGradient> or <pattern> defs
  runtime.reset();
  const defsAfterReset = stage.findAllByTag('defs')[0];
  assert.equal(defsAfterReset.findAllByTag('linearGradient').length, 1, 'Reset must not duplicate <linearGradient> defs');
  assert.equal(defsAfterReset.findAllByTag('pattern').length, 1, 'Reset must not duplicate <pattern> defs');

  runtime.destroy();
  console.log('✓ Test 2 passed: Pure-SVG Visual FX (RGB ColorTransform, Blur/DropShadow/Glow Filters, Gradients, Bitmap Fills, Color.setRGB)');
}

// ============================================================================
// TEST 3: Interactive Editable DefineEditText Fields
// ============================================================================

async function testInteractiveEditText() {
  // DefineEditText (Tag 37, ID 20):
  // flags1: hasText(0x80) | wordWrap(0x40) | multiline(0x20)=0 | password(0x10)=0 | readOnly(0x08)=0 | hasTextColor(0x04) | hasMaxLength(0x02) | hasFont(0x01)=0
  // -> 0x80 | 0x40 | 0x04 | 0x02 = 0xc6
  // flags2: border(0x08) = 0x08
  const bounds = encodeRect(0, 3200, 0, 640); // 160x32 px
  const editTextTag = makeTag(37, [
    ...u16le(20),
    ...bounds,
    0xc6, // hasText, wordWrap, hasTextColor, hasMaxLength (editable: readOnly=0)
    0x08, // border=1
    248, 250, 252, 255, // RGBA text color (comes before MaxLength in SWF spec)
    ...u16le(6),        // maxLength = 6
    ...cstr('answer'),  // variableName
    ...cstr('Hi'),      // initialText
  ]);

  const placeEdit = makeTag(26, [
    0x26, // hasName | hasMatrix | hasCharacter
    ...u16le(1),  // depth 1
    ...u16le(20), // charId 20
    ...encodeIdentityMatrix(200, 200),
    ...cstr('inputBox'),
  ]);

  // Frame 1 DoAction: Selection.setFocus(inputBox); stop();
  const f1Focus = [
    ...actionPush([{ t: 'str', v: 'inputBox' }]),
    0x1c, // GetVariable inputBox
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'Selection' }]),
    0x1c, // GetVariable Selection
    ...actionPush([{ t: 'str', v: 'setFocus' }]),
    0x52, 0x17,
    0x07, // stop
    0x00,
  ];

  const swf = buildSwf([
    editTextTag,
    placeEdit,
    makeTag(12, f1Focus),
    makeTag(1, []),
  ]);

  const parsed = await transpileSwfToAst(swf.buffer.slice(swf.byteOffset, swf.byteOffset + swf.byteLength), 'edittext_test.swf');
  assert.equal(parsed.success, true, `transpileSwfToAst failed: ${parsed.error}`);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const vmProg = JSON.parse(Buffer.from(vmB64, 'base64').toString('utf8'));

  assert.ok(vmProg.et && vmProg.et['20'], 'DefineEditText ID 20 must be in vmProgram.et');
  assert.equal(vmProg.et['20'].ed, 1, 'Editable flag (ed=1) must be preserved');
  assert.equal(vmProg.et['20'].bd, 1, 'Border flag (bd=1) must be preserved');
  assert.equal(vmProg.et['20'].mx, 6, 'maxLength (mx=6) must be preserved');
  assert.equal(vmProg.et['20'].v, 'answer', 'Variable binding must be preserved');

  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const stage = new MockSvgNode('svg');
  const runtime = new ASTAVM1Runtime(vmB64, { engine: { vars: {} } });
  runtime.mount(stage, stage);

  const tf = runtime.rootClip._childrenByDepth.get(1)?.obj;
  assert.ok(tf && tf._isTextField && tf._editable, 'Mounted EditText must be an editable AVM1TextField');
  assert.equal(runtime._global.Selection.getFocus(), 'inputBox', 'Selection.setFocus(inputBox) must focus inputBox');
  assert.ok(tf.bgRect && tf.bgRect.tagName === 'rect', 'Editable field must render SVG hit/border <rect>');
  assert.ok(tf.caretEl && tf.caretEl.getAttribute('display') !== 'none', 'Focused editable field must display SVG <line> caret');

  // Attach onChanged listener
  const changeLog: string[] = [];
  runtime._setMember(tf, 'onChanged', () => changeLog.push(tf.text));

  // Type '!', 'A', 'B', 'C', 'D', 'E' -> clamped at maxChars = 6 ("Hi!ABC")
  for (const ch of ['!', 'A', 'B', 'C', 'D', 'E']) {
    runtime.handleForwardedKeyEvent('keydown', { key: ch, code: `Key${ch.toUpperCase()}`, keyCode: ch.charCodeAt(0) });
  }
  assert.equal(tf.text, 'Hi!ABC', 'maxChars=6 must clamp typed input to 6 characters');
  assert.equal(runtime.rootClip._vars.answer, 'Hi!ABC', 'Editable field must sync to parent variable "answer"');

  // Backspace removes last char -> "Hi!AB"
  runtime.handleForwardedKeyEvent('keydown', { key: 'Backspace', code: 'Backspace', keyCode: 8 });
  assert.equal(tf.text, 'Hi!AB', 'Backspace must delete last character');
  assert.equal(runtime.rootClip._vars.answer, 'Hi!AB');
  assert.deepEqual(changeLog, ['Hi!', 'Hi!A', 'Hi!AB', 'Hi!ABC', 'Hi!AB'], 'onChanged must fire on every real mutation');

  // Password masking must render bullets while preserving real text value
  runtime._setMember(tf, 'password', true);
  assert.equal(tf.textEl.textContent, '•••••', 'Password mode must mask SVG <text> with bullets');
  assert.equal(tf.text, 'Hi!AB', 'Password mode must preserve underlying tf.text value');

  // Escape blurs field and hides caret
  runtime.handleForwardedKeyEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27 });
  assert.equal(runtime._global.Selection.getFocus(), null, 'Escape must blur focused TextField');
  assert.equal(tf.caretEl.getAttribute('display'), 'none', 'Blurred TextField must hide SVG caret');

  runtime.destroy();
  console.log('✓ Test 3 passed: Interactive Editable DefineEditText (Focus, Caret, Typing, maxChars, Backspace, Var Sync, onChanged, Password Masking)');
}

// ============================================================================
// TEST 4: Decoupled Universal Media Input Route (player-gestures.ast -> site-gestures.js -> Independent Media Sink)
// ============================================================================

async function testDecoupledMediaInputRoute() {
  const gesturesSrc = fs.readFileSync(path.resolve('static/player/site-gestures.js'), 'utf8');
  const gesturesCompoundSrc = fs.readFileSync(path.resolve('static/player/site-gestures-compound.js'), 'utf8');
  const gesturesDragSrc = fs.readFileSync(path.resolve('static/player/site-gestures-drag.js'), 'utf8');
  const gesturesKeyboardSrc = fs.readFileSync(path.resolve('static/player/site-gestures-keyboard.js'), 'utf8');
  const gesturesInputSrc = fs.readFileSync(path.resolve('static/player/site-gestures-input.js'), 'utf8');
  const gesturesProfileSrc = fs.readFileSync(path.resolve('static/player/site-gestures-profile.js'), 'utf8');
  const gesturesAstSrc = fs.readFileSync(path.resolve('static/player/player-gestures.ast'), 'utf8');

  // 1. Static independence invariant: site-gestures.js, site-gestures-keyboard.js and site-gestures-input.js must have ZERO hardcoded Flash/AVM1 references
  assert.equal(/avm1|swf/i.test(gesturesSrc), false, 'site-gestures.js must be 100% media-agnostic (no swf/avm1 coupling)');
  assert.equal(/_avm1Vm|ASTAVM1Runtime/i.test(gesturesKeyboardSrc), false, 'site-gestures-keyboard.js must have zero hardcoded _avm1Vm coupling');
  assert.equal(/_avm1Vm|ASTAVM1Runtime/i.test(gesturesInputSrc), false, 'site-gestures-input.js must have zero hardcoded _avm1Vm coupling');

  const windowListeners: Record<string, Function[]> = {};
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
    querySelector: () => null,
    getElementById: () => null,
  };
  const sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Float32Array, Int16Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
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

  vm.runInNewContext(gesturesProfileSrc, sandbox);
  vm.runInNewContext(gesturesCompoundSrc, sandbox);
  vm.runInNewContext(gesturesDragSrc, sandbox);
  vm.runInNewContext(gesturesKeyboardSrc, sandbox);
  vm.runInNewContext(gesturesInputSrc, sandbox);
  vm.runInNewContext(gesturesSrc, sandbox);
  loadAvm1RuntimeIntoSandbox(sandbox);

  const stageSvg = new MockSvgNode('svg');
  (stageSvg as any).hasAttribute = (k: string) => Object.prototype.hasOwnProperty.call(stageSvg.attrs, k);
  (stageSvg as any).getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 400 });
  (stageSvg as any).createSVGPoint = () => ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } });
  (stageSvg as any).getScreenCTM = () => ({ inverse: () => ({}) });
  (stageSvg as any).closest = () => null;
  (stageSvg as any).querySelector = () => null;

  const engine: any = { vars: {}, scene: { id: 'swf-route-test', gestures: [] }, progress: 0 };
  const gestures = new sandbox.ASTDirectGestureSubsystem(engine);
  gestures.stageSvg = stageSvg;
  gestures._parsePlayerGesturesAST(gesturesAstSrc);
  gestures.setupEventListeners();

  // Verify (:media-routes ...) parsed from player-gestures.ast
  const caps = gestures.getCapabilities();
  assert.ok(Array.isArray(caps.mediaRoutes) && caps.mediaRoutes.length >= 8, 'player-gestures.ast (:media-routes ...) must parse into capabilities');
  assert.equal(engine.gestures, gestures, 'engine.gestures must expose universal gesture bus');

  // Snapshot window listener count before mounting ASTAVM1Runtime
  const keydownCountBefore = (windowListeners.keydown || []).length;

  const progB64 = Buffer.from(
    JSON.stringify({ v: 1, swfVer: 8, fps: 30, w: 600, h: 400, bg: '#050816', fc: 1, l: [], sh: {}, et: {}, bt: {}, sp: {}, exp: {}, bc: [], fr: [[]], ac: [] })
  ).toString('base64');
  const runtime = new sandbox.ASTAVM1Runtime(progB64, { engine });
  runtime.mount(stageSvg, stageSvg);

  // Verify ZERO duplicate window listeners added by ASTAVM1Runtime
  assert.equal((windowListeners.keydown || []).length, keydownCountBefore, 'ASTAVM1Runtime must attach ZERO duplicate window keydown listeners when hosted on site-gestures.js');
  assert.equal(runtime._standaloneListenersBound, false, 'ASTAVM1Runtime must subscribe to gesture bus instead of standalone listeners');
  assert.equal(gestures.hasActiveMediaInputSink('key-down'), true, 'Universal gesture bus must report active media input sink');

  // 2. Route keydown, pointermove, pointerdown, wheel, and blur exclusively through site-gestures.js!
  let wheelTotal = 0;
  let mouseDownHits = 0;
  runtime._global.Mouse.addListener({
    onMouseDown() { mouseDownHits++; },
    onMouseWheel(d: number) { wheelTotal += d; },
  });

  let prevented = false;
  gestures.handleKeyDown({ code: 'ArrowRight', key: 'ArrowRight', keyCode: 39, target: stageSvg, preventDefault() { prevented = true; } });
  assert.equal(runtime._global.Key.isDown(39), true, 'ArrowRight must route through site-gestures.js to AVM1 sink');
  assert.equal(prevented, true, 'Capture keys from player-gestures.ast must call preventDefault()');

  gestures.handlePointerMove({ clientX: 150, clientY: 220, target: stageSvg });
  gestures.handlePointerDown({ clientX: 150, clientY: 220, target: stageSvg, preventDefault() {} });
  assert.equal(mouseDownHits, 1, 'PointerDown must route through site-gestures.js to AVM1 sink');

  gestures.handleWheel({ deltaY: -120 });
  assert.equal(wheelTotal, 3, 'Wheel must route through site-gestures.js to AVM1 sink');

  // 3. Whiteboard Pen Mode must gate pointer & wheel away from media sink
  gestures.isPenActive = true;
  gestures.handleWheel({ deltaY: -120 });
  assert.equal(wheelTotal, 3, 'Whiteboard pen mode must gate wheel away from media sink');
  gestures.isPenActive = false;

  // 4. Window blur must route release-all and clear held keys
  gestures.handleWindowBlur();
  assert.equal(runtime._global.Key.isDown(39), false, 'Blur must route release-all through site-gestures.js');

  // 5. External bridge dispatch (e.g., parent iframe -> ast-bridge-cartridge -> site-gestures)
  gestures.dispatchExternalMediaInput('key-down', { code: 'Space', key: ' ', keyCode: 32 });
  assert.equal(runtime._global.Key.isDown(32), true, 'dispatchExternalMediaInput must deliver parent-bridged keys to active sink');
  gestures.dispatchExternalMediaInput('release-all', {});
  assert.equal(runtime._global.Key.isDown(32), false);

  // 6. Destroy cleanly unregisters sink from universal bus
  runtime.destroy();
  assert.equal(gestures.hasActiveMediaInputSink(), false, 'destroy() must unregister media sink cleanly');
  console.log('✓ Test 4 passed: Decoupled Universal Media Input Route (player-gestures.ast -> site-gestures.js -> Independent Media Sink)');
}

// ============================================================================
// TEST 5: General-Purpose AVM1 Spec Compliance
//   - ActionWith timeline/target scoping (stop/gotoAndStop inside with(child) never freezes _root)
//   - Relative ".." / "../" / "../:var" / ":local" / "/child" target & variable paths
//   - Function base_clip (fn._defClip) vs `this` scoping on child.onEnterFrame
//   - AS2 ActionExtends + super() constructor + super.method()
//   - Flash Array.sort(flags), numeric attachMovie(lnk, 0, depth), unknown frame label no-op, SWF 5 undefined == 0
// ============================================================================

async function testAvm1CoreSpecCompliance() {
  const { ASTAVM1Runtime } = createAvm1Sandbox();

  const actionWith = (body: number[]): number[] => [0x94, 0x02, 0x00, ...u16le(body.length), ...body];
  const actionDefFn = (name: string, params: string[], body: number[]): number[] => {
    const hdr = [...cstr(name), ...u16le(params.length)];
    for (const p of params) hdr.push(...cstr(p));
    hdr.push(...u16le(body.length));
    return [0x9b, ...u16le(hdr.length), ...hdr, ...body];
  };
  const actionGotoFrame = (frame0: number): number[] => [0x81, 0x02, 0x00, ...u16le(frame0)];
  const actionSetTarget = (name: string): number[] => {
    const payload = cstr(name);
    return [0x8b, ...u16le(payload.length), ...payload];
  };

  // Sprite 10 (childClip): 2 frames; Frame 2 runs tellTarget("..") { play(); }, "../:fromChild" = 42, ":ownLocal" = 7
  const childF2Bytecode = [
    ...actionSetTarget('..'),
    0x06, // ActionPlay on _parent (_root)
    ...actionSetTarget(''),
    ...actionPush([{ t: 'str', v: '../:fromChild' }, { t: 'int', v: 42 }]),
    0x1d, // ActionSetVariable
    ...actionPush([{ t: 'str', v: ':ownLocal' }, { t: 'int', v: 7 }]),
    0x1d, // ActionSetVariable
    0x07, // ActionStop on childClip
    0x00,
  ];

  const onEfBody = [
    // rootCount = rootCount + 1
    ...actionPush([{ t: 'str', v: 'rootCount' }, { t: 'str', v: 'rootCount' }]),
    0x1c,
    ...actionPush([{ t: 'int', v: 1 }]),
    0x47,
    0x1d,
    // this._x = this._x + 5
    ...actionPush([{ t: 'str', v: 'this' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: '_x' }, { t: 'str', v: 'this' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: '_x' }]),
    0x4e,
    ...actionPush([{ t: 'int', v: 5 }]),
    0x47,
    0x4f,
    // if (rootCount == 3) gotoAndStop(2)
    ...actionPush([{ t: 'str', v: 'rootCount' }]),
    0x1c,
    ...actionPush([{ t: 'int', v: 3 }]),
    0x49,
    0x12,
    0x9d, 0x02, 0x00, ...u16le(5),
    ...actionGotoFrame(1), // 0-based 1 => Frame 2 on _root (fn._defClip)
    0x00,
  ];

  const rootF1Bytecode = [
    // with (childClip) { gotoAndStop(2); }
    ...actionPush([{ t: 'str', v: 'childClip' }]),
    0x1c,
    ...actionWith([
      ...actionGotoFrame(1), // 0-based 1 => frame 2 on childClip ONLY
    ]),
    // gotoAndStop("nonexistent_label") -> must be a no-op (must NOT pause _root)
    0x8c, ...u16le('nonexistent_label'.length + 1), ...cstr('nonexistent_label'),
    // rootCount = 0
    ...actionPush([{ t: 'str', v: 'rootCount' }, { t: 'int', v: 0 }]),
    0x1d,
    // childClip.onEnterFrame = function() { ... }
    ...actionPush([{ t: 'str', v: 'childClip' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'onEnterFrame' }]),
    ...actionDefFn('', [], onEfBody),
    0x4f,
    // sorted = [10, 2, 30, 5]; sorted.sort(18) (NUMERIC|DESCENDING)
    ...actionPush([{ t: 'str', v: 'sorted' }, { t: 'int', v: 5 }, { t: 'int', v: 30 }, { t: 'int', v: 2 }, { t: 'int', v: 10 }, { t: 'int', v: 4 }]),
    0x42,
    0x1d,
    ...actionPush([{ t: 'int', v: 18 }, { t: 'int', v: 1 }, { t: 'str', v: 'sorted' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'sort' }]),
    0x52, 0x17,
    // idxArr = [30, 10, 20].sort(24) (NUMERIC|RETURNINDEXEDARRAY)
    ...actionPush([{ t: 'str', v: 'idxArr' }, { t: 'int', v: 24 }, { t: 'int', v: 1 }, { t: 'int', v: 20 }, { t: 'int', v: 10 }, { t: 'int', v: 30 }, { t: 'int', v: 3 }]),
    0x42,
    ...actionPush([{ t: 'str', v: 'sort' }]),
    0x52,
    0x1d,
    // attachMovie("dotSym", 0, 1)
    ...actionPush([{ t: 'int', v: 1 }, { t: 'int', v: 0 }, { t: 'str', v: 'dotSym' }, { t: 'int', v: 3 }, { t: 'str', v: 'attachMovie' }]),
    0x3d, 0x17,
    0x00,
  ];

  const prog1 = {
    v: 1, swfVer: 6, fps: 30, w: 400, h: 300, bg: '#000000', fc: 2,
    l: [{ frame: 2, name: 'gameplay' }],
    sh: {}, et: {}, bt: {},
    sp: {
      10: { fc: 2, l: [], fr: [[], []], ac: [{ f: 2, b64: Buffer.from(childF2Bytecode).toString('base64') }] },
      11: { fc: 1, l: [], fr: [[]], ac: [] },
    },
    exp: { dotSym: 11 },
    fr: [
      [{ d: 1, c: 10, n: 'childClip', m: [1, 0, 0, 1, 10, 20] }],
      [{ d: 1, c: 10, n: 'childClip', m: [1, 0, 0, 1, 10, 20] }],
    ],
    ac: [{ f: 1, b64: Buffer.from(rootF1Bytecode).toString('base64') }],
  };

  const stage1 = new MockSvgNode('svg');
  const rt1 = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog1)).toString('base64'), { engine: { vars: {} } });
  rt1.mount(stage1, stage1);

  const child1 = rt1.rootClip.getChildByName('childClip');
  assert.ok(child1, 'childClip must exist');
  assert.equal(child1._currentframe, 2, 'with(childClip) { gotoAndStop(2) } must move childClip to frame 2');
  assert.equal(rt1.rootClip._currentframe, 1, 'with(childClip) { gotoAndStop(2) } and unknown label must NOT jump _root');
  assert.equal(rt1.rootClip._playing, true, 'tellTarget("..") { play() } + unknown label no-op must leave _root playing');
  assert.equal(rt1.rootClip._vars.fromChild, 42, 'Relative "../:fromChild" from childClip must write to _root.fromChild');
  assert.equal(child1._vars.ownLocal, 7, 'Relative ":ownLocal" must write to childClip itself, not _root');
  assert.equal(rt1._resolveTargetPath('/childClip', rt1.rootClip), child1, 'Absolute slash path "/childClip" must resolve');
  assert.equal(rt1._resolveTargetPath('..', child1), rt1.rootClip, 'Relative ".." path must resolve to _parent');
  assert.deepEqual(rt1.rootClip._vars.sorted, [30, 10, 5, 2], 'Array.sort(NUMERIC | DESCENDING) must sort numerically descending');
  assert.deepEqual(rt1.rootClip._vars.idxArr, [1, 2, 0], 'Array.sort(NUMERIC | RETURNINDEXEDARRAY) must return sorted indices');
  const zeroClip = rt1.rootClip.getChildByName('0');
  assert.ok(zeroClip && zeroClip._name === '0', 'attachMovie("dotSym", 0, 1) must preserve numeric name "0"');

  rt1.rootClip.stop();
  rt1.stepOneSwfFrame();
  rt1.stepOneSwfFrame();
  assert.equal(rt1.rootClip._vars.rootCount, 2, 'Root-defined child.onEnterFrame must increment _root.rootCount');
  assert.equal(child1._x, 20, 'this._x inside child.onEnterFrame must still mutate childClip._x (10 + 5 + 5)');
  assert.equal(rt1.rootClip._currentframe, 1);
  rt1.stepOneSwfFrame();
  assert.equal(rt1.rootClip._vars.rootCount, 3);
  assert.equal(rt1.rootClip._currentframe, 2, 'Unqualified gotoAndStop(2) in root-defined child.onEnterFrame must jump _root to frame 2');
  assert.equal(rt1.getDebugReport().avm1Faults.runtimeErrors.length, 0, 'Zero AVM1 runtime errors expected');
  rt1.destroy();

  // 2) AS2 ActionExtends + super() constructor + super.greet() + SWF 5 undefined == 0 loose equality
  const baseCtorBody = [
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'baseVal' }, { t: 'str', v: 'v' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 2 }]), 0x0c,
    0x4f,
    0x00,
  ];
  const baseGreetBody = [
    ...actionPush([{ t: 'str', v: 'hello:' }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'baseVal' }]), 0x4e,
    0x47,
    0x3e,
    0x00,
  ];
  const subCtorBody = [
    ...actionPush([{ t: 'str', v: 'v' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'super' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '' }]),
    0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'subVal' }, { t: 'int', v: 0 }, { t: 'str', v: 'super' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'greet' }]),
    0x52,
    0x4f,
    0x00,
  ];
  const as2TestBytecode = [
    ...actionDefFn('Base', ['v'], baseCtorBody),
    ...actionPush([{ t: 'str', v: 'Base' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'prototype' }]), 0x4e,
    ...actionPush([{ t: 'str', v: 'greet' }]),
    ...actionDefFn('', [], baseGreetBody),
    0x4f,
    ...actionDefFn('Sub', ['v'], subCtorBody),
    ...actionPush([{ t: 'str', v: 'Sub' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'Base' }]), 0x1c,
    0x69,
    ...actionPush([{ t: 'str', v: 'inst' }, { t: 'int', v: 21 }, { t: 'int', v: 1 }, { t: 'str', v: 'Sub' }]),
    0x40,
    0x1d,
    ...actionPush([{ t: 'str', v: 'eqZero' }, { t: 'str', v: 'undefVar' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 0 }]),
    0x49,
    0x1d,
    0x00,
  ];
  const prog2 = {
    v: 1, swfVer: 5, fps: 30, w: 320, h: 240, bg: '#000000', fc: 1,
    l: [], sh: {}, et: {}, bt: {}, sp: {}, exp: {},
    fr: [[]],
    ac: [{ f: 1, b64: Buffer.from(as2TestBytecode).toString('base64') }],
  };
  const stage2 = new MockSvgNode('svg');
  const rt2 = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog2)).toString('base64'), { engine: { vars: {} } });
  rt2.mount(stage2, stage2);
  assert.equal(rt2.rootClip._vars.inst.baseVal, 42, 'AS2 super(21) must invoke Base constructor with `this = inst`');
  assert.equal(rt2.rootClip._vars.inst.subVal, 'hello:42', 'AS2 super.greet() must invoke Base.prototype.greet with `this = inst`');
  assert.equal(rt2.rootClip._vars.eqZero, true, 'SWF <= 5 ActionEquals2 must treat undefined == 0 as true');
  assert.equal(rt2.getDebugReport().avm1Faults.runtimeErrors.length, 0);
  rt2.destroy();

  console.log('✓ Test 5 passed: General-Purpose AVM1 Spec Compliance (ActionWith, relative ../ paths, base_clip scoping, AS2 super, Array.sort flags, SWF 5 equality)');
}

// ============================================================================
// TEST 6: Extended AVM1 Compliance (addProperty, ActionCastOp on MC, ActionCallFunction super,
//         ActionTry catch/return, with-closure capture, createTextField, getInstanceAtDepth, runtimeSnapshot)
// ============================================================================

async function testAvm1ExtendedCompliance() {
  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const actionDefFn = (name: string, params: string[], body: number[]): number[] => {
    const header = [
      ...cstr(name),
      ...u16le(params.length),
      ...params.flatMap((p) => cstr(p)),
      ...u16le(body.length),
    ];
    return [0x9b, ...u16le(header.length), ...header, ...body];
  };

  // Build ActionTry helper (flags: 0x01=catch, 0x02=finally, 0x04=catchInReg)
  const actionTry = (flags: number, catchTarget: string | number, tryBody: number[], catchBody: number[], finBody: number[]): number[] => {
    const hdr = [
      flags,
      ...u16le(tryBody.length),
      ...u16le(catchBody.length),
      ...u16le(finBody.length),
      ...(typeof catchTarget === 'number' ? [catchTarget] : cstr(catchTarget)),
    ];
    return [0x8f, ...u16le(hdr.length), ...hdr, ...tryBody, ...catchBody, ...finBody];
  };

  // 1) addProperty getter/setter on registered MovieClip subclass + ActionCastOp(Actor, mc) + createTextField + getInstanceAtDepth
  const actorCtorBody = [
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_hp' }, { t: 'int', v: 10 }]),
    0x4f,
    0x00,
  ];
  const getHpBody = [
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_hp' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 10 }]), 0x0c,
    0x3e,
    0x00,
  ];
  const setHpBody = [
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_hp' }, { t: 'str', v: 'v' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 1 }]), 0x0a,
    0x4f,
    0x00,
  ];

  // ActionCallFunction("super", [7]) inside ChildCtor extending ParentCtor
  const parentCtorBody = [
    ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'pVal' }, { t: 'str', v: 'n' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 3 }]), 0x0c,
    0x4f,
    0x00,
  ];
  const childCtorBody = [
    ...actionPush([{ t: 'str', v: 'n' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'super' }]),
    0x3d, 0x17, // ActionCallFunction("super", [n])
    0x00,
  ];

  // ActionTry inside function: throw "boom", catch(err) { caughtMsg = err; return "caught:" + err; } finally { finRan = true; }
  const tryBody = [
    ...actionPush([{ t: 'str', v: 'boom' }]),
    0x2a, // ActionThrow
  ];
  const catchBody = [
    ...actionPush([{ t: 'str', v: 'caughtMsg' }, { t: 'str', v: 'err' }]), 0x1c,
    0x1d,
    ...actionPush([{ t: 'str', v: 'caught:' }, { t: 'str', v: 'err' }]), 0x1c,
    0x47,
    0x3e, // ActionReturn
  ];
  const finBody = [
    ...actionPush([{ t: 'str', v: 'finRan' }, { t: 'int', v: 1 }]),
    0x1d,
  ];
  const testTryFnBody = [
    ...actionTry(0x03, 'err', tryBody, catchBody, finBody),
    ...actionPush([{ t: 'str', v: 'unreachable' }]),
    0x3e,
  ];

  // with (actorMc) { function readTag() { return secretTag; } }
  const readTagFnBody = [
    ...actionPush([{ t: 'str', v: 'secretTag' }]), 0x1c,
    0x3e,
  ];
  const withClosureBlock = [
    ...actionDefFn('readTag', [], readTagFnBody),
  ];

  const mainBytecode = [
    // Define Actor extends MovieClip + addProperty("hp", getHp, setHp) + Object.registerClass("actorSym", Actor)
    ...actionDefFn('Actor', [], actorCtorBody),
    ...actionPush([{ t: 'str', v: 'Actor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'MovieClip' }]), 0x1c,
    0x69, // ActionExtends
    ...actionDefFn('OtherClass', [], [0x00]),
    ...actionDefFn('', ['v'], setHpBody),
    ...actionDefFn('', [], getHpBody),
    ...actionPush([{ t: 'str', v: 'hp' }, { t: 'int', v: 3 }, { t: 'str', v: 'Actor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'prototype' }]), 0x4e,
    ...actionPush([{ t: 'str', v: 'addProperty' }]),
    0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'Actor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'actorSym' }, { t: 'int', v: 2 }, { t: 'str', v: 'Object' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'registerClass' }]),
    0x52, 0x17,

    // actorMc = attachMovie("actorSym", "a1", 5)
    ...actionPush([{ t: 'str', v: 'actorMc' }, { t: 'int', v: 5 }, { t: 'str', v: 'a1' }, { t: 'str', v: 'actorSym' }, { t: 'int', v: 3 }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'attachMovie' }]),
    0x52,
    0x1d,

    // hpBefore = actorMc.hp; actorMc.hp = 4; hpAfter = actorMc.hp
    ...actionPush([{ t: 'str', v: 'hpBefore' }, { t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'hp' }]), 0x4e,
    0x1d,
    ...actionPush([{ t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'hp' }, { t: 'int', v: 4 }]),
    0x4f,
    ...actionPush([{ t: 'str', v: 'hpAfter' }, { t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'hp' }]), 0x4e,
    0x1d,

    // castOk = Actor(actorMc); castFail = OtherClass(actorMc)
    ...actionPush([{ t: 'str', v: 'castOk' }, { t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'Actor' }]), 0x1c,
    0x2b, // ActionCastOp
    0x1d,
    ...actionPush([{ t: 'str', v: 'castFail' }, { t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'OtherClass' }]), 0x1c,
    0x2b, // ActionCastOp
    0x1d,

    // atDepth = getInstanceAtDepth(5); ver = getSWFVersion()
    ...actionPush([{ t: 'str', v: 'atDepth' }, { t: 'int', v: 5 }, { t: 'int', v: 1 }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'getInstanceAtDepth' }]),
    0x52, 0x1d,
    ...actionPush([{ t: 'str', v: 'ver' }, { t: 'int', v: 0 }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'getSWFVersion' }]),
    0x52, 0x1d,

    // hud = createTextField("hudTxt", 9, 10, 20, 120, 24); hud.text = "READY"
    ...actionPush([{ t: 'str', v: 'hud' }, { t: 'int', v: 24 }, { t: 'int', v: 120 }, { t: 'int', v: 20 }, { t: 'int', v: 10 }, { t: 'int', v: 9 }, { t: 'str', v: 'hudTxt' }, { t: 'int', v: 6 }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'createTextField' }]),
    0x52, 0x1d,
    ...actionPush([{ t: 'str', v: 'hud' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'text' }, { t: 'str', v: 'READY' }]),
    0x4f,

    // ParentCtor / ChildCtor using ActionCallFunction("super", [7])
    ...actionDefFn('ParentCtor', ['n'], parentCtorBody),
    ...actionDefFn('ChildCtor', ['n'], childCtorBody),
    ...actionPush([{ t: 'str', v: 'ChildCtor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'ParentCtor' }]), 0x1c,
    0x69,
    ...actionPush([{ t: 'str', v: 'childObj' }, { t: 'int', v: 7 }, { t: 'int', v: 1 }, { t: 'str', v: 'ChildCtor' }]),
    0x40, 0x1d,

    // ActionTry catch + finally + return propagation
    ...actionDefFn('runTry', [], testTryFnBody),
    ...actionPush([{ t: 'str', v: 'tryResult' }, { t: 'int', v: 0 }, { t: 'str', v: 'runTry' }]),
    0x3d, 0x1d,

    // actorMc.secretTag = 'ghost_ok'; with (actorMc) { function readTag() { return secretTag; } }; tagOut = readTag();
    ...actionPush([{ t: 'str', v: 'actorMc' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'secretTag' }, { t: 'str', v: 'ghost_ok' }]),
    0x4f,
    ...actionPush([{ t: 'str', v: 'actorMc' }]), 0x1c,
    0x94, 0x02, 0x00, ...u16le(withClosureBlock.length), ...withClosureBlock,
    ...actionPush([{ t: 'str', v: 'tagOut' }, { t: 'int', v: 0 }, { t: 'str', v: 'readTag' }]),
    0x3d, 0x1d,
    0x00,
  ];

  const prog = {
    v: 1, swfVer: 8, fps: 30, w: 320, h: 240, bg: '#000000', fc: 1,
    l: [], sh: {}, et: {}, bt: {},
    sp: { 20: { fc: 1, l: [], fr: [[]], ac: [] } },
    exp: { actorSym: 20 },
    fr: [[]],
    ac: [{ f: 1, b64: Buffer.from(mainBytecode).toString('base64') }],
  };

  const stage = new MockSvgNode('svg');
  const rt = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(stage, stage);

  assert.equal(rt.rootClip._vars.hpBefore, 100, 'addProperty getter must read MovieClip _hp * 10 = 100');
  assert.equal(rt.rootClip._vars.hpAfter, 50, 'addProperty setter must set _hp = 4 + 1 = 5 -> getter returns 50');
  assert.equal(rt.rootClip._vars.castOk, rt.rootClip._vars.actorMc, 'ActionCastOp Actor(actorMc) must return actorMc');
  assert.equal(rt.rootClip._vars.castFail, null, 'ActionCastOp OtherClass(actorMc) must return null');
  assert.equal(rt.rootClip._vars.atDepth, rt.rootClip._vars.actorMc, 'getInstanceAtDepth(5) must return actorMc');
  assert.equal(rt.rootClip._vars.ver, 8, 'getSWFVersion() must return SWF version 8');
  assert.equal(rt.rootClip._vars.hud.text, 'READY', 'createTextField must create live SVG TextField');
  assert.equal(rt.rootClip.getChildByName('hudTxt'), rt.rootClip._vars.hud, 'createTextField instance must be addressable by name');
  assert.equal(rt.rootClip._vars.childObj.pVal, 21, 'ActionCallFunction("super", [7]) must invoke ParentCtor(7)');
  assert.equal(rt.rootClip._vars.caughtMsg, 'boom', 'ActionTry must bind caught exception variable');
  assert.equal(rt.rootClip._vars.finRan, 1, 'ActionTry finally block must execute even on return from catch');
  assert.equal(rt.rootClip._vars.tryResult, 'caught:boom', 'ActionReturn inside ActionTry catch must return from enclosing function');
  assert.equal(rt.rootClip._vars.tagOut, 'ghost_ok', 'Closure defined inside ActionWith must capture with-object scope');

  const rep = rt.getDebugReport();
  assert.ok(rep.runtimeSnapshot, 'getDebugReport must expose runtimeSnapshot');
  assert.equal(rep.runtimeSnapshot.swfVer, 8);
  assert.equal(rep.runtimeSnapshot.rootFrame, 1);
  assert.equal(rep.runtimeSnapshot.rootVars.hpAfter, 50);
  assert.ok(rep.runtimeSnapshot.childClips.some((c: any) => c.name === 'a1'), 'runtimeSnapshot.childClips must list active MovieClips');
  assert.equal(rep.avm1Faults.runtimeErrors.length, 0);
  rt.destroy();

  console.log('✓ Test 6 passed: Extended AVM1 Compliance (addProperty, ActionCastOp MC, ActionCallFunction super, ActionTry catch/return, with-closure, createTextField, getInstanceAtDepth, runtimeSnapshot)');
}

// ============================================================================
// TEST 7: Frame Lifecycle Order, attachMovie initObj Order, Sound.position Completion,
//         Offline LoadVars/XML Callbacks & AVM2 Document Class Stage Constructor Access
// ============================================================================

async function testAvm1AndAvm2LifecycleCompliance() {
  const { ASTAVM1Runtime } = createAvm1Sandbox();

  const actionDefFn = (name: string, params: string[], body: number[]): number[] => {
    const header = [
      ...cstr(name),
      ...u16le(params.length),
      ...params.flatMap((p) => cstr(p)),
      ...u16le(body.length),
    ];
    return [0x9b, ...u16le(header.length), ...header, ...body];
  };

  // 1) Parent-before-child frame script execution order:
  //    Root Frame 1: gotoAndStop(2)
  //    Root Frame 2: mazeReady = 42; stop();
  //    Child placed on Root Frame 2:
  //      - onClipEvent(load): _root.seenInLoad = _root.mazeReady;
  //      - Child Frame 1 DoAction: _root.seenInChildF1 = _root.mazeReady;
  const childLoadBytecode = [
    ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'seenInLoad' }, { t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'mazeReady' }]), 0x4e,
    0x4f,
    0x00,
  ];
  const childF1Bytecode = [
    ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'seenInChildF1' }, { t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'mazeReady' }]), 0x4e,
    0x4f,
    0x00,
  ];
  const rootF1GotoF2 = [
    0x81, 0x02, 0x00, ...u16le(1), // ActionGotoFrame 1 (0-based => Frame 2, stopped)
    0x00,
  ];
  const rootF2Init = [
    // mazeReady = 42
    ...actionPush([{ t: 'str', v: 'mazeReady' }, { t: 'int', v: 42 }]),
    0x1d,
    // Register class ProtoActor with addProperty("startVal", getter, setter) BEFORE attachMovie(..., { startVal: 7 })
    ...actionDefFn('ProtoActor', [], [
      ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
      ...actionPush([{ t: 'str', v: 'ctorSawScaled' }, { t: 'str', v: 'this' }]), 0x1c,
      ...actionPush([{ t: 'str', v: '_scaled' }]), 0x4e,
      0x4f,
      0x00,
    ]),
    ...actionPush([{ t: 'str', v: 'ProtoActor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'MovieClip' }]), 0x1c,
    0x69,
    // setter(v) { this._scaled = v * 10; }
    ...actionDefFn('', ['v'], [
      ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
      ...actionPush([{ t: 'str', v: '_scaled' }, { t: 'str', v: 'v' }]), 0x1c,
      ...actionPush([{ t: 'int', v: 10 }]), 0x0c,
      0x4f,
      0x00,
    ]),
    // getter() { return this._scaled; }
    ...actionDefFn('', [], [
      ...actionPush([{ t: 'str', v: 'this' }]), 0x1c,
      ...actionPush([{ t: 'str', v: '_scaled' }]), 0x4e,
      0x3e,
      0x00,
    ]),
    ...actionPush([{ t: 'str', v: 'startVal' }, { t: 'int', v: 3 }, { t: 'str', v: 'ProtoActor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'prototype' }]), 0x4e,
    ...actionPush([{ t: 'str', v: 'addProperty' }]),
    0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'ProtoActor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'protoSym' }, { t: 'int', v: 2 }, { t: 'str', v: 'Object' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'registerClass' }]),
    0x52, 0x17,
    // initObj = { startVal: 7 }; spawned = attachMovie("protoSym", "sp1", 10, initObj)
    ...actionPush([{ t: 'str', v: 'spawned' }, { t: 'str', v: 'startVal' }, { t: 'int', v: 7 }, { t: 'int', v: 1 }]),
    0x43, // ActionInitObject { startVal: 7 }
    ...actionPush([{ t: 'int', v: 10 }, { t: 'str', v: 'sp1' }, { t: 'str', v: 'protoSym' }, { t: 'int', v: 4 }, { t: 'str', v: 'this' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'attachMovie' }]),
    0x52,
    0x1d,
    // Offline XML parsing & offline LoadVars.load() + XML.load()
    ...actionPush([{ t: 'str', v: 'parsedXml' }, { t: 'str', v: "<a k='1'><b/></a>" }, { t: 'int', v: 1 }, { t: 'str', v: 'XML' }]),
    0x40, 0x1d,
    ...actionPush([{ t: 'str', v: 'lv' }, { t: 'int', v: 0 }, { t: 'str', v: 'LoadVars' }]),
    0x40, 0x1d,
    ...actionPush([{ t: 'str', v: 'lv' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'onLoad' }]),
    ...actionDefFn('', ['ok'], [
      ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
      ...actionPush([{ t: 'str', v: 'lvOk' }, { t: 'str', v: 'ok' }]), 0x1c,
      0x4f,
      0x00,
    ]),
    0x4f,
    ...actionPush([{ t: 'str', v: 'http://example.invalid/scores.txt' }, { t: 'int', v: 1 }, { t: 'str', v: 'lv' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'load' }]),
    0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'xnet' }, { t: 'int', v: 0 }, { t: 'str', v: 'XML' }]),
    0x40, 0x1d,
    ...actionPush([{ t: 'str', v: 'xnet' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'onLoad' }]),
    ...actionDefFn('', ['ok'], [
      ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
      ...actionPush([{ t: 'str', v: 'xmlOk' }, { t: 'str', v: 'ok' }]), 0x1c,
      0x4f,
      0x00,
    ]),
    0x4f,
    ...actionPush([{ t: 'str', v: 'http://example.invalid/cfg.xml' }, { t: 'int', v: 1 }, { t: 'str', v: 'xnet' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'load' }]),
    0x52, 0x17,
    // FlashSound completion position check:
    ...actionPush([{ t: 'str', v: 'snd' }, { t: 'int', v: 0 }, { t: 'str', v: 'Sound' }]),
    0x40, 0x1d,
    ...actionPush([{ t: 'str', v: 'jingle' }, { t: 'int', v: 1 }, { t: 'str', v: 'snd' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'attachSound' }]),
    0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'snd' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'onSoundComplete' }]),
    ...actionDefFn('', [], [
      ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
      ...actionPush([{ t: 'str', v: 'sndDone' }, { t: 'int', v: 1 }]),
      0x4f,
      0x00,
    ]),
    0x4f,
    ...actionPush([{ t: 'int', v: 1 }, { t: 'int', v: 0 }, { t: 'int', v: 2 }, { t: 'str', v: 'snd' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'start' }]),
    0x52, 0x17,
    0x07, // stop
    0x00,
  ];

  // Minimal 100ms silent PCM sound (fmt=3, 5512Hz rateCode=0, 16-bit=1, mono=0 => 551 samples ~= 100ms)
  const prog = {
    v: 1, swfVer: 8, fps: 30, w: 400, h: 300, bg: '#000000', fc: 2,
    l: [], sh: {}, et: {}, bt: {},
    sp: {
      30: { fc: 1, l: [], fr: [[]], ac: [{ f: 1, b64: Buffer.from(childF1Bytecode).toString('base64') }] },
      31: { fc: 1, l: [], fr: [[]], ac: [] },
    },
    exp: { protoSym: 31, jingle: 99 },
    sn: {
      99: { fmt: 3, rate: 5512, s16: 1, st: 0, sc: 551, b64: Buffer.alloc(551 * 2).toString('base64') },
    },
    fr: [
      [],
      [{ d: 1, c: 30, n: 'actorChild', ca: [{ f: 0x01, b64: Buffer.from(childLoadBytecode).toString('base64') }] }],
    ],
    ac: [
      { f: 1, b64: Buffer.from(rootF1GotoF2).toString('base64') },
      { f: 2, b64: Buffer.from(rootF2Init).toString('base64') },
    ],
  };

  const stage = new MockSvgNode('svg');
  const rt = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(stage, stage);

  // Parent-before-child frame script execution order assertions
  assert.equal(rt.rootClip._vars.seenInLoad, 42, 'Child onClipEvent(load) on Frame 2 must see parent Frame 2 DoAction variable (mazeReady=42)');
  assert.equal(rt.rootClip._vars.seenInChildF1, 42, 'Child Frame 1 DoAction on Frame 2 must see parent Frame 2 DoAction variable (mazeReady=42)');

  // Prototype-before-initObj in attachMovie assertions
  const spawned = rt.rootClip._vars.spawned;
  assert.ok(spawned, 'attachMovie must return spawned MovieClip');
  assert.equal(spawned._vars._scaled, 70, 'attachMovie must attach registered class prototype BEFORE initObj so addProperty setter runs (7*10=70)');
  assert.equal(spawned._vars.ctorSawScaled, 70, 'Registered class constructor must see properties initialized by initObj setter');

  // Offline XML parsing assertions
  const parsedXml = rt.rootClip._vars.parsedXml;
  assert.ok(parsedXml && parsedXml.firstChild, 'new XML(...) must parse root element');
  assert.equal(parsedXml.firstChild.nodeName, 'a', 'XML.firstChild.nodeName must equal "a"');
  assert.equal(parsedXml.firstChild.attributes.k, '1', 'XML.firstChild.attributes.k must equal "1"');
  assert.equal(parsedXml.firstChild.firstChild.nodeName, 'b', 'Nested self-closing <b/> must parse');

  // Advance VM time 200ms so offline LoadVars.load(), XML.load(), and FlashSound fallback completion timers fire
  for (let i = 0; i < 6; i++) rt.step(0.04);

  assert.equal(rt.rootClip._vars.lvOk, false, 'Offline LoadVars.load() must invoke onLoad(false) via VM timer instead of hanging');
  assert.equal(rt.rootClip._vars.xmlOk, false, 'Offline XML.load() must invoke onLoad(false) via VM timer instead of hanging');

  const snd = rt.rootClip._vars.snd;
  assert.equal(rt.rootClip._vars.sndDone, 1, 'FlashSound onSoundComplete must fire cleanly even without Web Audio');
  assert.ok(snd.duration >= 95 && snd.duration <= 105, `FlashSound.duration should be ~100ms, got ${snd.duration}`);
  assert.equal(snd.position, snd.duration, 'FlashSound.position must equal duration after natural completion');
  snd.stop();
  assert.equal(snd.position, 0, 'FlashSound.position must reset to 0 after stop()');

  const rep = rt.getDebugReport();
  assert.equal(rep.runtime, 'avm1');
  assert.equal(rep.avm1Faults.runtimeErrors.length, 0);
  rt.destroy();

  // 2) AVM2 Document Class stage availability during constructor + getDebugReport()
  const mockDoc2 = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const avm2Sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Float32Array, Int16Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc2,
  };
  avm2Sandbox.globalThis = avm2Sandbox;
  avm2Sandbox.window = avm2Sandbox;
  loadAvm2RuntimeIntoSandbox(avm2Sandbox);

  const avm2Prog = {
    v: 2, swfVer: 10, fps: 30, w: 500, h: 400, bg: '#000000', fc: 1,
    dc: 'MainDoc', l: [], sh: {}, et: {}, bt: {}, sp: {}, sc: {}, abc: [], fr: [[]],
  };
  const avm2Stage = new MockSvgNode('svg');
  const avm2Rt = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(avm2Prog)).toString('base64'), { engine: { vars: {} } });

  let stageSeenInCtor: any = null;
  let keyListenerWorked = false;
  // Register synthetic ABC-backed Document Class extending flash.display.MovieClip whose iinit reads this.stage
  const mcClass = avm2Rt._classes.get('flash.display.MovieClip');
  const docClassDesc: any = {
    qname: 'MainDoc',
    simpleName: 'MainDoc',
    superClass: mcClass,
    abc: { cpool: {}, methods: [{ body: {} }] },
    instInfo: { iinit: 0 },
    instanceTraits: new Map(),
    staticTraits: new Map(),
    staticObj: {},
    scopeChain: [],
    symbolCharId: 0,
  };
  avm2Rt._classes.set('MainDoc', docClassDesc);
  const origExecMethod = avm2Rt._execMethod.bind(avm2Rt);
  avm2Rt._execMethod = (abc: any, methodIdx: number, thisObj: any, args: any[], scopeChain: any[]) => {
    if (abc === docClassDesc.abc && methodIdx === 0) {
      stageSeenInCtor = thisObj.stage;
      if (thisObj.stage && typeof thisObj.stage.addEventListener === 'function') {
        thisObj.stage.addEventListener('keyDown', () => { keyListenerWorked = true; });
      }
      return undefined;
    }
    return origExecMethod(abc, methodIdx, thisObj, args, scopeChain);
  };

  avm2Rt.mount(avm2Stage, avm2Stage);
  assert.ok(stageSeenInCtor && stageSeenInCtor === avm2Rt.stage, 'AVM2 Document Class constructor must have non-null this.stage before iinit runs');
  avm2Rt.handleForwardedKeyEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 });
  assert.equal(keyListenerWorked, true, 'stage.addEventListener(KEY_DOWN) attached in AVM2 Document Class constructor must receive key events');

  const avm2Rep = avm2Sandbox.__getSwfDebugReport();
  assert.ok(avm2Rep && avm2Rep.runtime === 'avm2', '__getSwfDebugReport() must return live AVM2 debug snapshot');
  assert.equal(avm2Rep.runtimeSnapshot.documentClass, 'MainDoc');
  avm2Rt.destroy();

  console.log('✓ Test 7 passed: Frame Lifecycle Order, attachMovie initObj Order, Sound.position Completion, Offline LoadVars/XML & AVM2 Document Class Stage Constructor Access');
}

// ============================================================================
// Test 8: General-Purpose AVM1 Frame-1 Preloader Self-Completion & Stalled Fallback
// ============================================================================
async function testAvm1PreloaderSelfCompletion() {
  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const actionDefineFunction = (name: string, params: string[], body: number[]): number[] => {
    const header: number[] = [];
    for (let i = 0; i < name.length; i++) header.push(name.charCodeAt(i));
    header.push(0);
    header.push(params.length & 0xFF, (params.length >> 8) & 0xFF);
    for (const p of params) {
      for (let i = 0; i < p.length; i++) header.push(p.charCodeAt(i));
      header.push(0);
    }
    header.push(body.length & 0xFF, (body.length >> 8) & 0xFF);
    return [0x9B, header.length & 0xFF, (header.length >> 8) & 0xFF, ...header, ...body];
  };

  // Case A: Standard Flash 6/7/8 Frame-1 onEnterFrame preloader:
  //   stop();
  //   this.onEnterFrame = function() {
  //     if (this.getBytesLoaded() == this.getBytesTotal()) {
  //       delete this.onEnterFrame;
  //       nextFrame();
  //     }
  //   };
  // Frame 2: Title screen (NO stop() of its own — relies on preloader's nextFrame() to stay stopped!)
  //          with a button calling play().
  // Frame 3: Transition frame (no stop).
  // Frame 4: Setup frame (no stop) -> flows into Frame 5 which sets ready = 1 and stops.
  const preloaderBody: number[] = [
    // this.getBytesLoaded() == this.getBytesTotal()
    ...actionPush([{ t: 'int', v: 0 }, { t: 'str', v: 'this' }]),
    0x1C, // GetVariable ('this')
    ...actionPush([{ t: 'str', v: 'getBytesLoaded' }]),
    0x52, // CallMethod
    ...actionPush([{ t: 'int', v: 0 }, { t: 'str', v: 'this' }]),
    0x1C,
    ...actionPush([{ t: 'str', v: 'getBytesTotal' }]),
    0x52,
    0x49, // Equals2
    0x12, // Not
    // ActionIf skip if not equal (delete + nextFrame = 15 bytes: push 'this'(7) + getVar(1) + push 'onEnterFrame'(15) + delete(1) + pop(1) + nextFrame(1))
  ];
  const deleteAndNextFrame: number[] = [
    ...actionPush([{ t: 'str', v: 'this' }]),
    0x1C,
    ...actionPush([{ t: 'str', v: 'onEnterFrame' }]),
    0x3A, // ActionDelete
    0x17, // Pop
    0x04, // ActionNextFrame
  ];
  const f1PreloaderBytes: number[] = [
    0x07, // stop()
    ...actionPush([{ t: 'str', v: 'this' }]),
    0x1C,
    ...actionPush([{ t: 'str', v: 'onEnterFrame' }]),
    ...actionDefineFunction('', [], [
      ...preloaderBody,
      0x9D, 0x02, 0x00, deleteAndNextFrame.length & 0xFF, (deleteAndNextFrame.length >> 8) & 0xFF,
      ...deleteAndNextFrame,
    ]),
    0x4F, // SetMember
    0x00,
  ];

  const playBtnAct: number[] = [0x06, 0x00]; // play()
  const f4SetupBytes: number[] = [
    ...actionPush([{ t: 'str', v: 'setupRan' }, { t: 'int', v: 1 }]),
    0x1D, // SetVariable
    0x00,
  ];
  const f5ReadyBytes: number[] = [
    ...actionPush([{ t: 'str', v: 'gameStarted' }, { t: 'int', v: 1 }]),
    0x1D,
    0x07, // stop()
    0x00,
  ];

  const progA = {
    v: 1, swfVer: 6, fps: 21, w: 360, h: 420, bg: '#000000', fc: 5,
    ef: 2, ps: 1,
    l: [],
    sh: { 1: { p: [['M 0 0 L 100 0 L 100 30 L 0 30 Z', '#ffff00', 'none', 0]], bb: [0, 0, 100, 30] } },
    et: {},
    bt: {
      30: {
        r: [{ s: 0x0F, c: 1, d: 1, m: [1, 0, 0, 1, 0, 0] }],
        a: [{ f: 0x08, k: 0, b64: Buffer.from(playBtnAct).toString('base64') }],
      },
    },
    sp: {},
    fr: [
      [],
      [{ d: 1, c: 30, m: [1, 0, 0, 1, 130, 260] }],
      [],
      [],
      [],
    ],
    ac: [
      { f: 1, b64: Buffer.from(f1PreloaderBytes).toString('base64') },
      { f: 4, b64: Buffer.from(f4SetupBytes).toString('base64') },
      { f: 5, b64: Buffer.from(f5ReadyBytes).toString('base64') },
    ],
  };

  const stageA = new MockSvgNode('svg');
  const rtA = new ASTAVM1Runtime(Buffer.from(JSON.stringify(progA)).toString('base64'), { engine: { vars: {} } });
  rtA.mount(stageA, stageA);

  assert.equal(rtA.rootClip._currentframe, 2, 'Frame-1 onEnterFrame preloader must self-complete onto Frame 2');
  assert.equal(rtA.rootClip._playing, false, 'nextFrame() inside Frame-1 preloader must keep Frame 2 title screen stopped');
  assert.equal(rtA.rootClip._vars.onEnterFrame, undefined, 'Preloader delete this.onEnterFrame must execute cleanly before Frame 2');
  assert.equal(rtA._liveButtons.size, 1, 'Frame 2 title screen button must be live immediately on mount');

  // Remain stably on Frame 2 across idle frames
  for (let i = 0; i < 5; i++) rtA.stepOneSwfFrame();
  assert.equal(rtA.rootClip._currentframe, 2, 'Title screen must stay stopped on Frame 2 until user clicks Play');

  // Clicking Play advances naturally through Frame 3 -> Frame 4 (setup) -> Frame 5 (gameStarted)
  const btn = Array.from(rtA._liveButtons)[0] as any;
  btn.triggerClick();
  for (let i = 0; i < 4; i++) rtA.stepOneSwfFrame();
  assert.equal(rtA.rootClip._currentframe, 5, 'Clicking Play must advance cleanly through Frame 4 setup into Frame 5');
  assert.equal(rtA.rootClip._vars.setupRan, 1, 'Frame 4 setup script must execute');
  assert.equal(rtA.rootClip._vars.gameStarted, 1, 'Frame 5 game start script must execute');

  // Reset must cleanly return to Frame 2 stopped with no stale onEnterFrame
  rtA.reset();
  assert.equal(rtA.rootClip._currentframe, 2, 'reset() must return cleanly to Frame 2 title screen');
  assert.equal(rtA.rootClip._playing, false, 'reset() must preserve stopped Frame 2 title screen');
  assert.equal(rtA.rootClip._vars.onEnterFrame, undefined, 'reset() must leave no stale preloader onEnterFrame');
  rtA.destroy();

  // Case B: Stalled external preloader (never calls nextFrame) must fall back to entryFrame AND clear stalled onEnterFrame
  const stalledPreloaderBytes: number[] = [
    0x07, // stop()
    ...actionPush([{ t: 'str', v: 'this' }]),
    0x1C,
    ...actionPush([{ t: 'str', v: 'onEnterFrame' }]),
    ...actionDefineFunction('', [], [
      ...actionPush([{ t: 'str', v: 'stalledTicks' }, { t: 'str', v: 'stalledTicks' }]),
      0x1C,
      ...actionPush([{ t: 'int', v: 1 }]),
      0x47, // Add2
      0x1D, // SetVariable
    ]),
    0x4F,
    0x00,
  ];
  const f2MenuStop: number[] = [0x07, 0x00];
  const progB = {
    v: 1, swfVer: 7, fps: 24, w: 320, h: 240, bg: '#000000', fc: 3,
    ef: 2, ps: 1,
    l: [], sh: {}, et: {}, bt: {}, sp: {},
    fr: [[], [], []],
    ac: [
      { f: 1, b64: Buffer.from(stalledPreloaderBytes).toString('base64') },
      { f: 2, b64: Buffer.from(f2MenuStop).toString('base64') },
    ],
  };

  const stageB = new MockSvgNode('svg');
  const rtB = new ASTAVM1Runtime(Buffer.from(JSON.stringify(progB)).toString('base64'), { engine: { vars: {} } });
  rtB.mount(stageB, stageB);
  assert.equal(rtB.rootClip._currentframe, 2, 'Stalled Frame-1 preloader must fall back to entryFrame 2');
  assert.equal(rtB.rootClip._vars.onEnterFrame, undefined, 'Fallback jump must clear stalled Frame-1 preloader onEnterFrame');
  const ticksAfterMount = Number(rtB.rootClip._vars.stalledTicks) || 0;
  for (let i = 0; i < 4; i++) rtB.stepOneSwfFrame();
  assert.equal(Number(rtB.rootClip._vars.stalledTicks) || 0, ticksAfterMount, 'Cleared stalled preloader must not run after entering Frame 2');
  rtB.destroy();

  console.log('✓ Test 8 passed: AVM1 Frame-1 Preloader Self-Completion, Exact Play/Stop Semantics & Stalled Preloader Cleanup');
}

// ============================================================================
// Test 9: Always-On AVM1 & AVM2 Runtime Failure Watchdog & Honest "Cannot Play" Gate
// ============================================================================
async function testSwfRuntimeFailureWatchdog() {
  // 1) AVM1 Sandbox with mock parent.postMessage capture
  const avm1Posted: any[] = [];
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const avm1Parent = { postMessage: (msg: any) => avm1Posted.push(msg) };
  const avm1Sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Float32Array, Int16Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    parent: avm1Parent,
  };
  avm1Sandbox.globalThis = avm1Sandbox;
  avm1Sandbox.window = avm1Sandbox;
  loadAvm1RuntimeIntoSandbox(avm1Sandbox);

  // 1a. Healthy AVM1 SWF with a visible placed shape -> verdict: 'playable'
  const healthyAvm1Prog = {
    v: 1, swfVer: 8, fps: 30, w: 400, h: 300, bg: '#0f172a', fc: 1,
    l: [],
    sh: { 1: { p: [['M 10 10 L 110 10 L 110 90 L 10 90 Z', '#38bdf8', 'none', 0]], bb: [10, 10, 110, 90] } },
    et: {}, bt: {}, sp: {},
    fr: [[{ d: 1, c: 1, m: [1, 0, 0, 1, 0, 0] }]],
    ac: [{ f: 1, b64: Buffer.from([0x07, 0x00]).toString('base64') }],
  };
  const stageOk1 = new MockSvgNode('svg');
  const rtOk1 = new avm1Sandbox.ASTAVM1Runtime(Buffer.from(JSON.stringify(healthyAvm1Prog)).toString('base64'), { engine: { vars: {} } });
  rtOk1.mount(stageOk1, stageOk1);
  for (let i = 0; i < 25; i++) rtOk1.step(1 / 30);
  const ok1Msg = avm1Posted.find((m) => m?.type === 'SWF_RUNTIME_VERDICT');
  assert.ok(ok1Msg && ok1Msg.report, 'Healthy AVM1 SWF must emit SWF_RUNTIME_VERDICT');
  assert.equal(ok1Msg.report.verdict, 'playable', `Expected healthy AVM1 verdict "playable", got ${JSON.stringify(ok1Msg.report)}`);
  assert.ok(ok1Msg.report.visibleNodes > 0, 'Healthy AVM1 SWF must report visibleNodes > 0');
  assert.ok(typeof ok1Msg.report.avgFrameMs === 'number' && ok1Msg.report.avgFrameMs >= 0, 'Healthy AVM1 SWF must report avgFrameMs');
  assert.ok(typeof ok1Msg.report.p95FrameMs === 'number' && ok1Msg.report.p95FrameMs >= 0, 'Healthy AVM1 SWF must report p95FrameMs');
  assert.ok(typeof ok1Msg.report.peakSvgNodes === 'number' && ok1Msg.report.peakSvgNodes > 0, 'Healthy AVM1 SWF must report peakSvgNodes > 0');
  rtOk1.destroy();

  // 1b. Blank + external-dependent + unsupported Flash API AVM1 SWF -> verdict: 'cannot-play' + missingApis populated
  avm1Posted.length = 0;
  // Frame 1 DoAction: new LocalConnection(); new flash.net.FileReference(); getURL("http://example.invalid/shell.swf", "_self"); stop();
  const blockedUrlAction = [
    ...actionPush([{ t: 'int', v: 0 }, { t: 'str', v: 'LocalConnection' }]),
    0x40, 0x17, // ActionNewObject LocalConnection + Pop
    ...actionPush([{ t: 'int', v: 0 }, { t: 'str', v: 'flash' }]),
    0x1c, // ActionGetVariable flash
    ...actionPush([{ t: 'str', v: 'net' }]),
    0x4e, // ActionGetMember net
    ...actionPush([{ t: 'str', v: 'FileReference' }]),
    0x53, 0x17, // ActionNewMethod FileReference + Pop
    ...actionPush([{ t: 'str', v: '_self' }, { t: 'str', v: 'http://example.invalid/shell.swf' }, { t: 'int', v: 2 }, { t: 'str', v: 'getURL' }]),
    0x3d, 0x17, // ActionCallFunction getURL + Pop
    0x07, 0x00,
  ];
  const brokenAvm1Prog = {
    v: 1, swfVer: 8, fps: 30, w: 400, h: 300, bg: '#000000', fc: 1,
    l: [], sh: {}, et: {}, bt: {}, sp: {},
    fr: [[]],
    ac: [{ f: 1, b64: Buffer.from(blockedUrlAction).toString('base64') }],
  };
  const stageBad1 = new MockSvgNode('svg');
  const rtBad1 = new avm1Sandbox.ASTAVM1Runtime(Buffer.from(JSON.stringify(brokenAvm1Prog)).toString('base64'), { engine: { vars: {} } });
  rtBad1.mount(stageBad1, stageBad1);
  for (let i = 0; i < 25; i++) rtBad1.step(1 / 30);
  const bad1Msg = avm1Posted.find((m) => m?.type === 'SWF_RUNTIME_VERDICT');
  assert.ok(bad1Msg && bad1Msg.report, 'Broken AVM1 SWF must emit SWF_RUNTIME_VERDICT');
  assert.equal(bad1Msg.report.verdict, 'cannot-play', `Expected broken AVM1 verdict "cannot-play", got ${JSON.stringify(bad1Msg.report)}`);
  assert.equal(bad1Msg.report.visibleNodes, 0, 'Blank AVM1 SWF must report visibleNodes === 0');
  assert.ok(bad1Msg.report.externalCalls.some((c: string) => c.includes('getURL')), 'Broken AVM1 SWF must record blocked getURL call');
  assert.ok(bad1Msg.report.missingApis.includes('LocalConnection'), `AVM1 watchdog must record LocalConnection in missingApis, got ${JSON.stringify(bad1Msg.report.missingApis)}`);
  assert.ok(bad1Msg.report.missingApis.includes('flash.net.FileReference'), `AVM1 watchdog must record flash.net.FileReference in missingApis, got ${JSON.stringify(bad1Msg.report.missingApis)}`);
  assert.ok(bad1Msg.report.reasons.length >= 1, 'Broken AVM1 SWF must include human-readable reasons');
  rtBad1.destroy();

  // 2) AVM2 Sandbox with mock parent.postMessage capture
  const avm2Posted: any[] = [];
  const avm2Parent = { postMessage: (msg: any) => avm2Posted.push(msg) };
  const avm2Sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Float32Array, Float64Array, Int16Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    parent: avm2Parent,
  };
  avm2Sandbox.globalThis = avm2Sandbox;
  avm2Sandbox.window = avm2Sandbox;
  loadAvm2RuntimeIntoSandbox(avm2Sandbox);

  // 2a. Healthy AVM2 SWF with a placed shape -> verdict: 'playable'
  const healthyAvm2Prog = {
    v: 2, swfVer: 10, fps: 30, w: 500, h: 400, bg: '#0f172a', fc: 1,
    dc: '', l: [],
    sh: { 1: { p: [['M 20 20 L 200 20 L 200 120 L 20 120 Z', '#22c55e', 'none', 0]], bb: [20, 20, 200, 120] } },
    et: {}, bt: {}, sp: {}, sc: {}, abc: [],
    fr: [[{ d: 1, c: 1, m: [1, 0, 0, 1, 0, 0] }]],
  };
  const stageOk2 = new MockSvgNode('svg');
  const rtOk2 = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(healthyAvm2Prog)).toString('base64'), { engine: { vars: {} } });
  rtOk2.mount(stageOk2, stageOk2);
  for (let i = 0; i < 25; i++) rtOk2.step(1 / 30);
  const ok2Msg = avm2Posted.find((m) => m?.type === 'SWF_RUNTIME_VERDICT');
  assert.ok(ok2Msg && ok2Msg.report, 'Healthy AVM2 SWF must emit SWF_RUNTIME_VERDICT');
  assert.equal(ok2Msg.report.verdict, 'playable', `Expected healthy AVM2 verdict "playable", got ${JSON.stringify(ok2Msg.report)}`);
  assert.ok(ok2Msg.report.visibleNodes > 0, 'Healthy AVM2 SWF must report visibleNodes > 0');
  assert.ok(typeof ok2Msg.report.avgFrameMs === 'number' && ok2Msg.report.avgFrameMs >= 0, 'Healthy AVM2 SWF must report avgFrameMs');
  assert.ok(typeof ok2Msg.report.p95FrameMs === 'number' && ok2Msg.report.p95FrameMs >= 0, 'Healthy AVM2 SWF must report p95FrameMs');
  assert.ok(typeof ok2Msg.report.peakSvgNodes === 'number' && ok2Msg.report.peakSvgNodes > 0, 'Healthy AVM2 SWF must report peakSvgNodes > 0');
  rtOk2.destroy();

  // 2b. Unsupported API (Stage3D + Shader + unresolved flash.* package lookup) + Blocked External URLLoader + Blank Stage -> verdict: 'cannot-play'
  avm2Posted.length = 0;
  const brokenAvm2Prog = {
    v: 2, swfVer: 11, fps: 30, w: 500, h: 400, bg: '#000000', fc: 1,
    dc: '', l: [], sh: {}, et: {}, bt: {}, sp: {}, sc: {}, abc: [], fr: [[]],
  };
  const stageBad2 = new MockSvgNode('svg');
  const rtBad2 = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(brokenAvm2Prog)).toString('base64'), { engine: { vars: {} } });
  rtBad2.mount(stageBad2, stageBad2);
  // Trigger Stage3D + Shader + unresolved flash.text.engine.TextBlock + URLLoader.load
  const stage3dCls = rtBad2._classes.get('flash.display.Stage3D');
  const shaderCls = rtBad2._classes.get('flash.display.Shader');
  const urlLoaderCls = rtBad2._classes.get('flash.net.URLLoader');
  assert.ok(stage3dCls && shaderCls && urlLoaderCls, 'AVM2 runtime must expose Stage3D, Shader, and URLLoader diagnostic stubs');
  stage3dCls.nativeCtor();
  shaderCls.nativeCtor();
  rtBad2._getProp(rtBad2._globalScope, 'TextBlock', 'flash.text.engine.TextBlock');
  const loader = urlLoaderCls.nativeCtor();
  loader.load({ url: 'https://cdn.example.invalid/level1.swf' });
  for (let i = 0; i < 25; i++) rtBad2.step(1 / 30);
  const bad2Msg = avm2Posted.find((m) => m?.type === 'SWF_RUNTIME_VERDICT');
  assert.ok(bad2Msg && bad2Msg.report, 'Broken AVM2 SWF must emit SWF_RUNTIME_VERDICT');
  assert.equal(bad2Msg.report.verdict, 'cannot-play', `Expected broken AVM2 verdict "cannot-play", got ${JSON.stringify(bad2Msg.report)}`);
  assert.ok(bad2Msg.report.missingApis.some((a: string) => a.includes('Stage3D')), 'AVM2 watchdog must capture unsupported Stage3D API');
  assert.ok(bad2Msg.report.missingApis.some((a: string) => a.includes('Shader')), 'AVM2 watchdog must capture unsupported Shader API');
  assert.ok(bad2Msg.report.missingApis.includes('flash.text.engine.TextBlock'), 'AVM2 watchdog must capture unresolved flash.* namespace lookups');
  assert.ok(bad2Msg.report.externalCalls.some((c: string) => c.includes('URLLoader(')), 'AVM2 watchdog must capture blocked URLLoader call');
  rtBad2.destroy();

  console.log('✓ Test 9 passed: Always-On AVM1 & AVM2 Runtime Failure Watchdog & Honest "Cannot Play" Verdict');
}

// ============================================================================
// TEST 10: Zero-Dependency Flash Polish & Speed Upgrades
//   - Binary PlaceObject3 blendMode (add/multiply) + visible=0 -> CSS mix-blend-mode + isolation:isolate
//   - Mouse.hide() / Mouse.show() custom vector cursor support + destroy() cursor restore (AVM1 & AVM2)
//   - Live Web Audio StereoPannerNode updates via FlashSound.setPan() (AVM1)
//   - Classic Flash Quality switch (LOW / MEDIUM / HIGH) -> shape-rendering + SVG filter bypass (AVM1 & AVM2)
//   - Pre-resolved AVM1 jump/branch cache parity across multi-iteration loops
// ============================================================================

async function testFlashPolishAndSpeedUpgrades() {
  // 1) Build a binary SWF 8 with PlaceObject3 (Tag 70):
  //    - Depth 1: visible shape with blendMode=8 (ADD) + BlurFilter (type 1)
  //    - Depth 2: hidden shape (hasVisible=1, visible=0) with blendMode=3 (MULTIPLY)
  const makeDefineShapeRect = (charId: number): number[] => {
    const bw = new BitWriter();
    // Bounds rect (0..1000, 0..1000 twips = 50x50 px)
    bw.writeBits(12, 5);
    bw.writeSBits(0, 12);
    bw.writeSBits(1000, 12);
    bw.writeSBits(0, 12);
    bw.writeSBits(1000, 12);
    bw.align();
    // 1 solid fill (#ffaa00), 0 line styles
    bw.writeBits(1, 8); // fillCount
    bw.writeBits(0, 8); // solid fill
    bw.writeBits(0xff, 8); bw.writeBits(0xaa, 8); bw.writeBits(0x00, 8);
    bw.writeBits(0, 8); // lineCount
    bw.writeBits(1, 4); // numFillBits
    bw.writeBits(0, 4); // numLineBits
    // StyleChangeRecord: moveTo(0,0), fillStyle1=1
    bw.writeBits(0, 1); // non-edge
    bw.writeBits(0, 1); // newStyles
    bw.writeBits(0, 1); // lineStyle
    bw.writeBits(1, 1); // fillStyle1
    bw.writeBits(0, 1); // fillStyle0
    bw.writeBits(1, 1); // moveTo
    bw.writeBits(1, 5); // moveBits
    bw.writeSBits(0, 1); bw.writeSBits(0, 1);
    bw.writeBits(1, 1); // fill1 = 1
    // 4 straight edges forming a 50x50 square
    const hEdge = (dx: number) => {
      bw.writeBits(1, 1); bw.writeBits(1, 1); bw.writeBits(10, 4); // 12 bits
      bw.writeBits(0, 1); bw.writeBits(0, 1); bw.writeSBits(dx, 12);
    };
    const vEdge = (dy: number) => {
      bw.writeBits(1, 1); bw.writeBits(1, 1); bw.writeBits(10, 4); // 12 bits
      bw.writeBits(0, 1); bw.writeBits(1, 1); bw.writeSBits(dy, 12);
    };
    hEdge(1000); vEdge(1000); hEdge(-1000); vEdge(-1000);
    // EndShapeRecord
    bw.writeBits(0, 6);
    bw.align();
    return [...u16le(charId), ...Array.from(bw.toUint8Array())];
  };

  // PlaceObject3 (Tag 70): flags1=0x02 (hasChar), flags2=0x01|0x02 (hasFilterList|hasBlendMode)
  const blurFilterPayload = [
    1, // 1 filter
    1, // filterId = 1 (BlurFilter)
    0x00, 0x00, 0x08, 0x00, // blurX = 8.0 (FIXED 16.16)
    0x00, 0x00, 0x08, 0x00, // blurY = 8.0
    0x08, // passes=1
  ];
  const placeGlowAdd = [
    0x02, // flags1: hasChar
    0x01 | 0x02, // flags2: hasFilterList | hasBlendMode
    ...u16le(1), // depth 1
    ...u16le(1), // charId 1
    ...blurFilterPayload,
    8, // blendMode = 8 (ADD -> plus-lighter)
  ];
  const placeHiddenMul = [
    0x02, // flags1: hasChar
    0x02 | 0x20, // flags2: hasBlendMode | hasVisible
    ...u16le(2), // depth 2
    ...u16le(1), // charId 1
    3, // blendMode = 3 (MULTIPLY)
    0, // visible = 0 (hidden)
  ];

  // ActionScript loop summing 1..5 via ActionJump + ActionIf + ActionToggleQuality (0x08)
  // Loop: sum=0; i=5; while (i>0) { sum = sum + i; i = i - 1; }
  const loopBody = [
    // sum = sum + i
    ...actionPush([{ t: 'str', v: 'sum' }, { t: 'str', v: 'sum' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'i' }]), 0x1c,
    0x0a, // ActionAdd
    0x1d, // ActionSetVariable
    // i = i - 1
    ...actionPush([{ t: 'str', v: 'i' }, { t: 'str', v: 'i' }]), 0x1c,
    ...actionPush([{ t: 'int', v: 1 }]),
    0x0b, // ActionSubtract
    0x1d, // ActionSetVariable
  ];
  // Cond: if (i > 0) jump back to loopBody
  const condCheck = [
    ...actionPush([{ t: 'int', v: 0 }, { t: 'str', v: 'i' }]), 0x1c,
    0x0f, // ActionLess: 0 < i
  ];
  // Jump offset from end of ActionIf (5 bytes) back to start of loopBody
  const backOffset = -(loopBody.length + condCheck.length + 5);
  const backU16 = backOffset & 0xffff;
  const loopAndQualityBytecode = [
    ...actionPush([{ t: 'str', v: 'sum' }, { t: 'int', v: 0 }]), 0x1d,
    ...actionPush([{ t: 'str', v: 'i' }, { t: 'int', v: 5 }]), 0x1d,
    ...loopBody,
    ...condCheck,
    0x9d, 0x02, 0x00, backU16 & 0xff, (backU16 >> 8) & 0xff, // ActionIf back to loopBody
    0x08, // ActionToggleQuality -> toggles HIGH to LOW
    0x07, // ActionStop
    0x00,
  ];

  const swfBytes = buildSwf([
    makeTag(2, makeDefineShapeRect(1)), // DefineShape char 1
    makeTag(70, placeGlowAdd), // PlaceObject3 depth 1 (add + blur)
    makeTag(70, placeHiddenMul), // PlaceObject3 depth 2 (multiply + hidden)
    makeTag(12, loopAndQualityBytecode), // DoAction
    makeTag(1, []), // ShowFrame
  ], { version: 8 });

  const parsed = await transpileSwfToAst(swfBytes, 'flash-polish-test.swf');
  assert.ok(parsed.svgMarkup.includes('mix-blend-mode:plus-lighter'), 'Static SVG fallback must emit mix-blend-mode:plus-lighter for PlaceObject3 ADD');

  // Extract embedded VM program JSON from AST
  const vmMatch = parsed.astSource.match(/:swf-vm\s+"([^"]+)"/);
  assert.ok(vmMatch && vmMatch[1], 'Transpiled SWF must emit :swf-vm bytecode payload');
  const vmProg = JSON.parse(Buffer.from(vmMatch[1], 'base64').toString('utf8'));
  const fr1 = vmProg.fr[0];
  const entry1 = fr1.find((e: any) => e.d === 1);
  const entry2 = fr1.find((e: any) => e.d === 2);
  assert.equal(entry1.bm, 8, 'VM program must serialize PlaceObject3 blendMode=8 (add)');
  assert.equal(entry2.bm, 3, 'VM program must serialize PlaceObject3 blendMode=3 (multiply)');
  assert.equal(entry2.vis, 0, 'VM program must serialize PlaceObject3 visible=0');

  // 2) Mount in AVM1 runtime & verify PlaceObject3, Quality switch, Loop jump cache, Mouse.hide/show, Live StereoPanner
  const audioPanners: any[] = [];
  const audioGains: any[] = [];
  class MockAudioCtx {
    state = 'running';
    destination = {};
    resume() { return Promise.resolve(); }
    createBuffer(ch: number, len: number, rate: number) {
      return { duration: len / rate, copyToChannel() {} };
    }
    createBufferSource() {
      return { buffer: null, loop: false, connect() {}, start() {}, stop() {}, onended: null };
    }
    createGain() {
      const g = { gain: { value: 1 }, connect() {} };
      audioGains.push(g);
      return g;
    }
    createStereoPanner() {
      const p = { pan: { value: 0 }, connect() {} };
      audioPanners.push(p);
      return p;
    }
  }

  const { ASTAVM1Runtime, mockDoc } = createAvm1Sandbox();
  // Attach a tiny 16-bit PCM sound definition so we can test live setPan()
  const pcmBytes = new Uint8Array(64);
  vmProg.sn = { 7: { fmt: 3, rate: 22050, s16: 1, st: 0, sc: 32, b64: Buffer.from(pcmBytes).toString('base64') } };
  vmProg.exp = { laser: 7 };

  const stageA1 = new MockSvgNode('svg');
  const rtA1 = new ASTAVM1Runtime(Buffer.from(JSON.stringify(vmProg)).toString('base64'), {
    engine: { vars: {}, audioSynth: { ctx: new MockAudioCtx() } },
  });
  rtA1.mount(stageA1, stageA1);

  // Verify pre-resolved loop sum (5+4+3+2+1 = 15) + ActionToggleQuality switched HIGH -> LOW
  assert.equal(rtA1.rootClip._vars.sum, 15, 'Pre-resolved ActionIf/ActionJump loop must compute sum=15');
  assert.equal(rtA1._quality, 'LOW', 'ActionToggleQuality (0x08) must toggle quality from HIGH to LOW');
  assert.equal(stageA1.getAttribute('shape-rendering'), 'optimizeSpeed', 'LOW quality must set shape-rendering=optimizeSpeed');

  // Re-run the same bytecode block to exercise cached ins._jumpPc path
  rtA1.rootClip._vars.sum = 0;
  rtA1._beginEventBudget();
  rtA1.execBytecode(rtA1._resolveB64(vmProg.ac[0]), rtA1.rootClip);
  assert.equal(rtA1.rootClip._vars.sum, 15, 'Cached jump target loop must produce identical sum=15 on second run');
  assert.equal(rtA1._quality, 'HIGH', 'Second ActionToggleQuality must toggle quality back to HIGH');
  assert.equal(stageA1.getAttribute('shape-rendering'), 'geometricPrecision', 'HIGH quality must set shape-rendering=geometricPrecision');

  // Verify isolation:isolate on stage clip root, blendMode on depth 1, hidden visibility on depth 2, filter bypass in LOW
  const clipRoot = rtA1.rootClip.svgEl.parentNode;
  assert.ok(clipRoot && clipRoot.getAttribute('id') === 'avm1-stage-clip-root' && clipRoot.style.isolation === 'isolate', 'AVM1 stage clip root must set isolation:isolate');
  const slot1 = rtA1.rootClip._childrenByDepth.get(1);
  const slot2 = rtA1.rootClip._childrenByDepth.get(2);
  const el1 = (slot1 && slot1.svgEl) || (rtA1._staticLayerEl && rtA1._staticLayerEl.children && rtA1._staticLayerEl.children[0]) || (rtA1._staticLayerEl && rtA1._staticLayerEl.childNodes && rtA1._staticLayerEl.childNodes[0]);
  const el2 = (slot2 && slot2.svgEl) || (rtA1._staticLayerEl && rtA1._staticLayerEl.children && rtA1._staticLayerEl.children[1]) || (rtA1._staticLayerEl && rtA1._staticLayerEl.childNodes && rtA1._staticLayerEl.childNodes[1]);
  assert.ok(el1 && el1.style.mixBlendMode === 'plus-lighter', 'AVM1 PlaceObject3 ADD must set mix-blend-mode: plus-lighter');
  assert.ok(el1.getAttribute('filter')?.startsWith('url(#'), 'HIGH quality must apply BlurFilter SVG filter');
  assert.ok(el2 && el2.getAttribute('display') === 'none', 'AVM1 PlaceObject3 visible=0 must hide placed object');
  assert.equal(el2.style.mixBlendMode, 'multiply', 'AVM1 PlaceObject3 MULTIPLY must set mix-blend-mode: multiply');

  // Toggle Quality LOW -> filter must be bypassed; back to MEDIUM -> filter restored & shape-rendering=auto
  rtA1.setQuality('LOW');
  assert.equal(el1.getAttribute('filter'), null, 'LOW quality must bypass SVG blur/glow filters');
  rtA1.setQuality('MEDIUM');
  assert.equal(stageA1.getAttribute('shape-rendering'), 'auto', 'MEDIUM quality must set shape-rendering=auto');
  assert.ok(el1.getAttribute('filter')?.startsWith('url(#'), 'MEDIUM quality must restore SVG blur/glow filters');

  // Verify Mouse.hide() / Mouse.show() and destroy() restore
  rtA1._global.Mouse.hide();
  assert.equal(stageA1.style.cursor, 'none', 'AVM1 Mouse.hide() must set stage cursor:none');
  rtA1._global.Mouse.show();
  assert.equal(stageA1.style.cursor, '', 'AVM1 Mouse.show() must restore stage cursor');
  rtA1._global.Mouse.hide();
  assert.equal(stageA1.style.cursor, 'none');

  // Verify live FlashSound stereo panning via StereoPannerNode
  const snd = new rtA1._global.Sound();
  snd.attachSound('laser');
  snd.start(0, 1);
  assert.equal(audioPanners.length, 1, 'AVM1 Web Audio playback must attach StereoPannerNode when available');
  assert.equal(audioPanners[0].pan.value, 0, 'Initial pan must be 0');
  snd.setPan(-75);
  assert.ok(Math.abs(audioPanners[0].pan.value - (-0.75)) < 1e-6, 'Live FlashSound.setPan(-75) must update active StereoPannerNode to -0.75');
  snd.setVolume(50);
  assert.ok(Math.abs(audioGains[0].gain.value - (0.5 * 0.85)) < 1e-6, 'Live FlashSound.setVolume(50) must update active GainNode');

  rtA1.destroy();
  assert.equal(stageA1.style.cursor, '', 'AVM1 destroy() must restore stage cursor from Mouse.hide()');

  // 3) Verify AVM2 parity: PlaceObject3 blendMode/visible, flash.ui.Mouse.hide/show, stage.quality LOW/HIGH filter bypass
  const avm2Sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Float32Array, Float64Array, Int16Array, DataView, ArrayBuffer, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
  };
  avm2Sandbox.globalThis = avm2Sandbox;
  avm2Sandbox.window = avm2Sandbox;
  loadAvm2RuntimeIntoSandbox(avm2Sandbox);

  const avm2Prog = {
    v: 2, swfVer: 10, fps: 30, w: 400, h: 300, bg: '#0f172a', fc: 1,
    dc: '', l: [],
    sh: vmProg.sh,
    et: {}, bt: {}, sp: {}, sc: {}, abc: [],
    fr: [[
      { d: 1, c: 1, bm: 8, fl: [{ t: 'bl', bx: 8, by: 8 }] },
      { d: 2, c: 1, bm: 3, vis: 0 },
    ]],
  };
  const stageA2 = new MockSvgNode('svg');
  const rtA2 = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(avm2Prog)).toString('base64'), { engine: { vars: {} } });
  rtA2.mount(stageA2, stageA2);

  assert.equal(rtA2._rootGroup.style.isolation, 'isolate', 'AVM2 #avm2-root must set isolation:isolate');
  const a2Children = rtA2.rootDoc._children;
  assert.equal(a2Children.length, 2, 'AVM2 must mount both PlaceObject3 children');
  assert.equal(a2Children[0].blendMode, 'add', 'AVM2 PlaceObject3 bm=8 must set blendMode="add"');
  assert.equal(a2Children[0]._svgEl.style.mixBlendMode, 'plus-lighter', 'AVM2 ADD blendMode must set mix-blend-mode: plus-lighter');
  assert.ok(a2Children[0]._svgEl.getAttribute('filter')?.startsWith('url(#'), 'AVM2 HIGH quality must apply BlurFilter');
  assert.equal(a2Children[1].visible, false, 'AVM2 PlaceObject3 vis=0 must set visible=false');
  assert.equal(a2Children[1]._svgEl.getAttribute('display'), 'none', 'AVM2 PlaceObject3 vis=0 must set display="none"');
  assert.equal(a2Children[1]._svgEl.style.mixBlendMode, 'multiply', 'AVM2 PlaceObject3 bm=3 must set mix-blend-mode: multiply');

  // Quality toggle via stage.quality
  rtA2.stage.quality = 'LOW';
  assert.equal(stageA2.getAttribute('shape-rendering'), 'optimizeSpeed', 'AVM2 stage.quality="LOW" must set optimizeSpeed');
  assert.equal(a2Children[0]._svgEl.getAttribute('filter'), null, 'AVM2 LOW quality must bypass SVG filters');
  rtA2.stage.quality = 'HIGH';
  assert.equal(stageA2.getAttribute('shape-rendering'), 'geometricPrecision', 'AVM2 stage.quality="HIGH" must set geometricPrecision');
  assert.ok(a2Children[0]._svgEl.getAttribute('filter')?.startsWith('url(#'), 'AVM2 HIGH quality must restore SVG filters');

  // flash.ui.Mouse.hide() / show() + destroy() restore
  const mouseCls = rtA2._classes.get('flash.ui.Mouse');
  assert.ok(mouseCls && mouseCls.staticObj, 'AVM2 must register flash.ui.Mouse');
  mouseCls.staticObj.hide();
  assert.equal(stageA2.style.cursor, 'none', 'AVM2 Mouse.hide() must set stage cursor:none');
  mouseCls.staticObj.show();
  assert.equal(stageA2.style.cursor, '', 'AVM2 Mouse.show() must restore stage cursor');
  mouseCls.staticObj.hide();
  rtA2.destroy();
  assert.equal(stageA2.style.cursor, '', 'AVM2 destroy() must restore stage cursor from Mouse.hide()');

  console.log('✓ Test 10 passed: PlaceObject3 Blend Modes & Visibility, Custom Vector Cursors, Live Stereo Panning, Quality Toggle & Pre-Resolved AVM1 Jumps');
}

// ============================================================================
// TEST 11: ActionScript 3 (AVM2) Phase 1 Compatibility & Phase 2 IR/JIT Engine
//   - 3-level super() & super.method() inheritance (no infinite recursion)
//   - Private namespace isolation (CONSTANT_PrivateNs) between base & subclass
//   - astype / astypelate returning null on mismatch + interface is/as checks
//   - Pure-SVG BitmapData (lazy Uint32Array + pure-JS PNG) & Bitmap (<image>)
//   - Offline Loader.loadBytes() PNG sniffing & OPEN/PROGRESS/INIT/COMPLETE
//   - flash.utils reflection + ApplicationDomain + Vector3D/Matrix3D constants
//   - Pre-Decoded Flat ABC IR vs Lazy Basic-Block Native JS JIT benchmark + budget guard
// ============================================================================

async function testAvm2Phase1And2JitParity() {
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const avm2Exports: any = {};
  const avm2Sandbox: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Uint32Array, Int32Array, Float32Array, Float64Array, Int16Array, DataView, ArrayBuffer,
    TextDecoder, TextEncoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    document: mockDoc,
    module: { exports: avm2Exports },
  };
  avm2Sandbox.globalThis = avm2Sandbox;
  avm2Sandbox.window = avm2Sandbox;
  loadAvm2RuntimeIntoSandbox(avm2Sandbox);
  Object.assign(avm2Sandbox, avm2Sandbox.module.exports);

  // Helper to write ABC u30 and s24
  const encU30 = (v: number): number[] => {
    const out: number[] = [];
    let n = v >>> 0;
    do {
      let b = n & 0x7f;
      n >>>= 7;
      if (n !== 0) b |= 0x80;
      out.push(b);
    } while (n !== 0);
    return out;
  };
  const encS24 = (v: number): number[] => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff];
  const encStr = (s: string): number[] => {
    const buf = Buffer.from(s, 'utf8');
    return [...encU30(buf.length), ...Array.from(buf)];
  };

  // Assemble a real ABC v46.16 binary containing:
  //   - Interface IScorable
  //   - BaseEntity (extends flash.display.Sprite) with private var _secret=10, computeScore()->100, getBaseSecret()->_secret
  //   - MidEntity (extends BaseEntity) calling super() and super.computeScore() + 50
  //   - PlayerHero (extends MidEntity implements IScorable) with private var _secret=99, calling super(), super.computeScore() + 7, getHeroSecret()->_secret
  //   - Hot loop method sumLoop(n:int):int computing sum(0..n-1)
  //   - Infinite loop method spinForever():void to verify JIT budget enforcement
  //   - Type test method testTypes(obj:*):Array returning [obj is IScorable, obj as IScorable, obj as String, obj is BaseEntity]
  const strings = [
    '', // 1: empty package
    'flash.display', // 2
    'Sprite', // 3
    'IScorable', // 4
    'BaseEntity', // 5
    'MidEntity', // 6
    'PlayerHero', // 7
    '_secret', // 8
    'computeScore', // 9
    'getBaseSecret', // 10
    'getHeroSecret', // 11
    'sumLoop', // 12
    'spinForever', // 13
    'testTypes', // 14
    'String', // 15
    'ctorLog', // 16
    'BaseEntityPriv', // 17
    'PlayerHeroPriv', // 18
  ];
  // Namespaces (1-based):
  // 1: PackageNs('') kind=0x16, name=1
  // 2: PackageNs('flash.display') kind=0x16, name=2
  // 3: PrivateNs('BaseEntityPriv') kind=0x05, name=17
  // 4: PrivateNs('PlayerHeroPriv') kind=0x05, name=18
  const namespaces: [number, number][] = [
    [0x16, 1],
    [0x16, 2],
    [0x05, 17],
    [0x05, 18],
  ];
  // Multinames (1-based, all QName 0x07):
  // 1: flash.display.Sprite (ns 2, str 3)
  // 2: IScorable (ns 1, str 4)
  // 3: BaseEntity (ns 1, str 5)
  // 4: MidEntity (ns 1, str 6)
  // 5: PlayerHero (ns 1, str 7)
  // 6: BaseEntityPriv::_secret (ns 3, str 8)
  // 7: PlayerHeroPriv::_secret (ns 4, str 8)
  // 8: computeScore (ns 1, str 9)
  // 9: getBaseSecret (ns 1, str 10)
  // 10: getHeroSecret (ns 1, str 11)
  // 11: sumLoop (ns 1, str 12)
  // 12: spinForever (ns 1, str 13)
  // 13: testTypes (ns 1, str 14)
  // 14: String (ns 1, str 15)
  // 15: ctorLog (ns 1, str 16)
  const multinames: [number, number][] = [
    [2, 3], [1, 4], [1, 5], [1, 6], [1, 7],
    [3, 8], [4, 8], [1, 9], [1, 10], [1, 11],
    [1, 12], [1, 13], [1, 14], [1, 15], [1, 16],
  ];

  // Methods:
  // 0: script init (noop)
  // 1: cinit (noop)
  // 2: BaseEntity iinit -> constructsuper(0), this._secret(mn 6) = 10, this.ctorLog = 'B'
  // 3: BaseEntity.computeScore -> return 100
  // 4: BaseEntity.getBaseSecret -> return this._secret(mn 6)
  // 5: MidEntity iinit -> constructsuper(0), this.ctorLog = this.ctorLog + 'M'
  // 6: MidEntity.computeScore -> return super.computeScore() + 50
  // 7: PlayerHero iinit -> constructsuper(0), this._secret(mn 7) = 99, this.ctorLog = this.ctorLog + 'H'
  // 8: PlayerHero.computeScore -> return super.computeScore() + 7
  // 9: PlayerHero.getHeroSecret -> return this._secret(mn 7)
  // 10: PlayerHero.sumLoop(n) -> l2=0; l3=0; while (l3 < l1) { l2 = (l2 + l3)|0; l3++; } return l2;
  // 11: PlayerHero.spinForever() -> while(true){}
  // 12: PlayerHero.testTypes(x) -> return [x is IScorable, x as IScorable, x as String, x is BaseEntity]
  // 13: IScorable iinit (noop)
  const retVoid = [0x47];
  const baseIinitCode = [
    0xd0, 0x49, 0x00, // getlocal_0, constructsuper 0
    0xd0, 0x24, 10, 0x61, 6, // this.BasePriv::_secret = 10
    0xd0, 0x2c, 5, 0x61, 15, // this.ctorLog = "BaseEntity"
    0x47,
  ];
  const baseComputeCode = [0x24, 100, 0x48];
  const baseGetSecretCode = [0xd0, 0x66, 6, 0x48];
  const midIinitCode = [
    0xd0, 0x49, 0x00, // constructsuper 0
    0xd0, 0xd0, 0x66, 15, 0x2c, 6, 0xa0, 0x61, 15, // this.ctorLog = this.ctorLog + "MidEntity"
    0x47,
  ];
  const midComputeCode = [0xd0, 0x45, 8, 0, 0x24, 50, 0xc5, 0x48]; // super.computeScore() + 50
  const heroIinitCode = [
    0xd0, 0x49, 0x00, // constructsuper 0
    0xd0, 0x24, 99, 0x61, 7, // this.HeroPriv::_secret = 99
    0xd0, 0xd0, 0x66, 15, 0x2c, 7, 0xa0, 0x61, 15, // this.ctorLog += "PlayerHero"
    0x47,
  ];
  const heroComputeCode = [0xd0, 0x45, 8, 0, 0x24, 7, 0xc5, 0x48]; // super.computeScore() + 7
  const heroGetSecretCode = [0xd0, 0x66, 7, 0x48];

  // sumLoop(l1 = n):
  //   0: pushbyte 0 (2b), setlocal_2 (1b)      [sum = 0]
  //   3: pushbyte 0 (2b), setlocal_3 (1b)      [i = 0]
  //   6: jump -> cond (+6 bytes -> pc 16)      (4b: 0x10 s24)
  //  10: label                                 (1b: 0x09)
  //  11: getlocal_2, getlocal_3, add_i, setlocal_2 (4b)
  //  15: inclocal_i 3                          (2b: 0xc2 0x03)
  //  17: getlocal_3, getlocal_1, iflt -11      (6b: 0xd3 0xd1 0x15 s24 -> target pc=10 => off = 10 - 23 = -13)
  //  23: getlocal_2, returnvalue               (2b)
  const loopBody = [
    0x09, // pc 10
    0xd2, 0xd3, 0xc5, 0xd6, // pc 11..14
    0xc2, 0x03, // pc 15..16
  ];
  const condStartOffset = loopBody.length; // jump over loopBody (7 bytes)
  const backJumpOff = -(loopBody.length + 2 + 4); // target pc 10 from pc (10 + 7 + 6 = 23) => -13
  const sumLoopCode = [
    0x24, 0, 0xd6, // l2 = 0
    0x24, 0, 0xd7, // l3 = 0
    0x10, ...encS24(condStartOffset), // jump to cond
    ...loopBody,
    0xd3, 0xd1, 0x15, ...encS24(backJumpOff), // if (l3 < l1) jump to loopBody
    0xd2, 0x48, // return l2
  ];

  // spinForever(): label; jump -5
  const spinCode = [0x09, 0x10, ...encS24(-5), 0x47];

  // testTypes(l1): [l1 is IScorable(2), l1 as IScorable(2), l1 as String(14), l1 is BaseEntity(3)]
  const testTypesCode = [
    0xd1, 0xb2, 2,
    0xd1, 0x86, 2,
    0xd1, 0x86, 14,
    0xd1, 0xb2, 3,
    0x56, 4, // newarray 4
    0x48,
  ];

  const methodSpecs = [
    { params: 0, locals: 1, code: retVoid },        // 0 script init
    { params: 0, locals: 1, code: retVoid },        // 1 cinit
    { params: 0, locals: 1, code: baseIinitCode },  // 2 BaseEntity.iinit
    { params: 0, locals: 1, code: baseComputeCode },// 3 BaseEntity.computeScore
    { params: 0, locals: 1, code: baseGetSecretCode },// 4 BaseEntity.getBaseSecret
    { params: 0, locals: 1, code: midIinitCode },   // 5 MidEntity.iinit
    { params: 0, locals: 1, code: midComputeCode }, // 6 MidEntity.computeScore
    { params: 0, locals: 1, code: heroIinitCode },  // 7 PlayerHero.iinit
    { params: 0, locals: 1, code: heroComputeCode },// 8 PlayerHero.computeScore
    { params: 0, locals: 1, code: heroGetSecretCode },// 9 PlayerHero.getHeroSecret
    { params: 1, locals: 4, code: sumLoopCode },    // 10 PlayerHero.sumLoop
    { params: 0, locals: 1, code: spinCode },       // 11 PlayerHero.spinForever
    { params: 1, locals: 2, code: testTypesCode },  // 12 PlayerHero.testTypes
    { params: 0, locals: 1, code: retVoid },        // 13 IScorable.iinit
  ];

  const abcOut: number[] = [];
  // ABC version 46.16
  abcOut.push(16, 0, 46, 0);
  // ints=0, uints=0, doubles=0
  abcOut.push(0, 0, 0);
  // strings
  abcOut.push(...encU30(strings.length + 1));
  for (const s of strings) abcOut.push(...encStr(s));
  // namespaces
  abcOut.push(...encU30(namespaces.length + 1));
  for (const [kind, nameIdx] of namespaces) abcOut.push(kind, ...encU30(nameIdx));
  // nsSets = 0
  abcOut.push(0);
  // multinames
  abcOut.push(...encU30(multinames.length + 1));
  for (const [nsIdx, strIdx] of multinames) abcOut.push(0x07, ...encU30(nsIdx), ...encU30(strIdx));

  // method_info
  abcOut.push(...encU30(methodSpecs.length));
  for (const m of methodSpecs) {
    abcOut.push(...encU30(m.params), 0); // paramCount, returnType=0(*)
    for (let p = 0; p < m.params; p++) abcOut.push(0);
    abcOut.push(0, 0); // name=0, flags=0
  }
  // metadata = 0
  abcOut.push(0);

  // 4 classes: 0=IScorable, 1=BaseEntity, 2=MidEntity, 3=PlayerHero
  abcOut.push(...encU30(4));
  // Instance 0: IScorable (interface flag=0x04, super=0, ifaces=0, iinit=13, traits=0)
  abcOut.push(...encU30(2), 0, 0x04, 0, ...encU30(13), 0);
  // Instance 1: BaseEntity (super=Sprite(1), flags=0, ifaces=0, iinit=2, traits=4: _secret slot, ctorLog slot, computeScore, getBaseSecret)
  abcOut.push(...encU30(3), ...encU30(1), 0, 0, ...encU30(2), 4);
  abcOut.push(...encU30(6), 0x00, 1, 0, 0); // slot _secret (BaseEntityPriv)
  abcOut.push(...encU30(15), 0x00, 2, 0, 0); // slot ctorLog
  abcOut.push(...encU30(8), 0x01, 0, ...encU30(3)); // method computeScore -> m3
  abcOut.push(...encU30(9), 0x01, 0, ...encU30(4)); // method getBaseSecret -> m4
  // Instance 2: MidEntity (super=BaseEntity(3), flags=0, ifaces=0, iinit=5, traits=1: computeScore)
  abcOut.push(...encU30(4), ...encU30(3), 0, 0, ...encU30(5), 1);
  abcOut.push(...encU30(8), 0x01, 0, ...encU30(6)); // method computeScore -> m6
  // Instance 3: PlayerHero (super=MidEntity(4), flags=0, ifaces=[IScorable(2)], iinit=7, traits=6)
  abcOut.push(...encU30(5), ...encU30(4), 0, 1, ...encU30(2), ...encU30(7), 6);
  abcOut.push(...encU30(7), 0x00, 1, 0, 0); // slot _secret (PlayerHeroPriv)
  abcOut.push(...encU30(8), 0x01, 0, ...encU30(8)); // method computeScore -> m8
  abcOut.push(...encU30(10), 0x01, 0, ...encU30(9)); // method getHeroSecret -> m9
  abcOut.push(...encU30(11), 0x01, 0, ...encU30(10)); // method sumLoop -> m10
  abcOut.push(...encU30(12), 0x01, 0, ...encU30(11)); // method spinForever -> m11
  abcOut.push(...encU30(13), 0x01, 0, ...encU30(12)); // method testTypes -> m12

  // class_info (4 classes, all cinit=1, traits=0)
  for (let c = 0; c < 4; c++) abcOut.push(...encU30(1), 0);

  // script_info (1 script, init=0, 4 class traits)
  abcOut.push(1, 0, 4);
  abcOut.push(...encU30(2), 0x04, 1, 0); // IScorable -> class 0
  abcOut.push(...encU30(3), 0x04, 2, 1); // BaseEntity -> class 1
  abcOut.push(...encU30(4), 0x04, 3, 2); // MidEntity -> class 2
  abcOut.push(...encU30(5), 0x04, 4, 3); // PlayerHero -> class 3

  // method_body_info
  abcOut.push(...encU30(methodSpecs.length));
  for (let mi = 0; mi < methodSpecs.length; mi++) {
    const m = methodSpecs[mi];
    abcOut.push(
      ...encU30(mi), // method index
      16, // maxStack
      ...encU30(m.locals), // localCount
      0, // initScopeDepth
      8, // maxScopeDepth
      ...encU30(m.code.length),
      ...m.code,
      0, // exceptionCount
      0  // traitCount
    );
  }

  // Create a valid 2x2 embedded PNG bitmap for SymbolClass BitmapData test
  const sampleBmd = new avm2Sandbox.AS3BitmapData(4, 4, true, 0xff22cc88);
  const embeddedPngUrl = sampleBmd.toDataUrl();

  const prog = {
    v: 2, swfVer: 10, fps: 30, w: 640, h: 480, bg: '#0f172a', fc: 1,
    dc: 'PlayerHero', l: [], sh: {}, et: {}, bt: {}, sp: {}, sc: {},
    bm: { 42: { w: 4, h: 4, u: embeddedPngUrl } },
    sym: { 0: 'PlayerHero' },
    abc: [{ n: 'phase12_test', b64: Buffer.from(abcOut).toString('base64') }],
    fr: [[]],
  };

  const stageSvg = new MockSvgNode('svg');
  const rt = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(stageSvg, stageSvg);

  const hero = rt.rootDoc;
  assert.ok(hero, 'PlayerHero Document Class must mount');

  // 1) 3-level constructsuper chain ran cleanly without recursion!
  assert.equal(hero.ctorLog, 'BaseEntityMidEntityPlayerHero', '3-level constructsuper chain must run Base -> Mid -> Hero in order');

  // 2) 3-level super.computeScore() override chain (100 + 50 + 7 = 157)
  assert.equal(hero.computeScore(), 157, '3-level super.computeScore() chain must compute 100 + 50 + 7 = 157 without infinite recursion');

  // 3) Private namespace isolation between BaseEntity._secret (10) and PlayerHero._secret (99)
  assert.equal(hero.getBaseSecret(), 10, 'BaseEntity private _secret must remain 10');
  assert.equal(hero.getHeroSecret(), 99, 'PlayerHero private _secret must remain 99 (no collision with BaseEntity)');

  // 4) Interface checking & astype null-on-mismatch
  const typeRes = hero.testTypes(hero);
  assert.equal(typeRes[0], true, 'hero is IScorable must be true');
  assert.equal(typeRes[1], hero, 'hero as IScorable must return hero');
  assert.equal(typeRes[2], null, 'hero as String must return null (not hero!)');
  assert.equal(typeRes[3], true, 'hero is BaseEntity must be true');

  // 5) Reflection & new flash.* stdlib constants/geometry
  assert.equal(rt._globalScope.getQualifiedClassName(hero), 'PlayerHero');
  assert.equal(rt._globalScope.getQualifiedSuperclassName(hero), 'MidEntity');
  assert.equal(rt._globalScope.getQualifiedClassName(rt.stage), 'flash.display::Stage');
  const appDomain = rt._classes.get('flash.system.ApplicationDomain').staticObj.currentDomain;
  assert.equal(appDomain.hasDefinition('PlayerHero'), true);
  assert.equal(appDomain.getDefinition('flash.display::BitmapData'), rt._classes.get('flash.display.BitmapData'));
  assert.equal(rt._classes.get('flash.display.StageScaleMode').staticObj.NO_SCALE, 'noScale');
  const v1 = new avm2Sandbox.AS3Vector3D(1, 0, 0);
  const v2 = new avm2Sandbox.AS3Vector3D(0, 1, 0);
  const cross = v1.crossProduct(v2);
  assert.equal(cross.z, 1, 'Vector3D.crossProduct(X, Y) must equal Z');

  // 6) Pure-SVG BitmapData (lazy Uint32Array + pure-JS PNG encoder) + Bitmap (<image>, zero <canvas>)
  const bmd = new avm2Sandbox.AS3BitmapData(16, 16, true, 0x00000000);
  assert.equal(bmd._pixels, null, 'Fresh BitmapData must defer Uint32Array allocation until pixel mutation');
  bmd.fillRect(new avm2Sandbox.AS3Rectangle(2, 2, 6, 6), 0xffff0055);
  bmd.setPixel32(0, 0, 0x80112233);
  assert.equal(bmd.getPixel32(0, 0), 0x80112233);
  assert.equal(bmd.getPixel(3, 3), 0xff0055);
  assert.equal(bmd.hitTest(new avm2Sandbox.AS3Point(0, 0), 0xff, new avm2Sandbox.AS3Point(3, 3)), true);
  assert.equal(bmd.hitTest(new avm2Sandbox.AS3Point(0, 0), 0xff, new avm2Sandbox.AS3Point(10, 10)), false);
  const boundsRect = bmd.getColorBoundsRect(0xffffffff, 0xffff0055, true);
  assert.equal(boundsRect.x, 2);
  assert.equal(boundsRect.width, 6);
  const pngUrl = bmd.toDataUrl();
  assert.ok(pngUrl.startsWith('data:image/png;base64,'), 'BitmapData.toDataUrl() must produce pure-JS PNG data URL');
  const pngRaw = Buffer.from(pngUrl.slice('data:image/png;base64,'.length), 'base64');
  assert.equal(pngRaw[0], 0x89);
  assert.equal(pngRaw[1], 0x50); // 'P'
  assert.equal(pngRaw.readUInt32BE(16), 16, 'PNG IHDR width must be 16');
  assert.equal(pngRaw.readUInt32BE(20), 16, 'PNG IHDR height must be 16');

  const bmp = new avm2Sandbox.AS3Bitmap(rt, bmd);
  hero.addChild(bmp);
  rt.stage._syncSvg(mockDoc);
  assert.ok(bmp._imgEl && bmp._imgEl.tagName === 'image', 'AS3Bitmap must render pure W3C SVG <image>');
  assert.equal(bmp._imgEl.getAttribute('width'), '16');
  assert.equal(bmp._imgEl.getAttribute('href'), pngUrl);

  // 7) Offline Loader.loadBytes(ByteArray) -> decodes PNG & fires OPEN, PROGRESS, INIT, COMPLETE
  const ba = rt._instantiateClass(rt._classes.get('flash.utils.ByteArray'), []);
  for (let i = 0; i < pngRaw.length; i++) ba.writeByte(pngRaw[i]);
  const ldr = new avm2Sandbox.AS3Loader(rt);
  const ldrEvents: string[] = [];
  ldr.contentLoaderInfo.addEventListener('open', () => ldrEvents.push('open'));
  ldr.contentLoaderInfo.addEventListener('progress', () => ldrEvents.push('progress'));
  ldr.contentLoaderInfo.addEventListener('init', () => ldrEvents.push('init'));
  ldr.contentLoaderInfo.addEventListener('complete', () => ldrEvents.push('complete'));
  ldr.loadBytes(ba);
  assert.deepEqual(ldrEvents, ['open', 'progress', 'init', 'complete'], 'Loader.loadBytes must dispatch OPEN -> PROGRESS -> INIT -> COMPLETE');
  assert.ok(ldr.content instanceof avm2Sandbox.AS3Bitmap, 'Loader.content must be AS3Bitmap');
  assert.equal(ldr.contentLoaderInfo.width, 16);
  assert.equal(ldr.contentLoaderInfo.height, 16);

  // 8) Phase 2 Flat ABC IR vs Lazy Basic-Block Native JS JIT Parity, Budget Guard & Real Speed Benchmark!
  const N = 10000;
  const expectedSum = (N * (N - 1)) / 2;
  const jitBefore = rt._jitCompiledCount;
  // Calls 1..3 run on Flat IR interpreter
  rt._budgetRemaining = 450000;
  assert.equal(hero.sumLoop(N), expectedSum, 'Flat IR sumLoop(10000) must match exact sum');
  rt._budgetRemaining = 450000;
  assert.equal(hero.sumLoop(N), expectedSum);
  rt._budgetRemaining = 450000;
  assert.equal(hero.sumLoop(N), expectedSum);
  assert.equal(rt._jitCompiledCount, jitBefore, 'sumLoop JIT should not compile before hot threshold (4 calls)');

  // Call 4 triggers Lazy Native JS JIT compilation!
  rt._budgetRemaining = 450000;
  assert.equal(hero.sumLoop(N), expectedSum, 'Lazy JIT sumLoop(10000) must match exact sum');
  assert.equal(rt._jitCompiledCount, jitBefore + 1, 'Hot sumLoop method must compile via Lazy Basic-Block JS JIT at call 4');
  assert.ok(rt._jitCalls >= 1, 'Hot method must execute on Native JS JIT path');

  // Benchmark: 50 calls × 10,000-iteration AVM2 loop (500,000 loop iterations = ~4.5M AVM2 opcodes!)
  const benchRuns = 40;
  const tJitStart = Number(process.hrtime.bigint()) / 1e6;
  for (let r = 0; r < benchRuns; r++) {
    rt._budgetRemaining = 450000;
    const res = hero.sumLoop(N);
    if (res !== expectedSum) throw new Error('JIT parity mismatch');
  }
  const jitMs = Number(process.hrtime.bigint()) / 1e6 - tJitStart;

  // Compare against Flat IR (same exact method with JIT disabled on a fresh runtime)
  const rtIrOnly = new avm2Sandbox.ASTAVM2Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rtIrOnly._jitDisabled = true;
  rtIrOnly.mount(new MockSvgNode('svg'), new MockSvgNode('svg'));
  const heroIr = rtIrOnly.rootDoc;
  // Warm up IR once
  rtIrOnly._budgetRemaining = 450000;
  heroIr.sumLoop(N);
  const tIrStart = Number(process.hrtime.bigint()) / 1e6;
  for (let r = 0; r < benchRuns; r++) {
    rtIrOnly._budgetRemaining = 450000;
    const res = heroIr.sumLoop(N);
    if (res !== expectedSum) throw new Error('IR parity mismatch');
  }
  const irMs = Number(process.hrtime.bigint()) / 1e6 - tIrStart;
  const speedup = irMs / Math.max(0.01, jitMs);
  assert.ok(speedup > 2.0, `Expected Native JS JIT to be >2x faster than Flat IR interpreter (got ${speedup.toFixed(1)}x: IR=${irMs.toFixed(2)}ms vs JIT=${jitMs.toFixed(2)}ms)`);

  // Verify budget guard STILL protects infinite loops after JIT compilation!
  let jitBudgetTriggered = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    rt._budgetRemaining = 1000;
    try {
      hero.spinForever();
    } catch (err: any) {
      if (err && err.name === 'AVM2BudgetExceededError') jitBudgetTriggered = true;
    }
  }
  assert.equal(jitBudgetTriggered, true, 'JIT-compiled infinite loop must still throw AVM2BudgetExceededError');

  const rep = rt.getDebugReport();
  assert.ok(rep.runtimeSnapshot.irCompiledMethods > 0 && rep.runtimeSnapshot.jitCompiledMethods > 0, 'getDebugReport must expose IR & JIT counters');

  rtIrOnly.destroy();
  rt.destroy();
  console.log(`✓ Test 11 passed: AVM2 Phase 1+2 Parity (3-level super, private ns, interfaces, pure-SVG BitmapData/Bitmap/Loader) & JIT Benchmark (400k loop iters: Flat-IR=${irMs.toFixed(2)}ms vs Native-JIT=${jitMs.toFixed(2)}ms -> ${speedup.toFixed(1)}x speedup!)`);
}

// ============================================================================
// Test 12: AVM2 Phase 3 — 164/164 Opcodes, Cross-Method try/catch Unwinding,
//          E4X XML/XMLList, Pure-JS ByteArray Zlib/Inflate, Alchemy Domain
//          Memory & JIT MultinameL arr[i] Fast-Path Benchmark
// ============================================================================
async function testAvm2Phase3FullSpecAndSpeed() {
  const avm2Code = AVM2_RUNTIME_MODULES.map((file) =>
    fs.readFileSync(path.join(process.cwd(), 'static/player', file), 'utf8')
  ).join('\n');

  // 1) Verify 164/164 (100%) official Adobe AVM2 specification opcodes exist in _compileMethodIR!
  const allSpecOpcodes = [
    0x01,0x02,0x03,0x04,0x05,0x06,0x07,0x08,0x09,0x0c,0x0d,0x0e,0x0f,
    0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17,0x18,0x19,0x1a,0x1b,0x1c,0x1d,0x1e,0x1f,
    0x20,0x21,0x23,0x24,0x25,0x26,0x27,0x28,0x29,0x2a,0x2b,0x2c,0x2d,0x2e,0x2f,
    0x30,0x31,0x32,0x35,0x36,0x37,0x38,0x39,0x3a,0x3b,0x3c,0x3d,0x3e,
    0x40,0x41,0x42,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4a,0x4c,0x4e,0x4f,
    0x50,0x51,0x52,0x53,0x55,0x56,0x57,0x58,0x59,0x5a,0x5d,0x5e,0x5f,
    0x60,0x61,0x62,0x63,0x64,0x65,0x66,0x67,0x68,0x6a,0x6b,0x6c,0x6d,
    0x70,0x71,0x72,0x73,0x74,0x75,0x76,0x77,0x78,
    0x80,0x81,0x82,0x83,0x84,0x85,0x86,0x87,0x88,0x89,
    0x90,0x91,0x92,0x93,0x94,0x95,0x96,0x97,
    0xa0,0xa1,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xab,0xac,0xad,0xae,0xaf,
    0xb0,0xb1,0xb2,0xb3,0xb4,
    0xc0,0xc1,0xc2,0xc3,0xc4,0xc5,0xc6,0xc7,
    0xd0,0xd1,0xd2,0xd3,0xd4,0xd5,0xd6,0xd7,
    0xef,0xf0,0xf1,
  ];
  const irSlice = avm2Code.slice(avm2Code.indexOf('_compileMethodIR('), avm2Code.indexOf('_tryCompileMethodToJs('));
  const execSlice = avm2Code.slice(avm2Code.indexOf('_execMethod('));
  const missingIr = allSpecOpcodes.filter((op) => !new RegExp(`case\\s+0x${op.toString(16).padStart(2, '0')}\\b`).test(irSlice));
  const missingExec = allSpecOpcodes.filter((op) => !new RegExp(`case\\s+0x${op.toString(16).padStart(2, '0')}\\b`).test(execSlice));
  assert.deepEqual(missingIr, [], `Missing opcodes in _compileMethodIR: ${missingIr.map((x) => '0x' + x.toString(16)).join(', ')}`);
  assert.deepEqual(missingExec, [], `Missing opcodes in _execMethod: ${missingExec.map((x) => '0x' + x.toString(16)).join(', ')}`);

  // Create sandbox
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const sb: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Error, TypeError, RangeError, ReferenceError, SyntaxError,
    Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, Float64Array, DataView, ArrayBuffer,
    TextEncoder, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    module: { exports: {} },
  };
  sb.globalThis = sb;
  sb.window = sb;
  loadAvm2RuntimeIntoSandbox(sb);
  const { ASTAVM2Runtime, AS3ByteArray, AS3XML } = sb.module.exports;

  const prog = {
    v: 2, swfVer: 10, fps: 30, w: 400, h: 300, bg: '#000000', fc: 1,
    dc: '', l: [], sh: {}, et: {}, bt: {}, sp: {}, sc: {}, abc: [], fr: [[]],
  };
  const rt = new ASTAVM2Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(new MockSvgNode('svg'), new MockSvgNode('svg'));

  // 2) Pure-JS Synchronous ByteArray.compress / uncompress / deflate / inflate (vs real Node zlib!)
  const sampleText = ('St Josephs Educational Media Suite — Offline ActionScript 3 ByteArray RFC 1950/1951 Test! 0123456789\n').repeat(40);
  const ba1 = new AS3ByteArray();
  ba1.writeUTFBytes(sampleText);
  ba1.compress(); // zlib
  // Real Node zlib.inflateSync must decompress our AS3ByteArray.compress() output identically!
  const nodeInflated = zlib.inflateSync(Buffer.from(ba1._buf.subarray(0, ba1._len))).toString('utf8');
  assert.equal(nodeInflated, sampleText, 'AS3ByteArray.compress() must produce standard RFC 1950 zlib decodable by Node zlib.inflateSync');
  // And AS3ByteArray.uncompress() must restore it identically
  ba1.uncompress();
  assert.equal(ba1.toString(), sampleText, 'AS3ByteArray.uncompress() must round-trip compressed payload');

  // Real Node zlib.deflateSync (dynamic Huffman blocks!) -> AS3ByteArray.uncompress()!
  const realZlib = zlib.deflateSync(Buffer.from(sampleText, 'utf8'), { level: 9 });
  const ba2 = new AS3ByteArray();
  for (let i = 0; i < realZlib.length; i++) ba2.writeByte(realZlib[i]);
  ba2.uncompress();
  assert.equal(ba2.toString(), sampleText, 'AS3ByteArray.uncompress() must decode real dynamic-Huffman RFC 1950 zlib streams');

  // Real Node zlib.deflateRawSync -> AS3ByteArray.inflate()!
  const realRaw = zlib.deflateRawSync(Buffer.from(sampleText, 'utf8'), { level: 6 });
  const ba3 = new AS3ByteArray();
  for (let i = 0; i < realRaw.length; i++) ba3.writeByte(realRaw[i]);
  ba3.inflate();
  assert.equal(ba3.toString(), sampleText, 'AS3ByteArray.inflate() must decode raw DEFLATE streams');

  // Small input (triggers fixed Huffman in zlib)
  const smallText = 'hello fixed huffman world!';
  const fixedZlib = zlib.deflateSync(Buffer.from(smallText, 'utf8'));
  const ba4 = new AS3ByteArray();
  for (let i = 0; i < fixedZlib.length; i++) ba4.writeByte(fixedZlib[i]);
  ba4.uncompress();
  assert.equal(ba4.toString(), smallText, 'AS3ByteArray.uncompress() must decode fixed-Huffman DEFLATE streams');

  // 3) Synthetic ABC bytecode testing:
  //    (a) Cross-method try/catch unwinding through a JIT-compiled intermediate frame!
  //    (b) E4X XML & XMLList (QNameA @attr read/write, child, getdescendants 0x59, for each..in, esc_xelem 0x71, esc_xattr 0x72, checkfilter 0x78)
  //    (c) Alchemy Domain Memory (si8/16/32, sf32/64, li8/16/32, lf32/64, sxi1/8/16)
  //    (d) Coercion opcodes (coerce_b/i/d/u/o, convert_o, dxns, dxnslate, pushnamespace, hasnext)
  //    (e) JIT MultinameL (0x1b) arr[i] fast-path benchmark (100,000 reads!)
  const s24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];
  const mockAbc: any = {
    cpool: {
      ints: [0],
      uints: [0],
      doubles: [0, 3.25],
      strings: ['', 'BOOM_FROM_CALLEE', 'id', 'item', 'tag', 'a<b&c', 'x"y', 'http://example.com/ns'],
      namespaces: [{ kind: 0, name: '' }, { kind: 0x16, name: 'http://example.com/ns' }],
      multinames: [
        { kind: 0, ns: '', name: '*', qname: '*', isPrivate: false, isAttr: false, isRuntimeName: false, isRuntimeNs: false },
        { kind: 0x1b, ns: '', name: '', qname: '*', isPrivate: false, isAttr: false, isRuntimeName: true, isRuntimeNs: false }, // 1: MultinameL arr[i]
        { kind: 0x0d, ns: '', name: 'id', qname: 'id', isPrivate: false, isAttr: true, isRuntimeName: false, isRuntimeNs: false }, // 2: QNameA @id
        { kind: 0x07, ns: '', name: 'item', qname: 'item', isPrivate: false, isAttr: false, isRuntimeName: false, isRuntimeNs: false }, // 3: QName item
        { kind: 0x07, ns: '', name: 'tag', qname: 'tag', isPrivate: false, isAttr: false, isRuntimeName: false, isRuntimeNs: false }, // 4: QName tag
      ],
    },
    methods: [
      // Method 0: leafThrower(shouldThrow) -> if (l1) throw "BOOM_FROM_CALLEE"; return "SAFE";
      {
        paramCount: 1, flags: 0, optionals: [],
        body: {
          localCount: 2, exceptions: [],
          code: new Uint8Array([
            0xd1, // getlocal1 (shouldThrow)
            0x12, ...s24(3), // iffalse +3 -> skip throw
            0x2c, 1, // pushstring "BOOM_FROM_CALLEE"
            0x03, // throw
            0x24, 99, // pushbyte 99
            0x48, // returnvalue
          ]),
        },
      },
      // Method 1: jitMiddle(shouldThrow) -> callstatic method 0 (gets JIT-compiled on call 4!)
      {
        paramCount: 1, flags: 0, optionals: [],
        body: {
          localCount: 2, exceptions: [],
          code: new Uint8Array([
            0xd0, // getlocal0
            0xd1, // getlocal1
            0x44, 0, 1, // callstatic method 0, argc=1
            0x48, // returnvalue
          ]),
        },
      },
      // Method 2: callerWithTry(shouldThrow) -> try { return jitMiddle(l1); } catch (e) { return "CAUGHT:" + e; }
      {
        paramCount: 1, flags: 0, optionals: [],
        body: {
          localCount: 3,
          exceptions: [{ from: 0, to: 6, target: 6, excTypeIdx: 0, varNameIdx: 0 }],
          code: new Uint8Array([
            0xd0, // 0: getlocal0
            0xd1, // 1: getlocal1
            0x44, 1, 1, // 2..4: callstatic method 1 (jitMiddle), argc=1
            0x48, // 5: returnvalue
            // catch target (pc=6): exception value is on top of stack!
            0xd6, // 6: setlocal2
            0xd2, // 7: getlocal2
            0x48, // 8: returnvalue
          ]),
        },
      },
      // Method 3: e4xTest(xml) -> sets xml.@id = "42", iterates for each (x in xml..tag) summing Number(x), returns [xml.@id.toString(), sum, esc_xelem("a<b&c"), esc_xattr('x"y')]
      {
        paramCount: 1, flags: 0, optionals: [],
        body: {
          localCount: 6, exceptions: [],
          code: new Uint8Array([
            // xml.@id = "42"
            0xd1, 0x24, 42, 0x61, 2, // getlocal1, pushbyte 42, setproperty @id (mn 2)
            // l2 = xml..tag (getdescendants mn 4)
            0xd1, 0x78, 0x59, 4, 0xd6, // getlocal1, checkfilter, getdescendants(4), setlocal2
            // l3 = 0 (index), l4 = 0 (sum)
            0x24, 0, 0xd7, // l3 = 0
            0x24, 0, 0x63, 4, // l4 = 0
            // loop (pc=17): hasnext2 l2, l3 (3 bytes) + iffalse +13 (4 bytes -> pc=37)
            0x32, 2, 3,
            0x12, ...s24(13),
            0x62, 4, // getlocal4 (sum)
            0xd2, 0xd3, 0x23, // getlocal2, getlocal3, nextvalue
            0x75, // convert_d
            0xa0, // add
            0x63, 4, // setlocal4
            0x10, ...s24(-20), // jump back to pc=17 (37 - 20 = 17)
            // Build result array: [xml.@id.toString(), sum, esc_xelem("a<b&c"), esc_xattr('x"y')]
            0xd1, 0x66, 2, 0x70, // xml.@id -> convert_s
            0x62, 4, // sum
            0x2c, 5, 0x71, // pushstring "a<b&c", esc_xelem
            0x2c, 6, 0x72, // pushstring 'x"y', esc_xattr
            0x56, 4, // newarray 4
            0x48, // returnvalue
          ]),
        },
      },
      // Method 4: alchemyDomainMemTest() -> tests si8/16/32, sf32/64, li8/16/32, lf32/64, sxi1/8/16 + coerce_b/i/d/u/o + dxns/pushnamespace
      {
        paramCount: 0, flags: 0, optionals: [],
        body: {
          localCount: 2, exceptions: [],
          code: new Uint8Array([
            0x06, 7, // dxns "http://example.com/ns"
            0x31, 1, 0x29, // pushnamespace 1, pop
            // si8(0xfe, addr=0) -> li8(0)=254 -> sxi8 -> -2
            0x25, 0xfe, 0x01, 0x24, 0, 0x3a,
            // si16(0xfffe, addr=4) -> li16(4)=65534 -> sxi16 -> -2
            0x25, 0xfe, 0xff, 0x03, 0x24, 4, 0x3b,
            // si32(123456, addr=8)
            0x25, 0xc0, 0xc4, 0x07, 0x24, 8, 0x3c,
            // sf32(3.25, addr=16)
            0x2f, 1, 0x24, 16, 0x3d,
            // sf64(3.25, addr=24)
            0x2f, 1, 0x24, 24, 0x3e,
            // Read back & test sxi1(1)=-1, sxi8(li8(0))=-2, sxi16(li16(4))=-2, li32(8)=123456, lf32(16)=3.25, lf64(24)=3.25, coerce_b(1)=true, coerce_i(7.9)=7, coerce_u(-1)=4294967295
            0x24, 1, 0x50, // sxi1(1) = -1
            0x24, 0, 0x35, 0x51, // sxi8(li8(0)) = -2
            0x24, 4, 0x36, 0x52, // sxi16(li16(4)) = -2
            0x24, 8, 0x37, // li32(8) = 123456
            0x24, 16, 0x38, // lf32(16) = 3.25
            0x24, 24, 0x39, // lf64(24) = 3.25
            0x24, 1, 0x81, // coerce_b(1) = true
            0x2f, 1, 0x83, // coerce_i(3.25) = 3
            0x24, 0xff, 0x88, // coerce_u(-1) = 4294967295
            0x21, 0x89, // coerce_o(undefined) = null
            0x56, 10, // newarray 10
            0x48,
          ]),
        },
      },
      // Method 5: sumArrayJit(arr, n) -> hot loop reading arr[i] via MultinameL (0x1b)
      {
        paramCount: 2, flags: 0, optionals: [],
        body: {
          localCount: 4, exceptions: [],
          code: new Uint8Array([
            0x24, 0, 0xd6, // l2 (sum) = 0
            0x24, 0, 0xd7, // l3 (i) = 0
            // loop (pc=6): if (!(l3 < l2_arg=l2? wait: l1=arr, l2=n, l3=sum, l4=i! Let's use l3=sum, l4=i!)
            0x10, ...s24(0),
          ]),
        },
      },
    ],
  };
  // Cleanly assemble Method 5: sumArrayJit(arr=l1, n=l2) using l3=sum, l4=i
  mockAbc.methods[5] = {
    paramCount: 2, flags: 0, optionals: [],
    body: {
      localCount: 5, exceptions: [],
      code: new Uint8Array([
        0x24, 0, 0xd7,       // 0..2: l3 (sum) = 0
        0x24, 0, 0x63, 4,    // 3..6: l4 (i) = 0
        // loop (pc=7): if (l4 >= l2) goto done (+17)
        0x62, 4,             // 7..8: getlocal4 (i)
        0xd2,                // 9: getlocal2 (n)
        0x18, ...s24(17),    // 10..13: ifge +17 -> pc=31
        0xd3,                // 14: getlocal3 (sum)
        0xd1,                // 15: getlocal1 (arr)
        0x62, 4,             // 16..17: getlocal4 (i)
        0x66, 1,             // 18..19: getproperty MultinameL(1) -> arr[i]
        0xc5,                // 20: add_i
        0xd7,                // 21: setlocal3 (sum)
        0xc2, 4,             // 22..23: inclocal_i 4 (i++)
        0x10, ...s24(-21),   // 24..27: jump back to pc=7 (28 - 21 = 7)
        0x01, 0x01, 0x01,    // 28..30: nop padding -> pc=31
        0xd3,                // 31: getlocal3 (sum)
        0x48,                // 32: returnvalue
      ]),
    },
  };

  // (a) Cross-method try/catch unwinding — warm up jitMiddle so it is JIT-compiled, then unwind through it!
  for (let k = 0; k < 5; k++) {
    assert.equal(rt._execMethod(mockAbc, 2, rt._globalScope, [false]), 99);
  }
  assert.equal(mockAbc.methods[1]._jitState, 1, 'jitMiddle must be JIT-compiled before cross-method throw test');
  const caughtVal = rt._execMethod(mockAbc, 2, rt._globalScope, [true]);
  assert.equal(caughtVal, 'BOOM_FROM_CALLEE', 'Cross-method try/catch must unwind uncaught throw across JIT intermediate frames');

  // (b) E4X XML & XMLList test (both bytecode and describeType().@name!)
  const xmlDoc = new AS3XML('<root id="1"><group><tag>10</tag><tag>25</tag></group><tag>7</tag></root>');
  const e4xRes = rt._execMethod(mockAbc, 3, rt._globalScope, [xmlDoc]);
  assert.deepEqual(Array.from(e4xRes), ['42', 42, 'a&lt;b&amp;c', 'x&quot;y'], 'E4X @attr, descendants, for each..in, esc_xelem & esc_xattr must match AS3 spec');
  const dt = rt._globalScope.describeType(rt.stage);
  assert.equal(dt.attribute('name').toString(), 'flash.display::Stage', 'describeType() must return queryable AS3XML');

  // (c) Alchemy Domain Memory + Coercions (run 5 times to verify both Flat IR AND JIT paths!)
  const domainMem = new AS3ByteArray();
  domainMem.length = 64;
  rt._classes.get('flash.system.ApplicationDomain').staticObj.currentDomain.domainMemory = domainMem;
  for (let run = 0; run < 5; run++) {
    const dmRes = rt._execMethod(mockAbc, 4, rt._globalScope, []);
    assert.deepEqual(Array.from(dmRes), [-1, -2, -2, 123456, 3.25, 3.25, true, 3, 4294967295, null], `Alchemy domainMemory & coercions must match on run ${run + 1}`);
  }
  assert.equal(mockAbc.methods[4]._jitState, 1, 'Alchemy domainMemory method must JIT-compile cleanly');

  // (d) JIT MultinameL (0x1b) arr[i] fast-path benchmark (100,000 array reads!)
  const arrSize = 10000;
  const testArr = Array.from({ length: arrSize }, (_, i) => i + 1);
  const expectedArrSum = (arrSize * (arrSize + 1)) / 2;
  // Warm up (4 calls -> triggers JIT)
  for (let w = 0; w < 5; w++) {
    rt._budgetRemaining = 450000;
    assert.equal(rt._execMethod(mockAbc, 5, rt._globalScope, [testArr, arrSize]), expectedArrSum);
  }
  assert.equal(mockAbc.methods[5]._jitState, 1, 'sumArrayJit must JIT-compile');
  const tArrStart = Number(process.hrtime.bigint()) / 1e6;
  for (let r = 0; r < 10; r++) {
    rt._budgetRemaining = 450000;
    const s = rt._execMethod(mockAbc, 5, rt._globalScope, [testArr, arrSize]);
    if (s !== expectedArrSum) throw new Error('MultinameL JIT array sum mismatch');
  }
  const arrJitMs = Number(process.hrtime.bigint()) / 1e6 - tArrStart;
  assert.ok(arrJitMs < 150, `100,000 JIT MultinameL arr[i] reads should complete in <150ms (got ${arrJitMs.toFixed(2)}ms)`);

  rt.destroy();
  console.log(`✓ Test 12 passed: AVM2 Phase 3 — 164/164 (100%) Spec Opcodes, Cross-Method JIT try/catch Unwinding, E4X XML/XMLList, Pure-JS ByteArray Zlib/Inflate, Alchemy Domain Memory & MultinameL arr[i] JIT (100k reads in ${arrJitMs.toFixed(2)}ms!)`);
}

// ============================================================================
// Test 13: Browser-Native SWF Lifting (DefineBinaryData Tag 87 -> ByteArrayAsset,
//          SoundStreamHead2/SoundStreamBlock Stitching, Animated SVG <clipPath>
//          Masks & Live DefineMorphShape Ratio Interpolation)
// ============================================================================
async function testBrowserNativeSwfLifting() {
  // 1) Build a real binary SWF v10 containing:
  //    - Tag 69 (FileAttributes: AS3)
  //    - Tag 87 (DefineBinaryData, charId=7) holding a real zlib-compressed XML level config!
  //    - Tag 76 (SymbolClass) linking charId=7 -> "LevelDataAsset"
  //    - Tag 45 (SoundStreamHead2: 22050Hz 16-bit mono PCM-LE)
  //    - Tag 19 (SoundStreamBlock) across Frames 1 & 2
  const xmlPayload = '<level id="7"><title>St Josephs Native SWF</title></level>';
  const zlibPayload = zlib.deflateSync(Buffer.from(xmlPayload, 'utf8'));
  const bdBody = new Uint8Array(6 + zlibPayload.length);
  bdBody[0] = 7; bdBody[1] = 0; // charId = 7
  // bytes 2..5 reserved = 0
  bdBody.set(zlibPayload, 6);

  const symName = 'LevelDataAsset';
  const symBody: number[] = [1, 0, 7, 0]; // count=1, charId=7
  for (let i = 0; i < symName.length; i++) symBody.push(symName.charCodeAt(i));
  symBody.push(0);

  // SoundStreamHead2 (Tag 45): playbackFlags=0x0a, streamFlags=(3<<4)|(2<<2)|(1<<1)|0 = 0x3a (PCM-LE 22050 16-bit mono), avgSamples=4
  const streamHeadBody = [0x0a, 0x3a, 0x04, 0x00];
  const pcmChunk1 = [0x00, 0x10, 0x00, 0x20];
  const pcmChunk2 = [0x00, 0x30, 0x00, 0x40];

  const swfBytes = buildSwf([
    makeTag(69, [0x08, 0x00, 0x00, 0x00]), // FileAttributes (AS3)
    makeTag(87, Array.from(bdBody)),       // DefineBinaryData (charId=7)
    makeTag(76, symBody),                  // SymbolClass (7 -> LevelDataAsset)
    makeTag(45, streamHeadBody),           // SoundStreamHead2 (PCM-LE)
    makeTag(19, pcmChunk1),                // SoundStreamBlock (Frame 1)
    makeTag(1, []),                        // ShowFrame 1
    makeTag(19, pcmChunk2),                // SoundStreamBlock (Frame 2)
    makeTag(1, []),                        // ShowFrame 2
  ], { width: 400, height: 300, fps: 24, version: 10 });

  const res = await transpileSwfToAst(swfBytes.buffer.slice(swfBytes.byteOffset, swfBytes.byteOffset + swfBytes.byteLength), 'native-lift-test.swf');
  assert.equal(res.success, true, 'SWF with DefineBinaryData + SoundStream must transpile cleanly');
  const m = res.astSource.match(/\(:swf-vm\s+"([^"]+)"\)/);
  assert.ok(m, 'Transpiled AS3 SWF must emit (:swf-vm "...") payload');
  const vmProg = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));

  // Verify Tag 87 DefineBinaryData was captured (NOT skipped!)
  assert.ok(vmProg.bd && vmProg.bd[7], 'vmProgram.bd[7] must contain base64 DefineBinaryData payload');
  assert.ok(!vmProg.dbg.sk.includes(87), 'Tag 87 must no longer be marked as skipped');
  // Verify SoundStreamHead2 + 2 SoundStreamBlocks were stitched into a single Web Audio SwfSoundDef!
  assert.ok(vmProg.sn && vmProg.sn[65001], 'Stitched SoundStream must be emitted into vmProgram.sn[65001]');
  assert.equal(vmProg.sn[65001].fmt, 3, 'Stitched SoundStream format must preserve PCM-LE (3)');
  const stitchedBytes = Buffer.from(vmProg.sn[65001].b64, 'base64');
  assert.deepEqual(Array.from(stitchedBytes), [...pcmChunk1, ...pcmChunk2], 'Stitched SoundStream bytes must match concatenated Frame 1 + Frame 2 blocks');
  assert.ok(vmProg.sf.some((ev: any) => ev.id === 65001 && ev.f === 1), 'Stitched SoundStream must emit StartSound trigger on Frame 1');

  // 2) Mount in ASTAVM2Runtime: instantiate mx.core.ByteArrayAsset subclass -> uncompress() -> AS3XML!
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const sb: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Error, TypeError, RangeError, ReferenceError, SyntaxError,
    Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, Float64Array, DataView, ArrayBuffer,
    TextEncoder, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    module: { exports: {} },
  };
  sb.globalThis = sb;
  sb.window = sb;
  loadAvm2RuntimeIntoSandbox(sb);
  const { ASTAVM2Runtime, AS3XML } = sb.module.exports;

  // Augment program with an animated clipDepth mask + live DefineMorphShape across 2 frames!
  vmProg.fc = 2;
  vmProg.sh = {
    10: { p: [{ d: 'M 0 0 L 50 0 L 50 50 L 0 50 Z', f: '#ffffff' }], bb: [0, 0, 50, 50] },
    11: { p: [{ d: 'M 0 0 L 200 0 L 200 200 L 0 200 Z', f: '#38bdf8' }], bb: [0, 0, 200, 200] },
  };
  vmProg.mo = {
    20: {
      s: 'M 0 0 L 100 0 L 100 100 Z',
      e: 'M 20 20 L 200 0 L 200 200 Z',
      sf: '#000000',
      ef: '#ffffff',
      st: 'none',
      sw: 1,
      bb: [0, 0, 200, 200],
    },
  };
  vmProg.fr = [
    [
      { d: 1, c: 10, cd: 2, m: [1, 0, 0, 1, 0, 0] },      // Mask at x=0 clipping depth 2
      { d: 2, c: 11, m: [1, 0, 0, 1, 0, 0] },              // Masked shape
      { d: 3, c: 20, r: 0, m: [1, 0, 0, 1, 0, 0] },        // Morph shape at 0%
    ],
    [
      { d: 1, c: 10, cd: 2, m: [1, 0, 0, 1, 120, 40] },    // Mask moved to (120, 40) on Frame 2!
      { d: 2, c: 11, m: [1, 0, 0, 1, 0, 0] },              // Masked shape
      { d: 3, c: 20, r: 32768, m: [1, 0, 0, 1, 0, 0] },    // Morph shape at ~50%!
    ],
  ];

  const rt = new ASTAVM2Runtime(vmProg, { engine: { vars: {} }, doc: mockDoc });
  const stageEl = new MockSvgNode('svg');
  rt.mount(stageEl, stageEl);

  // Test embedded ByteArrayAsset subclass instantiation
  const baAssetBase = rt._classes.get('mx.core.ByteArrayAsset');
  assert.ok(baAssetBase, 'mx.core.ByteArrayAsset must be registered');
  const levelClsDesc = {
    qname: 'LevelDataAsset',
    simpleName: 'LevelDataAsset',
    superClass: baAssetBase,
    abc: { cpool: {}, methods: [] },
    instInfo: { iinit: -1 },
    instanceTraits: new Map(),
    staticTraits: new Map(),
    privateTraits: new Map(),
    staticObj: {},
    scopeChain: [],
    symbolCharId: 7,
  };
  const embeddedBa = rt._instantiateClass(levelClsDesc, []);
  assert.equal(embeddedBa.length, zlibPayload.length, 'ByteArrayAsset subclass must pre-populate bytes from Tag 87 DefineBinaryData');
  embeddedBa.uncompress();
  const parsedXml = new AS3XML(embeddedBa.toString());
  assert.equal(parsedXml.attribute('id').toString(), '7');
  assert.equal(parsedXml.child('title').toString(), 'St Josephs Native SWF');

  // Verify Frame 1 animated mask + morph shape
  const maskSlot1 = rt.rootDoc._timelineByDepth.get(1);
  assert.ok(maskSlot1 && maskSlot1.maskEl, 'Frame 1 must mount SVG <clipPath> for clipDepth mask');
  assert.equal(maskSlot1.lastMatStr, 'matrix(1 0 0 1 0 0)');
  const morphSlot1 = rt.rootDoc._timelineByDepth.get(3);
  assert.ok(morphSlot1 && morphSlot1.child && morphSlot1.child._morphPathEl, 'Frame 1 must mount pure-SVG morph shape');
  assert.equal(morphSlot1.child._morphPathEl.getAttribute('d'), 'M 0 0 L 100 0 L 100 100 Z');
  assert.equal(morphSlot1.child._morphPathEl.getAttribute('fill'), '#000000');

  // Advance to Frame 2 -> verify BOTH animated <clipPath> transform update AND 50% morph interpolation!
  rt.rootDoc.gotoAndStop(2);
  const maskSlot2 = rt.rootDoc._timelineByDepth.get(1);
  assert.equal(maskSlot2.lastMatStr, 'matrix(1 0 0 1 120 40)', 'Animated clipDepth <clipPath> must update transform matrix on Frame 2');
  const maskChildTransform = maskSlot2.maskEl.children[0] && maskSlot2.maskEl.children[0].getAttribute('transform');
  assert.ok(maskChildTransform && maskChildTransform.includes('matrix(1 0 0 1 120 40)'), 'SVG <clipPath> child must carry updated Frame 2 matrix');

  const morphD2 = morphSlot1.child._morphPathEl.getAttribute('d');
  const morphFill2 = morphSlot1.child._morphPathEl.getAttribute('fill');
  assert.equal(morphD2, 'M 10 10 L 150 0 L 150 150 Z', 'DefineMorphShape path must interpolate linearly at ratio=32768 (~50%)');
  assert.equal(morphFill2, '#808080', 'DefineMorphShape fill color must interpolate linearly to #808080 at 50%');

  rt.destroy();
  console.log('✓ Test 13 passed: Browser-Native SWF Lifting (Tag 87 DefineBinaryData -> mx.core.ByteArrayAsset + Zlib/XML, SoundStreamHead2/Block Stitching, Animated SVG <clipPath> Masks & Live DefineMorphShape Interpolation)');
}

async function testAvm2GameplaySpecParity() {
  const mockDoc = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const sb: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Error, TypeError, RangeError, ReferenceError, SyntaxError,
    Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, Float64Array, DataView, ArrayBuffer,
    TextEncoder, TextDecoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDoc,
    module: { exports: {} },
  };
  sb.globalThis = sb;
  sb.window = sb;
  loadAvm2RuntimeIntoSandbox(sb);
  const { ASTAVM2Runtime, AS3Sprite, AS3TextField, AS3Event } = sb.module.exports;

  const prog = {
    v: 2, swfVer: 10, w: 640, h: 480, fps: 30, bg: '#ffffff', fc: 1, as3: 1,
    l: [], sh: {}, et: {}, bt: {}, sp: {}, fr: [[]], abc: [],
  };
  const stageSvg = new MockSvgNode('svg');
  const container = new MockSvgNode('g');
  stageSvg.appendChild(container);
  const rt = new ASTAVM2Runtime(prog, { engine: { vars: {} }, doc: mockDoc, stageSvg, container });
  rt.mount(container, stageSvg);

  // 1) Stage viewport clipPath must wrap #avm2-root with instance-scoped #swf-stage-clip-*
  const clipWrap = container.children.find((c: any) => c.getAttribute('id') === 'avm2-stage-clip-root');
  const expectedStageClip = `url(#${rt._stageClipId})`;
  assert.ok(
    clipWrap && /^url\(#swf-stage-clip-\d+\)$/.test(String(clipWrap.getAttribute('clip-path') || '')) && clipWrap.getAttribute('clip-path') === expectedStageClip,
    'AVM2 must wrap #avm2-root in an instance-scoped #swf-stage-clip-* clipPath'
  );
  const defsNode = stageSvg.querySelector('defs');
  const stageClipEl = defsNode && defsNode.children.find((n: any) => n.getAttribute('id') === rt._stageClipId);
  assert.ok(stageClipEl, 'AVM2 must mount matching scoped stage <clipPath> inside <defs>');

  // 2) DisplayObjectContainer empty-interior hit-testing must NOT block underlying TextField
  const tf = new AS3TextField(rt, { x: 0, y: 0, w: 180, h: 36, fs: 24, col: '#000000', al: 0, t: 'EDITME', ed: 1, mx: 8 });
  tf.x = 200;
  tf.y = 200;
  rt.rootDoc.addChild(tf);

  const hudOverlay = new AS3Sprite(rt);
  const cornerA = new AS3Sprite(rt);
  cornerA.graphics.beginFill(0x333333, 1);
  cornerA.graphics.drawRect(0, 0, 40, 40);
  cornerA.graphics.endFill();
  const cornerB = new AS3Sprite(rt);
  cornerB.x = 580;
  cornerB.y = 420;
  cornerB.graphics.beginFill(0x333333, 1);
  cornerB.graphics.drawRect(0, 0, 40, 40);
  cornerB.graphics.endFill();
  hudOverlay.addChild(cornerA);
  hudOverlay.addChild(cornerB);
  rt.rootDoc.addChild(hudOverlay);
  rt.stage._syncSvg(mockDoc);

  // Verify #000000 black text color is preserved (not coerced to #ffffff) and transparent unfocused fill
  assert.equal(tf.textColor, 0x000000, 'Black #000000 TextField color must not fall back to white');
  assert.equal(tf._textEl.getAttribute('fill'), '#000000', 'SVG text fill must render #000000');
  assert.equal(tf._bgRectEl.getAttribute('fill'), 'transparent', 'Input TextField with background=false must render transparent fill');
  assert.equal(tf.length, 6, 'TextField.length must return character count');

  // Click center of tf (inside hudOverlay AABB, outside cornerA/cornerB) -> must focus tf!
  let changeEvents = 0;
  tf.addEventListener(AS3Event.CHANGE, () => { changeEvents++; });
  rt.handleUniversalMediaInput({ kind: 'pointer-down', stageX: 250, stageY: 215 });
  rt.handleUniversalMediaInput({ kind: 'pointer-up', stageX: 250, stageY: 215 });
  assert.equal(rt.stage.focus, tf, 'Clicking through empty HUD container AABB must focus underlying input TextField');

  rt.handleUniversalMediaInput({ kind: 'key-down', key: 'Backspace', code: 'Backspace', keyCode: 8 });
  rt.handleUniversalMediaInput({ kind: 'key-up', key: 'Backspace', code: 'Backspace', keyCode: 8 });
  assert.equal(tf.text, 'EDITM', 'Backspace must delete last character of focused input TextField');
  assert.equal(tf.length, 5, 'TextField.length must update after Backspace');
  assert.equal(changeEvents, 1, 'Editing input TextField must dispatch Event.CHANGE');

  // Multiline wrapping must emit <tspan> lines
  const multiTf = new AS3TextField(rt, { x: 0, y: 0, w: 100, h: 80, fs: 16, col: '#ffffff', al: 0, t: 'Words wrap across multiple SVG lines cleanly', ml: 1 });
  rt.rootDoc.addChild(multiTf);
  rt.stage._syncSvg(mockDoc);
  assert.ok(multiTf._textEl.children.length >= 2, 'Multiline TextField must wrap into multiple <tspan> children');

  // 3) FallbackEventDispatcher deduplication, priority sorting, and capture/target/bubble
  const order: string[] = [];
  const lowFn = () => { order.push('low'); };
  const highFn = () => { order.push('high'); };
  const parentSprite = new AS3Sprite(rt);
  const childSprite = new AS3Sprite(rt);
  parentSprite.addChild(childSprite);
  parentSprite.addEventListener('ping', () => { order.push('parent-capture'); }, true, 0);
  parentSprite.addEventListener('ping', () => { order.push('parent-bubble'); }, false, 0);
  childSprite.addEventListener('ping', lowFn, false, -10);
  childSprite.addEventListener('ping', highFn, false, 10);
  childSprite.addEventListener('ping', highFn, false, 10); // duplicate must be ignored
  childSprite.dispatchEvent(new AS3Event('ping', true));
  assert.deepEqual(order, ['parent-capture', 'high', 'low', 'parent-bubble'], 'EventDispatcher must deduplicate, sort by priority, and propagate capture->target->bubble');

  // 4) Native superclass constructsuper (0x49) argument forwarding (e.g. Box2DAS StepEvent extends Event calling super("onStep"))
  const nativeEventCls = rt._classes.get('flash.events.Event');
  assert.ok(nativeEventCls, 'flash.events.Event class descriptor must exist');
  const stepEvInst = new AS3Event('', false, false);
  const customStepCls = {
    qname: 'Box2DAS.Common.StepEvent',
    simpleName: 'StepEvent',
    superClass: nativeEventCls,
    abc: null,
    instInfo: { iinit: -1 },
    instanceTraits: new Map(),
    staticTraits: new Map(),
    privateTraits: new Map(),
    staticObj: {},
    scopeChain: [],
  };
  rt._opConstructSuper(customStepCls, stepEvInst, ['onStep', true, false]);
  assert.equal(stepEvInst.type, 'onStep', 'constructsuper into native Event must preserve custom event type argument');
  assert.equal(stepEvInst.bubbles, true, 'constructsuper into native Event must preserve bubbles argument');

  rt.destroy();
  console.log('✓ Test 14 passed: AVM2 Gameplay Spec Parity (Container Hit-Testing, TextField Editing/#000000/Wrapping, EventDispatcher Priority+Dedup, Native constructsuper, Stage ClipPath)');
}

async function testAvm1DeferredSpawnTransformAndFlash6Keys() {
  // Build a minimal Flash 6 SWF where:
  // - Frame 1 has a root DoAction checking lowercase key.isDown(key.Right) and key.isDown(key.Left)
  // - Frame 2 spawns child sprite "unit" (ID 10) at (140, 220) DURING step() (_deferSvgCommit === true)
  // - Frame 3 moves child sprite "unit" to (200, 260) via PlaceObject2 move
  const shapeBytes = makeTag(2, [
    ...u16le(1),
    ...encodeRect(0, 400, 0, 400),
    1, // fill style count
    0, 0xff, 0x00, 0x00, // solid red
    0, // line style count
    0x10, // numFillBits=1, numLineBits=0
    0x00, // EndShapeRecord
  ]);
  const sprite10 = makeTag(39, [
    ...u16le(10),
    ...u16le(1), // 1 frame
    ...makeTag(26, [0x02, ...u16le(1), ...u16le(1)]), // PlaceObject2 charId=1 depth=1
    ...makeTag(1, []), // ShowFrame
    ...makeTag(0, []), // End
  ]);
  // Flash 6 lowercase: key.isDown(key.Right); key.isDown(key.Left);
  const keyCheckAction = makeTag(12, [
    ...actionPush([{ t: 'str', v: 'key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'Right' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'isDown' }]), 0x52, 0x17,
    ...actionPush([{ t: 'str', v: 'key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'Left' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 1 }, { t: 'str', v: 'key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'isDown' }]), 0x52, 0x17,
    0x00,
  ]);
  const placeFrame2 = makeTag(26, [
    0x26, // hasName | hasMatrix | hasCharacter
    ...u16le(5), // depth 5
    ...u16le(10), // charId 10
    ...encodeIdentityMatrix(140 * 20, 220 * 20),
    ...cstr('unit'),
  ]);
  const moveFrame3 = makeTag(26, [
    0x05, // hasMatrix | move
    ...u16le(5), // depth 5
    ...encodeIdentityMatrix(200 * 20, 260 * 20),
  ]);
  const stopAction = makeTag(12, [0x07, 0x00]);
  const swf = buildSwf([
    shapeBytes,
    sprite10,
    keyCheckAction,
    makeTag(1, []), // ShowFrame 1
    placeFrame2,
    makeTag(1, []), // ShowFrame 2
    moveFrame3,
    stopAction,
    makeTag(1, []), // ShowFrame 3
  ], { width: 500, height: 400, fps: 30, version: 6 });

  const parsed = await transpileSwfToAst(swf.buffer.slice(swf.byteOffset, swf.byteOffset + swf.byteLength), 'deferred-spawn-test');
  assert.equal(parsed.success, true, `Transpile failed: ${parsed.error}`);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const vmProg = JSON.parse(Buffer.from(vmB64, 'base64').toString('utf8'));
  const kbCodes = (vmProg.kb || []).map((k: any) => k.code);
  assert.ok(kbCodes.includes('ArrowRight') && kbCodes.includes('ArrowLeft'), `Flash 6 lowercase key.isDown(key.Right/Left) must populate kb with ArrowRight/ArrowLeft, got ${JSON.stringify(kbCodes)}`);

  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const stage = new MockSvgNode('svg');
  const rt = new ASTAVM1Runtime(vmB64, { engine: { vars: {}, isMuted: false } });
  rt.mount(stage, stage);

  // Step into frame 2 during deferred SVG commit tick: "unit" spawns mid-tick and MUST commit its SVG transform!
  rt.step(1 / 30);
  const unitSlot = rt.rootClip._childrenByDepth.get(5);
  assert.ok(unitSlot && unitSlot.obj, 'Mid-tick spawned MovieClip "unit" must exist on frame 2');
  assert.equal(unitSlot.obj.svgEl.getAttribute('transform'), 'translate(140 220)', 'Mid-tick spawned MovieClip must commit initial SVG transform');
  assert.equal(unitSlot.obj.svgEl.getAttribute('visibility'), 'visible', 'Mid-tick spawned MovieClip must commit visibility="visible"');

  // Step into frame 3: PlaceObject2 move MUST update the SVG transform cleanly
  rt.step(1 / 30);
  assert.equal(unitSlot.obj.svgEl.getAttribute('transform'), 'translate(200 260)', 'Mid-tick spawned MovieClip must continue committing updated SVG transforms on subsequent frames');

  rt.destroy();
  console.log('✓ Test 15 passed: AVM1 Deferred-Tick Spawned MovieClip SVG Commit & Flash 5/6 Case-Insensitive Key Detection');
}

// ============================================================================
// TEST 16: Pure-JS Vector hitTest(x,y,true) on <defs>/Hidden/Scrolled Clips,
//          _uid Target-Path Cache Isolation, getBounds/_width Parity & 1-Tick Key Latch
// ============================================================================

async function testAvm1HitTestDefsGetBoundsUidAndKeyLatch() {
  const { ASTAVM1Runtime } = createAvm1Sandbox();

  // Root onEnterFrame checks Key.isDown(Key.UP) and increments upSeenCount
  // ActionScript: if (Key.isDown(38)) { upSeenCount = upSeenCount + 1; }
  const incBlock = [
    ...actionPush([{ t: 'str', v: '_root.upSeenCount' }, { t: 'str', v: '_root.upSeenCount' }]),
    0x1c, // GetVariable
    ...actionPush([{ t: 'int', v: 1 }]),
    0x0a, // Add
    0x1d, // SetVariable
  ];
  const enterFrameBody = [
    ...actionPush([{ t: 'int', v: 38 }, { t: 'int', v: 1 }, { t: 'str', v: 'Key' }]),
    0x1c,
    ...actionPush([{ t: 'str', v: 'isDown' }]),
    0x52, // CallMethod Key.isDown(38)
    0x12, // Not
    0x9d, 0x02, 0x00, ...u16le(incBlock.length), // If (!isDown) skip incBlock
    ...incBlock,
    0x00,
  ];
  const initAction = [
    ...actionPush([{ t: 'str', v: 'upSeenCount' }, { t: 'int', v: 0 }]),
    0x1d,
    0x00,
  ];

  // Shapes:
  // charId 1: Right-triangle slope (0,100)-(100,0)-(100,100) — point (20,20) is inside AABB but OUTSIDE fill; (80,80) is INSIDE fill
  // charId 2: Curved door arch (quadratic Q arch from (0,80) up over (25,-20) to (50,80))
  const prog = {
    v: 1, swfVer: 8, fps: 30, w: 550, h: 400, bg: '#ffffff', fc: 1,
    l: [],
    sh: {
      1: {
        p: [['M 0 100 L 100 0 L 100 100 Z', '#22c55e', 'none', 0]],
        bb: [0, 0, 100, 100],
      },
      2: {
        p: [['M 0 80 L 0 20 Q 25 -10 50 20 L 50 80 Z', '#f59e0b', 'none', 0]],
        bb: [0, 0, 50, 80],
      },
    },
    et: {},
    bt: {},
    sp: {
      10: { fc: 1, l: [], fr: [[{ d: 1, c: 1 }]], ac: [] }, // slope clip
      11: { fc: 1, l: [], fr: [[{ d: 1, c: 2 }]], ac: [] }, // door clip
      12: { fc: 1, l: [], fr: [[{ d: 1, c: 11, n: 'door', m: [1, 0, 0, 1, 600, 200] }, { d: 2, c: 10, n: 'slope', m: [1, 0, 0, 1, 0, 0] }]], ac: [] }, // level container
      13: { fc: 1, l: [], fr: [[{ d: 1, c: 11, n: 'door', m: [1, 0, 0, 1, 10, 10] }]], ac: [] }, // sibling room
    },
    exp: {},
    fr: [[
      { d: 1, c: 12, n: 'roomA', m: [1, 0, 0, 1, 0, 0] },
      { d: 2, c: 13, n: 'roomB', m: [1, 0, 0, 1, 0, 0] },
      { d: 3, c: 10, n: 'watcher', ca: [{ f: 0x0002, b64: Buffer.from(enterFrameBody).toString('base64') }] },
    ]],
    ac: [{ f: 1, b64: Buffer.from(initAction).toString('base64') }],
  };

  const stage = new MockSvgNode('svg');
  const rt = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(stage, stage);

  const roomA = rt.rootClip.getChildByName('roomA');
  const roomB = rt.rootClip.getChildByName('roomB');
  assert.ok(roomA && roomB, 'roomA and roomB must mount');
  assert.notEqual(roomA._uid, roomB._uid, 'Every AVM1MovieClip must have a unique _uid');

  // 1) _targetPathCache must NEVER collide between sibling clips resolving identical relative path "door"
  const doorA = rt._resolveTargetPath('door', roomA);
  const doorB = rt._resolveTargetPath('door', roomB);
  assert.equal(doorA, roomA.getChildByName('door'), '_resolveTargetPath("door", roomA) must resolve roomA.door');
  assert.equal(doorB, roomB.getChildByName('door'), '_resolveTargetPath("door", roomB) must resolve roomB.door (no _uid cache poisoning)');
  assert.notEqual(doorA, doorB, 'roomA.door and roomB.door must be distinct clips');

  // 2) Pure-JS shape-accurate hitTest(x, y, true) on <defs>-backed triangle slope
  const slope = roomA.getChildByName('slope');
  assert.equal(slope.hitTest(20, 20, false), true, 'AABB hitTest(20, 20, false) must be true inside slope bounding box');
  assert.equal(slope.hitTest(20, 20, true), false, 'Shape hitTest(20, 20, true) must be false in empty corner above diagonal slope');
  assert.equal(slope.hitTest(80, 80, true), true, 'Shape hitTest(80, 80, true) must be true on solid side of diagonal slope');

  // 3) Hidden (_visible = false) curved door trigger inside a scrolled parent container (roomA._x = -400)
  rt._setClipProp(roomA, '_x', -400);
  rt._setClipProp(doorA, '_visible', false);
  // doorA local (600,200) + roomA (-400,0) => stage (200..250, 200..280)
  assert.equal(doorA.hitTest(225, 250, true), true, 'Hidden scrolled door trigger must hitTest(stageX, stageY, true) === true inside arch');
  assert.equal(doorA.hitTest(202, 202, true), false, 'Curved door arch corner outside quadratic curve must hitTest(..., true) === false');
  assert.equal(doorA.hitTest(625, 250, true), false, 'Old unscrolled door coordinate must hitTest(..., true) === false after scrolling');

  // 4) getBounds() & _width/_height on _visible = false clip, omitted targetSpace, and scrolled _root
  assert.equal(rt._getClipProp(doorA, '_width'), 50, '_visible=false clip must still report real _width');
  assert.equal(rt._getClipProp(doorA, '_height'), 80, '_visible=false clip must still report real _height');
  const localB = doorA.getBounds();
  assert.equal(localB.xMin, 0, 'getBounds() with no arg must default to local space xMin=0');
  assert.equal(localB.xMax, 50, 'getBounds() with no arg must default to local space xMax=50');
  rt._setClipProp(rt.rootClip, '_x', -100);
  const rootB = doorA.getBounds(rt.rootClip);
  assert.equal(rootB.xMin, 200, 'getBounds(_root) must undo _root._x scroll offset (stage 100 -> root 200)');
  assert.equal(rootB.xMax, 250, 'getBounds(_root) xMax must be 250 regardless of _root scroll');

  // 5) Drawing API shape-accurate hitTest(x, y, true)
  const drawClip = rt.rootClip.createEmptyMovieClip('drawHit', 50);
  drawClip.beginFill(0xff0000, 100);
  drawClip.moveTo(0, 0);
  drawClip.lineTo(60, 0);
  drawClip.lineTo(0, 60);
  drawClip.endFill();
  rt._setClipProp(rt.rootClip, '_x', 0);
  assert.equal(drawClip.hitTest(10, 10, true), true, 'Drawing API triangle must hitTest true inside fill');
  assert.equal(drawClip.hitTest(50, 50, true), false, 'Drawing API triangle must hitTest false outside fill');

  // 6) Sub-frame quick-tap 1-tick key latch for ArrowUp (38)
  const KeyObj = rt._global.Key;
  rt.triggerKeyDown(38, 38);
  rt.triggerKeyUp(38);
  assert.equal(KeyObj.isDown(38), false, 'Synchronously after keyup outside stepFrame, Key.isDown(38) must be false');
  rt.stepOneSwfFrame();
  assert.equal(rt.rootClip._vars.upSeenCount, 1, 'Quick tap of ArrowUp between frames must be observed by onEnterFrame Key.isDown(38) on the next frame');
  rt.stepOneSwfFrame();
  assert.equal(rt.rootClip._vars.upSeenCount, 1, 'Latched quick tap must clear after 1 frame and never stick');

  // 7) Flash AVM1 dot-path coercion (String(mc)/targetPath(mc) = "_level0.a.b") vs slash _target ("/a/b")
  assert.equal(doorA.toString(), '_level0.roomA.door', 'MovieClip.toString() must use Flash dot-path notation');
  assert.equal(rt._toStr(doorA), '_level0.roomA.door', 'AVM1 string coercion of MovieClip must use Flash dot-path notation');
  assert.equal(rt._global.targetPath(doorA), '_level0.roomA.door', 'Global targetPath(mc) must return Flash dot-path notation');
  assert.equal(rt._getClipProp(doorA, '_target'), '/roomA/door', 'MovieClip._target must preserve Flash slash-path notation');

  // 8) Flash-spec Key.getAscii() returns 0 for non-printable special keys (ArrowUp) and ASCII code for printable keys
  assert.equal(rt._resolveFlashAsciiFromEvent({ key: 'ArrowUp', code: 'ArrowUp' }, 38), 0, 'ArrowUp must have Flash Key.getAscii() === 0');
  assert.equal(rt._resolveFlashAsciiFromEvent({ key: 's', code: 'KeyS' }, 83), 115, 'Lowercase s must have Flash Key.getAscii() === 115');
  rt.triggerKeyDown(38);
  assert.equal(KeyObj.getCode(), 38, 'Key.getCode() must return 38 for ArrowUp');
  assert.equal(KeyObj.getAscii(), 0, 'Key.getAscii() must return 0 for ArrowUp');
  rt.triggerKeyUp(38);

  // 9) Debug report exposes root transform, hitTest counters, and clip worldBBox
  rt._setClipProp(rt.rootClip, '_x', -200);
  rt._setClipProp(rt.rootClip, '_y', -100);
  const dbg = rt.getDebugReport();
  assert.equal(dbg.runtimeSnapshot.rootX, -200, 'getDebugReport must expose rootX');
  assert.equal(dbg.runtimeSnapshot.rootY, -100, 'getDebugReport must expose rootY');
  assert.ok(dbg.runtimeSnapshot.keyGetCodeCalls >= 1, 'getDebugReport must track Key.getCode() invocations');
  assert.ok(dbg.runtimeSnapshot.hitTestSummary.ptCalls >= 1, 'getDebugReport must track point hitTest calls');

  rt.destroy();
  console.log('✓ Test 16 passed: Pure-JS Vector hitTest(x,y,true) on <defs>/Hidden/Scrolled Clips, _uid Cache Isolation, getBounds Parity, Dot-Path/Key.getAscii Spec & 1-Tick Key Latch');
}

// ============================================================================
// TEST 17: AVM1TextField Transform & Parent Bounds Invalidation + Tag 8 JPEGTables / Tag 6 DefineBits
// ============================================================================

async function testAvm1TextFieldBoundsAndJpegTablesDefineBits() {
  // 1) AVM1TextField moved via _x/_y and resized via _width/_height must update parent MovieClip._height & getBounds()
  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const prog = {
    v: 1, swfVer: 8, fps: 30, w: 300, h: 500, bg: '#000000', fc: 1,
    l: [], sh: {}, et: {}, bt: {}, sp: {}, exp: {},
    fr: [[]],
    ac: [],
  };
  const stage = new MockSvgNode('svg');
  const rt = new ASTAVM1Runtime(Buffer.from(JSON.stringify(prog)).toString('base64'), { engine: { vars: {} } });
  rt.mount(stage, stage);

  const listBox = rt.rootClip.createEmptyMovieClip('listBox', 10);
  // Create 5 stacked TextFields initialized offscreen (-10000, -10000) and then positioned via _setClipProp
  const tfs: any[] = [];
  for (let i = 0; i < 5; i++) {
    const tf = listBox.createTextField(`row${i}`, i + 1, -10000, -10000, 150, 20);
    tf.text = `Item ${i}`;
    tfs.push(tf);
  }
  // Immediately reposition them into a vertical stack (y = 0, 20, 40, 60, 80)
  for (let i = 0; i < 5; i++) {
    rt._setClipProp(tfs[i], '_x', 75);
    rt._setClipProp(tfs[i], '_y', i * 20);
  }

  assert.equal(rt._getClipProp(listBox, '_height'), 100, 'Parent MovieClip._height must reflect repositioned TextField stack (5 * 20 = 100, not stale 20)');
  assert.equal(rt._getClipProp(listBox, '_width'), 150, 'Parent MovieClip._width must equal TextField width (150)');
  const lb = listBox.getBounds(rt.rootClip);
  assert.equal(lb.xMin, 75, 'Parent getBounds xMin must reflect TextField _x = 75');
  assert.equal(lb.xMax, 225, 'Parent getBounds xMax must be 75 + 150 = 225');
  assert.equal(lb.yMin, 0, 'Parent getBounds yMin must be 0');
  assert.equal(lb.yMax, 100, 'Parent getBounds yMax must be 100');

  // Mutating last TextField's _y and _height via _setClipProp must immediately invalidate parent bounds cache
  rt._setClipProp(tfs[4], '_y', 120);
  rt._setClipProp(tfs[4], '_height', 40);
  assert.equal(rt._getClipProp(tfs[4], '_height'), 40, 'TextField._height setter must update reported height');
  assert.equal(rt._getClipProp(listBox, '_height'), 160, 'Parent MovieClip._height must update to 120 + 40 = 160 after TextField mutation');

  // Hiding the bottom TextField excludes it from visible getLocalBBox(0, false)
  rt._setClipProp(tfs[4], '_visible', false);
  assert.equal(listBox.getLocalBBox(0, false).h, 80, 'Hidden TextField must be excluded from visible parent getLocalBBox(0, false)');
  assert.equal(listBox.getLocalBBox(0, true).h, 160, 'Hidden TextField must still be included in getLocalBBox(0, true)');
  rt.destroy();

  // 2) Binary SWF Tag 8 (JPEGTables with legacy FF D9 FF D8 prefix) + Tag 6 (DefineBits) stitching
  // Shared DQT table payload (FF DB 00 05 00 10 10) wrapped with legacy SWF prefix FF D9 FF D8 ... FF D9
  const jpegTablesTagPayload = [
    0xff, 0xd9, 0xff, 0xd8, // legacy SWF erroneous prefix
    0xff, 0xd8,             // SOI
    0xff, 0xdb, 0x00, 0x05, 0x00, 0x10, 0x10, // DQT marker
    0xff, 0xd9,             // EOI
  ];
  // DefineBits (Tag 6) charId=7 + legacy prefix + SOI + SOF0/SOS stub + EOI
  const defineBitsPayload = [
    ...u16le(7),
    0xff, 0xd9, 0xff, 0xd8, // legacy SWF erroneous prefix
    0xff, 0xd8,             // SOI (stripped when stitched after JPEGTables)
    0xff, 0xc0, 0x00, 0x06, 0x08, 0x00, 0x01, 0x00, 0x01, // SOF0 stub
    0xff, 0xda, 0x00, 0x02, 0x3f, // SOS stub
    0xff, 0xd9,             // EOI
  ];
  const swfBytes = buildSwf([
    makeTag(8, jpegTablesTagPayload),
    makeTag(6, defineBitsPayload),
    makeTag(12, [0x07, 0x00]), // DoAction: stop() so :swf-vm payload is emitted
    makeTag(1, []), // ShowFrame
  ], { width: 200, height: 150, fps: 24, version: 8 });

  const transpiled = await transpileSwfToAst(swfBytes, 'jpeg-tables-test');
  const vmMatch = transpiled.astSource.match(/:swf-vm\s+"([^"]+)"/);
  assert.ok(vmMatch, 'Transpiled SWF must emit :swf-vm payload');
  const vmProg = JSON.parse(Buffer.from(vmMatch[1], 'base64').toString('utf8'));
  const bmp7 = vmProg.bm && vmProg.bm['7'];
  assert.ok(bmp7 && typeof bmp7.u === 'string' && bmp7.u.startsWith('data:image/jpeg;base64,'), 'Tag 6 DefineBits must decode into a JPEG data URI');

  const stitched = Buffer.from(bmp7.u.slice('data:image/jpeg;base64,'.length), 'base64');
  assert.equal(stitched[0], 0xff, 'Stitched JPEG must start with SOI 0xFF');
  assert.equal(stitched[1], 0xd8, 'Stitched JPEG must start with SOI 0xD8');
  assert.equal(stitched[2], 0xff, 'Stitched JPEG must immediately follow SOI with JPEGTables DQT marker 0xFF');
  assert.equal(stitched[3], 0xdb, 'Stitched JPEG must contain DQT marker 0xDB from Tag 8 JPEGTables');
  // Verify SOF0 (FF C0) from DefineBits follows directly after the 7-byte DQT segment (at offset 9)
  assert.equal(stitched[9], 0xff, 'DefineBits SOF0 marker must seamlessly follow stitched JPEGTables');
  assert.equal(stitched[10], 0xc0, 'DefineBits SOF0 marker byte must be 0xC0');
  assert.equal(stitched[stitched.length - 2], 0xff, 'Stitched JPEG must terminate with EOI 0xFF');
  assert.equal(stitched[stitched.length - 1], 0xd9, 'Stitched JPEG must terminate with EOI 0xD9');

  const skipped = transpiled.metadata.skippedTagIds || [];
  assert.ok(!skipped.includes(6) && !skipped.includes(8), 'Tag 6 and Tag 8 must no longer be reported in skippedTagIds');

  console.log('✓ Test 17 passed: AVM1TextField Transform & Parent Bounds Invalidation + Tag 8 JPEGTables / Tag 6 DefineBits Stitching');
}

// ============================================================================
// TEST 18: Same-charId Placement Replacement Lifecycle (placementGen + clipActions)
//          & Live AVM1/AVM2 DefineMorphShape + Morph clipDepth Mask Interpolation
// ============================================================================

async function testSwfPlacementReplacementAndMorphMaskInterpolation() {
  // 1) Binary SWF v6 fixture:
  //    Sprite #20 ("actor"): 1 frame setting `this.spawnCount = (this.spawnCount || 0) + 1;`
  //    Main timeline (3 frames):
  //      Frame 1: PlaceObject2(d=1, c=20, n="actor") with NO clipActions; DoAction sets actor.staleMarker = "old".
  //      Frame 2: RemoveObject2(d=1) + PlaceObject2(d=1, c=20, n="actor") WITH onClipEvent(enterFrame) incrementing _root.reboundTicks.
  //      Frame 3: PlaceObject2(d=1, hasMove=1 only) moving actor (same placement generation, must NOT reset!) + stop().
  const actorF1Action = [
    ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'ctorCount' }, { t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'ctorCount' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 1 }]), 0x47,
    0x4f,
    0x00,
  ];
  const actorSprite = makeTag(39, [
    ...u16le(20), // charId 20
    ...u16le(1),  // frameCount 1
    ...makeTag(12, actorF1Action),
    ...makeTag(1, []), // ShowFrame
    ...makeTag(0, []), // End
  ]);

  // onClipEvent(enterFrame): _root.reboundTicks = (_root.reboundTicks || 0) + 1;
  const enterFrameAction = [
    ...actionPush([{ t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'reboundTicks' }, { t: 'str', v: '_root' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'reboundTicks' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 1 }]), 0x47,
    0x4f,
    0x00,
  ];

  // Frame 1: root init + place actor without clipActions
  const rootF1Init = [
    ...actionPush([{ t: 'str', v: 'ctorCount' }, { t: 'int', v: 0 }]), 0x1d,
    ...actionPush([{ t: 'str', v: 'reboundTicks' }, { t: 'int', v: 0 }]), 0x1d,
    ...actionPush([{ t: 'str', v: 'actor' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'staleMarker' }, { t: 'str', v: 'old' }]), 0x4f,
    0x00,
  ];
  const placeActorF1 = makeTag(26, [
    0x22, // hasName | hasCharacter
    ...u16le(1),  // depth 1
    ...u16le(20), // charId 20
    ...cstr('actor'),
  ]);

  // Frame 2: RemoveObject2(d=1) + PlaceObject2(d=1, c=20, n="actor") WITH clipActions (SWF 6 => 32-bit flags)
  const removeActorF2 = makeTag(28, [...u16le(1)]);
  const placeActorF2 = makeTag(26, [
    0xa2, // hasClipActions | hasName | hasCharacter
    ...u16le(1),  // depth 1
    ...u16le(20), // same charId 20!
    ...cstr('actor'),
    ...u16le(0),                 // CLIPACTIONS reserved
    ...u32le(0x02),              // allEventFlags: enterFrame
    ...u32le(0x02),              // record eventFlags: enterFrame
    ...u32le(enterFrameAction.length),
    ...enterFrameAction,
    ...u32le(0),                 // end clipActions
  ]);

  // Frame 3: Move-only PlaceObject2 (hasMove=0x01 | hasMatrix=0x04 = 0x05) + stop()
  const moveActorF3 = makeTag(26, [
    0x05,
    ...u16le(1),
    ...encodeIdentityMatrix(400, 200), // x=20, y=10
  ]);

  const swfReplace = buildSwf([
    actorSprite,
    placeActorF1,
    makeTag(12, rootF1Init),
    makeTag(1, []), // ShowFrame 1
    removeActorF2,
    placeActorF2,
    makeTag(1, []), // ShowFrame 2
    moveActorF3,
    makeTag(12, [0x07, 0x00]), // stop()
    makeTag(1, []), // ShowFrame 3
  ], { width: 320, height: 240, fps: 30, version: 6 });

  const parsed = await transpileSwfToAst(
    swfReplace.buffer.slice(swfReplace.byteOffset, swfReplace.byteOffset + swfReplace.byteLength),
    'same-char-replace.swf'
  );
  assert.equal(parsed.success, true, `transpileSwfToAst failed: ${parsed.error}`);
  const vmB64 = extractSwfVmB64(parsed.astSource);
  const vmProg = JSON.parse(Buffer.from(vmB64, 'base64').toString('utf8'));

  // Parser must emit incremented placement generation `g` on Frame 2 and preserve it on Frame 3 move-only
  const f1Entry = vmProg.fr[0].find((e: any) => e.d === 1);
  const f2Entry = vmProg.fr[1].find((e: any) => e.d === 1);
  const f3Entry = vmProg.fr[2].find((e: any) => e.d === 1);
  assert.equal(f1Entry.g, undefined, 'Initial placement must omit g (generation 0)');
  assert.equal(f2Entry.g, 1, 'RemoveObject2 + same-charId PlaceObject2 must increment placement generation g=1');
  assert.equal(f3Entry.g, 1, 'Move-only PlaceObject2 must preserve placement generation g=1');
  assert.ok(f2Entry.ci !== undefined || (Array.isArray(f2Entry.ca) && f2Entry.ca.length > 0), 'Replaced placement must carry clipActions');

  // AVM1 runtime verification
  const { ASTAVM1Runtime } = createAvm1Sandbox();
  const stage1 = new MockSvgNode('svg');
  const rt1 = new ASTAVM1Runtime(vmB64, { engine: { vars: {} } });
  rt1.mount(stage1, stage1);

  const actorF1 = rt1.rootClip.getChildByName('actor');
  assert.ok(actorF1, 'actor must mount on Frame 1');
  assert.equal(actorF1._vars.staleMarker, 'old', 'Frame 1 DoAction must set actor.staleMarker');
  assert.equal(rt1.rootClip._vars.ctorCount, 1, 'Frame 1 must initialize actor once');
  assert.equal(rt1.rootClip._vars.reboundTicks, 0, 'Frame 1 actor has no enterFrame clipAction');

  // Step to Frame 2: actor must be destroyed and recreated with new enterFrame clipAction
  rt1.stepOneSwfFrame();
  const actorF2 = rt1.rootClip.getChildByName('actor');
  assert.ok(actorF2 && actorF2 !== actorF1, 'Same-charId RemoveObject2 + PlaceObject2 must instantiate a fresh MovieClip');
  assert.equal(actorF2._vars.staleMarker, undefined, 'Fresh MovieClip must not retain stale properties from previous placement');
  assert.equal(rt1.rootClip._vars.ctorCount, 2, 'Fresh MovieClip must run Frame 1 init actions again');

  // Step to Frame 3 (move-only): must keep SAME actor instance and fire new enterFrame clipAction
  rt1.stepOneSwfFrame();
  const actorF3 = rt1.rootClip.getChildByName('actor');
  assert.equal(actorF3, actorF2, 'Move-only PlaceObject2 with identical placementGen must preserve MovieClip instance');
  assert.equal(actorF3._x, 20, 'Move-only PlaceObject2 must update _x to 20');
  rt1.stepOneSwfFrame();
  assert.ok(rt1.rootClip._vars.reboundTicks >= 2, `Attached enterFrame clipAction must execute after replacement (got ${rt1.rootClip._vars.reboundTicks})`);
  rt1.destroy();

  // 2) Live AVM1 DefineMorphShape ratio interpolation (both regular morph shape & morph clipDepth mask)
  const morphProg = {
    v: 1, swfVer: 6, fps: 30, w: 300, h: 200, bg: '#000000', fc: 3,
    l: [],
    sh: {
      10: { p: [{ d: 'M 0 0 L 200 0 L 200 200 L 0 200 Z', f: '#38bdf8' }], bb: [0, 0, 200, 200] },
    },
    mo: {
      30: {
        s: 'M 0 0 L 100 0 L 100 10 L 0 10 Z',
        e: 'M 0 0 L 100 0 L 100 110 L 0 110 Z',
        sf: '#000000',
        ef: '#ffffff',
        st: 'none',
        sw: 1,
        bb: [0, 0, 100, 110],
      },
    },
    et: {}, bt: {}, sp: {}, exp: {},
    fr: [
      [
        { d: 1, c: 30, cd: 2, r: 0 },      // Morph clipDepth mask at 0%
        { d: 2, c: 10 },                   // Masked content
        { d: 3, c: 30, r: 0 },             // Regular morph shape at 0%
      ],
      [
        { d: 1, c: 30, cd: 2, r: 32768 },  // Morph clipDepth mask at 50%
        { d: 2, c: 10 },
        { d: 3, c: 30, r: 32768 },         // Regular morph shape at 50%
      ],
      [
        { d: 1, c: 30, cd: 2, r: 65535 },  // Morph clipDepth mask at 100%
        { d: 2, c: 10 },
        { d: 3, c: 30, r: 65535 },         // Regular morph shape at 100%
      ],
    ],
    ac: [{ f: 3, b64: Buffer.from([0x07, 0x00]).toString('base64') }],
  };

  const stage2 = new MockSvgNode('svg');
  const rt2 = new ASTAVM1Runtime(Buffer.from(JSON.stringify(morphProg)).toString('base64'), { engine: { vars: {} } });
  rt2.mount(stage2, stage2);

  const maskSlotAvm1 = rt2.rootClip._childrenByDepth.get(1);
  const morphSlotAvm1 = rt2.rootClip._childrenByDepth.get(3);
  assert.ok(maskSlotAvm1 && maskSlotAvm1.maskEl, 'AVM1 must create <clipPath> for morph clipDepth mask');
  const maskPathEl = maskSlotAvm1.maskEl.children[0];
  assert.ok(maskPathEl && maskPathEl.tagName === 'path', 'Morph clipDepth <clipPath> must contain <path>');
  assert.equal(maskPathEl.getAttribute('d'), 'M 0 0 L 100 0 L 100 10 L 0 10 Z');
  assert.ok(morphSlotAvm1 && morphSlotAvm1.morphPathEl, 'AVM1 regular morph slot must track mutable morphPathEl');
  assert.equal(morphSlotAvm1.morphPathEl.getAttribute('fill'), '#000000');

  // Frame 2 (ratio=32768 -> ~50%)
  rt2.stepOneSwfFrame();
  assert.equal(maskSlotAvm1.maskEl.children[0], maskPathEl, 'Morph clipDepth ratio update must mutate existing <path> in-place (zero DOM reallocation)');
  assert.equal(maskPathEl.getAttribute('d'), 'M 0 0 L 100 0 L 100 60 L 0 60 Z', 'AVM1 morph clipDepth mask must interpolate at 50%');
  assert.equal(morphSlotAvm1.morphPathEl.getAttribute('d'), 'M 0 0 L 100 0 L 100 60 L 0 60 Z', 'AVM1 regular morph shape must interpolate path at 50%');
  assert.equal(morphSlotAvm1.morphPathEl.getAttribute('fill'), '#808080', 'AVM1 regular morph shape must interpolate fill color at 50%');

  // Frame 3 (ratio=65535 -> 100%)
  rt2.stepOneSwfFrame();
  assert.equal(maskPathEl.getAttribute('d'), 'M 0 0 L 100 0 L 100 110 L 0 110 Z', 'AVM1 morph clipDepth mask must interpolate to 100%');
  assert.equal(morphSlotAvm1.morphPathEl.getAttribute('fill'), '#ffffff', 'AVM1 regular morph shape must interpolate fill to #ffffff at 100%');
  rt2.destroy();

  // 3) AVM2 same-charId placementGen replacement + morph clipDepth mask live interpolation
  const mockDocAvm2 = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const sbAvm2: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Int8Array, Uint16Array, Int16Array, Int32Array, Uint32Array, Float32Array, Float64Array,
    DataView, ArrayBuffer, TextDecoder, TextEncoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDocAvm2,
    module: { exports: {} },
  };
  sbAvm2.globalThis = sbAvm2;
  sbAvm2.window = sbAvm2;
  loadAvm2RuntimeIntoSandbox(sbAvm2);
  const { ASTAVM2Runtime } = sbAvm2.module.exports;

  const avm2Prog = {
    v: 1, swfVer: 10, fps: 30, w: 300, h: 200, bg: '#000000', fc: 2,
    l: [], abc: [], sc: {},
    sh: { 10: { p: [{ d: 'M 0 0 L 100 0 L 100 100 L 0 100 Z', f: '#22c55e' }], bb: [0, 0, 100, 100] } },
    mo: morphProg.mo,
    et: {}, bt: {},
    sp: { 20: { fc: 1, l: [], fr: [[]] } },
    fr: [
      [
        { d: 1, c: 30, cd: 2, r: 0 },
        { d: 2, c: 10 },
        { d: 3, c: 20, n: 'reborn' },
      ],
      [
        { d: 1, c: 30, cd: 2, r: 65535 },
        { d: 2, c: 10 },
        { d: 3, c: 20, n: 'reborn', g: 1 },
      ],
    ],
  };
  const stageAvm2 = new MockSvgNode('svg');
  const rtAvm2 = new ASTAVM2Runtime(avm2Prog, { engine: { vars: {} }, doc: mockDocAvm2 });
  rtAvm2.mount(stageAvm2, stageAvm2);

  const avm2Child1 = rtAvm2.rootDoc._timelineByDepth.get(3)?.child;
  const avm2Mask1 = rtAvm2.rootDoc._timelineByDepth.get(1);
  assert.ok(avm2Child1, 'AVM2 Frame 1 child must mount');
  assert.equal(avm2Mask1.maskEl.children[0].getAttribute('d'), 'M 0 0 L 100 0 L 100 10 L 0 10 Z');

  rtAvm2.rootDoc.gotoAndStop(2);
  const avm2Child2 = rtAvm2.rootDoc._timelineByDepth.get(3)?.child;
  const avm2Mask2 = rtAvm2.rootDoc._timelineByDepth.get(1);
  assert.ok(avm2Child2 && avm2Child2 !== avm2Child1, 'AVM2 must replace child when placementGen g increments on same charId');
  assert.equal(avm2Mask2.maskEl.children[0].getAttribute('d'), 'M 0 0 L 100 0 L 100 110 L 0 110 Z', 'AVM2 morph clipDepth mask must interpolate at ratio=65535');
  rtAvm2.destroy();

  console.log('✓ Test 18 passed: Same-charId Placement Replacement Lifecycle (placementGen + clipActions) & Live AVM1/AVM2 DefineMorphShape + Morph clipDepth Mask Interpolation');
}

// ============================================================================
// TEST 19: SWF Skill-Stealing & Native Gesture Takeover
//          - New player-gestures.ast skills (actor-phase-rig, morph-mask-reveal, arcade-wave-loop)
//          - Clean keyboard-mover SWF lifted directly to (:use-skill "arrow-mover") with ZERO (:swf-vm)
//          - Live (morph-path ...) evaluation from morph-mask-reveal binding
// ============================================================================

async function testSwfSkillStealingAndNativeGestureTakeover() {
  // 1) Parse player-gestures.ast & verify expansion of all 3 newly graduated skills
  const gesturesAstSrc = fs.readFileSync(path.resolve('static/player/player-gestures.ast'), 'utf8');
  const profileSrc = fs.readFileSync(path.resolve('static/player/site-gestures-profile.js'), 'utf8');
  const exprSrc = fs.readFileSync(path.resolve('static/player/ast-expr.js'), 'utf8');

  const sb: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    parseInt, parseFloat, isNaN, isFinite,
  };
  sb.globalThis = sb;
  sb.window = sb;
  vm.runInNewContext(exprSrc, sb);
  vm.runInNewContext(profileSrc, sb);

  const profile = sb.ASTGesturesProfile;
  assert.ok(profile, 'ASTGesturesProfile must load');
  const profileHost: any = { ...profile, playerProfile: profile.createDefaultProfile() };
  profileHost._parsePlayerGesturesAST(gesturesAstSrc);
  const skills = profileHost.playerProfile.skills;
  assert.ok(skills.get('actor-phase-rig'), 'player-gestures.ast must define actor-phase-rig skill');
  assert.ok(skills.get('morph-mask-reveal'), 'player-gestures.ast must define morph-mask-reveal skill');
  assert.ok(skills.get('arcade-wave-loop'), 'player-gestures.ast must define arcade-wave-loop skill');

  // Expand all 3 skills onto a clean native scene (zero SWF VM!)
  const nativeScene: any = {
    id: 'stolen-skills-demo',
    vars: {},
    bindings: [],
    gestures: [],
    controls: {},
    skills: [
      { id: 'actor-phase-rig', params: { actor: 'boss', startX: 250, startY: 90, phaseCount: 3, maxPhase: 2, autoCycle: 1, phaseDur: 1.5 } },
      { id: 'morph-mask-reveal', params: { mask: 'tractor', target: '#beam-clip-path', startD: 'M 0 0 L 100 0 L 100 10 Z', endD: 'M 0 0 L 100 0 L 100 110 Z', speed: 2.0, autoCycle: 1 } },
      { id: 'arcade-wave-loop', params: { actor: 'ship', target: '#ship', startX: 240, startY: 420, startLives: 3 } },
    ],
  };

  profileHost.expandSceneSkills(nativeScene, skills);
  const expandedGestures = profileHost._resolveSkillGestures(nativeScene);

  // Verify actor-phase-rig vars, phase display bindings & auto-cycle rules
  assert.equal(nativeScene.vars.boss_phase, 0, 'actor-phase-rig must initialize boss_phase=0');
  assert.equal(nativeScene.vars.boss_phase_auto, 1, 'actor-phase-rig must propagate autoCycle=1');
  assert.ok(
    nativeScene.bindings.some((b: any) => b.target === '#boss-phase-2' && b.attr === 'display'),
    'actor-phase-rig must bind #boss-phase-2 display visibility'
  );

  // Verify morph-mask-reveal binding compiles & evaluates via ast-expr.js (morph-path ...)
  const morphBinding = nativeScene.bindings.find((b: any) => b.target === '#beam-clip-path' && b.attr === 'd');
  assert.ok(morphBinding, 'morph-mask-reveal must bind #beam-clip-path d attribute');
  const compiledMorphFn = sb.compileAstFn(morphBinding.expr);
  assert.equal(
    compiledMorphFn(0, { tractor_ratio: 0.5 }, {}, sb.AstMath),
    'M 0 0 L 100 0 L 100 60 Z',
    'morph-mask-reveal (morph-path ...) binding must interpolate cleanly at ratio=0.5'
  );

  // Verify arcade-wave-loop multi-inheritance (arrow-mover + entity-pool + lives + game_mode)
  assert.equal(nativeScene.vars.game_mode, 1, 'arcade-wave-loop must initialize game_mode=1');
  assert.equal(nativeScene.vars.lives, 3, 'arcade-wave-loop must initialize lives=3');
  assert.ok(nativeScene.vars.shot_0_x !== undefined && nativeScene.vars.shot_3_visible !== undefined, 'arcade-wave-loop must inherit 4-slot entity-pool vars');
  assert.ok(expandedGestures.some((g: any) => g.type === 'key' && g.code === 'ArrowLeft'), 'arcade-wave-loop must inherit ArrowLeft mover gesture');
  assert.ok(expandedGestures.some((g: any) => g.type === 'key' && g.code === 'Space'), 'arcade-wave-loop must inherit Space fire gesture');
  assert.ok(expandedGestures.some((g: any) => g.type === 'key' && g.code === 'Enter'), 'arcade-wave-loop must bind Enter start gesture');

  // 2) Binary SWF v6 with clean Arrow-key movement on a named actor ("ship"):
  //    if (Key.isDown(37)) { ship._x = ship._x - 6; }
  //    if (Key.isDown(39)) { ship._x = ship._x + 6; }
  //    Must lift directly to (:use-skill "arrow-mover" :actor "ship" ...) and OMIT (:swf-vm) completely!
  const moveLeftBody = [
    ...actionPush([{ t: 'str', v: 'ship' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_x' }, { t: 'str', v: 'ship' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_x' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 6 }]), 0x0b, // subtract
    0x4f, // SetMember
  ];
  const moveRightBody = [
    ...actionPush([{ t: 'str', v: 'ship' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_x' }, { t: 'str', v: 'ship' }]), 0x1c,
    ...actionPush([{ t: 'str', v: '_x' }]), 0x4e,
    ...actionPush([{ t: 'int', v: 6 }]), 0x47, // add2
    0x4f, // SetMember
  ];
  const shipEnterFrame = [
    // if (Key.isDown(37)) { moveLeftBody }
    ...actionPush([{ t: 'int', v: 37 }, { t: 'int', v: 1 }, { t: 'str', v: 'Key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'isDown' }]), 0x52,
    0x12, // ActionNot
    0x9d, 0x02, 0x00, ...u16le(moveLeftBody.length),
    ...moveLeftBody,
    // if (Key.isDown(39)) { moveRightBody }
    ...actionPush([{ t: 'int', v: 39 }, { t: 'int', v: 1 }, { t: 'str', v: 'Key' }]), 0x1c,
    ...actionPush([{ t: 'str', v: 'isDown' }]), 0x52,
    0x12,
    0x9d, 0x02, 0x00, ...u16le(moveRightBody.length),
    ...moveRightBody,
    0x00,
  ];

  const shipSprite = makeTag(39, [
    ...u16le(10),
    ...u16le(1),
    ...makeTag(1, []),
    ...makeTag(0, []),
  ]);
  const placeShip = makeTag(26, [
    0xa6, // hasClipActions | hasName | hasMatrix | hasCharacter
    ...u16le(1),
    ...u16le(10),
    ...encodeIdentityMatrix(4000, 6000), // x=200, y=300
    ...cstr('ship'),
    ...u16le(0),
    ...u32le(0x02),
    ...u32le(0x02),
    ...u32le(shipEnterFrame.length),
    ...shipEnterFrame,
    ...u32le(0),
  ]);

  const moverSwf = buildSwf([
    shipSprite,
    placeShip,
    makeTag(1, []),
  ], { width: 400, height: 360, fps: 30, version: 6 });

  const lifted = await transpileSwfToAst(
    moverSwf.buffer.slice(moverSwf.byteOffset, moverSwf.byteOffset + moverSwf.byteLength),
    'clean-arrow-mover.swf'
  );
  assert.equal(lifted.success, true, `transpileSwfToAst failed: ${lifted.error}`);
  assert.equal(lifted.metadata.intentLift?.liftMode, 'pure-native-ast', 'Clean arrow-key mover SWF must lift to pure-native-ast');
  assert.equal(lifted.metadata.intentLift?.vmOmitted, true, 'Clean arrow-key mover SWF must drop (:swf-vm) completely');
  assert.ok(!lifted.astSource.includes(':swf-vm'), 'Pure-native lifted AST must NOT contain (:swf-vm)');
  assert.ok(lifted.astSource.includes('(:use-skill "arrow-mover" :actor "ship"'), 'Lifted AST must delegate control to (:use-skill "arrow-mover" :actor "ship" ...)');
  assert.ok(lifted.metadata.intentLift?.liftedSkills?.includes('arrow-mover'), 'intentLift.liftedSkills must report arrow-mover');

  console.log('✓ Test 19 passed: SWF Skill-Stealing & Native Gesture Takeover (actor-phase-rig, morph-mask-reveal, arcade-wave-loop, & zero-VM arrow-mover takeover)');
}

// ============================================================================
// TEST 20: Phase 3 — Tag 90 DefineBitsJPEG4 + Alpha Masking, Tag 17 DefineButtonSound
//          + Tag 23 DefineButtonCxform, and AVM1 Flash 8 APIs (BitmapData + attachBitmap,
//          Transform, Bevel/GradientGlow/GradientBevel Filters, Persistent SharedObject)
// ============================================================================
async function testSwfPhase3MediaButtonsAndFlash8Apis() {
  // 1) Synthetic JPEG with real SOF0 header (4x4) + zlib BitmapAlphaData -> Tag 90 (JPEG4) & Tag 35 (JPEG3)
  const fakeJpeg4x4 = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xc0, 0x00, 0x0b, // SOF0, len=11
    0x08, // 8-bit precision
    0x00, 0x04, // height = 4
    0x00, 0x04, // width = 4
    0x01, 0x01, 0x11, 0x00, // 1 component
    0xff, 0xd9, // EOI
  ]);
  const alphaBytes = new Uint8Array(16);
  for (let i = 0; i < 8; i++) alphaBytes[i] = 255;
  for (let i = 8; i < 16; i++) alphaBytes[i] = 0;
  const zlibAlpha = zlib.deflateSync(Buffer.from(alphaBytes));

  // Tag 90: CharacterID(UI16=40) + AlphaDataOffset(UI32=jpegLen) + DeblockParam(UI16=0x0100) + JPEG + zlibAlpha
  const jpeg4Tag = makeTag(90, [
    ...u16le(40),
    ...u32le(fakeJpeg4x4.length),
    ...u16le(0x0100),
    ...Array.from(fakeJpeg4x4),
    ...Array.from(zlibAlpha),
  ]);
  // Tag 35: CharacterID(UI16=41) + AlphaDataOffset(UI32=jpegLen) + JPEG + zlibAlpha
  const jpeg3Tag = makeTag(35, [
    ...u16le(41),
    ...u32le(fakeJpeg4x4.length),
    ...Array.from(fakeJpeg4x4),
    ...Array.from(zlibAlpha),
  ]);

  // Tag 14 DefineSound (charId=30 & 31: uncompressed 8-bit mono 5512Hz PCM, 8 samples)
  const pcm30 = makeTag(14, [...u16le(30), 0x30, ...u32le(8), 128, 160, 192, 160, 128, 96, 64, 96]);
  const pcm31 = makeTag(14, [...u16le(31), 0x30, ...u32le(8), 128, 200, 220, 180, 128, 80, 40, 80]);

  // Tag 7 DefineButton (charId=10) referencing shape 5 (placed at Up/Over/Down/Hit)
  const shape5 = makeTag(2, [
    ...u16le(5),
    0x00, // minimal bounds byte
    0x00, // 0 fill styles
    0x00, // 0 line styles
    0x00, // 0 fill/line bits
    0x00, // end shape
  ]);
  const btn7 = makeTag(7, [
    ...u16le(10),
    0x0f, // Up|Over|Down|Hit
    ...u16le(5),
    ...u16le(1), // depth 1
    ...encodeIdentityMatrix(0, 0),
    0x00, // end records
    0x00, // end actions
  ]);
  // Tag 23 DefineButtonCxform (buttonId=10, CXFORM RGB: hasAdd=1, hasMult=1, nbits=9 -> redMult=128, greenMult=256, blueMult=256, redAdd=64, greenAdd=0, blueAdd=0)
  // Bit-pack: 1 (hasAdd), 1 (hasMult), 1001 (nbits=9), then 6 x 9-bit signed ints:
  // 128 = 010000000, 256 = 011111111 (255), 255 = 011111111, 64 = 001000000, 0 = 000000000, 0 = 000000000
  const packBits = (pairs: Array<[number, number]>): number[] => {
    const out: number[] = [];
    let cur = 0, used = 0;
    for (const [val, bits] of pairs) {
      for (let b = bits - 1; b >= 0; b--) {
        cur = (cur << 1) | ((val >>> b) & 1);
        used++;
        if (used === 8) { out.push(cur); cur = 0; used = 0; }
      }
    }
    if (used > 0) out.push(cur << (8 - used));
    return out;
  };
  const cxBytes = packBits([
    [1, 1], [1, 1], [9, 4],
    [128, 9], [255, 9], [255, 9],
    [64, 9], [0, 9], [0, 9],
  ]);
  const btnCxTag = makeTag(23, [...u16le(10), ...cxBytes]);

  // Tag 17 DefineButtonSound (buttonId=10: out=0, over=30 (flags=0), down=31 (flags=0), up=0)
  const btnSndTag = makeTag(17, [
    ...u16le(10),
    ...u16le(0),  // out: none
    ...u16le(30), 0x00, // over: soundId=30, SoundInfo flags=0
    ...u16le(31), 0x00, // down: soundId=31, SoundInfo flags=0
    ...u16le(0),  // up: none
  ]);

  // Tag 56 ExportAssets: "HeroBmp" -> 40
  const expTag = makeTag(56, [...u16le(1), ...u16le(40), ...cstr('HeroBmp')]);

  // Place button 10 at depth 1 + simple DoAction stop() so AVM1 VM is emitted
  const placeBtn = makeTag(26, [0x02, ...u16le(1), ...u16le(10)]);
  const doStop = makeTag(12, [0x07, 0x00]);

  const phase3Swf = buildSwf([
    jpeg4Tag,
    jpeg3Tag,
    pcm30,
    pcm31,
    shape5,
    btn7,
    btnCxTag,
    btnSndTag,
    expTag,
    placeBtn,
    doStop,
    makeTag(1, []),
  ], { width: 320, height: 240, fps: 30, version: 10 });

  const parsed = await transpileSwfToAst(
    phase3Swf.buffer.slice(phase3Swf.byteOffset, phase3Swf.byteOffset + phase3Swf.byteLength),
    'phase3-media-buttons.swf',
    { preferNativeIntentLift: false }
  );
  assert.equal(parsed.success, true, `Phase 3 SWF transpile failed: ${parsed.error}`);
  const vmMatch = parsed.astSource.match(/:swf-vm\s+"([^"]+)"/);
  assert.ok(vmMatch, 'Phase 3 test SWF must emit (:swf-vm "...")');
  const rawData = vmMatch![1];
  const vmProg = rawData.startsWith('gz:')
    ? JSON.parse(zlib.gunzipSync(Buffer.from(rawData.slice(3), 'base64')).toString('utf8'))
    : JSON.parse(Buffer.from(rawData, 'base64').toString('utf8'));

  // Verify Tag 90 JPEG4 & Tag 35 JPEG3 extraction + exact 4x4 SOF0 dims + alpha mask PNG URI
  assert.ok(vmProg.bm && vmProg.bm[40], 'Tag 90 DefineBitsJPEG4 (charId=40) must decode into vmProg.bm');
  assert.equal(vmProg.bm[40].w, 4, 'Tag 90 JPEG4 width must be read from JPEG SOF0 header');
  assert.equal(vmProg.bm[40].h, 4, 'Tag 90 JPEG4 height must be read from JPEG SOF0 header');
  assert.ok(vmProg.bm[40].u.startsWith('data:image/jpeg;base64,'), 'Tag 90 JPEG4 must carry JPEG data URI');
  assert.ok(vmProg.bm[40].a && vmProg.bm[40].a.startsWith('data:image/png;base64,'), 'Tag 90 JPEG4 must encode zlib BitmapAlphaData as PNG mask URI');
  assert.ok(vmProg.bm[41] && vmProg.bm[41].w === 4 && vmProg.bm[41].h === 4 && vmProg.bm[41].a?.startsWith('data:image/png;base64,'), 'Tag 35 JPEG3 must also produce 4x4 alpha mask PNG URI');

  // Verify Tag 17 DefineButtonSound & Tag 23 DefineButtonCxform emission
  assert.ok(vmProg.bt && vmProg.bt[10], 'DefineButton (charId=10) must be serialized in vmProg.bt');
  assert.equal(vmProg.bt[10].snd?.over?.id, 30, 'Tag 17 DefineButtonSound over transition must reference soundId 30');
  assert.equal(vmProg.bt[10].snd?.down?.id, 31, 'Tag 17 DefineButtonSound down transition must reference soundId 31');
  assert.ok(Array.isArray(vmProg.bt[10].r?.[0]?.cx) && vmProg.bt[10].r[0].cx.length === 8, 'Tag 23 DefineButtonCxform must attach 8-element cx array onto button records');
  assert.equal(vmProg.bt[10].r[0].cx[0], 128, 'DefineButtonCxform redMult must equal 128');
  assert.equal(vmProg.bt[10].r[0].cx[4], 64, 'DefineButtonCxform redAdd must equal 64');

  // 2) Mount in AVM1 with bitmap pattern referencing charId=40 -> verify luminance <mask> + button audio + cxform filter
  vmProg.bp = [{ id: 'swf-pat-jpeg4', b: 40, m: [1, 0, 0, 1, 0, 0] }];
  const mockStore = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => (mockStore.has(k) ? mockStore.get(k)! : null),
    setItem: (k: string, v: string) => { mockStore.set(k, String(v)); },
    removeItem: (k: string) => { mockStore.delete(k); },
  };
  const avm1Sb = createAvm1Sandbox();
  avm1Sb.sb.localStorage = mockLocalStorage;
  const stageA1 = new MockSvgNode('svg');
  const rtA1 = new avm1Sb.ASTAVM1Runtime(Buffer.from(JSON.stringify(vmProg)).toString('base64'), { engine: { vars: {} } });
  rtA1.mount(stageA1, stageA1);

  // Check luminance <mask> in <defs> and mask="url(#...)" on <pattern><image>
  const a1Defs = rtA1.defsEl.children || [];
  const a1Mask = a1Defs.find((el: any) => el.tagName === 'mask' && el.getAttribute('id') === 'swf-pat-jpeg4-amask');
  const a1Pat = a1Defs.find((el: any) => el.tagName === 'pattern' && el.getAttribute('id') === 'swf-pat-jpeg4');
  assert.ok(a1Mask && a1Mask.getAttribute('mask-type') === 'luminance', 'AVM1 must emit luminance <mask> for JPEG4 alpha channel');
  assert.ok(a1Pat && a1Pat.children[0]?.getAttribute('mask') === 'url(#swf-pat-jpeg4-amask)', 'AVM1 bitmap <pattern><image> must reference its luminance <mask>');

  // Trigger AVM1 button hover ('over' -> sound 30) and press ('down' -> sound 31)
  const a1BtnSlot = rtA1.rootClip._childrenByDepth.get(1);
  assert.ok(a1BtnSlot && a1BtnSlot.obj && a1BtnSlot.obj._isButton, 'AVM1 button must mount at depth 1');
  const a1Btn = a1BtnSlot.obj;
  assert.ok(
    a1Btn._upGroup.children[0]?.getAttribute('filter')?.startsWith('url(#avm1-fx-'),
    'AVM1 button record must render Tag 23 DefineButtonCxform as SVG filter'
  );
  a1Btn._onEnter();
  a1Btn._onDown({});
  const a1PlayedIds = rtA1._soundLog.filter((e: any) => e.op === 'start').map((e: any) => e.id);
  assert.ok(a1PlayedIds.includes(30), `AVM1 DefineButtonSound over must play sound 30, log=${JSON.stringify(rtA1._soundLog)}`);
  assert.ok(a1PlayedIds.includes(31), `AVM1 DefineButtonSound down must play sound 31, log=${JSON.stringify(rtA1._soundLog)}`);

  // 3) Exercise AVM1 Flash 8 APIs: BitmapData + attachBitmap, Transform, Bevel/GradientGlow/GradientBevel filters, Persistent SharedObject
  const g = rtA1._global;
  const hero = rtA1.rootClip.createEmptyMovieClip('hero', 5);

  // 3a. BitmapData pixel ops + loadBitmap + attachBitmap live pure-SVG <image>
  const bmd = new g.flash.display.BitmapData(4, 4, true, 0xff112233);
  assert.equal(bmd.getPixel32(0, 0), 0xff112233);
  bmd.setPixel32(1, 2, 0x80ff00aa);
  assert.equal(bmd.getPixel32(1, 2), 0x80ff00aa);
  assert.equal(bmd.getPixel(1, 2), 0xff00aa);
  bmd.fillRect(new g.flash.geom.Rectangle(2, 2, 2, 2), 0xff00ff00);
  assert.equal(bmd.getPixel32(3, 3), 0xff00ff00);
  const bmdCopy = new g.flash.display.BitmapData(4, 4, true, 0x00000000);
  bmdCopy.copyPixels(bmd, new g.flash.geom.Rectangle(0, 0, 4, 4), new g.flash.geom.Point(0, 0));
  assert.equal(bmdCopy.getPixel32(3, 3), 0xff00ff00);
  const loadedBmp = g.flash.display.BitmapData.loadBitmap('HeroBmp');
  assert.ok(loadedBmp && loadedBmp.width === 4 && loadedBmp.height === 4 && loadedBmp._alphaMaskUrl?.startsWith('data:image/png;base64,'), 'BitmapData.loadBitmap must resolve ExportAssets JPEG4 with alpha mask');

  rtA1._getMember(hero, 'attachBitmap')(bmd, 1, 'auto', false);
  const bmpImgEl = hero.svgEl.children.find((el: any) => el.tagName === 'image' && el.getAttribute('data-avm1-bitmap') === '1');
  assert.ok(bmpImgEl && bmpImgEl.getAttribute('href')?.startsWith('data:image/png;base64,'), 'MovieClip.attachBitmap must attach pure-SVG <image> with PNG data URI');
  const firstHref = bmpImgEl.getAttribute('href');
  bmd.setPixel32(0, 0, 0xffff0000);
  hero.commitSvg();
  assert.notEqual(bmpImgEl.getAttribute('href'), firstHref, 'Mutating BitmapData must auto-refresh attached SVG <image> href');

  // 3b. flash.geom.Transform via hero.transform (colorTransform + skewed matrix + pixelBounds)
  const tr = rtA1._getMember(hero, 'transform');
  assert.ok(tr, 'hero.transform must return a live flash.geom.Transform');
  tr.colorTransform = new g.flash.geom.ColorTransform(0.5, 1, 1, 1, 40, 0, 0, 0);
  assert.equal(tr.colorTransform.redOffset, 40);
  assert.ok(Math.abs(tr.colorTransform.redMultiplier - 0.5) < 0.01);
  assert.ok(hero.svgEl.getAttribute('filter')?.startsWith('url(#avm1-fx-'), 'Transform.colorTransform must apply SVG <feColorMatrix> filter');
  tr.matrix = new g.flash.geom.Matrix(1, 0.25, 0, 1, 50, 75);
  hero.commitSvg();
  assert.equal(hero.svgEl.getAttribute('transform'), 'matrix(1 0.25 0 1 50 75)', 'Transform.matrix must preserve 2D affine skew on SVG element');
  assert.equal(hero._x, 50);
  assert.equal(hero._y, 75);
  assert.ok(tr.pixelBounds && tr.pixelBounds.width > 0, 'Transform.pixelBounds must return non-empty Rectangle for attached bitmap');

  // 3c. BevelFilter, GradientGlowFilter, GradientBevelFilter -> pure-SVG <feDropShadow> (0 missing APIs!)
  const bv = new g.flash.filters.BevelFilter(4, 45, 0xffffff, 0.9, 0x000000, 0.9, 4, 4);
  const gg = new g.flash.filters.GradientGlowFilter(2, 45, [0x000000, 0x38bdf8], [0, 1], [0, 255], 6, 6);
  const gb = new g.flash.filters.GradientBevelFilter(3, 45, [0x111111, 0xffeeaa], [0.8, 0.9], [0, 255], 4, 4);
  rtA1._setMember(hero, 'filters', [bv, gg, gb]);
  const fxFilterId = (hero.svgEl.getAttribute('filter') || '').replace(/^url\(#|\)$/g, '');
  const fxFilterNode = (rtA1.defsEl.children || []).find((el: any) => el.getAttribute('id') === fxFilterId);
  assert.ok(fxFilterNode, 'Bevel/GradientGlow/GradientBevel must materialize SVG <filter> in <defs>');
  const dsCount = (fxFilterNode.children || []).filter((c: any) => c.tagName === 'feDropShadow').length;
  assert.ok(dsCount >= 5, `Expected >=5 <feDropShadow> primitives for Bevel(2)+GradientGlow(1)+GradientBevel(2), got ${dsCount}`);
  assert.equal(rtA1._rtMissingApis.size, 0, `Phase 3 Flash 8 APIs must record ZERO missing APIs, got: ${Array.from(rtA1._rtMissingApis).join(', ')}`);

  // 3d. Persistent SharedObject across separate AVM1 VM sessions
  const so1 = g.SharedObject.getLocal('phase3Save');
  so1.data.level = 7;
  so1.data.hero = 'Aurelia';
  assert.equal(so1.flush(), true, 'AVM1 SharedObject.flush() must return true');
  assert.ok(so1.getSize() > 10, 'AVM1 SharedObject.getSize() must report serialized byte size');
  rtA1.destroy();

  const avm1Sb2 = createAvm1Sandbox();
  avm1Sb2.sb.localStorage = mockLocalStorage;
  const rtA1b = new avm1Sb2.ASTAVM1Runtime(Buffer.from(JSON.stringify(vmProg)).toString('base64'), { engine: { vars: {} } });
  const so2 = rtA1b._global.SharedObject.getLocal('phase3Save');
  assert.equal(so2.data.level, 7, 'AVM1 SharedObject must persist & restore data across sessions via localStorage');
  assert.equal(so2.data.hero, 'Aurelia');
  so2.clear();
  assert.equal(mockStore.size, 0, 'AVM1 SharedObject.clear() must remove persisted key from localStorage');
  rtA1b.destroy();

  // 4) AVM2 parity check: JPEG4 alpha luminance <mask> + DefineButtonSound playback on AS3SimpleButton
  const mockDocA2 = {
    createElementNS: (_ns: string, tag: string) => new MockSvgNode(tag),
    createElement: (tag: string) => new MockSvgNode(tag),
  };
  const sbA2: any = {
    console, Math, Date, Number, String, Boolean, Array, Object, Map, Set, RegExp, JSON,
    Uint8Array, Int8Array, Uint16Array, Int16Array, Int32Array, Uint32Array, Float32Array, Float64Array,
    DataView, ArrayBuffer, TextDecoder, TextEncoder, parseInt, parseFloat, isNaN, isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
    document: mockDocA2,
    module: { exports: {} },
  };
  sbA2.globalThis = sbA2;
  sbA2.window = sbA2;
  loadAvm2RuntimeIntoSandbox(sbA2);
  const { ASTAVM2Runtime } = sbA2.module.exports;

  const avm2Phase3Prog = {
    v: 1, swfVer: 10, fps: 30, w: 320, h: 240, bg: '#000000', fc: 1,
    l: [], abc: [], sc: {},
    bm: vmProg.bm,
    bp: vmProg.bp,
    sn: vmProg.sn,
    sh: vmProg.sh,
    bt: vmProg.bt,
    sp: {}, et: {},
    fr: [[{ d: 1, c: 10 }]],
  };
  const stageA2 = new MockSvgNode('svg');
  const rtA2 = new ASTAVM2Runtime(avm2Phase3Prog, { engine: { vars: {} }, doc: mockDocA2 });
  rtA2.mount(stageA2, stageA2);

  const a2Defs = rtA2._defsEl.children || [];
  const a2Mask = a2Defs.find((el: any) => el.tagName === 'mask' && el.getAttribute('id') === 'swf-pat-jpeg4-amask');
  const a2Pat = a2Defs.find((el: any) => el.tagName === 'pattern' && el.getAttribute('id') === 'swf-pat-jpeg4');
  assert.ok(a2Mask && a2Mask.getAttribute('mask-type') === 'luminance', 'AVM2 must emit luminance <mask> for JPEG4 alpha channel');
  assert.ok(a2Pat && a2Pat.children[0]?.getAttribute('mask') === 'url(#swf-pat-jpeg4-amask)', 'AVM2 bitmap <pattern><image> must reference its luminance <mask>');

  const a2Btn = rtA2.rootDoc._timelineByDepth.get(1)?.child;
  assert.ok(a2Btn && a2Btn._buttonSounds?.over?.id === 30, 'AVM2 AS3SimpleButton must attach DefineButtonSound descriptors');
  const a2SoundCalls: number[] = [];
  const origPlayEvt = rtA2._soundEngine.playTimelineEvent.bind(rtA2._soundEngine);
  rtA2._soundEngine.playTimelineEvent = (ev: any) => {
    if (ev && ev.id) a2SoundCalls.push(ev.id);
    return origPlayEvt(ev);
  };
  a2Btn._state = 'over';
  rtA2._playButtonSound(a2Btn, 'over');
  a2Btn._state = 'down';
  rtA2._playButtonSound(a2Btn, 'down');
  assert.deepEqual(a2SoundCalls, [30, 31], 'AVM2 AS3SimpleButton must trigger over (30) and down (31) DefineButtonSound audio');
  rtA2.destroy();

  console.log('✓ Test 20 passed: Phase 3 — Tag 90 JPEG4 Alpha Masking, Tag 17 DefineButtonSound, Tag 23 DefineButtonCxform, & AVM1 BitmapData/Transform/Filters/SharedObject');
}

(async () => {
  await testSwfSoundEngine();
  await testPureSvgVisualFx();
  await testInteractiveEditText();
  await testDecoupledMediaInputRoute();
  await testAvm1CoreSpecCompliance();
  await testAvm1ExtendedCompliance();
  await testAvm1AndAvm2LifecycleCompliance();
  await testAvm1PreloaderSelfCompletion();
  await testSwfRuntimeFailureWatchdog();
  await testFlashPolishAndSpeedUpgrades();
  await testAvm2Phase1And2JitParity();
  await testAvm2Phase3FullSpecAndSpeed();
  await testBrowserNativeSwfLifting();
  await testAvm2GameplaySpecParity();
  await testAvm1DeferredSpawnTransformAndFlash6Keys();
  await testAvm1HitTestDefsGetBoundsUidAndKeyLatch();
  await testAvm1TextFieldBoundsAndJpegTablesDefineBits();
  await testSwfPlacementReplacementAndMorphMaskInterpolation();
  await testSwfSkillStealingAndNativeGestureTakeover();
  await testSwfPhase3MediaButtonsAndFlash8Apis();
  console.log('ALL RUFFLE-PARITY SWF ENGINE TESTS PASSED!');
  process.exit(0);
})();




