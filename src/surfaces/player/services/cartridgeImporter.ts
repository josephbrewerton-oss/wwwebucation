// src/services/cartridgeImporter.ts
/**
 * Unified Multi-Format Cartridge Importer ("One Plughole") & Custom Authoring Helpers
 *
 * Single canonical ingestion pipeline for every supported teaching object:
 *  - Compiled Binary Bytecode (.astb, or .astb + .svg companion duo)
 *  - Declarative S-Expression (.ast, hybrid SVG+.ast, or .ast + .svg companion duo)
 *  - Living Vector Capsules (.ast.svg, .svg)
 *  - Adobe Flash Legacy Binaries (.swf — FWS / CWS / ZWS, AVM1 & AVM2)
 *  - Decentralized Cartridge Packages (.json)
 *
 * Invariants:
 *  - Heavy transpilers (swfAstParser, astBytecode) are lazy-imported on demand
 *    so importing cartridgeStore / cartridgeImporter adds 0 KB to the initial SPA boot shell.
 *  - Strict file-size cap, magic-byte sniffing, and SVG XML escaping on untrusted titles/names.
 */

import {
  extractDataPayloadFromAst,
  serializeDataCartridgeToAst,
} from '../../../utils/astQuestionExtractor';
import type { CartridgeDefinition } from '../data/builtinCartridgeCatalog';
import { assertExternalCartridgeAllowed } from './cartridgeSafeguard';
import { isSignedOnlyPolicyActive } from '../../../services/siteConfigStore';
import {
  type SaveCartridgeCallback,
  type CreateCustomCartridgeInput,
  escapeSvgText,
  sanitizeId,
  createCustomCartridgeWithSaver,
} from './customCartridgeFactory';

export type { SaveCartridgeCallback, CreateCustomCartridgeInput };
export { createCustomCartridgeWithSaver };

function wrapSafeguardedSaver(saveCartridge: SaveCartridgeCallback): SaveCartridgeCallback {
  return (cartridge: CartridgeDefinition) => {
    assertExternalCartridgeAllowed(cartridge);
    saveCartridge(cartridge);
  };
}

export const UNIFIED_CARTRIDGE_ACCEPT = '.astbs,.astb,.ast,.ast.svg,.svg,.swf,.p8,.p8.png,.png,.epub,.imscc,.zip,.ssd,.dsd,.bas,.bbc,.rom,.json,.mp4,.m4v,.mov,.webm,.mp3,.wav,.ogg,.m4a';

/** Maximum single-file import size (25 MB) to protect low-RAM classroom Chromebooks/tablets */
export const MAX_IMPORT_FILE_BYTES = 25 * 1024 * 1024;
/** Maximum local video file size (250 MB — zero-copy Blob URL streaming, not loaded into JS heap) */
export const MAX_VIDEO_FILE_BYTES = 250 * 1024 * 1024;

export type DetectedCartridgeFormat =
  | 'astbs-pack'
  | 'astb-duo'
  | 'astb'
  | 'ast-duo'
  | 'ast'
  | 'svg'
  | 'swf'
  | 'json'
  | 'film-video'
  | 'swf-film-duo'
  | 'audio-lifted'
  | 'pico8'
  | 'epub'
  | 'imscc'
  | 'bbc-basic';

export interface UnifiedCartridgeImportResult {
  cartridge: CartridgeDefinition;
  detectedFormat: DetectedCartridgeFormat;
  formatLabel: string;
  summary: string;
  importedCount?: number;
  packTitle?: string;
}

// CreateCustomCartridgeInput, escapeSvgText, sanitizeId imported from ./customCartridgeFactory

function humanizeFileStem(stem: string): string {
  return (
    String(stem || '')
      .replace(/[-_]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Imported Activity'
  );
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    parts.push(String.fromCharCode(...slice));
  }
  if (typeof btoa === 'function') {
    return btoa(parts.join(''));
  }
  // Node.js fallback for headless CLI test harnesses
  return Buffer.from(bytes).toString('base64');
}

function isSwfMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    (bytes[0] === 0x46 || bytes[0] === 0x43 || bytes[0] === 0x5a) && // 'F', 'C', or 'Z'
    bytes[1] === 0x57 && // 'W'
    bytes[2] === 0x53 // 'S'
  );
}

function isPngMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function isAstbMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 16 &&
    bytes[0] === 0x41 && // 'A'
    bytes[1] === 0x53 && // 'S'
    bytes[2] === 0x54 && // 'T'
    bytes[3] === 0x42 // 'B'
  );
}

function isAstbsPackMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x41 && // 'A'
    bytes[1] === 0x53 && // 'S'
    bytes[2] === 0x54 && // 'T'
    bytes[3] === 0x50 // 'P'
  );
}

function assertSafeFileSize(file: File): void {
  if (!file || typeof file.size !== 'number') {
    throw new Error('No valid file provided for import.');
  }
  if (file.size <= 0) {
    throw new Error(`File "${file.name}" is empty (0 bytes).`);
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File "${file.name}" (${mb} MB) exceeds the 25 MB offline safety limit.`);
  }
}

function buildDataDeckSvg(title: string, stage: string, subject: string, count: number, gradId: string): string {
  const safeTitle = escapeSvgText(title);
  const safeBanner = escapeSvgText(`${stage.toUpperCase()} • ${subject.toUpperCase()}`);
  return `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="${gradId}" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></radialGradient></defs><rect width="800" height="480" fill="url(#${gradId})" rx="16"/><rect x="40" y="40" width="720" height="400" rx="12" fill="#0f172a" fill-opacity="0.85" stroke="#0284c7" stroke-width="2" stroke-dasharray="6,4"/><circle cx="400" cy="140" r="50" fill="#0284c7" fill-opacity="0.2" stroke="#38bdf8" stroke-width="3"/><text x="400" y="156" font-size="42" text-anchor="middle">📊</text><text x="400" y="235" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">${safeTitle}</text><text x="400" y="270" fill="#38bdf8" font-size="13" font-weight="800" text-anchor="middle" letter-spacing="2">${safeBanner}</text><rect x="260" y="300" width="280" height="38" rx="19" fill="#0284c7"/><text x="400" y="324" fill="#ffffff" font-size="13" font-weight="900" text-anchor="middle" letter-spacing="1">📊 ${count} DIAGNOSTIC QUESTIONS</text><text x="400" y="375" fill="#94a3b8" font-size="12" font-weight="600" text-anchor="middle">⚡ Zero-Latency Modular Data Deck • Mounts Instantly in Practice Lab</text></svg>`;
}

function buildFallbackAstbSvg(title: string, stage: string, bytesLen: number): string {
  const safeTitle = escapeSvgText(title);
  const safeStage = escapeSvgText(stage || 'COMPILED .ASTB');
  const kb = (bytesLen / 1024).toFixed(1);
  return `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="astb-stage-bg" cx="50%" cy="40%" r="68%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#050811"/></radialGradient></defs><rect width="800" height="480" fill="url(#astb-stage-bg)"/><g id="scene-root"><rect x="48" y="48" width="704" height="384" rx="14" fill="#0b1220" stroke="#0284c7" stroke-width="2" stroke-opacity="0.55"/><text x="400" y="210" fill="#f8fafc" font-size="24" font-weight="800" text-anchor="middle">${safeTitle}</text><text x="400" y="248" fill="#38bdf8" font-size="13" font-weight="700" text-anchor="middle" letter-spacing="1.5">${safeStage} • BINARY .ASTB (${kb} KB)</text><text x="400" y="286" fill="#94a3b8" font-size="12" text-anchor="middle">Drop a matching .svg alongside this .astb to attach custom stage vector artwork.</text></g></svg>`;
}

async function importAstbBinary(
  bytes: Uint8Array,
  fileName: string,
  saveCartridge: SaveCartridgeCallback,
  companionSvg?: { name: string; content: string }
): Promise<UnifiedCartridgeImportResult> {
  const { isAstBytecode, decompileBytecodeToScene } = await import('../../../utils/astBytecode');
  if (!isAstBytecode(bytes)) {
    throw new Error(`Invalid .astb bytecode file "${fileName}": missing ASTB magic header.`);
  }

  const scene = decompileBytecodeToScene(bytes);
  const stem = fileName.replace(/\.astb$/i, '');
  const cleanId = sanitizeId(scene.id && scene.id !== 'unnamed' ? scene.id : stem, 'astb');
  const cleanTitle =
    scene.title && scene.title !== 'AST Scene' ? scene.title : humanizeFileStem(stem);
  const resolvedStage = scene.stage || 'COMPILED .ASTB';
  const resolvedType = scene.type || 'Sim';
  const svgMarkup =
    companionSvg?.content ||
    scene.svgMarkup ||
    buildFallbackAstbSvg(cleanTitle, resolvedStage, bytes.byteLength);

  const kb = (bytes.byteLength / 1024).toFixed(1);
  const isDuo = Boolean(companionSvg);
  const hasEmbeddedVector = Boolean(scene.svgMarkup || scene.vectorDict);
  const bindingCount = Array.isArray(scene.bindings) ? scene.bindings.length : 0;
  const gestureCount = Array.isArray(scene.gestures) ? scene.gestures.length : 0;

  const cart: CartridgeDefinition = {
    id: cleanId,
    title: cleanTitle,
    stage: resolvedStage,
    category: 'Compiled Bytecode',
    type: resolvedType,
    duration: scene.duration,
    desc: isDuo
      ? `Compiled .astb bytecode (${kb} KB) paired with ${companionSvg!.name} (${bindingCount} bindings, ${gestureCount} gestures).`
      : hasEmbeddedVector
        ? `Standalone .astb binary capsule (${kb} KB, embedded SVG stage, ${bindingCount} bindings, ${gestureCount} gestures).`
        : `Compiled .astb binary bytecode (${kb} KB, ${bindingCount} bindings, ${gestureCount} gestures).`,
    icon: resolvedType === 'Film' ? '🎬' : resolvedType === 'Slide' ? '📑' : '⚡',
    source: 'imported',
    svgMarkup,
    astbBase64: uint8ToBase64(bytes),
    author: 'Compiled AST Bytecode',
    version: 'ASTB v1',
    invariants: [
      'Zero-Copy ASTB Binary',
      ...(hasEmbeddedVector || isDuo ? ['Pure W3C SVG Stage'] : []),
      ...(scene.has3D ? ['3D Vector Projection'] : []),
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  saveCartridge(cart);
  return {
    cartridge: cart,
    detectedFormat: isDuo ? 'astb-duo' : 'astb',
    formatLabel: isDuo ? 'Compiled .astb + .svg Duo' : 'Compiled .astb Bytecode',
    summary: `⚡ Loaded "${cart.title}" from ${kb} KB binary .astb${isDuo ? ` + ${companionSvg!.name}` : ''} (${bindingCount} bindings) into Local Vault.`,
  };
}

/**
 * Core single-file auto-detecting importer with detailed format telemetry.
 * Automatically inspects magic bytes (ASTB, FWS/CWS/ZWS) and text signatures
 * (Cartridge JSON, .ast.svg, .ast) so teachers never need to
 * pick the right importer door.
 */
function isVideoMediaFile(file: File): boolean {
  const n = file.name.toLowerCase();
  return (
    n.endsWith('.mp4') ||
    n.endsWith('.m4v') ||
    n.endsWith('.mov') ||
    n.endsWith('.webm') ||
    (typeof file.type === 'string' && file.type.startsWith('video/'))
  );
}

function isAudioMediaFile(file: File): boolean {
  const n = file.name.toLowerCase();
  return (
    n.endsWith('.mp3') ||
    n.endsWith('.wav') ||
    n.endsWith('.ogg') ||
    n.endsWith('.m4a') ||
    (typeof file.type === 'string' && file.type.startsWith('audio/'))
  );
}

export async function importSingleCartridgeFileDetailed(
  file: File,
  rawSaveCartridge: SaveCartridgeCallback
): Promise<UnifiedCartridgeImportResult> {
  if (isSignedOnlyPolicyActive()) {
    throw new Error(
      'External or unsigned cartridge imports are disabled in Signed-Only Institutional Mode.'
    );
  }
  const saveCartridge = wrapSafeguardedSaver(rawSaveCartridge);
  const fileName = file.name.toLowerCase();

  // 0. Direct MP4 / M4V / MOV / WebM Interactive Film Drop (zero-copy Blob URL streaming + ISOBMFF atom parser -> :type "Film")
  if (isVideoMediaFile(file)) {
    if (file.size > MAX_VIDEO_FILE_BYTES) {
      throw new Error(
        `Video "${file.name}" is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Max local stream size is 250 MB.`
      );
    }
    const { buildInteractiveFilmScaffold, clamp01, formatTimecode, probeVideoFileMetadata } = await import(
      '../../../utils/filmCartridgeBuilder'
    );
    const probed = await probeVideoFileMetadata(file);
    const mp4 = probed.mp4 || null;
    const stem = file.name.replace(/\.(mp4|m4v|mov|webm)$/i, '');
    const cleanId = sanitizeId(stem, 'film');
    const cleanTitle = mp4?.tags.title?.trim() || humanizeFileStem(stem);
    const author = mp4?.tags.artist?.trim() || 'Local Video Studio';
    const dur = probed.durationSec > 0 ? probed.durationSec : 30.0;

    const extractedChapters =
      mp4 && mp4.chapters.length > 0
        ? mp4.chapters.map((ch, idx) => {
            const t = clamp01(ch.startSec / dur);
            const tc = formatTimecode(ch.startSec);
            return {
              t,
              title: ch.title || `Chapter ${idx + 1} (${tc})`,
              rule: `Chapter ${idx + 1} · ${tc}`,
            };
          })
        : undefined;

    const extractedSubtitles =
      mp4 && mp4.subtitles.length > 0
        ? mp4.subtitles.map((sub) => {
            const start = clamp01(sub.startSec / dur);
            const rawEnd = sub.endSec > sub.startSec ? sub.endSec : sub.startSec + 2.5;
            const end = clamp01(Math.max(start + 0.005, rawEnd / dur));
            return { start, end, en: sub.text };
          })
        : undefined;

    const scaffold = buildInteractiveFilmScaffold({
      id: cleanId,
      title: cleanTitle,
      stage: mp4?.tags.album?.trim() || 'INTERACTIVE FILM',
      videoUrl: probed.videoUrl,
      videoFit: 'contain',
      durationSec: dur,
      width: probed.width,
      height: probed.height,
      chapters: extractedChapters,
      subtitles: extractedSubtitles,
      initialSubtitle: extractedSubtitles
        ? undefined
        : `${cleanTitle} — open Film Studio to stamp SVG callouts, subtitles, and quiz checkpoints onto the timeline.`,
    });

    const extractedNotes: string[] = [];
    if (extractedChapters && extractedChapters.length > 0) {
      extractedNotes.push(`${extractedChapters.length} chapter${extractedChapters.length === 1 ? '' : 's'}`);
    }
    if (extractedSubtitles && extractedSubtitles.length > 0) {
      extractedNotes.push(`${extractedSubtitles.length} caption${extractedSubtitles.length === 1 ? '' : 's'}`);
    }
    if (mp4?.tags.title || mp4?.tags.artist) {
      extractedNotes.push('embedded tags');
    }
    const codecBits = [mp4?.videoCodec, mp4?.audioCodec].filter(Boolean).join('/');
    const codecLabel = codecBits ? `, ${codecBits}` : '';
    const extraDesc = mp4?.tags.description?.trim()
      ? `${mp4.tags.description.trim()} · `
      : '';
    const invariants = ['Normalized Video Clock (0..1)', 'Pure W3C SVG Overlays', 'Offline Blob Stream'];
    if (mp4) invariants.push('Zero-Copy ISOBMFF Atom Parser');
    if (extractedChapters && extractedChapters.length > 0) invariants.push('Embedded MP4 Chapters');
    if (extractedSubtitles && extractedSubtitles.length > 0) invariants.push('Embedded MP4 Captions');

    const cart: CartridgeDefinition = {
      id: cleanId,
      title: cleanTitle,
      stage: mp4?.tags.album?.trim() || 'INTERACTIVE FILM',
      category: 'Educational Film',
      type: 'Film',
      video: probed.videoUrl,
      videoFit: 'contain',
      desc: `${extraDesc}Interactive :type "Film" video (${dur.toFixed(1)}s, ${probed.width}×${probed.height}${codecLabel}) with synchronized pure-SVG overlays, live BSL signing, and formative checkpoints.`,
      icon: '🎬',
      source: 'user',
      svgMarkup: scaffold.svgMarkup,
      astSource: scaffold.astSource,
      author,
      version: 'Film 1.0',
      invariants,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    const parsedClause =
      extractedNotes.length > 0
        ? ` — auto-extracted ${extractedNotes.join(', ')} directly from MP4 atoms.`
        : ' — open Film Studio to stamp callouts, captions & quiz checkpoints.';
    return {
      cartridge: cart,
      detectedFormat: 'film-video',
      formatLabel: mp4 ? 'Interactive Film (ISOBMFF / MP4)' : 'Interactive Film (.mp4 / .webm)',
      summary: `🎬 Loaded "${cart.title}" (${dur.toFixed(1)}s${codecLabel}) as an interactive :type "Film" cartridge${parsedClause}`,
    };
  }

  // 0b. Direct MP3 / WAV / OGG Drop -> Browser-Native Web Audio Intent Lifter (0 KB MP3 stored!)
  if (isAudioMediaFile(file)) {
    assertSafeFileSize(file);
    const [buf, lifterMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/audioIntentLifter'),
    ]);
    const stem = file.name.replace(/\.(mp3|wav|ogg|m4a)$/i, '');
    const cleanId = sanitizeId(`audio-${stem}`, 'audio');
    const cleanTitle = humanizeFileStem(stem);
    const lift = await lifterMod.liftAudioFileToPrimitive(buf, { originalBytes: file.size });
    const built = lifterMod.buildLiftedAudioCartridge({
      id: cleanId,
      title: cleanTitle,
      originalFileName: file.name,
      originalBytes: file.size,
      lift,
    });
    const origKb = (file.size / 1024).toFixed(1);
    const cart: CartridgeDefinition = {
      id: cleanId,
      title: cleanTitle,
      stage: 'NATIVE WEB AUDIO',
      category: 'Audio Lab',
      type: 'App',
      desc:
        lift.liftedBytes > 0
          ? `Stripped ${origKb} KB (${file.name}) into ${lift.liftedBytes} B browser-native Web Audio ${lift.kind === 'melody' ? 'melody' : 'synth patch'} (${lift.savingsPct.toFixed(1)}% smaller, 0 KB MP3 stored).`
          : `Analyzed ${origKb} KB (${file.name}) — complex/long audio (${lift.reason}).`,
      icon: '🎛️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: 'Audio Intent Lifter',
      version: 'WebAudio 1.0',
      invariants: ['Zero-MP3 Procedural Synth', 'Pure W3C SVG Stage', '100% Offline'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'audio-lifted',
      formatLabel:
        lift.kind === 'melody'
          ? 'Lifted Web Audio Melody (.ast)'
          : lift.kind === 'sfx'
            ? 'Lifted Web Audio SFX Patch (.ast)'
            : 'Audio Analysis Capsule (.ast)',
      summary:
        lift.liftedBytes > 0
          ? `🎛️ Stripped "${file.name}" (${origKb} KB) → ${lift.liftedBytes} B native Web Audio ${lift.kind} (${lift.savingsPct.toFixed(1)}% smaller, 0 KB MP3 saved).`
          : `🎛️ Analyzed "${file.name}" (${origKb} KB) — ${lift.reason}`,
    };
  }

  assertSafeFileSize(file);

  // Sniff first 16 bytes for binary magic signatures (.astb or .swf)
  const headerSlice = await file.slice(0, Math.min(file.size, 16)).arrayBuffer();
  const headerBytes = new Uint8Array(headerSlice);

  // 1. Compiled AST Bytecode (.astb or 'ASTB' magic bytes)
  if (fileName.endsWith('.astb') || isAstbMagic(headerBytes)) {
    const buf = await file.arrayBuffer();
    return importAstbBinary(new Uint8Array(buf), file.name, saveCartridge);
  }

  // 2. Legacy Adobe Flash (.swf or FWS / CWS / ZWS magic bytes)
  if (fileName.endsWith('.swf') || isSwfMagic(headerBytes)) {
    const buf = await file.arrayBuffer();
    const stem = file.name.replace(/\.swf$/i, '');
    const cleanId = sanitizeId(stem, 'flash');
    const cleanTitle = humanizeFileStem(stem);

    let swfRes: any;
    let verdictTag: string | undefined;

    const swfMod = await import('../../../utils/swfAstParser');
    const hasIndexedDb = typeof indexedDB !== 'undefined';
    if (hasIndexedDb && typeof swfMod.indexSwfHeaderAndTranspile === 'function') {
      const indexed = await swfMod.indexSwfHeaderAndTranspile(buf, cleanId, file.name);
      swfRes = indexed.transpileResult;
      if (indexed.headerRecord?.verdict) {
        verdictTag = `Centrifuge: ${indexed.headerRecord.verdict.toUpperCase()}`;
      }
      if (!swfRes || !swfRes.success || !swfRes.svgMarkup || !swfRes.astSource) {
        throw new Error(swfRes?.error || indexed.headerScan?.error || `Failed to transpile legacy Flash file "${file.name}".`);
      }
    } else {
      swfRes = await swfMod.transpileSwfToAst(buf, cleanId);
      if (!swfRes || !swfRes.success || !swfRes.svgMarkup || !swfRes.astSource) {
        throw new Error(swfRes?.error || `Failed to transpile legacy Flash SWF file "${file.name}".`);
      }
    }

    const meta = swfRes.metadata;
    const isAs3 = Boolean(meta?.isActionScript3);
    const xmp = meta?.xmpMetadata;
    const baseDesc = meta
      ? `Transpiled from Flash SWF v${meta.version} (${meta.signature}, ${meta.width}×${meta.height}, ${meta.shapeCount} vector shapes, ${meta.frameCount} frames) into 60 FPS native SVG + AST.`
      : 'Transpiled from legacy Adobe Flash SWF into 60 FPS deterministic vector SVG + AST.';
    const cart: CartridgeDefinition = {
      id: cleanId,
      title: xmp?.title ? xmp.title : `Flash: ${cleanTitle}`,
      stage: 'FLASH TRANSLATED',
      category: 'Imported Flash',
      type: 'Sim',
      desc: xmp?.description ? `${xmp.description} — ${baseDesc}` : baseDesc,
      icon: '⚡',
      source: 'imported',
      svgMarkup: swfRes.svgMarkup,
      astSource: swfRes.astSource,
      author: xmp?.creator || 'Flash Archive',
      version: `Flash v${meta?.version || 9}`,
      invariants: [
        'Legacy Vector Timeline',
        isAs3 ? 'ActionScript 3.0 (AVM2)' : 'ActionScript AVM1 Runtime',
        ...(verdictTag ? [verdictTag] : []),
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);

    const audioLiftNote =
      meta?.audioLift && meta.audioLift.liftedCount > 0
        ? ` · Stripped ${meta.audioLift.liftedCount}/${meta.audioLift.totalSounds} Flash audio clips into native Web Audio synths (-${(meta.audioLift.savedBytes / 1024).toFixed(1)} KB).`
        : '';

    const summary = isAs3
      ? `⚡ Imported "${cart.title}" (ActionScript 3.0 / AVM2) — running offline in pure SVG (Stage3D/WebGL, Pixel Bender shaders, streaming video, and external network APIs are not supported).${audioLiftNote}`
      : `⚡ Auto-detected Adobe Flash (.swf) → transpiled "${cart.title}" (${meta?.shapeCount ?? 0} shapes, ${meta?.frameCount ?? 1} frames) into pure SVG + AST.${audioLiftNote}`;

    return {
      cartridge: cart,
      detectedFormat: 'swf',
      formatLabel: isAs3 ? 'Adobe Flash (AVM2 / AS3)' : 'Adobe Flash (AVM1)',
      summary,
    };
  }

  // 2b. PICO-8 Steganographic Cartridge (.p8.png or any 160×205 PNG with embedded PICO-8 ROM)
  const isPico8PngDims =
    headerBytes.length >= 24 &&
    isPngMagicBytes(headerBytes) &&
    headerBytes[12] === 0x49 && headerBytes[13] === 0x48 && headerBytes[14] === 0x44 && headerBytes[15] === 0x52 &&
    (((headerBytes[16] << 24) | (headerBytes[17] << 16) | (headerBytes[18] << 8) | headerBytes[19]) >>> 0) === 160 &&
    (((headerBytes[20] << 24) | (headerBytes[21] << 16) | (headerBytes[22] << 8) | headerBytes[23]) >>> 0) === 205;

  if (fileName.endsWith('.p8.png') || isPico8PngDims) {
    const [buf, decoderMod, builderMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/pico8/pico8PngDecoder'),
      import('../../../utils/pico8/pico8AstBuilder'),
    ]);
    const p8 = await decoderMod.decodePico8Png(buf, file.name);
    const stem = file.name.replace(/\.p8\.png$/i, '').replace(/\.p8png.*$/i, '').replace(/\.png$/i, '');
    const cleanId = sanitizeId(stem, 'pico8');
    const built = builderMod.buildPico8CartridgeAst(p8, cleanId);

    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: 'PICO-8 FANTASY CONSOLE',
      category: 'Imported PICO-8',
      type: 'Sim',
      desc: `PICO-8 (.p8.png v${p8.version}) cartridge running offline in Lumina's lazy pure-SVG 128×128 VM (${built.luaChars} Lua chars, ${built.nonZeroMusicPatterns} music patterns, 0 <canvas>).`,
      icon: '🕹️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: `PICO-8 v${p8.version}`,
      invariants: [
        'Pure W3C SVG 128×128 RLE Renderer',
        'CSP-Safe Sandboxed Lua VM',
        '100% Offline Local Vault',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'pico8',
      formatLabel: 'PICO-8 Cartridge (.p8.png)',
      summary: `🕹️ Decoded PICO-8 cartridge "${cart.title}" (${p8.codeEncoding}, ${built.luaChars} Lua chars, ${built.nonZeroMusicPatterns} music patterns) into pure-SVG + AST in Local Vault.`,
    };
  }

  // 2b-ii. EPUB2 / EPUB3 E-Book (.epub -> Native Pure-SVG + Zero-JS AST Storybook with BSL, TTS & 3-slot bookmarks)
  const isZipMagic =
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 &&
    headerBytes[1] === 0x4b &&
    (headerBytes[2] === 0x03 || headerBytes[2] === 0x05);
  if (fileName.endsWith('.epub') && isZipMagic) {
    const [buf, parserMod, builderMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/epub/epubParser'),
      import('../../../utils/epub/epubAstBuilder'),
    ]);
    const epub = await parserMod.parseEpubArchive(buf, file.name);
    const stem = file.name.replace(/\.epub$/i, '');
    const cleanId = sanitizeId(stem, 'epub');
    const built = builderMod.buildEpubCartridgeAst(epub, cleanId);

    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: 'INTERACTIVE BOOK · EPUB',
      category: 'Imported Books',
      type: 'Slide',
      desc: `EPUB interactive book by ${built.author} (${built.pageCount} pages, ${built.chapterCount} chapters) compiled into native Lumina pure-SVG + zero-JS AST with BSL signing, TTS read-aloud, smartboard ink & 3-slot bookmarks.`,
      icon: '📖',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: 'EPUB-AST v1',
      invariants: [
        '100% Native Zero-JS Storybook AST',
        'BSL Signing, TTS & Smartboard Ink Ready',
        '3-Slot Offline Bookmark Persistence',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'epub',
      formatLabel: 'EPUB Interactive Book (.epub)',
      summary: `📖 Compiled EPUB "${cart.title}" by ${built.author} (${built.pageCount} pages across ${built.chapterCount} chapters) into a native zero-JS Lumina book in Local Vault.`,
    };
  }

  // 2b-ii-a. IMS Common Cartridge (.imscc or .zip containing imsmanifest.xml -> Native Pure-SVG + Zero-JS AST Course)
  if ((fileName.endsWith('.imscc') || fileName.endsWith('.zip')) && isZipMagic) {
    const [buf, imsccMod, zipProbeMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/imscc/imsccAstBuilder'),
      fileName.endsWith('.zip') ? import('../../../utils/imscc/imsccXmlZip') : Promise.resolve(null),
    ]);
    let isImsccArchive = fileName.endsWith('.imscc');
    if (!isImsccArchive && zipProbeMod) {
      try {
        const dir = zipProbeMod.parseImsccZipDirectory(buf);
        isImsccArchive =
          dir.lowerIndex.has('imsmanifest.xml') ||
          Array.from(dir.lowerIndex.keys()).some((k) => k.endsWith('/imsmanifest.xml'));
      } catch {
        isImsccArchive = false;
      }
      if (!isImsccArchive) {
        throw new Error(
          `ZIP archive "${file.name}" does not contain an IMS Common Cartridge imsmanifest.xml.`
        );
      }
    }
    const stem = file.name.replace(/\.(?:imscc|zip)$/i, '');
    const cleanId = sanitizeId(stem, 'imscc');
    const built = await imsccMod.buildImsccCartridgeFromArchive(buf, { fileName: file.name }, cleanId);
    const s = built.report.stats;

    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: 'OFFLINE IMSCC COURSE',
      category: 'Imported Courses',
      type: 'Slide',
      desc: `IMS Common Cartridge (${s.modulesLifted} modules, ${s.lessonsLifted} lessons, ${s.checkpointsLifted} QTI checkpoints, ${s.ltiLaunchesStubbed + s.externalLinksStubbed} airgap stubs; licence: ${built.report.license.detectedLicense}).`,
      icon: '🎓',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: 'IMSCC-AST v1',
      invariants: [
        '100% Offline Pure-SVG + Zero-JS Course AST',
        'Airgap-Honest LTI & External Resource Stubs',
        'Original Provenance & Licence Preserved',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'imscc',
      formatLabel: 'IMS Common Cartridge (.imscc)',
      summary: `🎓 Lifted IMSCC "${cart.title}" (${built.frameCount} SVG frames, ${s.checkpointsLifted} checkpoints, ${built.report.cleanCoveragePct}% clean coverage) into Local Vault.`,
    };
  }

  // 2b-ii-b. Optional Local BYO Acorn BBC Model B 16 KB ROM (.rom — stored locally in browser, never bundled)
  if (fileName.endsWith('.rom') && file.size >= 4096 && file.size <= 32768) {
    const [buf, builderMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/bbc/bbcAstBuilder'),
    ]);
    const romBytes = new Uint8Array(buf);
    const kind = /os|mos|1\.?2/i.test(fileName) ? 'os' : /dfs|dnfs|adfs/i.test(fileName) ? 'dfs' : 'basic';
    if (typeof localStorage !== 'undefined') {
      try {
        const cur = JSON.parse(localStorage.getItem('lumina_bbc_byo_roms') || '{}');
        cur[kind] = uint8ToBase64(romBytes);
        localStorage.setItem('lumina_bbc_byo_roms', JSON.stringify(cur));
      } catch (_) {}
    }
    const cleanId = sanitizeId(`bbc-rom-${kind}`, 'bbc');
    const built = builderMod.buildBbcCartridgeAst(
      {
        format: 'bas',
        dialect: 'bbc-6502',
        title: `BBC Model B (${kind.toUpperCase()} ROM Ready)`,
        author: 'Local BYO-ROM Slot',
        discTitle: file.name,
        entryFile: file.name,
        needs6502: true,
        basicSource: `10 MODE 7\n20 PRINT CHR$(134);"BBC MODEL B BYO-ROM INSTALLED"\n30 PRINT "Slot: ${kind.toUpperCase()} (${romBytes.length} bytes)"\n40 PRINT "Now drop any .ssd, .dsd, or .bas file!"\n50 END`,
        lineCount: 5,
        discFiles: [{ name: file.name, length: romBytes.length, isBasic: false }],
        allBasicFiles: {},
        binaryFiles: {},
      },
      cleanId
    );
    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: 'BBC MODEL B · BYO-ROM',
      category: 'Imported BBC Micro',
      type: 'Sim',
      desc: `Installed user-supplied ${romBytes.length}-byte ${kind.toUpperCase()} ROM locally in browser storage for BBC Model B 6502 execution.`,
      icon: '🖥️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: 'Local BYO-ROM',
      version: 'BBC Model B BYO-ROM',
      invariants: ['Zero Bundled Copyrighted ROMs', 'Local-Only Browser ROM Slot', 'Pure W3C SVG Stage'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'bbc-basic',
      formatLabel: `BBC Model B BYO-ROM (${kind.toUpperCase()})`,
      summary: `🖥️ Stored local BYO ${kind.toUpperCase()} ROM "${file.name}" (${romBytes.length} bytes) in browser storage for BBC Model B 6502 mode.`,
    };
  }

  // 2b-iii. BBC Micro Acorn DFS Disc Image (.ssd / .dsd) or Binary Tokenised BBC BASIC (.bbc)
  const isBbcDiscExt = fileName.endsWith('.ssd') || fileName.endsWith('.dsd');
  const isTokenisedBasicHeader =
    (fileName.endsWith('.bbc') || fileName.endsWith('.bas')) &&
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x0d &&
    headerBytes[1] !== 0xff &&
    headerBytes[3] >= 4;

  if (isBbcDiscExt || isTokenisedBasicHeader) {
    const [buf, decoderMod, builderMod] = await Promise.all([
      file.arrayBuffer(),
      import('../../../utils/bbc/bbcDiscDecoder'),
      import('../../../utils/bbc/bbcAstBuilder'),
    ]);
    const prog = isBbcDiscExt
      ? decoderMod.decodeBbcDfsDisc(buf, file.name)
      : decoderMod.parseBbcBasicFile(new Uint8Array(buf), file.name);
    const stem = file.name.replace(/\.(?:ssd|dsd|bbc|bas)$/i, '');
    const cleanId = sanitizeId(stem, 'bbc');
    const built = builderMod.buildBbcCartridgeAst(prog, cleanId);

    const is6502Disc = prog.dialect === 'bbc-6502';
    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: is6502Disc ? 'BBC MODEL B · 6502' : 'BBC MICRO · BASIC II',
      category: 'Imported BBC Micro',
      type: 'Sim',
      desc: is6502Disc
        ? `BBC Model B (${prog.format.toUpperCase()}) 6502 machine-code disc "${prog.entryFile}" (${prog.discFiles.length} file(s)) running offline in Lumina's clean-room zero-ROM Pure-SVG 6502 + MOS HLE runtime.`
        : `BBC Micro (${prog.format.toUpperCase()}) program "${prog.entryFile}" (${built.lineCount} BASIC lines, ${prog.discFiles.length || 1} file(s)) running offline in Lumina's clean-room zero-ROM Pure-SVG VDU + SN76489 runtime.`,
      icon: '🖥️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: is6502Disc ? 'BBC Model B 6502' : 'BBC BASIC II',
      invariants: [
        is6502Disc ? 'Clean-Room 6502 + MOS HLE Co-Processor' : 'Clean-Room Zero-ROM BBC BASIC II VM',
        'Pure W3C SVG Vector + Mode 7 Teletext VDU',
        '100% Offline Local Vault',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'bbc-basic',
      formatLabel: isBbcDiscExt
        ? `BBC Micro DFS Disc (.${fileName.endsWith('.dsd') ? 'dsd' : 'ssd'})`
        : 'BBC BASIC II Program (.bbc)',
      summary: `🖥️ Decoded BBC Micro ${isBbcDiscExt ? 'DFS disc' : 'program'} "${cart.title}" (${prog.entryFile}, ${is6502Disc ? '6502 binary' : `${built.lineCount} lines`}) into Lumina's zero-ROM Pure-SVG runtime.`,
    };
  }

  // Text-based formats
  const text = await file.text();

  // 2b-iv. Plain-text BASIC Source (.bas / .bbc — auto-detects BBC BASIC II vs Classic BASIC)
  if (fileName.endsWith('.bas') || fileName.endsWith('.bbc')) {
    const [decoderMod, builderMod] = await Promise.all([
      import('../../../utils/bbc/bbcDiscDecoder'),
      import('../../../utils/bbc/bbcAstBuilder'),
    ]);
    const prog = decoderMod.parseBbcBasicFile(text, file.name);
    const stem = file.name.replace(/\.(?:bas|bbc)$/i, '');
    const cleanId = sanitizeId(stem, 'bbc');
    const built = builderMod.buildBbcCartridgeAst(prog, cleanId);
    const isClassic = prog.dialect === 'classic-basic';

    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: isClassic ? 'CLASSIC BASIC · SVG' : 'BBC MICRO · BASIC II',
      category: 'Imported BBC Micro',
      type: 'Sim',
      desc: `${isClassic ? 'Classic BASIC (.bas)' : 'BBC BASIC II'} program (${built.lineCount} lines) running offline in Lumina's clean-room zero-ROM Pure-SVG VDU + SN76489 runtime (0 <canvas>, 0 external assets).`,
      icon: '🖥️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: isClassic ? 'Classic BASIC' : 'BBC BASIC II',
      invariants: [
        isClassic ? 'Auto-Detected Classic / School BASIC Dialect' : 'Clean-Room Zero-ROM BBC BASIC II VM',
        'Pure W3C SVG Vector + Mode 7 Teletext VDU',
        '100% Offline Local Vault',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'bbc-basic',
      formatLabel: isClassic ? 'Classic BASIC Source (.bas)' : 'BBC BASIC II Source (.bas)',
      summary: `🖥️ Imported ${isClassic ? 'Classic BASIC' : 'BBC BASIC II'} source "${cart.title}" (${built.lineCount} lines) into Lumina's zero-ROM Pure-SVG runtime.`,
    };
  }

  // 2c. Plain-text PICO-8 Cartridge (.p8)
  if (fileName.endsWith('.p8') || text.slice(0, 128).toLowerCase().includes('pico-8 cartridge')) {
    const [decoderMod, builderMod] = await Promise.all([
      import('../../../utils/pico8/pico8PngDecoder'),
      import('../../../utils/pico8/pico8AstBuilder'),
    ]);
    const p8 = decoderMod.parsePico8Text(text, file.name);
    const stem = file.name.replace(/\.p8$/i, '');
    const cleanId = sanitizeId(stem, 'pico8');
    const built = builderMod.buildPico8CartridgeAst(p8, cleanId);

    const cart: CartridgeDefinition = {
      id: built.id,
      title: built.title,
      stage: 'PICO-8 FANTASY CONSOLE',
      category: 'Imported PICO-8',
      type: 'Sim',
      desc: `PICO-8 (.p8 source v${p8.version}) cartridge running offline in Lumina's lazy pure-SVG 128×128 VM (${built.luaChars} Lua chars, 0 <canvas>, 0 external assets).`,
      icon: '🕹️',
      source: 'imported',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: built.author,
      version: `PICO-8 v${p8.version}`,
      invariants: [
        'Pure W3C SVG 128×128 RLE Renderer',
        'CSP-Safe Sandboxed Lua VM',
        '100% Offline Local Vault',
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'pico8',
      formatLabel: 'PICO-8 Source Cartridge (.p8)',
      summary: `🕹️ Imported PICO-8 source "${cart.title}" (${built.luaChars} Lua chars) into pure-SVG + AST in Local Vault.`,
    };
  }

  // 3. Cartridge JSON export package
  if (fileName.endsWith('.json')) {
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON file "${file.name}": could not parse JSON syntax.`);
    }
    if (
      data &&
      data.id &&
      (data.svgMarkup || data.astSource || data.astbBase64 || data.dataPayload || Array.isArray(data.questions))
    ) {
      const isData = data.type === 'Data' || Boolean(data.dataPayload) || Array.isArray(data.questions);
      const dataPayload =
        data.dataPayload || (Array.isArray(data.questions) ? extractDataPayloadFromAst(text) : undefined);
      const resolvedType: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data' = isData ? 'Data' : data.type || 'Sim';
      const count = dataPayload?.questions?.length || 0;
      const defaultSvg = isData
        ? buildDataDeckSvg(
            data.title || data.id,
            data.stage || 'CURRICULUM',
            data.subject || 'DATA DECK',
            count,
            'data-imported-json'
          )
        : '';

      const cart: CartridgeDefinition = {
        id: sanitizeId(data.id, 'json-cart'),
        title: data.title || data.id,
        stage: data.stage || (isData ? 'CURRICULUM DECK' : 'CUSTOM CARTRIDGE'),
        subject: data.subject || dataPayload?.subject,
        category: data.category || (isData ? dataPayload?.subject || 'Curriculum Data' : 'General'),
        type: resolvedType,
        dataPayload: dataPayload || undefined,
        desc:
          data.desc ||
          (isData ? `Decentralized question bank with ${count} questions.` : 'Imported decentralized cartridge package.'),
        icon: data.icon || (isData ? '📊' : '📦'),
        source: data.source || 'user',
        svgMarkup: data.svgMarkup || defaultSvg,
        astSource:
          data.astSource ||
          (isData && dataPayload ? serializeDataCartridgeToAst(dataPayload, data.id, data.title || data.id) : ''),
        ...(typeof data.astbBase64 === 'string' && data.astbBase64 ? { astbBase64: data.astbBase64 } : {}),
        author: data.author || 'Educator',
        version: data.version || '1.0.0',
        invariants: data.invariants || (isData ? ['Modular Decentralized Data Cartridge', 'Zero LLM Heap Overhead'] : []),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      saveCartridge(cart);
      return {
        cartridge: cart,
        detectedFormat: 'json',
        formatLabel: isData ? 'Curriculum Data Deck (.json)' : 'Cartridge Package (.json)',
        summary: `📦 Imported "${cart.title}" from Cartridge JSON into Local Vault.`,
      };
    }
    throw new Error(
      `JSON file "${file.name}" is missing required cartridge fields (id plus svgMarkup, astSource, astbBase64, or questions).`
    );
  }

  // 5. Living AST.SVG Capsule or SVG file
  if (fileName.endsWith('.svg') || fileName.endsWith('.ast.svg')) {
    const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
    const scriptAstMatch =
      text.match(/<script[^>]*type=["'](?:text\/ast|application\/ast-sexpr)["'][^>]*>([\s\S]*?)<\/script>/i) ||
      text.match(/<metadata[^>]*type=["']application\/ast-sexpr["'][^>]*>([\s\S]*?)<\/metadata>/i) ||
      text.match(/<ast-scene[^>]*>([\s\S]*?)<\/ast-scene>/i);
    const metaAttrMatch = text.match(/<metadata[^>]*data-ast=["']([\s\S]*?)["']/i);
    const rawSexprMatch = text.match(/\(:scene[\s\S]*\)/) || text.match(/\(:cartridge[\s\S]*\)/);

    const stem = file.name.replace(/\.(ast\.)?svg$/i, '');
    const cleanId = sanitizeId(stem, 'svg');
    const cleanTitle = titleMatch ? titleMatch[1].trim() : humanizeFileStem(stem);

    let decodedAst = '';
    if (scriptAstMatch && scriptAstMatch[1]) {
      decodedAst = scriptAstMatch[1].trim();
    } else if (metaAttrMatch && metaAttrMatch[1]) {
      try {
        decodedAst = decodeURIComponent(metaAttrMatch[1]);
      } catch {
        decodedAst = metaAttrMatch[1];
      }
    } else if (rawSexprMatch && rawSexprMatch[0]) {
      decodedAst = rawSexprMatch[0];
    }

    const isData =
      decodedAst.includes(':type :data') || decodedAst.includes(':type "Data"') || decodedAst.includes(':questions');
    const dataPayload = isData ? extractDataPayloadFromAst(decodedAst) : undefined;

    const cart: CartridgeDefinition = {
      id: cleanId,
      title: cleanTitle,
      stage: decodedAst ? 'VECTOR CAPSULE' : 'LOCAL VAULT',
      type: isData ? 'Data' : 'Sim',
      dataPayload: dataPayload || undefined,
      category: isData ? dataPayload?.subject || 'Curriculum Data' : 'Custom Files',
      desc: isData
        ? `Imported living data capsule (${dataPayload?.questions.length || 0} questions).`
        : decodedAst
          ? `Imported living .ast.svg capsule (${file.name}).`
          : `Locally ingested vector stage (${file.name}).`,
      icon: isData ? '📊' : '🎨',
      source: 'imported',
      svgMarkup: text,
      astSource:
        decodedAst ||
        `(:scene :id "${cleanId}" :title "${cleanTitle.replace(/"/g, "'")}" :stage "CUSTOM" :duration 10.0 (:bindings ()))`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'svg',
      formatLabel: decodedAst ? 'Living .ast.svg Capsule' : 'Vector SVG Stage',
      summary: `🎨 Imported "${cart.title}" (${decodedAst ? 'living .ast.svg capsule' : 'SVG vector stage'}) into Local Vault.`,
    };
  }

  // 6. Raw or Hybrid AST S-Expression file (.ast)
  const trimmed = text.trim();
  if (
    fileName.endsWith('.ast') ||
    trimmed.startsWith('(:scene') ||
    trimmed.startsWith('(:cartridge') ||
    trimmed.startsWith('(')
  ) {
    const stem = file.name.replace(/\.ast$/i, '');
    const cleanId = sanitizeId(stem, 'ast');
    const titleMatch = text.match(/:title\s+"([^"]+)"/i);
    const stageMatch = text.match(/:stage\s+"([^"]+)"/i);
    const subjectMatch = text.match(/:subject\s+"([^"]+)"/i);
    const typeMatch = text.match(/:type\s+("Sim"|"Slide"|"App"|"Film"|"Data"|:data|:sim|:slide|:app|:film)/i);
    const videoMatch = text.match(/:video\s+"([^"]+)"/i) || text.match(/:film\s+"([^"]+)"/i);
    const videoFitMatch = text.match(/:video-?fit\s+"([^"]+)"/i);

    const rawTypeToken = typeMatch?.[1]?.replace(/["':]/g, '').toLowerCase() || '';
    const isData = rawTypeToken === 'data' || text.includes(':questions') || text.includes(':type :data');
    let resolvedType: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data' = isData
      ? 'Data'
      : videoMatch
        ? 'Film'
        : 'Sim';
    if (!isData) {
      if (rawTypeToken === 'slide') resolvedType = 'Slide';
      else if (rawTypeToken === 'app') resolvedType = 'App';
      else if (rawTypeToken === 'film') resolvedType = 'Film';
      else if (rawTypeToken === 'sim') resolvedType = 'Sim';
    }

    const dataPayload = isData ? extractDataPayloadFromAst(text) : undefined;
    const qCount = dataPayload?.questions?.length || 0;
    const resolvedTitle = titleMatch ? titleMatch[1] : humanizeFileStem(stem);
    const resolvedStage = stageMatch ? stageMatch[1] : dataPayload?.stage || 'CURRICULUM';
    const resolvedSubject = subjectMatch ? subjectMatch[1] : dataPayload?.subject;
    const isHybridSvg = text.includes('<svg');

    const cart: CartridgeDefinition = {
      id: cleanId,
      title: resolvedTitle,
      stage: resolvedStage,
      subject: resolvedSubject,
      type: resolvedType,
      dataPayload: dataPayload || undefined,
      video: videoMatch ? videoMatch[1] : undefined,
      videoFit: (videoFitMatch ? videoFitMatch[1] : 'contain') as any,
      category:
        resolvedType === 'Film'
          ? 'Educational Film'
          : isData
            ? dataPayload?.subject || 'Curriculum Data'
            : 'Custom Files',
      desc:
        resolvedType === 'Film'
          ? 'Synchronized educational film with interactive vector stage overlays.'
          : isData
            ? `Decentralized question bank cartridge with ${qCount} curriculum questions.`
            : 'Imported declarative AST vector logic cartridge.',
      icon: resolvedType === 'Film' ? '🎬' : isData ? '📊' : '📜',
      source: 'imported',
      svgMarkup: isHybridSvg
        ? text
        : isData
          ? buildDataDeckSvg(
              resolvedTitle,
              resolvedStage,
              resolvedSubject || 'DATA DECK',
              qCount,
              'data-imported-ast'
            )
          : `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="480" fill="#090d16" fill-opacity="${resolvedType === 'Film' ? '0' : '1'}"/><g id="scene-root"><text x="400" y="240" fill="#38bdf8" font-size="20" font-weight="800" text-anchor="middle">${escapeSvgText(resolvedTitle)}</text></g></svg>`,
      astSource: text,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'ast',
      formatLabel: isData ? 'AST Data Deck (.ast)' : 'Declarative AST (.ast)',
      summary: `📜 Imported "${cart.title}" (${resolvedType}) from .ast source into Local Vault.`,
    };
  }

  throw new Error(
    `Unsupported file format: "${file.name}". Drop or choose .astb, .ast, .ast.svg, .svg, EPUB .epub, BBC Micro .ssd/.dsd/.bas, Flash .swf, PICO-8 .p8/.p8.png, or Cartridge .json.`
  );
}

/**
 * Backward-compatible single-file entry point returning the saved CartridgeDefinition.
 */
export async function importCartridgeFileWithSaver(
  file: File,
  saveCartridge: SaveCartridgeCallback
): Promise<CartridgeDefinition> {
  const result = await importSingleCartridgeFileDetailed(file, saveCartridge);
  return result.cartridge;
}

/**
 * Unified multi-file entry point supporting companion duo pairs (.astb + .svg, .ast + .svg)
 * as well as any single teaching object file.
 */
export async function importCartridgeFilesWithSaver(
  files: File[],
  rawSaveCartridge: SaveCartridgeCallback
): Promise<UnifiedCartridgeImportResult | null> {
  if (!files || files.length === 0) return null;
  const signedOnly = isSignedOnlyPolicyActive();

  // 0. Self-Verifying Offline Subject Pack (.astbs) — verified offline via SHA-256 before touching Vault.
  // In Signed-Only Institutional Mode, official registry-signed .astbs packs are permitted; unsigned/tampered packs are rejected.
  const astbsFile = files.find((f) => f.name.toLowerCase().endsWith('.astbs'));
  if (astbsFile || files.length === 1) {
    const probeFile = astbsFile || files[0];
    if (probeFile && typeof probeFile.slice === 'function' && (astbsFile || probeFile.size >= 12)) {
      const headBuf = await probeFile.slice(0, 12).arrayBuffer();
      const headU8 = new Uint8Array(headBuf);
      if (astbsFile || isAstbsPackMagicBytes(headU8)) {
        assertSafeFileSize(probeFile);
        const [fullBuf, packMod] = await Promise.all([
          probeFile.arrayBuffer(),
          import('../../../utils/astbsPackCodec'),
        ]);
        const decoded = await packMod.decodeAndVerifyAstbsSubjectPack(new Uint8Array(fullBuf), {
          requireOfficialSigned: signedOnly,
        });
        const saver = signedOnly ? rawSaveCartridge : wrapSafeguardedSaver(rawSaveCartridge);
        const savedCartridges: CartridgeDefinition[] = [];
        for (const item of decoded.entries) {
          const cart: CartridgeDefinition = {
            id: item.meta.id,
            title: item.meta.title,
            stage: item.meta.stage,
            category: item.meta.category,
            type: item.meta.type,
            desc:
              item.meta.desc ||
              `Verified offline subject pack entry from "${decoded.manifest.title}" (SHA-256 verified).`,
            icon: item.meta.icon || '📦',
            source: item.officialVerified ? 'builtin' : 'imported',
            svgMarkup: item.svgMarkup,
            astSource: item.astSource,
            astbBase64: item.astbBytes ? uint8ToBase64(item.astbBytes) : undefined,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          saver(cart);
          savedCartridges.push(cart);
        }
        const kb = (decoded.byteLength / 1024).toFixed(1);
        const sealNote = decoded.allOfficialSigned ? 'Official SHA-256 signed' : 'Pack SHA-256 verified';
        return {
          cartridge: savedCartridges[0],
          detectedFormat: 'astbs-pack',
          formatLabel: `Offline Subject Pack (${decoded.verifiedCount} cartridges)`,
          summary: `Verified & saved ${decoded.verifiedCount} cartridges from "${decoded.manifest.title}" (${kb} KiB · ${sealNote}) into Local Vault.`,
          importedCount: decoded.verifiedCount,
          packTitle: decoded.manifest.title,
        };
      }
    }
  }

  if (signedOnly) {
    throw new Error(
      'External or unsigned cartridge imports are disabled in Signed-Only Institutional Mode. Official signed .astbs subject packs remain supported.'
    );
  }
  const saveCartridge = wrapSafeguardedSaver(rawSaveCartridge);

  const svgFile = files.find((f) => f.name.toLowerCase().endsWith('.svg'));
  const astbFile = files.find((f) => f.name.toLowerCase().endsWith('.astb'));
  const astFile = files.find((f) => f.name.toLowerCase().endsWith('.ast'));
  const swfFile = files.find((f) => f.name.toLowerCase().endsWith('.swf'));
  const videoFile = files.find((f) => isVideoMediaFile(f));

  // 0a. Flash SWF + Companion Video Duo (.swf + .mp4/.webm -> Pure Native :type "Film")
  if (swfFile && videoFile) {
    assertSafeFileSize(swfFile);
    const [buf, swfMod, filmMod] = await Promise.all([
      swfFile.arrayBuffer(),
      import('../../../utils/swfAstParser'),
      import('../../../utils/filmCartridgeBuilder'),
    ]);
    const stem = swfFile.name.replace(/\.swf$/i, '');
    const cleanId = sanitizeId(`${stem}-film`, 'flash-film');
    const cleanTitle = humanizeFileStem(stem);
    const [swfRes, probed] = await Promise.all([
      swfMod.transpileSwfToAst(buf, cleanId),
      filmMod.probeVideoFileMetadata(videoFile),
    ]);
    if (!swfRes || !swfRes.success) {
      throw new Error(swfRes?.error || `Failed to lift SWF overlay from "${swfFile.name}".`);
    }
    const rescued = swfMod.buildFilmCartridgeFromSwfOverlay({
      id: cleanId,
      title: `${cleanTitle} (Film)`,
      svgMarkup: swfRes.svgMarkup,
      metadata: swfRes.metadata,
      videoUrl: probed.videoUrl,
      videoFit: 'contain',
      durationSec: probed.durationSec,
    });
    const cart: CartridgeDefinition = {
      id: rescued.id,
      title: rescued.title,
      stage: rescued.stage,
      category: 'Educational Film',
      type: 'Film',
      video: rescued.videoUrl,
      videoFit: rescued.videoFit,
      desc: `Rescued Flash overlay (${swfFile.name}) paired with ${videoFile.name} (${probed.durationSec.toFixed(1)}s) as pure native :type "Film" (0 B Flash bytecode).`,
      icon: '🎬',
      source: 'user',
      svgMarkup: rescued.svgMarkup,
      astSource: rescued.astSource,
      author: 'Flash Video Rescue',
      version: 'Film 1.0',
      invariants: ['Zero Flash Bytecode', 'Normalized Video Clock (0..1)', 'Pure W3C SVG Overlays'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'swf-film-duo',
      formatLabel: 'Flash + Video Rescue (:type Film)',
      summary: `🎬 Rescued "${swfFile.name}" + "${videoFile.name}" (${probed.durationSec.toFixed(1)}s) into native :type "Film" with 0 B Flash bytecode.`,
    };
  }

  // 1. Compiled Binary Companion Duo (.astb + .svg)
  if (astbFile && svgFile) {
    assertSafeFileSize(astbFile);
    assertSafeFileSize(svgFile);
    const [buf, svgText] = await Promise.all([astbFile.arrayBuffer(), svgFile.text()]);
    return importAstbBinary(new Uint8Array(buf), astbFile.name, saveCartridge, {
      name: svgFile.name,
      content: svgText,
    });
  }

  // 2. Source Companion Duo (.ast + .svg, with optional paired .mp4/.webm video)
  if (astFile && svgFile) {
    assertSafeFileSize(astFile);
    assertSafeFileSize(svgFile);
    const [svgText, rawAstText] = await Promise.all([svgFile.text(), astFile.text()]);
    let astText = rawAstText;
    let pairedVideoUrl: string | undefined;
    if (videoFile) {
      const { probeVideoFileMetadata } = await import('../../../utils/filmCartridgeBuilder');
      const probed = await probeVideoFileMetadata(videoFile);
      pairedVideoUrl = probed.videoUrl;
      if (/:video\s+"[^"]*"/i.test(astText)) {
        astText = astText.replace(/:video\s+"[^"]*"/i, `:video "${probed.videoUrl}"`);
      } else {
        astText = astText.replace(/\(:scene\b/i, `(:scene :type "Film" :video "${probed.videoUrl}"`);
      }
    }
    const stem = svgFile.name.replace(/\.(ast\.)?svg$/i, '');
    const titleMatch = astText.match(/:title\s+"([^"]+)"/i);
    const stageMatch = astText.match(/:stage\s+"([^"]+)"/i);
    const typeMatch = astText.match(/:type\s+"(Sim|Slide|App|Film|Data)"/i);
    const cleanId = sanitizeId(stem, 'duo');
    const cleanTitle = titleMatch ? titleMatch[1] : humanizeFileStem(stem);

    const cart: CartridgeDefinition = {
      id: cleanId,
      title: cleanTitle,
      stage: stageMatch ? stageMatch[1] : 'LOCAL VAULT',
      category: pairedVideoUrl ? 'Educational Film' : 'Custom Files',
      type: pairedVideoUrl ? 'Film' : ((typeMatch?.[1] as CartridgeDefinition['type']) || 'Sim'),
      video: pairedVideoUrl,
      videoFit: pairedVideoUrl ? 'contain' : undefined,
      desc: `Locally ingested companion pair: ${svgFile.name} + ${astFile.name}${videoFile ? ` + ${videoFile.name}` : ''}.`,
      icon: pairedVideoUrl ? '🎬' : '💾',
      source: 'imported',
      svgMarkup: svgText,
      astSource: astText,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveCartridge(cart);
    return {
      cartridge: cart,
      detectedFormat: 'ast-duo',
      formatLabel: pairedVideoUrl ? 'Interactive Film Trio (.ast + .svg + video)' : 'Companion Duo (.ast + .svg)',
      summary: `💾 Imported companion pair "${cart.title}" (${svgFile.name} + ${astFile.name}${videoFile ? ` + ${videoFile.name}` : ''}) into Local Vault.`,
    };
  }

  // 3. Single file auto-detection
  return importSingleCartridgeFileDetailed(files[0], saveCartridge);
}
