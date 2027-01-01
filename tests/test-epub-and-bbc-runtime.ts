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
import { importSingleCartridgeFileDetailed } from '../src/surfaces/player/services/cartridgeImporter';
import { cartridgeNeedsStageKeyForwarding } from '../src/surfaces/player/pages/player/playerTypes';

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
  const ctx: any = { console, Math, Date, JSON, Buffer, Uint8Array, Uint16Array, Int32Array, Float64Array, Map, Set, Object, Array, String, Number, Boolean, RegExp, TextDecoder };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-basic.js'), 'utf8'), ctx, { filename: 'ast-bbc-basic.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-6502.js'), 'utf8'), ctx, { filename: 'ast-bbc-6502.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-vm.js'), 'utf8'), ctx, { filename: 'ast-bbc-vm.js' });
  return {
    BbcBasicVM: ctx.__AST_BBC_BASIC__.BbcBasicVM,
    BbcModelB6502: ctx.__AST_BBC_6502__.BbcModelB6502,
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

  await test('Static CSP, zero-canvas, media-agnostic gesture bus, and strict BBC lazy budgets', () => {
    const basicSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-basic.js'), 'utf8');
    const vmSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-vm.js'), 'utf8');
    const cpuSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-bbc-6502.js'), 'utf8');
    const combined = basicSrc + '\n' + vmSrc + '\n' + cpuSrc;
    assert.ok(!/\beval\s*\(/.test(combined), 'Must not use eval()');
    assert.ok(!/\bnew\s+Function\b/.test(combined), 'Must not use new Function');
    assert.ok(!/<canvas|getContext\s*\(\s*['"]2d['"]/i.test(combined), 'Must be 100% pure-SVG with zero <canvas>');
    assert.ok(!/window\.addEventListener\s*\(\s*['"]key/.test(vmSrc), 'Must route keyboard through site-gestures.js sink');

    const basicGz = zlib.gzipSync(Buffer.from(basicSrc, 'utf8')).byteLength;
    const vmGz = zlib.gzipSync(Buffer.from(vmSrc, 'utf8')).byteLength;
    const cpuGz = zlib.gzipSync(Buffer.from(cpuSrc, 'utf8')).byteLength;
    const coreKb = (basicGz + vmGz) / 1024;
    const cpuKb = cpuGz / 1024;
    console.log(`        [Budget] basic=${(basicGz / 1024).toFixed(2)} KB + vm=${(vmGz / 1024).toFixed(2)} KB = ${coreKb.toFixed(2)} KB gz (< 24 KB); lazy 6502=${cpuKb.toFixed(2)} KB gz (< 10 KB)`);
    assert.ok(coreKb < 24, `Combined BBC BASIC + VDU core (${coreKb.toFixed(2)} KB gz) exceeded 24 KB gz budget`);
    assert.ok(cpuKb < 10, `Lazy BBC Model B 6502 co-processor (${cpuKb.toFixed(2)} KB gz) exceeded 10 KB gz budget`);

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

    const classicBas = makeMockFile('shapes.bas', 'SCREEN 12\nCOLOR 14, 1\nLOCATE 2, 4\nLINE (10,10)-(120,80), 4, BF\nCIRCLE (160,100), 30, 2\nBEEP', 'text/plain');
    const classicRes = await importSingleCartridgeFileDetailed(classicBas, (c) => saved.push(c));
    assert.equal(classicRes.detectedFormat, 'bbc-basic');
    assert.equal(classicRes.cartridge.version, 'Classic BASIC');
    assert.equal(saved.length, 4);
  });

  await test('Classic BASIC dialect & BBC BASIC II extensions (UDG VDU 23, VDU 5, ON...PROC, DIM/?/!, OPENIN/BGET#)', () => {
    const { ASTBbcRuntime } = loadBbcVmStack();

    // 1. Classic / School BASIC program
    const classicSrc = [
      '10 SCREEN 12',
      '20 COLOR 14, 1',
      '30 LOCATE 3, 5: PRINT "CLASSIC OK"',
      '40 LINE (10, 10)-(80, 50), 4, BF',
      '50 CIRCLE (150, 90), 25, 2',
      '60 PSET (200, 100), 15',
      '70 A = 1: B = 9: SWAP A, B',
      '80 S = 0: I = 1',
      '90 WHILE I <= 4: S = S + I: I = I + 1: WEND',
      '100 BEEP: END',
    ].join('\n');
    const m1 = createMockDoc();
    const rt1 = new ASTBbcRuntime({ v: 2, dialect: 'classic-basic', basic: classicSrc, files: {} }, { doc: m1.doc, stageSvg: m1.stageSvg });
    rt1.mount(m1.stageSvg, m1.stageSvg);
    assert.equal(rt1.basicVm.vars.A, 9, 'SWAP must swap A and B');
    assert.equal(rt1.basicVm.vars.B, 1);
    assert.equal(rt1.basicVm.vars.S, 10, 'WHILE/WEND sum 1..4 must equal 10');
    assert.ok(m1.gfxRoot.collectByTag('rect').length >= 2, 'LINE BF + PSET must render SVG rects');
    assert.ok(m1.gfxRoot.collectByTag('circle').length >= 1, 'CIRCLE must render SVG circle');
    assert.ok(rt1._soundLog.length >= 1, 'BEEP must emit tone');
    rt1.destroy();

    // 2. BBC BASIC II UDG (VDU 23), VDU 5, ON...PROC, DIM byte block + ?/!/$, OPENIN/BGET#
    const bbcAdv = [
      '10 MODE 1',
      '20 VDU 23, 224, 255, 129, 129, 255, 0, 0, 0, 0',
      '30 PRINT CHR$(224)',
      '40 VDU 5: MOVE 200, 400: PRINT "GFXTXT": VDU 4',
      '50 DIM BUF% 32',
      '60 BUF%?0 = 65: BUF%!4 = 123456: $(BUF%+8) = "ACORN"',
      '70 R1 = BUF%?0: R2 = BUF%!4: R3$ = $(BUF%+8)',
      '80 CH = OPENIN("DATA.BIN"): B1 = BGET#CH: B2 = BGET#CH: CLOSE#CH',
      '90 K = 2: ON K PROCone, PROCtwo',
      '100 END',
      '200 DEF PROCone: HIT = 1: ENDPROC',
      '210 DEF PROCtwo: HIT = 2: ENDPROC',
    ].join('\n');
    const dataB64 = Buffer.from([0x42, 0x7f]).toString('base64');
    const m2 = createMockDoc();
    const rt2 = new ASTBbcRuntime(
      { v: 2, dialect: 'bbc-basic', basic: bbcAdv, files: {}, bins: { 'DATA.BIN': { b64: dataB64, loadAddr: 0x3000, execAddr: 0x3000, length: 2 } } },
      { doc: m2.doc, stageSvg: m2.stageSvg }
    );
    rt2.mount(m2.stageSvg, m2.stageSvg);
    assert.equal(rt2.basicVm.vars.R1, 65, 'Byte indirection BUF%?0 failed');
    assert.equal(rt2.basicVm.vars.R2, 123456, '32-bit word indirection BUF%!4 failed');
    assert.equal(rt2.basicVm.vars.R3$, 'ACORN', 'String indirection $(BUF%+8) failed');
    assert.equal(rt2.basicVm.vars.B1, 0x42, 'OPENIN/BGET# byte 0 failed');
    assert.equal(rt2.basicVm.vars.B2, 0x7f, 'OPENIN/BGET# byte 1 failed');
    assert.equal(rt2.basicVm.vars.HIT, 2, 'ON K PROC must dispatch PROCtwo');
    assert.ok(m2.textRoot.collectByTag('path').length >= 1, 'VDU 23 UDG must render crisp Pure-SVG <path> glyph');
    assert.ok(m2.gfxRoot.collectByTag('text').some((t) => t.textContent === 'G'), 'VDU 5 must render text at graphics cursor');
    rt2.destroy();
  });

  await test('Clean-Room 6502 Model B Co-Processor: USR/CALL inline machine code, standalone .ssd 6502 disc, Pure-SVG Screen RAM & BYO-ROMs', () => {
    const { ASTBbcRuntime, BbcModelB6502 } = loadBbcVmStack();

    // 1. BBC BASIC assembling 6502 machine code into DIM block and invoking via USR():
    //    LDA #'H' (A9 48), JSR &FFEE (20 EE FF), LDA #'I' (A9 49), JSR &FFEE (20 EE FF),
    //    SED (F8), CLC (18), LDA #$15 (A9 15), ADC #$27 (69 27 -> BCD $42!), CLD (D8), RTS (60)
    const callProg = [
      '10 MODE 7',
      '20 DIM CODE% 32',
      '30 CODE%?0=&A9:CODE%?1=&48:CODE%?2=&20:CODE%?3=&EE:CODE%?4=&FF',
      '40 CODE%?5=&A9:CODE%?6=&49:CODE%?7=&20:CODE%?8=&EE:CODE%?9=&FF',
      '50 CODE%?10=&F8:CODE%?11=&18:CODE%?12=&A9:CODE%?13=&15:CODE%?14=&69:CODE%?15=&27:CODE%?16=&D8:CODE%?17=&60',
      '60 RES% = USR(CODE%) AND &FF',
      '70 END',
    ].join('\n');
    const m1 = createMockDoc();
    const rt1 = new ASTBbcRuntime({ v: 2, dialect: 'bbc-basic', needs6502: true, basic: callProg, files: {} }, { doc: m1.doc, stageSvg: m1.stageSvg });
    rt1.mount(m1.stageSvg, m1.stageSvg);
    assert.equal(rt1.basicVm.vars['RES%'], 0x42, '6502 BCD ADC ($15 + $27 = $42) via USR() must return 0x42');
    const rendered1 = m1.textRoot.collectByTag('text').map((e) => e.textContent).join('');
    assert.ok(rendered1.includes('HI'), `6502 OSWRCH (&FFEE) must output "HI" to Pure-SVG VDU, got: ${rendered1}`);
    rt1.destroy();

    // 2. Standalone 6502 machine-code .ssd disc with !BOOT `*RUN DEMO65` writing directly to Mode 7 Screen RAM (&7C00):
    //    LDA #'B' (A9 42), STA $7C00 (8D 00 7C), LDA #'B' (A9 42), STA $7C01 (8D 01 7C), LDA #'C' (A9 43), STA $7C02 (8D 02 7C), RTS (60)
    const bin6502 = new Uint8Array([0xa9, 0x42, 0x8d, 0x00, 0x7c, 0xa9, 0x42, 0x8d, 0x01, 0x7c, 0xa9, 0x43, 0x8d, 0x02, 0x7c, 0x60]);
    const ssd6502 = encodeSsdWithBasic('CPU6502', [
      { name: '!BOOT', data: new TextEncoder().encode('*RUN DEMO65\r') },
      { name: 'DEMO65', data: bin6502, loadAddr: 0x1900, execAddr: 0x1900 },
    ]);
    const decoded = decodeBbcDfsDisc(ssd6502, 'cpu6502.ssd');
    assert.equal(decoded.dialect, 'bbc-6502', '6502-only DFS disc must auto-detect dialect=bbc-6502');
    assert.equal(decoded.entryBinary, 'DEMO65');

    const m2 = createMockDoc();
    const rt2 = new ASTBbcRuntime(
      { v: 2, dialect: decoded.dialect, entryBinary: decoded.entryBinary, needs6502: true, basic: decoded.basicSource, files: decoded.allBasicFiles, bins: decoded.binaryFiles },
      { doc: m2.doc, stageSvg: m2.stageSvg }
    );
    rt2.mount(m2.stageSvg, m2.stageSvg);
    rt2.cpu6502.flushScreenRamToSvg();
    rt2.flushSvg();
    const rendered2 = m2.textRoot.collectByTag('text').map((e) => e.textContent).join('');
    assert.ok(rendered2.includes('BBC'), `Direct 6502 Mode 7 Screen RAM (&7C00) write must flush to SVG, got: ${rendered2}`);

    // 3. Direct Mode 2 bitmap Screen RAM (&3000) -> Pure-SVG RLE <path> + BYO-ROM + ROMSEL (&FE30)
    rt2._initMode(2);
    rt2.cpu6502.ulaCtrl = 0x00; // Bitmap mode
    rt2.ram[0x3000] = 0xff; // Bright pixels in top-left cell
    rt2.cpu6502.flushScreenRamToSvg();
    assert.ok(m2.gfxRoot.collectByTag('path').length >= 1, 'Bitmap Screen RAM must flush to Pure-SVG RLE <path>');

    const fakeOsRom = new Uint8Array(16384).fill(0xea); // NOP
    fakeOsRom[0x3ffc] = 0x00; fakeOsRom[0x3ffd] = 0xc0; // Reset vector -> $C000
    const fakeBasicRom = new Uint8Array(16384).fill(0x5a);
    assert.equal(rt2.attachByoRom('os', fakeOsRom), true);
    assert.equal(rt2.attachByoRom('basic', fakeBasicRom), true);
    rt2.cpu6502.write(0xfe30, 15); // ROMSEL -> slot 15 (BASIC)
    assert.equal(rt2.cpu6502.read(0x8000), 0x5a, 'ROMSEL &FE30 must page sideways BYO-ROM cleanly');
    assert.equal(rt2.cpu6502.bootByoOs(), true);
    assert.equal(rt2.cpu6502.PC, 0xc000, 'BYO OS ROM boot must jump to 6502 reset vector ($FFFC)');
    assert.ok(rt2.cpu6502 instanceof BbcModelB6502);
    rt2.destroy();
  });

  await test('2.00 MHz tick(dt) clock: 60/120 Hz refresh-independent speed, 50 Hz PAL VSync (OSBYTE 19), 1 MHz 6522 VIA T1 IRQ1V, OSWORD 1 & BASIC TIME/SLEEP', () => {
    const { ASTBbcRuntime } = loadBbcVmStack();

    // 1. 6502 loop calling OSBYTE 19 (wait VSync) & incrementing $70, plus OSWORD 1 into $80..$84:
    //    $1900: LDA #19 (A9 13), JSR &FFF4 (20 F4 FF), INC $70 (E6 70),
    //           LDA #1 (A9 01), LDX #$80 (A2 80), LDY #0 (A0 00), JSR &FFF1 (20 F1 FF), JMP $1900 (4C 00 19)
    const vsyncBin = new Uint8Array([
      0xa9, 0x13, 0x20, 0xf4, 0xff, 0xe6, 0x70,
      0xa9, 0x01, 0xa2, 0x80, 0xa0, 0x00, 0x20, 0xf1, 0xff,
      0x4c, 0x00, 0x19,
    ]);
    const makeCpuRt = () => {
      const m = createMockDoc();
      const rt = new ASTBbcRuntime(
        {
          v: 2,
          dialect: 'bbc-6502',
          entryBinary: 'VSYNC',
          needs6502: true,
          basic: '',
          files: {},
          bins: { VSYNC: { b64: Buffer.from(vsyncBin).toString('base64'), loadAddr: 0x1900, execAddr: 0x1900, length: vsyncBin.length } },
        },
        { doc: m.doc, stageSvg: m.stageSvg }
      );
      rt.mount(m.stageSvg, m.stageSvg);
      return rt;
    };

    // Simulate 1.00 second at 60 Hz vs 120 Hz -> both must execute 2,000,000 cycles, 50 VSyncs, and 100 cs
    const rt60 = makeCpuRt();
    const start60 = rt60.cpu6502.cycles;
    const vStart60 = rt60.ram[0x70];
    for (let i = 0; i < 60; i++) rt60.step(1 / 60);
    const cyc60 = rt60.cpu6502.cycles - start60;
    const vsyncs60 = rt60.ram[0x70] - vStart60;
    assert.ok(Math.abs(cyc60 - 2000000) <= 64, `60 Hz tick(dt) must run 2.00 MHz (got ${cyc60} cycles)`);
    assert.equal(vsyncs60, 50, `60 Hz tick(dt) must fire exactly 50 PAL VSyncs/sec (got ${vsyncs60})`);
    const oswordCs = rt60.ram[0x80] | (rt60.ram[0x81] << 8);
    assert.ok(oswordCs >= 100, `OSWORD 1 deterministic clock must advance >= 100 cs (got ${oswordCs})`);
    rt60.destroy();

    const rt120 = makeCpuRt();
    const start120 = rt120.cpu6502.cycles;
    const vStart120 = rt120.ram[0x70];
    for (let i = 0; i < 120; i++) rt120.step(1 / 120);
    const cyc120 = rt120.cpu6502.cycles - start120;
    const vsyncs120 = rt120.ram[0x70] - vStart120;
    assert.ok(Math.abs(cyc120 - 2000000) <= 64, `120 Hz tick(dt) must stay locked to 2.00 MHz (got ${cyc120} cycles)`);
    assert.equal(vsyncs120, 50, `120 Hz tick(dt) must fire exactly 50 PAL VSyncs/sec (got ${vsyncs120})`);
    rt120.destroy();

    // 2. Authentic 1 MHz 6522 User VIA T1 countdown & IRQ1V (&0204) handler
    //    Main @ $1900: install IRQ1V -> $1940, enable User VIA T1 free-run (ACR=$40, IER=$C0, T1=498 => 500us = 1000 CPU cycles), CLI, JMP $1926
    //    IRQ  @ $1940: INC $71, LDA $FE64 (ack User VIA T1 IFR), LDA $FC, RTI
    const viaBin = new Uint8Array(0x50).fill(0xea);
    viaBin.set([
      0xa9, 0x40, 0x8d, 0x04, 0x02, // LDA #$40; STA $0204
      0xa9, 0x19, 0x8d, 0x05, 0x02, // LDA #$19; STA $0205
      0xa9, 0x40, 0x8d, 0x6b, 0xfe, // LDA #$40; STA $FE6B (User VIA ACR: T1 free-run)
      0xa9, 0xc0, 0x8d, 0x6e, 0xfe, // LDA #$C0; STA $FE6E (User VIA IER: enable T1)
      0xa9, 0xf2, 0x8d, 0x64, 0xfe, // LDA #$F2; STA $FE64 (T1L-L = 498 -> 500 us @ 1 MHz)
      0xa9, 0x01, 0x8d, 0x65, 0xfe, // LDA #$01; STA $FE65 (T1C-H -> start T1)
      0xa9, 0x7f, 0x8d, 0x4e, 0xfe, // LDA #$7F; STA $FE4E (disable Sys VIA IRQs)
      0x58,                         // CLI
      0x4c, 0x24, 0x19,             // JMP $1924 (spin)
    ], 0);
    viaBin.set([
      0xe6, 0x71,                   // INC $71
      0xad, 0x64, 0xfe,             // LDA $FE64 (ack T1 IFR)
      0xa5, 0xfc,                   // LDA $FC
      0x40,                         // RTI
    ], 0x40);
    const mVia = createMockDoc();
    const rtVia = new ASTBbcRuntime(
      {
        v: 2,
        dialect: 'bbc-6502',
        entryBinary: 'VIATEST',
        needs6502: true,
        basic: '',
        files: {},
        bins: { VIATEST: { b64: Buffer.from(viaBin).toString('base64'), loadAddr: 0x1900, execAddr: 0x1900, length: viaBin.length } },
      },
      { doc: mVia.doc, stageSvg: mVia.stageSvg }
    );
    rtVia.mount(mVia.stageSvg, mVia.stageSvg);
    rtVia.ram[0x71] = 0;
    rtVia.step(0.01); // 10 ms = 20,000 CPU cycles = 10,000 1 MHz VIA ticks -> 20 User VIA T1 IRQs
    assert.ok(rtVia.ram[0x71] >= 18 && rtVia.ram[0x71] <= 22, `1 MHz User VIA T1 must fire ~20 IRQs in 10 ms (got ${rtVia.ram[0x71]})`);
    rtVia.destroy();

    // 3. BASIC TIME and SLEEP driven deterministically by tick(dt)
    const basicClockSrc = [
      '10 TIME = 0',
      '20 SLEEP 0.1',
      '30 T1 = TIME',
      '40 IF TIME < 25 THEN GOTO 40',
      '50 T2 = TIME',
      '60 END',
    ].join('\n');
    const mBasic = createMockDoc();
    const rtBasic = new ASTBbcRuntime(
      { v: 2, dialect: 'bbc-basic', basic: basicClockSrc, files: {} },
      { doc: mBasic.doc, stageSvg: mBasic.stageSvg }
    );
    rtBasic.mount(mBasic.stageSvg, mBasic.stageSvg);
    assert.equal(rtBasic.basicVm.vars.T1, undefined, 'SLEEP 0.1 must stay paused before tick(dt) advances');
    rtBasic.step(0.05);
    assert.equal(rtBasic.basicVm.vars.T1, undefined, 'SLEEP 0.1 must still wait at 0.05s');
    rtBasic.step(0.05);
    assert.equal(rtBasic.basicVm.vars.T1, 10, 'SLEEP 0.1 must wake deterministically at TIME=10 cs');
    for (let i = 0; i < 10; i++) rtBasic.step(0.02); // +0.20s -> 0.30s total
    assert.ok(rtBasic.basicVm.vars.T2 >= 25 && rtBasic.basicVm.halted, `BASIC TIME loop must finish deterministically via tick(dt) (T2=${rtBasic.basicVm.vars.T2})`);
    rtBasic.destroy();
  });

  await test('Real-world Acorn BBC BASIC II & Master 128 compatibility: TOP detok, case-sensitive + resident &0400 ints, packed VDU/PRINT/IF, ON ERROR, GCOL 3 XOR, VDU 24, Teletext mosaic & POINT readback', () => {
    const { ASTBbcRuntime } = loadBbcVmStack();

    // 1. Tokenised TOP (0xB8 + 'P'), packed DATA@, and Master 128 OS ID detection (MODE 129 / INKEY(-256))
    const rawTopLine = new Uint8Array([
      0x0d, 0x00, 0x0a, 0x10, // line 10, len 16
      0xd2, 0x3d, 0xb8, 0x50, 0x3a, 0xdc, 0x40, 0x31, 0x32, 0x33, 0x3a, 0xe0, // LOMEM=TOP:DATA@123:END
      0x0d, 0xff,
    ]);
    const detokTop = detokeniseBbcBasic(rawTopLine);
    assert.ok(detokTop.includes('LOMEM=TOP'), `Expected TOP preserved (not TO P), got: ${detokTop}`);
    assert.ok(detokTop.includes('DATA @123'), `Expected space after DATA before @, got: ${detokTop}`);

    const masterSsd = encodeSsdWithBasic('MASTER', [
      { name: 'GAME', data: encodeTokenisedBbcBasic('10 MODE 129\n20 IF INKEY(-256)=&FD THEN PRINT "M128"\n30 END') },
    ]);
    const masterDec = decodeBbcDfsDisc(masterSsd, 'M128-game.ssd');
    assert.equal(masterDec.osId, 0xfd, 'Master 128 disc (MODE 129 / INKEY(-256)=&FD) must detect osId=&FD');

    // 2. Syntax + VDU + Graphics + Resident Int + Teletext + POINT regression suite
    const compatProg = [
      '10 ON ERROR MODE 7:REPORT:PRINT" at ";ERL:END',
      '20 MODE 1:VDU 23,224,255,255,255,255,255,255,255,255',
      '30 s%=11:S%=22:A%=305419896',
      '40 IF s%<S% X%=1',
      '50 PRINT TAB(2,2)CHR$(224)',
      '60 PT%=POINT(80,940)',
      '70 VDU 31,4,4,65',
      '80 VDU 24,100;100;400;400;:GCOL 0,129:CLG',
      '90 GCOL 3,3:MOVE 200,200:DRAW 500,500:MOVE 200,200:DRAW 500,500',
      '100 VDU 5:MOVE 300,600:PRINT CHR$(224);CHR$(8);CHR$(10);CHR$(224):VDU 4',
      '110 PROCfall(5):RES=FNpick(1)',
      '120 END',
      '200 DEF PROCfall(n%):LOCAL A%:A%=99:F1%=n%',
      '210 DEF PROCfall2:F2%=F1%*2:ENDPROC',
      '220 DEF FNpick(i%):=i%+41',
    ].join('\n');

    const m1 = createMockDoc();
    const rt1 = new ASTBbcRuntime({ v: 2, dialect: 'bbc-basic', osId: 0xfd, basic: compatProg, files: {} }, { doc: m1.doc, stageSvg: m1.stageSvg });
    rt1.mount(m1.stageSvg, m1.stageSvg);
    assert.equal(rt1._lastError, null, 'ON ERROR + syntax compat program must run with zero errors');
    assert.equal(rt1.basicVm.vars['s%'], 11, 'Case-sensitive s% must remain distinct from S%');
    assert.equal(rt1.basicVm.vars['S%'], 22, 'Case-sensitive S% must remain distinct from s%');
    assert.equal(rt1.basicVm.vars['X%'], 1, 'IF cond stmt (without THEN) must execute');
    assert.equal(rt1.basicVm._getVar('A%'), 305419896, 'LOCAL A% must restore resident integer A%');
    assert.equal(rt1.ram[0x0404], 0x78, 'Resident integer A% low byte must sync to 6502 RAM &0404');
    assert.equal(rt1.ram[0x0407], 0x12, 'Resident integer A% high byte must sync to 6502 RAM &0407');
    assert.equal(rt1.basicVm.vars['F2%'], 10, 'Fallthrough DEF PROCfall -> DEF PROCfall2 must execute');
    assert.equal(rt1.basicVm.vars['RES'], 42, 'DEF FN returning expression must evaluate cleanly');
    assert.ok(rt1.basicVm.vars['PT%'] > 0, `POINT() must read back text/UDG foreground colour (got ${rt1.basicVm.vars['PT%']})`);
    assert.equal(m1.gfxRoot.collectByTag('line').length, 0, 'GCOL 3 XOR drawing the same line twice must cleanly toggle/erase it');
    assert.ok(m1.gfxRoot.collectByTag('rect').length >= 1, 'VDU 24 + CLG must fill sub-viewport rect');
    assert.ok(m1.gfxRoot.collectByTag('path').length >= 2, 'VDU 5 + CHR$(8)/CHR$(10) must render both UDG paths');
    rt1.destroy();

    // 3. Mode 7 Teletext 2x3 sixel mosaic rendering
    const ttProg = '10 MODE 7\n20 PRINT CHR$(145);CHR$(255);CHR$(165)\n30 END';
    const m2 = createMockDoc();
    const rt2 = new ASTBbcRuntime({ v: 2, dialect: 'bbc-basic', basic: ttProg, files: {} }, { doc: m2.doc, stageSvg: m2.stageSvg });
    rt2.mount(m2.stageSvg, m2.stageSvg);
    const mosaicPaths = m2.textRoot.collectByTag('path');
    assert.equal(mosaicPaths.length, 2, 'Teletext CHR$(145) + mosaic bytes must render 2 Pure-SVG sixel <path> elements');
    assert.equal(mosaicPaths[0].attrs.fill, '#ff0000', 'Teletext CHR$(145) red graphics must colour mosaic #ff0000');
    rt2.destroy();
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
