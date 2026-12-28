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
  // 8. STANDALONE EXPORT (UMD / IIFE PEER MODULE CONVENTION)
  // ===========================================================================

  let _batchMod = global.ASTMathsBatch || (typeof window !== 'undefined' ? window.ASTMathsBatch : null);
  if (!_batchMod && typeof require === 'function') {
    try { _batchMod = require('./ast-maths-batch.js'); } catch (_) {}
  }
  let _gridMod = global.ASTMathsGrid || (typeof window !== 'undefined' ? window.ASTMathsGrid : null);
  if (!_gridMod && typeof require === 'function') {
    try { _gridMod = require('./ast-maths-grid.js'); } catch (_) {}
  }

  const ASTMathsEngine = Object.freeze(Object.assign(
    {
      VERSION,
      LANES,
      REASONS,
      INVARIANTS,
      CONTRACTS,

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

      // Composition & side-by-side additive validation
      runPipeline,
      compareWithLegacy
    },
    _batchMod || {},
    _gridMod || {}
  ));

  global.ASTMathsEngine = ASTMathsEngine;
  if (typeof window !== 'undefined') window.ASTMathsEngine = ASTMathsEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTMathsEngine;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
