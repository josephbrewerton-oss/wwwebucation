/**
 * static/player/ast-maths-batch.js
 * Flat Typed-Array 60 FPS Batch Co-Processor, Scene Accelerator, 2D Affine/AABB & 3D Batch Projection
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-maths-engine.js.
 */
(function (global) {
  'use strict';

  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function clampNum(v, lo, hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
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
  // 7C. ZX81 FIXED-BUFFER 3D BATCH PROJECTOR & ZERO-GC TYPED-ARRAY SEARCH KERNEL
  // ===========================================================================
  // Inspired by 1K ZX81 memory discipline:
  //   1. project3DBatchInto: projects N 3D world vertices from a flat Float64Array
  //      into caller-owned SoA output buffers with zero object allocations.
  //   2. gridHashPosition: deterministic 32-bit Zobrist hash over signed grids
  //      using a single lazily-allocated Int32Array key table.
  //   3. gridSearchBestMove: generic rule-driven alpha-beta + capture quiescence
  //      using a fixed single-allocation typed-array arena (~48 KB):
  //      - 0x88 mailbox Int32Array(128) for branchless bounds checks
  //      - 32-bit bit-packed moves in a flat Int32Array stack (zero JS objects)
  //      - O(1) incremental material + PST evaluation in make/unmake
  //      - Fixed 4096-entry direct-mapped Zobrist transposition table
  //      Supports both standard ray/leap/forward-pawn grids and jump-chain grids.

  function project3DBatchInto(worldXYZ, count, basis, cx, cy, outX, outY, outZ, outScale, outOpacity, summaryOut) {
    const n = count > 0 ? (count | 0) : 0;
    const res = summaryOut || { meanZ: 0, meanOpacity: 1.0 };
    if (!worldXYZ || !basis || n <= 0) {
      res.meanZ = 0;
      res.meanOpacity = 1.0;
      return res;
    }

    const cosY = basis.cosY;
    const sinY = basis.sinY;
    const cosP = basis.cosP;
    const sinP = basis.sinP;
    const cosR = basis.cosR;
    const sinR = basis.sinR;
    const focal = basis.focalLength;
    const totalDist = basis.totalDist;
    const invFocalAtDist = basis.invFocalAtDist;
    const ox = Number.isFinite(cx) ? cx : 400;
    const oy = Number.isFinite(cy) ? cy : 240;

    let totalZ = 0;
    let totalOp = 0;

    for (let k = 0; k < n; k++) {
      const o = k * 3;
      const nx = worldXYZ[o];
      const ny = worldXYZ[o + 1];
      const nz = worldXYZ[o + 2];

      const x1 = nx * cosY + nz * sinY;
      const z1 = -nx * sinY + nz * cosY;

      const y2 = ny * cosP - z1 * sinP;
      const z2 = ny * sinP + z1 * cosP;

      const x3 = x1 * cosR - y2 * sinR;
      const y3 = x1 * sinR + y2 * cosR;

      const zCam = z2 + totalDist;
      const safeZ = zCam > 20 ? zCam : 20;
      const scale = focal / safeZ;
      const px = ox + x3 * scale;
      const py = oy + y3 * scale;

      let op = 0.55 + 0.45 * (scale * invFocalAtDist);
      if (op > 1.0) op = 1.0;
      else if (op < 0.45) op = 0.45;

      if (outX) outX[k] = Number.isFinite(px) ? px : ox;
      if (outY) outY[k] = Number.isFinite(py) ? py : oy;
      if (outZ) outZ[k] = Number.isFinite(z2) ? z2 : 0;
      if (outScale) outScale[k] = Number.isFinite(scale) ? scale : 1.0;
      if (outOpacity) outOpacity[k] = Number.isFinite(op) ? op : 1.0;

      totalZ += Number.isFinite(z2) ? z2 : 0;
      totalOp += Number.isFinite(op) ? op : 1.0;
    }

    res.meanZ = totalZ / n;
    res.meanOpacity = totalOp / n;
    return res;
  }

  const ASTMathsBatch = Object.freeze({
    BATCH_OPS,
    BATCH_CONTRACT,
    createBatchKernel,
    getUnitCircleLut,
    project3DBatchInto,
    isTimeDependentExpr,
    tryCompileBindingSlot,
    createSceneAccelerator,
    mulMat2DInto,
    invertMat2DInto,
    transformAABB2DInto,
    expandAABB2DByMat,
    aabbOverlap2D,
    aabbIntersects2D,
    aabbContainsPt2D,
    rectContainsPt2D
  });

  global.ASTMathsBatch = ASTMathsBatch;
  if (typeof window !== 'undefined') window.ASTMathsBatch = ASTMathsBatch;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTMathsBatch;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
