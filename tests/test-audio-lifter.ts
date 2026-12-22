/**
 * tests/test-audio-lifter.ts
 *
 * Deterministic Verification Suite for:
 *  1. Procedural Web Audio Synth & Melody Runtime (static/player/ast-audio-synth.js)
 *  2. Browser-Native Audio Intent Lifter (src/utils/audioIntentLifter.ts)
 *  3. Pure-JS WAV PCM Decoder & Pure-SVG Audio Capsule Builder
 *  4. SWF DefineSound Audio Lifting (src/utils/swf/swfAudioLifter.ts + transpileSwfToAst)
 */

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  liftPcmToAudioPrimitive,
  decodeWavPcmFallback,
  buildLiftedAudioCartridge,
} from '../src/utils/audioIntentLifter';
import { transpileSwfToAst } from '../src/utils/swfAstParser';

const require = createRequire(import.meta.url);
const { ASTAudioSynth } = require('../static/player/ast-audio-synth.js');

function makeMockAudioContext() {
  const events: Array<{ type: string; detail?: any }> = [];
  const makeParam = () => ({
    value: 0,
    setValueAtTime: (v: number, t: number) => events.push({ type: 'param.set', detail: { v, t } }),
    linearRampToValueAtTime: (v: number, t: number) => events.push({ type: 'param.lin', detail: { v, t } }),
    exponentialRampToValueAtTime: (v: number, t: number) => events.push({ type: 'param.exp', detail: { v, t } }),
  });
  return {
    currentTime: 1.0,
    sampleRate: 22050,
    state: 'running',
    destination: { id: 'dest' },
    events,
    createGain: () => {
      events.push({ type: 'createGain' });
      return { gain: makeParam(), connect: () => {} };
    },
    createOscillator: () => {
      const node: any = {
        type: 'sine',
        frequency: makeParam(),
        connect: () => {},
        start: (t: number) => events.push({ type: 'osc.start', detail: { wave: node.type, t } }),
        stop: (t: number) => events.push({ type: 'osc.stop', detail: { t } }),
      };
      events.push({ type: 'createOscillator' });
      return node;
    },
    createBiquadFilter: () => {
      events.push({ type: 'createBiquadFilter' });
      return { type: 'lowpass', frequency: makeParam(), Q: makeParam(), connect: () => {} };
    },
    createStereoPanner: () => {
      events.push({ type: 'createStereoPanner' });
      return { pan: makeParam(), connect: () => {} };
    },
    createBuffer: (ch: number, len: number, sr: number) => {
      const arr = new Float32Array(len);
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => arr };
    },
    createBufferSource: () => {
      events.push({ type: 'createBufferSource' });
      return {
        buffer: null,
        loop: false,
        connect: () => {},
        start: (t: number) => events.push({ type: 'buf.start', detail: { t } }),
        stop: (t: number) => events.push({ type: 'buf.stop', detail: { t } }),
      };
    },
  };
}

function synthChirpPcm(sr: number, durSec: number, f0: number, f1: number): Float32Array {
  const n = Math.round(sr * durSec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const u = i / n;
    const freq = f0 + (f1 - f0) * u;
    phase += (2 * Math.PI * freq) / sr;
    const env = Math.min(1, t / 0.01) * Math.max(0.05, 1 - u * 0.7);
    out[i] = Math.sin(phase) * env * 0.85;
  }
  return out;
}

function synthNoiseBurstPcm(sr: number, durSec: number): Float32Array {
  const n = Math.round(sr * durSec);
  const out = new Float32Array(n);
  let seed = 0x12345678;
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = seed / 2147483648 - 1;
    const env = Math.exp((-i / n) * 5.0);
    out[i] = white * env * 0.9;
  }
  return out;
}

function synthMelodyPcm(sr: number, notes: Array<{ freq: number; dur: number }>): Float32Array {
  const totalSamples = notes.reduce((a, b) => a + Math.round(b.dur * sr), 0);
  const out = new Float32Array(totalSamples);
  let pos = 0;
  for (const note of notes) {
    const len = Math.round(note.dur * sr);
    for (let i = 0; i < len && pos < totalSamples; i++, pos++) {
      const t = i / sr;
      const att = Math.min(1, t / 0.008);
      const rel = Math.min(1, (len - i) / Math.max(1, sr * 0.015));
      out[pos] = note.freq > 0 ? Math.sin(2 * Math.PI * note.freq * t) * att * rel * 0.8 : 0;
    }
  }
  return out;
}

function encodeWav16Mono(samples: Float32Array, sr: number): ArrayBuffer {
  const dataLen = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataLen);
  const v = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  v.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  writeStr(36, 'data');
  v.setUint32(40, dataLen, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return buf;
}

function buildSwfWithDefineSoundPcm(samples: Float32Array): Uint8Array {
  // Build minimal valid FWS v9 SWF containing Tag 14 (DefineSound PCM-LE 16-bit mono 22050 Hz) + Tag 15 (StartSound) + Tag 1 (ShowFrame) + Tag 0 (End)
  const pcmLen = samples.length * 2;
  const tag14Body = new Uint8Array(7 + pcmLen);
  const dv14 = new DataView(tag14Body.buffer);
  dv14.setUint16(0, 1, true); // soundId = 1
  // flags: fmt=3 (PCM LE, bits 7..4 -> 0x30), rate=2 (22050Hz, bits 3..2 -> 0x08), size=1 (16-bit, bit 1 -> 0x02), stereo=0
  tag14Body[2] = (3 << 4) | (2 << 2) | (1 << 1) | 0;
  dv14.setUint32(3, samples.length, true);
  for (let i = 0; i < samples.length; i++) {
    dv14.setInt16(7 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  }

  const makeTag = (code: number, body: Uint8Array) => {
    if (body.length < 63) {
      const out = new Uint8Array(2 + body.length);
      const dv = new DataView(out.buffer);
      dv.setUint16(0, (code << 6) | body.length, true);
      out.set(body, 2);
      return out;
    }
    const out = new Uint8Array(6 + body.length);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, (code << 6) | 0x3f, true);
    dv.setUint32(2, body.length, true);
    out.set(body, 6);
    return out;
  };

  const t14 = makeTag(14, tag14Body);
  const t15 = makeTag(15, new Uint8Array([1, 0, 0])); // StartSound id=1
  const t1 = makeTag(1, new Uint8Array(0)); // ShowFrame
  const t0 = makeTag(0, new Uint8Array(0)); // End

  // Minimal 8-byte header + 9-byte RECT (0..400x300) + 4 bytes fps/frames
  const rectAndMeta = new Uint8Array([
    0x78, 0x00, 0x03, 0xe8, 0x00, 0x00, 0x0b, 0xb8, 0x00, // 550x400-ish RECT
    0x00, 0x18, // 24 fps
    0x01, 0x00, // 1 frame
  ]);
  const totalLen = 8 + rectAndMeta.length + t14.length + t15.length + t1.length + t0.length;
  const swf = new Uint8Array(totalLen);
  swf[0] = 0x46; swf[1] = 0x57; swf[2] = 0x53; swf[3] = 9; // FWS v9
  new DataView(swf.buffer).setUint32(4, totalLen, true);
  let p = 8;
  for (const part of [rectAndMeta, t14, t15, t1, t0]) {
    swf.set(part, p);
    p += part.length;
  }
  return swf;
}

async function main() {
  console.log('🎛️ Running Browser-Native Audio Intent Lifter & Synth Runtime Verification Suite...');

  // 1. ASTAudioSynth patch & melody scheduling
  const mockCtx = makeMockAudioContext();
  const whistleSpec = 'patch:wave=sine;f0=2650;f1=2880;dur=0.28;a=0.01;d=0.04;s=0.78;r=0.08;noise=0.14;filter=bandpass;fc=2800;q=4.5;vol=0.2;vib=24;vibd=115;h2=1.06';
  assert.equal(ASTAudioSynth.isSynthSpec(whistleSpec), true);
  const wDur = ASTAudioSynth.playSpec(mockCtx, whistleSpec, { volume: 0.9, pan: -0.2 });
  assert.ok(wDur >= 250 && wDur <= 320, `Expected ~280ms whistle duration, got ${wDur}`);
  assert.ok(mockCtx.events.some((e) => e.type === 'createOscillator'), 'Whistle must schedule oscillator');
  assert.ok(mockCtx.events.some((e) => e.type === 'createBufferSource'), 'Whistle with noise>0 must schedule noise buffer');
  assert.ok(mockCtx.events.some((e) => e.type === 'createBiquadFilter'), 'Whistle must schedule biquad filter');
  assert.ok(mockCtx.events.some((e) => e.type === 'createStereoPanner'), 'Non-zero pan must schedule StereoPanner');

  const melCtx = makeMockAudioContext();
  const fanfareSpec = 'melody:wave=triangle;bpm=160;vol=0.22;notes=523.3:0.5,659.3:0.5,784:0.5,1046.5:1.0';
  const mDur = ASTAudioSynth.playSpec(melCtx, fanfareSpec);
  assert.ok(mDur >= 850 && mDur <= 1050, `Expected ~937ms fanfare duration, got ${mDur}`);
  const oscStarts = melCtx.events.filter((e) => e.type === 'osc.start').length;
  assert.equal(oscStarts, 4, `Expected 4 scheduled melody notes, got ${oscStarts}`);
  console.log(`   ✅ ASTAudioSynth runtime: whistle (${wDur}ms) + 4-note fanfare (${mDur}ms) scheduled cleanly`);

  // 2. Lift downward laser chirp -> SFX patch
  const sr = 22050;
  const chirp = synthChirpPcm(sr, 0.35, 920, 240);
  const chirpLift = liftPcmToAudioPrimitive(chirp, sr, { originalBytes: 180000 });
  assert.equal(chirpLift.kind, 'sfx', `Expected chirp to lift as sfx, got ${chirpLift.kind}`);
  assert.ok(chirpLift.spec.startsWith('patch:'), 'Chirp must produce patch: spec');
  assert.ok(chirpLift.f0 > chirpLift.f1 * 1.5, `Expected downward sweep f0=${chirpLift.f0} > f1=${chirpLift.f1}`);
  assert.ok(chirpLift.savingsPct > 99.5, `Expected >99.5% byte savings, got ${chirpLift.savingsPct}%`);
  console.log(`   ✅ Chirp SFX lift: ${chirpLift.f0}Hz -> ${chirpLift.f1}Hz (${chirpLift.liftedBytes} B, -${chirpLift.savingsPct}%)`);

  // 3. Lift percussive noise burst -> SFX patch with high noiseRatio
  const clap = synthNoiseBurstPcm(sr, 0.22);
  const clapLift = liftPcmToAudioPrimitive(clap, sr, { originalBytes: 95000 });
  assert.equal(clapLift.kind, 'sfx', `Expected clap to lift as sfx, got ${clapLift.kind}`);
  assert.ok(clapLift.noiseRatio >= 0.65, `Expected high noise ratio >= 0.65, got ${clapLift.noiseRatio}`);
  console.log(`   ✅ Percussive Noise lift: noise=${Math.round(clapLift.noiseRatio * 100)}% (${clapLift.liftedBytes} B, -${clapLift.savingsPct}%)`);

  // 4. Lift 4-note C-major melody -> melody sequence
  const melody = synthMelodyPcm(sr, [
    { freq: 523.25, dur: 0.22 },
    { freq: 659.25, dur: 0.22 },
    { freq: 783.99, dur: 0.22 },
    { freq: 1046.5, dur: 0.28 },
  ]);
  const melLift = liftPcmToAudioPrimitive(melody, sr, { originalBytes: 240000 });
  assert.equal(melLift.kind, 'melody', `Expected 4-note tune to lift as melody, got ${melLift.kind} (${melLift.reason})`);
  assert.ok(melLift.spec.startsWith('melody:'), 'Melody must produce melody: spec');
  const pitchedNotes = (melLift.notes || []).filter((n) => n.freq > 0);
  assert.equal(pitchedNotes.length, 4, `Expected 4 detected notes, got ${pitchedNotes.length}`);
  assert.ok(Math.abs(pitchedNotes[0].freq - 523.25) < 20, `First note expected ~523Hz, got ${pitchedNotes[0].freq}`);
  assert.ok(Math.abs(pitchedNotes[3].freq - 1046.5) < 35, `Last note expected ~1046Hz, got ${pitchedNotes[3].freq}`);
  console.log(`   ✅ 4-Note Melody lift: ${pitchedNotes.map((n) => `${n.freq}Hz`).join(' -> ')} (${melLift.liftedBytes} B, -${melLift.savingsPct}%)`);

  // 5. Complex long noisy signal (3.8s) -> honest raw-fallback
  const longComplex = synthNoiseBurstPcm(sr, 3.8);
  for (let i = 0; i < longComplex.length; i++) {
    longComplex[i] = longComplex[i] * 0.4 + Math.sin(i * 0.03) * ((i % 733) / 733 - 0.5) * 0.5;
  }
  const complexLift = liftPcmToAudioPrimitive(longComplex, sr, { originalBytes: 320000 });
  assert.equal(complexLift.kind, 'raw-fallback', `Expected complex 3.8s signal to stay raw-fallback, got ${complexLift.kind}`);
  assert.equal(complexLift.spec, '');
  console.log(`   ✅ Complex Audio guardrail: honestly returned raw-fallback (${complexLift.reason})`);

  // 6. Pure-JS WAV decoder + Pure-SVG Audio Capsule Builder
  const wavBuf = encodeWav16Mono(chirp, sr);
  const decodedWav = decodeWavPcmFallback(wavBuf);
  assert.ok(decodedWav && decodedWav.sampleRate === sr && decodedWav.samples.length === chirp.length);
  const capsule = buildLiftedAudioCartridge({
    id: 'audio-laser-test',
    title: 'Laser Sweep',
    originalFileName: 'laser.wav',
    originalBytes: wavBuf.byteLength,
    lift: chirpLift,
  });
  assert.ok(capsule.svgMarkup.includes('<svg') && capsule.svgMarkup.includes('btn-play-synth'));
  assert.ok(capsule.astSource.includes(':tone "patch:'));
  assert.ok(!capsule.astSource.includes('(:script'), 'Lifted audio capsule must be pure declarative S-expression');
  console.log(`   ✅ WAV decoder & pure-SVG Audio Capsule builder verified (0 KB MP3, declarative :tone)`);

  // 7. End-to-End SWF DefineSound Audio Lifting (> 2 KB PCM laser stripped -> native patch)
  const swfBytes = buildSwfWithDefineSoundPcm(chirp); // ~15.4 KB raw PCM inside SWF
  const swfRes = await transpileSwfToAst(swfBytes, 'audio-lift-swf');
  assert.equal(swfRes.success, true, `SWF transpile failed: ${swfRes.error}`);
  assert.ok(swfRes.metadata?.audioLift, 'SWF metadata must include audioLift report');
  assert.equal(swfRes.metadata!.audioLift!.liftedCount, 1, 'Expected 1 lifted SWF DefineSound');
  assert.ok(swfRes.metadata!.audioLift!.savedBytes > 12000, `Expected >12 KB stripped from SWF audio, got ${swfRes.metadata!.audioLift!.savedBytes} B`);
  const vmMatch = swfRes.astSource!.match(/\(:swf-vm\s+"([^"]+)"\)/);
  assert.ok(vmMatch && vmMatch[1], 'Emitted SWF must contain (:swf-vm "...") payload');
  const vmProg = JSON.parse(Buffer.from(vmMatch[1], 'base64').toString('utf8'));
  assert.ok(vmProg.sn && vmProg.sn['1'], 'SWF VM payload must contain sound #1');
  assert.ok(String(vmProg.sn['1'].lifted || '').startsWith('patch:'), `Expected sound #1 lifted patch, got ${vmProg.sn['1'].lifted}`);
  assert.equal(vmProg.sn['1'].b64, '', 'Stripped SWF sound must clear bloated base64 audio bytes');
  console.log(
    `   ✅ SWF Audio Lifter: stripped 1/1 DefineSound (-${(swfRes.metadata!.audioLift!.savedBytes / 1024).toFixed(1)} KB -> ${swfRes.metadata!.audioLift!.liftedBytes} B native patch)`
  );

  console.log('\n🎉 SUCCESS: All Browser-Native Audio Intent Lifter, Synth Runtime & SWF Audio Stripping checks passed!');
}

main().catch((err) => {
  console.error('❌ Audio lifter test failed:', err);
  process.exit(1);
});
