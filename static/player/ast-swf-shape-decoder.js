/**
 * static/player/ast-swf-shape-decoder.js
 *
 * St Joseph's AST Vector Media Player — Lazy On-Demand SWF DefineShape1-4 Decoder
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Loaded strictly on demand inside ASTLazyLoader.ensureAvm1Vm() / ensureAvm2Vm()
 * (0 bytes added to initial SPA boot). Decodes raw SWF DefineShape1-4 tag bytes
 * stored in program.rsh[charId] on first render, returning compact SVG path
 * primitives plus any newly discovered linear/radial gradients or bitmap fills
 * to append into <defs>.
 */
(function (global) {
  'use strict';

  const SWF_SHARED = global.__AST_SWF_SHARED__ || (typeof window !== 'undefined' ? window.__AST_SWF_SHARED__ : null) || {};

  function decodeBase64(b64) {
    if (SWF_SHARED && typeof SWF_SHARED.decodeBase64ToBytes === 'function') {
      return SWF_SHARED.decodeBase64ToBytes(b64);
    }
    if (!b64 || typeof b64 !== 'string') return new Uint8Array(0);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      const buf = Buffer.from(b64, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(0);
  }

  class ShapeBitReader {
    constructor(buffer) {
      this.buffer = buffer;
      this.length = buffer.length;
      this.bytePos = 0;
      this.bitPos = 0;
    }

    syncBits() {
      if (this.bitPos > 0) {
        this.bytePos++;
        this.bitPos = 0;
      }
    }

    readUI8() {
      this.syncBits();
      if (this.bytePos >= this.length) return 0;
      return this.buffer[this.bytePos++];
    }

    readUI16() {
      this.syncBits();
      if (this.bytePos + 1 >= this.length) return 0;
      const v = this.buffer[this.bytePos] | (this.buffer[this.bytePos + 1] << 8);
      this.bytePos += 2;
      return v;
    }

    readSI16() {
      const v = this.readUI16();
      return (v & 0x8000) ? v - 0x10000 : v;
    }

    readUBits(nbits) {
      if (nbits === 0) return 0;
      let res = 0;
      for (let i = 0; i < nbits; i++) {
        if (this.bytePos >= this.length) return res;
        const bit = (this.buffer[this.bytePos] >> (7 - this.bitPos)) & 1;
        res = res * 2 + bit;
        this.bitPos++;
        if (this.bitPos === 8) {
          this.bitPos = 0;
          this.bytePos++;
        }
      }
      return res;
    }

    readSBits(nbits) {
      if (nbits === 0) return 0;
      const val = this.readUBits(nbits);
      const signBit = Math.pow(2, nbits - 1);
      return val >= signBit ? val - Math.pow(2, nbits) : val;
    }

    readRect() {
      this.syncBits();
      const nbits = this.readUBits(5);
      const xMin = this.readSBits(nbits) / 20;
      const xMax = this.readSBits(nbits) / 20;
      const yMin = this.readSBits(nbits) / 20;
      const yMax = this.readSBits(nbits) / 20;
      this.syncBits();
      return {
        xMin,
        xMax,
        yMin,
        yMax,
        width: Math.abs(xMax - xMin),
        height: Math.abs(yMax - yMin),
      };
    }

    readMatrix() {
      this.syncBits();
      let scaleX = 1;
      let scaleY = 1;
      if (this.readUBits(1) === 1) {
        const nScaleBits = this.readUBits(5);
        scaleX = this.readSBits(nScaleBits) / 65536;
        scaleY = this.readSBits(nScaleBits) / 65536;
      }
      let rotateSkew0 = 0;
      let rotateSkew1 = 0;
      if (this.readUBits(1) === 1) {
        const nRotateBits = this.readUBits(5);
        rotateSkew0 = this.readSBits(nRotateBits) / 65536;
        rotateSkew1 = this.readSBits(nRotateBits) / 65536;
      }
      const nTransBits = this.readUBits(5);
      const transX = this.readSBits(nTransBits) / 20;
      const transY = this.readSBits(nTransBits) / 20;
      this.syncBits();
      return { scaleX, scaleY, rotateSkew0, rotateSkew1, transX, transY };
    }

    readRGBA(withAlpha) {
      this.syncBits();
      const r = this.readUI8();
      const g = this.readUI8();
      const b = this.readUI8();
      const a = withAlpha ? (this.readUI8() / 255) : 1;
      return a < 1
        ? `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`
        : `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    }
  }

  function fmtTwipsPx(twips) {
    const px = Math.round((twips / 20) * 100) / 100;
    const clean = Math.abs(px) < 1e-6 ? 0 : px;
    return Number.isInteger(clean * 10) ? clean.toFixed(1) : clean.toFixed(2);
  }

  function formatEdgeCommand(edge) {
    if (edge.isCurve) {
      return `Q ${fmtTwipsPx(edge.cx)} ${fmtTwipsPx(edge.cy)} ${fmtTwipsPx(edge.x1)} ${fmtTwipsPx(edge.y1)}`;
    }
    return `L ${fmtTwipsPx(edge.x1)} ${fmtTwipsPx(edge.y1)}`;
  }

  function chainFillEdges(rawEdges) {
    const edges = [];
    for (let i = 0; i < rawEdges.length; i++) {
      const e = rawEdges[i];
      if (e.isCurve || e.x0 !== e.x1 || e.y0 !== e.y1) edges.push(e);
    }
    if (edges.length === 0) return '';

    const startBuckets = new Map();
    const bucketCursor = new Map();
    for (let i = 0; i < edges.length; i++) {
      const key = `${edges[i].x0},${edges[i].y0}`;
      let list = startBuckets.get(key);
      if (!list) {
        list = [];
        startBuckets.set(key, list);
      }
      list.push(i);
    }

    const used = new Uint8Array(edges.length);
    const popNextEdge = (x, y) => {
      const key = `${x},${y}`;
      const list = startBuckets.get(key);
      if (!list) return -1;
      let cursor = bucketCursor.get(key) || 0;
      while (cursor < list.length && used[list[cursor]]) cursor++;
      if (cursor >= list.length) {
        bucketCursor.set(key, cursor);
        return -1;
      }
      const idx = list[cursor];
      bucketCursor.set(key, cursor + 1);
      used[idx] = 1;
      return idx;
    };

    const subPaths = [];
    for (let i = 0; i < edges.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const first = edges[i];
      const startX = first.x0;
      const startY = first.y0;
      let curX = first.x1;
      let curY = first.y1;

      const cmds = [`M ${fmtTwipsPx(startX)} ${fmtTwipsPx(startY)}`, formatEdgeCommand(first)];
      while (curX !== startX || curY !== startY) {
        const nextIdx = popNextEdge(curX, curY);
        if (nextIdx === -1) break;
        const nextEdge = edges[nextIdx];
        cmds.push(formatEdgeCommand(nextEdge));
        curX = nextEdge.x1;
        curY = nextEdge.y1;
      }
      cmds.push('Z');
      subPaths.push(cmds.join(' '));
    }
    return subPaths.join(' ');
  }

  function chainStrokeEdges(rawEdges) {
    const edges = [];
    for (let i = 0; i < rawEdges.length; i++) {
      const e = rawEdges[i];
      if (e.isCurve || e.x0 !== e.x1 || e.y0 !== e.y1) edges.push(e);
    }
    if (edges.length === 0) return '';

    const startBuckets = new Map();
    const bucketCursor = new Map();
    const inDegree = new Map();

    for (let i = 0; i < edges.length; i++) {
      const startKey = `${edges[i].x0},${edges[i].y0}`;
      const endKey = `${edges[i].x1},${edges[i].y1}`;
      let list = startBuckets.get(startKey);
      if (!list) {
        list = [];
        startBuckets.set(startKey, list);
      }
      list.push(i);
      inDegree.set(endKey, (inDegree.get(endKey) || 0) + 1);
    }

    const used = new Uint8Array(edges.length);
    const popNextEdge = (x, y) => {
      const key = `${x},${y}`;
      const list = startBuckets.get(key);
      if (!list) return -1;
      let cursor = bucketCursor.get(key) || 0;
      while (cursor < list.length && used[list[cursor]]) cursor++;
      if (cursor >= list.length) {
        bucketCursor.set(key, cursor);
        return -1;
      }
      const idx = list[cursor];
      bucketCursor.set(key, cursor + 1);
      used[idx] = 1;
      return idx;
    };

    const subPaths = [];
    const traceFrom = (startIdx) => {
      if (used[startIdx]) return;
      used[startIdx] = 1;
      const first = edges[startIdx];
      const startX = first.x0;
      const startY = first.y0;
      let curX = first.x1;
      let curY = first.y1;

      const cmds = [`M ${fmtTwipsPx(startX)} ${fmtTwipsPx(startY)}`, formatEdgeCommand(first)];
      while (curX !== startX || curY !== startY) {
        const nextIdx = popNextEdge(curX, curY);
        if (nextIdx === -1) break;
        const nextEdge = edges[nextIdx];
        cmds.push(formatEdgeCommand(nextEdge));
        curX = nextEdge.x1;
        curY = nextEdge.y1;
      }
      if (curX === startX && curY === startY) cmds.push('Z');
      subPaths.push(cmds.join(' '));
    };

    for (let i = 0; i < edges.length; i++) {
      const startKey = `${edges[i].x0},${edges[i].y0}`;
      if ((inDegree.get(startKey) || 0) === 0) traceFrom(i);
    }
    for (let i = 0; i < edges.length; i++) traceFrom(i);
    return subPaths.join(' ');
  }

  function readFillStyle(reader, tagVersion, defsState, newGradients, newPatterns) {
    const fillType = reader.readUI8();
    const hasAlpha = tagVersion >= 3;
    if (fillType === 0x00) {
      return reader.readRGBA(hasAlpha);
    }
    if (fillType === 0x10 || fillType === 0x12 || fillType === 0x13) {
      const mat = reader.readMatrix();
      const numGradients = reader.readUI8() & 0x0F;
      let firstColor = '#38bdf8';
      const stops = [];
      for (let g = 0; g < numGradients; g++) {
        const ratio = reader.readUI8();
        const col = reader.readRGBA(hasAlpha);
        if (g === 0) firstColor = col;
        stops.push([Number((ratio / 255).toFixed(3)), col]);
      }
      let focalPoint;
      if (fillType === 0x13) {
        focalPoint = Number((reader.readSI16() / 256).toFixed(3));
      }
      if (defsState && stops.length >= 2) {
        const gid = `swf-lg-${defsState.gradSeq++}`;
        const gDef = {
          id: gid,
          t: fillType === 0x10 ? 'l' : 'r',
          m: [
            Number(mat.scaleX.toFixed(4)),
            Number(mat.rotateSkew0.toFixed(4)),
            Number(mat.rotateSkew1.toFixed(4)),
            Number(mat.scaleY.toFixed(4)),
            Number(mat.transX.toFixed(2)),
            Number(mat.transY.toFixed(2)),
          ],
          st: stops,
        };
        if (focalPoint !== undefined && Math.abs(focalPoint) > 0.001) gDef.fp = focalPoint;
        newGradients.push(gDef);
        return `url(#${gid})`;
      }
      return firstColor;
    }
    const bitmapId = reader.readUI16();
    const mat = reader.readMatrix();
    if (defsState && bitmapId !== 0xFFFF && bitmapId > 0) {
      const pid = `swf-lp-${defsState.patSeq++}`;
      newPatterns.push({
        id: pid,
        b: bitmapId,
        m: [
          Number((mat.scaleX / 20).toFixed(4)),
          Number((mat.rotateSkew0 / 20).toFixed(4)),
          Number((mat.rotateSkew1 / 20).toFixed(4)),
          Number((mat.scaleY / 20).toFixed(4)),
          Number(mat.transX.toFixed(2)),
          Number(mat.transY.toFixed(2)),
        ],
      });
      return `url(#${pid})`;
    }
    return '#6366f1';
  }

  function readFillStyleArray(reader, tagVersion, defsState, newGradients, newPatterns) {
    reader.syncBits();
    let fillCount = reader.readUI8();
    if (fillCount === 0xFF && tagVersion >= 2) {
      fillCount = reader.readUI16();
    }
    const fillStyles = ['none'];
    for (let f = 0; f < fillCount && reader.bytePos < reader.length; f++) {
      fillStyles.push(readFillStyle(reader, tagVersion, defsState, newGradients, newPatterns));
    }
    return fillStyles;
  }

  function readLineStyleArray(reader, tagVersion) {
    reader.syncBits();
    let lineCount = reader.readUI8();
    if (lineCount === 0xFF && tagVersion >= 2) {
      lineCount = reader.readUI16();
    }
    const lineStyles = [{ width: 0, color: 'none' }];
    for (let l = 0; l < lineCount && reader.bytePos < reader.length; l++) {
      const rawWidth = reader.readUI16() / 20;
      const width = rawWidth > 0 ? Number(Math.max(0.5, rawWidth).toFixed(2)) : 1;
      if (tagVersion === 4) {
        reader.readUBits(2); // startCapStyle
        const joinStyle = reader.readUBits(2);
        const hasFillFlag = reader.readUBits(1);
        reader.readUBits(1); // NoHScaleFlag
        reader.readUBits(1); // NoVScaleFlag
        reader.readUBits(1); // PixelHintingFlag
        reader.readUBits(5); // Reserved
        reader.readUBits(1); // NoClose
        reader.readUBits(2); // EndCapStyle
        if (joinStyle === 2) {
          reader.readUI16(); // MiterLimitFactor
        }
        const color = hasFillFlag === 1
          ? readFillStyle(reader, tagVersion, null, [], [])
          : reader.readRGBA(true);
        lineStyles.push({ width, color });
      } else {
        const color = reader.readRGBA(tagVersion >= 3);
        lineStyles.push({ width, color });
      }
    }
    return lineStyles;
  }

  /**
   * Decodes a lazy DefineShape1-4 payload ({ v, bb, b64 }) into SVG path primitives
   * plus any newly created gradients/patterns to register in <defs>.
   */
  function decodeRawShape(charId, rawEntry, defsState) {
    if (!rawEntry || !rawEntry.b64) {
      return { p: [], bb: (rawEntry && rawEntry.bb) || [0, 0, 0, 0], newGradients: [], newPatterns: [] };
    }
    const state = defsState || { gradSeq: 0, patSeq: 0 };
    const newGradients = [];
    const newPatterns = [];
    const primitives = [];
    const tagVersion = rawEntry.v || 1;
    let bb = Array.isArray(rawEntry.bb) && rawEntry.bb.length === 4 ? rawEntry.bb : [0, 0, 0, 0];

    try {
      const bytes = decodeBase64(rawEntry.b64);
      const reader = new ShapeBitReader(bytes);
      const shapeBounds = reader.readRect();
      if (!Array.isArray(rawEntry.bb) || rawEntry.bb.length !== 4) {
        bb = [
          Number(shapeBounds.xMin.toFixed(4)),
          Number(shapeBounds.yMin.toFixed(4)),
          Number(shapeBounds.width.toFixed(4)),
          Number(shapeBounds.height.toFixed(4)),
        ];
      }
      if (tagVersion === 4) {
        reader.readRect(); // EdgeBounds
        reader.readUI8();  // Flags
      }
      reader.syncBits();

      let curFillStyles = readFillStyleArray(reader, tagVersion, state, newGradients, newPatterns);
      let curLineStyles = readLineStyleArray(reader, tagVersion);
      reader.syncBits();

      let curNumFillBits = reader.readUBits(4);
      let curNumLineBits = reader.readUBits(4);
      let curXTwips = 0;
      let curYTwips = 0;
      let curFill0 = 0;
      let curFill1 = 0;
      let curLine = 0;

      const fillBuckets = new Map();
      const lineBuckets = new Map();

      const flushStyleBuckets = () => {
        const fillKeys = Array.from(fillBuckets.keys()).sort((a, b) => a - b);
        for (let fi = 0; fi < fillKeys.length; fi++) {
          const fillIdx = fillKeys[fi];
          const edges = fillBuckets.get(fillIdx);
          if (!edges || edges.length === 0) continue;
          const fillColor = curFillStyles[fillIdx];
          if (!fillColor || fillColor === 'none') continue;
          const d = chainFillEdges(edges);
          if (d) primitives.push([d, fillColor, 'none', 0]);
        }

        const lineKeys = Array.from(lineBuckets.keys()).sort((a, b) => a - b);
        for (let li = 0; li < lineKeys.length; li++) {
          const lineIdx = lineKeys[li];
          const edges = lineBuckets.get(lineIdx);
          if (!edges || edges.length === 0) continue;
          const lineStyle = curLineStyles[lineIdx];
          if (!lineStyle || lineStyle.color === 'none') continue;
          const d = chainStrokeEdges(edges);
          if (d) primitives.push([d, 'none', lineStyle.color, lineStyle.width]);
        }

        fillBuckets.clear();
        lineBuckets.clear();
      };

      while (reader.bytePos < reader.length) {
        const typeFlag = reader.readUBits(1);
        if (typeFlag === 0) {
          const flags = reader.readUBits(5);
          if (flags === 0) break;

          if (flags & 0x01) {
            const moveBits = reader.readUBits(5);
            curXTwips = reader.readSBits(moveBits);
            curYTwips = reader.readSBits(moveBits);
          }
          if (flags & 0x02) curFill0 = reader.readUBits(curNumFillBits);
          if (flags & 0x04) curFill1 = reader.readUBits(curNumFillBits);
          if (flags & 0x08) curLine = reader.readUBits(curNumLineBits);
          if (flags & 0x10) {
            flushStyleBuckets();
            reader.syncBits();
            curFillStyles = readFillStyleArray(reader, tagVersion, state, newGradients, newPatterns);
            curLineStyles = readLineStyleArray(reader, tagVersion);
            reader.syncBits();
            curNumFillBits = reader.readUBits(4);
            curNumLineBits = reader.readUBits(4);
            curFill0 = 0;
            curFill1 = 0;
            curLine = 0;
          }
        } else {
          const straightFlag = reader.readUBits(1);
          const nbits = reader.readUBits(4) + 2;
          const x0 = curXTwips;
          const y0 = curYTwips;

          if (straightFlag === 1) {
            const generalLine = reader.readUBits(1);
            let dx = 0;
            let dy = 0;
            if (generalLine === 1) {
              dx = reader.readSBits(nbits);
              dy = reader.readSBits(nbits);
            } else {
              const vertFlag = reader.readUBits(1);
              if (vertFlag === 1) dy = reader.readSBits(nbits);
              else dx = reader.readSBits(nbits);
            }
            curXTwips += dx;
            curYTwips += dy;

            if (curFill1 > 0) {
              let b = fillBuckets.get(curFill1);
              if (!b) { b = []; fillBuckets.set(curFill1, b); }
              b.push({ x0, y0, x1: curXTwips, y1: curYTwips, isCurve: false });
            }
            if (curFill0 > 0) {
              let b = fillBuckets.get(curFill0);
              if (!b) { b = []; fillBuckets.set(curFill0, b); }
              b.push({ x0: curXTwips, y0: curYTwips, x1: x0, y1: y0, isCurve: false });
            }
            if (curLine > 0) {
              let b = lineBuckets.get(curLine);
              if (!b) { b = []; lineBuckets.set(curLine, b); }
              b.push({ x0, y0, x1: curXTwips, y1: curYTwips, isCurve: false });
            }
          } else {
            const cx = curXTwips + reader.readSBits(nbits);
            const cy = curYTwips + reader.readSBits(nbits);
            const ax = cx + reader.readSBits(nbits);
            const ay = cy + reader.readSBits(nbits);
            curXTwips = ax;
            curYTwips = ay;

            if (curFill1 > 0) {
              let b = fillBuckets.get(curFill1);
              if (!b) { b = []; fillBuckets.set(curFill1, b); }
              b.push({ x0, y0, x1: ax, y1: ay, cx, cy, isCurve: true });
            }
            if (curFill0 > 0) {
              let b = fillBuckets.get(curFill0);
              if (!b) { b = []; fillBuckets.set(curFill0, b); }
              b.push({ x0: ax, y0: ay, x1: x0, y1: y0, cx, cy, isCurve: true });
            }
            if (curLine > 0) {
              let b = lineBuckets.get(curLine);
              if (!b) { b = []; lineBuckets.set(curLine, b); }
              b.push({ x0, y0, x1: ax, y1: ay, cx, cy, isCurve: true });
            }
          }
        }
      }

      flushStyleBuckets();
    } catch (_) {}

    return { p: primitives, bb, newGradients, newPatterns };
  }

  const api = {
    decodeRawShape,
  };

  global.__AST_SWF_SHAPE_DECODER__ = api;
  if (typeof window !== 'undefined') {
    window.__AST_SWF_SHAPE_DECODER__ = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
