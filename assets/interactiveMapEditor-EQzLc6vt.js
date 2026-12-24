import{_ as e,g as t,h as n,v as r}from"./skillCartridgeCompilers-CqL8booM.js";import{i,n as a,r as o}from"./studio-DsP0wvvl.js";function s(){return{savedPreSvgMapRegions:null,mapSvgSearch:``,mapSvgFilter:`all`,mapSelectedRegionIdx:null,expandedMapPointRows:new Set}}function c(e,t,n,r){let{formHostEl:i,setStatus:a}=e;t.mapSelectedRegionIdx=n;let o=i.querySelector(`.studio-svg-point-row[data-svg-row-idx="${n}"]`);if(o){if(o.hidden){t.mapSvgSearch=``,t.mapSvgFilter=`all`;let e=i.querySelector(`#studio-map-point-search`);e&&(e.value=``),i.querySelectorAll(`.studio-svg-point-row`).forEach(e=>{e.hidden=!1})}i.querySelectorAll(`.studio-svg-point-row`).forEach(e=>{let t=Number(e.dataset.svgRowIdx)===n,r=e.dataset.excluded===`1`;e.style.borderColor=t?`#0284c7`:`#e2e8f0`,e.style.background=t?`#eff6ff`:r?`#f8fafc`:`#ffffff`}),requestAnimationFrame(()=>{o.scrollIntoView({behavior:`smooth`,block:`nearest`});let e=o.querySelector(`[data-reg-field="name"]`);e&&(e.focus(),e.select())})}a(`Selected SVG point #${r.svgId||r.code} — type a new name in the highlighted row.`)}function l(s,c,l){let{formHostEl:u,renderForm:d,compileNow:f,scheduleCompile:p,setStatus:m}=c,h=s.customSvg?t(s.customSvg):null,g=!!(s.customSvg&&h&&h.regions.length>0);g&&h&&s.regions.length!==h.regions.length&&!s.regions.some(e=>typeof e.shapeIndex==`number`)&&(s.regions=n(s.customSvg,s.regions,{preserveMatching:!0}).regions);let _=new Map;h&&h.regions.forEach(e=>_.set(e.index,e));let v=(e,t)=>{let n=(e.name||``).trim();return!!(!n||n.length<=3||/^(?:Region|Path|Shape|Poly|Polygon|Rect|Circle|Ellipse)\s+\d+$/i.test(n)||t&&!t.hasSemanticLabel&&n.toLowerCase()===t.name.toLowerCase())},y=s.regions.filter(e=>!e.excluded),b=s.regions.length-y.length,x=g?s.regions.filter((e,t)=>{if(e.excluded)return!1;let n=_.get(e.shapeIndex??t);return!!(n&&n.areaPct<.05)}).length:0,S=g?s.regions.filter((e,t)=>{if(e.excluded)return!1;let n=_.get(e.shapeIndex??t);return!(!n||n.hasSemanticLabel)}).length:0,C=g?s.regions.filter((e,t)=>!e.excluded&&v(e,_.get(e.shapeIndex??t))).length:0,w=h?h.regions.length>0?`Read ${h.regions.length} SVG shape${h.regions.length===1?``:`s`} · ${y.length} active clickable${b>0?` · ${b} visual-only`:``} · viewBox ${h.viewBox.x} ${h.viewBox.y} ${h.viewBox.width} ${h.viewBox.height}${h.strippedUnsafeCount>0?` · ${h.strippedUnsafeCount} unsafe construct(s) stripped`:``}`:`SVG loaded, but no clickable path/polygon/shape regions were detected yet.`:`Optional: upload or paste any SVG map/diagram. Lumina will read every vector shape and list the detected points below for renaming and filtering.`,T=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${o(s.subtitle||``)}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${o(s.capitalLabel||`Capital`)}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${o(s.quizCount??Math.min(10,Math.max(2,y.length)))}" />
      </div>
    `,E=(e,t)=>e.filter(e=>!e.excluded).map(e=>[t&&e.svgId||e.code,e.name,e.capital||``,e.group||``,e.fact||``,e.pop||``,e.area||``].filter((e,t)=>t<5||!!e).join(` | `)).join(`
`),D=E(s.regions,g),O=s.customSvg?(new TextEncoder().encode(s.customSvg).length/1024).toFixed(1):`0`,k=g?`
      <div class="studio-item-block" style="margin-bottom:0.85rem; border-color:#bae6fd; background:#f8fafc;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">Detected SVG Points — Rename &amp; Filter (${y.length} active / ${s.regions.length} total)</span>
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${x>0?`<button type="button" id="studio-map-hide-tiny" class="studio-mini-btn" title="Make tiny shapes (<0.05% area) visual-only so islands and speckles stay drawn without cluttering quizzes">Hide tiny (${x})</button>`:``}
            ${S>0?`<button type="button" id="studio-map-hide-unnamed" class="studio-mini-btn" title="Keep only shapes with SVG IDs or labels clickable">Hide unnamed (${S})</button>`:``}
            ${b>0?`<button type="button" id="studio-map-include-all" class="studio-mini-btn">Include all</button>`:``}
          </div>
        </div>
        <p style="font-size:0.75rem; color:#475569; margin:0.2rem 0 0.55rem;">
          Click any shape on the Live Preview map to jump straight to its row below and rename it. Uncheck a shape to keep it drawn on the map as visual-only.
        </p>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:0.5rem;">
          <input id="studio-map-point-search" class="studio-input" type="search" value="${o(l.mapSvgSearch)}" placeholder="Search SVG ID, code, or name…" style="flex:1; min-width:160px; padding:5px 9px; font-size:0.8rem;" />
          <div style="display:flex; gap:4px; flex-wrap:wrap;" role="group" aria-label="Filter SVG points">
            <button type="button" class="studio-mini-btn" data-map-filter="all" style="${l.mapSvgFilter===`all`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">All (${s.regions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="active" style="${l.mapSvgFilter===`active`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Active (${y.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="raw" style="${l.mapSvgFilter===`raw`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Needs Rename (${C})</button>
            ${b>0?`<button type="button" class="studio-mini-btn" data-map-filter="excluded" style="${l.mapSvgFilter===`excluded`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Visual-only (${b})</button>`:``}
          </div>
        </div>

        <div id="studio-map-points-list" style="max-height:430px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding:4px; border:1px solid #cbd5e1; border-radius:8px; background:#ffffff;">
          ${s.regions.map((e,t)=>{let n=_.get(e.shapeIndex??t),r=l.mapSelectedRegionIdx===t,i=l.expandedMapPointRows.has(t),a=!e.excluded&&v(e,n),c=n?.fill||`#38bdf8`,u=e.svgId||n?.id||`shape-${t+1}`,d=n?`${n.areaPct<.01?`<0.01`:n.areaPct.toFixed(n.areaPct>=1?1:2)}%`:``;return`
              <div class="studio-svg-point-row" data-svg-row-idx="${t}" data-excluded="${e.excluded?`1`:`0`}" data-raw="${a?`1`:`0`}" data-search="${o(`${u} ${e.code} ${e.name} ${e.capital||``} ${e.group||``}`.toLowerCase())}" style="border:1px solid ${r?`#0284c7`:`#e2e8f0`}; background:${r?`#eff6ff`:e.excluded?`#f8fafc`:`#ffffff`}; border-radius:7px; padding:6px 8px; opacity:${e.excluded?`0.62`:`1`};">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <input type="checkbox" data-reg-toggle="${t}" ${e.excluded?``:`checked`} title="${e.excluded?`Visual-only (click to make clickable)`:`Clickable point (uncheck to make visual-only)`}" aria-label="Include ${o(e.name)} as clickable point" style="cursor:pointer; width:15px; height:15px; accent-color:#0284c7;" />
                  <span style="display:inline-flex; align-items:center; gap:4px; font-family:ui-monospace,monospace; font-size:0.72rem; font-weight:700; color:#334155; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; max-width:118px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="SVG ID: #${o(u)}${d?` · ${d} of map`:``}">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:2px; background:${o(c)}; border:1px solid rgba(15,23,42,0.25); flex-shrink:0;"></span>
                    #${o(u)}
                  </span>
                  ${d?`<span style="font-size:0.68rem; color:#64748b; font-family:ui-monospace,monospace; min-width:38px;">${o(d)}</span>`:``}
                  <input class="studio-input" type="text" data-reg-field="code" data-idx="${t}" value="${o(e.code)}" placeholder="Code" aria-label="Code for ${o(u)}" style="width:58px; padding:4px 6px; font-size:0.76rem; font-family:ui-monospace,monospace; text-transform:uppercase;" />
                  <input class="studio-input" type="text" data-reg-field="name" data-idx="${t}" value="${o(e.name)}" placeholder="Display name…" aria-label="Display name for ${o(u)}" style="flex:1.25; min-width:120px; padding:4px 8px; font-size:0.8rem; font-weight:600;" />
                  <input class="studio-input" type="text" data-reg-field="capital" data-idx="${t}" value="${o(e.capital||``)}" placeholder="${o(s.capitalLabel||`Capital / Key`)}" aria-label="${o(s.capitalLabel||`Capital`)} for ${o(u)}" style="flex:0.9; min-width:95px; padding:4px 8px; font-size:0.78rem;" />
                  <button type="button" class="studio-mini-btn" data-reg-expand="${t}" aria-expanded="${i?`true`:`false`}" title="Edit group, fact & metrics" style="padding:3px 7px; font-size:0.72rem;">${i?`▴`:`▾`}</button>
                </div>
                ${i?`
                <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1; display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">Group / Layer</label>
                    <input class="studio-input" type="text" data-reg-field="group" data-idx="${t}" value="${o(e.group||``)}" placeholder="e.g. North Africa" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">${o(s.popLabel||`Metric 1`)} / ${o(s.areaLabel||`Metric 2`)}</label>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
                      <input class="studio-input" type="text" data-reg-field="pop" data-idx="${t}" value="${o(e.pop||``)}" placeholder="${o(s.popLabel||`Pop`)}" style="padding:4px 6px; font-size:0.76rem;" />
                      <input class="studio-input" type="text" data-reg-field="area" data-idx="${t}" value="${o(e.area||``)}" placeholder="${o(s.areaLabel||`Area`)}" style="padding:4px 6px; font-size:0.76rem;" />
                    </div>
                  </div>
                  <div class="studio-field" style="margin:0; grid-column:span 2;">
                    <label class="studio-label" style="font-size:0.7rem;">Educational Fact</label>
                    <input class="studio-input" type="text" data-reg-field="fact" data-idx="${t}" value="${o(e.fact||``)}" placeholder="Concise fact learners discover when tapping this point…" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                </div>
                `:``}
              </div>
              `}).join(``)}
        </div>
      </div>

      <details class="studio-item-block" style="margin-bottom:0.85rem;">
        <summary style="cursor:pointer; font-size:0.82rem; font-weight:700; color:#1e3a8a; display:flex; justify-content:space-between; align-items:center;">
          <span>Batch Rename via CSV / Pipe Table (matches by SVG ID or Code)</span>
        </summary>
        <div style="margin-top:0.55rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:0.4rem;">
            <span style="font-size:0.74rem; color:#64748b;">
              Format: <code>SVG_ID | New Name | Capital | Group | Fact</code> or CSV with headers (<code>id,name,capital,group,fact</code>).
            </span>
            <div style="display:flex; gap:6px;">
              <button type="button" id="studio-map-sync-csv" class="studio-mini-btn">Sync from Points</button>
              <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Batch Renames</button>
            </div>
          </div>
          <textarea id="studio-map-csv-box" class="studio-textarea" rows="5">${o(D)}</textarea>
        </div>
      </details>
      `:`
      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bulk CSV / Pipe Import</span>
          <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Rows</button>
        </div>
        <p style="font-size:0.76rem; color:#64748b; margin:0.2rem 0 0.45rem;">
          Format: <code>CODE | Name | Capital | Group | Fact | Metric 1 | Metric 2</code> or standard CSV with headers.
        </p>
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${o(D)}</textarea>
      </div>

      <div class="studio-section-head">
        <span>Regions &amp; Data (${s.regions.length})</span>
        <button type="button" id="studio-add-region" class="studio-btn studio-btn-ghost" ${s.regions.length>=60?`disabled`:``}>
          + Add Region
        </button>
      </div>
      <div class="studio-item-list">
        ${s.regions.map((e,t)=>`
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Region ${t+1} · ${o(e.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${t}" ${s.regions.length<=2?`disabled`:``}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${t}" value="${o(e.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${t}" value="${o(e.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${o(s.capitalLabel||`Capital`)}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${t}" value="${o(e.capital||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${t}" value="${o(e.group||``)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${t}" value="${o(e.fact||``)}" />
            </div>
          </div>
        `).join(``)}
      </div>
      `;u.innerHTML=`
      ${i(s,T)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-map-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${s.customSvg?`<button type="button" id="studio-map-svg-rescan" class="studio-mini-btn" title="Re-read shapes from the SVG while preserving your renames">Re-scan Points</button><button type="button" id="studio-map-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${h&&h.regions.length>0?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${o(w)}
        </p>
        ${g?`<details style="margin-top:4px;">
                <summary style="cursor:pointer; font-size:0.76rem; color:#475569; font-weight:600;">View / Edit Raw SVG XML (${o(O)} KB)</summary>
                <textarea id="studio-map-svg-raw" class="studio-textarea" rows="4" style="margin-top:6px;">${o(s.customSvg||``)}</textarea>
              </details>`:`<textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — Lumina will read the SVG and list every detected point for renaming.">${o(s.customSvg||``)}</textarea>`}
      </div>

      ${k}
    `,a(c,s);let A=(e,t,r)=>{!s.customSvg&&s.regions.length>0&&!l.savedPreSvgMapRegions&&(l.savedPreSvgMapRegions=s.regions.map(e=>({...e}))),s.customSvg=e;let i=n(e,s.regions,{preserveMatching:t});if(i.regions.length>0&&(s.regions=i.regions,!t)){l.mapSvgSearch=``,l.mapSvgFilter=`all`,l.mapSelectedRegionIdx=null,l.expandedMapPointRows.clear();let e=i.regions.filter(e=>!e.excluded).length;s.quizCount=Math.max(2,Math.min(15,Math.min(10,e||2)))}d(),f(!0),m(`Read ${i.regions.length} SVG point(s) from ${r} — rename any point below or click shapes on the live preview.`)},j=()=>{let e=l.mapSvgSearch.trim().toLowerCase();u.querySelectorAll(`.studio-svg-point-row`).forEach(t=>{let n=t.dataset.excluded===`1`,r=t.dataset.raw===`1`,i=t.dataset.search||``,a=!0;(l.mapSvgFilter===`active`&&n||l.mapSvgFilter===`excluded`&&!n||l.mapSvgFilter===`raw`&&!r)&&(a=!1),a&&e&&!i.includes(e)&&(a=!1),t.hidden=!a})};g&&j(),u.querySelector(`#studio-map-sub`)?.addEventListener(`input`,e=>{s.subtitle=e.target.value,p()}),u.querySelector(`#studio-map-cap-label`)?.addEventListener(`input`,e=>{s.capitalLabel=e.target.value,p()}),u.querySelector(`#studio-map-quiz-count`)?.addEventListener(`input`,e=>{let t=Number(e.target.value);Number.isFinite(t)&&(s.quizCount=Math.max(2,Math.min(15,Math.round(t))),p())}),u.querySelector(`#studio-map-svg-file`)?.addEventListener(`change`,e=>{let t=e.target.files?.[0];if(!t)return;let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;/<svg[\s>]/i.test(e)?A(e,!1,`"${t.name}"`):m(`Selected file does not contain valid <svg> markup.`,!0)},n.readAsText(t)}),u.querySelector(`#studio-map-svg-rescan`)?.addEventListener(`click`,()=>{s.customSvg&&A(s.customSvg,!0,`current SVG`)}),u.querySelector(`#studio-map-svg-clear`)?.addEventListener(`click`,()=>{s.customSvg=void 0,l.savedPreSvgMapRegions&&l.savedPreSvgMapRegions.length>0&&(s.regions=l.savedPreSvgMapRegions.map(e=>({...e})),l.savedPreSvgMapRegions=null),l.mapSelectedRegionIdx=null,l.expandedMapPointRows.clear(),d(),f(!0),m(`Cleared custom SVG — reverted to built-in vector stage.`)}),u.querySelector(`#studio-map-svg-raw`)?.addEventListener(`change`,e=>{let t=e.target.value.trim();if(t&&/<svg[\s>]/i.test(t)){let e=!!(s.customSvg&&s.regions.some(e=>typeof e.shapeIndex==`number`));A(t,e,`pasted SVG`)}else s.customSvg=void 0,l.savedPreSvgMapRegions&&l.savedPreSvgMapRegions.length>0&&(s.regions=l.savedPreSvgMapRegions.map(e=>({...e})),l.savedPreSvgMapRegions=null),d(),f(!0)}),u.querySelector(`#studio-map-point-search`)?.addEventListener(`input`,e=>{l.mapSvgSearch=e.target.value,j()}),u.querySelectorAll(`[data-map-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{l.mapSvgFilter=e.dataset.mapFilter||`all`,d()})}),u.querySelector(`#studio-map-hide-tiny`)?.addEventListener(`click`,()=>{let e=0;s.regions.forEach((t,n)=>{if(t.excluded)return;let r=_.get(t.shapeIndex??n);r&&r.areaPct<.05&&(t.excluded=!0,e++)}),d(),f(!0),m(`Set ${e} tiny shape(s) (<0.05% area) to visual-only.`)}),u.querySelector(`#studio-map-hide-unnamed`)?.addEventListener(`click`,()=>{let e=0;s.regions.forEach((t,n)=>{if(t.excluded)return;let r=_.get(t.shapeIndex??n);r&&!r.hasSemanticLabel&&(t.excluded=!0,e++)}),d(),f(!0),m(`Set ${e} unnamed shape(s) to visual-only.`)}),u.querySelector(`#studio-map-include-all`)?.addEventListener(`click`,()=>{s.regions.forEach(e=>{e.excluded=!1}),d(),f(!0),m(`Included all ${s.regions.length} SVG point(s) as clickable regions.`)}),u.querySelectorAll(`[data-reg-toggle]`).forEach(e=>{e.addEventListener(`change`,()=>{let t=Number(e.dataset.regToggle),n=s.regions[t];n&&(n.excluded=!e.checked,d(),f(!0))})}),u.querySelectorAll(`[data-reg-expand]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.regExpand);l.expandedMapPointRows.has(t)?l.expandedMapPointRows.delete(t):l.expandedMapPointRows.add(t),d()})}),u.querySelector(`#studio-map-sync-csv`)?.addEventListener(`click`,()=>{let e=u.querySelector(`#studio-map-csv-box`);e&&(e.value=E(s.regions,g),m(`Refreshed CSV table from current SVG points.`))}),u.querySelector(`#studio-map-apply-csv`)?.addEventListener(`click`,()=>{let t=u.querySelector(`#studio-map-csv-box`)?.value||``,n=r(t);if(n.length===0){m(`Could not parse any rows. Use "ID | Name | Capital | Group | Fact" or CSV with headers.`,!0);return}if(g){let t=e(s.regions,n);s.regions=t.regions,d(),f(!0),m(`Renamed ${t.matchedCount} detected SVG point(s) from table${t.unmatchedCount>0?` (${t.unmatchedCount} row(s) had no matching SVG ID)`:``}.`);return}let i=new Map;s.regions.forEach(e=>{e.path&&(i.set(e.code.toLowerCase(),e.path),e.svgId&&i.set(e.svgId.toLowerCase(),e.path))}),s.regions=n.map(e=>({...e,path:e.path||i.get(e.code.toLowerCase())||(e.svgId?i.get(e.svgId.toLowerCase()):void 0)})),d(),f(!0),m(`Applied ${s.regions.length} map region(s) from table.`)}),u.querySelectorAll(`[data-reg-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=Number(e.dataset.idx),n=s.regions[t];if(!n)return;let r=e.dataset.regField;r===`code`?n.code=e.value.trim().toUpperCase().slice(0,12)||n.code:n[r]=e.value;let i=e.closest(`.studio-svg-point-row`);i&&(i.dataset.search=`${n.svgId||``} ${n.code} ${n.name} ${n.capital||``} ${n.group||``}`.toLowerCase()),p()})}),u.querySelector(`#studio-add-region`)?.addEventListener(`click`,()=>{if(s.regions.length>=60)return;let e=s.regions.length+1;s.regions.push({code:`R${e}`,name:`Region ${e}`,capital:`Key point`,group:`Group A`,fact:`Add a concise fact learners discover when clicking this region.`}),d(),f(!0)}),u.querySelectorAll(`[data-del-region]`).forEach(e=>{e.addEventListener(`click`,()=>{s.regions.length<=2||(s.regions.splice(Number(e.dataset.delRegion),1),d(),f(!0))})})}export{s as createInteractiveMapEditorState,c as highlightMapRegionRow,l as renderInteractiveMapForm};