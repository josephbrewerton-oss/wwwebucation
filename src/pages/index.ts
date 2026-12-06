import { getBaseUrl } from '../utils/url';
import { PRESET_OPTIONS, ScenePresetOption } from '../data/player/generatedScenes';
import {
  getSiteConfig,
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

  // 1. Derive live pre-loaded + external HTTPS repo cartridges from compiled manifest + siteConfig
  const playableCore = PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore);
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
    return allCartridges.filter((c) => c.pack === pack);
  }

  function buildStageIframeUrl(cartridge: CartridgeRoute | undefined, fallbackId: string): string {
    if (cartridge?.externalUrl) {
      return `${base}player.html?url=${encodeURIComponent(cartridge.externalUrl)}`;
    }
    return `${base}player.html?preset=${encodeURIComponent(fallbackId)}`;
  }

  function buildFullPlayerUrl(cartridge: CartridgeRoute | undefined, fallbackId: string): string {
    if (cartridge?.externalUrl) {
      return `${base}player?src=${encodeURIComponent(cartridge.externalUrl)}`;
    }
    return `${base}player?preset=${encodeURIComponent(fallbackId)}`;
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
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 280px;">
          </select>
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
      <div style="border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${esc(buildStageIframeUrl(activeCartridge, activePreset))}"
          loading="lazy"
          style="width: 100%; height: 500px; border: none; display: block;"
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

  // 3. Interactive Stage & Pack Filter Wiring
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

  // 5. Hydrate featured stage iframe during idle window so initial paint finishes uncongested
  let unbindHomeNano: (() => void) | null = null;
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
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback(mountFeaturedStage, { timeout: 1800 });
  } else {
    setTimeout(mountFeaturedStage, 600);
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
