/**
 * static/player/ast-arcade-crossword.js
 *
 * Lumina Player — Lazy Interactive Crossword Peer Module (:crossword)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on demand ONLY when a cartridge declares (:crossword ...)
 * or (:use-skill crossword-puzzle). 0 KB loaded for non-crossword cartridges.
 */

(function (global) {
  'use strict';

  const _RT = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
  const _sh = (_RT && _RT._shared) || {};
  const SVG_NS = _sh.SVG_NS || 'http://www.w3.org/2000/svg';
  const _toNum = _sh._toNum || function (v, fallback) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
    return fallback;
  };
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

  const CROSSWORD_SKILL_AST = `(:skills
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
        (:key       :code "Enter"             :action "crossword-check"       :grid "{{cw}}"))))`;

  function _getCw(vm, g, matchedEl) {
    const cwId = String(g.cw || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-cw-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getCrossword === 'function'
      ? vm.engine.arcade.getCrossword(cwId) : null;
  }

  const CW_DIR_DELTAS = Object.freeze({ up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] });

  const CROSSWORD_GESTURE_ACTIONS = {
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
  };

  const pluginSpec = {
    kind: 'crosswords',
    Ctor: ASTCrosswordGrid,
    skillsAst: CROSSWORD_SKILL_AST,
    actions: CROSSWORD_GESTURE_ACTIONS,
  };

  if (_RT && typeof _RT.registerPlugin === 'function') {
    _RT.registerPlugin('crosswords', pluginSpec);
  } else {
    global.__AST_ARCADE_PENDING_PLUGINS__ = global.__AST_ARCADE_PENDING_PLUGINS__ || [];
    global.__AST_ARCADE_PENDING_PLUGINS__.push(pluginSpec);
  }

  global.ASTCrosswordGrid = ASTCrosswordGrid;
  if (typeof window !== 'undefined') {
    window.ASTCrosswordGrid = ASTCrosswordGrid;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTCrosswordGrid, CROSSWORD_SKILL_AST, CROSSWORD_GESTURE_ACTIONS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
