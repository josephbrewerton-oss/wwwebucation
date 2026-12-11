const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/cartridgeDocEngine-mEaVvls-.js","assets/astBytecode-CDTGy0MC.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-BvpNWfoG.js","assets/playerCatalog-DN5qXDFG.js","assets/index-XZbRJeIw.js","assets/index-B7Gs6nhT.css"])))=>i.map(i=>d[i]);
import{d as e,g as t,h as n,k as r,p as i,w as a,x as o}from"./boot-core-BvpNWfoG.js";import{s}from"./index-XZbRJeIw.js";import{t as c}from"./skillCartridgeCompilers-CECbFPTP.js";import{n as l,r as u}from"./astBytecode-CDTGy0MC.js";import{downloadAstbBinary as d}from"./localCartridgeBuilder-Bi8yI7oA.js";import{n as ee,s as te}from"./cartridge-vault-BuPpgaq2.js";var f=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`}];function p(e){switch(e){case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function ne(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return p(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let c=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),l=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=c.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:l,words:e.length>=2?e:p(`crossword`).words}}if(t===`hotspot-diagram`){let e=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],t=c.slice(0,6).map((t,n)=>{let r=t.search(/[:—–-]\s+/),i=r>1?t.slice(0,r).trim():`Inspection Point ${n+1}`,a=r>1?t.slice(r+1).replace(/^[:—–-\s]+/,``).trim():t;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${n+1}`,x:e[n%e.length].x,y:e[n%e.length].y}});return{kind:`hotspot-diagram`,title:o,stage:l,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,pins:t}}if(t===`scenario-quiz`){let e=c.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:l,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=c.slice(0,5),t=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`];return{kind:`drag-order`,title:o,stage:l,subtitle:`Drag each step into the correct order`,instantCheck:!0,zones:e.map((e,n)=>({id:`step-${n+1}`,label:`Step ${n+1}`,accept:`s${n+1}`,color:t[n%t.length]})),items:e.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=new Map;c.forEach((t,n)=>{let r=t.search(/[:—–-]\s+/);if(r>1){let n=t.slice(0,r).trim(),i=t.slice(r+1).replace(/^[:—–-\s]+/,``).trim();if(n&&i){let t=e.get(n)||[];t.push(i),e.set(n,t);return}}let i=n%2==0?`Group A`:`Group B`,a=e.get(i)||[];a.push(t),e.set(i,a)});let t=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`],n=Array.from(e.entries()).slice(0,4),r=n.map(([e],n)=>({id:`zone-${n+1}`,label:e.slice(0,26),accept:`g${n+1}`,color:t[n%t.length]})),i=n.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:l,subtitle:`Sort each card into its matching category`,instantCheck:!0,zones:r,items:i.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=c.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:l,focusSound:``,pages:t}}let u=[],d=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(d.length>=2)d.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];u.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(c.length/4));for(let t=0;t<c.length&&u.length<6;t+=e){let n=c.slice(t,t+e);u.push({badge:`SLIDE ${u.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:l,slides:u.length>0?u:p(`slide-deck`).slides}}var m=`lumina_studio_drafts_v1`;function h(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function g(){try{let e=localStorage.getItem(m);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function re(e,t){let n=g().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(m,JSON.stringify(r))}catch{}return r}function ie(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}}}function ae(e){return e===`slide-deck`||e===`storybook`?`Slide`:`App`}function _(){let m=i(),_=document.createElement(`div`);_.className=`studio-page`;let v=new URLSearchParams(window.location.search).get(`template`),oe=new Set(f.map(e=>e.kind)),y=v&&oe.has(v)?v:`slide-deck`,b=new Map,x=p(y);b.set(y,x);let S=0,C=null,w=null,T=!1,E=null,D=!1,O=!1,k=null;te().catch(()=>{}),_.innerHTML=`
    <header class="studio-header">
      <div class="studio-header-main">
        <div class="studio-breadcrumb">
          <span>WWWebucation</span>
          <span aria-hidden="true">/</span>
          <span>Lumina Studio</span>
          <span aria-hidden="true">·</span>
          <span id="studio-live-metrics" class="studio-metrics-text">Compiling…</span>
        </div>
        <h1>Lumina Cartridge Studio</h1>
        <p class="studio-subtitle">
          Author interactive, offline-first vector cartridges in plain forms—compile to kilobytes, test live with the procedural BSL avatar, and export anywhere.
        </p>
      </div>
      <div class="studio-header-actions">
        <label class="studio-draft-picker-wrap">
          <span class="sr-only">Load saved studio draft</span>
          <select id="studio-draft-select" class="studio-select" aria-label="Load saved studio draft">
            <option value="">Saved Drafts…</option>
          </select>
        </label>
        <button type="button" id="studio-btn-save-top" class="studio-btn studio-btn-primary">
          Save to Vault
        </button>
      </div>
    </header>

    <nav class="studio-template-bar" aria-label="Cartridge templates">
      <div class="studio-template-tabs" role="tablist" id="studio-template-tabs"></div>
      <div class="studio-template-meta" id="studio-template-summary"></div>
    </nav>

    <div class="studio-workspace">
      <section class="studio-editor-pane" aria-label="Cartridge editor">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>1. Author Content</h2>
            <span class="studio-pane-hint" id="studio-editor-stats">Live deterministic compiler</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-toggle-notes" class="studio-btn studio-btn-ghost" aria-expanded="false">
              Paste Plain Notes
            </button>
            <button type="button" id="studio-btn-sample" class="studio-btn studio-btn-ghost">
              Reset Sample
            </button>
          </div>
        </div>

        <div id="studio-notes-panel" class="studio-notes-panel" hidden>
          <label for="studio-notes-input" class="studio-label">
            Paste plain notes, bullet points, or <code>Term: Definition</code> lines (100% offline parser)
          </label>
          <textarea id="studio-notes-input" class="studio-textarea" rows="5" placeholder="# Fire Safety Induction&#10;- Raise the alarm at the nearest red call point&#10;- Evacuate via the signed green escape route&#10;- Report immediately to Assembly Point B"></textarea>
          <div class="studio-notes-actions">
            <button type="button" id="studio-btn-apply-notes" class="studio-btn studio-btn-primary">
              Fill Form from Notes
            </button>
            <button type="button" id="studio-btn-cancel-notes" class="studio-btn studio-btn-ghost">
              Close
            </button>
          </div>
        </div>

        <div id="studio-form-host" class="studio-form-host"></div>

        <div class="studio-editor-footer">
          <button type="button" id="studio-btn-code-studio" class="studio-btn studio-btn-ghost">
            Open in Code Studio (.svg / .ast)
          </button>
          <span id="studio-status-line" class="studio-status-line" role="status" aria-live="polite"></span>
        </div>
      </section>

      <aside class="studio-preview-pane" aria-label="Live Lumina preview and export">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>2. Live Lumina Preview</h2>
            <span id="studio-size-readout" class="studio-metrics-text">0.0 KB .astb</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-bsl" class="studio-btn studio-btn-ghost" aria-pressed="${String(t())}">
              ${t()?`BSL Signing: On`:`Test BSL Avatar`}
            </button>
            <button type="button" id="studio-btn-reload" class="studio-btn studio-btn-ghost">
              Reload
            </button>
          </div>
        </div>

        <div class="studio-stage-frame">
          <iframe
            id="studio-player-iframe"
            title="Live Lumina Cartridge Preview"
            src="${h(m)}player.html?preset=welcome&embed=1"
            class="studio-iframe"
            allow="autoplay; fullscreen"
          ></iframe>
        </div>

        <div class="studio-publish-panel">
          <div class="studio-publish-header">
            <h3>3. Publish &amp; Export</h3>
            <span class="studio-pane-hint">100% client-side · 0 cloud dependencies</span>
          </div>
          <div class="studio-export-grid">
            <button type="button" id="studio-exp-vault" class="studio-btn studio-btn-primary">
              Save to Vault
            </button>
            <button type="button" id="studio-exp-astb" class="studio-btn studio-btn-secondary">
              Download .astb
            </button>
            <button type="button" id="studio-exp-html" class="studio-btn studio-btn-secondary">
              Offline .html
            </button>
            <button type="button" id="studio-exp-embed" class="studio-btn studio-btn-secondary">
              Embed Snippet
            </button>
            <button type="button" id="studio-exp-pdf" class="studio-btn studio-btn-secondary">
              A4 PDF Handout
            </button>
            <button type="button" id="studio-exp-open-player" class="studio-btn studio-btn-ghost">
              Open in Player
            </button>
          </div>
          <div id="studio-export-feedback" class="studio-export-feedback" role="status" aria-live="polite"></div>

          <div id="studio-embed-panel" class="studio-embed-panel" hidden>
            <div class="studio-embed-head">
              <strong>Drop-in Web Component &amp; LMS Iframe</strong>
              <button type="button" id="studio-btn-copy-embed" class="studio-btn studio-btn-ghost">
                Copy Snippet
              </button>
            </div>
            <pre id="studio-embed-code" class="studio-code-block"></pre>
          </div>
        </div>
      </aside>
    </div>
  `;let A=_.querySelector(`#studio-template-tabs`),se=_.querySelector(`#studio-template-summary`),j=_.querySelector(`#studio-form-host`),ce=_.querySelector(`#studio-live-metrics`),le=_.querySelector(`#studio-editor-stats`),ue=_.querySelector(`#studio-size-readout`),de=_.querySelector(`#studio-status-line`),fe=_.querySelector(`#studio-export-feedback`),M=_.querySelector(`#studio-draft-select`),N=_.querySelector(`#studio-player-iframe`),P=_.querySelector(`#studio-btn-bsl`),F=_.querySelector(`#studio-notes-panel`),I=_.querySelector(`#studio-btn-toggle-notes`),L=_.querySelector(`#studio-notes-input`),pe=_.querySelector(`#studio-embed-panel`),R=_.querySelector(`#studio-embed-code`);function z(e,t=!1){de.textContent=e,de.classList.toggle(`is-error`,t)}function B(e,t=!1){fe.textContent=e,fe.classList.toggle(`is-error`,t)}function V(){let e=g();M.innerHTML=`<option value="">Saved Drafts (${e.length})</option>`+e.map(e=>`<option value="${h(e.id)}">${h(e.spec.title||e.id)} (${h(e.spec.kind)})</option>`).join(``)}function H(){if(!C)return;let e=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${m}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,t=`${C.id}.astb`;R.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${t} on GitHub Pages, SharePoint, or LMS) -->
<script src="${e}player/ast-embed.js" defer><\/script>
<ast-player
  src="https://your-org.example/cartridges/${t}"
  embed="1"
  theme="light"
  aspect="5/3">
</ast-player>

<!-- 2. Or direct chromeless iframe -->
<iframe
  src="${e}player/index.html?src=https://your-org.example/cartridges/${t}&embed=1"
  width="100%" height="520" style="border:0;border-radius:10px;"
  sandbox="allow-scripts allow-same-origin" loading="lazy">
</iframe>`}function U(){C&&T&&N.contentWindow&&N.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:C.id,title:C.title,stage:C.stage,svgMarkup:C.svgText,astSource:C.astText},play:!0},`*`)}function W(e=!0){try{C=c(x),w=l(C.astText,{svgMarkup:C.svgText});let t=(w.byteLength/1024).toFixed(1),n=Math.max(99,100-w.byteLength/0x9600000*100).toFixed(2);ce.textContent=`${t} KB .astb · ${n}% smaller than 150 MB SCORM`,ue.textContent=`${t} KB .astb`,le.textContent=C.stats,z(``),H(),e&&U()}catch(e){z(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function G(){E!==null&&window.clearTimeout(E),E=window.setTimeout(()=>{E=null,W(!0)},240)}function K(){if(W(!1),!C||!w)return null;let e=ee({title:C.title,category:`Lumina Studio`,stage:C.stage,desc:`${C.stats} — Authored in Lumina Studio`,type:ae(C.kind),svgMarkup:C.svgText,astSource:C.astText});return k=e.id,re(e.id,x),V(),{id:e.id,kb:(w.byteLength/1024).toFixed(1)}}function q(){A.innerHTML=f.map(e=>{let t=e.kind===y;return`
        <button
          type="button"
          role="tab"
          aria-selected="${String(t)}"
          data-kind="${h(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${h(e.shortLabel)}
        </button>
      `}).join(``);let e=f.find(e=>e.kind===y);se.innerHTML=`
      <strong>${h(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${h(e.summary)}</span>
    `,A.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&t!==y&&(b.set(y,x),y=t,x=b.get(t)||p(t),b.set(t,x),S=0,q(),X(),W(!0))})})}function J(e=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${h(x.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${h(x.stage)}" />
        </div>
        ${e}
      </div>
    `}function Y(){let e=j.querySelector(`#studio-field-title`),t=j.querySelector(`#studio-field-stage`);e?.addEventListener(`input`,()=>{x.title=e.value,G()}),t?.addEventListener(`input`,()=>{x.stage=t.value,G()})}function me(e){j.innerHTML=`
      ${J()}
      <div class="studio-section-head">
        <span>Slides (${e.slides.length} / 6)</span>
        <button type="button" id="studio-add-slide" class="studio-btn studio-btn-ghost" ${e.slides.length>=6?`disabled`:``}>
          + Add Slide
        </button>
      </div>
      <div class="studio-item-list">
        ${e.slides.map((t,n)=>`
          <div class="studio-item-block" data-slide-idx="${n}">
            <div class="studio-item-bar">
              <span class="studio-item-index">Slide ${n+1}</span>
              <div class="studio-item-actions">
                <button type="button" class="studio-mini-btn" data-move-slide="${n}" data-dir="-1" ${n===0?`disabled`:``} aria-label="Move slide up">↑</button>
                <button type="button" class="studio-mini-btn" data-move-slide="${n}" data-dir="1" ${n===e.slides.length-1?`disabled`:``} aria-label="Move slide down">↓</button>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-slide="${n}" ${e.slides.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Heading</label>
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${n}" value="${h(t.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${n}" value="${h(t.badge||``)}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${n}" value="${h(t.subtitle||``)}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${n}">${h((t.bullets||[]).join(`
`))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${n}" value="${h(t.callout||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${n}" value="${h(t.notes||``)}" />
              </div>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,G())})}),j.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=6||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),X(),W(!0))}),j.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),r=n+Number(t.dataset.dir);if(r<0||r>=e.slides.length)return;let[i]=e.slides.splice(n,1);e.slides.splice(r,0,i),X(),W(!0)})}),j.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),X(),W(!0))})})}function he(e){S>=e.pins.length&&(S=Math.max(0,e.pins.length-1));let t=[{value:`machinery`,label:`Industrial Machinery / Control Panel`},{value:`safety`,label:`Safety & Hazard Inspection Zone`},{value:`architecture`,label:`System Architecture / Floorplan`},{value:`generic`,label:`Clean Neutral Schematic Grid`}],n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=e.pins.map((e,t)=>{let r=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:132+t%3*105,i=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:146+Math.floor(t/3)*140,a=Math.max(4,Math.min(96,(r-50)/380*100)),o=Math.max(6,Math.min(94,(i-94)/296*100));return`
          <button
            type="button"
            class="studio-pin-marker${t===S?` is-active`:``}"
            data-select-pin="${t}"
            style="left:${a.toFixed(1)}%; top:${o.toFixed(1)}%; background:${n[t%n.length]};"
            title="Pin ${t+1}: ${h(e.label)} (${h(r)}, ${h(i)})"
          >${t+1}</button>
        `}).join(``),i=`
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif</label>
        <select id="studio-hotspot-motif" class="studio-select">
          ${t.map(t=>`<option value="${h(t.value)}" ${e.motif===t.value?`selected`:``}>${h(t.label)}</option>`).join(``)}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${h(e.subtitle||``)}" />
      </div>
    `;j.innerHTML=`
      ${J(i)}

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${S+1} (${h(e.pins[S]?.label||``)})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${e.pins.length>=6?`disabled`:``}>
            + Add Pin (${e.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          <div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${S+1}</div>
          ${r}
        </div>
      </div>

      <div class="studio-item-list">
        ${e.pins.map((t,n)=>`
          <div class="studio-item-block${n===S?` is-selected`:``}" data-pin-card="${n}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${n}">
                Pin ${n+1} ${n===S?`· Selected on Canvas`:`· Select to Move`}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${h(t.x??200)} y:${h(t.y??200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${n}" ${e.pins.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${n}" value="${h(t.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${n}" value="${h(t.tag||``)}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${n}">${h(t.detail)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelector(`#studio-hotspot-motif`)?.addEventListener(`change`,t=>{e.motif=t.target.value,W(!0)}),j.querySelector(`#studio-hotspot-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,G()});let a=j.querySelector(`#studio-pin-canvas`);a?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-pin]`))return;let n=a.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),o=e.pins[S];o&&(o.x=Math.round(50+r*380),o.y=Math.round(94+i*296),X(),W(!0))}),j.querySelectorAll(`[data-select-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{S=Number(e.dataset.selectPin),X()})}),j.querySelectorAll(`[data-pin-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.pinField,i=e.pins[n];i&&(i[r]=t.value,G())})}),j.querySelector(`#studio-add-pin`)?.addEventListener(`click`,()=>{e.pins.length>=6||(e.pins.push({label:`Hotspot ${e.pins.length+1}`,tag:`CHECK`,detail:`Describe what the learner or inspector should check at this point.`,x:240,y:240}),S=e.pins.length-1,X(),W(!0))}),j.querySelectorAll(`[data-del-pin]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pins.length<=1||(e.pins.splice(Number(t.dataset.delPin),1),S=Math.min(S,e.pins.length-1),X(),W(!0))})})}function ge(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${h(e.subtitle||``)}" />
      </div>
    `;j.innerHTML=`
      ${J(t)}
      <div class="studio-section-head">
        <span>Decision Scenarios (${e.questions.length} / 6)</span>
        <button type="button" id="studio-add-q" class="studio-btn studio-btn-ghost" ${e.questions.length>=6?`disabled`:``}>
          + Add Scenario
        </button>
      </div>
      <div class="studio-item-list">
        ${e.questions.map((t,n)=>`
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Scenario ${n+1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-q="${n}" ${e.questions.length<=1?`disabled`:``}>Remove</button>
            </div>
            <div class="studio-field">
              <label class="studio-label">Situation Prompt</label>
              <textarea class="studio-textarea" rows="2" data-q-situation="${n}">${h(t.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${t.options.map((e,t)=>`
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${n}" data-q-correct="${n}" data-opt-idx="${t}" ${e.correct?`checked`:``} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${n}" data-o="${t}" value="${h(e.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${n}" data-o="${t}" value="${h(e.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `).join(``)}
            </div>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,G()}),j.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,G())})}),j.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),W(!0)})}),j.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,G())})}),j.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=6||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),X(),W(!0))}),j.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),X(),W(!0))})})}function _e(e){let t=e.kind===`drag-order`,n=`
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${h(e.subtitle||``)}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${e.instantCheck===!1?``:`checked`} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;j.innerHTML=`
      ${J(n)}

      <div class="studio-section-head">
        <span>${t?`Ordered Target Slots`:`Category Bins`} (${e.zones.length} / 5)</span>
        <button type="button" id="studio-add-zone" class="studio-btn studio-btn-ghost" ${e.zones.length>=5?`disabled`:``}>
          + Add ${t?`Slot`:`Bin`}
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.zones.map((t,n)=>`
          <div class="studio-table-row">
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${n}" value="${h(t.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${n}" value="${h(t.hint||``)}" placeholder="Optional hint" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-zone="${n}" ${e.zones.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>

      <div class="studio-section-head">
        <span>Draggable Cards (${e.items.length} / 8)</span>
        <button type="button" id="studio-add-item" class="studio-btn studio-btn-ghost" ${e.items.length>=8?`disabled`:``}>
          + Add Card
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.items.map((t,n)=>`
          <div class="studio-table-row">
            <input class="studio-input" type="text" data-item-field="label" data-idx="${n}" value="${h(t.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${n}" aria-label="Target zone">
              ${e.zones.map(e=>`<option value="${h(e.accept)}" ${t.group===e.accept?`selected`:``}>→ ${h(e.label)}</option>`).join(``)}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${n}" ${e.items.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelector(`#studio-drag-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,G()}),j.querySelector(`#studio-drag-instant`)?.addEventListener(`change`,t=>{e.instantCheck=t.target.checked,W(!0)}),j.querySelectorAll(`[data-zone-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.zones[Number(t.dataset.idx)];n&&(t.dataset.zoneField===`label`?(n.label=t.value,j.querySelectorAll(`select[data-item-field="group"]`).forEach(e=>{Array.from(e.options).forEach(e=>{e.value===n.accept&&(e.textContent=`→ ${n.label}`)})})):n.hint=t.value,G())})}),j.querySelectorAll(`[data-item-field]`).forEach(t=>{let n=t.tagName===`SELECT`?`change`:`input`;t.addEventListener(n,()=>{let n=e.items[Number(t.dataset.idx)];n&&(t.dataset.itemField===`label`?n.label=t.value:n.group=t.value,G())})}),j.querySelector(`#studio-add-zone`)?.addEventListener(`click`,()=>{if(e.zones.length>=5)return;let n=e.zones.length+1,r=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`];e.zones.push({id:`zone-${n}`,label:t?`Step ${n}`:`Category ${n}`,accept:`g${n}`,color:r[(n-1)%r.length]}),X(),W(!0)}),j.querySelectorAll(`[data-del-zone]`).forEach(t=>{t.addEventListener(`click`,()=>{if(e.zones.length<=2)return;let n=e.zones.splice(Number(t.dataset.delZone),1)[0],r=e.zones[0]?.accept||`g1`;e.items.forEach(e=>{e.group===n.accept&&(e.group=r)}),X(),W(!0)})}),j.querySelector(`#studio-add-item`)?.addEventListener(`click`,()=>{if(e.items.length>=8)return;let t=e.zones[e.items.length%e.zones.length];e.items.push({label:`New Card ${e.items.length+1}`,group:t?.accept||`g1`}),X(),W(!0)}),j.querySelectorAll(`[data-del-item]`).forEach(t=>{t.addEventListener(`click`,()=>{e.items.length<=2||(e.items.splice(Number(t.dataset.delItem),1),X(),W(!0))})})}function ve(e){j.innerHTML=`
      ${J()}
      <div class="studio-section-head">
        <span>Crossword Vocabulary (${e.words.length} / 10)</span>
        <button type="button" id="studio-add-word" class="studio-btn studio-btn-ghost" ${e.words.length>=10?`disabled`:``}>
          + Add Word
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.words.map((t,n)=>`
          <div class="studio-table-row studio-crossword-row">
            <input class="studio-input studio-mono-input" type="text" maxlength="12" data-cw-field="word" data-idx="${n}" value="${h(t.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${n}" value="${h(t.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${n}" ${e.words.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelectorAll(`[data-cw-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.words[Number(t.dataset.idx)];n&&(t.dataset.cwField===`word`?n.word=t.value.replace(/[^a-zA-Z]/g,``).toUpperCase():n.clue=t.value,G())})}),j.querySelector(`#studio-add-word`)?.addEventListener(`click`,()=>{e.words.length>=10||(e.words.push({word:`ENERGY`,clue:`Capacity to do work (measured in Joules)`}),X(),W(!0))}),j.querySelectorAll(`[data-del-word]`).forEach(t=>{t.addEventListener(`click`,()=>{e.words.length<=2||(e.words.splice(Number(t.dataset.delWord),1),X(),W(!0))})})}function ye(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${h(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;j.innerHTML=`
      ${J(t)}
      <div class="studio-section-head">
        <span>Story Pages (${e.pages.length} / 6)</span>
        <button type="button" id="studio-add-page" class="studio-btn studio-btn-ghost" ${e.pages.length>=6?`disabled`:``}>
          + Add Page
        </button>
      </div>
      <div class="studio-item-list">
        ${e.pages.map((t,n)=>`
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Page ${n+1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-page="${n}" ${e.pages.length<=1?`disabled`:``}>Remove</button>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Page Heading</label>
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${n}" value="${h(t.heading||`Page ${n+1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${n}" value="${h(t.emoji||`📖`)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${n}">${h(t.text)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Y(),j.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,G()}),j.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,G())})}),j.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=6||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),X(),W(!0))}),j.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),X(),W(!0))})})}function X(){switch(x.kind){case`slide-deck`:me(x);break;case`hotspot-diagram`:he(x);break;case`scenario-quiz`:ge(x);break;case`drag-bucket`:case`drag-order`:_e(x);break;case`crossword`:ve(x);break;case`storybook`:ye(x)}}let Z=!1,be=e=>{e.source===N.contentWindow&&e.data&&typeof e.data==`object`&&(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`?(T=!0,Z||(Z=!0,U())):e.data.type===`CARTRIDGE_LOAD_ERROR`&&z(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0))};window.addEventListener(`message`,be),N.addEventListener(`load`,()=>{T=!0,window.setTimeout(()=>{Z||(Z=!0,U())},150)}),I.addEventListener(`click`,()=>{D=!D,F.hidden=!D,I.setAttribute(`aria-expanded`,String(D)),D&&L.focus()}),_.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{D=!1,F.hidden=!0,I.setAttribute(`aria-expanded`,`false`)}),_.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=L.value.trim();e?(x=ne(e,y,x.title,x.stage),b.set(y,x),S=0,D=!1,F.hidden=!0,I.setAttribute(`aria-expanded`,`false`),X(),W(!0),z(`Filled form from plain notes (100% offline).`)):z(`Paste a few lines of notes first.`,!0)}),_.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{x=p(y),b.set(y,x),S=0,X(),W(!0),z(`Loaded starter sample.`)}),M.addEventListener(`change`,()=>{let e=M.value;if(!e)return;let t=g().find(t=>t.id===e);t&&(y=t.spec.kind,x=JSON.parse(JSON.stringify(t.spec)),b.set(y,x),S=0,q(),X(),W(!0),z(`Loaded draft "${x.title}".`))});let xe=a(e=>{P.setAttribute(`aria-pressed`,String(e)),P.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,P.classList.toggle(`is-active-bsl`,e)});P.classList.toggle(`is-active-bsl`,t()),P.addEventListener(`click`,()=>{if(!t())o(!0);else{r();return}let e=ie(x),i=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{t()&&n({subtitle:e,isSpeaking:!0})},i),B(`Procedural BSL avatar active — signing your authored content live.`)}),_.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{W(!0),B(`Preview refreshed.`)});let Se=()=>{let e=K();e?B(`Saved "${x.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):B(`Could not compile cartridge before saving.`,!0)};_.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,Se),_.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,Se),_.querySelector(`#studio-exp-astb`)?.addEventListener(`click`,()=>{W(!1),!C||!w?B(`Fix compile issues before exporting .astb.`,!0):(d(C.id,w),B(`Downloaded ${C.id}.astb (${(w.byteLength/1024).toFixed(1)} KB).`))}),_.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{!T||!N.contentWindow?B(`Waiting for live preview stage to finish loading…`,!0):(U(),window.setTimeout(()=>{N.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),B(`Generated standalone offline HTML applet for "${x.title}".`)},150))}),_.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{O=!O,pe.hidden=!O,O&&H()}),_.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=R.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>B(`Copied embed snippet to clipboard.`)).catch(()=>B(`Could not copy automatically — select the snippet below.`)):B(`Clipboard unavailable — select and copy the snippet below.`)});let Q=_.querySelector(`#studio-exp-pdf`);Q.addEventListener(`click`,()=>{if(W(!1),!C||!w){B(`Compile cartridge before generating PDF.`,!0);return}let t=C,n=w;Q.disabled=!0,Q.textContent=`Building PDF…`,Promise.all([e(()=>import(`./cartridgeDocEngine-mEaVvls-.js`),__vite__mapDeps([0,1,2,3,4,5,6])),e(()=>import(`./microPdfWriter-Cp7f9sY9.js`),[])]).then(([{buildCartridgeDocModelFromScene:e},{downloadLabSheetPdf:r}])=>{let{bytes:i,filename:a}=r(e(u(n),{id:t.id,title:t.title,stage:t.stage,category:`Lumina Studio`,format:ae(t.kind),svgMarkup:t.svgText,astText:t.astText,sourceByteSize:n.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});B(`Downloaded ${a} (${(i/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{B(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{Q.disabled=!1,Q.textContent=`A4 PDF Handout`})}),_.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=K()?.id||k;e&&s(`media-player?preset=${encodeURIComponent(e)}`)}),_.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=K()?.id||k;e&&s(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let $=new MutationObserver(()=>{document.body.contains(_)||(xe(),window.removeEventListener(`message`,be),E!==null&&window.clearTimeout(E),$.disconnect())});return $.observe(document.body,{childList:!0,subtree:!0}),V(),q(),X(),W(!1),_}export{_ as renderStudioPage};