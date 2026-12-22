/**
 * tests/test-mp4-atom-parser.ts
 *
 * Zero-dependency verification suite for the streaming ISOBMFF / MP4 / QuickTime atom parser
 * (src/utils/mp4AtomParser.ts) and its Film cartridge importer integration (src/utils/filmCartridgeBuilder.ts).
 */

import assert from 'node:assert/strict';
import {
  parseMp4MetadataFromBlob,
  parseMp4MetadataFromBuffer,
} from '../src/utils/mp4AtomParser';
import {
  buildInteractiveFilmScaffold,
  clamp01,
  parseFilmModelFromCartridge,
  probeVideoFileMetadata,
} from '../src/utils/filmCartridgeBuilder';

const enc = new TextEncoder();

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

function u16(val: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, val, false);
  return b;
}

function u32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val >>> 0, false);
  return b;
}

function u64(val: number): Uint8Array {
  const b = new Uint8Array(8);
  const dv = new DataView(b.buffer);
  const hi = Math.floor(val / 4294967296);
  const lo = val >>> 0;
  dv.setUint32(0, hi, false);
  dv.setUint32(4, lo, false);
  return b;
}

function fourcc(str: string): Uint8Array {
  const b = new Uint8Array(4);
  for (let i = 0; i < 4; i++) b[i] = str.charCodeAt(i) & 0xff;
  return b;
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  const body = concatBytes(...payloads);
  return concatBytes(u32(8 + body.length), fourcc(type), body);
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const vf = new Uint8Array(4);
  vf[0] = version & 0xff;
  vf[1] = (flags >> 16) & 0xff;
  vf[2] = (flags >> 8) & 0xff;
  vf[3] = flags & 0xff;
  return box(type, vf, ...payloads);
}

function encodeIso639(lang: string): number {
  const c0 = (lang.charCodeAt(0) - 0x60) & 0x1f;
  const c1 = (lang.charCodeAt(1) - 0x60) & 0x1f;
  const c2 = (lang.charCodeAt(2) - 0x60) & 0x1f;
  return (c0 << 10) | (c1 << 5) | c2;
}

function makeTx3gSample(text: string): Uint8Array {
  const utf8 = enc.encode(text);
  return concatBytes(u16(utf8.length), utf8);
}

function makeWvttSample(text: string): Uint8Array {
  return box('vttc', box('payl', enc.encode(text)));
}

function makeIlstItem(atomType: string, text: string): Uint8Array {
  const dataPayload = concatBytes(u32(1), u32(0), enc.encode(text)); // type=1 (UTF-8)
  return box(atomType, box('data', dataPayload));
}

function makeStsd(codec: string, width = 0, height = 0): Uint8Array {
  // Minimal sample entry: 6 reserved + 2 dataRefIdx + padding
  if (width > 0 && height > 0) {
    // VisualSampleEntry has width at offset 24 (relative to entry payload) and height at 26
    const entryBody = new Uint8Array(78);
    const dv = new DataView(entryBody.buffer);
    dv.setUint16(6, 1, false); // data_reference_index
    dv.setUint16(24, width, false);
    dv.setUint16(26, height, false);
    return fullBox('stsd', 0, 0, u32(1), box(codec, entryBody));
  }
  const entryBody = new Uint8Array(16);
  return fullBox('stsd', 0, 0, u32(1), box(codec, entryBody));
}

function makeSampleTrack(opts: {
  trackId: number;
  handler: string;
  codec: string;
  timescale: number;
  lang?: string;
  width?: number;
  height?: number;
  chapRefIds?: number[];
  samples?: Array<{ offset: number; size: number; durationTicks: number }>;
}): Uint8Array {
  const tkhdPayload = new Uint8Array(80);
  const tkDv = new DataView(tkhdPayload.buffer);
  tkDv.setUint32(8, opts.trackId, false); // track_ID (v0)
  tkDv.setUint32(16, opts.timescale * 60, false); // duration
  if (opts.width && opts.height) {
    tkDv.setUint32(72, opts.width << 16, false);
    tkDv.setUint32(76, opts.height << 16, false);
  }
  const tkhd = fullBox('tkhd', 0, 3, tkhdPayload);

  const tref =
    opts.chapRefIds && opts.chapRefIds.length > 0
      ? box('tref', box('chap', ...opts.chapRefIds.map((id) => u32(id))))
      : new Uint8Array(0);

  const mdhdPayload = new Uint8Array(20);
  const mdDv = new DataView(mdhdPayload.buffer);
  mdDv.setUint32(8, opts.timescale, false);
  mdDv.setUint32(12, opts.timescale * 60, false);
  mdDv.setUint16(16, encodeIso639(opts.lang || 'eng'), false);
  const mdhd = fullBox('mdhd', 0, 0, mdhdPayload);

  const hdlr = fullBox('hdlr', 0, 0, u32(0), fourcc(opts.handler), new Uint8Array(12), enc.encode('Track\0'));

  const samples = opts.samples || [];
  const stsd = makeStsd(opts.codec, opts.width || 0, opts.height || 0);
  const stts = fullBox(
    'stts',
    0,
    0,
    u32(samples.length),
    ...samples.map((s) => concatBytes(u32(1), u32(s.durationTicks)))
  );
  const stsc = fullBox(
    'stsc',
    0,
    0,
    u32(samples.length > 0 ? 1 : 0),
    ...(samples.length > 0 ? [concatBytes(u32(1), u32(1), u32(1))] : [])
  );
  const stsz = fullBox('stsz', 0, 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.size)));
  const stco = fullBox('stco', 0, 0, u32(samples.length), ...samples.map((s) => u32(s.offset)));

  const stbl = box('stbl', stsd, stts, stsc, stsz, stco);
  const minf = box('minf', stbl);
  const mdia = box('mdia', mdhd, hdlr, minf);
  return box('trak', tkhd, tref, mdia);
}

function buildSyntheticMp4WithNeroAndTx3g(): Uint8Array {
  const ftyp = box('ftyp', fourcc('isom'), u32(512), fourcc('isom'), fourcc('mp41'));

  // Build mdat with 64 KiB dummy video bytes followed by 3 real tx3g subtitle samples
  const dummyVideo = new Uint8Array(64 * 1024);
  for (let i = 0; i < dummyVideo.length; i++) dummyVideo[i] = i & 0xff;

  const sub1 = makeTx3gSample('Welcome to the Solar System.');
  const sub2 = makeTx3gSample('Mercury, Venus, Earth and Mars are rocky.');
  const sub3 = makeTx3gSample('Jupiter and Saturn are gas giants.');

  const mdatHeaderStart = ftyp.length;
  const mdatBodyStart = mdatHeaderStart + 8;
  const off1 = mdatBodyStart + dummyVideo.length;
  const off2 = off1 + sub1.length;
  const off3 = off2 + sub2.length;

  const mdat = box('mdat', dummyVideo, sub1, sub2, sub3);

  // mvhd v0: timescale=1000, duration=60000 (60.0s)
  const mvhdPayload = new Uint8Array(96);
  const mvDv = new DataView(mvhdPayload.buffer);
  mvDv.setUint32(8, 1000, false);
  mvDv.setUint32(12, 60000, false);
  const mvhd = fullBox('mvhd', 0, 0, mvhdPayload);

  // ilst metadata tags
  const ilst = box(
    'ilst',
    makeIlstItem('\u00a9nam', 'Solar System Voyage'),
    makeIlstItem('\u00a9ART', 'St Joseph Science Dept'),
    makeIlstItem('\u00a9alb', 'KS2 Astronomy'),
    makeIlstItem('\u00a9cmt', 'Exploring the inner and outer planets'),
    makeIlstItem('\u00a9day', '2026'),
    makeIlstItem('\u00a9gen', 'Education')
  );
  const meta = fullBox('meta', 0, 0, fullBox('hdlr', 0, 0, u32(0), fourcc('mdir'), new Uint8Array(12)), ilst);

  // Nero/FFmpeg chpl v1 (timestamps in 100ns units)
  const makeChplEntry = (sec: number, title: string) => {
    const tBytes = enc.encode(title);
    return concatBytes(u64(Math.round(sec * 1e7)), new Uint8Array([tBytes.length]), tBytes);
  };
  const chpl = fullBox(
    'chpl',
    1,
    0,
    u32(0), // reserved in v1
    new Uint8Array([3]), // entry count
    makeChplEntry(0.0, 'Introduction'),
    makeChplEntry(15.5, 'Inner Rocky Planets'),
    makeChplEntry(38.0, 'Gas Giants & Beyond')
  );
  const udta = box('udta', meta, chpl);

  const videoTrack = makeSampleTrack({
    trackId: 1,
    handler: 'vide',
    codec: 'avc1',
    timescale: 1000,
    width: 1280,
    height: 720,
  });
  const audioTrack = makeSampleTrack({
    trackId: 2,
    handler: 'soun',
    codec: 'mp4a',
    timescale: 48000,
  });
  const subTrack = makeSampleTrack({
    trackId: 3,
    handler: 'sbtl',
    codec: 'tx3g',
    timescale: 1000,
    lang: 'eng',
    samples: [
      { offset: off1, size: sub1.length, durationTicks: 5000 },
      { offset: off2, size: sub2.length, durationTicks: 10500 },
      { offset: off3, size: sub3.length, durationTicks: 22500 },
    ],
  });

  const moov = box('moov', mvhd, udta, videoTrack, audioTrack, subTrack);
  return concatBytes(ftyp, mdat, moov);
}

function buildSyntheticMp4WithQtChaptersAndWvtt(): Uint8Array {
  const ftyp = box('ftyp', fourcc('qt  '), u32(0), fourcc('qt  '));
  const chap1 = makeTx3gSample('Opening Prayer');
  const chap2 = makeTx3gSample('Gospel Reading');
  const vtt1 = makeWvttSample('Glory to God in the highest.');

  const mdatBodyStart = ftyp.length + 8;
  const c1Off = mdatBodyStart;
  const c2Off = c1Off + chap1.length;
  const v1Off = c2Off + chap2.length;
  const mdat = box('mdat', chap1, chap2, vtt1);

  const mvhdPayload = new Uint8Array(96);
  const mvDv = new DataView(mvhdPayload.buffer);
  mvDv.setUint32(8, 1000, false);
  mvDv.setUint32(12, 40000, false);
  const mvhd = fullBox('mvhd', 0, 0, mvhdPayload);

  const videoTrack = makeSampleTrack({
    trackId: 1,
    handler: 'vide',
    codec: 'avc1',
    timescale: 1000,
    width: 1920,
    height: 1080,
    chapRefIds: [2],
  });
  const qtChapTrack = makeSampleTrack({
    trackId: 2,
    handler: 'text',
    codec: 'text',
    timescale: 1000,
    samples: [
      { offset: c1Off, size: chap1.length, durationTicks: 20000 },
      { offset: c2Off, size: chap2.length, durationTicks: 20000 },
    ],
  });
  const wvttTrack = makeSampleTrack({
    trackId: 3,
    handler: 'sbtl',
    codec: 'wvtt',
    timescale: 1000,
    lang: 'eng',
    samples: [{ offset: v1Off, size: vtt1.length, durationTicks: 8000 }],
  });

  const moov = box('moov', mvhd, videoTrack, qtChapTrack, wvttTrack);
  return concatBytes(ftyp, mdat, moov);
}

async function runTests() {
  console.log('🎬 Running MP4 / ISOBMFF Atom Parser & Film Importer verification...');

  // 1. Direct ArrayBuffer parsing (moov after mdat, Nero chpl + ilst tags + tx3g subtitles)
  const mp4Bytes = buildSyntheticMp4WithNeroAndTx3g();
  const parsed = await parseMp4MetadataFromBuffer(mp4Bytes);
  assert.ok(parsed, 'Expected valid MP4 metadata from synthetic buffer');
  assert.equal(parsed.brand, 'isom');
  assert.equal(parsed.durationSec, 60);
  assert.equal(parsed.width, 1280);
  assert.equal(parsed.height, 720);
  assert.equal(parsed.videoCodec, 'avc1');
  assert.equal(parsed.audioCodec, 'mp4a');
  assert.equal(parsed.tags.title, 'Solar System Voyage');
  assert.equal(parsed.tags.artist, 'St Joseph Science Dept');
  assert.equal(parsed.tags.album, 'KS2 Astronomy');
  assert.equal(parsed.tags.description, 'Exploring the inner and outer planets');
  assert.equal(parsed.tags.year, '2026');
  assert.equal(parsed.tags.genre, 'Education');

  assert.equal(parsed.chapters.length, 3, 'Expected 3 Nero chapters');
  assert.equal(parsed.chapters[0].title, 'Introduction');
  assert.equal(parsed.chapters[0].startSec, 0);
  assert.equal(parsed.chapters[1].title, 'Inner Rocky Planets');
  assert.equal(parsed.chapters[1].startSec, 15.5);
  assert.equal(parsed.chapters[2].title, 'Gas Giants & Beyond');
  assert.equal(parsed.chapters[2].startSec, 38);

  assert.equal(parsed.subtitles.length, 3, 'Expected 3 embedded tx3g caption cues');
  assert.equal(parsed.subtitles[0].text, 'Welcome to the Solar System.');
  assert.equal(parsed.subtitles[0].lang, 'eng');
  assert.equal(parsed.subtitles[1].text, 'Mercury, Venus, Earth and Mars are rocky.');
  assert.equal(parsed.subtitles[2].text, 'Jupiter and Saturn are gas giants.');
  console.log('  ✅ Test 1 passed: ftyp, mvhd, ilst tags, Nero chpl chapters & tx3g captions parsed accurately.');

  // 2. Zero-copy streaming Blob.slice() verification (skips 64 KiB mdat video payload!)
  let bytesReadFromBlob = 0;
  const realBlob = new Blob([mp4Bytes], { type: 'video/mp4' });
  const instrumentedBlob = {
    size: realBlob.size,
    type: realBlob.type,
    slice(start?: number, end?: number, contentType?: string) {
      const s = Math.max(0, start ?? 0);
      const e = Math.min(realBlob.size, end ?? realBlob.size);
      bytesReadFromBlob += Math.max(0, e - s);
      return realBlob.slice(s, e, contentType);
    },
  } as unknown as Blob;

  const streamed = await parseMp4MetadataFromBlob(instrumentedBlob);
  assert.ok(streamed, 'Expected valid MP4 metadata from streaming Blob');
  assert.equal(streamed.tags.title, 'Solar System Voyage');
  assert.equal(streamed.chapters.length, 3);
  assert.equal(streamed.subtitles.length, 3);
  assert.ok(
    bytesReadFromBlob < 4096,
    `Expected zero-copy Blob.slice() to skip 64 KiB mdat, but read ${bytesReadFromBlob} bytes of ${mp4Bytes.length}`
  );
  console.log(
    `  ✅ Test 2 passed: zero-copy Blob.slice() read only ${bytesReadFromBlob} B of ${mp4Bytes.length} B (${((1 - bytesReadFromBlob / mp4Bytes.length) * 100).toFixed(1)}% skipped).`
  );

  // 3. QuickTime tref/chap chapters + WebVTT (wvtt/vttc/payl) subtitle track
  const qtBytes = buildSyntheticMp4WithQtChaptersAndWvtt();
  const qtParsed = await parseMp4MetadataFromBuffer(qtBytes);
  assert.ok(qtParsed, 'Expected valid QuickTime MP4 metadata');
  assert.equal(qtParsed.width, 1920);
  assert.equal(qtParsed.height, 1080);
  assert.equal(qtParsed.chapters.length, 2, 'Expected 2 QuickTime tref/chap chapters');
  assert.equal(qtParsed.chapters[0].title, 'Opening Prayer');
  assert.equal(qtParsed.chapters[1].title, 'Gospel Reading');
  assert.equal(qtParsed.chapters[1].startSec, 20);
  assert.equal(qtParsed.subtitles.length, 1, 'Expected 1 WebVTT wvtt caption cue');
  assert.equal(qtParsed.subtitles[0].text, 'Glory to God in the highest.');
  console.log('  ✅ Test 3 passed: QuickTime tref/chap chapter tracks & WebVTT (wvtt) captions decoded.');

  // 4. End-to-end Film cartridge probe + scaffold + round-trip parser
  const probed = await probeVideoFileMetadata(realBlob);
  assert.equal(probed.durationSec, 60);
  assert.equal(probed.width, 800);
  assert.equal(probed.height, 450);
  assert.ok(probed.mp4, 'Expected probeVideoFileMetadata to attach mp4 atom metadata');

  const scaffold = buildInteractiveFilmScaffold({
    id: 'solar-system-voyage',
    title: probed.mp4!.tags.title || 'Fallback',
    stage: probed.mp4!.tags.album,
    videoUrl: 'blob:local-test',
    durationSec: probed.durationSec,
    width: probed.width,
    height: probed.height,
    chapters: probed.mp4!.chapters.map((ch) => ({
      t: clamp01(ch.startSec / probed.durationSec),
      title: ch.title,
    })),
    subtitles: probed.mp4!.subtitles.map((sub) => ({
      start: clamp01(sub.startSec / probed.durationSec),
      end: clamp01(sub.endSec / probed.durationSec),
      en: sub.text,
    })),
  });

  assert.ok(scaffold.astSource.includes(':title "Solar System Voyage"'));
  assert.ok(scaffold.astSource.includes(':title "Inner Rocky Planets"'));
  assert.ok(scaffold.astSource.includes(':title "Gas Giants & Beyond"'));
  assert.ok(scaffold.astSource.includes('Welcome to the Solar System.'));
  assert.ok(scaffold.astSource.includes('Jupiter and Saturn are gas giants.'));

  const roundTripped = parseFilmModelFromCartridge(scaffold.astSource, scaffold.svgMarkup, {
    id: 'solar-system-voyage',
    title: 'Fallback',
  });
  assert.equal(roundTripped.chapters?.length, 3, 'Expected 3 chapters preserved on Film Studio round-trip');
  assert.equal(roundTripped.subtitles.length, 3, 'Expected 3 subtitles preserved on Film Studio round-trip');
  console.log('  ✅ Test 4 passed: Film cartridge scaffold & round-trip preserve chapters (:keyframes) & captions (:subtitles).');

  // 5. Malformed / non-MP4 inputs return null cleanly
  assert.equal(await parseMp4MetadataFromBuffer(new Uint8Array(0)), null);
  assert.equal(await parseMp4MetadataFromBuffer(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x00, 0x00, 0x00])), null);
  assert.equal(await parseMp4MetadataFromBuffer(enc.encode('not an mp4 file at all')), null);
  assert.equal(await parseMp4MetadataFromBlob(new Blob([new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0])])), null);
  console.log('  ✅ Test 5 passed: malformed and non-MP4 inputs safely return null.');

  console.log('🎉 All MP4 / ISOBMFF atom parser verification tests passed!');
}

runTests().catch((err) => {
  console.error('❌ MP4 atom parser tests failed:', err);
  process.exit(1);
});
