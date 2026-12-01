import{d as e,s as t}from"./cartridge-vault-9Z76-FMO.js";function n(e){let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function r(){let r=e(),i=document.createElement(`div`);i.className=`home-landing-stage`;let a=t.filter(e=>e.isPlayableScene&&e.isCore).map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:n(e)})),o=[`welcome`,`breadboard-components`,`jacobs-ladder-primes`,`kinetic-gas`,`modular-bricks`,`vector-racing`,`reader-pat-sat`,`bsl-fingerspelling`,`altar-anatomy`,`church-tour`],s=new Set(o),c=[...o.map(e=>a.find(t=>t.id===e)).filter(e=>!!e),...a.filter(e=>!s.has(e.id))],l=a.length,u=a.filter(e=>e.pack===`stem`).length,d=a.filter(e=>e.pack===`literacy`).length,f=a.filter(e=>e.pack===`catholic`).length,p=`featured`,m=c[0]?.id||`welcome`;function h(e){return e===`featured`?c.slice(0,12):a.filter(t=>t.pack===e)}i.innerHTML=`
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
        Draft interactive pure-SVG <code>.ast</code> cartridges with AI in seconds, refine them by hand, or lift retired Flash <code>.swf</code> files into fast offline modules. This portal ships pre-loaded with ${l} playable cartridges across the UK National Curriculum and St Joseph's Catholic Sanctuary.
      </p>

      <div class="home-cta-row">
        <a href="${r}player" class="home-btn-primary">Launch Vector Player</a>
        <a href="${r}player?tool=create" class="home-btn-dark">Author or Remix (.ast)</a>
        <a href="${r}player?import=swf" class="home-btn-outline">Lift Legacy Flash (.swf)</a>
      </div>

      <div class="home-secondary-links">
        <a href="#installed-packs">Explore installed curriculum packs &darr;</a>
        <a href="${r}player?preset=lumina-architecture">Read interactive architecture spec (.ast) &rarr;</a>
      </div>
    </header>

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            Live Engine &middot; <span class="tabular-nums">${l}</span> Pre-Loaded Cartridges
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">Switch cartridge packs right inside the same pure-SVG player</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 280px;">
          </select>
          <a id="open-full-activity" href="${r}player?preset=${encodeURIComponent(m)}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        <button type="button" class="home-pack-tab" data-pack="featured" aria-pressed="true">Featured Mix</button>
        <button type="button" class="home-pack-tab" data-pack="stem" aria-pressed="false">STEM &amp; Computing (${u})</button>
        <button type="button" class="home-pack-tab" data-pack="literacy" aria-pressed="false">Phonics &amp; English (${d})</button>
        <button type="button" class="home-pack-tab" data-pack="catholic" aria-pressed="false">Catholic Pack (${f})</button>
      </div>

      <!-- Quick Cartridge Selector Buttons -->
      <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

      <!-- Live Pure-SVG Stage -->
      <div style="border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${r}player.html?preset=${encodeURIComponent(m)}"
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
          <a href="${r}player?tool=create" class="home-card-link">Open Lesson Creator &rarr;</a>
        </article>

        <article class="home-card">
          <div>
            <div class="home-card-index">02. Legacy Flash Lifting</div>
            <h3>Lift retired .swf files into open SVG</h3>
            <p>
              Drop old classroom Flash files locally. Clean vector animations, morphs, tilemaps, and buttons lift straight into native <code>.ast</code> primitives with zero VM overhead; complex ActionScript runs inside our lazy pure-SVG AVM1/AVM2 runtime.
            </p>
          </div>
          <a href="${r}player?import=swf" class="home-card-link">Lift a Flash (.swf) File &rarr;</a>
        </article>

        <article class="home-card">
          <div>
            <div class="home-card-index">03. Swappable School Packs</div>
            <h3>Load any country or diocese syllabus</h3>
            <p>
              Package custom <code>.astb</code> bytecode modules, import national syllabi from CSV or JSON (Kenya, India, Ghana, Philippines, or your own school), and push lessons across a classroom over local Wi-Fi or QR with zero internet.
            </p>
          </div>
          <a href="${r}curriculum-studio" class="home-card-link">Open Curriculum &amp; Pack Studio &rarr;</a>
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
        <a href="${r}curriculum-studio?tab=overseas" class="home-card-link">Import another syllabus &rarr;</a>
      </div>

      <div class="home-grid-3">
        <!-- Pack 1: UK STEM & Computing -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; <span class="tabular-nums">${u}</span> interactive labs</div>
            <h3>UK National Curriculum &mdash; STEM</h3>
            <p>
              Hands-on models for kinetic gases, electric circuits, titrations, osmosis, Pythagoras, calculus curves, modular 3D bricks, and the solar system alongside KS1&ndash;KS4 units.
            </p>
          </div>
          <div>
            <a href="${r}learning-zone" class="home-card-link" style="margin-bottom: 0.75rem;">Browse STEM Units &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}player">All Labs</a>
              <a href="${r}learning-zone?tab=constellation">Topic Map</a>
              <a href="${r}practice-lab">Practice Drills</a>
            </div>
          </div>
        </article>

        <!-- Pack 2: St Joseph's Catholic Sanctuary -->
        <article class="home-card">
          <div>
            <div class="home-card-meta">Pre-Loaded Pack &middot; <span class="tabular-nums">${f}</span> liturgical &amp; catechesis modules</div>
            <h3>St Joseph's Catholic Sanctuary</h3>
            <p>
              Whole-school Catholic ethos, High Altar rubrics, 3D church architecture walkthrough, Latin Mass prayers with audio recitation, sacramental preparation, and Catholic Social Teaching.
            </p>
          </div>
          <div>
            <a href="${r}catholic-life" class="home-card-link" style="margin-bottom: 0.75rem;">Open Catholic Sanctuary &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}catholic-life?tab=altar-anatomy">High Altar</a>
              <a href="${r}catholic-life?tab=church-tour">3D Tour</a>
              <a href="${r}catholic-life?tab=latin-prayers">Latin Prayers</a>
              <a href="${r}first-communion">First Communion</a>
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
            <a href="${r}phonics" class="home-card-link" style="margin-bottom: 0.75rem;">Open Phonics Lab &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}player?preset=reader-pat-sat">Pat Sat Book</a>
              <a href="${r}player?preset=phonics-screening">Screening Check</a>
              <a href="${r}player?preset=spelling-bee">Spelling Bee</a>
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
            <a href="${r}languages" class="home-card-link" style="margin-bottom: 0.75rem;">Open Language Studio &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}shakespeare">Shakespeare Theatre</a>
              <a href="${r}player?preset=bsl-fingerspelling">BSL Fingerspelling</a>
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
            <a href="${r}revision" class="home-card-link" style="margin-bottom: 0.75rem;">Open Exam &amp; Flashcard Studio &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}practice-lab">Practice Lab</a>
              <a href="${r}profile">Student Badges</a>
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
            <a href="${r}curriculum-studio?tab=overseas" class="home-card-link" style="margin-bottom: 0.75rem;">Import Overseas Syllabus &rarr;</a>
            <div class="home-sublinks">
              <a href="${r}teacher-beacon">Classroom Beacon</a>
              <a href="${r}curriculum-studio">Pack Studio</a>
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
  `;let g=i.querySelector(`#stage-viewport`),_=i.querySelector(`#sim-selector`),v=i.querySelector(`#sim-pill-nav`),y=i.querySelector(`#open-full-activity`),b=i.querySelectorAll(`.home-pack-tab`);function x(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);m=t,g&&(g.src=`${r}player.html?preset=${encodeURIComponent(t)}`),_&&(_.value=t),y&&(y.href=`${r}player?preset=${encodeURIComponent(t)}`),v?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function S(e=!1){if(!_||!v)return;let t=h(p);t.length>0&&!t.some(e=>e.id===m)&&(m=t[0].id,e&&(g&&(g.src=`${r}player.html?preset=${encodeURIComponent(m)}`),y&&(y.href=`${r}player?preset=${encodeURIComponent(m)}`))),_.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===m&&(t.selected=!0),_.appendChild(t)}v.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===m)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>x(e.id),v.appendChild(t)}}b.forEach(e=>{e.addEventListener(`click`,()=>{p=e.dataset.pack||`featured`,b.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),S(!0)})}),_?.addEventListener(`change`,e=>{x(e.target.value)}),S(!1);let C=()=>{g&&g.isConnected&&g.getAttribute(`src`)===`about:blank`&&(g.src=`${r}player.html?preset=${encodeURIComponent(m)}`)};return typeof window<`u`&&`requestIdleCallback`in window?window.requestIdleCallback(C,{timeout:1800}):setTimeout(C,600),i}export{r as default,r as renderHomePage};