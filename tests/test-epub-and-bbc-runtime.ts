/**
 * tests/test-epub-and-bbc-runtime.ts
 * End-to-end verification suite for Lumina Player's two new offline legs:
 *  1. EPUB2/EPUB3 -> Native Pure-SVG + Zero-JS AST Books (BSL, TTS, Ink, 3-slot bookmarks)
 *  2. Clean-Room Zero-ROM BBC Micro / BBC BASIC II (.ssd/.dsd/.bas/.bbc) -> Lazy Pure-SVG Runtime
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import assert from 'node:assert/strict';

import { encodeStoredZipArchive, parseEpubArchive } from '../src/utils/epub/epubParser';
import { buildEpubCartridgeAst } from '../src/utils/epub/epubAstBuilder';
import {
  encodeTokenisedBbcBasic,
  encodeSsdWithBasic,
  decodeBbcDfsDisc,
  detokeniseBbcBasic,
  parseBbcBasicFile,
} from '../src/utils/bbc/bbcDiscDecoder';
import { buildBbcCartridgeAst } from '../src/utils/bbc/bbcAstBuilder';
import { importSingleCartridgeFileDetailed } from '../src/services/cartridgeImporter';
import { cartridgeNeedsStageKeyForwarding } from '../src/pages/player/playerTypes';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
    failed++;
  }
}

// Lightweight Pure-SVG DOM shim for Node testing
class MockEl {
  tagName: string;
  attrs: Record<string, string> = {};
  children: MockEl[] = [];
  textContent = '';
  listeners: Record<string, Array<(e?: any) => void>> = {};
  constructor(tag: string) { this.tagName = tag; }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k: string, v: string) { this.attrs[k] = String(v); }
  getAttribute(k: string) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c: MockEl) { this.children.push(c); return c; }
  removeChild(c: MockEl) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    return c;
  }
  addEventListener(type: string, fn: (e?: any) => void) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener(type: string, fn: (e?: any) => void) {
    const arr = this.listeners[type];
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  }
  querySelector(sel: string): MockEl | null {
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      if (this.attrs.id === id) return this;
      for (const ch of this.children) {
        const hit = ch.querySelector(sel);
        if (hit) return hit;
      }
    }
    return null;
  }
  querySelectorAll(sel: string): MockEl[] {
    const out: MockEl[] = [];
    const attrM = /^\[([^\]]+)\]$/.exec(sel.trim());
    const walk = (n: MockEl) => {
      if (attrM && attrM[1] in n.attrs) out.push(n);
      for (const ch of n.children) walk(ch);
    };
    walk(this);
    return out;
  }
  collectByTag(tag: string): MockEl[] {
    const out: MockEl[] = [];
    const walk = (n: MockEl) => {
      if (n.tagName === tag) out.push(n);
      for (const ch of n.children) walk(ch);
    };
    walk(this);
    return out;
  }
}

function createMockDoc() {
  const stageSvg = new MockEl('svg');
  const bgRect = new MockEl('rect'); bgRect.setAttribute('id', 'bbc-bg-rect');
  const gfxRoot = new MockEl('g'); gfxRoot.setAttribute('id', 'bbc-gfx-root');
  const textRoot = new MockEl('g'); textRoot.setAttribute('id', 'bbc-text-root');
  const btnRight = new MockEl('g'); btnRight.setAttribute('data-bbc-key', 'ArrowRight');
  const btnRun = new MockEl('g'); btnRun.setAttribute('data-bbc-act', 'run');
  stageSvg.appendChild(bgRect);
  stageSvg.appendChild(gfxRoot);
  stageSvg.appendChild(textRoot);
  stageSvg.appendChild(btnRight);
  stageSvg.appendChild(btnRun);
  return {
    stageSvg, bgRect, gfxRoot, textRoot, btnRight, btnRun,
    doc: { createElementNS: (_ns: string, tag: string) => new MockEl(tag) },
  };
}

function loadAstParser() {
  const ctx: any = { console, Math, Date, JSON, Buffer, RegExp, Array, Object, String, Number, Boolean, Map, Set };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const rel of ['static/player/ast-parser-gestures.js', 'static/player/ast-parser-ext.js', 'static/player/ast-parser.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  }
  return ctx.parseAst as (src: string) => any;
}

function loadBbcVmStack() {
  const ctx: any = { console, Math, Date, JSON, Buffer, Uint8Array, Int32Array, Float64Array, Map, Set, Object, Array, String, Number, Boolean, RegExp, TextDecoder };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-basic.js'), 'utf8'), ctx, { filename: 'ast-bbc-basic.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-vm.js'), 'utf8'), ctx, { filename: 'ast-bbc-vm.js' });
  return {
    BbcBasicVM: ctx.__AST_BBC_BASIC__.BbcBasicVM,
    ASTBbcRuntime: ctx.ASTBbcRuntime,
  };
}

function buildSampleEpubBytes(): Uint8Array {
  const containerXml = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;
  const opfXml = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>The Woodland Lantern</dc:title>
    <dc:creator>Eleanor Finch</dc:creator>
    <dc:language>en</dc:language>
  </metadata>
  <manifest>
    <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="ch1"/>
    <itemref idref="ch2"/>
  </spine>
</package>`;
  const ch1 = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter One</title></head>
<body><h1>Chapter 1: Into the Pines</h1>
<p>Pip carried a warm brass lantern along the mossy woodland trail &amp; listened to the owls.</p>
<p>Every leaf glittered beneath the silver moon as the path curved towards the brook.</p></body></html>`;
  const ch2 = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter Two</title></head>
<body><h1>Chapter 2: The Stone Bridge</h1>
<p>At the stone bridge, Pip found a carved wooden compass waiting on the moss.</p></body></html>`;

  return encodeStoredZipArchive([
    { name: 'mimetype', content: 'application/epub+zip' },
    { name: 'META-INF/container.xml', content: containerXml },
    { name: 'OEBPS/content.opf', content: opfXml },
    { name: 'OEBPS/ch1.xhtml', content: ch1 },
    { name: 'OEBPS/ch2.xhtml', content: ch2 },
  ]);
}

function makeMockFile(name: string, data: Uint8Array | string, type = 'application/octet-stream'): File {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return {
    name,
    size: bytes.byteLength,
    type,
    slice(start?: number, end?: number) {
      const s = start ?? 0;
      const e = end ?? bytes.byteLength;
      const sub = bytes.subarray(s, e);
      return {
        arrayBuffer: async () => sub.buffer.slice(sub.byteOffset, sub.byteOffset + sub.byteLength),
      } as Blob;
    },
    arrayBuffer: async () => buf,
    text: async () => new TextDecoder('utf-8').decode(bytes),
  } as unknown as File;
}

async function run() {
  console.log('\n=== Lumina EPUB & Clean-Room BBC Micro Runtime Verification ===\n');

  await test('Static CSP, zero-canvas, media-agnostic gesture bus, and < 20 KB gz BBC budget', () => {
    const basicSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-basic.js'), 'utf8');
    const vmSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-vm.js'), 'utf8');
    const combined = basicSrc + '\n' + vmSrc;
    assert.ok(!/\beval\s*\(/.test(combined), 'Must not use eval()');
    assert.ok(!/\bnew\s+Function\b/.test(combined), 'Must not use new Function');
    assert.ok(!/<canvas|getContext\s*\(\s*['"]2d['"]/i.test(combined), 'Must be 100% pure-SVG with zero <canvas>');
    assert.ok(!/window\.addEventListener\s*\(\s*['"]key/.test(vmSrc), 'Must route keyboard through site-gestures.js sink');

    const basicGz = zlib.gzipSync(Buffer.from(basicSrc, 'utf8')).byteLength;
    const vmGz = zlib.gzipSync(Buffer.from(vmSrc, 'utf8')).byteLength;
    const totalKb = (basicGz + vmGz) / 1024;
    console.log(`        [Budget] ast-bbc-basic.js=${(basicGz / 1024).toFixed(2)} KB gz + ast-bbc-vm.js=${(vmGz / 1024).toFixed(2)} KB gz = ${totalKb.toFixed(2)} KB gz (budget < 20 KB gz)`);
    assert.ok(totalKb < 20, `Combined BBC lazy runtime (${totalKb.toFixed(2)} KB gz) exceeded 20 KB gz budget`);

    // Ensure site-gestures*.js code has zero BBC/PICO8/EPUB format coupling
    const gestureFiles = fs.readdirSync(path.join(ROOT, 'static/player')).filter((f) => f.startsWith('site-gestures') && f.endsWith('.js'));
    for (const gf of gestureFiles) {
      const src = fs
        .readFileSync(path.join(ROOT, 'static/player', gf), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      assert.ok(!/\b(?:bbc|pico8|epub)\b/i.test(src), `${gf} must stay 100% format-agnostic`);
    }
  });

  await test('EPUB2/EPUB3 round-trip compiles to native Pure-SVG + Zero-JS storybook-reader + save-slots AST', async () => {
    const zipBytes = buildSampleEpubBytes();
    const epub = await parseEpubArchive(zipBytes, 'woodland-lantern.epub');
    assert.equal(epub.title, 'The Woodland Lantern');
    assert.equal(epub.author, 'Eleanor Finch');
    assert.equal(epub.chapterCount, 2);
    assert.ok(epub.pages.length >= 2, 'Expected at least 2 paginated book spreads');
    assert.ok(epub.pages[0].lines.join(' ').includes('brass lantern'), 'Decoded entity & paragraph text missing');

    const built = buildEpubCartridgeAst(epub, 'epub-woodland-lantern');
    assert.ok(built.svgMarkup.includes('id="book-page-0"'));
    assert.ok(built.svgMarkup.includes('id="btn-save-slot"'));
    assert.ok(!/<script/i.test(built.svgMarkup), 'SVG book stage must have zero <script>');

    const parseAst = loadAstParser();
    const parsed = parseAst(built.astSource);
    assert.equal(parsed.id, 'epub-woodland-lantern');
    assert.equal(parsed.type, 'Slide');
    assert.ok(parsed.skills.some((s: any) => s.id === 'storybook-reader'), 'Expected storybook-reader skill');
    assert.ok(parsed.skills.some((s: any) => s.id === 'save-slots'), 'Expected save-slots bookmark skill');
    assert.equal(parsed.subtitles.length, built.pageCount);
    assert.equal(parsed.keyframes.length, built.pageCount);
  });

  await test('EPUB parser decodes entities in a single pass and excludes script/style/nav/malformed markup safely', async () => {
    const adversarialCh = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Ignored Head</title><style>body{display:none}</style ></head>
<body>
  <h1>Security &amp;amp; Safety</h1>
  <nav><p>Navigation Noise</p></nav>
  <script type="text/javascript">var x = 1 < 2; alert("xss");</script >
  <style>p { color: red; }</style >
  <!-- hidden comment text -->
  <scr<script></script>ipt>alert("nested")</script >
  <p>Literal entity &amp;lt;b&amp;gt;stays escaped&amp;lt;/b&amp;gt; and 5 &lt; 10.</p>
  <div><p>Inside wrapper div.</p></div>
</body></html>`;
    const zipBytes = encodeStoredZipArchive([
      { name: 'mimetype', content: 'application/epub+zip' },
      {
        name: 'META-INF/container.xml',
        content: `<container><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>`,
      },
      {
        name: 'content.opf',
        content: `<package><metadata><dc:title>Entity &amp;amp; Markup Test</dc:title></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`,
      },
      { name: 'c1.xhtml', content: adversarialCh },
    ]);

    const epub = await parseEpubArchive(zipBytes, 'safe.epub');
    assert.equal(epub.title, 'Entity &amp; Markup Test', 'Must not double-unescape &amp;amp; in title');
    assert.equal(epub.pages[0].chapterTitle, 'Security &amp; Safety', 'Must not double-unescape heading');
    const fullText = epub.pages.map((p) => p.spokenText).join(' ');
    assert.ok(fullText.includes('Literal entity &lt;b&gt;stays escaped&lt;/b&gt; and 5 < 10.'), 'Single-pass entity decoding failed');
    assert.ok(fullText.includes('Inside wrapper div.'), 'Nested block inside div should be preserved');
    assert.ok(!fullText.includes('alert('), 'Script body must be excluded');
    assert.ok(!fullText.includes('color: red'), 'Style body must be excluded');
    assert.ok(!fullText.includes('Navigation Noise'), 'Nav subtree must be excluded');
    assert.ok(!fullText.includes('hidden comment'), 'Comments must be excluded');
    assert.ok(!fullText.includes('Ignored Head'), 'Head subtree must be excluded');

    const built = buildEpubCartridgeAst(epub, 'epub-safe-test');
    assert.ok(!/<script/i.test(built.svgMarkup), 'Compiled SVG must not contain <script>');
    assert.ok(built.svgMarkup.includes('&amp;lt;b&amp;gt;'), 'SVG output must XML-escape decoded literal entities');
  });

  await test('Acorn BBC BASIC II tokeniser/detokeniser & DFS .ssd disc round-trip with !BOOT CHAIN', () => {
    const demoBasic = [
      '10 MODE 1',
      '20 PRINT "HELLO BBC MICRO"',
      '30 FOR I=1 TO 5:PRINT I;:NEXT',
      '40 IF I>5 THEN GOTO 60',
      '50 REM SKIPPED LINE',
      '60 CHAIN "LEVEL2"',
    ].join('\n');
    const level2Basic = '10 PRINT "WELCOME TO LEVEL 2"\n20 END';

    const tokenised = encodeTokenisedBbcBasic(demoBasic);
    const detok = detokeniseBbcBasic(tokenised);
    assert.ok(detok.includes('10 MODE 1'), 'Detokeniser must recover MODE 1');
    assert.ok(detok.includes('GOTO 60'), 'Detokeniser must decode 0x8D 3-byte line ref');
    assert.ok(detok.includes('CHAIN "LEVEL2"'), 'Detokeniser must recover CHAIN');

    const ssd = encodeSsdWithBasic('CLASSROOM', [
      { name: '!BOOT', data: new TextEncoder().encode('CHAIN "DEMO"\r') },
      { name: 'DEMO', data: tokenised },
      { name: 'LEVEL2', data: encodeTokenisedBbcBasic(level2Basic) },
    ]);
    const decoded = decodeBbcDfsDisc(ssd, 'classroom.ssd');
    assert.equal(decoded.format, 'ssd');
    assert.equal(decoded.discTitle, 'CLASSROOM');
    assert.equal(decoded.entryFile, 'DEMO');
    assert.ok(decoded.allBasicFiles['DEMO'] && decoded.allBasicFiles['LEVEL2'], 'Both disc programs must be extracted');

    const built = buildBbcCartridgeAst(decoded, 'bbc-classroom');
    const parseAst = loadAstParser();
    const parsed = parseAst(built.astSource);
    assert.equal(parsed.id, 'bbc-classroom');
    assert.ok(typeof parsed.bbcVm === 'string' && parsed.bbcVm.length > 20, 'Parser must linearly extract (:bbc-vm)');
    assert.equal(parsed.controls['media-input'], true);
    assert.equal(parsed.controls['arrow-step'], false);
  });

  await test('Clean-Room Pure-SVG BBC BASIC II runtime: VDU vectors, PROCs, SOUND, Teletext, INKEY(-122), CHAIN & budget guardrail', () => {
    const { ASTBbcRuntime } = loadBbcVmStack();
    const prog1 = [
      '10 MODE 1',
      '20 GCOL 0, 2',
      '30 MOVE 100, 100: DRAW 400, 500',
      '40 MOVE 200, 200: MOVE 500, 200: PLOT 85, 350, 600',
      '50 MOVE 600, 300: PLOT 153, 700, 300',
      '60 SOUND 1, -15, 101, 10',
      '70 DATA 10, 20, 30',
      '80 READ A, B, C: TOTAL = FNsum(A, B) + C',
      '90 PROCscore(TOTAL)',
      '100 IF INKEY(-122) THEN PRINT "RIGHT_KEY": CHAIN "NEXTPROG"',
      '110 GOTO 100',
      '200 DEF FNsum(X, Y)',
      '210 = X + Y',
      '300 DEF PROCscore(V)',
      '310 LOCAL A: A = 999: PRINT "SCORE=";V',
      '320 ENDPROC',
    ].join('\n');
    const prog2 = '10 MODE 7\n20 PRINT CHR$(130);"LEVEL TWO TELETEXT"\n30 END';

    const mock = createMockDoc();
    let registeredSink: any = null;
    let unregisteredId: string | null = null;
    const fakeEngine = {
      isPlaying: true,
      muted: true,
      vars: { bbc_mode: 7, bbc_line: 0, bbc_ticks: 0 },
      gestures: {
        registerMediaInputSink(id: string, spec: any) { registeredSink = { id, spec }; },
        unregisterMediaInputSink(id: string) { unregisteredId = id; },
      },
    };

    const vmInst = new ASTBbcRuntime(
      { v: 1, title: 'BBC Test', entryFile: 'MAIN', basic: prog1, files: { MAIN: prog1, NEXTPROG: prog2 } },
      { engine: fakeEngine, doc: mock.doc, stageSvg: mock.stageSvg }
    );
    vmInst.mount(mock.stageSvg, mock.stageSvg);

    // Verify decoupled sink registration, vector primitives, LOCAL isolation, SOUND log, and infinite-loop budget guardrail
    assert.equal(registeredSink?.id, 'bbc-vm');
    assert.equal(registeredSink?.spec?.exclusiveKeyboard, true);
    assert.equal(vmInst.modeNum, 1);
    assert.ok(mock.gfxRoot.collectByTag('line').length >= 1, 'Expected SVG <line> from DRAW');
    assert.ok(mock.gfxRoot.collectByTag('polygon').length >= 1, 'Expected SVG <polygon> from PLOT 85 filled triangle');
    assert.ok(mock.gfxRoot.collectByTag('circle').length >= 1, 'Expected SVG <circle> from PLOT 153 filled circle');
    assert.equal(vmInst._soundLog.length, 1, 'Expected SOUND call recorded');
    assert.equal(vmInst._soundLog[0].pitch, 101);
    assert.equal(vmInst.basicVm.vars.A, 10, 'LOCAL A inside PROC must restore caller A=10');
    assert.equal(vmInst.basicVm.vars.TOTAL, 60, 'FNsum(10,20)+30 should equal 60');
    assert.ok(vmInst.basicVm.budgetHits >= 1, 'Cooperative loop guardrail must trigger without hanging');

    // Feed ArrowRight via decoupled media input sink -> triggers INKEY(-122) -> CHAIN "NEXTPROG" -> MODE 7 Teletext!
    const consumed = registeredSink.spec.onInput({ channel: 'key-down', code: 'ArrowRight', key: 'ArrowRight' });
    assert.ok(consumed && consumed.consumed, 'ArrowRight must be consumed by BBC sink');
    vmInst.step();
    assert.equal(vmInst.modeNum, 7, 'CHAIN "NEXTPROG" must switch to MODE 7');
    const textEls = mock.textRoot.collectByTag('text');
    const renderedText = textEls.map((e) => e.textContent).join(' ');
    assert.ok(renderedText.includes('LEVEL TWO TELETEXT'), `Expected Teletext text in SVG, got: ${renderedText}`);
    assert.ok(textEls.some((e) => e.attrs.fill === '#00ff00'), 'Teletext CHR$(130) must colour text green (#00ff00)');

    // Reset & Destroy
    vmInst.reset();
    assert.equal(vmInst.modeNum, 1, 'reset() must reboot entry program');
    vmInst.destroy();
    assert.equal(unregisteredId, 'bbc-vm', 'destroy() must unregister decoupled media sink');
  });

  await test('Unified importer auto-detects .epub, .ssd, and .bas files and passes safeguard + key-forwarding checks', async () => {
    const saved: any[] = [];
    const epubFile = makeMockFile('woodland.epub', buildSampleEpubBytes(), 'application/epub+zip');
    const epubRes = await importSingleCartridgeFileDetailed(epubFile, (c) => saved.push(c));
    assert.equal(epubRes.detectedFormat, 'epub');
    assert.equal(epubRes.cartridge.type, 'Slide');
    assert.equal(cartridgeNeedsStageKeyForwarding(epubRes.cartridge), false);

    const ssdBytes = encodeSsdWithBasic('MATHS', [{ name: 'PLOTTER', data: encodeTokenisedBbcBasic('10 MODE 1\n20 DRAW 640,512\n30 END') }]);
    const ssdFile = makeMockFile('maths-plotter.ssd', ssdBytes);
    const ssdRes = await importSingleCartridgeFileDetailed(ssdFile, (c) => saved.push(c));
    assert.equal(ssdRes.detectedFormat, 'bbc-basic');
    assert.equal(ssdRes.cartridge.type, 'Sim');
    assert.equal(cartridgeNeedsStageKeyForwarding(ssdRes.cartridge), true);

    const basFile = makeMockFile('hello.bas', '10 PRINT "BBC MICRO"\n20 END', 'text/plain');
    const basRes = await importSingleCartridgeFileDetailed(basFile, (c) => saved.push(c));
    assert.equal(basRes.detectedFormat, 'bbc-basic');
    assert.equal(saved.length, 3);
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
