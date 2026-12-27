/**
 * static/player/ast-arcade-runtime.js
 *
 * St Joseph's Educational Media Suite — Native Declarative Game & Simulation Primitives
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded peer module (0 KB added to initial SPA/player boot).
 * Implements four pure-W3C-SVG, zero-dependency, zero-GC-in-hot-loop primitives
 * for declarative .ast / .astb cartridges:
 *   1. Typed Entity Pools (:entity-pool) — Float32Array SoA + pooled SVG <use> nodes
 *   2. Native Pool Collisions (:collide) — AABB/circle SoA collision + declarative hits
 *   3. 2D Grid / Tilemap (:grid) — Uint8Array flat grids + cellular automata rules
 *   4. Independent Symbol Timelines (:clip-timeline) — Flash-style nested frame cycles & path morphs
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const XLINK_NS = 'http://www.w3.org/1999/xlink';

  // ===========================================================================
  // Transputer-Style Zero-Allocation Spatial & Branchless Sorting Kernel
  // Pure 31-bit signed integer (Smi) keys — zero HeapNumber boxing, zero GC.
  // ===========================================================================
  function _mortonPart1By1(n) {
    let x = n & 0x00003fff;
    x = (x | (x << 8)) & 0x00ff00ff;
    x = (x | (x << 4)) & 0x0f0f0f0f;
    x = (x | (x << 2)) & 0x33333333;
    x = (x | (x << 1)) & 0x55555555;
    return x;
  }

  function morton2D(x, y) {
    return (_mortonPart1By1(x) | (_mortonPart1By1(y) << 1));
  }

  // Exact order-preserving 1/64-px fixed-point Smi integer key
  function floatToSmiKey(v) {
    return (v * 64) | 0;
  }

  // Optimal compare-and-swap primitive on parallel Smi Int32Array (keys, idx)
  function _casKI(keys, idx, i, j) {
    const ka = keys[i];
    const kb = keys[j];
    if (ka > kb) {
      keys[i] = kb;
      keys[j] = ka;
      const ti = idx[i];
      idx[i] = idx[j];
      idx[j] = ti;
    }
  }

  // Zero-allocation paired Smi (Int32Array keys, Int32Array idx) sorter:
  // - Optimal sorting networks for n <= 6
  // - Fast-path insertion sort for n <= 48
  // - Ciura-gap Shell sort for larger N (0 scratch allocations)
  const _CIURA_GAPS = [701, 301, 132, 57, 23, 10, 4, 1];
  function sortKeyIdxNet(keys, idx, n) {
    if (n <= 1) return;
    if (n === 2) { _casKI(keys, idx, 0, 1); return; }
    if (n === 3) {
      _casKI(keys, idx, 0, 2); _casKI(keys, idx, 0, 1); _casKI(keys, idx, 1, 2);
      return;
    }
    if (n === 4) {
      _casKI(keys, idx, 0, 2); _casKI(keys, idx, 1, 3);
      _casKI(keys, idx, 0, 1); _casKI(keys, idx, 2, 3); _casKI(keys, idx, 1, 2);
      return;
    }
    if (n === 5) {
      _casKI(keys, idx, 0, 1); _casKI(keys, idx, 3, 4); _casKI(keys, idx, 2, 4);
      _casKI(keys, idx, 2, 3); _casKI(keys, idx, 0, 3); _casKI(keys, idx, 0, 2);
      _casKI(keys, idx, 1, 4); _casKI(keys, idx, 1, 3); _casKI(keys, idx, 1, 2);
      return;
    }
    if (n === 6) {
      _casKI(keys, idx, 1, 2); _casKI(keys, idx, 4, 5); _casKI(keys, idx, 0, 2);
      _casKI(keys, idx, 3, 5); _casKI(keys, idx, 0, 1); _casKI(keys, idx, 3, 4);
      _casKI(keys, idx, 2, 5); _casKI(keys, idx, 0, 3); _casKI(keys, idx, 1, 4);
      _casKI(keys, idx, 2, 4); _casKI(keys, idx, 1, 3); _casKI(keys, idx, 2, 3);
      return;
    }
    if (n <= 48) {
      for (let i = 1; i < n; i++) {
        const k = keys[i], id = idx[i];
        let j = i - 1;
        if (keys[j] <= k) continue;
        while (j >= 0 && keys[j] > k) {
          keys[j + 1] = keys[j];
          idx[j + 1] = idx[j];
          j--;
        }
        keys[j + 1] = k;
        idx[j + 1] = id;
      }
      return;
    }
    for (let g = 0; g < _CIURA_GAPS.length; g++) {
      const gap = _CIURA_GAPS[g];
      if (gap >= n) continue;
      for (let i = gap; i < n; i++) {
        const k = keys[i], id = idx[i];
        let j = i;
        while (j >= gap && keys[j - gap] > k) {
          keys[j] = keys[j - gap];
          idx[j] = idx[j - gap];
          j -= gap;
        }
        keys[j] = k;
        idx[j] = id;
      }
    }
  }

  function _toNum(v, fallback) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
    return fallback;
  }

  function _resolveNumericParam(engine, spec, fallback) {
    if (typeof spec === 'number' && Number.isFinite(spec)) return spec;
    if (typeof spec !== 'string') return fallback;
    const s = spec.trim();
    if (!s) return fallback;
    const directNum = Number(s);
    if (Number.isFinite(directNum)) return directNum;
    if (engine) {
      if (engine.vars && typeof engine.vars[s] === 'number' && Number.isFinite(engine.vars[s])) {
        return engine.vars[s];
      }
      if (engine.computed && typeof engine.computed[s] === 'number' && Number.isFinite(engine.computed[s])) {
        return engine.computed[s];
      }
      if (typeof engine.compileAstFn === 'function') {
        try {
          const fn = engine.compileAstFn(s);
          if (typeof fn === 'function') {
            const val = fn(engine.progress || 0, engine.vars || {}, engine.computed || engine.vars || {}, Math);
            if (typeof val === 'number' && Number.isFinite(val)) return val;
          }
        } catch (_) {}
      }
    }
    return fallback;
  }

  function _queryStageEl(stageSvg, selector) {
    if (!stageSvg || !selector || typeof selector !== 'string') return null;
    const sel = selector.trim();
    if (!sel) return null;
    try {
      if (typeof stageSvg.querySelector === 'function') {
        const found = stageSvg.querySelector(sel.startsWith('#') || sel.startsWith('.') ? sel : `#${sel}`);
        if (found) return found;
      }
      if (sel.startsWith('#') && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        return document.getElementById(sel.slice(1));
      }
    } catch (_) {}
    return null;
  }

  function _createSvgEl(doc, tag) {
    if (!doc) return null;
    if (typeof doc.createElementNS === 'function') {
      return doc.createElementNS(SVG_NS, tag);
    }
    if (typeof doc.createElement === 'function') {
      return doc.createElement(tag);
    }
    return null;
  }

  function _setUseHref(el, symbolHref) {
    if (!el || typeof el.setAttribute !== 'function') return;
    const href = symbolHref.startsWith('#') ? symbolHref : `#${symbolHref}`;
    el.setAttribute('href', href);
    if (typeof el.setAttributeNS === 'function') {
      try { el.setAttributeNS(XLINK_NS, 'xlink:href', href); } catch (_) {}
    }
  }

  function _writeEngineVar(engine, name, val) {
    if (!engine || !name) return;
    if (typeof engine.setVar === 'function') {
      engine.setVar(name, val);
    } else {
      if (!engine.vars) engine.vars = {};
      engine.vars[name] = val;
    }
  }

  function _triggerSoundCue(engine, soundSpec) {
    if (!engine || !soundSpec || engine.muted || engine.volume === 0) return;
    const spec = String(soundSpec).trim();
    if (!spec) return;
    const synth = engine.audioSynth;
    if (synth) {
      if (spec === 'chime' || spec === 'success') {
        if (typeof synth.playSuccessChime === 'function') { synth.playSuccessChime(); return; }
      } else if (spec === 'click' || spec === 'tick') {
        if (typeof synth.playSwitchClick === 'function') { synth.playSwitchClick(); return; }
      } else if (spec === 'error' || spec === 'hit' || spec === 'buzz') {
        if (typeof synth.playErrorTone === 'function') { synth.playErrorTone(); return; }
      }
    }
    // Numeric frequency or comma-separated frequencies via gesture subsystem or direct WebAudio
    const gestures = engine.gestureSubsystem || (typeof window !== 'undefined' && window.astGestureSubsystem);
    if (gestures && typeof gestures._playToneSpec === 'function') {
      gestures._playToneSpec(spec);
    } else if (gestures && typeof gestures.playAudioTone === 'function') {
      const hz = parseFloat(spec);
      if (Number.isFinite(hz) && hz > 0) gestures.playAudioTone(hz, 'sine', 0.1, 0.16);
    }
  }

  function _parseBoundsRect(raw) {
    if (Array.isArray(raw) && raw.length >= 4) {
      return [_toNum(raw[0], 0), _toNum(raw[1], 0), _toNum(raw[2], 800), _toNum(raw[3], 480)];
    }
    if (typeof raw === 'string' && raw.trim()) {
      const parts = raw.split(/[\s,]+/).map(Number).filter(Number.isFinite);
      if (parts.length >= 4) return [parts[0], parts[1], parts[2], parts[3]];
    }
    return [0, 0, 800, 480];
  }

  // ===========================================================================
  // 1. Typed SoA Entity Pool (:entity-pool)
  // ===========================================================================
  class ASTEntityPool {
    constructor(config, engine, stageSvg) {
      this.config = config || {};
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.id = String(this.config.id || 'pool');
      this.symbol = String(this.config.symbol || '').trim();
      this.capacity = Math.max(1, Math.min(2048, Math.round(_toNum(this.config.capacity, 32))));
      this.defaultW = Math.max(1, _toNum(this.config.width, 16));
      this.defaultH = Math.max(1, _toNum(this.config.height, 16));
      this.defaultR = Math.max(1, _toNum(this.config.radius, Math.max(this.defaultW, this.defaultH) * 0.5));
      this.gravity = _toNum(this.config.gravity, 0);
      this.drag = Math.max(0, Math.min(1, _toNum(this.config.drag, 0)));
      this.boundsMode = String(this.config.bounds || 'despawn').toLowerCase();
      const br = _parseBoundsRect(this.config.boundsRect);
      this.minX = br[0];
      this.minY = br[1];
      this.maxX = br[0] + br[2];
      this.maxY = br[1] + br[3];
      this.defaultTtl = _toNum(this.config.ttl, 0);
      this.defaultHp = Math.max(1, _toNum(this.config.hp, 1));
      this.autoSpawnRate = Math.max(0, _toNum(this.config.autoSpawnRate, 0));
      this.initialCount = Math.max(0, Math.min(this.capacity, Math.round(_toNum(this.config.initialCount, 0))));
      this.countVar = this.config.countVar ? String(this.config.countVar) : '';
      this.fill = this.config.fill ? String(this.config.fill) : '#38bdf8';

      // Structure-of-Arrays (SoA) typed buffers — allocated once, zero GC in tick()
      const cap = this.capacity;
      this.active = new Uint8Array(cap);
      this.x = new Float32Array(cap);
      this.y = new Float32Array(cap);
      this.vx = new Float32Array(cap);
      this.vy = new Float32Array(cap);
      this.ax = new Float32Array(cap);
      this.ay = new Float32Array(cap);
      this.r = new Float32Array(cap);
      this.w = new Float32Array(cap);
      this.h = new Float32Array(cap);
      this.hp = new Float32Array(cap);
      this.maxHp = new Float32Array(cap);
      this.ttl = new Float32Array(cap);
      this.age = new Float32Array(cap);
      this.rot = new Float32Array(cap);
      this.scale = new Float32Array(cap);
      this.state = new Int16Array(cap);
      this.frame = new Int16Array(cap);

      // Dirty tracking buffers to avoid redundant SVG DOM writes
      this._lastX = new Float32Array(cap);
      this._lastY = new Float32Array(cap);
      this._lastRot = new Float32Array(cap);
      this._lastScale = new Float32Array(cap);
      this._lastVis = new Uint8Array(cap);
      this._lastX.fill(NaN);
      this._lastY.fill(NaN);

      this.nodes = new Array(cap);
      this.activeCount = 0;
      this._lastReportedCount = -1;
      this._nextFreeHint = 0;
      this._autoSpawnAccum = 0;
      this._seed = 0x9e3779b9 ^ (this.id.length * 2654435761);
      this._ownsContainer = false;
      this.containerEl = null;

      this._initDom();
      this._spawnInitial();
      this._syncCountVar();
    }

    _nextRand() {
      // Deterministic fast xorshift32 (no Math.random GC / reproducible replays)
      let x = this._seed | 0;
      if (x === 0) x = 0x6d2b79f5;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      this._seed = x;
      return ((x >>> 0) / 4294967296);
    }

    _initDom() {
      if (!this.stageSvg) return;
      const doc = this.stageSvg.ownerDocument || (typeof document !== 'undefined' ? document : null);
      if (!doc) return;
      let parent = this.config.container ? _queryStageEl(this.stageSvg, this.config.container) : null;
      if (!parent) {
        parent = _createSvgEl(doc, 'g');
        if (parent) {
          parent.setAttribute('id', `ast-pool-${this.id}`);
          parent.setAttribute('data-ast-pool', this.id);
          if (typeof this.stageSvg.appendChild === 'function') {
            this.stageSvg.appendChild(parent);
          }
          this._ownsContainer = true;
        }
      }
      this.containerEl = parent;
      if (!parent) return;

      for (let i = 0; i < this.capacity; i++) {
        let node = null;
        if (this.symbol) {
          node = _createSvgEl(doc, 'use');
          if (node) _setUseHref(node, this.symbol);
        } else {
          node = _createSvgEl(doc, 'circle');
          if (node) {
            node.setAttribute('r', String(this.defaultR));
            node.setAttribute('fill', this.fill);
          }
        }
        if (node) {
          node.setAttribute('display', 'none');
          node.setAttribute('data-pool-id', this.id);
          node.setAttribute('data-pool-idx', String(i));
          if (typeof parent.appendChild === 'function') {
            parent.appendChild(node);
          }
        }
        this.nodes[i] = node;
      }
    }

    _spawnInitial() {
      for (let i = 0; i < this.initialCount; i++) {
        this.spawn({});
      }
    }

    _syncCountVar() {
      if (this.countVar && this.activeCount !== this._lastReportedCount) {
        this._lastReportedCount = this.activeCount;
        _writeEngineVar(this.engine, this.countVar, this.activeCount);
      }
    }

    spawn(opts) {
      const cap = this.capacity;
      let slot = -1;
      for (let n = 0; n < cap; n++) {
        const idx = (this._nextFreeHint + n) % cap;
        if (this.active[idx] === 0) {
          slot = idx;
          this._nextFreeHint = (idx + 1) % cap;
          break;
        }
      }
      if (slot === -1) return -1;

      const o = opts || {};
      const cfg = this.config;
      const baseX = _resolveNumericParam(this.engine, o.x !== undefined ? o.x : cfg.spawnX, (this.minX + this.maxX) * 0.5);
      const baseY = _resolveNumericParam(this.engine, o.y !== undefined ? o.y : cfg.spawnY, (this.minY + this.maxY) * 0.5);
      const baseVx = _resolveNumericParam(this.engine, o.vx !== undefined ? o.vx : cfg.spawnVx, 0);
      const baseVy = _resolveNumericParam(this.engine, o.vy !== undefined ? o.vy : cfg.spawnVy, 0);

      const jx = _toNum(o.jitterX !== undefined ? o.jitterX : cfg.spawnJitterX, 0);
      const jy = _toNum(o.jitterY !== undefined ? o.jitterY : cfg.spawnJitterY, 0);
      const jvx = _toNum(o.jitterVx !== undefined ? o.jitterVx : cfg.spawnJitterVx, 0);
      const jvy = _toNum(o.jitterVy !== undefined ? o.jitterVy : cfg.spawnJitterVy, 0);

      this.active[slot] = 1;
      this.x[slot] = baseX + (jx > 0 ? (this._nextRand() * 2 - 1) * jx : 0);
      this.y[slot] = baseY + (jy > 0 ? (this._nextRand() * 2 - 1) * jy : 0);
      this.vx[slot] = baseVx + (jvx > 0 ? (this._nextRand() * 2 - 1) * jvx : 0);
      this.vy[slot] = baseVy + (jvy > 0 ? (this._nextRand() * 2 - 1) * jvy : 0);
      this.ax[slot] = _toNum(o.ax, 0);
      this.ay[slot] = _toNum(o.ay, 0);
      this.r[slot] = Math.max(1, _toNum(o.r !== undefined ? o.r : o.radius, this.defaultR));
      this.w[slot] = Math.max(1, _toNum(o.w !== undefined ? o.w : o.width, this.defaultW));
      this.h[slot] = Math.max(1, _toNum(o.h !== undefined ? o.h : o.height, this.defaultH));
      const hpVal = Math.max(1, _toNum(o.hp, this.defaultHp));
      this.hp[slot] = hpVal;
      this.maxHp[slot] = hpVal;
      this.ttl[slot] = Math.max(0, _toNum(o.ttl, this.defaultTtl));
      this.age[slot] = 0;
      this.rot[slot] = _toNum(o.rot, 0);
      this.scale[slot] = _toNum(o.scale, 1);
      this.state[slot] = Math.round(_toNum(o.state, 0));
      this.frame[slot] = Math.round(_toNum(o.frame, 0));

      this.activeCount++;
      this._commitSlotSvg(slot);
      this._syncCountVar();
      return slot;
    }

    despawn(slot) {
      if (slot < 0 || slot >= this.capacity || this.active[slot] === 0) return false;
      this.active[slot] = 0;
      this.activeCount = Math.max(0, this.activeCount - 1);
      if (this._lastVis[slot] !== 0) {
        this._lastVis[slot] = 0;
        const node = this.nodes[slot];
        if (node && typeof node.setAttribute === 'function') {
          node.setAttribute('display', 'none');
        }
      }
      this._syncCountVar();
      return true;
    }

    clear() {
      for (let i = 0; i < this.capacity; i++) {
        if (this.active[i]) {
          this.active[i] = 0;
        }
        if (this._lastVis[i] !== 0) {
          this._lastVis[i] = 0;
          const node = this.nodes[i];
          if (node && typeof node.setAttribute === 'function') {
            node.setAttribute('display', 'none');
          }
        }
      }
      this.activeCount = 0;
      this._nextFreeHint = 0;
      this._autoSpawnAccum = 0;
      this._syncCountVar();
    }

    reset() {
      this._seed = 0x9e3779b9 ^ (this.id.length * 2654435761);
      this.clear();
      this._spawnInitial();
      this._syncCountVar();
    }

    _commitSlotSvg(i) {
      const node = this.nodes[i];
      if (!node || typeof node.setAttribute !== 'function') return;
      if (this._lastVis[i] !== 1) {
        this._lastVis[i] = 1;
        if (typeof node.removeAttribute === 'function') node.removeAttribute('display');
        else node.setAttribute('display', 'inline');
      }
      const rx = Math.round(this.x[i] * 10) * 0.1;
      const ry = Math.round(this.y[i] * 10) * 0.1;
      const rr = Math.round(this.rot[i] * 10) * 0.1;
      const rs = Math.round(this.scale[i] * 100) * 0.01;
      if (
        rx === this._lastX[i] &&
        ry === this._lastY[i] &&
        rr === this._lastRot[i] &&
        rs === this._lastScale[i]
      ) {
        return;
      }
      this._lastX[i] = rx;
      this._lastY[i] = ry;
      this._lastRot[i] = rr;
      this._lastScale[i] = rs;
      let tf;
      if (rr === 0 && rs === 1) {
        tf = `translate(${rx} ${ry})`;
      } else if (rs === 1) {
        tf = `translate(${rx} ${ry}) rotate(${rr})`;
      } else if (rr === 0) {
        tf = `translate(${rx} ${ry}) scale(${rs})`;
      } else {
        tf = `translate(${rx} ${ry}) rotate(${rr}) scale(${rs})`;
      }
      const rb = global.ASTSharedRenderBoundary;
      if (rb && typeof rb.commitSvgTransform === 'function') {
        rb.commitSvgTransform(node, tf, { allowUse: true });
      } else {
        node.setAttribute('transform', tf);
      }
    }

    step(dt) {
      if (dt <= 0) return;
      if (this.autoSpawnRate > 0) {
        this._autoSpawnAccum += dt * this.autoSpawnRate;
        while (this._autoSpawnAccum >= 1) {
          this._autoSpawnAccum -= 1;
          this.spawn({});
        }
      }
      if (this.activeCount === 0) return;

      const cap = this.capacity;
      const grav = this.gravity;
      const damp = this.drag > 0 ? Math.max(0, 1 - this.drag * dt) : 1;
      const minX = this.minX;
      const maxX = this.maxX;
      const minY = this.minY;
      const maxY = this.maxY;
      const bMode = this.boundsMode;

      for (let i = 0; i < cap; i++) {
        if (this.active[i] === 0) continue;
        const nextAge = this.age[i] + dt;
        this.age[i] = nextAge;
        const limitTtl = this.ttl[i];
        if (limitTtl > 0 && nextAge >= limitTtl) {
          this.despawn(i);
          continue;
        }

        let vx = (this.vx[i] + this.ax[i] * dt) * damp;
        let vy = (this.vy[i] + (this.ay[i] + grav) * dt) * damp;
        let x = this.x[i] + vx * dt;
        let y = this.y[i] + vy * dt;
        const rad = this.r[i];

        if (bMode === 'despawn') {
          if (x + rad < minX || x - rad > maxX || y + rad < minY || y - rad > maxY) {
            this.despawn(i);
            continue;
          }
        } else if (bMode === 'bounce') {
          if (x - rad < minX) { x = minX + rad; vx = Math.abs(vx); }
          else if (x + rad > maxX) { x = maxX - rad; vx = -Math.abs(vx); }
          if (y - rad < minY) { y = minY + rad; vy = Math.abs(vy); }
          else if (y + rad > maxY) { y = maxY - rad; vy = -Math.abs(vy); }
        } else if (bMode === 'clamp') {
          if (x - rad < minX) { x = minX + rad; vx = 0; }
          else if (x + rad > maxX) { x = maxX - rad; vx = 0; }
          if (y - rad < minY) { y = minY + rad; vy = 0; }
          else if (y + rad > maxY) { y = maxY - rad; vy = 0; }
        } else if (bMode === 'wrap') {
          if (x < minX) x = maxX;
          else if (x > maxX) x = minX;
          if (y < minY) y = maxY;
          else if (y > maxY) y = minY;
        }

        this.vx[i] = vx;
        this.vy[i] = vy;
        this.x[i] = x;
        this.y[i] = y;
        this._commitSlotSvg(i);
      }
      this._syncCountVar();
    }

    destroy() {
      this.clear();
      if (this._ownsContainer && this.containerEl && this.containerEl.parentNode) {
        try { this.containerEl.parentNode.removeChild(this.containerEl); } catch (_) {}
      } else if (this.containerEl) {
        for (let i = 0; i < this.nodes.length; i++) {
          const n = this.nodes[i];
          if (n && n.parentNode === this.containerEl) {
            try { this.containerEl.removeChild(n); } catch (_) {}
          }
        }
      }
      this.nodes.length = 0;
    }
  }

  // ===========================================================================
  // 2. Native Pool Collision Evaluator (:collide)
  // ===========================================================================
  function _evaluateCollisionRule(rule, runtime) {
    const poolA = runtime.pools.get(rule.a);
    if (!poolA || poolA.activeCount === 0) return;

    const isCircle = String(rule.shape || 'circle').toLowerCase() !== 'aabb';
    const engine = runtime.engine;
    const despawnA = Boolean(rule.despawnA);
    const despawnB = Boolean(rule.despawnB);
    const damageA = _toNum(rule.damageA, 0);
    const damageB = _toNum(rule.damageB, 0);
    const incVar = rule.incVar || rule.scoreVar || '';
    const incDelta = _toNum(rule.delta, 1);
    const setVar = rule.setVar || '';
    const setVal = rule.setVal;
    const spawnPoolId = rule.spawnPool || '';
    const soundCue = rule.sound || '';
    const clipPlayId = rule.clipPlay || '';

    const fireEffects = (mx, my) => {
      if (incVar) {
        const cur = typeof (engine.vars && engine.vars[incVar]) === 'number' ? engine.vars[incVar] : 0;
        _writeEngineVar(engine, incVar, cur + incDelta);
      }
      if (setVar && setVal !== undefined) {
        _writeEngineVar(engine, setVar, setVal);
      }
      if (spawnPoolId) {
        runtime.spawn(spawnPoolId, { x: mx, y: my });
      }
      if (soundCue) {
        _triggerSoundCue(engine, soundCue);
      }
      if (clipPlayId) {
        runtime.controlClip(clipPlayId, 'play');
      }
    };

    // Case A: Pool vs Pool (Zero-GC Active Compaction + Two-Pointer Integer Sweep-and-Prune)
    if (rule.b && runtime.pools.has(rule.b)) {
      const poolB = runtime.pools.get(rule.b);
      if (!poolB || poolB.activeCount === 0) return;
      const samePool = poolA === poolB;
      const capA = poolA.capacity;
      const capB = poolB.capacity;
      const actA = poolA.active, xA = poolA.x, yA = poolA.y, rA = poolA.r, wA = poolA.w, hA = poolA.h;
      const actB = poolB.active, xB = poolB.x, yB = poolB.y, rB = poolB.r, wB = poolB.w, hB = poolB.h;

      const pairEst = poolA.activeCount * poolB.activeCount;
      if (pairEst > 256) {
        const reqCap = capA > capB ? capA : capB;
        if (!runtime._colCap || runtime._colCap < reqCap) {
          const nc = Math.max(64, Math.pow(2, Math.ceil(Math.log2(Math.max(1, reqCap)))));
          runtime._colCap = nc;
          runtime._colKeysA = new Int32Array(nc);
          runtime._colIdxA = new Int32Array(nc);
          runtime._colMinXA = new Float32Array(nc);
          runtime._colMaxXA = new Float32Array(nc);
          runtime._colKeysB = new Int32Array(nc);
          runtime._colIdxB = new Int32Array(nc);
          runtime._colMinXB = new Float32Array(nc);
          runtime._colMaxXB = new Float32Array(nc);
        }
        const keysA = runtime._colKeysA, idxA = runtime._colIdxA, minXA = runtime._colMinXA, maxXA = runtime._colMaxXA;
        let nA = 0;
        for (let i = 0; i < capA; i++) {
          if (actA[i] === 0) continue;
          const half = isCircle ? rA[i] : wA[i] * 0.5;
          const mn = xA[i] - half;
          minXA[i] = mn;
          maxXA[i] = xA[i] + half;
          keysA[nA] = (mn * 64) | 0;
          idxA[nA] = i;
          nA++;
        }
        sortKeyIdxNet(keysA, idxA, nA);

        if (samePool) {
          for (let ai = 0; ai < nA; ai++) {
            const i = idxA[ai];
            if (actA[i] === 0) continue;
            const ax = xA[i], ay = yA[i], ar = rA[i], ahw = wA[i] * 0.5, ahh = hA[i] * 0.5;
            const aMaxX = maxXA[i];
            for (let bi = ai + 1; bi < nA; bi++) {
              const j = idxA[bi];
              if (minXA[j] > aMaxX) break;
              if (actA[j] === 0) continue;
              const bx = xA[j], by = yA[j];
              let hit = false;
              if (isCircle) {
                const radSum = ar + rA[j];
                const dy = ay - by;
                if (dy > radSum || dy < -radSum) continue;
                const dx = ax - bx;
                hit = (dx * dx + dy * dy) <= (radSum * radSum);
              } else {
                hit = Math.abs(ax - bx) <= (ahw + wA[j] * 0.5) && Math.abs(ay - by) <= (ahh + hA[j] * 0.5);
              }
              if (!hit) continue;
              const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
              if (damageA > 0) {
                poolA.hp[i] -= damageA;
                if (poolA.hp[i] <= 0) poolA.despawn(i);
              } else if (despawnA) poolA.despawn(i);
              if (damageB > 0) {
                poolA.hp[j] -= damageB;
                if (poolA.hp[j] <= 0) poolA.despawn(j);
              } else if (despawnB) poolA.despawn(j);
              fireEffects(mx, my);
              if (actA[i] === 0) break;
            }
          }
          return;
        }

        const keysB = runtime._colKeysB, idxB = runtime._colIdxB, minXB = runtime._colMinXB, maxXB = runtime._colMaxXB;
        let nB = 0;
        let maxSpanB = 0;
        for (let j = 0; j < capB; j++) {
          if (actB[j] === 0) continue;
          const half = isCircle ? rB[j] : wB[j] * 0.5;
          const mn = xB[j] - half;
          const span = half * 2;
          if (span > maxSpanB) maxSpanB = span;
          minXB[j] = mn;
          maxXB[j] = xB[j] + half;
          keysB[nB] = (mn * 64) | 0;
          idxB[nB] = j;
          nB++;
        }
        sortKeyIdxNet(keysB, idxB, nB);

        // Two-pointer sweep: tracks the earliest B interval whose maxX could still overlap A
        let bStart = 0;
        for (let ai = 0; ai < nA; ai++) {
          const i = idxA[ai];
          if (actA[i] === 0) continue;
          const aMinX = minXA[i];
          const aMaxX = maxXA[i];
          const pruneFloor = aMinX - maxSpanB;
          while (bStart < nB && minXB[idxB[bStart]] < pruneFloor) bStart++;

          const ax = xA[i], ay = yA[i], ar = rA[i], ahw = wA[i] * 0.5, ahh = hA[i] * 0.5;
          for (let bi = bStart; bi < nB; bi++) {
            const j = idxB[bi];
            if (minXB[j] > aMaxX) break;
            if (actB[j] === 0 || maxXB[j] < aMinX) continue;
            const bx = xB[j], by = yB[j];
            let hit = false;
            if (isCircle) {
              const radSum = ar + rB[j];
              const dy = ay - by;
              if (dy > radSum || dy < -radSum) continue;
              const dx = ax - bx;
              hit = (dx * dx + dy * dy) <= (radSum * radSum);
            } else {
              hit = Math.abs(ax - bx) <= (ahw + wB[j] * 0.5) && Math.abs(ay - by) <= (ahh + hB[j] * 0.5);
            }
            if (!hit) continue;

            const mx = (ax + bx) * 0.5;
            const my = (ay + by) * 0.5;
            if (damageA > 0) {
              poolA.hp[i] -= damageA;
              if (poolA.hp[i] <= 0) poolA.despawn(i);
            } else if (despawnA) {
              poolA.despawn(i);
            }
            if (damageB > 0) {
              poolB.hp[j] -= damageB;
              if (poolB.hp[j] <= 0) poolB.despawn(j);
            } else if (despawnB) {
              poolB.despawn(j);
            }
            fireEffects(mx, my);
            if (actA[i] === 0) break;
          }
        }
        return;
      }

      for (let i = 0; i < capA; i++) {
        if (actA[i] === 0) continue;
        const ax = xA[i], ay = yA[i], ar = rA[i], ahw = wA[i] * 0.5, ahh = hA[i] * 0.5;
        const startJ = samePool ? i + 1 : 0;
        for (let j = startJ; j < capB; j++) {
          if (actB[j] === 0) continue;
          const bx = xB[j], by = yB[j];
          let hit = false;
          if (isCircle) {
            const dx = ax - bx;
            const dy = ay - by;
            const radSum = ar + rB[j];
            hit = (dx * dx + dy * dy) <= (radSum * radSum);
          } else {
            hit = Math.abs(ax - bx) <= (ahw + wB[j] * 0.5) && Math.abs(ay - by) <= (ahh + hB[j] * 0.5);
          }
          if (!hit) continue;

          const mx = (ax + bx) * 0.5;
          const my = (ay + by) * 0.5;
          if (damageA > 0) {
            poolA.hp[i] -= damageA;
            if (poolA.hp[i] <= 0) poolA.despawn(i);
          } else if (despawnA) {
            poolA.despawn(i);
          }
          if (damageB > 0) {
            poolB.hp[j] -= damageB;
            if (poolB.hp[j] <= 0) poolB.despawn(j);
          } else if (despawnB) {
            poolB.despawn(j);
          }
          fireEffects(mx, my);
          if (actA[i] === 0) break;
        }
      }
      return;
    }

    // Case B: Pool vs Dynamic Point/Box (var/expression coords or SVG target element)
    let bx = NaN, by = NaN, br = _toNum(rule.bR, 16), bhw = _toNum(rule.bW, 32) * 0.5, bhh = _toNum(rule.bH, 32) * 0.5;
    if (rule.bX !== undefined && rule.bY !== undefined) {
      bx = _resolveNumericParam(engine, rule.bX, NaN);
      by = _resolveNumericParam(engine, rule.bY, NaN);
    } else if (rule.target && runtime.stageSvg) {
      const el = _queryStageEl(runtime.stageSvg, rule.target);
      if (el) {
        if (typeof el.getBBox === 'function') {
          try {
            const bb = el.getBBox();
            bx = bb.x + bb.width * 0.5;
            by = bb.y + bb.height * 0.5;
            bhw = bb.width * 0.5;
            bhh = bb.height * 0.5;
            br = Math.max(bhw, bhh);
          } catch (_) {}
        }
        if (!Number.isFinite(bx) && typeof el.getAttribute === 'function') {
          const cx = Number(el.getAttribute('cx'));
          const cy = Number(el.getAttribute('cy'));
          if (Number.isFinite(cx) && Number.isFinite(cy)) {
            bx = cx;
            by = cy;
            const er = Number(el.getAttribute('r'));
            if (Number.isFinite(er) && er > 0) br = er;
          }
        }
      }
    }
    if (!Number.isFinite(bx) || !Number.isFinite(by)) return;

    const capA = poolA.capacity;
    const actA = poolA.active, xA = poolA.x, yA = poolA.y, rA = poolA.r, wA = poolA.w, hA = poolA.h;
    for (let i = 0; i < capA; i++) {
      if (actA[i] === 0) continue;
      const ax = xA[i], ay = yA[i];
      let hit = false;
      if (isCircle) {
        const dx = ax - bx;
        const dy = ay - by;
        const radSum = rA[i] + br;
        hit = (dx * dx + dy * dy) <= (radSum * radSum);
      } else {
        hit = Math.abs(ax - bx) <= (wA[i] * 0.5 + bhw) && Math.abs(ay - by) <= (hA[i] * 0.5 + bhh);
      }
      if (!hit) continue;
      if (damageA > 0) {
        poolA.hp[i] -= damageA;
        if (poolA.hp[i] <= 0) poolA.despawn(i);
      } else if (despawnA) {
        poolA.despawn(i);
      }
      fireEffects((ax + bx) * 0.5, (ay + by) * 0.5);
    }
  }

  // ===========================================================================
  // 3. 2D Grid / Tilemap Primitive (:grid over Uint8Array)
  // ===========================================================================
  class ASTTileGrid {
    constructor(config, engine, stageSvg) {
      this.config = config || {};
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.id = String(this.config.id || 'grid');
      this.cols = Math.max(1, Math.min(128, Math.round(_toNum(this.config.cols, 16))));
      this.rows = Math.max(1, Math.min(128, Math.round(_toNum(this.config.rows, 10))));
      this.cellW = Math.max(2, _toNum(this.config.cellW, 24));
      this.cellH = Math.max(2, _toNum(this.config.cellH, 24));
      this.x = _toNum(this.config.x, 0);
      this.y = _toNum(this.config.y, 0);
      this.gap = Math.max(0, _toNum(this.config.gap, 1));
      this.rx = Math.max(0, _toNum(this.config.rx, 2));
      this.stroke = this.config.stroke ? String(this.config.stroke) : '';
      this.palette = Array.isArray(this.config.palette) && this.config.palette.length > 0
        ? this.config.palette.map(String)
        : ['#0f172a', '#38bdf8', '#f59e0b', '#ef4444', '#22c55e'];
      this.symbols = Array.isArray(this.config.symbols) && this.config.symbols.length > 0
        ? this.config.symbols.map(String)
        : null;
      this.rule = String(this.config.rule || 'none').toLowerCase();
      this.stepHz = Math.max(0, _toNum(this.config.stepHz, 0));
      this.wrap = this.config.wrap !== false;
      this.interactive = Boolean(this.config.interactive);
      this.maxState = Math.max(1, (this.symbols ? this.symbols.length : this.palette.length) - 1);
      this.countVar = this.config.countVar ? String(this.config.countVar) : '';

      const total = this.cols * this.rows;
      this.cells = new Uint8Array(total);
      this.nextCells = new Uint8Array(total);
      this.dirty = new Uint8Array(total);
      this.dirty.fill(1);
      this.nodes = new Array(total);
      this._stepAccum = 0;
      this._lastReportedCount = -1;
      this._ownsContainer = false;
      this.containerEl = null;
      this._onClickBound = null;

      this._loadInitial();
      this._initDom();
      this.renderDirty();
      this._syncCountVar();
    }

    _loadInitial() {
      this.cells.fill(0);
      const init = this.config.initial;
      if (typeof init === 'string' && init.trim()) {
        const rows = init.trim().split(/[\n|;]+/);
        for (let r = 0; r < Math.min(this.rows, rows.length); r++) {
          const line = rows[r].trim();
          const hasDelim = line.includes(',') || line.includes(' ');
          const toks = hasDelim ? line.split(/[\s,]+/) : line.split('');
          for (let c = 0; c < Math.min(this.cols, toks.length); c++) {
            const v = parseInt(toks[c], 10);
            if (Number.isFinite(v) && v >= 0) {
              this.cells[r * this.cols + c] = v & 0xff;
            }
          }
        }
      } else if (Array.isArray(init)) {
        const len = Math.min(this.cells.length, init.length);
        for (let i = 0; i < len; i++) {
          this.cells[i] = (Number(init[i]) || 0) & 0xff;
        }
      }
      this.dirty.fill(1);
    }

    _initDom() {
      if (!this.stageSvg) return;
      const doc = this.stageSvg.ownerDocument || (typeof document !== 'undefined' ? document : null);
      if (!doc) return;
      let parent = this.config.target ? _queryStageEl(this.stageSvg, this.config.target) : null;
      if (!parent) {
        parent = _createSvgEl(doc, 'g');
        if (parent) {
          parent.setAttribute('id', `ast-grid-${this.id}`);
          parent.setAttribute('data-ast-grid', this.id);
          if (typeof this.stageSvg.appendChild === 'function') {
            this.stageSvg.appendChild(parent);
          }
          this._ownsContainer = true;
        }
      }
      this.containerEl = parent;
      if (!parent) return;

      const drawW = Math.max(1, this.cellW - this.gap);
      const drawH = Math.max(1, this.cellH - this.gap);
      for (let r = 0; r < this.rows; r++) {
        const py = this.y + r * this.cellH;
        for (let c = 0; c < this.cols; c++) {
          const idx = r * this.cols + c;
          const px = this.x + c * this.cellW;
          let node = null;
          if (this.symbols) {
            node = _createSvgEl(doc, 'use');
            if (node) {
              node.setAttribute('transform', `translate(${px} ${py})`);
              node.setAttribute('display', 'none');
            }
          } else {
            node = _createSvgEl(doc, 'rect');
            if (node) {
              node.setAttribute('x', String(px));
              node.setAttribute('y', String(py));
              node.setAttribute('width', String(drawW));
              node.setAttribute('height', String(drawH));
              if (this.rx > 0) node.setAttribute('rx', String(this.rx));
              if (this.stroke) node.setAttribute('stroke', this.stroke);
            }
          }
          if (node) {
            node.setAttribute('data-grid-id', this.id);
            node.setAttribute('data-col', String(c));
            node.setAttribute('data-row', String(r));
            if (this.interactive && node.style) node.style.cursor = 'pointer';
            if (typeof parent.appendChild === 'function') {
              parent.appendChild(node);
            }
          }
          this.nodes[idx] = node;
        }
      }

      if (this.interactive && this.engine && this.engine.scene) {
        if (!Array.isArray(this.engine.scene.gestures)) this.engine.scene.gestures = [];
        const targetSel = `[data-grid-id="${this.id}"][data-col][data-row]`;
        const alreadyDeclared = this.engine.scene.gestures.some(
          g => g && g.action === 'grid-toggle' && (g.target === targetSel || g.grid === this.id)
        );
        if (!alreadyDeclared) {
          this._injectedGesture = {
            type: 'clickable',
            target: targetSel,
            action: 'grid-toggle',
            grid: this.id,
            hold: false
          };
          this.engine.scene.gestures.push(this._injectedGesture);
        }
      }
    }

    getCell(col, row) {
      if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return 0;
      return this.cells[row * this.cols + col];
    }

    setCell(col, row, val) {
      const c = Math.round(col);
      const r = Math.round(row);
      if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return false;
      const idx = r * this.cols + c;
      const next = (Math.round(val) & 0xff);
      if (this.cells[idx] === next) return false;
      this.cells[idx] = next;
      this.dirty[idx] = 1;
      this.renderDirty();
      this._syncCountVar();
      return true;
    }

    toggleCell(col, row) {
      const cur = this.getCell(Math.round(col), Math.round(row));
      const next = cur >= this.maxState ? 0 : cur + 1;
      return this.setCell(col, row, next);
    }

    clear() {
      for (let i = 0; i < this.cells.length; i++) {
        if (this.cells[i] !== 0) {
          this.cells[i] = 0;
          this.dirty[i] = 1;
        }
      }
      this.renderDirty();
      this._syncCountVar();
    }

    reset() {
      this._stepAccum = 0;
      this._loadInitial();
      this.renderDirty();
      this._syncCountVar();
    }

    _syncCountVar() {
      if (!this.countVar) return;
      let alive = 0;
      for (let i = 0; i < this.cells.length; i++) {
        if (this.cells[i] > 0) alive++;
      }
      if (alive !== this._lastReportedCount) {
        this._lastReportedCount = alive;
        _writeEngineVar(this.engine, this.countVar, alive);
      }
    }

    stepRule() {
      const rule = this.rule;
      if (rule === 'none') return;
      const cols = this.cols;
      const rows = this.rows;
      const src = this.cells;
      const dst = this.nextCells;
      const wrap = this.wrap;

      if (rule === 'life' || rule === 'brians-brain') {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            let neighbors = 0;
            for (let dr = -1; dr <= 1; dr++) {
              let nr = r + dr;
              if (nr < 0) { if (!wrap) continue; nr = rows - 1; }
              else if (nr >= rows) { if (!wrap) continue; nr = 0; }
              const rowOff = nr * cols;
              for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                let nc = c + dc;
                if (nc < 0) { if (!wrap) continue; nc = cols - 1; }
                else if (nc >= cols) { if (!wrap) continue; nc = 0; }
                if (src[rowOff + nc] === 1) neighbors++;
              }
            }
            const idx = r * cols + c;
            const cur = src[idx];
            if (rule === 'life') {
              dst[idx] = (cur === 1) ? ((neighbors === 2 || neighbors === 3) ? 1 : 0) : (neighbors === 3 ? 1 : 0);
            } else {
              // Brian's Brain: 0 -> 1 if 2 live neighbors; 1 -> 2 (dying); 2 -> 0
              dst[idx] = cur === 1 ? 2 : (cur === 2 ? 0 : (neighbors === 2 ? 1 : 0));
            }
          }
        }
      } else if (rule === 'fall-sand') {
        dst.set(src);
        for (let r = rows - 2; r >= 0; r--) {
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            if (dst[idx] !== 1) continue;
            const below = (r + 1) * cols + c;
            if (dst[below] === 0) {
              dst[idx] = 0;
              dst[below] = 1;
            } else if (c > 0 && dst[below - 1] === 0) {
              dst[idx] = 0;
              dst[below - 1] = 1;
            } else if (c + 1 < cols && dst[below + 1] === 0) {
              dst[idx] = 0;
              dst[below + 1] = 1;
            }
          }
        }
      } else {
        return;
      }

      for (let i = 0; i < src.length; i++) {
        if (src[i] !== dst[i]) {
          src[i] = dst[i];
          this.dirty[i] = 1;
        }
      }
      this.renderDirty();
      this._syncCountVar();
    }

    renderDirty() {
      const len = this.cells.length;
      for (let i = 0; i < len; i++) {
        if (this.dirty[i] === 0) continue;
        this.dirty[i] = 0;
        const node = this.nodes[i];
        if (!node || typeof node.setAttribute !== 'function') continue;
        const val = this.cells[i];
        if (this.symbols) {
          const sym = this.symbols[val] || '';
          if (!sym) {
            node.setAttribute('display', 'none');
          } else {
            _setUseHref(node, sym);
            if (typeof node.removeAttribute === 'function') node.removeAttribute('display');
            else node.setAttribute('display', 'inline');
          }
        } else {
          const color = this.palette[val] || this.palette[this.palette.length - 1] || '#38bdf8';
          node.setAttribute('fill', color);
        }
      }
    }

    step(dt) {
      if (this.rule !== 'none' && this.stepHz > 0 && dt > 0) {
        this._stepAccum += dt * this.stepHz;
        while (this._stepAccum >= 1) {
          this._stepAccum -= 1;
          this.stepRule();
        }
      }
    }

    destroy() {
      if (this._injectedGesture && this.engine && this.engine.scene && Array.isArray(this.engine.scene.gestures)) {
        const idx = this.engine.scene.gestures.indexOf(this._injectedGesture);
        if (idx >= 0) this.engine.scene.gestures.splice(idx, 1);
        this._injectedGesture = null;
      }
      if (this._ownsContainer && this.containerEl && this.containerEl.parentNode) {
        try { this.containerEl.parentNode.removeChild(this.containerEl); } catch (_) {}
      } else if (this.containerEl) {
        for (let i = 0; i < this.nodes.length; i++) {
          const n = this.nodes[i];
          if (n && n.parentNode === this.containerEl) {
            try { this.containerEl.removeChild(n); } catch (_) {}
          }
        }
      }
      this.nodes.length = 0;
    }
  }

  // ===========================================================================
  // 4. Independent Symbol Timeline (:clip-timeline)
  // ===========================================================================
  class ASTClipTimeline {
    constructor(config, engine, stageSvg) {
      this.config = config || {};
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.id = String(this.config.id || 'clip');
      this.target = String(this.config.target || '').trim();
      this.mode = String(this.config.mode || 'visibility').toLowerCase();
      this.frames = Array.isArray(this.config.frames) ? this.config.frames.map(String) : [];
      this.fps = Math.max(0.1, _toNum(this.config.fps, 12));
      this.loop = this.config.loop !== false;
      this.autoplay = this.config.autoplay !== false;
      this.frameVar = this.config.frameVar ? String(this.config.frameVar) : '';
      this.playingVar = this.config.playingVar ? String(this.config.playingVar) : '';

      this.playing = this.autoplay;
      this.frameFloat = 0;
      this.currentFrame = 0;
      this._lastCommittedFrame = -1;
      this._lastMorphD = '';
      this._targetEl = null;
      this._frameEls = [];

      this._bindDom();
      this._applyFrame(true);
    }

    _bindDom() {
      if (!this.stageSvg) return;
      this._targetEl = this.target ? _queryStageEl(this.stageSvg, this.target) : null;
      this._frameEls = [];
      if (this.mode === 'visibility') {
        if (this.frames.length > 0) {
          for (let i = 0; i < this.frames.length; i++) {
            this._frameEls.push(_queryStageEl(this.stageSvg, this.frames[i]));
          }
        } else if (this._targetEl && this._targetEl.children) {
          for (let i = 0; i < this._targetEl.children.length; i++) {
            this._frameEls.push(this._targetEl.children[i]);
          }
        }
      }
    }

    getFrameCount() {
      if (this.frames.length > 0) return this.frames.length;
      return this._frameEls.length;
    }

    play() {
      const count = this.getFrameCount();
      if (!this.loop && count > 0 && this.currentFrame >= count - 1) {
        this.frameFloat = 0;
        this.currentFrame = 0;
      }
      this.playing = true;
      this._syncVars();
    }

    stop() {
      this.playing = false;
      this._syncVars();
    }

    gotoFrame(idx) {
      const count = this.getFrameCount();
      if (count <= 0) return;
      const clamped = Math.max(0, Math.min(count - 1, Math.round(_toNum(idx, 0))));
      this.frameFloat = clamped;
      this.currentFrame = clamped;
      this._applyFrame(true);
      this._syncVars();
    }

    reset() {
      this.playing = this.autoplay;
      this.frameFloat = 0;
      this.currentFrame = 0;
      this._lastCommittedFrame = -1;
      this._lastMorphD = '';
      this._applyFrame(true);
      this._syncVars();
    }

    _syncVars() {
      if (this.frameVar) _writeEngineVar(this.engine, this.frameVar, this.currentFrame);
      if (this.playingVar) _writeEngineVar(this.engine, this.playingVar, this.playing);
    }

    _applyFrame(force) {
      const count = this.getFrameCount();
      if (count <= 0) return;

      if (this.mode === 'morph') {
        if (!this._targetEl || typeof this._targetEl.setAttribute !== 'function') return;
        if (count === 1) {
          if (this._lastMorphD !== this.frames[0]) {
            this._lastMorphD = this.frames[0];
            this._targetEl.setAttribute('d', this.frames[0]);
          }
          return;
        }
        const i0 = Math.floor(this.frameFloat) % count;
        const i1 = this.loop ? ((i0 + 1) % count) : Math.min(count - 1, i0 + 1);
        const frac = this.frameFloat - Math.floor(this.frameFloat);
        const morphFn = global.astMorphPath || (typeof window !== 'undefined' ? window.astMorphPath : null);
        const dStr = (typeof morphFn === 'function' && i0 !== i1)
          ? morphFn(this.frames[i0], this.frames[i1], frac)
          : this.frames[i0];
        if (dStr && dStr !== this._lastMorphD) {
          this._lastMorphD = dStr;
          this._targetEl.setAttribute('d', dStr);
        }
        this.currentFrame = i0;
        return;
      }

      const idx = Math.max(0, Math.min(count - 1, Math.floor(this.frameFloat)));
      this.currentFrame = idx;
      if (!force && idx === this._lastCommittedFrame) return;
      this._lastCommittedFrame = idx;

      if (this.mode === 'href') {
        if (this._targetEl && this.frames[idx]) {
          _setUseHref(this._targetEl, this.frames[idx]);
        }
      } else {
        // Default: 'visibility' — screen-reader safe display="none" for inactive frames
        for (let i = 0; i < this._frameEls.length; i++) {
          const el = this._frameEls[i];
          if (!el || typeof el.setAttribute !== 'function') continue;
          if (i === idx) {
            if (typeof el.removeAttribute === 'function') el.removeAttribute('display');
            else el.setAttribute('display', 'inline');
          } else {
            el.setAttribute('display', 'none');
          }
        }
      }
      if (this.frameVar) _writeEngineVar(this.engine, this.frameVar, this.currentFrame);
    }

    step(dt) {
      if (this.playingVar && this.engine && this.engine.vars && typeof this.engine.vars[this.playingVar] === 'boolean') {
        this.playing = this.engine.vars[this.playingVar];
      }
      if (!this.playing || dt <= 0) return;
      const count = this.getFrameCount();
      if (count <= 1) return;

      this.frameFloat += dt * this.fps;
      if (this.loop) {
        this.frameFloat = this.frameFloat % count;
      } else if (this.frameFloat >= count - 1) {
        this.frameFloat = count - 1;
        this.playing = false;
        this._syncVars();
      }
      this._applyFrame(false);
    }

    destroy() {
      this._targetEl = null;
      this._frameEls.length = 0;
    }
  }

  // ===========================================================================
  // 5. Shared Tap-vs-Drag Pointer Mode Factory & Dynamic Feature Plugin Registry
  // ===========================================================================
  /**
   * Shared Tap-vs-Drag pointer handler factory (25px^2 threshold, SVG coordinate conversion,
   * and automatic engine binding flush) used by Match-Board, Circuit Wiring, and future Word Search swiping.
   */
  function createTapOrDragMode(cfg) {
    const threshSq = typeof cfg.thresholdSq === 'number' ? cfg.thresholdSq : 25;
    return {
      onMove(svgPt, ev, vm) {
        const inst = cfg.getActive(vm);
        if (!inst) return;
        const start = cfg.getStartSvg(vm) || svgPt;
        const dx = svgPt.x - start.x;
        const dy = svgPt.y - start.y;
        if (!cfg.getMoved(vm) && (dx * dx + dy * dy) >= threshSq) {
          cfg.setMoved(vm, true);
        }
        if (cfg.getMoved(vm)) {
          cfg.onDragMove(inst, svgPt, ev, vm);
        }
      },
      onEnd(e, vm) {
        const inst = cfg.getActive(vm);
        if (!inst) return;
        const payload = cfg.takeState(vm);
        const upPt = (e && typeof e.clientX === 'number') ? vm.screenToSvg(e.clientX, e.clientY) : null;
        if (payload.wasMoved) {
          cfg.onDragEnd(inst, upPt, payload, vm);
        } else {
          cfg.onTap(inst, payload, vm);
        }
        if (vm.engine && typeof vm.engine.applyBindings === 'function') {
          vm.engine.applyBindings(vm.engine.progress || 0, 0, false);
        }
      }
    };
  }

  const _plugins = Object.create(null);
  const _pluginSkillsByKind = Object.create(null);
  const _registeredActions = Object.create(null);
  const _registeredDragModes = Object.create(null);

  const BASE_PUZZLE_SKILL_AST = `(:skills
    ;; Unified Puzzle Grid & Toolbar base skill (shared progress vars, toolbar buttons & 2D grid cursor navigation
    ;; for Crossword, Word Search, Sudoku, and future grid-based puzzle cartridges)
    (:skill :id "puzzle-grid"
      :grid "puzzle_1"
      :prefix "pz"
      :cell-target ".{{prefix}}-cell"
      :key-target ".{{prefix}}-key"
      :status-default "Select a cell to begin!"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off) (:param-hud :off))
      (:vars
        (:var :name "{{prefix}}Percent"   :val 0)
        (:var :name "{{prefix}}Complete"  :val 0)
        (:var :name "{{prefix}}HintsUsed" :val 0)
        (:var :name "{{prefix}}Status"    :val "{{statusDefault}}"))
      (:gestures
        (:clickable :target "{{cellTarget}}"        :action "puzzle-select"    :grid "{{grid}}" :tone "440")
        (:clickable :target "{{keyTarget}}"         :action "puzzle-input"     :grid "{{grid}}" :attr "data-key")
        (:clickable :target "#{{prefix}}-btn-back"  :action "puzzle-backspace" :grid "{{grid}}")
        (:clickable :target "#{{prefix}}-btn-check" :action "puzzle-check"     :grid "{{grid}}")
        (:clickable :target "#{{prefix}}-btn-hint"  :action "puzzle-hint"      :grid "{{grid}}")
        (:clickable :target "#{{prefix}}-btn-reveal" :action "puzzle-reveal"   :grid "{{grid}}")
        (:clickable :target "#{{prefix}}-btn-reset" :action "puzzle-reset"     :grid "{{grid}}")
        (:key       :code "Backspace"               :action "puzzle-backspace" :grid "{{grid}}")
        (:key       :code "Delete"                  :action "puzzle-backspace" :grid "{{grid}}")
        (:key       :code "ArrowUp"                 :action "puzzle-move"      :grid "{{grid}}" :val "up")
        (:key       :code "ArrowDown"               :action "puzzle-move"      :grid "{{grid}}" :val "down")
        (:key       :code "ArrowLeft"               :action "puzzle-move"      :grid "{{grid}}" :val "left")
        (:key       :code "ArrowRight"              :action "puzzle-move"      :grid "{{grid}}" :val "right")
        (:key       :code "Enter"                   :action "puzzle-check"     :grid "{{grid}}"))))`;

  function _rebuildSkillsAst() {
    const chunks = [BASE_PUZZLE_SKILL_AST];
    for (const k of Object.keys(_pluginSkillsByKind)) {
      if (_pluginSkillsByKind[k]) chunks.push(_pluginSkillsByKind[k]);
    }
    ASTArcadeRuntime.ARCADE_SKILLS_AST = chunks.join('\n');
  }

  function _getCw(vm, g, matchedEl) {
    const cwId = String(g.cw || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cw-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getCrossword === 'function'
      ? vm.engine.arcade.getCrossword(cwId) : null;
  }

  function _getMb(vm, g, matchedEl) {
    const mbId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-mb-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getMatchBoard === 'function'
      ? vm.engine.arcade.getMatchBoard(mbId) : null;
  }

  function _callRegisteredAction(name, g, scene, vm, matchedEl, attrVal) {
    const fn = _registeredActions[name];
    return typeof fn === 'function' ? fn(g, scene, vm, matchedEl, attrVal) : false;
  }

  // Unified Polymorphic Puzzle Actions (single clean verb family for Crossword, Match-Board, Word Search & Sudoku)
  const CORE_PUZZLE_ACTIONS = {
    'puzzle-select': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-select-cell', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-pick', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-move': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-move', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) {
        const dir = String(g.val || attrVal || 'right').toLowerCase();
        return _callRegisteredAction(
          'match-next-zone',
          Object.assign({}, g, { delta: (dir === 'left' || dir === 'up') ? -1 : 1 }),
          scene, vm, matchedEl, attrVal
        );
      }
      return false;
    },
    'puzzle-input': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-type', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-backspace': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-backspace', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-return-tray', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-check': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-check', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-check', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-hint': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-hint', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-hint', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-reveal': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-reveal', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-reveal', g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-reset': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return _callRegisteredAction('crossword-reset', g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return _callRegisteredAction('match-reset', g, scene, vm, matchedEl, attrVal);
      return false;
    }
  };

  Object.assign(_registeredActions, CORE_PUZZLE_ACTIONS);

  const FEATURE_FALLBACK_GLOBALS = Object.freeze({
    crosswords: 'ASTCrosswordGrid',
    matchBoards: 'ASTMatchBoard',
    circuitLabs: 'ASTCircuitLab',
    brickBuilders: 'ASTBrickBuilder',
  });

  function _resolveFeatureCtor(kind) {
    if (_plugins[kind] && typeof _plugins[kind].Ctor === 'function') {
      return _plugins[kind].Ctor;
    }
    const gName = FEATURE_FALLBACK_GLOBALS[kind];
    if (!gName) return null;
    return global[gName] || (typeof window !== 'undefined' ? window[gName] : null) || null;
  }

  // ===========================================================================
  // 6. Unified Lazy Arcade / Simulation Runtime Controller
  // ===========================================================================
  class ASTArcadeRuntime {
    constructor(engine) {
      this.engine = engine;
      this.stageSvg = null;
      this.pools = new Map();
      this.collisions = [];
      this.grids = new Map();
      this.clips = new Map();
      this.crosswords = new Map();
      this.matchBoards = new Map();
      this.circuitLabs = new Map();
      this.brickBuilders = new Map();
      this._hydratingScene = null;
    }

    mount(scene, stageSvg) {
      this.destroy();
      if (!scene) return;
      this.stageSvg = stageSvg
        || (this.engine && typeof this.engine.getStageSvg === 'function' ? this.engine.getStageSvg() : null)
        || (this.engine && this.engine.container)
        || null;

      if (Array.isArray(scene.entityPools)) {
        for (let i = 0; i < scene.entityPools.length; i++) {
          const cfg = scene.entityPools[i];
          if (!cfg || !cfg.id) continue;
          this.pools.set(String(cfg.id), new ASTEntityPool(cfg, this.engine, this.stageSvg));
        }
      }

      if (Array.isArray(scene.collisions)) {
        for (let i = 0; i < scene.collisions.length; i++) {
          const c = scene.collisions[i];
          if (c && c.a) this.collisions.push(c);
        }
      }

      if (Array.isArray(scene.grids)) {
        for (let i = 0; i < scene.grids.length; i++) {
          const cfg = scene.grids[i];
          if (!cfg || !cfg.id) continue;
          this.grids.set(String(cfg.id), new ASTTileGrid(cfg, this.engine, this.stageSvg));
        }
      }

      if (Array.isArray(scene.clipTimelines)) {
        for (let i = 0; i < scene.clipTimelines.length; i++) {
          const cfg = scene.clipTimelines[i];
          if (!cfg || !cfg.id) continue;
          this.clips.set(String(cfg.id), new ASTClipTimeline(cfg, this.engine, this.stageSvg));
        }
      }

      let missingFeature = false;
      const featureKinds = ['crosswords', 'matchBoards', 'circuitLabs', 'brickBuilders'];
      for (let f = 0; f < featureKinds.length; f++) {
        const kind = featureKinds[f];
        const list = scene[kind];
        if (!Array.isArray(list) || list.length === 0) continue;
        const Ctor = _resolveFeatureCtor(kind);
        if (!Ctor) {
          missingFeature = true;
          continue;
        }
        const targetMap = this[kind];
        for (let i = 0; i < list.length; i++) {
          const cfg = list[i];
          if (!cfg || !cfg.id) continue;
          targetMap.set(String(cfg.id), new Ctor(cfg, this.engine, this.stageSvg));
        }
      }

      // Mount standalone reusable Silicon Chips (scene.chips / scene.chipWires) for any cartridge
      const _ChipBusCtor = global.ASTChipBus || (typeof window !== 'undefined' ? window.ASTChipBus : null);
      if (Array.isArray(scene.chips) && scene.chips.length > 0) {
        if (!_ChipBusCtor) {
          missingFeature = true;
        } else {
          if (!this.chipBus) this.chipBus = new _ChipBusCtor(this.engine);
          this.chipBus.clear();
          for (let i = 0; i < scene.chips.length; i++) {
            const c = scene.chips[i];
            if (!c || !c.id || !c.type) continue;
            this.chipBus.addChip(c.id, c.type, c);
            if (c.inVars && typeof c.inVars === 'object') {
              for (const [pinStr, vName] of Object.entries(c.inVars)) {
                this.chipBus.bindVarInput(vName, c.id, Number(pinStr));
              }
            }
            if (c.outVars && typeof c.outVars === 'object') {
              for (const [pinStr, vName] of Object.entries(c.outVars)) {
                this.chipBus.bindVarOutput(c.id, Number(pinStr), vName);
              }
            }
          }
          if (Array.isArray(scene.chipWires)) {
            for (let i = 0; i < scene.chipWires.length; i++) {
              const w = scene.chipWires[i];
              if (w && w.from && w.to) {
                this.chipBus.connect(w.from, Number(w.fromPin || 3), w.to, Number(w.toPin || 1));
              }
            }
          }
        }
      }

      // Backwards-compatible self-healing fallback: if a caller mounted without preloading a peer,
      // ask ASTLazyLoader for the missing feature peers and re-mount cleanly once hydrated.
      if (missingFeature && this._hydratingScene !== scene) {
        const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
        if (_ll && typeof _ll.ensureArcade === 'function') {
          this._hydratingScene = scene;
          const capturedStage = this.stageSvg;
          _ll.ensureArcade(this.engine, scene).then(() => {
            if (this._hydratingScene !== scene) return;
            if (this.engine && this.engine.scene && this.engine.scene !== scene) return;
            this.mount(scene, capturedStage);
            this._hydratingScene = null;
            const gVm = (this.engine && this.engine.gestures) || (typeof window !== 'undefined' ? window.__astGestures : null);
            if (gVm && typeof gVm.expandSceneSkills === 'function') {
              if (typeof gVm.invalidateGestureCache === 'function') gVm.invalidateGestureCache();
              gVm.expandSceneSkills(scene, gVm.playerProfile && gVm.playerProfile.skills);
              if (typeof gVm._syncCartridgeControls === 'function') gVm._syncCartridgeControls();
              if (typeof gVm.enhanceSceneInteractivity === 'function') gVm.enhanceSceneInteractivity();
            }
            this.syncVars();
            if (this.engine && typeof this.engine.applyBindings === 'function') {
              this.engine.applyBindings(this.engine.progress || 0);
            }
          }).catch(() => {
            this._hydratingScene = null;
          });
        }
      }
    }

    hasActive() {
      return this.pools.size > 0 || this.grids.size > 0 || this.clips.size > 0 || this.crosswords.size > 0 || this.matchBoards.size > 0 || this.circuitLabs.size > 0 || this.brickBuilders.size > 0 || Boolean(this.chipBus && this.chipBus.chipList.length > 0);
    }

    step(dt) {
      if (dt <= 0) return;
      if (this.pools.size > 0) {
        for (const pool of this.pools.values()) {
          pool.step(dt);
        }
      }
      if (this.collisions.length > 0) {
        for (let i = 0; i < this.collisions.length; i++) {
          _evaluateCollisionRule(this.collisions[i], this);
        }
      }
      if (this.grids.size > 0) {
        for (const grid of this.grids.values()) {
          grid.step(dt);
        }
      }
      if (this.clips.size > 0) {
        for (const clip of this.clips.values()) {
          clip.step(dt);
        }
      }
      if (this.circuitLabs.size > 0) {
        for (const cl of this.circuitLabs.values()) {
          cl.step(dt);
        }
      }
      if (this.brickBuilders.size > 0) {
        for (const bb of this.brickBuilders.values()) {
          bb.step(dt);
        }
      }
      if (this.chipBus && this.chipBus.chipList.length > 0) {
        this.chipBus.step(dt);
      }
    }

    spawn(poolId, opts) {
      const pool = this.pools.get(String(poolId || ''));
      return pool ? pool.spawn(opts) : -1;
    }

    despawnAll(poolId) {
      const pool = this.pools.get(String(poolId || ''));
      if (!pool) return false;
      pool.clear();
      return true;
    }

    getPool(poolId) {
      return this.pools.get(String(poolId || '')) || null;
    }

    setCell(gridId, col, row, val) {
      const grid = this.grids.get(String(gridId || ''));
      return grid ? grid.setCell(col, row, val) : false;
    }

    toggleCell(gridId, col, row) {
      const grid = this.grids.get(String(gridId || ''));
      return grid ? grid.toggleCell(col, row) : false;
    }

    stepGrid(gridId) {
      const grid = this.grids.get(String(gridId || ''));
      if (!grid) return false;
      grid.stepRule();
      return true;
    }

    clearGrid(gridId) {
      const grid = this.grids.get(String(gridId || ''));
      if (!grid) return false;
      grid.clear();
      return true;
    }

    getGrid(gridId) {
      return this.grids.get(String(gridId || '')) || null;
    }

    controlClip(clipId, cmd, frame) {
      const clip = this.clips.get(String(clipId || ''));
      if (!clip) return false;
      if (cmd === 'play') clip.play();
      else if (cmd === 'stop') clip.stop();
      else if (cmd === 'goto') clip.gotoFrame(frame);
      else if (cmd === 'reset') clip.reset();
      else return false;
      return true;
    }

    getClip(clipId) {
      return this.clips.get(String(clipId || '')) || null;
    }

    getCrossword(cwId) {
      if (cwId && this.crosswords.has(String(cwId))) return this.crosswords.get(String(cwId));
      const first = this.crosswords.values().next();
      return first && !first.done ? first.value : null;
    }

    getMatchBoard(mbId) {
      if (mbId && this.matchBoards.has(String(mbId))) return this.matchBoards.get(String(mbId));
      const first = this.matchBoards.values().next();
      return first && !first.done ? first.value : null;
    }

    getCircuitLab(clId) {
      if (clId && this.circuitLabs.has(String(clId))) return this.circuitLabs.get(String(clId));
      const first = this.circuitLabs.values().next();
      return first && !first.done ? first.value : null;
    }

    getBrickBuilder(bbId) {
      if (bbId && this.brickBuilders.has(String(bbId))) return this.brickBuilders.get(String(bbId));
      const first = this.brickBuilders.values().next();
      return first && !first.done ? first.value : null;
    }

    getChip(chipId) {
      return this.chipBus ? this.chipBus.getChip(chipId) : null;
    }

    getChipBus() {
      return this.chipBus || null;
    }

    syncVars() {
      for (const cw of this.crosswords.values()) {
        if (typeof cw._syncVars === 'function') cw._syncVars();
      }
      for (const mb of this.matchBoards.values()) {
        if (typeof mb._syncVars === 'function') mb._syncVars();
      }
      for (const cl of this.circuitLabs.values()) {
        if (typeof cl._syncVars === 'function') cl._syncVars();
      }
      for (const bb of this.brickBuilders.values()) {
        if (typeof bb._syncVars === 'function') bb._syncVars();
      }
    }

    reset() {
      for (const pool of this.pools.values()) pool.reset();
      for (const grid of this.grids.values()) grid.reset();
      for (const clip of this.clips.values()) clip.reset();
      for (const cw of this.crosswords.values()) cw.reset();
      for (const mb of this.matchBoards.values()) mb.reset();
      for (const cl of this.circuitLabs.values()) {
        cl.reset();
        if (cl.chipBus) cl.chipBus.reset();
      }
      for (const bb of this.brickBuilders.values()) bb.reset();
      if (this.chipBus) this.chipBus.reset();
    }

    destroy() {
      for (const pool of this.pools.values()) pool.destroy();
      for (const grid of this.grids.values()) grid.destroy();
      for (const clip of this.clips.values()) clip.destroy();
      for (const cw of this.crosswords.values()) cw.destroy();
      for (const mb of this.matchBoards.values()) mb.destroy();
      for (const cl of this.circuitLabs.values()) cl.destroy();
      for (const bb of this.brickBuilders.values()) bb.destroy();
      if (this.chipBus) this.chipBus.clear();
      this.pools.clear();
      this.collisions.length = 0;
      this.grids.clear();
      this.clips.clear();
      this.crosswords.clear();
      this.matchBoards.clear();
      this.circuitLabs.clear();
      this.brickBuilders.clear();
      this.stageSvg = null;
    }
  }

  ASTArcadeRuntime.createTapOrDragMode = createTapOrDragMode;
  ASTArcadeRuntime.spatialKernel = Object.freeze({
    morton2D,
    floatToSmiKey,
    sortKeyIdxNet
  });
  ASTArcadeRuntime._shared = Object.freeze({
    SVG_NS,
    XLINK_NS,
    morton2D,
    floatToSmiKey,
    sortKeyIdxNet,
    _toNum,
    _resolveNumericParam,
    _queryStageEl,
    _createSvgEl,
    _setUseHref,
    _writeEngineVar,
    _triggerSoundCue,
    _parseBoundsRect,
    createTapOrDragMode,
  });

  ASTArcadeRuntime.ARCADE_SKILLS_AST = BASE_PUZZLE_SKILL_AST;

  ASTArcadeRuntime.hasPlugin = function (kind) {
    return Boolean(_resolveFeatureCtor(kind));
  };

  ASTArcadeRuntime.registerPlugin = function (kind, spec) {
    if (!kind || !spec) return false;
    _plugins[kind] = spec;
    if (spec.actions && typeof spec.actions === 'object') {
      Object.assign(_registeredActions, spec.actions);
    }
    if (spec.dragModes && typeof spec.dragModes === 'object') {
      Object.assign(_registeredDragModes, spec.dragModes);
    }
    if (typeof spec.skillsAst === 'string' && spec.skillsAst.trim()) {
      _pluginSkillsByKind[kind] = spec.skillsAst;
      _rebuildSkillsAst();
    }
    ASTArcadeRuntime.registerWithGestures();
    return true;
  };

  ASTArcadeRuntime.registerWithGestures = function (gesturesTarget) {
    const target = gesturesTarget || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!target) return false;
    if (typeof target.registerAction === 'function') {
      for (const [name, fn] of Object.entries(_registeredActions)) {
        target.registerAction(name, fn);
      }
    }
    if (typeof target.registerDragMode === 'function') {
      for (const [modeName, handler] of Object.entries(_registeredDragModes)) {
        target.registerDragMode(modeName, handler);
      }
    }
    if (typeof target.registerSkillsAst === 'function') {
      target.registerSkillsAst(BASE_PUZZLE_SKILL_AST);
      for (const k of Object.keys(_pluginSkillsByKind)) {
        if (_pluginSkillsByKind[k]) {
          target.registerSkillsAst(_pluginSkillsByKind[k]);
        }
      }
    }
    return true;
  };

  // Flush any feature peer plugins that loaded prior to core
  if (Array.isArray(global.__AST_ARCADE_PENDING_PLUGINS__)) {
    const pending = global.__AST_ARCADE_PENDING_PLUGINS__.splice(0);
    for (let i = 0; i < pending.length; i++) {
      if (pending[i] && pending[i].kind) {
        ASTArcadeRuntime.registerPlugin(pending[i].kind, pending[i]);
      }
    }
  }

  // Auto-register when ASTDirectGestureSubsystem is already loaded
  ASTArcadeRuntime.registerWithGestures();

  global.ASTArcadeRuntime = ASTArcadeRuntime;
  global.ASTEntityPool = ASTEntityPool;
  global.ASTTileGrid = ASTTileGrid;
  global.ASTClipTimeline = ASTClipTimeline;

  if (typeof window !== 'undefined') {
    window.ASTArcadeRuntime = ASTArcadeRuntime;
    window.ASTEntityPool = ASTEntityPool;
    window.ASTTileGrid = ASTTileGrid;
    window.ASTClipTimeline = ASTClipTimeline;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTArcadeRuntime, ASTEntityPool, ASTTileGrid, ASTClipTimeline };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
