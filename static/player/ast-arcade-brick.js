/**
 * static/player/ast-arcade-brick.js
 *
 * Lumina Player — Lazy Isometric 3D Snap-to-Stud Brick Builder Peer Module (:brick-builder)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded on demand ONLY when a cartridge declares (:brick-builder ...)
 * or (:use-skill brick-builder). 0 KB loaded for non-brick-builder cartridges.
 */

(function (global) {
  'use strict';

  const _RT = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
  const _sh = (_RT && _RT._shared) || {};
  const SVG_NS = _sh.SVG_NS || 'http://www.w3.org/2000/svg';
  const morton2D = _sh.morton2D || (_RT && _RT.spatialKernel && _RT.spatialKernel.morton2D);
  const sortKeyIdxNet = _sh.sortKeyIdxNet || (_RT && _RT.spatialKernel && _RT.spatialKernel.sortKeyIdxNet);

  // ===========================================================================
  // 8. Declarative Isometric 3D Snap-to-Stud Brick Builder (:brick-builder)
  //    - Pure W3C SVG DOM isometric projection with 4-angle camera orbit
  //    - Topological painter's algorithm depth sorting (zero overlap glitches)
  //    - Stud-aware vertical stacking (blocks stacking on studless smooth tiles)
  //    - Structural bond analyzer & animated lateral Shear Stress Test
  // ===========================================================================
  const BRICK_SPECS = Object.freeze({
    '2x4':      Object.freeze({ w: 4, d: 2, h: 3, studs: 8, vol: 4915, clutch: 3.2, label: '2×4 Brick',      smoothTop: false, isSlope: false }),
    '2x2':      Object.freeze({ w: 2, d: 2, h: 3, studs: 4, vol: 2458, clutch: 2.0, label: '2×2 Cube',       smoothTop: false, isSlope: false }),
    '1x2':      Object.freeze({ w: 2, d: 1, h: 3, studs: 2, vol: 1229, clutch: 1.4, label: '1×2 Beam',       smoothTop: false, isSlope: false }),
    'slope':    Object.freeze({ w: 4, d: 2, h: 3, studs: 4, vol: 3277, clutch: 3.2, label: '2×4 Slope 45°',  smoothTop: false, isSlope: true  }),
    'tile':     Object.freeze({ w: 4, d: 2, h: 1, studs: 0, vol: 1638, clutch: 2.8, label: '2×4 Smooth Tile', smoothTop: true,  isSlope: false }),
    'plate2x2': Object.freeze({ w: 2, d: 2, h: 1, studs: 4, vol: 819,  clutch: 2.0, label: '2×2 Plate',      smoothTop: false, isSlope: false })
  });

  const BRICK_PALETTE = Object.freeze({
    red:    Object.freeze({ top: '#f43f5e', left: '#be123c', right: '#9f1239', studTop: '#fb7185', studSide: '#9f1239', rim: '#fda4af' }),
    blue:   Object.freeze({ top: '#3b82f6', left: '#1d4ed8', right: '#1e40af', studTop: '#60a5fa', studSide: '#1e3a8a', rim: '#93c5fd' }),
    yellow: Object.freeze({ top: '#facc15', left: '#ca8a04', right: '#a16207', studTop: '#fde047', studSide: '#854d0e', rim: '#fef08a' }),
    green:  Object.freeze({ top: '#22c55e', left: '#15803d', right: '#166534', studTop: '#4ade80', studSide: '#14532d', rim: '#86efac' }),
    orange: Object.freeze({ top: '#fb923c', left: '#c2410c', right: '#9a3412', studTop: '#fdba74', studSide: '#7c2d12', rim: '#fed7aa' }),
    white:  Object.freeze({ top: '#f8fafc', left: '#cbd5e1', right: '#94a3b8', studTop: '#ffffff', studSide: '#94a3b8', rim: '#ffffff' }),
    black:  Object.freeze({ top: '#475569', left: '#1e293b', right: '#0f172a', studTop: '#64748b', studSide: '#0f172a', rim: '#94a3b8' }),
    cyan:   Object.freeze({ top: '#38bdf8', left: '#0369a1', right: '#075985', studTop: '#7dd3fc', studSide: '#0c4a6e', rim: '#bae6fd' })
  });

  class ASTBrickBuilder {
    constructor(cfg, engine, stageSvg) {
      this.id = String(cfg.id || 'brick_builder_1');
      this.targetSelector = String(cfg.target || '#brick-builder-root');
      this.prefix = String(cfg.prefix || 'bb');
      this.cols = Math.max(4, Math.min(16, Number(cfg.cols) || 8));
      this.rows = Math.max(4, Math.min(16, Number(cfg.rows) || 8));
      this.maxZ = Math.max(6, Math.min(36, Number(cfg.maxZ) || 18));
      this.originX = Number.isFinite(Number(cfg.originX)) ? Number(cfg.originX) : 0;
      this.originY = Number.isFinite(Number(cfg.originY)) ? Number(cfg.originY) : 34;
      this.tileW = Number(cfg.tileW) || 20;
      this.tileH = Number(cfg.tileH) || 10;
      this.layerH = Number(cfg.layerH) || 7.2;
      this.initialPreset = String(cfg.initialPreset || '');
      this.presets = Array.isArray(cfg.presets) ? cfg.presets.map(p => ({
        id: String(p.id || ''),
        label: String(p.label || p.id || ''),
        bricks: Array.isArray(p.bricks) ? p.bricks : []
      })) : [];

      this.engine = engine;
      this.stageSvg = stageSvg;
      this.targetGroup = null;

      this.bricks = [];
      this.undoStack = [];
      this._nextUid = 1;

      this.activeType = '2x4';
      this.activeColor = 'red';
      this.pieceRot = 0; // 0..3 (90 deg steps)
      this.camRot = 0;   // 0..3 (0, 90, 180, 270 deg)
      this.tool = 'place'; // 'place' | 'erase'
      this.activePresetId = '';

      this.hoverCell = null; // { gx, gy, gz, valid, reason }
      this.hoverEraseUid = 0;

      // Structural analysis telemetry
      this.stats = {
        brickCount: 0,
        totalStuds: 0,
        totalVolumeMm3: 0,
        totalClutchN: 0,
        heightPlates: 0,
        heightMm: 0,
        bondScore: 100,
        bondLabel: 'READY',
        seamCount: 0,
        bridgedCount: 0,
        faultX: -1,
        faultAxis: ''
      };
      this.statusMsg = 'Hover the 8×8 baseplate and click to snap bricks! Press [R] to rotate.';

      // Zero-GC animation state
      this._dropUid = 0;
      this._dropTimer = 0;
      this._shearActive = false;
      this._shearTimer = 0;
      this._shearDuration = 1.9;
      this._shearPassed = true;
      this._brickDomMap = new Map();
      this._shearOverlayGroup = null;
      this._shearArrowEl = null;
      this._shearFaultLineEl = null;
      this._shearBadgeEl = null;
      this._baseGroup = null;
      this._bricksGroup = null;
      this._ghostGroup = null;
      this._hitSurface = null;
      this._boundOnMove = null;
      this._boundOnLeave = null;
      this._boundOnContextMenu = null;

      this._mountDom();
      if (this.initialPreset && this.presets.some(p => p.id === this.initialPreset)) {
        this.loadPreset(this.initialPreset, true);
      } else {
        this._analyzeStructure();
        this._renderAll();
        this._syncVars();
      }
    }

    _getSpec(type) {
      return BRICK_SPECS[type] || BRICK_SPECS['2x4'];
    }

    _getPalette(color) {
      return BRICK_PALETTE[color] || BRICK_PALETTE.red;
    }

    _footprint(type, rot) {
      const spec = this._getSpec(type);
      return (rot & 1) ? { w: spec.d, d: spec.w, h: spec.h } : { w: spec.w, d: spec.d, h: spec.h };
    }

    _toViewRect(gx, gy, w, d) {
      const r = this.camRot & 3;
      if (r === 0) return { rx: gx, ry: gy, rw: w, rd: d };
      if (r === 1) return { rx: gy, ry: this.cols - gx - w, rw: d, rd: w };
      if (r === 2) return { rx: this.cols - gx - w, ry: this.rows - gy - d, rw: w, rd: d };
      return { rx: this.rows - gy - d, ry: gx, rw: d, rd: w };
    }

    _viewDims() {
      return (this.camRot & 1) ? { vCols: this.rows, vRows: this.cols } : { vCols: this.cols, vRows: this.rows };
    }

    _iso(vx, vy, vz) {
      const vd = this._viewDims();
      const cx = vx - vd.vCols * 0.5;
      const cy = vy - vd.vRows * 0.5;
      return {
        x: this.originX + (cx - cy) * this.tileW,
        y: this.originY + (cx + cy) * this.tileH - vz * this.layerH
      };
    }

    _screenToWorldAtZ(lx, ly, vz) {
      const vd = this._viewDims();
      const dx = (lx - this.originX) / this.tileW;
      const dy = (ly - this.originY + vz * this.layerH) / this.tileH;
      const cx = (dx + dy) * 0.5;
      const cy = (dy - dx) * 0.5;
      const vx = cx + vd.vCols * 0.5;
      const vy = cy + vd.vRows * 0.5;
      const r = this.camRot & 3;
      if (r === 0) return { wx: vx, wy: vy };
      if (r === 1) return { wx: this.cols - vy, wy: vx };
      if (r === 2) return { wx: this.cols - vx, wy: this.rows - vy };
      return { wx: vy, wy: this.rows - vx };
    }

    _cellHasStudOnBrick(b, cx, cy) {
      const spec = this._getSpec(b.type);
      if (spec.smoothTop) return false;
      if (!spec.isSlope) return true;
      // For 45-degree slope, only the back 1-stud ridge strip has studs
      const lx = cx - b.gx;
      const ly = cy - b.gy;
      const rot = b.rot & 3;
      if (rot === 0) return ly === 0;
      if (rot === 1) return lx === b.w - 1;
      if (rot === 2) return ly === b.d - 1;
      return lx === 0;
    }

    _syncSpatialCache() {
      const bricks = this.bricks;
      const n = bricks.length;
      const firstUid = n > 0 ? bricks[0].uid : 0;
      const lastUid = n > 0 ? bricks[n - 1].uid : 0;
      const midUid = n > 2 ? bricks[n >> 1].uid : 0;
      const cols = this.cols;
      const rows = this.rows;
      const totalCells = cols * rows;
      if (
        this._topZGrid &&
        this._topZGrid.length === totalCells &&
        this._scLen === n &&
        this._scFirstUid === firstUid &&
        this._scLastUid === lastUid &&
        this._scMidUid === midUid
      ) {
        return;
      }
      if (!this._topZGrid || this._topZGrid.length !== totalCells) {
        this._topZGrid = new Uint8Array(totalCells);
        this._topStudGrid = new Uint8Array(totalCells);
      } else {
        this._topZGrid.fill(0);
        this._topStudGrid.fill(0);
      }
      const topZ = this._topZGrid;
      const topStud = this._topStudGrid;
      let zMaskLow = 1; // bit 0 = baseplate z=0
      let zMaxHigh = 0;
      for (let i = 0; i < n; i++) {
        const b = bricks[i];
        const top = b.gz + b.h;
        if (top < 32) zMaskLow |= (1 << top);
        else if (top > zMaxHigh) zMaxHigh = top;
        const yEnd = Math.min(rows, b.gy + b.d);
        const xEnd = Math.min(cols, b.gx + b.w);
        for (let y = Math.max(0, b.gy); y < yEnd; y++) {
          const rowOff = y * cols;
          for (let x = Math.max(0, b.gx); x < xEnd; x++) {
            const idx = rowOff + x;
            if (top > topZ[idx]) {
              topZ[idx] = top;
              topStud[idx] = this._cellHasStudOnBrick(b, x, y) ? 1 : 2; // 1=stud, 2=studless
            } else if (top === topZ[idx] && this._cellHasStudOnBrick(b, x, y)) {
              topStud[idx] = 1;
            }
          }
        }
      }
      this._zMaskLow = zMaskLow >>> 0;
      this._zMaxHigh = zMaxHigh;
      this._scLen = n;
      this._scFirstUid = firstUid;
      this._scLastUid = lastUid;
      this._scMidUid = midUid;
    }

    _findLandingZ(gx, gy, w, d) {
      this._syncSpatialCache();
      const cols = this.cols;
      const topZ = this._topZGrid;
      const topStud = this._topStudGrid;
      let maxZ = 0;
      for (let y = gy; y < gy + d; y++) {
        const rowOff = y * cols;
        for (let x = gx; x < gx + w; x++) {
          const tz = topZ[rowOff + x];
          if (tz > maxZ) maxZ = tz;
        }
      }
      let blockedReason = '';
      if (maxZ > 0) {
        let supportedCells = 0;
        let studlessHit = false;
        for (let y = gy; y < gy + d; y++) {
          const rowOff = y * cols;
          for (let x = gx; x < gx + w; x++) {
            const idx = rowOff + x;
            if (topZ[idx] === maxZ) {
              if (topStud[idx] === 1) supportedCells++;
              else studlessHit = true;
            }
          }
        }
        if (studlessHit && supportedCells === 0) {
          blockedReason = 'Cannot stack on smooth studless surface!';
        } else if (supportedCells === 0) {
          blockedReason = 'No stud support under brick!';
        }
      }
      return { gz: maxZ, blockedReason };
    }

    _resolveHoverPlacement(lx, ly) {
      this._syncSpatialCache();
      const fp = this._footprint(this.activeType, this.pieceRot);
      const cols = this.cols;
      const rows = this.rows;
      const topZ = this._topZGrid;

      let chosenWx = NaN;
      let chosenWy = NaN;

      // Scan elevations > 31 if any exist
      if (this._zMaxHigh >= 32) {
        for (let z = this._zMaxHigh; z >= 32; z--) {
          const wpt = this._screenToWorldAtZ(lx, ly, z);
          const cx = Math.floor(wpt.wx);
          const cy = Math.floor(wpt.wy);
          if (cx >= 0 && cx < cols && cy >= 0 && cy < rows && topZ[cy * cols + cx] === z) {
            chosenWx = wpt.wx;
            chosenWy = wpt.wy;
            break;
          }
        }
      }

      // Single-cycle descending bit scan via Math.clz32 over active elevation bitmask (0 allocations)
      if (!Number.isFinite(chosenWx)) {
        let mask = this._zMaskLow >>> 0;
        while (mask !== 0) {
          const z = 31 - Math.clz32(mask);
          mask = (mask & ~(1 << z)) >>> 0;
          const wpt = this._screenToWorldAtZ(lx, ly, z);
          const cx = Math.floor(wpt.wx);
          const cy = Math.floor(wpt.wy);
          if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
          if (z === 0 || topZ[cy * cols + cx] === z) {
            chosenWx = wpt.wx;
            chosenWy = wpt.wy;
            break;
          }
        }
      }
      if (!Number.isFinite(chosenWx) || !Number.isFinite(chosenWy)) return null;

      const gx = Math.max(0, Math.min(cols - fp.w, Math.floor(chosenWx - fp.w * 0.5 + 0.5)));
      const gy = Math.max(0, Math.min(rows - fp.d, Math.floor(chosenWy - fp.d * 0.5 + 0.5)));
      const land = this._findLandingZ(gx, gy, fp.w, fp.d);
      const tooHigh = (land.gz + fp.h) > this.maxZ;
      const valid = !tooHigh && !land.blockedReason;
      const reason = tooHigh ? 'Maximum build height reached!' : land.blockedReason;
      return { gx, gy, gz: land.gz, w: fp.w, d: fp.d, h: fp.h, valid, reason };
    }

    _mountDom() {
      if (!this.stageSvg || typeof document === 'undefined') return;
      this.targetGroup = this.stageSvg.querySelector(this.targetSelector);
      if (!this.targetGroup) return;
      while (this.targetGroup.firstChild) this.targetGroup.removeChild(this.targetGroup.firstChild);

      // Transparent pointer-capture surface covering the isometric workspace
      this._hitSurface = document.createElementNS(SVG_NS, 'rect');
      this._hitSurface.setAttribute('id', `${this.id}-hit-surface`);
      this._hitSurface.setAttribute('class', 'bb-hit-surface');
      this._hitSurface.setAttribute('data-bb-id', this.id);
      this._hitSurface.setAttribute('x', String(this.originX - 196));
      this._hitSurface.setAttribute('y', String(this.originY - 210));
      this._hitSurface.setAttribute('width', '392');
      this._hitSurface.setAttribute('height', '318');
      this._hitSurface.setAttribute('fill', '#000000');
      this._hitSurface.setAttribute('fill-opacity', '0.001');
      this._hitSurface.setAttribute('pointer-events', 'all');
      this._hitSurface.style.cursor = 'crosshair';
      this.targetGroup.appendChild(this._hitSurface);

      this._baseGroup = document.createElementNS(SVG_NS, 'g');
      this._baseGroup.setAttribute('id', `${this.id}-baseplate`);
      this._baseGroup.setAttribute('pointer-events', 'none');
      this.targetGroup.appendChild(this._baseGroup);

      this._bricksGroup = document.createElementNS(SVG_NS, 'g');
      this._bricksGroup.setAttribute('id', `${this.id}-bricks`);
      this.targetGroup.appendChild(this._bricksGroup);

      this._ghostGroup = document.createElementNS(SVG_NS, 'g');
      this._ghostGroup.setAttribute('id', `${this.id}-ghost`);
      this._ghostGroup.setAttribute('pointer-events', 'none');
      this.targetGroup.appendChild(this._ghostGroup);

      this._shearOverlayGroup = document.createElementNS(SVG_NS, 'g');
      this._shearOverlayGroup.setAttribute('id', `${this.id}-shear-overlay`);
      this._shearOverlayGroup.setAttribute('pointer-events', 'none');
      this._shearOverlayGroup.setAttribute('opacity', '0');
      this.targetGroup.appendChild(this._shearOverlayGroup);
    }

    handleContextMenu(ev, matchedEl) {
      if (this.bricks.length === 0) return { acted: false };
      const hitUid = this._findBrickUidFromEvent(ev) || this._findBrickUidFromNode(matchedEl);
      if (hitUid > 0) {
        const removed = this.removeBrick(hitUid);
        return { acted: removed, removed };
      }
      this.rotatePiece();
      return { acted: true, rotated: true };
    }

    _findBrickUidFromNode(startNode) {
      let node = startNode || null;
      while (node && node !== this.targetGroup) {
        if (node.getAttribute) {
          const uid = Number(node.getAttribute('data-brick-uid'));
          if (Number.isFinite(uid) && uid > 0) return uid;
        }
        node = node.parentNode;
      }
      return 0;
    }

    _eventToLocalPt(ev) {
      if (!ev || !this.targetGroup || typeof this.targetGroup.getScreenCTM !== 'function') return null;
      const ctm = this.targetGroup.getScreenCTM();
      if (!ctm || typeof ctm.inverse !== 'function') return null;
      const inv = ctm.inverse();
      return {
        x: inv.a * ev.clientX + inv.c * ev.clientY + inv.e,
        y: inv.b * ev.clientX + inv.d * ev.clientY + inv.f
      };
    }

    _findBrickUidFromEvent(ev) {
      let node = ev && ev.target ? ev.target : null;
      while (node && node !== this.targetGroup) {
        if (node.getAttribute) {
          const uid = Number(node.getAttribute('data-brick-uid'));
          if (Number.isFinite(uid) && uid > 0) return uid;
        }
        node = node.parentNode;
      }
      return 0;
    }

    _handlePointerMove(ev) {
      if (this._shearActive) return;
      if (this.tool === 'erase') {
        const uid = this._findBrickUidFromEvent(ev);
        if (uid !== this.hoverEraseUid) {
          this.hoverEraseUid = uid;
          this._renderGhost();
        }
        return;
      }
      const pt = this._eventToLocalPt(ev);
      if (!pt) return;
      const next = this._resolveHoverPlacement(pt.x, pt.y);
      const same = (!next && !this.hoverCell) || (next && this.hoverCell &&
        next.gx === this.hoverCell.gx && next.gy === this.hoverCell.gy &&
        next.gz === this.hoverCell.gz && next.valid === this.hoverCell.valid);
      if (!same) {
        this.hoverCell = next;
        this._renderGhost();
      }
    }

    _handlePointerLeave() {
      if (this.hoverCell || this.hoverEraseUid) {
        this.hoverCell = null;
        this.hoverEraseUid = 0;
        this._renderGhost();
      }
    }

    _ensureSortScratch(n, edgeCapNeeded) {
      if (!this._sbCap || this._sbCap < n) {
        const cap = Math.max(32, Math.pow(2, Math.ceil(Math.log2(Math.max(1, n)))));
        this._sbCap = cap;
        this._sbRx = new Int16Array(cap);
        this._sbRy = new Int16Array(cap);
        this._sbRx1 = new Int16Array(cap);
        this._sbRy1 = new Int16Array(cap);
        this._sbZ0 = new Int16Array(cap);
        this._sbZ1 = new Int16Array(cap);
        this._sbUMin = new Int16Array(cap);
        this._sbUMax = new Int16Array(cap);
        this._sbVMin = new Int32Array(cap);
        this._sbVMax = new Int32Array(cap);
        this._sbKey = new Int32Array(cap);
        this._sbSweepKeys = new Int32Array(cap);
        this._sbSweepIdx = new Int32Array(cap);
        this._sbIndeg = new Int32Array(cap);
        this._sbHead = new Int32Array(cap);
        this._sbHeap = new Int32Array(cap);
      }
      const reqEdges = Math.max(64, edgeCapNeeded || (n * 8));
      if (!this._sbEdgeCap || this._sbEdgeCap < reqEdges) {
        const ecap = Math.pow(2, Math.ceil(Math.log2(reqEdges)));
        this._sbEdgeCap = ecap;
        this._sbEdgeTo = new Int32Array(ecap);
        this._sbEdgeNext = new Int32Array(ecap);
      }
    }

    _sortBricks() {
      const bricks = this.bricks;
      const n = bricks.length;
      if (n <= 1) return bricks.slice();

      this._ensureSortScratch(n, n * 12);
      const rxA = this._sbRx, ryA = this._sbRy, rx1A = this._sbRx1, ry1A = this._sbRy1;
      const z0A = this._sbZ0, z1A = this._sbZ1;
      const uMinA = this._sbUMin, uMaxA = this._sbUMax;
      const vMinA = this._sbVMin, vMaxA = this._sbVMax;
      const keyA = this._sbKey, sweepKeys = this._sbSweepKeys, sweepIdx = this._sbSweepIdx;
      const indeg = this._sbIndeg, head = this._sbHead, heap = this._sbHeap;

      const camR = this.camRot & 3;
      const cols = this.cols;
      const rows = this.rows;
      // Pure integer fixed-point vertical projection slope (scale 16: exact, 0 float ops)
      const zScale16 = Math.round((this.layerH * 16) / Math.max(1, this.tileH)) | 0;

      // Pass 1: Zero-allocation SoA view-space transform + integer silhouette bounds + Smi Morton key
      for (let i = 0; i < n; i++) {
        const b = bricks[i];
        let rx, ry, rw, rd;
        if (camR === 0) { rx = b.gx; ry = b.gy; rw = b.w; rd = b.d; }
        else if (camR === 1) { rx = b.gy; ry = cols - b.gx - b.w; rw = b.d; rd = b.w; }
        else if (camR === 2) { rx = cols - b.gx - b.w; ry = rows - b.gy - b.d; rw = b.w; rd = b.d; }
        else { rx = rows - b.gy - b.d; ry = b.gx; rw = b.d; rd = b.w; }
        const rx1 = rx + rw;
        const ry1 = ry + rd;
        const z0 = b.gz;
        const z1 = z0 + b.h;
        rxA[i] = rx; ryA[i] = ry; rx1A[i] = rx1; ry1A[i] = ry1;
        z0A[i] = z0; z1A[i] = z1;
        const uMin = rx - ry1;
        const uMax = rx1 - ry;
        uMinA[i] = uMin;
        uMaxA[i] = uMax;
        vMinA[i] = ((rx + ry) << 4) - z1 * zScale16;
        vMaxA[i] = ((rx1 + ry1) << 4) - z0 * zScale16;
        // 28-bit positive Smi key (never sets bit 31 -> 0 V8 HeapNumber allocations!):
        // z0 (8b) | (rx+ry) (8b) | morton2D(rx,ry) (12b)
        keyA[i] = ((z0 & 0xff) << 20) | (((rx + ry) & 0xff) << 12) | (morton2D(rx, ry) & 0xfff);
        sweepKeys[i] = uMin;
        sweepIdx[i] = i;
        indeg[i] = 0;
        head[i] = -1;
      }

      // Pass 2: Sort by horizontal isometric screen projection uMin & emit sparse CSR occlusion DAG
      sortKeyIdxNet(sweepKeys, sweepIdx, n);
      let edgeTo = this._sbEdgeTo;
      let edgeNext = this._sbEdgeNext;
      let edgeCap = this._sbEdgeCap;
      let edgeCount = 0;

      for (let sa = 0; sa < n; sa++) {
        const i = sweepIdx[sa];
        const aUMax = uMaxA[i];
        const aVMin = vMinA[i];
        const aVMax = vMaxA[i];
        const aRx = rxA[i], aRy = ryA[i], aRx1 = rx1A[i], aRy1 = ry1A[i], aZ0 = z0A[i], aZ1 = z1A[i];

        for (let sb = sa + 1; sb < n; sb++) {
          const j = sweepIdx[sb];
          if (uMinA[j] >= aUMax) break;
          if (vMinA[j] >= aVMax || vMaxA[j] <= aVMin) continue;

          const aBehindC = (aRx1 <= rxA[j]) || (aRy1 <= ryA[j]) || (aZ1 <= z0A[j]);
          const cBehindA = (rx1A[j] <= aRx) || (ry1A[j] <= aRy) || (z1A[j] <= aZ0);

          let from = -1, to = -1;
          if (aBehindC && !cBehindA) { from = i; to = j; }
          else if (cBehindA && !aBehindC) { from = j; to = i; }
          else if (keyA[i] <= keyA[j]) { from = i; to = j; }
          else { from = j; to = i; }

          if (edgeCount >= edgeCap) {
            const nextCap = edgeCap << 1;
            const nTo = new Int32Array(nextCap);
            const nNext = new Int32Array(nextCap);
            nTo.set(edgeTo);
            nNext.set(edgeNext);
            this._sbEdgeTo = edgeTo = nTo;
            this._sbEdgeNext = edgeNext = nNext;
            this._sbEdgeCap = edgeCap = nextCap;
          }
          edgeTo[edgeCount] = to;
          edgeNext[edgeCount] = head[from];
          head[from] = edgeCount++;
          indeg[to]++;
        }
      }

      // Pass 3: Kahn's algorithm with inline zero-allocation binary min-heap keyed by Smi keyA[]
      let heapSize = 0;
      for (let i = 0; i < n; i++) {
        if (indeg[i] === 0) {
          let pos = heapSize++;
          const ki = keyA[i];
          while (pos > 0) {
            const parent = (pos - 1) >> 1;
            const pNode = heap[parent];
            if (keyA[pNode] <= ki) break;
            heap[pos] = pNode;
            pos = parent;
          }
          heap[pos] = i;
        }
      }

      const out = new Array(n);
      let outLen = 0;
      while (heapSize > 0) {
        const u = heap[0];
        const last = heap[--heapSize];
        if (heapSize > 0) {
          const kLast = keyA[last];
          let pos = 0;
          const half = heapSize >> 1;
          while (pos < half) {
            let child = (pos << 1) + 1;
            const right = child + 1;
            if (right < heapSize && keyA[heap[right]] < keyA[heap[child]]) child = right;
            if (kLast <= keyA[heap[child]]) break;
            heap[pos] = heap[child];
            pos = child;
          }
          heap[pos] = last;
        }

        out[outLen++] = bricks[u];
        for (let e = head[u]; e !== -1; e = edgeNext[e]) {
          const v = edgeTo[e];
          if (--indeg[v] === 0) {
            let pos = heapSize++;
            const kv = keyA[v];
            while (pos > 0) {
              const parent = (pos - 1) >> 1;
              const pNode = heap[parent];
              if (keyA[pNode] <= kv) break;
              heap[pos] = pNode;
              pos = parent;
            }
            heap[pos] = v;
          }
        }
      }

      if (outLen < n) {
        for (let i = 0; i < n; i++) if (indeg[i] > 0) out[outLen++] = bricks[i];
      }
      return out;
    }

    _ptsStr(pts) {
      let s = '';
      for (let i = 0; i < pts.length; i++) {
        if (i > 0) s += ' ';
        s += `${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)}`;
      }
      return s;
    }

    _drawStud(parent, vx, vy, vz, pal, isGhost) {
      const c = this._iso(vx + 0.5, vy + 0.5, vz);
      const rx = this.tileW * 0.34;
      const ry = this.tileH * 0.34;
      const sh = this.layerH * 0.42;
      const wall = document.createElementNS(SVG_NS, 'path');
      wall.setAttribute('d', `M ${(c.x - rx).toFixed(1)} ${c.y.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(c.x + rx).toFixed(1)} ${c.y.toFixed(1)} L ${(c.x + rx).toFixed(1)} ${(c.y - sh).toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(c.x - rx).toFixed(1)} ${(c.y - sh).toFixed(1)} Z`);
      wall.setAttribute('fill', pal.studSide);
      if (isGhost) wall.setAttribute('fill-opacity', '0.55');
      parent.appendChild(wall);

      const top = document.createElementNS(SVG_NS, 'ellipse');
      top.setAttribute('cx', c.x.toFixed(1));
      top.setAttribute('cy', (c.y - sh).toFixed(1));
      top.setAttribute('rx', rx.toFixed(1));
      top.setAttribute('ry', ry.toFixed(1));
      top.setAttribute('fill', pal.studTop);
      top.setAttribute('stroke', pal.rim);
      top.setAttribute('stroke-width', '0.6');
      if (isGhost) top.setAttribute('fill-opacity', '0.6');
      parent.appendChild(top);
    }

    _buildBrickElement(b, isGhost, ghostValid) {
      const spec = this._getSpec(b.type);
      const pal = isGhost
        ? (ghostValid
          ? { top: '#38bdf8', left: '#0284c7', right: '#0369a1', studTop: '#7dd3fc', studSide: '#0369a1', rim: '#e0f2fe' }
          : { top: '#ef4444', left: '#b91c1c', right: '#991b1b', studTop: '#f87171', studSide: '#991b1b', rim: '#fecaca' })
        : this._getPalette(b.color);

      const vr = this._toViewRect(b.gx, b.gy, b.w, b.d);
      const x0 = vr.rx, x1 = vr.rx + vr.rw;
      const y0 = vr.ry, y1 = vr.ry + vr.rd;
      const z0 = b.gz, z1 = b.gz + b.h;

      const g = document.createElementNS(SVG_NS, 'g');
      if (!isGhost) {
        g.setAttribute('class', 'bb-placed-brick');
        g.setAttribute('data-brick-uid', String(b.uid));
        g.setAttribute('data-bb-id', this.id);
        g.style.cursor = this.tool === 'erase' ? 'not-allowed' : 'crosshair';
      } else {
        g.setAttribute('opacity', ghostValid ? '0.68' : '0.78');
      }

      const strokeCol = isGhost ? (ghostValid ? '#e0f2fe' : '#fecaca') : '#020617';
      const strokeOp = isGhost ? '0.9' : '0.48';

      // Isometric box corners
      const b00 = this._iso(x0, y0, z0); // back
      const b10 = this._iso(x1, y0, z0); // right
      const b11 = this._iso(x1, y1, z0); // front
      const b01 = this._iso(x0, y1, z0); // left
      const t00 = this._iso(x0, y0, z1);
      const t10 = this._iso(x1, y0, z1);
      const t11 = this._iso(x1, y1, z1);
      const t01 = this._iso(x0, y1, z1);

      const addPoly = (pts, fill, sCol, sOp, sW) => {
        const p = document.createElementNS(SVG_NS, 'polygon');
        p.setAttribute('points', this._ptsStr(pts));
        p.setAttribute('fill', fill);
        p.setAttribute('stroke', sCol || strokeCol);
        p.setAttribute('stroke-opacity', sOp || strokeOp);
        p.setAttribute('stroke-width', sW || '0.95');
        p.setAttribute('stroke-linejoin', 'round');
        if (isGhost) p.setAttribute('stroke-dasharray', '3 2');
        g.appendChild(p);
      };

      if (spec.isSlope) {
        // Compute slope orientation in view space: effRot = (b.rot + camRot) & 3
        // Ridge is 1 stud wide along the high edge, ramp slopes down to lip (z0 + 0.65)
        const effRot = (b.rot + this.camRot) & 3;
        const zLip = z0 + 0.65;
        if (effRot === 0 || effRot === 2) {
          // Ridge along y0 (effRot=0, slopes toward +y front-left) or y1 (effRot=2, slopes toward -y back-right)
          const rY = effRot === 0 ? y0 + 1 : y1 - 1;
          const m0 = this._iso(x0, rY, z1);
          const m1 = this._iso(x1, rY, z1);
          const l0 = this._iso(x0, effRot === 0 ? y1 : y0, zLip);
          const l1 = this._iso(x1, effRot === 0 ? y1 : y0, zLip);
          if (effRot === 0) {
            // Left-front lip, right gable, ramp, top ridge
            addPoly([l0, l1, b11, b01], pal.left);
            addPoly([t10, m1, l1, b11, b10], pal.right);
            addPoly([m0, m1, l1, l0], pal.left, '#ffffff', '0.28', '0.8');
            addPoly([t00, t10, m1, m0], pal.top, '#ffffff', '0.35', '0.85');
          } else {
            // Ridge on front-left (y1), slopes toward back-right (y0)
            addPoly([t01, t11, b11, b01], pal.left);
            addPoly([m1, t11, b11, b10, l1], pal.right);
            addPoly([l0, l1, m1, m0], pal.right, '#ffffff', '0.22', '0.8');
            addPoly([m0, m1, t11, t01], pal.top, '#ffffff', '0.35', '0.85');
          }
        } else {
          // Ridge along x1 (effRot=1) or x0 (effRot=3)
          const rX = effRot === 1 ? x1 - 1 : x0 + 1;
          const m0 = this._iso(rX, y0, z1);
          const m1 = this._iso(rX, y1, z1);
          const l0 = this._iso(effRot === 1 ? x0 : x1, y0, zLip);
          const l1 = this._iso(effRot === 1 ? x0 : x1, y1, zLip);
          if (effRot === 3) {
            // Ridge on back-left (x0), slopes down to front-right (+x)
            addPoly([t01, m1, l1, b11, b01], pal.left);
            addPoly([l0, l1, b11, b10], pal.right);
            addPoly([m0, l0, l1, m1], pal.right, '#ffffff', '0.28', '0.8');
            addPoly([t00, m0, m1, t01], pal.top, '#ffffff', '0.35', '0.85');
          } else {
            // Ridge on front-right (x1), slopes down toward back-left (x0)
            addPoly([l1, m1, t11, b11, b01], pal.left);
            addPoly([t10, t11, b11, b10], pal.right);
            addPoly([l0, m0, m1, l1], pal.left, '#ffffff', '0.22', '0.8');
            addPoly([m0, t10, t11, m1], pal.top, '#ffffff', '0.35', '0.85');
          }
        }
      } else {
        // Standard rectangular prism (brick, plate, or smooth tile)
        addPoly([t01, t11, b11, b01], pal.left);
        addPoly([t11, t10, b10, b11], pal.right);
        addPoly([t00, t10, t11, t01], pal.top, '#ffffff', isGhost ? '0.6' : '0.35', '0.9');

        // Crisp front corner specular highlight
        if (!isGhost) {
          const edge = document.createElementNS(SVG_NS, 'line');
          edge.setAttribute('x1', t11.x.toFixed(1));
          edge.setAttribute('y1', t11.y.toFixed(1));
          edge.setAttribute('x2', b11.x.toFixed(1));
          edge.setAttribute('y2', b11.y.toFixed(1));
          edge.setAttribute('stroke', '#ffffff');
          edge.setAttribute('stroke-opacity', '0.25');
          edge.setAttribute('stroke-width', '1');
          g.appendChild(edge);
        }

        // Smooth tile bevel groove
        if (spec.smoothTop) {
          const inset = 0.14;
          const g00 = this._iso(x0 + inset, y0 + inset, z1);
          const g10 = this._iso(x1 - inset, y0 + inset, z1);
          const g11 = this._iso(x1 - inset, y1 - inset, z1);
          const g01 = this._iso(x0 + inset, y1 - inset, z1);
          addPoly([g00, g10, g11, g01], 'none', '#ffffff', '0.28', '0.75');
        }
      }

      // Draw cylindrical top studs in painter order (back to front)
      if (!spec.smoothTop) {
        for (let vx = x0; vx < x1; vx++) {
          for (let vy = y0; vy < y1; vy++) {
            // Convert view stud cell back to world cell to check slope ridge membership
            const wpt = this._viewCellToWorld(vx, vy);
            if (this._cellHasStudOnBrick(b, wpt.gx, wpt.gy)) {
              this._drawStud(g, vx, vy, z1, pal, isGhost);
            }
          }
        }
      }

      // Highlight brick in red if hovered in Erase mode
      if (!isGhost && this.tool === 'erase' && this.hoverEraseUid === b.uid) {
        addPoly([t00, t10, t11, t01], '#ef4444', '#fecaca', '0.95', '1.8');
        const last = g.lastChild;
        if (last) last.setAttribute('fill-opacity', '0.45');
      }

      return g;
    }

    _viewCellToWorld(vx, vy) {
      const r = this.camRot & 3;
      if (r === 0) return { gx: vx, gy: vy };
      if (r === 1) return { gx: this.cols - 1 - vy, gy: vx };
      if (r === 2) return { gx: this.cols - 1 - vx, gy: this.rows - 1 - vy };
      return { gx: vy, gy: this.rows - 1 - vx };
    }

    _renderBaseplate() {
      if (!this._baseGroup || typeof document === 'undefined') return;
      while (this._baseGroup.firstChild) this._baseGroup.removeChild(this._baseGroup.firstChild);

      const vd = this._viewDims();
      const p00 = this._iso(0, 0, 0);
      const p10 = this._iso(vd.vCols, 0, 0);
      const p11 = this._iso(vd.vCols, vd.vRows, 0);
      const p01 = this._iso(0, vd.vRows, 0);
      const thickness = 9;
      const b10 = { x: p10.x, y: p10.y + thickness };
      const b11 = { x: p11.x, y: p11.y + thickness };
      const b01 = { x: p01.x, y: p01.y + thickness };

      // Cast drop shadow under baseplate
      const sh = document.createElementNS(SVG_NS, 'polygon');
      sh.setAttribute('points', this._ptsStr([
        { x: p00.x, y: p00.y + 14 }, { x: p10.x, y: p10.y + 14 },
        { x: p11.x, y: p11.y + 16 }, { x: p01.x, y: p01.y + 14 }
      ]));
      sh.setAttribute('fill', '#020617');
      sh.setAttribute('fill-opacity', '0.62');
      this._baseGroup.appendChild(sh);

      // Left & Right baseplate edges
      const leftEdge = document.createElementNS(SVG_NS, 'polygon');
      leftEdge.setAttribute('points', this._ptsStr([p01, p11, b11, b01]));
      leftEdge.setAttribute('fill', '#14532d');
      leftEdge.setAttribute('stroke', '#052e16');
      leftEdge.setAttribute('stroke-width', '1');
      this._baseGroup.appendChild(leftEdge);

      const rightEdge = document.createElementNS(SVG_NS, 'polygon');
      rightEdge.setAttribute('points', this._ptsStr([p11, p10, b10, b11]));
      rightEdge.setAttribute('fill', '#166534');
      rightEdge.setAttribute('stroke', '#052e16');
      rightEdge.setAttribute('stroke-width', '1');
      this._baseGroup.appendChild(rightEdge);

      // Top green ABS stud baseplate surface
      const topPlate = document.createElementNS(SVG_NS, 'polygon');
      topPlate.setAttribute('points', this._ptsStr([p00, p10, p11, p01]));
      topPlate.setAttribute('fill', '#15803d');
      topPlate.setAttribute('stroke', '#22c55e');
      topPlate.setAttribute('stroke-opacity', '0.55');
      topPlate.setAttribute('stroke-width', '1.2');
      this._baseGroup.appendChild(topPlate);

      // Subtle stud grid lines & 8x8 baseplate stud nubs
      for (let i = 1; i < vd.vCols; i++) {
        const a = this._iso(i, 0, 0);
        const c = this._iso(i, vd.vRows, 0);
        const ln = document.createElementNS(SVG_NS, 'line');
        ln.setAttribute('x1', a.x.toFixed(1)); ln.setAttribute('y1', a.y.toFixed(1));
        ln.setAttribute('x2', c.x.toFixed(1)); ln.setAttribute('y2', c.y.toFixed(1));
        ln.setAttribute('stroke', '#166534'); ln.setAttribute('stroke-width', '0.75');
        this._baseGroup.appendChild(ln);
      }
      for (let j = 1; j < vd.vRows; j++) {
        const a = this._iso(0, j, 0);
        const c = this._iso(vd.vCols, j, 0);
        const ln = document.createElementNS(SVG_NS, 'line');
        ln.setAttribute('x1', a.x.toFixed(1)); ln.setAttribute('y1', a.y.toFixed(1));
        ln.setAttribute('x2', c.x.toFixed(1)); ln.setAttribute('y2', c.y.toFixed(1));
        ln.setAttribute('stroke', '#166534'); ln.setAttribute('stroke-width', '0.75');
        this._baseGroup.appendChild(ln);
      }

      const rx = (this.tileW * 0.28).toFixed(1);
      const ry = (this.tileH * 0.28).toFixed(1);
      for (let vx = 0; vx < vd.vCols; vx++) {
        for (let vy = 0; vy < vd.vRows; vy++) {
          const pt = this._iso(vx + 0.5, vy + 0.5, 0);
          const stud = document.createElementNS(SVG_NS, 'ellipse');
          stud.setAttribute('cx', pt.x.toFixed(1));
          stud.setAttribute('cy', (pt.y - 1.5).toFixed(1));
          stud.setAttribute('rx', rx);
          stud.setAttribute('ry', ry);
          stud.setAttribute('fill', '#16a34a');
          stud.setAttribute('stroke', '#4ade80');
          stud.setAttribute('stroke-opacity', '0.45');
          stud.setAttribute('stroke-width', '0.6');
          this._baseGroup.appendChild(stud);
        }
      }

      // Compass orientation label at front corner
      const deg = (this.camRot & 3) * 90;
      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', p11.x.toFixed(1));
      lbl.setAttribute('y', (p11.y + 22).toFixed(1));
      lbl.setAttribute('fill', '#64748b');
      lbl.setAttribute('font-size', '8.5');
      lbl.setAttribute('font-weight', '800');
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('font-family', 'ui-monospace, monospace');
      lbl.textContent = `${this.cols}×${this.rows} STUD BASEPLATE • CAM ${deg}°`;
      this._baseGroup.appendChild(lbl);
    }

    _renderBricks() {
      if (!this._bricksGroup || typeof document === 'undefined') return;
      while (this._bricksGroup.firstChild) this._bricksGroup.removeChild(this._bricksGroup.firstChild);
      this._brickDomMap.clear();
      const sorted = this._sortBricks();
      for (let i = 0; i < sorted.length; i++) {
        const b = sorted[i];
        const el = this._buildBrickElement(b, false, true);
        this._bricksGroup.appendChild(el);
        this._brickDomMap.set(b.uid, el);
      }
    }

    _renderGhost() {
      if (!this._ghostGroup || typeof document === 'undefined') return;
      while (this._ghostGroup.firstChild) this._ghostGroup.removeChild(this._ghostGroup.firstChild);
      if (this.tool === 'erase') {
        this._renderBricks(); // refresh red erase hover highlight
        return;
      }
      if (!this.hoverCell) return;
      const ghostBrick = {
        uid: 0,
        type: this.activeType,
        color: this.activeColor,
        gx: this.hoverCell.gx,
        gy: this.hoverCell.gy,
        gz: this.hoverCell.gz,
        w: this.hoverCell.w,
        d: this.hoverCell.d,
        h: this.hoverCell.h,
        rot: this.pieceRot
      };
      this._ghostGroup.appendChild(this._buildBrickElement(ghostBrick, true, this.hoverCell.valid));
    }

    _renderAll() {
      this._renderBaseplate();
      this._renderBricks();
      this._renderGhost();
    }

    // -------------------------------------------------------------------------
    // Structural Bond Analyzer (Interlocking vs Stack-Bond Fault Seams)
    // -------------------------------------------------------------------------
    _analyzeStructure() {
      const n = this.bricks.length;
      if (n === 0) {
        this.stats = {
          brickCount: 0, totalStuds: 0, totalVolumeMm3: 0, totalClutchN: 0,
          heightPlates: 0, heightMm: 0, bondScore: 100, bondLabel: 'EMPTY BASE',
          seamCount: 0, bridgedCount: 0, faultX: -1, faultAxis: ''
        };
        return this.stats;
      }

      let totalVol = 0;
      let totalClutch = 0;
      let maxTopZ = 0;
      let upperCount = 0;
      let bridgedCount = 0;
      let totalSupportRatio = 0;

      // Map top occupied cells per layer for exposed stud count
      const occupiedCellTop = new Map();
      for (let i = 0; i < n; i++) {
        const b = this.bricks[i];
        const spec = this._getSpec(b.type);
        totalVol += spec.vol;
        const top = b.gz + b.h;
        if (top > maxTopZ) maxTopZ = top;

        for (let y = b.gy; y < b.gy + b.d; y++) {
          for (let x = b.gx; x < b.gx + b.w; x++) {
            const k = `${x},${y}`;
            const cur = occupiedCellTop.get(k);
            if (!cur || top > cur.z) {
              occupiedCellTop.set(k, { z: top, hasStud: this._cellHasStudOnBrick(b, x, y) });
            }
          }
        }

        // Support & interlocking bridge analysis
        if (b.gz === 0) {
          totalClutch += spec.clutch;
        } else {
          upperCount++;
          const supportIds = new Set();
          let supportedCells = 0;
          const totalCells = b.w * b.d;
          for (let y = b.gy; y < b.gy + b.d; y++) {
            for (let x = b.gx; x < b.gx + b.w; x++) {
              for (let j = 0; j < n; j++) {
                if (i === j) continue;
                const below = this.bricks[j];
                if (below.gz + below.h === b.gz && x >= below.gx && x < below.gx + below.w && y >= below.gy && y < below.gy + below.d) {
                  supportIds.add(below.uid);
                  supportedCells++;
                  break;
                }
              }
            }
          }
          if (supportIds.size >= 2) bridgedCount++;
          const ratio = totalCells > 0 ? (supportedCells / totalCells) : 0;
          totalSupportRatio += ratio;
          totalClutch += spec.clutch * Math.max(0.25, ratio);
        }
      }

      let exposedStuds = 0;
      for (const entry of occupiedCellTop.values()) {
        if (entry.hasStud) exposedStuds++;
      }

      // Detect continuous vertical fault seams (two adjacent bricks sharing a seam across >=2 courses with no bridging brick)
      const seamLayersX = new Map(); // key "x|y" -> Set(gz)
      const seamLayersY = new Map();
      const bridgedSeamX = new Set(); // key "x|y" where at least one brick spans x-1..x
      const bridgedSeamY = new Set();

      for (let i = 0; i < n; i++) {
        const a = this.bricks[i];
        // Record seams this brick bridges across
        for (let y = a.gy; y < a.gy + a.d; y++) {
          for (let x = a.gx + 1; x < a.gx + a.w; x++) bridgedSeamX.add(`${x}|${y}`);
        }
        for (let x = a.gx; x < a.gx + a.w; x++) {
          for (let y = a.gy + 1; y < a.gy + a.d; y++) bridgedSeamY.add(`${x}|${y}`);
        }
        // Record vertical joints between adjacent same-layer bricks
        for (let j = i + 1; j < n; j++) {
          const c = this.bricks[j];
          if (a.gz !== c.gz) continue;
          // Shared X seam
          if (a.gx + a.w === c.gx || c.gx + c.w === a.gx) {
            const sx = (a.gx + a.w === c.gx) ? c.gx : a.gx;
            const yStart = Math.max(a.gy, c.gy);
            const yEnd = Math.min(a.gy + a.d, c.gy + c.d);
            for (let y = yStart; y < yEnd; y++) {
              const key = `${sx}|${y}`;
              if (!seamLayersX.has(key)) seamLayersX.set(key, new Set());
              seamLayersX.get(key).add(a.gz);
            }
          }
          // Shared Y seam
          if (a.gy + a.d === c.gy || c.gy + c.d === a.gy) {
            const sy = (a.gy + a.d === c.gy) ? c.gy : a.gy;
            const xStart = Math.max(a.gx, c.gx);
            const xEnd = Math.min(a.gx + a.w, c.gx + c.w);
            for (let x = xStart; x < xEnd; x++) {
              const key = `${x}|${sy}`;
              if (!seamLayersY.has(key)) seamLayersY.set(key, new Set());
              seamLayersY.get(key).add(a.gz);
            }
          }
        }
      }

      const faultCoordsX = new Set();
      const faultCoordsY = new Set();
      for (const [key, zSet] of seamLayersX.entries()) {
        if (zSet.size >= 2 && !bridgedSeamX.has(key)) {
          faultCoordsX.add(Number(key.split('|')[0]));
        }
      }
      for (const [key, zSet] of seamLayersY.entries()) {
        if (zSet.size >= 2 && !bridgedSeamY.has(key)) {
          faultCoordsY.add(Number(key.split('|')[1]));
        }
      }

      const seamCount = faultCoordsX.size + faultCoordsY.size;
      let faultX = -1;
      let faultAxis = '';
      if (faultCoordsX.size > 0) {
        faultX = faultCoordsX.values().next().value;
        faultAxis = 'x';
      } else if (faultCoordsY.size > 0) {
        faultX = faultCoordsY.values().next().value;
        faultAxis = 'y';
      }

      let bondScore = 100;
      if (upperCount > 0) {
        const avgSupport = totalSupportRatio / upperCount;
        const bridgeRatio = bridgedCount / upperCount;
        bondScore = Math.round(52 + bridgeRatio * 48 - (1 - avgSupport) * 28 - seamCount * 32);
        bondScore = Math.max(12, Math.min(100, bondScore));
      }

      let bondLabel = 'BASE ANCHORED';
      if (upperCount > 0) {
        if (seamCount > 0 || bondScore < 55) bondLabel = `FAULT SEAM (${seamCount})`;
        else if (bondScore >= 85) bondLabel = 'STRONG INTERLOCK';
        else bondLabel = 'MODERATE BOND';
      }

      this.stats = {
        brickCount: n,
        totalStuds: exposedStuds,
        totalVolumeMm3: Math.round(totalVol),
        totalClutchN: Math.round(totalClutch * 10) / 10,
        heightPlates: maxTopZ,
        heightMm: Math.round(maxTopZ * 3.2 * 10) / 10,
        bondScore,
        bondLabel,
        seamCount,
        bridgedCount,
        faultX,
        faultAxis
      };
      return this.stats;
    }

    _pushUndo() {
      this.undoStack.push(this.bricks.map(b => ({ ...b })));
      if (this.undoStack.length > 40) this.undoStack.shift();
    }

    placeBrick(gx, gy, type, color, rot) {
      const t = BRICK_SPECS[type] ? type : this.activeType;
      const c = BRICK_PALETTE[color] ? color : this.activeColor;
      const r = (typeof rot === 'number' ? rot : this.pieceRot) & 3;
      const fp = this._footprint(t, r);
      const cx = Math.max(0, Math.min(this.cols - fp.w, Math.floor(gx)));
      const cy = Math.max(0, Math.min(this.rows - fp.d, Math.floor(gy)));
      const land = this._findLandingZ(cx, cy, fp.w, fp.d);
      if (land.blockedReason) {
        this.statusMsg = `⚠ ${land.blockedReason}`;
        this._syncVars();
        return { placed: false, reason: land.blockedReason };
      }
      if (land.gz + fp.h > this.maxZ) {
        this.statusMsg = '⚠ Max height reached (18 plates / 57.6 mm).';
        this._syncVars();
        return { placed: false, reason: 'max-height' };
      }
      this._pushUndo();
      this.activePresetId = '';
      const brick = {
        uid: this._nextUid++,
        type: t,
        color: c,
        gx: cx,
        gy: cy,
        gz: land.gz,
        w: fp.w,
        d: fp.d,
        h: fp.h,
        rot: r
      };
      this.bricks.push(brick);
      this._dropUid = brick.uid;
      this._dropTimer = 0.14;
      this._analyzeStructure();
      this.statusMsg = `Snapped ${this._getSpec(t).label} at (${cx},${cy}) • Layer ${land.gz}p (${(land.gz * 3.2).toFixed(1)} mm)`;
      this._renderBricks();
      // Refresh hover cell above newly placed brick
      if (this.hoverCell) {
        const nextLand = this._findLandingZ(this.hoverCell.gx, this.hoverCell.gy, this.hoverCell.w, this.hoverCell.d);
        this.hoverCell = {
          ...this.hoverCell,
          gz: nextLand.gz,
          valid: !nextLand.blockedReason && (nextLand.gz + this.hoverCell.h <= this.maxZ),
          reason: nextLand.blockedReason
        };
      }
      this._renderGhost();
      this._syncVars();
      return { placed: true, brick, stats: this.stats };
    }

    placeAtPointer(svgPt, shiftKey, matchedEl) {
      if (this._shearActive) return { acted: false };
      if (this.tool === 'erase' || shiftKey) {
        let uid = 0;
        if (matchedEl && matchedEl.getAttribute) {
          uid = Number(matchedEl.getAttribute('data-brick-uid')) || 0;
        }
        if (!uid && this.hoverEraseUid) uid = this.hoverEraseUid;
        if (uid > 0) {
          const ok = this.removeBrick(uid);
          return { acted: ok, erased: ok };
        }
        return { acted: false };
      }

      let target = this.hoverCell;
      if (svgPt && this.targetGroup && typeof this.targetGroup.getScreenCTM === 'function') {
        // Compute directly from hoverCell if valid; otherwise convert svgPt using root offset
        if (!target) {
          const lx = svgPt.x - 400;
          const ly = svgPt.y - 260;
          target = this._resolveHoverPlacement(lx, ly);
        }
      }
      if (!target) {
        // Fallback center placement for keyboard / headless clicks
        const fp = this._footprint(this.activeType, this.pieceRot);
        return { acted: true, ...this.placeBrick(Math.floor((this.cols - fp.w) / 2), Math.floor((this.rows - fp.d) / 2)) };
      }
      if (!target.valid) {
        this.statusMsg = `⚠ ${target.reason || 'Cannot place brick here!'}`;
        this._syncVars();
        return { acted: true, placed: false, blocked: true };
      }
      const res = this.placeBrick(target.gx, target.gy, this.activeType, this.activeColor, this.pieceRot);
      return { acted: true, ...res };
    }

    removeBrick(uid) {
      const idx = this.bricks.findIndex(b => b.uid === Number(uid));
      if (idx < 0) return false;
      this._pushUndo();
      this.activePresetId = '';
      const removed = this.bricks.splice(idx, 1)[0];
      if (this.hoverEraseUid === removed.uid) this.hoverEraseUid = 0;
      this._analyzeStructure();
      this.statusMsg = `Removed ${this._getSpec(removed.type).label} • ${this.bricks.length} brick${this.bricks.length === 1 ? '' : 's'} remaining.`;
      this._renderBricks();
      this._renderGhost();
      this._syncVars();
      return true;
    }

    undo() {
      if (this.undoStack.length === 0) {
        this.statusMsg = 'Nothing to undo.';
        this._syncVars();
        return false;
      }
      this.bricks = this.undoStack.pop();
      this.activePresetId = '';
      this._analyzeStructure();
      this.statusMsg = `Undid last step • ${this.bricks.length} brick${this.bricks.length === 1 ? '' : 's'} on baseplate.`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    clear() {
      if (this.bricks.length === 0) return false;
      this._pushUndo();
      this.bricks = [];
      this.activePresetId = '';
      this._shearActive = false;
      this._analyzeStructure();
      this.statusMsg = 'Baseplate cleared! Click any stud to start building.';
      this._renderAll();
      this._syncVars();
      return true;
    }

    setType(type) {
      if (!BRICK_SPECS[type]) return false;
      this.activeType = type;
      this.tool = 'place';
      if (this.engine && typeof this.engine.setVar === 'function') this.engine.setVar('brickType', type);
      this.statusMsg = `Selected ${BRICK_SPECS[type].label} (${BRICK_SPECS[type].studs} studs). Click baseplate to snap!`;
      this._renderGhost();
      this._syncVars();
      return true;
    }

    setColor(color) {
      if (!BRICK_PALETTE[color]) return false;
      this.activeColor = color;
      if (this.engine && typeof this.engine.setVar === 'function') this.engine.setVar('brickColor', color);
      this._renderGhost();
      this._syncVars();
      return true;
    }

    setTool(tool) {
      const next = (tool === 'erase' || (tool === 'toggle' && this.tool !== 'erase')) ? 'erase' : 'place';
      this.tool = next;
      this.hoverCell = null;
      this.hoverEraseUid = 0;
      if (this._hitSurface) this._hitSurface.style.cursor = next === 'erase' ? 'not-allowed' : 'crosshair';
      this.statusMsg = next === 'erase'
        ? 'Eraser active — click any placed brick to remove it.'
        : `Place tool active (${this._getSpec(this.activeType).label}). Click baseplate to snap!`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    rotatePiece() {
      this.pieceRot = (this.pieceRot + 1) & 3;
      this.statusMsg = `Rotated piece to ${this.pieceRot * 90}° (${this._getSpec(this.activeType).label}).`;
      if (this.hoverCell) {
        const fp = this._footprint(this.activeType, this.pieceRot);
        const gx = Math.max(0, Math.min(this.cols - fp.w, this.hoverCell.gx));
        const gy = Math.max(0, Math.min(this.rows - fp.d, this.hoverCell.gy));
        const land = this._findLandingZ(gx, gy, fp.w, fp.d);
        this.hoverCell = { gx, gy, gz: land.gz, w: fp.w, d: fp.d, h: fp.h, valid: !land.blockedReason && land.gz + fp.h <= this.maxZ, reason: land.blockedReason };
      }
      this._renderGhost();
      this._syncVars();
      return true;
    }

    orbitCamera(delta) {
      this.camRot = (this.camRot + (delta >= 0 ? 1 : 3)) & 3;
      this.hoverCell = null;
      this.statusMsg = `Isometric camera orbited to ${this.camRot * 90}°.`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    loadPreset(presetId, silent) {
      const p = this.presets.find(item => item.id === String(presetId || ''));
      if (!p) return false;
      if (!silent && this.bricks.length > 0) this._pushUndo();
      this.bricks = [];
      this._shearActive = false;
      this.activePresetId = p.id;
      for (let i = 0; i < p.bricks.length; i++) {
        const pb = p.bricks[i];
        const fp = this._footprint(pb.type, pb.rot || 0);
        this.bricks.push({
          uid: this._nextUid++,
          type: BRICK_SPECS[pb.type] ? pb.type : '2x4',
          color: BRICK_PALETTE[pb.color] ? pb.color : 'red',
          gx: Number(pb.gx) || 0,
          gy: Number(pb.gy) || 0,
          gz: Number(pb.gz) || 0,
          w: fp.w,
          d: fp.d,
          h: fp.h,
          rot: (Number(pb.rot) || 0) & 3
        });
      }
      this._analyzeStructure();
      this.statusMsg = `Loaded "${p.label}" (${this.bricks.length} bricks) — press ⚡ Shear Test to test bond strength!`;
      this._renderAll();
      this._syncVars();
      return true;
    }

    runShearTest() {
      this._analyzeStructure();
      if (this.bricks.length === 0) {
        this.statusMsg = 'Place at least 2 stacked layers (or load a Wall preset) to run a Shear Test!';
        this._syncVars();
        return { tested: false, passed: false };
      }
      this._shearActive = true;
      this._shearTimer = this._shearDuration;
      this._shearPassed = this.stats.bondScore >= 65;

      if (this._shearPassed) {
        this.statusMsg = `✓ SHEAR TEST PASSED (${this.stats.bondScore}%)! Interlocking clutch tubes distributed the 12 N lateral load.`;
      } else {
        this.statusMsg = `⚡ SHEAR FRACTURE (${this.stats.bondScore}%)! Unbroken vertical stack-bond seam split under 12 N load — stagger joints to reinforce!`;
      }
      this._buildShearOverlay();
      this._syncVars();
      return { tested: true, passed: this._shearPassed, bondScore: this.stats.bondScore, seamCount: this.stats.seamCount };
    }

    _buildShearOverlay() {
      if (!this._shearOverlayGroup || typeof document === 'undefined') return;
      while (this._shearOverlayGroup.firstChild) this._shearOverlayGroup.removeChild(this._shearOverlayGroup.firstChild);

      // Lateral force arrow pushing from upper-left onto the wall
      const arrowG = document.createElementNS(SVG_NS, 'g');
      const aPath = document.createElementNS(SVG_NS, 'path');
      aPath.setAttribute('d', `M ${this.originX - 150} ${this.originY - 78} L ${this.originX - 96} ${this.originY - 52}`);
      aPath.setAttribute('stroke', this._shearPassed ? '#38bdf8' : '#f97316');
      aPath.setAttribute('stroke-width', '4');
      aPath.setAttribute('stroke-linecap', 'round');
      arrowG.appendChild(aPath);

      const aHead = document.createElementNS(SVG_NS, 'polygon');
      aHead.setAttribute('points', `${this.originX - 90},${this.originY - 49} ${this.originX - 104},${this.originY - 62} ${this.originX - 107},${this.originY - 48}`);
      aHead.setAttribute('fill', this._shearPassed ? '#38bdf8' : '#f97316');
      arrowG.appendChild(aHead);

      const aTxt = document.createElementNS(SVG_NS, 'text');
      aTxt.setAttribute('x', String(this.originX - 154));
      aTxt.setAttribute('y', String(this.originY - 86));
      aTxt.setAttribute('fill', this._shearPassed ? '#38bdf8' : '#fb923c');
      aTxt.setAttribute('font-size', '9.5');
      aTxt.setAttribute('font-weight', '800');
      aTxt.setAttribute('font-family', 'ui-monospace, monospace');
      aTxt.textContent = 'F_shear = 12.0 N →';
      arrowG.appendChild(aTxt);
      this._shearOverlayGroup.appendChild(arrowG);

      // Result badge
      const badge = document.createElementNS(SVG_NS, 'g');
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(this.originX - 92));
      rect.setAttribute('y', String(this.originY - 150));
      rect.setAttribute('width', '184');
      rect.setAttribute('height', '22');
      rect.setAttribute('rx', '5');
      rect.setAttribute('fill', this._shearPassed ? '#052e16' : '#450a0a');
      rect.setAttribute('stroke', this._shearPassed ? '#34d399' : '#ef4444');
      rect.setAttribute('stroke-width', '1.4');
      badge.appendChild(rect);

      const bTxt = document.createElementNS(SVG_NS, 'text');
      bTxt.setAttribute('x', String(this.originX));
      bTxt.setAttribute('y', String(this.originY - 135.5));
      bTxt.setAttribute('fill', this._shearPassed ? '#34d399' : '#fca5a5');
      bTxt.setAttribute('font-size', '9.5');
      bTxt.setAttribute('font-weight', '800');
      bTxt.setAttribute('text-anchor', 'middle');
      bTxt.setAttribute('font-family', 'ui-monospace, monospace');
      bTxt.textContent = this._shearPassed
        ? `✓ INTERLOCK HELD (${this.stats.bondScore}%)`
        : `⚡ STACK-SEAM SHEARED (${this.stats.bondScore}%)`;
      badge.appendChild(bTxt);
      this._shearOverlayGroup.appendChild(badge);
      this._shearOverlayGroup.setAttribute('opacity', '1');
    }

    step(dt) {
      // Passively mirror brickType / brickColor changes made via CAD panel or sidebar inputs
      if (this.engine && this.engine.vars) {
        const vt = this.engine.vars.brickType;
        if (vt && BRICK_SPECS[vt] && vt !== this.activeType) {
          this.activeType = vt;
          this._renderGhost();
        }
        const vc = this.engine.vars.brickColor;
        if (vc && BRICK_PALETTE[vc] && vc !== this.activeColor) {
          this.activeColor = vc;
          this._renderGhost();
        }
      }

      // Snap-in drop animation (zero allocations)
      if (this._dropTimer > 0 && this._dropUid > 0) {
        this._dropTimer = Math.max(0, this._dropTimer - dt);
        const el = this._brickDomMap.get(this._dropUid);
        if (el) {
          const frac = this._dropTimer / 0.14;
          const dy = -16 * frac * frac;
          el.setAttribute('transform', dy < -0.1 ? `translate(0 ${dy.toFixed(1)})` : '');
        }
        if (this._dropTimer <= 0) this._dropUid = 0;
      }

      // Animated lateral shear stress test (zero allocations)
      if (this._shearActive) {
        this._shearTimer = Math.max(0, this._shearTimer - dt);
        const elapsed = this._shearDuration - this._shearTimer;
        const p = elapsed / this._shearDuration;
        // Envelope ramps up quickly, holds, then settles smoothly back
        const env = p < 0.2 ? (p / 0.2) : (p < 0.78 ? 1.0 : Math.max(0, (1 - p) / 0.22));
        const vibe = Math.sin(elapsed * 42) * 1.4 * env;

        for (let i = 0; i < this.bricks.length; i++) {
          const b = this.bricks[i];
          const el = this._brickDomMap.get(b.uid);
          if (!el) continue;
          const hFactor = b.gz / 9;
          if (this._shearPassed) {
            const dx = (2.4 * hFactor * env) + vibe * 0.45 * hFactor;
            el.setAttribute('transform', Math.abs(dx) > 0.05 ? `translate(${dx.toFixed(1)} 0)` : '');
          } else {
            // Split apart along detected vertical fault seam
            const side = this.stats.faultAxis === 'y'
              ? (b.gy >= this.stats.faultX ? 1 : -1)
              : (this.stats.faultX >= 0 ? (b.gx >= this.stats.faultX ? 1 : -1) : (b.gx >= 4 ? 1 : -1));
            const sep = side * (b.gz > 0 ? (11.5 * Math.min(1.5, 0.55 + hFactor)) : 2.5) * env;
            const dy = side > 0 && b.gz > 0 ? (4.5 * env) : 0;
            el.setAttribute('transform', `translate(${(sep + vibe).toFixed(1)} ${dy.toFixed(1)})`);
          }
        }

        if (this._shearOverlayGroup) {
          this._shearOverlayGroup.setAttribute('opacity', env.toFixed(2));
        }

        if (this._shearTimer <= 0) {
          this._shearActive = false;
          for (const el of this._brickDomMap.values()) el.removeAttribute('transform');
          if (this._shearOverlayGroup) this._shearOverlayGroup.setAttribute('opacity', '0');
        }
      }
    }

    _syncVars() {
      if (!this.engine) return;
      const p = this.prefix;
      const write = (k, v) => {
        if (typeof this.engine.setVar === 'function') this.engine.setVar(k, v);
        else if (this.engine.vars) this.engine.vars[k] = v;
      };
      const s = this.stats;
      write(`${p}BrickCount`, s.brickCount);
      write(`${p}TotalStuds`, s.totalStuds);
      write(`${p}TotalVolume`, s.totalVolumeMm3);
      write(`${p}TotalClutch`, s.totalClutchN);
      write(`${p}HeightPlates`, s.heightPlates);
      write(`${p}HeightMm`, s.heightMm);
      write(`${p}BondScore`, s.bondScore);
      write(`${p}BondLabel`, s.bondLabel);
      write(`${p}SeamCount`, s.seamCount);
      write(`${p}Tool`, this.tool);
      write(`${p}PieceRot`, this.pieceRot * 90);
      write(`${p}CamRot`, this.camRot * 90);
      write(`${p}Preset`, this.activePresetId);
      write(`${p}Status`, this.statusMsg);
    }

    reset() {
      this._shearActive = false;
      this.camRot = 0;
      this.pieceRot = 0;
      this.tool = 'place';
      this.undoStack = [];
      if (this.initialPreset && this.presets.some(p => p.id === this.initialPreset)) {
        this.loadPreset(this.initialPreset, true);
      } else {
        this.bricks = [];
        this._analyzeStructure();
        this._renderAll();
        this._syncVars();
      }
    }

    destroy() {
      if (this.targetGroup) {
        while (this.targetGroup.firstChild) this.targetGroup.removeChild(this.targetGroup.firstChild);
      }
      this._brickDomMap.clear();
      this._hitSurface = null;
      this._baseGroup = null;
      this._bricksGroup = null;
      this._ghostGroup = null;
      this._shearOverlayGroup = null;
    }
  }

  const BRICK_SKILL_AST = `(:skills
    (:skill :id "brick-builder"
      :board "brick_studio"
      :prefix "bb"
      :target "#brick-builder-root"
      (:controls (:arrow-step :off) (:space-play :off) (:num-jump :off))
      (:vars
        (:var :name "{{prefix}}BrickCount"   :val 0)
        (:var :name "{{prefix}}TotalStuds"   :val 0)
        (:var :name "{{prefix}}TotalVolume"  :val 0)
        (:var :name "{{prefix}}TotalClutch"  :val 0)
        (:var :name "{{prefix}}HeightPlates" :val 0)
        (:var :name "{{prefix}}HeightMm"     :val 0)
        (:var :name "{{prefix}}BondScore"    :val 100)
        (:var :name "{{prefix}}BondLabel"    :val "READY")
        (:var :name "{{prefix}}SeamCount"    :val 0)
        (:var :name "{{prefix}}Tool"         :val "place")
        (:var :name "{{prefix}}PieceRot"     :val 0)
        (:var :name "{{prefix}}CamRot"       :val 0)
        (:var :name "{{prefix}}Preset"       :val "")
        (:var :name "{{prefix}}Status"       :val "Click the 8×8 baseplate to snap bricks — press [R] to rotate!"))
      (:gestures
        (:hoverable :target "{{target}}"        :action "brick-hover"       :leave-action "brick-leave" :board "{{board}}")
        (:on-context :target "{{target}}"       :action "brick-context"     :board "{{board}}")
        (:clickable :target ".bb-hit-surface"   :action "brick-place"       :board "{{board}}")
        (:clickable :target ".bb-placed-brick"  :action "brick-place"       :board "{{board}}")
        (:clickable :target "#bb-btn-rotate"    :action "brick-rotate"      :board "{{board}}")
        (:clickable :target "#bb-btn-erase"     :action "brick-tool"        :board "{{board}}" :val "toggle")
        (:clickable :target "#bb-btn-undo"      :action "brick-undo"        :board "{{board}}")
        (:clickable :target "#bb-btn-clear"     :action "brick-clear"       :board "{{board}}")
        (:clickable :target "#bb-btn-shear"     :action "brick-shear-test"  :board "{{board}}")
        (:clickable :target "#bb-btn-cam-left"  :action "brick-camera"      :board "{{board}}" :delta -1)
        (:clickable :target "#bb-btn-cam-right" :action "brick-camera"      :board "{{board}}" :delta 1)
        (:clickable :target ".bb-preset-btn"    :action "brick-preset"      :board "{{board}}")
        (:key       :code "KeyR"                :action "brick-rotate"      :board "{{board}}")
        (:key       :code "KeyE"                :action "brick-tool"        :board "{{board}}" :val "toggle")
        (:key       :code "KeyQ"                :action "brick-camera"      :board "{{board}}" :delta -1)
        (:key       :code "KeyW"                :action "brick-camera"      :board "{{board}}" :delta 1)
        (:key       :code "KeyZ"                :action "brick-undo"        :board "{{board}}")
        (:key       :code "KeyT"                :action "brick-shear-test"  :board "{{board}}"))))`;

  function _getBb(vm, g, matchedEl) {
    const bbId = String(g.board || g.grid || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-bb-id')) || '').trim();
    return vm.engine && vm.engine.arcade && typeof vm.engine.arcade.getBrickBuilder === 'function'
      ? vm.engine.arcade.getBrickBuilder(bbId) : null;
  }

  const BRICK_GESTURE_ACTIONS = {
    'brick-hover': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb._handlePointerMove(vm._lastPointerEvent);
      return true;
    },
    'brick-leave': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb._handlePointerLeave();
      return true;
    },
    'brick-context': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const res = bb.handleContextMenu(vm._lastPointerEvent, matchedEl);
      if (res && res.removed) vm._playToneSpec('330,246.94');
      else if (res && res.rotated) vm._playToneSpec('523.25');
      return Boolean(res && res.acted);
    },
    'brick-place': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ev = vm._lastPointerEvent;
      const res = bb.placeAtPointer(vm._lastPointerSvgPt, Boolean(ev && ev.shiftKey), matchedEl);
      if (res && res.placed) vm._playToneSpec('587.33,880');
      else if (res && res.erased) vm._playToneSpec('330,246.94');
      else if (res && res.blocked) vm._playToneSpec('220,185');
      return Boolean(res && res.acted);
    },
    'brick-rotate': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.rotatePiece();
      vm._playToneSpec('523.25');
      return true;
    },
    'brick-tool': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.setTool(String(g.val || 'toggle'));
      vm._playToneSpec(bb.tool === 'erase' ? '311.13' : '493.88');
      return true;
    },
    'brick-camera': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      bb.orbitCamera(typeof g.delta === 'number' ? g.delta : 1);
      vm._playToneSpec('440');
      return true;
    },
    'brick-undo': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ok = bb.undo();
      if (ok) vm._playToneSpec('392,329.63');
      return ok;
    },
    'brick-clear': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const ok = bb.clear();
      if (ok) vm._playToneSpec('329.63,246.94');
      return ok;
    },
    'brick-preset': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const pid = String(g.val || (matchedEl && matchedEl.getAttribute && matchedEl.getAttribute('data-preset')) || '').trim();
      const ok = bb.loadPreset(pid);
      if (ok) vm._playToneSpec('440,554.37,659.25');
      return ok;
    },
    'brick-shear-test': function (g, scene, vm, matchedEl) {
      const bb = _getBb(vm, g, matchedEl);
      if (!bb) return false;
      const res = bb.runShearTest();
      if (res && res.tested) {
        vm._playToneSpec(res.passed ? '523.25,659.25,783.99,1046.50' : '220,185,146.83');
      } else {
        vm._playToneSpec('261.63');
      }
      return Boolean(res && res.tested);
    },
  };

  const pluginSpec = {
    kind: 'brickBuilders',
    Ctor: ASTBrickBuilder,
    skillsAst: BRICK_SKILL_AST,
    actions: BRICK_GESTURE_ACTIONS,
  };

  if (_RT && typeof _RT.registerPlugin === 'function') {
    _RT.registerPlugin('brickBuilders', pluginSpec);
  } else {
    global.__AST_ARCADE_PENDING_PLUGINS__ = global.__AST_ARCADE_PENDING_PLUGINS__ || [];
    global.__AST_ARCADE_PENDING_PLUGINS__.push(pluginSpec);
  }

  global.ASTBrickBuilder = ASTBrickBuilder;
  if (typeof window !== 'undefined') {
    window.ASTBrickBuilder = ASTBrickBuilder;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTBrickBuilder, BRICK_SPECS, BRICK_SKILL_AST, BRICK_GESTURE_ACTIONS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
