import { getBaseUrl } from '../../../utils/url';
import { getSiteConfig } from '../../../services/siteConfigStore';

function escapeHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export function renderBlogPage(): HTMLElement {
  const base = getBaseUrl();
  const portalShortName = escapeHtml(getSiteConfig().brand.shortName || 'Lumina Portal');
  const container = document.createElement('div');
  container.className = 'news-blog-stage';
  container.style.cssText = 'max-width: 860px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; color: #0f172a;';

  container.innerHTML = `
    <!-- Newsroom Header -->
    <div style="margin-bottom: 2.5rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 1.5rem;">
      <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; font-weight: 700; color: #0284c7; margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.04em;">
        <span>📰</span>
        <span>${portalShortName} Newsroom &amp; Lumina Technical Dispatches</span>
      </div>
      <h1 style="font-size: 2.4rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0; letter-spacing: -0.02em;">
        Curriculum News &amp; Technical Releases
      </h1>
      <p style="color: #64748b; font-size: 1.05rem; margin: 0; line-height: 1.5;">
        <strong>Lumina Player &mdash; Bring your media to life, your way.</strong> Official announcements, engine releases, and updates from our live demo showcase and 91-module educational sample set.
      </p>
    </div>

    <!-- Lead Dispatch: 11 December 2026 (Lumina Player Identity, Interactive Map of Europe, 150-in-1 Real Circuit Solver & Pure Gesture VM) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #e0f2fe; color: #0369a1; margin-bottom: 0.75rem;">
          ★ LATEST RELEASE &bull; 11 DECEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          A 45-Country Interactive Atlas in 10 Minutes (With Zero JavaScript) &mdash; Plus True-to-Life 150-in-1 Physics &amp; Open Standard Licensing
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published 11 December 2026 &bull; By the WWWebucation &amp; Lumina Engineering Team
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.25rem;">
          <strong>Lumina Player &mdash; Bring your media to life, your way.</strong> This week we tested a simple question: 
          how fast can you build a 45-country interactive atlas of Europe&mdash;complete with 4 thematic layers, microstate pins, 
          focus zoom, keyboard accessibility, spoken facts, and a progressive-hint capitals quiz&mdash;when all interaction lives in 
          a pure declarative runtime? The answer: <strong>about 10 minutes, and zero lines of custom JavaScript.</strong>
        </p>
        <p style="margin-bottom: 1.5rem;">
          Normally, an interactive map of that calibre is a multi-day React or D3 software project. With our reusable 
          <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">interactive-map</code> skill, building Africa, 
          Asia, UK Counties, historic empires, human anatomy, or a safety floorplan is no longer software engineering&mdash;it is 
          just an SVG, data attributes, and one line of <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">:use-skill</code>. 
          To make that signal unmistakably clear, this site now presents itself as a live <strong>Lumina Player demo</strong> 
          hosting <strong>St Joseph's Curriculum</strong> (now <strong>89 compiled offline cartridges</strong>) as an educational 
          sample set&mdash;with a one-click view switcher between the Lumina Showcase and the school portal skin.
        </p>

        <div style="background: #f0f9ff; border-left: 4px solid #0284c7; padding: 1.25rem 1.5rem; margin-bottom: 1.75rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #075985; margin: 0 0 0.5rem 0;">
            Highlights in This Release
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #0369a1; line-height: 1.65;">
            <li><strong>Interactive Map of Europe &amp; Reusable <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">interactive-map</code> Skill:</strong> Explore 45 sovereign European countries and 5 microstate pins across 4 thematic layers (Sub-Regions, Blocs, Population, Area) with focus zoom, spoken TTS/BSL facts, and a 10-country Find/Capitals quiz&mdash;turning static vector maps into offline, printable apps in minutes.</li>
            <li><strong>True-to-Life 150-in-1 Electronic Project Lab:</strong> All 10 guided circuits and Project #11 Freeform Sandbox now run on a single unified real-time <strong>14-pass Gauss-Seidel nodal &amp; Backward-Euler transient 100 &mu;F capacitor solver</strong> across all 36 brass springs&mdash;complete with elastic spring bend/rebound gestures, live hover multimeter voltage probe with same-net cyan highlighting, KCL per-wire current animation, a rolling DC-coupled CRT oscilloscope, and 6 freeform recipes including <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">Cap Fade</code>.</li>
            <li><strong>100% Pure Declarative Gesture VM:</strong> The final direct widget DOM listeners in <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">ast-arcade-runtime.js</code> have been retired. Tile grids, isometric 3D brick-builder hover ghosts and right-click context actions (<code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">:hoverable :action/:leave-action</code>, <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">:on-context</code>), and custom map viewports all flow cleanly through <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">site-gestures.js</code>.</li>
            <li><strong>Clarified Four-Layer Open Standard Licensing:</strong> The <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">.ast</code> / <code style="background:#e0f2fe; padding:1px 4px; border-radius:4px;">.astb</code> format spec, JSON Schemas, and starter templates are now explicitly <strong>MIT-licensed</strong>, and an explicit <strong>Cartridge Content Exception</strong> guarantees that teachers, publishers, and creators retain <strong>100% ownership</strong> of their own cartridges&mdash;while keeping the Lumina engine &amp; BSL SDK under <strong>AGPLv3 / Commercial</strong> and the 89-module sample library under <strong>CC-BY-SA 4.0 / Commercial</strong>.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}media-player?preset=europe-map" style="padding: 10px 20px; background: #0284c7; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Launch Interactive Map of Europe &rarr;
          </a>
          <a href="${base}media-player?preset=electronic-project-lab" style="padding: 10px 20px; background: #b45309; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Open 150-in-1 Electronics Lab &rarr;
          </a>
          <a href="${base}licensing" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Read Layered Licensing Charter &rarr;
          </a>
        </div>
      </div>
    </article>

    <!-- Lead Dispatch: 26 November 2026 (Pure-SVG Offline Flash SWF Runtime) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #fae8ff; color: #86198f; margin-bottom: 0.75rem;">
          ★ ENGINE MILESTONE &bull; 26 NOVEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Pure-SVG Offline Flash (.swf) Execution: Reviving Two Decades of Educational Media Without Canvas, WebGL, or Heavy Emulators
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published 26 November 2026 &bull; By the Lumina Vector Engine Team (WWWebucation)
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.25rem;">
          Thousands of classic interactive science labs, maths manipulatives, phonics tools, and classroom games authored between 
          1998 and 2015 were stranded when browser Flash plugins were retired. The Lumina AST Vector Player now executes real, 
          unmodified <strong>Flash 5&ndash;8 (AVM1)</strong> and core <strong>ActionScript 3 (AVM2)</strong> <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">.swf</code> 
          files directly inside its <strong>100% pure W3C SVG DOM</strong> stage&mdash;with zero <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">&lt;canvas&gt;</code>, 
          zero WebGL, and zero multi-megabyte WebAssembly emulator downloads.
        </p>
        <p style="margin-bottom: 1.5rem;">
          Both modular peer stacks (<code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">ast-avm1-*.js</code> at ~88 KB gzipped and 
          <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">ast-avm2-*.js</code> at ~85 KB gzipped) are strictly lazy-loaded 
          on demand only when a teacher imports a <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">.swf</code> into the offline 
          Local Vault&mdash;adding <strong>0 bytes</strong> to the initial portal boot or native <code style="background:#f1f5f9; padding:1px 5px; border-radius:4px;">.astb</code> 
          curriculum labs.
        </p>

        <div style="background: #fdf4ff; border-left: 4px solid #a21caf; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #701a75; margin: 0 0 0.5rem 0;">
            What This Unlocks for Schools &amp; Low-Connectivity Classrooms
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #86198f; line-height: 1.6;">
            <li><strong>Authentic ActionScript Lifecycle:</strong> Supports real-world Frame-1 <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">onEnterFrame</code> preloaders, nested sprite timelines, <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">DefineButton2</code> hit states, editable text fields, <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">attachMovie</code> / <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">hitTest</code>, and Web Audio PCM/ADPCM sound synthesis.</li>
            <li><strong>Decoupled Universal Input Bus:</strong> Imported SWFs subscribe as exclusive keyboard and pointer sinks through <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">site-gestures.js</code>&mdash;giving arrow-key and mouse games crisp response while preserving smartboard stylus ink and host controls.</li>
            <li><strong>Accessibility &amp; Offline Vault Included Free:</strong> Legacy Flash lessons automatically inherit offline IndexedDB caching, high-contrast shell controls, quadratic B&eacute;zier whiteboard inking, and the procedural BSL/Makaton interpreter.</li>
            <li><strong>Honest Scope &amp; Distillation Path:</strong> Built for vector-first educational SWFs and classic interactive applets; teachers can run archived SWFs immediately offline and optionally distil snapshots into lightweight native <code style="background:#f5d0fe; padding:1px 4px; border-radius:4px;">.astb</code> cartridges.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}player" style="padding: 10px 20px; background: #9333ea; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Open Lumina Player &amp; SWF Importer &rarr;
          </a>
          <a href="${base}learning-zone" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Explore Native Offline Labs &rarr;
          </a>
        </div>
      </div>
    </article>

    <!-- Dispatch: 22 November 2026 (Jacob's Ladder of Prime Bricks & Riemann Hypothesis) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #dbeafe; color: #1d4ed8; margin-bottom: 0.75rem;">
          ★ NEW INTERACTIVE LAB &bull; 22 NOVEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Jacob's Ladder of Prime Bricks: A Hands-On Riemann Hypothesis &amp; Prime Harmonics Lab
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published 22 November 2026 &bull; By the WWWebucation Mathematics &amp; Curriculum Engineering Lab
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.25rem;">
          One of mathematics' deepest open mysteries—the <strong>Riemann Hypothesis</strong>—connects the seemingly random spacing of prime 
          numbers to the harmonic zeros of the zeta function. We have published <strong>Jacob's Ladder of Prime Bricks</strong>, a live, 
          zero-bloat interactive vector lab that makes the core geometry of prime number distribution tangible for KS2/KS3 pupils and curious learners worldwide.
        </p>
        <p style="margin-bottom: 1.5rem;">
          Rather than treating the Critical Line (&sigma; = 0.5) and Riemann zeta zeros as abstract university notation, pupils drag a 
          spinning prime brick across the Critical Strip (0 &lt; &sigma; &lt; 1), tap any of the first <strong>15 real non-trivial zeta zeros</strong> 
          (&gamma;<sub>1</sub> = 14.13 through &gamma;<sub>15</sub> = 65.11), and watch the prime counting staircase &pi;(x) tighten onto the smooth 
          logarithmic integral curve Li(x) in real time at 60 FPS—all packaged into a single deterministic offline cartridge with zero external dependencies.
        </p>

        <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #1e40af; margin: 0 0 0.5rem 0;">
            What Pupils Explore Inside the Lab
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #1d4ed8; line-height: 1.6;">
            <li><strong>The Critical Strip &amp; Line (&sigma; = 0.5):</strong> Drag the prime brick off-axis to see prime harmonics wobble and the live error exponent grow from <code style="background:#dbeafe; padding:1px 4px; border-radius:4px;">O(&radic;x)</code> toward <code style="background:#dbeafe; padding:1px 4px; border-radius:4px;">O(x^0.90)</code>, then snap it back to &sigma; = 0.5.</li>
            <li><strong>15 Clickable Zeta-Zero Rungs:</strong> Tap any rung from &gamma;<sub>1</sub> = 14.13 to &gamma;<sub>15</sub> = 65.11 to climb Jacob's Ladder, hear ascending harmonic tones, and watch the prime brick columns settle into harmonic alignment.</li>
            <li><strong>Live Zeta Drift Oscilloscope &amp; Mastery Check:</strong> Monitor |&sigma; &minus; 0.5| in real time and lock &sigma; = 0.5 with at least 10 active harmonic rungs to complete the built-in checkpoint.</li>
            <li><strong>Offline &amp; Air-Gap Ready:</strong> Compiles to binary <code style="background:#dbeafe; padding:1px 4px; border-radius:4px;">.astb</code> bytecode for instant classroom, low-bandwidth, and smartboard use—no cloud servers or video streams required.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}media-player?preset=jacobs-ladder-primes" style="padding: 10px 20px; background: #2563eb; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Launch Jacob's Ladder Lab &rarr;
          </a>
          <a href="${base}learning-zone" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Explore All 89 Offline Labs &rarr;
          </a>
        </div>
      </div>
    </article>

    <!-- Dispatch 0: November 2026 (SlideScript & Child Authoring) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #ecfdf5; color: #047857; margin-bottom: 0.75rem;">
          ★ PEDAGOGICAL BREAKTHROUGH &bull; NOVEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Logo for the 21st Century: How SlideScript Empowers Children to Author 60 FPS Cartridges
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published November 2026 &bull; By the Lumina Curriculum Engineering &amp; Computing Lab
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.5rem;">
          In traditional digital education, children are passive consumers of software written by adults. 
          With our isomorphic <strong>SlideScript Compiler</strong>, primary and secondary pupils become cartridge creators—writing 
          plain-English markdown to synthesise full 60 FPS kinetic simulations, physics state machines, and self-grading quizzes.
        </p>

        <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #065f46; margin: 0 0 0.5rem 0;">
            How Pupils Author Living Apparatuses
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #047857; line-height: 1.6;">
            <li><strong>Plain-English Markdown Syntax:</strong> Simple directives (<code style="background:#d1fae5; padding:1px 4px; border-radius:4px;">Shape: circle</code>, <code style="background:#d1fae5; padding:1px 4px; border-radius:4px;">## Step 1:</code>, <code style="background:#d1fae5; padding:1px 4px; border-radius:4px;">Question:</code>) compile automatically into hardware-accelerated vector graphics and physical invariants.</li>
            <li><strong>Remix Any Existing Cartridge:</strong> With one click, pupils can de-compile any of the 89 production cartridges (from Pythagoras to Jacob's Ladder of Prime Bricks) back into human SlideScript, modify variables, and run their remixes instantly.</li>
            <li><strong>Local AI Co-Authoring:</strong> Pupils can prompt local Gemini Nano (<code style="background:#d1fae5; padding:1px 4px; border-radius:4px;">"Create a simulation of photosynthesis with moving sunlight"</code>), which synthesises mathematically valid AST specifications in ~500 ms with zero cloud data egress.</li>
            <li><strong>Zero Setup or Toolchains:</strong> Runs entirely client-side in the browser on standard school Chromebooks with zero build tools or dependencies.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}player" style="padding: 10px 20px; background: #059669; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Open Cartridge Lathe &amp; Editor &rarr;
          </a>
          <a href="${base}learning-zone" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Browse Pupil Cartridges &rarr;
          </a>
        </div>
      </div>
    </article>

    <!-- Dispatch 1: November 2026 (BSL In-Vision) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #e0e7ff; color: #4338ca; margin-bottom: 0.75rem;">
          ★ ACCESSIBILITY MILESTONE &bull; NOVEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Sovereign In-Vision BSL &amp; Makaton: Pure Vector Real-Time Signing with Zero Video Bills
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published November 2026 &bull; By the Lumina Accessibility &amp; Signing Engineering Team
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.5rem;">
          Under the BSL Act 2022, providing high-quality British Sign Language across digital curricula has required 
          costly, static MP4 video overlays that consume hundreds of megabytes. We have deployed a 
          <strong>pure procedural SVG skeletal vector avatar</strong> (~64 KB lazy-loaded with full UK BSL, Makaton, and ASL lexicons), translating complex STEM and sacred liturgical 
          formation in real time at 60 FPS with zero video streams.
        </p>

        <div style="background: #eef2ff; border-left: 4px solid #6366f1; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #3730a3; margin: 0 0 0.5rem 0;">
            BSL Level 6 Linguistic Capabilities
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #4338ca; line-height: 1.6;">
            <li><strong>10-Point 3D Spatial Register:</strong> Real directional agreement verbs dynamically orienting between loci in 3D signing space.</li>
            <li><strong>Polycomponential Classifiers:</strong> Proform handshapes for bipedal motion, cylindrical vessels, and sacred handling predicates.</li>
            <li><strong>Aspectual Inflection &amp; NMFs:</strong> Durative/intensive kinematic cadences and synchronised mouth morphemes (<code style="background:#e0e7ff; padding:1px 4px; border-radius:4px;">th</code>, <code style="background:#e0e7ff; padding:1px 4px; border-radius:4px;">mm</code>, <code style="background:#e0e7ff; padding:1px 4px; border-radius:4px;">puffed</code>).</li>
            <li><strong>Deaf-Cultural Contrast Palette:</strong> High-contrast charcoal/navy silhouette optimised for smartboard clarity without uncanny-valley eye strain.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}media-player?preset=bsl-fingerspelling" style="padding: 10px 20px; background: #4f46e5; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Explore BSL Signing Lab &rarr;
          </a>
          <a href="${base}media-player" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Test Avatar in Player &rarr;
          </a>
        </div>
      </div>
    </article>

    <!-- Dispatch 2: November 2026 (Edge AI & KCSIE) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #fef3c7; color: #92400e; margin-bottom: 0.75rem;">
          ★ ARCHITECTURAL DISPATCH &bull; NOVEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Zero-Cloud Socratic Tutoring: Air-Gapped Gemini Nano &amp; Deterministic Hallucination Defences
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published November 2026 &bull; By the Lumina Edge AI Architecture Lab
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.5rem;">
          School Data Protection Officers face a legal bind: classroom AI promises personalised scaffolding, but cloud LLM 
          egress violates UK GDPR Art. 25, COPPA, and DfE KCSIE safeguarding guidance. Our platform solves this with a 3-tier 
          local-only inference hierarchy anchored strictly to verifiable S-Expression truth.
        </p>

        <div style="background: #fffbeb; border-left: 4px solid #d97706; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #b45309; margin: 0 0 0.5rem 0;">
            Zero-Cloud Safeguarding Guarantees
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #92400e; line-height: 1.6;">
            <li><strong>0 Bytes Cloud Egress:</strong> Student enquiries and voice inputs run directly on the local NPU/GPU via Chromium Prompt API and WebLLM.</li>
            <li><strong>Hallucination Anchored:</strong> Feedback is constrained by signed cartridge keyframe rules—no confabulated answers.</li>
            <li><strong>Zero Per-Token Bills:</strong> Multi-Academy Trusts pay zero recurring cloud API subscription fees.</li>
            <li><strong>Deterministic Tier-3 Fallback:</strong> Operates at 0 ms latency even when fully disconnected from the internet.</li>
          </ul>
        </div>
      </div>
    </article>

    <!-- Dispatch 3: September 2026 (Original Engine Launch) -->
    <article style="margin-bottom: 3.5rem; padding-bottom: 2.5rem; border-bottom: 2px solid #e2e8f0;">
      <div style="margin-bottom: 1.25rem;">
        <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 700; background: #dcfce7; color: #15803d; margin-bottom: 0.75rem;">
          FOUNDATION RELEASE &bull; SEPTEMBER 2026
        </span>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0f172a; line-height: 1.25; margin: 0 0 0.5rem 0;">
          Lumina Vector Player &amp; SlideScript: Replacing Heavy Video with Compact Interactive Simulations
        </h2>
        <p style="color: #64748b; font-size: 0.92rem; margin: 0;">
          Published September 2026 &bull; By the WWWebucation &amp; Lumina Engineering Team
        </p>
      </div>

      <div style="line-height: 1.75; font-size: 1.02rem; color: #334155;">
        <p style="font-size: 1.1rem; color: #1e293b; font-weight: 500; margin-bottom: 1.5rem;">
          Schools have long faced an uncomfortable compromise: passive, bandwidth-hungry video streams (50–100 MB per lesson) 
          or isolated, engineer-only simulation applets. Our foundation release combines procedural vector graphics, 
          plain-text authoring, and clicker-driven active pedagogy.
        </p>

        <div style="background: #f0fdf4; border-left: 4px solid #16a34a; padding: 1.25rem 1.5rem; margin-bottom: 2rem; border-radius: 0 8px 8px 0;">
          <h3 style="font-size: 1rem; font-weight: 700; color: #166534; margin: 0 0 0.5rem 0;">
            Key Architectural Achievements
          </h3>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.95rem; color: #15803d; line-height: 1.6;">
            <li><strong>Over 99% Lighter Than Conventional EdTech:</strong> Under 20 KB critical SPA boot and ~4–6 KB average per compiled cartridge compared to multi-megabyte HTML5 bundles.</li>
            <li><strong>Sub-15 ms Cold Start:</strong> Instant visual model launch with zero frame stutter or layout shift.</li>
            <li><strong>Zero Video Data Bills:</strong> 60 FPS animated SVG lessons run 100% on device with zero streaming costs.</li>
            <li><strong>Classroom Whiteboard Native:</strong> Touch &amp; stylus pen inking directly over live animated simulations.</li>
          </ul>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <a href="${base}media-player" style="padding: 10px 20px; background: #0284c7; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Launch Lumina Player &rarr;
          </a>
          <a href="${base}learning-zone" style="padding: 10px 20px; background: #0f172a; color: #fff; border-radius: 8px; font-weight: 700; text-decoration: none;">
            Explore Lesson Trajectories &rarr;
          </a>
        </div>
      </div>
    </article>
  `;

  return container;
}

export default renderBlogPage;
