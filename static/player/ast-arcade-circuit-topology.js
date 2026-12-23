/**
 * static/player/ast-arcade-circuit-topology.js
 *
 * Lumina Player — Electronic Circuit Lab Topology, Netlist, Recipes & State Peer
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
  const SVG_NS = _sh.SVG_NS || 'http://www.w3.org/2000/svg';
  const CIRCUIT_WIRE_PALETTE = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#14b8a6', '#eab308'];

  const FREEFORM_RECIPES = [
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

  const ASTCircuitLabTopology = {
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
    },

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
    },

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
    },

    _getFreeformRecipes() {
      return FREEFORM_RECIPES;
    },

    _applyWirePreset(wirePairs, icId, acMode, statusOverride) {
      this._unlockAudio();
      this.wires.length = 0;
      this.wireSet.clear();
      this.selectedTermId = '';
      for (let i = 0; i < wirePairs.length; i++) {
        const [a, b] = wirePairs[i];
        const key = this._wireKey(a, b);
        if (!this.wireSet.has(key)) {
          this.wires.push({ key, a, b, color: CIRCUIT_WIRE_PALETTE[i % CIRCUIT_WIRE_PALETTE.length] });
          this.wireSet.add(key);
        }
      }
      if (icId && this.icById.has(icId) && this.activeIcId !== icId) {
        this.activeIcId = icId;
        this._icSeatAnim = 0;
        this._renderIcChip();
        this._applyIcSeatTransform();
      }
      if (this.engine && typeof this.engine.setVar === 'function') {
        this.engine.setVar('acMode', acMode ? 1 : 0);
        this.engine.setVar('powerOn', 1);
      }
      this._renderWires();
      this._evaluateTopology();
      if (statusOverride) this.statusMsg = statusOverride;
      this._syncVars();
      return true;
    },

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
      return this._applyWirePreset(rec.wires, rec.ic, rec.ac, `⚡ Freeform Starter (${rec.label}): ${rec.hint}`);
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

    undoLastWire() {
      if (this.wires.length === 0) return false;
      const last = this.wires[this.wires.length - 1];
      return last ? this.removeWire(last.key) : false;
    },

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
    },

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
    },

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
      return this._applyWirePreset(proj.wires, proj.ic, proj.ac, null);
    },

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
    },
  };

  if (global.ASTCircuitLab && global.ASTCircuitLab.prototype) {
    Object.assign(global.ASTCircuitLab.prototype, ASTCircuitLabTopology);
  }
  global.ASTCircuitLabTopology = ASTCircuitLabTopology;
  global.AST_CIRCUIT_WIRE_PALETTE = CIRCUIT_WIRE_PALETTE;
  if (typeof window !== 'undefined') {
    window.ASTCircuitLabTopology = ASTCircuitLabTopology;
    window.AST_CIRCUIT_WIRE_PALETTE = CIRCUIT_WIRE_PALETTE;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTCircuitLabTopology, CIRCUIT_WIRE_PALETTE };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
