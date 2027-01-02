/**
 * tests/test-skill-inheritance.ts
 * End-to-End Verification Suite for Declarative AST Skill Inheritance & Composition:
 * - Single & multi-parent :extends resolution in player-gestures.ast
 * - Diamond deduplication & cyclic :extends safety
 * - Cartridge-local (:skills ...) extending global built-in skills
 * - Parameter override precedence (parent < child < :use-skill < explicit :var)
 * - Live .ast -> .astb -> ASTVectorPlayerEngine + ASTDirectGestureSubsystem execution
 * - Zero-GC / zero post-mount DOM allocations over 120 ticks
 * - Fail-closed negative-case coverage (hostile AST, BYO-SVG sanitization, NanoToolBus gates)
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { compileAstTextToBytecode, decompileBytecodeToScene, isAstBytecode } from '../src/utils/astBytecode';
import {
  SKILL_TEMPLATE_CATALOG,
  compileStarterTemplate,
  getSkillTemplateManifestSummary,
} from '../src/surfaces/player/services/skillTemplateRegistry';
import {
  MAX_BYO_SVG_BYTES,
  compileInteractiveMapCartridge,
  parseInteractiveMapCsv,
  inspectByoSvgRegions,
  buildRegionsFromByoSvg,
  mergeCsvIntoSvgRegions,
  sanitizeAndFrameCustomSvg,
} from '../src/surfaces/player/services/interactiveMapCompiler';
import {
  compileHotspotDiagramCartridge,
  compileDragMatchCartridge,
} from '../src/surfaces/player/services/skillCartridgeCompilers';
import { invokeNanoTool } from '../src/engine/nanoToolBus';

process.on('unhandledRejection', (err) => {
  console.error('\n❌ FATAL: Unhandled promise rejection in test-skill-inheritance.ts:', err);
  process.exit(1);
});

let passed = 0;
let failed = 0;
let skipped = 0;
const conditionalSummary: Array<{ label: string; status: 'ran' | 'skipped' }> = [];

function assert(cond: boolean, msg: string): void {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

function runConditional(label: string, cond: boolean, fn: () => void): void {
  if (cond) {
    conditionalSummary.push({ label, status: 'ran' });
    fn();
  } else {
    skipped++;
    conditionalSummary.push({ label, status: 'skipped' });
    console.warn(`  ⚠️ SKIP (conditional guard false): ${label}`);
  }
}

/**
 * Lightweight headless player harness backed by Node `vm` + minimal mock SVG DOM.
 *
 * Documented browser-seam divergences (smoke-test in a real browser for full fidelity):
 *  1. Node extraction uses a flat `id="..."` regex pass; parent-child nesting is flat under
 *     `container` unless `linkParent(parentId, childId)` is called, and elements without `id`
 *     are not instantiated.
 *  2. `pointer-events="none"` is guarded on `pointerDown`/`hover`/`click` by walking `parentNode`,
 *     but real CSS cascade, `clip-path` occlusion, and `fill="none"` hit-testing require a browser.
 *  3. Geometry & CTM: `getBoundingClientRect()` returns a constant 40x40 stub and `getScreenCTM()`
 *     is unset unless explicitly stubbed per test; SVG `transform` / `style.transform` strings are
 *     not matrix-composed into screen coordinates.
 *  4. Focus lifecycle: `focusNode()` assigns `document.activeElement` directly without Tab-order
 *     traversal, focus/blur bubbling, or `:focus-visible` styling.
 */
function createHeadlessPlayer(
  astSource: string,
  svgMarkup: string,
  opts: { skipDiskProfile?: boolean; loadHud?: boolean; loadArcade?: boolean } = {}
) {
  const playerDir = path.resolve(process.cwd(), 'static/player');
  const mockNodes = new Map<string, any>();

  const idRe = /<([a-zA-Z0-9_-]+)((?:\s+[^>]*?)?\s+)id="([^"]+)"([^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = idRe.exec(svgMarkup)) !== null) {
    const tag = m[1];
    const attrChunk = `${m[2]} id="${m[3]}" ${m[4]}`;
    const id = m[3];
    const attrs = new Map<string, string>();
    const aRe = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
    let am: RegExpExecArray | null;
    while ((am = aRe.exec(attrChunk)) !== null) {
      attrs.set(am[1], am[2]);
    }
    const node: any = {
      tagName: tag.toUpperCase(),
      id,
      attrs,
      style: {},
      textContent: '',
      parentNode: null,
      children: [] as any[],
      setAttribute(k: string, v: any) { attrs.set(k, String(v)); },
      getAttribute(k: string) { return attrs.has(k) ? attrs.get(k)! : null; },
      removeAttribute(k: string) { attrs.delete(k); },
      hasAttribute(k: string) { return attrs.has(k); },
      matches(sel: string) {
        if (!sel) return false;
        const clsList = String(attrs.get('class') || '').split(/\s+/).filter(Boolean);
        return sel.split(',').some((rawPart) => {
          const part = rawPart.trim();
          if (!part) return false;
          if (part === `#${id}`) return true;
          if (part.startsWith('.')) {
            const reqClasses = part.split('.').filter(Boolean);
            return reqClasses.length > 0 && reqClasses.every((c) => clsList.includes(c));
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
        if (sel === '*') return [...this.children];
        return this.children.filter((c: any) => typeof c.matches === 'function' && c.matches(sel));
      },
      appendChild(c: any) {
        if (c && typeof c === 'object') {
          c.parentNode = this;
          this.children.push(c);
        }
        return c;
      },
      removeChild(c: any) {
        const idx = this.children.indexOf(c);
        if (idx >= 0) this.children.splice(idx, 1);
        return c;
      },
      replaceChildren(...kids: any[]) {
        this.children.length = 0;
        for (const k of kids) this.appendChild(k);
      },
      get firstChild() { return this.children[0] || null; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 40, height: 40 }; },
    };
    mockNodes.set(id, node);
  }

  let mounted = false;
  let postMountDomAllocs = 0;
  const makeStubEl = (tag: string) => {
    if (mounted) postMountDomAllocs++;
    const el: any = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: '',
      style: {},
      parentNode: null,
      children: [] as any[],
      attrs: new Map<string, string>(),
      setAttribute(k: string, v: any) {
        const sv = String(v);
        this.attrs.set(k, sv);
        if (k === 'id') this.id = sv;
      },
      getAttribute(k: string) { return this.attrs.get(k) ?? null; },
      removeAttribute(k: string) { this.attrs.delete(k); },
      hasAttribute(k: string) { return this.attrs.has(k); },
      matches(sel: string) {
        if (!sel) return false;
        const clsList = String(this.attrs.get('class') || '').split(/\s+/).filter(Boolean);
        return sel.split(',').some((rawPart) => {
          const part = rawPart.trim();
          if (!part) return false;
          if (this.id && part === `#${this.id}`) return true;
          if (part.startsWith('.')) {
            const reqClasses = part.split('.').filter(Boolean);
            return reqClasses.length > 0 && reqClasses.every((c) => clsList.includes(c));
          }
          if (part.includes('[')) {
            const attrRe = /\[([^\]=]+)(?:="([^"]*)")?\]/g;
            let m: RegExpExecArray | null;
            let count = 0;
            while ((m = attrRe.exec(part)) !== null) {
              count++;
              const k = m[1].trim();
              if (!this.attrs.has(k)) return false;
              if (m[2] !== undefined && this.attrs.get(k) !== m[2]) return false;
            }
            return count > 0;
          }
          return false;
        });
      },
      closest(sel: string) {
        let cur: any = this;
        while (cur) {
          if (typeof cur.matches === 'function' && cur.matches(sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      appendChild(c: any) {
        if (c && typeof c === 'object') {
          c.parentNode = this;
          this.children.push(c);
        }
        return c;
      },
      removeChild(c: any) {
        const idx = this.children.indexOf(c);
        if (idx >= 0) this.children.splice(idx, 1);
        return c;
      },
      get firstChild() { return this.children[0] || null; },
      remove() {},
      pause() {},
      play() { return Promise.resolve(); },
      load() {},
      addEventListener() {},
      removeEventListener() {},
    };
    return el;
  };

  const container: any = {
    style: {},
    querySelector(sel: string) {
      if (!sel) return null;
      if (sel.startsWith('#') && !sel.includes(',') && !sel.includes('.')) {
        return mockNodes.get(sel.slice(1)) || null;
      }
      for (const n of mockNodes.values()) {
        if (n.matches(sel)) return n;
      }
      return null;
    },
    querySelectorAll(sel: string) {
      if (!sel) return [];
      const out: any[] = [];
      for (const part of sel.split(',')) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('#') && !trimmed.includes('.')) {
          const el = mockNodes.get(trimmed.slice(1));
          if (el && !out.includes(el)) out.push(el);
        } else {
          for (const n of mockNodes.values()) {
            if (n.matches(trimmed) && !out.includes(n)) out.push(n);
          }
        }
      }
      return out;
    },
    addEventListener() {},
    removeEventListener() {},
    appendChild(c: any) { return c; },
    insertBefore(c: any) { return c; },
    removeChild(c: any) { return c; },
    contains(other: any) {
      let cur = other;
      while (cur) {
        if (cur === container) return true;
        cur = cur.parentNode;
      }
      for (const n of mockNodes.values()) {
        if (n === other) return true;
      }
      return false;
    },
  };
  for (const n of mockNodes.values()) {
    n.parentNode = container;
  }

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
    Float32Array,
    Float64Array,
    Uint8Array,
    Int32Array,
    Uint16Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    TextEncoder,
    performance,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    document: {
      activeElement: null,
      getElementById(id: string) { return mockNodes.get(id) || null; },
      querySelector(sel: string) { return container.querySelector(sel); },
      querySelectorAll(sel: string) { return container.querySelectorAll(sel); },
      createElement(tag: string) { return makeStubEl(tag); },
      createElementNS(_ns: string, tag: string) { return makeStubEl(tag); },
      addEventListener() {},
      removeEventListener() {},
    },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.removeEventListener = () => {};

  const ctx = vm.createContext(sandbox);
  const loadScript = (name: string) => {
    const code = fs.readFileSync(path.join(playerDir, name), 'utf8');
    vm.runInContext(code, ctx, { filename: name });
  };

  loadScript('ast-expr.js');
  loadScript('ast-parser-gestures.js');
  loadScript('ast-parser-ext.js');
  loadScript('ast-parser.js');
  loadScript('ast-bytecode-decoder.js');
  loadScript('ast-binding-runtime.js');
  loadScript('ast-scene-mount.js');
  if (opts.loadHud) loadScript('ast-hud-controls.js');
  loadScript('ast-engine.js');
  loadScript('site-gestures-profile.js');
  loadScript('site-gestures-actions.js');
  loadScript('site-gestures-map.js');
  loadScript('site-gestures-compound.js');
  loadScript('site-gestures-drag.js');
  loadScript('site-gestures-keyboard.js');
  loadScript('site-gestures-input.js');
  loadScript('site-gestures.js');
  if (opts.loadArcade) {
    loadScript('ast-chips.js');
    loadScript('ast-arcade-runtime.js');
    loadScript('ast-arcade-crossword.js');
    loadScript('ast-arcade-match.js');
    loadScript('ast-arcade-circuit-topology.js');
    loadScript('ast-arcade-circuit-solver.js');
    loadScript('ast-arcade-circuit.js');
    loadScript('ast-arcade-brick.js');
  }

  // Parse player-gestures.ast from disk unless testing synchronous DEFAULT_SKILLS_AST boot
  const profileAstText = fs.readFileSync(path.join(playerDir, 'player-gestures.ast'), 'utf8');

  // Compile .ast -> .astb -> decode back from binary .astb
  // Companion-pair cartridges with >60KB SVGs load .astb bytecode + companion .svg separately.
  const astbBytes = svgMarkup.length < 60000
    ? compileAstTextToBytecode(astSource, { svgMarkup })
    : compileAstTextToBytecode(astSource);
  const decodedScene = sandbox.decompileBytecode(astbBytes);

  const engine = new sandbox.ASTVectorPlayerEngine({ container });
  const gestures = new sandbox.ASTDirectGestureSubsystem(engine, container);
  if (!opts.skipDiskProfile) {
    gestures._parsePlayerGesturesAST(profileAstText);
  }
  gestures.stageSvg = container;
  engine.gestures = gestures;

  const runtimeScene = { ...decodedScene, svgMarkup: undefined, svgText: undefined };
  engine.scene = runtimeScene;
  engine.activePresetId = runtimeScene.id;
  engine.isContinuousSim = true;
  engine.isPlaying = true;
  engine.mountSceneAsset(runtimeScene, container);
  engine._mountedSceneId = runtimeScene.id;
  engine._mountedContainer = container;
  gestures._syncCartridgeControls();
  gestures.enhanceSceneInteractivity();
  engine.applyBindings(0, 1 / 60, false);
  mounted = true;

  const linkParent = (parentId: string, childId: string) => {
    const p = mockNodes.get(parentId);
    const c = mockNodes.get(childId);
    if (p && c) {
      c.parentNode = p;
      if (!p.children.includes(c)) p.children.push(c);
    }
  };
  const tick = (frames = 1, dtSec = 1 / 60) => {
    for (let i = 0; i < frames; i++) {
      if (engine.arcade && typeof engine.arcade.hasActive === 'function' && engine.arcade.hasActive()) {
        engine.arcade.step(dtSec);
      }
      engine.applyBindings(0, dtSec, true);
    }
  };
  const keyDown = (code: string, key = code, repeat = false) => {
    gestures.handleKeyDown({
      code,
      key,
      repeat,
      target: sandbox.document.activeElement || container,
      preventDefault() {},
      stopImmediatePropagation() {},
    });
  };
  const keyUp = (code: string, key = code) => {
    gestures.handleKeyUp({
      code,
      key,
      target: sandbox.document.activeElement || container,
      preventDefault() {},
      stopImmediatePropagation() {},
    });
  };
  const isPointerBlocked = (el: any): boolean => {
    let cur = el;
    let guard = 0;
    while (cur && guard++ < 32) {
      const peAttr = typeof cur.getAttribute === 'function' ? String(cur.getAttribute('pointer-events') || '').trim().toLowerCase() : '';
      const peStyle = cur.style && typeof cur.style.pointerEvents === 'string' ? cur.style.pointerEvents.trim().toLowerCase() : '';
      if (peAttr === 'none' || peStyle === 'none') return true;
      if (cur === container) break;
      cur = cur.parentNode;
    }
    return false;
  };
  const click = (domId: string) => {
    const el = mockNodes.get(domId);
    if (el && isPointerBlocked(el)) return 0;
    const list = gestures._getNormalizedSceneGestures(engine.scene);
    const matches = list.filter((g: any) => g.type === 'clickable' && g.target === `#${domId}`);
    for (const g of matches) {
      gestures._applyGesturePress(g, el || null, engine.scene);
    }
    engine.applyBindings(0, 0, false);
    return matches.length;
  };
  const hover = (domId: string | null) => {
    const el = domId ? mockNodes.get(domId) : { closest: () => null };
    const effectiveTarget = el && isPointerBlocked(el) ? { closest: () => null } : (el || { closest: () => null });
    gestures.handlePointerMove({
      target: effectiveTarget,
      clientX: 100,
      clientY: 100,
      buttons: 0,
      preventDefault() {},
    });
  };
  const pointerDown = (domId: string) => {
    const el = mockNodes.get(domId);
    const effectiveTarget = el && isPointerBlocked(el) ? { closest: () => null } : (el || { closest: () => null });
    gestures.handlePointerDown({
      target: effectiveTarget,
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 100,
      clientY: 100,
      preventDefault() {},
    });
  };
  const pointerUp = () => {
    gestures.handlePointerUp({
      pointerId: 1,
      pointerType: 'mouse',
      preventDefault() {},
    });
  };
  const pointerCancel = () => {
    gestures.handlePointerCancel({
      pointerId: 1,
      pointerType: 'touch',
      preventDefault() {},
    });
  };
  const pointerLeave = () => {
    gestures.handlePointerLeave({ pointerId: 1 });
  };
  const focusNode = (domId: string | null) => {
    sandbox.document.activeElement = domId ? (mockNodes.get(domId) || null) : null;
  };

  return {
    sandbox,
    astbBytes,
    decodedScene,
    engine,
    gestures,
    mockNodes,
    getPostMountDomAllocs: () => postMountDomAllocs,
    linkParent,
    tick,
    keyDown,
    keyUp,
    click,
    hover,
    pointerDown,
    pointerUp,
    pointerCancel,
    pointerLeave,
    focusNode,
  };
}

console.log('\n=============================================================');
console.log('🧬 AST Skill Inheritance & Composition Verification Suite');
console.log('=============================================================\n');

// 1. Multi-inheritance Arcade Shooter in ONE (:use-skill "arcade-shooter" ...) line!
console.log('1. Testing Multi-Inheritance Skill ("arcade-shooter") via .astb:');
{
  const shooterAst = `(:scene
    :id "nano-shooter"
    :type "Sim"
    :title "One-Line Skill Shooter"
    :duration 10
    (:use-skill "arcade-shooter" :actor "ship" :start-x 200 :start-y 220 :speed 10 :proj-speed 25)
    (:vars
      (:var :name "enemy_x" :val 250 :min 0 :max 640)
      (:var :name "enemy_y" :val 120 :min 0 :max 480))
  )`;
  const shooterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="ship"></g>
    <g id="bullet" display="none"></g>
    <g id="enemy"></g>
  </svg>`;

  const rt = createHeadlessPlayer(shooterAst, shooterSvg);
  assert(isAstBytecode(rt.astbBytes), 'arcade-shooter compiled to valid .astb binary');

  const caps = rt.gestures.getCapabilities();
  const shooterNode = caps.astSkillGraph.find((s: any) => s.id === 'arcade-shooter');
  assert(
    Boolean(shooterNode && JSON.stringify(shooterNode.chain) === JSON.stringify(['stage-timeline', 'actor-2d', 'arrow-mover', 'projectile-shooter', 'arcade-shooter'])),
    `arcade-shooter resolved inheritance chain: ${JSON.stringify(shooterNode?.chain)}`
  );
  assert(rt.gestures.activeControls['arrow-step'] === false, 'Inherited :arrow-step :off control applied from arrow-mover');
  assert(rt.engine.vars.ship_x === 200 && rt.engine.vars.ship_y === 220, 'Inherited actor-2d startX/startY overridden by :use-skill params');

  // Move right 5 ticks (speed 10 -> 200 + 50 = 250, aligned with enemy_x=250)
  rt.keyDown('ArrowRight', 'ArrowRight');
  rt.tick(5);
  rt.keyUp('ArrowRight', 'ArrowRight');
  assert(rt.engine.vars.ship_x === 250, `ArrowRight hold moved ship_x to 250 (got ${rt.engine.vars.ship_x})`);
  const shipXf = rt.mockNodes.get('ship')?.getAttribute('transform') || '';
  assert(shipXf.includes('translate(250, 220)'), `Inherited actor-2d binding updated #ship transform (${shipXf})`);

  // Fire Spacebar -> bullet activates at (250, 220) and hits enemy at (250, 120) -> score += 10
  rt.keyDown('Space', ' ');
  rt.tick(1);
  rt.keyUp('Space', ' ');
  assert(rt.engine.vars.bullet_visible === 1, 'Inherited projectile-shooter Spacebar spawned bullet');
  rt.tick(5);
  assert(rt.engine.vars.score === 10, `Inherited projectile-shooter hitTest incremented score to 10 (got ${rt.engine.vars.score})`);
  assert(rt.engine.vars.bullet_visible === 0, 'Bullet hid after hitTest collision');
  assert(rt.engine.vars.swf_tick >= 6, `Inherited stage-timeline ticked swf_tick=${rt.engine.vars.swf_tick}`);

  rt.tick(120);
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations across 120 ticks');
}

// 2. Multi-inheritance Arena Fighter ("arena-fighter") + click & key combat
console.log('\n2. Testing Multi-Inheritance Skill ("arena-fighter") via .astb:');
{
  const fighterAst = `(:scene
    :id "nano-fighter"
    :type "Sim"
    :title "One-Line Arena Fighter"
    :duration 10
    (:use-skill "arena-fighter" :frames 3 :attack-btn "#btn-punch" :damage 40)
  )`;
  const fighterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="fighter1"></g>
    <g id="btn-punch" role="button"></g>
  </svg>`;

  const rt = createHeadlessPlayer(fighterAst, fighterSvg);
  rt.keyDown('KeyD', 'd');
  rt.tick(3);
  rt.keyUp('KeyD', 'd');
  assert(rt.engine.vars.fighter1_x === 210, `Inherited wasd-mover KeyD moved fighter1_x 180 -> 210 (got ${rt.engine.vars.fighter1_x})`);

  assert(rt.engine.vars.p2_hp === 100, 'Inherited health-combat initialized p2_hp=100');
  rt.click('btn-punch');
  assert(rt.engine.vars.p2_hp === 60, `Inherited health-combat click reduced p2_hp to 60 (got ${rt.engine.vars.p2_hp})`);
  rt.keyDown('KeyJ', 'j'); rt.keyUp('KeyJ', 'j');
  rt.keyDown('KeyJ', 'j'); rt.keyUp('KeyJ', 'j');
  assert(rt.engine.vars.p2_hp === -20, `Inherited health-combat KeyJ reduced p2_hp to -20 (got ${rt.engine.vars.p2_hp})`);
  rt.tick(2);
  assert(rt.engine.vars.ko === 1, 'Inherited health-combat rule triggered ko=1');
  assert(rt.engine.vars.swf_frame === 3 && rt.engine.vars.swf_playing === 0, 'KO jumped to frame 3 and paused timeline');
  rt.tick(120);
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations across 120 ticks');
}

// 3. Cartridge-Local (:skills ...) Extending Global Built-In Skills + Explicit :var Precedence
console.log('\n3. Testing Cartridge-Local Skill Extending Global Skill + Override Precedence:');
{
  const customAst = `(:scene
    :id "local-skill-hero"
    :type "Sim"
    :title "Cartridge-Local Inherited Hero"
    :duration 10
    (:skills
      (:skill :id "dash-hero"
        :extends "wasd-mover"
        :speed 12
        :dash-step 45
        (:vars
          (:var :name "stamina" :val 100 :min 0 :max 100))
        (:gestures
          (:on-key :code "ShiftLeft" (:seq (:step-var "{{actor}}_x" :delta "{{dashStep}}") (:set-var "stamina" :val-expr "(- stamina 20)"))))))
    (:use-skill "dash-hero" :actor "hero" :start-x 100 :start-y 150)
    (:vars
      (:var :name "stamina" :val 60 :min 0 :max 100))
  )`;
  const customSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><g id="hero"></g></svg>`;

  const rt = createHeadlessPlayer(customAst, customSvg);
  assert(rt.engine.vars.stamina === 60, `Cartridge-explicit :var stamina=60 won over skill default 100 (got ${rt.engine.vars.stamina})`);
  rt.keyDown('KeyD', 'd');
  rt.tick(2);
  rt.keyUp('KeyD', 'd');
  assert(rt.engine.vars.hero_x === 124, `Child speed=12 overrode wasd-mover default 6 (100 + 24 = ${rt.engine.vars.hero_x})`);

  rt.keyDown('ShiftLeft', 'Shift');
  rt.keyUp('ShiftLeft', 'Shift');
  assert(rt.engine.vars.hero_x === 169, `Local dash-hero :seq :step-var dashed hero_x 124 -> 169 (got ${rt.engine.vars.hero_x})`);
  assert(rt.engine.vars.stamina === 40, `Local dash-hero :seq :val-expr reduced stamina 60 -> 40 (got ${rt.engine.vars.stamina})`);
}

// 4. Diamond Deduplication & Cyclic :extends Safety
console.log('\n4. Testing Diamond Deduplication & Cyclic :extends Safety:');
{
  const diamondAst = `(:scene
    :id "diamond-cycle-test"
    :type "Sim"
    :duration 5
    (:skills
      (:skill :id "base-a"
        :val-a 1
        (:vars (:var :name "counter" :val 0 :min 0 :max 100))
        (:rules (:rule :var "counter" :expr "(+ counter 1)"))
        (:bindings (:target "#box" :attr "opacity" :expr "1")))
      (:skill :id "mid-b" :extends "base-a" :val-b 2)
      (:skill :id "mid-c" :extends "base-a" :val-c 3)
      (:skill :id "leaf-d" :extends ("mid-b" "mid-c"))
      (:skill :id "cycle-x" :extends "cycle-y")
      (:skill :id "cycle-y" :extends "cycle-x"))
    (:use-skill "leaf-d")
    (:use-skill "cycle-x")
  )`;
  const diamondSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><g id="box"></g></svg>`;

  const rt = createHeadlessPlayer(diamondAst, diamondSvg);
  const caps = rt.gestures.getCapabilities();
  const graphD = caps.astSkillGraph.find((s: any) => s.id === 'leaf-d');
  assert(
    JSON.stringify(graphD?.chain) === JSON.stringify(['base-a', 'mid-b', 'mid-c', 'leaf-d']),
    `Diamond chain deduplicated cleanly via getCapabilities(): ${JSON.stringify(graphD?.chain)}`
  );
  const boxBindings = (rt.engine.scene.bindings || []).filter((b: any) => b.target === '#box');
  const counterRules = (rt.engine.scene.bindings || []).filter((b: any) => b.type === 'var-update' && b.varName === 'counter');
  assert(counterRules.length === 1, `Diamond ancestor rule merged exactly once (count=${counterRules.length})`);
  assert(boxBindings.length === 1, `Diamond ancestor binding merged exactly once (count=${boxBindings.length})`);

  rt.tick(5);
  assert(rt.engine.vars.counter === 5, `Diamond rule executed once per tick (5 ticks -> counter=${rt.engine.vars.counter})`);

  const graphCycle = caps.astSkillGraph.find((s: any) => s.id === 'cycle-x');
  assert(Boolean(graphCycle && graphCycle.chain.includes('cycle-x') && graphCycle.chain.includes('cycle-y')),
    `Cyclic :extends terminated safely without infinite recursion: ${JSON.stringify(graphCycle?.chain)}`);
}

// 5. Native :on-enter Rising-Edge Rules & mode-screens Skill
console.log('\n5. Testing Native :on-enter Rising-Edge Rules & "mode-screens" Skill via .astb:');
{
  const modeAst = `(:scene
    :id "mode-screens-demo"
    :type "Sim"
    :title "Multi-Screen Mode Machine"
    :duration 10
    (:use-skill "mode-screens" :initial-mode 1 :max-mode 3)
    (:vars
      (:var :name "wave_count" :val 0 :min 0 :max 99)
      (:var :name "score" :val 50 :min 0 :max 999))
    (:rules
      (:on-enter :var "mode" :val 2
        (:rule :var "wave_count" :expr "(+ wave_count 1)")
        (:rule :var "score" :expr "0")))
    (:gestures
      (:on-click :target "#btn-play" :set-var "mode" :val 2)
      (:on-click :target "#btn-menu" :set-var "mode" :val 1))
  )`;
  const modeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="screen-1"><g id="btn-play"></g></g>
    <g id="screen-2" display="none"><g id="btn-menu"></g></g>
    <g id="screen-3" display="none"></g>
    <g id="screen-4" display="none"></g>
  </svg>`;

  const rt = createHeadlessPlayer(modeAst, modeSvg);
  assert(rt.mockNodes.get('screen-1')?.getAttribute('display') === 'inline', 'mode-screens shows #screen-1 on initial mode=1');
  assert(rt.mockNodes.get('screen-2')?.getAttribute('display') === 'none', 'mode-screens hides #screen-2 on initial mode=1');

  // Click Play -> enters mode 2 -> :on-enter fires ONCE (wave_count=1, score=0)
  rt.click('btn-play');
  rt.tick(1);
  assert(rt.engine.vars.mode === 2 && rt.mockNodes.get('screen-2')?.getAttribute('display') === 'inline', 'Play click transitioned to mode 2 (#screen-2 inline)');
  assert(rt.engine.vars.wave_count === 1 && rt.engine.vars.score === 0, `Native :on-enter fired once on entering mode 2 (wave_count=${rt.engine.vars.wave_count}, score=${rt.engine.vars.score})`);

  // Mutate score and run 20 ticks on mode 2 -> :on-enter must NOT re-fire!
  rt.engine.vars.score = 75;
  rt.tick(20);
  assert(rt.engine.vars.wave_count === 1 && rt.engine.vars.score === 75, `Native :on-enter did not re-fire across 20 steady ticks (wave=${rt.engine.vars.wave_count}, score=${rt.engine.vars.score})`);

  // Leave mode 2 -> mode 1 -> re-enter mode 2 -> :on-enter must re-arm and fire again!
  rt.click('btn-menu');
  rt.tick(1);
  rt.click('btn-play');
  rt.tick(1);
  assert(rt.engine.vars.wave_count === 2 && rt.engine.vars.score === 0, `Native :on-enter re-armed on exit/re-entry (wave=${rt.engine.vars.wave_count}, score=${rt.engine.vars.score})`);
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations for mode-screens + :on-enter');
}

// 6. Refresh-Rate Parity (sim_scale & stage-timeline :fps 12) Across 60 Hz & 120 Hz
console.log('\n6. Testing Refresh-Rate Independence (60 Hz vs 120 Hz) for arrow-mover & stage-timeline:');
{
  const paceAst = `(:scene
    :id "refresh-rate-parity"
    :type "Sim"
    :duration 10
    (:use-skill "stage-timeline" :frames 4 :fps 12)
    (:use-skill "arrow-mover" :actor "hero" :start-x 100 :start-y 200 :speed 6)
  )`;
  const paceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><g id="hero"></g></svg>`;

  const runHalfSecond = (hz: number) => {
    const rt = createHeadlessPlayer(paceAst, paceSvg);
    let frameSteps = 0;
    let prevFrame = rt.engine.vars.swf_frame;
    rt.keyDown('ArrowRight', 'ArrowRight');
    const ticks = Math.round(hz * 0.5);
    for (let i = 0; i < ticks; i++) {
      rt.tick(1, 1 / hz);
      if (rt.engine.vars.swf_frame !== prevFrame) {
        frameSteps++;
        prevFrame = rt.engine.vars.swf_frame;
      }
    }
    rt.keyUp('ArrowRight', 'ArrowRight');
    return { x: Number(rt.engine.vars.hero_x.toFixed(3)), frameSteps, allocs: rt.getPostMountDomAllocs() };
  };

  const r60 = runHalfSecond(60);
  const r120 = runHalfSecond(120);
  assert(r60.x === 280 && r120.x === 280, `arrow-mover sim_scale moved hero identically in 0.5s: 60Hz=${r60.x}, 120Hz=${r120.x}`);
  assert(r60.frameSteps === 6 && r120.frameSteps === 6, `stage-timeline :fps 12 stepped identically in 0.5s: 60Hz=${r60.frameSteps}, 120Hz=${r120.frameSteps}`);
  assert(r60.allocs === 0 && r120.allocs === 0, 'Zero post-mount DOM allocations on both 60Hz and 120Hz runs');
}

// 7. Zero-GC 4-Slot entity-pool Skill (Multi-Projectile Spawning)
console.log('\n7. Testing Zero-GC 4-Slot "entity-pool" Skill via .astb:');
{
  const poolAst = `(:scene
    :id "pooled-shooter"
    :type "Sim"
    :duration 10
    (:use-skill "arrow-mover" :actor "ship" :start-x 240 :start-y 360 :speed 8)
    (:use-skill "entity-pool" :actor "ship" :pool "shot" :enemy "enemy" :speed 10 :cooldown 0.1)
    (:vars
      (:var :name "enemy_x" :val 240 :min 0 :max 640)
      (:var :name "enemy_y" :val 160 :min 0 :max 480))
  )`;
  const poolSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="ship"></g>
    <g id="enemy"></g>
    <g id="shot_0" display="none"></g>
    <g id="shot_1" display="none"></g>
    <g id="shot_2" display="none"></g>
    <g id="shot_3" display="none"></g>
  </svg>`;

  const rt = createHeadlessPlayer(poolAst, poolSvg);
  rt.keyDown('Space', ' ');
  // Hold Space for 20 ticks (~0.33s at 60Hz with 0.1s cooldown -> should spawn multiple concurrent slots!)
  rt.tick(18, 1 / 60);
  rt.keyUp('Space', ' ');
  const activeCount = [0, 1, 2, 3].filter((i) => rt.engine.vars[`shot_${i}_visible`] === 1).length;
  assert(activeCount >= 2, `entity-pool spawned multiple concurrent shots simultaneously (active=${activeCount}, idx=${rt.engine.vars.shot_idx})`);
  // Advance until shots reach enemy at y=160 -> score increments multiple times!
  rt.tick(30, 1 / 60);
  assert(rt.engine.vars.score >= 20, `entity-pool scored multiple AABB collisions against enemy (score=${rt.engine.vars.score})`);
  rt.tick(120, 1 / 60);
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations across 168 pooled simulation ticks');
}

// 8. Native :hoverable & hover-button Skill (Up / Over / Down Visual States)
console.log('\n8. Testing Native ":hoverable" & "hover-button" Skill (Up / Over / Down) via .astb:');
{
  const hoverAst = `(:scene
    :id "tactile-button-demo"
    :type "Sim"
    :duration 10
    (:use-skill "hover-button" :btn "play")
    (:vars (:var :name "clicked" :val 0 :min 0 :max 10))
    (:gestures
      (:on-click :target "#play" :hover-var "play_hover" :press-var "play_press" :step-var "clicked" :delta 1))
  )`;
  const hoverSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="play">
      <g id="play-up"></g>
      <g id="play-over" display="none"></g>
      <g id="play-down" display="none"></g>
    </g>
  </svg>`;

  const rt = createHeadlessPlayer(hoverAst, hoverSvg);
  assert(
    rt.mockNodes.get('play-up')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('play-over')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('play-down')?.getAttribute('display') === 'none',
    'hover-button starts cleanly in Up state'
  );

  // Hover enter -> Over state
  rt.hover('play');
  assert(
    rt.engine.vars.play_hover === 1 &&
    rt.mockNodes.get('play-up')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('play-over')?.getAttribute('display') === 'inline',
    'Pointer move over #play activates Over state via :hoverable'
  );

  // Pointer down -> Down state + click increments clicked=1
  rt.pointerDown('play');
  assert(
    rt.engine.vars.play_press === 1 &&
    rt.engine.vars.clicked === 1 &&
    rt.mockNodes.get('play-down')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('play-over')?.getAttribute('display') === 'none',
    'Pointer down activates Down state (:press-var) and fires click action'
  );

  // Pointer up -> returns to Over state
  rt.pointerUp();
  assert(
    rt.engine.vars.play_press === 0 &&
    rt.mockNodes.get('play-over')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('play-down')?.getAttribute('display') === 'none',
    'Pointer up clears Down state and returns to Over'
  );

  // Pointer leave -> returns to Up state
  rt.pointerLeave();
  assert(
    rt.engine.vars.play_hover === 0 &&
    rt.mockNodes.get('play-up')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('play-over')?.getAttribute('display') === 'none',
    'Pointer leave clears Over state and returns to Up'
  );
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations during hover/press transitions');
}

// 9. Accessible Multi-State Interactive Button Skill (state-button) via synchronous boot + .astb
console.log('\n9. Testing "state-button" Skill (Synchronous Boot, Up/Over/Down/Active, ARIA, Hit-Test, Enter/Space, Cancel/Blur):');
{
  const btnAst = `(:scene
    :id "state-button-vault"
    :type "Sim"
    :duration 10
    (:use-skill "state-button" :btn "door" :label "Open Vault Door" :toggle-var "door_active")
    (:vars (:var :name "voltage" :val 5 :min 0 :max 12 :step 1))
  )`;
  const btnSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="door">
      <g id="door-up"></g>
      <g id="door-over" display="none"></g>
      <g id="door-down" display="none"></g>
      <g id="door-active" display="none"></g>
      <rect id="door-hit" opacity="0" pointer-events="all" />
    </g>
  </svg>`;

  // Test synchronous boot BEFORE player-gestures.ast loads (skipDiskProfile: true) + HUD resolver
  const rt = createHeadlessPlayer(btnAst, btnSvg, { skipDiskProfile: true, loadHud: true });
  rt.linkParent('door', 'door-hit');
  rt.gestures.enhanceSceneInteractivity();

  const doorEl = rt.mockNodes.get('door');
  const hitEl = rt.mockNodes.get('door-hit');
  assert(
    doorEl?.getAttribute('role') === 'button' &&
    doorEl?.getAttribute('tabindex') === '0' &&
    doorEl?.getAttribute('aria-label') === 'Open Vault Door' &&
    doorEl?.getAttribute('aria-pressed') === 'false',
    'state-button sets ARIA role="button", tabindex="0", aria-label, and aria-pressed synchronously'
  );
  assert(
    hitEl?.getAttribute('pointer-events') === 'all' && hitEl?.style.pointerEvents === 'all',
    'Invisible hit-test region preserves pointer-events="all" (never downgraded to auto)'
  );
  assert(
    rt.mockNodes.get('door-up')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('door-over')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('door-down')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('door-active')?.getAttribute('display') === 'none',
    'state-button starts in Up state with inactive states hidden via screen-reader-safe display="none"'
  );

  // Verify no swf_* HUD suppression and no internal button var slider pollution
  const hudControls = rt.engine.resolveParameterControls(rt.engine.scene);
  assert(
    hudControls.some((c: any) => c.var === 'voltage') &&
    !hudControls.some((c: any) => c.var === 'door_hover' || c.var === 'door_press' || c.var === 'door_active'),
    'state-button preserves regular HUD sliders without triggering swf_* suppression or slider pollution'
  );

  // Hover invisible hit-test region -> Over state
  rt.hover('door-hit');
  assert(
    rt.engine.vars.door_hover === 1 &&
    rt.mockNodes.get('door-over')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('door-up')?.getAttribute('display') === 'none',
    'Hovering invisible #door-hit region transitions button to Over state'
  );

  // Pointer down on #door-hit -> Down state & toggles door_active
  rt.pointerDown('door-hit');
  assert(
    rt.engine.vars.door_press === 1 &&
    Boolean(rt.engine.vars.door_active) === true &&
    doorEl?.getAttribute('aria-pressed') === 'true' &&
    rt.mockNodes.get('door-down')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('door-active')?.getAttribute('display') === 'none',
    'Pointer down on #door-hit activates Down state and toggles activeVar + aria-pressed'
  );

  // Pointer up -> Active state (because door_active is true!)
  rt.pointerUp();
  assert(
    rt.engine.vars.door_press === 0 &&
    rt.mockNodes.get('door-active')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('door-up')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('door-over')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('door-down')?.getAttribute('display') === 'none',
    'Pointer up transitions toggled button cleanly into Active state with other states display="none"'
  );

  // Pointer cancel clears hover/press cleanly
  rt.pointerCancel();
  assert(
    rt.engine.vars.door_hover === 0 && rt.engine.vars.door_press === 0,
    'pointercancel clears both hover and press vars cleanly'
  );

  // Keyboard Enter activation on focused #door toggles door_active back off (repeat ignored!)
  rt.focusNode('door');
  rt.keyDown('Enter', 'Enter', false);
  assert(
    rt.engine.vars.door_press === 1 &&
    Boolean(rt.engine.vars.door_active) === false &&
    doorEl?.getAttribute('aria-pressed') === 'false' &&
    rt.mockNodes.get('door-down')?.getAttribute('display') === 'inline',
    'Keyboard Enter on focused state-button activates pressVar and toggles activeVar off'
  );
  rt.keyDown('Enter', 'Enter', true); // key repeat must NOT double-toggle
  assert(
    Boolean(rt.engine.vars.door_active) === false,
    'Keyboard Enter repeat does NOT double-fire button'
  );
  rt.keyUp('Enter', 'Enter');
  assert(
    rt.engine.vars.door_press === 0 &&
    rt.mockNodes.get('door-up')?.getAttribute('display') === 'inline',
    'Keyboard Enter keyup clears Down state back to Up'
  );

  // Keyboard Space on focused #door toggles button WITHOUT toggling engine.isPlaying
  const playingBefore = rt.engine.isPlaying;
  rt.keyDown('Space', ' ', false);
  rt.keyUp('Space', ' ');
  assert(
    Boolean(rt.engine.vars.door_active) === true && rt.engine.isPlaying === playingBefore,
    'Keyboard Space activates focused state-button without hijacking universal Space toggle-play'
  );

  // Window blur clears stuck hover/press
  rt.hover('door');
  rt.keyDown('Enter', 'Enter', false);
  rt.gestures.handleWindowBlur();
  assert(
    rt.engine.vars.door_hover === 0 && rt.engine.vars.door_press === 0,
    'Window blur clears active hover and press states'
  );
  assert(rt.getPostMountDomAllocs() === 0, 'Zero post-mount DOM allocations across all state-button transitions');
}

// 10. Overlapping / Nested Button Non-Double-Fire (454086-easy-way-out pattern) & Same-Element Dual Gestures
console.log('\n10. Testing Overlapping Nested Button Pruning & Same-Element Coexistence:');
{
  const nestedAst = `(:scene
    :id "escape-room-overlap"
    :type "Sim"
    :duration 10
    (:use-skill "state-button" :btn "outer_room" :step-var "outer_clicks" :delta 1)
    (:use-skill "state-button" :btn "inner_key" :step-var "inner_clicks" :delta 1)
    (:vars
      (:var :name "outer_clicks" :val 0 :min 0 :max 10)
      (:var :name "inner_clicks" :val 0 :min 0 :max 10)
      (:var :name "bonus_clicks" :val 0 :min 0 :max 10))
    (:gestures
      (:on-click :target "#inner_key" :step-var "bonus_clicks" :delta 1 :hold false))
  )`;
  const nestedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="outer_room">
      <g id="outer_room-up"></g>
      <g id="outer_room-over" display="none"></g>
      <g id="inner_key">
        <g id="inner_key-up"></g>
        <g id="inner_key-over" display="none"></g>
      </g>
    </g>
  </svg>`;

  const rt = createHeadlessPlayer(nestedAst, nestedSvg);
  rt.linkParent('outer_room', 'inner_key');

  // Hovering inner_key should ONLY hover inner_key (not outer_room)
  rt.hover('inner_key');
  assert(
    rt.engine.vars.inner_key_hover === 1 && rt.engine.vars.outer_room_hover === 0,
    'Hovering nested #inner_key activates only inner hover state (prunes ancestor #outer_room)'
  );

  // Clicking inner_key fires inner_key state-button AND same-element :on-click, but NOT outer_room!
  rt.pointerDown('inner_key');
  rt.pointerUp();
  assert(
    rt.engine.vars.inner_clicks === 1 &&
    rt.engine.vars.bonus_clicks === 1 &&
    rt.engine.vars.outer_clicks === 0,
    'Clicking nested #inner_key fires same-element dual gestures without double-firing ancestor #outer_room'
  );

  // Clicking outer_room directly still fires outer_room
  rt.pointerDown('outer_room');
  rt.pointerUp();
  assert(
    rt.engine.vars.outer_clicks === 1 && rt.engine.vars.inner_clicks === 1,
    'Clicking #outer_room outside #inner_key still fires ancestor button cleanly'
  );
}

// 11. Per-Mount Gesture Cache & Precompiled Pure-Lisp Expressions (Zero Hot-Path Churn)
console.log('\n11. Testing Per-Mount Gesture Cache & Precompiled Pure-Lisp Expressions:');
{
  const cacheAst = `(:scene
    :id "gesture-cache-bench"
    :type "Sim"
    :duration 10
    (:use-skill "state-button" :btn "fire" :step-var "shots" :delta 1)
    (:vars
      (:var :name "shots" :val 0 :min 0 :max 100)
      (:var :name "ammo" :val 5 :min 0 :max 10))
    (:gestures
      (:on-key :code "KeyF" :if "(> ammo 0)" :set-var "ammo" :val-expr "(- ammo 1)"))
  )`;
  const cacheSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="fire"><g id="fire-up"></g><g id="fire-over" display="none"></g><g id="fire-down" display="none"></g></g>
  </svg>`;

  const rt = createHeadlessPlayer(cacheAst, cacheSvg);
  let resolveCalls = 0;
  const origResolve = rt.gestures._resolveSkillGestures.bind(rt.gestures);
  rt.gestures._resolveSkillGestures = (scene: any) => {
    resolveCalls++;
    return origResolve(scene);
  };

  // Invalidate once, then run a burst of hot-path events
  rt.gestures.invalidateGestureCache();
  for (let i = 0; i < 15; i++) {
    rt.hover(i % 2 === 0 ? 'fire' : null);
  }
  for (let i = 0; i < 4; i++) {
    rt.keyDown('KeyF', 'f');
    rt.keyUp('KeyF', 'f');
  }
  rt.pointerDown('fire');
  rt.pointerUp();

  assert(
    resolveCalls === 1,
    `Per-mount gesture cache resolved skills exactly once across 24 hot-path events (calls=${resolveCalls})`
  );
  const keyCache = rt.gestures._getSceneGestureCache(rt.engine.scene).keys;
  assert(
    keyCache.length === 1 &&
    typeof keyCache[0]._compiledIfFn === 'function' &&
    typeof keyCache[0]._compiledValFn === 'function' &&
    rt.engine.vars.ammo === 1,
    'Pure-Lisp :if and :val-expr precompiled on cache build and evaluated accurately (ammo=1)'
  );

  // Explicit cache invalidation triggers fresh rebuild on next event
  rt.gestures.invalidateGestureCache();
  rt.hover('fire');
  assert(resolveCalls === 2, `invalidateGestureCache() forces clean cache rebuild (calls=${resolveCalls})`);
}

// 12. .astb Round-Trip Parity (TS Compiler -> TS Decoder & Browser JS Decoder)
console.log('\n12. Testing .astb Round-Trip Parity for state-button & Explicit Gesture Fields:');
{
  const parityAst = `(:scene
    :id "lever-parity"
    :title "Lever Parity Test"
    :type "Sim"
    :duration 10
    (:use-skill "state-button" :btn "lever" :label "Pull Lever" :set-var "gate_open" :val 1 :hit-target "#lever-hit")
    (:vars (:var :name "gate_open" :val 0 :min 0 :max 1))
    (:gestures
      (:clickable :target "#aux" :hit-target "#aux-hit" :active-var "aux_on" :label "Aux" :state-button true :bubble true :toggle-var "aux_on" :hold false))
  )`;
  const bytes = compileAstTextToBytecode(parityAst);
  assert(isAstBytecode(bytes), 'Compiled state-button scene produces valid ASTB binary');
  const tsDecoded = decompileBytecodeToScene(bytes);
  const rt = createHeadlessPlayer(parityAst, '<svg xmlns="http://www.w3.org/2000/svg"><g id="lever"></g><g id="aux"></g></svg>');
  const jsDecoded = rt.decodedScene;

  assert(
    tsDecoded.id === 'lever-parity' &&
    jsDecoded.id === 'lever-parity' &&
    tsDecoded.title === 'Lever Parity Test' &&
    Array.isArray(tsDecoded.skills) && tsDecoded.skills.length === 1 &&
    tsDecoded.skills[0].id === 'state-button' &&
    tsDecoded.skills[0].params.label === 'Pull Lever' &&
    tsDecoded.skills[0].params['hit-target'] === '#lever-hit' &&
    JSON.stringify(tsDecoded.skills) === JSON.stringify(jsDecoded.skills),
    'TS and JS .astb decoders produce identical state-button skill & param parity without root field bleed'
  );
  assert(
    Array.isArray(tsDecoded.gestures) && tsDecoded.gestures.length === 1 &&
    tsDecoded.gestures[0].stateButton === true &&
    tsDecoded.gestures[0].bubble === true &&
    tsDecoded.gestures[0].hitTarget === '#aux-hit' &&
    tsDecoded.gestures[0].activeVar === 'aux_on' &&
    tsDecoded.gestures[0].label === 'Aux' &&
    tsDecoded.gestures[0].hold === false &&
    JSON.stringify(tsDecoded.gestures) === JSON.stringify(jsDecoded.gestures),
    'Explicit state-button gesture fields round-trip identically through TS and JS .astb decoders'
  );
}

// 13. frame-timeline Synchronous Boot, Loop vs One-Shot Clamp, 60/120 Hz Parity & HUD Non-Suppression
console.log('\n13. Testing frame-timeline Synchronous Boot, Loop/Clamp Modes, 60/120Hz Parity & HUD Safety:');
{
  const makeTimelineAst = (loopFlag: number) => `(:scene
    :id "ft-test-${loopFlag}"
    :type "Sim"
    :duration 10
    (:use-skill "frame-timeline" :frames 4 :fps 12 :start-frame 1 :start-playing 1 :loop ${loopFlag})
    (:vars
      (:var :name "speed" :val 5 :min 1 :max 10 :step 1 :label "Speed"))
    (:gestures
      (:on-click :target "#btn-play" :action "timeline-play"))
  )`;
  const tlSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="btn-play"></g>
  </svg>`;

  // Synchronous boot + HUD preservation check (zero swf_* suppression or stray sliders)
  const rtSync = createHeadlessPlayer(makeTimelineAst(1), tlSvg, { skipDiskProfile: true, loadHud: true });
  const hudControls = rtSync.engine.resolveParameterControls(rtSync.engine.scene);
  assert(
    rtSync.engine.vars.stage_frame === 1 &&
    rtSync.engine.vars.stage_playing === 1 &&
    rtSync.engine.vars.stage_frames === 4 &&
    hudControls.some((c: any) => c.var === 'speed') &&
    !hudControls.some((c: any) => String(c.var || '').startsWith('stage_')),
    'frame-timeline boots synchronously without triggering swf_* HUD suppression or polluting HUD sliders'
  );

  // 60 Hz vs 120 Hz parity in loop mode (:fps 12 over 0.5s = 6 steps)
  const runRate = (hz: number) => {
    const rt = createHeadlessPlayer(makeTimelineAst(1), tlSvg, { skipDiskProfile: true });
    let steps = 0;
    let prev = rt.engine.vars.stage_frame;
    const ticks = Math.round(0.5 * hz);
    for (let i = 0; i < ticks; i++) {
      rt.tick(1, 1 / hz);
      if (rt.engine.vars.stage_frame !== prev) {
        steps++;
        prev = rt.engine.vars.stage_frame;
      }
    }
    return { steps, finalFrame: rt.engine.vars.stage_frame, allocs: rt.getPostMountDomAllocs() };
  };
  const ft60 = runRate(60);
  const ft120 = runRate(120);
  assert(
    ft60.steps === 6 && ft120.steps === 6 && ft60.finalFrame === 3 && ft120.finalFrame === 3,
    `frame-timeline :loop 1 :fps 12 matches identically at 60Hz (${ft60.steps}, f=${ft60.finalFrame}) & 120Hz (${ft120.steps}, f=${ft120.finalFrame})`
  );
  assert(ft60.allocs === 0 && ft120.allocs === 0, 'Zero post-mount DOM allocations during frame-timeline playback');

  // One-shot clamp-and-stop (:loop 0): advances 1 -> 2 -> 3 -> 4 and stops automatically on frame 4
  const rtOnce = createHeadlessPlayer(makeTimelineAst(0), tlSvg, { skipDiskProfile: true });
  rtOnce.tick(30, 1 / 60);
  assert(
    rtOnce.engine.vars.stage_frame === 4 &&
    rtOnce.engine.vars.stage_playing === 0 &&
    rtOnce.engine.vars.stage_acc === 0,
    `frame-timeline :loop 0 clamps at frame 4 and auto-stops (frame=${rtOnce.engine.vars.stage_frame}, playing=${rtOnce.engine.vars.stage_playing}, acc=${rtOnce.engine.vars.stage_acc})`
  );

  // Clicking timeline-play when parked at final frame of one-shot timeline restarts from frame 1
  rtOnce.pointerDown('btn-play');
  rtOnce.pointerUp();
  assert(
    rtOnce.engine.vars.stage_frame === 1 && rtOnce.engine.vars.stage_playing === 1,
    'timeline-play restarts one-shot timeline from frame 1 when parked at final frame'
  );
  rtOnce.tick(5, 1 / 60);
  assert(rtOnce.engine.vars.stage_frame === 2, 'Restarted one-shot timeline advances cleanly to frame 2');
}

// 14. Declarative Timeline Actions, Named :labels, Accumulator Reset & Composition with state-button + :seq
console.log('\n14. Testing Declarative Timeline Actions, Named Labels, Acc Reset & state-button Composition:');
{
  const advAst = `(:scene
    :id "escape-timeline"
    :type "Sim"
    :duration 10
    (:use-skill "frame-timeline" :frames 4 :fps 12 :start-frame 1 :start-playing 0 :loop 0 :labels "menu=1,room1=2,secret=3,win=4")
    (:use-skill "state-button" :btn "btn-secret" :label "Go Secret" :action "timeline-goto" :frame-label "secret" :play true)
    (:use-skill "state-button" :btn "btn-bad" :label "Bad Label" :action "timeline-goto" :frame-label "nonexistent" :play false)
    (:use-skill "state-button" :btn "btn-stop" :label "Pause" :action "timeline-stop")
    (:use-skill "state-button" :btn "btn-toggle" :label "Toggle" :action "timeline-toggle")
    (:vars (:var :name "escaped" :val 0))
    (:bindings
      (:target "#f1" :attr "display" :expr "(if (= stage_frame 1) 'inline' 'none')")
      (:target "#f2" :attr "display" :expr "(if (= stage_frame 2) 'inline' 'none')")
      (:target "#f3" :attr "display" :expr "(if (= stage_frame 3) 'inline' 'none')")
      (:target "#f4" :attr "display" :expr "(if (= stage_frame 4) 'inline' 'none')"))
    (:gestures
      (:on-click :target "#btn-goto-room1" :action "timeline-goto" :frame 2 :play true)
      (:on-click :target "#btn-escape"
        (:seq
          (:set-var "escaped" :val 1)
          (:action "timeline-goto" :frame-label "win" :play false)))
      (:on-key :code "ArrowRight" :action "timeline-next")
      (:on-key :code "ArrowLeft"  :action "timeline-prev")
      (:on-key :code "KeyN"       :action "timeline-next" :loop true)
      (:on-key :code "KeyP"       :action "timeline-prev" :loop true))
  )`;
  const advSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="f1"></g><g id="f2" display="none"></g><g id="f3" display="none"></g><g id="f4" display="none"></g>
    <g id="btn-secret"><g id="btn-secret-up"></g><g id="btn-secret-over" display="none"></g><g id="btn-secret-down" display="none"></g></g>
    <g id="btn-bad"><g id="btn-bad-up"></g></g>
    <g id="btn-stop"><g id="btn-stop-up"></g></g>
    <g id="btn-toggle"><g id="btn-toggle-up"></g></g>
    <g id="btn-goto-room1"></g>
    <g id="btn-escape"></g>
  </svg>`;

  const rt = createHeadlessPlayer(advAst, advSvg, { skipDiskProfile: true });
  rt.gestures.enhanceSceneInteractivity();

  // Clicking state-button with :frame-label "secret" :play true jumps to frame 3 and starts playback
  rt.pointerDown('btn-secret');
  rt.pointerUp();
  assert(
    rt.engine.vars.stage_frame === 3 &&
    rt.engine.vars.stage_playing === 1 &&
    rt.mockNodes.get('f3')?.getAttribute('display') === 'inline' &&
    rt.mockNodes.get('f1')?.getAttribute('display') === 'none' &&
    rt.mockNodes.get('btn-secret')?.getAttribute('aria-label') === 'Go Secret',
    'state-button :action "timeline-goto" :frame-label "secret" :play true jumps to frame 3 with ARIA preserved'
  );

  // Unknown explicit :frame-label must NOT clobber frame to default :val 1
  rt.pointerDown('btn-bad');
  rt.pointerUp();
  assert(
    rt.engine.vars.stage_frame === 3 && rt.engine.vars.stage_playing === 1,
    'Unknown explicit :frame-label safely no-ops without falling back to default :val 1'
  );

  // Accumulator reset check: build up 4 ticks (0.0667s) on frame 3, jump to frame 2, then tick 1x -> MUST stay frame 2!
  rt.tick(4, 1 / 60);
  assert(rt.engine.vars.stage_acc > 0.05, `Partial accumulator built before goto (acc=${rt.engine.vars.stage_acc.toFixed(4)})`);
  rt.pointerDown('btn-goto-room1');
  rt.pointerUp();
  assert(rt.engine.vars.stage_frame === 2 && rt.engine.vars.stage_acc === 0, 'timeline-goto resets stage_acc to 0');
  rt.tick(1, 1 / 60);
  assert(rt.engine.vars.stage_frame === 2, 'Zeroed accumulator prevents phantom instant frame-skip after timeline-goto');

  // timeline-stop & timeline-toggle
  rt.pointerDown('btn-stop');
  rt.pointerUp();
  assert(rt.engine.vars.stage_playing === 0, 'timeline-stop pauses playback');
  rt.pointerDown('btn-toggle');
  rt.pointerUp();
  assert(rt.engine.vars.stage_playing === 1, 'timeline-toggle resumes playback');
  rt.pointerDown('btn-toggle');
  rt.pointerUp();
  assert(rt.engine.vars.stage_playing === 0, 'timeline-toggle pauses playback again');

  // :seq combining :set-var + :action "timeline-goto" :frame-label "win" :play false
  rt.pointerDown('btn-escape');
  rt.pointerUp();
  assert(
    rt.engine.vars.escaped === 1 &&
    rt.engine.vars.stage_frame === 4 &&
    rt.engine.vars.stage_playing === 0 &&
    rt.mockNodes.get('f4')?.getAttribute('display') === 'inline',
    ':seq runs :set-var and :action "timeline-goto" :frame-label "win" :play false cleanly'
  );

  // timeline-next / timeline-prev clamping (loop=0) vs explicit :loop true wrapping
  rt.keyDown('ArrowRight', 'ArrowRight');
  rt.keyUp('ArrowRight', 'ArrowRight');
  assert(rt.engine.vars.stage_frame === 4, 'timeline-next clamps at final frame when loop=0');
  rt.keyDown('KeyN', 'n');
  rt.keyUp('KeyN', 'n');
  assert(rt.engine.vars.stage_frame === 1, 'timeline-next :loop true wraps cleanly from frame 4 to frame 1');
  rt.keyDown('KeyP', 'p');
  rt.keyUp('KeyP', 'p');
  assert(rt.engine.vars.stage_frame === 4, 'timeline-prev :loop true wraps cleanly from frame 1 to frame 4');
  rt.keyDown('ArrowLeft', 'ArrowLeft');
  rt.keyUp('ArrowLeft', 'ArrowLeft');
  assert(rt.engine.vars.stage_frame === 3, 'timeline-prev steps backward cleanly');
}

// 15. Multiple Independent Timelines & Legacy stage-timeline (swf_frame) Fallback Coexistence
console.log('\n15. Testing Multiple Independent Timelines & Legacy swf_frame Fallback:');
{
  const multiAst = `(:scene
    :id "multi-timeline"
    :type "Sim"
    :duration 10
    (:use-skill "frame-timeline" :timeline "scene" :frames 3 :fps 12 :start-frame 1 :start-playing 0 :loop 0 :labels "a=1,b=2,c=3")
    (:use-skill "frame-timeline" :timeline "door"  :frames 2 :fps 12 :start-frame 1 :start-playing 1 :loop 1)
    (:gestures
      (:on-click :target "#btn-scene-c" :action "timeline-goto" :timeline "scene" :frame-label "c" :play false)
      (:on-click :target "#btn-door-stop" :action "timeline-stop" :timeline "door"))
  )`;
  const multiSvg = `<svg xmlns="http://www.w3.org/2000/svg"><g id="btn-scene-c"></g><g id="btn-door-stop"></g></svg>`;
  const rtMulti = createHeadlessPlayer(multiAst, multiSvg, { skipDiskProfile: true });
  rtMulti.tick(5, 1 / 60);
  assert(
    rtMulti.engine.vars.door_frame === 2 && rtMulti.engine.vars.scene_frame === 1,
    'Independent door timeline advances while paused scene timeline stays on frame 1'
  );
  rtMulti.pointerDown('btn-scene-c');
  rtMulti.pointerUp();
  rtMulti.pointerDown('btn-door-stop');
  rtMulti.pointerUp();
  assert(
    rtMulti.engine.vars.scene_frame === 3 &&
    rtMulti.engine.vars.door_frame === 2 &&
    rtMulti.engine.vars.door_playing === 0,
    'Targeted :timeline actions control each independent timeline without cross-interference'
  );

  // Legacy stage-timeline (swf_frame) fallback when no :timeline attr is provided
  const legacyAst = `(:scene
    :id "legacy-swf-fallback"
    :type "Sim"
    :duration 10
    (:use-skill "stage-timeline" :frames 5 :fps 12 :start-playing 1)
    (:gestures
      (:on-click :target "#btn-jump" :action "timeline-goto" :frame 4 :play false))
  )`;
  const rtLegacy = createHeadlessPlayer(legacyAst, '<svg xmlns="http://www.w3.org/2000/svg"><g id="btn-jump"></g></svg>', { skipDiskProfile: true });
  rtLegacy.tick(3, 1 / 60);
  rtLegacy.pointerDown('btn-jump');
  rtLegacy.pointerUp();
  assert(
    rtLegacy.engine.vars.swf_frame === 4 &&
    rtLegacy.engine.vars.swf_playing === 0 &&
    rtLegacy.engine.vars.stage_anim_acc === 0,
    'Declarative timeline-goto falls back cleanly to legacy swf_frame/swf_playing/stage_anim_acc'
  );
}

// 16. .astb Round-Trip Parity for frame-timeline & Explicit Timeline Actions
console.log('\n16. Testing .astb Round-Trip Parity for frame-timeline & Timeline Action Fields:');
{
  const tlParityAst = `(:scene
    :id "timeline-parity"
    :title "Timeline Parity Test"
    :type "Sim"
    :duration 10
    (:use-skill "frame-timeline" :timeline "room" :frames 5 :fps 15 :start-frame 1 :start-playing 0 :loop 0 :labels "intro=1,hall=2,vault=5")
    (:gestures
      (:clickable :target "#go-vault" :action "timeline-goto" :timeline "room" :frame-label "vault" :play false :loop false)
      (:on-click :target "#seq-win"
        (:seq
          (:action "timeline-goto" :timeline "room" :frame 2 :play true))))
  )`;
  const bytes = compileAstTextToBytecode(tlParityAst);
  assert(isAstBytecode(bytes), 'Compiled frame-timeline scene produces valid ASTB binary');
  const tsDecoded = decompileBytecodeToScene(bytes);
  const rt = createHeadlessPlayer(tlParityAst, '<svg xmlns="http://www.w3.org/2000/svg"><g id="go-vault"></g><g id="seq-win"></g></svg>');
  const jsDecoded = rt.decodedScene;

  assert(
    Array.isArray(tsDecoded.skills) && tsDecoded.skills.length === 1 &&
    tsDecoded.skills[0].id === 'frame-timeline' &&
    tsDecoded.skills[0].params.timeline === 'room' &&
    tsDecoded.skills[0].params.labels === 'intro=1,hall=2,vault=5' &&
    JSON.stringify(tsDecoded.skills) === JSON.stringify(jsDecoded.skills),
    'TS and JS .astb decoders produce identical frame-timeline skill & label param parity'
  );
  assert(
    Array.isArray(tsDecoded.gestures) && tsDecoded.gestures.length === 2 &&
    tsDecoded.gestures[0].timeline === 'room' &&
    tsDecoded.gestures[0].frameLabel === 'vault' &&
    tsDecoded.gestures[0].play === false &&
    tsDecoded.gestures[0].loop === false &&
    tsDecoded.gestures[1].steps?.[0]?.steps?.[0]?.action === 'timeline-goto' &&
    tsDecoded.gestures[1].steps?.[0]?.steps?.[0]?.timeline === 'room' &&
    tsDecoded.gestures[1].steps?.[0]?.steps?.[0]?.frame === 2 &&
    tsDecoded.gestures[1].steps?.[0]?.steps?.[0]?.play === true &&
    JSON.stringify(tsDecoded.gestures) === JSON.stringify(jsDecoded.gestures),
    'Explicit timeline gesture fields & nested :action step forms round-trip identically through TS and JS .astb decoders'
  );
}

// 17. hold-button Skill: Synchronous Boot, HUD Safety, ARIA, Discrete :repeat-ms 60Hz/120Hz Parity & Focused Space Hold
console.log('\n17. Testing hold-button Skill (Sync Boot, HUD Non-Pollution, Discrete Repeat Parity, Focused Space Hold):');
{
  const holdBtnAst = `(:scene
    :id "hold-repeater-demo"
    :type "Sim"
    :duration 10
    (:use-skill "hold-button" :btn "btn-inc" :label "Increment Counter" :code "KeyE" :step-var "counter" :delta 1 :hold-delay-ms 160 :repeat-ms 100)
    (:vars
      (:var :name "counter" :val 0 :min 0 :max 20 :step 1)
      (:var :name "gain" :val 5 :min 0 :max 10 :step 1))
  )`;
  const holdBtnSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <g id="btn-inc">
      <rect id="btn-inc-hit" opacity="0" width="80" height="40"/>
      <g id="btn-inc-up"></g>
      <g id="btn-inc-over" display="none"></g>
      <g id="btn-inc-down" display="none"></g>
    </g>
  </svg>`;

  const runHoldAtHz = (hz: number) => {
    const rt = createHeadlessPlayer(holdBtnAst, holdBtnSvg, { skipDiskProfile: true, loadHud: true });
    rt.linkParent('btn-inc', 'btn-inc-hit');
    rt.gestures.enhanceSceneInteractivity();
    const dtMs = 1000 / hz;
    const totalTicks = Math.round(0.5 * hz); // exact 500ms hold
    rt.pointerDown('btn-inc-hit');
    for (let i = 0; i < totalTicks; i++) {
      rt.gestures.stepHoldLoop(dtMs);
    }
    const midCount = rt.engine.vars.counter;
    const downDisplay = rt.mockNodes.get('btn-inc-down')?.getAttribute('display');
    const upDisplay = rt.mockNodes.get('btn-inc-up')?.getAttribute('display');
    rt.pointerUp();
    return { rt, midCount, downDisplay, upDisplay };
  };

  const r60 = runHoldAtHz(60);
  const r120 = runHoldAtHz(120);
  // Press at t=0 (1), repeats at 160ms (2), 260ms (3), 360ms (4), 460ms (5) -> exact 5 at both 60Hz & 120Hz!
  assert(
    r60.midCount === 5 && r120.midCount === 5,
    `hold-button discrete :repeat-ms 100 after :hold-delay-ms 160 matches identically at 60Hz (${r60.midCount}) and 120Hz (${r120.midCount})`
  );
  assert(
    r60.downDisplay === 'inline' && r60.upDisplay === 'none' &&
    r60.rt.mockNodes.get('btn-inc-down')?.getAttribute('display') === 'none' &&
    r60.rt.mockNodes.get('btn-inc-up')?.getAttribute('display') === 'inline',
    'hold-button toggles down/up visual states cleanly on pointer press & release'
  );

  // HUD safety: internal btn-inc_hover, btn-inc_press, btn-inc_held must NOT appear in HUD; counter & gain DO appear
  const hudControls = r60.rt.engine.resolveParameterControls(r60.rt.engine.scene);
  const hudVars = hudControls.map((c: any) => c.var);
  assert(
    hudVars.includes('gain') && hudVars.includes('counter') &&
    !hudVars.some((v: string) => v.includes('btn-inc')),
    `hold-button internal vars do not pollute Parameters HUD (hudVars=[${hudVars.join(', ')}])`
  );

  // ARIA & invisible hit-test invariants
  const btnNode = r60.rt.mockNodes.get('btn-inc');
  const hitNode = r60.rt.mockNodes.get('btn-inc-hit');
  assert(
    btnNode?.getAttribute('role') === 'button' &&
    btnNode?.getAttribute('tabindex') === '0' &&
    btnNode?.getAttribute('aria-label') === 'Increment Counter' &&
    hitNode?.getAttribute('pointer-events') === 'all',
    'hold-button applies role="button", tabindex="0", aria-label, and pointer-events="all" on invisible hit-target'
  );

  // Keyboard shortcut (:code "KeyE") lights up down state & repeats deterministically
  r60.rt.engine.setVar('counter', 0);
  r60.rt.keyDown('KeyE', 'e');
  assert(
    r60.rt.engine.vars.counter === 1 &&
    r60.rt.mockNodes.get('btn-inc-down')?.getAttribute('display') === 'inline',
    'hold-button keyboard shortcut fires immediately and engages down visual state'
  );
  for (let i = 0; i < 30; i++) r60.rt.gestures.stepHoldLoop(1000 / 60);
  assert(r60.rt.engine.vars.counter === 5, `hold-button keyboard hold repeats cleanly to 5 over 500ms (got ${r60.rt.engine.vars.counter})`);
  r60.rt.keyUp('KeyE', 'e');
  assert(
    r60.rt.engine.vars['btn-inc_held'] === 0 &&
    r60.rt.mockNodes.get('btn-inc-down')?.getAttribute('display') === 'none',
    'hold-button keyboard release resets held var and down visual state'
  );

  // Focused Space hold on accessible SVG button (Priority 2.5)
  r60.rt.engine.setVar('counter', 0);
  r60.rt.focusNode('btn-inc');
  r60.rt.keyDown('Space', ' ');
  for (let i = 0; i < 30; i++) r60.rt.gestures.stepHoldLoop(1000 / 60);
  assert(
    r60.rt.engine.vars.counter === 5 && r60.rt.engine.vars['btn-inc_held'] === 1,
    `Focused Space hold on hold-button repeats cleanly to 5 (got ${r60.rt.engine.vars.counter})`
  );
  r60.rt.keyUp('Space', ' ');
  assert(
    r60.rt.engine.vars['btn-inc_held'] === 0 && r60.rt.engine.vars['btn-inc_press'] === 0,
    'Focused Space keyup releases holdVar and pressVar cleanly'
  );
  // Blur cleanup
  r60.rt.pointerDown('btn-inc');
  r60.rt.gestures.handleWindowBlur();
  assert(
    r60.rt.engine.vars['btn-inc_held'] === 0 && r60.rt.engine.vars['btn-inc_press'] === 0,
    'Window blur clears active hold-button vars with zero stuck inputs'
  );
}

// 18. hold-button Action Repeat (timeline-next) & Continuous :rate Ramp + Zero Post-Mount DOM Allocations
console.log('\n18. Testing hold-button Timeline Repeat Action & Continuous :rate Ramp:');
{
  const actionRepeatAst = `(:scene
    :id "hold-action-and-rate"
    :type "Sim"
    :duration 10
    (:use-skill "frame-timeline" :frames 6 :fps 12 :start-frame 1 :start-playing 0 :loop 1)
    (:use-skill "hold-button" :btn "btn-ff" :label "Fast Forward" :action "timeline-next" :loop true :hold-delay-ms 100 :repeat-ms 100)
    (:use-skill "hold-button" :btn "btn-charge" :label "Charge" :step-var "charge" :rate 50 :hold-delay-ms 0)
    (:vars (:var :name "charge" :val 0 :min 0 :max 100))
  )`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">
    <g id="btn-ff"><g id="btn-ff-up"></g><g id="btn-ff-down" display="none"></g></g>
    <g id="btn-charge"><g id="btn-charge-up"></g><g id="btn-charge-down" display="none"></g></g>
  </svg>`;
  const rt = createHeadlessPlayer(actionRepeatAst, svg, { skipDiskProfile: true });
  rt.gestures.enhanceSceneInteractivity();

  // Hold fast-forward button for 300ms: press (frame 2), 100ms (frame 3), 200ms (frame 4), 300ms (frame 5)
  rt.pointerDown('btn-ff');
  for (let i = 0; i < 18; i++) rt.gestures.stepHoldLoop(1000 / 60);
  rt.pointerUp();
  assert(
    rt.engine.vars.stage_frame === 5,
    `hold-button :action "timeline-next" :hold-delay-ms 100 :repeat-ms 100 steps from frame 1 -> 5 in 300ms (got ${rt.engine.vars.stage_frame})`
  );

  // Hold continuous charge button (:rate 50/sec) for 0.5s -> initial +1 step + 25 continuous = 26
  rt.pointerDown('btn-charge');
  for (let i = 0; i < 30; i++) rt.gestures.stepHoldLoop(1000 / 60);
  rt.pointerUp();
  assert(
    Math.abs(rt.engine.vars.charge - 26) < 0.05,
    `hold-button continuous :rate 50 ramps smoothly over 500ms (got ${rt.engine.vars.charge.toFixed(2)})`
  );
  assert(
    rt.getPostMountDomAllocs() === 0,
    `Zero post-mount DOM allocations during hold/repeat loops (allocs=${rt.getPostMountDomAllocs()})`
  );
}

// 19. hold-axis Skill: SOCD Neutral Cleaning, Multi-Source Shared holdVar Fallback & 60Hz/120Hz Parity
console.log('\n19. Testing hold-axis Skill (SOCD Neutral, Multi-Source holdVar Fallback, 60Hz/120Hz Parity):');
{
  const axisAst = `(:scene
    :id "hold-axis-demo"
    :type "Sim"
    :duration 10
    (:use-skill "hold-axis" :axis-name "x" :var "ship_x" :start 200 :min 0 :max 400 :speed 120 :neg-code "ArrowLeft" :pos-code "ArrowRight")
    (:use-skill "hold-axis" :axis-name "y" :var "ship_y" :start 150 :min 0 :max 300 :speed 100 :neg-code "ArrowUp" :pos-code "ArrowDown")
    (:vars (:var :name "steer" :val 0))
    (:gestures
      (:on-key :code "KeyA" :hold-var "steer" :val -1 :release-val 0)
      (:on-key :code "KeyD" :hold-var "steer" :val  1 :release-val 0))
  )`;
  const axisSvg = `<svg xmlns="http://www.w3.org/2000/svg">
    <g id="btn-x-neg"></g><g id="btn-x-pos"></g>
    <g id="btn-y-neg"></g><g id="btn-y-pos"></g>
  </svg>`;

  const runAxisAtHz = (hz: number) => {
    const rt = createHeadlessPlayer(axisAst, axisSvg, { skipDiskProfile: true });
    rt.keyDown('ArrowRight', 'ArrowRight');
    rt.tick(Math.round(0.5 * hz), 1 / hz);
    const xAfter = rt.engine.vars.ship_x;
    rt.keyUp('ArrowRight', 'ArrowRight');
    return { rt, xAfter };
  };

  const a60 = runAxisAtHz(60);
  const a120 = runAxisAtHz(120);
  assert(
    Math.abs(a60.xAfter - 260) < 0.05 && Math.abs(a120.xAfter - 260) < 0.05,
    `hold-axis moves identically at 60Hz (${a60.xAfter.toFixed(2)}) and 120Hz (${a120.xAfter.toFixed(2)}) -> target 260`
  );

  // SOCD neutral cleaning: holding both ArrowLeft & ArrowRight cancels x_dir to 0 while ArrowUp moves y independently
  const rt = a60.rt;
  const xBeforeSocd = rt.engine.vars.ship_x;
  rt.keyDown('ArrowLeft', 'ArrowLeft');
  rt.keyDown('ArrowRight', 'ArrowRight');
  rt.keyDown('ArrowUp', 'ArrowUp');
  rt.tick(15, 1 / 60); // 0.25s
  assert(
    rt.engine.vars.x_dir === 0 &&
    Math.abs(rt.engine.vars.ship_x - xBeforeSocd) < 1e-6 &&
    Math.abs(rt.engine.vars.ship_y - 125) < 0.05,
    `hold-axis SOCD neutral cancels opposing X inputs (x_dir=${rt.engine.vars.x_dir}, ship_x=${rt.engine.vars.ship_x.toFixed(1)}) while Y axis moves independently (ship_y=${rt.engine.vars.ship_y.toFixed(1)})`
  );
  // Release ArrowRight while ArrowLeft is still held -> resumes moving negative immediately
  rt.keyUp('ArrowRight', 'ArrowRight');
  rt.tick(15, 1 / 60);
  assert(
    rt.engine.vars.x_dir === -1 && Math.abs(rt.engine.vars.ship_x - (xBeforeSocd - 30)) < 0.05,
    `Releasing opposing key immediately resumes remaining direction (ship_x=${rt.engine.vars.ship_x.toFixed(1)})`
  );
  rt.keyUp('ArrowLeft', 'ArrowLeft');
  rt.keyUp('ArrowUp', 'ArrowUp');

  // Touch button drives same hold-axis cleanly
  const xBeforeBtn = rt.engine.vars.ship_x;
  rt.pointerDown('btn-x-pos');
  rt.tick(15, 1 / 60);
  rt.pointerUp();
  assert(
    Math.abs(rt.engine.vars.ship_x - (xBeforeBtn + 30)) < 0.05 && rt.engine.vars.x_pos === 0,
    'On-screen hold-axis touch button drives axis smoothly and resets on pointerup'
  );

  // Multi-source shared holdVar immediate fallback value: hold KeyA (-1), press KeyD (+1), release KeyD -> immediately -1!
  rt.keyDown('KeyA', 'a');
  assert(rt.engine.vars.steer === -1, 'Shared holdVar sets -1 on KeyA down');
  rt.keyDown('KeyD', 'd');
  assert(rt.engine.vars.steer === 1, 'Shared holdVar updates to +1 on overlapping KeyD down');
  rt.keyUp('KeyD', 'd');
  assert(rt.engine.vars.steer === -1, 'Releasing overlapping KeyD immediately restores held KeyA value (-1) without 1-frame lag');
  rt.keyUp('KeyA', 'a');
  assert(rt.engine.vars.steer === 0, 'Releasing final KeyA resets shared holdVar to releaseVal (0)');
}

// 20. .astb Round-Trip Parity for hold-button, hold-axis & Explicit Hold/Repeat Gesture Fields
console.log('\n20. Testing .astb Round-Trip Parity for hold-button, hold-axis & Hold/Repeat Fields:');
{
  const holdParityAst = `(:scene
    :id "hold-parity"
    :title "Hold Parity Test"
    :type "Sim"
    :duration 10
    (:use-skill "hold-button" :btn "btn-step" :label "Step" :step-var "n" :delta 2 :hold-delay-ms 120 :repeat-ms 80)
    (:use-skill "hold-axis" :axis-name "drive" :var "pos" :start 50 :min 0 :max 100 :speed 90)
    (:gestures
      (:holdable :target "#btn-raw" :step-var "n" :delta 1 :hold-delay-ms 150 :repeat-ms 75 :hold-rate 25)
      (:on-key :code "KeyR" :action "timeline-next" :hold-delay-ms 200 :repeat-ms 90))
  )`;
  const bytes = compileAstTextToBytecode(holdParityAst);
  assert(isAstBytecode(bytes), 'Compiled hold-button + hold-axis scene produces valid ASTB binary');
  const tsDecoded = decompileBytecodeToScene(bytes);
  const rt = createHeadlessPlayer(holdParityAst, '<svg xmlns="http://www.w3.org/2000/svg"><g id="btn-step"></g><g id="btn-raw"></g></svg>');
  const jsDecoded = rt.decodedScene;

  assert(
    Array.isArray(tsDecoded.skills) && tsDecoded.skills.length === 2 &&
    tsDecoded.skills[0].id === 'hold-button' &&
    tsDecoded.skills[1].id === 'hold-axis' &&
    JSON.stringify(tsDecoded.skills) === JSON.stringify(jsDecoded.skills),
    'TS and JS .astb decoders produce identical hold-button & hold-axis skill param parity'
  );
  assert(
    Array.isArray(tsDecoded.gestures) && tsDecoded.gestures.length === 2 &&
    tsDecoded.gestures[0].holdDelayMs === 150 &&
    tsDecoded.gestures[0].repeatMs === 75 &&
    tsDecoded.gestures[0].rate === 25 &&
    tsDecoded.gestures[1].holdDelayMs === 200 &&
    tsDecoded.gestures[1].repeatMs === 90 &&
    JSON.stringify(tsDecoded.gestures) === JSON.stringify(jsDecoded.gestures),
    'Explicit :hold-delay-ms, :repeat-ms, and :hold-rate fields round-trip identically through TS and JS .astb decoders'
  );
}

// 21. slide-deck Skill & Compiler (Synchronous Boot, Slide Stepping, Notes Toggle, Dot Jump, Zero-Alloc)
console.log('\n21. Testing slide-deck Skill & Starter Template Compiler:');
{
  const compiled = compileStarterTemplate('slide-deck');
  const rt = createHeadlessPlayer(compiled.astText, compiled.svgText, { skipDiskProfile: true });
  assert(
    rt.engine.vars.slide === 0 && !rt.engine.vars.showNotes,
    `slide-deck initializes synchronously at slide=0, showNotes=off (got ${rt.engine.vars.slide}, ${rt.engine.vars.showNotes})`
  );

  // Next button & ArrowRight advance slide
  rt.pointerDown('btn-next-slide');
  rt.pointerUp();
  assert(rt.engine.vars.slide === 1, `Clicking #btn-next-slide advances slide to 1 (got ${rt.engine.vars.slide})`);

  rt.keyDown('ArrowRight', 'ArrowRight');
  rt.keyUp('ArrowRight', 'ArrowRight');
  assert(rt.engine.vars.slide === 2, `Pressing ArrowRight advances slide to 2 (got ${rt.engine.vars.slide})`);

  // KeyN toggles speaker notes
  rt.keyDown('KeyN', 'n');
  rt.keyUp('KeyN', 'n');
  assert(Boolean(rt.engine.vars.showNotes) === true, `Pressing KeyN toggles showNotes on (got ${rt.engine.vars.showNotes})`);
  rt.pointerDown('btn-toggle-notes');
  rt.pointerUp();
  assert(Boolean(rt.engine.vars.showNotes) === false, `Clicking #btn-toggle-notes toggles showNotes back off (got ${rt.engine.vars.showNotes})`);

  // Home / End & dot jump (starter deck has 3 slides -> indices 0, 1, 2)
  rt.keyDown('Home', 'Home');
  rt.keyUp('Home', 'Home');
  assert(rt.engine.vars.slide === 0, `Pressing Home jumps back to slide=0 (got ${rt.engine.vars.slide})`);
  rt.keyDown('End', 'End');
  rt.keyUp('End', 'End');
  assert(rt.engine.vars.slide === 2, `Pressing End jumps to final slide=2 (got ${rt.engine.vars.slide})`);

  rt.pointerDown('slide-dot-1');
  rt.pointerUp();
  assert(rt.engine.vars.slide === 1, `Clicking .slide-dot #slide-dot-1 jumps directly to slide=1 (got ${rt.engine.vars.slide})`);
  assert(rt.getPostMountDomAllocs() === 0, `Zero post-mount DOM allocations in slide-deck (allocs=${rt.getPostMountDomAllocs()})`);
}

// 22. hotspot-diagram Skill & Compiler (Pin Click Inspection, Next/Prev Stepping, Reset)
console.log('\n22. Testing hotspot-diagram Skill & Starter Template Compiler:');
{
  const compiled = compileStarterTemplate('hotspot-diagram');
  const rt = createHeadlessPlayer(compiled.astText, compiled.svgText, { skipDiskProfile: true });
  assert(
    rt.engine.vars.activePin === 1,
    `hotspot-diagram initializes at 1-indexed activePin=1 (got ${rt.engine.vars.activePin})`
  );

  // Clicking hotspot-pin-2 sets activePin=2, activeTitle, activeDetail from data-* attrs
  rt.pointerDown('hotspot-pin-2');
  rt.pointerUp();
  assert(
    rt.engine.vars.activePin === 2 &&
    String(rt.engine.vars.activeTitle || '') !== 'Overview' &&
    String(rt.engine.vars.activeDetail || '').length > 0,
    `Clicking .hotspot-pin #hotspot-pin-2 updates activePin=2, activeTitle="${rt.engine.vars.activeTitle}"`
  );

  // Next / Prev pin buttons
  rt.pointerDown('btn-next-pin');
  rt.pointerUp();
  assert(rt.engine.vars.activePin === 3, `Clicking #btn-next-pin advances activePin to 3 (got ${rt.engine.vars.activePin})`);
  rt.pointerDown('btn-prev-pin');
  rt.pointerUp();
  assert(rt.engine.vars.activePin === 2, `Clicking #btn-prev-pin steps activePin back to 2 (got ${rt.engine.vars.activePin})`);

  // Reset pins
  rt.pointerDown('btn-reset-pins');
  rt.pointerUp();
  assert(rt.engine.vars.activePin === 1, `Clicking #btn-reset-pins resets activePin back to 1 (got ${rt.engine.vars.activePin})`);
  assert(rt.getPostMountDomAllocs() === 0, `Zero post-mount DOM allocations in hotspot-diagram (allocs=${rt.getPostMountDomAllocs()})`);
}

// 23. scenario-quiz Skill & Compiler (Single-Attempt Scoring Lock, Next Question Unlock, Reset)
console.log('\n23. Testing scenario-quiz Skill & Starter Template Compiler:');
{
  const compiled = compileStarterTemplate('scenario-quiz');
  const rt = createHeadlessPlayer(compiled.astText, compiled.svgText, { skipDiskProfile: true });
  assert(
    rt.engine.vars.qIndex === 0 && rt.engine.vars.score === 0 && rt.engine.vars.answered === 0,
    `scenario-quiz initializes cleanly (qIndex=${rt.engine.vars.qIndex}, score=${rt.engine.vars.score}, answered=${rt.engine.vars.answered})`
  );

  // Find a correct choice element on Q0 and a wrong choice element on Q1 from compiled SVG
  const correctQ0 = Array.from(rt.mockNodes.values()).find(
    (n: any) => String(n.id || '').startsWith('q-0-opt-') && n.matches('.choice-correct')
  );
  const wrongQ1 = Array.from(rt.mockNodes.values()).find(
    (n: any) => String(n.id || '').startsWith('q-1-opt-') && n.matches('.choice-wrong')
  );
  assert(Boolean(correctQ0 && wrongQ1), 'Compiled scenario-quiz SVG exposes .choice-correct (Q0) and .choice-wrong (Q1) targets');

  runConditional('scenario-quiz Q0 correct option click', Boolean(correctQ0), () => {
    // First click on correct option -> score increments to 1 and answered locks to 1
    rt.pointerDown(correctQ0.id);
    rt.pointerUp();
    assert(
      rt.engine.vars.score === 1 && rt.engine.vars.answered === 1 && String(rt.engine.vars.feedback || '').length > 0,
      `Clicking correct option #${correctQ0.id} sets score=1, answered=1, and populates feedback`
    );

    // Second click on same option MUST NOT double-increment score
    rt.pointerDown(correctQ0.id);
    rt.pointerUp();
    assert(
      rt.engine.vars.score === 1,
      `Re-clicking #${correctQ0.id} while answered=1 does NOT double-increment score (score=${rt.engine.vars.score})`
    );
  });

  // Next question advances qIndex to 1 and unlocks answered=0
  rt.pointerDown('btn-next-q');
  rt.pointerUp();
  assert(
    rt.engine.vars.qIndex === 1 && rt.engine.vars.answered === 0,
    `Clicking #btn-next-q advances to qIndex=1 and unlocks answered=0 (got qIndex=${rt.engine.vars.qIndex}, answered=${rt.engine.vars.answered})`
  );

  runConditional('scenario-quiz Q1 wrong option click', Boolean(wrongQ1), () => {
    // Clicking wrong option on Q1 keeps score=1 and locks answered=1
    rt.pointerDown(wrongQ1.id);
    rt.pointerUp();
    assert(
      rt.engine.vars.score === 1 && rt.engine.vars.answered === 1,
      `Clicking wrong option #${wrongQ1.id} keeps score=1 and locks answered=1 (got score=${rt.engine.vars.score}, answered=${rt.engine.vars.answered})`
    );
  });

  // Reset quiz restores all vars
  rt.pointerDown('btn-reset-quiz');
  rt.pointerUp();
  assert(
    rt.engine.vars.qIndex === 0 && rt.engine.vars.score === 0 && rt.engine.vars.answered === 0,
    `Clicking #btn-reset-quiz resets qIndex=0, score=0, answered=0`
  );
  assert(rt.getPostMountDomAllocs() === 0, `Zero post-mount DOM allocations in scenario-quiz (allocs=${rt.getPostMountDomAllocs()})`);
}

// 24. Canonical Skill Template Registry Completeness & Zero-JS Bytecode Parity
console.log('\n24. Testing Canonical 8-Template Registry & Compact Discovery Summary:');
{
  assert(SKILL_TEMPLATE_CATALOG.length === 8, `SKILL_TEMPLATE_CATALOG exposes all 8 canonical templates (got ${SKILL_TEMPLATE_CATALOG.length})`);
  for (const entry of SKILL_TEMPLATE_CATALOG) {
    const out = compileStarterTemplate(entry.kind);
    const bytes = compileAstTextToBytecode(out.astText, { svgMarkup: out.svgText });
    const hasInlineJs = /:expr\s+"[^"]*(?:var |function |=>|document\.|window\.)/i.test(out.astText);
    assert(
      isAstBytecode(bytes) && !hasInlineJs && out.astText.includes(`:use-skill "${entry.skill}"`),
      `Template "${entry.kind}" compiles to valid .astb (${bytes.length} B), declares (:use-skill "${entry.skill}"), and contains 0 inline JS`
    );
  }
  const summary = getSkillTemplateManifestSummary();
  const summaryBytes = Buffer.byteLength(JSON.stringify(summary), 'utf8');
  assert(
    summary.templates.length === 8 && summary.composableSkills.length >= 6 && summaryBytes < 8192,
    `WebMCP discovery summary lists 8 templates & ${summary.composableSkills.length} low-level skills in ${summaryBytes} bytes (< 8 KB)`
  );
}

// 25. Consolidated Gesture Power Bank (stepped-pager, toggle-var :on-val/:off-val, puzzle-grid, unified puzzle-* actions, createTapOrDragMode & MCP manifest)
console.log('\n25. Testing Consolidated Gesture Power Bank & MCP Manifest:');
{
  // 25a. Standalone stepped-pager & toggle-var :on-val / :off-val
  const powerAst = `(:scene
    :id "power-bank-demo"
    :type "Sim"
    :duration 10
    (:use-skill "stepped-pager" :var "step" :count 4 :prev-target "#btn-p" :next-target "#btn-n" :dot-target ".step-dot" :dot-attr "data-step")
    (:vars
      (:var :name "powerLevel" :val 0)
      (:var :name "modeTag" :val "eco"))
    (:gestures
      (:clickable :target "#btn-power" :action "toggle-var" :var "powerLevel" :on-val 10 :off-val 0)
      (:clickable :target "#btn-mode"  :action "toggle-var" :var "modeTag"    :on-val "turbo" :off-val "eco"))
  )`;
  const powerSvg = `<svg xmlns="http://www.w3.org/2000/svg">
    <g id="btn-p"></g><g id="btn-n"></g>
    <g id="dot-2" class="step-dot" data-step="2"></g>
    <g id="btn-power"></g><g id="btn-mode"></g>
  </svg>`;
  const rt = createHeadlessPlayer(powerAst, powerSvg, { loadArcade: true });

  // stepped-pager navigation + auto maxIndex from :count
  assert(rt.engine.vars.step === 0, `stepped-pager initializes :var "step" to 0 (got ${rt.engine.vars.step})`);
  rt.pointerDown('btn-n'); rt.pointerUp();
  assert(rt.engine.vars.step === 1, `stepped-pager next button steps to 1 (got ${rt.engine.vars.step})`);
  rt.keyDown('End', 'End'); rt.keyUp('End', 'End');
  assert(rt.engine.vars.step === 3, `stepped-pager auto-computes maxIndex=3 from :count 4 (got ${rt.engine.vars.step})`);
  rt.pointerDown('dot-2'); rt.pointerUp();
  assert(rt.engine.vars.step === 2, `stepped-pager dot click jumps directly to data-step=2 (got ${rt.engine.vars.step})`);

  // slide-deck inherits cleanly from stepped-pager
  const caps = rt.gestures.getCapabilities();
  const slideNode = caps.astSkillGraph.find((s: any) => s.id === 'slide-deck');
  const slideChain = slideNode?.chain || [];
  assert(
    slideChain.length === 2 && slideChain[0] === 'stepped-pager' && slideChain[1] === 'slide-deck',
    `slide-deck cleanly extends stepped-pager (chain=[${slideChain.join(' -> ')}])`
  );

  // toggle-var with custom numeric & string :on-val / :off-val
  rt.pointerDown('btn-power'); rt.pointerUp();
  assert(rt.engine.vars.powerLevel === 10, `toggle-var :on-val 10 :off-val 0 toggles 0 -> 10 (got ${rt.engine.vars.powerLevel})`);
  rt.pointerDown('btn-power'); rt.pointerUp();
  assert(rt.engine.vars.powerLevel === 0, `toggle-var :on-val 10 :off-val 0 toggles 10 -> 0 (got ${rt.engine.vars.powerLevel})`);
  rt.pointerDown('btn-mode'); rt.pointerUp();
  assert(rt.engine.vars.modeTag === 'turbo', `toggle-var :on-val "turbo" :off-val "eco" toggles eco -> turbo (got ${rt.engine.vars.modeTag})`);
  rt.pointerDown('btn-mode'); rt.pointerUp();
  assert(rt.engine.vars.modeTag === 'eco', `toggle-var :on-val "turbo" :off-val "eco" toggles turbo -> eco (got ${rt.engine.vars.modeTag})`);

  // MCP-style getPowerBankManifest() cleanly separates canonical skills from legacy aliases
  const manifest = rt.gestures.getPowerBankManifest();
  assert(
    manifest &&
    manifest.version === 'power-bank-v1' &&
    manifest.canonical.pagers.includes('stepped-pager') &&
    manifest.canonical.puzzles.includes('puzzle-grid') &&
    manifest.unifiedPuzzleActions.includes('puzzle-check') &&
    manifest.unifiedPuzzleActions.length === 8 &&
    manifest.legacyAliases.includes('stage-timeline') &&
    !manifest.canonical.timelines.includes('stage-timeline'),
    'getPowerBankManifest() exposes canonical Power Bank skills & 8 unified puzzle actions separate from legacy SWF aliases'
  );

  // Arcade runtime: puzzle-grid skill, unified puzzle-* actions & shared createTapOrDragMode factory
  const hasPuzzleGrid = caps.astSkillGraph.some((s: any) => s.id === 'puzzle-grid');
  const allUnifiedRegistered = manifest.unifiedPuzzleActions.every((a: string) => caps.universalActions.includes(a));
  assert(
    hasPuzzleGrid && allUnifiedRegistered && typeof rt.sandbox.ASTArcadeRuntime?.createTapOrDragMode === 'function',
    'ast-arcade-runtime registers puzzle-grid base skill, all 8 unified puzzle-* actions, and createTapOrDragMode factory'
  );
}

// 26. Generic interactive-map Skill & Canonical europe-map Cartridge
console.log('\n26. Testing Generic interactive-map Skill & europe-map Cartridge:');
{
  const europeAst = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/europe-map.ast'), 'utf8');
  const europeSvg = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/europe-map.svg'), 'utf8');

  // 26a. Disk profile boot (player-gestures.ast)
  const rt = createHeadlessPlayer(europeAst, europeSvg);
  const regions = [...rt.mockNodes.values()].filter((n: any) => n.matches('.map-region'));
  const pins = [...rt.mockNodes.values()].filter((n: any) => n.matches('.map-pin'));
  assert(regions.length === 45, `europe-map mounts all 45 European countries & territories (got ${regions.length})`);
  assert(pins.length === 5, `europe-map mounts 5 clickable microstate/island pins (got ${pins.length})`);

  // Hovering reads dynamic data-name via generic :hoverable :from-attr
  rt.hover('region-fr');
  assert(rt.engine.vars.mapHoverName === 'France', `hovering #region-fr populates mapHoverName="France" via :from-attr (got "${rt.engine.vars.mapHoverName}")`);
  rt.hover('pin-ad');
  assert(rt.engine.vars.mapHoverName === 'Andorra', `hovering #pin-ad populates mapHoverName="Andorra" (got "${rt.engine.vars.mapHoverName}")`);
  rt.hover(null);
  assert(rt.engine.vars.mapHoverName === '', `leaving hovered region resets mapHoverName to "" (got "${rt.engine.vars.mapHoverName}")`);

  // Clicking a country populates full Explore dossier, highlights stroke, and counts visited
  rt.pointerDown('region-fr'); rt.pointerUp();
  assert(
    rt.engine.vars.mapSelectedCode === 'FR' &&
    rt.engine.vars.mapSelectedName === 'France' &&
    rt.engine.vars.mapSelectedCapital === 'Paris' &&
    rt.engine.vars.mapSelectedCurrency.includes('Euro') &&
    rt.engine.vars.mapVisitedCount === 1 &&
    rt.engine.vars.mapFactLine1.length > 10 &&
    rt.mockNodes.get('region-fr')?.getAttribute('stroke') === '#fde047',
    `clicking #region-fr populates dossier (France / Paris / visited=1) & yellow selection stroke`
  );

  // Clicking microstate pin #pin-mt selects Malta and increments visited count
  rt.pointerDown('pin-mt'); rt.pointerUp();
  assert(
    rt.engine.vars.mapSelectedCode === 'MT' &&
    rt.engine.vars.mapSelectedName === 'Malta' &&
    rt.engine.vars.mapSelectedCapital === 'Valletta' &&
    rt.engine.vars.mapVisitedCount === 2,
    `clicking #pin-mt selects microstate Malta / Valletta (visited=${rt.engine.vars.mapVisitedCount})`
  );

  // Thematic layer switching repaints fills from data-color-0..3
  const frPolFill = rt.mockNodes.get('region-fr')?.getAttribute('fill');
  rt.pointerDown('btn-layer-2'); rt.pointerUp(); // EU & EFTA
  const frEuFill = rt.mockNodes.get('region-fr')?.getAttribute('fill');
  const chEuFill = rt.mockNodes.get('region-ch')?.getAttribute('fill');
  const gbEuFill = rt.mockNodes.get('region-gb')?.getAttribute('fill');
  assert(
    rt.engine.vars.mapLayer === 2 &&
    frEuFill === rt.mockNodes.get('region-fr')?.getAttribute('data-color-2') &&
    chEuFill === rt.mockNodes.get('region-ch')?.getAttribute('data-color-2') &&
    gbEuFill === rt.mockNodes.get('region-gb')?.getAttribute('data-color-2') &&
    frPolFill !== frEuFill &&
    frEuFill !== chEuFill &&
    chEuFill !== gbEuFill,
    `layer 2 (EU & EFTA) repaints distinct EU/EFTA/Non-EU fills (FR=${frEuFill}, CH=${chEuFill}, GB=${gbEuFill})`
  );
  rt.pointerDown('btn-layer-3'); rt.pointerUp(); // Eurozone
  const deEzFill = rt.mockNodes.get('region-de')?.getAttribute('fill');
  const plEzFill = rt.mockNodes.get('region-pl')?.getAttribute('fill');
  assert(
    rt.engine.vars.mapLayer === 3 &&
    deEzFill === rt.mockNodes.get('region-de')?.getAttribute('data-color-3') &&
    plEzFill === rt.mockNodes.get('region-pl')?.getAttribute('data-color-3') &&
    deEzFill !== plEzFill,
    `layer 3 (Eurozone) repaints distinct Eurozone vs National Currency fills (DE=${deEzFill}, PL=${plEzFill})`
  );

  // Zoom in & reset transform #map-viewport around selected country
  rt.pointerDown('btn-map-zoom-in'); rt.pointerUp();
  const zoomedTf = rt.mockNodes.get('map-viewport')?.getAttribute('transform') || '';
  assert(
    rt.engine.vars.mapZoom > 1 && zoomedTf.includes('translate(') && zoomedTf.includes('scale('),
    `zoom in updates mapZoom=${rt.engine.vars.mapZoom} and #map-viewport transform="${zoomedTf}"`
  );
  rt.pointerDown('btn-map-zoom-rst'); rt.pointerUp();
  assert(rt.engine.vars.mapZoom === 1, `zoom reset restores mapZoom=1 (got ${rt.engine.vars.mapZoom})`);

  // Keyboard ArrowRight cycles cleanly to next country alphabetically
  const beforeCycle = rt.engine.vars.mapSelectedCode;
  rt.keyDown('ArrowRight', 'ArrowRight'); rt.keyUp('ArrowRight', 'ArrowRight');
  assert(
    rt.engine.vars.mapSelectedCode !== beforeCycle && rt.engine.vars.mapVisitedCount === 3,
    `ArrowRight cycles country ${beforeCycle} -> ${rt.engine.vars.mapSelectedCode} (visited=${rt.engine.vars.mapVisitedCount})`
  );

  // Switch to Quiz mode, test style toggle, progressive hints, wrong click, correct click, next & restart
  rt.pointerDown('btn-mode-quiz'); rt.pointerUp();
  const promptName = String(rt.engine.vars.mapQuizPrompt || '').replace(/^Find:\s*/, '').trim();
  const activeTargetEl = regions.find((n: any) => n.getAttribute('data-name') === promptName);
  const activeTargetCode = String(activeTargetEl?.getAttribute('data-code') || '');
  assert(
    rt.engine.vars.mapMode === 1 &&
    activeTargetCode.length === 2 &&
    rt.engine.vars.mapQuizTotal === 10 &&
    String(rt.engine.vars.mapQuizPrompt).startsWith('Find: '),
    `entering Quiz mode starts 10-question round with target=${activeTargetCode} prompt="${rt.engine.vars.mapQuizPrompt}"`
  );

  // Switch quiz style to Capitals
  rt.pointerDown('btn-quiz-style'); rt.pointerUp();
  const expectedCapital = String(activeTargetEl?.getAttribute('data-capital') || '');
  assert(
    rt.engine.vars.mapQuizStyle === 1 && String(rt.engine.vars.mapQuizPrompt).includes(expectedCapital),
    `Capitals quiz style updates prompt to include "${expectedCapital}" (got "${rt.engine.vars.mapQuizPrompt}")`
  );

  // Progressive hints (2 stages)
  rt.pointerDown('btn-quiz-hint'); rt.pointerUp();
  const hint1 = String(rt.engine.vars.mapQuizFeedback || '');
  rt.pointerDown('btn-quiz-hint'); rt.pointerUp();
  const hint2 = String(rt.engine.vars.mapQuizFeedback || '');
  assert(
    rt.engine.vars.mapQuizHintLevel === 2 &&
    hint1.startsWith('Hint:') &&
    hint2.includes('gold') &&
    rt.mockNodes.get(`region-${activeTargetCode.toLowerCase()}`)?.getAttribute('fill') === '#f59e0b',
    `progressive hints advance cleanly ("${hint1}" -> "${hint2}") and highlight target in gold`
  );

  // Click a wrong country first, then the correct target country
  const wrongCode = activeTargetCode === 'FR' ? 'DE' : 'FR';
  rt.pointerDown(`region-${wrongCode.toLowerCase()}`); rt.pointerUp();
  assert(
    rt.engine.vars.mapQuizScore === 0 && String(rt.engine.vars.mapQuizFeedback).includes('Try again'),
    `wrong country click gives 2-line feedback ("${rt.engine.vars.mapFeedbackLine1}" / "${rt.engine.vars.mapFeedbackLine2}")`
  );
  rt.pointerDown(`region-${activeTargetCode.toLowerCase()}`); rt.pointerUp();
  assert(
    rt.engine.vars.mapQuizScore === 1 &&
    rt.engine.vars.mapQuizStreak === 1 &&
    rt.engine.vars.mapQuizIndex === 2 &&
    rt.mockNodes.get(`region-${activeTargetCode.toLowerCase()}`)?.getAttribute('fill') === '#10b981',
    `correct click scores point, increments streak=1, advances to Q2, and paints target emerald (#10b981)`
  );

  // Skip/Next question & Restart
  rt.pointerDown('btn-quiz-next'); rt.pointerUp();
  assert(
    rt.engine.vars.mapQuizIndex === 3 && rt.engine.vars.mapQuizStreak === 0,
    `skip/next question advances to Q3 and resets streak (got idx=${rt.engine.vars.mapQuizIndex})`
  );
  rt.pointerDown('btn-quiz-restart'); rt.pointerUp();
  assert(
    rt.engine.vars.mapQuizIndex === 1 && rt.engine.vars.mapQuizScore === 0 && rt.engine.vars.mapQuizStreak === 0,
    `quiz restart resets index/score/streak cleanly`
  );

  // Zero post-mount DOM allocations across all map interactions & 60 frames
  rt.tick(60);
  assert(
    rt.getPostMountDomAllocs() === 0,
    `europe-map incurs 0 post-mount DOM allocations across full explore + quiz + 60 ticks (got ${rt.getPostMountDomAllocs()})`
  );

  // 26b. Synchronous offline DEFAULT_SKILLS_AST parity (skipDiskProfile: true)
  const offlineRt = createHeadlessPlayer(europeAst, europeSvg, { skipDiskProfile: true });
  offlineRt.pointerDown('region-ie'); offlineRt.pointerUp();
  assert(
    offlineRt.engine.vars.mapSelectedName === 'Ireland' &&
    offlineRt.engine.vars.mapSelectedCapital === 'Dublin',
    `offline synchronous DEFAULT_SKILLS_AST boots interactive-map cleanly (Ireland / Dublin)`
  );
}

// 27. 150-in-1 Electronic Project Lab: True-to-Life Circuit Physics & Tactile Spring Gestures
console.log('\n27. Testing 150-in-1 Electronic Project Lab Real Circuit Physics & Gestures:');
{
  const labAst = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/electronic-project-lab.ast'), 'utf8');
  const labSvg = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/electronic-project-lab.svg'), 'utf8');
  const rt = createHeadlessPlayer(labAst, labSvg, { loadArcade: true });
  const lab = rt.engine.arcade?.circuitLabs?.get('lab_150');
  assert(Boolean(lab), 'electronic-project-lab mounts ASTCircuitLab runtime ("lab_150")');

  runConditional('ASTCircuitLab 150-in-1 physics & gestures', Boolean(lab), () => {
    // Switch to Freeform Sandbox (project index 10 = #11) for pure physics verification
    lab.selectProject(10, false);
    lab.clearWires();
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('acMode', 0);

    // 27a. LED Polarity Reversal (Forward = Green, Reversed = Red)
    lab.toggleWirePair('1', '23');
    lab.toggleWirePair('24', '25');
    lab.toggleWirePair('26', '2');
    rt.engine.setVar('morseDown', 0);
    rt.tick(5);
    assert(
      Number(rt.engine.vars.clLedGreen) === 0 && Number(rt.engine.vars.clLedRed) === 0,
      'LED stays OFF when Morse Key [M] is open'
    );
    rt.engine.setVar('morseDown', 1);
    rt.tick(6);
    assert(
      Number(rt.engine.vars.clLedGreen) > 0.5 && Number(rt.engine.vars.clLedRed) === 0,
      `Forward-biased LED (25+ to +9V, 26- to GND) lights GREEN only (green=${Number(rt.engine.vars.clLedGreen).toFixed(2)}, red=${Number(rt.engine.vars.clLedRed).toFixed(2)})`
    );

    // Reverse LED leads: 24->26, 25->2 -> Red LED conducts!
    lab.clearWires();
    lab.toggleWirePair('1', '23');
    lab.toggleWirePair('24', '26');
    lab.toggleWirePair('25', '2');
    rt.engine.setVar('morseDown', 1);
    rt.tick(6);
    assert(
      Number(rt.engine.vars.clLedRed) > 0.5 && Number(rt.engine.vars.clLedGreen) === 0,
      `Reverse-biased LED (26 to +9V, 25 to GND) lights RED only (red=${Number(rt.engine.vars.clLedRed).toFixed(2)}, green=${Number(rt.engine.vars.clLedGreen).toFixed(2)})`
    );
    rt.engine.setVar('morseDown', 0);

    // 27b. 1N4007 Silicon Diode One-Way Conduction & 0.7V Forward Drop + Live Hover Multimeter Probe
    lab.clearWires();
    lab.toggleWirePair('1', '13');
    lab.toggleWirePair('14', '25');
    lab.toggleWirePair('26', '2');
    // Add a dangling stub wire (19-20 open) to test KCL zero-current on open branch
    lab.toggleWirePair('14', '19');
    rt.tick(8);
    const v14Fwd = lab._termV[14];
    const stubWireI = Math.abs(lab._wireI[3] || 0);
    const mainWireI = Math.abs(lab._wireI[0] || 0);
    assert(
      Number(rt.engine.vars.clLedGreen) > 0.5 && v14Fwd > 7.5 && v14Fwd < 8.6,
      `1N4007 forward-biased conducts with ~0.7V silicon drop (V[14]=${v14Fwd.toFixed(2)}V, LED green=${Number(rt.engine.vars.clLedGreen).toFixed(2)})`
    );
    assert(
      mainWireI > 0.5 && stubWireI < 0.05,
      `KCL per-wire currents: live loop carries I=${mainWireI.toFixed(2)} while open stub carries I=${stubWireI.toFixed(3)}`
    );

    // Live Hover Multimeter Probe on spring #14
    rt.engine.setVar('clHoverTerm', '14');
    rt.tick(2);
    const probeInfo = String(rt.engine.vars.clHoverInfo || '');
    assert(
      probeInfo.includes('#14') && probeInfo.includes('V') && Number(rt.engine.vars.clProbeVolts) > 7.5,
      `Hovering spring #14 updates live multimeter probe ("${probeInfo}", ${rt.engine.vars.clProbeVolts}V)`
    );
    rt.engine.setVar('clHoverTerm', '');

    // Backspace key unclips the last jumper wire (14-19) via declarative circuit-undo-wire action
    const wiresBeforeUndo = lab.wires.length;
    rt.keyDown('Backspace', 'Backspace'); rt.keyUp('Backspace', 'Backspace');
    assert(
      lab.wires.length === wiresBeforeUndo - 1,
      `Backspace unclips last jumper wire (${wiresBeforeUndo} -> ${lab.wires.length})`
    );

    // Reverse 1N4007 diode: 1->14 (cathode), 13->25 (anode) -> blocks current completely!
    lab.clearWires();
    lab.toggleWirePair('1', '14');
    lab.toggleWirePair('13', '25');
    lab.toggleWirePair('26', '2');
    rt.tick(8);
    assert(
      Number(rt.engine.vars.clLedGreen) === 0 && Number(rt.engine.vars.clLedRed) === 0 && lab._termV[13] < 0.5,
      `Reversed 1N4007 blocks current completely (V[13]=${lab._termV[13].toFixed(2)}V, LED=0)`
    );

    // 27c. Real Transient 100µF Electrolytic Capacitor Charge & Discharge (Cap Fade recipe)
    lab.loadFreeformRecipe('cap-fade');
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('morseDown', 1);
    rt.tick(30); // Charge 100µF cap for 0.5s
    const vCapCharged = Number(rt.engine.vars.clCapVolts);
    const ledCharged = Number(rt.engine.vars.clLedGreen);
    assert(
      vCapCharged > 6.5 && ledCharged > 0.6,
      `100µF capacitor charges via Morse Key (Vcap=${vCapCharged.toFixed(2)}V, LED=${ledCharged.toFixed(2)})`
    );
    // Release key AND turn main power switch OFF -> stored charge still powers and smoothly fades LED!
    rt.engine.setVar('morseDown', 0);
    rt.engine.setVar('powerOn', 0);
    rt.tick(3);
    const vCapAfterRelease = Number(rt.engine.vars.clCapVolts);
    const ledStillGlowing = Number(rt.engine.vars.clLedGreen);
    rt.tick(45);
    const vCapLater = Number(rt.engine.vars.clCapVolts);
    assert(
      ledStillGlowing > 0.3 && vCapAfterRelease > 4.0 && vCapLater < vCapAfterRelease - 1.5,
      `Charged 100µF cap sustains LED even with power OFF and decays smoothly (${vCapAfterRelease.toFixed(2)}V -> ${vCapLater.toFixed(2)}V, glow=${ledStillGlowing.toFixed(2)})`
    );
    rt.engine.setVar('powerOn', 1);

    // 27d. Real 12V AC Rectifier + 100µF Filter Capacitor Smoothing (Project #04)
    lab.selectProject(3, false); // Project #04 AC Rectifier
    lab.clearWires();
    rt.engine.setVar('acMode', 1);
    // Stage 1: Raw AC 3-19, 20-4
    lab.toggleWirePair('3', '19');
    lab.toggleWirePair('20', '4');
    let minS1 = 99, maxS1 = -99;
    for (let k = 0; k < 45; k++) {
      rt.tick(1);
      const vp = lab._termV[19] - lab._termV[20];
      if (vp < minS1) minS1 = vp;
      if (vp > maxS1) maxS1 = vp;
    }
    assert(
      maxS1 > 8.0 && minS1 < -8.0,
      `AC Stage 1 swings real bipolar ±12V sine across Scope Probe (min=${minS1.toFixed(1)}V, max=${maxS1.toFixed(1)}V)`
    );
    // Stage 2: Half-Wave 1N4007 Rectifier 3-13, 14-19, 20-4
    lab.clearWires();
    lab.toggleWirePair('3', '13');
    lab.toggleWirePair('14', '19');
    lab.toggleWirePair('20', '4');
    let minS2 = 99, maxS2 = -99;
    for (let k = 0; k < 45; k++) {
      rt.tick(1);
      const vp = lab._termV[19] - lab._termV[20];
      if (vp < minS2) minS2 = vp;
      if (vp > maxS2) maxS2 = vp;
    }
    assert(
      maxS2 > 8.0 && minS2 > -0.5,
      `AC Stage 2 1N4007 rectifier clips negative half-cycle to ~0V (min=${minS2.toFixed(2)}V, max=${maxS2.toFixed(1)}V)`
    );
    // Stage 3: Add 100µF Filter Capacitor 19-17, 18-20 -> smooths DC ripple!
    lab.toggleWirePair('19', '17');
    lab.toggleWirePair('18', '20');
    rt.tick(45);
    let minS3 = 99, maxS3 = -99;
    for (let k = 0; k < 35; k++) {
      rt.tick(1);
      const vp = lab._termV[19] - lab._termV[20];
      if (vp < minS3) minS3 = vp;
      if (vp > maxS3) maxS3 = vp;
    }
    assert(
      minS3 > 6.0 && Number(rt.engine.vars.clCapVolts) > 7.0,
      `AC Stage 3 100µF cap smooths rectified AC into steady positive DC (min=${minS3.toFixed(1)}V, max=${maxS3.toFixed(1)}V, Vcap=${Number(rt.engine.vars.clCapVolts).toFixed(1)}V)`
    );
    rt.engine.setVar('acMode', 0);

    // 27e. Real NPN 2N3904 Base-Emitter Switching (Freeform npn-amp recipe)
    lab.selectProject(10, false);
    lab.loadFreeformRecipe('npn-amp');
    rt.engine.setVar('touchDown', 0);
    rt.tick(6);
    const ledNpnOff = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('touchDown', 1);
    rt.tick(6);
    const ledNpnOn = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('touchDown', 0);
    assert(
      ledNpnOff === 0 && ledNpnOn > 0.5,
      `2N3904 NPN transistor blocks when Base open (LED=${ledNpnOff}) and amplifies Collector-Emitter when Touch Pad biases Base (LED=${ledNpnOn.toFixed(2)})`
    );

    // 27f. Project #08 74HC86 Half-Adder & Project #10 LM741 Auto Night-Light
    lab.selectProject(7, false); // #08 74HC86 Half-Adder
    lab.autoWire();
    rt.engine.setVar('morseDown', 1);
    rt.engine.setVar('touchDown', 1);
    rt.tick(6);
    assert(
      String(rt.engine.vars.clStationName || '').includes('1+1 = 10₂'),
      `Project #08 74HC86 Half-Adder computes 1+1=10₂ CARRY ("${rt.engine.vars.clStationName}")`
    );
    rt.engine.setVar('morseDown', 0);
    rt.engine.setVar('touchDown', 0);

    lab.selectProject(9, false); // #10 LM741 Night-Light
    lab.autoWire();
    rt.engine.setVar('tuningKhz', 990); // Reference ~3.9V
    rt.engine.setVar('lightLevel', 10); // Dark -> LDR high resistance -> V(IN+) ~6.5V > Ref -> NIGHT ON
    rt.tick(6);
    const darkStation = String(rt.engine.vars.clStationName || '');
    const darkLed = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('lightLevel', 95); // Bright -> LDR low resistance -> V(IN+) ~2.2V < Ref -> DAY OFF
    rt.tick(6);
    const brightStation = String(rt.engine.vars.clStationName || '');
    const brightLed = Number(rt.engine.vars.clLedGreen);
    assert(
      darkStation.includes('NIGHT ON') && darkLed > 0.5 && brightStation.includes('DAY OFF') && brightLed < 0.2,
      `Project #10 LM741 real LDR voltage divider switches NIGHT ON in shade ("${darkStation}") & DAY OFF in light ("${brightStation}")`
    );

    // 27g. Short-Circuit Breaker Protection
    lab.toggleWirePair('1', '2');
    rt.tick(3);
    assert(Number(rt.engine.vars.clShort) === 1, 'Direct jumper 1–2 trips short-circuit breaker (clShort=1)');
    lab.undoLastWire();
    rt.tick(3);
    assert(Number(rt.engine.vars.clShort) === 0, 'Unclipping short resets breaker cleanly (clShort=0)');

    // 27i. Real NPN Collector-Emitter Supply on Project #03 (Theremin) & Project #06 (Touch Alarm)
    lab.selectProject(2, false); // #03 Light Theremin
    lab.autoWire();
    rt.engine.setVar('lightLevel', 75);
    rt.tick(6);
    const thereminIc = lab._lastIc;
    const thereminVspk = lab._termV[21] - lab._termV[22];
    assert(
      thereminIc > 0.1 && thereminVspk > 0.5 && Number(rt.engine.vars.clFreqHz) > 180,
      `Project #03 Theremin conducts real Collector-Emitter current through Speaker (Ic=${thereminIc.toFixed(2)}, Vspk=${thereminVspk.toFixed(2)}V, f=${rt.engine.vars.clFreqHz}Hz)`
    );
    // Unclip collector +9V wire (1-21) -> collector current & audio must drop to 0!
    lab.toggleWirePair('1', '21');
    rt.tick(4);
    assert(
      lab._lastIc < 0.01 && Number(rt.engine.vars.clFreqHz) === 0,
      `Unclipping Collector +9V (1-21) on Project #03 genuinely cuts Ic to 0 (Ic=${lab._lastIc.toFixed(3)}, f=${rt.engine.vars.clFreqHz})`
    );

    lab.selectProject(5, false); // #06 Touch Alarm
    lab.autoWire();
    rt.engine.setVar('touchDown', 0);
    rt.tick(4);
    const alarmArmedIc = lab._lastIc;
    const alarmArmedLed = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('touchDown', 1);
    rt.tick(6);
    const alarmOnIc = lab._lastIc;
    const alarmOnVspk = lab._termV[21] - lab._termV[22];
    const alarmOnLed = Number(rt.engine.vars.clLedGreen);
    assert(
      alarmArmedIc < 0.01 && alarmArmedLed === 0 && alarmOnIc > 0.1 && alarmOnVspk > 0.5 && alarmOnLed > 0.3 && String(rt.engine.vars.clStationName || '').includes('TRIGGERED'),
      `Project #06 Touch Alarm stays off when open (Ic=${alarmArmedIc.toFixed(2)}) and conducts real Ic through Speaker + LED when [T] held (Ic=${alarmOnIc.toFixed(2)}, Vspk=${alarmOnVspk.toFixed(2)}V, LED=${alarmOnLed.toFixed(2)})`
    );
    rt.engine.setVar('touchDown', 0);

    // 27j. Project #05 Real 100µF RC Relaxation Flasher (zero DC speaker short, real Cap charge & pulse!)
    lab.selectProject(4, false); // #05 LED Flasher
    lab.autoWire();
    lab._vCap = 0;
    lab._rcLatchOn = 0;
    rt.engine.setVar('tuningKhz', 1400); // Fast RC rate
    let sawChargingOff = false;
    let sawPulseOn = false;
    let maxCapV = 0;
    for (let k = 0; k < 120; k++) {
      rt.tick(1);
      const vc = Number(rt.engine.vars.clCapVolts);
      if (vc > maxCapV) maxCapV = vc;
      if (lab._lastIc < 0.01 && Number(rt.engine.vars.clLedGreen) === 0) sawChargingOff = true;
      if (lab._lastIc > 0.1 && Number(rt.engine.vars.clLedGreen) > 0.3) sawPulseOn = true;
    }
    assert(
      sawChargingOff && sawPulseOn && maxCapV > 4.5,
      `Project #05 RC Relaxation Flasher genuinely alternates OFF-charging (0 DC speaker short) & ON-flashing via 100µF Cap (maxVcap=${maxCapV.toFixed(2)}V)`
    );

    // 27k. Parallel Wire-Mesh KCL Current Division (two equal parallel paths split 50/50, open stub = 0)
    lab.selectProject(10, false); // Freeform
    lab.clearWires();
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('acMode', 0);
    // Two parallel 2-hop jumper paths from +9V (1) to LED+ (25): Path A = 1-19-25, Path B = 1-20-25, return 26-2, plus dangling stub 26-15
    lab.toggleWirePair('1', '19');  // idx 0
    lab.toggleWirePair('19', '25'); // idx 1
    lab.toggleWirePair('1', '20');  // idx 2
    lab.toggleWirePair('20', '25'); // idx 3
    lab.toggleWirePair('26', '2');  // idx 4
    lab.toggleWirePair('26', '15'); // idx 5 (open stub)
    rt.tick(8);
    const iBranchA = Math.abs(lab._wireI[0] || 0);
    const iBranchB = Math.abs(lab._wireI[2] || 0);
    const iReturn = Math.abs(lab._wireI[4] || 0);
    const iStub = Math.abs(lab._wireI[5] || 0);
    assert(
      iBranchA > 0.5 && iBranchB > 0.5 && Math.abs(iBranchA - iBranchB) < 0.12 && Math.abs((iBranchA + iBranchB) - iReturn) < 0.15 && iStub < 0.01,
      `Parallel wire-mesh KCL splits current 50/50 (branchA=${iBranchA.toFixed(2)}, branchB=${iBranchB.toFixed(2)}, return=${iReturn.toFixed(2)}, openStub=${iStub.toFixed(4)})`
    );

    // 27l. Project #07 NE555 Pin 4 RESET Pin + Zero-Lag 2-Wire Switches on Project #08
    lab.selectProject(6, false); // #07 NE555
    lab.autoWire();
    rt.tick(6);
    const ne555RunFreq = Number(rt.engine.vars.clFreqHz);
    lab.toggleWirePair('32', '36'); // Unclip RST->VCC
    lab.toggleWirePair('32', '2');  // Tie RST (Pin 4) -> GND!
    rt.tick(6);
    const ne555RstFreq = Number(rt.engine.vars.clFreqHz);
    assert(
      ne555RunFreq > 100 && ne555RstFreq === 0,
      `NE555 oscillates with Pin 4 RST tied HIGH (${ne555RunFreq}Hz) and halts when Pin 4 is grounded (${ne555RstFreq}Hz)`
    );

    lab.selectProject(7, false); // #08 74HC86 Half-Adder (real 2-wire switches 1-23/24-29 & 1-27/28-30)
    lab.autoWire();
    rt.engine.setVar('morseDown', 1);
    rt.engine.setVar('touchDown', 0);
    rt.tick(1); // Single tick -> verify zero 1-frame lag!
    assert(
      String(rt.engine.vars.clStationName || '').includes('1+0 = 01₂') && Number(rt.engine.vars.clLedGreen) > 0.5,
      `Project #08 2-wire Morse switch drives 74HC86 Pin 1 to +9V with zero lag (1+0=01₂, LED=${Number(rt.engine.vars.clLedGreen).toFixed(2)})`
    );
    rt.engine.setVar('morseDown', 0);

    // 27m. Lab v2 Upgrades: Scope HOLD/Timebase, Electron Flow, Morse Decoder, Fault-Finding, #16-#18, Wiring Code & Manual
    // Scope HOLD, Timebase & Vpp/Vdc/Hz telemetry
    lab.selectProject(6, false); // #07 NE555
    lab.autoWire();
    rt.engine.setVar('powerOn', 1);
    rt.tick(10);
    const scopeReadoutLive = String(rt.engine.vars.clScopeReadout || '');
    assert(
      scopeReadoutLive.includes('Vpp') && scopeReadoutLive.includes('Hz'),
      `CRT Scope computes live Vpp/Vdc/Hz telemetry readout ("${scopeReadoutLive}")`
    );
    const headBeforeHold = lab._scopeHead;
    lab.toggleScopeHold();
    rt.tick(8);
    assert(
      Number(rt.engine.vars.clScopeHold) === 1 && lab._scopeHead === headBeforeHold,
      `CRT Scope HOLD freezes ring buffer head (${headBeforeHold} === ${lab._scopeHead})`
    );
    lab.toggleScopeHold();
    const tb2 = lab.cycleScopeTimebase();
    const tb4 = lab.cycleScopeTimebase();
    const tb1 = lab.cycleScopeTimebase();
    assert(
      tb2 === 2 && tb4 === 4 && tb1 === 1 && Number(rt.engine.vars.clScopeTimebase) === 1,
      `CRT Scope Timebase cycles cleanly 1x -> 2x -> 4x -> 1x (${tb2}, ${tb4}, ${tb1})`
    );

    // Conventional vs Electron Flow toggle
    const flowOn = lab.toggleFlowMode();
    assert(flowOn === 1 && Number(rt.engine.vars.clFlowMode) === 1, 'Flow toggle switches to Electron Flow (clFlowMode=1)');
    lab.toggleFlowMode();
    assert(Number(rt.engine.vars.clFlowMode) === 0, 'Flow toggle returns to Conventional Current (clFlowMode=0)');

    // Live Morse Decoder on #02 (key '...' -> 'S')
    lab.selectProject(1, false); // #02 Morse Code Keyer
    lab.autoWire();
    rt.engine.setVar('powerOn', 1);
    for (let dot = 0; dot < 3; dot++) {
      rt.engine.setVar('morseDown', 1);
      rt.tick(6); // ~100ms dot (< 240ms threshold)
      rt.engine.setVar('morseDown', 0);
      rt.tick(6); // ~100ms inter-symbol gap
    }
    rt.tick(30); // ~500ms inter-character gap (>= 420ms) commits letter
    assert(
      String(rt.engine.vars.clMorseText || '').includes('S') && String(rt.engine.vars.clAuxHud || '').includes('MORSE'),
      `Live Morse Decoder decodes "..." -> "S" into clMorseText ("${rt.engine.vars.clMorseText}") and Bay C Aux HUD`
    );

    // Fault-Finding Challenge + Clue + Repair
    lab.selectProject(0, false); // #01 Basic LED
    const faultRes = lab.toggleFaultMode();
    assert(
      faultRes.active && Number(rt.engine.vars.clFaultActive) === 1 && Number(rt.engine.vars.clCircuitReady) === 0,
      `Fault-Finding Mode plants a real fault on #01 (kind=${faultRes.kind}, ready=${rt.engine.vars.clCircuitReady})`
    );
    assert(lab.giveFaultClue() === true && lab._faultClueShown === 1, 'Fault diagnostic clue reveals hint');
    // Repair by restoring all required project wires
    const proj1 = lab.projects[0];
    for (const pair of proj1.wires) {
      const k = lab._wireKey(pair[0], pair[1]);
      if (!lab.wireSet.has(k)) lab.toggleWirePair(pair[0], pair[1]);
    }
    assert(
      Number(rt.engine.vars.clFaultActive) === 0 && Number(rt.engine.vars.clFaultsFixed) >= 1,
      `Repairing the missing jumper resolves Fault Challenge (faultsFixed=${rt.engine.vars.clFaultsFixed})`
    );

    // Project #16: 74HC00 1-Bit SR Memory Latch
    lab.selectProject(15, false); // #16 sr-latch
    lab.autoWire();
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('morseDown', 1);
    rt.engine.setVar('touchDown', 0);
    rt.tick(3); // SET Q=1
    rt.engine.setVar('morseDown', 0);
    rt.tick(5); // Release SET -> Q must remain latched HIGH!
    const latchedQ = Number(rt.engine.vars.clLatchQ);
    const latchedLed = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('touchDown', 1);
    rt.tick(3); // RESET Q=0
    rt.engine.setVar('touchDown', 0);
    rt.tick(3);
    const resetQ = Number(rt.engine.vars.clLatchQ);
    assert(
      latchedQ === 1 && latchedLed > 0.5 && resetQ === 0,
      `Project #16 74HC00 SR Latch remembers Q=1 after [M] released (Q=${latchedQ}, LED=${latchedLed.toFixed(2)}) and clears to Q=0 on [T] (Q=${resetQ})`
    );

    // Project #17: NPN Dark-Activated Automatic Streetlight
    lab.selectProject(16, false); // #17 dark-lamp
    lab.autoWire();
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('lightLevel', 95);
    rt.tick(6);
    const dayLed = Number(rt.engine.vars.clLedGreen);
    rt.engine.setVar('lightLevel', 5);
    rt.tick(6);
    const nightLed = Number(rt.engine.vars.clLedGreen);
    assert(
      dayLed < 0.25 && nightLed > 0.45,
      `Project #17 Dark-Activated Streetlight stays dim in daylight (${dayLed.toFixed(2)}) and lights up in darkness (${nightLed.toFixed(2)})`
    );

    // Project #18: NE555 Pin-5 Control-Voltage Light Siren
    lab.selectProject(17, false); // #18 ne555-siren
    lab.autoWire();
    rt.engine.setVar('powerOn', 1);
    rt.engine.setVar('lightLevel', 15);
    rt.tick(6);
    const sirenDarkHz = Number(rt.engine.vars.clFreqHz);
    rt.engine.setVar('lightLevel', 90);
    rt.tick(6);
    const sirenBrightHz = Number(rt.engine.vars.clFreqHz);
    assert(
      sirenDarkHz > 50 && sirenBrightHz > 50 && Math.abs(sirenBrightHz - sirenDarkHz) > 30,
      `Project #18 NE555 Pin-5 CTL LDR modulates siren pitch with light (dark=${sirenDarkHz}Hz, bright=${sirenBrightHz}Hz)`
    );

    // Shareable Wiring Code Export / Import round-trip + Project Manual toggle
    const exportedCode = lab.exportWiringCode();
    const expectedWireCount = lab.wires.length;
    lab.clearWires();
    assert(lab.wires.length === 0, 'clearWires empties board before Wiring Code import');
    const importedOk = lab.importWiringCode(exportedCode);
    assert(
      importedOk && lab.wires.length === expectedWireCount && lab.activeIcId === 'ne555',
      `Wiring Code round-trip ("${exportedCode}") restores ${lab.wires.length}/${expectedWireCount} wires and IC (${lab.activeIcId})`
    );
    lab.toggleManual(1);
    assert(Number(rt.engine.vars.clManualOpen) === 1, 'Project Manual overlay opens via toggleManual(1)');
    lab.toggleManual(0);
    assert(Number(rt.engine.vars.clManualOpen) === 0, 'Project Manual overlay closes via toggleManual(0)');

    // 27h. Zero post-mount DOM allocations over 60 continuous real-time physics ticks
    const allocsBefore = rt.getPostMountDomAllocs();
    rt.tick(60);
    const allocsDelta = rt.getPostMountDomAllocs() - allocsBefore;
    assert(
      allocsDelta === 0,
      `Zero DOM allocations during 60 continuous real-time circuit physics ticks (delta=${allocsDelta})`
    );
  });
}

// =============================================================================
// 28. Pure Declarative Gesture VM Audit: Zero Direct Listeners in Arcade Runtime
// =============================================================================
console.log('\n28. Pure Declarative Gesture VM (Custom Map Viewport, TileGrid & BrickBuilder):');
{
  for (const arcadeFile of [
    'ast-arcade-runtime.js',
    'ast-arcade-crossword.js',
    'ast-arcade-match.js',
    'ast-arcade-circuit-topology.js',
    'ast-arcade-circuit-solver.js',
    'ast-arcade-circuit.js',
    'ast-arcade-brick.js',
  ]) {
    const arcadeSrc = fs.readFileSync(path.resolve(process.cwd(), 'static/player', arcadeFile), 'utf-8');
    assert(
      !arcadeSrc.includes('addEventListener(') && !arcadeSrc.includes('removeEventListener('),
      `static/player/${arcadeFile} contains 0 direct addEventListener/removeEventListener calls`
    );
  }

  // 28a. interactive-map honors custom :viewport-target, :region-target, :pin-target
  const customMapAst = `
    (:scene :id "test-custom-atlas" :title "Custom Atlas" :duration 0 :type "App"
      (:use-skill "interactive-map"
        :region-target ".atlas-region"
        :pin-target ".atlas-pin"
        :viewport-target "#atlas-vp"
        :quiz-count 2)
      (:vars)
      (:bindings)
      (:gestures))
  `;
  const customMapSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480">
      <g id="atlas-vp" data-base-tx="10" data-base-ty="20" data-base-scale="0.5" data-box-cx="250" data-box-cy="240" data-map-cx="500" data-map-cy="350">
        <path id="reg-aa" class="atlas-region" data-code="AA" data-name="Atlantis" data-capital="Poseidia" data-group="West" data-cx="400" data-cy="300" data-color-0="#3b82f6" />
        <circle id="pin-bb" class="atlas-pin" data-for="AA" data-name="Atlantis Pin" cx="400" cy="300" r="6" />
      </g>
      <g id="btn-map-zoom-in"></g>
    </svg>
  `;
  const mapRt = createHeadlessPlayer(customMapAst, customMapSvg);
  mapRt.pointerDown('reg-aa');
  assert(
    mapRt.engine.vars.mapSelectedName === 'Atlantis' && Number(mapRt.engine.vars.mapTotalCount) === 1,
    `interactive-map honors custom :region-target ".atlas-region" (selected="${mapRt.engine.vars.mapSelectedName}")`
  );
  mapRt.pointerDown('btn-map-zoom-in');
  const vpTransform = mapRt.mockNodes.get('atlas-vp')?.getAttribute('transform') || '';
  assert(
    Number(mapRt.engine.vars.mapZoom) > 1.0 && vpTransform.includes('scale('),
    `interactive-map honors custom :viewport-target "#atlas-vp" on zoom (transform="${vpTransform}")`
  );

  // 28b. ASTTileGrid interactive cells route clicks through declarative grid-toggle gesture
  const gridAst = `
    (:scene :id "test-tile-grid" :title "Tile Grid" :duration 0 :type "App"
      (:grid :id "life" :target "#grid-root" :cols 3 :rows 3 :cell-w 20 :cell-h 20 :interactive true)
      (:vars)
      (:bindings)
      (:gestures))
  `;
  const gridSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480"><g id="grid-root"></g></svg>`;
  const gridRt = createHeadlessPlayer(gridAst, gridSvg, { loadArcade: true });
  const gridObj = gridRt.engine.arcade?.grids?.get('life');
  const gridRoot = gridRt.mockNodes.get('grid-root');
  const cell11 = gridObj?.nodes?.[1 * 3 + 1] || gridRoot?.children?.find((c: any) => c.getAttribute('data-col') === '1' && c.getAttribute('data-row') === '1');
  assert(Boolean(gridObj && cell11), `ASTTileGrid mounts interactive SVG cells without direct listeners (grid=${Boolean(gridObj)}, nodes=${gridObj?.nodes?.length || 0})`);
  runConditional('ASTTileGrid declarative pointer toggle', Boolean(gridObj && cell11), () => {
    assert(gridObj.getCell(1, 1) === 0, 'ASTTileGrid cell (1,1) starts at state 0');
    gridRt.gestures.handlePointerDown({
      target: cell11,
      button: 0,
      clientX: 30,
      clientY: 30,
      pointerId: 1,
      preventDefault() {},
      stopPropagation() {},
    });
    assert(gridObj.getCell(1, 1) === 1, 'ASTTileGrid cell (1,1) toggles to 1 via declarative site-gestures grid-toggle');
  });

  // 28c. ASTBrickBuilder hover, leave & contextmenu route through declarative site-gestures
  const brickAst = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/modular-bricks.ast'), 'utf-8');
  const brickSvg = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/modular-bricks.svg'), 'utf-8');
  const brickRt = createHeadlessPlayer(brickAst, brickSvg, { loadArcade: true });
  const bb = brickRt.engine.arcade?.getBrickBuilder?.('brick_studio');
  const bbRoot = brickRt.mockNodes.get('brick-builder-root');
  assert(Boolean(bb && bbRoot && bb.bricks.length > 0), `ASTBrickBuilder mounts canonical modular-bricks preset via declarative skill (bricks=${bb?.bricks?.length || 0})`);
  runConditional('ASTBrickBuilder declarative hover/leave/contextmenu', Boolean(bb && bbRoot), () => {
    // Provide identity screen CTM on targetGroup for headless coordinate conversion
    bbRoot.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; } });
    // Hover over hit surface at baseplate center (originX, originY) triggers declarative brick-hover
    brickRt.gestures.handlePointerMove({
      target: bb._hitSurface || bbRoot,
      clientX: bb.originX,
      clientY: bb.originY,
      pointerId: 1,
    });
    assert(bb.hoverCell !== null, 'ASTBrickBuilder updates ghost hoverCell via declarative :hoverable brick-hover');
    // Leaving stage triggers declarative brick-leave
    brickRt.gestures.handlePointerLeave({ pointerId: 1 });
    assert(bb.hoverCell === null, 'ASTBrickBuilder clears ghost hoverCell via declarative :leave-action brick-leave');
    // Context menu on empty surface rotates piece; context menu on brick removes it
    const rotBefore = bb.pieceRot;
    let prevented = false;
    brickRt.gestures.handleContextMenu({
      target: bb._hitSurface || bbRoot,
      clientX: bb.originX,
      clientY: bb.originY,
      preventDefault() { prevented = true; },
    });
    assert(prevented && bb.pieceRot !== rotBefore, 'ASTBrickBuilder right-click on baseplate rotates piece via declarative :on-context brick-context');
    const countBefore = bb.bricks.length;
    const firstBrickNode = bb._bricksGroup?.children?.[0];
    brickRt.gestures.handleContextMenu({
      target: firstBrickNode || bbRoot,
      clientX: bb.originX,
      clientY: bb.originY,
      preventDefault() {},
    });
    assert(bb.bricks.length === countBefore - 1, 'ASTBrickBuilder right-click on placed brick removes it via declarative :on-context brick-context');
  });
}

// 29. Phase 1 Interactive Map Template, CSV Parser, BYO-SVG Sanitizer & WebMCP Tool Bus
async function runAsyncSuites(): Promise<void> {
  console.log('\n29. Testing Interactive Map Template, BYO-SVG Compiler, CSV Merge & Live Playback:');
  // 29a. Starter 7-Continent World Atlas compiles & boots live in headless Lumina Player
  const starterOut = compileStarterTemplate('interactive-map');
  const starterBytes = compileAstTextToBytecode(starterOut.astText, { svgMarkup: starterOut.svgText });
  assert(
    isAstBytecode(starterBytes) && starterOut.astText.includes('(:use-skill "interactive-map"'),
    `interactive-map starter compiles to valid .astb (${starterBytes.length} B) with (:use-skill "interactive-map")`
  );
  const starterRt = createHeadlessPlayer(starterOut.astText, starterOut.svgText);
  const euEl = starterRt.mockNodes.get('region-eu');
  const afEl = starterRt.mockNodes.get('region-af');
  const vpEl = starterRt.mockNodes.get('map-viewport');
  assert(
    Boolean(euEl && afEl && vpEl && vpEl.getAttribute('data-base-scale')),
    'World Atlas starter mounts #region-eu, #region-af, and framed #map-viewport with data-base-scale'
  );
  starterRt.pointerDown('region-af');
  starterRt.pointerUp();
  assert(
    starterRt.engine.vars.mapSelectedCode === 'AF' && starterRt.engine.vars.mapSelectedName === 'Africa',
    `Clicking #region-af updates mapSelectedCode="AF" & mapSelectedName="Africa" (got ${starterRt.engine.vars.mapSelectedCode} / ${starterRt.engine.vars.mapSelectedName})`
  );
  starterRt.pointerDown('btn-layer-1');
  starterRt.pointerUp();
  assert(
    starterRt.engine.vars.mapLayer === 1,
    `Clicking #btn-layer-1 switches active thematic layer to 1 (got ${starterRt.engine.vars.mapLayer})`
  );
  const zoomBefore = Number(starterRt.engine.vars.mapZoom || 1);
  starterRt.pointerDown('btn-map-zoom-in');
  starterRt.pointerUp();
  assert(
    Number(starterRt.engine.vars.mapZoom) > zoomBefore,
    `Clicking #btn-map-zoom-in increases mapZoom (${zoomBefore} -> ${starterRt.engine.vars.mapZoom})`
  );
  starterRt.pointerDown('btn-mode-quiz');
  starterRt.pointerUp();
  assert(
    starterRt.engine.vars.mapMode === 1 &&
      starterRt.engine.vars.mapQuizTotal === 7 &&
      String(starterRt.engine.vars.mapQuizPrompt || '').startsWith('Find: '),
    `Quiz mode activates declaratively (total=${starterRt.engine.vars.mapQuizTotal}, prompt="${starterRt.engine.vars.mapQuizPrompt}")`
  );

  // 29b. CSV (RFC-4180 quoted commas + header) & pipe-delimited parsing
  const csvSample = [
    'code,name,capital,group,fact,population,area',
    'NORTH,"Northern Highlands, Sector 1",Cairn Peak,Alpine,"Glacial ridge, cold winds",120k,4500 km2',
    'SOUTH,Southern Plains,Riverford,Lowland,Fertile alluvial farming valley,2.4M,9200 km2',
    'EAST,Eastern Coast,Harbour Bay,Coastal,Deep-water tidal port,890k,3100 km2',
  ].join('\n');
  const parsedCsv = parseInteractiveMapCsv(csvSample);
  assert(
    parsedCsv.length === 3 &&
      parsedCsv[0].code === 'NORTH' &&
      parsedCsv[0].name === 'Northern Highlands, Sector 1' &&
      parsedCsv[0].fact === 'Glacial ridge, cold winds' &&
      parsedCsv[2].capital === 'Harbour Bay',
    `parseInteractiveMapCsv parses RFC-4180 CSV with headers & quoted commas cleanly (${parsedCsv.length} rows)`
  );

  const pipeSample = [
    'ENG | England | London | Britain | Largest constituent nation',
    'SCO | Scotland | Edinburgh | Britain | Home to the Highlands and lochs',
  ].join('\n');
  const parsedPipe = parseInteractiveMapCsv(pipeSample);
  assert(
    parsedPipe.length === 2 && parsedPipe[1].code === 'SCO' && parsedPipe[1].capital === 'Edinburgh',
    `parseInteractiveMapCsv parses pipe-delimited rows cleanly (${parsedPipe.length} rows)`
  );

  // 29c. Bring-Your-Own-SVG (BYO-SVG) XSS Sanitization + Auto-Centroid + CSV Merge + Live Playback
  const hostileByoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" onload="alert('xss')">
    <script>window.pwned = true;</script>
    <foreignObject width="100" height="100"><div xmlns="http://www.w3.org/1999/xhtml">evil</div></foreignObject>
    <rect id="bg-backdrop" x="0" y="0" width="400" height="200" fill="#112233"/>
    <path id="north" d="M 20 20 L 180 20 L 180 90 L 20 90 Z" fill="#64748b" onclick="steal()"/>
    <polygon id="south" points="20,110 180,110 180,185 20,185" fill="#64748b"/>
    <rect id="east" x="210" y="30" width="160" height="145" rx="6" fill="#64748b"/>
  </svg>`;

  const inspection = inspectByoSvgRegions(hostileByoSvg);
  assert(
    inspection.regions.length === 3 && inspection.strippedUnsafeCount >= 3,
    `inspectByoSvgRegions skips full-canvas backdrop, detects 3 shapes (${inspection.regions.map((r) => r.id).join(', ')}), and strips ${inspection.strippedUnsafeCount} unsafe construct(s)`
  );

  const byoCompiled = compileInteractiveMapCartridge({
    kind: 'interactive-map',
    title: 'Custom Regional Atlas',
    stage: 'KS3 Geography',
    customSvg: hostileByoSvg,
    regions: parsedCsv,
  });

  const hasUnsafeSvg = /<script|<foreignObject|\bon\w+\s*=|javascript:/i.test(byoCompiled.svgText);
  assert(
    !hasUnsafeSvg,
    'Compiled BYO-SVG output contains 0 <script>, 0 <foreignObject>, 0 on* event handlers, and 0 javascript: URIs'
  );
  assert(
    byoCompiled.svgText.includes('id="north"') &&
      byoCompiled.svgText.includes('class="map-region"') &&
      byoCompiled.svgText.includes('data-cx="100"') &&
      byoCompiled.svgText.includes('data-cy="55"') &&
      byoCompiled.svgText.includes('data-capital="Cairn Peak"'),
    'Compiled BYO-SVG preserves element IDs, merges CSV metadata, injects .map-region class, and computes exact centroid (100, 55) for #north'
  );

  const byoBytes = compileAstTextToBytecode(byoCompiled.astText, { svgMarkup: byoCompiled.svgText });
  assert(isAstBytecode(byoBytes), `Compiled BYO-SVG atlas encodes to valid .astb (${byoBytes.length} B)`);

  const byoRt = createHeadlessPlayer(byoCompiled.astText, byoCompiled.svgText);
  byoRt.pointerDown('north');
  byoRt.pointerUp();
  assert(
    byoRt.engine.vars.mapSelectedCode === 'NORTH' &&
      byoRt.engine.vars.mapSelectedCapital === 'Cairn Peak' &&
      byoRt.engine.vars.mapSelectedGroup === 'Alpine',
    `Live BYO-SVG atlas responds to #north click with merged CSV metadata (${byoRt.engine.vars.mapSelectedCode} · ${byoRt.engine.vars.mapSelectedCapital} · ${byoRt.engine.vars.mapSelectedGroup})`
  );

  // 29d. Hypervisor Nano MCP Tool Bus (`build_from_template` with kind: 'interactive-map')
  const toolRes = await invokeNanoTool({
    tool: 'build_from_template',
    args: {
      kind: 'interactive-map',
      title: 'WebMCP BYO Atlas',
      stage: 'Geography',
      customSvg: hostileByoSvg,
      csvData: csvSample,
    },
  });
  assert(
    toolRes.ok && Boolean(toolRes.compiled) && Boolean(toolRes.svgText?.includes('id="east"')),
    `Hypervisor build_from_template compiles BYO-SVG + csvData into an interactive-map cartridge (${toolRes.summary})`
  );

  // 29e. BYO-SVG Point Discovery, Parent <g> Label Inheritance, Visual-Only Exclusion & Batch CSV Rename
  const groupedAfricaSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
    <g id="ma" inkscape:label="Morocco">
      <path id="path101" d="M 100 100 L 260 100 L 260 220 L 100 220 Z" fill="#0ea5e9"/>
    </g>
    <path id="eg" d="M 620 110 L 790 110 L 790 250 L 620 250 Z" fill="#10b981"/>
    <path id="speckle1" d="M 10 10 L 14 10 L 14 14 L 10 14 Z" fill="#94a3b8"/>
  </svg>`;

  const builtPts = buildRegionsFromByoSvg(groupedAfricaSvg);
  assert(
    builtPts.inspection.regions.length === 3 &&
      builtPts.inspection.regions[0].name === 'Morocco' &&
      builtPts.inspection.regions[0].parentGroupId === 'ma' &&
      builtPts.inspection.regions[2].areaPct < 0.05,
    `buildRegionsFromByoSvg inherits parent <g> label "Morocco" and flags tiny speckle (${builtPts.inspection.regions[2].areaPct}% area)`
  );

  // Exclude the tiny speckle and batch-rename #eg -> Egypt via CSV merge
  builtPts.regions[2].excluded = true;
  const mergedRename = mergeCsvIntoSvgRegions(
    builtPts.regions,
    parseInteractiveMapCsv('eg | Egypt | Cairo | North Africa | Home of the Nile Delta and Giza')
  );
  assert(
    mergedRename.matchedCount === 1 &&
      mergedRename.regions[1].name === 'Egypt' &&
      mergedRename.regions[1].capital === 'Cairo' &&
      mergedRename.regions[2].excluded === true,
    `mergeCsvIntoSvgRegions renames #eg -> Egypt while preserving shapeIndex and excluded visual-only flag`
  );

  const renamedCompiled = compileInteractiveMapCartridge({
    kind: 'interactive-map',
    title: 'Africa Renamed Atlas',
    stage: 'KS2 Geography',
    customSvg: groupedAfricaSvg,
    regions: mergedRename.regions,
  });
  const renamedRt = createHeadlessPlayer(renamedCompiled.astText, renamedCompiled.svgText);
  renamedRt.pointerDown('eg');
  renamedRt.pointerUp();
  const speckleNode = renamedRt.mockNodes.get('speckle1');
  assert(
    Number(renamedRt.engine.vars.mapTotalCount) === 2 &&
      renamedRt.engine.vars.mapSelectedName === 'Egypt' &&
      renamedRt.engine.vars.mapSelectedCapital === 'Cairo' &&
      Boolean(speckleNode && speckleNode.getAttribute('pointer-events') === 'none' && !(speckleNode.getAttribute('class') || '').includes('map-region')),
    `Excluded speckle stays visual-only (pointer-events="none"), mapTotalCount=2, and clicking #eg selects renamed "Egypt" / "Cairo"`
  );

  // 30. Phase 2 BYO-SVG Diagrams + Custom Pin/Zone Placement (`hotspot-diagram` & `drag-match`)
  console.log('\n30. Testing Phase 2 BYO-SVG Diagrams & Pin/Zone Placement (Hotspot + Drag-Match):');
  {
    const hostileDiagramSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" onload="evil()">
      <script>alert('xss')</script>
      <foreignObject width="50" height="50"><div>bad</div></foreignObject>
      <ellipse id="cell-membrane" cx="150" cy="100" rx="130" ry="82" fill="#0f2942" stroke="#38bdf8" stroke-width="3" onclick="bad()"/>
      <circle id="nucleus" cx="110" cy="95" r="32" fill="#7c3aed"/>
      <rect id="vacuole" x="165" y="70" width="70" height="52" rx="14" fill="#0d9488"/>
    </svg>`;

    // 30a. Hotspot diagram with BYO-SVG + custom pin coordinates
    const hotOut = compileHotspotDiagramCartridge({
      kind: 'hotspot-diagram',
      title: 'Plant Cell Inspector',
      stage: 'KS3 Biology',
      customSvg: hostileDiagramSvg,
      pins: [
        { label: 'Nucleus', tag: 'DNA', detail: 'Controls cell activity and stores genetic instructions.', x: 165, y: 185 },
        { label: 'Vacuole', tag: 'SAP', detail: 'Maintains turgor pressure inside the plant cell.', x: 315, y: 210 },
      ],
    });
    const hotHasUnsafe = /<script|<foreignObject|\bon\w+\s*=|javascript:/i.test(hotOut.svgText);
    assert(!hotHasUnsafe, 'BYO-SVG hotspot-diagram strips all <script>, <foreignObject>, and on* handlers');
    assert(
      hotOut.svgText.includes('id="hot-custom-svg-clip"') &&
        hotOut.svgText.includes('pointer-events="none"') &&
        hotOut.svgText.includes('cx="165" cy="185"') &&
        hotOut.svgText.includes('cx="315" cy="210"') &&
        hotOut.stats.includes('BYO-SVG'),
      'BYO-SVG hotspot-diagram frames custom SVG non-interactively and places pins at exact (165,185) & (315,210)'
    );
    const hotBytes = compileAstTextToBytecode(hotOut.astText, { svgMarkup: hotOut.svgText });
    assert(isAstBytecode(hotBytes), `BYO-SVG hotspot-diagram compiles cleanly to .astb (${hotBytes.length} B)`);
    const hotRt = createHeadlessPlayer(hotOut.astText, hotOut.svgText);
    hotRt.pointerDown('hotspot-pin-2');
    hotRt.pointerUp();
    assert(
      Number(hotRt.engine.vars.activePin) === 2,
      `Live BYO-SVG hotspot-diagram selects Pin 2 on click (activePin=${hotRt.engine.vars.activePin})`
    );

    // 30b. Drag-bucket with BYO-SVG + custom click-placed zone coordinates
    const dragOut = compileDragMatchCartridge({
      kind: 'drag-bucket',
      title: 'Label the Plant Cell',
      stage: 'KS3 Biology',
      instantCheck: true,
      customSvg: hostileDiagramSvg,
      zones: [
        { id: 'z-nuc', label: 'Nucleus', accept: 'nuc', x: 220, y: 150, color: '#a78bfa' },
        { id: 'z-vac', label: 'Vacuole', accept: 'vac', x: 560, y: 185, color: '#10b981' },
      ],
      items: [
        { id: 'it-nuc', label: 'Stores DNA', group: 'nuc' },
        { id: 'it-vac', label: 'Holds cell sap', group: 'vac' },
      ],
    });
    const dragHasUnsafe = /<script|<foreignObject|\bon\w+\s*=|javascript:/i.test(dragOut.svgText);
    assert(!dragHasUnsafe, 'BYO-SVG drag-bucket strips all <script>, <foreignObject>, and on* handlers');
    assert(
      dragOut.svgText.includes('id="mb-custom-svg-clip"') &&
        dragOut.astText.includes(':x 136 :y 117') &&
        dragOut.astText.includes(':x 476 :y 152') &&
        dragOut.stats.includes('BYO-SVG'),
      'BYO-SVG drag-bucket frames custom SVG and positions drop zones centered on custom (220,150) & (560,185)'
    );
    const dragBytes = compileAstTextToBytecode(dragOut.astText, { svgMarkup: dragOut.svgText });
    assert(isAstBytecode(dragBytes), `BYO-SVG drag-bucket compiles cleanly to .astb (${dragBytes.length} B)`);
    const dragRt = createHeadlessPlayer(dragOut.astText, dragOut.svgText, { loadArcade: true });
    const board = dragRt.engine.arcade?.matchBoards?.values?.().next?.().value;
    assert(Boolean(board && board.zones.length === 2 && board.items.length === 2), 'Live BYO-SVG drag-bucket mounts ASTMatchBoard with 2 diagram zones & 2 cards');
    // Tap item 'it-nuc' then tap zone 'z-nuc' through declarative site-gestures to verify drop-on-diagram scoring
    const itemG = board?.itemDom?.get?.('it-nuc')?.g;
    const zoneG = board?.zoneDom?.get?.('z-nuc')?.g;
    runConditional('BYO-SVG drag-bucket tap-to-place drop', Boolean(itemG && zoneG), () => {
      dragRt.gestures.handlePointerDown({ target: itemG, pointerId: 1, clientX: 0, clientY: 0, preventDefault() {} });
      dragRt.gestures.handlePointerUp({ target: itemG, pointerId: 1, clientX: 0, clientY: 0 });
      dragRt.gestures.handlePointerDown({ target: zoneG, pointerId: 1, clientX: 0, clientY: 0, preventDefault() {} });
      dragRt.gestures.handlePointerUp({ target: zoneG, pointerId: 1, clientX: 0, clientY: 0 });
    });
    assert(
      Number(dragRt.engine.vars.mbCorrect) === 1,
      `Tap-to-place onto BYO-SVG diagram zone scores mbCorrect=1 (got ${dragRt.engine.vars.mbCorrect})`
    );

    // 30c. Hypervisor Nano MCP Tool Bus (`build_from_template` with BYO-SVG hotspot + drag-bucket)
    const mcpHot = await invokeNanoTool({
      tool: 'build_from_template',
      args: {
        kind: 'hotspot-diagram',
        title: 'MCP Cell Hotspot',
        stage: 'Biology',
        customSvg: hostileDiagramSvg,
        pins: [{ label: 'Nucleus', detail: 'DNA control center', x: 180, y: 190 }],
      },
    });
    const mcpDrag = await invokeNanoTool({
      tool: 'build_from_template',
      args: {
        kind: 'drag-bucket',
        title: 'MCP Cell Drag',
        stage: 'Biology',
        customSvg: hostileDiagramSvg,
        zones: [
          { id: 'z1', label: 'Nucleus', accept: 'nuc', x: 240, y: 150 },
          { id: 'z2', label: 'Vacuole', accept: 'vac', x: 540, y: 180 },
        ],
        items: [
          { label: 'DNA', group: 'nuc' },
          { label: 'Cell Sap', group: 'vac' },
        ],
      },
    });
    assert(
      mcpHot.ok && Boolean(mcpHot.svgText?.includes('id="hot-custom-svg-clip"')) &&
        mcpDrag.ok && Boolean(mcpDrag.svgText?.includes('id="mb-custom-svg-clip"')),
      'Hypervisor build_from_template compiles both BYO-SVG hotspot-diagram and BYO-SVG drag-bucket cleanly'
    );
  }

  // 31. Gesture Naming, Canonical Schema, Legacy Alias Parity & Decoupled Skill Params
  console.log('\n31. Testing Canonical Gesture Naming, Legacy Aliases, Health-Combat Decoupling & Offline Parity:');
  {
    const diskAstPath = path.resolve(process.cwd(), 'static/player/player-gestures.ast');
    const diskAstText = fs.readFileSync(diskAstPath, 'utf8');

    // 31a. Zero legacy tags (:on-key / :on-click) or camelCase primitive attrs in player-gestures.ast
    assert(
      !/:on-(?:key|click)\b/.test(diskAstText) &&
        !/"(?:yawVar|pitchVar|pitchMin|pitchMax|minX|maxX|minY|maxY)"/.test(diskAstText),
      'player-gestures.ast uses strictly canonical :key/:clickable tags and kebab-case primitive attrs'
    );

    // 31b. Offline DEFAULT_PRIMITIVES_AST & DEFAULT_SKILLS_AST match disk player-gestures.ast
    const offlineRt = createHeadlessPlayer(
      '(:scene :id "caps-offline" :type "Slide" (:vars (:var :name "slide" :val 0 :min 0 :max 2 :step 1)))',
      '<svg id="stage-svg"><g id="scene-root"></g></svg>',
      { skipDiskProfile: true }
    );
    const diskRt = createHeadlessPlayer(
      '(:scene :id "caps-disk" :type "Slide" (:vars (:var :name "slide" :val 0 :min 0 :max 2 :step 1)))',
      '<svg id="stage-svg"><g id="scene-root"></g></svg>'
    );
    const offlineCaps = offlineRt.gestures.getCapabilities();
    const diskCaps = diskRt.gestures.getCapabilities();
    const expectedPrimTypes = ['clickable', 'holdable', 'hoverable', 'contextmenu', 'draggable', 'rotatable', 'aimable', 'drop-zone', 'trackball', 'key'];
    const offlinePrimTypes = offlineCaps.primitives.map((p: any) => p.type);
    const diskPrimTypes = diskCaps.primitives.map((p: any) => p.type);
    assert(
      expectedPrimTypes.every((t) => offlinePrimTypes.includes(t) && diskPrimTypes.includes(t)) &&
        offlinePrimTypes.length === diskPrimTypes.length,
      `Both offline fallback and disk player-gestures.ast expose all ${expectedPrimTypes.length} canonical primitives`
    );
    const diskTrackball = diskCaps.primitives.find((p: any) => p.type === 'trackball');
    const diskDraggable = diskCaps.primitives.find((p: any) => p.type === 'draggable');
    const diskDropZone = diskCaps.primitives.find((p: any) => p.type === 'drop-zone');
    assert(
      Array.isArray(diskTrackball?.attrs) &&
        diskTrackball.attrs.includes('yaw-var') &&
        diskTrackball.attrs.includes('pitch-max') &&
        Array.isArray(diskDraggable?.attrs) &&
        diskDraggable.attrs.includes('min-x') &&
        Array.isArray(diskDropZone?.attrs) &&
        diskDropZone.attrs.includes('zones') &&
        !diskDropZone.attrs.includes('drop-zone'),
      'Parsed primitive metadata preserves list-valued :attrs in canonical kebab-case (trackball, draggable, drop-zone)'
    );
    assert(
      JSON.stringify([...offlineCaps.astSkills].sort()) === JSON.stringify([...diskCaps.astSkills].sort()),
      `Offline DEFAULT_SKILLS_AST and disk player-gestures.ast register the exact same ${diskCaps.astSkills.length} skills`
    );

    // 31c. Power Bank manifest includes interactive-map as canonical and keeps legacyAliases separated
    const manifest = diskRt.gestures.getPowerBankManifest();
    const allCanonical = Object.values(manifest.canonical).flat();
    assert(
      Array.isArray(manifest.canonical.atlases) &&
        manifest.canonical.atlases.includes('interactive-map') &&
        manifest.legacyAliases.includes('stage-timeline') &&
        manifest.legacyAliases.includes('wasd-mover') &&
        manifest.legacyAliases.includes('arrow-mover') &&
        manifest.legacyAliases.includes('hover-button') &&
        !manifest.legacyAliases.some((a: string) => allCanonical.includes(a)),
      'getPowerBankManifest() promotes interactive-map under canonical.atlases and isolates legacyAliases'
    );

    // 31d. Silent backward compatibility for legacy tags & attrs verified via live execution
    const legacyBehaviorRt = createHeadlessPlayer(
      `(:scene :id "legacy-compat-live" :type "Sim"
         (:vars
           (:var :name "clicked" :val 0)
           (:var :name "held" :val 0)
           (:var :name "tip" :val "")
           (:var :name "ctxCount" :val 0))
         (:gestures
           (:on-click :target "#btn-legacy" :set-var "clicked" :val 1)
           (:on-key :code "Space" :hold-var "held" :val 1 :release-val 0)
           (:on-hover :target "#box-hover" :attr "data-tip" :hover-var "tip" :leave-val "")
           (:on-context :target "#box-ctx" :step-var "ctxCount" :delta 1)))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="btn-legacy"/><rect id="box-hover" data-tip="Hello"/><rect id="box-ctx"/></g></svg>'
    );
    legacyBehaviorRt.pointerDown('btn-legacy');
    legacyBehaviorRt.pointerUp();
    legacyBehaviorRt.keyDown('Space', ' ');
    const heldDuring = Number(legacyBehaviorRt.engine.vars.held);
    legacyBehaviorRt.keyUp('Space', ' ');
    legacyBehaviorRt.hover('box-hover');
    const tipDuring = String(legacyBehaviorRt.engine.vars.tip);
    legacyBehaviorRt.hover(null);
    legacyBehaviorRt.gestures.handleContextMenu({
      target: legacyBehaviorRt.mockNodes.get('box-ctx'),
      preventDefault() {},
    });
    assert(
      Number(legacyBehaviorRt.engine.vars.clicked) === 1 &&
        heldDuring === 1 &&
        Number(legacyBehaviorRt.engine.vars.held) === 0 &&
        tipDuring === 'Hello' &&
        String(legacyBehaviorRt.engine.vars.tip) === '' &&
        Number(legacyBehaviorRt.engine.vars.ctxCount) === 1,
      'Legacy aliases (:on-click, :on-key, :on-hover :attr, :on-context) execute identically to canonical gestures at runtime'
    );

    // Verify legacy :attr still works on goto-slide alongside canonical :from-attr
    const legacyAttrSlideRt = createHeadlessPlayer(
      `(:scene :id "legacy-attr-slide" :type "Slide"
         (:vars (:var :name "slide" :val 0 :min 0 :max 2 :step 1))
         (:gestures
           (:on-click :target "#dot-legacy" :action "goto-slide" :attr "data-slide" :count 3 :var "slide")
           (:clickable :target "#dot-canon" :action "goto-slide" :from-attr "data-slide" :count 3 :var "slide")))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="dot-legacy" data-slide="2"/><rect id="dot-canon" data-slide="1"/></g></svg>'
    );
    legacyAttrSlideRt.pointerDown('dot-legacy');
    legacyAttrSlideRt.pointerUp();
    const afterLegacy = Number(legacyAttrSlideRt.engine.vars.slide);
    legacyAttrSlideRt.pointerDown('dot-canon');
    legacyAttrSlideRt.pointerUp();
    const afterCanon = Number(legacyAttrSlideRt.engine.vars.slide);
    assert(
      afterLegacy === 2 && afterCanon === 1,
      `goto-slide accepts both legacy :attr (${afterLegacy}) and canonical :from-attr (${afterCanon})`
    );

    // 31e. health-combat decoupled timeline targets (native frame-timeline vs legacy swf default)
    const nativeCombatRt = createHeadlessPlayer(
      `(:scene :id "native-combat" :type "Sim"
         (:use-skill "frame-timeline" :timeline "stage" :frames 4 :fps 24 :start-playing 1)
         (:use-skill "health-combat" :timeline "stage" :ko-frame 4 :damage 100 :hp-var "boss_hp"))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="btn-attack"/></g></svg>'
    );
    const hasSwfVarsBefore = 'swf_frame' in nativeCombatRt.engine.vars || 'swf_playing' in nativeCombatRt.engine.vars;
    const paramHudOn = nativeCombatRt.gestures.getCapabilities().controls['param-hud'] !== false;
    nativeCombatRt.pointerDown('btn-attack');
    nativeCombatRt.pointerUp();
    nativeCombatRt.tick(1);
    assert(
      !hasSwfVarsBefore &&
        paramHudOn &&
        !('swf_frame' in nativeCombatRt.engine.vars) &&
        Number(nativeCombatRt.engine.vars.ko) === 1 &&
        Number(nativeCombatRt.engine.vars.stage_frame) === 4 &&
        Number(nativeCombatRt.engine.vars.stage_playing) === 0,
      `health-combat with :timeline "stage" updates stage_frame=${nativeCombatRt.engine.vars.stage_frame}, stage_playing=${nativeCombatRt.engine.vars.stage_playing} with 0 swf_* leakage and param-hud preserved`
    );

    // Legacy health-combat without :timeline still defaults cleanly to swf_frame / swf_playing
    const legacyCombatRt = createHeadlessPlayer(
      `(:scene :id "legacy-combat" :type "Sim"
         (:use-skill "stage-timeline" :frames 3 :fps 24)
         (:use-skill "health-combat" :damage 100))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="btn-attack"/></g></svg>'
    );
    legacyCombatRt.pointerDown('btn-attack');
    legacyCombatRt.pointerUp();
    legacyCombatRt.tick(1);
    assert(
      Number(legacyCombatRt.engine.vars.swf_frame) === 3 && Number(legacyCombatRt.engine.vars.swf_playing) === 0,
      `Default health-combat remains 100% backward-compatible with stage-timeline (swf_frame=${legacyCombatRt.engine.vars.swf_frame}, swf_playing=${legacyCombatRt.engine.vars.swf_playing})`
    );

    // Explicit camelCase/kebab override of ko-frame-var beats derived {{timeline}}_frame
    const customKoRt = createHeadlessPlayer(
      `(:scene :id "custom-ko" :type "Sim"
         (:vars (:var :name "boss_frame" :val 1) (:var :name "stage_playing" :val 1))
         (:use-skill "health-combat" :timeline "stage" :ko-frame-var "boss_frame" :ko-frame 5 :damage 100))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="btn-attack"/></g></svg>'
    );
    customKoRt.pointerDown('btn-attack');
    customKoRt.pointerUp();
    customKoRt.tick(1);
    assert(
      Number(customKoRt.engine.vars.boss_frame) === 5 && Number(customKoRt.engine.vars.stage_playing) === 0,
      `health-combat explicit :ko-frame-var override resolves cleanly (boss_frame=${customKoRt.engine.vars.boss_frame})`
    );

    // 31f. Namespaced :key-prefix in wasd-mover / arrow-mover + :fire-var in projectile-shooter
    const namespacedRt = createHeadlessPlayer(
      `(:scene :id "namespaced-keys" :type "Sim"
         (:use-skill "wasd-mover" :actor "p1" :target "#p1" :key-prefix "p1_key")
         (:use-skill "arrow-mover" :actor "p2" :target "#p2" :key-prefix "p2_key")
         (:use-skill "projectile-shooter" :actor "p1" :proj "laser" :enemy "p2" :fire-var "p1_fire"))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="p1"/><rect id="p2"/><rect id="laser"/></g></svg>'
    );
    assert(
      'p1_key_w' in namespacedRt.engine.vars &&
        'p2_key_left' in namespacedRt.engine.vars &&
        'p1_fire' in namespacedRt.engine.vars &&
        !('key_w' in namespacedRt.engine.vars) &&
        namespacedRt.gestures.getCapabilities().controls['arrow-step'] === false,
      'wasd-mover, arrow-mover, and projectile-shooter isolate key state via :key-prefix and :fire-var, with :arrow-step :off'
    );

    // 31g. Parameterized selectors in storybook-reader and hotspot-diagram
    const customHotspotRt = createHeadlessPlayer(
      `(:scene :id "custom-hotspot" :type "Slide"
         (:use-skill "hotspot-diagram" :pins 3 :prev-target "#my-prev" :next-target "#my-next" :pin-target ".my-pin"))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="my-prev"/><rect id="my-next"/><circle id="p2" class="my-pin" data-pin="2" data-title="Motor" data-detail="Drives axle"/></g></svg>'
    );
    customHotspotRt.pointerDown('p2');
    customHotspotRt.pointerUp();
    assert(
      Number(customHotspotRt.engine.vars.activePin) === 2 &&
        customHotspotRt.engine.vars.activeTitle === 'Motor' &&
        customHotspotRt.gestures.getCapabilities().controls['arrow-step'] !== false,
      'hotspot-diagram respects custom :pin-target/:prev-target/:next-target overrides while keeping linear :arrow-step enabled'
    );

    // 31h. Reusable ai-difficulty skill (Easy / Med / Hard / 2P) + KeyD + optional :fn callback
    const diffRt = createHeadlessPlayer(
      `(:scene :id "diff-demo" :type "Sim"
         (:use-skill "ai-difficulty"))`,
      '<svg id="stage-svg"><g id="scene-root"><g id="btn-difficulty"><rect id="btn-difficulty-bg"/><text id="btn-difficulty-txt">MED</text></g></g></svg>'
    );
    diffRt.tick(1);
    const diffTxt = diffRt.mockNodes.get('btn-difficulty-txt');
    const diffBg = diffRt.mockNodes.get('btn-difficulty-bg');
    assert(
      Number(diffRt.engine.vars.ai_level) === 2 &&
        diffTxt.textContent === 'MED' &&
        diffBg.getAttribute('stroke') === '#38bdf8',
      `ai-difficulty initializes cleanly to MED (ai_level=${diffRt.engine.vars.ai_level}, text=${diffTxt.textContent})`
    );
    diffRt.pointerDown('btn-difficulty');
    diffRt.pointerUp();
    diffRt.tick(1);
    assert(
      Number(diffRt.engine.vars.ai_level) === 3 &&
        diffTxt.textContent === 'HARD' &&
        diffBg.getAttribute('stroke') === '#f43f5e',
      `ai-difficulty click cycles MED -> HARD (ai_level=${diffRt.engine.vars.ai_level}, text=${diffTxt.textContent})`
    );
    diffRt.keyDown('KeyD', 'd');
    diffRt.tick(1);
    assert(
      Number(diffRt.engine.vars.ai_level) === 0 &&
        diffTxt.textContent === '2P' &&
        diffBg.getAttribute('stroke') === '#c084fc',
      `ai-difficulty KeyD cycles HARD -> 2P (ai_level=${diffRt.engine.vars.ai_level}, text=${diffTxt.textContent})`
    );
    diffRt.keyDown('KeyD', 'd');
    diffRt.tick(1);
    assert(
      Number(diffRt.engine.vars.ai_level) === 1 &&
        diffTxt.textContent === 'EASY' &&
        diffBg.getAttribute('stroke') === '#4ade80',
      `ai-difficulty KeyD cycles 2P -> EASY (ai_level=${diffRt.engine.vars.ai_level}, text=${diffTxt.textContent})`
    );

    // 31i. Reusable local-save / high-score skill (store-save, store-load, store-clear + bestScore tracking)
    const saveRt = createHeadlessPlayer(
      `(:scene :id "save-demo" :type "Sim"
         (:use-skill "local-save" :slot "unit_quiz_1" :vars "score,level" :score-var "score" :best-var "bestScore")
         (:vars
           (:var :name "score" :val 42 :min 0 :max 999)
           (:var :name "level" :val 3 :min 1 :max 10)))`,
      '<svg id="stage-svg"><g id="scene-root"><rect id="btn-save"/><rect id="btn-load"/><rect id="btn-save-clear"/><text id="best-score-txt">0</text></g></svg>'
    );
    saveRt.tick(1);
    const bestTxt = saveRt.mockNodes.get('best-score-txt');
    saveRt.pointerDown('btn-save');
    saveRt.pointerUp();
    saveRt.tick(1);
    assert(
      Number(saveRt.engine.vars.bestScore) === 42 && bestTxt.textContent === '42',
      `local-save updates bestScore=42 and binds #best-score-txt (best=${saveRt.engine.vars.bestScore}, text=${bestTxt.textContent})`
    );
    saveRt.engine.setVar('score', 15);
    saveRt.engine.setVar('level', 2);
    saveRt.pointerDown('btn-save');
    saveRt.pointerUp();
    saveRt.tick(1);
    assert(
      Number(saveRt.engine.vars.bestScore) === 42,
      `local-save preserves higher bestScore=42 when lower score=15 is saved (best=${saveRt.engine.vars.bestScore})`
    );
    saveRt.engine.setVar('score', 0);
    saveRt.engine.setVar('level', 1);
    saveRt.engine.setVar('bestScore', 0);
    saveRt.pointerDown('btn-load');
    saveRt.pointerUp();
    saveRt.tick(1);
    assert(
      Number(saveRt.engine.vars.score) === 15 &&
        Number(saveRt.engine.vars.level) === 2 &&
        Number(saveRt.engine.vars.bestScore) === 42,
      `local-save store-load restores persisted vars (score=${saveRt.engine.vars.score}, level=${saveRt.engine.vars.level}, best=${saveRt.engine.vars.bestScore})`
    );
    saveRt.pointerDown('btn-save-clear');
    saveRt.pointerUp();
    saveRt.tick(1);
    assert(
      Number(saveRt.engine.vars.bestScore) === 0 && bestTxt.textContent === '0',
      `local-save store-clear resets bestScore to 0 (best=${saveRt.engine.vars.bestScore})`
    );
  }

  // 32. Fail-Closed Negative-Case Coverage: Hostile AST, BYO-SVG Sanitization & NanoToolBus Gates
  console.log('\n32. Testing Fail-Closed Negative Cases (Hostile AST, BYO-SVG Edge Cases & Capability Gates):');
  {
    // 32a. Pathologically deep AST nesting fails closed without stack overflow
    const deepAst = '('.repeat(200) + ':scene :id "deep-bomb" :type "Sim"' + ')'.repeat(200);
    let deepRejected = false;
    try {
      compileAstTextToBytecode(deepAst);
    } catch {
      deepRejected = true;
    }
    assert(deepRejected, 'Pathologically nested AST (depth 200) is deterministically rejected by bytecode compiler');

    // 32b. Unknown :use-skill, self/3-way cyclic :extends & malformed/hostile expressions fail closed with 0 uncaught errors
    const deepExpr = '('.repeat(90) + '+ 1 1' + ')'.repeat(90);
    const hostileAst = `(:scene :id "hostile-neg-test" :type "Sim" :duration 5
      (:skills
        (:skill :id "self-loop" :extends "self-loop" (:vars (:var :name "okVar" :val 7)))
        (:skill :id "tri-a" :extends "tri-b")
        (:skill :id "tri-b" :extends "tri-c")
        (:skill :id "tri-c" :extends "tri-a"))
      (:use-skill "nonexistent-skill-xyz")
      (:use-skill "self-loop")
      (:use-skill "tri-a")
      (:vars (:var :name "safeNum" :val 5))
      (:bindings
        (:target "#box" :attr "opacity" :expr "(((+ 1 2")
        (:target "#box" :attr "data-unk" :expr "(nonexistentDangerFn 1 2)")
        (:target "#box" :attr "data-proto" :expr "vars.__proto__.polluted")
        (:target "#box" :attr "data-deep" :expr "${deepExpr}"))
      (:gestures
        (:clickable :target "#blocked-btn" :set-var "safeNum" :val 99)))`;
    const hostileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
      <g id="box"></g>
      <g id="blocked-btn" pointer-events="none"></g>
    </svg>`;
    const negRt = createHeadlessPlayer(hostileAst, hostileSvg);
    const negCaps = negRt.gestures.getCapabilities();
    const triNode = negCaps.astSkillGraph.find((s: any) => s.id === 'tri-a');
    negRt.tick(10);
    // Mock-DOM pointer-events="none" seam guard: blocked-btn must not fire
    negRt.pointerDown('blocked-btn');
    negRt.pointerUp();
    assert(
      Number(negRt.engine.vars.okVar) === 7 &&
        Boolean(triNode && triNode.chain.length === 3) &&
        Number(negRt.engine.vars.safeNum) === 5 &&
        !('polluted' in ({} as Record<string, unknown>)) &&
        negRt.getPostMountDomAllocs() === 0,
      'Unknown :use-skill, self/3-way cyclic skills, invalid/deep expressions, and pointer-events="none" fail closed with 0 errors and 0 DOM allocs'
    );

    // 32c. BYO-SVG sanitization edge cases (entity/percent-encoded URIs, unquoted href, SMIL/style tags, safe #local-id)
    const encodedAttackSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 120">
      <defs><linearGradient id="local-grad"><stop offset="0%" stop-color="#38bdf8"/></linearGradient></defs>
      <style>@import url(https://evil.example/x.css);</style>
      <set attributeName="href" to="javascript:alert(1)"/>
      <animate attributeName="xlink:href" values="javascript:alert(2)"/>
      <a href="&#x6a;avascript:alert(3)" xlink:href="java&#x09;script:alert(4)">
        <path id="safe-region" d="M 10 10 L 90 10 L 90 90 L 10 90 Z" fill="url(#local-grad)" style="stroke:url(javascript:alert(5)); width:expression(alert(6))" onclick="alert(7)"/>
      </a>
      <a xlink:href="java%250ascript:alert(8)" href=javascript:alert(9)>
        <use href="#local-grad" xlink:href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=="/>
      </a>
    </svg>`;
    const framedAttack = sanitizeAndFrameCustomSvg(encodedAttackSvg, { x: 0, y: 0, width: 200, height: 120, clipId: 'neg-clip' });
    const compiledAttackMap = compileInteractiveMapCartridge({
      kind: 'interactive-map',
      title: 'Encoded Attack Map',
      stage: 'SECURITY',
      customSvg: encodedAttackSvg,
      regions: [],
    });
    const combinedOut = `${framedAttack.framedGroupSvg}\n${compiledAttackMap.svgText}`;
    assert(
      framedAttack.hasContent &&
        framedAttack.strippedUnsafeCount >= 8 &&
        !/javascript\s*:/i.test(combinedOut) &&
        !/data\s*:\s*text\/html/i.test(combinedOut) &&
        !/<\s*(?:script|style|set|animate)\b/i.test(combinedOut) &&
        !/\sonclick\s*=/i.test(combinedOut) &&
        !/expression\s*\(|@import\b/i.test(combinedOut) &&
        framedAttack.framedGroupSvg.includes('href="#local-grad"') &&
        framedAttack.framedGroupSvg.includes('url(#local-grad)'),
      `BYO-SVG sanitizer strips entity/percent/unquoted script URIs, SMIL & style tags (stripped=${framedAttack.strippedUnsafeCount}) while preserving safe local #local-grad refs`
    );

    // 32d. Oversized & empty SVG payloads fail closed in inspectByoSvgRegions, sanitizeAndFrameCustomSvg & invokeNanoTool
    const oversizedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path id="r1" d="M0 0 L50 0 L50 50 Z"/>${' '.repeat(MAX_BYO_SVG_BYTES + 128)}</svg>`;
    const oversizedInspect = inspectByoSvgRegions(oversizedSvg);
    const emptyInspect = inspectByoSvgRegions('   \n\t  ');
    const oversizedFrame = sanitizeAndFrameCustomSvg(oversizedSvg, { x: 0, y: 0, width: 100, height: 100 });
    assert(
      oversizedInspect.regions.length === 0 &&
        oversizedInspect.rejectedReason === 'oversized' &&
        !oversizedFrame.hasContent &&
        oversizedFrame.rejectedReason === 'oversized' &&
        emptyInspect.regions.length === 0 &&
        emptyInspect.rejectedReason === 'empty',
      'Oversized (>260 KB) and empty BYO-SVG payloads fail closed with deterministic rejectedReason metadata'
    );

    // 32e. invokeNanoTool capability gates: unknown tool, oversized/malformed/empty SVG, missing CSV/region targets
    const blockedToolRes = await invokeNanoTool({ tool: 'eval_js' as any, args: { code: '1+1' } });
    const oversizedMapRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: { kind: 'interactive-map', title: 'Too Big', stage: 'GEO', customSvg: oversizedSvg },
    });
    const oversizedHotRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: {
        kind: 'hotspot-diagram',
        title: 'Too Big Hot',
        stage: 'STEM',
        customSvg: oversizedSvg,
        pins: [{ label: 'A', detail: 'B' }],
      },
    });
    const nonSvgRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: { kind: 'interactive-map', title: 'Not SVG', stage: 'GEO', customSvg: '<div>not svg</div>' },
    });
    const emptyMapRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: { kind: 'interactive-map', title: 'Empty Map', stage: 'GEO', customSvg: '   ', csvData: '', regions: [] },
    });
    const scriptOnlySvgRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: {
        kind: 'interactive-map',
        title: 'Script Only',
        stage: 'GEO',
        customSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><script>alert(1)</script></svg>',
      },
    });
    const headerOnlyCsvRes = await invokeNanoTool({
      tool: 'build_from_template',
      args: { kind: 'interactive-map', title: 'Header Only CSV', stage: 'GEO', csvData: 'code,name,group\n' },
    });
    const unmatchedMerge = mergeCsvIntoSvgRegions(
      [{ code: 'NORTH', svgId: 'region-north', name: 'North' }],
      parseInteractiveMapCsv('svgId,name,group\nmissing-id-1,Ghost A,X\nmissing-id-2,Ghost B,Y')
    );
    const sanitizedMcpMap = await invokeNanoTool({
      tool: 'build_from_template',
      args: { kind: 'interactive-map', title: 'Sanitized Map', stage: 'GEO', customSvg: encodedAttackSvg },
    });
    assert(
      !blockedToolRes.ok &&
        !oversizedMapRes.ok &&
        !oversizedHotRes.ok &&
        !nonSvgRes.ok &&
        !emptyMapRes.ok &&
        !scriptOnlySvgRes.ok &&
        !headerOnlyCsvRes.ok &&
        unmatchedMerge.matchedCount === 0 &&
        unmatchedMerge.unmatchedCount === 2 &&
        unmatchedMerge.regions.length === 1 &&
        sanitizedMcpMap.ok &&
        !/javascript\s*:|<\s*(?:script|style|set|animate)\b|\sonclick\s*=/i.test(sanitizedMcpMap.svgText || ''),
      'invokeNanoTool fail-closes on unknown tools, oversized/malformed/empty/script-only SVGs, and missing CSV targets while sanitizing valid BYO-SVG builds'
    );
  }

  // =============================================================================
  // 33. National Power Grid Educational Upgrade (Transformers I²R, TV Pickup & Inspector)
  // =============================================================================
  console.log('\n33. Testing National Power Grid Educational Upgrade (Transformers I²R, TV Pickup & Inspector):');
  {
    const pgAst = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/power-grid.ast'), 'utf-8');
    const pgSvg = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/power-grid.svg'), 'utf-8');
    const pgRt = createHeadlessPlayer(pgAst, pgSvg);
    pgRt.tick(3);
    const status400 = String(pgRt.mockNodes.get('status-pill-txt')?.textContent || '');
    const loss400 = String(pgRt.mockNodes.get('cable-loss-txt')?.textContent || '');
    assert(
      status400.includes('GRID BALANCED') && loss400.includes('I²R Loss:') && Number(pgRt.engine.vars.gridKV) === 400,
      `power-grid boots cleanly at 400 kV Supergrid ("${status400}", "${loss400}")`
    );

    // Clicking 25 kV No Step-Up spikes cable I²R heat loss and triggers blackout + Step-Up Inspector
    pgRt.pointerDown('btn-kv-25');
    pgRt.pointerUp();
    pgRt.tick(3);
    const status25 = String(pgRt.mockNodes.get('status-pill-txt')?.textContent || '');
    const loss25 = String(pgRt.mockNodes.get('cable-loss-txt')?.textContent || '');
    const glow25 = Number(pgRt.mockNodes.get('cable-heat-glow')?.getAttribute('opacity') || 0);
    const inspTitle5 = String(pgRt.mockNodes.get('inspector-title')?.textContent || '');
    assert(
      Number(pgRt.engine.vars.gridKV) === 25 &&
        status25.includes('STEP UP') &&
        glow25 > 0.2 &&
        inspTitle5.includes('STEP-UP TRANSFORMER'),
      `25 kV No Step-Up triggers red-hot I²R cable loss & blackout ("${status25}", "${loss25}", glow=${glow25})`
    );

    // Restore 400 kV and test TV Pickup (+3.5 GW halftime kettle surge) + station click inspection
    pgRt.pointerDown('btn-kv-400');
    pgRt.pointerUp();
    pgRt.pointerDown('btn-tv-pickup');
    pgRt.pointerUp();
    pgRt.tick(3);
    const tvBannerOp = Number(pgRt.mockNodes.get('tv-pickup-banner')?.getAttribute('opacity') || 0);
    const demandWithTv = String(pgRt.mockNodes.get('lbl-demand-gw')?.textContent || '');
    assert(
      Number(pgRt.engine.vars.tvPickup) === 1 && tvBannerOp === 1 && demandWithTv.includes('34.9'),
      `TV Pickup adds +3.5 GW kettle surge & shows banner (demand="${demandWithTv}")`
    );

    // Click through all 7 stations/tabs and verify zero NaN/undefined in any rendered SVG node
    let badRender = 0;
    for (const tid of ['tab-inspect-0', 'station-solar', 'station-wind', 'station-battery', 'station-dispatch', 'station-stepup', 'station-stepdown']) {
      pgRt.pointerDown(tid);
      pgRt.pointerUp();
      pgRt.tick(2);
      for (const [, node] of pgRt.mockNodes) {
        const tc = String(node.textContent || '');
        if (tc.includes('NaN') || tc.includes('undefined')) badRender++;
      }
    }
    assert(
      badRender === 0 && String(pgRt.mockNodes.get('inspector-title')?.textContent || '').includes('230 V'),
      `All 7 clickable station briefings render cleanly with 0 NaN/undefined (last="${pgRt.mockNodes.get('inspector-title')?.textContent}")`
    );
  }

  // =============================================================================
  // 34. Bean-to-Bar: The Lifecycle of Chocolate (6-Stage Multimodal Showcase)
  // =============================================================================
  console.log('\n34. Testing Bean-to-Bar: The Lifecycle of Chocolate (6-Stage Multimodal Showcase):');
  {
    const chAst = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/chocolate-lifecycle.ast'), 'utf-8');
    const chSvg = fs.readFileSync(path.resolve(process.cwd(), 'static/cartridges/chocolate-lifecycle.svg'), 'utf-8');
    const chRt = createHeadlessPlayer(chAst, chSvg);
    chRt.tick(3);

    // Stage 1: Boot & Harvest 5 Cacao Pods
    assert(
      chRt.mockNodes.get('stage-1')?.getAttribute('display') === 'inline' &&
        chRt.mockNodes.get('stage-2')?.getAttribute('display') === 'none',
      'chocolate-lifecycle boots on Stage 1 (Rainforest Harvest) with other stages hidden'
    );
    chRt.pointerDown('btn-harvest-next');
    chRt.pointerUp();
    chRt.pointerDown('btn-harvest-next');
    chRt.pointerUp();
    chRt.tick(2);
    const yield2 = String(chRt.mockNodes.get('s1-yield-txt')?.textContent || '');
    chRt.pointerDown('btn-harvest-all');
    chRt.pointerUp();
    chRt.tick(2);
    const yield5 = String(chRt.mockNodes.get('s1-yield-txt')?.textContent || '');
    chRt.pointerDown('btn-shade-toggle');
    chRt.pointerUp();
    chRt.tick(2);
    const shadeOffTxt = String(chRt.mockNodes.get('txt-shade-btn')?.textContent || '');
    chRt.pointerDown('btn-shade-toggle');
    chRt.pointerUp();
    chRt.tick(2);
    const shadeOnTxt = String(chRt.mockNodes.get('txt-shade-btn')?.textContent || '');
    assert(
      yield2.includes('2 / 5 PODS') &&
        yield5.includes('5 / 5 PODS (200 Fresh Beans)') &&
        shadeOffTxt.includes('Clear-Cut') &&
        shadeOnTxt.includes('Shade Canopy: ON'),
      `Stage 1 harvest steps cleanly 0→2→5 pods & toggles shade canopy ("${yield2}" -> "${yield5}", "${shadeOffTxt}")`
    );

    // Stage 2: 6-Day Microbial Fermentation & O2 Turning
    chRt.pointerDown('step-pill-2');
    chRt.pointerUp();
    for (let i = 0; i < 5; i++) {
      chRt.pointerDown('btn-ferm-day');
      chRt.pointerUp();
    }
    chRt.pointerDown('btn-ferm-turn');
    chRt.pointerUp();
    chRt.pointerDown('btn-ferm-turn');
    chRt.pointerUp();
    chRt.tick(2);
    const fermTempTxt = String(chRt.mockNodes.get('s2-temp-readout')?.textContent || '');
    const fermFlavourTxt = String(chRt.mockNodes.get('s2-flavour-txt')?.textContent || '');
    assert(
      chRt.mockNodes.get('stage-2')?.getAttribute('display') === 'inline' &&
        fermTempTxt === '48.5°C' &&
        fermFlavourTxt.includes('Ready for Stage 3'),
      `Stage 2 exothermic microbial heating hits 48.5°C on Day 5 with 2× O₂ ("${fermTempTxt}", "${fermFlavourTxt}")`
    );

    // Stage 3: Global Trade & Fairtrade Value Split
    chRt.pointerDown('step-pill-3');
    chRt.pointerUp();
    chRt.pointerDown('btn-trade-conv');
    chRt.pointerUp();
    chRt.tick(2);
    const convHead = String(chRt.mockNodes.get('s3-farmer-headline')?.textContent || '');
    chRt.pointerDown('btn-trade-fair');
    chRt.pointerUp();
    chRt.tick(2);
    const fairHead = String(chRt.mockNodes.get('s3-farmer-headline')?.textContent || '');
    assert(
      convHead.includes('ONLY 6p') && fairHead.includes('18p / £1.00'),
      `Stage 3 Fairtrade toggle shifts grower value split 6p ↔ 18p ("${convHead}" -> "${fairHead}")`
    );

    // Stage 4: Roasting & Winnowing (Maillard Chemistry)
    chRt.pointerDown('step-pill-4');
    chRt.pointerUp();
    chRt.pointerDown('btn-roast-burn');
    chRt.pointerUp();
    chRt.tick(2);
    const burnTitle = String(chRt.mockNodes.get('s4-chem-title')?.textContent || '');
    chRt.pointerDown('btn-roast-opt');
    chRt.pointerUp();
    chRt.tick(2);
    const optTitle = String(chRt.mockNodes.get('s4-chem-title')?.textContent || '');
    assert(
      burnTitle.includes('OVER-ROASTED (155 °C)') && optTitle.includes('MAILLARD SWEET SPOT (130 °C)'),
      `Stage 4 Maillard roast transitions cleanly between Burnt & Optimal ("${burnTitle}" -> "${optTitle}")`
    );

    // Stage 5: 3-Step Form V Crystal Tempering Sequence & Snap Test
    chRt.pointerDown('step-pill-5');
    chRt.pointerUp();
    chRt.pointerDown('btn-temp-work'); // Out-of-order click should NOT lock Form V
    chRt.pointerUp();
    chRt.tick(2);
    const outOfOrderLock = Number(chRt.engine.vars.formVLocked);
    chRt.pointerDown('btn-temp-melt');
    chRt.pointerUp();
    chRt.pointerDown('btn-temp-cool');
    chRt.pointerUp();
    chRt.pointerDown('btn-temp-work');
    chRt.pointerUp();
    chRt.pointerDown('btn-snap-test');
    chRt.pointerUp();
    chRt.tick(2);
    const snapTxt = String(chRt.mockNodes.get('s5-snap-result')?.textContent || '');
    const crys1Rot = String(chRt.mockNodes.get('crys-1')?.getAttribute('transform') || '');
    assert(
      outOfOrderLock === 0 &&
        Number(chRt.engine.vars.formVLocked) === 1 &&
        crys1Rot === 'rotate(0)' &&
        snapTxt.includes('CRISP HIGH-PITCHED SNAP'),
      `Stage 5 enforces ①→②→③ tempering sequence, aligns Form V lattice & passes Snap Test ("${snapTxt}")`
    );

    // Stage 6: Maths Formulation Ratios, Final Bar Gloss & 100/100 Batch Passport
    chRt.pointerDown('step-pill-6');
    chRt.pointerUp();
    chRt.pointerDown('btn-rec-milk');
    chRt.pointerUp();
    chRt.tick(2);
    const milkRatio = String(chRt.mockNodes.get('s6-ratio-txt')?.textContent || '');
    chRt.pointerDown('btn-rec-dark');
    chRt.pointerUp();
    chRt.tick(2);
    const darkRatio = String(chRt.mockNodes.get('s6-ratio-txt')?.textContent || '');
    const batchGrade = String(chRt.mockNodes.get('s6-grade-badge')?.textContent || '');
    const glossOp = String(chRt.mockNodes.get('bar-gloss-sheen')?.getAttribute('opacity') || '');
    const bloomOp = String(chRt.mockNodes.get('bar-fat-bloom')?.getAttribute('opacity') || '');

    let badNodes = 0;
    for (const s of ['step-pill-1', 'step-pill-2', 'step-pill-3', 'step-pill-4', 'step-pill-5', 'step-pill-6']) {
      chRt.pointerDown(s);
      chRt.pointerUp();
      chRt.tick(2);
      for (const [, node] of chRt.mockNodes) {
        const tc = String(node.textContent || '');
        if (tc.includes('NaN') || tc.includes('undefined')) badNodes++;
      }
    }
    assert(
      milkRatio.includes('35 : 43 : 22 = 100 g') &&
        darkRatio.includes('70 : 30 : 0 = 100 g') &&
        batchGrade === 'BATCH SCORE: 100 / 100' &&
        glossOp === '0.92' &&
        bloomOp === '0' &&
        badNodes === 0,
      `Stage 6 computes exact 100g Maths ratios, renders glossy Form V bar, earns 100/100 Batch Passport & 0 NaN ("${milkRatio}", "${darkRatio}", "${batchGrade}")`
    );
  }
}

runAsyncSuites()
  .then(() => {
    const ranConds = conditionalSummary.filter((c) => c.status === 'ran').length;
    const skippedConds = conditionalSummary.filter((c) => c.status === 'skipped');
    console.log('\n=============================================================');
    console.log(
      `Results: ${passed} passed, ${failed} failed, ${skipped} skipped (${ranConds}/${conditionalSummary.length} conditional blocks executed).`
    );
    if (skippedConds.length > 0) {
      console.log(`Skipped conditional checks: ${skippedConds.map((c) => c.label).join(', ')}`);
    }
    console.log('=============================================================\n');
    if (failed > 0) process.exit(1);
  })
  .catch((err) => {
    console.error('\n❌ FATAL: Async test suite threw an unhandled error:', err);
    process.exit(1);
  });



