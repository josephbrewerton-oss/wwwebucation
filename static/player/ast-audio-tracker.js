/**
 * static/player/ast-audio-tracker.js
 *
 * Lumina Player — Lazy-Loaded Multi-Channel Adaptive Pattern Tracker & Synth
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded ONLY when a cartridge declares (:tracker ...) (0 KB initial boot).
 * Features:
 *   - Compact multi-channel pattern notation (notes: C4, F#5, Bb3; rests: .; tie: -; drums: K/S/H/O/C/R)
 *   - Web Audio lookahead scheduler (110ms lookahead / 25ms timer) for jitter-free grooves
 *   - Reactive :var bindings (:tempo-var, :intensity-var, :muted-var) for adaptive game music
 *   - Zero external samples, zero network fetches, 100% offline & deterministic headless stepping
 */
(function (global) {
  'use strict';

  const NOTE_SEMITONES = Object.freeze({
    C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
  });
  const DRUM_CODES = Object.freeze({
    K: 'kick',
    S: 'snare',
    H: 'hat',
    O: 'openhat',
    C: 'clap',
    R: 'rim',
  });
  const DRUM_WAVE_MAP = Object.freeze({
    kick: 'kick',
    snare: 'snare',
    hihat: 'hat',
    hat: 'hat',
    openhat: 'openhat',
    clap: 'clap',
    rim: 'rim',
  });
  const VALID_WAVES = Object.freeze({
    sine: 1,
    triangle: 1,
    sawtooth: 1,
    square: 1,
    fm: 1,
    bell: 1,
    drums: 1,
  });

  const LOOKAHEAD_SEC = 0.11;
  const SCHEDULE_MS = 25;
  const noiseCache = new WeakMap();

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function noteToFreq(rawToken) {
    if (rawToken === null || rawToken === undefined) return 0;
    const tok = String(rawToken).trim();
    if (!tok || tok === '.' || tok === '_') return 0;
    if (tok === '-' || tok === '~') return -1; // sustain previous note
    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      const hz = Number(tok);
      return hz >= 24 && hz <= 12000 ? hz : 0;
    }
    const m = tok.match(/^([A-Ga-g])([#b]?)(-?\d)$/);
    if (!m) return 0;
    const base = NOTE_SEMITONES[m[1].toUpperCase()];
    if (base === undefined) return 0;
    const acc = m[2] === '#' ? 1 : (m[2] === 'b' ? -1 : 0);
    const oct = parseInt(m[3], 10);
    const midi = (oct + 1) * 12 + base + acc;
    if (midi < 12 || midi > 116) return 0;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function parsePatternSteps(rawStr, isDrums, defaultDrum) {
    const out = [];
    if (!rawStr || typeof rawStr !== 'string') return out;
    const tokens = rawStr.replace(/\|/g, ' ').trim().split(/\s+/);
    for (let i = 0; i < tokens.length && out.length < 256; i++) {
      const raw = tokens[i];
      if (!raw) continue;
      const colonIdx = raw.indexOf(':');
      const head = colonIdx > 0 ? raw.slice(0, colonIdx) : raw;
      const vel = colonIdx > 0 ? clamp(raw.slice(colonIdx + 1), 0.1, 1.5) : 1.0;

      if (head === '.' || head === '_') {
        out.push({ kind: 0, freq: 0, drum: null, vel: 0 });
        continue;
      }
      if (head === '-' || head === '~') {
        out.push({ kind: isDrums ? 0 : 2, freq: 0, drum: null, vel: 0 });
        continue;
      }
      if (isDrums && defaultDrum && (head === 'X' || head === 'x' || head === '1')) {
        out.push({ kind: 3, freq: 0, drum: defaultDrum, vel: head === 'x' ? vel * 0.55 : vel });
        continue;
      }
      const upper = head.toUpperCase();
      if (isDrums || DRUM_CODES[upper]) {
        const drum = DRUM_CODES[upper] || (isDrums ? defaultDrum : null) || null;
        if (drum) {
          out.push({ kind: 3, freq: 0, drum, vel });
          continue;
        }
      }
      const freq = noteToFreq(head);
      if (freq > 0) {
        out.push({ kind: 1, freq, drum: null, vel });
      } else {
        out.push({ kind: 0, freq: 0, drum: null, vel: 0 });
      }
    }
    return out;
  }

  function getNoiseBuffer(ctx) {
    if (!ctx || typeof ctx.createBuffer !== 'function') return null;
    let buf = noiseCache.get(ctx);
    if (buf) return buf;
    const sr = ctx.sampleRate || 22050;
    const len = Math.min(sr, 22050);
    buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let seed = 0x51a7c3d1;
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      ch[i] = ((seed / 0xffffffff) * 2) - 1;
    }
    noiseCache.set(ctx, buf);
    return buf;
  }

  function normalizeTrackerSpec(raw, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || `track_${idx + 1}`);
    const bpm = clamp(raw.bpm !== undefined ? raw.bpm : 120, 40, 260);
    const stepsPerBeat = clamp(raw.stepsPerBeat !== undefined ? raw.stepsPerBeat : 4, 1, 8);
    const swing = clamp(raw.swing !== undefined ? raw.swing : 0, 0, 0.45);
    const volume = clamp(raw.volume !== undefined ? raw.volume : 0.24, 0.01, 0.8);
    const loop = raw.loop !== false;
    const autoplay = Boolean(raw.autoplay);
    const intensityVar = raw.intensityVar ? String(raw.intensityVar) : '';
    const tempoVar = raw.tempoVar ? String(raw.tempoVar) : '';
    const mutedVar = raw.mutedVar ? String(raw.mutedVar) : '';
    const patternVar = raw.patternVar ? String(raw.patternVar) : '';

    const compileChannel = (ch, ci) => {
      const waveRaw = String(ch.wave || (ch.id === 'drums' ? 'drums' : 'triangle')).toLowerCase();
      const defaultDrum = DRUM_WAVE_MAP[waveRaw] || null;
      const wave = defaultDrum ? 'drums' : (VALID_WAVES[waveRaw] ? waveRaw : 'triangle');
      const isDrums = wave === 'drums';
      const steps = parsePatternSteps(ch.notes || ch.steps || '', isDrums, defaultDrum);
      return {
        id: String(ch.id || `ch_${ci}`),
        wave,
        vol: clamp(ch.vol !== undefined ? ch.vol : (isDrums ? 0.42 : 0.32), 0.02, 1.0),
        gate: clamp(ch.gate !== undefined ? ch.gate : 0.78, 0.15, 1.0),
        cutoff: clamp(ch.cutoff !== undefined ? ch.cutoff : (wave === 'sawtooth' || wave === 'square' ? 2400 : 5200), 180, 14000),
        minIntensity: clamp(ch.minIntensity !== undefined ? ch.minIntensity : 0, 0, 10000),
        detune: clamp(ch.detune !== undefined ? ch.detune : 0, -50, 50),
        steps,
      };
    };

    const patterns = new Map();
    const patternOrder = [];
    if (Array.isArray(raw.patterns) && raw.patterns.length > 0) {
      for (let pi = 0; pi < raw.patterns.length; pi++) {
        const p = raw.patterns[pi];
        if (!p) continue;
        const pid = String(p.id || `p${pi}`);
        const channels = Array.isArray(p.channels) ? p.channels.map(compileChannel) : [];
        let maxLen = 0;
        for (let ci = 0; ci < channels.length; ci++) {
          if (channels[ci].steps.length > maxLen) maxLen = channels[ci].steps.length;
        }
        patterns.set(pid, { id: pid, length: Math.max(1, maxLen), channels });
        patternOrder.push(pid);
      }
    } else if (Array.isArray(raw.channels) && raw.channels.length > 0) {
      const channels = raw.channels.map(compileChannel);
      let maxLen = 0;
      for (let ci = 0; ci < channels.length; ci++) {
        if (channels[ci].steps.length > maxLen) maxLen = channels[ci].steps.length;
      }
      patterns.set('main', { id: 'main', length: Math.max(1, maxLen), channels });
      patternOrder.push('main');
    }

    let order = patternOrder;
    if (typeof raw.order === 'string' && raw.order.trim()) {
      const parsedOrder = raw.order.trim().split(/[\s,]+/).filter((k) => patterns.has(k));
      if (parsedOrder.length > 0) order = parsedOrder;
    } else if (Array.isArray(raw.order) && raw.order.length > 0) {
      const parsedOrder = raw.order.map(String).filter((k) => patterns.has(k));
      if (parsedOrder.length > 0) order = parsedOrder;
    }

    return {
      id,
      bpm,
      stepsPerBeat,
      swing,
      volume,
      loop,
      autoplay,
      intensityVar,
      tempoVar,
      mutedVar,
      patternVar,
      patterns,
      order,
    };
  }

  function scheduleDrumVoice(ctx, dest, drum, when, gainAmt) {
    try {
      if (drum === 'kick') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(148, when);
        osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
        g.gain.setValueAtTime(Math.max(0.0001, gainAmt), when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.15);
        osc.connect(g);
        g.connect(dest);
        osc.start(when);
        osc.stop(when + 0.16);
        return;
      }
      if (drum === 'snare' || drum === 'clap') {
        const nb = getNoiseBuffer(ctx);
        if (nb) {
          const src = ctx.createBufferSource();
          src.buffer = nb;
          const flt = ctx.createBiquadFilter();
          flt.type = 'bandpass';
          flt.frequency.setValueAtTime(drum === 'clap' ? 1400 : 1850, when);
          flt.Q.setValueAtTime(drum === 'clap' ? 1.8 : 0.9, when);
          const g = ctx.createGain();
          g.gain.setValueAtTime(Math.max(0.0001, gainAmt * 0.72), when);
          g.gain.exponentialRampToValueAtTime(0.0001, when + (drum === 'clap' ? 0.12 : 0.13));
          src.connect(flt);
          flt.connect(g);
          g.connect(dest);
          src.start(when);
          src.stop(when + 0.14);
        }
        if (drum === 'snare') {
          const body = ctx.createOscillator();
          const bg = ctx.createGain();
          body.type = 'triangle';
          body.frequency.setValueAtTime(195, when);
          body.frequency.exponentialRampToValueAtTime(110, when + 0.06);
          bg.gain.setValueAtTime(Math.max(0.0001, gainAmt * 0.45), when);
          bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
          body.connect(bg);
          bg.connect(dest);
          body.start(when);
          body.stop(when + 0.09);
        }
        return;
      }
      if (drum === 'hat' || drum === 'openhat') {
        const nb = getNoiseBuffer(ctx);
        if (!nb) return;
        const src = ctx.createBufferSource();
        src.buffer = nb;
        const flt = ctx.createBiquadFilter();
        flt.type = 'highpass';
        flt.frequency.setValueAtTime(6800, when);
        const g = ctx.createGain();
        const dur = drum === 'openhat' ? 0.16 : 0.045;
        g.gain.setValueAtTime(Math.max(0.0001, gainAmt * 0.48), when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(dest);
        src.start(when);
        src.stop(when + dur + 0.01);
        return;
      }
      if (drum === 'rim') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(640, when);
        osc.frequency.exponentialRampToValueAtTime(320, when + 0.025);
        g.gain.setValueAtTime(Math.max(0.0001, gainAmt * 0.35), when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.032);
        osc.connect(g);
        g.connect(dest);
        osc.start(when);
        osc.stop(when + 0.036);
      }
    } catch (_) {}
  }

  function scheduleToneVoice(ctx, dest, ch, freq, when, durSec, gainAmt) {
    try {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const env = ctx.createGain();

      const isFm = ch.wave === 'fm' || ch.wave === 'bell';
      osc.type = isFm ? 'sine' : ch.wave;
      osc.frequency.setValueAtTime(freq, when);
      if (ch.detune) osc.detune.setValueAtTime(ch.detune, when);

      let modOsc = null;
      if (isFm) {
        modOsc = ctx.createOscillator();
        const modGain = ctx.createGain();
        modOsc.type = 'sine';
        modOsc.frequency.setValueAtTime(freq * (ch.wave === 'bell' ? 2.76 : 2.0), when);
        const modDepth = freq * (ch.wave === 'bell' ? 1.4 : 0.85);
        modGain.gain.setValueAtTime(modDepth, when);
        modGain.gain.exponentialRampToValueAtTime(Math.max(1, modDepth * 0.12), when + durSec);
        modOsc.connect(modGain);
        modGain.connect(osc.frequency);
      }

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(ch.cutoff, when);
      flt.Q.setValueAtTime(ch.wave === 'sawtooth' ? 1.8 : 0.8, when);

      const attack = Math.min(0.014, durSec * 0.2);
      const release = Math.min(0.08, Math.max(0.02, durSec * 0.35));
      const peak = Math.max(0.0002, gainAmt);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(peak, when + attack);
      env.gain.setValueAtTime(peak * 0.72, when + Math.max(attack + 0.005, durSec - release));
      env.gain.exponentialRampToValueAtTime(0.0001, when + durSec + 0.012);

      osc.connect(flt);
      flt.connect(env);
      env.connect(dest);

      if (modOsc) {
        modOsc.start(when);
        modOsc.stop(when + durSec + 0.02);
      }
      osc.start(when);
      osc.stop(when + durSec + 0.02);
    } catch (_) {}
  }

  class TrackerRuntime {
    constructor(engine) {
      this.engine = engine || null;
      this.tracks = new Map();
      this.activeTrack = null;
      this.playing = false;
      this.userMuted = false;
      this.orderIndex = 0;
      this.stepIndex = 0;
      this.overridePattern = null;
      this.nextNoteTime = 0;
      this.headlessAccSec = 0;
      this.notesScheduled = 0;
      this.lastEvents = [];
      this._timerId = null;
      this._audioCtx = null;
      this._masterGain = null;
      this._unlockBound = null;
    }

    _ensureAudioContext() {
      const eng = this.engine;
      const shared = (typeof window !== 'undefined' && window.__astSharedAudioCtx && window.__astSharedAudioCtx.state !== 'closed')
        ? window.__astSharedAudioCtx
        : null;
      let ctx = (eng && eng.audioCtx && eng.audioCtx.state !== 'closed' ? eng.audioCtx : null)
        || (eng && eng.gestureController && eng.gestureController.audioCtx && eng.gestureController.audioCtx.state !== 'closed' ? eng.gestureController.audioCtx : null)
        || shared
        || (this._audioCtx && this._audioCtx.state !== 'closed' ? this._audioCtx : null);
      if (!ctx && typeof window !== 'undefined') {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (typeof Ctor === 'function') {
          try {
            ctx = new Ctor();
            window.__astSharedAudioCtx = ctx;
          } catch (_) {
            ctx = null;
          }
        }
      }
      if (!ctx) return null;
      this._audioCtx = ctx;
      if (!this._masterGain || this._masterGain.context !== ctx) {
        this._masterGain = ctx.createGain();
        this._masterGain.gain.value = 0.85;
        this._masterGain.connect(ctx.destination);
      }
      return ctx;
    }

    _attachGestureUnlock() {
      if (this._unlockBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      this._unlockBound = () => {
        if (!this.activeTrack || !this.playing) return;
        const ctx = this._ensureAudioContext();
        if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().then(() => {
            if (this.playing) this.nextNoteTime = Math.max(this.nextNoteTime, ctx.currentTime + 0.02);
          }).catch(() => {});
        }
      };
      window.addEventListener('pointerdown', this._unlockBound, { capture: true, passive: true });
      window.addEventListener('keydown', this._unlockBound, { capture: true, passive: true });
    }

    _detachGestureUnlock() {
      if (!this._unlockBound || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return;
      window.removeEventListener('pointerdown', this._unlockBound, true);
      window.removeEventListener('keydown', this._unlockBound, true);
      this._unlockBound = null;
    }

    mount(scene) {
      this.stop();
      this.tracks.clear();
      this.activeTrack = null;
      this.overridePattern = null;
      this.notesScheduled = 0;
      this.lastEvents = [];
      if (!scene || !Array.isArray(scene.trackers) || scene.trackers.length === 0) {
        this._detachGestureUnlock();
        return false;
      }
      let first = null;
      for (let i = 0; i < scene.trackers.length; i++) {
        const compiled = normalizeTrackerSpec(scene.trackers[i], i);
        if (!compiled || compiled.order.length === 0) continue;
        this.tracks.set(compiled.id, compiled);
        if (!first) first = compiled;
      }
      this.activeTrack = first;
      this.orderIndex = 0;
      this.stepIndex = 0;
      this.headlessAccSec = 0;
      if (first && first.autoplay) {
        this.play(first.id);
      }
      return Boolean(first);
    }

    hasActive() {
      return Boolean(this.activeTrack);
    }

    isMuted() {
      if (this.userMuted) return true;
      const eng = this.engine;
      if (eng && (eng.soundEnabled === false || eng.muted === true || eng.volume === 0)) return true;
      const t = this.activeTrack;
      if (t && t.mutedVar && eng && eng.vars && Object.prototype.hasOwnProperty.call(eng.vars, t.mutedVar)) {
        const mv = eng.vars[t.mutedVar];
        // Support both positive flags (sfx_on=0 / music_on=0 means muted) and mute flags (muted=1 means muted)
        if (/^(?:mute|muted|is_muted|music_muted)/i.test(t.mutedVar)) {
          return Boolean(Number(mv));
        }
        return !Number(mv);
      }
      return false;
    }

    getEffectiveBpm() {
      const t = this.activeTrack;
      if (!t) return 120;
      let bpm = t.bpm;
      const eng = this.engine;
      if (t.tempoVar && eng && eng.vars && Object.prototype.hasOwnProperty.call(eng.vars, t.tempoVar)) {
        const tv = Number(eng.vars[t.tempoVar]);
        if (Number.isFinite(tv)) {
          // Values <= 4 are treated as tempo multipliers (e.g. 1.25x); values >= 40 as direct BPM
          bpm = tv >= 40 ? tv : (tv > 0 ? t.bpm * tv : t.bpm);
        }
      }
      return clamp(bpm, 40, 260);
    }

    getEffectiveIntensity() {
      const t = this.activeTrack;
      if (!t) return 0;
      const eng = this.engine;
      if (t.intensityVar && eng && eng.vars && Object.prototype.hasOwnProperty.call(eng.vars, t.intensityVar)) {
        const iv = Number(eng.vars[t.intensityVar]);
        if (Number.isFinite(iv)) return iv;
      }
      return 0;
    }

    _getCurrentPattern() {
      const t = this.activeTrack;
      if (!t) return null;
      const eng = this.engine;
      if (t.patternVar && eng && eng.vars && eng.vars[t.patternVar]) {
        const pv = String(eng.vars[t.patternVar]);
        if (t.patterns.has(pv)) return t.patterns.get(pv);
      }
      if (this.overridePattern && t.patterns.has(this.overridePattern)) {
        return t.patterns.get(this.overridePattern);
      }
      const pid = t.order[this.orderIndex % t.order.length];
      return t.patterns.get(pid) || null;
    }

    _triggerCurrentStep(whenSec, stepDurSec, ctx) {
      const t = this.activeTrack;
      const pat = this._getCurrentPattern();
      if (!t || !pat) return 0;
      const muted = this.isMuted();
      if (muted) return 0;
      const intensity = this.getEffectiveIntensity();
      let fired = 0;

      for (let ci = 0; ci < pat.channels.length; ci++) {
        const ch = pat.channels[ci];
        if (intensity < ch.minIntensity) continue;
        if (!ch.steps.length) continue;
        const idx = this.stepIndex % ch.steps.length;
        const ev = ch.steps[idx];
        if (!ev || ev.kind === 0 || ev.kind === 2) continue;

        // Count consecutive sustain ties (`-`) for melodic note duration
        let sustainSteps = 1;
        if (ev.kind === 1) {
          for (let k = 1; k < 16 && (idx + k) < ch.steps.length; k++) {
            if (ch.steps[idx + k].kind === 2) sustainSteps++;
            else break;
          }
        }
        const durSec = Math.max(0.03, stepDurSec * sustainSteps * ch.gate);
        const gainAmt = clamp(t.volume * ch.vol * ev.vel, 0.005, 0.75);

        this.notesScheduled++;
        fired++;
        if (this.lastEvents.length >= 32) this.lastEvents.shift();
        this.lastEvents.push({
          step: this.stepIndex,
          pattern: pat.id,
          channel: ch.id,
          freq: ev.freq,
          drum: ev.drum,
          durSec,
          muted,
        });

        if (!muted && ctx && this._masterGain && ctx.state === 'running') {
          if (ev.kind === 3 && ev.drum) {
            scheduleDrumVoice(ctx, this._masterGain, ev.drum, whenSec, gainAmt);
          } else if (ev.kind === 1 && ev.freq > 0) {
            scheduleToneVoice(ctx, this._masterGain, ch, ev.freq, whenSec, durSec, gainAmt);
          }
        }
      }
      return fired;
    }

    _advanceStepCursor() {
      const t = this.activeTrack;
      const pat = this._getCurrentPattern();
      if (!t || !pat) return;
      this.stepIndex++;
      if (this.stepIndex >= pat.length) {
        this.stepIndex = 0;
        if (this.overridePattern) {
          this.overridePattern = null;
        } else {
          this.orderIndex++;
          if (this.orderIndex >= t.order.length) {
            if (t.loop) {
              this.orderIndex = 0;
            } else {
              this.pause();
            }
          }
        }
      }
    }

    scheduleLookahead() {
      if (!this.playing || !this.activeTrack) return 0;
      const ctx = this._ensureAudioContext();
      if (!ctx || ctx.state !== 'running') return 0;
      const now = ctx.currentTime;
      if (this.nextNoteTime < now - 0.15) {
        this.nextNoteTime = now + 0.015;
      }
      let firedTotal = 0;
      let guard = 0;
      while (this.playing && this.nextNoteTime < now + LOOKAHEAD_SEC && guard < 16) {
        guard++;
        const bpm = this.getEffectiveBpm();
        const baseStepSec = 60 / (bpm * this.activeTrack.stepsPerBeat);
        const swingOffset = (this.stepIndex % 2 === 1) ? (baseStepSec * this.activeTrack.swing) : 0;
        firedTotal += this._triggerCurrentStep(this.nextNoteTime + swingOffset, baseStepSec, ctx);
        this.nextNoteTime += baseStepSec;
        this._advanceStepCursor();
      }
      return firedTotal;
    }

    /** Deterministic step advance for headless simulation / tests (no AudioContext required). */
    step(dtSec) {
      if (!this.playing || !this.activeTrack) return 0;
      if (this._audioCtx && this._audioCtx.state === 'running') {
        return this.scheduleLookahead();
      }
      const clampedDt = clamp(dtSec, 0, 0.25);
      this.headlessAccSec += clampedDt;
      let firedTotal = 0;
      let guard = 0;
      while (this.playing && guard < 16) {
        const bpm = this.getEffectiveBpm();
        const stepSec = 60 / (bpm * this.activeTrack.stepsPerBeat);
        if (this.headlessAccSec + 1e-9 < stepSec) break;
        this.headlessAccSec -= stepSec;
        firedTotal += this._triggerCurrentStep(0, stepSec, null);
        this._advanceStepCursor();
        guard++;
      }
      return firedTotal;
    }

    play(trackId) {
      if (trackId && this.tracks.has(String(trackId))) {
        const next = this.tracks.get(String(trackId));
        if (next !== this.activeTrack) {
          this.activeTrack = next;
          this.orderIndex = 0;
          this.stepIndex = 0;
          this.headlessAccSec = 0;
        }
      }
      if (!this.activeTrack) return false;
      this.playing = true;
      const ctx = this._ensureAudioContext();
      if (ctx) {
        this.nextNoteTime = ctx.currentTime + 0.02;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().then(() => {
            if (this.playing) {
              this.nextNoteTime = ctx.currentTime + 0.02;
              this.scheduleLookahead();
            }
          }).catch(() => {});
        } else if (ctx.state === 'running') {
          this.scheduleLookahead();
        }
      }
      this._attachGestureUnlock();
      if (this._timerId === null && typeof setInterval === 'function' && typeof window !== 'undefined') {
        this._timerId = setInterval(() => this.scheduleLookahead(), SCHEDULE_MS);
      }
      return true;
    }

    pause() {
      this.playing = false;
      if (this._timerId !== null && typeof clearInterval === 'function') {
        clearInterval(this._timerId);
        this._timerId = null;
      }
      return true;
    }

    stop() {
      this.pause();
      this.orderIndex = 0;
      this.stepIndex = 0;
      this.headlessAccSec = 0;
      this.overridePattern = null;
      return true;
    }

    toggle(trackId) {
      return this.playing ? !this.pause() : this.play(trackId);
    }

    setPattern(patternId) {
      if (!this.activeTrack) return false;
      const pid = String(patternId || '');
      if (!this.activeTrack.patterns.has(pid)) return false;
      this.overridePattern = pid;
      this.stepIndex = 0;
      return true;
    }

    setMuted(muted) {
      this.userMuted = Boolean(muted);
      return this.userMuted;
    }

    reset() {
      const wasPlaying = this.playing || Boolean(this.activeTrack && this.activeTrack.autoplay);
      this.stop();
      if (wasPlaying) this.play();
      return true;
    }

    getStats() {
      const pat = this._getCurrentPattern();
      const intensity = this.getEffectiveIntensity();
      let activeChannels = 0;
      if (pat) {
        for (let i = 0; i < pat.channels.length; i++) {
          if (intensity >= pat.channels[i].minIntensity) activeChannels++;
        }
      }
      return {
        mounted: Boolean(this.activeTrack),
        playing: this.playing,
        trackId: this.activeTrack ? this.activeTrack.id : null,
        patternId: pat ? pat.id : null,
        stepIndex: this.stepIndex,
        bpm: this.getEffectiveBpm(),
        intensity,
        muted: this.isMuted(),
        activeChannels,
        notesScheduled: this.notesScheduled,
      };
    }
  }

  let _gesturesRegistered = false;
  function registerWithGestures() {
    if (_gesturesRegistered) return true;
    const Sub = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!Sub || typeof Sub.registerAction !== 'function') return false;

    const resolveHostAndGesture = (ctxThis, arg0, arg1, arg2) => {
      // site-gestures-actions invokes customHandler.call(subsystem, g, scene, subsystem, el, attrVal),
      // while direct unit tests may call handler(host, g). Support both cleanly.
      const host = (ctxThis && ctxThis.engine)
        ? ctxThis
        : ((arg2 && arg2.engine) ? arg2 : ((arg0 && arg0.engine) ? arg0 : null));
      const g = (arg0 && arg0.engine) ? (arg1 || {}) : (arg0 || {});
      return { tr: (host && host.engine && host.engine.audioTracker) || null, g };
    };

    Sub.registerAction('tracker-play', function (arg0, arg1, arg2) {
      const { tr, g } = resolveHostAndGesture(this, arg0, arg1, arg2);
      return tr ? tr.play(g && (g.track || g.id)) : false;
    });
    Sub.registerAction('tracker-pause', function (arg0, arg1, arg2) {
      const { tr } = resolveHostAndGesture(this, arg0, arg1, arg2);
      return tr ? tr.pause() : false;
    });
    Sub.registerAction('tracker-toggle', function (arg0, arg1, arg2) {
      const { tr, g } = resolveHostAndGesture(this, arg0, arg1, arg2);
      return tr ? (tr.toggle(g && (g.track || g.id)), true) : false;
    });
    Sub.registerAction('tracker-pattern', function (arg0, arg1, arg2) {
      const { tr, g } = resolveHostAndGesture(this, arg0, arg1, arg2);
      return tr && g && g.pattern ? tr.setPattern(g.pattern) : false;
    });
    Sub.registerAction('tracker-mute', function (arg0, arg1, arg2) {
      const { tr, g } = resolveHostAndGesture(this, arg0, arg1, arg2);
      if (!tr) return false;
      const next = (g && g.val !== undefined) ? Boolean(Number(g.val)) : !tr.userMuted;
      tr.setMuted(next);
      return true;
    });

    _gesturesRegistered = true;
    return true;
  }

  const api = {
    version: '1.0.0',
    noteToFreq,
    parsePatternSteps,
    normalizeTrackerSpec,
    TrackerRuntime,
    registerWithGestures,
  };

  global.ASTAudioTracker = api;
  if (typeof window !== 'undefined') window.ASTAudioTracker = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
