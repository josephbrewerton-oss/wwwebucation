import { playSuccessChime, triggerHapticSuccess, isSoundEnabled, setSoundEnabled } from '../services/soundHaptics';
import {
  toggleBsl,
  setBslEnabled,
  subscribeBsl,
  getBslEnabled,
  getSignLanguage,
  setSignLanguage,
  subscribeSignLanguage,
  SignLanguageCode,
  broadcastBslSpeech,
  subscribeBslSigningState,
  getBslSigningState,
  setVoiceEnabled,
  subscribeVoice,
  setBslQuickSignWords,
} from '../surfaces/bsl/store/bslGlobalStore';
import { isDataSaverActive, setDataSaverMode, listenToDataSaverChanges } from '../services/dataSaverStore';
import { recoverFromStaleChunk } from '../registerServiceWorker';
import { navigate, normalizePath, resolveRouteSurface } from '../router';
import { getBaseUrl } from '../utils/url';
import { getLocalState, setLocalState, subscribeLocalState } from '../services/localStateStore';
import { subscribeToPlayerCalls } from '../surfaces/player/services/playerLauncher';
import { NAV_GROUPS, getDesktopMenus, type ResolvedDesktopMenu, type NavGroup } from '../data/navigationManifest';
import { getSiteConfig, subscribeSiteConfig, getActiveSiteSkin, type SiteBrandConfig } from '../services/siteConfigStore';
import { getContentPackBySkin } from '../packs/registry';

const PORTAL_LANG_KEY = 'portal_language';
const RTL_LANG_CODES = new Set(['ar', 'fa', 'ps', 'ur']);
const getSavedLangFast = (): string => getLocalState(PORTAL_LANG_KEY) || 'en';
const isRtlLangFast = (code: string): boolean => RTL_LANG_CODES.has(code);

const SAFE_COLOR_RE = /^(?:#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s/+-]+\)|var\(--[a-zA-Z0-9_-]+(?:,\s*#[0-9a-fA-F]{3,8})?\)|[a-zA-Z]{3,24})$/;

function safeInternalHref(base: string, rawPath?: string): string {
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  if (!rawPath || typeof rawPath !== 'string') return cleanBase;
  const trimmed = rawPath.trim();
  if (!trimmed) return cleanBase;
  // Block dangerous schemes and protocol-relative URLs
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) {
    return cleanBase;
  }
  return `${cleanBase}${trimmed.replace(/^\/+/, '')}`;
}

function safeExternalUrl(rawUrl: string | undefined, fallback: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {}
  return fallback;
}

function safeAssetUrl(base: string, rawSrc: string | undefined, fallbackRel: string): string {
  if (!rawSrc || typeof rawSrc !== 'string') return safeInternalHref(base, fallbackRel);
  const trimmed = rawSrc.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return safeExternalUrl(trimmed, safeInternalHref(base, fallbackRel));
  }
  return safeInternalHref(base, trimmed || fallbackRel);
}

function safeCssColor(rawColor: string | undefined, fallback: string): string {
  if (!rawColor || typeof rawColor !== 'string') return fallback;
  const trimmed = rawColor.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export class PersistentAppShellElement extends HTMLElement {
  private mobileMenuOpen = false;
  private systemMenuOpen = false;
  private openDropdown: 'learning' | 'admin' | null = null;
  private colorMode: 'light' | 'dark' = 'light';
  private dataSaver = false;
  private bsl = false;
  private signLang: SignLanguageCode = 'OFF';
  private playerIsPlaying = false;
  private sound = true;
  private isOfflineSynced = false;
  private accessBarPinned = false;
  private accessBarDrawerOpen = false;
  private unsubscribeBsl?: () => void;
  private unsubscribeBslSigning?: () => void;
  private unsubscribeSignLang?: () => void;
  private unsubscribeDataSaver?: () => void;
  private unsubscribeLang?: () => void;
  private unsubscribePlayerCalls?: () => void;
  private unsubscribeVoice?: () => void;
  private unsubscribeSiteConfig?: () => void;
  private cleanupNanoEco?: () => void;
  private cleanupWebMcp?: () => void;
  private cleanupNanoSite?: () => void;
  private stopBeacon?: () => void;
  private syncBslOverlay?: (enabled: boolean) => Promise<void>;
  private handleAppSettingChanged?: (ev: Event) => void;
  private translationApplied = false;

  private syncIframesLanguage(langCode: string) {
    const iframes = document.querySelectorAll<HTMLIFrameElement>('iframe');
    iframes.forEach((frame) => {
      if (frame.id === 'neural-worker-guest-vm') return;
      try {
        frame.contentWindow?.postMessage({ type: 'SET_LANGUAGE', lang: langCode }, '*');
      } catch {}
      if (!frame.dataset.langSyncBound) {
        frame.dataset.langSyncBound = '1';
        frame.addEventListener('load', () => {
          try {
            frame.contentWindow?.postMessage({ type: 'SET_LANGUAGE', lang: getSavedLangFast() }, '*');
          } catch {}
        });
      }
    });
  }

  private setTranslationBadge(text: string, tooltip?: string) {
    const badgeEl = this.querySelector<HTMLSpanElement>('#stj-lang-mode-badge');
    if (!badgeEl) return;
    if (!text) {
      badgeEl.style.display = 'none';
      badgeEl.textContent = '';
      badgeEl.title = '';
      return;
    }
    badgeEl.style.display = 'inline-flex';
    badgeEl.textContent = text;
    if (tooltip !== undefined) badgeEl.title = tooltip;
  }

  private prewarmBrowserTranslatorOnGesture(langCode: string) {
    if (typeof window === 'undefined' || !langCode || langCode === 'en') return;
    const win = window as any;
    const api = win.Translator || (typeof self !== 'undefined' ? (self as any).Translator : null);
    if (!api || typeof api.create !== 'function') return;
    const pairKey = `en->${langCode}`;
    if (!win.__stjPrewarmedTranslators) win.__stjPrewarmedTranslators = {};
    if (win.__stjPrewarmedTranslators[pairKey]) return;
    try {
      // Called synchronously inside the select 'change' user gesture so Chrome allows model download
      const p = Promise.resolve(
        api.create({
          sourceLanguage: 'en',
          targetLanguage: langCode,
          monitor: (m: any) => {
            m?.addEventListener?.('downloadprogress', (e: any) => {
              const pct = Math.max(0, Math.min(100, Math.round(Number(e?.loaded || 0) * 100)));
              if (getSavedLangFast() === langCode && pct < 100) {
                this.setTranslationBadge(`⬇ Model ${pct}%`, 'Downloading Chrome on-device translation pack locally...');
              }
            });
          },
        })
      ).catch(() => {
        delete win.__stjPrewarmedTranslators[pairKey];
        return null;
      });
      win.__stjPrewarmedTranslators[pairKey] = p;
    } catch {}
  }

  private async applyPageTranslation(langCode: string) {
    document.documentElement.lang = langCode;
    document.documentElement.dir = isRtlLangFast(langCode) ? 'rtl' : 'ltr';

    // Synchronize all active AST Player iframes (#stage-viewport, #ast-player-iframe, #catholic-sim-iframe, etc.)
    this.syncIframesLanguage(langCode);

    if (!langCode || langCode === 'en') {
      this.setTranslationBadge('');
      if (this.translationApplied) {
        this.translationApplied = false;
        try {
          const { restorePageDOM, enableUniversalObserver } = await import('../engine/universalDomTranslator');
          enableUniversalObserver('en');
          restorePageDOM();
        } catch (err) {
          recoverFromStaleChunk(err);
        }
      }
      return;
    }

    this.translationApplied = true;
    this.setTranslationBadge('⏳ Translating…', 'Applying offline language pack and on-device translation...');
    try {
      const { translatePageDOM, enableUniversalObserver } = await import('../engine/universalDomTranslator');
      enableUniversalObserver(langCode);
      await translatePageDOM(langCode);
    } catch (err) {
      if (recoverFromStaleChunk(err)) {
        this.setTranslationBadge('↻ Updating…', 'Refreshing to latest portal build...');
        return;
      }
      console.warn('[PersistentAppShell] Language translator load issue:', err);
      this.setTranslationBadge('⚠ Reload to translate', 'Could not load the translator module. Reload the page to refresh cached scripts.');
    }
  }

  private hasAnnouncedInitialRoute = false;

  private announceCurrentRoute = () => {
    const announcer = this.querySelector<HTMLElement>('#stj-route-announcer');
    if (!announcer) return;
    if (!this.hasAnnouncedInitialRoute) {
      this.hasAnnouncedInitialRoute = true;
      return;
    }
    requestAnimationFrame(() => {
      const outlet = this.querySelector('#page-outlet');
      const heading = outlet?.querySelector('h1, h2');
      const titleText = (heading?.textContent || document.title || 'Page loaded').replace(/\s+/g, ' ').trim();
      announcer.textContent = '';
      requestAnimationFrame(() => {
        announcer.textContent = `Navigated to ${titleText}`;
      });
    });
  };

  private isStageRoute(): boolean {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname || '';
    return /(?:^|\/)(?:media-player|player|studio)(?:\/|$)/i.test(path) || /\/c\/[a-z0-9_-]+\/?$/i.test(path);
  }

  private getActiveAccessibilityCount(): number {
    let count = 0;
    if (getSavedLangFast() !== 'en') count++;
    if (this.bsl) count++;
    if (!this.sound) count++;
    if (document.documentElement.getAttribute('data-high-contrast') === 'true') count++;
    if (document.documentElement.getAttribute('data-font-size') === 'large') count++;
    if (document.documentElement.getAttribute('data-dyslexia-reading') === 'true') count++;
    return count;
  }

  private syncSurfaceAttributes(explicitPath?: string) {
    if (typeof window === 'undefined') return;
    const path = explicitPath || normalizePath(window.location.pathname || '/');
    const skin = getActiveSiteSkin();
    const surface = resolveRouteSurface(path, skin);
    document.documentElement.setAttribute('data-skin', skin);
    document.documentElement.setAttribute('data-surface', surface);
    const shell = this.querySelector<HTMLDivElement>('#app-root-shell');
    if (shell) {
      shell.setAttribute('data-skin', skin);
      shell.setAttribute('data-surface', surface);
    }
  }

  private syncAccessBarState() {
    this.syncSurfaceAttributes();
    const shell = this.querySelector<HTMLDivElement>('#app-root-shell');
    const mode: 'pinned' | 'drawer' | 'collapsed' = this.accessBarPinned
      ? 'pinned'
      : this.accessBarDrawerOpen
        ? 'drawer'
        : 'collapsed';
    if (shell) shell.setAttribute('data-access-bar', mode);

    const activeCount = this.getActiveAccessibilityCount();
    const btnAccess = this.querySelector<HTMLButtonElement>('#nav-btn-access-bar');
    if (btnAccess) {
      const isExpanded = mode === 'drawer' || mode === 'pinned';
      btnAccess.setAttribute('aria-expanded', String(isExpanded));
      btnAccess.setAttribute('data-active-count', String(activeCount));
      const countEl = btnAccess.querySelector<HTMLSpanElement>('.nav-access-count');
      if (countEl) {
        countEl.textContent = activeCount > 0 ? `(${activeCount})` : '';
        countEl.style.display = activeCount > 0 ? 'inline' : 'none';
      } else {
        btnAccess.textContent = activeCount > 0 ? `🌐 Access (${activeCount})` : '🌐 Access';
      }
      btnAccess.title = isExpanded
        ? 'Hide Universal Access bar (Alt+A)'
        : activeCount > 0
          ? `Open Universal Access bar — ${activeCount} active setting${activeCount === 1 ? '' : 's'} (Alt+A)`
          : 'Open Universal Access bar: Language, Read Aloud, Contrast, Easy Read, Sound & Sign (Alt+A)';
    }

    const btnPin = this.querySelector<HTMLButtonElement>('#btn-access-bar-pin');
    if (btnPin) {
      btnPin.setAttribute('aria-pressed', String(this.accessBarPinned));
      btnPin.textContent = this.accessBarPinned ? '📌 Pinned' : '📌 Pin';
      btnPin.style.background = this.accessBarPinned ? '#0369a1' : '#1e293b';
      btnPin.style.borderColor = this.accessBarPinned ? '#38bdf8' : '#334155';
      btnPin.title = this.accessBarPinned
        ? 'Unpin Universal Access bar so it stays tucked inside Access'
        : 'Pin Universal Access bar permanently at the top of every page';
    }

    const btnClose = this.querySelector<HTMLButtonElement>('#btn-access-bar-close');
    if (btnClose) {
      btnClose.style.display = mode === 'drawer' ? 'inline-flex' : 'none';
    }
  }

  private closeSystemMenu() {
    if (!this.systemMenuOpen) return;
    this.systemMenuOpen = false;
    const popover = this.querySelector<HTMLDivElement>('#shell-system-popover');
    const btn = this.querySelector<HTMLButtonElement>('#nav-btn-system-menu');
    if (popover) popover.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  private syncSystemMenuSummary() {
    const btn = this.querySelector<HTMLButtonElement>('#nav-btn-system-menu');
    if (!btn) return;
    const activeFlags: string[] = [];
    if (this.isOfflineSynced) activeFlags.push('Offline Ready');
    if (this.dataSaver) activeFlags.push('Data Saver');
    btn.setAttribute('data-system-active', activeFlags.length > 0 ? 'true' : 'false');
    const labelEl = btn.querySelector<HTMLSpanElement>('.nav-system-label');
    if (labelEl) {
      labelEl.textContent = this.dataSaver ? 'Data Saver' : this.isOfflineSynced ? 'Offline' : 'System';
    }
    btn.title = activeFlags.length > 0
      ? `Offline, Data Saver, Theme & Settings (${activeFlags.join(' · ')})`
      : 'Offline Sync, Data Saver, Theme, Nano AI & Settings';
  }

  private closeMobileMenu() {
    if (!this.mobileMenuOpen) return;
    this.mobileMenuOpen = false;
    const drawerMobile = this.querySelector<HTMLDivElement>('#nav-mobile-drawer');
    const btnMobile = this.querySelector<HTMLButtonElement>('#nav-btn-mobile');
    if (drawerMobile) drawerMobile.style.display = 'none';
    if (btnMobile) {
      btnMobile.textContent = '☰';
      btnMobile.setAttribute('aria-expanded', 'false');
    }
  }

  private handleRouteRendered = (ev?: Event) => {
    const detailPath = (ev as CustomEvent<{ path?: string }> | undefined)?.detail?.path;
    this.syncSurfaceAttributes(detailPath);
    const activeLang = getSavedLangFast();
    this.syncIframesLanguage(activeLang);
    if (activeLang && activeLang !== 'en') {
      void this.applyPageTranslation(activeLang);
    }
    this.accessBarDrawerOpen = false;
    this.closeSystemMenu();
    this.closeMobileMenu();
    this.syncAccessBarState();
    this.announceCurrentRoute();
  };

  private handleTranslationStatus = (e: Event) => {
    const detail = (e as CustomEvent).detail as { badge?: string; tooltip?: string; mode?: string } | undefined;
    const badgeEl = this.querySelector<HTMLSpanElement>('#stj-lang-mode-badge');
    if (!badgeEl) return;
    if (!detail || !detail.badge || detail.mode === 'english') {
      badgeEl.style.display = 'none';
      badgeEl.textContent = '';
      return;
    }
    badgeEl.style.display = 'inline-flex';
    badgeEl.textContent = detail.badge;
    badgeEl.title = detail.tooltip || '';
  };

  // Dedicated class handlers for clean event detachment
  private handleDocumentClick = () => {
    this.querySelectorAll<HTMLDivElement>('[data-nav-dropdown-menu]').forEach((menu) => {
      menu.style.display = 'none';
    });
    this.querySelectorAll<HTMLButtonElement>('[data-nav-dropdown-btn]').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
    const nanoPopover = this.querySelector<HTMLDivElement>('#nano-eco-popover');
    if (nanoPopover) nanoPopover.style.display = 'none';
    this.querySelector('#top-bar-nano-eco-btn')?.setAttribute('aria-expanded', 'false');
    if (this.accessBarDrawerOpen) {
      this.accessBarDrawerOpen = false;
      this.syncAccessBarState();
    }
    this.closeSystemMenu();
    this.closeMobileMenu();
  };

  private updateSoundUi = (enabled: boolean) => {
    this.sound = enabled;
    const btnSound = this.querySelector<HTMLButtonElement>('#top-bar-sound-btn');
    if (btnSound) {
      btnSound.textContent = enabled ? '🔊 Sound: ON' : '🔇 Mute';
      btnSound.style.background = enabled ? '#0369a1' : '#1e293b';
      btnSound.style.borderColor = enabled ? '#38bdf8' : '#334155';
      btnSound.style.color = '#ffffff';
      btnSound.setAttribute('aria-pressed', String(enabled));
    }
    this.syncAccessBarState();
  };

  private toggleMasterSound = () => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    setVoiceEnabled(next);
    this.updateSoundUi(next);
    if (next) {
      playSuccessChime();
      try {
        const playerIframe = document.querySelector<HTMLIFrameElement>('#ast-player-iframe');
        const iframeWin = playerIframe?.contentWindow as
          | (Window & { primeMobileAudioAndTts?: () => void })
          | null
          | undefined;
        if (iframeWin && typeof iframeWin.primeMobileAudioAndTts === 'function') {
          iframeWin.primeMobileAudioAndTts();
        }
      } catch (_) {}
    }
  };

  private handleSoundUpdated = () => {
    this.updateSoundUi(isSoundEnabled());
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') {
      const openDropdownBtn = this.querySelector<HTMLButtonElement>('[data-nav-dropdown-btn][aria-expanded="true"]');
      const nanoPopover = this.querySelector<HTMLDivElement>('#nano-eco-popover');
      const nanoOpen = Boolean(nanoPopover && nanoPopover.style.display !== 'none' && nanoPopover.style.display !== '');
      const mobileDrawer = this.querySelector<HTMLDivElement>('#nav-mobile-drawer');
      const mobileOpen = this.mobileMenuOpen;
      const systemOpen = this.systemMenuOpen;

      if (openDropdownBtn || nanoOpen || mobileOpen || systemOpen || this.accessBarDrawerOpen) {
        e.preventDefault();
        const wasAccessOpen = this.accessBarDrawerOpen;
        this.handleDocumentClick();
        if (mobileOpen) {
          this.mobileMenuOpen = false;
          if (mobileDrawer) mobileDrawer.style.display = 'none';
          const btnMobile = this.querySelector<HTMLButtonElement>('#nav-btn-mobile');
          if (btnMobile) {
            btnMobile.textContent = '☰';
            btnMobile.setAttribute('aria-expanded', 'false');
            btnMobile.focus();
            return;
          }
        }
        if (systemOpen) {
          this.querySelector<HTMLButtonElement>('#nav-btn-system-menu')?.focus();
          return;
        }
        if (openDropdownBtn) {
          openDropdownBtn.focus();
          return;
        }
        if (nanoOpen) {
          this.querySelector<HTMLButtonElement>('#top-bar-nano-eco-btn')?.focus();
          return;
        }
        if (wasAccessOpen) {
          this.querySelector<HTMLButtonElement>('#nav-btn-access-bar')?.focus();
          return;
        }
      }
      return;
    }

    if (e.defaultPrevented) return;
    const activeEl = document.activeElement as HTMLElement | null;
    const active = activeEl?.tagName;
    if (active === 'INPUT' || active === 'TEXTAREA' || active === 'SELECT' || activeEl?.isContentEditable) return;

    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'a' || e.key === 'A')) {
      e.preventDefault();
      if (this.accessBarPinned) {
        this.accessBarPinned = false;
        setLocalState('stj_access_bar_pinned', 'false');
        this.accessBarDrawerOpen = false;
      } else {
        this.accessBarDrawerOpen = !this.accessBarDrawerOpen;
      }
      this.syncAccessBarState();
      return;
    }

    if ((e.key === 'M' || e.key === 'm') && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      this.toggleMasterSound();
    }

    if (e.shiftKey && (e.key === 'B' || e.key === 'b')) {
      e.preventDefault();
      toggleBsl();
    }
  };

  private handleWindowMessage = (e: MessageEvent) => {
    if (!e.data || typeof e.data !== 'object') return;

    if (e.data.type === 'PLAYER_READY' || e.data.type === 'AST_READY' || e.data.type === 'SCENE_LOADED') {
      const activeLang = getSavedLangFast();
      if (e.source && typeof (e.source as Window).postMessage === 'function') {
        if (activeLang && activeLang !== 'en') {
          try {
            (e.source as Window).postMessage({ type: 'SET_LANGUAGE', lang: activeLang }, '*');
          } catch {}
        }
        try {
          (e.source as Window).postMessage(
            { type: 'BSL_SIGNING_STATE', active: getBslEnabled(), signing: getBslSigningState() },
            '*'
          );
        } catch {}
      }
    }

    if (e.data.type === 'TOGGLE_BSL' || e.data.type === 'BSL_STATE_CHANGED') {
      const rawEnabled = typeof e.data.enabled === 'boolean' ? e.data.enabled : e.data.active;
      const nextEnabled = typeof rawEnabled === 'boolean' ? rawEnabled : !this.bsl;
      if (nextEnabled !== this.bsl) {
        setBslEnabled(nextEnabled);
      }
      void this.syncBslOverlay?.(nextEnabled);
    } else if (e.data.type === 'VOICE_TOGGLE' || e.data.type === 'SET_VOICE') {
      if (typeof e.data.enabled === 'boolean') {
        this.updateSoundUi(e.data.enabled);
      }
    } else if (e.data.type === 'SUBTITLE_UPDATE' || e.data.type === 'SPEECH_START') {
      const rawText = e.data.text || e.data.subtitle;
      const text = typeof rawText === 'string'
        ? rawText
        : (rawText && typeof rawText === 'object' ? (rawText.en || rawText.localized || '') : '');
      if (text && typeof text === 'string') {
        broadcastBslSpeech({ subtitle: text, isSpeaking: true });
      }
    } else if (e.data.type === 'SPEECH_BOUNDARY' && e.data.word) {
      broadcastBslSpeech({ word: e.data.word, isSpeaking: true });
    } else if (e.data && e.data.type === 'SUBTITLE_CLEAR') {
      broadcastBslSpeech({ isSpeaking: false, stopSigning: true });
    } else if (e.data && e.data.type === 'SPEECH_END') {
      broadcastBslSpeech({ isSpeaking: false });
    } else if (e.data && (e.data.type === 'PLAY_STATE_CHANGED' || e.data.type === 'STATE_CHANGED')) {
      const rawPlaying = typeof e.data.isPlaying === 'boolean' ? e.data.isPlaying : e.data.playing;
      if (typeof rawPlaying === 'boolean') {
        const wasPlaying = this.playerIsPlaying;
        this.playerIsPlaying = rawPlaying;
        if (wasPlaying && !rawPlaying) {
          broadcastBslSpeech({ isSpeaking: false, stopSigning: true });
        }
      }
    } else if (e.data.type === 'CHECKPOINT_ANSWERED') {
      const urlPreset = new URLSearchParams(window.location.search).get('preset') || '';
      const rawSceneId = typeof e.data.sceneId === 'string' && e.data.sceneId.trim() ? e.data.sceneId.trim() : urlPreset || 'simulation_lab';
      const cpIdx = typeof e.data.index === 'number' ? e.data.index : 0;
      const isCorrect = Boolean(e.data.isCorrect);
      const userAnswer = typeof e.data.selectedText === 'string' && e.data.selectedText
        ? e.data.selectedText
        : String(e.data.chosenIdx ?? '');
      void import('../services/studentProfileStore').then(({ recordAssessmentAttempt }) =>
        recordAssessmentAttempt({
          challengeId: `sim_${rawSceneId}_cp_${cpIdx}`,
          topicId: rawSceneId,
          isCorrect,
          userAnswer,
        })
      );
    }
  };

  connectedCallback() {
    this.colorMode = (getLocalState('theme') as 'light' | 'dark') || 'light';
    this.dataSaver = isDataSaverActive();
    this.bsl = getBslEnabled();
    this.signLang = getSignLanguage();
    this.sound = isSoundEnabled();
    this.isOfflineSynced = getLocalState('stj_offline_sync_complete') === 'true';
    this.accessBarPinned = getLocalState('stj_access_bar_pinned') === 'true';
    document.documentElement.setAttribute('data-theme', this.colorMode);
    const savedFontSize = getLocalState('app_font_size');
    if (savedFontSize) document.documentElement.setAttribute('data-font-size', savedFontSize);
    const savedHighContrast = getLocalState('app_high_contrast');
    if (savedHighContrast) document.documentElement.setAttribute('data-high-contrast', savedHighContrast);
    const savedDyslexia = getLocalState('app_dyslexia_reading');
    if (savedDyslexia === 'true') document.documentElement.setAttribute('data-dyslexia-reading', 'true');
    const savedReadingTint = getLocalState('app_reading_tint');
    if (savedReadingTint && savedReadingTint !== 'none') {
      document.documentElement.setAttribute('data-reading-tint', savedReadingTint);
    }

    this.render();
    this.bindEvents();
    this.bindBeacon();

    const initialLang = getSavedLangFast();
    if (initialLang && initialLang !== 'en') {
      void this.applyPageTranslation(initialLang);
    }

    this.unsubscribePlayerCalls = subscribeToPlayerCalls((options) => {
      if (options && options.preset) {
        navigate(`/media-player?preset=${encodeURIComponent(options.preset)}`);
      }
    });
  }

  private buildDropdownItemLink(
    base: string,
    item: { path: string; icon: string; label: string; description?: string },
    showDescriptions: boolean
  ): HTMLAnchorElement {
    const a = document.createElement('a');
    a.href = safeInternalHref(base, item.path);
    a.className = 'shell-dropdown-item';

    const iconSpan = document.createElement('span');
    iconSpan.style.width = '18px';
    iconSpan.style.textAlign = 'center';
    iconSpan.style.flexShrink = '0';
    iconSpan.textContent = item.icon || '';
    a.appendChild(iconSpan);

    if (showDescriptions && item.description) {
      const wrap = document.createElement('span');
      const strong = document.createElement('strong');
      strong.style.display = 'block';
      strong.textContent = item.label || '';
      const desc = document.createElement('span');
      desc.style.display = 'block';
      desc.style.fontSize = '0.74rem';
      desc.style.color = 'var(--stj-text-muted, #475569)';
      desc.textContent = item.description;
      wrap.append(strong, desc);
      a.appendChild(wrap);
    } else {
      const strong = document.createElement('strong');
      strong.textContent = item.label || '';
      a.appendChild(strong);
    }

    return a;
  }

  private renderDesktopMenus(slot: HTMLElement, base: string, menus: ResolvedDesktopMenu[]): void {
    const frag = document.createDocumentFragment();
    for (const menu of menus) {
      if (menu.path && menu.columns.length === 0) {
        const a = document.createElement('a');
        a.href = safeInternalHref(base, menu.path);
        a.className = 'shell-nav-link';
        a.style.whiteSpace = 'nowrap';
        a.title = menu.title || menu.label || '';
        a.textContent = menu.label || '';
        frag.appendChild(a);
        continue;
      }

      const safeId = String(menu.id || 'menu').replace(/[^a-zA-Z0-9_-]/g, '');
      const menuElId = `nav-dropdown-${safeId}-menu`;
      const btnElId = `nav-dropdown-${safeId}-btn`;
      const isMultiCol = menu.columns.length > 1;
      const rawMenuWidth = typeof menu.width === 'number' ? menu.width : Number.NaN;
      const safeMenuWidth = Number.isFinite(rawMenuWidth) && rawMenuWidth > 0
        ? Math.min(rawMenuWidth, 1200)
        : null;
      const computedWidth = safeMenuWidth !== null
        ? `${isMultiCol ? safeMenuWidth : Math.min(safeMenuWidth, 320)}px`
        : (isMultiCol ? `${Math.min(menu.columns.length * 270, 760)}px` : (menu.showDescriptions ? '310px' : '270px'));

      const wrapper = document.createElement('div');
      wrapper.className = 'nav-dropdown-wrapper';
      wrapper.style.position = 'relative';
      wrapper.style.display = 'inline-block';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = btnElId;
      btn.dataset.navDropdownBtn = menuElId;
      btn.setAttribute('aria-haspopup', 'true');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', menuElId);
      btn.setAttribute('aria-label', `${menu.label || ''} Menu`);
      btn.className = 'shell-nav-link';
      btn.style.background = 'transparent';
      btn.style.border = 'none';
      btn.style.cursor = 'pointer';
      btn.style.whiteSpace = 'nowrap';

      const labelSpan = document.createElement('span');
      labelSpan.textContent = menu.label || '';
      const caretSpan = document.createElement('span');
      caretSpan.style.fontSize = '0.6rem';
      caretSpan.style.opacity = '0.7';
      caretSpan.textContent = '▾';
      btn.append(labelSpan, caretSpan);

      const panel = document.createElement('div');
      panel.id = menuElId;
      panel.dataset.navDropdownMenu = '1';
      panel.className = 'shell-dropdown-menu';
      panel.style.width = computedWidth;
      panel.style.maxWidth = '92vw';
      if (menu.align === 'right') {
        panel.style.right = '0';
        panel.style.left = 'auto';
      } else if (menu.align === 'center') {
        panel.style.left = '50%';
        panel.style.transform = 'translateX(-50%)';
      }
      if (isMultiCol) {
        panel.style.padding = '0.75rem';
        const grid = document.createElement('div');
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))';
        grid.style.gap = '0.75rem';
        menu.columns.forEach((col, colIdx) => {
          const colDiv = document.createElement('div');
          if (col.heading) {
            const headingEl = document.createElement('div');
            headingEl.style.fontSize = '0.72rem';
            headingEl.style.fontWeight = '700';
            headingEl.style.color = colIdx > 0
              ? safeCssColor(col.color, 'var(--stj-text-muted, #475569)')
              : 'var(--stj-text-muted, #475569)';
            headingEl.style.padding = '4px 10px 6px';
            headingEl.style.borderBottom = '1px solid var(--stj-border, #e2e8f0)';
            headingEl.style.marginBottom = '4px';
            headingEl.textContent = col.heading;
            colDiv.appendChild(headingEl);
          }
          for (const item of col.items) {
            colDiv.appendChild(this.buildDropdownItemLink(base, item, menu.showDescriptions));
          }
          grid.appendChild(colDiv);
        });
        panel.appendChild(grid);
      } else {
        for (const item of menu.columns[0]?.items || []) {
          panel.appendChild(this.buildDropdownItemLink(base, item, menu.showDescriptions));
        }
      }

      wrapper.append(btn, panel);
      frag.appendChild(wrapper);
    }
    slot.replaceChildren(frag);
  }

  private renderMobileDrawerLinks(slot: HTMLElement, base: string, groups: NavGroup[]): void {
    const frag = document.createDocumentFragment();
    const homeLink = document.createElement('a');
    homeLink.href = safeInternalHref(base);
    homeLink.className = 'mobile-nav-link';
    homeLink.style.padding = '8px';
    homeLink.style.borderRadius = '6px';
    homeLink.style.textDecoration = 'none';
    homeLink.style.color = 'inherit';
    homeLink.style.fontWeight = '700';
    homeLink.textContent = '🏠 Home';
    frag.appendChild(homeLink);

    for (const group of groups) {
      const groupHeading = document.createElement('div');
      groupHeading.style.fontSize = '0.72rem';
      groupHeading.style.fontWeight = '800';
      groupHeading.style.color = safeCssColor(group.color, '#ca8a04');
      groupHeading.style.textTransform = 'uppercase';
      groupHeading.style.letterSpacing = '0.05em';
      groupHeading.style.padding = '8px 8px 2px';
      groupHeading.textContent = `${group.icon || ''} ${group.label || ''}`.trim();
      frag.appendChild(groupHeading);

      for (const item of group.items) {
        const a = document.createElement('a');
        a.href = safeInternalHref(base, item.path);
        a.className = 'mobile-nav-link';
        a.style.padding = '6px 8px 6px 14px';
        a.style.borderRadius = '6px';
        a.style.textDecoration = 'none';
        a.style.color = 'inherit';
        a.style.fontSize = '0.84rem';
        a.textContent = `${item.icon || ''} ${item.label || ''}`.trim();
        frag.appendChild(a);
      }
    }
    slot.replaceChildren(frag);
  }

  private renderFooterContent(
    footerGrid: HTMLElement,
    footerLegal: HTMLElement,
    base: string,
    brand: SiteBrandConfig,
    groups: NavGroup[]
  ): void {
    const logoUrl = safeAssetUrl(base, brand.logoSrc, 'img/logo.svg');
    const logoFallbackUrl = safeAssetUrl(base, brand.logoFallbackSrc, 'img/favicon-32x32.png');

    const gridFrag = document.createDocumentFragment();
    const brandCol = document.createElement('div');

    const brandTitleRow = document.createElement('div');
    brandTitleRow.style.display = 'flex';
    brandTitleRow.style.alignItems = 'center';
    brandTitleRow.style.gap = '8px';
    brandTitleRow.style.marginBottom = '12px';

    const footerImg = document.createElement('img');
    footerImg.src = logoUrl;
    footerImg.alt = brand.logoAlt || 'Portal Logo';
    footerImg.width = 24;
    footerImg.height = 24;
    footerImg.style.width = '24px';
    footerImg.style.height = '24px';
    footerImg.addEventListener('error', () => {
      if (footerImg.src !== logoFallbackUrl) footerImg.src = logoFallbackUrl;
    }, { once: true });

    const brandStrong = document.createElement('strong');
    brandStrong.style.color = '#f8fafc';
    brandStrong.style.fontSize = '1.05rem';
    brandStrong.textContent = brand.fullName || '';
    brandTitleRow.append(footerImg, brandStrong);

    const descP = document.createElement('p');
    descP.style.color = '#cbd5e1';
    descP.style.fontSize = '0.84rem';
    descP.style.lineHeight = '1.6';
    descP.style.margin = '0 0 12px 0';
    descP.textContent = brand.footerDescription || '';

    const badgesRow = document.createElement('div');
    badgesRow.style.display = 'flex';
    badgesRow.style.gap = '8px';
    badgesRow.style.flexWrap = 'wrap';
    badgesRow.style.fontSize = '0.78rem';
    badgesRow.style.color = '#7dd3fc';
    (brand.footerBadges || []).forEach((badge, idx) => {
      if (idx > 0) badgesRow.appendChild(document.createTextNode(' · '));
      const span = document.createElement('span');
      span.textContent = badge;
      badgesRow.appendChild(span);
    });

    brandCol.append(brandTitleRow, descP, badgesRow);
    gridFrag.appendChild(brandCol);

    for (const group of groups) {
      const col = document.createElement('div');
      col.className = 'shell-footer-col';

      const colHeading = document.createElement('strong');
      colHeading.style.display = 'block';
      colHeading.style.color = '#f8fafc';
      colHeading.style.marginBottom = '12px';
      colHeading.style.fontSize = '0.92rem';
      colHeading.textContent = `${group.icon || ''} ${group.label || ''}`.trim();

      const linksCol = document.createElement('div');
      linksCol.style.display = 'flex';
      linksCol.style.flexDirection = 'column';
      linksCol.style.gap = '6px';
      linksCol.style.fontSize = '0.84rem';

      for (const item of group.items) {
        const a = document.createElement('a');
        a.href = safeInternalHref(base, item.path);
        a.style.display = 'inline-flex';
        a.style.alignItems = 'center';
        a.style.minHeight = '34px';
        a.style.padding = '4px 0';
        a.style.gap = '8px';
        const iconSpan = document.createElement('span');
        iconSpan.textContent = item.icon || '';
        a.append(iconSpan, document.createTextNode(` ${item.label || ''}`));
        linksCol.appendChild(a);
      }

      col.append(colHeading, linksCol);
      gridFrag.appendChild(col);
    }
    footerGrid.replaceChildren(gridFrag);

    const makeFooterLink = (href: string, text: string, external = false, bold = false, downloadName?: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.style.color = '#7dd3fc';
      a.style.textDecoration = 'underline';
      a.style.textUnderlineOffset = '2px';
      if (bold) a.style.fontWeight = '600';
      if (external) {
        a.target = '_blank';
        a.rel = 'noreferrer';
      }
      if (downloadName) a.setAttribute('download', downloadName);
      a.textContent = text;
      return a;
    };

    const legalFrag = document.createDocumentFragment();
    legalFrag.append(
      document.createTextNode(`${brand.legalName || ''} • Curriculum content licensed under `),
      makeFooterLink(
        safeExternalUrl(brand.licenseUrl, 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'),
        brand.licenseLabel || 'OGL v3.0',
        true
      ),
      document.createTextNode('. Open-source learning platform ('),
      makeFooterLink(
        safeExternalUrl(brand.repoUrl, 'https://github.com/josephbrewerton-oss/wwwebucation'),
        brand.repoLabel || 'AGPLv3 Source',
        true
      ),
      document.createTextNode(') • '),
      makeFooterLink(
        safeInternalHref(base, `media-player?preset=${encodeURIComponent(brand.architecturePreset || 'lumina-architecture')}`),
        'Technical Architecture (.ast)',
        false,
        true
      ),
      document.createTextNode(' ('),
      makeFooterLink(
        safeInternalHref(base, brand.architectureFile || 'docs/lumina-architecture.ast'),
        'Download',
        false,
        false,
        'lumina-architecture.ast'
      ),
      document.createTextNode(`). ${brand.footerTagline || ''}`)
    );
    footerLegal.replaceChildren(legalFrag);
  }

  private bindDesktopDropdowns() {
    this.querySelectorAll<HTMLButtonElement>('[data-nav-dropdown-btn]').forEach((btn) => {
      const menuId = btn.dataset.navDropdownBtn;
      const getMenu = () => (menuId ? this.querySelector<HTMLDivElement>(`#${menuId}`) : null);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const menu = getMenu();
        const willOpen = menu?.style.display !== 'flex';
        this.handleDocumentClick();
        if (menu && willOpen) {
          menu.style.display = 'flex';
          btn.setAttribute('aria-expanded', 'true');
        }
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'DPadDown' || e.key === 'DPadUp') {
          e.preventDefault();
          const menu = getMenu();
          if (!menu) return;
          if (menu.style.display !== 'flex') {
            this.handleDocumentClick();
            menu.style.display = 'flex';
            btn.setAttribute('aria-expanded', 'true');
          }
          const items = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a.shell-dropdown-item'));
          if (items.length > 0) {
            (e.key === 'ArrowUp' || e.key === 'DPadUp' ? items[items.length - 1] : items[0]).focus();
          }
        }
      });

      const menuEl = getMenu();
      menuEl?.addEventListener('keydown', (e) => {
        const items = Array.from(menuEl.querySelectorAll<HTMLAnchorElement>('a.shell-dropdown-item'));
        if (items.length === 0) return;
        const idx = items.indexOf(document.activeElement as HTMLAnchorElement);
        if (e.key === 'ArrowDown' || e.key === 'DPadDown') {
          e.preventDefault();
          items[(idx + 1 + items.length) % items.length].focus();
        } else if (e.key === 'ArrowUp' || e.key === 'DPadUp') {
          e.preventDefault();
          items[(idx - 1 + items.length) % items.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          items[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          items[items.length - 1].focus();
        }
      });
    });
  }

  private render() {
    const base = getBaseUrl();
    const currentLang = getSavedLangFast();
    const cfg = getSiteConfig();
    const brand = cfg.brand;
    const desktopMenus = getDesktopMenus();
    const visibleGroups = NAV_GROUPS.filter((g) => g.items && g.items.length > 0);
    const logoUrl = safeAssetUrl(base, brand.logoSrc, 'img/logo.svg');
    const logoFallbackUrl = safeAssetUrl(base, brand.logoFallbackSrc, 'img/favicon-32x32.png');

    // Static structural shell template — zero dynamic config/URL string interpolation into innerHTML
    this.innerHTML = `
      <div id="app-root-shell" style="display:flex; flex-direction:column; min-height:100vh; width:100%;">
        <a href="#ast-persistent-viewport" id="skip-to-main-link" class="skip-to-content">Skip to main content</a>
        <div id="stj-route-announcer" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
        <div id="stj-reading-tint-overlay" aria-hidden="true"></div>
        <div id="broadcast-banner" role="alert" style="display:none; padding:10px 16px; background:#0369a1; color:#fff; font-weight:700; font-size:0.9rem; align-items:center; justify-content:center; gap:8px;"></div>
        
        <!-- Universal Translator & Sensory Bar (Fixed 48px strip; scrolls away naturally on browse pages, collapses on stage views, opens on demand via Access button) -->
        <div id="stj-universal-translator-bar" role="region" aria-label="Universal Access Controls">
          <div id="stj-universal-bar-track" class="stj-access-bar-track">
            <div class="stj-access-lang-group" style="display:flex; align-items:center; gap:8px; flex-wrap:nowrap; flex-shrink:0;">
              <span class="stj-access-brand-label" style="display:inline-flex; align-items:center; gap:4px; color:#38bdf8; font-weight:700; white-space:nowrap;">
                <span>🌐</span> <span id="shell-access-bar-label"></span>
              </span>
              <span class="stj-access-divider" aria-hidden="true" style="color:#94a3b8;">|</span>
              <div class="notranslate stj-access-lang-controls" translate="no" style="display:inline-flex; align-items:center; gap:5px; flex-shrink:0;">
                <label for="stj-lang-select" style="color:#cbd5e1; font-size:0.72rem; white-space:nowrap;">Language:</label>
                <select id="stj-lang-select" aria-label="Select Portal Language" style="background:#1e293b; color:#f8fafc; border:1px solid #334155; border-radius:4px; font-size:0.72rem; padding:2px 6px; width:138px; max-width:160px; cursor:pointer;"></select>
                <button type="button" id="stj-lang-speak-btn" title="Read Page Aloud in Selected Language" aria-label="Read Page Aloud in Selected Language" style="background:#1e293b; color:#38bdf8; border:1px solid #334155; border-radius:4px; font-size:0.72rem; padding:2px 8px; cursor:pointer; font-weight:700;">
                  🗣️
                </button>
                <span id="stj-lang-mode-badge" style="display:none; align-items:center; background:#1e293b; color:#a7f3d0; border:1px solid #10b981; border-radius:4px; font-size:0.68rem; font-weight:700; padding:1px 6px; white-space:nowrap;"></span>
              </div>
            </div>

            <div class="stj-access-tools-group" style="display:flex; align-items:center; gap:6px; flex-wrap:nowrap; flex-shrink:0;">
              <!-- Font Size Controls -->
              <div style="display:inline-flex; align-items:center; gap:2px; background:#1e293b; border-radius:6px; padding:2px; border:1px solid #334155; flex-shrink:0;">
                <button type="button" id="btn-font-normal" style="background:transparent; border:none; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer; padding:2px 6px; display:inline-flex; align-items:center; justify-content:center; border-radius:4px;" title="Standard Font" aria-label="Standard Font Size">A</button>
                <button type="button" id="btn-font-large" style="background:transparent; border:none; color:#ffffff; font-size:0.88rem; font-weight:800; cursor:pointer; padding:2px 6px; display:inline-flex; align-items:center; justify-content:center; border-radius:4px;" title="Large Font" aria-label="Large Font Size">A+</button>
              </div>

              <!-- High Contrast Toggle -->
              <button type="button" id="btn-contrast-toggle" aria-pressed="false" style="background:#1e293b; border:1px solid #334155; color:#ffffff; border-radius:6px; font-size:0.74rem; padding:4px 9px; cursor:pointer; display:inline-flex; align-items:center; font-weight:700;" title="Toggle High Contrast" aria-label="Toggle High Contrast Mode">
                🌓 Contrast
              </button>

              <!-- Dyslexia-Friendly Reading Spacing Toggle -->
              <button type="button" id="btn-dyslexia-toggle" aria-pressed="false" style="background:#1e293b; border:1px solid #334155; color:#ffffff; border-radius:6px; font-size:0.74rem; padding:4px 9px; cursor:pointer; display:inline-flex; align-items:center; font-weight:700;" title="Toggle Dyslexia-Friendly Spacing &amp; Readability" aria-label="Toggle Dyslexia-Friendly Reading Mode">
                📖 Easy Read
              </button>

              <!-- Master Audio / Sound Mute Toggle -->
              <button type="button" id="top-bar-sound-btn" aria-pressed="true" style="background:#0369a1; border:1px solid #38bdf8; color:#ffffff; border-radius:6px; font-size:0.74rem; padding:4px 9px; font-weight:800; cursor:pointer; min-width:84px; text-align:center; display:inline-flex; align-items:center; justify-content:center;" title="Toggle Classroom Sound Effects and Narration (M)" aria-label="Toggle Sound Effects and Narration Audio"></button>

              <!-- BSL / Makaton / ASL Quick Toggle & Mode Switcher -->
              <div style="display:inline-flex; align-items:center; gap:4px; flex-shrink:0;">
                <button type="button" id="top-bar-bsl-btn" aria-pressed="false" style="background:#1e293b; border:1px solid #334155; color:#ffffff; border-radius:6px; font-size:0.74rem; padding:4px 9px; font-weight:800; cursor:pointer; min-width:84px; text-align:center; display:inline-flex; align-items:center; justify-content:center;" title="Toggle In-Vision Sign Interpreter (Shift+B)" aria-label="Toggle In-Vision Sign Interpreter"></button>
                <button type="button" id="top-bar-sign-mode-btn" style="display:none; align-items:center; justify-content:center; background:#1e293b; border:1px solid #38bdf8; color:#38bdf8; border-radius:6px; font-size:0.7rem; padding:4px 8px; font-weight:800; cursor:pointer;" title="Cycle between BSL, Makaton, and ASL" aria-label="Cycle between BSL, Makaton, and ASL"></button>
              </div>

              <!-- Eco Mode & On-Device Gemini Nano Hardware Detector -->
              <button type="button" id="top-bar-nano-eco-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="nano-eco-popover" style="background:#1e293b; border:1px solid #34d399; color:#ffffff; border-radius:6px; font-size:0.73rem; padding:4px 9px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:4px; white-space:nowrap;" title="Eco Mode &amp; On-Device Gemini Nano Status" aria-label="Eco Mode and On-Device Gemini Nano Status">
                🌱 Nano AI: Eco
              </button>

              <!-- Pin / Close Controls -->
              <button type="button" id="btn-access-bar-pin" aria-pressed="false" style="background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:6px; font-size:0.72rem; padding:4px 8px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; white-space:nowrap;" title="Keep Universal Access bar pinned at the top of every page" aria-label="Pin Universal Access bar">
                📌 Pin
              </button>
              <button type="button" id="btn-access-bar-close" style="display:none; background:#1e293b; border:1px solid #475569; color:#f8fafc; border-radius:6px; font-size:0.74rem; padding:4px 9px; font-weight:800; cursor:pointer; align-items:center; justify-content:center;" title="Close Universal Access bar (Esc)" aria-label="Close Universal Access bar">
                ✕
              </button>
            </div>
          </div>
        </div>
        <div id="nano-eco-popover" role="dialog" aria-label="On-Device AI and Eco Mode Controls" style="display:none; position:fixed; top:60px; right:12px; width:320px; max-width:92vw; background:#0f172a; color:#f8fafc; border:1px solid #38bdf8; border-radius:10px; padding:12px 14px; box-shadow:0 12px 28px rgba(0,0,0,0.5); z-index:1005; flex-direction:column; gap:10px;">
        </div>

        <header id="persistent-header-group">
          <!-- Main Navigation Bar (53px inner + 1px border = 54px exact match with .critical-nav) -->
          <nav id="persistent-site-navbar" role="navigation" aria-label="Main Navigation" style="background:var(--stj-canvas, #ffffff); border-bottom:1px solid var(--stj-border, #e2e8f0); width:100%;">
            <div class="shell-nav-inner" style="max-width:1360px; margin:0 auto; padding:0 1rem; height:53px; min-height:53px; max-height:53px; box-sizing:border-box; display:flex; align-items:center; justify-content:space-between; gap:0.75rem;">
              
              <!-- Brand -->
              <div class="shell-brand-wrap" style="display:flex; align-items:center; gap:0.75rem; min-width:0; flex:0 1 auto; overflow:hidden;">
                <a id="shell-brand-link" href="./" style="display:flex; align-items:center; gap:0.55rem; text-decoration:none; color:inherit; white-space:nowrap; min-width:0; max-width:100%;">
                  <img id="shell-brand-logo" alt="Portal Logo" width="28" height="28" style="width:28px; height:28px; display:block; flex-shrink:0;" />
                  <span style="display:flex; flex-direction:column; line-height:1.12; min-width:0; overflow:hidden;">
                    <span id="shell-brand-name" style="font-weight:800; font-size:0.98rem; letter-spacing:-0.015em; color:var(--stj-text, #0f172a); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
                    <span id="shell-brand-powered-by"></span>
                  </span>
                </a>
              </div>

              <!-- Desktop Navigation Links (100% Manifest-Driven from site-config.ast / .json) -->
              <div id="desktop-nav-items" class="desktop-nav-items" style="display:flex; align-items:center; gap:0.35rem; flex:0 0 auto;"></div>

              <!-- Right Actions (Consolidated: Quick Sign, Universal Access drawer, System popover, Mobile menu) -->
              <div class="shell-nav-right" style="display:flex; align-items:center; gap:0.45rem; flex-shrink:0;">
                <button type="button" id="nav-btn-sign-quick" class="shell-nav-action-btn shell-sign-quick-btn" aria-pressed="false" title="Toggle Lumina Sign interpreter (Shift+B)" aria-label="Toggle Lumina Sign Interpreter">
                  <span aria-hidden="true">🖐️</span>
                  <span class="nav-sign-label">Sign</span>
                </button>

                <button type="button" id="nav-btn-access-bar" aria-expanded="false" aria-controls="stj-universal-translator-bar" data-active-count="0" title="Open Universal Access bar: Language, Read Aloud, Contrast, Easy Read, Sound &amp; Sign (Alt+A)" aria-label="Toggle Universal Access Bar">
                  <span aria-hidden="true">🌐</span>
                  <span class="nav-access-label">Access</span>
                  <span class="nav-access-count" style="display:none;"></span>
                </button>

                <div class="shell-system-menu-wrap" style="position:relative; display:inline-flex; align-items:center;">
                  <button type="button" id="nav-btn-system-menu" class="shell-nav-action-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="shell-system-popover" data-system-active="false" title="Offline Sync, Data Saver, Theme, Nano AI &amp; Settings" aria-label="Open Offline and System Controls">
                    <span aria-hidden="true">⚙️</span>
                    <span class="nav-system-label">System</span>
                    <span aria-hidden="true" style="font-size:0.62rem; opacity:0.75;">▾</span>
                  </button>

                  <div id="shell-system-popover" class="shell-system-popover" role="menu" aria-label="Offline and System Controls" hidden>
                    <div class="shell-system-section-title">Offline &amp; Bandwidth</div>
                    <button type="button" id="nav-btn-offline-sync" role="menuitem" aria-pressed="false" class="shell-system-item" title="Sync Curriculum for 100% Zero-Data Offline Operation" aria-label="Sync Curriculum for Zero Data Offline Operation"></button>
                    <button type="button" id="nav-btn-data-saver" role="menuitem" aria-pressed="false" class="shell-system-item" title="Low Bandwidth Data Saver" aria-label="Toggle Low Bandwidth Data Saver Mode"></button>

                    <div class="shell-system-divider" aria-hidden="true"></div>
                    <div class="shell-system-section-title">Display &amp; AI</div>
                    <button type="button" id="nav-btn-theme" role="menuitem" class="shell-system-item" title="Toggle Dark/Light Mode" aria-label="Toggle Dark or Light Mode"></button>
                    <button type="button" id="nav-btn-nano-quick" role="menuitem" class="shell-system-item" title="Open On-Device Gemini Nano &amp; Eco Mode Controls" aria-label="On-Device AI and Eco Mode Controls">🌱 On-Device AI &amp; Eco Mode</button>

                    <div class="shell-system-divider" aria-hidden="true"></div>
                    <a href="./settings" id="nav-btn-settings" role="menuitem" class="shell-system-item shell-system-link" title="Accessibility &amp; System Settings" aria-label="Accessibility and System Settings">
                      <span>⚙️ All Settings &amp; Profiles</span>
                      <span aria-hidden="true" style="opacity:0.6;">→</span>
                    </a>
                  </div>
                </div>

                <button type="button" id="nav-btn-mobile" class="mobile-menu-button" aria-expanded="false" aria-controls="nav-mobile-drawer" style="background:transparent; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer; padding:0.35rem 0.55rem; min-height:32px; min-width:34px; line-height:1; font-size:1rem; flex-shrink:0; box-sizing:border-box;" aria-label="Toggle Navigation Menu">
                  ☰
                </button>
              </div>
            </div>

            <!-- Mobile Drawer -->
            <div id="nav-mobile-drawer" class="shell-mobile-drawer">
              <div style="font-weight:700; font-size:0.8rem; color:var(--stj-text-muted, #475569); text-transform:uppercase;">Navigation Menu</div>
              <button type="button" id="mobile-btn-offline-sync" style="padding:10px 12px; border-radius:8px; font-weight:700; font-size:0.85rem; cursor:pointer; text-align:left; min-height:44px;"></button>
              <div id="mobile-drawer-links-slot" style="display:flex; flex-direction:column;"></div>
            </div>
          </nav>
        </header>

        <!-- Main Page Outlet -->
        <main id="ast-persistent-viewport" tabindex="-1" class="ast-viewport-stage" style="flex:1 0 auto; display:flex; flex-direction:column; width:100%;">
          <div id="page-outlet"></div>
        </main>

        <!-- Persistent Footer -->
        <footer id="persistent-footer" class="shell-footer">
          <div id="shell-footer-grid" class="shell-footer-grid"></div>
          <div id="shell-footer-legal" style="max-width:1200px; margin:0 auto; padding-top:1.5rem; border-top:1px solid #1e293b; text-align:center; font-size:0.8rem; color:#cbd5e1;"></div>
        </footer>

        <div id="bsl-overlay-slot" style="position:fixed; bottom:0; right:0; pointer-events:none; z-index:9995;"></div>
        <div id="modal-slot"></div>
      </div>
    `;

    // Hydrate all dynamic config/state slots strictly via safe DOM APIs (zero innerHTML taint)
    const accessLabelEl = this.querySelector<HTMLElement>('#shell-access-bar-label');
    if (accessLabelEl) accessLabelEl.textContent = brand.accessBarLabel || 'Universal Access';

    const langSelectEl = this.querySelector<HTMLSelectElement>('#stj-lang-select');
    if (langSelectEl) {
      const optEn = document.createElement('option');
      optEn.value = 'en';
      optEn.textContent = '🇬🇧 English';
      optEn.selected = currentLang === 'en';
      langSelectEl.replaceChildren(optEn);
      if (currentLang && currentLang !== 'en') {
        const optCur = document.createElement('option');
        optCur.value = currentLang;
        optCur.textContent = currentLang.toUpperCase();
        optCur.selected = true;
        langSelectEl.appendChild(optCur);
      }
    }

    this.updateSoundUi(this.sound);

    const btnBsl = this.querySelector<HTMLButtonElement>('#top-bar-bsl-btn');
    if (btnBsl) {
      const isMakaton = this.signLang === 'MAKATON';
      const isAsl = this.signLang === 'ASL';
      btnBsl.textContent = this.bsl
        ? (isMakaton ? '🤝 Makaton: ON' : isAsl ? '🇺🇸 ASL: ON' : '🖐️ BSL: ON')
        : '🖐️ BSL: OFF';
      btnBsl.style.background = this.bsl ? (isMakaton ? '#047857' : isAsl ? '#4f46e5' : '#0369a1') : '#1e293b';
      btnBsl.style.borderColor = this.bsl ? (isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8') : '#334155';
      btnBsl.setAttribute('aria-pressed', String(this.bsl));
    }

    const btnSignMode = this.querySelector<HTMLButtonElement>('#top-bar-sign-mode-btn');
    if (btnSignMode) {
      const isMakaton = this.signLang === 'MAKATON';
      const isAsl = this.signLang === 'ASL';
      btnSignMode.style.display = this.bsl ? 'inline-flex' : 'none';
      btnSignMode.style.borderColor = isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8';
      btnSignMode.style.color = isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8';
      btnSignMode.textContent = isMakaton ? '⇄ ASL' : isAsl ? '⇄ BSL' : '⇄ Makaton';
    }

    const brandLink = this.querySelector<HTMLAnchorElement>('#shell-brand-link');
    if (brandLink) {
      brandLink.href = safeInternalHref(base);
      brandLink.setAttribute('aria-label', brand.homeAriaLabel || 'Portal Homepage');
    }

    const brandLogo = this.querySelector<HTMLImageElement>('#shell-brand-logo');
    if (brandLogo) {
      brandLogo.src = logoUrl;
      brandLogo.alt = brand.logoAlt || 'Portal Logo';
      brandLogo.addEventListener('error', () => {
        if (brandLogo.src !== logoFallbackUrl) brandLogo.src = logoFallbackUrl;
      }, { once: true });
    }

    const brandName = this.querySelector<HTMLElement>('#shell-brand-name');
    if (brandName) brandName.textContent = brand.shortName || '';

    const brandPoweredBy = this.querySelector<HTMLElement>('#shell-brand-powered-by');
    if (brandPoweredBy) {
      const label = brand.poweredByLabel || 'Powered by Lumina';
      brandPoweredBy.textContent = label;
      brandPoweredBy.style.display = label ? 'block' : 'none';
    }

    if (typeof document !== 'undefined' && brand.fullName) {
      document.title = brand.poweredByLabel
        ? `${brand.fullName} — ${brand.poweredByLabel}`
        : brand.fullName;
    }

    const desktopSlot = this.querySelector<HTMLDivElement>('#desktop-nav-items');
    if (desktopSlot) this.renderDesktopMenus(desktopSlot, base, desktopMenus);

    const btnOfflineSync = this.querySelector<HTMLButtonElement>('#nav-btn-offline-sync');
    if (btnOfflineSync) {
      btnOfflineSync.setAttribute('aria-pressed', String(this.isOfflineSynced));
      btnOfflineSync.dataset.active = String(this.isOfflineSynced);
      btnOfflineSync.textContent = this.isOfflineSynced ? '💾 Saved Offline (0 Data)' : '💾 Save All Offline';
    }

    const btnMobileOfflineSync = this.querySelector<HTMLButtonElement>('#mobile-btn-offline-sync');
    if (btnMobileOfflineSync) {
      btnMobileOfflineSync.style.background = this.isOfflineSynced ? '#ecfdf5' : '#eff6ff';
      btnMobileOfflineSync.style.color = this.isOfflineSynced ? '#065f46' : '#1d4ed8';
      btnMobileOfflineSync.style.border = `1px solid ${this.isOfflineSynced ? '#10b981' : '#93c5fd'}`;
      btnMobileOfflineSync.textContent = this.isOfflineSynced
        ? '💾 Saved to Device (0 Data)'
        : '💾 Save to Device (0 Data Offline)';
    }

    const btnDataSaver = this.querySelector<HTMLButtonElement>('#nav-btn-data-saver');
    if (btnDataSaver) {
      btnDataSaver.setAttribute('aria-pressed', String(this.dataSaver));
      btnDataSaver.dataset.active = String(this.dataSaver);
      btnDataSaver.textContent = this.dataSaver ? '📶 Data Saver: ON' : '📶 Data Saver: OFF';
    }

    const settingsLink = this.querySelector<HTMLAnchorElement>('#nav-btn-settings');
    if (settingsLink) settingsLink.href = safeInternalHref(base, 'settings');

    const btnTheme = this.querySelector<HTMLButtonElement>('#nav-btn-theme');
    if (btnTheme) {
      btnTheme.textContent = this.colorMode === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode';
    }

    const btnSignQuick = this.querySelector<HTMLButtonElement>('#nav-btn-sign-quick');
    if (btnSignQuick) {
      const isMakaton = this.signLang === 'MAKATON';
      const isAsl = this.signLang === 'ASL';
      btnSignQuick.setAttribute('aria-pressed', String(this.bsl));
      btnSignQuick.dataset.active = String(this.bsl);
      const labelEl = btnSignQuick.querySelector<HTMLSpanElement>('.nav-sign-label');
      if (labelEl) {
        labelEl.textContent = this.bsl
          ? (isMakaton ? 'Makaton' : isAsl ? 'ASL' : 'BSL')
          : 'Sign';
      }
    }

    this.syncSystemMenuSummary();

    const mobileLinksSlot = this.querySelector<HTMLDivElement>('#mobile-drawer-links-slot');
    if (mobileLinksSlot) this.renderMobileDrawerLinks(mobileLinksSlot, base, visibleGroups);

    const footerGrid = this.querySelector<HTMLDivElement>('#shell-footer-grid');
    const footerLegal = this.querySelector<HTMLDivElement>('#shell-footer-legal');
    if (footerGrid && footerLegal) {
      this.renderFooterContent(footerGrid, footerLegal, base, brand, visibleGroups);
    }

    this.syncAccessBarState();

    // Defer neural guest VM creation & hypervisor module load until main thread is idle
    const mountGuestVm = () => {
      if (this.querySelector('#neural-worker-guest-vm')) return;
      const vmFrame = document.createElement('iframe');
      vmFrame.id = 'neural-worker-guest-vm';
      vmFrame.src = safeInternalHref(base, 'worker.html?v=1.3.0');
      vmFrame.style.display = 'none';
      vmFrame.title = 'neural-worker-guest-vm';
      this.appendChild(vmFrame);

      import('../engine/hypervisor').then(({ hypervisor }) => {
        hypervisor?.registerWorkerIframe?.(vmFrame);
      }).catch((err) => {
        console.warn('[PersistentAppShell] Could not initialize neural hypervisor:', err);
      });
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(mountGuestVm, { timeout: 4000 });
    } else {
      setTimeout(mountGuestVm, 2500);
    }
  }

  private bindEvents() {
    const base = getBaseUrl();

    // 1. Bind all manifest-driven desktop dropdown menus generically
    this.bindDesktopDropdowns();

    const syncPackQuickSignWords = () => {
      const activePack = getContentPackBySkin(getActiveSiteSkin());
      setBslQuickSignWords(activePack?.quickSignWords ?? null);
    };
    syncPackQuickSignWords();

    // Live-refresh shell branding, nav menus, mobile drawer, and footer on live skin switch or external ?siteConfig=
    this.unsubscribeSiteConfig = subscribeSiteConfig(() => {
      syncPackQuickSignWords();
      const cfg = getSiteConfig();
      const brand = cfg.brand;
      const visibleGroups = NAV_GROUPS.filter((g) => g.items && g.items.length > 0);

      const accessLabelEl = this.querySelector<HTMLElement>('#shell-access-bar-label');
      if (accessLabelEl) accessLabelEl.textContent = brand.accessBarLabel || 'Universal Access';

      const brandName = this.querySelector<HTMLElement>('#shell-brand-name');
      if (brandName) brandName.textContent = brand.shortName || '';

      const brandPoweredBy = this.querySelector<HTMLElement>('#shell-brand-powered-by');
      if (brandPoweredBy) {
        const label = brand.poweredByLabel || 'Powered by Lumina';
        brandPoweredBy.textContent = label;
        brandPoweredBy.style.display = label ? 'block' : 'none';
      }

      if (typeof document !== 'undefined' && brand.fullName) {
        document.title = brand.poweredByLabel
          ? `${brand.fullName} — ${brand.poweredByLabel}`
          : brand.fullName;
      }

      const desktopSlot = this.querySelector<HTMLDivElement>('#desktop-nav-items');
      if (desktopSlot) {
        this.renderDesktopMenus(desktopSlot, base, getDesktopMenus());
        this.bindDesktopDropdowns();
      }

      const mobileLinksSlot = this.querySelector<HTMLDivElement>('#mobile-drawer-links-slot');
      if (mobileLinksSlot) {
        this.renderMobileDrawerLinks(mobileLinksSlot, base, visibleGroups);
      }

      const footerGrid = this.querySelector<HTMLDivElement>('#shell-footer-grid');
      const footerLegal = this.querySelector<HTMLDivElement>('#shell-footer-legal');
      if (footerGrid && footerLegal) {
        this.renderFooterContent(footerGrid, footerLegal, base, brand, visibleGroups);
      }
      this.syncSurfaceAttributes();
    });

    // Attach global click to bound method
    document.addEventListener('click', this.handleDocumentClick);

    // Universal Access Bar drawer/pin/close interactions (never auto-closes while interacting inside the bar)
    const accessBarEl = this.querySelector<HTMLDivElement>('#stj-universal-translator-bar');
    accessBarEl?.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    const btnNavAccess = this.querySelector<HTMLButtonElement>('#nav-btn-access-bar');
    btnNavAccess?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeSystemMenu();
      this.closeMobileMenu();
      if (this.accessBarPinned) {
        this.accessBarPinned = false;
        setLocalState('stj_access_bar_pinned', 'false');
        this.accessBarDrawerOpen = false;
      } else {
        this.accessBarDrawerOpen = !this.accessBarDrawerOpen;
      }
      this.syncAccessBarState();
    });

    const btnSystemMenu = this.querySelector<HTMLButtonElement>('#nav-btn-system-menu');
    const systemPopover = this.querySelector<HTMLDivElement>('#shell-system-popover');
    systemPopover?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a.shell-system-link')) {
        this.closeSystemMenu();
        return;
      }
      e.stopPropagation();
    });
    btnSystemMenu?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !this.systemMenuOpen;
      this.handleDocumentClick();
      if (willOpen && systemPopover) {
        this.systemMenuOpen = true;
        systemPopover.hidden = false;
        btnSystemMenu.setAttribute('aria-expanded', 'true');
      }
    });

    const btnSignQuick = this.querySelector<HTMLButtonElement>('#nav-btn-sign-quick');
    btnSignQuick?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleBsl();
    });

    const btnAccessPin = this.querySelector<HTMLButtonElement>('#btn-access-bar-pin');
    btnAccessPin?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.accessBarPinned = !this.accessBarPinned;
      setLocalState('stj_access_bar_pinned', String(this.accessBarPinned));
      if (this.accessBarPinned) {
        this.accessBarDrawerOpen = false;
      }
      this.syncAccessBarState();
    });

    const btnAccessClose = this.querySelector<HTMLButtonElement>('#btn-access-bar-close');
    btnAccessClose?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.accessBarDrawerOpen = false;
      this.syncAccessBarState();
      btnNavAccess?.focus();
    });

    // Language select (lazy-populate all 45 languages on first hover/focus/click or non-English boot)
    const langSelect = this.querySelector<HTMLSelectElement>('#stj-lang-select');
    let langOptionsPopulated = false;
    const ensureLangOptions = () => {
      if (langOptionsPopulated || !langSelect) return;
      langOptionsPopulated = true;
      void import('../engine/operational-language')
        .then(({ populateLanguageSelect }) => {
          populateLanguageSelect(langSelect, getSavedLangFast());
        })
        .catch(() => {
          langOptionsPopulated = false;
        });
    };
    if (getSavedLangFast() !== 'en') {
      ensureLangOptions();
    }
    langSelect?.addEventListener('pointerenter', ensureLangOptions, { once: true });
    langSelect?.addEventListener('focus', ensureLangOptions, { once: true });
    langSelect?.addEventListener('pointerdown', ensureLangOptions, { once: true });
    langSelect?.addEventListener('change', (e) => {
      const newLang = (e.target as HTMLSelectElement).value;
      this.prewarmBrowserTranslatorOnGesture(newLang);
      setLocalState(PORTAL_LANG_KEY, newLang);
      window.dispatchEvent(new CustomEvent('portal_language_changed', { detail: newLang }));
      try {
        const ch = new BroadcastChannel('neural_hypervisor_bus');
        ch.postMessage({ type: 'SET_LANGUAGE', lang: newLang });
        ch.close();
      } catch {}
    });

    const btnLangSpeak = this.querySelector<HTMLButtonElement>('#stj-lang-speak-btn');
    btnLangSpeak?.addEventListener('click', () => {
      void import('../engine/universalDomTranslator').then(({ speakCurrentPage }) => {
        speakCurrentPage(getSavedLangFast());
      });
    });

    const onLangEvent = (ev: Event) => {
      const lang = (ev as CustomEvent).detail || getSavedLangFast();
      if (langSelect) {
        if (!langOptionsPopulated && lang !== 'en') ensureLangOptions();
        if (langSelect.value !== lang) langSelect.value = lang;
      }
      this.syncAccessBarState();
      void this.applyPageTranslation(lang);
    };
    window.addEventListener('portal_language_changed', onLangEvent);
    const unsubLangState = subscribeLocalState((detail) => {
      const lang = detail.value || 'en';
      if (langSelect && langSelect.value !== lang) langSelect.value = lang;
      this.syncAccessBarState();
      void this.applyPageTranslation(lang);
    }, PORTAL_LANG_KEY);
    this.unsubscribeLang = () => {
      window.removeEventListener('portal_language_changed', onLangEvent);
      unsubLangState();
    };

    // Re-apply active translation & sync iframes immediately on every SPA route transition
    window.addEventListener('spa:route-rendered', this.handleRouteRendered);
    window.addEventListener('portal_translation_status', this.handleTranslationStatus);

    // Font size
    const btnFontNormal = this.querySelector('#btn-font-normal');
    const btnFontLarge = this.querySelector('#btn-font-large');
    btnFontNormal?.addEventListener('click', () => {
      document.documentElement.setAttribute('data-font-size', 'normal');
      setLocalState('app_font_size', 'normal');
      this.syncAccessBarState();
    });
    btnFontLarge?.addEventListener('click', () => {
      document.documentElement.setAttribute('data-font-size', 'large');
      setLocalState('app_font_size', 'large');
      this.syncAccessBarState();
    });

    // Skip to main content link (avoids SPA hash interception and moves focus cleanly to main landmark)
    const skipLink = this.querySelector<HTMLAnchorElement>('#skip-to-main-link');
    skipLink?.addEventListener('click', (e) => {
      e.preventDefault();
      const mainEl = this.querySelector<HTMLElement>('#ast-persistent-viewport');
      const heading = mainEl?.querySelector<HTMLElement>('h1');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus();
      } else {
        mainEl?.focus();
      }
    });

    // Contrast
    const btnContrast = this.querySelector<HTMLButtonElement>('#btn-contrast-toggle');
    const syncContrastUi = (active: boolean) => {
      if (!btnContrast) return;
      btnContrast.setAttribute('aria-pressed', String(active));
      btnContrast.style.background = active ? '#0369a1' : '#1e293b';
      btnContrast.style.borderColor = active ? '#38bdf8' : '#334155';
      this.syncAccessBarState();
    };
    syncContrastUi(document.documentElement.getAttribute('data-high-contrast') === 'true');
    btnContrast?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-high-contrast') === 'true';
      const next = !current;
      document.documentElement.setAttribute('data-high-contrast', String(next));
      syncContrastUi(next);
      setLocalState('app_high_contrast', String(next));
    });

    // Dyslexia-Friendly Easy Read Spacing Toggle
    const btnDyslexia = this.querySelector<HTMLButtonElement>('#btn-dyslexia-toggle');
    const syncDyslexiaUi = (active: boolean) => {
      if (!btnDyslexia) return;
      btnDyslexia.setAttribute('aria-pressed', String(active));
      btnDyslexia.style.background = active ? '#047857' : '#1e293b';
      btnDyslexia.style.borderColor = active ? '#34d399' : '#334155';
      this.syncAccessBarState();
    };
    syncDyslexiaUi(document.documentElement.getAttribute('data-dyslexia-reading') === 'true');
    btnDyslexia?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-dyslexia-reading') !== 'true';
      document.documentElement.setAttribute('data-dyslexia-reading', String(next));
      syncDyslexiaUi(next);
      setLocalState('app_dyslexia_reading', String(next));
    });

    this.handleAppSettingChanged = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as { key?: string; value?: unknown } | undefined;
      if (!detail) return;
      if (detail.key === 'app_high_contrast') syncContrastUi(String(detail.value) === 'true');
      if (detail.key === 'app_dyslexia_reading') syncDyslexiaUi(String(detail.value) === 'true');
      if (detail.key === 'app_font_size') this.syncAccessBarState();
    };
    window.addEventListener('app-setting-changed', this.handleAppSettingChanged);

    // BSL / Makaton top buttons
    const btnBsl = this.querySelector<HTMLButtonElement>('#top-bar-bsl-btn');
    const btnSignMode = this.querySelector<HTMLButtonElement>('#top-bar-sign-mode-btn');
    btnBsl?.addEventListener('click', () => {
      toggleBsl();
    });
    btnSignMode?.addEventListener('click', () => {
      const current = getSignLanguage();
      const next: SignLanguageCode = current === 'BSL' ? 'MAKATON' : current === 'MAKATON' ? 'ASL' : 'BSL';
      setSignLanguage(next);
    });

    // Data saver button (inside System popover)
    const btnDataSaver = this.querySelector<HTMLButtonElement>('#nav-btn-data-saver');
    btnDataSaver?.addEventListener('click', () => {
      setDataSaverMode(!this.dataSaver);
    });

    this.unsubscribeDataSaver = listenToDataSaverChanges((active) => {
      this.dataSaver = active;
      if (btnDataSaver) {
        btnDataSaver.textContent = active ? '📶 Data Saver: ON' : '📶 Data Saver: OFF';
        btnDataSaver.setAttribute('aria-pressed', String(active));
        btnDataSaver.dataset.active = String(active);
      }
      this.syncSystemMenuSummary();
    });

    // Theme toggle (inside System popover)
    const btnTheme = this.querySelector<HTMLButtonElement>('#nav-btn-theme');
    btnTheme?.addEventListener('click', () => {
      this.colorMode = this.colorMode === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', this.colorMode);
      setLocalState('theme', this.colorMode);
      if (btnTheme) {
        btnTheme.textContent = this.colorMode === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode';
      }
    });

    // Offline Sync (Zero Data)
    const btnOfflineSync = this.querySelector<HTMLButtonElement>('#nav-btn-offline-sync');
    const btnMobileOfflineSync = this.querySelector<HTMLButtonElement>('#mobile-btn-offline-sync');
    const handleSync = async () => {
      const updateSyncBtns = (text: string, isDone = false) => {
        if (btnOfflineSync) {
          btnOfflineSync.textContent = text;
          btnOfflineSync.setAttribute('aria-pressed', String(isDone));
          btnOfflineSync.dataset.active = String(isDone);
        }
        if (btnMobileOfflineSync) {
          btnMobileOfflineSync.textContent = text;
          if (isDone) {
            btnMobileOfflineSync.style.background = '#ecfdf5';
            btnMobileOfflineSync.style.color = '#065f46';
            btnMobileOfflineSync.style.borderColor = '#10b981';
          }
        }
      };

      updateSyncBtns('⏳ Syncing...');
      try {
        const { syncEntireCurriculumOffline } = await import('../services/offlineSync');
        const ok = await syncEntireCurriculumOffline((progress) => {
          updateSyncBtns(`⏳ Syncing ${progress.percentage}%`);
        });
        if (ok) {
          this.isOfflineSynced = true;
          updateSyncBtns('💾 Saved Offline (0 Data)', true);
          this.syncSystemMenuSummary();
          playSuccessChime();
          triggerHapticSuccess();
        } else {
          updateSyncBtns('💾 Save All Offline', false);
        }
      } catch (err) {
        console.warn('Offline sync failed', err);
        updateSyncBtns('💾 Save All Offline', false);
      }
    };
    btnOfflineSync?.addEventListener('click', handleSync);
    btnMobileOfflineSync?.addEventListener('click', handleSync);

    // Mobile menu toggle
    const btnMobile = this.querySelector<HTMLButtonElement>('#nav-btn-mobile');
    const drawerMobile = this.querySelector<HTMLDivElement>('#nav-mobile-drawer');
    drawerMobile?.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a.mobile-nav-link')) {
        this.closeMobileMenu();
      }
    });

    btnMobile?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeSystemMenu();
      if (this.accessBarDrawerOpen) {
        this.accessBarDrawerOpen = false;
        this.syncAccessBarState();
      }
      this.mobileMenuOpen = !this.mobileMenuOpen;
      if (drawerMobile) drawerMobile.style.display = this.mobileMenuOpen ? 'flex' : 'none';
      if (btnMobile) {
        btnMobile.textContent = this.mobileMenuOpen ? '✕' : '☰';
        btnMobile.setAttribute('aria-expanded', String(this.mobileMenuOpen));
      }
    });

    // Sound toggle button (Universal Access bar)
    const btnSound = this.querySelector<HTMLButtonElement>('#top-bar-sound-btn');
    btnSound?.addEventListener('click', this.toggleMasterSound);

    // Global sound updates
    window.addEventListener('stj_sound_haptics_updated', this.handleSoundUpdated);
    this.unsubscribeVoice = subscribeVoice((enabled) => {
      this.updateSoundUi(enabled && isSoundEnabled());
    });

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', this.handleKeyDown);

    // Keep BSL overlay visible inside fullscreen player without disconnecting/re-creating the avatar
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);

    // BSL / Makaton on-demand lazy subscriber + immediate boot hydration when persisted ON
    const bslSlot = this.querySelector('#bsl-overlay-slot')!;
    const updateTopSignButtons = (enabled: boolean, code: SignLanguageCode) => {
      this.bsl = enabled;
      this.signLang = code;
      const isMakaton = code === 'MAKATON';
      const isAsl = code === 'ASL';
      if (btnBsl) {
        btnBsl.textContent = enabled
          ? (isMakaton ? '🤝 Makaton: ON' : isAsl ? '🇺🇸 ASL: ON' : '🖐️ BSL: ON')
          : '🖐️ BSL: OFF';
        btnBsl.style.background = enabled ? (isMakaton ? '#047857' : isAsl ? '#4f46e5' : '#0369a1') : '#1e293b';
        btnBsl.style.borderColor = enabled ? (isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8') : '#334155';
        btnBsl.style.color = '#ffffff';
        btnBsl.setAttribute('aria-pressed', String(enabled));
      }
      if (btnSignMode) {
        btnSignMode.style.display = enabled ? 'inline-flex' : 'none';
        btnSignMode.textContent = isMakaton ? '⇄ ASL' : isAsl ? '⇄ BSL' : '⇄ Makaton';
        btnSignMode.style.borderColor = isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8';
        btnSignMode.style.color = isMakaton ? '#34d399' : isAsl ? '#818cf8' : '#38bdf8';
      }
      if (btnSignQuick) {
        btnSignQuick.setAttribute('aria-pressed', String(enabled));
        btnSignQuick.dataset.active = String(enabled);
        const labelEl = btnSignQuick.querySelector<HTMLSpanElement>('.nav-sign-label');
        if (labelEl) {
          labelEl.textContent = enabled
            ? (isMakaton ? 'Makaton' : isAsl ? 'ASL' : 'BSL')
            : 'Sign';
        }
      }
      this.syncAccessBarState();
    };
    let bslLoadPromise: Promise<boolean> | null = null;
    const loadBslInterpreter = (): Promise<boolean> => {
      if (customElements.get('native-bsl-interpreter')) {
        return Promise.resolve(true);
      }
      if (!bslLoadPromise) {
        bslLoadPromise = (async () => {
          try {
            const { initCustomSignsIntoLexicon } = await import('../surfaces/bsl/store/customSignStore');
            initCustomSignsIntoLexicon();
          } catch (err) {
            console.warn('[PersistentAppShell] Custom BSL lexicon init skipped:', err);
          }
          try {
            await import('../surfaces/bsl/components/NativeBslInterpreter');
            return true;
          } catch (firstErr) {
            // Retry once after a brief pause to self-heal transient dev-server / proxy resets
            await new Promise((resolve) => setTimeout(resolve, 350));
            try {
              await import('../surfaces/bsl/components/NativeBslInterpreter');
              return true;
            } catch (retryErr) {
              console.warn('[PersistentAppShell] BSL interpreter deferred after module load error:', retryErr || firstErr);
              return false;
            }
          }
        })().finally(() => {
          bslLoadPromise = null;
        });
      }
      return bslLoadPromise;
    };

    const postBslSigningStateToPlayers = (active: boolean, signing: boolean) => {
      document.querySelectorAll<HTMLIFrameElement>('iframe[src*="player"], #ast-player-iframe').forEach((frame) => {
        try {
          frame.contentWindow?.postMessage({ type: 'BSL_SIGNING_STATE', active, signing }, '*');
        } catch {}
      });
    };

    const syncBslOverlay = async (enabled: boolean) => {
      updateTopSignButtons(enabled, getSignLanguage());
      postBslSigningStateToPlayers(enabled, enabled ? getBslSigningState() : false);
      if (enabled) {
        if (!bslSlot.querySelector('native-bsl-interpreter')) {
          const loaded = await loadBslInterpreter();
          if (loaded && this.bsl && !bslSlot.querySelector('native-bsl-interpreter')) {
            bslSlot.replaceChildren(document.createElement('native-bsl-interpreter'));
          }
        }
      } else {
        bslSlot.replaceChildren();
      }
    };
    this.syncBslOverlay = syncBslOverlay;
    this.unsubscribeBsl = subscribeBsl((enabled) => {
      void syncBslOverlay(enabled);
    });
    this.unsubscribeBslSigning = subscribeBslSigningState((signing) => {
      postBslSigningStateToPlayers(getBslEnabled(), signing);
    });
    this.unsubscribeSignLang = subscribeSignLanguage((code) => {
      updateTopSignButtons(code !== 'OFF', code);
    });
    if (this.bsl) {
      void syncBslOverlay(true);
    }

    // Eco Mode & On-Device Gemini Nano Status Button + Lazy Popover
    const btnNanoEco = this.querySelector<HTMLButtonElement>('#top-bar-nano-eco-btn');
    const nanoPopover = this.querySelector<HTMLDivElement>('#nano-eco-popover');
    if (btnNanoEco && getLocalState('ai_model_download_consent') === 'granted') {
      btnNanoEco.textContent = '✨ Nano AI: ON';
      btnNanoEco.style.background = '#047857';
    }

    let nanoControllerPromise: Promise<import('./NanoEcoPopover').NanoEcoControllerHandle | null> | null = null;
    const ensureNanoController = () => {
      if (!btnNanoEco || !nanoPopover) return Promise.resolve(null);
      if (!nanoControllerPromise) {
        nanoControllerPromise = import('./NanoEcoPopover')
          .then(({ mountNanoEcoPopoverController }) => {
            const ctrl = mountNanoEcoPopoverController(btnNanoEco, nanoPopover, base, this.handleDocumentClick);
            this.cleanupNanoEco = ctrl.destroy;
            return ctrl;
          })
          .catch(() => null);
      }
      return nanoControllerPromise;
    };

    btnNanoEco?.addEventListener('click', (e) => {
      e.stopPropagation();
      void ensureNanoController().then((ctrl) => ctrl?.openOrToggle());
    });

    const btnNanoQuick = this.querySelector<HTMLButtonElement>('#nav-btn-nano-quick');
    btnNanoQuick?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeSystemMenu();
      void ensureNanoController().then((ctrl) => ctrl?.openOrToggle());
    });

    // Inter-frame IPC listener
    window.addEventListener('message', this.handleWindowMessage);

    // Idle registration of W3C WebMCP, passive Gemini Nano hardware probe & Site Control Plane (0ms boot impact)
    const scheduleIdle =
      typeof (window as any).requestIdleCallback === 'function'
        ? (cb: () => void) => (window as any).requestIdleCallback(cb, { timeout: 2500 })
        : (cb: () => void) => window.setTimeout(cb, 300);
    scheduleIdle(() => {
      const savedLang = getSavedLangFast();
      if (savedLang && savedLang !== 'en') {
        void this.applyPageTranslation(savedLang);
      }
      const hasNativeNano = typeof (window as any).LanguageModel !== 'undefined' ||
        typeof (window as any).ai?.languageModel !== 'undefined' ||
        getLocalState('ai_model_download_consent') === 'granted';
      if (hasNativeNano) {
        void ensureNanoController();
      }
      const hasWebMcp =
        typeof (document as any).modelContext !== 'undefined' ||
        typeof (navigator as any).modelContext !== 'undefined' ||
        typeof (navigator as any).webmcp !== 'undefined';
      if (hasWebMcp) {
        import('../surfaces/site/services/portalWebMcpBridge')
          .then(({ initWebMcpBridge }) => {
            this.cleanupWebMcp = initWebMcpBridge(navigate);
          })
          .catch(() => {});
        import('../engine/nanoSiteManager')
          .then(({ registerNanoSiteWebMcpTools }) => registerNanoSiteWebMcpTools(navigate))
          .then((handle) => {
            this.cleanupNanoSite = handle.unregister;
          })
          .catch(() => {});
      }
    });
  }

  private bindBeacon() {
    const banner = this.querySelector<HTMLDivElement>('#broadcast-banner')!;
    const scheduleBeacon =
      typeof (window as any).requestIdleCallback === 'function'
        ? (cb: () => void) => (window as any).requestIdleCallback(cb, { timeout: 4000 })
        : (cb: () => void) => window.setTimeout(cb, 1500);

    scheduleBeacon(() => {
      if (!this.isConnected) return;
      void import('../services/classroomBeacon')
        .then(({ classroomBeacon }) => {
          if (!this.isConnected) return;
          classroomBeacon.startStudentBeacon(
            () => ({
              studentId: 'desk_pupil',
              activeTopic: window.location.pathname.replace(/^\//, '') || 'Home',
              status: 'active'
            }),
            (command) => {
              banner.style.display = 'flex';
              banner.textContent = `📢 Teacher Broadcast: ${command.message || 'Attention please!'}`;
              
              if (command.type === 'BROADCAST_AST_SCENE' && command.preset) {
                playSuccessChime();
                triggerHapticSuccess();
                navigate(`/media-player?preset=${encodeURIComponent(command.preset)}`);
              }
              setTimeout(() => { banner.style.display = 'none'; }, 6000);
            }
          );
          this.stopBeacon = () => classroomBeacon.stopStudentBeacon();
        })
        .catch(() => {});
    });
  }

  private handleFullscreenChange = () => {
    const bslSlot = document.getElementById('bsl-overlay-slot');
    const shellRoot = this.querySelector<HTMLElement>('.shell-root');
    if (!bslSlot || !shellRoot) return;
    const bslEl = bslSlot.querySelector<HTMLElement>('native-bsl-interpreter');
    const fsEl = document.fullscreenElement;
    const targetParent = fsEl && fsEl !== document.documentElement && fsEl !== document.body ? fsEl : shellRoot;
    if (bslSlot.parentElement === targetParent) return;
    if (bslEl) bslEl.dataset.reparenting = '1';
    try {
      targetParent.appendChild(bslSlot);
    } finally {
      if (bslEl && bslEl.dataset.reparenting === '1') {
        delete bslEl.dataset.reparenting;
      }
    }
  };

  disconnectedCallback() {
    // 1. Reactive store unsubscribes
    this.unsubscribeBsl?.();
    this.unsubscribeBslSigning?.();
    this.unsubscribeSignLang?.();
    this.unsubscribeDataSaver?.();
    this.unsubscribeLang?.();
    this.unsubscribePlayerCalls?.();
    this.unsubscribeVoice?.();
    this.unsubscribeSiteConfig?.();
    this.cleanupNanoEco?.();
    this.cleanupWebMcp?.();
    this.cleanupNanoSite?.();

    // 2. Beacon shutdown
    this.stopBeacon?.();
    this.stopBeacon = undefined;

    // 3. Detach global window and document listeners
    document.removeEventListener('click', this.handleDocumentClick);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    window.removeEventListener('stj_sound_haptics_updated', this.handleSoundUpdated);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('message', this.handleWindowMessage);
    window.removeEventListener('spa:route-rendered', this.handleRouteRendered);
    window.removeEventListener('portal_translation_status', this.handleTranslationStatus);
    if (this.handleAppSettingChanged) {
      window.removeEventListener('app-setting-changed', this.handleAppSettingChanged);
    }
  }
}

if (!customElements.get('app-shell')) {
  customElements.define('app-shell', PersistentAppShellElement);
}

export default PersistentAppShellElement;
