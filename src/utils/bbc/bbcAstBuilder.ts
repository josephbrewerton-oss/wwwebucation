// src/utils/bbc/bbcAstBuilder.ts
/**
 * Builds a Pure-SVG BBC Micro CRT Monitor Stage + compact (:bbc-vm "<base64-json>") AST cartridge
 * from a decoded BBC BASIC (.bas / .bbc) or Acorn DFS (.ssd / .dsd) program.
 *
 * Zero <canvas>, zero copyrighted ROMs, zero external assets, 100% offline-vault ready.
 */

import type { BbcBasicProgramData } from './bbcDiscDecoder';
import { escapeSvgText } from '../../services/customCartridgeFactory';

export interface BuiltBbcCartridge {
  id: string;
  title: string;
  author: string;
  svgMarkup: string;
  astSource: string;
  payloadBytes: number;
  lineCount: number;
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  if (typeof btoa === 'function') {
    const chunkSize = 0x8000;
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode(...bytes.subarray(i, Math.min(i + chunkSize, bytes.length))));
    }
    return btoa(parts.join(''));
  }
  return Buffer.from(bytes).toString('base64');
}

function escapeAstString(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function buildBbcSvgStage(
  title: string,
  author: string,
  entryFile: string,
  dialect: 'bbc-basic' | 'classic-basic' | 'bbc-6502' = 'bbc-basic'
): string {
  const safeTitle = escapeSvgText(title.slice(0, 34));
  const safeAuthor = escapeSvgText(author.slice(0, 28));
  const safeEntry = escapeSvgText(entryFile.slice(0, 14));
  const modeBadge =
    dialect === 'bbc-6502'
      ? '6502 MODEL B · HLE'
      : dialect === 'classic-basic'
        ? 'CLASSIC BASIC · SVG'
        : 'PURE-SVG BASIC II';

  // Pure W3C SVG 1981 Microvite CUB / BBC Micro Bezel + 560×400 4:3 Pure-SVG Vector & Teletext CRT
  return `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="bbc-shell-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c1917"/>
      <stop offset="100%" stop-color="#0c0a09"/>
    </linearGradient>
    <clipPath id="bbc-crt-clip">
      <rect x="0" y="0" width="640" height="512"/>
    </clipPath>
  </defs>
  <rect width="800" height="480" fill="url(#bbc-shell-bg)"/>
  <g id="scene-root">
    <!-- Iconic BBC Micro Cream/Charcoal Monitor Bezel -->
    <rect x="136" y="10" width="528" height="422" rx="16" fill="#292524" stroke="#57534e" stroke-width="3"/>
    <rect x="148" y="20" width="504" height="402" rx="8" fill="#000000" stroke="#44403c" stroke-width="1.5"/>

    <!-- Pure-SVG 640×512 Logical BBC VDU Viewport (mapped crisply into 500×400 CRT window) -->
    <g id="bbc-screen-viewport" transform="translate(150, 21) scale(0.78125, 0.78125)" clip-path="url(#bbc-crt-clip)">
      <rect id="bbc-bg-rect" x="0" y="0" width="640" height="512" fill="#000000"/>
      <g id="bbc-gfx-root"></g>
      <g id="bbc-text-root" font-family="ui-monospace, 'Courier New', monospace"></g>
    </g>

    <!-- Bottom BBC Micro Strip: Logo + Function / Break Keys -->
    <rect x="136" y="438" width="528" height="34" rx="8" fill="#1f1d1b" stroke="#44403c" stroke-width="1.5"/>
    <rect x="148" y="446" width="14" height="18" rx="2" fill="#e7e5e4"/>
    <text x="155" y="459" fill="#0c0a09" font-size="11" font-weight="900" text-anchor="middle" font-family="sans-serif">B</text>
    <rect x="165" y="446" width="14" height="18" rx="2" fill="#e7e5e4"/>
    <text x="172" y="459" fill="#0c0a09" font-size="11" font-weight="900" text-anchor="middle" font-family="sans-serif">B</text>
    <rect x="182" y="446" width="14" height="18" rx="2" fill="#e7e5e4"/>
    <text x="189" y="459" fill="#0c0a09" font-size="11" font-weight="900" text-anchor="middle" font-family="sans-serif">C</text>
    <text id="bbc-status-label" x="206" y="459" fill="#d6d3d1" font-size="10" font-weight="700" font-family="monospace">${modeBadge} · ${safeEntry}</text>

    <g id="bbc-btn-run" data-bbc-act="run" style="cursor:pointer">
      <rect x="498" y="444" width="68" height="22" rx="5" fill="#dc2626" stroke="#f87171" stroke-width="1.2"/>
      <text x="532" y="459" fill="#ffffff" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">RUN</text>
    </g>
    <g id="bbc-btn-break" data-bbc-act="break" style="cursor:pointer">
      <rect x="574" y="444" width="78" height="22" rx="5" fill="#991b1b" stroke="#f87171" stroke-width="1.2"/>
      <text x="613" y="459" fill="#fef2f2" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">BREAK</text>
    </g>

    <!-- Left Wing: BBC Micro Badge + Touch Cursor Pad -->
    <text x="68" y="44" fill="#facc15" font-size="10.5" font-weight="800" text-anchor="middle" font-family="monospace">BBC MICRO</text>
    <text x="68" y="60" fill="#a8a29e" font-size="8.5" font-weight="700" text-anchor="middle" font-family="monospace">ZERO-ROM VM</text>
    <g id="bbc-dpad" transform="translate(68, 232)">
      <circle cx="0" cy="0" r="54" fill="#1c1917" stroke="#44403c" stroke-width="2"/>
      <g data-bbc-key="ArrowUp" style="cursor:pointer">
        <rect x="-15" y="-46" width="30" height="30" rx="6" fill="#292524" stroke="#78716c" stroke-width="1.4"/>
        <path d="M0 -38 L7 -26 L-7 -26 Z" fill="#f5f5f4"/>
      </g>
      <g data-bbc-key="ArrowDown" style="cursor:pointer">
        <rect x="-15" y="16" width="30" height="30" rx="6" fill="#292524" stroke="#78716c" stroke-width="1.4"/>
        <path d="M0 38 L7 26 L-7 26 Z" fill="#f5f5f4"/>
      </g>
      <g data-bbc-key="ArrowLeft" style="cursor:pointer">
        <rect x="-46" y="-15" width="30" height="30" rx="6" fill="#292524" stroke="#78716c" stroke-width="1.4"/>
        <path d="M-38 0 L-26 -7 L-26 7 Z" fill="#f5f5f4"/>
      </g>
      <g data-bbc-key="ArrowRight" style="cursor:pointer">
        <rect x="16" y="-15" width="30" height="30" rx="6" fill="#292524" stroke="#78716c" stroke-width="1.4"/>
        <path d="M38 0 L26 -7 L26 7 Z" fill="#f5f5f4"/>
      </g>
    </g>
    <text x="68" y="314" fill="#a8a29e" font-size="8.5" text-anchor="middle" font-family="monospace">ARROWS / Z·X</text>

    <!-- Right Wing: Program Title + Space / Return Touch Keys -->
    <text x="732" y="44" fill="#fef08a" font-size="9.5" font-weight="800" text-anchor="middle" font-family="monospace">${safeTitle.slice(0, 14)}</text>
    <text x="732" y="60" fill="#a8a29e" font-size="8" text-anchor="middle" font-family="monospace">${safeAuthor.slice(0, 15)}</text>
    <g id="bbc-action-keys" transform="translate(732, 232)">
      <g data-bbc-key="Enter" style="cursor:pointer">
        <rect x="-44" y="-44" width="88" height="34" rx="8" fill="#dc2626" stroke="#fca5a5" stroke-width="1.8"/>
        <text x="0" y="-23" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">RETURN</text>
      </g>
      <g data-bbc-key="Space" style="cursor:pointer">
        <rect x="-44" y="4" width="88" height="34" rx="8" fill="#292524" stroke="#a8a29e" stroke-width="1.8"/>
        <text x="0" y="25" fill="#f5f5f4" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">SPACE</text>
      </g>
    </g>
    <text x="732" y="314" fill="#a8a29e" font-size="8.5" text-anchor="middle" font-family="monospace">TYPE DIRECTLY</text>
  </g>
</svg>`;
}

export function buildBbcCartridgeAst(
  prog: BbcBasicProgramData,
  cleanId: string
): BuiltBbcCartridge {
  const vmObj: Record<string, unknown> = {
    v: 2,
    format: prog.format,
    dialect: prog.dialect || 'bbc-basic',
    title: prog.title,
    author: prog.author,
    discTitle: prog.discTitle,
    entryFile: prog.entryFile,
    basic: prog.basicSource,
    files: prog.allBasicFiles,
  };
  if (prog.entryBinary) vmObj.entryBinary = prog.entryBinary;
  if (prog.needs6502) vmObj.needs6502 = true;
  if (prog.binaryFiles && Object.keys(prog.binaryFiles).length > 0) {
    vmObj.bins = prog.binaryFiles;
  }

  const payloadB64 = utf8ToBase64(JSON.stringify(vmObj));
  const svgMarkup = buildBbcSvgStage(prog.title, prog.author, prog.entryFile, prog.dialect || 'bbc-basic');

  const safeTitle = escapeAstString(prog.title);
  const stageLabel =
    prog.dialect === 'bbc-6502'
      ? 'BBC MODEL B · 6502'
      : prog.dialect === 'classic-basic'
        ? 'CLASSIC BASIC · SVG'
        : 'BBC MICRO · BASIC II';
  const astSource = `(:scene
  :id "${escapeAstString(cleanId)}"
  :title "${safeTitle}"
  :stage "${stageLabel}"
  :type "Sim"
  :duration 60.0
  (:controls
    (:arrow-step :off)
    (:space-play :off)
    (:num-jump :off)
    (:media-input :on)
    (:whiteboard :on)
    (:audio :on)
  )
  (:bbc-vm "${payloadB64}")
  (:vars
    (bbc_mode 7)
    (bbc_line 0)
    (bbc_ticks 0)
  )
  (:bindings ())
)`;

  return {
    id: cleanId,
    title: prog.title,
    author: prog.author,
    svgMarkup,
    astSource,
    payloadBytes: payloadB64.length,
    lineCount: prog.lineCount,
  };
}
