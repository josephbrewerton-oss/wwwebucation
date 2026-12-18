const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-jYjQ8LOB.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sharedRenderBoundary-BOMSrmIz.js","assets/boot-core-C251ST24.js"])))=>i.map(i=>d[i]);
import{C as e,E as t,_ as n,c as r,d as i,h as a,i as ee,j as te,n as ne,o as re,p as ie,r as ae,u as o,v as s}from"./boot-core-C251ST24.js";import{h as c}from"./cartridge-vault-D2-hGWGD.js";function l(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function oe(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function u(){let u=a(),d=document.createElement(`div`);d.className=`home-landing-stage`;let f=null,p=null,m=null;function h(){f&&=(f(),null),p&&=(p(),null),m!==null&&(clearTimeout(m),m=null)}function g(e){m!==null&&(clearTimeout(m),m=null);let t=typeof document<`u`&&document.querySelector(`native-bsl-interpreter`)?60:480;m=window.setTimeout(()=>{m=null,s()&&n({subtitle:e,isSpeaking:!0})},t)}function _(){h();let n=re().home,a=ee(),o=ne()===`lumina`,m=s(),_=new Set(c.map(e=>e.id)),v=[...(ae().cartridges||[]).filter(e=>e&&e.id&&!_.has(e.id)&&e.type!==`Data`).map(e=>({id:e.id,base:e.id,type:e.type||`Sim`,kind:`lab`,isPlayableScene:!0,label:e.title||e.id,stage:e.stage||`CURRICULUM`,subject:e.subject||e.category||`Science`,section:e.section||`Curriculum Cartridges`,mount:e.mount,isCore:!0,tier:e.tier||`core`})),...c.filter(e=>e.isPlayableScene&&e.isCore)],y=[...a,...v].map(e=>({id:e.id,base:e.base||e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:oe(e),externalUrl:e.externalUrl})),b=n.stage.featuredIds||[],x=new Map(b.map((e,t)=>[e,t])),se=new Set(b),S=[...a.map(e=>y.find(t=>t.id===e.id)).filter(e=>!!e),...b.map(e=>y.find(t=>t.id===e)).filter(e=>!!e),...y.filter(e=>!se.has(e.id)&&!e.externalUrl)],C=y.length,ce=y.filter(e=>e.pack===`stem`).length,le=y.filter(e=>e.pack===`literacy`).length,ue=y.filter(e=>e.pack===`catholic`).length,w=a.length,T={totalPlayable:C,stemCount:ce,literacyCount:le,catholicCount:ue,externalCount:w},E=[...w>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...n.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],D=w>0?`external`:E[0]?.id||`featured`,O=(D===`external`?y.find(e=>e.pack===`external`):S[0])||y[0],k=O?.id||`welcome`;function de(e){return e===`featured`?S.slice(0,12):y.filter(t=>t.pack===e).sort((e,t)=>(x.has(e.id)?x.get(e.id):9999)-(x.has(t.id)?x.get(t.id):9999))}function A(e,t){return e?.externalUrl?`${u}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${u}player.html?preset=${encodeURIComponent(t)}`}function j(e,t){return e?.externalUrl?`${u}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${u}media-player?preset=${encodeURIComponent(t)}`}let fe=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`,pe=o?`Preview Educational Sample Site (St Joseph's) →`:`← Back to Lumina Player Showcase`;d.innerHTML=`
      <!-- 0. Live Demo Site & Sample Set Context Strip -->
      <aside aria-label="Demo site notice" style="max-width: 1180px; margin: 0.85rem auto 0; padding: 0.65rem 1rem; border-radius: 10px; background: ${o?`#f8fafc`:`#eff6ff`}; border: 1px solid ${o?`#cbd5e1`:`#93c5fd`}; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; color: #1e293b;">
        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <strong style="color: ${o?`#0f172a`:`#1d4ed8`}; font-weight: 800; letter-spacing: 0.01em;">
            ${o?`TEST BED & DEMO SANDBOX`:`SAMPLE SITE VIEW`}
          </strong>
          <span aria-hidden="true" style="color: #94a3b8;">&middot;</span>
          <span>
            ${o?`This site demonstrates <strong>Lumina Player</strong> (<em>Bring your media to life, your way.</em>) by hosting a complete ${C}-module educational portal (St Joseph's Curriculum) as a live sample set.`:`You are previewing <strong>St Joseph's Curriculum</strong> (${C} modules)—an educational sample site hosted on <strong>Lumina Player</strong> to show white-label deployment.`}
          </span>
        </div>
        <button
          type="button"
          id="home-hero-skin-switch"
          style="background: ${o?`#0f172a`:`#1d4ed8`}; color: #ffffff; border: none; border-radius: 6px; padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap;">
          ${l(pe)}
        </button>
      </aside>

      <!-- 1. Engine-First Hero -->
      <header class="home-hero">
        <div class="home-kicker">
          ${(n.kickerItems||[]).map(e=>`<span>${l(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
        </div>

        <h1>${l(n.heroHeadline)}</h1>

        <p class="home-hero-lead">
          ${l(r(n.heroLeadTemplate,T))}
        </p>

        <div class="home-cta-row">
          <button
            type="button"
            id="home-hero-one-touch-demo"
            class="home-btn-primary"
            style="cursor: pointer; border: none;"
            title="Launch the 150-in-1 Lab inside Lumina Player with the live 60 FPS BSL vector avatar in one click">
            ⚡ 1-Touch Live Demo (Player + BSL)
          </button>
          ${(n.heroCtas||[]).map(e=>`
            <a href="${u}${l(e.path)}" class="${fe(e.variant===`primary`?`dark`:e.variant)}">${l(e.label)}</a>
          `).join(``)}
        </div>

        <!-- Quick Secondary Links -->
        <div class="home-secondary-links" style="align-items: center;">
          ${(n.heroSecondaryLinks||[]).map(e=>`
            <a href="${e.isAnchor?l(e.href||`#`):`${u}${l(e.path||``)}`}">${l(r(e.label,T))}</a>
          `).join(``)}
        </div>
      </header>

      <!-- 1b. Student Quick-Start Doorway (Shown only when configured in active manifest) -->
      ${n.studentPathways&&(n.studentPathways.stages||[]).length>0?`
      <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
        <div class="home-student-head">
          <div>
            <div class="home-student-eyebrow">${l(n.studentPathways.eyebrow)}</div>
            <h2 id="heading-student-quickstart">${l(n.studentPathways.heading)}</h2>
          </div>
          <a href="${u}${l(n.studentPathways.profilePath)}" class="home-card-link">${l(n.studentPathways.profileLabel)}</a>
        </div>

        <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
          ${n.studentPathways.stages.map((e,t)=>`
            <button type="button" class="home-student-tab" data-stage-idx="${t}" aria-pressed="${String(t===1)}">
              <strong>${l(e.label)}</strong>
              <span>${l(e.ageRange)}</span>
            </button>
          `).join(``)}
        </div>

        <div id="home-student-panel" class="home-student-panel"></div>
      </section>
      `:``}

      <!-- 2. Live Engine Stage with 1-Touch Demo, Live BSL Avatar & Pack Switcher -->
      <section id="featured-simulations" class="home-stage-shell" aria-label="Live Lumina Engine Demo">
        <div class="home-stage-header">
          <div>
            <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
              ${l(r(n.stage.subtitleTemplate,T))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${l(n.stage.title)}</strong>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button
              type="button"
              id="home-btn-stage-bsl"
              aria-pressed="${String(m)}"
              title="Toggle the ~64 KB 60 FPS procedural BSL / Makaton / ASL vector avatar live on stage"
              style="padding: 8px 13px; font-size: 0.82rem; background: ${m?`#0284c7`:`#111827`}; color: #ffffff; border: 1px solid ${m?`#38bdf8`:`#334155`}; border-radius: 8px; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖐️ Live BSL Avatar: ${m?`ON`:`OFF`}
            </button>
            <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 240px;">
            </select>
            <a id="open-full-activity" href="${l(j(O,k))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
              Open in Lumina &nearr;
            </a>
          </div>
        </div>

        <!-- 1-Touch Pitch & Demo Beats Bar -->
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 8px 12px; margin-bottom: 10px; border-radius: 8px; background: #0f172a; border: 1px solid #1e293b;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em;">1-Touch Demo:</span>
            <button type="button" id="home-demo-beat-1" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #0369a1; color: #ffffff; border: 1px solid #38bdf8; cursor: pointer;">
              ⚡ 1. Electronics Lab + BSL
            </button>
            <button type="button" id="home-demo-beat-2" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #e2e8f0; border: 1px solid #334155; cursor: pointer;">
              🖐️ 2. BSL Fingerspelling Lab
            </button>
            <button type="button" id="home-demo-beat-3" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #e2e8f0; border: 1px solid #334155; cursor: pointer;">
              🧱 3. Isometric 3D Bricks
            </button>
            <button type="button" id="home-demo-beat-skin" style="padding: 5px 10px; font-size: 0.76rem; font-weight: 700; border-radius: 6px; background: #1e293b; color: #fde68a; border: 1px solid #854d0e; cursor: pointer;">
              ${o?`🏫 4. Preview Sample School Skin`:`✦ 4. Back to Lumina Showcase`}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${o?`Lumina Player Demo · Hosting Educational Sample Set`:`Educational Sample Site (St Joseph's) · Powered by Lumina Player`}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${E.map(e=>`
            <button type="button" class="home-pack-tab" data-pack="${l(e.id)}" aria-pressed="${String(e.id===D)}">${l(r(e.labelTemplate,T))}</button>
          `).join(``)}
        </div>

        <!-- Quick Cartridge Selector Buttons -->
        <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

        <!-- Live Pure-SVG Stage (Static Vector Facade -> Instant Hydration on Interaction) -->
        <div style="position: relative; border-radius: 12px; overflow: hidden; height: 500px; background: #090d16; border: 1px solid #1e293b;">
          <div id="stage-facade" role="button" tabindex="0" aria-label="Launch interactive vector cartridge: ${l(O?.title||k)}" style="position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: radial-gradient(circle at 50% 45%, #111c33 0%, #090d16 80%);">
            <img
              id="stage-facade-img"
              src="${u}cartridges/${l(O?.base||k)}.svg"
              alt="${l(O?.title||k)} vector preview"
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
              ${l((O?.title||k).split(`:`)[0])} · Click to boot offline SVG runtime (0 external calls)
            </span>
          </div>
          <div id="stage-loading-banner" style="position: absolute; inset: 0; display: none; align-items: center; justify-content: center; color: #94a3b8; font-size: 0.9rem; font-weight: 600; pointer-events: none; z-index: 1;">
            Loading interactive vector cartridge...
          </div>
          <iframe
            id="stage-viewport"
            src="about:blank"
            data-initial-src="${l(A(O,k))}"
            style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: none; background: transparent;"
            title="Live Lumina Player Stage">
          </iframe>
        </div>
      </section>

      <!-- 3. How Cartridges Are Created -->
      ${(n.howItWorks.cards||[]).length>0||(n.howItWorks.proofStrip||[]).length>0?`
      <section class="home-section" aria-labelledby="heading-how-it-works">
        <div class="home-section-head">
          <div>
            <h2 id="heading-how-it-works">${l(n.howItWorks.heading)}</h2>
            <p>${l(n.howItWorks.subheading)}</p>
          </div>
        </div>

        <div class="home-grid-3">
          ${(n.howItWorks.cards||[]).map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-index">${l(e.index)}</div>
                <h3>${l(e.title)}</h3>
                <p>${l(e.body)}</p>
              </div>
              <a href="${u}${l(e.linkPath)}" class="home-card-link">${l(e.linkLabel)}</a>
            </article>
          `).join(``)}
        </div>

        ${(n.howItWorks.proofStrip||[]).length>0?`
        <div class="home-proof-strip" aria-label="Measured engine footprint">
          ${n.howItWorks.proofStrip.map(e=>`
            <div class="home-proof-cell">
              <span class="home-proof-value">${l(e.value)}</span>
              <span class="home-proof-label">${l(e.label)}</span>
            </div>
          `).join(``)}
        </div>
        `:``}
      </section>
      `:``}

      <!-- 3b. Open Cartridge Engine vs Typical Cloud EdTech -->
      ${n.comparison&&(n.comparison.rows||[]).length>0?`
      <section class="home-section" aria-labelledby="heading-comparison">
        <div class="home-section-head">
          <div>
            <h2 id="heading-comparison">${l(n.comparison.heading)}</h2>
            <p>${l(n.comparison.subheading)}</p>
          </div>
        </div>

        <div class="home-compare-wrap">
          <table class="home-compare-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">${l(n.comparison.otherColumnLabel)}</th>
                <th scope="col" class="home-compare-ours-head">${l(n.comparison.thisColumnLabel)}</th>
              </tr>
            </thead>
            <tbody>
              ${n.comparison.rows.map(e=>`
                <tr>
                  <th scope="row">${l(e.aspect)}</th>
                  <td class="home-compare-other">${l(e.other)}</td>
                  <td class="home-compare-ours">${l(e.ours)}</td>
                </tr>
              `).join(``)}
            </tbody>
          </table>
        </div>
      </section>
      `:``}

      <!-- 4. Pre-Loaded Curriculum Packs -->
      ${(n.installedPacks.cards||[]).length>0?`
      <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
        <div class="home-section-head">
          <div>
            <h2 id="heading-installed-packs">${l(r(n.installedPacks.heading,T))}</h2>
            <p>${l(r(n.installedPacks.subheading,T))}</p>
          </div>
          ${n.installedPacks.actionLabel?`<a href="${u}${l(n.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${l(n.installedPacks.actionPath)}">${l(n.installedPacks.actionLabel)}</a>`:``}
        </div>

        <div class="home-grid-3">
          ${n.installedPacks.cards.map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-meta">${l(r(e.metaTemplate,T))}</div>
                <h3>${l(e.title)}</h3>
                <p>${l(e.body)}</p>
              </div>
              <div>
                <a href="${u}${l(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${l(e.primaryLabel)}</a>
                ${(e.sublinks||[]).length>0?`
                  <div class="home-sublinks">
                    ${e.sublinks.map(e=>`<a href="${u}${l(e.path)}">${l(e.label)}</a>`).join(``)}
                  </div>
                `:``}
              </div>
            </article>
          `).join(``)}
        </div>
      </section>
      `:``}

      <!-- 5. Open Access & Safeguarding Guarantees -->
      ${(n.trustBand||[]).length>0?`
      <section class="home-trust-band" aria-label="Platform guarantees">
        ${n.trustBand.map(e=>`
          <div>
            <h3>${l(e.heading)}</h3>
            <p>${l(r(e.body,T))}</p>
          </div>
        `).join(``)}
      </section>
      `:``}
    `;let M=n.studentPathways?.stages||[],N=d.querySelector(`#home-student-panel`),P=d.querySelectorAll(`.home-student-tab`);function F(e){let t=M[e]||M[0];t&&N&&(P.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),N.innerHTML=`
        <p class="home-student-summary">${l(t.summary)}</p>
        <div class="home-student-actions">
          ${(t.actions||[]).map(e=>`
            <a href="${u}${l(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${l(e.label)} &rarr;</a>
          `).join(``)}
        </div>
      `)}M.length>0&&(F(+(M.length>1)),P.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);F(Number.isFinite(t)?t:0)})}));let I=d.querySelector(`#featured-simulations`),L=d.querySelector(`#stage-viewport`),R=d.querySelector(`#sim-selector`),z=d.querySelector(`#sim-pill-nav`),B=d.querySelector(`#open-full-activity`),V=d.querySelectorAll(`.home-pack-tab`),H=d.querySelector(`#home-btn-stage-bsl`),U=d.querySelector(`#home-demo-status`);function me(e){H&&(H.setAttribute(`aria-pressed`,String(e)),H.style.background=e?`#0284c7`:`#111827`,H.style.borderColor=e?`#38bdf8`:`#334155`,H.textContent=`🖐️ Live BSL Avatar: ${e?`ON`:`OFF`}`)}p=t(e=>{me(e);try{L?.contentWindow?.postMessage({type:`SET_BSL`,enabled:e},`*`)}catch{}});function W(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);k=t,O=y.find(e=>e.id===t),L&&(L.style.display=`block`,L.src=A(O,t)),J&&(J.style.display=`none`),X&&(X.style.display=`flex`),R&&(R.value=t),B&&(B.href=j(O,t)),z?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))}),Q()}function G(t,n,r,i,a=!1){(k!==t||L&&L.getAttribute(`src`)===`about:blank`)&&W(t),n&&(s()||e(!0),g(r)),U&&(U.textContent=i),a&&I&&window.requestAnimationFrame(()=>{I.scrollIntoView({behavior:`smooth`,block:`start`})})}let K=async()=>{let e=o?`stjosephs`:`lumina`;U&&(U.textContent=`Switching manifest live...`),await i(e)};d.querySelector(`#home-hero-one-touch-demo`)?.addEventListener(`click`,()=>{G(`electronic-project-lab`,!0,`Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with British Sign Language.`,`Live Demo Active · 150-in-1 Lab (~12 KB) + 60 FPS Vector BSL Avatar`,!0)}),d.querySelector(`#home-hero-skin-switch`)?.addEventListener(`click`,()=>{K()}),d.querySelector(`#home-demo-beat-1`)?.addEventListener(`click`,()=>{G(`electronic-project-lab`,!0,`Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.`,`Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Live BSL Avatar`)}),d.querySelector(`#home-demo-beat-2`)?.addEventListener(`click`,()=>{G(`bsl-fingerspelling`,!0,`Hello! This procedural British Sign Language avatar runs at sixty frames per second in sixty four kilobytes with zero video.`,`Beat 2 · Procedural BSL Avatar (~64 KB) + Interactive Signing Lab`)}),d.querySelector(`#home-demo-beat-3`)?.addEventListener(`click`,()=>{G(`modular-bricks`,!1,``,`Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)`)}),d.querySelector(`#home-demo-beat-skin`)?.addEventListener(`click`,()=>{K()}),H?.addEventListener(`click`,()=>{if(te()){let e=O?.title||`Lumina interactive vector lab`;g(`Now signing live for ${e}. Powered by Lumina.`),U&&(U.textContent=`BSL Avatar active · Signing "${e.split(`:`)[0]}"`)}}),d.querySelectorAll(`a[data-skin-action]`).forEach(e=>{let t=e.dataset.skinAction||``;(t===`?skin=stjosephs`||t===`?skin=lumina`)&&e.addEventListener(`click`,e=>{e.preventDefault(),i(t===`?skin=lumina`?`lumina`:`stjosephs`)})});function q(e=!1){if(!R||!z)return;let t=de(D);t.length>0&&!t.some(e=>e.id===k)&&(O=t[0],k=t[0].id,e&&W(k)),R.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===k&&(t.selected=!0),R.appendChild(t)}z.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===k)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>W(e.id),z.appendChild(t)}}V.forEach(e=>{e.addEventListener(`click`,()=>{D=e.dataset.pack||`featured`,V.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),q(!0)})}),R?.addEventListener(`change`,e=>{W(e.target.value)}),q(!1);let J=d.querySelector(`#stage-facade`),Y=d.querySelector(`#stage-launch-label`),X=d.querySelector(`#stage-loading-banner`),Z=!1;function Q(){Z||(Z=!0,ie(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-jYjQ8LOB.js`).then(e=>e.s);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2,3])).then(({bindEmbeddedPlayerAdapter:e})=>{d.isConnected&&(f=e({getIframe:()=>L,getActivePreset:()=>k,onLoadPreset:e=>W(e)}))}).catch(()=>{}))}L?.addEventListener(`load`,()=>{L.getAttribute(`src`)!==`about:blank`&&(J&&(J.style.display=`none`),X&&(X.style.display=`none`))});let $=()=>{L&&L.isConnected&&(Y&&(Y.textContent=`Booting Vector Engine...`),L.getAttribute(`src`)===`about:blank`&&(L.style.display=`block`,X&&(X.style.display=`flex`),L.src=A(O,k)),J&&(J.style.display=`none`),Q())};J?.addEventListener(`click`,$),J?.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),$())})}_();let v=o(()=>{d.isConnected&&_()});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(d)||(h(),v(),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return d}export{u as default,u as renderHomePage};