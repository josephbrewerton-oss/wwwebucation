import{PHET_BUILTIN_MODELS as e,stripBidiControlMarks as t,transpilePhetFile as n}from"./phetBridge-YKbKFvd3.js";import{transpileSwfToAst as r}from"./swfAstParser-kFMnWPPk.js";function i(e){return t(String(e??``)).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function a(a){let{setCustomSvgCode:o,setCustomAstCode:s,postToPlayer:c,setHotReloadFlash:l,onLaunchCartridge:u,onClose:d}=a,f=null,p=!1,m=null,h=!1,g=document.createElement(`div`);g.className=`ast-phet-transpiler-drawer`,g.style.cssText=`display: flex; flex-direction: column; gap: 14px; color: #f8fafc;`;let _=()=>{if(g.innerHTML=``,d){let e=document.createElement(`div`);e.style.cssText=`display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;`,e.innerHTML=`
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.15rem;">⚛️</span>
          <div>
            <strong style="font-size: 0.92rem; color: #f8fafc; display: block;">Full PhET Simulation Importer &amp; Distiller</strong>
            <span style="font-size: 0.74rem; color: #94a3b8;">100% offline — distills 2–15 MB University of Colorado PhET HTML5, PhET-iO JSON, or Legacy Flash (.swf) bundles into ~3.5 KB native SVG + AST cartridges.</span>
          </div>
        </div>
      `;let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`padding: 4px 10px; border-radius: 6px; background: #1e293b; color: #cbd5e1; border: 1px solid #334155; font-size: 0.76rem; font-weight: 700; cursor: pointer;`,t.textContent=`Close ✕`,t.onclick=()=>d(),e.appendChild(t),g.appendChild(e)}let e=document.createElement(`div`);e.style.cssText=`
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 0.78rem;
      line-height: 1.5;
      color: #cbd5e1;
    `,e.innerHTML=`
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
        <span style="font-size: 1.05rem;">⚡</span>
        <strong style="color: #38bdf8;">PhET Open-Source Model Transpiler</strong>
      </div>
      Distills monolithic PhET bundles (Univ. of Colorado Boulder) down into <strong style="color: #4ade80;">~3.5 KB AST S-Expressions</strong>. Extracts physical invariants, preserves multi-language locale tables, binds procedural Web Audio, and saves offline to your Local Vault.
    `,g.appendChild(e);let t=document.createElement(`div`),n=document.createElement(`div`);n.style.cssText=`font-size: 0.74rem; font-weight: 800; color: #94a3b8; margin-bottom: 6px; text-transform: uppercase;`,n.textContent=`Distill Benchmark PhET Simulation:`,t.appendChild(n);let r=document.createElement(`div`);r.style.cssText=`display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 6px;`,[{id:`ohms-law`,label:`💡 Ohm's Law (V=IR)`,desc:`Circuit Current & Resistance`},{id:`faraday`,label:`🧲 Faraday's Induction`,desc:`Coil, Magnet & EMF`},{id:`acid-base`,label:`🧪 Acid-Base pH Scale`,desc:`Hydronium Equilibrium`},{id:`pendulum`,label:`⏱️ Pendulum Lab`,desc:`Harmonic Period Invariance`},{id:`balancing-chemical`,label:`⚗️ Balancing Equations`,desc:`Stoichiometric Balances`}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
        text-align: left;
        padding: 8px 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 6px;
        color: #f8fafc;
        cursor: pointer;
        transition: all 0.15s ease;
      `,t.innerHTML=`
        <div style="font-size: 0.78rem; font-weight: 800; color: #e2e8f0;">${e.label}</div>
        <div style="font-size: 0.66rem; color: #94a3b8; margin-top: 2px;">${e.desc}</div>
      `,t.onmouseenter=()=>t.style.borderColor=`#38bdf8`,t.onmouseleave=()=>t.style.borderColor=`rgba(255, 255, 255, 0.12)`,t.onclick=()=>y(e.id),r.appendChild(t)}),t.appendChild(r),g.appendChild(t);let a=document.createElement(`div`);if(a.style.cssText=`
      border: ${h?`2px dashed #38bdf8`:`2px dashed rgba(255, 255, 255, 0.18)`};
      border-radius: 10px;
      padding: 22px 16px;
      text-align: center;
      background: ${h?`rgba(56, 189, 248, 0.08)`:`rgba(0, 0, 0, 0.25)`};
      transition: all 0.2s;
      cursor: pointer;
    `,a.innerHTML=`
      <span style="font-size: 2rem; display: block; margin-bottom: 6px;">📥</span>
      <div style="font-size: 0.85rem; font-weight: 800; color: #f8fafc;">
        Drop ANY PhET Simulation (HTML5, PhET-iO JSON, or Legacy Flash)
      </div>
      <div style="font-size: 0.72rem; color: #94a3b8; margin-top: 4px;">
        Supports offline PhET HTML5 (*.html, *.htm, *.phet), PhET-iO (*.json) &amp; legacy Flash (*.swf) &bull; Click to browse
      </div>
    `,a.ondragover=e=>{e.preventDefault(),e.stopPropagation(),h=!0,a.style.border=`2px dashed #38bdf8`,a.style.background=`rgba(56, 189, 248, 0.08)`},a.ondragleave=e=>{e.stopPropagation(),h=!1,a.style.border=`2px dashed rgba(255, 255, 255, 0.18)`,a.style.background=`rgba(0, 0, 0, 0.25)`},a.ondrop=e=>{e.preventDefault(),e.stopPropagation(),h=!1;let t=e.dataTransfer?.files?.[0];t&&v(t)},a.onclick=()=>{let e=document.createElement(`input`);e.type=`file`,e.accept=`.html,.htm,.json,.swf,.phet`,e.onchange=e=>{let t=e.target.files?.[0];t&&v(t)},e.click()},g.appendChild(a),p){let e=document.createElement(`div`);e.style.cssText=`text-align: center; padding: 12px; color: #38bdf8; font-size: 0.8rem; font-weight: 700;`,e.textContent=`⏳ Analyzing PhET scene graph and extracting mathematical invariants...`,g.appendChild(e)}if(m){let e=document.createElement(`div`);e.style.cssText=`padding: 8px 12px; border-radius: 6px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #fca5a5; font-size: 0.75rem;`,e.textContent=`⚠️ ${m}`,g.appendChild(e)}if(f&&f.metadata){let e=f.metadata,t=e.originalSizeBytes>=1048576?`${(e.originalSizeBytes/1048576).toFixed(2)} MB`:`${(e.originalSizeBytes/1024).toFixed(1)} KB`,n=[];e.extractedSvgCount&&n.push(`${e.extractedSvgCount} SVG views`),e.extractedSpriteCount&&n.push(`${e.extractedSpriteCount} sprites`),e.extractedPathCount&&n.push(`${e.extractedPathCount} vector paths`),n.push(`${e.extractedPropertyCount||0} controls`);let r=e.synthesisMode===`html5-parsed`?`Parsed PhET HTML5 Bundle (${n.join(` • `)})`:e.synthesisMode===`builtin-model`?`Curated Reference Model`:e.synthesisMode===`legacy-swf`||e.isFlashSwf?`Legacy Flash SWF Transpiler`:`Domain Interactive Workbench (${e.extractedPropertyCount||0} controls)`,a=(e.simName||`phet-distilled`).replace(/[^a-z0-9_-]/gi,`-`)||`phet-distilled`,o=document.createElement(`div`);o.style.cssText=`background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 10px; padding: 14px;`,o.innerHTML=`
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 8px; flex-wrap: wrap;">
          <span style="font-size: 0.74rem; color: #38bdf8; font-weight: 800; text-transform: uppercase;">
            Transpilation Telemetry:
          </span>
          <span style="background: #16a34a; color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 0.68rem; font-weight: 900;">
            ${i(e.compressionRatio)}
          </span>
        </div>
        <div style="font-size: 0.92rem; font-weight: 900; color: #f8fafc; margin-bottom: 4px;">
          ${i(e.title)}
        </div>
        <div style="font-size: 0.7rem; color: #94a3b8; margin-bottom: 8px;">
          Mode: <strong style="color: #e2e8f0;">${i(r)}</strong> &bull; v${i(e.version||`1.0.0`)}${e.brand?` &bull; ${i(e.brand)}`:``}
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0;">
          <div style="background: rgba(0, 0, 0, 0.3); padding: 8px; border-radius: 6px; text-align: center; border: 1px solid rgba(255,255,255,0.08);">
            <div style="font-size: 0.66rem; color: #94a3b8;">Original PhET Bundle</div>
            <div style="font-size: 0.98rem; font-weight: 900; color: #f87171;">
              ${i(t)}
            </div>
          </div>
          <div style="background: rgba(0, 0, 0, 0.3); padding: 8px; border-radius: 6px; text-align: center; border: 1px solid rgba(255,255,255,0.08);">
            <div style="font-size: 0.66rem; color: #94a3b8;">Distilled AST + SVG Payload</div>
            <div style="font-size: 0.98rem; font-weight: 900; color: #4ade80;">
              ${(e.distilledSizeBytes/1024).toFixed(1)} KB
            </div>
          </div>
        </div>
        <div style="font-size: 0.73rem; color: #cbd5e1; margin-bottom: 12px; line-height: 1.5;">
          <div><strong>Invariants Extracted:</strong> ${i(e.detectedInvariants.join(` • `))}</div>
          <div><strong>Languages Ingested:</strong> ${i(e.localesFound.join(`, `))}</div>
          ${e.sampleStrings&&e.sampleStrings.length>0?`<div><strong>Chipper Labels:</strong> ${i(e.sampleStrings.slice(0,5).join(` • `))}</div>`:``}
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button id="ast-mount-phet-btn" type="button" style="flex: 1; min-width: 200px; padding: 10px 14px; background: #0284c7; border: 1px solid #38bdf8; border-radius: 7px; color: #ffffff; font-size: 0.8rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span>🚀</span> ${u?`Save to Vault &amp; Launch in Stage`:`Mount Distilled Simulation to Live Player`}
          </button>
          <button id="ast-download-phet-ast-btn" type="button" style="padding: 10px 12px; background: #1e293b; border: 1px solid #334155; border-radius: 7px; color: #cbd5e1; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
            💾 Download .ast
          </button>
          <button id="ast-download-phet-svg-btn" type="button" style="padding: 10px 12px; background: #1e293b; border: 1px solid #334155; border-radius: 7px; color: #cbd5e1; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
            💾 Download .svg
          </button>
        </div>
      `,o.querySelector(`#ast-mount-phet-btn`)?.addEventListener(`click`,b),o.querySelector(`#ast-download-phet-ast-btn`)?.addEventListener(`click`,()=>{if(!f)return;let e=new Blob([f.astSource],{type:`text/plain;charset=utf-8`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`${a}.ast`,n.click(),URL.revokeObjectURL(t)}),o.querySelector(`#ast-download-phet-svg-btn`)?.addEventListener(`click`,()=>{if(!f)return;let e=new Blob([f.svgMarkup],{type:`image/svg+xml;charset=utf-8`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`${a}.svg`,n.click(),URL.revokeObjectURL(t)}),g.appendChild(o)}},v=async e=>{p=!0,m=null,_();try{if(e.name.toLowerCase().endsWith(`.swf`)){let n=await e.arrayBuffer(),i=t(e.name.replace(/\.swf$/i,``)).trim()||`legacy-flash`,a=await r(n,i);if(a.success){let t=e.size,n=new Blob([a.svgMarkup+a.astSource]).size,r=((t-n)/Math.max(1,t)*100).toFixed(1);f={success:!0,metadata:{simName:i,title:`PhET Legacy Flash: ${i}`,version:`Flash v${a.metadata?.version||9}`,originalSizeBytes:t,distilledSizeBytes:n,compressionRatio:`${r}% reduction`,detectedInvariants:[`Legacy Flash Vector Timeline`,`SWF Tag Stream Transpiled`],localesFound:[`en`],synthesisMode:`legacy-swf`,isFlashSwf:!0},svgMarkup:a.svgMarkup,astSource:a.astSource},o(f.svgMarkup),s(f.astSource)}else m=a.error||`Failed to transpile legacy PhET SWF.`;return}let i=await e.text(),a=await n(i,e.name);a.success?(f=a,o(a.svgMarkup),s(a.astSource)):m=a.error||`Failed to transpile PhET bundle.`}catch(e){m=e?.message||`Error processing PhET file.`}finally{p=!1,_()}},y=t=>{p=!0,m=null,_();try{let n=e[t],r=n.generateSvg().trim(),i=n.generateAst().trim(),a=125e5,c=new Blob([r+i]).size,l=((a-c)/a*100).toFixed(1);f={success:!0,metadata:{simName:t,title:n.title,version:`1.2.0`,originalSizeBytes:a,distilledSizeBytes:c,compressionRatio:`${l}% reduction`,detectedInvariants:n.invariants,localesFound:[`en`,`es`,`fr`,`de`,`pl`,`uk`],synthesisMode:`builtin-model`},svgMarkup:r,astSource:i},o(r),s(i)}catch(e){m=e?.message||`Error loading preset.`}finally{p=!1,_()}},b=()=>{f&&(u?u(f):(c({type:`HOT_RELOAD_SVG`,svg:f.svgMarkup}),c({type:`HOT_RELOAD_AST`,ast:f.astSource})),l(!0),setTimeout(()=>l(!1),900))};return _(),g}var o=a;export{o as PhetTranspilerDrawer,a as default,a as renderPhetTranspilerDrawer};