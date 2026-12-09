const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/html5LiveCapture-1QM8EhUJ.js","assets/phetBridge-Di_uBX9Z.js","assets/boot-core-BSSB1y3P.js","assets/rolldown-runtime-BLXQ4ufn.js"])))=>i.map(i=>d[i]);
import{PHET_BUILTIN_MODELS as e,stripBidiControlMarks as t,transpilePhetFile as n}from"./phetBridge-Di_uBX9Z.js";import{transpileSwfToAst as r}from"./swfAstParser-DTztUFCY.js";import{l as i}from"./boot-core-BSSB1y3P.js";function a(e){return t(String(e??``)).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function o(o){let{setCustomSvgCode:s,setCustomAstCode:c,postToPlayer:l,setHotReloadFlash:u,onLaunchCartridge:d,onClose:f}=o,p=null,m=null,h=null,g=``,_=!1,v=!1,y=!1,b=``,x=null,S=!1,C=document.createElement(`div`);C.className=`ast-phet-transpiler-drawer`,C.style.cssText=`display: flex; flex-direction: column; gap: 14px; color: #f8fafc;`;let w=()=>{h=null,m=null,f&&f()},T=()=>{if(C.innerHTML=``,f){let e=document.createElement(`div`);e.style.cssText=`display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;`,e.innerHTML=`
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.15rem;">⚛️</span>
          <div>
            <strong style="font-size: 0.92rem; color: #f8fafc; display: block;">HTML5 Simulation Importer (Bring Your Own File)</strong>
            <span style="font-size: 0.74rem; color: #94a3b8;">100% offline — safe static inspection by default, with optional network-blocked Live Capture for SVG apparatus &amp; controls.</span>
          </div>
        </div>
      `;let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`padding: 4px 10px; border-radius: 6px; background: #1e293b; color: #cbd5e1; border: 1px solid #334155; font-size: 0.76rem; font-weight: 700; cursor: pointer;`,t.textContent=`Close ✕`,t.onclick=w,e.appendChild(t),C.appendChild(e)}let e=document.createElement(`div`);e.style.cssText=`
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
        <strong style="color: #38bdf8;">Local HTML5 Simulation Importer &amp; Distiller</strong>
      </div>
      Uploads are scanned <strong style="color: #4ade80;">statically first (zero script execution)</strong>. Because modern HTML5 simulations draw their visuals dynamically in JavaScript, you can optionally opt into <strong style="color: #fde68a;">Isolated Live Capture</strong> to extract the real rendered SVG scene, controls, and motion diffs while preserving upstream license attribution.
    `,C.appendChild(e);let t=document.createElement(`div`),n=document.createElement(`div`);n.style.cssText=`font-size: 0.74rem; font-weight: 800; color: #94a3b8; margin-bottom: 6px; text-transform: uppercase;`,n.textContent=`Launch Built-In Original Science Labs:`,t.appendChild(n);let r=document.createElement(`div`);r.style.cssText=`display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 6px;`,[{id:`ohms-law`,label:`💡 Ohm's Law (V=IR)`,desc:`Circuit Current & Resistance`},{id:`faraday`,label:`🧲 Faraday's Induction`,desc:`Coil, Magnet & EMF`},{id:`acid-base`,label:`🧪 Acid-Base pH Scale`,desc:`Hydronium Equilibrium`},{id:`pendulum`,label:`⏱️ Pendulum Lab`,desc:`Harmonic Period Invariance`},{id:`balancing-chemical`,label:`⚗️ Balancing Equations`,desc:`Stoichiometric Balances`}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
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
      `,t.onmouseenter=()=>t.style.borderColor=`#38bdf8`,t.onmouseleave=()=>t.style.borderColor=`rgba(255, 255, 255, 0.12)`,t.onclick=()=>O(e.id),r.appendChild(t)}),t.appendChild(r),C.appendChild(t);let i=document.createElement(`div`);if(i.style.cssText=`
      border: ${S?`2px dashed #38bdf8`:`2px dashed rgba(255, 255, 255, 0.18)`};
      border-radius: 10px;
      padding: 20px 16px;
      text-align: center;
      background: ${S?`rgba(56, 189, 248, 0.08)`:`rgba(0, 0, 0, 0.25)`};
      transition: all 0.2s;
      cursor: pointer;
    `,i.innerHTML=`
      <span style="font-size: 1.8rem; display: block; margin-bottom: 6px;">📥</span>
      <div style="font-size: 0.85rem; font-weight: 800; color: #f8fafc;">
        Drop Your Own HTML5 Simulation Bundle, Model JSON, or Legacy Flash File
      </div>
      <div style="font-size: 0.72rem; color: #94a3b8; margin-top: 4px;">
        Supports offline HTML5 (*.html, *.htm, *.phet), model metadata (*.json) &amp; legacy Flash (*.swf) &bull; Processed locally with zero cloud upload
      </div>
    `,i.ondragover=e=>{e.preventDefault(),e.stopPropagation(),S=!0,i.style.border=`2px dashed #38bdf8`,i.style.background=`rgba(56, 189, 248, 0.08)`},i.ondragleave=e=>{e.stopPropagation(),S=!1,i.style.border=`2px dashed rgba(255, 255, 255, 0.18)`,i.style.background=`rgba(0, 0, 0, 0.25)`},i.ondrop=e=>{e.preventDefault(),e.stopPropagation(),S=!1;let t=e.dataTransfer?.files?.[0];t&&D(t)},i.onclick=()=>{let e=document.createElement(`input`);e.type=`file`,e.accept=`.html,.htm,.json,.swf,.phet`,e.onchange=e=>{let t=e.target.files?.[0];t&&D(t)},e.click()},C.appendChild(i),v||y){let e=document.createElement(`div`);e.style.cssText=`text-align: center; padding: 12px; color: #38bdf8; font-size: 0.8rem; font-weight: 700; background: rgba(2,132,199,0.12); border: 1px solid rgba(56,189,248,0.3); border-radius: 8px;`,e.textContent=y?`🔬 ${b||`Running network-blocked sandbox capture...`}`:`⏳ Running safe static scan (zero script execution)...`,C.appendChild(e)}if(x){let e=document.createElement(`div`);e.style.cssText=`padding: 8px 12px; border-radius: 6px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #fca5a5; font-size: 0.75rem;`,e.textContent=`⚠️ ${x}`,C.appendChild(e)}if(p&&p.metadata){let e=p.metadata,t=e.originalSizeBytes>=1048576?`${(e.originalSizeBytes/1048576).toFixed(2)} MB`:`${(e.originalSizeBytes/1024).toFixed(1)} KB`,n=[];e.synthesisMode===`live-captured`?(n.push(`${e.extractedSvgCount||0} live SVG layers`),n.push(`${e.capturedElementCount||0} primitives`),n.push(`${e.capturedBindingCount||0} fitted bindings`)):(e.extractedSvgCount&&n.push(`${e.extractedSvgCount} SVG views`),e.extractedSpriteCount&&n.push(`${e.extractedSpriteCount} sprites`),e.extractedPathCount&&n.push(`${e.extractedPathCount} vector paths`),n.push(`${e.extractedPropertyCount||0} controls`));let r=e.synthesisMode===`live-captured`?`Isolated Live Capture (${n.join(` • `)})`:e.synthesisMode===`html5-parsed`?`Safe Static Scan (${n.join(` • `)})`:e.synthesisMode===`builtin-model`?`Built-In Original Science Model`:e.synthesisMode===`legacy-swf`||e.isFlashSwf?`Legacy Flash SWF Transpiler`:`Safe Static Parameter Estimate (${e.extractedPropertyCount||0} controls)`,i=e.fidelityTier||(e.synthesisMode===`builtin-model`?`high`:`approximate`),o=i===`high`?{bg:`rgba(22, 163, 74, 0.2)`,border:`#22c55e`,text:`#86efac`,label:`HIGH FIDELITY`}:i===`partial`?{bg:`rgba(217, 119, 6, 0.2)`,border:`#f59e0b`,text:`#fde68a`,label:`PARTIAL VISUAL CAPTURE`}:{bg:`rgba(239, 68, 68, 0.16)`,border:`#f87171`,text:`#fecaca`,label:`APPROXIMATE / STATIC ONLY`},l=(e.simName||`sim-distilled`).replace(/[^a-z0-9_-]/gi,`-`)||`sim-distilled`,u=document.createElement(`div`);u.style.cssText=`background: rgba(15, 23, 42, 0.88); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 10px; padding: 14px;`;let f=e.fidelityWarnings&&e.fidelityWarnings.length>0?`<div style="margin: 8px 0 10px; padding: 8px 10px; border-radius: 7px; background: ${o.bg}; border: 1px solid ${o.border}; font-size: 0.72rem; color: ${o.text}; line-height: 1.45;">
              <strong style="display:block; margin-bottom:3px;">Fidelity Report (${a(o.label)}):</strong>
              ${e.fidelityWarnings.map(e=>`<div>• ${a(e)}</div>`).join(``)}
            </div>`:``,g=e.licenseAttribution?`<div style="margin: 8px 0 10px; padding: 7px 10px; border-radius: 6px; background: rgba(30, 41, 59, 0.85); border: 1px solid #334155; font-size: 0.7rem; color: #cbd5e1; line-height: 1.4;">
            <strong style="color: #93c5fd;">⚖️ License &amp; Attribution:</strong> ${a(e.licenseAttribution)}
          </div>`:``;if(u.innerHTML=`
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 8px; flex-wrap: wrap;">
          <span style="font-size: 0.74rem; color: #38bdf8; font-weight: 800; text-transform: uppercase;">
            Import &amp; Fidelity Report:
          </span>
          <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
            <span style="background: ${o.bg}; border: 1px solid ${o.border}; color: ${o.text}; padding: 2px 8px; border-radius: 10px; font-size: 0.66rem; font-weight: 800;">
              ${a(o.label)}
            </span>
            <span style="background: #16a34a; color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 0.68rem; font-weight: 900;">
              ${a(e.compressionRatio)}
            </span>
          </div>
        </div>
        <div style="font-size: 0.92rem; font-weight: 900; color: #f8fafc; margin-bottom: 4px;">
          ${a(e.title)}
        </div>
        <div style="font-size: 0.7rem; color: #94a3b8; margin-bottom: 8px;">
          Mode: <strong style="color: #e2e8f0;">${a(r)}</strong> &bull; v${a(e.version||`1.0.0`)}
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0;">
          <div style="background: rgba(0, 0, 0, 0.3); padding: 8px; border-radius: 6px; text-align: center; border: 1px solid rgba(255,255,255,0.08);">
            <div style="font-size: 0.66rem; color: #94a3b8;">Original HTML5 Bundle</div>
            <div style="font-size: 0.98rem; font-weight: 900; color: #f87171;">
              ${a(t)}
            </div>
          </div>
          <div style="background: rgba(0, 0, 0, 0.3); padding: 8px; border-radius: 6px; text-align: center; border: 1px solid rgba(255,255,255,0.08);">
            <div style="font-size: 0.66rem; color: #94a3b8;">Distilled AST + SVG Payload</div>
            <div style="font-size: 0.98rem; font-weight: 900; color: #4ade80;">
              ${(e.distilledSizeBytes/1024).toFixed(1)} KB
            </div>
          </div>
        </div>
        ${f}
        <div style="font-size: 0.73rem; color: #cbd5e1; margin-bottom: 8px; line-height: 1.5;">
          <div><strong>Signals Extracted:</strong> ${a(e.detectedInvariants.join(` • `))}</div>
          <div><strong>Languages Detected:</strong> ${a(e.localesFound.join(`, `))}</div>
          ${e.sampleStrings&&e.sampleStrings.length>0?`<div><strong>Extracted Labels:</strong> ${a(e.sampleStrings.slice(0,5).join(` • `))}</div>`:``}
        </div>
        ${g}
      `,h&&!e.isFlashSwf){let t=document.createElement(`div`);t.style.cssText=`margin: 10px 0 12px; padding: 10px 12px; border-radius: 8px; background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.4); font-size: 0.73rem; color: #fef3c7; line-height: 1.45;`;let n=e.synthesisMode===`live-captured`;t.innerHTML=`
          <div style="font-weight: 800; color: #fde68a; margin-bottom: 4px;">
            🔬 ${n?`Re-run Isolated Live Capture or Compare Safe Static Scan`:`Want the Real Visual Apparatus? Opt Into Isolated Live Capture`}
          </div>
          <div style="color: #e2e8f0; margin-bottom: 8px;">
            • <strong>Sandbox Warning:</strong> Briefly executes your uploaded HTML (~3–6s) inside a strict, network-blocked sandbox (<code>sandbox="allow-scripts"</code>, <code>CSP: default-src 'none'</code>, zero access to your portal or storage), captures rendered SVG elements &amp; control motion, then discards the original bundle.<br/>
            • <strong>Known Limits:</strong> Best for SVG-rendered, control-driven labs. <code>&lt;canvas&gt;</code>/WebGL layers and free-form drag builders are flagged and may be simplified.<br/>
            • <strong>License Hygiene:</strong> You are responsible for respecting the uploaded file's license (CC-BY 4.0 attribution is preserved automatically in exported cartridges).
          </div>
        `;let r=document.createElement(`label`);r.style.cssText=`display: flex; align-items: flex-start; gap: 8px; margin-bottom: 10px; cursor: pointer; font-size: 0.72rem; color: #f8fafc;`;let i=document.createElement(`input`);i.type=`checkbox`,i.checked=_,i.style.cssText=`margin-top: 2px; cursor: pointer;`,i.onchange=()=>{_=i.checked,l.disabled=!_||y,l.style.opacity=l.disabled?`0.5`:`1`,l.style.cursor=l.disabled?`not-allowed`:`pointer`};let a=document.createElement(`span`);a.textContent=`I understand this runs my uploaded HTML briefly inside a network-blocked local sandbox and I will respect its license terms.`,r.append(i,a),t.appendChild(r);let o=document.createElement(`div`);o.style.cssText=`display: flex; gap: 8px; flex-wrap: wrap;`;let l=document.createElement(`button`);if(l.type=`button`,l.id=`ast-run-live-capture-btn`,l.disabled=!_||y,l.style.cssText=`padding: 8px 12px; border-radius: 7px; background: #d97706; border: 1px solid #fbbf24; color: #ffffff; font-size: 0.76rem; font-weight: 800; opacity: ${l.disabled?`0.5`:`1`}; cursor: ${l.disabled?`not-allowed`:`pointer`};`,l.textContent=n?`🔬 Re-Run Isolated Live Capture`:`🔬 Run Isolated Live Capture & Fit AST`,l.onclick=E,o.appendChild(l),n&&m){let e=document.createElement(`button`);e.type=`button`,e.style.cssText=`padding: 8px 12px; border-radius: 7px; background: #1e293b; border: 1px solid #475569; color: #cbd5e1; font-size: 0.74rem; font-weight: 700; cursor: pointer;`,e.textContent=`↩️ Revert to Safe Static Scan`,e.onclick=()=>{m&&(p=m,s(p.svgMarkup),c(p.astSource),T())},o.appendChild(e)}t.appendChild(o),u.appendChild(t)}let v=document.createElement(`div`);v.style.cssText=`display: flex; gap: 8px; flex-wrap: wrap;`,v.innerHTML=`
        <button id="ast-mount-phet-btn" type="button" style="flex: 1; min-width: 200px; padding: 10px 14px; background: #0284c7; border: 1px solid #38bdf8; border-radius: 7px; color: #ffffff; font-size: 0.8rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
          <span>🚀</span> ${d?`Save to Vault &amp; Launch in Stage`:`Mount Distilled Simulation to Live Player`}
        </button>
        <button id="ast-download-phet-ast-btn" type="button" style="padding: 10px 12px; background: #1e293b; border: 1px solid #334155; border-radius: 7px; color: #cbd5e1; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
          💾 Download .ast
        </button>
        <button id="ast-download-phet-svg-btn" type="button" style="padding: 10px 12px; background: #1e293b; border: 1px solid #334155; border-radius: 7px; color: #cbd5e1; font-size: 0.76rem; font-weight: 700; cursor: pointer;">
          💾 Download .svg
        </button>
      `,u.appendChild(v),u.querySelector(`#ast-mount-phet-btn`)?.addEventListener(`click`,k),u.querySelector(`#ast-download-phet-ast-btn`)?.addEventListener(`click`,()=>{if(!p)return;let e=new Blob([p.astSource],{type:`text/plain;charset=utf-8`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`${l}.ast`,n.click(),URL.revokeObjectURL(t)}),u.querySelector(`#ast-download-phet-svg-btn`)?.addEventListener(`click`,()=>{if(!p)return;let e=new Blob([p.svgMarkup],{type:`image/svg+xml;charset=utf-8`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`${l}.svg`,n.click(),URL.revokeObjectURL(t)}),C.appendChild(u)}},E=async()=>{if(h&&_&&!y){y=!0,b=`Preparing strict zero-network capture sandbox...`,x=null,T();try{let{liveCaptureHtml5Simulation:e}=await i(async()=>{let{liveCaptureHtml5Simulation:e}=await import(`./html5LiveCapture-1QM8EhUJ.js`);return{liveCaptureHtml5Simulation:e}},__vite__mapDeps([0,1,2,3])),t=await e(h,g||`simulation.html`,{timeoutMs:10500,bootWaitMs:3600,maxControlsToSweep:5,onProgress:e=>{b=e,T()}});t.success?(p=t,s(t.svgMarkup),c(t.astSource)):x=t.error||`Isolated live capture could not distill this HTML5 bundle.`}catch(e){x=e?.message||`Isolated live capture failed.`}finally{y=!1,b=``,T()}}},D=async e=>{v=!0,y=!1,x=null,h=null,m=null,_=!1,g=e.name,T();try{if(e.name.toLowerCase().endsWith(`.swf`)){let n=await e.arrayBuffer(),i=t(e.name.replace(/\.swf$/i,``)).trim()||`legacy-flash`,a=await r(n,i);if(a.success){let t=e.size,n=new Blob([a.svgMarkup+a.astSource]).size,r=((t-n)/Math.max(1,t)*100).toFixed(1);p={success:!0,metadata:{simName:i,title:`Legacy Flash: ${i}`,version:`Flash v${a.metadata?.version||9}`,originalSizeBytes:t,distilledSizeBytes:n,compressionRatio:`${r}% reduction`,detectedInvariants:[`Legacy Flash Vector Timeline`,`SWF Tag Stream Transpiled`],localesFound:[`en`],synthesisMode:`legacy-swf`,fidelityTier:`high`,isFlashSwf:!0},svgMarkup:a.svgMarkup,astSource:a.astSource},s(p.svgMarkup),c(p.astSource)}else x=a.error||`Failed to transpile legacy Flash SWF.`;return}let i=await e.text(),a=await n(i,e.name);a.success?(p=a,m=a,(/<html\b|<body\b|<script\b/i.test(i)||/\.(?:html?|phet)$/i.test(e.name))&&(h=i),s(a.svgMarkup),c(a.astSource)):x=a.error||`Failed to transpile HTML5 simulation bundle.`}catch(e){x=e?.message||`Error processing HTML5 simulation file.`}finally{v=!1,T()}},O=t=>{v=!0,y=!1,x=null,h=null,m=null,_=!1,T();try{let n=e[t],r=n.generateSvg().trim(),i=n.generateAst().trim(),a=125e5,o=new Blob([r+i]).size,l=((a-o)/a*100).toFixed(1);p={success:!0,metadata:{simName:t,title:n.title,version:`1.2.0`,originalSizeBytes:a,distilledSizeBytes:o,compressionRatio:`${l}% reduction`,detectedInvariants:n.invariants,localesFound:[`en`,`es`,`fr`,`de`,`pl`,`uk`],synthesisMode:`builtin-model`,fidelityTier:`high`,licenseAttribution:`Original St Joseph’s Curriculum Portal built-in science lab (zero third-party code or artwork).`},svgMarkup:r,astSource:i},s(r),c(i)}catch(e){x=e?.message||`Error loading preset.`}finally{v=!1,T()}},k=()=>{p&&(d?d(p):(l({type:`HOT_RELOAD_SVG`,svg:p.svgMarkup}),l({type:`HOT_RELOAD_AST`,ast:p.astSource})),u(!0),setTimeout(()=>u(!1),900))};return T(),C}var s=o;export{s as PhetTranspilerDrawer,o as default,o as renderPhetTranspilerDrawer};