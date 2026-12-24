import{y as e}from"./skillCartridgeCompilers-CqL8booM.js";import{i as t,n,r}from"./studio-BD5gbNXG.js";function i(i,a,o){let{formHostEl:s,renderForm:c,compileNow:l,scheduleCompile:u,setStatus:d}=a,f=i.kind===`drag-order`;o.activeZoneIndex>=i.zones.length&&(o.activeZoneIndex=Math.max(0,i.zones.length-1));let p=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],m=[{x:146,y:118},{x:400,y:118},{x:654,y:118},{x:146,y:232},{x:400,y:232},{x:654,y:232}],h=i.customSvg&&/<svg[\s>]/i.test(i.customSvg)?e(i.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`studio-drag-preview-clip`,rx:8}):null,g=!!(h&&h.hasContent),_=g?6:5,v=g&&h?`Custom SVG loaded · viewBox ${h.viewBox.x} ${h.viewBox.y} ${h.viewBox.width} ${h.viewBox.height}${h.strippedUnsafeCount>0?` · ${h.strippedUnsafeCount} unsafe construct(s) stripped`:``} — select a target zone and click on the diagram to position its drop box.`:`Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).`,y=g?i.zones.map((e,t)=>{let n=m[t%m.length],i=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:n.x,a=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:n.y,s=Math.max(6,Math.min(94,(i-18)/764*100)),c=Math.max(10,Math.min(90,(a-58)/240*100)),l=t===o.activeZoneIndex,u=p[t%p.length],d=(e.color||``).trim(),f=/^#[0-9a-f]{3,8}$/i.test(d)||/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^[a-z]{3,20}$/i.test(d)?d:u;return`
              <button
                type="button"
                class="studio-pin-marker${l?` is-active`:``}"
                data-select-zone="${t}"
                style="left:${s.toFixed(1)}%; top:${c.toFixed(1)}%; background:${f}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${t+1}: ${r(e.label)} (${r(i)}, ${r(a)})"
              >${t+1}: ${r(e.label.slice(0,12))}</button>
            `}).join(``):``,b=g&&h?`
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${o.activeZoneIndex+1} (${r(i.zones[o.activeZoneIndex]?.label||``)})</span>
          <button type="button" id="studio-reset-zones" class="studio-mini-btn">Reset Positions</button>
        </div>
        <div id="studio-zone-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:764/240; min-height:132px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram to move the selected drop zone">
          <svg viewBox="18 58 764 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${h.clipDefSvg}</defs>${h.framedGroupSvg}</svg>
          ${y}
        </div>
      </div>
    `:``,x=`
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${r(i.subtitle||``)}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${i.instantCheck===!1?``:`checked`} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;s.innerHTML=`
      ${t(i,x)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (Drag-to-Label)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-drag-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${i.customSvg?`<button type="button" id="studio-drag-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${g?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${r(v)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${r(i.customSvg||``)}</textarea>
      </div>

      ${b}

      <div class="studio-section-head">
        <span>${g?`Diagram Drop Targets`:f?`Ordered Target Slots`:`Category Bins`} (${i.zones.length} / ${_})</span>
        <button type="button" id="studio-add-zone" class="studio-btn studio-btn-ghost" ${i.zones.length>=_?`disabled`:``}>
          + Add ${g?`Target`:f?`Slot`:`Bin`}
        </button>
      </div>
      <div class="studio-compact-table">
        ${i.zones.map((e,t)=>`
          <div class="studio-table-row">
            ${g?`<button type="button" class="studio-mini-btn${t===o.activeZoneIndex?` is-active`:``}" data-select-zone="${t}" title="Select target #${t+1} to place on canvas">${t+1}</button>`:``}
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${t}" value="${r(e.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${t}" value="${r(e.hint||``)}" placeholder="Optional hint" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-zone="${t}" ${i.zones.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>

      <div class="studio-section-head">
        <span>Draggable Cards (${i.items.length} / 8)</span>
        <button type="button" id="studio-add-item" class="studio-btn studio-btn-ghost" ${i.items.length>=8?`disabled`:``}>
          + Add Card
        </button>
      </div>
      <div class="studio-compact-table">
        ${i.items.map((e,t)=>`
          <div class="studio-table-row">
            <input class="studio-input" type="text" data-item-field="label" data-idx="${t}" value="${r(e.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${t}" aria-label="Target zone">
              ${i.zones.map(t=>`<option value="${r(t.accept)}" ${e.group===t.accept?`selected`:``}>→ ${r(t.label)}</option>`).join(``)}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${t}" ${i.items.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,n(a,i),s.querySelector(`#studio-drag-sub`)?.addEventListener(`input`,e=>{i.subtitle=e.target.value,u()}),s.querySelector(`#studio-drag-instant`)?.addEventListener(`change`,e=>{i.instantCheck=e.target.checked,l(!0)}),s.querySelector(`#studio-drag-svg-file`)?.addEventListener(`change`,e=>{let t=e.target.files?.[0];if(!t)return;let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;/<svg[\s>]/i.test(e)?(i.customSvg=e,c(),l(!0),d(`Loaded SVG diagram "${t.name}" — click on the preview canvas to position each drop zone.`)):d(`Selected file does not contain valid <svg> markup.`,!0)},n.readAsText(t)}),s.querySelector(`#studio-drag-svg-clear`)?.addEventListener(`click`,()=>{i.customSvg=void 0,c(),l(!0),d(`Cleared custom SVG — reverted to standard buckets/slots.`)}),s.querySelector(`#studio-drag-svg-raw`)?.addEventListener(`change`,e=>{let t=e.target.value.trim();i.customSvg=t&&/<svg[\s>]/i.test(t)?t:void 0,c(),l(!0)});let S=s.querySelector(`#studio-zone-canvas`);S?.addEventListener(`click`,e=>{if(e.target.closest(`[data-select-zone]`))return;let t=S.getBoundingClientRect(),n=Math.max(0,Math.min(1,(e.clientX-t.left)/t.width)),r=Math.max(0,Math.min(1,(e.clientY-t.top)/t.height)),a=i.zones[o.activeZoneIndex];a&&(a.x=Math.round(Math.max(104,Math.min(692,18+n*764))),a.y=Math.round(Math.max(92,Math.min(264,58+r*240))),c(),l(!0))}),s.querySelectorAll(`[data-select-zone]`).forEach(e=>{e.addEventListener(`click`,()=>{o.activeZoneIndex=Number(e.dataset.selectZone),c()})}),s.querySelector(`#studio-reset-zones`)?.addEventListener(`click`,()=>{i.zones.forEach(e=>{e.x=void 0,e.y=void 0}),c(),l(!0),d(`Reset drop zone positions to default diagram grid.`)}),s.querySelectorAll(`[data-zone-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=i.zones[Number(e.dataset.idx)];t&&(e.dataset.zoneField===`label`?(t.label=e.value,s.querySelectorAll(`select[data-item-field="group"]`).forEach(e=>{Array.from(e.options).forEach(e=>{e.value===t.accept&&(e.textContent=`→ ${t.label}`)})})):t.hint=e.value,u())})}),s.querySelectorAll(`[data-item-field]`).forEach(e=>{let t=e.tagName===`SELECT`?`change`:`input`;e.addEventListener(t,()=>{let t=i.items[Number(e.dataset.idx)];t&&(e.dataset.itemField===`label`?t.label=e.value:t.group=e.value,u())})}),s.querySelector(`#studio-add-zone`)?.addEventListener(`click`,()=>{if(i.zones.length>=_)return;let e=i.zones.length+1;i.zones.push({id:`zone-${e}`,label:g?`Target ${e}`:f?`Step ${e}`:`Category ${e}`,accept:`g${e}`,color:p[(e-1)%p.length]}),o.activeZoneIndex=i.zones.length-1,c(),l(!0)}),s.querySelectorAll(`[data-del-zone]`).forEach(e=>{e.addEventListener(`click`,()=>{if(i.zones.length<=2)return;let t=i.zones.splice(Number(e.dataset.delZone),1)[0],n=i.zones[0]?.accept||`g1`;i.items.forEach(e=>{e.group===t.accept&&(e.group=n)}),o.activeZoneIndex=Math.min(o.activeZoneIndex,i.zones.length-1),c(),l(!0)})}),s.querySelector(`#studio-add-item`)?.addEventListener(`click`,()=>{if(i.items.length>=8)return;let e=i.zones[i.items.length%i.zones.length];i.items.push({label:`New Card ${i.items.length+1}`,group:e?.accept||`g1`}),c(),l(!0)}),s.querySelectorAll(`[data-del-item]`).forEach(e=>{e.addEventListener(`click`,()=>{i.items.length<=2||(i.items.splice(Number(e.dataset.delItem),1),c(),l(!0))})})}export{i as renderDragMatchForm};