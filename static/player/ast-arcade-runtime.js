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
    }

    hasActive() {
      return this.pools.size > 0 || this.grids.size > 0 || this.clips.size > 0 || this.crosswords.size > 0;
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

    reset() {
      for (const pool of this.pools.values()) pool.reset();
      for (const grid of this.grids.values()) grid.reset();
      for (const clip of this.clips.values()) clip.reset();
      for (const cw of this.crosswords.values()) cw.reset();
    }

    destroy() {
      for (const pool of this.pools.values()) pool.destroy();
      for (const grid of this.grids.values()) grid.destroy();
      for (const clip of this.clips.values()) clip.destroy();
      for (const cw of this.crosswords.values()) cw.destroy();
      this.pools.clear();
      this.collisions.length = 0;
      this.grids.clear();
      this.clips.clear();
      this.crosswords.clear();
      this.stageSvg = null;
    }
  }

  global.ASTArcadeRuntime = ASTArcadeRuntime;
  global.ASTEntityPool = ASTEntityPool;
  global.ASTTileGrid = ASTTileGrid;
  global.ASTClipTimeline = ASTClipTimeline;
  global.ASTCrosswordGrid = ASTCrosswordGrid;

  if (typeof window !== 'undefined') {
    window.ASTArcadeRuntime = ASTArcadeRuntime;
    window.ASTEntityPool = ASTEntityPool;
    window.ASTTileGrid = ASTTileGrid;
    window.ASTClipTimeline = ASTClipTimeline;
    window.ASTCrosswordGrid = ASTCrosswordGrid;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTArcadeRuntime, ASTEntityPool, ASTTileGrid, ASTClipTimeline, ASTCrosswordGrid };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
