import{y as e}from"./skillCartridgeCompilers-CqL8booM.js";import{i as t,n,r}from"./studio-jGaj6k_N.js";function i(i,a,o){let{formHostEl:s,renderForm:c,compileNow:l,scheduleCompile:u,setStatus:d}=a;o.activeHotspotIndex>=i.pins.length&&(o.activeHotspotIndex=Math.max(0,i.pins.length-1));let f=[{value:`machinery`,label:`Industrial Machinery / Control Panel (Primitives)`},{value:`chemistry`,label:`Chemistry Lab Bench (Beaker + Flask + Dial)`},{value:`astronomy`,label:`Astronomy & Atomic Physics (Planet + Atom + Star)`},{value:`finance`,label:`UK Money & Finance (Banknote + Coins + Card)`},{value:`card-game`,label:`Playing Cards & Probability Table`},{value:`safety`,label:`Safety & Hazard Inspection Zone`},{value:`architecture`,label:`System Architecture / Floorplan`},{value:`generic`,label:`Clean Neutral Schematic Grid (Primitives)`}],p=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],m=i.customSvg&&/<svg[\s>]/i.test(i.customSvg)?e(i.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`studio-hot-preview-clip`,rx:8}):null,h=!!(m&&m.hasContent),g=h&&m?`Custom SVG loaded · viewBox ${m.viewBox.x} ${m.viewBox.y} ${m.viewBox.width} ${m.viewBox.height}${m.strippedUnsafeCount>0?` · ${m.strippedUnsafeCount} unsafe construct(s) stripped`:``} — click anywhere below to position pins directly on your diagram.`:`Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.`,_=i.pins.map((e,t)=>{let n=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:132+t%3*105,i=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:146+Math.floor(t/3)*140,a=Math.max(4,Math.min(96,(n-26)/430*100)),s=Math.max(6,Math.min(94,(i-72)/340*100));return`
          <button
            type="button"
            class="studio-pin-marker${t===o.activeHotspotIndex?` is-active`:``}"
            data-select-pin="${t}"
            style="left:${a.toFixed(1)}%; top:${s.toFixed(1)}%; background:${p[t%p.length]}; z-index:2;"
            title="Pin ${t+1}: ${r(e.label)} (${r(n)}, ${r(i)})"
          >${t+1}</button>
        `}).join(``),v=h&&m?`<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${m.clipDefSvg}</defs>${m.framedGroupSvg}</svg>`:``,y=`
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${h?`(Overridden by Custom SVG)`:``}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${h?`disabled`:``}>
          ${f.map(e=>`<option value="${r(e.value)}" ${i.motif===e.value?`selected`:``}>${r(e.label)}</option>`).join(``)}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${r(i.subtitle||``)}" />
      </div>
    `;s.innerHTML=`
      ${t(i,y)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-hotspot-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${i.customSvg?`<button type="button" id="studio-hotspot-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${h?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${r(g)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${r(i.customSvg||``)}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${o.activeHotspotIndex+1} (${r(i.pins[o.activeHotspotIndex]?.label||``)})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${i.pins.length>=6?`disabled`:``}>
            + Add Pin (${i.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${v}
          ${h?``:`<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${o.activeHotspotIndex+1}</div>`}
          ${_}
        </div>
      </div>

      <div class="studio-item-list">
        ${i.pins.map((e,t)=>`
          <div class="studio-item-block${t===o.activeHotspotIndex?` is-selected`:``}" data-pin-card="${t}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${t}">
                Pin ${t+1} ${t===o.activeHotspotIndex?`· Selected on Canvas`:`· Select to Move`}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${r(e.x??200)} y:${r(e.y??200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${t}" ${i.pins.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${t}" value="${r(e.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${t}" value="${r(e.tag||``)}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${t}">${r(e.detail)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,n(a,i),s.querySelector(`#studio-hotspot-motif`)?.addEventListener(`change`,e=>{i.motif=e.target.value,l(!0)}),s.querySelector(`#studio-hotspot-sub`)?.addEventListener(`input`,e=>{i.subtitle=e.target.value,u()}),s.querySelector(`#studio-hotspot-svg-file`)?.addEventListener(`change`,e=>{let t=e.target.files?.[0];if(!t)return;let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;/<svg[\s>]/i.test(e)?(i.customSvg=e,c(),l(!0),d(`Loaded SVG diagram "${t.name}" — click on the preview canvas to position each pin.`)):d(`Selected file does not contain valid <svg> markup.`,!0)},n.readAsText(t)}),s.querySelector(`#studio-hotspot-svg-clear`)?.addEventListener(`click`,()=>{i.customSvg=void 0,c(),l(!0),d(`Cleared custom SVG — reverted to schematic motif.`)}),s.querySelector(`#studio-hotspot-svg-raw`)?.addEventListener(`change`,e=>{let t=e.target.value.trim();i.customSvg=t&&/<svg[\s>]/i.test(t)?t:void 0,c(),l(!0)});let b=s.querySelector(`#studio-pin-canvas`);b?.addEventListener(`click`,e=>{if(e.target.closest(`[data-select-pin]`))return;let t=b.getBoundingClientRect(),n=Math.max(0,Math.min(1,(e.clientX-t.left)/t.width)),r=Math.max(0,Math.min(1,(e.clientY-t.top)/t.height)),a=i.pins[o.activeHotspotIndex];a&&(a.x=Math.round(Math.max(50,Math.min(430,26+n*430))),a.y=Math.round(Math.max(94,Math.min(390,72+r*340))),c(),l(!0))}),s.querySelectorAll(`[data-select-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{o.activeHotspotIndex=Number(e.dataset.selectPin),c()})}),s.querySelectorAll(`[data-pin-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=Number(e.dataset.idx),n=e.dataset.pinField,r=i.pins[t];r&&(r[n]=e.value,u())})}),s.querySelector(`#studio-add-pin`)?.addEventListener(`click`,()=>{i.pins.length>=6||(i.pins.push({label:`Hotspot ${i.pins.length+1}`,tag:`CHECK`,detail:`Describe what the learner or inspector should check at this point.`,x:240,y:240}),o.activeHotspotIndex=i.pins.length-1,c(),l(!0))}),s.querySelectorAll(`[data-del-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{i.pins.length<=1||(i.pins.splice(Number(e.dataset.delPin),1),o.activeHotspotIndex=Math.min(o.activeHotspotIndex,i.pins.length-1),c(),l(!0))})})}export{i as renderHotspotForm};