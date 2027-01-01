import '../../css/home.css';
import { getBaseUrl } from '../../utils/url';
import { PRESET_OPTIONS, ScenePresetOption } from '../../surfaces/player/data/generatedScenes';
import {
  getSiteConfig,
  getExternalCatalogScenes,
  getActiveSiteSkin,
  switchSiteConfigSkin,
  subscribeSiteConfig,
  interpolateTemplate,
} from '../../services/siteConfigStore';
import {
  getBslEnabled,
  setBslEnabled,
  toggleBsl,
  subscribeBsl,
  broadcastBslSpeech,
} from '../../surfaces/bsl/store/bslGlobalStore';

type PackFilterId = 'featured' | 'stem' | 'literacy' | 'catholic' | 'external' | string;

interface CartridgeRoute {
  id: string;
  base: string;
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

  let unbindHomeNano: (() => void) | null = null;
  let unsubBsl: (() => void) | null = null;
  let pendingBslTimer: number | null = null;

  function clearViewListeners() {
    if (unbindHomeNano) {
      unbindHomeNano();
      unbindHomeNano = null;
    }
    if (unsubBsl) {
      unsubBsl();
      unsubBsl = null;
    }
    if (pendingBslTimer !== null) {
      clearTimeout(pendingBslTimer);
      pendingBslTimer = null;
    }
  }

  function triggerBslSigningPhrase(phrase: string) {
    if (pendingBslTimer !== null) {
      clearTimeout(pendingBslTimer);
      pendingBslTimer = null;
    }
    const alreadyMounted = typeof document !== 'undefined' && Boolean(document.querySelector('native-bsl-interpreter'));
    const delayMs = alreadyMounted ? 60 : 480;
    pendingBslTimer = window.setTimeout(() => {
      pendingBslTimer = null;
      if (!getBslEnabled()) return;
      broadcastBslSpeech({ subtitle: phrase, isSpeaking: true });
    }, delayMs);
  }

  function mountHomeView() {
    clearViewListeners();

    const cfg = getSiteConfig();
    const home = cfg.home;
    const externalScenes = getExternalCatalogScenes();
    const activeSkin = getActiveSiteSkin();
    const isLuminaShowcase = activeSkin === 'lumina';
    const bslOn = getBslEnabled();

    // 1. Derive canonical built-in cartridges from generated PRESET_OPTIONS + optional external HTTPS repo scenes (strictly deduplicated by id)
    const playableCore = PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore);
    const seenIds = new Set<string>();
    const combinedScenes: Array<ScenePresetOption & { externalUrl?: string }> = [];
    for (const scene of [...externalScenes, ...playableCore]) {
      if (!scene || !scene.id || seenIds.has(scene.id)) continue;
      seenIds.add(scene.id);
      combinedScenes.push(scene);
    }

    const allCartridges: CartridgeRoute[] = combinedScenes.map((p) => ({
      id: p.id,
      base: p.base || p.id,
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
      ...allCartridges.filter((c) => Boolean(c.externalUrl)),
      ...featuredIds
        .map((id) => allCartridges.find((c) => c.id === id))
        .filter((c): c is CartridgeRoute => Boolean(c)),
      ...allCartridges.filter((c) => !featuredSet.has(c.id) && !c.externalUrl),
    ];

    const totalPlayable = allCartridges.length;
    const stemCount = allCartridges.filter((c) => c.pack === 'stem').length;
    const literacyCount = allCartridges.filter((c) => c.pack === 'literacy').length;
    const catholicCount = allCartridges.filter((c) => c.pack === 'catholic').length;
    const externalCount = allCartridges.filter((c) => c.pack === 'external').length;
    const builtInIds = new Set(PRESET_OPTIONS.map((p) => p.id));
    const uniqueExternalExtras = allCartridges.filter((c) => c.pack === 'external' && !builtInIds.has(c.id)).length;
    const totalCompiled = PRESET_OPTIONS.length + uniqueExternalExtras;

    const templateVars = { totalPlayable, totalCompiled, stemCount, literacyCount, catholicCount, externalCount };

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

    const skinSwitchLabel = isLuminaShowcase
      ? 'Preview Educational Sample Site (St Joseph\'s) →'
      : '← Back to Lumina Player Showcase';

    // 2. Declarative Homepage Layout Driven by Active Manifest (lumina-showcase.ast or site-config.ast)
    container.innerHTML = `
      <!-- 0. Live Demo Site & Sample Set Context Strip -->
      <aside class="home-demo-notice" aria-label="Demo site notice" style="max-width: 1180px; margin: 0.85rem auto 0; padding: 0.65rem 1rem; border-radius: 10px; background: ${isLuminaShowcase ? '#f8fafc' : '#eff6ff'}; border: 1px solid ${isLuminaShowcase ? '#cbd5e1' : '#93c5fd'}; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; color: #1e293b;">
        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <strong style="color: ${isLuminaShowcase ? '#0f172a' : '#1d4ed8'}; font-weight: 800; letter-spacing: 0.01em;">
            ${isLuminaShowcase ? 'TEST BED & DEMO SANDBOX' : 'SAMPLE SITE VIEW'}
          </strong>
          <span aria-hidden="true" style="color: #94a3b8;">&middot;</span>
          <span>
            ${isLuminaShowcase
              ? `This site demonstrates <strong>Lumina Player</strong> (<em>Bring your media to life, your way.</em>) by hosting a complete ${totalCompiled}-module educational portal (${totalPlayable} interactive cartridges — St Joseph's Curriculum) as a live sample set.`
              : `You are previewing <strong>St Joseph's Curriculum</strong> (${totalCompiled} compiled modules · ${totalPlayable} interactive cartridges)—an educational sample site hosted on <strong>Lumina Player</strong> to show white-label deployment.`
            }
          </span>
        </div>
        <button
          type="button"
          id="home-hero-skin-switch"
          style="background: ${isLuminaShowcase ? '#0f172a' : '#1d4ed8'}; color: #ffffff; border: none; border-radius: 6px; padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap;">
          ${esc(skinSwitchLabel)}
        </button>
      </aside>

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
          <button
            type="button"
            id="home-hero-one-touch-demo"
            class="home-btn-primary"
            style="cursor: pointer; border: none;"
            title="Launch the 150-in-1 Lab inside Lumina Player with Lumina Sign (live 60 FPS BSL vector interpreter) in one click">
            ⚡ 1-Touch Live Demo (Lumina Player + Sign)
          </button>
          ${(home.heroCtas || []).map((cta) => `
            <a href="${base}${esc(cta.path)}" class="${ctaClassFor(cta.variant === 'primary' ? 'dark' : cta.variant)}">${esc(cta.label)}</a>
          `).join('')}
        </div>

        <!-- Quick Secondary Links -->
        <div class="home-secondary-links" style="align-items: center;">
          ${(home.heroSecondaryLinks || []).map((link) => `
            <a href="${link.isAnchor ? esc(link.href || '#') : `${base}${esc(link.path || '')}`}">${esc(interpolateTemplate(link.label, templateVars))}</a>
          `).join('')}
        </div>
      </header>

      <!-- 1b. Student Quick-Start Doorway (Shown only when configured in active manifest) -->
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

      <!-- 2. Live Engine Stage with 1-Touch Demo, Lumina Sign & Pack Switcher -->
      <section id="featured-simulations" class="home-stage-shell" aria-label="Live Lumina Engine Demo">
        <div class="home-stage-header">
          <div>
            <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
              ${esc(interpolateTemplate(home.stage.subtitleTemplate, templateVars))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${esc(home.stage.title)}</strong>
          </div>

          <div class="home-stage-header-actions" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button
              type="button"
              id="home-btn-stage-bsl"
              aria-pressed="${String(bslOn)}"
              title="Toggle Lumina Sign (~64 KB 60 FPS procedural BSL / Makaton / ASL interpreter) live on stage"
              style="padding: 8px 13px; font-size: 0.82rem; background: ${bslOn ? '#0284c7' : '#111827'}; color: #ffffff; border: 1px solid ${bslOn ? '#38bdf8' : '#334155'}; border-radius: 8px; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖐️ Lumina Sign: ${bslOn ? 'ON' : 'OFF'}
            </button>
            <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 240px;">
            </select>
            <a id="open-full-activity" href="${esc(buildFullPlayerUrl(activeCartridge, activePreset))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
              Open in Lumina &nearr;
            </a>
          </div>
        </div>

        <!-- 1-Touch Pitch & Demo Beats Bar -->
        <div class="home-demo-beats-bar" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 8px 12px; margin-bottom: 10px; border-radius: 8px; background: #0f172a; border: 1px solid #1e293b;">
          <div class="home-demo-beats-list" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap;">1-Touch Demo:</span>
            <button type="button" id="home-demo-beat-1" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #0369a1; color: #ffffff; border: 1px solid #38bdf8; cursor: pointer; white-space: nowrap;">
              ⚡ 1. Electronics Lab + BSL
            </button>
            <button type="button" id="home-demo-beat-2" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #e2e8f0; border: 1px solid #334155; cursor: pointer; white-space: nowrap;">
              🖐️ 2. BSL Fingerspelling Lab
            </button>
            <button type="button" id="home-demo-beat-3" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #e2e8f0; border: 1px solid #334155; cursor: pointer; white-space: nowrap;">
              🧱 3. Isometric 3D Bricks
            </button>
            <button type="button" id="home-demo-beat-skin" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #fde68a; border: 1px solid #854d0e; cursor: pointer; white-space: nowrap;">
              ${isLuminaShowcase ? '🏫 4. Preview Sample School Skin' : '✦ 4. Back to Lumina Showcase'}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${isLuminaShowcase ? 'Lumina Player Demo · Hosting Educational Sample Set' : 'Educational Sample Site (St Joseph\'s) · Powered by Lumina Player'}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${packTabs.map((tab) => `
            <button type="button" class="home-pack-tab" data-pack="${esc(tab.id)}" aria-pressed="${String(tab.id === activePack)}">${esc(interpolateTemplate(tab.labelTemplate, templateVars))}</button>
          `).join('')}
        </div>

        <!-- Quick Cartridge Selector Buttons -->
        <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

        <!-- Live Pure-SVG Stage (Static Vector Facade -> Instant Hydration on Interaction) -->
        <div class="home-stage-viewport-wrap" style="position: relative; border-radius: 12px; overflow: hidden; height: 500px; background: #090d16; border: 1px solid #1e293b;">
          <div id="stage-facade" role="button" tabindex="0" aria-label="Launch interactive vector cartridge: ${esc(activeCartridge?.title || activePreset)}" style="position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: radial-gradient(circle at 50% 45%, #111c33 0%, #090d16 80%);">
            <img
              id="stage-facade-img"
              src="${base}cartridges/${esc(activeCartridge?.base || activePreset)}.svg"
              alt="${esc(activeCartridge?.title || activePreset)} vector preview"
              width="800"
              height="480"
              decoding="async"
              fetchpriority="high"
              onerror="this.style.display='none'"
              style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0.92; pointer-events: none;"
            />
            <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(9,13,22,0.18) 0%, rgba(9,13,22,0.52) 100%); pointer-events: none;"></div>
            <button
              type="button"
              id="stage-launch-btn"
              style="position: relative; z-index: 4; display: inline-flex; align-items: center; gap: 10px; padding: 14px 26px; border-radius: 999px; border: 1px solid rgba(56,189,248,0.65); background: rgba(15,23,42,0.92); color: #f8fafc; font-size: 0.98rem; font-weight: 800; letter-spacing: 0.01em; cursor: pointer; box-shadow: 0 12px 32px rgba(2,6,23,0.55);">
              <span aria-hidden="true" style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 999px; background: #0284c7; color: #fff; font-size: 0.85rem;">▶</span>
              <span id="stage-launch-label">Launch Interactive Lab</span>
            </button>
            <span id="stage-facade-caption" style="position: relative; z-index: 4; margin-top: 10px; padding: 4px 12px; border-radius: 999px; background: rgba(15,23,42,0.82); color: #cbd5e1; font-size: 0.78rem; font-weight: 600;">
              ${esc((activeCartridge?.title || activePreset).split(':')[0])} · Click to boot offline SVG runtime (0 external calls)
            </span>
          </div>
          <div id="stage-loading-banner" style="position: absolute; inset: 0; display: none; align-items: center; justify-content: center; color: #94a3b8; font-size: 0.9rem; font-weight: 600; pointer-events: none; z-index: 1;">
            Loading interactive vector cartridge...
          </div>
          <iframe
            id="stage-viewport"
            src="about:blank"
            data-initial-src="${esc(buildStageIframeUrl(activeCartridge, activePreset))}"
            style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: none; background: transparent;"
            title="Live Lumina Player Stage">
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
              <span class="home-proof-value">${esc(interpolateTemplate(cell.value, templateVars))}</span>
              <span class="home-proof-label">${esc(interpolateTemplate(cell.label, templateVars))}</span>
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
            <h2 id="heading-installed-packs">${esc(interpolateTemplate(home.installedPacks.heading, templateVars))}</h2>
            <p>${esc(interpolateTemplate(home.installedPacks.subheading, templateVars))}</p>
          </div>
          ${home.installedPacks.actionLabel ? `<a href="${base}${esc(home.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${esc(home.installedPacks.actionPath)}">${esc(home.installedPacks.actionLabel)}</a>` : ''}
        </div>

        <div class="home-grid-3">
          ${home.installedPacks.cards.map((pack) => `
            <article class="home-card">
              <div>
                <div class="home-card-meta">${esc(interpolateTemplate(pack.metaTemplate, templateVars))}</div>
                <h3>${esc(pack.title)}</h3>
                <p>${esc(interpolateTemplate(pack.body, templateVars))}</p>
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

    const stageSection = container.querySelector<HTMLElement>('#featured-simulations');
    const iframe = container.querySelector<HTMLIFrameElement>('#stage-viewport');
    const select = container.querySelector<HTMLSelectElement>('#sim-selector');
    const pillNav = container.querySelector<HTMLElement>('#sim-pill-nav');
    const openFullLink = container.querySelector<HTMLAnchorElement>('#open-full-activity');
    const packTabButtons = container.querySelectorAll<HTMLButtonElement>('.home-pack-tab');
    const stageBslBtn = container.querySelector<HTMLButtonElement>('#home-btn-stage-bsl');
    const demoStatusEl = container.querySelector<HTMLElement>('#home-demo-status');

    function updateStageBslButton(enabled: boolean) {
      if (!stageBslBtn) return;
      stageBslBtn.setAttribute('aria-pressed', String(enabled));
      stageBslBtn.style.background = enabled ? '#0284c7' : '#111827';
      stageBslBtn.style.borderColor = enabled ? '#38bdf8' : '#334155';
      stageBslBtn.textContent = `🖐️ Lumina Sign: ${enabled ? 'ON' : 'OFF'}`;
    }

    unsubBsl = subscribeBsl((enabled) => {
      updateStageBslButton(enabled);
      try {
        iframe?.contentWindow?.postMessage({ type: 'SET_BSL', enabled }, '*');
      } catch {}
    });

    function updateActivePreset(id: string) {
      const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
      activePreset = cleanId;
      activeCartridge = allCartridges.find((c) => c.id === cleanId);
      if (iframe) {
        iframe.style.display = 'block';
        iframe.src = buildStageIframeUrl(activeCartridge, cleanId);
      }
      if (stageFacade) stageFacade.style.display = 'none';
      if (stageLoadingBanner) stageLoadingBanner.style.display = 'flex';
      if (select) select.value = cleanId;
      if (openFullLink) openFullLink.href = buildFullPlayerUrl(activeCartridge, cleanId);

      pillNav?.querySelectorAll<HTMLButtonElement>('.home-sim-btn').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.id === cleanId));
      });
      ensureNanoEmbeddedBridge();
    }

    function runOneTouchDemo(presetId: string, enableBsl: boolean, phrase: string, statusText: string, shouldScroll = false) {
      if (activePreset !== presetId || (iframe && iframe.getAttribute('src') === 'about:blank')) {
        updateActivePreset(presetId);
      }
      if (enableBsl) {
        if (!getBslEnabled()) setBslEnabled(true);
        triggerBslSigningPhrase(phrase);
      }
      if (demoStatusEl) demoStatusEl.textContent = statusText;
      if (shouldScroll && stageSection) {
        window.requestAnimationFrame(() => {
          stageSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }

    const handleSkinToggle = async () => {
      const nextSkin = isLuminaShowcase ? 'stjosephs' : 'lumina';
      if (demoStatusEl) demoStatusEl.textContent = 'Switching manifest live...';
      await switchSiteConfigSkin(nextSkin);
    };

    container.querySelector<HTMLButtonElement>('#home-hero-one-touch-demo')?.addEventListener('click', () => {
      runOneTouchDemo(
        'electronic-project-lab',
        true,
        'Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with Lumina Sign in British Sign Language.',
        'Live Demo Active · 150-in-1 Lab (~12 KB) + Lumina Sign (60 FPS Vector BSL)',
        true
      );
    });

    container.querySelector<HTMLButtonElement>('#home-hero-skin-switch')?.addEventListener('click', () => {
      void handleSkinToggle();
    });

    container.querySelector<HTMLButtonElement>('#home-demo-beat-1')?.addEventListener('click', () => {
      runOneTouchDemo(
        'electronic-project-lab',
        true,
        'Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.',
        'Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Lumina Sign'
      );
    });

    container.querySelector<HTMLButtonElement>('#home-demo-beat-2')?.addEventListener('click', () => {
      runOneTouchDemo(
        'bsl-fingerspelling',
        true,
        'Hello! Lumina Sign renders British Sign Language at sixty frames per second in sixty four kilobytes with zero video.',
        'Beat 2 · Lumina Sign (~64 KB) + Interactive Signing Lab'
      );
    });

    container.querySelector<HTMLButtonElement>('#home-demo-beat-3')?.addEventListener('click', () => {
      runOneTouchDemo(
        'modular-bricks',
        false,
        '',
        'Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)'
      );
    });

    container.querySelector<HTMLButtonElement>('#home-demo-beat-skin')?.addEventListener('click', () => {
      void handleSkinToggle();
    });

    stageBslBtn?.addEventListener('click', () => {
      const next = toggleBsl();
      if (next) {
        const label = activeCartridge?.title || 'Lumina interactive vector lab';
        triggerBslSigningPhrase(`Now signing live for ${label}. Powered by Lumina Sign.`);
        if (demoStatusEl) demoStatusEl.textContent = `Lumina Sign active · Signing "${label.split(':')[0]}"`;
      }
    });

    container.querySelectorAll<HTMLAnchorElement>('a[data-skin-action]').forEach((link) => {
      const action = link.dataset.skinAction || '';
      if (action === '?skin=stjosephs' || action === '?skin=lumina') {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          void switchSiteConfigSkin(action === '?skin=lumina' ? 'lumina' : 'stjosephs');
        });
      }
    });

    function renderSelectors(autoLoadFirst = false) {
      if (!select || !pillNav) return;
      const list = getFilteredCartridges(activePack);
      if (list.length > 0 && !list.some((c) => c.id === activePreset)) {
        activeCartridge = list[0];
        activePreset = list[0].id;
        if (autoLoadFirst) {
          updateActivePreset(activePreset);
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

    // 5. Interaction-triggered hydration of the live player iframe (0 ms JS cost on initial paint)
    const stageFacade = container.querySelector<HTMLElement>('#stage-facade');
    const stageLaunchLabel = container.querySelector<HTMLElement>('#stage-launch-label');
    const stageLoadingBanner = container.querySelector<HTMLElement>('#stage-loading-banner');
    let nanoBridgeRequested = false;

    function ensureNanoEmbeddedBridge() {
      if (nanoBridgeRequested) return;
      nanoBridgeRequested = true;
      void import('../../engine/nanoSiteManager')
        .then(({ bindEmbeddedPlayerAdapter }) => {
          if (!container.isConnected) return;
          unbindHomeNano = bindEmbeddedPlayerAdapter({
            getIframe: () => iframe,
            getActivePreset: () => activePreset,
            onLoadPreset: (presetId: string) => updateActivePreset(presetId),
          });
        })
        .catch(() => {});
    }

    iframe?.addEventListener('load', () => {
      if (iframe.getAttribute('src') !== 'about:blank') {
        if (stageFacade) stageFacade.style.display = 'none';
        if (stageLoadingBanner) stageLoadingBanner.style.display = 'none';
      }
    });

    const mountFeaturedStage = () => {
      if (!iframe || !iframe.isConnected) return;
      if (stageLaunchLabel) stageLaunchLabel.textContent = 'Booting Vector Engine...';
      if (iframe.getAttribute('src') === 'about:blank') {
        iframe.style.display = 'block';
        if (stageLoadingBanner) stageLoadingBanner.style.display = 'flex';
        iframe.src = buildStageIframeUrl(activeCartridge, activePreset);
      }
      if (stageFacade) stageFacade.style.display = 'none';
      ensureNanoEmbeddedBridge();
    };

    stageFacade?.addEventListener('click', mountFeaturedStage);
    stageFacade?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        mountFeaturedStage();
      }
    });
  }

  mountHomeView();

  const unsubSiteConfig = subscribeSiteConfig(() => {
    if (container.isConnected) {
      mountHomeView();
    }
  });

  if (typeof MutationObserver !== 'undefined') {
    const cleanupObserver = new MutationObserver(() => {
      if (!document.body.contains(container)) {
        clearViewListeners();
        unsubSiteConfig();
        cleanupObserver.disconnect();
      }
    });
    cleanupObserver.observe(document.body, { childList: true, subtree: true });
  }

  return container;
}

export default renderHomePage;
