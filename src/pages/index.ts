import { getBaseUrl } from '../utils/url';
import { PRESET_OPTIONS, ScenePresetOption } from '../data/player/generatedScenes';
import {
  getSiteConfig,
  getCartridgeCatalogManifest,
  getExternalCatalogScenes,
  interpolateTemplate,
} from '../services/siteConfigStore';

type PackFilterId = 'featured' | 'stem' | 'literacy' | 'catholic' | 'external' | string;

interface CartridgeRoute {
  id: string;
  title: string;
  mount: string;
  subject: string;
  section: string;
  pack: PackFilterId;
  externalUrl?: string;
}

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function classifyPack(scene: ScenePresetOption & { externalUrl?: string }): PackFilterId {
  if (scene.externalUrl) return 'external';
  const sec = (scene.section || '').toLowerCase();
  if (sec.includes('catholic') || sec.includes('liturgy') || sec.includes('sacrament')) {
    return 'catholic';
  }
  if (sec.includes('english') || sec.includes('phonics') || sec.includes('language')) {
    return 'literacy';
  }
  return 'stem';
}

export function renderHomePage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'home-landing-stage';

  const cfg = getSiteConfig();
  const home = cfg.home;
  const externalScenes = getExternalCatalogScenes();

  // 1. Derive live pre-loaded + runtime manifest + external HTTPS repo cartridges
  const builtInIds = new Set(PRESET_OPTIONS.map((p) => p.id));
  const runtimeCatalogExtras: ScenePresetOption[] = (getCartridgeCatalogManifest().cartridges || [])
    .filter((c) => c && c.id && !builtInIds.has(c.id) && c.type !== 'Data')
    .map((c) => ({
      id: c.id,
      base: c.id,
      type: (c.type as ScenePresetOption['type']) || 'Sim',
      kind: 'lab',
      isPlayableScene: true,
      label: c.title || c.id,
      stage: c.stage || 'CURRICULUM',
      subject: c.subject || c.category || 'Science',
      section: c.section || 'Curriculum Cartridges',
      mount: c.mount,
      isCore: true,
      tier: c.tier || 'core',
    }));
  const playableCore = [...runtimeCatalogExtras, ...PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore)];
  const combinedScenes: Array<ScenePresetOption & { externalUrl?: string }> = [
    ...externalScenes,
    ...playableCore,
  ];

  const allCartridges: CartridgeRoute[] = combinedScenes.map((p) => ({
    id: p.id,
    title: p.label,
    mount: p.mount || `/curriculum/${p.id}`,
    subject: p.subject || 'Curriculum',
    section: p.section || 'Curriculum Cartridges',
    pack: classifyPack(p),
    externalUrl: p.externalUrl,
  }));

  const featuredIds = home.stage.featuredIds || [];
  const featuredRank = new Map<string, number>(featuredIds.map((id, idx) => [id, idx]));
  const featuredSet = new Set(featuredIds);
  const featuredList = [
    ...externalScenes
      .map((ext) => allCartridges.find((c) => c.id === ext.id))
      .filter((c): c is CartridgeRoute => Boolean(c)),
    ...featuredIds
      .map((id) => allCartridges.find((c) => c.id === id))
      .filter((c): c is CartridgeRoute => Boolean(c)),
    ...allCartridges.filter((c) => !featuredSet.has(c.id) && !c.externalUrl),
  ];

  const totalPlayable = allCartridges.length;
  const stemCount = allCartridges.filter((c) => c.pack === 'stem').length;
  const literacyCount = allCartridges.filter((c) => c.pack === 'literacy').length;
  const catholicCount = allCartridges.filter((c) => c.pack === 'catholic').length;
  const externalCount = externalScenes.length;

  const templateVars = { totalPlayable, stemCount, literacyCount, catholicCount, externalCount };

  const packTabs = [
    ...(externalCount > 0 ? [{ id: 'external', labelTemplate: `External Repo ({externalCount})` }] : []),
    ...(home.stage.packTabs || [{ id: 'featured', labelTemplate: 'Featured Mix' }]),
  ];

  let activePack: PackFilterId = externalCount > 0 ? 'external' : (packTabs[0]?.id || 'featured');
  let activeCartridge: CartridgeRoute | undefined =
    (activePack === 'external' ? allCartridges.find((c) => c.pack === 'external') : featuredList[0]) ||
    allCartridges[0];
  let activePreset = activeCartridge?.id || 'welcome';

  function getFilteredCartridges(pack: PackFilterId): CartridgeRoute[] {
    if (pack === 'featured') return featuredList.slice(0, 12);
    return allCartridges
      .filter((c) => c.pack === pack)
      .sort((a, b) => {
        const ra = featuredRank.has(a.id) ? featuredRank.get(a.id)! : 9999;
        const rb = featuredRank.has(b.id) ? featuredRank.get(b.id)! : 9999;
        return ra - rb;
      });
  }

  function buildStageIframeUrl(cartridge: CartridgeRoute | undefined, fallbackId: string): string {
    if (cartridge?.externalUrl) {
      return `${base}player.html?url=${encodeURIComponent(cartridge.externalUrl)}`;
    }
    return `${base}player.html?preset=${encodeURIComponent(fallbackId)}`;
  }

  function buildFullPlayerUrl(cartridge: CartridgeRoute | undefined, fallbackId: string): string {
    if (cartridge?.externalUrl) {
      return `${base}media-player?src=${encodeURIComponent(cartridge.externalUrl)}`;
    }
    return `${base}media-player?preset=${encodeURIComponent(fallbackId)}`;
  }

  const ctaClassFor = (variant: string) =>
    variant === 'primary' ? 'home-btn-primary' : variant === 'dark' ? 'home-btn-dark' : 'home-btn-outline';

  // 2. Declarative Homepage Layout Driven by static/manifests/site-config.json
  container.innerHTML = `
    <!-- 1. Engine-First Hero -->
    <header class="home-hero">
      <div class="home-kicker">
        ${(home.kickerItems || []).map((k) => `<span>${esc(k)}</span>`).join('<span aria-hidden="true">&middot;</span>')}
      </div>

      <h1>${esc(home.heroHeadline)}</h1>

      <p class="home-hero-lead">
        ${esc(interpolateTemplate(home.heroLeadTemplate, templateVars))}
      </p>

      <div class="home-cta-row">
        ${(home.heroCtas || []).map((cta) => `
          <a href="${base}${esc(cta.path)}" class="${ctaClassFor(cta.variant)}">${esc(cta.label)}</a>
        `).join('')}
      </div>

      ${(home.heroSecondaryLinks || []).length > 0 ? `
        <div class="home-secondary-links">
          ${home.heroSecondaryLinks.map((link) => `
            <a href="${link.isAnchor ? esc(link.href || '#') : `${base}${esc(link.path || '')}`}">${esc(interpolateTemplate(link.label, templateVars))}</a>
          `).join('')}
        </div>
      ` : ''}
    </header>

    <!-- 1b. Student Quick-Start Doorway (Pick Your Age / Key Stage) -->
    ${home.studentPathways && (home.studentPathways.stages || []).length > 0 ? `
    <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
      <div class="home-student-head">
        <div>
          <div class="home-student-eyebrow">${esc(home.studentPathways.eyebrow)}</div>
          <h2 id="heading-student-quickstart">${esc(home.studentPathways.heading)}</h2>
        </div>
        <a href="${base}${esc(home.studentPathways.profilePath)}" class="home-card-link">${esc(home.studentPathways.profileLabel)}</a>
      </div>

      <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
        ${home.studentPathways.stages.map((st, i) => `
          <button type="button" class="home-student-tab" data-stage-idx="${i}" aria-pressed="${String(i === 1)}">
            <strong>${esc(st.label)}</strong>
            <span>${esc(st.ageRange)}</span>
          </button>
        `).join('')}
      </div>

      <div id="home-student-panel" class="home-student-panel"></div>
    </section>
    ` : ''}

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            ${esc(interpolateTemplate(home.stage.subtitleTemplate, templateVars))}
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">${esc(home.stage.title)}</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 260px;">
          </select>
          <a href="${base}media-player?tool=create" style="padding: 8px 13px; font-size: 0.82rem; background: #0369a1; color: #ffffff; border: 1px solid #38bdf8; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            + Build a Lab
          </a>
          <a id="open-full-activity" href="${esc(buildFullPlayerUrl(activeCartridge, activePreset))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        ${packTabs.map((tab) => `
          <button type="button" class="home-pack-tab" data-pack="${esc(tab.id)}" aria-pressed="${String(tab.id === activePack)}">${esc(interpolateTemplate(tab.labelTemplate, templateVars))}</button>
        `).join('')}
      </div>

      <!-- Quick Cartridge Selector Buttons -->
      <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

      <!-- Live Pure-SVG Stage -->
      <div style="position: relative; border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <div id="stage-loading-banner" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 0.9rem; font-weight: 600; pointer-events: none; z-index: 1;">
          Loading interactive vector cartridge...
        </div>
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${esc(buildStageIframeUrl(activeCartridge, activePreset))}"
          style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: block; background: transparent;"
          title="Live AST Vector Player Stage">
        </iframe>
      </div>
    </section>

    <!-- 3. How Cartridges Are Created -->
    ${(home.howItWorks.cards || []).length > 0 || (home.howItWorks.proofStrip || []).length > 0 ? `
    <section class="home-section" aria-labelledby="heading-how-it-works">
      <div class="home-section-head">
        <div>
          <h2 id="heading-how-it-works">${esc(home.howItWorks.heading)}</h2>
          <p>${esc(home.howItWorks.subheading)}</p>
        </div>
      </div>

      <div class="home-grid-3">
        ${(home.howItWorks.cards || []).map((card) => `
          <article class="home-card">
            <div>
              <div class="home-card-index">${esc(card.index)}</div>
              <h3>${esc(card.title)}</h3>
              <p>${esc(card.body)}</p>
            </div>
            <a href="${base}${esc(card.linkPath)}" class="home-card-link">${esc(card.linkLabel)}</a>
          </article>
        `).join('')}
      </div>

      ${(home.howItWorks.proofStrip || []).length > 0 ? `
      <div class="home-proof-strip" aria-label="Measured engine footprint">
        ${home.howItWorks.proofStrip.map((cell) => `
          <div class="home-proof-cell">
            <span class="home-proof-value">${esc(cell.value)}</span>
            <span class="home-proof-label">${esc(cell.label)}</span>
          </div>
        `).join('')}
      </div>
      ` : ''}
    </section>
    ` : ''}

    <!-- 3b. Open Cartridge Engine vs Typical Cloud EdTech -->
    ${home.comparison && (home.comparison.rows || []).length > 0 ? `
    <section class="home-section" aria-labelledby="heading-comparison">
      <div class="home-section-head">
        <div>
          <h2 id="heading-comparison">${esc(home.comparison.heading)}</h2>
          <p>${esc(home.comparison.subheading)}</p>
        </div>
      </div>

      <div class="home-compare-wrap">
        <table class="home-compare-table">
          <thead>
            <tr>
              <th scope="col">Capability</th>
              <th scope="col">${esc(home.comparison.otherColumnLabel)}</th>
              <th scope="col" class="home-compare-ours-head">${esc(home.comparison.thisColumnLabel)}</th>
            </tr>
          </thead>
          <tbody>
            ${home.comparison.rows.map((row) => `
              <tr>
                <th scope="row">${esc(row.aspect)}</th>
                <td class="home-compare-other">${esc(row.other)}</td>
                <td class="home-compare-ours">${esc(row.ours)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
    ` : ''}

    <!-- 4. Pre-Loaded Curriculum Packs -->
    ${(home.installedPacks.cards || []).length > 0 ? `
    <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
      <div class="home-section-head">
        <div>
          <h2 id="heading-installed-packs">${esc(home.installedPacks.heading)}</h2>
          <p>${esc(interpolateTemplate(home.installedPacks.subheading, templateVars))}</p>
        </div>
        ${home.installedPacks.actionLabel ? `<a href="${base}${esc(home.installedPacks.actionPath)}" class="home-card-link">${esc(home.installedPacks.actionLabel)}</a>` : ''}
      </div>

      <div class="home-grid-3">
        ${home.installedPacks.cards.map((pack) => `
          <article class="home-card">
            <div>
              <div class="home-card-meta">${esc(interpolateTemplate(pack.metaTemplate, templateVars))}</div>
              <h3>${esc(pack.title)}</h3>
              <p>${esc(pack.body)}</p>
            </div>
            <div>
              <a href="${base}${esc(pack.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${esc(pack.primaryLabel)}</a>
              ${(pack.sublinks || []).length > 0 ? `
                <div class="home-sublinks">
                  ${pack.sublinks.map((sl) => `<a href="${base}${esc(sl.path)}">${esc(sl.label)}</a>`).join('')}
                </div>
              ` : ''}
            </div>
          </article>
        `).join('')}
      </div>
    </section>
    ` : ''}

    <!-- 5. Open Access & Safeguarding Guarantees -->
    ${(home.trustBand || []).length > 0 ? `
    <section class="home-trust-band" aria-label="Platform guarantees">
      ${home.trustBand.map((item) => `
        <div>
          <h3>${esc(item.heading)}</h3>
          <p>${esc(interpolateTemplate(item.body, templateVars))}</p>
        </div>
      `).join('')}
    </section>
    ` : ''}
  `;

  // 3. Interactive Student Quick-Start & Stage Pack Filter Wiring
  const studentStages = home.studentPathways?.stages || [];
  const studentPanel = container.querySelector<HTMLElement>('#home-student-panel');
  const studentTabButtons = container.querySelectorAll<HTMLButtonElement>('.home-student-tab');

  function renderStudentStage(idx: number) {
    const st = studentStages[idx] || studentStages[0];
    if (!st || !studentPanel) return;
    studentTabButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.stageIdx) === idx));
    });
    studentPanel.innerHTML = `
      <p class="home-student-summary">${esc(st.summary)}</p>
      <div class="home-student-actions">
        ${(st.actions || []).map((act) => `
          <a href="${base}${esc(act.path)}" class="${act.primary ? 'home-btn-primary' : 'home-btn-outline'}">${esc(act.label)} &rarr;</a>
        `).join('')}
      </div>
    `;
  }

  if (studentStages.length > 0) {
    const defaultStageIdx = studentStages.length > 1 ? 1 : 0;
    renderStudentStage(defaultStageIdx);
    studentTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.stageIdx || 0);
        renderStudentStage(Number.isFinite(idx) ? idx : 0);
      });
    });
  }

  const iframe = container.querySelector<HTMLIFrameElement>('#stage-viewport');
  const select = container.querySelector<HTMLSelectElement>('#sim-selector');
  const pillNav = container.querySelector<HTMLElement>('#sim-pill-nav');
  const openFullLink = container.querySelector<HTMLAnchorElement>('#open-full-activity');
  const packTabButtons = container.querySelectorAll<HTMLButtonElement>('.home-pack-tab');

  function updateActivePreset(id: string) {
    const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    activePreset = cleanId;
    activeCartridge = allCartridges.find((c) => c.id === cleanId);
    if (iframe) iframe.src = buildStageIframeUrl(activeCartridge, cleanId);
    if (select) select.value = cleanId;
    if (openFullLink) openFullLink.href = buildFullPlayerUrl(activeCartridge, cleanId);

    pillNav?.querySelectorAll<HTMLButtonElement>('.home-sim-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.id === cleanId));
    });
  }

  function renderSelectors(autoLoadFirst = false) {
    if (!select || !pillNav) return;
    const list = getFilteredCartridges(activePack);
    if (list.length > 0 && !list.some((c) => c.id === activePreset)) {
      activeCartridge = list[0];
      activePreset = list[0].id;
      if (autoLoadFirst) {
        if (iframe) iframe.src = buildStageIframeUrl(activeCartridge, activePreset);
        if (openFullLink) openFullLink.href = buildFullPlayerUrl(activeCartridge, activePreset);
      }
    }

    select.replaceChildren();
    for (const c of list) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.title} (${c.subject})`;
      if (c.id === activePreset) opt.selected = true;
      select.appendChild(opt);
    }

    pillNav.replaceChildren();
    for (const c of list.slice(0, 10)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'home-sim-btn';
      btn.dataset.id = c.id;
      btn.setAttribute('aria-pressed', String(c.id === activePreset));
      btn.textContent = c.title.split(':')[0];
      btn.onclick = () => updateActivePreset(c.id);
      pillNav.appendChild(btn);
    }
  }

  packTabButtons.forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const nextPack = (tabBtn.dataset.pack as PackFilterId) || 'featured';
      activePack = nextPack;
      packTabButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === tabBtn)));
      renderSelectors(true);
    });
  });

  select?.addEventListener('change', (e) => {
    updateActivePreset((e.target as HTMLSelectElement).value);
  });

  // 4. Populate initial selectors from canonical compiled + external manifest
  renderSelectors(false);

  // 5. Hydrate featured stage iframe promptly on next frame so initial paint finishes uncongested without stalling
  let unbindHomeNano: (() => void) | null = null;
  const stageLoadingBanner = container.querySelector<HTMLElement>('#stage-loading-banner');
  iframe?.addEventListener('load', () => {
    if (stageLoadingBanner && iframe.getAttribute('src') !== 'about:blank') {
      stageLoadingBanner.style.display = 'none';
    }
  });
  const mountFeaturedStage = () => {
    if (!iframe || !iframe.isConnected) return;
    if (iframe.getAttribute('src') === 'about:blank') {
      iframe.src = buildStageIframeUrl(activeCartridge, activePreset);
    }
    void import('../engine/nanoSiteManager')
      .then(({ bindEmbeddedPlayerAdapter }) => {
        if (!container.isConnected) return;
        unbindHomeNano = bindEmbeddedPlayerAdapter({
          getIframe: () => iframe,
          getActivePreset: () => activePreset,
          onLoadPreset: (presetId: string) => updateActivePreset(presetId),
        });
      })
      .catch(() => {});
  };
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      setTimeout(mountFeaturedStage, 60);
    });
  } else {
    setTimeout(mountFeaturedStage, 120);
  }

  if (typeof MutationObserver !== 'undefined') {
    const cleanupObserver = new MutationObserver(() => {
      if (!document.body.contains(container)) {
        if (unbindHomeNano) {
          unbindHomeNano();
          unbindHomeNano = null;
        }
        cleanupObserver.disconnect();
      }
    });
    cleanupObserver.observe(document.body, { childList: true, subtree: true });
  }

  return container;
}

export default renderHomePage;
