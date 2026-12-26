import{d as e,f as t,u as n}from"./skillCartridgeCompilers-DRZjC0sV.js";import{h as r}from"./cartridge-vault-C2oTk2vJ.js";import{r as i}from"./studio-Abfd9zmn.js";function a(o){let s=o.getCurrentSpec(),c=Array.isArray(s.checkpoints)?s.checkpoints:[],l=s.assessment?.passMark??80,u=s.assessment?.summary!==!1,d=s.audio?.theme||`classroom`,f=Array.isArray(s.links)?s.links:[],p=Array.isArray(s.motions)?s.motions:[],m=Array.isArray(s.interactions)?s.interactions:[],h=r.slice(0,120).map(e=>`<option value="${i(e.id)}">${i(e.label)} (${i(e.id)})</option>`).join(``);o.bodyEl.innerHTML=`
    <div style="display:grid; gap:12px;">
      <!-- 1. Procedural Web Audio Theme -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Procedural Web Audio (0 KB files)</span>
          <button type="button" id="studio-v27-test-audio" class="studio-mini-btn">Test Sound</button>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label class="studio-label" for="studio-v27-audio-theme">Audio Theme</label>
            <select id="studio-v27-audio-theme" class="studio-input">
              ${n.map(e=>`<option value="${i(e.id)}" ${e.id===d?`selected`:``}>${i(e.label)} — ${i(e.desc)}</option>`).join(``)}
            </select>
          </div>
          <div class="studio-field">
            <label class="studio-label">Assessment Mastery Target</label>
            <div style="display:flex; gap:8px; align-items:center;">
              <input id="studio-v27-passmark" class="studio-input" type="number" min="40" max="100" step="5" value="${l}" style="width:88px;" />
              <span class="studio-pane-hint">% pass mark</span>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; margin-left:auto; cursor:pointer;">
                <input id="studio-v27-summary" type="checkbox" ${u?`checked`:``} />
                <span>Summary Card</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Remediation Checkpoints -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Remediation Checkpoints (${c.length} / 6)</span>
          <div class="studio-item-actions">
            <button type="button" id="studio-v27-autogen-cp" class="studio-mini-btn">Auto-Draft from Content</button>
            <button type="button" id="studio-v27-add-cp" class="studio-mini-btn" ${c.length>=6?`disabled`:``}>+ Add Checkpoint</button>
          </div>
        </div>
        ${c.length===0?`<p class="studio-pane-hint" style="margin:4px 0 0;">No checkpoints yet. Click <strong>Auto-Draft from Content</strong> to generate instant recall gates with automatic rewind remediation.</p>`:`<div style="display:grid; gap:8px; margin-top:6px;">
                ${c.map((e,t)=>`
                  <div style="padding:8px; border-radius:6px; border:1px solid var(--stj-border, rgba(148,163,184,0.28)); display:grid; gap:6px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong style="font-size:0.78rem;">Checkpoint ${t+1} · t=${Number(e.t??.5).toFixed(2)}</strong>
                      <div style="display:flex; gap:6px; align-items:center;">
                        <label class="studio-pane-hint">Trigger t
                          <input type="number" step="0.05" min="0.08" max="0.95" value="${Number(e.t??.5).toFixed(2)}" data-cp-field="t" data-cp-idx="${t}" class="studio-input" style="width:68px; padding:2px 5px; display:inline-block; margin-left:3px;" />
                        </label>
                        <label class="studio-pane-hint">Rewind t
                          <input type="number" step="0.05" min="0" max="0.90" value="${Number(e.rewindTo??0).toFixed(2)}" data-cp-field="rewindTo" data-cp-idx="${t}" class="studio-input" style="width:68px; padding:2px 5px; display:inline-block; margin-left:3px;" />
                        </label>
                        <button type="button" class="studio-mini-btn studio-mini-danger" data-cp-del="${t}">Remove</button>
                      </div>
                    </div>
                    <div class="studio-row-2">
                      <input class="studio-input" type="text" data-cp-field="title" data-cp-idx="${t}" value="${i(e.title)}" placeholder="Checkpoint title" />
                      <input class="studio-input" type="text" data-cp-field="topic" data-cp-idx="${t}" value="${i(e.topic||``)}" placeholder="Topic badge (for summary card)" />
                    </div>
                    <input class="studio-input" type="text" data-cp-field="prompt" data-cp-idx="${t}" value="${i(e.prompt)}" placeholder="Question prompt shown to learner" />
                    <div style="display:grid; gap:4px;">
                      ${[0,1,2].map(n=>`
                        <div style="display:flex; align-items:center; gap:6px;">
                          <label style="display:inline-flex; align-items:center; gap:3px; font-size:0.74rem; white-space:nowrap;">
                            <input type="radio" name="studio-cp-ans-${t}" data-cp-ans="${t}" data-cp-opt="${n}" ${e.answer===n?`checked`:``} />
                            <span>Correct</span>
                          </label>
                          <input class="studio-input" type="text" data-cp-opt-text="${t}" data-opt="${n}" value="${i(e.options[n]||``)}" placeholder="Choice ${n+1}" />
                        </div>
                      `).join(``)}
                    </div>
                    <input class="studio-input studio-input-subtle" type="text" data-cp-field="explanation" data-cp-idx="${t}" value="${i(e.explanation)}" placeholder="Explanation spoken & shown after answering" />
                  </div>
                `).join(``)}
              </div>`}
      </div>

      <!-- 3. Cross-Cartridge Next-Step Links -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Cross-Cartridge Next-Step Links (${f.length} / 3)</span>
          <button type="button" id="studio-v27-add-link" class="studio-mini-btn" ${f.length>=3?`disabled`:``}>+ Add Link Chip</button>
        </div>
        <datalist id="studio-v27-cartridge-list">${h}</datalist>
        ${f.length===0?`<p class="studio-pane-hint" style="margin:4px 0 0;">Optional: add clickable jump chips on stage that launch a companion cartridge directly via <code>load-cartridge</code>.</p>`:`<div style="display:grid; gap:6px; margin-top:6px;">
                ${f.map((e,t)=>`
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <input class="studio-input" style="flex:1; min-width:130px;" type="text" data-lnk-field="label" data-lnk-idx="${t}" value="${i(e.label)}" placeholder="Chip label (e.g. Next: Altar)" />
                    <input class="studio-input" style="flex:1; min-width:150px;" list="studio-v27-cartridge-list" type="text" data-lnk-field="cartridgeId" data-lnk-idx="${t}" value="${i(e.cartridgeId)}" placeholder="Cartridge ID (e.g. altar-anatomy)" />
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-lnk-del="${t}">Remove</button>
                  </div>
                `).join(``)}
              </div>`}
      </div>

      <!-- 4. Persisted Visual Stage Motions & Click Interactions -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Visual Stage Persisted Behaviours (${p.length} motions · ${m.length} click actions)</span>
          ${p.length+m.length>0?`<button type="button" id="studio-v27-clear-stage-fx" class="studio-mini-btn studio-mini-danger">Clear Behaviours</button>`:``}
        </div>
        <p class="studio-pane-hint" style="margin:4px 0 0;">
          ${p.length+m.length===0?`Motions and click actions added in Visual Stage automatically save here so editing forms never wipes them.`:[...p.map(e=>`Motion: <code>${i(e.kind)}</code> → <code>${i(e.target)}</code>`),...m.map(e=>`Click: <code>${i(e.target)}</code> → <code>${i(e.action)}</code>`)].join(` · `)}
        </p>
      </div>
    </div>
  `;let g=o.bodyEl.querySelector(`#studio-v27-audio-theme`);g?.addEventListener(`change`,()=>{s.audio={...s.audio||{},theme:g.value},o.updateBadgeLabel(),o.compileNow(!0),t(g.value)}),o.bodyEl.querySelector(`#studio-v27-test-audio`)?.addEventListener(`click`,()=>{t(s.audio?.theme||`classroom`)}),o.bodyEl.querySelector(`#studio-v27-passmark`)?.addEventListener(`input`,e=>{let t=Number(e.target.value);Number.isFinite(t)&&(s.assessment={...s.assessment||{},passMark:Math.max(40,Math.min(100,Math.round(t)))},o.scheduleCompile())}),o.bodyEl.querySelector(`#studio-v27-summary`)?.addEventListener(`change`,e=>{s.assessment={...s.assessment||{},summary:e.target.checked},o.compileNow(!0)}),o.bodyEl.querySelector(`#studio-v27-autogen-cp`)?.addEventListener(`click`,()=>{let t=e(s);t.length?(s.checkpoints=t,s.assessment={passMark:s.assessment?.passMark??80,summary:!0},o.updateBadgeLabel(),a(o),o.compileNow(!0),o.setStatus(`Drafted ${t.length} remediation checkpoint${t.length===1?``:`s`} offline.`)):o.setStatus(`Add content to your cartridge first so checkpoints can be drafted.`,!0)}),o.bodyEl.querySelector(`#studio-v27-add-cp`)?.addEventListener(`click`,()=>{if(Array.isArray(s.checkpoints)||(s.checkpoints=[]),s.checkpoints.length>=6)return;let e=s.checkpoints.length,t=Math.min(.9,Number((.25+e*.2).toFixed(2))),n={title:`Check ${e+1}`,topic:`Concept ${e+1}`,t,rewindTo:Math.max(0,Number((t-.2).toFixed(2))),prompt:`Which statement best summarises this key concept?`,options:[`Accurate key concept`,`Common misconception`,`Unrelated idea`],answer:0,explanation:`Review the visual cue on stage to reinforce this concept.`};s.checkpoints.push(n),s.assessment={passMark:s.assessment?.passMark??80,summary:!0},o.updateBadgeLabel(),a(o),o.compileNow(!0)}),o.bodyEl.querySelectorAll(`[data-cp-del]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.cpDel);Array.isArray(s.checkpoints)&&(s.checkpoints.splice(t,1),o.updateBadgeLabel(),a(o),o.compileNow(!0))})}),o.bodyEl.querySelectorAll(`[data-cp-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=Number(e.dataset.cpIdx),n=e.dataset.cpField,r=s.checkpoints?.[t];if(r){if(n===`t`||n===`rewindTo`){let t=Number(e.value);Number.isFinite(t)&&(r[n]=t)}else r[n]=e.value;o.scheduleCompile()}})}),o.bodyEl.querySelectorAll(`[data-cp-ans]`).forEach(e=>{e.addEventListener(`change`,()=>{let t=Number(e.dataset.cpAns),n=Number(e.dataset.cpOpt),r=s.checkpoints?.[t];r&&(r.answer=n,o.compileNow(!0))})}),o.bodyEl.querySelectorAll(`[data-cp-opt-text]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=Number(e.dataset.cpOptText),n=Number(e.dataset.opt),r=s.checkpoints?.[t];r&&r.options&&(r.options[n]=e.value,o.scheduleCompile())})}),o.bodyEl.querySelector(`#studio-v27-add-link`)?.addEventListener(`click`,()=>{Array.isArray(s.links)||(s.links=[]),s.links.length>=3||(s.links.push({label:`Next Lesson`,cartridgeId:`altar-anatomy`}),o.updateBadgeLabel(),a(o),o.compileNow(!0))}),o.bodyEl.querySelectorAll(`[data-lnk-del]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.lnkDel);Array.isArray(s.links)&&(s.links.splice(t,1),o.updateBadgeLabel(),a(o),o.compileNow(!0))})}),o.bodyEl.querySelectorAll(`[data-lnk-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=Number(e.dataset.lnkIdx),n=e.dataset.lnkField,r=s.links?.[t];r&&(r[n]=e.value,o.scheduleCompile())})}),o.bodyEl.querySelector(`#studio-v27-clear-stage-fx`)?.addEventListener(`click`,()=>{s.motions=[],s.interactions=[],o.updateBadgeLabel(),a(o),o.compileNow(!0),o.setStatus(`Cleared persisted Visual Stage motions and click interactions.`)})}export{a as renderV270EnhancementsBody};