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
      if (rr === 0 && rs === 1) {
        node.setAttribute('transform', `translate(${rx} ${ry})`);
      } else if (rs === 1) {
        node.setAttribute('transform', `translate(${rx} ${ry}) rotate(${rr})`);
      } else if (rr === 0) {
        node.setAttribute('transform', `translate(${rx} ${ry}) scale(${rs})`);
      } else {
        node.setAttribute('transform', `translate(${rx} ${ry}) rotate(${rr}) scale(${rs})`);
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
  // 5. Declarative Interactive Crossword Primitive (:crossword)
  // ===========================================================================
  class ASTCrosswordGrid {
    constructor(config, engine, stageSvg) {
      this.id = String(config.id || 'crossword_1');
      this.config = config;
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.prefix = String(config.prefix || 'cw');
      this.clues = Array.isArray(config.clues)
        ? config.clues.map((c, idx) => ({
            idx,
            num: typeof c.num === 'number' ? c.num : idx + 1,
            dir: c.dir === 'down' ? 'down' : 'across',
            row: Math.max(0, Math.trunc(_toNum(c.row, 0))),
            col: Math.max(0, Math.trunc(_toNum(c.col, 0))),
            answer: String(c.answer || '').toUpperCase().replace(/[^A-Z]/g, ''),
            hint: String(c.hint || '')
          })).filter(c => c.answer.length > 0)
        : [];

      let maxR = 1;
      let maxC = 1;
      for (let i = 0; i < this.clues.length; i++) {
        const cl = this.clues[i];
        const endR = cl.dir === 'down' ? cl.row + cl.answer.length : cl.row + 1;
        const endC = cl.dir === 'across' ? cl.col + cl.answer.length : cl.col + 1;
        if (endR > maxR) maxR = endR;
        if (endC > maxC) maxC = endC;
      }
      // Unbounded world-space dimensions (zero artificial 48x48 cap!)
      this.cols = Math.max(maxC, Math.trunc(_toNum(config.cols, maxC)));
      this.rows = Math.max(maxR, Math.trunc(_toNum(config.rows, maxR)));
      this.cellSize = Math.max(12, _toNum(config.cellSize, 26));
      this.originX = _toNum(config.x, 28);
      this.originY = _toNum(config.y, 88);
      this.gap = Math.max(0, _toNum(config.gap, 2));
      this.rx = Math.max(2, Math.min(_toNum(config.rx, 4), Math.round(this.cellSize * 0.2)));

      // Optional human viewing window (enables clipped affine auto-focus camera for large worlds)
      const rawVW = Number(config.viewW);
      const rawVH = Number(config.viewH);
      this.hasViewport = Number.isFinite(rawVW) && Number.isFinite(rawVH) && rawVW > 40 && rawVH > 40;
      this.viewX = this.hasViewport ? _toNum(config.viewX, this.originX) : this.originX;
      this.viewY = this.hasViewport ? _toNum(config.viewY, this.originY) : this.originY;
      this.viewW = this.hasViewport ? rawVW : 0;
      this.viewH = this.hasViewport ? rawVH : 0;
      this.cameraActive = false;
      this.camMode = 'focus'; // 'focus' | 'overview'
      this.camZoom = 1.0;
      this.camScale = 1.0;
      this.camTx = 0;
      this.camTy = 0;

      // Sparse world storage: only allocated for actual letter cells (O(totalLetters), zero empty bloat)
      this.cells = new Map(); // idx -> cell object
      this.cellList = [];
      this.clueSolved = new Uint8Array(this.clues.length);

      for (let i = 0; i < this.clues.length; i++) {
        const cl = this.clues[i];
        for (let k = 0; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
          const idx = r * this.cols + c;
          let cell = this.cells.get(idx);
          if (!cell) {
            cell = {
              idx,
              r,
              c,
              sol: cl.answer.charAt(k),
              entered: '',
              status: 0, // 0=neutral, 1=correct, 2=wrong, 3=hinted
              clueNum: 0,
              acrossIdx: -1,
              downIdx: -1,
              g: null,
              rect: null,
              letter: null
            };
            this.cells.set(idx, cell);
            this.cellList.push(cell);
          } else {
            cell.sol = cl.answer.charAt(k);
          }
          if (k === 0 && cell.clueNum === 0) {
            cell.clueNum = cl.num;
          }
          if (cl.dir === 'across') cell.acrossIdx = i;
          else cell.downIdx = i;
        }
      }

      this.totalCells = this.cellList.length;

      // Clue ordering & human-legible pagination
      this.orderedClueIndices = [];
      for (let i = 0; i < this.clues.length; i++) {
        if (this.clues[i].dir === 'across') this.orderedClueIndices.push(i);
      }
      for (let i = 0; i < this.clues.length; i++) {
        if (this.clues[i].dir === 'down') this.orderedClueIndices.push(i);
      }
      this.cluesPerPage = 10;
      this.usePagedClues = this.clues.length > 10;
      this.cluePage = 0;

      this.cursorRow = this.clues.length > 0 ? this.clues[0].row : 0;
      this.cursorCol = this.clues.length > 0 ? this.clues[0].col : 0;
      this.activeDir = this.clues.length > 0 ? this.clues[0].dir : 'across';
      this.activeClueIdx = this.clues.length > 0 ? 0 : -1;
      this.hintsUsed = 0;
      this.statusMsg = 'Tap any white square or clue, then type letters!';

      this.containerEl = null;
      this.worldGroupEl = null;
      this.camToggleTxtEl = null;
      this.camStatusTxtEl = null;
      this.cluesEl = null;
      this.clueRows = new Map(); // clueIdx -> { g, rect, label, badge }
      this.cluePagerTxtEl = null;

      this._buildDom();
      this._renderAll();
      this._updateCamera();
      this._syncVars();
    }

    _idx(r, c) {
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return -1;
      return r * this.cols + c;
    }

    _getCell(r, c) {
      const idx = this._idx(r, c);
      return idx >= 0 ? (this.cells.get(idx) || null) : null;
    }

    _buildDom() {
      if (!this.stageSvg || typeof document === 'undefined' || typeof document.createElementNS !== 'function') return;
      const targetSel = this.config.target || `#${this.id}`;
      let container = _queryStageEl(this.stageSvg, targetSel);
      if (!container) {
        container = document.createElementNS(SVG_NS, 'g');
        container.setAttribute('id', this.id);
        this.stageSvg.appendChild(container);
      }
      this.containerEl = container;
      while (container.firstChild) container.removeChild(container.firstChild);

      const cs = this.cellSize;
      const step = cs + this.gap;
      const ox = this.originX;
      const oy = this.originY;
      const fontSize = Math.max(10, Math.round(cs * 0.56));
      const numSize = Math.max(6.5, Number((cs * 0.27).toFixed(1)));

      const pad = 8;
      const boardW = this.cols * step - this.gap + pad * 2;
      const boardH = this.rows * step - this.gap + pad * 2;
      this._boardMinX = ox - pad;
      this._boardMinY = oy - pad;
      this._boardW = boardW;
      this._boardH = boardH;

      this.cameraActive = this.hasViewport && (boardW > this.viewW - 4 || boardH > this.viewH - 4);

      let drawParent = container;
      if (this.cameraActive) {
        const safeClipId = `cw-clip-${this.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const defs = document.createElementNS(SVG_NS, 'defs');
        const clip = document.createElementNS(SVG_NS, 'clipPath');
        clip.setAttribute('id', safeClipId);
        const clipRect = document.createElementNS(SVG_NS, 'rect');
        clipRect.setAttribute('x', String(this.viewX));
        clipRect.setAttribute('y', String(this.viewY));
        clipRect.setAttribute('width', String(this.viewW));
        clipRect.setAttribute('height', String(this.viewH));
        clipRect.setAttribute('rx', '8');
        clip.appendChild(clipRect);
        defs.appendChild(clip);
        container.appendChild(defs);

        const clipWrap = document.createElementNS(SVG_NS, 'g');
        clipWrap.setAttribute('clip-path', `url(#${safeClipId})`);
        const worldG = document.createElementNS(SVG_NS, 'g');
        worldG.setAttribute('class', 'cw-world');
        clipWrap.appendChild(worldG);
        container.appendChild(clipWrap);

        this.worldGroupEl = worldG;
        drawParent = worldG;
      } else {
        this.worldGroupEl = null;
      }

      // Board backdrop card
      const bg = document.createElementNS(SVG_NS, 'rect');
      bg.setAttribute('x', String(ox - pad));
      bg.setAttribute('y', String(oy - pad));
      bg.setAttribute('width', String(boardW));
      bg.setAttribute('height', String(boardH));
      bg.setAttribute('rx', String(this.rx + 4));
      bg.setAttribute('fill', '#0f172a');
      bg.setAttribute('stroke', '#334155');
      bg.setAttribute('stroke-width', '1.5');
      drawParent.appendChild(bg);

      // Render classic dark filler squares only for compact grids (<= 14x14);
      // large sparse grids omit thousands of empty rects for instant 60 FPS performance.
      if (this.cols <= 14 && this.rows <= 14) {
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            if (this.cells.has(r * this.cols + c)) continue;
            const blk = document.createElementNS(SVG_NS, 'rect');
            blk.setAttribute('x', String(ox + c * step));
            blk.setAttribute('y', String(oy + r * step));
            blk.setAttribute('width', String(cs));
            blk.setAttribute('height', String(cs));
            blk.setAttribute('rx', String(Math.max(2, this.rx - 1)));
            blk.setAttribute('fill', '#1e293b');
            blk.setAttribute('opacity', '0.55');
            drawParent.appendChild(blk);
          }
        }
      }

      // Render only occupied letter cells
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        const x = ox + cell.c * step;
        const y = oy + cell.r * step;

        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'cw-cell');
        g.setAttribute('data-cw-id', this.id);
        g.setAttribute('data-row', String(cell.r));
        g.setAttribute('data-col', String(cell.c));
        g.setAttribute('data-idx', String(cell.idx));
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', `Row ${cell.r + 1} Column ${cell.c + 1}`);
        if (g.style) g.style.cursor = 'pointer';

        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(cs));
        rect.setAttribute('height', String(cs));
        rect.setAttribute('rx', String(this.rx));
        rect.setAttribute('fill', '#f8fafc');
        rect.setAttribute('stroke', '#475569');
        rect.setAttribute('stroke-width', '1.5');
        g.appendChild(rect);

        if (cell.clueNum > 0) {
          const numTxt = document.createElementNS(SVG_NS, 'text');
          numTxt.setAttribute('x', String(x + 2.5));
          numTxt.setAttribute('y', String(y + numSize + 1));
          numTxt.setAttribute('font-size', String(numSize));
          numTxt.setAttribute('font-weight', '800');
          numTxt.setAttribute('fill', '#475569');
          numTxt.setAttribute('pointer-events', 'none');
          numTxt.textContent = String(cell.clueNum);
          g.appendChild(numTxt);
        }

        const letterTxt = document.createElementNS(SVG_NS, 'text');
        letterTxt.setAttribute('x', String(x + cs * 0.5));
        letterTxt.setAttribute('y', String(y + cs * 0.70));
        letterTxt.setAttribute('text-anchor', 'middle');
        letterTxt.setAttribute('font-size', String(fontSize));
        letterTxt.setAttribute('font-weight', '900');
        letterTxt.setAttribute('fill', '#0f172a');
        letterTxt.setAttribute('pointer-events', 'none');
        letterTxt.textContent = '';
        g.appendChild(letterTxt);

        drawParent.appendChild(g);
        cell.g = g;
        cell.rect = rect;
        cell.letter = letterTxt;
      }

      // Floating declarative Camera HUD bar (only shown when world exceeds viewport)
      if (this.cameraActive) {
        const hudY = this.viewY + this.viewH - 25;
        const hudG = document.createElementNS(SVG_NS, 'g');
        hudG.setAttribute('class', 'cw-cam-hud');

        const hudBg = document.createElementNS(SVG_NS, 'rect');
        hudBg.setAttribute('x', String(this.viewX + 4));
        hudBg.setAttribute('y', String(hudY));
        hudBg.setAttribute('width', String(this.viewW - 8));
        hudBg.setAttribute('height', '22');
        hudBg.setAttribute('rx', '6');
        hudBg.setAttribute('fill', '#0b1526');
        hudBg.setAttribute('fill-opacity', '0.92');
        hudBg.setAttribute('stroke', '#334155');
        hudBg.setAttribute('stroke-width', '1');
        hudG.appendChild(hudBg);

        const statusTxt = document.createElementNS(SVG_NS, 'text');
        statusTxt.setAttribute('x', String(this.viewX + 12));
        statusTxt.setAttribute('y', String(hudY + 14.5));
        statusTxt.setAttribute('font-size', '9.5');
        statusTxt.setAttribute('font-weight', '700');
        statusTxt.setAttribute('fill', '#94a3b8');
        statusTxt.setAttribute('pointer-events', 'none');
        statusTxt.textContent = `Camera • ${this.cols}×${this.rows}`;
        hudG.appendChild(statusTxt);
        this.camStatusTxtEl = statusTxt;

        const rightEdge = this.viewX + this.viewW - 8;
        const makeCamBtn = (cls, x, w, label, fill, stroke) => {
          const btnG = document.createElementNS(SVG_NS, 'g');
          btnG.setAttribute('class', cls);
          btnG.setAttribute('data-cw-id', this.id);
          btnG.setAttribute('role', 'button');
          btnG.setAttribute('tabindex', '0');
          if (btnG.style) btnG.style.cursor = 'pointer';
          const rEl = document.createElementNS(SVG_NS, 'rect');
          rEl.setAttribute('x', String(x));
          rEl.setAttribute('y', String(hudY + 2.5));
          rEl.setAttribute('width', String(w));
          rEl.setAttribute('height', '17');
          rEl.setAttribute('rx', '4');
          rEl.setAttribute('fill', fill);
          rEl.setAttribute('stroke', stroke);
          rEl.setAttribute('stroke-width', '1');
          const tEl = document.createElementNS(SVG_NS, 'text');
          tEl.setAttribute('x', String(x + w * 0.5));
          tEl.setAttribute('y', String(hudY + 14));
          tEl.setAttribute('text-anchor', 'middle');
          tEl.setAttribute('font-size', '9.5');
          tEl.setAttribute('font-weight', '800');
          tEl.setAttribute('fill', '#f8fafc');
          tEl.setAttribute('pointer-events', 'none');
          tEl.textContent = label;
          btnG.appendChild(rEl);
          btnG.appendChild(tEl);
          hudG.appendChild(btnG);
          return tEl;
        };

        this.camToggleTxtEl = makeCamBtn('cw-cam-toggle', rightEdge - 114, 68, '🗺 Fit All', '#1d4ed8', '#60a5fa');
        makeCamBtn('cw-cam-out', rightEdge - 42, 19, '−', '#1e293b', '#475569');
        makeCamBtn('cw-cam-in', rightEdge - 20, 19, '+', '#1e293b', '#475569');

        container.appendChild(hudG);
      }

      // Optional auto-rendered interactive clue list
      if (this.config.cluesTarget) {
        const cluesRoot = _queryStageEl(this.stageSvg, this.config.cluesTarget);
        if (cluesRoot) {
          this.cluesEl = cluesRoot;
          this._renderCluesList();
        }
      }
    }

    _renderCluesList() {
      const cluesRoot = this.cluesEl;
      if (!cluesRoot || typeof document === 'undefined' || typeof document.createElementNS !== 'function') return;
      while (cluesRoot.firstChild) cluesRoot.removeChild(cluesRoot.firstChild);
      this.clueRows = new Map();
      this.cluePagerTxtEl = null;

      if (!this.usePagedClues) {
        // Classic crisp single-column full list for compact puzzles (<= 10 clues)
        const acrossClues = this.clues.filter(c => c.dir === 'across');
        const downClues = this.clues.filter(c => c.dir === 'down');
        const renderSection = (title, list, startY) => {
          let curY = startY;
          const hdr = document.createElementNS(SVG_NS, 'text');
          hdr.setAttribute('x', '0');
          hdr.setAttribute('y', String(curY + 11));
          hdr.setAttribute('font-size', '10.5');
          hdr.setAttribute('font-weight', '900');
          hdr.setAttribute('letter-spacing', '0.8');
          hdr.setAttribute('fill', '#38bdf8');
          hdr.textContent = title;
          cluesRoot.appendChild(hdr);
          curY += 16;

          for (let i = 0; i < list.length; i++) {
            this._appendClueRow(cluesRoot, list[i], 0, curY, 396, 22, 10.2, 60, false);
            curY += 24;
          }
          return curY + 5;
        };

        let nextY = 0;
        if (acrossClues.length > 0) nextY = renderSection('ACROSS', acrossClues, nextY);
        if (downClues.length > 0) renderSection('DOWN', downClues, nextY);
        return;
      }

      // Human-legible paged clue window for unlimited-scale puzzles (> 10 clues)
      const total = this.orderedClueIndices.length;
      const totalPages = Math.max(1, Math.ceil(total / this.cluesPerPage));
      this.cluePage = Math.max(0, Math.min(totalPages - 1, this.cluePage));
      const start = this.cluePage * this.cluesPerPage;
      const end = Math.min(total, start + this.cluesPerPage);

      const hdr = document.createElementNS(SVG_NS, 'text');
      hdr.setAttribute('x', '0');
      hdr.setAttribute('y', '11');
      hdr.setAttribute('font-size', '10');
      hdr.setAttribute('font-weight', '900');
      hdr.setAttribute('letter-spacing', '0.7');
      hdr.setAttribute('fill', '#38bdf8');
      hdr.textContent = `CLUES ${start + 1}–${end} OF ${total}  (A = ACROSS • D = DOWN)`;
      cluesRoot.appendChild(hdr);

      let curY = 17;
      for (let pos = start; pos < end; pos++) {
        const cl = this.clues[this.orderedClueIndices[pos]];
        if (!cl) continue;
        this._appendClueRow(cluesRoot, cl, 0, curY, 396, 22, 10.2, 54, true);
        curY += 24;
      }

      // Crisp Pager Footer Bar at y = 266
      const barY = 266;
      const makePageBtn = (cls, x, w, label) => {
        const btnG = document.createElementNS(SVG_NS, 'g');
        btnG.setAttribute('class', cls);
        btnG.setAttribute('data-cw-id', this.id);
        btnG.setAttribute('role', 'button');
        btnG.setAttribute('tabindex', '0');
        if (btnG.style) btnG.style.cursor = 'pointer';
        const rEl = document.createElementNS(SVG_NS, 'rect');
        rEl.setAttribute('x', String(x));
        rEl.setAttribute('y', String(barY));
        rEl.setAttribute('width', String(w));
        rEl.setAttribute('height', '24');
        rEl.setAttribute('rx', '5');
        rEl.setAttribute('fill', '#1e293b');
        rEl.setAttribute('stroke', '#475569');
        rEl.setAttribute('stroke-width', '1.1');
        const tEl = document.createElementNS(SVG_NS, 'text');
        tEl.setAttribute('x', String(x + w * 0.5));
        tEl.setAttribute('y', String(barY + 15.5));
        tEl.setAttribute('text-anchor', 'middle');
        tEl.setAttribute('font-size', '10');
        tEl.setAttribute('font-weight', '800');
        tEl.setAttribute('fill', '#f8fafc');
        tEl.setAttribute('pointer-events', 'none');
        tEl.textContent = label;
        btnG.appendChild(rEl);
        btnG.appendChild(tEl);
        cluesRoot.appendChild(btnG);
      };

      makePageBtn('cw-clues-prev', 0, 74, '◀ Prev');
      makePageBtn('cw-clues-next', 322, 74, 'Next ▶');

      const pageTxt = document.createElementNS(SVG_NS, 'text');
      pageTxt.setAttribute('x', '198');
      pageTxt.setAttribute('y', String(barY + 15.5));
      pageTxt.setAttribute('text-anchor', 'middle');
      pageTxt.setAttribute('font-size', '10.5');
      pageTxt.setAttribute('font-weight', '800');
      pageTxt.setAttribute('fill', '#94a3b8');
      pageTxt.setAttribute('pointer-events', 'none');
      pageTxt.textContent = `Page ${this.cluePage + 1} / ${totalPages}`;
      cluesRoot.appendChild(pageTxt);
      this.cluePagerTxtEl = pageTxt;
    }

    _appendClueRow(parent, cl, startX, curY, colW, rowH, clueFont, maxChars, showDirBadge) {
      const rowG = document.createElementNS(SVG_NS, 'g');
      rowG.setAttribute('class', 'cw-clue');
      rowG.setAttribute('data-cw-id', this.id);
      rowG.setAttribute('data-clue-idx', String(cl.idx));
      rowG.setAttribute('role', 'button');
      rowG.setAttribute('tabindex', '0');
      if (rowG.style) rowG.style.cursor = 'pointer';

      const bgRect = document.createElementNS(SVG_NS, 'rect');
      bgRect.setAttribute('x', String(startX));
      bgRect.setAttribute('y', String(curY));
      bgRect.setAttribute('width', String(colW));
      bgRect.setAttribute('height', String(rowH));
      bgRect.setAttribute('rx', '5');
      bgRect.setAttribute('fill', '#1e293b');
      bgRect.setAttribute('stroke', '#334155');
      bgRect.setAttribute('stroke-width', '1');
      rowG.appendChild(bgRect);

      let textX = startX + 7;
      if (showDirBadge) {
        const pill = document.createElementNS(SVG_NS, 'rect');
        pill.setAttribute('x', String(startX + 4));
        pill.setAttribute('y', String(curY + 3.5));
        pill.setAttribute('width', '16');
        pill.setAttribute('height', String(rowH - 7));
        pill.setAttribute('rx', '3');
        pill.setAttribute('fill', cl.dir === 'across' ? '#0369a1' : '#6d28d9');
        pill.setAttribute('pointer-events', 'none');
        rowG.appendChild(pill);

        const pillTxt = document.createElementNS(SVG_NS, 'text');
        pillTxt.setAttribute('x', String(startX + 12));
        pillTxt.setAttribute('y', String(curY + Math.round(rowH * 0.68)));
        pillTxt.setAttribute('text-anchor', 'middle');
        pillTxt.setAttribute('font-size', '9');
        pillTxt.setAttribute('font-weight', '900');
        pillTxt.setAttribute('fill', '#ffffff');
        pillTxt.setAttribute('pointer-events', 'none');
        pillTxt.textContent = cl.dir === 'across' ? 'A' : 'D';
        rowG.appendChild(pillTxt);
        textX = startX + 25;
      }

      const labelTxt = document.createElementNS(SVG_NS, 'text');
      labelTxt.setAttribute('x', String(textX));
      labelTxt.setAttribute('y', String(curY + Math.round(rowH * 0.68)));
      labelTxt.setAttribute('font-size', String(clueFont));
      labelTxt.setAttribute('font-weight', '600');
      labelTxt.setAttribute('fill', '#e2e8f0');
      labelTxt.setAttribute('pointer-events', 'none');
      const rawHint = `${cl.num}. ${cl.hint} (${cl.answer.length})`;
      labelTxt.textContent = rawHint.length > maxChars ? rawHint.slice(0, maxChars - 1) + '…' : rawHint;
      rowG.appendChild(labelTxt);

      const badgeTxt = document.createElementNS(SVG_NS, 'text');
      badgeTxt.setAttribute('x', String(startX + colW - 7));
      badgeTxt.setAttribute('y', String(curY + Math.round(rowH * 0.70)));
      badgeTxt.setAttribute('text-anchor', 'end');
      badgeTxt.setAttribute('font-size', String(Math.max(9, clueFont)));
      badgeTxt.setAttribute('font-weight', '900');
      badgeTxt.setAttribute('fill', '#34d399');
      badgeTxt.setAttribute('pointer-events', 'none');
      badgeTxt.textContent = '';
      rowG.appendChild(badgeTxt);

      parent.appendChild(rowG);
      this.clueRows.set(cl.idx, { g: rowG, rect: bgRect, label: labelTxt, badge: badgeTxt });
    }

    _ensureActiveCluePageVisible() {
      if (!this.usePagedClues || this.activeClueIdx < 0) return;
      const pos = this.orderedClueIndices.indexOf(this.activeClueIdx);
      if (pos < 0) return;
      const neededPage = Math.floor(pos / this.cluesPerPage);
      if (neededPage !== this.cluePage) {
        this.cluePage = neededPage;
        this._renderCluesList();
      }
    }

    stepCluesPage(delta = 1) {
      if (!this.usePagedClues) return false;
      const totalPages = Math.max(1, Math.ceil(this.orderedClueIndices.length / this.cluesPerPage));
      const step = delta >= 0 ? 1 : -1;
      this.cluePage = (this.cluePage + step + totalPages) % totalPages;
      this._renderCluesList();
      this._renderClueHighlights();
      return true;
    }

    _updateCamera() {
      if (!this.cameraActive || !this.worldGroupEl) return;
      const usableW = Math.max(40, this.viewW - 8);
      const usableH = Math.max(40, this.viewH - 30); // Leave 26px breathing room for Camera HUD bar
      const viewCenterX = this.viewX + this.viewW * 0.5;
      const viewCenterY = this.viewY + usableH * 0.5 + 2;

      const boardW = Math.max(1, this._boardW);
      const boardH = Math.max(1, this._boardH);
      const boardCenterX = this._boardMinX + boardW * 0.5;
      const boardCenterY = this._boardMinY + boardH * 0.5;
      const overviewScale = Math.min((usableW - 10) / boardW, (usableH - 10) / boardH, 1.0);

      let s = overviewScale;
      let targetX = boardCenterX;
      let targetY = boardCenterY;

      if (this.camMode === 'focus' && this.activeClueIdx >= 0 && this.clues[this.activeClueIdx]) {
        const cl = this.clues[this.activeClueIdx];
        const step = this.cellSize + this.gap;
        const x0 = this.originX + cl.col * step;
        const y0 = this.originY + cl.row * step;
        const wordW = (cl.dir === 'across' ? cl.answer.length : 1) * step - this.gap;
        const wordH = (cl.dir === 'down' ? cl.answer.length : 1) * step - this.gap;

        // Include ~1.2 cells of surrounding context so intersecting letters stay in frame
        const ctxPad = step * 1.25;
        const focusW = wordW + ctxPad * 2;
        const focusH = wordH + ctxPad * 2;
        const fitWordScale = Math.min((usableW - 10) / focusW, (usableH - 10) / focusH);
        // Never shrink focused letters below readable human threshold (~18px effective cell size)
        const minHumanScale = Math.min(1.0, 18 / Math.max(12, this.cellSize));
        const baseScale = Math.max(overviewScale, Math.min(1.12, Math.max(minHumanScale, fitWordScale)));
        s = Math.max(overviewScale * 0.92, Math.min(1.75, baseScale * this.camZoom));

        const wordCx = x0 + wordW * 0.5;
        const wordCy = y0 + wordH * 0.5;
        const curCx = this.originX + this.cursorCol * step + this.cellSize * 0.5;
        const curCy = this.originY + this.cursorRow * step + this.cellSize * 0.5;
        // If word is wider/taller than viewport at human reading scale, bias smoothly toward active cursor
        const exceedsFrame = (wordW * s > usableW - 18) || (wordH * s > usableH - 18);
        targetX = exceedsFrame ? (curCx * 0.72 + wordCx * 0.28) : wordCx;
        targetY = exceedsFrame ? (curCy * 0.72 + wordCy * 0.28) : wordCy;
      }

      const tx = viewCenterX - targetX * s;
      const ty = viewCenterY - targetY * s;
      this.camScale = s;
      this.camTx = tx;
      this.camTy = ty;

      this.worldGroupEl.setAttribute(
        'transform',
        `matrix(${s.toFixed(4)},0,0,${s.toFixed(4)},${tx.toFixed(2)},${ty.toFixed(2)})`
      );
      if (this.camToggleTxtEl) {
        this.camToggleTxtEl.textContent = this.camMode === 'overview' ? '🎯 Focus' : '🗺 Fit All';
      }
      if (this.camStatusTxtEl) {
        const pct = Math.round(s * 100);
        this.camStatusTxtEl.textContent =
          this.camMode === 'overview'
            ? `Map ${pct}% • Tap any word`
            : `Focus ${pct}% • ${this.cols}×${this.rows}`;
      }
    }

    toggleCameraMode() {
      if (!this.cameraActive) return false;
      this.camMode = this.camMode === 'overview' ? 'focus' : 'overview';
      this._updateCamera();
      return true;
    }

    adjustZoom(delta = 0.2) {
      if (!this.cameraActive) return false;
      if (this.camMode === 'overview' && delta > 0) {
        this.camMode = 'focus';
      }
      this.camZoom = Math.max(0.6, Math.min(1.65, Number((this.camZoom + _toNum(delta, 0.2)).toFixed(2))));
      this._updateCamera();
      return true;
    }

    _resolveClueAt(r, c, preferDir) {
      const cell = this._getCell(r, c);
      if (!cell) return -1;
      const a = cell.acrossIdx;
      const d = cell.downIdx;
      if (preferDir === 'across') {
        if (a >= 0) return a;
        if (d >= 0) { this.activeDir = 'down'; return d; }
      } else {
        if (d >= 0) return d;
        if (a >= 0) { this.activeDir = 'across'; return a; }
      }
      return -1;
    }

    _isCellInActiveClue(r, c) {
      if (this.activeClueIdx < 0) return false;
      const cl = this.clues[this.activeClueIdx];
      if (!cl) return false;
      if (cl.dir === 'across') {
        return r === cl.row && c >= cl.col && c < cl.col + cl.answer.length;
      }
      return c === cl.col && r >= cl.row && r < cl.row + cl.answer.length;
    }

    _recomputeWordSolves() {
      let newlySolvedWord = false;
      let solvedWords = 0;
      let solvedCells = 0;
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        if (cell.entered === cell.sol) solvedCells++;
      }
      for (let i = 0; i < this.clues.length; i++) {
        const cl = this.clues[i];
        let allMatch = true;
        for (let k = 0; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          const cell = this._getCell(r, c);
          if (!cell || cell.entered !== cl.answer.charAt(k)) {
            allMatch = false;
            break;
          }
        }
        const wasSolved = this.clueSolved[i] === 1;
        this.clueSolved[i] = allMatch ? 1 : 0;
        if (allMatch) {
          solvedWords++;
          if (!wasSolved) newlySolvedWord = true;
        }
      }
      const puzzleSolved = this.clues.length > 0 && solvedWords === this.clues.length;
      return { newlySolvedWord, solvedWords, solvedCells, puzzleSolved };
    }

    _isCellInSolvedWord(cell) {
      return (
        (cell.acrossIdx >= 0 && this.clueSolved[cell.acrossIdx] === 1) ||
        (cell.downIdx >= 0 && this.clueSolved[cell.downIdx] === 1)
      );
    }

    _renderClueHighlights() {
      for (const [clueIdx, rowObj] of this.clueRows.entries()) {
        const isActive = clueIdx === this.activeClueIdx;
        const isSolved = this.clueSolved[clueIdx] === 1;
        rowObj.rect.setAttribute('fill', isActive ? '#1d4ed8' : (isSolved ? '#064e3b' : '#1e293b'));
        rowObj.rect.setAttribute('stroke', isActive ? '#60a5fa' : (isSolved ? '#10b981' : '#334155'));
        rowObj.rect.setAttribute('stroke-width', isActive ? '1.8' : '1');
        rowObj.label.setAttribute('fill', isActive ? '#ffffff' : (isSolved ? '#a7f3d0' : '#e2e8f0'));
        rowObj.badge.textContent = isSolved ? '✓' : '';
      }
    }

    _renderAll() {
      const curIdx = this._idx(this.cursorRow, this.cursorCol);
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        const rect = cell.rect;
        const txt = cell.letter;
        if (!rect || !txt) continue;

        txt.textContent = cell.entered || '';
        const isCursor = cell.idx === curIdx;
        const inActive = this._isCellInActiveClue(cell.r, cell.c);
        const status = cell.status;
        const inSolvedWord = this._isCellInSolvedWord(cell);

        let fill = '#f8fafc';
        let stroke = '#475569';
        let sw = '1.5';
        let txtFill = '#0f172a';

        if (status === 2) {
          fill = '#ffe4e6';
          stroke = '#f43f5e';
          sw = '2';
          txtFill = '#9f1239';
        } else if (status === 3) {
          fill = '#ede9fe';
          stroke = '#8b5cf6';
          txtFill = '#4c1d95';
        } else if (inSolvedWord || status === 1) {
          fill = '#d1fae5';
          stroke = '#10b981';
          txtFill = '#065f46';
        } else if (inActive) {
          fill = '#dbeafe';
          stroke = '#3b82f6';
        }

        if (isCursor) {
          fill = status === 2 ? '#fecdd3' : '#fef08a';
          stroke = '#eab308';
          sw = '2.5';
          txtFill = '#0f172a';
        }

        rect.setAttribute('fill', fill);
        rect.setAttribute('stroke', stroke);
        rect.setAttribute('stroke-width', sw);
        txt.setAttribute('fill', txtFill);
      }

      this._ensureActiveCluePageVisible();
      this._renderClueHighlights();
    }

    _syncVars() {
      if (!this.engine || !this.engine.vars) return;
      const p = this.prefix;
      const cl = this.activeClueIdx >= 0 ? this.clues[this.activeClueIdx] : null;
      const stats = this._recomputeWordSolves();
      const pct = this.totalCells > 0 ? Math.round((stats.solvedCells / this.totalCells) * 100) : 0;

      const setV = (name, val) => {
        if (typeof this.engine.setVar === 'function') {
          this.engine.setVar(name, val);
        } else {
          this.engine.vars[name] = val;
        }
      };

      setV(`${p}ActiveNum`, cl ? cl.num : 0);
      setV(`${p}ActiveDir`, cl ? (cl.dir === 'across' ? 'ACROSS' : 'DOWN') : '');
      setV(`${p}ActiveHint`, cl ? cl.hint : '');
      setV(`${p}ActiveClue`, cl ? `${cl.num} ${cl.dir.toUpperCase()}: ${cl.hint} (${cl.answer.length} letters)` : '');
      setV(`${p}ActiveLen`, cl ? cl.answer.length : 0);
      setV(`${p}SolvedWords`, stats.solvedWords);
      setV(`${p}TotalWords`, this.clues.length);
      setV(`${p}SolvedCells`, stats.solvedCells);
      setV(`${p}TotalCells`, this.totalCells);
      setV(`${p}Percent`, pct);
      setV(`${p}Complete`, stats.puzzleSolved ? 1 : 0);
      setV(`${p}HintsUsed`, this.hintsUsed);
      setV(`${p}Status`, this.statusMsg);

      if (typeof this.engine.updateComputedVars === 'function') {
        this.engine.updateComputedVars(this.engine.progress || 0);
      }
      if (typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
    }

    selectCell(row, col) {
      const r = Math.trunc(_toNum(row, -1));
      const c = Math.trunc(_toNum(col, -1));
      const cell = this._getCell(r, c);
      if (!cell) return false;

      if (r === this.cursorRow && c === this.cursorCol) {
        const otherDir = this.activeDir === 'across' ? 'down' : 'across';
        if ((otherDir === 'across' && cell.acrossIdx >= 0) || (otherDir === 'down' && cell.downIdx >= 0)) {
          this.activeDir = otherDir;
        }
      } else {
        this.cursorRow = r;
        this.cursorCol = c;
      }
      this.activeClueIdx = this._resolveClueAt(this.cursorRow, this.cursorCol, this.activeDir);
      // Tapping any word from Overview zooms smoothly straight into Focus mode!
      if (this.cameraActive && this.camMode === 'overview') {
        this.camMode = 'focus';
      }
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return true;
    }

    selectClue(clueIdx) {
      const idx = Math.trunc(_toNum(clueIdx, -1));
      if (idx < 0 || idx >= this.clues.length) return false;
      const cl = this.clues[idx];
      this.activeClueIdx = idx;
      this.activeDir = cl.dir;
      let targetR = cl.row;
      let targetC = cl.col;
      for (let k = 0; k < cl.answer.length; k++) {
        const r = cl.dir === 'down' ? cl.row + k : cl.row;
        const c = cl.dir === 'across' ? cl.col + k : cl.col;
        const cell = this._getCell(r, c);
        if (cell && !cell.entered) {
          targetR = r;
          targetC = c;
          break;
        }
      }
      this.cursorRow = targetR;
      this.cursorCol = targetC;
      if (this.cameraActive && this.camMode === 'overview') {
        this.camMode = 'focus';
      }
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return true;
    }

    toggleDir() {
      const cell = this._getCell(this.cursorRow, this.cursorCol);
      if (!cell) return false;
      const nextDir = this.activeDir === 'across' ? 'down' : 'across';
      if ((nextDir === 'across' && cell.acrossIdx >= 0) || (nextDir === 'down' && cell.downIdx >= 0)) {
        this.activeDir = nextDir;
        this.activeClueIdx = this._resolveClueAt(this.cursorRow, this.cursorCol, this.activeDir);
        this._renderAll();
        this._updateCamera();
        this._syncVars();
        return true;
      }
      return this.nextClue(1);
    }

    nextClue(delta = 1) {
      if (this.clues.length === 0) return false;
      const step = delta >= 0 ? 1 : -1;
      const nextIdx = ((this.activeClueIdx < 0 ? 0 : this.activeClueIdx) + step + this.clues.length) % this.clues.length;
      return this.selectClue(nextIdx);
    }

    _advanceAlongWord(step = 1) {
      const cl = this.activeClueIdx >= 0 ? this.clues[this.activeClueIdx] : null;
      if (!cl) return;
      const pos = cl.dir === 'across' ? (this.cursorCol - cl.col) : (this.cursorRow - cl.row);
      if (step > 0) {
        for (let k = pos + 1; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          const cell = this._getCell(r, c);
          if (cell && !cell.entered) {
            this.cursorRow = r;
            this.cursorCol = c;
            return;
          }
        }
        if (pos + 1 < cl.answer.length) {
          this.cursorRow = cl.dir === 'down' ? cl.row + pos + 1 : cl.row;
          this.cursorCol = cl.dir === 'across' ? cl.col + pos + 1 : cl.col;
        }
      } else if (pos > 0) {
        this.cursorRow = cl.dir === 'down' ? cl.row + pos - 1 : cl.row;
        this.cursorCol = cl.dir === 'across' ? cl.col + pos - 1 : cl.col;
      }
    }

    typeChar(rawCh) {
      const ch = String(rawCh || '').toUpperCase().replace(/[^A-Z]/g, '').charAt(0);
      if (!ch) return { changed: false };
      const cell = this._getCell(this.cursorRow, this.cursorCol);
      if (!cell) return { changed: false };

      cell.entered = ch;
      if (cell.status === 2 || cell.status === 1) cell.status = 0;

      const stats = this._recomputeWordSolves();
      if (stats.puzzleSolved) {
        this.statusMsg = `🎉 Crossword Solved! ${stats.solvedWords}/${this.clues.length} words complete!`;
      } else if (stats.newlySolvedWord) {
        this.statusMsg = `⭐ Word complete! ${stats.solvedWords}/${this.clues.length} words solved.`;
      } else {
        this.statusMsg = `${stats.solvedWords}/${this.clues.length} words solved • Keep going!`;
      }

      this._advanceAlongWord(1);
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return { changed: true, wordSolved: stats.newlySolvedWord, puzzleSolved: stats.puzzleSolved };
    }

    backspace() {
      const cell = this._getCell(this.cursorRow, this.cursorCol);
      if (!cell) return false;

      if (cell.entered) {
        cell.entered = '';
        cell.status = 0;
      } else {
        this._advanceAlongWord(-1);
        const prevCell = this._getCell(this.cursorRow, this.cursorCol);
        if (prevCell) {
          prevCell.entered = '';
          prevCell.status = 0;
        }
      }
      this._recomputeWordSolves();
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return true;
    }

    moveCursor(dRow, dCol) {
      const dr = Math.trunc(_toNum(dRow, 0));
      const dc = Math.trunc(_toNum(dCol, 0));
      if (dr === 0 && dc === 0) return false;
      const preferred = dc !== 0 ? 'across' : 'down';
      let r = this.cursorRow;
      let c = this.cursorCol;
      const limit = Math.max(this.rows, this.cols);
      for (let step = 0; step < limit; step++) {
        r += dr;
        c += dc;
        if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
        const cell = this._getCell(r, c);
        if (cell) {
          this.cursorRow = r;
          this.cursorCol = c;
          if ((preferred === 'across' && cell.acrossIdx >= 0) || (preferred === 'down' && cell.downIdx >= 0)) {
            this.activeDir = preferred;
          }
          this.activeClueIdx = this._resolveClueAt(r, c, this.activeDir);
          this._renderAll();
          this._updateCamera();
          this._syncVars();
          return true;
        }
      }
      return false;
    }

    check() {
      let wrongCount = 0;
      let filledCount = 0;
      let rightCount = 0;
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        if (!cell.entered) {
          cell.status = 0;
          continue;
        }
        filledCount++;
        if (cell.entered === cell.sol) {
          if (cell.status !== 3) cell.status = 1;
          rightCount++;
        } else {
          cell.status = 2;
          wrongCount++;
        }
      }
      const stats = this._recomputeWordSolves();
      if (stats.puzzleSolved) {
        this.statusMsg = `🎉 Perfect! Every letter in all ${this.clues.length} words is correct!`;
      } else if (filledCount === 0) {
        this.statusMsg = 'Type a few letters first, then press Check!';
      } else if (wrongCount === 0) {
        this.statusMsg = `✅ All ${rightCount} filled letters are right! (${this.totalCells - rightCount} left)`;
      } else {
        this.statusMsg = `🔎 ${rightCount} right, ${wrongCount} highlighted in red to fix.`;
      }
      this._renderAll();
      this._syncVars();
      return { allCorrect: stats.puzzleSolved, wrongCount, rightCount, solvedWords: stats.solvedWords };
    }

    hint() {
      let targetCell = this._getCell(this.cursorRow, this.cursorCol);
      if (!targetCell || targetCell.entered === targetCell.sol) {
        targetCell = null;
        const cl = this.activeClueIdx >= 0 ? this.clues[this.activeClueIdx] : null;
        if (cl) {
          for (let k = 0; k < cl.answer.length; k++) {
            const r = cl.dir === 'down' ? cl.row + k : cl.row;
            const c = cl.dir === 'across' ? cl.col + k : cl.col;
            const cell = this._getCell(r, c);
            if (cell && cell.entered !== cell.sol) {
              targetCell = cell;
              this.cursorRow = r;
              this.cursorCol = c;
              break;
            }
          }
        }
        if (!targetCell) {
          for (let i = 0; i < this.cellList.length; i++) {
            const cell = this.cellList[i];
            if (cell.entered !== cell.sol) {
              targetCell = cell;
              this.cursorRow = cell.r;
              this.cursorCol = cell.c;
              this.activeClueIdx = this._resolveClueAt(cell.r, cell.c, this.activeDir);
              break;
            }
          }
        }
      }
      if (!targetCell) return { changed: false, puzzleSolved: true };

      const letter = targetCell.sol;
      targetCell.entered = letter;
      targetCell.status = 3;
      this.hintsUsed++;
      const stats = this._recomputeWordSolves();
      this.statusMsg = stats.puzzleSolved
        ? `🎉 Crossword Solved! (${this.hintsUsed} hint${this.hintsUsed === 1 ? '' : 's'} used)`
        : `💡 Revealed letter "${letter}" (${this.hintsUsed} hint${this.hintsUsed === 1 ? '' : 's'} used)`;
      this._advanceAlongWord(1);
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return { changed: true, letter, wordSolved: stats.newlySolvedWord, puzzleSolved: stats.puzzleSolved };
    }

    revealAll() {
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        cell.entered = cell.sol;
        cell.status = 3;
      }
      this._recomputeWordSolves();
      this.statusMsg = '📖 Solution revealed — study the vocabulary, then hit Reset to try again!';
      this._renderAll();
      this._syncVars();
      return true;
    }

    reset() {
      for (let i = 0; i < this.cellList.length; i++) {
        const cell = this.cellList[i];
        cell.entered = '';
        cell.status = 0;
      }
      this.clueSolved.fill(0);
      this.hintsUsed = 0;
      this.camMode = 'focus';
      this.camZoom = 1.0;
      this.cluePage = 0;
      this.statusMsg = 'Board reset — tap a clue or square and start solving!';
      if (this.clues.length > 0) {
        this.cursorRow = this.clues[0].row;
        this.cursorCol = this.clues[0].col;
        this.activeDir = this.clues[0].dir;
        this.activeClueIdx = 0;
      }
      if (this.usePagedClues) this._renderCluesList();
      this._renderAll();
      this._updateCamera();
      this._syncVars();
      return true;
    }

    destroy() {
      if (this.containerEl) {
        while (this.containerEl.firstChild) this.containerEl.removeChild(this.containerEl.firstChild);
      }
      if (this.cluesEl) {
        while (this.cluesEl.firstChild) this.cluesEl.removeChild(this.cluesEl.firstChild);
      }
      for (let i = 0; i < this.cellList.length; i++) {
        this.cellList[i].g = null;
        this.cellList[i].rect = null;
        this.cellList[i].letter = null;
      }
      this.clueRows.clear();
      this.worldGroupEl = null;
      this.camToggleTxtEl = null;
      this.camStatusTxtEl = null;
      this.cluePagerTxtEl = null;
    }
  }

  // ===========================================================================
  // 6. Declarative Drag-and-Drop Match / Label / Sort Board (:match-board)
  // ===========================================================================
  class ASTMatchBoard {
    constructor(config, engine, stageSvg) {
      this.config = config || {};
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.id = String(config.id || 'match_board_1');
      this.prefix = String(config.prefix || 'mb');
      this.mode = config.mode === 'bucket' ? 'bucket' : (config.mode === 'order' ? 'order' : 'match');
      this.instantCheck = Boolean(config.instantCheck);
      this.snapBack = config.snapBack !== false;
      this.shuffle = Boolean(config.shuffle);
      this.defaultItemW = Math.max(44, Number(config.itemW) || 128);
      this.defaultItemH = Math.max(22, Number(config.itemH) || 30);
      this.defaultZoneW = Math.max(48, Number(config.zoneW) || this.defaultItemW + 8);
      this.defaultZoneH = Math.max(24, Number(config.zoneH) || this.defaultItemH + 6);
      this.rx = Number.isFinite(Number(config.rx)) ? Number(config.rx) : 7;

      this.zones = [];
      this.items = [];
      this.zoneById = new Map();
      this.itemById = new Map();
      this.zoneOccupancy = new Map(); // zoneId -> string[] (itemIds)

      this.zonesContainer = null;
      this.trayContainer = null;
      this.zoneDom = new Map(); // zoneId -> { g, rect, label, badge, own }
      this.itemDom = new Map(); // itemId -> { g, rect, accent, label, badge, own }

      this.selectedItemId = '';
      this.focusedZoneIdx = 0;
      this.draggingItemId = '';
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.hoverZoneId = '';

      this.hintsUsed = 0;
      this.attempts = 0;
      this.statusMsg = 'Drag a label onto a target — or tap a label, then tap a target.';
      this.feedbackMsg = '';

      this._initData();
      this._buildDom();
      this._renderAll();
      this._syncVars();
    }

    _initData() {
      const rawZones = Array.isArray(this.config.zones) ? this.config.zones : [];
      const rawItems = Array.isArray(this.config.items) ? this.config.items : [];

      for (let i = 0; i < rawZones.length; i++) {
        const z = rawZones[i];
        if (!z) continue;
        const zid = String(z.id || `zone_${i + 1}`);
        const acceptList = String(z.accept || zid)
          .split(/[|,]+/)
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);
        const cap = Number.isFinite(Number(z.capacity)) && Number(z.capacity) > 0
          ? Math.floor(Number(z.capacity))
          : (this.mode === 'bucket' ? 8 : 1);
        const obj = {
          idx: i,
          id: zid,
          label: String(z.label || ''),
          accept: String(z.accept || zid),
          acceptList,
          x: Number(z.x) || 0,
          y: Number(z.y) || 0,
          w: Math.max(40, Number(z.w) || this.defaultZoneW),
          h: Math.max(22, Number(z.h) || this.defaultZoneH),
          capacity: cap,
          el: z.el ? String(z.el) : '',
          hint: String(z.hint || ''),
          color: String(z.color || '')
        };
        this.zones.push(obj);
        this.zoneById.set(zid, obj);
        this.zoneOccupancy.set(zid, []);
      }

      const homePositions = [];
      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i];
        if (!it) continue;
        homePositions.push({ x: Number(it.x) || 0, y: Number(it.y) || 0 });
      }
      if (this.shuffle && homePositions.length > 1) {
        for (let i = homePositions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = homePositions[i];
          homePositions[i] = homePositions[j];
          homePositions[j] = tmp;
        }
      }

      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i];
        if (!it) continue;
        const iid = String(it.id || `item_${i + 1}`);
        const hp = homePositions[i] || { x: Number(it.x) || 0, y: Number(it.y) || 0 };
        const obj = {
          idx: i,
          id: iid,
          label: String(it.label || iid),
          group: String(it.group || iid).trim().toLowerCase(),
          homeX: hp.x,
          homeY: hp.y,
          curX: hp.x,
          curY: hp.y,
          w: Math.max(40, Number(it.w) || this.defaultItemW),
          h: Math.max(20, Number(it.h) || this.defaultItemH),
          el: it.el ? String(it.el) : '',
          hint: String(it.hint || ''),
          color: String(it.color || '#38bdf8'),
          placedZoneId: '',
          status: 0 // 0=neutral, 1=correct, 2=wrong, 3=hinted
        };
        this.items.push(obj);
        this.itemById.set(iid, obj);
      }
    }

    _matchesAccept(item, zone) {
      if (!item || !zone) return false;
      const g = item.group;
      const idLow = item.id.toLowerCase();
      for (let i = 0; i < zone.acceptList.length; i++) {
        const acc = zone.acceptList[i];
        if (acc === g || acc === idLow || acc === '*') return true;
      }
      return false;
    }

    _buildDom() {
      if (!this.stageSvg || typeof document === 'undefined') return;
      const zonesRoot = this.config.zonesTarget ? _queryStageEl(this.stageSvg, this.config.zonesTarget) : null;
      const trayRoot = this.config.trayTarget ? _queryStageEl(this.stageSvg, this.config.trayTarget) : zonesRoot;
      this.zonesContainer = zonesRoot;
      this.trayContainer = trayRoot;

      if (zonesRoot) {
        while (zonesRoot.firstChild) zonesRoot.removeChild(zonesRoot.firstChild);
      }
      if (trayRoot && trayRoot !== zonesRoot) {
        while (trayRoot.firstChild) trayRoot.removeChild(trayRoot.firstChild);
      }

      // 1. Zones
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (z.el) {
          const existing = _queryStageEl(this.stageSvg, z.el);
          if (existing) {
            if (existing.classList) existing.classList.add('mb-zone');
            existing.setAttribute('data-mb-id', this.id);
            existing.setAttribute('data-zone-id', z.id);
            existing.setAttribute('role', 'button');
            existing.setAttribute('tabindex', '0');
            if (existing.style) existing.style.cursor = 'pointer';
            this.zoneDom.set(z.id, { g: existing, rect: null, label: null, badge: null, own: false });
            continue;
          }
        }
        if (!zonesRoot) continue;

        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'mb-zone');
        g.setAttribute('data-mb-id', this.id);
        g.setAttribute('data-zone-id', z.id);
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', `Drop zone: ${z.label || z.id}`);
        if (g.style) g.style.cursor = 'pointer';

        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String(z.x));
        rect.setAttribute('y', String(z.y));
        rect.setAttribute('width', String(z.w));
        rect.setAttribute('height', String(z.h));
        rect.setAttribute('rx', String(this.rx));
        rect.setAttribute('fill', '#0f172a');
        rect.setAttribute('fill-opacity', '0.72');
        rect.setAttribute('stroke', z.color || '#64748b');
        rect.setAttribute('stroke-width', '1.8');
        rect.setAttribute('stroke-dasharray', '5 3');
        g.appendChild(rect);

        const labelTxt = document.createElementNS(SVG_NS, 'text');
        const isBucket = z.capacity > 1;
        labelTxt.setAttribute('x', String(z.x + z.w * 0.5));
        labelTxt.setAttribute('y', String(isBucket ? z.y + 18 : z.y + z.h * 0.5 + 4));
        labelTxt.setAttribute('text-anchor', 'middle');
        labelTxt.setAttribute('font-size', isBucket ? '11.5' : '10.5');
        labelTxt.setAttribute('font-weight', isBucket ? '800' : '700');
        labelTxt.setAttribute('fill', isBucket ? '#e2e8f0' : '#94a3b8');
        labelTxt.setAttribute('pointer-events', 'none');
        labelTxt.textContent = z.label || 'Drop here';
        g.appendChild(labelTxt);

        const badgeTxt = document.createElementNS(SVG_NS, 'text');
        badgeTxt.setAttribute('x', String(z.x + z.w - 8));
        badgeTxt.setAttribute('y', String(z.y + 14));
        badgeTxt.setAttribute('text-anchor', 'end');
        badgeTxt.setAttribute('font-size', '11');
        badgeTxt.setAttribute('font-weight', '900');
        badgeTxt.setAttribute('fill', '#34d399');
        badgeTxt.setAttribute('pointer-events', 'none');
        badgeTxt.textContent = '';
        g.appendChild(badgeTxt);

        zonesRoot.appendChild(g);
        this.zoneDom.set(z.id, { g, rect, label: labelTxt, badge: badgeTxt, own: true });
      }

      // 2. Draggable Items
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.el) {
          const existing = _queryStageEl(this.stageSvg, it.el);
          if (existing) {
            if (existing.classList) existing.classList.add('mb-item');
            existing.setAttribute('data-mb-id', this.id);
            existing.setAttribute('data-item-id', it.id);
            existing.setAttribute('role', 'button');
            existing.setAttribute('tabindex', '0');
            if (existing.style) existing.style.cursor = 'grab';
            this.itemDom.set(it.id, { g: existing, rect: null, accent: null, label: null, badge: null, own: false });
            continue;
          }
        }
        if (!trayRoot) continue;

        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'mb-item');
        g.setAttribute('data-mb-id', this.id);
        g.setAttribute('data-item-id', it.id);
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', `Draggable label: ${it.label}`);
        g.setAttribute('transform', `translate(${it.curX} ${it.curY})`);
        if (g.style) g.style.cursor = 'grab';

        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', '0');
        rect.setAttribute('y', '0');
        rect.setAttribute('width', String(it.w));
        rect.setAttribute('height', String(it.h));
        rect.setAttribute('rx', String(this.rx));
        rect.setAttribute('fill', '#1e293b');
        rect.setAttribute('stroke', it.color || '#38bdf8');
        rect.setAttribute('stroke-width', '1.8');
        g.appendChild(rect);

        const accent = document.createElementNS(SVG_NS, 'rect');
        accent.setAttribute('x', '4');
        accent.setAttribute('y', '5');
        accent.setAttribute('width', '4');
        accent.setAttribute('height', String(Math.max(8, it.h - 10)));
        accent.setAttribute('rx', '2');
        accent.setAttribute('fill', it.color || '#38bdf8');
        accent.setAttribute('pointer-events', 'none');
        g.appendChild(accent);

        const labelTxt = document.createElementNS(SVG_NS, 'text');
        labelTxt.setAttribute('x', String(Math.round(it.w * 0.5 + 2)));
        labelTxt.setAttribute('y', String(Math.round(it.h * 0.5 + 4)));
        labelTxt.setAttribute('text-anchor', 'middle');
        labelTxt.setAttribute('font-size', it.label.length > 16 ? '10.2' : '11.2');
        labelTxt.setAttribute('font-weight', '800');
        labelTxt.setAttribute('fill', '#f8fafc');
        labelTxt.setAttribute('pointer-events', 'none');
        labelTxt.textContent = it.label;
        g.appendChild(labelTxt);

        const badgeTxt = document.createElementNS(SVG_NS, 'text');
        badgeTxt.setAttribute('x', String(it.w - 7));
        badgeTxt.setAttribute('y', String(Math.round(it.h * 0.5 + 4)));
        badgeTxt.setAttribute('text-anchor', 'end');
        badgeTxt.setAttribute('font-size', '11');
        badgeTxt.setAttribute('font-weight', '900');
        badgeTxt.setAttribute('fill', '#34d399');
        badgeTxt.setAttribute('pointer-events', 'none');
        badgeTxt.textContent = '';
        g.appendChild(badgeTxt);

        trayRoot.appendChild(g);
        this.itemDom.set(it.id, { g, rect, accent, label: labelTxt, badge: badgeTxt, own: true });
      }
    }

    _layoutZoneItems(zoneId) {
      const z = this.zoneById.get(zoneId);
      const occ = this.zoneOccupancy.get(zoneId);
      if (!z || !occ) return;
      for (let i = 0; i < occ.length; i++) {
        const it = this.itemById.get(occ[i]);
        if (!it) continue;
        if (z.capacity <= 1) {
          it.curX = Math.round(z.x + (z.w - it.w) * 0.5);
          it.curY = Math.round(z.y + (z.h - it.h) * 0.5);
        } else {
          const padTop = 26;
          const gap = 5;
          it.curX = Math.round(z.x + (z.w - it.w) * 0.5);
          it.curY = Math.round(z.y + padTop + i * (it.h + gap));
        }
      }
    }

    _computeStats() {
      let placed = 0;
      let correct = 0;
      const total = this.items.length;
      for (let i = 0; i < total; i++) {
        const it = this.items[i];
        if (it.placedZoneId) {
          placed++;
          const z = this.zoneById.get(it.placedZoneId);
          if (z && this._matchesAccept(it, z)) correct++;
        }
      }
      const complete = total > 0 && placed === total && correct === total;
      const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
      return { placed, correct, total, complete, percent };
    }

    _renderAll() {
      // Update zone visuals
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        const dom = this.zoneDom.get(z.id);
        if (!dom || !dom.own) continue;
        const occ = this.zoneOccupancy.get(z.id) || [];
        const isHover = this.hoverZoneId === z.id;
        const isFocused = Boolean(this.selectedItemId) && this.focusedZoneIdx === i;

        let allGood = occ.length > 0;
        let anyWrong = false;
        for (let k = 0; k < occ.length; k++) {
          const it = this.itemById.get(occ[k]);
          if (!it) continue;
          if (it.status === 2) anyWrong = true;
          if (it.status !== 1 && it.status !== 3) allGood = false;
        }

        let stroke = z.color || '#64748b';
        let fill = '#0f172a';
        let fillOp = '0.72';
        let dash = occ.length > 0 && z.capacity <= 1 ? 'none' : '5 3';
        let sw = '1.8';

        if (isHover) {
          stroke = '#facc15';
          fill = '#1e293b';
          fillOp = '0.92';
          sw = '2.6';
          dash = 'none';
        } else if (anyWrong) {
          stroke = '#f43f5e';
          fill = '#4c0519';
          fillOp = '0.55';
          sw = '2.2';
        } else if (allGood && occ.length > 0) {
          stroke = '#10b981';
          fill = '#064e3b';
          fillOp = '0.45';
          sw = '2.2';
        } else if (isFocused) {
          stroke = '#38bdf8';
          fill = '#0c4a6e';
          fillOp = '0.55';
          sw = '2.4';
        }

        dom.rect.setAttribute('stroke', stroke);
        dom.rect.setAttribute('fill', fill);
        dom.rect.setAttribute('fill-opacity', fillOp);
        dom.rect.setAttribute('stroke-width', sw);
        if (dash === 'none') dom.rect.removeAttribute('stroke-dasharray');
        else dom.rect.setAttribute('stroke-dasharray', dash);

        if (dom.label && z.capacity <= 1) {
          dom.label.setAttribute('opacity', occ.length > 0 ? '0' : '1');
        }
        if (dom.badge) {
          if (anyWrong) {
            dom.badge.textContent = '✗';
            dom.badge.setAttribute('fill', '#fb7185');
          } else if (allGood && occ.length > 0) {
            dom.badge.textContent = '✓';
            dom.badge.setAttribute('fill', '#34d399');
          } else {
            dom.badge.textContent = '';
          }
        }
      }

      // Update item visuals & transforms
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        const dom = this.itemDom.get(it.id);
        if (!dom) continue;

        const isDragging = this.draggingItemId === it.id;
        const isSelected = this.selectedItemId === it.id;
        dom.g.setAttribute('transform', `translate(${it.curX} ${it.curY})`);
        if (dom.g.style) dom.g.style.cursor = isDragging ? 'grabbing' : 'grab';

        if (!dom.own) continue;

        let fill = '#1e293b';
        let stroke = it.color || '#38bdf8';
        let sw = '1.8';
        let txtFill = '#f8fafc';
        let badge = '';
        let badgeFill = '#34d399';

        if (it.status === 2) {
          fill = '#4c0519';
          stroke = '#f43f5e';
          sw = '2.2';
          txtFill = '#fecdd3';
          badge = '✗';
          badgeFill = '#fb7185';
        } else if (it.status === 3) {
          fill = '#2e1065';
          stroke = '#a78bfa';
          sw = '2.2';
          txtFill = '#ede9fe';
          badge = '★';
          badgeFill = '#c4b5fd';
        } else if (it.status === 1) {
          fill = '#064e3b';
          stroke = '#10b981';
          sw = '2.2';
          txtFill = '#d1fae5';
          badge = '✓';
          badgeFill = '#34d399';
        }

        if (isSelected || isDragging) {
          stroke = '#facc15';
          sw = '2.6';
          if (it.status === 0) fill = '#0f172a';
        }

        dom.rect.setAttribute('fill', fill);
        dom.rect.setAttribute('stroke', stroke);
        dom.rect.setAttribute('stroke-width', sw);
        if (dom.label) dom.label.setAttribute('fill', txtFill);
        if (dom.badge) {
          dom.badge.textContent = badge;
          dom.badge.setAttribute('fill', badgeFill);
        }
      }
    }

    _syncVars() {
      if (!this.engine) return;
      const stats = this._computeStats();
      const sel = this.selectedItemId ? this.itemById.get(this.selectedItemId) : null;
      const p = this.prefix;
      const write = (k, v) => {
        if (typeof this.engine.setVar === 'function') this.engine.setVar(k, v);
        else if (this.engine.vars) this.engine.vars[k] = v;
      };
      write(`${p}Placed`, stats.placed);
      write(`${p}Correct`, stats.correct);
      write(`${p}Total`, stats.total);
      write(`${p}Percent`, stats.percent);
      write(`${p}Complete`, stats.complete ? 1 : 0);
      write(`${p}HintsUsed`, this.hintsUsed);
      write(`${p}Attempts`, this.attempts);
      write(`${p}Selected`, sel ? sel.id : '');
      write(`${p}SelectedLabel`, sel ? sel.label : 'None');
      write(`${p}SelectedHint`, sel ? (sel.hint || `Place "${sel.label}" in the matching zone.`) : 'Drag any label onto its matching zone, or tap a label then tap a zone.');
      write(`${p}Status`, this.statusMsg);
      write(`${p}Feedback`, this.feedbackMsg);

      // Generic per-item & per-zone reactive state for custom-artwork (:el) boards
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        const safeId = it.id.replace(/[^a-zA-Z0-9_]/g, '_');
        const placedZ = it.placedZoneId ? this.zoneById.get(it.placedZoneId) : null;
        write(`${p}_item_${safeId}_placed`, it.placedZoneId ? 1 : 0);
        write(`${p}_item_${safeId}_correct`, (placedZ && this._matchesAccept(it, placedZ)) ? 1 : 0);
      }
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        const safeZ = z.id.replace(/[^a-zA-Z0-9_]/g, '_');
        write(`${p}_zone_${safeZ}_hover`, this.hoverZoneId === z.id ? 1 : 0);
      }
    }

    _findZoneAtPoint(cx, cy, itemW, itemH) {
      const halfW = (itemW || this.defaultItemW) * 0.5;
      const halfH = (itemH || this.defaultItemH) * 0.5;
      const x1 = cx - halfW;
      const y1 = cy - halfH;
      const x2 = cx + halfW;
      const y2 = cy + halfH;

      let bestZone = null;
      let bestArea = 0;

      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        // Direct center hit gets strong preference
        if (cx >= z.x - 10 && cx <= z.x + z.w + 10 && cy >= z.y - 10 && cy <= z.y + z.h + 10) {
          const ox = Math.max(0, Math.min(x2, z.x + z.w) - Math.max(x1, z.x));
          const oy = Math.max(0, Math.min(y2, z.y + z.h) - Math.max(y1, z.y));
          const score = ox * oy + 10000;
          if (score > bestArea) {
            bestArea = score;
            bestZone = z;
          }
          continue;
        }
        // Bounding-box overlap fallback
        const ox = Math.max(0, Math.min(x2, z.x + z.w) - Math.max(x1, z.x));
        const oy = Math.max(0, Math.min(y2, z.y + z.h) - Math.max(y1, z.y));
        const area = ox * oy;
        if (area > 80 && area > bestArea) {
          bestArea = area;
          bestZone = z;
        }
      }
      return bestZone;
    }

    _liftItemDom(itemId) {
      const dom = this.itemDom.get(itemId);
      if (dom && dom.g && dom.g.parentNode && typeof dom.g.parentNode.appendChild === 'function') {
        dom.g.parentNode.appendChild(dom.g);
      }
    }

    _detachFromZone(item) {
      if (!item || !item.placedZoneId) return;
      const prevZoneId = item.placedZoneId;
      const occ = this.zoneOccupancy.get(prevZoneId);
      if (occ) {
        const idx = occ.indexOf(item.id);
        if (idx >= 0) occ.splice(idx, 1);
        this._layoutZoneItems(prevZoneId);
      }
      item.placedZoneId = '';
    }

    beginDrag(itemId, svgX, svgY) {
      const it = this.itemById.get(String(itemId || ''));
      if (!it) return false;
      this.draggingItemId = it.id;
      this.dragOffsetX = Number.isFinite(svgX) ? svgX - it.curX : it.w * 0.5;
      this.dragOffsetY = Number.isFinite(svgY) ? svgY - it.curY : it.h * 0.5;
      this.hoverZoneId = '';
      this._liftItemDom(it.id);
      this._renderAll();
      return true;
    }

    moveDrag(svgX, svgY) {
      if (!this.draggingItemId) return false;
      const it = this.itemById.get(this.draggingItemId);
      if (!it) return false;
      it.curX = Math.round(svgX - this.dragOffsetX);
      it.curY = Math.round(svgY - this.dragOffsetY);
      const cx = it.curX + it.w * 0.5;
      const cy = it.curY + it.h * 0.5;
      const dom = this.itemDom.get(it.id);
      if (dom && dom.g) {
        dom.g.setAttribute('transform', `translate(${it.curX} ${it.curY})`);
      }
      const hz = this._findZoneAtPoint(cx, cy, it.w, it.h);
      const nextHover = hz ? hz.id : '';
      if (nextHover !== this.hoverZoneId) {
        this.hoverZoneId = nextHover;
        this._renderAll();
        this._syncVars();
        if (this.engine && typeof this.engine.applyBindings === 'function') {
          this.engine.applyBindings(this.engine.progress || 0, 0, false);
        }
      }
      return true;
    }

    endDrag(svgX, svgY) {
      if (!this.draggingItemId) return { placed: false };
      const it = this.itemById.get(this.draggingItemId);
      this.draggingItemId = '';
      this.hoverZoneId = '';
      if (!it) return { placed: false };

      if (Number.isFinite(svgX) && Number.isFinite(svgY)) {
        it.curX = Math.round(svgX - this.dragOffsetX);
        it.curY = Math.round(svgY - this.dragOffsetY);
      }
      const cx = it.curX + it.w * 0.5;
      const cy = it.curY + it.h * 0.5;
      const targetZone = this._findZoneAtPoint(cx, cy, it.w, it.h);

      if (targetZone) {
        return this.placeItemInZone(it.id, targetZone.id);
      }

      if (this.snapBack) {
        this.returnItemToTray(it.id);
        return { placed: false, returned: true, itemId: it.id };
      }

      this._detachFromZone(it);
      this._renderAll();
      this._syncVars();
      return { placed: false, itemId: it.id };
    }

    cancelDragToggleSelect(itemId) {
      const id = String(itemId || this.draggingItemId || '');
      this.draggingItemId = '';
      this.hoverZoneId = '';
      const it = this.itemById.get(id);
      if (!it) return false;

      // Snap back to current resting slot (tray or zone)
      if (it.placedZoneId) {
        this._layoutZoneItems(it.placedZoneId);
      } else {
        it.curX = it.homeX;
        it.curY = it.homeY;
      }

      if (this.selectedItemId === it.id) {
        // Clicking an already-selected placed item returns it to the tray cleanly
        if (it.placedZoneId) {
          this.returnItemToTray(it.id);
          return true;
        }
        this.selectedItemId = '';
        this.statusMsg = 'Selection cleared. Drag or tap any label to begin.';
      } else {
        this.selectedItemId = it.id;
        this.statusMsg = `Selected "${it.label}" — tap any drop zone to place it.`;
        this.feedbackMsg = it.hint || '';
      }
      this._renderAll();
      this._syncVars();
      return true;
    }

    placeItemInZone(itemId, zoneId) {
      const it = this.itemById.get(String(itemId || ''));
      const z = this.zoneById.get(String(zoneId || ''));
      if (!it || !z) return { placed: false };

      const prevZoneId = it.placedZoneId;
      const isCorrect = this._matchesAccept(it, z);

      if (this.instantCheck && !isCorrect) {
        this.attempts++;
        this._detachFromZone(it);
        it.curX = it.homeX;
        it.curY = it.homeY;
        it.status = 2;
        this.selectedItemId = '';
        this.statusMsg = `Not quite — "${it.label}" does not belong in "${z.label || z.id}". Try another target!`;
        this.feedbackMsg = it.hint || z.hint || '';
        this._renderAll();
        this._syncVars();
        return { placed: false, correct: false, bounced: true, itemId: it.id, zoneId: z.id };
      }

      const occ = this.zoneOccupancy.get(z.id) || [];
      let swapped = false;

      if (prevZoneId === z.id) {
        // Re-dropped into same zone
        this._layoutZoneItems(z.id);
        this.selectedItemId = '';
        this._renderAll();
        this._syncVars();
        return { placed: true, correct: isCorrect, swapped: false, complete: this._computeStats().complete, itemId: it.id, zoneId: z.id };
      }

      // Detach from previous zone first
      this._detachFromZone(it);

      if (occ.length >= z.capacity) {
        if (z.capacity === 1) {
          const evictedId = occ.shift();
          const evicted = evictedId ? this.itemById.get(evictedId) : null;
          if (evicted) {
            evicted.status = 0;
            if (prevZoneId && this.zoneById.has(prevZoneId)) {
              evicted.placedZoneId = prevZoneId;
              const prevOcc = this.zoneOccupancy.get(prevZoneId);
              if (prevOcc) prevOcc.push(evicted.id);
              this._layoutZoneItems(prevZoneId);
              swapped = true;
            } else {
              evicted.placedZoneId = '';
              evicted.curX = evicted.homeX;
              evicted.curY = evicted.homeY;
            }
          }
        } else {
          // Bucket full: return dragged item to tray cleanly
          it.curX = it.homeX;
          it.curY = it.homeY;
          this.statusMsg = `"${z.label || z.id}" is full — remove an item first.`;
          this._renderAll();
          this._syncVars();
          return { placed: false, full: true, itemId: it.id, zoneId: z.id };
        }
      }

      occ.push(it.id);
      it.placedZoneId = z.id;
      it.status = this.instantCheck ? 1 : 0;
      this._layoutZoneItems(z.id);
      this._liftItemDom(it.id);
      this.selectedItemId = '';

      const stats = this._computeStats();
      if (stats.complete) {
        for (let i = 0; i < this.items.length; i++) {
          if (this.items[i].status !== 3) this.items[i].status = 1;
        }
        this.statusMsg = `🎉 All ${stats.total}/${stats.total} matched accurately!`;
        this.feedbackMsg = 'Brilliant work — every label is in the right place!';
      } else if (stats.placed === stats.total) {
        this.statusMsg = `All ${stats.total} placed — press Check to verify your answers!`;
        this.feedbackMsg = '';
      } else {
        this.statusMsg = `Placed "${it.label}" (${stats.placed}/${stats.total} placed).`;
        this.feedbackMsg = it.hint || '';
      }

      this._renderAll();
      this._syncVars();
      return { placed: true, correct: isCorrect, swapped, complete: stats.complete, itemId: it.id, zoneId: z.id };
    }

    selectOrDropZone(zoneId) {
      const z = this.zoneById.get(String(zoneId || ''));
      if (!z) return { acted: false };
      this.focusedZoneIdx = z.idx;

      if (this.selectedItemId) {
        const res = this.placeItemInZone(this.selectedItemId, z.id);
        return { acted: true, ...res };
      }

      // No item currently selected: if this zone has an item, select it so user can move/return it
      const occ = this.zoneOccupancy.get(z.id) || [];
      if (occ.length > 0) {
        const topId = occ[occ.length - 1];
        const it = this.itemById.get(topId);
        if (it) {
          this.selectedItemId = it.id;
          this.statusMsg = `Selected "${it.label}" — tap another zone to move it, or tap again to return to tray.`;
          this._renderAll();
          this._syncVars();
          return { acted: true, selected: it.id };
        }
      }

      this.statusMsg = `Target "${z.label || z.id}" — tap or drag a label here.`;
      this.feedbackMsg = z.hint || '';
      this._renderAll();
      this._syncVars();
      return { acted: true };
    }

    returnItemToTray(itemId) {
      const it = this.itemById.get(String(itemId || this.selectedItemId || ''));
      if (!it) return false;
      this._detachFromZone(it);
      it.curX = it.homeX;
      it.curY = it.homeY;
      it.status = 0;
      if (this.selectedItemId === it.id) this.selectedItemId = '';
      const stats = this._computeStats();
      this.statusMsg = `Returned "${it.label}" to tray (${stats.placed}/${stats.total} placed).`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    check() {
      this.attempts++;
      let correctCount = 0;
      let wrongCount = 0;
      let unplacedCount = 0;

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (!it.placedZoneId) {
          unplacedCount++;
          it.status = 0;
          continue;
        }
        const z = this.zoneById.get(it.placedZoneId);
        if (z && this._matchesAccept(it, z)) {
          if (it.status !== 3) it.status = 1;
          correctCount++;
        } else {
          it.status = 2;
          wrongCount++;
        }
      }

      const allCorrect = this.items.length > 0 && correctCount === this.items.length && wrongCount === 0 && unplacedCount === 0;
      if (allCorrect) {
        this.statusMsg = `🎉 Perfect! All ${correctCount}/${this.items.length} labels matched!`;
        this.feedbackMsg = '100% accurate — brilliant mastery!';
      } else if (wrongCount === 0) {
        this.statusMsg = `✅ ${correctCount} right so far — ${unplacedCount} left to place.`;
        this.feedbackMsg = 'Keep dragging the remaining labels into place.';
      } else {
        this.statusMsg = `🔎 ${correctCount} right, ${wrongCount} highlighted in red to fix.`;
        this.feedbackMsg = 'Drag any red label to a different target zone.';
      }
      this._renderAll();
      this._syncVars();
      return { allCorrect, correctCount, wrongCount, unplacedCount };
    }

    hint() {
      // Choose selected unplaced/wrong item, or first unplaced/wrong item
      let targetItem = null;
      if (this.selectedItemId) {
        const cand = this.itemById.get(this.selectedItemId);
        if (cand) {
          const curZ = cand.placedZoneId ? this.zoneById.get(cand.placedZoneId) : null;
          if (!curZ || !this._matchesAccept(cand, curZ)) targetItem = cand;
        }
      }
      if (!targetItem) {
        for (let i = 0; i < this.items.length; i++) {
          const it = this.items[i];
          const curZ = it.placedZoneId ? this.zoneById.get(it.placedZoneId) : null;
          if (!curZ || !this._matchesAccept(it, curZ)) {
            targetItem = it;
            break;
          }
        }
      }
      if (!targetItem) return { changed: false, complete: true };

      // Find an accepting zone (prefer empty or holding a wrong item)
      let targetZone = null;
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (!this._matchesAccept(targetItem, z)) continue;
        const occ = this.zoneOccupancy.get(z.id) || [];
        if (occ.length < z.capacity) {
          targetZone = z;
          break;
        }
        // Check if zone holds a misplaced item we can evict
        const hasWrong = occ.some(oid => {
          const oi = this.itemById.get(oid);
          return oi && !this._matchesAccept(oi, z);
        });
        if (hasWrong) {
          targetZone = z;
          break;
        }
      }
      if (!targetZone) return { changed: false, complete: false };

      this._detachFromZone(targetItem);
      const occ = this.zoneOccupancy.get(targetZone.id) || [];
      if (occ.length >= targetZone.capacity) {
        const wrongIdx = occ.findIndex(oid => {
          const oi = this.itemById.get(oid);
          return oi && !this._matchesAccept(oi, targetZone);
        });
        const evictIdx = wrongIdx >= 0 ? wrongIdx : 0;
        const evictedId = occ.splice(evictIdx, 1)[0];
        const evicted = evictedId ? this.itemById.get(evictedId) : null;
        if (evicted) {
          evicted.placedZoneId = '';
          evicted.curX = evicted.homeX;
          evicted.curY = evicted.homeY;
          evicted.status = 0;
        }
      }

      occ.push(targetItem.id);
      targetItem.placedZoneId = targetZone.id;
      targetItem.status = 3;
      this.hintsUsed++;
      this.selectedItemId = '';
      this._layoutZoneItems(targetZone.id);
      this._liftItemDom(targetItem.id);

      const stats = this._computeStats();
      this.statusMsg = stats.complete
        ? `🎉 All ${stats.total}/${stats.total} matched! (${this.hintsUsed} hint${this.hintsUsed === 1 ? '' : 's'} used)`
        : `💡 Placed "${targetItem.label}" in "${targetZone.label || targetZone.id}".`;
      this.feedbackMsg = targetItem.hint || '';
      this._renderAll();
      this._syncVars();
      return { changed: true, complete: stats.complete, itemLabel: targetItem.label, zoneLabel: targetZone.label };
    }

    reveal() {
      // Clear all zones first
      for (const occ of this.zoneOccupancy.values()) occ.length = 0;
      for (let i = 0; i < this.items.length; i++) {
        this.items[i].placedZoneId = '';
      }

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        let targetZone = null;
        for (let j = 0; j < this.zones.length; j++) {
          const z = this.zones[j];
          const occ = this.zoneOccupancy.get(z.id) || [];
          if (this._matchesAccept(it, z) && occ.length < z.capacity) {
            targetZone = z;
            break;
          }
        }
        if (targetZone) {
          this.zoneOccupancy.get(targetZone.id).push(it.id);
          it.placedZoneId = targetZone.id;
          it.status = 1;
          this._layoutZoneItems(targetZone.id);
        }
      }
      this.selectedItemId = '';
      this.statusMsg = '📖 Solution revealed — study each match, then press Reset to try yourself!';
      this.feedbackMsg = '';
      this._renderAll();
      this._syncVars();
      return true;
    }

    selectNextItem(delta) {
      if (this.items.length === 0) return false;
      const step = delta < 0 ? -1 : 1;
      const curIdx = this.selectedItemId ? this.items.findIndex(it => it.id === this.selectedItemId) : -1;
      const nextIdx = curIdx < 0
        ? (step > 0 ? 0 : this.items.length - 1)
        : (curIdx + step + this.items.length) % this.items.length;
      const it = this.items[nextIdx];
      this.selectedItemId = it.id;
      this.statusMsg = `Selected "${it.label}" — press Arrow keys to choose a zone, Enter to place.`;
      this.feedbackMsg = it.hint || '';
      this._renderAll();
      this._syncVars();
      return true;
    }

    selectNextZone(delta) {
      if (this.zones.length === 0) return false;
      const step = delta < 0 ? -1 : 1;
      this.focusedZoneIdx = (this.focusedZoneIdx + step + this.zones.length) % this.zones.length;
      const z = this.zones[this.focusedZoneIdx];
      this.statusMsg = `Target zone ${this.focusedZoneIdx + 1}/${this.zones.length}: "${z.label || z.id}" — press Enter to drop.`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    placeSelectedInFocusedZone() {
      if (!this.selectedItemId) {
        return this.selectNextItem(1);
      }
      const z = this.zones[this.focusedZoneIdx];
      if (!z) return { placed: false };
      return this.placeItemInZone(this.selectedItemId, z.id);
    }

    reset() {
      for (const occ of this.zoneOccupancy.values()) occ.length = 0;
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        it.placedZoneId = '';
        it.curX = it.homeX;
        it.curY = it.homeY;
        it.status = 0;
      }
      this.selectedItemId = '';
      this.draggingItemId = '';
      this.hoverZoneId = '';
      this.focusedZoneIdx = 0;
      this.hintsUsed = 0;
      this.attempts = 0;
      this.statusMsg = 'Drag a label onto a target — or tap a label, then tap a target.';
      this.feedbackMsg = '';
      this._renderAll();
      this._syncVars();
    }

    destroy() {
      if (this.zonesContainer) {
        while (this.zonesContainer.firstChild) this.zonesContainer.removeChild(this.zonesContainer.firstChild);
      }
      if (this.trayContainer && this.trayContainer !== this.zonesContainer) {
        while (this.trayContainer.firstChild) this.trayContainer.removeChild(this.trayContainer.firstChild);
      }
      this.zoneDom.clear();
      this.itemDom.clear();
      this.zonesContainer = null;
      this.trayContainer = null;
    }
  }

  // ===========================================================================
  // 7. Declarative Spring-Terminal Electronic Circuit Lab (:circuit-lab)
  // ===========================================================================
  const CIRCUIT_WIRE_PALETTE = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#14b8a6', '#eab308'];

  class ASTCircuitLab {
    constructor(config, engine, stageSvg) {
      this.config = config || {};
      this.engine = engine;
      this.stageSvg = stageSvg;
      this.id = String(config.id || 'circuit_lab_1');
      this.prefix = String(config.prefix || 'cl');
      this.terminals = Array.isArray(config.terminals) ? config.terminals.slice() : [];
      this.termById = new Map();
      for (let i = 0; i < this.terminals.length; i++) {
        this.termById.set(String(this.terminals[i].id), this.terminals[i]);
      }
      this.views = Array.isArray(config.views) ? config.views.slice() : [{ id: 'full', label: 'Full Board', x: 0, y: 0, w: 800, h: 480 }];
      this.viewById = new Map();
      for (let i = 0; i < this.views.length; i++) {
        this.viewById.set(String(this.views[i].id), this.views[i]);
      }
      this.stations = Array.isArray(config.stations) ? config.stations.slice() : [];
      this.ics = Array.isArray(config.ics) ? config.ics.slice() : [];
      this.icById = new Map();
      for (let i = 0; i < this.ics.length; i++) {
        this.icById.set(String(this.ics[i].id), this.ics[i]);
      }
      this.activeIcId = this.ics[0] ? String(this.ics[0].id) : 'ne555';
      this.projects = Array.isArray(config.projects) ? config.projects.slice() : [];

      this.wires = [];
      this.wireSet = new Set();
      this.selectedTermId = '';
      this.projectIdx = 0;
      this.activeViewId = this.views[0] ? this.views[0].id : 'full';
      this.statusMsg = 'Tap any numbered brass spring, then tap another spring to clip a jumper wire!';

      const fullView = this.views[0] || { id: 'full', x: 0, y: 0, w: 800, h: 480 };
      this._fullW = fullView.w || 800;
      this._fullH = fullView.h || 480;
      this._vbCur = [fullView.x || 0, fullView.y || 0, this._fullW, this._fullH];
      this._vbTarget = [fullView.x || 0, fullView.y || 0, this._fullW, this._fullH];
      this._vbAnimId = 0;

      this._elapsed = 0;
      this._matchedWires = 0;
      this._requiredWires = 0;
      this._circuitReady = 0;
      this._freeformActive = 0;
      this._freeformWaveKind = 'dc';
      this._freeformSummary = '';
      this._freeformNetOf = new Int16Array(64);
      this._freeformNetOf.fill(-1);
      this._freeformNetCount = 0;
      this._freeformWiredMask = new Uint8Array(64);
      this._ffV = new Float32Array(64);
      this._ffNum = new Float32Array(64);
      this._ffDen = new Float32Array(64);
      this._ffFixed = new Uint8Array(64);
      this._ffFixedVal = new Float32Array(64);
      this._vCap = 0; // Real transient voltage across 100µF capacitor (Springs 17+ / 18−) in Volts
      this._termV = new Float32Array(64); // Solved real voltage (Volts) at every brass spring 1..36
      this._termI = new Float32Array(64); // Component current injected into each spring (mA-scaled)
      this._wireI = new Float32Array(64); // KCL-solved signed current along each jumper wire (a -> b)
      this._wirePhase = new Float32Array(64); // Per-wire animated dash phase
      this._springBounce = new Float32Array(64); // Tactile spring deflection state
      this._springVel = new Float32Array(64);
      this._wireTreeParent = new Int16Array(64);
      this._wireTreeEdge = new Int16Array(64);
      this._wireTreeOrder = new Int16Array(64);
      this._wireTreeVisited = new Uint8Array(64);
      this._wireSubtreeI = new Float32Array(64);
      this._wirePhi = new Float32Array(64); // Micro-potential for exact parallel wire-mesh KCL
      this._wireDeg = new Int16Array(64);
      this._wireA = new Int16Array(64);
      this._wireB = new Int16Array(64);
      this._rcLatchOn = 0; // Real RC relaxation oscillator latch state (Project #5 / freeform RC)
      this._lastIc = 0; // Real solved NPN collector-emitter current
      this._scopeRing = new Float32Array(64); // Real live rolling CRT oscilloscope trace (Volts)
      this._scopeRingB = new Float32Array(64); // Channel B live trace (Cap / Ref / Logic B)
      this._scopeHead = 0;
      this._scopeSampleAccum = 0;
      this._hoverTermId = '';
      this._hoverNetId = -1;
      this._hoverInfo = '';
      this._probeVolts = 0;
      this._probeGroup = null;
      this._probeBg = null;
      this._probeText = null;
      this._lastProbeText = '';
      this._lastProbeX = -999;
      this._lastProbeY = -999;
      this._ffRecipeIdx = 0;
      this._ffRecipePage = 0;
      this._isShort = 0;
      this._acStage = 0;
      this._signal = 0;
      this._scopeVal = 0;
      this._freqHz = 0;
      this._tuned = 0;
      this._stationName = 'Band Static';
      this._ledRed = 0;
      this._ledGreen = 0;

      // Silicon IC state backed by reusable ASTChipBus (flat Float32Array(8) pin registers)
      this._cap555 = 0.34;
      this._out555 = 1;
      this._counterStep = 0;
      this._counterAccum = 0;
      this._prevMorseDown = false;
      this._prevClkHi = false;
      this._icPinLevels = new Float32Array(8);
      const _ChipBusCtor = global.ASTChipBus || (typeof window !== 'undefined' ? window.ASTChipBus : null);
      this.chipBus = _ChipBusCtor ? new _ChipBusCtor(null) : null;
      if (this.chipBus) {
        this.chipBus.addChip('ne555', 'ne555', { initialCap: 0.34, initialOut: 1 });
        this.chipBus.addChip('74hc00', '74hc00');
        this.chipBus.addChip('74hc86', '74hc86');
        this.chipBus.addChip('cd4017', 'cd4017', { stages: 4 });
        this.chipBus.addChip('lm741', 'lm741', { invert: false });
        this.chipBus.addChip('lm386', 'lm386', { gain: 1.0 });
      }

      this._audioCtx = null;
      this._osc = null;
      this._oscGain = null;
      this._noiseNode = null;
      this._noiseGain = null;
      this._masterGain = null;

      this.terminalsRoot = null;
      this.wiresRoot = null;
      this.icSocketRoot = null;
      this.checklistRoot = null;
      this._icPinDots = [];
      this._wireFlowEls = [];
      this._wireFlowPhase = 0;
      this._wireFlowLastStyle = '';
      this._meterSignal = 0;
      this._meterVel = 0;
      this._icSeatAnim = 1;
      this._dragWireFrom = '';
      this._dragWireHover = '';
      this._dragPreviewGroup = null;
      this._dragPreviewShadow = null;
      this._dragPreviewPath = null;
      this._dragPreviewHi = null;
      this._dragPreviewSnap = null;
      this.termDom = new Map();

      this._buildDom();
      this._evaluateTopology();
      this._syncVars();
    }

    _wireKey(a, b) {
      const sa = String(a);
      const sb = String(b);
      const na = Number(sa);
      const nb = Number(sb);
      if (Number.isFinite(na) && Number.isFinite(nb)) {
        return na < nb ? `${sa}-${sb}` : `${sb}-${sa}`;
      }
      return sa < sb ? `${sa}-${sb}` : `${sb}-${sa}`;
    }

    _buildDom() {
      if (!this.stageSvg || typeof document === 'undefined') return;
      this.terminalsRoot = _queryStageEl(this.stageSvg, this.config.terminalsTarget || '#cl-terminals-root');
      this.wiresRoot = _queryStageEl(this.stageSvg, this.config.wiresTarget || '#cl-wires-root');
      if (this.terminalsRoot) {
        while (this.terminalsRoot.firstChild) this.terminalsRoot.removeChild(this.terminalsRoot.firstChild);
      }
      if (this.wiresRoot) {
        while (this.wiresRoot.firstChild) this.wiresRoot.removeChild(this.wiresRoot.firstChild);
        if (this.stageSvg && this.stageSvg.querySelector && this.stageSvg.querySelector('#cl-wire-shadow')) {
          this.wiresRoot.setAttribute('filter', 'url(#cl-wire-shadow)');
        }
      }

      if (this.terminalsRoot) {
        for (let i = 0; i < this.terminals.length; i++) {
          const t = this.terminals[i];
          const g = document.createElementNS(SVG_NS, 'g');
          g.setAttribute('class', 'cl-terminal');
          g.setAttribute('data-cl-id', this.id);
          g.setAttribute('data-term-id', String(t.id));
          g.setAttribute('role', 'button');
          g.setAttribute('tabindex', '0');
          g.setAttribute('aria-label', `Spring terminal ${t.id}: ${t.label}`);
          g.setAttribute('transform', `translate(${t.x} ${t.y})`);
          if (g.style) g.style.cursor = 'pointer';

          const hit = document.createElementNS(SVG_NS, 'circle');
          hit.setAttribute('cx', '0');
          hit.setAttribute('cy', '0');
          hit.setAttribute('r', '13');
          hit.setAttribute('fill', 'transparent');
          g.appendChild(hit);

          const halo = document.createElementNS(SVG_NS, 'circle');
          halo.setAttribute('cx', '0');
          halo.setAttribute('cy', '0');
          halo.setAttribute('r', '11');
          halo.setAttribute('fill', 'none');
          halo.setAttribute('stroke', '#facc15');
          halo.setAttribute('stroke-width', '2.2');
          halo.setAttribute('opacity', '0');
          g.appendChild(halo);

          const springGroup = document.createElementNS(SVG_NS, 'g');
          springGroup.setAttribute('class', 'cl-spring-coil');

          const outer = document.createElementNS(SVG_NS, 'circle');
          outer.setAttribute('cx', '0');
          outer.setAttribute('cy', '0');
          outer.setAttribute('r', '7.2');
          outer.setAttribute('fill', '#1e293b');
          outer.setAttribute('stroke', '#f59e0b');
          outer.setAttribute('stroke-width', '2');
          springGroup.appendChild(outer);

          const coil = document.createElementNS(SVG_NS, 'circle');
          coil.setAttribute('cx', '0');
          coil.setAttribute('cy', '0');
          coil.setAttribute('r', '4.2');
          coil.setAttribute('fill', '#fef3c7');
          coil.setAttribute('stroke', '#b45309');
          coil.setAttribute('stroke-width', '1.4');
          springGroup.appendChild(coil);

          const badge = document.createElementNS(SVG_NS, 'text');
          badge.setAttribute('x', '0');
          badge.setAttribute('y', '2.8');
          badge.setAttribute('text-anchor', 'middle');
          badge.setAttribute('font-family', 'monospace');
          badge.setAttribute('font-size', '7.2');
          badge.setAttribute('font-weight', '900');
          badge.setAttribute('fill', '#0f172a');
          badge.setAttribute('pointer-events', 'none');
          badge.textContent = String(t.id);
          springGroup.appendChild(badge);

          g.appendChild(springGroup);
          this.terminalsRoot.appendChild(g);
          this.termDom.set(String(t.id), { g, halo, outer, springGroup });
        }
      }
      this.icSocketRoot = _queryStageEl(this.stageSvg, this.config.icSocketTarget || '#cl-ic-socket-root');
      this.checklistRoot = _queryStageEl(this.stageSvg, this.config.checklistTarget || '#cl-checklist-root');
      this._renderIcChip();
      this._renderWires();
    }

    _renderIcChip() {
      this._icPinDots = [];
      if (!this.icSocketRoot || typeof document === 'undefined') return;
      while (this.icSocketRoot.firstChild) this.icSocketRoot.removeChild(this.icSocketRoot.firstChild);
      if (this.stageSvg && this.stageSvg.querySelector && this.stageSvg.querySelector('#cl-ic-shadow')) {
        this.icSocketRoot.setAttribute('filter', 'url(#cl-ic-shadow)');
      }
      const ic = this.icById.get(this.activeIcId) || this.ics[0] || {
        id: 'ne555', name: 'NE555', subtitle: 'TIMER',
        pinout: ['GND', 'TRG', 'OUT', 'RST', 'CTL', 'THR', 'DIS', 'VCC']
      };
      const pins = Array.isArray(ic.pinout) && ic.pinout.length >= 8
        ? ic.pinout
        : ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'];

      // 8-pin DIP socket spans x=470..572, y=322..402 (matching springs 29-32 on left & 36-33 on right)
      const leftYs = [332, 352, 372, 392];
      // Silver DIP legs connecting to brass springs
      for (let i = 0; i < 4; i++) {
        const y = leftYs[i];
        const legL = document.createElementNS(SVG_NS, 'rect');
        legL.setAttribute('x', '464'); legL.setAttribute('y', String(y - 2.5));
        legL.setAttribute('width', '14'); legL.setAttribute('height', '5');
        legL.setAttribute('rx', '1'); legL.setAttribute('fill', '#cbd5e1');
        legL.setAttribute('stroke', '#475569'); legL.setAttribute('stroke-width', '0.7');
        this.icSocketRoot.appendChild(legL);

        const legR = document.createElementNS(SVG_NS, 'rect');
        legR.setAttribute('x', '564'); legR.setAttribute('y', String(y - 2.5));
        legR.setAttribute('width', '14'); legR.setAttribute('height', '5');
        legR.setAttribute('rx', '1'); legR.setAttribute('fill', '#cbd5e1');
        legR.setAttribute('stroke', '#475569'); legR.setAttribute('stroke-width', '0.7');
        this.icSocketRoot.appendChild(legR);
      }

      // Black Epoxy DIP IC Body
      const body = document.createElementNS(SVG_NS, 'rect');
      body.setAttribute('x', '476'); body.setAttribute('y', '322');
      body.setAttribute('width', '90'); body.setAttribute('height', '80');
      body.setAttribute('rx', '4'); body.setAttribute('fill', '#111827');
      body.setAttribute('stroke', '#64748b'); body.setAttribute('stroke-width', '1.4');
      this.icSocketRoot.appendChild(body);

      // Pin-1 Orientation Notch + Dot
      const notch = document.createElementNS(SVG_NS, 'path');
      notch.setAttribute('d', 'M 513 322 A 8 8 0 0 0 529 322 Z');
      notch.setAttribute('fill', '#334155');
      this.icSocketRoot.appendChild(notch);

      const dot1 = document.createElementNS(SVG_NS, 'circle');
      dot1.setAttribute('cx', '483'); dot1.setAttribute('cy', '326.5');
      dot1.setAttribute('r', '1.8'); dot1.setAttribute('fill', '#94a3b8');
      this.icSocketRoot.appendChild(dot1);

      // Laser-etched IC Part Name & Subtitle (positioned in the clear vertical gaps between pin rows)
      const title = document.createElementNS(SVG_NS, 'text');
      title.setAttribute('x', '521'); title.setAttribute('y', '364.5');
      title.setAttribute('text-anchor', 'middle');
      title.setAttribute('font-family', 'monospace');
      title.setAttribute('font-size', '8.5'); title.setAttribute('font-weight', '900');
      title.setAttribute('fill', '#f8fafc');
      title.textContent = ic.name;
      this.icSocketRoot.appendChild(title);

      const sub = document.createElementNS(SVG_NS, 'text');
      sub.setAttribute('x', '521'); sub.setAttribute('y', '384');
      sub.setAttribute('text-anchor', 'middle');
      sub.setAttribute('font-family', 'monospace');
      sub.setAttribute('font-size', '5.8'); sub.setAttribute('font-weight', '700');
      sub.setAttribute('fill', '#38bdf8');
      sub.textContent = ic.subtitle || 'DIP-8';
      this.icSocketRoot.appendChild(sub);

      // Pinout Labels + 8 Live Pin-State LEDs (counter-clockwise: 1-4 left top->down, 5-8 right bottom->top)
      this._icPinDots = new Array(8);
      for (let p = 0; p < 8; p++) {
        const isLeft = p < 4;
        const row = isLeft ? p : (7 - p);
        const y = leftYs[row];

        const lbl = document.createElementNS(SVG_NS, 'text');
        lbl.setAttribute('x', isLeft ? '485' : '557');
        lbl.setAttribute('y', String(y + 2.1));
        lbl.setAttribute('text-anchor', isLeft ? 'start' : 'end');
        lbl.setAttribute('font-family', 'monospace');
        lbl.setAttribute('font-size', '5.8');
        lbl.setAttribute('font-weight', '700');
        lbl.setAttribute('fill', '#cbd5e1');
        lbl.textContent = `${p + 1}:${pins[p]}`;
        this.icSocketRoot.appendChild(lbl);

        const led = document.createElementNS(SVG_NS, 'circle');
        led.setAttribute('cx', isLeft ? '480' : '562');
        led.setAttribute('cy', String(y));
        led.setAttribute('r', '2.2');
        led.setAttribute('fill', '#334155');
        this.icSocketRoot.appendChild(led);
        this._icPinDots[p] = led;
      }
    }

    _updateIcPinDots() {
      if (!this._icPinDots || this._icPinDots.length < 8) return;
      for (let p = 0; p < 8; p++) {
        const dot = this._icPinDots[p];
        if (!dot || typeof dot.setAttribute !== 'function') continue;
        const lv = this._icPinLevels[p];
        if (lv >= 0.7) dot.setAttribute('fill', '#22c55e');
        else if (lv >= 0.28) dot.setAttribute('fill', '#f59e0b');
        else dot.setAttribute('fill', '#334155');
      }
    }

    selectIc(icId) {
      const id = String(icId || '').trim();
      if (!this.icById.has(id)) return false;
      this._unlockAudio();
      this.activeIcId = id;
      const ic = this.icById.get(id);
      this._cap555 = 0.34;
      this._out555 = 1;
      this._counterStep = 0;
      this._icSeatAnim = 0;
      this._renderIcChip();
      this._applyIcSeatTransform();
      this.statusMsg = `Swapped IC Socket → ${ic.name} (${ic.subtitle || 'DIP-8'}): ${ic.desc || ''}`;
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    _applyIcSeatTransform() {
      if (!this.icSocketRoot || typeof this.icSocketRoot.setAttribute !== 'function') return;
      if (this._icSeatAnim >= 0.995) {
        if (this.icSocketRoot.getAttribute && this.icSocketRoot.getAttribute('transform')) {
          this.icSocketRoot.removeAttribute('transform');
        }
        this.icSocketRoot.setAttribute('opacity', '1');
        return;
      }
      const u = 1 - Math.pow(1 - Math.max(0, this._icSeatAnim), 3);
      const liftY = -(1 - u) * 9.5;
      const op = 0.45 + 0.55 * u;
      this.icSocketRoot.setAttribute('transform', `translate(0 ${liftY.toFixed(2)})`);
      this.icSocketRoot.setAttribute('opacity', op.toFixed(2));
    }

    _renderTerminals() {
      const proj = this.projects[this.projectIdx] || null;
      const neededTerms = new Set();
      if (proj && Array.isArray(proj.wires)) {
        for (let i = 0; i < proj.wires.length; i++) {
          const [a, b] = proj.wires[i];
          if (!this.wireSet.has(this._wireKey(a, b))) {
            neededTerms.add(String(a));
            neededTerms.add(String(b));
          }
        }
      }
      for (const [tid, dom] of this.termDom.entries()) {
        const tNum = parseInt(tid, 10);
        const isSel = this.selectedTermId === tid || this._dragWireFrom === tid;
        const isDragHover = this._dragWireHover === tid;
        const isProbeHover = this._hoverTermId === tid;
        const isSameHoverNet = !isProbeHover && this._hoverNetId >= 0 && tNum >= 1 && tNum < 64 &&
          this._freeformWiredMask[tNum] && this._freeformNetOf[tNum] === this._hoverNetId;
        const isNeeded = neededTerms.has(tid);
        const showRing = isDragHover || isSel || isProbeHover || isSameHoverNet || isNeeded;
        const ringColor = isDragHover ? '#4ade80'
          : (isSel ? '#facc15'
            : (isProbeHover ? '#fef08a'
              : (isSameHoverNet ? '#22d3ee' : '#38bdf8')));
        dom.halo.setAttribute('opacity', (isDragHover || isSel || isProbeHover) ? '1' : (isSameHoverNet ? '0.85' : (isNeeded ? '0.45' : '0')));
        dom.halo.setAttribute('stroke', ringColor);
        dom.halo.setAttribute('stroke-dasharray', (isDragHover || isSel || isProbeHover || isSameHoverNet) ? 'none' : '3 2');
        dom.outer.setAttribute('stroke', isDragHover ? '#4ade80' : (isSel ? '#facc15' : (isSameHoverNet ? '#22d3ee' : '#f59e0b')));
      }
    }

    _kickSpring(termId, impulse = 1.0) {
      const n = parseInt(String(termId || ''), 10);
      if (n >= 1 && n < 64) {
        this._springBounce[n] = Math.max(-1, Math.min(1, this._springBounce[n] - 0.24 * impulse));
        this._springVel[n] += 5.5 * impulse;
      }
    }

    _updateSpringPhysics(dt) {
      if (!this.termDom || this.termDom.size === 0) return;
      const safeDt = Math.min(0.04, Math.max(0.004, Number.isFinite(dt) ? dt : 0.016));
      for (let i = 1; i < 40; i++) {
        const b = this._springBounce[i];
        const v = this._springVel[i];
        if (Math.abs(b) < 0.002 && Math.abs(v) < 0.002) continue;
        const acc = -b * 340 - v * 18;
        const nv = v + acc * safeDt;
        const nb = b + nv * safeDt;
        const dom = this.termDom.get(String(i));
        if (Math.abs(nb) < 0.002 && Math.abs(nv) < 0.002) {
          this._springBounce[i] = 0;
          this._springVel[i] = 0;
          if (dom && dom.springGroup) dom.springGroup.removeAttribute('transform');
        } else {
          this._springBounce[i] = nb;
          this._springVel[i] = nv;
          if (dom && dom.springGroup) {
            const sx = (1 + nb * 0.24).toFixed(3);
            const sy = (1 - nb * 0.22).toFixed(3);
            const ty = (nb * 2.2).toFixed(2);
            dom.springGroup.setAttribute('transform', `translate(0 ${ty}) scale(${sx} ${sy})`);
          }
        }
      }
    }

    _ensureProbeOverlay() {
      if (!this.wiresRoot || typeof document === 'undefined') return;
      if (!this._probeGroup) {
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'cl-probe-pill');
        g.setAttribute('pointer-events', 'none');
        g.setAttribute('display', 'none');

        const bg = document.createElementNS(SVG_NS, 'rect');
        bg.setAttribute('rx', '4');
        bg.setAttribute('height', '18');
        bg.setAttribute('fill', '#020617');
        bg.setAttribute('fill-opacity', '0.94');
        bg.setAttribute('stroke', '#38bdf8');
        bg.setAttribute('stroke-width', '1.1');

        const txt = document.createElementNS(SVG_NS, 'text');
        txt.setAttribute('y', '12.2');
        txt.setAttribute('font-family', 'monospace');
        txt.setAttribute('font-size', '8.2');
        txt.setAttribute('font-weight', '800');
        txt.setAttribute('fill', '#fef08a');

        g.appendChild(bg);
        g.appendChild(txt);
        this._probeGroup = g;
        this._probeBg = bg;
        this._probeText = txt;
      }
      this.wiresRoot.appendChild(this._probeGroup);
    }

    _updateHoverProbe(powerOn, acMode) {
      const hoverRaw = this.engine && this.engine.vars
        ? String(this.engine.vars[`${this.prefix}HoverTerm`] || '').trim()
        : '';
      const activeHover = this._dragWireHover || hoverRaw;
      const hoverChanged = activeHover !== this._hoverTermId;
      if (hoverChanged) {
        this._hoverTermId = activeHover;
        const tNum = parseInt(activeHover, 10);
        this._hoverNetId = (tNum >= 1 && tNum < 64 && this._freeformWiredMask[tNum])
          ? this._freeformNetOf[tNum]
          : -1;
        this._renderTerminals();
      }
      if (!activeHover || !this.termById.has(activeHover)) {
        this._hoverInfo = '';
        if (this._probeGroup && this._lastProbeText !== '') {
          this._probeGroup.setAttribute('display', 'none');
          this._lastProbeText = '';
        }
        return;
      }
      const term = this.termById.get(activeHover);
      const tNum = parseInt(activeHover, 10);
      const wired = tNum >= 1 && tNum < 64 && this._freeformWiredMask[tNum] === 1;
      const vNow = (tNum >= 1 && tNum < 64) ? this._termV[tNum] : 0;
      const vLabel = this._isShort
        ? 'SHORT!'
        : (!powerOn && !wired
          ? 'OPEN'
          : (!wired
            ? 'OPEN'
            : `${vNow >= 0 ? '+' : ''}${vNow.toFixed(1)}V${acMode ? '~' : ''}`));
      const text = `#${activeHover} ${term.label} • ${vLabel}`;
      this._hoverInfo = text;
      this._probeVolts = wired ? Number(vNow.toFixed(2)) : 0;

      if (this._probeGroup && this._probeBg && this._probeText) {
        const w = Math.max(108, Math.min(220, text.length * 5.2 + 14));
        const px = Math.max(16, Math.min(784 - w, term.x - w * 0.5));
        const py = term.y < 88 ? term.y + 14 : term.y - 29;
        if (text !== this._lastProbeText) {
          this._probeText.textContent = text;
          this._probeBg.setAttribute('width', String(w.toFixed(0)));
          this._probeBg.setAttribute('stroke', this._isShort ? '#ef4444' : (Math.abs(vNow) > 0.4 ? '#4ade80' : '#38bdf8'));
          this._probeText.setAttribute('x', '7');
          this._probeGroup.setAttribute('display', '');
          this._lastProbeText = text;
        }
        if (Math.abs(px - this._lastProbeX) > 0.5 || Math.abs(py - this._lastProbeY) > 0.5) {
          this._probeGroup.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`);
          this._lastProbeX = px;
          this._lastProbeY = py;
        }
      }
    }

    _renderWires() {
      this._wireFlowEls = [];
      this._wireFlowLastStyle = '';
      if (!this.wiresRoot || typeof document === 'undefined') return;
      while (this.wiresRoot.firstChild) this.wiresRoot.removeChild(this.wiresRoot.firstChild);

      for (let i = 0; i < this.wires.length; i++) {
        const w = this.wires[i];
        const ta = this.termById.get(String(w.a));
        const tb = this.termById.get(String(w.b));
        if (!ta || !tb) continue;

        const mx = (ta.x + tb.x) * 0.5;
        const my = (ta.y + tb.y) * 0.5;
        const dx = tb.x - ta.x;
        const dy = tb.y - ta.y;
        const dist = Math.hypot(dx, dy) || 1;
        const lift = Math.min(48, Math.max(14, dist * 0.16)) * (i % 2 === 0 ? -1 : 1);
        const cx = mx - (dy / dist) * lift * 0.45;
        const cy = my + (dx / dist) * lift * 0.45 - Math.abs(lift) * 0.35;
        const d = `M ${ta.x} ${ta.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tb.x} ${tb.y}`;

        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'cl-wire');
        g.setAttribute('data-cl-id', this.id);
        g.setAttribute('data-wire-key', w.key);
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `Jumper wire ${w.a} to ${w.b}. Click to unclip.`);
        if (g.style) g.style.cursor = 'pointer';

        const hit = document.createElementNS(SVG_NS, 'path');
        hit.setAttribute('d', d);
        hit.setAttribute('fill', 'none');
        hit.setAttribute('stroke', 'transparent');
        hit.setAttribute('stroke-width', '12');
        g.appendChild(hit);

        const sh = document.createElementNS(SVG_NS, 'path');
        sh.setAttribute('d', d);
        sh.setAttribute('fill', 'none');
        sh.setAttribute('stroke', '#020617');
        sh.setAttribute('stroke-width', '5');
        sh.setAttribute('stroke-linecap', 'round');
        sh.setAttribute('opacity', '0.45');
        sh.setAttribute('transform', 'translate(0 2)');
        g.appendChild(sh);

        const line = document.createElementNS(SVG_NS, 'path');
        line.setAttribute('d', d);
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', w.color);
        line.setAttribute('stroke-width', '3.4');
        line.setAttribute('stroke-linecap', 'round');
        g.appendChild(line);

        const hi = document.createElementNS(SVG_NS, 'path');
        hi.setAttribute('d', d);
        hi.setAttribute('fill', 'none');
        hi.setAttribute('stroke', '#ffffff');
        hi.setAttribute('stroke-width', '1');
        hi.setAttribute('stroke-linecap', 'round');
        hi.setAttribute('opacity', '0.4');
        g.appendChild(hi);

        // Retained live AC/DC electron-flow overlay path (zero per-frame DOM allocations)
        const flow = document.createElementNS(SVG_NS, 'path');
        flow.setAttribute('class', 'cl-wire-flow');
        flow.setAttribute('d', d);
        flow.setAttribute('fill', 'none');
        flow.setAttribute('stroke', '#38bdf8');
        flow.setAttribute('stroke-width', '2.1');
        flow.setAttribute('stroke-linecap', 'round');
        flow.setAttribute('stroke-dasharray', '3.5 10.5');
        flow.setAttribute('pointer-events', 'none');
        flow.setAttribute('opacity', '0');
        g.appendChild(flow);
        this._wireFlowEls.push(flow);

        const pinA = document.createElementNS(SVG_NS, 'circle');
        pinA.setAttribute('cx', String(ta.x));
        pinA.setAttribute('cy', String(ta.y));
        pinA.setAttribute('r', '2.8');
        pinA.setAttribute('fill', '#e2e8f0');
        pinA.setAttribute('stroke', '#334155');
        pinA.setAttribute('stroke-width', '0.8');
        g.appendChild(pinA);

        const pinB = document.createElementNS(SVG_NS, 'circle');
        pinB.setAttribute('cx', String(tb.x));
        pinB.setAttribute('cy', String(tb.y));
        pinB.setAttribute('r', '2.8');
        pinB.setAttribute('fill', '#e2e8f0');
        pinB.setAttribute('stroke', '#334155');
        pinB.setAttribute('stroke-width', '0.8');
        g.appendChild(pinB);

        this.wiresRoot.appendChild(g);
      }

      // Re-attach retained rubber-band drag preview & live multimeter probe layers above wires
      this._ensureDragPreviewEls();
      this._ensureProbeOverlay();
      this._renderTerminals();
    }

    _ensureDragPreviewEls() {
      if (!this.wiresRoot || typeof document === 'undefined') return;
      if (!this._dragPreviewGroup) {
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'cl-wire-preview');
        g.setAttribute('pointer-events', 'none');
        g.setAttribute('display', 'none');

        const sh = document.createElementNS(SVG_NS, 'path');
        sh.setAttribute('fill', 'none');
        sh.setAttribute('stroke', '#020617');
        sh.setAttribute('stroke-width', '5');
        sh.setAttribute('stroke-linecap', 'round');
        sh.setAttribute('opacity', '0.4');
        sh.setAttribute('transform', 'translate(0 2.5)');

        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', '#facc15');
        p.setAttribute('stroke-width', '3.4');
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-dasharray', '6 4');

        const hi = document.createElementNS(SVG_NS, 'path');
        hi.setAttribute('fill', 'none');
        hi.setAttribute('stroke', '#ffffff');
        hi.setAttribute('stroke-width', '1');
        hi.setAttribute('stroke-linecap', 'round');
        hi.setAttribute('opacity', '0.55');

        const snap = document.createElementNS(SVG_NS, 'circle');
        snap.setAttribute('r', '10.5');
        snap.setAttribute('fill', 'none');
        snap.setAttribute('stroke', '#4ade80');
        snap.setAttribute('stroke-width', '2.2');
        snap.setAttribute('display', 'none');

        g.appendChild(sh);
        g.appendChild(p);
        g.appendChild(hi);
        g.appendChild(snap);
        this._dragPreviewGroup = g;
        this._dragPreviewShadow = sh;
        this._dragPreviewPath = p;
        this._dragPreviewHi = hi;
        this._dragPreviewSnap = snap;
      }
      this.wiresRoot.appendChild(this._dragPreviewGroup);
    }

    _findNearestTerminal(svgX, svgY, excludeId, maxRadius = 22) {
      let bestId = '';
      let bestDist2 = maxRadius * maxRadius;
      for (let i = 0; i < this.terminals.length; i++) {
        const t = this.terminals[i];
        const tid = String(t.id);
        if (tid === excludeId) continue;
        const dx = t.x - svgX;
        const dy = t.y - svgY;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDist2) {
          bestDist2 = d2;
          bestId = tid;
        }
      }
      return bestId;
    }

    beginWireDrag(termId, svgX, svgY) {
      const tid = String(termId || '');
      if (!this.termById.has(tid)) return false;
      this._unlockAudio();
      this._dragWireFrom = tid;
      this._dragWireHover = '';
      this._kickSpring(tid, 0.85);
      this._ensureDragPreviewEls();
      return true;
    }

    moveWireDrag(svgX, svgY) {
      if (!this._dragWireFrom || !Number.isFinite(svgX) || !Number.isFinite(svgY)) return false;
      const ta = this.termById.get(this._dragWireFrom);
      if (!ta) return false;

      const snapId = this._findNearestTerminal(svgX, svgY, this._dragWireFrom, 22);
      const snapChanged = snapId !== this._dragWireHover;
      this._dragWireHover = snapId;
      if (snapChanged && snapId) this._kickSpring(snapId, 0.55);
      const tb = snapId ? this.termById.get(snapId) : null;
      const ex = tb ? tb.x : svgX;
      const ey = tb ? tb.y : svgY;

      const mx = (ta.x + ex) * 0.5;
      const my = (ta.y + ey) * 0.5;
      const dx = ex - ta.x;
      const dy = ey - ta.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sag = Math.min(44, Math.max(12, dist * 0.16));
      const cx = mx - (dy / dist) * sag * 0.35;
      const cy = my + (dx / dist) * sag * 0.35 - sag * 0.28;
      const d = `M ${ta.x} ${ta.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

      if (this._dragPreviewGroup) {
        const previewColor = tb
          ? '#4ade80'
          : CIRCUIT_WIRE_PALETTE[this.wires.length % CIRCUIT_WIRE_PALETTE.length];
        this._dragPreviewGroup.setAttribute('display', '');
        this._dragPreviewShadow.setAttribute('d', d);
        this._dragPreviewPath.setAttribute('d', d);
        this._dragPreviewPath.setAttribute('stroke', previewColor);
        this._dragPreviewPath.setAttribute('stroke-dasharray', tb ? 'none' : '6 4');
        this._dragPreviewHi.setAttribute('d', d);
        if (tb) {
          this._dragPreviewSnap.setAttribute('display', '');
          this._dragPreviewSnap.setAttribute('cx', String(tb.x));
          this._dragPreviewSnap.setAttribute('cy', String(tb.y));
        } else {
          this._dragPreviewSnap.setAttribute('display', 'none');
        }
      }
      if (snapChanged) {
        this._renderTerminals();
      }
      return true;
    }

    endWireDrag(svgX, svgY) {
      const fromId = this._dragWireFrom;
      const snapId = this._dragWireHover || (Number.isFinite(svgX) && Number.isFinite(svgY)
        ? this._findNearestTerminal(svgX, svgY, fromId, 24)
        : '');
      this.cancelWireDrag();
      if (!fromId || !snapId || fromId === snapId) {
        return { acted: false, cancelled: true };
      }
      return this.toggleWirePair(fromId, snapId);
    }

    cancelWireDrag() {
      this._dragWireFrom = '';
      this._dragWireHover = '';
      if (this._dragPreviewGroup) {
        this._dragPreviewGroup.setAttribute('display', 'none');
      }
      if (this._dragPreviewSnap) {
        this._dragPreviewSnap.setAttribute('display', 'none');
      }
      this._renderTerminals();
    }

    _updateWireFlowAnimation(dt, powerOn, acMode, acFreq) {
      if (!this._wireFlowEls || this._wireFlowEls.length === 0) return;
      const isShort = this._isShort === 1;
      const count = Math.min(this._wireFlowEls.length, this.wires.length);

      if (isShort) {
        this._wireFlowPhase += dt * 48;
        const pulseOp = (0.45 + 0.55 * Math.abs(Math.sin(this._elapsed * 18))).toFixed(2);
        const offStr = (-(this._wireFlowPhase % 14)).toFixed(1);
        const dcNet = this._freeformNetOf[1];
        const acNet = this._freeformNetOf[3];
        const dcShort = dcNet >= 0 && dcNet === this._freeformNetOf[2];
        const acShort = acNet >= 0 && acNet === this._freeformNetOf[4];
        for (let i = 0; i < count; i++) {
          const el = this._wireFlowEls[i];
          const aNum = parseInt(this.wires[i].a, 10);
          const n = (aNum >= 1 && aNum < 64) ? this._freeformNetOf[aNum] : -1;
          const onShortLoop = (dcShort && n === dcNet) || (acShort && n === acNet);
          if (onShortLoop) {
            el.setAttribute('stroke', '#ef4444');
            el.setAttribute('opacity', pulseOp);
            el.setAttribute('stroke-dashoffset', offStr);
          } else {
            el.setAttribute('opacity', '0');
          }
        }
        return;
      }

      // True KCL per-wire current flow: dead/dangling wires stay still, active wires flow in real direction!
      for (let i = 0; i < count; i++) {
        const el = this._wireFlowEls[i];
        const cur = this._wireI[i] || 0;
        const mag = Math.abs(cur);
        if (mag < 0.04) {
          el.setAttribute('opacity', '0');
          continue;
        }
        const dir = cur >= 0 ? -1 : 1; // negative dashoffset moves dashes forward from spring A -> B
        const speed = Math.min(54, 10 + mag * 10.5);
        this._wirePhase[i] = (this._wirePhase[i] + dir * dt * speed) % 14;
        const color = acMode
          ? (cur >= 0 ? '#fde047' : '#38bdf8')
          : (this._tuned ? '#4ade80' : '#38bdf8');
        const op = Math.min(0.95, 0.34 + mag * 0.22).toFixed(2);
        el.setAttribute('stroke', color);
        el.setAttribute('opacity', op);
        el.setAttribute('stroke-dashoffset', this._wirePhase[i].toFixed(1));
      }
    }

    _buildNetUnionFind() {
      const parent = new Map();
      for (let i = 0; i < this.terminals.length; i++) {
        const tid = String(this.terminals[i].id);
        parent.set(tid, tid);
      }
      const find = (x) => {
        let cur = x;
        while (parent.has(cur) && parent.get(cur) !== cur) cur = parent.get(cur);
        return cur;
      };
      const union = (a, b) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) parent.set(ra, rb);
      };
      for (let i = 0; i < this.wires.length; i++) {
        union(String(this.wires[i].a), String(this.wires[i].b));
      }
      return { find, sameNet: (a, b) => find(String(a)) === find(String(b)) };
    }

    _rebuildFreeformNets(uf) {
      this._freeformNetOf.fill(-1);
      this._freeformWiredMask.fill(0);
      for (let i = 0; i < this.wires.length; i++) {
        const aNum = parseInt(this.wires[i].a, 10);
        const bNum = parseInt(this.wires[i].b, 10);
        if (aNum >= 1 && aNum < 64) this._freeformWiredMask[aNum] = 1;
        if (bNum >= 1 && bNum < 64) this._freeformWiredMask[bNum] = 1;
      }
      const rootToIdx = new Map();
      let nextIdx = 0;
      for (let i = 0; i < this.terminals.length; i++) {
        const tid = String(this.terminals[i].id);
        const tNum = parseInt(tid, 10);
        if (!(tNum >= 1 && tNum < 64)) continue;
        const root = uf.find(tid);
        let idx = rootToIdx.get(root);
        if (idx === undefined) {
          idx = nextIdx++;
          rootToIdx.set(root, idx);
        }
        this._freeformNetOf[tNum] = idx;
      }
      this._freeformNetCount = nextIdx;
    }

    _hasFreeformPath() {
      if (this.wires.length < 2 || this._isShort) return false;
      const m = this._freeformWiredMask;
      const netOf = this._freeformNetOf;
      const nCount = this._freeformNetCount;
      if (nCount <= 0) return false;

      const hasDcSupply = m[1] && m[2];
      const hasAcSupply = m[3] && m[4];
      const hasRfLoop = m[5] && m[6] && ((m[21] && m[22]) || (m[19] && m[20]));
      const hasChargedCap = m[17] && m[18] && Math.abs(this._vCap || 0) > 0.35;
      if (!hasDcSupply && !hasAcSupply && !hasRfLoop && !hasChargedCap) return false;

      // Static graph reachability across closable components (checks if + rail can reach - rail through >=1 component)
      const pairs = [
        [5, 6], [7, 8], [9, 11], [10, 11], [12, 9], [13, 14], [15, 16],
        [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28],
        // DIP-8 IC internal input/output bridges when powered
        [29, 31], [30, 31], [31, 32], [31, 33], [31, 34], [34, 32], [33, 32], [36, 31], [35, 34]
      ];
      const visited = new Uint8Array(nCount);
      const queue = new Int16Array(nCount);

      const canReach = (srcTerm, dstTerm) => {
        const sNet = netOf[srcTerm];
        const dNet = netOf[dstTerm];
        if (sNet < 0 || dNet < 0 || sNet === dNet) return false;
        visited.fill(0);
        let qh = 0, qt = 0;
        visited[sNet] = 1;
        queue[qt++] = sNet;
        while (qh < qt) {
          const cur = queue[qh++];
          if (cur === dNet) return true;
          for (let i = 0; i < pairs.length; i++) {
            const a = pairs[i][0], b = pairs[i][1];
            if (!m[a] || !m[b]) continue;
            const na = netOf[a], nb = netOf[b];
            if (na < 0 || nb < 0 || na === nb) continue;
            if (na === cur && !visited[nb]) { visited[nb] = 1; queue[qt++] = nb; }
            else if (nb === cur && !visited[na]) { visited[na] = 1; queue[qt++] = na; }
          }
        }
        return false;
      };

      const hasLoad = (m[25] && m[26]) || (m[21] && m[22]) || (m[19] && m[20]) ||
        (m[17] && m[18]) || (m[36] && (m[29] || m[32])) || (m[35] && m[32]) || (m[34] && m[32]);
      if (!hasLoad) return false;

      if (hasDcSupply && canReach(1, 2)) return true;
      if (hasAcSupply && canReach(3, 4)) return true;
      if (hasRfLoop && canReach(5, 6)) return true;
      if (hasChargedCap && canReach(17, 18)) return true;
      return false;
    }

    _getFreeformRecipes() {
      return [
        // Page 1: DC, Polarity, Diode, Capacitor, LDR & Transistor
        { id: 'led-key',    label: 'LED+Key',  ac: 0, ic: null,     wires: [['1','23'], ['24','25'], ['26','2']], hint: 'Hold Morse Key [M] to light the Green LED — tap Bi-Color next to compare reversed polarity!' },
        { id: 'led-rev',    label: 'Bi-Color', ac: 0, ic: null,     wires: [['1','23'], ['24','26'], ['25','2']], hint: 'Reversed Dual-LED leads (26→+9V, 25→GND): hold [M] to light the RED LED instead of Green!' },
        { id: 'diode-1w',   label: '1N4007',   ac: 0, ic: null,     wires: [['1','13'], ['14','25'], ['26','2'], ['14','19'], ['20','2']], hint: '1N4007 silicon diode conducts one way with ~0.7V drop — hover spring #14 to probe ~8.3V!' },
        { id: 'cap-fade',   label: 'Cap Fade', ac: 0, ic: null,     wires: [['1','23'], ['24','17'], ['17','25'], ['18','2'], ['26','2']], hint: 'Hold [M] to charge the 100µF capacitor, then release and watch the LED fade out!' },
        { id: 'ldr-dim',    label: 'LDR Dim',  ac: 0, ic: null,     wires: [['1','15'], ['16','25'], ['26','2']], hint: 'Adjust CdS Light (☾/☀) to dim or brighten the LED smoothly!' },
        { id: 'npn-amp',    label: 'NPN Sw',   ac: 0, ic: null,     wires: [['1','10'], ['11','25'], ['26','2'], ['1','27'], ['28','9']], hint: 'Hold Touch Pad [T] to forward-bias the NPN base and switch the LED!' },
        // Page 2: AC Rectifier, AC Bi-Color, 555 Timer, NAND Logic, 4017 Counter & 741 Op-Amp
        { id: 'ac-rect',    label: 'AC+LED',   ac: 1, ic: null,     wires: [['3','13'], ['14','25'], ['26','4'], ['14','17'], ['18','4']], hint: '12V AC → 1N4007 Diode → real 100µF Filter Cap smoothing → LED!' },
        { id: 'ac-bi-led',  label: 'AC BiLED', ac: 1, ic: null,     wires: [['3','25'], ['26','4'], ['3','19'], ['20','4']], hint: 'Raw 12V AC drives BOTH Red & Green LED halves alternately at 50/60 Hz on the CRT scope!' },
        { id: 'ic-555-ff',  label: '555 LED',  ac: 0, ic: 'ne555',  wires: [['1','36'], ['32','36'], ['29','2'], ['30','34'], ['34','17'], ['18','2'], ['31','25'], ['26','2']], hint: 'Real NE555 + 100µF RC timer driving Dual LED from Pin 3 (RST tied HIGH)!' },
        { id: 'nand-gate',  label: 'NAND Key', ac: 0, ic: '74hc00', wires: [['1','36'], ['32','2'], ['1','23'], ['24','29'], ['1','27'], ['28','30'], ['31','25'], ['26','2']], hint: '74HC00 Universal NAND Gate: LED stays ON until BOTH [M] and [T] are held together!' },
        { id: 'cd4017-led', label: '4017 Tap', ac: 0, ic: 'cd4017', wires: [['1','36'], ['32','2'], ['1','23'], ['24','29'], ['1','27'], ['28','30'], ['31','25'], ['26','2']], hint: 'CD4017 Decade Counter: tap [M] to step Q0→Q3, hold [T] to reset back to Q0!' },
        { id: 'opamp-ldr',  label: '741 Comp', ac: 0, ic: 'lm741',  wires: [['1','35'], ['32','2'], ['15','31'], ['16','2'], ['34','25'], ['26','2']], hint: 'LM741 Op-Amp Comparator: dial sets threshold, shade CdS Light (☾) to snap LED HIGH!' }
      ];
    }

    loadFreeformRecipe(recipeId) {
      const recipes = this._getFreeformRecipes();
      const pageSize = 6;
      const totalPages = Math.max(1, Math.ceil(recipes.length / pageSize));
      if (recipeId === '__page_prev__') {
        this._ffRecipePage = (this._ffRecipePage - 1 + totalPages) % totalPages;
        this._renderChecklist();
        return true;
      }
      if (recipeId === '__page_next__') {
        this._ffRecipePage = (this._ffRecipePage + 1) % totalPages;
        this._renderChecklist();
        return true;
      }
      const recIdx = recipes.findIndex((r) => r.id === recipeId);
      const rec = recIdx >= 0 ? recipes[recIdx] : recipes[this._ffRecipeIdx % recipes.length];
      if (!rec) return false;
      if (recIdx >= 0) {
        this._ffRecipePage = Math.floor(recIdx / pageSize);
      }
      this._unlockAudio();
      this.wires.length = 0;
      this.wireSet.clear();
      this.selectedTermId = '';
      for (let i = 0; i < rec.wires.length; i++) {
        const [a, b] = rec.wires[i];
        const key = this._wireKey(a, b);
        if (!this.wireSet.has(key)) {
          this.wires.push({ key, a, b, color: CIRCUIT_WIRE_PALETTE[i % CIRCUIT_WIRE_PALETTE.length] });
          this.wireSet.add(key);
        }
      }
      if (rec.ic && this.icById.has(rec.ic) && this.activeIcId !== rec.ic) {
        this.activeIcId = rec.ic;
        this._icSeatAnim = 0;
        this._renderIcChip();
        this._applyIcSeatTransform();
      }
      if (this.engine && typeof this.engine.setVar === 'function') {
        this.engine.setVar('acMode', rec.ac ? 1 : 0);
        this.engine.setVar('powerOn', 1);
      }
      this._renderWires();
      this._evaluateTopology();
      this.statusMsg = `⚡ Freeform Starter (${rec.label}): ${rec.hint}`;
      this._syncVars();
      return true;
    }

    exportState() {
      const wirePairs = [];
      for (let i = 0; i < this.wires.length && wirePairs.length < 24; i++) {
        const a = parseInt(String(this.wires[i].a), 10);
        const b = parseInt(String(this.wires[i].b), 10);
        if (a >= 1 && a <= 63 && b >= 1 && b <= 63 && a !== b) {
          wirePairs.push([a, b]);
        }
      }
      return {
        kind: 'circuit',
        projectIdx: this.projectIdx,
        icId: this.activeIcId || 'ne555',
        viewId: this.activeViewId || 'full',
        wires: wirePairs
      };
    }

    restoreState(state) {
      if (!state || state.kind !== 'circuit') return false;
      if (typeof state.projectIdx === 'number' && Number.isFinite(state.projectIdx) && this.projects.length > 0) {
        this.projectIdx = Math.max(0, Math.min(this.projects.length - 1, Math.trunc(state.projectIdx)));
      }
      if (typeof state.icId === 'string' && this.icById.has(state.icId)) {
        this.activeIcId = state.icId;
        this._icSeatAnim = 1;
        this._renderIcChip();
        this._applyIcSeatTransform();
      }
      if (typeof state.viewId === 'string' && this.viewById.has(state.viewId)) {
        const v = this.viewById.get(state.viewId);
        this.activeViewId = v.id;
        this._vbCur = [v.x, v.y, v.w, v.h];
        this._vbTarget = [v.x, v.y, v.w, v.h];
        if (this.stageSvg && typeof this.stageSvg.setAttribute === 'function') {
          this.stageSvg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
        }
      }
      this.wires.length = 0;
      this.wireSet.clear();
      this.selectedTermId = '';
      if (Array.isArray(state.wires)) {
        for (let i = 0; i < state.wires.length && this.wires.length < 24; i++) {
          const pair = state.wires[i];
          if (!Array.isArray(pair) || pair.length < 2) continue;
          const a = String(Math.trunc(Number(pair[0]) || 0));
          const b = String(Math.trunc(Number(pair[1]) || 0));
          if (!this.termById.has(a) || !this.termById.has(b) || a === b) continue;
          const key = this._wireKey(a, b);
          if (!this.wireSet.has(key)) {
            this.wires.push({ key, a, b, color: CIRCUIT_WIRE_PALETTE[this.wires.length % CIRCUIT_WIRE_PALETTE.length] });
            this.wireSet.add(key);
          }
        }
      }
      this._renderWires();
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    _evaluateTopology() {
      const uf = this._buildNetUnionFind();
      this._rebuildFreeformNets(uf);
      const dcShort = this.termById.has('1') && this.termById.has('2') && uf.sameNet('1', '2');
      const acShort = this.termById.has('3') && this.termById.has('4') && uf.sameNet('3', '4');
      this._isShort = (dcShort || acShort) ? 1 : 0;

      const proj = this.projects[this.projectIdx] || null;
      const isFreeformProj = Boolean(proj && proj.mode === 'freeform');
      if (!proj || (!isFreeformProj && !Array.isArray(proj.wires))) {
        this._matchedWires = 0;
        this._requiredWires = 0;
        this._circuitReady = 0;
        this._freeformActive = 0;
        this._acStage = 0;
        return;
      }

      let matched = 0;
      const req = Array.isArray(proj.wires) ? proj.wires.length : 0;
      for (let i = 0; i < req; i++) {
        const [a, b] = proj.wires[i];
        if (uf.sameNet(a, b)) matched++;
      }
      this._matchedWires = matched;
      this._requiredWires = req;

      let presetReady = 0;
      if (isFreeformProj) {
        this._acStage = 0;
        presetReady = 0;
      } else if (proj.mode === 'ac-rectifier') {
        const hasAcToLoad = (uf.sameNet('3', '19') || uf.sameNet('3', '13')) && uf.sameNet('20', '4');
        const hasDiodeInSeries = uf.sameNet('3', '13') && uf.sameNet('14', '19') && uf.sameNet('20', '4');
        const hasFilterCap = hasDiodeInSeries && uf.sameNet('19', '17') && uf.sameNet('18', '20');
        if (hasFilterCap) this._acStage = 3;
        else if (hasDiodeInSeries) this._acStage = 2;
        else if (hasAcToLoad) this._acStage = 1;
        else this._acStage = 0;
        presetReady = (!this._isShort && this._acStage > 0) ? 1 : 0;
      } else {
        this._acStage = 0;
        presetReady = (!this._isShort && req > 0 && matched >= req) ? 1 : 0;
      }

      const ffPath = (!presetReady && !this._isShort) ? this._hasFreeformPath() : false;
      this._freeformActive = ffPath ? 1 : 0;
      this._circuitReady = (presetReady || ffPath) ? 1 : 0;

      if (this._isShort) {
        this.statusMsg = '⚠ SHORT CIRCUIT! Unclip the direct power-to-ground wire to reset breaker.';
      } else if (presetReady) {
        if (proj.mode === 'ac-rectifier') {
          const stLabel = this._acStage === 3 ? 'Stage 3: Filtered Smooth DC!' : (this._acStage === 2 ? 'Stage 2: Half-Wave Rectified DC (add Cap 17–18 to filter!)' : 'Stage 1: Raw 12V AC Sine Wave');
          this.statusMsg = `✓ ${proj.title} LIVE — ${stLabel}`;
        } else {
          this.statusMsg = `✓ #${proj.num} ${proj.title} LIVE! Toggle Speaker Audio & test controls.`;
        }
      } else if (ffPath) {
        this.statusMsg = this._freeformSummary || `⚡ FREEFORM CIRCUIT LIVE (${this.wires.length} wires)! Test switches, CdS light, dial & ICs.`;
      } else if (isFreeformProj) {
        this.statusMsg = this.wires.length === 0
          ? '⚡ Freeform Sandbox: drag or tap any springs (e.g. 1→23, 24→25, 26→2) or pick a starter below!'
          : `⚡ Freeform: ${this.wires.length} wire(s) clipped — complete a loop from Power (1–2 DC or 3–4 AC) through a load!`;
      } else if (!this.selectedTermId) {
        this.statusMsg = `#${proj.num} ${proj.title}: ${matched}/${req} wires clipped. ${proj.hint}`;
      }
      this._renderTerminals();
      this._renderChecklist(uf);
    }

    _renderChecklist(ufArg) {
      if (!this.checklistRoot || typeof document === 'undefined') return;
      while (this.checklistRoot.firstChild) this.checklistRoot.removeChild(this.checklistRoot.firstChild);
      const proj = this.projects[this.projectIdx];
      if (!proj) return;

      // Freeform Sandbox renders paginated 1-tap clickable starter recipe chips (6 per page, 12 total)
      if (proj.mode === 'freeform') {
        const recipes = this._getFreeformRecipes();
        const pageSize = 6;
        const totalPages = Math.max(1, Math.ceil(recipes.length / pageSize));
        const page = ((this._ffRecipePage || 0) % totalPages + totalPages) % totalPages;
        const slice = recipes.slice(page * pageSize, page * pageSize + pageSize);
        const startX = 114;
        const pagerW = totalPages > 1 ? 62 : 0;
        const availW = 660 - pagerW;
        const gap = 6;
        const chipW = Math.min(112, Math.floor((availW - gap * (slice.length - 1)) / Math.max(1, slice.length)));
        const chipY = 450;
        const chipH = 22;
        for (let i = 0; i < slice.length; i++) {
          const rec = slice[i];
          const x = startX + i * (chipW + gap);
          const g = document.createElementNS(SVG_NS, 'g');
          g.setAttribute('class', 'cl-recipe-chip');
          g.setAttribute('data-cl-id', this.id);
          g.setAttribute('data-recipe-id', rec.id);
          g.setAttribute('role', 'button');
          g.setAttribute('tabindex', '0');
          g.setAttribute('aria-label', `Load freeform starter circuit: ${rec.label}`);
          if (g.style) g.style.cursor = 'pointer';

          const rect = document.createElementNS(SVG_NS, 'rect');
          rect.setAttribute('x', String(x));
          rect.setAttribute('y', String(chipY));
          rect.setAttribute('width', String(chipW));
          rect.setAttribute('height', String(chipH));
          rect.setAttribute('rx', '4');
          rect.setAttribute('fill', '#172554');
          rect.setAttribute('stroke', '#38bdf8');
          rect.setAttribute('stroke-width', '1.2');
          g.appendChild(rect);

          const txt = document.createElementNS(SVG_NS, 'text');
          txt.setAttribute('x', String(x + chipW * 0.5));
          txt.setAttribute('y', String(chipY + 14.5));
          txt.setAttribute('text-anchor', 'middle');
          txt.setAttribute('font-family', 'monospace');
          txt.setAttribute('font-size', '8.8');
          txt.setAttribute('font-weight', '800');
          txt.setAttribute('fill', '#bae6fd');
          txt.setAttribute('pointer-events', 'none');
          txt.textContent = `⚡ ${rec.label}`;
          g.appendChild(txt);

          this.checklistRoot.appendChild(g);
        }
        if (totalPages > 1) {
          const navX = startX + availW + 6;
          const makePagerBtn = (bx, bw, rid, label, aria) => {
            const g = document.createElementNS(SVG_NS, 'g');
            g.setAttribute('class', 'cl-recipe-chip');
            g.setAttribute('data-cl-id', this.id);
            g.setAttribute('data-recipe-id', rid);
            g.setAttribute('role', 'button');
            g.setAttribute('tabindex', '0');
            g.setAttribute('aria-label', aria);
            if (g.style) g.style.cursor = 'pointer';
            const r = document.createElementNS(SVG_NS, 'rect');
            r.setAttribute('x', String(bx));
            r.setAttribute('y', String(chipY));
            r.setAttribute('width', String(bw));
            r.setAttribute('height', String(chipH));
            r.setAttribute('rx', '4');
            r.setAttribute('fill', '#0f172a');
            r.setAttribute('stroke', '#f59e0b');
            r.setAttribute('stroke-width', '1.1');
            g.appendChild(r);
            const t = document.createElementNS(SVG_NS, 'text');
            t.setAttribute('x', String(bx + bw * 0.5));
            t.setAttribute('y', String(chipY + 14.5));
            t.setAttribute('text-anchor', 'middle');
            t.setAttribute('font-family', 'monospace');
            t.setAttribute('font-size', '8.5');
            t.setAttribute('font-weight', '900');
            t.setAttribute('fill', '#fde68a');
            t.setAttribute('pointer-events', 'none');
            t.textContent = label;
            g.appendChild(t);
            this.checklistRoot.appendChild(g);
          };
          makePagerBtn(navX, 56, '__page_next__', `${page + 1}/${totalPages} ▸`, `Show more freeform starter circuits (page ${page + 1} of ${totalPages})`);
        }
        return;
      }

      if (!Array.isArray(proj.wires) || proj.wires.length === 0) return;

      const uf = ufArg || this._buildNetUnionFind();
      const count = proj.wires.length;
      const startX = 114;
      const availW = 660;
      const gap = 5;
      const chipW = Math.min(88, Math.max(46, Math.floor((availW - gap * (count - 1)) / count)));
      const chipY = 450;
      const chipH = 22;

      let markedNext = false;
      for (let i = 0; i < count; i++) {
        const pair = proj.wires[i];
        const a = String(pair[0]);
        const b = String(pair[1]);
        const done = uf.sameNet(a, b);
        const isNext = !done && !markedNext;
        if (isNext) markedNext = true;

        const ta = this.termById.get(a);
        const tb = this.termById.get(b);
        const labelA = ta ? ta.label : a;
        const labelB = tb ? tb.label : b;
        const x = startX + i * (chipW + gap);

        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'cl-seq-chip');
        g.setAttribute('data-cl-id', this.id);
        g.setAttribute('data-wire-a', a);
        g.setAttribute('data-wire-b', b);
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', `${done ? 'Wired' : 'Click to clip'} jumper ${a} to ${b}: ${labelA} to ${labelB}`);
        if (g.style) g.style.cursor = 'pointer';

        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(chipY));
        rect.setAttribute('width', String(chipW));
        rect.setAttribute('height', String(chipH));
        rect.setAttribute('rx', '4');
        rect.setAttribute('fill', done ? '#064e3b' : (isNext ? '#451a03' : '#1e293b'));
        rect.setAttribute('stroke', done ? '#34d399' : (isNext ? '#facc15' : '#475569'));
        rect.setAttribute('stroke-width', isNext ? '1.5' : '1.1');
        g.appendChild(rect);

        const txt = document.createElementNS(SVG_NS, 'text');
        txt.setAttribute('x', String(x + chipW * 0.5));
        txt.setAttribute('y', String(chipY + 14.5));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('font-family', 'monospace');
        txt.setAttribute('font-size', chipW >= 62 ? '9.2' : '8.2');
        txt.setAttribute('font-weight', done || isNext ? '900' : '700');
        txt.setAttribute('fill', done ? '#a7f3d0' : (isNext ? '#fef08a' : '#cbd5e1'));
        txt.setAttribute('pointer-events', 'none');
        txt.textContent = `${done ? '✓' : (isNext ? '▸' : '○')} ${a}–${b}`;
        g.appendChild(txt);

        this.checklistRoot.appendChild(g);
      }
    }

    toggleWirePair(aRaw, bRaw) {
      const a = String(aRaw || '');
      const b = String(bRaw || '');
      if (!this.termById.has(a) || !this.termById.has(b) || a === b) return { acted: false };
      this._unlockAudio();
      this.selectedTermId = '';
      const key = this._wireKey(a, b);
      const ta = this.termById.get(a);
      const tb = this.termById.get(b);
      if (this.wireSet.has(key)) {
        this.removeWire(key);
        this.statusMsg = `Unclipped jumper ${a}–${b} (${ta.label} ↔ ${tb.label}).`;
        this._syncVars();
        return { acted: true, removed: key, ready: this._circuitReady === 1 };
      }
      const color = CIRCUIT_WIRE_PALETTE[this.wires.length % CIRCUIT_WIRE_PALETTE.length];
      this.wires.push({ key, a, b, color });
      this.wireSet.add(key);
      this._kickSpring(a, 1.0);
      this._kickSpring(b, 1.0);
      this._renderWires();
      this._evaluateTopology();
      if (!this._circuitReady && !this._isShort) {
        this.statusMsg = `Clipped jumper ${a}–${b} (${ta.label} ↔ ${tb.label}) — ${this._matchedWires}/${this._requiredWires} complete.`;
      }
      this._syncVars();
      return { acted: true, added: key, ready: this._circuitReady === 1, short: this._isShort === 1 };
    }

    tapTerminal(termId) {
      const tid = String(termId || '');
      if (!this.termById.has(tid)) return { acted: false };
      this._unlockAudio();
      if (!this.selectedTermId) {
        this.selectedTermId = tid;
        this._kickSpring(tid, 0.75);
        const t = this.termById.get(tid);
        this.statusMsg = `Spring #${tid} (${t.label}) flexed — tap second spring to clip jumper!`;
        this._renderTerminals();
        this._syncVars();
        return { acted: true, selected: tid };
      }
      if (this.selectedTermId === tid) {
        this.selectedTermId = '';
        this._kickSpring(tid, 0.5);
        this._evaluateTopology();
        this._syncVars();
        return { acted: true, deselected: true };
      }
      const a = this.selectedTermId;
      const b = tid;
      this.selectedTermId = '';
      const key = this._wireKey(a, b);
      if (this.wireSet.has(key)) {
        this.removeWire(key);
        return { acted: true, removed: key };
      }
      const color = CIRCUIT_WIRE_PALETTE[this.wires.length % CIRCUIT_WIRE_PALETTE.length];
      this.wires.push({ key, a, b, color });
      this.wireSet.add(key);
      this._kickSpring(a, 1.0);
      this._kickSpring(b, 1.0);
      this._renderWires();
      this._evaluateTopology();
      this._syncVars();
      return { acted: true, added: key, ready: this._circuitReady === 1, short: this._isShort === 1 };
    }

    removeWire(wireKey) {
      const idx = this.wires.findIndex(w => w.key === wireKey);
      if (idx < 0) return false;
      const removed = this.wires[idx];
      this.wires.splice(idx, 1);
      this.wireSet.delete(wireKey);
      if (removed) {
        this._kickSpring(removed.a, 0.8);
        this._kickSpring(removed.b, 0.8);
      }
      this._renderWires();
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    undoLastWire() {
      if (this.wires.length === 0) return false;
      const last = this.wires[this.wires.length - 1];
      return last ? this.removeWire(last.key) : false;
    }

    clearWires() {
      this.wires.length = 0;
      this.wireSet.clear();
      this.selectedTermId = '';
      this._vCap = 0;
      this._termV.fill(0);
      this._termI.fill(0);
      this._wireI.fill(0);
      this._scopeRing.fill(0);
      this._scopeRingB.fill(0);
      this._renderWires();
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    hintWire() {
      this._unlockAudio();
      const proj = this.projects[this.projectIdx];
      if (!proj || !Array.isArray(proj.wires)) return { changed: false };
      const uf = this._buildNetUnionFind();
      for (let i = 0; i < proj.wires.length; i++) {
        const [a, b] = proj.wires[i];
        const key = this._wireKey(a, b);
        if (!uf.sameNet(a, b) && !this.wireSet.has(key)) {
          const color = CIRCUIT_WIRE_PALETTE[this.wires.length % CIRCUIT_WIRE_PALETTE.length];
          this.wires.push({ key, a, b, color });
          this.wireSet.add(key);
          this.selectedTermId = '';
          this._renderWires();
          this._evaluateTopology();
          this._syncVars();
          return { changed: true, added: key, ready: this._circuitReady === 1 };
        }
      }
      return { changed: false, ready: this._circuitReady === 1 };
    }

    autoWire() {
      this._unlockAudio();
      const proj = this.projects[this.projectIdx];
      if (!proj) return false;
      if (proj.mode === 'freeform') {
        const recipes = this._getFreeformRecipes();
        const rec = recipes[this._ffRecipeIdx % recipes.length];
        this._ffRecipeIdx = (this._ffRecipeIdx + 1) % recipes.length;
        return this.loadFreeformRecipe(rec.id);
      }
      if (!Array.isArray(proj.wires)) return false;
      this.wires.length = 0;
      this.wireSet.clear();
      this.selectedTermId = '';
      for (let i = 0; i < proj.wires.length; i++) {
        const [a, b] = proj.wires[i];
        const key = this._wireKey(a, b);
        if (!this.wireSet.has(key)) {
          const color = CIRCUIT_WIRE_PALETTE[i % CIRCUIT_WIRE_PALETTE.length];
          this.wires.push({ key, a, b, color });
          this.wireSet.add(key);
        }
      }
      if (proj.ic && this.icById.has(proj.ic) && this.activeIcId !== proj.ic) {
        this.activeIcId = proj.ic;
        this._icSeatAnim = 0;
        this._renderIcChip();
        this._applyIcSeatTransform();
      }
      if (this.engine && typeof this.engine.setVar === 'function') {
        this.engine.setVar('acMode', proj.ac ? 1 : 0);
        this.engine.setVar('powerOn', 1);
      }
      this._renderWires();
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    selectProject(idxOrDelta, isDelta = false) {
      if (this.projects.length === 0) return false;
      this._unlockAudio();
      const nextIdx = isDelta
        ? (this.projectIdx + idxOrDelta + this.projects.length) % this.projects.length
        : Math.max(0, Math.min(this.projects.length - 1, Math.round(idxOrDelta)));
      this.projectIdx = nextIdx;
      const proj = this.projects[this.projectIdx];
      if (proj && proj.ic && this.icById.has(proj.ic)) {
        this.activeIcId = proj.ic;
        this._renderIcChip();
      }
      if (proj && this.engine && typeof this.engine.setVar === 'function') {
        this.engine.setVar('acMode', proj.ac ? 1 : 0);
      }
      this.selectedTermId = '';
      this._evaluateTopology();
      this._syncVars();
      return true;
    }

    setView(viewId) {
      const v = this.viewById.get(String(viewId || 'full')) || this.views[0];
      if (!v) return false;
      this.activeViewId = v.id;
      this._vbTarget[0] = v.x;
      this._vbTarget[1] = v.y;
      this._vbTarget[2] = v.w;
      this._vbTarget[3] = v.h;
      this._kickViewTween();
      this._syncVars();
      return true;
    }

    zoomStep(dir) {
      const factor = dir > 0 ? 0.72 : 1.38;
      const curW = this._vbTarget[2];
      const curH = this._vbTarget[3];
      const maxW = this._fullW || 800;
      const maxH = this._fullH || 480;
      const nextW = Math.max(220, Math.min(maxW, curW * factor));
      const nextH = Math.max(132, Math.min(maxH, nextW * (maxH / maxW)));
      const cx = this._vbTarget[0] + curW * 0.5;
      const cy = this._vbTarget[1] + curH * 0.5;
      this._vbTarget[0] = Math.max(0, Math.min(maxW - nextW, cx - nextW * 0.5));
      this._vbTarget[1] = Math.max(0, Math.min(maxH - nextH, cy - nextH * 0.5));
      this._vbTarget[2] = nextW;
      this._vbTarget[3] = nextH;
      this.activeViewId = nextW >= maxW - 5 ? 'full' : 'custom';
      this._kickViewTween();
      this._syncVars();
      return true;
    }

    _kickViewTween() {
      if (!this.stageSvg || typeof requestAnimationFrame !== 'function') {
        this._vbCur[0] = this._vbTarget[0];
        this._vbCur[1] = this._vbTarget[1];
        this._vbCur[2] = this._vbTarget[2];
        this._vbCur[3] = this._vbTarget[3];
        if (this.stageSvg) {
          this.stageSvg.setAttribute('viewBox', `${this._vbCur[0].toFixed(1)} ${this._vbCur[1].toFixed(1)} ${this._vbCur[2].toFixed(1)} ${this._vbCur[3].toFixed(1)}`);
        }
        return;
      }
      if (this._vbAnimId) return;
      const tickVb = () => {
        if (!this.stageSvg) { this._vbAnimId = 0; return; }
        let maxDiff = 0;
        for (let i = 0; i < 4; i++) {
          const diff = this._vbTarget[i] - this._vbCur[i];
          maxDiff = Math.max(maxDiff, Math.abs(diff));
          this._vbCur[i] += diff * 0.22;
        }
        if (maxDiff < 0.4) {
          for (let i = 0; i < 4; i++) this._vbCur[i] = this._vbTarget[i];
          this.stageSvg.setAttribute('viewBox', `${this._vbCur[0].toFixed(1)} ${this._vbCur[1].toFixed(1)} ${this._vbCur[2].toFixed(1)} ${this._vbCur[3].toFixed(1)}`);
          this._vbAnimId = 0;
          return;
        }
        this.stageSvg.setAttribute('viewBox', `${this._vbCur[0].toFixed(1)} ${this._vbCur[1].toFixed(1)} ${this._vbCur[2].toFixed(1)} ${this._vbCur[3].toFixed(1)}`);
        this._vbAnimId = requestAnimationFrame(tickVb);
      };
      this._vbAnimId = requestAnimationFrame(tickVb);
    }

    _unlockAudio() {
      if (typeof window === 'undefined') return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        if (!this._audioCtx) {
          const ctx = new AudioCtor();
          this._audioCtx = ctx;
          const master = ctx.createGain();
          master.gain.value = 0;
          master.connect(ctx.destination);
          this._masterGain = master;

          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = 440;
          const oscGain = ctx.createGain();
          oscGain.gain.value = 0;
          osc.connect(oscGain);
          oscGain.connect(master);
          osc.start();
          this._osc = osc;
          this._oscGain = oscGain;

          const bufLen = ctx.sampleRate;
          const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
          const noise = ctx.createBufferSource();
          noise.buffer = buf;
          noise.loop = true;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 1400;
          filter.Q.value = 1.2;
          const noiseGain = ctx.createGain();
          noiseGain.gain.value = 0;
          noise.connect(filter);
          filter.connect(noiseGain);
          noiseGain.connect(master);
          noise.start();
          this._noiseNode = noise;
          this._noiseGain = noiseGain;
        }
        if (this._audioCtx.state === 'suspended') {
          this._audioCtx.resume().catch(() => {});
        }
      } catch {}
    }

    _updateAudio(oscHz, oscAmp, noiseAmp, waveType) {
      const v = this.engine && this.engine.vars ? this.engine.vars : {};
      const audioOn = Number(v.audioOn || 0) > 0;
      if (audioOn && !this._audioCtx) this._unlockAudio();
      if (!this._audioCtx || !this._masterGain) return;
      const vol = Math.max(0, Math.min(1, Number(v.volume !== undefined ? v.volume : 0.7)));
      const now = this._audioCtx.currentTime;
      const masterTarget = (audioOn && this._circuitReady && !this._isShort && Number(v.powerOn !== undefined ? v.powerOn : 1) > 0) ? (0.16 * vol) : 0;
      this._masterGain.gain.setTargetAtTime(masterTarget, now, 0.025);
      if (this._osc && this._oscGain) {
        if (waveType && this._osc.type !== waveType) this._osc.type = waveType;
        if (oscHz > 20 && oscHz < 8000) this._osc.frequency.setTargetAtTime(oscHz, now, 0.02);
        this._oscGain.gain.setTargetAtTime(Math.max(0, Math.min(1, oscAmp)), now, 0.02);
      }
      if (this._noiseGain) {
        this._noiseGain.gain.setTargetAtTime(Math.max(0, Math.min(0.8, noiseAmp)), now, 0.03);
      }
    }

    _renderScopeWave(mode, powerOn, acMode, acFreq, lightLevel, morseDown, touchDown, tuningKhz) {
      if (!this.stageSvg) return;
      if (!this._scopeWaveEl) {
        this._scopeWaveEl = _queryStageEl(this.stageSvg, this.config.scopeTarget || '#cl-scope-wave');
      }
      if (!this._scopeWaveBEl) {
        this._scopeWaveBEl = _queryStageEl(this.stageSvg, '#cl-scope-wave-b');
      }
      if (!this._scopeWaveEl) return;
      const x0 = 558;
      const yMid = 214;
      const w = 208;
      const ampMax = 30;
      const N = 48;
      if (!this._scopePts) this._scopePts = new Array(N + 1);
      if (!this._scopePtsB) this._scopePtsB = new Array(N + 1);
      const pts = this._scopePts;
      const ptsB = this._scopePtsB;
      const ph = this._elapsed * 6.5;
      const active = powerOn && this._circuitReady && !this._isShort;
      let showB = false;

      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const px = x0 + u * w;
        let yNorm = 0;
        let yNormB = 0;
        if (active) {
          if (mode === 'radio') {
            if (this._tuned) {
              const boost = this.activeIcId === 'lm386' ? 0.96 : 0.84;
              const carrier = Math.sin(u * Math.PI * 2 * 14 - ph * 2.2);
              const env = 0.45 + 0.55 * Math.sin(u * Math.PI * 2 * 2 - ph * 0.5);
              yNorm = carrier * env * boost;
            } else {
              yNorm = (Math.sin(u * 47 + ph * 4) * 0.28 + Math.cos(u * 93 - ph * 6) * 0.22);
            }
          } else if (mode === 'theremin') {
            if (this._lastIc > 0.05) {
              const cyc = 2 + (lightLevel / 100) * 10;
              const tri = (2 / Math.PI) * Math.asin(Math.sin(u * Math.PI * 2 * cyc - ph * 1.4));
              yNorm = tri * 0.86;
            }
          } else if (mode === 'alarm') {
            yNorm = (touchDown && this._lastIc > 0.05) ? ((((u * 7 - ph * 0.7) % 1 + 1) % 1) * 2 - 1) * 0.88 : 0;
          } else if (mode === 'ic-counter') {
            showB = true;
            const stepNorm = -0.75 + (this._counterStep / 3) * 1.5;
            const clkPulse = Math.sin(u * Math.PI * 2 * 4 - ph * 0.8) >= 0 ? 0.72 : -0.72;
            yNorm = stepNorm;
            yNormB = clkPulse * 0.55;
          } else {
            // Live rolling DC-coupled CRT trace driven directly by real solved board voltages!
            // Covers ac-rectifier, morse, flasher (RC relaxation), ic-555, ic-logic, ic-opamp, and all freeform builds.
            const ringLen = this._scopeRing.length;
            const idx = (this._scopeHead + Math.floor(u * (ringLen - 1))) % ringLen;
            yNorm = Math.max(-0.96, Math.min(0.96, this._scopeRing[idx] / 12.0));
            if (mode === 'flasher' || mode === 'ic-555' || mode === 'ic-logic' || mode === 'ic-opamp' || (this._freeformWiredMask[17] && this._freeformWiredMask[18])) {
              showB = true;
              yNormB = Math.max(-0.96, Math.min(0.96, this._scopeRingB[idx] / 12.0));
            }
          }
        }
        const py = yMid - yNorm * ampMax;
        pts[i] = (i === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1);
        if (showB) {
          const pyB = yMid - yNormB * ampMax;
          ptsB[i] = (i === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + pyB.toFixed(1);
        }
      }
      this._scopeWaveEl.setAttribute('d', pts.join(' '));
      if (this._scopeWaveBEl) {
        this._scopeWaveBEl.setAttribute('d', showB ? ptsB.join(' ') : '');
        this._scopeWaveBEl.setAttribute('opacity', showB ? '0.92' : '0');
      }
    }

    _solveWireCurrents() {
      const wCount = Math.min(this.wires.length, this._wireI.length);
      for (let i = 0; i < wCount; i++) this._wireI[i] = 0;
      if (wCount === 0 || this._isShort) return;

      // Exact zero-allocation resistive wire-mesh KCL solver (handles parallel branches + exact 0.000 on open stubs)
      const visited = this._wireTreeVisited;
      const order = this._wireTreeOrder;
      const phi = this._wirePhi;
      const deg = this._wireDeg;
      const wireA = this._wireA;
      const wireB = this._wireB;
      visited.fill(0);
      phi.fill(0);
      deg.fill(0);

      for (let i = 0; i < wCount; i++) {
        const wa = parseInt(this.wires[i].a, 10);
        const wb = parseInt(this.wires[i].b, 10);
        wireA[i] = wa;
        wireB[i] = wb;
        if (wa >= 1 && wa <= 36) deg[wa]++;
        if (wb >= 1 && wb <= 36) deg[wb]++;
      }

      for (let startT = 1; startT <= 36; startT++) {
        if (!this._freeformWiredMask[startT] || visited[startT] || deg[startT] <= 0) continue;
        let qh = 0, qt = 0;
        visited[startT] = 1;
        order[qt++] = startT;

        while (qh < qt) {
          const u = order[qh++];
          for (let i = 0; i < wCount; i++) {
            const wa = wireA[i];
            const wb = wireB[i];
            let nb = -1;
            if (wa === u) nb = wb;
            else if (wb === u) nb = wa;
            if (nb >= 1 && nb <= 36 && !visited[nb]) {
              visited[nb] = 1;
              order[qt++] = nb;
            }
          }
        }
        if (qt < 2) continue;

        // Pin the highest-current (or supply) terminal as reference root so open stubs never absorb residuals
        let rootU = order[0];
        let bestScore = -1;
        for (let k = 0; k < qt; k++) {
          const u = order[k];
          const score = Math.abs(this._termI[u]) + (u <= 4 ? 0.01 : 0);
          if (score > bestScore) { bestScore = score; rootU = u; }
          phi[u] = 0;
        }

        // Solve nodal wire micro-potentials via Gauss-Seidel SOR (unit conductance per jumper wire)
        for (let iter = 0; iter < 48; iter++) {
          for (let k = 0; k < qt; k++) {
            const u = order[k];
            if (u === rootU) continue;
            const d = deg[u];
            if (d <= 0) continue;
            let sumPhi = 0;
            for (let i = 0; i < wCount; i++) {
              if (wireA[i] === u) sumPhi += phi[wireB[i]];
              else if (wireB[i] === u) sumPhi += phi[wireA[i]];
            }
            const target = (this._termI[u] + sumPhi) / d;
            // Exact update on degree-1 leaves guarantees 0.000 on dangling open stubs
            phi[u] = d === 1 ? target : (phi[u] + 1.32 * (target - phi[u]));
          }
        }
      }

      for (let i = 0; i < wCount; i++) {
        const wa = wireA[i];
        const wb = wireB[i];
        if (wa >= 1 && wa <= 36 && wb >= 1 && wb <= 36) {
          const flow = phi[wa] - phi[wb];
          this._wireI[i] = Math.abs(flow) < 1e-4 ? 0 : flow;
        }
      }
    }

    _solveCircuitPhysics(dt, powerOn, acMode, acFreq, tuningKhz, lightLevel, morseDown, touchDown) {
      const nCount = this._freeformNetCount;
      const netOf = this._freeformNetOf;
      const m = this._freeformWiredMask;
      const V = this._ffV;
      const num = this._ffNum;
      const den = this._ffDen;
      const fixed = this._ffFixed;
      const fixedVal = this._ffFixedVal;
      const termV = this._termV;
      const termI = this._termI;

      termI.fill(0);
      if (nCount <= 0 || this._isShort) {
        termV.fill(0);
        this._lastIc = 0;
        return {
          supplyKind: 'none', vLed: 0, vSpk: 0, vScope: 0, vCap: this._vCap,
          iBase: 0, iC: 0, iLed: 0, iSpk: 0, rcOsc: false, icPowered: false, icOutA: 0, icOutB: 0,
          icOutFreq: 0, icInA: 0, icInB: 0, icOpHi: false, tuned: 0, lock: 0, bestSt: null,
          bestDist: 9999, hasRfWired: false, hasDiode: false, hasCap: false, hasLdr: false, hasNpn: false,
          waveKind: 'dc'
        };
      }

      const hasDcWired = Boolean(powerOn && !acMode && m[1] && m[2]);
      const hasAcWired = Boolean(powerOn && acMode && m[3] && m[4]);
      const hasRfWired = Boolean(m[5] && m[6]);
      const hasCapWired = Boolean(m[17] && m[18]);
      const hasDiodeWired = Boolean((m[13] && m[14]) || (m[7] && m[8]));
      const hasLdrWired = Boolean(m[15] && m[16]);
      const hasNpnWired = Boolean(m[9] && m[10] && m[11]);
      const hasResistor1k = Boolean(m[12]);

      // AM RF carrier lock calculation (used by both Project #01 & Freeform crystal/transistor radios)
      let bestDist = 9999;
      let bestSt = null;
      for (let i = 0; i < this.stations.length; i++) {
        const st = this.stations[i];
        const d = Math.abs(tuningKhz - st.khz);
        if (d < bestDist) { bestDist = d; bestSt = st; }
      }
      const lock = bestSt ? Math.exp(-(bestDist * bestDist) / (2 * 18 * 18)) : 0;
      const tuned = lock > 0.55 ? 1 : 0;

      const supplyKind = hasDcWired ? 'dc' : (hasAcWired ? 'ac' : 'none');
      const dialNorm = (tuningKhz - 530) / 1070;
      const ldrG = 0.06 + 2.8 * (lightLevel / 100);
      const omega = 2 * Math.PI * (acFreq / 25);

      // Detect genuine RC Relaxation Oscillator topology: +9V -> 1kΩ(12) -> Base(9) + 100µF(17-18) -> GND(2)
      const isRcRelax = Boolean(
        hasDcWired && hasCapWired && hasResistor1k && hasNpnWired &&
        netOf[17] === netOf[9] && netOf[18] === netOf[2] && netOf[12] === netOf[1]
      );
      if (!isRcRelax) this._rcLatchOn = 0;
      const gRcCharge = 0.25 * (1 + dialNorm * 3.0);
      const gBeDischarge = 2.8 * (1 + dialNorm * 3.0);

      // True Backward-Euler sub-stepped transient capacitor + 24-pass Gauss-Seidel nodal solver (4 sub-steps, 0 allocations)
      const subSteps = 4;
      const subDt = Math.max(0.001, Math.min(0.012, dt / subSteps));
      const cEff = 0.22; // Normalized 100µF capacitance (visibly charges/discharges & smooths AC ripple)
      const gCap = Math.min(14.0, cEff / subDt);

      let icPowered = false;
      let icOutPinA = -1, icOutValA = 0;
      let icOutPinB = -1, icOutValB = 0;
      let icOutFreq = 0;
      let icInA = 0, icInB = 0, icOpHi = false;

      // Determine whether seated DIP-8 IC has power pins wired to active DC rails
      const id = this.activeIcId;
      const pNet = (pin) => netOf[28 + pin];
      const isPinHi = (pin) => hasDcWired && m[28 + pin] && pNet(pin) === netOf[1];
      const isPinLo = (pin) => hasDcWired && m[28 + pin] && pNet(pin) === netOf[2];

      // Step NE555 & LM386 directly; step voltage-sensing ICs (74HC86, 74HC00, CD4017, LM741) right after sub-step 0 for zero-lag real voltage reads
      if (hasDcWired) {
        if (id === 'ne555' && isPinHi(8) && isPinLo(1)) {
          icPowered = true;
          const resetHeldLow = isPinLo(4);
          const hasTimingCap = hasCapWired && (netOf[17] === pNet(6) || netOf[17] === pNet(2)) && netOf[18] === netOf[2];
          const rcRate = 1.4 + dialNorm * 8.5;
          if (resetHeldLow) {
            this._out555 = 0;
            this._cap555 = Math.max(0, this._cap555 - dt * 6.0);
            this._icPinLevels[0] = 0; this._icPinLevels[1] = this._cap555; this._icPinLevels[2] = 0;
            this._icPinLevels[3] = 0; this._icPinLevels[4] = 0.66; this._icPinLevels[5] = this._cap555;
            this._icPinLevels[6] = 1; this._icPinLevels[7] = 1;
          } else if (hasTimingCap) {
            const c555 = this.chipBus ? this.chipBus.getChip('ne555') : null;
            if (c555) {
              c555._rcRate = rcRate;
              c555.setPin(4, 1); c555.setPin(8, 1);
              c555.step(dt);
              this._cap555 = c555._cap;
              this._out555 = c555.getPin(3) >= 0.5 ? 1 : 0;
              this._icPinLevels.set(c555.pins);
            } else {
              if (this._out555) {
                this._cap555 += dt * rcRate * 0.58;
                if (this._cap555 >= 0.667) { this._cap555 = 0.667; this._out555 = 0; }
              } else {
                this._cap555 -= dt * rcRate * 0.92;
                if (this._cap555 <= 0.333) { this._cap555 = 0.333; this._out555 = 1; }
              }
              this._icPinLevels[0] = 0; this._icPinLevels[1] = this._cap555; this._icPinLevels[2] = this._out555;
              this._icPinLevels[3] = 1; this._icPinLevels[4] = 0.66; this._icPinLevels[5] = this._cap555;
              this._icPinLevels[6] = this._out555 ? 0 : 1; this._icPinLevels[7] = 1;
            }
          } else {
            // No timing capacitor connected to TRIG/THRES -> stays static (no fake oscillation!)
            this._icPinLevels[0] = 0; this._icPinLevels[2] = this._out555; this._icPinLevels[3] = 1; this._icPinLevels[7] = 1;
          }
          if (hasTimingCap) {
            this._vCap = this._cap555 * 9.0;
          }
          icOutPinA = 31; icOutValA = this._out555 ? 8.2 : 0.2;
          icOutFreq = (!resetHeldLow && hasTimingCap) ? Math.round(140 + dialNorm * 780) : 0;
        } else if (id === 'lm386' && isPinHi(6) && isPinLo(4)) {
          icPowered = true;
          icOutPinA = 33; icOutValA = 4.5 + lock * 3.8;
          icOutFreq = Math.round(320 + dialNorm * 660);
          const ampChip = this.chipBus ? this.chipBus.getChip('lm386') : null;
          if (ampChip) {
            ampChip.setPin(2, 0); ampChip.setPin(3, lock); ampChip.setPin(6, 1);
            ampChip.step(dt);
            this._icPinLevels.set(ampChip.pins);
          } else {
            this._icPinLevels[5] = 1; this._icPinLevels[4] = Math.max(0.25, lock);
          }
        }
      }

      const updateSensedIcFromSolvedNets = () => {
        if (!hasDcWired) return;
        const readNetV = (t) => (m[t] && netOf[t] >= 0 ? V[netOf[t]] : 0);
        if ((id === '74hc86' || id === '74hc00') && isPinHi(8) && isPinLo(4)) {
          icPowered = true;
          const vP1 = readNetV(29);
          const vP2 = readNetV(30);
          const p1ViaKey = m[29] && m[23] && netOf[29] === netOf[23] && !m[24] && netOf[29] !== netOf[1];
          const p2ViaTouch = m[30] && m[27] && netOf[30] === netOf[27] && !m[28] && netOf[30] !== netOf[1];
          icInA = p1ViaKey ? (morseDown ? 1 : 0) : (vP1 > 3.5 ? 1 : 0);
          icInB = p2ViaTouch ? (touchDown ? 1 : 0) : (vP2 > 3.5 ? 1 : 0);
          const logicChip = this.chipBus ? this.chipBus.getChip(id) : null;
          let out1, out2;
          if (logicChip) {
            logicChip.setPin(1, icInA); logicChip.setPin(2, icInB); logicChip.setPin(8, 1);
            logicChip.step(dt);
            out1 = logicChip.getPin(3) >= 0.5 ? 1 : 0;
            out2 = logicChip.getPin(5) >= 0.5 ? 1 : 0;
            this._icPinLevels.set(logicChip.pins);
          } else {
            out1 = id === '74hc86' ? (icInA ^ icInB) : ((icInA & icInB) ? 0 : 1);
            out2 = id === '74hc86' ? (icInA & icInB) : (out1 ? 0 : 1);
            this._icPinLevels[0] = icInA; this._icPinLevels[1] = icInB; this._icPinLevels[2] = out1; this._icPinLevels[3] = 0;
            this._icPinLevels[4] = out2; this._icPinLevels[5] = icInB; this._icPinLevels[6] = icInA; this._icPinLevels[7] = 1;
          }
          icOutPinA = 31; icOutValA = out1 ? 8.6 : 0.1;
          icOutPinB = 33; icOutValB = out2 ? 8.6 : 0.1;
          icOutFreq = out2 ? 880 : (out1 ? 587.33 : 0);
        } else if (id === 'cd4017' && isPinHi(8) && isPinLo(4)) {
          icPowered = true;
          const rate = 1.0 + dialNorm * 6.5;
          const p1ViaKey = m[29] && m[23] && netOf[29] === netOf[23] && !m[24];
          const p2ViaTouch = m[30] && m[27] && netOf[30] === netOf[27] && !m[28];
          const clkHi = (m[29] && readNetV(29) > 3.5) || (p1ViaKey && morseDown);
          const rstHi = (m[30] && readNetV(30) > 3.5) || (p2ViaTouch && touchDown);
          const cntChip = this.chipBus ? this.chipBus.getChip('cd4017') : null;
          if (cntChip) {
            cntChip._autoRate = rate;
            cntChip.setPin(1, clkHi ? 1 : 0); cntChip.setPin(2, rstHi ? 1 : 0); cntChip.setPin(8, 1);
            cntChip.step(dt);
            this._counterStep = cntChip._step;
            this._counterAccum = cntChip._autoAccum;
            this._icPinLevels.set(cntChip.pins);
          } else {
            if (rstHi) { this._counterStep = 0; this._counterAccum = 0; }
            else {
              const rising = clkHi && !this._prevClkHi;
              this._counterAccum += dt * rate;
              if (rising || this._counterAccum >= 1.0) { this._counterAccum = 0; this._counterStep = (this._counterStep + 1) % 4; }
            }
          }
          this._prevClkHi = clkHi;
          const qPins = [31, 33, 34, 35];
          const notes = [523.25, 659.25, 783.99, 987.77];
          icOutPinA = qPins[this._counterStep % 4];
          icOutValA = 8.6;
          icOutFreq = Math.round(notes[this._counterStep % 4]);
        } else if (id === 'lm741' && isPinHi(7) && isPinLo(4)) {
          icPowered = true;
          const vInPlus = m[31] ? Math.max(0, Math.min(9, readNetV(31))) : (lightLevel / 100) * 9.0;
          const inPlusNorm = vInPlus / 9.0;
          const refNorm = dialNorm;
          const opChip = this.chipBus ? this.chipBus.getChip('lm741') : null;
          if (opChip) {
            opChip.setPin(2, refNorm); opChip.setPin(3, inPlusNorm); opChip.setPin(7, 1);
            opChip.step(dt);
            icOpHi = opChip.getPin(6) >= 0.5;
            this._icPinLevels.set(opChip.pins);
          } else {
            icOpHi = inPlusNorm > refNorm;
            this._icPinLevels[1] = refNorm; this._icPinLevels[2] = inPlusNorm; this._icPinLevels[3] = 0;
            this._icPinLevels[5] = icOpHi ? 1 : 0; this._icPinLevels[6] = 1;
          }
          icOutPinA = 34; icOutValA = icOpHi ? 8.2 : 0.2;
          icOutFreq = icOpHi ? 659.25 : 0;
        }
      };

      // Passive electrolytic self-leakage when capacitor is disconnected
      if (!hasCapWired && Math.abs(this._vCap) > 1e-4) {
        this._vCap *= Math.exp(-dt / 45.0);
      }

      let lastVled = 0, lastVspk = 0, lastVscope = 0, lastIbase = 0, lastIc = 0, lastIled = 0, lastIspk = 0, lastRfEmf = 0;

      for (let sub = 0; sub < subSteps; sub++) {
        const subT = this._elapsed - dt + (sub + 1) * subDt;
        const acSin = Math.sin(subT * omega);
        const acV = 12.0 * acSin;
        const rfEmf = (1.35 + lock * 2.4) * (0.8 + 0.2 * Math.sin(subT * 24));
        lastRfEmf = rfEmf;

        if (isRcRelax) {
          if (!this._rcLatchOn && this._vCap >= 5.6) this._rcLatchOn = 1;
          else if (this._rcLatchOn && this._vCap <= 1.8) this._rcLatchOn = 0;
        }
        const rcCutoff = isRcRelax && !this._rcLatchOn;
        const rcDischarge = isRcRelax && Boolean(this._rcLatchOn);
        const gBeActive = rcDischarge ? gBeDischarge : 0.40;
        const gRes1k = isRcRelax ? gRcCharge : 1.0;

        for (let i = 0; i < nCount; i++) {
          fixed[i] = 0;
          fixedVal[i] = 0;
        }

        if (hasDcWired) {
          const nPos = netOf[1], nGnd = netOf[2];
          if (nPos >= 0 && nGnd >= 0 && nPos !== nGnd) {
            fixed[nPos] = 1; fixedVal[nPos] = 9.0; V[nPos] = 9.0;
            fixed[nGnd] = 1; fixedVal[nGnd] = 0.0; V[nGnd] = 0.0;
          }
        } else if (hasAcWired) {
          const nA = netOf[3], nB = netOf[4];
          if (nA >= 0 && nB >= 0 && nA !== nB) {
            fixed[nA] = 1; fixedVal[nA] = acV; V[nA] = acV;
            fixed[nB] = 1; fixedVal[nB] = 0.0; V[nB] = 0.0;
          }
        } else if (hasCapWired && Math.abs(this._vCap) > 0.05) {
          // Reference capacitor minus terminal at 0V when no external supply is active so it can discharge into any load!
          const nCneg = netOf[18];
          if (nCneg >= 0) { fixed[nCneg] = 1; fixedVal[nCneg] = 0.0; V[nCneg] = 0.0; }
        } else if (hasRfWired) {
          const nRfB = netOf[6];
          if (nRfB >= 0) { fixed[nRfB] = 1; fixedVal[nRfB] = 0.0; V[nRfB] = 0.0; }
        }

        const stampRes = (tA, tB, g) => {
          if (!(g > 0) || !m[tA] || !m[tB]) return;
          const na = netOf[tA], nb = netOf[tB];
          if (na < 0 || nb < 0 || na === nb) return;
          num[na] += g * V[nb]; den[na] += g;
          num[nb] += g * V[na]; den[nb] += g;
        };

        const stampDrop = (tA, tB, g, vf) => {
          if (!(g > 0) || !m[tA] || !m[tB]) return;
          const na = netOf[tA], nb = netOf[tB];
          if (na < 0 || nb < 0 || na === nb) return;
          num[na] += g * (V[nb] + vf); den[na] += g;
          num[nb] += g * (V[na] - vf); den[nb] += g;
        };

        for (let iter = 0; iter < 32; iter++) {
          for (let i = 0; i < nCount; i++) { num[i] = 0; den[i] = 0; }

          // Switches (Morse Key 23-24, Touch Pad 27-28)
          if (morseDown) {
            stampRes(23, 24, 14.0);
            // 1-wire IC convenience contact pull-up ONLY when terminal 24 is left unwired
            if (hasDcWired && m[23] && !m[24]) {
              const n23 = netOf[23];
              if (n23 >= 0 && !fixed[n23]) { num[n23] += 8.0 * 9.0; den[n23] += 8.0; }
            }
          }
          if (touchDown) {
            stampRes(27, 28, 1.8);
            if (hasDcWired && m[27] && !m[28]) {
              const n27 = netOf[27];
              if (n27 >= 0 && !fixed[n27]) { num[n27] += 4.0 * 9.0; den[n27] += 4.0; }
            }
          }

          // CdS Photoresistor LDR (15-16) + LM741 divider pull-up when 15 feeds Pin 3 (31) directly
          stampRes(15, 16, ldrG);
          if (hasDcWired && id === 'lm741' && m[15] && m[31] && netOf[15] === netOf[31] && netOf[15] !== netOf[1]) {
            const n15 = netOf[15];
            if (n15 >= 0 && !fixed[n15]) { num[n15] += 0.9 * 9.0; den[n15] += 0.9; }
          }

          // 1 kΩ Bias / RC Timing Resistor (Spring 12 internally feeds NPN Base 9)
          if (hasResistor1k) {
            const n12 = netOf[12], n9 = netOf[9];
            if (n12 >= 0 && n9 >= 0 && n12 !== n9) {
              num[n12] += gRes1k * V[n9]; den[n12] += gRes1k;
              num[n9] += gRes1k * V[n12]; den[n9] += gRes1k;
            }
          }

          // RF Ferrite Coil (5-6): real tuned RF envelope EMF
          if (hasRfWired) {
            const n5 = netOf[5], n6 = netOf[6];
            if (n5 >= 0 && n6 >= 0 && n5 !== n6) {
              num[n5] += 2.5 * (V[n6] + rfEmf); den[n5] += 2.5;
              num[n6] += 2.5 * (V[n5] - rfEmf); den[n6] += 2.5;
            }
          }

          // Passive Loads: Speaker 8Ω (21-22), High-Z Scope Probe (19-20)
          stampRes(21, 22, 0.65);
          stampRes(19, 20, 0.12);

          // Dual Bipolar LED (25+ / 26−): Green conducts forward (Vf=1.8V), Red conducts reverse (Vf=1.8V)
          if (m[25] && m[26]) {
            const na = netOf[25], nb = netOf[26];
            if (na >= 0 && nb >= 0 && na !== nb) {
              const vd = V[na] - V[nb];
              if (vd > 1.8) stampDrop(25, 26, 0.45, 1.8);
              else if (vd < -1.8) stampDrop(26, 25, 0.45, 1.8);
              else stampRes(25, 26, 0.01); // tiny sub-threshold leakage keeps floating net well-posed
            }
          }

          // Real Transient 100 µF Electrolytic Capacitor (17+ / 18−) Norton companion model
          if (hasCapWired) {
            const na = netOf[17], nb = netOf[18];
            if (na >= 0 && nb >= 0 && na !== nb) {
              num[na] += gCap * (V[nb] + this._vCap); den[na] += gCap;
              num[nb] += gCap * (V[na] - this._vCap); den[nb] += gCap;
            }
          }

          // Silicon Power Rectifier Diode 1N4007 (13 -> 14, Vf = 0.7V)
          if (m[13] && m[14]) {
            const na = netOf[13], nb = netOf[14];
            if (na >= 0 && nb >= 0 && na !== nb && (V[na] - V[nb]) > 0.7) {
              stampDrop(13, 14, 12.0, 0.7);
            }
          }

          // Germanium RF Detector Diode 1N34A (7 -> 8, Vf = 0.3V)
          if (m[7] && m[8]) {
            const na = netOf[7], nb = netOf[8];
            if (na >= 0 && nb >= 0 && na !== nb && (V[na] - V[nb]) > 0.3) {
              stampDrop(7, 8, 10.0, 0.3);
            }
          }

          // NPN Silicon Transistor 2N3904 (9=B, 10=C, 11=E, Vbe = 0.6V, Vce(sat) = 0.15V C0-continuous)
          if (!rcCutoff && m[9] && m[11]) {
            const nB = netOf[9], nE = netOf[11];
            if (nB >= 0 && nE >= 0 && nB !== nE) {
              const vbe = V[nB] - V[nE];
              if (vbe > 0.6) {
                stampDrop(9, 11, gBeActive, 0.6);
                const iB = gBeActive * (vbe - 0.6);
                if (m[10]) {
                  const nC = netOf[10];
                  if (nC >= 0 && nC !== nE && (V[nC] - V[nE]) > 0.15) {
                    stampDrop(10, 11, Math.min(8.0, iB * 14.0), 0.15);
                  }
                }
              }
            }
          }

          // Powered DIP-8 IC Output Pin Voltage Sources (stiff CMOS/TTL drivers)
          if (icPowered && icOutPinA > 0 && m[icOutPinA]) {
            const no = netOf[icOutPinA];
            if (no >= 0 && !fixed[no]) { num[no] += 10.0 * icOutValA; den[no] += 10.0; }
          }
          if (icPowered && icOutPinB > 0 && m[icOutPinB]) {
            const no = netOf[icOutPinB];
            if (no >= 0 && !fixed[no]) { num[no] += 10.0 * icOutValB; den[no] += 10.0; }
          }

          // Damped Jacobi relaxation (alpha=0.50) + 5MΩ floating-net ground reference
          for (let i = 0; i < nCount; i++) {
            if (fixed[i]) { V[i] = fixedVal[i]; continue; }
            if (den[i] > 1e-6) {
              const target = num[i] / (den[i] + 0.0002);
              V[i] = V[i] + 0.50 * (target - V[i]);
            } else {
              V[i] = 0;
            }
          }
        }

        // Evaluate voltage-sensing DIP-8 ICs right after sub-step 0 using fresh solved switch/divider voltages (zero 1-frame lag!)
        if (sub === 0) {
          updateSensedIcFromSolvedNets();
        }

        // Integrate real 100µF capacitor voltage from solved branch current
        if (hasCapWired && !(icPowered && id === 'ne555' && (netOf[17] === pNet(6) || netOf[17] === pNet(2)) && netOf[18] === netOf[2])) {
          const na = netOf[17], nb = netOf[18];
          if (na >= 0 && nb >= 0 && na !== nb) {
            const vDiff = V[na] - V[nb];
            const iCap = gCap * (vDiff - this._vCap);
            this._vCap = Math.max(-15, Math.min(15, this._vCap + (iCap / cEff) * subDt));
          }
        }

        lastVled = (m[25] && m[26]) ? (V[netOf[25]] - V[netOf[26]]) : 0;
        lastVspk = (m[21] && m[22]) ? (V[netOf[21]] - V[netOf[22]]) : 0;
        lastVscope = (m[19] && m[20]) ? (V[netOf[19]] - V[netOf[20]]) : 0;
        lastIbase = (!rcCutoff && m[9] && m[11] && (V[netOf[9]] - V[netOf[11]]) > 0.6) ? gBeActive * (V[netOf[9]] - V[netOf[11]] - 0.6) : 0;
        lastIc = (lastIbase > 0 && m[10] && (V[netOf[10]] - V[netOf[11]]) > 0.15)
          ? Math.min(8.0, lastIbase * 14.0) * (V[netOf[10]] - V[netOf[11]] - 0.15)
          : 0;
        lastIled = Math.abs(lastVled) > 1.8 ? Math.sign(lastVled) * 0.45 * (Math.abs(lastVled) - 1.8) : 0;
        lastIspk = (m[21] && m[22]) ? 0.65 * lastVspk : 0;

        // Push real live oscilloscope sample into the rolling CRT ring buffer
        this._scopeSampleAccum += subDt;
        if (this._scopeSampleAccum >= 0.012) {
          this._scopeSampleAccum = 0;
          const probeSig = (m[19] && m[20])
            ? lastVscope
            : (Math.abs(lastVled) > 0.15 ? lastVled : (Math.abs(lastVspk) > 0.15 ? lastVspk : (icPowered ? icOutValA : 0)));
          let chB = 0;
          if (hasCapWired) chB = this._vCap;
          else if (icPowered && id === 'lm741') chB = dialNorm * 9.0;
          else if (icPowered && (id === '74hc86' || id === '74hc00')) chB = icOutValB;
          this._scopeRing[this._scopeHead] = probeSig;
          this._scopeRingB[this._scopeHead] = chB;
          this._scopeHead = (this._scopeHead + 1) % this._scopeRing.length;
        }
      }

      // Copy solved net voltages to every brass spring 1..36
      for (let t = 1; t <= 36; t++) {
        const n = netOf[t];
        termV[t] = (m[t] && n >= 0 && n < nCount) ? V[n] : 0;
      }

      // Record exact component terminal currents (into jumper-wire network) for KCL wire animation!
      const recordBranch = (tA, tB, iAtoB) => {
        // Current iAtoB flows THROUGH the board component from spring tA to spring tB,
        // so the component draws iAtoB OUT of wire-net at tA (-iAtoB) and pushes +iAtoB INTO wire-net at tB!
        termI[tA] -= iAtoB;
        termI[tB] += iAtoB;
      };
      if (morseDown && m[23] && m[24]) recordBranch(23, 24, 14.0 * (termV[23] - termV[24]));
      if (touchDown && m[27] && m[28]) recordBranch(27, 28, 1.8 * (termV[27] - termV[28]));
      if (m[15] && m[16]) recordBranch(15, 16, ldrG * (termV[15] - termV[16]));
      if (hasResistor1k && m[9]) recordBranch(12, 9, (isRcRelax ? gRcCharge : 1.0) * (termV[12] - termV[9]));
      if (hasRfWired) recordBranch(5, 6, 2.5 * (termV[5] - termV[6] - lastRfEmf));
      if (m[21] && m[22]) recordBranch(21, 22, lastIspk);
      if (m[19] && m[20]) recordBranch(19, 20, 0.12 * lastVscope);
      if (m[25] && m[26] && Math.abs(lastIled) > 0.001) recordBranch(25, 26, lastIled);
      if (m[13] && m[14] && (termV[13] - termV[14]) > 0.7) recordBranch(13, 14, 12.0 * (termV[13] - termV[14] - 0.7));
      if (m[7] && m[8] && (termV[7] - termV[8]) > 0.3) recordBranch(7, 8, 10.0 * (termV[7] - termV[8] - 0.3));
      if (m[9] && m[11] && lastIbase > 0.001) {
        recordBranch(9, 11, lastIbase);
        if (m[10] && lastIc > 0.001) {
          recordBranch(10, 11, lastIc);
        }
      }
      if (hasCapWired) {
        const iCapNow = gCap * ((termV[17] - termV[18]) - this._vCap);
        recordBranch(17, 18, iCapNow);
      }
      if (icPowered && icOutPinA > 0 && m[icOutPinA]) {
        termI[icOutPinA] += 4.0 * (icOutValA - termV[icOutPinA]);
      }
      if (icPowered && icOutPinB > 0 && m[icOutPinB]) {
        termI[icOutPinB] += 4.0 * (icOutValB - termV[icOutPinB]);
      }
      // Supply current balances the sum of all other terminals on its net (KCL conservation)
      if (hasDcWired) {
        let sumPos = 0, sumNeg = 0;
        for (let t = 3; t <= 36; t++) {
          if (netOf[t] === netOf[1]) sumPos += termI[t];
          if (netOf[t] === netOf[2]) sumNeg += termI[t];
        }
        termI[1] = -sumPos;
        termI[2] = -sumNeg;
      } else if (hasAcWired) {
        let sumA = 0, sumB = 0;
        for (let t = 1; t <= 36; t++) {
          if (t === 3 || t === 4) continue;
          if (netOf[t] === netOf[3]) sumA += termI[t];
          if (netOf[t] === netOf[4]) sumB += termI[t];
        }
        termI[3] = -sumA;
        termI[4] = -sumB;
      }

      this._solveWireCurrents();
      this._lastIc = lastIc;

      let waveKind = 'dc';
      if (supplyKind === 'ac') {
        if (hasDiodeWired && hasCapWired) waveKind = 'ac-smooth';
        else if (hasDiodeWired) waveKind = 'ac-half';
        else waveKind = 'ac-sine';
      } else if (icPowered || isRcRelax) {
        waveKind = 'square';
      } else if (hasRfWired) {
        waveKind = 'radio';
      }

      return {
        supplyKind, vLed: lastVled, vSpk: lastVspk, vScope: lastVscope, vCap: this._vCap,
        iBase: lastIbase, iC: lastIc, iLed: lastIled, iSpk: lastIspk, rcOsc: isRcRelax,
        icPowered, icOutA: icOutValA, icOutB: icOutValB, icOutFreq, icInA, icInB, icOpHi,
        tuned, lock, bestSt, bestDist,
        hasRfWired, hasDiode: hasDiodeWired, hasCap: hasCapWired, hasLdr: hasLdrWired, hasNpn: hasNpnWired,
        waveKind
      };
    }

    step(dt) {
      if (!this.engine || !this.engine.vars) return;
      const v = this.engine.vars;
      const safeDt = Math.min(0.05, Math.max(0.004, Number.isFinite(dt) ? dt : 0.016));
      this._elapsed += safeDt;
      const powerOn = Number(v.powerOn !== undefined ? v.powerOn : 1) > 0;
      const acMode = Number(v.acMode || 0) > 0;
      const rawAcFreq = Number(v.acFreq);
      const acFreq = Number.isFinite(rawAcFreq) ? Math.max(10, Math.min(120, rawAcFreq)) : 50;
      const rawTune = Number(v.tuningKhz);
      const tuningKhz = Number.isFinite(rawTune) ? Math.max(530, Math.min(1600, rawTune)) : 990;
      const rawLight = Number(v.lightLevel);
      const lightLevel = Number.isFinite(rawLight) ? Math.max(0, Math.min(100, rawLight)) : 55;
      const morseDown = Number(v.morseDown || 0) > 0;
      const touchDown = Number(v.touchDown || 0) > 0;
      const proj = this.projects[this.projectIdx] || { mode: 'radio', ac: 0 };

      for (let p = 0; p < 8; p++) this._icPinLevels[p] = 0;

      // Always run the unified real nodal & transient physics solver across all 36 brass springs!
      const phys = this._solveCircuitPhysics(safeDt, powerOn, acMode, acFreq, tuningKhz, lightLevel, morseDown, touchDown);

      // Re-evaluate charged-capacitor discharge live path when power is off or battery unclipped
      const capDischarging = !this._isShort && phys.hasCap && Math.abs(this._vCap) > 0.25 &&
        (Math.abs(phys.vLed) > 0.3 || Math.abs(phys.vSpk) > 0.2 || Math.abs(phys.vScope) > 0.2);

      let signal = 0;
      let scopeVal = 0;
      let freqHz = 0;
      let tuned = 0;
      let stationName = 'Off Air';
      let ledRed = 0;
      let ledGreen = 0;
      let oscHz = 440;
      let oscAmp = 0;
      let noiseAmp = 0;
      let waveType = 'sine';
      let effectiveMode = proj.mode;

      const m = this._freeformWiredMask;
      const dialNorm = (tuningKhz - 530) / 1070;

      if (this._isShort) {
        stationName = 'BREAKER TRIPPED (SHORT)';
      } else if (
        (this._freeformActive || capDischarging || (proj.mode === 'nodal' && powerOn && this._circuitReady)) &&
        !(!this._freeformActive && proj.mode !== 'nodal' && powerOn && this._circuitReady)
      ) {
        // Pure Freeform / Custom / Nodal Guided / Capacitor-Discharge Bench driven 100% by solved nodal voltages!
        effectiveMode = 'freeform';
        const vLed = phys.vLed;
        const vSpk = phys.vSpk;
        const vScope = phys.vScope;
        ledGreen = vLed > 1.8 ? Math.min(1, (vLed - 1.8) / 6.2) : 0;
        ledRed = vLed < -1.8 ? Math.min(1, (-vLed - 1.8) / 6.2) : 0;

        const peakV = Math.max(Math.abs(vLed), Math.abs(vSpk), Math.abs(vScope), phys.icPowered ? Math.max(phys.icOutA, phys.icOutB) * 0.7 : 0);
        const readV = Math.abs(vScope) > 0.2 ? vScope : (Math.abs(vLed) > 0.2 ? vLed : vSpk);
        const maxRail = phys.supplyKind === 'ac' ? 12.0 : 9.0;

        if (phys.hasRfWired && (m[21] && m[22])) {
          tuned = phys.tuned;
          oscHz = phys.bestSt ? phys.bestSt.freq : 440;
          oscAmp = phys.lock > 0.45 ? 0.55 * phys.lock : 0.12;
          noiseAmp = Math.max(0.05, (1 - phys.lock) * 0.35);
          stationName = `FREEFORM RF: ${(phys.bestSt && phys.lock > 0.45) ? phys.bestSt.name : 'AM Band Static'}`;
        } else if (Math.abs(vSpk) > 0.35) {
          if (phys.icPowered && phys.icOutFreq > 0) {
            oscHz = phys.icOutFreq; waveType = 'square';
          } else if (phys.hasLdr) {
            oscHz = Math.round(180 + (lightLevel / 100) * 1180); waveType = 'triangle';
          } else if (phys.supplyKind === 'ac') {
            oscHz = acFreq * 2; waveType = phys.hasDiode ? 'sawtooth' : 'sine';
          } else {
            oscHz = Math.round(340 + dialNorm * 620); waveType = 'sine';
          }
          oscAmp = Math.min(0.75, (Math.abs(vSpk) / maxRail) * 0.8);
        }

        signal = Math.min(100, Math.round((peakV / maxRail) * 98));
        scopeVal = Math.max(-96, Math.min(96, (readV / 12.0) * 96));
        freqHz = oscAmp > 0.04 ? Math.round(oscHz) : (phys.supplyKind === 'ac' ? acFreq : 0);

        const parts = [];
        if (phys.supplyKind === 'dc') parts.push('9V');
        else if (phys.supplyKind === 'ac') parts.push('12V~');
        else if (capDischarging) parts.push(`Cap(${this._vCap.toFixed(1)}V)`);
        if (phys.hasRfWired) parts.push('RF');
        if (m[23] && m[24]) parts.push(morseDown ? 'Key[ON]' : 'Key[OPEN]');
        if (m[27] && m[28]) parts.push(touchDown ? 'Touch[ON]' : 'Touch[OPEN]');
        if (phys.hasLdr) parts.push('LDR');
        if (phys.hasDiode) parts.push('Diode');
        if (phys.hasCap) parts.push('100µF');
        if (phys.hasNpn) parts.push('NPN');
        if (phys.icPowered) parts.push(this.activeIcId.toUpperCase());
        if (m[25] && m[26]) parts.push(vLed < -1.8 ? 'LED[RED]' : (vLed > 1.8 ? 'LED[GRN]' : 'LED'));
        if (m[21] && m[22]) parts.push('Spkr');
        if (m[19] && m[20]) parts.push('Scope');
        const chain = parts.join('→') || 'Bench';
        if (!stationName || stationName === 'Off Air') {
          stationName = peakV > 0.35
            ? `LIVE: ${chain} (${readV >= 0 ? '+' : ''}${readV.toFixed(1)}V)`
            : `ARMED: ${chain} — press switch/sensor`;
        }
        this._freeformWaveKind = phys.waveKind;
        this._freeformSummary = peakV > 0.35
          ? `⚡ LIVE CIRCUIT: ${chain} • ${readV >= 0 ? '+' : ''}${readV.toFixed(1)}V${phys.hasCap ? ` • Cap ${this._vCap.toFixed(1)}V` : ''}`
          : `⚡ CIRCUIT READY: ${chain} — hold [M], [T], or adjust CdS Light/Dial!`;
        if (!this.selectedTermId) this.statusMsg = this._freeformSummary;
        if (capDischarging) this._circuitReady = 1;
      } else if (powerOn && this._circuitReady) {
        // Guided Projects #01–#10 — grounded in real solved node voltages, real LED polarity, real capacitor & IC physics!
        const mode = proj.mode;
        if (mode === 'radio') {
          const lock = phys.lock;
          const bestSt = phys.bestSt;
          const bestDist = phys.bestDist;
          const ampPowered = phys.iC > 0.01 && Math.abs(phys.vSpk) > 0.05;
          const lm386Boost = this.activeIcId === 'lm386' && phys.icPowered;
          tuned = ampPowered ? phys.tuned : 0;
          signal = ampPowered ? Math.min(100, Math.round(14 + lock * (lm386Boost ? 86 : 80))) : 0;
          ledGreen = ampPowered ? lock : 0;
          ledRed = ampPowered ? (tuned ? 0 : 0.25) : 0.08;
          if (!ampPowered) {
            stationName = 'NPN Stage Unpowered — Wire Collector 1-10';
            oscAmp = 0; noiseAmp = 0; scopeVal = 0; freqHz = 0;
          } else if (bestSt && lock > 0.45) {
            stationName = (lm386Boost ? '[LM386 +20dB] ' : '') + bestSt.name;
            const stepBeat = Math.floor(this._elapsed * 3.2);
            if (bestSt.pattern === 'pips') {
              const pipOn = (this._elapsed % 1.0) < 0.14;
              oscHz = bestSt.freq;
              oscAmp = pipOn ? ((lm386Boost ? 0.92 : 0.78) * lock) : 0.04;
              scopeVal = (pipOn ? 82 : 12) * lock * Math.sin(this._elapsed * 38);
            } else if (bestSt.pattern === 'beacon') {
              const notes = [440, 554.37, 659.25, 440, 0, 587.33];
              const n = notes[stepBeat % notes.length];
              oscHz = n || 440;
              oscAmp = n ? ((lm386Boost ? 0.8 : 0.64) * lock) : 0.05;
              scopeVal = (n ? 74 : 18) * lock * Math.sin(this._elapsed * 26);
            } else {
              const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99];
              oscHz = notes[stepBeat % notes.length];
              oscAmp = (lm386Boost ? 0.78 : 0.62) * lock;
              scopeVal = 72 * lock * Math.sin(this._elapsed * 22) * (0.6 + 0.4 * Math.sin(this._elapsed * 4.5));
            }
            noiseAmp = Math.max(0.03, (1 - lock) * 0.45);
            freqHz = Math.round(oscHz);
          } else {
            stationName = bestDist < 55 ? 'Heterodyne Whistle…' : 'AM Band Static';
            oscHz = bestDist < 55 ? Math.max(220, 1400 - bestDist * 18) : 340;
            oscAmp = bestDist < 55 ? 0.25 : 0;
            noiseAmp = 0.42;
            scopeVal = (Math.sin(this._elapsed * 73) * 24 + Math.cos(this._elapsed * 129) * 18);
            freqHz = Math.round(tuningKhz);
          }
        } else if (mode === 'morse') {
          // Real nodal polarity & current through Morse Key -> Speaker -> Dual LED!
          const vLed = phys.vLed;
          const vSpk = phys.vSpk;
          const activeKey = Math.abs(vSpk) > 0.35 || Math.abs(vLed) > 1.8;
          ledGreen = vLed > 1.8 ? Math.min(1, (vLed - 1.8) / 4.5) : 0;
          ledRed = vLed < -1.8 ? Math.min(1, (-vLed - 1.8) / 4.5) : (activeKey ? 0.15 : 0.04);
          signal = activeKey ? Math.min(96, Math.round((Math.abs(vSpk) + Math.abs(vLed)) * 10.5)) : 4;
          stationName = activeKey
            ? `TX KEY DOWN (700 Hz CW • LED ${vLed >= 0 ? '+' : ''}${vLed.toFixed(1)}V)`
            : 'Standby — Hold Morse Key [M]';
          freqHz = activeKey ? 700 : 0;
          oscHz = 700;
          oscAmp = Math.abs(vSpk) > 0.35 ? 0.78 : 0;
          scopeVal = Math.max(-96, Math.min(96, ((vLed || vSpk) / 9.0) * 86));
        } else if (mode === 'theremin') {
          // Pitch & speaker drive gated by REAL solved NPN Collector-Emitter current through Speaker 21-22!
          const conducting = phys.iC > 0.05 && Math.abs(phys.vSpk) > 0.15;
          const baseDrive = Math.min(1, phys.iBase / 2.6);
          const pitch = Math.round(180 + baseDrive * 1240);
          stationName = conducting
            ? `CdS Light Pitch: ${pitch} Hz (Ic=${(phys.iC * 4).toFixed(1)}mA • Spkr ${phys.vSpk.toFixed(1)}V)`
            : 'Collector Unpowered — Wire 1-21 & 22-10!';
          signal = conducting ? Math.round(18 + baseDrive * 80) : 0;
          ledGreen = conducting ? baseDrive : 0;
          ledRed = conducting ? (1 - baseDrive) : 0.08;
          freqHz = conducting ? pitch : 0;
          oscHz = pitch;
          oscAmp = conducting ? 0.58 : 0;
          waveType = 'triangle';
          scopeVal = conducting ? 76 * Math.sin(this._elapsed * (10 + baseDrive * 42)) : 0;
        } else if (mode === 'ac-rectifier') {
          // Real transient AC + 1N4007 Diode + 100µF Filter Capacitor nodal voltage across Scope Probe 19–20!
          const vProbe = phys.vScope;
          if (!acMode) {
            stationName = 'Switch Power to AC (~12V) to test!';
            signal = 22;
            scopeVal = 30;
            ledRed = 0.3;
          } else if (this._acStage === 1) {
            stationName = `Raw ${acFreq} Hz AC Sine (${vProbe >= 0 ? '+' : ''}${vProbe.toFixed(1)}V)`;
            signal = Math.min(100, Math.round(50 + (vProbe / 12.0) * 44));
            scopeVal = (vProbe / 12.0) * 88;
            ledRed = Math.max(0, vProbe / 12.0);
            ledGreen = Math.max(0, -vProbe / 12.0);
            oscHz = acFreq * 2; oscAmp = 0.22; freqHz = acFreq;
          } else if (this._acStage === 2) {
            stationName = `Half-Wave Rectified DC (${vProbe.toFixed(1)}V peak)`;
            signal = Math.min(100, Math.round(Math.abs(vProbe / 12.0) * 90));
            scopeVal = (vProbe / 12.0) * 88;
            ledGreen = Math.max(0, vProbe / 11.3);
            ledRed = vProbe < -0.5 ? Math.min(1, -vProbe / 11.3) : 0.08;
            oscHz = acFreq * 2; oscAmp = 0.16; waveType = 'sawtooth'; freqHz = acFreq;
          } else {
            stationName = `Filtered DC: ${this._vCap.toFixed(1)}V (100µF Cap smoothing!)`;
            signal = Math.min(100, Math.round(Math.abs(vProbe / 12.0) * 96));
            scopeVal = (vProbe / 12.0) * 88;
            ledGreen = Math.min(1, Math.max(0, vProbe / 10.5));
            ledRed = 0.05;
            oscHz = acFreq * 2; oscAmp = 0.05; freqHz = acFreq;
          }
        } else if (mode === 'flasher') {
          // Real Backward-Euler 100µF RC Relaxation Oscillator driving Collector LED + Speaker!
          const flashOn = phys.vLed > 1.9 && Math.abs(phys.vSpk) > 0.2 && phys.iC > 0.05;
          stationName = phys.rcOsc
            ? `RC Flasher (${flashOn ? 'PULSE ON' : 'CHARGING'} • Cap ${this._vCap.toFixed(1)}V • Ic=${(phys.iC * 4).toFixed(1)}mA)`
            : 'Wire 100µF Cap (17-9, 18-2) & Collector Load to Oscillate!';
          ledGreen = phys.vLed > 1.9 ? Math.min(1, (phys.vLed - 1.9) / 4.1) : 0;
          ledRed = flashOn ? 0.06 : (phys.hasCap ? Math.min(0.85, Math.max(0.08, this._vCap / 5.8)) : 0.06);
          signal = flashOn
            ? Math.min(96, Math.round((Math.abs(phys.vLed) + Math.abs(phys.vSpk)) * 10.5))
            : Math.round((this._vCap / 9.0) * 35);
          scopeVal = Math.max(-96, Math.min(96, ((phys.vLed || phys.vSpk) / 9.0) * 88));
          oscHz = flashOn ? 780 : 540;
          oscAmp = flashOn ? 0.48 : 0;
          waveType = 'square';
          freqHz = flashOn ? 780 : 0;
        } else if (mode === 'alarm') {
          // Real NPN Collector-Emitter conduction through Speaker (21-22) AND Dual LED (25-26)!
          const triggered = phys.iC > 0.05 && Math.abs(phys.vSpk) > 0.2 && phys.vLed > 1.8;
          const warble = 640 + 260 * Math.sin(this._elapsed * 18);
          stationName = triggered
            ? `🚨 TRIGGERED! (Ic=${(phys.iC * 4).toFixed(1)}mA • Spkr ${phys.vSpk.toFixed(1)}V • LED ${phys.vLed.toFixed(1)}V)`
            : 'Armed — Hold Touch Pad [T]';
          signal = triggered ? 96 : 6;
          ledRed = triggered ? (0.5 + 0.5 * Math.sin(this._elapsed * 24)) : 0.08;
          ledGreen = phys.vLed > 1.8 ? Math.min(1, (phys.vLed - 1.8) / 4.2) : 0;
          scopeVal = triggered ? 86 * Math.sin(this._elapsed * 52) : 0;
          oscHz = warble;
          oscAmp = triggered ? 0.7 : 0;
          waveType = 'sawtooth';
          freqHz = triggered ? Math.round(warble) : 0;
        } else if (mode === 'ic-555') {
          const audioPitch = phys.icOutFreq;
          stationName = audioPitch > 0
            ? `NE555 Pin3=${this._out555 ? '+8.2V' : '0.2V'} • Cap=${this._vCap.toFixed(1)}V (${audioPitch} Hz)`
            : 'NE555 Halted — Tie RST(32-36) & Cap(34-17, 18-2)';
          signal = Math.round((this._vCap / 9.0) * 100);
          scopeVal = this._out555 ? 82 : -76;
          ledGreen = this._out555 ? 1 : 0.06;
          ledRed = this._out555 ? 0.06 : 0.85;
          oscHz = audioPitch || 440;
          oscAmp = (audioPitch > 0 && Math.abs(phys.vSpk) > 0.2) ? 0.52 : 0;
          waveType = 'square';
          freqHz = audioPitch;
        } else if (mode === 'ic-logic') {
          const isXor = this.activeIcId === '74hc86';
          const out1 = phys.icOutA > 3.5 ? 1 : 0;
          const out2 = phys.icOutB > 3.5 ? 1 : 0;
          stationName = isXor
            ? `74HC86 ADDER: ${phys.icInA}+${phys.icInB} = ${out2}${out1}₂ (SUM=${out1} CRY=${out2})`
            : `74HC00 NAND: A=${phys.icInA} B=${phys.icInB} → Y1=${out1} (AND=${out2})`;
          ledGreen = phys.vLed > 1.8 ? Math.min(1, (phys.vLed - 1.8) / 4.5) : 0;
          ledRed = phys.vLed < -1.8 ? 1 : (out2 ? 1 : 0.06);
          signal = out2 ? 95 : (out1 ? 62 : 10);
          scopeVal = out1 ? 78 : -72;
          oscHz = out2 ? 880 : (out1 ? 587.33 : 220);
          oscAmp = (out1 || out2) ? 0.42 : 0;
          waveType = 'square';
          freqHz = Math.round(oscHz);
        } else if (mode === 'ic-counter') {
          const notes = [523.25, 659.25, 783.99, 987.77];
          const stepNote = notes[this._counterStep % 4];
          stationName = `CD4017 STEP Q${this._counterStep} (${Math.round(stepNote)} Hz) • [T]=Reset`;
          signal = 20 + this._counterStep * 25;
          scopeVal = -70 + this._counterStep * 48;
          ledGreen = (this._counterStep % 2 === 0) ? 1 : 0.1;
          ledRed = (this._counterStep % 2 === 1) ? 1 : 0.1;
          oscHz = stepNote;
          oscAmp = 0.52;
          waveType = 'triangle';
          freqHz = Math.round(stepNote);
        } else if (mode === 'ic-opamp') {
          const vIn = this._termV[31] || 0;
          const vRef = dialNorm * 9.0;
          const nightOn = phys.icOpHi;
          stationName = nightOn
            ? `LM741 NIGHT ON! (IN+ ${vIn.toFixed(1)}V > Ref ${vRef.toFixed(1)}V)`
            : `LM741 DAY OFF (IN+ ${vIn.toFixed(1)}V ≤ Ref ${vRef.toFixed(1)}V)`;
          signal = nightOn ? 94 : 12;
          scopeVal = nightOn ? 82 : -70;
          ledGreen = phys.vLed > 1.8 ? Math.min(1, (phys.vLed - 1.8) / 4.5) : 0;
          ledRed = phys.vLed < -1.8 ? 1 : (nightOn ? 0.05 : 0.35);
          oscHz = nightOn ? 659.25 : 330;
          oscAmp = nightOn ? 0.36 : 0;
          waveType = 'sine';
          freqHz = nightOn ? 659 : 0;
        }
      } else {
        stationName = !powerOn ? 'Power Switch OFF' : 'Clip wires to power circuit';
      }

      // 2nd-order damped moving-coil galvanometer spring physics for authentic analogue S-meter needle inertia
      const accel = (signal - this._meterSignal) * 145 - this._meterVel * 14.5;
      this._meterVel += accel * safeDt;
      this._meterSignal = Math.max(0, Math.min(100, this._meterSignal + this._meterVel * safeDt));
      if (Math.abs(signal - this._meterSignal) < 0.08 && Math.abs(this._meterVel) < 0.08) {
        this._meterSignal = signal;
        this._meterVel = 0;
      }

      // Smooth ZIF DIP IC seat-in descent animation
      if (this._icSeatAnim < 1) {
        this._icSeatAnim = Math.min(1, this._icSeatAnim + safeDt * 4.5);
        this._applyIcSeatTransform();
      }

      this._prevMorseDown = morseDown;
      this._signal = this._meterSignal;
      this._scopeVal = scopeVal;
      this._freqHz = freqHz;
      this._tuned = tuned;
      this._stationName = stationName;
      this._ledRed = ledRed;
      this._ledGreen = ledGreen;

      this._updateSpringPhysics(safeDt);
      this._updateHoverProbe(powerOn, acMode);
      this._updateIcPinDots();
      this._updateWireFlowAnimation(safeDt, powerOn, acMode, acFreq);
      this._renderScopeWave(effectiveMode, powerOn || capDischarging, acMode, acFreq, lightLevel, morseDown, touchDown, tuningKhz);
      this._updateAudio(oscHz, oscAmp, noiseAmp, waveType);
      this._syncVars();
    }

    _syncVars() {
      if (!this.engine) return;
      const p = this.prefix;
      const proj = this.projects[this.projectIdx] || { num: 1, title: 'Lab', hint: '', mode: 'radio', ac: 0 };
      const ic = this.icById.get(this.activeIcId) || { id: this.activeIcId, name: this.activeIcId.toUpperCase(), subtitle: '', desc: '' };
      const write = (k, val) => {
        if (typeof this.engine.setVar === 'function') this.engine.setVar(k, val);
        else if (this.engine.vars) this.engine.vars[k] = val;
      };
      write(`${p}ProjectIdx`, this.projectIdx);
      write(`${p}ProjectNum`, proj.num);
      write(`${p}ProjectTitle`, proj.title);
      write(`${p}ProjectHint`, proj.hint);
      write(`${p}ProjectMode`, this._freeformActive ? 'freeform' : proj.mode);
      write(`${p}Freeform`, this._freeformActive);
      write(`${p}WireCount`, this.wires.length);
      write(`${p}MatchedWires`, this._matchedWires);
      write(`${p}RequiredWires`, this._requiredWires);
      write(`${p}CircuitReady`, this._circuitReady);
      write(`${p}Short`, this._isShort);
      write(`${p}AcStage`, this._acStage);
      write(`${p}Signal`, this._signal);
      write(`${p}ScopeVal`, this._scopeVal);
      write(`${p}FreqHz`, this._freqHz);
      write(`${p}Tuned`, this._tuned);
      write(`${p}StationName`, this._stationName);
      write(`${p}LedRed`, this._ledRed);
      write(`${p}LedGreen`, this._ledGreen);
      write(`${p}ViewId`, this.activeViewId);
      write(`${p}ZoomLevel`, Number((800 / Math.max(1, this._vbTarget[2])).toFixed(1)));
      write(`${p}SelectedTerm`, this.selectedTermId);
      write(`${p}HoverInfo`, this._hoverInfo);
      write(`${p}ProbeVolts`, this._probeVolts);
      write(`${p}CapVolts`, Number(this._vCap.toFixed(2)));
      write(`${p}IcId`, ic.id);
      write(`${p}IcName`, ic.name);
      write(`${p}IcSubtitle`, ic.subtitle || '');
      write(`${p}IcDesc`, ic.desc || '');
      write(`${p}CounterStep`, this._counterStep);
      write(`${p}Status`, this._hoverInfo ? `🔍 PROBE: ${this._hoverInfo}` : this.statusMsg);
    }

    reset() {
      this.clearWires();
      this.setView('full');
      this._updateAudio(440, 0, 0, 'sine');
    }

    destroy() {
      if (this._vbAnimId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._vbAnimId);
        this._vbAnimId = 0;
      }
      if (this.stageSvg) {
        this.stageSvg.setAttribute('viewBox', `0 0 ${this._fullW || 800} ${this._fullH || 480}`);
      }
      try {
        if (this._osc) { this._osc.stop(); this._osc.disconnect(); }
        if (this._noiseNode) { this._noiseNode.stop(); this._noiseNode.disconnect(); }
        if (this._audioCtx && typeof this._audioCtx.close === 'function') this._audioCtx.close();
      } catch {}
      this._audioCtx = null;
      this._osc = null;
      this._oscGain = null;
      this._noiseNode = null;
      this._noiseGain = null;
      this._masterGain = null;
      if (this.terminalsRoot) while (this.terminalsRoot.firstChild) this.terminalsRoot.removeChild(this.terminalsRoot.firstChild);
      if (this.wiresRoot) while (this.wiresRoot.firstChild) this.wiresRoot.removeChild(this.wiresRoot.firstChild);
      if (this.icSocketRoot) while (this.icSocketRoot.firstChild) this.icSocketRoot.removeChild(this.icSocketRoot.firstChild);
      if (this.checklistRoot) while (this.checklistRoot.firstChild) this.checklistRoot.removeChild(this.checklistRoot.firstChild);
      this._icPinDots = [];
      this._probeGroup = null;
      this._probeBg = null;
      this._probeText = null;
      this._lastProbeText = '';
      this._wireFlowEls = [];
      this._dragPreviewGroup = null;
      this._dragPreviewShadow = null;
      this._dragPreviewPath = null;
      this._dragPreviewHi = null;
      this._dragPreviewSnap = null;
      this.termDom.clear();
    }
  }

  // ===========================================================================
  // 8. Declarative Isometric 3D Snap-to-Stud Brick Builder (:brick-builder)
  //    - Pure W3C SVG DOM isometric projection with 4-angle camera orbit
  //    - Topological painter's algorithm depth sorting (zero overlap glitches)
  //    - Stud-aware vertical stacking (blocks stacking on studless smooth tiles)
  //    - Structural bond analyzer & animated lateral Shear Stress Test
  // ===========================================================================
  const BRICK_SPECS = Object.freeze({
    '2x4':      Object.freeze({ w: 4, d: 2, h: 3, studs: 8, vol: 4915, clutch: 3.2, label: '2×4 Brick',      smoothTop: false, isSlope: false }),
    '2x2':      Object.freeze({ w: 2, d: 2, h: 3, studs: 4, vol: 2458, clutch: 2.0, label: '2×2 Cube',       smoothTop: false, isSlope: false }),
    '1x2':      Object.freeze({ w: 2, d: 1, h: 3, studs: 2, vol: 1229, clutch: 1.4, label: '1×2 Beam',       smoothTop: false, isSlope: false }),
    'slope':    Object.freeze({ w: 4, d: 2, h: 3, studs: 4, vol: 3277, clutch: 3.2, label: '2×4 Slope 45°',  smoothTop: false, isSlope: true  }),
    'tile':     Object.freeze({ w: 4, d: 2, h: 1, studs: 0, vol: 1638, clutch: 2.8, label: '2×4 Smooth Tile', smoothTop: true,  isSlope: false }),
    'plate2x2': Object.freeze({ w: 2, d: 2, h: 1, studs: 4, vol: 819,  clutch: 2.0, label: '2×2 Plate',      smoothTop: false, isSlope: false })
  });

  const BRICK_PALETTE = Object.freeze({
    red:    Object.freeze({ top: '#f43f5e', left: '#be123c', right: '#9f1239', studTop: '#fb7185', studSide: '#9f1239', rim: '#fda4af' }),
    blue:   Object.freeze({ top: '#3b82f6', left: '#1d4ed8', right: '#1e40af', studTop: '#60a5fa', studSide: '#1e3a8a', rim: '#93c5fd' }),
    yellow: Object.freeze({ top: '#facc15', left: '#ca8a04', right: '#a16207', studTop: '#fde047', studSide: '#854d0e', rim: '#fef08a' }),
    green:  Object.freeze({ top: '#22c55e', left: '#15803d', right: '#166534', studTop: '#4ade80', studSide: '#14532d', rim: '#86efac' }),
    orange: Object.freeze({ top: '#fb923c', left: '#c2410c', right: '#9a3412', studTop: '#fdba74', studSide: '#7c2d12', rim: '#fed7aa' }),
    white:  Object.freeze({ top: '#f8fafc', left: '#cbd5e1', right: '#94a3b8', studTop: '#ffffff', studSide: '#94a3b8', rim: '#ffffff' }),
    black:  Object.freeze({ top: '#475569', left: '#1e293b', right: '#0f172a', studTop: '#64748b', studSide: '#0f172a', rim: '#94a3b8' }),
    cyan:   Object.freeze({ top: '#38bdf8', left: '#0369a1', right: '#075985', studTop: '#7dd3fc', studSide: '#0c4a6e', rim: '#bae6fd' })
  });

  class ASTBrickBuilder {
    constructor(cfg, engine, stageSvg) {
      this.id = String(cfg.id || 'brick_builder_1');
      this.targetSelector = String(cfg.target || '#brick-builder-root');
      this.prefix = String(cfg.prefix || 'bb');
      this.cols = Math.max(4, Math.min(16, Number(cfg.cols) || 8));
      this.rows = Math.max(4, Math.min(16, Number(cfg.rows) || 8));
      this.maxZ = Math.max(6, Math.min(36, Number(cfg.maxZ) || 18));
      this.originX = Number.isFinite(Number(cfg.originX)) ? Number(cfg.originX) : 0;
      this.originY = Number.isFinite(Number(cfg.originY)) ? Number(cfg.originY) : 34;
      this.tileW = Number(cfg.tileW) || 20;
      this.tileH = Number(cfg.tileH) || 10;
      this.layerH = Number(cfg.layerH) || 7.2;
      this.initialPreset = String(cfg.initialPreset || '');
      this.presets = Array.isArray(cfg.presets) ? cfg.presets.map(p => ({
        id: String(p.id || ''),
        label: String(p.label || p.id || ''),
        bricks: Array.isArray(p.bricks) ? p.bricks : []
      })) : [];

      this.engine = engine;
      this.stageSvg = stageSvg;
      this.targetGroup = null;

      this.bricks = [];
      this.undoStack = [];
      this._nextUid = 1;

      this.activeType = '2x4';
      this.activeColor = 'red';
      this.pieceRot = 0; // 0..3 (90 deg steps)
      this.camRot = 0;   // 0..3 (0, 90, 180, 270 deg)
      this.tool = 'place'; // 'place' | 'erase'
      this.activePresetId = '';

      this.hoverCell = null; // { gx, gy, gz, valid, reason }
      this.hoverEraseUid = 0;

      // Structural analysis telemetry
      this.stats = {
        brickCount: 0,
        totalStuds: 0,
        totalVolumeMm3: 0,
        totalClutchN: 0,
        heightPlates: 0,
        heightMm: 0,
        bondScore: 100,
        bondLabel: 'READY',
        seamCount: 0,
        bridgedCount: 0,
        faultX: -1,
        faultAxis: ''
      };
      this.statusMsg = 'Hover the 8×8 baseplate and click to snap bricks! Press [R] to rotate.';

      // Zero-GC animation state
      this._dropUid = 0;
      this._dropTimer = 0;
      this._shearActive = false;
      this._shearTimer = 0;
      this._shearDuration = 1.9;
      this._shearPassed = true;
      this._brickDomMap = new Map();
      this._shearOverlayGroup = null;
      this._shearArrowEl = null;
      this._shearFaultLineEl = null;
      this._shearBadgeEl = null;
      this._baseGroup = null;
      this._bricksGroup = null;
      this._ghostGroup = null;
      this._hitSurface = null;
      this._boundOnMove = null;
      this._boundOnLeave = null;
      this._boundOnContextMenu = null;

      this._mountDom();
      if (this.initialPreset && this.presets.some(p => p.id === this.initialPreset)) {
        this.loadPreset(this.initialPreset, true);
      } else {
        this._analyzeStructure();
        this._renderAll();
        this._syncVars();
      }
    }

    _getSpec(type) {
      return BRICK_SPECS[type] || BRICK_SPECS['2x4'];
    }

    _getPalette(color) {
      return BRICK_PALETTE[color] || BRICK_PALETTE.red;
    }

    _footprint(type, rot) {
      const spec = this._getSpec(type);
      return (rot & 1) ? { w: spec.d, d: spec.w, h: spec.h } : { w: spec.w, d: spec.d, h: spec.h };
    }

    _toViewRect(gx, gy, w, d) {
      const r = this.camRot & 3;
      if (r === 0) return { rx: gx, ry: gy, rw: w, rd: d };
      if (r === 1) return { rx: gy, ry: this.cols - gx - w, rw: d, rd: w };
      if (r === 2) return { rx: this.cols - gx - w, ry: this.rows - gy - d, rw: w, rd: d };
      return { rx: this.rows - gy - d, ry: gx, rw: d, rd: w };
    }

    _viewDims() {
      return (this.camRot & 1) ? { vCols: this.rows, vRows: this.cols } : { vCols: this.cols, vRows: this.rows };
    }

    _iso(vx, vy, vz) {
      const vd = this._viewDims();
      const cx = vx - vd.vCols * 0.5;
      const cy = vy - vd.vRows * 0.5;
      return {
        x: this.originX + (cx - cy) * this.tileW,
        y: this.originY + (cx + cy) * this.tileH - vz * this.layerH
      };
    }

    _screenToWorldAtZ(lx, ly, vz) {
      const vd = this._viewDims();
      const dx = (lx - this.originX) / this.tileW;
      const dy = (ly - this.originY + vz * this.layerH) / this.tileH;
      const cx = (dx + dy) * 0.5;
      const cy = (dy - dx) * 0.5;
      const vx = cx + vd.vCols * 0.5;
      const vy = cy + vd.vRows * 0.5;
      const r = this.camRot & 3;
      if (r === 0) return { wx: vx, wy: vy };
      if (r === 1) return { wx: this.cols - vy, wy: vx };
      if (r === 2) return { wx: this.cols - vx, wy: this.rows - vy };
      return { wx: vy, wy: this.rows - vx };
    }

    _cellHasStudOnBrick(b, cx, cy) {
      const spec = this._getSpec(b.type);
      if (spec.smoothTop) return false;
      if (!spec.isSlope) return true;
      // For 45-degree slope, only the back 1-stud ridge strip has studs
      const lx = cx - b.gx;
      const ly = cy - b.gy;
      const rot = b.rot & 3;
      if (rot === 0) return ly === 0;
      if (rot === 1) return lx === b.w - 1;
      if (rot === 2) return ly === b.d - 1;
      return lx === 0;
    }

    _syncSpatialCache() {
      const bricks = this.bricks;
      const n = bricks.length;
      const firstUid = n > 0 ? bricks[0].uid : 0;
      const lastUid = n > 0 ? bricks[n - 1].uid : 0;
      const midUid = n > 2 ? bricks[n >> 1].uid : 0;
      const cols = this.cols;
      const rows = this.rows;
      const totalCells = cols * rows;
      if (
        this._topZGrid &&
        this._topZGrid.length === totalCells &&
        this._scLen === n &&
        this._scFirstUid === firstUid &&
        this._scLastUid === lastUid &&
        this._scMidUid === midUid
      ) {
        return;
      }
      if (!this._topZGrid || this._topZGrid.length !== totalCells) {
        this._topZGrid = new Uint8Array(totalCells);
        this._topStudGrid = new Uint8Array(totalCells);
      } else {
        this._topZGrid.fill(0);
        this._topStudGrid.fill(0);
      }
      const topZ = this._topZGrid;
      const topStud = this._topStudGrid;
      let zMaskLow = 1; // bit 0 = baseplate z=0
      let zMaxHigh = 0;
      for (let i = 0; i < n; i++) {
        const b = bricks[i];
        const top = b.gz + b.h;
        if (top < 32) zMaskLow |= (1 << top);
        else if (top > zMaxHigh) zMaxHigh = top;
        const yEnd = Math.min(rows, b.gy + b.d);
        const xEnd = Math.min(cols, b.gx + b.w);
        for (let y = Math.max(0, b.gy); y < yEnd; y++) {
          const rowOff = y * cols;
          for (let x = Math.max(0, b.gx); x < xEnd; x++) {
            const idx = rowOff + x;
            if (top > topZ[idx]) {
              topZ[idx] = top;
              topStud[idx] = this._cellHasStudOnBrick(b, x, y) ? 1 : 2; // 1=stud, 2=studless
            } else if (top === topZ[idx] && this._cellHasStudOnBrick(b, x, y)) {
              topStud[idx] = 1;
            }
          }
        }
      }
      this._zMaskLow = zMaskLow >>> 0;
      this._zMaxHigh = zMaxHigh;
      this._scLen = n;
      this._scFirstUid = firstUid;
      this._scLastUid = lastUid;
      this._scMidUid = midUid;
    }

    _findLandingZ(gx, gy, w, d) {
      this._syncSpatialCache();
      const cols = this.cols;
      const topZ = this._topZGrid;
      const topStud = this._topStudGrid;
      let maxZ = 0;
      for (let y = gy; y < gy + d; y++) {
        const rowOff = y * cols;
        for (let x = gx; x < gx + w; x++) {
          const tz = topZ[rowOff + x];
          if (tz > maxZ) maxZ = tz;
        }
      }
      let blockedReason = '';
      if (maxZ > 0) {
        let supportedCells = 0;
        let studlessHit = false;
        for (let y = gy; y < gy + d; y++) {
          const rowOff = y * cols;
          for (let x = gx; x < gx + w; x++) {
            const idx = rowOff + x;
            if (topZ[idx] === maxZ) {
              if (topStud[idx] === 1) supportedCells++;
              else studlessHit = true;
            }
          }
        }
        if (studlessHit && supportedCells === 0) {
          blockedReason = 'Cannot stack on smooth studless surface!';
        } else if (supportedCells === 0) {
          blockedReason = 'No stud support under brick!';
        }
      }
      return { gz: maxZ, blockedReason };
    }

    _resolveHoverPlacement(lx, ly) {
      this._syncSpatialCache();
      const fp = this._footprint(this.activeType, this.pieceRot);
      const cols = this.cols;
      const rows = this.rows;
      const topZ = this._topZGrid;

      let chosenWx = NaN;
      let chosenWy = NaN;

      // Scan elevations > 31 if any exist
      if (this._zMaxHigh >= 32) {
        for (let z = this._zMaxHigh; z >= 32; z--) {
          const wpt = this._screenToWorldAtZ(lx, ly, z);
          const cx = Math.floor(wpt.wx);
          const cy = Math.floor(wpt.wy);
          if (cx >= 0 && cx < cols && cy >= 0 && cy < rows && topZ[cy * cols + cx] === z) {
            chosenWx = wpt.wx;
            chosenWy = wpt.wy;
            break;
          }
        }
      }

      // Single-cycle descending bit scan via Math.clz32 over active elevation bitmask (0 allocations)
      if (!Number.isFinite(chosenWx)) {
        let mask = this._zMaskLow >>> 0;
        while (mask !== 0) {
          const z = 31 - Math.clz32(mask);
          mask = (mask & ~(1 << z)) >>> 0;
          const wpt = this._screenToWorldAtZ(lx, ly, z);
          const cx = Math.floor(wpt.wx);
          const cy = Math.floor(wpt.wy);
          if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
          if (z === 0 || topZ[cy * cols + cx] === z) {
            chosenWx = wpt.wx;
            chosenWy = wpt.wy;
            break;
          }
        }
      }
      if (!Number.isFinite(chosenWx) || !Number.isFinite(chosenWy)) return null;

      const gx = Math.max(0, Math.min(cols - fp.w, Math.floor(chosenWx - fp.w * 0.5 + 0.5)));
      const gy = Math.max(0, Math.min(rows - fp.d, Math.floor(chosenWy - fp.d * 0.5 + 0.5)));
      const land = this._findLandingZ(gx, gy, fp.w, fp.d);
      const tooHigh = (land.gz + fp.h) > this.maxZ;
      const valid = !tooHigh && !land.blockedReason;
      const reason = tooHigh ? 'Maximum build height reached!' : land.blockedReason;
      return { gx, gy, gz: land.gz, w: fp.w, d: fp.d, h: fp.h, valid, reason };
    }

    _mountDom() {
      if (!this.stageSvg || typeof document === 'undefined') return;
      this.targetGroup = this.stageSvg.querySelector(this.targetSelector);
      if (!this.targetGroup) return;
      while (this.targetGroup.firstChild) this.targetGroup.removeChild(this.targetGroup.firstChild);

      // Transparent pointer-capture surface covering the isometric workspace
      this._hitSurface = document.createElementNS(SVG_NS, 'rect');
      this._hitSurface.setAttribute('id', `${this.id}-hit-surface`);
      this._hitSurface.setAttribute('class', 'bb-hit-surface');
      this._hitSurface.setAttribute('data-bb-id', this.id);
      this._hitSurface.setAttribute('x', String(this.originX - 196));
      this._hitSurface.setAttribute('y', String(this.originY - 210));
      this._hitSurface.setAttribute('width', '392');
      this._hitSurface.setAttribute('height', '318');
      this._hitSurface.setAttribute('fill', '#000000');
      this._hitSurface.setAttribute('fill-opacity', '0.001');
      this._hitSurface.setAttribute('pointer-events', 'all');
      this._hitSurface.style.cursor = 'crosshair';
      this.targetGroup.appendChild(this._hitSurface);

      this._baseGroup = document.createElementNS(SVG_NS, 'g');
      this._baseGroup.setAttribute('id', `${this.id}-baseplate`);
      this._baseGroup.setAttribute('pointer-events', 'none');
      this.targetGroup.appendChild(this._baseGroup);

      this._bricksGroup = document.createElementNS(SVG_NS, 'g');
      this._bricksGroup.setAttribute('id', `${this.id}-bricks`);
      this.targetGroup.appendChild(this._bricksGroup);

      this._ghostGroup = document.createElementNS(SVG_NS, 'g');
      this._ghostGroup.setAttribute('id', `${this.id}-ghost`);
      this._ghostGroup.setAttribute('pointer-events', 'none');
      this.targetGroup.appendChild(this._ghostGroup);

      this._shearOverlayGroup = document.createElementNS(SVG_NS, 'g');
      this._shearOverlayGroup.setAttribute('id', `${this.id}-shear-overlay`);
      this._shearOverlayGroup.setAttribute('pointer-events', 'none');
      this._shearOverlayGroup.setAttribute('opacity', '0');
      this.targetGroup.appendChild(this._shearOverlayGroup);
    }

    handleContextMenu(ev, matchedEl) {
      if (this.bricks.length === 0) return { acted: false };
      const hitUid = this._findBrickUidFromEvent(ev) || this._findBrickUidFromNode(matchedEl);
      if (hitUid > 0) {
        const removed = this.removeBrick(hitUid);
        return { acted: removed, removed };
      }
      this.rotatePiece();
      return { acted: true, rotated: true };
    }

    _findBrickUidFromNode(startNode) {
      let node = startNode || null;
      while (node && node !== this.targetGroup) {
        if (node.getAttribute) {
          const uid = Number(node.getAttribute('data-brick-uid'));
          if (Number.isFinite(uid) && uid > 0) return uid;
        }
        node = node.parentNode;
      }
      return 0;
    }

    _eventToLocalPt(ev) {
      if (!ev || !this.targetGroup || typeof this.targetGroup.getScreenCTM !== 'function') return null;
      const ctm = this.targetGroup.getScreenCTM();
      if (!ctm || typeof ctm.inverse !== 'function') return null;
      const inv = ctm.inverse();
      return {
        x: inv.a * ev.clientX + inv.c * ev.clientY + inv.e,
        y: inv.b * ev.clientX + inv.d * ev.clientY + inv.f
      };
    }

    _findBrickUidFromEvent(ev) {
      let node = ev && ev.target ? ev.target : null;
      while (node && node !== this.targetGroup) {
        if (node.getAttribute) {
          const uid = Number(node.getAttribute('data-brick-uid'));
          if (Number.isFinite(uid) && uid > 0) return uid;
        }
        node = node.parentNode;
      }
      return 0;
    }

    _handlePointerMove(ev) {
      if (this._shearActive) return;
      if (this.tool === 'erase') {
        const uid = this._findBrickUidFromEvent(ev);
        if (uid !== this.hoverEraseUid) {
          this.hoverEraseUid = uid;
          this._renderGhost();
        }
        return;
      }
      const pt = this._eventToLocalPt(ev);
      if (!pt) return;
      const next = this._resolveHoverPlacement(pt.x, pt.y);
      const same = (!next && !this.hoverCell) || (next && this.hoverCell &&
        next.gx === this.hoverCell.gx && next.gy === this.hoverCell.gy &&
        next.gz === this.hoverCell.gz && next.valid === this.hoverCell.valid);
      if (!same) {
        this.hoverCell = next;
        this._renderGhost();
      }
    }

    _handlePointerLeave() {
      if (this.hoverCell || this.hoverEraseUid) {
        this.hoverCell = null;
        this.hoverEraseUid = 0;
        this._renderGhost();
      }
    }

    _ensureSortScratch(n, edgeCapNeeded) {
      if (!this._sbCap || this._sbCap < n) {
        const cap = Math.max(32, Math.pow(2, Math.ceil(Math.log2(Math.max(1, n)))));
        this._sbCap = cap;
        this._sbRx = new Int16Array(cap);
        this._sbRy = new Int16Array(cap);
        this._sbRx1 = new Int16Array(cap);
        this._sbRy1 = new Int16Array(cap);
        this._sbZ0 = new Int16Array(cap);
        this._sbZ1 = new Int16Array(cap);
        this._sbUMin = new Int16Array(cap);
        this._sbUMax = new Int16Array(cap);
        this._sbVMin = new Int32Array(cap);
        this._sbVMax = new Int32Array(cap);
        this._sbKey = new Int32Array(cap);
        this._sbSweepKeys = new Int32Array(cap);
        this._sbSweepIdx = new Int32Array(cap);
        this._sbIndeg = new Int32Array(cap);
        this._sbHead = new Int32Array(cap);
        this._sbHeap = new Int32Array(cap);
      }
      const reqEdges = Math.max(64, edgeCapNeeded || (n * 8));
      if (!this._sbEdgeCap || this._sbEdgeCap < reqEdges) {
        const ecap = Math.pow(2, Math.ceil(Math.log2(reqEdges)));
        this._sbEdgeCap = ecap;
        this._sbEdgeTo = new Int32Array(ecap);
        this._sbEdgeNext = new Int32Array(ecap);
      }
    }

    _sortBricks() {
      const bricks = this.bricks;
      const n = bricks.length;
      if (n <= 1) return bricks.slice();

      this._ensureSortScratch(n, n * 12);
      const rxA = this._sbRx, ryA = this._sbRy, rx1A = this._sbRx1, ry1A = this._sbRy1;
      const z0A = this._sbZ0, z1A = this._sbZ1;
      const uMinA = this._sbUMin, uMaxA = this._sbUMax;
      const vMinA = this._sbVMin, vMaxA = this._sbVMax;
      const keyA = this._sbKey, sweepKeys = this._sbSweepKeys, sweepIdx = this._sbSweepIdx;
      const indeg = this._sbIndeg, head = this._sbHead, heap = this._sbHeap;

      const camR = this.camRot & 3;
      const cols = this.cols;
      const rows = this.rows;
      // Pure integer fixed-point vertical projection slope (scale 16: exact, 0 float ops)
      const zScale16 = Math.round((this.layerH * 16) / Math.max(1, this.tileH)) | 0;

      // Pass 1: Zero-allocation SoA view-space transform + integer silhouette bounds + Smi Morton key
      for (let i = 0; i < n; i++) {
        const b = bricks[i];
        let rx, ry, rw, rd;
        if (camR === 0) { rx = b.gx; ry = b.gy; rw = b.w; rd = b.d; }
        else if (camR === 1) { rx = b.gy; ry = cols - b.gx - b.w; rw = b.d; rd = b.w; }
        else if (camR === 2) { rx = cols - b.gx - b.w; ry = rows - b.gy - b.d; rw = b.w; rd = b.d; }
        else { rx = rows - b.gy - b.d; ry = b.gx; rw = b.d; rd = b.w; }
        const rx1 = rx + rw;
        const ry1 = ry + rd;
        const z0 = b.gz;
        const z1 = z0 + b.h;
        rxA[i] = rx; ryA[i] = ry; rx1A[i] = rx1; ry1A[i] = ry1;
        z0A[i] = z0; z1A[i] = z1;
        const uMin = rx - ry1;
        const uMax = rx1 - ry;
        uMinA[i] = uMin;
        uMaxA[i] = uMax;
        vMinA[i] = ((rx + ry) << 4) - z1 * zScale16;
        vMaxA[i] = ((rx1 + ry1) << 4) - z0 * zScale16;
        // 28-bit positive Smi key (never sets bit 31 -> 0 V8 HeapNumber allocations!):
        // z0 (8b) | (rx+ry) (8b) | morton2D(rx,ry) (12b)
        keyA[i] = ((z0 & 0xff) << 20) | (((rx + ry) & 0xff) << 12) | (morton2D(rx, ry) & 0xfff);
        sweepKeys[i] = uMin;
        sweepIdx[i] = i;
        indeg[i] = 0;
        head[i] = -1;
      }

      // Pass 2: Sort by horizontal isometric screen projection uMin & emit sparse CSR occlusion DAG
      sortKeyIdxNet(sweepKeys, sweepIdx, n);
      let edgeTo = this._sbEdgeTo;
      let edgeNext = this._sbEdgeNext;
      let edgeCap = this._sbEdgeCap;
      let edgeCount = 0;

      for (let sa = 0; sa < n; sa++) {
        const i = sweepIdx[sa];
        const aUMax = uMaxA[i];
        const aVMin = vMinA[i];
        const aVMax = vMaxA[i];
        const aRx = rxA[i], aRy = ryA[i], aRx1 = rx1A[i], aRy1 = ry1A[i], aZ0 = z0A[i], aZ1 = z1A[i];

        for (let sb = sa + 1; sb < n; sb++) {
          const j = sweepIdx[sb];
          if (uMinA[j] >= aUMax) break;
          if (vMinA[j] >= aVMax || vMaxA[j] <= aVMin) continue;

          const aBehindC = (aRx1 <= rxA[j]) || (aRy1 <= ryA[j]) || (aZ1 <= z0A[j]);
          const cBehindA = (rx1A[j] <= aRx) || (ry1A[j] <= aRy) || (z1A[j] <= aZ0);

          let from = -1, to = -1;
          if (aBehindC && !cBehindA) { from = i; to = j; }
          else if (cBehindA && !aBehindC) { from = j; to = i; }
          else if (keyA[i] <= keyA[j]) { from = i; to = j; }
          else { from = j; to = i; }

          if (edgeCount >= edgeCap) {
            const nextCap = edgeCap << 1;
            const nTo = new Int32Array(nextCap);
            const nNext = new Int32Array(nextCap);
            nTo.set(edgeTo);
            nNext.set(edgeNext);
            this._sbEdgeTo = edgeTo = nTo;
            this._sbEdgeNext = edgeNext = nNext;
            this._sbEdgeCap = edgeCap = nextCap;
          }
          edgeTo[edgeCount] = to;
          edgeNext[edgeCount] = head[from];
          head[from] = edgeCount++;
          indeg[to]++;
        }
      }

      // Pass 3: Kahn's algorithm with inline zero-allocation binary min-heap keyed by Smi keyA[]
      let heapSize = 0;
      for (let i = 0; i < n; i++) {
        if (indeg[i] === 0) {
          let pos = heapSize++;
          const ki = keyA[i];
          while (pos > 0) {
            const parent = (pos - 1) >> 1;
            const pNode = heap[parent];
            if (keyA[pNode] <= ki) break;
            heap[pos] = pNode;
            pos = parent;
          }
          heap[pos] = i;
        }
      }

      const out = new Array(n);
      let outLen = 0;
      while (heapSize > 0) {
        const u = heap[0];
        const last = heap[--heapSize];
        if (heapSize > 0) {
          const kLast = keyA[last];
          let pos = 0;
          const half = heapSize >> 1;
          while (pos < half) {
            let child = (pos << 1) + 1;
            const right = child + 1;
            if (right < heapSize && keyA[heap[right]] < keyA[heap[child]]) child = right;
            if (kLast <= keyA[heap[child]]) break;
            heap[pos] = heap[child];
            pos = child;
          }
          heap[pos] = last;
        }

        out[outLen++] = bricks[u];
        for (let e = head[u]; e !== -1; e = edgeNext[e]) {
          const v = edgeTo[e];
          if (--indeg[v] === 0) {
            let pos = heapSize++;
            const kv = keyA[v];
            while (pos > 0) {
              const parent = (pos - 1) >> 1;
              const pNode = heap[parent];
              if (keyA[pNode] <= kv) break;
              heap[pos] = pNode;
              pos = parent;
            }
            heap[pos] = v;
          }
        }
      }

      if (outLen < n) {
        for (let i = 0; i < n; i++) if (indeg[i] > 0) out[outLen++] = bricks[i];
      }
      return out;
    }

    _ptsStr(pts) {
      let s = '';
      for (let i = 0; i < pts.length; i++) {
        if (i > 0) s += ' ';
        s += `${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)}`;
      }
      return s;
    }

    _drawStud(parent, vx, vy, vz, pal, isGhost) {
      const c = this._iso(vx + 0.5, vy + 0.5, vz);
      const rx = this.tileW * 0.34;
      const ry = this.tileH * 0.34;
      const sh = this.layerH * 0.42;
      const wall = document.createElementNS(SVG_NS, 'path');
      wall.setAttribute('d', `M ${(c.x - rx).toFixed(1)} ${c.y.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(c.x + rx).toFixed(1)} ${c.y.toFixed(1)} L ${(c.x + rx).toFixed(1)} ${(c.y - sh).toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(c.x - rx).toFixed(1)} ${(c.y - sh).toFixed(1)} Z`);
      wall.setAttribute('fill', pal.studSide);
      if (isGhost) wall.setAttribute('fill-opacity', '0.55');
      parent.appendChild(wall);

      const top = document.createElementNS(SVG_NS, 'ellipse');
      top.setAttribute('cx', c.x.toFixed(1));
      top.setAttribute('cy', (c.y - sh).toFixed(1));
      top.setAttribute('rx', rx.toFixed(1));
      top.setAttribute('ry', ry.toFixed(1));
      top.setAttribute('fill', pal.studTop);
      top.setAttribute('stroke', pal.rim);
      top.setAttribute('stroke-width', '0.6');
      if (isGhost) top.setAttribute('fill-opacity', '0.6');
      parent.appendChild(top);
    }

    _buildBrickElement(b, isGhost, ghostValid) {
      const spec = this._getSpec(b.type);
      const pal = isGhost
        ? (ghostValid
          ? { top: '#38bdf8', left: '#0284c7', right: '#0369a1', studTop: '#7dd3fc', studSide: '#0369a1', rim: '#e0f2fe' }
          : { top: '#ef4444', left: '#b91c1c', right: '#991b1b', studTop: '#f87171', studSide: '#991b1b', rim: '#fecaca' })
        : this._getPalette(b.color);

      const vr = this._toViewRect(b.gx, b.gy, b.w, b.d);
      const x0 = vr.rx, x1 = vr.rx + vr.rw;
      const y0 = vr.ry, y1 = vr.ry + vr.rd;
      const z0 = b.gz, z1 = b.gz + b.h;

      const g = document.createElementNS(SVG_NS, 'g');
      if (!isGhost) {
        g.setAttribute('class', 'bb-placed-brick');
        g.setAttribute('data-brick-uid', String(b.uid));
        g.setAttribute('data-bb-id', this.id);
        g.style.cursor = this.tool === 'erase' ? 'not-allowed' : 'crosshair';
      } else {
        g.setAttribute('opacity', ghostValid ? '0.68' : '0.78');
      }

      const strokeCol = isGhost ? (ghostValid ? '#e0f2fe' : '#fecaca') : '#020617';
      const strokeOp = isGhost ? '0.9' : '0.48';

      // Isometric box corners
      const b00 = this._iso(x0, y0, z0); // back
      const b10 = this._iso(x1, y0, z0); // right
      const b11 = this._iso(x1, y1, z0); // front
      const b01 = this._iso(x0, y1, z0); // left
      const t00 = this._iso(x0, y0, z1);
      const t10 = this._iso(x1, y0, z1);
      const t11 = this._iso(x1, y1, z1);
      const t01 = this._iso(x0, y1, z1);

      const addPoly = (pts, fill, sCol, sOp, sW) => {
        const p = document.createElementNS(SVG_NS, 'polygon');
        p.setAttribute('points', this._ptsStr(pts));
        p.setAttribute('fill', fill);
        p.setAttribute('stroke', sCol || strokeCol);
        p.setAttribute('stroke-opacity', sOp || strokeOp);
        p.setAttribute('stroke-width', sW || '0.95');
        p.setAttribute('stroke-linejoin', 'round');
        if (isGhost) p.setAttribute('stroke-dasharray', '3 2');
        g.appendChild(p);
      };

      if (spec.isSlope) {
        // Compute slope orientation in view space: effRot = (b.rot + camRot) & 3
        // Ridge is 1 stud wide along the high edge, ramp slopes down to lip (z0 + 0.65)
        const effRot = (b.rot + this.camRot) & 3;
        const zLip = z0 + 0.65;
        if (effRot === 0 || effRot === 2) {
          // Ridge along y0 (effRot=0, slopes toward +y front-left) or y1 (effRot=2, slopes toward -y back-right)
          const rY = effRot === 0 ? y0 + 1 : y1 - 1;
          const m0 = this._iso(x0, rY, z1);
          const m1 = this._iso(x1, rY, z1);
          const l0 = this._iso(x0, effRot === 0 ? y1 : y0, zLip);
          const l1 = this._iso(x1, effRot === 0 ? y1 : y0, zLip);
          if (effRot === 0) {
            // Left-front lip, right gable, ramp, top ridge
            addPoly([l0, l1, b11, b01], pal.left);
            addPoly([t10, m1, l1, b11, b10], pal.right);
            addPoly([m0, m1, l1, l0], pal.left, '#ffffff', '0.28', '0.8');
            addPoly([t00, t10, m1, m0], pal.top, '#ffffff', '0.35', '0.85');
          } else {
            // Ridge on front-left (y1), slopes toward back-right (y0)
            addPoly([t01, t11, b11, b01], pal.left);
            addPoly([m1, t11, b11, b10, l1], pal.right);
            addPoly([l0, l1, m1, m0], pal.right, '#ffffff', '0.22', '0.8');
            addPoly([m0, m1, t11, t01], pal.top, '#ffffff', '0.35', '0.85');
          }
        } else {
          // Ridge along x1 (effRot=1) or x0 (effRot=3)
          const rX = effRot === 1 ? x1 - 1 : x0 + 1;
          const m0 = this._iso(rX, y0, z1);
          const m1 = this._iso(rX, y1, z1);
          const l0 = this._iso(effRot === 1 ? x0 : x1, y0, zLip);
          const l1 = this._iso(effRot === 1 ? x0 : x1, y1, zLip);
          if (effRot === 3) {
            // Ridge on back-left (x0), slopes down to front-right (+x)
            addPoly([t01, m1, l1, b11, b01], pal.left);
            addPoly([l0, l1, b11, b10], pal.right);
            addPoly([m0, l0, l1, m1], pal.right, '#ffffff', '0.28', '0.8');
            addPoly([t00, m0, m1, t01], pal.top, '#ffffff', '0.35', '0.85');
          } else {
            // Ridge on front-right (x1), slopes down toward back-left (x0)
            addPoly([l1, m1, t11, b11, b01], pal.left);
            addPoly([t10, t11, b11, b10], pal.right);
            addPoly([l0, m0, m1, l1], pal.left, '#ffffff', '0.22', '0.8');
            addPoly([m0, t10, t11, m1], pal.top, '#ffffff', '0.35', '0.85');
          }
        }
      } else {
        // Standard rectangular prism (brick, plate, or smooth tile)
        addPoly([t01, t11, b11, b01], pal.left);
        addPoly([t11, t10, b10, b11], pal.right);
        addPoly([t00, t10, t11, t01], pal.top, '#ffffff', isGhost ? '0.6' : '0.35', '0.9');

        // Crisp front corner specular highlight
        if (!isGhost) {
          const edge = document.createElementNS(SVG_NS, 'line');
          edge.setAttribute('x1', t11.x.toFixed(1));
          edge.setAttribute('y1', t11.y.toFixed(1));
          edge.setAttribute('x2', b11.x.toFixed(1));
          edge.setAttribute('y2', b11.y.toFixed(1));
          edge.setAttribute('stroke', '#ffffff');
          edge.setAttribute('stroke-opacity', '0.25');
          edge.setAttribute('stroke-width', '1');
          g.appendChild(edge);
        }

        // Smooth tile bevel groove
        if (spec.smoothTop) {
          const inset = 0.14;
          const g00 = this._iso(x0 + inset, y0 + inset, z1);
          const g10 = this._iso(x1 - inset, y0 + inset, z1);
          const g11 = this._iso(x1 - inset, y1 - inset, z1);
          const g01 = this._iso(x0 + inset, y1 - inset, z1);
          addPoly([g00, g10, g11, g01], 'none', '#ffffff', '0.28', '0.75');
        }
      }

      // Draw cylindrical top studs in painter order (back to front)
      if (!spec.smoothTop) {
        for (let vx = x0; vx < x1; vx++) {
          for (let vy = y0; vy < y1; vy++) {
            // Convert view stud cell back to world cell to check slope ridge membership
            const wpt = this._viewCellToWorld(vx, vy);
            if (this._cellHasStudOnBrick(b, wpt.gx, wpt.gy)) {
              this._drawStud(g, vx, vy, z1, pal, isGhost);
            }
          }
        }
      }

      // Highlight brick in red if hovered in Erase mode
      if (!isGhost && this.tool === 'erase' && this.hoverEraseUid === b.uid) {
        addPoly([t00, t10, t11, t01], '#ef4444', '#fecaca', '0.95', '1.8');
        const last = g.lastChild;
        if (last) last.setAttribute('fill-opacity', '0.45');
      }

      return g;
    }

    _viewCellToWorld(vx, vy) {
      const r = this.camRot & 3;
      if (r === 0) return { gx: vx, gy: vy };
      if (r === 1) return { gx: this.cols - 1 - vy, gy: vx };
      if (r === 2) return { gx: this.cols - 1 - vx, gy: this.rows - 1 - vy };
      return { gx: vy, gy: this.rows - 1 - vx };
    }

    _renderBaseplate() {
      if (!this._baseGroup || typeof document === 'undefined') return;
      while (this._baseGroup.firstChild) this._baseGroup.removeChild(this._baseGroup.firstChild);

      const vd = this._viewDims();
      const p00 = this._iso(0, 0, 0);
      const p10 = this._iso(vd.vCols, 0, 0);
      const p11 = this._iso(vd.vCols, vd.vRows, 0);
      const p01 = this._iso(0, vd.vRows, 0);
      const thickness = 9;
      const b10 = { x: p10.x, y: p10.y + thickness };
      const b11 = { x: p11.x, y: p11.y + thickness };
      const b01 = { x: p01.x, y: p01.y + thickness };

      // Cast drop shadow under baseplate
      const sh = document.createElementNS(SVG_NS, 'polygon');
      sh.setAttribute('points', this._ptsStr([
        { x: p00.x, y: p00.y + 14 }, { x: p10.x, y: p10.y + 14 },
        { x: p11.x, y: p11.y + 16 }, { x: p01.x, y: p01.y + 14 }
      ]));
      sh.setAttribute('fill', '#020617');
      sh.setAttribute('fill-opacity', '0.62');
      this._baseGroup.appendChild(sh);

      // Left & Right baseplate edges
      const leftEdge = document.createElementNS(SVG_NS, 'polygon');
      leftEdge.setAttribute('points', this._ptsStr([p01, p11, b11, b01]));
      leftEdge.setAttribute('fill', '#14532d');
      leftEdge.setAttribute('stroke', '#052e16');
      leftEdge.setAttribute('stroke-width', '1');
      this._baseGroup.appendChild(leftEdge);

      const rightEdge = document.createElementNS(SVG_NS, 'polygon');
      rightEdge.setAttribute('points', this._ptsStr([p11, p10, b10, b11]));
      rightEdge.setAttribute('fill', '#166534');
      rightEdge.setAttribute('stroke', '#052e16');
      rightEdge.setAttribute('stroke-width', '1');
      this._baseGroup.appendChild(rightEdge);

      // Top green ABS stud baseplate surface
      const topPlate = document.createElementNS(SVG_NS, 'polygon');
      topPlate.setAttribute('points', this._ptsStr([p00, p10, p11, p01]));
      topPlate.setAttribute('fill', '#15803d');
      topPlate.setAttribute('stroke', '#22c55e');
      topPlate.setAttribute('stroke-opacity', '0.55');
      topPlate.setAttribute('stroke-width', '1.2');
      this._baseGroup.appendChild(topPlate);

      // Subtle stud grid lines & 8x8 baseplate stud nubs
      for (let i = 1; i < vd.vCols; i++) {
        const a = this._iso(i, 0, 0);
        const c = this._iso(i, vd.vRows, 0);
        const ln = document.createElementNS(SVG_NS, 'line');
        ln.setAttribute('x1', a.x.toFixed(1)); ln.setAttribute('y1', a.y.toFixed(1));
        ln.setAttribute('x2', c.x.toFixed(1)); ln.setAttribute('y2', c.y.toFixed(1));
        ln.setAttribute('stroke', '#166534'); ln.setAttribute('stroke-width', '0.75');
        this._baseGroup.appendChild(ln);
      }
      for (let j = 1; j < vd.vRows; j++) {
        const a = this._iso(0, j, 0);
        const c = this._iso(vd.vCols, j, 0);
        const ln = document.createElementNS(SVG_NS, 'line');
        ln.setAttribute('x1', a.x.toFixed(1)); ln.setAttribute('y1', a.y.toFixed(1));
        ln.setAttribute('x2', c.x.toFixed(1)); ln.setAttribute('y2', c.y.toFixed(1));
        ln.setAttribute('stroke', '#166534'); ln.setAttribute('stroke-width', '0.75');
        this._baseGroup.appendChild(ln);
      }

      const rx = (this.tileW * 0.28).toFixed(1);
      const ry = (this.tileH * 0.28).toFixed(1);
      for (let vx = 0; vx < vd.vCols; vx++) {
        for (let vy = 0; vy < vd.vRows; vy++) {
          const pt = this._iso(vx + 0.5, vy + 0.5, 0);
          const stud = document.createElementNS(SVG_NS, 'ellipse');
          stud.setAttribute('cx', pt.x.toFixed(1));
          stud.setAttribute('cy', (pt.y - 1.5).toFixed(1));
          stud.setAttribute('rx', rx);
          stud.setAttribute('ry', ry);
          stud.setAttribute('fill', '#16a34a');
          stud.setAttribute('stroke', '#4ade80');
          stud.setAttribute('stroke-opacity', '0.45');
          stud.setAttribute('stroke-width', '0.6');
          this._baseGroup.appendChild(stud);
        }
      }

      // Compass orientation label at front corner
      const deg = (this.camRot & 3) * 90;
      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', p11.x.toFixed(1));
      lbl.setAttribute('y', (p11.y + 22).toFixed(1));
      lbl.setAttribute('fill', '#64748b');
      lbl.setAttribute('font-size', '8.5');
      lbl.setAttribute('font-weight', '800');
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('font-family', 'ui-monospace, monospace');
      lbl.textContent = `${this.cols}×${this.rows} STUD BASEPLATE • CAM ${deg}°`;
      this._baseGroup.appendChild(lbl);
    }

    _renderBricks() {
      if (!this._bricksGroup || typeof document === 'undefined') return;
      while (this._bricksGroup.firstChild) this._bricksGroup.removeChild(this._bricksGroup.firstChild);
      this._brickDomMap.clear();
      const sorted = this._sortBricks();
      for (let i = 0; i < sorted.length; i++) {
        const b = sorted[i];
        const el = this._buildBrickElement(b, false, true);
        this._bricksGroup.appendChild(el);
        this._brickDomMap.set(b.uid, el);
      }
    }

    _renderGhost() {
      if (!this._ghostGroup || typeof document === 'undefined') return;
      while (this._ghostGroup.firstChild) this._ghostGroup.removeChild(this._ghostGroup.firstChild);
      if (this.tool === 'erase') {
        this._renderBricks(); // refresh red erase hover highlight
        return;
      }
      if (!this.hoverCell) return;
      const ghostBrick = {
        uid: 0,
        type: this.activeType,
        color: this.activeColor,
        gx: this.hoverCell.gx,
        gy: this.hoverCell.gy,
        gz: this.hoverCell.gz,
        w: this.hoverCell.w,
        d: this.hoverCell.d,
        h: this.hoverCell.h,
        rot: this.pieceRot
      };
      this._ghostGroup.appendChild(this._buildBrickElement(ghostBrick, true, this.hoverCell.valid));
    }

    _renderAll() {
      this._renderBaseplate();
      this._renderBricks();
      this._renderGhost();
    }

    // -------------------------------------------------------------------------
    // Structural Bond Analyzer (Interlocking vs Stack-Bond Fault Seams)
    // -------------------------------------------------------------------------
    _analyzeStructure() {
      const n = this.bricks.length;
      if (n === 0) {
        this.stats = {
          brickCount: 0, totalStuds: 0, totalVolumeMm3: 0, totalClutchN: 0,
          heightPlates: 0, heightMm: 0, bondScore: 100, bondLabel: 'EMPTY BASE',
          seamCount: 0, bridgedCount: 0, faultX: -1, faultAxis: ''
        };
        return this.stats;
      }

      let totalVol = 0;
      let totalClutch = 0;
      let maxTopZ = 0;
      let upperCount = 0;
      let bridgedCount = 0;
      let totalSupportRatio = 0;

      // Map top occupied cells per layer for exposed stud count
      const occupiedCellTop = new Map();
      for (let i = 0; i < n; i++) {
        const b = this.bricks[i];
        const spec = this._getSpec(b.type);
        totalVol += spec.vol;
        const top = b.gz + b.h;
        if (top > maxTopZ) maxTopZ = top;

        for (let y = b.gy; y < b.gy + b.d; y++) {
          for (let x = b.gx; x < b.gx + b.w; x++) {
            const k = `${x},${y}`;
            const cur = occupiedCellTop.get(k);
            if (!cur || top > cur.z) {
              occupiedCellTop.set(k, { z: top, hasStud: this._cellHasStudOnBrick(b, x, y) });
            }
          }
        }

        // Support & interlocking bridge analysis
        if (b.gz === 0) {
          totalClutch += spec.clutch;
        } else {
          upperCount++;
          const supportIds = new Set();
          let supportedCells = 0;
          const totalCells = b.w * b.d;
          for (let y = b.gy; y < b.gy + b.d; y++) {
            for (let x = b.gx; x < b.gx + b.w; x++) {
              for (let j = 0; j < n; j++) {
                if (i === j) continue;
                const below = this.bricks[j];
                if (below.gz + below.h === b.gz && x >= below.gx && x < below.gx + below.w && y >= below.gy && y < below.gy + below.d) {
                  supportIds.add(below.uid);
                  supportedCells++;
                  break;
                }
              }
            }
          }
          if (supportIds.size >= 2) bridgedCount++;
          const ratio = totalCells > 0 ? (supportedCells / totalCells) : 0;
          totalSupportRatio += ratio;
          totalClutch += spec.clutch * Math.max(0.25, ratio);
        }
      }

      let exposedStuds = 0;
      for (const entry of occupiedCellTop.values()) {
        if (entry.hasStud) exposedStuds++;
      }

      // Detect continuous vertical fault seams (two adjacent bricks sharing a seam across >=2 courses with no bridging brick)
      const seamLayersX = new Map(); // key "x|y" -> Set(gz)
      const seamLayersY = new Map();
      const bridgedSeamX = new Set(); // key "x|y" where at least one brick spans x-1..x
      const bridgedSeamY = new Set();

      for (let i = 0; i < n; i++) {
        const a = this.bricks[i];
        // Record seams this brick bridges across
        for (let y = a.gy; y < a.gy + a.d; y++) {
          for (let x = a.gx + 1; x < a.gx + a.w; x++) bridgedSeamX.add(`${x}|${y}`);
        }
        for (let x = a.gx; x < a.gx + a.w; x++) {
          for (let y = a.gy + 1; y < a.gy + a.d; y++) bridgedSeamY.add(`${x}|${y}`);
        }
        // Record vertical joints between adjacent same-layer bricks
        for (let j = i + 1; j < n; j++) {
          const c = this.bricks[j];
          if (a.gz !== c.gz) continue;
          // Shared X seam
          if (a.gx + a.w === c.gx || c.gx + c.w === a.gx) {
            const sx = (a.gx + a.w === c.gx) ? c.gx : a.gx;
            const yStart = Math.max(a.gy, c.gy);
            const yEnd = Math.min(a.gy + a.d, c.gy + c.d);
            for (let y = yStart; y < yEnd; y++) {
              const key = `${sx}|${y}`;
              if (!seamLayersX.has(key)) seamLayersX.set(key, new Set());
              seamLayersX.get(key).add(a.gz);
            }
          }
          // Shared Y seam
          if (a.gy + a.d === c.gy || c.gy + c.d === a.gy) {
            const sy = (a.gy + a.d === c.gy) ? c.gy : a.gy;
            const xStart = Math.max(a.gx, c.gx);
            const xEnd = Math.min(a.gx + a.w, c.gx + c.w);
            for (let x = xStart; x < xEnd; x++) {
              const key = `${x}|${sy}`;
              if (!seamLayersY.has(key)) seamLayersY.set(key, new Set());
              seamLayersY.get(key).add(a.gz);
            }
          }
        }
      }

      const faultCoordsX = new Set();
      const faultCoordsY = new Set();
      for (const [key, zSet] of seamLayersX.entries()) {
        if (zSet.size >= 2 && !bridgedSeamX.has(key)) {
          faultCoordsX.add(Number(key.split('|')[0]));
        }
      }
      for (const [key, zSet] of seamLayersY.entries()) {
        if (zSet.size >= 2 && !bridgedSeamY.has(key)) {
          faultCoordsY.add(Number(key.split('|')[1]));
        }
      }

      const seamCount = faultCoordsX.size + faultCoordsY.size;
      let faultX = -1;
      let faultAxis = '';
      if (faultCoordsX.size > 0) {
        faultX = faultCoordsX.values().next().value;
        faultAxis = 'x';
      } else if (faultCoordsY.size > 0) {
        faultX = faultCoordsY.values().next().value;
        faultAxis = 'y';
      }

      let bondScore = 100;
      if (upperCount > 0) {
        const avgSupport = totalSupportRatio / upperCount;
        const bridgeRatio = bridgedCount / upperCount;
        bondScore = Math.round(52 + bridgeRatio * 48 - (1 - avgSupport) * 28 - seamCount * 32);
        bondScore = Math.max(12, Math.min(100, bondScore));
      }

      let bondLabel = 'BASE ANCHORED';
      if (upperCount > 0) {
        if (seamCount > 0 || bondScore < 55) bondLabel = `FAULT SEAM (${seamCount})`;
        else if (bondScore >= 85) bondLabel = 'STRONG INTERLOCK';
        else bondLabel = 'MODERATE BOND';
      }

      this.stats = {
        brickCount: n,
        totalStuds: exposedStuds,
        totalVolumeMm3: Math.round(totalVol),
        totalClutchN: Math.round(totalClutch * 10) / 10,
        heightPlates: maxTopZ,
        heightMm: Math.round(maxTopZ * 3.2 * 10) / 10,
        bondScore,
        bondLabel,
        seamCount,
        bridgedCount,
        faultX,
        faultAxis
      };
      return this.stats;
    }

    _pushUndo() {
      this.undoStack.push(this.bricks.map(b => ({ ...b })));
      if (this.undoStack.length > 40) this.undoStack.shift();
    }

    placeBrick(gx, gy, type, color, rot) {
      const t = BRICK_SPECS[type] ? type : this.activeType;
      const c = BRICK_PALETTE[color] ? color : this.activeColor;
      const r = (typeof rot === 'number' ? rot : this.pieceRot) & 3;
      const fp = this._footprint(t, r);
      const cx = Math.max(0, Math.min(this.cols - fp.w, Math.floor(gx)));
      const cy = Math.max(0, Math.min(this.rows - fp.d, Math.floor(gy)));
      const land = this._findLandingZ(cx, cy, fp.w, fp.d);
      if (land.blockedReason) {
        this.statusMsg = `⚠ ${land.blockedReason}`;
        this._syncVars();
        return { placed: false, reason: land.blockedReason };
      }
      if (land.gz + fp.h > this.maxZ) {
        this.statusMsg = '⚠ Max height reached (18 plates / 57.6 mm).';
        this._syncVars();
        return { placed: false, reason: 'max-height' };
      }
      this._pushUndo();
      this.activePresetId = '';
      const brick = {
        uid: this._nextUid++,
        type: t,
        color: c,
        gx: cx,
        gy: cy,
        gz: land.gz,
        w: fp.w,
        d: fp.d,
        h: fp.h,
        rot: r
      };
      this.bricks.push(brick);
      this._dropUid = brick.uid;
      this._dropTimer = 0.14;
      this._analyzeStructure();
      this.statusMsg = `Snapped ${this._getSpec(t).label} at (${cx},${cy}) • Layer ${land.gz}p (${(land.gz * 3.2).toFixed(1)} mm)`;
      this._renderBricks();
      // Refresh hover cell above newly placed brick
      if (this.hoverCell) {
        const nextLand = this._findLandingZ(this.hoverCell.gx, this.hoverCell.gy, this.hoverCell.w, this.hoverCell.d);
        this.hoverCell = {
          ...this.hoverCell,
          gz: nextLand.gz,
          valid: !nextLand.blockedReason && (nextLand.gz + this.hoverCell.h <= this.maxZ),
          reason: nextLand.blockedReason
        };
      }
      this._renderGhost();
      this._syncVars();
      return { placed: true, brick, stats: this.stats };
    }

    placeAtPointer(svgPt, shiftKey, matchedEl) {
      if (this._shearActive) return { acted: false };
      if (this.tool === 'erase' || shiftKey) {
        let uid = 0;
        if (matchedEl && matchedEl.getAttribute) {
          uid = Number(matchedEl.getAttribute('data-brick-uid')) || 0;
        }
        if (!uid && this.hoverEraseUid) uid = this.hoverEraseUid;
        if (uid > 0) {
          const ok = this.removeBrick(uid);
          return { acted: ok, erased: ok };
        }
        return { acted: false };
      }

      let target = this.hoverCell;
      if (svgPt && this.targetGroup && typeof this.targetGroup.getScreenCTM === 'function') {
        // Compute directly from hoverCell if valid; otherwise convert svgPt using root offset
        if (!target) {
          const lx = svgPt.x - 400;
          const ly = svgPt.y - 260;
          target = this._resolveHoverPlacement(lx, ly);
        }
      }
      if (!target) {
        // Fallback center placement for keyboard / headless clicks
        const fp = this._footprint(this.activeType, this.pieceRot);
        return { acted: true, ...this.placeBrick(Math.floor((this.cols - fp.w) / 2), Math.floor((this.rows - fp.d) / 2)) };
      }
      if (!target.valid) {
        this.statusMsg = `⚠ ${target.reason || 'Cannot place brick here!'}`;
        this._syncVars();
        return { acted: true, placed: false, blocked: true };
      }
      const res = this.placeBrick(target.gx, target.gy, this.activeType, this.activeColor, this.pieceRot);
      return { acted: true, ...res };
    }

    removeBrick(uid) {
      const idx = this.bricks.findIndex(b => b.uid === Number(uid));
      if (idx < 0) return false;
      this._pushUndo();
      this.activePresetId = '';
      const removed = this.bricks.splice(idx, 1)[0];
      if (this.hoverEraseUid === removed.uid) this.hoverEraseUid = 0;
      this._analyzeStructure();
      this.statusMsg = `Removed ${this._getSpec(removed.type).label} • ${this.bricks.length} brick${this.bricks.length === 1 ? '' : 's'} remaining.`;
      this._renderBricks();
      this._renderGhost();
      this._syncVars();
      return true;
    }

    undo() {
      if (this.undoStack.length === 0) {
        this.statusMsg = 'Nothing to undo.';
        this._syncVars();
        return false;
      }
      this.bricks = this.undoStack.pop();
      this.activePresetId = '';
      this._analyzeStructure();
      this.statusMsg = `Undid last step • ${this.bricks.length} brick${this.bricks.length === 1 ? '' : 's'} on baseplate.`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    clear() {
      if (this.bricks.length === 0) return false;
      this._pushUndo();
      this.bricks = [];
      this.activePresetId = '';
      this._shearActive = false;
      this._analyzeStructure();
      this.statusMsg = 'Baseplate cleared! Click any stud to start building.';
      this._renderAll();
      this._syncVars();
      return true;
    }

    setType(type) {
      if (!BRICK_SPECS[type]) return false;
      this.activeType = type;
      this.tool = 'place';
      if (this.engine && typeof this.engine.setVar === 'function') this.engine.setVar('brickType', type);
      this.statusMsg = `Selected ${BRICK_SPECS[type].label} (${BRICK_SPECS[type].studs} studs). Click baseplate to snap!`;
      this._renderGhost();
      this._syncVars();
      return true;
    }

    setColor(color) {
      if (!BRICK_PALETTE[color]) return false;
      this.activeColor = color;
      if (this.engine && typeof this.engine.setVar === 'function') this.engine.setVar('brickColor', color);
      this._renderGhost();
      this._syncVars();
      return true;
    }

    setTool(tool) {
      const next = (tool === 'erase' || (tool === 'toggle' && this.tool !== 'erase')) ? 'erase' : 'place';
      this.tool = next;
      this.hoverCell = null;
      this.hoverEraseUid = 0;
      if (this._hitSurface) this._hitSurface.style.cursor = next === 'erase' ? 'not-allowed' : 'crosshair';
      this.statusMsg = next === 'erase'
        ? 'Eraser active — click any placed brick to remove it.'
        : `Place tool active (${this._getSpec(this.activeType).label}). Click baseplate to snap!`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    rotatePiece() {
      this.pieceRot = (this.pieceRot + 1) & 3;
      this.statusMsg = `Rotated piece to ${this.pieceRot * 90}° (${this._getSpec(this.activeType).label}).`;
      if (this.hoverCell) {
        const fp = this._footprint(this.activeType, this.pieceRot);
        const gx = Math.max(0, Math.min(this.cols - fp.w, this.hoverCell.gx));
        const gy = Math.max(0, Math.min(this.rows - fp.d, this.hoverCell.gy));
        const land = this._findLandingZ(gx, gy, fp.w, fp.d);
        this.hoverCell = { gx, gy, gz: land.gz, w: fp.w, d: fp.d, h: fp.h, valid: !land.blockedReason && land.gz + fp.h <= this.maxZ, reason: land.blockedReason };
      }
      this._renderGhost();
      this._syncVars();
      return true;
    }

    orbitCamera(delta) {
      this.camRot = (this.camRot + (delta >= 0 ? 1 : 3)) & 3;
      this.hoverCell = null;
      this.statusMsg = `Isometric camera orbited to ${this.camRot * 90}°.`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    loadPreset(presetId, silent) {
      const p = this.presets.find(item => item.id === String(presetId || ''));
      if (!p) return false;
      if (!silent && this.bricks.length > 0) this._pushUndo();
      this.bricks = [];
      this._shearActive = false;
      this.activePresetId = p.id;
      for (let i = 0; i < p.bricks.length; i++) {
        const pb = p.bricks[i];
        const fp = this._footprint(pb.type, pb.rot || 0);
        this.bricks.push({
          uid: this._nextUid++,
          type: BRICK_SPECS[pb.type] ? pb.type : '2x4',
          color: BRICK_PALETTE[pb.color] ? pb.color : 'red',
          gx: Number(pb.gx) || 0,
          gy: Number(pb.gy) || 0,
          gz: Number(pb.gz) || 0,
          w: fp.w,
          d: fp.d,
          h: fp.h,
          rot: (Number(pb.rot) || 0) & 3
        });
      }
      this._analyzeStructure();
      this.statusMsg = `Loaded "${p.label}" (${this.bricks.length} bricks) — press ⚡ Shear Test to test bond strength!`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    runShearTest() {
      this._analyzeStructure();
      if (this.bricks.length === 0) {
        this.statusMsg = 'Place at least 2 stacked layers (or load a Wall preset) to run a Shear Test!';
        this._syncVars();
        return { tested: false, passed: false };
      }
      this._shearActive = true;
      this._shearTimer = this._shearDuration;
      this._shearPassed = this.stats.bondScore >= 65;

      if (this._shearPassed) {
        this.statusMsg = `✓ SHEAR TEST PASSED (${this.stats.bondScore}%)! Interlocking clutch tubes distributed the 12 N lateral load.`;
      } else {
        this.statusMsg = `⚡ SHEAR FRACTURE (${this.stats.bondScore}%)! Unbroken vertical stack-bond seam split under 12 N load — stagger joints to reinforce!`;
      }
      this._buildShearOverlay();
      this._syncVars();
      return { tested: true, passed: this._shearPassed, bondScore: this.stats.bondScore, seamCount: this.stats.seamCount };
    }

    _buildShearOverlay() {
      if (!this._shearOverlayGroup || typeof document === 'undefined') return;
      while (this._shearOverlayGroup.firstChild) this._shearOverlayGroup.removeChild(this._shearOverlayGroup.firstChild);

      // Lateral force arrow pushing from upper-left onto the wall
      const arrowG = document.createElementNS(SVG_NS, 'g');
      const aPath = document.createElementNS(SVG_NS, 'path');
      aPath.setAttribute('d', `M ${this.originX - 150} ${this.originY - 78} L ${this.originX - 96} ${this.originY - 52}`);
      aPath.setAttribute('stroke', this._shearPassed ? '#38bdf8' : '#f97316');
      aPath.setAttribute('stroke-width', '4');
      aPath.setAttribute('stroke-linecap', 'round');
      arrowG.appendChild(aPath);

      const aHead = document.createElementNS(SVG_NS, 'polygon');
      aHead.setAttribute('points', `${this.originX - 90},${this.originY - 49} ${this.originX - 104},${this.originY - 62} ${this.originX - 107},${this.originY - 48}`);
      aHead.setAttribute('fill', this._shearPassed ? '#38bdf8' : '#f97316');
      arrowG.appendChild(aHead);

      const aTxt = document.createElementNS(SVG_NS, 'text');
      aTxt.setAttribute('x', String(this.originX - 154));
      aTxt.setAttribute('y', String(this.originY - 86));
      aTxt.setAttribute('fill', this._shearPassed ? '#38bdf8' : '#fb923c');
      aTxt.setAttribute('font-size', '9.5');
      aTxt.setAttribute('font-weight', '800');
      aTxt.setAttribute('font-family', 'ui-monospace, monospace');
      aTxt.textContent = 'F_shear = 12.0 N →';
      arrowG.appendChild(aTxt);
      this._shearOverlayGroup.appendChild(arrowG);

      // Result badge
      const badge = document.createElementNS(SVG_NS, 'g');
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(this.originX - 92));
      rect.setAttribute('y', String(this.originY - 150));
      rect.setAttribute('width', '184');
      rect.setAttribute('height', '22');
      rect.setAttribute('rx', '5');
      rect.setAttribute('fill', this._shearPassed ? '#052e16' : '#450a0a');
      rect.setAttribute('stroke', this._shearPassed ? '#34d399' : '#ef4444');
      rect.setAttribute('stroke-width', '1.4');
      badge.appendChild(rect);

      const bTxt = document.createElementNS(SVG_NS, 'text');
      bTxt.setAttribute('x', String(this.originX));
      bTxt.setAttribute('y', String(this.originY - 135.5));
      bTxt.setAttribute('fill', this._shearPassed ? '#34d399' : '#fca5a5');
      bTxt.setAttribute('font-size', '9.5');
      bTxt.setAttribute('font-weight', '800');
      bTxt.setAttribute('text-anchor', 'middle');
      bTxt.setAttribute('font-family', 'ui-monospace, monospace');
      bTxt.textContent = this._shearPassed
        ? `✓ INTERLOCK HELD (${this.stats.bondScore}%)`
        : `⚡ STACK-SEAM SHEARED (${this.stats.bondScore}%)`;
      badge.appendChild(bTxt);
      this._shearOverlayGroup.appendChild(badge);
      this._shearOverlayGroup.setAttribute('opacity', '1');
    }

    step(dt) {
      // Passively mirror brickType / brickColor changes made via CAD panel or sidebar inputs
      if (this.engine && this.engine.vars) {
        const vt = this.engine.vars.brickType;
        if (vt && BRICK_SPECS[vt] && vt !== this.activeType) {
          this.activeType = vt;
          this._renderGhost();
        }
        const vc = this.engine.vars.brickColor;
        if (vc && BRICK_PALETTE[vc] && vc !== this.activeColor) {
          this.activeColor = vc;
          this._renderGhost();
        }
      }

      // Snap-in drop animation (zero allocations)
      if (this._dropTimer > 0 && this._dropUid > 0) {
        this._dropTimer = Math.max(0, this._dropTimer - dt);
        const el = this._brickDomMap.get(this._dropUid);
        if (el) {
          const frac = this._dropTimer / 0.14;
          const dy = -16 * frac * frac;
          el.setAttribute('transform', dy < -0.1 ? `translate(0 ${dy.toFixed(1)})` : '');
        }
        if (this._dropTimer <= 0) this._dropUid = 0;
      }

      // Animated lateral shear stress test (zero allocations)
      if (this._shearActive) {
        this._shearTimer = Math.max(0, this._shearTimer - dt);
        const elapsed = this._shearDuration - this._shearTimer;
        const p = elapsed / this._shearDuration;
        // Envelope ramps up quickly, holds, then settles smoothly back
        const env = p < 0.2 ? (p / 0.2) : (p < 0.78 ? 1.0 : Math.max(0, (1 - p) / 0.22));
        const vibe = Math.sin(elapsed * 42) * 1.4 * env;

        for (let i = 0; i < this.bricks.length; i++) {
          const b = this.bricks[i];
          const el = this._brickDomMap.get(b.uid);
          if (!el) continue;
          const hFactor = b.gz / 9;
          if (this._shearPassed) {
            const dx = (2.4 * hFactor * env) + vibe * 0.45 * hFactor;
            el.setAttribute('transform', Math.abs(dx) > 0.05 ? `translate(${dx.toFixed(1)} 0)` : '');
          } else {
            // Split apart along detected vertical fault seam
            const side = this.stats.faultAxis === 'y'
              ? (b.gy >= this.stats.faultX ? 1 : -1)
              : (this.stats.faultX >= 0 ? (b.gx >= this.stats.faultX ? 1 : -1) : (b.gx >= 4 ? 1 : -1));
            const sep = side * (b.gz > 0 ? (11.5 * Math.min(1.5, 0.55 + hFactor)) : 2.5) * env;
            const dy = side > 0 && b.gz > 0 ? (4.5 * env) : 0;
            el.setAttribute('transform', `translate(${(sep + vibe).toFixed(1)} ${dy.toFixed(1)})`);
          }
        }

        if (this._shearOverlayGroup) {
          this._shearOverlayGroup.setAttribute('opacity', env.toFixed(2));
        }

        if (this._shearTimer <= 0) {
          this._shearActive = false;
          for (const el of this._brickDomMap.values()) el.removeAttribute('transform');
          if (this._shearOverlayGroup) this._shearOverlayGroup.setAttribute('opacity', '0');
        }
      }
    }

    _syncVars() {
      if (!this.engine) return;
      const p = this.prefix;
      const write = (k, v) => {
        if (typeof this.engine.setVar === 'function') this.engine.setVar(k, v);
        else if (this.engine.vars) this.engine.vars[k] = v;
      };
      const s = this.stats;
      write(`${p}BrickCount`, s.brickCount);
      write(`${p}TotalStuds`, s.totalStuds);
      write(`${p}TotalVolume`, s.totalVolumeMm3);
      write(`${p}TotalClutch`, s.totalClutchN);
      write(`${p}HeightPlates`, s.heightPlates);
      write(`${p}HeightMm`, s.heightMm);
      write(`${p}BondScore`, s.bondScore);
      write(`${p}BondLabel`, s.bondLabel);
      write(`${p}SeamCount`, s.seamCount);
      write(`${p}Tool`, this.tool);
      write(`${p}PieceRot`, this.pieceRot * 90);
      write(`${p}CamRot`, this.camRot * 90);
      write(`${p}Preset`, this.activePresetId);
      write(`${p}Status`, this.statusMsg);
    }

    reset() {
      this._shearActive = false;
      this.camRot = 0;
      this.pieceRot = 0;
      this.tool = 'place';
      this.undoStack = [];
      if (this.initialPreset && this.presets.some(p => p.id === this.initialPreset)) {
        this.loadPreset(this.initialPreset, true);
      } else {
        this.bricks = [];
        this._analyzeStructure();
        this._renderAll();
        this._syncVars();
      }
    }

    destroy() {
      if (this.targetGroup) {
        while (this.targetGroup.firstChild) this.targetGroup.removeChild(this.targetGroup.firstChild);
      }
      this._brickDomMap.clear();
      this._hitSurface = null;
      this._baseGroup = null;
      this._bricksGroup = null;
      this._ghostGroup = null;
      this._shearOverlayGroup = null;
    }
  }

  // ===========================================================================
  // Unified Lazy Arcade / Simulation Runtime Controller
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

      if (Array.isArray(scene.crosswords)) {
        for (let i = 0; i < scene.crosswords.length; i++) {
          const cfg = scene.crosswords[i];
          if (!cfg || !cfg.id) continue;
          this.crosswords.set(String(cfg.id), new ASTCrosswordGrid(cfg, this.engine, this.stageSvg));
        }
      }

      if (Array.isArray(scene.matchBoards)) {
        for (let i = 0; i < scene.matchBoards.length; i++) {
          const cfg = scene.matchBoards[i];
          if (!cfg || !cfg.id) continue;
          this.matchBoards.set(String(cfg.id), new ASTMatchBoard(cfg, this.engine, this.stageSvg));
        }
      }

      if (Array.isArray(scene.circuitLabs)) {
        for (let i = 0; i < scene.circuitLabs.length; i++) {
          const cfg = scene.circuitLabs[i];
          if (!cfg || !cfg.id) continue;
          this.circuitLabs.set(String(cfg.id), new ASTCircuitLab(cfg, this.engine, this.stageSvg));
        }
      }

      if (Array.isArray(scene.brickBuilders)) {
        for (let i = 0; i < scene.brickBuilders.length; i++) {
          const cfg = scene.brickBuilders[i];
          if (!cfg || !cfg.id) continue;
          this.brickBuilders.set(String(cfg.id), new ASTBrickBuilder(cfg, this.engine, this.stageSvg));
        }
      }

      // Mount standalone reusable Silicon Chips (scene.chips / scene.chipWires) for any cartridge
      const _ChipBusCtor = global.ASTChipBus || (typeof window !== 'undefined' ? window.ASTChipBus : null);
      if (_ChipBusCtor && Array.isArray(scene.chips) && scene.chips.length > 0) {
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

  // ===========================================================================
  // 8. Decoupled Gesture Plugin Registration (Crossword, Match-Board, Circuit-Lab)
  // ===========================================================================
  const ARCADE_SKILLS_AST = `(:skills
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
        (:key       :code "Enter"                   :action "puzzle-check"     :grid "{{grid}}")))
    (:skill :id "crossword-puzzle"
      :cw "crossword_1"
      :prefix "cw"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off) (:param-hud :off))
      (:vars
        (:var :name "{{prefix}}ActiveNum"   :val 0)
        (:var :name "{{prefix}}ActiveDir"   :val "ACROSS")
        (:var :name "{{prefix}}ActiveHint"  :val "")
        (:var :name "{{prefix}}ActiveClue"  :val "")
        (:var :name "{{prefix}}ActiveLen"   :val 0)
        (:var :name "{{prefix}}SolvedWords" :val 0)
        (:var :name "{{prefix}}TotalWords"  :val 0)
        (:var :name "{{prefix}}SolvedCells" :val 0)
        (:var :name "{{prefix}}TotalCells"  :val 0)
        (:var :name "{{prefix}}Percent"     :val 0)
        (:var :name "{{prefix}}Complete"    :val 0)
        (:var :name "{{prefix}}HintsUsed"   :val 0)
        (:var :name "{{prefix}}Status"      :val "Tap any white square or clue, then type letters!"))
      (:gestures
        (:clickable :target ".cw-cell"        :action "crossword-select-cell" :grid "{{cw}}" :tone "440")
        (:clickable :target ".cw-clue"        :action "crossword-select-clue" :grid "{{cw}}" :tone "493.88")
        (:clickable :target ".cw-key"         :action "crossword-type"        :grid "{{cw}}" :attr "data-key")
        (:clickable :target "#cw-btn-back"    :action "crossword-backspace"   :grid "{{cw}}")
        (:clickable :target "#cw-btn-dir"     :action "crossword-toggle-dir"  :grid "{{cw}}" :tone "440")
        (:clickable :target "#cw-btn-next"    :action "crossword-next-clue"   :grid "{{cw}}" :delta 1 :tone "493.88")
        (:clickable :target "#cw-btn-check"   :action "crossword-check"       :grid "{{cw}}")
        (:clickable :target "#cw-btn-hint"    :action "crossword-hint"        :grid "{{cw}}")
        (:clickable :target "#cw-btn-reveal"  :action "crossword-reveal"      :grid "{{cw}}")
        (:clickable :target "#cw-btn-reset"   :action "crossword-reset"       :grid "{{cw}}")
        (:clickable :target ".cw-cam-toggle"  :action "crossword-cam-toggle"  :grid "{{cw}}" :tone "440")
        (:clickable :target ".cw-cam-in"      :action "crossword-cam-zoom"    :grid "{{cw}}" :delta 0.2 :tone "523.25")
        (:clickable :target ".cw-cam-out"     :action "crossword-cam-zoom"    :grid "{{cw}}" :delta -0.2 :tone "392")
        (:clickable :target ".cw-clues-prev"  :action "crossword-clues-page"  :grid "{{cw}}" :delta -1 :tone "440")
        (:clickable :target ".cw-clues-next"  :action "crossword-clues-page"  :grid "{{cw}}" :delta 1 :tone "493.88")
        (:clickable :target "#cw-btn-speak"   :speak-var "{{prefix}}ActiveClue" :tone "523.25")
        (:key       :key "[A-Z]"              :action "crossword-type"        :grid "{{cw}}")
        (:key       :code "Backspace"         :action "crossword-backspace"   :grid "{{cw}}")
        (:key       :code "Delete"            :action "crossword-backspace"   :grid "{{cw}}")
        (:key       :code "ArrowUp"           :action "crossword-move"        :grid "{{cw}}" :val "up")
        (:key       :code "ArrowDown"         :action "crossword-move"        :grid "{{cw}}" :val "down")
        (:key       :code "ArrowLeft"         :action "crossword-move"        :grid "{{cw}}" :val "left")
        (:key       :code "ArrowRight"        :action "crossword-move"        :grid "{{cw}}" :val "right")
        (:key       :code "Space"             :action "crossword-toggle-dir"  :grid "{{cw}}" :tone "440")
        (:key       :code "Tab"               :action "crossword-next-clue"   :grid "{{cw}}" :delta 1 :tone "493.88")
        (:key       :code "Enter"             :action "crossword-check"       :grid "{{cw}}")))
    (:skill :id "drag-match"
      :board "match_board_1"
      :prefix "mb"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off) (:param-hud :off))
      (:vars
        (:var :name "{{prefix}}Placed"        :val 0)
        (:var :name "{{prefix}}Correct"       :val 0)
        (:var :name "{{prefix}}Total"         :val 0)
        (:var :name "{{prefix}}Percent"       :val 0)
        (:var :name "{{prefix}}Complete"      :val 0)
        (:var :name "{{prefix}}HintsUsed"     :val 0)
        (:var :name "{{prefix}}Attempts"      :val 0)
        (:var :name "{{prefix}}Selected"      :val "")
        (:var :name "{{prefix}}SelectedLabel" :val "None")
        (:var :name "{{prefix}}SelectedHint"  :val "Drag any label onto its matching zone, or tap a label then tap a zone.")
        (:var :name "{{prefix}}Status"        :val "Drag a label onto a target — or tap a label, then tap a target.")
        (:var :name "{{prefix}}Feedback"      :val ""))
      (:gestures
        (:clickable :target ".mb-item"        :action "match-pick"            :board "{{board}}" :tone "440")
        (:clickable :target ".mb-zone"        :action "match-drop-zone"       :board "{{board}}")
        (:clickable :target "#mb-tray-bg"     :action "match-return-tray"     :board "{{board}}")
        (:clickable :target "#mb-btn-check"   :action "match-check"           :board "{{board}}")
        (:clickable :target "#mb-btn-hint"    :action "match-hint"            :board "{{board}}")
        (:clickable :target "#mb-btn-reveal"  :action "match-reveal"          :board "{{board}}")
        (:clickable :target "#mb-btn-reset"   :action "match-reset"           :board "{{board}}")
        (:clickable :target "#mb-btn-speak"   :speak-var "{{prefix}}SelectedHint" :tone "523.25")
        (:key       :code "Tab"               :action "match-next-item"       :board "{{board}}" :delta 1 :tone "440")
        (:key       :code "ArrowRight"        :action "match-next-zone"       :board "{{board}}" :delta 1 :tone "493.88")
        (:key       :code "ArrowDown"         :action "match-next-zone"       :board "{{board}}" :delta 1 :tone "493.88")
        (:key       :code "ArrowLeft"         :action "match-next-zone"       :board "{{board}}" :delta -1 :tone "493.88")
        (:key       :code "ArrowUp"           :action "match-next-zone"       :board "{{board}}" :delta -1 :tone "493.88")
        (:key       :code "Enter"             :action "match-place-selected"  :board "{{board}}")
        (:key       :code "Space"             :action "match-check"           :board "{{board}}")
        (:key       :code "Backspace"         :action "match-return-tray"     :board "{{board}}")
        (:key       :code "Escape"            :action "match-return-tray"     :board "{{board}}")))
    (:skill :id "electronic-lab"
      :board "lab_150"
      :prefix "cl"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off))
      (:vars
        (:var :name "{{prefix}}ProjectIdx"    :val 0)
        (:var :name "{{prefix}}ProjectNum"    :val 1)
        (:var :name "{{prefix}}ProjectTitle"  :val "AM Crystal & Transistor Radio")
        (:var :name "{{prefix}}ProjectHint"   :val "")
        (:var :name "{{prefix}}ProjectMode"   :val "radio")
        (:var :name "{{prefix}}WireCount"     :val 0)
        (:var :name "{{prefix}}MatchedWires"  :val 0)
        (:var :name "{{prefix}}RequiredWires" :val 6)
        (:var :name "{{prefix}}CircuitReady"  :val 0)
        (:var :name "{{prefix}}Short"         :val 0)
        (:var :name "{{prefix}}AcStage"       :val 0)
        (:var :name "{{prefix}}Signal"        :val 0)
        (:var :name "{{prefix}}ScopeVal"      :val 0)
        (:var :name "{{prefix}}FreqHz"        :val 0)
        (:var :name "{{prefix}}Tuned"         :val 0)
        (:var :name "{{prefix}}StationName"   :val "Off Air")
        (:var :name "{{prefix}}LedRed"        :val 0)
        (:var :name "{{prefix}}LedGreen"      :val 0)
        (:var :name "{{prefix}}ViewId"        :val "full")
        (:var :name "{{prefix}}ZoomLevel"     :val 1)
        (:var :name "{{prefix}}SelectedTerm"  :val "")
        (:var :name "{{prefix}}HoverTerm"     :val "")
        (:var :name "{{prefix}}HoverInfo"     :val "")
        (:var :name "{{prefix}}ProbeVolts"    :val 0)
        (:var :name "{{prefix}}CapVolts"      :val 0)
        (:var :name "{{prefix}}IcId"          :val "ne555")
        (:var :name "{{prefix}}IcName"        :val "NE555")
        (:var :name "{{prefix}}IcSubtitle"    :val "Timer / Osc")
        (:var :name "{{prefix}}IcDesc"        :val "Classic 8-pin RC Timer & Oscillator IC")
        (:var :name "{{prefix}}CounterStep"   :val 0)
        (:var :name "{{prefix}}Status"        :val "Drag or tap two brass springs to clip a jumper wire — hover any spring to probe live voltage!"))
      (:gestures
        (:hoverable :target ".cl-terminal"      :hover-var "{{prefix}}HoverTerm" :from-attr "data-term-id" :leave-val "")
        (:clickable :target ".cl-terminal"      :action "circuit-tap-terminal"  :board "{{board}}")
        (:clickable :target ".cl-wire"          :action "circuit-remove-wire"   :board "{{board}}")
        (:clickable :target ".cl-seq-chip"      :action "circuit-toggle-wire"   :board "{{board}}")
        (:clickable :target ".cl-recipe-chip"   :action "circuit-load-recipe"   :board "{{board}}")
        (:clickable :target ".cl-view-btn"      :action "circuit-zoom"          :board "{{board}}")
        (:clickable :target ".cl-ic-btn"        :action "circuit-select-ic"     :board "{{board}}")
        (:clickable :target "#cl-btn-zoom-in"   :action "circuit-zoom-step"     :board "{{board}}" :delta 1)
        (:clickable :target "#cl-btn-zoom-out"  :action "circuit-zoom-step"     :board "{{board}}" :delta -1)
        (:clickable :target "#cl-btn-zoom-full" :action "circuit-zoom"          :board "{{board}}" :val "full")
        (:clickable :target "#cl-btn-prev-proj" :action "circuit-step-project"  :board "{{board}}" :delta -1)
        (:clickable :target "#cl-btn-next-proj" :action "circuit-step-project"  :board "{{board}}" :delta 1)
        (:clickable :target "#cl-btn-hint"      :action "circuit-hint"          :board "{{board}}")
        (:clickable :target "#cl-btn-autowire"  :action "circuit-autowire"      :board "{{board}}")
        (:clickable :target "#cl-btn-clear"     :action "circuit-clear"         :board "{{board}}")
        (:key       :code "Backspace"           :action "circuit-undo-wire"     :board "{{board}}")
        (:key       :code "Escape"              :action "circuit-zoom"          :board "{{board}}" :val "full")
        (:key       :code "Digit0"              :action "circuit-zoom"          :board "{{board}}" :val "full")))
    (:skill :id "brick-builder"
      :board "brick_studio"
      :prefix "bb"
      :target "#brick-builder-root"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off))
      (:vars
        (:var :name "{{prefix}}BrickCount"   :val 0)
        (:var :name "{{prefix}}TotalStuds"   :val 0)
        (:var :name "{{prefix}}TotalVolume"  :val 0)
        (:var :name "{{prefix}}TotalClutch"  :val 0)
        (:var :name "{{prefix}}HeightPlates" :val 0)
        (:var :name "{{prefix}}HeightMm"     :val 0)
        (:var :name "{{prefix}}BondScore"    :val 100)
        (:var :name "{{prefix}}BondLabel"    :val "READY")
        (:var :name "{{prefix}}SeamCount"    :val 0)
        (:var :name "{{prefix}}Tool"         :val "place")
        (:var :name "{{prefix}}PieceRot"     :val 0)
        (:var :name "{{prefix}}CamRot"       :val 0)
        (:var :name "{{prefix}}Preset"       :val "")
        (:var :name "{{prefix}}Status"       :val "Click the 8×8 baseplate to snap bricks — press [R] to rotate!"))
      (:gestures
        (:hoverable :target "{{target}}"        :action "brick-hover"       :leave-action "brick-leave" :board "{{board}}")
        (:on-context :target "{{target}}"       :action "brick-context"     :board "{{board}}")
        (:clickable :target ".bb-hit-surface"   :action "brick-place"       :board "{{board}}")
        (:clickable :target ".bb-placed-brick"  :action "brick-place"       :board "{{board}}")
        (:clickable :target "#bb-btn-rotate"    :action "brick-rotate"      :board "{{board}}")
        (:clickable :target "#bb-btn-erase"     :action "brick-tool"        :board "{{board}}" :val "toggle")
        (:clickable :target "#bb-btn-undo"      :action "brick-undo"        :board "{{board}}")
        (:clickable :target "#bb-btn-clear"     :action "brick-clear"       :board "{{board}}")
        (:clickable :target "#bb-btn-shear"     :action "brick-shear-test"  :board "{{board}}")
        (:clickable :target "#bb-btn-cam-left"  :action "brick-camera"      :board "{{board}}" :delta -1)
        (:clickable :target "#bb-btn-cam-right" :action "brick-camera"      :board "{{board}}" :delta 1)
        (:clickable :target ".bb-preset-btn"    :action "brick-preset"      :board "{{board}}")
        (:key       :code "KeyR"                :action "brick-rotate"      :board "{{board}}")
        (:key       :code "KeyE"                :action "brick-tool"        :board "{{board}}" :val "toggle")
        (:key       :code "KeyQ"                :action "brick-camera"      :board "{{board}}" :delta -1)
        (:key       :code "KeyW"                :action "brick-camera"      :board "{{board}}" :delta 1)
        (:key       :code "KeyZ"                :action "brick-undo"        :board "{{board}}")
        (:key       :code "KeyT"                :action "brick-shear-test"  :board "{{board}}"))))`;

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

  function _getCl(vm, g, matchedEl) {
    const clId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cl-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getCircuitLab === 'function'
      ? vm.engine.arcade.getCircuitLab(clId) : null;
  }

  function _getBb(vm, g, matchedEl) {
    const bbId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-bb-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getBrickBuilder === 'function'
      ? vm.engine.arcade.getBrickBuilder(bbId) : null;
  }

  const CW_DIR_DELTAS = Object.freeze({ up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] });

  const ARCADE_GESTURE_ACTIONS = {
    'crossword-select-cell': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const r = g.row !== undefined ? g.row : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-row') : -1);
      const c = g.col !== undefined ? g.col : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-col') : -1);
      return cw.selectCell(r, c);
    },
    'crossword-select-clue': function (g, scene, vm, matchedEl, attrVal) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const idx = g.val !== undefined ? g.val : (attrVal !== undefined ? attrVal : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute('data-clue-idx') : -1));
      return cw.selectClue(idx);
    },
    'crossword-type': function (g, scene, vm, matchedEl, attrVal) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const ch = (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-key'))
        || (attrVal !== undefined && attrVal !== '' ? String(attrVal) : '')
        || (g.val !== undefined ? String(g.val) : '')
        || (vm._lastKeyChar || '');
      const res = cw.typeChar(ch);
      if (res && res.changed) {
        if (res.puzzleSolved) {
          vm._playToneSpec('523.25,659.25,783.99,1046.50');
          if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Crossword complete! Brilliant work!');
        } else if (res.wordSolved) vm._playToneSpec('523.25,659.25,783.99');
        else vm._playToneSpec('480');
        return true;
      }
      return false;
    },
    'crossword-backspace': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const ok = cw.backspace();
      if (ok) vm._playToneSpec('280');
      return ok;
    },
    'crossword-move': function (g, scene, vm, matchedEl, attrVal) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const d = CW_DIR_DELTAS[String(g.val || g.dir || attrVal || '').toLowerCase()];
      return d ? cw.moveCursor(d[0], d[1]) : cw.moveCursor(g.dr || 0, g.dc || 0);
    },
    'crossword-toggle-dir': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      return cw ? cw.toggleDir() : false;
    },
    'crossword-next-clue': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      return cw ? cw.nextClue(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'crossword-check': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const res = cw.check();
      if (res) vm._playToneSpec(res.allCorrect ? '523.25,659.25,783.99,1046.50' : (res.wrongCount > 0 ? '220,196' : '523.25,659.25'));
      return true;
    },
    'crossword-hint': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      const res = cw.hint();
      if (res && res.changed) {
        vm._playToneSpec(res.puzzleSolved ? '523.25,659.25,783.99,1046.50' : '587.33,783.99');
        return true;
      }
      return false;
    },
    'crossword-reveal': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      vm._playToneSpec('440,554.37,659.25');
      return cw.revealAll();
    },
    'crossword-reset': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      if (!cw) return false;
      vm._playToneSpec('330,261.63');
      return cw.reset();
    },
    'crossword-cam-toggle': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      return cw ? cw.toggleCameraMode() : false;
    },
    'crossword-cam-zoom': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      return cw ? cw.adjustZoom(typeof g.delta === 'number' ? g.delta : 0.2) : false;
    },
    'crossword-clues-page': function (g, scene, vm, matchedEl) {
      const cw = _getCw(vm, g, matchedEl);
      return cw ? cw.stepCluesPage(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'match-pick': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const itemId = String(g.item || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
      if (!itemId) return false;
      const ptrPt = vm._lastPointerSvgPt;
      const ptrEv = vm._lastPointerEvent;
      if (ptrPt && matchedEl) {
        mb.beginDrag(itemId, ptrPt.x, ptrPt.y);
        vm.isDragging = true;
        vm.dragMode = 'match-board';
        vm.dragTarget = matchedEl;
        vm._activeMatchBoard = mb;
        vm._activeMatchItemId = itemId;
        vm._matchDragStartSvg = { x: ptrPt.x, y: ptrPt.y };
        vm._matchDragMoved = false;
        if (ptrEv && ptrEv.pointerId !== undefined && vm.stageSvg && typeof vm.stageSvg.setPointerCapture === 'function') {
          try { vm.stageSvg.setPointerCapture(ptrEv.pointerId); } catch {}
        }
        return true;
      }
      return mb.cancelDragToggleSelect(itemId);
    },
    'match-drop-zone': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const zoneId = String(g.zone || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-zone-id')) || '').trim();
      if (!zoneId) return false;
      const res = mb.selectOrDropZone(zoneId);
      if (res && res.complete) {
        vm._playToneSpec('523.25,659.25,783.99,1046.50');
        if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Brilliant work! Every label is matched correctly.');
      } else if (res && res.bounced) vm._playToneSpec('220,185');
      else if (res && res.placed) vm._playToneSpec(res.correct ? '587.33,783.99' : '493.88');
      return Boolean(res && res.acted);
    },
    'match-return-tray': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const itemId = String(g.item || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
      const ok = mb.returnItemToTray(itemId);
      if (ok) vm._playToneSpec('330');
      return ok;
    },
    'match-check': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.check();
      if (res) {
        if (res.allCorrect) {
          vm._playToneSpec('523.25,659.25,783.99,1046.50');
          if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Perfect score! All labels are matched accurately.');
        } else if (res.wrongCount > 0) vm._playToneSpec('220,196');
        else vm._playToneSpec('523.25,659.25');
      }
      return true;
    },
    'match-hint': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.hint();
      if (res && res.changed) {
        vm._playToneSpec(res.complete ? '523.25,659.25,783.99,1046.50' : '587.33,783.99');
        return true;
      }
      return false;
    },
    'match-reveal': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      vm._playToneSpec('440,554.37,659.25');
      return mb.reveal();
    },
    'match-reset': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      vm._playToneSpec('330,261.63');
      mb.reset();
      return true;
    },
    'match-next-item': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      return mb ? mb.selectNextItem(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'match-next-zone': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      return mb ? mb.selectNextZone(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'match-place-selected': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.placeSelectedInFocusedZone();
      if (res && typeof res === 'object') {
        if (res.complete) vm._playToneSpec('523.25,659.25,783.99,1046.50');
        else if (res.bounced) vm._playToneSpec('220,185');
        else if (res.placed) vm._playToneSpec('587.33,783.99');
      }
      return Boolean(res);
    },
    'circuit-tap-terminal': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const tid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-term-id')) || '').trim();
      const ptrPt = vm._lastPointerSvgPt;
      const ptrEv = vm._lastPointerEvent;
      // Support both press-and-drag rubber-band wiring AND classic tap-A -> tap-B wiring
      if (ptrPt && matchedEl && typeof cl.beginWireDrag === 'function') {
        cl.beginWireDrag(tid, ptrPt.x, ptrPt.y);
        vm.isDragging = true;
        vm.dragMode = 'circuit-wire';
        vm.dragTarget = matchedEl;
        vm._activeCircuitLab = cl;
        vm._activeCircuitTermId = tid;
        vm._circuitDragStartSvg = { x: ptrPt.x, y: ptrPt.y };
        vm._circuitDragMoved = false;
        if (ptrEv && ptrEv.pointerId !== undefined && vm.stageSvg && typeof vm.stageSvg.setPointerCapture === 'function') {
          try { vm.stageSvg.setPointerCapture(ptrEv.pointerId); } catch {}
        }
        return true;
      }
      const res = cl.tapTerminal(tid);
      if (res && res.short) vm._playToneSpec('196,155');
      else if (res && res.ready) vm._playToneSpec('523.25,659.25,783.99');
      else if (res && res.added) vm._playToneSpec('587.33');
      else if (res && res.removed) vm._playToneSpec('330');
      else if (res && res.selected) vm._playToneSpec('440');
      return Boolean(res && res.acted);
    },
    'circuit-remove-wire': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const key = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-key')) || '').trim();
      const ok = cl.removeWire(key);
      if (ok) vm._playToneSpec('330,261.63');
      return ok;
    },
    'circuit-undo-wire': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.undoLastWire !== 'function') return false;
      const ok = cl.undoLastWire();
      if (ok) vm._playToneSpec('330,261.63');
      return ok;
    },
    'circuit-autowire': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const ok = cl.autoWire();
      if (ok) vm._playToneSpec('440,554.37,659.25,880');
      return ok;
    },
    'circuit-hint': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const res = cl.hintWire();
      if (res && res.changed) {
        vm._playToneSpec(res.ready ? '523.25,659.25,783.99' : '587.33,783.99');
        return true;
      }
      return false;
    },
    'circuit-clear': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      cl.clearWires();
      vm._playToneSpec('330,246.94');
      return true;
    },
    'circuit-step-project': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const delta = typeof g.delta === 'number' ? g.delta : 1;
      cl.selectProject(delta, true);
      vm._playToneSpec(delta >= 0 ? '523.25' : '392');
      return true;
    },
    'circuit-select-project': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const idx = Number(g.val !== undefined ? g.val : (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-project')));
      if (!Number.isFinite(idx)) return false;
      cl.selectProject(idx, false);
      vm._playToneSpec('493.88');
      return true;
    },
    'circuit-zoom': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const vid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-view')) || 'full').trim();
      const ok = cl.setView(vid);
      if (ok) vm._playToneSpec(vid === 'full' ? '392' : '659.25');
      return ok;
    },
    'circuit-zoom-step': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const delta = typeof g.delta === 'number' ? g.delta : 1;
      cl.zoomStep(delta);
      vm._playToneSpec(delta > 0 ? '659.25' : '440');
      return true;
    },
    'circuit-select-ic': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const icId = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-ic-id')) || '').trim();
      if (icId && typeof cl.selectIc === 'function') {
        const ok = cl.selectIc(icId);
        if (ok) vm._playToneSpec('587.33');
        return ok;
      }
      return false;
    },
    'circuit-toggle-wire': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      const a = String((matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-a')) || '').trim();
      const b = String((matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-wire-b')) || '').trim();
      if (a && b && typeof cl.toggleWirePair === 'function') {
        const res = cl.toggleWirePair(a, b);
        if (res && res.short) vm._playToneSpec('196,155');
        else if (res && res.ready) vm._playToneSpec('523.25,659.25,783.99');
        else if (res && res.added) vm._playToneSpec('587.33,783.99');
        else if (res && res.removed) vm._playToneSpec('330,261.63');
        return Boolean(res && res.acted);
      }
      return false;
    },
    'circuit-load-recipe': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.loadFreeformRecipe !== 'function') return false;
      const rid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-recipe-id')) || '').trim();
      const ok = cl.loadFreeformRecipe(rid);
      if (ok) vm._playToneSpec('440,554.37,659.25,880');
      return ok;
    },
    'brick-hover': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb._handlePointerMove(vm._lastPointerEvent);
      return true;
    },
    'brick-leave': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb._handlePointerLeave();
      return true;
    },
    'brick-context': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const res = bb.handleContextMenu(vm._lastPointerEvent, matchedEl);
      if (res && res.removed) vm._playToneSpec('330,246.94');
      else if (res && res.rotated) vm._playToneSpec('523.25');
      return Boolean(res && res.acted);
    },
    'brick-place': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ev = vm._lastPointerEvent;
      const res = bb.placeAtPointer(vm._lastPointerSvgPt, Boolean(ev && ev.shiftKey), matchedEl);
      if (res && res.placed) vm._playToneSpec('587.33,880');
      else if (res && res.erased) vm._playToneSpec('330,246.94');
      else if (res && res.blocked) vm._playToneSpec('220,185');
      return Boolean(res && res.acted);
    },
    'brick-rotate': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.rotatePiece();
      vm._playToneSpec('523.25');
      return true;
    },
    'brick-tool': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.setTool(String(g.val || 'toggle'));
      vm._playToneSpec(bb.tool === 'erase' ? '311.13' : '493.88');
      return true;
    },
    'brick-camera': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.orbitCamera(typeof g.delta === 'number' ? g.delta : 1);
      vm._playToneSpec('440');
      return true;
    },
    'brick-undo': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ok = bb.undo();
      if (ok) vm._playToneSpec('392,329.63');
      return ok;
    },
    'brick-clear': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ok = bb.clear();
      if (ok) vm._playToneSpec('329.63,246.94');
      return ok;
    },
    'brick-preset': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const pid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-preset')) || '').trim();
      const ok = bb.loadPreset(pid);
      if (ok) vm._playToneSpec('440,554.37,659.25');
      return ok;
    },
    'brick-shear-test': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const res = bb.runShearTest();
      if (res && res.tested) {
        vm._playToneSpec(res.passed ? '523.25,659.25,783.99,1046.50' : '220,185,146.83');
      } else {
        vm._playToneSpec('261.63');
      }
      return Boolean(res && res.tested);
    },

    // Unified Polymorphic Puzzle Actions (single clean verb family for Crossword, Match-Board, Word Search & Sudoku)
    'puzzle-select': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-select-cell'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-pick'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-move': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-move'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) {
        const dir = String(g.val || attrVal || 'right').toLowerCase();
        return ARCADE_GESTURE_ACTIONS['match-next-zone'](
          Object.assign({}, g, { delta: (dir === 'left' || dir === 'up') ? -1 : 1 }),
          scene, vm, matchedEl, attrVal
        );
      }
      return false;
    },
    'puzzle-input': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-type'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-backspace': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-backspace'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-return-tray'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-check': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-check'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-check'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-hint': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-hint'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-hint'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-reveal': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-reveal'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-reveal'](g, scene, vm, matchedEl, attrVal);
      return false;
    },
    'puzzle-reset': function (g, scene, vm, matchedEl, attrVal) {
      if (_getCw(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['crossword-reset'](g, scene, vm, matchedEl, attrVal);
      if (_getMb(vm, g, matchedEl)) return ARCADE_GESTURE_ACTIONS['match-reset'](g, scene, vm, matchedEl, attrVal);
      return false;
    }
  };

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

  const MATCH_BOARD_DRAG_HANDLER = createTapOrDragMode({
    getActive: (vm) => vm._activeMatchBoard,
    getStartSvg: (vm) => vm._matchDragStartSvg,
    getMoved: (vm) => Boolean(vm._matchDragMoved),
    setMoved: (vm, v) => { vm._matchDragMoved = v; },
    onDragMove: (mb, svgPt) => { mb.moveDrag(svgPt.x, svgPt.y); },
    takeState: (vm) => {
      const state = { itemId: vm._activeMatchItemId, wasMoved: Boolean(vm._matchDragMoved) };
      vm._activeMatchBoard = null;
      vm._activeMatchItemId = null;
      vm._matchDragMoved = false;
      vm._matchDragStartSvg = null;
      return state;
    },
    onDragEnd: (mb, upPt, _state, vm) => {
      const res = mb.endDrag(upPt ? upPt.x : NaN, upPt ? upPt.y : NaN);
      if (res && res.complete) {
        vm._playToneSpec('523.25,659.25,783.99,1046.50');
        if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Brilliant work! Every label is matched correctly.');
      } else if (res && res.bounced) vm._playToneSpec('220,185');
      else if (res && res.placed) vm._playToneSpec(res.correct ? '587.33,783.99' : '493.88');
      else vm._playToneSpec('330');
    },
    onTap: (mb, state) => { mb.cancelDragToggleSelect(state.itemId); }
  });

  const CIRCUIT_WIRE_DRAG_HANDLER = createTapOrDragMode({
    getActive: (vm) => vm._activeCircuitLab,
    getStartSvg: (vm) => vm._circuitDragStartSvg,
    getMoved: (vm) => Boolean(vm._circuitDragMoved),
    setMoved: (vm, v) => { vm._circuitDragMoved = v; },
    onDragMove: (cl, svgPt) => {
      if (typeof cl.moveWireDrag === 'function') cl.moveWireDrag(svgPt.x, svgPt.y);
    },
    takeState: (vm) => {
      const state = { termId: vm._activeCircuitTermId, wasMoved: Boolean(vm._circuitDragMoved) };
      vm._activeCircuitLab = null;
      vm._activeCircuitTermId = null;
      vm._circuitDragMoved = false;
      vm._circuitDragStartSvg = null;
      return state;
    },
    onDragEnd: (cl, upPt, _state, vm) => {
      const res = typeof cl.endWireDrag === 'function' ? cl.endWireDrag(upPt ? upPt.x : NaN, upPt ? upPt.y : NaN) : null;
      if (res && res.short) vm._playToneSpec('196,155');
      else if (res && res.ready) vm._playToneSpec('523.25,659.25,783.99');
      else if (res && res.added) vm._playToneSpec('587.33');
      else if (res && res.removed) vm._playToneSpec('330');
      else if (res && res.selected) vm._playToneSpec('440');
    },
    onTap: (cl, state, vm) => {
      if (typeof cl.cancelWireDrag === 'function') cl.cancelWireDrag();
      const res = cl.tapTerminal(state.termId);
      if (res && res.short) vm._playToneSpec('196,155');
      else if (res && res.ready) vm._playToneSpec('523.25,659.25,783.99');
      else if (res && res.added) vm._playToneSpec('587.33');
      else if (res && res.removed) vm._playToneSpec('330');
      else if (res && res.selected) vm._playToneSpec('440');
    }
  });

  ASTArcadeRuntime.createTapOrDragMode = createTapOrDragMode;
  ASTArcadeRuntime.spatialKernel = Object.freeze({
    morton2D,
    floatToSmiKey,
    sortKeyIdxNet
  });

  ASTArcadeRuntime.ARCADE_SKILLS_AST = ARCADE_SKILLS_AST;
  ASTArcadeRuntime.registerWithGestures = function (gesturesTarget) {
    const target = gesturesTarget || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!target) return false;
    if (typeof target.registerAction === 'function') {
      for (const [name, fn] of Object.entries(ARCADE_GESTURE_ACTIONS)) {
        target.registerAction(name, fn);
      }
    }
    if (typeof target.registerDragMode === 'function') {
      target.registerDragMode('match-board', MATCH_BOARD_DRAG_HANDLER);
      target.registerDragMode('circuit-wire', CIRCUIT_WIRE_DRAG_HANDLER);
    }
    if (typeof target.registerSkillsAst === 'function') {
      target.registerSkillsAst(ARCADE_SKILLS_AST);
    }
    return true;
  };

  // Auto-register when ASTDirectGestureSubsystem is already loaded
  ASTArcadeRuntime.registerWithGestures();

  global.ASTArcadeRuntime = ASTArcadeRuntime;
  global.ASTEntityPool = ASTEntityPool;
  global.ASTTileGrid = ASTTileGrid;
  global.ASTClipTimeline = ASTClipTimeline;
  global.ASTCrosswordGrid = ASTCrosswordGrid;
  global.ASTMatchBoard = ASTMatchBoard;
  global.ASTCircuitLab = ASTCircuitLab;
  global.ASTBrickBuilder = ASTBrickBuilder;

  if (typeof window !== 'undefined') {
    window.ASTArcadeRuntime = ASTArcadeRuntime;
    window.ASTEntityPool = ASTEntityPool;
    window.ASTTileGrid = ASTTileGrid;
    window.ASTClipTimeline = ASTClipTimeline;
    window.ASTCrosswordGrid = ASTCrosswordGrid;
    window.ASTMatchBoard = ASTMatchBoard;
    window.ASTCircuitLab = ASTCircuitLab;
    window.ASTBrickBuilder = ASTBrickBuilder;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTArcadeRuntime, ASTEntityPool, ASTTileGrid, ASTClipTimeline, ASTCrosswordGrid, ASTMatchBoard, ASTCircuitLab, ASTBrickBuilder };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
