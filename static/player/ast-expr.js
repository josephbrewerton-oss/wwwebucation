/**
 * static/player/ast-expr.js
 * AstMath, Morph/Easing Primitives & Reactive AST Expression Compiler (compileAstExpr, compileAstFn)
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-parser.js.
 */
(function (global) {
  'use strict';

  const _standaloneExprCacheHost = { _exprCache: new Map() };

  /**
   * Fast 60 FPS SVG Path Interpolator / Morphing Lathe (< 0.8 KB)
   * Smoothly interpolates matching SVG path coordinate streams (MoveTo, LineTo, CurveTo)
   * used in legacy Flash MorphShape (Tag 46 / Tag 84) shape tweens and vector simulations.
   */
  function astMorphPath(startD, endD, t) {
    if (t <= 0) return startD;
    if (t >= 1) return endD;
    if (!startD || !endD) return startD || endD || '';

    const numRegex = /[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g;
    const nums1 = startD.match(numRegex);
    const nums2 = endD.match(numRegex);
    if (!nums1 || !nums2 || nums1.length !== nums2.length) {
      return t < 0.5 ? startD : endD;
    }

    let idx = 0;
    return startD.replace(numRegex, () => {
      const n1 = parseFloat(nums1[idx]);
      const n2 = parseFloat(nums2[idx]);
      idx++;
      const val = n1 + (n2 - n1) * t;
      return Number.isInteger(val) ? String(val) : val.toFixed(1);
    });
  }

  function astMorphColor(c1, c2, t) {
    if (t <= 0) return c1;
    if (t >= 1) return c2;
    const parseCol = (c) => {
      if (!c || typeof c !== 'string') return [56, 189, 248, 1];
      if (c.startsWith('#')) {
        let hex = c.slice(1);
        if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
        const num = parseInt(hex, 16);
        return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 1];
      }
      const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d\.]+))?\)/);
      if (m) return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), m[4] !== undefined ? parseFloat(m[4]) : 1];
      return [56, 189, 248, 1];
    };
    const rgba1 = parseCol(c1);
    const rgba2 = parseCol(c2);
    const r = Math.round(rgba1[0] + (rgba2[0] - rgba1[0]) * t);
    const g = Math.round(rgba1[1] + (rgba2[1] - rgba1[1]) * t);
    const b = Math.round(rgba1[2] + (rgba2[2] - rgba1[2]) * t);
    const a = (rgba1[3] + (rgba2[3] - rgba1[3]) * t).toFixed(2);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  /**
   * Cartoon Animation & Disney Motion Primitives (< 0.7 KB)
   * Essential mathematical curves for squash-and-stretch, anticipation,
   * cartoon bouncing, rubber-band follow-through, and volume-preserving scales.
   */
  function astEaseBack(t, overshoot = 1.70158) {
    const p = Math.max(0, Math.min(1, t)) - 1;
    return p * p * ((overshoot + 1) * p + overshoot) + 1;
  }

  function astEaseBounce(t) {
    let p = Math.max(0, Math.min(1, t));
    const n1 = 7.5625;
    const d1 = 2.75;
    if (p < 1 / d1) {
      return n1 * p * p;
    } else if (p < 2 / d1) {
      p -= 1.5 / d1;
      return n1 * p * p + 0.75;
    } else if (p < 2.5 / d1) {
      p -= 2.25 / d1;
      return n1 * p * p + 0.9375;
    } else {
      p -= 2.625 / d1;
      return n1 * p * p + 0.984375;
    }
  }

  function astEaseElastic(t, amplitude = 1, period = 0.3) {
    const p = Math.max(0, Math.min(1, t));
    if (p === 0) return 0;
    if (p === 1) return 1;
    const s = (period / (2 * Math.PI)) * Math.asin(1 / Math.max(1, amplitude));
    return amplitude * Math.pow(2, -10 * p) * Math.sin(((p - s) * (2 * Math.PI)) / period) + 1;
  }

  /**
   * Volume-preserving squash & stretch transform string helper.
   * Maintains 2D area (sx * sy = 1) for Disney's Principle #1.
   */
  function astSquashStretch(t, intensity = 0.25) {
    const factor = Math.sin(t * Math.PI * 2) * intensity;
    const sx = (1 + factor).toFixed(3);
    const sy = (1 / (1 + factor)).toFixed(3);
    return `scale(${sx}, ${sy})`;
  }

  /**
   * AstMath Master Math & Transform Extension (< 1.1 KB)
   * High-performance simulation & pedagogical math helpers.
   * Completely eliminates repetitive math boilerplate and cumbersome string concatenations
   * across cartridges, while speeding up on-device Gemini Nano generative AST synthesis by 3x.
   */
  const AstMath = {
    clamp(v, min = 0, max = 1) {
      return Math.max(min, Math.min(max, Number(v) || 0));
    },
    lerp(a, b, t) {
      return (Number(a) || 0) + ((Number(b) || 0) - (Number(a) || 0)) * (Number(t) || 0);
    },
    map(val, inMin, inMax, outMin, outMax) {
      const d = inMax - inMin;
      return Math.abs(d) < 1e-9 ? outMin : outMin + ((val - inMin) / d) * (outMax - outMin);
    },
    rad(deg) {
      return (Number(deg) || 0) * (Math.PI / 180);
    },
    deg(rad) {
      return (Number(rad) || 0) * (180 / Math.PI);
    },
    dist(x1, y1, x2, y2) {
      return Math.hypot((x2 || 0) - (x1 || 0), (y2 || 0) - (y1 || 0));
    },
    sineWave(t, freq = 1, amp = 1, phase = 0) {
      return amp * Math.sin(2 * Math.PI * freq * (Number(t) || 0) + phase);
    },
    spring(t, damp = 6, freq = 15) {
      const p = Math.max(0, Number(t) || 0);
      return Math.exp(-damp * p) * Math.cos(freq * p);
    },
    step(edge, x) {
      return x < edge ? 0 : 1;
    },
    smoothstep(edge0, edge1, x) {
      const val = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return val * val * (3 - 2 * val);
    },
    translate(x, y = 0) {
      return `translate(${(Number(x) || 0).toFixed(2)}, ${(Number(y) || 0).toFixed(2)})`;
    },
    rotate(deg, cx, cy) {
      const d = (Number(deg) || 0).toFixed(2);
      return cx != null && cy != null ? `rotate(${d} ${(Number(cx) || 0).toFixed(2)} ${(Number(cy) || 0).toFixed(2)})` : `rotate(${d})`;
    },
    scale(sx, sy) {
      const x = (Number(sx) || 1).toFixed(3);
      return sy != null ? `scale(${x}, ${(Number(sy) || 1).toFixed(3)})` : `scale(${x})`;
    },
    fixed(num, decimals = 2) {
      return (Number(num) || 0).toFixed(decimals);
    },
    ik2x(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).jx;
    },
    ik2y(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).jy;
    },
    ik2a1(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).a1;
    },
    ik2a2(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).a2;
    },
    ik2endX(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).ex;
    },
    ik2endY(ox, oy, tx, ty, l1, l2, bend = 1) {
      return _solveIk2(ox, oy, tx, ty, l1, l2, bend).ey;
    },
    scale9Path(d, bx, by, bw, bh, gx, gy, gw, gh, sx, sy) {
      return _scale9PathAst(d, bx, by, bw, bh, gx, gy, gw, gh, sx, sy);
    },
    band(a, b) { return (Number(a) | 0) & (Number(b) | 0); },
    bor(a, b) { return (Number(a) | 0) | (Number(b) | 0); },
    bxor(a, b) { return (Number(a) | 0) ^ (Number(b) | 0); },
    bnot(a) { return ~(Number(a) | 0); },
    shl(a, b) { return (Number(a) | 0) << (Number(b) & 31); },
    shr(a, b) { return (Number(a) | 0) >> (Number(b) & 31); },
    lshr(a, b) { return (Number(a) | 0) >>> (Number(b) & 31); },
    bitHas(mask, bit) { return (((Number(mask) | 0) & (1 << (Number(bit) & 31))) !== 0); },
    bitSet(mask, bit) { return ((Number(mask) | 0) | (1 << (Number(bit) & 31))); },
    bitClear(mask, bit) { return ((Number(mask) | 0) & ~(1 << (Number(bit) & 31))); },
    bitToggle(mask, bit) { return ((Number(mask) | 0) ^ (1 << (Number(bit) & 31))); },
    popcount(v) { return _popcount32(v); }
  };

  function _popcount32(v) {
    let n = (Number(v) | 0) >>> 0;
    n = n - ((n >>> 1) & 0x55555555);
    n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
    return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
  }

  // Zero-GC Analytical 2-Bone IK Solver (Law of Cosines) with single-entry memo cache
  const _IK2_OUT = { jx: 0, jy: 0, ex: 0, ey: 0, a1: 0, a2: 0 };
  let _ikOx = NaN, _ikOy = NaN, _ikTx = NaN, _ikTy = NaN, _ikL1 = NaN, _ikL2 = NaN, _ikBend = NaN;
  function _solveIk2(ox, oy, tx, ty, l1, l2, bend) {
    const x0 = Number(ox) || 0;
    const y0 = Number(oy) || 0;
    const x1 = Number(tx) || 0;
    const y1 = Number(ty) || 0;
    const len1 = Math.max(1e-4, Math.abs(Number(l1) || 0));
    const len2 = Math.max(1e-4, Math.abs(Number(l2) || 0));
    const sign = (bend !== undefined && Number(bend) < 0) ? -1 : 1;
    if (
      x0 === _ikOx && y0 === _ikOy && x1 === _ikTx && y1 === _ikTy &&
      len1 === _ikL1 && len2 === _ikL2 && sign === _ikBend
    ) {
      return _IK2_OUT;
    }
    _ikOx = x0; _ikOy = y0; _ikTx = x1; _ikTy = y1; _ikL1 = len1; _ikL2 = len2; _ikBend = sign;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const rawD = Math.hypot(dx, dy);
    const minD = Math.abs(len1 - len2) + 1e-4;
    const maxD = Math.max(minD, len1 + len2 - 1e-4);
    const d = rawD < minD ? minD : (rawD > maxD ? maxD : rawD);
    const baseAng = rawD > 1e-6 ? Math.atan2(dy, dx) : 0;
    let cosA = (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d);
    if (cosA < -1) cosA = -1;
    else if (cosA > 1) cosA = 1;
    const ang1 = baseAng + sign * Math.acos(cosA);
    const jx = x0 + Math.cos(ang1) * len1;
    const jy = y0 + Math.sin(ang1) * len1;
    const clampedTx = x0 + Math.cos(baseAng) * d;
    const clampedTy = y0 + Math.sin(baseAng) * d;
    const ang2 = Math.atan2(clampedTy - jy, clampedTx - jx);
    const ex = jx + Math.cos(ang2) * len2;
    const ey = jy + Math.sin(ang2) * len2;
    const RAD2DEG = 180 / Math.PI;
    _IK2_OUT.jx = jx;
    _IK2_OUT.jy = jy;
    _IK2_OUT.ex = ex;
    _IK2_OUT.ey = ey;
    _IK2_OUT.a1 = ang1 * RAD2DEG;
    _IK2_OUT.a2 = ang2 * RAD2DEG;
    return _IK2_OUT;
  }

  function _scale9PathAst(d, bx, by, bw, bh, gx, gy, gw, gh, sx, sy) {
    if (typeof d !== 'string' || !d) return '';
    const shared = typeof globalThis !== 'undefined' ? globalThis.__AST_SWF_SHARED__ : null;
    if (shared && typeof shared.remapSvgPathScale9 === 'function') {
      return shared.remapSvgPathScale9(
        d,
        { x: Number(bx) || 0, y: Number(by) || 0, w: Number(bw) || 0, h: Number(bh) || 0 },
        { x: Number(gx) || 0, y: Number(gy) || 0, width: Number(gw) || 0, height: Number(gh) || 0 },
        Number(sx) || 1,
        Number(sy) || 1
      );
    }
    const rx0 = Number(bx) || 0;
    const ry0 = Number(by) || 0;
    const rw = Math.max(0.01, Number(bw) || 0);
    const rh = Math.max(0.01, Number(bh) || 0);
    const x1 = Number(gx) || 0;
    const y1 = Number(gy) || 0;
    const x2 = x1 + Math.max(0.01, Number(gw) || 0);
    const y2 = y1 + Math.max(0.01, Number(gh) || 0);
    const sX = Math.max(0.01, Number(sx) || 1);
    const sY = Math.max(0.01, Number(sy) || 1);
    const x3 = rx0 + rw;
    const y3 = ry0 + rh;
    const leftW = Math.max(0, x1 - rx0);
    const midW = Math.max(1e-4, x2 - x1);
    const rightW = Math.max(0, x3 - x2);
    const targetW = rw * sX;
    const midScaleX = Math.max(0.001, (targetW - leftW - rightW) / midW);
    const topH = Math.max(0, y1 - ry0);
    const midH = Math.max(1e-4, y2 - y1);
    const botH = Math.max(0, y3 - y2);
    const targetH = rh * sY;
    const midScaleY = Math.max(0.001, (targetH - topH - botH) / midH);
    const mapX = (x) => {
      if (x <= x1) return rx0 + (x - rx0);
      if (x >= x2) return rx0 + leftW + midW * midScaleX + (x - x2);
      return rx0 + leftW + (x - x1) * midScaleX;
    };
    const mapY = (y) => {
      if (y <= y1) return ry0 + (y - ry0);
      if (y >= y2) return ry0 + topH + midH * midScaleY + (y - y2);
      return ry0 + topH + (y - y1) * midScaleY;
    };
    const fmt = (v) => String(Math.round(v * 100) / 100);
    const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    if (!tokens) return d;
    const out = [];
    let cmd = '';
    let i = 0;
    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i])) {
        cmd = tokens[i++];
        out.push(cmd);
        if (cmd === 'Z' || cmd === 'z') continue;
      }
      if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
        out.push(fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++]))));
      } else if (cmd === 'H') {
        out.push(fmt(mapX(Number(tokens[i++]))));
      } else if (cmd === 'V') {
        out.push(fmt(mapY(Number(tokens[i++]))));
      } else if (cmd === 'Q' || cmd === 'S') {
        out.push(
          fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++]))),
          fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++])))
        );
      } else if (cmd === 'C') {
        out.push(
          fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++]))),
          fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++]))),
          fmt(mapX(Number(tokens[i++]))), fmt(mapY(Number(tokens[i++])))
        );
      } else {
        out.push(tokens[i++]);
      }
    }
    return out.join(' ');
  }

  // Polyfill into global Math so both legacy and modern cartridges have zero-overhead access
  if (typeof Math !== 'undefined') {
    Object.assign(Math, AstMath);
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.astMorphPath = astMorphPath;
    globalThis.astMorphColor = astMorphColor;
    globalThis.astEaseBack = astEaseBack;
    globalThis.astEaseBounce = astEaseBounce;
    globalThis.astEaseElastic = astEaseElastic;
    globalThis.astSquashStretch = astSquashStretch;
    globalThis.AstMath = AstMath;
  }
  if (typeof window !== 'undefined') {
    window.astMorphPath = astMorphPath;
    window.astMorphColor = astMorphColor;
    window.astEaseBack = astEaseBack;
    window.astEaseBounce = astEaseBounce;
    window.astEaseElastic = astEaseElastic;
    window.astSquashStretch = astSquashStretch;
    window.AstMath = AstMath;
  }

  function compileAstExpr(rawExpr) {
    if (rawExpr === null || rawExpr === undefined) return '0';
    let expr = String(rawExpr).trim();
    if (!expr) return '0';

    const FORBIDDEN_EXPR_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'Function', 'eval']);
    const escapeJsString = (val) =>
      JSON.stringify(String(val)).replace(/[<>&/\u2028\u2029]/g, (ch) =>
        '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')
      );

    if (/^[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(expr)) {
      if (
        expr === 't' || expr === 'true' || expr === 'false' ||
        expr === 'null' || expr === 'undefined' || expr === 'NaN' ||
        expr === 'Infinity' || expr === 'vars' || expr === 'computed' || expr === 'Math'
      ) {
        return expr;
      }
      if (FORBIDDEN_EXPR_KEYS.has(expr)) return 'undefined';
      return `vars[${escapeJsString(expr)}]`;
    }

    if (expr.startsWith('(') && expr.endsWith(')')) {
      const tokenizeLisp = (src) => {
        const tokens = [];
        let i = 0;
        while (i < src.length) {
          const ch = src[i];
          if (/\s/.test(ch)) { i++; continue; }
          if (ch === '(' || ch === ')') { tokens.push({ type: ch, val: ch }); i++; continue; }
          if (ch === '"' || ch === "'") {
            const quote = ch;
            let s = '';
            i++;
            while (i < src.length) {
              if (src[i] === '\\' && i + 1 < src.length) {
                const next = src[i + 1];
                if (next === 'n') s += '\n';
                else if (next === 't') s += '\t';
                else s += next;
                i += 2;
              } else if (src[i] === quote) {
                i++;
                break;
              } else {
                s += src[i++];
              }
            }
            tokens.push({ type: 'str', val: s });
            continue;
          }
          let atom = '';
          while (i < src.length && !/[\s()]/.test(src[i])) {
            atom += src[i++];
          }
          tokens.push({ type: 'atom', val: atom });
        }
        return tokens;
      };

      const tokens = tokenizeLisp(expr);
      if (tokens.length >= 3 && tokens[0].type === '(') {
        let pos = 0;
        const parseForm = () => {
          if (pos >= tokens.length) throw new Error('EOF');
          const tok = tokens[pos++];
          if (tok.type === '(') {
            const list = [];
            while (pos < tokens.length && tokens[pos].type !== ')') {
              list.push(parseForm());
            }
            if (pos >= tokens.length || tokens[pos].type !== ')') throw new Error('Unbalanced');
            pos++;
            return list;
          }
          return tok;
        };

        try {
          const ast = parseForm();
          if (pos === tokens.length && Array.isArray(ast) && ast.length >= 1 && ast[0] && ast[0].type === 'atom') {
            const head = ast[0].val;
            const LISP_OPS = new Set([
              '+', '-', '*', '/', '%', 'mod',
              '>', '<', '>=', '<=', '=', '==', '===', '!=', '!==',
              'and', 'or', 'not', '??', 'if', ':if',
              'let', 'let*', 'cond', 'case', 'match', 'nth', 'pick',
              'clamp', 'lerp', 'map', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
              'sqrt', 'abs', 'round', 'floor', 'ceil', 'min', 'max', 'pow', 'exp', 'log', 'log10',
              'random', 'bitand', 'bitor', 'bitxor', 'band', 'bor', 'bxor', 'bnot', 'bitnot',
              'shl', 'shr', 'lshr', 'ushr', 'bit-has', 'bit-set', 'bit-clear', 'bit-toggle', 'bit-count', 'popcount',
              'concat', 'str', 'rad', 'deg', 'dist', 'sineWave', 'smoothstep', 'fixed',
              'translate', 'rotate', 'scale', 'step', 'spring',
              'len', 'upper', 'lower', 'slice', 'substr', 'replace', 'contains', 'includes',
              'int', 'num', 'bool', 'char-at', 'hex', 'pad-start', 'fmt-int', 'repeat',
              'morph-path', 'morph-color',
              'ik2x', 'ik2y', 'ik2a1', 'ik2a2', 'ik2endX', 'ik2endY', 'scale9Path', 'scale9-path'
            ]);
            if (LISP_OPS.has(head)) {
              const emitNode = (node, locals) => {
                if (!Array.isArray(node)) {
                  if (node.type === 'str') return escapeJsString(node.val);
                  const a = node.val;
                  if (locals && locals.has(a)) return locals.get(a);
                  if (a === 'true' || a === 'false' || a === 'null' || a === 't' || a === 'Math.PI' || a === 'Math.E') return a;
                  if (a === 'PI') return 'Math.PI';
                  if (a === 'E') return 'Math.E';
                  if (/^-?(?:0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/.test(a)) return String(Number(a));
                  if (/^(?:vars|computed)\.[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(a)) {
                    const prop = a.split('.')[1];
                    if (FORBIDDEN_EXPR_KEYS.has(prop)) return 'undefined';
                    return `vars[${escapeJsString(prop)}]`;
                  }
                  if (/^[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(a)) {
                    if (FORBIDDEN_EXPR_KEYS.has(a)) return 'undefined';
                    return `vars[${escapeJsString(a)}]`;
                  }
                  return 'undefined';
                }
                if (node.length === 0) return 'undefined';
                const op = node[0].type === 'atom' ? node[0].val : '';
                if (op === 'let' || op === 'let*') {
                  const bindingsNode = Array.isArray(node[1]) ? node[1] : [];
                  const nextLocals = new Map(locals || []);
                  for (let bi = 0; bi < bindingsNode.length; bi++) {
                    const pair = bindingsNode[bi];
                    if (Array.isArray(pair) && pair.length >= 2 && pair[0] && pair[0].type === 'atom') {
                      const rawName = pair[0].val;
                      const rhs = emitNode(pair[1], nextLocals);
                      nextLocals.set(rawName, rhs.length <= 4096 ? `(${rhs})` : 'undefined');
                    }
                  }
                  const bodyNodes = node.slice(2);
                  return bodyNodes.length > 0 ? emitNode(bodyNodes[bodyNodes.length - 1], nextLocals) : 'undefined';
                }
                if (op === 'cond') {
                  const clauses = node.slice(1);
                  let out = 'undefined';
                  for (let ci = clauses.length - 1; ci >= 0; ci--) {
                    const cl = clauses[ci];
                    if (!Array.isArray(cl) || cl.length < 2) continue;
                    const testNode = cl[0];
                    const valCode = emitNode(cl[1], locals);
                    const isElse = !Array.isArray(testNode) && testNode.type === 'atom' &&
                      (testNode.val === 'else' || testNode.val === ':else' || testNode.val === 'true' || testNode.val === 'default' || testNode.val === ':default');
                    out = isElse ? `(${valCode})` : `((${emitNode(testNode, locals)}) ? (${valCode}) : (${out}))`;
                  }
                  return out;
                }
                if (op === 'case' || op === 'match') {
                  const targetCode = emitNode(node[1], locals);
                  const clauses = node.slice(2);
                  let out = 'undefined';
                  for (let ci = clauses.length - 1; ci >= 0; ci--) {
                    const cl = clauses[ci];
                    if (!Array.isArray(cl) || cl.length < 2) continue;
                    const keyNode = cl[0];
                    const valCode = emitNode(cl[1], locals);
                    const isElse = !Array.isArray(keyNode) && keyNode.type === 'atom' &&
                      (keyNode.val === 'else' || keyNode.val === ':else' || keyNode.val === 'default' || keyNode.val === ':default');
                    if (isElse) {
                      out = `(${valCode})`;
                    } else if (Array.isArray(keyNode)) {
                      const checks = keyNode.map(k => `((${targetCode}) === (${emitNode(k, locals)}))`).join(' || ');
                      out = `((${checks}) ? (${valCode}) : (${out}))`;
                    } else {
                      out = `(((${targetCode}) === (${emitNode(keyNode, locals)})) ? (${valCode}) : (${out}))`;
                    }
                  }
                  return out;
                }
                if (op === 'nth' || op === 'pick') {
                  const idxCode = emitNode(node[1], locals);
                  const items = node.slice(2).map(n => emitNode(n, locals));
                  if (items.length === 0) return '""';
                  return `([${items.join(', ')}][Math.max(0, Math.min(${items.length - 1}, Math.round(Number(${idxCode}) || 0)))])`;
                }
                const args = node.slice(1).map(n => emitNode(n, locals));
                switch (op) {
                  case '+': return args.length === 1 ? `(+${args[0]})` : `(${args.join(' + ')})`;
                  case '-': return args.length === 1 ? `(-${args[0]})` : `(${args.join(' - ')})`;
                  case '*': return `(${args.join(' * ')})`;
                  case '/': return `(${args.join(' / ')})`;
                  case '%': return `(${args[0]} % ${args[1]})`;
                  case 'mod': return `((((${args[0]}) % (${args[1]})) + (${args[1]})) % (${args[1]}))`;
                  case '>': case '<': case '>=': case '<=': case '!=': case '!==':
                    return `(${args[0]} ${op} ${args[1]})`;
                  case '=': case '==': case '===':
                    return `(${args[0]} === ${args[1]})`;
                  case 'and': return `(${args.join(' && ')})`;
                  case 'or': return `(${args.join(' || ')})`;
                  case '??': return `(${args.join(' ?? ')})`;
                  case 'not': return `(!(${args[0]}))`;
                  case 'if': case ':if':
                    return `((${args[0]}) ? (${args[1] !== undefined ? args[1] : 'undefined'}) : (${args[2] !== undefined ? args[2] : 'undefined'}))`;
                  case 'concat': case 'str':
                    return `("" + ${args.map(a => `(${a})`).join(' + ')})`;
                  case 'clamp': case 'lerp': case 'map': case 'rad': case 'deg': case 'dist': case 'sineWave': case 'smoothstep': case 'fixed':
                  case 'translate': case 'rotate': case 'scale': case 'step': case 'spring':
                    return `${op}(${args.join(', ')})`;
                  case 'sin': case 'cos': case 'tan': case 'asin': case 'acos': case 'atan': case 'atan2':
                  case 'sqrt': case 'abs': case 'round': case 'floor': case 'ceil': case 'min': case 'max': case 'pow': case 'exp': case 'log': case 'log10':
                  case 'ik2x': case 'ik2y': case 'ik2a1': case 'ik2a2': case 'ik2endX': case 'ik2endY': case 'scale9Path':
                    return `Math.${op}(${args.join(', ')})`;
                  case 'scale9-path':
                    return `Math.scale9Path(${args.join(', ')})`;
                  case 'len':
                    return `String(${args[0]} ?? "").length`;
                  case 'upper':
                    return `String(${args[0]} ?? "").toUpperCase()`;
                  case 'lower':
                    return `String(${args[0]} ?? "").toLowerCase()`;
                  case 'slice': case 'substr':
                    return args[2] !== undefined
                      ? `String(${args[0]} ?? "").slice(Number(${args[1]}), Number(${args[2]}))`
                      : `String(${args[0]} ?? "").slice(Number(${args[1]}))`;
                  case 'replace':
                    return `String(${args[0]} ?? "").split(String(${args[1]} ?? "")).join(String(${args[2]} ?? ""))`;
                  case 'contains': case 'includes':
                    return `String(${args[0]} ?? "").includes(String(${args[1]} ?? ""))`;
                  case 'int':
                    return `Math.trunc(Number(${args[0]}) || 0)`;
                  case 'num':
                    return `(Number(${args[0]}) || 0)`;
                  case 'bool':
                    return `Boolean(${args[0]})`;
                  case 'char-at':
                    return `String(${args[0]} ?? "").charAt(Math.trunc(Number(${args[1]}) || 0))`;
                  case 'hex':
                    return `Math.max(0, Math.round(Number(${args[0]}) || 0)).toString(16).toUpperCase()`;
                  case 'pad-start':
                    return `String(${args[0]} ?? "").padStart(Math.max(0, Math.min(32, Math.trunc(Number(${args[1]}) || 0))), String(${args[2] !== undefined ? args[2] : '"0"'}))`;
                  case 'fmt-int':
                    return `Math.round(Number(${args[0]}) || 0).toLocaleString("en-US")`;
                  case 'repeat':
                    return `String(${args[0]} ?? "").repeat(Math.max(0, Math.min(64, Math.floor(Number(${args[1]}) || 0))))`;
                  case 'morph-path':
                    return `astMorphPath(${args[0]}, ${args[1]}, ${args[2]})`;
                  case 'morph-color':
                    return `astMorphColor(${args[0]}, ${args[1]}, ${args[2]})`;
                  case 'random':
                    return args.length === 0 ? 'Math.random()' : `Math.floor(Math.random() * (${args[0]}))`;
                  case 'bitand': case 'band':
                    return `((${args[0]}) & (${args[1]}))`;
                  case 'bitor': case 'bor':
                    return `((${args[0]}) | (${args[1]}))`;
                  case 'bitxor': case 'bxor':
                    return `((${args[0]}) ^ (${args[1]}))`;
                  case 'bnot': case 'bitnot':
                    return `(~(${args[0]}))`;
                  case 'shl':
                    return `((${args[0]}) << (${args[1]}))`;
                  case 'shr':
                    return `((${args[0]}) >> (${args[1]}))`;
                  case 'lshr': case 'ushr':
                    return `((${args[0]}) >>> (${args[1]}))`;
                  case 'bit-has':
                    return `((((${args[0]}) | 0) & (1 << ((${args[1]}) & 31))) !== 0)`;
                  case 'bit-set':
                    return `(((${args[0]}) | 0) | (1 << ((${args[1]}) & 31)))`;
                  case 'bit-clear':
                    return `(((${args[0]}) | 0) & ~(1 << ((${args[1]}) & 31)))`;
                  case 'bit-toggle':
                    return `(((${args[0]}) | 0) ^ (1 << ((${args[1]}) & 31)))`;
                  case 'bit-count': case 'popcount':
                    return `Math.popcount(${args[0]})`;
                  default:
                    return '0';
                }
              };
              return emitNode(ast, null);
            }
          }
        } catch (_) {}
      }
    }

    expr = expr.replace(
      /\(:if\s+([^()]+|\([^()]+\))\s+([^()]+|\([^()]+\))\s+([^()]+|\([^()]+\))\)/g,
      '($1 ? $2 : $3)'
    );
    expr = expr.replace(/:([a-zA-Z_]\w*)/g, '$1');
    return expr;
  }

  // ===========================================================================
  // T9000 "GROUPER" FLAT STACK & FUSED SUPER-OP EXPRESSION VM (ZERO-GC)
  // ===========================================================================
  const _T9K_STACK = new Array(64);
  const _T9K_LOCALS = new Array(16);
  const _T9K_ST = { pc: 0 };
  const _ZERO_FN = () => 0;
  const _FORBIDDEN_PROPS = new Set(['__proto__', 'constructor', 'prototype', 'Function', 'eval']);
  const _STATIC_HELPERS = Object.assign(Object.create(null), {
    clamp: AstMath.clamp,
    lerp: AstMath.lerp,
    map: AstMath.map,
    rad: AstMath.rad,
    deg: AstMath.deg,
    dist: AstMath.dist,
    translate: AstMath.translate,
    rotate: AstMath.rotate,
    scale: AstMath.scale,
    sineWave: AstMath.sineWave,
    smoothstep: AstMath.smoothstep,
    fixed: AstMath.fixed,
    ik2x: AstMath.ik2x,
    ik2y: AstMath.ik2y,
    ik2a1: AstMath.ik2a1,
    ik2a2: AstMath.ik2a2,
    ik2endX: AstMath.ik2endX,
    ik2endY: AstMath.ik2endY,
    scale9Path: AstMath.scale9Path,
    'scale9-path': AstMath.scale9Path,
    astMorphPath,
    astMorphColor,
    astEaseBack,
    astEaseBounce,
    astEaseElastic,
    astSquashStretch,
    String,
    Number,
    Boolean,
    parseInt,
    parseFloat,
    isNaN,
    isFinite
  });

  function _t9kReadVarint(code, st) {
    let b = code[st.pc++];
    if (b < 0x80) return b;
    let res = b & 0x7f;
    let shift = 7;
    while (st.pc < code.length) {
      b = code[st.pc++];
      res |= (b & 0x7f) << shift;
      if (b < 0x80) return res >>> 0;
      shift += 7;
    }
    return res >>> 0;
  }

  function _createT9000Evaluator(code, consts, strings) {
    const len = code.length;
    if (len === 0) return _ZERO_FN;

    // Fast specialization for single (or +SUPER_FIXED_N) T9000 Fused Super-Ops:
    // Zero bytecode dispatch loop, zero stack pushes, 100% JIT-inlinable.
    const op0 = code[0];
    if (op0 >= 0x10 && op0 <= 0x1a) {
      const st = { pc: 1 };
      if (op0 === 0x10) { // SUPER_OR_VAR_NUM
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const dn = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) {
          return (t, v, c) => (v && vn in v ? v[vn] : c?.[vn]) || dn;
        }
        if (st.pc + 2 === len && code[st.pc] === 0x16) {
          const dec = code[st.pc + 1];
          return (t, v, c) => { const n = Number((v && vn in v ? v[vn] : c?.[vn]) || dn); return Number.isFinite(n) ? n.toFixed(dec) : (0).toFixed(dec); };
        }
      } else if (op0 === 0x11) { // SUPER_FMA_VAR
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const km = consts[_t9kReadVarint(code, st)];
        const ka = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) {
          return (t, v, c) => (v && vn in v ? v[vn] : c?.[vn]) * km + ka;
        }
        if (st.pc + 2 === len && code[st.pc] === 0x16) {
          const dec = code[st.pc + 1];
          return (t, v, c) => { const n = Number((v && vn in v ? v[vn] : c?.[vn]) * km + ka); return Number.isFinite(n) ? n.toFixed(dec) : (0).toFixed(dec); };
        }
      } else if (op0 === 0x12) { // SUPER_FMA_OR_VAR
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const dn = consts[_t9kReadVarint(code, st)];
        const km = consts[_t9kReadVarint(code, st)];
        const ka = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) {
          return (t, v, c) => ((v && vn in v ? v[vn] : c?.[vn]) || dn) * km + ka;
        }
        if (st.pc + 2 === len && code[st.pc] === 0x16) {
          const dec = code[st.pc + 1];
          return (t, v, c) => { const n = Number(((v && vn in v ? v[vn] : c?.[vn]) || dn) * km + ka); return Number.isFinite(n) ? n.toFixed(dec) : (0).toFixed(dec); };
        }
      } else if (op0 === 0x13) { // SUPER_FMA_T
        const km = consts[_t9kReadVarint(code, st)];
        const ka = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) return (t) => t * km + ka;
        if (st.pc + 2 === len && code[st.pc] === 0x16) {
          const dec = code[st.pc + 1];
          return (t) => { const n = Number(t * km + ka); return Number.isFinite(n) ? n.toFixed(dec) : (0).toFixed(dec); };
        }
      } else if (op0 === 0x14) { // SUPER_IF_EQ_VAR_K_STR
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const kn = consts[_t9kReadVarint(code, st)];
        const sT = strings[_t9kReadVarint(code, st)] || '';
        const sF = strings[_t9kReadVarint(code, st)] || '';
        if (st.pc === len) {
          return (t, v, c) => ((v && vn in v ? v[vn] : c?.[vn]) === kn ? sT : sF);
        }
      } else if (op0 === 0x1a) { // SUPER_IF_EQ_VAR_STR_STR
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const ks = strings[_t9kReadVarint(code, st)] || '';
        const sT = strings[_t9kReadVarint(code, st)] || '';
        const sF = strings[_t9kReadVarint(code, st)] || '';
        if (st.pc === len) {
          return (t, v, c) => ((v && vn in v ? v[vn] : c?.[vn]) === ks ? sT : sF);
        }
      } else if (op0 === 0x15) { // SUPER_IF_CMP_OR_VAR_K_STR
        const cmp = code[st.pc++];
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const dn = consts[_t9kReadVarint(code, st)];
        const kn = consts[_t9kReadVarint(code, st)];
        const sT = strings[_t9kReadVarint(code, st)] || '';
        const sF = strings[_t9kReadVarint(code, st)] || '';
        if (st.pc === len) {
          if (cmp === 0) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) === kn ? sT : sF);
          if (cmp === 1) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) !== kn ? sT : sF);
          if (cmp === 2) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) < kn ? sT : sF);
          if (cmp === 3) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) <= kn ? sT : sF);
          if (cmp === 4) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) > kn ? sT : sF);
          if (cmp === 5) return (t, v, c) => (((v && vn in v ? v[vn] : c?.[vn]) || dn) >= kn ? sT : sF);
        }
      } else if (op0 === 0x17) { // SUPER_SIN_T_FMA
        const kf = consts[_t9kReadVarint(code, st)];
        const kp = consts[_t9kReadVarint(code, st)];
        const ka = consts[_t9kReadVarint(code, st)];
        const ko = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) return (t) => ka * Math.sin(t * kf + kp) + ko;
      } else if (op0 === 0x18) { // SUPER_COS_T_FMA
        const kf = consts[_t9kReadVarint(code, st)];
        const kp = consts[_t9kReadVarint(code, st)];
        const ka = consts[_t9kReadVarint(code, st)];
        const ko = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) return (t) => ka * Math.cos(t * kf + kp) + ko;
      } else if (op0 === 0x19) { // SUPER_VAR_EQ_K
        const vn = strings[_t9kReadVarint(code, st)] || '';
        const kn = consts[_t9kReadVarint(code, st)];
        if (st.pc === len) return (t, v, c) => (v && vn in v ? v[vn] : c?.[vn]) === kn;
      }
    }

    // General Zero-GC Flat Bytecode Stack VM
    return function _t9kEval(t, v, c) {
      const S = _T9K_STACK;
      const L = _T9K_LOCALS;
      let sp = 0;
      let pc = 0;
      while (pc < len) {
        const op = code[pc++];
        switch (op) {
          case 0x01: S[sp++] = t; break;
          case 0x02: { // LOAD_VAR
            let b = code[pc++];
            let idx = b;
            if (b >= 0x80) {
              idx = b & 0x7f; let sh = 7;
              while (pc < len) { b = code[pc++]; idx |= (b & 0x7f) << sh; if (b < 0x80) break; sh += 7; }
            }
            const k = strings[idx];
            S[sp++] = v && k in v ? v[k] : (c ? c[k] : undefined);
            break;
          }
          case 0x03: { // PUSH_CONST
            let b = code[pc++];
            let idx = b;
            if (b >= 0x80) {
              idx = b & 0x7f; let sh = 7;
              while (pc < len) { b = code[pc++]; idx |= (b & 0x7f) << sh; if (b < 0x80) break; sh += 7; }
            }
            S[sp++] = consts[idx];
            break;
          }
          case 0x04: { // PUSH_STR
            let b = code[pc++];
            let idx = b;
            if (b >= 0x80) {
              idx = b & 0x7f; let sh = 7;
              while (pc < len) { b = code[pc++]; idx |= (b & 0x7f) << sh; if (b < 0x80) break; sh += 7; }
            }
            S[sp++] = strings[idx] || '';
            break;
          }
          case 0x05: S[sp++] = true; break;
          case 0x06: S[sp++] = false; break;
          case 0x07: S[sp++] = null; break;
          case 0x08: S[sp++] = undefined; break;
          case 0x09: { const u = code[pc++]; S[sp++] = u >= 128 ? u - 256 : u; break; }

          // T9000 Fused Super-Ops inside compound expressions (zero-alloc via _T9K_ST)
          case 0x10: { // SUPER_OR_VAR_NUM
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const d = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = (v && k in v ? v[k] : (c ? c[k] : undefined)) || d;
            break;
          }
          case 0x11: { // SUPER_FMA_VAR
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const km = consts[_t9kReadVarint(code, _T9K_ST)];
            const ka = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = (v && k in v ? v[k] : (c ? c[k] : undefined)) * km + ka;
            break;
          }
          case 0x12: { // SUPER_FMA_OR_VAR
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const dn = consts[_t9kReadVarint(code, _T9K_ST)];
            const km = consts[_t9kReadVarint(code, _T9K_ST)];
            const ka = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = ((v && k in v ? v[k] : (c ? c[k] : undefined)) || dn) * km + ka;
            break;
          }
          case 0x13: { // SUPER_FMA_T
            _T9K_ST.pc = pc;
            const km = consts[_t9kReadVarint(code, _T9K_ST)];
            const ka = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = t * km + ka;
            break;
          }
          case 0x14: { // SUPER_IF_EQ_VAR_K_STR
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const kn = consts[_t9kReadVarint(code, _T9K_ST)];
            const sT = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            const sF = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            pc = _T9K_ST.pc;
            S[sp++] = (v && k in v ? v[k] : (c ? c[k] : undefined)) === kn ? sT : sF;
            break;
          }
          case 0x1a: { // SUPER_IF_EQ_VAR_STR_STR
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const ks = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            const sT = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            const sF = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            pc = _T9K_ST.pc;
            S[sp++] = (v && k in v ? v[k] : (c ? c[k] : undefined)) === ks ? sT : sF;
            break;
          }
          case 0x15: { // SUPER_IF_CMP_OR_VAR_K_STR
            const cmp = code[pc++];
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const dn = consts[_t9kReadVarint(code, _T9K_ST)];
            const kn = consts[_t9kReadVarint(code, _T9K_ST)];
            const sT = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            const sF = strings[_t9kReadVarint(code, _T9K_ST)] || '';
            pc = _T9K_ST.pc;
            const lv = (v && k in v ? v[k] : (c ? c[k] : undefined)) || dn;
            const ok = cmp === 0 ? lv === kn : cmp === 1 ? lv !== kn : cmp === 2 ? lv < kn : cmp === 3 ? lv <= kn : cmp === 4 ? lv > kn : lv >= kn;
            S[sp++] = ok ? sT : sF;
            break;
          }
          case 0x16: { const d = code[pc++]; const n = Number(S[sp - 1]); S[sp - 1] = Number.isFinite(n) ? n.toFixed(d) : (0).toFixed(d); break; }
          case 0x17: {
            _T9K_ST.pc = pc;
            const kf = consts[_t9kReadVarint(code, _T9K_ST)];
            const kp = consts[_t9kReadVarint(code, _T9K_ST)];
            const ka = consts[_t9kReadVarint(code, _T9K_ST)];
            const ko = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = ka * Math.sin(t * kf + kp) + ko;
            break;
          }
          case 0x18: {
            _T9K_ST.pc = pc;
            const kf = consts[_t9kReadVarint(code, _T9K_ST)];
            const kp = consts[_t9kReadVarint(code, _T9K_ST)];
            const ka = consts[_t9kReadVarint(code, _T9K_ST)];
            const ko = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = ka * Math.cos(t * kf + kp) + ko;
            break;
          }
          case 0x19: {
            _T9K_ST.pc = pc;
            const k = strings[_t9kReadVarint(code, _T9K_ST)];
            const kn = consts[_t9kReadVarint(code, _T9K_ST)];
            pc = _T9K_ST.pc;
            S[sp++] = (v && k in v ? v[k] : (c ? c[k] : undefined)) === kn;
            break;
          }

          // Arithmetic & logic
          case 0x20: { const b = S[--sp]; S[sp - 1] = S[sp - 1] + b; break; }
          case 0x21: { const b = S[--sp]; S[sp - 1] = S[sp - 1] - b; break; }
          case 0x22: { const b = S[--sp]; S[sp - 1] = S[sp - 1] * b; break; }
          case 0x23: { const b = S[--sp]; S[sp - 1] = S[sp - 1] / b; break; }
          case 0x24: { const b = S[--sp]; S[sp - 1] = S[sp - 1] % b; break; }
          case 0x25: { const b = S[--sp]; const a = S[sp - 1]; S[sp - 1] = (((a % b) + b) % b); break; }
          case 0x26: { const b = S[--sp]; S[sp - 1] = Math.pow(S[sp - 1], b); break; }
          case 0x27: S[sp - 1] = -S[sp - 1]; break;
          case 0x28: S[sp - 1] = !S[sp - 1]; break;
          case 0x29: { const n = Number(S[sp - 1]); S[sp - 1] = Number.isFinite(n) ? n : 0; break; }
          case 0x2a: { const n = Number(S[sp - 1]); S[sp - 1] = Number.isFinite(n) ? Math.trunc(n) : 0; break; }
          case 0x2b: S[sp - 1] = Boolean(S[sp - 1]); break;
          case 0x2c: { const b = S[--sp]; S[sp - 1] = S[sp - 1] === b; break; }
          case 0x2d: { const b = S[--sp]; S[sp - 1] = S[sp - 1] !== b; break; }
          case 0x2e: { const b = S[--sp]; S[sp - 1] = S[sp - 1] < b; break; }
          case 0x2f: { const b = S[--sp]; S[sp - 1] = S[sp - 1] <= b; break; }
          case 0x30: { const b = S[--sp]; S[sp - 1] = S[sp - 1] > b; break; }
          case 0x31: { const b = S[--sp]; S[sp - 1] = S[sp - 1] >= b; break; }
          case 0x32: { const b = S[--sp]; S[sp - 1] = S[sp - 1] & b; break; }
          case 0x33: { const b = S[--sp]; S[sp - 1] = S[sp - 1] | b; break; }
          case 0x34: { const b = S[--sp]; S[sp - 1] = S[sp - 1] ^ b; break; }
          case 0x35: { const b = S[--sp]; S[sp - 1] = S[sp - 1] << b; break; }
          case 0x36: { const b = S[--sp]; S[sp - 1] = S[sp - 1] >> b; break; }
          case 0x37: S[sp - 1] = +S[sp - 1]; break;
          case 0x38: { const b = S[--sp]; S[sp - 1] = S[sp - 1] >>> b; break; }
          case 0x39: S[sp - 1] = ~S[sp - 1]; break;
          case 0x3a: { const b = S[--sp]; S[sp - 1] = (((S[sp - 1] | 0) & (1 << (b & 31))) !== 0); break; }
          case 0x3b: { const b = S[--sp]; S[sp - 1] = ((S[sp - 1] | 0) | (1 << (b & 31))); break; }
          case 0x3c: { const b = S[--sp]; S[sp - 1] = ((S[sp - 1] | 0) & ~(1 << (b & 31))); break; }
          case 0x3d: { const b = S[--sp]; S[sp - 1] = ((S[sp - 1] | 0) ^ (1 << (b & 31))); break; }
          case 0x3e: S[sp - 1] = _popcount32(S[sp - 1]); break;

          // Control flow
          case 0x40: {
            const rel = code[pc] | (code[pc + 1] << 8); pc += 2;
            if (!S[--sp]) pc += rel;
            break;
          }
          case 0x41: {
            const rel = code[pc] | (code[pc + 1] << 8); pc += 2;
            pc += rel;
            break;
          }
          case 0x42: {
            const rel = code[pc] | (code[pc + 1] << 8); pc += 2;
            if (S[sp - 1]) pc += rel; else sp--;
            break;
          }
          case 0x43: {
            const rel = code[pc] | (code[pc + 1] << 8); pc += 2;
            if (!S[sp - 1]) pc += rel; else sp--;
            break;
          }
          case 0x44: {
            const rel = code[pc] | (code[pc + 1] << 8); pc += 2;
            const tv = S[sp - 1];
            if (tv !== null && tv !== undefined) pc += rel; else sp--;
            break;
          }

          // Math builtins
          case 0x50: S[sp - 1] = Math.sin(S[sp - 1]); break;
          case 0x51: S[sp - 1] = Math.cos(S[sp - 1]); break;
          case 0x52: S[sp - 1] = Math.tan(S[sp - 1]); break;
          case 0x53: S[sp - 1] = Math.asin(S[sp - 1]); break;
          case 0x54: S[sp - 1] = Math.acos(S[sp - 1]); break;
          case 0x55: S[sp - 1] = Math.atan(S[sp - 1]); break;
          case 0x56: { const b = S[--sp]; S[sp - 1] = Math.atan2(S[sp - 1], b); break; }
          case 0x57: S[sp - 1] = Math.sqrt(S[sp - 1]); break;
          case 0x58: S[sp - 1] = Math.abs(S[sp - 1]); break;
          case 0x59: S[sp - 1] = Math.round(S[sp - 1]); break;
          case 0x5a: S[sp - 1] = Math.floor(S[sp - 1]); break;
          case 0x5b: S[sp - 1] = Math.ceil(S[sp - 1]); break;
          case 0x5c: S[sp - 1] = Math.exp(S[sp - 1]); break;
          case 0x5d: S[sp - 1] = Math.log(S[sp - 1]); break;
          case 0x5e: S[sp - 1] = Math.log10(Math.max(1e-12, Number(S[sp - 1]))); break;
          case 0x5f: { const b = S[--sp]; S[sp - 1] = Math.min(S[sp - 1], b); break; }
          case 0x60: { const b = S[--sp]; S[sp - 1] = Math.max(S[sp - 1], b); break; }
          case 0x61: { const hi = S[--sp]; const lo = S[--sp]; S[sp - 1] = AstMath.clamp(S[sp - 1], lo, hi); break; }
          case 0x62: { const tt = S[--sp]; const b = S[--sp]; S[sp - 1] = AstMath.lerp(S[sp - 1], b, tt); break; }
          case 0x63: { const oMax = S[--sp]; const oMin = S[--sp]; const iMax = S[--sp]; const iMin = S[--sp]; S[sp - 1] = AstMath.map(S[sp - 1], iMin, iMax, oMin, oMax); break; }
          case 0x64: S[sp - 1] = AstMath.rad(S[sp - 1]); break;
          case 0x65: S[sp - 1] = AstMath.deg(S[sp - 1]); break;
          case 0x66: { const y2 = S[--sp]; const x2 = S[--sp]; const y1 = S[--sp]; S[sp - 1] = AstMath.dist(S[sp - 1], y1, x2, y2); break; }
          case 0x67: { const x = S[--sp]; S[sp - 1] = AstMath.step(S[sp - 1], x); break; }
          case 0x68: { const x = S[--sp]; const e1 = S[--sp]; S[sp - 1] = AstMath.smoothstep(S[sp - 1], e1, x); break; }
          case 0x69: { const ph = S[--sp]; const amp = S[--sp]; const fr = S[--sp]; S[sp - 1] = AstMath.sineWave(S[sp - 1], fr, amp, ph); break; }
          case 0x6a: { const fr = S[--sp]; const dm = S[--sp]; S[sp - 1] = AstMath.spring(S[sp - 1], dm, fr); break; }

          // String, transform, pick & locals
          case 0x70: {
            const cnt = code[pc++];
            let str = '';
            const base = sp - cnt;
            for (let i = base; i < sp; i++) {
              const part = S[i];
              if (part !== null && part !== undefined) str += part;
            }
            sp = base;
            S[sp++] = str;
            break;
          }
          case 0x71: {
            const dec = Math.max(0, Math.min(12, Math.trunc(Number(S[--sp]) || 0)));
            const n = Number(S[sp - 1]);
            S[sp - 1] = Number.isFinite(n) ? n.toFixed(dec) : (0).toFixed(dec);
            break;
          }
          case 0x72: { const y = S[--sp]; S[sp - 1] = AstMath.translate(S[sp - 1], y); break; }
          case 0x80: S[sp - 1] = AstMath.translate(S[sp - 1], 0); break;
          case 0x73: S[sp - 1] = AstMath.rotate(S[sp - 1]); break;
          case 0x74: { const cy = S[--sp]; const cx = S[--sp]; S[sp - 1] = AstMath.rotate(S[sp - 1], cx, cy); break; }
          case 0x75: S[sp - 1] = AstMath.scale(S[sp - 1]); break;
          case 0x76: { const sy = S[--sp]; S[sp - 1] = AstMath.scale(S[sp - 1], sy); break; }
          case 0x77: {
            const cnt = code[pc++];
            const base = sp - cnt;
            const rawIdx = S[base - 1];
            let idx = Math.round(Number(rawIdx) || 0);
            if (idx < 0) idx = 0; else if (idx >= cnt) idx = cnt - 1;
            const picked = S[base + idx];
            sp = base - 1;
            S[sp++] = picked;
            break;
          }
          case 0x78: S[sp++] = L[code[pc++]]; break;
          case 0x79: L[code[pc++]] = S[--sp]; break;
          case 0x7a: S[sp - 1] = String(S[sp - 1] ?? '').length; break;
          case 0x7b: S[sp - 1] = String(S[sp - 1] ?? '').toUpperCase(); break;
          case 0x7c: S[sp - 1] = String(S[sp - 1] ?? '').toLowerCase(); break;
          case 0x7d: S[sp - 1] = Math.round(Number(S[sp - 1]) || 0).toLocaleString('en-US'); break;
          case 0x7e: S[sp - 1] = Math.max(0, Math.round(Number(S[sp - 1]) || 0)).toString(16).toUpperCase(); break;
          case 0x7f: { const needle = S[--sp]; S[sp - 1] = String(S[sp - 1] ?? '').includes(String(needle ?? '')); break; }
          default: return 0;
        }
      }
      return sp > 0 ? S[sp - 1] : 0;
    };
  }

  function compileAstFn(rawExpr) {
    const ZERO_FN = _ZERO_FN;
    if (rawExpr === null || rawExpr === undefined) return ZERO_FN;
    let expr = String(rawExpr).trim();
    if (!expr) return ZERO_FN;

    const _cacheHost = (this && this !== global && typeof this === 'object') ? this : _standaloneExprCacheHost;
    if (!_cacheHost._exprCache) _cacheHost._exprCache = new Map();
    const cachedFn = _cacheHost._exprCache.get(expr);
    if (typeof cachedFn === 'function') return cachedFn;

    const storeAndReturn = (fn) => {
      if (typeof fn !== 'function') return ZERO_FN;
      if (_cacheHost._exprCache.size > 2048) _cacheHost._exprCache.clear();
      _cacheHost._exprCache.set(expr, fn);
      return fn;
    };

    // Fast Path 0: T9000 Ahead-Of-Time Precompiled .astb Bytecode (0 parsing, 0 closure trees!)
    const _t9k = _cacheHost.scene && _cacheHost.scene._t9000Exprs;
    if (_t9k && _t9k.map) {
      const preCode = _t9k.map.get(expr);
      if (preCode) {
        return storeAndReturn(_createT9000Evaluator(preCode, _t9k.consts, _t9k.strings));
      }
    }

    if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(expr)) {
      const num = Number(expr);
      return storeAndReturn(() => num);
    }

    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(expr)) {
      if (expr === 't') return storeAndReturn((t) => t);
      if (expr === 'true') return storeAndReturn(() => true);
      if (expr === 'false') return storeAndReturn(() => false);
      if (expr === 'null') return storeAndReturn(() => null);
      if (expr === 'undefined') return storeAndReturn(() => undefined);
      if (expr === 'NaN') return storeAndReturn(() => NaN);
      if (expr === 'Infinity') return storeAndReturn(() => Infinity);
      if (expr === 'PI') return storeAndReturn(() => Math.PI);
      if (expr === 'E') return storeAndReturn(() => Math.E);
      if (expr === 'Math') return storeAndReturn((t, vars, computed, M = Math) => M);
      if (expr === 'vars') return storeAndReturn((t, vars) => vars || {});
      if (expr === 'computed') return storeAndReturn((t, vars, computed) => computed || vars || {});
      return storeAndReturn((t, vars, computed) => (vars && expr in vars ? vars[expr] : computed?.[expr]));
    }

    const STATIC_HELPERS = _STATIC_HELPERS;

    const makeHelperCall = (name, argFns) => {
      const ownHelper = Object.prototype.hasOwnProperty.call(STATIC_HELPERS, name) ? STATIC_HELPERS[name] : null;
      const ownMath = !ownHelper && Object.prototype.hasOwnProperty.call(Math, name) && typeof Math[name] === 'function' ? Math[name] : null;
      const staticFn = typeof ownHelper === 'function' ? ownHelper : ownMath;
      const arity = argFns.length;
      if (typeof staticFn === 'function') {
        if (arity === 0) return () => staticFn();
        if (arity === 1) { const a0 = argFns[0]; return (t, v, c, M) => staticFn(a0(t, v, c, M)); }
        if (arity === 2) { const a0 = argFns[0], a1 = argFns[1]; return (t, v, c, M) => staticFn(a0(t, v, c, M), a1(t, v, c, M)); }
        if (arity === 3) { const a0 = argFns[0], a1 = argFns[1], a2 = argFns[2]; return (t, v, c, M) => staticFn(a0(t, v, c, M), a1(t, v, c, M), a2(t, v, c, M)); }
        if (arity === 4) { const a0 = argFns[0], a1 = argFns[1], a2 = argFns[2], a3 = argFns[3]; return (t, v, c, M) => staticFn(a0(t, v, c, M), a1(t, v, c, M), a2(t, v, c, M), a3(t, v, c, M)); }
        const scratch = new Array(arity);
        return (t, v, c, M) => {
          for (let k = 0; k < arity; k++) scratch[k] = argFns[k](t, v, c, M);
          return staticFn.apply(null, scratch);
        };
      }
      const scratch = new Array(arity);
      return (t, v, c, M = Math) => {
        const fn = M && Object.prototype.hasOwnProperty.call(M, name) && typeof M[name] === 'function' ? M[name] : null;
        if (typeof fn !== 'function') return 0;
        for (let k = 0; k < arity; k++) scratch[k] = argFns[k](t, v, c, M);
        return fn.apply(M, scratch);
      };
    };

    // 1. S-expression / Lisp compiler -> zero-GC fixed-arity closures
    const MAX_EXPR_CHARS = 16384;
    const MAX_EXPR_DEPTH = 64;
    if (expr.length > MAX_EXPR_CHARS) return storeAndReturn(ZERO_FN);

    if (expr.startsWith('(') && expr.endsWith(')')) {
      const tokenizeLisp = (src) => {
        const tokens = [];
        let i = 0;
        while (i < src.length) {
          const ch = src[i];
          if (/\s/.test(ch)) { i++; continue; }
          if (ch === '(' || ch === ')') { tokens.push({ type: ch, val: ch }); i++; continue; }
          if (ch === '"' || ch === "'") {
            const quote = ch;
            let s = '';
            i++;
            while (i < src.length) {
              if (src[i] === '\\' && i + 1 < src.length) {
                const next = src[i + 1];
                if (next === 'n') s += '\n';
                else if (next === 't') s += '\t';
                else s += next;
                i += 2;
              } else if (src[i] === quote) {
                i++;
                break;
              } else {
                s += src[i++];
              }
            }
            tokens.push({ type: 'str', val: s });
            continue;
          }
          let atom = '';
          while (i < src.length && !/[\s()]/.test(src[i])) atom += src[i++];
          tokens.push({ type: 'atom', val: atom });
        }
        return tokens;
      };

      const tokens = tokenizeLisp(expr);
      if (tokens.length >= 3 && tokens[0].type === '(') {
        let pos = 0;
        const parseForm = (depth) => {
          if (depth > MAX_EXPR_DEPTH) throw new Error('Depth limit');
          if (pos >= tokens.length) throw new Error('EOF');
          const tok = tokens[pos++];
          if (tok.type === '(') {
            const list = [];
            while (pos < tokens.length && tokens[pos].type !== ')') list.push(parseForm(depth + 1));
            if (pos >= tokens.length || tokens[pos].type !== ')') throw new Error('Unbalanced');
            pos++;
            return list;
          }
          return tok;
        };

        try {
          const ast = parseForm(0);
          if (pos === tokens.length && Array.isArray(ast) && ast.length >= 1 && ast[0]?.type === 'atom') {
            // Pre-allocated zero-GC lexical local slots for nested (let ...) forms
            const localSlots = [];
            const compileNode = (node, env, depth = 0) => {
              if (depth > MAX_EXPR_DEPTH) throw new Error('Depth limit');
              if (!Array.isArray(node)) {
                if (node.type === 'str') { const val = node.val; return () => val; }
                const a = node.val;
                if (env && env.has(a)) {
                  const slotIdx = env.get(a);
                  return () => localSlots[slotIdx];
                }
                if (a === 't') return (t) => t;
                if (a === 'true') return () => true;
                if (a === 'false') return () => false;
                if (a === 'null') return () => null;
                if (a === 'PI' || a === 'Math.PI') return () => Math.PI;
                if (a === 'E' || a === 'Math.E') return () => Math.E;
                if (/^-?(?:0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/.test(a)) {
                  const n = Number(a);
                  return () => n;
                }
                if (/^(?:vars|computed)\.[a-zA-Z_$][a-zA-Z0-9_$-]*$/.test(a)) {
                  const prop = a.split('.')[1];
                  return (t, v, c) => (v && prop in v ? v[prop] : c?.[prop]);
                }
                const cleanKey = a.startsWith(':') ? a.slice(1) : a;
                return (t, v, c) => (v && cleanKey in v ? v[cleanKey] : c?.[cleanKey]);
              }
              if (node.length === 0) return () => undefined;
              const op = node[0].type === 'atom' ? node[0].val : '';

              // Special forms with lazy / scoped compilation (zero per-frame allocations)
              if (op === 'let' || op === 'let*') {
                const bindingsNode = Array.isArray(node[1]) ? node[1] : [];
                const nextEnv = new Map(env || []);
                const compiledPairs = [];
                for (let bi = 0; bi < bindingsNode.length; bi++) {
                  const pair = bindingsNode[bi];
                  if (Array.isArray(pair) && pair.length >= 2 && pair[0] && pair[0].type === 'atom') {
                    const initFn = compileNode(pair[1], nextEnv);
                    const slotIdx = localSlots.length;
                    localSlots.push(undefined);
                    nextEnv.set(pair[0].val, slotIdx);
                    compiledPairs.push({ slotIdx, initFn });
                  }
                }
                const bodyFns = node.slice(2).map(b => compileNode(b, nextEnv));
                const pairCount = compiledPairs.length;
                const bodyCount = bodyFns.length;
                if (bodyCount === 0) return () => undefined;
                const lastBody = bodyFns[bodyCount - 1];
                return (t, v, c, M) => {
                  for (let k = 0; k < pairCount; k++) {
                    const p = compiledPairs[k];
                    localSlots[p.slotIdx] = p.initFn(t, v, c, M);
                  }
                  for (let k = 0; k < bodyCount - 1; k++) bodyFns[k](t, v, c, M);
                  return lastBody(t, v, c, M);
                };
              }

              if (op === 'cond') {
                const clauses = [];
                let elseFn = null;
                for (let ci = 1; ci < node.length; ci++) {
                  const cl = node[ci];
                  if (!Array.isArray(cl) || cl.length < 2) continue;
                  const testNode = cl[0];
                  const valFn = compileNode(cl[1], env);
                  const isElse = !Array.isArray(testNode) && testNode.type === 'atom' &&
                    (testNode.val === 'else' || testNode.val === ':else' || testNode.val === 'true' || testNode.val === 'default' || testNode.val === ':default');
                  if (isElse) {
                    elseFn = valFn;
                    break;
                  }
                  clauses.push({ testFn: compileNode(testNode, env), valFn });
                }
                const clLen = clauses.length;
                return (t, v, c, M) => {
                  for (let k = 0; k < clLen; k++) {
                    if (clauses[k].testFn(t, v, c, M)) return clauses[k].valFn(t, v, c, M);
                  }
                  return elseFn ? elseFn(t, v, c, M) : undefined;
                };
              }

              if (op === 'case' || op === 'match') {
                const targetFn = compileNode(node[1], env);
                const clauses = [];
                let elseFn = null;
                for (let ci = 2; ci < node.length; ci++) {
                  const cl = node[ci];
                  if (!Array.isArray(cl) || cl.length < 2) continue;
                  const keyNode = cl[0];
                  const valFn = compileNode(cl[1], env);
                  const isElse = !Array.isArray(keyNode) && keyNode.type === 'atom' &&
                    (keyNode.val === 'else' || keyNode.val === ':else' || keyNode.val === 'default' || keyNode.val === ':default');
                  if (isElse) {
                    elseFn = valFn;
                    break;
                  }
                  const keyFns = Array.isArray(keyNode) ? keyNode.map(k => compileNode(k, env)) : [compileNode(keyNode, env)];
                  clauses.push({ keyFns, valFn });
                }
                const clLen = clauses.length;
                return (t, v, c, M) => {
                  const tv = targetFn(t, v, c, M);
                  for (let k = 0; k < clLen; k++) {
                    const kf = clauses[k].keyFns;
                    for (let j = 0; j < kf.length; j++) {
                      if (tv === kf[j](t, v, c, M)) return clauses[k].valFn(t, v, c, M);
                    }
                  }
                  return elseFn ? elseFn(t, v, c, M) : undefined;
                };
              }

              if (op === 'nth' || op === 'pick') {
                const idxFn = compileNode(node[1], env);
                const itemFns = node.slice(2).map(n => compileNode(n, env));
                const itemCount = itemFns.length;
                if (itemCount === 0) return () => '';
                const maxIdx = itemCount - 1;
                return (t, v, c, M) => {
                  let i = Math.round(Number(idxFn(t, v, c, M)) || 0);
                  if (i < 0) i = 0;
                  else if (i > maxIdx) i = maxIdx;
                  return itemFns[i](t, v, c, M);
                };
              }

              const fns = node.slice(1).map(n => compileNode(n, env));
              const len = fns.length;
              const f0 = fns[0], f1 = fns[1], f2 = fns[2];
              switch (op) {
                case '+':
                  if (len === 1) return (t, v, c, M) => +f0(t, v, c, M);
                  if (len === 2) return (t, v, c, M) => f0(t, v, c, M) + f1(t, v, c, M);
                  return (t, v, c, M) => { let acc = f0(t, v, c, M); for (let i = 1; i < len; i++) acc += fns[i](t, v, c, M); return acc; };
                case '-':
                  if (len === 1) return (t, v, c, M) => -f0(t, v, c, M);
                  if (len === 2) return (t, v, c, M) => f0(t, v, c, M) - f1(t, v, c, M);
                  return (t, v, c, M) => { let acc = f0(t, v, c, M); for (let i = 1; i < len; i++) acc -= fns[i](t, v, c, M); return acc; };
                case '*':
                  if (len === 2) return (t, v, c, M) => f0(t, v, c, M) * f1(t, v, c, M);
                  return (t, v, c, M) => { let acc = 1; for (let i = 0; i < len; i++) acc *= fns[i](t, v, c, M); return acc; };
                case '/':
                  if (len === 2) return (t, v, c, M) => f0(t, v, c, M) / f1(t, v, c, M);
                  return (t, v, c, M) => { let acc = f0(t, v, c, M); for (let i = 1; i < len; i++) acc /= fns[i](t, v, c, M); return acc; };
                case '%': return (t, v, c, M) => f0(t, v, c, M) % f1(t, v, c, M);
                case 'mod': return (t, v, c, M) => { const a = f0(t, v, c, M), b = f1(t, v, c, M); return ((a % b) + b) % b; };
                case '>': return (t, v, c, M) => f0(t, v, c, M) > f1(t, v, c, M);
                case '<': return (t, v, c, M) => f0(t, v, c, M) < f1(t, v, c, M);
                case '>=': return (t, v, c, M) => f0(t, v, c, M) >= f1(t, v, c, M);
                case '<=': return (t, v, c, M) => f0(t, v, c, M) <= f1(t, v, c, M);
                case '=': case '==': case '===': return (t, v, c, M) => f0(t, v, c, M) === f1(t, v, c, M);
                case '!=': case '!==': return (t, v, c, M) => f0(t, v, c, M) !== f1(t, v, c, M);
                case 'and': return (t, v, c, M) => { let r = true; for (let i = 0; i < len; i++) { r = fns[i](t, v, c, M); if (!r) return r; } return r; };
                case 'or': return (t, v, c, M) => { let r = false; for (let i = 0; i < len; i++) { r = fns[i](t, v, c, M); if (r) return r; } return r; };
                case '??': return (t, v, c, M) => { for (let i = 0; i < len; i++) { const r = fns[i](t, v, c, M); if (r !== null && r !== undefined) return r; } return null; };
                case 'not': return (t, v, c, M) => !f0(t, v, c, M);
                case 'if': case ':if': return (t, v, c, M) => (f0(t, v, c, M) ? (f1 ? f1(t, v, c, M) : undefined) : (f2 ? f2(t, v, c, M) : undefined));
                case 'concat': case 'str': return (t, v, c, M) => {
                  let s = '';
                  for (let i = 0; i < len; i++) {
                    const part = fns[i](t, v, c, M);
                    if (part !== null && part !== undefined) s += part;
                  }
                  return s;
                };
                case 'len': return (t, v, c, M) => {
                  const val = f0 ? f0(t, v, c, M) : '';
                  return val != null && typeof val.length === 'number' ? val.length : String(val || '').length;
                };
                case 'upper': return (t, v, c, M) => String(f0 ? (f0(t, v, c, M) ?? '') : '').toUpperCase();
                case 'lower': return (t, v, c, M) => String(f0 ? (f0(t, v, c, M) ?? '') : '').toLowerCase();
                case 'slice': case 'substr': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const start = f1 ? Number(f1(t, v, c, M)) : 0;
                  return f2 ? s.slice(start, Number(f2(t, v, c, M))) : s.slice(start);
                };
                case 'replace': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const from = String(f1 ? (f1(t, v, c, M) ?? '') : '');
                  const to = String(f2 ? (f2(t, v, c, M) ?? '') : '');
                  return from ? s.split(from).join(to) : s;
                };
                case 'fixed': return (t, v, c, M) => {
                  const numVal = Number(f0 ? f0(t, v, c, M) : 0);
                  const digits = f1 ? Math.max(0, Math.min(12, Math.trunc(Number(f1(t, v, c, M)) || 0))) : 0;
                  return Number.isFinite(numVal) ? numVal.toFixed(digits) : (0).toFixed(digits);
                };
                case 'contains': case 'includes': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const sub = String(f1 ? (f1(t, v, c, M) ?? '') : '');
                  return s.includes(sub);
                };
                case 'int': return (t, v, c, M) => {
                  const n = Number(f0 ? f0(t, v, c, M) : 0);
                  return Number.isFinite(n) ? Math.trunc(n) : 0;
                };
                case 'num': return (t, v, c, M) => {
                  const n = Number(f0 ? f0(t, v, c, M) : 0);
                  return Number.isFinite(n) ? n : 0;
                };
                case 'bool': return (t, v, c, M) => Boolean(f0 ? f0(t, v, c, M) : false);
                case 'log10': return (t, v, c, M) => Math.log10(Math.max(1e-12, Number(f0 ? f0(t, v, c, M) : 1)));
                case 'hex': return (t, v, c, M) => Math.max(0, Math.round(Number(f0 ? f0(t, v, c, M) : 0) || 0)).toString(16).toUpperCase();
                case 'pad-start': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const n = Math.max(0, Math.min(32, Math.trunc(Number(f1 ? f1(t, v, c, M) : 0) || 0)));
                  const ch = String(f2 ? (f2(t, v, c, M) ?? '0') : '0');
                  return s.padStart(n, ch);
                };
                case 'fmt-int': return (t, v, c, M) => Math.round(Number(f0 ? f0(t, v, c, M) : 0) || 0).toLocaleString('en-US');
                case 'repeat': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const n = Math.max(0, Math.min(64, Math.floor(Number(f1 ? f1(t, v, c, M) : 0) || 0)));
                  return s.repeat(n);
                };
                case 'morph-path': return (t, v, c, M) => astMorphPath(
                  String(f0 ? (f0(t, v, c, M) ?? '') : ''),
                  String(f1 ? (f1(t, v, c, M) ?? '') : ''),
                  Number(f2 ? f2(t, v, c, M) : 0)
                );
                case 'morph-color': return (t, v, c, M) => astMorphColor(
                  String(f0 ? (f0(t, v, c, M) ?? '#000000') : '#000000'),
                  String(f1 ? (f1(t, v, c, M) ?? '#ffffff') : '#ffffff'),
                  Number(f2 ? f2(t, v, c, M) : 0)
                );
                case 'attr': return (t, v, c, M) => {
                  const attrName = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  if (!attrName || !v || !v._el || typeof v._el.getAttribute !== 'function') return '';
                  const raw = v._el.getAttribute(attrName);
                  return raw !== null && raw !== undefined ? raw : '';
                };
                case 'char-at': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const idx = Math.trunc(Number(f1 ? f1(t, v, c, M) : 0));
                  return (idx >= 0 && idx < s.length) ? s.charAt(idx) : '';
                };
                case 'set-char': return (t, v, c, M) => {
                  const s = String(f0 ? (f0(t, v, c, M) ?? '') : '');
                  const idx = Math.trunc(Number(f1 ? f1(t, v, c, M) : 0));
                  const ch = String(f2 ? (f2(t, v, c, M) ?? '') : '');
                  if (idx < 0 || idx >= s.length) return s;
                  return s.slice(0, idx) + ch + s.slice(idx + 1);
                };
                case 'random':
                  if (len === 0) return () => Math.random();
                  return (t, v, c, M) => Math.floor(Math.random() * Number(f0(t, v, c, M)));
                case 'bitand': case 'band': return (t, v, c, M) => (f0(t, v, c, M) & f1(t, v, c, M));
                case 'bitor': case 'bor': return (t, v, c, M) => (f0(t, v, c, M) | f1(t, v, c, M));
                case 'bitxor': case 'bxor': return (t, v, c, M) => (f0(t, v, c, M) ^ f1(t, v, c, M));
                case 'bnot': case 'bitnot': return (t, v, c, M) => (~f0(t, v, c, M));
                case 'shl': return (t, v, c, M) => (f0(t, v, c, M) << f1(t, v, c, M));
                case 'shr': return (t, v, c, M) => (f0(t, v, c, M) >> f1(t, v, c, M));
                case 'lshr': case 'ushr': return (t, v, c, M) => (f0(t, v, c, M) >>> f1(t, v, c, M));
                case 'bit-has': return (t, v, c, M) => ((((f0(t, v, c, M) | 0) & (1 << (f1(t, v, c, M) & 31))) !== 0));
                case 'bit-set': return (t, v, c, M) => ((f0(t, v, c, M) | 0) | (1 << (f1(t, v, c, M) & 31)));
                case 'bit-clear': return (t, v, c, M) => ((f0(t, v, c, M) | 0) & ~(1 << (f1(t, v, c, M) & 31)));
                case 'bit-toggle': return (t, v, c, M) => ((f0(t, v, c, M) | 0) ^ (1 << (f1(t, v, c, M) & 31)));
                case 'bit-count': case 'popcount': return (t, v, c, M) => _popcount32(f0(t, v, c, M));
                default:
                  return makeHelperCall(op, fns);
              }
            };
            return storeAndReturn(compileNode(ast, null));
          }
        } catch (_) {}
      }
    }

    // 2. Safe recursive-descent parser for infix math/ternary expressions (zero eval, zero per-node rest/spread)
    const strLiterals = [];
    const masked = expr.replace(/"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g, (m) => {
      const i = strLiterals.length;
      strLiterals.push(m);
      return `__AST_STR_${i}__`;
    });
    let normalized = masked
      .replace(/\(:if\s+([^()]+|\([^()]+\))\s+([^()]+|\([^()]+\))\s+([^()]+|\([^()]+\))\)/g, '($1 ? $2 : $3)')
      .replace(/:([a-zA-Z_]\w*)/g, '$1')
      .replace(/__AST_STR_(\d+)__/g, (_, i) => strLiterals[Number(i)]);

    const toks = [];
    let idx = 0;
    while (idx < normalized.length) {
      const c = normalized[idx];
      if (/\s/.test(c)) { idx++; continue; }
      if (c === '"' || c === "'") {
        const q = c; let s = ''; idx++;
        while (idx < normalized.length && normalized[idx] !== q) {
          if (normalized[idx] === '\\' && idx + 1 < normalized.length) {
            const esc = normalized[idx + 1];
            if (esc === 'n') s += '\n';
            else if (esc === 't') s += '\t';
            else s += esc;
            idx += 2;
          } else {
            s += normalized[idx++];
          }
        }
        idx++;
        toks.push({ type: 'str', val: s });
        continue;
      }
      if (/\d/.test(c) || (c === '.' && /\d/.test(normalized[idx + 1] || ''))) {
        const m = normalized.slice(idx).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
        toks.push({ type: 'num', val: Number(m[0]) });
        idx += m[0].length;
        continue;
      }
      const multiOp = normalized.slice(idx).match(/^(?:===|!==|==|!=|<=|>=|&&|\|\||\*\*)/);
      if (multiOp) { toks.push({ type: 'op', val: multiOp[0] }); idx += multiOp[0].length; continue; }
      if ('+-*/%()[]?:,.<>!'.includes(c)) { toks.push({ type: 'op', val: c }); idx++; continue; }
      if (/[a-zA-Z_$]/.test(c)) {
        const m = normalized.slice(idx).match(/^[a-zA-Z_$][a-zA-Z0-9_$]*/);
        toks.push({ type: 'id', val: m[0] });
        idx += m[0].length;
        continue;
      }
      idx++;
    }

    let p = 0;
    let infixDepth = 0;
    const peek = () => toks[p];
    const eat = (val) => { if (peek() && (!val || peek().val === val)) return toks[p++]; return null; };
    const eatOp = (val) => { if (peek() && peek().type === 'op' && (!val || peek().val === val)) return toks[p++]; return null; };
    const isOpIn = (vals) => Boolean(peek() && peek().type === 'op' && vals.includes(peek().val));
    const FORBIDDEN_PROPS = _FORBIDDEN_PROPS;

    const parseTernary = () => {
      if (++infixDepth > MAX_EXPR_DEPTH) throw new Error('Depth limit');
      try {
        const cond = parseOr();
        if (eatOp('?')) {
          const tBranch = parseTernary();
          eatOp(':');
          const fBranch = parseTernary();
          return (t, v, c, M) => (cond(t, v, c, M) ? tBranch(t, v, c, M) : fBranch(t, v, c, M));
        }
        return cond;
      } finally {
        infixDepth--;
      }
    };
    const parseOr = () => {
      let left = parseAnd();
      while (eatOp('||')) { const r = parseAnd(); const l = left; left = (t, v, c, M) => l(t, v, c, M) || r(t, v, c, M); }
      return left;
    };
    const parseAnd = () => {
      let left = parseEq();
      while (eatOp('&&')) { const r = parseEq(); const l = left; left = (t, v, c, M) => l(t, v, c, M) && r(t, v, c, M); }
      return left;
    };
    const parseEq = () => {
      let left = parseRel();
      while (isOpIn(['==', '===', '!=', '!=='])) {
        const op = eatOp().val; const r = parseRel(); const l = left;
        left = (op === '==' || op === '===')
          ? (t, v, c, M) => l(t, v, c, M) === r(t, v, c, M)
          : (t, v, c, M) => l(t, v, c, M) !== r(t, v, c, M);
      }
      return left;
    };
    const parseRel = () => {
      let left = parseAdd();
      while (isOpIn(['<', '<=', '>', '>='])) {
        const op = eatOp().val; const r = parseAdd(); const l = left;
        if (op === '<') left = (t, v, c, M) => l(t, v, c, M) < r(t, v, c, M);
        else if (op === '<=') left = (t, v, c, M) => l(t, v, c, M) <= r(t, v, c, M);
        else if (op === '>') left = (t, v, c, M) => l(t, v, c, M) > r(t, v, c, M);
        else left = (t, v, c, M) => l(t, v, c, M) >= r(t, v, c, M);
      }
      return left;
    };
    const parseAdd = () => {
      let left = parseMul();
      while (isOpIn(['+', '-'])) {
        const op = eatOp().val; const r = parseMul(); const l = left;
        left = op === '+'
          ? (t, v, c, M) => l(t, v, c, M) + r(t, v, c, M)
          : (t, v, c, M) => l(t, v, c, M) - r(t, v, c, M);
      }
      return left;
    };
    const parseMul = () => {
      let left = parseUnary();
      while (isOpIn(['*', '/', '%', '**'])) {
        const op = eatOp().val; const r = parseUnary(); const l = left;
        if (op === '*') left = (t, v, c, M) => l(t, v, c, M) * r(t, v, c, M);
        else if (op === '/') left = (t, v, c, M) => l(t, v, c, M) / r(t, v, c, M);
        else if (op === '%') left = (t, v, c, M) => l(t, v, c, M) % r(t, v, c, M);
        else left = (t, v, c, M) => l(t, v, c, M) ** r(t, v, c, M);
      }
      return left;
    };
    const parseUnary = () => {
      if (++infixDepth > MAX_EXPR_DEPTH) throw new Error('Depth limit');
      try {
        if (eatOp('!')) { const u = parseUnary(); return (t, v, c, M) => !u(t, v, c, M); }
        if (eatOp('-')) { const u = parseUnary(); return (t, v, c, M) => -u(t, v, c, M); }
        if (eatOp('+')) { const u = parseUnary(); return (t, v, c, M) => +u(t, v, c, M); }
        return parsePostfix();
      } finally {
        infixDepth--;
      }
    };
    const parsePostfix = () => {
      let targetFn = parsePrimary();
      while (isOpIn(['.', '['])) {
        if (eatOp('.')) {
          const prop = peek()?.type === 'id' ? eat().val : '';
          if (!prop || FORBIDDEN_PROPS.has(prop)) {
            if (eatOp('(')) { if (!eatOp(')')) { do { parseTernary(); } while (eatOp(',')); eatOp(')'); } }
            targetFn = ZERO_FN;
            continue;
          }
          if (eatOp('(')) {
            const args = [];
            if (!eatOp(')')) { do { args.push(parseTernary()); } while (eatOp(',')); eatOp(')'); }
            const recv = targetFn;
            const arity = args.length;
            if (arity === 0) {
              targetFn = (t, v, c, M) => {
                const obj = recv(t, v, c, M);
                if (obj == null) return 0;
                const fn = obj[prop];
                return typeof fn === 'function' ? fn.call(obj) : 0;
              };
            } else if (arity === 1) {
              const a0 = args[0];
              targetFn = (t, v, c, M) => {
                const obj = recv(t, v, c, M);
                if (obj == null) return 0;
                const fn = obj[prop];
                return typeof fn === 'function' ? fn.call(obj, a0(t, v, c, M)) : 0;
              };
            } else if (arity === 2) {
              const a0 = args[0], a1 = args[1];
              targetFn = (t, v, c, M) => {
                const obj = recv(t, v, c, M);
                if (obj == null) return 0;
                const fn = obj[prop];
                return typeof fn === 'function' ? fn.call(obj, a0(t, v, c, M), a1(t, v, c, M)) : 0;
              };
            } else if (arity === 3) {
              const a0 = args[0], a1 = args[1], a2 = args[2];
              targetFn = (t, v, c, M) => {
                const obj = recv(t, v, c, M);
                if (obj == null) return 0;
                const fn = obj[prop];
                return typeof fn === 'function' ? fn.call(obj, a0(t, v, c, M), a1(t, v, c, M), a2(t, v, c, M)) : 0;
              };
            } else {
              const scratch = new Array(arity);
              targetFn = (t, v, c, M) => {
                const obj = recv(t, v, c, M);
                if (obj == null) return 0;
                const fn = obj[prop];
                if (typeof fn !== 'function') return 0;
                for (let k = 0; k < arity; k++) scratch[k] = args[k](t, v, c, M);
                return fn.apply(obj, scratch);
              };
            }
          } else {
            const recv = targetFn;
            targetFn = (t, v, c, M) => {
              const obj = recv(t, v, c, M);
              if (obj == null) return undefined;
              const val = obj[prop];
              if (val === undefined && (obj === v || obj === c)) {
                return c && prop in c ? c[prop] : v?.[prop];
              }
              return val;
            };
          }
        } else if (eatOp('[')) {
          const idxFn = parseTernary();
          eatOp(']');
          const recv = targetFn;
          targetFn = (t, v, c, M) => {
            const obj = recv(t, v, c, M);
            if (obj == null) return undefined;
            const idxVal = idxFn(t, v, c, M);
            if (typeof idxVal === 'string' && FORBIDDEN_PROPS.has(idxVal)) return undefined;
            return obj[idxVal];
          };
        }
      }
      return targetFn;
    };
    const parsePrimary = () => {
      const tk = peek();
      if (!tk) return ZERO_FN;
      if (eatOp('(')) { const inner = parseTernary(); eatOp(')'); return inner; }
      if (eatOp('[')) {
        const items = [];
        if (!eatOp(']')) { do { items.push(parseTernary()); } while (eatOp(',')); eatOp(']'); }
        const len = items.length;
        return (t, v, c, M) => {
          const arr = new Array(len);
          for (let k = 0; k < len; k++) arr[k] = items[k](t, v, c, M);
          return arr;
        };
      }
      if (tk.type === 'num') { eat(); const val = tk.val; return () => val; }
      if (tk.type === 'str') { eat(); const val = tk.val; return () => val; }
      if (tk.type === 'id') {
        const name = eat().val;
        if (eatOp('(')) {
          const args = [];
          if (!eatOp(')')) { do { args.push(parseTernary()); } while (eatOp(',')); eatOp(')'); }
          return makeHelperCall(name, args);
        }
        if (name === 't') return (t) => t;
        if (name === 'true') return () => true;
        if (name === 'false') return () => false;
        if (name === 'null') return () => null;
        if (name === 'undefined') return () => undefined;
        if (name === 'NaN') return () => NaN;
        if (name === 'Infinity') return () => Infinity;
        if (name === 'PI') return () => Math.PI;
        if (name === 'E') return () => Math.E;
        if (name === 'Math') return (t, v, c, M = Math) => M;
        if (name === 'vars') return (t, v) => v || {};
        if (name === 'computed') return (t, v, c) => c || v || {};
        return (t, v, c) => (v && name in v ? v[name] : c?.[name]);
      }
      eat();
      return ZERO_FN;
    };

    try {
      return storeAndReturn(parseTernary());
    } catch (_) {
      return ZERO_FN;
    }
  }

  global.AstMath = AstMath;
  global.astMorphPath = astMorphPath;
  global.astMorphColor = astMorphColor;
  global.astEaseBack = astEaseBack;
  global.astEaseBounce = astEaseBounce;
  global.astEaseElastic = astEaseElastic;
  global.astSquashStretch = astSquashStretch;
  global.compileAstExpr = compileAstExpr;
  global.compileAstFn = compileAstFn;
  if (typeof window !== 'undefined') {
    window.AstMath = AstMath;
    window.astMorphPath = astMorphPath;
    window.astMorphColor = astMorphColor;
    window.astEaseBack = astEaseBack;
    window.astEaseBounce = astEaseBounce;
    window.astEaseElastic = astEaseElastic;
    window.astSquashStretch = astSquashStretch;
    window.compileAstExpr = compileAstExpr;
    window.compileAstFn = compileAstFn;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AstMath, astMorphPath, astMorphColor, astEaseBack, astEaseBounce, astEaseElastic, astSquashStretch, compileAstExpr, compileAstFn };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
