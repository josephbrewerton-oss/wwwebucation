/**
 * scripts/test-phet-gestures.ts
 * Verification Suite for Zero-Dependency PhET-Inspired Gesture VM Enhancements:
 * 1. Per-pointer multi-touch concurrent drags & conflict isolation
 * 2. Touch-dilated hit areas (:touch-pad) & touch-snagging (:touch-snag)
 * 3. Tap-vs-drag disambiguation (:drag-threshold)
 * 4. Parent-space CTM projection, slider :track-target click-to-drag, and bind-input grab-offset
 * 5. Escape key & pointercancel rollback (:cancel-rollback & :drop-zone)
 * 6. WCAG keyboard dragging (Arrow / Shift fine / PageUp coarse / Home / End), GrabDragInteraction,
 *    exponential pitch-mapped sonification (:tone-range + boundary cue), and ARIA live region
 * 7. Media-agnostic invariant & gzipped bundle budget verification
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import * as zlib from 'node:zlib';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string): void {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

interface MockBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function makeMockEl(
  id: string,
  tag = 'g',
  initialAttrs: Record<string, string> = {},
  bbox?: MockBox
) {
  const attrs = new Map<string, string>(Object.entries(initialAttrs));
  if (id) attrs.set('id', id);
  const classSet = new Set<string>(
    String(initialAttrs.class || '')
      .split(/\s+/)
      .filter(Boolean)
  );
  const node: any = {
    tagName: tag.toUpperCase(),
    id,
    attrs,
    style: {} as Record<string, string>,
    textContent: '',
    parentNode: null as any,
    parentElement: null as any,
    children: [] as any[],
    classList: {
      add(c: string) {
        classSet.add(c);
        attrs.set('class', Array.from(classSet).join(' '));
      },
      remove(c: string) {
        classSet.delete(c);
        attrs.set('class', Array.from(classSet).join(' '));
      },
      contains(c: string) {
        return classSet.has(c);
      },
    },
    setAttribute(k: string, v: any) {
      const sv = String(v);
      attrs.set(k, sv);
      if (k === 'id') node.id = sv;
      if (k === 'class') {
        classSet.clear();
        sv.split(/\s+/).filter(Boolean).forEach((c) => classSet.add(c));
      }
    },
    getAttribute(k: string) {
      return attrs.has(k) ? attrs.get(k)! : null;
    },
    removeAttribute(k: string) {
      attrs.delete(k);
    },
    hasAttribute(k: string) {
      return attrs.has(k);
    },
    matches(sel: string) {
      if (!sel) return false;
      return sel.split(',').some((rawPart) => {
        const part = rawPart.trim();
        if (!part) return false;
        if (node.id && part === `#${node.id}`) return true;
        if (part.startsWith('.')) {
          const req = part.split('.').filter(Boolean);
          return req.length > 0 && req.every((c) => classSet.has(c));
        }
        if (part.includes('[')) {
          const attrRe = /\[([^\]=]+)(?:="([^"]*)")?\]/g;
          let m: RegExpExecArray | null;
          let count = 0;
          while ((m = attrRe.exec(part)) !== null) {
            count++;
            const k = m[1].trim();
            if (!attrs.has(k)) return false;
            if (m[2] !== undefined && attrs.get(k) !== m[2]) return false;
          }
          return count > 0;
        }
        return false;
      });
    },
    closest(sel: string) {
      let cur: any = node;
      while (cur) {
        if (typeof cur.matches === 'function' && cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    contains(other: any) {
      let cur = other;
      while (cur) {
        if (cur === node) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    querySelectorAll(sel: string) {
      const out: any[] = [];
      const walk = (n: any) => {
        for (const c of n.children || []) {
          if (sel === '*' || (typeof c.matches === 'function' && c.matches(sel))) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    querySelector(sel: string) {
      return node.querySelectorAll(sel)[0] || null;
    },
    appendChild(child: any) {
      if (child && typeof child === 'object') {
        if (child.parentNode && Array.isArray(child.parentNode.children)) {
          const idx = child.parentNode.children.indexOf(child);
          if (idx >= 0) child.parentNode.children.splice(idx, 1);
        }
        child.parentNode = node;
        child.parentElement = node;
        node.children.push(child);
      }
      return child;
    },
    removeChild(child: any) {
      const idx = node.children.indexOf(child);
      if (idx >= 0) node.children.splice(idx, 1);
      return child;
    },
    remove() {
      if (node.parentNode && typeof node.parentNode.removeChild === 'function') {
        node.parentNode.removeChild(node);
      }
    },
    get lastChild() {
      return node.children[node.children.length - 1] || null;
    },
    getBBox() {
      if (bbox) {
        return { ...bbox };
      }
      return {
        x: parseFloat(attrs.get('x') || attrs.get('cx') || '0'),
        y: parseFloat(attrs.get('y') || attrs.get('cy') || '0'),
        width: parseFloat(attrs.get('width') || '20'),
        height: parseFloat(attrs.get('height') || '20'),
      };
    },
    getBoundingClientRect() {
      const b = node.getBBox();
      const tr = attrs.get('transform') || '';
      const tm = tr.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/);
      const tx = tm ? parseFloat(tm[1]) : 0;
      const ty = tm && tm[2] !== undefined ? parseFloat(tm[2]) : 0;
      return {
        left: b.x + tx,
        top: b.y + ty,
        right: b.x + tx + b.width,
        bottom: b.y + ty + b.height,
        width: b.width,
        height: b.height,
      };
    },
    focus() {},
    addEventListener() {},
    removeEventListener() {},
    setPointerCapture() {},
    releasePointerCapture() {},
  };
  return node;
}

function createGestureHarness(scene: any, elements: any[], opts: { immediateTimers?: boolean } = {}) {
  const playerDir = path.resolve(process.cwd(), 'static/player');
  const stageContainer = makeMockEl('stage-container', 'div');
  const stageSvg = makeMockEl('stage-svg', 'svg');
  stageContainer.appendChild(stageSvg);

  const allNodes: any[] = [];
  const registerNode = (el: any, parent: any = stageSvg) => {
    if (!el.parentNode) parent.appendChild(el);
    allNodes.push(el);
  };
  for (const el of elements) {
    registerNode(el, el.parentNode || stageSvg);
  }

  const collectTree = (root: any, out: any[] = []) => {
    for (const c of root.children || []) {
      out.push(c);
      collectTree(c, out);
    }
    return out;
  };

  stageSvg.querySelectorAll = (sel: string) =>
    collectTree(stageSvg).filter((n) => typeof n.matches === 'function' && n.matches(sel));
  stageSvg.querySelector = (sel: string) =>
    collectTree(stageSvg).find((n) => typeof n.matches === 'function' && n.matches(sel)) || null;
  stageSvg.createSVGPoint = () => ({
    x: 0,
    y: 0,
    matrixTransform(mat: any) {
      if (mat && typeof mat._apply === 'function') return mat._apply(this.x, this.y);
      return { x: this.x, y: this.y };
    },
  });
  stageSvg.getScreenCTM = () => ({
    a: 1, b: 0, c: 0, d: 1, e: 0, f: 0,
    inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, _apply: (x: number, y: number) => ({ x, y }) }),
  });

  const bodyEl = makeMockEl('mock-body', 'body');
  bodyEl.appendChild(stageContainer);

  let nowMs = 1000;
  const tones: Array<{ hz: number; wave: string; duration: number; gain: number }> = [];
  const docElMap = new Map<string, any>();

  const sandbox: any = {
    console,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    JSON,
    Date,
    parseFloat,
    parseInt,
    isNaN,
    isFinite,
    performance: { now: () => nowMs },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout: (fn: Function) => {
      if (opts.immediateTimers !== false) fn();
      return 1;
    },
    clearTimeout: () => {},
    document: {
      activeElement: null,
      body: bodyEl,
      getElementById(id: string) {
        return docElMap.get(id) || collectTree(bodyEl).find((n) => n.id === id) || null;
      },
      querySelector(sel: string) {
        return collectTree(bodyEl).find((n) => typeof n.matches === 'function' && n.matches(sel)) || null;
      },
      querySelectorAll(sel: string) {
        return collectTree(bodyEl).filter((n) => typeof n.matches === 'function' && n.matches(sel));
      },
      createElement(tag: string) {
        const el = makeMockEl('', tag);
        const origSet = el.setAttribute;
        el.setAttribute = (k: string, v: any) => {
          const sv = String(v);
          if (k === 'id') {
            el.attrs.set('id', sv);
            docElMap.set(sv, el);
            return;
          }
          origSet(k, sv);
        };
        Object.defineProperty(el, 'id', {
          get: () => el.attrs.get('id') || '',
          set: (val: string) => {
            const sv = String(val);
            el.attrs.set('id', sv);
            docElMap.set(sv, el);
          },
          configurable: true,
        });
        return el;
      },
      createElementNS(_ns: string, tag: string) {
        return makeMockEl('', tag);
      },
      addEventListener() {},
      removeEventListener() {},
    },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.removeEventListener = () => {};
  sandbox.focus = () => {};

  const ctx = vm.createContext(sandbox);
  for (const f of [
    'ast-expr.js',
    'site-gestures-profile.js',
    'site-gestures-actions.js',
    'site-gestures-compound.js',
    'site-gestures-drag.js',
    'site-gestures-keyboard.js',
    'site-gestures-input.js',
    'site-gestures.js',
  ]) {
    const code = fs.readFileSync(path.join(playerDir, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }

  const vars: Record<string, any> = {};
  if (scene.vars) {
    for (const [k, v] of Object.entries(scene.vars)) {
      vars[k] = typeof v === 'object' && v !== null && 'val' in (v as any) ? (v as any).val : v;
    }
  }
  const engine: any = {
    scene,
    vars,
    computed: {},
    activeBindInputs: Array.isArray(scene.activeBindInputs) ? scene.activeBindInputs : [],
    progress: 0,
    isPlaying: false,
    isContinuousSim: true,
    setVar(name: string, val: any) {
      this.vars[name] = val;
    },
    applyBindings() {},
    updateComputedVars() {},
    seek(t: number) {
      this.progress = t;
    },
    pause() {
      this.isPlaying = false;
    },
    play() {
      this.isPlaying = true;
    },
  };

  const gestures = new sandbox.ASTDirectGestureSubsystem(engine, stageSvg);
  const profileAstText = fs.readFileSync(path.join(playerDir, 'player-gestures.ast'), 'utf8');
  gestures._parsePlayerGesturesAST(profileAstText);
  gestures.playAudioTone = (hz: number, wave = 'sine', duration = 0.05, gain = 0.1) => {
    tones.push({ hz, wave, duration, gain });
  };
  gestures.createTouchRipple = () => {};
  gestures.init(stageSvg, null);

  return {
    sandbox,
    stageSvg,
    stageContainer,
    engine,
    gestures,
    tones,
    advanceTime: (ms: number) => {
      nowMs += ms;
    },
    focus: (el: any) => {
      sandbox.document.activeElement = el;
    },
  };
}

console.log('\n=============================================================');
console.log('🖐️  PhET-Inspired Zero-Dependency Gesture VM Verification');
console.log('=============================================================\n');

// 1. Multi-Touch Concurrent Drags & Single-Handle Ownership Isolation
console.log('1. Testing Per-Pointer Multi-Touch Concurrent Drags & Conflict Isolation:');
{
  const knobA = makeMockEl('knob-a', 'g', { transform: 'translate(100, 100)' }, { x: 0, y: 0, width: 24, height: 24 });
  const knobB = makeMockEl('knob-b', 'g', { transform: 'translate(100, 220)' }, { x: 0, y: 0, width: 24, height: 24 });
  const scene = {
    id: 'multitouch-lab',
    type: 'Sim',
    vars: {
      voltage: { val: 0, min: 0, max: 100, step: 1 },
      resistance: { val: 0, min: 0, max: 100, step: 1 },
    },
    gestures: [
      { type: 'draggable', target: '#knob-a', axis: 'x', minX: 100, maxX: 300, var: 'voltage' },
      { type: 'draggable', target: '#knob-b', axis: 'x', minX: 100, maxX: 300, var: 'resistance' },
    ],
  };

  const h = createGestureHarness(scene, [knobA, knobB]);
  h.gestures.handlePointerDown({ target: knobA, pointerId: 11, pointerType: 'touch', clientX: 100, clientY: 100, preventDefault() {} });
  h.gestures.handlePointerDown({ target: knobB, pointerId: 22, pointerType: 'touch', clientX: 100, clientY: 220, preventDefault() {} });
  assert(h.gestures.getActiveDragCount() === 2, `Two concurrent pointers hold 2 independent drags (count=${h.gestures.getActiveDragCount()})`);

  // Pointer 33 tries to grab #knob-a while pointer 11 owns it -> rejected!
  h.gestures.handlePointerDown({ target: knobA, pointerId: 33, pointerType: 'touch', clientX: 105, clientY: 100, preventDefault() {} });
  assert(h.gestures.getActiveDragCount() === 2, 'Third pointer cannot steal handle already held by pointer #11');

  // Move pointer 11 to +100px (voltage -> 50) and pointer 22 to +200px (resistance -> 100)
  h.gestures.handlePointerMove({ pointerId: 11, pointerType: 'touch', clientX: 200, clientY: 100, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 22, pointerType: 'touch', clientX: 300, clientY: 220, preventDefault() {} });
  assert(
    h.engine.vars.voltage === 50 && h.engine.vars.resistance === 100,
    `Concurrent touches updated vars independently (voltage=${h.engine.vars.voltage}, resistance=${h.engine.vars.resistance})`
  );

  // Release pointer 22 -> pointer 11 remains active and keeps dragging!
  h.gestures.handlePointerUp({ pointerId: 22, pointerType: 'touch' });
  assert(h.gestures.getActiveDragCount() === 1 && h.gestures.isDragging === true, 'Releasing pointer #22 leaves pointer #11 active');

  h.gestures.handlePointerMove({ pointerId: 11, pointerType: 'touch', clientX: 250, clientY: 100, preventDefault() {} });
  assert(h.engine.vars.voltage === 75, `Pointer #11 continued dragging cleanly after #22 lifted (voltage=${h.engine.vars.voltage})`);
  h.gestures.handlePointerUp({ pointerId: 11, pointerType: 'touch' });
  assert(h.gestures.getActiveDragCount() === 0 && h.gestures.isDragging === false, 'All drags cleared after final pointerup');
}

// 2. Touch-Dilated Hit Areas (:touch-pad) & Touch-Snagging (:touch-snag)
console.log('\n2. Testing Touch-Dilated Hit Areas (:touch-pad) & Touch-Snagging (:touch-snag):');
{
  const smallKnob = makeMockEl('small-knob', 'rect', { x: '100', y: '100', width: '16', height: '16' }, { x: 100, y: 100, width: 16, height: 16 });
  const strictKnob = makeMockEl('strict-knob', 'rect', { x: '300', y: '100', width: '16', height: '16' }, { x: 300, y: 100, width: 16, height: 16 });
  const snagKnob = makeMockEl('snag-knob', 'rect', { x: '200', y: '240', width: '20', height: '20' }, { x: 200, y: 240, width: 20, height: 20 });
  const scene = {
    id: 'touch-pad-lab',
    type: 'Sim',
    vars: {
      a: { val: 0, min: 0, max: 100, step: 1 },
      b: { val: 0, min: 0, max: 100, step: 1 },
      c: { val: 0, min: 0, max: 100, step: 1 },
    },
    gestures: [
      { type: 'draggable', target: '#small-knob', axis: 'x', minX: 100, maxX: 200, var: 'a' },
      { type: 'draggable', target: '#strict-knob', axis: 'x', minX: 300, maxX: 400, var: 'b', 'touch-pad': 0 },
      { type: 'draggable', target: '#snag-knob', axis: 'x', minX: 200, maxX: 300, var: 'c', 'touch-snag': true },
    ],
  };

  const h = createGestureHarness(scene, [smallKnob, strictKnob, snagKnob]);

  // Missed touch 10 units left of #small-knob (x=90, y=108) -> caught via default 14-unit touch-pad!
  h.gestures.handlePointerDown({ target: h.stageSvg, pointerId: 1, pointerType: 'touch', clientX: 90, clientY: 108, preventDefault() {} });
  assert(
    h.gestures.getActiveDragCount() === 1 && h.gestures.dragTarget === smallKnob,
    'Touch 10 SVG units outside small handle was caught by default 14-unit touch-pad dilation'
  );
  h.gestures.handlePointerUp({ pointerId: 1, pointerType: 'touch' });

  // Missed touch 8 units left of #strict-knob (:touch-pad 0) -> NOT caught!
  h.gestures.handlePointerDown({ target: h.stageSvg, pointerId: 2, pointerType: 'touch', clientX: 292, clientY: 108, preventDefault() {} });
  assert(
    h.gestures.getActiveDragCount() === 0,
    'Handle with :touch-pad 0 does not capture missed touch outside its exact bounds'
  );

  // Touch-snag: touch lands on empty space, then slides onto #snag-knob -> grabs & drags!
  h.gestures.handlePointerDown({ target: h.stageSvg, pointerId: 3, pointerType: 'touch', clientX: 150, clientY: 250, preventDefault() {} });
  assert(h.gestures.getActiveDragCount() === 0, 'Empty touch starts with 0 active drags');
  h.gestures.handlePointerMove({ pointerId: 3, pointerType: 'touch', clientX: 205, clientY: 250, preventDefault() {} });
  assert(
    h.gestures.getActiveDragCount() === 1 && h.gestures.dragTarget === snagKnob,
    'Sliding touch onto :touch-snag handle snags it into active drag seamlessly'
  );
  h.gestures.handlePointerMove({ pointerId: 3, pointerType: 'touch', clientX: 255, clientY: 250, preventDefault() {} });
  assert(h.engine.vars.c === 50, `Snagged handle dragged smoothly to c=${h.engine.vars.c}`);
  h.gestures.handlePointerUp({ pointerId: 3, pointerType: 'touch' });
}

// 3. Tap-vs-Drag Disambiguation (:drag-threshold)
console.log('\n3. Testing Tap-vs-Drag Disambiguation (:drag-threshold):');
{
  const dualEl = makeMockEl('dual-handle', 'g', { transform: 'translate(100, 100)' }, { x: 0, y: 0, width: 30, height: 30 });
  const scene = {
    id: 'tap-vs-drag-lab',
    type: 'Sim',
    vars: {
      taps: { val: 0, min: 0, max: 10, step: 1 },
      pos: { val: 0, min: 0, max: 100, step: 1 },
    },
    gestures: [
      { type: 'clickable', target: '#dual-handle', 'step-var': 'taps', delta: 1, hold: false },
      { type: 'draggable', target: '#dual-handle', axis: 'x', minX: 100, maxX: 300, var: 'pos', 'drag-threshold': 8 },
    ],
  };

  const h = createGestureHarness(scene, [dualEl]);

  // Tiny jitter (3px < 8px threshold) -> fires :clickable on release, does NOT drag
  h.gestures.handlePointerDown({ target: dualEl, pointerId: 1, pointerType: 'mouse', clientX: 100, clientY: 100, preventDefault() {} });
  assert(h.engine.vars.taps === 0 && h.gestures.getActiveDragCount() === 0, 'Dual click+drag handle defers decision on pointerdown');
  h.gestures.handlePointerMove({ pointerId: 1, pointerType: 'mouse', clientX: 103, clientY: 101, preventDefault() {} });
  assert(h.gestures.getActiveDragCount() === 0, 'Movement under :drag-threshold (3px < 8px) stays pending');
  h.gestures.handlePointerUp({ pointerId: 1, pointerType: 'mouse' });
  assert(h.engine.vars.taps === 1 && h.engine.vars.pos === 0, `Release under threshold fired :clickable (taps=${h.engine.vars.taps}, pos=${h.engine.vars.pos})`);

  // Movement > 8px -> promotes to drag without firing :clickable!
  h.gestures.handlePointerDown({ target: dualEl, pointerId: 2, pointerType: 'mouse', clientX: 100, clientY: 100, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 2, pointerType: 'mouse', clientX: 200, clientY: 100, preventDefault() {} });
  assert(h.gestures.getActiveDragCount() === 1 && h.engine.vars.pos === 50, `Movement past threshold promoted to drag immediately (pos=${h.engine.vars.pos})`);
  h.gestures.handlePointerUp({ pointerId: 2, pointerType: 'mouse' });
  assert(h.engine.vars.taps === 1, `Release after promoted drag did NOT fire :clickable (taps=${h.engine.vars.taps})`);
}

// 4. Parent-Space CTM Projection, Slider :track-target Click-to-Drag & bind-input Grab-Offset
console.log('\n4. Testing Parent-Space CTM, :track-target Click-to-Drag & bind-input Grab-Offset:');
{
  // 4a. Parent group scaled 2x & translated (+100, +50)
  const scaledGroup = makeMockEl('scaled-group', 'g', { transform: 'translate(100, 50) scale(2)' });
  scaledGroup.getScreenCTM = () => ({
    a: 2, b: 0, c: 0, d: 2, e: 100, f: 50,
    inverse: () => ({
      a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -25,
      _apply: (x: number, y: number) => ({ x: (x - 100) / 2, y: (y - 50) / 2 }),
    }),
  });
  const nestedThumb = makeMockEl('nested-thumb', 'g', { transform: 'translate(0, 0)' }, { x: 0, y: 0, width: 10, height: 10 });
  scaledGroup.appendChild(nestedThumb);

  // 4b. Track click-to-drag slider
  const sliderTrack = makeMockEl('slider-track', 'rect', { x: '100', y: '200', width: '200', height: '12' });
  const sliderThumb = makeMockEl('slider-thumb', 'g', { transform: 'translate(100, 206)' }, { x: -8, y: -8, width: 16, height: 16 });

  // 4c. bind-input thumb with grab-offset preservation
  const bindThumb = makeMockEl('bind-thumb', 'g', { transform: 'translate(150, 300)', 'data-bind-input': 'true' });

  const scene = {
    id: 'coord-track-lab',
    type: 'Sim',
    vars: {
      nestedVal: { val: 0, min: 0, max: 100, step: 1 },
      trackVal: { val: 0, min: 0, max: 100, step: 1 },
      bindVal: { val: 25, min: 0, max: 100, step: 1 },
    },
    gestures: [
      { type: 'draggable', target: '#nested-thumb', axis: 'x', minX: 0, maxX: 100, var: 'nestedVal' },
      { type: 'draggable', target: '#slider-thumb', axis: 'x', minX: 100, maxX: 300, var: 'trackVal', 'track-target': '#slider-track' },
    ],
    activeBindInputs: [
      { target: '#bind-thumb', node: bindThumb, axis: 'x', trackMin: 100, trackMax: 300, var: 'bindVal', min: 0, max: 100 },
    ],
  };

  const h = createGestureHarness(scene, [scaledGroup, sliderTrack, sliderThumb, bindThumb]);

  // Move nested thumb by 100 screen px inside 2x scaled parent -> 50 local SVG units -> nestedVal=50!
  h.gestures.handlePointerDown({ target: nestedThumb, pointerId: 1, pointerType: 'mouse', clientX: 100, clientY: 50, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 1, pointerType: 'mouse', clientX: 200, clientY: 50, preventDefault() {} });
  assert(
    h.engine.vars.nestedVal === 50 && nestedThumb.getAttribute('transform') === 'translate(50.0, 0.0)',
    `Parent-space CTM projected 100 screen px in 2x parent to 50 local units (nestedVal=${h.engine.vars.nestedVal}, tf=${nestedThumb.getAttribute('transform')})`
  );
  h.gestures.handlePointerUp({ pointerId: 1, pointerType: 'mouse' });

  // Click track at x=250 (75% of [100..300]) -> immediately jumps thumb to 75 and keeps dragging to 200 (50%)
  h.gestures.handlePointerDown({ target: sliderTrack, pointerId: 2, pointerType: 'mouse', clientX: 250, clientY: 206, preventDefault() {} });
  assert(
    h.engine.vars.trackVal === 75 && h.gestures.dragTarget === sliderThumb,
    `:track-target click immediately jumped slider thumb to 75% and began drag (trackVal=${h.engine.vars.trackVal})`
  );
  h.gestures.handlePointerMove({ pointerId: 2, pointerType: 'mouse', clientX: 200, clientY: 206, preventDefault() {} });
  assert(h.engine.vars.trackVal === 50, `Continuing drag after track click updated trackVal to 50 (got ${h.engine.vars.trackVal})`);
  h.gestures.handlePointerUp({ pointerId: 2, pointerType: 'mouse' });

  // Grab bind-input thumb off-center at x=162 when thumb sits at x=150 (25%) -> 0px move keeps 25%!
  h.gestures.handlePointerDown({ target: bindThumb, pointerId: 3, pointerType: 'mouse', clientX: 162, clientY: 300, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 3, pointerType: 'mouse', clientX: 162, clientY: 300, preventDefault() {} });
  assert(h.engine.vars.bindVal === 25, `bind-input grab-offset preserved 25% without jumping on off-center grab (got ${h.engine.vars.bindVal})`);
  h.gestures.handlePointerMove({ pointerId: 3, pointerType: 'mouse', clientX: 212, clientY: 300, preventDefault() {} });
  assert(h.engine.vars.bindVal === 50, `bind-input +50px move smoothly shifted 25% -> 50% (got ${h.engine.vars.bindVal})`);
  h.gestures.handlePointerUp({ pointerId: 3, pointerType: 'mouse' });
}

// 5. Cancellation & Rollback (Escape Key & pointercancel)
console.log('\n5. Testing Escape Key & pointercancel Rollback:');
{
  const rbKnob = makeMockEl('rb-knob', 'g', { transform: 'translate(140, 100)' }, { x: 0, y: 0, width: 20, height: 20 });
  const scene = {
    id: 'rollback-lab',
    type: 'Sim',
    vars: { level: { val: 20, min: 0, max: 100, step: 1 } },
    gestures: [
      { type: 'draggable', target: '#rb-knob', axis: 'x', minX: 100, maxX: 300, var: 'level', 'cancel-rollback': true },
    ],
  };

  const h = createGestureHarness(scene, [rbKnob]);

  // Escape rollback
  h.gestures.handlePointerDown({ target: rbKnob, pointerId: 1, pointerType: 'mouse', clientX: 140, clientY: 100, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 1, pointerType: 'mouse', clientX: 260, clientY: 100, preventDefault() {} });
  assert(h.engine.vars.level === 80, `Mid-drag level moved to 80 (got ${h.engine.vars.level})`);
  h.gestures.handleKeyDown({ key: 'Escape', code: 'Escape', target: h.stageSvg, preventDefault() {}, stopImmediatePropagation() {} });
  assert(
    h.engine.vars.level === 20 && rbKnob.getAttribute('transform') === 'translate(140, 100)' && h.gestures.getActiveDragCount() === 0,
    `Escape rolled back var (level=${h.engine.vars.level}) and transform (${rbKnob.getAttribute('transform')})`
  );

  // pointercancel rollback
  h.gestures.handlePointerDown({ target: rbKnob, pointerId: 2, pointerType: 'touch', clientX: 140, clientY: 100, preventDefault() {} });
  h.gestures.handlePointerMove({ pointerId: 2, pointerType: 'touch', clientX: 280, clientY: 100, preventDefault() {} });
  assert(h.engine.vars.level === 90, `Touch drag moved level to 90 (got ${h.engine.vars.level})`);
  h.gestures.handlePointerCancel({ pointerId: 2, pointerType: 'touch' });
  assert(
    h.engine.vars.level === 20 && rbKnob.getAttribute('transform') === 'translate(140, 100)' && h.gestures.getActiveDragCount() === 0,
    `pointercancel rolled back :cancel-rollback drag cleanly (level=${h.engine.vars.level})`
  );
}

// 6. WCAG Keyboard Dragging, GrabDragInteraction, Pitch Sonification & ARIA Live Region
console.log('\n6. Testing WCAG Keyboard Sliders, GrabDragInteraction, Pitch Sonification & ARIA Live:');
{
  const voltSlider = makeMockEl('volt-slider', 'g', { transform: 'translate(100, 100)' }, { x: 0, y: 0, width: 20, height: 20 });
  const dialKnob = makeMockEl('dial-knob', 'g', { transform: 'rotate(0 200 200)' });
  const cardEl = makeMockEl('card-1', 'g', { transform: 'translate(40, 40)' }, { x: 0, y: 0, width: 40, height: 30 });
  const zoneEl = makeMockEl('zone-a', 'rect', { x: '110', y: '40', width: '60', height: '50' }, { x: 110, y: 40, width: 60, height: 50 });

  const scene = {
    id: 'a11y-lab',
    type: 'Sim',
    vars: {
      voltage: { val: 50, min: 0, max: 100, step: 10 },
      angle: { val: 90, min: 0, max: 360, step: 15 },
      placedZone: { val: 0, min: 0, max: 5, step: 1 },
      hoverZone: { val: 0, min: 0, max: 5, step: 1 },
    },
    gestures: [
      {
        type: 'draggable',
        target: '#volt-slider',
        axis: 'x',
        minX: 100,
        maxX: 300,
        var: 'voltage',
        step: 10,
        'fine-step': 1,
        'coarse-step': 25,
        'tone-range': '220,880',
        label: 'Voltage',
        unit: 'V',
      },
      {
        type: 'rotatable',
        target: '#dial-knob',
        cx: 200,
        cy: 200,
        var: 'angle',
        step: 15,
        'fine-step': 1,
        'tone-range': '300,600',
        label: 'Dial Angle',
        unit: 'deg',
      },
      {
        type: 'drop-zone',
        target: '#card-1',
        zones: '#zone-a',
        'drop-var': 'placedZone',
        'hover-zone-var': 'hoverZone',
        'return-on-miss': true,
        label: 'Atom Card',
      },
    ],
  };

  const h = createGestureHarness(scene, [voltSlider, dialKnob, cardEl, zoneEl]);

  // Verify auto-applied WCAG ARIA attributes
  assert(
    voltSlider.getAttribute('tabindex') === '0' &&
      voltSlider.getAttribute('role') === 'slider' &&
      voltSlider.getAttribute('aria-valuemin') === '0' &&
      voltSlider.getAttribute('aria-valuemax') === '100' &&
      voltSlider.getAttribute('aria-valuenow') === '50' &&
      voltSlider.getAttribute('aria-label') === 'Voltage',
    '1D slider auto-registered full WCAG slider ARIA attributes'
  );
  assert(
    cardEl.getAttribute('tabindex') === '0' &&
      cardEl.getAttribute('aria-roledescription') === 'movable object' &&
      cardEl.getAttribute('aria-grabbed') === 'false',
    '2D drop-zone piece auto-registered GrabDragInteraction ARIA attributes'
  );

  // Keyboard slider stepping + exponential pitch sonification + boundary cue + live region
  h.focus(voltSlider);
  h.tones.length = 0;
  h.advanceTime(100);
  h.gestures.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight', target: voltSlider, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.voltage === 60 && voltSlider.getAttribute('aria-valuenow') === '60', `ArrowRight stepped voltage 50 -> 60`);
  const pitchAt60 = h.tones[h.tones.length - 1]?.hz || 0;

  h.advanceTime(100);
  h.gestures.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight', shiftKey: true, target: voltSlider, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.voltage === 61, `Shift+ArrowRight stepped by :fine-step (60 -> 61)`);

  h.advanceTime(100);
  h.gestures.handleKeyDown({ key: 'PageUp', code: 'PageUp', target: voltSlider, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.voltage === 86, `PageUp stepped by :coarse-step (61 -> 86)`);
  const pitchAt86 = h.tones[h.tones.length - 1]?.hz || 0;
  assert(pitchAt86 > pitchAt60 && pitchAt60 > 220 && pitchAt86 < 880, `Pitch-mapped sonification rose smoothly (${pitchAt60.toFixed(1)}Hz -> ${pitchAt86.toFixed(1)}Hz)`);

  h.advanceTime(120);
  h.tones.length = 0;
  h.gestures.handleKeyDown({ key: 'End', code: 'End', target: voltSlider, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.voltage === 100, 'End jumped slider to max (100)');
  assert(
    h.tones.some((t) => Math.abs(t.hz - 155) < 1),
    `Boundary stop tone (155Hz) played on reaching max endpoint (tones=${JSON.stringify(h.tones.map((t) => Math.round(t.hz)))})`
  );
  const liveNode = h.sandbox.document.getElementById('ast-gesture-aria-live');
  assert(
    Boolean(liveNode && liveNode.textContent === 'Voltage: 100 V'),
    `ARIA live region announced "${liveNode?.textContent}"`
  );

  h.advanceTime(120);
  h.gestures.handleKeyDown({ key: 'Home', code: 'Home', target: voltSlider, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.voltage === 0, 'Home jumped slider to min (0)');

  // Keyboard rotatable stepping
  h.focus(dialKnob);
  h.advanceTime(100);
  h.gestures.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight', target: dialKnob, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.angle === 105, `Rotatable ArrowRight stepped angle 90 -> 105 (got ${h.engine.vars.angle})`);
  h.advanceTime(100);
  h.gestures.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight', shiftKey: true, target: dialKnob, preventDefault() {}, stopImmediatePropagation() {} });
  assert(h.engine.vars.angle === 106, `Rotatable Shift+ArrowRight stepped by fine-step (105 -> 106)`);

  // Keyboard GrabDragInteraction: Space grab -> ArrowRight into #zone-a -> Space drop -> verify snap & score!
  h.focus(cardEl);
  h.gestures.handleKeyDown({ key: ' ', code: 'Space', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  assert(
    cardEl.getAttribute('aria-grabbed') === 'true' && cardEl.classList.contains('ast-keyboard-grabbed'),
    'Space grabbed movable object and set aria-grabbed="true" + .ast-keyboard-grabbed'
  );
  // Move right 5 steps * 16px = +80px (from x=40 -> x=120, centered inside #zone-a [110..170])
  for (let i = 0; i < 5; i++) {
    h.gestures.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  }
  assert(
    zoneEl.classList.contains('ast-drop-zone-active') && h.engine.vars.hoverZone === 1,
    'Keyboard arrow nudging highlighted hovered drop zone live (ast-drop-zone-active + hoverZone=1)'
  );
  h.gestures.handleKeyDown({ key: ' ', code: 'Space', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  assert(
    cardEl.getAttribute('aria-grabbed') === 'false' &&
      !cardEl.classList.contains('ast-keyboard-grabbed') &&
      h.engine.vars.placedZone === 1,
    `Second Space dropped piece into #zone-a and committed placedZone=${h.engine.vars.placedZone}`
  );

  // Re-grab, move away, then Escape -> rolls back cleanly!
  const tfBefore = cardEl.getAttribute('transform');
  h.gestures.handleKeyDown({ key: 'Enter', code: 'Enter', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  h.gestures.handleKeyDown({ key: 'ArrowDown', code: 'ArrowDown', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  h.gestures.handleKeyDown({ key: 'Escape', code: 'Escape', target: cardEl, preventDefault() {}, stopImmediatePropagation() {} });
  assert(
    cardEl.getAttribute('aria-grabbed') === 'false' && cardEl.getAttribute('transform') === tfBefore,
    `Escape cancelled keyboard grab and rolled back transform (${cardEl.getAttribute('transform')})`
  );
}

// 7. Static Media-Agnostic Invariant & Gzipped Size Check
console.log('\n7. Checking Media-Agnostic Invariant & Zero-Bloat Gzipped Budget:');
{
  const playerDir = path.resolve(process.cwd(), 'static/player');
  const gestureCore = fs.readFileSync(path.join(playerDir, 'site-gestures.js'), 'utf8');
  const gestureCompound = fs.readFileSync(path.join(playerDir, 'site-gestures-compound.js'), 'utf8');
  const gestureDrag = fs.readFileSync(path.join(playerDir, 'site-gestures-drag.js'), 'utf8');
  const gestureKeyboard = fs.readFileSync(path.join(playerDir, 'site-gestures-keyboard.js'), 'utf8');
  const gestureInput = fs.readFileSync(path.join(playerDir, 'site-gestures-input.js'), 'utf8');
  const forbidden = /avm1|avm2|\bswf\b/i;
  assert(
    !forbidden.test(gestureCore) && !forbidden.test(gestureCompound) && !forbidden.test(gestureDrag) && !forbidden.test(gestureKeyboard) && !forbidden.test(gestureInput),
    'site-gestures.js, compound, drag, keyboard & input modules remain 100% media-agnostic'
  );

  const files = [
    'site-gestures.js',
    'site-gestures-profile.js',
    'site-gestures-actions.js',
    'site-gestures-compound.js',
    'site-gestures-drag.js',
    'site-gestures-keyboard.js',
    'site-gestures-input.js',
    'player-gestures.ast',
  ];
  let totalGz = 0;
  const breakdown: string[] = [];
  for (const f of files) {
    const gz = zlib.gzipSync(fs.readFileSync(path.join(playerDir, f))).length;
    totalGz += gz;
    breakdown.push(`${f}=${(gz / 1024).toFixed(1)}KB`);
  }
  const kb = (totalGz / 1024).toFixed(1);
  assert(totalGz < 118 * 1024, `Total eager Gesture VM + profile stays lean at ${kb} KB gzipped (${breakdown.join(', ')})`);
}

console.log('\n=============================================================');
console.log(`Results: ${passed} passed, ${failed} failed.`);
console.log('=============================================================\n');

if (failed > 0) {
  process.exit(1);
}
