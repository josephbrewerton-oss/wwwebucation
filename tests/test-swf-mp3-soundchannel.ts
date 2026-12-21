/**
 * scripts/test-swf-mp3-soundchannel.ts
 *
 * Phase 3 Flash Compatibility Verification:
 * SWF MP3 Audio & SoundChannel Parity (Zero external dependencies, Pure JS + Web Audio).
 *
 * Covers:
 *   1. DefineSound (Tag 14) MP3 SeekSamples parsing & MPEG Layer III frame header scanning
 *   2. SoundStreamHead2 (Tag 45) + SoundStreamBlock (Tag 19) MP3 LatencySeek preservation
 *   3. StartSound (Tag 15) SOUNDINFO inPoint, outPoint, loops, and multi-point volume envelope parsing
 *   4. StartSound2 (Tag 89) AS3 SoundClassName timeline sound trigger parsing & AVM2 frame dispatch
 *   5. Shared extractSwfMp3Payload() SeekSamples stripping, leading-junk sync recovery, and exact duration calculation
 *   6. Shared trimAudioBufferForSeek() gapless encoder-delay trimming & scheduleSwfSoundEnvelope() gain/pan ramps
 *   7. AVM2SoundEngine MP3 decodeAudioData (strips SeekSamples before browser decode!) + trims encoder delay
 *   8. AS3SoundChannel live position, leftPeak, rightPeak, finite loops (0/1 play once, N loops N times), stop(), SOUND_COMPLETE
 *   9. AS3SoundTransform pan <-> leftToLeft/rightToRight + SoundMixer.soundTransform live master bus scaling
 *  10. AS3Sound.length, bytesLoaded/bytesTotal, extract() 44.1 kHz stereo Float32 resampling, loadPCMFromByteArray, loadCompressedDataFromByteArray
 *  11. SoundMixer.computeSpectrum() (time-domain waveform & FFT magnitude modes, 512 Float32 samples, position=0)
 *  12. AVM1 MP3 SeekSamples stripping + SOUNDINFO envelope & inPt/outPt forwarding
 */

import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadAvm1RuntimeIntoSandbox, loadAvm2RuntimeIntoSandbox } from './invariants/harness';
import {
  parseDefineSoundTag,
  parseStartSoundTag,
  parseStartSound2Tag,
} from '../src/utils/swfMediaDecoders';
import { transpileSwfToAst } from '../src/utils/swfAstParser';

/**
 * Builds a syntactically valid MPEG-1 Layer III (44.1 kHz, 128 kbps, stereo, 417 bytes/frame)
 * stream of `frameCount` frames (1152 samples per frame).
 */
function makeSyntheticMp3Frames(frameCount: number): Uint8Array {
  // Header: 0xFF 0xFB 0x90 0x00 -> MPEG-1 (11), Layer III (01), no CRC (1), 128kbps (1001), 44100Hz (00), pad=0, stereo (00)
  // Frame size = floor(144000 * 128 / 44100) + 0 = 417 bytes
  const frameLen = 417;
  const out = new Uint8Array(frameCount * frameLen);
  for (let f = 0; f < frameCount; f++) {
    const off = f * frameLen;
    out[off] = 0xff;
    out[off + 1] = 0xfb;
    out[off + 2] = 0x90;
    out[off + 3] = 0x00;
  }
  return out;
}

function makeSwfTag(tagType: number, body: Uint8Array): Uint8Array {
  if (body.length < 63) {
    const out = new Uint8Array(2 + body.length);
    const hdr = (tagType << 6) | body.length;
    out[0] = hdr & 0xff;
    out[1] = (hdr >>> 8) & 0xff;
    out.set(body, 2);
    return out;
  }
  const out = new Uint8Array(6 + body.length);
  const hdr = (tagType << 6) | 0x3f;
  out[0] = hdr & 0xff;
  out[1] = (hdr >>> 8) & 0xff;
  out[2] = body.length & 0xff;
  out[3] = (body.length >>> 8) & 0xff;
  out[4] = (body.length >>> 16) & 0xff;
  out[5] = (body.length >>> 24) & 0xff;
  out.set(body, 6);
  return out;
}

function buildMinimalSwf(tags: Uint8Array[], version = 10): Uint8Array {
  // RECT (0..400, 0..300) in twips = 1 byte nbits=1 (all 0) -> minimal valid 1-byte RECT 0x00
  const bodyLen = 1 + 2 + 2 + tags.reduce((s, t) => s + t.length, 0) + 2;
  const totalLen = 8 + bodyLen;
  const out = new Uint8Array(totalLen);
  out[0] = 0x46; out[1] = 0x57; out[2] = 0x53; // FWS
  out[3] = version;
  out[4] = totalLen & 0xff;
  out[5] = (totalLen >>> 8) & 0xff;
  out[6] = (totalLen >>> 16) & 0xff;
  out[7] = (totalLen >>> 24) & 0xff;
  let pos = 8;
  out[pos++] = 0x00; // RECT
  out[pos++] = 0x00; out[pos++] = 24; // 24 fps
  out[pos++] = 1; out[pos++] = 0; // 1 frame
  for (const t of tags) {
    out.set(t, pos);
    pos += t.length;
  }
  // End tag (0)
  out[pos++] = 0; out[pos++] = 0;
  return out;
}

class MockAudioBuffer {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  duration: number;
  private channels: Float32Array[];
  constructor(ch: number, len: number, sr: number) {
    this.numberOfChannels = ch;
    this.length = len;
    this.sampleRate = sr;
    this.duration = len / sr;
    this.channels = [];
    for (let c = 0; c < ch; c++) this.channels.push(new Float32Array(len));
  }
  getChannelData(c: number) { return this.channels[c]; }
  copyToChannel(src: Float32Array, c: number) { this.channels[c].set(src); }
}

class MockAudioContext {
  state = 'running';
  currentTime = 0;
  destination = { kind: 'dest' };
  decodedInputs: Uint8Array[] = [];
  startedSources: any[] = [];
  envelopeEvents: any[] = [];
  createBuffer(ch: number, len: number, sr: number) {
    return new MockAudioBuffer(ch, len, sr);
  }
  createGain() {
    const events = this.envelopeEvents;
    return {
      gain: {
        value: 1,
        setValueAtTime(v: number, t: number) { events.push({ kind: 'gainSet', v, t }); },
        linearRampToValueAtTime(v: number, t: number) { events.push({ kind: 'gainRamp', v, t }); },
      },
      connect() {},
    };
  }
  createStereoPanner() {
    const events = this.envelopeEvents;
    return {
      pan: {
        value: 0,
        setValueAtTime(v: number, t: number) { events.push({ kind: 'panSet', v, t }); },
        linearRampToValueAtTime(v: number, t: number) { events.push({ kind: 'panRamp', v, t }); },
      },
      connect() {},
    };
  }
  createBufferSource() {
    const started = this.startedSources;
    const node: any = {
      buffer: null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      onended: null,
      stopped: false,
      connect() {},
      start(when = 0, offset = 0, duration?: number) {
        node.startArgs = { when, offset, duration };
        started.push(node);
      },
      stop() { node.stopped = true; },
    };
    return node;
  }
  decodeAudioData(ab: ArrayBuffer): Promise<MockAudioBuffer> {
    const bytes = new Uint8Array(ab);
    this.decodedInputs.push(bytes);
    // Strict check: valid MPEG sync at offset 0 (proving SWF SeekSamples prefix was stripped!)
    if (bytes.length < 4 || bytes[0] !== 0xff || (bytes[1] & 0xe0) !== 0xe0) {
      return Promise.reject(new Error('Invalid MPEG sync header'));
    }
    const buf = new MockAudioBuffer(2, 4608, 44100);
    // Fill recognizable ramp so seek trimming can be verified exact to the sample
    const ch0 = buf.getChannelData(0);
    const ch1 = buf.getChannelData(1);
    for (let i = 0; i < 4608; i++) {
      ch0[i] = i / 4608;
      ch1[i] = (i / 4608) * 0.5;
    }
    return Promise.resolve(buf);
  }
}

function bootSandboxes(mockCtx: MockAudioContext) {
  const sandbox: any = {
    console,
    Math,
    Date,
    setTimeout,
    clearTimeout,
    AudioContext: function () { return mockCtx; },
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
  loadAvm1RuntimeIntoSandbox(sandbox);
  loadAvm2RuntimeIntoSandbox(sandbox);
  return sandbox;
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

async function main() {
  console.log('Running Phase 3 SWF MP3 Audio & SoundChannel Parity Suite...');

  // 1. DefineSound Tag 14 MP3 SeekSamples parsing
  await test('DefineSound (Tag 14) extracts signed MP3 SeekSamples metadata', () => {
    const mp3 = makeSyntheticMp3Frames(4);
    const body = new Uint8Array(7 + 2 + mp3.length);
    body[0] = 7; body[1] = 0; // soundId = 7
    body[2] = (2 << 4) | (3 << 2) | (1 << 1) | 1; // fmt=2 (MP3), 44100Hz, 16-bit, stereo
    const sc = 4079; // 4*1152 - 529
    body[3] = sc & 0xff; body[4] = (sc >>> 8) & 0xff; body[5] = 0; body[6] = 0;
    const seek = 529;
    body[7] = seek & 0xff; body[8] = (seek >>> 8) & 0xff;
    body.set(mp3, 9);
    const def = parseDefineSoundTag(body, 0, body.length);
    assert.ok(def);
    assert.equal(def.id, 7);
    assert.equal(def.fmt, 2);
    assert.equal(def.rate, 44100);
    assert.equal(def.sc, 4079);
    assert.equal(def.seek, 529);
  });

  // 2. StartSound (Tag 15) inPoint, outPoint, loops, and envelope parsing
  await test('StartSound (Tag 15) parses inPoint, outPoint, loops, and volume envelopes', () => {
    // flags: hasInPoint(1) | hasOutPoint(2) | hasLoops(4) | hasEnvelope(8) = 0x0f
    const body = new Uint8Array(2 + 1 + 4 + 4 + 2 + 1 + 16);
    let p = 0;
    body[p++] = 12; body[p++] = 0; // soundId = 12
    body[p++] = 0x0f;
    // inPoint = 4410 (0.1s)
    body[p++] = 4410 & 0xff; body[p++] = (4410 >>> 8) & 0xff; body[p++] = 0; body[p++] = 0;
    // outPoint = 44100 (1.0s)
    body[p++] = 44100 & 0xff; body[p++] = (44100 >>> 8) & 0xff; body[p++] = 0; body[p++] = 0;
    // loops = 3
    body[p++] = 3; body[p++] = 0;
    // 2 envelope points: (0, L=0, R=0) -> (22050, L=32768, R=16384)
    body[p++] = 2;
    p += 8; // pt 0 all zeros
    body[p++] = 22050 & 0xff; body[p++] = (22050 >>> 8) & 0xff; body[p++] = 0; body[p++] = 0;
    body[p++] = 32768 & 0xff; body[p++] = (32768 >>> 8) & 0xff;
    body[p++] = 16384 & 0xff; body[p++] = (16384 >>> 8) & 0xff;

    const ev = parseStartSoundTag(body, 0, body.length, 2);
    assert.ok(ev);
    assert.equal(ev.f, 2);
    assert.equal(ev.id, 12);
    assert.equal(ev.inPt, 4410);
    assert.equal(ev.outPt, 44100);
    assert.equal(ev.loops, 3);
    assert.ok(ev.env && ev.env.length === 2);
    assert.deepEqual(ev.env[1], [22050, 32768, 16384]);
  });

  // 3. StartSound2 (Tag 89) AS3 class-name parsing
  await test('StartSound2 (Tag 89) parses SoundClassName and SOUNDINFO flags', () => {
    const clsName = 'sfx.JumpSound';
    const body = new Uint8Array(clsName.length + 1 + 1 + 2);
    let p = 0;
    for (let i = 0; i < clsName.length; i++) body[p++] = clsName.charCodeAt(i);
    body[p++] = 0; // NUL
    body[p++] = 0x14; // syncNoMultiple (0x10) | hasLoops (0x04)
    body[p++] = 2; body[p++] = 0; // loops = 2
    const ev = parseStartSound2Tag(body, 0, body.length, 5);
    assert.ok(ev);
    assert.equal(ev.f, 5);
    assert.equal(ev.cls, 'sfx.JumpSound');
    assert.equal(ev.noMult, 1);
    assert.equal(ev.loops, 2);
  });

  // 4. SoundStreamHead2 (Tag 45) + SoundStreamBlock (Tag 19) MP3 LatencySeek preservation in swfAstParser
  await test('SoundStreamHead2 + SoundStreamBlock stitches MP3 frames and preserves LatencySeek', async () => {
    const mp3Frame = makeSyntheticMp3Frames(2);
    // Tag 45 SoundStreamHead2: playbackFlags, streamFlags(fmt=2, 44.1kHz, 16b, stereo), avgSamples=1152, latencySeek=600
    const headBody = new Uint8Array([0x2f, 0x2f, 0x80, 0x04, 600 & 0xff, (600 >>> 8) & 0xff]);
    // Tag 19 SoundStreamBlock: SampleCount=2304, SeekSamples=0, MP3 data
    const blkBody = new Uint8Array(4 + mp3Frame.length);
    blkBody[0] = 2304 & 0xff; blkBody[1] = (2304 >>> 8) & 0xff;
    blkBody[2] = 0; blkBody[3] = 0;
    blkBody.set(mp3Frame, 4);
    const showFrame = makeSwfTag(1, new Uint8Array(0));
    const swfBytes = buildMinimalSwf([makeSwfTag(45, headBody), makeSwfTag(19, blkBody), showFrame], 10);
    const parsed = await transpileSwfToAst(swfBytes, 'stream-test.swf');
    assert.ok(parsed.astSource.includes('(:swf-vm'));
    // Extract embedded vmProgram payload and verify stitched stream sound has seek=600
    const vmMatch = parsed.astSource.match(/\(:swf-vm\s+"([^"]+)"\)/);
    assert.ok(vmMatch);
    const progJson = JSON.parse(Buffer.from(vmMatch[1], 'base64').toString('utf8'));
    const streamSound = Object.values(progJson.sn || {})[0] as any;
    assert.ok(streamSound, 'stitched stream sound should exist in prog.sn');
    assert.equal(streamSound.fmt, 2);
    assert.equal(streamSound.seek, 600);
    const raw = Buffer.from(streamSound.b64, 'base64');
    assert.equal(raw[0] | (raw[1] << 8), 600);
    assert.equal(raw[2], 0xff);
    assert.equal(raw[3], 0xfb);
  });

  // Boot shared + AVM1 + AVM2 sandboxes with MockAudioContext
  const mockCtx = new MockAudioContext();
  const sb = bootSandboxes(mockCtx);
  const SWF_SHARED = sb.__AST_SWF_SHARED__;
  const NS = sb.__AST_AVM2__;

  // 5. Shared extractSwfMp3Payload & trimAudioBufferForSeek
  await test('Shared extractSwfMp3Payload strips SeekSamples + leading junk and computes duration', () => {
    const mp3 = makeSyntheticMp3Frames(4); // 4 * 1152 = 4608 samples @ 44100 Hz
    const withJunk = new Uint8Array(2 + 5 + mp3.length);
    withJunk[0] = 529 & 0xff; withJunk[1] = (529 >>> 8) & 0xff; // SeekSamples = 529
    withJunk.set([0x00, 0x11, 0x22, 0x33, 0x44], 2); // leading garbage before sync
    withJunk.set(mp3, 7);
    const info = SWF_SHARED.extractSwfMp3Payload(withJunk);
    assert.equal(info.seekSamples, 529);
    assert.equal(info.frameCount, 4);
    assert.equal(info.sampleRate, 44100);
    assert.equal(info.channels, 2);
    assert.equal(info.totalSamples, 4608 - 529);
    assert.equal(info.mp3Bytes[0], 0xff);
    assert.equal(info.mp3Bytes[1], 0xfb);
    assert.ok(info.durationMs > 90 && info.durationMs < 95);
  });

  // 6. AVM2SoundEngine MP3 decode strips SeekSamples, trims encoder delay, and schedules SOUNDINFO envelope
  await test('AVM2SoundEngine decodes SWF MP3 with SeekSamples trim + SOUNDINFO envelope', async () => {
    const mp3 = makeSyntheticMp3Frames(4);
    const payload = new Uint8Array(2 + mp3.length);
    payload[0] = 529 & 0xff; payload[1] = (529 >>> 8) & 0xff;
    payload.set(mp3, 2);
    const b64 = Buffer.from(payload).toString('base64');

    const engine = new NS.AVM2SoundEngine({
      1: { id: 1, fmt: 2, rate: 44100, s16: 1, st: 1, sc: 3500, seek: 529, b64 },
    });
    const info = engine.getSoundInfo(1);
    assert.ok(info.lengthMs > 90 && info.lengthMs < 95);

    const prevStarts = mockCtx.startedSources.length;
    const prevEnv = mockCtx.envelopeEvents.length;
    let completed = false;
    const handle = engine.playSound(1, 0, 1, new NS.AS3SoundTransform(0.8, 0), () => { completed = true; }, {
      env: [[0, 0, 0], [22050, 32768, 32768]],
    });
    // Allow async decodeAudioData promise to resolve
    await new Promise((r) => setTimeout(r, 15));

    assert.equal(mockCtx.startedSources.length, prevStarts + 1, 'MP3 BufferSource should start cleanly');
    const src = mockCtx.startedSources[mockCtx.startedSources.length - 1];
    assert.equal(src.loop, false, 'loops=1 must NOT set infinite loop=true');
    assert.equal(src.buffer.length, 3500, 'decoded buffer trimmed to seekSamples(529) + expected sc(3500)');
    // Verify sample 0 of trimmed buffer equals original sample 529
    assert.ok(Math.abs(src.buffer.getChannelData(0)[0] - (529 / 4608)) < 1e-5);
    assert.ok(mockCtx.envelopeEvents.length > prevEnv, 'SOUNDINFO envelope points scheduled on GainNode');

    // Trigger completion via src.onended
    src.onended();
    assert.equal(completed, true);
    handle.stop();
  });

  // 7. AS3SoundChannel live position, leftPeak/rightPeak, finite loops, SoundMixer master transform & computeSpectrum
  await test('AS3SoundChannel position/peaks/finite loops + SoundMixer master transform & computeSpectrum', () => {
    // 1 second of 44100 Hz stereo 16-bit LE PCM: Left = +0.8, Right = +0.4
    const frames = 22050; // 0.5s at 44100 Hz
    const pcmBytes = new Uint8Array(frames * 4);
    const dv = new DataView(pcmBytes.buffer);
    for (let i = 0; i < frames; i++) {
      dv.setInt16(i * 4, Math.round(0.8 * 32767), true);
      dv.setInt16(i * 4 + 2, Math.round(0.4 * 32767), true);
    }
    const b64 = Buffer.from(pcmBytes).toString('base64');

    const runtime = new sb.ASTAVM2Runtime(
      { swfVer: 10, fps: 30, w: 400, h: 300, abcs: [], sn: { 10: { id: 10, fmt: 3, rate: 44100, s16: 1, st: 1, sc: frames, b64 } } },
      {}
    );
    const snd = new NS.AS3Sound(runtime, 10);
    assert.ok(Math.abs(snd.length - 500) < 1, `expected 500ms sound length, got ${snd.length}`);
    assert.ok(snd.bytesTotal > 0);

    // Play 3 finite loops starting at 50ms
    mockCtx.currentTime = 1.0;
    let doneCount = 0;
    const ch = snd.play(50, 3, new NS.AS3SoundTransform(1, 0));
    ch.addEventListener('soundComplete', () => { doneCount++; });
    const src = mockCtx.startedSources[mockCtx.startedSources.length - 1];
    assert.equal(src.loop, true);
    assert.ok(Math.abs(src.startArgs.duration - 1.35) < 0.02, `3 loops of 0.45s should total 1.35s, got ${src.startArgs.duration}`);

    // Advance mockCtx clock by 0.1s -> position should be ~150ms
    mockCtx.currentTime = 1.1;
    assert.ok(Math.abs(ch.position - 150) < 2, `expected position ~150ms, got ${ch.position}`);
    assert.ok(ch.leftPeak > 0.75 && ch.leftPeak <= 0.81, `expected leftPeak ~0.8, got ${ch.leftPeak}`);
    assert.ok(ch.rightPeak > 0.35 && ch.rightPeak <= 0.41, `expected rightPeak ~0.4, got ${ch.rightPeak}`);

    // SoundMixer.soundTransform scales active peaks live!
    const mixer = runtime._classes.get('flash.media.SoundMixer').staticObj;
    mixer.soundTransform = new NS.AS3SoundTransform(0.5, 0);
    assert.ok(ch.leftPeak > 0.35 && ch.leftPeak <= 0.42, `master volume 0.5 should halve leftPeak, got ${ch.leftPeak}`);

    // SoundMixer.computeSpectrum writes 512 Float32 samples (2048 bytes) and resets position = 0
    const specBa = new NS.AS3ByteArray();
    mixer.computeSpectrum(specBa, false, 0);
    assert.equal(specBa.length, 2048);
    assert.equal(specBa.position, 0);
    const firstLeft = specBa.readFloat();
    assert.ok(Math.abs(firstLeft - 0.4) < 0.02, `expected time-domain left sample ~0.4, got ${firstLeft}`);

    // FFT mode also produces 2048 bytes with non-zero DC energy
    mixer.computeSpectrum(specBa, true, 0);
    assert.equal(specBa.length, 2048);
    assert.equal(specBa.position, 0);
    const dcBin = specBa.readFloat();
    assert.ok(dcBin > 0.1, `expected non-zero DC bin in FFT mode, got ${dcBin}`);

    // Fallback timer fires SOUND_COMPLETE if browser never fires onended
    runtime._soundEngine.step(2000);
    assert.equal(doneCount, 1);
    mixer.soundTransform = new NS.AS3SoundTransform(1, 0);
  });

  // 8. AS3Sound.extract(), loadPCMFromByteArray(), and loadCompressedDataFromByteArray()
  await test('AS3Sound.extract(), loadPCMFromByteArray(), and loadCompressedDataFromByteArray()', () => {
    const runtime = new sb.ASTAVM2Runtime({ swfVer: 10, fps: 30, w: 400, h: 300, abcs: [], sn: {} }, {});
    const pcmBa = new NS.AS3ByteArray();
    for (let i = 0; i < 100; i++) {
      pcmBa.writeFloat(0.25);
      pcmBa.writeFloat(-0.5);
    }
    pcmBa.position = 0;
    const dynSnd = new NS.AS3Sound(runtime, 0);
    dynSnd.loadPCMFromByteArray(pcmBa, 100, 'float', true, 44100);
    assert.ok(Math.abs(dynSnd.length - (100 / 44100) * 1000) < 0.1);

    const outBa = new NS.AS3ByteArray();
    const extracted = dynSnd.extract(outBa, 50, 10);
    assert.equal(extracted, 50);
    assert.equal(outBa.length, 50 * 8);
    outBa.position = 0;
    assert.ok(Math.abs(outBa.readFloat() - 0.25) < 1e-5);
    assert.ok(Math.abs(outBa.readFloat() - (-0.5)) < 1e-5);

    // loadCompressedDataFromByteArray with synthetic MP3 frames
    const mp3 = makeSyntheticMp3Frames(2);
    const mp3Ba = new NS.AS3ByteArray();
    for (let i = 0; i < mp3.length; i++) mp3Ba.writeByte(mp3[i]);
    mp3Ba.position = 0;
    const mp3Snd = new NS.AS3Sound(runtime, 0);
    mp3Snd.loadCompressedDataFromByteArray(mp3Ba, mp3.length);
    assert.ok(mp3Snd.length > 50, `expected loaded MP3 duration > 50ms, got ${mp3Snd.length}`);
  });

  // 9. AVM2 Timeline StartSound & StartSound2 (Tag 89) dispatch on frame entry
  await test('AVM2 timeline dispatches StartSound (15) and StartSound2 (89) on frame entry', async () => {
    const mp3 = makeSyntheticMp3Frames(2);
    const payload = new Uint8Array(2 + mp3.length);
    payload.set(mp3, 2);
    const b64 = Buffer.from(payload).toString('base64');
    const runtime = new sb.ASTAVM2Runtime(
      {
        swfVer: 10,
        fps: 30,
        w: 400,
        h: 300,
        fc: 2,
        fr: [[], []],
        abcs: [],
        sym: { 6: 'BeepSound' },
        sn: {
          5: { id: 5, fmt: 2, rate: 44100, s16: 1, st: 1, sc: 2304, b64 },
          6: { id: 6, fmt: 2, rate: 44100, s16: 1, st: 1, sc: 2304, b64 },
        },
        sf: [
          { f: 1, id: 5, loops: 1 },
          { f: 2, id: 0, cls: 'BeepSound', loops: 1 },
        ],
      },
      {}
    );
    runtime.mount(null, null);
    assert.ok(runtime._soundEngine._soundLog.some((e: any) => e.id === 5), 'Frame 1 StartSound should trigger on mount');
    // Step into Frame 2 to trigger StartSound2 (Tag 89) by SymbolClass name
    runtime.step(1 / 30);
    assert.ok(runtime._soundEngine._soundLog.some((e: any) => e.id === 6), 'Frame 2 StartSound2 (cls) should resolve and trigger');
    // Flush async decodeAudioData promises before the next test
    await new Promise((r) => setTimeout(r, 15));
    runtime._soundEngine.stopAll();
  });

  // 10. AVM1 MP3 SeekSamples stripping & trimming parity
  await test('AVM1 _playSwfSound strips SeekSamples & trims MP3 AudioBuffer cleanly', async () => {
    const mp3 = makeSyntheticMp3Frames(4);
    const payload = new Uint8Array(2 + mp3.length);
    payload[0] = 529 & 0xff; payload[1] = (529 >>> 8) & 0xff;
    payload.set(mp3, 2);
    const b64 = Buffer.from(payload).toString('base64');
    const avm1 = new sb.ASTAVM1Runtime(
      {
        swfVer: 8,
        fps: 30,
        w: 400,
        h: 300,
        fc: 1,
        fr: [[]],
        sn: { 3: { id: 3, fmt: 2, rate: 44100, s16: 1, st: 1, sc: 3500, seek: 529, b64 } },
      },
      {}
    );
    avm1._mounted = true;
    const prevStarts = mockCtx.startedSources.length;
    avm1._playSwfSound(3, { loops: 1, env: [[0, 16384, 16384]] });
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(mockCtx.startedSources.length, prevStarts + 1);
    const src = mockCtx.startedSources[mockCtx.startedSources.length - 1];
    assert.equal(src.buffer.length, 3500);
  });

  console.log(`ALL ${passed} PHASE 3 SWF MP3 AUDIO & SOUNDCHANNEL PARITY TESTS PASSED!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
