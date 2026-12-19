/**
 * static/player/ast-primitives.js
 * Lumina Player — Shared Empty Primitive Vector Shape Catalogue
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const FONT = 'system-ui, -apple-system, sans-serif';
  const CATALOGUE = Object.create(null);

  const num = (v, fb) => (v === undefined || v === null || v === '' ? fb : (Number.isFinite(Number(v)) ? Number(v) : fb));
  const bool = (v, fb) => {
    if (v === undefined || v === null || v === '') return fb;
    if (typeof v === 'boolean') return v;
    const s = String(v).trim().toLowerCase();
    return s === 'true' || s === '1' || s === 'yes' ? true : (s === 'false' || s === '0' || s === 'no' ? false : fb);
  };
  const str = (v, fb) => (v === undefined || v === null || v === '' ? fb : String(v));
  const fmt = (n) => { const r = Math.round(n * 100) / 100; return Object.is(r, -0) ? '0' : String(r); };
  const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeId = (raw) => (raw ? String(raw).replace(/[^a-zA-Z0-9_:-]/g, '') : '');

  function baseStyle(spec, stroke, sw) {
    const a = {
      fill: str(spec.fill, 'none'),
      stroke: str(spec.stroke, stroke || '#94a3b8'),
      'stroke-width': fmt(num(spec.strokeWidth, sw || 2)),
    };
    if (spec.fillOpacity !== undefined && spec.fillOpacity !== null && spec.fillOpacity !== '') a['fill-opacity'] = fmt(num(spec.fillOpacity, 1));
    if (spec.strokeOpacity !== undefined && spec.strokeOpacity !== null && spec.strokeOpacity !== '') a['stroke-opacity'] = fmt(num(spec.strokeOpacity, 1));
    if (spec.dash) a['stroke-dasharray'] = str(spec.dash, '');
    return a;
  }

  function elNode(tag, pid, suffix, attrs, style, text) {
    const out = pid && suffix ? { id: `${pid}-${suffix}` } : {};
    if (attrs) Object.assign(out, attrs);
    if (style) Object.assign(out, style);
    return text !== undefined ? { tag, attrs: out, text: String(text) } : { tag, attrs: out };
  }

  function addLabel(nodes, pid, x, y, spec, st, defSize, weight, noPe) {
    if (!spec.label) return;
    const a = {
      x: fmt(x), y: fmt(y), 'text-anchor': 'middle',
      fill: str(spec.labelFill, st.stroke),
      'font-size': fmt(num(spec.fontSize, defSize || 12)),
      'font-weight': weight || '700', 'font-family': FONT,
    };
    if (noPe) a['pointer-events'] = 'none';
    nodes.push(elNode('text', pid, 'label', a, null, spec.label));
  }

  function polyPts(sides, r, deg0) {
    const n = Math.max(3, Math.min(32, Math.round(sides)));
    const rad0 = ((deg0 !== undefined ? deg0 : -90) * Math.PI) / 180;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rad0 + (i * 2 * Math.PI) / n;
      pts.push(`${fmt(Math.cos(a) * r)},${fmt(Math.sin(a) * r)}`);
    }
    return pts.join(' ');
  }

  function register(kind, def) {
    if (!kind || !def || typeof def.build !== 'function') return false;
    const key = String(kind).trim().toLowerCase();
    CATALOGUE[key] = {
      kind: key,
      category: def.category || 'general',
      origin: def.origin || 'top-left',
      description: def.description || '',
      defaults: Object.freeze(Object.assign({}, def.defaults || {})),
      build: def.build,
    };
    return true;
  }

  // 1. card
  register('card', {
    category: 'ui', origin: 'top-left', description: 'Empty rounded card shell with optional header bar',
    defaults: { w: 200, h: 130, rx: 12, header: 0 },
    build(s, pid) {
      const w = Math.max(16, num(s.w, 200)), h = Math.max(16, num(s.h, 130));
      const rx = Math.max(0, Math.min(Math.min(w, h) / 2, num(s.rx, 12)));
      const hdr = Math.max(0, Math.min(h - 8, num(s.header, 0)));
      const st = baseStyle(s, '#94a3b8', 2);
      const nodes = [elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st)];
      if (hdr > 0) {
        const d = `M 0 ${fmt(hdr)} L 0 ${fmt(rx)} Q 0 0 ${fmt(rx)} 0 L ${fmt(w - rx)} 0 Q ${fmt(w)} 0 ${fmt(w)} ${fmt(rx)} L ${fmt(w)} ${fmt(hdr)} Z`;
        nodes.push(elNode('path', pid, 'header', {
          d, fill: str(s.headerFill, st.stroke), 'fill-opacity': s.headerFill ? '1' : '0.14',
          stroke: st.stroke, 'stroke-width': fmt(Math.max(1, num(s.strokeWidth, 2) * 0.75)),
        }));
      }
      addLabel(nodes, pid, w / 2, hdr > 0 ? hdr * 0.65 : h * 0.54, s, st, 13);
      return nodes;
    },
  });

  // 2. pill
  register('pill', {
    category: 'ui', origin: 'top-left', description: 'Empty capsule pill/tag frame',
    defaults: { w: 120, h: 32 },
    build(s, pid) {
      const w = Math.max(16, num(s.w, 120)), h = Math.max(12, num(s.h, 32)), rx = num(s.rx, h / 2);
      const st = baseStyle(s, '#94a3b8', 1.8);
      const nodes = [elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st)];
      addLabel(nodes, pid, w / 2, h * 0.66, s, st, 12);
      return nodes;
    },
  });

  // 3. panel
  register('panel', {
    category: 'ui', origin: 'top-left', description: 'Empty instrument panel frame with corner bolts',
    defaults: { w: 280, h: 170, rx: 10, bolts: true },
    build(s, pid) {
      const w = Math.max(32, num(s.w, 280)), h = Math.max(32, num(s.h, 170)), rx = Math.max(0, num(s.rx, 10));
      const st = baseStyle(s, '#64748b', 2);
      const nodes = [
        elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st),
        elNode('rect', null, null, { x: '5', y: '5', width: fmt(Math.max(4, w - 10)), height: fmt(Math.max(4, h - 10)), rx: fmt(Math.max(0, rx - 3)), fill: 'none', stroke: st.stroke, 'stroke-opacity': '0.35', 'stroke-width': '1' }),
      ];
      if (bool(s.bolts, true)) {
        for (const [bx, by] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) {
          nodes.push(elNode('circle', null, null, { cx: fmt(bx), cy: fmt(by), r: '2.5', fill: 'none', stroke: st.stroke, 'stroke-opacity': '0.6', 'stroke-width': '1' }));
        }
      }
      return nodes;
    },
  });

  // 4. planet
  register('planet', {
    category: 'science', origin: 'center', description: 'Empty planet sphere shell with optional ring and rim arc',
    defaults: { r: 46, ring: false, ringTilt: -18, rim: true },
    build(s, pid) {
      const r = Math.max(6, num(s.r, 46)), hasRing = bool(s.ring, false), tilt = num(s.ringTilt, -18);
      const st = baseStyle(s, '#38bdf8', 2), rStroke = str(s.ringStroke, st.stroke);
      const nodes = [];
      if (hasRing) {
        nodes.push(elNode('ellipse', pid, 'ring-back', {
          cx: '0', cy: '0', rx: fmt(r * 1.75), ry: fmt(r * 0.42), fill: 'none',
          stroke: rStroke, 'stroke-opacity': '0.55', 'stroke-width': fmt(Math.max(1.2, num(s.strokeWidth, 2) * 0.9)),
          transform: `rotate(${fmt(tilt)})`,
        }));
      }
      nodes.push(elNode('circle', pid, 'body', { cx: '0', cy: '0', r: fmt(r) }, st));
      if (bool(s.rim, true)) {
        const rr = r * 0.78;
        nodes.push(elNode('path', pid, 'rim', {
          d: `M ${fmt(-rr * 0.7)} ${fmt(-rr * 0.55)} A ${fmt(rr)} ${fmt(rr)} 0 0 1 ${fmt(rr * 0.55)} ${fmt(-rr * 0.7)}`,
          fill: 'none', stroke: st.stroke, 'stroke-opacity': '0.45', 'stroke-width': '1.5', 'stroke-linecap': 'round',
        }));
      }
      if (hasRing) {
        const rx = r * 1.75, ry = r * 0.42;
        nodes.push(elNode('path', pid, 'ring', {
          d: `M ${fmt(-rx)} 0 A ${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(rx)} 0`,
          fill: 'none', stroke: rStroke, 'stroke-width': fmt(Math.max(1.4, num(s.strokeWidth, 2))),
          'stroke-linecap': 'round', transform: `rotate(${fmt(tilt)})`,
        }));
      }
      addLabel(nodes, pid, 0, r + 18, s, st, 12);
      return nodes;
    },
  });

  // 5. atom
  register('atom', {
    category: 'science', origin: 'center', description: 'Empty atom shell with nucleus and orbital or Bohr rings',
    defaults: { r: 54, shells: 3, mode: 'orbital', nucleusR: 10 },
    build(s, pid) {
      const r = Math.max(14, num(s.r, 54)), shells = Math.max(1, Math.min(6, Math.round(num(s.shells, 3))));
      const bohr = str(s.mode, 'orbital').toLowerCase() === 'bohr';
      const nucR = Math.max(3, Math.min(r * 0.45, num(s.nucleusR, Math.max(6, r * 0.18))));
      const st = baseStyle(s, '#22d3ee', 1.8), nodes = [];
      for (let i = 0; i < shells; i++) {
        if (bohr) {
          nodes.push(elNode('circle', pid, `orbit-${i}`, { cx: '0', cy: '0', r: fmt(nucR + ((r - nucR) * (i + 1)) / shells), fill: 'none', stroke: st.stroke, 'stroke-width': st['stroke-width'], 'stroke-opacity': '0.78' }));
        } else {
          nodes.push(elNode('ellipse', pid, `orbit-${i}`, { cx: '0', cy: '0', rx: fmt(r), ry: fmt(r * 0.38), fill: 'none', stroke: st.stroke, 'stroke-width': st['stroke-width'], 'stroke-opacity': '0.78', transform: `rotate(${fmt((i * 180) / shells)})` }));
        }
      }
      nodes.push(elNode('circle', pid, 'nucleus', { cx: '0', cy: '0', r: fmt(nucR), fill: str(s.nucleusFill, st.fill), stroke: str(s.nucleusStroke, st.stroke), 'stroke-width': st['stroke-width'] }));
      addLabel(nodes, pid, 0, r + 18, s, st, 12);
      return nodes;
    },
  });

  // 6. beaker
  register('beaker', {
    category: 'science', origin: 'top-left', description: 'Empty lab beaker with spout and graduation ticks',
    defaults: { w: 84, h: 110, ticks: 4 },
    build(s, pid) {
      const w = Math.max(28, num(s.w, 84)), h = Math.max(36, num(s.h, 110)), ticks = Math.max(0, Math.min(10, Math.round(num(s.ticks, 4))));
      const st = baseStyle(s, '#cbd5e1', 2), lip = Math.min(10, w * 0.12), rad = Math.min(10, w * 0.14);
      const d = `M 0 0 L ${fmt(lip)} ${fmt(lip * 0.8)} L ${fmt(lip)} ${fmt(h - rad)} Q ${fmt(lip)} ${fmt(h)} ${fmt(lip + rad)} ${fmt(h)} L ${fmt(w - rad)} ${fmt(h)} Q ${fmt(w)} ${fmt(h)} ${fmt(w)} ${fmt(h - rad)} L ${fmt(w)} 0`;
      const nodes = [elNode('path', pid, 'body', { d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, st)];
      for (let i = 1; i <= ticks; i++) {
        const ty = h - (h * 0.78 * i) / (ticks + 1), tw = i % 2 === 0 ? w * 0.24 : w * 0.15;
        nodes.push(elNode('line', null, null, { x1: fmt(lip + 4), y1: fmt(ty), x2: fmt(lip + 4 + tw), y2: fmt(ty), stroke: st.stroke, 'stroke-opacity': '0.55', 'stroke-width': '1.2', 'stroke-linecap': 'round' }));
      }
      return nodes;
    },
  });

  // 7. flask
  register('flask', {
    category: 'science', origin: 'top-left', description: 'Empty conical Erlenmeyer chemistry flask',
    defaults: { w: 96, h: 116 },
    build(s, pid) {
      const w = Math.max(36, num(s.w, 96)), h = Math.max(44, num(s.h, 116)), st = baseStyle(s, '#cbd5e1', 2);
      const nL = w * 0.36, nR = w * 0.64, nH = h * 0.34;
      const d = `M ${fmt(nL - 4)} 0 L ${fmt(nR + 4)} 0 M ${fmt(nL)} 0 L ${fmt(nL)} ${fmt(nH)} L ${fmt(w * 0.06)} ${fmt(h - 10)} Q 0 ${fmt(h)} 12 ${fmt(h)} L ${fmt(w - 12)} ${fmt(h)} Q ${fmt(w)} ${fmt(h)} ${fmt(w * 0.94)} ${fmt(h - 10)} L ${fmt(nR)} ${fmt(nH)} L ${fmt(nR)} 0`;
      return [elNode('path', pid, 'body', { d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, st)];
    },
  });

  // 8. dial
  register('dial', {
    category: 'instrument', origin: 'center', description: 'Empty circular gauge dial with radial tick marks',
    defaults: { r: 52, ticks: 9 },
    build(s, pid) {
      const r = Math.max(16, num(s.r, 52)), ticks = Math.max(0, Math.min(25, Math.round(num(s.ticks, 9)))), st = baseStyle(s, '#94a3b8', 2);
      const nodes = [
        elNode('circle', pid, 'body', { cx: '0', cy: '0', r: fmt(r) }, st),
        elNode('circle', pid, 'pivot', { cx: '0', cy: '0', r: fmt(Math.max(3, r * 0.08)), fill: st.stroke }),
      ];
      for (let i = 0; ticks > 1 && i < ticks; i++) {
        const rad = ((-215 + (250 * i) / (ticks - 1)) * Math.PI) / 180;
        const inner = i % 2 === 0 ? r * 0.74 : r * 0.82, outer = r * 0.92;
        nodes.push(elNode('line', null, null, { x1: fmt(Math.cos(rad) * inner), y1: fmt(Math.sin(rad) * inner), x2: fmt(Math.cos(rad) * outer), y2: fmt(Math.sin(rad) * outer), stroke: st.stroke, 'stroke-width': i % 2 === 0 ? '1.8' : '1.1', 'stroke-linecap': 'round' }));
      }
      return nodes;
    },
  });

  // 9. hexagon & 10. polygon
  register('hexagon', {
    category: 'geometry', origin: 'center', description: 'Regular 6-sided hexagon tile or ring',
    defaults: { r: 42 },
    build: (s, pid) => [elNode('polygon', pid, 'body', { points: polyPts(6, Math.max(6, num(s.r, 42)), num(s.angleOffset, -30)), 'stroke-linejoin': 'round' }, baseStyle(s, '#94a3b8', 2))],
  });
  register('polygon', {
    category: 'geometry', origin: 'center', description: 'Regular N-sided polygon primitive',
    defaults: { sides: 5, r: 42 },
    build: (s, pid) => [elNode('polygon', pid, 'body', { points: polyPts(num(s.sides, 5), Math.max(6, num(s.r, 42)), num(s.angleOffset, -90)), 'stroke-linejoin': 'round' }, baseStyle(s, '#94a3b8', 2))],
  });

  // 11. star
  register('star', {
    category: 'geometry', origin: 'center', description: 'Empty N-point star shell',
    defaults: { points: 5, r: 44, innerR: 20 },
    build(s, pid) {
      const r = Math.max(6, num(s.r, 44)), ir = Math.max(2, Math.min(r * 0.9, num(s.innerR, r * 0.45)));
      const n = Math.max(3, Math.min(24, Math.round(num(s.points, 5)))), pts = [];
      for (let i = 0; i < n * 2; i++) {
        const rr = i % 2 === 0 ? r : ir, a = -Math.PI / 2 + (i * Math.PI) / n;
        pts.push(`${fmt(Math.cos(a) * rr)},${fmt(Math.sin(a) * rr)}`);
      }
      return [elNode('polygon', pid, 'body', { points: pts.join(' '), 'stroke-linejoin': 'round' }, baseStyle(s, '#fbbf24', 2))];
    },
  });

  // 12. arrow
  register('arrow', {
    category: 'diagram', origin: 'top-left', description: 'Vector force or flow arrow pointing right',
    defaults: { w: 96, h: 28, head: 24 },
    build(s, pid) {
      const w = Math.max(20, num(s.w, 96)), h = Math.max(10, num(s.h, 28)), head = Math.max(8, Math.min(w * 0.7, num(s.head, 24)));
      const tY = h * 0.29, bY = h * 0.71, nx = w - head;
      const d = `M 0 ${fmt(tY)} L ${fmt(nx)} ${fmt(tY)} L ${fmt(nx)} 0 L ${fmt(w)} ${fmt(h / 2)} L ${fmt(nx)} ${fmt(h)} L ${fmt(nx)} ${fmt(bY)} L 0 ${fmt(bY)} Z`;
      return [elNode('path', pid, 'body', { d, 'stroke-linejoin': 'round' }, baseStyle(s, '#38bdf8', 2))];
    },
  });

  // 13. speech-bubble
  register('speech-bubble', {
    category: 'ui', origin: 'top-left', description: 'Empty dialogue speech bubble with tail',
    defaults: { w: 200, h: 76, rx: 12, tail: 'bl' },
    build(s, pid) {
      const w = Math.max(48, num(s.w, 200)), h = Math.max(30, num(s.h, 76)), rx = Math.max(2, Math.min(Math.min(w, h) / 2, num(s.rx, 12)));
      const tail = str(s.tail, 'bl').toLowerCase(), tH = Math.min(18, h * 0.28);
      const tx = tail === 'br' ? w - Math.max(28, rx + 20) : (tail === 'bc' ? w / 2 : Math.max(28, rx + 18));
      const st = baseStyle(s, '#94a3b8', 2);
      const d = `M ${fmt(rx)} 0 L ${fmt(w - rx)} 0 Q ${fmt(w)} 0 ${fmt(w)} ${fmt(rx)} L ${fmt(w)} ${fmt(h - rx)} Q ${fmt(w)} ${fmt(h)} ${fmt(w - rx)} ${fmt(h)} L ${fmt(tx + 10)} ${fmt(h)} L ${fmt(tx - 2)} ${fmt(h + tH)} L ${fmt(tx - 6)} ${fmt(h)} L ${fmt(rx)} ${fmt(h)} Q 0 ${fmt(h)} 0 ${fmt(h - rx)} L 0 ${fmt(rx)} Q 0 0 ${fmt(rx)} 0 Z`;
      const nodes = [elNode('path', pid, 'body', { d, 'stroke-linejoin': 'round' }, st)];
      addLabel(nodes, pid, w / 2, h * 0.56, s, st, 12, '600');
      return nodes;
    },
  });

  // 14. grid-frame
  register('grid-frame', {
    category: 'diagram', origin: 'top-left', description: 'Empty MxN grid or board frame',
    defaults: { w: 240, h: 240, cols: 4, rows: 4, rx: 4 },
    build(s, pid) {
      const w = Math.max(24, num(s.w, 240)), h = Math.max(24, num(s.h, 240)), rx = Math.max(0, num(s.rx, 4));
      const cols = Math.max(1, Math.min(32, Math.round(num(s.cols, 4)))), rows = Math.max(1, Math.min(32, Math.round(num(s.rows, 4))));
      const st = baseStyle(s, '#64748b', 1.5), parts = [];
      for (let c = 1; c < cols; c++) parts.push(`M ${fmt((w * c) / cols)} 0 L ${fmt((w * c) / cols)} ${fmt(h)}`);
      for (let r = 1; r < rows; r++) parts.push(`M 0 ${fmt((h * r) / rows)} L ${fmt(w)} ${fmt((h * r) / rows)}`);
      const nodes = [elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st)];
      if (parts.length) nodes.push(elNode('path', pid, 'lines', { d: parts.join(' '), fill: 'none', stroke: st.stroke, 'stroke-opacity': '0.55', 'stroke-width': fmt(Math.max(0.8, num(s.strokeWidth, 1.5) * 0.75)) }));
      return nodes;
    },
  });

  // 15. button
  register('button', {
    category: 'ui', origin: 'top-left', description: 'Empty interactive stage button shell',
    defaults: { w: 120, h: 36, rx: 8 },
    build(s, pid) {
      const w = Math.max(24, num(s.w, 120)), h = Math.max(18, num(s.h, 36)), rx = Math.max(0, Math.min(h / 2, num(s.rx, 8)));
      const st = baseStyle(s, '#38bdf8', 1.8);
      const nodes = [elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st)];
      addLabel(nodes, pid, w / 2, h * 0.64, s, st, 12, '700', true);
      return nodes;
    },
  });

  // 16. shield
  register('shield', {
    category: 'emblem', origin: 'top-left', description: 'Empty heraldic crest / badge shield outline',
    defaults: { w: 80, h: 96 },
    build(s, pid) {
      const w = Math.max(24, num(s.w, 80)), h = Math.max(28, num(s.h, 96));
      const d = `M ${fmt(w / 2)} 0 L ${fmt(w)} ${fmt(h * 0.14)} L ${fmt(w)} ${fmt(h * 0.48)} C ${fmt(w)} ${fmt(h * 0.76)} ${fmt(w * 0.74)} ${fmt(h * 0.91)} ${fmt(w / 2)} ${fmt(h)} C ${fmt(w * 0.26)} ${fmt(h * 0.91)} 0 ${fmt(h * 0.76)} 0 ${fmt(h * 0.48)} L 0 ${fmt(h * 0.14)} Z`;
      return [elNode('path', pid, 'body', { d, 'stroke-linejoin': 'round' }, baseStyle(s, '#fbbf24', 2))];
    },
  });

  function tNode(pid, suf, x, y, fill, sz, text, anc, wt) {
    return elNode('text', pid, suf, {
      x: fmt(x), y: fmt(y), 'text-anchor': anc || 'middle', fill, 'font-size': fmt(sz),
      'font-weight': wt || '800', 'font-family': FONT, 'pointer-events': 'none',
    }, null, text);
  }

  // 17. playing-card
  register('playing-card', {
    category: 'game', origin: 'top-left', description: 'Playing card with corner indices, centre pip, and card back',
    defaults: { w: 68, h: 96, rx: 7, faceDown: false, rank: '', suit: '' },
    build(s, pid) {
      const w = Math.max(36, num(s.w, 68)), h = Math.max(50, num(s.h, 96));
      const rx = Math.max(2, Math.min(Math.min(w, h) / 4, num(s.rx, 7)));
      const st = baseStyle(s, '#94a3b8', 1.8), rank = str(s.rank, ''), suit = str(s.suit, '');
      const pip = str(s.pipFill, (suit === '♥' || suit === '♦') ? '#dc2626' : (s.fill && s.fill !== 'none' ? '#0f172a' : st.stroke));
      const down = bool(s.faceDown, false);
      const rS = Math.max(9, Math.round(w * 0.21)), sS = Math.max(8, Math.round(w * 0.18)), cS = Math.max(18, Math.round(w * 0.44));
      const px = Math.max(6, w * 0.14), py = Math.max(12, h * 0.19);
      const ins = Math.max(4, Math.min(8, w * 0.09)), bw = Math.max(8, w - ins * 2), bh = Math.max(12, h - ins * 2);
      const bkS = str(s.backStroke, st.stroke), cx = w / 2, cy = h / 2, dx = bw * 0.32, dy = bh * 0.34;
      const fa = { display: down ? 'none' : 'inline', 'pointer-events': 'none' };
      const ba = { display: down ? 'inline' : 'none', 'pointer-events': 'none' };
      if (pid) { fa.id = `${pid}-face`; ba.id = `${pid}-back`; }
      return [
        elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st),
        { tag: 'g', attrs: fa, children: [
          tNode(pid, 'rank-tl', px, py, pip, rS, rank),
          tNode(pid, 'suit-tl', px, py + sS * 0.96, pip, sS, suit, 'middle', '700'),
          tNode(pid, 'pip', cx, h * 0.59, pip, cS, suit, 'middle', '700'),
          tNode(pid, 'rank-br', w - px, h - py + rS * 0.45, pip, rS, rank),
          tNode(pid, 'suit-br', w - px, h - py - sS * 0.52, pip, sS, suit, 'middle', '700'),
        ] },
        { tag: 'g', attrs: ba, children: [
          elNode('rect', pid, 'back-frame', { x: fmt(ins), y: fmt(ins), width: fmt(bw), height: fmt(bh), rx: fmt(Math.max(1, rx - 2)), fill: str(s.backFill, 'none'), stroke: bkS, 'stroke-width': '1.2', 'pointer-events': 'none' }),
          elNode('path', pid, 'back-pattern', {
            d: `M ${fmt(cx)} ${fmt(cy - dy)} L ${fmt(cx + dx)} ${fmt(cy)} L ${fmt(cx)} ${fmt(cy + dy)} L ${fmt(cx - dx)} ${fmt(cy)} Z M ${fmt(ins + 3)} ${fmt(ins + 3)} L ${fmt(w - ins - 3)} ${fmt(h - ins - 3)} M ${fmt(w - ins - 3)} ${fmt(ins + 3)} L ${fmt(ins + 3)} ${fmt(h - ins - 3)}`,
            fill: 'none', stroke: bkS, 'stroke-opacity': '0.45', 'stroke-width': '1', 'pointer-events': 'none',
          }),
        ] },
      ];
    },
  });

  // 18. coin
  register('coin', {
    category: 'finance', origin: 'center', description: 'Circular or polygonal coin shell with milled/bimetallic rim',
    defaults: { r: 28, sides: 0, rim: true, value: '', currency: '' },
    build(s, pid) {
      const r = Math.max(10, num(s.r, 28)), sides = Math.round(num(s.sides, 0)), ang = num(s.angleOffset, -90);
      const st = baseStyle(s, '#f59e0b', 2), isPoly = sides >= 3;
      const nodes = [isPoly
        ? elNode('polygon', pid, 'body', { points: polyPts(sides, r, ang), 'stroke-linejoin': 'round' }, st)
        : elNode('circle', pid, 'body', { cx: '0', cy: '0', r: fmt(r) }, st)];
      if (bool(s.rim, true)) {
        const rr = r * 0.77;
        const rs = { fill: str(s.rimFill, 'none'), stroke: str(s.rimStroke, st.stroke), 'stroke-opacity': s.rimFill ? '0.85' : '0.55', 'stroke-width': fmt(Math.max(1, num(s.strokeWidth, 2) * 0.65)) };
        nodes.push(isPoly
          ? elNode('polygon', pid, 'rim', { points: polyPts(sides, rr, ang), 'stroke-linejoin': 'round', 'pointer-events': 'none' }, rs)
          : elNode('circle', pid, 'rim', { cx: '0', cy: '0', r: fmt(rr), 'stroke-dasharray': s.rimFill ? '' : '2.2 2', 'pointer-events': 'none' }, rs));
      }
      const txt = `${str(s.currency, '')}${str(s.value, '')}`;
      if (pid || txt) nodes.push(tNode(pid, 'value', 0, r * 0.16, str(s.labelFill, st.stroke), num(s.fontSize, Math.max(9, Math.round(r * 0.46))), txt));
      return nodes;
    },
  });

  // 19. banknote
  register('banknote', {
    category: 'finance', origin: 'top-left', description: 'Currency banknote shell with foil band, seal, and value slots',
    defaults: { w: 136, h: 68, rx: 5, value: '', currency: '' },
    build(s, pid) {
      const w = Math.max(64, num(s.w, 136)), h = Math.max(32, num(s.h, 68)), rx = Math.max(0, Math.min(12, num(s.rx, 5)));
      const st = baseStyle(s, '#10b981', 1.8), ac = str(s.accent, st.stroke), dn = `${str(s.currency, '')}${str(s.value, '')}`;
      const cS = Math.max(8, Math.round(h * 0.2)), mS = Math.max(11, Math.round(h * 0.34));
      const nodes = [
        elNode('rect', pid, 'body', { x: '0', y: '0', width: fmt(w), height: fmt(h), rx: fmt(rx), ry: fmt(rx) }, st),
        elNode('rect', pid, 'frame', { x: '5', y: '5', width: fmt(Math.max(8, w - 10)), height: fmt(Math.max(8, h - 10)), rx: fmt(Math.max(0, rx - 2)), fill: 'none', stroke: ac, 'stroke-opacity': '0.5', 'stroke-width': '1', 'pointer-events': 'none' }),
        elNode('rect', pid, 'band', { x: fmt(w * 0.74), y: '5', width: fmt(Math.max(4, w * 0.055)), height: fmt(Math.max(8, h - 10)), fill: ac, 'fill-opacity': '0.18', stroke: ac, 'stroke-opacity': '0.45', 'stroke-width': '0.8', 'pointer-events': 'none' }),
        elNode('circle', pid, 'seal', { cx: fmt(w * 0.44), cy: fmt(h / 2), r: fmt(Math.min(w, h) * 0.28), fill: 'none', stroke: ac, 'stroke-opacity': '0.55', 'stroke-width': '1.2', 'pointer-events': 'none' }),
      ];
      if (pid || dn) {
        const lf = str(s.labelFill, st.stroke);
        nodes.push(tNode(pid, 'corner-tl', 11, 10 + cS * 0.85, lf, cS, dn, 'start'));
        nodes.push(tNode(pid, 'corner-br', w - 11, h - 10, lf, cS, dn, 'end'));
        nodes.push(tNode(pid, 'value', w * 0.44, h / 2 + mS * 0.36, lf, num(s.fontSize, mS), dn));
      }
      return nodes;
    },
  });

  function computeTransform(s) {
    const p = [];
    const x = num(s.x, 0), y = num(s.y, 0), rot = num(s.rotate, 0), sc = num(s.scale, 1);
    if (x !== 0 || y !== 0) p.push(`translate(${fmt(x)}, ${fmt(y)})`);
    if (rot !== 0) p.push(`rotate(${fmt(rot)})`);
    if (sc !== 1) p.push(`scale(${fmt(sc)})`);
    return p.join(' ');
  }

  function buildNodes(spec) {
    if (!spec || !spec.kind) return null;
    const key = String(spec.kind).trim().toLowerCase(), def = CATALOGUE[key];
    if (!def) return null;
    const pid = safeId(spec.id), attrs = { 'data-primitive-kind': key };
    if (pid) attrs.id = pid;
    if (spec.className) attrs.class = String(spec.className);
    const tf = computeTransform(spec);
    if (tf) attrs.transform = tf;
    if (spec.opacity !== undefined && spec.opacity !== null && spec.opacity !== '') attrs.opacity = fmt(num(spec.opacity, 1));
    if (spec.pedagogical) attrs['data-pedagogical'] = String(spec.pedagogical);
    if (spec.dataSlot !== undefined && spec.dataSlot !== null && spec.dataSlot !== '') attrs['data-slot'] = String(spec.dataSlot);
    if (spec.dataVal !== undefined && spec.dataVal !== null && spec.dataVal !== '') attrs['data-val'] = String(spec.dataVal);
    if (spec.role) attrs.role = String(spec.role);
    if (spec.tabindex !== undefined && spec.tabindex !== null && spec.tabindex !== '') attrs.tabindex = String(spec.tabindex);
    if (spec.ariaLabel) attrs['aria-label'] = String(spec.ariaLabel);
    if (spec.cursor) attrs.style = `cursor: ${String(spec.cursor).replace(/[;<>"]/g, '')};`;
    return { tag: 'g', attrs, children: def.build(spec, pid) };
  }

  function createSvgDomNode(doc, desc) {
    const el = doc.createElementNS(SVG_NS, desc.tag);
    if (desc.attrs) {
      for (const k of Object.keys(desc.attrs)) {
        const v = desc.attrs[k];
        if (v !== undefined && v !== null && v !== '') el.setAttribute(k, String(v));
      }
    }
    if (desc.text !== undefined) el.textContent = String(desc.text);
    if (Array.isArray(desc.children)) {
      for (let i = 0; i < desc.children.length; i++) el.appendChild(createSvgDomNode(doc, desc.children[i]));
    }
    return el;
  }

  function serializeNode(desc) {
    const parts = [];
    if (desc.attrs) {
      for (const k of Object.keys(desc.attrs)) {
        const v = desc.attrs[k];
        if (v !== undefined && v !== null && v !== '') parts.push(`${k}="${escXml(v)}"`);
      }
    }
    const open = parts.length ? `<${desc.tag} ${parts.join(' ')}` : `<${desc.tag}`;
    const hasKids = Array.isArray(desc.children) && desc.children.length > 0;
    const hasText = desc.text !== undefined && desc.text !== '';
    if (!hasKids && !hasText) return `${open}/>`;
    let inner = hasText ? escXml(desc.text) : '';
    if (hasKids) for (let i = 0; i < desc.children.length; i++) inner += serializeNode(desc.children[i]);
    return `${open}>${inner}</${desc.tag}>`;
  }

  const DATA_ATTR_MAP = [
    ['w', 'data-w'], ['h', 'data-h'], ['r', 'data-r'], ['rx', 'data-rx'],
    ['header', 'data-header'], ['headerFill', 'data-header-fill'],
    ['ring', 'data-ring'], ['ringTilt', 'data-ring-tilt'], ['ringStroke', 'data-ring-stroke'], ['rim', 'data-rim'],
    ['shells', 'data-shells'], ['mode', 'data-mode'], ['nucleusR', 'data-nucleus-r'], ['nucleusFill', 'data-nucleus-fill'], ['nucleusStroke', 'data-nucleus-stroke'],
    ['ticks', 'data-ticks'], ['sides', 'data-sides'], ['points', 'data-points'], ['innerR', 'data-inner-r'], ['angleOffset', 'data-angle-offset'],
    ['head', 'data-head'], ['tail', 'data-tail'], ['cols', 'data-cols'], ['rows', 'data-rows'], ['bolts', 'data-bolts'],
    ['fill', 'data-fill', 'fill'], ['fillOpacity', 'data-fill-opacity', 'fill-opacity'],
    ['stroke', 'data-stroke', 'stroke'], ['strokeOpacity', 'data-stroke-opacity', 'stroke-opacity'],
    ['strokeWidth', 'data-stroke-width', 'stroke-width'], ['dash', 'data-dash', 'stroke-dasharray'],
    ['label', 'data-label'], ['labelFill', 'data-label-fill'], ['fontSize', 'data-font-size'],
    ['rank', 'data-rank'], ['suit', 'data-suit'], ['pipFill', 'data-pip-fill'],
    ['backFill', 'data-back-fill'], ['backStroke', 'data-back-stroke'], ['faceDown', 'data-face-down'],
    ['value', 'data-value'], ['currency', 'data-currency'],
    ['rimFill', 'data-rim-fill'], ['rimStroke', 'data-rim-stroke'], ['accent', 'data-accent'],
  ];

  function specFromSvgPlaceholder(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;
    const kind = el.getAttribute('data-primitive');
    if (!kind) return null;
    const spec = { kind: kind.trim().toLowerCase(), id: el.getAttribute('id') || '' };
    for (let i = 0; i < DATA_ATTR_MAP.length; i++) {
      const m = DATA_ATTR_MAP[i];
      const v = el.getAttribute(m[1]) || (m[2] ? el.getAttribute(m[2]) : null);
      if (v !== null && v !== '') spec[m[0]] = v;
    }
    return spec;
  }

  function hydrateContainer(container, shapes) {
    if (!container || !container.ownerDocument) return 0;
    const doc = container.ownerDocument;
    let count = 0;
    if (typeof container.querySelectorAll === 'function') {
      const placeholders = container.querySelectorAll('[data-primitive]');
      for (let i = 0; i < placeholders.length; i++) {
        const el = placeholders[i];
        if (!el || el.getAttribute('data-primitive-hydrated') === '1') continue;
        const spec = specFromSvgPlaceholder(el);
        if (!spec || !CATALOGUE[spec.kind]) continue;
        if (!el.getAttribute('transform')) {
          const tf = computeTransform({ x: el.getAttribute('data-x'), y: el.getAttribute('data-y'), rotate: el.getAttribute('data-rotate'), scale: el.getAttribute('data-scale') });
          if (tf) el.setAttribute('transform', tf);
        }
        const kids = CATALOGUE[spec.kind].build(spec, safeId(spec.id)), ref = el.firstChild || null;
        for (let c = 0; c < kids.length; c++) {
          const dom = createSvgDomNode(doc, kids[c]);
          if (ref) el.insertBefore(dom, ref); else el.appendChild(dom);
        }
        el.setAttribute('data-primitive-hydrated', '1');
        count++;
      }
    }
    if (Array.isArray(shapes) && shapes.length > 0) {
      for (let i = 0; i < shapes.length; i++) {
        const spec = shapes[i];
        if (!spec || !spec.kind) continue;
        const pid = safeId(spec.id);
        if (pid && typeof container.querySelector === 'function' && container.querySelector(`#${pid}`)) continue;
        const el = buildSvgElement(doc, spec);
        if (!el) continue;
        el.setAttribute('data-primitive-hydrated', '1');
        const parent = (spec.target && typeof container.querySelector === 'function' && container.querySelector(spec.target)) || container;
        parent.appendChild(el);
        count++;
      }
    }
    return count;
  }

  function buildSvgElement(doc, spec) {
    if (!doc || typeof doc.createElementNS !== 'function') return null;
    const tree = buildNodes(spec);
    return tree ? createSvgDomNode(doc, tree) : null;
  }

  function toSvgMarkup(spec) {
    const tree = buildNodes(spec);
    return tree ? serializeNode(tree) : '';
  }

  const api = {
    version: '1.0.0',
    register,
    isKnown: (k) => Boolean(k && CATALOGUE[String(k).trim().toLowerCase()]),
    getSpec: (k) => (k ? CATALOGUE[String(k).trim().toLowerCase()] || null : null),
    list: () => Object.keys(CATALOGUE).sort().map((k) => {
      const c = CATALOGUE[k];
      return { kind: c.kind, category: c.category, origin: c.origin, description: c.description, defaults: c.defaults };
    }),
    buildNodes,
    buildSvgElement,
    toSvgMarkup,
    hydrateContainer,
  };

  global.ASTShapePrimitives = api;
  if (typeof window !== 'undefined') window.ASTShapePrimitives = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
