const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-CN5uFRaf.js","assets/rolldown-runtime-9C0vUP4u.js","assets/sharedRenderBoundary-tEWIcR_x.js","assets/boot-core-BroPYLKh.js"])))=>i.map(i=>d[i]);
import{A as e,B as t,C as n,P as ee,c,f as i,g as te,i as ne,o as re,p,u,w,x}from"./boot-core-BroPYLKh.js";import{f}from"./cartridge-vault-D_xirv9j.js";function o(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function d(){let d=x(),l=document.createElement(`div`);l.className=`home-landing-stage`;let a=null,m=null,h=null;function g(){a&&=(a(),null),m&&=(m(),null),h!==null&&(clearTimeout(h),h=null)}function _(e){h!==null&&(clearTimeout(h),h=null);let t=typeof document<`u`&&document.querySelector(`native-bsl-interpreter`)?60:480;h=window.setTimeout(()=>{h=null,w()&&n({subtitle:e,isSpeaking:!0})},t)}function v(){g();let n=c().home,i=re(),x=ne()===`lumina`,h=w(),v=f.filter(e=>e.isPlayableScene&&e.isCore),y=new Set,b=[];for(let e of[...i,...v])e&&e.id&&!y.has(e.id)&&(y.add(e.id),b.push(e));let r=b.map(e=>({id:e.id,base:e.base||e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:function(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}(e),externalUrl:e.externalUrl})),S=n.stage.featuredIds||[],C=new Map(S.map((e,t)=>[e,t])),ie=new Set(S),s=[...r.filter(e=>!!e.externalUrl),...S.map(e=>r.find(t=>t.id===e)).filter(e=>!!e),...r.filter(e=>!ie.has(e.id)&&!e.externalUrl)],T=r.length,ae=r.filter(e=>e.pack===`stem`).length,oe=r.filter(e=>e.pack===`literacy`).length,se=r.filter(e=>e.pack===`catholic`).length,E=r.filter(e=>e.pack===`external`).length,ce=new Set(f.map(e=>e.id)),le=r.filter(e=>e.pack===`external`&&!ce.has(e.id)).length,D=f.length+le,O={totalPlayable:T,totalCompiled:D,stemCount:ae,literacyCount:oe,catholicCount:se,externalCount:E},k=[...E>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...n.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],A=E>0?`external`:k[0]?.id||`featured`,j=(A===`external`?r.find(e=>e.pack===`external`):s[0])||r[0],M=j?.id||`welcome`;function N(e,t){return e?.externalUrl?`${d}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${d}player.html?preset=${encodeURIComponent(t)}`}function P(e,t){return e?.externalUrl?`${d}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${d}media-player?preset=${encodeURIComponent(t)}`}let ue=x?`Preview Educational Sample Site (St Joseph's) →`:`← Back to Lumina Player Showcase`;l.innerHTML=`
      <!-- 0. Live Demo Site & Sample Set Context Strip -->
      <aside class="home-demo-notice" aria-label="Demo site notice" style="max-width: 1180px; margin: 0.85rem auto 0; padding: 0.65rem 1rem; border-radius: 10px; background: ${x?`#f8fafc`:`#eff6ff`}; border: 1px solid ${x?`#cbd5e1`:`#93c5fd`}; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; color: #1e293b;">
        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <strong style="color: ${x?`#0f172a`:`#1d4ed8`}; font-weight: 800; letter-spacing: 0.01em;">
            ${x?`TEST BED & DEMO SANDBOX`:`SAMPLE SITE VIEW`}
          </strong>
          <span aria-hidden="true" style="color: #94a3b8;">&middot;</span>
          <span>
            ${x?`This site demonstrates <strong>Lumina Player</strong> (<em>Bring your media to life, your way.</em>) by hosting a complete ${D}-module educational portal (${T} interactive cartridges — St Joseph's Curriculum) as a live sample set.`:`You are previewing <strong>St Joseph's Curriculum</strong> (${D} compiled modules · ${T} interactive cartridges)—an educational sample site hosted on <strong>Lumina Player</strong> to show white-label deployment.`}
          </span>
        </div>
        <button
          type="button"
          id="home-hero-skin-switch"
          style="background: ${x?`#0f172a`:`#1d4ed8`}; color: #ffffff; border: none; border-radius: 6px; padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap;">
          ${o(ue)}
        </button>
      </aside>

      <!-- 1. Engine-First Hero -->
      <header class="home-hero">
        <div class="home-kicker">
          ${(n.kickerItems||[]).map(e=>`<span>${o(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
        </div>

        <h1>${o(n.heroHeadline)}</h1>

        <p class="home-hero-lead">
          ${o(u(n.heroLeadTemplate,O))}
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
          ${(n.heroCtas||[]).map(e=>`
            <a href="${d}${o(e.path)}" class="${(e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`)(e.variant===`primary`?`dark`:e.variant)}">${o(e.label)}</a>
          `).join(``)}
        </div>

        <!-- Quick Secondary Links -->
        <div class="home-secondary-links" style="align-items: center;">
          ${(n.heroSecondaryLinks||[]).map(e=>`
            <a href="${e.isAnchor?o(e.href||`#`):`${d}${o(e.path||``)}`}">${o(u(e.label,O))}</a>
          `).join(``)}
        </div>
      </header>

      <!-- 1b. Student Quick-Start Doorway (Shown only when configured in active manifest) -->
      ${n.studentPathways&&(n.studentPathways.stages||[]).length>0?`
      <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
        <div class="home-student-head">
          <div>
            <div class="home-student-eyebrow">${o(n.studentPathways.eyebrow)}</div>
            <h2 id="heading-student-quickstart">${o(n.studentPathways.heading)}</h2>
          </div>
          <a href="${d}${o(n.studentPathways.profilePath)}" class="home-card-link">${o(n.studentPathways.profileLabel)}</a>
        </div>

        <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
          ${n.studentPathways.stages.map((e,t)=>`
            <button type="button" class="home-student-tab" data-stage-idx="${t}" aria-pressed="${String(t===1)}">
              <strong>${o(e.label)}</strong>
              <span>${o(e.ageRange)}</span>
            </button>
          `).join(``)}
        </div>

        <div id="home-student-panel" class="home-student-panel"></div>
      </section>
      `:``}

      <!-- 2. Live Engine Stage with 1-Touch Demo, Lumina Sign & Pack Switcher -->
      <section id="featured-simulations" class="home-stage-shell" aria-label="Live Lumina Engine Demo">
        <div class="home-stage-header">
          <div>
            <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
              ${o(u(n.stage.subtitleTemplate,O))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${o(n.stage.title)}</strong>
          </div>

          <div class="home-stage-header-actions" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button
              type="button"
              id="home-btn-stage-bsl"
              aria-pressed="${String(h)}"
              title="Toggle Lumina Sign (~64 KB 60 FPS procedural BSL / Makaton / ASL interpreter) live on stage"
              style="padding: 8px 13px; font-size: 0.82rem; background: ${h?`#0284c7`:`#111827`}; color: #ffffff; border: 1px solid ${h?`#38bdf8`:`#334155`}; border-radius: 8px; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖐️ Lumina Sign: ${h?`ON`:`OFF`}
            </button>
            <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 240px;">
            </select>
            <a id="open-full-activity" href="${o(P(j,M))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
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
              ${x?`🏫 4. Preview Sample School Skin`:`✦ 4. Back to Lumina Showcase`}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${x?`Lumina Player Demo · Hosting Educational Sample Set`:`Educational Sample Site (St Joseph's) · Powered by Lumina Player`}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${k.map(e=>`
            <button type="button" class="home-pack-tab" data-pack="${o(e.id)}" aria-pressed="${String(e.id===A)}">${o(u(e.labelTemplate,O))}</button>
          `).join(``)}
        </div>

        <!-- Quick Cartridge Selector Buttons -->
        <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

        <!-- Live Pure-SVG Stage (Static Vector Facade -> Instant Hydration on Interaction) -->
        <div class="home-stage-viewport-wrap" style="position: relative; border-radius: 12px; overflow: hidden; height: 500px; background: #090d16; border: 1px solid #1e293b;">
          <div id="stage-facade" role="button" tabindex="0" aria-label="Launch interactive vector cartridge: ${o(j?.title||M)}" style="position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: radial-gradient(circle at 50% 45%, #111c33 0%, #090d16 80%);">
            <img
              id="stage-facade-img"
              src="${d}cartridges/${o(j?.base||M)}.svg"
              alt="${o(j?.title||M)} vector preview"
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
              ${o((j?.title||M).split(`:`)[0])} · Click to boot offline SVG runtime (0 external calls)
            </span>
          </div>
          <div id="stage-loading-banner" style="position: absolute; inset: 0; display: none; align-items: center; justify-content: center; color: #94a3b8; font-size: 0.9rem; font-weight: 600; pointer-events: none; z-index: 1;">
            Loading interactive vector cartridge...
          </div>
          <iframe
            id="stage-viewport"
            src="about:blank"
            data-initial-src="${o(N(j,M))}"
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
            <h2 id="heading-how-it-works">${o(n.howItWorks.heading)}</h2>
            <p>${o(n.howItWorks.subheading)}</p>
          </div>
        </div>

        <div class="home-grid-3">
          ${(n.howItWorks.cards||[]).map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-index">${o(e.index)}</div>
                <h3>${o(e.title)}</h3>
                <p>${o(e.body)}</p>
              </div>
              <a href="${d}${o(e.linkPath)}" class="home-card-link">${o(e.linkLabel)}</a>
            </article>
          `).join(``)}
        </div>

        ${(n.howItWorks.proofStrip||[]).length>0?`
        <div class="home-proof-strip" aria-label="Measured engine footprint">
          ${n.howItWorks.proofStrip.map(e=>`
            <div class="home-proof-cell">
              <span class="home-proof-value">${o(u(e.value,O))}</span>
              <span class="home-proof-label">${o(u(e.label,O))}</span>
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
            <h2 id="heading-comparison">${o(n.comparison.heading)}</h2>
            <p>${o(n.comparison.subheading)}</p>
          </div>
        </div>

        <div class="home-compare-wrap">
          <table class="home-compare-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">${o(n.comparison.otherColumnLabel)}</th>
                <th scope="col" class="home-compare-ours-head">${o(n.comparison.thisColumnLabel)}</th>
              </tr>
            </thead>
            <tbody>
              ${n.comparison.rows.map(e=>`
                <tr>
                  <th scope="row">${o(e.aspect)}</th>
                  <td class="home-compare-other">${o(e.other)}</td>
                  <td class="home-compare-ours">${o(e.ours)}</td>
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
            <h2 id="heading-installed-packs">${o(u(n.installedPacks.heading,O))}</h2>
            <p>${o(u(n.installedPacks.subheading,O))}</p>
          </div>
          ${n.installedPacks.actionLabel?`<a href="${d}${o(n.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${o(n.installedPacks.actionPath)}">${o(n.installedPacks.actionLabel)}</a>`:``}
        </div>

        <div class="home-grid-3">
          ${n.installedPacks.cards.map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-meta">${o(u(e.metaTemplate,O))}</div>
                <h3>${o(e.title)}</h3>
                <p>${o(u(e.body,O))}</p>
              </div>
              <div>
                <a href="${d}${o(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${o(e.primaryLabel)}</a>
                ${(e.sublinks||[]).length>0?`
                  <div class="home-sublinks">
                    ${e.sublinks.map(e=>`<a href="${d}${o(e.path)}">${o(e.label)}</a>`).join(``)}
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
            <h3>${o(e.heading)}</h3>
            <p>${o(u(e.body,O))}</p>
          </div>
        `).join(``)}
      </section>
      `:``}
    `;let F=n.studentPathways?.stages||[],I=l.querySelector(`#home-student-panel`),L=l.querySelectorAll(`.home-student-tab`);function R(e){let t=F[e]||F[0];t&&I&&(L.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),I.innerHTML=`
        <p class="home-student-summary">${o(t.summary)}</p>
        <div class="home-student-actions">
          ${(t.actions||[]).map(e=>`
            <a href="${d}${o(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${o(e.label)} &rarr;</a>
          `).join(``)}
        </div>
      `)}F.length>0&&(R(+(F.length>1)),L.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);R(Number.isFinite(t)?t:0)})}));let z=l.querySelector(`#featured-simulations`),B=l.querySelector(`#stage-viewport`),V=l.querySelector(`#sim-selector`),H=l.querySelector(`#sim-pill-nav`),U=l.querySelector(`#open-full-activity`),W=l.querySelectorAll(`.home-pack-tab`),G=l.querySelector(`#home-btn-stage-bsl`),K=l.querySelector(`#home-demo-status`);m=ee(e=>{G&&(G.setAttribute(`aria-pressed`,String(e)),G.style.background=e?`#0284c7`:`#111827`,G.style.borderColor=e?`#38bdf8`:`#334155`,G.textContent=`🖐️ Lumina Sign: ${e?`ON`:`OFF`}`);try{B?.contentWindow?.postMessage({type:`SET_BSL`,enabled:e},`*`)}catch{}});function q(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);M=t,j=r.find(e=>e.id===t),B&&(B.style.display=`block`,B.src=N(j,t)),Z&&(Z.style.display=`none`),$&&($.style.display=`flex`),V&&(V.value=t),U&&(U.href=P(j,t)),H?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))}),et()}function J(t,n,ee,c,i=!1){(M!==t||B&&B.getAttribute(`src`)===`about:blank`)&&q(t),n&&(w()||e(!0),_(ee)),K&&(K.textContent=c),i&&z&&window.requestAnimationFrame(()=>{z.scrollIntoView({behavior:`smooth`,block:`start`})})}let Y=async()=>{let e=x?`stjosephs`:`lumina`;K&&(K.textContent=`Switching manifest live...`),await p(e)};function X(e=!1){if(!V||!H)return;let t=function(e){return e===`featured`?s.slice(0,12):r.filter(t=>t.pack===e).sort((e,t)=>(C.has(e.id)?C.get(e.id):9999)-(C.has(t.id)?C.get(t.id):9999))}(A);t.length>0&&!t.some(e=>e.id===M)&&(j=t[0],M=t[0].id,e&&q(M)),V.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===M&&(t.selected=!0),V.appendChild(t)}H.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===M)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>q(e.id),H.appendChild(t)}}l.querySelector(`#home-hero-one-touch-demo`)?.addEventListener(`click`,()=>{J(`electronic-project-lab`,!0,`Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with Lumina Sign in British Sign Language.`,`Live Demo Active · 150-in-1 Lab (~12 KB) + Lumina Sign (60 FPS Vector BSL)`,!0)}),l.querySelector(`#home-hero-skin-switch`)?.addEventListener(`click`,()=>{Y()}),l.querySelector(`#home-demo-beat-1`)?.addEventListener(`click`,()=>{J(`electronic-project-lab`,!0,`Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.`,`Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Lumina Sign`)}),l.querySelector(`#home-demo-beat-2`)?.addEventListener(`click`,()=>{J(`bsl-fingerspelling`,!0,`Hello! Lumina Sign renders British Sign Language at sixty frames per second in sixty four kilobytes with zero video.`,`Beat 2 · Lumina Sign (~64 KB) + Interactive Signing Lab`)}),l.querySelector(`#home-demo-beat-3`)?.addEventListener(`click`,()=>{J(`modular-bricks`,!1,``,`Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)`)}),l.querySelector(`#home-demo-beat-skin`)?.addEventListener(`click`,()=>{Y()}),G?.addEventListener(`click`,()=>{if(t()){let e=j?.title||`Lumina interactive vector lab`;_(`Now signing live for ${e}. Powered by Lumina Sign.`),K&&(K.textContent=`Lumina Sign active · Signing "${e.split(`:`)[0]}"`)}}),l.querySelectorAll(`a[data-skin-action]`).forEach(e=>{let t=e.dataset.skinAction||``;(t===`?skin=stjosephs`||t===`?skin=lumina`)&&e.addEventListener(`click`,e=>{e.preventDefault(),p(t===`?skin=lumina`?`lumina`:`stjosephs`)})}),W.forEach(e=>{e.addEventListener(`click`,()=>{A=e.dataset.pack||`featured`,W.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),X(!0)})}),V?.addEventListener(`change`,e=>{q(e.target.value)}),X(!1);let Z=l.querySelector(`#stage-facade`),Q=l.querySelector(`#stage-launch-label`),$=l.querySelector(`#stage-loading-banner`),de=!1;function et(){de||(de=!0,te(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-CN5uFRaf.js`).then(e=>e.s);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2,3])).then(({bindEmbeddedPlayerAdapter:e})=>{l.isConnected&&(a=e({getIframe:()=>B,getActivePreset:()=>M,onLoadPreset:e=>q(e)}))}).catch(()=>{}))}B?.addEventListener(`load`,()=>{B.getAttribute(`src`)!==`about:blank`&&(Z&&(Z.style.display=`none`),$&&($.style.display=`none`))});let tt=()=>{B&&B.isConnected&&(Q&&(Q.textContent=`Booting Vector Engine...`),B.getAttribute(`src`)===`about:blank`&&(B.style.display=`block`,$&&($.style.display=`flex`),B.src=N(j,M)),Z&&(Z.style.display=`none`),et())};Z?.addEventListener(`click`,tt),Z?.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),tt())})}v();let y=i(()=>{l.isConnected&&v()});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(l)||(g(),y(),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return l}export{d as default,d as renderHomePage};