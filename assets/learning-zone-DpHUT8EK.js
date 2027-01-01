import{C as e,a as t,c as n,o,x}from"./boot-core-BroPYLKh.js";import{n as a,t as u}from"./curriculumMesh-DqfAK4Mp.js";import{n as s,t as c}from"./curriculumSimMapping-sEpBAsxY.js";import{i,r}from"./curriculumPackStore-CoEk83Sy.js";import{f}from"./cartridge-vault-D_xirv9j.js";function d(e){return e?e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`):``}function p(){let p=x(),m=document.createElement(`div`);m.className=`learning-zone-stage`,m.style.cssText=`max-width: 1200px; margin: 0 auto; padding: 2rem 1.25rem 4rem; color: var(--stj-text, #0f172a);`;let h=new URLSearchParams(window.location.search),g=(h.get(`stage`)||`All`).replace(/[<>"']/g,``),_=(h.get(`subject`)||`All`).replace(/[<>"']/g,``),v=g||`All`,y=_||`All`,b=(h.get(`q`)||``).slice(0,100),l=h.get(`simOnly`)===`1`,S=h.get(`tab`)===`constellation`?`constellation`:h.get(`tab`)===`simulators`?`simulators`:`curriculum`,C=new Set;function w(e){let t=s(e.topicId,e.topicTitle,e.subjectTitle),n=c(e.topicId),o=C.has(e.urn),x=e.lessons&&e.lessons.length>0;e.questions&&e.questions.length;let a=e.stageId===`ks4`||e.stageTitle.includes(`Key Stage 4`);return`
      <article class="curriculum-unit-card" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.5rem; box-shadow:0 2px 6px rgba(0,0,0,0.03); margin-bottom:1.25rem;">
        <!-- Header row -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:0.75rem;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
              <span style="font-size:0.72rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">
                ${e.stageTitle}
              </span>
              <span style="color:#cbd5e1;">&bull;</span>
              <span style="font-size:0.72rem; font-weight:700; color:#475569;">
                ${e.subjectTitle}
              </span>
              ${a?`
                <span style="font-size:0.68rem; font-weight:800; color:#6d28d9; background:#f3e8ff; border:1px solid #ddd6fe; padding:1px 7px; border-radius:999px;">
                  AQA &bull; Edexcel &bull; OCR
                </span>
              `:``}
              ${e.countryOrRegion?`
                <span style="font-size:0.68rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:1px 8px; border-radius:999px;">
                  🌍 ${d(e.countryOrRegion)}${e.authorOrMinistry?` &bull; ${d(e.authorOrMinistry.split(`/`)[0].trim())}`:``}
                </span>
              `:``}
              <span style="color:#cbd5e1;">&bull;</span>
              <span style="font-size:0.68rem; font-family:monospace; color:#475569; font-weight:600;">
                ${d(e.csn)}
              </span>
            </div>
            <h2 style="font-size:1.35rem; font-weight:800; color:#0f172a; margin:0;">
              ${e.topicTitle}
            </h2>
          </div>

          <!-- Actions -->
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="speak-axiom-btn" data-axiom="${encodeURIComponent(e.axiom)}" title="Read key idea aloud" style="padding:6px 10px; border-radius:6px; background:#f1f5f9; border:1px solid #e2e8f0; font-size:0.8rem; cursor:pointer; color:#475569;">
              🔊 Listen
            </button>
            <a href="${p}revision?tab=flashcards&amp;deck=curriculum-mesh&amp;stage=${encodeURIComponent(e.stageTitle)}" title="Practise key ideas with active-recall flashcards" style="padding:6px 11px; border-radius:6px; background:#f5f3ff; border:1px solid #ddd6fe; color:#5b21b6; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
              <span>🃏 Flashcards</span>
            </a>
            ${a?`
              <a href="${p}revision?tab=exam&amp;subject=${encodeURIComponent(e.subjectTitle.replace(/\s*\(.*\)/,``))}" title="Practise GCSE 6-mark exam questions &amp; mark schemes" style="padding:6px 11px; border-radius:6px; background:#7c3aed; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
                <span>📝 Exam Prep</span>
              </a>
            `:``}
            <a href="${p}practice-lab?stage=${encodeURIComponent(e.stageTitle)}&subject=${encodeURIComponent(e.subjectTitle)}&q=${encodeURIComponent(e.topicTitle)}" title="${n?`Open Interactive Lab Activity`:`Open Practice Lab`}" style="padding:6px 12px; border-radius:6px; background:${n?`#f0fdf4`:`#f8fafc`}; border:1px solid ${n?`#bbf7d0`:`#cbd5e1`}; color:${n?`#166534`:`#0f172a`}; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
              <span>${n?`📊 Interactive Drill`:`🎯 Practice Lab`}</span>
            </a>
            ${t?`
              <a href="${p}player?preset=${t.presetId}" title="${d(t.label)}" style="padding:6px 14px; border-radius:6px; background:#0369a1; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:6px;">
                <span>${t.icon} ${d(t.label)}</span> &rarr;
              </a>
            `:``}
          </div>
        </div>

        <!-- 1. The Core Big Idea -->
        <div style="margin-bottom:12px;">
          <div style="font-size:0.78rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            💡 1. The Core Big Idea
          </div>
          <p style="font-size:0.92rem; color:#1e293b; line-height:1.55; margin:0; font-weight:500;">
            ${e.axiom}
          </p>
        </div>

        <!-- 2. Step-by-Step Method / Reasoning Scaffold -->
        <div style="margin-bottom:12px; background:#f8fafc; border-left:3px solid #0369a1; padding:10px 14px; border-radius:0 8px 8px 0;">
          <div style="font-size:0.76rem; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            📋 2. Step-by-Step Method &amp; Reasoning
          </div>
          <p style="font-size:0.88rem; color:#334155; line-height:1.5; margin:0;">
            ${e.guidedStep}
          </p>
        </div>

        <!-- 3. Cognitive Trap & Misconception Guard -->
        <div style="margin-bottom:12px; background:#fffbeb; border-left:3px solid #f59e0b; padding:10px 14px; border-radius:0 8px 8px 0;">
          <div style="font-size:0.76rem; font-weight:800; color:#92400e; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            ⚠️ 3. Watch Out For This Common Misconception
          </div>
          <p style="font-size:0.88rem; color:#78350f; line-height:1.5; margin:0;">
            ${e.cognitiveTrap}
          </p>
        </div>

        <!-- 4. Everyday Hook / Real World Context -->
        ${e.hook?`
          <div style="font-size:0.82rem; color:#64748b; margin-bottom:12px; display:flex; align-items:flex-start; gap:6px;">
            <span style="font-size:0.9rem;">🌍</span>
            <span><strong>Real-World Application:</strong> ${e.hook}</span>
          </div>
        `:``}

        <!-- Lessons Accordion -->
        ${x?`
          <div style="border-top:1px solid #f1f5f9; padding-top:10px; margin-top:8px;">
            <button type="button" class="toggle-lessons-btn" data-urn="${e.urn}" style="background:none; border:none; font-size:0.8rem; font-weight:700; color:#0369a1; cursor:pointer; padding:0; display:inline-flex; align-items:center; gap:4px;">
              <span>${o?`▼`:`▶`} View ${e.lessons.length} Constituent Oak Lessons</span>
            </button>

            ${o?`
              <div style="margin-top:10px; padding:10px 14px; background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0;">
                <div style="font-size:0.74rem; font-weight:800; color:#64748b; text-transform:uppercase; margin-bottom:8px;">
                  Oak National Curriculum Lesson Sequence:
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  ${e.lessons.map(e=>`
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; color:#1e293b; padding:4px 0; border-bottom:1px dashed #e2e8f0;">
                      <span style="font-weight:600;">${e.title}</span>
                      <span style="font-size:0.72rem; color:#64748b;">Lesson ${e.lessonNumber||`-`}</span>
                    </div>
                  `).join(``)}
                </div>
              </div>
            `:``}
          </div>
        `:``}
      </article>
    `}function T(){let x=function(){let e=b.toLowerCase().trim();return u.filter(t=>{if(v!==`All`&&t.stageTitle!==v||y!==`All`&&t.subjectTitle!==y||l&&!s(t.topicId,t.topicTitle,t.subjectTitle))return!1;if(e){let n=t.topicTitle.toLowerCase().includes(e),o=t.subjectTitle.toLowerCase().includes(e),x=t.axiom.toLowerCase().includes(e),a=t.cognitiveTrap.toLowerCase().includes(e),u=t.csn.toLowerCase().includes(e),s=(t.countryOrRegion||``).toLowerCase().includes(e)||(t.packTitle||``).toLowerCase().includes(e),c=t.lessons.some(t=>t.title.toLowerCase().includes(e));if(!n&&!o&&!x&&!a&&!u&&!s&&!c)return!1}return!0})}();m.innerHTML=`
      ${function(){let e=u.length,t=f.filter(e=>e.isPlayableScene&&e.isCore).length+o().length,n=u.reduce((e,t)=>e+(t.lessons?.length||0),0);return`
      <section style="margin-bottom: 2rem;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:0.75rem;">
          <a href="${p}" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <span style="font-size:0.82rem; color:#0369a1; font-weight:700;">📖 Learning Zone</span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div style="max-width:var(--stj-measure, 68ch);">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
              <span style="font-size:0.75rem; font-weight:800; color:var(--stj-primary, #0369a1); text-transform:uppercase; letter-spacing:0.06em;">
                Expandable Curriculum Library &bull; UK National Curriculum + Your Custom Packs
              </span>
            </div>
            <h1 style="font-size:clamp(1.85rem, 3.2vw, 2.35rem); font-weight:800; color:var(--stj-text, #0f172a); margin:0 0 8px 0; letter-spacing:-0.025em; text-wrap:balance;">
              Curriculum Learning Zone
            </h1>
            <p class="stj-prose" style="font-size:1rem; color:var(--stj-text-muted, #475569); margin:0 0 14px 0;">
              Browse pre-loaded Key Stage 1–4 units—or expand this library without limits by importing your own school CSV/JSON syllabus, overseas Ministry packs, or AI-authored lessons.
            </p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <a href="${p}curriculum-studio?tab=overseas" style="padding:7px 14px; border-radius:8px; background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-weight:800; font-size:0.82rem; text-decoration:none;">
                + Add School / National Syllabus &rarr;
              </a>
              <a href="${p}curriculum-studio" style="padding:7px 14px; border-radius:8px; background:var(--stj-primary-surface, #f0f9ff); border:1px solid var(--stj-primary-border, #bae6fd); color:var(--stj-primary, #0369a1); font-weight:700; font-size:0.82rem; text-decoration:none;">
                ⚡ Draft New Lesson with AI
              </a>
            </div>
          </div>

          <!-- Stats Counter Card -->
          <div style="background:var(--stj-surface, #ffffff); border:1px solid var(--stj-border, #e2e8f0); border-radius:12px; padding:12px 18px; display:flex; gap:20px; align-items:center; font-variant-numeric:tabular-nums;">
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-primary, #0369a1); line-height:1;">${e}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Curriculum Topics</div>
            </div>
            <div style="width:1px; height:28px; background:var(--stj-border, #e2e8f0);"></div>
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-success, #047857); line-height:1;">${n}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Oak Lessons</div>
            </div>
            <div style="width:1px; height:28px; background:var(--stj-border, #e2e8f0);"></div>
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-warning, #b45309); line-height:1;">${t}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Interactive Labs</div>
            </div>
          </div>
        </div>

        <!-- Navigation Tabs Bar -->
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px; flex-wrap:wrap;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="tab-btn-curriculum" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${S===`curriculum`?`#0369a1`:`#cbd5e1`}; background:${S===`curriculum`?`#0369a1`:`#ffffff`}; color:${S===`curriculum`?`#ffffff`:`#334155`};">
              📖 Units &amp; Lessons (${e})
            </button>
            <button type="button" id="tab-btn-simulators" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${S===`simulators`?`#0369a1`:`#cbd5e1`}; background:${S===`simulators`?`#0369a1`:`#ffffff`}; color:${S===`simulators`?`#ffffff`:`#334155`};">
              🎮 Interactive Labs (${t})
            </button>
            <button type="button" id="tab-btn-constellation" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${S===`constellation`?`#0369a1`:`#cbd5e1`}; background:${S===`constellation`?`#0369a1`:`#ffffff`}; color:${S===`constellation`?`#ffffff`:`#334155`};">
              ✨ Topic Map
            </button>
          </div>
          <a href="${p}curriculum-studio?tab=overseas" style="padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.82rem; text-decoration:none; border:1px solid #a7f3d0; background:#ecfdf5; color:#065f46; display:inline-flex; align-items:center; gap:6px;">
            <span>🌍 Overseas &amp; Custom Curriculums${r().length>0?` (${r().length} Installed)`:``}</span> &rarr;
          </a>
        </div>
      </section>
    `}()}
      ${S===`constellation`?`
      <!-- Topic Prerequisite Map View -->
      <section style="background:#090d16; border:1px solid #1e293b; border-radius:16px; padding:2rem; color:#ffffff; margin-bottom:2rem; box-shadow:0 8px 30px rgba(0,0,0,0.3);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:8px;">
          <div>
            <span style="font-size:0.75rem; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.05em;">How Subjects Connect Across Key Stages</span>
            <h2 style="font-size:1.6rem; font-weight:800; margin:2px 0 0;">Curriculum Topic Map</h2>
          </div>
          <span style="font-size:0.75rem; background:#1e293b; color:#34d399; padding:4px 10px; border-radius:999px; font-weight:700;">
            Available 100% Offline
          </span>
        </div>
        <p style="font-size:0.92rem; color:#94a3b8; line-height:1.6; margin:0 0 1.75rem 0; max-width:820px;">
          School topics build on one another across years. See how primary foundations in fractions, forces, and faith lead into GCSE physics, chemistry, and theology.
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:1.25rem;">
          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#38bdf8; font-weight:800; margin-bottom:4px;">MATHEMATICS FOUNDATION</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Fractions &amp; Proportions</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Primary unit fractions $\rightarrow$ Decimal equivalents $\rightarrow$ Ratios &amp; Rates $\rightarrow$ Linear equations &amp; Probability.
            </p>
            <a href="${p}player?preset=fractions" style="font-size:0.8rem; color:#38bdf8; font-weight:700; text-decoration:none;">
              Open Fraction Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#34d399; font-weight:800; margin-bottom:4px;">PHYSICAL SCIENCES</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Kinetic Gas &amp; Thermodynamics</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              States of matter (solid/liquid/gas) $\rightarrow$ Particle collision pressure $\rightarrow$ Boyle's &amp; Charles' Laws $\rightarrow$ Thermal equilibrium.
            </p>
            <a href="${p}player?preset=kinetic-gas" style="font-size:0.8rem; color:#34d399; font-weight:700; text-decoration:none;">
              Open Gas Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#fbbf24; font-weight:800; margin-bottom:4px;">GEOMETRIC REASONING</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Pythagoras' Theorem</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Right-angle triangles $\rightarrow$ Square area equivalence ($a^2+b^2=c^2$) $\rightarrow$ Trigonometry $\rightarrow$ 3D Vector displacement.
            </p>
            <a href="${p}player?preset=pythagoras" style="font-size:0.8rem; color:#fbbf24; font-weight:700; text-decoration:none;">
              Open Pythagoras Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#f472b6; font-weight:800; margin-bottom:4px;">ELECTRICAL PHYSICS</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Circuits &amp; Ohm's Law</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Electron drift charge $\rightarrow$ Series/Parallel current $\rightarrow$ Voltage potential $\rightarrow$ Ohm's resistance ($V = I 	imes R$).
            </p>
            <a href="${p}player?preset=electric-circuits" style="font-size:0.8rem; color:#f472b6; font-weight:700; text-decoration:none;">
              Open Circuit Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#a78bfa; font-weight:800; margin-bottom:4px;">SACRED THEOLOGY &amp; WORSHIP</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">The Liturgy &amp; Eucharist</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Sacred Architecture $\rightarrow$ Table of the Word &amp; Table of Eucharist $\rightarrow$ 7 Sacraments $\rightarrow$ Catholic Social Teaching.
            </p>
            <a href="${p}player?preset=church-tour" style="font-size:0.8rem; color:#a78bfa; font-weight:700; text-decoration:none;">
              Open Church Tour &rarr;
            </a>
          </div>
        </div>
      </section>
    `:S===`simulators`?function(){let e=n().home?.stage?.featuredIds||[],x=new Map(e.map((e,t)=>[e,t])),a=new Map((t().cartridges||[]).map(e=>[e.id,e])),u=new Set,s=[...o(),...f.filter(e=>e.isPlayableScene&&e.isCore)].filter(e=>!e||!e.id||u.has(e.id)?!1:(u.add(e.id),!0)).sort((e,t)=>{let n=x.has(e.id)?x.get(e.id):9999,o=x.has(t.id)?x.get(t.id):9999;return n===o?(e.label||e.id).localeCompare(t.label||t.id):n-o});return`
      <section style="margin-bottom:3rem;">
        <div style="background:linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius:16px; padding:2rem; color:#ffffff; margin-bottom:2rem; border:1px solid #334155;">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
            <span style="font-size:1.6rem;">🎮</span>
            <span style="font-size:0.76rem; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.05em;">
              Hands-On Classroom Models &bull; ${s.length} Live Cartridges &bull; 100% Offline
            </span>
          </div>
          <h2 style="font-size:1.85rem; font-weight:800; color:#ffffff; margin:0 0 8px 0;">
            Interactive Curriculum Labs &amp; Simulators
          </h2>
          <p style="font-size:0.96rem; color:#cbd5e1; max-width:800px; margin:0 0 1.5rem 0; line-height:1.6;">
            Every playable cartridge from the live manifest appears here automatically—science benches, power grids, maths manipulatives, decodable books, languages, and faith walkthroughs.
          </p>

          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:1.25rem;">
            ${s.map(e=>{let t=a.get(e.id),n=t?.icon||(e.type===`App`?`💻`:e.type===`Slide`?`📖`:`⚡`),o=t?.desc||`${e.subject||`Curriculum`} interactive cartridge (${e.stage||`All Stages`}).`;return`
              <div style="background:#090d16; border:1px solid #1e293b; border-radius:12px; padding:1.25rem; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:1.4rem;">${d(n)}</span>
                    <span style="font-size:0.68rem; background:#1e293b; color:#38bdf8; padding:2px 8px; border-radius:4px; font-weight:700;">
                      ${d(e.type||`Sim`)} &bull; Interactive
                    </span>
                  </div>
                  <h3 style="font-size:1.05rem; font-weight:800; color:#f8fafc; margin:0 0 6px 0;">
                    ${d(e.label)}
                  </h3>
                  <div style="font-size:0.75rem; color:#94a3b8; margin-bottom:8px;">
                    ${d(e.stage||`CURRICULUM`)} &bull; ${d(e.subject||`General`)}
                  </div>
                  <p style="font-size:0.8rem; color:#94a3b8; line-height:1.4; margin:0 0 12px 0;">
                    ${d(o.slice(0,120))}${o.length>120?`...`:``}
                  </p>
                </div>
                <a href="${p}player?preset=${encodeURIComponent(e.id)}" style="display:block; text-align:center; padding:8px 12px; border-radius:6px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.82rem; text-decoration:none;">
                  Open Interactive Lab &rarr;
                </a>
              </div>
            `}).join(``)}
          </div>
        </div>
      </section>
    `}():`
          ${function(e){let{stages:t,subjects:n}=function(){let e=[`Key Stage 1`,`Key Stage 2`,`Key Stage 3`,`Key Stage 4`],t=new Set,n=new Set;u.forEach(o=>{o.stageTitle&&!e.includes(o.stageTitle)&&t.add(o.stageTitle),o.subjectTitle&&n.add(o.subjectTitle)});let o=[`All`,...e,...Array.from(t)],x=[`All`,...Array.from(n).sort()];return v!==`All`&&!o.includes(v)&&t.size>0&&(v=`All`),{stages:o,subjects:x}}();return`
      <!-- Filters and Search Toolbar -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem 1.5rem; margin-bottom:1.75rem; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
        <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; justify-content:space-between;">
          <!-- Left Controls: Stage & Subject dropdowns -->
          <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
            <div style="display:flex; align-items:center; gap:6px;">
              <label for="filter-stage-select" style="font-size:0.82rem; font-weight:700; color:#475569;">Stage / Grade:</label>
              <select id="filter-stage-select" style="padding:6px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;">
                ${t.map(e=>`<option value="${d(e)}" ${e===v?`selected`:``}>${d(e)}</option>`).join(``)}
              </select>
            </div>

            <div style="display:flex; align-items:center; gap:6px;">
              <label for="filter-subject-select" style="font-size:0.82rem; font-weight:700; color:#475569;">Subject:</label>
              <select id="filter-subject-select" style="padding:6px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;">
                ${n.map(e=>`<option value="${d(e)}" ${e===y?`selected`:``}>${d(e)}</option>`).join(``)}
              </select>
            </div>

            <!-- Sim only checkbox -->
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; font-weight:700; color:#0369a1; cursor:pointer; margin-left:6px;">
              <input type="checkbox" id="filter-sim-only" ${l?`checked`:``} style="cursor:pointer;" />
              <span>🎮 Has Interactive Lab</span>
            </label>
          </div>

          <!-- Right Controls: Live Search -->
          <div style="flex:1; min-width:240px; max-width:380px; position:relative;">
            <input 
              type="text" 
              id="filter-search-input" 
              value="${d(b)}" 
              placeholder="Search topics, key ideas, or misconceptions..." 
              style="width:100%; box-sizing:border-box; padding:8px 36px 8px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a;"
            />
            ${b?`
              <button type="button" id="clear-search-btn" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; color:#94a3b8; font-size:0.9rem; cursor:pointer;">✕</button>
            `:``}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; font-size:0.78rem; color:#64748b;">
          <span>Showing <strong>${e}</strong> curriculum units matching current filter</span>
          ${v!==`All`||y!==`All`||b||l?`
            <button type="button" id="reset-filters-btn" style="background:none; border:none; color:#0369a1; font-weight:700; cursor:pointer; text-decoration:underline;">
              Reset all filters
            </button>
          `:``}
        </div>
      </section>
    `}(x.length)}
          <div id="learning-zone-units-list">
            ${x.length>0?x.map(w).join(``):`
              <div style="text-align:center; padding:3rem 1rem; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px;">
                <div style="font-size:2rem; margin-bottom:0.5rem;">🔍</div>
                <h3 style="font-size:1.1rem; font-weight:700; color:#0f172a; margin:0 0 6px 0;">No curriculum units found</h3>
                <p style="font-size:0.86rem; color:#64748b; margin:0 0 1rem 0;">
                  No topics match your current filter selection. Try clearing your search or picking 'All' Key Stages.
                </p>
                <button type="button" id="empty-reset-btn" style="padding:6px 14px; border-radius:6px; background:#0369a1; color:#fff; border:none; font-weight:700; font-size:0.82rem; cursor:pointer;">
                  Clear All Filters
                </button>
              </div>
            `}
          </div>
        `}
    `,m.querySelector(`#tab-btn-curriculum`)?.addEventListener(`click`,()=>{S=`curriculum`,T()}),m.querySelector(`#tab-btn-simulators`)?.addEventListener(`click`,()=>{S=`simulators`,T()}),m.querySelector(`#tab-btn-constellation`)?.addEventListener(`click`,()=>{S=`constellation`,T()});let a=m.querySelector(`#filter-stage-select`);a?.addEventListener(`change`,()=>{v=a.value,T()});let c=m.querySelector(`#filter-subject-select`);c?.addEventListener(`change`,()=>{y=c.value,T()});let i=m.querySelector(`#filter-sim-only`);i?.addEventListener(`change`,()=>{l=i.checked,T()});let h=m.querySelector(`#filter-search-input`);h?.addEventListener(`input`,()=>{b=h.value,T();let e=m.querySelector(`#filter-search-input`);e&&(e.focus(),e.setSelectionRange(b.length,b.length))}),m.querySelector(`#clear-search-btn`)?.addEventListener(`click`,()=>{b=``,T()});let g=()=>{v=`All`,y=`All`,b=``,l=!1,T()};m.querySelector(`#reset-filters-btn`)?.addEventListener(`click`,g),m.querySelector(`#empty-reset-btn`)?.addEventListener(`click`,g),m.querySelectorAll(`.speak-axiom-btn`).forEach(t=>{t.addEventListener(`click`,()=>{(function(t){if(!(`speechSynthesis`in window))return;window.speechSynthesis.cancel(),e({subtitle:t,isSpeaking:!0});let n=new SpeechSynthesisUtterance(t);n.rate=.9,n.pitch=1,n.lang=`en-GB`,n.onend=()=>e({isSpeaking:!1}),n.onerror=()=>e({isSpeaking:!1}),window.speechSynthesis.speak(n)})(decodeURIComponent(t.getAttribute(`data-axiom`)||``))})}),m.querySelectorAll(`.toggle-lessons-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-urn`);t&&(C.has(t)?C.delete(t):C.add(t),T())})})}let E=()=>{m.isConnected?(g&&g!==`All`&&u.some(e=>e.stageTitle===g)&&(v=g),T()):window.removeEventListener(`curriculum_mesh_updated`,E)};return window.addEventListener(`curriculum_mesh_updated`,E),i().then(()=>{a()}),T(),m}export{p as default,p as renderLearningZonePage};