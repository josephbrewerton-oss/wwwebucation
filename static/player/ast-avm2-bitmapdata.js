/**
 * static/player/ast-avm2-bitmapdata.js
 *
 * Pure-JS Software Pixel, Filter, & Vector Rasterizer + AS3BitmapData
 * (Zero <canvas>, zero WebGL, zero external dependencies).
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm() right after ast-avm2-display.js.
 */
(function (global) {
  "use strict";

  const NS = global.__AST_AVM2__ || {};
  const {
    encodeRgbaToPngDataUrl,
    clampNum,
    AS3Point,
    AS3Rectangle,
    AS3ColorTransform,
    AS3Matrix,
    AS3ByteArray,
    AS3Vector,
    AS3DisplayObject,
    AS3Bitmap,
  } = NS;

  // ---------------------------------------------------------------------------
  // Pure-JS Software Pixel, Filter, & Vector Rasterizer Helpers for AS3BitmapData
  // (Zero <canvas>, zero WebGL, zero external dependencies)
  // ---------------------------------------------------------------------------
  function _bmdClampByte(v) {
    return v <= 0 ? 0 : (v >= 255 ? 255 : (v | 0));
  }

  function _bmdChannelShift(ch) {
    const c = Number(ch) | 0;
    if (c === 1) return 16; // RED
    if (c === 2) return 8;  // GREEN
    if (c === 4) return 0;  // BLUE
    if (c === 8) return 24; // ALPHA
    return -1;
  }

  function _bmdClipRect(rect, w, h) {
    if (!rect) return { x0: 0, y0: 0, x1: w, y1: h };
    const rx = Math.floor(Number(rect.x) || 0);
    const ry = Math.floor(Number(rect.y) || 0);
    const rw = Math.floor(Number(rect.width) || 0);
    const rh = Math.floor(Number(rect.height) || 0);
    return {
      x0: Math.max(0, rx),
      y0: Math.max(0, ry),
      x1: Math.min(w, rx + rw),
      y1: Math.min(h, ry + rh),
    };
  }

  function _bmdApplyColorTransform(argb, ct) {
    if (!ct) return argb >>> 0;
    const a = (argb >>> 24) & 0xff;
    const r = (argb >>> 16) & 0xff;
    const g = (argb >>> 8) & 0xff;
    const b = argb & 0xff;
    const na = _bmdClampByte(Math.floor(a * (ct.alphaMultiplier ?? 1) + (ct.alphaOffset || 0)));
    const nr = _bmdClampByte(Math.floor(r * (ct.redMultiplier ?? 1) + (ct.redOffset || 0)));
    const ng = _bmdClampByte(Math.floor(g * (ct.greenMultiplier ?? 1) + (ct.greenOffset || 0)));
    const nb = _bmdClampByte(Math.floor(b * (ct.blueMultiplier ?? 1) + (ct.blueOffset || 0)));
    return ((na << 24) | (nr << 16) | (ng << 8) | nb) >>> 0;
  }

  function _bmdBlendPixel(dstArgb, srcArgb, mode, dstTransparent) {
    const sa = (srcArgb >>> 24) & 0xff;
    const m = mode ? String(mode).toLowerCase() : 'normal';
    if (m === 'erase') {
      const da = (dstArgb >>> 24) & 0xff;
      const outA = dstTransparent ? Math.max(0, da - ((da * sa + 127) / 255 | 0)) : 255;
      return ((outA << 24) | (dstArgb & 0x00ffffff)) >>> 0;
    }
    if (m === 'alpha') {
      const da = (dstArgb >>> 24) & 0xff;
      const outA = dstTransparent ? ((da * sa + 127) / 255 | 0) : 255;
      return ((outA << 24) | (dstArgb & 0x00ffffff)) >>> 0;
    }
    if (sa === 0) return dstArgb >>> 0;

    const sr = (srcArgb >>> 16) & 0xff;
    const sg = (srcArgb >>> 8) & 0xff;
    const sb = srcArgb & 0xff;
    const da = (dstArgb >>> 24) & 0xff;
    const dr = (dstArgb >>> 16) & 0xff;
    const dg = (dstArgb >>> 8) & 0xff;
    const db = dstArgb & 0xff;

    let br = sr, bg = sg, bb = sb;
    if (m === 'add') {
      br = dr + sr > 255 ? 255 : dr + sr;
      bg = dg + sg > 255 ? 255 : dg + sg;
      bb = db + sb > 255 ? 255 : db + sb;
    } else if (m === 'subtract') {
      br = dr - sr < 0 ? 0 : dr - sr;
      bg = dg - sg < 0 ? 0 : dg - sg;
      bb = db - sb < 0 ? 0 : db - sb;
    } else if (m === 'multiply') {
      br = (dr * sr + 127) / 255 | 0;
      bg = (dg * sg + 127) / 255 | 0;
      bb = (db * sb + 127) / 255 | 0;
    } else if (m === 'screen') {
      br = 255 - (((255 - dr) * (255 - sr) + 127) / 255 | 0);
      bg = 255 - (((255 - dg) * (255 - sg) + 127) / 255 | 0);
      bb = 255 - (((255 - db) * (255 - sb) + 127) / 255 | 0);
    } else if (m === 'darken') {
      br = dr < sr ? dr : sr;
      bg = dg < sg ? dg : sg;
      bb = db < sb ? db : sb;
    } else if (m === 'lighten') {
      br = dr > sr ? dr : sr;
      bg = dg > sg ? dg : sg;
      bb = db > sb ? db : sb;
    } else if (m === 'difference') {
      br = dr > sr ? dr - sr : sr - dr;
      bg = dg > sg ? dg - sg : sg - dg;
      bb = db > sb ? db - sb : sb - db;
    } else if (m === 'invert') {
      br = 255 - dr;
      bg = 255 - dg;
      bb = 255 - db;
    } else if (m === 'overlay') {
      br = dr < 128 ? ((2 * dr * sr + 127) / 255 | 0) : (255 - ((2 * (255 - dr) * (255 - sr) + 127) / 255 | 0));
      bg = dg < 128 ? ((2 * dg * sg + 127) / 255 | 0) : (255 - ((2 * (255 - dg) * (255 - sg) + 127) / 255 | 0));
      bb = db < 128 ? ((2 * db * sb + 127) / 255 | 0) : (255 - ((2 * (255 - db) * (255 - sb) + 127) / 255 | 0));
    } else if (m === 'hardlight') {
      br = sr < 128 ? ((2 * dr * sr + 127) / 255 | 0) : (255 - ((2 * (255 - dr) * (255 - sr) + 127) / 255 | 0));
      bg = sg < 128 ? ((2 * dg * sg + 127) / 255 | 0) : (255 - ((2 * (255 - dg) * (255 - sg) + 127) / 255 | 0));
      bb = sb < 128 ? ((2 * db * sb + 127) / 255 | 0) : (255 - ((2 * (255 - db) * (255 - sb) + 127) / 255 | 0));
    }

    if (sa === 255) {
      const outA = dstTransparent ? 255 : 255;
      return ((outA << 24) | (br << 16) | (bg << 8) | bb) >>> 0;
    }

    const inv = 255 - sa;
    const outA = Math.min(255, sa + ((da * inv + 127) / 255 | 0));
    if (outA === 0) return 0;
    const outR = _bmdClampByte((br * sa + dr * inv + 127) / 255);
    const outG = _bmdClampByte((bg * sa + dg * inv + 127) / 255);
    const outB = _bmdClampByte((bb * sa + db * inv + 127) / 255);
    return (((dstTransparent ? outA : 255) << 24) | (outR << 16) | (outG << 8) | outB) >>> 0;
  }

  function _bmdMulberry32(seed) {
    let a = (Number(seed) | 0) >>> 0;
    if (a === 0) a = 0x6d2b79f5;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function _bmdHash2D(ix, iy, seed) {
    let h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function _bmdFade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function _bmdSampleValueNoise(x, y, seed, periodX, periodY) {
    let x0 = Math.floor(x);
    let y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    let x1 = x0 + 1;
    let y1 = y0 + 1;
    if (periodX > 0) {
      x0 = ((x0 % periodX) + periodX) % periodX;
      x1 = ((x1 % periodX) + periodX) % periodX;
    }
    if (periodY > 0) {
      y0 = ((y0 % periodY) + periodY) % periodY;
      y1 = ((y1 % periodY) + periodY) % periodY;
    }
    const u = _bmdFade(fx);
    const v = _bmdFade(fy);
    const n00 = _bmdHash2D(x0, y0, seed);
    const n10 = _bmdHash2D(x1, y0, seed);
    const n01 = _bmdHash2D(x0, y1, seed);
    const n11 = _bmdHash2D(x1, y1, seed);
    const nx0 = n00 + (n10 - n00) * u;
    const nx1 = n01 + (n11 - n01) * u;
    return nx0 + (nx1 - nx0) * v;
  }

  function _bmdBoxBlurArgb(src, w, h, blurX, blurY, passes) {
    const rx = Math.max(0, Math.min(64, Math.floor((Number(blurX) || 0) * 0.5)));
    const ry = Math.max(0, Math.min(64, Math.floor((Number(blurY) || 0) * 0.5)));
    const count = Math.max(1, Math.min(3, Math.floor(Number(passes) || 1)));
    const n = w * h;
    // Work in premultiplied float channels so transparent edges stay clean
    let curR = new Float32Array(n);
    let curG = new Float32Array(n);
    let curB = new Float32Array(n);
    let curA = new Float32Array(n);
    let tmpR = new Float32Array(n);
    let tmpG = new Float32Array(n);
    let tmpB = new Float32Array(n);
    let tmpA = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const c = src[i] >>> 0;
      const a = ((c >>> 24) & 0xff) / 255;
      curA[i] = a;
      curR[i] = ((c >>> 16) & 0xff) * a;
      curG[i] = ((c >>> 8) & 0xff) * a;
      curB[i] = (c & 0xff) * a;
    }

    for (let p = 0; p < count; p++) {
      if (rx > 0) {
        const win = rx * 2 + 1;
        for (let y = 0; y < h; y++) {
          const row = y * w;
          for (let x = 0; x < w; x++) {
            let sr = 0, sg = 0, sb = 0, sa = 0;
            for (let k = -rx; k <= rx; k++) {
              const sx = x + k < 0 ? 0 : (x + k >= w ? w - 1 : x + k);
              const idx = row + sx;
              sr += curR[idx]; sg += curG[idx]; sb += curB[idx]; sa += curA[idx];
            }
            const o = row + x;
            tmpR[o] = sr / win; tmpG[o] = sg / win; tmpB[o] = sb / win; tmpA[o] = sa / win;
          }
        }
        [curR, tmpR] = [tmpR, curR];
        [curG, tmpG] = [tmpG, curG];
        [curB, tmpB] = [tmpB, curB];
        [curA, tmpA] = [tmpA, curA];
      }
      if (ry > 0) {
        const win = ry * 2 + 1;
        for (let x = 0; x < w; x++) {
          for (let y = 0; y < h; y++) {
            let sr = 0, sg = 0, sb = 0, sa = 0;
            for (let k = -ry; k <= ry; k++) {
              const sy = y + k < 0 ? 0 : (y + k >= h ? h - 1 : y + k);
              const idx = sy * w + x;
              sr += curR[idx]; sg += curG[idx]; sb += curB[idx]; sa += curA[idx];
            }
            const o = y * w + x;
            tmpR[o] = sr / win; tmpG[o] = sg / win; tmpB[o] = sb / win; tmpA[o] = sa / win;
          }
        }
        [curR, tmpR] = [tmpR, curR];
        [curG, tmpG] = [tmpG, curG];
        [curB, tmpB] = [tmpB, curB];
        [curA, tmpA] = [tmpA, curA];
      }
    }

    const out = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const a = curA[i];
      const oa = _bmdClampByte(Math.round(a * 255));
      if (oa === 0) {
        out[i] = 0;
      } else {
        const invA = 1 / a;
        const or = _bmdClampByte(Math.round(curR[i] * invA));
        const og = _bmdClampByte(Math.round(curG[i] * invA));
        const ob = _bmdClampByte(Math.round(curB[i] * invA));
        out[i] = ((oa << 24) | (or << 16) | (og << 8) | ob) >>> 0;
      }
    }
    return out;
  }

  function _bmdBoxBlurAlpha(alphaBuf, w, h, blurX, blurY, passes) {
    const rx = Math.max(0, Math.min(64, Math.floor((Number(blurX) || 0) * 0.5)));
    const ry = Math.max(0, Math.min(64, Math.floor((Number(blurY) || 0) * 0.5)));
    const count = Math.max(1, Math.min(3, Math.floor(Number(passes) || 1)));
    const n = w * h;
    let cur = new Float32Array(alphaBuf);
    let tmp = new Float32Array(n);
    for (let p = 0; p < count; p++) {
      if (rx > 0) {
        const win = rx * 2 + 1;
        for (let y = 0; y < h; y++) {
          const row = y * w;
          for (let x = 0; x < w; x++) {
            let s = 0;
            for (let k = -rx; k <= rx; k++) {
              const sx = x + k;
              if (sx >= 0 && sx < w) s += cur[row + sx];
            }
            tmp[row + x] = s / win;
          }
        }
        [cur, tmp] = [tmp, cur];
      }
      if (ry > 0) {
        const win = ry * 2 + 1;
        for (let x = 0; x < w; x++) {
          for (let y = 0; y < h; y++) {
            let s = 0;
            for (let k = -ry; k <= ry; k++) {
              const sy = y + k;
              if (sy >= 0 && sy < h) s += cur[sy * w + x];
            }
            tmp[y * w + x] = s / win;
          }
        }
        [cur, tmp] = [tmp, cur];
      }
    }
    return cur;
  }

  function _bmdParseHexColor(hex, alpha) {
    if (!hex || typeof hex !== 'string') return 0;
    const clean = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    let rgb = 0;
    if (clean.length === 3) {
      rgb = (parseInt(clean[0] + clean[0], 16) << 16) |
        (parseInt(clean[1] + clean[1], 16) << 8) |
        parseInt(clean[2] + clean[2], 16);
    } else {
      rgb = parseInt(clean.slice(0, 6), 16) & 0x00ffffff;
    }
    const a = _bmdClampByte(Math.round(clampNum(alpha === undefined ? 1 : alpha, 0, 1) * 255));
    return ((a << 24) | rgb) >>> 0;
  }

  function _bmdParsePathPolys(d) {
    const polys = [];
    if (!d || typeof d !== 'string') return polys;
    const tokens = d.match(/[MLQCHVZmlqchvz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g);
    if (!tokens) return polys;
    let cur = null;
    let cx = 0, cy = 0;
    let sx = 0, sy = 0;
    let i = 0;
    let cmd = '';
    const nextNum = () => (i < tokens.length ? parseFloat(tokens[i++]) : 0);
    while (i < tokens.length) {
      const t = tokens[i];
      if (/^[MLQCHVZmlqchvz]$/.test(t)) {
        cmd = t;
        i++;
      }
      if (cmd === 'M' || cmd === 'm') {
        const nx = nextNum() + (cmd === 'm' ? cx : 0);
        const ny = nextNum() + (cmd === 'm' ? cy : 0);
        cur = [{ x: nx, y: ny }];
        polys.push(cur);
        cx = sx = nx;
        cy = sy = ny;
        cmd = cmd === 'M' ? 'L' : 'l';
      } else if (cmd === 'L' || cmd === 'l') {
        const nx = nextNum() + (cmd === 'l' ? cx : 0);
        const ny = nextNum() + (cmd === 'l' ? cy : 0);
        if (!cur) { cur = [{ x: cx, y: cy }]; polys.push(cur); }
        cur.push({ x: nx, y: ny });
        cx = nx; cy = ny;
      } else if (cmd === 'H' || cmd === 'h') {
        const nx = nextNum() + (cmd === 'h' ? cx : 0);
        if (!cur) { cur = [{ x: cx, y: cy }]; polys.push(cur); }
        cur.push({ x: nx, y: cy });
        cx = nx;
      } else if (cmd === 'V' || cmd === 'v') {
        const ny = nextNum() + (cmd === 'v' ? cy : 0);
        if (!cur) { cur = [{ x: cx, y: cy }]; polys.push(cur); }
        cur.push({ x: cx, y: ny });
        cy = ny;
      } else if (cmd === 'Q' || cmd === 'q') {
        const qx = nextNum() + (cmd === 'q' ? cx : 0);
        const qy = nextNum() + (cmd === 'q' ? cy : 0);
        const ax = nextNum() + (cmd === 'q' ? cx : 0);
        const ay = nextNum() + (cmd === 'q' ? cy : 0);
        if (!cur) { cur = [{ x: cx, y: cy }]; polys.push(cur); }
        const steps = 10;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps;
          const inv = 1 - u;
          cur.push({
            x: inv * inv * cx + 2 * inv * u * qx + u * u * ax,
            y: inv * inv * cy + 2 * inv * u * qy + u * u * ay,
          });
        }
        cx = ax; cy = ay;
      } else if (cmd === 'C' || cmd === 'c') {
        const x1 = nextNum() + (cmd === 'c' ? cx : 0);
        const y1 = nextNum() + (cmd === 'c' ? cy : 0);
        const x2 = nextNum() + (cmd === 'c' ? cx : 0);
        const y2 = nextNum() + (cmd === 'c' ? cy : 0);
        const ax = nextNum() + (cmd === 'c' ? cx : 0);
        const ay = nextNum() + (cmd === 'c' ? cy : 0);
        if (!cur) { cur = [{ x: cx, y: cy }]; polys.push(cur); }
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps;
          const inv = 1 - u;
          cur.push({
            x: inv * inv * inv * cx + 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u * ax,
            y: inv * inv * inv * cy + 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u * ay,
          });
        }
        cx = ax; cy = ay;
      } else if (cmd === 'Z' || cmd === 'z') {
        if (cur && cur.length > 0) {
          cur.push({ x: sx, y: sy });
          cx = sx; cy = sy;
        }
        cmd = '';
      } else {
        i++;
      }
    }
    return polys;
  }

  function _bmdTransformPoly(poly, m) {
    const out = new Array(poly.length);
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      out[i] = {
        x: m.a * p.x + m.c * p.y + m.tx,
        y: m.b * p.x + m.d * p.y + m.ty,
      };
    }
    return out;
  }

  function _bmdRasterizePolysFill(dstBmd, dst, polys, argb, ct, blendMode, clip) {
    const color = ct ? _bmdApplyColorTransform(argb, ct) : argb;
    if (((color >>> 24) & 0xff) === 0 && blendMode !== 'erase' && blendMode !== 'alpha') return;
    let minY = clip.y1, maxY = clip.y0;
    const edges = [];
    for (let p = 0; p < polys.length; p++) {
      const poly = polys[p];
      if (!poly || poly.length < 3) continue;
      const n = poly.length;
      for (let i = 0; i < n; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % n];
        if (a.y === b.y) continue;
        const yMin = a.y < b.y ? a.y : b.y;
        const yMax = a.y < b.y ? b.y : a.y;
        if (yMax < clip.y0 || yMin > clip.y1) continue;
        if (yMin < minY) minY = yMin;
        if (yMax > maxY) maxY = yMax;
        edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, yMin, yMax });
      }
    }
    if (edges.length === 0) return;
    const yStart = Math.max(clip.y0, Math.floor(minY));
    const yEnd = Math.min(clip.y1 - 1, Math.ceil(maxY));
    const xs = [];
    const w = dstBmd.width;
    const tr = dstBmd.transparent;
    for (let y = yStart; y <= yEnd; y++) {
      const sy = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (sy >= e.yMin && sy < e.yMax) {
          const t = (sy - e.y1) / (e.y2 - e.y1);
          xs.push(e.x1 + t * (e.x2 - e.x1));
        }
      }
      if (xs.length < 2) continue;
      xs.sort((a, b) => a - b);
      const row = y * w;
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.max(clip.x0, Math.ceil(xs[i] - 0.5));
        const x1 = Math.min(clip.x1 - 1, Math.floor(xs[i + 1] - 0.5));
        for (let x = x0; x <= x1; x++) {
          dst[row + x] = _bmdBlendPixel(dst[row + x], color, blendMode, tr);
        }
      }
    }
  }

  function _bmdRasterizePolysStroke(dstBmd, dst, polys, strokeWidth, argb, ct, blendMode, clip, closed) {
    const color = ct ? _bmdApplyColorTransform(argb, ct) : argb;
    if (((color >>> 24) & 0xff) === 0 && blendMode !== 'erase' && blendMode !== 'alpha') return;
    const halfW = Math.max(0.5, (Number(strokeWidth) || 1) * 0.5);
    const halfW2 = halfW * halfW;
    const w = dstBmd.width;
    const tr = dstBmd.transparent;
    for (let p = 0; p < polys.length; p++) {
      const poly = polys[p];
      if (!poly || poly.length < 2) continue;
      const segCount = closed ? poly.length : poly.length - 1;
      for (let i = 0; i < segCount; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        const x0 = Math.max(clip.x0, Math.floor(Math.min(a.x, b.x) - halfW - 1));
        const x1 = Math.min(clip.x1 - 1, Math.ceil(Math.max(a.x, b.x) + halfW + 1));
        const y0 = Math.max(clip.y0, Math.floor(Math.min(a.y, b.y) - halfW - 1));
        const y1 = Math.min(clip.y1 - 1, Math.ceil(Math.max(a.y, b.y) + halfW + 1));
        for (let y = y0; y <= y1; y++) {
          const py = y + 0.5;
          const row = y * w;
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5;
            let t = len2 > 1e-9 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
            if (t < 0) t = 0;
            else if (t > 1) t = 1;
            const ex = px - (a.x + t * dx);
            const ey = py - (a.y + t * dy);
            if (ex * ex + ey * ey <= halfW2) {
              dst[row + x] = _bmdBlendPixel(dst[row + x], color, blendMode, tr);
            }
          }
        }
      }
    }
  }

  function _bmdBuildEllipsePoly(cx, cy, rx, ry, segs) {
    const pts = new Array(segs);
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      pts[i] = { x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry };
    }
    return pts;
  }

  function _bmdBuildRoundedRectPoly(x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    if (rad <= 0.25) {
      return [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ];
    }
    const pts = [];
    const corners = [
      { cx: x + w - rad, cy: y + rad, start: -Math.PI / 2, end: 0 },
      { cx: x + w - rad, cy: y + h - rad, start: 0, end: Math.PI / 2 },
      { cx: x + rad, cy: y + h - rad, start: Math.PI / 2, end: Math.PI },
      { cx: x + rad, cy: y + rad, start: Math.PI, end: Math.PI * 1.5 },
    ];
    for (let c = 0; c < 4; c++) {
      const cn = corners[c];
      for (let s = 0; s <= 4; s++) {
        const ang = cn.start + (cn.end - cn.start) * (s / 4);
        pts.push({ x: cn.cx + Math.cos(ang) * rad, y: cn.cy + Math.sin(ang) * rad });
      }
    }
    return pts;
  }

  function _bmdCombineColorTransform(parentCt, childCt, childAlpha) {
    const a = childAlpha !== undefined ? childAlpha : 1;
    if (!parentCt && !childCt && a === 1) return null;
    const p = parentCt || new AS3ColorTransform();
    const c = childCt || new AS3ColorTransform();
    const out = new AS3ColorTransform(
      (p.redMultiplier ?? 1) * (c.redMultiplier ?? 1),
      (p.greenMultiplier ?? 1) * (c.greenMultiplier ?? 1),
      (p.blueMultiplier ?? 1) * (c.blueMultiplier ?? 1),
      (p.alphaMultiplier ?? 1) * (c.alphaMultiplier ?? 1) * a,
      (p.redOffset || 0) + (c.redOffset || 0) * (p.redMultiplier ?? 1),
      (p.greenOffset || 0) + (c.greenOffset || 0) * (p.greenMultiplier ?? 1),
      (p.blueOffset || 0) + (c.blueOffset || 0) * (p.blueMultiplier ?? 1),
      (p.alphaOffset || 0) + (c.alphaOffset || 0) * (p.alphaMultiplier ?? 1)
    );
    return out;
  }

  class AS3BitmapData {
    constructor(width, height, transparent, fillColor, embeddedEntry) {
      const hasEmbedded = Boolean(embeddedEntry && embeddedEntry.u);
      const rawW = Number(width) || (hasEmbedded ? Number(embeddedEntry.w) : 1);
      const rawH = Number(height) || (hasEmbedded ? Number(embeddedEntry.h) : 1);
      this.width = clampNum(Math.floor(rawW), 1, 4096) | 0;
      this.height = clampNum(Math.floor(rawH), 1, 4096) | 0;
      this.transparent = transparent === undefined ? true : Boolean(transparent);
      const rawFill = fillColor === undefined ? 0xffffffff : (Number(fillColor) >>> 0);
      this._fillColor = this.transparent ? rawFill : ((rawFill | 0xff000000) >>> 0);
      this._pixels = null; // Lazy Uint32Array(w*h) in 0xAARRGGBB — 0 bytes allocated for embedded sprites!
      this._dataUrl = hasEmbedded ? String(embeddedEntry.u) : null;
      this._dirty = !hasEmbedded;
      this._rev = 1;
      this._locked = false;
      this._disposed = false;
    }

    get rect() { return new AS3Rectangle(0, 0, this.width, this.height); }

    _ensurePixels() {
      if (this._disposed) return null;
      if (!this._pixels) {
        this._pixels = new Uint32Array(this.width * this.height);
        this._pixels.fill(this._fillColor);
      }
      return this._pixels;
    }

    _touch() {
      this._dirty = true;
      this._dataUrl = null;
      if (!this._locked) this._rev++;
    }

    lock() { this._locked = true; }
    unlock() {
      this._locked = false;
      if (this._dirty) this._rev++;
    }

    dispose() {
      this._pixels = null;
      this._dataUrl = null;
      this._disposed = true;
      this.width = 0;
      this.height = 0;
      this._rev++;
    }

    getPixel32(x, y) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return 0;
      if (!this._pixels) return this._fillColor >>> 0;
      return this._pixels[iy * this.width + ix] >>> 0;
    }

    getPixel(x, y) {
      return this.getPixel32(x, y) & 0x00ffffff;
    }

    setPixel32(x, y, color) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
      const px = this._ensurePixels();
      const raw = Number(color) >>> 0;
      px[iy * this.width + ix] = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
      this._touch();
    }

    setPixel(x, y, color) {
      const ix = x | 0, iy = y | 0;
      if (this._disposed || ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
      const px = this._ensurePixels();
      const idx = iy * this.width + ix;
      const alpha = this.transparent ? (px[idx] & 0xff000000) : 0xff000000;
      px[idx] = (alpha | (Number(color) & 0x00ffffff)) >>> 0;
      this._touch();
    }

    fillRect(rect, color) {
      if (this._disposed || !rect) return;
      const x0 = Math.max(0, Math.floor(Number(rect.x) || 0));
      const y0 = Math.max(0, Math.floor(Number(rect.y) || 0));
      const x1 = Math.min(this.width, Math.floor((Number(rect.x) || 0) + (Number(rect.width) || 0)));
      const y1 = Math.min(this.height, Math.floor((Number(rect.y) || 0) + (Number(rect.height) || 0)));
      if (x1 <= x0 || y1 <= y0) return;
      const raw = Number(color) >>> 0;
      const c = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
      if (!this._pixels && x0 === 0 && y0 === 0 && x1 === this.width && y1 === this.height) {
        this._fillColor = c;
        this._touch();
        return;
      }
      const px = this._ensurePixels();
      for (let y = y0; y < y1; y++) {
        px.fill(c, y * this.width + x0, y * this.width + x1);
      }
      this._touch();
    }

    copyPixels(srcBmd, srcRect, destPt, alphaBmd, alphaPt, mergeAlpha) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;
      const hasAlphaMask = Boolean(alphaBmd && alphaBmd instanceof AS3BitmapData && !alphaBmd._disposed);
      const alphaPx = hasAlphaMask
        ? (alphaBmd === this ? new Uint32Array(dst) : alphaBmd._ensurePixels())
        : null;
      const ax0 = hasAlphaMask && alphaPt ? Math.floor(Number(alphaPt.x) || 0) : 0;
      const ay0 = hasAlphaMask && alphaPt ? Math.floor(Number(alphaPt.y) || 0) : 0;
      const doMerge = Boolean(mergeAlpha) || (hasAlphaMask && !this.transparent);

      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        const ay = hasAlphaMask ? (ay0 + ry) : 0;
        const aRow = hasAlphaMask ? ay * alphaBmd.width : 0;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          let sc = src[sRow + sx] >>> 0;
          let sa = (sc >>> 24) & 0xff;
          if (hasAlphaMask) {
            const ax = ax0 + rx;
            const ma = (ax >= 0 && ax < alphaBmd.width && ay >= 0 && ay < alphaBmd.height)
              ? ((alphaPx[aRow + ax] >>> 24) & 0xff)
              : 0;
            sa = srcBmd.transparent ? ((sa * ma + 127) / 255 | 0) : ma;
            sc = ((sa << 24) | (sc & 0x00ffffff)) >>> 0;
          }
          if (!doMerge) {
            dst[dRow + dx] = this.transparent ? sc : ((sc | 0xff000000) >>> 0);
          } else {
            if (sa === 0) continue;
            if (sa === 255) {
              dst[dRow + dx] = this.transparent ? sc : ((sc | 0xff000000) >>> 0);
            } else {
              const dc = dst[dRow + dx] >>> 0;
              const da = (dc >>> 24) & 0xff;
              const inv = 255 - sa;
              const outA = Math.min(255, sa + ((da * inv + 127) / 255 | 0));
              const outR = (((sc >>> 16) & 0xff) * sa + ((dc >>> 16) & 0xff) * inv + 127) / 255 | 0;
              const outG = (((sc >>> 8) & 0xff) * sa + ((dc >>> 8) & 0xff) * inv + 127) / 255 | 0;
              const outB = ((sc & 0xff) * sa + (dc & 0xff) * inv + 127) / 255 | 0;
              dst[dRow + dx] = (((this.transparent ? outA : 255) << 24) | (outR << 16) | (outG << 8) | outB) >>> 0;
            }
          }
        }
      }
      this._touch();
    }

    copyChannel(srcBmd, srcRect, destPt, sourceChannel, destChannel) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return;
      const srcShift = _bmdChannelShift(sourceChannel);
      const dstShift = _bmdChannelShift(destChannel);
      if (srcShift < 0 || dstShift < 0) return;
      if (dstShift === 24 && !this.transparent) return;

      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;
      const clearMask = (~(0xff << dstShift)) >>> 0;

      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          const chVal = (src[sRow + sx] >>> srcShift) & 0xff;
          dst[dRow + dx] = ((dst[dRow + dx] & clearMask) | (chVal << dstShift)) >>> 0;
        }
      }
      this._touch();
    }

    colorTransform(rect, ct) {
      if (this._disposed || !rect || !ct) return;
      const { x0, y0, x1, y1 } = _bmdClipRect(rect, this.width, this.height);
      if (x1 <= x0 || y1 <= y0) return;
      const px = this._ensurePixels();
      for (let y = y0; y < y1; y++) {
        const row = y * this.width;
        for (let x = x0; x < x1; x++) {
          const out = _bmdApplyColorTransform(px[row + x], ct);
          px[row + x] = this.transparent ? out : ((out | 0xff000000) >>> 0);
        }
      }
      this._touch();
    }

    scroll(x, y) {
      if (this._disposed) return;
      const dx = Math.trunc(Number(x) || 0);
      const dy = Math.trunc(Number(y) || 0);
      if (dx === 0 && dy === 0) return;
      const w = this.width, h = this.height;
      if (Math.abs(dx) >= w || Math.abs(dy) >= h) return;
      const px = this._ensurePixels();
      const yStart = dy > 0 ? h - 1 : 0;
      const yEnd = dy > 0 ? dy - 1 : h + dy;
      const yStep = dy > 0 ? -1 : 1;
      const xStart = dx > 0 ? w - 1 : 0;
      const xEnd = dx > 0 ? dx - 1 : w + dx;
      const xStep = dx > 0 ? -1 : 1;
      for (let py = yStart; py !== yEnd; py += yStep) {
        const dRow = py * w;
        const sRow = (py - dy) * w;
        for (let pxx = xStart; pxx !== xEnd; pxx += xStep) {
          px[dRow + pxx] = px[sRow + (pxx - dx)];
        }
      }
      this._touch();
    }

    threshold(srcBmd, srcRect, destPt, operation, threshold, color, mask, copySource) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return 0;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return 0;

      const op = String(operation || '==');
      const m = mask === undefined ? 0xffffffff : (Number(mask) >>> 0);
      const rhs = ((Number(threshold) >>> 0) & m) >>> 0;
      const rawRep = Number(color || 0) >>> 0;
      const repColor = this.transparent ? rawRep : ((rawRep | 0xff000000) >>> 0);
      const doCopy = Boolean(copySource);

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;
      let hits = 0;

      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          const sc = src[sRow + sx] >>> 0;
          const lhs = (sc & m) >>> 0;
          let matched = false;
          if (op === '==') matched = lhs === rhs;
          else if (op === '!=') matched = lhs !== rhs;
          else if (op === '<') matched = lhs < rhs;
          else if (op === '<=') matched = lhs <= rhs;
          else if (op === '>') matched = lhs > rhs;
          else if (op === '>=') matched = lhs >= rhs;
          if (matched) {
            dst[dRow + dx] = repColor;
            hits++;
          } else if (doCopy) {
            dst[dRow + dx] = this.transparent ? sc : ((sc | 0xff000000) >>> 0);
          }
        }
      }
      this._touch();
      return hits;
    }

    paletteMap(srcBmd, srcRect, destPt, redArray, greenArray, blueArray, alphaArray) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const rLut = redArray instanceof AS3Vector ? redArray._items : redArray;
      const gLut = greenArray instanceof AS3Vector ? greenArray._items : greenArray;
      const bLut = blueArray instanceof AS3Vector ? blueArray._items : blueArray;
      const aLut = alphaArray instanceof AS3Vector ? alphaArray._items : alphaArray;

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;

      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          const sc = src[sRow + sx] >>> 0;
          const sa = (sc >>> 24) & 0xff;
          const sr = (sc >>> 16) & 0xff;
          const sg = (sc >>> 8) & 0xff;
          const sb = sc & 0xff;
          const vr = rLut && rLut[sr] !== undefined ? (Number(rLut[sr]) >>> 0) : (sr << 16);
          const vg = gLut && gLut[sg] !== undefined ? (Number(gLut[sg]) >>> 0) : (sg << 8);
          const vb = bLut && bLut[sb] !== undefined ? (Number(bLut[sb]) >>> 0) : sb;
          const va = aLut && aLut[sa] !== undefined ? (Number(aLut[sa]) >>> 0) : ((sa << 24) >>> 0);
          const oa = (((vr >>> 24) + (vg >>> 24) + (vb >>> 24) + (va >>> 24)) & 0xff);
          const or = ((((vr >>> 16) & 0xff) + ((vg >>> 16) & 0xff) + ((vb >>> 16) & 0xff) + ((va >>> 16) & 0xff)) & 0xff);
          const og = ((((vr >>> 8) & 0xff) + ((vg >>> 8) & 0xff) + ((vb >>> 8) & 0xff) + ((va >>> 8) & 0xff)) & 0xff);
          const ob = (((vr & 0xff) + (vg & 0xff) + (vb & 0xff) + (va & 0xff)) & 0xff);
          dst[dRow + dx] = (((this.transparent ? oa : 255) << 24) | (or << 16) | (og << 8) | ob) >>> 0;
        }
      }
      this._touch();
    }

    getPixels(rect) {
      const ba = new AS3ByteArray();
      if (this._disposed || !rect) return ba;
      this.copyPixelsToByteArray(rect, ba);
      return ba;
    }

    copyPixelsToByteArray(rect, data) {
      if (this._disposed || !rect || !(data instanceof AS3ByteArray)) return;
      const { x0, y0, x1, y1 } = _bmdClipRect(rect, this.width, this.height);
      if (x1 <= x0 || y1 <= y0) return;
      const px = this._pixels;
      const fill = this._fillColor >>> 0;
      for (let y = y0; y < y1; y++) {
        const row = y * this.width;
        for (let x = x0; x < x1; x++) {
          const c = px ? (px[row + x] >>> 0) : fill;
          data.writeUnsignedInt(c);
        }
      }
    }

    setPixels(rect, inputByteArray) {
      if (this._disposed || !rect || !(inputByteArray instanceof AS3ByteArray)) return;
      const { x0, y0, x1, y1 } = _bmdClipRect(rect, this.width, this.height);
      if (x1 <= x0 || y1 <= y0) return;
      const px = this._ensurePixels();
      for (let y = y0; y < y1; y++) {
        const row = y * this.width;
        for (let x = x0; x < x1; x++) {
          if (inputByteArray.bytesAvailable < 4) {
            this._touch();
            return;
          }
          const raw = inputByteArray.readUnsignedInt() >>> 0;
          px[row + x] = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
        }
      }
      this._touch();
    }

    getVector(rect) {
      const vec = new AS3Vector(0, false, 'uint');
      if (this._disposed || !rect) return vec;
      const { x0, y0, x1, y1 } = _bmdClipRect(rect, this.width, this.height);
      if (x1 <= x0 || y1 <= y0) return vec;
      const count = (x1 - x0) * (y1 - y0);
      const items = new Array(count);
      const px = this._pixels;
      const fill = this._fillColor >>> 0;
      let k = 0;
      for (let y = y0; y < y1; y++) {
        const row = y * this.width;
        for (let x = x0; x < x1; x++) {
          items[k++] = px ? (px[row + x] >>> 0) : fill;
        }
      }
      vec._items = items;
      return vec;
    }

    setVector(rect, inputVector) {
      if (this._disposed || !rect || !inputVector) return;
      const { x0, y0, x1, y1 } = _bmdClipRect(rect, this.width, this.height);
      if (x1 <= x0 || y1 <= y0) return;
      const src = inputVector instanceof AS3Vector ? inputVector._items : inputVector;
      if (!src || src.length === undefined) return;
      const px = this._ensurePixels();
      let k = 0;
      const len = src.length;
      for (let y = y0; y < y1; y++) {
        const row = y * this.width;
        for (let x = x0; x < x1; x++) {
          if (k >= len) {
            this._touch();
            return;
          }
          const raw = Number(src[k++]) >>> 0;
          px[row + x] = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
        }
      }
      this._touch();
    }

    noise(randomSeed, low, high, channelOptions, grayScale) {
      if (this._disposed) return;
      const lo = _bmdClampByte(low === undefined ? 0 : Number(low));
      const hi = _bmdClampByte(high === undefined ? 255 : Number(high));
      const minV = Math.min(lo, hi);
      const span = Math.max(0, Math.max(lo, hi) - minV) + 1;
      const ch = channelOptions === undefined ? 7 : (Number(channelOptions) >>> 0);
      const gray = Boolean(grayScale);
      const rng = _bmdMulberry32(randomSeed);
      const px = this._ensurePixels();
      const useR = (ch & 1) !== 0;
      const useG = (ch & 2) !== 0;
      const useB = (ch & 4) !== 0;
      const useA = this.transparent && (ch & 8) !== 0;

      for (let i = 0; i < px.length; i++) {
        let r = 0, g = 0, b = 0;
        if (gray) {
          const v = minV + ((rng() * span) | 0);
          r = g = b = v > 255 ? 255 : v;
        } else {
          r = useR ? Math.min(255, minV + ((rng() * span) | 0)) : 0;
          g = useG ? Math.min(255, minV + ((rng() * span) | 0)) : 0;
          b = useB ? Math.min(255, minV + ((rng() * span) | 0)) : 0;
        }
        const a = useA ? Math.min(255, minV + ((rng() * span) | 0)) : 255;
        px[i] = ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
      }
      this._touch();
    }

    perlinNoise(baseX, baseY, numOctaves, randomSeed, stitch, fractalNoise, channelOptions, grayScale, offsets) {
      if (this._disposed) return;
      const bx = Math.max(1e-3, Math.abs(Number(baseX) || 1));
      const by = Math.max(1e-3, Math.abs(Number(baseY) || 1));
      const octaves = clampNum(Math.floor(Number(numOctaves) || 1), 1, 16);
      const seedBase = (Number(randomSeed) | 0);
      const doStitch = Boolean(stitch);
      const doFractal = Boolean(fractalNoise);
      const ch = channelOptions === undefined ? 7 : (Number(channelOptions) >>> 0);
      const gray = Boolean(grayScale);
      const offArr = offsets instanceof AS3Vector ? offsets._items : (Array.isArray(offsets) ? offsets : null);
      const px = this._ensurePixels();
      const w = this.width, h = this.height;
      const useR = (ch & 1) !== 0;
      const useG = (ch & 2) !== 0;
      const useB = (ch & 4) !== 0;
      const useA = this.transparent && (ch & 8) !== 0;

      const evalChannel = (x, y, chSeed) => {
        let total = 0;
        let amp = 1;
        let norm = 0;
        let freqX = 1 / bx;
        let freqY = 1 / by;
        for (let o = 0; o < octaves; o++) {
          const ox = offArr && offArr[o] ? (Number(offArr[o].x) || 0) : 0;
          const oy = offArr && offArr[o] ? (Number(offArr[o].y) || 0) : 0;
          const pX = doStitch ? Math.max(1, Math.round(w * freqX)) : 0;
          const pY = doStitch ? Math.max(1, Math.round(h * freqY)) : 0;
          const sx = (x + ox) * (doStitch ? (pX / w) : freqX);
          const sy = (y + oy) * (doStitch ? (pY / h) : freqY);
          const n = _bmdSampleValueNoise(sx, sy, chSeed + o * 1013, pX, pY);
          total += (doFractal ? n : Math.abs(n * 2 - 1)) * amp;
          norm += amp;
          amp *= 0.5;
          freqX *= 2;
          freqY *= 2;
        }
        return _bmdClampByte(Math.round((total / (norm || 1)) * 255));
      };

      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          let r = 0, g = 0, b = 0;
          if (gray) {
            r = g = b = evalChannel(x, y, seedBase + 17);
          } else {
            r = useR ? evalChannel(x, y, seedBase + 17) : 0;
            g = useG ? evalChannel(x, y, seedBase + 311) : 0;
            b = useB ? evalChannel(x, y, seedBase + 619) : 0;
          }
          const a = useA ? evalChannel(x, y, seedBase + 977) : 255;
          px[row + x] = ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
        }
      }
      this._touch();
    }

    floodFill(x, y, color) {
      if (this._disposed) return;
      const sx = x | 0, sy = y | 0;
      const w = this.width, h = this.height;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
      const px = this._ensurePixels();
      const raw = Number(color) >>> 0;
      const fill = this.transparent ? raw : ((raw | 0xff000000) >>> 0);
      const target = px[sy * w + sx] >>> 0;
      if (target === fill) return;

      const stack = [sx, sy];
      while (stack.length > 0) {
        const cy = stack.pop();
        const cx = stack.pop();
        const row = cy * w;
        if ((px[row + cx] >>> 0) !== target) continue;
        let lx = cx;
        while (lx > 0 && (px[row + lx - 1] >>> 0) === target) lx--;
        let rx = cx;
        while (rx + 1 < w && (px[row + rx + 1] >>> 0) === target) rx++;
        px.fill(fill, row + lx, row + rx + 1);
        if (cy > 0) {
          let inSpan = false;
          const upRow = (cy - 1) * w;
          for (let ix = lx; ix <= rx; ix++) {
            const match = (px[upRow + ix] >>> 0) === target;
            if (match && !inSpan) {
              stack.push(ix, cy - 1);
              inSpan = true;
            } else if (!match) {
              inSpan = false;
            }
          }
        }
        if (cy + 1 < h) {
          let inSpan = false;
          const dnRow = (cy + 1) * w;
          for (let ix = lx; ix <= rx; ix++) {
            const match = (px[dnRow + ix] >>> 0) === target;
            if (match && !inSpan) {
              stack.push(ix, cy + 1);
              inSpan = true;
            } else if (!match) {
              inSpan = false;
            }
          }
        }
      }
      this._touch();
    }

    merge(srcBmd, srcRect, destPt, redMultiplier, greenMultiplier, blueMultiplier, alphaMultiplier) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt) return;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const rm = clampNum(Math.floor(Number(redMultiplier) || 0), 0, 256);
      const gm = clampNum(Math.floor(Number(greenMultiplier) || 0), 0, 256);
      const bm = clampNum(Math.floor(Number(blueMultiplier) || 0), 0, 256);
      const am = clampNum(Math.floor(Number(alphaMultiplier) || 0), 0, 256);

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;

      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        const dy = dy0 + ry;
        if (sy < 0 || sy >= srcBmd.height || dy < 0 || dy >= this.height) continue;
        const sRow = sy * srcBmd.width;
        const dRow = dy * this.width;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          const dx = dx0 + rx;
          if (sx < 0 || sx >= srcBmd.width || dx < 0 || dx >= this.width) continue;
          const sc = src[sRow + sx] >>> 0;
          const dc = dst[dRow + dx] >>> 0;
          const oa = this.transparent
            ? ((((sc >>> 24) & 0xff) * am + ((dc >>> 24) & 0xff) * (256 - am)) >> 8)
            : 255;
          const or = ((((sc >>> 16) & 0xff) * rm + ((dc >>> 16) & 0xff) * (256 - rm)) >> 8);
          const og = ((((sc >>> 8) & 0xff) * gm + ((dc >>> 8) & 0xff) * (256 - gm)) >> 8);
          const ob = (((sc & 0xff) * bm + (dc & 0xff) * (256 - bm)) >> 8);
          dst[dRow + dx] = ((oa << 24) | (or << 16) | (og << 8) | ob) >>> 0;
        }
      }
      this._touch();
    }

    compare(otherBitmapData) {
      if (this._disposed || !(otherBitmapData instanceof AS3BitmapData) || otherBitmapData._disposed) return -1;
      if (this.width !== otherBitmapData.width) return -3;
      if (this.height !== otherBitmapData.height) return -4;
      const a = this._ensurePixels();
      const b = otherBitmapData._ensurePixels();
      let diff = null;
      let dPx = null;
      for (let i = 0; i < a.length; i++) {
        const pa = a[i] >>> 0;
        const pb = b[i] >>> 0;
        if (pa === pb) continue;
        if (!diff) {
          diff = new AS3BitmapData(this.width, this.height, true, 0);
          dPx = diff._ensurePixels();
        }
        const rgbA = pa & 0x00ffffff;
        const rgbB = pb & 0x00ffffff;
        if (rgbA !== rgbB) {
          const dr = (((pa >>> 16) & 0xff) - ((pb >>> 16) & 0xff)) & 0xff;
          const dg = (((pa >>> 8) & 0xff) - ((pb >>> 8) & 0xff)) & 0xff;
          const db = ((pa & 0xff) - (pb & 0xff)) & 0xff;
          dPx[i] = (0xff000000 | (dr << 16) | (dg << 8) | db) >>> 0;
        } else {
          const da = (((pa >>> 24) & 0xff) - ((pb >>> 24) & 0xff)) & 0xff;
          dPx[i] = ((da << 24) | 0x00ffffff) >>> 0;
        }
      }
      if (diff) {
        diff._touch();
        return diff;
      }
      return 0;
    }

    generateFilterRect(sourceRect, filter) {
      if (!sourceRect) return new AS3Rectangle(0, 0, 0, 0);
      let x = Math.floor(Number(sourceRect.x) || 0);
      let y = Math.floor(Number(sourceRect.y) || 0);
      let w = Math.floor(Number(sourceRect.width) || 0);
      let h = Math.floor(Number(sourceRect.height) || 0);
      if (!filter) return new AS3Rectangle(x, y, w, h);
      const t = filter.t;
      if (t === 'bl' || t === 'gl' || t === 'ds' || t === 'bv') {
        const padX = Math.ceil((Number(filter.blurX) || 0) * 0.5);
        const padY = Math.ceil((Number(filter.blurY) || 0) * 0.5);
        let dx = 0, dy = 0;
        if (t === 'ds' || t === 'bv') {
          const rad = (Number(filter.angle) || 0) * Math.PI / 180;
          const dist = Number(filter.distance) || 0;
          dx = Math.ceil(Math.abs(Math.cos(rad) * dist));
          dy = Math.ceil(Math.abs(Math.sin(rad) * dist));
        }
        x -= (padX + dx);
        y -= (padY + dy);
        w += (padX + dx) * 2;
        h += (padY + dy) * 2;
      }
      return new AS3Rectangle(x, y, w, h);
    }

    applyFilter(srcBmd, srcRect, destPt, filter) {
      if (this._disposed || !srcBmd || srcBmd._disposed || !srcRect || !destPt || !filter) return;
      const sx0 = Math.floor(Number(srcRect.x) || 0);
      const sy0 = Math.floor(Number(srcRect.y) || 0);
      const sw = Math.floor(Number(srcRect.width) || 0);
      const sh = Math.floor(Number(srcRect.height) || 0);
      const dx0 = Math.floor(Number(destPt.x) || 0);
      const dy0 = Math.floor(Number(destPt.y) || 0);
      if (sw <= 0 || sh <= 0) return;

      const rawSrc = srcBmd._ensurePixels();
      const region = new Uint32Array(sw * sh);
      for (let ry = 0; ry < sh; ry++) {
        const sy = sy0 + ry;
        if (sy < 0 || sy >= srcBmd.height) continue;
        const sRow = sy * srcBmd.width;
        const rRow = ry * sw;
        for (let rx = 0; rx < sw; rx++) {
          const sx = sx0 + rx;
          if (sx < 0 || sx >= srcBmd.width) continue;
          region[rRow + rx] = rawSrc[sRow + sx] >>> 0;
        }
      }

      let out = region;
      const ft = filter.t;

      if (ft === 'cm' && Array.isArray(filter.matrix) && filter.matrix.length >= 20) {
        const m = filter.matrix;
        out = new Uint32Array(sw * sh);
        for (let i = 0; i < region.length; i++) {
          const c = region[i] >>> 0;
          const a = (c >>> 24) & 0xff;
          const r = (c >>> 16) & 0xff;
          const g = (c >>> 8) & 0xff;
          const b = c & 0xff;
          const nr = _bmdClampByte(Math.round(m[0] * r + m[1] * g + m[2] * b + m[3] * a + m[4]));
          const ng = _bmdClampByte(Math.round(m[5] * r + m[6] * g + m[7] * b + m[8] * a + m[9]));
          const nb = _bmdClampByte(Math.round(m[10] * r + m[11] * g + m[12] * b + m[13] * a + m[14]));
          const na = _bmdClampByte(Math.round(m[15] * r + m[16] * g + m[17] * b + m[18] * a + m[19]));
          out[i] = ((na << 24) | (nr << 16) | (ng << 8) | nb) >>> 0;
        }
      } else if (ft === 'bl') {
        out = _bmdBoxBlurArgb(region, sw, sh, filter.blurX, filter.blurY, filter.quality || 1);
      } else if (ft === 'cv' && Array.isArray(filter.matrix)) {
        const kw = Math.max(1, Math.floor(Number(filter.matrixX) || 3));
        const kh = Math.max(1, Math.floor(Number(filter.matrixY) || 3));
        const km = filter.matrix;
        const div = Number(filter.divisor) || 1;
        const bias = Number(filter.bias) || 0;
        const preserveA = filter.preserveAlpha !== undefined ? Boolean(filter.preserveAlpha) : true;
        const doClamp = filter.clamp !== undefined ? Boolean(filter.clamp) : true;
        const fillRgb = (Number(filter.color) || 0) & 0x00ffffff;
        const fillA = _bmdClampByte(Math.round(clampNum(filter.alpha || 0, 0, 1) * 255));
        const fillCol = ((fillA << 24) | fillRgb) >>> 0;
        const hx = kw >> 1;
        const hy = kh >> 1;
        out = new Uint32Array(sw * sh);
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            let sr = 0, sg = 0, sb = 0, sa = 0;
            for (let ky = 0; ky < kh; ky++) {
              for (let kx = 0; kx < kw; kx++) {
                const wv = Number(km[ky * kw + kx]) || 0;
                if (wv === 0) continue;
                let ix = x + kx - hx;
                let iy = y + ky - hy;
                let col;
                if (ix < 0 || ix >= sw || iy < 0 || iy >= sh) {
                  if (doClamp) {
                    ix = ix < 0 ? 0 : (ix >= sw ? sw - 1 : ix);
                    iy = iy < 0 ? 0 : (iy >= sh ? sh - 1 : iy);
                    col = region[iy * sw + ix];
                  } else {
                    col = fillCol;
                  }
                } else {
                  col = region[iy * sw + ix];
                }
                sr += ((col >>> 16) & 0xff) * wv;
                sg += ((col >>> 8) & 0xff) * wv;
                sb += (col & 0xff) * wv;
                if (!preserveA) sa += ((col >>> 24) & 0xff) * wv;
              }
            }
            const cur = region[y * sw + x];
            const nr = _bmdClampByte(Math.round(sr / div + bias));
            const ng = _bmdClampByte(Math.round(sg / div + bias));
            const nb = _bmdClampByte(Math.round(sb / div + bias));
            const na = preserveA ? ((cur >>> 24) & 0xff) : _bmdClampByte(Math.round(sa / div + bias));
            out[y * sw + x] = ((na << 24) | (nr << 16) | (ng << 8) | nb) >>> 0;
          }
        }
      } else if (ft === 'gl' || ft === 'ds') {
        const isDs = ft === 'ds';
        const rad = isDs ? ((Number(filter.angle) || 0) * Math.PI / 180) : 0;
        const dist = isDs ? (Number(filter.distance) || 0) : 0;
        const ox = Math.round(Math.cos(rad) * dist);
        const oy = Math.round(Math.sin(rad) * dist);
        const inner = Boolean(filter.inner);
        const knockout = Boolean(filter.knockout);
        const hideObj = isDs && Boolean(filter.hideObject);
        const strength = Math.max(0, Number(filter.strength === undefined ? 1 : filter.strength));
        const fAlpha = clampNum(filter.alpha === undefined ? 1 : filter.alpha, 0, 1);
        const fCol = (Number(filter.color) || 0) & 0x00ffffff;
        const fR = (fCol >>> 16) & 0xff, fG = (fCol >>> 8) & 0xff, fB = fCol & 0xff;

        const mask = new Float32Array(sw * sh);
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const sx = x - ox;
            const sy = y - oy;
            const a = (sx >= 0 && sx < sw && sy >= 0 && sy < sh)
              ? (((region[sy * sw + sx] >>> 24) & 0xff) / 255)
              : 0;
            mask[y * sw + x] = inner ? (1 - a) : a;
          }
        }
        const blurred = _bmdBoxBlurAlpha(mask, sw, sh, filter.blurX, filter.blurY, filter.quality || 1);
        out = new Uint32Array(sw * sh);
        for (let i = 0; i < region.length; i++) {
          const orig = region[i] >>> 0;
          const origA = (orig >>> 24) & 0xff;
          const effA = _bmdClampByte(Math.round(Math.min(1, blurred[i] * strength) * fAlpha * 255));
          const fxCol = ((effA << 24) | (fR << 16) | (fG << 8) | fB) >>> 0;
          if (inner) {
            const clippedA = (effA * origA + 127) / 255 | 0;
            const innerCol = ((clippedA << 24) | (fR << 16) | (fG << 8) | fB) >>> 0;
            out[i] = knockout ? innerCol : _bmdBlendPixel(orig, innerCol, 'normal', true);
          } else {
            if (knockout) {
              const outA = (effA * (255 - origA) + 127) / 255 | 0;
              out[i] = ((outA << 24) | (fR << 16) | (fG << 8) | fB) >>> 0;
            } else if (hideObj) {
              out[i] = fxCol;
            } else {
              out[i] = _bmdBlendPixel(fxCol, orig, 'normal', true);
            }
          }
        }
      } else if (ft === 'bv') {
        const rad = (Number(filter.angle) || 0) * Math.PI / 180;
        const dist = Number(filter.distance) || 0;
        const ox = Math.round(Math.cos(rad) * dist);
        const oy = Math.round(Math.sin(rad) * dist);
        const strength = Math.max(0, Number(filter.strength === undefined ? 1 : filter.strength));
        const hiAlpha = clampNum(filter.highlightAlpha === undefined ? 1 : filter.highlightAlpha, 0, 1);
        const shAlpha = clampNum(filter.shadowAlpha === undefined ? 1 : filter.shadowAlpha, 0, 1);
        const hiRgb = (Number(filter.highlightColor) || 0xffffff) & 0x00ffffff;
        const shRgb = (Number(filter.shadowColor) || 0x000000) & 0x00ffffff;
        const bType = String(filter.type || 'inner').toLowerCase();
        const knockout = Boolean(filter.knockout);

        const rawMask = new Float32Array(sw * sh);
        for (let i = 0; i < region.length; i++) rawMask[i] = ((region[i] >>> 24) & 0xff) / 255;
        const blurred = _bmdBoxBlurAlpha(rawMask, sw, sh, filter.blurX, filter.blurY, filter.quality || 1);
        out = new Uint32Array(sw * sh);
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const idx = y * sw + x;
            const orig = region[idx] >>> 0;
            const origA = (orig >>> 24) & 0xff;
            const aPlus = (x - ox >= 0 && x - ox < sw && y - oy >= 0 && y - oy < sh) ? blurred[(y - oy) * sw + (x - ox)] : 0;
            const aMinus = (x + ox >= 0 && x + ox < sw && y + oy >= 0 && y + oy < sh) ? blurred[(y + oy) * sw + (x + ox)] : 0;
            const diff = (aPlus - aMinus) * strength;
            const isHi = diff > 0;
            const mag = Math.min(1, Math.abs(diff));
            let bevelA = _bmdClampByte(Math.round(mag * (isHi ? hiAlpha : shAlpha) * 255));
            if (bType === 'inner') bevelA = (bevelA * origA + 127) / 255 | 0;
            else if (bType === 'outer') bevelA = (bevelA * (255 - origA) + 127) / 255 | 0;
            const bevCol = ((bevelA << 24) | (isHi ? hiRgb : shRgb)) >>> 0;
            if (knockout) {
              out[idx] = bevCol;
            } else if (bType === 'outer') {
              out[idx] = _bmdBlendPixel(bevCol, orig, 'normal', true);
            } else {
              out[idx] = _bmdBlendPixel(orig, bevCol, 'normal', true);
            }
          }
        }
      } else if (ft === 'dm' && filter.mapBitmap instanceof AS3BitmapData && !filter.mapBitmap._disposed) {
        const mapBmd = filter.mapBitmap;
        const mapPx = mapBmd._ensurePixels();
        const mpx = filter.mapPoint ? Math.floor(Number(filter.mapPoint.x) || 0) : 0;
        const mpy = filter.mapPoint ? Math.floor(Number(filter.mapPoint.y) || 0) : 0;
        const shX = _bmdChannelShift(filter.componentX || 1);
        const shY = _bmdChannelShift(filter.componentY || 2);
        const scX = Number(filter.scaleX) || 0;
        const scY = Number(filter.scaleY) || 0;
        const mode = String(filter.mode || 'wrap').toLowerCase();
        const fillCol = ((_bmdClampByte(Math.round(clampNum(filter.alpha || 0, 0, 1) * 255)) << 24) | ((Number(filter.color) || 0) & 0x00ffffff)) >>> 0;
        out = new Uint32Array(sw * sh);
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const mx = x - mpx;
            const my = y - mpy;
            let cx = 128, cy = 128;
            if (mx >= 0 && mx < mapBmd.width && my >= 0 && my < mapBmd.height) {
              const mp = mapPx[my * mapBmd.width + mx] >>> 0;
              if (shX >= 0) cx = (mp >>> shX) & 0xff;
              if (shY >= 0) cy = (mp >>> shY) & 0xff;
            }
            let tx = Math.round(x + ((cx - 128) * scX) / 256);
            let ty = Math.round(y + ((cy - 128) * scY) / 256);
            if (tx < 0 || tx >= sw || ty < 0 || ty >= sh) {
              if (mode === 'wrap') {
                tx = ((tx % sw) + sw) % sw;
                ty = ((ty % sh) + sh) % sh;
                out[y * sw + x] = region[ty * sw + tx];
              } else if (mode === 'clamp') {
                tx = tx < 0 ? 0 : (tx >= sw ? sw - 1 : tx);
                ty = ty < 0 ? 0 : (ty >= sh ? sh - 1 : ty);
                out[y * sw + x] = region[ty * sw + tx];
              } else if (mode === 'color') {
                out[y * sw + x] = fillCol;
              } else {
                out[y * sw + x] = region[y * sw + x];
              }
            } else {
              out[y * sw + x] = region[ty * sw + tx];
            }
          }
        }
      }

      const dst = this._ensurePixels();
      for (let ry = 0; ry < sh; ry++) {
        const dy = dy0 + ry;
        if (dy < 0 || dy >= this.height) continue;
        const dRow = dy * this.width;
        const oRow = ry * sw;
        for (let rx = 0; rx < sw; rx++) {
          const dx = dx0 + rx;
          if (dx < 0 || dx >= this.width) continue;
          const c = out[oRow + rx] >>> 0;
          dst[dRow + dx] = this.transparent ? c : ((c | 0xff000000) >>> 0);
        }
      }
      this._touch();
    }

    _blitBitmapData(srcBmd, matrix, colorTransform, blendMode, clip, smoothing) {
      if (!srcBmd || srcBmd._disposed || srcBmd.width <= 0 || srcBmd.height <= 0) return;
      const m = matrix || new AS3Matrix();
      const det = m.a * m.d - m.b * m.c;
      if (Math.abs(det) < 1e-9) return;
      const invDet = 1 / det;
      const ia = m.d * invDet;
      const ib = -m.b * invDet;
      const ic = -m.c * invDet;
      const id = m.a * invDet;
      const itx = (m.c * m.ty - m.d * m.tx) * invDet;
      const ity = (m.b * m.tx - m.a * m.ty) * invDet;

      // Project 4 corners of source to tighten destination scan bounds
      const sw = srcBmd.width, sh = srcBmd.height;
      const c0x = m.tx, c0y = m.ty;
      const c1x = m.a * sw + m.tx, c1y = m.b * sw + m.ty;
      const c2x = m.c * sh + m.tx, c2y = m.d * sh + m.ty;
      const c3x = m.a * sw + m.c * sh + m.tx, c3y = m.b * sw + m.d * sh + m.ty;
      const x0 = Math.max(clip.x0, Math.floor(Math.min(c0x, c1x, c2x, c3x)));
      const x1 = Math.min(clip.x1, Math.ceil(Math.max(c0x, c1x, c2x, c3x)));
      const y0 = Math.max(clip.y0, Math.floor(Math.min(c0y, c1y, c2y, c3y)));
      const y1 = Math.min(clip.y1, Math.ceil(Math.max(c0y, c1y, c2y, c3y)));
      if (x1 <= x0 || y1 <= y0) return;

      const dst = this._ensurePixels();
      const rawSrc = srcBmd._ensurePixels();
      const src = srcBmd === this ? new Uint32Array(rawSrc) : rawSrc;
      const doSmooth = Boolean(smoothing);
      const dw = this.width;
      const tr = this.transparent;

      for (let dy = y0; dy < y1; dy++) {
        const dRow = dy * dw;
        const py = dy + 0.5;
        for (let dx = x0; dx < x1; dx++) {
          const px = dx + 0.5;
          const sx = ia * px + ic * py + itx;
          const sy = ib * px + id * py + ity;
          if (sx < 0 || sy < 0 || sx >= sw || sy >= sh) continue;
          let sc;
          if (!doSmooth) {
            sc = src[(sy | 0) * sw + (sx | 0)] >>> 0;
          } else {
            const fx = sx - 0.5;
            const fy = sy - 0.5;
            const ix0 = fx < 0 ? 0 : (fx >= sw - 1 ? sw - 1 : (fx | 0));
            const iy0 = fy < 0 ? 0 : (fy >= sh - 1 ? sh - 1 : (fy | 0));
            const ix1 = ix0 + 1 < sw ? ix0 + 1 : ix0;
            const iy1 = iy0 + 1 < sh ? iy0 + 1 : iy0;
            const tx = clampNum(fx - ix0, 0, 1);
            const ty = clampNum(fy - iy0, 0, 1);
            const w00 = (1 - tx) * (1 - ty);
            const w10 = tx * (1 - ty);
            const w01 = (1 - tx) * ty;
            const w11 = tx * ty;
            const c00 = src[iy0 * sw + ix0] >>> 0;
            const c10 = src[iy0 * sw + ix1] >>> 0;
            const c01 = src[iy1 * sw + ix0] >>> 0;
            const c11 = src[iy1 * sw + ix1] >>> 0;
            const oa = _bmdClampByte(Math.round(((c00 >>> 24) & 0xff) * w00 + ((c10 >>> 24) & 0xff) * w10 + ((c01 >>> 24) & 0xff) * w01 + ((c11 >>> 24) & 0xff) * w11));
            const or = _bmdClampByte(Math.round(((c00 >>> 16) & 0xff) * w00 + ((c10 >>> 16) & 0xff) * w10 + ((c01 >>> 16) & 0xff) * w01 + ((c11 >>> 16) & 0xff) * w11));
            const og = _bmdClampByte(Math.round(((c00 >>> 8) & 0xff) * w00 + ((c10 >>> 8) & 0xff) * w10 + ((c01 >>> 8) & 0xff) * w01 + ((c11 >>> 8) & 0xff) * w11));
            const ob = _bmdClampByte(Math.round((c00 & 0xff) * w00 + (c10 & 0xff) * w10 + (c01 & 0xff) * w01 + (c11 & 0xff) * w11));
            sc = ((oa << 24) | (or << 16) | (og << 8) | ob) >>> 0;
          }
          if (colorTransform) sc = _bmdApplyColorTransform(sc, colorTransform);
          dst[dRow + dx] = _bmdBlendPixel(dst[dRow + dx], sc, blendMode, tr);
        }
      }
    }

    _rasterizeGraphics(gfx, matrix, colorTransform, blendMode, clip) {
      if (!gfx) return;
      if (typeof gfx._flushPath === 'function' && gfx._curPath) gfx._flushPath();
      const cmds = gfx._cmds;
      if (!cmds || cmds.length === 0) return;
      const dst = this._ensurePixels();
      const m = matrix || new AS3Matrix();
      const scaleAvg = (Math.hypot(m.a, m.b) + Math.hypot(m.c, m.d)) * 0.5 || 1;
      for (let i = 0; i < cmds.length; i++) {
        const c = cmds[i];
        let localPolys = null;
        let isClosed = true;
        if (c.kind === 'rect') {
          localPolys = [_bmdBuildRoundedRectPoly(c.x, c.y, c.w, c.h, c.rx)];
        } else if (c.kind === 'circle') {
          const segs = Math.max(16, Math.min(64, Math.ceil(c.r * scaleAvg * 0.75)));
          localPolys = [_bmdBuildEllipsePoly(c.cx, c.cy, c.r, c.r, segs)];
        } else if (c.kind === 'ellipse') {
          const rMax = Math.max(c.rx, c.ry);
          const segs = Math.max(16, Math.min(64, Math.ceil(rMax * scaleAvg * 0.75)));
          localPolys = [_bmdBuildEllipsePoly(c.cx, c.cy, c.rx, c.ry, segs)];
        } else if (c.kind === 'path') {
          localPolys = _bmdParsePathPolys(c.d);
          isClosed = false;
        }
        if (!localPolys || localPolys.length === 0) continue;
        const xPolys = localPolys.map((poly) => _bmdTransformPoly(poly, m));
        if (c.fill) {
          const fillArgb = _bmdParseHexColor(c.fill, c.fillAlpha);
          _bmdRasterizePolysFill(this, dst, xPolys, fillArgb, colorTransform, blendMode, clip);
        }
        if (c.stroke && c.strokeWidth > 0) {
          const strokeArgb = _bmdParseHexColor(c.stroke, c.strokeAlpha);
          _bmdRasterizePolysStroke(this, dst, xPolys, c.strokeWidth * scaleAvg, strokeArgb, colorTransform, blendMode, clip, isClosed);
        }
      }
    }

    _drawDisplayObject(node, matrix, colorTransform, blendMode, clip, smoothing, isRoot) {
      if (!node) return;
      if (!isRoot && node._visible === false) return;
      let curMatrix = matrix;
      let curCt = colorTransform;
      if (!isRoot) {
        curMatrix = node._getLocalMatrix();
        curMatrix.concat(matrix);
        curCt = _bmdCombineColorTransform(colorTransform, node._colorTransform, node._alpha);
      }
      const effBlend = (!isRoot && node._blendMode && node._blendMode !== 'normal') ? node._blendMode : blendMode;
      if (node instanceof AS3Bitmap && node._bitmapData) {
        this._blitBitmapData(node._bitmapData, curMatrix, curCt, effBlend, clip, smoothing || node.smoothing);
      }
      if (node.graphics) {
        this._rasterizeGraphics(node.graphics, curMatrix, curCt, effBlend, clip);
      }
      if (Array.isArray(node._children) && node._children.length > 0) {
        for (let i = 0; i < node._children.length; i++) {
          this._drawDisplayObject(node._children[i], curMatrix, curCt, effBlend, clip, smoothing, false);
        }
      }
    }

    draw(source, matrix, colorTransform, blendMode, clipRect, smoothing) {
      if (this._disposed || !source) return;
      const clip = _bmdClipRect(clipRect, this.width, this.height);
      if (clip.x1 <= clip.x0 || clip.y1 <= clip.y0) return;
      const m = matrix ? matrix.clone() : new AS3Matrix();
      const ct = colorTransform || null;
      const bm = blendMode || 'normal';
      const sm = Boolean(smoothing);

      if (source instanceof AS3BitmapData) {
        this._blitBitmapData(source, m, ct, bm, clip, sm);
      } else if (source instanceof AS3DisplayObject) {
        this._drawDisplayObject(source, m, ct, bm, clip, sm, true);
      }
      this._touch();
    }

    drawWithQuality(source, matrix, colorTransform, blendMode, clipRect, smoothing, quality) {
      void quality;
      this.draw(source, matrix, colorTransform, blendMode, clipRect, smoothing);
    }

    getColorBoundsRect(mask, color, findColor) {
      if (this._disposed) return new AS3Rectangle(0, 0, 0, 0);
      const m = Number(mask) >>> 0;
      const target = ((Number(color) >>> 0) & m) >>> 0;
      const wantMatch = findColor === undefined ? true : Boolean(findColor);
      let minX = this.width, minY = this.height, maxX = -1, maxY = -1;
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const v = (this.getPixel32(x, y) & m) >>> 0;
          if (wantMatch ? v === target : v !== target) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX) return new AS3Rectangle(0, 0, 0, 0);
      return new AS3Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1);
    }

    hitTest(firstPt, firstAlphaThreshold, secondObj, secondBmdPt, secondAlphaThreshold) {
      if (this._disposed || !firstPt || !secondObj) return false;
      const fx = Math.floor(Number(firstPt.x) || 0);
      const fy = Math.floor(Number(firstPt.y) || 0);
      const a1 = Number(firstAlphaThreshold) >>> 0;
      if (secondObj instanceof AS3Point) {
        const px = Math.floor(secondObj.x) - fx;
        const py = Math.floor(secondObj.y) - fy;
        if (px < 0 || py < 0 || px >= this.width || py >= this.height) return false;
        return ((this.getPixel32(px, py) >>> 24) & 0xff) >= a1;
      }
      if (secondObj instanceof AS3Rectangle) {
        const x0 = Math.max(0, Math.floor(secondObj.x) - fx);
        const y0 = Math.max(0, Math.floor(secondObj.y) - fy);
        const x1 = Math.min(this.width, Math.ceil(secondObj.x + secondObj.width) - fx);
        const y1 = Math.min(this.height, Math.ceil(secondObj.y + secondObj.height) - fy);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            if (((this.getPixel32(x, y) >>> 24) & 0xff) >= a1) return true;
          }
        }
        return false;
      }
      if (secondObj instanceof AS3BitmapData && !secondObj._disposed) {
        const sx = secondBmdPt ? Math.floor(Number(secondBmdPt.x) || 0) : 0;
        const sy = secondBmdPt ? Math.floor(Number(secondBmdPt.y) || 0) : 0;
        const a2 = secondAlphaThreshold === undefined ? 1 : (Number(secondAlphaThreshold) >>> 0);
        const x0 = Math.max(fx, sx);
        const y0 = Math.max(fy, sy);
        const x1 = Math.min(fx + this.width, sx + secondObj.width);
        const y1 = Math.min(fy + this.height, sy + secondObj.height);
        for (let wy = y0; wy < y1; wy++) {
          for (let wx = x0; wx < x1; wx++) {
            const p1 = (this.getPixel32(wx - fx, wy - fy) >>> 24) & 0xff;
            if (p1 >= a1) {
              const p2 = (secondObj.getPixel32(wx - sx, wy - sy) >>> 24) & 0xff;
              if (p2 >= a2) return true;
            }
          }
        }
        return false;
      }
      return false;
    }

    clone() {
      const copy = new AS3BitmapData(this.width, this.height, this.transparent, this._fillColor);
      if (this._pixels) {
        copy._pixels = new Uint32Array(this._pixels);
        copy._dirty = true;
      } else if (this._dataUrl) {
        copy._dataUrl = this._dataUrl;
        copy._dirty = false;
      }
      return copy;
    }

    toDataUrl() {
      if (this._disposed || this.width <= 0 || this.height <= 0) return '';
      if (!this._dirty && this._dataUrl) return this._dataUrl;
      this._dataUrl = encodeRgbaToPngDataUrl(this.width, this.height, this._pixels, this._fillColor);
      this._dirty = false;
      return this._dataUrl;
    }
  }

  Object.assign(NS, {
    AS3BitmapData,
  });
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
