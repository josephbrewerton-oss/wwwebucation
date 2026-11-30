// scripts/test-unified-importer.ts
/**
 * End-to-End Verification for the Unified Multi-Format Cartridge Importer ("One Plughole").
 *
 * Tests:
 *  1. Standalone compiled .astb binary (with embedded OP_SVG_COMPANION)
 *  2. Magic-byte .astb detection (extensionless / .bin file starting with 'ASTB')
 *  3. Companion duo (.astb + .svg)
 *  4. Companion source duo (.ast + .svg)
 *  5. Raw .ast S-Expression + SVG XML escaping against malicious filenames/titles
 *  6. Living .ast.svg capsule (<script type="text/ast">)
 *  7. Cartridge .json package (including astbBase64 preservation)
 *  8. PhET HTML5 bundle auto-detection & distillation
 *  9. Legacy Adobe Flash .swf binary auto-detection (extension + magic bytes)
 * 10. Negative guards: empty file, corrupted .astb header, oversized file, unsupported extension
 */

import assert from 'node:assert/strict';
import {
  importCartridgeFileWithSaver,
  importCartridgeFilesWithSaver,
  MAX_IMPORT_FILE_BYTES,
} from '../src/services/cartridgeImporter';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../src/utils/astBytecode';
import type { CartridgeDefinition } from '../src/data/player/builtinCartridgeCatalog';

function makeFile(data: Uint8Array | string, name: string, type = 'application/octet-stream'): File {
  const part: BlobPart = typeof data === 'string' ? data : new Uint8Array(data);
  return new File([part], name, { type });
}

/** Builds a minimal valid uncompressed FWS v9 SWF binary (1 frame, 550x400, SetBackgroundColor + ShowFrame + End) */
function makeMinimalValidSwf(): Uint8Array {
  // Tag 9 (SetBackgroundColor): code=9, len=3 => header = (9<<6)|3 = 0x0243 -> LE [0x43, 0x02], RGB [0x10, 0x20, 0x30]
  // Tag 1 (ShowFrame): code=1, len=0 => header = (1<<6)|0 = 0x0040 -> LE [0x40, 0x00]
  // Tag 0 (End): [0x00, 0x00]
  // RECT (0, 550*20=11000, 0, 400*20=8000): 15-bit signed values (NBits=15 -> 01111)
  // Bits: 01111 (5) + xmin 0 (15) + xmax 11000 (15) + ymin 0 (15) + ymax 8000 (15) = 65 bits -> 9 bytes padded with 7 zeros
  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(15, 5);
  pushBits(0, 15);
  pushBits(11000, 15);
  pushBits(0, 15);
  pushBits(8000, 15);
  while (bits.length % 8 !== 0) bits.push(0);
  const rectBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    rectBytes.push(b);
  }

  const body = [
    ...rectBytes,
    0x00, 0x18, // FrameRate 24.0 (8.8 fixed LE)
    0x01, 0x00, // FrameCount = 1
    0x43, 0x02, 0x10, 0x20, 0x30, // SetBackgroundColor
    0x40, 0x00, // ShowFrame
    0x00, 0x00, // End
  ];
  const fileLen = 8 + body.length;
  const out = new Uint8Array(fileLen);
  out[0] = 0x46; // 'F'
  out[1] = 0x57; // 'W'
  out[2] = 0x53; // 'S'
  out[3] = 9; // SWF v9
  out[4] = fileLen & 0xff;
  out[5] = (fileLen >> 8) & 0xff;
  out[6] = (fileLen >> 16) & 0xff;
  out[7] = (fileLen >> 24) & 0xff;
  out.set(body, 8);
  return out;
}

async function runTests() {
  const saved: CartridgeDefinition[] = [];
  const save = (cart: CartridgeDefinition) => {
    saved.push(cart);
  };

  const sampleAst = `(:scene :id "ohms-sample" :title "Ohm's Law Micro" :stage "KS4 PHYSICS" :type "Sim" :duration 10.0
    (:vars ((:var :name "voltage" :val 6 :min 1 :max 12 :step 1 :label "Voltage")))
    (:bindings ((:target "#meter" :attr "textContent" :expr "vars.voltage + ' V'")))
  )`;
  const sampleSvg = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><text id="meter" x="400" y="240">6 V</text></svg>`;

  // 1. Standalone .astb with embedded SVG companion
  const astbBytes = compileAstTextToBytecode(sampleAst, { svgMarkup: sampleSvg });
  const astbFile = makeFile(astbBytes, 'ohms-sample.astb');
  const astbRes = await importCartridgeFilesWithSaver([astbFile], save);
  assert.ok(astbRes, 'Should import standalone .astb');
  assert.equal(astbRes.detectedFormat, 'astb');
  assert.equal(astbRes.cartridge.id, 'ohms-sample');
  assert.equal(astbRes.cartridge.title, "Ohm's Law Micro");
  assert.ok(astbRes.cartridge.astbBase64 && astbRes.cartridge.astbBase64.length > 16, 'Should preserve astbBase64');
  assert.ok(astbRes.cartridge.svgMarkup?.includes('id="meter"'), 'Should hydrate embedded OP_SVG_COMPANION');
  const roundTripped = decompileBytecodeToScene(Buffer.from(astbRes.cartridge.astbBase64, 'base64'));
  assert.equal(roundTripped.title, "Ohm's Law Micro");
  assert.equal(roundTripped.bindings.length, 1);

  // 2. Magic-byte .astb detection even with .bin extension
  const magicAstbFile = makeFile(astbBytes, 'mystery-payload.bin');
  const magicRes = await importCartridgeFilesWithSaver([magicAstbFile], save);
  assert.ok(magicRes);
  assert.equal(magicRes.detectedFormat, 'astb');
  assert.equal(magicRes.cartridge.id, 'ohms-sample');

  // 3. Binary Companion Duo (.astb + .svg)
  const astbNoSvg = compileAstTextToBytecode(sampleAst);
  const duoAstbRes = await importCartridgeFilesWithSaver(
    [makeFile(astbNoSvg, 'ohms-duo.astb'), makeFile(sampleSvg, 'ohms-duo.svg', 'image/svg+xml')],
    save
  );
  assert.ok(duoAstbRes);
  assert.equal(duoAstbRes.detectedFormat, 'astb-duo');
  assert.ok(duoAstbRes.cartridge.astbBase64, 'Duo should retain binary astbBase64');
  assert.ok(duoAstbRes.cartridge.svgMarkup?.includes('id="meter"'), 'Duo should attach companion SVG');

  // 4. Source Companion Duo (.ast + .svg)
  const duoAstRes = await importCartridgeFilesWithSaver(
    [makeFile(sampleAst, 'paired-lab.ast', 'text/plain'), makeFile(sampleSvg, 'paired-lab.svg', 'image/svg+xml')],
    save
  );
  assert.ok(duoAstRes);
  assert.equal(duoAstRes.detectedFormat, 'ast-duo');
  assert.equal(duoAstRes.cartridge.title, "Ohm's Law Micro");
  assert.ok(duoAstRes.cartridge.astSource?.includes(':scene'));

  // 5. Raw .ast with XSS payload in title -> SVG fallback must escape XML entities
  const xssAst = `(:scene :id "xss-test" :title "<script>alert(1)</script> Lab" :stage "KS3" :duration 8.0 (:bindings ()))`;
  const rawAstRes = await importCartridgeFilesWithSaver([makeFile(xssAst, 'xss-test.ast', 'text/plain')], save);
  assert.ok(rawAstRes);
  assert.equal(rawAstRes.detectedFormat, 'ast');
  assert.ok(!rawAstRes.cartridge.svgMarkup?.includes('<script>alert(1)</script>'), 'Fallback SVG must XML-escape untrusted titles');
  assert.ok(rawAstRes.cartridge.svgMarkup?.includes('&lt;script&gt;'), 'Fallback SVG should contain escaped entities');

  // 6. Living .ast.svg capsule
  const capsuleSvg = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><title>Living Capsule</title><script type="text/ast">${sampleAst}</script></svg>`;
  const svgRes = await importCartridgeFilesWithSaver([makeFile(capsuleSvg, 'living.ast.svg', 'image/svg+xml')], save);
  assert.ok(svgRes);
  assert.equal(svgRes.detectedFormat, 'svg');
  assert.equal(svgRes.cartridge.title, 'Living Capsule');
  assert.ok(svgRes.cartridge.astSource?.includes(':target "#meter"'));

  // 7. Cartridge .json package with astbBase64
  const jsonPkg = JSON.stringify({
    id: 'packaged-astb',
    title: 'Packaged Bytecode Lab',
    stage: 'KS4',
    astbBase64: astbRes.cartridge.astbBase64,
    svgMarkup: sampleSvg,
  });
  const jsonRes = await importCartridgeFilesWithSaver([makeFile(jsonPkg, 'packaged.json', 'application/json')], save);
  assert.ok(jsonRes);
  assert.equal(jsonRes.detectedFormat, 'json');
  assert.equal(jsonRes.cartridge.astbBase64, astbRes.cartridge.astbBase64);

  // 8. PhET HTML5 bundle auto-detection
  const fakePhetHtml = `<!DOCTYPE html><html><head><title>Circuit Construction Kit: DC</title></head><body><script>window.phet={chipper:{project:'circuit-construction-kit-dc',version:'1.3.0',brand:'phet'}};</script></body></html>`;
  const phetRes = await importCartridgeFilesWithSaver([makeFile(fakePhetHtml, 'circuit-construction-kit-dc_en.html', 'text/html')], save);
  assert.ok(phetRes);
  assert.equal(phetRes.detectedFormat, 'phet');
  assert.equal(phetRes.cartridge.source, 'phet');
  assert.ok(phetRes.cartridge.astSource?.includes('phet-'), 'Distilled PhET cartridge should emit phet-* reusable gestures');

  // 9. Legacy Flash .swf auto-detection (both by .swf extension and magic-byte sniff)
  const swfBytes = makeMinimalValidSwf();
  const swfCart = await importCartridgeFileWithSaver(makeFile(swfBytes, 'legacy-demo.swf', 'application/x-shockwave-flash'), save);
  assert.equal(swfCart.category, 'Imported Flash');
  assert.ok(swfCart.svgMarkup?.includes('<svg'));
  assert.ok(swfCart.astSource?.includes('(:scene'));

  const swfMagicRes = await importCartridgeFilesWithSaver([makeFile(swfBytes, 'legacy-no-ext.bin')], save);
  assert.ok(swfMagicRes);
  assert.equal(swfMagicRes.detectedFormat, 'swf');

  // 10. Negative guards
  await assert.rejects(
    () => importCartridgeFilesWithSaver([makeFile('', 'empty.ast')], save),
    /empty/i,
    'Empty file must be rejected'
  );
  await assert.rejects(
    () => importCartridgeFilesWithSaver([makeFile(new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07]), 'broken.astb')], save),
    /Invalid \.astb/i,
    'Corrupted .astb without ASTB magic must be rejected'
  );
  await assert.rejects(
    () => importCartridgeFilesWithSaver([makeFile('plain random text', 'notes.txt', 'text/plain')], save),
    /Unsupported file format/i,
    'Unsupported text file must be rejected'
  );

  // Oversized file guard via lightweight File-like object
  const fakeHugeFile = {
    name: 'huge.swf',
    size: MAX_IMPORT_FILE_BYTES + 1024,
  } as unknown as File;
  await assert.rejects(
    () => importCartridgeFilesWithSaver([fakeHugeFile], save),
    /exceeds the 25 MB/i,
    'Oversized file must be rejected'
  );

  assert.equal(saved.length, 10, `Expected 10 saved cartridges, got ${saved.length}`);
  console.log(`✅ Unified Multi-Format Importer ("One Plughole"): ALL 10/10 checks passed!`);
}

runTests().catch((err) => {
  console.error('❌ Unified importer test failed:', err);
  process.exit(1);
});
