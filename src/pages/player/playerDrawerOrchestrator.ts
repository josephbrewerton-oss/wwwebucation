// src/pages/player/playerDrawerOrchestrator.ts
import {
  saveCustomCartridge,
  type CartridgeDefinition,
} from '../../services/cartridgeStore';
import { renderPlayerEmbedModal } from '../../components/player/PlayerEmbedModal';
import { renderNanoAiTutorDrawer } from '../../components/player/NanoAiTutorDrawer';
import { renderAstInteractiveLabDrawer } from '../../components/player/AstInteractiveLabDrawer';
import { renderEppDiagnosticsDrawer } from '../../components/player/EppDiagnosticsDrawer';
import type { PlayerDisplayMode } from '../../types/playerConfig';
import type { SupportedPhetPreset } from '../../utils/phetBridge';
import { getPresetMeta } from './playerCatalog';
import type { PlayerTransport } from './playerTransport';
import type { PlayerDomRefs, PlayerRuntimeState } from './playerTypes';
import { isDynamicImportError, recoverFromStaleChunk } from '../../registerServiceWorker';
import { scanExternalCartridgeSafety } from '../../services/cartridgeSafeguard';
import type { CompiledSkillCartridge } from '../../services/skillCartridgeCompilers';
import type { UnifiedImportTab } from '../../components/player/UnifiedImportDrawer';

export interface PlayerDrawerController {
  renderActiveDrawer(forceRebuild?: boolean): void;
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
  onLaunchBuiltinPhet: (key: SupportedPhetPreset) => void;
  refreshDropdown: () => void;
  renderGrid: () => void;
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
    onLaunchBuiltinPhet,
    refreshDropdown,
    renderGrid,
  } = deps;

  let swfResult: any = null;
  let swfRawBuffer: ArrayBuffer | null = null;
  let swfSelectedMode: 'run' | 'run-to-convert' | 'quick-transform' = 'run-to-convert';
  let isParsingSwf = false;
  let swfError: string | null = null;
  let swfDragActive = false;

  // Preserve direct dynamic imports so Vite keeps heavy transpiler/distiller drawers in lazy chunks
  let unifiedImportDrawerModulePromise: Promise<typeof import('../../components/player/UnifiedImportDrawer')> | null = null;
  let quickBuilderDrawerModulePromise: Promise<typeof import('../../components/player/QuickBuilderDrawer')> | null = null;
  let swfDrawerModulePromise: Promise<typeof import('../../components/player/SwfTranspilerDrawer')> | null = null;
  let swfDistillerStripModulePromise: Promise<typeof import('../../components/player/SwfDistillerStrip')> | null = null;
  let swfNativeDistillerModulePromise: Promise<typeof import('../../utils/swfNativeDistiller')> | null = null;
  let phetDrawerModulePromise: Promise<typeof import('../../components/player/PhetTranspilerDrawer')> | null = null;
  let filmStudioDrawerModulePromise: Promise<typeof import('../../components/player/FilmOverlayStudioDrawer')> | null = null;
  let labSheetDrawerModulePromise: Promise<typeof import('../../components/player/LabSheetDrawer')> | null = null;

  let embedTargetMode: PlayerDisplayMode = 'classroom';
  let copiedEmbed = false;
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

  function loadUnifiedImportDrawerModule() {
    if (!unifiedImportDrawerModulePromise) {
      unifiedImportDrawerModulePromise = import('../../components/player/UnifiedImportDrawer').catch((err) => {
        unifiedImportDrawerModulePromise = null;
        throw err;
      });
    }
    return unifiedImportDrawerModulePromise;
  }

  function loadQuickBuilderDrawerModule() {
    if (!quickBuilderDrawerModulePromise) {
      quickBuilderDrawerModulePromise = import('../../components/player/QuickBuilderDrawer').catch((err) => {
        quickBuilderDrawerModulePromise = null;
        throw err;
      });
    }
    return quickBuilderDrawerModulePromise;
  }

  function loadSwfDrawerModule() {
    if (!swfDrawerModulePromise) {
      swfDrawerModulePromise = import('../../components/player/SwfTranspilerDrawer').catch((err) => {
        swfDrawerModulePromise = null;
        throw err;
      });
    }
    return swfDrawerModulePromise;
  }

  function loadSwfDistillerStripModule() {
    if (!swfDistillerStripModulePromise) {
      swfDistillerStripModulePromise = import('../../components/player/SwfDistillerStrip').catch((err) => {
        swfDistillerStripModulePromise = null;
        throw err;
      });
    }
    return swfDistillerStripModulePromise;
  }

  function loadSwfNativeDistillerModule() {
    if (!swfNativeDistillerModulePromise) {
      swfNativeDistillerModulePromise = import('../../utils/swfNativeDistiller').catch((err) => {
        swfNativeDistillerModulePromise = null;
        throw err;
      });
    }
    return swfNativeDistillerModulePromise;
  }

  function loadPhetDrawerModule() {
    if (!phetDrawerModulePromise) {
      phetDrawerModulePromise = import('../../components/player/PhetTranspilerDrawer').catch((err) => {
        phetDrawerModulePromise = null;
        throw err;
      });
    }
    return phetDrawerModulePromise;
  }

  function loadFilmStudioDrawerModule() {
    if (!filmStudioDrawerModulePromise) {
      filmStudioDrawerModulePromise = import('../../components/player/FilmOverlayStudioDrawer').catch((err) => {
        filmStudioDrawerModulePromise = null;
        throw err;
      });
    }
    return filmStudioDrawerModulePromise;
  }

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

  function resetSwfDistillSession() {
    state.swfDistillSession.active = false;
    state.swfDistillSession.reviewOpen = false;
    state.swfDistillSession.states = [];
    state.swfDistillSession.checkpoints = [];
    state.swfDistillSession.availableTakeoverSkills = [];
    state.swfDistillSession.selectedTakeoverSkills = [];
    state.swfDistillSession.isCapturing = false;
    state.swfDistillSession.isSweeping = false;
    state.swfDistillSession.isPolishing = false;
    state.swfDistillSession.statusNote = null;
    state.swfDistillSession.polishNote = null;
    state.swfDistillSession.pendingAutoAction = null;
    renderSwfDistillerStripPanel();
  }

  function renderSwfDistillerStripPanel() {
    const mount = dom.swfDistillerStripMount;
    if (!mount) return;
    if (!state.swfDistillSession.active || !state.isStageOpen) {
      mount.style.display = 'none';
      mount.replaceChildren();
      return;
    }
    mount.style.display = 'block';
    loadSwfDistillerStripModule()
      .then(({ renderSwfDistillerStrip }) => {
        if (state.pageDisposed || !mount.isConnected || !state.swfDistillSession.active) return;
        const stripEl = renderSwfDistillerStrip({
          lessonTitle: state.swfDistillSession.lessonTitle,
          originalSwfBytes: state.swfDistillSession.originalSwfBytes,
          capturedStates: state.swfDistillSession.states,
          isCapturing: state.swfDistillSession.isCapturing,
          isSweeping: state.swfDistillSession.isSweeping,
          statusNote: state.swfDistillSession.statusNote,
          onCaptureState: () => {
            void captureCurrentSwfState(false);
          },
          onAutoSweep: () => {
            void sweepSwfStates(false);
          },
          onMoveState: (idx, delta) => {
            const target = idx + delta;
            if (target < 0 || target >= state.swfDistillSession.states.length) return;
            const next = state.swfDistillSession.states.slice();
            const [item] = next.splice(idx, 1);
            next.splice(target, 0, item);
            state.swfDistillSession.states = next;
            renderSwfDistillerStripPanel();
          },
          onRemoveState: (idx) => {
            state.swfDistillSession.states = state.swfDistillSession.states.filter((_, i) => i !== idx);
            state.swfDistillSession.statusNote = `Removed View ${idx + 1}.`;
            renderSwfDistillerStripPanel();
          },
          onOpenPromoteReview: () => {
            if (state.swfDistillSession.states.length === 0) return;
            state.swfDistillSession.reviewOpen = true;
            state.activeDrawer = 'swf';
            renderActiveDrawer(true);
          },
          onExitConvertMode: () => {
            resetSwfDistillSession();
            if (state.activeDrawer === 'swf') {
              state.activeDrawer = null;
              renderActiveDrawer();
            }
          },
        });
        mount.replaceChildren(stripEl);
      })
      .catch(() => {});
  }

  async function captureCurrentSwfState(silentIfDuplicate = false) {
    if (state.swfDistillSession.isCapturing || !state.isStageOpen) return;
    state.swfDistillSession.isCapturing = true;
    state.swfDistillSession.statusNote = null;
    renderSwfDistillerStripPanel();
    try {
      const [res, distiller] = await Promise.all([
        transport.postToPlayerWithAck<any>({ type: 'CAPTURE_SWF_STATE' }, 'SWF_STATE_CAPTURED', 6000),
        loadSwfNativeDistillerModule(),
      ]);
      if (!res?.ok || !res.snapshot) {
        state.swfDistillSession.statusNote = res?.error || 'No visible vector shapes detected on the current frame.';
      } else {
        const snap = distiller.normalizeCapturedSnapshot(
          res.snapshot,
          state.swfDistillSession.states.length,
          state.swfDistillSession.lessonTitle
        );
        const isDup = state.swfDistillSession.states.some((s) => s.fingerprint === snap.fingerprint);
        if (isDup) {
          if (!silentIfDuplicate) {
            state.swfDistillSession.statusNote = `View already captured (Frame ${snap.frameNumber}) — interact with the SWF to reach a new screen first.`;
          }
        } else if (state.swfDistillSession.states.length >= 24) {
          state.swfDistillSession.statusNote = 'Reached the 24-view cap so your native cartridge stays ultra-light.';
        } else {
          state.swfDistillSession.states = [...state.swfDistillSession.states, snap];
          if (state.swfDistillSession.states.length === 1) {
            state.swfDistillSession.format = distiller.inferRecommendedFormat(state.swfDistillSession.states);
          }
          state.swfDistillSession.checkpoints = distiller.generateEcoCheckpoints(
            state.swfDistillSession.states,
            state.swfDistillSession.lessonTitle
          );
          state.swfDistillSession.statusNote = `Captured View ${state.swfDistillSession.states.length} (Frame ${snap.frameNumber}, ${snap.nodeCount} vector nodes).`;
        }
      }
    } catch (err: any) {
      state.swfDistillSession.statusNote =
        err?.message || 'Could not capture current stage state yet — try again once the Flash stage renders.';
    } finally {
      state.swfDistillSession.isCapturing = false;
      renderSwfDistillerStripPanel();
    }
  }

  async function sweepSwfStates(openReviewAfter = false) {
    if (state.swfDistillSession.isSweeping || !state.isStageOpen) return;
    state.swfDistillSession.isSweeping = true;
    state.swfDistillSession.statusNote = 'Auto-sweeping labeled frames and keyframes within a safe time budget...';
    renderSwfDistillerStripPanel();
    try {
      const [res, distiller] = await Promise.all([
        transport.postToPlayerWithAck<any>(
          { type: 'SWEEP_SWF_STATES', maxStates: 10, budgetMs: 900 },
          'SWF_STATES_SWEPT',
          8000
        ),
        loadSwfNativeDistillerModule(),
      ]);
      const rawList = Array.isArray(res?.snapshots) ? res.snapshots : [];
      if (!res?.ok || rawList.length === 0) {
        state.swfDistillSession.statusNote =
          res?.error || 'Could not auto-detect additional frames; interact with the stage and click Capture State.';
      } else {
        const existingFps = new Set(state.swfDistillSession.states.map((s) => s.fingerprint));
        const added: any[] = [];
        for (const raw of rawList) {
          if (state.swfDistillSession.states.length + added.length >= 24) break;
          const norm = distiller.normalizeCapturedSnapshot(
            raw,
            state.swfDistillSession.states.length + added.length,
            state.swfDistillSession.lessonTitle
          );
          if (!existingFps.has(norm.fingerprint)) {
            existingFps.add(norm.fingerprint);
            added.push(norm);
          }
        }
        state.swfDistillSession.states = [...state.swfDistillSession.states, ...added];
        state.swfDistillSession.format = distiller.inferRecommendedFormat(state.swfDistillSession.states);
        state.swfDistillSession.checkpoints = distiller.generateEcoCheckpoints(
          state.swfDistillSession.states,
          state.swfDistillSession.lessonTitle
        );
        state.swfDistillSession.statusNote =
          added.length > 0
            ? `Auto-sweep captured ${added.length} distinct view${added.length === 1 ? '' : 's'} (${state.swfDistillSession.states.length} total).`
            : 'All swept frames were already captured. Interact with buttons on stage to reach new screens.';

        if (openReviewAfter && state.swfDistillSession.states.length > 0) {
          state.swfDistillSession.reviewOpen = true;
          state.activeDrawer = 'swf';
          renderActiveDrawer(true);
        }
      }
    } catch (err: any) {
      state.swfDistillSession.statusNote =
        err?.message || 'Auto-sweep timed out — use Capture State while interacting live.';
    } finally {
      state.swfDistillSession.isSweeping = false;
      renderSwfDistillerStripPanel();
    }
  }

  function saveAndLaunchPromotedNativeCartridge(distilled: any) {
    const m = distilled?.metrics;
    const kbText = m ? `${(m.nativeTotalBytes / 1024).toFixed(1)} KB` : 'compact';
    const savedHint = m && m.savedPercent > 0 ? ` (${m.savedPercent}% smaller than source SWF)` : '';
    const cart: CartridgeDefinition = {
      id: distilled.id,
      title: distilled.title,
      stage: distilled.stage || 'NATIVE DISTILLED',
      category: 'Distilled Native Lessons',
      type: distilled.type === 'Sim' ? 'Sim' : 'Slide',
      desc: `Promoted from legacy Flash into pure W3C SVG + bytecode-free AST (${kbText}, ${m?.stateCount || 1} views, 0 B Flash bytecode).`,
      icon: distilled.type === 'Sim' ? '🎮' : '📑',
      source: 'user',
      svgMarkup: distilled.svgMarkup,
      astSource: distilled.astSource,
      author: 'Run-to-Convert Distiller',
      version: 'Native AST 1.0',
      invariants: ['Pure W3C SVG', 'Zero Flash Bytecode', 'BSL & Subtitles Ready'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const promoteSafety = scanExternalCartridgeSafety(cart);
    if (!promoteSafety.allowed) {
      showImportStatus(promoteSafety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    resetSwfDistillSession();
    state.launcherImportPanel = null;
    renderLauncherImportPanel();
    if (state.activeDrawer === 'swf') {
      state.activeDrawer = null;
      renderActiveDrawer();
    }
    refreshDropdown();
    renderGrid();
    launchCustomCartridge(cart);
    showImportStatus(
      `✓ Promoted "${cart.title}" to Native AST (${kbText}${savedHint}, 0 B Flash bytecode) — saved to Local Vault with BSL, subtitles & checkpoints active.`,
      'success'
    );
  }

  function saveAndLaunchTranspiledPhet(res: any) {
    const phetMeta = res?.metadata;
    const rawId = phetMeta?.simName || `phet-${Date.now().toString(36)}`;
    const cleanId = rawId
      .replace(/\.(html|htm|json|phet|swf)$/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-') || `phet-${Date.now().toString(36)}`;
    const cleanTitle =
      phetMeta?.title || `Science Sim: ${cleanId.replace(/[-_]/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}`;
    const isLegacySwf = Boolean(phetMeta?.isFlashSwf);
    const isLiveCaptured = phetMeta?.synthesisMode === 'live-captured';
    const attributionNote = phetMeta?.licenseAttribution ? ` ${phetMeta.licenseAttribution}` : '';
    const cart: CartridgeDefinition = {
      id: cleanId.startsWith('phet-') || isLegacySwf ? cleanId : `html5-${cleanId}`,
      title: cleanTitle,
      stage: isLegacySwf ? 'FLASH TRANSLATED' : isLiveCaptured ? 'HTML5 LIVE CAPTURE' : 'HTML5 SIMULATION',
      category: isLegacySwf ? 'Imported Flash' : 'Science',
      type: 'Sim',
      desc: phetMeta
        ? `${isLiveCaptured ? 'Live-captured' : 'Statically distilled'} from ${((phetMeta.originalSizeBytes || 0) / 1024).toFixed(0)} KB HTML5 simulation bundle to ${(phetMeta.distilledSizeBytes / 1024).toFixed(1)} KB native SVG + AST (${phetMeta.compressionRatio}).${attributionNote}`
        : 'Distilled HTML5 simulation running 100% offline as native SVG + AST.',
      icon: isLegacySwf ? '⚡' : isLiveCaptured ? '🔬' : '⚛️',
      source: isLegacySwf ? 'imported' : 'phet',
      svgMarkup: res.svgMarkup,
      astSource: res.astSource,
      author: phetMeta?.attributionRequired
        ? 'Adapted locally from PhET Interactive Simulations (CC-BY 4.0)'
        : 'Imported HTML5 Bundle (Local)',
      version: phetMeta?.version || '1.0.0',
      invariants: phetMeta?.detectedInvariants || ['Physical Conservation Law'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const phetSafety = scanExternalCartridgeSafety(cart);
    if (!phetSafety.allowed) {
      showImportStatus(phetSafety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    state.launcherImportPanel = null;
    renderLauncherImportPanel();
    if (state.activeDrawer === 'phet' || state.activeDrawer === 'import') {
      state.activeDrawer = null;
      renderActiveDrawer();
    }
    refreshDropdown();
    launchCustomCartridge(cart);
    const fidelitySuffix = isLiveCaptured
      ? ` (${phetMeta?.capturedElementCount || 0} SVG primitives, ${phetMeta?.capturedBindingCount || 0} fitted bindings)`
      : phetMeta?.fidelityTier === 'approximate'
        ? ' (Safe Static Estimate — open HTML5 Sim Inspector for opt-in Live Capture)'
        : '';
    showImportStatus(
      `${isLiveCaptured ? '🔬 Live-captured' : '⚛️ Distilled'} "${cart.title}"${phetMeta?.compressionRatio ? ` (${phetMeta.compressionRatio})` : ''}${fidelitySuffix} — saved to Local Vault & launched on stage.`,
      'success'
    );
  }

  function saveAndLaunchTranspiledSwf(
    res: any,
    rawName: string,
    mode: 'run' | 'run-to-convert' | 'quick-transform' = 'run'
  ) {
    state.swfRuntimeHealth = null;
    const cleanId = (rawName || 'imported-swf')
      .replace(/\.swf$/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-') || `flash-${Date.now().toString(36)}`;
    const cleanTitle = cleanId.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const swfMeta = res?.metadata;
    const originalBytes = (res?.svgMarkup?.length || 0) + (res?.astSource?.length || 0);
    const cart: CartridgeDefinition = {
      id: cleanId,
      title: `Flash: ${cleanTitle}`,
      stage: 'FLASH TRANSLATED',
      category: 'Imported Flash',
      type: 'Sim',
      desc: swfMeta
        ? `Transpiled from Flash SWF v${swfMeta.version} (${swfMeta.signature}, ${swfMeta.width}×${swfMeta.height}, ${swfMeta.shapeCount} vector shapes, ${swfMeta.frameCount} frames) into 60 FPS native SVG + AST.`
        : 'Transpiled from legacy Adobe Flash SWF into 60 FPS deterministic vector SVG + AST.',
      icon: '⚡',
      source: 'imported',
      svgMarkup: res.svgMarkup,
      astSource: res.astSource,
      author: 'Flash Archive',
      version: `Flash v${swfMeta?.version || 9}`,
      invariants: ['Legacy Vector Timeline', 'ActionScript Translation'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const swfSafety = scanExternalCartridgeSafety(cart);
    if (!swfSafety.allowed) {
      showImportStatus(swfSafety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    state.launcherImportPanel = null;
    renderLauncherImportPanel();
    if (state.activeDrawer === 'swf' || state.activeDrawer === 'import') {
      state.activeDrawer = null;
      renderActiveDrawer();
    }
    refreshDropdown();
    launchCustomCartridge(cart);

    if (mode === 'run-to-convert' || mode === 'quick-transform') {
      const rawTakeoverSkills: string[] = Array.isArray(swfMeta?.intentLift?.takeoverSkillAst)
        ? swfMeta.intentLift.takeoverSkillAst
        : [];
      const skillLabels: Record<string, string> = {
        'morph-mask-reveal': 'Morph Mask Reveal',
        'actor-phase-rig': 'Multi-Phase Actor Rig',
        'mode-screens': 'Modal Screen States',
        'arcade-wave-loop': 'Arcade Wave Loop',
        'arrow-mover': 'Arrow-Key Actor Control',
        'wasd-mover': 'WASD Actor Control',
        'frame-timeline': 'Declarative Frame Timeline',
        'state-button': 'Declarative State Button',
      };
      const seenSkillKeys = new Set<string>();
      const availableTakeoverSkills = rawTakeoverSkills
        .map((line) => String(line || '').trim())
        .filter((line) => line.startsWith('(:use-skill ') && line.endsWith(')'))
        .reduce<Array<{ id: string; label: string; astLine: string }>>((acc, astLine) => {
          const m = astLine.match(/^\(:use-skill\s+"([^"]+)"/);
          if (!m || !m[1]) return acc;
          const id = m[1].trim();
          const key = `${id}::${astLine}`;
          if (seenSkillKeys.has(key)) return acc;
          seenSkillKeys.add(key);
          const fallbackLabel = id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          acc.push({ id, label: skillLabels[id] || fallbackLabel, astLine });
          return acc;
        }, []);
      state.swfDistillSession = {
        active: true,
        reviewOpen: false,
        lessonTitle: cleanTitle,
        stageTag: 'KS3 CURRICULUM',
        format: swfMeta?.isActionScript3 ? 'Slide' : 'Sim',
        originalSwfBytes: originalBytes,
        states: [],
        checkpoints: [],
        availableTakeoverSkills,
        selectedTakeoverSkills: availableTakeoverSkills.map((s) => s.astLine),
        isCapturing: false,
        isSweeping: false,
        isPolishing: false,
        statusNote:
          mode === 'quick-transform'
            ? 'Mounting SWF stage and running bounded Quick Transform frame sweep...'
            : 'Live Flash stage mounted — capturing initial view. Interact with the SWF and capture each screen you want to promote.',
        polishNote: null,
        pendingAutoAction: mode === 'quick-transform' ? 'sweep' : 'capture',
      };
      renderSwfDistillerStripPanel();
      if (state.isIframeReady) {
        setTimeout(() => {
          if (state.pageDisposed || !state.swfDistillSession.active || !state.isStageOpen) return;
          const action = state.swfDistillSession.pendingAutoAction;
          state.swfDistillSession.pendingAutoAction = null;
          if (action === 'sweep') {
            void sweepSwfStates(true);
          } else if (action === 'capture') {
            void captureCurrentSwfState(true);
          }
        }, 550);
      }
    } else {
      resetSwfDistillSession();
    }

    if (swfMeta?.isActionScript3) {
      showImportStatus(
        `⚡ Imported "${cart.title}" (ActionScript 3.0 / AVM2) — running offline in pure SVG (Stage3D/WebGL, Pixel Bender shaders, streaming video, and external network APIs are not supported).`,
        'success'
      );
    } else if (mode === 'run-to-convert') {
      showImportStatus(
        `Run-to-Convert active for "${cleanTitle}" — play the live stage below and click Capture State on each screen to promote to Native AST.`,
        'success'
      );
    } else if (mode === 'quick-transform') {
      showImportStatus(
        `Quick Transform started for "${cleanTitle}" — sweeping visible vector frames into a Native AST draft.`,
        'success'
      );
    } else {
      const skipHint = swfMeta?.strippedPreloaderFrames
        ? ` (skipped ${swfMeta.strippedPreloaderFrames} preloader frame(s) → Frame ${swfMeta.entryFrame || (swfMeta.strippedPreloaderFrames + 1)})`
        : '';
      showImportStatus(`⚡ Imported "${cart.title}" into Local Vault & launched on stage${skipHint}.`, 'success');
    }
  }

  function saveAndLaunchRescuedFilmCartridge(film: {
    id: string;
    title: string;
    stage: string;
    videoUrl: string;
    videoFit: 'contain' | 'cover' | 'fill';
    durationSec: number;
    svgMarkup: string;
    astSource: string;
  }) {
    const now = Date.now();
    const cart: CartridgeDefinition = {
      id: film.id,
      title: film.title,
      stage: film.stage || 'INTERACTIVE FILM',
      category: 'Interactive Films',
      type: 'Film',
      desc: `Rescued from legacy Flash video into a pure native :type "Film" cartridge (${Math.round(film.durationSec)}s, 0 B Flash bytecode) with transparent W3C SVG overlay.`,
      icon: '🎬',
      source: 'user',
      svgMarkup: film.svgMarkup,
      astSource: film.astSource,
      author: 'SWF-to-Film Rescue',
      version: 'Film AST 1.0',
      invariants: ['Pure W3C SVG Overlay', 'Zero Flash Bytecode', 'Synchronized Video Timeline'],
      createdAt: now,
      updatedAt: now,
    };
    saveCustomCartridge(cart);
    resetSwfDistillSession();
    state.launcherImportPanel = null;
    renderLauncherImportPanel();
    refreshDropdown();
    renderGrid();
    launchCustomCartridge(cart);
    state.activeDrawer = 'film-studio';
    renderActiveDrawer(true);
    showImportStatus(
      `🎬 Rescued "${cart.title}" into a pure native :type "Film" cartridge (0 B Flash bytecode) — Film Studio is ready to stamp subtitles, SVG callouts & checkpoints.`,
      'success'
    );
  }

  function saveAndLaunchQuickBuiltCartridge(compiled: CompiledSkillCartridge) {
    const icon =
      compiled.kind === 'crossword'
        ? '🧩'
        : compiled.kind === 'scenario-quiz'
          ? '🎯'
          : '🧲';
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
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
      state.activeDrawer === 'phet' ||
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
    targetEl.textContent = '';
    const loading = document.createElement('div');
    loading.style.cssText = 'padding:12px; font-size:0.8rem; color:#94a3b8;';
    loading.textContent = '⏳ Loading Zero-Code Quick Builder...';
    targetEl.appendChild(loading);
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

  function renderPhetPanelInto(targetEl: HTMLElement, onClosePanel: () => void) {
    targetEl.innerHTML =
      '<div style="padding:12px; font-size:0.8rem; color:#94a3b8;">⏳ Loading HTML5 Simulation Transpiler...</div>';
    loadPhetDrawerModule()
      .then(({ renderPhetTranspilerDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const drawerEl = renderPhetTranspilerDrawer({
          setCustomSvgCode: () => {},
          setCustomAstCode: () => {},
          postToPlayer: (payload) => transport.postToPlayer(payload),
          setHotReloadFlash: () => {},
          onLaunchCartridge: (res) => saveAndLaunchTranspiledPhet(res),
          onClose: onClosePanel,
        });
        targetEl.replaceChildren(drawerEl);
      })
      .catch((err) => {
        renderDrawerLoadError(targetEl, 'HTML5 Simulation Importer', err);
      });
  }

  function renderSwfPanelInto(targetEl: HTMLElement, mode: 'launcher' | 'stage', onClosePanel: () => void) {
    targetEl.innerHTML =
      '<div style="padding:12px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Historic Flash (.swf) Transpiler...</div>';
    loadSwfDrawerModule()
      .then(({ renderSwfTranspilerDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const rerender = () => {
          if (mode === 'launcher' && state.launcherImportPanel === 'swf') {
            renderLauncherImportPanel();
          } else if (mode === 'stage' && state.activeDrawer === 'swf') {
            renderActiveDrawer(true);
          }
        };
        const drawerEl = renderSwfTranspilerDrawer({
          swfResult,
          swfRawBuffer,
          setSwfRawBuffer: (buf) => {
            swfRawBuffer = buf;
          },
          swfRuntimeHealth: state.swfRuntimeHealth,
          setSwfResult: (val) => {
            swfResult = val;
            state.swfRuntimeHealth = null;
            rerender();
          },
          isParsingSwf,
          setIsParsingSwf: (val) => {
            isParsingSwf = val;
            rerender();
          },
          swfError,
          setSwfError: (err) => {
            swfError = err;
            rerender();
          },
          swfDragActive,
          setSwfDragActive: (val) => {
            if (swfDragActive !== val) {
              swfDragActive = val;
              rerender();
            }
          },
          swfFileName: state.swfFileName,
          setSwfFileName: (name) => {
            state.swfFileName = name;
          },
          selectedMode: swfSelectedMode,
          setSelectedMode: (m) => {
            swfSelectedMode = m;
          },
          setCustomSvgCode: () => {},
          setCustomAstCode: () => {},
          postToPlayer: (payload) => transport.postToPlayer(payload),
          setHotReloadFlash: () => {},
          onLaunchCartridge: (res, name, launchMode) =>
            saveAndLaunchTranspiledSwf(res, name, launchMode || swfSelectedMode),
          onLaunchFilmCartridge: (film) => saveAndLaunchRescuedFilmCartridge(film),
          distillReview: state.swfDistillSession.reviewOpen
            ? {
                reviewOpen: true,
                lessonTitle: state.swfDistillSession.lessonTitle,
                stageTag: state.swfDistillSession.stageTag,
                format: state.swfDistillSession.format,
                states: state.swfDistillSession.states,
                checkpoints: state.swfDistillSession.checkpoints,
                availableTakeoverSkills: state.swfDistillSession.availableTakeoverSkills,
                selectedTakeoverSkills: state.swfDistillSession.selectedTakeoverSkills,
                originalSwfBytes: state.swfDistillSession.originalSwfBytes,
                isPolishing: state.swfDistillSession.isPolishing,
                polishNote: state.swfDistillSession.polishNote,
              }
            : null,
          onUpdateDistillReview: (patch) => {
            Object.assign(state.swfDistillSession, patch);
            rerender();
            renderSwfDistillerStripPanel();
          },
          onBackToLiveCapture: () => {
            state.swfDistillSession.reviewOpen = false;
            if (state.activeDrawer === 'swf') {
              state.activeDrawer = null;
              renderActiveDrawer();
            }
            renderSwfDistillerStripPanel();
          },
          onSavePromotedCartridge: (distilled) => saveAndLaunchPromotedNativeCartridge(distilled),
          onClose: onClosePanel,
        });
        targetEl.replaceChildren(drawerEl);
      })
      .catch((err) => {
        renderDrawerLoadError(targetEl, 'Flash (.swf) Importer', err);
      });
  }

  function renderUnifiedImportPanelInto(
    targetEl: HTMLElement,
    mode: 'launcher' | 'stage',
    activeTab: UnifiedImportTab,
    onSwitchTab: (tab: UnifiedImportTab) => void,
    onClosePanel: () => void
  ) {
    targetEl.innerHTML =
      '<div style="padding:12px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Unified Lab Importer...</div>';
    loadUnifiedImportDrawerModule()
      .then(({ renderUnifiedImportDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const drawerEl = renderUnifiedImportDrawer({
          initialTab: activeTab,
          onTabChange: onSwitchTab,
          onFilesSelected: (files) => onUploadFiles(files),
          onLaunchBuiltinPhet: (key) => {
            onClosePanel();
            onLaunchBuiltinPhet(key);
          },
          onMountQuickBuilder: (bodyEl) => renderQuickBuilderPanelInto(bodyEl, onClosePanel),
          onMountPhetInspector: (bodyEl) => renderPhetPanelInto(bodyEl, onClosePanel),
          onMountSwfStudio: (bodyEl) => renderSwfPanelInto(bodyEl, mode, onClosePanel),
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
    if (dom.launcherPhetBtn) {
      dom.launcherPhetBtn.setAttribute('aria-expanded', String(state.launcherImportPanel === 'phet'));
      dom.launcherPhetBtn.style.background = state.launcherImportPanel === 'phet' ? '#bae6fd' : '#e0f2fe';
      dom.launcherPhetBtn.style.borderColor = state.launcherImportPanel === 'phet' ? '#0369a1' : '#0284c7';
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
        : state.launcherImportPanel === 'phet'
          ? 'phet'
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

    dom.drawerMount.innerHTML = '';
    if (state.activeDrawer !== 'diagnostics') {
      mountedDiagnosticsEl = null;
      mountedDiagnosticsPreset = '';
    }
    if (state.activeDrawer !== 'ai-tutor') {
      mountedAiTutorEl = null;
      state.mountedAiTutorHandle = null;
      state.mountedAiTutorPreset = '';
    }

    if (dom.aiTutorBtn) {
      dom.aiTutorBtn.style.background = state.activeDrawer === 'ai-tutor' ? '#581c87' : '#1e293b';
      dom.aiTutorBtn.style.borderColor = state.activeDrawer === 'ai-tutor' ? '#c084fc' : '#9333ea';
    }
    if (dom.labDrawerBtn) {
      dom.labDrawerBtn.style.background = state.activeDrawer === 'lab' ? '#0369a1' : '#1e293b';
      dom.labDrawerBtn.style.borderColor = state.activeDrawer === 'lab' ? '#38bdf8' : '#0284c7';
    }
    if (dom.filmStudioBtn) {
      dom.filmStudioBtn.style.background = state.activeDrawer === 'film-studio' ? '#0369a1' : '#1e293b';
      dom.filmStudioBtn.style.borderColor = state.activeDrawer === 'film-studio' ? '#38bdf8' : '#0284c7';
      dom.filmStudioBtn.style.color = state.activeDrawer === 'film-studio' ? '#ffffff' : '#38bdf8';
    }
    if (dom.embedBtn) {
      dom.embedBtn.style.background = state.activeDrawer === 'embed' ? '#065f46' : '#1e293b';
      dom.embedBtn.style.borderColor = state.activeDrawer === 'embed' ? '#34d399' : '#059669';
    }
    if (dom.diagnosticsBtn) {
      dom.diagnosticsBtn.style.background = state.activeDrawer === 'diagnostics' ? '#14532d' : '#1e293b';
      dom.diagnosticsBtn.style.borderColor = state.activeDrawer === 'diagnostics' ? '#4ade80' : '#16a34a';
    }
    const isImportDrawerOpen =
      state.activeDrawer === 'import' ||
      state.activeDrawer === 'create' ||
      state.activeDrawer === 'phet' ||
      state.activeDrawer === 'swf';
    if (dom.openBtn) {
      dom.openBtn.setAttribute('aria-expanded', String(isImportDrawerOpen));
      dom.openBtn.style.background = isImportDrawerOpen ? '#0369a1' : '#1e293b';
      dom.openBtn.style.borderColor = isImportDrawerOpen ? '#38bdf8' : '#0284c7';
      dom.openBtn.style.color = isImportDrawerOpen ? '#ffffff' : '#38bdf8';
    }
    if (dom.swfImportBtn) {
      dom.swfImportBtn.style.background = state.activeDrawer === 'swf' ? '#78350f' : '#1e293b';
      dom.swfImportBtn.style.borderColor = state.activeDrawer === 'swf' ? '#fbbf24' : '#d97706';
    }
    if (dom.phetImportBtn) {
      dom.phetImportBtn.style.background = state.activeDrawer === 'phet' ? '#075985' : '#1e293b';
      dom.phetImportBtn.style.borderColor = state.activeDrawer === 'phet' ? '#38bdf8' : '#0284c7';
    }

    if (!state.activeDrawer) {
      dom.drawerMount.style.display = 'none';
      return;
    }

    dom.drawerMount.style.display = 'block';

    if (state.activeDrawer === 'ai-tutor') {
      const drawerEl = renderNanoAiTutorDrawer({
        isOpen: true,
        onClose: () => {
          state.activeDrawer = null;
          renderActiveDrawer();
        },
        preset: state.activePreset,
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
        dom.drawerMount.appendChild(drawerEl);
      }
    } else if (state.activeDrawer === 'lab') {
      const drawerEl = renderAstInteractiveLabDrawer({
        isOpen: true,
        onClose: () => {
          state.activeDrawer = null;
          renderActiveDrawer();
        },
        preset: state.activePreset,
      });
      if (drawerEl) dom.drawerMount.appendChild(drawerEl);
    } else if (state.activeDrawer === 'diagnostics') {
      const activeMeta = getPresetMeta(state.activePreset);
      const shouldAutoRun = state.autoRunEppBenchOnce;
      state.autoRunEppBenchOnce = false;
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
      dom.drawerMount.appendChild(drawerEl);
    } else if (state.activeDrawer === 'embed') {
      const getEmbedSnippet = (mode: PlayerDisplayMode) =>
        `<iframe src="${window.location.origin}${base}player.html?preset=${state.activePreset}&mode=${mode}" title="Lumina Interactive Vector Player" width="800" height="480" frameborder="0" allowfullscreen></iframe>`;

      const drawerEl = renderPlayerEmbedModal({
        isOpen: true,
        onClose: () => {
          state.activeDrawer = null;
          renderActiveDrawer();
        },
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

      if (drawerEl) {
        dom.drawerMount.appendChild(drawerEl);
      }
    } else if (state.activeDrawer === 'film-studio') {
      const mount = dom.drawerMount;
      mount.innerHTML =
        '<div style="padding:12px 18px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Film Overlay Studio...</div>';
      loadFilmStudioDrawerModule()
        .then(({ renderFilmOverlayStudioDrawer }) => {
          if (state.pageDisposed || state.activeDrawer !== 'film-studio' || !mount.isConnected) return;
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
            onClose: () => {
              state.activeDrawer = null;
              renderActiveDrawer();
            },
          });
          mount.replaceChildren(drawerEl);
        })
        .catch((err) => {
          renderDrawerLoadError(mount, 'Film Overlay Studio', err);
        });
    } else if (state.activeDrawer === 'lab-sheet') {
      const mount = dom.drawerMount;
      const loadingDiv = document.createElement('div');
      loadingDiv.setAttribute('style', 'padding:12px 18px; font-size:0.8rem; color:#94a3b8;');
      loadingDiv.textContent = '⏳ Loading Lab Sheet & Print-to-PDF Engine…';
      mount.replaceChildren(loadingDiv);

      if (!labSheetDrawerModulePromise) {
        labSheetDrawerModulePromise = import('../../components/player/LabSheetDrawer').catch((err) => {
          labSheetDrawerModulePromise = null;
          throw err;
        });
      }

      const activeProjRaw = state.latestTelemetry?.variables?.clProjectIdx;
      const activeProjectIndex =
        typeof activeProjRaw === 'number' && Number.isFinite(activeProjRaw)
          ? Math.max(0, Math.floor(activeProjRaw))
          : 0;

      labSheetDrawerModulePromise
        .then(({ renderLabSheetDrawer }) => {
          if (state.pageDisposed || state.activeDrawer !== 'lab-sheet' || !mount.isConnected) return;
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
          renderDrawerLoadError(mount, 'Lab Sheet & Print Engine', err);
        });
    } else if (
      state.activeDrawer === 'import' ||
      state.activeDrawer === 'create' ||
      state.activeDrawer === 'swf' ||
      state.activeDrawer === 'phet'
    ) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'padding:16px 18px; color:#f8fafc;';
      dom.drawerMount.appendChild(wrap);
      const activeTab: UnifiedImportTab =
        state.activeDrawer === 'create'
          ? 'create'
          : state.activeDrawer === 'phet'
            ? 'phet'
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
        () => {
          state.activeDrawer = null;
          renderActiveDrawer();
        }
      );
    }
  }

  function dispose() {
    swfRawBuffer = null;
    mountedDiagnosticsEl = null;
    mountedAiTutorEl = null;
    mountedLabSheetEl = null;
    mountedLabSheetPreset = '';
    state.mountedAiTutorHandle = null;
  }

  return {
    renderActiveDrawer,
    renderLauncherImportPanel,
    renderSwfDistillerStripPanel,
    showImportStatus,
    clearImportStatus,
    captureCurrentSwfState,
    sweepSwfStates,
    resetSwfDistillSession,
    dispose,
  };
}
