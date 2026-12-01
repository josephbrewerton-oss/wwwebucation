import { getBaseUrl } from '../utils/url';
import { PRESET_OPTIONS, ScenePresetOption } from '../data/player/generatedScenes';

type PackFilterId = 'featured' | 'stem' | 'literacy' | 'catholic';

interface CartridgeRoute {
  id: string;
  title: string;
  mount: string;
  subject: string;
  section: string;
  pack: PackFilterId;
}

function classifyPack(scene: ScenePresetOption): PackFilterId {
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

  // 1. Derive live pre-loaded cartridges from the canonical compiled manifest
  const playableCore = PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore);
  const allCartridges: CartridgeRoute[] = playableCore.map((p) => ({
    id: p.id,
    title: p.label,
    mount: p.mount || `/curriculum/${p.id}`,
    subject: p.subject || 'Curriculum',
    section: p.section || 'Curriculum Cartridges',
    pack: classifyPack(p),
  }));

  const featuredIds = [
    'welcome',
    'breadboard-components',
    'jacobs-ladder-primes',
    'kinetic-gas',
    'modular-bricks',
    'vector-racing',
    'reader-pat-sat',
    'bsl-fingerspelling',
    'altar-anatomy',
    'church-tour',
  ];
  const featuredSet = new Set(featuredIds);
  const featuredList = [
    ...featuredIds
      .map((id) => allCartridges.find((c) => c.id === id))
      .filter((c): c is CartridgeRoute => Boolean(c)),
    ...allCartridges.filter((c) => !featuredSet.has(c.id)),
  ];

  const totalPlayable = allCartridges.length;
  const stemCount = allCartridges.filter((c) => c.pack === 'stem').length;
  const literacyCount = allCartridges.filter((c) => c.pack === 'literacy').length;
  const catholicCount = allCartridges.filter((c) => c.pack === 'catholic').length;

  let activePack: PackFilterId = 'featured';
  let activePreset = featuredList[0]?.id || 'welcome';

  function getFilteredCartridges(pack: PackFilterId): CartridgeRoute[] {
    if (pack === 'featured') return featuredList.slice(0, 12);
    return allCartridges.filter((c) => c.pack === pack);
  }

  // 2. Semantic Homepage Layout (Engine-First, Cartridge Packs Second)
  container.innerHTML = `
    <!-- 1. Engine-First Hero -->
    <header class="home-hero">
      <div class="home-kicker">
        <span>Open AST Vector Engine</span>
        <span aria-hidden="true">&middot;</span>
        <span class="tabular-nums">Under 20 KB Initial Boot</span>
        <span aria-hidden="true">&middot;</span>
        <span>100% Offline Pure SVG</span>
        <span aria-hidden="true">&middot;</span>
        <span>BSL &amp; 45 Languages Built In</span>
      </div>

      <h1>The open vector engine for AI-drafted, hand-finished lessons.</h1>

      <p class="home-hero-lead">
        Draft interactive pure-SVG <code>.ast</code> cartridges with AI in seconds, refine them by hand, or lift retired Flash <code>.swf</code> files into fast offline modules. This portal ships pre-loaded with ${totalPlayable} playable cartridges across the UK National Curriculum and St Joseph's Catholic Sanctuary.
      </p>

      <div class="home-cta-row">
        <a href="${base}player" class="home-btn-primary">Launch Vector Player</a>
        <a href="${base}player?tool=create" class="home-btn-dark">Author or Remix (.ast)</a>
        <a href="${base}player?import=swf" class="home-btn-outline">Lift Legacy Flash (.swf)</a>
      </div>

      <div class="home-secondary-links">
        <a href="#installed-packs">Explore installed curriculum packs &darr;</a>
        <a href="${base}player?preset=lumina-architecture">Read interactive architecture spec (.ast) &rarr;</a>
      </div>
    </header>

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            Live Engine &middot; <span class="tabular-nums">${totalPlayable}</span> Pre-Loaded Cartridges
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">Switch cartridge packs right inside the same pure-SVG player</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 280px;">
          </select>
          <a id="open-full-activity" href="${base}player?preset=${encodeURIComponent(activePreset)}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        <button type="button" class="home-pack-tab" data-pack="featured" aria-pressed="true">Featured Mix</button>
        <button type="button" class="home-pack-tab" data-pack="stem" aria-pressed="false">STEM &amp; Computing (${stemCount})</button>
        <button type="button" class="home-pack-tab" data-pack="literacy" aria-pressed="false">Phonics &amp; English (${literacyCount})</button>
        <button type="button" class="home-pack-tab" data-pack="catholic" aria-pressed="false">Catholic Pack (${catholicCount})</button>
      </div>

      <!-- Quick Cartridge Selector Buttons -->
      <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

      <!-- Live Pure-SVG Stage -->
      <div style="border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${base}player.html?preset=${encodeURIComponent(activePreset)}"
          loading="lazy"
          style="width: 100%; height: 500px; border: none; display: block;"
          title="Live AST Vector Player Stage">
        </iframe>
      </div>
    </section>

    <!-- 3. How Cartridges Are Created (AI + Human + Flash Lifting + Custom Packs) -->
    <section class="home-section" aria-labelledby="heading-how-it-works">
      <div class="home-section-head">
        <div>
          <h2 id="heading-how-it-works">One compact engine. Three ways to build cartridges.</h2>
          <p>
            Every interactive lab, decodable storybook, quiz, and sanctuary tour on this site is just a tiny declarative cartridge running on the same zero-dependency runtime.
          </p>
        </div>
      </div>

      <div class="home-grid-3">
        <article class="home-card">
          <div>
            <div class="home-card-index">01. AI-Drafted, Hand-Finished</div>
            <h3>Write readable .ast S-expressions</h3>
            <p>
              Because stage art is standard W3C SVG and logic is declarative S-expressions, an AI can draft a complete working simulation or illustrated reader in seconds—and teachers or engineers can hand-finish every detail cleanly.
            </p>
          </div>
          <a href="${base}player?tool=create" class="home-card-link">Open Lesson Creator &rarr;</a>
        </article>

        <article class="home-card">
          <div>
            <div class="home-card-index">02. Legacy Flash Lifting</div>
            <h3>Lift retired .swf files into open SVG</h3>
            <p>
              Drop old classroom Flash files locally. Clean vector animations, morphs, tilemaps, and buttons lift straight into native <code>.ast</code> primitives with zero VM overhead; complex ActionScript runs inside our lazy pure-SVG AVM1/AVM2 runtime.
            </p>
          </div>
          <a href="${base}player?import=swf" class="home-card-link">Lift a Flash (.swf) File &rarr;</a>
        </article>

        <article class="home-card">
          <div>
            <div class="home-card-index">03. Swappable School Packs</div>
            <h3>Load any country or diocese syllabus</h3>
            <p>
              Package custom <code>.astb</code> bytecode modules, import national syllabi from CSV or JSON (Kenya, India, Ghana, Philippines, or your own school), and push lessons across a classroom over local Wi-Fi or QR with zero internet.
            </p>
          </div>
          <a href="${base}curriculum-studio" class="home-card-link">Open Curriculum &amp; Pack Studio &rarr;</a>
        </article>
      </div>

      <!-- Measured Engineering Proof Row -->
      <div class="home-proof-strip" aria-label="Measured engine footprint">
        <div class="home-proof-cell">
          <span class="home-proof-value">&lt; 20 KB</span>
          <span class="home-proof-label">Initial boot shell gzipped &mdash; zero frameworks or external CDNs</span>
        </div>
        <div class="home-proof-cell">
          <span class="home-proof-value">~4.1 KB</span>
          <span class="home-proof-label">Average compiled <code>.astb</code> cartridge (99.8% smaller than SCORM/PhET)</span>
        </div>
        <div class="home-proof-cell">
          <span class="home-proof-value">0 B / session</span>
          <span class="home-proof-label">Ongoing mobile data once cached &mdash; works in air-gapped schools</span>
        </div>
        <div class="home-proof-cell">
          <span class="home-proof-value">45 + BSL</span>
          <span class="home-proof-label">Languages &amp; real-time vector BSL / Makaton avatar with zero video</span>
        </div>
      </div>
    </section>

    <!-- 4. Pre-Loaded Curriculum Packs on This Portal -->
    <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
      <div class="home-section-head">
        <div>
          <h2 id="heading-installed-packs">Installed Packs on St Joseph's Portal</h2>
          <p>
            To show what the engine carries in a real school, this deployment comes pre-loaded with our full UK National Curriculum and St Joseph's Catholic Sanctuary packs.
          </p>
        </div>
        <a href="${base}curriculum-studio?tab=overseas" class="home-card-link">Import another syllabus &rarr;</a>
      </div>

      <div class="home-grid-3">
        <!-- Pack 1: UK STEM & Computing -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; <span class="tabular-nums">${stemCount}</span> interactive labs</div>
            <h3>UK National Curriculum &mdash; STEM</h3>
            <p>
              Hands-on models for kinetic gases, electric circuits, titrations, osmosis, Pythagoras, calculus curves, modular 3D bricks, and the solar system alongside KS1&ndash;KS4 units.
            </p>
          </div>
          <div>
            <a href="${base}learning-zone" class="home-card-link" style="margin-bottom: 0.75rem;">Browse STEM Units &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}player">All Labs</a>
              <a href="${base}learning-zone?tab=constellation">Topic Map</a>
              <a href="${base}practice-lab">Practice Drills</a>
            </div>
          </div>
        </article>

        <!-- Pack 2: St Joseph's Catholic Sanctuary -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; <span class="tabular-nums">${catholicCount}</span> liturgical &amp; catechesis modules</div>
            <h3>St Joseph's Catholic Sanctuary</h3>
            <p>
              Whole-school Catholic ethos, High Altar rubrics, 3D church architecture walkthrough, Latin Mass prayers with audio recitation, sacramental preparation, and Catholic Social Teaching.
            </p>
          </div>
          <div>
            <a href="${base}catholic-life" class="home-card-link" style="margin-bottom: 0.75rem;">Open Catholic Sanctuary &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}catholic-life?tab=altar-anatomy">High Altar</a>
              <a href="${base}catholic-life?tab=church-tour">3D Tour</a>
              <a href="${base}catholic-life?tab=latin-prayers">Latin Prayers</a>
              <a href="${base}first-communion">First Communion</a>
            </div>
          </div>
        </article>

        <!-- Pack 3: Synthetic Phonics & Decodable Readers -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; EYFS &amp; KS1</div>
            <h3>Phonics &amp; Decodable Readers</h3>
            <p>
              Systematic synthetic phonics sound mats across Phases 2&ndash;5 with procedural audio blending and 5-page illustrated pure-SVG decodable storybooks (~6 KB each).
            </p>
          </div>
          <div>
            <a href="${base}phonics" class="home-card-link" style="margin-bottom: 0.75rem;">Open Phonics Lab &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}player?preset=reader-pat-sat">Pat Sat Book</a>
              <a href="${base}player?preset=phonics-screening">Screening Check</a>
              <a href="${base}player?preset=spelling-bee">Spelling Bee</a>
            </div>
          </div>
        </article>

        <!-- Pack 4: Languages & Shakespeare -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; KS2 &ndash; KS4</div>
            <h3>Languages &amp; Shakespeare Theatre</h3>
            <p>
              Interactive verb conjugation wheels for Spanish, French, German, and Latin, paired with line-by-line Globe Theatre studies for Macbeth, Romeo and Juliet, and Hamlet.
            </p>
          </div>
          <div>
            <a href="${base}languages" class="home-card-link" style="margin-bottom: 0.75rem;">Open Language Studio &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}shakespeare">Shakespeare Theatre</a>
              <a href="${base}player?preset=bsl-fingerspelling">BSL Fingerspelling</a>
            </div>
          </div>
        </article>

        <!-- Pack 5: Practice, GCSE Revision & On-Device Mastery -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; Diagnostic &amp; GCSE</div>
            <h3>Exam Prep, Drills &amp; Mastery</h3>
            <p>
              AQA, Edexcel, and OCR 6-mark walkthroughs, active-recall flashcards, misconception coaching, and private on-device topic badges with zero accounts or tracking.
            </p>
          </div>
          <div>
            <a href="${base}revision" class="home-card-link" style="margin-bottom: 0.75rem;">Open Exam &amp; Flashcard Studio &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}practice-lab">Practice Lab</a>
              <a href="${base}profile">Student Badges</a>
            </div>
          </div>
        </article>

        <!-- Pack 6: Overseas Curriculums & Classroom Sync -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Extensible &middot; Any School or Region</div>
            <h3>Overseas Packs &amp; Classroom Beacon</h3>
            <p>
              Drop in Kenya, India, Ghana, Philippines, or custom CSV/JSON syllabi and broadcast live activities to pupil screens across the classroom with no internet connection required.
            </p>
          </div>
          <div>
            <a href="${base}curriculum-studio?tab=overseas" class="home-card-link" style="margin-bottom: 0.75rem;">Import Overseas Syllabus &rarr;</a>
            <div class="home-sublinks">
              <a href="${base}teacher-beacon">Classroom Beacon</a>
              <a href="${base}curriculum-studio">Pack Studio</a>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 5. Open Access & Safeguarding Guarantees -->
    <section class="home-trust-band" aria-label="Platform guarantees">
      <div>
        <h3>Education Should Be Free</h3>
        <p>No subscriptions, no paywalls, and no tracking. Perpetually free under the Open Government Licence (OGL v3.0) and AGPLv3 open source.</p>
      </div>
      <div>
        <h3>Built for Air-Gapped &amp; 2G Links</h3>
        <p>Once cached locally, the entire 79-module platform runs from device storage with zero ongoing bandwidth &mdash; ready for rural schools and offline classrooms.</p>
      </div>
      <div>
        <h3>Zero-Cloud Pupil Privacy</h3>
        <p>Student work, quiz responses, and optional on-device Gemini Nano tutoring never leave the browser, meeting UK GDPR Art. 25 and KCSIE standards.</p>
      </div>
      <div>
        <h3>Inclusive by Default</h3>
        <p>Toggle the procedural British Sign Language / Makaton vector avatar or offline translation across 45 languages on any cartridge at any time.</p>
      </div>
    </section>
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
    if (iframe) iframe.src = `${base}player.html?preset=${encodeURIComponent(cleanId)}`;
    if (select) select.value = cleanId;
    if (openFullLink) openFullLink.href = `${base}player?preset=${encodeURIComponent(cleanId)}`;

    pillNav?.querySelectorAll<HTMLButtonElement>('.home-sim-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.id === cleanId));
    });
  }

  function renderSelectors(autoLoadFirst = false) {
    if (!select || !pillNav) return;
    const list = getFilteredCartridges(activePack);
    if (list.length > 0 && !list.some((c) => c.id === activePreset)) {
      activePreset = list[0].id;
      if (autoLoadFirst) {
        if (iframe) iframe.src = `${base}player.html?preset=${encodeURIComponent(activePreset)}`;
        if (openFullLink) openFullLink.href = `${base}player?preset=${encodeURIComponent(activePreset)}`;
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

  // 4. Populate initial selectors from canonical compiled manifest
  renderSelectors(false);

  // 5. Hydrate featured stage iframe during idle window so initial paint finishes uncongested
  const mountFeaturedStage = () => {
    if (!iframe || !iframe.isConnected) return;
    if (iframe.getAttribute('src') === 'about:blank') {
      iframe.src = `${base}player.html?preset=${encodeURIComponent(activePreset)}`;
    }
  };
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback(mountFeaturedStage, { timeout: 1800 });
  } else {
    setTimeout(mountFeaturedStage, 600);
  }

  return container;
}

export default renderHomePage;
