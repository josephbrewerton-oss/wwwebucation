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

    // Case A: Pool vs Pool
    if (rule.b && runtime.pools.has(rule.b)) {
      const poolB = runtime.pools.get(rule.b);
      if (!poolB || poolB.activeCount === 0) return;
      const samePool = poolA === poolB;
      const capA = poolA.capacity;
      const capB = poolB.capacity;
      const actA = poolA.active, xA = poolA.x, yA = poolA.y, rA = poolA.r, wA = poolA.w, hA = poolA.h;
      const actB = poolB.active, xB = poolB.x, yB = poolB.y, rB = poolB.r, wB = poolB.w, hB = poolB.h;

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

      if (this.interactive && typeof parent.addEventListener === 'function') {
        this._onClickBound = (e) => {
          const target = e && e.target;
          if (!target || typeof target.getAttribute !== 'function') return;
          const c = parseInt(target.getAttribute('data-col'), 10);
          const r = parseInt(target.getAttribute('data-row'), 10);
          if (Number.isFinite(c) && Number.isFinite(r)) {
            this.toggleCell(c, r);
          }
        };
        parent.addEventListener('pointerdown', this._onClickBound);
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
      if (this._onClickBound && this.containerEl && typeof this.containerEl.removeEventListener === 'function') {
        this.containerEl.removeEventListener('pointerdown', this._onClickBound);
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
      this.cols = Math.max(maxC, Math.min(24, Math.trunc(_toNum(config.cols, maxC))));
      this.rows = Math.max(maxR, Math.min(24, Math.trunc(_toNum(config.rows, maxR))));
      this.count = this.cols * this.rows;
      this.cellSize = Math.max(18, _toNum(config.cellSize, 36));
      this.originX = _toNum(config.x, 28);
      this.originY = _toNum(config.y, 88);
      this.gap = Math.max(0, _toNum(config.gap, 2));
      this.rx = Math.max(0, _toNum(config.rx, 5));

      this.solution = new Array(this.count).fill('');
      this.entered = new Array(this.count).fill('');
      this.cellStatus = new Uint8Array(this.count); // 0=neutral, 1=correct, 2=wrong, 3=hinted
      this.clueNums = new Int16Array(this.count);
      this.acrossClueAt = new Int16Array(this.count).fill(-1);
      this.downClueAt = new Int16Array(this.count).fill(-1);
      this.clueSolved = new Uint8Array(this.clues.length);

      for (let i = 0; i < this.clues.length; i++) {
        const cl = this.clues[i];
        const startIdx = cl.row * this.cols + cl.col;
        if (startIdx >= 0 && startIdx < this.count && this.clueNums[startIdx] === 0) {
          this.clueNums[startIdx] = cl.num;
        }
        for (let k = 0; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
          const idx = r * this.cols + c;
          this.solution[idx] = cl.answer.charAt(k);
          if (cl.dir === 'across') this.acrossClueAt[idx] = i;
          else this.downClueAt[idx] = i;
        }
      }

      this.totalCells = 0;
      for (let i = 0; i < this.count; i++) {
        if (this.solution[i]) this.totalCells++;
      }

      this.cursorRow = this.clues.length > 0 ? this.clues[0].row : 0;
      this.cursorCol = this.clues.length > 0 ? this.clues[0].col : 0;
      this.activeDir = this.clues.length > 0 ? this.clues[0].dir : 'across';
      this.activeClueIdx = this.clues.length > 0 ? 0 : -1;
      this.hintsUsed = 0;
      this.statusMsg = 'Tap any white square or clue, then type letters!';

      this.containerEl = null;
      this.cluesEl = null;
      this.cellGroups = new Array(this.count).fill(null);
      this.cellRects = new Array(this.count).fill(null);
      this.cellLetters = new Array(this.count).fill(null);
      this.clueRows = [];

      this._buildDom();
      this._renderAll();
      this._syncVars();
    }

    _idx(r, c) {
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return -1;
      return r * this.cols + c;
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
      const fontSize = Math.max(12, Math.round(cs * 0.56));
      const numSize = Math.max(8, Math.round(cs * 0.25));

      // Subtle board backdrop card
      const pad = 8;
      const boardW = this.cols * step - this.gap + pad * 2;
      const boardH = this.rows * step - this.gap + pad * 2;
      const bg = document.createElementNS(SVG_NS, 'rect');
      bg.setAttribute('x', String(ox - pad));
      bg.setAttribute('y', String(oy - pad));
      bg.setAttribute('width', String(boardW));
      bg.setAttribute('height', String(boardH));
      bg.setAttribute('rx', String(this.rx + 4));
      bg.setAttribute('fill', '#0f172a');
      bg.setAttribute('stroke', '#334155');
      bg.setAttribute('stroke-width', '1.5');
      container.appendChild(bg);

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const idx = r * this.cols + c;
          const x = ox + c * step;
          const y = oy + r * step;
          const sol = this.solution[idx];

          if (!sol) {
            const blk = document.createElementNS(SVG_NS, 'rect');
            blk.setAttribute('x', String(x));
            blk.setAttribute('y', String(y));
            blk.setAttribute('width', String(cs));
            blk.setAttribute('height', String(cs));
            blk.setAttribute('rx', String(Math.max(2, this.rx - 1)));
            blk.setAttribute('fill', '#1e293b');
            blk.setAttribute('opacity', '0.55');
            container.appendChild(blk);
            continue;
          }

          const g = document.createElementNS(SVG_NS, 'g');
          g.setAttribute('class', 'cw-cell');
          g.setAttribute('data-cw-id', this.id);
          g.setAttribute('data-row', String(r));
          g.setAttribute('data-col', String(c));
          g.setAttribute('data-idx', String(idx));
          g.setAttribute('role', 'button');
          g.setAttribute('tabindex', '0');
          g.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1}`);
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

          const cNum = this.clueNums[idx];
          if (cNum > 0) {
            const numTxt = document.createElementNS(SVG_NS, 'text');
            numTxt.setAttribute('x', String(x + 3));
            numTxt.setAttribute('y', String(y + numSize + 1));
            numTxt.setAttribute('font-size', String(numSize));
            numTxt.setAttribute('font-weight', '800');
            numTxt.setAttribute('fill', '#475569');
            numTxt.setAttribute('pointer-events', 'none');
            numTxt.textContent = String(cNum);
            g.appendChild(numTxt);
          }

          const letterTxt = document.createElementNS(SVG_NS, 'text');
          letterTxt.setAttribute('x', String(x + cs * 0.5));
          letterTxt.setAttribute('y', String(y + cs * 0.68));
          letterTxt.setAttribute('text-anchor', 'middle');
          letterTxt.setAttribute('font-size', String(fontSize));
          letterTxt.setAttribute('font-weight', '900');
          letterTxt.setAttribute('fill', '#0f172a');
          letterTxt.setAttribute('pointer-events', 'none');
          letterTxt.textContent = '';
          g.appendChild(letterTxt);

          container.appendChild(g);
          this.cellGroups[idx] = g;
          this.cellRects[idx] = rect;
          this.cellLetters[idx] = letterTxt;
        }
      }

      // Optional auto-rendered interactive clue list
      if (this.config.cluesTarget) {
        const cluesRoot = _queryStageEl(this.stageSvg, this.config.cluesTarget);
        if (cluesRoot) {
          this.cluesEl = cluesRoot;
          while (cluesRoot.firstChild) cluesRoot.removeChild(cluesRoot.firstChild);
          this.clueRows = [];

          const acrossClues = this.clues.filter(c => c.dir === 'across');
          const downClues = this.clues.filter(c => c.dir === 'down');
          let curY = 0;
          const renderSection = (title, list) => {
            const hdr = document.createElementNS(SVG_NS, 'text');
            hdr.setAttribute('x', '0');
            hdr.setAttribute('y', String(curY + 12));
            hdr.setAttribute('font-size', '10.5');
            hdr.setAttribute('font-weight', '900');
            hdr.setAttribute('letter-spacing', '0.8');
            hdr.setAttribute('fill', '#38bdf8');
            hdr.textContent = title;
            cluesRoot.appendChild(hdr);
            curY += 18;

            for (let i = 0; i < list.length; i++) {
              const cl = list[i];
              const rowG = document.createElementNS(SVG_NS, 'g');
              rowG.setAttribute('class', 'cw-clue');
              rowG.setAttribute('data-cw-id', this.id);
              rowG.setAttribute('data-clue-idx', String(cl.idx));
              rowG.setAttribute('role', 'button');
              rowG.setAttribute('tabindex', '0');
              if (rowG.style) rowG.style.cursor = 'pointer';

              const bgRect = document.createElementNS(SVG_NS, 'rect');
              bgRect.setAttribute('x', '0');
              bgRect.setAttribute('y', String(curY));
              bgRect.setAttribute('width', '396');
              bgRect.setAttribute('height', '21');
              bgRect.setAttribute('rx', '5');
              bgRect.setAttribute('fill', '#1e293b');
              bgRect.setAttribute('stroke', '#334155');
              bgRect.setAttribute('stroke-width', '1');
              rowG.appendChild(bgRect);

              const labelTxt = document.createElementNS(SVG_NS, 'text');
              labelTxt.setAttribute('x', '8');
              labelTxt.setAttribute('y', String(curY + 14));
              labelTxt.setAttribute('font-size', '10.2');
              labelTxt.setAttribute('font-weight', '600');
              labelTxt.setAttribute('fill', '#e2e8f0');
              labelTxt.setAttribute('pointer-events', 'none');
              const rawHint = `${cl.num}. ${cl.hint} (${cl.answer.length})`;
              labelTxt.textContent = rawHint.length > 62 ? rawHint.slice(0, 61) + '…' : rawHint;
              rowG.appendChild(labelTxt);

              const badgeTxt = document.createElementNS(SVG_NS, 'text');
              badgeTxt.setAttribute('x', '388');
              badgeTxt.setAttribute('y', String(curY + 14.5));
              badgeTxt.setAttribute('text-anchor', 'end');
              badgeTxt.setAttribute('font-size', '11');
              badgeTxt.setAttribute('font-weight', '900');
              badgeTxt.setAttribute('fill', '#34d399');
              badgeTxt.setAttribute('pointer-events', 'none');
              badgeTxt.textContent = '';
              rowG.appendChild(badgeTxt);

              cluesRoot.appendChild(rowG);
              this.clueRows[cl.idx] = { g: rowG, rect: bgRect, label: labelTxt, badge: badgeTxt };
              curY += 24;
            }
            curY += 5;
          };

          if (acrossClues.length > 0) renderSection('ACROSS', acrossClues);
          if (downClues.length > 0) renderSection('DOWN', downClues);
        }
      }
    }

    _resolveClueAt(r, c, preferDir) {
      const idx = this._idx(r, c);
      if (idx < 0 || !this.solution[idx]) return -1;
      const a = this.acrossClueAt[idx];
      const d = this.downClueAt[idx];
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
      for (let i = 0; i < this.count; i++) {
        if (this.solution[i] && this.entered[i] === this.solution[i]) solvedCells++;
      }
      for (let i = 0; i < this.clues.length; i++) {
        const cl = this.clues[i];
        let allMatch = true;
        for (let k = 0; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          const idx = r * this.cols + c;
          if (this.entered[idx] !== cl.answer.charAt(k)) {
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

    _isCellInSolvedWord(idx) {
      const a = this.acrossClueAt[idx];
      const d = this.downClueAt[idx];
      return (a >= 0 && this.clueSolved[a] === 1) || (d >= 0 && this.clueSolved[d] === 1);
    }

    _renderAll() {
      const curIdx = this._idx(this.cursorRow, this.cursorCol);
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const idx = r * this.cols + c;
          const rect = this.cellRects[idx];
          const txt = this.cellLetters[idx];
          if (!rect || !txt) continue;

          txt.textContent = this.entered[idx] || '';
          const isCursor = idx === curIdx;
          const inActive = this._isCellInActiveClue(r, c);
          const status = this.cellStatus[idx];
          const inSolvedWord = this._isCellInSolvedWord(idx);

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
      }

      for (let i = 0; i < this.clueRows.length; i++) {
        const rowObj = this.clueRows[i];
        if (!rowObj) continue;
        const isActive = i === this.activeClueIdx;
        const isSolved = this.clueSolved[i] === 1;
        rowObj.rect.setAttribute('fill', isActive ? '#1d4ed8' : (isSolved ? '#064e3b' : '#1e293b'));
        rowObj.rect.setAttribute('stroke', isActive ? '#60a5fa' : (isSolved ? '#10b981' : '#334155'));
        rowObj.rect.setAttribute('stroke-width', isActive ? '1.8' : '1');
        rowObj.label.setAttribute('fill', isActive ? '#ffffff' : (isSolved ? '#a7f3d0' : '#e2e8f0'));
        rowObj.badge.textContent = isSolved ? '✓' : '';
      }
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
      const idx = this._idx(r, c);
      if (idx < 0 || !this.solution[idx]) return false;

      if (r === this.cursorRow && c === this.cursorCol) {
        const otherDir = this.activeDir === 'across' ? 'down' : 'across';
        if ((otherDir === 'across' && this.acrossClueAt[idx] >= 0) || (otherDir === 'down' && this.downClueAt[idx] >= 0)) {
          this.activeDir = otherDir;
        }
      } else {
        this.cursorRow = r;
        this.cursorCol = c;
      }
      this.activeClueIdx = this._resolveClueAt(this.cursorRow, this.cursorCol, this.activeDir);
      this._renderAll();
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
        if (!this.entered[r * this.cols + c]) {
          targetR = r;
          targetC = c;
          break;
        }
      }
      this.cursorRow = targetR;
      this.cursorCol = targetC;
      this._renderAll();
      this._syncVars();
      return true;
    }

    toggleDir() {
      const idx = this._idx(this.cursorRow, this.cursorCol);
      if (idx < 0) return false;
      const nextDir = this.activeDir === 'across' ? 'down' : 'across';
      if ((nextDir === 'across' && this.acrossClueAt[idx] >= 0) || (nextDir === 'down' && this.downClueAt[idx] >= 0)) {
        this.activeDir = nextDir;
        this.activeClueIdx = this._resolveClueAt(this.cursorRow, this.cursorCol, this.activeDir);
        this._renderAll();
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
        // Prefer next empty cell in this word; else next sequential cell
        for (let k = pos + 1; k < cl.answer.length; k++) {
          const r = cl.dir === 'down' ? cl.row + k : cl.row;
          const c = cl.dir === 'across' ? cl.col + k : cl.col;
          if (!this.entered[r * this.cols + c]) {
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
      const idx = this._idx(this.cursorRow, this.cursorCol);
      if (idx < 0 || !this.solution[idx]) return { changed: false };

      this.entered[idx] = ch;
      if (this.cellStatus[idx] === 2 || this.cellStatus[idx] === 1) this.cellStatus[idx] = 0;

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
      this._syncVars();
      return { changed: true, wordSolved: stats.newlySolvedWord, puzzleSolved: stats.puzzleSolved };
    }

    backspace() {
      const idx = this._idx(this.cursorRow, this.cursorCol);
      if (idx < 0 || !this.solution[idx]) return false;

      if (this.entered[idx]) {
        this.entered[idx] = '';
        this.cellStatus[idx] = 0;
      } else {
        this._advanceAlongWord(-1);
        const prevIdx = this._idx(this.cursorRow, this.cursorCol);
        if (prevIdx >= 0 && this.solution[prevIdx]) {
          this.entered[prevIdx] = '';
          this.cellStatus[prevIdx] = 0;
        }
      }
      this._recomputeWordSolves();
      this._renderAll();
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
        const idx = r * this.cols + c;
        if (this.solution[idx]) {
          this.cursorRow = r;
          this.cursorCol = c;
          if ((preferred === 'across' && this.acrossClueAt[idx] >= 0) || (preferred === 'down' && this.downClueAt[idx] >= 0)) {
            this.activeDir = preferred;
          }
          this.activeClueIdx = this._resolveClueAt(r, c, this.activeDir);
          this._renderAll();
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
      for (let i = 0; i < this.count; i++) {
        if (!this.solution[i]) continue;
        if (!this.entered[i]) {
          this.cellStatus[i] = 0;
          continue;
        }
        filledCount++;
        if (this.entered[i] === this.solution[i]) {
          if (this.cellStatus[i] !== 3) this.cellStatus[i] = 1;
          rightCount++;
        } else {
          this.cellStatus[i] = 2;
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
      let targetIdx = this._idx(this.cursorRow, this.cursorCol);
      if (targetIdx < 0 || !this.solution[targetIdx] || this.entered[targetIdx] === this.solution[targetIdx]) {
        // Find first non-matching cell in active clue, or anywhere on board
        targetIdx = -1;
        const cl = this.activeClueIdx >= 0 ? this.clues[this.activeClueIdx] : null;
        if (cl) {
          for (let k = 0; k < cl.answer.length; k++) {
            const r = cl.dir === 'down' ? cl.row + k : cl.row;
            const c = cl.dir === 'across' ? cl.col + k : cl.col;
            const idx = r * this.cols + c;
            if (this.entered[idx] !== this.solution[idx]) {
              targetIdx = idx;
              this.cursorRow = r;
              this.cursorCol = c;
              break;
            }
          }
        }
        if (targetIdx < 0) {
          for (let i = 0; i < this.count; i++) {
            if (this.solution[i] && this.entered[i] !== this.solution[i]) {
              targetIdx = i;
              this.cursorRow = Math.floor(i / this.cols);
              this.cursorCol = i % this.cols;
              this.activeClueIdx = this._resolveClueAt(this.cursorRow, this.cursorCol, this.activeDir);
              break;
            }
          }
        }
      }
      if (targetIdx < 0) return { changed: false, puzzleSolved: true };

      const letter = this.solution[targetIdx];
      this.entered[targetIdx] = letter;
      this.cellStatus[targetIdx] = 3;
      this.hintsUsed++;
      const stats = this._recomputeWordSolves();
      this.statusMsg = stats.puzzleSolved
        ? `🎉 Crossword Solved! (${this.hintsUsed} hint${this.hintsUsed === 1 ? '' : 's'} used)`
        : `💡 Revealed letter "${letter}" (${this.hintsUsed} hint${this.hintsUsed === 1 ? '' : 's'} used)`;
      this._advanceAlongWord(1);
      this._renderAll();
      this._syncVars();
      return { changed: true, letter, wordSolved: stats.newlySolvedWord, puzzleSolved: stats.puzzleSolved };
    }

    revealAll() {
      for (let i = 0; i < this.count; i++) {
        if (this.solution[i]) {
          this.entered[i] = this.solution[i];
          this.cellStatus[i] = 3;
        }
      }
      this._recomputeWordSolves();
      this.statusMsg = '📖 Solution revealed — study the vocabulary, then hit Reset to try again!';
      this._renderAll();
      this._syncVars();
      return true;
    }

    reset() {
      this.entered.fill('');
      this.cellStatus.fill(0);
      this.clueSolved.fill(0);
      this.hintsUsed = 0;
      this.statusMsg = 'Board reset — tap a clue or square and start solving!';
      if (this.clues.length > 0) {
        this.cursorRow = this.clues[0].row;
        this.cursorCol = this.clues[0].col;
        this.activeDir = this.clues[0].dir;
        this.activeClueIdx = 0;
      }
      this._renderAll();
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
      this.cellGroups.fill(null);
      this.cellRects.fill(null);
      this.cellLetters.fill(null);
      this.clueRows = [];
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
    }

    mount(scene, stageSvg) {
      this.destroy();
      if (!scene) return;
      this.stageSvg = stageSvg || (this.engine && typeof this.engine.getStageSvg === 'function' ? this.engine.getStageSvg() : null);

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
    }

    hasActive() {
      return this.pools.size > 0 || this.grids.size > 0 || this.clips.size > 0 || this.crosswords.size > 0 || this.matchBoards.size > 0;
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

    syncVars() {
      for (const cw of this.crosswords.values()) {
        if (typeof cw._syncVars === 'function') cw._syncVars();
      }
      for (const mb of this.matchBoards.values()) {
        if (typeof mb._syncVars === 'function') mb._syncVars();
      }
    }

    reset() {
      for (const pool of this.pools.values()) pool.reset();
      for (const grid of this.grids.values()) grid.reset();
      for (const clip of this.clips.values()) clip.reset();
      for (const cw of this.crosswords.values()) cw.reset();
      for (const mb of this.matchBoards.values()) mb.reset();
    }

    destroy() {
      for (const pool of this.pools.values()) pool.destroy();
      for (const grid of this.grids.values()) grid.destroy();
      for (const clip of this.clips.values()) clip.destroy();
      for (const cw of this.crosswords.values()) cw.destroy();
      for (const mb of this.matchBoards.values()) mb.destroy();
      this.pools.clear();
      this.collisions.length = 0;
      this.grids.clear();
      this.clips.clear();
      this.crosswords.clear();
      this.matchBoards.clear();
      this.stageSvg = null;
    }
  }

  global.ASTArcadeRuntime = ASTArcadeRuntime;
  global.ASTEntityPool = ASTEntityPool;
  global.ASTTileGrid = ASTTileGrid;
  global.ASTClipTimeline = ASTClipTimeline;
  global.ASTCrosswordGrid = ASTCrosswordGrid;
  global.ASTMatchBoard = ASTMatchBoard;

  if (typeof window !== 'undefined') {
    window.ASTArcadeRuntime = ASTArcadeRuntime;
    window.ASTEntityPool = ASTEntityPool;
    window.ASTTileGrid = ASTTileGrid;
    window.ASTClipTimeline = ASTClipTimeline;
    window.ASTCrosswordGrid = ASTCrosswordGrid;
    window.ASTMatchBoard = ASTMatchBoard;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTArcadeRuntime, ASTEntityPool, ASTTileGrid, ASTClipTimeline, ASTCrosswordGrid, ASTMatchBoard };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
