// src/pages/player/playerDrawerOrchestrator.ts
// Lightweight drawer coordinator: every heavy stage/launcher drawer is lazy-loaded on click
// so the /media-player route stays ultra-lean on low-connectivity and mobile devices.
import {
  getCustomCartridges,
  saveCustomCartridge,
  type CartridgeDefinition,
} from '../../../../services/cartridgeStore';
import type { NanoCartridgeMeta } from '../../components/player/NanoAiTutorDrawer';
import type { PlayerDisplayMode } from '../../../../types/playerConfig';
import { getPresetMeta, VALID_PRESET_IDS } from './playerCatalog';
import type { PlayerTransport } from './playerTransport';
import type { PlayerDomRefs, PlayerRuntimeState } from './playerTypes';
import { isDynamicImportError, recoverFromStaleChunk } from '../../../../registerServiceWorker';
import { scanExternalCartridgeSafety } from '../../services/cartridgeSafeguard';
import type { CompiledSkillCartridge } from '../../services/skillCartridgeCompilers';
import type { UnifiedImportTab } from '../../components/player/UnifiedImportDrawer';
import { createSwfDistillerController } from './playerSwfDistiller';

export interface PlayerDrawerController {
  renderActiveDrawer(forceRebuild?: boolean): void;
  openAiTutor(prompt?: string): void;
  renderLauncherImportPanel(): void;
  renderSwfDistillerStripPanel(): void;
  showImportStatus(message: string, kind?: 'success' | 'error'): void;
  clearImportStatus(): void;
  captureCurrentSwfState(silentIfDuplicate?: boolean): Promise<void>;
  sweepSwfStates(openReviewAfter?: boolean): Promise<void>;
  resetSwfDistillSession(): void;
  dispose(): void;
}

export interface CreatePlayerDrawerControllerDeps {
  dom: PlayerDomRefs;
  state: PlayerRuntimeState;
  transport: PlayerTransport;
  base: string;
  launchCustomCartridge: (cart: CartridgeDefinition) => void;
  onUploadFiles: (files: File[]) => void;
  onLaunchPreset: (presetId: string) => void;
  refreshDropdown: () => void;
  renderGrid: () => void;
}

function createLazyModuleLoader<T>(importer: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | null = null;
  return () => {
    if (!cached) {
      cached = importer().catch((err) => {
        cached = null;
        throw err;
      });
    }
    return cached;
  };
}

function renderLoadingPlaceholder(targetEl: HTMLElement, text: string) {
  const loadingDiv = document.createElement('div');
  loadingDiv.style.cssText = 'padding:12px 18px; font-size:0.8rem; color:#94a3b8;';
  loadingDiv.textContent = text;
  targetEl.replaceChildren(loadingDiv);
}

export function createPlayerDrawerController(
  deps: CreatePlayerDrawerControllerDeps
): PlayerDrawerController {
  const {
    dom,
    state,
    transport,
    base,
    launchCustomCartridge,
    onUploadFiles,
    onLaunchPreset,
    refreshDropdown,
    renderGrid,
  } = deps;

  // Literal dynamic imports preserve clean per-drawer lazy Vite chunks (0 KB loaded until opened)
  const loadUnifiedImportDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/UnifiedImportDrawer')
  );
  const loadQuickBuilderDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/QuickBuilderDrawer')
  );
  const loadShareStateModalModule = createLazyModuleLoader(
    () => import('../../components/player/ShareStateQrModal')
  );
  const loadFilmStudioDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/FilmOverlayStudioDrawer')
  );
  const loadLabSheetDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/LabSheetDrawer')
  );
  const loadNanoAiTutorDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/NanoAiTutorDrawer')
  );
  const loadAstInteractiveLabDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/AstInteractiveLabDrawer')
  );
  const loadEppDiagnosticsDrawerModule = createLazyModuleLoader(
    () => import('../../components/player/EppDiagnosticsDrawer')
  );
  const loadPlayerEmbedModalModule = createLazyModuleLoader(
    () => import('../../components/player/PlayerEmbedModal')
  );

  let embedTargetMode: PlayerDisplayMode = 'classroom';
  let copiedEmbed = false;
  let drawerRenderEpoch = 0;
  let pendingTutorPrompt: string | null = null;
  let mountedDiagnosticsEl: HTMLElement | null = null;
  let mountedDiagnosticsPreset = '';
  let mountedAiTutorEl: HTMLElement | null = null;
  let mountedLabSheetEl: HTMLElement | null = null;
  let mountedLabSheetPreset = '';

  function showImportStatus(message: string, kind: 'success' | 'error' = 'success') {
    if (!dom.importStatusEl || !dom.importStatusTextEl) return;
    dom.importStatusTextEl.textContent = message;
    dom.importStatusEl.style.display = 'flex';
    if (kind === 'error') {
      dom.importStatusEl.style.background = '#fef2f2';
      dom.importStatusEl.style.border = '1px solid #fca5a5';
      dom.importStatusEl.style.color = '#991b1b';
    } else {
      dom.importStatusEl.style.background = '#f0fdf4';
      dom.importStatusEl.style.border = '1px solid #86efac';
      dom.importStatusEl.style.color = '#166534';
    }
  }

  function clearImportStatus() {
    if (dom.importStatusEl) dom.importStatusEl.style.display = 'none';
  }

  dom.importStatusCloseBtn?.addEventListener('click', clearImportStatus);

  function renderDrawerLoadError(targetEl: HTMLElement, label: string, err: unknown) {
    if (recoverFromStaleChunk(err)) {
      targetEl.textContent = `Refreshing to latest portal build to load ${label}...`;
      return;
    }
    const isStale = isDynamicImportError(err);
    const wrap = document.createElement('div');
    wrap.style.cssText = 'padding:12px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:0.8rem; color:#f8fafc;';
    const msg = document.createElement('span');
    msg.textContent = isStale
      ? `A newer version of ${label} was deployed while this tab was cached. Reload to load the latest module.`
      : `Could not load ${label}: ${(err as any)?.message || 'offline error'}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '↻ Reload Page';
    btn.style.cssText = 'padding:5px 12px; border-radius:6px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.76rem; font-weight:700; cursor:pointer;';
    btn.addEventListener('click', () => {
      try {
        window.sessionStorage.removeItem('stj_stale_chunk_reload_at');
      } catch {}
      if (!recoverFromStaleChunk()) {
        window.location.reload();
      }
    });
    wrap.append(msg, btn);
    targetEl.replaceChildren(wrap);
  }

  const swfDistiller = createSwfDistillerController({
    dom,
    state,
    transport,
    launchCustomCartridge,
    refreshDropdown,
    renderGrid,
    showImportStatus,
    renderDrawerLoadError,
    renderLoadingPlaceholder,
    rerenderLauncherImportPanel: () => renderLauncherImportPanel(),
    rerenderActiveDrawer: (forceRebuild) => renderActiveDrawer(forceRebuild),
    createLazyLoader: createLazyModuleLoader,
  });

  function saveAndLaunchQuickBuiltCartridge(compiled: CompiledSkillCartridge) {
    const icon =
      compiled.kind === 'crossword'
        ? '🧩'
        : compiled.kind === 'scenario-quiz'
          ? '🎯'
          : '🧲';
    const now = Date.now();
    const cart: CartridgeDefinition = {
      id: compiled.id,
      title: compiled.title,
      stage: compiled.stage || 'KS3 CURRICULUM',
      category: 'Teacher Created',
      type: 'App',
      desc: `Built offline in Lumina Quick Builder (${compiled.stats}, zero inline JS).`,
      icon,
      source: 'user',
      svgMarkup: compiled.svgText,
      astSource: compiled.astText,
      author: 'Lumina Quick Builder',
      version: '1.0.0',
      invariants: ['Pure W3C SVG', 'Zero Inline JS', '100% Offline'],
      createdAt: now,
      updatedAt: now,
    };
    const safety = scanExternalCartridgeSafety(cart);
    if (!safety.allowed) {
      showImportStatus(safety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    state.launcherImportPanel = null;
    renderLauncherImportPanel();
    if (
      state.activeDrawer === 'import' ||
      state.activeDrawer === 'create' ||
      state.activeDrawer === 'swf'
    ) {
      state.activeDrawer = null;
      renderActiveDrawer();
    }
    refreshDropdown();
    renderGrid();
    launchCustomCartridge(cart);
    showImportStatus(
      `✨ Built & launched "${cart.title}" (${compiled.stats}) — saved to your Local Vault.`,
      'success'
    );
  }

  function renderQuickBuilderPanelInto(targetEl: HTMLElement, onClosePanel: () => void) {
    renderLoadingPlaceholder(targetEl, '⏳ Loading Zero-Code Quick Builder...');
    loadQuickBuilderDrawerModule()
      .then(({ renderQuickBuilderDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const drawerEl = renderQuickBuilderDrawer({
          onLaunchBuiltCartridge: (compiled) => saveAndLaunchQuickBuiltCartridge(compiled),
          onClose: onClosePanel,
        });
        targetEl.replaceChildren(drawerEl);
      })
      .catch((err) => {
        renderDrawerLoadError(targetEl, 'Quick Cartridge Builder', err);
      });
  }

  function renderUnifiedImportPanelInto(
    targetEl: HTMLElement,
    mode: 'launcher' | 'stage',
    activeTab: UnifiedImportTab,
    onSwitchTab: (tab: UnifiedImportTab) => void,
    onClosePanel: () => void
  ) {
    renderLoadingPlaceholder(targetEl, '⏳ Loading Unified Lab Importer...');
    loadUnifiedImportDrawerModule()
      .then(({ renderUnifiedImportDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const drawerEl = renderUnifiedImportDrawer({
          initialTab: activeTab,
          onTabChange: onSwitchTab,
          onFilesSelected: (files) => onUploadFiles(files),
          onLaunchPreset: (presetId) => {
            onClosePanel();
            onLaunchPreset(presetId);
          },
          onMountQuickBuilder: (bodyEl) => renderQuickBuilderPanelInto(bodyEl, onClosePanel),
          onMountSwfStudio: (bodyEl) => swfDistiller.renderSwfPanelInto(bodyEl, mode, onClosePanel),
          onClose: onClosePanel,
        });
        targetEl.replaceChildren(drawerEl);
      })
      .catch((err) => {
        renderDrawerLoadError(targetEl, 'Unified Lab Importer', err);
      });
  }

  function renderLauncherImportPanel() {
    if (!dom.launcherSwfMount) return;
    const isAnyOpen = Boolean(state.launcherImportPanel);
    if (dom.launcherImportBtn) {
      dom.launcherImportBtn.setAttribute('aria-expanded', String(isAnyOpen));
      dom.launcherImportBtn.style.background = isAnyOpen ? '#0369a1' : '#0284c7';
      dom.launcherImportBtn.style.borderColor = isAnyOpen ? '#38bdf8' : '#0284c7';
    }
    if (dom.launcherSwfBtn) {
      dom.launcherSwfBtn.setAttribute('aria-expanded', String(state.launcherImportPanel === 'swf'));
      dom.launcherSwfBtn.style.background = state.launcherImportPanel === 'swf' ? '#fef3c7' : '#fffbeb';
      dom.launcherSwfBtn.style.borderColor = state.launcherImportPanel === 'swf' ? '#b45309' : '#d97706';
    }
    if (!state.launcherImportPanel) {
      dom.launcherSwfMount.style.display = 'none';
      dom.launcherSwfMount.replaceChildren();
      return;
    }
    dom.launcherSwfMount.style.display = 'block';
    const closePanel = () => {
      state.launcherImportPanel = null;
      renderLauncherImportPanel();
    };
    const activeTab: UnifiedImportTab =
      state.launcherImportPanel === 'create'
        ? 'create'
        : state.launcherImportPanel === 'swf'
          ? 'swf'
          : 'auto';
    renderUnifiedImportPanelInto(
      dom.launcherSwfMount,
      'launcher',
      activeTab,
      (nextTab) => {
        state.launcherImportPanel = nextTab === 'auto' ? 'import' : nextTab;
        renderLauncherImportPanel();
      },
      closePanel
    );
  }

  function syncToolbarDrawerButtonStyles() {
    const active = state.activeDrawer;
    if (dom.aiTutorBtn) {
      dom.aiTutorBtn.style.background = active === 'ai-tutor' ? '#581c87' : '#1e293b';
      dom.aiTutorBtn.style.borderColor = active === 'ai-tutor' ? '#c084fc' : '#9333ea';
    }
    if (dom.labDrawerBtn) {
      dom.labDrawerBtn.style.background = active === 'lab' ? '#0369a1' : '#1e293b';
      dom.labDrawerBtn.style.borderColor = active === 'lab' ? '#38bdf8' : '#0284c7';
    }
    if (dom.filmStudioBtn) {
      dom.filmStudioBtn.style.background = active === 'film-studio' ? '#0369a1' : '#1e293b';
      dom.filmStudioBtn.style.borderColor = active === 'film-studio' ? '#38bdf8' : '#0284c7';
      dom.filmStudioBtn.style.color = active === 'film-studio' ? '#ffffff' : '#38bdf8';
    }
    if (dom.embedBtn) {
      dom.embedBtn.style.background = active === 'embed' ? '#065f46' : '#1e293b';
      dom.embedBtn.style.borderColor = active === 'embed' ? '#34d399' : '#059669';
    }
    if (dom.shareStateBtn) {
      dom.shareStateBtn.style.background = active === 'share-state' ? '#0369a1' : '#1e293b';
      dom.shareStateBtn.style.borderColor = active === 'share-state' ? '#38bdf8' : '#0284c7';
      dom.shareStateBtn.style.color = active === 'share-state' ? '#ffffff' : '#7dd3fc';
    }
    if (dom.diagnosticsBtn) {
      dom.diagnosticsBtn.style.background = active === 'diagnostics' ? '#14532d' : '#1e293b';
      dom.diagnosticsBtn.style.borderColor = active === 'diagnostics' ? '#4ade80' : '#16a34a';
    }
    const isImportDrawerOpen = active === 'import' || active === 'create' || active === 'swf';
    if (dom.openBtn) {
      dom.openBtn.setAttribute('aria-expanded', String(isImportDrawerOpen));
      dom.openBtn.style.background = isImportDrawerOpen ? '#0369a1' : '#1e293b';
      dom.openBtn.style.borderColor = isImportDrawerOpen ? '#38bdf8' : '#0284c7';
      dom.openBtn.style.color = isImportDrawerOpen ? '#ffffff' : '#38bdf8';
    }
    if (dom.swfImportBtn) {
      dom.swfImportBtn.style.background = active === 'swf' ? '#78350f' : '#1e293b';
      dom.swfImportBtn.style.borderColor = active === 'swf' ? '#fbbf24' : '#d97706';
    }
  }

  function openAiTutor(prompt?: string) {
    if (prompt) pendingTutorPrompt = prompt;
    if (
      state.activeDrawer === 'ai-tutor' &&
      state.mountedAiTutorHandle &&
      state.mountedAiTutorPreset === state.activePreset
    ) {
      if (pendingTutorPrompt) {
        const queued = pendingTutorPrompt;
        pendingTutorPrompt = null;
        state.mountedAiTutorHandle.askQuestion(queued, false);
      }
      return;
    }
    state.activeDrawer = 'ai-tutor';
    renderActiveDrawer(true);
  }

  function renderActiveDrawer(forceRebuild = false) {
    if (!dom.drawerMount) return;

    // Preserve interactive diagnostics DOM and live benchmark state across telemetry ticks
    if (
      state.activeDrawer === 'diagnostics' &&
      !forceRebuild &&
      mountedDiagnosticsEl &&
      mountedDiagnosticsEl.isConnected &&
      mountedDiagnosticsPreset === state.activePreset
    ) {
      return;
    }

    // Preserve active Lab Sheet & Print preview across telemetry ticks
    if (
      state.activeDrawer === 'lab-sheet' &&
      !forceRebuild &&
      mountedLabSheetEl &&
      mountedLabSheetEl.isConnected &&
      mountedLabSheetPreset === state.activePreset
    ) {
      return;
    }

    // Preserve active Gemini Nano Co-Pilot chatLog & quiz state across telemetry ticks
    if (
      state.activeDrawer === 'ai-tutor' &&
      !forceRebuild &&
      mountedAiTutorEl &&
      mountedAiTutorEl.isConnected &&
      state.mountedAiTutorPreset === state.activePreset
    ) {
      state.mountedAiTutorHandle?.updateTelemetry(state.latestTelemetry);
      return;
    }

    const epoch = ++drawerRenderEpoch;
    const mount = dom.drawerMount;
    mount.replaceChildren();
    if (state.activeDrawer !== 'diagnostics') {
      mountedDiagnosticsEl = null;
      mountedDiagnosticsPreset = '';
    }
    if (state.activeDrawer !== 'ai-tutor') {
      mountedAiTutorEl = null;
      state.mountedAiTutorHandle = null;
      state.mountedAiTutorPreset = '';
      pendingTutorPrompt = null;
    }
    if (state.activeDrawer !== 'lab-sheet') {
      mountedLabSheetEl = null;
      mountedLabSheetPreset = '';
    }

    syncToolbarDrawerButtonStyles();

    if (!state.activeDrawer) {
      mount.style.display = 'none';
      return;
    }

    mount.style.display = 'block';
    const isStillActive = (expectedDrawer: typeof state.activeDrawer) =>
      !state.pageDisposed &&
      drawerRenderEpoch === epoch &&
      state.activeDrawer === expectedDrawer &&
      mount.isConnected;

    const closeActiveDrawer = () => {
      state.activeDrawer = null;
      renderActiveDrawer();
    };

    if (state.activeDrawer === 'ai-tutor') {
      renderLoadingPlaceholder(mount, '⏳ Loading On-Device AI Tutor & Co-Pilot...');
      const presetSnapshot = state.activePreset;
      loadNanoAiTutorDrawerModule()
        .then(({ renderNanoAiTutorDrawer }) => {
          if (!isStillActive('ai-tutor') || state.activePreset !== presetSnapshot) return;
          const customMatch = getCustomCartridges().find(
            (c) => c.id === state.activePreset && c.source !== 'builtin'
          );
          const isImportedCart = Boolean(
            customMatch ||
            !VALID_PRESET_IDS.has(state.activePreset) ||
            state.lastMountedCustomPresetId === state.activePreset
          );
          const presetMeta = getPresetMeta(state.activePreset);
          const cartridgeMeta: NanoCartridgeMeta = {
            id: state.activePreset,
            title: customMatch?.title || presetMeta.label || state.activePreset,
            stage: customMatch?.stage || presetMeta.stage || (isImportedCart ? 'IMPORTED' : 'CURRICULUM'),
            desc: customMatch?.desc || '',
            source: customMatch?.source || (isImportedCart ? 'imported' : 'builtin'),
            isImported: isImportedCart,
          };

          const drawerEl = renderNanoAiTutorDrawer({
            isOpen: true,
            onClose: closeActiveDrawer,
            preset: state.activePreset,
            cartridgeMeta,
            postToPlayer: (payload) => transport.postToPlayer(payload),
            latestTelemetry: state.latestTelemetry,
            activeQuiz: state.activeQuizContext,
            isAiDemonstrating: state.isAiDemonstrating,
            onCancelDemonstration: () => {
              state.isAiDemonstrating = false;
              state.mountedAiTutorHandle?.setDemonstrating(false);
            },
          });
          if (drawerEl) {
            mountedAiTutorEl = drawerEl;
            state.mountedAiTutorHandle = (drawerEl as any).__nanoDrawerHandle || null;
            state.mountedAiTutorPreset = state.activePreset;
            mount.replaceChildren(drawerEl);
            if (pendingTutorPrompt && state.mountedAiTutorHandle) {
              const queued = pendingTutorPrompt;
              pendingTutorPrompt = null;
              state.mountedAiTutorHandle.askQuestion(queued, false);
            }
          }
        })
        .catch((err) => {
          if (isStillActive('ai-tutor')) renderDrawerLoadError(mount, 'AI Tutor & Co-Pilot', err);
        });
    } else if (state.activeDrawer === 'lab') {
      renderLoadingPlaceholder(mount, '⏳ Loading Interactive Lab Guide...');
      const presetSnapshot = state.activePreset;
      loadAstInteractiveLabDrawerModule()
        .then(({ renderAstInteractiveLabDrawer }) => {
          if (!isStillActive('lab') || state.activePreset !== presetSnapshot) return;
          const drawerEl = renderAstInteractiveLabDrawer({
            isOpen: true,
            onClose: closeActiveDrawer,
            preset: state.activePreset,
          });
          if (drawerEl) mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          if (isStillActive('lab')) renderDrawerLoadError(mount, 'Interactive Lab Drawer', err);
        });
    } else if (state.activeDrawer === 'diagnostics') {
      renderLoadingPlaceholder(mount, '⏳ Loading Performance & WASM Diagnostics...');
      const presetSnapshot = state.activePreset;
      const shouldAutoRun = state.autoRunEppBenchOnce;
      state.autoRunEppBenchOnce = false;
      loadEppDiagnosticsDrawerModule()
        .then(({ renderEppDiagnosticsDrawer }) => {
          if (!isStillActive('diagnostics') || state.activePreset !== presetSnapshot) return;
          const activeMeta = getPresetMeta(state.activePreset);
          const drawerEl = renderEppDiagnosticsDrawer({
            onClose: () => {
              state.activeDrawer = null;
              mountedDiagnosticsEl = null;
              mountedDiagnosticsPreset = '';
              renderActiveDrawer();
            },
            presetId: state.activePreset,
            presetLabel: activeMeta.label,
            presetType: activeMeta.type || 'Sim',
            postToPlayer: (payload) => transport.postToPlayer(payload),
            benchTransport: transport.benchTransport,
            webMcpHandle: transport.getWebMcpHandle(),
            autoRunBenchmark: shouldAutoRun,
            onAutoRunConsumed: () => {
              state.autoRunEppBenchOnce = false;
            },
          });
          mountedDiagnosticsEl = drawerEl;
          mountedDiagnosticsPreset = state.activePreset;
          mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          if (isStillActive('diagnostics')) renderDrawerLoadError(mount, 'Diagnostics Drawer', err);
        });
    } else if (state.activeDrawer === 'embed') {
      renderLoadingPlaceholder(mount, '⏳ Loading Embed Snippet...');
      loadPlayerEmbedModalModule()
        .then(({ renderPlayerEmbedModal }) => {
          if (!isStillActive('embed')) return;
          const getEmbedSnippet = (mode: PlayerDisplayMode) =>
            `<iframe src="${window.location.origin}${base}player.html?preset=${state.activePreset}&mode=${mode}" title="Lumina Interactive Vector Player" width="800" height="480" frameborder="0" allowfullscreen></iframe>`;

          const drawerEl = renderPlayerEmbedModal({
            isOpen: true,
            onClose: closeActiveDrawer,
            embedTargetMode,
            setEmbedTargetMode: (mode) => {
              embedTargetMode = mode;
              renderActiveDrawer();
            },
            copiedEmbed,
            onCopyEmbedCode: () => {
              copiedEmbed = true;
              navigator.clipboard?.writeText(getEmbedSnippet(embedTargetMode));
              renderActiveDrawer();
              setTimeout(() => {
                copiedEmbed = false;
                if (state.activeDrawer === 'embed') renderActiveDrawer();
              }, 2000);
            },
            embedCode: getEmbedSnippet(embedTargetMode),
          });
          if (drawerEl) mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          if (isStillActive('embed')) renderDrawerLoadError(mount, 'Embed Modal', err);
        });
    } else if (state.activeDrawer === 'share-state') {
      const activeMeta = getPresetMeta(state.activePreset);
      renderLoadingPlaceholder(mount, 'Preparing offline lesson state link & QR code…');
      loadShareStateModalModule()
        .then(({ renderShareStateQrModal }) => {
          if (!isStillActive('share-state')) return;
          const modalEl = renderShareStateQrModal({
            presetId: state.activePreset,
            presetLabel: activeMeta.label || state.activePreset,
            captureSnapshot: async () => {
              const res = await transport.postToPlayerWithAck<any>(
                { type: 'EXPORT_LESSON_STATE' },
                'LESSON_STATE_EXPORTED',
                4000
              );
              return (
                res?.snapshot || {
                  presetId: state.activePreset,
                  vars: {},
                  scriptState: null,
                }
              );
            },
            onClose: closeActiveDrawer,
          });
          mount.replaceChildren(modalEl);
        })
        .catch((err) => {
          if (isStillActive('share-state')) renderDrawerLoadError(mount, 'Lesson State Sharing', err);
        });
    } else if (state.activeDrawer === 'film-studio') {
      renderLoadingPlaceholder(mount, '⏳ Loading Film Overlay Studio...');
      loadFilmStudioDrawerModule()
        .then(({ renderFilmOverlayStudioDrawer }) => {
          if (!isStillActive('film-studio')) return;
          const drawerEl = renderFilmOverlayStudioDrawer({
            activePreset: state.activePreset,
            iframe: dom.iframe,
            postToPlayer: (payload) => transport.postToPlayer(payload),
            onSaveCartridge: (cart, silent) => {
              saveCustomCartridge(cart);
              refreshDropdown();
              renderGrid();
              if (!silent) {
                showImportStatus(`🎬 Saved "${cart.title}" to Local Vault.`, 'success');
              }
            },
            onLaunchVideoFile: (file) => onUploadFiles([file]),
            onClose: closeActiveDrawer,
          });
          mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          if (isStillActive('film-studio')) renderDrawerLoadError(mount, 'Film Overlay Studio', err);
        });
    } else if (state.activeDrawer === 'lab-sheet') {
      renderLoadingPlaceholder(mount, '⏳ Loading Lab Sheet & Print-to-PDF Engine…');
      const activeProjRaw = state.latestTelemetry?.variables?.clProjectIdx;
      const activeProjectIndex =
        typeof activeProjRaw === 'number' && Number.isFinite(activeProjRaw)
          ? Math.max(0, Math.floor(activeProjRaw))
          : 0;

      loadLabSheetDrawerModule()
        .then(({ renderLabSheetDrawer }) => {
          if (!isStillActive('lab-sheet')) return;
          const drawerEl = renderLabSheetDrawer({
            presetId: state.activePreset,
            baseUrl: base,
            activeProjectIndex,
            onClose: () => {
              state.activeDrawer = null;
              mountedLabSheetEl = null;
              mountedLabSheetPreset = '';
              renderActiveDrawer();
            },
          });
          mountedLabSheetEl = drawerEl;
          mountedLabSheetPreset = state.activePreset;
          mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          if (isStillActive('lab-sheet')) renderDrawerLoadError(mount, 'Lab Sheet & Print Engine', err);
        });
    } else if (
      state.activeDrawer === 'import' ||
      state.activeDrawer === 'create' ||
      state.activeDrawer === 'swf'
    ) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'padding:16px 18px; color:#f8fafc;';
      mount.appendChild(wrap);
      const activeTab: UnifiedImportTab =
        state.activeDrawer === 'create'
          ? 'create'
          : state.activeDrawer === 'swf'
            ? 'swf'
            : 'auto';
      renderUnifiedImportPanelInto(
        wrap,
        'stage',
        activeTab,
        (nextTab) => {
          state.activeDrawer = nextTab === 'auto' ? 'import' : nextTab;
          renderActiveDrawer(true);
        },
        closeActiveDrawer
      );
    }
  }

  function dispose() {
    drawerRenderEpoch++;
    pendingTutorPrompt = null;
    swfDistiller.dispose();
    mountedDiagnosticsEl = null;
    mountedAiTutorEl = null;
    mountedLabSheetEl = null;
    mountedLabSheetPreset = '';
    state.mountedAiTutorHandle = null;
  }

  return {
    renderActiveDrawer,
    openAiTutor,
    renderLauncherImportPanel,
    renderSwfDistillerStripPanel: swfDistiller.renderSwfDistillerStripPanel,
    showImportStatus,
    clearImportStatus,
    captureCurrentSwfState: swfDistiller.captureCurrentSwfState,
    sweepSwfStates: swfDistiller.sweepSwfStates,
    resetSwfDistillSession: swfDistiller.resetSwfDistillSession,
    dispose,
  };
}
