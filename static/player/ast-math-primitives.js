/**
 * static/player/ast-math-primitives.js
 * Lumina Player — Shared Lazy-Loaded Math, Easing & Zero-GC Motion Primitives
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * Strictly lazy-loaded via ASTLazyLoader.ensureMathPrimitives() (0 KB initial boot cost).
 */
(function (global) {
  'use strict';

  const PI = Math.PI, TAU = PI * 2, D2R = PI / 180, R2D = 180 / PI;
  const c01 = (t) => { const n = +t || 0; return n <= 0 ? 0 : n >= 1 ? 1 : n; };
  const num = (v, fb) => (v !== undefined && v !== null && v !== '' && Number.isFinite(+v)) ? +v : fb;

  // 1. 17 Normalized Easing Curves
  const EASINGS = {
    linear: (t) => c01(t),
    inQuad: (t) => { const p = c01(t); return p * p; },
    outQuad: (t) => { const p = 1 - c01(t); return 1 - p * p; },
    inOutQuad: (t) => { const p = c01(t); return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; },
    inCubic: (t) => { const p = c01(t); return p * p * p; },
    outCubic: (t) => { const p = 1 - c01(t); return 1 - p * p * p; },
    inOutCubic: (t) => { const p = c01(t); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    inSine: (t) => 1 - Math.cos(c01(t) * PI * 0.5),
    outSine: (t) => Math.sin(c01(t) * PI * 0.5),
    inOutSine: (t) => -(Math.cos(PI * c01(t)) - 1) * 0.5,
    inExpo: (t) => { const p = c01(t); return p === 0 ? 0 : Math.pow(2, 10 * p - 10); },
    outExpo: (t) => { const p = c01(t); return p === 1 ? 1 : 1 - Math.pow(2, -10 * p); },
    outBack: (t, s = 1.70158) => { const p = c01(t) - 1; return p * p * ((s + 1) * p + s) + 1; },
    inOutBack: (t, s = 1.70158) => {
      const p = c01(t), c2 = s * 1.525;
      return p < 0.5
        ? (Math.pow(2 * p, 2) * ((c2 + 1) * 2 * p - c2)) * 0.5
        : (Math.pow(2 * p - 2, 2) * ((c2 + 1) * (p * 2 - 2) + c2) + 2) * 0.5;
    },
    outBounce: (t) => {
      let p = c01(t); const n1 = 7.5625, d1 = 2.75;
      if (p < 1 / d1) return n1 * p * p;
      if (p < 2 / d1) { p -= 1.5 / d1; return n1 * p * p + 0.75; }
      if (p < 2.5 / d1) { p -= 2.25 / d1; return n1 * p * p + 0.9375; }
      p -= 2.625 / d1; return n1 * p * p + 0.984375;
    },
    outElastic: (t) => { const p = c01(t); return (p === 0 || p === 1) ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (TAU / 3)) + 1; },
    stepped: (t, steps = 4) => { const n = Math.max(1, Math.round(+steps || 4)); return Math.min(1, Math.floor(c01(t) * n) / n); },
  };

  function resolveEase(name) {
    if (!name || typeof name !== 'string') return EASINGS.linear;
    const clean = name.trim().replace(/^ease[-_]?/i, '').replace(/[-_]+([a-zA-Z])/g, (_, c) => c.toUpperCase());
    if (EASINGS[clean]) return EASINGS[clean];
    const lc = clean.toLowerCase();
    for (const k in EASINGS) if (k.toLowerCase() === lc) return EASINGS[k];
    return EASINGS.linear;
  }

  function ease(name, t, param) {
    const fn = resolveEase(name);
    return param !== undefined ? fn(t, param) : fn(t);
  }

  // 2. 17 Zero-GC Stateless Math, Steering & Collision Helpers
  const _SP = { pos: 0, vel: 0 };
  const MathFn = {
    ease,
    easeInQuad: EASINGS.inQuad, easeOutQuad: EASINGS.outQuad, easeInOutQuad: EASINGS.inOutQuad,
    easeInCubic: EASINGS.inCubic, easeOutCubic: EASINGS.outCubic, easeInOutCubic: EASINGS.inOutCubic,
    easeInSine: EASINGS.inSine, easeOutSine: EASINGS.outSine, easeInOutSine: EASINGS.inOutSine,
    easeInExpo: EASINGS.inExpo, easeOutExpo: EASINGS.outExpo, easeOutBack: EASINGS.outBack,
    easeInOutBack: EASINGS.inOutBack, easeOutBounce: EASINGS.outBounce, easeOutElastic: EASINGS.outElastic,
    easeStepped: EASINGS.stepped,
    pingPong(t, len = 1) {
      const L = +len; if (!Number.isFinite(L) || L <= 0) return 0;
      const sp = L * 2; let m = (+t || 0) % sp; if (m < 0) m += sp; return L - Math.abs(m - L);
    },
    wrap(v, min = 0, max = 1) {
      const lo = +min || 0, sp = (+max) - lo;
      if (!Number.isFinite(sp) || Math.abs(sp) < 1e-9) return lo;
      let r = ((+v || 0) - lo) % sp; if (r < 0) r += sp; return lo + r;
    },
    remap(v, a, b, c, d, cl = false) {
      const den = (+b || 0) - (+a || 0);
      let t = Math.abs(den) < 1e-9 ? 0 : ((+v || 0) - (+a || 0)) / den;
      if (cl) t = c01(t);
      return (+c || 0) + ((+d || 0) - (+c || 0)) * t;
    },
    damp(cur, tgt, lam, dt) {
      const c = +cur || 0, f = 1 - Math.exp(-Math.max(0, +lam || 0) * Math.max(0, +dt || 0));
      return c + ((+tgt || 0) - c) * f;
    },
    moveTowards(cur, tgt, md) {
      const c = +cur || 0, t = +tgt || 0, d = t - c, m = Math.max(0, +md || 0);
      return Math.abs(d) <= m ? t : c + (d > 0 ? m : -m);
    },
    angleWrap(deg) { let a = ((+deg || 0) + 180) % 360; if (a < 0) a += 360; return a - 180; },
    angleDiff(a, b) { return MathFn.angleWrap((+b || 0) - (+a || 0)); },
    angleLerp(a, b, t) { return (+a || 0) + MathFn.angleDiff(a, b) * c01(t); },
    moveTowardsAngle(a, b, md) {
      const d = MathFn.angleDiff(a, b), m = Math.max(0, +md || 0);
      return Math.abs(d) <= m ? (+b || 0) : (+a || 0) + (d > 0 ? m : -m);
    },
    bezier1D(p0, p1, p2, p3, t) {
      const u = c01(t), v = 1 - u;
      return v * v * v * (+p0 || 0) + 3 * v * v * u * (+p1 || 0) + 3 * v * u * u * (+p2 || 0) + u * u * u * (+p3 || 0);
    },
    catmullRom(p0, p1, p2, p3, t) {
      const u = c01(t), u2 = u * u, u3 = u2 * u, a = +p0 || 0, b = +p1 || 0, c = +p2 || 0, d = +p3 || 0;
      return 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
    },
    orbitX(cx, rx, deg) { return (+cx || 0) + Math.cos((+deg || 0) * D2R) * (+rx || 0); },
    orbitY(cy, ry, deg) { return (+cy || 0) + Math.sin((+deg || 0) * D2R) * (+ry || 0); },
    dist2(x1, y1, x2, y2) { const dx = (+x2 || 0) - (+x1 || 0), dy = (+y2 || 0) - (+y1 || 0); return dx * dx + dy * dy; },
    hitCircle(x1, y1, r1, x2, y2, r2) { const rr = Math.max(0, +r1 || 0) + Math.max(0, +r2 || 0); return MathFn.dist2(x1, y1, x2, y2) <= rr * rr ? 1 : 0; },
    hitRect(x1, y1, w1, h1, x2, y2, w2, h2) {
      const ax = +x1 || 0, ay = +y1 || 0, bx = +x2 || 0, by = +y2 || 0;
      return (ax < bx + (+w2 || 0) && ax + (+w1 || 0) > bx && ay < by + (+h2 || 0) && ay + (+h1 || 0) > by) ? 1 : 0;
    },
    inRect(px, py, x, y, w, h) {
      const qx = +px || 0, qy = +py || 0, rx = +x || 0, ry = +y || 0;
      return (qx >= rx && qx <= rx + (+w || 0) && qy >= ry && qy <= ry + (+h || 0)) ? 1 : 0;
    },
    hash01(seed) {
      let x = Math.imul((+seed | 0) ^ 0x9e3779b9, 0x85ebca6b) | 0;
      x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) | 0;
      return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    },
    springStep(pos, vel, tgt, k = 120, c = 12, dt = 1 / 60, out) {
      const p = +pos || 0, v = +vel || 0, h = Math.min(0.05, Math.max(0, +dt || 0));
      const nv = v + (-Math.max(0, +k || 0) * (p - (+tgt || 0)) - Math.max(0, +c || 0) * v) * h;
      const dst = out || _SP; dst.pos = p + nv * h; dst.vel = nv; return dst;
    },
  };

  // 3. Declarative Zero-GC Float32Array SoA Motion Runtime (:motions / :use-motion)
  const STRIDE = 16;
  const F_X = 0, F_Y = 1, F_VX = 2, F_VY = 3, F_ANG = 4, F_SC = 5, F_T = 6, F_PH = 7;
  const F_VAL = 8, F_A0 = 9, F_A1 = 10, F_A2 = 11, F_A3 = 12, F_ACT = 13, F_BNC = 14, F_WP = 15;
  const CUSTOM = Object.create(null);

  function parseWaypoints(raw, spec) {
    const pts = [];
    if (Array.isArray(raw)) {
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        if (Array.isArray(p) && p.length >= 2) pts.push(+p[0] || 0, +p[1] || 0);
        else if (p && typeof p === 'object') pts.push(+p.x || 0, +p.y || 0);
      }
    } else if (typeof raw === 'string' && raw.trim()) {
      const segs = raw.trim().split(/[;|]+/);
      for (let i = 0; i < segs.length; i++) {
        const pr = segs[i].trim().split(/[\s,]+/);
        if (pr.length >= 2) pts.push(+pr[0] || 0, +pr[1] || 0);
      }
    }
    if (pts.length < 4) {
      const x1 = num(spec.x1 ?? spec.x, 0), y1 = num(spec.y1 ?? spec.y, 0);
      return new Float32Array([x1, y1, num(spec.x2, x1 + 100), num(spec.y2, y1)]);
    }
    return new Float32Array(pts);
  }

  class ASTMathMotionRuntime {
    constructor(engine) {
      this.engine = engine || null;
      this.stageSvg = null;
      this.specs = []; this.els = []; this.wps = []; this.idMap = new Map();
      this.state = new Float32Array(0); this.count = 0;
    }
    hasActive() { return this.count > 0; }
    mount(scene, stageSvg) {
      this.stageSvg = stageSvg || (this.engine && this.engine.getStageSvg ? this.engine.getStageSvg() : null);
      this.specs.length = 0; this.els.length = 0; this.wps.length = 0; this.idMap.clear(); this.count = 0;
      const list = scene && Array.isArray(scene.motions) ? scene.motions : [];
      if (!list.length) { this.state = new Float32Array(0); return 0; }
      this.count = list.length;
      if (this.state.length < this.count * STRIDE) this.state = new Float32Array(this.count * STRIDE);
      else this.state.fill(0, 0, this.count * STRIDE);
      for (let i = 0; i < this.count; i++) {
        const raw = list[i] || {}, kind = String(raw.kind || 'oscillate').trim().toLowerCase(), id = String(raw.id || `motion_${i}`);
        const spec = Object.assign({}, raw, { id, kind, easeFn: resolveEase(raw.ease) });
        this.specs.push(spec); this.idMap.set(id, i);
        let el = null;
        if (spec.target && this.stageSvg && this.stageSvg.querySelector) {
          const sel = /^[#.]/.test(String(spec.target)) ? String(spec.target) : `#${spec.target}`;
          try { el = this.stageSvg.querySelector(sel); } catch (_) {}
        }
        this.els.push(el);
        this.wps.push(kind === 'patrol' ? parseWaypoints(spec.waypoints, spec) : null);
        this._init(i);
      }
      for (let i = 0; i < this.count; i++) this._commit(i);
      return this.count;
    }
    _init(i) {
      const s = this.specs[i], st = this.state, b = i * STRIDE;
      st.fill(0, b, b + STRIDE);
      st[b + F_PH] = num(s.phase, 0); st[b + F_SC] = num(s.scale, 1); st[b + F_ANG] = num(s.angle, 0);
      st[b + F_VAL] = num(s.from, 0); st[b + F_ACT] = s.active === false ? 0 : 1;
      if (s.kind === 'orbit') {
        const rx = num(s.rx ?? s.r, 60), ry = num(s.ry ?? s.r, rx), a = st[b + F_PH];
        st[b + F_X] = MathFn.orbitX(num(s.cx, 0), rx, a); st[b + F_Y] = MathFn.orbitY(num(s.cy, 0), ry, a);
        st[b + F_ANG] = s.faceTangent ? a + 90 : a;
      } else if (s.kind === 'patrol') {
        const wp = this.wps[i];
        st[b + F_X] = wp ? wp[0] : num(s.x1 ?? s.x, 0); st[b + F_Y] = wp ? wp[1] : num(s.y1 ?? s.y, 0);
        st[b + F_A0] = 1;
      } else if (s.kind === 'grid-step') {
        const col = Math.round(num(s.col ?? s.startCol, 0)), row = Math.round(num(s.row ?? s.startRow, 0));
        const cw = num(s.cellW ?? s.cellSize, 32), ch = num(s.cellH ?? s.cellSize, cw);
        st[b + F_X] = num(s.originX, 0) + col * cw; st[b + F_Y] = num(s.originY, 0) + row * ch;
        st[b + F_A0] = st[b + F_A2] = col; st[b + F_A1] = st[b + F_A3] = row; st[b + F_WP] = 1;
      } else if (s.kind === 'tween') {
        st[b + F_X] = num(s.x1 ?? s.x, 0); st[b + F_Y] = num(s.y1 ?? s.y, 0);
      } else {
        st[b + F_X] = num(s.x ?? s.cx, 0); st[b + F_Y] = num(s.y ?? s.cy, 0);
        st[b + F_VX] = num(s.vx, 0); st[b + F_VY] = num(s.vy, 0);
      }
    }
    reset(id) {
      if (id !== undefined && id !== null) {
        const idx = this.idMap.get(String(id)); if (idx === undefined) return false;
        const wasAct = this.state[idx * STRIDE + F_ACT];
        this._init(idx); this.state[idx * STRIDE + F_ACT] = wasAct; this._commit(idx); return true;
      }
      for (let i = 0; i < this.count; i++) {
        const wasAct = this.state[i * STRIDE + F_ACT];
        this._init(i); this.state[i * STRIDE + F_ACT] = wasAct; this._commit(i);
      }
      return this.count > 0;
    }
    setActive(id, active) {
      const idx = this.idMap.get(String(id)); if (idx === undefined) return false;
      this.state[idx * STRIDE + F_ACT] = active ? 1 : 0; return true;
    }
    getState(id) {
      const idx = this.idMap.get(String(id)); if (idx === undefined) return null;
      const b = idx * STRIDE, st = this.state;
      return { x: st[b + F_X], y: st[b + F_Y], vx: st[b + F_VX], vy: st[b + F_VY], angle: st[b + F_ANG], scale: st[b + F_SC], val: st[b + F_VAL], elapsed: st[b + F_T], bounces: st[b + F_BNC], active: st[b + F_ACT] > 0.5 };
    }
    _rv(name, fb) {
      if (!name || !this.engine || !this.engine.vars) return fb;
      const v = this.engine.vars[name]; return (v !== undefined && v !== null && Number.isFinite(+v)) ? +v : fb;
    }
    _wv(name, v) { if (name && this.engine && this.engine.vars) this.engine.vars[name] = Number.isFinite(v) ? v : 0; }
    step(dtSec) {
      if (this.count <= 0) return false;
      const dt = Math.min(0.05, Math.max(0, +dtSec || 0)); if (dt <= 0) return false;
      const st = this.state; let changed = false;
      for (let i = 0; i < this.count; i++) {
        const s = this.specs[i], b = i * STRIDE;
        if (st[b + F_ACT] < 0.5 || (s.whenVar && !this._rv(s.whenVar, 0))) continue;
        st[b + F_T] += dt; const t = st[b + F_T], k = s.kind;
        if (k === 'oscillate') {
          const fr = num(s.freq, 1), ph = num(s.phase, 0);
          const n = s.ease ? (s.easeFn(MathFn.pingPong(t * fr * 2 + ph / 180, 1)) * 2 - 1) : Math.sin(t * TAU * fr + ph * D2R);
          st[b + F_X] = this._rv(s.centerXVar, num(s.cx ?? s.x, 0)) + num(s.ampX, 0) * n;
          st[b + F_Y] = this._rv(s.centerYVar, num(s.cy ?? s.y, 0)) + num(s.ampY, 0) * n;
          st[b + F_ANG] = num(s.angle, 0) + num(s.ampAngle, 0) * n;
          st[b + F_SC] = num(s.scale, 1) + num(s.ampScale, 0) * n;
          st[b + F_VAL] = num(s.from, 0) + num(s.amp, 1) * n;
        } else if (k === 'orbit') {
          const cx = this._rv(s.centerXVar, num(s.cx, 0)), cy = this._rv(s.centerYVar, num(s.cy, 0));
          const rx = num(s.rx ?? s.r, 60), ry = num(s.ry ?? s.r, rx), spd = this._rv(s.speedVar, num(s.speed, 90));
          const a = MathFn.wrap(st[b + F_PH] + spd * dt, 0, 360); st[b + F_PH] = a;
          const nx = MathFn.orbitX(cx, rx, a), ny = MathFn.orbitY(cy, ry, a);
          st[b + F_VX] = (nx - st[b + F_X]) / dt; st[b + F_VY] = (ny - st[b + F_Y]) / dt;
          st[b + F_X] = nx; st[b + F_Y] = ny;
          st[b + F_ANG] = s.faceTangent ? Math.atan2(st[b + F_VY], st[b + F_VX]) * R2D : a;
        } else if (k === 'patrol') {
          const wp = this.wps[i], nPts = wp ? (wp.length >> 1) : 0;
          if (nPts >= 2) {
            if (st[b + F_A2] > 0) st[b + F_A2] = Math.max(0, st[b + F_A2] - dt);
            else {
              let dir = st[b + F_A0] >= 0 ? 1 : -1, idx = st[b + F_WP] | 0, nxt = idx + dir;
              if (nxt >= nPts || nxt < 0) {
                if (s.loop && !s.pingPong) { idx = 0; nxt = 1; dir = 1; } else { dir = -dir; nxt = idx + dir; }
                st[b + F_A0] = dir; st[b + F_WP] = idx;
              }
              const x0 = wp[idx * 2], y0 = wp[idx * 2 + 1], x1 = wp[nxt * 2], y1 = wp[nxt * 2 + 1];
              const sd = Math.hypot(x1 - x0, y1 - y0);
              let u = st[b + F_A1] + (sd > 1e-4 ? (Math.max(1e-3, num(s.speed, 100)) * dt) / sd : 1);
              if (u >= 1) {
                u = 0; st[b + F_WP] = nxt; st[b + F_X] = x1; st[b + F_Y] = y1;
                if (num(s.pause, 0) > 0) st[b + F_A2] = num(s.pause, 0);
              } else {
                const et = s.ease ? s.easeFn(u) : u;
                st[b + F_X] = x0 + (x1 - x0) * et; st[b + F_Y] = y0 + (y1 - y0) * et;
              }
              st[b + F_A1] = u;
              if (s.faceDir && sd > 1e-4) st[b + F_ANG] = Math.atan2(y1 - y0, x1 - x0) * R2D;
            }
          }
        } else if (k === 'bounce-bounds' || k === 'projectile') {
          const isPrj = k === 'projectile', rest = num(s.restitution, isPrj ? 0.5 : 1);
          const dm = num(s.drag, 0) > 0 ? Math.max(0, 1 - num(s.drag, 0) * dt) : 1;
          let vx = st[b + F_VX] * dm, vy = (st[b + F_VY] + num(s.gravity, isPrj ? 480 : 0) * dt) * dm;
          let x = st[b + F_X] + vx * dt, y = st[b + F_Y] + vy * dt;
          if (isPrj) {
            const fy = num(s.floorY, 440);
            if (y >= fy) {
              y = fy; st[b + F_BNC] += 1;
              if (s.loop) { x = num(s.x, 0); y = num(s.y, 0); vx = num(s.vx, 0); vy = num(s.vy, 0); }
              else if (Math.abs(vy) * rest > 8) { vy = -Math.abs(vy) * rest; vx *= 0.9; }
              else { vy = 0; vx *= 0.8; }
            }
          } else {
            const rad = num(s.radius, 0), x0 = num(s.minX, 0) + rad, x1 = num(s.maxX, 640) - rad;
            const y0 = num(s.minY, 0) + rad, y1 = num(s.maxY, 480) - rad; let hit = false;
            if (x < x0) { x = x0; vx = Math.abs(vx) * rest; hit = true; } else if (x > x1) { x = x1; vx = -Math.abs(vx) * rest; hit = true; }
            if (y < y0) { y = y0; vy = Math.abs(vy) * rest; hit = true; } else if (y > y1) { y = y1; vy = -Math.abs(vy) * rest; hit = true; }
            if (hit) st[b + F_BNC] += 1;
          }
          st[b + F_X] = x; st[b + F_Y] = y; st[b + F_VX] = vx; st[b + F_VY] = vy;
          if (s.faceDir && (vx * vx + vy * vy) > 1e-4) st[b + F_ANG] = Math.atan2(vy, vx) * R2D;
        } else if (k === 'follow' || k === 'homing' || k === 'spring-follow') {
          const tx = this._rv(s.targetXVar, num(s.tx, st[b + F_X])), ty = this._rv(s.targetYVar, num(s.ty, st[b + F_Y]));
          const dx = tx - st[b + F_X], dy = ty - st[b + F_Y];
          if (k === 'spring-follow') {
            const m = Math.max(0.05, num(s.mass, 1)), sk = num(s.stiffness, 120) / m, sc = num(s.damping, 14) / m;
            MathFn.springStep(st[b + F_X], st[b + F_VX], tx, sk, sc, dt, _SP); st[b + F_X] = _SP.pos; st[b + F_VX] = _SP.vel;
            MathFn.springStep(st[b + F_Y], st[b + F_VY], ty, sk, sc, dt, _SP); st[b + F_Y] = _SP.pos; st[b + F_VY] = _SP.vel;
          } else if (k === 'homing') {
            const sd = num(s.stopDist, 2);
            if (dx * dx + dy * dy > sd * sd) {
              const ang = MathFn.moveTowardsAngle(st[b + F_ANG], Math.atan2(dy, dx) * R2D, num(s.turnRate, 180) * dt);
              const spd = num(s.speed, 160), vx = Math.cos(ang * D2R) * spd, vy = Math.sin(ang * D2R) * spd;
              st[b + F_ANG] = ang; st[b + F_VX] = vx; st[b + F_VY] = vy; st[b + F_X] += vx * dt; st[b + F_Y] += vy * dt;
            }
          } else {
            if (Math.hypot(dx, dy) > num(s.stopDist, 0.5)) {
              const lam = num(s.lambda, 6);
              let nx = MathFn.damp(st[b + F_X], tx, lam, dt), ny = MathFn.damp(st[b + F_Y], ty, lam, dt);
              const ms = num(s.maxSpeed, 0);
              if (ms > 0) {
                const sd = Math.hypot(nx - st[b + F_X], ny - st[b + F_Y]), cap = ms * dt;
                if (sd > cap && sd > 1e-6) { const r = cap / sd; nx = st[b + F_X] + (nx - st[b + F_X]) * r; ny = st[b + F_Y] + (ny - st[b + F_Y]) * r; }
              }
              st[b + F_VX] = (nx - st[b + F_X]) / dt; st[b + F_VY] = (ny - st[b + F_Y]) / dt;
              st[b + F_X] = nx; st[b + F_Y] = ny;
              if (s.faceTarget) st[b + F_ANG] = Math.atan2(dy, dx) * R2D;
            } else { st[b + F_VX] = 0; st[b + F_VY] = 0; }
          }
        } else if (k === 'tween') {
          if (s.triggerVar) { const tr = this._rv(s.triggerVar, 0); if (tr !== st[b + F_A0]) { st[b + F_A0] = tr; st[b + F_T] = 0; } }
          const rawT = Math.max(0, st[b + F_T] - Math.max(0, num(s.delay, 0))) / Math.max(1e-4, num(s.duration, 1));
          const e = s.easeFn(s.yoyo ? MathFn.pingPong(rawT, 1) : (s.loop ? rawT % 1 : c01(rawT)));
          const x1 = num(s.x1 ?? s.x, 0), y1 = num(s.y1 ?? s.y, 0);
          st[b + F_X] = x1 + (num(s.x2, x1) - x1) * e; st[b + F_Y] = y1 + (num(s.y2, y1) - y1) * e;
          st[b + F_VAL] = num(s.from, 0) + (num(s.to, 1) - num(s.from, 0)) * e;
        } else if (k === 'grid-step') {
          const cols = Math.max(1, Math.round(num(s.cols, 10))), rows = Math.max(1, Math.round(num(s.rows, 10)));
          const cw = num(s.cellW ?? s.cellSize, 32), ch = num(s.cellH ?? s.cellSize, cw);
          let p = st[b + F_WP];
          if (p >= 1) {
            const dx = Math.sign(this._rv(s.dirXVar, 0)), dy = Math.sign(this._rv(s.dirYVar, 0));
            if (dx || dy) {
              const c0 = st[b + F_A0] | 0, r0 = st[b + F_A1] | 0;
              let c1 = c0 + dx, r1 = r0 + (dx === 0 ? dy : 0);
              if (s.wrap) { c1 = ((c1 % cols) + cols) % cols; r1 = ((r1 % rows) + rows) % rows; }
              else { c1 = Math.max(0, Math.min(cols - 1, c1)); r1 = Math.max(0, Math.min(rows - 1, r1)); }
              if (c1 !== c0 || r1 !== r0) {
                st[b + F_A2] = c1; st[b + F_A3] = r1; p = 0;
                if (s.faceDir) st[b + F_ANG] = Math.atan2(r1 - r0, c1 - c0) * R2D;
              }
            }
          }
          if (p < 1) {
            p = Math.min(1, p + dt / Math.max(0.02, num(s.stepTime, 0.18)));
            const et = s.ease ? s.easeFn(p) : p;
            st[b + F_X] = num(s.originX, 0) + (st[b + F_A0] + (st[b + F_A2] - st[b + F_A0]) * et) * cw;
            st[b + F_Y] = num(s.originY, 0) + (st[b + F_A1] + (st[b + F_A3] - st[b + F_A1]) * et) * ch;
            if (p >= 1) { st[b + F_A0] = st[b + F_A2]; st[b + F_A1] = st[b + F_A3]; }
          }
          st[b + F_WP] = p; st[b + F_VAL] = st[b + F_A0] + st[b + F_A1] * cols;
        } else if (CUSTOM[k]) {
          CUSTOM[k](st, b, s, dt, this);
        }
        this._commit(i); changed = true;
      }
      return changed;
    }
    _commit(i) {
      const s = this.specs[i], st = this.state, b = i * STRIDE;
      const x = st[b + F_X], y = st[b + F_Y], ang = st[b + F_ANG], sc = st[b + F_SC];
      if (s.varX) this._wv(s.varX, x); if (s.varY) this._wv(s.varY, y);
      if (s.varAngle) this._wv(s.varAngle, ang); if (s.var) this._wv(s.var, st[b + F_VAL]);
      if (s.varVx) this._wv(s.varVx, st[b + F_VX]); if (s.varVy) this._wv(s.varVy, st[b + F_VY]);
      if (s.varBounces) this._wv(s.varBounces, st[b + F_BNC]);
      if (s.kind === 'grid-step') { if (s.varCol) this._wv(s.varCol, st[b + F_A0]); if (s.varRow) this._wv(s.varRow, st[b + F_A1]); }
      const el = this.els[i];
      if (el && el.setAttribute) {
        let tf = `translate(${x.toFixed(2)}, ${y.toFixed(2)})`;
        if (Math.abs(ang) > 1e-3) tf += ` rotate(${ang.toFixed(2)})`;
        if (Math.abs(sc - 1) > 1e-3) tf += ` scale(${sc.toFixed(3)})`;
        el.setAttribute('transform', tf);
      }
    }
  }

  function registerMotion(kind, stepFn) {
    if (!kind || typeof stepFn !== 'function') return false;
    CUSTOM[String(kind).trim().toLowerCase()] = stepFn;
    return true;
  }

  const ASTMathPrimitives = {
    version: '1.0.0', EASINGS, fn: MathFn, ease, MotionRuntime: ASTMathMotionRuntime, registerMotion,
    listMotions: () => ['oscillate', 'orbit', 'patrol', 'bounce-bounds', 'follow', 'homing', 'projectile', 'spring-follow', 'tween', 'grid-step', ...Object.keys(CUSTOM)],
    listEasings: () => Object.keys(EASINGS),
    installIntoAstMath() {
      const t = global.AstMath || (typeof window !== 'undefined' ? window.AstMath : null);
      if (t && typeof t === 'object') for (const k in MathFn) if (!(k in t)) t[k] = MathFn[k];
      if (typeof Math !== 'undefined') for (const k in MathFn) if (!(k in Math)) try { Math[k] = MathFn[k]; } catch (_) {}
    },
  };

  ASTMathPrimitives.installIntoAstMath();
  global.ASTMathPrimitives = ASTMathPrimitives;
  if (typeof window !== 'undefined') window.ASTMathPrimitives = ASTMathPrimitives;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTMathPrimitives, ASTMathMotionRuntime, MathFn, EASINGS };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
