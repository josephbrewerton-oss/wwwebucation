const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoSiteManager-BegLNfUB.js","assets/rolldown-runtime-BLXQ4ufn.js"])))=>i.map(i=>d[i]);
import{b as e,g as t,m as n,p as r,u as i}from"./cartridge-vault-Bc21H2XS.js";import{W as a}from"./bsl-engine-DSjmjX9F.js";function o(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function s(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function c(){let c=e(),l=document.createElement(`div`);l.className=`home-landing-stage`;let u=n().home,d=r(),f=i.filter(e=>e.isPlayableScene&&e.isCore),p=[...d,...f].map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:s(e),externalUrl:e.externalUrl})),m=u.stage.featuredIds||[],h=new Set(m),g=[...d.map(e=>p.find(t=>t.id===e.id)).filter(e=>!!e),...m.map(e=>p.find(t=>t.id===e)).filter(e=>!!e),...p.filter(e=>!h.has(e.id)&&!e.externalUrl)],_=p.length,v=p.filter(e=>e.pack===`stem`).length,y=p.filter(e=>e.pack===`literacy`).length,b=p.filter(e=>e.pack===`catholic`).length,x=d.length,S={totalPlayable:_,stemCount:v,literacyCount:y,catholicCount:b,externalCount:x},C=[...x>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...u.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],w=x>0?`external`:C[0]?.id||`featured`,T=(w===`external`?p.find(e=>e.pack===`external`):g[0])||p[0],E=T?.id||`welcome`;function D(e){return e===`featured`?g.slice(0,12):p.filter(t=>t.pack===e)}function O(e,t){return e?.externalUrl?`${c}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${c}player.html?preset=${encodeURIComponent(t)}`}function k(e,t){return e?.externalUrl?`${c}player?src=${encodeURIComponent(e.externalUrl)}`:`${c}player?preset=${encodeURIComponent(t)}`}let A=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`;l.innerHTML=`
    <!-- 1. Engine-First Hero -->
    <header class="home-hero">
      <div class="home-kicker">
        ${(u.kickerItems||[]).map(e=>`<span>${o(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
      </div>

      <h1>${o(u.heroHeadline)}</h1>

      <p class="home-hero-lead">
        ${o(t(u.heroLeadTemplate,S))}
      </p>

      <div class="home-cta-row">
        ${(u.heroCtas||[]).map(e=>`
          <a href="${c}${o(e.path)}" class="${A(e.variant)}">${o(e.label)}</a>
        `).join(``)}
      </div>

      ${(u.heroSecondaryLinks||[]).length>0?`
        <div class="home-secondary-links">
          ${u.heroSecondaryLinks.map(e=>`
            <a href="${e.isAnchor?o(e.href||`#`):`${c}${o(e.path||``)}`}">${o(t(e.label,S))}</a>
          `).join(``)}
        </div>
      `:``}
    </header>

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            ${o(t(u.stage.subtitleTemplate,S))}
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">${o(u.stage.title)}</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 280px;">
          </select>
          <a id="open-full-activity" href="${o(k(T,E))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        ${C.map(e=>`
          <button type="button" class="home-pack-tab" data-pack="${o(e.id)}" aria-pressed="${String(e.id===w)}">${o(t(e.labelTemplate,S))}</button>
        `).join(``)}
      </div>

      <!-- Quick Cartridge Selector Buttons -->
      <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

      <!-- Live Pure-SVG Stage -->
      <div style="border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${o(O(T,E))}"
          loading="lazy"
          style="width: 100%; height: 500px; border: none; display: block;"
          title="Live AST Vector Player Stage">
        </iframe>
      </div>
    </section>

    <!-- 3. How Cartridges Are Created -->
    ${(u.howItWorks.cards||[]).length>0||(u.howItWorks.proofStrip||[]).length>0?`
    <section class="home-section" aria-labelledby="heading-how-it-works">
      <div class="home-section-head">
        <div>
          <h2 id="heading-how-it-works">${o(u.howItWorks.heading)}</h2>
          <p>${o(u.howItWorks.subheading)}</p>
        </div>
      </div>

      <div class="home-grid-3">
        ${(u.howItWorks.cards||[]).map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-index">${o(e.index)}</div>
              <h3>${o(e.title)}</h3>
              <p>${o(e.body)}</p>
            </div>
            <a href="${c}${o(e.linkPath)}" class="home-card-link">${o(e.linkLabel)}</a>
          </article>
        `).join(``)}
      </div>

      ${(u.howItWorks.proofStrip||[]).length>0?`
      <div class="home-proof-strip" aria-label="Measured engine footprint">
        ${u.howItWorks.proofStrip.map(e=>`
          <div class="home-proof-cell">
            <span class="home-proof-value">${o(e.value)}</span>
            <span class="home-proof-label">${o(e.label)}</span>
          </div>
        `).join(``)}
      </div>
      `:``}
    </section>
    `:``}

    <!-- 4. Pre-Loaded Curriculum Packs -->
    ${(u.installedPacks.cards||[]).length>0?`
    <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
      <div class="home-section-head">
        <div>
          <h2 id="heading-installed-packs">${o(u.installedPacks.heading)}</h2>
          <p>${o(t(u.installedPacks.subheading,S))}</p>
        </div>
        ${u.installedPacks.actionLabel?`<a href="${c}${o(u.installedPacks.actionPath)}" class="home-card-link">${o(u.installedPacks.actionLabel)}</a>`:``}
      </div>

      <div class="home-grid-3">
        ${u.installedPacks.cards.map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-meta">${o(t(e.metaTemplate,S))}</div>
              <h3>${o(e.title)}</h3>
              <p>${o(e.body)}</p>
            </div>
            <div>
              <a href="${c}${o(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${o(e.primaryLabel)}</a>
              ${(e.sublinks||[]).length>0?`
                <div class="home-sublinks">
                  ${e.sublinks.map(e=>`<a href="${c}${o(e.path)}">${o(e.label)}</a>`).join(``)}
                </div>
              `:``}
            </div>
          </article>
        `).join(``)}
      </div>
    </section>
    `:``}

    <!-- 5. Open Access & Safeguarding Guarantees -->
    ${(u.trustBand||[]).length>0?`
    <section class="home-trust-band" aria-label="Platform guarantees">
      ${u.trustBand.map(e=>`
        <div>
          <h3>${o(e.heading)}</h3>
          <p>${o(t(e.body,S))}</p>
        </div>
      `).join(``)}
    </section>
    `:``}
  `;let j=l.querySelector(`#stage-viewport`),M=l.querySelector(`#sim-selector`),N=l.querySelector(`#sim-pill-nav`),P=l.querySelector(`#open-full-activity`),F=l.querySelectorAll(`.home-pack-tab`);function I(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);E=t,T=p.find(e=>e.id===t),j&&(j.src=O(T,t)),M&&(M.value=t),P&&(P.href=k(T,t)),N?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function L(e=!1){if(!M||!N)return;let t=D(w);t.length>0&&!t.some(e=>e.id===E)&&(T=t[0],E=t[0].id,e&&(j&&(j.src=O(T,E)),P&&(P.href=k(T,E)))),M.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===E&&(t.selected=!0),M.appendChild(t)}N.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===E)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>I(e.id),N.appendChild(t)}}F.forEach(e=>{e.addEventListener(`click`,()=>{w=e.dataset.pack||`featured`,F.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),L(!0)})}),M?.addEventListener(`change`,e=>{I(e.target.value)}),L(!1);let R=null,z=()=>{j&&j.isConnected&&(j.getAttribute(`src`)===`about:blank`&&(j.src=O(T,E)),a(async()=>{let{bindEmbeddedPlayerAdapter:e}=await import(`./nanoSiteManager-BegLNfUB.js`).then(e=>e.o);return{bindEmbeddedPlayerAdapter:e}},__vite__mapDeps([0,1])).then(({bindEmbeddedPlayerAdapter:e})=>{l.isConnected&&(R=e({getIframe:()=>j,getActivePreset:()=>E,onLoadPreset:e=>I(e)}))}).catch(()=>{}))};if(typeof window<`u`&&`requestIdleCallback`in window?window.requestIdleCallback(z,{timeout:1800}):setTimeout(z,600),typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.body.contains(l)||(R&&=(R(),null),e.disconnect())});e.observe(document.body,{childList:!0,subtree:!0})}return l}export{c as default,c as renderHomePage};