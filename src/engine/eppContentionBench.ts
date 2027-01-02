// src/engine/eppContentionBench.ts
/**
 * Chrome Built-in AI & WebMCP Field Telemetry Test Bed Harness
 *
 * Measures empirical 60 FPS GPU/NPU contention across isolated Baseline, Concurrent
 * Inference, and Recovery phases alongside Prompt API quota curves, AST-vs-JSON-.astb
 * token compression, and WebMCP round-trip actuation latencies.
 *
 * 100% air-gapped, local-first, zero cloud egress.
 */

import { parseSExpr } from '../utils/sexprParser';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../utils/astBytecode';
import { edgeCognitiveEngine } from './EdgeCognitiveEngine';
import { hasUserGrantedAiConsent } from './aicaller';
import {
  getAllAppStateRecords,
  putAppStateRecord,
} from '../services/dbStore';
import {
  getBslEnabled,
  setBslEnabled,
  broadcastBslSpeech,
} from '../surfaces/bsl/store/bslGlobalStore';
import {
  detectWebMcpSurface,
  runWebMcpBenchmark,
  type EngineStateSummary,
  type PlayerMcpTransport,
  type WebMcpBenchmarkResult,
  type WebMcpToolDescriptor,
} from './simWebMcpBridge';

export const EPP_DOSSIER_STATE_KEY = 'epp_last_telemetry_dossier';

export interface ProfilerCaptureStats {
  sampleCount: number;
  meanMs: number | null;
  p95Ms: number | null;
  p99Ms: number | null;
  maxMs: number | null;
  maxActiveFrameMs?: number | null;
  hiddenFrameCount?: number;
  visibilityTransitions?: number;
  framesOver16_67ms: number;
  overBudgetPct: number | null;
  vsyncBudgetMs?: number;
  rawVsyncOverruns?: number;
  rawVsyncOverrunPct?: number | null;
  severeFrameDrops?: number;
  severeFrameDropPct?: number | null;
  estimatedFps: number | null;
  meanComputeMs: number | null;
  p95ComputeMs: number | null;
}

export interface ProfilerActiveMetrics {
  activeScopes: number;
  activeLedgers: number;
  physicsBodies: number;
  physicsSprings: number;
  substeps: number;
  emitterParticles: number;
}

export interface ProfilerCaptureResult {
  stats: ProfilerCaptureStats;
  memory: {
    wasmPoolBytes: number;
    wasmPages: number;
    usedJsHeapBytes: number;
    totalJsHeapBytes: number;
  };
  activeMetrics: ProfilerActiveMetrics;
}

export interface QuotaTurnMetric {
  turn: number;
  promptRole: 'ast-synthesis' | 'socratic-drill-1' | 'socratic-drill-2' | 'socratic-drill-3';
  promptBytes: number;
  outputBytes: number;
  ttftMs: number;
  durationMs: number;
  startOffsetMs?: number;
  endOffsetMs?: number;
  inputUsage: number | null;
  inputQuota: number | null;
  quotaOverflowCount: number;
  /** @deprecated Read-compat alias for legacy persisted dossiers; omitted on newly exported turns. */
  quotaoverflowCount?: number;
  validOutput: boolean;
}

export interface CompressionComparisonResult {
  astLines: number;
  astBytes: number;
  jsonBytes: number;
  astbBytes: number;
  astEstimatedTokens: number;
  jsonEstimatedTokens: number;
  astMeasuredTokens: number | null;
  jsonMeasuredTokens: number | null;
  astVsJsonByteSavingsPct: number;
  astVsJsonTokenSavingsPct: number;
  astbVsJsonByteSavingsPct: number;
  astValid: boolean;
  jsonValid: boolean;
  astbValid: boolean;
}

export interface PhaseBRafOverlapSummary {
  turnWallClockStartMs: number | null;
  turnWallClockEndMs: number | null;
  turnWallClockMs: number;
  activeTurnWallClockMs?: number;
  phaseWallClockMs: number;
  rafFrameCountDuringTurns: number;
  rafFrameCountDuringActiveTurns?: number;
  overlapRatio: number;
  overlapObserved: boolean;
}

export interface EppContentionPhaseMetrics {
  durationMs: number;
  stats: ProfilerCaptureStats;
  activeMetrics: ProfilerActiveMetrics;
  workloadLabel: string;
  rafOverlap?: PhaseBRafOverlapSummary;
}

export interface EppContentionDeltas {
  phaseBMeanMsDelta: number | null;
  phaseBP95MsDelta: number | null;
  phaseBP99MsDelta: number | null;
  phaseBMaxMsDelta: number | null;
  phaseBMaxActiveFrameMsDelta?: number | null;
  phaseBOverBudgetFrameDelta: number | null;
  phaseBRawOverrunDelta?: number | null;
  phaseBSevereDropDelta?: number | null;
  phaseCMeanMsDelta: number | null;
  phaseCP95MsDelta: number | null;
  phaseCP99MsDelta?: number | null;
  phaseCMaxMsDelta?: number | null;
  phaseCMaxActiveFrameMsDelta?: number | null;
}

export interface EppTelemetryValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export interface HostHardwareProfile {
  userAgent: string;
  osPlatform: string | null;
  osPlatformVersion: string | null;
  cpuArchitecture: string | null;
  cpuBitness: string | null;
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
  webgpuSupported: boolean;
  gpuVendor: string | null;
  gpuArchitecture: string | null;
  gpuDevice: string | null;
  gpuDescription: string | null;
  gpuBackend: 'webgpu' | 'webgl2-fallback' | 'unavailable';
  gpuMaxBufferSizeMb: number | null;
  isFallbackAdapter: boolean | null;
  estimatedRefreshHz: number;
  vsyncBudgetMs: number;
  screenResolution: string | null;
  devicePixelRatio: number | null;
  webnnAvailable: boolean;
}

export interface EppTelemetryDossier {
  dossierVersion: '1.0.0';
  generatedAtIso: string;
  sceneId: string;
  hardwareProfile: {
    userAgent: string;
    osPlatform?: string | null;
    osPlatformVersion?: string | null;
    cpuArchitecture?: string | null;
    cpuBitness?: string | null;
    deviceMemoryGb: number | null;
    hardwareConcurrency: number | null;
    webgpuSupported: boolean;
    gpuVendor?: string | null;
    gpuArchitecture?: string | null;
    gpuDevice?: string | null;
    gpuDescription?: string | null;
    gpuBackend?: 'webgpu' | 'webgl2-fallback' | 'unavailable';
    gpuMaxBufferSizeMb?: number | null;
    isFallbackAdapter?: boolean | null;
    estimatedRefreshHz?: number;
    vsyncBudgetMs?: number;
    screenResolution?: string | null;
    devicePixelRatio?: number | null;
    webnnAvailable?: boolean;
    wasmPoolBytes: number;
    wasmPages: number;
    jsHeapStartMb: number | null;
    jsHeapEndMb: number | null;
    heapDeltaMb: number | null;
    bslAvatarActiveDuringRun: boolean;
  };
  promptApiStatus: {
    present: boolean;
    availability: string;
    activeTier: 'chrome-builtin-nano' | 'webgpu-webllm' | 'tier3-deterministic-ast';
    cloneLatencyMs: number | null;
    cloneDestroyedCleanly: boolean;
    constraintSchemaUsed: boolean;
  };
  contentionPhases: {
    vsyncBudgetMs?: number;
    severeDropThresholdMs?: number;
    phaseABaseline: EppContentionPhaseMetrics;
    phaseBConcurrent: EppContentionPhaseMetrics;
    phaseCRecovery: EppContentionPhaseMetrics;
    deltas: EppContentionDeltas;
  };
  contextQuotaTrace: {
    inputQuota: number | null;
    finalInputUsage: number | null;
    totalQuotaOverflows: number;
    meanTtftMs: number | null;
    turns: QuotaTurnMetric[];
  };
  compressionComparison: CompressionComparisonResult;
  webmcpBenchmark: WebMcpBenchmarkResult;
  validation?: EppTelemetryValidationResult;
}

export interface EppBenchProgress {
  phase: 'init' | 'phase-a' | 'phase-b' | 'phase-c' | 'webmcp' | 'export' | 'complete';
  pct: number;
  label: string;
}

export interface EppBenchTransport {
  startProfCapture: () => Promise<void>;
  stopProfCapture: (vsyncBudgetMs?: number) => Promise<ProfilerCaptureResult>;
  mcpTransport: PlayerMcpTransport;
  mcpTools?: WebMcpToolDescriptor[];
}

/**
 * Canonical 20-line homoiconic .ast cartridge used for A/B token & schema benchmarks.
 */
export const CANONICAL_20_LINE_AST = `(:scene :id "hooke-spring-bench" :title "Hooke's Law Oscillator" :stage "KS4 PHYSICS" :type "Sim" :duration 12.0
  (:physics :substeps 4 :restitution 0.85 :friction 0.04)
  (:vars
    ((:var :name "k" :label "Spring k (N/m)" :val 24 :min 5 :max 80 :step 1)
     (:var :name "mass" :label "Mass (kg)" :val 2.0 :min 0.5 :max 10 :step 0.5)
     (:var :name "disp" :label "Displacement (m)" :val 0.45 :min -1.0 :max 1.0 :step 0.05)))
  (:computed
    ((:val :name "epElastic" :expr "0.5 * vars.k * vars.disp * vars.disp")
     (:val :name "omega" :expr "Math.sqrt(vars.k / Math.max(0.1, vars.mass))")))
  (:spring :target "#mass-bob" :stiffness "vars.k" :damping 0.15 :rest-length 120)
  (:bindings
    ((:bind :target "#spring-coil" :attr "y2" :expr "180 + vars.disp * 90")
     (:bind :target "#mass-bob" :attr "transform" :expr "'translate(0,' + (vars.disp * 90).toFixed(2) + ')'")))
  (:scope :target "#osc-scope" :x-expr "t" :y-expr "vars.disp" :samples 120 :x-range (0 12) :y-range (-1 1) :plot (40 280 320 110))
  (:ledger :id "energy-ledger" :target "#energy-ledger" :x 40 :y 410 :width 320 :height 18 :unit "J" :max "40"
    :terms ((:label "Elastic PE" :expr "computed.epElastic" :color "#38bdf8")))
  (:interactive
    ((:checkpoint :t 0.5 :title "Target Elastic Energy" :pass-expr "Math.abs(computed.epElastic - 12.0) < 1.5" :hold-duration 0.8
      :prompt "Adjust k and displacement until Elastic PE holds near 12.0 J."
      :options ("Tune k and x" "Double mass" "Freeze clock" "Remove spring") :answer 0 :explanation "E = 0.5 * k * x^2."))))`;

/**
 * Equivalent verbose JSON Scene Schema representation of CANONICAL_20_LINE_AST for A/B comparison.
 */
export const EQUIVALENT_VERBOSE_JSON_SCENE = {
  schemaVersion: '1.0.0',
  sceneMetadata: {
    id: 'hooke-spring-bench',
    title: "Hooke's Law Oscillator",
    stage: 'KS4 PHYSICS',
    type: 'Sim',
    durationSeconds: 12.0,
  },
  physicsConfiguration: {
    substeps: 4,
    restitution: 0.85,
    friction: 0.04,
  },
  variables: [
    { name: 'k', label: 'Spring k (N/m)', defaultValue: 24, minimum: 5, maximum: 80, step: 1 },
    { name: 'mass', label: 'Mass (kg)', defaultValue: 2.0, minimum: 0.5, maximum: 10, step: 0.5 },
    { name: 'disp', label: 'Displacement (m)', defaultValue: 0.45, minimum: -1.0, maximum: 1.0, step: 0.05 },
  ],
  computedExpressions: [
    { name: 'epElastic', expression: '0.5 * vars.k * vars.disp * vars.disp' },
    { name: 'omega', expression: 'Math.sqrt(vars.k / Math.max(0.1, vars.mass))' },
  ],
  springs: [
    { targetSelector: '#mass-bob', stiffnessExpression: 'vars.k', damping: 0.15, restLengthPx: 120 },
  ],
  reactiveBindings: [
    { targetSelector: '#spring-coil', attribute: 'y2', expression: '180 + vars.disp * 90' },
    { targetSelector: '#mass-bob', attribute: 'transform', expression: "'translate(0,' + (vars.disp * 90).toFixed(2) + ')'" },
  ],
  oscilloscopePlots: [
    {
      targetSelector: '#osc-scope',
      xExpression: 't',
      yExpression: 'vars.disp',
      sampleCapacity: 120,
      xRange: [0, 12],
      yRange: [-1, 1],
      plotViewport: { x: 40, y: 280, width: 320, height: 110 },
    },
  ],
  conservationLedgers: [
    {
      id: 'energy-ledger',
      targetSelector: '#energy-ledger',
      bounds: { x: 40, y: 410, width: 320, height: 18 },
      unit: 'J',
      maxExpression: '40',
      terms: [{ label: 'Elastic PE', expression: 'computed.epElastic', color: '#38bdf8' }],
    },
  ],
  interactiveCheckpoints: [
    {
      normalizedTime: 0.5,
      title: 'Target Elastic Energy',
      passExpression: 'Math.abs(computed.epElastic - 12.0) < 1.5',
      holdDurationSeconds: 0.8,
      prompt: 'Adjust k and displacement until Elastic PE holds near 12.0 J.',
      options: ['Tune k and x', 'Double mass', 'Freeze clock', 'Remove spring'],
      answerIndex: 0,
      explanation: 'E = 0.5 * k * x^2.',
    },
  ],
};

/**
 * Constrained JSON Schema passed to Chrome Prompt API responseConstraint when synthesizing .ast payloads.
 */
export const AST_SYNTHESIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    sceneId: { type: 'string' },
    title: { type: 'string' },
    astSExpr: { type: 'string' },
    socraticHint: { type: 'string' },
  },
  required: ['sceneId', 'astSExpr'],
  additionalProperties: false,
};

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function getUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length;
}

/**
 * Deterministic sub-word tokenizer estimator (~3.7 chars per BPE token for code/JSON/S-exprs)
 * used whenever native session.measureInputUsage() is unavailable.
 */
export function estimateBpeTokenCount(text: string): number {
  if (!text) return 0;
  const punctuationMatches = text.match(/[\(\)\{\}\[\]":,]/g) || [];
  const wordMatches = text.match(/[a-zA-Z0-9_.\-\*\/+]+/g) || [];
  const rawEstimate = Math.round(wordMatches.length * 1.15 + punctuationMatches.length * 0.45);
  return Math.max(1, rawEstimate, Math.ceil(text.length / 4.1));
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function getJsHeapMb(): number | null {
  if (typeof performance !== 'undefined' && (performance as any).memory) {
    const used = Number((performance as any).memory.usedJSHeapSize || 0);
    if (used > 0) return round2(used / 1048576);
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const REFRESH_HZ_SNAP_TARGETS = [60, 75, 90, 120, 144, 165, 240];

function snapRefreshHz(rawHz: number): number {
  if (!Number.isFinite(rawHz) || rawHz <= 0) return 60;
  let best = 60;
  let bestDiff = Infinity;
  for (const candidate of REFRESH_HZ_SNAP_TARGETS) {
    const diff = Math.abs(candidate - rawHz);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = candidate;
    }
  }
  return best;
}

async function measureDisplayRefreshHz(windowMs = 250): Promise<number> {
  if (typeof requestAnimationFrame !== 'function') {
    return 60;
  }
  return new Promise<number>((resolve) => {
    const timestamps: number[] = [];
    let rafId = 0;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (rafId && typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(rafId); } catch {}
      }
      if (timestamps.length < 4) {
        resolve(60);
        return;
      }
      const deltas: number[] = [];
      for (let i = 1; i < timestamps.length; i++) {
        const dt = timestamps[i] - timestamps[i - 1];
        if (dt > 1.5 && dt < 100) deltas.push(dt);
      }
      if (deltas.length < 3) {
        resolve(60);
        return;
      }
      deltas.sort((a, b) => a - b);
      // Use trimmed median window to prevent one GC jitter spike from skewing refresh rate
      const mid = Math.floor(deltas.length / 2);
      const medianDt = deltas[mid];
      resolve(snapRefreshHz(1000 / medianDt));
    };

    const guardTimer = setTimeout(finish, windowMs + 150);
    const start = nowMs();
    const step = (ts: number) => {
      timestamps.push(typeof ts === 'number' && Number.isFinite(ts) ? ts : nowMs());
      if (nowMs() - start >= windowMs || timestamps.length >= 90) {
        clearTimeout(guardTimer);
        finish();
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  });
}

function probeWebGl2FallbackGpu(): {
  gpuVendor: string | null;
  gpuDescription: string | null;
  gpuDevice: string | null;
  available: boolean;
} {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return { gpuVendor: null, gpuDescription: null, gpuDevice: null, available: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
    if (!gl) {
      return { gpuVendor: null, gpuDescription: null, gpuDevice: null, available: false };
    }
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const vendor = String(gl.getParameter(debugExt.UNMASKED_VENDOR_WEBGL) || '').trim() || null;
      const renderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '').trim() || null;
      return {
        gpuVendor: vendor,
        gpuDescription: renderer,
        gpuDevice: renderer,
        available: true,
      };
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '').trim() || null;
    const baseVendor = String(gl.getParameter(gl.VENDOR) || '').trim() || null;
    return {
      gpuVendor: baseVendor,
      gpuDescription: baseRenderer,
      gpuDevice: baseRenderer,
      available: true,
    };
  } catch {
    return { gpuVendor: null, gpuDescription: null, gpuDevice: null, available: false };
  }
}

/**
 * Probes host OS, CPU architecture/bitness, WebGPU (with WebGL2 fallback), WebNN, and display refresh rate.
 */
export async function probeHostHardwareProfile(): Promise<HostHardwareProfile> {
  const nav = typeof navigator !== 'undefined' ? (navigator as any) : {};
  let osPlatform: string | null = typeof nav.platform === 'string' && nav.platform ? nav.platform : null;
  let osPlatformVersion: string | null = null;
  let cpuArchitecture: string | null = null;
  let cpuBitness: string | null = null;

  if (nav.userAgentData) {
    if (typeof nav.userAgentData.platform === 'string' && nav.userAgentData.platform) {
      osPlatform = nav.userAgentData.platform;
    }
    if (typeof nav.userAgentData.getHighEntropyValues === 'function') {
      try {
        const he = await nav.userAgentData.getHighEntropyValues([
          'platform',
          'platformVersion',
          'architecture',
          'bitness',
        ]);
        if (he?.platform) osPlatform = String(he.platform);
        if (he?.platformVersion) osPlatformVersion = String(he.platformVersion);
        if (he?.architecture) cpuArchitecture = String(he.architecture);
        if (he?.bitness) cpuBitness = String(he.bitness);
      } catch {
        // Fallback to navigator.platform retained cleanly
      }
    }
  }

  let gpuVendor: string | null = null;
  let gpuArchitecture: string | null = null;
  let gpuDevice: string | null = null;
  let gpuDescription: string | null = null;
  let gpuBackend: HostHardwareProfile['gpuBackend'] = 'unavailable';
  let gpuMaxBufferSizeMb: number | null = null;
  let isFallbackAdapter: boolean | null = null;
  const webgpuSupported = Boolean(nav.gpu);

  if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
    try {
      const adapter = await nav.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (adapter) {
        let info: any = adapter.info || null;
        if (!info && typeof adapter.requestAdapterInfo === 'function') {
          try {
            info = await adapter.requestAdapterInfo();
          } catch {}
        }
        gpuVendor = info?.vendor ? String(info.vendor) : null;
        gpuArchitecture = info?.architecture ? String(info.architecture) : null;
        gpuDevice = info?.device ? String(info.device) : null;
        gpuDescription = info?.description ? String(info.description) : null;
        const maxBuf = Number(adapter.limits?.maxBufferSize || 0);
        gpuMaxBufferSizeMb = Number.isFinite(maxBuf) && maxBuf > 0 ? round2(maxBuf / 1048576) : null;
        const fallbackFlag =
          typeof adapter.isFallbackAdapter === 'boolean'
            ? adapter.isFallbackAdapter
            : typeof info?.isFallbackAdapter === 'boolean'
            ? info.isFallbackAdapter
            : null;
        isFallbackAdapter = fallbackFlag;
        gpuBackend = 'webgpu';
      }
    } catch {
      // Fall through to WebGL2 fallback below
    }
  }

  if (gpuBackend === 'unavailable') {
    const gl2 = probeWebGl2FallbackGpu();
    if (gl2.available) {
      gpuVendor = gl2.gpuVendor;
      gpuDescription = gl2.gpuDescription;
      gpuDevice = gl2.gpuDevice;
      gpuBackend = 'webgl2-fallback';
    }
  }

  const estimatedRefreshHz = await measureDisplayRefreshHz(250);
  const vsyncBudgetMs = round2(1000 / estimatedRefreshHz);
  const screenResolution =
    typeof screen !== 'undefined' && typeof screen.width === 'number' && typeof screen.height === 'number'
      ? `${screen.width}x${screen.height}`
      : null;
  const devicePixelRatio =
    typeof window !== 'undefined' && typeof window.devicePixelRatio === 'number'
      ? round2(window.devicePixelRatio)
      : null;
  const webnnAvailable = Boolean(nav.ml);

  return {
    userAgent: String(nav.userAgent || 'Unknown'),
    osPlatform,
    osPlatformVersion,
    cpuArchitecture,
    cpuBitness,
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    hardwareConcurrency: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    webgpuSupported,
    gpuVendor,
    gpuArchitecture,
    gpuDevice,
    gpuDescription,
    gpuBackend,
    gpuMaxBufferSizeMb,
    isFallbackAdapter,
    estimatedRefreshHz,
    vsyncBudgetMs,
    screenResolution,
    devicePixelRatio,
    webnnAvailable,
  };
}

async function measureSessionTokens(session: any, text: string): Promise<number | null> {
  if (!session) return null;
  const tryMeasure = async (fnName: 'measureContextUsage' | 'measureInputUsage'): Promise<number | null> => {
    const fn = session[fnName];
    if (typeof fn !== 'function') return null;
    try {
      const raw = await fn.call(session, text);
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) return Math.round(n);
    } catch {
      try {
        const rawArr = await fn.call(session, [{ role: 'user', content: text }]);
        const n = Number(rawArr);
        if (Number.isFinite(n) && n > 0) return Math.round(n);
      } catch {}
    }
    return null;
  };
  return (await tryMeasure('measureContextUsage')) ?? (await tryMeasure('measureInputUsage'));
}

/**
 * Computes empirical A/B size & token efficiency comparing homoiconic .ast, verbose JSON, and binary .astb.
 */
export async function computeAstVsJsonCompression(
  liveSession?: any
): Promise<CompressionComparisonResult> {
  const astText = CANONICAL_20_LINE_AST;
  const jsonText = JSON.stringify(EQUIVALENT_VERBOSE_JSON_SCENE, null, 2);

  const astBytes = getUtf8Bytes(astText);
  const jsonBytes = getUtf8Bytes(jsonText);

  let astbBytes = 0;
  let astbValid = false;
  try {
    const compiled = compileAstTextToBytecode(astText);
    astbBytes = compiled.byteLength;
    const decoded = decompileBytecodeToScene(compiled);
    astbValid = Boolean(decoded && decoded.id === 'hooke-spring-bench');
  } catch {
    astbValid = false;
  }

  let astValid = false;
  try {
    const parsed = parseSExpr(astText);
    astValid = Boolean(
      (Array.isArray(parsed) && parsed.length > 0 && (parsed[0] === ':scene' || parsed[0] === 'scene')) ||
      (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && (parsed.tag === ':scene' || parsed.tag === 'scene'))
    );
  } catch {
    astValid = false;
  }

  let jsonValid = false;
  try {
    const parsedJson = JSON.parse(jsonText);
    jsonValid = Boolean(parsedJson && parsedJson.sceneMetadata?.id === 'hooke-spring-bench');
  } catch {
    jsonValid = false;
  }

  const astEstimatedTokens = estimateBpeTokenCount(astText);
  const jsonEstimatedTokens = estimateBpeTokenCount(jsonText);

  let astMeasuredTokens: number | null = null;
  let jsonMeasuredTokens: number | null = null;

  if (liveSession) {
    try {
      astMeasuredTokens = await measureSessionTokens(liveSession, astText);
      jsonMeasuredTokens = await measureSessionTokens(liveSession, jsonText);
    } catch {
      astMeasuredTokens = null;
      jsonMeasuredTokens = null;
    }
  }

  const effectiveAstTok = astMeasuredTokens ?? astEstimatedTokens;
  const effectiveJsonTok = jsonMeasuredTokens ?? jsonEstimatedTokens;

  const astVsJsonByteSavingsPct =
    jsonBytes > 0 ? round2(((jsonBytes - astBytes) / jsonBytes) * 100) : 0;
  const astVsJsonTokenSavingsPct =
    effectiveJsonTok > 0 ? round2(((effectiveJsonTok - effectiveAstTok) / effectiveJsonTok) * 100) : 0;
  const astbVsJsonByteSavingsPct =
    jsonBytes > 0 && astbBytes > 0 ? round2(((jsonBytes - astbBytes) / jsonBytes) * 100) : 0;

  return {
    astLines: astText.split('\n').length,
    astBytes,
    jsonBytes,
    astbBytes,
    astEstimatedTokens,
    jsonEstimatedTokens,
    astMeasuredTokens,
    jsonMeasuredTokens,
    astVsJsonByteSavingsPct,
    astVsJsonTokenSavingsPct,
    astbVsJsonByteSavingsPct,
    astValid,
    jsonValid,
    astbValid,
  };
}

function getNativeLanguageModelApi(): any | null {
  if (typeof self !== 'undefined' && (self as any).LanguageModel) {
    return (self as any).LanguageModel;
  }
  if (typeof window !== 'undefined' && (window as any).LanguageModel) {
    return (window as any).LanguageModel;
  }
  return null;
}

async function queryLanguageModelAvailability(lm: any): Promise<string> {
  if (!lm) return 'unsupported';
  try {
    if (typeof lm.availability === 'function') {
      try {
        const res = await lm.availability({
          expectedInputs: [{ type: 'text', languages: ['en'] }],
          expectedOutputs: [{ type: 'text', languages: ['en'] }],
        });
        return String(res || 'unavailable');
      } catch {
        const res = await lm.availability();
        return String(res || 'unavailable');
      }
    }
    if (typeof lm.capabilities === 'function') {
      const caps = await lm.capabilities();
      return String(caps?.available || 'unavailable');
    }
  } catch {
    return 'unavailable';
  }
  return 'unavailable';
}

function pickFiniteNumber(...candidates: any[]): number | null {
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c)) return Math.round(c);
  }
  return null;
}

function readSessionQuotaState(session: any): {
  inputUsage: number | null;
  inputQuota: number | null;
} {
  if (!session) return { inputUsage: null, inputQuota: null };
  const inputUsage = pickFiniteNumber(session.contextUsage, session.inputUsage, session.tokensSoFar);
  const inputQuota = pickFiniteNumber(session.contextWindow, session.inputQuota, session.maxTokens);
  return { inputUsage, inputQuota };
}

export function getTurnQuotaOverflowCount(turn: QuotaTurnMetric): number {
  if (typeof turn.quotaOverflowCount === 'number' && Number.isFinite(turn.quotaOverflowCount)) {
    return turn.quotaOverflowCount;
  }
  if (typeof turn.quotaoverflowCount === 'number' && Number.isFinite(turn.quotaoverflowCount)) {
    return turn.quotaoverflowCount;
  }
  return 0;
}

/**
 * Normalizes raw profiler capture stats for auditable telemetry serialization.
 * When sampleCount === 0, forces timing and FPS fields to null (never fabricating 60 FPS).
 */
export function normalizePhaseStats(
  stats: ProfilerCaptureStats,
  vsyncBudgetMs = 16.67
): ProfilerCaptureStats {
  const sampleCount =
    typeof stats.sampleCount === 'number' && Number.isFinite(stats.sampleCount) && stats.sampleCount > 0
      ? Math.floor(stats.sampleCount)
      : 0;
  const hiddenFrameCount =
    typeof stats.hiddenFrameCount === 'number' && Number.isFinite(stats.hiddenFrameCount) && stats.hiddenFrameCount >= 0
      ? Math.floor(stats.hiddenFrameCount)
      : 0;
  const visibilityTransitions =
    typeof stats.visibilityTransitions === 'number' &&
    Number.isFinite(stats.visibilityTransitions) &&
    stats.visibilityTransitions >= 0
      ? Math.floor(stats.visibilityTransitions)
      : 0;
  const budget =
    typeof stats.vsyncBudgetMs === 'number' && Number.isFinite(stats.vsyncBudgetMs) && stats.vsyncBudgetMs > 0
      ? stats.vsyncBudgetMs
      : vsyncBudgetMs;

  if (sampleCount === 0) {
    return {
      sampleCount: 0,
      meanMs: null,
      p95Ms: null,
      p99Ms: null,
      maxMs: null,
      maxActiveFrameMs: null,
      hiddenFrameCount,
      visibilityTransitions,
      framesOver16_67ms: 0,
      overBudgetPct: null,
      vsyncBudgetMs: budget,
      rawVsyncOverruns: 0,
      rawVsyncOverrunPct: null,
      severeFrameDrops: 0,
      severeFrameDropPct: null,
      estimatedFps: null,
      meanComputeMs:
        typeof stats.meanComputeMs === 'number' && Number.isFinite(stats.meanComputeMs)
          ? stats.meanComputeMs
          : null,
      p95ComputeMs:
        typeof stats.p95ComputeMs === 'number' && Number.isFinite(stats.p95ComputeMs)
          ? stats.p95ComputeMs
          : null,
    };
  }

  const raw = stats.rawVsyncOverruns ?? stats.framesOver16_67ms ?? 0;
  const rawPct = stats.rawVsyncOverrunPct ?? round2((raw / sampleCount) * 100);
  const severe = stats.severeFrameDrops ?? 0;
  const severePct = stats.severeFrameDropPct ?? round2((severe / sampleCount) * 100);
  const overBudgetPct = stats.overBudgetPct ?? round2((stats.framesOver16_67ms / sampleCount) * 100);
  const maxActiveFrameMs =
    stats.maxActiveFrameMs !== undefined
      ? stats.maxActiveFrameMs
      : hiddenFrameCount === 0
      ? stats.maxMs
      : null;

  return {
    ...stats,
    sampleCount,
    maxActiveFrameMs,
    hiddenFrameCount,
    visibilityTransitions,
    overBudgetPct,
    vsyncBudgetMs: budget,
    rawVsyncOverruns: raw,
    rawVsyncOverrunPct: rawPct,
    severeFrameDrops: severe,
    severeFrameDropPct: severePct,
  };
}

function diffMetric(
  target: number | null | undefined,
  baseline: number | null | undefined,
  phasesHaveSamples: boolean
): number | null {
  if (!phasesHaveSamples) return null;
  if (typeof target !== 'number' || !Number.isFinite(target)) return null;
  if (typeof baseline !== 'number' || !Number.isFinite(baseline)) return null;
  return round2(target - baseline);
}

function diffCount(
  target: number | null | undefined,
  baseline: number | null | undefined,
  phasesHaveSamples: boolean
): number | null {
  if (!phasesHaveSamples) return null;
  if (typeof target !== 'number' || !Number.isFinite(target)) return null;
  if (typeof baseline !== 'number' || !Number.isFinite(baseline)) return null;
  return Math.round(target - baseline);
}

/**
 * Derives every contention delta directly from the serialized phase stats objects.
 * Returns null whenever either compared phase has sampleCount === 0 or null metrics.
 */
export function computeContentionDeltas(
  pA: ProfilerCaptureStats,
  pB: ProfilerCaptureStats,
  pC: ProfilerCaptureStats
): EppContentionDeltas {
  const abValid = pA.sampleCount > 0 && pB.sampleCount > 0;
  const acValid = pA.sampleCount > 0 && pC.sampleCount > 0;
  const pARaw = pA.rawVsyncOverruns ?? pA.framesOver16_67ms;
  const pBRaw = pB.rawVsyncOverruns ?? pB.framesOver16_67ms;
  const pASev = pA.severeFrameDrops ?? 0;
  const pBSev = pB.severeFrameDrops ?? 0;

  return {
    phaseBMeanMsDelta: diffMetric(pB.meanMs, pA.meanMs, abValid),
    phaseBP95MsDelta: diffMetric(pB.p95Ms, pA.p95Ms, abValid),
    phaseBP99MsDelta: diffMetric(pB.p99Ms, pA.p99Ms, abValid),
    phaseBMaxMsDelta: diffMetric(pB.maxMs, pA.maxMs, abValid),
    phaseBMaxActiveFrameMsDelta: diffMetric(pB.maxActiveFrameMs, pA.maxActiveFrameMs, abValid),
    phaseBOverBudgetFrameDelta: diffCount(pB.framesOver16_67ms, pA.framesOver16_67ms, abValid),
    phaseBRawOverrunDelta: diffCount(pBRaw, pARaw, abValid),
    phaseBSevereDropDelta: diffCount(pBSev, pASev, abValid),
    phaseCMeanMsDelta: diffMetric(pC.meanMs, pA.meanMs, acValid),
    phaseCP95MsDelta: diffMetric(pC.p95Ms, pA.p95Ms, acValid),
    phaseCP99MsDelta: diffMetric(pC.p99Ms, pA.p99Ms, acValid),
    phaseCMaxMsDelta: diffMetric(pC.maxMs, pA.maxMs, acValid),
    phaseCMaxActiveFrameMsDelta: diffMetric(pC.maxActiveFrameMs, pA.maxActiveFrameMs, acValid),
  };
}

/**
 * Lightweight harness validation assertions for exported EPP telemetry dossiers.
 * Fails on fabricated 0-sample FPS/timing, inconsistent deltas, missing clamping bounds checks,
 * missing Phase B turn wall-clock vs rAF overlap, or unnormalized turn overflow keys.
 */
export function validateEppTelemetryDossier(
  dossier: EppTelemetryDossier
): EppTelemetryValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const { phaseABaseline: pA, phaseBConcurrent: pB, phaseCRecovery: pC, deltas } = dossier.contentionPhases;
  const phaseEntries: Array<{ name: string; phase: EppContentionPhaseMetrics }> = [
    { name: 'phaseABaseline', phase: pA },
    { name: 'phaseBConcurrent', phase: pB },
    { name: 'phaseCRecovery', phase: pC },
  ];

  for (const { name, phase } of phaseEntries) {
    const s = phase.stats;
    if (s.sampleCount === 0) {
      warnings.push(`${name}: captured 0 frame samples (no-samples)`);
      if (s.estimatedFps !== null) {
        errors.push(`${name}: sampleCount === 0 is paired with non-null estimatedFps (${s.estimatedFps})`);
      }
      for (const field of ['meanMs', 'p95Ms', 'p99Ms', 'maxMs', 'maxActiveFrameMs'] as const) {
        const val = s[field];
        if (val !== null && val !== undefined) {
          errors.push(`${name}: sampleCount === 0 must emit null for ${field} (got ${val})`);
        }
      }
    } else {
      for (const field of ['meanMs', 'p95Ms', 'p99Ms', 'maxMs', 'estimatedFps'] as const) {
        const val = s[field];
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          errors.push(`${name}: sampleCount === ${s.sampleCount} has invalid ${field} (${val})`);
        }
      }
    }

    const hiddenFrames = s.hiddenFrameCount ?? 0;
    const visTransitions = s.visibilityTransitions ?? 0;
    if (hiddenFrames > 0 || visTransitions > 0) {
      warnings.push(
        `${name}: detected ${hiddenFrames} hidden frame(s) and ${visTransitions} visibility transition(s) (maxActiveFrameMs=${s.maxActiveFrameMs ?? 'no-samples'} vs raw maxMs=${s.maxMs ?? 'no-samples'})`
      );
    }
  }

  // Verify every delta is auditable directly from serialized stats
  const expectedDeltas = computeContentionDeltas(pA.stats, pB.stats, pC.stats);
  const deltaKeys: Array<keyof EppContentionDeltas> = [
    'phaseBMeanMsDelta',
    'phaseBP95MsDelta',
    'phaseBP99MsDelta',
    'phaseBMaxMsDelta',
    'phaseBOverBudgetFrameDelta',
    'phaseCMeanMsDelta',
    'phaseCP95MsDelta',
  ];
  const optionalDeltaKeys: Array<keyof EppContentionDeltas> = [
    'phaseBMaxActiveFrameMsDelta',
    'phaseBRawOverrunDelta',
    'phaseBSevereDropDelta',
    'phaseCP99MsDelta',
    'phaseCMaxMsDelta',
    'phaseCMaxActiveFrameMsDelta',
  ];
  for (const key of deltaKeys) {
    const actual = deltas[key];
    const expected = expectedDeltas[key];
    if (actual !== expected) {
      errors.push(`deltas.${key} (${String(actual)}) does not match serialized stats delta (${String(expected)})`);
    }
  }
  for (const key of optionalDeltaKeys) {
    if (deltas[key] !== undefined && deltas[key] !== expectedDeltas[key]) {
      errors.push(`deltas.${key} (${String(deltas[key])}) does not match serialized stats delta (${String(expectedDeltas[key])})`);
    }
  }

  // Verify canonical quotaOverflowCount schema on turns
  for (const turn of dossier.contextQuotaTrace.turns) {
    if (typeof turn.quotaOverflowCount !== 'number' || !Number.isFinite(turn.quotaOverflowCount)) {
      errors.push(`turn ${turn.turn}: missing canonical quotaOverflowCount`);
    }
    if ('quotaoverflowCount' in turn && turn.quotaoverflowCount !== undefined) {
      warnings.push(`turn ${turn.turn}: deprecated lowercase quotaoverflowCount alias present`);
    }
  }

  // Verify clampingTrace & bounds checks
  const trace = dossier.webmcpBenchmark.clampingTrace;
  if (!trace) {
    errors.push('webmcpBenchmark.clampingTrace is missing bounds check trace');
  } else if (!trace.bounds || typeof trace.bounds !== 'object') {
    errors.push('webmcpBenchmark.clampingTrace.bounds is missing');
  } else {
    const { min, max } = trace.bounds;
    if (min === null || max === null || typeof min !== 'number' || typeof max !== 'number') {
      warnings.push(
        `webmcpBenchmark.clampingTrace for '${trace.varName}' is missing numeric [min, max] bounds checks`
      );
    } else {
      if (min >= max) {
        errors.push(`webmcpBenchmark.clampingTrace.bounds invalid (${min} >= ${max})`);
      }
      if (typeof trace.clampedOutput !== 'number' || trace.clampedOutput < min || trace.clampedOutput > max) {
        errors.push(
          `webmcpBenchmark.clampingTrace clampedOutput (${trace.clampedOutput}) outside [${min}, ${max}]`
        );
      }
      if (
        dossier.webmcpBenchmark.clampingVerified &&
        typeof trace.unclampedInput === 'number' &&
        trace.unclampedInput >= min &&
        trace.unclampedInput <= max
      ) {
        errors.push(
          `webmcpBenchmark.clampingTrace unclampedInput (${trace.unclampedInput}) was not outside [${min}, ${max}]`
        );
      }
    }
  }

  // Verify Phase B recorded turn wall-clock vs rAF overlap
  if (pB.durationMs > 0 || dossier.contextQuotaTrace.turns.length > 0) {
    if (!pB.rafOverlap) {
      errors.push(
        'phaseBConcurrent ran without recording turn wall-clock vs rAF overlap (rafOverlap missing)'
      );
    } else {
      if (dossier.contextQuotaTrace.turns.length > 0 && pB.rafOverlap.turnWallClockMs <= 0) {
        errors.push('phaseBConcurrent.rafOverlap.turnWallClockMs must be > 0 when turns executed');
      }
      if (!pB.rafOverlap.overlapObserved) {
        warnings.push(
          `phaseBConcurrent recorded no rAF overlap during turns (rafFrameCountDuringTurns=${pB.rafOverlap.rafFrameCountDuringTurns}, turnWallClockMs=${pB.rafOverlap.turnWallClockMs}ms)`
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Formats an empirical Chrome Built-in AI & WebMCP Field Telemetry Dossier as clean Markdown.
 */
export function formatEppReportMarkdown(dossier: EppTelemetryDossier): string {
  const { hardwareProfile, promptApiStatus, contentionPhases, contextQuotaTrace, compressionComparison, webmcpBenchmark } = dossier;
  const { phaseABaseline: pA, phaseBConcurrent: pB, phaseCRecovery: pC, deltas } = contentionPhases;
  const validation = dossier.validation ?? validateEppTelemetryDossier(dossier);
  const refreshHz = hardwareProfile.estimatedRefreshHz ?? 60;
  const vsyncMs = contentionPhases.vsyncBudgetMs ?? hardwareProfile.vsyncBudgetMs ?? round2(1000 / refreshHz);
  const severeDropMs = contentionPhases.severeDropThresholdMs ?? round2(vsyncMs * 1.15);

  const gpuParts = [
    hardwareProfile.gpuVendor,
    hardwareProfile.gpuDevice,
    hardwareProfile.gpuArchitecture,
    hardwareProfile.gpuDescription,
  ].filter(Boolean);
  const gpuLabel = gpuParts.length > 0 ? gpuParts.join(' / ') : 'Unavailable';

  const fmtMetric = (val: number | null | undefined): string =>
    typeof val === 'number' && Number.isFinite(val) ? String(val) : 'no-samples';
  const fmtSignedDelta = (val: number | null | undefined, unit = ''): string => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 'N/A (no-samples)';
    return `${val >= 0 ? '+' : ''}${val}${unit ? ` ${unit}` : ''}`;
  };

  const formatPhaseOverruns = (s: ProfilerCaptureStats): string => {
    if (s.sampleCount === 0) return 'no-samples';
    const raw = s.rawVsyncOverruns ?? s.framesOver16_67ms ?? 0;
    const rawPct = s.rawVsyncOverrunPct ?? s.overBudgetPct ?? 0;
    return `${raw} (${rawPct}%)`;
  };
  const formatSevereDrops = (s: ProfilerCaptureStats): string => {
    if (s.sampleCount === 0) return 'no-samples';
    const sev = s.severeFrameDrops ?? 0;
    const sevPct = s.severeFrameDropPct ?? 0;
    return `${sev} (${sevPct}%)`;
  };
  const formatVisibility = (s: ProfilerCaptureStats): string => {
    const hidden = s.hiddenFrameCount ?? 0;
    const trans = s.visibilityTransitions ?? 0;
    return `${hidden} / ${trans}`;
  };

  const clampTraceText = webmcpBenchmark.clampingTrace
    ? ` (${webmcpBenchmark.clampingTrace.bounds.min !== null ? `[${webmcpBenchmark.clampingTrace.bounds.min}, ${webmcpBenchmark.clampingTrace.bounds.max}]` : 'unbounded'}; unclamped \`${webmcpBenchmark.clampingTrace.unclampedInput}\` -> clamped \`${webmcpBenchmark.clampingTrace.clampedOutput}\`)`
    : '';

  const overlapLine = pB.rafOverlap
    ? `- **Phase B Turn Wall-Clock vs rAF Overlap**: turns \`${pB.rafOverlap.turnWallClockMs} ms\` inside \`${pB.rafOverlap.phaseWallClockMs} ms\` phase (\`${Math.round(pB.rafOverlap.overlapRatio * 100)}%\` span), \`${pB.rafOverlap.rafFrameCountDuringTurns}\` rAF ticks observed (${pB.rafOverlap.overlapObserved ? 'OVERLAP VERIFIED' : 'NO OVERLAP OBSERVED'})`
    : `- **Phase B Turn Wall-Clock vs rAF Overlap**: Not recorded`;

  const lines: string[] = [
    `# Chrome Built-in AI & WebMCP Field Telemetry Dossier`,
    ``,
    `- **Generated**: \`${dossier.generatedAtIso}\``,
    `- **Active Cartridge**: \`${dossier.sceneId}\``,
    `- **Active AI Tier**: \`${promptApiStatus.activeTier}\` (Prompt API availability: \`${promptApiStatus.availability}\`)`,
    `- **Telemetry Validation**: \`${validation.ok ? 'PASS' : 'FAIL'}\` (${validation.errors.length} error(s), ${validation.warnings.length} warning(s))`,
    ``,
    `## 1. Hardware & Memory Profile`,
    `| Metric | Measured Value |`,
    `|---|---|`,
    `| User Agent | \`${hardwareProfile.userAgent.replace(/\|/g, '/')}\` |`,
    `| OS Platform | ${hardwareProfile.osPlatform ? `\`${hardwareProfile.osPlatform}${hardwareProfile.osPlatformVersion ? ` ${hardwareProfile.osPlatformVersion}` : ''}\`` : 'Not exposed'} |`,
    `| CPU Architecture | ${hardwareProfile.cpuArchitecture ? `\`${hardwareProfile.cpuArchitecture}${hardwareProfile.cpuBitness ? ` (${hardwareProfile.cpuBitness}-bit)` : ''}\`` : 'Not exposed'} |`,
    `| \`navigator.deviceMemory\` | ${hardwareProfile.deviceMemoryGb !== null ? `${hardwareProfile.deviceMemoryGb} GB` : 'Not exposed'} |`,
    `| \`navigator.hardwareConcurrency\` | ${hardwareProfile.hardwareConcurrency !== null ? `${hardwareProfile.hardwareConcurrency} threads` : 'Not exposed'} |`,
    `| GPU Adapter (\`${hardwareProfile.gpuBackend || (hardwareProfile.webgpuSupported ? 'webgpu' : 'unavailable')}\`) | \`${gpuLabel.replace(/\|/g, '/')}\`${hardwareProfile.gpuMaxBufferSizeMb !== null && hardwareProfile.gpuMaxBufferSizeMb !== undefined ? ` (maxBuffer: ${hardwareProfile.gpuMaxBufferSizeMb} MB, fallbackAdapter: ${hardwareProfile.isFallbackAdapter ?? 'N/A'})` : ''} |`,
    `| Display & Vsync Budget | ${hardwareProfile.screenResolution || 'Unknown'} @ ${hardwareProfile.devicePixelRatio ?? 1}x DPR · ~${refreshHz} Hz (${vsyncMs} ms frame budget; severe > ${severeDropMs} ms) |`,
    `| WebNN (\`navigator.ml\`) | ${hardwareProfile.webnnAvailable ? 'Present' : 'Absent'} |`,
    `| WASM Fixed Linear Pool | ${(hardwareProfile.wasmPoolBytes / 1024).toFixed(0)} KB (${hardwareProfile.wasmPages} pages, 0 dynamic allocs in loop) |`,
    `| JS Heap (Start -> End) | ${hardwareProfile.jsHeapStartMb !== null ? `${hardwareProfile.jsHeapStartMb} MB -> ${hardwareProfile.jsHeapEndMb} MB (Δ ${hardwareProfile.heapDeltaMb} MB)` : 'Not exposed'} |`,
    `| BSL Vector Avatar Active | ${hardwareProfile.bslAvatarActiveDuringRun ? 'Yes (60 FPS procedural skeleton)' : 'No'} |`,
    ``,
    `## 2. Concurrent Vector Simulation + On-Device Inference Contention`,
    `- **Dynamic Vsync Budget**: \`${vsyncMs} ms\` (~${refreshHz} Hz) · **Severe Frame Drop Threshold (>1.15× vsync)**: \`>${severeDropMs} ms\``,
    `- **Phase A (Baseline)**: ${pA.durationMs} ms of pure vector physics + BSL avatar (zero AI activity)`,
    `- **Phase B (Concurrent)**: ${pB.durationMs} ms concurrent workload (\`${pB.workloadLabel}\`)`,
    `- **Phase C (Recovery)**: ${pC.durationMs} ms post-inference compositor & GC recovery`,
    overlapLine,
    ``,
    `| Phase | Samples | Mean (ms) | p95 (ms) | p99 (ms) | Max Active (ms) | Max Raw (ms) | Hidden / Vis | Raw Overruns (>${vsyncMs}ms) | Severe Drops (>${severeDropMs}ms) | Est. FPS | VM Compute Mean (ms) |`,
    `|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|`,
    `| Phase A (Baseline) | ${pA.stats.sampleCount} | ${fmtMetric(pA.stats.meanMs)} | ${fmtMetric(pA.stats.p95Ms)} | ${fmtMetric(pA.stats.p99Ms)} | ${fmtMetric(pA.stats.maxActiveFrameMs)} | ${fmtMetric(pA.stats.maxMs)} | ${formatVisibility(pA.stats)} | ${formatPhaseOverruns(pA.stats)} | ${formatSevereDrops(pA.stats)} | ${fmtMetric(pA.stats.estimatedFps)} | ${fmtMetric(pA.stats.meanComputeMs)} |`,
    `| Phase B (Concurrent) | ${pB.stats.sampleCount} | ${fmtMetric(pB.stats.meanMs)} | ${fmtMetric(pB.stats.p95Ms)} | ${fmtMetric(pB.stats.p99Ms)} | ${fmtMetric(pB.stats.maxActiveFrameMs)} | ${fmtMetric(pB.stats.maxMs)} | ${formatVisibility(pB.stats)} | ${formatPhaseOverruns(pB.stats)} | ${formatSevereDrops(pB.stats)} | ${fmtMetric(pB.stats.estimatedFps)} | ${fmtMetric(pB.stats.meanComputeMs)} |`,
    `| Phase C (Recovery) | ${pC.stats.sampleCount} | ${fmtMetric(pC.stats.meanMs)} | ${fmtMetric(pC.stats.p95Ms)} | ${fmtMetric(pC.stats.p99Ms)} | ${fmtMetric(pC.stats.maxActiveFrameMs)} | ${fmtMetric(pC.stats.maxMs)} | ${formatVisibility(pC.stats)} | ${formatPhaseOverruns(pC.stats)} | ${formatSevereDrops(pC.stats)} | ${fmtMetric(pC.stats.estimatedFps)} | ${fmtMetric(pC.stats.meanComputeMs)} |`,
    ``,
    `- **Phase B Contention Deltas vs Baseline**: \`Δmean = ${fmtSignedDelta(deltas.phaseBMeanMsDelta, 'ms')}\`, \`Δp95 = ${fmtSignedDelta(deltas.phaseBP95MsDelta, 'ms')}\`, \`Δp99 = ${fmtSignedDelta(deltas.phaseBP99MsDelta, 'ms')}\`, \`ΔmaxActive = ${fmtSignedDelta(deltas.phaseBMaxActiveFrameMsDelta, 'ms')}\`, \`ΔrawOverruns = ${fmtSignedDelta(deltas.phaseBRawOverrunDelta ?? deltas.phaseBOverBudgetFrameDelta)}\`, \`ΔsevereDrops = ${fmtSignedDelta(deltas.phaseBSevereDropDelta)}\``,
    `- **Phase C Recovery Delta vs Baseline**: \`Δmean = ${fmtSignedDelta(deltas.phaseCMeanMsDelta, 'ms')}\`, \`Δp95 = ${fmtSignedDelta(deltas.phaseCP95MsDelta, 'ms')}\`, \`Δp99 = ${fmtSignedDelta(deltas.phaseCP99MsDelta, 'ms')}\`, \`ΔmaxActive = ${fmtSignedDelta(deltas.phaseCMaxActiveFrameMsDelta, 'ms')}\``,
    `- **Session Clone Latency**: ${promptApiStatus.cloneLatencyMs !== null ? `${promptApiStatus.cloneLatencyMs} ms (clone.destroy() cleanly executed: ${promptApiStatus.cloneDestroyedCleanly})` : 'N/A (Prompt API session inactive)'}`,
    ``,
    `## 3. Context Window & Multi-Turn Socratic Checkpoint Telemetry`,
    `- \`session.contextWindow ?? inputQuota\`: ${contextQuotaTrace.inputQuota !== null ? contextQuotaTrace.inputQuota : 'N/A'}`,
    `- Final \`session.contextUsage ?? inputUsage\`: ${contextQuotaTrace.finalInputUsage !== null ? contextQuotaTrace.finalInputUsage : 'N/A'}`,
    `- \`contextoverflow\` / \`quotaoverflow\` Events Fired: ${contextQuotaTrace.totalQuotaOverflows}`,
    `- Mean Time-To-First-Token (TTFT): ${contextQuotaTrace.meanTtftMs !== null ? `${contextQuotaTrace.meanTtftMs} ms` : 'N/A'}`,
    ``,
    `| Turn | Role | Prompt Bytes | Output Bytes | TTFT (ms) | Duration (ms) | Context Usage | quotaOverflowCount | Valid |`,
    `|---:|---|---:|---:|---:|---:|---:|---:|---|`,
    ...contextQuotaTrace.turns.map(
      (t) =>
        `| ${t.turn} | \`${t.promptRole}\` | ${t.promptBytes} | ${t.outputBytes} | ${t.ttftMs} | ${t.durationMs} | ${t.inputUsage !== null ? `${t.inputUsage}/${t.inputQuota ?? '?'}` : 'N/A'} | ${getTurnQuotaOverflowCount(t)} | ${t.validOutput ? 'PASS' : 'WARN'} |`
    ),
    ``,
    `## 4. Token & Byte Compression: Homoiconic \`.ast\` vs Verbose JSON vs Binary \`.astb\``,
    `| Representation | UTF-8 Bytes | Tokens (Measured / Est.) | Valid Parse | Savings vs Verbose JSON |`,
    `|---|---:|---:|---|---|`,
    `| Homoiconic \`.ast\` (${compressionComparison.astLines} lines) | ${compressionComparison.astBytes} B | ${compressionComparison.astMeasuredTokens ?? compressionComparison.astEstimatedTokens} ${compressionComparison.astMeasuredTokens !== null ? '(Nano tokenizer)' : '(est.)'} | ${compressionComparison.astValid ? 'PASS' : 'FAIL'} | ${compressionComparison.astVsJsonByteSavingsPct}% bytes / ${compressionComparison.astVsJsonTokenSavingsPct}% tokens |`,
    `| Verbose JSON Schema | ${compressionComparison.jsonBytes} B | ${compressionComparison.jsonMeasuredTokens ?? compressionComparison.jsonEstimatedTokens} ${compressionComparison.jsonMeasuredTokens !== null ? '(Nano tokenizer)' : '(est.)'} | ${compressionComparison.jsonValid ? 'PASS' : 'FAIL'} | Baseline (0%) |`,
    `| Pre-compiled \`.astb\` Bytecode | ${compressionComparison.astbBytes} B | N/A (Zero-copy binary) | ${compressionComparison.astbValid ? 'PASS' : 'FAIL'} | ${compressionComparison.astbVsJsonByteSavingsPct}% bytes |`,
    ``,
    `## 5. WebMCP (\`document.modelContext\`) Live Tool & Actuation Benchmark`,
    `- **WebMCP Surface**: \`${webmcpBenchmark.surface}\` (Mode: \`${webmcpBenchmark.registrationMode}\`)`,
    `- **Registered Tools (${webmcpBenchmark.toolsCount})**: \`${webmcpBenchmark.toolNames.join('`, `')}\``,
    `- **\`ast_read_state\` Round-Trip**: ${webmcpBenchmark.readLatencyMs} ms`,
    `- **\`ast_set_var\` Round-Trip**: ${webmcpBenchmark.setVarLatencyMs} ms (\`[min, max]\` clamping verified on \`${webmcpBenchmark.sampleVarTested}\`: ${webmcpBenchmark.clampingVerified ? 'PASS' : 'FAIL'}${clampTraceText})`,
    `- **\`ast_dispatch_action\` 4-Slot Tuple Round-Trip**: ${webmcpBenchmark.dispatchLatencyMs} ms`,
    `- **Compact MCP JSON vs Raw SVG DOM**: ${webmcpBenchmark.mcpPayloadBytes} B vs ${webmcpBenchmark.rawSvgBytes} B (**${webmcpBenchmark.domPayloadReductionPct}% smaller payload**)`,
    ``,
    ...(validation.errors.length > 0 || validation.warnings.length > 0
      ? [
          `## 6. Telemetry Validation Findings`,
          ...validation.errors.map((e) => `- **ERROR**: ${e}`),
          ...validation.warnings.map((w) => `- **WARN**: ${w}`),
          ``,
        ]
      : []),
    `---`,
    `*Captured locally in zero-egress air-gapped telemetry mode via EdgeLearningEngineDB.*`,
  ];

  return lines.join('\n');
}

export async function saveEppTelemetryDossier(dossier: EppTelemetryDossier): Promise<void> {
  await putAppStateRecord(EPP_DOSSIER_STATE_KEY, JSON.stringify(dossier));
}

export async function loadLastEppTelemetryDossier(): Promise<EppTelemetryDossier | null> {
  try {
    const records = await getAllAppStateRecords();
    const match = records.find((r) => r.key === EPP_DOSSIER_STATE_KEY);
    if (!match || !match.value) return null;
    const parsed = JSON.parse(match.value) as EppTelemetryDossier;
    if (parsed?.contextQuotaTrace?.turns && Array.isArray(parsed.contextQuotaTrace.turns)) {
      parsed.contextQuotaTrace.turns = parsed.contextQuotaTrace.turns.map((t) => {
        const normalized: QuotaTurnMetric = {
          ...t,
          quotaOverflowCount: getTurnQuotaOverflowCount(t),
        };
        delete normalized.quotaoverflowCount;
        return normalized;
      });
    }
    return parsed;
  } catch {
    return null;
  }
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined') return;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Safe fallback if headless
  }
}

/**
 * Executes the full 3-phase Chrome Built-in AI & WebMCP Field Contention Suite against the active simulation.
 */
export async function runEppContentionSuite(options: {
  transport: EppBenchTransport;
  sceneId: string;
  onProgress?: (progress: EppBenchProgress) => void;
  phaseADurationMs?: number;
  phaseCDurationMs?: number;
}): Promise<EppTelemetryDossier> {
  const {
    transport,
    sceneId,
    onProgress,
    phaseADurationMs = 3000,
    phaseCDurationMs = 2000,
  } = options;

  const nav = typeof navigator !== 'undefined' ? (navigator as any) : {};
  const lm = getNativeLanguageModelApi();
  const availability = await queryLanguageModelAvailability(lm);
  const wasBslActive = getBslEnabled();
  const heapStartMb = getJsHeapMb();

  onProgress?.({
    phase: 'init',
    pct: 5,
    label: `Probing hardware, display refresh & Prompt API (${availability})...`,
  });

  const hostHardware = await probeHostHardwareProfile();
  const vsyncBudgetMs = hostHardware.vsyncBudgetMs;
  const severeDropThresholdMs = round2(vsyncBudgetMs * 1.15);

  // Drive BSL procedural avatar concurrently alongside simulation physics, then restore prior state cleanly
  let bslDrivenForBench = wasBslActive;
  if (!wasBslActive) {
    setBslEnabled(true);
    bslDrivenForBench = true;
  }
  broadcastBslSpeech({
    subtitle: 'Benchmarking 60 FPS vector kinematics and on-device telemetry.',
    isSpeaking: true,
  });

  let phaseABaseline: EppContentionPhaseMetrics;
  let phaseBConcurrent: EppContentionPhaseMetrics;
  let phaseCRecovery: EppContentionPhaseMetrics;

  let activeTier: EppTelemetryDossier['promptApiStatus']['activeTier'] = 'tier3-deterministic-ast';
  let cloneLatencyMs: number | null = null;
  let cloneDestroyedCleanly = false;
  let constraintSchemaUsed = false;

  const turns: QuotaTurnMetric[] = [];
  let totalQuotaOverflows = 0;
  let finalInputQuota: number | null = null;
  let finalInputUsage: number | null = null;
  let liveSessionForTokenizer: any = null;

  try {
    // =========================================================================
    // PHASE A: 3000 ms Baseline (Zero AI Activity)
    // =========================================================================
    onProgress?.({
      phase: 'phase-a',
      pct: 15,
      label: `Phase A (Baseline): Capturing ${Math.round(phaseADurationMs / 1000)}s of pure ${hostHardware.estimatedRefreshHz}Hz physics + BSL...`,
    });

    const aStart = nowMs();
    await transport.startProfCapture();
    await sleep(phaseADurationMs);
    const aCap = await transport.stopProfCapture(vsyncBudgetMs);
    phaseABaseline = {
      durationMs: Math.round(nowMs() - aStart),
      stats: normalizePhaseStats(aCap.stats, vsyncBudgetMs),
      activeMetrics: aCap.activeMetrics,
      workloadLabel: `Pure ${hostHardware.estimatedRefreshHz}Hz (${vsyncBudgetMs}ms) vector + BSL kinematics (Zero AI)`,
    };

    // Snapshot live simulation telemetry for multi-turn drill payload
    const liveSnapshot: EngineStateSummary | null = await transport.mcpTransport.readState(false);
    const ledgerSummary = liveSnapshot?.ledgers?.length
      ? liveSnapshot.ledgers
          .map((l) => `${l.id}=${l.total.toFixed(2)}${l.unit || ''}`)
          .join(', ')
      : 'none';
    const goalSummary = liveSnapshot?.checkpointGoals?.length
      ? liveSnapshot.checkpointGoals
          .map((g) => `${g.title}[passed=${g.passed},expr=${g.passExpr || 'none'}]`)
          .join('; ')
      : 'none';

    const compactStateToken = `(:state :scene "${sceneId}" :t ${(liveSnapshot?.t ?? 0).toFixed(2)} :vars ${JSON.stringify(liveSnapshot?.vars || {})} :ledger "${ledgerSummary}" :goals "${goalSummary}")`;

    // =========================================================================
    // PHASE B: Concurrent Inference + Socratic Quota Drill
    // =========================================================================
    onProgress?.({
      phase: 'phase-b',
      pct: 45,
      label: `Phase B (Concurrent Inference): Running ${availability === 'readily' || availability === 'available' ? 'Gemini Nano promptStreaming' : 'Tier-2/3 fallback telemetry'}...`,
    });

    const bStart = nowMs();
    await transport.startProfCapture();

    // Track Phase B turn wall-clock span vs concurrent rAF frame ticks
    let phaseBFirstTurnStartOffsetMs: number | null = null;
    let phaseBLastTurnEndOffsetMs: number | null = null;
    let phaseBActiveTurnWallClockMs = 0;
    let phaseBTurnActiveDepth = 0;
    let phaseBTurnSpanActive = false;
    let phaseBRafDuringTurns = 0;
    let phaseBRafDuringActiveTurns = 0;
    let phaseBRafActive = false;
    let phaseBRafId = 0;
    const hasNativeRaf = typeof requestAnimationFrame === 'function';
    if (hasNativeRaf) {
      phaseBRafActive = true;
      const tickPhaseBRaf = () => {
        if (!phaseBRafActive) return;
        if (phaseBTurnSpanActive) phaseBRafDuringTurns++;
        if (phaseBTurnActiveDepth > 0) phaseBRafDuringActiveTurns++;
        phaseBRafId = requestAnimationFrame(tickPhaseBRaf);
      };
      phaseBRafId = requestAnimationFrame(tickPhaseBRaf);
    }
    const stopPhaseBRafProbe = () => {
      phaseBRafActive = false;
      phaseBTurnSpanActive = false;
      phaseBTurnActiveDepth = 0;
      if (phaseBRafId && typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(phaseBRafId); } catch {}
      }
      phaseBRafId = 0;
    };
    const beginTurnTiming = (): { startMs: number; startOffsetMs: number } => {
      const startMs = nowMs();
      const startOffsetMs = round2(Math.max(0, startMs - bStart));
      if (phaseBFirstTurnStartOffsetMs === null) {
        phaseBFirstTurnStartOffsetMs = startOffsetMs;
      }
      phaseBTurnSpanActive = true;
      phaseBTurnActiveDepth++;
      return { startMs, startOffsetMs };
    };
    const endTurnTiming = (
      startMs: number
    ): { durationMs: number; endOffsetMs: number } => {
      const endMs = nowMs();
      const durationMs = round2(Math.max(0, endMs - startMs));
      const endOffsetMs = round2(Math.max(0, endMs - bStart));
      phaseBTurnActiveDepth = Math.max(0, phaseBTurnActiveDepth - 1);
      phaseBActiveTurnWallClockMs += durationMs;
      phaseBLastTurnEndOffsetMs = endOffsetMs;
      return { durationMs, endOffsetMs };
    };

    let workloadLabel = 'Tier-3 Deterministic Socratic + AST Compiler Stress';
    const canTryNativeNano = Boolean(
      lm &&
      (availability === 'readily' ||
        availability === 'available' ||
        ((availability === 'after-download' || availability === 'downloading') && hasUserGrantedAiConsent()))
    );

    let compressionComparison: CompressionComparisonResult;
    try {
      if (canTryNativeNano) {
        let session: any = null;
        const onOverflow = () => {
          totalQuotaOverflows += 1;
        };
        try {
          const systemPrompt =
            'You synthesize compact AST vector cartridges (:scene ...) and concise Socratic nudges grounded in telemetry.';
          try {
            session = await lm.create({
              samplingMode: 'most-predictable',
              initialPrompts: [{ role: 'system', content: systemPrompt }],
              expectedInputs: [{ type: 'text', languages: ['en'] }],
              expectedOutputs: [{ type: 'text', languages: ['en'] }],
            });
          } catch {
            session = await lm.create({
              initialPrompts: [{ role: 'system', content: systemPrompt }],
            });
          }

          if (session && typeof session.addEventListener === 'function') {
            session.addEventListener('contextoverflow', onOverflow);
            session.addEventListener('quotaoverflow', onOverflow);
          }

          activeTier = 'chrome-builtin-nano';
          workloadLabel = 'Gemini Nano streaming + session.clone() + 3-turn Socratic drill';
          liveSessionForTokenizer = session;

          // Turn 1: Streaming 20-line .ast synthesis with JSON Schema responseConstraint
          const turn1Prompt = `Emit a minimal 20-line (:scene :id "bench-spring" ...) Hooke oscillator with :scope and :ledger in field astSExpr. Telemetry: ${compactStateToken}`;
          const t1Win = beginTurnTiming();
          let t1Ttft = 0;
          let t1Output = '';
          try {
            const stream = session.promptStreaming
              ? session.promptStreaming(turn1Prompt, {
                  responseConstraint: AST_SYNTHESIS_RESPONSE_SCHEMA,
                  outputLanguage: 'en',
                })
              : null;
            constraintSchemaUsed = Boolean(stream);
            if (stream) {
              let prev = '';
              for await (const chunk of stream) {
                if (t1Ttft === 0) t1Ttft = round2(nowMs() - t1Win.startMs);
                const str = String(chunk || '');
                const delta = str.startsWith(prev) ? str.slice(prev.length) : str;
                prev = str;
                t1Output += delta;
              }
              if (!t1Output && prev) t1Output = prev;
            } else {
              t1Output = await session.prompt(turn1Prompt, {
                responseConstraint: AST_SYNTHESIS_RESPONSE_SCHEMA,
              });
              constraintSchemaUsed = true;
              t1Ttft = round2(nowMs() - t1Win.startMs);
            }
          } catch {
            // Fallback without responseConstraint if flag variant rejects it
            constraintSchemaUsed = false;
            const fallbackRes = await session.prompt(turn1Prompt);
            t1Output = String(fallbackRes || '');
            t1Ttft = round2(nowMs() - t1Win.startMs);
          }
          const t1End = endTurnTiming(t1Win.startMs);

          const q1 = readSessionQuotaState(session);
          if (q1.inputQuota !== null) finalInputQuota = q1.inputQuota;
          if (q1.inputUsage !== null) finalInputUsage = q1.inputUsage;
          turns.push({
            turn: 1,
            promptRole: 'ast-synthesis',
            promptBytes: getUtf8Bytes(turn1Prompt),
            outputBytes: getUtf8Bytes(t1Output),
            ttftMs: t1Ttft || t1End.durationMs,
            durationMs: t1End.durationMs,
            startOffsetMs: t1Win.startOffsetMs,
            endOffsetMs: t1End.endOffsetMs,
            inputUsage: q1.inputUsage,
            inputQuota: q1.inputQuota,
            quotaOverflowCount: totalQuotaOverflows,
            validOutput: t1Output.includes('scene') || t1Output.includes(':scene'),
          });

          // Measure session.clone() + explicit clone.destroy()
          if (typeof session.clone === 'function') {
            const cloneStart = nowMs();
            const cloned = await session.clone();
            cloneLatencyMs = round2(nowMs() - cloneStart);
            if (cloned && typeof cloned.destroy === 'function') {
              cloned.destroy();
              cloneDestroyedCleanly = true;
            }
          }

          // Turns 2..4: Multi-turn Socratic checkpoint drill
          const drillPrompts: Array<{ role: QuotaTurnMetric['promptRole']; prompt: string }> = [
            {
              role: 'socratic-drill-1',
              prompt: `Turn 1 telemetry ${compactStateToken}. Give one Socratic hint (<20 words) guiding the learner toward the :pass-expr goal.`,
            },
            {
              role: 'socratic-drill-2',
              prompt: `Turn 2 telemetry ${compactStateToken}. Explain how energy/particle conservation stays invariant using one numeric variable.`,
            },
            {
              role: 'socratic-drill-3',
              prompt: `Turn 3 telemetry ${compactStateToken}. Emit one compact (:act :highlight "#stage" :say "...") tuple.`,
            },
          ];

          for (let i = 0; i < drillPrompts.length; i++) {
            const item = drillPrompts[i];
            const dWin = beginTurnTiming();
            let dTtft = 0;
            let dOut = '';
            if (session.promptStreaming) {
              const s = session.promptStreaming(item.prompt);
              let prev = '';
              for await (const chunk of s) {
                if (dTtft === 0) dTtft = round2(nowMs() - dWin.startMs);
                const str = String(chunk || '');
                const delta = str.startsWith(prev) ? str.slice(prev.length) : str;
                prev = str;
                dOut += delta;
              }
              if (!dOut && prev) dOut = prev;
            } else {
              dOut = String(await session.prompt(item.prompt));
              dTtft = round2(nowMs() - dWin.startMs);
            }
            const dEnd = endTurnTiming(dWin.startMs);

            const qTurn = readSessionQuotaState(session);
            if (qTurn.inputQuota !== null) finalInputQuota = qTurn.inputQuota;
            if (qTurn.inputUsage !== null) finalInputUsage = qTurn.inputUsage;
            turns.push({
              turn: i + 2,
              promptRole: item.role,
              promptBytes: getUtf8Bytes(item.prompt),
              outputBytes: getUtf8Bytes(dOut),
              ttftMs: dTtft || dEnd.durationMs,
              durationMs: dEnd.durationMs,
              startOffsetMs: dWin.startOffsetMs,
              endOffsetMs: dEnd.endOffsetMs,
              inputUsage: qTurn.inputUsage,
              inputQuota: qTurn.inputQuota,
              quotaOverflowCount: totalQuotaOverflows,
              validOutput: dOut.trim().length > 0,
            });
          }
        } catch (nanoErr) {
          console.warn('[EPPBench] Native Prompt API invocation failed, dropping to Tier-2/3:', nanoErr);
        } finally {
          if (session) {
            try { session.removeEventListener?.('contextoverflow', onOverflow); } catch {}
            try { session.removeEventListener?.('quotaoverflow', onOverflow); } catch {}
          }
        }
      }

      // Run A/B Compression comparison while live Nano session tokenizer is available
      compressionComparison = await computeAstVsJsonCompression(liveSessionForTokenizer);
      if (liveSessionForTokenizer && typeof liveSessionForTokenizer.destroy === 'function') {
        try { liveSessionForTokenizer.destroy(); } catch {}
        liveSessionForTokenizer = null;
      }

      // Fallback Tier 2 (WebLLM) / Tier 3 (Deterministic AST + Socratic stress) if Nano did not run
      if (turns.length === 0) {
        const memGuard = edgeCognitiveEngine.checkMemoryEligibility();
        if (edgeCognitiveEngine.isReady() && memGuard.isEligible && hasUserGrantedAiConsent()) {
          activeTier = 'webgpu-webllm';
          workloadLabel = 'Tier-2 WebLLM / WebGPU streaming fallback';
          const prompts: Array<{ role: QuotaTurnMetric['promptRole']; prompt: string }> = [
            { role: 'ast-synthesis', prompt: `Synthesize compact 20-line AST for ${sceneId}.` },
            { role: 'socratic-drill-1', prompt: `Telemetry ${compactStateToken}. One Socratic hint?` },
            { role: 'socratic-drill-2', prompt: `Telemetry ${compactStateToken}. Conservation law note?` },
            { role: 'socratic-drill-3', prompt: `Telemetry ${compactStateToken}. Action tuple (:act :seek 0.5).` },
          ];
          for (let idx = 0; idx < prompts.length; idx++) {
            const p = prompts[idx];
            const tWin = beginTurnTiming();
            let ttft = 0;
            let out = '';
            for await (const tok of edgeCognitiveEngine.inferStream(p.prompt)) {
              if (ttft === 0) ttft = round2(nowMs() - tWin.startMs);
              out += tok;
            }
            const tEnd = endTurnTiming(tWin.startMs);
            turns.push({
              turn: idx + 1,
              promptRole: p.role,
              promptBytes: getUtf8Bytes(p.prompt),
              outputBytes: getUtf8Bytes(out),
              ttftMs: ttft || tEnd.durationMs,
              durationMs: tEnd.durationMs,
              startOffsetMs: tWin.startOffsetMs,
              endOffsetMs: tEnd.endOffsetMs,
              inputUsage: null,
              inputQuota: null,
              quotaOverflowCount: 0,
              validOutput: out.trim().length > 0,
            });
          }
        } else {
          activeTier = 'tier3-deterministic-ast';
          workloadLabel = `Tier-3 Deterministic AST/Bytecode Socratic Synthesis (Nano ${availability})`;
          const drillRoles: QuotaTurnMetric['promptRole'][] = [
            'ast-synthesis',
            'socratic-drill-1',
            'socratic-drill-2',
            'socratic-drill-3',
          ];
          for (let idx = 0; idx < drillRoles.length; idx++) {
            const role = drillRoles[idx];
            const promptText =
              role === 'ast-synthesis'
                ? `Synthesize canonical 20-line AST from telemetry ${compactStateToken}`
                : `Socratic drill ${idx} on telemetry ${compactStateToken}`;
            const tWin = beginTurnTiming();
            let outText = '';
            if (role === 'ast-synthesis') {
              parseSExpr(CANONICAL_20_LINE_AST);
              const compiled = compileAstTextToBytecode(CANONICAL_20_LINE_AST);
              decompileBytecodeToScene(compiled);
              outText = CANONICAL_20_LINE_AST;
            } else {
              const res = await edgeCognitiveEngine.infer(promptText);
              outText = res.output;
            }
            const tEnd = endTurnTiming(tWin.startMs);
            turns.push({
              turn: idx + 1,
              promptRole: role,
              promptBytes: getUtf8Bytes(promptText),
              outputBytes: getUtf8Bytes(outText),
              ttftMs: tEnd.durationMs,
              durationMs: tEnd.durationMs,
              startOffsetMs: tWin.startOffsetMs,
              endOffsetMs: tEnd.endOffsetMs,
              inputUsage: null,
              inputQuota: null,
              quotaOverflowCount: 0,
              validOutput: outText.length > 0,
            });
            // Space deterministic turns across ~1.2s so Phase B captures live 60 FPS frames across the turn window
            await sleep(300);
          }
        }
      }
    } finally {
      stopPhaseBRafProbe();
    }

    const bCap = await transport.stopProfCapture(vsyncBudgetMs);
    const phaseBDurationMs = Math.max(1, Math.round(nowMs() - bStart));
    const phaseBStats = normalizePhaseStats(bCap.stats, vsyncBudgetMs);
    const spanTurnWallClockMs =
      phaseBFirstTurnStartOffsetMs !== null && phaseBLastTurnEndOffsetMs !== null
        ? round2(Math.max(0, phaseBLastTurnEndOffsetMs - phaseBFirstTurnStartOffsetMs))
        : 0;
    const turnWallClockMs = round2(Math.max(spanTurnWallClockMs, phaseBActiveTurnWallClockMs));
    const overlapRatio =
      phaseBDurationMs > 0 ? round2(Math.min(1, turnWallClockMs / phaseBDurationMs)) : 0;
    const rafOverlap: PhaseBRafOverlapSummary = {
      turnWallClockStartMs: phaseBFirstTurnStartOffsetMs,
      turnWallClockEndMs: phaseBLastTurnEndOffsetMs,
      turnWallClockMs,
      activeTurnWallClockMs: round2(phaseBActiveTurnWallClockMs),
      phaseWallClockMs: phaseBDurationMs,
      rafFrameCountDuringTurns: phaseBRafDuringTurns,
      rafFrameCountDuringActiveTurns: phaseBRafDuringActiveTurns,
      overlapRatio,
      overlapObserved:
        turnWallClockMs > 0 &&
        (phaseBRafDuringTurns > 0 || (!hasNativeRaf && phaseBStats.sampleCount > 0)),
    };

    phaseBConcurrent = {
      durationMs: phaseBDurationMs,
      stats: phaseBStats,
      activeMetrics: bCap.activeMetrics,
      workloadLabel,
      rafOverlap,
    };

    // =========================================================================
    // PHASE C: 2000 ms Post-Inference Compositor Recovery
    // =========================================================================
    onProgress?.({
      phase: 'phase-c',
      pct: 78,
      label: `Phase C (Recovery): Measuring ${Math.round(phaseCDurationMs / 1000)}s post-inference frame stability & GC recovery...`,
    });

    const cStart = nowMs();
    await transport.startProfCapture();
    await sleep(phaseCDurationMs);
    const cCap = await transport.stopProfCapture(vsyncBudgetMs);
    phaseCRecovery = {
      durationMs: Math.round(nowMs() - cStart),
      stats: normalizePhaseStats(cCap.stats, vsyncBudgetMs),
      activeMetrics: cCap.activeMetrics,
      workloadLabel: 'Post-inference GPU/NPU & GC recovery',
    };

    // =========================================================================
    // WEBMCP ROUND-TRIP ACTUATION BENCHMARK
    // =========================================================================
    onProgress?.({
      phase: 'webmcp',
      pct: 90,
      label: `Measuring WebMCP (${detectWebMcpSurface().surface}) tool latency & DOM payload savings...`,
    });

    const webmcpBenchmark = await runWebMcpBenchmark(
      transport.mcpTransport,
      transport.mcpTools
    );

    const heapEndMb = getJsHeapMb();
    const heapDeltaMb =
      heapStartMb !== null && heapEndMb !== null
        ? round2(heapEndMb - heapStartMb)
        : null;

    const validTtfts = turns.map((t) => t.ttftMs).filter((v) => Number.isFinite(v) && v >= 0);
    const meanTtftMs =
      validTtfts.length > 0
        ? round2(validTtfts.reduce((acc, v) => acc + v, 0) / validTtfts.length)
        : null;

    const deltas = computeContentionDeltas(
      phaseABaseline.stats,
      phaseBConcurrent.stats,
      phaseCRecovery.stats
    );

    const dossier: EppTelemetryDossier = {
      dossierVersion: '1.0.0',
      generatedAtIso: new Date().toISOString(),
      sceneId,
      hardwareProfile: {
        ...hostHardware,
        wasmPoolBytes: cCap.memory.wasmPoolBytes || 458752,
        wasmPages: cCap.memory.wasmPages || 7,
        jsHeapStartMb: heapStartMb,
        jsHeapEndMb: heapEndMb,
        heapDeltaMb,
        bslAvatarActiveDuringRun: bslDrivenForBench,
      },
      promptApiStatus: {
        present: Boolean(lm),
        availability,
        activeTier,
        cloneLatencyMs,
        cloneDestroyedCleanly,
        constraintSchemaUsed,
      },
      contentionPhases: {
        vsyncBudgetMs,
        severeDropThresholdMs,
        phaseABaseline,
        phaseBConcurrent,
        phaseCRecovery,
        deltas,
      },
      contextQuotaTrace: {
        inputQuota: finalInputQuota,
        finalInputUsage,
        totalQuotaOverflows,
        meanTtftMs,
        turns,
      },
      compressionComparison,
      webmcpBenchmark,
    };

    dossier.validation = validateEppTelemetryDossier(dossier);

    onProgress?.({
      phase: 'export',
      pct: 96,
      label: 'Persisting telemetry dossier to EdgeLearningEngineDB...',
    });

    await saveEppTelemetryDossier(dossier);

    onProgress?.({
      phase: 'complete',
      pct: 100,
      label: 'Chrome EPP Contention & WebMCP Telemetry Suite Complete',
    });

    return dossier;
  } finally {
    if (liveSessionForTokenizer && typeof liveSessionForTokenizer.destroy === 'function') {
      try { liveSessionForTokenizer.destroy(); } catch {}
      liveSessionForTokenizer = null;
    }
    // Restore original BSL state if we temporarily enabled it for multi-stream contention
    if (!wasBslActive && getBslEnabled()) {
      setBslEnabled(false);
    }
  }
}
