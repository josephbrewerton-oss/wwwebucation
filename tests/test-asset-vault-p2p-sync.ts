/**
 * tests/test-asset-vault-p2p-sync.ts
 *
 * Regression & integration test suite for:
 *  1. Unified EdgeLearningEngineDB v9 schema alignment (Host + Player)
 *  2. Unified Reusable Asset Vault (ASTLocalStore: SHA-256, SVG sanitization, CRUD, transitive bundle export/import)
 *  3. Runtime `vault:` resolution (ASTShapePrimitives shapes + <defs>, ASTAudioSynth sounds, skills)
 *  4. Peer-to-Peer WebRTC binary chunk sync (ASTWebRTCBus: manifest diff, multi-chunk transfer,
 *     out-of-order reassembly, SHA-256 tamper rejection, and hash-dedup skip)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

function createIsolatedMemoryStore(baseStore: any) {
  const assets = new Map<string, any>();
  const cartridges = new Map<string, any>();
  return {
    normalizeAssetId: baseStore.normalizeAssetId,
    sha256Hex: baseStore.sha256Hex,
    putVaultAsset: async (input: any) => {
      const id = baseStore.normalizeAssetId(input.id);
      const kind = String(input.kind || 'shape').toLowerCase();
      const payload = kind === 'shape' ? baseStore.sanitizeSvgMarkup(input.payload) : String(input.payload || '').trim();
      const defsMarkup = input.defsMarkup ? baseStore.sanitizeSvgMarkup(input.defsMarkup) : '';
      const sha256 = baseStore.computeAssetHash(kind, payload, defsMarkup);
      const rec = {
        ...input,
        id,
        kind,
        payload,
        ...(defsMarkup ? { defsMarkup } : {}),
        sha256,
        bytes: Buffer.byteLength(payload, 'utf8') + Buffer.byteLength(defsMarkup, 'utf8'),
        updatedAt: Date.now()
      };
      assets.set(id, rec);
      return rec;
    },
    getVaultAsset: async (id: string) => assets.get(baseStore.normalizeAssetId(id)) || null,
    getVaultAssetSync: (id: string) => assets.get(baseStore.normalizeAssetId(id)) || null,
    listVaultAssets: async (kind?: string) => {
      const all = Array.from(assets.values());
      return kind ? all.filter((a) => a.kind === kind) : all;
    },
    putVaultCartridge: async (item: any) => {
      const rec = { ...item, id: String(item.id).trim(), updatedAt: Date.now() };
      cartridges.set(rec.id, rec);
      return rec;
    },
    getVaultCartridge: async (id: string) => cartridges.get(String(id).trim()) || null,
    getVaultCartridges: async () => Array.from(cartridges.values()),
    _assets: assets,
    _cartridges: cartridges,
  };
}

interface MockChannelOpts {
  shuffleChunks?: boolean;
  corruptChunkIndex?: number;
}

function createMockDataChannelPair(opts: MockChannelOpts = {}) {
  let sentCountA = 0;
  let sentCountB = 0;
  let chunkBufferAtoB: ArrayBuffer[] = [];

  const flushShuffled = () => {
    if (chunkBufferAtoB.length === 0) return;
    const list = chunkBufferAtoB.slice();
    chunkBufferAtoB = [];
    // Deterministic reversal (last chunk arrives first!) to stress out-of-order reassembly
    list.reverse();
    for (const pkt of list) {
      if (chB.onmessage) chB.onmessage({ data: pkt });
    }
  };

  const chA: any = {
    readyState: 'open',
    binaryType: 'arraybuffer',
    bufferedAmount: 0,
    bufferedAmountLowThreshold: 0,
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
    onbufferedamountlow: null,
    send(data: any) {
      sentCountA++;
      if (data instanceof ArrayBuffer) {
        const copy = data.slice(0);
        const view = new DataView(copy);
        if (view.byteLength >= 21 && view.getUint8(0) === 0x0c) {
          const chunkIdx = view.getUint32(5, false);
          const totalChunks = view.getUint32(9, false);
          if (opts.corruptChunkIndex !== undefined && chunkIdx === opts.corruptChunkIndex) {
            // Flip 1 byte in the payload region
            view.setUint8(21, view.getUint8(21) ^ 0xff);
          }
          if (opts.shuffleChunks) {
            chunkBufferAtoB.push(copy);
            if (chunkBufferAtoB.length === totalChunks) {
              setTimeout(flushShuffled, 0);
            }
            return;
          }
        }
        setTimeout(() => {
          if (chB.onmessage) chB.onmessage({ data: copy });
        }, 0);
        return;
      }
      setTimeout(() => {
        if (chB.onmessage) chB.onmessage({ data });
      }, 0);
    },
    close() {
      chA.readyState = 'closed';
      if (chA.onclose) chA.onclose();
    },
  };

  const chB: any = {
    readyState: 'open',
    binaryType: 'arraybuffer',
    bufferedAmount: 0,
    bufferedAmountLowThreshold: 0,
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
    onbufferedamountlow: null,
    send(data: any) {
      sentCountB++;
      const payload = data instanceof ArrayBuffer ? data.slice(0) : data;
      setTimeout(() => {
        if (chA.onmessage) chA.onmessage({ data: payload });
      }, 0);
    },
    close() {
      chB.readyState = 'closed';
      if (chB.onclose) chB.onclose();
    },
  };

  return {
    chA,
    chB,
    getCounts: () => ({ sentCountA, sentCountB }),
  };
}

async function run() {
  console.log('🧪 Running Unified Asset Vault & P2P Chunk Sync Regression Suite...\n');

  // 1. Unified EdgeLearningEngineDB v9 Schema Alignment
  console.log('1. Checking EdgeLearningEngineDB v9 Alignment across Host & Player...');
  const dbFiles = [
    'src/services/dbStore.ts',
    'static/player/ast-local-store.js',
    'static/player/ast-loader.js',
    'static/player/player-ui-controls.js',
  ];
  for (const rel of dbFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!/EdgeLearningEngineDB['"],\s*[678]\b/.test(src), `${rel} has zero stale EdgeLearningEngineDB v6/7/8 open() calls`);
    assert(src.includes('assets_vault'), `${rel} provisions assets_vault store`);
  }

  // Load runtime modules via CommonJS require()
  const ASTLocalStore = require(path.join(ROOT, 'static/player/ast-local-store.js'));
  const ASTShapePrimitives = require(path.join(ROOT, 'static/player/ast-primitives.js'));
  const { ASTAudioSynth } = require(path.join(ROOT, 'static/player/ast-audio-synth.js'));
  const ASTWebRTCBus = require(path.join(ROOT, 'static/player/ast-webrtc-bus.js'));
  (globalThis as any).ASTLocalStore = ASTLocalStore;
  (globalThis as any).ASTShapePrimitives = ASTShapePrimitives;

  assert(ASTLocalStore.DB_VERSION === 9, 'ASTLocalStore exports DB_VERSION === 9');

  // 2. Pure-JS SHA-256 parity against Node crypto
  console.log('\n2. Verifying Pure-JS SHA-256 Parity...');
  const vectors = ['', 'hello world', 'Lumina Sovereign Media Ingestor · ♟️', 'x'.repeat(2048)];
  for (const v of vectors) {
    const expected = crypto.createHash('sha256').update(v, 'utf8').digest('hex');
    const actual = ASTLocalStore.sha256Hex(v);
    assert(actual === expected, `SHA-256 bit-exact match for len=${v.length}`);
  }

  // 3. Asset Vault CRUD + SVG Sanitization + Runtime Hydration
  console.log('\n3. Verifying Unified Asset Vault & Runtime vault: Resolution...');
  ASTLocalStore.clearMemoryCaches();

  const dirtyShapeSvg =
    '<g><script>alert(1)</script><path d="M 0 0 L 20 0 L 10 24 Z" fill="url(#v-ebony)" onload="evil()"/><a href="javascript:alert(2)"></a></g>';
  const shapeDefs =
    '<radialGradient id="v-ebony" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#0f172a"/></radialGradient>';

  const savedShape = await ASTLocalStore.putVaultAsset({
    id: 'vault:Ebony Bishop!',
    kind: 'shape',
    label: 'Harvested Ebony Bishop',
    payload: dirtyShapeSvg,
    defsMarkup: shapeDefs,
    sourceId: 'flash-chess-5',
    deps: ['vault:capture-sfx'],
  });
  assert(savedShape.id === 'ebony-bishop', `Asset id normalized cleanly (${savedShape.id})`);
  assert(!savedShape.payload.includes('<script') && !savedShape.payload.includes('onload') && !savedShape.payload.includes('javascript:'), 'SVG shape payload sanitized of scripts/handlers/javascript URLs');
  assert(savedShape.sha256.length === 64, 'Saved shape has 64-hex SHA-256 digest');

  const savedSound = await ASTLocalStore.putVaultAsset({
    id: 'capture-sfx',
    kind: 'sound',
    label: 'Capture Thud',
    payload: 'patch:wave=triangle;f0=360;f1=140;dur=0.14;vol=0.28',
    sourceId: 'flash-chess-5',
  });
  assert(savedSound.kind === 'sound', 'Sound patch persisted in Asset Vault');

  const savedSkill = await ASTLocalStore.putVaultAsset({
    id: 'vault-ping',
    kind: 'skill',
    label: 'Reusable Ping Skill',
    payload: '(:skill :id "vault-ping" (:vars (:var :name "pings" :val 0)) (:gestures (:clickable :target "#ping-btn" :step-var "pings" :delta 1 :tone "vault:capture-sfx")))',
  });
  assert(savedSkill.kind === 'skill', 'Skill S-expression persisted in Asset Vault');

  // Verify Audio Synth vault: resolution
  assert(ASTAudioSynth.isSynthSpec('vault:capture-sfx') === true, 'ASTAudioSynth.isSynthSpec resolves vault:capture-sfx');
  assert(ASTAudioSynth.resolveSpec('vault:capture-sfx').startsWith('patch:wave=triangle'), 'ASTAudioSynth.resolveSpec returns stored patch spec');
  assert(ASTAudioSynth.isSynthSpec('vault:nonexistent') === false, 'ASTAudioSynth.isSynthSpec returns false for missing vault asset');

  // Verify scene ref collection + hydration
  const mockRegisteredSkills: string[] = [];
  const mockGesturesApi = {
    registerSkillsAst(ast: string) {
      mockRegisteredSkills.push(ast);
    },
  };
  const testScene = {
    id: 'vault-demo',
    shapes: [{ kind: 'vault:ebony-bishop', id: 'piece-b1', x: 202.5, y: 223.5 }],
    skills: [{ id: 'vault:vault-ping' }],
    gestures: [{ type: 'clickable', target: '#sq-24', tone: 'vault:capture-sfx' }],
  };
  const refs = ASTLocalStore.collectVaultRefsFromScene(testScene);
  assert(refs.shapes.includes('ebony-bishop') && refs.sounds.includes('capture-sfx') && refs.skills.includes('vault-ping'), 'collectVaultRefsFromScene detects vault shapes, sounds, and skills');

  const hydRes = await ASTLocalStore.hydrateVaultAssetsForScene(testScene, {
    primitivesApi: ASTShapePrimitives,
    gesturesApi: mockGesturesApi,
  });
  assert(hydRes.missing.length === 0 && hydRes.hydrated.length === 3, `hydrateVaultAssetsForScene hydrated all 3 referenced assets (missing=${hydRes.missing.length})`);
  assert(hydRes.defsChunks.length === 1 && hydRes.defsChunks[0].id === 'ebony-bishop', 'hydrateVaultAssetsForScene returned referenced <defs> chunk for stage injection');
  assert(ASTShapePrimitives.isKnown('vault:ebony-bishop'), 'ASTShapePrimitives registered vault:ebony-bishop dynamically');
  const renderedSvg = ASTShapePrimitives.toSvgMarkup({ kind: 'vault:ebony-bishop', id: 'piece-b1', x: 202.5, y: 223.5 });
  assert(renderedSvg.includes('id="piece-b1"') && renderedSvg.includes('url(#v-ebony)') && !renderedSvg.includes('<script'), 'ASTShapePrimitives.toSvgMarkup renders sanitized vault shape with transform & gradient ref');
  assert(mockRegisteredSkills.some((s) => s.includes('vault:vault-ping')), 'Vault skill registered under vault:vault-ping alias');

  // Verify transitive bundle export & tamper-checked import
  const bundle = await ASTLocalStore.exportVaultBundleForScene({
    shapes: [{ kind: 'vault:ebony-bishop' }],
  });
  assert(bundle.assets.length === 2, `exportVaultBundleForScene followed transitive deps (shape + sound = ${bundle.assets.length})`);
  const tamperedBundle = {
    ...bundle,
    assets: [{ ...bundle.assets[0], payload: '<path d="M0 0"/>' }], // sha256 mismatch
  };
  const tamperRes = await ASTLocalStore.importVaultBundle(tamperedBundle);
  assert(tamperRes.imported === 0 && tamperRes.rejected === 1, 'importVaultBundle rejected SHA-256 tampered asset');

  // 4. P2P WebRTC Chunk Sync (Multi-Chunk, Out-of-Order, Tamper Detection, Deduplication)
  console.log('\n4. Verifying Peer-to-Peer WebRTC Binary Chunk Sync...');

  // 4a. Multi-chunk transfer (> 40 KB payload across ~40 x 1 KB binary frames)
  const storeA = createIsolatedMemoryStore(ASTLocalStore);
  const storeB = createIsolatedMemoryStore(ASTLocalStore);

  const bigPathSegments = Array.from({ length: 2400 }, (_, i) => `L ${(i % 80) * 5} ${Math.floor(i / 80) * 5}`).join(' ');
  const bigShape = await storeA.putVaultAsset({
    id: 'large-diagram',
    kind: 'shape',
    label: 'Large Multi-Chunk Vector',
    payload: `<path d="M 0 0 ${bigPathSegments} Z" fill="#38bdf8"/>`,
  });
  await storeA.putVaultAsset({
    id: 'bell-chime',
    kind: 'sound',
    payload: 'melody:wave=sine;bpm=120;notes=523.25:0.5,659.25:0.5,783.99:1',
  });
  await storeA.putVaultCartridge({
    id: 'shared-chess-lab',
    title: 'Shared Chess Lab',
    astSource: '(:scene :id "shared-chess-lab" (:shapes (:use-shape "vault:large-diagram")))',
    svgMarkup: '<svg viewBox="0 0 800 480"></svg>',
  });
  assert(bigShape.bytes > 18000, `Multi-chunk fixture exceeds 16 KiB (${bigShape.bytes} bytes)`);

  const pair1 = createMockDataChannelPair();
  const peerA = new ASTWebRTCBus(null, { role: 'host', store: storeA, chunkSize: 1024 });
  const peerB = new ASTWebRTCBus(null, { role: 'client', store: storeB, chunkSize: 1024 });
  peerA.attachChannel(pair1.chA, 'host');
  peerB.attachChannel(pair1.chB, 'client');

  const syncedEvents: any[] = [];
  const progressEvents: any[] = [];
  const ackEvents: any[] = [];
  peerB.on('assetSynced', (ev: any) => syncedEvents.push(ev));
  peerB.on('assetSyncProgress', (ev: any) => progressEvents.push(ev));
  peerA.on('assetAck', (ev: any) => ackEvents.push(ev));

  await peerA.broadcastAssetManifest();
  await new Promise((r) => setTimeout(r, 120));

  assert(syncedEvents.length === 3, `Peer B auto-synced all 3 items (2 assets + 1 cartridge), got ${syncedEvents.length}`);
  assert(progressEvents.length > 15, `Multi-chunk transfer emitted granular progress updates (${progressEvents.length})`);
  assert(ackEvents.length === 3 && ackEvents.every((a) => a.ok === true), 'Peer A received 3 successful ASSET_ACK confirmations');

  const syncedBigShape = await storeB.getVaultAsset('large-diagram');
  const syncedSound = await storeB.getVaultAsset('bell-chime');
  const syncedCart = await storeB.getVaultCartridge('shared-chess-lab');
  assert(Boolean(syncedBigShape && syncedBigShape.sha256 === bigShape.sha256), 'Synced multi-chunk shape SHA-256 matches Peer A bit-for-bit');
  assert(Boolean(syncedSound && syncedSound.payload.startsWith('melody:')), 'Synced sound patch stored cleanly in Peer B vault');
  assert(Boolean(syncedCart && syncedCart.astSource.includes('vault:large-diagram')), 'Synced cartridge stored cleanly in Peer B vault');

  // 4b. Deduplication: second manifest broadcast should send 0 new requests/chunks
  const beforeDedup = pair1.getCounts();
  await peerA.broadcastAssetManifest();
  await new Promise((r) => setTimeout(r, 50));
  const afterDedup = pair1.getCounts();
  assert(afterDedup.sentCountB === beforeDedup.sentCountB, 'Second manifest broadcast skipped all already-synced items (0 redundant requests)');

  // 4c. Out-of-order chunk reassembly (reversed chunk delivery!)
  const storeC = createIsolatedMemoryStore(ASTLocalStore);
  const pairOuo = createMockDataChannelPair({ shuffleChunks: true });
  const peerA2 = new ASTWebRTCBus(null, { role: 'host', store: storeA, chunkSize: 1024 });
  const peerC = new ASTWebRTCBus(null, { role: 'client', store: storeC, chunkSize: 1024, autoSyncAssets: false });
  peerA2.attachChannel(pairOuo.chA, 'host');
  peerC.attachChannel(pairOuo.chB, 'client');
  const manifestA2 = await peerA2.buildLocalAssetManifest();
  const bigEntry = manifestA2.find((m: any) => m.id === 'large-diagram');
  const ouoRes = await peerC.requestAssetFromPeer('asset', 'large-diagram', bigEntry.wireSha256);
  assert(ouoRes.sha256 === bigShape.sha256, 'Out-of-order (reversed) multi-chunk binary transfer reassembled bit-for-bit');

  // 4d. Tampered chunk detection (1-byte bit flip mid-stream)
  const storeD = createIsolatedMemoryStore(ASTLocalStore);
  const pairTamper = createMockDataChannelPair({ corruptChunkIndex: 2 });
  const peerA3 = new ASTWebRTCBus(null, { role: 'host', store: storeA, chunkSize: 1024 });
  const peerD = new ASTWebRTCBus(null, { role: 'client', store: storeD, chunkSize: 1024, autoSyncAssets: false });
  peerA3.attachChannel(pairTamper.chA, 'host');
  peerD.attachChannel(pairTamper.chB, 'client');
  const tamperAcks: any[] = [];
  peerA3.on('assetAck', (ev: any) => tamperAcks.push(ev));
  const manifestA3 = await peerA3.buildLocalAssetManifest();
  const bigEntry3 = manifestA3.find((m: any) => m.id === 'large-diagram');
  let rejectedErr = '';
  try {
    await peerD.requestAssetFromPeer('asset', 'large-diagram', bigEntry3.wireSha256);
  } catch (err: any) {
    rejectedErr = err && err.message ? err.message : String(err);
  }
  await new Promise((r) => setTimeout(r, 30));
  assert(rejectedErr === 'sha256-mismatch', `Tampered in-flight chunk rejected with sha256-mismatch (got: ${rejectedErr})`);
  assert((await storeD.getVaultAsset('large-diagram')) === null, 'Corrupted asset was NOT written to Peer D vault');
  assert(tamperAcks.some((a) => a.ok === false && a.error === 'sha256-mismatch'), 'Peer A received negative ASSET_ACK for sha256-mismatch');

  // 4e. WebRTC P2P Protocol Version negotiation
  assert(ASTWebRTCBus.PROTOCOL_VERSION === 1, 'ASTWebRTCBus.PROTOCOL_VERSION is 1');
  const seenManifests: any[] = [];
  const protoErrors: any[] = [];
  peerB.on('assetManifest', (ev: any) => seenManifests.push(ev));
  peerB.on('assetSyncError', (ev: any) => protoErrors.push(ev));
  await peerA.broadcastAssetManifest();
  await new Promise((r) => setTimeout(r, 20));
  assert(seenManifests.some((m) => m.protocolVersion === 1), 'ASSET_MANIFEST stamps and exposes protocolVersion: 1');
  await peerB._handleAssetManifest({ protocolVersion: 99, peerId: 'future-peer', items: [{ scope: 'asset', id: 'future-x', sha256: 'abc' }] });
  assert(protoErrors.some((e) => e.error === 'unsupported-protocol-version' && e.protocolVersion === 99), 'Future protocolVersion > 1 emits unsupported-protocol-version error without crashing');

  // 5. Footprint Budgets
  console.log('\n5. Checking Gzipped Size Budgets...');
  const primGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'static/player/ast-primitives.js'))).byteLength;
  const storeGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'static/player/ast-local-store.js'))).byteLength;
  const rtcGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'static/player/ast-webrtc-bus.js'))).byteLength;
  assert(primGz < 8192, `ast-primitives.js stayed strictly < 8 KiB gz (${(primGz / 1024).toFixed(2)} KiB)`);
  assert(storeGz < 10240, `ast-local-store.js stayed strictly < 10 KiB gz (${(storeGz / 1024).toFixed(2)} KiB)`);
  assert(rtcGz < 11264, `ast-webrtc-bus.js stayed strictly < 11 KiB gz (${(rtcGz / 1024).toFixed(2)} KiB)`);

  console.log(`\n==================================================`);
  console.log(`Results: ${passed} passed, ${failed} failed.`);
  console.log(`==================================================`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
