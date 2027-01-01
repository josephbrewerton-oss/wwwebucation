const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/exportAstbsPack-CH9d9JUy.js","assets/rolldown-runtime-9C0vUP4u.js","assets/boot-core-Dxj1QCb-.js","assets/astbsPackCodec-CzA2KWkR.js","assets/cartridgeIntegrity-BvsATAF6.js"])))=>i.map(i=>d[i]);
import{b as e,g}from"./boot-core-Dxj1QCb-.js";import{classroomBeacon as a}from"./classroomBeacon-BM6ysOnA.js";import{f}from"./cartridge-vault-B0CGc8Oc.js";import{i,n,r,s}from"./studentProfileStore-CD53Llb-.js";function c(e){return(e||``).replace(/[&<>'"]/g,e=>{switch(e){case`&`:return`&amp;`;case`<`:return`&lt;`;case`>`:return`&gt;`;case`'`:return`&#39;`;case`"`:return`&quot;`;default:return e}})}function l(){let l=e(),u=document.createElement(`div`);return u.className=`stj-page-shell`,async function(){let e=await s(),d=e.profile;u.innerHTML=`
      <header>
        <nav class="stj-breadcrumb" aria-label="Breadcrumb">
          <a href="${l}">Home</a>
          <span class="stj-meta-separator" aria-hidden="true">/</span>
          <span class="stj-breadcrumb-current">Teacher Beacon &amp; MIS Console</span>
        </nav>
        <h1 class="stj-page-heading">Classroom Synchroniser &amp; MIS Markbook Console</h1>
        <p class="stj-page-lead">
          Broadcast interactive 60 FPS cartridges to pupil devices over local peer channels and export RFC 4180 attainment sheets directly into Arbor, Bromcom, or ESS SIMS.
        </p>
      </header>

      <!-- 01. Broadcast Command Center -->
      <section class="stj-card" aria-labelledby="beacon-broadcast-heading">
        <div class="stj-section-header">
          <div>
            <h2 id="beacon-broadcast-heading" class="stj-section-title">01. Classroom Cartridge Broadcast</h2>
            <p class="stj-section-subtitle">
              Push any verified simulation scene to connected classroom Chromebooks, smartboards, and tablets with zero cloud latency.
            </p>
          </div>
          <div class="stj-meta-strip tabular-nums">
            <span>${f.length} verified cartridges ready</span>
          </div>
        </div>

        <div class="stj-beacon-controls">
          <label for="beacon-cartridge-select" class="sr-only">Select curriculum cartridge to broadcast</label>
          <select id="beacon-cartridge-select" class="stj-select stj-beacon-select">
            ${f.map(e=>`<option value="${c(e.id)}">${c(e.label)} (${c(e.stage)})</option>`).join(``)}
          </select>
          <button type="button" id="btn-broadcast-scene" class="stj-btn stj-btn-primary">
            Broadcast to Class
          </button>
          <a href="${l}player?preset=${encodeURIComponent(f[0]?.id||`kinetic-gas`)}" id="link-preview-selected" class="stj-btn stj-btn-secondary">
            Open Selected Lab
          </a>
        </div>

        <div id="beacon-toast" role="status" aria-live="polite" class="stj-status-notice stj-status-notice-success stj-mt-4 stj-hidden"></div>
      </section>

      <!-- 02. UK MIS Markbook & Attainment Export -->
      <section class="stj-card" aria-labelledby="beacon-mis-heading">
        <div class="stj-section-header">
          <div>
            <h2 id="beacon-mis-heading" class="stj-section-title">02. Arbor, Bromcom &amp; ESS SIMS Assessment Export</h2>
            <p class="stj-section-subtitle">
              Export local device checkpoint mastery into a direct-import MIS CSV sheet mapped to UK National Curriculum attainment bands.
            </p>
          </div>
          <div class="stj-meta-strip">
            <span>Identifier: ${c(d.alias)}</span>
            <span class="stj-meta-separator" aria-hidden="true">·</span>
            <span>Cohort: ${c(d.cohortCode)}</span>
            <span class="stj-meta-separator" aria-hidden="true">·</span>
            <a href="${l}profile">Edit Cohort / UPN</a>
          </div>
        </div>

        <div class="stj-stat-grid stj-mb-5">
          <div class="stj-stat-card">
            <span class="stj-stat-label">Recorded Attempts</span>
            <strong class="stj-stat-value tabular-nums">${e.totalAttempts}</strong>
            <span class="stj-stat-desc">Checkpoints &amp; drills</span>
          </div>
          <div class="stj-stat-card">
            <span class="stj-stat-label">Cohort Accuracy</span>
            <strong class="stj-stat-value tabular-nums">${e.overallAccuracy}%</strong>
            <span class="stj-stat-desc">${e.totalCorrect} correct responses</span>
          </div>
          <div class="stj-stat-card">
            <span class="stj-stat-label">Units Practised</span>
            <strong class="stj-stat-value tabular-nums">${e.topicsPracticedCount}</strong>
            <span class="stj-stat-desc">${e.topicsMasteredCount} units mastered</span>
          </div>
        </div>

        <div class="stj-action-row">
          <button type="button" id="btn-teacher-arbor-csv" class="stj-btn stj-btn-primary">
            Export Arbor / Bromcom / SIMS CSV
          </button>
          <button type="button" id="btn-teacher-certificate" class="stj-btn stj-btn-secondary">
            Printable Progress Certificate
          </button>
          <button type="button" id="btn-teacher-passport" class="stj-btn stj-btn-secondary">
            Export JSON Learning Passport
          </button>
        </div>

        <div id="mis-export-toast" role="status" aria-live="polite" class="stj-status-notice stj-status-notice-success stj-mt-4 stj-hidden"></div>
      </section>

      <!-- 03. Offline Classroom Subject Packs (.astbs) -->
      <section class="stj-card" aria-labelledby="beacon-packs-heading">
        <div class="stj-section-header">
          <div>
            <h2 id="beacon-packs-heading" class="stj-section-title">03. Offline Classroom Subject Packs (.astbs)</h2>
            <p class="stj-section-subtitle">
              Download self-verifying binary capsules with embedded SHA-256 digests for USB sticks, rural classrooms, and air-gapped tablets. Pupils can drag-and-drop any pack straight into the Player Import dropbox.
            </p>
          </div>
          <div class="stj-meta-strip">
            <span>SHA-256 verified</span>
            <span class="stj-meta-separator" aria-hidden="true">·</span>
            <span>Zero network on pupil devices</span>
          </div>
        </div>

        <div class="stj-beacon-controls">
          <label for="beacon-pack-select" class="sr-only">Select curated offline subject pack</label>
          <select id="beacon-pack-select" class="stj-select stj-beacon-select">
            <option value="eyfs-ks1-phonics-readers">EYFS/KS1 Decodable Phonics Readers (7-in-1)</option>
            <option value="ks3-ks4-science-labs">KS3/KS4 Science Laboratories (8-in-1)</option>
            <option value="maths-strategy-suite">Mathematics &amp; Strategy Suite (6-in-1)</option>
            <option value="stem-starter-capsule">Complete STEM Classroom Starter (8-in-1)</option>
          </select>
          <button type="button" id="btn-download-astbs-pack" class="stj-btn stj-btn-primary">
            Download Subject Pack (.astbs)
          </button>
        </div>

        <div id="pack-export-toast" role="status" aria-live="polite" class="stj-status-notice stj-status-notice-success stj-mt-4 stj-hidden"></div>
      </section>
    `;let o=u.querySelector(`#beacon-cartridge-select`),p=u.querySelector(`#link-preview-selected`),m=u.querySelector(`#beacon-toast`),h=u.querySelector(`#mis-export-toast`);o?.addEventListener(`change`,()=>{p&&o.value&&(p.href=`${l}player?preset=${encodeURIComponent(o.value)}`)}),u.querySelector(`#btn-broadcast-scene`)?.addEventListener(`click`,()=>{let e=o?.value;e&&(a.broadcastAstScene(e),m&&(m.textContent=`Broadcasted cartridge "${e}" to active classroom devices.`,m.classList.remove(`stj-hidden`)))});let t=e=>{h&&(h.textContent=e,h.classList.remove(`stj-hidden`))};u.querySelector(`#btn-teacher-arbor-csv`)?.addEventListener(`click`,async()=>{await r(),t(`Exported RFC 4180 assessment CSV for Arbor, Bromcom, and ESS SIMS.`)}),u.querySelector(`#btn-teacher-certificate`)?.addEventListener(`click`,async()=>{await n(),t(`Downloaded printable HTML Progress Certificate.`)}),u.querySelector(`#btn-teacher-passport`)?.addEventListener(`click`,async()=>{await i(),t(`Exported portable JSON Learning Passport.`)});let _=u.querySelector(`#pack-export-toast`),v=u.querySelector(`#beacon-pack-select`),y=u.querySelector(`#btn-download-astbs-pack`);y?.addEventListener(`click`,async()=>{let e=v?.value||`eyfs-ks1-phonics-readers`;y.disabled=!0,y.textContent=`Building Pack...`;try{let a=await(await g(()=>import(`./exportAstbsPack-CH9d9JUy.js`),__vite__mapDeps([0,1,2,3,4]))).downloadCuratedAstbsPack(e),f=(a.byteLength/1024).toFixed(1);_&&(_.textContent=`Downloaded ${a.filename} (${a.entryCount} cartridges · ${f} KiB · SHA-256 verified).`,_.classList.remove(`stj-hidden`))}catch(e){_&&(_.textContent=`Pack export failed: ${e?.message||`Unable to package cartridges.`}`,_.classList.remove(`stj-hidden`))}finally{y.disabled=!1,y.textContent=`Download Subject Pack (.astbs)`}})}(),u}export{l as default,l as renderTeacherBeaconPage};