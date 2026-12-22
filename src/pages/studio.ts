// src/pages/studio.ts
/**
 * Lumina Cartridge Studio v1 — Zero-Code Visual Authoring Workspace
 *
 * Lazy-loaded on `/studio` (0 bytes added to initial SPA boot shell).
 * Wraps all 7 deterministic zero-JS skill compilers (`skillCartridgeCompilers.ts`)
 * with live Lumina Player preview, live BSL avatar signing test, clickable hotspot
 * pin placement, offline plain-notes auto-fill, and 1-click Vault / .astb /
 * standalone offline .html / Embed / A4 PDF export.
 */
import { getBaseUrl } from '../utils/url';
import { navigate } from '../router';
import type {
  NanoGuideMode,
  NanoGuideResult,
  NanoHardwareStatus,
  NanoProposalItem,
} from '../services/studioNanoGuide';
import {
  compileAnySkillCartridge,
  layoutCrosswordGrid,
  parseQuickCrosswordLines,
  parseInteractiveMapCsv,
  inspectByoSvgRegions,
  buildRegionsFromByoSvg,
  mergeCsvIntoSvgRegions,
  sanitizeAndFrameCustomSvg,
  type AnySkillCartridgeSpec,
  type SkillCartridgeKind,
  type CompiledSkillCartridge,
  type SlideDeckCartridgeSpec,
  type HotspotDiagramCartridgeSpec,
  type ScenarioQuizCartridgeSpec,
  type CrosswordCartridgeSpec,
  type DragMatchCartridgeSpec,
  type StorybookCartridgeSpec,
  type InteractiveMapCartridgeSpec,
  type InteractiveMapRegionInput,
  type DetectedSvgRegion,
} from '../services/skillCartridgeCompilers';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../utils/astBytecode';
import { downloadAstbBinary } from '../services/localCartridgeBuilder';
import { createCustomCartridge, initCartridgeVault } from '../services/cartridgeStore';
import {
  getBslEnabled,
  setBslEnabled,
  toggleBsl,
  subscribeBsl,
  broadcastBslSpeech,
} from '../services/bslGlobalStore';
import {
  STUDIO_TEMPLATES,
  createDefaultPreset,
  parsePlainNotesIntoSpec,
} from '../data/studioPresets';
import {
  PRIMITIVE_CATALOG,
  PRIMITIVE_KITS,
  getPrimitiveDescriptor,
  type PrimitiveKind,
  type StagePrimitiveSpec,
} from '../data/primitiveCatalogue';

const STUDIO_DRAFTS_KEY = 'lumina_studio_drafts_v1';

interface SavedStudioDraft {
  id: string;
  savedAt: string;
  spec: AnySkillCartridgeSpec;
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadStudioDrafts(): SavedStudioDraft[] {
  try {
    const raw = localStorage.getItem(STUDIO_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStudioDraft(id: string, spec: AnySkillCartridgeSpec): SavedStudioDraft[] {
  const existing = loadStudioDrafts().filter((d) => d.id !== id);
  const next: SavedStudioDraft[] = [
    { id, savedAt: new Date().toISOString(), spec: JSON.parse(JSON.stringify(spec)) },
    ...existing,
  ].slice(0, 24);
  try {
    localStorage.setItem(STUDIO_DRAFTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

function extractBslSampleSpeech(spec: AnySkillCartridgeSpec): string {
  switch (spec.kind) {
    case 'slide-deck': {
      const first = spec.slides[0];
      return first ? `${spec.title}. ${first.heading}. ${first.notes || first.bullets.join(' ')}` : spec.title;
    }
    case 'hotspot-diagram': {
      const first = spec.pins[0];
      return first ? `${spec.title}. ${first.label}. ${first.detail}` : spec.title;
    }
    case 'scenario-quiz': {
      const first = spec.questions[0];
      return first ? `${spec.title}. ${first.situation}` : spec.title;
    }
    case 'drag-bucket':
    case 'drag-order':
      return `${spec.title}. ${spec.subtitle || 'Sort each card into the matching target.'}`;
    case 'crossword': {
      const first = spec.words[0];
      return first ? `${spec.title}. First clue: ${first.clue}` : spec.title;
    }
    case 'storybook': {
      const first = spec.pages[0];
      return first ? `${spec.title}. ${first.text}` : spec.title;
    }
    case 'interactive-map': {
      const first = spec.regions[0];
      return first
        ? `${spec.title}. ${first.name}${first.capital ? `, ${first.capital}` : ''}. ${first.fact || ''}`
        : spec.title;
    }
  }
}

function cartridgeTypeForKind(kind: SkillCartridgeKind): 'Sim' | 'Slide' | 'App' {
  if (kind === 'slide-deck' || kind === 'storybook') return 'Slide';
  return 'App';
}

export function renderStudioPage(): HTMLElement {
  const base = getBaseUrl();
  const root = document.createElement('div');
  root.className = 'studio-page';

  // Read optional initial template from query string (?template=hotspot-diagram)
  const params = new URLSearchParams(window.location.search);
  const requestedKind = params.get('template') as SkillCartridgeKind | null;
  const validKinds = new Set<SkillCartridgeKind>(STUDIO_TEMPLATES.map((t) => t.kind));
  let activeKind: SkillCartridgeKind =
    requestedKind && validKinds.has(requestedKind) ? requestedKind : 'slide-deck';

  // Per-template in-memory working specs so switching tabs doesn't lose unsaved edits
  const specCache = new Map<SkillCartridgeKind, AnySkillCartridgeSpec>();
  let currentSpec: AnySkillCartridgeSpec = createDefaultPreset(activeKind);
  specCache.set(activeKind, currentSpec);

  let activeHotspotIndex = 0;
  let activeZoneIndex = 0;
  let compiled: CompiledSkillCartridge | null = null;
  let compiledBytes: Uint8Array | null = null;
  let iframeReady = false;
  let compileTimer: number | null = null;
  let notesOpen = false;
  let nanoOpen = false;
  let shapesOpen = false;
  let embedOpen = false;
  let visualStageOpen = false;
  let nanoGuideMod: typeof import('../services/studioNanoGuide') | null = null;
  let nanoHwStatus: NanoHardwareStatus | null = null;
  let nanoMode: NanoGuideMode = 'enrich';
  let nanoRunning = false;
  let nanoAbortController: AbortController | null = null;
  let nanoProposals: NanoProposalItem[] = [];
  let nanoLastResult: NanoGuideResult | null = null;
  const nanoApprovedIds = new Set<string>();
  let stageAstOverride: string | null = null;
  let stageSvgOverride: string | null = null;
  let lastSavedVaultId: string | null = null;
  let savedPreSvgMapRegions: InteractiveMapRegionInput[] | null = null;
  let mapSvgSearch = '';
  let mapSvgFilter: 'all' | 'active' | 'excluded' | 'raw' = 'all';
  let mapSelectedRegionIdx: number | null = null;
  const expandedMapPointRows = new Set<number>();

  void initCartridgeVault().catch(() => {});

  // Build static outer chrome once; dynamic sections re-render cleanly inside dedicated slots
  root.innerHTML = `
    <header class="studio-header">
      <div class="studio-header-main">
        <div class="studio-breadcrumb">
          <span>WWWebucation</span>
          <span aria-hidden="true">/</span>
          <span>Lumina Studio</span>
          <span aria-hidden="true">·</span>
          <span id="studio-live-metrics" class="studio-metrics-text">Compiling…</span>
        </div>
        <h1>Lumina Cartridge Studio</h1>
        <p class="studio-subtitle">
          Author interactive, offline-first vector cartridges in plain forms—compile to kilobytes, test live with the procedural BSL avatar, and export anywhere.
        </p>
      </div>
      <div class="studio-header-actions">
        <label class="studio-draft-picker-wrap">
          <span class="sr-only">Load saved studio draft</span>
          <select id="studio-draft-select" class="studio-select" aria-label="Load saved studio draft">
            <option value="">Saved Drafts…</option>
          </select>
        </label>
        <button type="button" id="studio-btn-save-top" class="studio-btn studio-btn-primary">
          Save to Vault
        </button>
      </div>
    </header>

    <nav class="studio-template-bar" aria-label="Cartridge templates">
      <div class="studio-template-tabs" role="tablist" id="studio-template-tabs"></div>
      <div class="studio-template-meta" id="studio-template-summary"></div>
    </nav>

    <div class="studio-workspace">
      <section class="studio-editor-pane" aria-label="Cartridge editor">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>1. Author Content</h2>
            <span class="studio-pane-hint" id="studio-editor-stats">Live deterministic compiler</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-toggle-nano" class="studio-btn studio-btn-nano" aria-expanded="false">
              Guide Me, Nano
            </button>
            <button type="button" id="studio-btn-toggle-shapes" class="studio-btn studio-btn-ghost" aria-expanded="false">
              Shared Shapes (19)
            </button>
            <button type="button" id="studio-btn-toggle-notes" class="studio-btn studio-btn-ghost" aria-expanded="false">
              Paste Plain Notes
            </button>
            <button type="button" id="studio-btn-sample" class="studio-btn studio-btn-ghost">
              Reset Sample
            </button>
          </div>
        </div>

        <div id="studio-shapes-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Shared Empty Vector Primitives (19 Shapes)</strong>
              <span class="studio-pane-hint" style="display:block;">Stamp crisp lab glassware, dials, planets, atoms, playing cards, coins &amp; UI shells in 1 line each (0 KB initial boot).</span>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" id="studio-shapes-clear" class="studio-mini-btn studio-mini-danger">Clear Shapes</button>
              <button type="button" id="studio-btn-close-shapes" class="studio-mini-btn">Close</button>
            </div>
          </div>
          <div id="studio-shapes-body"></div>
        </div>

        <div id="studio-nano-panel" class="studio-notes-panel studio-nano-panel" hidden>
          <div class="studio-nano-head">
            <div>
              <strong>Guide Me, Nano · On-Device Co-Author</strong>
              <span class="studio-pane-hint" style="display:block;">
                100% local Chrome Gemini Nano — suggests edits in small batches; nothing changes until you review and approve.
              </span>
            </div>
            <button type="button" id="studio-btn-close-nano" class="studio-mini-btn">Close</button>
          </div>

          <div id="studio-nano-hw-status" class="studio-nano-status" role="status" aria-live="polite">
            Checking on-device Gemini Nano availability…
          </div>

          <div class="studio-nano-modes" role="group" aria-label="Nano guidance mode">
            <button type="button" id="studio-nano-mode-enrich" class="studio-mini-btn is-active" aria-pressed="true">
              Fill &amp; Correct Current
            </button>
            <button type="button" id="studio-nano-mode-draft" class="studio-mini-btn" aria-pressed="false">
              Draft from Topic / Notes
            </button>
          </div>

          <label for="studio-nano-prompt" class="studio-label" id="studio-nano-prompt-label">
            Optional instructions or topic notes for Nano
          </label>
          <textarea id="studio-nano-prompt" class="studio-textarea" rows="3" placeholder="Optional guidance for Gemini Nano…"></textarea>

          <div class="studio-notes-actions studio-nano-actions">
            <button type="button" id="studio-nano-run" class="studio-btn studio-btn-primary">
              Ask Nano for Suggestions
            </button>
            <button type="button" id="studio-nano-stop" class="studio-btn studio-btn-ghost" hidden>
              Stop
            </button>
            <button type="button" id="studio-nano-recheck" class="studio-btn studio-btn-ghost" hidden>
              Re-check Nano
            </button>
            <span id="studio-nano-progress" class="studio-pane-hint" role="status" aria-live="polite"></span>
          </div>

          <div id="studio-nano-review" class="studio-nano-review" hidden></div>
        </div>

        <div id="studio-notes-panel" class="studio-notes-panel" hidden>
          <label for="studio-notes-input" class="studio-label">
            Paste plain notes, bullet points, or <code>Term: Definition</code> lines (100% offline parser)
          </label>
          <textarea id="studio-notes-input" class="studio-textarea" rows="5" placeholder="# Fire Safety Induction&#10;- Raise the alarm at the nearest red call point&#10;- Evacuate via the signed green escape route&#10;- Report immediately to Assembly Point B"></textarea>
          <div class="studio-notes-actions">
            <button type="button" id="studio-btn-apply-notes" class="studio-btn studio-btn-primary">
              Fill Form from Notes
            </button>
            <button type="button" id="studio-btn-cancel-notes" class="studio-btn studio-btn-ghost">
              Close
            </button>
          </div>
        </div>

        <div id="studio-form-host" class="studio-form-host"></div>

        <div class="studio-editor-footer">
          <button type="button" id="studio-btn-code-studio" class="studio-btn studio-btn-ghost">
            Open in Code Studio (.svg / .ast)
          </button>
          <span id="studio-status-line" class="studio-status-line" role="status" aria-live="polite"></span>
        </div>
      </section>

      <aside class="studio-preview-pane" aria-label="Live Lumina preview and export">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>2. Live Lumina Preview</h2>
            <span id="studio-size-readout" class="studio-metrics-text">0.0 KB .astb</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-visual-stage" class="studio-btn studio-btn-primary" aria-pressed="false" title="Drag-and-drop shape & motion primitives directly on the live SVG stage">
              Visual Stage
            </button>
            <button type="button" id="studio-btn-motion-sandbox" class="studio-btn studio-btn-ghost" title="Load a ready-made :use-shape + :use-motion sandbox directly in Visual Stage">
              Motion Sandbox
            </button>
            <button type="button" id="studio-btn-ast-dock" class="studio-btn studio-btn-ghost" hidden title="Open Hybrid AST Editor & Nano Co-Pilot inside stage">
              AST &amp; Nano
            </button>
            <button type="button" id="studio-btn-bsl" class="studio-btn studio-btn-ghost" aria-pressed="${String(getBslEnabled())}">
              ${getBslEnabled() ? 'BSL Signing: On' : 'Test BSL Avatar'}
            </button>
            <button type="button" id="studio-btn-reload" class="studio-btn studio-btn-ghost">
              Reload
            </button>
          </div>
        </div>

        <div class="studio-stage-frame">
          <iframe
            id="studio-player-iframe"
            title="Live Lumina Cartridge Preview"
            src="${esc(base)}player.html?preset=welcome&embed=1"
            class="studio-iframe"
            allow="autoplay; fullscreen"
          ></iframe>
        </div>

        <div class="studio-publish-panel">
          <div class="studio-publish-header">
            <h3>3. Publish &amp; Export</h3>
            <span class="studio-pane-hint">100% client-side · 0 cloud dependencies</span>
          </div>
          <div class="studio-export-grid">
            <button type="button" id="studio-exp-vault" class="studio-btn studio-btn-primary">
              Save to Vault
            </button>
            <button type="button" id="studio-exp-astb" class="studio-btn studio-btn-secondary">
              Download .astb
            </button>
            <button type="button" id="studio-exp-html" class="studio-btn studio-btn-secondary">
              Offline .html
            </button>
            <button type="button" id="studio-exp-embed" class="studio-btn studio-btn-secondary">
              Embed Snippet
            </button>
            <button type="button" id="studio-exp-pdf" class="studio-btn studio-btn-secondary">
              A4 PDF Handout
            </button>
            <button type="button" id="studio-exp-open-player" class="studio-btn studio-btn-ghost">
              Open in Player
            </button>
          </div>
          <div id="studio-export-feedback" class="studio-export-feedback" role="status" aria-live="polite"></div>

          <div id="studio-embed-panel" class="studio-embed-panel" hidden>
            <div class="studio-embed-head">
              <strong>Drop-in Web Component &amp; LMS Iframe</strong>
              <button type="button" id="studio-btn-copy-embed" class="studio-btn studio-btn-ghost">
                Copy Snippet
              </button>
            </div>
            <pre id="studio-embed-code" class="studio-code-block"></pre>
          </div>
        </div>
      </aside>
    </div>
  `;

  const templateTabsEl = root.querySelector<HTMLDivElement>('#studio-template-tabs')!;
  const templateSummaryEl = root.querySelector<HTMLDivElement>('#studio-template-summary')!;
  const formHostEl = root.querySelector<HTMLDivElement>('#studio-form-host')!;
  const liveMetricsEl = root.querySelector<HTMLSpanElement>('#studio-live-metrics')!;
  const editorStatsEl = root.querySelector<HTMLSpanElement>('#studio-editor-stats')!;
  const sizeReadoutEl = root.querySelector<HTMLSpanElement>('#studio-size-readout')!;
  const statusLineEl = root.querySelector<HTMLSpanElement>('#studio-status-line')!;
  const exportFeedbackEl = root.querySelector<HTMLDivElement>('#studio-export-feedback')!;
  const draftSelectEl = root.querySelector<HTMLSelectElement>('#studio-draft-select')!;
  const iframeEl = root.querySelector<HTMLIFrameElement>('#studio-player-iframe')!;
  const bslBtn = root.querySelector<HTMLButtonElement>('#studio-btn-bsl')!;
  const notesPanel = root.querySelector<HTMLDivElement>('#studio-notes-panel')!;
  const notesToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-notes')!;
  const notesTextarea = root.querySelector<HTMLTextAreaElement>('#studio-notes-input')!;
  const nanoPanel = root.querySelector<HTMLDivElement>('#studio-nano-panel')!;
  const nanoToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-nano')!;
  const nanoHwStatusEl = root.querySelector<HTMLDivElement>('#studio-nano-hw-status')!;
  const nanoModeEnrichBtn = root.querySelector<HTMLButtonElement>('#studio-nano-mode-enrich')!;
  const nanoModeDraftBtn = root.querySelector<HTMLButtonElement>('#studio-nano-mode-draft')!;
  const nanoPromptLabelEl = root.querySelector<HTMLLabelElement>('#studio-nano-prompt-label')!;
  const nanoPromptEl = root.querySelector<HTMLTextAreaElement>('#studio-nano-prompt')!;
  const nanoRunBtn = root.querySelector<HTMLButtonElement>('#studio-nano-run')!;
  const nanoStopBtn = root.querySelector<HTMLButtonElement>('#studio-nano-stop')!;
  const nanoRecheckBtn = root.querySelector<HTMLButtonElement>('#studio-nano-recheck')!;
  const nanoProgressEl = root.querySelector<HTMLSpanElement>('#studio-nano-progress')!;
  const nanoReviewEl = root.querySelector<HTMLDivElement>('#studio-nano-review')!;
  const shapesPanel = root.querySelector<HTMLDivElement>('#studio-shapes-panel')!;
  const shapesToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-shapes')!;
  const shapesBodyEl = root.querySelector<HTMLDivElement>('#studio-shapes-body')!;
  const embedPanel = root.querySelector<HTMLDivElement>('#studio-embed-panel')!;
  const embedCodeEl = root.querySelector<HTMLPreElement>('#studio-embed-code')!;
  const workspaceEl = root.querySelector<HTMLDivElement>('.studio-workspace')!;
  const visualStageBtn = root.querySelector<HTMLButtonElement>('#studio-btn-visual-stage')!;
  const motionSandboxBtn = root.querySelector<HTMLButtonElement>('#studio-btn-motion-sandbox')!;
  const astDockBtn = root.querySelector<HTMLButtonElement>('#studio-btn-ast-dock')!;

  function setVisualStageWorkspace(enabled: boolean, notifyIframe = true) {
    visualStageOpen = Boolean(enabled);
    workspaceEl.classList.toggle('is-visual-stage', visualStageOpen);
    visualStageBtn.setAttribute('aria-pressed', String(visualStageOpen));
    visualStageBtn.textContent = visualStageOpen ? 'Exit Visual Stage' : 'Visual Stage';
    astDockBtn.hidden = !visualStageOpen;
    if (notifyIframe && iframeReady && iframeEl.contentWindow) {
      iframeEl.contentWindow.postMessage({ type: 'SET_VISUAL_STAGE_MODE', enabled: visualStageOpen }, '*');
    }
  }

  function specSupportsShapes(spec: AnySkillCartridgeSpec): spec is Exclude<AnySkillCartridgeSpec, InteractiveMapCartridgeSpec> {
    return spec.kind !== 'interactive-map';
  }

  function getCurrentShapes(): StagePrimitiveSpec[] {
    if (!specSupportsShapes(currentSpec)) return [];
    if (!Array.isArray(currentSpec.shapes)) currentSpec.shapes = [];
    return currentSpec.shapes;
  }

  function updateShapesButtonLabel() {
    if (!specSupportsShapes(currentSpec)) {
      shapesToggleBtn.hidden = true;
      shapesOpen = false;
      shapesPanel.hidden = true;
      shapesToggleBtn.setAttribute('aria-expanded', 'false');
      return;
    }
    shapesToggleBtn.hidden = false;
    const count = Array.isArray(currentSpec.shapes) ? currentSpec.shapes.length : 0;
    shapesToggleBtn.textContent = count > 0 ? `Shared Shapes (${count})` : 'Shared Shapes (19)';
  }

  function renderShapesPanel() {
    updateShapesButtonLabel();
    if (!specSupportsShapes(currentSpec)) return;
    const shapes = getCurrentShapes();

    const kitsHtml = PRIMITIVE_KITS.map(
      (k) => `
        <button type="button" class="studio-mini-btn" data-apply-kit="${esc(k.id)}" title="${esc(k.desc)}">
          + ${esc(k.label)}
        </button>`
    ).join('');

    const paletteHtml = PRIMITIVE_CATALOG.map(
      (p) => `
        <button type="button" class="studio-mini-btn" data-stamp-prim="${esc(p.kind)}" title="${esc(p.description)}" style="text-align:left;">
          ${esc(p.icon)} ${esc(p.label)}
        </button>`
    ).join('');

    const activeRowsHtml =
      shapes.length === 0
        ? `<p class="studio-pane-hint" style="margin:6px 0 0;">No custom shapes stamped yet. Click any kit or primitive above to add live vector components to this cartridge.</p>`
        : shapes
            .map((s, idx) => {
              const desc = getPrimitiveDescriptor(s.kind);
              const usesRadius = desc.origin === 'center' && s.kind !== 'arrow';
              const extraFieldHtml =
                s.kind === 'playing-card'
                  ? `<label class="studio-label" style="margin:0;">Rank<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="rank" data-sidx="${idx}" value="${esc(s.rank || 'A')}" /></label>
                     <label class="studio-label" style="margin:0;">Suit<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="2" data-shape-field="suit" data-sidx="${idx}" value="${esc(s.suit || '♥')}" /></label>`
                  : s.kind === 'coin' || s.kind === 'banknote'
                    ? `<label class="studio-label" style="margin:0;">Cur<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="currency" data-sidx="${idx}" value="${esc(s.currency || '')}" placeholder="£" /></label>
                       <label class="studio-label" style="margin:0;">Value<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="8" data-shape-field="value" data-sidx="${idx}" value="${esc(s.value || '')}" placeholder="10" /></label>`
                    : `<label class="studio-label" style="margin:0; grid-column:span 2;">Label<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="32" data-shape-field="label" data-sidx="${idx}" value="${esc(s.label || '')}" placeholder="Optional label" /></label>`;
              return `
                <div class="studio-item-block" style="padding:8px 10px; margin-top:6px;">
                  <div class="studio-item-bar" style="margin-bottom:6px;">
                    <span class="studio-item-index">${esc(desc.icon)} ${esc(desc.label)} <code>#${esc(s.id || `prim-${idx + 1}`)}</code></span>
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-del-shape="${idx}">Remove</button>
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); gap:6px; align-items:end;">
                    <label class="studio-label" style="margin:0;">X<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="780" data-shape-num="x" data-sidx="${idx}" value="${esc(s.x ?? 180)}" /></label>
                    <label class="studio-label" style="margin:0;">Y<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="460" data-shape-num="y" data-sidx="${idx}" value="${esc(s.y ?? 180)}" /></label>
                    ${
                      usesRadius
                        ? `<label class="studio-label" style="margin:0;">R<input class="studio-input" style="padding:4px 6px;" type="number" min="8" max="160" data-shape-num="r" data-sidx="${idx}" value="${esc(s.r ?? desc.defaults.r ?? 42)}" /></label>`
                        : `<label class="studio-label" style="margin:0;">W<input class="studio-input" style="padding:4px 6px;" type="number" min="20" max="720" data-shape-num="w" data-sidx="${idx}" value="${esc(s.w ?? desc.defaults.w ?? 120)}" /></label>
                           <label class="studio-label" style="margin:0;">H<input class="studio-input" style="padding:4px 6px;" type="number" min="16" max="380" data-shape-num="h" data-sidx="${idx}" value="${esc(s.h ?? desc.defaults.h ?? 80)}" /></label>`
                    }
                    <label class="studio-label" style="margin:0;">Stroke<input class="studio-input" style="padding:4px 6px;" type="text" data-shape-field="stroke" data-sidx="${idx}" value="${esc(s.stroke || '#38bdf8')}" /></label>
                    ${extraFieldHtml}
                  </div>
                </div>
              `;
            })
            .join('');

    shapesBodyEl.innerHTML = `
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">1-Click Scientific &amp; Theme Kits</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">${kitsHtml}</div>
      </div>
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">Stamp Individual Primitive (${PRIMITIVE_CATALOG.length})</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(126px, 1fr)); gap:5px;">${paletteHtml}</div>
      </div>
      <div>
        <div class="studio-label" style="margin-bottom:2px;">Stamped on Stage (${shapes.length} / 12)</div>
        ${activeRowsHtml}
      </div>
    `;

    shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-apply-kit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kit = PRIMITIVE_KITS.find((k) => k.id === btn.dataset.applyKit);
        if (!kit || !specSupportsShapes(currentSpec)) return;
        currentSpec.shapes = kit.shapes.map((s) => ({ ...s }));
        renderShapesPanel();
        compileNow(true);
        setStatus(`Stamped "${kit.label}" kit (${kit.shapes.length} shared primitives).`);
      });
    });

    shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-stamp-prim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.stampPrim as PrimitiveKind;
        const list = getCurrentShapes();
        if (list.length >= 12) {
          setStatus('Stage supports up to 12 custom stamped primitives.', true);
          return;
        }
        const desc = getPrimitiveDescriptor(kind);
        const offset = (list.length % 5) * 18;
        list.push({
          ...desc.defaults,
          kind,
          id: `prim-${kind}-${list.length + 1}`,
          x: Math.min(700, (desc.defaults.x ?? 180) + offset),
          y: Math.min(390, (desc.defaults.y ?? 180) + offset),
        });
        renderShapesPanel();
        compileNow(true);
        setStatus(`Stamped "${desc.label}" primitive onto stage.`);
      });
    });

    shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-del-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = getCurrentShapes();
        list.splice(Number(btn.dataset.delShape), 1);
        renderShapesPanel();
        compileNow(true);
      });
    });

    shapesBodyEl.querySelectorAll<HTMLInputElement>('[data-shape-num]').forEach((el) => {
      el.addEventListener('input', () => {
        const s = getCurrentShapes()[Number(el.dataset.sidx)];
        const field = el.dataset.shapeNum!;
        const v = Number(el.value);
        if (!s || !Number.isFinite(v)) return;
        (s as any)[field] = v;
        scheduleCompile();
      });
    });

    shapesBodyEl.querySelectorAll<HTMLInputElement>('[data-shape-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const s = getCurrentShapes()[Number(el.dataset.sidx)];
        const field = el.dataset.shapeField!;
        if (!s) return;
        (s as any)[field] = el.value;
        scheduleCompile();
      });
    });
  }

  function setStatus(msg: string, isError = false) {
    statusLineEl.textContent = msg;
    statusLineEl.classList.toggle('is-error', isError);
  }

  function setExportFeedback(msg: string, isError = false) {
    exportFeedbackEl.textContent = msg;
    exportFeedbackEl.classList.toggle('is-error', isError);
  }

  function populateDraftSelector() {
    const drafts = loadStudioDrafts();
    draftSelectEl.innerHTML =
      `<option value="">Saved Drafts (${drafts.length})</option>` +
      drafts
        .map(
          (d) =>
            `<option value="${esc(d.id)}">${esc(d.spec.title || d.id)} (${esc(d.spec.kind)})</option>`
        )
        .join('');
  }

  function updateEmbedSnippet() {
    if (!compiled) return;
    const hostOrigin =
      typeof window !== 'undefined' && window.location.origin !== 'null'
        ? `${window.location.origin}${base}`
        : 'https://josephbrewerton-oss.github.io/wwwebucation/';
    const slug = `${compiled.id}.astb`;
    embedCodeEl.textContent =
`<!-- 1. Drop-in Lumina Web Component (host ${slug} on GitHub Pages, SharePoint, or LMS) -->
<script src="${hostOrigin}player/ast-embed.js" defer></script>
<ast-player
  src="https://your-org.example/cartridges/${slug}"
  embed="1"
  theme="light"
  aspect="5/3">
</ast-player>

<!-- 2. Or direct chromeless iframe -->
<iframe
  src="${hostOrigin}player/index.html?src=https://your-org.example/cartridges/${slug}&embed=1"
  width="100%" height="520" style="border:0;border-radius:10px;"
  sandbox="allow-scripts allow-same-origin" loading="lazy">
</iframe>`;
  }

  function pushCompiledToIframe() {
    if (!compiled || !iframeReady || !iframeEl.contentWindow) return;
    iframeEl.contentWindow.postMessage(
      {
        type: 'LOAD_CARTRIDGE',
        cartridge: {
          id: compiled.id,
          title: compiled.title,
          stage: compiled.stage,
          svgMarkup: compiled.svgText,
          astSource: compiled.astText,
        },
        play: true,
      },
      '*'
    );
  }

  function applyCompiledBytesAndMetrics(astText: string, svgText: string, statsLabel?: string) {
    if (!compiled) return;
    compiled = { ...compiled, astText, svgText, ...(statsLabel ? { stats: statsLabel } : {}) };
    compiledBytes = compileAstTextToBytecode(astText, { svgMarkup: svgText });
    const kb = (compiledBytes.byteLength / 1024).toFixed(1);
    const savingsPct = Math.max(99.0, 100 - (compiledBytes.byteLength / (150 * 1024 * 1024)) * 100).toFixed(2);
    liveMetricsEl.textContent = `${kb} KB .astb · ${savingsPct}% smaller than 150 MB SCORM`;
    sizeReadoutEl.textContent = `${kb} KB .astb`;
    editorStatsEl.textContent = compiled.stats;
    setStatus('');
    updateEmbedSnippet();
  }

  function compileNow(pushToPlayer = true, preserveStageOverride = false) {
    try {
      if (preserveStageOverride && stageAstOverride && compiled) {
        applyCompiledBytesAndMetrics(stageAstOverride, stageSvgOverride || compiled.svgText);
        if (pushToPlayer) pushCompiledToIframe();
        return;
      }
      stageAstOverride = null;
      stageSvgOverride = null;
      compiled = compileAnySkillCartridge(currentSpec);
      applyCompiledBytesAndMetrics(compiled.astText, compiled.svgText);
      if (pushToPlayer) {
        pushCompiledToIframe();
      }
    } catch (err: any) {
      setStatus(`Compile issue: ${err?.message || 'Check form fields'}`, true);
    }
  }

  function scheduleCompile() {
    if (compileTimer !== null) window.clearTimeout(compileTimer);
    compileTimer = window.setTimeout(() => {
      compileTimer = null;
      compileNow(true);
    }, 240);
  }

  function saveCurrentToVault(): { id: string; kb: string } | null {
    compileNow(false, true);
    if (!compiled || !compiledBytes) return null;
    const created = createCustomCartridge({
      title: compiled.title,
      category: 'Lumina Studio',
      stage: compiled.stage,
      desc: `${compiled.stats} — Authored in Lumina Studio`,
      type: cartridgeTypeForKind(compiled.kind),
      svgMarkup: compiled.svgText,
      astSource: compiled.astText,
    });
    lastSavedVaultId = created.id;
    saveStudioDraft(created.id, currentSpec);
    populateDraftSelector();
    return { id: created.id, kb: (compiledBytes.byteLength / 1024).toFixed(1) };
  }

  // --- Render Template Switcher ---
  function renderTemplateBar() {
    templateTabsEl.innerHTML = STUDIO_TEMPLATES.map((t) => {
      const isActive = t.kind === activeKind;
      return `
        <button
          type="button"
          role="tab"
          aria-selected="${String(isActive)}"
          data-kind="${esc(t.kind)}"
          class="studio-tab-btn${isActive ? ' is-active' : ''}"
        >
          ${esc(t.shortLabel)}
        </button>
      `;
    }).join('');

    const activeMeta = STUDIO_TEMPLATES.find((t) => t.kind === activeKind)!;
    templateSummaryEl.innerHTML = `
      <strong>${esc(activeMeta.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${esc(activeMeta.summary)}</span>
    `;

    templateTabsEl.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextKind = btn.dataset.kind as SkillCartridgeKind;
        if (!nextKind || nextKind === activeKind) return;
        specCache.set(activeKind, currentSpec);
        activeKind = nextKind;
        currentSpec = specCache.get(nextKind) || createDefaultPreset(nextKind);
        specCache.set(nextKind, currentSpec);
        activeHotspotIndex = 0;
        clearNanoStagedProposals();
        if (nanoOpen) syncNanoTemplateHints();
        renderTemplateBar();
        renderShapesPanel();
        renderForm();
        compileNow(true);
      });
    });
  }

  // --- Guided Form Renderers for All 7 Deterministic Compilers ---
  function renderCommonMetadataHtml(extraFieldsHtml = ''): string {
    return `
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${esc(currentSpec.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${esc(currentSpec.stage)}" />
        </div>
        ${extraFieldsHtml}
      </div>
    `;
  }

  function bindCommonMetadata() {
    const titleEl = formHostEl.querySelector<HTMLInputElement>('#studio-field-title');
    const stageEl = formHostEl.querySelector<HTMLInputElement>('#studio-field-stage');
    titleEl?.addEventListener('input', () => {
      currentSpec.title = titleEl.value;
      scheduleCompile();
    });
    stageEl?.addEventListener('input', () => {
      currentSpec.stage = stageEl.value;
      scheduleCompile();
    });
  }

  function renderSlideDeckForm(spec: SlideDeckCartridgeSpec) {
    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml()}
      <div class="studio-section-head">
        <span>Slides (${spec.slides.length} / 6)</span>
        <button type="button" id="studio-add-slide" class="studio-btn studio-btn-ghost" ${spec.slides.length >= 6 ? 'disabled' : ''}>
          + Add Slide
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.slides
          .map(
            (sl, idx) => `
          <div class="studio-item-block" data-slide-idx="${idx}">
            <div class="studio-item-bar">
              <span class="studio-item-index">Slide ${idx + 1}</span>
              <div class="studio-item-actions">
                <button type="button" class="studio-mini-btn" data-move-slide="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move slide up">↑</button>
                <button type="button" class="studio-mini-btn" data-move-slide="${idx}" data-dir="1" ${idx === spec.slides.length - 1 ? 'disabled' : ''} aria-label="Move slide down">↓</button>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-slide="${idx}" ${spec.slides.length <= 1 ? 'disabled' : ''}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Heading</label>
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${idx}" value="${esc(sl.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${idx}" value="${esc(sl.badge || '')}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${idx}" value="${esc(sl.subtitle || '')}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${idx}">${esc((sl.bullets || []).join('\n'))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${idx}" value="${esc(sl.callout || '')}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${idx}" value="${esc(sl.notes || '')}" />
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-slide-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.dataset.idx);
        const field = el.dataset.slideField!;
        const sl = spec.slides[idx];
        if (!sl) return;
        if (field === 'bullets') {
          sl.bullets = el.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5);
        } else {
          (sl as any)[field] = el.value;
        }
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-slide')?.addEventListener('click', () => {
      if (spec.slides.length >= 6) return;
      spec.slides.push({
        badge: `SLIDE ${spec.slides.length + 1}`,
        heading: 'New Slide Heading',
        subtitle: 'Supporting summary line',
        bullets: ['First clear takeaway point', 'Second actionable step'],
        callout: 'Remember to verify before continuing.',
        notes: 'New slide narration for speech and BSL signing.',
      });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-move-slide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveSlide);
        const dir = Number(btn.dataset.dir);
        const target = idx + dir;
        if (target < 0 || target >= spec.slides.length) return;
        const [item] = spec.slides.splice(idx, 1);
        spec.slides.splice(target, 0, item);
        renderForm();
        compileNow(true);
      });
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-slide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.slides.length <= 1) return;
        spec.slides.splice(Number(btn.dataset.delSlide), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderHotspotForm(spec: HotspotDiagramCartridgeSpec) {
    if (activeHotspotIndex >= spec.pins.length) activeHotspotIndex = Math.max(0, spec.pins.length - 1);
    const motifOptions: Array<{ value: NonNullable<HotspotDiagramCartridgeSpec['motif']>; label: string }> = [
      { value: 'machinery', label: 'Industrial Machinery / Control Panel (Primitives)' },
      { value: 'chemistry', label: 'Chemistry Lab Bench (Beaker + Flask + Dial)' },
      { value: 'astronomy', label: 'Astronomy & Atomic Physics (Planet + Atom + Star)' },
      { value: 'finance', label: 'UK Money & Finance (Banknote + Coins + Card)' },
      { value: 'card-game', label: 'Playing Cards & Probability Table' },
      { value: 'safety', label: 'Safety & Hazard Inspection Zone' },
      { value: 'architecture', label: 'System Architecture / Floorplan' },
      { value: 'generic', label: 'Clean Neutral Schematic Grid (Primitives)' },
    ];
    const palette = ['#38bdf8', '#10b981', '#a78bfa', '#fb923c', '#f472b6', '#facc15'];

    const framedSvg =
      spec.customSvg && /<svg[\s>]/i.test(spec.customSvg)
        ? sanitizeAndFrameCustomSvg(spec.customSvg, {
            x: 26,
            y: 72,
            width: 430,
            height: 340,
            pad: 12,
            clipId: 'studio-hot-preview-clip',
            rx: 8,
          })
        : null;
    const hasCustomSvg = Boolean(framedSvg && framedSvg.hasContent);
    const svgStatusText = hasCustomSvg && framedSvg
      ? `Custom SVG loaded · viewBox ${framedSvg.viewBox.x} ${framedSvg.viewBox.y} ${framedSvg.viewBox.width} ${framedSvg.viewBox.height}${framedSvg.strippedUnsafeCount > 0 ? ` · ${framedSvg.strippedUnsafeCount} unsafe construct(s) stripped` : ''} — click anywhere below to position pins directly on your diagram.`
      : 'Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.';

    // Map SVG diagram box (x: 26..456, y: 72..412) to 0..100% on the interactive placer canvas for 1:1 alignment
    const pinMarkersHtml = spec.pins
      .map((p, idx) => {
        const px = typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : 132 + (idx % 3) * 105;
        const py = typeof p.y === 'number' && Number.isFinite(p.y) ? p.y : 146 + Math.floor(idx / 3) * 140;
        const leftPct = Math.max(4, Math.min(96, ((px - 26) / 430) * 100));
        const topPct = Math.max(6, Math.min(94, ((py - 72) / 340) * 100));
        const active = idx === activeHotspotIndex;
        return `
          <button
            type="button"
            class="studio-pin-marker${active ? ' is-active' : ''}"
            data-select-pin="${idx}"
            style="left:${leftPct.toFixed(1)}%; top:${topPct.toFixed(1)}%; background:${palette[idx % palette.length]}; z-index:2;"
            title="Pin ${idx + 1}: ${esc(p.label)} (${esc(px)}, ${esc(py)})"
          >${idx + 1}</button>
        `;
      })
      .join('');

    const canvasBackdropSvg =
      hasCustomSvg && framedSvg
        ? `<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${framedSvg.clipDefSvg}</defs>${framedSvg.framedGroupSvg}</svg>`
        : '';

    const extraMeta = `
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${hasCustomSvg ? '(Overridden by Custom SVG)' : ''}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${hasCustomSvg ? 'disabled' : ''}>
          ${motifOptions
            .map((m) => `<option value="${esc(m.value)}" ${spec.motif === m.value ? 'selected' : ''}>${esc(m.label)}</option>`)
            .join('')}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
    `;

    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-hotspot-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-hotspot-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${hasCustomSvg ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${esc(spec.customSvg || '')}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${activeHotspotIndex + 1} (${esc(spec.pins[activeHotspotIndex]?.label || '')})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${spec.pins.length >= 6 ? 'disabled' : ''}>
            + Add Pin (${spec.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${canvasBackdropSvg}
          ${hasCustomSvg ? '' : `<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${activeHotspotIndex + 1}</div>`}
          ${pinMarkersHtml}
        </div>
      </div>

      <div class="studio-item-list">
        ${spec.pins
          .map(
            (p, idx) => `
          <div class="studio-item-block${idx === activeHotspotIndex ? ' is-selected' : ''}" data-pin-card="${idx}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${idx}">
                Pin ${idx + 1} ${idx === activeHotspotIndex ? '· Selected on Canvas' : '· Select to Move'}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${esc(p.x ?? 200)} y:${esc(p.y ?? 200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${idx}" ${spec.pins.length <= 1 ? 'disabled' : ''}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${idx}" value="${esc(p.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${idx}" value="${esc(p.tag || '')}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${idx}">${esc(p.detail)}</textarea>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    formHostEl.querySelector<HTMLSelectElement>('#studio-hotspot-motif')?.addEventListener('change', (e) => {
      spec.motif = (e.target as HTMLSelectElement).value as HotspotDiagramCartridgeSpec['motif'];
      compileNow(true);
    });
    formHostEl.querySelector<HTMLInputElement>('#studio-hotspot-sub')?.addEventListener('input', (e) => {
      spec.subtitle = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-hotspot-svg-file')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!/<svg[\s>]/i.test(text)) {
          setStatus('Selected file does not contain valid <svg> markup.', true);
          return;
        }
        spec.customSvg = text;
        renderForm();
        compileNow(true);
        setStatus(`Loaded SVG diagram "${file.name}" — click on the preview canvas to position each pin.`);
      };
      reader.readAsText(file);
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-hotspot-svg-clear')?.addEventListener('click', () => {
      spec.customSvg = undefined;
      renderForm();
      compileNow(true);
      setStatus('Cleared custom SVG — reverted to schematic motif.');
    });

    formHostEl.querySelector<HTMLTextAreaElement>('#studio-hotspot-svg-raw')?.addEventListener('change', (e) => {
      const raw = (e.target as HTMLTextAreaElement).value.trim();
      spec.customSvg = raw && /<svg[\s>]/i.test(raw) ? raw : undefined;
      renderForm();
      compileNow(true);
    });

    const canvasEl = formHostEl.querySelector<HTMLDivElement>('#studio-pin-canvas');
    canvasEl?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-select-pin]')) return;
      const rect = canvasEl.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const pin = spec.pins[activeHotspotIndex];
      if (!pin) return;
      pin.x = Math.round(Math.max(50, Math.min(430, 26 + relX * 430)));
      pin.y = Math.round(Math.max(94, Math.min(390, 72 + relY * 340)));
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-select-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeHotspotIndex = Number(btn.dataset.selectPin);
        renderForm();
      });
    });

    formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-pin-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.dataset.idx);
        const field = el.dataset.pinField!;
        const pin = spec.pins[idx];
        if (!pin) return;
        (pin as any)[field] = el.value;
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-pin')?.addEventListener('click', () => {
      if (spec.pins.length >= 6) return;
      spec.pins.push({
        label: `Hotspot ${spec.pins.length + 1}`,
        tag: 'CHECK',
        detail: 'Describe what the learner or inspector should check at this point.',
        x: 240,
        y: 240,
      });
      activeHotspotIndex = spec.pins.length - 1;
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.pins.length <= 1) return;
        spec.pins.splice(Number(btn.dataset.delPin), 1);
        activeHotspotIndex = Math.min(activeHotspotIndex, spec.pins.length - 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderScenarioForm(spec: ScenarioQuizCartridgeSpec) {
    const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
    `;
    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(extraMeta)}
      <div class="studio-section-head">
        <span>Decision Scenarios (${spec.questions.length} / 6)</span>
        <button type="button" id="studio-add-q" class="studio-btn studio-btn-ghost" ${spec.questions.length >= 6 ? 'disabled' : ''}>
          + Add Scenario
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.questions
          .map(
            (q, qIdx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Scenario ${qIdx + 1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-q="${qIdx}" ${spec.questions.length <= 1 ? 'disabled' : ''}>Remove</button>
            </div>
            <div class="studio-field">
              <label class="studio-label">Situation Prompt</label>
              <textarea class="studio-textarea" rows="2" data-q-situation="${qIdx}">${esc(q.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${q.options
                .map(
                  (opt, oIdx) => `
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${qIdx}" data-q-correct="${qIdx}" data-opt-idx="${oIdx}" ${opt.correct ? 'checked' : ''} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${qIdx}" data-o="${oIdx}" value="${esc(opt.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${qIdx}" data-o="${oIdx}" value="${esc(opt.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    formHostEl.querySelector<HTMLInputElement>('#studio-scen-sub')?.addEventListener('input', (e) => {
      spec.subtitle = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });

    formHostEl.querySelectorAll<HTMLTextAreaElement>('[data-q-situation]').forEach((el) => {
      el.addEventListener('input', () => {
        const q = spec.questions[Number(el.dataset.qSituation)];
        if (q) {
          q.situation = el.value;
          scheduleCompile();
        }
      });
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-q-correct]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const qIdx = Number(radio.dataset.qCorrect);
        const oIdx = Number(radio.dataset.optIdx);
        spec.questions[qIdx]?.options.forEach((o, i) => {
          o.correct = i === oIdx;
        });
        compileNow(true);
      });
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-opt-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const q = spec.questions[Number(el.dataset.q)];
        const opt = q?.options[Number(el.dataset.o)];
        if (!opt) return;
        if (el.dataset.optField === 'label') opt.label = el.value;
        else opt.feedback = el.value;
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-q')?.addEventListener('click', () => {
      if (spec.questions.length >= 6) return;
      spec.questions.push({
        situation: 'Describe a realistic decision or dilemma learners must solve.',
        options: [
          { label: 'Recommended safe action', correct: true, feedback: 'Correct. This follows approved guidance.' },
          { label: 'Common shortcut / misconception', correct: false, feedback: 'Not safe — explain why this fails.' },
          { label: 'Alternative incorrect choice', correct: false, feedback: 'Incorrect — review the core rule.' },
        ],
      });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.questions.length <= 1) return;
        spec.questions.splice(Number(btn.dataset.delQ), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderDragMatchForm(spec: DragMatchCartridgeSpec) {
    const isOrder = spec.kind === 'drag-order';
    if (activeZoneIndex >= spec.zones.length) activeZoneIndex = Math.max(0, spec.zones.length - 1);
    const palette = ['#38bdf8', '#10b981', '#a78bfa', '#fb923c', '#f472b6', '#facc15'];
    const defaultDiagramCoords = [
      { x: 146, y: 118 },
      { x: 400, y: 118 },
      { x: 654, y: 118 },
      { x: 146, y: 232 },
      { x: 400, y: 232 },
      { x: 654, y: 232 },
    ];

    const framedSvg =
      spec.customSvg && /<svg[\s>]/i.test(spec.customSvg)
        ? sanitizeAndFrameCustomSvg(spec.customSvg, {
            x: 18,
            y: 58,
            width: 764,
            height: 240,
            pad: 10,
            clipId: 'studio-drag-preview-clip',
            rx: 8,
          })
        : null;
    const hasCustomSvg = Boolean(framedSvg && framedSvg.hasContent);
    const maxZones = hasCustomSvg ? 6 : 5;
    const svgStatusText = hasCustomSvg && framedSvg
      ? `Custom SVG loaded · viewBox ${framedSvg.viewBox.x} ${framedSvg.viewBox.y} ${framedSvg.viewBox.width} ${framedSvg.viewBox.height}${framedSvg.strippedUnsafeCount > 0 ? ` · ${framedSvg.strippedUnsafeCount} unsafe construct(s) stripped` : ''} — select a target zone and click on the diagram to position its drop box.`
      : 'Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).';

    const zoneMarkersHtml = hasCustomSvg
      ? spec.zones
          .map((z, idx) => {
            const def = defaultDiagramCoords[idx % defaultDiagramCoords.length];
            const zx = typeof z.x === 'number' && Number.isFinite(z.x) ? z.x : def.x;
            const zy = typeof z.y === 'number' && Number.isFinite(z.y) ? z.y : def.y;
            const leftPct = Math.max(6, Math.min(94, ((zx - 18) / 764) * 100));
            const topPct = Math.max(10, Math.min(90, ((zy - 58) / 240) * 100));
            const active = idx === activeZoneIndex;
            const fallbackColor = palette[idx % palette.length];
            const rawColor = (z.color || '').trim();
            const isSafeCssColor =
              /^#[0-9a-f]{3,8}$/i.test(rawColor) ||
              /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(rawColor) ||
              /^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(rawColor) ||
              /^[a-z]{3,20}$/i.test(rawColor);
            const color = isSafeCssColor ? rawColor : fallbackColor;
            return `
              <button
                type="button"
                class="studio-pin-marker${active ? ' is-active' : ''}"
                data-select-zone="${idx}"
                style="left:${leftPct.toFixed(1)}%; top:${topPct.toFixed(1)}%; background:${color}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${idx + 1}: ${esc(z.label)} (${esc(zx)}, ${esc(zy)})"
              >${idx + 1}: ${esc(z.label.slice(0, 12))}</button>
            `;
          })
          .join('')
      : '';

    const zonePlacerHtml =
      hasCustomSvg && framedSvg
        ? `
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${activeZoneIndex + 1} (${esc(spec.zones[activeZoneIndex]?.label || '')})</span>
          <button type="button" id="studio-reset-zones" class="studio-mini-btn">Reset Positions</button>
        </div>
        <div id="studio-zone-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:764/240; min-height:132px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram to move the selected drop zone">
          <svg viewBox="18 58 764 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${framedSvg.clipDefSvg}</defs>${framedSvg.framedGroupSvg}</svg>
          ${zoneMarkersHtml}
        </div>
      </div>
    `
        : '';

    const extraMeta = `
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${spec.instantCheck !== false ? 'checked' : ''} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;

    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (Drag-to-Label)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-drag-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-drag-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${hasCustomSvg ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${esc(spec.customSvg || '')}</textarea>
      </div>

      ${zonePlacerHtml}

      <div class="studio-section-head">
        <span>${hasCustomSvg ? 'Diagram Drop Targets' : isOrder ? 'Ordered Target Slots' : 'Category Bins'} (${spec.zones.length} / ${maxZones})</span>
        <button type="button" id="studio-add-zone" class="studio-btn studio-btn-ghost" ${spec.zones.length >= maxZones ? 'disabled' : ''}>
          + Add ${hasCustomSvg ? 'Target' : isOrder ? 'Slot' : 'Bin'}
        </button>
      </div>
      <div class="studio-compact-table">
        ${spec.zones
          .map(
            (z, idx) => `
          <div class="studio-table-row">
            ${
              hasCustomSvg
                ? `<button type="button" class="studio-mini-btn${idx === activeZoneIndex ? ' is-active' : ''}" data-select-zone="${idx}" title="Select target #${idx + 1} to place on canvas">${idx + 1}</button>`
                : ''
            }
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${idx}" value="${esc(z.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${idx}" value="${esc(z.hint || '')}" placeholder="Optional hint" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-zone="${idx}" ${spec.zones.length <= 2 ? 'disabled' : ''}>Remove</button>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="studio-section-head">
        <span>Draggable Cards (${spec.items.length} / 8)</span>
        <button type="button" id="studio-add-item" class="studio-btn studio-btn-ghost" ${spec.items.length >= 8 ? 'disabled' : ''}>
          + Add Card
        </button>
      </div>
      <div class="studio-compact-table">
        ${spec.items
          .map(
            (it, idx) => `
          <div class="studio-table-row">
            <input class="studio-input" type="text" data-item-field="label" data-idx="${idx}" value="${esc(it.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${idx}" aria-label="Target zone">
              ${spec.zones
                .map(
                  (z) => `<option value="${esc(z.accept)}" ${it.group === z.accept ? 'selected' : ''}>→ ${esc(z.label)}</option>`
                )
                .join('')}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${idx}" ${spec.items.length <= 2 ? 'disabled' : ''}>Remove</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    formHostEl.querySelector<HTMLInputElement>('#studio-drag-sub')?.addEventListener('input', (e) => {
      spec.subtitle = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });
    formHostEl.querySelector<HTMLInputElement>('#studio-drag-instant')?.addEventListener('change', (e) => {
      spec.instantCheck = (e.target as HTMLInputElement).checked;
      compileNow(true);
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-drag-svg-file')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!/<svg[\s>]/i.test(text)) {
          setStatus('Selected file does not contain valid <svg> markup.', true);
          return;
        }
        spec.customSvg = text;
        renderForm();
        compileNow(true);
        setStatus(`Loaded SVG diagram "${file.name}" — click on the preview canvas to position each drop zone.`);
      };
      reader.readAsText(file);
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-drag-svg-clear')?.addEventListener('click', () => {
      spec.customSvg = undefined;
      renderForm();
      compileNow(true);
      setStatus('Cleared custom SVG — reverted to standard buckets/slots.');
    });

    formHostEl.querySelector<HTMLTextAreaElement>('#studio-drag-svg-raw')?.addEventListener('change', (e) => {
      const raw = (e.target as HTMLTextAreaElement).value.trim();
      spec.customSvg = raw && /<svg[\s>]/i.test(raw) ? raw : undefined;
      renderForm();
      compileNow(true);
    });

    const zoneCanvasEl = formHostEl.querySelector<HTMLDivElement>('#studio-zone-canvas');
    zoneCanvasEl?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-select-zone]')) return;
      const rect = zoneCanvasEl.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const zone = spec.zones[activeZoneIndex];
      if (!zone) return;
      zone.x = Math.round(Math.max(104, Math.min(692, 18 + relX * 764)));
      zone.y = Math.round(Math.max(92, Math.min(264, 58 + relY * 240)));
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-select-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeZoneIndex = Number(btn.dataset.selectZone);
        renderForm();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-reset-zones')?.addEventListener('click', () => {
      spec.zones.forEach((z) => {
        z.x = undefined;
        z.y = undefined;
      });
      renderForm();
      compileNow(true);
      setStatus('Reset drop zone positions to default diagram grid.');
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-zone-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const z = spec.zones[Number(el.dataset.idx)];
        if (!z) return;
        if (el.dataset.zoneField === 'label') {
          z.label = el.value;
          formHostEl.querySelectorAll<HTMLSelectElement>('select[data-item-field="group"]').forEach((sel) => {
            Array.from(sel.options).forEach((opt) => {
              if (opt.value === z.accept) {
                opt.textContent = `→ ${z.label}`;
              }
            });
          });
        } else {
          z.hint = el.value;
        }
        scheduleCompile();
      });
    });

    formHostEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-item-field]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        const it = spec.items[Number(el.dataset.idx)];
        if (!it) return;
        if (el.dataset.itemField === 'label') it.label = el.value;
        else it.group = el.value;
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-zone')?.addEventListener('click', () => {
      if (spec.zones.length >= maxZones) return;
      const n = spec.zones.length + 1;
      spec.zones.push({
        id: `zone-${n}`,
        label: hasCustomSvg ? `Target ${n}` : isOrder ? `Step ${n}` : `Category ${n}`,
        accept: `g${n}`,
        color: palette[(n - 1) % palette.length],
      });
      activeZoneIndex = spec.zones.length - 1;
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.zones.length <= 2) return;
        const removed = spec.zones.splice(Number(btn.dataset.delZone), 1)[0];
        const fallbackGroup = spec.zones[0]?.accept || 'g1';
        spec.items.forEach((it) => {
          if (it.group === removed.accept) it.group = fallbackGroup;
        });
        activeZoneIndex = Math.min(activeZoneIndex, spec.zones.length - 1);
        renderForm();
        compileNow(true);
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-item')?.addEventListener('click', () => {
      if (spec.items.length >= 8) return;
      const targetZone = spec.zones[spec.items.length % spec.zones.length];
      spec.items.push({
        label: `New Card ${spec.items.length + 1}`,
        group: targetZone?.accept || 'g1',
      });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.items.length <= 2) return;
        spec.items.splice(Number(btn.dataset.delItem), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderCrosswordForm(spec: CrosswordCartridgeSpec) {
    const previewLayout = layoutCrosswordGrid(spec.words);
    const fitCellW = Math.floor((324 - (previewLayout.cols - 1) * 2) / Math.max(1, previewLayout.cols));
    const fitCellH = Math.floor((274 - (previewLayout.rows - 1) * 2) / Math.max(1, previewLayout.rows));
    const naturalFit = Math.min(34, fitCellW, fitCellH);
    const needsCamera = naturalFit < 22;
    const previewCell = needsCamera ? 26 : Math.max(22, naturalFit);

    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml()}
      <div class="studio-item-block" style="margin-bottom:12px;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">⚡ Quick-Paste Any Scale (unbounded world • human-size camera)</span>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button type="button" class="studio-mini-btn" data-cw-preset="mini">Mini (5)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="std">Standard (10)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="giant">GCSE (18)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="term40">Term (40)</button>
          </div>
        </div>
        <textarea id="studio-cw-bulk" class="studio-textarea" rows="3" placeholder="Paste any number of WORD: Clue lines — small boards stay full view, large boards auto-focus with paged clues..."></textarea>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px;">
          <span style="font-size:0.74rem; color:#64748b;">World: ${previewLayout.cols}×${previewLayout.rows} • ${needsCamera ? `Auto-Focus Camera (${previewCell}px cells)` : `Full View (${previewCell}px cells)`}${previewLayout.clues.length > 10 ? ` • ${Math.ceil(previewLayout.clues.length / 10)} clue pages` : ''}</span>
          <button type="button" id="studio-cw-apply-bulk" class="studio-btn studio-btn-ghost">Apply Pasted List</button>
        </div>
      </div>
      <div class="studio-section-head">
        <span>Crossword Vocabulary (${spec.words.length} words)</span>
        <button type="button" id="studio-add-word" class="studio-btn studio-btn-ghost">
          + Add Word
        </button>
      </div>
      <div class="studio-compact-table">
        ${spec.words
          .map(
            (w, idx) => `
          <div class="studio-table-row studio-crossword-row">
            <input class="studio-input studio-mono-input" type="text" maxlength="48" data-cw-field="word" data-idx="${idx}" value="${esc(w.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${idx}" value="${esc(w.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${idx}" ${spec.words.length <= 2 ? 'disabled' : ''}>Remove</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    const GIANT_18 = [
      'PHOTOSYNTHESIS: Process plants use to turn sunlight into glucose',
      'ELECTROMAGNET: Temporary magnet powered by an electric current',
      'MITOCHONDRIA: Organelles where aerobic respiration releases energy',
      'CHLOROPHYLL: Green pigment that absorbs light in leaves',
      'CHROMOSOME: Coiled DNA strand carrying genetic instructions',
      'EVAPORATION: Change of state from liquid to gas at the surface',
      'CONDUCTION: Heat transfer through vibrating solid particles',
      'REFRACTION: Bending of light when entering a denser medium',
      'CATALYST: Substance that speeds a reaction without being used up',
      'ELECTRON: Negatively charged particle orbiting a nucleus',
      'ISOTOPE: Atoms of the same element with different neutron counts',
      'VELOCITY: Speed in a given direction',
      'MOMENTUM: Product of mass and velocity',
      'DIFFUSION: Net movement of particles from high to low concentration',
      'NEURONE: Specialised nerve cell transmitting electrical impulses',
      'ANTIBODY: Protein made by white blood cells to target pathogens',
      'POLYMER: Long chain molecule made of repeating monomers',
      'ALLOY: Mixture of a metal with other elements for strength',
    ].join('\n');

    const CW_PRESETS: Record<string, string> = {
      mini: [
        'ATOM: Smallest unit of an element',
        'CELL: Basic building block of life',
        'MASS: Amount of matter in an object',
        'WAVE: Transfers energy without transferring matter',
        'ACID: Substance with a pH below 7',
      ].join('\n'),
      std: [
        'GRAVITY: Force pulling masses together',
        'ENERGY: Capacity to do work (in Joules)',
        'OSMOSIS: Diffusion of water across a membrane',
        'NEUTRON: Neutral particle in an atomic nucleus',
        'VOLTAGE: Electrical potential difference',
        'ENZYME: Biological catalyst that speeds reactions',
        'MAGNET: Object producing a magnetic field',
        'CARBON: Element forming the backbone of organic life',
        'FRICTION: Force opposing motion between surfaces',
        'PLASMA: Liquid part of blood carrying cells',
      ].join('\n'),
      giant: GIANT_18,
      term40: [
        GIANT_18,
        'CONDENSATION: Change of state from gas to liquid on cooling',
        'PRECIPITATION: Water falling from clouds as rain, hail, or snow',
        'TRANSPIRATION: Evaporation of water vapour through leaf stomata',
        'RESPIRATION: Exothermic process releasing energy from glucose',
        'FERMENTATION: Anaerobic respiration in yeast producing ethanol',
        'DISTILLATION: Separating liquids using different boiling points',
        'FILTRATION: Separating an insoluble solid from a liquid',
        'NEUTRALISATION: Reaction between an acid and an alkali forming salt and water',
        'OXIDATION: Chemical reaction involving the gain of oxygen or loss of electrons',
        'REDUCTION: Chemical reaction involving the loss of oxygen or gain of electrons',
        'CONVECTION: Heat transfer in fluids by rising warm currents',
        'RADIATION: Energy transfer by infrared electromagnetic waves',
        'AMPLITUDE: Maximum displacement of a wave from its rest position',
        'FREQUENCY: Number of complete waves passing a point per second',
        'WAVELENGTH: Distance between two matching points on adjacent waves',
        'RESISTANCE: Opposition to electrical current measured in ohms',
        'TRANSFORMER: Device that steps alternating voltage up or down',
        'GENERATOR: Machine converting kinetic energy into electrical energy',
        'ECOSYSTEM: Community of organisms interacting with their environment',
        'BIODIVERSITY: Variety of different living species in a habitat',
        'HOMEOSTASIS: Maintaining a stable internal body environment',
        'MUTATION: Random change in the base sequence of DNA',
      ].join('\n'),
    };

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-cw-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.cwPreset || 'std';
        const parsed = parseQuickCrosswordLines(CW_PRESETS[key] || '');
        if (parsed.length >= 2) {
          spec.words = parsed;
          renderForm();
          compileNow(true);
        }
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-cw-apply-bulk')?.addEventListener('click', () => {
      const bulkEl = formHostEl.querySelector<HTMLTextAreaElement>('#studio-cw-bulk');
      const parsed = parseQuickCrosswordLines(bulkEl?.value || '');
      if (parsed.length < 2) return;
      spec.words = parsed;
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-cw-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const entry = spec.words[Number(el.dataset.idx)];
        if (!entry) return;
        if (el.dataset.cwField === 'word') {
          entry.word = el.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
        } else {
          entry.clue = el.value;
        }
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-word')?.addEventListener('click', () => {
      spec.words.push({ word: 'ENERGY', clue: 'Capacity to do work (measured in Joules)' });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.words.length <= 2) return;
        spec.words.splice(Number(btn.dataset.delWord), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderStorybookForm(spec: StorybookCartridgeSpec) {
    const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${esc(spec.focusSound || '')}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;
    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(extraMeta)}
      <div class="studio-section-head">
        <span>Story Pages (${spec.pages.length} / 6)</span>
        <button type="button" id="studio-add-page" class="studio-btn studio-btn-ghost" ${spec.pages.length >= 6 ? 'disabled' : ''}>
          + Add Page
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.pages
          .map(
            (pg, idx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Page ${idx + 1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-page="${idx}" ${spec.pages.length <= 1 ? 'disabled' : ''}>Remove</button>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Page Heading</label>
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${idx}" value="${esc(pg.heading || `Page ${idx + 1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${idx}" value="${esc(pg.emoji || '📖')}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${idx}">${esc(pg.text)}</textarea>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    bindCommonMetadata();

    formHostEl.querySelector<HTMLInputElement>('#studio-book-sound')?.addEventListener('input', (e) => {
      spec.focusSound = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });

    formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-pg-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const pg = spec.pages[Number(el.dataset.idx)];
        if (!pg) return;
        (pg as any)[el.dataset.pgField!] = el.value;
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-page')?.addEventListener('click', () => {
      if (spec.pages.length >= 6) return;
      spec.pages.push({
        heading: `Page ${spec.pages.length + 1}`,
        emoji: '🌟',
        text: 'Write a clear short sentence for learners to tap and read aloud.',
      });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.pages.length <= 1) return;
        spec.pages.splice(Number(btn.dataset.delPage), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderInteractiveMapForm(spec: InteractiveMapCartridgeSpec) {
    const svgInfo = spec.customSvg ? inspectByoSvgRegions(spec.customSvg) : null;
    const hasByoSvg = Boolean(spec.customSvg && svgInfo && svgInfo.regions.length > 0);
    if (
      hasByoSvg &&
      svgInfo &&
      spec.regions.length !== svgInfo.regions.length &&
      !spec.regions.some((r) => typeof r.shapeIndex === 'number')
    ) {
      spec.regions = buildRegionsFromByoSvg(spec.customSvg!, spec.regions, { preserveMatching: true }).regions;
    }
    const detByShapeIdx = new Map<number, DetectedSvgRegion>();
    if (svgInfo) {
      svgInfo.regions.forEach((d) => detByShapeIdx.set(d.index, d));
    }

    const isRawOrShortName = (r: InteractiveMapRegionInput, det?: DetectedSvgRegion): boolean => {
      const n = (r.name || '').trim();
      if (!n || n.length <= 3) return true;
      if (/^(?:Region|Path|Shape|Poly|Polygon|Rect|Circle|Ellipse)\s+\d+$/i.test(n)) return true;
      if (det && !det.hasSemanticLabel && n.toLowerCase() === det.name.toLowerCase()) return true;
      return false;
    };

    const activeRegions = spec.regions.filter((r) => !r.excluded);
    const excludedCount = spec.regions.length - activeRegions.length;
    const tinyActiveCount = hasByoSvg
      ? spec.regions.filter((r, i) => {
          if (r.excluded) return false;
          const det = detByShapeIdx.get(r.shapeIndex ?? i);
          return Boolean(det && det.areaPct < 0.05);
        }).length
      : 0;
    const unnamedActiveCount = hasByoSvg
      ? spec.regions.filter((r, i) => {
          if (r.excluded) return false;
          const det = detByShapeIdx.get(r.shapeIndex ?? i);
          return Boolean(det && !det.hasSemanticLabel);
        }).length
      : 0;
    const rawNameCount = hasByoSvg
      ? spec.regions.filter((r, i) => !r.excluded && isRawOrShortName(r, detByShapeIdx.get(r.shapeIndex ?? i))).length
      : 0;

    const svgStatusText = svgInfo
      ? svgInfo.regions.length > 0
        ? `Read ${svgInfo.regions.length} SVG shape${svgInfo.regions.length === 1 ? '' : 's'} · ${activeRegions.length} active clickable${excludedCount > 0 ? ` · ${excludedCount} visual-only` : ''} · viewBox ${svgInfo.viewBox.x} ${svgInfo.viewBox.y} ${svgInfo.viewBox.width} ${svgInfo.viewBox.height}${svgInfo.strippedUnsafeCount > 0 ? ` · ${svgInfo.strippedUnsafeCount} unsafe construct(s) stripped` : ''}`
        : 'SVG loaded, but no clickable path/polygon/shape regions were detected yet.'
      : 'Optional: upload or paste any SVG map/diagram. Lumina will read every vector shape and list the detected points below for renaming and filtering.';

    const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${esc(spec.capitalLabel || 'Capital')}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${esc(spec.quizCount ?? Math.min(10, Math.max(2, activeRegions.length)))}" />
      </div>
    `;

    const buildCsvPreview = (rows: InteractiveMapRegionInput[], includeSvgId: boolean): string =>
      rows
        .filter((r) => !r.excluded)
        .map((r) => {
          const leadId = includeSvgId ? (r.svgId || r.code) : r.code;
          return [leadId, r.name, r.capital || '', r.group || '', r.fact || '', r.pop || '', r.area || '']
            .filter((v, idx) => idx < 5 || Boolean(v))
            .join(' | ');
        })
        .join('\n');

    const csvPreview = buildCsvPreview(spec.regions, hasByoSvg);
    const svgKb = spec.customSvg ? (new TextEncoder().encode(spec.customSvg).length / 1024).toFixed(1) : '0';

    const byoPointsSectionHtml = hasByoSvg
      ? `
      <div class="studio-item-block" style="margin-bottom:0.85rem; border-color:#bae6fd; background:#f8fafc;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">Detected SVG Points — Rename &amp; Filter (${activeRegions.length} active / ${spec.regions.length} total)</span>
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${
              tinyActiveCount > 0
                ? `<button type="button" id="studio-map-hide-tiny" class="studio-mini-btn" title="Make tiny shapes (<0.05% area) visual-only so islands and speckles stay drawn without cluttering quizzes">Hide tiny (${tinyActiveCount})</button>`
                : ''
            }
            ${
              unnamedActiveCount > 0
                ? `<button type="button" id="studio-map-hide-unnamed" class="studio-mini-btn" title="Keep only shapes with SVG IDs or labels clickable">Hide unnamed (${unnamedActiveCount})</button>`
                : ''
            }
            ${
              excludedCount > 0
                ? `<button type="button" id="studio-map-include-all" class="studio-mini-btn">Include all</button>`
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.75rem; color:#475569; margin:0.2rem 0 0.55rem;">
          Click any shape on the Live Preview map to jump straight to its row below and rename it. Uncheck a shape to keep it drawn on the map as visual-only.
        </p>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:0.5rem;">
          <input id="studio-map-point-search" class="studio-input" type="search" value="${esc(mapSvgSearch)}" placeholder="Search SVG ID, code, or name…" style="flex:1; min-width:160px; padding:5px 9px; font-size:0.8rem;" />
          <div style="display:flex; gap:4px; flex-wrap:wrap;" role="group" aria-label="Filter SVG points">
            <button type="button" class="studio-mini-btn" data-map-filter="all" style="${mapSvgFilter === 'all' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">All (${spec.regions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="active" style="${mapSvgFilter === 'active' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Active (${activeRegions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="raw" style="${mapSvgFilter === 'raw' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Needs Rename (${rawNameCount})</button>
            ${
              excludedCount > 0
                ? `<button type="button" class="studio-mini-btn" data-map-filter="excluded" style="${mapSvgFilter === 'excluded' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Visual-only (${excludedCount})</button>`
                : ''
            }
          </div>
        </div>

        <div id="studio-map-points-list" style="max-height:430px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding:4px; border:1px solid #cbd5e1; border-radius:8px; background:#ffffff;">
          ${spec.regions
            .map((r, idx) => {
              const det = detByShapeIdx.get(r.shapeIndex ?? idx);
              const isSelected = mapSelectedRegionIdx === idx;
              const isExpanded = expandedMapPointRows.has(idx);
              const isRaw = !r.excluded && isRawOrShortName(r, det);
              const swatch = det?.fill || '#38bdf8';
              const idBadge = r.svgId || det?.id || `shape-${idx + 1}`;
              const areaLabel = det ? `${det.areaPct < 0.01 ? '<0.01' : det.areaPct.toFixed(det.areaPct >= 1 ? 1 : 2)}%` : '';
              return `
              <div class="studio-svg-point-row" data-svg-row-idx="${idx}" data-excluded="${r.excluded ? '1' : '0'}" data-raw="${isRaw ? '1' : '0'}" data-search="${esc(`${idBadge} ${r.code} ${r.name} ${r.capital || ''} ${r.group || ''}`.toLowerCase())}" style="border:1px solid ${isSelected ? '#0284c7' : '#e2e8f0'}; background:${isSelected ? '#eff6ff' : r.excluded ? '#f8fafc' : '#ffffff'}; border-radius:7px; padding:6px 8px; opacity:${r.excluded ? '0.62' : '1'};">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <input type="checkbox" data-reg-toggle="${idx}" ${r.excluded ? '' : 'checked'} title="${r.excluded ? 'Visual-only (click to make clickable)' : 'Clickable point (uncheck to make visual-only)'}" aria-label="Include ${esc(r.name)} as clickable point" style="cursor:pointer; width:15px; height:15px; accent-color:#0284c7;" />
                  <span style="display:inline-flex; align-items:center; gap:4px; font-family:ui-monospace,monospace; font-size:0.72rem; font-weight:700; color:#334155; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; max-width:118px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="SVG ID: #${esc(idBadge)}${areaLabel ? ` · ${areaLabel} of map` : ''}">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:2px; background:${esc(swatch)}; border:1px solid rgba(15,23,42,0.25); flex-shrink:0;"></span>
                    #${esc(idBadge)}
                  </span>
                  ${areaLabel ? `<span style="font-size:0.68rem; color:#64748b; font-family:ui-monospace,monospace; min-width:38px;">${esc(areaLabel)}</span>` : ''}
                  <input class="studio-input" type="text" data-reg-field="code" data-idx="${idx}" value="${esc(r.code)}" placeholder="Code" aria-label="Code for ${esc(idBadge)}" style="width:58px; padding:4px 6px; font-size:0.76rem; font-family:ui-monospace,monospace; text-transform:uppercase;" />
                  <input class="studio-input" type="text" data-reg-field="name" data-idx="${idx}" value="${esc(r.name)}" placeholder="Display name…" aria-label="Display name for ${esc(idBadge)}" style="flex:1.25; min-width:120px; padding:4px 8px; font-size:0.8rem; font-weight:600;" />
                  <input class="studio-input" type="text" data-reg-field="capital" data-idx="${idx}" value="${esc(r.capital || '')}" placeholder="${esc(spec.capitalLabel || 'Capital / Key')}" aria-label="${esc(spec.capitalLabel || 'Capital')} for ${esc(idBadge)}" style="flex:0.9; min-width:95px; padding:4px 8px; font-size:0.78rem;" />
                  <button type="button" class="studio-mini-btn" data-reg-expand="${idx}" aria-expanded="${isExpanded ? 'true' : 'false'}" title="Edit group, fact & metrics" style="padding:3px 7px; font-size:0.72rem;">${isExpanded ? '▴' : '▾'}</button>
                </div>
                ${
                  isExpanded
                    ? `
                <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1; display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">Group / Layer</label>
                    <input class="studio-input" type="text" data-reg-field="group" data-idx="${idx}" value="${esc(r.group || '')}" placeholder="e.g. North Africa" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">${esc(spec.popLabel || 'Metric 1')} / ${esc(spec.areaLabel || 'Metric 2')}</label>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
                      <input class="studio-input" type="text" data-reg-field="pop" data-idx="${idx}" value="${esc(r.pop || '')}" placeholder="${esc(spec.popLabel || 'Pop')}" style="padding:4px 6px; font-size:0.76rem;" />
                      <input class="studio-input" type="text" data-reg-field="area" data-idx="${idx}" value="${esc(r.area || '')}" placeholder="${esc(spec.areaLabel || 'Area')}" style="padding:4px 6px; font-size:0.76rem;" />
                    </div>
                  </div>
                  <div class="studio-field" style="margin:0; grid-column:span 2;">
                    <label class="studio-label" style="font-size:0.7rem;">Educational Fact</label>
                    <input class="studio-input" type="text" data-reg-field="fact" data-idx="${idx}" value="${esc(r.fact || '')}" placeholder="Concise fact learners discover when tapping this point…" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                </div>
                `
                    : ''
                }
              </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <details class="studio-item-block" style="margin-bottom:0.85rem;">
        <summary style="cursor:pointer; font-size:0.82rem; font-weight:700; color:#1e3a8a; display:flex; justify-content:space-between; align-items:center;">
          <span>Batch Rename via CSV / Pipe Table (matches by SVG ID or Code)</span>
        </summary>
        <div style="margin-top:0.55rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:0.4rem;">
            <span style="font-size:0.74rem; color:#64748b;">
              Format: <code>SVG_ID | New Name | Capital | Group | Fact</code> or CSV with headers (<code>id,name,capital,group,fact</code>).
            </span>
            <div style="display:flex; gap:6px;">
              <button type="button" id="studio-map-sync-csv" class="studio-mini-btn">Sync from Points</button>
              <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Batch Renames</button>
            </div>
          </div>
          <textarea id="studio-map-csv-box" class="studio-textarea" rows="5">${esc(csvPreview)}</textarea>
        </div>
      </details>
      `
      : `
      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bulk CSV / Pipe Import</span>
          <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Rows</button>
        </div>
        <p style="font-size:0.76rem; color:#64748b; margin:0.2rem 0 0.45rem;">
          Format: <code>CODE | Name | Capital | Group | Fact | Metric 1 | Metric 2</code> or standard CSV with headers.
        </p>
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${esc(csvPreview)}</textarea>
      </div>

      <div class="studio-section-head">
        <span>Regions &amp; Data (${spec.regions.length})</span>
        <button type="button" id="studio-add-region" class="studio-btn studio-btn-ghost" ${spec.regions.length >= 60 ? 'disabled' : ''}>
          + Add Region
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.regions
          .map(
            (r, idx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Region ${idx + 1} · ${esc(r.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${idx}" ${spec.regions.length <= 2 ? 'disabled' : ''}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${idx}" value="${esc(r.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${idx}" value="${esc(r.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${esc(spec.capitalLabel || 'Capital')}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${idx}" value="${esc(r.capital || '')}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${idx}" value="${esc(r.group || '')}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${idx}" value="${esc(r.fact || '')}" />
            </div>
          </div>
        `
          )
          .join('')}
      </div>
      `;

    formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-map-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-map-svg-rescan" class="studio-mini-btn" title="Re-read shapes from the SVG while preserving your renames">Re-scan Points</button>' +
                  '<button type="button" id="studio-map-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${svgInfo && svgInfo.regions.length > 0 ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        ${
          hasByoSvg
            ? `<details style="margin-top:4px;">
                <summary style="cursor:pointer; font-size:0.76rem; color:#475569; font-weight:600;">View / Edit Raw SVG XML (${esc(svgKb)} KB)</summary>
                <textarea id="studio-map-svg-raw" class="studio-textarea" rows="4" style="margin-top:6px;">${esc(spec.customSvg || '')}</textarea>
              </details>`
            : `<textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — Lumina will read the SVG and list every detected point for renaming.">${esc(spec.customSvg || '')}</textarea>`
        }
      </div>

      ${byoPointsSectionHtml}
    `;
    bindCommonMetadata();

    const applyMapSvgMarkup = (svgText: string, preserveMatching: boolean, sourceLabel: string) => {
      if (!spec.customSvg && spec.regions.length > 0 && !savedPreSvgMapRegions) {
        savedPreSvgMapRegions = spec.regions.map((r) => ({ ...r }));
      }
      spec.customSvg = svgText;
      const built = buildRegionsFromByoSvg(svgText, spec.regions, { preserveMatching });
      if (built.regions.length > 0) {
        spec.regions = built.regions;
        if (!preserveMatching) {
          mapSvgSearch = '';
          mapSvgFilter = 'all';
          mapSelectedRegionIdx = null;
          expandedMapPointRows.clear();
          const activeCnt = built.regions.filter((r) => !r.excluded).length;
          spec.quizCount = Math.max(2, Math.min(15, Math.min(10, activeCnt || 2)));
        }
      }
      renderForm();
      compileNow(true);
      setStatus(
        `Read ${built.regions.length} SVG point(s) from ${sourceLabel} — rename any point below or click shapes on the live preview.`
      );
    };

    const applyPointsFilterDom = () => {
      const q = mapSvgSearch.trim().toLowerCase();
      formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((row) => {
        const isExcl = row.dataset.excluded === '1';
        const isRaw = row.dataset.raw === '1';
        const hay = row.dataset.search || '';
        let ok = true;
        if (mapSvgFilter === 'active' && isExcl) ok = false;
        else if (mapSvgFilter === 'excluded' && !isExcl) ok = false;
        else if (mapSvgFilter === 'raw' && !isRaw) ok = false;
        if (ok && q && !hay.includes(q)) ok = false;
        row.hidden = !ok;
      });
    };

    if (hasByoSvg) {
      applyPointsFilterDom();
    }

    formHostEl.querySelector<HTMLInputElement>('#studio-map-sub')?.addEventListener('input', (e) => {
      spec.subtitle = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-map-cap-label')?.addEventListener('input', (e) => {
      spec.capitalLabel = (e.target as HTMLInputElement).value;
      scheduleCompile();
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-map-quiz-count')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      if (Number.isFinite(val)) {
        spec.quizCount = Math.max(2, Math.min(15, Math.round(val)));
        scheduleCompile();
      }
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-map-svg-file')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!/<svg[\s>]/i.test(text)) {
          setStatus('Selected file does not contain valid <svg> markup.', true);
          return;
        }
        applyMapSvgMarkup(text, false, `"${file.name}"`);
      };
      reader.readAsText(file);
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-svg-rescan')?.addEventListener('click', () => {
      if (!spec.customSvg) return;
      applyMapSvgMarkup(spec.customSvg, true, 'current SVG');
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-svg-clear')?.addEventListener('click', () => {
      spec.customSvg = undefined;
      if (savedPreSvgMapRegions && savedPreSvgMapRegions.length > 0) {
        spec.regions = savedPreSvgMapRegions.map((r) => ({ ...r }));
        savedPreSvgMapRegions = null;
      }
      mapSelectedRegionIdx = null;
      expandedMapPointRows.clear();
      renderForm();
      compileNow(true);
      setStatus('Cleared custom SVG — reverted to built-in vector stage.');
    });

    formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-svg-raw')?.addEventListener('change', (e) => {
      const raw = (e.target as HTMLTextAreaElement).value.trim();
      if (raw && /<svg[\s>]/i.test(raw)) {
        const alreadyBound = Boolean(spec.customSvg && spec.regions.some((r) => typeof r.shapeIndex === 'number'));
        applyMapSvgMarkup(raw, alreadyBound, 'pasted SVG');
      } else {
        spec.customSvg = undefined;
        if (savedPreSvgMapRegions && savedPreSvgMapRegions.length > 0) {
          spec.regions = savedPreSvgMapRegions.map((r) => ({ ...r }));
          savedPreSvgMapRegions = null;
        }
        renderForm();
        compileNow(true);
      }
    });

    formHostEl.querySelector<HTMLInputElement>('#studio-map-point-search')?.addEventListener('input', (e) => {
      mapSvgSearch = (e.target as HTMLInputElement).value;
      applyPointsFilterDom();
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-map-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mapSvgFilter = (btn.dataset.mapFilter as typeof mapSvgFilter) || 'all';
        renderForm();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-hide-tiny')?.addEventListener('click', () => {
      let hiddenCount = 0;
      spec.regions.forEach((r, i) => {
        if (r.excluded) return;
        const det = detByShapeIdx.get(r.shapeIndex ?? i);
        if (det && det.areaPct < 0.05) {
          r.excluded = true;
          hiddenCount++;
        }
      });
      renderForm();
      compileNow(true);
      setStatus(`Set ${hiddenCount} tiny shape(s) (<0.05% area) to visual-only.`);
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-hide-unnamed')?.addEventListener('click', () => {
      let hiddenCount = 0;
      spec.regions.forEach((r, i) => {
        if (r.excluded) return;
        const det = detByShapeIdx.get(r.shapeIndex ?? i);
        if (det && !det.hasSemanticLabel) {
          r.excluded = true;
          hiddenCount++;
        }
      });
      renderForm();
      compileNow(true);
      setStatus(`Set ${hiddenCount} unnamed shape(s) to visual-only.`);
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-include-all')?.addEventListener('click', () => {
      spec.regions.forEach((r) => {
        r.excluded = false;
      });
      renderForm();
      compileNow(true);
      setStatus(`Included all ${spec.regions.length} SVG point(s) as clickable regions.`);
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-reg-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.regToggle);
        const reg = spec.regions[idx];
        if (!reg) return;
        reg.excluded = !cb.checked;
        renderForm();
        compileNow(true);
      });
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-reg-expand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.regExpand);
        if (expandedMapPointRows.has(idx)) expandedMapPointRows.delete(idx);
        else expandedMapPointRows.add(idx);
        renderForm();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-sync-csv')?.addEventListener('click', () => {
      const box = formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-csv-box');
      if (box) {
        box.value = buildCsvPreview(spec.regions, hasByoSvg);
        setStatus('Refreshed CSV table from current SVG points.');
      }
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-map-apply-csv')?.addEventListener('click', () => {
      const raw = formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-csv-box')?.value || '';
      const parsed = parseInteractiveMapCsv(raw);
      if (parsed.length === 0) {
        setStatus('Could not parse any rows. Use "ID | Name | Capital | Group | Fact" or CSV with headers.', true);
        return;
      }
      if (hasByoSvg) {
        const merged = mergeCsvIntoSvgRegions(spec.regions, parsed);
        spec.regions = merged.regions;
        renderForm();
        compileNow(true);
        setStatus(
          `Renamed ${merged.matchedCount} detected SVG point(s) from table${merged.unmatchedCount > 0 ? ` (${merged.unmatchedCount} row(s) had no matching SVG ID)` : ''}.`
        );
        return;
      }
      // Preserve existing vector paths when codes match
      const pathByCode = new Map<string, string>();
      spec.regions.forEach((r) => {
        if (r.path) {
          pathByCode.set(r.code.toLowerCase(), r.path);
          if (r.svgId) pathByCode.set(r.svgId.toLowerCase(), r.path);
        }
      });
      spec.regions = parsed.map((row) => ({
        ...row,
        path: row.path || pathByCode.get(row.code.toLowerCase()) || (row.svgId ? pathByCode.get(row.svgId.toLowerCase()) : undefined),
      }));
      renderForm();
      compileNow(true);
      setStatus(`Applied ${spec.regions.length} map region(s) from table.`);
    });

    formHostEl.querySelectorAll<HTMLInputElement>('[data-reg-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.dataset.idx);
        const reg = spec.regions[idx];
        if (!reg) return;
        const field = el.dataset.regField!;
        if (field === 'code') {
          reg.code = el.value.trim().toUpperCase().slice(0, 12) || reg.code;
        } else {
          (reg as any)[field] = el.value;
        }
        const rowEl = el.closest<HTMLElement>('.studio-svg-point-row');
        if (rowEl) {
          rowEl.dataset.search = `${reg.svgId || ''} ${reg.code} ${reg.name} ${reg.capital || ''} ${reg.group || ''}`.toLowerCase();
        }
        scheduleCompile();
      });
    });

    formHostEl.querySelector<HTMLButtonElement>('#studio-add-region')?.addEventListener('click', () => {
      if (spec.regions.length >= 60) return;
      const n = spec.regions.length + 1;
      spec.regions.push({
        code: `R${n}`,
        name: `Region ${n}`,
        capital: 'Key point',
        group: 'Group A',
        fact: 'Add a concise fact learners discover when clicking this region.',
      });
      renderForm();
      compileNow(true);
    });

    formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (spec.regions.length <= 2) return;
        spec.regions.splice(Number(btn.dataset.delRegion), 1);
        renderForm();
        compileNow(true);
      });
    });
  }

  function renderForm() {
    switch (currentSpec.kind) {
      case 'slide-deck':
        renderSlideDeckForm(currentSpec);
        break;
      case 'hotspot-diagram':
        renderHotspotForm(currentSpec);
        break;
      case 'scenario-quiz':
        renderScenarioForm(currentSpec);
        break;
      case 'drag-bucket':
      case 'drag-order':
        renderDragMatchForm(currentSpec);
        break;
      case 'crossword':
        renderCrosswordForm(currentSpec);
        break;
      case 'storybook':
        renderStorybookForm(currentSpec);
        break;
      case 'interactive-map':
        renderInteractiveMapForm(currentSpec);
        break;
    }
  }

  // --- Wire Header, Notes, Preview, BSL & Export Actions ---
  let iframeMountedInitial = false;
  const handleIframeMessage = (e: MessageEvent) => {
    if (e.source !== iframeEl.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'PLAYER_READY' || e.data.type === 'AST_READY') {
      iframeReady = true;
      if (!iframeMountedInitial) {
        iframeMountedInitial = true;
        pushCompiledToIframe();
      }
      if (visualStageOpen && iframeEl.contentWindow) {
        iframeEl.contentWindow.postMessage({ type: 'SET_VISUAL_STAGE_MODE', enabled: true }, '*');
      }
    } else if (e.data.type === 'VISUAL_STAGE_MODE_CHANGED') {
      setVisualStageWorkspace(Boolean(e.data.enabled), false);
    } else if (e.data.type === 'STUDIO_STAGE_SYNC' && typeof e.data.astText === 'string') {
      const syncedAst = e.data.astText;
      stageAstOverride = syncedAst;
      if (typeof e.data.svgText === 'string' && e.data.svgText.trim()) {
        stageSvgOverride = e.data.svgText;
      }
      if (Array.isArray(e.data.shapes) && specSupportsShapes(currentSpec)) {
        currentSpec.shapes = e.data.shapes.map((s: any) => ({ ...s }));
        updateShapesButtonLabel();
        if (shapesOpen) renderShapesPanel();
      }
      const mCount = Array.isArray(e.data.motions) ? e.data.motions.length : 0;
      const sCount = Array.isArray(e.data.shapes) ? e.data.shapes.length : 0;
      try {
        applyCompiledBytesAndMetrics(
          syncedAst,
          stageSvgOverride || (compiled ? compiled.svgText : ''),
          `Visual Stage synced · ${sCount} shape(s), ${mCount} motion(s)`
        );
      } catch (err: any) {
        setStatus(`Visual Stage sync issue: ${err?.message || 'Check AST syntax'}`, true);
      }
    } else if (e.data.type === 'MAP_REGION_SELECTED' && currentSpec.kind === 'interactive-map' && currentSpec.customSvg) {
      const selId = String(e.data.id || '').trim().toLowerCase();
      const selCode = String(e.data.code || '').trim().toLowerCase();
      const foundIdx = currentSpec.regions.findIndex(
        (r) =>
          (selId && r.svgId && r.svgId.toLowerCase() === selId) ||
          (selCode && r.code.toLowerCase() === selCode)
      );
      if (foundIdx >= 0) {
        mapSelectedRegionIdx = foundIdx;
        const matchedRow = formHostEl.querySelector<HTMLElement>(`.studio-svg-point-row[data-svg-row-idx="${foundIdx}"]`);
        if (matchedRow) {
          if (matchedRow.hidden) {
            mapSvgSearch = '';
            mapSvgFilter = 'all';
            const searchEl = formHostEl.querySelector<HTMLInputElement>('#studio-map-point-search');
            if (searchEl) searchEl.value = '';
            formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((r) => {
              r.hidden = false;
            });
          }
          formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((row) => {
            const isHit = Number(row.dataset.svgRowIdx) === foundIdx;
            const isExcl = row.dataset.excluded === '1';
            row.style.borderColor = isHit ? '#0284c7' : '#e2e8f0';
            row.style.background = isHit ? '#eff6ff' : isExcl ? '#f8fafc' : '#ffffff';
          });
          requestAnimationFrame(() => {
            matchedRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            const nameInput = matchedRow.querySelector<HTMLInputElement>('[data-reg-field="name"]');
            if (nameInput) {
              nameInput.focus();
              nameInput.select();
            }
          });
        }
        const reg = currentSpec.regions[foundIdx];
        setStatus(`Selected SVG point #${reg.svgId || reg.code} — type a new name in the highlighted row.`);
      }
    } else if (e.data.type === 'CARTRIDGE_LOAD_ERROR') {
      setStatus(`Preview issue: ${String(e.data.message || 'Could not mount cartridge')}`, true);
    }
  };
  window.addEventListener('message', handleIframeMessage);

  visualStageBtn.addEventListener('click', () => {
    setVisualStageWorkspace(!visualStageOpen, true);
  });

  motionSandboxBtn.addEventListener('click', () => {
    const sandboxSvg = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">\n  <rect width="800" height="480" fill="#0b1120" />\n  <rect x="44" y="54" width="712" height="372" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />\n  <text x="64" y="84" fill="#38bdf8" font-size="13" font-weight="800" font-family="system-ui, sans-serif">LUMINA VISUAL MOTION SANDBOX</text>\n  <text x="64" y="102" fill="#94a3b8" font-size="11" font-family="system-ui, sans-serif">Drag shapes or motion gizmos directly on stage — edits compile live to .astb</text>\n  <circle cx="240" cy="255" r="88" fill="none" stroke="#1e293b" stroke-dasharray="4 4" />\n  <line x1="430" y1="180" x2="690" y2="180" stroke="#1e293b" stroke-dasharray="4 4" />\n  <rect x="430" y="250" width="260" height="140" rx="8" fill="none" stroke="#1e293b" stroke-dasharray="4 4" />\n</svg>`;
    const sandboxAst = `(:scene :id "visual-motion-sandbox" :type "Sim" :title "Visual Motion Sandbox" :stage "LUMINA VISUAL STUDIO" :duration 10.0\n  (:keyframes (\n    (:t 0.00 :title "Stage Primitives" :rule "Drag any shape or gizmo handle on stage to edit live AST")\n    (:t 0.50 :title "Zero-GC Motions" :rule "Orbit, patrol, oscillate, and bounce-bounds run in Float32Array SoA memory")\n  ))\n  (:shapes (\n    (:use-shape "star" :id "sandbox-star" :x 240 :y 255 :r 30 :points 6 :fill "#f59e0b" :stroke "#fde047")\n    (:use-shape "planet" :id "sandbox-planet" :x 328 :y 255 :r 18 :fill "#0ea5e9" :stroke "#7dd3fc")\n    (:use-shape "arrow" :id "sandbox-patrol" :x 430 :y 180 :w 56 :h 22 :fill "#10b981" :stroke "#6ee7b7")\n    (:use-shape "hexagon" :id "sandbox-bouncer" :x 520 :y 310 :r 20 :fill "#8b5cf6" :stroke "#c4b5fd")\n    (:use-shape "pill" :id "sandbox-badge" :x 515 :y 90 :w 176 :h 28 :fill "#1e293b" :stroke "#38bdf8" :label "ZERO-GC MOTION")\n  ))\n  (:motions (\n    (:use-motion "orbit" :id "m-orbit" :target "#sandbox-planet" :cx 240 :cy 255 :rx 88 :ry 88 :speed 72)\n    (:use-motion "patrol" :id "m-patrol" :target "#sandbox-patrol" :x1 430 :y1 180 :x2 670 :y2 180 :speed 140 :ping-pong true :ease "inOutSine")\n    (:use-motion "bounce-bounds" :id "m-bounce" :target "#sandbox-bouncer" :x 520 :y 310 :vx 135 :vy 95 :min-x 452 :max-x 668 :min-y 272 :max-y 368 :radius 20 :restitution 1)\n    (:use-motion "oscillate" :id "m-badge" :target "#sandbox-badge" :cx 515 :cy 90 :amp-x 0 :amp-y 5 :freq 0.6 :ease "inOutSine")\n  ))\n)`;
    stageAstOverride = sandboxAst;
    stageSvgOverride = sandboxSvg;
    if (compiled) {
      compiled = {
        ...compiled,
        id: 'visual-motion-sandbox',
        title: 'Visual Motion Sandbox',
        stage: 'LUMINA VISUAL STUDIO',
      };
    }
    applyCompiledBytesAndMetrics(sandboxAst, sandboxSvg, 'Visual Motion Sandbox · 5 shapes, 4 motions');
    pushCompiledToIframe();
    setVisualStageWorkspace(true, false);
    window.setTimeout(() => {
      if (iframeReady && iframeEl.contentWindow) {
        iframeEl.contentWindow.postMessage({ type: 'SET_VISUAL_STAGE_MODE', enabled: true }, '*');
      }
    }, 120);
    setExportFeedback('Loaded Visual Motion Sandbox (5 :use-shape primitives + 4 zero-GC :use-motion behaviours).');
  });

  astDockBtn.addEventListener('click', () => {
    if (iframeReady && iframeEl.contentWindow) {
      iframeEl.contentWindow.postMessage({ type: 'OPEN_STUDIO', tab: 'ast' }, '*');
    }
  });

  iframeEl.addEventListener('load', () => {
    iframeReady = true;
    // Fallback mount in case PLAYER_READY fired before load handler attached
    window.setTimeout(() => {
      if (!iframeMountedInitial) {
        iframeMountedInitial = true;
        pushCompiledToIframe();
      }
    }, 150);
  });

  shapesToggleBtn.addEventListener('click', () => {
    shapesOpen = !shapesOpen;
    shapesPanel.hidden = !shapesOpen;
    shapesToggleBtn.setAttribute('aria-expanded', String(shapesOpen));
    if (shapesOpen) renderShapesPanel();
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-close-shapes')?.addEventListener('click', () => {
    shapesOpen = false;
    shapesPanel.hidden = true;
    shapesToggleBtn.setAttribute('aria-expanded', 'false');
  });

  root.querySelector<HTMLButtonElement>('#studio-shapes-clear')?.addEventListener('click', () => {
    if (!specSupportsShapes(currentSpec)) return;
    currentSpec.shapes = [];
    renderShapesPanel();
    compileNow(true);
    setStatus('Cleared stamped shapes from stage.');
  });

  function clearNanoStagedProposals() {
    if (nanoAbortController) {
      nanoAbortController.abort();
      nanoAbortController = null;
    }
    nanoRunning = false;
    nanoProposals = [];
    nanoLastResult = null;
    nanoApprovedIds.clear();
    nanoStopBtn.hidden = true;
    nanoRunBtn.disabled = Boolean(nanoHwStatus && !nanoHwStatus.available);
    nanoRunBtn.textContent = 'Ask Nano for Suggestions';
    nanoProgressEl.textContent = '';
    nanoReviewEl.hidden = true;
    nanoReviewEl.innerHTML = '';
  }

  function syncNanoTemplateHints() {
    if (!nanoGuideMod) return;
    const hint = nanoGuideMod.getNanoGuideTemplateHint(activeKind);
    nanoModeEnrichBtn.textContent = hint.enrichLabel;
    nanoModeDraftBtn.textContent = hint.draftLabel;
    const isDraft = nanoMode === 'draft';
    nanoModeEnrichBtn.classList.toggle('is-active', !isDraft);
    nanoModeDraftBtn.classList.toggle('is-active', isDraft);
    nanoModeEnrichBtn.setAttribute('aria-pressed', String(!isDraft));
    nanoModeDraftBtn.setAttribute('aria-pressed', String(isDraft));
    nanoPromptLabelEl.textContent = isDraft
      ? 'Topic or rough notes to draft from (you approve every item before applying)'
      : 'Optional instructions for Nano (leave blank to auto-fill missing fields & fix errors)';
    nanoPromptEl.placeholder = isDraft ? hint.draftPlaceholder : hint.enrichPlaceholder;
  }

  function renderNanoHwStatus() {
    if (!nanoHwStatus) return;
    nanoHwStatusEl.className = `studio-nano-status ${nanoHwStatus.available ? 'is-ready' : 'is-eco'}`;
    if (nanoHwStatus.available) {
      nanoHwStatusEl.innerHTML = `<span>${esc(nanoHwStatus.message)}</span>`;
      nanoRecheckBtn.hidden = true;
      nanoRunBtn.disabled = nanoRunning;
    } else {
      nanoHwStatusEl.innerHTML = `
        <span>${esc(nanoHwStatus.message)}</span>
        <button type="button" class="studio-mini-btn" id="studio-nano-open-settings">Open AI Settings</button>
      `;
      nanoHwStatusEl.querySelector<HTMLButtonElement>('#studio-nano-open-settings')?.addEventListener('click', () => {
        void navigate('settings');
      });
      nanoRecheckBtn.hidden = false;
      nanoRunBtn.disabled = true;
    }
  }

  function renderNanoReviewList() {
    if (!nanoLastResult) {
      nanoReviewEl.hidden = true;
      nanoReviewEl.innerHTML = '';
      return;
    }
    const total = nanoProposals.length;
    const approvedCount = nanoProposals.filter((p) => nanoApprovedIds.has(p.id)).length;
    const warningsHtml = nanoLastResult.warnings.length
      ? `<div class="studio-nano-warnings">${nanoLastResult.warnings.map((w) => `<div>${esc(w)}</div>`).join('')}</div>`
      : '';

    if (total === 0) {
      nanoReviewEl.hidden = false;
      nanoReviewEl.innerHTML = `
        ${warningsHtml}
        <div class="studio-nano-review-head">
          <span>${esc(nanoLastResult.summary)}</span>
          <button type="button" class="studio-mini-btn" id="studio-nano-discard">Dismiss</button>
        </div>
      `;
      nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-discard')?.addEventListener('click', clearNanoStagedProposals);
      return;
    }

    const cardsHtml = nanoProposals
      .map((p) => {
        const checked = nanoApprovedIds.has(p.id);
        const diffsHtml = p.diffs
          .map(
            (d) => `
              <div class="studio-nano-diff-row">
                <span class="studio-nano-diff-label">${esc(d.label)}</span>
                <span class="studio-nano-diff-before">${esc(d.before)}</span>
                <span aria-hidden="true">→</span>
                <span class="studio-nano-diff-after">${esc(d.after)}</span>
              </div>`
          )
          .join('');
        return `
          <label class="studio-nano-card ${checked ? 'is-checked' : ''}">
            <input type="checkbox" class="studio-nano-check" data-prop-id="${esc(p.id)}" ${checked ? 'checked' : ''} />
            <div class="studio-nano-card-body">
              <div class="studio-nano-card-top">
                <span class="studio-nano-badge">${esc(p.badge)}</span>
                <strong>${esc(p.title)}</strong>
                ${p.reason ? `<span class="studio-pane-hint">· ${esc(p.reason)}</span>` : ''}
              </div>
              <div class="studio-nano-diffs">${diffsHtml}</div>
            </div>
          </label>
        `;
      })
      .join('');

    nanoReviewEl.hidden = false;
    nanoReviewEl.innerHTML = `
      ${warningsHtml}
      <div class="studio-nano-review-head">
        <div>
          <strong>Staged Suggestions (${approvedCount}/${total} selected)</strong>
          <span class="studio-pane-hint" style="display:block;">${esc(nanoLastResult.summary)}</span>
        </div>
        <div class="studio-nano-review-actions">
          <button type="button" class="studio-mini-btn" id="studio-nano-select-all">Select All</button>
          <button type="button" class="studio-mini-btn" id="studio-nano-clear-all">Clear</button>
          <button type="button" class="studio-btn studio-btn-primary" id="studio-nano-apply" ${approvedCount === 0 ? 'disabled' : ''}>
            Apply Approved (${approvedCount})
          </button>
          <button type="button" class="studio-mini-btn studio-mini-danger" id="studio-nano-discard">Discard</button>
        </div>
      </div>
      <div class="studio-nano-list">${cardsHtml}</div>
    `;

    nanoReviewEl.querySelectorAll<HTMLInputElement>('.studio-nano-check').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.propId || '';
        if (!id) return;
        if (chk.checked) nanoApprovedIds.add(id);
        else nanoApprovedIds.delete(id);
        renderNanoReviewList();
      });
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-select-all')?.addEventListener('click', () => {
      nanoProposals.forEach((p) => nanoApprovedIds.add(p.id));
      renderNanoReviewList();
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-clear-all')?.addEventListener('click', () => {
      nanoApprovedIds.clear();
      renderNanoReviewList();
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-discard')?.addEventListener('click', () => {
      clearNanoStagedProposals();
      setStatus('Discarded staged Nano suggestions — cartridge unchanged.');
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-apply')?.addEventListener('click', () => {
      if (!nanoGuideMod || nanoApprovedIds.size === 0) return;
      const { nextSpec, appliedCount } = nanoGuideMod.applyStudioNanoProposals(
        currentSpec,
        nanoProposals,
        nanoApprovedIds,
        { replaceExistingOnDraft: nanoLastResult?.mode === 'draft' }
      );
      if (appliedCount === 0) return;
      currentSpec = nextSpec;
      specCache.set(activeKind, currentSpec);
      activeHotspotIndex = 0;
      clearNanoStagedProposals();
      renderShapesPanel();
      renderForm();
      compileNow(true);
      setStatus(`Applied ${appliedCount} human-approved Nano suggestion${appliedCount === 1 ? '' : 's'} — compiled live.`);
    });
  }

  async function ensureNanoGuideLoaded(forceRecheck = false) {
    if (!nanoGuideMod) {
      nanoHwStatusEl.textContent = 'Loading Guide Me, Nano module…';
      nanoGuideMod = await import('../services/studioNanoGuide');
    }
    syncNanoTemplateHints();
    if (!nanoHwStatus || forceRecheck) {
      nanoHwStatusEl.textContent = 'Checking on-device Gemini Nano availability…';
      nanoHwStatus = await nanoGuideMod.checkStudioNanoAvailability();
    }
    renderNanoHwStatus();
  }

  nanoToggleBtn.addEventListener('click', () => {
    nanoOpen = !nanoOpen;
    nanoPanel.hidden = !nanoOpen;
    nanoToggleBtn.setAttribute('aria-expanded', String(nanoOpen));
    if (nanoOpen) {
      void ensureNanoGuideLoaded(false);
    }
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-close-nano')?.addEventListener('click', () => {
    nanoOpen = false;
    nanoPanel.hidden = true;
    nanoToggleBtn.setAttribute('aria-expanded', 'false');
  });

  nanoModeEnrichBtn.addEventListener('click', () => {
    nanoMode = 'enrich';
    syncNanoTemplateHints();
  });

  nanoModeDraftBtn.addEventListener('click', () => {
    nanoMode = 'draft';
    syncNanoTemplateHints();
  });

  nanoRecheckBtn.addEventListener('click', () => {
    void ensureNanoGuideLoaded(true);
  });

  nanoStopBtn.addEventListener('click', () => {
    if (nanoAbortController) {
      nanoAbortController.abort();
      nanoProgressEl.textContent = 'Stopping after current batch…';
    }
  });

  nanoRunBtn.addEventListener('click', async () => {
    if (nanoRunning) return;
    await ensureNanoGuideLoaded(false);
    if (!nanoGuideMod || !nanoHwStatus?.available) return;

    const promptText = nanoPromptEl.value.trim();
    if (nanoMode === 'draft' && !promptText) {
      nanoProgressEl.textContent = 'Enter a short topic or rough notes first so Nano knows what to draft.';
      nanoPromptEl.focus();
      return;
    }

    nanoRunning = true;
    nanoProposals = [];
    nanoLastResult = null;
    nanoApprovedIds.clear();
    nanoReviewEl.hidden = true;
    nanoAbortController = new AbortController();
    nanoRunBtn.disabled = true;
    nanoRunBtn.textContent = 'Thinking locally…';
    nanoStopBtn.hidden = false;
    nanoProgressEl.textContent = 'Starting on-device Gemini Nano session…';

    try {
      const result = await nanoGuideMod.runStudioNanoGuide({
        spec: currentSpec,
        mode: nanoMode,
        userPrompt: promptText,
        signal: nanoAbortController.signal,
        onProgress: (done, total, msg) => {
          nanoProgressEl.textContent = total > 1 ? `[${done}/${total}] ${msg}` : msg;
        },
      });
      nanoLastResult = result;
      nanoProposals = result.proposals;
      nanoApprovedIds.clear();
      result.proposals.forEach((p) => {
        if (p.defaultApproved) nanoApprovedIds.add(p.id);
      });
      nanoProgressEl.textContent = result.aborted
        ? `Stopped early · ${result.proposals.length} suggestion(s) ready to review.`
        : `Done · ${result.proposals.length} suggestion(s) staged for your review.`;
      renderNanoReviewList();
    } catch (err: any) {
      nanoProgressEl.textContent = `Nano run failed: ${String(err?.message || 'unexpected error')}`;
    } finally {
      nanoRunning = false;
      nanoAbortController = null;
      nanoStopBtn.hidden = true;
      nanoRunBtn.disabled = Boolean(nanoHwStatus && !nanoHwStatus.available);
      nanoRunBtn.textContent = 'Ask Nano for Suggestions';
    }
  });

  notesToggleBtn.addEventListener('click', () => {
    notesOpen = !notesOpen;
    notesPanel.hidden = !notesOpen;
    notesToggleBtn.setAttribute('aria-expanded', String(notesOpen));
    if (notesOpen) notesTextarea.focus();
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-cancel-notes')?.addEventListener('click', () => {
    notesOpen = false;
    notesPanel.hidden = true;
    notesToggleBtn.setAttribute('aria-expanded', 'false');
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-apply-notes')?.addEventListener('click', () => {
    const raw = notesTextarea.value.trim();
    if (!raw) {
      setStatus('Paste a few lines of notes first.', true);
      return;
    }
    currentSpec = parsePlainNotesIntoSpec(raw, activeKind, currentSpec.title, currentSpec.stage);
    specCache.set(activeKind, currentSpec);
    activeHotspotIndex = 0;
    notesOpen = false;
    notesPanel.hidden = true;
    notesToggleBtn.setAttribute('aria-expanded', 'false');
    renderShapesPanel();
    renderForm();
    compileNow(true);
    setStatus('Filled form from plain notes (100% offline).');
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-sample')?.addEventListener('click', () => {
    currentSpec = createDefaultPreset(activeKind);
    specCache.set(activeKind, currentSpec);
    activeHotspotIndex = 0;
    clearNanoStagedProposals();
    renderShapesPanel();
    renderForm();
    compileNow(true);
    setStatus('Loaded starter sample.');
  });

  draftSelectEl.addEventListener('change', () => {
    const selectedId = draftSelectEl.value;
    if (!selectedId) return;
    const found = loadStudioDrafts().find((d) => d.id === selectedId);
    if (!found) return;
    activeKind = found.spec.kind;
    currentSpec = JSON.parse(JSON.stringify(found.spec));
    specCache.set(activeKind, currentSpec);
    activeHotspotIndex = 0;
    clearNanoStagedProposals();
    if (nanoOpen) syncNanoTemplateHints();
    renderTemplateBar();
    renderShapesPanel();
    renderForm();
    compileNow(true);
    setStatus(`Loaded draft "${currentSpec.title}".`);
  });

  // BSL live signing test
  const unsubBsl = subscribeBsl((enabled) => {
    bslBtn.setAttribute('aria-pressed', String(enabled));
    bslBtn.textContent = enabled ? 'BSL Signing: On' : 'Test BSL Avatar';
    bslBtn.classList.toggle('is-active-bsl', enabled);
  });
  bslBtn.classList.toggle('is-active-bsl', getBslEnabled());

  bslBtn.addEventListener('click', () => {
    const wasEnabled = getBslEnabled();
    if (!wasEnabled) {
      setBslEnabled(true);
    } else {
      toggleBsl();
      return;
    }
    const phrase = extractBslSampleSpeech(currentSpec);
    const delayMs = document.querySelector('native-bsl-interpreter') ? 80 : 480;
    window.setTimeout(() => {
      if (getBslEnabled()) {
        broadcastBslSpeech({ subtitle: phrase, isSpeaking: true });
      }
    }, delayMs);
    setExportFeedback('Procedural BSL avatar active — signing your authored content live.');
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-reload')?.addEventListener('click', () => {
    compileNow(true);
    setExportFeedback('Preview refreshed.');
  });

  // Save to Vault (top button + export grid button)
  const handleSaveVault = () => {
    const res = saveCurrentToVault();
    if (!res) {
      setExportFeedback('Could not compile cartridge before saving.', true);
      return;
    }
    setExportFeedback(`Saved "${currentSpec.title}" to Local Vault (${res.kb} KB .astb). Ready in Player & Classroom Beacon.`);
  };
  root.querySelector<HTMLButtonElement>('#studio-btn-save-top')?.addEventListener('click', handleSaveVault);
  root.querySelector<HTMLButtonElement>('#studio-exp-vault')?.addEventListener('click', handleSaveVault);

  // Download .astb binary
  root.querySelector<HTMLButtonElement>('#studio-exp-astb')?.addEventListener('click', () => {
    compileNow(false, true);
    if (!compiled || !compiledBytes) {
      setExportFeedback('Fix compile issues before exporting .astb.', true);
      return;
    }
    downloadAstbBinary(compiled.id, compiledBytes);
    setExportFeedback(`Downloaded ${compiled.id}.astb (${(compiledBytes.byteLength / 1024).toFixed(1)} KB).`);
  });

  // Export standalone offline .html applet via Lumina player bridge
  root.querySelector<HTMLButtonElement>('#studio-exp-html')?.addEventListener('click', () => {
    if (!iframeReady || !iframeEl.contentWindow) {
      setExportFeedback('Waiting for live preview stage to finish loading…', true);
      return;
    }
    pushCompiledToIframe();
    window.setTimeout(() => {
      iframeEl.contentWindow?.postMessage({ type: 'EXPORT_STANDALONE_APPLET' }, '*');
      setExportFeedback(`Generated standalone offline HTML applet for "${currentSpec.title}".`);
    }, 150);
  });

  // Embed snippet panel + copy
  root.querySelector<HTMLButtonElement>('#studio-exp-embed')?.addEventListener('click', () => {
    embedOpen = !embedOpen;
    embedPanel.hidden = !embedOpen;
    if (embedOpen) updateEmbedSnippet();
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-copy-embed')?.addEventListener('click', () => {
    const code = embedCodeEl.textContent || '';
    if (!navigator.clipboard?.writeText) {
      setExportFeedback('Clipboard unavailable — select and copy the snippet below.');
      return;
    }
    navigator.clipboard
      .writeText(code)
      .then(() => setExportFeedback('Copied embed snippet to clipboard.'))
      .catch(() => setExportFeedback('Could not copy automatically — select the snippet below.'));
  });

  // Direct A4 PDF Handout (lazy-loaded on click)
  const pdfBtn = root.querySelector<HTMLButtonElement>('#studio-exp-pdf')!;
  pdfBtn.addEventListener('click', () => {
    compileNow(false, true);
    if (!compiled || !compiledBytes) {
      setExportFeedback('Compile cartridge before generating PDF.', true);
      return;
    }
    const targetCompiled = compiled;
    const targetBytes = compiledBytes;
    pdfBtn.disabled = true;
    pdfBtn.textContent = 'Building PDF…';
    void Promise.all([
      import('../utils/cartridgeDocEngine'),
      import('../utils/microPdfWriter'),
    ])
      .then(([{ buildCartridgeDocModelFromScene }, { downloadLabSheetPdf }]) => {
        const scene = decompileBytecodeToScene(targetBytes);
        const docModel = buildCartridgeDocModelFromScene(scene, {
          id: targetCompiled.id,
          title: targetCompiled.title,
          stage: targetCompiled.stage,
          category: 'Lumina Studio',
          format: cartridgeTypeForKind(targetCompiled.kind),
          svgMarkup: targetCompiled.svgText,
          astText: targetCompiled.astText,
          sourceByteSize: targetBytes.byteLength,
        });
        const { bytes, filename } = downloadLabSheetPdf(docModel, {
          includeDiagram: true,
          includeAnswerKey: true,
          inkSaver: false,
          allCircuitProjects: false,
          activeProjectIndex: 0,
        });
        setExportFeedback(`Downloaded ${filename} (${(bytes / 1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`);
      })
      .catch((err) => {
        setExportFeedback(`Could not generate PDF: ${err?.message || 'unexpected error'}`, true);
      })
      .finally(() => {
        pdfBtn.disabled = false;
        pdfBtn.textContent = 'A4 PDF Handout';
      });
  });

  // Open in full Lumina Player or Code Studio
  root.querySelector<HTMLButtonElement>('#studio-exp-open-player')?.addEventListener('click', () => {
    const res = saveCurrentToVault();
    const targetId = res?.id || lastSavedVaultId;
    if (targetId) {
      void navigate(`media-player?preset=${encodeURIComponent(targetId)}`);
    }
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-code-studio')?.addEventListener('click', () => {
    const res = saveCurrentToVault();
    const targetId = res?.id || lastSavedVaultId;
    if (targetId) {
      void navigate(`media-player?preset=${encodeURIComponent(targetId)}&tool=create`);
    }
  });

  // Cleanup subscription if route unmounts
  const observer = new MutationObserver(() => {
    if (!document.body.contains(root)) {
      if (nanoAbortController) {
        nanoAbortController.abort();
        nanoAbortController = null;
      }
      unsubBsl();
      window.removeEventListener('message', handleIframeMessage);
      if (compileTimer !== null) window.clearTimeout(compileTimer);
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial mount
  populateDraftSelector();
  renderTemplateBar();
  renderShapesPanel();
  renderForm();
  compileNow(false);

  return root;
}
