/**
 * static/player/ast-arcade-match.js
 *
 * Lumina Player — Lazy Drag-and-Drop Match / Label / Sort Board Peer Module (:match-board)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on demand ONLY when a cartridge declares (:match-board ...)
 * or (:use-skill drag-match). 0 KB loaded for non-match-board cartridges.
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

      // Generic per-item & per-zone reactive state for custom-artwork (:el) boards
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        const safeId = it.id.replace(/[^a-zA-Z0-9_]/g, '_');
        const placedZ = it.placedZoneId ? this.zoneById.get(it.placedZoneId) : null;
        write(`${p}_item_${safeId}_placed`, it.placedZoneId ? 1 : 0);
        write(`${p}_item_${safeId}_correct`, (placedZ && this._matchesAccept(it, placedZ)) ? 1 : 0);
      }
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        const safeZ = z.id.replace(/[^a-zA-Z0-9_]/g, '_');
        write(`${p}_zone_${safeZ}_hover`, this.hoverZoneId === z.id ? 1 : 0);
      }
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
        this._syncVars();
        if (this.engine && typeof this.engine.applyBindings === 'function') {
          this.engine.applyBindings(this.engine.progress || 0, 0, false);
        }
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

  const MATCH_SKILL_AST = `(:skills
    (:skill :id "drag-match"
      :board "match_board_1"
      :prefix "mb"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off) (:param-hud :off))
      (:vars
        (:var :name "{{prefix}}Placed"        :val 0)
        (:var :name "{{prefix}}Correct"       :val 0)
        (:var :name "{{prefix}}Total"         :val 0)
        (:var :name "{{prefix}}Percent"       :val 0)
        (:var :name "{{prefix}}Complete"      :val 0)
        (:var :name "{{prefix}}HintsUsed"     :val 0)
        (:var :name "{{prefix}}Attempts"      :val 0)
        (:var :name "{{prefix}}Selected"      :val "")
        (:var :name "{{prefix}}SelectedLabel" :val "None")
        (:var :name "{{prefix}}SelectedHint"  :val "Drag any label onto its matching zone, or tap a label then tap a zone.")
        (:var :name "{{prefix}}Status"        :val "Drag a label onto a target — or tap a label, then tap a target.")
        (:var :name "{{prefix}}Feedback"      :val ""))
      (:gestures
        (:clickable :target ".mb-item"        :action "match-pick"            :board "{{board}}" :tone "440")
        (:clickable :target ".mb-zone"        :action "match-drop-zone"       :board "{{board}}")
        (:clickable :target "#mb-tray-bg"     :action "match-return-tray"     :board "{{board}}")
        (:clickable :target "#mb-btn-check"   :action "match-check"           :board "{{board}}")
        (:clickable :target "#mb-btn-hint"    :action "match-hint"            :board "{{board}}")
        (:clickable :target "#mb-btn-reveal"  :action "match-reveal"          :board "{{board}}")
        (:clickable :target "#mb-btn-reset"   :action "match-reset"           :board "{{board}}")
        (:clickable :target "#mb-btn-speak"   :speak-var "{{prefix}}SelectedHint" :tone "523.25")
        (:key       :code "Tab"               :action "match-next-item"       :board "{{board}}" :delta 1 :tone "440")
        (:key       :code "ArrowRight"        :action "match-next-zone"       :board "{{board}}" :delta 1 :tone "493.88")
        (:key       :code "ArrowDown"         :action "match-next-zone"       :board "{{board}}" :delta 1 :tone "493.88")
        (:key       :code "ArrowLeft"         :action "match-next-zone"       :board "{{board}}" :delta -1 :tone "493.88")
        (:key       :code "ArrowUp"           :action "match-next-zone"       :board "{{board}}" :delta -1 :tone "493.88")
        (:key       :code "Enter"             :action "match-place-selected"  :board "{{board}}")
        (:key       :code "Space"             :action "match-check"           :board "{{board}}")
        (:key       :code "Backspace"         :action "match-return-tray"     :board "{{board}}")
        (:key       :code "Escape"            :action "match-return-tray"     :board "{{board}}"))))`;

  function _getMb(vm, g, matchedEl) {
    const mbId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-mb-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getMatchBoard === 'function'
      ? vm.engine.arcade.getMatchBoard(mbId) : null;
  }

  const MATCH_GESTURE_ACTIONS = {
    'match-pick': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const itemId = String(g.item || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
      if (!itemId) return false;
      const ptrPt = vm._lastPointerSvgPt;
      const ptrEv = vm._lastPointerEvent;
      if (ptrPt && matchedEl) {
        mb.beginDrag(itemId, ptrPt.x, ptrPt.y);
        vm.isDragging = true;
        vm.dragMode = 'match-board';
        vm.dragTarget = matchedEl;
        vm._activeMatchBoard = mb;
        vm._activeMatchItemId = itemId;
        vm._matchDragStartSvg = { x: ptrPt.x, y: ptrPt.y };
        vm._matchDragMoved = false;
        if (ptrEv && ptrEv.pointerId !== undefined && vm.stageSvg && typeof vm.stageSvg.setPointerCapture === 'function') {
          try { vm.stageSvg.setPointerCapture(ptrEv.pointerId); } catch {}
        }
        return true;
      }
      return mb.cancelDragToggleSelect(itemId);
    },
    'match-drop-zone': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const zoneId = String(g.zone || g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-zone-id')) || '').trim();
      if (!zoneId) return false;
      const res = mb.selectOrDropZone(zoneId);
      if (res && res.complete) {
        vm._playToneSpec('523.25,659.25,783.99,1046.50');
        if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Brilliant work! Every label is matched correctly.');
      } else if (res && res.bounced) vm._playToneSpec('220,185');
      else if (res && res.placed) vm._playToneSpec(res.correct ? '587.33,783.99' : '493.88');
      return Boolean(res && res.acted);
    },
    'match-return-tray': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const itemId = String(g.item || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-item-id')) || '').trim();
      const ok = mb.returnItemToTray(itemId);
      if (ok) vm._playToneSpec('330');
      return ok;
    },
    'match-check': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.check();
      if (res) {
        if (res.allCorrect) {
          vm._playToneSpec('523.25,659.25,783.99,1046.50');
          if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Perfect score! All labels are matched accurately.');
        } else if (res.wrongCount > 0) vm._playToneSpec('220,196');
        else vm._playToneSpec('523.25,659.25');
      }
      return true;
    },
    'match-hint': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.hint();
      if (res && res.changed) {
        vm._playToneSpec(res.complete ? '523.25,659.25,783.99,1046.50' : '587.33,783.99');
        return true;
      }
      return false;
    },
    'match-reveal': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      vm._playToneSpec('440,554.37,659.25');
      return mb.reveal();
    },
    'match-reset': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      vm._playToneSpec('330,261.63');
      mb.reset();
      return true;
    },
    'match-next-item': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      return mb ? mb.selectNextItem(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'match-next-zone': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      return mb ? mb.selectNextZone(typeof g.delta === 'number' ? g.delta : 1) : false;
    },
    'match-place-selected': function (g, scene, vm, matchedEl) {
      const mb = _getMb(vm, g, matchedEl);
      if (!mb) return false;
      const res = mb.placeSelectedInFocusedZone();
      if (res && typeof res === 'object') {
        if (res.complete) vm._playToneSpec('523.25,659.25,783.99,1046.50');
        else if (res.bounced) vm._playToneSpec('220,185');
        else if (res.placed) vm._playToneSpec('587.33,783.99');
      }
      return Boolean(res);
    },
  };

  const MATCH_BOARD_DRAG_HANDLER = createTapOrDragMode({
    getActive: (vm) => vm._activeMatchBoard,
    getStartSvg: (vm) => vm._matchDragStartSvg,
    getMoved: (vm) => Boolean(vm._matchDragMoved),
    setMoved: (vm, v) => { vm._matchDragMoved = v; },
    onDragMove: (mb, svgPt) => { mb.moveDrag(svgPt.x, svgPt.y); },
    takeState: (vm) => {
      const state = { itemId: vm._activeMatchItemId, wasMoved: Boolean(vm._matchDragMoved) };
      vm._activeMatchBoard = null;
      vm._activeMatchItemId = null;
      vm._matchDragMoved = false;
      vm._matchDragStartSvg = null;
      return state;
    },
    onDragEnd: (mb, upPt, _state, vm) => {
      const res = mb.endDrag(upPt ? upPt.x : NaN, upPt ? upPt.y : NaN);
      if (res && res.complete) {
        vm._playToneSpec('523.25,659.25,783.99,1046.50');
        if (typeof vm._speakGestureText === 'function') vm._speakGestureText('Brilliant work! Every label is matched correctly.');
      } else if (res && res.bounced) vm._playToneSpec('220,185');
      else if (res && res.placed) vm._playToneSpec(res.correct ? '587.33,783.99' : '493.88');
      else vm._playToneSpec('330');
    },
    onTap: (mb, state) => { mb.cancelDragToggleSelect(state.itemId); }
  });

  const pluginSpec = {
    kind: 'matchBoards',
    Ctor: ASTMatchBoard,
    skillsAst: MATCH_SKILL_AST,
    actions: MATCH_GESTURE_ACTIONS,
    dragModes: { 'match-board': MATCH_BOARD_DRAG_HANDLER },
  };

  if (_RT && typeof _RT.registerPlugin === 'function') {
    _RT.registerPlugin('matchBoards', pluginSpec);
  } else {
    global.__AST_ARCADE_PENDING_PLUGINS__ = global.__AST_ARCADE_PENDING_PLUGINS__ || [];
    global.__AST_ARCADE_PENDING_PLUGINS__.push(pluginSpec);
  }

  global.ASTMatchBoard = ASTMatchBoard;
  if (typeof window !== 'undefined') {
    window.ASTMatchBoard = ASTMatchBoard;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTMatchBoard, MATCH_SKILL_AST, MATCH_GESTURE_ACTIONS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
