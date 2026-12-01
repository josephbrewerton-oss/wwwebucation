/**
 * static/player/ast-phet-gestures.js
 *
 * St Joseph's AST Vector Media Player — Lazy-Loaded PhET Interaction Primitives & Domain Solvers
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Loaded strictly on demand via ASTLazyLoader.ensurePhetGestures() ONLY when a mounted
 * PhET cartridge declares `phet-*` gesture primitives or actions (0 KB initial SPA boot cost).
 *
 * Implements reusable PhET Scenery / Sun / Scenery-PhET interaction primitives in pure W3C SVG DOM:
 *   - `phet-switch`       : Tactile Toggle / Knife Switch (open/closed state + audio click)
 *   - `phet-probe`        : Draggable Spatial Sensor Probe (Voltmeter, pH/Molarity, Thermometer, Wave, Motion)
 *   - `phet-toolbox-slot` : Click-to-Swap Component Toolbox (Bulb / Resistor / High-R Coil / Wire / Extracted Sprites)
 *   - `phet-drag-control` : Direct On-Stage Apparatus Drag Handle (Piston, Cart, Liquid Level, Wave Source)
 *   - Actions             : `phet-toggle-var`, `phet-select-load`, `phet-reset-workbench`
 */
(function (global) {
  'use strict';

  const LOAD_RESISTANCE_MULT = Object.freeze([1.0, 2.0, 4.0, 0.25]);
  const LOAD_LABELS = Object.freeze(['Bulb', 'Resistor', 'High-R Coil', 'Wire (Low R)']);

  function clamp(val, min, max) {
    if (!Number.isFinite(val)) return min;
    return val < min ? min : (val > max ? max : val);
  }

  function snapStep(val, step, min, max) {
    const clamped = clamp(val, min, max);
    if (!Number.isFinite(step) || step <= 0) return clamped;
    const snapped = Math.round((clamped - min) / step) * step + min;
    return Number(clamp(snapped, min, max).toFixed(4));
  }

  function readNumVar(engine, name, fallback) {
    if (!engine || !engine.vars || !name) return fallback;
    const v = Number(engine.vars[name]);
    return Number.isFinite(v) ? v : fallback;
  }

  function writeVar(vm, name, value) {
    if (!name) return;
    if (vm && typeof vm._writeEngineVar === 'function') {
      vm._writeEngineVar(name, value);
    } else if (vm && vm.engine && vm.engine.vars) {
      vm.engine.vars[name] = value;
      if (typeof vm.engine.update === 'function') {
        vm.engine.update(vm.engine.progress || 0);
      }
    }
  }

  function playToneSafe(vm, freq, wave, duration, gain) {
    if (vm && typeof vm.playAudioTone === 'function') {
      try { vm.playAudioTone(freq, wave || 'triangle', duration || 0.05, gain || 0.12); } catch (_) {}
    }
  }

  /**
   * Computes deterministic physical sensor readings at SVG stage point (x, y) for a PhET workbench.
   * Zero DOM allocations, zero eval, pure finite math.
   */
  function solveProbeReading(domain, x, y, vars, g) {
    const v = vars || {};
    const dom = String(domain || 'circuit').toLowerCase();

    if (dom === 'circuit') {
      const voltKey = (g && g.voltVar) || 'maximumVoltage';
      const resKey = (g && g.resVar) || 'resistance';
      const swKey = (g && g.switchVar) || 'switchClosed';
      const loadKey = (g && g.loadVar) || 'loadMode';
      const brKey = (g && g.branchVar) || 'parallelMode';

      const V = Math.max(0.5, Number.isFinite(Number(v[voltKey])) ? Number(v[voltKey]) : (Number.isFinite(Number(v.voltage)) ? Number(v.voltage) : 12.0));
      const baseR = Math.max(0.1, Number.isFinite(Number(v[resKey])) ? Number(v[resKey]) : 4.0);
      const swClosed = v[swKey] === undefined ? 1 : (Number(v[swKey]) >= 0.5 ? 1 : 0);
      const loadIdx = clamp(Math.round(Number(v[loadKey]) || 0), 0, LOAD_RESISTANCE_MULT.length - 1);
      const parallel = Number(v[brKey]) >= 0.5 ? 1 : 0;

      const loadMult = LOAD_RESISTANCE_MULT[loadIdx];
      const rMain = Math.max(0.1, baseR * loadMult);
      const rEq = parallel ? (rMain * 0.5) : rMain;
      const I = swClosed ? (V / rEq) : 0;
      const P = V * I;

      // Spatial circuit node mapping (matches standard 800x480 PhET circuit workbench geometry)
      // Left battery rail: x < 165, Top rail: y < 190, Right rail: x > 410, Bottom rail: y > 265, Parallel center: 175..395 & 190..265
      let reading = 0;
      let zone = 'Open Air';
      let formatted = '0.00 V';

      if (x >= 55 && x <= 165 && y >= 135 && y <= 340) {
        reading = y < 235 ? V : 0;
        zone = y < 235 ? 'Battery (+)' : 'Battery (−)';
        formatted = reading.toFixed(2) + ' V';
      } else if (x >= 165 && x <= 415 && y >= 115 && y <= 195) {
        if (!swClosed && x > 210) {
          reading = 0;
          zone = 'Switch Open';
          formatted = '0.00 V';
        } else {
          // Voltage drop across top bulb/load
          reading = x < 284 ? V : (swClosed ? V * 0.5 : 0);
          zone = x < 284 ? 'Top Rail (+)' : 'Post-Load Node';
          formatted = reading.toFixed(2) + ' V';
        }
      } else if (parallel && x >= 170 && x <= 405 && y > 195 && y < 265) {
        reading = swClosed ? (I * 0.5) : 0;
        zone = 'Parallel Branch';
        formatted = reading.toFixed(2) + ' A';
      } else if (x > 415 && x <= 515 && y >= 135 && y <= 340) {
        reading = I;
        zone = 'Ammeter Rail';
        formatted = I.toFixed(2) + ' A';
      } else if (x >= 165 && x <= 415 && y >= 265 && y <= 345) {
        reading = swClosed ? (x > 284 ? V * 0.5 : 0) : 0;
        zone = x > 284 ? 'Resistor Input' : 'Return Ground';
        formatted = reading.toFixed(2) + ' V';
      } else {
        reading = swClosed ? P : 0;
        zone = swClosed ? 'Circuit Power' : 'Open Circuit';
        formatted = swClosed ? (P.toFixed(1) + ' W') : '0.00 V';
      }

      return {
        value: Number(reading.toFixed(3)),
        formatted,
        zone,
        current: Number(I.toFixed(3)),
        power: Number(P.toFixed(2)),
        rEq: Number(rEq.toFixed(3)),
        loadLabel: LOAD_LABELS[loadIdx]
      };
    }

    if (dom === 'chemistry') {
      const concKey = (g && g.var) || 'concentration';
      const conc = Number.isFinite(Number(v[concKey])) ? Number(v[concKey]) : 0.8;
      const inLiquid = x >= 160 && x <= 408 && y >= 200 && y <= 385;
      const reading = inLiquid ? conc : 0;
      return {
        value: Number(reading.toFixed(3)),
        formatted: inLiquid ? (conc.toFixed(2) + ' M') : 'Air (0.00)',
        zone: inLiquid ? 'Solution' : 'Outside Beaker'
      };
    }

    if (dom === 'gas') {
      const tempKey = (g && g.var) || 'temperature';
      const T = Number.isFinite(Number(v[tempKey])) ? Number(v[tempKey]) : 300;
      const inChamber = x >= 92 && x <= 412 && y >= 135 && y <= 375;
      const pressureAtm = inChamber ? Math.max(0.1, (T / 300) * 1.0) : 1.0;
      return {
        value: Number(pressureAtm.toFixed(3)),
        formatted: inChamber ? (pressureAtm.toFixed(2) + ' atm') : '1.00 atm',
        zone: inChamber ? 'Gas Chamber' : 'Ambient'
      };
    }

    if (dom === 'mechanics') {
      const fKey = (g && g.var) || 'velocity';
      const vel = Number.isFinite(Number(v[fKey])) ? Number(v[fKey]) : 10;
      const onTrack = x >= 68 && x <= 500 && y >= 210 && y <= 345;
      const reading = onTrack ? vel : 0;
      return {
        value: Number(reading.toFixed(2)),
        formatted: onTrack ? (vel.toFixed(1) + ' m/s') : 'Off Track',
        zone: onTrack ? 'Track Sensor' : 'Free Space'
      };
    }

    if (dom === 'biology') {
      const valueKey = (g && (g.valueVar || g.var)) || 'liveVm';
      const rawVm = Number(v[valueKey]);
      const vmNow = Number.isFinite(rawVm)
        ? rawVm
        : (Number.isFinite(Number(v.membranePotential)) ? Number(v.membranePotential) : -65);
      const memTop = Number.isFinite(Number(g && g.memTop)) ? Number(g.memTop) : 168;
      const memBot = Number.isFinite(Number(g && g.memBot)) ? Number(g.memBot) : 214;
      const midX = Number.isFinite(Number(g && g.midX)) ? Number(g.midX) : 284;
      const naOutVal = Number.isFinite(Number(v.naOutConc)) ? Number(v.naOutConc) : 145;
      const kInVal = Number.isFinite(Number(v.kInConc)) ? Number(v.kInConc) : 140;
      if (y < memTop) {
        return {
          value: 0,
          formatted: '0.0 mV (Ref)',
          zone: 'Extracellular Na⁺'
        };
      }
      if (y <= memBot) {
        const isNaSide = x < midX;
        return {
          value: Number(vmNow.toFixed(1)),
          formatted: isNaSide ? ('Na⁺ Gate (' + naOutVal.toFixed(0) + 'mM)') : ('K⁺ Gate (' + kInVal.toFixed(0) + 'mM)'),
          zone: isNaSide ? 'Na⁺ Channel' : 'K⁺ Channel'
        };
      }
      return {
        value: Number(vmNow.toFixed(1)),
        formatted: vmNow.toFixed(1) + ' mV',
        zone: 'Axoplasm (Inside)'
      };
    }

    // Wave / General optical probe
    const fKey = (g && g.var) || 'frequency';
    const freq = Number.isFinite(Number(v[fKey])) ? Number(v[fKey]) : 2.0;
    const phase = ((x - 64) / 440) * Math.PI * 2;
    const disp = Math.sin(phase) * freq;
    return {
      value: Number(disp.toFixed(3)),
      formatted: disp.toFixed(2) + ' u',
      zone: 'Wave Field'
    };
  }

  function updateProbeDom(stageSvg, probeResult) {
    if (!stageSvg || !probeResult) return;
    const valNode = stageSvg.querySelector('#phet-probe-val');
    if (valNode) valNode.textContent = probeResult.formatted;
    const zoneNode = stageSvg.querySelector('#phet-probe-zone');
    if (zoneNode) zoneNode.textContent = probeResult.zone;
  }

  function refreshActiveProbes(vm, scene) {
    if (!vm || !vm.engine || !vm.stageSvg) return;
    const gestures = typeof vm._getNormalizedSceneGestures === 'function'
      ? vm._getNormalizedSceneGestures(scene || vm.engine.scene)
      : ((scene && scene.gestures) || []);
    for (let i = 0; i < gestures.length; i++) {
      const g = gestures[i];
      if (!g || g.type !== 'phet-probe') continue;
      const px = readNumVar(vm.engine, g.varX || 'probeX', 284);
      const py = readNumVar(vm.engine, g.varY || 'probeY', 175);
      const res = solveProbeReading(g.domain || 'circuit', px, py, vm.engine.vars, g);
      if (g.readoutVar && vm.engine.vars) {
        vm.engine.vars[g.readoutVar] = res.value;
      }
      updateProbeDom(vm.stageSvg, res);
    }
  }

  /**
   * 1. `phet-switch` — PhET Toggle / Knife Switch
   */
  const phetSwitchSkill = {
    enhance(el) {
      if (!el || !el.style) return;
      el.style.cursor = 'pointer';
      el.setAttribute('data-phet-skill', 'phet-switch');
    },
    onPointerDown(e, g, _hitEl, _svgPt, scene, vm) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const varName = g.var || g.toggleVar || 'switchClosed';
      const cur = readNumVar(vm && vm.engine, varName, 1);
      const next = cur >= 0.5 ? 0 : 1;
      writeVar(vm, varName, next);
      playToneSafe(vm, next ? 587.33 : 329.63, 'triangle', 0.055, 0.14);
      refreshActiveProbes(vm, scene);
      return true;
    }
  };

  /**
   * 2. `phet-toolbox-slot` — PhET Component Toolbox Swapper
   */
  const phetToolboxSlotSkill = {
    enhance(el) {
      if (!el || !el.style) return;
      el.style.cursor = 'pointer';
      el.setAttribute('data-phet-skill', 'phet-toolbox-slot');
    },
    onPointerDown(e, g, hitEl, _svgPt, scene, vm) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const varName = g.var || g.setVar || 'loadMode';
      const rawAttr = hitEl && typeof hitEl.getAttribute === 'function'
        ? hitEl.getAttribute(g.attr || 'data-load-mode')
        : null;
      const parsed = rawAttr !== null && rawAttr !== '' ? Number(rawAttr) : Number(g.val);
      const nextVal = Number.isFinite(parsed)
        ? clamp(Math.round(parsed), 0, LOAD_RESISTANCE_MULT.length - 1)
        : ((Math.round(readNumVar(vm && vm.engine, varName, 0)) + 1) % LOAD_RESISTANCE_MULT.length);
      writeVar(vm, varName, nextVal);
      playToneSafe(vm, 440 + nextVal * 70, 'sine', 0.06, 0.13);
      refreshActiveProbes(vm, scene);
      return true;
    }
  };

  /**
   * 3. `phet-probe` — Draggable Spatial Physics Probe (Voltmeter / Ammeter / pH / Gas / Wave)
   */
  const phetProbeSkill = {
    enhance(el, g, scene, vm) {
      if (!el || !el.style) return;
      el.style.cursor = 'grab';
      el.setAttribute('data-phet-skill', 'phet-probe');
      refreshActiveProbes(vm, scene);
    },
    onPointerDown(e, g, hitEl, svgPt, scene, vm) {
      if (!vm || !vm.stageSvg || !vm.engine) return false;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const varX = g.varX || 'probeX';
      const varY = g.varY || 'probeY';
      const minX = Number.isFinite(g.minX) ? g.minX : 55;
      const maxX = Number.isFinite(g.maxX) ? g.maxX : 515;
      const minY = Number.isFinite(g.minY) ? g.minY : 115;
      const maxY = Number.isFinite(g.maxY) ? g.maxY : 380;

      const curX = readNumVar(vm.engine, varX, svgPt.x);
      const curY = readNumVar(vm.engine, varY, svgPt.y);
      const offsetX = curX - svgPt.x;
      const offsetY = curY - svgPt.y;

      hitEl.style.cursor = 'grabbing';
      playToneSafe(vm, 420, 'triangle', 0.04, 0.1);

      const applyPoint = (pt) => {
        const nx = Number(clamp(pt.x + offsetX, minX, maxX).toFixed(1));
        const ny = Number(clamp(pt.y + offsetY, minY, maxY).toFixed(1));
        const res = solveProbeReading(g.domain || 'circuit', nx, ny, vm.engine.vars, g);
        if (vm.engine.vars) {
          vm.engine.vars[varX] = nx;
          vm.engine.vars[varY] = ny;
          if (g.readoutVar) vm.engine.vars[g.readoutVar] = res.value;
        }
        if (typeof vm.engine.update === 'function') {
          vm.engine.update(vm.engine.progress || 0);
        }
        updateProbeDom(vm.stageSvg, res);
      };

      const onMove = (ev) => {
        const pt = typeof vm.screenToSvg === 'function'
          ? vm.screenToSvg(ev.clientX, ev.clientY)
          : { x: ev.clientX, y: ev.clientY };
        applyPoint(pt);
      };
      const onUp = () => {
        hitEl.style.cursor = 'grab';
        playToneSafe(vm, 520, 'sine', 0.04, 0.08);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }
      applyPoint(svgPt);
      return true;
    }
  };

  /**
   * 4. `phet-drag-control` — Direct On-Stage Apparatus Drag Handle (Piston, Cart, Wave Pin)
   */
  const phetDragControlSkill = {
    enhance(el, g) {
      if (!el || !el.style) return;
      el.style.cursor = g.axis === 'y' ? 'ns-resize' : (g.axis === 'x' ? 'ew-resize' : 'grab');
      el.setAttribute('data-phet-skill', 'phet-drag-control');
    },
    onPointerDown(e, g, hitEl, svgPt, scene, vm) {
      if (!vm || !vm.engine || !g.var) return false;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const axis = g.axis === 'y' ? 'y' : 'x';
      const varMeta = (scene && scene.vars && scene.vars[g.var]) || {};
      const minVal = Number.isFinite(varMeta.min) ? varMeta.min : (Number.isFinite(g.min) ? g.min : 0);
      const maxVal = Number.isFinite(varMeta.max) ? varMeta.max : (Number.isFinite(g.max) ? g.max : 100);
      const stepVal = Number.isFinite(varMeta.step) ? varMeta.step : (Number.isFinite(g.step) ? g.step : 0);
      const minPx = Number.isFinite(g.minPx) ? g.minPx : (axis === 'y' ? 120 : 90);
      const maxPx = Number.isFinite(g.maxPx) ? g.maxPx : (axis === 'y' ? 320 : 470);
      const invert = Boolean(g.invert);

      const updateFromPt = (pt) => {
        const coord = axis === 'y' ? pt.y : pt.x;
        let ratio = (coord - minPx) / Math.max(1, maxPx - minPx);
        ratio = clamp(ratio, 0, 1);
        if (invert) ratio = 1 - ratio;
        const mapped = snapStep(minVal + ratio * (maxVal - minVal), stepVal, minVal, maxVal);
        writeVar(vm, g.var, mapped);
        refreshActiveProbes(vm, scene);
      };

      const onMove = (ev) => {
        const pt = typeof vm.screenToSvg === 'function'
          ? vm.screenToSvg(ev.clientX, ev.clientY)
          : { x: ev.clientX, y: ev.clientY };
        updateFromPt(pt);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }
      updateFromPt(svgPt);
      playToneSafe(vm, 480, 'triangle', 0.04, 0.1);
      return true;
    }
  };

  /**
   * Pure helper: parse declarative socket coordinate list `"x1,y1;x2,y2;..."` into finite points.
   */
  function parseSockets(raw) {
    if (Array.isArray(raw)) {
      const arr = [];
      for (let i = 0; i < raw.length && arr.length < 32; i++) {
        const pt = raw[i];
        if (pt && Number.isFinite(Number(pt.x)) && Number.isFinite(Number(pt.y))) {
          arr.push({ x: Number(pt.x), y: Number(pt.y), index: arr.length });
        }
      }
      return arr;
    }
    if (typeof raw !== 'string' || !raw.trim()) return [];
    const parts = raw.split(';');
    const out = [];
    for (let i = 0; i < parts.length && out.length < 32; i++) {
      const pair = parts[i].trim().split(',');
      if (pair.length < 2) continue;
      const sx = Number(pair[0].trim());
      const sy = Number(pair[1].trim());
      if (Number.isFinite(sx) && Number.isFinite(sy)) {
        out.push({ x: sx, y: sy, index: out.length });
      }
    }
    return out;
  }

  /**
   * Pure helper: find nearest socket within snapRadius.
   */
  function solveNearestSocket(x, y, socketsRaw, snapRadius) {
    const sockets = parseSockets(socketsRaw);
    const radius = Number.isFinite(Number(snapRadius)) && Number(snapRadius) > 0 ? Number(snapRadius) : 44;
    let bestIdx = -1;
    let bestDist = Infinity;
    let bestX = x;
    let bestY = y;
    for (let i = 0; i < sockets.length; i++) {
      const dx = x - sockets[i].x;
      const dy = y - sockets[i].y;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        if (d <= radius) {
          bestIdx = sockets[i].index;
          bestX = sockets[i].x;
          bestY = sockets[i].y;
        }
      }
    }
    return {
      snapped: bestIdx !== -1,
      index: bestIdx,
      x: Number(bestX.toFixed(1)),
      y: Number(bestY.toFixed(1)),
      dist: Number.isFinite(bestDist) ? Number(bestDist.toFixed(2)) : Infinity
    };
  }

  /**
   * Pure helper: convert SVG point (x, y) relative to pivot (cx, cy) into a clamped, step-snapped angle in degrees.
   */
  function solveRotaryAngle(x, y, cx, cy, minDeg, maxDeg, stepDeg, offsetDeg) {
    const lo = Number.isFinite(Number(minDeg)) ? Number(minDeg) : -90;
    const hi = Number.isFinite(Number(maxDeg)) ? Number(maxDeg) : 90;
    const off = Number.isFinite(Number(offsetDeg)) ? Number(offsetDeg) : 0;
    let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + off;
    if (lo >= 0 && hi > 180) {
      deg = ((deg % 360) + 360) % 360;
    } else {
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
    }
    return snapStep(deg, Number.isFinite(Number(stepDeg)) ? Number(stepDeg) : 1, lo, hi);
  }

  /**
   * Pure helper: advance an emitter quantity by rate * dt with strict finite clamping & step snapping.
   */
  function stepEmitterValue(currentVal, ratePerSec, dtSec, minVal, maxVal, stepVal) {
    const cur = Number.isFinite(Number(currentVal)) ? Number(currentVal) : minVal;
    const dt = clamp(Number.isFinite(Number(dtSec)) ? Number(dtSec) : 0, 0, 0.25);
    const rate = Number.isFinite(Number(ratePerSec)) ? Number(ratePerSec) : 0;
    return snapStep(cur + rate * dt, stepVal, minVal, maxVal);
  }

  /**
   * 5. `phet-snap-socket` — Magnetic Snap-to-Socket Placement (Circuit Nodes, Molecule Bonds, Grid Cells)
   */
  const phetSnapSocketSkill = {
    enhance(el) {
      if (!el || !el.style) return;
      el.style.cursor = 'grab';
      el.setAttribute('data-phet-skill', 'phet-snap-socket');
    },
    onPointerDown(e, g, hitEl, svgPt, scene, vm) {
      if (!vm || !vm.engine) return false;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const varX = g.varX || 'snapX';
      const varY = g.varY || 'snapY';
      const slotVar = g.slotVar || 'socketSlot';
      const sockets = parseSockets(g.sockets);
      const snapRadius = Number.isFinite(Number(g.snapRadius)) ? Number(g.snapRadius) : 48;
      const minX = Number.isFinite(g.minX) ? g.minX : 55;
      const maxX = Number.isFinite(g.maxX) ? g.maxX : 515;
      const minY = Number.isFinite(g.minY) ? g.minY : 110;
      const maxY = Number.isFinite(g.maxY) ? g.maxY : 385;
      const slotVals = typeof g.slotVals === 'string' && g.slotVals.trim()
        ? g.slotVals.split(',').map((s) => Number(s.trim()))
        : null;

      const curX = readNumVar(vm.engine, varX, svgPt.x);
      const curY = readNumVar(vm.engine, varY, svgPt.y);
      const offsetX = curX - svgPt.x;
      const offsetY = curY - svgPt.y;
      let lastPt = { x: svgPt.x, y: svgPt.y };

      if (hitEl && hitEl.style) hitEl.style.cursor = 'grabbing';

      const commitPoint = (pt, finalSnap) => {
        const rawX = clamp(pt.x + offsetX, minX, maxX);
        const rawY = clamp(pt.y + offsetY, minY, maxY);
        const effRadius = finalSnap ? snapRadius : snapRadius * 0.55;
        const solved = solveNearestSocket(rawX, rawY, sockets, effRadius);
        const outX = solved.snapped ? solved.x : Number(rawX.toFixed(1));
        const outY = solved.snapped ? solved.y : Number(rawY.toFixed(1));

        if (vm.engine.vars) {
          vm.engine.vars[varX] = outX;
          vm.engine.vars[varY] = outY;
          if (slotVar) vm.engine.vars[slotVar] = solved.index;
          if (g.var && solved.snapped) {
            const mapped = slotVals && Number.isFinite(slotVals[solved.index]) ? slotVals[solved.index] : solved.index;
            vm.engine.vars[g.var] = mapped;
          }
        }
        if (typeof vm.engine.update === 'function') {
          vm.engine.update(vm.engine.progress || 0);
        }
        refreshActiveProbes(vm, scene);
        return solved;
      };

      const onMove = (ev) => {
        const pt = typeof vm.screenToSvg === 'function'
          ? vm.screenToSvg(ev.clientX, ev.clientY)
          : { x: ev.clientX, y: ev.clientY };
        lastPt = pt;
        commitPoint(pt, false);
      };
      const onUp = () => {
        if (hitEl && hitEl.style) hitEl.style.cursor = 'grab';
        const res = commitPoint(lastPt, true);
        playToneSafe(vm, res.snapped ? 659.25 : 329.63, 'triangle', 0.055, 0.13);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }
      const initRes = commitPoint(svgPt, true);
      playToneSafe(vm, initRes.snapped ? 587.33 : 420, 'triangle', 0.045, 0.1);
      return true;
    }
  };

  /**
   * 6. `phet-rotary-dial` — Circular Angular Drag Handle (Ramp Tilt, Launch Angle, Mirror/Prism/Magnet Orientation)
   */
  const phetRotaryDialSkill = {
    enhance(el) {
      if (!el || !el.style) return;
      el.style.cursor = 'grab';
      el.setAttribute('data-phet-skill', 'phet-rotary-dial');
    },
    onPointerDown(e, g, hitEl, svgPt, scene, vm) {
      if (!vm || !vm.engine || !g.var) return false;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const cx = Number.isFinite(g.cx) ? g.cx : 284;
      const cy = Number.isFinite(g.cy) ? g.cy : 240;
      const varMeta = (scene && scene.vars && scene.vars[g.var]) || {};
      const minDeg = Number.isFinite(g.min) ? g.min : (Number.isFinite(varMeta.min) ? varMeta.min : -45);
      const maxDeg = Number.isFinite(g.max) ? g.max : (Number.isFinite(varMeta.max) ? varMeta.max : 45);
      const stepDeg = Number.isFinite(g.step) ? g.step : (Number.isFinite(varMeta.step) ? varMeta.step : 1);
      const offsetDeg = Number.isFinite(g.angleOffset) ? g.angleOffset : 0;

      if (hitEl && hitEl.style) hitEl.style.cursor = 'grabbing';

      const applyAngle = (pt) => {
        const angle = solveRotaryAngle(pt.x, pt.y, cx, cy, minDeg, maxDeg, stepDeg, offsetDeg);
        writeVar(vm, g.var, angle);
        refreshActiveProbes(vm, scene);
      };

      const onMove = (ev) => {
        const pt = typeof vm.screenToSvg === 'function'
          ? vm.screenToSvg(ev.clientX, ev.clientY)
          : { x: ev.clientX, y: ev.clientY };
        applyAngle(pt);
      };
      const onUp = () => {
        if (hitEl && hitEl.style) hitEl.style.cursor = 'grab';
        playToneSafe(vm, 523.25, 'sine', 0.04, 0.08);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }
      applyAngle(svgPt);
      playToneSafe(vm, 440, 'triangle', 0.045, 0.1);
      return true;
    }
  };

  /**
   * 7. `phet-emitter` — Press-and-Hold Faucet / Gas Pump / Solute Dispenser / Photon Pulse
   */
  const phetEmitterSkill = {
    enhance(el) {
      if (!el || !el.style) return;
      el.style.cursor = 'pointer';
      el.setAttribute('data-phet-skill', 'phet-emitter');
    },
    onPointerDown(e, g, _hitEl, _svgPt, scene, vm) {
      if (!vm || !vm.engine || !g.var) return false;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const varMeta = (scene && scene.vars && scene.vars[g.var]) || {};
      const minVal = Number.isFinite(g.min) ? g.min : (Number.isFinite(varMeta.min) ? varMeta.min : 0);
      const maxVal = Number.isFinite(g.max) ? g.max : (Number.isFinite(varMeta.max) ? varMeta.max : 100);
      const stepVal = Number.isFinite(g.step) ? g.step : (Number.isFinite(varMeta.step) ? varMeta.step : 0);
      const span = Math.max(0.01, maxVal - minVal);
      const rate = Number.isFinite(g.rate) ? g.rate : (span * 0.28);
      const impulse = Number.isFinite(g.impulse) ? g.impulse : (stepVal > 0 ? stepVal : span * 0.06);
      const activeVar = g.activeVar || null;

      // Apply immediate tap impulse so single-click and touch-tap always produce visible feedback
      const initCur = readNumVar(vm.engine, g.var, minVal);
      const nextInit = snapStep(initCur + impulse, stepVal, minVal, maxVal);
      if (activeVar && vm.engine.vars) vm.engine.vars[activeVar] = 1;
      writeVar(vm, g.var, nextInit);
      playToneSafe(vm, rate >= 0 ? 520 : 340, 'sine', 0.06, 0.11);
      refreshActiveProbes(vm, scene);

      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        if (activeVar && vm.engine.vars) vm.engine.vars[activeVar] = 0;
        return true;
      }

      let active = true;
      let rafId = 0;
      let lastTs = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();

      const tick = (now) => {
        if (!active) return;
        const ts = typeof now === 'number' ? now : Date.now();
        const dt = (ts - lastTs) / 1000;
        lastTs = ts;
        const cur = readNumVar(vm.engine, g.var, minVal);
        const updated = stepEmitterValue(cur, rate, dt, minVal, maxVal, stepVal);
        if (updated !== cur) {
          writeVar(vm, g.var, updated);
          refreshActiveProbes(vm, scene);
        }
        if (typeof requestAnimationFrame === 'function') {
          rafId = requestAnimationFrame(tick);
        }
      };

      const stop = () => {
        if (!active) return;
        active = false;
        if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        if (activeVar) writeVar(vm, activeVar, 0);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
        window.removeEventListener('blur', stop);
      };

      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
      window.addEventListener('blur', stop);
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(tick);
      }
      return true;
    }
  };

  /**
   * Registers all reusable PhET skills & actions onto ASTDirectGestureSubsystem (idempotent).
   */
  function registerWithGestures(GestureCtor) {
    const Target = GestureCtor || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!Target) return false;

    if (typeof Target.registerGestureSkill === 'function') {
      Target.registerGestureSkill('phet-switch', phetSwitchSkill);
      Target.registerGestureSkill('phet-toolbox-slot', phetToolboxSlotSkill);
      Target.registerGestureSkill('phet-probe', phetProbeSkill);
      Target.registerGestureSkill('phet-drag-control', phetDragControlSkill);
      Target.registerGestureSkill('phet-snap-socket', phetSnapSocketSkill);
      Target.registerGestureSkill('phet-rotary-dial', phetRotaryDialSkill);
      Target.registerGestureSkill('phet-emitter', phetEmitterSkill);
    }

    if (typeof Target.registerAction === 'function') {
      Target.registerAction('phet-toggle-var', function (g, scene, vm) {
        const varName = g.var || g.toggleVar;
        if (!varName) return false;
        const cur = readNumVar(vm && vm.engine, varName, 0);
        const next = cur >= 0.5 ? 0 : 1;
        writeVar(vm, varName, next);
        playToneSafe(vm, next ? 622.25 : 349.23, 'triangle', 0.055, 0.13);
        refreshActiveProbes(vm, scene);
        return true;
      });

      Target.registerAction('phet-select-load', function (g, scene, vm, matchedEl, attrVal) {
        const varName = g.var || g.setVar || 'loadMode';
        const raw = attrVal !== undefined ? attrVal : (matchedEl && matchedEl.getAttribute ? matchedEl.getAttribute(g.attr || 'data-load-mode') : g.val);
        const parsed = Number(raw);
        const nextVal = Number.isFinite(parsed)
          ? clamp(Math.round(parsed), 0, LOAD_RESISTANCE_MULT.length - 1)
          : 0;
        writeVar(vm, varName, nextVal);
        playToneSafe(vm, 440 + nextVal * 70, 'sine', 0.06, 0.12);
        refreshActiveProbes(vm, scene);
        return true;
      });

      Target.registerAction('phet-reset-workbench', function (g, scene, vm) {
        if (!vm || !vm.engine || !vm.engine.vars) return false;
        const resetSpec = g && typeof g.resetVars === 'string' ? g.resetVars.trim() : '';
        if (resetSpec) {
          const pairs = resetSpec.split(',');
          for (let i = 0; i < pairs.length; i++) {
            const parts = pairs[i].split('=');
            if (parts.length !== 2) continue;
            const k = parts[0].trim();
            const val = Number(parts[1].trim());
            if (k && Number.isFinite(val)) vm.engine.vars[k] = val;
          }
        } else {
          const defaults = {
            switchClosed: 1,
            parallelMode: 0,
            loadMode: 0,
            probeX: 284,
            probeY: 175,
            socketSlot: 0,
            dialAngle: 0,
            emitterActive: 0,
            stimulusActive: 1,
            speedMode: 1
          };
          const sceneVars = (scene && scene.vars) || null;
          const keys = Object.keys(defaults);
          for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k in vm.engine.vars) {
              const metaVal = sceneVars && sceneVars[k] && Number.isFinite(Number(sceneVars[k].val))
                ? Number(sceneVars[k].val)
                : defaults[k];
              vm.engine.vars[k] = metaVal;
            }
          }
        }
        if (typeof vm.engine.update === 'function') vm.engine.update(vm.engine.progress || 0);
        playToneSafe(vm, 523.25, 'sine', 0.07, 0.12);
        refreshActiveProbes(vm, scene);
        return true;
      });
    }

    return true;
  }

  // Auto-register immediately if ASTDirectGestureSubsystem is already loaded
  registerWithGestures();

  const ASTPhetGestures = {
    version: '1.1.0',
    LOAD_RESISTANCE_MULT,
    LOAD_LABELS,
    solveProbeReading,
    parseSockets,
    solveNearestSocket,
    solveRotaryAngle,
    stepEmitterValue,
    refreshActiveProbes,
    registerWithGestures,
    skills: {
      'phet-switch': phetSwitchSkill,
      'phet-toolbox-slot': phetToolboxSlotSkill,
      'phet-probe': phetProbeSkill,
      'phet-drag-control': phetDragControlSkill,
      'phet-snap-socket': phetSnapSocketSkill,
      'phet-rotary-dial': phetRotaryDialSkill,
      'phet-emitter': phetEmitterSkill
    }
  };

  global.ASTPhetGestures = ASTPhetGestures;
  if (typeof window !== 'undefined') {
    window.ASTPhetGestures = ASTPhetGestures;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTPhetGestures };
  }
})(typeof window !== 'undefined' ? window : globalThis);
