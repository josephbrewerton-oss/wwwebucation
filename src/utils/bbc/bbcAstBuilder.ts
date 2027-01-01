// src/utils/bbc/bbcAstBuilder.ts
/**
 * Builds a Pure-SVG BBC Micro CRT Monitor Stage + compact (:bbc-vm "<base64-json>") AST cartridge
 * from a decoded BBC BASIC (.bas / .bbc) or Acorn DFS (.ssd / .dsd) program.
 *
 * Zero <canvas>, zero copyrighted ROMs, zero external assets, 100% offline-vault ready.
 */

import type { BbcBasicProgramData } from './bbcDiscDecoder';
import { escapeSvgText } from '../../surfaces/player/services/customCartridgeFactory';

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

  // Authentic 1981 Microvite 1431 CUB CRT Monitor + Acorn BBC Micro Model B cream wedge keyboard deck
  // (Distinct from PICO-8 handheld console — zero circular gamepad wings, pure W3C SVG, 0 <canvas>)
  return `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="bbc-shell-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#070c18"/>
      <stop offset="74%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#172033"/>
    </linearGradient>
    <linearGradient id="bbc-cub-bezel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b475c"/>
      <stop offset="14%" stop-color="#273244"/>
      <stop offset="88%" stop-color="#182130"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="bbc-cream-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e7dec9"/>
      <stop offset="55%" stop-color="#d8ccb3"/>
      <stop offset="100%" stop-color="#bfb197"/>
    </linearGradient>
    <linearGradient id="bbc-red-key" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="40%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#991b1b"/>
    </linearGradient>
    <linearGradient id="bbc-dark-key" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#45392f"/>
      <stop offset="40%" stop-color="#2b231c"/>
      <stop offset="100%" stop-color="#18130f"/>
    </linearGradient>
    <clipPath id="bbc-crt-clip">
      <rect x="0" y="0" width="640" height="512"/>
    </clipPath>
  </defs>

  <!-- Lab Desk Backdrop -->
  <rect width="800" height="480" fill="url(#bbc-shell-bg)"/>
  <rect x="0" y="372" width="800" height="108" fill="#131c2e"/>
  <line x1="0" y1="372" x2="800" y2="372" stroke="#334155" stroke-width="1.5"/>

  <g id="scene-root">
    <!-- 1. Microvite 1431 CUB Steel CRT Monitor Cabinet -->
    <polygon points="280,368 520,368 538,382 262,382" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
    <rect x="122" y="8" width="556" height="364" rx="16" fill="url(#bbc-cub-bezel)" stroke="#475569" stroke-width="2.2"/>
    <rect x="132" y="16" width="536" height="348" rx="11" fill="#0f172a" stroke="#1e293b" stroke-width="1.2"/>

    <!-- Monitor Top Cooling Vents -->
    <g stroke="#475569" stroke-width="1.4" stroke-linecap="round" opacity="0.65">
      <line x1="312" y1="12" x2="342" y2="12"/>
      <line x1="354" y1="12" x2="384" y2="12"/>
      <line x1="396" y1="12" x2="426" y2="12"/>
      <line x1="438" y1="12" x2="468" y2="12"/>
    </g>

    <!-- Recessed Curved CRT Bezel -->
    <rect x="148" y="22" width="504" height="320" rx="14" fill="#020509" stroke="#334155" stroke-width="2.4"/>

    <!-- Pure-SVG 640x512 Logical BBC VDU Viewport (crisp 4:3 CRT glass inside 492x310 recess) -->
    <g id="bbc-screen-viewport" transform="translate(154, 27) scale(0.76875, 0.60546875)" clip-path="url(#bbc-crt-clip)">
      <rect id="bbc-bg-rect" x="0" y="0" width="640" height="512" fill="#000000"/>
      <g id="bbc-gfx-root"></g>
      <g id="bbc-text-root" font-family="ui-monospace, 'Courier New', monospace"></g>
    </g>

    <!-- Microvite 1431 CUB Monitor Chin Bar -->
    <rect x="150" y="346" width="112" height="14" rx="2.5" fill="#0c4a6e" fill-opacity="0.55" stroke="#0284c7" stroke-width="0.9"/>
    <text x="206" y="356" fill="#7dd3fc" font-size="7.8" font-family="monospace" font-weight="900" text-anchor="middle" letter-spacing="0.6">MICROVITE 1431 CUB</text>

    <rect x="274" y="346" width="320" height="14" rx="3" fill="#020617" stroke="#334155" stroke-width="0.9"/>
    <text id="bbc-status-label" x="434" y="356" fill="#facc15" font-size="8" font-weight="800" text-anchor="middle" font-family="monospace">${modeBadge} · ${safeEntry}</text>

    <circle cx="622" cy="353" r="4" fill="#1e293b" stroke="#475569" stroke-width="1"/>
    <circle cx="642" cy="353" r="3.8" fill="#22c55e"/>
    <circle cx="642" cy="353" r="1.4" fill="#dcfce7"/>

    <!-- 2. Iconic Acorn BBC Micro Model B Cream Wedge Keyboard Deck -->
    <g id="bbc-chassis" transform="translate(52, 380)">
      <polygon points="14,0 682,0 696,16 696,86 0,86 0,16" fill="url(#bbc-cream-top)" stroke="#8c7f6a" stroke-width="1.5"/>
      <polygon points="0,86 696,86 690,94 6,94" fill="#a89a82" stroke="#786c58" stroke-width="1"/>

      <!-- Recessed Chocolate-Brown Keyboard Well -->
      <rect x="18" y="10" width="660" height="68" rx="6" fill="#1b1511" stroke="#0c0a09" stroke-width="1.4"/>

      <!-- Left Block: Official 3-Box BBC Microcomputer Badge + Program Title -->
      <g transform="translate(28, 17)">
        <rect width="188" height="22" rx="3" fill="#0f172a" stroke="#475569" stroke-width="0.9"/>
        <rect x="5" y="4" width="13" height="14" rx="1.5" fill="#ffffff"/>
        <text x="11.5" y="14.5" fill="#0f172a" font-size="9.5" font-family="sans-serif" font-weight="900" text-anchor="middle">B</text>
        <rect x="20" y="4" width="13" height="14" rx="1.5" fill="#ffffff"/>
        <text x="26.5" y="14.5" fill="#0f172a" font-size="9.5" font-family="sans-serif" font-weight="900" text-anchor="middle">B</text>
        <rect x="35" y="4" width="13" height="14" rx="1.5" fill="#ffffff"/>
        <text x="41.5" y="14.5" fill="#0f172a" font-size="9.5" font-family="sans-serif" font-weight="900" text-anchor="middle">C</text>
        <text x="54" y="11" fill="#f8fafc" font-size="7" font-family="sans-serif" font-weight="800" letter-spacing="0.4">MICROCOMPUTER</text>
        <text x="54" y="19" fill="#facc15" font-size="6.8" font-family="monospace" font-weight="900">MODEL B · 32K</text>
      </g>
      <text x="30" y="54" fill="#fef08a" font-size="9.5" font-weight="800" font-family="monospace">${safeTitle.slice(0, 24)}</text>
      <text x="30" y="68" fill="#a8a29e" font-size="7.8" font-family="monospace">${safeAuthor.slice(0, 22)} · TYPE DIRECTLY</text>

      <!-- Center Block: Iconic Acorn Red Function Keys Strip + Space/Return -->
      <g transform="translate(228, 17)">
        <g id="bbc-btn-run" data-bbc-act="run" style="cursor:pointer">
          <rect x="0" y="0" width="66" height="24" rx="4" fill="url(#bbc-red-key)" stroke="#fca5a5" stroke-width="1.2"/>
          <text x="33" y="15.5" fill="#ffffff" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">f0 RUN</text>
        </g>
        <g id="bbc-btn-break" data-bbc-act="break" style="cursor:pointer">
          <rect x="74" y="0" width="76" height="24" rx="4" fill="url(#bbc-red-key)" stroke="#fca5a5" stroke-width="1.2"/>
          <text x="112" y="15.5" fill="#fef08a" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">BREAK</text>
        </g>
        <g data-bbc-key="Escape" style="cursor:pointer">
          <rect x="158" y="0" width="54" height="24" rx="4" fill="url(#bbc-red-key)" stroke="#f87171" stroke-width="1.1"/>
          <text x="185" y="15.5" fill="#ffffff" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">ESC</text>
        </g>
        <g data-bbc-key="Enter" style="cursor:pointer">
          <rect x="220" y="0" width="76" height="24" rx="4" fill="url(#bbc-dark-key)" stroke="#78716c" stroke-width="1.2"/>
          <text x="258" y="15.5" fill="#f5f5f4" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">RETURN ↵</text>
        </g>

        <!-- Space Bar -->
        <g data-bbc-key="Space" style="cursor:pointer">
          <rect x="0" y="30" width="296" height="24" rx="4" fill="url(#bbc-dark-key)" stroke="#57534e" stroke-width="1.2"/>
          <text x="148" y="45.5" fill="#d6d3d1" font-size="9" font-weight="800" text-anchor="middle" font-family="monospace">SPACE BAR  (TAP OR USE KEYBOARD)</text>
        </g>
      </g>

      <!-- Right Block: Authentic Acorn Cursor Keys + LED Indicators -->
      <g transform="translate(540, 16)">
        <circle cx="14" cy="6" r="2.6" fill="#ef4444"/>
        <text x="22" y="8.5" fill="#cbd5e1" font-size="6.4" font-family="monospace" font-weight="800">CAPS</text>
        <circle cx="62" cy="6" r="2.6" fill="#ef4444"/>
        <text x="70" y="8.5" fill="#cbd5e1" font-size="6.4" font-family="monospace" font-weight="800">MOTOR</text>

        <g id="bbc-dpad" transform="translate(0, 14)">
          <g data-bbc-key="ArrowLeft" style="cursor:pointer">
            <rect x="0" y="18" width="36" height="24" rx="4" fill="url(#bbc-dark-key)" stroke="#78716c" stroke-width="1.2"/>
            <text x="18" y="34" fill="#f5f5f4" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">◀</text>
          </g>
          <g data-bbc-key="ArrowUp" style="cursor:pointer">
            <rect x="40" y="0" width="36" height="20" rx="4" fill="url(#bbc-dark-key)" stroke="#78716c" stroke-width="1.2"/>
            <text x="58" y="14" fill="#f5f5f4" font-size="10" font-weight="900" text-anchor="middle" font-family="monospace">▲</text>
          </g>
          <g data-bbc-key="ArrowDown" style="cursor:pointer">
            <rect x="40" y="22" width="36" height="20" rx="4" fill="url(#bbc-dark-key)" stroke="#78716c" stroke-width="1.2"/>
            <text x="58" y="36" fill="#f5f5f4" font-size="10" font-weight="900" text-anchor="middle" font-family="monospace">▼</text>
          </g>
          <g data-bbc-key="ArrowRight" style="cursor:pointer">
            <rect x="80" y="18" width="36" height="24" rx="4" fill="url(#bbc-dark-key)" stroke="#78716c" stroke-width="1.2"/>
            <text x="98" y="34" fill="#f5f5f4" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">▶</text>
          </g>
        </g>
      </g>
    </g>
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
  if (prog.entryRawB64) {
    vmObj.entryRaw = prog.entryRawB64;
    if (prog.entryLoadAddr) vmObj.pageAddr = prog.entryLoadAddr;
  }
  if (prog.osId) vmObj.osId = prog.osId;
  if (prog.needs6502) vmObj.needs6502 = true;
  if (prog.binaryFiles && Object.keys(prog.binaryFiles).length > 0) {
    vmObj.bins = prog.binaryFiles;
  }
  if (prog.dfsCatB64) vmObj.cat = prog.dfsCatB64;

  const payloadB64 = utf8ToBase64(JSON.stringify(vmObj));
  const svgMarkup = buildBbcSvgStage(prog.title, prog.author, prog.entryFile, prog.dialect || 'bbc-basic');

  const safeTitle = escapeAstString(prog.title);
  const stageLabel =
    prog.dialect === 'bbc-6502'
      ? 'BBC MODEL B · 6502'
      : prog.dialect === 'classic-basic'
        ? 'CLASSIC BASIC · SVG'
        : 'BBC MICRO · BASIC II';
  const astSource = `;; Cartridge: ${safeTitle} (${escapeAstString(cleanId)})
;; Stage: ${stageLabel} | Runtime: Clean-Room Pure-SVG BBC Micro VM
;; Authored/Imported for Lumina Player (Zero-ROM, 100% Offline)
(:scene
  :id "${escapeAstString(cleanId)}"
  :engine-version "2.7.0"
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
