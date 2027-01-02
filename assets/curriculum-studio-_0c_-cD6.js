const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/AiLessonGeneratorPane-Da93E0YS.js","assets/boot-core-C2rx52fu.js","assets/rolldown-runtime-9C0vUP4u.js","assets/index-CVESLnuV.js","assets/skillCartridgeCompilers-B9pcSqwM.js","assets/bbcAstBuilder-CHzIJ-b_.js","assets/skillTemplateRegistry-BDlbQMP-.js","assets/localCartridgeBuilder--gLaRZo-.js","assets/astBytecode-e0k9bCAT.js","assets/sharedRenderBoundary-tEWIcR_x.js","assets/index-6gv4NMvu.css","assets/overseasTabPane-Dqg_pa3W.js","assets/curriculumPackStore-CoEk83Sy.js","assets/curriculumMesh-D-QZVoKc.js","assets/mathQuestionGenerator-Bx2NqigW.js","assets/packagerTabPane-BDAq7mta.js","assets/nanoSiteManager-D9ph3WNj.js"])))=>i.map(i=>d[i]);
import{g as e,x as r}from"./boot-core-C2rx52fu.js";import{n,t}from"./accessibleTablist-C2O6Nv6n.js";function i(){let i=r(),a=document.createElement(`div`);a.className=`curriculum-studio-stage`,a.style.cssText=`max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;`;let o=(new URLSearchParams(window.location.search).get(`tab`)||``).toLowerCase(),s=window.location.pathname.toLowerCase(),c=o===`packager`||o===`astb`||o===`duo`?`packager`:o===`overseas`||o===`import`||s.includes(`overseas`)||s.includes(`import`)||s.includes(`international`)?`overseas`:`generator`,l=new Set,u=new Set;a.innerHTML=`
    <!-- Header -->
    <div style="margin-bottom: 1.5rem;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <a href="${i}" style="font-size:0.84rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;" aria-hidden="true">/</span>
        <span style="font-size:0.84rem; color:#0369a1; font-weight:700;">🌍 Curriculum &amp; Lesson Author Studio</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:2rem; font-weight:900; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
            Build Your Own Curriculum — No-Limits Studio
          </h1>
          <p style="font-size:0.95rem; color:#475569; margin:0; max-width:780px; line-height:1.55;">
            This site has no fixed ceiling. Draft brand-new lessons with on-device AI, plug in any school or national syllabus (CSV, JSON, or Ministry packs), compile paired <code>.ast + .svg</code> simulations into offline <code>.astb</code> cartridges, or rescue retired Flash <code>.swf</code> modules—everything integrates straight into your Learning Zone, Practice Arena, and Player.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="${i}learning-zone" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            📖 Learning Zone
          </a>
          <a href="${i}player?import=swf" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            ⚡ Lift Flash (.swf)
          </a>
          <a href="${i}player" style="padding:10px 16px; border-radius:8px; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.84rem; text-decoration:none;">
            ▶ Interactive Player &rarr;
          </a>
        </div>
      </div>

      <!-- 4-Way Unlimited Expansion Guide -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:1.15rem;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">1 · Draft Any Lesson</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Generate interactive labs &amp; quizzes offline with Gemini Nano or Eco templates.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#047857; text-transform:uppercase; letter-spacing:0.04em;">2 · Plug In Any Syllabus</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Import your school CSV/JSON or 1-click national syllabi directly into Practice Arena.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#6d28d9; text-transform:uppercase; letter-spacing:0.04em;">3 · Package Custom Labs</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Compile <code>.ast + .svg</code> folders into fast offline <code>.astb</code> cartridges.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#b45309; text-transform:uppercase; letter-spacing:0.04em;">4 · Share With Zero Wi-Fi</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Push custom packs to pupil devices via <a href="${i}teacher-beacon" style="color:#0369a1; font-weight:700;">Classroom Beacon</a> or external catalogs.</div>
        </div>
      </div>

      <!-- Studio Mode Tabs (WAI-ARIA Tablist + D-Pad Roving Tabindex) -->
      <div id="curriculum-studio-tablist" role="tablist" aria-label="Curriculum Studio workspaces" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:1.15rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
        <button type="button" role="tab" id="studio-tab-generator" aria-controls="studio-pane-generator" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          ⚡ AI Lesson Generator (Nano / Eco)
        </button>
        <button type="button" role="tab" id="studio-tab-overseas" aria-controls="studio-pane-overseas" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🌍 Overseas &amp; Custom Curriculums (CSV / JSON / Ministry Packs)
        </button>
        <button type="button" role="tab" id="studio-tab-packager" aria-controls="studio-pane-packager" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🧩 Interactive Lab Packager (.ast + .svg &rarr; .astb)
        </button>
      </div>
    </div>

    <div id="studio-pane-generator" role="tabpanel" aria-labelledby="studio-tab-generator" hidden></div>
    <div id="studio-pane-overseas" role="tabpanel" aria-labelledby="studio-tab-overseas" hidden></div>
    <div id="studio-pane-packager" role="tabpanel" aria-labelledby="studio-tab-packager" hidden></div>
  `;let d=a.querySelector(`#curriculum-studio-tablist`),f=a.querySelector(`#studio-tab-generator`),p=a.querySelector(`#studio-tab-overseas`),m=a.querySelector(`#studio-tab-packager`),h=a.querySelector(`#studio-pane-generator`),g=a.querySelector(`#studio-pane-overseas`),_=a.querySelector(`#studio-pane-packager`),v=r=>{l.has(r)||u.has(r)||(u.add(r),r===`generator`?(h.innerHTML=`<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading AI Lesson Generator…</div>`,e(async()=>{let{createAiLessonGeneratorPane:e}=await import(`./AiLessonGeneratorPane-Da93E0YS.js`);return{createAiLessonGeneratorPane:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10])).then(({createAiLessonGeneratorPane:e})=>{h.innerHTML=``,h.appendChild(e()),l.add(`generator`)}).catch(e=>{h.innerHTML=`<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;let r=e instanceof Error?e.message:String(e??`Unknown error`),n=h.querySelector(`[data-error-text]`);n&&(n.textContent=`Could not load AI Lesson Generator: ${r}`)}).finally(()=>u.delete(`generator`))):r===`overseas`?(g.innerHTML=`<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading Overseas &amp; Custom Curriculum tools…</div>`,e(async()=>{let{mountOverseasTabPane:e}=await import(`./overseasTabPane-Dqg_pa3W.js`);return{mountOverseasTabPane:e}},__vite__mapDeps([11,12,2,13,14,1])).then(({mountOverseasTabPane:e})=>{e(g,i),l.add(`overseas`)}).catch(e=>{g.innerHTML=`<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;let r=e instanceof Error?e.message:String(e??`Unknown error`),n=g.querySelector(`[data-error-text]`);n&&(n.textContent=`Could not load Overseas Curriculums tab: ${r}`)}).finally(()=>u.delete(`overseas`))):(_.innerHTML=`<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading Offline Lab Packager &amp; 448 KiB WASM Inspector…</div>`,e(async()=>{let{mountPackagerTabPane:e}=await import(`./packagerTabPane-BDAq7mta.js`);return{mountPackagerTabPane:e}},__vite__mapDeps([15,2,1,7,8,9,16])).then(({mountPackagerTabPane:e})=>{e(_,i),l.add(`packager`)}).catch(e=>{_.innerHTML=`<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;let r=e instanceof Error?e.message:String(e??`Unknown error`),n=_.querySelector(`[data-error-text]`);n&&(n.textContent=`Could not load Lab Packager tab: ${r}`)}).finally(()=>u.delete(`packager`))))},y=(e,r=!1)=>{c=e,h.hidden=e!==`generator`,g.hidden=e!==`overseas`,_.hidden=e!==`packager`;let n=[[f,`generator`],[p,`overseas`],[m,`packager`]];for(let[r,t]of n){let n=e===t;r.setAttribute(`aria-selected`,String(n)),r.style.background=n?`#0369a1`:`#ffffff`,r.style.color=n?`#ffffff`:`#334155`,r.style.borderColor=n?`#0369a1`:`#cbd5e1`}if(t(d),v(e),r){let r=`${window.location.pathname}?tab=${e}`;window.history.replaceState({},``,r)}};return f.onclick=()=>y(`generator`,!0),p.onclick=()=>y(`overseas`,!0),m.onclick=()=>y(`packager`,!0),n(d,{orientation:`horizontal`}),y(c,!1),a}export{i as default,i as renderCurriculumStudioPage};