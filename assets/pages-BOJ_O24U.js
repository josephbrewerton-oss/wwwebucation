const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-Dc6zY0WP.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sharedRenderBoundary-B3zzF4Nn.js","assets/boot-core-C721810R.js"])))=>i.map(i=>d[i]);
import{C as e,E as t,_ as n,c as r,d as i,h as a,i as ee,j as te,n as ne,o,p as re,r as s,u as c,v as l}from"./boot-core-C721810R.js";import{p as u}from"./cartridge-vault-DKgNOJrb.js";function d(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function ie(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function f(){let f=a(),p=document.createElement(`div`);p.className=`home-landing-stage`;let m=null,h=null,g=null;function _(){m&&=(m(),null),h&&=(h(),null),g!==null&&(clearTimeout(g),g=null)}function v(e){g!==null&&(clearTimeout(g),g=null);let t=typeof document<`u`&&document.querySelector(`native-bsl-interpreter`)?60:480;g=window.setTimeout(()=>{g=null,l()&&n({subtitle:e,isSpeaking:!0})},t)}function y(){_();let n=o().home,a=ee(),c=ne()===`lumina`,g=l(),y=new Set(u.map(e=>e.id)),b=[...(s().cartridges||[]).filter(e=>e&&e.id&&!y.has(e.id)&&e.type!==`Data`).map(e=>({id:e.id,base:e.id,type:e.type||`Sim`,kind:`lab`,isPlayableScene:!0,label:e.title||e.id,stage:e.stage||`CURRICULUM`,subject:e.subject||e.category||`Science`,section:e.section||`Curriculum Cartridges`,mount:e.mount,isCore:!0,tier:e.tier||`core`})),...u.filter(e=>e.isPlayableScene&&e.isCore)],x=[...a,...b].map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:ie(e),externalUrl:e.externalUrl})),S=n.stage.featuredIds||[],C=new Map(S.map((e,t)=>[e,t])),w=new Set(S),T=[...a.map(e=>x.find(t=>t.id===e.id)).filter(e=>!!e),...S.map(e=>x.find(t=>t.id===e)).filter(e=>!!e),...x.filter(e=>!w.has(e.id)&&!e.externalUrl)],E=x.length,D=x.filter(e=>e.pack===`stem`).length,ae=x.filter(e=>e.pack===`literacy`).length,oe=x.filter(e=>e.pack===`catholic`).length,O=a.length,k={totalPlayable:E,stemCount:D,literacyCount:ae,catholicCount:oe,externalCount:O},A=[...O>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...n.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],j=O>0?`external`:A[0]?.id||`featured`,M=(j===`external`?x.find(e=>e.pack===`external`):T[0])||x[0],N=M?.id||`welcome`;function se(e){return e===`featured`?T.slice(0,12):x.filter(t=>t.pack===e).sort((e,t)=>(C.has(e.id)?C.get(e.id):9999)-(C.has(t.id)?C.get(t.id):9999))}function P(e,t){return e?.externalUrl?`${f}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${f}player.html?preset=${encodeURIComponent(t)}`}function F(e,t){return e?.externalUrl?`${f}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${f}media-player?preset=${encodeURIComponent(t)}`}let ce=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`,le=c?`Preview Educational Sample Site (St Joseph's) →`:`← Back to Lumina Player Showcase`;p.innerHTML=`
      <!-- 0. Live Demo Site & Sample Set Context Strip -->
      <aside aria-label="Demo site notice" style="max-width: 1180px; margin: 0.85rem auto 0; padding: 0.65rem 1rem; border-radius: 10px; background: ${c?`#f8fafc`:`#eff6ff`}; border: 1px solid ${c?`#cbd5e1`:`#93c5fd`}; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; color: #1e293b;">
        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <strong style="color: ${c?`#0f172a`:`#1d4ed8`}; font-weight: 800; letter-spacing: 0.01em;">
            ${c?`TEST BED & DEMO SANDBOX`:`SAMPLE SITE VIEW`}
          </strong>
          <span aria-hidden="true" style="color: #94a3b8;">&middot;</span>
          <span>
            ${c?`This site demonstrates <strong>Lumina Player</strong> (<em>Bring your media to life, your way.</em>) by hosting a complete ${E}-module educational portal (St Joseph's Curriculum) as a live sample set.`:`You are previewing <strong>St Joseph's Curriculum</strong> (${E} modules)—an educational sample site hosted on <strong>Lumina Player</strong> to show white-label deployment.`}
          </span>
        </div>
        <button
          type="button"
          id="home-hero-skin-switch"
          style="background: ${c?`#0f172a`:`#1d4ed8`}; color: #ffffff; border: none; border-radius: 6px; padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap;">
          ${d(le)}
        </button>
      </aside>

      <!-- 1. Engine-First Hero -->
      <header class="home-hero">
        <div class="home-kicker">
          ${(n.kickerItems||[]).map(e=>`<span>${d(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
        </div>

        <h1>${d(n.heroHeadline)}</h1>

        <p class="home-hero-lead">
          ${d(r(n.heroLeadTemplate,k))}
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
            <a href="${f}${d(e.path)}" class="${ce(e.variant===`primary`?`dark`:e.variant)}">${d(e.label)}</a>
          `).join(``)}
        </div>

        <!-- Quick Secondary Links -->
        <div class="home-secondary-links" style="align-items: center;">
          ${(n.heroSecondaryLinks||[]).map(e=>`
            <a href="${e.isAnchor?d(e.href||`#`):`${f}${d(e.path||``)}`}">${d(r(e.label,k))}</a>
          `).join(``)}
        </div>
      </header>

      <!-- 1b. Student Quick-Start Doorway (Shown only when configured in active manifest) -->
      ${n.studentPathways&&(n.studentPathways.stages||[]).length>0?`
      <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
        <div class="home-student-head">
          <div>
            <div class="home-student-eyebrow">${d(n.studentPathways.eyebrow)}</div>
            <h2 id="heading-student-quickstart">${d(n.studentPathways.heading)}</h2>
          </div>
          <a href="${f}${d(n.studentPathways.profilePath)}" class="home-card-link">${d(n.studentPathways.profileLabel)}</a>
        </div>

        <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
          ${n.studentPathways.stages.map((e,t)=>`
            <button type="button" class="home-student-tab" data-stage-idx="${t}" aria-pressed="${String(t===1)}">
              <strong>${d(e.label)}</strong>
              <span>${d(e.ageRange)}</span>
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
              ${d(r(n.stage.subtitleTemplate,k))}
            </div>
            <strong style="font-size: 1.06rem; color: #f8fafc;">${d(n.stage.title)}</strong>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button
              type="button"
              id="home-btn-stage-bsl"
              aria-pressed="${String(g)}"
              title="Toggle the ~64 KB 60 FPS procedural BSL / Makaton / ASL vector avatar live on stage"
              style="padding: 8px 13px; font-size: 0.82rem; background: ${g?`#0284c7`:`#111827`}; color: #ffffff; border: 1px solid ${g?`#38bdf8`:`#334155`}; border-radius: 8px; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖐️ Live BSL Avatar: ${g?`ON`:`OFF`}
            </button>
            <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 240px;">
            </select>
            <a id="open-full-activity" href="${d(F(M,N))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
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
              ${c?`🏫 4. Preview Sample School Skin`:`✦ 4. Back to Lumina Showcase`}
            </button>
          </div>
          <span id="home-demo-status" style="font-size: 0.74rem; color: #7dd3fc; font-weight: 600;">
            ${c?`Lumina Player Demo · Hosting Educational Sample Set`:`Educational Sample Site (St Joseph's) · Powered by Lumina Player`}
          </span>
        </div>

        <!-- Interactive Pack Filter Tabs -->
        <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
          ${A.map(e=>`
            <button type="button" class="home-pack-tab" data-pack="${d(e.id)}" aria-pressed="${String(e.id===j)}">${d(r(e.labelTemplate,k))}</button>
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
            data-initial-src="${d(P(M,N))}"
            style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: block; background: transparent;"
            title="Live Lumina Player Stage">
          </iframe>
        </div>
      </section>

      <!-- 3. How Cartridges Are Created -->
      ${(n.howItWorks.cards||[]).length>0||(n.howItWorks.proofStrip||[]).length>0?`
      <section class="home-section" aria-labelledby="heading-how-it-works">
        <div class="home-section-head">
          <div>
            <h2 id="heading-how-it-works">${d(n.howItWorks.heading)}</h2>
            <p>${d(n.howItWorks.subheading)}</p>
          </div>
        </div>

        <div class="home-grid-3">
          ${(n.howItWorks.cards||[]).map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-index">${d(e.index)}</div>
                <h3>${d(e.title)}</h3>
                <p>${d(e.body)}</p>
              </div>
              <a href="${f}${d(e.linkPath)}" class="home-card-link">${d(e.linkLabel)}</a>
            </article>
          `).join(``)}
        </div>

        ${(n.howItWorks.proofStrip||[]).length>0?`
        <div class="home-proof-strip" aria-label="Measured engine footprint">
          ${n.howItWorks.proofStrip.map(e=>`
            <div class="home-proof-cell">
              <span class="home-proof-value">${d(e.value)}</span>
              <span class="home-proof-label">${d(e.label)}</span>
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
            <h2 id="heading-comparison">${d(n.comparison.heading)}</h2>
            <p>${d(n.comparison.subheading)}</p>
          </div>
        </div>

        <div class="home-compare-wrap">
          <table class="home-compare-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">${d(n.comparison.otherColumnLabel)}</th>
                <th scope="col" class="home-compare-ours-head">${d(n.comparison.thisColumnLabel)}</th>
              </tr>
            </thead>
            <tbody>
              ${n.comparison.rows.map(e=>`
                <tr>
                  <th scope="row">${d(e.aspect)}</th>
                  <td class="home-compare-other">${d(e.other)}</td>
                  <td class="home-compare-ours">${d(e.ours)}</td>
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
            <h2 id="heading-installed-packs">${d(r(n.installedPacks.heading,k))}</h2>
            <p>${d(r(n.installedPacks.subheading,k))}</p>
          </div>
          ${n.installedPacks.actionLabel?`<a href="${f}${d(n.installedPacks.actionPath)}" class="home-card-link" data-skin-action="${d(n.installedPacks.actionPath)}">${d(n.installedPacks.actionLabel)}</a>`:``}
        </div>

        <div class="home-grid-3">
          ${n.installedPacks.cards.map(e=>`
            <article class="home-card">
              <div>
                <div class="home-card-meta">${d(r(e.metaTemplate,k))}</div>
                <h3>${d(e.title)}</h3>
                <p>${d(e.body)}</p>
              </div>
              <div>
                <a href="${f}${d(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${d(e.primaryLabel)}</a>
                ${(e.sublinks||[]).length>0?`
                  <div class="home-sublinks">
                    ${e.sublinks.map(e=>`<a href="${f}${d(e.path)}">${d(e.label)}</a>`).join(``)}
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
            <h3>${d(e.heading)}</h3>
            <p>${d(r(e.body,k))}</p>
          </div>
        `).join(``)}
      </section>
      `:``}
    `;let I=n.studentPathways?.stages||[],L=p.querySelector(`#home-student-panel`),R=p.querySelectorAll(`.home-student-tab`);function z(e){let t=I[e]||I[0];t&&L&&(R.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),L.innerHTML=`
        <p class="home-student-summary">${d(t.summary)}</p>
        <div class="home-student-actions">
          ${(t.actions||[]).map(e=>`
            <a href="${f}${d(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${d(e.label)} &rarr;</a>
          `).join(``)}
        </div>
      `)}I.length>0&&(z(+(I.length>1)),R.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);z(Number.isFinite(t)?t:0)})}));let B=p.querySelector(`#featured-simulations`),V=p.querySelector(`#stage-viewport`),H=p.querySelector(`#sim-selector`),U=p.querySelector(`#sim-pill-nav`),W=p.querySelector(`#open-full-activity`),G=p.querySelectorAll(`.home-pack-tab`),K=p.querySelector(`#home-btn-stage-bsl`),q=p.querySelector(`#home-demo-status`);function ue(e){K&&(K.setAttribute(`aria-pressed`,String(e)),K.style.background=e?`#0284c7`:`#111827`,K.style.borderColor=e?`#38bdf8`:`#334155`,K.textContent=`🖐️ Live BSL Avatar: ${e?`ON`:`OFF`}`)}h=t(e=>{ue(e);try{V?.contentWindow?.postMessage({type:`SET_BSL`,enabled:e},`*`)}catch{}});function J(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);N=t,M=x.find(e=>e.id===t),V&&(V.src=P(M,t)),H&&(H.value=t),W&&(W.href=F(M,t)),U?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function Y(t,n,r,i,a=!1){(N!==t||V&&V.getAttribute(`src`)===`about:blank`)&&J(t),n&&(l()||e(!0),v(r)),q&&(q.textContent=i),a&&B&&window.requestAnimationFrame(()=>{B.scrollIntoView({behavior:`smooth`,block:`start`})})}let X=async()=>{let e=c?`stjosephs`:`lumina`;q&&(q.textContent=`Switching manifest live...`),await i(e)};p.querySelector(`#home-hero-one-touch-demo`)?.addEventListener(`click`,()=>{Y(`electronic-project-lab`,!0,`Welcome to Lumina. This live electronics lab is twelve kilobytes and runs offline with British Sign Language.`,`Live Demo Active · 150-in-1 Lab (~12 KB) + 60 FPS Vector BSL Avatar`,!0)}),p.querySelector(`#home-hero-skin-switch`)?.addEventListener(`click`,()=>{X()}),p.querySelector(`#home-demo-beat-1`)?.addEventListener(`click`,()=>{Y(`electronic-project-lab`,!0,`Welcome to Lumina. Drag wires on the 150 in 1 electronics lab, running completely offline.`,`Beat 1 · 150-in-1 Electronics Lab (~12 KB) + Live BSL Avatar`)}),p.querySelector(`#home-demo-beat-2`)?.addEventListener(`click`,()=>{Y(`bsl-fingerspelling`,!0,`Hello! This procedural British Sign Language avatar runs at sixty frames per second in sixty four kilobytes with zero video.`,`Beat 2 · Procedural BSL Avatar (~64 KB) + Interactive Signing Lab`)}),p.querySelector(`#home-demo-beat-3`)?.addEventListener(`click`,()=>{Y(`modular-bricks`,!1,``,`Beat 3 · Isometric 3D Modular Brick Engineering Studio (~10 KB)`)}),p.querySelector(`#home-demo-beat-skin`)?.addEventListener(`click`,()=>{X()}),K?.addEventListener(`click`,()=>{if(te()){let e=M?.title||`Lumina interactive vector lab`;v(`Now signing live for ${e}. Powered by Lumina.`),q&&(q.textContent=`BSL Avatar active · Signing "${e.split(`:`)[0]}"`)}}),p.querySelectorAll(`a[data-skin-action]`).forEach(e=>{let t=e.dataset.skinAction||``;(t===`?skin=stjosephs`||t===`?skin=lumina`)&&e.addEventListener(`click`,e=>{e.preventDefault(),i(t===`?skin=lumina`?`lumina`:`stjosephs`)})});function Z(e=!1){if(!H||!U)return;let t=se(j);t.length>0&&!t.some(e=>e.id===N)&&(M=t[0],N=t[0].id,e&&(V&&(V.src=P(M,N)),W&&(W.href=F(M,N)))),H.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===N&&(t.selected=!0),H.appendChild(t)}U.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===N)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>J(e.id),U.appendChild(t)}}G.forEach(e=>{e.addEventListener(`click`,()=>{j=e.dataset.pack||`featured`,G.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),Z(!0)})}),H?.addEventListener(`change`,e=>{J(e.target.value)}),Z(!1);let Q=p.querySelector(`#stage-loading-banner`);V?.addEventListener(`load`,()=>{Q&&V.getAttribute(`src`)!==`about:blank`&&(Q.style.display=`none`)});let $=()=>{V&&V.isConnected&&(V.getAttribute(`src`)===`about:blank`&&(V.src=P(M,N)),re(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-Dc6zY0WP.js`).then(e=>e.s);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2,3])).then(({bindEmbeddedPlayerAdapter:e})=>{p.isConnected&&(m=e({getIframe:()=>V,getActivePreset:()=>N,onLoadPreset:e=>J(e)}))}).catch(()=>{}))};typeof window<`u`&&typeof window.requestAnimationFrame==`function`?window.requestAnimationFrame(()=>{setTimeout($,60)}):setTimeout($,120)}y();let b=c(()=>{p.isConnected&&y()});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(p)||(_(),b(),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return p}export{f as default,f as renderHomePage};