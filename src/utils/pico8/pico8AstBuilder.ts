// src/utils/pico8/pico8AstBuilder.ts
/**
 * Builds a pure-SVG Lumina Stage + compact (:pico8-vm "<base64-json>") AST cartridge
 * from a decoded PICO-8 (.p8.png or .p8) cartridge.
 *
 * Zero <canvas>, zero external assets, 100% CSP-safe & offline-vault ready.
 */

import type { Pico8CartridgeData } from './pico8PngDecoder';
import { escapeSvgText } from '../../surfaces/player/services/customCartridgeFactory';

export interface BuiltPico8Cartridge {
  id: string;
  title: string;
  author: string;
  svgMarkup: string;
  astSource: string;
  payloadBytes: number;
  luaChars: number;
  nonZeroSprites: number;
  nonZeroMapTiles: number;
  nonZeroSfx: number;
  nonZeroMusicPatterns: number;
}

function uint8ToBase64(bytes: Uint8Array): string {
  // Trim trailing zero bytes to keep Local Vault payloads ultra-compact
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end--;
  if (end === 0) return '';
  const trimmed = bytes.subarray(0, end);
  if (typeof btoa === 'function') {
    const chunkSize = 0x8000;
    const parts: string[] = [];
    for (let i = 0; i < trimmed.length; i += chunkSize) {
      parts.push(String.fromCharCode(...trimmed.subarray(i, Math.min(i + chunkSize, trimmed.length))));
    }
    return btoa(parts.join(''));
  }
  return Buffer.from(trimmed).toString('base64');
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

function countNonZeroBytes(bytes: Uint8Array): number {
  let count = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] !== 0) count++;
  }
  return count;
}

function escapeAstString(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function buildPico8SvgStage(title: string, author: string): string {
  const safeTitle = escapeSvgText(title.slice(0, 34));
  const safeAuthor = escapeSvgText(author.slice(0, 28));

  // Pure W3C SVG handheld bezel + 128x128 crisp pixel viewport (3.5x scale = 448x448 centered at x=176, y=16)
  // Plus touch-friendly on-stage D-pad & O/X controls for phones, tablets, and smartboards.
  return `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="p8-shell-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#050814"/>
    </linearGradient>
    <clipPath id="p8-screen-clip">
      <rect x="0" y="0" width="128" height="128"/>
    </clipPath>
  </defs>
  <rect width="800" height="480" fill="url(#p8-shell-bg)"/>
  <g id="scene-root">
    <!-- Bezel & Screen Frame -->
    <rect x="166" y="8" width="468" height="464" rx="18" fill="#1d2b53" stroke="#5f574f" stroke-width="3"/>
    <rect x="174" y="14" width="452" height="452" rx="8" fill="#000000"/>
    <!-- Pure-SVG 128x128 PICO-8 Framebuffer Mount (3.5x crisp integer-aligned vector projection) -->
    <g id="pico8-screen-viewport" transform="translate(176, 16) scale(3.5)" clip-path="url(#p8-screen-clip)" shape-rendering="crispEdges">
      <rect id="pico8-bg-rect" x="0" y="0" width="128" height="128" fill="#000000"/>
      <g id="pico8-root"></g>
    </g>

    <!-- Left Console Wing: Label + Touch D-Pad -->
    <text x="84" y="54" fill="#fff1e8" font-size="11" font-weight="800" text-anchor="middle" font-family="monospace">PICO-8</text>
    <text x="84" y="72" fill="#29adff" font-size="9" font-weight="700" text-anchor="middle" font-family="monospace">PURE-SVG VM</text>
    <g id="p8-dpad" transform="translate(84, 250)">
      <circle cx="0" cy="0" r="62" fill="#0f172a" stroke="#334155" stroke-width="2"/>
      <g id="p8-btn-up" data-p8-btn="2" style="cursor:pointer">
        <rect x="-18" y="-54" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M0 -44 L9 -30 L-9 -30 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-down" data-p8-btn="3" style="cursor:pointer">
        <rect x="-18" y="18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M0 44 L9 30 L-9 30 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-left" data-p8-btn="0" style="cursor:pointer">
        <rect x="-54" y="-18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M-44 0 L-30 -9 L-30 9 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-right" data-p8-btn="1" style="cursor:pointer">
        <rect x="18" y="-18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M44 0 L30 -9 L30 9 Z" fill="#fff1e8"/>
      </g>
      <circle cx="0" cy="0" r="10" fill="#0b1220"/>
    </g>
    <text x="84" y="344" fill="#94a3b8" font-size="9" text-anchor="middle" font-family="monospace">ARROWS / WASD</text>

    <!-- Right Console Wing: Cartridge Info + Touch O / X Buttons -->
    <text x="716" y="54" fill="#ffec27" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">${safeTitle.slice(0, 16)}</text>
    <text x="716" y="72" fill="#94a3b8" font-size="8.5" text-anchor="middle" font-family="monospace">${safeAuthor.slice(0, 18)}</text>
    <g id="p8-actions" transform="translate(716, 250)">
      <g id="p8-btn-o" data-p8-btn="4" style="cursor:pointer">
        <circle cx="-24" cy="18" r="26" fill="#ff004d" stroke="#ff77a8" stroke-width="2.5"/>
        <text x="-24" y="24" fill="#fff1e8" font-size="16" font-weight="900" text-anchor="middle" font-family="monospace">O</text>
      </g>
      <g id="p8-btn-x" data-p8-btn="5" style="cursor:pointer">
        <circle cx="28" cy="-20" r="26" fill="#008751" stroke="#00e436" stroke-width="2.5"/>
        <text x="28" y="-14" fill="#fff1e8" font-size="16" font-weight="900" text-anchor="middle" font-family="monospace">X</text>
      </g>
      <g id="p8-btn-ox" data-p8-chord="4,5" style="cursor:pointer">
        <rect x="-34" y="54" width="68" height="22" rx="11" fill="#1e293b" stroke="#ffec27" stroke-width="1.5"/>
        <text x="0" y="69" fill="#ffec27" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">O + X</text>
      </g>
    </g>
    <text x="716" y="352" fill="#94a3b8" font-size="9" text-anchor="middle" font-family="monospace">Z/C = O · X/V = X</text>
  </g>
</svg>`;
}

export function buildPico8CartridgeAst(
  cart: Pico8CartridgeData,
  cleanId: string
): BuiltPico8Cartridge {
  const vmObj = {
    v: 1,
    p8v: cart.version,
    title: cart.title,
    author: cart.author,
    lua: cart.lua,
    gfx: uint8ToBase64(cart.gfx),
    map: uint8ToBase64(cart.map),
    gff: uint8ToBase64(cart.gff),
    sfx: uint8ToBase64(cart.sfx),
    music: uint8ToBase64(cart.music),
  };

  const payloadB64 = utf8ToBase64(JSON.stringify(vmObj));
  const svgMarkup = buildPico8SvgStage(cart.title, cart.author);

  const safeTitle = escapeAstString(cart.title);
  const astSource = `(:scene
  :id "${escapeAstString(cleanId)}"
  :title "${safeTitle}"
  :stage "PICO-8 FANTASY CONSOLE"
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
  (:pico8-vm "${payloadB64}")
  (:vars
    (p8_frame 0)
    (p8_fps 30)
  )
  (:bindings ())
)`;

  let nonZeroMusicPatterns = 0;
  for (let p = 0; p < 64; p++) {
    const b = p * 4;
    if ((cart.music[b] & 0x40) === 0 || (cart.music[b + 1] & 0x40) === 0 || (cart.music[b + 2] & 0x40) === 0 || (cart.music[b + 3] & 0x40) === 0) {
      if (cart.music[b] || cart.music[b + 1] || cart.music[b + 2] || cart.music[b + 3]) nonZeroMusicPatterns++;
    }
  }

  return {
    id: cleanId,
    title: cart.title,
    author: cart.author,
    svgMarkup,
    astSource,
    payloadBytes: payloadB64.length,
    luaChars: cart.lua.length,
    nonZeroSprites: countNonZeroBytes(cart.gfx),
    nonZeroMapTiles: countNonZeroBytes(cart.map),
    nonZeroSfx: countNonZeroBytes(cart.sfx),
    nonZeroMusicPatterns,
  };
}
