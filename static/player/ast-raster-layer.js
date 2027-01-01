/**
 * static/player/ast-raster-layer.js
 *
 * Lumina Player — Lazy-Loaded Hybrid WebGL2 / Canvas2D High-Density Raster Coprocessor
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded ONLY when a cartridge declares (:raster-layer ...) (0 KB initial boot).
 * Mounts an opt-in <canvas> aligned to the SVG stage viewBox (pointer-events: none) so SVG HUDs,
 * gestures, smartboard ink, BSL, and accessibility stay 100% crisp & interactive on top while
 * offloading 10,000+ instanced GPU particles, real-time GLSL fragment shaders, or palette-indexed
 * retro tilemaps to a single GPU draw call (with automatic Canvas2D software fallback).
 */
(function (global) {
  'use strict';

  const MAX_PARTICLES = 12000;
  const QUALITY_SCALE = Object.freeze({ LOW: 0.5, MED: 0.75, HIGH: 1.0 });
  const QUALITY_PARTICLE_CAP = Object.freeze({ LOW: 0.35, MED: 0.7, HIGH: 1.0 });

  const SHADER_PRESET_BODIES = Object.freeze({
    'wave-interference': `
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float freq = mix(10.0, 48.0, clamp(u_p0, 0.0, 1.0));
      float sep = mix(0.06, 0.44, clamp(u_p1, 0.0, 1.0));
      float damp = mix(0.4, 2.6, clamp(u_p2, 0.0, 1.0));
      float speed = mix(1.0, 7.0, clamp(u_p3, 0.0, 1.0));
      float d1 = length(uv - vec2(-sep, 0.0));
      float d2 = length(uv - vec2( sep, 0.0));
      float w1 = sin(d1 * freq - u_time * speed) * exp(-d1 * damp);
      float w2 = sin(d2 * freq - u_time * speed) * exp(-d2 * damp);
      float sum = (w1 + w2) * 0.5;
      float energy = clamp(abs(sum) * 1.45, 0.0, 1.0);
      vec3 cPos = vec3(0.10, 0.78, 0.98);
      vec3 cNeg = vec3(0.95, 0.32, 0.62);
      vec3 cBg  = vec3(0.03, 0.06, 0.14);
      vec3 col = mix(cBg, sum >= 0.0 ? cPos : cNeg, energy);
      col += vec3(0.95, 0.98, 1.0) * smoothstep(0.76, 1.0, energy) * 0.45;
      float sDot = smoothstep(0.022, 0.008, min(d1, d2));
      col = mix(col, vec3(1.0, 0.92, 0.45), sDot);
      fragColor = vec4(col, 1.0);
    `,
    'mandelbrot': `
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float zoom = pow(2.0, mix(0.0, 6.5, clamp(u_p0, 0.0, 1.0)));
      vec2 center = vec2(-0.7436 + (u_p1 - 0.5) * 0.6, 0.1318 + (u_p2 - 0.5) * 0.5);
      vec2 c = center + uv * (2.4 / zoom);
      vec2 z = vec2(0.0);
      float iter = 0.0;
      const float MAX_I = 72.0;
      for (int i = 0; i < 72; i++) {
        if (dot(z, z) > 4.0) break;
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        iter += 1.0;
      }
      if (iter >= MAX_I) {
        fragColor = vec4(0.02, 0.03, 0.08, 1.0);
      } else {
        float sm = iter - log2(log2(max(1.0001, dot(z, z)))) + 4.0;
        float h = sm * 0.085 + u_time * 0.12 + u_p3 * 3.14;
        vec3 col = 0.52 + 0.48 * cos(h + vec3(0.0, 1.8, 3.6));
        fragColor = vec4(col * 0.92, 1.0);
      }
    `,
    'magnetic-field': `
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float ang = (u_p1 - 0.5) * 3.14159 + u_time * mix(0.0, 1.2, clamp(u_p3, 0.0, 1.0));
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 nPos = dir * 0.22;
      vec2 sPos = -dir * 0.22;
      vec2 rN = uv - nPos;
      vec2 rS = uv - sPos;
      float dN = max(0.035, length(rN));
      float dS = max(0.035, length(rS));
      vec2 B = rN / (dN * dN * dN) - rS / (dS * dS * dS);
      float mag = length(B);
      float flux = atan(B.y, B.x);
      float lines = 0.5 + 0.5 * sin(flux * mix(8.0, 22.0, clamp(u_p0, 0.0, 1.0)) + log(mag + 1.0) * 5.0 - u_time * 2.0);
      float glow = clamp(log(mag * mix(0.02, 0.14, clamp(u_p2, 0.0, 1.0)) + 1.0) * 0.42, 0.0, 1.0);
      vec3 col = mix(vec3(0.03, 0.05, 0.12), vec3(0.15, 0.72, 0.98), glow);
      col += vec3(0.95, 0.78, 0.28) * pow(lines, 6.0) * glow * 0.85;
      col = mix(col, vec3(0.96, 0.25, 0.36), smoothstep(0.055, 0.032, dN));
      col = mix(col, vec3(0.22, 0.55, 0.98), smoothstep(0.055, 0.032, dS));
      fragColor = vec4(col, 1.0);
    `,
    'plasma-field': `
      vec2 uv = v_uv * mix(3.0, 9.0, clamp(u_p0, 0.0, 1.0));
      float spd = mix(0.4, 2.8, clamp(u_p3, 0.0, 1.0));
      float v = sin(uv.x + u_time * spd)
              + sin(uv.y * 1.3 - u_time * spd * 0.8)
              + sin((uv.x + uv.y) * 0.9 + u_time * spd * 0.6)
              + sin(length(uv - vec2(2.5, 1.8)) * 1.4 - u_time * spd);
      float n = 0.5 + 0.5 * sin(v * 1.2 + u_p1 * 4.0);
      vec3 col = 0.45 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + n * 4.2 + u_p2 * 2.5);
      fragColor = vec4(col * 0.85, 1.0);
    `,
    'fluid-ripples': `
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float f = mix(12.0, 40.0, clamp(u_p0, 0.0, 1.0));
      float t = u_time * mix(1.0, 5.0, clamp(u_p3, 0.0, 1.0));
      float acc = 0.0;
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        vec2 o = vec2(cos(fi * 1.57 + t * 0.25), sin(fi * 1.57 + t * 0.2)) * mix(0.08, 0.34, clamp(u_p1, 0.0, 1.0));
        float d = length(uv - o);
        acc += sin(d * f - t) / (1.0 + d * 6.0);
      }
      float e = clamp(0.5 + acc * 0.38, 0.0, 1.0);
      vec3 col = mix(vec3(0.02, 0.08, 0.18), vec3(0.14, 0.88, 0.94), e);
      col += vec3(0.95, 0.98, 1.0) * smoothstep(0.82, 0.98, e) * 0.5;
      fragColor = vec4(col, 1.0);
    `,
  });

  const PARTICLE_PRESETS = Object.freeze({
    'orbit-galaxy': 1,
    'kinetic-gas': 1,
    'vortex': 1,
    'fountain': 1,
    'stadium-confetti': 1,
  });

  const FULLSCREEN_VERT = `#version 300 es
    precision highp float;
    out vec2 v_uv;
    void main() {
      vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
      v_uv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const PARTICLE_VERT = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 a_pos;
    layout(location = 1) in float a_size;
    layout(location = 2) in vec3 a_col;
    uniform float u_dpr;
    out vec3 v_col;
    void main() {
      v_col = a_col;
      gl_Position = vec4(a_pos.x * 2.0 - 1.0, 1.0 - a_pos.y * 2.0, 0.0, 1.0);
      gl_PointSize = max(1.0, a_size * u_dpr);
    }
  `;

  const PARTICLE_FRAG = `#version 300 es
    precision mediump float;
    in vec3 v_col;
    out vec4 fragColor;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float r2 = dot(d, d);
      if (r2 > 0.25) discard;
      float alpha = smoothstep(0.25, 0.03, r2);
      fragColor = vec4(v_col, alpha * 0.92);
    }
  `;

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function hexToRgb01(hex) {
    const s = String(hex || '#38bdf8').replace('#', '').trim();
    if (s.length === 3) {
      return [
        parseInt(s[0] + s[0], 16) / 255,
        parseInt(s[1] + s[1], 16) / 255,
        parseInt(s[2] + s[2], 16) / 255,
      ];
    }
    if (s.length >= 6) {
      return [
        parseInt(s.slice(0, 2), 16) / 255,
        parseInt(s.slice(2, 4), 16) / 255,
        parseInt(s.slice(4, 6), 16) / 255,
      ];
    }
    return [0.22, 0.74, 0.97];
  }

  function buildFragmentSource(body) {
    const safeBody = String(body || SHADER_PRESET_BODIES['wave-interference']);
    if (safeBody.includes('#version')) return safeBody;
    return `#version 300 es
      precision highp float;
      in vec2 v_uv;
      uniform float u_time;
      uniform vec2 u_res;
      uniform float u_quality;
      uniform float u_p0;
      uniform float u_p1;
      uniform float u_p2;
      uniform float u_p3;
      uniform float u_p4;
      uniform float u_p5;
      uniform float u_p6;
      uniform float u_p7;
      out vec4 fragColor;
      void main() {
        ${safeBody}
      }
    `;
  }

  function compileProgram(gl, vertSrc, fragSrc) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vs || !fs) return null;
    gl.shaderSource(vs, vertSrc);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.shaderSource(fs, fragSrc);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function normalizeLayerSpec(raw, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const mode = String(raw.mode || 'shader').toLowerCase();
    const preset = String(raw.preset || (mode === 'tilemap' ? 'tilemap' : (mode === 'particles' ? 'orbit-galaxy' : 'wave-interference'))).toLowerCase();
    const uniforms = typeof raw.uniforms === 'string'
      ? raw.uniforms.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 8)
      : (Array.isArray(raw.uniforms) ? raw.uniforms.map(String).slice(0, 8) : []);
    const paletteRaw = typeof raw.palette === 'string'
      ? raw.palette.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)
      : (Array.isArray(raw.palette) && raw.palette.length > 0 ? raw.palette.map(String) : ['#38bdf8', '#a855f7', '#fbbf24', '#34d399', '#f43f5e']);
    const paletteRgb = paletteRaw.map(hexToRgb01);
    const paletteCss = paletteRaw.length > 0 ? paletteRaw : ['#38bdf8', '#a855f7', '#fbbf24', '#34d399', '#f43f5e'];

    return {
      id: String(raw.id || `raster_${idx + 1}`),
      mode,
      preset,
      presetVar: raw.presetVar ? String(raw.presetVar) : '',
      modeVar: raw.modeVar ? String(raw.modeVar) : '',
      z: String(raw.z || 'under').toLowerCase() === 'over' ? 'over' : 'under',
      opacity: clamp(raw.opacity !== undefined ? raw.opacity : 1.0, 0, 1),
      opacityVar: raw.opacityVar ? String(raw.opacityVar) : '',
      width: Math.round(clamp(raw.width !== undefined ? raw.width : 800, 64, 1920)),
      height: Math.round(clamp(raw.height !== undefined ? raw.height : 480, 64, 1080)),
      count: Math.round(clamp(raw.count !== undefined ? raw.count : 4000, 64, MAX_PARTICLES)),
      countVar: raw.countVar ? String(raw.countVar) : '',
      speedVar: raw.speedVar ? String(raw.speedVar) : '',
      uniforms,
      paletteRgb,
      paletteCss,
      glsl: typeof raw.glsl === 'string' ? raw.glsl : '',
      blend: String(raw.blend || 'normal'),
      tileSize: Math.round(clamp(raw.tileSize !== undefined ? raw.tileSize : 8, 4, 32)),
      tiles: typeof raw.tiles === 'string' ? raw.tiles.trim().split(/[\s,]+/).filter(Boolean) : (Array.isArray(raw.tiles) ? raw.tiles : []),
      mapRows: typeof raw.map === 'string' ? raw.map.trim().split(/\n|;/).map((r) => r.trim()).filter(Boolean) : (Array.isArray(raw.map) ? raw.map : []),
      mapVar: raw.mapVar ? String(raw.mapVar) : '',
    };
  }

  function createParticlePool(capacity) {
    const cap = Math.min(MAX_PARTICLES, Math.max(64, capacity | 0));
    const pool = {
      cap,
      px: new Float32Array(cap),
      py: new Float32Array(cap),
      vx: new Float32Array(cap),
      vy: new Float32Array(cap),
      phase: new Float32Array(cap),
      size: new Float32Array(cap),
      colIdx: new Uint8Array(cap),
      // Interleaved GPU vertex upload buffer [x, y, size, r, g, b]
      vboData: new Float32Array(cap * 6),
    };
    let seed = 0x9e3779b9;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < cap; i++) {
      const arm = i % 4;
      const rad = 0.04 + Math.pow(rand(), 0.72) * 0.44;
      const theta = arm * (Math.PI * 0.5) + rad * 7.2 + (rand() - 0.5) * 0.55;
      pool.px[i] = 0.5 + Math.cos(theta) * rad * 0.72;
      pool.py[i] = 0.5 + Math.sin(theta) * rad;
      pool.vx[i] = (rand() - 0.5) * 0.22;
      pool.vy[i] = (rand() - 0.5) * 0.22;
      pool.phase[i] = theta;
      pool.size[i] = 1.6 + rand() * 2.8;
      pool.colIdx[i] = i % 5;
    }
    return pool;
  }

  function stepParticlePool(pool, preset, activeCount, dtSec, p0, p1, p2, p3, paletteRgb) {
    const n = Math.min(pool.cap, activeCount | 0);
    const px = pool.px;
    const py = pool.py;
    const vx = pool.vx;
    const vy = pool.vy;
    const phase = pool.phase;
    const size = pool.size;
    const colIdx = pool.colIdx;
    const vbo = pool.vboData;
    const palLen = paletteRgb.length || 1;
    const spd = 0.25 + clamp(p3, 0, 1) * 2.4;
    const dt = clamp(dtSec, 0.001, 0.05) * spd;

    if (preset === 'orbit-galaxy') {
      const swirl = 0.55 + clamp(p0, 0, 1) * 1.9;
      const pull = 0.08 + clamp(p1, 0, 1) * 0.35;
      for (let i = 0; i < n; i++) {
        let dx = px[i] - 0.5;
        let dy = py[i] - 0.5;
        const r = Math.sqrt(dx * dx + dy * dy) + 0.025;
        const omega = (swirl / (r * 3.8 + 0.22)) * dt;
        const c = Math.cos(omega);
        const s = Math.sin(omega);
        const nx = dx * c - dy * s;
        const ny = dx * s + dy * c;
        const breathe = 1.0 + Math.sin(phase[i] + r * 9.0) * pull * dt * 0.35;
        px[i] = 0.5 + nx * breathe;
        py[i] = 0.5 + ny * breathe;
        if (px[i] < 0.01 || px[i] > 0.99 || py[i] < 0.01 || py[i] > 0.99) {
          px[i] = 0.5 + dx * 0.5;
          py[i] = 0.5 + dy * 0.5;
        }
        const rgb = paletteRgb[colIdx[i] % palLen];
        const o = i * 6;
        vbo[o] = px[i];
        vbo[o + 1] = py[i];
        vbo[o + 2] = size[i] * (0.7 + (1.0 - Math.min(1.0, r * 2.0)) * 0.75);
        vbo[o + 3] = rgb[0];
        vbo[o + 4] = rgb[1];
        vbo[o + 5] = rgb[2];
      }
      return n;
    }

    if (preset === 'vortex') {
      const curl = 2.0 + clamp(p0, 0, 1) * 6.0;
      const turb = 0.3 + clamp(p1, 0, 1) * 1.4;
      for (let i = 0; i < n; i++) {
        let x = px[i];
        let y = py[i];
        const a = Math.sin(y * curl + phase[i] * 0.15) * Math.cos(x * curl) * 6.283;
        const dx = 0.5 - x;
        const dy = 0.5 - y;
        x += (Math.cos(a) * 0.16 * turb - dy * 0.55) * dt;
        y += (Math.sin(a) * 0.16 * turb + dx * 0.55) * dt;
        if (x < 0) x += 1; else if (x > 1) x -= 1;
        if (y < 0) y += 1; else if (y > 1) y -= 1;
        px[i] = x;
        py[i] = y;
        const rgb = paletteRgb[colIdx[i] % palLen];
        const o = i * 6;
        vbo[o] = x;
        vbo[o + 1] = y;
        vbo[o + 2] = size[i];
        vbo[o + 3] = rgb[0];
        vbo[o + 4] = rgb[1];
        vbo[o + 5] = rgb[2];
      }
      return n;
    }

    // kinetic-gas / fountain / stadium-confetti
    const grav = preset === 'fountain' ? (0.45 + p1 * 0.9) : (preset === 'stadium-confetti' ? 0.16 : 0.0);
    const tempScale = preset === 'kinetic-gas' ? (0.45 + clamp(p0, 0, 1) * 2.2) : 1.0;
    for (let i = 0; i < n; i++) {
      let x = px[i] + vx[i] * dt * tempScale;
      let y = py[i] + vy[i] * dt * tempScale;
      vy[i] += grav * dt;
      if (x < 0.01) { x = 0.01; vx[i] = Math.abs(vx[i]); }
      else if (x > 0.99) { x = 0.99; vx[i] = -Math.abs(vx[i]); }
      if (y < 0.01) { y = 0.01; vy[i] = Math.abs(vy[i]); }
      else if (y > 0.99) {
        if (preset === 'fountain') {
          x = 0.5 + (vx[i] * 0.08);
          y = 0.94;
          vy[i] = -(0.45 + (i % 17) * 0.025);
        } else if (preset === 'stadium-confetti') {
          y = 0.02;
          vy[i] = 0.08 + (i % 11) * 0.015;
        } else {
          y = 0.99;
          vy[i] = -Math.abs(vy[i]);
        }
      }
      px[i] = x;
      py[i] = y;
      const rgb = paletteRgb[colIdx[i] % palLen];
      const o = i * 6;
      vbo[o] = x;
      vbo[o + 1] = y;
      vbo[o + 2] = size[i];
      vbo[o + 3] = rgb[0];
      vbo[o + 4] = rgb[1];
      vbo[o + 5] = rgb[2];
    }
    return n;
  }

  class RasterLayerRuntime {
    constructor(engine) {
      this.engine = engine || null;
      this.layers = [];
      this.elapsedSec = 0;
      this.frameCount = 0;
      this._uniformBuf = new Float32Array(8);
    }

    _readUniforms(spec) {
      const u = this._uniformBuf;
      const vars = (this.engine && this.engine.vars) || {};
      const sceneVars = (this.engine && this.engine.scene && this.engine.scene.vars) || {};
      for (let i = 0; i < 8; i++) {
        const k = spec.uniforms[i];
        if (!k) {
          u[i] = 0.5;
          continue;
        }
        const raw = Number(vars[k]);
        if (!Number.isFinite(raw)) {
          u[i] = 0.5;
          continue;
        }
        const meta = sceneVars[k];
        if (meta && typeof meta === 'object' && typeof meta.min === 'number' && typeof meta.max === 'number' && meta.max > meta.min) {
          u[i] = clamp((raw - meta.min) / (meta.max - meta.min), 0, 1);
        } else {
          u[i] = raw;
        }
      }
      return u;
    }

    _resolveModeAndPreset(spec) {
      const vars = (this.engine && this.engine.vars) || {};
      let mode = spec.mode;
      let preset = spec.preset;
      if (spec.modeVar && vars[spec.modeVar] !== undefined) {
        const mv = vars[spec.modeVar];
        if (typeof mv === 'string' && mv.trim()) mode = mv.trim().toLowerCase();
      }
      if (spec.presetVar && vars[spec.presetVar] !== undefined) {
        const pv = vars[spec.presetVar];
        if (typeof pv === 'string' && pv.trim()) {
          preset = pv.trim().toLowerCase();
        } else if (typeof pv === 'number' && Number.isFinite(pv)) {
          const idx = Math.max(0, Math.round(pv));
          const ordered = ['wave-interference', 'orbit-galaxy', 'magnetic-field', 'mandelbrot', 'vortex', 'fluid-ripples', 'kinetic-gas', 'plasma-field'];
          preset = ordered[idx % ordered.length];
        }
      }
      if (mode !== 'tilemap') {
        if (PARTICLE_PRESETS[preset]) mode = 'particles';
        else if (SHADER_PRESET_BODIES[preset]) mode = 'shader';
      }
      return { mode, preset };
    }

    _getQualityKey() {
      const q = this.engine && this.engine.renderQuality ? String(this.engine.renderQuality).toUpperCase() : 'HIGH';
      return QUALITY_SCALE[q] ? q : 'HIGH';
    }

    _resolvePoolCapacity(spec) {
      let cap = spec.count;
      const sceneVars = (this.engine && this.engine.scene && this.engine.scene.vars) || {};
      if (spec.countVar && sceneVars[spec.countVar] && typeof sceneVars[spec.countVar] === 'object') {
        const metaMax = Number(sceneVars[spec.countVar].max);
        if (Number.isFinite(metaMax) && metaMax > cap) {
          cap = Math.round(clamp(metaMax, 64, MAX_PARTICLES));
        }
      }
      return cap;
    }

    _resolveHtmlHost(container, stageSvg) {
      const isSvgNode = (node) => Boolean(
        node && (
          node.namespaceURI === 'http://www.w3.org/2000/svg' ||
          (typeof node.tagName === 'string' && /^(?:svg|g)$/i.test(node.tagName))
        )
      );

      let svgEl = stageSvg || null;
      if (!svgEl && container) {
        if (isSvgNode(container)) {
          if (typeof container.tagName === 'string' && container.tagName.toLowerCase() === 'svg') {
            svgEl = container;
          } else {
            svgEl = container.ownerSVGElement || (typeof container.closest === 'function' ? container.closest('svg') : null);
          }
        } else if (typeof container.querySelector === 'function') {
          svgEl = container.querySelector('svg');
        }
      }

      let host = container || null;
      if (isSvgNode(host)) {
        host = (svgEl && (svgEl.parentElement || svgEl.parentNode))
          || (host.parentElement && !isSvgNode(host.parentElement) ? host.parentElement : null)
          || (typeof document !== 'undefined' && typeof document.getElementById === 'function' ? document.getElementById('player-stage') : null);
      } else if (!host && svgEl) {
        host = svgEl.parentElement || svgEl.parentNode || null;
      }

      return { host, svgEl };
    }

    _createLayerInstance(spec, container, stageSvg) {
      const poolCap = this._resolvePoolCapacity(spec);
      const inst = {
        spec,
        canvas: null,
        gl: null,
        ctx2d: null,
        backend: 'headless',
        shaderPrograms: new Map(),
        particleProg: null,
        particleVbo: null,
        pool: createParticlePool(poolCap),
        imgData: null,
        imgU32: null,
        lastActiveCount: 0,
        lastMode: spec.mode,
        lastPreset: spec.preset,
        lastMapKey: '',
      };

      const { host, svgEl } = this._resolveHtmlHost(container, stageSvg);

      if (host && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        if (host.style && (!host.style.position || host.style.position === 'static')) {
          host.style.position = 'relative';
        }
        const canvas = document.createElement('canvas');
        canvas.setAttribute('data-ast-raster-layer', spec.id);
        canvas.width = spec.width;
        canvas.height = spec.height;
        canvas.style.position = 'absolute';
        canvas.style.inset = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.objectFit = 'contain';
        canvas.style.pointerEvents = 'none';
        canvas.style.opacity = String(spec.opacity);
        canvas.style.zIndex = spec.z === 'over' ? '3' : '1';
        if (spec.mode === 'tilemap') canvas.style.imageRendering = 'pixelated';

        if (svgEl && svgEl.style) {
          svgEl.style.position = 'relative';
          svgEl.style.zIndex = '2';
          svgEl.style.background = 'transparent';
        }
        if (spec.z === 'under' && svgEl && svgEl.parentNode === host) {
          host.insertBefore(canvas, svgEl);
        } else {
          host.appendChild(canvas);
        }
        inst.canvas = canvas;

        if (spec.mode !== 'tilemap' && typeof canvas.getContext === 'function') {
          let gl = null;
          try {
            gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
          } catch (_) {
            gl = null;
          }
          if (gl) {
            inst.gl = gl;
            inst.backend = 'webgl2';
            const pProg = compileProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
            if (pProg) {
              inst.particleProg = pProg;
              inst.particleVbo = gl.createBuffer();
            }
          }
        }
        if (!inst.gl && typeof canvas.getContext === 'function') {
          try {
            inst.ctx2d = canvas.getContext('2d');
            if (inst.ctx2d) inst.backend = 'canvas2d';
          } catch (_) {
            inst.ctx2d = null;
          }
        }
      }
      return inst;
    }

    _getShaderProgram(inst, preset) {
      const gl = inst.gl;
      if (!gl) return null;
      const key = inst.spec.glsl ? '__custom__' : preset;
      if (inst.shaderPrograms.has(key)) return inst.shaderPrograms.get(key);
      const body = inst.spec.glsl || SHADER_PRESET_BODIES[preset] || SHADER_PRESET_BODIES['wave-interference'];
      const prog = compileProgram(gl, FULLSCREEN_VERT, buildFragmentSource(body));
      inst.shaderPrograms.set(key, prog);
      return prog;
    }

    _renderShaderSoftware(inst, preset, u, t) {
      const ctx = inst.ctx2d;
      if (!ctx || !inst.canvas) return;
      const sw = 160;
      const sh = 96;
      if (inst.canvas.width !== sw || inst.canvas.height !== sh) {
        inst.canvas.width = sw;
        inst.canvas.height = sh;
        inst.imgData = null;
      }
      if (!inst.imgData) {
        inst.imgData = ctx.createImageData(sw, sh);
        inst.imgU32 = new Uint32Array(inst.imgData.data.buffer);
      }
      const pix = inst.imgU32;
      const freq = 10 + u[0] * 34;
      const sep = 0.08 + u[1] * 0.36;
      const speed = 1.0 + u[3] * 5.0;
      for (let y = 0; y < sh; y++) {
        const ny = (y / sh) - 0.5;
        const rowOff = y * sw;
        for (let x = 0; x < sw; x++) {
          const nx = ((x / sw) - 0.5) * (sw / sh);
          let r = 10;
          let g = 18;
          let b = 38;
          if (preset === 'mandelbrot') {
            const zoom = Math.pow(2, u[0] * 4.5);
            const cx = -0.7436 + (u[1] - 0.5) * 0.5 + nx * (2.4 / zoom);
            const cy = 0.1318 + (u[2] - 0.5) * 0.4 + ny * (2.4 / zoom);
            let zx = 0; let zy = 0; let it = 0;
            while (zx * zx + zy * zy <= 4 && it < 28) {
              const tx = zx * zx - zy * zy + cx;
              zy = 2 * zx * zy + cy;
              zx = tx;
              it++;
            }
            if (it < 28) {
              const h = it * 0.25 + t * 0.3;
              r = Math.round((0.5 + 0.48 * Math.cos(h)) * 255);
              g = Math.round((0.5 + 0.48 * Math.cos(h + 1.8)) * 255);
              b = Math.round((0.5 + 0.48 * Math.cos(h + 3.6)) * 255);
            }
          } else if (preset === 'magnetic-field') {
            const ang = (u[1] - 0.5) * Math.PI + t * (u[3] * 1.2);
            const dx = Math.cos(ang) * 0.22;
            const dy = Math.sin(ang) * 0.22;
            const rNx = nx - dx; const rNy = ny - dy;
            const rSx = nx + dx; const rSy = ny + dy;
            const dN = Math.max(0.035, Math.hypot(rNx, rNy));
            const dS = Math.max(0.035, Math.hypot(rSx, rSy));
            const invN = 1 / (dN * dN * dN);
            const invS = 1 / (dS * dS * dS);
            const bx = rNx * invN - rSx * invS;
            const by = rNy * invN - rSy * invS;
            const mag = Math.hypot(bx, by);
            const flux = Math.atan2(by, bx);
            const lines = 0.5 + 0.5 * Math.sin(flux * (8 + u[0] * 14) + Math.log(mag + 1) * 5 - t * 2);
            const glow = Math.min(1, Math.log(mag * (0.02 + u[2] * 0.12) + 1) * 0.42);
            const lineBoost = Math.pow(lines, 5) * glow * 0.85;
            r = Math.min(255, Math.round((0.03 + 0.12 * glow + 0.95 * lineBoost) * 255));
            g = Math.min(255, Math.round((0.05 + 0.67 * glow + 0.78 * lineBoost) * 255));
            b = Math.min(255, Math.round((0.12 + 0.86 * glow + 0.28 * lineBoost) * 255));
            if (dN < 0.05) { r = 245; g = 64; b = 92; }
            else if (dS < 0.05) { r = 56; g = 140; b = 250; }
          } else if (preset === 'plasma-field') {
            const px = (x / sw) * (3 + u[0] * 6);
            const py = (y / sh) * (3 + u[0] * 6);
            const spd = 0.4 + u[3] * 2.4;
            const v = Math.sin(px + t * spd) + Math.sin(py * 1.3 - t * spd * 0.8) + Math.sin((px + py) * 0.9 + t * spd * 0.6);
            const n = 0.5 + 0.5 * Math.sin(v * 1.2 + u[1] * 4);
            r = Math.round((0.45 + 0.45 * Math.cos(n * 4.2 + u[2] * 2.5)) * 217);
            g = Math.round((0.45 + 0.45 * Math.cos(2.1 + n * 4.2 + u[2] * 2.5)) * 217);
            b = Math.round((0.45 + 0.45 * Math.cos(4.2 + n * 4.2 + u[2] * 2.5)) * 217);
          } else {
            const d1 = Math.hypot(nx + sep, ny);
            const d2 = Math.hypot(nx - sep, ny);
            const v = (Math.sin(d1 * freq - t * speed) + Math.sin(d2 * freq - t * speed)) * 0.5;
            const e = Math.min(1, Math.abs(v) * 1.35);
            if (v >= 0) {
              r = Math.round(10 + e * 40);
              g = Math.round(18 + e * 210);
              b = Math.round(38 + e * 215);
            } else {
              r = Math.round(10 + e * 235);
              g = Math.round(18 + e * 75);
              b = Math.round(38 + e * 145);
            }
          }
          pix[rowOff + x] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
      }
      ctx.putImageData(inst.imgData, 0, 0);
    }

    _renderTilemap(inst, vars) {
      const ctx = inst.ctx2d;
      const spec = inst.spec;
      let rowsArr = spec.mapRows;
      let mapKey = '__static__';
      if (spec.mapVar && vars && typeof vars[spec.mapVar] === 'string' && vars[spec.mapVar].trim()) {
        mapKey = vars[spec.mapVar].trim();
        rowsArr = mapKey.split(/\n|;/).map((r) => r.trim()).filter(Boolean);
      }
      if (!ctx || !inst.canvas || !rowsArr.length) return;
      if (inst.lastMapKey === mapKey) return;
      inst.lastMapKey = mapKey;
      const ts = spec.tileSize;
      const rows = rowsArr.length;
      const cols = rowsArr[0].length;
      const tw = Math.max(16, cols * ts);
      const th = Math.max(16, rows * ts);
      if (inst.canvas.width !== tw || inst.canvas.height !== th) {
        inst.canvas.width = tw;
        inst.canvas.height = th;
      }
      ctx.clearRect(0, 0, tw, th);
      const pal = spec.paletteCss;
      for (let ry = 0; ry < rows; ry++) {
        const row = rowsArr[ry];
        for (let cx = 0; cx < row.length; cx++) {
          const tileIdx = parseInt(row[cx], 16);
          if (!Number.isFinite(tileIdx)) continue;
          const tileHex = spec.tiles[tileIdx];
          if (!tileHex) {
            ctx.fillStyle = pal[tileIdx % pal.length];
            ctx.fillRect(cx * ts, ry * ts, ts, ts);
            continue;
          }
          for (let py = 0; py < ts; py++) {
            for (let px = 0; px < ts; px++) {
              const pIdx = parseInt(tileHex[py * ts + px], 16);
              if (!pIdx) continue;
              ctx.fillStyle = pal[pIdx % pal.length];
              ctx.fillRect(cx * ts + px, ry * ts + py, 1, 1);
            }
          }
        }
      }
    }

    mount(scene, container, stageSvg) {
      this.unmount();
      if (!scene || !Array.isArray(scene.rasterLayers) || scene.rasterLayers.length === 0) {
        return false;
      }
      this.elapsedSec = 0;
      this.frameCount = 0;
      for (let i = 0; i < scene.rasterLayers.length; i++) {
        const spec = normalizeLayerSpec(scene.rasterLayers[i], i);
        if (!spec) continue;
        this.layers.push(this._createLayerInstance(spec, container, stageSvg));
      }
      if (this.layers.length > 0) {
        this.render(0.016);
      }
      return this.layers.length > 0;
    }

    hasActive() {
      return this.layers.length > 0;
    }

    render(dtSec) {
      if (this.layers.length === 0) return false;
      const dt = clamp(dtSec !== undefined ? dtSec : 0.016, 0, 0.05);
      this.elapsedSec += dt;
      this.frameCount++;

      const qKey = this._getQualityKey();
      const qScale = QUALITY_SCALE[qKey];
      const qPartCap = QUALITY_PARTICLE_CAP[qKey];
      const vars = (this.engine && this.engine.vars) || {};

      for (let li = 0; li < this.layers.length; li++) {
        const inst = this.layers[li];
        const spec = inst.spec;
        const { mode, preset } = this._resolveModeAndPreset(spec);
        inst.lastMode = mode;
        inst.lastPreset = preset;

        let curOpacity = spec.opacity;
        if (spec.opacityVar && vars[spec.opacityVar] !== undefined) {
          curOpacity = clamp(vars[spec.opacityVar], 0, 1);
          if (inst.canvas) inst.canvas.style.opacity = String(curOpacity);
        }
        if (curOpacity <= 0.005) {
          inst.lastActiveCount = 0;
          continue;
        }

        const u = this._readUniforms(spec);

        if (mode === 'tilemap') {
          this._renderTilemap(inst, vars);
          continue;
        }

        if (mode === 'particles') {
          const reqCount = spec.countVar && Number.isFinite(Number(vars[spec.countVar]))
            ? Math.round(clamp(vars[spec.countVar], 64, inst.pool.cap))
            : spec.count;
          const activeCount = Math.max(64, Math.min(inst.pool.cap, Math.round(reqCount * qPartCap)));
          inst.lastActiveCount = stepParticlePool(inst.pool, preset, activeCount, dt, u[0], u[1], u[2], u[3], spec.paletteRgb);
          const isOverlay = spec.z === 'over';

          if (inst.gl && inst.particleProg && inst.particleVbo) {
            const gl = inst.gl;
            const w = Math.max(64, Math.round(spec.width * qScale));
            const h = Math.max(64, Math.round(spec.height * qScale));
            if (inst.canvas.width !== w || inst.canvas.height !== h) {
              inst.canvas.width = w;
              inst.canvas.height = h;
            }
            gl.viewport(0, 0, w, h);
            if (isOverlay) {
              gl.clearColor(0.0, 0.0, 0.0, 0.0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.enable(gl.BLEND);
              gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            } else {
              gl.clearColor(0.02, 0.04, 0.10, 1.0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.enable(gl.BLEND);
              gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            }
            gl.useProgram(inst.particleProg);
            const uDpr = gl.getUniformLocation(inst.particleProg, 'u_dpr');
            if (uDpr) gl.uniform1f(uDpr, qScale);
            gl.bindBuffer(gl.ARRAY_BUFFER, inst.particleVbo);
            gl.bufferData(gl.ARRAY_BUFFER, inst.pool.vboData.subarray(0, activeCount * 6), gl.STREAM_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
            gl.enableVertexAttribArray(1);
            gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 24, 8);
            gl.enableVertexAttribArray(2);
            gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);
            gl.drawArrays(gl.POINTS, 0, activeCount);
          } else if (inst.ctx2d && inst.canvas) {
            const ctx = inst.ctx2d;
            const w = Math.max(64, Math.round(spec.width * qScale));
            const h = Math.max(64, Math.round(spec.height * qScale));
            if (inst.canvas.width !== w || inst.canvas.height !== h) {
              inst.canvas.width = w;
              inst.canvas.height = h;
            }
            if (isOverlay) {
              ctx.clearRect(0, 0, w, h);
            } else {
              ctx.fillStyle = '#050a19';
              ctx.fillRect(0, 0, w, h);
            }
            const pal = spec.paletteCss;
            const px = inst.pool.px;
            const py = inst.pool.py;
            const sz = inst.pool.size;
            const ci = inst.pool.colIdx;
            const drawN = Math.min(activeCount, 2500);
            for (let i = 0; i < drawN; i++) {
              ctx.fillStyle = pal[ci[i] % pal.length];
              const s = sz[i] * qScale;
              ctx.fillRect(px[i] * w, py[i] * h, s, s);
            }
          }
          continue;
        }

        // Shader mode (WebGL2 fullscreen pass or Canvas2D pixel fallback)
        if (inst.gl) {
          const prog = this._getShaderProgram(inst, preset);
          if (prog) {
            const gl = inst.gl;
            const w = Math.max(64, Math.round(spec.width * qScale));
            const h = Math.max(64, Math.round(spec.height * qScale));
            if (inst.canvas.width !== w || inst.canvas.height !== h) {
              inst.canvas.width = w;
              inst.canvas.height = h;
            }
            gl.viewport(0, 0, w, h);
            gl.disable(gl.BLEND);
            gl.useProgram(prog);
            gl.uniform1f(gl.getUniformLocation(prog, 'u_time'), this.elapsedSec);
            gl.uniform2f(gl.getUniformLocation(prog, 'u_res'), w, h);
            gl.uniform1f(gl.getUniformLocation(prog, 'u_quality'), qScale);
            for (let ui = 0; ui < 8; ui++) {
              gl.uniform1f(gl.getUniformLocation(prog, `u_p${ui}`), u[ui]);
            }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
        } else if (inst.ctx2d) {
          this._renderShaderSoftware(inst, preset, u, this.elapsedSec);
        }
      }
      return true;
    }

    reset() {
      this.elapsedSec = 0;
      for (let i = 0; i < this.layers.length; i++) {
        this.layers[i].pool = createParticlePool(this.layers[i].pool.cap);
      }
      return this.render(0.016);
    }

    unmount() {
      for (let i = 0; i < this.layers.length; i++) {
        const inst = this.layers[i];
        if (inst.gl) {
          try {
            if (inst.particleVbo) inst.gl.deleteBuffer(inst.particleVbo);
            if (inst.particleProg) inst.gl.deleteProgram(inst.particleProg);
            for (const p of inst.shaderPrograms.values()) {
              if (p) inst.gl.deleteProgram(p);
            }
          } catch (_) {}
        }
        if (inst.canvas && inst.canvas.parentNode) {
          try { inst.canvas.parentNode.removeChild(inst.canvas); } catch (_) {}
        }
      }
      this.layers.length = 0;
    }

    getStats() {
      const first = this.layers[0] || null;
      return {
        mounted: this.layers.length > 0,
        layerCount: this.layers.length,
        backend: first ? first.backend : 'none',
        mode: first ? first.lastMode : null,
        preset: first ? first.lastPreset : null,
        activeParticles: first ? first.lastActiveCount : 0,
        frameCount: this.frameCount,
        elapsedSec: this.elapsedSec,
      };
    }
  }

  const api = {
    version: '1.0.0',
    MAX_PARTICLES,
    SHADER_PRESETS: Object.keys(SHADER_PRESET_BODIES),
    PARTICLE_PRESETS: Object.keys(PARTICLE_PRESETS),
    normalizeLayerSpec,
    createParticlePool,
    stepParticlePool,
    RasterLayerRuntime,
  };

  global.ASTRasterLayer = api;
  if (typeof window !== 'undefined') window.ASTRasterLayer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
