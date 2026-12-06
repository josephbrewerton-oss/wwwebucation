import{b as e,g as t,m as n,p as r,u as i}from"./cartridge-vault-uEolZjud.js";function a(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function o(e){if(e.externalUrl)return`external`;let t=(e.section||``).toLowerCase();return t.includes(`catholic`)||t.includes(`liturgy`)||t.includes(`sacrament`)?`catholic`:t.includes(`english`)||t.includes(`phonics`)||t.includes(`language`)?`literacy`:`stem`}function s(){let s=e(),c=document.createElement(`div`);c.className=`home-landing-stage`;let l=n().home,u=r(),d=i.filter(e=>e.isPlayableScene&&e.isCore),f=[...u,...d].map(e=>({id:e.id,title:e.label,mount:e.mount||`/curriculum/${e.id}`,subject:e.subject||`Curriculum`,section:e.section||`Curriculum Cartridges`,pack:o(e),externalUrl:e.externalUrl})),p=l.stage.featuredIds||[],m=new Set(p),h=[...u.map(e=>f.find(t=>t.id===e.id)).filter(e=>!!e),...p.map(e=>f.find(t=>t.id===e)).filter(e=>!!e),...f.filter(e=>!m.has(e.id)&&!e.externalUrl)],g=f.length,_=f.filter(e=>e.pack===`stem`).length,v=f.filter(e=>e.pack===`literacy`).length,y=f.filter(e=>e.pack===`catholic`).length,b=u.length,x={totalPlayable:g,stemCount:_,literacyCount:v,catholicCount:y,externalCount:b},S=[...b>0?[{id:`external`,labelTemplate:`External Repo ({externalCount})`}]:[],...l.stage.packTabs||[{id:`featured`,labelTemplate:`Featured Mix`}]],C=b>0?`external`:S[0]?.id||`featured`,w=(C===`external`?f.find(e=>e.pack===`external`):h[0])||f[0],T=w?.id||`welcome`;function E(e){return e===`featured`?h.slice(0,12):f.filter(t=>t.pack===e)}function D(e,t){return e?.externalUrl?`${s}player.html?url=${encodeURIComponent(e.externalUrl)}`:`${s}player.html?preset=${encodeURIComponent(t)}`}function O(e,t){return e?.externalUrl?`${s}player?src=${encodeURIComponent(e.externalUrl)}`:`${s}player?preset=${encodeURIComponent(t)}`}let k=e=>e===`primary`?`home-btn-primary`:e===`dark`?`home-btn-dark`:`home-btn-outline`;c.innerHTML=`
    <!-- 1. Engine-First Hero -->
    <header class="home-hero">
      <div class="home-kicker">
        ${(l.kickerItems||[]).map(e=>`<span>${a(e)}</span>`).join(`<span aria-hidden="true">&middot;</span>`)}
      </div>

      <h1>${a(l.heroHeadline)}</h1>

      <p class="home-hero-lead">
        ${a(t(l.heroLeadTemplate,x))}
      </p>

      <div class="home-cta-row">
        ${(l.heroCtas||[]).map(e=>`
          <a href="${s}${a(e.path)}" class="${k(e.variant)}">${a(e.label)}</a>
        `).join(``)}
      </div>

      ${(l.heroSecondaryLinks||[]).length>0?`
        <div class="home-secondary-links">
          ${l.heroSecondaryLinks.map(e=>`
            <a href="${e.isAnchor?a(e.href||`#`):`${s}${a(e.path||``)}`}">${a(e.label)}</a>
          `).join(``)}
        </div>
      `:``}
    </header>

    <!-- 2. Live Engine Stage with Pack Switcher -->
    <section id="featured-simulations" class="home-stage-shell" aria-label="Live AST Vector Engine Demo">
      <div class="home-stage-header">
        <div>
          <div style="font-size: 0.78rem; color: #7dd3fc; font-weight: 600; margin-bottom: 2px;">
            ${a(t(l.stage.subtitleTemplate,x))}
          </div>
          <strong style="font-size: 1.06rem; color: #f8fafc;">${a(l.stage.title)}</strong>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select id="sim-selector" aria-label="Select Pre-Loaded Cartridge" style="padding: 8px 12px; border-radius: 8px; background: #111827; color: #f8fafc; border: 1px solid #334155; font-weight: 600; font-size: 0.84rem; cursor: pointer; max-width: 280px;">
          </select>
          <a id="open-full-activity" href="${a(O(w,T))}" style="padding: 8px 14px; font-size: 0.82rem; background: #1e293b; color: #ffffff; border: 1px solid #334155; border-radius: 8px; text-decoration: none; font-weight: 700; white-space: nowrap;">
            Open Full Player &nearr;
          </a>
        </div>
      </div>

      <!-- Interactive Pack Filter Tabs -->
      <div id="home-pack-tabs" class="home-pack-tabs" role="group" aria-label="Filter pre-loaded cartridges by pack">
        ${S.map(e=>`
          <button type="button" class="home-pack-tab" data-pack="${a(e.id)}" aria-pressed="${String(e.id===C)}">${a(t(e.labelTemplate,x))}</button>
        `).join(``)}
      </div>

      <!-- Quick Cartridge Selector Buttons -->
      <nav id="sim-pill-nav" class="home-sim-list" aria-label="Quick cartridge selector"></nav>

      <!-- Live Pure-SVG Stage -->
      <div style="border-radius: 12px; overflow: hidden; min-height: 480px; background: #090d16; border: 1px solid #1e293b;">
        <iframe
          id="stage-viewport"
          src="about:blank"
          data-initial-src="${a(D(w,T))}"
          loading="lazy"
          style="width: 100%; height: 500px; border: none; display: block;"
          title="Live AST Vector Player Stage">
        </iframe>
      </div>
    </section>

    <!-- 3. How Cartridges Are Created -->
    ${(l.howItWorks.cards||[]).length>0||(l.howItWorks.proofStrip||[]).length>0?`
    <section class="home-section" aria-labelledby="heading-how-it-works">
      <div class="home-section-head">
        <div>
          <h2 id="heading-how-it-works">${a(l.howItWorks.heading)}</h2>
          <p>${a(l.howItWorks.subheading)}</p>
        </div>
      </div>

      <div class="home-grid-3">
        ${(l.howItWorks.cards||[]).map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-index">${a(e.index)}</div>
              <h3>${a(e.title)}</h3>
              <p>${a(e.body)}</p>
            </div>
            <a href="${s}${a(e.linkPath)}" class="home-card-link">${a(e.linkLabel)}</a>
          </article>
        `).join(``)}
      </div>

      ${(l.howItWorks.proofStrip||[]).length>0?`
      <div class="home-proof-strip" aria-label="Measured engine footprint">
        ${l.howItWorks.proofStrip.map(e=>`
          <div class="home-proof-cell">
            <span class="home-proof-value">${a(e.value)}</span>
            <span class="home-proof-label">${a(e.label)}</span>
          </div>
        `).join(``)}
      </div>
      `:``}
    </section>
    `:``}

    <!-- 4. Pre-Loaded Curriculum Packs -->
    ${(l.installedPacks.cards||[]).length>0?`
    <section id="installed-packs" class="home-section" aria-labelledby="heading-installed-packs">
      <div class="home-section-head">
        <div>
          <h2 id="heading-installed-packs">${a(l.installedPacks.heading)}</h2>
          <p>${a(l.installedPacks.subheading)}</p>
        </div>
        ${l.installedPacks.actionLabel?`<a href="${s}${a(l.installedPacks.actionPath)}" class="home-card-link">${a(l.installedPacks.actionLabel)}</a>`:``}
      </div>

      <div class="home-grid-3">
        ${l.installedPacks.cards.map(e=>`
          <article class="home-card">
            <div>
              <div class="home-card-meta">${a(t(e.metaTemplate,x))}</div>
              <h3>${a(e.title)}</h3>
              <p>${a(e.body)}</p>
            </div>
            <div>
              <a href="${s}${a(e.primaryPath)}" class="home-card-link" style="margin-bottom: 0.75rem;">${a(e.primaryLabel)}</a>
              ${(e.sublinks||[]).length>0?`
                <div class="home-sublinks">
                  ${e.sublinks.map(e=>`<a href="${s}${a(e.path)}">${a(e.label)}</a>`).join(``)}
                </div>
              `:``}
            </div>
          </article>
        `).join(``)}
      </div>
    </section>
    `:``}

    <!-- 5. Open Access & Safeguarding Guarantees -->
    ${(l.trustBand||[]).length>0?`
    <section class="home-trust-band" aria-label="Platform guarantees">
      ${l.trustBand.map(e=>`
        <div>
          <h3>${a(e.heading)}</h3>
          <p>${a(t(e.body,x))}</p>
        </div>
      `).join(``)}
    </section>
    `:``}
  `;let A=c.querySelector(`#stage-viewport`),j=c.querySelector(`#sim-selector`),M=c.querySelector(`#sim-pill-nav`),N=c.querySelector(`#open-full-activity`),P=c.querySelectorAll(`.home-pack-tab`);function F(e){let t=String(e||``).replace(/[^a-zA-Z0-9_-]/g,``);T=t,w=f.find(e=>e.id===t),A&&(A.src=D(w,t)),j&&(j.value=t),N&&(N.href=O(w,t)),M?.querySelectorAll(`.home-sim-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.id===t))})}function I(e=!1){if(!j||!M)return;let t=E(C);t.length>0&&!t.some(e=>e.id===T)&&(w=t[0],T=t[0].id,e&&(A&&(A.src=D(w,T)),N&&(N.href=O(w,T)))),j.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e.id,t.textContent=`${e.title} (${e.subject})`,e.id===T&&(t.selected=!0),j.appendChild(t)}M.replaceChildren();for(let e of t.slice(0,10)){let t=document.createElement(`button`);t.type=`button`,t.className=`home-sim-btn`,t.dataset.id=e.id,t.setAttribute(`aria-pressed`,String(e.id===T)),t.textContent=e.title.split(`:`)[0],t.onclick=()=>F(e.id),M.appendChild(t)}}P.forEach(e=>{e.addEventListener(`click`,()=>{C=e.dataset.pack||`featured`,P.forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),I(!0)})}),j?.addEventListener(`change`,e=>{F(e.target.value)}),I(!1);let L=()=>{A&&A.isConnected&&A.getAttribute(`src`)===`about:blank`&&(A.src=D(w,T))};return typeof window<`u`&&`requestIdleCallback`in window?window.requestIdleCallback(L,{timeout:1800}):setTimeout(L,600),c}export{s as default,s as renderHomePage};