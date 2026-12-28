// scripts/test-swf-distiller.ts
/**
 * End-to-End Verification Harness for Hybrid "Run-to-Convert" Flash SWF -> Native AST Distiller
 * Tests live AVM1 snapshot capture, bounded auto-sweep, SVG <defs> path deduplication,
 * screen-reader accessibility invariants, and bytecode-free native AST emission.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadAvm1RuntimeIntoSandbox } from './invariants/harness';
import { transpileSwfToAst } from '../src/utils/swfAstParser';
import { buildFlashArcadeSampleSwf, buildFlashPendulumSampleSwf } from '../src/utils/swfSampleBuilder';
import {
  buildTakeoverSkillOptions,
  distillSwfStatesToNativeCartridge,
  generateEcoCheckpoints,
  inferRecommendedFormat,
  normalizeCapturedSnapshot,
} from '../src/utils/swfNativeDistiller';
import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
  isAstBytecode,
} from '../src/utils/astBytecode';

class MockEl {
  tagName: string;
  nodeType = 1;
  attrs: Record<string, string> = {};
  children: MockEl[] = [];
  style: Record<string, string> = {};
  textContent = '';
  parentNode: MockEl | null = null;
  constructor(tag: string) {
    this.tagName = tag;
  }
  get childNodes() {
    return this.children;
  }
  setAttribute(k: string, v: string) {
    this.attrs[k] = String(v);
  }
  getAttribute(k: string) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
  removeAttribute(k: string) {
    delete this.attrs[k];
  }
  appendChild(child: MockEl) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child: MockEl, refNode: MockEl | null) {
    if (!refNode) return this.appendChild(child);
    if (child.parentNode) child.parentNode.removeChild(child);
    const idx = this.children.indexOf(refNode);
    child.parentNode = this;
    if (idx === -1) this.children.push(child);
    else this.children.splice(idx, 0, child);
    return child;
  }
  removeChild(child: MockEl) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    child.parentNode = null;
    return child;
  }
  replaceChildren(...nodes: MockEl[]) {
    this.children = [];
    for (const n of nodes) this.appendChild(n);
  }
  get firstChild() {
    return this.children[0] || null;
  }
  get nextSibling(): MockEl | null {
    if (!this.parentNode) return null;
    const idx = this.parentNode.children.indexOf(this);
    return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
  }
  get attributes() {
    return Object.entries(this.attrs).map(([name, value]) => ({ name, value }));
  }
  cloneNode(deep = false): MockEl {
    const copy = new MockEl(this.tagName);
    copy.attrs = { ...this.attrs };
    copy.style = { ...this.style };
    copy.textContent = this.textContent;
    if (deep) {
      for (const ch of this.children) {
        copy.appendChild(ch.cloneNode(true));
      }
    }
    return copy;
  }
  addEventListener() {}
  removeEventListener() {}
}

function loadAvm1Runtime() {
  const sandbox: any = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    JSON,
    Uint8Array,
    DataView,
    ArrayBuffer,
    TextDecoder,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() },
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  loadAvm1RuntimeIntoSandbox(sandbox);
  return sandbox.ASTAVM1Runtime;
}

function loadAstParser() {
  const compilerCode = fs.readFileSync(path.resolve('static/player/ast-compiler.js'), 'utf8');
  const sandbox: any = { console, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Map, Set };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(compilerCode, sandbox);
  return sandbox.ASTCompiler;
}

async function runSampleDistillTest(
  ASTAVM1Runtime: any,
  ASTCompiler: any,
  name: string,
  bytes: Uint8Array,
  expectedMinStates: number
) {
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const parsed = await transpileSwfToAst(ab, name, { preferNativeIntentLift: false });
  assert.equal(parsed.success, true, `${name} SWF parse failed`);
  const vmMatch = parsed.astSource.match(/\(:swf-vm\s+"([^"]+)"\)/);
  assert.ok(vmMatch && vmMatch[1], `${name} missing (:swf-vm ...) payload in astSource`);

  const doc = {
    createElementNS: (_ns: string, tag: string) => new MockEl(tag),
    createElement: (tag: string) => new MockEl(tag),
  };
  const stageSvg = new MockEl('svg');
  const container = new MockEl('g');
  stageSvg.appendChild(container);

  const runtime = new ASTAVM1Runtime(vmMatch[1], {
    doc,
    stageSvg,
    container,
    engine: { vars: {} },
  });
  runtime.mount(container, stageSvg);

  // 1. Capture single live state
  const snap1 = runtime.captureDistillationSnapshot();
  assert.ok(snap1.svgMarkup.length > 0, `${name}: initial snapshot SVG empty`);
  assert.ok(snap1.nodeCount > 0, `${name}: initial snapshot nodeCount = 0`);

  // 2. Bounded Auto-Sweep
  const swept = runtime.sweepDistillationStates({ maxStates: 8, budgetMs: 800 });
  assert.ok(
    swept.length >= expectedMinStates,
    `${name}: expected >= ${expectedMinStates} swept states, got ${swept.length}`
  );

  const normalizedStates = swept.map((s: any, idx: number) =>
    normalizeCapturedSnapshot(s, idx, name)
  );
  const recommendedFmt = inferRecommendedFormat(normalizedStates);
  const ecoCheckpoints = generateEcoCheckpoints(normalizedStates, name);
  assert.ok(ecoCheckpoints.length >= 1, `${name}: Eco checkpoint missing`);

  // 3. Distill into both Slide and Sim native cartridges
  for (const fmt of ['Slide', 'Sim'] as const) {
    const distilled = distillSwfStatesToNativeCartridge({
      id: `${name}-native-${fmt.toLowerCase()}`,
      title: `Native ${name} (${fmt})`,
      stage: 'KS3 CURRICULUM',
      format: fmt,
      states: normalizedStates,
      checkpoints: ecoCheckpoints,
      originalSwfBytes: parsed.svgMarkup.length + parsed.astSource.length,
    });

    // Core invariants
    assert.ok(!distilled.astSource.includes(':swf-vm'), `${name} (${fmt}): MUST NOT contain :swf-vm bytecode`);
    assert.ok(distilled.astSource.includes(`:type "${fmt}"`), `${name} (${fmt}): missing :type "${fmt}"`);
    assert.ok(distilled.astSource.includes('(:subtitles'), `${name} (${fmt}): missing :subtitles`);
    assert.ok(distilled.astSource.includes('(:interactive'), `${name} (${fmt}): missing :interactive checkpoints`);
    assert.ok(
      distilled.astSource.includes('(:use-skill "stepped-pager"') || distilled.astSource.includes(':action "step-slide"'),
      `${name} (${fmt}): missing native stepped-pager skill / step-slide gesture`
    );
    assert.ok(distilled.astSource.includes(':speak-var "stateText"'), `${name} (${fmt}): missing BSL/TTS speak-var gesture`);

    // Screen-reader & W3C SVG invariants
    assert.ok(distilled.svgMarkup.startsWith('<svg '), `${name} (${fmt}): invalid SVG root`);
    assert.ok(!distilled.svgMarkup.includes('<canvas'), `${name} (${fmt}): canvas forbidden`);
    assert.ok(distilled.svgMarkup.includes('role="button"'), `${name} (${fmt}): missing accessible button role`);
    assert.ok(distilled.svgMarkup.includes('tabindex="0"'), `${name} (${fmt}): missing keyboard tabindex`);
    assert.ok(distilled.svgMarkup.includes('aria-hidden="true"'), `${name} (${fmt}): missing decorative aria-hidden`);
    if (normalizedStates.length > 1) {
      assert.ok(distilled.svgMarkup.includes('display="none"'), `${name} (${fmt}): inactive states MUST use display="none"`);
    }

    // Verify S-Expression compiles cleanly in ASTCompiler
    if (ASTCompiler && typeof ASTCompiler.parse === 'function') {
      const astTree = ASTCompiler.parse(distilled.astSource);
      assert.ok(astTree, `${name} (${fmt}): ASTCompiler.parse returned empty`);
    }

    // Verify distilled .ast + .svg pair compiles directly into standalone .astb bytecode & round-trips
    const astbBytes = compileAstTextToBytecode(distilled.astSource, {
      svgMarkup: distilled.svgMarkup,
      idOverride: distilled.id,
      titleOverride: distilled.title,
    });
    assert.equal(isAstBytecode(astbBytes), true, `${name} (${fmt}): compiled .astb header invalid`);
    const roundTrip = decompileBytecodeToScene(astbBytes);
    assert.equal(roundTrip.id, distilled.id, `${name} (${fmt}): .astb round-trip id mismatch`);
    assert.equal(roundTrip.type, fmt, `${name} (${fmt}): .astb round-trip type mismatch`);
    assert.ok(
      typeof roundTrip.svgMarkup === 'string' && roundTrip.svgMarkup.includes('<svg'),
      `${name} (${fmt}): .astb round-trip missing embedded SVG`
    );
  }

  runtime.destroy();
  console.log(
    `✓ ${name}: swept ${swept.length} states, recommended=${recommendedFmt}, ` +
      `buttons=${normalizedStates[0].observedButtons.length}, vars=${Object.keys(normalizedStates[0].observedVars).length}`
  );
}

async function testPhase1And2EssenceCapture(ASTCompiler: any) {
  // 1. Phase 1: Direct 1-click .astb compilation from transpiled SWF
  const pendBytes = buildFlashPendulumSampleSwf();
  const ab = pendBytes.buffer.slice(pendBytes.byteOffset, pendBytes.byteOffset + pendBytes.byteLength) as ArrayBuffer;
  const parsed = await transpileSwfToAst(ab, 'pendulum-direct');
  assert.equal(parsed.success, true, 'pendulum direct parse failed');
  const directAstb = compileAstTextToBytecode(parsed.astSource, {
    svgMarkup: parsed.svgMarkup,
    idOverride: 'pendulum-direct',
    titleOverride: 'Pendulum Direct',
  });
  assert.equal(isAstBytecode(directAstb), true, 'Direct SWF .astb header invalid');
  const directRoundTrip = decompileBytecodeToScene(directAstb);
  assert.equal(directRoundTrip.id, 'pendulum-direct', 'Direct SWF .astb id mismatch');

  // 2. Phase 1 & 2: Takeover skill options + live variable gauge bindings + smart button inference
  const skillOpts = buildTakeoverSkillOptions([
    '(:use-skill "morph-mask-reveal" :mask "m1" :target "#mask1" :start-d "M0,0" :end-d "M10,10")',
    '(:use-skill "morph-mask-reveal" :mask "m1" :target "#mask1" :start-d "M0,0" :end-d "M10,10")',
    '(:use-skill "mode-screens" :mode-var "game_mode" :initial-mode 1 :max-mode 3)',
  ]);
  assert.equal(skillOpts.length, 2, 'Expected deduplicated takeover skill options');
  assert.equal(skillOpts[0].label, 'Morph Mask Reveal');

  const states = [
    normalizeCapturedSnapshot(
      {
        frameNumber: 1,
        totalFrames: 3,
        frameLabel: 'circuit_intro',
        width: 640,
        height: 400,
        svgMarkup: '<path d="M10 10 L100 10 L100 100 L10 100 Z" fill="#38bdf8"/>',
        nodeCount: 4,
        pathCount: 1,
        observedTexts: ['Circuit Lab', 'Voltage 3V'],
        observedButtons: [
          { id: 'b1', name: 'btn_reset', label: 'Reset', charId: 1, x: 20, y: 20, width: 80, height: 30 },
          { id: 'b2', name: 'btn_inc', label: 'Increase Voltage', charId: 2, x: 120, y: 20, width: 120, height: 30 },
          { id: 'b3', name: 'btn_quiz', label: 'Quiz Check', charId: 3, x: 260, y: 20, width: 100, height: 30 },
        ],
        observedVars: { voltage: 3, steadyConst: 10 },
        fingerprint: 'fp_1',
      },
      0,
      'Circuit Lab'
    ),
    normalizeCapturedSnapshot(
      {
        frameNumber: 2,
        totalFrames: 3,
        frameLabel: 'quiz_check',
        width: 640,
        height: 400,
        svgMarkup: '<path d="M10 10 L100 10 L100 100 L10 100 Z" fill="#38bdf8"/><circle cx="200" cy="200" r="24"/>',
        nodeCount: 5,
        pathCount: 1,
        observedTexts: ['Quiz Check', 'Voltage 9V'],
        observedButtons: [
          { id: 'b4', name: 'btn_back', label: 'Back', charId: 4, x: 20, y: 20, width: 80, height: 30 },
        ],
        observedVars: { voltage: 9, steadyConst: 10 },
        fingerprint: 'fp_2',
      },
      1,
      'Circuit Lab'
    ),
  ];

  const distilled = distillSwfStatesToNativeCartridge({
    id: 'circuit-lab-native',
    title: 'Circuit Lab',
    stage: 'KS3 CURRICULUM',
    format: 'Sim',
    states,
    checkpoints: generateEcoCheckpoints(states, 'Circuit Lab'),
    originalSwfBytes: 95000,
    takeoverSkills: skillOpts.map((s) => s.astLine),
  });

  assert.equal(distilled.metrics.promotedSkillCount, 2, 'Expected 2 promoted takeover skills');
  assert.equal(distilled.metrics.smartMatchedButtonCount, 4, 'Expected all 4 buttons semantically matched');
  assert.ok(distilled.svgMarkup.includes('id="sim-var-bar-voltage"'), 'Missing reactive variable gauge bar in SVG');
  assert.ok(
    distilled.astSource.includes(':target "#sim-var-bar-voltage" :attr "width"'),
    'Missing reactive gauge width binding in AST'
  );
  assert.ok(distilled.astSource.includes(':action "reset-vars"'), 'Reset button should emit reset-vars');
  assert.ok(distilled.astSource.includes(':step-var "voltage"'), 'Increase Voltage button should emit step-var');
  assert.ok(distilled.astSource.includes(':action "step-slide" :delta -1'), 'Back button should emit step-slide -1');
  assert.ok(distilled.astSource.includes('(:use-skill "morph-mask-reveal"'), 'Missing propagated morph-mask-reveal skill');
  if (ASTCompiler && typeof ASTCompiler.parse === 'function') {
    assert.ok(ASTCompiler.parse(distilled.astSource), 'Phase 2 distilled AST failed ASTCompiler.parse');
  }

  const astb = compileAstTextToBytecode(distilled.astSource, {
    svgMarkup: distilled.svgMarkup,
    idOverride: distilled.id,
    titleOverride: distilled.title,
  });
  assert.equal(isAstBytecode(astb), true, 'Phase 2 distilled .astb invalid');
  console.log(
    `✓ Phase 1+2 essence capture: direct .astb=${directAstb.byteLength}B, ` +
      `skills=${distilled.metrics.promotedSkillCount}, vars=${distilled.metrics.promotedVarCount}, ` +
      `smartButtons=${distilled.metrics.smartMatchedButtonCount}`
  );
}

(async () => {
  const ASTAVM1Runtime = loadAvm1Runtime();
  const ASTCompiler = loadAstParser();
  await runSampleDistillTest(ASTAVM1Runtime, ASTCompiler, 'flash-arcade-target', buildFlashArcadeSampleSwf(), 2);
  await runSampleDistillTest(ASTAVM1Runtime, ASTCompiler, 'flash-pendulum', buildFlashPendulumSampleSwf(), 2);
  await testPhase1And2EssenceCapture(ASTCompiler);
  console.log('ALL SWF RUN-TO-CONVERT DISTILLER TESTS PASSED!');
})();
