// src/utils/exportAstbsPack.ts
/**
 * Lazy-loaded Browser Packager for Self-Verifying Offline Subject Packs (.astbs).
 * 0 bytes added to initial SPA boot shell (only imported when a teacher clicks Download).
 */

import { getCartridge } from '../services/cartridgeStore';
import { getAssetUrl } from './url';
import {
  CURATED_SUBJECT_PACKS,
  encodeAstbsSubjectPack,
  type AstbsPackInputEntry,
  type AstbsPackManifest,
  type CuratedSubjectPackSpec,
} from './astbsPackCodec';

export { CURATED_SUBJECT_PACKS, type CuratedSubjectPackSpec };

export interface BuiltAstbsPackResult {
  bytes: Uint8Array;
  filename: string;
  manifest: AstbsPackManifest;
  entryCount: number;
  byteLength: number;
  uncompressedLength: number;
  compressed: boolean;
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function resolveCartridgeEntry(id: string): Promise<AstbsPackInputEntry | null> {
  const meta = getCartridge(id);
  let svgMarkup = meta?.svgMarkup || '';
  let astbBytes: Uint8Array | undefined = meta?.astbBase64 ? base64ToUint8(meta.astbBase64) : undefined;
  let astSource = meta?.astSource || undefined;

  if (!svgMarkup && typeof fetch === 'function') {
    try {
      const svgRes = await fetch(getAssetUrl(`cartridges/${encodeURIComponent(id)}.svg`));
      if (svgRes.ok) {
        svgMarkup = await svgRes.text();
      }
    } catch {}
  }

  if (!astbBytes && typeof fetch === 'function') {
    try {
      const astbRes = await fetch(getAssetUrl(`bytecode/${encodeURIComponent(id)}.astb`));
      if (astbRes.ok) {
        const buf = await astbRes.arrayBuffer();
        const u8 = new Uint8Array(buf);
        if (u8.byteLength >= 16 && u8[0] === 0x41 && u8[1] === 0x53 && u8[2] === 0x54 && u8[3] === 0x42) {
          astbBytes = u8;
        }
      }
    } catch {}
  }

  if (!astbBytes && !astSource && typeof fetch === 'function') {
    try {
      const astRes = await fetch(getAssetUrl(`cartridges/${encodeURIComponent(id)}.ast`));
      if (astRes.ok) {
        astSource = await astRes.text();
      }
    } catch {}
  }

  if (!svgMarkup && !astbBytes && !astSource) {
    return null;
  }

  return {
    id,
    title: meta?.title || id,
    stage: meta?.stage || 'CURRICULUM',
    category: meta?.category || 'Curriculum',
    type: meta?.type || 'Sim',
    desc: meta?.desc,
    icon: meta?.icon,
    svgMarkup,
    astbBytes,
    astSource,
  };
}

export async function buildCuratedAstbsPack(packId: string): Promise<BuiltAstbsPackResult> {
  const spec = CURATED_SUBJECT_PACKS.find((p) => p.id === packId);
  if (!spec) {
    throw new Error(`Unknown curated subject pack "${packId}".`);
  }

  const resolved = await Promise.all(spec.cartridgeIds.map((id) => resolveCartridgeEntry(id)));
  const entries = resolved.filter((e): e is AstbsPackInputEntry => e !== null);
  if (entries.length === 0) {
    throw new Error(`No cartridge payloads were available offline for "${spec.title}".`);
  }

  const encoded = await encodeAstbsSubjectPack(entries, {
    packId: spec.id,
    title: spec.title,
    description: spec.description,
    keyStage: spec.keyStage,
    subject: spec.subject,
    compress: true,
  });

  return {
    bytes: encoded.bytes,
    filename: `lumina-pack-${spec.id}.astbs`,
    manifest: encoded.manifest,
    entryCount: entries.length,
    byteLength: encoded.bytes.byteLength,
    uncompressedLength: encoded.uncompressedLength,
    compressed: encoded.compressed,
  };
}

export async function downloadCuratedAstbsPack(packId: string): Promise<BuiltAstbsPackResult> {
  const result = await buildCuratedAstbsPack(packId);
  const blob = new Blob([result.bytes as unknown as BlobPart], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = result.filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 500);
  return result;
}
