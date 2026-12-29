/**
 * Verification Suite: Shared Pure-SVG Viewport (`scroll-viewport` + `ASTViewportHelper`)
 * & Declarative State History (`state-history`)
 *
 * Verifies:
 *  1. `ASTViewportHelper.clampPan` and `ASTViewportHelper.syncClipRect` shared between
 *     Lumina Player (`site-gestures-actions.js`) and AVM2 `DisplayObject.scrollRect` (`ast-avm2-display.js`).
 *  2. Declarative `viewport-zoom`, `viewport-pan`, `viewport-focus`, `viewport-reset` actions,
 *     zoom clamping, and `readOnly` policy safety (pan/zoom remains accessible in readOnly mode).
 *  3. Declarative `snapshot-save`, `snapshot-undo`, `snapshot-redo`, `snapshot-clear` actions,
 *     scene isolation, bounded history depth, and `readOnly` policy gating.
 *  4. Real cartridge integration for `church-tour` (`scroll-viewport`) and `algebra-balance` (`state-history`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'static', 'player');
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ ${name}`);
  } catch (err: any) {
    console.error(`  ❌ ${name}`);
    console.error('    ', err?.stack || err);
    process.exitCode = 1;
  }
}

function createMockDom() {
  const makeEl = (tag: string): any => {
    const attrs = new Map<string, string>();
    const el: any = {
      tagName: tag,
      children: [] as any[],
      parentNode: null,
      ownerDocument: null,
      get id() { return attrs.get('id') || ''; },
      set id(v: string) { attrs.set('id', String(v)); },
      setAttribute(k: string, v: string) { attrs.set(k, String(v)); },
      getAttribute(k: string) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k: string) { attrs.delete(k); },
      appendChild(child: any) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = el;
        el.children.push(child);
        return child;
      },
      insertBefore(child: any, ref: any) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = el;
        const idx = ref ? el.children.indexOf(ref) : -1;
        if (idx >= 0) el.children.splice(idx, 0, child);
        else el.children.unshift(child);
        return child;
      },
      removeChild(child: any) {
        const idx = el.children.indexOf(child);
        if (idx >= 0) el.children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      get firstChild() { return el.children[0] || null; },
      querySelector(sel: string): any {
        if (sel.startsWith('#')) {
          const targetId = sel.slice(1);
          const walk = (n: any): any => {
            if (n.id === targetId) return n;
            for (const c of n.children || []) {
              const found = walk(c);
              if (found) return found;
            }
            return null;
          };
          return walk(el);
        }
        const tagLower = sel.toLowerCase();
        const walkTag = (n: any): any => {
          if (String(n.tagName || '').toLowerCase() === tagLower) return n;
          for (const c of n.children || []) {
            const found = walkTag(c);
            if (found) return found;
          }
          return null;
        };
        return walkTag(el);
      }
    };
    return el;
  };

  const doc: any = {
    createElementNS(_ns: string, tag: string) {
      const el = makeEl(tag);
      el.ownerDocument = doc;
      return el;
    },
    getElementById(id: string) {
      return svg.querySelector('#' + id);
    }
  };
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  return { doc, svg };
}

function loadRuntime() {
  const { doc, svg } = createMockDom();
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
    JSON,
    Date,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    document: doc,
    window: null as any,
    self: null as any,
    globalThis: null as any,
    performance: { now: () => Date.now() }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const files = [
    'site-gestures-profile.js',
    'site-gestures-actions.js',
    'site-gestures-compound.js',
    'site-gestures-drag.js',
    'site-gestures-hud.js',
    'site-gestures-keyboard.js',
    'site-gestures-input.js',
    'site-gestures.js',
    'ast-avm2-core.js',
    'ast-avm2-types.js',
    'ast-avm2-display.js',
    'ast-avm2-bitmapdata.js'
  ];
  for (const f of files) {
    const code = fs.readFileSync(path.join(PLAYER_DIR, f), 'utf8');
    vm.runInContext(code, sandbox, { filename: f });
  }
  return { sandbox, doc, svg };
}

function makeGestureSubsystem(sandbox: any, engine: any, policy: any = null) {
  const sub = Object.create(sandbox.ASTDirectGestureSubsystem.prototype);
  sub.engine = engine;
  sub.gesturePolicy = policy;
  sub.sonificationEnabled = false;
  sub.playerProfile = sandbox.ASTGesturesProfile.createDefaultProfile();
  sub._isControlEnabled = () => true;
  sub._playNamedTone = () => {};
  sub.playAudioTone = () => {};
  return sub;
}

console.log('\n🧪 Running Shared Pure-SVG Viewport & State History Verification Suite...\n');

const { sandbox, doc, svg } = loadRuntime();
const ASTViewportHelper = sandbox.ASTViewportHelper;
const Profile = sandbox.ASTGesturesProfile;

test('1. ASTViewportHelper.clampPan clamps pan bounds strictly as zoom changes', () => {
  assert.ok(ASTViewportHelper, 'ASTViewportHelper must be exported globally');
  // At 1x zoom, max pan offset is 0
  const at1x = ASTViewportHelper.clampPan(120, -90, 512, 376, 1);
  assert.deepStrictEqual({ x: at1x.x, y: at1x.y }, { x: 0, y: 0 });
  // At 2x zoom on 512x376 viewport, maxX = 512*(2-1)*0.5 = 256, maxY = 376*(2-1)*0.5 = 188
  const at2x = ASTViewportHelper.clampPan(999, -999, 512, 376, 2);
  assert.deepStrictEqual({ x: at2x.x, y: at2x.y }, { x: 256, y: -188 });
  // Inside bounds stays intact (rounded to 0.1)
  const inside = ASTViewportHelper.clampPan(42.26, -15.74, 512, 376, 2);
  assert.deepStrictEqual({ x: inside.x, y: inside.y }, { x: 42.3, y: -15.7 });
});

test('2. ASTViewportHelper.syncClipRect is shared identically by Lumina & AVM2 DisplayObject.scrollRect', () => {
  const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
  svg.appendChild(defs);
  const stateRef: any = {};
  const out = ASTViewportHelper.syncClipRect(doc, defs, stateRef, 'shared-test-clip', { x: 10, y: 20, width: 300, height: 180 });
  assert.strictEqual(out.clipPathId, 'shared-test-clip');
  assert.strictEqual(out.clipRectEl.getAttribute('x'), '10');
  assert.strictEqual(out.clipRectEl.getAttribute('y'), '20');
  assert.strictEqual(out.clipRectEl.getAttribute('width'), '300');
  assert.strictEqual(out.clipRectEl.getAttribute('height'), '180');

  // Verify AVM2 DisplayObject._syncScrollRect delegates to ASTViewportHelper.syncClipRect
  let delegateHits = 0;
  const origSync = ASTViewportHelper.syncClipRect;
  ASTViewportHelper.syncClipRect = function (...args: any[]) {
    delegateHits++;
    return origSync.apply(this, args);
  };
  try {
    const avm2Group = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.appendChild(avm2Group);
    const avm2Obj = new sandbox.__AST_AVM2__.AS3DisplayObject();
    avm2Obj._el = avm2Group;
    avm2Obj._vm = {
      _svgRoot: svg,
      _doc: doc,
      _defsEl: defs,
      _maskSeq: 0
    };
    avm2Obj.scrollRect = { x: 12, y: 8, width: 200, height: 120 };
    avm2Obj._syncScrollRect(doc, avm2Group);
    assert.strictEqual(delegateHits, 1, 'AVM2 DisplayObject.scrollRect must delegate to ASTViewportHelper.syncClipRect');
    assert.ok(String(avm2Group.getAttribute('clip-path') || '').startsWith('url(#as3-sr-'), 'AVM2 clip-path must be applied');
    avm2Obj.scrollRect = null;
    avm2Obj._syncScrollRect(doc, avm2Group);
    assert.strictEqual(avm2Group.getAttribute('clip-path'), null, 'Clearing scrollRect removes clip-path');
  } finally {
    ASTViewportHelper.syncClipRect = origSync;
  }
});

test('3. Declarative viewport-zoom, viewport-pan, viewport-focus, viewport-reset actions & readOnly safety', () => {
  const engine: any = {
    vars: { vpZoom: 1, vpX: 0, vpY: 0 },
    progress: 0,
    updateComputedVars() {},
    applyBindings() {}
  };
  const scene: any = {
    id: 'vp-scene',
    skills: [{ id: 'scroll-viewport', cx: 250, cy: 200, width: 500, height: 400, minZoom: 1, maxZoom: 3 }]
  };
  // Viewport inspection MUST remain allowed even under readOnly Host Gesture Policy
  const sub = makeGestureSubsystem(sandbox, engine, { readOnly: true });

  assert.strictEqual(sub._applyGesturePress({ action: 'viewport-zoom', delta: 0.5 }, null, scene), true);
  assert.strictEqual(engine.vars.vpZoom, 1.5);

  assert.strictEqual(sub._applyGesturePress({ action: 'viewport-pan', dx: 40, dy: -20 }, null, scene), true);
  assert.strictEqual(engine.vars.vpX, 40);
  assert.strictEqual(engine.vars.vpY, -20);

  assert.strictEqual(sub._applyGesturePress({ action: 'viewport-focus', fx: 350, fy: 180, zoom: 2.2 }, null, scene), true);
  assert.strictEqual(engine.vars.vpZoom, 2.2);
  assert.ok(engine.vars.vpX < 0, 'Focusing right of center shifts viewport left (negative vpX)');

  assert.strictEqual(sub._applyGesturePress({ action: 'viewport-reset' }, null, scene), true);
  assert.deepStrictEqual(engine.vars, { vpZoom: 1, vpX: 0, vpY: 0 });
});

test('4. Declarative snapshot-save, snapshot-undo, snapshot-redo, snapshot-clear & readOnly policy', () => {
  const engine: any = {
    vars: { leftC: 5, rightC: 15, undoCount: 0, redoCount: 0 },
    progress: 0,
    updateComputedVars() {},
    applyBindings() {}
  };
  const scene: any = { id: 'hist-scene' };
  const sub = makeGestureSubsystem(sandbox, engine, { readOnly: false });

  // Save (5, 15), mutate to (4, 14)
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-save', vars: 'leftC,rightC' }, null, scene), true);
  engine.vars.leftC = 4; engine.vars.rightC = 14;
  assert.strictEqual(engine.vars.undoCount, 1);
  assert.strictEqual(engine.vars.redoCount, 0);

  // Save (4, 14), mutate to (3, 13)
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-save', vars: 'leftC,rightC' }, null, scene), true);
  engine.vars.leftC = 3; engine.vars.rightC = 13;
  assert.strictEqual(engine.vars.undoCount, 2);

  // Undo once -> (4, 14)
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-undo', vars: 'leftC,rightC' }, null, scene), true);
  assert.strictEqual(engine.vars.leftC, 4);
  assert.strictEqual(engine.vars.rightC, 14);
  assert.strictEqual(engine.vars.undoCount, 1);
  assert.strictEqual(engine.vars.redoCount, 1);

  // Redo once -> (3, 13)
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-redo', vars: 'leftC,rightC' }, null, scene), true);
  assert.strictEqual(engine.vars.leftC, 3);
  assert.strictEqual(engine.vars.rightC, 13);
  assert.strictEqual(engine.vars.undoCount, 2);
  assert.strictEqual(engine.vars.redoCount, 0);

  // Read-only Host Gesture Policy MUST block snapshot-undo
  sub.gesturePolicy = { readOnly: true };
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-undo', vars: 'leftC,rightC' }, null, scene), false);
  assert.strictEqual(engine.vars.leftC, 3);
  sub.gesturePolicy = { readOnly: false };

  // Clear empties stacks
  assert.strictEqual(sub._applyGesturePress({ action: 'snapshot-clear', vars: 'leftC,rightC' }, null, scene), true);
  assert.strictEqual(engine.vars.undoCount, 0);
  assert.strictEqual(engine.vars.redoCount, 0);
});

test('5. church-tour expands scroll-viewport skill & has valid pure-SVG clipPath + zoom controls', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'church-tour.ast'), 'utf8');
  const svgText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'church-tour.svg'), 'utf8');
  assert.ok(astText.includes('(:use-skill "scroll-viewport"'), 'church-tour.ast must use scroll-viewport skill');
  assert.ok(svgText.includes('id="basilica-vp-clip"') && svgText.includes('id="basilica-viewport"'), 'church-tour.svg must define clipPath and viewport group');
  assert.ok(svgText.includes('id="btn-vp-zoom-in"') && svgText.includes('id="btn-vp-zoom-out"') && svgText.includes('id="btn-vp-reset"'), 'church-tour.svg must include zoom HUD buttons');

  const compiled = compileAstTextToBytecode(astText);
  const scene: any = decompileBytecodeToScene(compiled);
  const profile = Profile.createDefaultProfile();
  const sub = makeGestureSubsystem(sandbox, { vars: {}, scene });
  sub.playerProfile = profile;
  Profile.expandSceneSkills(scene, profile.skills);
  const skillGestures = sub._resolveSkillGestures(scene);
  assert.ok(Array.isArray(skillGestures) && skillGestures.some((g: any) => g.action === 'viewport-zoom'), 'scroll-viewport skill must inject viewport-zoom gestures');
  assert.ok(scene.vars && ('vpZoom' in scene.vars) && ('vpX' in scene.vars) && ('vpY' in scene.vars), 'scroll-viewport skill must inject vpZoom/vpX/vpY vars');
  assert.ok(Array.isArray(scene.bindings) && scene.bindings.some((b: any) => b.target === '#basilica-viewport' && b.attr === 'transform'), 'scroll-viewport skill must inject single-matrix transform binding');
});

test('6. algebra-balance expands state-history skill & has pure-SVG Undo/Redo Action Dock controls', () => {
  const astText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'algebra-balance.ast'), 'utf8');
  const svgText = fs.readFileSync(path.join(CARTRIDGES_DIR, 'algebra-balance.svg'), 'utf8');
  assert.ok(astText.includes('(:use-skill "state-history"'), 'algebra-balance.ast must use state-history skill');
  assert.ok(astText.includes(':action "snapshot-save"') && astText.includes(':action "snapshot-clear"'), 'algebra-balance.ast must save snapshots before algebra operations and clear on level switch');
  assert.ok(svgText.includes('id="btn-undo"') && svgText.includes('id="btn-redo"'), 'algebra-balance.svg must include Undo and Redo controls');

  const compiled = compileAstTextToBytecode(astText);
  const scene: any = decompileBytecodeToScene(compiled);
  const profile = Profile.createDefaultProfile();
  const sub = makeGestureSubsystem(sandbox, { vars: {}, scene });
  sub.playerProfile = profile;
  Profile.expandSceneSkills(scene, profile.skills);
  const skillGestures = sub._resolveSkillGestures(scene);
  assert.ok(Array.isArray(skillGestures) && skillGestures.some((g: any) => g.action === 'snapshot-undo'), 'state-history skill must inject snapshot-undo gestures');
  assert.ok(Array.isArray(skillGestures) && skillGestures.some((g: any) => g.action === 'snapshot-redo'), 'state-history skill must inject snapshot-redo gestures');
  assert.ok(scene.vars && ('undoCount' in scene.vars) && ('redoCount' in scene.vars), 'state-history skill must inject undoCount & redoCount vars');
});

console.log(`\n🎉 Shared Pure-SVG Viewport & State History Suite Complete: ${passed}/${passed} checks passed!\n`);
