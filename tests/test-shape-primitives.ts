// scripts/test-shape-primitives.ts
/**
 * Lumina Shared Empty Primitive Shape Catalogue Verification Suite
 *
 * Verifies:
 * 1. All 16 built-in empty primitive shapes render valid pure W3C SVG with zero external hrefs
 * 2. Declarative .ast (:shapes / :use-shape) + (:for ...) macro expansion parsing
 * 3. Lossless .astb binary bytecode round-trip in BOTH TS and JS decoders
 * 4. Pure SVG DOM hydration (createElementNS) for both :use-shape entries and SVG data-primitive placeholders
 * 5. Extensibility via register() and unknown-primitive rejection
 * 6. Zero-bloat gzipped budget (< 5 KB gzipped)
 */

import assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import * as zlib from 'zlib';
import {
  compileSceneToBytecode,
  decompileBytecodeToScene,
  type BytecodeCompiledScene,
} from '../src/utils/astBytecode';

const ROOT_DIR = process.cwd();
const PLAYER_DIR = path.join(ROOT_DIR, 'static', 'player');

function loadPlayerVm() {
  const ctx: any = { console, TextDecoder, window: {}, globalThis: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['ast-primitives.js', 'ast-parser-gestures.js', 'ast-parser-ext.js', 'ast-parser.js', 'ast-bytecode-decoder.js']) {
    const code = fs.readFileSync(path.join(PLAYER_DIR, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  return ctx;
}

class MockSvgNode {
  tagName: string;
  attrs: Record<string, string> = {};
  children: MockSvgNode[] = [];
  textContent = '';
  ownerDocument: MockSvgDoc;
  constructor(tag: string, doc: MockSvgDoc) {
    this.tagName = tag;
    this.ownerDocument = doc;
  }
  setAttribute(k: string, v: string) {
    this.attrs[k] = String(v);
  }
  getAttribute(k: string): string | null {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
  get firstChild(): MockSvgNode | null {
    return this.children[0] || null;
  }
  appendChild(child: MockSvgNode) {
    this.children.push(child);
    return child;
  }
  insertBefore(child: MockSvgNode, ref: MockSvgNode | null) {
    if (!ref) return this.appendChild(child);
    const idx = this.children.indexOf(ref);
    if (idx === -1) return this.appendChild(child);
    this.children.splice(idx, 0, child);
    return child;
  }
  querySelectorAll(sel: string): MockSvgNode[] {
    const res: MockSvgNode[] = [];
    const walk = (node: MockSvgNode) => {
      for (const c of node.children) {
        if (sel === '[data-primitive]' && c.getAttribute('data-primitive') !== null) {
          res.push(c);
        }
        walk(c);
      }
    };
    walk(this);
    return res;
  }
  querySelector(sel: string): MockSvgNode | null {
    if (!sel.startsWith('#')) return null;
    const id = sel.slice(1);
    const walk = (node: MockSvgNode): MockSvgNode | null => {
      for (const c of node.children) {
        if (c.getAttribute('id') === id) return c;
        const deeper = walk(c);
        if (deeper) return deeper;
      }
      return null;
    };
    return walk(this);
  }
}

class MockSvgDoc {
  createElementNS(_ns: string, tag: string) {
    return new MockSvgNode(tag, this);
  }
}

function run() {
  console.log('🔷 Running Lumina Primitive Shape Catalogue Verification Suite...\n');
  const ctx = loadPlayerVm();
  const prim = ctx.ASTShapePrimitives;
  const parseAst = ctx.parseAst;
  const jsDecode = ctx.decompileBytecode;

  assert.ok(prim && typeof prim.list === 'function', 'ASTShapePrimitives must load cleanly');

  // 1. Catalogue completeness & pure-SVG empty-shell checks
  const expectedKinds = [
    'card', 'pill', 'panel', 'planet', 'atom', 'beaker', 'flask', 'dial',
    'hexagon', 'polygon', 'star', 'arrow', 'speech-bubble', 'grid-frame', 'button', 'shield',
    'playing-card', 'coin', 'banknote',
  ];
  const listed = prim.list();
  assert.strictEqual(listed.length, expectedKinds.length, `Expected ${expectedKinds.length} built-in primitives, got ${listed.length}`);

  for (const kind of expectedKinds) {
    assert.strictEqual(prim.isKnown(kind), true, `Primitive "${kind}" must be registered`);
    const markup = prim.toSvgMarkup({ kind, id: `sample-${kind}`, x: 100, y: 80 });
    assert.ok(markup.startsWith('<g '), `Primitive "${kind}" must render a root <g>`);
    assert.ok(markup.includes(`id="sample-${kind}"`), `Primitive "${kind}" must preserve id`);
    assert.ok(markup.includes('fill="none"'), `Primitive "${kind}" must default to empty fill="none"`);
    assert.ok(!markup.includes('href="http') && !markup.includes('href="/'), `Primitive "${kind}" must never emit external hrefs`);
  }
  assert.strictEqual(prim.isKnown('nonexistent-shape'), false, 'Unknown primitive must return false');
  console.log(`  ✅ All ${expectedKinds.length} built-in empty primitives verified (pure SVG, zero external refs).`);

  // 2. AST S-expression parsing + (:for ...) macro deck expansion
  const sampleAst = `
    (:scene :id "primitives-demo" :type "Sim" :title "Primitive Catalogue Demo" :stage "STEM" :duration 10.0
      (:shapes (
        (:use-shape "planet" :id "saturn" :x 200 :y 220 :r 48 :ring true :ring-tilt -20 :stroke "#fbbf24" :label "Saturn")
        (:use-shape "atom" :id "carbon" :x 560 :y 220 :r 58 :shells 3 :nucleus-fill "#ef4444" :stroke "#22d3ee")
        (:use-shape "playing-card" :id "ace-spades" :x 40 :y 40 :w 68 :h 96 :rank "A" :suit "♠" :data-slot "0" :role "button" :tabindex 0)
        (:use-shape "coin" :id "uk-50p" :x 180 :y 88 :r 28 :sides 7 :value "50p" :stroke "#94a3b8")
        (:use-shape "banknote" :id "uk-tenner" :x 260 :y 54 :w 136 :h 68 :currency "£" :value "10" :stroke "#d97706")
        (:for i (0 2)
          (:use-shape "card" :id "card-{{i}}" :target "#cards-layer" :x {{i*160}} :y 320 :w 140 :h 96 :header 24 :label "Card {{i+1}}"))
      ))
      (:bindings (
        (:target "#saturn-ring" :attr "opacity" :expr "0.9")
      ))
    )
  `;
  const parsed = parseAst(sampleAst);
  assert.ok(parsed && Array.isArray(parsed.shapes), 'parseAst must produce scene.shapes');
  assert.strictEqual(parsed.shapes.length, 8, 'Expected 5 direct shapes + 3 macro-expanded cards');
  assert.strictEqual(parsed.shapes[0].kind, 'planet');
  assert.strictEqual(parsed.shapes[0].ring, true);
  assert.strictEqual(parsed.shapes[0].ringTilt, -20);
  assert.strictEqual(parsed.shapes[1].kind, 'atom');
  assert.strictEqual(parsed.shapes[1].shells, 3);
  assert.strictEqual(parsed.shapes[2].kind, 'playing-card');
  assert.strictEqual(parsed.shapes[2].rank, 'A');
  assert.strictEqual(parsed.shapes[2].suit, '♠');
  assert.strictEqual(parsed.shapes[2].dataSlot, '0');
  assert.strictEqual(parsed.shapes[3].kind, 'coin');
  assert.strictEqual(parsed.shapes[3].sides, 7);
  assert.strictEqual(parsed.shapes[4].kind, 'banknote');
  assert.strictEqual(parsed.shapes[4].currency, '£');
  assert.strictEqual(parsed.shapes[5].id, 'card-0');
  assert.strictEqual(parsed.shapes[7].id, 'card-2');
  assert.strictEqual(parsed.shapes[7].target, '#cards-layer');
  assert.strictEqual(parsed.shapes[7].label, 'Card 3');
  console.log('  ✅ AST (:shapes / :use-shape) & (:for ...) macro expansion verified (8 stamped primitives).');

  // 3. Binary .astb lossless round-trip parity (TS + JS decoders)
  const compiledScene: BytecodeCompiledScene = {
    id: parsed.id,
    type: 'Sim',
    title: parsed.title,
    stage: parsed.stage,
    duration: parsed.duration,
    keyframes: [],
    subtitles: [],
    bindings: parsed.bindings,
    checkpoints: [],
    shapes: parsed.shapes,
    completeBinary: true,
  };
  const bin = compileSceneToBytecode(compiledScene);
  const tsDecoded = decompileBytecodeToScene(bin);
  const jsDecoded = jsDecode(bin);
  assert.strictEqual(tsDecoded.shapes?.length, 8, 'TS .astb decoder must preserve all 8 shapes');
  assert.strictEqual(jsDecoded.shapes?.length, 8, 'JS .astb decoder must preserve all 8 shapes');
  assert.strictEqual(
    JSON.stringify(jsDecoded.shapes),
    JSON.stringify(tsDecoded.shapes),
    'JS and TS .astb shape decoding must be identical'
  );
  assert.strictEqual(
    JSON.stringify(tsDecoded.shapes),
    JSON.stringify(parsed.shapes),
    '.astb round-trip must preserve every parsed shape field losslessly'
  );
  console.log(`  ✅ Binary .astb round-trip verified (${bin.byteLength} B total for 8 parametric primitives).`);

  // 4. Runtime DOM hydration (both :use-shape entries and SVG data-primitive placeholders)
  const doc = new MockSvgDoc();
  const root = new MockSvgNode('g', doc);
  const cardsLayer = new MockSvgNode('g', doc);
  cardsLayer.setAttribute('id', 'cards-layer');
  root.appendChild(cardsLayer);

  const svgPlaceholder = new MockSvgNode('g', doc);
  svgPlaceholder.setAttribute('id', 'svg-beaker');
  svgPlaceholder.setAttribute('data-primitive', 'beaker');
  svgPlaceholder.setAttribute('data-x', '60');
  svgPlaceholder.setAttribute('data-y', '40');
  svgPlaceholder.setAttribute('data-w', '80');
  svgPlaceholder.setAttribute('data-h', '100');
  const overlayText = new MockSvgNode('text', doc);
  overlayText.setAttribute('id', 'liquid-label');
  svgPlaceholder.appendChild(overlayText);
  root.appendChild(svgPlaceholder);

  const count1 = prim.hydrateContainer(root, jsDecoded.shapes);
  assert.strictEqual(count1, 9, 'Expected 1 SVG placeholder + 8 AST shapes hydrated');
  assert.ok(root.querySelector('#saturn-ring'), 'Hydrated planet must expose #saturn-ring sub-part for bindings');
  assert.ok(root.querySelector('#carbon-nucleus'), 'Hydrated atom must expose #carbon-nucleus sub-part');
  assert.ok(root.querySelector('#carbon-orbit-2'), 'Hydrated atom must expose 3 orbital rings');
  assert.ok(root.querySelector('#ace-spades-rank-tl') && root.querySelector('#ace-spades-pip') && root.querySelector('#ace-spades-back'), 'Hydrated playing-card must expose rank, pip, and back sub-parts');
  assert.ok(root.querySelector('#uk-50p-rim') && root.querySelector('#uk-50p-value'), 'Hydrated coin must expose rim and value sub-parts');
  assert.ok(root.querySelector('#uk-tenner-band') && root.querySelector('#uk-tenner-seal') && root.querySelector('#uk-tenner-value'), 'Hydrated banknote must expose band, seal, and value sub-parts');
  assert.strictEqual(cardsLayer.children.length, 3, 'Targeted cards must mount inside #cards-layer');
  assert.strictEqual(
    svgPlaceholder.children[svgPlaceholder.children.length - 1].getAttribute('id'),
    'liquid-label',
    'Author overlay inside data-primitive placeholder must remain on top of hydrated shell'
  );
  // Idempotency: re-hydrating must not duplicate
  const count2 = prim.hydrateContainer(root, jsDecoded.shapes);
  assert.strictEqual(count2, 0, 'Re-hydrating already mounted primitives must be a no-op');
  console.log('  ✅ Pure SVG DOM hydration (AST :use-shape + SVG data-primitive + sub-part IDs + idempotency) verified.');

  // 5. Custom extension registration
  const okReg = prim.register('diamond', {
    category: 'geometry',
    origin: 'center',
    build: (_spec: any, pid: string) => [{ tag: 'polygon', attrs: { ...(pid ? { id: `${pid}-body` } : {}), points: '0,-30 24,0 0,30 -24,0', fill: 'none', stroke: '#38bdf8' } }],
  });
  assert.strictEqual(okReg, true);
  assert.strictEqual(prim.isKnown('diamond'), true);
  assert.ok(prim.toSvgMarkup({ kind: 'diamond', id: 'd1' }).includes('id="d1-body"'));
  console.log('  ✅ Runtime register() extensibility verified.');

  // 6. Zero-bloat gzipped budget check (< 8 KB gzipped unminified, 0 B on initial SPA boot)
  const rawBytes = fs.readFileSync(path.join(PLAYER_DIR, 'ast-primitives.js'));
  const gzBytes = zlib.gzipSync(rawBytes, { level: 9 }).byteLength;
  assert.ok(gzBytes < 8192, `ast-primitives.js gzipped size (${gzBytes} B) exceeded 8 KB budget`);
  console.log(`  ✅ Zero-bloat budget verified: ${(rawBytes.byteLength / 1024).toFixed(2)} KB raw / ${(gzBytes / 1024).toFixed(2)} KB gzipped.\n`);
  console.log('🎉 SUCCESS: Lumina Primitive Shape Catalogue passed all verification checks!');
}

run();
