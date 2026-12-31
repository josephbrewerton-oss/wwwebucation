// src/pages/catholic/LatinPrayersChapel.ts
// St Joseph's Catholic Life & Faith Sanctuary
// Player-First Latin Mass Prayers Chapel (Embedded AST Illuminated Codex + Searchable Index)

import { LATIN_PRAYERS_DATA, LatinPrayerItem } from '../../data/catholic';
import { broadcastBslSpeech } from '../../../bsl/store/bslGlobalStore';
import { bindEmbeddedPlayerAdapter } from '../../../../engine/nanoSiteManager';
import { getBaseUrl } from '../../../../utils/url';

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type PrayerCategory = 'All' | 'Ordinary of the Mass' | 'Universal Prayers' | 'Thanksgiving & Adoration';

export function renderLatinPrayersChapel(baseArg?: string): HTMLElement {
  const base = baseArg || getBaseUrl();
  const container = document.createElement('div');
  container.className = 'latin-mass-prayers-chapel';

  let activeCategory: PrayerCategory = 'All';
  let searchQuery = '';
  let activePrayerIndex = 1; // 1-based folio index matching latin-mass-prayers.ast
  let playerReady = false;
  let pendingPrayerIndex: number | null = null;
  let copiedPrayerId: string | null = null;
  let copyResetTimer: number | null = null;

  const iframeId = 'latin-prayers-player-iframe';

  function getIframe(): HTMLIFrameElement | null {
    return container.querySelector<HTMLIFrameElement>(`#${iframeId}`);
  }

  function postPrayerToPlayer(folioIndex: number) {
    const clamped = Math.max(1, Math.min(LATIN_PRAYERS_DATA.length, Math.round(folioIndex)));
    activePrayerIndex = clamped;
    const iframe = getIframe();
    if (iframe && iframe.contentWindow && playerReady) {
      iframe.contentWindow.postMessage(
        { type: 'SET_VAR', name: 'prayerIndex', value: clamped },
        window.location.origin
      );
      pendingPrayerIndex = null;
    } else {
      pendingPrayerIndex = clamped;
    }
  }

  // Forward speech & subtitle updates from the embedded chapel player to the global BSL interpreter
  const onPlayerMessage = (ev: MessageEvent) => {
    const iframe = getIframe();
    if (!iframe || ev.source !== iframe.contentWindow) return;
    const data = ev.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'PLAYER_READY') {
      playerReady = true;
      if (pendingPrayerIndex !== null) {
        postPrayerToPlayer(pendingPrayerIndex);
      }
      return;
    }

    if (data.type === 'SPEECH_START' && typeof data.text === 'string') {
      broadcastBslSpeech({ subtitle: data.text, isSpeaking: true });
    } else if (data.type === 'SUBTITLE_UPDATE' && typeof data.text === 'string') {
      broadcastBslSpeech({ subtitle: data.text });
    } else if (data.type === 'SPEECH_END') {
      broadcastBslSpeech({ isSpeaking: false });
    }
  };

  window.addEventListener('message', onPlayerMessage);

  const unbindNano = bindEmbeddedPlayerAdapter({
    getIframe: () => getIframe(),
    getActivePreset: () => 'latin-mass-prayers',
  });

  // Clean up listener and Nano adapter automatically if element is unmounted from DOM
  const cleanupObserver = new MutationObserver(() => {
    if (!document.body.contains(container)) {
      window.removeEventListener('message', onPlayerMessage);
      unbindNano();
      if (copyResetTimer !== null) window.clearTimeout(copyResetTimer);
      cleanupObserver.disconnect();
    }
  });
  cleanupObserver.observe(document.body, { childList: true, subtree: true });

  function filterPrayers(): Array<{ prayer: LatinPrayerItem; folio: number }> {
    const q = searchQuery.toLowerCase().trim();
    const results: Array<{ prayer: LatinPrayerItem; folio: number }> = [];
    LATIN_PRAYERS_DATA.forEach((p, idx) => {
      const matchCat = activeCategory === 'All' || p.category === activeCategory;
      const matchQuery =
        !q ||
        p.titleLatin.toLowerCase().includes(q) ||
        p.titleEnglish.toLowerCase().includes(q) ||
        p.liturgicalMoment.toLowerCase().includes(q) ||
        p.verses.some(
          (v) =>
            v.latin.toLowerCase().includes(q) ||
            v.english.toLowerCase().includes(q) ||
            v.phonetic.toLowerCase().includes(q)
        );
      if (matchCat && matchQuery) {
        results.push({ prayer: p, folio: idx + 1 });
      }
    });
    return results;
  }

  function formatPlainText(p: LatinPrayerItem): string {
    const verses = p.verses
      .map((v) => `${v.latin}\n${v.english}\n(${v.phonetic})`)
      .join('\n\n');
    return `${p.titleLatin} — ${p.titleEnglish}\n${p.category} · ${p.liturgicalMoment}\n\n${verses}`;
  }

  // Mount static shell + embedded iframe ONCE so filtering/searching never reloads the player
  container.innerHTML = `
    <section style="margin-bottom:2rem;">
      <!-- Clean Header -->
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:14px; margin-bottom:1.1rem;">
        <div>
          <div style="font-size:0.78rem; font-weight:700; color:#a16207; letter-spacing:0.04em; margin-bottom:4px;">
            Lingua Latina &middot; 15 Sacred Prayers &middot; Illuminated AST Codex
          </div>
          <h2 style="font-size:1.75rem; font-weight:800; color:#0f172a; margin:0; letter-spacing:-0.02em; text-wrap:balance;">
            Latin Mass Prayers Chapel
          </h2>
          <p style="font-size:0.92rem; color:#475569; margin:6px 0 0; max-width:720px; line-height:1.55;">
            Explore all 15 prayers of the Roman Rite inside the interactive player with Gregorian chant notation, Ecclesiastical Latin &amp; English recitation, phonetic guides, BSL signing, smartboard ink, and printable prayer booklets.
          </p>
        </div>

        <a
          href="${escapeHtml(base)}player?preset=latin-mass-prayers"
          style="display:inline-flex; align-items:center; gap:6px; padding:9px 16px; border-radius:8px; background:#0f172a; color:#fef3c7; text-decoration:none; font-weight:700; font-size:0.84rem; white-space:nowrap; flex-shrink:0; border:1px solid #334155;">
          Open Fullscreen Studio &rarr;
        </a>
      </div>

      <!-- Primary Focal Anchor: Embedded AST Vector Player -->
      <div style="background:#0c0a09; border-radius:14px; border:1px solid #292524; overflow:hidden; box-shadow:0 12px 32px rgba(15,23,42,0.18); margin-bottom:1.75rem;">
        <iframe
          id="${iframeId}"
          src="${escapeHtml(base)}player.html?preset=latin-mass-prayers"
          style="width:100%; height:560px; border:none; display:block;"
          title="Latin Mass Prayers Illuminated Codex Player">
        </iframe>
      </div>

      <!-- Searchable Prayer Index & Quick-Jump Directory -->
      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem 1.35rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding-bottom:1rem; margin-bottom:1rem; border-bottom:1px solid #e2e8f0;">
          <div>
            <h3 style="font-size:1.08rem; font-weight:800; color:#0f172a; margin:0;">
              Prayer Directory &amp; Quick Jump
            </h3>
            <div style="font-size:0.8rem; color:#64748b; margin-top:2px;">
              Select any prayer below to open its folio directly in the player above, or search Latin and English text.
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div id="latin-cat-tabs" role="tablist" aria-label="Filter prayers by liturgical category" style="display:inline-flex; align-items:center; gap:4px; padding:4px; background:#f1f5f9; border-radius:8px; flex-wrap:wrap;">
              ${(['All', 'Ordinary of the Mass', 'Universal Prayers', 'Thanksgiving & Adoration'] as const)
                .map(
                  (cat) => `
                <button
                  type="button"
                  role="tab"
                  class="btn-latin-cat"
                  data-cat="${escapeHtml(cat)}"
                  style="padding:6px 11px; border-radius:6px; font-size:0.78rem; font-weight:700; cursor:pointer; border:none; white-space:nowrap; transition:background 0.15s ease, color 0.15s ease;">
                  ${cat === 'All' ? `All (${LATIN_PRAYERS_DATA.length})` : escapeHtml(cat)}
                </button>`
                )
                .join('')}
            </div>

            <input
              type="search"
              id="latin-search-input"
              placeholder="Search Latin, English, or phonetics..."
              aria-label="Search Latin prayers"
              style="background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; border-radius:8px; padding:7px 12px; font-size:0.82rem; width:240px; outline:none;" />
          </div>
        </div>

        <div id="latin-directory-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(310px, 1fr)); gap:0.75rem;"></div>
      </div>

      <!-- Quiet Conciliar Note -->
      <div style="margin-top:1.75rem; padding-top:1.25rem; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:12px;">
        <div style="max-width:820px;">
          <div style="font-size:0.86rem; font-weight:700; color:#0f172a; margin-bottom:4px;">
            Sacrosanctum Concilium &sect;36 &amp; &sect;116
          </div>
          <p style="font-size:0.84rem; color:#475569; line-height:1.55; margin:0;">
            <em>&ldquo;Particular law remaining in force, the use of the Latin language is to be preserved in the Latin rites.&rdquo;</em> The Church cherishes Latin and Gregorian chant as a shared, timeless voice uniting Catholics across every culture and century.
          </p>
        </div>
        <div style="font-size:0.78rem; color:#64748b; white-space:nowrap;">
          Keys inside player: &larr;/&rarr; Folios &middot; L Latin &middot; E English &middot; N Notes
        </div>
      </div>
    </section>
  `;

  function updateCategoryButtons() {
    container.querySelectorAll<HTMLButtonElement>('.btn-latin-cat').forEach((btn) => {
      const isActive = btn.getAttribute('data-cat') === activeCategory;
      btn.setAttribute('aria-selected', String(isActive));
      btn.style.background = isActive ? '#ffffff' : 'transparent';
      btn.style.color = isActive ? '#0f172a' : '#475569';
      btn.style.boxShadow = isActive ? '0 1px 2px rgba(15,23,42,0.08)' : 'none';
    });
  }

  function renderDirectory() {
    updateCategoryButtons();
    const grid = container.querySelector<HTMLElement>('#latin-directory-grid');
    if (!grid) return;

    const matches = filterPrayers();
    if (matches.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1 / -1; text-align:center; padding:2.25rem 1rem; color:#64748b; font-size:0.88rem;">
          No prayers match &ldquo;${escapeHtml(searchQuery)}&rdquo; in this category.
        </div>
      `;
      return;
    }

    grid.innerHTML = matches
      .map(({ prayer: p, folio }) => {
        const isCurrent = folio === activePrayerIndex;
        const isCopied = copiedPrayerId === p.id;
        const opening = p.verses[0]?.latin || '';
        const folioLabel = String(folio).padStart(2, '0');

        return `
          <div
            class="latin-prayer-row"
            data-folio="${folio}"
            style="display:flex; flex-direction:column; justify-content:space-between; gap:8px; padding:0.9rem 1rem; border-radius:10px; border:1px solid ${isCurrent ? '#ca8a04' : '#e2e8f0'}; background:${isCurrent ? '#fefce8' : '#ffffff'}; transition:border-color 0.15s ease, background 0.15s ease;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px;">
                <button
                  type="button"
                  class="btn-open-folio"
                  data-folio="${folio}"
                  style="background:none; border:none; padding:0; text-align:left; cursor:pointer; display:flex; align-items:baseline; gap:8px; min-width:0;">
                  <span style="font-variant-numeric:tabular-nums; font-size:0.78rem; font-weight:700; color:${isCurrent ? '#a16207' : '#94a3b8'}; flex-shrink:0;">
                    ${folioLabel}
                  </span>
                  <span style="font-size:1rem; font-weight:800; color:#0f172a; font-family:Georgia, serif; line-height:1.25;">
                    ${escapeHtml(p.titleLatin)}
                  </span>
                </button>
                <span style="font-size:0.72rem; font-weight:700; color:${isCurrent ? '#a16207' : '#64748b'}; white-space:nowrap; flex-shrink:0;">
                  ${isCurrent ? 'In Player' : `${p.verses.length} ${p.verses.length === 1 ? 'verse' : 'verses'}`}
                </span>
              </div>

              <div style="font-size:0.78rem; color:#475569; margin-top:3px; padding-left:24px;">
                ${escapeHtml(p.titleEnglish)} <span aria-hidden="true">&middot;</span> <span style="color:#64748b;">${escapeHtml(p.category)}</span>
              </div>

              <div style="font-size:0.8rem; color:#334155; font-style:italic; font-family:Georgia, serif; margin-top:6px; padding-left:24px; line-height:1.4;">
                &ldquo;${escapeHtml(opening)}&rdquo;
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-left:24px; padding-top:6px; border-top:1px solid ${isCurrent ? 'rgba(202,138,4,0.2)' : '#f1f5f9'};">
              <button
                type="button"
                class="btn-open-folio"
                data-folio="${folio}"
                style="padding:5px 10px; border-radius:6px; border:1px solid ${isCurrent ? '#ca8a04' : '#cbd5e1'}; background:${isCurrent ? '#ca8a04' : '#f8fafc'}; color:${isCurrent ? '#ffffff' : '#0f172a'}; font-size:0.75rem; font-weight:700; cursor:pointer; white-space:nowrap;">
                ${isCurrent ? 'Viewing Folio' : 'Open in Lumina'}
              </button>

              <button
                type="button"
                class="btn-copy-prayer"
                data-id="${escapeHtml(p.id)}"
                style="padding:5px 9px; border-radius:6px; border:1px solid transparent; background:transparent; color:${isCopied ? '#15803d' : '#64748b'}; font-size:0.74rem; font-weight:600; cursor:pointer; white-space:nowrap;">
                ${isCopied ? 'Copied' : 'Copy text'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    grid.querySelectorAll<HTMLButtonElement>('.btn-open-folio').forEach((btn) => {
      btn.addEventListener('click', () => {
        const folio = Number(btn.getAttribute('data-folio') || '1');
        if (Number.isFinite(folio)) {
          postPrayerToPlayer(folio);
          renderDirectory();
          const iframe = getIframe();
          if (iframe) {
            requestAnimationFrame(() => {
              iframe.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
        }
      });
    });

    grid.querySelectorAll<HTMLButtonElement>('.btn-copy-prayer').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const prayer = LATIN_PRAYERS_DATA.find((item) => item.id === id);
        if (!prayer || !navigator.clipboard) return;
        navigator.clipboard
          .writeText(formatPlainText(prayer))
          .then(() => {
            copiedPrayerId = prayer.id;
            renderDirectory();
            if (copyResetTimer !== null) window.clearTimeout(copyResetTimer);
            copyResetTimer = window.setTimeout(() => {
              copiedPrayerId = null;
              renderDirectory();
            }, 1800);
          })
          .catch(() => {});
      });
    });
  }

  // Bind category tabs & search input once
  container.querySelectorAll<HTMLButtonElement>('.btn-latin-cat').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-cat') as PrayerCategory | null;
      if (cat) {
        activeCategory = cat;
        renderDirectory();
      }
    });
  });

  const searchInput = container.querySelector<HTMLInputElement>('#latin-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderDirectory();
    });
  }

  renderDirectory();
  return container;
}
