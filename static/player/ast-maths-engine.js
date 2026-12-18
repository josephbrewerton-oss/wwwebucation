/**
 * static/player/ast-maths-engine.js
 * Standalone, Zero-Dependency, Additive Deterministic Maths & Routing Engine (v1.0.0)
 *
 * Architectural Constitution:
 *   1. Additive / Supplement-First: Does NOT modify .ast/.astb schemas or mutate existing engine modules.
 *      Existing handlers can call ASTMathsEngine alongside current logic via compareWithLegacy()
 *      and gradually delegate once parity is proven.
 *   2. Data / Contract First: Explicit frozen contracts, invariants, and structured outputs.
 *      Zero side effects (NO DOM, NO SVG, NO canvas, NO Web Audio, NO timers, NO UI).
 *   3. Simple Entry Gate First: Explicit `if / else if / else` routing at the entry point using
 *      chip-friendly addition, step, clamp, modulo, and threshold checks. Multi-term / bracketed
 *      (BODMAS) expressions are NEVER parsed here; they only enter an explicit `'complex'` escalation
 *      branch when requested.
 *   4. Pass Out Wide, Keep Handlers Light: Gesture, pointer, keyboard, and frame handlers pass
 *      plain numeric/state snapshots in and receive pure computed outputs back.
 *   5. Zero-GC Friendly: Every box accepts an optional caller-owned `out` scratch object for 60 FPS loops.
 */
(function (global) {
  'use strict';

  // ===========================================================================
  // 1. BEGINNING — EXPLICIT DATA CONTRACTS, LANES, REASONS & INVARIANTS
  // ===========================================================================

  const VERSION = '1.0.0';

  const LANES = Object.freeze({
    ADD: 'add',
    STEP: 'step',
    INDEX: 'index',
    SLIDE: 'slide',
    WRAP: 'wrap',
    CLOCK: 'clock',
    ACCUMULATE: 'accumulate',
    GATE: 'gate',
    MAP: 'map',
    AFFINE: 'affine',
    LEDGER: 'ledger',
    DRAG: 'drag',
    TRACKBALL: 'trackball',
    ROTATE: 'rotate',
    COMPLEX: 'complex',
    BODMAS: 'bodmas'
  });

  const REASONS = Object.freeze({
    OK: 'OK',
    NON_FINITE_INPUT: 'NON_FINITE_INPUT',
    INVALID_REQUEST: 'INVALID_REQUEST',
    UNKNOWN_LANE: 'UNKNOWN_LANE',
    ZERO_SPAN: 'ZERO_SPAN',
    INVALID_COUNT: 'INVALID_COUNT',
    INVALID_DURATION: 'INVALID_DURATION',
    FPS_GATED: 'FPS_GATED',
    COOLDOWN_GATED: 'COOLDOWN_GATED',
    DEADBAND_GATED: 'DEADBAND_GATED',
    OUT_OF_RANGE: 'OUT_OF_RANGE',
    EDGE_NOT_ENTERED: 'EDGE_NOT_ENTERED',
    HOLD_PENDING: 'HOLD_PENDING',
    REQUIRES_COMPLEX_EVALUATOR: 'REQUIRES_COMPLEX_EVALUATOR',
    COMPLEX_EVALUATOR_ERROR: 'COMPLEX_EVALUATOR_ERROR'
  });

  /**
   * Default invariants grounded in inspected AST Player modules:
   * - ast-engine.js: maxFrameDt = 0.05s, fpsGateFactor = 0.94, minSpeedParam = 0.01
   * - ast-binding-runtime.js: bindingMaxDt = 0.1s, simScaleFps = 60, labLogIntervalSec = 0.25
   * - site-gestures-actions.js: holdDelayMs = 160, holdDtMin = 0.001, holdDtMax = 0.05, defaultHoldRateScale = 3.5
   * - site-gestures-input.js: trackballPitchScale = 0.5, pitchMin = -85, pitchMax = 85, maxDecimals = 6
   */
  const INVARIANTS = Object.freeze({
    MAX_FRAME_DT_SEC: 0.05,
    MIN_HOLD_DT_SEC: 0.001,
    MAX_HOLD_DT_SEC: 0.05,
    MAX_BINDING_DT_SEC: 0.1,
    FPS_GATE_FACTOR: 0.94,
    MIN_SPEED_PARAM: 0.01,
    SIM_REFERENCE_FPS: 60,
    HOLD_DELAY_MS: 160,
    DEFAULT_HOLD_RATE_SCALE: 3.5,
    TRACKBALL_PITCH_SCALE: 0.5,
    DEFAULT_PITCH_MIN: -85,
    DEFAULT_PITCH_MAX: 85,
    MAX_PRECISION_DECIMALS: 6,
    DEFAULT_COMPARE_EPSILON: 1e-9
  });

  /**
   * Machine-readable contract catalogue describing input & output shapes per lane.
   * Useful for automated tests, diagnostics, and gradual hook verification.
   */
  const CONTRACTS = Object.freeze({
    addStep: Object.freeze({
      lanes: ['add', 'step'],
      input: '{ value: number, delta: number, min?: number, max?: number, step?: number, snapBase?: number, decimals?: number }',
      output: '{ ok, lane, value, rawValue, deltaApplied, changed, clamped, hitMin, hitMax, boundsSwapped, reason }'
    }),
    slideIndex: Object.freeze({
      lanes: ['index', 'slide'],
      input: '{ count: number, currentIndex?: number, progress?: number, delta?: number, targetIndex?: number }',
      output: '{ ok, lane, index, previousIndex, maxIndex, count, seekT, changed, clamped, atStart, atEnd, reason }'
    }),
    wrap: Object.freeze({
      lanes: ['wrap'],
      input: '{ value: number, delta?: number, min?: number, max?: number, capacity?: number }',
      output: '{ ok, lane, value, rawValue, wrapped, changed, reason }'
    }),
    clock: Object.freeze({
      lanes: ['clock'],
      input: '{ rawDeltaSec: number, progress: number, durationSec: number, speed?: number, speedParam?: number, loop?: boolean, targetFps?: number, realtimeSec?: number, simClock?: number, maxFrameDt?: number }',
      output: '{ ok, lane, gated, deltaSec, clockDelta, realtimeSec, simClock, progress, wrapped, ended, shouldPause, reason }'
    }),
    accumulate: Object.freeze({
      lanes: ['accumulate'],
      input: '{ current: number, dtSec: number, rate?: number, delta?: number, rateScale?: number, min?: number, max?: number, minDt?: number, maxDt?: number, wrap?: boolean }',
      output: '{ ok, lane, value, increment, dtClamped, changed, clamped, wrapped, atTarget, progressRatio, reason }'
    }),
    gate: Object.freeze({
      lanes: ['gate'],
      input: '{ mode: "threshold"|"deadband"|"range"|"throttle"|"edge", ...modeFields }',
      output: '{ ok, lane, mode, pass, branch, value, nextState, reason }'
    }),
    affineMap: Object.freeze({
      lanes: ['map', 'affine'],
      input: '{ value: number, m?: number, c?: number, inMin?: number, inMax?: number, outMin?: number, outMax?: number, clamp?: boolean, invert?: boolean, step?: number, decimals?: number }',
      output: '{ ok, lane, value, ratio, clamped, invertedTrack, reason }'
    }),
    ledger: Object.freeze({
      lanes: ['ledger'],
      input: '{ cursorX: number, trackX: number, trackWidth: number, value: number, maxCap: number }',
      output: '{ ok, lane, segmentX, segmentWidth, nextCursorX, fraction, clamped, reason }'
    }),
    drag: Object.freeze({
      lanes: ['drag'],
      input: '{ axis: "x"|"y"|"xy"|"rotary", svgX, svgY, startX, startY, initTx?, initTy?, initX?, initY?, minX?, maxX?, minY?, maxY?, invert?, relative?, seek?, varMin?, varMax?, initVarVal?, step?, decimals? }',
      output: '{ ok, lane, dx, dy, tx, ty, effectiveX, effectiveY, ratio, value, clampedX, clampedY, reason }'
    }),
    trackball: Object.freeze({
      lanes: ['trackball'],
      input: '{ dx: number, dy: number, startYaw: number, startPitch: number, yawMin?: number, yawMax?: number, pitchMin?: number, pitchMax?: number, yawScale?: number, pitchScale?: number }',
      output: '{ ok, lane, yaw, pitch, yawWrapped, pitchClamped, reason }'
    }),
    rotate: Object.freeze({
      lanes: ['rotate'],
      input: '{ x: number, y: number, cx: number, cy: number, offsetDeg?: number, minDeg?: number, maxDeg?: number, normalize360?: boolean, decimals?: number }',
      output: '{ ok, lane, angleDeg, ratio, clamped, reason }'
    }),
    complex: Object.freeze({
      lanes: ['complex', 'bodmas'],
      input: '{ expr?: string, evaluator?: Function, args?: any[], context?: object }',
      output: '{ ok, lane, value, escalated, reason }'
    })
  });

  // ===========================================================================
  // 2. INTERNAL PRIMITIVE GUARDS (PURE, ZERO ALLOCATION)
  // ===========================================================================

  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function clampNum(v, lo, hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function countStepDecimals(stepVal) {
    if (!isFiniteNum(stepVal) || stepVal <= 0) return 0;
    const str = String(stepVal);
    const dot = str.indexOf('.');
    if (dot < 0) return 0;
    const len = str.length - dot - 1;
    return len > INVARIANTS.MAX_PRECISION_DECIMALS ? INVARIANTS.MAX_PRECISION_DECIMALS : len;
  }

  function roundDecimals(val, decimals) {
    if (!isFiniteNum(decimals) || decimals <= 0) return Math.round(val);
    const d = decimals > INVARIANTS.MAX_PRECISION_DECIMALS
      ? INVARIANTS.MAX_PRECISION_DECIMALS
      : (decimals | 0);
    return Number(val.toFixed(d));
  }

  function failResult(out, lane, reason) {
    const res = out || {};
    res.ok = false;
    res.lane = lane || 'unknown';
    res.value = NaN;
    res.changed = false;
    res.escalated = false;
    res.reason = reason;
    return res;
  }

  // ===========================================================================
  // 3. MIDDLE — SMALL, COMPOSABLE, DETERMINISTIC LANE BOXES
  // ===========================================================================

  /**
   * BOX 1: Bounded / Unbounded Addition & Step Box
   * Matches:
   * - site-gestures-actions.js (stepKey discrete delta + clamp)
   * - site-gestures-input.js (universal key step-primary-var)
   * - ast-3d.js (pitchOffset + deltaPitch clamped to [-85, 85])
   */
  function addStepBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.value)) {
      return failResult(res, LANES.ADD, REASONS.NON_FINITE_INPUT);
    }
    const delta = req.delta === undefined ? 0 : req.delta;
    if (!isFiniteNum(delta)) {
      return failResult(res, LANES.ADD, REASONS.NON_FINITE_INPUT);
    }

    const rawValue = req.value + delta;
    let next = rawValue;

    // Optional snap-to-step (pure additive quantization)
    if (isFiniteNum(req.step) && req.step > 0) {
      const base = isFiniteNum(req.snapBase)
        ? req.snapBase
        : (isFiniteNum(req.min) ? req.min : 0);
      next = base + Math.round((next - base) / req.step) * req.step;
    }

    // Optional explicit bounds check (normalizes inverted min > max and flags it)
    const hasMin = isFiniteNum(req.min);
    const hasMax = isFiniteNum(req.max);
    let lo = hasMin ? req.min : -Infinity;
    let hi = hasMax ? req.max : Infinity;
    let boundsSwapped = false;
    if (hasMin && hasMax && lo > hi) {
      const tmp = lo;
      lo = hi;
      hi = tmp;
      boundsSwapped = true;
    }

    let clamped = false;
    let hitMin = false;
    let hitMax = false;
    if (next < lo) {
      next = lo;
      clamped = true;
      hitMin = true;
    } else if (next > hi) {
      next = hi;
      clamped = true;
      hitMax = true;
    } else {
      hitMin = hasMin && next === lo;
      hitMax = hasMax && next === hi;
    }

    if (isFiniteNum(req.decimals)) {
      next = roundDecimals(next, req.decimals);
    } else if (isFiniteNum(req.step) && req.step > 0) {
      const autoDec = countStepDecimals(req.step);
      if (autoDec > 0) next = roundDecimals(next, autoDec);
    }

    res.ok = true;
    res.lane = req.lane === LANES.STEP ? LANES.STEP : LANES.ADD;
    res.value = next;
    res.rawValue = rawValue;
    res.deltaApplied = next - req.value;
    res.changed = next !== req.value;
    res.clamped = clamped;
    res.hitMin = hitMin;
    res.hitMax = hitMax;
    res.boundsSwapped = boundsSwapped;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 2: Slide / Page Index & Normalized Seek Box
   * Matches:
   * - site-gestures-actions.js (step-slide, goto-slide)
   * - ast-expr.js (nth/pick clamped integer index)
   * - reader-* bidirectional (t <-> vars.page) sync invariant
   *
   * Edge case explicitly handled:
   * - When count === 1, maxIndex is 0 and seekT is 0 (avoids division by zero).
   */
  function slideIndexBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.count) || req.count < 1) {
      return failResult(res, LANES.SLIDE, REASONS.INVALID_COUNT);
    }
    const count = Math.floor(req.count);
    const maxIndex = count - 1;

    // Resolve current index from either explicit currentIndex or normalized progress t
    let previousIndex = 0;
    if (isFiniteNum(req.currentIndex)) {
      previousIndex = clampNum(Math.round(req.currentIndex), 0, maxIndex);
    } else if (isFiniteNum(req.progress)) {
      const rawFromT = Math.floor(req.progress * count);
      previousIndex = clampNum(rawFromT, 0, maxIndex);
    }

    let rawTarget;
    if (isFiniteNum(req.targetIndex)) {
      rawTarget = Math.round(req.targetIndex);
    } else {
      const delta = isFiniteNum(req.delta) ? Math.round(req.delta) : 0;
      rawTarget = previousIndex + delta;
    }

    const index = clampNum(rawTarget, 0, maxIndex);
    const seekT = maxIndex > 0 ? index / maxIndex : 0;

    res.ok = true;
    res.lane = req.lane === LANES.INDEX ? LANES.INDEX : LANES.SLIDE;
    res.index = index;
    res.value = index;
    res.previousIndex = previousIndex;
    res.maxIndex = maxIndex;
    res.count = count;
    res.seekT = seekT;
    res.changed = index !== previousIndex;
    res.clamped = index !== rawTarget;
    res.atStart = index === 0;
    res.atEnd = index === maxIndex;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 3: Modular Wrap Box (Ring Buffers & Cyclic Angles)
   * Matches:
   * - ast-binding-runtime.js (:scope ring buffer `(head + count) % capacity`)
   * - site-gestures-input.js (trackball yaw `(((raw - min) % span) + span) % span + min`)
   * - ast-engine.js (looping timeline wrap `progress % 1.0`)
   */
  function wrapBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.value)) {
      return failResult(res, LANES.WRAP, REASONS.NON_FINITE_INPUT);
    }
    const delta = req.delta === undefined ? 0 : req.delta;
    if (!isFiniteNum(delta)) {
      return failResult(res, LANES.WRAP, REASONS.NON_FINITE_INPUT);
    }

    let min = 0;
    let span;
    if (isFiniteNum(req.capacity)) {
      if (req.capacity <= 0) return failResult(res, LANES.WRAP, REASONS.ZERO_SPAN);
      min = 0;
      span = req.capacity;
    } else {
      min = isFiniteNum(req.min) ? req.min : 0;
      const max = isFiniteNum(req.max) ? req.max : 360;
      span = max - min;
      if (!isFiniteNum(span) || span <= 0) {
        return failResult(res, LANES.WRAP, REASONS.ZERO_SPAN);
      }
    }

    const rawValue = req.value + delta;
    const wrappedVal = ((((rawValue - min) % span) + span) % span) + min;
    const wrapped = rawValue < min || rawValue >= min + span;

    res.ok = true;
    res.lane = LANES.WRAP;
    res.value = wrappedVal;
    res.rawValue = rawValue;
    res.wrapped = wrapped;
    res.changed = wrappedVal !== req.value;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 4A: Frame Clock Step Box
   * Matches: ast-engine.js `tick()` lines 1510-1590
   * Encapsulates: FPS gate -> dt clamp -> realtime accumulator -> progress step + loop/end gate -> simClock.
   */
  function clockStepBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.rawDeltaSec) || !isFiniteNum(req.progress)) {
      return failResult(res, LANES.CLOCK, REASONS.NON_FINITE_INPUT);
    }
    const durationSec = req.durationSec;
    if (!isFiniteNum(durationSec) || durationSec <= 0) {
      return failResult(res, LANES.CLOCK, REASONS.INVALID_DURATION);
    }

    const targetFps = isFiniteNum(req.targetFps) ? req.targetFps : 60;
    const fpsFactor = isFiniteNum(req.fpsGateFactor) ? req.fpsGateFactor : INVARIANTS.FPS_GATE_FACTOR;
    const speed = isFiniteNum(req.speed) ? req.speed : 1.0;
    const rawSpeedParam = isFiniteNum(req.speedParam) ? req.speedParam : 1.0;
    const speedParam = rawSpeedParam < INVARIANTS.MIN_SPEED_PARAM ? INVARIANTS.MIN_SPEED_PARAM : rawSpeedParam;
    const maxFrameDt = isFiniteNum(req.maxFrameDt) && req.maxFrameDt > 0 ? req.maxFrameDt : INVARIANTS.MAX_FRAME_DT_SEC;
    const realtimePrev = isFiniteNum(req.realtimeSec) ? req.realtimeSec : 0;
    const simClockPrev = isFiniteNum(req.simClock) ? req.simClock : 0;
    const loop = Boolean(req.loop);

    // Explicit IF / THEN / ELSE FPS throttle gate (mirrors ast-engine.js line 1514)
    if (targetFps > 0 && targetFps < 60) {
      const minIntervalSec = (1.0 / targetFps) * fpsFactor;
      if (req.rawDeltaSec < minIntervalSec) {
        res.ok = true;
        res.lane = LANES.CLOCK;
        res.gated = true;
        res.deltaSec = 0;
        res.clockDelta = 0;
        res.realtimeSec = realtimePrev;
        res.simClock = simClockPrev;
        res.progress = req.progress;
        res.value = req.progress;
        res.wrapped = false;
        res.ended = false;
        res.shouldPause = false;
        res.changed = false;
        res.escalated = false;
        res.reason = REASONS.FPS_GATED;
        return res;
      }
    }

    const deltaSec = clampNum(req.rawDeltaSec, 0, maxFrameDt);
    const realtimeSec = realtimePrev + deltaSec;
    const clockDelta = deltaSec * speedParam * speed;
    const simClock = simClockPrev + clockDelta;

    let nextProgress = req.progress + (deltaSec / durationSec) * speed;
    let wrapped = false;
    let ended = false;
    let shouldPause = false;

    if (nextProgress >= 1.0) {
      if (loop) {
        nextProgress = nextProgress % 1.0;
        wrapped = true;
      } else {
        nextProgress = 1.0;
        ended = true;
        shouldPause = true;
      }
    } else if (nextProgress < 0) {
      if (loop) {
        nextProgress = ((nextProgress % 1.0) + 1.0) % 1.0;
        wrapped = true;
      } else {
        nextProgress = 0;
      }
    }

    res.ok = true;
    res.lane = LANES.CLOCK;
    res.gated = false;
    res.deltaSec = deltaSec;
    res.clockDelta = clockDelta;
    res.realtimeSec = realtimeSec;
    res.simClock = simClock;
    res.progress = nextProgress;
    res.value = nextProgress;
    res.wrapped = wrapped;
    res.ended = ended;
    res.shouldPause = shouldPause;
    res.changed = nextProgress !== req.progress || deltaSec > 0;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 4B: Time-Stepped Accumulator Box
   * Matches:
   * - site-gestures-actions.js (`_applyContinuousGestureStep`: `rate * dt` or `delta * dt * 3.5`)
   * - ast-binding-runtime.js (checkpoint `:hold-duration` timer + `_labLogClock += dt`)
   */
  function accumulateBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.current) || !isFiniteNum(req.dtSec)) {
      return failResult(res, LANES.ACCUMULATE, REASONS.NON_FINITE_INPUT);
    }

    const minDt = isFiniteNum(req.minDt) ? req.minDt : 0;
    const maxDt = isFiniteNum(req.maxDt) ? req.maxDt : INVARIANTS.MAX_FRAME_DT_SEC;
    const dtClamped = clampNum(req.dtSec, minDt, maxDt);

    let increment;
    if (isFiniteNum(req.rate)) {
      increment = req.rate * dtClamped;
    } else if (isFiniteNum(req.delta)) {
      const rateScale = isFiniteNum(req.rateScale) ? req.rateScale : INVARIANTS.DEFAULT_HOLD_RATE_SCALE;
      increment = req.delta * dtClamped * rateScale;
    } else {
      increment = dtClamped;
    }

    const rawNext = req.current + increment;
    let next = rawNext;
    let clamped = false;
    let wrapped = false;

    const hasMin = isFiniteNum(req.min);
    const hasMax = isFiniteNum(req.max);
    if (req.wrap && hasMin && hasMax && req.max > req.min) {
      const span = req.max - req.min;
      next = ((((rawNext - req.min) % span) + span) % span) + req.min;
      wrapped = rawNext < req.min || rawNext >= req.max;
    } else {
      if (hasMin && next < req.min) {
        next = req.min;
        clamped = true;
      }
      if (hasMax && next > req.max) {
        next = req.max;
        clamped = true;
      }
    }

    const atTarget = hasMax ? next >= req.max : false;
    const progressRatio = (hasMax && req.max > (hasMin ? req.min : 0))
      ? clampNum((next - (hasMin ? req.min : 0)) / (req.max - (hasMin ? req.min : 0)), 0, 1)
      : 0;

    res.ok = true;
    res.lane = LANES.ACCUMULATE;
    res.value = next;
    res.increment = increment;
    res.dtClamped = dtClamped;
    res.changed = next !== req.current;
    res.clamped = clamped;
    res.wrapped = wrapped;
    res.atTarget = atTarget;
    res.progressRatio = progressRatio;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 5: Explicit IF / THEN / ELSE Numeric & State Gate Box
   * Modes:
   * - 'threshold': value >= threshold (or <= / > / < via `op`), optional `thenValue`/`elseValue`
   * - 'deadband': |x - lastX| >= minStepX || |y - lastY| >= minStepY (ast-binding-runtime.js :scope)
   * - 'range': min <= value <= max (site-gestures-input.js set-primary-var)
   * - 'throttle': (now - lastAt) >= cooldownMs (raycast 120ms, drag tone 45ms, hold delay 160ms)
   * - 'edge': enter-edge trigger (ast-binding-runtime.js `whenFn` edge === 'enter')
   */
  function gateBox(req, out) {
    const res = out || {};
    if (!req || typeof req.mode !== 'string') {
      return failResult(res, LANES.GATE, REASONS.INVALID_REQUEST);
    }

    const mode = req.mode;
    let pass = false;
    let value = req.value;
    let nextState = req.prevState;
    let reason = REASONS.OK;

    if (mode === 'threshold') {
      if (!isFiniteNum(req.value) || !isFiniteNum(req.threshold)) {
        return failResult(res, LANES.GATE, REASONS.NON_FINITE_INPUT);
      }
      const op = req.op || '>=';
      if (op === '>=') pass = req.value >= req.threshold;
      else if (op === '>') pass = req.value > req.threshold;
      else if (op === '<=') pass = req.value <= req.threshold;
      else if (op === '<') pass = req.value < req.threshold;
      else if (op === '===') pass = req.value === req.threshold;
      else return failResult(res, LANES.GATE, REASONS.INVALID_REQUEST);

      value = pass
        ? (req.thenValue !== undefined ? req.thenValue : req.value)
        : (req.elseValue !== undefined ? req.elseValue : req.value);
    } else if (mode === 'deadband') {
      if (!isFiniteNum(req.x) || !isFiniteNum(req.lastX)) {
        return failResult(res, LANES.GATE, REASONS.NON_FINITE_INPUT);
      }
      const minStepX = isFiniteNum(req.minStepX) ? req.minStepX : 0;
      const dx = Math.abs(req.x - req.lastX);
      let passY = false;
      if (isFiniteNum(req.y) && isFiniteNum(req.lastY)) {
        const minStepY = isFiniteNum(req.minStepY) ? req.minStepY : 0;
        passY = Math.abs(req.y - req.lastY) >= minStepY;
      }
      pass = dx >= minStepX || passY;
      value = pass ? req.x : req.lastX;
      if (!pass) reason = REASONS.DEADBAND_GATED;
    } else if (mode === 'range') {
      if (!isFiniteNum(req.value) || !isFiniteNum(req.min) || !isFiniteNum(req.max)) {
        return failResult(res, LANES.GATE, REASONS.NON_FINITE_INPUT);
      }
      const lo = req.min <= req.max ? req.min : req.max;
      const hi = req.min <= req.max ? req.max : req.min;
      pass = req.value >= lo && req.value <= hi;
      value = pass ? req.value : (req.elseValue !== undefined ? req.elseValue : req.value);
      if (!pass) reason = REASONS.OUT_OF_RANGE;
    } else if (mode === 'throttle') {
      if (!isFiniteNum(req.now) || !isFiniteNum(req.cooldown)) {
        return failResult(res, LANES.GATE, REASONS.NON_FINITE_INPUT);
      }
      const lastAt = isFiniteNum(req.lastAt) ? req.lastAt : -Infinity;
      const elapsed = req.now - lastAt;
      pass = req.strictGreater ? elapsed > req.cooldown : elapsed >= req.cooldown;
      value = elapsed;
      nextState = pass ? req.now : lastAt;
      if (!pass) reason = REASONS.COOLDOWN_GATED;
    } else if (mode === 'edge') {
      const cond = Boolean(req.condition);
      const wasActive = Boolean(req.prevState);
      if (!cond) {
        pass = false;
        nextState = false;
        reason = REASONS.EDGE_NOT_ENTERED;
      } else if (wasActive) {
        pass = false;
        nextState = true;
        reason = REASONS.EDGE_NOT_ENTERED;
      } else {
        pass = true;
        nextState = true;
      }
      value = pass ? (req.thenValue !== undefined ? req.thenValue : 1) : (req.elseValue !== undefined ? req.elseValue : 0);
    } else {
      return failResult(res, LANES.GATE, REASONS.INVALID_REQUEST);
    }

    res.ok = true;
    res.lane = LANES.GATE;
    res.mode = mode;
    res.pass = pass;
    res.branch = pass ? 'then' : 'else';
    res.value = value;
    res.nextState = nextState;
    res.changed = pass;
    res.escalated = false;
    res.reason = reason;
    return res;
  }

  /**
   * BOX 6A: Single-Pass Linear / Affine Map Box
   * Matches:
   * - astMathCompiler.ts & ast-binding-runtime.js (`m * t + c`)
   * - ast-binding-runtime.js (`:scope` linear normalization to SVG coordinates)
   * - ast-expr.js (`AstMath.map` / `AstMath.lerp`)
   */
  function affineMapBox(req, out) {
    const res = out || {};
    if (!req || !isFiniteNum(req.value)) {
      return failResult(res, LANES.MAP, REASONS.NON_FINITE_INPUT);
    }

    // Fast path 1: Direct affine `m * value + c`
    if (isFiniteNum(req.m) || isFiniteNum(req.c)) {
      const m = isFiniteNum(req.m) ? req.m : 1;
      const c = isFiniteNum(req.c) ? req.c : 0;
      let val = m * req.value + c;
      let clamped = false;
      if (req.clamp && isFiniteNum(req.outMin) && isFiniteNum(req.outMax)) {
        const lo = Math.min(req.outMin, req.outMax);
        const hi = Math.max(req.outMin, req.outMax);
        const cVal = clampNum(val, lo, hi);
        clamped = cVal !== val;
        val = cVal;
      }
      if (isFiniteNum(req.decimals)) val = roundDecimals(val, req.decimals);

      res.ok = true;
      res.lane = LANES.AFFINE;
      res.value = val;
      res.ratio = req.value;
      res.clamped = clamped;
      res.invertedTrack = false;
      res.changed = true;
      res.escalated = false;
      res.reason = REASONS.OK;
      return res;
    }

    // Fast path 2: Range map [inMin, inMax] -> [outMin, outMax]
    const inMin = isFiniteNum(req.inMin) ? req.inMin : 0;
    const inMax = isFiniteNum(req.inMax) ? req.inMax : 1;
    const outMin = isFiniteNum(req.outMin) ? req.outMin : 0;
    const outMax = isFiniteNum(req.outMax) ? req.outMax : 1;
    const inSpan = inMax - inMin;
    if (inSpan === 0) {
      return failResult(res, LANES.MAP, REASONS.ZERO_SPAN);
    }

    const invertedTrack = inMin > inMax;
    let ratio = (req.value - inMin) / inSpan;
    let clamped = false;
    if (req.clamp !== false) {
      const cRatio = clampNum(ratio, 0, 1);
      clamped = cRatio !== ratio;
      ratio = cRatio;
    }
    if (req.invert) ratio = 1 - ratio;

    let mapped = outMin + ratio * (outMax - outMin);
    if (isFiniteNum(req.step) && req.step > 0) {
      mapped = outMin + Math.round((mapped - outMin) / req.step) * req.step;
      const loOut = Math.min(outMin, outMax);
      const hiOut = Math.max(outMin, outMax);
      mapped = clampNum(mapped, loOut, hiOut);
    }

    if (isFiniteNum(req.decimals)) {
      mapped = roundDecimals(mapped, req.decimals);
    } else if (isFiniteNum(req.step) && req.step > 0) {
      const dec = countStepDecimals(req.step);
      if (dec > 0) mapped = roundDecimals(mapped, dec);
    }

    res.ok = true;
    res.lane = LANES.MAP;
    res.value = mapped;
    res.ratio = ratio;
    res.clamped = clamped;
    res.invertedTrack = invertedTrack;
    res.changed = true;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 6B: Stacked Ledger Segment Box
   * Matches: ast-binding-runtime.js lines 343-358 (`:ledger` stacked bar accumulation)
   */
  function ledgerSegmentBox(req, out) {
    const res = out || {};
    if (
      !req ||
      !isFiniteNum(req.cursorX) ||
      !isFiniteNum(req.trackX) ||
      !isFiniteNum(req.trackWidth) ||
      !isFiniteNum(req.value) ||
      !isFiniteNum(req.maxCap)
    ) {
      return failResult(res, LANES.LEDGER, REASONS.NON_FINITE_INPUT);
    }
    if (req.maxCap <= 0 || req.trackWidth < 0) {
      return failResult(res, LANES.LEDGER, REASONS.ZERO_SPAN);
    }

    const safeVal = req.value > 0 ? req.value : 0;
    const rawFrac = safeVal / req.maxCap;
    const fraction = rawFrac > 1 ? 1 : rawFrac;
    const desiredW = fraction * req.trackWidth;
    const remainingW = Math.max(0, (req.trackX + req.trackWidth) - req.cursorX);
    const segmentWidth = clampNum(desiredW, 0, remainingW);
    const nextCursorX = req.cursorX + segmentWidth;

    res.ok = true;
    res.lane = LANES.LEDGER;
    res.segmentX = req.cursorX;
    res.segmentWidth = segmentWidth;
    res.nextCursorX = nextCursorX;
    res.value = nextCursorX;
    res.fraction = fraction;
    res.clamped = segmentWidth !== desiredW || rawFrac > 1;
    res.changed = segmentWidth > 0;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 7A: Generic 1D/2D Drag Offload Box (Pass Out Wide, Keep Handlers Light)
   * Matches: site-gestures-input.js `handleGenericDrag` lines 1093-1215
   * Pure math only — caller applies SVG `transform`, writes engine vars, and plays tones.
   */
  function dragOffloadBox(req, out) {
    const res = out || {};
    if (
      !req ||
      !isFiniteNum(req.svgX) || !isFiniteNum(req.svgY) ||
      !isFiniteNum(req.startX) || !isFiniteNum(req.startY)
    ) {
      return failResult(res, LANES.DRAG, REASONS.NON_FINITE_INPUT);
    }

    const axis = req.axis || 'xy';
    const initTx = isFiniteNum(req.initTx) ? req.initTx : 0;
    const initTy = isFiniteNum(req.initTy) ? req.initTy : 0;
    const initX = isFiniteNum(req.initX) ? req.initX : 0;
    const initY = isFiniteNum(req.initY) ? req.initY : 0;
    const minX = isFiniteNum(req.minX) ? req.minX : 0;
    const maxX = isFiniteNum(req.maxX) ? req.maxX : 800;
    const minY = isFiniteNum(req.minY) ? req.minY : 0;
    const maxY = isFiniteNum(req.maxY) ? req.maxY : 480;
    const invert = Boolean(req.invert);
    const relative = Boolean(req.relative);
    const seek = Boolean(req.seek);

    const dx = req.svgX - req.startX;
    const dy = req.svgY - req.startY;

    let tx = initTx + (axis !== 'y' ? dx : 0);
    let ty = initTy + (axis !== 'x' ? dy : 0);
    let effectiveX = tx;
    let effectiveY = ty;
    let clampedX = false;
    let clampedY = false;

    const hasBoundsX = maxX > minX;
    const useAbsX = hasBoundsX && initTx === 0 && minX >= 0 && initX >= minX - 20;
    if ((axis === 'x' || axis === 'xy') && hasBoundsX) {
      if (useAbsX) {
        const rawAbsX = initX + dx;
        const absX = clampNum(rawAbsX, minX, maxX);
        clampedX = absX !== rawAbsX;
        tx = absX - initX;
        effectiveX = absX;
      } else {
        const cTx = clampNum(tx, minX, maxX);
        clampedX = cTx !== tx;
        tx = cTx;
        effectiveX = tx;
      }
    }

    const hasBoundsY = maxY > minY;
    const useAbsY = hasBoundsY && initTy === 0 && minY >= 0 && initY >= minY - 20;
    if ((axis === 'y' || axis === 'xy') && hasBoundsY) {
      if (useAbsY) {
        const rawAbsY = initY + dy;
        const absY = clampNum(rawAbsY, minY, maxY);
        clampedY = absY !== rawAbsY;
        ty = absY - initY;
        effectiveY = absY;
      } else {
        const cTy = clampNum(ty, minY, maxY);
        clampedY = cTy !== ty;
        ty = cTy;
        effectiveY = ty;
      }
    }

    let ratio;
    if (axis === 'xy' && seek && hasBoundsX && hasBoundsY) {
      const sx = minX;
      const ex = maxX;
      const sy = invert ? maxY : minY;
      const ey = invert ? minY : maxY;
      const segDx = ex - sx;
      const segDy = ey - sy;
      const segLenSq = (segDx * segDx + segDy * segDy) || 1;
      const px = (initTx !== 0 ? initTx + dx : req.svgX) - sx;
      const py = (initTy !== 0 ? initTy + dy : req.svgY) - sy;
      ratio = clampNum((px * segDx + py * segDy) / segLenSq, 0, 1);
    } else {
      ratio = axis === 'y'
        ? clampNum((effectiveY - minY) / ((maxY - minY) || 1), 0, 1)
        : clampNum((effectiveX - minX) / ((maxX - minX) || 1), 0, 1);
      if (invert) ratio = 1 - ratio;
    }

    const vMin = isFiniteNum(req.varMin) ? req.varMin : 0;
    const vMax = isFiniteNum(req.varMax) ? req.varMax : 100;
    const stepVal = isFiniteNum(req.step) && req.step > 0 ? req.step : 0;

    let mapped;
    if (relative && isFiniteNum(req.initVarVal)) {
      const spanPx = axis === 'y' ? ((maxY - minY) || 1) : ((maxX - minX) || 1);
      const rawDelta = axis === 'y' ? (invert ? -dy : dy) : (invert ? -dx : dx);
      mapped = req.initVarVal + (rawDelta / spanPx) * (vMax - vMin);
    } else {
      mapped = vMin + ratio * (vMax - vMin);
    }

    const stepped = stepVal > 0
      ? (vMin + Math.round((mapped - vMin) / stepVal) * stepVal)
      : mapped;
    const loVar = Math.min(vMin, vMax);
    const hiVar = Math.max(vMin, vMax);
    const clampedVal = clampNum(stepped, loVar, hiVar);
    const decimals = isFiniteNum(req.decimals) ? req.decimals : countStepDecimals(stepVal);
    const value = (stepVal > 0 || isFiniteNum(req.decimals))
      ? roundDecimals(clampedVal, decimals)
      : clampedVal;

    res.ok = true;
    res.lane = LANES.DRAG;
    res.dx = dx;
    res.dy = dy;
    res.tx = tx;
    res.ty = ty;
    res.effectiveX = effectiveX;
    res.effectiveY = effectiveY;
    res.coordX = (initTx !== 0 || (hasBoundsX && minX < 0) || useAbsX)
      ? Math.round(effectiveX)
      : Math.round(hasBoundsX ? clampNum(req.svgX, minX, maxX) : req.svgX);
    res.coordY = (initTy !== 0 || (hasBoundsY && minY < 0) || useAbsY)
      ? Math.round(effectiveY)
      : Math.round(hasBoundsY ? clampNum(req.svgY, minY, maxY) : req.svgY);
    res.ratio = ratio;
    res.value = value;
    res.clampedX = clampedX;
    res.clampedY = clampedY;
    res.changed = dx !== 0 || dy !== 0;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 7B: Trackball Yaw/Pitch Offload Box
   * Matches: site-gestures-input.js `handleTrackballDrag` lines 1020-1063
   */
  function trackballBox(req, out) {
    const res = out || {};
    if (
      !req ||
      !isFiniteNum(req.dx) || !isFiniteNum(req.dy) ||
      !isFiniteNum(req.startYaw) || !isFiniteNum(req.startPitch)
    ) {
      return failResult(res, LANES.TRACKBALL, REASONS.NON_FINITE_INPUT);
    }

    const yawScale = isFiniteNum(req.yawScale) ? req.yawScale : 0.7;
    const pitchScale = isFiniteNum(req.pitchScale) ? req.pitchScale : INVARIANTS.TRACKBALL_PITCH_SCALE;
    const yawMin = isFiniteNum(req.yawMin) ? req.yawMin : 0;
    const yawMax = isFiniteNum(req.yawMax) ? req.yawMax : 360;
    const pitchMin = isFiniteNum(req.pitchMin) ? req.pitchMin : INVARIANTS.DEFAULT_PITCH_MIN;
    const pitchMax = isFiniteNum(req.pitchMax) ? req.pitchMax : INVARIANTS.DEFAULT_PITCH_MAX;

    const rawYaw = req.startYaw + req.dx * yawScale;
    const yawSpan = yawMax - yawMin;
    let yaw = rawYaw;
    let yawWrapped = false;
    if (yawSpan > 0) {
      yaw = ((((rawYaw - yawMin) % yawSpan) + yawSpan) % yawSpan) + yawMin;
      yawWrapped = rawYaw < yawMin || rawYaw >= yawMax;
    }

    const rawPitch = req.startPitch - req.dy * pitchScale;
    const pLo = Math.min(pitchMin, pitchMax);
    const pHi = Math.max(pitchMin, pitchMax);
    const pitch = clampNum(rawPitch, pLo, pHi);
    const pitchClamped = pitch !== rawPitch;

    res.ok = true;
    res.lane = LANES.TRACKBALL;
    res.yaw = yaw;
    res.pitch = pitch;
    res.value = yaw;
    res.yawWrapped = yawWrapped;
    res.pitchClamped = pitchClamped;
    res.changed = yaw !== req.startYaw || pitch !== req.startPitch;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 7C: Rotary Dial / Angular Drag Offload Box
   * Matches: site-gestures-input.js `handleRotateDrag` & `handleBindInputDrag` (rotary)
   */
  function rotateDialBox(req, out) {
    const res = out || {};
    if (
      !req ||
      !isFiniteNum(req.x) || !isFiniteNum(req.y) ||
      !isFiniteNum(req.cx) || !isFiniteNum(req.cy)
    ) {
      return failResult(res, LANES.ROTATE, REASONS.NON_FINITE_INPUT);
    }

    const offsetDeg = isFiniteNum(req.offsetDeg) ? req.offsetDeg : 0;
    let angleDeg = Math.atan2(req.y - req.cy, req.x - req.cx) * (180 / Math.PI) + offsetDeg;
    let clamped = false;
    let ratio = 0;

    if (isFiniteNum(req.minDeg) && isFiniteNum(req.maxDeg) && req.maxDeg > req.minDeg) {
      const cAng = clampNum(angleDeg, req.minDeg, req.maxDeg);
      clamped = cAng !== angleDeg;
      angleDeg = cAng;
      ratio = (angleDeg - req.minDeg) / (req.maxDeg - req.minDeg);
    } else if (req.normalize360 !== false) {
      if (angleDeg < 0) angleDeg += 360;
      angleDeg = ((angleDeg % 360) + 360) % 360;
      ratio = angleDeg / 360;
    }

    if (isFiniteNum(req.decimals)) {
      angleDeg = roundDecimals(angleDeg, req.decimals);
    }

    res.ok = true;
    res.lane = LANES.ROTATE;
    res.angleDeg = angleDeg;
    res.value = angleDeg;
    res.ratio = ratio;
    res.clamped = clamped;
    res.changed = true;
    res.escalated = false;
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * BOX 8: Explicit Complex / BODMAS Escalation Gate
   * NEVER embeds a duplicate precedence parser in v1.
   * Only runs when explicitly routed to 'complex' / 'bodmas'; delegates to caller-provided
   * evaluator (e.g., an existing `compileAstFn` output from ast-expr.js) or reports escalation.
   */
  function complexEscalationBox(req, out) {
    const res = out || {};
    if (req && typeof req.evaluator === 'function') {
      try {
        const evaluated = Array.isArray(req.args)
          ? req.evaluator.apply(null, req.args)
          : req.evaluator(req.context || {});
        if (typeof evaluated === 'number' && !Number.isFinite(evaluated)) {
          res.ok = false;
          res.lane = LANES.COMPLEX;
          res.value = NaN;
          res.changed = false;
          res.escalated = true;
          res.reason = REASONS.NON_FINITE_INPUT;
          return res;
        }
        res.ok = true;
        res.lane = LANES.COMPLEX;
        res.value = evaluated;
        res.changed = true;
        res.escalated = true;
        res.reason = REASONS.OK;
        return res;
      } catch (_err) {
        res.ok = false;
        res.lane = LANES.COMPLEX;
        res.value = NaN;
        res.changed = false;
        res.escalated = true;
        res.reason = REASONS.COMPLEX_EVALUATOR_ERROR;
        return res;
      }
    }

    res.ok = false;
    res.lane = LANES.COMPLEX;
    res.value = NaN;
    res.changed = false;
    res.escalated = true;
    res.reason = REASONS.REQUIRES_COMPLEX_EVALUATOR;
    return res;
  }

  // ===========================================================================
  // 4. ENTRY POINT — EXPLICIT IF / THEN / ELSE LOGIC GATE
  // ===========================================================================

  /**
   * Primary entry point: explicit `if / else if / else` logic gate.
   * Routes simple, chip-friendly addition, step, index, wrap, clock, gate, affine,
   * and pointer-offload requests directly to their pure deterministic box.
   * Only routes to `'complex'` / `'bodmas'` when explicitly requested.
   */
  function evaluate(req, out) {
    if (!req || typeof req !== 'object') {
      return failResult(out, 'unknown', REASONS.INVALID_REQUEST);
    }

    const lane = req.lane;

    if (lane === LANES.ADD || lane === LANES.STEP) {
      return addStepBox(req, out);
    } else if (lane === LANES.INDEX || lane === LANES.SLIDE) {
      return slideIndexBox(req, out);
    } else if (lane === LANES.WRAP) {
      return wrapBox(req, out);
    } else if (lane === LANES.CLOCK) {
      return clockStepBox(req, out);
    } else if (lane === LANES.ACCUMULATE) {
      return accumulateBox(req, out);
    } else if (lane === LANES.GATE) {
      return gateBox(req, out);
    } else if (lane === LANES.MAP || lane === LANES.AFFINE) {
      return affineMapBox(req, out);
    } else if (lane === LANES.LEDGER) {
      return ledgerSegmentBox(req, out);
    } else if (lane === LANES.DRAG) {
      return dragOffloadBox(req, out);
    } else if (lane === LANES.TRACKBALL) {
      return trackballBox(req, out);
    } else if (lane === LANES.ROTATE) {
      return rotateDialBox(req, out);
    } else if (lane === LANES.COMPLEX || lane === LANES.BODMAS) {
      return complexEscalationBox(req, out);
    } else {
      return failResult(out, lane, REASONS.UNKNOWN_LANE);
    }
  }

  // ===========================================================================
  // 5. END — COMPOSABLE STACKED PIPELINE & ADDITIVE PARITY COMPARISON
  // ===========================================================================

  /**
   * Stacks multiple simple boxes sequentially (Beginning -> Middle -> End).
   * Passes the numeric `value` from each box into the next step's `value` field
   * (unless the step explicitly overrides it), short-circuiting on first failure
   * or gate rejection when `step.stopOnGateFalse === true`.
   */
  function runPipeline(initialValue, steps, out) {
    const res = out || {};
    if (!Array.isArray(steps) || steps.length === 0) {
      return failResult(res, 'pipeline', REASONS.INVALID_REQUEST);
    }

    let current = initialValue;
    let lastResult = null;
    const stepScratch = {};

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (!step || typeof step !== 'object') {
        return failResult(res, 'pipeline', REASONS.INVALID_REQUEST);
      }

      // Shallow request merge without mutating caller's step descriptor
      const req = Object.assign({}, step);
      if (req.value === undefined) req.value = current;

      lastResult = evaluate(req, stepScratch);
      if (!lastResult.ok) {
        res.ok = false;
        res.lane = 'pipeline';
        res.failedStep = i;
        res.failedLane = lastResult.lane;
        res.value = current;
        res.escalated = Boolean(lastResult.escalated);
        res.reason = lastResult.reason;
        return res;
      }

      current = lastResult.value;

      if (step.stopOnGateFalse && lastResult.lane === LANES.GATE && !lastResult.pass) {
        res.ok = true;
        res.lane = 'pipeline';
        res.value = current;
        res.stepsExecuted = i + 1;
        res.stoppedEarly = true;
        res.lastBranch = lastResult.branch;
        res.reason = lastResult.reason;
        return res;
      }
    }

    res.ok = true;
    res.lane = 'pipeline';
    res.value = current;
    res.stepsExecuted = steps.length;
    res.stoppedEarly = false;
    res.escalated = Boolean(lastResult && lastResult.escalated);
    res.reason = REASONS.OK;
    return res;
  }

  /**
   * Additive side-by-side comparison helper.
   * Allows existing engine hooks to evaluate ASTMathsEngine alongside existing
   * legacy math without altering runtime output, reporting exact numerical drift.
   */
  function compareWithLegacy(req, legacyValue, epsilon) {
    const tol = isFiniteNum(epsilon) && epsilon >= 0
      ? epsilon
      : INVARIANTS.DEFAULT_COMPARE_EPSILON;
    const mathsResult = evaluate(req);
    const mathsVal = mathsResult.value;

    let match = false;
    let delta = NaN;
    if (mathsResult.ok && isFiniteNum(mathsVal) && isFiniteNum(legacyValue)) {
      delta = Math.abs(mathsVal - legacyValue);
      match = delta <= tol;
    } else if (mathsResult.ok && mathsVal === legacyValue) {
      delta = 0;
      match = true;
    }

    return {
      match,
      delta,
      epsilon: tol,
      mathsResult,
      legacyValue
    };
  }

  // ===========================================================================
  // 6. FLAT TYPED-ARRAY BATCH CO-PROCESSOR LANE (60 FPS ZERO-GC HOT LOOP)
  // ===========================================================================

  /**
   * Chip-friendly integer opcodes for the flat SoA batch kernel.
   * Mirrors the simple entry-gate hierarchy; complex BODMAS expressions are
   * never parsed inside the hot loop and instead raise ESCALATE_COMPLEX.
   */
  const BATCH_OPS = Object.freeze({
    NOP: 0,
    ADD_CLAMP: 1,       // clamp(in + p0, p1, p2)
    AFFINE: 2,          // p0 * in + p1  (if p2 < p3, clamp to [p2, p3])
    MAP_RANGE: 3,       // map in from [p0, p1] -> [p2, p3] (clamped ratio [0, 1])
    WRAP: 4,            // (((in + p0 - p1) % span) + span) % span + p1, span = p2 - p1
    STEP_SNAP: 5,       // clamp(p1 + round((in + p0 - p1) / p3) * p3, p1, p2)
    GATE_THRESHOLD: 6,  // if (in <op> p0) p1 else p2  (p3: 0:>=, 1:>, 2:<=, 3:<)
    ACCUMULATE: 7,      // clamp(prevVal + in * p0, p1, p2)
    ESCALATE_COMPLEX: 8,// flags slot in escalateIndices for external compileAstFn
    GATE_EQ_ROUND: 9    // if (Math.round(in) === p0) p1 else p2
  });

  const BATCH_CONTRACT = Object.freeze({
    purpose: 'Zero-GC SoA typed-array evaluator for 60 FPS binding batches with deadband dirty bitmask.',
    inputs: 'kernel.regs (Float64Array register bank: e.g. [t, dt, ...vars])',
    outputs: 'kernel.values (Float64Array), kernel.dirtyIndices (Uint16Array), kernel.dirtyBits (Uint32Array), kernel.escalateIndices (Uint16Array)',
    invariants: [
      'Zero heap allocations inside kernel.step()',
      'Non-finite register/parameter results are rejected without corrupting prevValues',
      'Slots within deadband[i] are omitted from dirtyIndices to skip redundant SVG DOM writes'
    ]
  });

  /**
   * Creates a fixed-capacity, zero-GC flat typed-array batch kernel.
   * Suitable for 60 FPS frame loops (ast-binding-runtime.js / ast-engine.js) and
   * directly aligned with the 7-page (448 KB) WASM linear memory layout.
   */
  function createBatchKernel(options) {
    const opts = options || {};
    const maxSlots = isFiniteNum(opts.maxSlots) && opts.maxSlots >= 1
      ? Math.min(4096, Math.floor(opts.maxSlots))
      : 256;
    const regCount = isFiniteNum(opts.regCount) && opts.regCount >= 1
      ? Math.min(1024, Math.floor(opts.regCount))
      : 64;

    const bitWords = Math.ceil(maxSlots / 32);

    // Flat SoA typed buffers (allocated once on creation, reused every frame)
    const regs = new Float64Array(regCount);
    const ops = new Uint8Array(maxSlots);
    const inReg = new Uint16Array(maxSlots);
    const outReg = new Int16Array(maxSlots);
    const p0 = new Float64Array(maxSlots);
    const p1 = new Float64Array(maxSlots);
    const p2 = new Float64Array(maxSlots);
    const p3 = new Float64Array(maxSlots);
    const deadband = new Float64Array(maxSlots);
    const values = new Float64Array(maxSlots);
    const prevValues = new Float64Array(maxSlots);
    const initialized = new Uint8Array(maxSlots);
    const dirtyIndices = new Uint16Array(maxSlots);
    const dirtyBits = new Uint32Array(bitWords);
    const escalateIndices = new Uint16Array(maxSlots);

    outReg.fill(-1);

    let slotCount = 0;

    // Reusable zero-GC frame summary returned by step()
    const summary = {
      evaluatedCount: 0,
      dirtyCount: 0,
      skippedDomCount: 0,
      escalateCount: 0
    };

    const memoryBytes =
      regs.byteLength +
      ops.byteLength +
      inReg.byteLength +
      outReg.byteLength +
      p0.byteLength +
      p1.byteLength +
      p2.byteLength +
      p3.byteLength +
      deadband.byteLength +
      values.byteLength +
      prevValues.byteLength +
      initialized.byteLength +
      dirtyIndices.byteLength +
      dirtyBits.byteLength +
      escalateIndices.byteLength;

    function resetSlots() {
      slotCount = 0;
      initialized.fill(0);
      dirtyBits.fill(0);
    }

    function invalidateDirty() {
      initialized.fill(0);
      dirtyBits.fill(0);
    }

    function setReg(idx, val) {
      if (idx >= 0 && idx < regCount && isFiniteNum(val)) {
        regs[idx] = val;
        return true;
      }
      return false;
    }

    /**
     * Registers one flat instruction slot at scene mount / compile time.
     * Returns slot index (0..maxSlots-1) or -1 if capacity exceeded.
     */
    function addSlot(spec) {
      if (slotCount >= maxSlots || !spec || typeof spec !== 'object') return -1;
      const idx = slotCount++;
      const op = isFiniteNum(spec.op) ? (spec.op | 0) : BATCH_OPS.NOP;
      const src = isFiniteNum(spec.inReg) ? clampNum(spec.inReg | 0, 0, regCount - 1) : 0;
      const dst = isFiniteNum(spec.outReg) && spec.outReg >= 0 && spec.outReg < regCount
        ? (spec.outReg | 0)
        : -1;

      ops[idx] = op;
      inReg[idx] = src;
      outReg[idx] = dst;
      p0[idx] = isFiniteNum(spec.p0) ? spec.p0 : 0;
      p1[idx] = isFiniteNum(spec.p1) ? spec.p1 : 0;
      p2[idx] = isFiniteNum(spec.p2) ? spec.p2 : 0;
      p3[idx] = isFiniteNum(spec.p3) ? spec.p3 : 0;
      deadband[idx] = isFiniteNum(spec.deadband) && spec.deadband >= 0 ? spec.deadband : 0;
      values[idx] = isFiniteNum(spec.initialValue) ? spec.initialValue : 0;
      prevValues[idx] = values[idx];
      initialized[idx] = 0;
      return idx;
    }

    function isDirty(idx) {
      if (idx < 0 || idx >= slotCount) return false;
      return ((dirtyBits[idx >>> 5] >>> (idx & 31)) & 1) !== 0;
    }

    /**
     * Hot-loop batch execution: 0 allocations, pure typed-array pass.
     * Populates `dirtyIndices[0..summary.dirtyCount-1]` and `dirtyBits`.
     */
    function step() {
      const n = slotCount;
      for (let w = 0; w < bitWords; w++) dirtyBits[w] = 0;

      let dirtyCount = 0;
      let escalateCount = 0;

      for (let i = 0; i < n; i++) {
        const op = ops[i];
        if (op === 0) continue; // NOP

        if (op === 8) { // ESCALATE_COMPLEX
          escalateIndices[escalateCount++] = i;
          continue;
        }

        const x = regs[inReg[i]];
        if (!Number.isFinite(x)) continue;

        let val;

        if (op === 1) {
          // ADD_CLAMP: clamp(x + p0, p1, p2)
          val = x + p0[i];
          const lo = p1[i];
          const hi = p2[i];
          if (lo <= hi) {
            if (val < lo) val = lo;
            else if (val > hi) val = hi;
          }
        } else if (op === 2) {
          // AFFINE: p0 * x + p1 (optional clamp when p2 < p3)
          val = p0[i] * x + p1[i];
          const lo = p2[i];
          const hi = p3[i];
          if (lo < hi) {
            if (val < lo) val = lo;
            else if (val > hi) val = hi;
          }
        } else if (op === 3) {
          // MAP_RANGE: [p0, p1] -> [p2, p3]
          const inMin = p0[i];
          const span = p1[i] - inMin;
          if (span === 0) continue;
          let ratio = (x - inMin) / span;
          if (ratio < 0) ratio = 0;
          else if (ratio > 1) ratio = 1;
          val = p2[i] + ratio * (p3[i] - p2[i]);
        } else if (op === 4) {
          // WRAP: (((x + p0 - p1) % span) + span) % span + p1
          const min = p1[i];
          const span = p2[i] - min;
          if (span <= 0) continue;
          const raw = x + p0[i];
          val = ((((raw - min) % span) + span) % span) + min;
        } else if (op === 5) {
          // STEP_SNAP: clamp(p1 + round((x + p0 - p1) / p3) * p3, p1, p2)
          const min = p1[i];
          const max = p2[i];
          const stepSize = p3[i];
          val = x + p0[i];
          if (stepSize > 0) {
            val = min + Math.round((val - min) / stepSize) * stepSize;
          }
          if (min <= max) {
            if (val < min) val = min;
            else if (val > max) val = max;
          }
        } else if (op === 6) {
          // GATE_THRESHOLD: explicit if / then / else
          const thr = p0[i];
          const mode = p3[i];
          let pass = false;
          if (mode === 0) pass = x >= thr;
          else if (mode === 1) pass = x > thr;
          else if (mode === 2) pass = x <= thr;
          else if (mode === 3) pass = x < thr;
          val = pass ? p1[i] : p2[i];
        } else if (op === 7) {
          // ACCUMULATE: clamp(values[i] + x * p0, p1, p2)
          val = values[i] + x * p0[i];
          const lo = p1[i];
          const hi = p2[i];
          if (lo <= hi) {
            if (val < lo) val = lo;
            else if (val > hi) val = hi;
          }
        } else if (op === 9) {
          // GATE_EQ_ROUND: if (Math.round(x) === p0) p1 else p2
          val = Math.round(x) === p0[i] ? p1[i] : p2[i];
        } else {
          continue;
        }

        if (!Number.isFinite(val)) continue;

        values[i] = val;

        // Optional chained register write-back for stacked boxes in one pass
        const dst = outReg[i];
        if (dst >= 0) regs[dst] = val;

        // Deadband + first-frame dirty detection -> skips redundant DOM writes
        const isFirst = initialized[i] === 0;
        const diff = val >= prevValues[i] ? (val - prevValues[i]) : (prevValues[i] - val);
        if (isFirst || diff > deadband[i] || (deadband[i] === 0 && val !== prevValues[i])) {
          initialized[i] = 1;
          prevValues[i] = val;
          dirtyBits[i >>> 5] |= (1 << (i & 31));
          dirtyIndices[dirtyCount++] = i;
        }
      }

      summary.evaluatedCount = n - escalateCount;
      summary.dirtyCount = dirtyCount;
      summary.skippedDomCount = (n - escalateCount) - dirtyCount;
      summary.escalateCount = escalateCount;
      return summary;
    }

    return {
      maxSlots,
      regCount,
      memoryBytes,
      regs,
      ops,
      inReg,
      outReg,
      p0,
      p1,
      p2,
      p3,
      deadband,
      values,
      prevValues,
      dirtyIndices,
      dirtyBits,
      escalateIndices,
      summary,
      get slotCount() { return slotCount; },
      setReg,
      addSlot,
      resetSlots,
      invalidateDirty,
      isDirty,
      step
    };
  }

  // ===========================================================================
  // 7. PURE SCENE BINDING ACCELERATOR (ZERO CARTRIDGE CHANGES, ZERO DOM)
  // ===========================================================================

  const _VOLATILE_TIME_KEYS = Object.freeze({
    simClock: 1,
    _simClock: 1,
    _solarClock: 1,
    sim_dt: 1,
    sim_scale: 1,
    clock: 1
  });

  // Conservative regex for expressions that depend on frame time or non-deterministic clocks.
  // String literals are stripped first so text like 'Step t' is not misclassified.
  const _TIME_IDENT_RE = /\b(?:t|clock|elapsed|simClock|_simClock|_solarClock|sim_dt|sim_scale|dt|random|Date|performance|now|window|document)\b/;
  const _STRIP_STRINGS_RE = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;

  /**
   * Pure conservative check: returns false ONLY when expr (and optional whenExpr)
   * is guaranteed independent of frame time `t` / clocks / RNG.
   */
  function isTimeDependentExpr(expr, whenExpr) {
    if (typeof expr !== 'string' || !expr.trim()) return true;
    const stripped = expr.replace(_STRIP_STRINGS_RE, '""');
    if (_TIME_IDENT_RE.test(stripped)) return true;
    if (typeof whenExpr === 'string' && whenExpr.trim()) {
      const strippedWhen = whenExpr.replace(_STRIP_STRINGS_RE, '""');
      if (_TIME_IDENT_RE.test(strippedWhen)) return true;
    }
    return false;
  }

  function _parseLiteralOutput(raw) {
    const s = String(raw).trim();
    if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
      return { kind: 'string', value: s.slice(1, -1) };
    }
    const n = Number(s);
    if (s !== '' && Number.isFinite(n)) {
      return { kind: 'number', value: n };
    }
    return null;
  }

  /**
   * Pure, conservative pattern compiler for real-world cartridge binding expressions.
   * Returns a flat batch-slot descriptor ONLY when mathematically exact; returns null
   * for anything complex so it stays on the existing compileAstFn path untouched.
   */
  function tryCompileBindingSlot(rawExpr, attr, affineHint) {
    if (attr === 'textContent' || attr === 'text') return null;

    // 1. Pre-classified simple numeric affine on `t` (no transform matrix string needed)
    if (
      affineHint &&
      isFiniteNum(affineHint.m) &&
      isFiniteNum(affineHint.c) &&
      (!affineHint.transform || affineHint.transform === 'none') &&
      attr !== 'transform'
    ) {
      return {
        op: BATCH_OPS.AFFINE,
        sourceType: 'time',
        varName: null,
        defaultVal: 0,
        p0: affineHint.m,
        p1: affineHint.c,
        p2: 0,
        p3: 0,
        fixedDecimals: -1,
        stringOutputs: null,
        deadband: 0
      };
    }

    if (typeof rawExpr !== 'string' || attr === 'transform') return null;
    const expr = rawExpr.trim();
    if (!expr) return null;

    // 2. Real cartridge pattern: `(c +/- ((vars.X || d) / span) * scale).toFixed(N)` (or without .toFixed)
    let inner = expr;
    let fixedDecimals = -1;
    const fixedMatch = expr.match(/^\((.+)\)\.toFixed\((\d+)\)$/);
    if (fixedMatch) {
      inner = fixedMatch[1].trim();
      fixedDecimals = parseInt(fixedMatch[2], 10);
    }

    // 2a. `c +/- ((vars.X || d) / span) * scale`
    const linVarDiv = inner.match(
      /^([+-]?\d+(?:\.\d+)?)\s*([+-])\s*\(\(\s*vars\.([A-Za-z_][\w]*)\s*(\|\|)\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*\/\s*(\d+(?:\.\d+)?)\s*\)\s*\*\s*(\d+(?:\.\d+)?)$/
    );
    if (linVarDiv) {
      const base = parseFloat(linVarDiv[1]);
      const sign = linVarDiv[2] === '-' ? -1 : 1;
      const varName = linVarDiv[3];
      const useNullish = linVarDiv[4] === '??';
      const defVal = parseFloat(linVarDiv[5]);
      const span = parseFloat(linVarDiv[6]);
      const scale = parseFloat(linVarDiv[7]);
      if (span > 0 && Number.isFinite(base) && Number.isFinite(defVal) && Number.isFinite(scale)) {
        return {
          op: BATCH_OPS.AFFINE,
          sourceType: 'var',
          varName,
          defaultVal: defVal,
          useNullish,
          p0: sign * (scale / span),
          p1: base,
          p2: 0,
          p3: 0,
          fixedDecimals,
          stringOutputs: null,
          deadband: 0
        };
      }
    }

    // 2b. `Math.max(minVal, c +/- ((vars.X || d) / span) * scale).toFixed(N)`
    const maxLinMatch = expr.match(
      /^Math\.max\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*([+-])\s*\(\(\s*vars\.([A-Za-z_][\w]*)\s*(\|\|)\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*\/\s*(\d+(?:\.\d+)?)\s*\)\s*\*\s*(\d+(?:\.\d+)?)\s*\)(?:\.toFixed\((\d+)\))?$/
    );
    if (maxLinMatch) {
      const minVal = parseFloat(maxLinMatch[1]);
      const base = parseFloat(maxLinMatch[2]);
      const sign = maxLinMatch[3] === '-' ? -1 : 1;
      const varName = maxLinMatch[4];
      const useNullish = maxLinMatch[5] === '??';
      const defVal = parseFloat(maxLinMatch[6]);
      const span = parseFloat(maxLinMatch[7]);
      const scale = parseFloat(maxLinMatch[8]);
      const dec = maxLinMatch[9] !== undefined ? parseInt(maxLinMatch[9], 10) : -1;
      if (span > 0 && Number.isFinite(minVal) && Number.isFinite(base)) {
        return {
          op: BATCH_OPS.AFFINE,
          sourceType: 'var',
          varName,
          defaultVal: defVal,
          useNullish,
          p0: sign * (scale / span),
          p1: base,
          p2: minVal,
          p3: 1e15,
          fixedDecimals: dec,
          stringOutputs: null,
          deadband: 0
        };
      }
    }

    // 3. Page/state equality gate: `Math.round(vars.X || d) === k ? A : B`
    const eqRoundMatch = expr.match(
      /^Math\.round\(\s*vars\.([A-Za-z_][\w]*)\s*(\|\|)\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*===\s*([+-]?\d+)\s*\?\s*([^?:]+?)\s*:\s*([^?:]+)$/
    );
    if (eqRoundMatch) {
      const outA = _parseLiteralOutput(eqRoundMatch[5]);
      const outB = _parseLiteralOutput(eqRoundMatch[6]);
      if (outA && outB) {
        const isNumericOut = outA.kind === 'number' && outB.kind === 'number';
        return {
          op: BATCH_OPS.GATE_EQ_ROUND,
          sourceType: 'var',
          varName: eqRoundMatch[1],
          defaultVal: parseFloat(eqRoundMatch[3]),
          useNullish: eqRoundMatch[2] === '??',
          p0: parseInt(eqRoundMatch[4], 10),
          p1: isNumericOut ? outA.value : 1,
          p2: isNumericOut ? outB.value : 0,
          p3: 0,
          fixedDecimals: -1,
          stringOutputs: isNumericOut ? null : [outB.value, outA.value],
          deadband: 0
        };
      }
    }

    // 4. Threshold gate on `t` or `(vars.X || d)`: `t < 0.35 ? '1' : '0'` or `(vars.X || 0) > 0 ? '0.95' : '0.25'`
    const thrTimeMatch = expr.match(
      /^t\s*(>=|>|<=|<)\s*([+-]?\d+(?:\.\d+)?)\s*\?\s*([^?:]+?)\s*:\s*([^?:]+)$/
    );
    if (thrTimeMatch) {
      const opCode = thrTimeMatch[1] === '>=' ? 0 : (thrTimeMatch[1] === '>' ? 1 : (thrTimeMatch[1] === '<=' ? 2 : 3));
      const outA = _parseLiteralOutput(thrTimeMatch[3]);
      const outB = _parseLiteralOutput(thrTimeMatch[4]);
      if (outA && outB) {
        const isNumericOut = outA.kind === 'number' && outB.kind === 'number';
        return {
          op: BATCH_OPS.GATE_THRESHOLD,
          sourceType: 'time',
          varName: null,
          defaultVal: 0,
          p0: parseFloat(thrTimeMatch[2]),
          p1: isNumericOut ? outA.value : 1,
          p2: isNumericOut ? outB.value : 0,
          p3: opCode,
          fixedDecimals: -1,
          stringOutputs: isNumericOut ? null : [outB.value, outA.value],
          deadband: 0
        };
      }
    }

    const thrVarMatch = expr.match(
      /^\(\s*vars\.([A-Za-z_][\w]*)\s*(\|\|)\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*(>=|>|<=|<)\s*([+-]?\d+(?:\.\d+)?)\s*\?\s*([^?:]+?)\s*:\s*([^?:]+)$/
    );
    if (thrVarMatch) {
      const opCode = thrVarMatch[4] === '>=' ? 0 : (thrVarMatch[4] === '>' ? 1 : (thrVarMatch[4] === '<=' ? 2 : 3));
      const outA = _parseLiteralOutput(thrVarMatch[6]);
      const outB = _parseLiteralOutput(thrVarMatch[7]);
      if (outA && outB) {
        const isNumericOut = outA.kind === 'number' && outB.kind === 'number';
        return {
          op: BATCH_OPS.GATE_THRESHOLD,
          sourceType: 'var',
          varName: thrVarMatch[1],
          defaultVal: parseFloat(thrVarMatch[3]),
          useNullish: thrVarMatch[2] === '??',
          p0: parseFloat(thrVarMatch[5]),
          p1: isNumericOut ? outA.value : 1,
          p2: isNumericOut ? outB.value : 0,
          p3: opCode,
          fixedDecimals: -1,
          stringOutputs: isNumericOut ? null : [outB.value, outA.value],
          deadband: 0
        };
      }
    }

    return null;
  }

  const _VAR_DOT_RE = /\b(?:vars|computed)\.([A-Za-z_][\w]*)/g;
  const _VAR_BRACKET_LIT_RE = /\b(?:vars|computed)\[\s*(?:'([A-Za-z_][\w]*)'|"([A-Za-z_][\w]*)")\s*\]/g;
  const _VAR_BRACKET_ANY_RE = /\b(?:vars|computed)\s*\[/g;
  const _UNSET_SENTINEL = Object.create(null);

  // Cached Float64Array unit-circle lookup tables keyed by segment count (zero per-frame trig for 3D rings)
  const _UNIT_CIRCLE_LUT_CACHE = Object.create(null);

  function getUnitCircleLut(segments) {
    const n = Math.max(3, Math.min(512, Math.floor(Number(segments) || 24)));
    let entry = _UNIT_CIRCLE_LUT_CACHE[n];
    if (!entry) {
      const cos = new Float64Array(n);
      const sin = new Float64Array(n);
      const step = (Math.PI * 2) / n;
      for (let k = 0; k < n; k++) {
        const theta = k * step;
        cos[k] = Math.cos(theta);
        sin[k] = Math.sin(theta);
      }
      entry = Object.freeze({ segments: n, cos, sin });
      _UNIT_CIRCLE_LUT_CACHE[n] = entry;
    }
    return entry;
  }

  /**
   * Pure zero-DOM scene binding & variable-version accelerator.
   * Built once per scene mount (`ast-scene-mount.js`) and stepped every 60 FPS frame
   * (`ast-binding-runtime.js`).
   *
   * Guarantees:
   * - Detects ANY mutation to watched non-clock keys in `vars` (including bare S-expression vars
   *   passed via `declaredVarNames` and direct `engine.vars.x = v`).
   * - Propagates transitive time-dependence across `:computed` chains (e.g. `solarClk -> reticleX`)
   *   and excludes derived time vars from `watchedKeys` so ticking clocks never falsely invalidate
   *   static HUD/card bindings.
   * - Runs in O(K) flat indexed array checks (zero `for..in` enumeration) unless dynamic `vars[expr]` exists.
   * - Pre-indexes `nonBatchIndices`, `nonBatchTimeDepIndices`, and `timeDepComputedIndices`.
   */
  function createSceneAccelerator(activeBindings, computedList, extraExprs, declaredVarNames) {
    const bindings = Array.isArray(activeBindings) ? activeBindings : [];
    const computed = Array.isArray(computedList) ? computedList : [];
    const extras = Array.isArray(extraExprs) ? extraExprs : [];
    const declaredVars = Array.isArray(declaredVarNames) ? declaredVarNames : [];

    // Register layout: reg[0] = effectiveT, reg[1] = dt, reg[2..] = tracked var registers
    const varRegMap = Object.create(null);
    const trackedVarNames = [];
    const trackedDefaults = [];
    const trackedNullish = [];

    function ensureVarReg(varName, defVal, useNullish) {
      const key = varName + '\0' + String(defVal) + '\0' + (useNullish ? '1' : '0');
      if (varRegMap[key] !== undefined) return varRegMap[key];
      const regIdx = 2 + trackedVarNames.length;
      varRegMap[key] = regIdx;
      trackedVarNames.push(varName);
      trackedDefaults.push(defVal);
      trackedNullish.push(Boolean(useNullish));
      return regIdx;
    }

    // Step 1: Transitive time-dependency closure over `:computed` expressions
    // (e.g. if `solarClk` depends on `_solarClock` / `t`, then `reticleX` referencing `solarClk` is also time-dependent)
    const derivedTimeVars = Object.create(null);
    const derivedTimeNames = [];
    for (let i = 0; i < computed.length; i++) {
      const c = computed[i];
      if (!c) continue;
      const directTime = isTimeDependentExpr(c.expr, '');
      c._isTimeDependent = directTime;
      if (directTime && c.name && !derivedTimeVars[c.name]) {
        derivedTimeVars[c.name] = 1;
        derivedTimeNames.push(c.name);
      }
    }
    if (derivedTimeNames.length > 0 && computed.length > 1) {
      let propagated = true;
      let guard = 0;
      while (propagated && guard++ < computed.length) {
        propagated = false;
        const derivedRe = new RegExp('\\b(?:' + derivedTimeNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b');
        for (let i = 0; i < computed.length; i++) {
          const c = computed[i];
          if (!c || c._isTimeDependent || typeof c.expr !== 'string') continue;
          const stripped = c.expr.replace(_STRIP_STRINGS_RE, '""');
          if (derivedRe.test(stripped)) {
            c._isTimeDependent = true;
            if (c.name && !derivedTimeVars[c.name]) {
              derivedTimeVars[c.name] = 1;
              derivedTimeNames.push(c.name);
              propagated = true;
            }
          }
        }
      }
    }

    const derivedTimeRe = derivedTimeNames.length > 0
      ? new RegExp('\\b(?:' + derivedTimeNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b')
      : null;

    function isExprTimeDependent(expr, whenExpr) {
      if (isTimeDependentExpr(expr, whenExpr)) return true;
      if (derivedTimeRe) {
        if (typeof expr === 'string' && expr.trim()) {
          if (derivedTimeRe.test(expr.replace(_STRIP_STRINGS_RE, '""'))) return true;
        }
        if (typeof whenExpr === 'string' && whenExpr.trim()) {
          if (derivedTimeRe.test(whenExpr.replace(_STRIP_STRINGS_RE, '""'))) return true;
        }
      }
      return false;
    }

    const timeDepComputedList = [];
    for (let i = 0; i < computed.length; i++) {
      const c = computed[i];
      if (c && c._isTimeDependent) timeDepComputedList.push(i);
    }
    const hasTimeDependentComputed = timeDepComputedList.length > 0;
    const timeDepComputedIndices = new Int32Array(timeDepComputedList);

    // Step 2: Static watched-key extraction for zero-allocation O(K) change detection
    const watchedKeySet = Object.create(null);
    const watchedKeys = [];
    let hasDynamicVarLookup = false;

    function addWatchedKey(name) {
      if (!name || _VOLATILE_TIME_KEYS[name] || derivedTimeVars[name] || watchedKeySet[name]) return;
      watchedKeySet[name] = 1;
      watchedKeys.push(name);
    }

    // Watch all declared `:vars` names (catches bare S-expression vars like `(if (= unzipProgress 1.0) ...)`!)
    for (let i = 0; i < declaredVars.length; i++) {
      addWatchedKey(declaredVars[i]);
    }

    function collectWatchedKeys(exprStr) {
      if (typeof exprStr !== 'string' || !exprStr) return;
      const stripped = exprStr.replace(_STRIP_STRINGS_RE, '""');
      _VAR_DOT_RE.lastIndex = 0;
      let m;
      while ((m = _VAR_DOT_RE.exec(stripped)) !== null) {
        addWatchedKey(m[1]);
      }
      _VAR_BRACKET_LIT_RE.lastIndex = 0;
      let litCount = 0;
      while ((m = _VAR_BRACKET_LIT_RE.exec(exprStr)) !== null) {
        addWatchedKey(m[1] || m[2]);
        litCount++;
      }
      _VAR_BRACKET_ANY_RE.lastIndex = 0;
      let anyCount = 0;
      while (_VAR_BRACKET_ANY_RE.exec(stripped) !== null) {
        anyCount++;
      }
      if (anyCount > litCount) {
        hasDynamicVarLookup = true;
      }
    }

    // Pre-scan bindings to compile exact batch candidates (no whenFn)
    const compiledSpecs = [];
    const slotToBindingIdx = [];
    const slotFixedDecimals = [];
    const slotStringOutputs = [];
    const nonBatchList = [];
    const nonBatchTimeDepList = [];
    let timeIndependentCount = 0;
    let hasTimeDependentBatchSlots = false;

    for (let i = 0; i < bindings.length; i++) {
      const b = bindings[i];
      if (!b) continue;
      const hasRawExpr = typeof b.rawExpr === 'string';
      const rawExpr = hasRawExpr ? b.rawExpr : '';
      const rawWhen = typeof b.rawWhen === 'string' ? b.rawWhen : '';
      if (!hasRawExpr) {
        hasDynamicVarLookup = true;
      } else {
        collectWatchedKeys(rawExpr);
        collectWatchedKeys(rawWhen);
      }

      const isTimeDep = hasRawExpr
        ? isExprTimeDependent(rawExpr, rawWhen)
        : true;
      b._isTimeDependent = isTimeDep;
      b._batchSlot = -1;
      b._lastVarsVersion = -1;
      if (!isTimeDep) timeIndependentCount++;

      let compiled = false;
      if (!b.whenFn) {
        const spec = tryCompileBindingSlot(rawExpr, b.attr, b.affine);
        if (spec) {
          const isDerivedTimeVar = spec.sourceType === 'var' && Boolean(derivedTimeVars[spec.varName]);
          const inReg = spec.sourceType === 'var'
            ? ensureVarReg(spec.varName, spec.defaultVal, spec.useNullish)
            : 0;
          if (spec.sourceType === 'time' || isDerivedTimeVar) hasTimeDependentBatchSlots = true;
          else addWatchedKey(spec.varName);
          compiledSpecs.push({ spec, inReg, bindingIdx: i, isDerivedTimeVar });
          compiled = true;
        }
      }
      if (!compiled) {
        nonBatchList.push(i);
        if (isTimeDep) nonBatchTimeDepList.push(i);
      }
    }

    // Watch non-time-dependent computed inputs and outputs
    for (let i = 0; i < computed.length; i++) {
      const c = computed[i];
      if (!c) continue;
      if (c.name && !derivedTimeVars[c.name]) addWatchedKey(c.name);
      collectWatchedKeys(c.expr);
    }

    // Collect watched keys from scopes, ledgers, checkpoints, 3D primitives, etc.
    for (let i = 0; i < extras.length; i++) {
      collectWatchedKeys(extras[i]);
    }

    const kernel = compiledSpecs.length > 0
      ? createBatchKernel({
          maxSlots: Math.max(16, compiledSpecs.length),
          regCount: Math.max(8, 2 + trackedVarNames.length)
        })
      : null;

    let hasDerivedTimeTrackedReg = false;
    if (kernel) {
      for (let i = 0; i < compiledSpecs.length; i++) {
        const item = compiledSpecs[i];
        if (item.isDerivedTimeVar) hasDerivedTimeTrackedReg = true;
        const slotIdx = kernel.addSlot({
          op: item.spec.op,
          inReg: item.inReg,
          p0: item.spec.p0,
          p1: item.spec.p1,
          p2: item.spec.p2,
          p3: item.spec.p3,
          deadband: item.spec.deadband
        });
        if (slotIdx >= 0) {
          bindings[item.bindingIdx]._batchSlot = slotIdx;
          slotToBindingIdx[slotIdx] = item.bindingIdx;
          slotFixedDecimals[slotIdx] = item.spec.fixedDecimals;
          slotStringOutputs[slotIdx] = item.spec.stringOutputs;
        }
      }
    }

    const nonBatchIndices = new Int32Array(nonBatchList);
    const nonBatchTimeDepIndices = new Int32Array(nonBatchTimeDepList);

    // Non-clock vars snapshot tracker (O(K) flat array fast path, for..in fallback only if dynamic lookup)
    let varsVersion = 1;
    const watchedLen = watchedKeys.length;
    const watchedPrev = new Array(watchedLen);
    for (let i = 0; i < watchedLen; i++) watchedPrev[i] = _UNSET_SENTINEL;

    let snapshotKeys = [];
    let snapshotVals = [];
    let hasSnapshot = false;

    const syncOut = {
      varsVersion: 1,
      varsChanged: true
    };

    function syncVars(varsObj, effectiveT, dt) {
      const v = varsObj || null;
      let changed = false;

      if (!hasDynamicVarLookup) {
        if (!hasSnapshot) {
          changed = true;
          hasSnapshot = true;
          if (v) {
            for (let i = 0; i < watchedLen; i++) {
              watchedPrev[i] = v[watchedKeys[i]];
            }
          }
          varsVersion++;
        } else if (v) {
          for (let i = 0; i < watchedLen; i++) {
            const cur = v[watchedKeys[i]];
            const prev = watchedPrev[i];
            if (cur !== prev && !(cur !== cur && prev !== prev)) {
              changed = true;
              watchedPrev[i] = cur;
            }
          }
          if (changed) varsVersion++;
        }
      } else {
        changed = !hasSnapshot;
        if (v) {
          if (!changed) {
            let nonClockCount = 0;
            for (let i = 0; i < snapshotKeys.length; i++) {
              const k = snapshotKeys[i];
              const cur = v[k];
              const prev = snapshotVals[i];
              if (cur !== prev && !(cur !== cur && prev !== prev)) {
                changed = true;
                break;
              }
            }
            if (!changed) {
              for (const k in v) {
                if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
                if (_VOLATILE_TIME_KEYS[k] || derivedTimeVars[k]) continue;
                nonClockCount++;
              }
              if (nonClockCount !== snapshotKeys.length) {
                changed = true;
              }
            }
          }

          if (changed) {
            varsVersion++;
            snapshotKeys.length = 0;
            snapshotVals.length = 0;
            for (const k in v) {
              if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
              if (_VOLATILE_TIME_KEYS[k] || derivedTimeVars[k]) continue;
              snapshotKeys.push(k);
              snapshotVals.push(v[k]);
            }
            hasSnapshot = true;
          }
        } else if (hasSnapshot && snapshotKeys.length > 0) {
          varsVersion++;
          snapshotKeys.length = 0;
          snapshotVals.length = 0;
        }
      }

      if (kernel) {
        if (isFiniteNum(effectiveT)) kernel.regs[0] = effectiveT;
        if (isFiniteNum(dt)) kernel.regs[1] = dt;
        if (v && (changed || varsVersion <= 2 || hasDerivedTimeTrackedReg)) {
          for (let r = 0; r < trackedVarNames.length; r++) {
            const raw = v[trackedVarNames[r]];
            const effectiveRaw = trackedNullish[r]
              ? ((raw !== null && raw !== undefined) ? raw : trackedDefaults[r])
              : (raw || trackedDefaults[r]);
            const num = Number(effectiveRaw);
            kernel.regs[2 + r] = Number.isFinite(num) ? num : trackedDefaults[r];
          }
        }
      }

      syncOut.varsVersion = varsVersion;
      syncOut.varsChanged = changed;
      return syncOut;
    }

    function formatSlotValue(slotIdx) {
      const numVal = kernel.values[slotIdx];
      const strTable = slotStringOutputs[slotIdx];
      if (strTable) {
        return numVal === 1 ? strTable[1] : strTable[0];
      }
      const dec = slotFixedDecimals[slotIdx];
      if (dec >= 0) {
        return numVal.toFixed(dec);
      }
      return numVal;
    }

    const accelObj = {
      kernel,
      slotCount: compiledSpecs.length,
      timeIndependentCount,
      allBindingsTimeIndependent: timeIndependentCount === bindings.length,
      hasTimeDependentBatchSlots,
      hasTimeDependentComputed,
      hasDynamicVarLookup,
      watchedKeyCount: watchedLen,
      derivedTimeVarCount: derivedTimeNames.length,
      slotToBindingIdx,
      nonBatchIndices,
      nonBatchTimeDepIndices,
      timeDepComputedIndices,
      kernelSteppedVersion: -1,
      allNonBatchSyncedVersion: -1,
      computedSyncedVersion: -1,
      memoryBytes: kernel ? kernel.memoryBytes : 0,
      get varsVersion() { return varsVersion; },
      isExprTimeDependent,
      syncVars,
      formatSlotValue,
      invalidate() {
        hasSnapshot = false;
        for (let i = 0; i < watchedLen; i++) watchedPrev[i] = _UNSET_SENTINEL;
        varsVersion++;
        accelObj.kernelSteppedVersion = -1;
        accelObj.allNonBatchSyncedVersion = -1;
        accelObj.computedSyncedVersion = -1;
        if (kernel) kernel.invalidateDirty();
      }
    };

    return accelObj;
  }

  // ===========================================================================
  // 7B. PURE 2D AFFINE MATRIX & AABB GEOMETRY PRIMITIVES (SWF AVM1 / AVM2)
  // ===========================================================================
  // Zero-DOM, zero-allocation 2D affine matrix ([a, b, c, d, tx, ty]) and
  // axis-aligned bounding box helpers shared by AVM1 & AVM2 runtimes.
  // Aliasing-safe: callers may pass `out === m1` or `out === m2`.

  function mulMat2DInto(out, m1, m2) {
    const a1 = m1[0], b1 = m1[1], c1 = m1[2], d1 = m1[3], tx1 = m1[4], ty1 = m1[5];
    const a2 = m2[0], b2 = m2[1], c2 = m2[2], d2 = m2[3], tx2 = m2[4], ty2 = m2[5];
    out[0] = a1 * a2 + c1 * b2;
    out[1] = b1 * a2 + d1 * b2;
    out[2] = a1 * c2 + c1 * d2;
    out[3] = b1 * c2 + d1 * d2;
    out[4] = a1 * tx2 + c1 * ty2 + tx1;
    out[5] = b1 * tx2 + d1 * ty2 + ty1;
    return out;
  }

  function invertMat2DInto(out, m) {
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
    const det = m0 * m3 - m1 * m2;
    if (Math.abs(det) < 1e-9) {
      out[0] = 1;
      out[1] = 0;
      out[2] = 0;
      out[3] = 1;
      out[4] = -m4;
      out[5] = -m5;
      return out;
    }
    const inv = 1 / det;
    out[0] = m3 * inv;
    out[1] = -m1 * inv;
    out[2] = -m2 * inv;
    out[3] = m0 * inv;
    out[4] = (m2 * m5 - m3 * m4) * inv;
    out[5] = (m1 * m4 - m0 * m5) * inv;
    return out;
  }

  function transformAABB2DInto(out, m, x, y, w, h) {
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
    const x2 = x + w;
    const y2 = y + h;
    const px1 = m0 * x + m2 * y + m4;
    const py1 = m1 * x + m3 * y + m5;
    const px2 = m0 * x2 + m2 * y + m4;
    const py2 = m1 * x2 + m3 * y + m5;
    const px3 = m0 * x + m2 * y2 + m4;
    const py3 = m1 * x + m3 * y2 + m5;
    const px4 = m0 * x2 + m2 * y2 + m4;
    const py4 = m1 * x2 + m3 * y2 + m5;
    let minX = px1, maxX = px1, minY = py1, maxY = py1;
    if (px2 < minX) minX = px2; if (px2 > maxX) maxX = px2;
    if (px3 < minX) minX = px3; if (px3 > maxX) maxX = px3;
    if (px4 < minX) minX = px4; if (px4 > maxX) maxX = px4;
    if (py2 < minY) minY = py2; if (py2 > maxY) maxY = py2;
    if (py3 < minY) minY = py3; if (py3 > maxY) maxY = py3;
    if (py4 < minY) minY = py4; if (py4 > maxY) maxY = py4;
    out.x = minX;
    out.y = minY;
    out.w = maxX - minX;
    out.h = maxY - minY;
    return out;
  }

  function expandAABB2DByMat(bounds, m, x, y, w, h) {
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
    const x2 = x + w;
    const y2 = y + h;
    const px1 = m0 * x + m2 * y + m4;
    const py1 = m1 * x + m3 * y + m5;
    const px2 = m0 * x2 + m2 * y + m4;
    const py2 = m1 * x2 + m3 * y + m5;
    const px3 = m0 * x + m2 * y2 + m4;
    const py3 = m1 * x + m3 * y2 + m5;
    const px4 = m0 * x2 + m2 * y2 + m4;
    const py4 = m1 * x2 + m3 * y2 + m5;
    let minX = bounds.minX, maxX = bounds.maxX, minY = bounds.minY, maxY = bounds.maxY;
    if (px1 < minX) minX = px1; if (px1 > maxX) maxX = px1;
    if (px2 < minX) minX = px2; if (px2 > maxX) maxX = px2;
    if (px3 < minX) minX = px3; if (px3 > maxX) maxX = px3;
    if (px4 < minX) minX = px4; if (px4 > maxX) maxX = px4;
    if (py1 < minY) minY = py1; if (py1 > maxY) maxY = py1;
    if (py2 < minY) minY = py2; if (py2 > maxY) maxY = py2;
    if (py3 < minY) minY = py3; if (py3 > maxY) maxY = py3;
    if (py4 < minY) minY = py4; if (py4 > maxY) maxY = py4;
    bounds.minX = minX;
    bounds.maxX = maxX;
    bounds.minY = minY;
    bounds.maxY = maxY;
    return bounds;
  }

  // Inclusive AABB overlap (AVM1 MovieClip.hitTest(mc) semantics)
  function aabbOverlap2D(ax, ay, aw, ah, bx, by, bw, bh) {
    return (
      ax <= bx + bw &&
      ax + aw >= bx &&
      ay <= by + bh &&
      ay + ah >= by
    );
  }

  // Strict AABB intersection (AS3 flash.geom.Rectangle.intersects / hitTestObject semantics)
  function aabbIntersects2D(ax, ay, aw, ah, bx, by, bw, bh) {
    return !(
      bx >= ax + aw ||
      bx + bw <= ax ||
      by >= ay + ah ||
      by + bh <= ay
    );
  }

  // Inclusive point-in-AABB (AVM1 MovieClip.hitTest(x, y) semantics)
  function aabbContainsPt2D(x, y, w, h, px, py) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  // Half-open point-in-rect (AS3 flash.geom.Rectangle.contains / hitTestPoint semantics)
  function rectContainsPt2D(x, y, w, h, px, py) {
    return px >= x && px < x + w && py >= y && py < y + h;
  }

  // ===========================================================================
  // 7b. GENERIC 2D GRID, RAYCAST & WEIGHTED EVALUATION KERNELS
  // Zero-DOM, pure numeric offload for strategy boards, pathfinding, cellular
  // automata, and optics — replaces thousands of interpreted VM loop steps with
  // a single deterministic native pass.
  // ===========================================================================

  function gridFindFirst(grid, value, startIdx) {
    if (!grid || !grid.length) return -1;
    const len = grid.length;
    const start = Math.max(0, Number(startIdx) | 0);
    for (let i = start; i < len; i++) {
      if (grid[i] === value) return i;
    }
    return -1;
  }

  function gridCountSigned(grid, weights) {
    let posCount = 0;
    let negCount = 0;
    let posWeight = 0;
    let negWeight = 0;
    if (grid && grid.length) {
      const hasW = Array.isArray(weights);
      const len = grid.length;
      for (let i = 0; i < len; i++) {
        const v = grid[i];
        if (v > 0) {
          posCount++;
          if (hasW) posWeight += Number(weights[v]) || 0;
        } else if (v < 0) {
          negCount++;
          if (hasW) negWeight += Number(weights[-v]) || 0;
        }
      }
    }
    const out = Object.create(null);
    out.posCount = posCount;
    out.negCount = negCount;
    out.posWeight = posWeight;
    out.negWeight = negWeight;
    out.total = posCount + negCount;
    return out;
  }

  function gridEvalSigned(grid, cols, rows, weights, posTables) {
    if (!grid || !grid.length) return 0;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const len = Math.min(grid.length, cCount * rCount);
    const hasW = Array.isArray(weights);
    const hasT = Array.isArray(posTables);
    let score = 0;
    for (let i = 0; i < len; i++) {
      const v = grid[i];
      if (!v) continue;
      const side = v > 0 ? 1 : -1;
      const absV = side > 0 ? v : -v;
      let cellScore = hasW ? (Number(weights[absV]) || 0) : absV;
      if (hasT) {
        const tbl = posTables[absV];
        if (tbl && tbl.length >= len) {
          const idx = side > 0 ? i : ((rCount - 1 - ((i / cCount) | 0)) * cCount + (i % cCount));
          cellScore += Number(tbl[idx]) || 0;
        }
      }
      score += side * cellScore;
    }
    return score;
  }

  function gridRayHits(grid, cols, rows, sq, dirs, targetSign, absMask, maxDist) {
    if (!grid || !dirs || !dirs.length) return false;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const startSq = Number(sq) | 0;
    if (startSq < 0 || startSq >= cCount * rCount) return false;
    const sr = (startSq / cCount) | 0;
    const sc = startSq % cCount;
    const sign = Number(targetSign) | 0;
    const mask = Number(absMask) | 0;
    const limit = maxDist > 0 ? (Number(maxDist) | 0) : Math.max(cCount, rCount);

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      if (!dir || dir.length < 2) continue;
      const dr = Number(dir[0]) | 0;
      const dc = Number(dir[1]) | 0;
      if (dr === 0 && dc === 0) continue;
      let nr = sr + dr;
      let nc = sc + dc;
      let step = 0;
      while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
        const v = grid[nr * cCount + nc];
        if (v !== 0) {
          const vSign = v > 0 ? 1 : -1;
          const absV = vSign > 0 ? v : -v;
          if ((sign === 0 || vSign === sign) && (mask === 0 || (absV < 31 && ((mask & (1 << absV)) !== 0)))) {
            return true;
          }
          break;
        }
        nr += dr;
        nc += dc;
        step++;
      }
    }
    return false;
  }

  function gridCollectSide(grid, side) {
    const out = [];
    if (!grid || !grid.length) return out;
    const len = grid.length;
    const s = Number(side) | 0;
    if (s > 0) {
      for (let i = 0; i < len; i++) { if (grid[i] > 0) out.push(i); }
    } else if (s < 0) {
      for (let i = 0; i < len; i++) { if (grid[i] < 0) out.push(i); }
    } else {
      for (let i = 0; i < len; i++) { if (grid[i] !== 0) out.push(i); }
    }
    return out;
  }

  function gridRayHitsMulti(grid, cols, rows, sq, targetSign, specs) {
    if (!grid || !specs || !specs.length) return false;
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      if (!sp || sp.length < 3) continue;
      if (gridRayHits(grid, cols, rows, sq, sp[0], targetSign, sp[1], sp[2])) return true;
    }
    return false;
  }

  function gridSlideTargets(grid, cols, rows, sq, dirs, side, maxDist) {
    const out = [];
    if (!grid || !dirs || !dirs.length) return out;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const startSq = Number(sq) | 0;
    if (startSq < 0 || startSq >= cCount * rCount) return out;
    const sr = (startSq / cCount) | 0;
    const sc = startSq % cCount;
    const moverSign = Number(side) > 0 ? 1 : (Number(side) < 0 ? -1 : 0);
    const limit = maxDist > 0 ? (Number(maxDist) | 0) : Math.max(cCount, rCount);

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      if (!dir || dir.length < 2) continue;
      const dr = Number(dir[0]) | 0;
      const dc = Number(dir[1]) | 0;
      if (dr === 0 && dc === 0) continue;
      let nr = sr + dr;
      let nc = sc + dc;
      let step = 0;
      while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
        const toSq = nr * cCount + nc;
        const v = grid[toSq];
        if (v === 0) {
          const rec = Object.create(null);
          rec.from = startSq;
          rec.to = toSq;
          rec.cap = -1;
          out.push(rec);
        } else {
          const vSign = v > 0 ? 1 : -1;
          if (moverSign === 0 || vSign === -moverSign) {
            const rec = Object.create(null);
            rec.from = startSq;
            rec.to = toSq;
            rec.cap = toSq;
            out.push(rec);
          }
          break;
        }
        nr += dr;
        nc += dc;
        step++;
      }
    }
    return out;
  }

  function gridSortByScoreDesc(items, scores) {
    if (!Array.isArray(items) || items.length <= 1 || !Array.isArray(scores)) {
      return Array.isArray(items) ? items.slice() : [];
    }
    const n = items.length;
    const idx = new Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort((a, b) => (Number(scores[b]) || 0) - (Number(scores[a]) || 0));
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = items[idx[i]];
    return out;
  }

  /**
   * Generic rule-driven 2D grid move collector for signed piece grids.
   * `rules` is indexed by Math.abs(cellValue):
   *   - Standard slide/leap: { dirs: [[dr,dc],...], maxDist: N }
   *   - Forward step/diag-capture: { mode: 'forward', posDr, negDr, posStartRow, negStartRow,
   *       posPromoRow, negPromoRow, promoVal, epSq }
   */
  function gridCollectMoves(grid, cols, rows, side, rules, onlySq) {
    const out = [];
    if (!grid || !rules) return out;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const total = Math.min(grid.length, cCount * rCount);
    const moverSign = Number(side) > 0 ? 1 : (Number(side) < 0 ? -1 : 0);
    if (moverSign === 0) return out;
    const filterSq = typeof onlySq === 'number' ? (onlySq | 0) : -1;
    const startIdx = filterSq >= 0 ? filterSq : 0;
    const endIdx = filterSq >= 0 ? Math.min(filterSq + 1, total) : total;

    for (let sq = startIdx; sq < endIdx; sq++) {
      const v = grid[sq];
      if (v === 0 || (v > 0 ? 1 : -1) !== moverSign) continue;
      const absV = v > 0 ? v : -v;
      const rule = rules[absV];
      if (!rule) continue;
      const sr = (sq / cCount) | 0;
      const sc = sq % cCount;

      if (rule.mode === 'forward') {
        const dr = moverSign > 0 ? (Number(rule.posDr) | 0) : (Number(rule.negDr) | 0);
        const startRow = moverSign > 0 ? (Number(rule.posStartRow) | 0) : (Number(rule.negStartRow) | 0);
        const promoRow = moverSign > 0 ? (Number(rule.posPromoRow) | 0) : (Number(rule.negPromoRow) | 0);
        const promoVal = Number(rule.promoVal) | 0;
        const epSq = typeof rule.epSq === 'number' ? (rule.epSq | 0) : -1;
        const nr1 = sr + dr;
        if (nr1 >= 0 && nr1 < rCount) {
          const to1 = nr1 * cCount + sc;
          if (grid[to1] === 0) {
            const rec1 = Object.create(null);
            rec1.from = sq; rec1.to = to1; rec1.cap = -1;
            if (promoVal && nr1 === promoRow) rec1.promo = promoVal;
            out.push(rec1);
            if (sr === startRow) {
              const nr2 = sr + dr * 2;
              if (nr2 >= 0 && nr2 < rCount) {
                const to2 = nr2 * cCount + sc;
                if (grid[to2] === 0) {
                  const rec2 = Object.create(null);
                  rec2.from = sq; rec2.to = to2; rec2.cap = -1;
                  out.push(rec2);
                }
              }
            }
          }
          for (let dci = 0; dci < 2; dci++) {
            const nc = sc + (dci === 0 ? -1 : 1);
            if (nc < 0 || nc >= cCount) continue;
            const cTo = nr1 * cCount + nc;
            const tv = grid[cTo];
            if (tv !== 0 && (tv > 0 ? 1 : -1) === -moverSign) {
              const recC = Object.create(null);
              recC.from = sq; recC.to = cTo; recC.cap = cTo;
              if (promoVal && nr1 === promoRow) recC.promo = promoVal;
              out.push(recC);
            } else if (epSq >= 0 && cTo === epSq) {
              const epCap = sr * cCount + nc;
              const ev = grid[epCap];
              if (ev !== 0 && (ev > 0 ? 1 : -1) === -moverSign) {
                const recE = Object.create(null);
                recE.from = sq; recE.to = cTo; recE.cap = epCap;
                out.push(recE);
              }
            }
          }
        }
        continue;
      }

      const dirs = rule.dirs;
      if (!dirs || !dirs.length) continue;
      const limit = rule.maxDist > 0 ? (Number(rule.maxDist) | 0) : Math.max(cCount, rCount);
      for (let d = 0; d < dirs.length; d++) {
        const dir = dirs[d];
        if (!dir || dir.length < 2) continue;
        const dr = Number(dir[0]) | 0;
        const dc = Number(dir[1]) | 0;
        if (dr === 0 && dc === 0) continue;
        let nr = sr + dr;
        let nc = sc + dc;
        let step = 0;
        while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
          const toSq = nr * cCount + nc;
          const tv = grid[toSq];
          if (tv === 0) {
            const rec = Object.create(null);
            rec.from = sq; rec.to = toSq; rec.cap = -1;
            out.push(rec);
          } else {
            if ((tv > 0 ? 1 : -1) === -moverSign) {
              const rec = Object.create(null);
              rec.from = sq; rec.to = toSq; rec.cap = toSq;
              out.push(rec);
            }
            break;
          }
          nr += dr;
          nc += dc;
          step++;
        }
      }
    }
    return out;
  }

  /**
   * Generic 2D grid constraint filter: tests each candidate move in-place on `grid`
   * and keeps only moves that leave `trackedSq` free from all ray/leap threats in `attackSpecs`.
   */
  function gridFilterSafeMoves(grid, cols, rows, moves, trackedSq, enemySign, attackSpecs) {
    const out = [];
    if (!grid || !Array.isArray(moves) || moves.length === 0) return out;
    const tSq = Number(trackedSq) | 0;
    if (tSq < 0) return moves.slice();

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      if (!mv) continue;
      const from = mv.from | 0;
      const to = mv.to | 0;
      const cap = typeof mv.cap === 'number' ? (mv.cap | 0) : -1;
      const auxFrom = typeof mv.auxFrom === 'number' ? (mv.auxFrom | 0) : -1;
      const auxTo = typeof mv.auxTo === 'number' ? (mv.auxTo | 0) : -1;

      const origFrom = grid[from];
      const origTo = grid[to];
      const hasDistinctCap = cap >= 0 && cap !== to;
      const origCap = hasDistinctCap ? grid[cap] : 0;
      const hasAux = auxFrom >= 0 && auxTo >= 0;
      const origAuxFrom = hasAux ? grid[auxFrom] : 0;
      const origAuxTo = hasAux ? grid[auxTo] : 0;

      grid[from] = 0;
      if (hasDistinctCap) grid[cap] = 0;
      grid[to] = mv.promo ? (origFrom > 0 ? mv.promo : -mv.promo) : origFrom;
      if (hasAux) {
        grid[auxFrom] = 0;
        grid[auxTo] = origAuxFrom;
      }

      const curTracked = from === tSq ? to : tSq;
      const hit = gridRayHitsMulti(grid, cols, rows, curTracked, enemySign, attackSpecs);

      if (hasAux) {
        grid[auxTo] = origAuxTo;
        grid[auxFrom] = origAuxFrom;
      }
      grid[to] = origTo;
      if (hasDistinctCap) grid[cap] = origCap;
      grid[from] = origFrom;

      if (!hit) out.push(mv);
    }
    return out;
  }

  /**
   * Generic 2D grid batch move evaluator: applies each candidate move in-place on `grid`,
   * computes `gridEvalSigned(grid, cols, rows, weights, posTables) * evalSide`, restores `grid`,
   * and returns `{ scores, maxScore, minScore, bestIdx, worstIdx }`.
   */
  function gridEvalMoves(grid, cols, rows, moves, weights, posTables, evalSide) {
    const res = Object.create(null);
    const scores = [];
    let maxScore = -Infinity;
    let minScore = Infinity;
    let bestIdx = -1;
    let worstIdx = -1;
    const sign = Number(evalSide) < 0 ? -1 : 1;

    if (grid && Array.isArray(moves) && moves.length > 0) {
      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        if (!mv) { scores.push(0); continue; }
        const from = mv.from | 0;
        const to = mv.to | 0;
        const cap = typeof mv.cap === 'number' ? (mv.cap | 0) : -1;
        const auxFrom = typeof mv.auxFrom === 'number' ? (mv.auxFrom | 0) : -1;
        const auxTo = typeof mv.auxTo === 'number' ? (mv.auxTo | 0) : -1;

        const origFrom = grid[from];
        const origTo = grid[to];
        const hasDistinctCap = cap >= 0 && cap !== to;
        const origCap = hasDistinctCap ? grid[cap] : 0;
        const hasAux = auxFrom >= 0 && auxTo >= 0;
        const origAuxFrom = hasAux ? grid[auxFrom] : 0;
        const origAuxTo = hasAux ? grid[auxTo] : 0;

        grid[from] = 0;
        if (hasDistinctCap) grid[cap] = 0;
        grid[to] = mv.promo ? (origFrom > 0 ? mv.promo : -mv.promo) : origFrom;
        if (hasAux) {
          grid[auxFrom] = 0;
          grid[auxTo] = origAuxFrom;
        }

        const sc = gridEvalSigned(grid, cols, rows, weights, posTables) * sign;

        if (hasAux) {
          grid[auxTo] = origAuxTo;
          grid[auxFrom] = origAuxFrom;
        }
        grid[to] = origTo;
        if (hasDistinctCap) grid[cap] = origCap;
        grid[from] = origFrom;

        scores.push(sc);
        if (sc > maxScore) { maxScore = sc; bestIdx = i; }
        if (sc < minScore) { minScore = sc; worstIdx = i; }
      }
    }

    res.scores = scores;
    res.maxScore = bestIdx >= 0 ? maxScore : 0;
    res.minScore = worstIdx >= 0 ? minScore : 0;
    res.bestIdx = bestIdx;
    res.worstIdx = worstIdx;
    return res;
  }

  // ===========================================================================
  // 8. STANDALONE EXPORT (UMD / IIFE PEER MODULE CONVENTION)
  // ===========================================================================

  const ASTMathsEngine = Object.freeze({
    VERSION,
    LANES,
    REASONS,
    INVARIANTS,
    CONTRACTS,
    BATCH_OPS,
    BATCH_CONTRACT,

    // Primary explicit if/then/else entry gate
    evaluate,
    route: evaluate,

    // Composable deterministic boxes (callable directly to keep handlers light)
    addStepBox,
    slideIndexBox,
    wrapBox,
    clockStepBox,
    accumulateBox,
    gateBox,
    affineMapBox,
    ledgerSegmentBox,
    dragOffloadBox,
    trackballBox,
    rotateDialBox,
    complexEscalationBox,

    // Flat typed-array 60 FPS batch co-processor, LUTs & pure scene accelerator
    createBatchKernel,
    getUnitCircleLut,
    isTimeDependentExpr,
    tryCompileBindingSlot,
    createSceneAccelerator,

    // Pure 2D affine matrix & AABB geometry primitives (SWF AVM1 / AVM2)
    mulMat2DInto,
    invertMat2DInto,
    transformAABB2DInto,
    expandAABB2DByMat,
    aabbOverlap2D,
    aabbIntersects2D,
    aabbContainsPt2D,
    rectContainsPt2D,

    // Generic 2D grid, raycast & weighted evaluation offload kernels
    gridFindFirst,
    gridCollectSide,
    gridCountSigned,
    gridEvalSigned,
    gridRayHits,
    gridRayHitsMulti,
    gridSlideTargets,
    gridSortByScoreDesc,
    gridCollectMoves,
    gridFilterSafeMoves,
    gridEvalMoves,

    // Composition & side-by-side additive validation
    runPipeline,
    compareWithLegacy
  });

  global.ASTMathsEngine = ASTMathsEngine;
  if (typeof window !== 'undefined') window.ASTMathsEngine = ASTMathsEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTMathsEngine;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
