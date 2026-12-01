// src/pages/player/playerFileIngestion.ts
/**
 * Local file drop/upload ingestion, built-in PhET model cartridge synthesis,
 * and mobile PWA Web Audio / SpeechSynthesis gesture unlocking for the Player page.
 */

import {
  saveCustomCartridge,
  type CartridgeDefinition,
} from '../../services/cartridgeStore';
import type { SupportedPhetPreset } from '../../utils/phetBridge';
import type { UnifiedCartridgeImportResult } from '../../services/cartridgeImporter';

export async function ingestUploadedCartridgeFilesWithDetails(
  files: File[]
): Promise<UnifiedCartridgeImportResult | null> {
  if (!files || files.length === 0) return null;
  const { importCartridgeFilesWithSaver } = await import('../../services/cartridgeImporter');
  return importCartridgeFilesWithSaver(files, saveCustomCartridge);
}

export async function ingestUploadedCartridgeFiles(
  files: File[]
): Promise<CartridgeDefinition | null> {
  const res = await ingestUploadedCartridgeFilesWithDetails(files);
  return res ? res.cartridge : null;
}

export async function buildBuiltinPhetCartridge(key: SupportedPhetPreset): Promise<CartridgeDefinition | null> {
  const { PHET_BUILTIN_MODELS } = await import('../../utils/phetBridge');
  const model = PHET_BUILTIN_MODELS[key];
  if (!model) return null;
  const simId = `phet-${key}`;
  const cart: CartridgeDefinition = {
    id: simId,
    title: model.title,
    stage: model.stage || 'SCIENCE LAB',
    category: model.subject || 'Physics',
    type: 'Sim',
    desc: `Interactive science simulation compiled to AST & hardware-accelerated SVG (< 4 KB payload). Invariants: ${model.invariants.join(', ')}.`,
    icon: '⚛️',
    source: 'phet',
    svgMarkup: model.generateSvg(),
    astSource: model.generateAst(),
    updatedAt: Date.now(),
  };
  saveCustomCartridge(cart);
  return cart;
}

/**
 * Unlock shared Web Audio & SpeechSynthesis synchronously inside host tap gestures
 * so mobile PWAs (iOS Safari & Android Chrome) inherit audio permission inside the player iframe.
 */
export function unlockMobilePwaAudioForIframe(iframe: HTMLIFrameElement | null): void {
  try {
    const navAny = navigator as Navigator & { audioSession?: { type: string } };
    if (navAny.audioSession && navAny.audioSession.type !== 'playback') {
      navAny.audioSession.type = 'playback';
    }
  } catch (_) {}

  try {
    const winAny = window as Window & {
      __astSharedAudioCtx?: AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = window.AudioContext || winAny.webkitAudioContext;
    if (AudioCtx) {
      let ctx = winAny.__astSharedAudioCtx;
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtx();
        winAny.__astSharedAudioCtx = ctx;
      }
      if (ctx.state !== 'running') {
        ctx.resume().catch(() => {});
      }
      const silentBuf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch (_) {}

  try {
    if ('speechSynthesis' in window && window.speechSynthesis) {
      if (typeof window.speechSynthesis.getVoices === 'function') {
        window.speechSynthesis.getVoices();
      }
      if (window.speechSynthesis.paused && typeof window.speechSynthesis.resume === 'function') {
        window.speechSynthesis.resume();
      }
    }
  } catch (_) {}

  // Also prime the player iframe's own local AudioContext & SpeechSynthesis inside this tap gesture
  try {
    const iframeWin = iframe?.contentWindow as
      | (Window & {
          primeMobileAudioAndTts?: () => void;
          AST_ENGINE?: { audioSynth?: { unlock?: () => boolean } };
        })
      | null
      | undefined;
    if (iframeWin) {
      if (typeof iframeWin.primeMobileAudioAndTts === 'function') {
        iframeWin.primeMobileAudioAndTts();
      } else if (typeof iframeWin.AST_ENGINE?.audioSynth?.unlock === 'function') {
        iframeWin.AST_ENGINE.audioSynth.unlock();
      }
    }
  } catch (_) {}
}

/**
 * Synchronously invokes a playback/audio command directly on a same-origin player iframe
 * inside the host click handler so Chromium (Desktop/Android/PWA) and WebKit (iOS/macOS)
 * preserve transient user activation for Web Audio & Web Speech synthesis.
 * Returns true if handled synchronously, false if caller should fall back to postMessage.
 */
export function invokeSameOriginPlayerAction(
  iframe: HTMLIFrameElement | null,
  action: 'togglePlay' | 'reset' | 'setAudioState',
  opts?: { voiceEnabled?: boolean; muted?: boolean }
): boolean {
  try {
    const iframeWin = iframe?.contentWindow as
      | (Window & {
          AST_ENGINE?: {
            togglePlay?: () => boolean;
            setMuted?: (muted: boolean) => boolean;
            toggleVoice?: (force?: boolean) => boolean;
            voiceEnabled?: boolean;
            muted?: boolean;
            getCurrentSubtitle?: () => string | { en?: string; localized?: string };
            speakText?: (text: any, opts?: any) => void;
            scene?: { title?: string };
            audioSynth?: { unlock?: () => boolean };
          };
          AST_UI?: {
            updateHeaderPlayUI?: (playing: boolean, showRipple?: boolean) => void;
            resetSimulation?: () => void;
            elements?: { btnNarrate?: HTMLElement | null };
          };
        })
      | null
      | undefined;
    const engine = iframeWin?.AST_ENGINE;
    if (!engine) return false;

    if (action === 'togglePlay' && typeof engine.togglePlay === 'function') {
      const playing = engine.togglePlay();
      iframeWin?.AST_UI?.updateHeaderPlayUI?.(playing, true);
      return true;
    }

    if (action === 'reset') {
      if (typeof iframeWin?.AST_UI?.resetSimulation === 'function') {
        iframeWin.AST_UI.resetSimulation();
        return true;
      }
      return false;
    }

    if (action === 'setAudioState') {
      const muted = Boolean(opts?.muted);
      const voiceEnabled = opts?.voiceEnabled !== undefined ? Boolean(opts.voiceEnabled) : !muted;
      if (!muted && typeof engine.audioSynth?.unlock === 'function') {
        engine.audioSynth.unlock();
      }
      if (typeof engine.setMuted === 'function') {
        engine.setMuted(muted);
      } else {
        engine.muted = muted;
      }
      if (typeof engine.toggleVoice === 'function') {
        engine.toggleVoice(voiceEnabled);
      } else {
        engine.voiceEnabled = voiceEnabled;
      }
      const btnNarrate = iframeWin?.AST_UI?.elements?.btnNarrate;
      if (btnNarrate) {
        btnNarrate.classList.toggle('active', voiceEnabled);
        btnNarrate.textContent = voiceEnabled ? '🔊 Voice: ON' : '🔊 Voice';
      }
      if (voiceEnabled && !muted && typeof engine.speakText === 'function') {
        const sub = typeof engine.getCurrentSubtitle === 'function' ? engine.getCurrentSubtitle() : '';
        const textToSpeak = sub || engine.scene?.title || '';
        if (textToSpeak) {
          engine.speakText(textToSpeak, { immediate: true, allowTopFallback: true });
        }
      }
      return true;
    }
  } catch (_) {}
  return false;
}
