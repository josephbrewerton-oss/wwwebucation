/**
 * static/player/ast-audio-synth.js
 *
 * Lumina Player — Zero-Dependency Procedural Web Audio Synth & Melody Runtime
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Executes compact browser-native audio primitives lifted from MP3/WAV/SWF assets
 * or authored directly in .ast cartridges:
 *   - SFX Patch:  "patch:wave=sine;f0=2600;f1=2950;dur=0.22;a=0.01;d=0.05;s=0.7;r=0.08;noise=0.15;filter=bandpass;fc=2800;q=4;vol=0.22"
 *   - Melody:     "melody:wave=triangle;bpm=128;vol=0.2;notes=523.3:0.5,659.3:0.5,784:1.0"
 *
 * Strictly lazy-loaded on demand via ASTLazyLoader.ensureAudioSynth() (0 KB initial boot).
 */

(function (global) {
  'use strict';

  const VALID_WAVES = { sine: 1, triangle: 1, sawtooth: 1, square: 1 };
  const VALID_FILTERS = { lowpass: 1, highpass: 1, bandpass: 1, notch: 1 };
  const noiseBufferCache = new WeakMap();

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function resolveSpec(spec) {
    if (!spec) return spec;
    if (typeof spec !== 'string') return spec;
    const s = spec.trim();
    if (!s.toLowerCase().startsWith('vault:')) return s;
    const store = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
    if (store && typeof store.getVaultAssetSync === 'function') {
      const asset = store.getVaultAssetSync(s);
      if (asset && asset.kind === 'sound' && typeof asset.payload === 'string') {
        return asset.payload.trim();
      }
    }
    return '';
  }

  function isSynthSpec(spec) {
    if (!spec) return false;
    const resolved = resolveSpec(spec);
    if (!resolved) return false;
    if (typeof resolved === 'object') {
      return resolved.kind === 'patch' || resolved.kind === 'melody';
    }
    const s = String(resolved).trim();
    return s.startsWith('patch:') || s.startsWith('melody:');
  }

  function parseKvPayload(raw) {
    const out = {};
    const parts = String(raw || '').split(';');
    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i].trim();
      if (!seg) continue;
      const eq = seg.indexOf('=');
      if (eq <= 0) continue;
      const k = seg.slice(0, eq).trim().toLowerCase();
      const v = seg.slice(eq + 1).trim();
      if (k) out[k] = v;
    }
    return out;
  }

  function parsePatchSpec(spec) {
    if (spec && typeof spec === 'object' && spec.kind === 'patch') {
      return spec;
    }
    const raw = String(spec || '').trim();
    const body = raw.startsWith('patch:') ? raw.slice(6) : raw;
    const kv = parseKvPayload(body);

    const wave = VALID_WAVES[kv.wave] ? kv.wave : 'sine';
    const f0 = clamp(kv.f0 !== undefined ? kv.f0 : 440, 28, 12000);
    const f1 = clamp(kv.f1 !== undefined ? kv.f1 : f0, 28, 12000);
    const dur = clamp(kv.dur !== undefined ? kv.dur : 0.22, 0.02, 4.0);
    const a = clamp(kv.a !== undefined ? kv.a : 0.008, 0.002, Math.min(0.8, dur * 0.5));
    const d = clamp(kv.d !== undefined ? kv.d : 0.05, 0.005, dur);
    const s = clamp(kv.s !== undefined ? kv.s : 0.55, 0.02, 1.0);
    const r = clamp(kv.r !== undefined ? kv.r : 0.06, 0.01, Math.max(0.02, dur));
    const noise = clamp(kv.noise !== undefined ? kv.noise : 0, 0, 1);
    const filter = VALID_FILTERS[kv.filter] ? kv.filter : (noise > 0.25 ? 'bandpass' : 'lowpass');
    const fc = clamp(kv.fc !== undefined ? kv.fc : Math.max(260, Math.min(9000, Math.max(f0, f1) * 1.4)), 80, 14000);
    const q = clamp(kv.q !== undefined ? kv.q : 1.2, 0.3, 18);
    const vol = clamp(kv.vol !== undefined ? kv.vol : 0.22, 0.02, 0.65);
    const vib = clamp(kv.vib !== undefined ? kv.vib : 0, 0, 45);
    const vibd = clamp(kv.vibd !== undefined ? kv.vibd : 0, 0, 800);
    const h2 = clamp(kv.h2 !== undefined ? kv.h2 : 0, 0, 4);

    return {
      kind: 'patch',
      wave,
      f0,
      f1,
      dur,
      a,
      d,
      s,
      r,
      noise,
      filter,
      fc,
      q,
      vol,
      vib,
      vibd,
      h2,
    };
  }

  function parseMelodySpec(spec) {
    if (spec && typeof spec === 'object' && spec.kind === 'melody') {
      return spec;
    }
    const raw = String(spec || '').trim();
    const body = raw.startsWith('melody:') ? raw.slice(7) : raw;
    const kv = parseKvPayload(body);

    const wave = VALID_WAVES[kv.wave] ? kv.wave : 'triangle';
    const bpm = clamp(kv.bpm !== undefined ? kv.bpm : 120, 40, 260);
    const vol = clamp(kv.vol !== undefined ? kv.vol : 0.2, 0.02, 0.6);
    const filter = VALID_FILTERS[kv.filter] ? kv.filter : 'lowpass';
    const fc = clamp(kv.fc !== undefined ? kv.fc : 4200, 300, 14000);
    const h2 = clamp(kv.h2 !== undefined ? kv.h2 : 0, 0, 4);
    const legato = clamp(kv.legato !== undefined ? kv.legato : 0, 0, 1);
    const beatSec = 60 / bpm;

    const notes = [];
    const noteTokens = String(kv.notes || '').split(',');
    for (let i = 0; i < noteTokens.length && notes.length < 128; i++) {
      const tok = noteTokens[i].trim();
      if (!tok) continue;
      const parts = tok.split(':');
      const rawFreq = parts[0].trim();
      const beats = clamp(parts.length > 1 ? parts[1] : 0.5, 0.06, 8);
      const isRest = rawFreq === '_' || rawFreq === '0' || rawFreq === '-';
      const freq = isRest ? 0 : clamp(rawFreq, 40, 8000);
      notes.push({ freq, durSec: Math.max(0.03, beats * beatSec) });
    }

    return {
      kind: 'melody',
      wave,
      bpm,
      vol,
      filter,
      fc,
      h2,
      legato,
      notes,
    };
  }

  function estimateDurationMs(spec) {
    if (!isSynthSpec(spec)) return 180;
    const s = typeof spec === 'string' ? spec.trim() : '';
    if ((typeof spec === 'object' && spec.kind === 'melody') || s.startsWith('melody:')) {
      const mel = parseMelodySpec(spec);
      let total = 0;
      for (let i = 0; i < mel.notes.length; i++) total += mel.notes[i].durSec;
      return Math.max(80, Math.round(total * 1000));
    }
    const p = parsePatchSpec(spec);
    return Math.max(40, Math.round((p.dur + Math.min(0.15, p.r * 0.5)) * 1000));
  }

  function getNoiseBuffer(ctx) {
    if (!ctx || typeof ctx.createBuffer !== 'function') return null;
    let buf = noiseBufferCache.get(ctx);
    if (buf) return buf;
    const sr = ctx.sampleRate || 22050;
    const len = Math.min(sr, 44100);
    buf = ctx.createBuffer(1, len, sr);
    if (typeof buf.getChannelData === 'function') {
      const ch = buf.getChannelData(0);
      // Deterministic Lehmer PRNG white noise (zero Math.random nondeterminism)
      let seed = 0x51a7c3d1;
      for (let i = 0; i < len; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        ch[i] = (seed / 2147483648) - 1;
      }
    }
    noiseBufferCache.set(ctx, buf);
    return buf;
  }

  function makeOutputChain(ctx, opts) {
    const volScale = opts && typeof opts.volume === 'number' ? clamp(opts.volume, 0, 1.5) : 1.0;
    const panVal = opts && typeof opts.pan === 'number' ? clamp(opts.pan, -1, 1) : 0;
    const masterGain = ctx.createGain();
    const now = ctx.currentTime || 0;
    if (masterGain.gain && typeof masterGain.gain.setValueAtTime === 'function') {
      masterGain.gain.setValueAtTime(volScale, now);
    } else if (masterGain.gain) {
      masterGain.gain.value = volScale;
    }

    let dest = ctx.destination;
    if (panVal !== 0 && typeof ctx.createStereoPanner === 'function') {
      try {
        const panner = ctx.createStereoPanner();
        if (panner.pan && typeof panner.pan.setValueAtTime === 'function') {
          panner.pan.setValueAtTime(panVal, now);
        }
        panner.connect(dest);
        dest = panner;
      } catch (_) {}
    }
    masterGain.connect(dest);
    return { input: masterGain, now };
  }

  function playPatch(ctx, spec, opts) {
    if (!ctx || typeof ctx.createGain !== 'function') return 0;
    const p = parsePatchSpec(spec);
    const { input: outNode, now } = makeOutputChain(ctx, opts);
    const stopAt = now + p.dur + 0.03;

    // Optional Biquad filter shared by tone & noise
    let bus = outNode;
    if (typeof ctx.createBiquadFilter === 'function') {
      try {
        const flt = ctx.createBiquadFilter();
        flt.type = p.filter;
        if (flt.frequency && typeof flt.frequency.setValueAtTime === 'function') {
          flt.frequency.setValueAtTime(p.fc, now);
        }
        if (flt.Q && typeof flt.Q.setValueAtTime === 'function') {
          flt.Q.setValueAtTime(p.q, now);
        }
        flt.connect(outNode);
        bus = flt;
      } catch (_) {}
    }

    const peakGain = p.vol;
    const sustGain = Math.max(0.002, peakGain * p.s);
    const decayEnd = Math.min(now + p.dur, now + p.a + p.d);
    const relStart = Math.max(decayEnd, now + p.dur - p.r);

    // 1. Tonal Oscillator Component (when noise < 0.96)
    if (p.noise < 0.96 && typeof ctx.createOscillator === 'function') {
      const oscGain = ctx.createGain();
      const toneMix = 1 - p.noise * 0.8;
      const gPeak = Math.max(0.002, peakGain * toneMix);
      const gSust = Math.max(0.002, sustGain * toneMix);

      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(gPeak, now + p.a);
      oscGain.gain.linearRampToValueAtTime(gSust, decayEnd);
      if (relStart > decayEnd) {
        oscGain.gain.setValueAtTime(gSust, relStart);
      }
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
      oscGain.connect(bus);

      const osc = ctx.createOscillator();
      osc.type = p.wave;
      osc.frequency.setValueAtTime(p.f0, now);
      if (Math.abs(p.f1 - p.f0) > 0.5) {
        if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
          osc.frequency.exponentialRampToValueAtTime(Math.max(28, p.f1), now + p.dur);
        } else {
          osc.frequency.linearRampToValueAtTime(p.f1, now + p.dur);
        }
      }

      // Optional vibrato LFO (referee whistles, sirens, retro lasers)
      if (p.vib > 0 && p.vibd > 0) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(p.vib, now);
        lfoGain.gain.setValueAtTime(p.vibd, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now);
        lfo.stop(stopAt);
      }

      osc.connect(oscGain);
      osc.start(now);
      osc.stop(stopAt);

      // Optional harmonic overtone oscillator (bells, chimes, double-pea referee whistle)
      if (p.h2 > 0.05) {
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = p.wave;
        osc2.frequency.setValueAtTime(clamp(p.f0 * p.h2, 40, 14000), now);
        if (Math.abs(p.f1 - p.f0) > 0.5 && typeof osc2.frequency.exponentialRampToValueAtTime === 'function') {
          osc2.frequency.exponentialRampToValueAtTime(clamp(p.f1 * p.h2, 40, 14000), now + p.dur);
        }
        g2.gain.setValueAtTime(0.42, now);
        osc2.connect(g2);
        g2.connect(oscGain);
        osc2.start(now);
        osc2.stop(stopAt);
      }
    }

    // 2. Procedural Noise Burst Component (kicks, crowd swells, claps, whistle breath)
    if (p.noise > 0.02 && typeof ctx.createBufferSource === 'function') {
      const nBuf = getNoiseBuffer(ctx);
      if (nBuf) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = nBuf;
        nSrc.loop = true;
        const nGain = ctx.createGain();
        const nPeak = Math.max(0.002, peakGain * p.noise);
        const nSust = Math.max(0.002, sustGain * p.noise * 0.85);
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(nPeak, now + p.a);
        nGain.gain.linearRampToValueAtTime(nSust, decayEnd);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
        nSrc.connect(nGain);
        nGain.connect(bus);
        nSrc.start(now);
        nSrc.stop(stopAt);
      }
    }

    return Math.round(p.dur * 1000);
  }

  let activeMelody = null;

  function stopActiveMelody() {
    const cur = activeMelody;
    activeMelody = null;
    if (!cur) return false;
    for (let i = 0; i < cur.timers.length; i++) {
      try { clearTimeout(cur.timers[i]); } catch (_) {}
    }
    for (let i = 0; i < cur.nodes.length; i++) {
      try { cur.nodes[i].stop(); } catch (_) {}
    }
    if (typeof cur.onEnd === 'function') {
      try { cur.onEnd(true); } catch (_) {}
    }
    return true;
  }

  function playMelody(ctx, spec, opts) {
    if (!ctx || typeof ctx.createOscillator !== 'function') return 0;
    const mel = parseMelodySpec(spec);
    if (!mel.notes.length) return 0;
    if (!opts || opts.stopPrevious !== false) {
      stopActiveMelody();
    }
    const { input: outNode, now } = makeOutputChain(ctx, opts);

    let bus = outNode;
    if (typeof ctx.createBiquadFilter === 'function') {
      try {
        const flt = ctx.createBiquadFilter();
        flt.type = mel.filter;
        if (flt.frequency && typeof flt.frequency.setValueAtTime === 'function') {
          flt.frequency.setValueAtTime(mel.fc, now);
        }
        flt.connect(outNode);
        bus = flt;
      } catch (_) {}
    }

    const scheduledNodes = [];
    const scheduledTimers = [];
    const onNote = opts && typeof opts.onNote === 'function' ? opts.onNote : null;
    const onEnd = opts && typeof opts.onEnd === 'function' ? opts.onEnd : null;
    const isLegato = mel.legato > 0.05;

    let cursor = now;
    let tonalIndex = 0;
    for (let i = 0; i < mel.notes.length; i++) {
      const note = mel.notes[i];
      const offsetMs = Math.max(0, Math.round((cursor - now) * 1000));
      if (note.freq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const att = isLegato ? Math.min(0.045, note.durSec * 0.28) : Math.min(0.015, note.durSec * 0.2);
        const rel = isLegato ? Math.min(0.085, note.durSec * 0.4) : Math.min(0.04, note.durSec * 0.35);
        const tailPad = isLegato ? 0.045 : 0.015;
        osc.type = mel.wave;
        osc.frequency.setValueAtTime(note.freq, cursor);
        g.gain.setValueAtTime(0.001, cursor);
        g.gain.linearRampToValueAtTime(mel.vol, cursor + att);
        g.gain.setValueAtTime(mel.vol * (isLegato ? 0.88 : 0.82), Math.max(cursor + att, cursor + note.durSec - rel));
        g.gain.exponentialRampToValueAtTime(0.001, cursor + note.durSec + (isLegato ? 0.03 : 0));
        osc.connect(g);
        g.connect(bus);
        osc.start(cursor);
        osc.stop(cursor + note.durSec + tailPad);
        scheduledNodes.push(osc);

        if (mel.h2 > 0.05) {
          const osc2 = ctx.createOscillator();
          const g2 = ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(clamp(note.freq * mel.h2, 40, 14000), cursor);
          g2.gain.setValueAtTime(0.22, cursor);
          osc2.connect(g2);
          g2.connect(g);
          osc2.start(cursor);
          osc2.stop(cursor + note.durSec + tailPad);
          scheduledNodes.push(osc2);
        }

        const idxCopy = tonalIndex;
        tonalIndex++;
        if (onNote && typeof setTimeout === 'function') {
          scheduledTimers.push(setTimeout(() => {
            try { onNote(idxCopy, note.freq, Math.round(note.durSec * 1000)); } catch (_) {}
          }, offsetMs));
        }
      }
      cursor += note.durSec;
    }

    const totalMs = Math.max(40, Math.round((cursor - now) * 1000));
    const session = { nodes: scheduledNodes, timers: scheduledTimers, onEnd };
    activeMelody = session;
    if (typeof setTimeout === 'function') {
      scheduledTimers.push(setTimeout(() => {
        if (activeMelody === session) {
          activeMelody = null;
          if (onEnd) {
            try { onEnd(false); } catch (_) {}
          }
        }
      }, totalMs + 35));
    }

    return totalMs;
  }

  function playSpec(ctx, spec, opts) {
    if (!spec || !ctx) return 0;
    const resolved = resolveSpec(spec);
    if (!resolved) return 0;
    const s = typeof resolved === 'string' ? resolved.trim() : '';
    if ((typeof resolved === 'object' && resolved.kind === 'melody') || s.startsWith('melody:')) {
      return playMelody(ctx, resolved, opts);
    }
    return playPatch(ctx, resolved, opts);
  }

  const ASTAudioSynth = Object.freeze({
    VERSION: '1.2.0',
    resolveSpec,
    isSynthSpec,
    parsePatchSpec,
    parseMelodySpec,
    estimateDurationMs,
    playPatch,
    playMelody,
    playSpec,
    stopActiveMelody,
  });

  global.ASTAudioSynth = ASTAudioSynth;
  if (typeof window !== 'undefined') {
    window.ASTAudioSynth = ASTAudioSynth;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTAudioSynth };
  }
})(typeof window !== 'undefined' ? window : globalThis);
