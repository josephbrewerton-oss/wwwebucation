const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-bDTEbZZF.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sharedRenderBoundary-B3zzF4Nn.js","assets/boot-core-C4wKuqHH.js"])))=>i.map(i=>d[i]);
import{a as e,c as t,d as n,g as r,h as i,i as a,k as o,l as s,n as ee,p as c,r as te,s as l,w as u,x as d}from"./boot-core-C4wKuqHH.js";import{f}from"./cartridge-vault-BvvkVoqF.js";function p(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function ne(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function m(){let m=c(),h=document.createElement(`div`);h.className=`home-landing-stage`;let g=null,_=null,v=null;function y(){g&&=(g(),null),_&&=(_(),null),v!==null&&(clearTimeout(v),v=null)}function b(e){v!==null&&(clearTimeout(v),v=null);let t=typeof document<`u`&&document.querySelector(`native-bsl-interpreter`)?60:480;v=window.setTimeout(()=>{v=null,r()&&i({subtitle:e,isSpeaking:!0})},t)}function x(){y();let t=e().home,i=a(),c=ee()===`lumina`,v=r(),x=new Set(f.map(e=>e.id)),S=[...(te().cartridges||[]).filter(e=>e&&e.id&&!x.has(e.id)&&e.type!==`Data`).map(e=>({id:e.id,base:e.id,type:e.type||`Sim`,kind:`lab`,isPlayableScene:!0,label:e.title||e.id,stage:e.stage||`CURRICULUM`,subject:e.subject||e.category||`Science`,section:e.section||`Curriculum Cartridges`,mount:e.mount,isCore:!0,tier:e.tier||`core`})),...f.filter(e=>e.isPlayableScene&&e.isCore)],C=[...i,...S].map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:ne(e),externalUrl:e.externalUrl})),w=t.stage.featuredIds||[],T=new Map(w.map((e,t)=>[e,t])),re=new Set(w),E=[...i.map(e=>C.find(t=>t.id===e.id)).filter(e=>!!e),...w.map(e=>C.find(t=>t.id===e)).filter(e=>!!e),...C.filter(e=>!re.has(e.id)&&!e.externalUrl)],ie=C.length,ae=C.filter(e=>e.pack===`stem`).length,oe=C.filter(e=>e.pack===`literacy`).length,se=C.filter(e=>e.pack===`catholic`).length,D=i.length,O={totalPlayable:ie,stemCount:ae,literacyCount:oe,catholicCount:se,externalCount:D},k=[...D>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...t.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],A=D>0?`external`:k[0]?.id||`featured`,j=(A===`external`?C.find(e=>e.pack===`external`):E[0])||C[0],M=j?.id||`welcome`;function N(e){return e===`featured`?E.slice(0,12):C.filter(t=>t.pack===e).sort((e,t)=>(T.has(e.id)?T.get(e.id):9999)-(T.has(t.id)?T.get(t.id):9999))}function P(e,t){return e?.externalUrl?`${m}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${m}player.html?preset=${encodeURIComponent(t)}`}function F(e,t){return e?.externalUrl?`${m}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${m}media-player?preset=${encodeURIComponent(t)}`}let ce=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`,le=c?`🏫 Switch to Teaching Demo #1 (St Joseph's)`:`✦ Switch to Pitch View (WWWebucation / Lumina)`;h.innerHTML=`
      <!-- 1. Engine-First Hero -->
      <header class="home-hero">
        <div class="home-kicker">
          ${(t.kickerItems||[]).map(e=>`<span>${p(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
        </div>

        <h1>${p(t.heroHeadline)}</h1>

        <p class="home-hero-lead">
          ${p(l(t.heroLeadTemplate,O))}
        </p>

        <div class="home-cta-row">
          <button
            type="button"
            id="home-hero-one-touch-demo"
            class="home-btn-primary"
            style="cursor: pointer; border: none;"
            title="Launch the 150-in-1 Lab inside Lumina with the live 60 FPS BSL vector avatar in one click">
            ⚡ 1-Touch Live Demo (Player + BSL)
          </button>
          ${(t.heroCtas||[]).map(e=>`
            <a href="${m}${p(e.path)}" class="${ce(e.variant===`primary`?`dark`:e.variant)}">${p(e.label)}</a>
          `).join(``)}
        </div>

        <!-- 1-Touch Live White-Label Proof Switcher + Quick Links -->
        <div class="home-secondary-links" style="align-items: center;">
          <button
            type="button"
            id="home-hero-skin-switch"
            style="background: ${c?`#eff6ff`:`#0f172a`}; color: ${c?`#0369a1`:`#f8fafc`}; border: 1px solid ${c?`#93c5fd`:`#334155`}; border-radius: 6px; padding: 5px 11px; font-size: 0.8rem; font-weight: 700; cursor: pointer; font-family: inherit;">
            ${p(le)}
          </button>
          ${(t.heroSecondaryLinks||[]).map(e=>`
            <a href="${e.isAnchor?p(e.href||`#`):`${m}${p(e.path||``)}`}">${p(l(e.label,O))}</a>
          `).join(``)}
        </div>
      </header>

      <!-- 1b. Student Quick-Start Doorway (Shown only when configured in active manifest) -->
      ${t.studentPathways&&(t.studentPathways.stages||[]).length>0?`
      <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
        <div class="home-student-head">
          <div>
            <div class="home-student-eyebrow">${p(t.studentPathways.eyebrow)}</div>
            <h2 id="heading-student-quickstart">${p(t.studentPathways.heading)}</h2>
          </div>
          <a href="${m}${p(t.studentPathways.profilePath)}" class="home-card-link">${p(t.studentPathways.profileLabel)}</a>
        </div>

        <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
          ${t.studentPathways.stages.map((e,t)=>`
            <button type="button" class="home-student-tab" data-stage-idx="${t}" aria-pressed="${String(t===1)}">
              <strong>${p(e.label)}</strong>
              <span>${p(e.ageRange)}</span>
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
              ${p(l(t.stage.subtitleTemplate,O))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${p(t.stage.title)}</strong>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button
              type="button"
              id="home-btn-stage-bsl"
              aria-pressed="${String(v)}"
              title="Toggle the ~64 KB 60 FPS procedural BSL / Makaton / ASL vector avatar live on stage"
              style="padding: 8px 13px; font-size: 0.82rem; background: ${v?`#0284c7`:`#111827`}; color: #ffffff; border: 1px solid ${v?`#38bdf8`:`#334155`}; border-radius: 8px; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖐️ Live BSL Avatar: ${v?`ON`:`OFF`}
            </button>
            <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 240px;">
            </select>
            <a id="open-full-activity" href="${p(F(j,M))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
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
              ${c?`🏫 4. Flip to St Joseph's Demo`:`✦ 4. Flip to WWWebucation Skin`}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${c?`WWWebucation Pitch Skin · 0 KB external runtime`:`St Joseph's Reference Deployment #1 · Powered by Lumina`}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${k.map(e=>`
            <button type="button" class="home-pack-tab" data-pack="${p(e.id)}" aria-pressed="${String(e.id===A)}">${p(l(e.labelTemplate,O))}</button>
          `).join(``)}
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
            data-initial-src="${p(P(j,M))}"
            style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: block; background: transparent;"
            title="Live Lumina Player Stage">
          </iframe>
        </div>
      </section>

      <!-- 3. How Cartridges Are Created -->
      ${(t.howItWorks.cards||[]).length>0||(t.howItWorks.proofStrip||[]).length>0?`
      <section class="home-section" aria-labelledby="heading-how-it-works">
        <div class="home-section-head">
          <div>
            <h2 id="heading-how-it-works">${p(t.howItWorks.heading)}</h2>
            <p>${p(t.howItWorks.subheading)}</p>
          </div>
        </div>

        <div class="home-grid-3">
          ${(t.howItWorks.cards||[]).map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-index">${p(e.index)}</div>
                <h3>${p(e.title)}</h3>
                <p>${p(e.body)}</p>
              </div>
              <a href="${m}${p(e.linkPath)}" class="home-card-link">${p(e.linkLabel)}</a>
            </article>
          `).join(``)}
        </div>

        ${(t.howItWorks.proofStrip||[]).length>0?`
        <div class="home-proof-strip" aria-label="Measured engine footprint">
          ${t.howItWorks.proofStrip.map(e=>`
            <div class="home-proof-cell">
              <span class="home-proof-value">${p(e.value)}</span>
              <span class="home-proof-label">${p(e.label)}</span>
            </div>
          `).join(``)}
        </div>
        `:``}
      </section>
      `:``}

      <!-- 3b. Open Cartridge Engine vs Typical Cloud EdTech -->
      ${t.comparison&&(t.comparison.rows||[]).length>0?`
      <section class="home-section" aria-labelledby="heading-comparison">
        <div class="home-section-head">
          <div>
            <h2 id="heading-comparison">${p(t.comparison.heading)}</h2>
            <p>${p(t.comparison.subheading)}</p>
          </div>
        </div>

        <div class="home-compare-wrap">
          <table class="home-compare-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">${p(t.comparison.otherColumnLabel)}</th>
                <th scope="col" class="home-compare-ours-head">${p(t.comparison.thisColumnLabel)}</th>
              </tr>
            </thead>
            <tbody>
              ${t.comparison.rows.map(e=>`
                <tr>
                  <th scope="row">${p(e.aspect)}</th>
                  <td class="home-compare-other">${p(e.other)}</td>
                  <td class="home-compare-ours">${p(e.ours)}</td>
                </tr>
              `).join(``)}
            </tbody>
          </table>
        </div>
      </section>
      `:``}

      <!-- 4. Pre-Loaded Curriculum Packs -->
      ${(t.installedPacks.cards||[]).length>0?`
      <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
        <div class="home-section-head">
          <div>
            <h2 id="heading-installed-packs">${p(l(t.installedPacks.heading,O))}</h2>
            <p>${p(l(t.installedPacks.subheading,O))}</p>
          </div>
          ${t.installedPacks.actionLabel?`<a href="${m}${p(t.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${p(t.installedPacks.actionPath)}">${p(t.installedPacks.actionLabel)}</a>`:``}
        </div>

        <div class="home-grid-3">
          ${t.installedPacks.cards.map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-meta">${p(l(e.metaTemplate,O))}</div>
                <h3>${p(e.title)}</h3>
                <p>${p(e.body)}</p>
              </div>
              <div>
                <a href="${m}${p(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${p(e.primaryLabel)}</a>
                ${(e.sublinks||[]).length>0?`
                  <div class="home-sublinks">
                    ${e.sublinks.map(e=>`<a href="${m}${p(e.path)}">${p(e.label)}</a>`).join(``)}
                  </div>
                `:``}
              </div>
            </article>
          `).join(``)}
        </div>
      </section>
      `:``}

      <!-- 5. Open Access & Safeguarding Guarantees -->
      ${(t.trustBand||[]).length>0?`
      <section class="home-trust-band" aria-label="Platform guarantees">
        ${t.trustBand.map(e=>`
          <div>
            <h3>${p(e.heading)}</h3>
            <p>${p(l(e.body,O))}</p>
          </div>
        `).join(``)}
      </section>
      `:``}
    `;let I=t.studentPathways?.stages||[],L=h.querySelector(`#home-student-panel`),R=h.querySelectorAll(`.home-student-tab`);function z(e){let t=I[e]||I[0];t&&L&&(R.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),L.innerHTML=`
        <p class="home-student-summary">${p(t.summary)}</p>
        <div class="home-student-actions">
          ${(t.actions||[]).map(e=>`
            <a href="${m}${p(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${p(e.label)} &rarr;</a>
          `).join(``)}
        </div>
      `)}I.length>0&&(z(+(I.length>1)),R.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);z(Number.isFinite(t)?t:0)})}));let B=h.querySelector(`#featured-simulations`),V=h.querySelector(`#stage-viewport`),H=h.querySelector(`#sim-selector`),U=h.querySelector(`#sim-pill-nav`),W=h.querySelector(`#open-full-activity`),G=h.querySelectorAll(`.home-pack-tab`),K=h.querySelector(`#home-btn-stage-bsl`),q=h.querySelector(`#home-demo-status`);function ue(e){K&&(K.setAttribute(`aria-pressed`,String(e)),K.style.background=e?`#0284c7`:`#111827`,K.style.borderColor=e?`#38bdf8`:`#334155`,K.textContent=`🖐️ Live BSL Avatar: ${e?`ON`:`OFF`}`)}_=u(e=>{ue(e);try{V?.contentWindow?.postMessage({type:`SET_BSL`,enabled:e},`*`)}catch{}});function J(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);M=t,j=C.find(e=>e.id===t),V&&(V.src=P(j,t)),H&&(H.value=t),W&&(W.href=F(j,t)),U?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function Y(e,t,n,i,a=!1){(M!==e||V&&V.getAttribute(`src`)===`about:blank`)&&J(e),t&&(r()||d(!0),b(n)),q&&(q.textContent=i),a&&B&&window.requestAnimationFrame(()=>{B.scrollIntoView({behavior:`smooth`,block:`start`})})}let X=async()=>{let e=c?`stjosephs`:`lumina`;q&&(q.textContent=`Switching manifest live...`),await s(e)};h.querySelector(`#home-hero-one-touch-demo`)?.addEventListener(`click`,()=>{Y(`electronic-project-lab`,!0,`Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with British Sign Language.`,`Live Demo Active · 150-in-1 Lab (~12 KB) + 60 FPS Vector BSL Avatar`,!0)}),h.querySelector(`#home-hero-skin-switch`)?.addEventListener(`click`,()=>{X()}),h.querySelector(`#home-demo-beat-1`)?.addEventListener(`click`,()=>{Y(`electronic-project-lab`,!0,`Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.`,`Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Live BSL Avatar`)}),h.querySelector(`#home-demo-beat-2`)?.addEventListener(`click`,()=>{Y(`bsl-fingerspelling`,!0,`Hello! This procedural British Sign Language avatar runs at sixty frames per second in sixty four kilobytes with zero video.`,`Beat 2 · Procedural BSL Avatar (~64 KB) + Interactive Signing Lab`)}),h.querySelector(`#home-demo-beat-3`)?.addEventListener(`click`,()=>{Y(`modular-bricks`,!1,``,`Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)`)}),h.querySelector(`#home-demo-beat-skin`)?.addEventListener(`click`,()=>{X()}),K?.addEventListener(`click`,()=>{if(o()){let e=j?.title||`Lumina interactive vector lab`;b(`Now signing live for ${e}. Powered by Lumina.`),q&&(q.textContent=`BSL Avatar active · Signing "${e.split(`:`)[0]}"`)}}),h.querySelectorAll(`a[data-skin-action]`).forEach(e=>{let t=e.dataset.skinAction||``;(t===`?skin=stjosephs`||t===`?skin=lumina`)&&e.addEventListener(`click`,e=>{e.preventDefault(),s(t===`?skin=lumina`?`lumina`:`stjosephs`)})});function Z(e=!1){if(!H||!U)return;let t=N(A);t.length>0&&!t.some(e=>e.id===M)&&(j=t[0],M=t[0].id,e&&(V&&(V.src=P(j,M)),W&&(W.href=F(j,M)))),H.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===M&&(t.selected=!0),H.appendChild(t)}U.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===M)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>J(e.id),U.appendChild(t)}}G.forEach(e=>{e.addEventListener(`click`,()=>{A=e.dataset.pack||`featured`,G.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),Z(!0)})}),H?.addEventListener(`change`,e=>{J(e.target.value)}),Z(!1);let Q=h.querySelector(`#stage-loading-banner`);V?.addEventListener(`load`,()=>{Q&&V.getAttribute(`src`)!==`about:blank`&&(Q.style.display=`none`)});let $=()=>{V&&V.isConnected&&(V.getAttribute(`src`)===`about:blank`&&(V.src=P(j,M)),n(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-bDTEbZZF.js`).then(e=>e.o);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2,3])).then(({bindEmbeddedPlayerAdapter:e})=>{h.isConnected&&(g=e({getIframe:()=>V,getActivePreset:()=>M,onLoadPreset:e=>J(e)}))}).catch(()=>{}))};typeof window<`u`&&typeof window.requestAnimationFrame==`function`?window.requestAnimationFrame(()=>{setTimeout($,60)}):setTimeout($,120)}x();let S=t(()=>{h.isConnected&&x()});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(h)||(y(),S(),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return h}export{m as default,m as renderHomePage};