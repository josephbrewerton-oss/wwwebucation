/**
 * src/services/bslGlobalStore.ts
 *
 * St Joseph's Curriculum Portal — Universal Sign Language State, Language Tuple & Event Bus
 * Synchronizes sign language interpreter overlay visibility, language tuples [spoken, sign],
 * BSL Sign Studio authoring modal, and speech boundaries across the entire app.
 */
import { getLocalState, setLocalState, subscribeLocalState } from '../../../services/localStateStore';

export type SignLanguageCode = 'BSL' | 'MAKATON' | 'ASL' | 'LSE' | 'ISL' | 'OFF';
export type SpokenLanguageCode = string; // e.g., 'en', 'es', 'la', 'fr', etc.

export type LanguageTuple = [spoken: SpokenLanguageCode, sign: SignLanguageCode];

export interface SignLanguageInfo {
  code: SignLanguageCode;
  name: string;
  nativeLabel: string;
  flag: string;
  alphabetType: 'two-handed' | 'one-handed' | 'hybrid' | 'none';
  family: 'BANZSL' | 'Francosign' | 'Irish' | 'None';
  description: string;
}

export const SUPPORTED_SIGN_LANGUAGES: Record<SignLanguageCode, SignLanguageInfo> = {
  BSL: {
    code: 'BSL',
    name: 'British Sign Language',
    nativeLabel: 'BSL',
    flag: '🇬🇧',
    alphabetType: 'two-handed',
    family: 'BANZSL',
    description: 'Authentic 2-handed manual alphabet and UK regional signing lexicon',
  },
  MAKATON: {
    code: 'MAKATON',
    name: 'Makaton (Key Word Signing)',
    nativeLabel: 'Makaton',
    flag: '🤝',
    alphabetType: 'hybrid',
    family: 'BANZSL',
    description: 'UK SEN language programme using keyword signing in spoken English order',
  },
  ASL: {
    code: 'ASL',
    name: 'American Sign Language',
    nativeLabel: 'ASL',
    flag: '🇺🇸',
    alphabetType: 'one-handed',
    family: 'Francosign',
    description: '1-handed manual alphabet and North American sign conventions',
  },
  LSE: {
    code: 'LSE',
    name: 'Lengua de Signos Española',
    nativeLabel: 'LSE',
    flag: '🇪🇸',
    alphabetType: 'one-handed',
    family: 'Francosign',
    description: 'Spanish national sign language with 1-handed manual alphabet',
  },
  ISL: {
    code: 'ISL',
    name: 'Irish Sign Language',
    nativeLabel: 'ISL',
    flag: '🇮🇪',
    alphabetType: 'hybrid',
    family: 'Irish',
    description: 'Irish sign system with blended two-handed and one-handed elements',
  },
  OFF: {
    code: 'OFF',
    name: 'Sign Interpreter Off',
    nativeLabel: 'Off',
    flag: '🚫',
    alphabetType: 'none',
    family: 'None',
    description: 'Sign interpreter overlay is hidden',
  },
};

const STORAGE_KEY_BSL_ENABLED = 'stj_bsl_enabled';
const STORAGE_KEY_SIGN_LANG = 'stj_sign_language';
const STORAGE_KEY_PREFERRED_SIGN_LANG = 'stj_preferred_sign_language';
const STORAGE_KEY_LANGUAGE_TUPLE = 'stj_language_tuple';
const STORAGE_KEY_VOICE_ENABLED = 'stj_voice_enabled';

const CHANGE_EVENT = 'stj_bsl_change';
const SIGN_LANG_EVENT = 'stj_sign_lang_change';
const TUPLE_EVENT = 'stj_language_tuple_change';
const SPEECH_EVENT = 'stj_bsl_speech';
const SIGNING_STATE_EVENT = 'stj_bsl_signing_state';
const STUDIO_EVENT = 'stj_bsl_studio_toggle';
const VOICE_CHANGE_EVENT = 'stj_voice_change';
const QUICK_SIGN_EVENT = 'lumina_sign_quick_words_change';

let customQuickSignWords: readonly string[] | null = null;

export function getBslQuickSignWords(): readonly string[] | null {
  return customQuickSignWords;
}

export function setBslQuickSignWords(words: readonly string[] | null): void {
  const normalized =
    Array.isArray(words) && words.length > 0
      ? words.map((w) => String(w || '').trim().toUpperCase()).filter(Boolean)
      : null;
  const next = normalized && normalized.length > 0 ? normalized : null;
  const prevKey = customQuickSignWords ? customQuickSignWords.join('|') : '';
  const nextKey = next ? next.join('|') : '';
  if (prevKey === nextKey) return;
  customQuickSignWords = next;
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent<{ words: readonly string[] | null }>(QUICK_SIGN_EVENT, { detail: { words: next } }));
    } catch (_) {}
  }
}

export function subscribeBslQuickSignWords(callback: (words: readonly string[] | null) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ words: readonly string[] | null }>;
    callback(custom.detail ? custom.detail.words : customQuickSignWords);
  };
  window.addEventListener(QUICK_SIGN_EVENT, handler);
  return () => window.removeEventListener(QUICK_SIGN_EVENT, handler);
}

export interface BslSpeechPayload {
  word?: string;
  subtitle?: string;
  isSpeaking?: boolean;
  stopSigning?: boolean;
}

export interface SignStudioEventPayload {
  open: boolean;
  word?: string;
}

/**
 * Gets the current active Sign Language code ('BSL', 'ASL', 'LSE', 'ISL', or 'OFF').
 */
export function getSignLanguage(): SignLanguageCode {
  if (typeof window === 'undefined') return 'BSL';
  try {
    const saved = getLocalState(STORAGE_KEY_SIGN_LANG);
    if (saved && (saved in SUPPORTED_SIGN_LANGUAGES)) {
      return saved as SignLanguageCode;
    }
    const legacyEnabled = getLocalState(STORAGE_KEY_BSL_ENABLED) === 'true';
    return legacyEnabled ? 'BSL' : 'OFF';
  } catch (_) {
    return 'BSL';
  }
}

/**
 * Sets the active sign language and dispatches synchronization events.
 */
export function setSignLanguage(code: SignLanguageCode): void {
  if (typeof window === 'undefined') return;
  try {
    setLocalState(STORAGE_KEY_SIGN_LANG, code);
    setLocalState(STORAGE_KEY_BSL_ENABLED, code !== 'OFF' ? 'true' : 'false');
    if (code !== 'OFF') {
      setLocalState(STORAGE_KEY_PREFERRED_SIGN_LANG, code);
    }

    // Update tuple
    const tuple = getLanguageTuple();
    tuple[1] = code;
    setLocalState(STORAGE_KEY_LANGUAGE_TUPLE, JSON.stringify(tuple));

    window.dispatchEvent(new CustomEvent(SIGN_LANG_EVENT, { detail: { signLanguage: code } }));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { enabled: code !== 'OFF' } }));
    window.dispatchEvent(new CustomEvent(TUPLE_EVENT, { detail: { tuple } }));
  } catch (_) {}
}

/**
 * Gets the current language tuple: [spokenLanguageCode, signLanguageCode].
 */
export function getLanguageTuple(): LanguageTuple {
  if (typeof window === 'undefined') return ['en', 'BSL'];
  try {
    const savedTuple = getLocalState(STORAGE_KEY_LANGUAGE_TUPLE);
    if (savedTuple) {
      const parsed = JSON.parse(savedTuple);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        return [parsed[0] || 'en', (parsed[1] as SignLanguageCode) || 'OFF'];
      }
    }
    const spoken = getLocalState('portal_language') || getLocalState('app_saved_language') || 'en';
    const sign = getSignLanguage();
    return [spoken, sign];
  } catch (_) {
    return ['en', 'BSL'];
  }
}

/**
 * Sets the language tuple: [spokenLanguageCode, signLanguageCode].
 */
export function setLanguageTuple(tuple: LanguageTuple): void {
  if (typeof window === 'undefined') return;
  try {
    setLocalState(STORAGE_KEY_LANGUAGE_TUPLE, JSON.stringify(tuple));
    setLocalState('portal_language', tuple[0]);
    setLocalState('app_saved_language', tuple[0]);
    setLocalState(STORAGE_KEY_SIGN_LANG, tuple[1]);
    setLocalState(STORAGE_KEY_BSL_ENABLED, tuple[1] !== 'OFF' ? 'true' : 'false');

    window.dispatchEvent(new CustomEvent(TUPLE_EVENT, { detail: { tuple } }));
    window.dispatchEvent(new CustomEvent(SIGN_LANG_EVENT, { detail: { signLanguage: tuple[1] } }));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { enabled: tuple[1] !== 'OFF' } }));
  } catch (_) {}
}

export function subscribeLanguageTuple(callback: (tuple: LanguageTuple) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ tuple: LanguageTuple }>;
    if (custom.detail && custom.detail.tuple) {
      callback(custom.detail.tuple);
    } else {
      callback(getLanguageTuple());
    }
  };
  window.addEventListener(TUPLE_EVENT, handler);
  const unsubState = subscribeLocalState(() => callback(getLanguageTuple()), STORAGE_KEY_LANGUAGE_TUPLE);
  return () => {
    window.removeEventListener(TUPLE_EVENT, handler);
    unsubState();
  };
}

export function subscribeSignLanguage(callback: (code: SignLanguageCode) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let lastNotified: SignLanguageCode = getSignLanguage();
  const notify = (next: SignLanguageCode) => {
    if (next === lastNotified) return;
    lastNotified = next;
    callback(next);
  };
  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ signLanguage: SignLanguageCode }>;
    if (custom.detail && custom.detail.signLanguage) {
      notify(custom.detail.signLanguage);
    } else {
      notify(getSignLanguage());
    }
  };
  window.addEventListener(SIGN_LANG_EVENT, handler);
  const unsubState = subscribeLocalState(() => notify(getSignLanguage()), STORAGE_KEY_SIGN_LANG);
  return () => {
    window.removeEventListener(SIGN_LANG_EVENT, handler);
    unsubState();
  };
}

export function getPreferredSignLanguage(): SignLanguageCode {
  if (typeof window === 'undefined') return 'BSL';
  try {
    const cur = getSignLanguage();
    if (cur !== 'OFF') return cur;
    const savedPref = getLocalState(STORAGE_KEY_PREFERRED_SIGN_LANG);
    if (savedPref && savedPref !== 'OFF' && (savedPref in SUPPORTED_SIGN_LANGUAGES)) {
      return savedPref as SignLanguageCode;
    }
  } catch (_) {}
  return 'BSL';
}

// Backward compatibility methods for existing BSL callers:
export function getBslEnabled(): boolean {
  return getSignLanguage() !== 'OFF';
}

export function setBslEnabled(enabled: boolean): void {
  if (!enabled) {
    const cur = getSignLanguage();
    if (cur !== 'OFF') {
      try {
        setLocalState(STORAGE_KEY_PREFERRED_SIGN_LANG, cur);
      } catch (_) {}
    }
    setSignLanguage('OFF');
    return;
  }
  const activeOrPreferred = getPreferredSignLanguage();
  setSignLanguage(activeOrPreferred);
}

export function toggleBsl(): boolean {
  const current = getBslEnabled();
  const next = !current;
  setBslEnabled(next);
  return next;
}

export function subscribeBsl(callback: (enabled: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ enabled: boolean }>;
    if (custom.detail && typeof custom.detail.enabled === 'boolean') {
      callback(custom.detail.enabled);
    } else {
      callback(getBslEnabled());
    }
  };

  window.addEventListener(CHANGE_EVENT, handler);
  const unsubState = subscribeLocalState(() => callback(getBslEnabled()), STORAGE_KEY_BSL_ENABLED);

  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    unsubState();
  };
}

/**
 * Gets whether speech audio narration is globally enabled.
 */
export function getVoiceEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = getLocalState(STORAGE_KEY_VOICE_ENABLED);
    return val !== null ? val === 'true' : true;
  } catch (_) {
    return true;
  }
}

/**
 * Sets speech audio narration state globally, cancelling any pending speech buffers immediately when muted.
 */
export function setVoiceEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    setLocalState(STORAGE_KEY_VOICE_ENABLED, String(enabled));
  } catch (_) {}

  // Immediate kill of any background speech buffers when muted
  if (!enabled && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }

  window.dispatchEvent(new CustomEvent(VOICE_CHANGE_EVENT, { detail: { enabled } }));
}

/**
 * Toggles speech audio narration on/off.
 */
export function toggleVoice(): boolean {
  const next = !getVoiceEnabled();
  setVoiceEnabled(next);
  return next;
}

/**
 * Subscribes to global voice audio narration changes across all views.
 */
export function subscribeVoice(callback: (enabled: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ enabled: boolean }>;
    if (custom.detail && typeof custom.detail.enabled === 'boolean') {
      callback(custom.detail.enabled);
    } else {
      callback(getVoiceEnabled());
    }
  };

  window.addEventListener(VOICE_CHANGE_EVENT, handler);
  const unsubState = subscribeLocalState(() => callback(getVoiceEnabled()), STORAGE_KEY_VOICE_ENABLED);

  return () => {
    window.removeEventListener(VOICE_CHANGE_EVENT, handler);
    unsubState();
  };
}

const BSL_SPEECH_CHANNEL = 'stj_bsl_speech_bus';
const BSL_TAB_ID = `bsl_${Math.random().toString(36).slice(2, 10)}`;
let bslSpeechChannel: BroadcastChannel | null = null;
let lastBroadcastSpeech: { payload: BslSpeechPayload; timestamp: number } | null = null;

function ensureBslSpeechChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!bslSpeechChannel) {
    try {
      bslSpeechChannel = new BroadcastChannel(BSL_SPEECH_CHANNEL);
      bslSpeechChannel.onmessage = (event: MessageEvent) => {
        const data = event.data;
        if (!data || data.sender === BSL_TAB_ID || !data.payload) return;
        const payload = data.payload as BslSpeechPayload;
        if (payload.subtitle || payload.stopSigning) {
          lastBroadcastSpeech = { payload, timestamp: Date.now() };
        }
        try {
          window.dispatchEvent(new CustomEvent(SPEECH_EVENT, { detail: payload }));
        } catch (_) {}
      };
    } catch (_) {
      bslSpeechChannel = null;
    }
  }
  return bslSpeechChannel;
}

export function getLastBslSpeech(maxAgeMs = 15000): BslSpeechPayload | null {
  if (!lastBroadcastSpeech) return null;
  if (Date.now() - lastBroadcastSpeech.timestamp > maxAgeMs) return null;
  return lastBroadcastSpeech.payload;
}

export function broadcastBslSpeech(payload: BslSpeechPayload): void {
  if (typeof window === 'undefined') return;
  if (payload.subtitle || payload.stopSigning) {
    lastBroadcastSpeech = { payload, timestamp: Date.now() };
  }
  try {
    window.dispatchEvent(new CustomEvent(SPEECH_EVENT, { detail: payload }));
  } catch (_) {}
  try {
    ensureBslSpeechChannel()?.postMessage({ sender: BSL_TAB_ID, payload });
  } catch (_) {}
}

export function subscribeBslSpeech(callback: (payload: BslSpeechPayload) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  ensureBslSpeechChannel();

  const handler = (e: Event) => {
    const custom = e as CustomEvent<BslSpeechPayload>;
    if (custom.detail) {
      callback(custom.detail);
    }
  };

  window.addEventListener(SPEECH_EVENT, handler);
  return () => {
    window.removeEventListener(SPEECH_EVENT, handler);
  };
}

let lastBslSigningActive = false;

export function broadcastBslSigningState(signing: boolean): void {
  if (typeof window === 'undefined') return;
  lastBslSigningActive = Boolean(signing);
  try {
    window.dispatchEvent(new CustomEvent<{ signing: boolean }>(SIGNING_STATE_EVENT, { detail: { signing: lastBslSigningActive } }));
  } catch (_) {}
}

export function getBslSigningState(): boolean {
  return lastBslSigningActive;
}

export function subscribeBslSigningState(callback: (signing: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ signing: boolean }>;
    callback(Boolean(custom.detail?.signing));
  };
  window.addEventListener(SIGNING_STATE_EVENT, handler);
  return () => window.removeEventListener(SIGNING_STATE_EVENT, handler);
}

/**
 * Opens or closes the BSL Sign Studio creation modal.
 */
export function openBslSignStudio(wordToEdit?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SignStudioEventPayload>(STUDIO_EVENT, {
      detail: { open: true, word: wordToEdit },
    })
  );
}

export function closeBslSignStudio(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SignStudioEventPayload>(STUDIO_EVENT, {
      detail: { open: false },
    })
  );
}

export function subscribeBslSignStudio(
  callback: (payload: SignStudioEventPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<SignStudioEventPayload>;
    if (custom.detail) {
      callback(custom.detail);
    }
  };
  window.addEventListener(STUDIO_EVENT, handler);
  return () => window.removeEventListener(STUDIO_EVENT, handler);
}

export interface CodebookKeyframe {
  idx: number;
  shape: string;
  pos: [number, number, number];
  ori: string;
  aspect?: string;
  hold?: number;
}

export interface CodebookSign {
  id: string;
  g: number;
  w: number;
  hex: number;
  viseme: string;
  keyframes: CodebookKeyframe[];
}

export function initCodebookIntoLexicon(_codebook?: any): void {
  // Canonical registry hook for Level 6 BSL codebook signs
}
