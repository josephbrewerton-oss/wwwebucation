const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-Cbb9XCJJ.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-CEWZeKS8.js"])))=>i.map(i=>d[i]);
import{d as e,i as t,l as n,n as r,o as i,r as a}from"./boot-core-CEWZeKS8.js";import{u as o}from"./cartridge-vault-DzXcxBiY.js";function s(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function c(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function l(){let l=e(),u=document.createElement(`div`);u.className=`home-landing-stage`;let d=t().home,f=a(),p=new Set(o.map(e=>e.id)),m=[...(r().cartridges||[]).filter(e=>e&&e.id&&!p.has(e.id)&&e.type!==`Data`).map(e=>({id:e.id,base:e.id,type:e.type||`Sim`,kind:`lab`,isPlayableScene:!0,label:e.title||e.id,stage:e.stage||`CURRICULUM`,subject:e.subject||e.category||`Science`,section:e.section||`Curriculum Cartridges`,mount:e.mount,isCore:!0,tier:e.tier||`core`})),...o.filter(e=>e.isPlayableScene&&e.isCore)],h=[...f,...m].map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:c(e),externalUrl:e.externalUrl})),g=d.stage.featuredIds||[],_=new Map(g.map((e,t)=>[e,t])),v=new Set(g),y=[...f.map(e=>h.find(t=>t.id===e.id)).filter(e=>!!e),...g.map(e=>h.find(t=>t.id===e)).filter(e=>!!e),...h.filter(e=>!v.has(e.id)&&!e.externalUrl)],b=h.length,x=h.filter(e=>e.pack===`stem`).length,S=h.filter(e=>e.pack===`literacy`).length,C=h.filter(e=>e.pack===`catholic`).length,w=f.length,T={totalPlayable:b,stemCount:x,literacyCount:S,catholicCount:C,externalCount:w},E=[...w>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...d.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],D=w>0?`external`:E[0]?.id||`featured`,O=(D===`external`?h.find(e=>e.pack===`external`):y[0])||h[0],k=O?.id||`welcome`;function A(e){return e===`featured`?y.slice(0,12):h.filter(t=>t.pack===e).sort((e,t)=>(_.has(e.id)?_.get(e.id):9999)-(_.has(t.id)?_.get(t.id):9999))}function j(e,t){return e?.externalUrl?`${l}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${l}player.html?preset=${encodeURIComponent(t)}`}function M(e,t){return e?.externalUrl?`${l}media-player?src=${encodeURIComponent(e.externalUrl)}`:`${l}media-player?preset=${encodeURIComponent(t)}`}let N=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`;u.innerHTML=`
    <!-- 1. Engine-First Hero -->
    <header class="home-hero">
      <div class="home-kicker">
        ${(d.kickerItems||[]).map(e=>`<span>${s(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
      </div>

      <h1>${s(d.heroHeadline)}</h1>

      <p class="home-hero-lead">
        ${s(i(d.heroLeadTemplate,T))}
      </p>

      <div class="home-cta-row">
        ${(d.heroCtas||[]).map(e=>`
          <a href="${l}${s(e.path)}" class="${N(e.variant)}">${s(e.label)}</a>
        `).join(``)}
      </div>

      ${(d.heroSecondaryLinks||[]).length>0?`
        <div class="home-secondary-links">
          ${d.heroSecondaryLinks.map(e=>`
            <a href="${e.isAnchor?s(e.href||`#`):`${l}${s(e.path||``)}`}">${s(i(e.label,T))}</a>
          `).join(``)}
        </div>
      `:``}
    </header>

    <!-- 1b. Student Quick-Start Doorway (Pick Your Age / Key Stage) -->
    ${d.studentPathways&&(d.studentPathways.stages||[]).length>0?`
    <section id="student-quickstart" class="home-student-bar" aria-labelledby="heading-student-quickstart">
      <div class="home-student-head">
        <div>
          <div class="home-student-eyebrow">${s(d.studentPathways.eyebrow)}</div>
          <h2 id="heading-student-quickstart">${s(d.studentPathways.heading)}</h2>
        </div>
        <a href="${l}${s(d.studentPathways.profilePath)}" class="home-card-link">${s(d.studentPathways.profileLabel)}</a>
      </div>

      <div class="home-student-tabs" role="group" aria-label="Choose your age group or Key Stage">
        ${d.studentPathways.stages.map((e,t)=>`
          <button type="button" class="home-student-tab" data-stage-idx="${t}" aria-pressed="${String(t===1)}">
            <strong>${s(e.label)}</strong>
            <span>${s(e.ageRange)}</span>
          </button>
        `).join(``)}
      </div>

      <div id="home-student-panel" class="home-student-panel"></div>
    </section>
    `:``}

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            ${s(i(d.stage.subtitleTemplate,T))}
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">${s(d.stage.title)}</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 260px;">
          </select>
          <a href="${l}media-player?tool=create" style="padding: 8px 13px; font-size: 0.82rem; background: #0369a1; color: #ffffff; border: 1px solid #38bdf8; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            + Build a Lab
          </a>
          <a id="open-full-activity" href="${s(M(O,k))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        ${E.map(e=>`
          <button type="button" class="home-pack-tab" data-pack="${s(e.id)}" aria-pressed="${String(e.id===D)}">${s(i(e.labelTemplate,T))}</button>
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
          data-initial-src="${s(j(O,k))}"
          style="position: relative; z-index: 2; width: 100%; height: 500px; border: none; display: block; background: transparent;"
          title="Live AST Vector Player Stage">
        </iframe>
      </div>
    </section>

    <!-- 3. How Cartridges Are Created -->
    ${(d.howItWorks.cards||[]).length>0||(d.howItWorks.proofStrip||[]).length>0?`
    <section class="home-section" aria-labelledby="heading-how-it-works">
      <div class="home-section-head">
        <div>
          <h2 id="heading-how-it-works">${s(d.howItWorks.heading)}</h2>
          <p>${s(d.howItWorks.subheading)}</p>
        </div>
      </div>

      <div class="home-grid-3">
        ${(d.howItWorks.cards||[]).map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-index">${s(e.index)}</div>
              <h3>${s(e.title)}</h3>
              <p>${s(e.body)}</p>
            </div>
            <a href="${l}${s(e.linkPath)}" class="home-card-link">${s(e.linkLabel)}</a>
          </article>
        `).join(``)}
      </div>

      ${(d.howItWorks.proofStrip||[]).length>0?`
      <div class="home-proof-strip" aria-label="Measured engine footprint">
        ${d.howItWorks.proofStrip.map(e=>`
          <div class="home-proof-cell">
            <span class="home-proof-value">${s(e.value)}</span>
            <span class="home-proof-label">${s(e.label)}</span>
          </div>
        `).join(``)}
      </div>
      `:``}
    </section>
    `:``}

    <!-- 3b. Open Cartridge Engine vs Typical Cloud EdTech -->
    ${d.comparison&&(d.comparison.rows||[]).length>0?`
    <section class="home-section" aria-labelledby="heading-comparison">
      <div class="home-section-head">
        <div>
          <h2 id="heading-comparison">${s(d.comparison.heading)}</h2>
          <p>${s(d.comparison.subheading)}</p>
        </div>
      </div>

      <div class="home-compare-wrap">
        <table class="home-compare-table">
          <thead>
            <tr>
              <th scope="col">Capability</th>
              <th scope="col">${s(d.comparison.otherColumnLabel)}</th>
              <th scope="col" class="home-compare-ours-head">${s(d.comparison.thisColumnLabel)}</th>
            </tr>
          </thead>
          <tbody>
            ${d.comparison.rows.map(e=>`
              <tr>
                <th scope="row">${s(e.aspect)}</th>
                <td class="home-compare-other">${s(e.other)}</td>
                <td class="home-compare-ours">${s(e.ours)}</td>
              </tr>
            `).join(``)}
          </tbody>
        </table>
      </div>
    </section>
    `:``}

    <!-- 4. Pre-Loaded Curriculum Packs -->
    ${(d.installedPacks.cards||[]).length>0?`
    <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
      <div class="home-section-head">
        <div>
          <h2 id="heading-installed-packs">${s(d.installedPacks.heading)}</h2>
          <p>${s(i(d.installedPacks.subheading,T))}</p>
        </div>
        ${d.installedPacks.actionLabel?`<a href="${l}${s(d.installedPacks.actionPath)}" class="home-card-link">${s(d.installedPacks.actionLabel)}</a>`:``}
      </div>

      <div class="home-grid-3">
        ${d.installedPacks.cards.map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-meta">${s(i(e.metaTemplate,T))}</div>
              <h3>${s(e.title)}</h3>
              <p>${s(e.body)}</p>
            </div>
            <div>
              <a href="${l}${s(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${s(e.primaryLabel)}</a>
              ${(e.sublinks||[]).length>0?`
                <div class="home-sublinks">
                  ${e.sublinks.map(e=>`<a href="${l}${s(e.path)}">${s(e.label)}</a>`).join(``)}
                </div>
              `:``}
            </div>
          </article>
        `).join(``)}
      </div>
    </section>
    `:``}

    <!-- 5. Open Access & Safeguarding Guarantees -->
    ${(d.trustBand||[]).length>0?`
    <section class="home-trust-band" aria-label="Platform guarantees">
      ${d.trustBand.map(e=>`
        <div>
          <h3>${s(e.heading)}</h3>
          <p>${s(i(e.body,T))}</p>
        </div>
      `).join(``)}
    </section>
    `:``}
  `;let P=d.studentPathways?.stages||[],F=u.querySelector(`#home-student-panel`),I=u.querySelectorAll(`.home-student-tab`);function L(e){let t=P[e]||P[0];t&&F&&(I.forEach(t=>{t.setAttribute(`aria-pressed`,String(Number(t.dataset.stageIdx)===e))}),F.innerHTML=`
      <p class="home-student-summary">${s(t.summary)}</p>
      <div class="home-student-actions">
        ${(t.actions||[]).map(e=>`
          <a href="${l}${s(e.path)}" class="${e.primary?`home-btn-primary`:`home-btn-outline`}">${s(e.label)} &rarr;</a>
        `).join(``)}
      </div>
    `)}P.length>0&&(L(+(P.length>1)),I.forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.stageIdx||0);L(Number.isFinite(t)?t:0)})}));let R=u.querySelector(`#stage-viewport`),z=u.querySelector(`#sim-selector`),B=u.querySelector(`#sim-pill-nav`),V=u.querySelector(`#open-full-activity`),H=u.querySelectorAll(`.home-pack-tab`);function U(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);k=t,O=h.find(e=>e.id===t),R&&(R.src=j(O,t)),z&&(z.value=t),V&&(V.href=M(O,t)),B?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function W(e=!1){if(!z||!B)return;let t=A(D);t.length>0&&!t.some(e=>e.id===k)&&(O=t[0],k=t[0].id,e&&(R&&(R.src=j(O,k)),V&&(V.href=M(O,k)))),z.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===k&&(t.selected=!0),z.appendChild(t)}B.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===k)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>U(e.id),B.appendChild(t)}}H.forEach(e=>{e.addEventListener(`click`,()=>{D=e.dataset.pack||`featured`,H.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),W(!0)})}),z?.addEventListener(`change`,e=>{U(e.target.value)}),W(!1);let G=null,K=u.querySelector(`#stage-loading-banner`);R?.addEventListener(`load`,()=>{K&&R.getAttribute(`src`)!==`about:blank`&&(K.style.display=`none`)});let q=()=>{R&&R.isConnected&&(R.getAttribute(`src`)===`about:blank`&&(R.src=j(O,k)),n(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-Cbb9XCJJ.js`).then(e=>e.o);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1,2])).then(({bindEmbeddedPlayerAdapter:e})=>{u.isConnected&&(G=e({getIframe:()=>R,getActivePreset:()=>k,onLoadPreset:e=>U(e)}))}).catch(()=>{}))};if(typeof window<`u`&&typeof window.requestAnimationFrame==`function`?window.requestAnimationFrame(()=>{setTimeout(q,60)}):setTimeout(q,120),typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(u)||(G&&=(G(),null),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return u}export{l as default,l as renderHomePage};