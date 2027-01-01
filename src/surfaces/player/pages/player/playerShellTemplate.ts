// src/pages/player/playerShellTemplate.ts
/**
 * Pure HTML Shell Template for the Interactive Media Player & Labs Launcher.
 *
 * Extracted from src/pages/media-player.ts so static layout markup stays
 * separate from postMessage routing, WebMCP transport, and DOM lifecycle logic.
 */

import type { ScenePresetOption } from '../../data/generatedScenes';
import {
  getRegisteredRecord,
  formatShortHash,
  CURRICULUM_AUTHORITY_NAME,
} from '../../../../utils/cartridgeIntegrity';
import { getSiteConfig } from '../../../../services/siteConfigStore';
import {
  CORE_PLAYABLE_LABS,
  HIDDEN_EXTRAS_COUNT,
  buildPlayerSrc,
  escapeHtml,
  getNormalizedSubject,
  isCatholicPreset,
  isEducationalGame,
  type FormatFilterId,
  type SubjectFilterId,
} from './playerCatalog';

export interface PlayerShellTemplateParams {
  base: string;
  activePreset: string;
  meta: ScenePresetOption;
  isStageOpen: boolean;
  bslActive: boolean;
  isMuted: boolean;
  initialExternalSrc: string | null;
  activeSubject: SubjectFilterId;
  activeFormat: FormatFilterId;
}

export function renderPlayerShellHtml(params: PlayerShellTemplateParams): string {
  const {
    base,
    activePreset,
    meta,
    isStageOpen,
    bslActive,
    isMuted,
    initialExternalSrc,
    activeSubject,
    activeFormat,
  } = params;

  const safeBase = escapeHtml(base);
  const safeStage = escapeHtml(meta.stage || '');
  const safeType = escapeHtml(meta.type || 'Sim');
  const safeLabel = escapeHtml(meta.label || '');
  const safePlayerSrc = isStageOpen
    ? escapeHtml(buildPlayerSrc(base, activePreset, bslActive, initialExternalSrc))
    : 'about:blank';
  const brandAuthority = getSiteConfig().brand.authorityName || 'Verified Curriculum';
  const initialRecord = getRegisteredRecord(activePreset);
  const initialSealCode = initialRecord?.seal ? initialRecord.seal.slice(0, 6) : '';
  const initialSealLabel = initialRecord
    ? `🛡️ ${brandAuthority} • ${initialSealCode}`
    : '◈ Custom / External';
  const initialSealTitle = initialRecord
    ? `Verified ${brandAuthority} Cartridge (${initialRecord.title}) • Authority: ${CURRICULUM_AUTHORITY_NAME} • Seal: ${formatShortHash(initialRecord.seal)} — Click to view SHA-256 digests`
    : 'Custom, imported, or documentation cartridge — Click to inspect SHA-256 provenance';

  return `
    <!-- Top Breadcrumbs -->
    <div id="player-breadcrumbs-row" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.15rem; flex-wrap:wrap; gap:0.75rem;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <a href="${safeBase}" style="font-size:0.84rem; color:var(--stj-text-muted, #475569); text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:var(--stj-border, #cbd5e1);">/</span>
        <button type="button" id="player-breadcrumb-labs" style="background:none; border:none; padding:0; font-size:0.84rem; color:var(--stj-primary, #0369a1); font-weight:700; cursor:${isStageOpen ? 'pointer' : 'default'};">
          🔬 Interactive Labs
        </button>
        <span id="player-breadcrumb-sep" style="display:${isStageOpen ? 'inline' : 'none'}; color:var(--stj-border, #cbd5e1);">/</span>
        <span id="player-breadcrumb-active" style="display:${isStageOpen ? 'inline' : 'none'}; font-size:0.84rem; color:var(--stj-text, #0f172a); font-weight:700;">
          ${safeLabel}
        </span>
      </div>

      <div class="player-breadcrumb-actions" style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <button type="button" id="player-breadcrumb-create" style="padding:6px 12px; border-radius:8px; background:var(--stj-surface, #ffffff); border:1px solid var(--stj-border, #cbd5e1); color:var(--stj-text, #0f172a); font-size:0.8rem; font-weight:700; cursor:pointer;" title="Open the pure-SVG / AST Code &amp; Remix Studio">
          ✎ Author / Remix (.ast)
        </button>
        <button type="button" id="player-breadcrumb-swf" style="padding:6px 12px; border-radius:8px; background:var(--stj-primary-surface, rgba(3,105,161,0.06)); border:1px solid var(--stj-primary-border, rgba(3,105,161,0.22)); color:var(--stj-primary, #0369a1); font-size:0.8rem; font-weight:700; cursor:pointer;" title="Lift a legacy Flash (.swf) file into pure SVG / AST">
          ⚡ Lift Flash (.swf)
        </button>
      </div>
    </div>

    <!-- Inline File / Flash Import Feedback Banner -->
    <div id="player-import-status" role="status" aria-live="polite" style="display:none; margin-bottom:1rem; padding:10px 14px; border-radius:10px; font-size:0.82rem; font-weight:600; align-items:center; justify-content:space-between; gap:10px;">
      <span id="player-import-status-text"></span>
      <button type="button" id="player-import-status-close" style="background:transparent; border:1px solid currentColor; color:inherit; border-radius:5px; padding:2px 8px; font-size:0.74rem; font-weight:700; cursor:pointer;">Dismiss</button>
    </div>

    <!-- Main Interactive Stage Frame (Mounted on demand when a lab is launched or deep-linked) -->
    <div id="player-stage-shell" style="display:${isStageOpen ? 'block' : 'none'};">
      <!-- Stage Toolbar: Row 1 (Navigation, Non-Clipping Eyebrow & Title, Primary Transport) -->
      <div id="player-toolbar-row-1" class="lumina-toolbar-row-1">
        <div class="player-row-1-left">
          <button
            type="button"
            id="player-btn-back-to-grid"
            title="Close activity and return to the Interactive Labs grid"
            style="padding:5px 11px; border-radius:7px; background:var(--lumina-surface, #0f172a); color:#e2e8f0; border:1px solid #475569; font-size:0.76rem; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; min-height:30px;">
            &larr; All Labs
          </button>
          <div class="lumina-title-stack">
            <div class="player-header-badges lumina-stage-meta">
              <span class="lumina-stage-brand" title="Running on the Lumina Interactive Vector Cartridge Player">
                Lumina
              </span>
              <span class="lumina-stage-sep" aria-hidden="true">&middot;</span>
              <span id="player-active-stage-badge" class="lumina-stage-eyebrow-text" title="${safeStage}">
                ${safeStage}
              </span>
              <span class="lumina-stage-sep" aria-hidden="true">&middot;</span>
              <span id="player-active-type-badge" style="color:var(--lumina-accent, #38bdf8); font-family:var(--stj-font-mono, monospace); white-space:nowrap; flex-shrink:0;">
                ${safeType}
              </span>
              <span class="lumina-stage-sep" aria-hidden="true">&middot;</span>
              <button
                type="button"
                id="player-integrity-badge"
                title="${escapeHtml(initialSealTitle)}"
                style="font-size:0.68rem; font-weight:700; padding:1px 7px; border-radius:4px; background:${initialRecord ? 'rgba(16,185,129,0.14)' : 'rgba(148,163,184,0.14)'}; color:${initialRecord ? '#34d399' : '#cbd5e1'}; border:1px solid ${initialRecord ? 'rgba(16,185,129,0.4)' : 'rgba(148,163,184,0.35)'}; font-family:var(--stj-font-mono, monospace); white-space:nowrap; cursor:pointer; line-height:1.3; min-height:22px; flex-shrink:0; max-width:230px; overflow:hidden; text-overflow:ellipsis;">
                ${escapeHtml(initialSealLabel)}
              </button>
            </div>
            <h2 id="player-active-title" style="font-size:1.05rem; font-weight:800; color:var(--lumina-text, #f8fafc); margin:2px 0 0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${safeLabel}
            </h2>
          </div>
        </div>

        <!-- Primary Execution Actions (Single-Line Desktop Transport) -->
        <div class="player-primary-actions">
          <button type="button" id="player-btn-play" style="padding:5px 13px; border-radius:6px; background:#16a34a; color:#ffffff; border:1px solid #22c55e; font-size:0.78rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; min-height:30px; flex-shrink:0;" title="Play / Pause activity (Spacebar)">
            <span id="player-play-icon">▶</span>
            <span id="player-play-text">Play</span>
          </button>
          <button type="button" id="player-btn-reset" style="padding:5px 11px; border-radius:6px; background:#1e293b; color:#cbd5e1; border:1px solid #334155; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:30px; white-space:nowrap; flex-shrink:0;" title="Reset activity to starting position">
            ↺ Reset
          </button>
          <button type="button" id="player-btn-mute" style="padding:5px 11px; border-radius:6px; background:${isMuted ? '#451a03' : '#1e293b'}; color:#ffffff; border:1px solid ${isMuted ? '#d97706' : '#334155'}; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:30px; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; flex-shrink:0;" title="Mute / Unmute simulation audio and voice narration (M)">
            <span id="player-mute-icon">${isMuted ? '🔇' : '🔊'}</span>
            <span id="player-mute-text">${isMuted ? 'Muted' : 'Audio ON'}</span>
          </button>
          <button type="button" id="player-btn-bsl" style="padding:5px 11px; border-radius:6px; background:${bslActive ? '#0284c7' : '#1e293b'}; color:#ffffff; border:1px solid ${bslActive ? '#38bdf8' : '#334155'}; font-size:0.78rem; font-weight:700; cursor:pointer; min-width:128px; text-align:center; flex-shrink:0; min-height:30px; white-space:nowrap;" title="Toggle British Sign Language In-Vision Interpreter (Shift+B)">
            🖐️ BSL Signing: ${bslActive ? 'ON' : 'OFF'}
          </button>
          <button type="button" id="player-btn-stage-only" aria-pressed="false" style="padding:5px 11px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #38bdf8; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap; min-height:30px; flex-shrink:0;" title="No-Menu Stage Only mode — hide all menus and expand the stage (Shift+H)">
            ▭ Stage Only
          </button>
          <button type="button" id="player-btn-fullscreen" style="padding:5px 11px; border-radius:6px; background:#0284c7; color:#ffffff; border:none; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap; min-height:30px; flex-shrink:0;" title="Toggle Fullscreen">
            ⛶ Fullscreen
          </button>
          <button type="button" id="player-btn-mobile-tools" class="player-mobile-tools-btn" aria-expanded="false" aria-controls="player-toolbar-row-2" style="padding:5px 11px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #475569; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap; min-height:30px; flex-shrink:0;" title="Show or hide activity switcher, Nano tutor, Lab Controls, and export tools">
            🧰 Tools ▾
          </button>
        </div>
      </div>

      <!-- Collapsible Cryptographic Cartridge Provenance & SHA-256 Readout -->
      <div id="player-integrity-readout" style="display:none; padding:8px 18px; background:#07101f; border-bottom:1px solid #1e293b; font-size:0.73rem; color:#cbd5e1; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div id="player-integrity-readout-body" style="display:flex; align-items:center; flex-wrap:wrap; gap:12px;"></div>
        <button type="button" id="player-integrity-readout-close" style="background:transparent; border:1px solid #334155; color:#94a3b8; border-radius:4px; padding:1px 7px; font-size:0.7rem; cursor:pointer;">Close &times;</button>
      </div>

      <!-- Stage Toolbar: Row 2 (Activity Selector, Primary Lab Actions & Overflow Drawer Toggle) -->
      <div id="player-toolbar-row-2" class="lumina-toolbar-row-2">
        <div class="player-row-2-select-wrap">
          <label for="player-sim-selector" style="font-size:0.76rem; font-weight:800; color:#94a3b8; white-space:nowrap;">
            📚 Activity:
          </label>
          <select id="player-sim-selector" style="padding:5px 10px; border-radius:6px; background:#0f172a; color:#ffffff; border:1px solid #0284c7; font-size:0.8rem; font-weight:700; cursor:pointer; outline:none; max-width:290px; min-width:0;"></select>
        </div>

        <div class="player-row-2-tools-wrap">
          <button type="button" id="player-btn-lab-drawer" style="padding:5px 11px; border-radius:6px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; min-height:30px;" title="Adjust activity sliders, values, and experiment controls">
            🎛️ Lab Controls
          </button>

          <button type="button" id="player-btn-ai-tutor" style="padding:5px 11px; border-radius:6px; background:#1e293b; color:#c084fc; border:1px solid #9333ea; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; min-height:30px;" title="Ask your on-device study tutor for hints, worked steps, and explanations">
            🤖 Ask Nano
          </button>

          <button type="button" id="player-btn-more-tools" aria-expanded="false" aria-controls="player-more-tools-tray" style="padding:5px 11px; border-radius:6px; background:#0f172a; color:#e2e8f0; border:1px solid #475569; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; min-height:30px;" title="Open authoring, stage tools, export, and teacher tools">
            ⋯ More Tools ▾
          </button>
        </div>
      </div>

      <!-- Collapsible Secondary & Authoring Tools Tray (keeps default desktop chrome strictly 2 tiers) -->
      <div id="player-more-tools-tray" class="lumina-more-tools-tray" hidden>
        <div class="lumina-more-tools-group">
          <span class="lumina-more-tools-label">Stage</span>
          <button type="button" id="player-btn-stage-params" class="lumina-tray-btn" title="Expand or collapse the cartridge Parameters inspector rail">
            ⚡ Parameters
          </button>
          <button type="button" id="player-btn-stage-marker" class="lumina-tray-btn" title="Toggle Smartboard Whiteboard Pen &amp; Marker (W)">
            🖊️ Marker
          </button>
          <button type="button" id="player-btn-stage-step" class="lumina-tray-btn" title="Toggle Clicker / Step-by-Step Lesson Mode (S)">
            👣 Step Mode
          </button>
          <button type="button" id="player-btn-stage-studio" class="lumina-tray-btn" title="Toggle Studio &amp; Broadcast Controls (OBS, P2P Mesh, Inspector, Export)">
            🎛️ Studio Tools
          </button>
        </div>

        <div class="lumina-more-tools-group">
          <span class="lumina-more-tools-label">Author &amp; Export</span>
          <button type="button" id="player-btn-remix-code" class="lumina-tray-btn" style="color:#86efac; border-color:#16a34a;" title="Open Code &amp; Remix Studio: inspect SVG shapes, edit AST/SlideScript, auto-match IDs, and Save As a new file">
            💻 Remix &amp; Code
          </button>
          <button type="button" id="player-btn-film-studio" class="lumina-tray-btn" style="color:#38bdf8; border-color:#0284c7;" title="Open Film Overlay Studio: stamp synchronized pure-SVG callouts, subtitles/BSL cues &amp; quiz checkpoints onto MP4/WebM video">
            🎬 Film Studio
          </button>
          <button type="button" id="player-btn-log-csv" class="lumina-tray-btn" style="color:#38bdf8; border-color:#0284c7;" title="Save your lab results table to your local Jotter • Shift+Click to download as CSV">
            📊 Save Results to Jotter
          </button>
          <button type="button" id="player-btn-lab-sheet" class="lumina-tray-btn" style="color:#fde68a; border-color:#d97706;" title="Generate an offline A4 Lab Sheet, Wiring Manual &amp; Answer Key from AST source and print or save as PDF">
            📄 Lab Sheet / PDF
          </button>
          <button type="button" id="player-btn-share-state" class="lumina-tray-btn" style="color:#7dd3fc; border-color:#0284c7;" title="Share this exact board position or lab setup via compact URL hash and offline QR code">
            🔗 Share State
          </button>
        </div>

        <div class="lumina-more-tools-group">
          <span class="lumina-more-tools-label">Teacher</span>
          <button type="button" id="player-btn-teacher-tools" aria-expanded="false" class="lumina-tray-btn" style="background:#0f172a; color:#cbd5e1; border-color:#334155;" title="Show or hide teacher &amp; technical authoring tools">
            🧰 Teacher Tools ▾
          </button>

          <div id="player-teacher-tools-group" style="display:none; align-items:center; gap:6px; flex-wrap:wrap; padding-left:6px; border-left:1px solid #334155;">
            <button type="button" id="player-btn-open" aria-expanded="false" class="lumina-tray-btn" style="color:#38bdf8; border-color:#0284c7;" title="Import any teaching object (.astbs, .astb, .ast, .svg, EPUB .epub, BBC Micro .ssd/.dsd/.bas, Video .mp4/.webm, Flash .swf, PICO-8 .p8/.p8.png, or .json) — auto-detected offline">
              📥 Import Any Lab
            </button>
            <input type="file" id="media-player-file-input" accept=".astbs,.astb,.ast,.ast.svg,.svg,.epub,.ssd,.dsd,.bas,.bbc,.mp4,.webm,.swf,.p8,.p8.png,.png,.json" multiple style="display:none;" />

            <button type="button" id="player-btn-embed" class="lumina-tray-btn" style="color:#34d399; border-color:#059669;" title="Get Responsive LMS Embed Snippet (Canvas, Moodle, Google Classroom)">
              🔗 Embed in Class
            </button>

            <button type="button" id="player-btn-export-airgap" class="lumina-tray-btn" style="color:#fde047; border-color:#ca8a04;" title="Save a standalone single-file HTML lesson that runs completely offline">
              💾 Offline HTML
            </button>

            <button type="button" id="player-btn-diagnostics" class="lumina-tray-btn" style="color:#4ade80; border-color:#16a34a;" title="Inspect Engine Telemetry, FPS, 16.6ms Budget &amp; Vector HUD">
              ⚡ Diagnostics
            </button>
          </div>
        </div>
      </div>

      <!-- In-Page Drawer & Modal Mount Point -->
      <div id="player-drawer-mount-point" style="display:none;"></div>

      <!-- Live Stage iFrame -->
      <div id="player-iframe-wrapper">
        <iframe
          id="ast-player-iframe"
          src="${safePlayerSrc}"
          style="width:100%; height:100%; border:none; display:block;"
          allow="autoplay; fullscreen"
          title="Lumina Interactive Vector Stage">
        </iframe>
        <button
          type="button"
          id="player-exit-stage-only"
          aria-label="Exit Stage Only mode and show menus"
          title="Exit Stage Only mode and show menus (Esc or Shift+H)">
          ✕ Show Menus
        </button>
        <div id="player-drop-overlay" style="display:none; position:absolute; inset:0; background:rgba(15,23,42,0.88); border:3px dashed #38bdf8; pointer-events:none; align-items:center; justify-content:center; flex-direction:column; gap:8px; color:#f8fafc; text-align:center; padding:24px; z-index:20;">
          <div style="font-size:1.15rem; font-weight:800;">📥 Drop Any Lab or Subject Pack</div>
          <div style="font-size:0.8rem; color:#bae6fd;">Auto-detects .astbs packs, .astb/.ast/.svg, EPUB books (.epub), BBC Micro (.ssd/.dsd/.bas), Video, Flash (.swf), PICO-8 (.p8.png) &amp; .json offline</div>
        </div>
      </div>

      <!-- Docked Run-to-Convert Flash Distiller Strip -->
      <div id="player-swf-distiller-strip" style="display:none;"></div>
    </div>

    <!-- Catholic Sanctuary Linkage Banner -->
    <div id="catholic-sanctuary-banner" style="display:${isStageOpen && isCatholicPreset(meta) ? 'flex' : 'none'}; background:linear-gradient(90deg, #1e1b4b 0%, #0f172a 100%); border:1.5px solid #ca8a04; border-radius:10px; padding:10px 16px; margin-bottom:1.5rem; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; color:#ffffff; box-shadow:0 4px 14px rgba(202,138,4,0.15);">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:1.3rem;">✝️</span>
        <div>
          <span style="font-size:0.86rem; color:#fde047; font-weight:800;">Catholic Sanctuary Pack:</span>
          <span style="font-size:0.82rem; color:#cbd5e1; margin-left:4px;">This simulation is part of the pre-loaded Catholic faith formation and sacred liturgical curriculum pack.</span>
        </div>
      </div>
      <a href="${safeBase}catholic-life?tab=altar-anatomy" style="padding:5px 12px; border-radius:6px; background:#ca8a04; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem;">
        Open High Altar &amp; Latin Chapel &rarr;
      </a>
    </div>

    <!-- Interactive Labs Grid Launcher & Multi-Facet Filter -->
    <section id="labs-catalog-section" style="display:${isStageOpen ? 'none' : 'block'}; background:var(--stj-surface, #ffffff); border:1px solid var(--stj-border, #e2e8f0); border-radius:14px; padding:1.35rem; margin-bottom:1.75rem; box-shadow:var(--stj-shadow-sm);">
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <h1 style="margin:0; font-size:1.35rem; font-weight:800; color:var(--stj-text, #0f172a); letter-spacing:-0.015em;">Lumina Player</h1>
            <span style="font-size:0.76rem; font-weight:700; color:var(--stj-primary, #0369a1);">Bring your media to life, your way.</span>
          </div>
          <p id="catalog-results-summary" style="margin:3px 0 0; max-width:var(--stj-measure-wide, 74ch); font-size:0.84rem; color:var(--stj-text-muted, #475569); font-variant-numeric:tabular-nums;">
            Explore the pre-loaded educational sample set below, or drop/import your own SVG, EPUB book (.epub), BBC Micro (.ssd/.bas), video, Flash (.swf), or PICO-8 (.p8.png) media
          </p>
        </div>

        <div class="player-catalog-controls" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <input
            type="search"
            id="cartridge-search-input"
            class="player-catalog-search"
            aria-label="Search interactive labs and lessons"
            placeholder="Search by title, topic, stage, or ID (e.g. titration, altar, ks2)..."
            style="padding:7px 12px; border-radius:8px; border:1px solid var(--stj-border, #cbd5e1); font-size:0.84rem; min-width:260px; color:var(--stj-text, #0f172a); background:var(--stj-surface, #ffffff);"
          />
          <select id="stage-filter-select" aria-label="Filter by Key Stage" style="padding:7px 10px; border-radius:8px; border:1px solid var(--stj-border, #cbd5e1); font-size:0.82rem; font-weight:600; color:var(--stj-text, #334155); background:var(--stj-canvas, #f8fafc); cursor:pointer;">
            <option value="All">All Key Stages</option>
            <option value="KS1">EYFS &amp; KS1</option>
            <option value="KS2">Key Stage 2</option>
            <option value="KS3">Key Stage 3</option>
            <option value="KS4">KS4 / GCSE &amp; A-Level</option>
          </select>
          <button type="button" id="launcher-btn-import" aria-expanded="false" style="padding:7px 14px; border-radius:8px; border:1px solid var(--stj-primary-solid, #0369a1); background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;" title="Import any local lab, book, or retro media (.astb, .ast, .svg, EPUB .epub, BBC Micro .ssd/.dsd/.bas, Flash .swf, PICO-8 .p8/.p8.png, or .json) — auto-detected offline">
            📥 Import Any Lab
          </button>
          <button type="button" id="btn-clear-catalog-filters" style="display:none; padding:7px 12px; border-radius:8px; border:1px solid var(--stj-border, #cbd5e1); background:var(--stj-surface, #ffffff); color:var(--stj-text-muted, #475569); font-size:0.8rem; font-weight:600; cursor:pointer; white-space:nowrap;">
            Reset Filters
          </button>
        </div>
      </div>

      <!-- On-Demand Unified Multi-Format Importer Panel (Launcher Mode) -->
      <div id="launcher-swf-mount-point" style="display:none; background:var(--lumina-surface, #0f172a); border:1px solid var(--lumina-border-strong, #334155); border-radius:12px; padding:16px; margin-bottom:14px; color:var(--lumina-text, #f8fafc);"></div>

      <!-- Subject Tabs -->
      <div style="display:flex; gap:4px; flex-wrap:wrap; padding:4px; background:var(--stj-surface-alt, #f1f5f9); border-radius:10px; margin-bottom:10px;" id="subject-filter-buttons">
        ${([
          { id: 'All', label: 'All Labs' },
          { id: 'Games', label: '🎮 Educational Games' },
          { id: 'Science', label: 'Science' },
          { id: 'Maths', label: 'Mathematics' },
          { id: 'Catholic', label: 'Catholic Faith' },
          { id: 'English', label: 'English & Phonics' },
          { id: 'Computing', label: 'Computing & D&T' },
          { id: 'Languages', label: 'Languages & BSL' },
          { id: 'Geography', label: 'Geography' },
        ] as { id: SubjectFilterId; label: string }[]).map((cat) => {
          const count = cat.id === 'All'
            ? CORE_PLAYABLE_LABS.length
            : cat.id === 'Games'
              ? CORE_PLAYABLE_LABS.filter((p) => isEducationalGame(p)).length
              : CORE_PLAYABLE_LABS.filter((p) => getNormalizedSubject(p) === cat.id).length;
          const isAct = cat.id === activeSubject;
          return `
            <button type="button" class="cat-pill-btn" data-cat="${cat.id}" style="padding:6px 12px; border-radius:7px; font-size:0.8rem; font-weight:700; cursor:pointer; border:none; white-space:nowrap; font-variant-numeric:tabular-nums; background:${isAct ? '#ffffff' : 'transparent'}; color:${isAct ? '#0f172a' : '#475569'}; box-shadow:${isAct ? '0 1px 3px rgba(15,23,42,0.1)' : 'none'};">
              ${cat.label} <span style="opacity:0.65; font-weight:600;">(${count})</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Format & Scope Bar -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;" id="format-filter-buttons">
          <span style="font-size:0.76rem; font-weight:700; color:#64748b; margin-right:2px;">Format:</span>
          ${([
            { id: 'All', label: 'All Formats' },
            { id: 'Sim', label: 'Interactive Labs (Sim)' },
            { id: 'Slide', label: 'Guided Lessons (Slide)' },
            { id: 'App', label: 'Games & Studios (App)' },
            { id: 'Film', label: 'Films' },
            { id: '3D', label: '3D Models' },
          ] as { id: FormatFilterId; label: string }[]).map((fmt) => {
            const isAct = fmt.id === activeFormat;
            return `
              <button type="button" class="format-filter-btn" data-format="${fmt.id}" style="padding:4px 10px; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap; border:1px solid ${isAct ? '#0284c7' : '#e2e8f0'}; background:${isAct ? '#e0f2fe' : '#f8fafc'}; color:${isAct ? '#0369a1' : '#475569'};">
                ${fmt.label}
              </button>
            `;
          }).join('')}
        </div>

        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.78rem; color:#475569; font-weight:600; cursor:pointer; user-select:none;" title="Recall data packs belong primarily in Practice Lab and Revision Suite">
          <input type="checkbox" id="toggle-include-nonmedia" style="cursor:pointer; accent-color:#0284c7;" />
          <span>Include recall data packs, benchmarks &amp; docs (${HIDDEN_EXTRAS_COUNT})</span>
        </label>
      </div>

      <!-- Recent Quick-Switch Strip -->
      <div id="recent-labs-strip" style="display:none; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px; font-size:0.78rem;"></div>

      <!-- Subject Breakdown Grid Container (Full-page launcher grouped by curriculum subject) -->
      <div id="cartridges-grid" style="display:flex; flex-direction:column; gap:18px;">
      </div>
    </section>

    <!-- Classroom Offline Guarantee Card -->
    <div id="player-offline-guarantee-card" style="background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:1.25rem 1.5rem; color:#cbd5e1; font-size:0.85rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:1.5rem;">🏫</span>
        <div>
          <strong style="color:#38bdf8; display:block;">100% Offline Classroom Lab</strong>
          <span>Works without internet, saves results privately to your device, and includes British Sign Language &amp; smartboard annotation.</span>
        </div>
      </div>
      <div style="display:flex; gap:8px;">
        <a href="${safeBase}news" style="padding:6px 12px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#f8fafc; font-size:0.78rem; font-weight:700; text-decoration:none;">Portal Updates &amp; Notes &rarr;</a>
      </div>
    </div>
  `;
}
