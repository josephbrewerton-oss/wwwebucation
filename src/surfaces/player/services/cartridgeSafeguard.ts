// src/services/cartridgeSafeguard.ts
/**
 * Offline External Cartridge Safeguarding & Signed-Only Institutional Gate
 *
 * Runs 100% client-side with zero network calls (< 2 ms) before any external,
 * imported, or community cartridge is saved to Local Vault or mounted on stage:
 *  1. Institutional Signed-Only Mode: blocks unsigned external cartridges when
 *     configured via site-config (`security.signedOnly`) or `?signedOnly=1`.
 *  2. Offline Text Safeguarding Scan: extracts visible human prose from titles,
 *     descriptions, AST captions/prompts/subtitles, and SVG <text>/<title> tags
 *     (skipping binary SWF/base64 payloads and SVG path geometry) and screens it
 *     against the sealed offline UK KCSIE child-safeguarding filter.
 */

import { validateStudentInput } from '../../../services/childSafetyFilter';
import { getSecurityPolicy, isSignedOnlyPolicyActive } from '../../../services/siteConfigStore';

export interface CartridgeSafetyTarget {
  id?: string;
  title?: string;
  desc?: string;
  source?: string;
  astSource?: string;
  svgMarkup?: string;
}

export interface CartridgeSafetyScanResult {
  allowed: boolean;
  blockedBySignedOnly?: boolean;
  reason?: string;
  category?: string;
  scannedChars: number;
}

const MAX_SCAN_CHARS = 32768;

/**
 * Strips heavy binary/vector payloads and extracts human-readable text segments
 * from AST source and SVG markup in linear bounded time (anti-ReDoS).
 */
export function extractCartridgeHumanText(target: CartridgeSafetyTarget): string[] {
  const segments: string[] = [];
  let totalChars = 0;

  const pushSegment = (raw?: string) => {
    if (!raw || totalChars >= MAX_SCAN_CHARS) return;
    const clean = String(raw).replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 2) return;
    const remaining = MAX_SCAN_CHARS - totalChars;
    const sliced = clean.length > remaining ? clean.slice(0, remaining) : clean;
    segments.push(sliced);
    totalChars += sliced.length;
  };

  pushSegment(target.title);
  pushSegment(target.desc);

  // Extract human-authored AST string fields (:title, :en, :prompt, :explanation, :rule, :label)
  if (typeof target.astSource === 'string' && target.astSource.length > 0 && totalChars < MAX_SCAN_CHARS) {
    // Strip (:swf-vm "..."), (:pico8-vm "..."), and (:bbc-vm "...") base64 payloads before scanning so we never scan binary blobs
    const astHead = target.astSource
      .replace(/\(:swf-vm\s+"[^"]*"\)/gi, '')
      .replace(/\(:pico8-vm\s+"[^"]*"\)/gi, '')
      .replace(/\(:bbc-vm\s+"[^"]*"\)/gi, '');
    const fieldRe = /:(?:title|en|es|fr|de|pl|pt|prompt|explanation|rule|label|caption|question|feedback)\s+"((?:[^"\\]|\\.)*)"/gi;
    let match: RegExpExecArray | null;
    while ((match = fieldRe.exec(astHead)) !== null && totalChars < MAX_SCAN_CHARS) {
      const val = match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      pushSegment(val);
    }
  }

  // Extract visible SVG <text> / <tspan> / <title> inner text linearly
  if (typeof target.svgMarkup === 'string' && target.svgMarkup.length > 0 && totalChars < MAX_SCAN_CHARS) {
    const svg = target.svgMarkup;
    const tagRe = /<(?:text|tspan|title)\b[^>]*>([^<]{2,500})<\/(?:text|tspan|title)>/gi;
    let match: RegExpExecArray | null;
    while ((match = tagRe.exec(svg)) !== null && totalChars < MAX_SCAN_CHARS) {
      const decoded = match[1]
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
      pushSegment(decoded);
    }
  }

  return segments;
}

/**
 * Evaluates an external or unsigned cartridge against the institutional Signed-Only
 * policy and the offline KCSIE safeguarding text filter.
 */
export function scanExternalCartridgeSafety(
  target: CartridgeSafetyTarget,
  options?: { bypassSignedOnly?: boolean; forceScan?: boolean }
): CartridgeSafetyScanResult {
  // Built-in SHA-256 authority-sealed curriculum cartridges are already curated & signed
  if (target.source === 'builtin') {
    return { allowed: true, scannedChars: 0 };
  }

  if (!options?.bypassSignedOnly && isSignedOnlyPolicyActive()) {
    return {
      allowed: false,
      blockedBySignedOnly: true,
      category: 'signed_only_policy',
      reason:
        'External or unsigned cartridges are blocked because Signed-Only Institutional Mode is enabled.',
      scannedChars: 0,
    };
  }

  const policy = getSecurityPolicy();
  if (!options?.forceScan && policy.scanExternalText === false) {
    return { allowed: true, scannedChars: 0 };
  }

  const segments = extractCartridgeHumanText(target);
  let scannedChars = 0;

  // Group into compact <= 800-char chunks so validateStudentInput evaluates fast (< 2 ms)
  let chunk = '';
  const flushChunk = (): CartridgeSafetyScanResult | null => {
    if (!chunk) return null;
    const res = validateStudentInput(chunk);
    if (!res.isSafe) {
      return {
        allowed: false,
        category: res.category || 'safeguarding',
        reason:
          res.reason ||
          'External cartridge blocked by offline safeguarding content filter.',
        scannedChars,
      };
    }
    chunk = '';
    return null;
  };

  for (const seg of segments) {
    scannedChars += seg.length;
    if (chunk.length + seg.length + 1 > 800) {
      const blocked = flushChunk();
      if (blocked) return blocked;
    }
    chunk = chunk ? `${chunk} ${seg}` : seg;
  }

  const finalBlocked = flushChunk();
  if (finalBlocked) return finalBlocked;

  return { allowed: true, scannedChars };
}

/**
 * Fail-closed guard throwing a plain-English Error if an external cartridge is blocked.
 */
export function assertExternalCartridgeAllowed(
  target: CartridgeSafetyTarget,
  options?: { bypassSignedOnly?: boolean; forceScan?: boolean }
): void {
  const verdict = scanExternalCartridgeSafety(target, options);
  if (!verdict.allowed) {
    throw new Error(
      verdict.reason || 'External cartridge blocked by safeguarding policy.'
    );
  }
}
