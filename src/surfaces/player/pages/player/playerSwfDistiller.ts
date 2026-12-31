// src/pages/player/playerSwfDistiller.ts
// Extracted SWF Run-to-Convert Distiller, Quick Transform, & SWF-to-Film Rescue controller.
// Keeps heavy Flash transpiler & distiller workflows cleanly modularized and strictly lazy-loaded.
import {
  saveCustomCartridge,
  type CartridgeDefinition,
} from '../../../../services/cartridgeStore';
import { scanExternalCartridgeSafety } from '../../services/cartridgeSafeguard';
import type { PlayerTransport } from './playerTransport';
import type { PlayerDomRefs, PlayerRuntimeState } from './playerTypes';

export interface SwfDistillerController {
  renderSwfDistillerStripPanel(): void;
  captureCurrentSwfState(silentIfDuplicate?: boolean): Promise<void>;
  sweepSwfStates(openReviewAfter?: boolean): Promise<void>;
  resetSwfDistillSession(): void;
  renderSwfPanelInto(targetEl: HTMLElement, mode: 'launcher' | 'stage', onClosePanel: () => void): void;
  dispose(): void;
}

export interface CreateSwfDistillerControllerDeps {
  dom: PlayerDomRefs;
  state: PlayerRuntimeState;
  transport: PlayerTransport;
  launchCustomCartridge: (cart: CartridgeDefinition) => void;
  refreshDropdown: () => void;
  renderGrid: () => void;
  showImportStatus: (message: string, kind?: 'success' | 'error') => void;
  renderDrawerLoadError: (targetEl: HTMLElement, label: string, err: unknown) => void;
  renderLoadingPlaceholder: (targetEl: HTMLElement, text: string) => void;
  rerenderLauncherImportPanel: () => void;
  rerenderActiveDrawer: (forceRebuild?: boolean) => void;
  createLazyLoader: <T>(importer: () => Promise<T>) => () => Promise<T>;
}

const TAKEOVER_SKILL_LABELS: Record<string, string> = {
  'morph-mask-reveal': 'Morph Mask Reveal',
  'actor-phase-rig': 'Multi-Phase Actor Rig',
  'mode-screens': 'Modal Screen States',
  'arcade-wave-loop': 'Arcade Wave Loop',
  'arrow-mover': 'Arrow-Key Actor Control',
  'wasd-mover': 'WASD Actor Control',
  'frame-timeline': 'Declarative Frame Timeline',
  'state-button': 'Declarative State Button',
};

export function createSwfDistillerController(
  deps: CreateSwfDistillerControllerDeps
): SwfDistillerController {
  const {
    dom,
    state,
    transport,
    launchCustomCartridge,
    refreshDropdown,
    renderGrid,
    showImportStatus,
    renderDrawerLoadError,
    renderLoadingPlaceholder,
    rerenderLauncherImportPanel,
    rerenderActiveDrawer,
    createLazyLoader,
  } = deps;

  let swfResult: any = null;
  let swfRawBuffer: ArrayBuffer | null = null;
  let swfSelectedMode: 'run' | 'run-to-convert' | 'quick-transform' = 'run-to-convert';
  let isParsingSwf = false;
  let swfError: string | null = null;
  let swfDragActive = false;

  const loadSwfDrawerModule = createLazyLoader(
    () => import('../../components/player/SwfTranspilerDrawer')
  );
  const loadSwfDistillerStripModule = createLazyLoader(
    () => import('../../components/player/SwfDistillerStrip')
  );
  const loadSwfNativeDistillerModule = createLazyLoader(
    () => import('../../../../utils/swfNativeDistiller')
  );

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
            rerenderActiveDrawer(true);
          },
          onExitConvertMode: () => {
            resetSwfDistillSession();
            if (state.activeDrawer === 'swf') {
              state.activeDrawer = null;
              rerenderActiveDrawer();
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
          rerenderActiveDrawer(true);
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
    const now = Date.now();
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
      createdAt: now,
      updatedAt: now,
    };
    const promoteSafety = scanExternalCartridgeSafety(cart);
    if (!promoteSafety.allowed) {
      showImportStatus(promoteSafety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    resetSwfDistillSession();
    state.launcherImportPanel = null;
    rerenderLauncherImportPanel();
    if (state.activeDrawer === 'swf') {
      state.activeDrawer = null;
      rerenderActiveDrawer();
    }
    refreshDropdown();
    renderGrid();
    launchCustomCartridge(cart);
    showImportStatus(
      `✓ Promoted "${cart.title}" to Native AST (${kbText}${savedHint}, 0 B Flash bytecode) — saved to Local Vault with BSL, subtitles & checkpoints active.`,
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
    const now = Date.now();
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
      createdAt: now,
      updatedAt: now,
    };
    const swfSafety = scanExternalCartridgeSafety(cart);
    if (!swfSafety.allowed) {
      showImportStatus(swfSafety.reason || 'Cartridge blocked by safeguarding policy.', 'error');
      return;
    }
    saveCustomCartridge(cart);
    state.launcherImportPanel = null;
    rerenderLauncherImportPanel();
    if (state.activeDrawer === 'swf' || state.activeDrawer === 'import') {
      state.activeDrawer = null;
      rerenderActiveDrawer();
    }
    refreshDropdown();
    launchCustomCartridge(cart);

    if (mode === 'run-to-convert' || mode === 'quick-transform') {
      const rawTakeoverSkills: string[] = Array.isArray(swfMeta?.intentLift?.takeoverSkillAst)
        ? swfMeta.intentLift.takeoverSkillAst
        : [];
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
          acc.push({ id, label: TAKEOVER_SKILL_LABELS[id] || fallbackLabel, astLine });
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
    rerenderLauncherImportPanel();
    refreshDropdown();
    renderGrid();
    launchCustomCartridge(cart);
    state.activeDrawer = 'film-studio';
    rerenderActiveDrawer(true);
    showImportStatus(
      `🎬 Rescued "${cart.title}" into a pure native :type "Film" cartridge (0 B Flash bytecode) — Film Studio is ready to stamp subtitles, SVG callouts & checkpoints.`,
      'success'
    );
  }

  function renderSwfPanelInto(targetEl: HTMLElement, mode: 'launcher' | 'stage', onClosePanel: () => void) {
    renderLoadingPlaceholder(targetEl, '⏳ Loading Historic Flash (.swf) Transpiler...');
    loadSwfDrawerModule()
      .then(({ renderSwfTranspilerDrawer }) => {
        if (state.pageDisposed || !targetEl.isConnected) return;
        const rerender = () => {
          if (mode === 'launcher' && state.launcherImportPanel === 'swf') {
            rerenderLauncherImportPanel();
          } else if (mode === 'stage' && state.activeDrawer === 'swf') {
            rerenderActiveDrawer(true);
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
              rerenderActiveDrawer();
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

  function dispose() {
    swfRawBuffer = null;
  }

  return {
    renderSwfDistillerStripPanel,
    captureCurrentSwfState,
    sweepSwfStates,
    resetSwfDistillSession,
    renderSwfPanelInto,
    dispose,
  };
}
