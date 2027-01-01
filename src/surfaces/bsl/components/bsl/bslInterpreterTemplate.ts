/**
 * src/components/bsl/bslInterpreterTemplate.ts
 *
 * Extracted shell HTML template, quick-sign pills markup, and Makaton SEN
 * line-art concept symbol pictograms for NativeBslInterpreterElement.
 */

import type { BslGrammarMode } from '../../engine/bslSpatialMaps';
import { getBslModePresentation } from './bslModePresentation';

export function buildBslQuickPillsMarkup(grammarMode: BslGrammarMode): string {
  const { isMakaton, isAnyAsl, accentColor } = getBslModePresentation(grammarMode);
  const words = isMakaton
    ? ['EAT', 'DRINK', 'HELP', 'PLEASE', 'THANK YOU', 'MORE']
    : isAnyAsl
    ? ['HELLO', 'THANK YOU', 'PLEASE', 'SCIENCE', 'FRIEND', 'LOVE']
    : ['PRAY', 'CHURCH', 'SCIENCE', 'WHAT', 'EQUAL'];
  return words
    .map(
      (w) =>
        `<button type="button" class="bsl-pill-btn" data-word="${w}" style="background:#1e293b; border:1px solid #334155; color:${accentColor}; font-size:0.6rem; min-height:24px; padding:2px 7px; border-radius:4px; cursor:pointer; white-space:nowrap; touch-action:manipulation;">${w}</button>`
    )
    .join('');
}

export function buildBslInterpreterShellHtml(voiceEnabled: boolean, grammarMode: BslGrammarMode): string {
  const pres = getBslModePresentation(grammarMode);
  const accentColor = pres.accentColor;
  const accentBorder = pres.accentBorder;
  const glossBg = pres.glossBg;
  const headerBadge = pres.headerBadgeCompact;
  const modeBadge = pres.modeBadge;
  const clBadge = pres.standbyClassifier;
  return `
      <div id="bsl-floating-card" class="bsl-interpreter-dock" data-dock-corner="bottom-right" style="position:fixed; bottom:12px; right:12px; width:248px; background:var(--bsl-bg, #020617); border:1.5px solid var(--bsl-border, #1e293b); border-radius:var(--stj-radius-lg, 12px); box-shadow:0 20px 40px -8px rgba(0,0,0,0.7); z-index:9995; overflow:hidden; font-family:var(--stj-font-sans, system-ui, -apple-system, sans-serif); display:flex; flex-direction:column; user-select:none; pointer-events:auto;">
        
        <!-- Header Bar / Drag Handle -->
        <div id="bsl-header-bar" style="background:var(--bsl-surface, #0f172a); padding:6px 8px; border-bottom:1px solid var(--bsl-border, #1e293b); display:flex; align-items:center; justify-content:space-between; gap:4px; cursor:grab; touch-action:none;">
          <div style="display:flex; align-items:center; gap:4px; min-width:0;">
            <button type="button" id="bsl-header-title" style="background:rgba(15,23,42,0.9); border:1px solid ${accentBorder}; border-radius:4px; min-height:24px; padding:2px 6px; font-size:0.66rem; font-weight:800; color:${accentColor}; letter-spacing:0.35px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;" title="Click to switch between BSL Level 6, Makaton Key Word Signing, and ASL (American Sign Language)" aria-label="Switch sign language mode">${headerBadge}</button>
          </div>
          <div style="display:flex; align-items:center; gap:3px; flex-shrink:0;">
            <button type="button" id="bsl-btn-redock" style="display:none; align-items:center; justify-content:center; min-width:24px; min-height:24px; background:var(--stj-primary-solid, #0369a1); border:1px solid var(--bsl-accent, #38bdf8); color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Return to docked corner" aria-label="Return interpreter to docked corner">
              ⚓
            </button>
            <button type="button" id="bsl-btn-speed" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#fde047; border-radius:4px; font-size:0.62rem; font-weight:800; font-variant-numeric:tabular-nums; padding:0 4px; cursor:pointer;" title="Sign Review Speed (1.0x / 0.75x / 0.5x slow-motion)" aria-label="Cycle sign review playback speed">
              1×
            </button>
            <button type="button" id="bsl-btn-pov" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#cbd5e1; border-radius:4px; font-size:0.65rem; font-weight:700; padding:0 5px; cursor:pointer;" title="Toggle Camera POV (Receiver Front / Signer 1P)" aria-label="Toggle camera perspective">
              POV
            </button>
            <button type="button" id="bsl-btn-voice" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:${voiceEnabled ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)'}; border:1px solid ${voiceEnabled ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)'}; color:var(--bsl-text, #f8fafc); border-radius:4px; font-size:0.68rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Speech Narration Audio Toggle" aria-label="Toggle interpreter speech narration">
              ${voiceEnabled ? '🔊' : '🔇'}
            </button>
            <button type="button" id="bsl-btn-compact" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#cbd5e1; border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Expand signing deck" aria-label="Expand signing deck">
              ⊞
            </button>
            <button type="button" id="bsl-btn-corner-cycle" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:var(--bsl-accent, #38bdf8); border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Move interpreter to next screen corner" aria-label="Move interpreter to next screen corner">
              ◰
            </button>
            <button type="button" id="bsl-btn-pip" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:var(--bsl-accent, #38bdf8); border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Pop-out Window (Document Picture-in-Picture)" aria-label="Pop out interpreter window">
              ⧉
            </button>
            <button type="button" id="bsl-btn-close" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:var(--bsl-text-muted, #94a3b8); border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Close Sign Interpreter" aria-label="Close sign interpreter">
              ✕
            </button>
          </div>
        </div>

        <!-- Compact Pop-out Notice When Avatar is Undocked in Document PiP -->
        <div id="bsl-pip-docked-notice" style="display:none; padding:8px 10px; background:var(--bsl-strip, #090d16); align-items:center; justify-content:space-between; gap:8px; font-size:0.7rem; color:var(--bsl-text-muted, #94a3b8);">
          <span>Popped out in window</span>
          <button type="button" id="bsl-pip-notice-return" style="background:var(--stj-primary-solid, #0369a1); border:none; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:2px 7px; cursor:pointer;">⚓ Return</button>
        </div>

        <!-- Stage Container Hosting Live Avatar Wrapper -->
        <div id="bsl-stage-container" style="background:var(--bsl-bg, #020617); position:relative; width:100%; height:248px; display:flex; flex-direction:column; overflow:hidden;">
          
          <div id="bsl-avatar-wrapper" style="width:100%; height:100%; display:flex; flex-direction:column; position:relative;">
            
            <!-- SVG Avatar 60 FPS Viewport (100% unobstructed face & signing box) -->
            <div style="flex:1; min-height:0; width:100%; position:relative; overflow:hidden; background:radial-gradient(circle at 50% 42%, #0f172a 0%, #020617 100%);">
              <svg id="bsl-avatar-svg" viewBox="0 -8 240 248" preserveAspectRatio="xMidYMid meet" style="width:100%; height:100%; display:block; shape-rendering:auto; text-rendering:optimizeSpeed; touch-action:none;">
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
                    <stop offset="0%" stop-color="#273549" />
                    <stop offset="50%" stop-color="#1e293b" />
                    <stop offset="100%" stop-color="#0f172a" />
                  </linearGradient>
                  <linearGradient id="bsl-sleeve-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#1d2a3d" />
                    <stop offset="100%" stop-color="#0f172a" />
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
                    <stop offset="0%" stop-color="#ffedd5" />
                    <stop offset="60%" stop-color="#fed7aa" />
                    <stop offset="100%" stop-color="#fba66c" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffedd5" />
                    <stop offset="60%" stop-color="#fed7aa" />
                    <stop offset="100%" stop-color="#fba66c" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-palm" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stop-color="#fff5eb" />
                    <stop offset="52%" stop-color="#fedcc0" />
                    <stop offset="100%" stop-color="#efa774" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-back" x1="10%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stop-color="#fce0c5" />
                    <stop offset="55%" stop-color="#f2b587" />
                    <stop offset="100%" stop-color="#d6854f" />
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
              <div id="bsl-makaton-symbol-card" style="display:none; position:absolute; bottom:6px; left:6px; width:56px; background:#ffffff; border:2px solid #059669; border-radius:7px; box-shadow:0 6px 14px rgba(0,0,0,0.45); padding:3px 3px 2px; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                <div id="bsl-makaton-symbol-svg" style="width:34px; height:34px; display:flex; align-items:center; justify-content:center;"></div>
                <span id="bsl-makaton-symbol-word" style="font-size:0.58rem; font-weight:800; color:#0f172a; line-height:1.1; text-align:center; text-transform:lowercase; max-width:50px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
              </div>
            </div>

            <!-- Dedicated Non-Overlapping Gloss, NMF & Accessibility Strip (keeps face & eyebrows 100% clear) -->
            <div id="bsl-telemetry-strip" style="flex-shrink:0; background:var(--bsl-strip, #090d16); border-top:1px solid var(--bsl-border, #1e293b); padding:4px 7px; display:flex; flex-direction:column; gap:2px; contain:layout style; text-rendering:optimizeSpeed;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; min-width:0;">
                <span id="bsl-hud-gloss" style="flex:1; min-width:0; background:${glossBg}; color:#ffffff; font-size:0.61rem; font-weight:800; padding:1px 5px; border-radius:3px; letter-spacing:0.35px; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${pres.standbyGloss}
                </span>
                <span id="bsl-hud-mode" style="flex-shrink:0; background:rgba(15,23,42,0.9); border:1px solid var(--bsl-border, #1e293b); color:${accentColor}; font-size:0.55rem; font-weight:800; padding:1px 4px; border-radius:3px;">
                  ${modeBadge}
                </span>
                <span id="bsl-hud-cl" style="flex-shrink:0; background:rgba(15,23,42,0.9); border:1px solid var(--bsl-border-strong, #334155); color:${pres.classifierColor}; font-size:0.54rem; font-weight:700; padding:1px 4px; border-radius:3px;">
                  ${clBadge}
                </span>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; min-width:0;">
                <span id="bsl-hud-nmf" style="flex:1; min-width:0; color:var(--bsl-text-muted, #94a3b8); font-size:0.55rem; line-height:1.25; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${pres.standbyNmf}
                </span>
                <span id="bsl-hud-regional" style="display:none; flex-shrink:0; background:rgba(180,83,9,0.28); border:1px solid rgba(251,191,36,0.55); color:#fde68a; font-size:0.52rem; font-weight:800; padding:0px 4px; border-radius:3px; white-space:nowrap;" title="UK BSL varies across regions (e.g. London, Scotland, Manchester, Northern England). Check local sign preference with your Deaf tutor.">
                  UK Regional Variant
                </span>
                <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                  <button type="button" id="bsl-btn-focus" class="bsl-touch-chip" style="pointer-events:auto; min-height:24px; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#cbd5e1; border-radius:4px; font-size:0.55rem; font-weight:800; padding:0 6px; cursor:pointer; white-space:nowrap; touch-action:manipulation;" title="Cycle Avatar Focus Zoom (Full / Face NMF / Hands)" aria-label="Cycle avatar focus zoom">
                    🔍 Full
                  </button>
                  <button type="button" id="bsl-btn-contrast" class="bsl-touch-chip" style="pointer-events:auto; min-height:24px; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#cbd5e1; border-radius:4px; font-size:0.55rem; font-weight:800; padding:0 6px; cursor:pointer; white-space:nowrap; touch-action:manipulation;" title="Cycle Optical Contrast Filter (Standard / High Contrast / Hand Glow / Colour-Blind Safe / Invert)" aria-label="Cycle optical contrast filter">
                    ◐ Std
                  </button>
                </div>
              </div>
            </div>

            <!-- Bottom Interactive Deck -->
            <div id="bsl-interactive-deck" style="background:var(--bsl-strip, #090d16); border-top:1px solid var(--bsl-border, #1e293b); padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
              <!-- Mode selector & Quick Pills -->
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                <select id="bsl-select-mode" style="background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:var(--bsl-text, #f8fafc); font-size:0.68rem; padding:3px 6px; border-radius:4px; cursor:pointer;">
                  <option value="bsl-natural" ${grammarMode === 'bsl-natural' ? 'selected' : ''}>BSL L6 (UK OSV)</option>
                  <option value="makaton" ${grammarMode === 'makaton' ? 'selected' : ''}>Makaton (Key Word)</option>
                  <option value="fingerspell" ${grammarMode === 'fingerspell' ? 'selected' : ''}>BSL Fingerspelling (2-Hand)</option>
                  <option value="asl-natural" ${grammarMode === 'asl-natural' ? 'selected' : ''}>ASL (American OSV)</option>
                  <option value="asl-fingerspell" ${grammarMode === 'asl-fingerspell' ? 'selected' : ''}>ASL Fingerspelling (1-Hand)</option>
                </select>

                <div id="bsl-quick-pills" style="display:flex; gap:3px; overflow-x:auto; padding-bottom:2px; max-width:180px;">
                  ${buildBslQuickPillsMarkup(grammarMode)}
                </div>
              </div>

              <!-- Live Text Input -->
              <form id="bsl-text-form" style="display:flex; gap:4px; margin:0;">
                <input type="text" id="bsl-text-input" placeholder="Type words or sign sentence..." style="flex:1; background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:var(--bsl-text, #f8fafc); font-size:0.75rem; padding:4px 8px; border-radius:4px;" />
                <button type="submit" style="background:var(--stj-primary-solid, #0369a1); border:none; color:#ffffff; font-size:0.72rem; font-weight:700; padding:4px 10px; border-radius:4px; cursor:pointer;">
                  Sign
                </button>
              </form>

              <!-- Slow-Motion Sign Review Speed & Accessible 4-Corner Dock Presets -->
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                <div id="bsl-speed-group" role="group" aria-label="Sign review playback speed" style="display:flex; align-items:center; gap:4px;">
                  <span style="font-size:0.6rem; color:var(--bsl-text-muted, #94a3b8); font-weight:700;">Speed:</span>
                  <button type="button" class="bsl-speed-btn" data-speed="0.5" title="0.5x Slow-Motion Sign Review" aria-label="0.5x slow motion" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.58rem; font-weight:800; font-variant-numeric:tabular-nums; touch-action:manipulation;">0.5×</button>
                  <button type="button" class="bsl-speed-btn" data-speed="0.75" title="0.75x Learning Pace" aria-label="0.75x learning pace" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.58rem; font-weight:800; font-variant-numeric:tabular-nums; touch-action:manipulation;">0.75×</button>
                  <button type="button" class="bsl-speed-btn" data-speed="1" title="1.0x Normal Signing Pace" aria-label="1.0x normal pace" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid #facc15; border-radius:4px; cursor:pointer; background:#854d0e; color:#fef9c3; font-size:0.58rem; font-weight:800; font-variant-numeric:tabular-nums; touch-action:manipulation;">1×</button>
                </div>
                <div id="bsl-corner-grid" role="group" aria-label="Dock corner presets" style="display:flex; align-items:center; gap:4px;">
                  <span style="font-size:0.6rem; color:var(--bsl-text-muted, #94a3b8); font-weight:700;">Dock:</span>
                  <button type="button" class="bsl-corner-btn" data-corner="top-left" title="Dock Top-Left" aria-label="Dock Top-Left" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↖</button>
                  <button type="button" class="bsl-corner-btn" data-corner="top-right" title="Dock Top-Right" aria-label="Dock Top-Right" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↗</button>
                  <button type="button" class="bsl-corner-btn" data-corner="bottom-left" title="Dock Bottom-Left" aria-label="Dock Bottom-Left" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↙</button>
                  <button type="button" class="bsl-corner-btn" data-corner="bottom-right" title="Dock Bottom-Right" aria-label="Dock Bottom-Right" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid var(--bsl-accent, #38bdf8); border-radius:4px; cursor:pointer; background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↘</button>
                </div>
              </div>

              <!-- Focus Zoom (Full / Face NMF / Hands) & Optical Contrast Accessibility Bar -->
              <div style="display:flex; flex-direction:column; gap:4px; padding-top:4px; border-top:1px solid var(--bsl-border, #1e293b);">
                <div id="bsl-focus-group" role="group" aria-label="Avatar focus zoom presets" style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                  <span style="font-size:0.6rem; color:var(--bsl-text-muted, #94a3b8); font-weight:700;">Focus:</span>
                  <button type="button" class="bsl-focus-btn" data-focus="full" aria-pressed="true" title="Full Signing Space" style="min-height:24px; padding:0 7px; border:1px solid var(--bsl-accent, #38bdf8); border-radius:4px; cursor:pointer; background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Full</button>
                  <button type="button" class="bsl-focus-btn" data-focus="face" aria-pressed="false" title="Face & Facial NMF Close-Up" style="min-height:24px; padding:0 7px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Face / NMF</button>
                  <button type="button" class="bsl-focus-btn" data-focus="hands" aria-pressed="false" title="Hands & Fingerspelling Focus" style="min-height:24px; padding:0 7px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Hands</button>
                </div>
                <div id="bsl-contrast-group" role="group" aria-label="Optical contrast accessibility filters" style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                  <span style="font-size:0.6rem; color:var(--bsl-text-muted, #94a3b8); font-weight:700;">Clarity:</span>
                  <button type="button" class="bsl-contrast-btn" data-contrast="none" aria-pressed="true" title="Standard stage lighting" style="min-height:24px; padding:0 6px; border:1px solid var(--bsl-accent, #38bdf8); border-radius:4px; cursor:pointer; background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Std</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="high-contrast" aria-pressed="false" title="High-contrast luminance boost" style="min-height:24px; padding:0 6px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Hi-Con</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="hand-glow" aria-pressed="false" title="Hand edge halo with dimmed torso (DeafBlind / Usher)" style="min-height:24px; padding:0 6px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Hands+</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="deuteranopia" aria-pressed="false" title="Colour-blind safe palette" style="min-height:24px; padding:0 6px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">CB-Safe</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="invert" aria-pressed="false" title="Inverted high-visibility contrast" style="min-height:24px; padding:0 6px; border:1px solid var(--bsl-border-strong, #334155); border-radius:4px; cursor:pointer; background:var(--bsl-surface-2, #1e293b); color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Invert</button>
                </div>
              </div>

              <p style="margin:0; font-size:0.62rem; color:var(--bsl-text-muted, #94a3b8); line-height:1.35;">
                Educational training &amp; practice aid (with 0.5× slow-motion review) — supports learning and does not replace a qualified human sign language interpreter or Deaf tutor.
              </p>
            </div>

          </div>

        </div>
      </div>
    `;
}

