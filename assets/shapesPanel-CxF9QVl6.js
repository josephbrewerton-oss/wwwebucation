import{g as e,h as t,p as n}from"./skillCartridgeCompilers-Co0vNLMj.js";import{a,r as i}from"./studio-eRapJ8Xh.js";function r(o){let{shapesBodyEl:s,getCurrentSpec:c,updateShapesButtonLabel:l,compileNow:u,scheduleCompile:d,setStatus:f}=o;l();let p=c();if(!a(p))return;let m=()=>{let e=c();return a(e)?(Array.isArray(e.shapes)||(e.shapes=[]),e.shapes):[]},h=m(),g=t.map(e=>`
        <button type="button" class="studio-mini-btn" data-apply-kit="${i(e.id)}" title="${i(e.desc)}">
          + ${i(e.label)}
        </button>`).join(``),_=n.map(e=>`
        <button type="button" class="studio-mini-btn" data-stamp-prim="${i(e.kind)}" title="${i(e.description)}" style="text-align:left;">
          ${i(e.icon)} ${i(e.label)}
        </button>`).join(``),v=h.length===0?`<p class="studio-pane-hint" style="margin:6px 0 0;">No custom shapes stamped yet. Click any kit or primitive above to add live vector components to this cartridge.</p>`:h.map((t,n)=>{let a=e(t.kind),r=a.origin===`center`&&t.kind!==`arrow`,o=t.kind===`playing-card`?`<label class="studio-label" style="margin:0;">Rank<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="rank" data-sidx="${n}" value="${i(t.rank||`A`)}" /></label>
                     <label class="studio-label" style="margin:0;">Suit<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="2" data-shape-field="suit" data-sidx="${n}" value="${i(t.suit||`♥`)}" /></label>`:t.kind===`coin`||t.kind===`banknote`?`<label class="studio-label" style="margin:0;">Cur<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="currency" data-sidx="${n}" value="${i(t.currency||``)}" placeholder="£" /></label>
                       <label class="studio-label" style="margin:0;">Value<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="8" data-shape-field="value" data-sidx="${n}" value="${i(t.value||``)}" placeholder="10" /></label>`:`<label class="studio-label" style="margin:0; grid-column:span 2;">Label<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="32" data-shape-field="label" data-sidx="${n}" value="${i(t.label||``)}" placeholder="Optional label" /></label>`;return`
                <div class="studio-item-block" style="padding:8px 10px; margin-top:6px;">
                  <div class="studio-item-bar" style="margin-bottom:6px;">
                    <span class="studio-item-index">${i(a.icon)} ${i(a.label)} <code>#${i(t.id||`prim-${n+1}`)}</code></span>
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-del-shape="${n}">Remove</button>
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); gap:6px; align-items:end;">
                    <label class="studio-label" style="margin:0;">X<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="780" data-shape-num="x" data-sidx="${n}" value="${i(t.x??180)}" /></label>
                    <label class="studio-label" style="margin:0;">Y<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="460" data-shape-num="y" data-sidx="${n}" value="${i(t.y??180)}" /></label>
                    ${r?`<label class="studio-label" style="margin:0;">R<input class="studio-input" style="padding:4px 6px;" type="number" min="8" max="160" data-shape-num="r" data-sidx="${n}" value="${i(t.r??a.defaults.r??42)}" /></label>`:`<label class="studio-label" style="margin:0;">W<input class="studio-input" style="padding:4px 6px;" type="number" min="20" max="720" data-shape-num="w" data-sidx="${n}" value="${i(t.w??a.defaults.w??120)}" /></label>
                           <label class="studio-label" style="margin:0;">H<input class="studio-input" style="padding:4px 6px;" type="number" min="16" max="380" data-shape-num="h" data-sidx="${n}" value="${i(t.h??a.defaults.h??80)}" /></label>`}
                    <label class="studio-label" style="margin:0;">Stroke<input class="studio-input" style="padding:4px 6px;" type="text" data-shape-field="stroke" data-sidx="${n}" value="${i(t.stroke||`#38bdf8`)}" /></label>
                    ${o}
                  </div>
                </div>
              `}).join(``);s.innerHTML=`
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">1-Click Scientific &amp; Theme Kits</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">${g}</div>
      </div>
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">Stamp Individual Primitive (${n.length})</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(126px, 1fr)); gap:5px;">${_}</div>
      </div>
      <div>
        <div class="studio-label" style="margin-bottom:2px;">Stamped on Stage (${h.length} / 12)</div>
        ${v}
      </div>
    `,s.querySelectorAll(`[data-apply-kit]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=t.find(t=>t.id===e.dataset.applyKit),i=c();n&&a(i)&&(i.shapes=n.shapes.map(e=>({...e})),r(o),u(!0),f(`Stamped "${n.label}" kit (${n.shapes.length} shared primitives).`))})}),s.querySelectorAll(`[data-stamp-prim]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.dataset.stampPrim,a=m();if(a.length>=12){f(`Stage supports up to 12 custom stamped primitives.`,!0);return}let i=e(n),s=a.length%5*18;a.push({...i.defaults,kind:n,id:`prim-${n}-${a.length+1}`,x:Math.min(700,(i.defaults.x??180)+s),y:Math.min(390,(i.defaults.y??180)+s)}),r(o),u(!0),f(`Stamped "${i.label}" primitive onto stage.`)})}),s.querySelectorAll(`[data-del-shape]`).forEach(e=>{e.addEventListener(`click`,()=>{m().splice(Number(e.dataset.delShape),1),r(o),u(!0)})}),s.querySelectorAll(`[data-shape-num]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=m()[Number(e.dataset.sidx)],n=e.dataset.shapeNum,a=Number(e.value);t&&Number.isFinite(a)&&(t[n]=a,d())})}),s.querySelectorAll(`[data-shape-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=m()[Number(e.dataset.sidx)],n=e.dataset.shapeField;t&&(t[n]=e.value,d())})})}export{r as renderShapesPanelBody};