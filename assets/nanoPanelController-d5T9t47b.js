import{n as e}from"./index-Dpp9L_P4.js";import{r as t}from"./studio-DFnA-D87.js";import{p as n}from"./boot-core-CzZS680E.js";function r(r){let{panelEl:i,getActiveKind:a,getCurrentSpec:o,onApplySpec:s,setStatus:c}=r,l=i.querySelector(`#studio-nano-hw-status`),u=i.querySelector(`#studio-nano-mode-enrich`),d=i.querySelector(`#studio-nano-mode-draft`),f=i.querySelector(`#studio-nano-prompt-label`),p=i.querySelector(`#studio-nano-prompt`),m=i.querySelector(`#studio-nano-run`),h=i.querySelector(`#studio-nano-stop`),g=i.querySelector(`#studio-nano-recheck`),_=i.querySelector(`#studio-nano-progress`),v=i.querySelector(`#studio-nano-review`),y=null,b=null,x=`enrich`,S=!1,C=null,w=[],T=null,E=new Set;function D(){C&&=(C.abort(),null),S=!1,w=[],T=null,E.clear(),h.hidden=!0,m.disabled=!(!b||b.available),m.textContent=`Ask Nano for Suggestions`,_.textContent=``,v.hidden=!0,v.innerHTML=``}function O(){if(!y)return;let e=y.getNanoGuideTemplateHint(a());u.textContent=e.enrichLabel,d.textContent=e.draftLabel;let t=x===`draft`;u.classList.toggle(`is-active`,!t),d.classList.toggle(`is-active`,t),u.setAttribute(`aria-pressed`,String(!t)),d.setAttribute(`aria-pressed`,String(t)),f.textContent=t?`Topic or rough notes to draft from (you approve every item before applying)`:`Optional instructions for Nano (leave blank to fill missing data gaps 1-by-1 & fix errors)`,p.placeholder=t?e.draftPlaceholder:e.enrichPlaceholder}function k(){b&&(l.className=`studio-nano-status ${b.available?`is-ready`:`is-eco`}`,b.available?(l.innerHTML=`<span>${t(b.message)}</span>`,g.hidden=!0,m.disabled=S):(l.innerHTML=`
        <span>${t(b.message)}</span>
        <button type="button" class="studio-mini-btn" id="studio-nano-open-settings">Open AI Settings</button>
      `,l.querySelector(`#studio-nano-open-settings`)?.addEventListener(`click`,()=>{e(`settings`)}),g.hidden=!1,m.disabled=!0))}function A(){if(!T&&w.length===0){v.hidden=!0,v.innerHTML=``;return}let e=w.length,n=w.filter(e=>E.has(e.id)).length,r=T?.warnings||[],i=r.length?`<div class="studio-nano-warnings">${r.map(e=>`<div>${t(e)}</div>`).join(``)}</div>`:``;if(e===0&&T){v.hidden=!1,v.innerHTML=`
        ${i}
        <div class="studio-nano-review-head">
          <span>${t(T.summary)}</span>
          <button type="button" class="studio-mini-btn" id="studio-nano-discard">Dismiss</button>
        </div>
      `,v.querySelector(`#studio-nano-discard`)?.addEventListener(`click`,D);return}let a=w.map(e=>{let n=E.has(e.id),r=e.diffs.map(e=>`
              <div class="studio-nano-diff-row">
                <span class="studio-nano-diff-label">${t(e.label)}</span>
                <span class="studio-nano-diff-before">${t(e.before)}</span>
                <span aria-hidden="true">→</span>
                <span class="studio-nano-diff-after">${t(e.after)}</span>
              </div>`).join(``);return`
          <label class="studio-nano-card ${n?`is-checked`:``}">
            <input type="checkbox" class="studio-nano-check" data-prop-id="${t(e.id)}" ${n?`checked`:``} />
            <div class="studio-nano-card-body">
              <div class="studio-nano-card-top">
                <span class="studio-nano-badge">${t(e.badge)}</span>
                <strong>${t(e.title)}</strong>
                ${e.reason?`<span class="studio-pane-hint">· ${t(e.reason)}</span>`:``}
              </div>
              <div class="studio-nano-diffs">${r}</div>
            </div>
          </label>
        `}).join(``),l=S?`Live Suggestions (${n}/${e} ready so far…)`:`Staged Suggestions (${n}/${e} selected)`,u=S?`Working 1 item at a time on-device. Click Stop anytime to apply what is ready.`:T?.summary||``;v.hidden=!1,v.innerHTML=`
      ${i}
      <div class="studio-nano-review-head">
        <div>
          <strong>${t(l)}</strong>
          <span class="studio-pane-hint" style="display:block;">${t(u)}</span>
        </div>
        <div class="studio-nano-review-actions">
          <button type="button" class="studio-mini-btn" id="studio-nano-select-all">Select All</button>
          <button type="button" class="studio-mini-btn" id="studio-nano-clear-all">Clear</button>
          <button type="button" class="studio-btn studio-btn-primary" id="studio-nano-apply" ${S||n===0?`disabled`:``}>
            Apply Approved (${n})
          </button>
          <button type="button" class="studio-mini-btn studio-mini-danger" id="studio-nano-discard" ${S?`disabled`:``}>Discard</button>
        </div>
      </div>
      <div class="studio-nano-list">${a}</div>
    `,v.querySelectorAll(`.studio-nano-check`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.propId||``;t&&(e.checked?E.add(t):E.delete(t),A())})}),v.querySelector(`#studio-nano-select-all`)?.addEventListener(`click`,()=>{w.forEach(e=>E.add(e.id)),A()}),v.querySelector(`#studio-nano-clear-all`)?.addEventListener(`click`,()=>{E.clear(),A()}),v.querySelector(`#studio-nano-discard`)?.addEventListener(`click`,()=>{D(),c(`Discarded staged Nano suggestions — cartridge unchanged.`)}),v.querySelector(`#studio-nano-apply`)?.addEventListener(`click`,()=>{if(!y||E.size===0)return;let{nextSpec:e,appliedCount:t}=y.applyStudioNanoProposals(o(),w,E,{replaceExistingOnDraft:T?.mode===`draft`});t!==0&&(D(),s(e,t))})}async function j(e=!1){y||=(l.textContent=`Loading Guide Me, Nano module…`,await n(()=>import(`./studioNanoGuide-CGWDCHch.js`),[])),O(),(!b||e)&&(l.textContent=`Checking on-device Gemini Nano availability…`,b=await y.checkStudioNanoAvailability()),k()}return u.addEventListener(`click`,()=>{x=`enrich`,O()}),d.addEventListener(`click`,()=>{x=`draft`,O()}),g.addEventListener(`click`,()=>{j(!0)}),h.addEventListener(`click`,()=>{C&&(C.abort(),_.textContent=`Stopping after current item…`)}),m.addEventListener(`click`,async()=>{if(S||(await j(!1),!y||!b?.available))return;let e=p.value.trim();if(x===`draft`&&!e){_.textContent=`Enter a short topic or rough notes first so Nano knows what to draft.`,p.focus();return}S=!0,w=[],T=null,E.clear();let t=new Set;v.hidden=!0,C=new AbortController,m.disabled=!0,m.textContent=`Thinking locally…`,h.hidden=!1,_.textContent=`Starting on-device Gemini Nano session…`;try{let n=await y.runStudioNanoGuide({spec:o(),mode:x,userPrompt:e,signal:C.signal,onProgress:(e,t,n)=>{_.textContent=t>1?`[${e}/${t}] ${n}`:n},onProposal:e=>{t.has(e.id)||(t.add(e.id),w.push(e),e.defaultApproved&&E.add(e.id),A())}});S=!1,T=n,w=n.proposals,n.proposals.forEach(e=>{!t.has(e.id)&&e.defaultApproved&&E.add(e.id)}),_.textContent=n.aborted?`Stopped early · ${n.proposals.length} suggestion(s) ready to review.`:`Done · ${n.proposals.length} suggestion(s) staged for your review.`,A()}catch(e){S=!1,_.textContent=`Nano run failed: ${String(e?.message||`unexpected error`)}`,w.length>0&&A()}finally{S=!1,C=null,h.hidden=!0,m.disabled=!(!b||b.available),m.textContent=`Ask Nano for Suggestions`}}),{ensureLoaded:j,syncTemplateHints:O,clearStagedProposals:D,destroy:function(){C&&=(C.abort(),null)}}}export{r as createStudioNanoPanelController};