// scripts/test-roadmap-phases.ts
/**
 * End-to-End Regression Suite for Lumina Zero-Bloat Roadmap (Phases 1, 3, and 4):
 * - Phase 1: Classroom ActionScript Lifting (read-only DynamicText, timers, quiz buttons, drag coexistence) + Canonical SVG Shape Deduplication
 * - Phase 3: Signed Offline .astbs Subject Pack Codec (gzip/raw round-trip, SHA-256 verification, 1-byte tamper rejection, Signed-Only enforcement)
 * - Phase 4A: Deterministic Lesson State Codec v2 (#st=v2.<payload>, CRC-16 check) + Offline Pure-SVG QR Generator
 * - Phase 4B: Persistent slotAt[64] Piece Identity on Chess & Draughts + State Export/Restore round-trip
 */

import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { transpileSwfToAst } from '../src/utils/swfAstParser';
import {
  encodeAstbsSubjectPack,
  decodeAndVerifyAstbsSubjectPack,
  isAstbsPackMagic,
  AstbsIntegrityError,
} from '../src/utils/astbsPackCodec';
import {
  encodeLessonState,
  decodeLessonState,
  decodeLessonStateWithReason,
  buildShareableStateUrl,
  MAX_TOKEN_CHARS,
} from '../src/utils/lessonStateCodec';
import { encodeQrMatrix, renderQrSvg, MAX_OFFLINE_QR_BYTES } from '../src/utils/offlineQrSvg';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

let passed = 0;
let failed = 0;

function assert(cond: unknown, msg: string) {
  if (!cond) {
    failed++;
    console.error(`  FAIL: ${msg}`);
    throw new Error(`Assertion failed: ${msg}`);
  }
  passed++;
  console.log(`  PASS: ${msg}`);
}

// --- Minimal Synthetic SWF Builder for Phase 1 Tests ---
class BitWriter {
  bytes: number[] = [];
  cur = 0;
  bitPos = 0;
  writeBits(val: number, n: number) {
    for (let i = n - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((val >>> i) & 1);
      this.bitPos++;
      if (this.bitPos === 8) {
        this.bytes.push(this.cur);
        this.cur = 0;
        this.bitPos = 0;
      }
    }
  }
  writeSBits(val: number, n: number) {
    const mask = n >= 32 ? 0xffffffff : (1 << n) - 1;
    this.writeBits(val & mask, n);
  }
  align() {
    if (this.bitPos > 0) {
      this.bytes.push(this.cur << (8 - this.bitPos));
      this.cur = 0;
      this.bitPos = 0;
    }
  }
  toBytes(): number[] {
    this.align();
    return this.bytes;
  }
}

function u16le(v: number): number[] {
  return [v & 0xff, (v >> 8) & 0xff];
}
function u32le(v: number): number[] {
  return [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff];
}
function swfTag(type: number, body: number[]): number[] {
  if (body.length < 63) {
    const hdr = (type << 6) | body.length;
    return [...u16le(hdr), ...body];
  }
  const hdr = (type << 6) | 0x3f;
  return [...u16le(hdr), ...u32le(body.length), ...body];
}
function swfRect(xMin: number, xMax: number, yMin: number, yMax: number): number[] {
  const bw = new BitWriter();
  const nbits = 15;
  bw.writeBits(nbits, 5);
  bw.writeSBits(xMin, nbits);
  bw.writeSBits(xMax, nbits);
  bw.writeSBits(yMin, nbits);
  bw.writeSBits(yMax, nbits);
  return bw.toBytes();
}
function buildSimpleSquareShape(charId: number, fillRgb: [number, number, number], sizeTwips = 400): number[] {
  const out: number[] = [...u16le(charId), ...swfRect(0, sizeTwips, 0, sizeTwips)];
  // FillStyleArray: 1 solid RGB fill
  out.push(1, 0x00, fillRgb[0], fillRgb[1], fillRgb[2]);
  // LineStyleArray: 0
  out.push(0);
  const bw = new BitWriter();
  bw.writeBits(1, 4); // NumFillBits = 1
  bw.writeBits(0, 4); // NumLineBits = 0
  // StyleChangeRecord: StateFillStyle0=1 (bit 1), MoveTo=1 (bit 0) -> flags = 0b00011 = 3
  bw.writeBits(0, 1); // TypeFlag = 0 (non-edge)
  bw.writeBits(0, 1); // StateNewStyles
  bw.writeBits(0, 1); // StateLineStyle
  bw.writeBits(0, 1); // StateFillStyle1
  bw.writeBits(1, 1); // StateFillStyle0
  bw.writeBits(1, 1); // StateMoveTo
  bw.writeBits(11, 5); // MoveBits
  bw.writeSBits(0, 11);
  bw.writeSBits(0, 11);
  bw.writeBits(1, 1); // FillStyle0 = 1
  const addStraight = (dx: number, dy: number) => {
    bw.writeBits(1, 1); // TypeFlag = 1 (edge)
    bw.writeBits(1, 1); // StraightFlag = 1
    bw.writeBits(11 - 2, 4); // NumBits - 2
    if (dx !== 0 && dy === 0) {
      bw.writeBits(0, 1); // GeneralLineFlag = 0
      bw.writeBits(0, 1); // VertLineFlag = 0 (horizontal)
      bw.writeSBits(dx, 11);
    } else {
      bw.writeBits(0, 1); // GeneralLineFlag = 0
      bw.writeBits(1, 1); // VertLineFlag = 1 (vertical)
      bw.writeSBits(dy, 11);
    }
  };
  addStraight(sizeTwips, 0);
  addStraight(0, sizeTwips);
  addStraight(-sizeTwips, 0);
  addStraight(0, -sizeTwips);
  // EndShapeRecord (6 zero bits)
  bw.writeBits(0, 6);
  out.push(...bw.toBytes());
  return swfTag(2, out); // DefineShape (Tag 2)
}

function buildPlaceObject2(charId: number, depth: number, tx = 0, ty = 0): number[] {
  // Flags: HasCharacter (0x02) | HasMatrix (0x04)
  const out: number[] = [0x06, ...u16le(depth), ...u16le(charId)];
  const bw = new BitWriter();
  bw.writeBits(0, 1); // HasScale
  bw.writeBits(0, 1); // HasRotate
  bw.writeBits(14, 5); // NTranslateBits
  bw.writeSBits(tx, 14);
  bw.writeSBits(ty, 14);
  out.push(...bw.toBytes());
  return swfTag(26, out); // PlaceObject2
}

function buildReadOnlyEditText(charId: number, varName: string, initialText: string): number[] {
  // Tag 37 DefineEditText: HasText(0x80) | ReadOnly(0x08) | HasMaxLength(0) | NoSelect(0x10)
  // Byte 1: flags1 = HasText(0x80) | WordWrap(0) | Multiline(0) | Password(0) | ReadOnly(0x08) | HasTextColor(0x04)
  // Byte 2: flags2 = HasLayout(0) | NoSelect(0x10) | Border(0) | WasStatic(0) | HTML(0) | UseOutlines(0)
  const strBytes = (s: string) => [...Array.from(Buffer.from(s, 'utf8')), 0];
  const body: number[] = [
    ...u16le(charId),
    ...swfRect(0, 2400, 0, 500),
    0x80 | 0x08 | 0x04, // HasText | ReadOnly | HasTextColor
    0x10, // NoSelect (NOT HTML, NOT editable)
    0xff, 0xff, 0xff, 0xff, // RGBA white
    ...strBytes(varName),
    ...strBytes(initialText),
  ];
  return swfTag(37, body);
}

function buildDefineButton2(charId: number, shapeId: number, actionBytes: number[]): number[] {
  const out: number[] = [
    ...u16le(charId),
    0x00, // flags (push button)
  ];
  // Button record: Up|Over|Down|Hit (0x0f), charId, depth=1, identity matrix, empty cxform
  const rec: number[] = [
    0x0f,
    ...u16le(shapeId),
    ...u16le(1),
    0x00, // Identity MATRIX (HasScale=0, HasRotate=0, NTranslateBits=0 -> 1 byte 0)
    0x00, // Empty CXFORMWITHALPHA
    0x00, // ButtonEndFlag
  ];
  const actionOffset = 2 + rec.length; // offset from actionOffset field itself
  out.push(...u16le(actionOffset), ...rec);
  // ButtonCondAction: CondActionSize (0 = last), CondKeyPress/Events (OverDownToOverUp = Release -> bit 3 = 0x0008)
  out.push(...u16le(0), ...u16le(0x0008), ...actionBytes, 0x00);
  return swfTag(34, out);
}

function actionPushStr(s: string): number[] {
  const payload = [0x00, ...Array.from(Buffer.from(s, 'utf8')), 0x00];
  return [0x96, ...u16le(payload.length), ...payload];
}
function actionPushInt(n: number): number[] {
  const payload = [0x07, ...u32le(n)];
  return [0x96, ...u16le(payload.length), ...payload];
}

function wrapSwf(tags: number[], fps = 24, frameCount = 2): ArrayBuffer {
  const body = [
    ...swfRect(0, 16000, 0, 9600), // 800x480 px
    0x00, fps & 0xff,
    ...u16le(frameCount),
    ...tags,
    ...swfTag(0, []), // End tag
  ];
  const totalLen = 8 + body.length;
  const header = [0x46, 0x57, 0x53, 8, ...u32le(totalLen)]; // FWS v8
  const full = new Uint8Array([...header, ...body]);
  return full.buffer;
}

async function runPhase1Tests() {
  console.log('\n[Phase 1] Classroom ActionScript Lifting & Canonical SVG Deduplication');

  // 1A: Canonical SVG deduplication + dead <defs> pruning + Read-Only DynamicText + Quiz Button Lift
  // Shape 1 & Shape 2 have IDENTICAL geometry/fill; Shape 3 is never placed (dead def)
  // Button 4 uses Shape 1 and executes: score = score + 1; gotoAndStop(2)
  // Read-only EditText 5 binds to variable "score"
  const quizActionBytes: number[] = [
    ...actionPushStr('score'),
    ...actionPushStr('score'),
    0x1c, // ActionGetVariable
    ...actionPushInt(1),
    0x47, // ActionAdd2
    0x1d, // ActionSetVariable
    0x81, ...u16le(2), ...u16le(1), // ActionGotoFrame (0-based frame 1 = frame 2)
    0x07, // ActionStop
  ];

  const swf1 = wrapSwf([
    ...buildSimpleSquareShape(1, [0x22, 0x88, 0xee]),
    ...buildSimpleSquareShape(2, [0x22, 0x88, 0xee]), // Duplicate of Shape 1
    ...buildSimpleSquareShape(3, [0xee, 0x22, 0x44]), // Dead/unused shape
    ...buildDefineButton2(4, 1, quizActionBytes),
    ...buildReadOnlyEditText(5, 'score', '0'),
    ...buildPlaceObject2(1, 1, 200, 200),
    ...buildPlaceObject2(2, 2, 1200, 200),
    ...buildPlaceObject2(4, 3, 2400, 200),
    ...buildPlaceObject2(5, 4, 3600, 200),
    ...swfTag(1, []), // ShowFrame 1
    ...swfTag(1, []), // ShowFrame 2
  ], 24, 2);

  const parsed1 = await transpileSwfToAst(swf1, 'classroom-quiz.swf');
  const lift1 = parsed1.metadata.intentLift;
  assert(Boolean(lift1), 'Phase 1A produced intentLift report');
  assert(lift1!.liftMode === 'pure-native-ast', `Phase 1A lifted cleanly to pure-native-ast (got ${lift1!.liftMode}; reasons: ${(lift1!.vmFallbackReasons || []).join(', ')})`);
  assert(lift1!.vmOmitted === true, 'Phase 1A omitted (:swf-vm) payload');
  assert(!parsed1.astSource.includes('(:swf-vm'), 'Phase 1A AST source contains zero (:swf-vm) payload');
  assert((lift1!.nativePrimitives.liftedDynamicTexts || 0) >= 1, `Phase 1A lifted read-only DynamicText (${lift1!.nativePrimitives.liftedDynamicTexts})`);
  assert(parsed1.svgMarkup.includes('id="swf-dyn-text-5"'), 'Phase 1A emitted pure-SVG read-only text node #swf-dyn-text-5');
  assert(parsed1.astSource.includes('(:target "#swf-dyn-text-5" :attr "textContent" :expr "score")'), 'Phase 1A emitted reactive textContent binding for score DynamicText');
  assert(parsed1.astSource.includes('(:script :id "swf-lifted-logic"'), 'Phase 1A emitted sandboxed (:script "swf-lifted-logic") for quiz scoring');
  assert(Boolean(lift1!.svgDedupStats), 'Phase 1A reported svgDedupStats');
  assert(lift1!.svgDedupStats!.deduplicatedShapes >= 1, `Phase 1A deduplicated identical shapes (${lift1!.svgDedupStats!.deduplicatedShapes})`);
  assert(lift1!.svgDedupStats!.prunedUnusedDefs >= 1, `Phase 1A pruned unused dead <defs> shape (${lift1!.svgDedupStats!.prunedUnusedDefs})`);
  assert(parsed1.svgMarkup.includes('<use href="#swf-shape-'), 'Phase 1A emitted canonical <use href="#swf-shape-..."> references');

  // 1B: Deterministic Timer (ActionGetTime 0x34) lifting in DoAction
  const timerActionBytes: number[] = [
    ...actionPushStr('elapsed'),
    0x34, // ActionGetTime
    0x1d, // ActionSetVariable
    0x00,
  ];
  const swf2 = wrapSwf([
    ...buildSimpleSquareShape(1, [0x10, 0xb9, 0x81]),
    ...buildPlaceObject2(1, 1, 400, 400),
    ...swfTag(12, timerActionBytes), // DoAction
    ...swfTag(1, []),
  ], 24, 1);

  const parsed2 = await transpileSwfToAst(swf2, 'timer-demo.swf');
  assert(parsed2.metadata.intentLift?.liftMode === 'pure-native-ast', `Phase 1B timer SWF lifted to pure-native-ast (got ${parsed2.metadata.intentLift?.liftMode})`);
  assert(!parsed2.astSource.includes('(:swf-vm'), 'Phase 1B timer SWF omitted (:swf-vm)');
}

async function runPhase3Tests() {
  console.log('\n[Phase 3] Signed Offline .astbs Subject Pack Codec & Integrity Verification');

  const ids = ['reader-pat-sat', 'reader-red-dog', 'reader-ship-rain'];
  const entries = ids.map((id) => {
    const astb = new Uint8Array(fs.readFileSync(path.join(ROOT, 'static/bytecode', `${id}.astb`)));
    const svg = fs.readFileSync(path.join(ROOT, 'static/cartridges', `${id}.svg`), 'utf8');
    return {
      id,
      title: id,
      stage: 'EYFS / KS1 PHONICS',
      type: 'Slide' as const,
      category: 'English & Phonics',
      astbBytes: astb,
      svgMarkup: svg,
    };
  });

  // Gzipped pack round-trip + Official Registry SHA-256 verification
  const packGzip = await encodeAstbsSubjectPack(entries, {
    packId: 'test-phonics-pack',
    title: 'EYFS Phonics Test Pack',
    subject: 'English & Phonics',
    compress: true,
  });
  assert(isAstbsPackMagic(packGzip.bytes), 'Encoded .astbs starts with ASTP magic header');
  assert(
    packGzip.bytes.byteLength < packGzip.uncompressedLength,
    `Gzipped .astbs (${packGzip.bytes.byteLength} B) is smaller than raw (${packGzip.uncompressedLength} B)`
  );

  const verifiedOfficial = await decodeAndVerifyAstbsSubjectPack(packGzip.bytes, {
    requireOfficialSigned: true,
  });
  assert(verifiedOfficial.entries.length === 3, 'Verified pack decoded all 3 phonics cartridges');
  assert(verifiedOfficial.verifiedCount === 3, 'All 3 cartridges matched official registry SHA-256 checksums');
  assert(verifiedOfficial.allOfficialSigned === true, 'allOfficialSigned === true for official pack');
  assert(verifiedOfficial.manifest.packSha256 === packGzip.manifest.packSha256, 'Pack-level SHA-256 matches encoder digest');

  // Raw (uncompressed) pack round-trip
  const packRaw = await encodeAstbsSubjectPack(entries.slice(0, 1), {
    packId: 'test-phonics-raw',
    title: 'Raw Test Pack',
    compress: false,
  });
  const verifiedRaw = await decodeAndVerifyAstbsSubjectPack(packRaw.bytes);
  assert(verifiedRaw.entries.length === 1 && verifiedRaw.entries[0].meta.id === 'reader-pat-sat', 'Uncompressed .astbs round-trips cleanly');

  // 1-byte tamper test MUST throw AstbsIntegrityError
  const tampered = new Uint8Array(packGzip.bytes);
  tampered[tampered.length - 5] ^= 0x01;
  let tamperRejected = false;
  try {
    await decodeAndVerifyAstbsSubjectPack(tampered);
  } catch (err) {
    tamperRejected = err instanceof AstbsIntegrityError;
  }
  assert(tamperRejected, '1-byte tampered .astbs pack is strictly rejected with AstbsIntegrityError');

  // Signed-Only Mode rejects unsigned custom cartridge inside an otherwise valid .astbs pack
  const unsignedPack = await encodeAstbsSubjectPack(
    [{
      id: 'teacher-custom-lab',
      title: 'Custom Lab',
      astSource: '(:scene :id "teacher-custom-lab" :title "Custom")',
      svgMarkup: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480"></svg>',
    }],
    {
      packId: 'custom-unsigned',
      title: 'Unsigned Pack',
      compress: true,
    }
  );
  let unsignedRejected = false;
  try {
    await decodeAndVerifyAstbsSubjectPack(unsignedPack.bytes, { requireOfficialSigned: true });
  } catch (err) {
    unsignedRejected = err instanceof AstbsIntegrityError;
  }
  assert(unsignedRejected, 'Signed-Only Institutional Mode rejects unsigned custom cartridges in .astbs pack');

  // Strict versioning & unknown-field rejection tests (must fail loudly, never silently drop fields)
  const packV2Header = new Uint8Array(packRaw.bytes);
  new DataView(packV2Header.buffer, packV2Header.byteOffset, packV2Header.byteLength).setUint16(4, 2, false);
  let v2HeaderMsg = '';
  try {
    await decodeAndVerifyAstbsSubjectPack(packV2Header);
  } catch (err) {
    if (err instanceof AstbsIntegrityError) v2HeaderMsg = err.message;
  }
  assert(v2HeaderMsg.includes('v2') && v2HeaderMsg.includes('update'), `Future .astbs container v2 fails loudly (${v2HeaderMsg})`);

  const packUnknownFlag = new Uint8Array(packRaw.bytes);
  new DataView(packUnknownFlag.buffer, packUnknownFlag.byteOffset, packUnknownFlag.byteLength).setUint16(6, 0x0002, false);
  let unknownFlagMsg = '';
  try {
    await decodeAndVerifyAstbsSubjectPack(packUnknownFlag);
  } catch (err) {
    if (err instanceof AstbsIntegrityError) unknownFlagMsg = err.message;
  }
  assert(unknownFlagMsg.includes('feature flags') && unknownFlagMsg.includes('0x0002'), `Unknown .astbs header flag bits fail loudly (${unknownFlagMsg})`);

  // Helper to re-wrap a modified uncompressed manifest JSON into an ASTP v1 binary
  const wrapModifiedManifest = (mutateManifest: (m: Record<string, any>) => void): Uint8Array => {
    const rawView = new DataView(packRaw.bytes.buffer, packRaw.bytes.byteOffset, packRaw.bytes.byteLength);
    const oldManifestLen = rawView.getUint32(12, false);
    const manifestObj = JSON.parse(Buffer.from(packRaw.bytes.subarray(16, 16 + oldManifestLen)).toString('utf8'));
    mutateManifest(manifestObj);
    const newManifestBytes = new TextEncoder().encode(JSON.stringify(manifestObj));
    const payloadTail = packRaw.bytes.subarray(16 + oldManifestLen);
    const bodyLen = 4 + newManifestBytes.length + payloadTail.length;
    const out = new Uint8Array(12 + bodyLen);
    out.set(packRaw.bytes.subarray(0, 8), 0); // ASTP, v1, flags=0
    const outView = new DataView(out.buffer);
    outView.setUint32(8, bodyLen, false);
    outView.setUint32(12, newManifestBytes.length, false);
    out.set(newManifestBytes, 16);
    out.set(payloadTail, 16 + newManifestBytes.length);
    return out;
  };

  let v2ManifestMsg = '';
  try {
    await decodeAndVerifyAstbsSubjectPack(wrapModifiedManifest((m) => { m.version = 2; }));
  } catch (err) {
    if (err instanceof AstbsIntegrityError) v2ManifestMsg = err.message;
  }
  assert(v2ManifestMsg.includes('manifest schema v2'), `Future .astbs manifest v2 fails loudly (${v2ManifestMsg})`);

  let unknownManifestFieldMsg = '';
  try {
    await decodeAndVerifyAstbsSubjectPack(wrapModifiedManifest((m) => { m.requiredRuntimePatch = '2.9'; }));
  } catch (err) {
    if (err instanceof AstbsIntegrityError) unknownManifestFieldMsg = err.message;
  }
  assert(unknownManifestFieldMsg.includes('requiredRuntimePatch'), `Unknown .astbs manifest field fails loudly instead of silently dropping (${unknownManifestFieldMsg})`);

  let unknownEntryFieldMsg = '';
  try {
    await decodeAndVerifyAstbsSubjectPack(wrapModifiedManifest((m) => { m.entries[0].encryptionKeyId = 'key-9'; }));
  } catch (err) {
    if (err instanceof AstbsIntegrityError) unknownEntryFieldMsg = err.message;
  }
  assert(unknownEntryFieldMsg.includes('encryptionKeyId'), `Unknown .astbs entry field fails loudly instead of silently dropping (${unknownEntryFieldMsg})`);
}

async function runPhase4Tests() {
  console.log('\n[Phase 4] Lesson State Codec v2, Offline Pure-SVG QR, & Slot-Locked Board Piece Glide');

  // 4A.1: Ohm's Law reactive vars state round-trip
  const ohmsBuilt = buildShareableStateUrl(
    {
      presetId: 'electric-circuits',
      progress: 0.42,
      vars: { voltage: 9, resistance: 150, switch_closed: true, mode_label: 'series' },
    },
    'https://lumina.school/player'
  );
  assert(ohmsBuilt.byteLength < 120, `Ohm's Law state payload is ultra-compact (${ohmsBuilt.byteLength} B)`);
  const ohmsDecoded = decodeLessonState(ohmsBuilt.hash);
  assert(Boolean(ohmsDecoded), 'Decoded Ohm\'s Law #st=v2. hash');
  assert(ohmsDecoded!.presetId === 'electric-circuits', 'Decoded presetId matches electric-circuits');
  assert(ohmsDecoded!.vars.voltage === 9 && ohmsDecoded!.vars.resistance === 150 && ohmsDecoded!.vars.switch_closed === true, 'Decoded numeric & boolean reactive vars match');

  // 4A.2: Malformed / 1-char corrupted CRC-16 rejection & future v3 version error
  const corruptedHash = ohmsBuilt.hash.slice(0, -1) + (ohmsBuilt.hash.endsWith('A') ? 'B' : 'A');
  assert(decodeLessonState(corruptedHash) === null, 'Corrupted #st=v2. hash fails CRC-16 and returns null');
  const corruptedDiag = decodeLessonStateWithReason(corruptedHash);
  assert(!corruptedDiag.ok && corruptedDiag.code === 'corrupted_checksum', 'Corrupted hash reports explicit corrupted_checksum code');
  const v3Diag = decodeLessonStateWithReason('#st=v3.AAAA1111');
  assert(!v3Diag.ok && v3Diag.code === 'unsupported_version' && v3Diag.foundVersion === 3, `Future #st=v3. hash fails loudly with unsupported_version (${!v3Diag.ok ? v3Diag.message : ''})`);
  assert(decodeLessonState('#st=v1.not-valid') === null, 'Unknown version hash returns null cleanly');

  // 4A.2b: Oversized simulation state -> graceful QR-fallback (link-only) & MAX_TOKEN_CHARS enforcement
  const manyVars: Record<string, number | string | boolean> = {};
  for (let i = 0; i < 36; i++) {
    manyVars[`sensor_channel_${String(i).padStart(2, '0')}`] = `sample_calibration_value_${i}`;
  }
  const largeBuilt = buildShareableStateUrl(
    {
      presetId: 'electronic-project-lab',
      progress: 0.75,
      vars: manyVars,
    },
    'https://stjosephs.school/player'
  );
  assert(largeBuilt.token.length <= MAX_TOKEN_CHARS, `Oversized lab state stays within MAX_TOKEN_CHARS (${largeBuilt.token.length} <= ${MAX_TOKEN_CHARS})`);
  assert(largeBuilt.truncatedVars > 0, `Oversized lab state transparently reports truncatedVars (${largeBuilt.truncatedVars})`);
  assert(largeBuilt.urlByteLength > MAX_OFFLINE_QR_BYTES && largeBuilt.qrCompatible === false, `Oversized URL (${largeBuilt.urlByteLength} B) triggers Link-Only QR fallback cleanly`);
  assert(Boolean(largeBuilt.fallbackReason), `Oversized URL supplies clear fallbackReason (${largeBuilt.fallbackReason})`);
  const largeDecoded = decodeLessonStateWithReason(largeBuilt.hash);
  assert(largeDecoded.ok && largeDecoded.state.presetId === 'electronic-project-lab', 'Link-Only fallback URL still decodes cleanly with valid CRC-16');

  // 4A.3: Offline Pure-SVG QR Code validation + headless Byte-mode QR stream decode check
  const qrMatrix = encodeQrMatrix(ohmsBuilt.url, 'M');
  assert(qrMatrix.version >= 1 && qrMatrix.version <= 10, `QR matrix selected valid version v${qrMatrix.version} (${qrMatrix.size}x${qrMatrix.size})`);
  // Check top-left 7x7 finder pattern outer dark border & 3x3 dark core
  let finderOk = true;
  for (let i = 0; i < 7; i++) {
    if (qrMatrix.modules[i] !== 1 || qrMatrix.modules[6 * qrMatrix.size + i] !== 1) finderOk = false;
  }
  if (qrMatrix.modules[3 * qrMatrix.size + 3] !== 1 || qrMatrix.modules[1 * qrMatrix.size + 1] !== 0) finderOk = false;
  assert(finderOk, 'QR matrix has ISO-compliant finder pattern & separator');

  // Headless QR bit-stream decode: verify format info mask + full byte-for-byte URL recovery
  const qrSize = qrMatrix.size;
  let rawFmt = 0;
  for (let i = 0; i <= 5; i++) rawFmt = (rawFmt << 1) | qrMatrix.modules[8 * qrSize + i];
  rawFmt = (rawFmt << 1) | qrMatrix.modules[8 * qrSize + 7];
  rawFmt = (rawFmt << 1) | qrMatrix.modules[8 * qrSize + 8];
  rawFmt = (rawFmt << 1) | qrMatrix.modules[7 * qrSize + 8];
  for (let i = 9; i < 15; i++) rawFmt = (rawFmt << 1) | qrMatrix.modules[(14 - i) * qrSize + 8];
  const unmaskedFmt = rawFmt ^ 0x5412;
  const decodedMask = (unmaskedFmt >> 10) & 0b111;
  const decodedEcBits = (unmaskedFmt >> 13) & 0b11;
  assert((decodedEcBits === 0b00 && qrMatrix.ecLevel === 'M') || (decodedEcBits === 0b01 && qrMatrix.ecLevel === 'L'), `QR format info EC level matches (${qrMatrix.ecLevel})`);
  const applyMask = (m: number, r: number, c: number): boolean => {
    switch (m) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) & 1) === 0;
      case 7: return ((((r + c) % 2) + ((r * c) % 3)) & 1) === 0;
      default: return false;
    }
  };
  // Verify exact byte-for-byte decode on a single-block QR (v3-M holds up to 42 B) AND multi-block v9-M
  const shortUrl = 'https://lumina.io/p#st=v2.test123';
  const shortQr = encodeQrMatrix(shortUrl, 'M');
  assert(shortQr.version <= 3, `Short share link uses compact single-block QR v${shortQr.version}`);
  let shortFmt = 0;
  for (let i = 0; i <= 5; i++) shortFmt = (shortFmt << 1) | shortQr.modules[8 * shortQr.size + i];
  shortFmt = (shortFmt << 1) | shortQr.modules[8 * shortQr.size + 7];
  shortFmt = (shortFmt << 1) | shortQr.modules[8 * shortQr.size + 8];
  shortFmt = (shortFmt << 1) | shortQr.modules[7 * shortQr.size + 8];
  for (let i = 9; i < 15; i++) shortFmt = (shortFmt << 1) | shortQr.modules[(14 - i) * shortQr.size + 8];
  const shortMask = ((shortFmt ^ 0x5412) >> 10) & 0b111;
  // Read first 280 unmasked bits of v3-M (single data block, alignment pattern at (22,22))
  const isFnV3 = (r: number, c: number, s: number): boolean => {
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= s - 8) || (r >= s - 8 && c <= 8)) return true;
    if (r === 6 || c === 6) return true;
    if (shortQr.version >= 2) {
      const center = shortQr.version === 2 ? 18 : 22;
      if (Math.abs(r - center) <= 2 && Math.abs(c - center) <= 2) return true;
    }
    return false;
  };
  const streamBits: number[] = [];
  let up = true;
  for (let col = shortQr.size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < shortQr.size; step++) {
      const r = up ? shortQr.size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (isFnV3(r, c, shortQr.size)) continue;
        streamBits.push(shortQr.modules[r * shortQr.size + c] ^ (applyMask(shortMask, r, c) ? 1 : 0));
      }
    }
    up = !up;
  }
  const readBits = (offset: number, len: number): number => {
    let v = 0;
    for (let i = 0; i < len; i++) v = (v << 1) | streamBits[offset + i];
    return v;
  };
  const modeBits = readBits(0, 4);
  const charCount = readBits(4, 8);
  const decodedBytes = new Uint8Array(charCount);
  for (let i = 0; i < charCount; i++) decodedBytes[i] = readBits(12 + i * 8, 8);
  const decodedUrlText = new TextDecoder().decode(decodedBytes);
  assert(modeBits === 0b0100, 'QR data stream begins with ISO Byte mode indicator (0100)');
  assert(decodedUrlText === shortUrl, `Headless QR matrix bit-stream decoded exact URL byte-for-byte ("${decodedUrlText}")`);

  // Also verify first nibble of multi-block v9-M (ohmsBuilt.url) starts with Byte mode (0100)
  const v9ModeBits =
    ((qrMatrix.modules[(qrSize - 1) * qrSize + (qrSize - 1)] ^ (applyMask(decodedMask, qrSize - 1, qrSize - 1) ? 1 : 0)) << 3) |
    ((qrMatrix.modules[(qrSize - 1) * qrSize + (qrSize - 2)] ^ (applyMask(decodedMask, qrSize - 1, qrSize - 2) ? 1 : 0)) << 2) |
    ((qrMatrix.modules[(qrSize - 2) * qrSize + (qrSize - 1)] ^ (applyMask(decodedMask, qrSize - 2, qrSize - 1) ? 1 : 0)) << 1) |
    (qrMatrix.modules[(qrSize - 2) * qrSize + (qrSize - 2)] ^ (applyMask(decodedMask, qrSize - 2, qrSize - 2) ? 1 : 0));
  assert(v9ModeBits === 0b0100, 'Multi-block v9-M QR matrix starts with ISO Byte mode indicator (0100)');

  const qrSvg = renderQrSvg(ohmsBuilt.url, { sizePx: 216, ecLevel: 'M' });
  assert(qrSvg.svg.startsWith('<svg ') && qrSvg.svg.includes('fill="#FFFFFF"') && qrSvg.svg.includes('fill="#000000"'), 'Offline QR renders pure-SVG with pure white quiet zone and pure black modules');

  // 4B: Slot-locked piece identity (slotAt[64]) & State Export/Restore on LIVE Chess & Draughts VMs
  const ASTScriptVM = require('../static/player/ast-script-vm.js');
  const ASTMathsEngine = require('../static/player/ast-maths-engine.js');
  (globalThis as any).ASTMathsEngine = ASTMathsEngine;

  const extractScript = (astPath: string): string => {
    const raw = fs.readFileSync(astPath, 'utf8');
    const m = raw.match(/\(:script\s+:id\s+"[^"]+"\s+:max-steps\s+\d+\s+"([\s\S]*)"\s*\)\s*\)\s*$/);
    if (!m) throw new Error(`Could not extract (:script) from ${astPath}`);
    return m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  };

  const makeMockEngine = () => ({
    vars: { ai_level: 0 } as Record<string, any>,
    snapCalls: 0,
    setVar(k: string, v: any) { this.vars[k] = v; },
    snapMotionBriefly() { this.snapCalls++; },
    updateComputedVars() {},
    applyBindings() {},
  });

  // --- Chess VM tests ---
  const chessEng = makeMockEngine();
  const chessVm = new ASTScriptVM(chessEng);
  chessVm.mount({ scripts: [{ id: 'chess-rules', maxSteps: 50000, code: extractScript(path.join(ROOT, 'static/cartridges/chess.ast')) }] });
  assert(chessEng.snapCalls >= 1, 'Chess initBoard() triggered snapMotion()');

  // e2 (sq 52) -> e4 (sq 36), then g8 (sq 6) -> f6 (sq 21)
  const e2SlotBefore = chessVm.call('getSlotAt', 52).value;
  const g8SlotBefore = chessVm.call('getSlotAt', 6).value;
  assert(e2SlotBefore >= 0 && e2SlotBefore < 16, `Chess e2 starts in valid Ivory slot (${e2SlotBefore})`);
  assert(g8SlotBefore >= 16 && g8SlotBefore < 32, `Chess g8 starts in valid Ebony slot (${g8SlotBefore})`);

  chessVm.call('onSquareClick', '52');
  chessVm.call('onSquareClick', '36');
  const e4SlotAfter = chessVm.call('getSlotAt', 36).value;
  assert(e4SlotAfter === e2SlotBefore, `Chess e2->e4 preserved exact slot ID (${e2SlotBefore} === ${e4SlotAfter})`);
  assert(chessVm.call('getSlotAt', 52).value === -1, 'Chess e2 slot cleared after move');

  chessVm.call('onSquareClick', '6');
  chessVm.call('onSquareClick', '21');
  const f6SlotAfter = chessVm.call('getSlotAt', 21).value;
  assert(f6SlotAfter === g8SlotBefore, `Chess g8->f6 preserved exact slot ID (${g8SlotBefore} === ${f6SlotAfter})`);

  // Undo restores exact slot ID back to g8
  chessVm.call('onUndo');
  assert(chessVm.call('getSlotAt', 6).value === g8SlotBefore, 'Chess Undo restored exact g8 slot ID');
  assert(chessVm.call('getSlotAt', 21).value === -1, 'Chess Undo cleared f6 slot');

  // Kingside castling preserves BOTH King and Rook slot IDs
  const castleBoard = new Array(64).fill(0);
  castleBoard[4] = -6;
  castleBoard[60] = 6;
  castleBoard[63] = 4;
  chessVm.call('setTestBoard', castleBoard, { turn: 1, castling: { wK: true, wQ: false, bK: false, bQ: false } });
  const wKingSlot = chessVm.call('getSlotAt', 60).value;
  const wRookSlot = chessVm.call('getSlotAt', 63).value;
  chessVm.call('onSquareClick', '60');
  chessVm.call('onSquareClick', '62');
  assert(chessVm.call('getSlotAt', 62).value === wKingSlot, 'Chess castling preserved White King slot ID');
  assert(chessVm.call('getSlotAt', 61).value === wRookSlot, 'Chess castling preserved White Rook slot ID');

  // Chess onExportState -> State Codec v2 -> onRestoreState round-trip
  const exportedChess = chessVm.call('onExportState').value;
  const encodedChess = encodeLessonState({ presetId: 'chess', scriptState: exportedChess });
  assert(encodedChess.byteLength <= 64, `Compact Chess URL state is only ${encodedChess.byteLength} bytes`);
  const decodedChess = decodeLessonState(encodedChess.hash);
  assert(decodedChess?.scriptState?.kind === 'chess', 'Decoded Chess URL state has kind === chess');
  const chessEng2 = makeMockEngine();
  const chessVm2 = new ASTScriptVM(chessEng2);
  chessVm2.mount({ scripts: [{ id: 'chess-rules', maxSteps: 50000, code: extractScript(path.join(ROOT, 'static/cartridges/chess.ast')) }] });
  const restoredOk = chessVm2.call('onRestoreState', decodedChess!.scriptState).value;
  assert(restoredOk === true, 'Chess onRestoreState succeeded on fresh VM');
  const reExportedChess = chessVm2.call('onExportState').value;
  assert(reExportedChess.board[62] === 6 && reExportedChess.board[61] === 4 && reExportedChess.turn === -1, 'Restored Chess position matches exact castled board & turn');
  assert(chessVm.getStats().maxObservedSteps < 45000, `Chess max VM steps stayed below 45,000 (${chessVm.getStats().maxObservedSteps})`);

  // --- Draughts VM tests ---
  const drEng = makeMockEngine();
  const drVm = new ASTScriptVM(drEng);
  drVm.mount({ scripts: [{ id: 'draughts-rules', maxSteps: 50000, code: extractScript(path.join(ROOT, 'static/cartridges/draughts.ast')) }] });
  assert(drEng.snapCalls >= 1, 'Draughts initBoard() triggered snapMotion()');

  // Set up double-jump + King promotion for Ivory: man on sq 35 (D4) jumps Ebony on 26 (C5) -> 17 (B6), then jumps Ebony on 10 (C7) -> 3 (D8 King!)
  const drBoard = new Array(64).fill(0);
  drBoard[35] = 1;
  drBoard[26] = -1;
  drBoard[10] = -1;
  drBoard[7] = -1; // keep game ongoing
  drVm.call('setTestBoard', drBoard, { turn: 1 });
  const jumperSlot = drVm.call('getSlotAt', 35).value;
  assert(jumperSlot >= 0 && jumperSlot < 12, `Draughts jumper starts in Ivory slot (${jumperSlot})`);
  drVm.call('onSquareClick', '35');
  drVm.call('onSquareClick', '17');
  assert(drVm.call('getSlotAt', 17).value === jumperSlot, 'Draughts jump 1 preserved exact slot ID');
  assert(drVm.call('getSlotAt', 26).value === -1, 'Draughts jump 1 cleared captured piece slot');
  drVm.call('onSquareClick', '3');
  assert(drVm.call('getSlotAt', 3).value === jumperSlot, 'Draughts jump 2 + King promotion preserved exact slot ID');
  assert(drEng.vars[`c${jumperSlot}_king`] === 1, 'Draughts promoted slot shows King crown');

  // Draughts onExportState -> State Codec v2 -> onRestoreState round-trip
  const exportedDr = drVm.call('onExportState').value;
  const encodedDr = encodeLessonState({ presetId: 'draughts', scriptState: exportedDr });
  assert(encodedDr.byteLength <= 48, `Compact Draughts URL state is only ${encodedDr.byteLength} bytes`);
  const decodedDr = decodeLessonState(encodedDr.hash);
  assert(decodedDr?.scriptState?.kind === 'draughts', 'Decoded Draughts URL state has kind === draughts');
  const drEng2 = makeMockEngine();
  const drVm2 = new ASTScriptVM(drEng2);
  drVm2.mount({ scripts: [{ id: 'draughts-rules', maxSteps: 50000, code: extractScript(path.join(ROOT, 'static/cartridges/draughts.ast')) }] });
  assert(drVm2.call('onRestoreState', decodedDr!.scriptState).value === true, 'Draughts onRestoreState succeeded on fresh VM');
  const reExportedDr = drVm2.call('onExportState').value;
  assert(reExportedDr.board[3] === 2 && reExportedDr.board[7] === -1 && reExportedDr.turn === -1, 'Restored Draughts position matches exact crowned King & turn');
  assert(drVm.getStats().maxObservedSteps < 45000, `Draughts max VM steps stayed below 45,000 (${drVm.getStats().maxObservedSteps})`);

  // 4C: 150-in-1 Electronic Project Lab — compact circuit URL state, QR compatibility, & expanded 15 projects / 12 starters
  const circuitBuilt = buildShareableStateUrl(
    {
      presetId: 'electronic-project-lab',
      vars: {
        powerOn: 1,
        acMode: 0,
        tuningKhz: 990,
        lightLevel: 35,
        clLedGreen: 1, // derived telemetry -> must be stripped
        clStatus: 'LIVE', // derived telemetry -> must be stripped
      },
      scriptState: {
        kind: 'circuit',
        projectIdx: 14, // #15 74HC00 NAND Vault Lock
        icId: '74hc00',
        viewId: 'ic',
        wires: [[1, 36], [32, 2], [1, 23], [24, 29], [1, 27], [28, 30], [31, 25], [26, 2]],
      },
    },
    'https://lumina.school/player'
  );
  assert(circuitBuilt.mode === 'circuit', '150-in-1 circuit URL state encoded with mode === circuit');
  assert(circuitBuilt.byteLength <= 110, `8-wire 150-in-1 circuit + knobs packed into ${circuitBuilt.byteLength} bytes`);
  assert(circuitBuilt.qrCompatible === true, `8-wire 150-in-1 circuit URL (${circuitBuilt.urlByteLength} B) fits inside offline QR code`);
  const circuitDecoded = decodeLessonStateWithReason(circuitBuilt.hash);
  assert(circuitDecoded.ok && circuitDecoded.state.scriptState?.kind === 'circuit', 'Decoded 150-in-1 circuit state cleanly');
  if (circuitDecoded.ok && circuitDecoded.state.scriptState?.kind === 'circuit') {
    const cs = circuitDecoded.state.scriptState;
    assert(cs.projectIdx === 14 && cs.icId === '74hc00' && cs.viewId === 'ic', 'Circuit state preserved exact projectIdx, IC (74hc00), and camera view (ic)');
    assert(cs.wires.length === 8 && cs.wires[0][0] === 1 && cs.wires[0][1] === 36, 'Circuit state preserved all 8 jumper wire pairs');
    assert(circuitDecoded.state.vars.tuningKhz === 990 && circuitDecoded.state.vars.clLedGreen === undefined, 'Circuit state preserved user knobs while stripping derived cl* telemetry');
  }
  const elAstSource = fs.readFileSync(path.join(ROOT, 'static/cartridges/electronic-project-lab.ast'), 'utf8');
  const projMatches = elAstSource.match(/\(:project\s+:num\s+\d+/g) || [];
  assert(projMatches.length === 15, `electronic-project-lab.ast contains all 15 experiments (#01–#15, found ${projMatches.length})`);
}

(async () => {
  try {
    await runPhase1Tests();
    await runPhase3Tests();
    await runPhase4Tests();
    console.log(`\nALL ROADMAP PHASE TESTS PASSED (${passed} passed, ${failed} failed)`);
    process.exit(0);
  } catch (err) {
    console.error('\nROADMAP TEST SUITE FAILED:', err);
    process.exit(1);
  }
})();
