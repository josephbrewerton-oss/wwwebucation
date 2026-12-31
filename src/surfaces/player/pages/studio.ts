// src/pages/studio.ts
/**
 * Lumina Cartridge Studio — Zero-Code Visual Authoring Workspace
 *
 * Lazy-loaded on `/studio` (0 bytes added to initial SPA boot shell).
 * Coordinates all 7 deterministic zero-JS skill compilers (`skillCartridgeCompilers.ts`)
 * with live Lumina Player preview, live BSL avatar signing test, offline plain-notes
 * auto-fill, and 1-click Vault / .astb / standalone offline .html / Embed / A4 PDF export.
 *
 * Heavy interactive editors (Hotspot BYO-SVG Pin Placer, Drag-Match BYO-SVG, Crossword,
 * Interactive Map & BYO-SVG Atlas) plus collapsible Shared Shapes & Guide Me, Nano panels
 * are split into lazy modules under `src/components/studio/` and loaded strictly on demand.
 */
import '../../../css/studio.css';
import { getBaseUrl } from '../../../utils/url';
import { navigate } from '../../../router';
import {
  compileAnySkillCartridge,
  type AnySkillCartridgeSpec,
  type SkillCartridgeKind,
  type CompiledSkillCartridge,
} from '../services/skillCartridgeCompilers';
import { createCustomCartridge, initCartridgeVault } from '../../../services/cartridgeStore';
import { wireAccessibleTablist, syncTablistRovingTabindex } from '../../../utils/accessibleTablist';
import {
  getBslEnabled,
  setBslEnabled,
  toggleBsl,
  subscribeBsl,
  broadcastBslSpeech,
} from '../../bsl/store/bslGlobalStore';
import {
  STUDIO_TEMPLATES,
  createDefaultPreset,
  parsePlainNotesIntoSpec,
} from '../data/studioPresets';
import {
  cartridgeTypeForKind,
  clearStudioAutosave,
  createSpecHistoryStack,
  deleteStudioDraft,
  duplicateStudioDraft,
  esc,
  extractBslSampleSpeech,
  loadStudioAutosave,
  loadStudioDrafts,
  saveStudioAutosave,
  saveStudioDraft,
  specSupportsShapes,
  type StudioEditorContext,
} from '../components/studio/studioEditorContext';
import {
  renderScenarioForm,
  renderSlideDeckForm,
  renderStorybookForm,
} from '../components/studio/standardEditors';
import type { HotspotEditorState } from '../components/studio/hotspotEditor';
import type { DragMatchEditorState } from '../components/studio/dragMatchEditor';
import type { InteractiveMapEditorState } from '../components/studio/interactiveMapEditor';
import type { StudioNanoPanelController } from '../components/studio/nanoPanelController';
import type { ImportedCartridgePayload } from '../components/studio/importAuditPanel';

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

  // Per-editor lightweight UI states & lazy module caches
  const hotspotState: HotspotEditorState = { activeHotspotIndex: 0 };
  const dragMatchState: DragMatchEditorState = { activeZoneIndex: 0 };
  let interactiveMapState: InteractiveMapEditorState | null = null;

  let hotspotEditorMod: typeof import('../components/studio/hotspotEditor') | null = null;
  let dragMatchEditorMod: typeof import('../components/studio/dragMatchEditor') | null = null;
  let crosswordEditorMod: typeof import('../components/studio/crosswordEditor') | null = null;
  let interactiveMapEditorMod: typeof import('../components/studio/interactiveMapEditor') | null = null;
  let basicLabEditorMod: typeof import('../components/studio/basicLabEditor') | null = null;
  let shapesPanelMod: typeof import('../components/studio/shapesPanel') | null = null;
  let v270PanelMod: typeof import('../components/studio/v270EnhancementsPanel') | null = null;
  let importAuditMod: typeof import('../components/studio/importAuditPanel') | null = null;
  let nanoPanelCtrl: StudioNanoPanelController | null = null;
  let nanoPanelPromise: Promise<StudioNanoPanelController> | null = null;
  let renderGeneration = 0;

  const specHistory = createSpecHistoryStack(40);
  specHistory.reset(currentSpec);

  let compiled: CompiledSkillCartridge | null = null;
  let compiledSourceBytes = 0;
  let compiledBytes: Uint8Array | null = null;
  let iframeReady = false;
  let compileTimer: number | null = null;
  let notesOpen = false;
  let nanoOpen = false;
  let shapesOpen = false;
  let v270Open = false;
  let importAuditOpen = false;
  let embedOpen = false;
  let visualStageOpen = false;
  let stageAstOverride: string | null = null;
  let stageSvgOverride: string | null = null;
  let remixSourceLabel: string | null = null;
  let lastSavedVaultId: string | null = null;
  let suppressHistoryPush = false;

  void initCartridgeVault().catch(() => {});

  // Build static outer chrome once; dynamic sections re-render cleanly inside dedicated slots
  root.innerHTML = `
    <header class="studio-header">
      <div class="studio-header-main">
        <div class="studio-breadcrumb">
          <span>WWWebucation</span>
          <span aria-hidden="true">/</span>
          <span>Lumina Studio v2.7.0</span>
          <span aria-hidden="true">·</span>
          <span id="studio-live-metrics" class="studio-metrics-text">Compiling…</span>
        </div>
        <h1>Lumina Cartridge Studio</h1>
        <p class="studio-subtitle">
          Author interactive, offline-first Lumina v2.7.0 vector cartridges in plain forms—add checkpoints, procedural audio, visual stage motions &amp; click actions, remix existing lessons, and export anywhere.
        </p>
      </div>
      <div class="studio-header-actions">
        <label class="studio-draft-picker-wrap">
          <span class="sr-only">Load saved studio draft</span>
          <select id="studio-draft-select" class="studio-select" aria-label="Load saved studio draft">
            <option value="">Saved Drafts…</option>
          </select>
        </label>
        <button type="button" id="studio-btn-dup-draft" class="studio-btn studio-btn-ghost" disabled title="Duplicate selected draft">
          Copy Draft
        </button>
        <button type="button" id="studio-btn-del-draft" class="studio-btn studio-btn-ghost" disabled title="Delete selected draft">
          Delete
        </button>
        <button type="button" id="studio-btn-toggle-import" class="studio-btn studio-btn-ghost" aria-expanded="false">
          Import / Audit
        </button>
        <button type="button" id="studio-btn-save-top" class="studio-btn studio-btn-primary">
          Save to Vault
        </button>
      </div>
    </header>

    <div id="studio-autosave-banner" class="studio-notes-panel" hidden style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="studio-autosave-msg" style="font-size:0.84rem; font-weight:600;"></span>
        <div style="display:flex; gap:6px;">
          <button type="button" id="studio-autosave-restore" class="studio-btn studio-btn-primary">Restore Unsaved Work</button>
          <button type="button" id="studio-autosave-dismiss" class="studio-btn studio-btn-ghost">Dismiss</button>
        </div>
      </div>
    </div>

    <nav class="studio-template-bar" aria-label="Cartridge templates">
      <div class="studio-template-tabs" role="tablist" id="studio-template-tabs"></div>
      <div class="studio-template-meta" id="studio-template-summary"></div>
    </nav>

    <div class="studio-mobile-view-switch" role="group" aria-label="Switch Studio pane on smaller screens">
      <button type="button" id="studio-mobile-pane-editor" class="studio-mobile-switch-btn is-active" aria-pressed="true">
        1. Edit Form
      </button>
      <button type="button" id="studio-mobile-pane-preview" class="studio-mobile-switch-btn" aria-pressed="false">
        2. Live Preview &amp; Export
      </button>
    </div>

    <div class="studio-workspace" data-mobile-pane="editor">
      <section class="studio-editor-pane" id="studio-editor-tabpanel" role="tabpanel" aria-label="Cartridge editor">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>1. Author Content</h2>
            <span class="studio-pane-hint" id="studio-editor-stats">Live Lumina v2.7.0 compiler</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-undo" class="studio-btn studio-btn-ghost" disabled title="Undo form change (Ctrl+Z)">
              Undo
            </button>
            <button type="button" id="studio-btn-redo" class="studio-btn studio-btn-ghost" disabled title="Redo form change (Ctrl+Shift+Z)">
              Redo
            </button>
            <button type="button" id="studio-btn-toggle-v270" class="studio-btn studio-btn-ghost" aria-expanded="false">
              v2.7.0 Mastery &amp; Audio
            </button>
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

        <div id="studio-remix-banner" class="studio-notes-panel" hidden style="border-color:#0284c7;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div>
              <strong id="studio-remix-title" style="font-size:0.86rem;">Remix Mode Active</strong>
              <span class="studio-pane-hint" style="display:block;">Editing imported cartridge safely in Visual Stage &amp; AST/Nano Dock. Template forms below are paused so your imported cartridge cannot be overwritten.</span>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" id="studio-remix-open-ast" class="studio-mini-btn">Edit AST / Nano</button>
              <button type="button" id="studio-remix-exit" class="studio-mini-btn studio-mini-danger">Exit Remix Mode</button>
            </div>
          </div>
        </div>

        <div id="studio-import-audit-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Import, Remix &amp; Live Preflight Audit</strong>
              <span class="studio-pane-hint" style="display:block;">Open local <code>.astb</code> / <code>.ast</code> / <code>.svg</code> files, remix any curriculum or Vault cartridge, and run real <code>verifyCartridge</code> checks.</span>
            </div>
            <button type="button" id="studio-btn-close-import" class="studio-mini-btn">Close</button>
          </div>
          <div id="studio-import-audit-body"></div>
        </div>

        <div id="studio-v270-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Lumina v2.7.0 Mastery, Audio &amp; Links</strong>
              <span class="studio-pane-hint" style="display:block;">Add remediation checkpoints, procedural Web Audio themes, cross-cartridge jump chips, and review persisted Visual Stage behaviours.</span>
            </div>
            <button type="button" id="studio-btn-close-v270" class="studio-mini-btn">Close</button>
          </div>
          <div id="studio-v270-body"></div>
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
            <button type="button" id="studio-exp-audit" class="studio-btn studio-btn-ghost">
              Preflight Audit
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
  const shapesPanel = root.querySelector<HTMLDivElement>('#studio-shapes-panel')!;
  const shapesToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-shapes')!;
  const shapesBodyEl = root.querySelector<HTMLDivElement>('#studio-shapes-body')!;
  const v270Panel = root.querySelector<HTMLDivElement>('#studio-v270-panel')!;
  const v270ToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-v270')!;
  const v270BodyEl = root.querySelector<HTMLDivElement>('#studio-v270-body')!;
  const importAuditPanel = root.querySelector<HTMLDivElement>('#studio-import-audit-panel')!;
  const importAuditToggleBtn = root.querySelector<HTMLButtonElement>('#studio-btn-toggle-import')!;
  const importAuditBodyEl = root.querySelector<HTMLDivElement>('#studio-import-audit-body')!;
  const remixBannerEl = root.querySelector<HTMLDivElement>('#studio-remix-banner')!;
  const remixTitleEl = root.querySelector<HTMLElement>('#studio-remix-title')!;
  const autosaveBannerEl = root.querySelector<HTMLDivElement>('#studio-autosave-banner')!;
  const autosaveMsgEl = root.querySelector<HTMLSpanElement>('#studio-autosave-msg')!;
  const undoBtn = root.querySelector<HTMLButtonElement>('#studio-btn-undo')!;
  const redoBtn = root.querySelector<HTMLButtonElement>('#studio-btn-redo')!;
  const dupDraftBtn = root.querySelector<HTMLButtonElement>('#studio-btn-dup-draft')!;
  const delDraftBtn = root.querySelector<HTMLButtonElement>('#studio-btn-del-draft')!;
  const embedPanel = root.querySelector<HTMLDivElement>('#studio-embed-panel')!;
  const embedCodeEl = root.querySelector<HTMLPreElement>('#studio-embed-code')!;
  const workspaceEl = root.querySelector<HTMLDivElement>('.studio-workspace')!;
  const visualStageBtn = root.querySelector<HTMLButtonElement>('#studio-btn-visual-stage')!;
  const motionSandboxBtn = root.querySelector<HTMLButtonElement>('#studio-btn-motion-sandbox')!;
  const astDockBtn = root.querySelector<HTMLButtonElement>('#studio-btn-ast-dock')!;

  function updateHistoryButtons() {
    undoBtn.disabled = !specHistory.canUndo();
    redoBtn.disabled = !specHistory.canRedo();
  }

  function updateDraftActionButtons() {
    const hasSel = Boolean(draftSelectEl.value);
    dupDraftBtn.disabled = !hasSel;
    delDraftBtn.disabled = !hasSel;
  }

  function updateRemixBanner() {
    const active = Boolean(remixSourceLabel);
    remixBannerEl.hidden = !active;
    formHostEl.style.opacity = active ? '0.45' : '';
    formHostEl.style.pointerEvents = active ? 'none' : '';
    if (active) {
      remixTitleEl.textContent = `Remix Mode · ${remixSourceLabel}`;
    }
  }

  function updateV270ButtonLabel() {
    const cpCount = Array.isArray(currentSpec.checkpoints) ? currentSpec.checkpoints.length : 0;
    const lnkCount = Array.isArray(currentSpec.links) ? currentSpec.links.length : 0;
    const fxCount =
      (Array.isArray(currentSpec.motions) ? currentSpec.motions.length : 0) +
      (Array.isArray(currentSpec.interactions) ? currentSpec.interactions.length : 0);
    const total = cpCount + lnkCount + fxCount;
    v270ToggleBtn.textContent =
      total > 0 ? `v2.7.0 Mastery (${total})` : 'v2.7.0 Mastery & Audio';
  }

  function renderV270Panel() {
    updateV270ButtonLabel();
    if (!v270Open) return;
    const v270Ctx = {
      bodyEl: v270BodyEl,
      getCurrentSpec: () => currentSpec,
      updateBadgeLabel: updateV270ButtonLabel,
      compileNow,
      scheduleCompile,
      setStatus,
    };
    if (v270PanelMod) {
      v270PanelMod.renderV270EnhancementsBody(v270Ctx);
      return;
    }
    v270BodyEl.innerHTML = '<p class="studio-pane-hint">Loading Lumina v2.7.0 Mastery &amp; Audio panel…</p>';
    void import('../components/studio/v270EnhancementsPanel')
      .then((mod) => {
        v270PanelMod = mod;
        if (v270Open) mod.renderV270EnhancementsBody(v270Ctx);
      })
      .catch((err) => setStatus(`Could not load Mastery panel: ${err?.message || 'error'}`, true));
  }

  function applyImportedCartridge(payload: ImportedCartridgePayload) {
    remixSourceLabel = payload.sourceLabel;
    stageAstOverride = payload.astText;
    stageSvgOverride = payload.svgText;
    compiled = {
      id: payload.id,
      title: payload.title,
      stage: payload.stage,
      kind: activeKind,
      astText: payload.astText,
      svgText: payload.svgText,
      stats: `${payload.sourceLabel} · Remix Mode`,
    };
    updateRemixBanner();
    applyCompiledBytesAndMetrics(payload.astText, payload.svgText, `${payload.sourceLabel} · Remix Mode`);
    pushCompiledToIframe();
    setVisualStageWorkspace(true, false);
    window.setTimeout(() => {
      if (iframeReady && iframeEl.contentWindow) {
        iframeEl.contentWindow.postMessage({ type: 'SET_VISUAL_STAGE_MODE', enabled: true }, '*');
      }
    }, 140);
    setStatus(`Opened "${payload.title}" in Remix Mode. Edit in Visual Stage or AST/Nano Dock.`);
  }

  function renderImportAuditPanel() {
    if (!importAuditOpen) return;
    const iaCtx = {
      bodyEl: importAuditBodyEl,
      getCompiledSnapshot: () =>
        compiled
          ? { id: compiled.id, title: compiled.title, astText: compiled.astText, svgText: compiled.svgText }
          : null,
      onImportCartridge: applyImportedCartridge,
      setStatus,
    };
    if (importAuditMod) {
      importAuditMod.renderImportAuditPanelBody(iaCtx);
      return;
    }
    importAuditBodyEl.innerHTML = '<p class="studio-pane-hint">Loading Import, Remix &amp; Preflight Audit…</p>';
    void import('../components/studio/importAuditPanel')
      .then((mod) => {
        importAuditMod = mod;
        if (importAuditOpen) mod.renderImportAuditPanelBody(iaCtx);
      })
      .catch((err) => setStatus(`Could not load Import/Audit panel: ${err?.message || 'error'}`, true));
  }

  function setStatus(msg: string, isError = false) {
    statusLineEl.textContent = msg;
    statusLineEl.classList.toggle('is-error', isError);
  }

  function setExportFeedback(msg: string, isError = false) {
    exportFeedbackEl.textContent = msg;
    exportFeedbackEl.classList.toggle('is-error', isError);
  }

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
    if (!shapesOpen || !specSupportsShapes(currentSpec)) return;
    const shapesCtx = {
      shapesBodyEl,
      getCurrentSpec: () => currentSpec,
      updateShapesButtonLabel,
      compileNow,
      scheduleCompile,
      setStatus,
    };
    if (shapesPanelMod) {
      shapesPanelMod.renderShapesPanelBody(shapesCtx);
      return;
    }
    shapesBodyEl.innerHTML = '<p class="studio-pane-hint">Loading Shared Shapes palette…</p>';
    void import('../components/studio/shapesPanel')
      .then((mod) => {
        shapesPanelMod = mod;
        if (shapesOpen && specSupportsShapes(currentSpec)) {
          mod.renderShapesPanelBody(shapesCtx);
        }
      })
      .catch((err) => {
        setStatus(`Could not load Shared Shapes: ${err?.message || 'unexpected error'}`, true);
      });
  }

  function ensureNanoController(): Promise<StudioNanoPanelController> {
    if (nanoPanelCtrl) return Promise.resolve(nanoPanelCtrl);
    if (!nanoPanelPromise) {
      nanoPanelPromise = import('../components/studio/nanoPanelController').then(
        ({ createStudioNanoPanelController }) => {
          nanoPanelCtrl = createStudioNanoPanelController({
            panelEl: nanoPanel,
            getActiveKind: () => activeKind,
            getCurrentSpec: () => currentSpec,
            setStatus,
            onApplySpec: (nextSpec, appliedCount) => {
              currentSpec = nextSpec;
              specCache.set(activeKind, currentSpec);
              hotspotState.activeHotspotIndex = 0;
              dragMatchState.activeZoneIndex = 0;
              renderShapesPanel();
              renderForm();
              compileNow(true);
              setStatus(
                `Applied ${appliedCount} human-approved Nano suggestion${appliedCount === 1 ? '' : 's'} — compiled live.`
              );
            },
          });
          return nanoPanelCtrl;
        }
      );
    }
    return nanoPanelPromise;
  }

  function populateDraftSelector(selectedId = '') {
    const drafts = loadStudioDrafts();
    draftSelectEl.innerHTML =
      `<option value="">Saved Drafts (${drafts.length})</option>` +
      drafts
        .map(
          (d) =>
            `<option value="${esc(d.id)}" ${d.id === selectedId ? 'selected' : ''}>${esc(d.spec.title || d.id)} (${esc(d.spec.kind)})</option>`
        )
        .join('');
    updateDraftActionButtons();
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
    compiledBytes = null;
    const enc = new TextEncoder();
    compiledSourceBytes = enc.encode(astText).byteLength + enc.encode(svgText).byteLength;
    const kb = (compiledSourceBytes / 1024).toFixed(1);
    const savingsPct = Math.max(99.0, 100 - (compiledSourceBytes / (150 * 1024 * 1024)) * 100).toFixed(2);
    liveMetricsEl.textContent = `${kb} KB .ast + .svg · ${savingsPct}% smaller than 150 MB SCORM`;
    sizeReadoutEl.textContent = `${kb} KB src`;
    editorStatsEl.textContent = compiled.stats;
    setStatus('');
    updateEmbedSnippet();
  }

  function compileNow(pushToPlayer = true, preserveStageOverride = false) {
    try {
      const keepOverride = Boolean((preserveStageOverride || remixSourceLabel) && stageAstOverride && compiled);
      if (keepOverride && stageAstOverride && compiled) {
        applyCompiledBytesAndMetrics(stageAstOverride, stageSvgOverride || compiled.svgText);
        if (pushToPlayer) pushCompiledToIframe();
        if (importAuditOpen) renderImportAuditPanel();
        return;
      }
      stageAstOverride = null;
      stageSvgOverride = null;
      compiled = compileAnySkillCartridge(currentSpec);
      applyCompiledBytesAndMetrics(compiled.astText, compiled.svgText);
      if (!suppressHistoryPush) {
        specHistory.push(currentSpec);
        updateHistoryButtons();
        saveStudioAutosave(currentSpec);
      }
      updateV270ButtonLabel();
      if (pushToPlayer) {
        pushCompiledToIframe();
      }
      if (importAuditOpen) renderImportAuditPanel();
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

  const editorCtx: StudioEditorContext = {
    formHostEl,
    getCurrentSpec: () => currentSpec,
    renderForm: () => renderForm(),
    compileNow,
    scheduleCompile,
    setStatus,
  };

  function saveCurrentToVault(): { id: string; kb: string; title: string } | null {
    compileNow(false, true);
    if (!compiled || compiledSourceBytes <= 0) return null;
    const hasCheckpoints = Array.isArray(currentSpec.checkpoints) && currentSpec.checkpoints.length > 0;
    const remixTypeMatch = remixSourceLabel
      ? compiled.astText.match(/:type\s+"(Sim|Slide|Film|App)"/i)
      : null;
    const resolvedType = remixSourceLabel
      ? ((remixTypeMatch?.[1] as 'Sim' | 'Slide' | 'Film' | 'App') || 'Sim')
      : cartridgeTypeForKind(compiled.kind, hasCheckpoints);
    const created = createCustomCartridge({
      title: compiled.title,
      category: 'Lumina Studio',
      stage: compiled.stage,
      desc: `${compiled.stats} — Authored in Lumina Studio v2.7.0`,
      type: resolvedType,
      svgMarkup: compiled.svgText,
      astSource: compiled.astText,
    });
    lastSavedVaultId = created.id;
    if (!remixSourceLabel) {
      saveStudioDraft(created.id, currentSpec);
      clearStudioAutosave();
      populateDraftSelector(created.id);
    }
    const kb = ((compiledBytes?.byteLength || compiledSourceBytes) / 1024).toFixed(1);
    return { id: created.id, kb, title: compiled.title };
  }

  const editorTabpanelEl = root.querySelector<HTMLElement>('#studio-editor-tabpanel');

  function activateTemplateKind(nextKind: SkillCartridgeKind, restoreFocus = false) {
    if (!nextKind || (nextKind === activeKind && !remixSourceLabel)) return;
    if (remixSourceLabel) {
      remixSourceLabel = null;
      stageAstOverride = null;
      stageSvgOverride = null;
      updateRemixBanner();
    }
    specCache.set(activeKind, currentSpec);
    activeKind = nextKind;
    currentSpec = specCache.get(nextKind) || createDefaultPreset(nextKind);
    specCache.set(nextKind, currentSpec);
    hotspotState.activeHotspotIndex = 0;
    dragMatchState.activeZoneIndex = 0;
    specHistory.reset(currentSpec);
    updateHistoryButtons();
    nanoPanelCtrl?.clearStagedProposals();
    if (nanoOpen) nanoPanelCtrl?.syncTemplateHints();
    renderTemplateBar();
    renderShapesPanel();
    renderV270Panel();
    renderForm();
    compileNow(true);
    if (restoreFocus) {
      templateTabsEl.querySelector<HTMLButtonElement>(`[data-kind="${nextKind}"]`)?.focus();
    }
  }

  wireAccessibleTablist(templateTabsEl, {
    orientation: 'horizontal',
    onActivate: (tab) => {
      const nextKind = tab.dataset.kind as SkillCartridgeKind;
      if (nextKind) activateTemplateKind(nextKind, true);
    },
  });

  // --- Render Template Switcher ---
  function renderTemplateBar() {
    templateTabsEl.innerHTML = STUDIO_TEMPLATES.map((t) => {
      const isActive = t.kind === activeKind;
      const tabId = `studio-tpl-tab-${t.kind}`;
      return `
        <button
          type="button"
          id="${esc(tabId)}"
          role="tab"
          aria-selected="${String(isActive)}"
          aria-controls="studio-editor-tabpanel"
          tabindex="${isActive ? '0' : '-1'}"
          data-kind="${esc(t.kind)}"
          class="studio-tab-btn${isActive ? ' is-active' : ''}"
        >
          ${esc(t.shortLabel)}
        </button>
      `;
    }).join('');
    if (editorTabpanelEl) {
      editorTabpanelEl.setAttribute('aria-labelledby', `studio-tpl-tab-${activeKind}`);
    }
    syncTablistRovingTabindex(templateTabsEl);

    const activeMeta = STUDIO_TEMPLATES.find((t) => t.kind === activeKind)!;
    templateSummaryEl.innerHTML = `
      <strong>${esc(activeMeta.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${esc(activeMeta.summary)}</span>
    `;

    templateTabsEl.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextKind = btn.dataset.kind as SkillCartridgeKind;
        if (nextKind) activateTemplateKind(nextKind, false);
      });
    });
  }

  // --- Form Dispatcher (Synchronous Standard Editors + Race-Safe Lazy Heavy Editors) ---
  function renderForm() {
    const gen = ++renderGeneration;
    const spec = currentSpec;

    switch (spec.kind) {
      case 'slide-deck':
        renderSlideDeckForm(spec, editorCtx);
        return;
      case 'scenario-quiz':
        renderScenarioForm(spec, editorCtx);
        return;
      case 'storybook':
        renderStorybookForm(spec, editorCtx);
        return;
      case 'hotspot-diagram':
        if (hotspotEditorMod) {
          hotspotEditorMod.renderHotspotForm(spec, editorCtx, hotspotState);
          return;
        }
        formHostEl.innerHTML = '<p class="studio-pane-hint">Loading Hotspot Diagram editor…</p>';
        void import('../components/studio/hotspotEditor')
          .then((mod) => {
            hotspotEditorMod = mod;
            if (gen === renderGeneration && currentSpec.kind === 'hotspot-diagram') {
              mod.renderHotspotForm(currentSpec, editorCtx, hotspotState);
            }
          })
          .catch((err) => setStatus(`Could not load Hotspot editor: ${err?.message || 'error'}`, true));
        return;
      case 'drag-bucket':
      case 'drag-order': {
        const expectedKind = spec.kind;
        if (dragMatchEditorMod) {
          dragMatchEditorMod.renderDragMatchForm(spec, editorCtx, dragMatchState);
          return;
        }
        formHostEl.innerHTML = '<p class="studio-pane-hint">Loading Drag-Match editor…</p>';
        void import('../components/studio/dragMatchEditor')
          .then((mod) => {
            dragMatchEditorMod = mod;
            if (gen === renderGeneration && currentSpec.kind === expectedKind) {
              mod.renderDragMatchForm(currentSpec, editorCtx, dragMatchState);
            }
          })
          .catch((err) => setStatus(`Could not load Drag-Match editor: ${err?.message || 'error'}`, true));
        return;
      }
      case 'crossword':
        if (crosswordEditorMod) {
          crosswordEditorMod.renderCrosswordForm(spec, editorCtx);
          return;
        }
        formHostEl.innerHTML = '<p class="studio-pane-hint">Loading Crossword editor…</p>';
        void import('../components/studio/crosswordEditor')
          .then((mod) => {
            crosswordEditorMod = mod;
            if (gen === renderGeneration && currentSpec.kind === 'crossword') {
              mod.renderCrosswordForm(currentSpec, editorCtx);
            }
          })
          .catch((err) => setStatus(`Could not load Crossword editor: ${err?.message || 'error'}`, true));
        return;
      case 'interactive-map':
        if (interactiveMapEditorMod) {
          if (!interactiveMapState) {
            interactiveMapState = interactiveMapEditorMod.createInteractiveMapEditorState();
          }
          interactiveMapEditorMod.renderInteractiveMapForm(spec, editorCtx, interactiveMapState);
          return;
        }
        formHostEl.innerHTML = '<p class="studio-pane-hint">Loading Interactive Map &amp; BYO-SVG editor…</p>';
        void import('../components/studio/interactiveMapEditor')
          .then((mod) => {
            interactiveMapEditorMod = mod;
            if (!interactiveMapState) {
              interactiveMapState = mod.createInteractiveMapEditorState();
            }
            if (gen === renderGeneration && currentSpec.kind === 'interactive-map') {
              mod.renderInteractiveMapForm(currentSpec, editorCtx, interactiveMapState);
            }
          })
          .catch((err) => setStatus(`Could not load Interactive Map editor: ${err?.message || 'error'}`, true));
        return;
      case 'basic-lab':
        if (basicLabEditorMod) {
          basicLabEditorMod.renderBasicLabForm(spec, editorCtx);
          return;
        }
        formHostEl.innerHTML = '<p class="studio-pane-hint">Loading BBC / Classic BASIC editor…</p>';
        void import('../components/studio/basicLabEditor')
          .then((mod) => {
            basicLabEditorMod = mod;
            if (gen === renderGeneration && currentSpec.kind === 'basic-lab') {
              mod.renderBasicLabForm(currentSpec, editorCtx);
            }
          })
          .catch((err) => setStatus(`Could not load BBC BASIC editor: ${err?.message || 'error'}`, true));
        return;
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
      if (!remixSourceLabel) {
        if (Array.isArray(e.data.shapes) && specSupportsShapes(currentSpec)) {
          currentSpec.shapes = e.data.shapes.map((s: any) => ({ ...s }));
          updateShapesButtonLabel();
          if (shapesOpen) renderShapesPanel();
        }
        if (Array.isArray(e.data.motions)) {
          currentSpec.motions = e.data.motions.map((m: any) => ({ ...m }));
        }
        if (Array.isArray(e.data.interactions)) {
          currentSpec.interactions = e.data.interactions.map((ix: any) => ({ ...ix }));
        }
        specHistory.push(currentSpec);
        updateHistoryButtons();
        saveStudioAutosave(currentSpec);
        updateV270ButtonLabel();
        if (v270Open) renderV270Panel();
      }
      const mCount = Array.isArray(e.data.motions) ? e.data.motions.length : 0;
      const sCount = Array.isArray(e.data.shapes) ? e.data.shapes.length : 0;
      const iCount = Array.isArray(e.data.interactions) ? e.data.interactions.length : 0;
      try {
        applyCompiledBytesAndMetrics(
          syncedAst,
          stageSvgOverride || (compiled ? compiled.svgText : ''),
          `Visual Stage persisted · ${sCount} shape(s), ${mCount} motion(s)${iCount ? `, ${iCount} click action(s)` : ''}`
        );
        if (importAuditOpen) renderImportAuditPanel();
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
      if (foundIdx >= 0 && interactiveMapEditorMod && interactiveMapState) {
        interactiveMapEditorMod.highlightMapRegionRow(
          editorCtx,
          interactiveMapState,
          foundIdx,
          currentSpec.regions[foundIdx]
        );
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
    remixSourceLabel = 'Visual Motion Sandbox';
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
    updateRemixBanner();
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

  v270ToggleBtn.addEventListener('click', () => {
    v270Open = !v270Open;
    v270Panel.hidden = !v270Open;
    v270ToggleBtn.setAttribute('aria-expanded', String(v270Open));
    if (v270Open) renderV270Panel();
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-close-v270')?.addEventListener('click', () => {
    v270Open = false;
    v270Panel.hidden = true;
    v270ToggleBtn.setAttribute('aria-expanded', 'false');
  });

  const openImportAuditPanel = (forceOpen?: boolean) => {
    importAuditOpen = typeof forceOpen === 'boolean' ? forceOpen : !importAuditOpen;
    importAuditPanel.hidden = !importAuditOpen;
    importAuditToggleBtn.setAttribute('aria-expanded', String(importAuditOpen));
    if (importAuditOpen) renderImportAuditPanel();
  };

  importAuditToggleBtn.addEventListener('click', () => openImportAuditPanel());
  root.querySelector<HTMLButtonElement>('#studio-btn-close-import')?.addEventListener('click', () => openImportAuditPanel(false));
  root.querySelector<HTMLButtonElement>('#studio-exp-audit')?.addEventListener('click', () => {
    openImportAuditPanel(true);
    importAuditPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  root.querySelector<HTMLButtonElement>('#studio-remix-open-ast')?.addEventListener('click', () => {
    if (iframeReady && iframeEl.contentWindow) {
      iframeEl.contentWindow.postMessage({ type: 'OPEN_STUDIO', tab: 'ast' }, '*');
    }
  });

  root.querySelector<HTMLButtonElement>('#studio-remix-exit')?.addEventListener('click', () => {
    remixSourceLabel = null;
    stageAstOverride = null;
    stageSvgOverride = null;
    updateRemixBanner();
    compileNow(true);
    setStatus('Returned to template form editor.');
  });

  function applyHistorySnapshot(next: AnySkillCartridgeSpec | null, label: string) {
    if (!next) return;
    suppressHistoryPush = true;
    try {
      activeKind = next.kind;
      currentSpec = next;
      specCache.set(activeKind, currentSpec);
      renderTemplateBar();
      renderShapesPanel();
      renderV270Panel();
      renderForm();
      compileNow(true);
      updateHistoryButtons();
      saveStudioAutosave(currentSpec);
      setStatus(label);
    } finally {
      suppressHistoryPush = false;
    }
  }

  undoBtn.addEventListener('click', () => applyHistorySnapshot(specHistory.undo(), 'Undid last edit.'));
  redoBtn.addEventListener('click', () => applyHistorySnapshot(specHistory.redo(), 'Redid edit.'));

  const handleStudioHotkeys = (e: KeyboardEvent) => {
    if (visualStageOpen || remixSourceLabel) return;
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.key.toLowerCase() !== 'z') return;
    const tag = (e.target as HTMLElement | null)?.tagName || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/i.test(tag)) return;
    e.preventDefault();
    if (e.shiftKey) applyHistorySnapshot(specHistory.redo(), 'Redid edit.');
    else applyHistorySnapshot(specHistory.undo(), 'Undid last edit.');
  };
  window.addEventListener('keydown', handleStudioHotkeys);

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

  nanoToggleBtn.addEventListener('click', () => {
    nanoOpen = !nanoOpen;
    nanoPanel.hidden = !nanoOpen;
    nanoToggleBtn.setAttribute('aria-expanded', String(nanoOpen));
    if (nanoOpen) {
      void ensureNanoController()
        .then((ctrl) => ctrl.ensureLoaded(false))
        .catch((err) => setStatus(`Could not load Guide Me, Nano: ${err?.message || 'error'}`, true));
    }
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-close-nano')?.addEventListener('click', () => {
    nanoOpen = false;
    nanoPanel.hidden = true;
    nanoToggleBtn.setAttribute('aria-expanded', 'false');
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
    hotspotState.activeHotspotIndex = 0;
    dragMatchState.activeZoneIndex = 0;
    notesOpen = false;
    notesPanel.hidden = true;
    notesToggleBtn.setAttribute('aria-expanded', 'false');
    renderShapesPanel();
    renderV270Panel();
    renderForm();
    compileNow(true);
    setStatus('Filled form from plain notes (100% offline).');
  });

  root.querySelector<HTMLButtonElement>('#studio-btn-sample')?.addEventListener('click', () => {
    remixSourceLabel = null;
    stageAstOverride = null;
    stageSvgOverride = null;
    updateRemixBanner();
    currentSpec = createDefaultPreset(activeKind);
    specCache.set(activeKind, currentSpec);
    hotspotState.activeHotspotIndex = 0;
    dragMatchState.activeZoneIndex = 0;
    nanoPanelCtrl?.clearStagedProposals();
    renderShapesPanel();
    renderV270Panel();
    renderForm();
    compileNow(true);
    setStatus('Loaded starter sample.');
  });

  draftSelectEl.addEventListener('change', () => {
    updateDraftActionButtons();
    const selectedId = draftSelectEl.value;
    if (!selectedId) return;
    const found = loadStudioDrafts().find((d) => d.id === selectedId);
    if (!found) return;
    remixSourceLabel = null;
    stageAstOverride = null;
    stageSvgOverride = null;
    updateRemixBanner();
    activeKind = found.spec.kind;
    currentSpec = JSON.parse(JSON.stringify(found.spec));
    specCache.set(activeKind, currentSpec);
    hotspotState.activeHotspotIndex = 0;
    dragMatchState.activeZoneIndex = 0;
    specHistory.reset(currentSpec);
    updateHistoryButtons();
    nanoPanelCtrl?.clearStagedProposals();
    if (nanoOpen) nanoPanelCtrl?.syncTemplateHints();
    renderTemplateBar();
    renderShapesPanel();
    renderV270Panel();
    renderForm();
    compileNow(true);
    setStatus(`Loaded draft "${currentSpec.title}".`);
  });

  dupDraftBtn.addEventListener('click', () => {
    const sel = draftSelectEl.value;
    if (!sel) return;
    const copy = duplicateStudioDraft(sel);
    if (!copy) return;
    populateDraftSelector(copy.id);
    activeKind = copy.spec.kind;
    currentSpec = copy.spec;
    specCache.set(activeKind, currentSpec);
    specHistory.reset(currentSpec);
    updateHistoryButtons();
    renderTemplateBar();
    renderShapesPanel();
    renderV270Panel();
    renderForm();
    compileNow(true);
    setStatus(`Duplicated draft as "${copy.spec.title}".`);
  });

  delDraftBtn.addEventListener('click', () => {
    const sel = draftSelectEl.value;
    if (!sel) return;
    deleteStudioDraft(sel);
    populateDraftSelector('');
    setStatus('Deleted saved draft.');
  });

  // Auto-save recovery banner (only shown when unsaved work exists on load)
  const pendingAutosave = !requestedKind ? loadStudioAutosave() : null;
  if (pendingAutosave) {
    const when = new Date(pendingAutosave.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    autosaveMsgEl.textContent = `Unsaved Studio work found for "${pendingAutosave.spec.title || pendingAutosave.spec.kind}" (${when}).`;
    autosaveBannerEl.hidden = false;
    root.querySelector<HTMLButtonElement>('#studio-autosave-restore')?.addEventListener('click', () => {
      activeKind = pendingAutosave.spec.kind;
      currentSpec = JSON.parse(JSON.stringify(pendingAutosave.spec));
      specCache.set(activeKind, currentSpec);
      specHistory.reset(currentSpec);
      updateHistoryButtons();
      autosaveBannerEl.hidden = true;
      renderTemplateBar();
      renderShapesPanel();
      renderV270Panel();
      renderForm();
      compileNow(true);
      setStatus(`Restored unsaved work "${currentSpec.title}".`);
    });
    root.querySelector<HTMLButtonElement>('#studio-autosave-dismiss')?.addEventListener('click', () => {
      clearStudioAutosave();
      autosaveBannerEl.hidden = true;
    });
  }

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
    const phrase = remixSourceLabel && compiled?.title
      ? `${compiled.title}. ${compiled.stage || 'Interactive Lumina cartridge'}.`
      : extractBslSampleSpeech(currentSpec);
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
    setExportFeedback(`Saved "${res.title}" to Local Vault (${res.kb} KB .astb). Ready in Player & Classroom Beacon.`);
  };
  root.querySelector<HTMLButtonElement>('#studio-btn-save-top')?.addEventListener('click', handleSaveVault);
  root.querySelector<HTMLButtonElement>('#studio-exp-vault')?.addEventListener('click', handleSaveVault);

  // Download .astb binary (lazy-loads bytecode compiler strictly on click)
  const astbBtn = root.querySelector<HTMLButtonElement>('#studio-exp-astb');
  astbBtn?.addEventListener('click', () => {
    compileNow(false, true);
    if (!compiled) {
      setExportFeedback('Fix compile issues before exporting .astb.', true);
      return;
    }
    const targetCompiled = compiled;
    astbBtn.disabled = true;
    void Promise.all([
      import('../../../utils/astBytecode'),
      import('../services/localCartridgeBuilder'),
    ])
      .then(([{ compileAstTextToBytecode }, { downloadAstbBinary }]) => {
        compiledBytes = compileAstTextToBytecode(targetCompiled.astText, { svgMarkup: targetCompiled.svgText });
        const kb = (compiledBytes.byteLength / 1024).toFixed(1);
        sizeReadoutEl.textContent = `${kb} KB .astb`;
        downloadAstbBinary(targetCompiled.id, compiledBytes);
        setExportFeedback(`Downloaded ${targetCompiled.id}.astb (${kb} KB).`);
      })
      .catch((err) => {
        setExportFeedback(`Could not export .astb: ${err?.message || 'unexpected error'}`, true);
      })
      .finally(() => {
        astbBtn.disabled = false;
      });
  });

  // Export standalone offline .html applet via Lumina player bridge
  root.querySelector<HTMLButtonElement>('#studio-exp-html')?.addEventListener('click', () => {
    if (!iframeReady || !iframeEl.contentWindow) {
      setExportFeedback('Waiting for live preview stage to finish loading…', true);
      return;
    }
    pushCompiledToIframe();
    const activeTitle = compiled?.title || currentSpec.title;
    window.setTimeout(() => {
      iframeEl.contentWindow?.postMessage({ type: 'EXPORT_STANDALONE_APPLET' }, '*');
      setExportFeedback(`Generated standalone offline HTML applet for "${activeTitle}".`);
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
    if (!compiled) {
      setExportFeedback('Compile cartridge before generating PDF.', true);
      return;
    }
    const targetCompiled = compiled;
    pdfBtn.disabled = true;
    pdfBtn.textContent = 'Building PDF…';
    void Promise.all([
      import('../../../utils/astBytecode'),
      import('../../../utils/cartridgeDocEngine'),
      import('../../../utils/microPdfWriter'),
    ])
      .then(([{ compileAstTextToBytecode, decompileBytecodeToScene }, { buildCartridgeDocModelFromScene }, { downloadLabSheetPdf }]) => {
        const targetBytes = compiledBytes || compileAstTextToBytecode(targetCompiled.astText, { svgMarkup: targetCompiled.svgText });
        compiledBytes = targetBytes;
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

  // Mobile/tablet single-tap Editor vs Live Preview switcher
  const studioWorkspaceEl = root.querySelector<HTMLDivElement>('.studio-workspace');
  const mobilePaneEditorBtn = root.querySelector<HTMLButtonElement>('#studio-mobile-pane-editor');
  const mobilePanePreviewBtn = root.querySelector<HTMLButtonElement>('#studio-mobile-pane-preview');
  const setStudioMobilePane = (pane: 'editor' | 'preview') => {
    if (studioWorkspaceEl) studioWorkspaceEl.setAttribute('data-mobile-pane', pane);
    mobilePaneEditorBtn?.classList.toggle('is-active', pane === 'editor');
    mobilePaneEditorBtn?.setAttribute('aria-pressed', String(pane === 'editor'));
    mobilePanePreviewBtn?.classList.toggle('is-active', pane === 'preview');
    mobilePanePreviewBtn?.setAttribute('aria-pressed', String(pane === 'preview'));
  };
  mobilePaneEditorBtn?.addEventListener('click', () => setStudioMobilePane('editor'));
  mobilePanePreviewBtn?.addEventListener('click', () => setStudioMobilePane('preview'));

  // Cleanup subscription if route unmounts
  const observer = new MutationObserver(() => {
    if (!document.body.contains(root)) {
      nanoPanelCtrl?.destroy();
      unsubBsl();
      window.removeEventListener('message', handleIframeMessage);
      window.removeEventListener('keydown', handleStudioHotkeys);
      if (compileTimer !== null) window.clearTimeout(compileTimer);
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial mount
  suppressHistoryPush = true;
  populateDraftSelector();
  renderTemplateBar();
  renderShapesPanel();
  updateV270ButtonLabel();
  renderForm();
  compileNow(false);
  suppressHistoryPush = false;
  updateHistoryButtons();

  return root;
}
