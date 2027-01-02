/**
 * static/player/ast-arcade-circuit-solver.js
 *
 * Lumina Player — Electronic Circuit Lab Nodal/Transient Physics & Scope Solver Peer
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on demand alongside ast-arcade-circuit.js ONLY when a
 * cartridge declares (:circuit-lab ...) or (:use-skill electronic-lab).
 */

(function (global) {
  'use strict';

  const _RT = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
  const _sh = (_RT && _RT._shared) || {};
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

  const MORSE_TABLE = {
    '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F',
    '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L',
    '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R',
    '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X',
    '-.--': 'Y', '--..': 'Z', '-----': '0', '.----': '1', '..---': '2',
    '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7',
    '---..': '8', '----.': '9'
  };

  const ASTCircuitLabSolver = {
    _updateMorseDecoder(safeDt, keyActive) {
      if (keyActive) {
        if (!this._morseWasDown) {
          if (this._morseUpDur >= 1.1 && this._morseText && !this._morseText.endsWith(' ')) {
            this._morseText = (this._morseText + ' ').slice(-18);
          }
          this._morseDownDur = 0;
        }
        this._morseDownDur += safeDt;
        this._morseUpDur = 0;
      } else {
        if (this._morseWasDown && this._morseDownDur >= 0.025) {
          const sym = this._morseDownDur < 0.24 ? '.' : '-';
          if (this._morseCur.length < 6) this._morseCur += sym;
          this._morseDownDur = 0;
        }
        this._morseUpDur += safeDt;
        if (this._morseCur && this._morseUpDur >= 0.42) {
          const ch = MORSE_TABLE[this._morseCur] || '?';
          this._morseText = (this._morseText + ch).slice(-18);
          this._morseCur = '';
        }
      }
      this._morseWasDown = Boolean(keyActive);
    },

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
      const ampMax = 28;
      const N = 48;
      if (!this._scopePts) this._scopePts = new Array(N + 1);
      if (!this._scopePtsB) this._scopePtsB = new Array(N + 1);
      const pts = this._scopePts;
      const ptsB = this._scopePtsB;
      const tb = this._scopeTimebase || 1;
      const elapsedForScope = this._scopeHold ? (this._scopeFrozenElapsed || 0) : this._elapsed;
      const ph = elapsedForScope * 6.5;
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
              const carrier = Math.sin(u * Math.PI * 2 * (14 / tb) - ph * 2.2);
              const env = 0.45 + 0.55 * Math.sin(u * Math.PI * 2 * (2 / tb) - ph * 0.5);
              yNorm = carrier * env * boost;
            } else {
              yNorm = (Math.sin(u * (47 / tb) + ph * 4) * 0.28 + Math.cos(u * (93 / tb) - ph * 6) * 0.22);
            }
          } else if (mode === 'theremin') {
            if (this._lastIc > 0.05) {
              const cyc = (2 + (lightLevel / 100) * 10) / tb;
              const tri = (2 / Math.PI) * Math.asin(Math.sin(u * Math.PI * 2 * cyc - ph * 1.4));
              yNorm = tri * 0.86;
            }
          } else if (mode === 'alarm') {
            yNorm = (touchDown && this._lastIc > 0.05) ? ((((u * (7 / tb) - ph * 0.7) % 1 + 1) % 1) * 2 - 1) * 0.88 : 0;
          } else if (mode === 'ic-counter') {
            showB = true;
            const stepNorm = -0.75 + (this._counterStep / 3) * 1.5;
            const clkPulse = Math.sin(u * Math.PI * 2 * (4 / tb) - ph * 0.8) >= 0 ? 0.72 : -0.72;
            yNorm = stepNorm;
            yNormB = clkPulse * 0.55;
          } else {
            // Live rolling DC-coupled CRT trace driven directly by real solved board voltages!
            const ringLen = this._scopeRing.length;
            const windowSpan = Math.max(8, Math.floor(ringLen / tb));
            const startOff = ringLen - windowSpan;
            const idx = (this._scopeHead + startOff + Math.floor(u * (windowSpan - 1))) % ringLen;
            yNorm = Math.max(-0.96, Math.min(0.96, this._scopeRing[idx] / 12.0));
            if (mode === 'flasher' || mode === 'ic-555' || mode === 'ic-logic' || mode === 'ic-latch' || mode === 'ic-opamp' || (this._freeformWiredMask[17] && this._freeformWiredMask[18])) {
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
    },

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
    },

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
          // Pin 5 (CTL, spring 33) control-voltage modulation via CdS LDR for NE555 Light Siren (#18 & Freeform)
          const hasCtlLdr = Boolean(m[33] && hasLdrWired && (netOf[33] === netOf[15] || netOf[33] === netOf[16]));
          const ctlFactor = hasCtlLdr ? (0.45 + (lightLevel / 100) * 1.45) : 1.0;
          const rcRate = (1.4 + dialNorm * 8.5) * ctlFactor;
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
            if (hasCtlLdr) this._icPinLevels[4] = 0.2 + (lightLevel / 100) * 0.72;
          } else {
            // No timing capacitor connected to TRIG/THRES -> stays static (no fake oscillation!)
            this._icPinLevels[0] = 0; this._icPinLevels[2] = this._out555; this._icPinLevels[3] = 1; this._icPinLevels[7] = 1;
          }
          if (hasTimingCap) {
            this._vCap = this._cap555 * 9.0;
          }
          icOutPinA = 31; icOutValA = this._out555 ? 8.2 : 0.2;
          const baseFreq555 = 140 + dialNorm * 780;
          icOutFreq = (!resetHeldLow && hasTimingCap) ? Math.round(baseFreq555 * ctlFactor) : 0;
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
          // Cross-coupled 74HC00 feedback (Pin 3 Y1 <-> Pin 6 B2 = wire 31-34) forms a genuine 1-bit SR Memory Latch!
          const isSrLatch = id === '74hc00' && m[31] && m[34] && netOf[31] === netOf[34];
          let out1, out2;
          if (isSrLatch) {
            if (icInA && !icInB) this._srLatchQ = 1;
            else if (icInB && !icInA) this._srLatchQ = 0;
            out1 = this._srLatchQ ? 1 : 0;
            out2 = out1 ? 0 : 1;
            this._icPinLevels[0] = icInA; this._icPinLevels[1] = icInB; this._icPinLevels[2] = out1; this._icPinLevels[3] = 0;
            this._icPinLevels[4] = out2; this._icPinLevels[5] = out1; this._icPinLevels[6] = icInB; this._icPinLevels[7] = 1;
          } else {
            const logicChip = this.chipBus ? this.chipBus.getChip(id) : null;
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
        const gRes1k = isRcRelax ? gRcCharge : 0.095;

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

        // Push real live oscilloscope sample into the rolling CRT ring buffer (paused when HOLD active)
        if (!this._scopeHold) {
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
    },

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
        } else if (mode === 'ic-latch') {
          const outQ = phys.icOutA > 3.5 ? 1 : 0;
          const outQb = outQ ? 0 : 1;
          stationName = `74HC00 1-BIT RAM: Q=${outQ} Q̄=${outQb} (SET[M]=${phys.icInA} RST[T]=${phys.icInB})`;
          ledGreen = phys.vLed > 1.8 ? Math.min(1, (phys.vLed - 1.8) / 4.5) : 0;
          ledRed = outQ ? 0.06 : 0.72;
          signal = outQ ? 92 : 12;
          scopeVal = outQ ? 80 : -72;
          oscHz = outQ ? 659.25 : 330;
          oscAmp = (phys.icInA || phys.icInB) ? 0.36 : 0;
          waveType = 'square';
          freqHz = outQ ? 659 : 0;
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

      // Track completed guided projects (once powered live with no active fault)
      if (powerOn && this._circuitReady && !this._isShort && !this._freeformActive && !this._faultActive && proj && proj.id && proj.mode !== 'freeform') {
        if (this._completedProjects && !this._completedProjects.has(proj.id)) {
          this._completedProjects.add(proj.id);
        }
      }

      // Live Morse Code Decoder (active whenever Morse project or Morse key is wired live)
      const morseWired = Boolean(powerOn && this._circuitReady && !this._isShort && m[23] && m[24]);
      const morseKeyActive = morseWired && (Math.abs(phys.vSpk) > 0.35 || Math.abs(phys.vLed) > 1.8 || (morseDown && proj.mode === 'morse'));
      if (proj.mode === 'morse' || (this._freeformActive && m[23] && m[24])) {
        this._updateMorseDecoder(safeDt, morseKeyActive);
      }

      // Compute real zero-alloc CRT Oscilloscope Vpp / Vdc / Hz telemetry from rolling ring buffer
      let vMin = 99, vMax = -99, vSum = 0;
      const rLen = this._scopeRing.length;
      for (let i = 0; i < rLen; i++) {
        const s = this._scopeRing[i];
        if (s < vMin) vMin = s;
        if (s > vMax) vMax = s;
        vSum += s;
      }
      const vpp = Math.max(0, vMax - vMin);
      const vdc = vSum / rLen;
      this._scopeVpp = Number(vpp.toFixed(1));
      this._scopeVdc = Number(vdc.toFixed(1));
      const tbTag = `${this._scopeTimebase || 1}×${this._scopeHold ? ' HOLD' : ''}`;
      if (this._isShort) {
        this._scopeReadout = `${tbTag} • SHORT 0.0V`;
      } else if (!powerOn || !this._circuitReady) {
        this._scopeReadout = `${tbTag} • IDLE 0.0V`;
      } else if (vpp >= 1.0) {
        this._scopeReadout = `${tbTag} • Vpp:${vpp.toFixed(1)}V${freqHz > 0 ? ` ${freqHz}Hz` : ''}`;
      } else {
        this._scopeReadout = `${tbTag} • DC:${vdc >= 0 ? '+' : ''}${vdc.toFixed(1)}V${freqHz > 0 ? ` ${freqHz}Hz` : ''}`;
      }

      // Build zero-alloc contextual Aux HUD (Fault Hunt / Morse Tape / Live Truth Table / Bench Summary)
      if (this._faultActive) {
        this._auxHud = `🔧 FAULT MODE: Probe springs for 0V/open rail — fix bad wire!`;
      } else if (proj.mode === 'morse') {
        const liveSym = this._morseCur ? ` [${this._morseCur}]` : '';
        this._auxHud = (this._morseText || this._morseCur)
          ? `📡 MORSE RX: ${this._morseText}${liveSym}`
          : '📡 MORSE DECODER: Tap [M] (short=·  long=−  e.g. ··· −−− ··· = SOS)';
      } else if (proj.mode === 'ic-logic' && powerOn && this._circuitReady && !this._isShort) {
        const a = phys.icInA ? 1 : 0;
        const b = phys.icInB ? 1 : 0;
        const k = a * 2 + b;
        if (this.activeIcId === '74hc86') {
          this._auxHud = `TRUTH: ${k === 0 ? '[0+0=00]' : '0+0=00'} ${k === 1 ? '[0+1=01]' : '0+1=01'} ${k === 2 ? '[1+0=01]' : '1+0=01'} ${k === 3 ? '[1+1=10₂]' : '1+1=10₂'}`;
        } else {
          this._auxHud = `NAND: ${k === 0 ? '[0·0→1]' : '0·0→1'} ${k === 1 ? '[0·1→1]' : '0·1→1'} ${k === 2 ? '[1·0→1]' : '1·0→1'} ${k === 3 ? '[1·1→0]' : '1·1→0'}`;
        }
      } else if (proj.mode === 'ic-latch') {
        const q = this._srLatchQ ? 1 : 0;
        this._auxHud = `1-BIT RAM: [M]=SET  [T]=RESET  →  STORED Q=${q}  Q̄=${1 - q}`;
      } else if (this._freeformActive && m[23] && m[24] && (this._morseText || this._morseCur)) {
        this._auxHud = `📡 MORSE RX: ${this._morseText}${this._morseCur ? ` [${this._morseCur}]` : ''}`;
      } else {
        const flowTag = this._flowMode ? 'e− (−→+)' : 'I (+→−)';
        const doneCount = this._completedProjects ? this._completedProjects.size : 0;
        this._auxHud = `⚡ ${flowTag} • Cap ${this._vCap.toFixed(1)}V • ${doneCount}/17 Built${this._faultsFixed ? ` • ${this._faultsFixed} Fixed` : ''}`;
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
    },
  };

  if (global.ASTCircuitLab && global.ASTCircuitLab.prototype) {
    Object.assign(global.ASTCircuitLab.prototype, ASTCircuitLabSolver);
  }
  global.ASTCircuitLabSolver = ASTCircuitLabSolver;
  if (typeof window !== 'undefined') {
    window.ASTCircuitLabSolver = ASTCircuitLabSolver;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTCircuitLabSolver };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
