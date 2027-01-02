/**
 * static/player/ast-arcade-circuit.js
 *
 * Lumina Player — Lazy Spring-Terminal Electronic Circuit Lab Peer Module (:circuit-lab)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on demand ONLY when a cartridge declares (:circuit-lab ...)
 * or (:use-skill electronic-lab). 0 KB loaded for non-circuit-lab cartridges.
 */

(function (global) {
  'use strict';

  const _RT = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
  const _sh = (_RT && _RT._shared) || {};
  const SVG_NS = _sh.SVG_NS || 'http://www.w3.org/2000/svg';
  const _queryStageEl = _sh._queryStageEl || function (stageSvg, selector) {
    if (!stageSvg || !selector || typeof selector !== 'string') return null;
    const sel = selector.trim();
    if (!sel) return null;
    try {
      if (typeof stageSvg.querySelector === 'function') {
        const found = stageSvg.querySelector(sel.startsWith('#') || sel.startsWith('.') ? sel : '#' + sel);
        if (found) return found;
      }
      if (sel.startsWith('#') && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        return document.getElementById(sel.slice(1));
      }
    } catch (_) {}
    return null;
  };
  const createTapOrDragMode = _sh.createTapOrDragMode || (_RT && _RT.createTapOrDragMode);

  // ===========================================================================
  // 7. Declarative Spring-Terminal Electronic Circuit Lab (:circuit-lab)
  // ===========================================================================
  const CIRCUIT_WIRE_PALETTE = global.AST_CIRCUIT_WIRE_PALETTE || ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#14b8a6', '#eab308'];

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

      // Lab v2 state: Scope HOLD/Timebase, Electron/Conventional Flow, Fault-Finding, Manual, Morse Decoder & SR Latch
      this._scopeHold = 0;
      this._scopeTimebase = 1;
      this._scopeFrozenElapsed = 0;
      this._scopeVpp = 0;
      this._scopeVdc = 0;
      this._scopeReadout = '1× • IDLE 0.0V';
      this._flowMode = 0; // 0 = Conventional (+ -> -), 1 = Electron (- -> +)
      this._faultActive = 0;
      this._faultKind = '';
      this._faultClue = '';
      this._faultClueShown = 0;
      this._faultsFixed = 0;
      this._lastFaultFixed = false;
      this._manualOpen = 0;
      this._completedProjects = new Set();
      this._morseCur = '';
      this._morseText = '';
      this._morseDownDur = 0;
      this._morseUpDur = 0;
      this._morseWasDown = false;
      this._srLatchQ = 0;
      this._auxHud = '⚡ I (+→−) • Click title for 📘 Project Manual';
      this._lastWiringCode = '';
      this._bonusCodeIdx = 0;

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
      const flowSign = this._flowMode ? -1 : 1;
      for (let i = 0; i < count; i++) {
        const el = this._wireFlowEls[i];
        const cur = this._wireI[i] || 0;
        const mag = Math.abs(cur);
        if (mag < 0.04) {
          el.setAttribute('opacity', '0');
          continue;
        }
        const dir = (cur >= 0 ? -1 : 1) * flowSign; // Conventional (+ -> -) or Electron (- -> +)
        const speed = Math.min(54, 10 + mag * 10.5);
        this._wirePhase[i] = (this._wirePhase[i] + dir * dt * speed) % 14;
        const color = acMode
          ? (cur >= 0 ? '#fde047' : (this._flowMode ? '#c084fc' : '#38bdf8'))
          : (this._flowMode ? '#c084fc' : (this._tuned ? '#4ade80' : '#38bdf8'));
        const op = Math.min(0.95, 0.34 + mag * 0.22).toFixed(2);
        el.setAttribute('stroke', color);
        el.setAttribute('opacity', op);
        el.setAttribute('stroke-dashoffset', this._wirePhase[i].toFixed(1));
      }
    }

    // Topology, union-find netlist, freeform recipes, checklist, wire actions & state serialization
    // live in peer module static/player/ast-arcade-circuit-topology.js (installed onto ASTCircuitLab.prototype below).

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

    // Real-time nodal/transient physics, KCL wire-current solver, oscilloscope & step loop
    // live in peer module static/player/ast-arcade-circuit-solver.js (installed onto ASTCircuitLab.prototype below).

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
      write(`${p}ScopeHold`, this._scopeHold);
      write(`${p}ScopeTimebase`, this._scopeTimebase);
      write(`${p}ScopeVpp`, this._scopeVpp);
      write(`${p}ScopeVdc`, this._scopeVdc);
      write(`${p}ScopeReadout`, this._scopeReadout);
      write(`${p}FlowMode`, this._flowMode);
      write(`${p}FaultActive`, this._faultActive);
      write(`${p}FaultsFixed`, this._faultsFixed);
      write(`${p}ManualOpen`, this._manualOpen);
      write(`${p}CompletedCount`, this._completedProjects ? this._completedProjects.size : 0);
      write(`${p}AuxHud`, this._auxHud);
      write(`${p}MorseText`, this._morseText);
      write(`${p}LatchQ`, this._srLatchQ);
      write(`${p}WiringCode`, this._lastWiringCode || '');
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

  if (global.ASTCircuitLabTopology) {
    Object.assign(ASTCircuitLab.prototype, global.ASTCircuitLabTopology);
  }
  if (global.ASTCircuitLabSolver) {
    Object.assign(ASTCircuitLab.prototype, global.ASTCircuitLabSolver);
  }

  const CIRCUIT_SKILL_AST = `(:skills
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
        (:var :name "{{prefix}}ScopeHold"     :val 0)
        (:var :name "{{prefix}}ScopeTimebase" :val 1)
        (:var :name "{{prefix}}ScopeVpp"      :val 0)
        (:var :name "{{prefix}}ScopeVdc"      :val 0)
        (:var :name "{{prefix}}ScopeReadout"  :val "1× • IDLE 0.0V")
        (:var :name "{{prefix}}FlowMode"      :val 0)
        (:var :name "{{prefix}}FaultActive"   :val 0)
        (:var :name "{{prefix}}FaultsFixed"   :val 0)
        (:var :name "{{prefix}}ManualOpen"    :val 0)
        (:var :name "{{prefix}}CompletedCount" :val 0)
        (:var :name "{{prefix}}AuxHud"        :val "⚡ I (+→−) • Click title for 📘 Project Manual")
        (:var :name "{{prefix}}MorseText"     :val "")
        (:var :name "{{prefix}}LatchQ"        :val 0)
        (:var :name "{{prefix}}WiringCode"    :val "")
        (:var :name "{{prefix}}Status"        :val "Drag or tap two brass springs to clip a jumper wire — hover any spring to probe live voltage!"))
      (:gestures
        (:hoverable :target ".cl-terminal"       :hover-var "{{prefix}}HoverTerm" :from-attr "data-term-id" :leave-val "")
        (:clickable :target ".cl-terminal"       :action "circuit-tap-terminal"   :board "{{board}}")
        (:clickable :target ".cl-wire"           :action "circuit-remove-wire"    :board "{{board}}")
        (:clickable :target ".cl-seq-chip"       :action "circuit-toggle-wire"    :board "{{board}}")
        (:clickable :target ".cl-recipe-chip"    :action "circuit-load-recipe"    :board "{{board}}")
        (:clickable :target ".cl-view-btn"       :action "circuit-zoom"           :board "{{board}}")
        (:clickable :target ".cl-ic-btn"         :action "circuit-select-ic"      :board "{{board}}")
        (:clickable :target ".cl-manual-proj"    :action "circuit-select-project" :board "{{board}}")
        (:clickable :target ".cl-fault-clue"     :action "circuit-fault-clue"     :board "{{board}}")
        (:clickable :target ".cl-fault-exit"     :action "circuit-toggle-fault"   :board "{{board}}" :val 0)
        (:clickable :target "#cl-proj-picker"    :action "circuit-toggle-manual"  :board "{{board}}")
        (:clickable :target "#cl-manual-close"   :action "circuit-toggle-manual"  :board "{{board}}" :val 0)
        (:clickable :target "#cl-manual-backdrop" :action "circuit-toggle-manual" :board "{{board}}" :val 0)
        (:clickable :target "#cl-btn-fault"      :action "circuit-toggle-fault"   :board "{{board}}")
        (:clickable :target "#cl-btn-flow"       :action "circuit-toggle-flow"    :board "{{board}}")
        (:clickable :target "#cl-btn-scope-hold" :action "circuit-scope-hold"     :board "{{board}}")
        (:clickable :target "#cl-btn-scope-tb"   :action "circuit-scope-timebase" :board "{{board}}")
        (:clickable :target "#cl-btn-copy-code"  :action "circuit-copy-code"      :board "{{board}}")
        (:clickable :target "#cl-btn-load-code"  :action "circuit-load-code"      :board "{{board}}")
        (:clickable :target "#cl-btn-zoom-in"    :action "circuit-zoom-step"      :board "{{board}}" :delta 1)
        (:clickable :target "#cl-btn-zoom-out"   :action "circuit-zoom-step"      :board "{{board}}" :delta -1)
        (:clickable :target "#cl-btn-zoom-full"  :action "circuit-zoom"           :board "{{board}}" :val "full")
        (:clickable :target "#cl-btn-prev-proj"  :action "circuit-step-project"   :board "{{board}}" :delta -1)
        (:clickable :target "#cl-btn-next-proj"  :action "circuit-step-project"   :board "{{board}}" :delta 1)
        (:clickable :target "#cl-btn-hint"       :action "circuit-hint"           :board "{{board}}")
        (:clickable :target "#cl-btn-autowire"   :action "circuit-autowire"       :board "{{board}}")
        (:clickable :target "#cl-btn-clear"      :action "circuit-clear"          :board "{{board}}")
        (:key       :code "Backspace"            :action "circuit-undo-wire"      :board "{{board}}")
        (:key       :code "KeyB"                 :action "circuit-toggle-manual"  :board "{{board}}")
        (:key       :code "KeyF"                 :action "circuit-toggle-flow"    :board "{{board}}")
        (:key       :code "KeyG"                 :action "circuit-toggle-fault"   :board "{{board}}")
        (:key       :code "KeyH"                 :action "circuit-scope-hold"     :board "{{board}}")
        (:key       :code "KeyX"                 :action "circuit-scope-timebase" :board "{{board}}")
        (:key       :code "Escape"               :action "circuit-escape"         :board "{{board}}")
        (:key       :code "Digit0"               :action "circuit-zoom"           :board "{{board}}" :val "full"))))`;

  function _getCl(vm, g, matchedEl) {
    const clId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cl-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getCircuitLab === 'function'
      ? vm.engine.arcade.getCircuitLab(clId) : null;
  }

  function _playWireActionFeedback(vm, res, isChip) {
    if (!res) return;
    if (res.short) vm._playToneSpec('196,155');
    else if (res.ready) vm._playToneSpec('523.25,659.25,783.99');
    else if (res.added) vm._playToneSpec(isChip ? '587.33,783.99' : '587.33');
    else if (res.removed) vm._playToneSpec(isChip ? '330,261.63' : '330');
    else if (res.selected) vm._playToneSpec('440');
  }

  const CIRCUIT_GESTURE_ACTIONS = {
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
      _playWireActionFeedback(vm, res, false);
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
        _playWireActionFeedback(vm, res, true);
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
    'circuit-toggle-manual': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.toggleManual !== 'function') return false;
      const open = cl.toggleManual(g.val !== undefined ? g.val : undefined);
      vm._playToneSpec(open ? '523.25,659.25' : '392');
      return true;
    },
    'circuit-toggle-fault': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.toggleFaultMode !== 'function') return false;
      const res = cl.toggleFaultMode(g.val !== undefined ? g.val : undefined);
      vm._playToneSpec(res && res.active ? '330,261.63,392' : '440');
      return true;
    },
    'circuit-fault-clue': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.giveFaultClue !== 'function') return false;
      const ok = cl.giveFaultClue();
      if (ok) vm._playToneSpec('587.33,783.99');
      return ok;
    },
    'circuit-toggle-flow': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.toggleFlowMode !== 'function') return false;
      const mode = cl.toggleFlowMode();
      vm._playToneSpec(mode ? '659.25,880' : '523.25,659.25');
      return true;
    },
    'circuit-scope-hold': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.toggleScopeHold !== 'function') return false;
      const held = cl.toggleScopeHold();
      vm._playToneSpec(held ? '440,330' : '440,587.33');
      return true;
    },
    'circuit-scope-timebase': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.cycleScopeTimebase !== 'function') return false;
      const tb = cl.cycleScopeTimebase();
      vm._playToneSpec(tb === 4 ? '880' : (tb === 2 ? '659.25' : '523.25'));
      return true;
    },
    'circuit-copy-code': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.copyWiringCode !== 'function') return false;
      cl.copyWiringCode();
      vm._playToneSpec('523.25,783.99');
      return true;
    },
    'circuit-load-code': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl || typeof cl.loadSharedWiringCode !== 'function') return false;
      const ok = cl.loadSharedWiringCode();
      if (ok) vm._playToneSpec('440,554.37,659.25,880');
      return ok;
    },
    'circuit-escape': function (g, scene, vm, matchedEl) {
      const cl = _getCl(vm, g, matchedEl);
      if (!cl) return false;
      if (cl._manualOpen && typeof cl.toggleManual === 'function') {
        cl.toggleManual(0);
        vm._playToneSpec('392');
        return true;
      }
      const ok = cl.setView('full');
      if (ok) vm._playToneSpec('392');
      return ok;
    },
  };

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
      _playWireActionFeedback(vm, res, false);
    },
    onTap: (cl, state, vm) => {
      if (typeof cl.cancelWireDrag === 'function') cl.cancelWireDrag();
      const res = cl.tapTerminal(state.termId);
      _playWireActionFeedback(vm, res, false);
    }
  });

  const pluginSpec = {
    kind: 'circuitLabs',
    Ctor: ASTCircuitLab,
    skillsAst: CIRCUIT_SKILL_AST,
    actions: CIRCUIT_GESTURE_ACTIONS,
    dragModes: { 'circuit-wire': CIRCUIT_WIRE_DRAG_HANDLER },
  };

  if (_RT && typeof _RT.registerPlugin === 'function') {
    _RT.registerPlugin('circuitLabs', pluginSpec);
  } else {
    global.__AST_ARCADE_PENDING_PLUGINS__ = global.__AST_ARCADE_PENDING_PLUGINS__ || [];
    global.__AST_ARCADE_PENDING_PLUGINS__.push(pluginSpec);
  }

  global.ASTCircuitLab = ASTCircuitLab;
  if (typeof window !== 'undefined') {
    window.ASTCircuitLab = ASTCircuitLab;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTCircuitLab, CIRCUIT_WIRE_PALETTE, CIRCUIT_SKILL_AST, CIRCUIT_GESTURE_ACTIONS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
