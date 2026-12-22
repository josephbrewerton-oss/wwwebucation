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
        (:key       :code "Digit0"              :action "circuit-zoom"          :board "{{board}}" :val "full"))))`;

  function _getCl(vm, g, matchedEl) {
    const clId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cl-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getCircuitLab === 'function'
      ? vm.engine.arcade.getCircuitLab(clId) : null;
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
