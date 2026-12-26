/**
 * static/player/player-ui-studio-stage.js — Lumina Player Lazy Visual Stage & Motion Studio
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg', M = Math, mx = M.max, mn = M.min, ab = M.abs, rd = M.round;
  const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const cap = (s) => s.replace(/(^|-)([a-z])/g, (_, a, b) => (a ? ' ' : '') + b.toUpperCase());
  const strip = (s) => String(s || '').replace(/^#/, '');
  const r2 = (n) => { const v = rd(Number(n) * 100) / 100; return Number.isFinite(v) ? (Object.is(v, -0) ? 0 : v) : 0; };
  const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const slug = (raw, fb) => strip(String(raw || '').trim()).replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || fb || 'shape-1';
  const toSel = (id) => (String(id || '').startsWith('#') ? String(id) : `#${id}`);
  const cl = (v, lo, hi) => r2(mx(lo, mn(hi, v)));
  const num = (v, fb) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fb);
  const byId = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);

  const SHAPE_STYLES = {
    'playing-card': { fill: '#f8fafc', fillOpacity: 1, stroke: '#e2e8f0', rank: 'A', suit: '♥' },
    coin: { fill: '#f59e0b', stroke: '#fbbf24', currency: '£', value: '1' },
    banknote: { fill: '#059669', stroke: '#34d399', currency: '£', value: '10' },
    star: { fill: '#f59e0b', stroke: '#fbbf24' },
    card: { fill: '#0f172a', fillOpacity: 0.75, header: 28, label: 'Card' },
    panel: { fill: '#0f172a', fillOpacity: 0.75, stroke: '#64748b', label: 'Panel' },
    button: { fillOpacity: 0.85, label: 'Action' },
    'speech-bubble': { fill: '#0f172a', fillOpacity: 0.82, label: 'Note' },
    beaker: { label: 'H2O' }, flask: { fill: '#10b981', label: 'Acid' }, shield: { fill: '#059669', label: 'Safe' },
  };
  let _cat = null, _byK = null, _kits = null;
  function getCatalog() {
    const prims = global.ASTShapePrimitives?.list?.();
    if (_cat && (!prims || _cat.length >= prims.length)) return _cat;
    _cat = Object.freeze((prims || []).map((p) => ({
      kind: p.kind, label: cap(p.kind), origin: p.origin,
      defaults: Object.assign({ fill: '#0284c7', fillOpacity: 0.28, stroke: '#38bdf8' }, p.defaults, SHAPE_STYLES[p.kind]),
    })));
    _byK = Object.create(null); _cat.forEach((s) => { _byK[s.kind] = s; });
    return _cat;
  }
  const getShapeMeta = (k) => { const c = getCatalog(); return (_byK && _byK[String(k || '').toLowerCase()]) || c[0] || { kind: k, label: cap(String(k || '')), origin: 'top-left', defaults: { w: 120, h: 80, fill: '#0284c7', fillOpacity: 0.28, stroke: '#38bdf8' } }; };
  const ks = (kind, id, x, y, ex) => Object.assign({}, getShapeMeta(kind).defaults, { kind, id, x, y }, ex);

  const MOTION_DEF = 'oscillate|Wave|ampX,ampY,freq:.1,ease:e|x,y,phase;orbit|Orbit|cx,cy,rx,ry,speed:5|phase,faceTangent;patrol|Patrol|x1,y1,x2,y2,speed:5,ease:e|pingPong,faceDir;tween|Tween|x1,y1,x2,y2,duration:.2,ease:e|loop,yoyo;bounce-bounds|Bounce|vx,vy,minX,maxX,minY,maxY|x,y,restitution;projectile|Arc|vx,vy,gravity,floorY|x,y,restitution,loop,faceDir;spring-follow|Spring|tx,ty,stiffness,damping|x,y;follow|Follow|tx,ty,lambda:.5|x,y,faceTarget;homing|Homing|tx,ty,speed:5,turnRate:5|x,y;grid-step|Grid|cellW,cellH,stepTime:.05,ease:e|originX,originY,cols,rows,col,row'
    .split(';').map((r) => r.split('|'));
  const MOTION_CATALOG = Object.freeze(MOTION_DEF.map(([kind, desc]) => ({ kind, label: cap(kind), desc })));
  const MOTION_MAP = Object.create(null), ALL_MKEYS = new Set();
  MOTION_DEF.forEach(([k, , ui, ex]) => {
    const u = ui.split(',').map((p) => p.split(':')), sk = u.map((x) => x[0]).concat(ex ? ex.split(',') : []);
    sk.forEach((key) => ALL_MKEYS.add(key));
    MOTION_MAP[k] = { sk, ui: u };
  });

  const getEasings = () => global.ASTMathPrimitives?.listEasings?.() || ['linear', 'inOutSine', 'outBack', 'outBounce'];
  const EASING_NAMES = Object.freeze(getEasings());
  const STR_KEYS = new Set(['ease']), BOOL_KEYS = new Set(['loop', 'yoyo', 'pingPong', 'faceDir', 'faceTangent', 'faceTarget']), SHAPE_STRS = ['label', 'rank', 'suit', 'currency', 'value'];

  function serializeShapeExpr(spec) {
    if (!spec?.kind) return '';
    const m = getShapeMeta(spec.kind), p = [`(:use-shape "${esc(m.kind)}"`];
    const sA = (k, v) => { if (v != null && String(v) !== '') p.push(`:${k} "${esc(v)}"`); };
    const nA = (k, v) => { const n = num(v, NaN); if (Number.isFinite(n)) p.push(`:${k} ${r2(n)}`); };
    sA('id', slug(spec.id, `prim-${m.kind}`)); nA('x', spec.x ?? 400); nA('y', spec.y ?? 240);
    if (m.origin === 'center') nA('r', spec.r ?? m.defaults.r ?? 34);
    else { nA('w', spec.w ?? m.defaults.w ?? 120); nA('h', spec.h ?? m.defaults.h ?? 80); }
    for (const [k, min] of [['rx', -1], ['header', 0], ['sides', 2], ['rotate', -1e9]]) {
      const v = num(spec[k], NaN); if (Number.isFinite(v) && (k === 'rotate' ? v !== 0 : v > min)) nA(k, k === 'sides' ? rd(v) : v);
    }
    sA('fill', spec.fill ?? m.defaults.fill); nA('fill-opacity', spec.fillOpacity);
    sA('stroke', spec.stroke ?? m.defaults.stroke);
    if (num(spec.strokeWidth, 2) !== 2) nA('stroke-width', spec.strokeWidth);
    for (const k of SHAPE_STRS) if (spec[k]) sA(k, spec[k]);
    return p.join(' ') + ')';
  }

  function serializeMotionExpr(spec) {
    if (!spec?.kind || !spec?.target) return '';
    const k = String(spec.kind).toLowerCase(), tgt = toSel(spec.target);
    const p = [`(:use-motion "${esc(k)}"`, `:id "${esc(slug(spec.id, `m-${slug(tgt, 'n')}`))}"`, `:target "${esc(tgt)}"`];
    for (const jk of (MOTION_MAP[k]?.sk || [])) {
      const v = spec[jk]; if (v == null || v === '') continue;
      const ak = kebab(jk);
      if (STR_KEYS.has(jk)) p.push(`:${ak} "${esc(v)}"`);
      else if (BOOL_KEYS.has(jk)) p.push(`:${ak} ${v ? 'true' : 'false'}`);
      else if (Number.isFinite(Number(v))) p.push(`:${ak} ${r2(v)}`);
    }
    return p.join(' ') + ')';
  }

  const VST_TONE_PRESETS = Object.freeze([
    { id: 'chime', label: 'Chime', patch: 'patch:wave=triangle;f0=523.25;f1=659.25;dur=0.22;a=0.01;d=0.06;s=0.45;r=0.12;h2=2;vol=0.18' },
    { id: 'bell', label: 'Warm Bell', patch: 'patch:wave=sine;f0=587.33;f1=587.33;dur=0.36;a=0.008;d=0.12;s=0.35;r=0.22;h2=2.76;vol=0.17' },
    { id: 'success', label: 'Success Chord', patch: 'melody:wave=triangle;bpm=210;vol=0.20;notes=523.25:0.35,659.25:0.35,783.99:0.75' },
    { id: 'pop', label: 'Soft Pop', patch: 'patch:wave=sine;f0=392;f1=587.33;dur=0.14;a=0.005;d=0.04;s=0.35;r=0.08;vol=0.15' },
  ]);

  function serializeInteractionExpr(inter) {
    if (!inter?.target || !inter?.action) return '';
    const tgt = toSel(inter.target), tone = inter.tone || VST_TONE_PRESETS[0].patch;
    if (inter.action === 'load-cartridge') {
      const cid = slug(inter.cartridgeId, ''); if (!cid) return '';
      return `(:clickable :target "${esc(tgt)}" (:seq (:tone "${esc(tone)}") (:action "load-cartridge" :id "${esc(cid)}")))`;
    }
    if (inter.action === 'tone') return `(:clickable :target "${esc(tgt)}" (:tone "${esc(tone)}"))`;
    const sp = esc(inter.text || `${strip(tgt)} selected`);
    if (inter.action === 'speak-tone') return `(:clickable :target "${esc(tgt)}" (:seq (:tone "${esc(tone)}") (:speak "${sp}")))`;
    return `(:clickable :target "${esc(tgt)}" (:speak "${sp}"))`;
  }

  function extractSceneInteractions(astText) {
    const out = [], src = String(astText || '');
    const re = /\(:clickable\s+:target\s+"(#[^"]+)"\s+([^\n]+)\)/g;
    let m;
    while ((m = re.exec(src))) {
      const target = m[1], body = m[2];
      const spM = body.match(/:speak\s+"((?:\\.|[^"\\])*)"/);
      const tnM = body.match(/:tone\s+"((?:\\.|[^"\\])*)"/);
      const lcM = body.match(/:action\s+"load-cartridge"\s+:id\s+"([^"]+)"/);
      if (lcM) out.push({ target, action: 'load-cartridge', cartridgeId: lcM[1], tone: tnM ? tnM[1] : VST_TONE_PRESETS[0].patch });
      else if (spM && tnM) out.push({ target, action: 'speak-tone', text: spM[1].replace(/\\"/g, '"'), tone: tnM[1] });
      else if (spM) out.push({ target, action: 'speak', text: spM[1].replace(/\\"/g, '"') });
      else if (tnM) out.push({ target, action: 'tone', tone: tnM[1] });
    }
    return out;
  }

  function mergeInteractionsIntoAst(astText, managedTargets, interactions) {
    const src = String(astText || '').trim();
    const lines = interactions.map(serializeInteractionExpr).filter(Boolean);
    const managedSet = new Set(Array.from(managedTargets || []).map(toSel));
    const reLine = (tgt) => new RegExp(`^[ \\t]*\\(:clickable\\s+:target\\s+"${tgt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^\\n]*\\r?\\n?`, 'gm');
    let next = src;
    for (const t of managedSet) next = next.replace(reLine(t), '');
    if (!lines.length) return next;
    // Find existing (:gestures ...) block
    let d = 0, inS = 0, es = 0, inC = 0, gs = -1, ge = -1;
    for (let i = 0; i < next.length; i++) {
      const c = next[i];
      if (inC) { if (c === '\n') inC = 0; continue; }
      if (inS) { if (es) es = 0; else if (c === '\\') es = 1; else if (c === '"') inS = 0; continue; }
      if (c === ';') { inC = 1; continue; }
      if (c === '"') { inS = 1; continue; }
      if (c === '(') { if (++d === 2 && gs < 0 && next.startsWith('(:gestures', i) && (!next[i + 10] || /\s|\(/.test(next[i + 10]))) gs = i; }
      else if (c === ')') { if (d === 2 && gs >= 0 && ge < 0) ge = i + 1; d = mx(0, d - 1); }
    }
    if (gs >= 0 && ge > gs) {
      return `${next.slice(0, ge - 1).replace(/\s*$/, '')}\n${lines.map((l) => `    ${l}`).join('\n')}${next.slice(ge - 1)}`;
    }
    return patchAstSection(next, 'gestures', lines);
  }

  function patchAstSection(astText, sectionTag, itemLines) {
    const src = String(astText || '').trim(), tag = String(sectionTag || '').replace(/^:/, '');
    const lines = Array.isArray(itemLines) ? itemLines.filter(Boolean) : [];
    const block = lines.length ? `  (:${tag}\n${lines.map((l) => `    ${l}`).join('\n')}\n  )` : '';
    if (!src) return `(:scene :id "visual-stage" :title "Visual Stage" :stage "LUMINA STUDIO" :type "Sim" :duration 10.0\n${block ? block + '\n' : ''})`;
    let d = 0, inS = 0, es = 0, inC = 0, sc = -1, ms = -1, me = -1;
    const pre = `(:${tag}`;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (inC) { if (c === '\n') inC = 0; continue; }
      if (inS) { if (es) es = 0; else if (c === '\\') es = 1; else if (c === '"') inS = 0; continue; }
      if (c === ';') { inC = 1; continue; }
      if (c === '"') { inS = 1; continue; }
      if (c === '(') { if (++d === 2 && ms < 0 && src.startsWith(pre, i) && (!src[i + pre.length] || /\s|\(/.test(src[i + pre.length]))) ms = i; }
      else if (c === ')') { if (d === 2 && ms >= 0 && me < 0) me = i + 1; else if (d === 1 && sc < 0) sc = i; d = mx(0, d - 1); }
    }
    if (ms >= 0 && me >= 0) {
      let cs = ms; while (cs > 0 && (src[cs - 1] === ' ' || src[cs - 1] === '\t')) cs--;
      if (!block) { let ce = me; if (src[ce] === '\r') ce++; if (src[ce] === '\n') ce++; return src.slice(0, cs) + src.slice(ce); }
      return src.slice(0, cs) + block + src.slice(me);
    }
    if (!block) return src;
    const at = sc >= 0 ? sc : src.length;
    return `${src.slice(0, at).replace(/\s*$/, '')}\n${block}\n${src.slice(at)}`;
  }

  function buildSmartMotionDefault(kind, targetId, bbox) {
    const k = String(kind || 'oscillate').toLowerCase(), tgt = toSel(targetId);
    const cx = r2(bbox ? bbox.x + bbox.width / 2 : 400), cy = r2(bbox ? bbox.y + bbox.height / 2 : 240);
    const x1 = cl(cx - 110, 60, 740), x2 = cl(cx + 110, 60, 740), xy = { x: cx, y: cy }, ft = { ...xy, tx: cl(cx + 150, 80, 720), ty: cy };
    const p = {
      oscillate: { ...xy, ampX: 0, ampY: 32, freq: 0.65, phase: 0, ease: 'inOutSine' },
      orbit: { cx: cl(cx - 100, 120, 680), cy, rx: 100, ry: 72, speed: 72, phase: 0 },
      patrol: { x1, y1: cy, x2, y2: cy, speed: 120, pingPong: true, ease: 'inOutSine' },
      tween: { x1, y1: cy, x2, y2: cy, duration: 2.0, ease: 'outBack', loop: true, yoyo: true },
      'bounce-bounds': { ...xy, vx: 150, vy: 105, minX: 70, minY: 60, maxX: 730, maxY: 420, restitution: 1 },
      projectile: { x: cl(cx, 80, 260), y: cl(cy, 220, 390), vx: 210, vy: -270, gravity: 380, floorY: 410, restitution: 0.72, loop: true },
      'spring-follow': { ...ft, stiffness: 120, damping: 14 },
      follow: { ...ft, lambda: 6 },
      homing: { ...ft, speed: 160, turnRate: 180 },
      'grid-step': { originX: 80, originY: 80, cellW: 40, cellH: 40, cols: 16, rows: 8, col: rd(cl((cx - 80) / 40, 0, 15)), row: rd(cl((cy - 80) / 40, 0, 7)), stepTime: 0.25, ease: 'outQuad' },
    };
    return Object.assign({ id: `m-${slug(tgt, 'o')}`, kind: k, target: tgt }, p[k] || p.oscillate);
  }

  const getKits = () => (_kits || (_kits = Object.freeze([
    { id: 'solar-orbit', label: 'Orbit', shapes: [ks('star', 'kit-sun', 400, 240, { r: 34, label: 'Sun' }), ks('planet', 'kit-earth', 540, 240, { r: 22, label: 'Earth' })], motions: [{ id: 'm-kit-earth', kind: 'orbit', target: '#kit-earth', cx: 400, cy: 240, rx: 140, ry: 95, speed: 72 }] },
    { id: 'lab-bench', label: 'Chem', shapes: [ks('beaker', 'kit-beaker', 240, 220), ks('flask', 'kit-flask', 460, 216), ks('atom', 'kit-atom', 390, 120, { r: 30 })], motions: [{ id: 'm-kit-atom', kind: 'oscillate', target: '#kit-atom', x: 390, y: 120, ampX: 0, ampY: 18, freq: 0.65, ease: 'inOutSine' }] },
    { id: 'cards-hand', label: 'Cards', shapes: [['A', '♥', 280], ['K', '♠', 366], ['Q', '♦', 452]].map(([rank, suit, x], i) => ks('playing-card', `kit-card-${i + 1}`, x, 190, { rank, suit })), motions: [] },
  ])));

  function createHistoryStack(limit) {
    const max = mx(5, limit || 30), arr = []; let i = -1;
    return {
      push(e) {
        if (!e || typeof e.ast !== 'string') return;
        if (i >= 0 && arr[i].ast === e.ast) { arr[i].selectedId = e.selectedId || null; return; }
        arr.splice(i + 1); arr.push({ ast: e.ast, selectedId: e.selectedId || null });
        if (arr.length > max) arr.shift();
        i = arr.length - 1;
      },
      undo: () => (i > 0 ? arr[--i] : null), redo: () => (i >= 0 && i < arr.length - 1 ? arr[++i] : null),
      canUndo: () => i > 0, canRedo: () => i >= 0 && i < arr.length - 1,
      clear: () => { arr.length = 0; i = -1; }, size: () => arr.length,
    };
  }

  function normShape(raw, i) {
    if (!raw || typeof raw !== 'object') return null;
    const k = String(raw.kind || raw.shape || raw.type || '').toLowerCase(); if (!k) return null;
    const m = getShapeMeta(k), d = m.defaults;
    const out = { kind: m.kind, id: slug(raw.id, `prim-${m.kind}-${i + 1}`), x: num(raw.x, 400), y: num(raw.y, 240), fill: String(raw.fill ?? d.fill ?? 'none'), fillOpacity: num(raw.fillOpacity ?? raw['fill-opacity'], d.fillOpacity), stroke: String(raw.stroke ?? d.stroke ?? '#38bdf8'), strokeWidth: num(raw.strokeWidth ?? raw['stroke-width'], 2), rotate: num(raw.rotate, 0) };
    for (const f of ['w', 'h', 'r', 'rx', 'header', 'sides']) out[f] = num(raw[f], d[f]);
    for (const f of SHAPE_STRS) out[f] = String(raw[f] ?? '');
    return out;
  }

  function normMotion(raw, i) {
    if (!raw || typeof raw !== 'object') return null;
    const kind = String(raw.kind || raw.motion || raw.type || '').toLowerCase(), target = String(raw.target || '').trim();
    if (!kind || !target) return null;
    const out = { id: slug(raw.id, `m-${i + 1}`), kind, target: toSel(target) };
    for (const jk of ALL_MKEYS) {
      const v = raw[jk] ?? raw[kebab(jk)];
      if (v != null && v !== '') out[jk] = STR_KEYS.has(jk) ? String(v) : (BOOL_KEYS.has(jk) ? Boolean(v) : Number(v));
    }
    return out;
  }

  function extractSceneShapesAndMotions(engine, astText) {
    let sc = engine?.scene;
    if ((!sc || (!sc.shapes && !sc.motions)) && astText && typeof global.parseAst === 'function') { try { sc = global.parseAst(astText); } catch (_) {} }
    return {
      shapes: Array.isArray(sc?.shapes) ? sc.shapes.map(normShape).filter(Boolean) : [],
      motions: Array.isArray(sc?.motions) ? sc.motions.map(normMotion).filter(Boolean) : [],
    };
  }

  const CSS = `:root{--b:rgba(15,23,42,.95);--p:#1e293b;--i:#0b1220;--d:#334155;--f:#e2e8f0;--m:#94a3b8}body[data-theme=light]{--b:rgba(255,255,255,.97);--p:#f8fafc;--i:#fff;--d:#cbd5e1;--f:#0f172a;--m:#475569}.vp,.vb,.vi{border:1px solid var(--d);color:var(--f);border-radius:6px;box-sizing:border-box}.vp,.vb,.vhdr,.vbd,.vf{display:flex}.vbd,.vf,#vst-rail,#vst-inspector{flex-direction:column}.vp{position:absolute;background:var(--b);font-size:12px;z-index:71}.vp.hidden{display:none!important}#vst-toolbar{top:8px;left:50%;transform:translateX(-50%);z-index:72;align-items:center;gap:5px;padding:5px 8px}#vst-rail,#vst-inspector{top:52px;bottom:8px;overflow:hidden;width:206px}#vst-rail{left:8px}#vst-inspector{right:8px}.vb,.vi{font:600 11px/1.2 inherit}.vb{background:var(--p);cursor:pointer;align-items:center;gap:4px;padding:5px 7px}.vb:hover,.vi:focus{border-color:#38bdf8;outline:0}.vb.on{background:#0284c7;border-color:#38bdf8;color:#fff}.vb.del{border-color:#991b1b;color:#fca5a5}.vb:disabled{opacity:.4}.vm{color:var(--m);font-size:10px}.vg{display:grid;grid-template-columns:1fr 1fr;gap:5px}.vbd{flex:1;overflow-y:auto;padding:8px;gap:7px}.vhdr{padding:6px 8px;border-bottom:1px solid var(--d);justify-content:space-between;gap:5px}.vi{padding:3px 5px;background:var(--i);width:100%}.vf{gap:2px}.vf.f{grid-column:span 2}.vh,.vgp{stroke-width:2}.vh{fill:#0f172a;stroke:#38bdf8;cursor:nwse-resize}.vh.r{fill:#38bdf8;cursor:grab}.vgp{fill:#059669;stroke:#ecfdf5;cursor:grab}.vgl,.vsl,.vgh{fill:none;pointer-events:none;stroke-dasharray:5 4}.vgl{stroke:#10b981;stroke-width:1.75}.vsl{stroke:#f59e0b}.vgh{fill:rgba(56,189,248,.14);stroke:#38bdf8;stroke-width:2}`;

  const svgEl = (tag, a, parent) => { const n = document.createElementNS(NS, tag); if (a) for (const k in a) if (a[k] != null) n.setAttribute(k, String(a[k])); return parent ? parent.appendChild(n) : n; };

  function screenToSvg(svg, cx, cy) {
    if (!svg) return { x: 400, y: 240 };
    try { const c = svg.getScreenCTM?.(); if (c?.inverse) { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const o = p.matrixTransform(c.inverse()); return { x: r2(o.x), y: r2(o.y) }; } } catch (_) {}
    const rc = svg.getBoundingClientRect(), vb = svg.viewBox?.baseVal?.width > 0 ? svg.viewBox.baseVal : { x: 0, y: 0, width: 800, height: 480 };
    return { x: r2(vb.x + ((cx - rc.left) / mx(1, rc.width)) * vb.width), y: r2(vb.y + ((cy - rc.top) / mx(1, rc.height)) * vb.height) };
  }

  function bboxOf(node, s) {
    if (s) {
      const m = getShapeMeta(s.kind);
      if (m.origin === 'center') { const r = Number(s.r) || m.defaults.r || 34; return { x: s.x - r, y: s.y - r, width: r * 2, height: r * 2, cx: s.x, cy: s.y }; }
      const w = Number(s.w) || m.defaults.w || 120, h = Number(s.h) || m.defaults.h || 80;
      return { x: s.x, y: s.y, width: w, height: h, cx: s.x + w / 2, cy: s.y + h / 2 };
    }
    try { const b = node?.getBBox?.(); if (b) return { x: b.x, y: b.y, width: mx(8, b.width), height: mx(8, b.height), cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; } catch (_) {}
    return { x: 360, y: 200, width: 80, height: 80, cx: 400, cy: 240 };
  }

  const wrap = (l, body, full) => `<label class="vf${full ? ' f' : ''}"><span class="vm">${l}</span>${body}</label>`;
  const fld = (l, a, k, v, t, stp, full) => wrap(l, `<input class="vi" type="${t || 'text'}"${stp ? ` step="${stp}"` : ''} ${a}="${k}" value="${v ?? ''}"/>`, full);
  const hex = (v, fb) => (/^#[0-9a-f]{6}$/i.test(v) ? v : fb);
  const setTr = (s) => byId(s.id)?.setAttribute('transform', s.rotate ? `translate(${s.x},${s.y}) rotate(${s.rotate})` : `translate(${s.x},${s.y})`);

  function initVisualStageController(ui) {
    if (ui._visualStage) return ui._visualStage;
    if (typeof document !== 'undefined' && !byId('lumina-visual-stage-css')) { const s = document.createElement('style'); s.id = 'lumina-visual-stage-css'; s.textContent = CSS; document.head.appendChild(s); }

    const st = { active: false, tab: 'shapes', grid: true, gizmos: true, sel: null, shapes: [], motions: [], interactions: [], managedTargets: new Set(), hist: createHistoryStack(30), drag: null, pDrag: null, els: {} };
    const snap = (v) => (st.grid ? rd(v / 10) * 10 : r2(v));
    const findS = (id) => st.shapes.find((s) => s.id === strip(id)) || null;
    const findM = (id) => st.motions.find((m) => m.target === toSel(id)) || null;
    const findI = (id) => st.interactions.find((x) => x.target === toSel(id)) || null;
    const uid = (k) => { const u = new Set(st.shapes.map((s) => s.id)); let n = st.shapes.length + 1; while (u.has(`${k}-${n}`) || byId(`${k}-${n}`)) n++; return `${k}-${n}`; };
    const ensureDeps = () => { const ll = global.ASTLazyLoader; return Promise.all([ll?.ensurePrimitives?.(), ll?.ensureMathPrimitives?.(ui.engine)]); };

    const getAst = () => { const sm = global.ASTPlayerUIStudio, ed = ui.elements?.devEditorAst; return ed?.value ? (sm?.unfoldAstFromStudioEditor ? sm.unfoldAstFromStudioEditor.call(ui, ed.value) : ed.value) : (ui.engine?.getCurrentAstSource?.() || ''); };
    const setEd = (ast) => { const sm = global.ASTPlayerUIStudio, ed = ui.elements?.devEditorAst; if (ed) { ed.value = sm?.foldAstForStudioEditor ? sm.foldAstForStudioEditor.call(ui, ast) : ast; ui._studioInitialAst = ed.value; } };
    const notifyParent = (ast) => ui.engine?.notifyParent?.({ type: 'STUDIO_STAGE_SYNC', astText: ast || getAst(), svgText: ui.engine?.getCleanCompanionSvg?.() || ui.engine?.getStageSvgSnapshot?.() || '', shapes: st.shapes.map((s) => ({ ...s })), motions: st.motions.map((m) => ({ ...m })), interactions: st.interactions.map((x) => ({ ...x })), selectedId: st.sel });

    function syncFromScene(seed) {
      const ast = getAst(), ex = extractSceneShapesAndMotions(ui.engine, ast);
      st.shapes = ex.shapes; st.motions = ex.motions;
      const shapeTargetSet = new Set(st.shapes.map((s) => toSel(s.id)));
      const extracted = extractSceneInteractions(ast);
      st.interactions = extracted.filter((x) => shapeTargetSet.has(x.target) || st.managedTargets.has(x.target));
      st.interactions.forEach((x) => st.managedTargets.add(x.target));
      if (seed && !st.hist.size() && ast) st.hist.push({ ast, selectedId: st.sel });
      if (st.sel && !findS(st.sel) && !byId(st.sel)) st.sel = null;
      renderAll();
    }

    function commitAst(rec = true) {
      let next = patchAstSection(patchAstSection(getAst(), 'shapes', st.shapes.map(serializeShapeExpr)), 'motions', st.motions.map(serializeMotionExpr));
      if (st.managedTargets.size > 0 || st.interactions.length > 0) {
        next = mergeInteractionsIntoAst(next, st.managedTargets, st.interactions);
      }
      setEd(next); if (rec) st.hist.push({ ast: next, selectedId: st.sel });
      const eng = ui.engine, wasPlaying = Boolean(eng?.isPlaying);
      ensureDeps().then(() => {
        eng?.hotReloadAst?.(next);
        if (!wasPlaying && eng?.pause) { eng.pause(); eng.mathMotion?.reset?.(); }
        ui.refreshAstSvgMatcher?.(); renderAll(); notifyParent(next);
      });
    }

    const applySnap = (sn) => { if (!sn?.ast) return; setEd(sn.ast); st.sel = sn.selectedId || null; ui.engine?.hotReloadAst?.(sn.ast); syncFromScene(false); notifyParent(sn.ast); };
    const togglePlay = () => { ui.engine.isPlaying ? ui.engine.pause() : ui.engine.play(); renderTb(); };
    const resetSim = () => { ui.engine.mathMotion?.reset?.(); ui.engine.seek?.(0); renderAll(); };
    const dupSel = () => { const o = findS(st.sel); if (!o) return; const c = { ...o, id: uid(o.kind), x: mn(740, o.x + 20), y: mn(430, o.y + 20) }; st.shapes.push(c); st.sel = c.id; commitAst(); };
    const delSel = () => { if (!st.sel || !findS(st.sel)) return; const oldT = `#${st.sel}`; st.shapes = st.shapes.filter((s) => s.id !== st.sel); st.motions = st.motions.filter((m) => m.target !== oldT); st.interactions = st.interactions.filter((x) => x.target !== oldT); st.managedTargets.add(oldT); st.sel = null; commitAst(); };

    function ensureDom() {
      if (st.els.tb) return;
      const host = ui.elements?.playerStage || byId('player-stage') || document.body;
      const mk = (tag, id, html) => { const el = document.createElement(tag); el.id = id; el.className = 'vp hidden'; el.innerHTML = html; return host.appendChild(el); };
      const tbHtml = '*play:Play,reset:Reset,*grid:Snap,*gizmos:Gizmos,!undo:Undo,!redo:Redo,!dup:Dup,!del:Del,rd,ast:AST/Nano,close:Done'.split(',')
        .map((x) => { if (x === 'rd') return '<span class="vm" id="vst-rd">Ready</span>'; const [k, lbl] = x.split(':'), c = k[0], id = c === '*' || c === '!' ? k.slice(1) : k; return `<button class="vb${c === '*' ? ' on' : ''}${id === 'del' ? ' del' : ''}" data-vst="${id}"${c === '!' ? ' disabled' : ''}>${lbl}</button>`; }).join('');
      const tb = mk('div', 'vst-toolbar', tbHtml);
      const rail = mk('aside', 'vst-rail', '<div class="vhdr vg"><button class="vb on" data-rail="shapes">Shapes</button><button class="vb" data-rail="motions">Motions</button></div><div class="vbd" id="vst-rb"></div>');
      const insp = mk('aside', 'vst-inspector', '<div class="vhdr"><b id="vst-it">Inspector</b><span id="vst-ik" class="vm"></span></div><div class="vbd" id="vst-ib"></div>');
      const ov = ui.elements?.devOverlayRoot || byId('dev-overlay-root');
      const els = { tb, rail, insp, rb: byId('vst-rb'), ib: byId('vst-ib'), it: byId('vst-it'), ik: byId('vst-ik'), rd: byId('vst-rd') };
      if (ov) {
        els.sg = svgEl('g', { id: 'vst-overlay-group', style: 'display:none' }, ov);
        for (const k of ['grid', 'snap', 'gizmo', 'select', 'ghost']) els[k === 'select' ? 'sel' : k] = svgEl('g', { id: `vst-${k}-layer`, 'pointer-events': k === 'gizmo' || k === 'select' ? null : 'none' }, els.sg);
      }
      st.els = els; bindEvents();
    }

    function renderRail() {
      const rb = st.els.rb; if (!rb) return;
      st.els.rail.querySelectorAll('[data-rail]').forEach((b) => b.classList.toggle('on', b.dataset.rail === st.tab));
      rb.innerHTML = st.tab === 'shapes'
        ? `<span class="vm">KITS</span><div style="display:flex;gap:4px">${getKits().map((k) => `<button class="vb" data-kit="${k.id}">+${k.label}</button>`).join('')}</div><span class="vm">SHAPES</span><div class="vg">${getCatalog().map((s) => `<button class="vb" data-sk="${s.kind}">${s.label}</button>`).join('')}</div>`
        : `<span class="vm">${st.sel ? `#${st.sel}` : 'SELECT'}</span>${MOTION_CATALOG.map((m) => `<button class="vb" data-mk="${m.kind}"><b>${m.label}</b> <span class="vm">${m.desc}</span></button>`).join('')}`;
    }

    function renderInspector() {
      const els = st.els, ib = els.ib; if (!ib) return;
      const id = st.sel, s = id ? findS(id) : null, dom = id ? byId(id) : null, m = id ? findM(id) : null, act = id ? findI(id) : null;
      if (!id || (!s && !dom)) { els.it.textContent = 'Inspector'; els.ik.textContent = `${st.shapes.length}S·${st.motions.length}M`; ib.innerHTML = '<div class="vm">Select or drag a shape.</div>'; return; }
      els.it.textContent = `#${id}`; els.ik.textContent = s ? s.kind : dom.tagName.toLowerCase();
      const out = [];
      if (s) {
        const nums = [['X', 'x', s.x], ['Y', 'y', s.y]].concat(getShapeMeta(s.kind).origin === 'center' ? [['R', 'r', s.r || 34]] : [['W', 'w', s.w || 120], ['H', 'h', s.h || 80]], [['Rot', 'rotate', s.rotate || 0, 5], ['Op', 'fillOpacity', s.fillOpacity ?? 0.3, 0.05], ['SW', 'strokeWidth', s.strokeWidth ?? 2, 0.5]]);
        out.push('<div class="vg">', fld('ID', 'data-sf', 'id', s.id, 'text', 0, 1), nums.map(([l, k, v, stp]) => fld(l, 'data-sf', k, r2(v), 'number', stp)).join(''),
          fld('Fill', 'data-sf', 'fill', hex(s.fill, '#0284c7'), 'color'), fld('Stroke', 'data-sf', 'stroke', hex(s.stroke, '#38bdf8'), 'color'),
          s.kind === 'playing-card' ? fld('Rank', 'data-sf', 'rank', s.rank || 'A') + fld('Suit', 'data-sf', 'suit', s.suit || '♥') : (s.kind === 'coin' || s.kind === 'banknote') ? fld('Cur', 'data-sf', 'currency', s.currency || '£') + fld('Val', 'data-sf', 'value', s.value || '10') : fld('Label', 'data-sf', 'label', s.label || '', 'text', 0, 1),
          '</div><div class="vg"><button class="vb" data-lyr="-1">Back</button><button class="vb" data-lyr="1">Front</button></div>');
      }
      out.push('<div class="vf" style="border-top:1px solid var(--d);padding-top:6px;gap:6px">');
      const opt = (v, l, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${l}</option>`;
      if (!m) out.push(`<select class="vi" id="vst-qm">${opt('', 'Attach motion…')}${MOTION_CATALOG.map((c) => opt(c.kind, c.label)).join('')}</select>`);
      else {
        const eo = getEasings().map((e) => opt(e, e, (m.ease || 'linear') === e)).join('');
        out.push(`<div class="vhdr" style="padding:0;border:0"><b style="color:#10b981">${m.kind}</b><button class="vb del" data-rmm="1">Remove</button></div><div class="vg">`,
          (MOTION_MAP[m.kind]?.ui || []).map(([k, tp]) => {
            const l = k.length <= 2 ? k.toUpperCase() : cap(k).slice(0, 6);
            return tp === 'e' ? wrap(l, `<select class="vi" data-mf="${k}">${eo}</select>`) : fld(l, 'data-mf', k, r2(m[k] ?? 0), 'number', tp || 0);
          }).join(''), '</div>');
      }
      out.push('</div><div class="vf" style="border-top:1px solid var(--d);padding-top:6px;gap:5px"><span class="vm">ON CLICK (v2.7.0)</span>');
      const actKind = act?.action || '';
      out.push(`<select class="vi" id="vst-act">${opt('', 'No click action', !actKind)}${opt('speak-tone', 'Speak + Synth Chime', actKind === 'speak-tone')}${opt('speak', 'Speak Only (TTS/BSL)', actKind === 'speak')}${opt('tone', 'Play Synth Tone', actKind === 'tone')}${opt('load-cartridge', 'Open Cartridge Link', actKind === 'load-cartridge')}</select>`);
      if (act && (act.action === 'speak' || act.action === 'speak-tone')) {
        out.push(fld('Speak Text', 'data-if', 'text', act.text || (s?.label ? `${s.label} selected` : `${id} selected`), 'text', 0, 1));
      }
      if (act && (act.action === 'tone' || act.action === 'speak-tone' || act.action === 'load-cartridge')) {
        const curTone = act.tone || VST_TONE_PRESETS[0].patch;
        out.push(wrap('Tone', `<select class="vi" data-if="tone">${VST_TONE_PRESETS.map((tp) => opt(tp.patch, tp.label, curTone === tp.patch)).join('')}</select>`, 1));
      }
      if (act && act.action === 'load-cartridge') {
        out.push(fld('Cartridge ID', 'data-if', 'cartridgeId', act.cartridgeId || 'altar-anatomy', 'text', 0, 1));
      }
      ib.innerHTML = out.join('') + '</div>';
    }

    function renderGrid() {
      const g = st.els.grid; if (!g) return; g.replaceChildren();
      if (!st.active || !st.grid) return;
      let d = ''; for (let x = 20; x < 800; x += 20) d += `M${x} 0V480`; for (let y = 20; y < 480; y += 20) d += `M0 ${y}H800`;
      svgEl('path', { d, stroke: 'rgba(148,163,184,.15)', 'stroke-width': 0.8, fill: 'none' }, g);
    }

    function renderGizmos() {
      const g = st.els.gizmo; if (!g) return; g.replaceChildren();
      if (!st.active || !st.gizmos) return;
      const selT = st.sel ? `#${st.sel}` : null;
      st.motions.forEach((m, i) => {
        const isSel = m.target === selT, tid = strip(m.target), b = bboxOf(byId(tid), findS(tid)), grp = svgEl('g', { opacity: isSel ? 1 : 0.45 }, g);
        const v = (k, d) => Number(m[k] ?? d);
        const gEl = (t, a) => svgEl(t, Object.assign({ class: 'vgl' }, a), grp);
        const pt = (cx, cy, gk) => isSel && svgEl('circle', { class: 'vgp', cx, cy, r: 7, 'data-gz': gk, 'data-mi': i }, grp);
        const ln = (x1, y1, x2, y2, ex) => gEl('line', Object.assign({ x1, y1, x2, y2 }, ex));
        if (m.kind === 'oscillate') { const ax = v('ampX', 0), ay = v('ampY', 28); ln(b.cx - ax, b.cy - ay, b.cx + ax, b.cy + ay); pt(b.cx + ax, b.cy + ay, 'osc'); }
        else if (m.kind === 'orbit') { const cx = v('cx', 400), cy = v('cy', 240), rx = mx(8, v('rx', 100)), ry = mx(8, v('ry', rx)); gEl('ellipse', { cx, cy, rx, ry }); pt(cx, cy, 'oc'); pt(cx + rx, cy, 'orx'); pt(cx, cy - ry, 'ory'); }
        else if (m.kind === 'patrol' || m.kind === 'tween') { const x1 = v('x1', 220), y1 = v('y1', 240), x2 = v('x2', 580), y2 = v('y2', 240); ln(x1, y1, x2, y2); pt(x1, y1, 'p1'); pt(x2, y2, 'p2'); }
        else if (m.kind === 'bounce-bounds') { const x0 = v('minX', 70), y0 = v('minY', 60), x1 = v('maxX', 730), y1 = v('maxY', 420); gEl('rect', { x: x0, y: y0, width: mx(20, x1 - x0), height: mx(20, y1 - y0) }); pt(x0, y0, 'bnw'); pt(x1, y1, 'bse'); }
        else if (m.kind === 'projectile') {
          const x0 = v('x', 160), y0 = v('y', 360), vx = v('vx', 210), vy = v('vy', -270), gr = v('gravity', 380), pts = [];
          for (let k = 0; k <= 12; k++) { const t = k * 0.14; pts.push(`${r2(x0 + vx * t)},${r2(y0 + vy * t + 0.5 * gr * t * t)}`); }
          gEl('polyline', { points: pts.join(' ') });
          ln(x0, y0, x0 + vx * 0.35, y0 + vy * 0.35, { class: null, stroke: '#34d399', 'stroke-width': 2 }); pt(x0, y0, 'pxy'); pt(x0 + vx * 0.35, y0 + vy * 0.35, 'pvel');
        } else if (m.kind === 'follow' || m.kind === 'homing' || m.kind === 'spring-follow') {
          const tx = v('tx', 520), ty = v('ty', 240); ln(b.cx, b.cy, tx, ty); pt(tx, ty, 'tgt');
        } else if (m.kind === 'grid-step') { const cw = mx(10, v('cellW', 40)), ch = mx(10, v('cellH', cw)); gEl('rect', { x: b.cx - cw / 2, y: b.cy - ch / 2, width: cw, height: ch }); }
      });
    }

    function renderSel() {
      const g = st.els.sel; if (!g) return; g.replaceChildren();
      if (!st.active || !st.sel) return;
      const s = findS(st.sel), dom = byId(st.sel); if (!s && !dom) return;
      const b = bboxOf(dom, s);
      svgEl('rect', { x: b.x - 2, y: b.y - 2, width: b.width + 4, height: b.height + 4, fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.75, 'stroke-dasharray': '5 3', 'pointer-events': 'none' }, g);
      if (!s) return;
      svgEl('line', { x1: b.cx, y1: b.y - 2, x2: b.cx, y2: b.y - 22, stroke: '#38bdf8', 'stroke-width': 1.5, 'pointer-events': 'none' }, g);
      svgEl('circle', { class: 'vh r', cx: b.cx, cy: b.y - 24, r: 6, 'data-hd': 'rot' }, g);
      if (getShapeMeta(s.kind).origin === 'center') svgEl('circle', { class: 'vh', cx: b.x + b.width, cy: b.cy, r: 6, 'data-hd': 'rad' }, g);
      else [['nw', b.x, b.y], ['ne', b.x + b.width, b.y], ['se', b.x + b.width, b.y + b.height], ['sw', b.x, b.y + b.height]].forEach(([hk, hx, hy]) => svgEl('rect', { class: 'vh', x: hx - 5, y: hy - 5, width: 10, height: 10, rx: 2, 'data-hd': hk }, g));
    }

    function renderTb() {
      const tb = st.els.tb; if (!tb) return;
      const s = st.sel ? findS(st.sel) : null, q = (k) => tb.querySelector(`[data-vst="${k}"]`);
      q('play').textContent = ui.engine?.isPlaying ? 'Pause' : 'Play'; q('grid').classList.toggle('on', st.grid); q('gizmos').classList.toggle('on', st.gizmos);
      q('undo').disabled = !st.hist.canUndo(); q('redo').disabled = !st.hist.canRedo(); q('dup').disabled = !s; q('del').disabled = !s;
      st.els.rd.textContent = s ? `#${s.id} (${r2(s.x)},${r2(s.y)})` : `${st.shapes.length}S · ${st.motions.length}M`;
    }

    const renderAll = () => { if (st.els.tb) { renderTb(); renderRail(); renderInspector(); renderGrid(); renderGizmos(); renderSel(); } };

    function stampAt(kind, x, y) {
      const m = getShapeMeta(kind), id = uid(m.kind), px = snap(m.origin === 'center' ? x : x - (m.defaults.w || 120) / 2), py = snap(m.origin === 'center' ? y : y - (m.defaults.h || 80) / 2);
      st.shapes.push(Object.assign({}, m.defaults, { kind: m.kind, id, x: cl(px, 10, 760), y: cl(py, 10, 450), rotate: 0 }));
      st.sel = id; commitAst(); ui.showToast?.(`+${id}`);
    }

    function attachMotion(kind) {
      if (!st.sel) return ui.showToast?.('Select shape');
      const sel = `#${st.sel}`, other = st.shapes.find((s) => s.id !== st.sel);
      st.motions = st.motions.filter((m) => m.target !== sel).concat([buildSmartMotionDefault(kind, sel, bboxOf(byId(st.sel), findS(st.sel)), other ? `#${other.id}` : '#scene-root')]);
      commitAst(); ui.showToast?.(`${kind} -> ${sel}`);
    }

    function snapGuides(cx, cy, skip) {
      const sl = st.els.snap; if (!sl) return { dx: 0, dy: 0 }; sl.replaceChildren();
      const xs = [400], ys = [240]; st.shapes.forEach((s) => { if (s.id !== skip) { const b = bboxOf(null, s); xs.push(b.cx); ys.push(b.cy); } });
      let dx = 0, dy = 0;
      for (const tx of xs) if (ab(cx - tx) <= 6) { dx = tx - cx; svgEl('line', { class: 'vsl', x1: tx, y1: 0, x2: tx, y2: 480 }, sl); break; }
      for (const ty of ys) if (ab(cy - ty) <= 6) { dy = ty - cy; svgEl('line', { class: 'vsl', x1: 0, y1: ty, x2: 800, y2: ty }, sl); break; }
      return { dx, dy };
    }

    function bindEvents() {
      const els = st.els, svg = ui.elements?.stageSvg, on = (el, ev, fn) => el?.addEventListener(ev, fn), stop = (e) => { e.preventDefault(); e.stopPropagation(); };
      let tmr = null; const sched = () => { clearTimeout(tmr); tmr = setTimeout(() => commitAst(), 120); };

      on(els.tb, 'click', (e) => ({ play: togglePlay, reset: resetSim, grid: () => { st.grid = !st.grid; renderAll(); }, gizmos: () => { st.gizmos = !st.gizmos; renderAll(); }, undo: () => applySnap(st.hist.undo()), redo: () => applySnap(st.hist.redo()), dup: dupSel, del: delSel, ast: () => ui.toggleDevStudio(), close: () => setActive(false) })[e.target.closest('[data-vst]')?.dataset.vst]?.());

      on(els.rail, 'click', (e) => {
        const d = e.target.closest('[data-rail],[data-kit],[data-mk]')?.dataset; if (!d) return;
        if (d.rail) { st.tab = d.rail; renderRail(); } else if (d.mk) attachMotion(d.mk);
        else if (d.kit) {
          const kit = getKits().find((k) => k.id === d.kit); if (!kit) return;
          kit.shapes.forEach((x) => { if (!st.shapes.some((s) => s.id === x.id)) st.shapes.push({ ...x }); });
          kit.motions.forEach((x) => { if (!st.motions.some((m) => m.id === x.id)) st.motions.push({ ...x }); });
          st.sel = kit.shapes[kit.shapes.length - 1].id; commitAst();
        }
      });

      on(els.rail, 'pointerdown', (e) => { const sk = e.target.closest('[data-sk]')?.dataset.sk; if (sk) { e.preventDefault(); st.pDrag = { kind: sk, sx: e.clientX, sy: e.clientY, moved: false }; } });

      on(els.insp, 'input', (e) => {
        const t = e.target, ds = t.dataset, isN = t.type === 'number', val = isN ? Number(t.value) : t.value;
        if (isN && !Number.isFinite(val)) return;
        const s = st.sel ? findS(st.sel) : null, m = st.sel ? findM(st.sel) : null, act = st.sel ? findI(st.sel) : null;
        if (s && ds.sf) {
          if (ds.sf === 'id') {
            const nid = slug(val, s.id), old = `#${s.id}`; s.id = nid; st.sel = nid;
            st.motions.forEach((mo) => { if (mo.target === old) mo.target = `#${nid}`; });
            st.interactions.forEach((ix) => { if (ix.target === old) ix.target = `#${nid}`; });
            if (st.managedTargets.has(old)) { st.managedTargets.add(`#${nid}`); }
          } else { s[ds.sf] = val; if (isN) { renderSel(); renderGizmos(); } }
          sched();
        } else if (m && ds.mf) { m[ds.mf] = val; renderGizmos(); sched(); }
        else if (act && ds.if) { act[ds.if] = val; sched(); }
      });

      on(els.insp, 'change', (e) => {
        if (e.target.id === 'vst-qm' && e.target.value) attachMotion(e.target.value);
        else if (e.target.id === 'vst-act' && st.sel) {
          const tgt = `#${st.sel}`, kind = e.target.value, s = findS(st.sel);
          st.managedTargets.add(tgt);
          st.interactions = st.interactions.filter((x) => x.target !== tgt);
          if (kind) {
            st.interactions.push({
              target: tgt,
              action: kind,
              text: s?.label ? `${s.label} selected` : `${st.sel} selected`,
              tone: VST_TONE_PRESETS[0].patch,
              cartridgeId: 'altar-anatomy',
            });
          }
          commitAst();
        } else if (e.target.dataset?.if === 'tone' && st.sel) {
          const act = findI(st.sel);
          if (act) { act.tone = e.target.value; commitAst(); }
        }
      });
      on(els.insp, 'click', (e) => {
        if (e.target.closest('[data-rmm]') && st.sel) { st.motions = st.motions.filter((m) => m.target !== `#${st.sel}`); commitAst(); return; }
        const dir = Number(e.target.closest('[data-lyr]')?.dataset.lyr);
        if (dir && st.sel) { const i = st.shapes.findIndex((s) => s.id === st.sel), j = i + dir; if (i >= 0 && j >= 0 && j < st.shapes.length) { [st.shapes[i], st.shapes[j]] = [st.shapes[j], st.shapes[i]]; commitAst(); } }
      });

      on(svg, 'pointerdown', (e) => {
        if (!st.active) return;
        const pt = screenToSvg(svg, e.clientX, e.clientY), gz = e.target.closest?.('[data-gz]'), hd = e.target.closest?.('[data-hd]');
        if (gz || (hd && st.sel)) { stop(e); if (gz) { const mo = st.motions[Number(gz.dataset.mi)]; if (mo) st.drag = { mode: 'gz', gk: gz.dataset.gz, mo, pt }; } else { const s = findS(st.sel); if (s) st.drag = { mode: 'hd', hd: hd.dataset.hd, s, o: { ...s }, pt }; } return; }
        let n = e.target, hitS = null, hitId = null;
        while (n && n !== ui.elements?.sceneRoot && n !== svg) { if (n.id) { const s = findS(n.id); if (s) { hitS = s; hitId = s.id; break; } if (!hitId) hitId = n.id; } n = n.parentNode; }
        st.sel = hitId; if (hitS) { stop(e); st.drag = { mode: 'mv', s: hitS, o: { ...hitS }, pt, moved: false }; }
        renderAll();
      });

      on(window, 'pointermove', (e) => {
        if (!st.active || !svg) return;
        const pt = screenToSvg(svg, e.clientX, e.clientY);
        if (st.pDrag) {
          if (M.hypot(e.clientX - st.pDrag.sx, e.clientY - st.pDrag.sy) > 6) st.pDrag.moved = true;
          if (st.pDrag.moved && els.ghost) { const m = getShapeMeta(st.pDrag.kind), isC = m.origin === 'center', w = isC ? (m.defaults.r || 34) * 2 : (m.defaults.w || 120), h = isC ? w : (m.defaults.h || 80); els.ghost.replaceChildren(svgEl('rect', { class: 'vgh', x: snap(pt.x - w / 2), y: snap(pt.y - h / 2), width: w, height: h, rx: isC ? w / 2 : 8 })); }
          return;
        }
        if (!st.drag) return;
        const d = st.drag;
        if (d.mode === 'mv') {
          const dx = pt.x - d.pt.x, dy = pt.y - d.pt.y; if (M.hypot(dx, dy) > 2) d.moved = true;
          const nx = snap(d.o.x + dx), ny = snap(d.o.y + dy), b = bboxOf(null, { ...d.s, x: nx, y: ny }), sg = snapGuides(b.cx, b.cy, d.s.id);
          d.s.x = r2(nx + sg.dx); d.s.y = r2(ny + sg.dy); setTr(d.s); renderSel(); renderGizmos(); renderTb();
        } else if (d.mode === 'hd') {
          const s = d.s, o = d.o;
          if (d.hd === 'rot') { const b = bboxOf(null, s), deg = rd((M.atan2(pt.y - b.cy, pt.x - b.cx) * 180) / M.PI + 90); s.rotate = e.shiftKey ? rd(deg / 15) * 15 : deg; setTr(s); }
          else if (d.hd === 'rad') s.r = cl(snap(M.hypot(pt.x - s.x, pt.y - s.y)), 10, 220);
          else {
            const dx = pt.x - d.pt.x, dy = pt.y - d.pt.y, ow = o.w || 120, oh = o.h || 80;
            if (d.hd.includes('e')) s.w = mx(24, snap(ow + dx));
            if (d.hd.includes('s')) s.h = mx(20, snap(oh + dy));
            if (d.hd.includes('w')) { const nw = mx(24, snap(ow - dx)); s.x = r2(o.x + ow - nw); s.w = nw; }
            if (d.hd.includes('n')) { const nh = mx(20, snap(oh - dy)); s.y = r2(o.y + oh - nh); s.h = nh; }
          }
          renderSel(); renderTb();
        } else if (d.mode === 'gz') {
          const mo = d.mo, sx = snap(pt.x), sy = snap(pt.y), v = (k, fb) => mo[k] ?? fb;
          ({ osc: () => { const tid = strip(mo.target), b = bboxOf(byId(tid), findS(tid)); mo.ampX = rd(ab(sx - b.cx)); mo.ampY = rd(ab(sy - b.cy)); }, oc: () => { mo.cx = sx; mo.cy = sy; }, orx: () => { mo.rx = mx(12, ab(sx - v('cx', 400))); }, ory: () => { mo.ry = mx(12, ab(sy - v('cy', 240))); }, p1: () => { mo.x1 = sx; mo.y1 = sy; }, p2: () => { mo.x2 = sx; mo.y2 = sy; }, pxy: () => { mo.x = sx; mo.y = sy; }, tgt: () => { mo.tx = sx; mo.ty = sy; }, bnw: () => { mo.minX = mn(v('maxX', 730) - 30, sx); mo.minY = mn(v('maxY', 420) - 30, sy); }, bse: () => { mo.maxX = mx(v('minX', 70) + 30, sx); mo.maxY = mx(v('minY', 60) + 30, sy); }, pvel: () => { mo.vx = rd((pt.x - v('x', 160)) / 0.35); mo.vy = rd((pt.y - v('y', 360)) / 0.35); } })[d.gk]?.();
          renderGizmos();
        }
      });

      on(window, 'pointerup', (e) => {
        if (!st.active) return;
        if (st.pDrag) {
          const pd = st.pDrag; st.pDrag = null; els.ghost?.replaceChildren();
          if (pd.moved && svg) { const rc = svg.getBoundingClientRect(); if (e.clientX >= rc.left && e.clientX <= rc.right && e.clientY >= rc.top && e.clientY <= rc.bottom) { const p = screenToSvg(svg, e.clientX, e.clientY); stampAt(pd.kind, p.x, p.y); } }
          else stampAt(pd.kind, 400 + ((st.shapes.length % 5) - 2) * 24, 240);
          return;
        }
        if (st.drag) { const chg = st.drag.mode !== 'mv' || st.drag.moved; st.drag = null; els.snap?.replaceChildren(); if (chg) commitAst(); else renderInspector(); }
      });

      const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      on(window, 'keydown', (e) => {
        if (!st.active || /^(input|textarea|select)$/i.test(e.target?.tagName || '')) return;
        const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        if (mod && k === 'z') { e.preventDefault(); applySnap(e.shiftKey ? st.hist.redo() : st.hist.undo()); }
        else if (mod && k === 'd') { e.preventDefault(); dupSel(); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); }
        else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
        else if (k === 'g') { st.grid = !st.grid; renderAll(); }
        else if (k === 'r') resetSim();
        else if (ARROWS[e.key] && st.sel) { const s = findS(st.sel); if (s) { e.preventDefault(); const d = e.shiftKey ? 10 : 1, [ax, ay] = ARROWS[e.key]; s.x = r2(s.x + ax * d); s.y = r2(s.y + ay * d); commitAst(); } }
        else if (e.key === 'Tab' && st.shapes.length) { e.preventDefault(); st.sel = st.shapes[(st.shapes.findIndex((s) => s.id === st.sel) + 1) % st.shapes.length].id; renderAll(); }
      });
    }

    function setActive(en) {
      ensureDom(); st.active = Boolean(en);
      document.body.classList.toggle('visual-stage-active', st.active);
      for (const el of [st.els.tb, st.els.rail, st.els.insp]) el.classList.toggle('hidden', !st.active);
      if (st.els.sg) st.els.sg.style.display = st.active ? '' : 'none';
      if (st.active) { if (ui.engine?.isPlaying) ui.engine.pause(); ensureDeps().then(() => syncFromScene(true)); }
      ui.engine?.notifyParent?.({ type: 'VISUAL_STAGE_MODE_CHANGED', enabled: st.active });
    }

    ui._visualStage = { state: st, setActive, toggle: () => setActive(!st.active), refreshFromScene: () => { if (st.active) syncFromScene(false); }, stampAt, attachMotion };
    return ui._visualStage;
  }

  const ASTPlayerUIStudioStage = {
    get SHAPE_CATALOG() { return getCatalog(); },
    get SHAPE_KITS() { return getKits(); },
    MOTION_CATALOG,
    get EASING_NAMES() { return Object.freeze(getEasings()); },
    serializeShapeExpr, serializeMotionExpr, patchAstSection, buildSmartMotionDefault,
    createHistoryStack, extractSceneShapesAndMotions,
    runPrimitiveAwareDeterministicRemix: (ctx) => global.ASTPlayerUIStudioRemix?.runPrimitiveAwareDeterministicRemix?.(ctx) || null,
    setVisualStageMode(en) { initVisualStageController(this).setActive(Boolean(en)); },
    toggleVisualStageMode() { initVisualStageController(this).toggle(); },
    refreshVisualStageFromScene() { this._visualStage?.refreshFromScene(); },
  };

  global.ASTPlayerUIStudioStage = ASTPlayerUIStudioStage;
  if (typeof module !== 'undefined' && module.exports) module.exports = { ASTPlayerUIStudioStage };
})(typeof window !== 'undefined' ? window : globalThis);
