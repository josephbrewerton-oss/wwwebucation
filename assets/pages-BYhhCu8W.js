const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-DlwXvEaV.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sharedRenderBoundary-KsBnrxwG.js","assets/boot-core-CzZS680E.js"])))=>i.map(i=>d[i]);
import{C as e,E as t,_ as n,c as r,d as i,h as a,i as ee,j as te,n as ne,o as re,p as ie,u as o,v as s}from"./boot-core-CzZS680E.js";import{h as c}from"./cartridge-vault-DLlf6zKv.js";function l(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function ae(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function u(){let u=a(),d=document.createElement(`div`);d.className=`home-landing-stage`;let f=null,p=null,m=null;function h(){f&&=(f(),null),p&&=(p(),null),m!==null&&(clearTimeout(m),m=null)}function g(e){m!==null&&(clearTimeout(m),m=null);let t=typeof document<`u`&&document.querySelector(`native-bsl-interpreter`)?60:480;m=window.setTimeout(()=>{m=null,s()&&n({subtitle:e,isSpeaking:!0})},t)}function _(){h();let n=re().home,a=ee(),o=ne()===`lumina`,m=s(),_=c.filter(e=>e.isPlayableScene&&e.isCore),v=new Set,y=[];for(let e of[...a,..._])e&&e.id&&!v.has(e.id)&&(v.add(e.id),y.push(e));let b=y.map(e=>({id:e.id,base:e.base||e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:ae(e),externalUrl:e.externalUrl})),x=n.stage.featuredIds||[],S=new Map(x.map((e,t)=>[e,t])),oe=new Set(x),C=[...b.filter(e=>!!e.externalUrl),...x.map(e=>b.find(t=>t.id===e)).filter(e=>!!e),...b.filter(e=>!oe.has(e.id)&&!e.externalUrl)],w=b.length,se=b.filter(e=>e.pack===`stem`).length,ce=b.filter(e=>e.pack===`literacy`).length,le=b.filter(e=>e.pack===`catholic`).length,T=b.filter(e=>e.pack===`external`).length,ue=new Set(c.map(e=>e.id)),de=b.filter(e=>e.pack===`external`&&!ue.has(e.id)).length,E=c.length+de,D={totalPlayable:w,totalCompiled:E,stemCount:se,literacyCount:ce,catholicCount:le,externalCount:T},O=[...T>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...n.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],k=T>0?`external`:O[0]?.id||`featured`,A=(k===`external`?b.find(e=>e.pack===`external`):C[0])||b[0],j=A?.id||`welcome`;function et(e){return e===`featured`?C.slice(0,12):b.filter(t=>t.pack===e).sort((e,t)=>(S.has(e.id)?S.get(e.id):9999)-(S.has(t.id)?S.get(t.id):9999))}function M(e,t){return e?.externalUrl?`${u}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${u}player.html?preset=${encodeURIComponent(t)}`}function N(e,t){return e?.externalUrl?`${u}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${u}media-player?preset=${encodeURIComponent(t)}`}let tt=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`,nt=o?`Preview Educational Sample Site (St Joseph's) →`:`← Back to Lumina Player Showcase`;d.innerHTML=`
      <!-- 0. Live Demo Site & Sample Set Context Strip -->
      <aside class="home-demo-notice" aria-label="Demo site notice" style="max-width: 1180px; margin: 0.85rem auto 0; padding: 0.65rem 1rem; border-radius: 10px; background: ${o?`#f8fafc`:`#eff6ff`}; border: 1px solid ${o?`#cbd5e1`:`#93c5fd`}; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; color: #1e293b;">
        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <strong style="color: ${o?`#0f172a`:`#1d4ed8`}; font-weight: 800; letter-spacing: 0.01em;">
            ${o?`TEST BED & DEMO SANDBOX`:`SAMPLE SITE VIEW`}
          </strong>
          <span aria-hidden="true" style="color: #94a3b8;">&middot;</span>
          <span>
            ${o?`This site demonstrates <strong>Lumina Player</strong> (<em>Bring your media to life, your way.</em>) by hosting a complete ${E}-module educational portal (${w} interactive cartridges — St Joseph's Curriculum) as a live sample set.`:`You are previewing <strong>St Joseph's Curriculum</strong> (${E} compiled modules · ${w} interactive cartridges)—an educational sample site hosted on <strong>Lumina Player</strong> to show white-label deployment.`}
          </span>
        </div>
        <button
          type="button"
          id="home-hero-skin-switch"
          style="background: ${o?`#0f172a`:`#1d4ed8`}; color: #ffffff; border: none; border-radius: 6px; padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap;">
          ${l(nt)}
        </button>
      </aside>

      <!-- 1. Engine-First Hero -->
      <header class="home-hero">
        <div class="home-kicker">
          ${(n.kickerItems||[]).map(e=>`<span>${l(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
        </div>

        <h1>${l(n.heroHeadline)}</h1>

        <p class="home-hero-lead">
          ${l(r(n.heroLeadTemplate,D))}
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
            <a href="${u}${l(e.path)}" class="${tt(e.variant===`primary`?`dark`:e.variant)}">${l(e.label)}</a>
          `).join(``)}
        </div>

        <!-- Quick Secondary Links -->
        <div class="home-secondary-links" style="align-items: center;">
          ${(n.heroSecondaryLinks||[]).map(e=>`
            <a href="${e.isAnchor?l(e.href||`#`):`${u}${l(e.path||``)}`}">${l(r(e.label,D))}</a>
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
              ${l(r(n.stage.subtitleTemplate,D))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${l(n.stage.title)}</strong>
          </div>

          <div class="home-stage-header-actions" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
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
            <a id="open-full-activity" href="${l(N(A,j))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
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
              ${o?`🏫 4. Preview Sample School Skin`:`✦ 4. Back to Lumina Showcase`}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${o?`Lumina Player Demo · Hosting Educational Sample Set`:`Educational Sample Site (St Joseph's) · Powered by Lumina Player`}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${O.map(e=>`
            <button type="button" class="home-pack-tab" data-pack="${l(e.id)}" aria-pressed="${String(e.id===k)}">${l(r(e.labelTemplate,D))}</button>
          `).join(``)}
        </div>

        <!-- Quick Cartridge Selector Buttons -->
        <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

        <!-- Live Pure-SVG Stage (Static Vector Facade -> Instant Hydration on Interaction) -->
        <div class="home-stage-viewport-wrap" style="position: relative; border-radius: 12px; overflow: hidden; height: 500px; background: #090d16; border: 1px solid #1e293b;">
          <div id="stage-facade" role="button" tabindex="0" aria-label="Launch interactive vector cartridge: ${l(A?.title||j)}" style="position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: radial-gradient(circle at 50% 45%, #111c33 0%, #090d16 80%);">
            <img
              id="stage-facade-img"
              src="${u}cartridges/${l(A?.base||j)}.svg"
              alt="${l(A?.title||j)} vector preview"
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
              ${l((A?.title||j).split(`:`)[0])} · Click to boot offline SVG runtime (0 external calls)
            </span>
          </div>
          <div id="stage-loading-banner" style="position: absolute; inset: 0; display: none; align-items: center; justify-content: center; color: #94a3b8; font-size: 0.9rem; font-weight: 600; pointer-events: none; z-index: 1;">
            Loading interactive vector cartridge...
          </div>
          <iframe
            id="stage-viewport"
            src="about:blank"
            data-initial-src="${l(M(A,j))}"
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
              <span class="home-proof-value">${l(r(e.value,D))}</span>
              <span class="home-proof-label">${l(r(e.label,D))}</span>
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
            <h2 id="heading-installed-packs">${l(r(n.installedPacks.heading,D))}</h2>
            <p>${l(r(n.installedPacks.subheading,D))}</p>
          </div>
          ${n.installedPacks.actionLabel?`<a href="${u}${l(n.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${l(n.installedPacks.actionPath)}">${l(n.installedPacks.actionLabel)}</a>`:``}
        </div>

        <div class="home-grid-3">
          ${n.installedPacks.cards.map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-meta">${l(r(e.metaTemplate,D))}</div>
                <h3>${l(e.title)}</h3>
                <p>${l(r(e.body,D))}</p>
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
            <p>${l(r(e.body,D))}</p>
          </div>
        `).join(``)}
      </section>
      `:``}
    `;let P=n.studentPathways?.stages||[],F=d.querySelector(`#home-student-panel`),I=d.querySelectorAll(`.home-student-tab`);function L(e){let t=P[e]||P[0];t&&F&&(I.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),F.innerHTML=`
        <p class="home-student-summary">${l(t.summary)}</p>
        <div class="home-student-actions">
          ${(t.actions||[]).map(e=>`
            <a href="${u}${l(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${l(e.label)} &rarr;</a>
          `).join(``)}
        </div>
      `)}P.length>0&&(L(+(P.length>1)),I.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);L(Number.isFinite(t)?t:0)})}));let R=d.querySelector(`#featured-simulations`),z=d.querySelector(`#stage-viewport`),B=d.querySelector(`#sim-selector`),V=d.querySelector(`#sim-pill-nav`),H=d.querySelector(`#open-full-activity`),U=d.querySelectorAll(`.home-pack-tab`),W=d.querySelector(`#home-btn-stage-bsl`),G=d.querySelector(`#home-demo-status`);p=t(e=>{{let t=e;W&&(W.setAttribute(`aria-pressed`,String(t)),W.style.background=t?`#0284c7`:`#111827`,W.style.borderColor=t?`#38bdf8`:`#334155`,W.textContent=`🖐️ Live BSL Avatar: ${t?`ON`:`OFF`}`)}try{z?.contentWindow?.postMessage({type:`SET_BSL`,enabled:e},`*`)}catch{}});function K(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);j=t,A=b.find(e=>e.id===t),z&&(z.style.display=`block`,z.src=M(A,t)),X&&(X.style.display=`none`),Q&&(Q.style.display=`flex`),B&&(B.value=t),H&&(H.href=N(A,t)),V?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))}),rt()}function q(t,n,r,i,a=!1){(j!==t||z&&z.getAttribute(`src`)===`about:blank`)&&K(t),n&&(s()||e(!0),g(r)),G&&(G.textContent=i),a&&R&&window.requestAnimationFrame(()=>{R.scrollIntoView({behavior:`smooth`,block:`start`})})}let J=async()=>{let e=o?`stjosephs`:`lumina`;G&&(G.textContent=`Switching manifest live...`),await i(e)};d.querySelector(`#home-hero-one-touch-demo`)?.addEventListener(`click`,()=>{q(`electronic-project-lab`,!0,`Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with British Sign Language.`,`Live Demo Active · 150-in-1 Lab (~12 KB) + 60 FPS Vector BSL Avatar`,!0)}),d.querySelector(`#home-hero-skin-switch`)?.addEventListener(`click`,()=>{J()}),d.querySelector(`#home-demo-beat-1`)?.addEventListener(`click`,()=>{q(`electronic-project-lab`,!0,`Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.`,`Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Live BSL Avatar`)}),d.querySelector(`#home-demo-beat-2`)?.addEventListener(`click`,()=>{q(`bsl-fingerspelling`,!0,`Hello! This procedural British Sign Language avatar runs at sixty frames per second in sixty four kilobytes with zero video.`,`Beat 2 · Procedural BSL Avatar (~64 KB) + Interactive Signing Lab`)}),d.querySelector(`#home-demo-beat-3`)?.addEventListener(`click`,()=>{q(`modular-bricks`,!1,``,`Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)`)}),d.querySelector(`#home-demo-beat-skin`)?.addEventListener(`click`,()=>{J()}),W?.addEventListener(`click`,()=>{if(te()){let e=A?.title||`Lumina interactive vector lab`;g(`Now signing live for ${e}. Powered by Lumina.`),G&&(G.textContent=`BSL Avatar active · Signing "${e.split(`:`)[0]}"`)}}),d.querySelectorAll(`a[data-skin-action]`).forEach(e=>{let t=e.dataset.skinAction||``;(t===`?skin=stjosephs`||t===`?skin=lumina`)&&e.addEventListener(`click`,e=>{e.preventDefault(),i(t===`?skin=lumina`?`lumina`:`stjosephs`)})});function Y(e=!1){if(!B||!V)return;let t=et(k);t.length>0&&!t.some(e=>e.id===j)&&(A=t[0],j=t[0].id,e&&K(j)),B.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===j&&(t.selected=!0),B.appendChild(t)}V.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===j)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>K(e.id),V.appendChild(t)}}U.forEach(e=>{e.addEventListener(`click`,()=>{k=e.dataset.pack||`featured`,U.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),Y(!0)})}),B?.addEventListener(`change`,e=>{K(e.target.value)}),Y(!1);let X=d.querySelector(`#stage-facade`),Z=d.querySelector(`#stage-launch-label`),Q=d.querySelector(`#stage-loading-banner`),$=!1;function rt(){$||($=!0,ie(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-DlwXvEaV.js`).then(e=>e.s);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2,3])).then(({bindEmbeddedPlayerAdapter:e})=>{d.isConnected&&(f=e({getIframe:()=>z,getActivePreset:()=>j,onLoadPreset:e=>K(e)}))}).catch(()=>{}))}z?.addEventListener(`load`,()=>{z.getAttribute(`src`)!==`about:blank`&&(X&&(X.style.display=`none`),Q&&(Q.style.display=`none`))});let it=()=>{z&&z.isConnected&&(Z&&(Z.textContent=`Booting Vector Engine...`),z.getAttribute(`src`)===`about:blank`&&(z.style.display=`block`,Q&&(Q.style.display=`flex`),z.src=M(A,j)),X&&(X.style.display=`none`),rt())};X?.addEventListener(`click`,it),X?.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),it())})}_();let v=o(()=>{d.isConnected&&_()});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(d)||(h(),v(),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return d}export{u as default,u as renderHomePage};