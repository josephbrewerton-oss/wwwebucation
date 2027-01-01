/**
 * src/surfaces/bsl/components/bsl/bslInterpreterTemplate.ts
 *
 * Lumina Sign shell HTML template & pack-agnostic quick-sign pills markup for
 * NativeBslInterpreterElement (Layer 2: Procedural BSL, Makaton & ASL Interpreter).
 */

import type { BslGrammarMode } from '../../engine/bslSpatialMaps';
import { getBslModePresentation } from './bslModePresentation';

export const DEFAULT_BSL_QUICK_SIGN_WORDS: readonly string[] = [
  'HELLO',
  'THANK YOU',
  'HELP',
  'SCIENCE',
  'WHAT',
  'EQUAL',
];

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildBslQuickPillsMarkup(
  grammarMode: BslGrammarMode,
  customBslWords?: readonly string[] | null
): string {
  const { isMakaton, isAnyAsl, accentColor } = getBslModePresentation(grammarMode);
  const words = isMakaton
    ? ['EAT', 'DRINK', 'HELP', 'PLEASE', 'THANK YOU', 'MORE']
    : isAnyAsl
      ? ['HELLO', 'THANK YOU', 'PLEASE', 'SCIENCE', 'FRIEND', 'LOVE']
      : customBslWords && customBslWords.length > 0
        ? customBslWords
        : DEFAULT_BSL_QUICK_SIGN_WORDS;
  return words
    .map((w) => {
      const safe = escapeAttr(w);
      return `<button type="button" class="bsl-pill-btn" data-word="${safe}" style="color:${accentColor};">${safe}</button>`;
    })
    .join('');
}

export function buildBslInterpreterShellHtml(
  voiceEnabled: boolean,
  grammarMode: BslGrammarMode,
  customBslWords?: readonly string[] | null
): string {
  const pres = getBslModePresentation(grammarMode);
  const accentColor = pres.accentColor;
  const accentBorder = pres.accentBorder;
  const glossBg = pres.glossBg;
  const headerBadge = pres.headerBadgeCompact;
  const modeBadge = pres.modeBadge;
  const clBadge = pres.standbyClassifier;
  return `
      <div id="bsl-floating-card" class="bsl-interpreter-dock" data-dock-corner="bottom-right" data-compact="true" role="region" aria-label="Lumina Sign Live Vector Interpreter">

        <!-- Clean Single-Row Header Bar / Drag Handle (Zero Crowding) -->
        <div id="bsl-header-bar" class="bsl-header-bar">
          <div class="bsl-header-brand">
            <span class="bsl-brand-wordmark">Lumina Sign</span>
            <button type="button" id="bsl-header-title" class="bsl-mode-pill" style="border-color:${accentBorder}; color:${accentColor};" title="Click to switch between BSL Level 6, Makaton Key Word Signing, and ASL" aria-label="Switch sign language mode">${headerBadge}</button>
          </div>
          <div class="bsl-header-actions">
            <button type="button" id="bsl-btn-redock" class="bsl-icon-btn is-primary" style="display:none;" title="Return to docked corner" aria-label="Return Lumina Sign to docked corner">
              ⚓
            </button>
            <button type="button" id="bsl-btn-voice" class="bsl-icon-btn${voiceEnabled ? ' is-primary' : ''}" title="Speech Narration Audio Toggle" aria-label="Toggle speech narration">
              ${voiceEnabled ? '🔊' : '🔇'}
            </button>
            <button type="button" id="bsl-btn-compact" class="bsl-icon-btn" title="Expand Lumina Sign deck" aria-label="Expand Lumina Sign deck">
              ⊞
            </button>
            <button type="button" id="bsl-btn-pip" class="bsl-icon-btn is-accent" title="Pop-out Lumina Sign Window (Document Picture-in-Picture)" aria-label="Pop out Lumina Sign window">
              ⧉
            </button>
            <button type="button" id="bsl-btn-close" class="bsl-icon-btn" title="Close Lumina Sign" aria-label="Close Lumina Sign">
              ✕
            </button>
          </div>
        </div>

        <!-- Compact Pop-out Notice When Avatar is Undocked in Document PiP -->
        <div id="bsl-pip-docked-notice" class="bsl-pip-notice">
          <span>Lumina Sign popped out</span>
          <button type="button" id="bsl-pip-notice-return" class="bsl-pip-return-btn">⚓ Return</button>
        </div>

        <!-- Stage Container Hosting Live Avatar Wrapper -->
        <div id="bsl-stage-container" class="bsl-stage-container">

          <div id="bsl-avatar-wrapper" class="bsl-avatar-wrapper">

            <!-- SVG Avatar 60 FPS Viewport (Generous, Unobstructed Face & Signing Space) -->
            <div class="bsl-viewport-box">
              <svg id="bsl-avatar-svg" class="bsl-avatar-svg" viewBox="0 -8 240 248" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="bsl-skin-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fee2cd" />
                    <stop offset="60%" stop-color="#f8be93" />
                    <stop offset="100%" stop-color="#e99e6c" />
                  </linearGradient>
                  <linearGradient id="bsl-skin-shadow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#e99e6c" />
                    <stop offset="100%" stop-color="#cb7c49" />
                  </linearGradient>
                  <linearGradient id="bsl-hair-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#2a2523" />
                    <stop offset="50%" stop-color="#1f1a18" />
                    <stop offset="100%" stop-color="#141110" />
                  </linearGradient>
                  <linearGradient id="bsl-shirt-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#223047" />
                    <stop offset="52%" stop-color="#172234" />
                    <stop offset="100%" stop-color="#0d1525" />
                  </linearGradient>
                  <linearGradient id="bsl-sleeve-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#1e2b40" />
                    <stop offset="55%" stop-color="#152033" />
                    <stop offset="100%" stop-color="#0d1525" />
                  </linearGradient>
                  <linearGradient id="bsl-lip-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#e27c73" />
                    <stop offset="100%" stop-color="#c9564c" />
                  </linearGradient>
                  <radialGradient id="bsl-iris-grad" cx="40%" cy="40%" r="60%">
                    <stop offset="0%" stop-color="#38bdf8" />
                    <stop offset="45%" stop-color="#0284c7" />
                    <stop offset="100%" stop-color="#0c4a6e" />
                  </radialGradient>
                  <linearGradient id="bsl-hand-dominant" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fee7d4" />
                    <stop offset="58%" stop-color="#f8c59e" />
                    <stop offset="100%" stop-color="#e59e6d" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fee7d4" />
                    <stop offset="58%" stop-color="#f8c59e" />
                    <stop offset="100%" stop-color="#e59e6d" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-palm" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stop-color="#fff1e5" />
                    <stop offset="55%" stop-color="#fbd2b0" />
                    <stop offset="100%" stop-color="#e7a577" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-back" x1="10%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stop-color="#fce0c8" />
                    <stop offset="58%" stop-color="#f2b88d" />
                    <stop offset="100%" stop-color="#da8f5c" />
                  </linearGradient>
                  <filter id="bsl-glow" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="1.4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <filter id="bsl-shadow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="1.8" stdDeviation="1.3" flood-color="#000000" flood-opacity="0.34" />
                  </filter>
                  <filter id="bsl-hand-depth-shadow" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#020617" flood-opacity="0.46" />
                  </filter>
                  <!-- Shared Pure-SVG Optical Contrast & Accessibility Filters (DeafBlind / Low-Vision / Colour-Blind) -->
                  <filter id="bsl-fx-high-contrast" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="1.45 0 0 0 -0.18  0 1.45 0 0 -0.18  0 0 1.45 0 -0.18  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-deuteranopia" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.70 0.30 0 0 0  0 0.30 0.70 0 0  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-invert" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-hand-glow" x="-26%" y="-26%" width="152%" height="152%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="0" stdDeviation="2.4" flood-color="#38bdf8" flood-opacity="0.95" />
                    <feDropShadow dx="0" dy="0" stdDeviation="0.9" flood-color="#f8fafc" flood-opacity="0.9" />
                  </filter>
                </defs>

                <!-- Unified Pure-SVG Affine Focus Zoom & Optical Filter Viewport Stage -->
                <g id="bsl-viewport-stage">
                  <!-- 1. Background Spatial Loci Register Grid -->
                  <g id="bsl-layer-loci" opacity="0.25"></g>

                  <!-- 2. Torso, Shoulders & Neck -->
                  <g id="bsl-layer-body"></g>

                  <!-- 3. Head & Facial NMF Rig (Eyebrows, Eyes, Mouth morphemes) -->
                  <g id="bsl-layer-head"></g>

                  <!-- 4. Non-Dominant Base Hand (Left) -->
                  <g id="bsl-layer-base-hand"></g>

                  <!-- 5. Dominant Hand (Right) -->
                  <g id="bsl-layer-dominant-hand"></g>
                </g>
              </svg>

              <!-- Makaton High-Contrast Pictographic Concept Symbol Card (Active Exclusively in Makaton Mode) -->
              <div id="bsl-makaton-symbol-card" class="bsl-makaton-card">
                <div id="bsl-makaton-symbol-svg" class="bsl-makaton-svg"></div>
                <span id="bsl-makaton-symbol-word" class="bsl-makaton-word"></span>
              </div>
            </div>

            <!-- Dedicated Non-Overlapping Gloss, NMF & 1-Tap View Strip -->
            <div id="bsl-telemetry-strip" class="bsl-telemetry-strip">
              <div class="bsl-telemetry-row">
                <span id="bsl-hud-gloss" class="bsl-hud-gloss" style="background:${glossBg};">
                  ${pres.standbyGloss}
                </span>
                <span id="bsl-hud-mode" class="bsl-hud-badge" style="color:${accentColor};">
                  ${modeBadge}
                </span>
                <span id="bsl-hud-cl" class="bsl-hud-badge" style="color:${pres.classifierColor};">
                  ${clBadge}
                </span>
              </div>
              <div class="bsl-telemetry-row">
                <span id="bsl-hud-nmf" class="bsl-hud-nmf">
                  ${pres.standbyNmf}
                </span>
                <span id="bsl-hud-regional" class="bsl-hud-regional" title="UK BSL varies across regions (e.g. London, Scotland, Manchester, Northern England). Check local sign preference with your Deaf tutor.">
                  UK Regional Variant
                </span>
                <div class="bsl-strip-chips">
                  <button type="button" id="bsl-btn-focus" class="bsl-touch-chip" title="Cycle Avatar Focus Zoom (Full / Face NMF / Hands)" aria-label="Cycle avatar focus zoom">
                    🔍 Full
                  </button>
                  <button type="button" id="bsl-btn-contrast" class="bsl-touch-chip" title="Cycle Optical Contrast Filter (Standard / High Contrast / Hand Glow / Colour-Blind Safe / Invert)" aria-label="Cycle optical contrast filter">
                    ◐ Std
                  </button>
                </div>
              </div>
            </div>

            <!-- Streamlined Interactive Deck (Zero Duplicate Controls; Secondary Display Options Collapsible) -->
            <div id="bsl-interactive-deck" class="bsl-interactive-deck">
              <div class="bsl-deck-top-row">
                <select id="bsl-select-mode" class="bsl-select-mode" aria-label="Select sign language mode">
                  <option value="bsl-natural" ${grammarMode === 'bsl-natural' ? 'selected' : ''}>BSL L6 (UK OSV)</option>
                  <option value="makaton" ${grammarMode === 'makaton' ? 'selected' : ''}>Makaton (Key Word)</option>
                  <option value="fingerspell" ${grammarMode === 'fingerspell' ? 'selected' : ''}>BSL Fingerspelling (2-Hand)</option>
                  <option value="asl-natural" ${grammarMode === 'asl-natural' ? 'selected' : ''}>ASL (American OSV)</option>
                  <option value="asl-fingerspell" ${grammarMode === 'asl-fingerspell' ? 'selected' : ''}>ASL Fingerspelling (1-Hand)</option>
                </select>
                <button type="button" id="bsl-btn-options" class="bsl-options-toggle" aria-expanded="false" aria-controls="bsl-options-tray" title="Speed, Camera POV, Dock Corner, Focus & Clarity Options">
                  ⚙️ Options
                </button>
              </div>

              <!-- Live Text Input -->
              <form id="bsl-text-form" class="bsl-text-form">
                <input type="text" id="bsl-text-input" class="bsl-text-input" placeholder="Type words or sign sentence..." aria-label="Type words or sentence to sign" />
                <button type="submit" class="bsl-text-submit">
                  Sign
                </button>
              </form>

              <!-- Quick-Sign Word Pills (Pack-Agnostic Default, Optionally Extended by Active ContentPack) -->
              <div id="bsl-quick-pills" class="bsl-quick-pills">
                ${buildBslQuickPillsMarkup(grammarMode, customBslWords)}
              </div>

              <!-- Collapsible Options Tray (Speed, POV, Dock, Focus, Clarity & Disclaimer) -->
              <div id="bsl-options-tray" class="bsl-options-tray" hidden>
                <div class="bsl-options-row">
                  <div id="bsl-speed-group" class="bsl-control-group" role="group" aria-label="Sign review playback speed">
                    <span class="bsl-control-label">Speed:</span>
                    <button type="button" class="bsl-opt-btn bsl-speed-btn" data-speed="0.5" title="0.5x Slow-Motion Sign Review" aria-label="0.5x slow motion">0.5×</button>
                    <button type="button" class="bsl-opt-btn bsl-speed-btn" data-speed="0.75" title="0.75x Learning Pace" aria-label="0.75x learning pace">0.75×</button>
                    <button type="button" class="bsl-opt-btn bsl-speed-btn" data-speed="1" title="1.0x Normal Signing Pace" aria-label="1.0x normal pace" style="border-color:#facc15; background:#854d0e; color:#fef9c3;">1×</button>
                  </div>
                  <div class="bsl-control-group">
                    <button type="button" id="bsl-btn-pov" class="bsl-opt-btn" title="Toggle Camera POV (Receiver Front / Signer 1P)" aria-label="Toggle camera perspective">
                      POV: Front
                    </button>
                  </div>
                </div>

                <div class="bsl-options-row">
                  <div id="bsl-corner-grid" class="bsl-control-group" role="group" aria-label="Dock corner presets">
                    <span class="bsl-control-label">Dock:</span>
                    <button type="button" class="bsl-opt-btn bsl-corner-btn" data-corner="top-left" title="Dock Top-Left" aria-label="Dock Top-Left">↖</button>
                    <button type="button" class="bsl-opt-btn bsl-corner-btn" data-corner="top-right" title="Dock Top-Right" aria-label="Dock Top-Right">↗</button>
                    <button type="button" class="bsl-opt-btn bsl-corner-btn" data-corner="bottom-left" title="Dock Bottom-Left" aria-label="Dock Bottom-Left">↙</button>
                    <button type="button" class="bsl-opt-btn bsl-corner-btn" data-corner="bottom-right" title="Dock Bottom-Right" aria-label="Dock Bottom-Right" style="border-color:var(--bsl-accent, #38bdf8); background:var(--stj-primary-solid, #0369a1); color:#ffffff;">↘</button>
                  </div>
                </div>

                <div id="bsl-focus-group" class="bsl-control-group" role="group" aria-label="Avatar focus zoom presets">
                  <span class="bsl-control-label">Focus:</span>
                  <button type="button" class="bsl-opt-btn bsl-focus-btn" data-focus="full" aria-pressed="true" title="Full Signing Space" style="border-color:var(--bsl-accent, #38bdf8); background:var(--stj-primary-solid, #0369a1); color:#ffffff;">Full</button>
                  <button type="button" class="bsl-opt-btn bsl-focus-btn" data-focus="face" aria-pressed="false" title="Face & Facial NMF Close-Up">Face / NMF</button>
                  <button type="button" class="bsl-opt-btn bsl-focus-btn" data-focus="hands" aria-pressed="false" title="Hands & Fingerspelling Focus">Hands</button>
                </div>

                <div id="bsl-contrast-group" class="bsl-control-group" role="group" aria-label="Optical contrast accessibility filters">
                  <span class="bsl-control-label">Clarity:</span>
                  <button type="button" class="bsl-opt-btn bsl-contrast-btn" data-contrast="none" aria-pressed="true" title="Standard stage lighting" style="border-color:var(--bsl-accent, #38bdf8); background:var(--stj-primary-solid, #0369a1); color:#ffffff;">Std</button>
                  <button type="button" class="bsl-opt-btn bsl-contrast-btn" data-contrast="high-contrast" aria-pressed="false" title="High-contrast luminance boost">Hi-Con</button>
                  <button type="button" class="bsl-opt-btn bsl-contrast-btn" data-contrast="hand-glow" aria-pressed="false" title="Hand edge halo with dimmed torso (DeafBlind / Usher)">Hands+</button>
                  <button type="button" class="bsl-opt-btn bsl-contrast-btn" data-contrast="deuteranopia" aria-pressed="false" title="Colour-blind safe palette">CB-Safe</button>
                  <button type="button" class="bsl-opt-btn bsl-contrast-btn" data-contrast="invert" aria-pressed="false" title="Inverted high-visibility contrast">Invert</button>
                </div>

                <p class="bsl-disclaimer">
                  Lumina Sign is an educational training &amp; practice aid (with 0.5× slow-motion review) — it supports learning and does not replace a qualified human sign language interpreter or Deaf tutor.
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>
    `;
}
