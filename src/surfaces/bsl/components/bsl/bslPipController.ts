/**
 * src/components/bsl/bslPipController.ts
 *
 * Extracted Docking, Floating Drag-with-Magnetic-Snap, Layout Persistence,
 * and W3C Document Picture-in-Picture window management for NativeBslInterpreterElement.
 */

import type { BslGrammarMode } from '../../engine/bslSpatialMaps';
import { getLocalJson, setLocalJson } from '../../../../services/localStateStore';
import {
  BslContrastMode,
  BslFocusMode,
  BSL_FOCUS_PRESETS,
  isValidBslContrastMode,
  isValidBslFocusMode,
} from './bslViewportAccessibility';
import { getBslModePresentation } from './bslModePresentation';

export type BslDockCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type BslReviewSpeed = 1 | 0.75 | 0.5;

export interface BslPipLayoutState {
  mode: 'docked' | 'floating';
  corner: BslDockCorner;
  compact: boolean;
  reviewSpeed?: BslReviewSpeed;
  contrastMode?: BslContrastMode;
  focusMode?: BslFocusMode;
  left?: number;
  top?: number;
}

export const BSL_PIP_LAYOUT_STORAGE_KEY = 'stj_bsl_pip_layout';

export interface BslPipHostBridge {
  host: HTMLElement;
  getStageHostContainer(): HTMLElement | null;
  getAvatarWrapper(): HTMLElement | null;
  queryAvatarElement<T extends Element = HTMLElement>(selector: string): T | null;
  getGrammarMode(): BslGrammarMode;
  getCameraMode(): 'receiver' | 'signer';
  getVoiceEnabled(): boolean;
  isIdle(): boolean;
  onLayoutRestored(opts: {
    reviewSpeed?: BslReviewSpeed;
    contrastMode?: BslContrastMode;
    focusMode?: BslFocusMode;
  }): void;
  onSyncAfterLayout(): void;
  onStopAnimationLoop(): void;
  onStartAnimationLoop(): void;
  onRenderImmediateFrame(): void;
  onCyclePrimarySignMode(): void;
  onToggleCameraPov(): void;
  onToggleVoice(): void;
}

export class BslPipController {
  public pipWindow: Window | null = null;
  public isFloatingPopout = false;
  public layoutState: BslPipLayoutState = {
    mode: 'docked',
    corner: 'bottom-right',
    compact: true,
  };

  private pipWatchdogId: number | null = null;
  private pipThemeObserver: MutationObserver | null = null;
  private isPointerDownHeader = false;
  private isDraggingCard = false;
  private activeDragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragInitialLeft = 0;
  private dragInitialTop = 0;
  private boundPointerMove?: (e: PointerEvent) => void;
  private boundPointerUp?: (e: PointerEvent) => void;
  private boundWindowResize?: () => void;

  private static readonly PIP_SYNCED_TOKENS: readonly string[] = [
    '--stj-primary',
    '--stj-primary-hover',
    '--stj-primary-solid',
    '--stj-primary-solid-hover',
    '--stj-focus-ring',
    '--stj-font-sans',
    '--stj-radius-lg',
    '--bsl-bg',
    '--bsl-surface',
    '--bsl-surface-2',
    '--bsl-strip',
    '--bsl-border',
    '--bsl-border-strong',
    '--bsl-text',
    '--bsl-text-muted',
    '--bsl-accent',
  ];

  constructor(private readonly bridge: BslPipHostBridge) {}

  public isPoppedOut(): boolean {
    return Boolean(this.pipWindow && !this.pipWindow.closed);
  }

  public loadSavedLayout() {
    const saved = getLocalJson<Partial<BslPipLayoutState>>(BSL_PIP_LAYOUT_STORAGE_KEY);
    if (!saved || typeof saved !== 'object') return;
    const validCorners: BslDockCorner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];
    if (saved.corner && validCorners.includes(saved.corner)) {
      this.layoutState.corner = saved.corner;
    }
    if (typeof saved.compact === 'boolean') {
      this.layoutState.compact = saved.compact;
    }
    const restored: {
      reviewSpeed?: BslReviewSpeed;
      contrastMode?: BslContrastMode;
      focusMode?: BslFocusMode;
    } = {};
    if (saved.reviewSpeed === 0.5 || saved.reviewSpeed === 0.75 || saved.reviewSpeed === 1) {
      this.layoutState.reviewSpeed = saved.reviewSpeed;
      restored.reviewSpeed = saved.reviewSpeed;
    }
    if (isValidBslContrastMode(saved.contrastMode)) {
      this.layoutState.contrastMode = saved.contrastMode;
      restored.contrastMode = saved.contrastMode;
    }
    if (isValidBslFocusMode(saved.focusMode)) {
      this.layoutState.focusMode = saved.focusMode;
      restored.focusMode = saved.focusMode;
    }
    if (
      saved.mode === 'floating' &&
      typeof saved.left === 'number' &&
      Number.isFinite(saved.left) &&
      typeof saved.top === 'number' &&
      Number.isFinite(saved.top)
    ) {
      this.layoutState.mode = 'floating';
      this.layoutState.left = saved.left;
      this.layoutState.top = saved.top;
    } else {
      this.layoutState.mode = 'docked';
    }
    this.bridge.onLayoutRestored(restored);
  }

  public saveLayout() {
    setLocalJson(BSL_PIP_LAYOUT_STORAGE_KEY, this.layoutState);
  }

  public getHeaderClearancePx(): number {
    if (typeof document === 'undefined') return 108;
    const header = document.getElementById('persistent-header-group');
    if (header) {
      const rect = header.getBoundingClientRect();
      if (rect && Number.isFinite(rect.bottom) && rect.bottom > 40) {
        return Math.max(88, Math.ceil(rect.bottom) + 8);
      }
    }
    return 108;
  }

  public computeClampedFloatingCoords(rawLeft: number, rawTop: number): { left: number; top: number } {
    const isCompact = this.layoutState.compact;
    const floatingCard = this.bridge.host.querySelector<HTMLElement>('#bsl-floating-card');
    const minTop = this.getHeaderClearancePx();
    const cardW = isCompact ? 248 : 300;
    const estimatedCardH = isCompact ? 286 : 454;
    const measuredH = floatingCard && floatingCard.offsetHeight > 40 ? floatingCard.offsetHeight : estimatedCardH;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const maxLeft = Math.max(8, vw - cardW - 8);
    const maxTop = Math.max(minTop, vh - Math.min(measuredH, vh - minTop - 12) - 12);
    return {
      left: Math.max(8, Math.min(maxLeft, rawLeft)),
      top: Math.max(minTop, Math.min(maxTop, rawTop)),
    };
  }

  public applyPipLayout() {
    // Read header clearance BEFORE mutating any DOM styles (zero forced reflow)
    const topOffset = this.getHeaderClearancePx();
    const host = this.bridge.host;
    const floatingCard = host.querySelector<HTMLElement>('#bsl-floating-card');
    const stageContainer = host.querySelector<HTMLElement>('#bsl-stage-container');
    const pipDockedNotice = host.querySelector<HTMLElement>('#bsl-pip-docked-notice');
    const deck = this.bridge.queryAvatarElement<HTMLElement>('#bsl-interactive-deck');
    const titleEl = host.querySelector<HTMLElement>('#bsl-header-title');
    const povBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-pov');
    const voiceBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-voice');
    const compactBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-compact');
    const redockBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-redock');

    const isCompact = this.layoutState.compact;
    const isPoppedOut = this.isPoppedOut();
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const cardW = isCompact ? 248 : 300;
    const maxAllowedStageH = Math.max(185, vh - (isCompact ? 110 : 140));
    const stageH = Math.min(isCompact ? 248 : 396, maxAllowedStageH);

    if (floatingCard) {
      floatingCard.style.width = `${cardW}px`;
      floatingCard.setAttribute(
        'data-dock-corner',
        this.layoutState.mode === 'floating' ? 'floating' : this.layoutState.corner
      );

      if (
        this.layoutState.mode === 'floating' &&
        typeof this.layoutState.left === 'number' &&
        typeof this.layoutState.top === 'number'
      ) {
        const clamped = this.computeClampedFloatingCoords(this.layoutState.left, this.layoutState.top);
        this.layoutState.left = clamped.left;
        this.layoutState.top = clamped.top;
        floatingCard.style.left = `${clamped.left}px`;
        floatingCard.style.top = `${clamped.top}px`;
        floatingCard.style.right = 'auto';
        floatingCard.style.bottom = 'auto';
      } else {
        const c = this.layoutState.corner;
        const edgeOffset = 12;
        if (c === 'top-left') {
          floatingCard.style.top = `${topOffset}px`;
          floatingCard.style.left = `${edgeOffset}px`;
          floatingCard.style.right = 'auto';
          floatingCard.style.bottom = 'auto';
        } else if (c === 'top-right') {
          floatingCard.style.top = `${topOffset}px`;
          floatingCard.style.right = `${edgeOffset}px`;
          floatingCard.style.left = 'auto';
          floatingCard.style.bottom = 'auto';
        } else if (c === 'bottom-left') {
          floatingCard.style.bottom = `${edgeOffset}px`;
          floatingCard.style.left = `${edgeOffset}px`;
          floatingCard.style.top = 'auto';
          floatingCard.style.right = 'auto';
        } else {
          floatingCard.style.bottom = `${edgeOffset}px`;
          floatingCard.style.right = `${edgeOffset}px`;
          floatingCard.style.top = 'auto';
          floatingCard.style.left = 'auto';
        }
      }
    }

    if (stageContainer) {
      stageContainer.style.display = isPoppedOut ? 'none' : 'flex';
      stageContainer.style.height = `${stageH}px`;
    }
    if (pipDockedNotice) {
      pipDockedNotice.style.display = isPoppedOut ? 'flex' : 'none';
    }
    if (deck) {
      deck.style.display = isCompact && !isPoppedOut ? 'none' : 'flex';
    }
    if (titleEl) {
      const pres = getBslModePresentation(this.bridge.getGrammarMode());
      titleEl.textContent = isCompact ? pres.headerBadgeCompact : pres.headerBadgeFull;
      titleEl.style.color = pres.accentColor;
      titleEl.style.borderColor = pres.accentBorder;
    }
    if (povBtn) {
      povBtn.textContent =
        this.bridge.getCameraMode() === 'receiver'
          ? isCompact
            ? 'POV'
            : 'POV: Front'
          : isCompact
            ? '1P'
            : 'POV: Signer';
    }
    if (voiceBtn) {
      voiceBtn.textContent = this.bridge.getVoiceEnabled()
        ? isCompact
          ? '🔊'
          : '🔊 Audio'
        : isCompact
          ? '🔇'
          : '🔇 Mute';
    }
    if (compactBtn) {
      compactBtn.textContent = isCompact ? '⊞' : '⊟';
      compactBtn.title = isCompact ? 'Expand signing deck' : 'Compact In-Vision mode';
      compactBtn.setAttribute('aria-label', compactBtn.title);
    }
    if (redockBtn) {
      redockBtn.style.display = this.layoutState.mode === 'floating' ? 'inline-flex' : 'none';
    }
    const pipBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-pip');
    if (pipBtn) {
      const activePopout = isPoppedOut || (this.isFloatingPopout && this.layoutState.mode === 'floating');
      pipBtn.style.background = activePopout ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)';
      pipBtn.style.color = activePopout ? '#ffffff' : 'var(--bsl-accent, #38bdf8)';
      pipBtn.title = activePopout ? 'Dock BSL Avatar Back to Corner' : 'Pop-out / Undock BSL Window';
    }

    host.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn').forEach((btn) => {
      const c = btn.getAttribute('data-corner');
      const isActive = this.layoutState.mode === 'docked' && c === this.layoutState.corner;
      btn.style.background = isActive ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)';
      btn.style.borderColor = isActive ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)';
      btn.style.color = isActive ? '#ffffff' : '#cbd5e1';
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    this.bridge.onSyncAfterLayout();
  }

  public setDockCorner(corner: BslDockCorner) {
    this.isFloatingPopout = false;
    this.layoutState.mode = 'docked';
    this.layoutState.corner = corner;
    delete this.layoutState.left;
    delete this.layoutState.top;
    this.applyPipLayout();
    this.saveLayout();
  }

  public toggleCompactMode() {
    this.layoutState.compact = !this.layoutState.compact;
    this.applyPipLayout();
    this.saveLayout();
  }

  public bindCardDragEvents() {
    const host = this.bridge.host;
    const floatingCard = host.querySelector<HTMLElement>('#bsl-floating-card');
    const headerBar = host.querySelector<HTMLElement>('#bsl-header-bar');
    if (!floatingCard || !headerBar) return;

    headerBar.addEventListener('dblclick', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (this.layoutState.mode === 'floating') {
        this.setDockCorner(this.layoutState.corner || 'bottom-right');
      }
    });

    headerBar.addEventListener('pointerdown', (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return;
      this.isPointerDownHeader = true;
      this.isDraggingCard = false;
      this.activeDragPointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      const rect = floatingCard.getBoundingClientRect();
      const startCoords = this.computeClampedFloatingCoords(rect.left, rect.top);
      this.dragInitialLeft = startCoords.left;
      this.dragInitialTop = startCoords.top;
    });

    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.isPointerDownHeader) return;
      if (this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;

      if (!this.isDraggingCard) {
        if (Math.hypot(dx, dy) < 5) return;
        this.isDraggingCard = true;
        this.layoutState.mode = 'floating';
        floatingCard.setAttribute('data-dock-corner', 'floating');
        floatingCard.style.bottom = 'auto';
        floatingCard.style.right = 'auto';
        headerBar.style.cursor = 'grabbing';
        try {
          headerBar.setPointerCapture?.(e.pointerId);
        } catch (_) {}
        const redockBtn = host.querySelector<HTMLButtonElement>('#bsl-btn-redock');
        if (redockBtn) redockBtn.style.display = 'inline-flex';
        host.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn').forEach((btn) => {
          btn.style.background = '#1e293b';
          btn.style.borderColor = '#334155';
          btn.style.color = '#cbd5e1';
          btn.setAttribute('aria-pressed', 'false');
        });
      }

      const clamped = this.computeClampedFloatingCoords(this.dragInitialLeft + dx, this.dragInitialTop + dy);
      this.layoutState.left = clamped.left;
      this.layoutState.top = clamped.top;
      floatingCard.style.left = `${clamped.left}px`;
      floatingCard.style.top = `${clamped.top}px`;
    };

    const finishCardDrag = (e?: PointerEvent) => {
      if (!this.isPointerDownHeader && !this.isDraggingCard) return;
      if (e && this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
      const wasDragging = this.isDraggingCard;
      const pid = this.activeDragPointerId;
      this.isPointerDownHeader = false;
      this.isDraggingCard = false;
      this.activeDragPointerId = null;
      headerBar.style.cursor = 'grab';
      if (pid !== null) {
        try {
          if (headerBar.hasPointerCapture?.(pid)) {
            headerBar.releasePointerCapture(pid);
          }
        } catch (_) {}
      }

      if (wasDragging) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rect = floatingCard.getBoundingClientRect();
        const SNAP_DIST = 36;
        if (!this.isFloatingPopout) {
          if (rect.left <= SNAP_DIST && vh - rect.bottom <= SNAP_DIST + 20) {
            this.setDockCorner('bottom-left');
            return;
          }
          if (vw - rect.right <= SNAP_DIST && vh - rect.bottom <= SNAP_DIST + 20) {
            this.setDockCorner('bottom-right');
            return;
          }
          if (rect.left <= SNAP_DIST && rect.top <= 74 + SNAP_DIST) {
            this.setDockCorner('top-left');
            return;
          }
          if (vw - rect.right <= SNAP_DIST && rect.top <= 74 + SNAP_DIST) {
            this.setDockCorner('top-right');
            return;
          }
        }
        this.saveLayout();
      }
    };

    this.boundPointerUp = finishCardDrag;
    headerBar.addEventListener('lostpointercapture', () => finishCardDrag());

    this.boundWindowResize = () => {
      if (this.layoutState.mode === 'floating') {
        this.applyPipLayout();
      }
    };

    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
    window.addEventListener('resize', this.boundWindowResize);
  }

  public syncPipHeaderControls() {
    if (!this.pipWindow || this.pipWindow.closed || !this.pipWindow.document) return;
    const pipTitle = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-header-title');
    if (pipTitle) {
      const pres = getBslModePresentation(this.bridge.getGrammarMode());
      pipTitle.textContent = pres.headerBadgeCompact;
      pipTitle.style.color = pres.accentColor;
      pipTitle.style.borderColor = pres.accentBorder;
    }
    const pipPov = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-btn-pov');
    if (pipPov) {
      pipPov.textContent = this.bridge.getCameraMode() === 'receiver' ? 'POV' : '1P';
    }
    const pipVoice = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-btn-voice');
    if (pipVoice) {
      const voiceEnabled = this.bridge.getVoiceEnabled();
      pipVoice.textContent = voiceEnabled ? '🔊' : '🔇';
      pipVoice.style.background = voiceEnabled ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)';
      pipVoice.style.borderColor = voiceEnabled ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)';
    }
  }

  public pulseConnectionIndicator() {
    if (!this.pipWindow || this.pipWindow.closed || !this.pipWindow.document) return;
    const dot = this.pipWindow.document.querySelector<HTMLElement>('#pip-live-badge');
    if (!dot) return;
    dot.textContent = '● SYNCED';
    dot.style.color = '#4ade80';
  }

  public stopPipWatchdog() {
    if (this.pipWatchdogId !== null) {
      window.clearInterval(this.pipWatchdogId);
      this.pipWatchdogId = null;
    }
  }

  private startPipWatchdog() {
    this.stopPipWatchdog();
    this.pipWatchdogId = window.setInterval(() => {
      if (this.pipWindow && this.pipWindow.closed) {
        this.dockBackFromPiP(false);
      }
    }, 800);
  }

  private stopPipThemeSync() {
    if (this.pipThemeObserver) {
      this.pipThemeObserver.disconnect();
      this.pipThemeObserver = null;
    }
  }

  private syncPipThemeTokens(pipWin: Window) {
    if (!pipWin || pipWin.closed || !pipWin.document?.documentElement) return;
    const srcRoot = document.documentElement;
    const dstRoot = pipWin.document.documentElement;

    const theme = srcRoot.getAttribute('data-theme');
    if (theme) dstRoot.setAttribute('data-theme', theme);
    else dstRoot.removeAttribute('data-theme');

    const contrast = srcRoot.getAttribute('data-contrast');
    if (contrast) dstRoot.setAttribute('data-contrast', contrast);
    else dstRoot.removeAttribute('data-contrast');

    dstRoot.setAttribute('data-surface', 'bsl');

    try {
      const computed = window.getComputedStyle(srcRoot);
      for (const token of BslPipController.PIP_SYNCED_TOKENS) {
        const val = computed.getPropertyValue(token).trim();
        if (val) dstRoot.style.setProperty(token, val);
      }
    } catch (_) {}
  }

  public dockBackFromPiP(closeWindow = false) {
    const pipWin = this.pipWindow;
    this.stopPipWatchdog();
    this.stopPipThemeSync();
    this.bridge.onStopAnimationLoop();
    this.pipWindow = null;

    const avatarWrapper = this.bridge.getAvatarWrapper();
    const stageHostContainer = this.bridge.getStageHostContainer();
    if (avatarWrapper && stageHostContainer && avatarWrapper.parentElement !== stageHostContainer) {
      avatarWrapper.style.flex = '';
      avatarWrapper.style.minHeight = '';
      avatarWrapper.style.height = '100%';
      try {
        document.adoptNode(avatarWrapper);
      } catch (_) {}
      stageHostContainer.appendChild(avatarWrapper);
    }

    if (closeWindow && pipWin && !pipWin.closed) {
      try {
        pipWin.close();
      } catch (_) {}
    }

    const pipBtn = this.bridge.host.querySelector<HTMLButtonElement>('#bsl-btn-pip');
    if (pipBtn) {
      pipBtn.style.background = 'var(--bsl-surface-2, #1e293b)';
      pipBtn.style.color = 'var(--bsl-accent, #38bdf8)';
      pipBtn.title = 'Pop-out / Undock BSL Window';
    }

    this.applyPipLayout();
    if (this.bridge.host.isConnected) {
      try {
        this.bridge.onRenderImmediateFrame();
      } catch (_) {}
      this.bridge.onStartAnimationLoop();
    }
  }

  public toggleInPageFloatingPopout() {
    if (this.isFloatingPopout && this.layoutState.mode === 'floating') {
      this.isFloatingPopout = false;
      this.layoutState.compact = true;
      this.setDockCorner(this.layoutState.corner || 'bottom-right');
      return;
    }

    this.isFloatingPopout = true;
    this.layoutState.compact = false;
    this.layoutState.mode = 'floating';
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const coords = this.computeClampedFloatingCoords(vw - 324, 84);
    this.layoutState.left = coords.left;
    this.layoutState.top = coords.top;
    this.applyPipLayout();
    this.saveLayout();

    const hudNmf = this.bridge.queryAvatarElement('#bsl-hud-nmf');
    if (hudNmf && this.bridge.isIdle()) {
      hudNmf.textContent = 'Undocked • Connected to Player';
    }
  }

  public async toggleDocumentPiP() {
    if (this.pipWindow && !this.pipWindow.closed) {
      this.dockBackFromPiP(true);
      return;
    }

    let isEmbeddedIframe = false;
    try {
      isEmbeddedIframe = window.self !== window.top;
    } catch (_) {
      isEmbeddedIframe = true;
    }

    if (isEmbeddedIframe || !('documentPictureInPicture' in window)) {
      this.toggleInPageFloatingPopout();
      return;
    }

    try {
      const pipWin: Window = await (window as any).documentPictureInPicture.requestWindow({
        width: 340,
        height: 490,
        disallowReturnToOpener: false,
      });

      const avatarWrapper = this.bridge.getAvatarWrapper();
      const stageHostContainer = this.bridge.getStageHostContainer();
      if (!pipWin || !avatarWrapper || !stageHostContainer) return;
      this.pipWindow = pipWin;
      this.isFloatingPopout = false;

      [...document.styleSheets].forEach((styleSheet) => {
        try {
          const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join('');
          if (cssRules) {
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          }
        } catch (_) {
          const href = (styleSheet as CSSStyleSheet).href;
          if (href) {
            const link = pipWin.document.createElement('link');
            link.rel = 'stylesheet';
            link.type = styleSheet.type || 'text/css';
            link.href = href;
            pipWin.document.head.appendChild(link);
          }
        }
      });

      this.syncPipThemeTokens(pipWin);
      this.stopPipThemeSync();
      if (typeof MutationObserver !== 'undefined') {
        this.pipThemeObserver = new MutationObserver(() => {
          if (this.pipWindow === pipWin && !pipWin.closed) {
            this.syncPipThemeTokens(pipWin);
          }
        });
        this.pipThemeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme', 'data-contrast', 'style'],
        });
      }

      const pipFocusStyle = pipWin.document.createElement('style');
      pipFocusStyle.textContent =
        'button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid var(--stj-focus-ring, #38bdf8); outline-offset: 2px; }';
      pipWin.document.head.appendChild(pipFocusStyle);

      pipWin.document.title = 'BSL In-Vision Interpreter (Live)';
      pipWin.document.body.style.cssText =
        'margin:0; padding:0; width:100vw; height:100vh; display:flex; flex-direction:column; background:var(--bsl-bg, #020617); color:var(--bsl-text, #f8fafc); font-family:var(--stj-font-sans, system-ui, -apple-system, sans-serif); overflow:hidden;';

      const voiceEnabled = this.bridge.getVoiceEnabled();
      const pipHeader = pipWin.document.createElement('div');
      pipHeader.style.cssText =
        'background:var(--bsl-surface, #0f172a); padding:6px 10px; border-bottom:1px solid var(--bsl-border, #1e293b); display:flex; align-items:center; justify-content:space-between; gap:6px; user-select:none; flex-shrink:0;';
      pipHeader.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; min-width:0;">
          <button type="button" id="pip-header-title" style="background:rgba(15,23,42,0.9); border:1px solid rgba(56,189,248,0.45); border-radius:4px; padding:2px 6px; font-size:0.68rem; font-weight:800; color:var(--bsl-accent, #38bdf8); cursor:pointer; white-space:nowrap;" title="Switch BSL / Makaton">🇬🇧 BSL L6</button>
          <span id="pip-live-badge" style="font-size:0.62rem; font-weight:800; color:#4ade80; letter-spacing:0.3px; white-space:nowrap;">● LIVE</span>
        </div>
        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
          <button type="button" id="pip-btn-pov" style="background:var(--bsl-surface-2, #1e293b); border:1px solid var(--bsl-border-strong, #334155); color:#cbd5e1; border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Front / Signer POV">POV</button>
          <button type="button" id="pip-btn-voice" style="background:${voiceEnabled ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)'}; border:1px solid ${voiceEnabled ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)'}; color:var(--bsl-text, #f8fafc); border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Voice Narration">${voiceEnabled ? '🔊' : '🔇'}</button>
          <button type="button" id="pip-btn-redock" style="background:var(--stj-primary-solid, #0369a1); border:none; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:2px 8px; cursor:pointer;" title="Dock back to webpage">⚓ Dock</button>
        </div>
      `;
      pipWin.document.body.appendChild(pipHeader);

      pipHeader.querySelector('#pip-header-title')?.addEventListener('click', () => {
        this.bridge.onCyclePrimarySignMode();
      });
      pipHeader.querySelector('#pip-btn-pov')?.addEventListener('click', () => {
        this.bridge.onToggleCameraPov();
      });
      pipHeader.querySelector('#pip-btn-voice')?.addEventListener('click', () => {
        this.bridge.onToggleVoice();
      });
      pipHeader.querySelector('#pip-btn-redock')?.addEventListener('click', () => {
        this.dockBackFromPiP(true);
      });

      const deck = avatarWrapper.querySelector<HTMLElement>('#bsl-interactive-deck');
      if (deck) deck.style.display = 'flex';
      avatarWrapper.style.flex = '1';
      avatarWrapper.style.minHeight = '0';
      avatarWrapper.style.height = 'auto';
      try {
        pipWin.document.adoptNode(avatarWrapper);
      } catch (_) {}
      pipWin.document.body.appendChild(avatarWrapper);

      this.applyPipLayout();
      this.syncPipHeaderControls();
      this.startPipWatchdog();
      try {
        this.bridge.onRenderImmediateFrame();
      } catch (_) {}
      this.bridge.onStartAnimationLoop();

      const onPipClosed = () => {
        if (this.pipWindow === pipWin) {
          this.dockBackFromPiP(false);
        }
      };
      pipWin.addEventListener('pagehide', onPipClosed);
      pipWin.addEventListener('unload', onPipClosed);
    } catch (err) {
      console.warn('[BSL Interpreter] Native Document PiP unavailable, falling back to floating pop-out:', err);
      this.dockBackFromPiP(false);
      this.toggleInPageFloatingPopout();
    }
  }

  public dispose() {
    this.stopPipWatchdog();
    this.stopPipThemeSync();
    if (this.boundPointerMove) {
      window.removeEventListener('pointermove', this.boundPointerMove);
      this.boundPointerMove = undefined;
    }
    if (this.boundPointerUp) {
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointercancel', this.boundPointerUp);
      this.boundPointerUp = undefined;
    }
    if (this.boundWindowResize) {
      window.removeEventListener('resize', this.boundWindowResize);
      this.boundWindowResize = undefined;
    }
    if (this.pipWindow) {
      this.dockBackFromPiP(true);
    }
  }
}

export { BSL_FOCUS_PRESETS };
