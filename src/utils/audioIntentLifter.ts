// src/utils/audioIntentLifter.ts
/**
 * Browser-Native Audio Intent Lifter (MP3 / WAV / SWF PCM & ADPCM -> Compact Web Audio Primitives)
 *
 * Strictly lazy-loaded on demand (0 KB added to initial SPA boot shell).
 * Analyzes decoded PCM audio using zero-dependency DSP (RMS ADSR envelope,
 * normalized autocorrelation f0 pitch tracking, zero-crossing spectral centroid,
 * and harmonic/noise ratio) to strip bloated sound effects & simple melodies
 * into ~120–1,500 byte declarative Lumina Web Audio specs ("patch:..." / "melody:...").
 *
 * Complex polyphonic music or natural voice recordings honestly fall back to
 * `kind: 'raw-fallback'` so acoustic fidelity is never misrepresented.
 */

export type LiftedAudioKind = 'sfx' | 'melody' | 'raw-fallback';

export interface LiftedAudioNote {
  freq: number;
  durSec: number;
}

export interface AudioLiftResult {
  kind: LiftedAudioKind;
  /** Compact playable spec for ASTAudioSynth ("patch:..." or "melody:..."), empty on raw-fallback */
  spec: string;
  confidence: number;
  reason: string;
  durationSec: number;
  sampleRate: number;
  noiseRatio: number;
  tonality: number;
  f0: number;
  f1: number;
  wave: 'sine' | 'triangle' | 'sawtooth' | 'square';
  notes?: LiftedAudioNote[];
  /** 48 normalized peak bars (0..1) for pure-SVG waveform capsule visualization */
  peaks: number[];
  originalBytes?: number;
  liftedBytes: number;
  savingsPct: number;
}

export interface AudioLiftOptions {
  originalBytes?: number;
  /** Allow slightly longer clips for melody extraction (default 14s) */
  maxMelodySec?: number;
  /** Max duration for single SFX patch (default 2.4s) */
  maxSfxSec?: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/**
 * Computes normalized autocorrelation pitch (f0 in Hz) and tonality (periodicity 0..1)
 * for a single frame of mono PCM samples.
 */
function analyzeFramePitch(
  samples: Float32Array,
  offset: number,
  frameLen: number,
  sampleRate: number
): { f0: number; tonality: number; zcrHz: number; rms: number; crest: number } {
  const end = Math.min(samples.length, offset + frameLen);
  const n = end - offset;
  if (n < 32) {
    return { f0: 0, tonality: 0, zcrHz: 0, rms: 0, crest: 1 };
  }

  let sumSq = 0;
  let peak = 0;
  let crossings = 0;
  let mean = 0;
  for (let i = 0; i < n; i++) {
    mean += samples[offset + i];
  }
  mean /= n;

  let prev = samples[offset] - mean;
  for (let i = 0; i < n; i++) {
    const v = samples[offset + i] - mean;
    const av = Math.abs(v);
    if (av > peak) peak = av;
    sumSq += v * v;
    if (i > 0 && ((prev >= 0 && v < 0) || (prev < 0 && v >= 0))) {
      crossings++;
    }
    prev = v;
  }

  const rms = Math.sqrt(sumSq / n);
  const crest = rms > 1e-6 ? peak / rms : 1;
  const zcrHz = (crossings * sampleRate) / (2 * n);

  if (rms < 0.008) {
    return { f0: 0, tonality: 0, zcrHz, rms, crest };
  }

  // Lag search covers ~70 Hz to ~3600 Hz
  const minLag = Math.max(4, Math.floor(sampleRate / 3600));
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / 70));
  if (maxLag <= minLag) {
    return { f0: 0, tonality: 0, zcrHz, rms, crest };
  }

  // Normalized autocorrelation R(lag) = sum(x[i]*x[i+lag]) / sqrt(e1 * e2)
  const lagCount = maxLag - minLag + 1;
  const corrs = new Float32Array(lagCount);
  // Subsample stride for very high sample rates to stay fast
  const stride = sampleRate > 32000 ? 2 : 1;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let num = 0;
    let e1 = 0;
    let e2 = 0;
    const lim = n - lag;
    for (let i = 0; i < lim; i += stride) {
      const a = samples[offset + i] - mean;
      const b = samples[offset + i + lag] - mean;
      num += a * b;
      e1 += a * a;
      e2 += b * b;
    }
    const denom = Math.sqrt(e1 * e2);
    corrs[lag - minLag] = denom > 1e-9 ? num / denom : 0;
  }

  // Skip the zero-lag main lobe (where R(lag) is still descending from R(0) = 1.0)
  // so low frequencies never confuse small lags with a true periodicity peak.
  let searchStart = 1;
  while (searchStart < lagCount - 1 && (corrs[searchStart] > 0 && corrs[searchStart] <= corrs[searchStart - 1])) {
    searchStart++;
  }
  while (searchStart < lagCount - 1 && corrs[searchStart] <= corrs[searchStart - 1]) {
    searchStart++;
  }

  let globalMaxCorr = 0;
  let globalBestIdx = -1;
  for (let idx = searchStart; idx < lagCount; idx++) {
    if (corrs[idx] > globalMaxCorr) {
      globalMaxCorr = corrs[idx];
      globalBestIdx = idx;
    }
  }

  // First-strong-peak selection (McLeod/YIN rule): choose the shortest lag local maximum
  // after the zero-lag lobe within 86% of the global autocorrelation peak.
  let bestIdx = globalBestIdx;
  let bestCorr = globalMaxCorr;
  if (globalMaxCorr >= 0.35) {
    const peakFloor = globalMaxCorr * 0.86;
    for (let idx = Math.max(1, searchStart); idx < lagCount - 1; idx++) {
      const c = corrs[idx];
      if (c >= peakFloor && c >= corrs[idx - 1] && c >= corrs[idx + 1]) {
        bestIdx = idx;
        bestCorr = c;
        break;
      }
    }
  }

  // Parabolic interpolation around bestIdx for sub-sample frequency accuracy
  let refinedLag = bestIdx >= 0 ? minLag + bestIdx : -1;
  if (bestIdx > 0 && bestIdx < lagCount - 1) {
    const y0 = corrs[bestIdx - 1];
    const y1 = corrs[bestIdx];
    const y2 = corrs[bestIdx + 1];
    const denom = 2 * (y0 - 2 * y1 + y2);
    if (Math.abs(denom) > 1e-9) {
      const delta = clamp((y0 - y2) / denom, -0.5, 0.5);
      refinedLag += delta;
    }
  }

  const f0 = refinedLag > 0 && bestCorr >= 0.35 ? sampleRate / refinedLag : 0;
  return {
    f0,
    tonality: clamp(bestCorr, 0, 1),
    zcrHz,
    rms,
    crest,
  };
}

function guessWaveform(crest: number, zcrToF0Ratio: number): 'sine' | 'triangle' | 'sawtooth' | 'square' {
  // Square wave crest factor ~1.0-1.18; sine ~1.414; triangle ~1.73; sawtooth ~1.73 with higher harmonics
  if (crest < 1.24) return 'square';
  if (zcrToF0Ratio > 1.85) return 'sawtooth';
  if (crest > 1.56) return 'triangle';
  return 'sine';
}

function extractWaveformPeaks(samples: Float32Array, start: number, end: number, bars = 48): number[] {
  const len = Math.max(1, end - start);
  const out: number[] = [];
  let maxVal = 1e-4;
  for (let b = 0; b < bars; b++) {
    const i0 = start + Math.floor((b * len) / bars);
    const i1 = Math.max(i0 + 1, start + Math.floor(((b + 1) * len) / bars));
    let p = 0;
    for (let i = i0; i < i1 && i < samples.length; i++) {
      const av = Math.abs(samples[i]);
      if (av > p) p = av;
    }
    if (p > maxVal) maxVal = p;
    out.push(p);
  }
  return out.map((v) => round2(v / maxVal));
}

/**
 * Core deterministic PCM -> Browser-Native Web Audio Primitive lifter.
 * Runs identically in browser and Node.js with 0 external dependencies.
 */
export function liftPcmToAudioPrimitive(
  samples: Float32Array,
  sampleRate: number,
  opts: AudioLiftOptions = {}
): AudioLiftResult {
  const sr = Math.max(4000, Math.min(96000, Math.round(sampleRate || 22050)));
  const maxSfxSec = opts.maxSfxSec ?? 2.4;
  const maxMelodySec = opts.maxMelodySec ?? 14.0;
  const originalBytes = opts.originalBytes ?? samples.length * 2;

  if (!samples || samples.length < 32) {
    return {
      kind: 'raw-fallback',
      spec: '',
      confidence: 0,
      reason: 'Audio buffer is too short or silent to analyze.',
      durationSec: 0,
      sampleRate: sr,
      noiseRatio: 0,
      tonality: 0,
      f0: 0,
      f1: 0,
      wave: 'sine',
      peaks: new Array(48).fill(0),
      originalBytes,
      liftedBytes: 0,
      savingsPct: 0,
    };
  }

  // 1. Find global peak and trim leading/trailing silence
  let globalPeak = 0;
  for (let i = 0; i < samples.length; i++) {
    const av = Math.abs(samples[i]);
    if (av > globalPeak) globalPeak = av;
  }
  if (globalPeak < 1e-4) {
    return {
      kind: 'raw-fallback',
      spec: '',
      confidence: 0,
      reason: 'Audio contains only silence.',
      durationSec: samples.length / sr,
      sampleRate: sr,
      noiseRatio: 0,
      tonality: 0,
      f0: 0,
      f1: 0,
      wave: 'sine',
      peaks: new Array(48).fill(0),
      originalBytes,
      liftedBytes: 0,
      savingsPct: 0,
    };
  }

  const trimThresh = globalPeak * 0.025;
  let activeStart = 0;
  while (activeStart < samples.length - 1 && Math.abs(samples[activeStart]) < trimThresh) {
    activeStart++;
  }
  let activeEnd = samples.length - 1;
  while (activeEnd > activeStart && Math.abs(samples[activeEnd]) < trimThresh) {
    activeEnd--;
  }
  activeEnd = Math.min(samples.length, activeEnd + 1);

  const activeLen = Math.max(32, activeEnd - activeStart);
  const durationSec = activeLen / sr;
  const peaks = extractWaveformPeaks(samples, activeStart, activeEnd, 48);

  if (durationSec > maxMelodySec) {
    return {
      kind: 'raw-fallback',
      spec: '',
      confidence: 0.15,
      reason: `Clip duration (${round1(durationSec)}s) exceeds ${maxMelodySec}s lightweight lift window; keep streamed/buffered playback.`,
      durationSec: round2(durationSec),
      sampleRate: sr,
      noiseRatio: 0.5,
      tonality: 0.3,
      f0: 0,
      f1: 0,
      wave: 'sine',
      peaks,
      originalBytes,
      liftedBytes: 0,
      savingsPct: 0,
    };
  }

  // 2. Frame-by-frame pitch, RMS, tonality, ZCR analysis (25ms window, 15ms hop)
  const frameLen = Math.min(activeLen, Math.max(256, Math.round(sr * 0.025)));
  const hopLen = Math.max(128, Math.round(sr * 0.015));
  const frames: Array<{ t: number; f0: number; tonality: number; zcrHz: number; rms: number; crest: number }> = [];

  for (let pos = activeStart; pos + 32 <= activeEnd; pos += hopLen) {
    const f = analyzeFramePitch(samples, pos, Math.min(frameLen, activeEnd - pos), sr);
    frames.push({
      t: (pos - activeStart) / sr,
      ...f,
    });
    if (frames.length >= 1000) break;
  }

  // Aggregate active-frame stats
  let maxRms = 1e-6;
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].rms > maxRms) maxRms = frames[i].rms;
  }

  let tonalitySum = 0;
  let zcrSum = 0;
  let crestSum = 0;
  let zcrRatioSum = 0;
  let tonalCount = 0;
  let activeFrameCount = 0;
  const pitchedFrames: Array<{ t: number; f0: number; rms: number }> = [];

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (f.rms < maxRms * 0.12) continue;
    activeFrameCount++;
    tonalitySum += f.tonality;
    zcrSum += f.zcrHz;
    crestSum += f.crest;
    if (f.f0 > 0 && f.tonality >= 0.45) {
      pitchedFrames.push({ t: f.t, f0: f.f0, rms: f.rms });
      zcrRatioSum += f.zcrHz / Math.max(40, f.f0);
      tonalCount++;
    }
  }

  const meanTonality = activeFrameCount > 0 ? tonalitySum / activeFrameCount : 0;
  const meanZcr = activeFrameCount > 0 ? zcrSum / activeFrameCount : 1200;
  const meanCrest = activeFrameCount > 0 ? crestSum / activeFrameCount : 1.41;
  const meanZcrRatio = tonalCount > 0 ? zcrRatioSum / tonalCount : 1.0;
  const wave = guessWaveform(meanCrest, meanZcrRatio);

  // Measure pitch-step segmentation to distinguish multi-note melody from single SFX sweep
  const noteSegments: LiftedAudioNote[] = [];
  const hopSec = hopLen / sr;
  let curFreqSum = 0;
  let curCount = 0;
  let curDur = 0;
  let curIsRest = false;

  const flushSeg = () => {
    if (curDur < 0.035) return;
    if (curIsRest) {
      if (noteSegments.length > 0 && noteSegments[noteSegments.length - 1].freq === 0) {
        noteSegments[noteSegments.length - 1].durSec += curDur;
      } else if (noteSegments.length > 0) {
        noteSegments.push({ freq: 0, durSec: curDur });
      }
    } else if (curCount > 0) {
      const avgF = curFreqSum / curCount;
      // Quantize gently to nearest 0.5 Hz for clean representation
      const qF = round1(avgF);
      if (noteSegments.length > 0 && noteSegments[noteSegments.length - 1].freq > 0) {
        const prev = noteSegments[noteSegments.length - 1];
        const semiDiff = Math.abs(12 * Math.log2(qF / prev.freq));
        if (semiDiff < 0.65) {
          prev.durSec += curDur;
          return;
        }
      }
      noteSegments.push({ freq: qF, durSec: curDur });
    }
  };

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const isSilent = f.rms < maxRms * 0.14 || f.f0 <= 0 || f.tonality < 0.48;
    if (isSilent) {
      if (!curIsRest) {
        flushSeg();
        curIsRest = true;
        curFreqSum = 0;
        curCount = 0;
        curDur = hopSec;
      } else {
        curDur += hopSec;
      }
    } else {
      const curAvg = curCount > 0 ? curFreqSum / curCount : f.f0;
      const semiDiff = Math.abs(12 * Math.log2(f.f0 / curAvg));
      if (curIsRest || (curCount > 0 && semiDiff >= 0.85)) {
        flushSeg();
        curIsRest = false;
        curFreqSum = f.f0;
        curCount = 1;
        curDur = hopSec;
      } else {
        curFreqSum += f.f0;
        curCount++;
        curDur += hopSec;
      }
    }
  }
  flushSeg();
  // Trim trailing rest
  while (noteSegments.length > 0 && noteSegments[noteSegments.length - 1].freq === 0) {
    noteSegments.pop();
  }

  const tonalNoteCount = noteSegments.filter((n) => n.freq > 0).length;

  // Check for continuous monotonic glide (chirp / laser sweep) vs discrete stepped melody.
  // A true glide changes pitch across most consecutive frames, whereas an ascending/descending
  // melody holds steady note plateaus and only jumps at note boundaries.
  let isMonotonicGlide = false;
  if (pitchedFrames.length >= 4) {
    const firstF = pitchedFrames[0].f0;
    const lastF = pitchedFrames[pitchedFrames.length - 1].f0;
    const totalRatio = Math.abs(Math.log2(lastF / firstF));
    if (totalRatio > 0.25) {
      const dir = lastF > firstF ? 1 : -1;
      let alignedSteps = 0;
      let totalSteps = 0;
      for (let i = 1; i < pitchedFrames.length; i++) {
        const diff = pitchedFrames[i].f0 - pitchedFrames[i - 1].f0;
        if (Math.abs(diff) > 1.5) {
          totalSteps++;
          if (diff * dir > 0) alignedSteps++;
        }
      }
      const stepDensity = totalSteps / Math.max(1, pitchedFrames.length - 1);
      if (totalSteps >= 3 && stepDensity >= 0.45 && alignedSteps / totalSteps >= 0.72) {
        isMonotonicGlide = true;
      }
    }
  }

  // 3. Decision: Melody Sequence (2+ discrete pitched notes, strong tonality, not a continuous glide)
  const tonalFrameRatio = activeFrameCount > 0 ? tonalCount / activeFrameCount : 0;
  if (
    !isMonotonicGlide &&
    tonalNoteCount >= 2 &&
    tonalNoteCount <= 96 &&
    meanTonality >= 0.56 &&
    tonalFrameRatio >= 0.55 &&
    durationSec >= 0.32
  ) {
    const bpm = 120;
    const beatSec = 60 / bpm;
    const noteTokens = noteSegments.map((seg) => {
      const beats = round2(clamp(seg.durSec / beatSec, 0.08, 8));
      return seg.freq > 0 ? `${round1(seg.freq)}:${beats}` : `_:${beats}`;
    });
    const spec = `melody:wave=${wave};bpm=${bpm};vol=0.22;notes=${noteTokens.join(',')}`;
    const liftedBytes = spec.length;
    const savingsPct = originalBytes > 0 ? round1((1 - liftedBytes / originalBytes) * 100) : 0;
    const fStart = noteSegments.find((n) => n.freq > 0)?.freq ?? 440;
    const fEnd = [...noteSegments].reverse().find((n) => n.freq > 0)?.freq ?? fStart;

    return {
      kind: 'melody',
      spec,
      confidence: round2(clamp(meanTonality * 0.7 + tonalFrameRatio * 0.3, 0.55, 0.99)),
      reason: `Lifted ${tonalNoteCount}-note ${wave} melody (${round2(durationSec)}s) into compact native Web Audio sequence.`,
      durationSec: round2(durationSec),
      sampleRate: sr,
      noiseRatio: round2(clamp(1 - meanTonality, 0, 1)),
      tonality: round2(meanTonality),
      f0: round1(fStart),
      f1: round1(fEnd),
      wave,
      notes: noteSegments.map((n) => ({ freq: n.freq, durSec: round3(n.durSec) })),
      peaks,
      originalBytes,
      liftedBytes,
      savingsPct,
    };
  }

  // 4. Reject long low-tonality / erratic complex audio (speech, polyphonic tracks) honestly
  if (durationSec > maxSfxSec) {
    return {
      kind: 'raw-fallback',
      spec: '',
      confidence: round2(meanTonality * 0.5),
      reason: `Complex or speech-like audio (${round1(durationSec)}s, tonality ${Math.round(meanTonality * 100)}%) — keeping original AudioBuffer playback for fidelity.`,
      durationSec: round2(durationSec),
      sampleRate: sr,
      noiseRatio: round2(clamp(1 - meanTonality, 0, 1)),
      tonality: round2(meanTonality),
      f0: pitchedFrames[0]?.f0 ? round1(pitchedFrames[0].f0) : 0,
      f1: pitchedFrames[pitchedFrames.length - 1]?.f0 ? round1(pitchedFrames[pitchedFrames.length - 1].f0) : 0,
      wave,
      peaks,
      originalBytes,
      liftedBytes: 0,
      savingsPct: 0,
    };
  }

  // 5. Lift Short Sound Effect / Foley / Chime / Sweep / Percussion into compact "patch:..."
  // Compute ADSR from frame RMS envelope
  let peakIdx = 0;
  for (let i = 1; i < frames.length; i++) {
    if (frames[i].rms > frames[peakIdx].rms) peakIdx = i;
  }
  const aSec = round3(clamp(Math.max(0.004, frames[peakIdx]?.t ?? 0.008), 0.004, Math.min(0.4, durationSec * 0.45)));

  // Find sustain level (average RMS in middle third after peak)
  const midStart = Math.min(frames.length - 1, peakIdx + Math.max(1, Math.floor((frames.length - peakIdx) * 0.25)));
  const midEnd = Math.min(frames.length, peakIdx + Math.max(2, Math.floor((frames.length - peakIdx) * 0.65)));
  let midRmsSum = 0;
  let midCnt = 0;
  for (let i = midStart; i < midEnd; i++) {
    midRmsSum += frames[i].rms;
    midCnt++;
  }
  const sustainRatio = round2(clamp(midCnt > 0 ? (midRmsSum / midCnt) / maxRms : 0.4, 0.05, 0.95));
  const dSec = round3(clamp(Math.max(0.02, (frames[midStart]?.t ?? aSec + 0.04) - aSec), 0.015, Math.max(0.03, durationSec * 0.5)));
  const rSec = round3(clamp(Math.max(0.03, durationSec - (frames[midEnd - 1]?.t ?? durationSec * 0.7)), 0.02, Math.max(0.04, durationSec * 0.6)));

  const noiseRatio = round2(
    meanTonality >= 0.78
      ? clamp((1 - meanTonality) * 0.5, 0, 0.15)
      : clamp(1 - meanTonality * 1.05, 0.05, 1.0)
  );

  // Extract pitch sweep f0 -> f1
  let f0 = 440;
  let f1 = 440;
  if (pitchedFrames.length >= 2) {
    const q1 = Math.max(1, Math.floor(pitchedFrames.length * 0.25));
    const q3 = Math.max(q1, Math.floor(pitchedFrames.length * 0.75));
    let s0 = 0;
    for (let i = 0; i < q1; i++) s0 += pitchedFrames[i].f0;
    let s1 = 0;
    for (let i = q3; i < pitchedFrames.length; i++) s1 += pitchedFrames[i].f0;
    f0 = round1(clamp(s0 / q1, 45, 9000));
    f1 = round1(clamp(s1 / Math.max(1, pitchedFrames.length - q3), 45, 9000));
  } else if (pitchedFrames.length === 1) {
    f0 = round1(clamp(pitchedFrames[0].f0, 45, 9000));
    f1 = f0;
  } else {
    // Pure percussive/noise sound: derive pitch center from ZCR
    f0 = round1(clamp(meanZcr * 0.5, 90, 4500));
    f1 = round1(clamp(f0 * 0.65, 55, 3500));
  }

  const filterType = noiseRatio > 0.55 ? (meanZcr > 2600 ? 'highpass' : 'bandpass') : 'lowpass';
  const fc = Math.round(clamp(noiseRatio > 0.45 ? meanZcr : Math.max(f0, f1) * 2.2, 180, 9500));
  const qVal = noiseRatio > 0.55 ? 1.8 : 1.0;

  // Detect optional whistle/siren vibrato if pitch oscillates cleanly around mean
  let vibStr = '';
  if (pitchedFrames.length >= 8 && !isMonotonicGlide && meanTonality > 0.6) {
    let meanF = 0;
    for (let i = 0; i < pitchedFrames.length; i++) meanF += pitchedFrames[i].f0;
    meanF /= pitchedFrames.length;
    let signFlips = 0;
    let maxDev = 0;
    let prevSign = 0;
    for (let i = 0; i < pitchedFrames.length; i++) {
      const dev = pitchedFrames[i].f0 - meanF;
      if (Math.abs(dev) > maxDev) maxDev = Math.abs(dev);
      const sgn = dev > 4 ? 1 : dev < -4 ? -1 : 0;
      if (sgn !== 0 && prevSign !== 0 && sgn !== prevSign) signFlips++;
      if (sgn !== 0) prevSign = sgn;
    }
    const vibHz = signFlips / Math.max(0.1, 2 * durationSec);
    if (vibHz >= 4 && vibHz <= 32 && maxDev >= 12 && maxDev <= 450) {
      vibStr = `;vib=${round1(vibHz)};vibd=${Math.round(maxDev)}`;
    }
  }

  const spec =
    `patch:wave=${wave};f0=${f0};f1=${f1};dur=${round3(durationSec)}` +
    `;a=${aSec};d=${dSec};s=${sustainRatio};r=${rSec}` +
    `;noise=${noiseRatio};filter=${filterType};fc=${fc};q=${qVal};vol=0.26${vibStr}`;
  const liftedBytes = spec.length;
  const savingsPct = originalBytes > 0 ? round1((1 - liftedBytes / originalBytes) * 100) : 0;
  const conf = round2(clamp(noiseRatio > 0.75 ? 0.84 : (0.52 + meanTonality * 0.45), 0.52, 0.98));

  return {
    kind: 'sfx',
    spec,
    confidence: conf,
    reason:
      noiseRatio > 0.65
        ? `Lifted percussive/noise SFX (${round2(durationSec)}s, ${Math.round(noiseRatio * 100)}% noise, fc=${fc} Hz) into ${liftedBytes} B Web Audio patch.`
        : `Lifted tonal SFX (${round2(durationSec)}s, ${wave} ${f0}→${f1} Hz) into ${liftedBytes} B Web Audio patch.`,
    durationSec: round2(durationSec),
    sampleRate: sr,
    noiseRatio,
    tonality: round2(meanTonality),
    f0,
    f1,
    wave,
    peaks,
    originalBytes,
    liftedBytes,
    savingsPct,
  };
}

/**
 * Pure-JS RIFF WAV PCM decoder (8-bit unsigned & 16-bit signed LE) so WAV files
 * work even in headless Node.js environments without Web Audio API.
 */
export function decodeWavPcmFallback(buffer: ArrayBuffer): { samples: Float32Array; sampleRate: number } | null {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 44) return null;
  if (
    bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46 || // RIFF
    bytes[8] !== 0x57 || bytes[9] !== 0x41 || bytes[10] !== 0x56 || bytes[11] !== 0x45 // WAVE
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 22050;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataLen = 0;

  while (pos + 8 <= bytes.length) {
    const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
    const sz = view.getUint32(pos + 4, true);
    if (id === 'fmt ' && pos + 24 <= bytes.length) {
      audioFormat = view.getUint16(pos + 8, true);
      numChannels = Math.max(1, view.getUint16(pos + 10, true));
      sampleRate = view.getUint32(pos + 12, true);
      bitsPerSample = view.getUint16(pos + 22, true);
    } else if (id === 'data') {
      dataStart = pos + 8;
      dataLen = Math.min(sz, bytes.length - dataStart);
      break;
    }
    pos += 8 + sz + (sz & 1);
  }

  if (audioFormat !== 1 || dataStart < 0 || dataLen <= 0) return null;
  const bytesPerSample = bitsPerSample === 8 ? 1 : 2;
  const frameStride = bytesPerSample * numChannels;
  const frameCount = Math.floor(dataLen / frameStride);
  const out = new Float32Array(frameCount);

  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    for (let c = 0; c < numChannels; c++) {
      const off = dataStart + i * frameStride + c * bytesPerSample;
      if (bytesPerSample === 1) {
        sum += (bytes[off] - 128) / 128;
      } else {
        sum += view.getInt16(off, true) / 32768;
      }
    }
    out[i] = sum / numChannels;
  }
  return { samples: out, sampleRate };
}

/**
 * Decodes an MP3 / WAV / OGG / WebM ArrayBuffer into mono Float32Array PCM
 * using the browser's native Web Audio `decodeAudioData` (or WAV fallback in Node).
 */
export async function decodeAudioArrayBufferToPcm(
  buffer: ArrayBuffer
): Promise<{ samples: Float32Array; sampleRate: number } | null> {
  // Fast path: Browser native Web Audio decodeAudioData (handles MP3, WAV, OGG, AAC, Opus)
  const g: any = typeof window !== 'undefined' ? window : globalThis;
  const OfflineCtx = g.OfflineAudioContext || g.webkitOfflineAudioContext;
  const AudioCtx = g.AudioContext || g.webkitAudioContext;

  if (OfflineCtx || AudioCtx) {
    let ctx: AudioContext | OfflineAudioContext | null = null;
    let shouldClose = false;
    try {
      if (OfflineCtx) {
        ctx = new OfflineCtx(1, 1, 22050);
      } else if (g.__astSharedAudioCtx && g.__astSharedAudioCtx.state !== 'closed') {
        ctx = g.__astSharedAudioCtx;
      } else if (AudioCtx) {
        ctx = new AudioCtx();
        shouldClose = true;
      }
      if (ctx && typeof ctx.decodeAudioData === 'function') {
        const copy = buffer.slice(0);
        const audioBuf: AudioBuffer = await ctx.decodeAudioData(copy);
        const len = audioBuf.length;
        const chCount = Math.max(1, audioBuf.numberOfChannels || 1);
        const mono = new Float32Array(len);
        for (let c = 0; c < chCount; c++) {
          const ch = audioBuf.getChannelData(c);
          for (let i = 0; i < len; i++) mono[i] += ch[i] / chCount;
        }
        return { samples: mono, sampleRate: audioBuf.sampleRate || 44100 };
      }
    } catch {
      // Fall through to pure-JS WAV decoder
    } finally {
      if (shouldClose && ctx && 'close' in ctx && typeof ctx.close === 'function') {
        try { await ctx.close(); } catch {}
      }
    }
  }

  return decodeWavPcmFallback(buffer);
}

/**
 * High-level browser drop-in helper: decodes any .mp3 / .wav / .ogg file and lifts it
 * into a tiny browser-native Web Audio primitive.
 */
export async function liftAudioFileToPrimitive(
  buffer: ArrayBuffer,
  opts: AudioLiftOptions = {}
): Promise<AudioLiftResult> {
  const decoded = await decodeAudioArrayBufferToPcm(buffer);
  if (!decoded) {
    return {
      kind: 'raw-fallback',
      spec: '',
      confidence: 0,
      reason: 'Could not decode audio format in this environment.',
      durationSec: 0,
      sampleRate: 22050,
      noiseRatio: 0,
      tonality: 0,
      f0: 0,
      f1: 0,
      wave: 'sine',
      peaks: new Array(48).fill(0),
      originalBytes: opts.originalBytes ?? buffer.byteLength,
      liftedBytes: 0,
      savingsPct: 0,
    };
  }
  return liftPcmToAudioPrimitive(decoded.samples, decoded.sampleRate, {
    ...opts,
    originalBytes: opts.originalBytes ?? buffer.byteLength,
  });
}

function escapeXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAstStr(raw: string): string {
  return String(raw || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Generates a self-contained, zero-bloat pure-SVG + declarative .ast Audio Synth Capsule
 * when a teacher or creator drops an .mp3 / .wav into Lumina Player.
 */
export function buildLiftedAudioCartridge(params: {
  id: string;
  title: string;
  originalFileName: string;
  originalBytes: number;
  lift: AudioLiftResult;
}): { svgMarkup: string; astSource: string } {
  const { id, title, originalFileName, originalBytes, lift } = params;
  const safeTitle = escapeXml(title);
  const origKb = (originalBytes / 1024).toFixed(1);
  const spec = lift.spec || 'patch:wave=sine;f0=440;f1=440;dur=0.25;a=0.01;d=0.05;s=0.6;r=0.08;noise=0;vol=0.22';
  const kindBadge =
    lift.kind === 'melody'
      ? `LIFTED MELODY (${lift.notes?.filter((n) => n.freq > 0).length ?? 0} NOTES)`
      : lift.kind === 'sfx'
        ? 'LIFTED WEB AUDIO SFX PATCH'
        : 'FALLBACK PREVIEW PATCH';

  const savingsLine =
    lift.liftedBytes > 0
      ? `${origKb} KB (${escapeXml(originalFileName)}) → ${lift.liftedBytes} B native AST (${lift.savingsPct.toFixed(1)}% smaller · 0 KB MP3)`
      : `${origKb} KB (${escapeXml(originalFileName)}) · Complex audio — preview fallback synthesized`;

  // Render 48 crisp SVG waveform bars
  const barsSvg = lift.peaks
    .map((p, idx) => {
      const h = Math.max(4, Math.round(p * 116));
      const x = 92 + idx * 13;
      const y = 216 - Math.round(h / 2);
      const fill = lift.kind === 'melody' ? '#38bdf8' : lift.noiseRatio > 0.55 ? '#f59e0b' : '#34d399';
      return `<rect x="${x}" y="${y}" width="8" height="${h}" rx="3" fill="${fill}" fill-opacity="0.88"/>`;
    })
    .join('');

  const specPreview = escapeXml(spec.length > 88 ? spec.slice(0, 85) + '...' : spec);
  const statsLine = escapeXml(
    `Duration ${lift.durationSec}s · Wave ${lift.wave} · Pitch ${lift.f0}→${lift.f1} Hz · Noise ${Math.round(lift.noiseRatio * 100)}% · Confidence ${Math.round(lift.confidence * 100)}%`
  );

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${safeTitle} — Lifted Browser-Native Web Audio Synth Capsule">
  <defs>
    <linearGradient id="aud-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#071120"/>
      <stop offset="100%" stop-color="#0b1d33"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#aud-bg)"/>
  <rect x="36" y="30" width="728" height="420" rx="16" fill="#0b172a" stroke="#38bdf8" stroke-width="1.8"/>
  <rect x="36" y="30" width="728" height="58" rx="16" fill="#0f2544"/>
  <text x="64" y="66" fill="#ffffff" font-size="18" font-weight="900" font-family="system-ui, sans-serif">🎛️ ${safeTitle}</text>
  <rect x="520" y="45" width="222" height="28" rx="14" fill="#064e3b" stroke="#34d399" stroke-width="1.2"/>
  <text x="631" y="63" text-anchor="middle" fill="#a7f3d0" font-size="10.5" font-weight="800" font-family="ui-monospace, monospace">${escapeXml(kindBadge)}</text>

  <text x="64" y="114" fill="#fef08a" font-size="12.5" font-weight="800" font-family="ui-monospace, monospace">${savingsLine}</text>
  <text x="64" y="136" fill="#94a3b8" font-size="11" font-weight="600" font-family="ui-monospace, monospace">${statsLine}</text>

  <!-- Extracted Waveform Envelope -->
  <rect x="64" y="150" width="672" height="132" rx="10" fill="#060f1e" stroke="#1e3a5f" stroke-width="1.4"/>
  <line x1="76" y1="216" x2="724" y2="216" stroke="#1e3a5f" stroke-width="1" stroke-dasharray="4 4"/>
  <g id="waveform-bars">${barsSvg}</g>

  <!-- Playable Native Synth Trigger Button -->
  <g id="btn-play-synth" role="button" tabindex="0" aria-label="Play lifted native Web Audio synth" style="cursor:pointer">
    <rect id="btn-play-synth-body" x="260" y="304" width="280" height="48" rx="12" fill="#059669" stroke="#6ee7b7" stroke-width="2"/>
    <text x="400" y="334" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900" font-family="system-ui, sans-serif">▶ PLAY NATIVE WEB AUDIO</text>
  </g>

  <!-- Declarative AST Spec Readout -->
  <rect x="64" y="370" width="672" height="58" rx="8" fill="#060f1e" stroke="#334155" stroke-width="1.2"/>
  <text x="80" y="391" fill="#38bdf8" font-size="9.5" font-weight="800" font-family="system-ui, sans-serif">REUSABLE .AST SPEC (use in :tone or playTone() — 0 KB external audio):</text>
  <text id="spec-readout" x="80" y="413" fill="#e2e8f0" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">${specPreview}</text>
</svg>`;

  const astSource = `;; Lifted Native Web Audio Capsule (${originalFileName} -> ${lift.liftedBytes} B)
(:scene
  :id "${escapeAstStr(id)}"
  :category "Audio Lab"
  :title "${escapeAstStr(title)}"
  :stage "NATIVE WEB AUDIO"
  :subject "Music & Physics"
  :type "App"
  :duration ${Math.max(2, Math.ceil(lift.durationSec + 1))}.0

  (:vars
    (:var :name "plays" :val 0 :min 0 :max 999))

  (:bindings
    (:target "#btn-play-synth-body" :attr "fill" :expr "(if (= (% plays 2) 1) '#0284c7' '#059669')"))

  (:gestures
    (:clickable :target "#btn-play-synth" :step-var "plays" :delta 1 :tone "${escapeAstStr(spec)}")
    (:key :code "Space" :step-var "plays" :delta 1 :tone "${escapeAstStr(spec)}")))
`;

  return { svgMarkup, astSource };
}
