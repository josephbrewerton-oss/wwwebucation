// src/pages/languages-suite.ts
// St Joseph's Curriculum Portal — Player-First MFL & Latin Language Studio
// Embeds the 3-mode AST `languages` cartridge as the primary stage (inheriting Smartboard Ink,
// native ES/FR/LA speech, X-Ray, Fullscreen, Lab Sheet PDF, and Nano site oversight) paired
// with a 4-tab workbench: Everyday Phrases, Phonics Soundboard, Verbs & Irregulars, and Etymology Trees.

import { getBaseUrl } from '../../../utils/url';
import {
  LANGUAGE_PHONEMES,
  VERB_CONJUGATIONS,
  IRREGULAR_VERBS,
  ETYMOLOGY_COGNATES,
  LANGUAGE_PHRASES,
  type LanguagePhrase,
} from '../data/languagesCurriculumData';
import { broadcastBslSpeech } from '../../bsl/store/bslGlobalStore';
import { bindEmbeddedPlayerAdapter } from '../../../engine/nanoSiteManager';

type WorkbenchTab = 'phrases' | 'phonics' | 'verbs' | 'etymology';
type LangFilter = 'all' | 'es' | 'fr' | 'la';

function esc(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderLanguagesPage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'languages-suite-stage';
  container.style.cssText = 'max-width: 1140px; margin: 0 auto; padding: 1.5rem 1rem 4rem; color: #0f172a;';

  let activeTab: WorkbenchTab = 'phrases';
  let selectedLang: LangFilter = 'all';
  let selectedTheme = 'All';
  let searchQuery = '';
  let activePlayerMode = 0;
  let playerIframe: HTMLIFrameElement | null = null;
  let playerReady = false;
  let pendingVars: Record<string, unknown> | null = null;

  const targetOrigin =
    typeof window !== 'undefined' && window.location && window.location.origin !== 'null'
      ? window.location.origin
      : '*';

  function sendVarsToPlayer(vars: Record<string, unknown>): void {
    if (!playerIframe?.contentWindow) {
      pendingVars = { ...(pendingVars || {}), ...vars };
      return;
    }
    try {
      playerIframe.contentWindow.postMessage({ type: 'SET_VARS', vars }, targetOrigin);
    } catch (_) {}
    if (!playerReady) {
      pendingVars = { ...(pendingVars || {}), ...vars };
    }
  }

  function speakForeignText(text: string, langCode: string, rate = 0.92): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    broadcastBslSpeech({ subtitle: text, isSpeaking: true });
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      langCode === 'es' ? 'es-ES' : langCode === 'fr' ? 'fr-FR' : langCode === 'en' ? 'en-GB' : 'it-IT';
    utterance.rate = rate;
    utterance.onend = () => broadcastBslSpeech({ isSpeaking: false });
    utterance.onerror = () => broadcastBslSpeech({ isSpeaking: false });
    window.speechSynthesis.speak(utterance);
  }

  function loadPhraseIntoPlayer(phrase: LanguagePhrase, langOverride?: 'es' | 'fr' | 'la'): void {
    activePlayerMode = 1;
    const langIdx =
      langOverride === 'fr' ? 1 : langOverride === 'la' ? 2 : langOverride === 'es' ? 0 : selectedLang === 'fr' ? 1 : selectedLang === 'la' ? 2 : 0;
    sendVarsToPlayer({
      studioMode: 1,
      langIdx,
      hostPhraseMode: 1,
      hTheme: phrase.theme,
      hEn: phrase.english,
      hEs: phrase.es,
      hEsPhon: phrase.esPhonetic,
      hFr: phrase.fr,
      hFrPhon: phrase.frPhonetic,
      hLa: phrase.la,
      hLaPhon: phrase.laPhonetic,
      hNote: phrase.grammarNote,
    });
    updateModeButtonStyles();
    const spoken = langIdx === 1 ? phrase.fr : langIdx === 2 ? phrase.la : phrase.es;
    const langCode = langIdx === 1 ? 'fr' : langIdx === 2 ? 'la' : 'es';
    speakForeignText(spoken, langCode, 0.92);
    playerIframe?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function loadVerbIntoPlayer(lang: 'es' | 'fr' | 'la', infinitive: string): void {
    activePlayerMode = 0;
    const langIdx = lang === 'fr' ? 1 : lang === 'la' ? 2 : 0;
    const inf = infinitive.toLowerCase();
    let verbIdx = 0;
    if (inf.startsWith('am') || inf.startsWith('aim')) verbIdx = 1;
    else if (inf.startsWith('port')) verbIdx = 2;
    else if (inf.startsWith('habl') || inf.startsWith('parl') || inf.startsWith('voc')) verbIdx = 3;
    else if (inf === 'ser' || inf === 'être' || inf === 'esse') verbIdx = 4;
    else if (inf === 'tener' || inf === 'avoir' || inf.startsWith('habē')) verbIdx = 5;

    sendVarsToPlayer({
      studioMode: 0,
      langIdx,
      verbIdx,
      tenseIdx: 0,
      personIndex: 0,
    });
    updateModeButtonStyles();
    playerIframe?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Build static shell ONCE so the embedded player iframe never reloads when switching workbench tabs
  container.innerHTML = `
    <!-- Breadcrumb & Studio Header -->
    <div style="margin-bottom: 1.25rem;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
        <a href="${base}" style="font-size:0.84rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;">/</span>
        <span style="font-size:0.84rem; color:#0369a1; font-weight:800;">🌍 MFL &amp; Latin Language Studio</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:clamp(1.65rem, 3vw, 2.1rem); font-weight:900; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
            Modern Foreign Languages &amp; Latin Studio
          </h1>
          <p style="font-size:0.95rem; color:#475569; margin:0; max-width:720px;">
            Interactive Spanish, French, and Classical Latin lab inside the Lumina Player — complete with Present/Past/Future tenses, irregular verbs, Slow Study native audio, listening drills, phonics soundboard, and etymology trees.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="${base}catholic-life?tab=latin-prayers" style="padding:8px 14px; border-radius:9px; background:#f8fafc; border:1px solid #cbd5e1; color:#1e293b; font-weight:700; font-size:0.82rem; text-decoration:none;">
            ⛪ 15 Latin Mass Prayers
          </a>
          <a href="${base}player?preset=languages" style="padding:8px 15px; border-radius:9px; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.82rem; text-decoration:none;">
            ⛶ Open in Lumina &rarr;
          </a>
        </div>
      </div>
    </div>

    <!-- Primary Player-First Stage -->
    <section aria-label="Interactive MFL and Latin Player Stage" style="background:#0b1224; border:1px solid #1e293b; border-radius:18px; overflow:hidden; box-shadow:0 12px 32px rgba(15,23,42,0.14); margin-bottom:1.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:10px 14px; background:#0f172a; border-bottom:1px solid #1e293b;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:0.78rem; font-weight:800; color:#7dd3fc; text-transform:uppercase; letter-spacing:0.06em;">Live Player Stage</span>
          <button type="button" class="mfl-stage-mode-btn" data-mode="0" aria-pressed="true" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid #38bdf8; background:#0369a1; color:#ffffff;">1. Verbs &amp; Tenses</button>
          <button type="button" class="mfl-stage-mode-btn" data-mode="1" aria-pressed="false" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #334155; background:#1e293b; color:#e2e8f0;">2. Phrases &amp; Listening</button>
          <button type="button" class="mfl-stage-mode-btn" data-mode="2" aria-pressed="false" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #334155; background:#1e293b; color:#e2e8f0;">3. Listening Quiz</button>
        </div>
        <span style="font-size:0.76rem; color:#94a3b8; font-weight:600;">Includes Smartboard Ink · X-Ray · Native ES/FR/LA Speech · PDF Lab Sheet</span>
      </div>
      <iframe
        id="languages-player-iframe"
        src="${base}player.html?preset=languages"
        title="MFL and Latin Interactive Language Studio"
        style="width:100%; height:560px; border:0; display:block; background:#0b1224;"
        allow="fullscreen"
      ></iframe>
    </section>

    <!-- Workbench Navigation Bar -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:1.25rem; box-shadow:0 4px 16px rgba(15,23,42,0.04);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:1.1rem; padding-bottom:1rem; border-bottom:1px solid #e2e8f0;">
        <div role="tablist" aria-label="Language Studio Workbench Tabs" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="phrases" aria-selected="true" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:800; cursor:pointer; border:1px solid #0369a1; background:#0369a1; color:#ffffff;">
            💬 Everyday Phrases (${LANGUAGE_PHRASES.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="phonics" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            🔊 Phonics Soundboard (${LANGUAGE_PHONEMES.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="verbs" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            ⚙️ Verbs &amp; Irregulars (${VERB_CONJUGATIONS.length + IRREGULAR_VERBS.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="etymology" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            🌳 Etymology Trees (${ETYMOLOGY_COGNATES.length})
          </button>
        </div>

        <!-- Global Language Filter -->
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <span style="font-size:0.78rem; font-weight:700; color:#475569;">Filter:</span>
          <button type="button" class="mfl-lang-filter" data-lang="all" aria-pressed="true" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid #0369a1; background:#0369a1; color:#ffffff;">All</button>
          <button type="button" class="mfl-lang-filter" data-lang="es" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🇪🇸 Spanish</button>
          <button type="button" class="mfl-lang-filter" data-lang="fr" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🇫🇷 French</button>
          <button type="button" class="mfl-lang-filter" data-lang="la" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🏛️ Latin</button>
        </div>
      </div>

      <div id="mfl-workbench-body"></div>
    </div>
  `;

  playerIframe = container.querySelector('#languages-player-iframe') as HTMLIFrameElement | null;
  const workbenchBody = container.querySelector('#mfl-workbench-body') as HTMLElement;

  function updateModeButtonStyles(): void {
    container.querySelectorAll('.mfl-stage-mode-btn').forEach((btn) => {
      const m = Number(btn.getAttribute('data-mode') || '0');
      const active = m === activePlayerMode;
      btn.setAttribute('aria-pressed', String(active));
      const el = btn as HTMLButtonElement;
      el.style.background = active ? '#0369a1' : '#1e293b';
      el.style.borderColor = active ? '#38bdf8' : '#334155';
      el.style.color = active ? '#ffffff' : '#e2e8f0';
      el.style.fontWeight = active ? '800' : '700';
    });
  }

  function updateTabAndFilterStyles(): void {
    container.querySelectorAll('.mfl-wb-tab').forEach((btn) => {
      const t = btn.getAttribute('data-tab') as WorkbenchTab;
      const active = t === activeTab;
      btn.setAttribute('aria-selected', String(active));
      const el = btn as HTMLButtonElement;
      el.style.background = active ? '#0369a1' : '#f8fafc';
      el.style.borderColor = active ? '#0369a1' : '#cbd5e1';
      el.style.color = active ? '#ffffff' : '#1e293b';
      el.style.fontWeight = active ? '800' : '700';
    });
    container.querySelectorAll('.mfl-lang-filter').forEach((btn) => {
      const l = btn.getAttribute('data-lang') as LangFilter;
      const active = l === selectedLang;
      btn.setAttribute('aria-pressed', String(active));
      const el = btn as HTMLButtonElement;
      el.style.background = active ? '#0369a1' : '#ffffff';
      el.style.borderColor = active ? '#0369a1' : '#cbd5e1';
      el.style.color = active ? '#ffffff' : '#334155';
      el.style.fontWeight = active ? '800' : '700';
    });
  }

  function renderWorkbench(): void {
    updateTabAndFilterStyles();

    if (activeTab === 'phrases') {
      const themes = ['All', ...Array.from(new Set(LANGUAGE_PHRASES.map((p) => p.theme)))];
      const q = searchQuery.trim().toLowerCase();
      const filtered = LANGUAGE_PHRASES.filter((p) => {
        if (selectedTheme !== 'All' && p.theme !== selectedTheme) return false;
        if (!q) return true;
        return (
          p.english.toLowerCase().includes(q) ||
          p.es.toLowerCase().includes(q) ||
          p.fr.toLowerCase().includes(q) ||
          p.la.toLowerCase().includes(q) ||
          p.theme.toLowerCase().includes(q)
        );
      });

      workbenchBody.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:1rem;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${themes
              .map((th) => {
                const active = th === selectedTheme;
                return `<button type="button" class="mfl-theme-btn" data-theme="${esc(th)}" aria-pressed="${active}" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:${active ? '800' : '700'}; cursor:pointer; border:1px solid ${active ? '#0369a1' : '#cbd5e1'}; background:${active ? '#e0f2fe' : '#ffffff'}; color:${active ? '#0369a1' : '#334155'};">${esc(th)}</button>`;
              })
              .join('')}
          </div>
          <input
            type="search"
            id="mfl-phrase-search"
            value="${esc(searchQuery)}"
            placeholder="Search phrases (e.g. water, hello, time)..."
            aria-label="Search everyday phrases"
            style="padding:7px 12px; border-radius:9px; border:1px solid #cbd5e1; font-size:0.84rem; min-width:240px; color:#0f172a; background:#f8fafc;"
          />
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:12px;">
          ${filtered
            .map((p) => {
              const showEs = selectedLang === 'all' || selectedLang === 'es';
              const showFr = selectedLang === 'all' || selectedLang === 'fr';
              const showLa = selectedLang === 'all' || selectedLang === 'la';
              return `
                <article style="border:1px solid #e2e8f0; border-radius:12px; padding:1rem; background:#f8fafc; display:flex; flex-direction:column; gap:8px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div>
                      <span style="display:inline-block; font-size:0.7rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0369a1; background:#e0f2fe; padding:2px 8px; border-radius:6px; margin-bottom:4px;">${esc(p.theme)}</span>
                      <h3 style="margin:0; font-size:0.98rem; font-weight:800; color:#0f172a;">"${esc(p.english)}"</h3>
                    </div>
                    <button type="button" class="mfl-load-phrase-btn" data-phrase-id="${esc(p.id)}" style="padding:5px 10px; border-radius:8px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                      ▶ Stage
                    </button>
                  </div>

                  <div style="display:flex; flex-direction:column; gap:6px;">
                    ${
                      showEs
                        ? `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🇪🇸 ${esc(p.es)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${esc(p.esPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.94" data-text="${esc(p.es)}" title="Hear Spanish" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.65" data-text="${esc(p.es)}" title="Hear Spanish slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`
                        : ''
                    }
                    ${
                      showFr
                        ? `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🇫🇷 ${esc(p.fr)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${esc(p.frPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.94" data-text="${esc(p.fr)}" title="Hear French" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.65" data-text="${esc(p.fr)}" title="Hear French slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`
                        : ''
                    }
                    ${
                      showLa
                        ? `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🏛️ ${esc(p.la)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${esc(p.laPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.88" data-text="${esc(p.la)}" title="Hear Latin" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.65" data-text="${esc(p.la)}" title="Hear Latin slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`
                        : ''
                    }
                  </div>
                  <p style="margin:2px 0 0; font-size:0.76rem; color:#475569; line-height:1.45;">
                    <strong style="color:#0f172a;">Note:</strong> ${esc(p.grammarNote)}
                  </p>
                </article>
              `;
            })
            .join('')}
        </div>
      `;

      workbenchBody.querySelectorAll('.mfl-theme-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedTheme = btn.getAttribute('data-theme') || 'All';
          renderWorkbench();
        });
      });
      const searchEl = workbenchBody.querySelector('#mfl-phrase-search') as HTMLInputElement | null;
      if (searchEl) {
        searchEl.addEventListener('input', () => {
          searchQuery = searchEl.value;
          const pos = searchEl.selectionStart || searchQuery.length;
          renderWorkbench();
          const nextSearch = workbenchBody.querySelector('#mfl-phrase-search') as HTMLInputElement | null;
          if (nextSearch) {
            nextSearch.focus();
            nextSearch.setSelectionRange(pos, pos);
          }
        });
      }
      workbenchBody.querySelectorAll('.mfl-load-phrase-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-phrase-id');
          const found = LANGUAGE_PHRASES.find((p) => p.id === pid);
          if (found) loadPhraseIntoPlayer(found);
        });
      });
    } else if (activeTab === 'phonics') {
      const filteredPhonemes = LANGUAGE_PHONEMES.filter(
        (p) => selectedLang === 'all' || p.lang === selectedLang
      );
      workbenchBody.innerHTML = `
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Tap any sound tile to hear native pronunciation alongside articulatory mouth tips and contrasts with English spelling.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(225px, 1fr)); gap:12px;">
          ${filteredPhonemes
            .map(
              (p) => `
              <div style="border:1px solid #e2e8f0; border-radius:12px; padding:0.95rem; background:#f8fafc; display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:1.35rem; font-weight:900; color:#0369a1;">${esc(p.grapheme)} <span style="font-size:0.85rem; color:#475569; font-weight:700;">${esc(p.ipa)}</span></span>
                  <span style="font-size:0.72rem; font-weight:800; color:#334155; background:#e2e8f0; padding:2px 7px; border-radius:6px;">${esc(p.flag)} ${esc(p.langName)}</span>
                </div>
                <div style="font-size:0.88rem; font-weight:800; color:#0f172a;">${esc(p.soundExample)}</div>
                <div style="font-size:0.76rem; color:#334155; line-height:1.4;"><strong>Mouth tip:</strong> ${esc(p.mouthTip)}</div>
                <div style="font-size:0.74rem; color:#475569; line-height:1.4;"><strong>vs. English:</strong> ${esc(p.englishContrast)}</div>
                <div style="display:flex; gap:6px; margin-top:4px;">
                  <button type="button" class="mfl-speak-btn" data-lang="${esc(p.lang)}" data-rate="0.92" data-text="${esc(p.audioText)}" style="flex:1; padding:6px 8px; border-radius:8px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.76rem; font-weight:800; cursor:pointer;">🔊 Hear</button>
                  <button type="button" class="mfl-speak-btn" data-lang="${esc(p.lang)}" data-rate="0.62" data-text="${esc(p.audioText)}" style="padding:6px 10px; border-radius:8px; border:1px solid #0f766e; background:#f0fdfa; color:#0f766e; font-size:0.76rem; font-weight:800; cursor:pointer;">🐢 Slow</button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    } else if (activeTab === 'verbs') {
      const allVerbs = [...VERB_CONJUGATIONS, ...IRREGULAR_VERBS].filter(
        (v) => selectedLang === 'all' || v.lang === selectedLang
      );
      workbenchBody.innerHTML = `
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Compare regular conjugation stems with essential irregular verbs (<em>ser</em> / <em>être</em> / <em>esse</em>). Click any form to hear it aloud, or send the verb straight to the 3-tense Player Wheel above.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:14px;">
          ${allVerbs
            .map(
              (v) => `
              <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:1.1rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                  <div>
                    <strong style="color:#0369a1; font-size:1.05rem;">${esc(v.flag)} ${esc(v.infinitive)}</strong>
                    <span style="font-size:0.82rem; color:#475569; font-weight:600;">(${esc(v.meaning)})</span>
                  </div>
                  <button type="button" class="mfl-load-verb-btn" data-lang="${esc(v.lang)}" data-inf="${esc(v.infinitive)}" style="padding:4px 10px; border-radius:7px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.74rem; font-weight:800; cursor:pointer;">
                    ▶ Open in Wheel
                  </button>
                </div>
                <div style="font-size:0.74rem; font-weight:700; color:#475569; margin-bottom:8px;">
                  ${esc(v.conjugationGroup)} &bull; Stem: <code>${esc(v.stem)}</code>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
                  ${v.forms
                    .map(
                      (f) => `
                      <button type="button" class="mfl-speak-btn" data-lang="${esc(v.lang)}" data-rate="0.9" data-text="${esc(f.fullWord)}" style="text-align:left; padding:6px 8px; border-radius:8px; border:1px solid #e2e8f0; background:#ffffff; cursor:pointer;">
                        <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${esc(f.fullWord)}</div>
                        <div style="font-size:0.72rem; color:#475569;">${esc(f.person)} · ${esc(f.english)}</div>
                      </button>
                    `
                    )
                    .join('')}
                </div>
                <p style="margin:0; font-size:0.76rem; color:#334155; background:#e0f2fe; padding:7px 9px; border-radius:8px; line-height:1.4;">
                  ${esc(v.proDropRule)}
                </p>
              </div>
            `
            )
            .join('')}
        </div>
      `;

      workbenchBody.querySelectorAll('.mfl-load-verb-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const l = (btn.getAttribute('data-lang') || 'es') as 'es' | 'fr' | 'la';
          const inf = btn.getAttribute('data-inf') || 'cantar';
          loadVerbIntoPlayer(l, inf);
        });
      });
    } else if (activeTab === 'etymology') {
      workbenchBody.innerHTML = `
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Over 60% of academic English vocabulary traces directly back to Latin roots shared with Spanish and French. Tap any branch to hear how the sound evolved across 2,000 years.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:14px;">
          ${ETYMOLOGY_COGNATES.map(
            (c) => `
            <article style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:1.05rem; display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div>
                  <span style="font-size:0.72rem; font-weight:800; color:#6d28d9; background:#f3e8ff; padding:2px 8px; border-radius:6px;">${esc(c.icon)} ${esc(c.category)}</span>
                  <h3 style="margin:5px 0 0; font-size:1.02rem; font-weight:900; color:#0f172a;">${esc(c.latinRoot)} <span style="font-size:0.82rem; font-weight:600; color:#475569;">(${esc(c.rootMeaning)})</span></h3>
                </div>
              </div>
              <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.88" data-text="${esc(c.latinWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #d8b4fe; background:#faf5ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#6b21a8;">🏛️ LATIN</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${esc(c.latinWord)}</div>
                </button>
                <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.92" data-text="${esc(c.spanishWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #bae6fd; background:#f0f9ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#0369a1;">🇪🇸 SPANISH</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${esc(c.spanishWord)}</div>
                </button>
                <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.92" data-text="${esc(c.frenchWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #bfdbfe; background:#eff6ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#1d4ed8;">🇫🇷 FRENCH</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${esc(c.frenchWord)}</div>
                </button>
              </div>
              <div style="font-size:0.78rem; color:#0f172a; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px;">
                <strong style="color:#0369a1;">English Academic Cognates:</strong> ${c.englishAcademicWords.map((w) => esc(w)).join(', ')}
              </div>
              <p style="margin:0; font-size:0.75rem; color:#475569; line-height:1.45;">${esc(c.historicalNote)}</p>
            </article>
          `
          ).join('')}
        </div>
      `;
    }

    // Bind universal speech buttons inside active tab
    workbenchBody.querySelectorAll('.mfl-speak-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-text') || '';
        const lang = btn.getAttribute('data-lang') || 'es';
        const rate = parseFloat(btn.getAttribute('data-rate') || '0.92') || 0.92;
        if (text) speakForeignText(text, lang, rate);
      });
    });
  }

  // Bind top shell mode buttons, workbench tabs, and language filter
  container.querySelectorAll('.mfl-stage-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePlayerMode = Number(btn.getAttribute('data-mode') || '0');
      sendVarsToPlayer({ studioMode: activePlayerMode });
      updateModeButtonStyles();
    });
  });

  container.querySelectorAll('.mfl-wb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = (btn.getAttribute('data-tab') as WorkbenchTab) || 'phrases';
      renderWorkbench();
    });
  });

  container.querySelectorAll('.mfl-lang-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedLang = (btn.getAttribute('data-lang') as LangFilter) || 'all';
      if (selectedLang === 'es' || selectedLang === 'fr' || selectedLang === 'la') {
        const langIdx = selectedLang === 'fr' ? 1 : selectedLang === 'la' ? 2 : 0;
        sendVarsToPlayer({ langIdx });
      }
      renderWorkbench();
    });
  });

  // Listen for iframe readiness + bind into Nano site control plane
  const onWindowMessage = (e: MessageEvent) => {
    if (!playerIframe || e.source !== playerIframe.contentWindow) return;
    const data = e.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'PLAYER_READY' || data.type === 'SCENE_LOADED') {
      playerReady = true;
      if (pendingVars) {
        const flush = pendingVars;
        pendingVars = null;
        sendVarsToPlayer(flush);
      }
    }
  };
  window.addEventListener('message', onWindowMessage);

  const unbindNano = bindEmbeddedPlayerAdapter({
    getIframe: () => playerIframe,
    getActivePreset: () => 'languages',
  });

  // Clean up listeners & Nano adapter when SPA unmounts this page
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => {
      if (!document.contains(container)) {
        window.removeEventListener('message', onWindowMessage);
        unbindNano();
        observer.disconnect();
      }
    });
    const hostRoot = document.getElementById('page-outlet') || document.body;
    if (hostRoot) observer.observe(hostRoot, { childList: true, subtree: true });
  }

  renderWorkbench();
  return container;
}
