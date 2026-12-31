/**
 * src/utils/aslLexicon.ts
 *
 * Strictly lazy-loaded American Sign Language (ASL / Francosign) Lexicon Loader.
 *
 * ZERO initial SPA boot bloat:
 * - Never statically imports `static/lexicons/asl-signs.ast` into any JS bundle.
 * - Fetches `/lexicons/asl-signs.ast` on demand ONLY when the user selects ASL mode
 *   (or reads directly from disk in Node.js test harnesses via dynamic `node:fs`).
 * - Completely isolated from the UK BSL (BANZSL) lexicon (`bsl-signs.ast`).
 */

import type { BslSign } from './bslLexicon';
import { parseAstToCanonicalLexicon } from './bslAstCodec';
import { getBaseUrl } from '../../../utils/url';

let aslLexiconMap: Record<string, BslSign> | null = null;
let aslLookupIndex: Map<string, BslSign> | null = null;
let aslLoadPromise: Promise<boolean> | null = null;

function buildAslLookupIndex(lexicon: Record<string, BslSign>): Map<string, BslSign> {
  const index = new Map<string, BslSign>();
  for (const sign of Object.values(lexicon)) {
    const wordKey = sign.word.trim().toUpperCase();
    index.set(wordKey, sign);
    index.set(wordKey.replace(/\s+/g, '-'), sign);
    index.set(sign.id.trim().toUpperCase(), sign);
    if (sign.aliases) {
      for (const alias of sign.aliases) {
        const cleanAlias = alias.trim().toUpperCase();
        if (cleanAlias && !index.has(cleanAlias)) {
          index.set(cleanAlias, sign);
        }
      }
    }
  }
  return index;
}

/**
 * Hydrates the ASL lexicon from a raw S-Expression string (used by fetch loader and tests).
 */
export function hydrateAslLexiconFromAst(astSource: string): Record<string, BslSign> {
  const parsed = parseAstToCanonicalLexicon(astSource);
  aslLexiconMap = parsed;
  aslLookupIndex = buildAslLookupIndex(parsed);
  return parsed;
}

export function isAslLexiconLoaded(): boolean {
  return aslLookupIndex !== null && aslLookupIndex.size > 0;
}

export function getAllAslSigns(): BslSign[] {
  return aslLexiconMap ? Object.values(aslLexiconMap) : [];
}

/**
 * Lazy-loads `static/lexicons/asl-signs.ast` on demand (0 KB initial boot cost).
 */
export async function ensureAslLexiconLoaded(): Promise<boolean> {
  if (isAslLexiconLoaded()) return true;
  if (aslLoadPromise) return aslLoadPromise;

  aslLoadPromise = (async () => {
    try {
      if (typeof window !== 'undefined' && typeof fetch === 'function') {
        const base = getBaseUrl().replace(/\/+$/, '');
        const url = `${base}/lexicons/asl-signs.ast`;
        const resp = await fetch(url);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status} loading ${url}`);
        }
        const text = await resp.text();
        hydrateAslLexiconFromAst(text);
        return isAslLexiconLoaded();
      }
      // Node.js test / CLI fallback (never executed in browser bundles)
      const fsSpec = 'node:fs';
      const pathSpec = 'node:path';
      const urlSpec = 'node:url';
      const fsMod = await import(/* @vite-ignore */ fsSpec);
      const pathMod = await import(/* @vite-ignore */ pathSpec);
      const urlMod = await import(/* @vite-ignore */ urlSpec);
      const currentDir = pathMod.dirname(urlMod.fileURLToPath(import.meta.url));
      const astPath = pathMod.resolve(currentDir, '../../../../static/lexicons/asl-signs.ast');
      if (fsMod.existsSync(astPath)) {
        const text = fsMod.readFileSync(astPath, 'utf8');
        hydrateAslLexiconFromAst(text);
        return isAslLexiconLoaded();
      }
      return false;
    } catch (err) {
      console.warn('[ASL Lexicon] Lazy load failed:', err);
      return false;
    } finally {
      aslLoadPromise = null;
    }
  })();

  return aslLoadPromise;
}

/**
 * Synchronous lookup against the lazy-loaded ASL lexicon.
 * Returns null if the ASL lexicon has not yet been loaded or if the word is un-lexiconed
 * (causing ASL mode to fall back cleanly to one-handed ASL A–Z fingerspelling).
 */
export function lookupAslSign(word: string): BslSign | null {
  if (!word || !aslLookupIndex) return null;
  const clean = word.trim().toUpperCase().replace(/[^A-Z0-9\s-]/g, '');
  if (!clean) return null;

  const direct = aslLookupIndex.get(clean) || aslLookupIndex.get(clean.replace(/\s+/g, '-'));
  if (direct) return direct;

  // Lightweight inflectional stemming for ASL (e.g. SCHOOLS -> SCHOOL, FRIENDS -> FRIEND, WALKED -> WALK)
  if (clean.length > 3 && clean.endsWith('S')) {
    const singular = clean.slice(0, -1);
    const m = aslLookupIndex.get(singular);
    if (m) return m;
  }
  if (clean.length > 4 && clean.endsWith('ING')) {
    const stem = clean.slice(0, -3);
    const m = aslLookupIndex.get(stem) || aslLookupIndex.get(`${stem}E`);
    if (m) return m;
  }
  if (clean.length > 4 && clean.endsWith('ED')) {
    const stem = clean.slice(0, -2);
    const m = aslLookupIndex.get(stem) || aslLookupIndex.get(`${stem}E`);
    if (m) return m;
  }

  return null;
}
