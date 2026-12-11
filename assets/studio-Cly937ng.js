const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/cartridgeDocEngine-DoxR1XN_.js","assets/astBytecode-CDTGy0MC.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-BvpNWfoG.js","assets/playerCatalog-Ceimnxbw.js","assets/index-De0lLPXR.js","assets/index-B7Gs6nhT.css"])))=>i.map(i=>d[i]);
import{d as e,g as t,h as n,k as r,p as i,w as a,x as o}from"./boot-core-BvpNWfoG.js";import{s}from"./index-De0lLPXR.js";import{c,l,o as u,r as d,u as f}from"./skillTemplateRegistry-D6lMUUVS.js";import{n as ee,r as te}from"./astBytecode-CDTGy0MC.js";import{downloadAstbBinary as ne}from"./localCartridgeBuilder-Bi8yI7oA.js";import{n as re,s as ie}from"./cartridge-vault-BuPpgaq2.js";var p=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`},{kind:`interactive-map`,label:`Interactive Atlas & BYO-SVG`,shortLabel:`Atlas / Map`,summary:`Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.`,useCase:`Geography atlases, anatomy, floorplans`}];function m(e){switch(e){case`interactive-map`:{let e=d(`interactive-map`).starterSpec;return JSON.parse(JSON.stringify(e))}case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function ae(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return m(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let c=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),u=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=c.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:u,words:e.length>=2?e:m(`crossword`).words}}if(t===`hotspot-diagram`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],a=(n.length>0?n:[`Point 1: Key diagram feature`,`Point 2: Secondary feature`]).slice(0,6).map((e,t)=>{let n=e.search(/[:—–-]\s+/),i=n>1?e.slice(0,n).trim():`Inspection Point ${t+1}`,a=n>1?e.slice(n+1).replace(/^[:—–-\s]+/,``).trim():e;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${t+1}`,x:r[t%r.length].x,y:r[t%r.length].y}});return{kind:`hotspot-diagram`,title:o,stage:u,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,customSvg:t,pins:a}}if(t===`scenario-quiz`){let e=c.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:u,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=(n.length>=2?n:[`Step 1`,`Step 2`,`Step 3`]).slice(0,6),a=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`];return{kind:`drag-order`,title:o,stage:u,subtitle:`Drag each step into the correct order`,instantCheck:!0,customSvg:t,zones:r.map((e,t)=>({id:`step-${t+1}`,label:`Step ${t+1}`,accept:`s${t+1}`,color:a[t%a.length]})),items:r.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=n.length>=2?n:[`Group A: Label 1`,`Group B: Label 2`],a=new Map;r.forEach((e,t)=>{let n=e.search(/[:—–-]\s+/);if(n>1){let t=e.slice(0,n).trim(),r=e.slice(n+1).replace(/^[:—–-\s]+/,``).trim();if(t&&r){let e=a.get(t)||[];e.push(r),a.set(t,e);return}}let r=t%2==0?`Group A`:`Group B`,i=a.get(r)||[];i.push(e),a.set(r,i)});let s=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`,`#f472b6`,`#facc15`],l=Array.from(a.entries()).slice(0,t?6:4),d=l.map(([e],t)=>({id:`zone-${t+1}`,label:e.slice(0,26),accept:`g${t+1}`,color:s[t%s.length]})),f=l.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:u,subtitle:t?`Drag each label onto the matching part of the diagram`:`Sort each card into its matching category`,instantCheck:!0,customSvg:t,zones:d,items:f.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=c.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:u,focusSound:``,pages:t}}if(t===`interactive-map`){if(i.includes(`<svg`)||i.includes(`<path`)||i.includes(`<polygon`))return{kind:`interactive-map`,title:o,stage:u,subtitle:`Compiled directly from your pasted Bring-Your-Own SVG.`,customSvg:i,regions:[]};let e=l(i);return e.length>=2?{kind:`interactive-map`,title:o,stage:u,subtitle:`Explore ${e.length} interactive regions, switch layers, or start Quiz Mode.`,regions:e,quizCount:Math.min(10,e.length)}:m(`interactive-map`)}let d=[],f=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(f.length>=2)f.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];d.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(c.length/4));for(let t=0;t<c.length&&d.length<6;t+=e){let n=c.slice(t,t+e);d.push({badge:`SLIDE ${d.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:u,slides:d.length>0?d:m(`slide-deck`).slides}}var h=`lumina_studio_drafts_v1`;function g(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function _(){try{let e=localStorage.getItem(h);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function oe(e,t){let n=_().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(h,JSON.stringify(r))}catch{}return r}function se(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}case`interactive-map`:{let t=e.regions[0];return t?`${e.title}. ${t.name}${t.capital?`, ${t.capital}`:``}. ${t.fact||``}`:e.title}}}function v(e){return e===`slide-deck`||e===`storybook`?`Slide`:`App`}function y(){let d=i(),h=document.createElement(`div`);h.className=`studio-page`;let y=new URLSearchParams(window.location.search).get(`template`),ce=new Set(p.map(e=>e.kind)),b=y&&ce.has(y)?y:`slide-deck`,x=new Map,S=m(b);x.set(b,S);let C=0,w=0,T=null,E=null,D=!1,O=null,k=!1,A=!1,j=null;ie().catch(()=>{}),h.innerHTML=`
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
            src="${g(d)}player.html?preset=welcome&embed=1"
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
  `;let le=h.querySelector(`#studio-template-tabs`),ue=h.querySelector(`#studio-template-summary`),M=h.querySelector(`#studio-form-host`),de=h.querySelector(`#studio-live-metrics`),fe=h.querySelector(`#studio-editor-stats`),pe=h.querySelector(`#studio-size-readout`),N=h.querySelector(`#studio-status-line`),me=h.querySelector(`#studio-export-feedback`),P=h.querySelector(`#studio-draft-select`),F=h.querySelector(`#studio-player-iframe`),I=h.querySelector(`#studio-btn-bsl`),L=h.querySelector(`#studio-notes-panel`),R=h.querySelector(`#studio-btn-toggle-notes`),z=h.querySelector(`#studio-notes-input`),he=h.querySelector(`#studio-embed-panel`),B=h.querySelector(`#studio-embed-code`);function V(e,t=!1){N.textContent=e,N.classList.toggle(`is-error`,t)}function H(e,t=!1){me.textContent=e,me.classList.toggle(`is-error`,t)}function U(){let e=_();P.innerHTML=`<option value="">Saved Drafts (${e.length})</option>`+e.map(e=>`<option value="${g(e.id)}">${g(e.spec.title||e.id)} (${g(e.spec.kind)})</option>`).join(``)}function ge(){if(!T)return;let e=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${d}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,t=`${T.id}.astb`;B.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${t} on GitHub Pages, SharePoint, or LMS) -->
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
</iframe>`}function W(){T&&D&&F.contentWindow&&F.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:T.id,title:T.title,stage:T.stage,svgMarkup:T.svgText,astSource:T.astText},play:!0},`*`)}function G(e=!0){try{T=u(S),E=ee(T.astText,{svgMarkup:T.svgText});let t=(E.byteLength/1024).toFixed(1),n=Math.max(99,100-E.byteLength/0x9600000*100).toFixed(2);de.textContent=`${t} KB .astb · ${n}% smaller than 150 MB SCORM`,pe.textContent=`${t} KB .astb`,fe.textContent=T.stats,V(``),ge(),e&&W()}catch(e){V(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function K(){O!==null&&window.clearTimeout(O),O=window.setTimeout(()=>{O=null,G(!0)},240)}function q(){if(G(!1),!T||!E)return null;let e=re({title:T.title,category:`Lumina Studio`,stage:T.stage,desc:`${T.stats} — Authored in Lumina Studio`,type:v(T.kind),svgMarkup:T.svgText,astSource:T.astText});return j=e.id,oe(e.id,S),U(),{id:e.id,kb:(E.byteLength/1024).toFixed(1)}}function J(){le.innerHTML=p.map(e=>{let t=e.kind===b;return`
        <button
          type="button"
          role="tab"
          aria-selected="${String(t)}"
          data-kind="${g(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${g(e.shortLabel)}
        </button>
      `}).join(``);let e=p.find(e=>e.kind===b);ue.innerHTML=`
      <strong>${g(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${g(e.summary)}</span>
    `,le.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&t!==b&&(x.set(b,S),b=t,S=x.get(t)||m(t),x.set(t,S),C=0,J(),Z(),G(!0))})})}function Y(e=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${g(S.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${g(S.stage)}" />
        </div>
        ${e}
      </div>
    `}function X(){let e=M.querySelector(`#studio-field-title`),t=M.querySelector(`#studio-field-stage`);e?.addEventListener(`input`,()=>{S.title=e.value,K()}),t?.addEventListener(`input`,()=>{S.stage=t.value,K()})}function _e(e){M.innerHTML=`
      ${Y()}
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
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${n}" value="${g(t.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${n}" value="${g(t.badge||``)}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${n}" value="${g(t.subtitle||``)}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${n}">${g((t.bullets||[]).join(`
`))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${n}" value="${g(t.callout||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${n}" value="${g(t.notes||``)}" />
              </div>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,K())})}),M.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=6||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),Z(),G(!0))}),M.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),r=n+Number(t.dataset.dir);if(r<0||r>=e.slides.length)return;let[i]=e.slides.splice(n,1);e.slides.splice(r,0,i),Z(),G(!0)})}),M.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),Z(),G(!0))})})}function ve(e){C>=e.pins.length&&(C=Math.max(0,e.pins.length-1));let t=[{value:`machinery`,label:`Industrial Machinery / Control Panel`},{value:`safety`,label:`Safety & Hazard Inspection Zone`},{value:`architecture`,label:`System Architecture / Floorplan`},{value:`generic`,label:`Clean Neutral Schematic Grid`}],n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?f(e.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`studio-hot-preview-clip`,rx:8}):null,i=!!(r&&r.hasContent),a=i&&r?`Custom SVG loaded · viewBox ${r.viewBox.x} ${r.viewBox.y} ${r.viewBox.width} ${r.viewBox.height}${r.strippedUnsafeCount>0?` · ${r.strippedUnsafeCount} unsafe construct(s) stripped`:``} — click anywhere below to position pins directly on your diagram.`:`Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.`,o=e.pins.map((e,t)=>{let r=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:132+t%3*105,i=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:146+Math.floor(t/3)*140,a=Math.max(4,Math.min(96,(r-26)/430*100)),o=Math.max(6,Math.min(94,(i-72)/340*100));return`
          <button
            type="button"
            class="studio-pin-marker${t===C?` is-active`:``}"
            data-select-pin="${t}"
            style="left:${a.toFixed(1)}%; top:${o.toFixed(1)}%; background:${n[t%n.length]}; z-index:2;"
            title="Pin ${t+1}: ${g(e.label)} (${g(r)}, ${g(i)})"
          >${t+1}</button>
        `}).join(``),s=i&&r?`<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${r.clipDefSvg}</defs>${r.framedGroupSvg}</svg>`:``,c=`
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${i?`(Overridden by Custom SVG)`:``}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${i?`disabled`:``}>
          ${t.map(t=>`<option value="${g(t.value)}" ${e.motif===t.value?`selected`:``}>${g(t.label)}</option>`).join(``)}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${g(e.subtitle||``)}" />
      </div>
    `;M.innerHTML=`
      ${Y(c)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-hotspot-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${e.customSvg?`<button type="button" id="studio-hotspot-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${i?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${g(a)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${g(e.customSvg||``)}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${C+1} (${g(e.pins[C]?.label||``)})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${e.pins.length>=6?`disabled`:``}>
            + Add Pin (${e.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${s}
          ${i?``:`<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${C+1}</div>`}
          ${o}
        </div>
      </div>

      <div class="studio-item-list">
        ${e.pins.map((t,n)=>`
          <div class="studio-item-block${n===C?` is-selected`:``}" data-pin-card="${n}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${n}">
                Pin ${n+1} ${n===C?`· Selected on Canvas`:`· Select to Move`}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${g(t.x??200)} y:${g(t.y??200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${n}" ${e.pins.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${n}" value="${g(t.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${n}" value="${g(t.tag||``)}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${n}">${g(t.detail)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelector(`#studio-hotspot-motif`)?.addEventListener(`change`,t=>{e.motif=t.target.value,G(!0)}),M.querySelector(`#studio-hotspot-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),M.querySelector(`#studio-hotspot-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Z(),G(!0),V(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each pin.`)):V(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),M.querySelector(`#studio-hotspot-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),V(`Cleared custom SVG — reverted to schematic motif.`)}),M.querySelector(`#studio-hotspot-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)});let l=M.querySelector(`#studio-pin-canvas`);l?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-pin]`))return;let n=l.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.pins[C];a&&(a.x=Math.round(Math.max(50,Math.min(430,26+r*430))),a.y=Math.round(Math.max(94,Math.min(390,72+i*340))),Z(),G(!0))}),M.querySelectorAll(`[data-select-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{C=Number(e.dataset.selectPin),Z()})}),M.querySelectorAll(`[data-pin-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.pinField,i=e.pins[n];i&&(i[r]=t.value,K())})}),M.querySelector(`#studio-add-pin`)?.addEventListener(`click`,()=>{e.pins.length>=6||(e.pins.push({label:`Hotspot ${e.pins.length+1}`,tag:`CHECK`,detail:`Describe what the learner or inspector should check at this point.`,x:240,y:240}),C=e.pins.length-1,Z(),G(!0))}),M.querySelectorAll(`[data-del-pin]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pins.length<=1||(e.pins.splice(Number(t.dataset.delPin),1),C=Math.min(C,e.pins.length-1),Z(),G(!0))})})}function ye(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${g(e.subtitle||``)}" />
      </div>
    `;M.innerHTML=`
      ${Y(t)}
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
              <textarea class="studio-textarea" rows="2" data-q-situation="${n}">${g(t.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${t.options.map((e,t)=>`
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${n}" data-q-correct="${n}" data-opt-idx="${t}" ${e.correct?`checked`:``} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${n}" data-o="${t}" value="${g(e.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${n}" data-o="${t}" value="${g(e.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `).join(``)}
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),M.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,K())})}),M.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),G(!0)})}),M.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,K())})}),M.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=6||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),Z(),G(!0))}),M.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),Z(),G(!0))})})}function be(e){let t=e.kind===`drag-order`;w>=e.zones.length&&(w=Math.max(0,e.zones.length-1));let n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=[{x:146,y:118},{x:400,y:118},{x:654,y:118},{x:146,y:232},{x:400,y:232},{x:654,y:232}],i=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?f(e.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`studio-drag-preview-clip`,rx:8}):null,a=!!(i&&i.hasContent),o=a?6:5,s=a&&i?`Custom SVG loaded · viewBox ${i.viewBox.x} ${i.viewBox.y} ${i.viewBox.width} ${i.viewBox.height}${i.strippedUnsafeCount>0?` · ${i.strippedUnsafeCount} unsafe construct(s) stripped`:``} — select a target zone and click on the diagram to position its drop box.`:`Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).`,c=a?e.zones.map((e,t)=>{let i=r[t%r.length],a=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:i.x,o=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:i.y,s=Math.max(6,Math.min(94,(a-18)/764*100)),c=Math.max(10,Math.min(90,(o-58)/240*100)),l=t===w,u=n[t%n.length],d=(e.color||``).trim(),f=/^#[0-9a-f]{3,8}$/i.test(d)||/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^[a-z]{3,20}$/i.test(d)?d:u;return`
              <button
                type="button"
                class="studio-pin-marker${l?` is-active`:``}"
                data-select-zone="${t}"
                style="left:${s.toFixed(1)}%; top:${c.toFixed(1)}%; background:${f}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${t+1}: ${g(e.label)} (${g(a)}, ${g(o)})"
              >${t+1}: ${g(e.label.slice(0,12))}</button>
            `}).join(``):``,l=a&&i?`
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${w+1} (${g(e.zones[w]?.label||``)})</span>
          <button type="button" id="studio-reset-zones" class="studio-mini-btn">Reset Positions</button>
        </div>
        <div id="studio-zone-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:764/240; min-height:132px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram to move the selected drop zone">
          <svg viewBox="18 58 764 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${i.clipDefSvg}</defs>${i.framedGroupSvg}</svg>
          ${c}
        </div>
      </div>
    `:``,u=`
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${g(e.subtitle||``)}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${e.instantCheck===!1?``:`checked`} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;M.innerHTML=`
      ${Y(u)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (Drag-to-Label)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-drag-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${e.customSvg?`<button type="button" id="studio-drag-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${a?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${g(s)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${g(e.customSvg||``)}</textarea>
      </div>

      ${l}

      <div class="studio-section-head">
        <span>${a?`Diagram Drop Targets`:t?`Ordered Target Slots`:`Category Bins`} (${e.zones.length} / ${o})</span>
        <button type="button" id="studio-add-zone" class="studio-btn studio-btn-ghost" ${e.zones.length>=o?`disabled`:``}>
          + Add ${a?`Target`:t?`Slot`:`Bin`}
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.zones.map((t,n)=>`
          <div class="studio-table-row">
            ${a?`<button type="button" class="studio-mini-btn${n===w?` is-active`:``}" data-select-zone="${n}" title="Select target #${n+1} to place on canvas">${n+1}</button>`:``}
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${n}" value="${g(t.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${n}" value="${g(t.hint||``)}" placeholder="Optional hint" />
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
            <input class="studio-input" type="text" data-item-field="label" data-idx="${n}" value="${g(t.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${n}" aria-label="Target zone">
              ${e.zones.map(e=>`<option value="${g(e.accept)}" ${t.group===e.accept?`selected`:``}>→ ${g(e.label)}</option>`).join(``)}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${n}" ${e.items.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelector(`#studio-drag-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),M.querySelector(`#studio-drag-instant`)?.addEventListener(`change`,t=>{e.instantCheck=t.target.checked,G(!0)}),M.querySelector(`#studio-drag-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Z(),G(!0),V(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each drop zone.`)):V(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),M.querySelector(`#studio-drag-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),V(`Cleared custom SVG — reverted to standard buckets/slots.`)}),M.querySelector(`#studio-drag-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)});let d=M.querySelector(`#studio-zone-canvas`);d?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-zone]`))return;let n=d.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.zones[w];a&&(a.x=Math.round(Math.max(104,Math.min(692,18+r*764))),a.y=Math.round(Math.max(92,Math.min(264,58+i*240))),Z(),G(!0))}),M.querySelectorAll(`[data-select-zone]`).forEach(e=>{e.addEventListener(`click`,()=>{w=Number(e.dataset.selectZone),Z()})}),M.querySelector(`#studio-reset-zones`)?.addEventListener(`click`,()=>{e.zones.forEach(e=>{e.x=void 0,e.y=void 0}),Z(),G(!0),V(`Reset drop zone positions to default diagram grid.`)}),M.querySelectorAll(`[data-zone-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.zones[Number(t.dataset.idx)];n&&(t.dataset.zoneField===`label`?(n.label=t.value,M.querySelectorAll(`select[data-item-field="group"]`).forEach(e=>{Array.from(e.options).forEach(e=>{e.value===n.accept&&(e.textContent=`→ ${n.label}`)})})):n.hint=t.value,K())})}),M.querySelectorAll(`[data-item-field]`).forEach(t=>{let n=t.tagName===`SELECT`?`change`:`input`;t.addEventListener(n,()=>{let n=e.items[Number(t.dataset.idx)];n&&(t.dataset.itemField===`label`?n.label=t.value:n.group=t.value,K())})}),M.querySelector(`#studio-add-zone`)?.addEventListener(`click`,()=>{if(e.zones.length>=o)return;let r=e.zones.length+1;e.zones.push({id:`zone-${r}`,label:a?`Target ${r}`:t?`Step ${r}`:`Category ${r}`,accept:`g${r}`,color:n[(r-1)%n.length]}),w=e.zones.length-1,Z(),G(!0)}),M.querySelectorAll(`[data-del-zone]`).forEach(t=>{t.addEventListener(`click`,()=>{if(e.zones.length<=2)return;let n=e.zones.splice(Number(t.dataset.delZone),1)[0],r=e.zones[0]?.accept||`g1`;e.items.forEach(e=>{e.group===n.accept&&(e.group=r)}),w=Math.min(w,e.zones.length-1),Z(),G(!0)})}),M.querySelector(`#studio-add-item`)?.addEventListener(`click`,()=>{if(e.items.length>=8)return;let t=e.zones[e.items.length%e.zones.length];e.items.push({label:`New Card ${e.items.length+1}`,group:t?.accept||`g1`}),Z(),G(!0)}),M.querySelectorAll(`[data-del-item]`).forEach(t=>{t.addEventListener(`click`,()=>{e.items.length<=2||(e.items.splice(Number(t.dataset.delItem),1),Z(),G(!0))})})}function xe(e){M.innerHTML=`
      ${Y()}
      <div class="studio-section-head">
        <span>Crossword Vocabulary (${e.words.length} / 10)</span>
        <button type="button" id="studio-add-word" class="studio-btn studio-btn-ghost" ${e.words.length>=10?`disabled`:``}>
          + Add Word
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.words.map((t,n)=>`
          <div class="studio-table-row studio-crossword-row">
            <input class="studio-input studio-mono-input" type="text" maxlength="12" data-cw-field="word" data-idx="${n}" value="${g(t.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${n}" value="${g(t.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${n}" ${e.words.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelectorAll(`[data-cw-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.words[Number(t.dataset.idx)];n&&(t.dataset.cwField===`word`?n.word=t.value.replace(/[^a-zA-Z]/g,``).toUpperCase():n.clue=t.value,K())})}),M.querySelector(`#studio-add-word`)?.addEventListener(`click`,()=>{e.words.length>=10||(e.words.push({word:`ENERGY`,clue:`Capacity to do work (measured in Joules)`}),Z(),G(!0))}),M.querySelectorAll(`[data-del-word]`).forEach(t=>{t.addEventListener(`click`,()=>{e.words.length<=2||(e.words.splice(Number(t.dataset.delWord),1),Z(),G(!0))})})}function Se(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${g(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;M.innerHTML=`
      ${Y(t)}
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
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${n}" value="${g(t.heading||`Page ${n+1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${n}" value="${g(t.emoji||`📖`)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${n}">${g(t.text)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,K()}),M.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,K())})}),M.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=6||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),Z(),G(!0))}),M.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),Z(),G(!0))})})}function Ce(e){let t=e.customSvg?c(e.customSvg):null,n=t?t.regions.length>0?`Detected ${t.regions.length} clickable region${t.regions.length===1?``:`s`} · viewBox ${t.viewBox.x} ${t.viewBox.y} ${t.viewBox.width} ${t.viewBox.height}${t.strippedUnsafeCount>0?` · ${t.strippedUnsafeCount} unsafe construct(s) stripped`:``}`:`SVG loaded, but no clickable path/polygon/shape regions were detected yet.`:`Optional: upload or paste any SVG map/diagram (clean vector paths, polygons, or shapes). Unsafe scripts are automatically stripped.`,r=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${g(e.subtitle||``)}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${g(e.capitalLabel||`Capital`)}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${g(e.quizCount??Math.min(10,Math.max(3,e.regions.length)))}" />
      </div>
    `,i=e.regions.map(e=>[e.code,e.name,e.capital||``,e.group||``,e.fact||``,e.pop||``,e.area||``].filter((e,t)=>t<5||!!e).join(` | `)).join(`
`);M.innerHTML=`
      ${Y(r)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-map-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${e.customSvg?`<button type="button" id="studio-map-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${t&&t.regions.length>0?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${g(n)}
        </p>
        <textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — element IDs automatically match your region rows below.">${g(e.customSvg||``)}</textarea>
      </div>

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bulk CSV / Pipe Import</span>
          <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Rows</button>
        </div>
        <p style="font-size:0.76rem; color:#64748b; margin:0.2rem 0 0.45rem;">
          Format: <code>CODE | Name | Capital | Group | Fact | Metric 1 | Metric 2</code> or standard CSV with headers.
        </p>
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${g(i)}</textarea>
      </div>

      <div class="studio-section-head">
        <span>Regions &amp; Data (${e.regions.length})</span>
        <button type="button" id="studio-add-region" class="studio-btn studio-btn-ghost" ${e.regions.length>=60?`disabled`:``}>
          + Add Region
        </button>
      </div>
      <div class="studio-item-list">
        ${e.regions.map((t,n)=>`
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Region ${n+1} · ${g(t.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${n}" ${e.regions.length<=2?`disabled`:``}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${n}" value="${g(t.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${n}" value="${g(t.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${g(e.capitalLabel||`Capital`)}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${n}" value="${g(t.capital||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${n}" value="${g(t.group||``)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${n}" value="${g(t.fact||``)}" />
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),M.querySelector(`#studio-map-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),M.querySelector(`#studio-map-cap-label`)?.addEventListener(`input`,t=>{e.capitalLabel=t.target.value,K()}),M.querySelector(`#studio-map-quiz-count`)?.addEventListener(`input`,t=>{let n=Number(t.target.value);Number.isFinite(n)&&(e.quizCount=Math.max(2,Math.min(15,Math.round(n))),K())}),M.querySelector(`#studio-map-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;if(!/<svg[\s>]/i.test(t)){V(`Selected file does not contain valid <svg> markup.`,!0);return}e.customSvg=t;let i=c(t);i.regions.length>0&&e.regions.length===0&&(e.regions=i.regions.map(e=>({code:e.code,svgId:e.id,name:e.name,group:`Region`,fact:`${e.name} region from custom SVG.`}))),Z(),G(!0),V(`Loaded SVG "${n.name}" (${i.regions.length} clickable region(s) detected).`)},r.readAsText(n)}),M.querySelector(`#studio-map-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),V(`Cleared custom SVG — reverted to built-in vector stage.`)}),M.querySelector(`#studio-map-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)}),M.querySelector(`#studio-map-apply-csv`)?.addEventListener(`click`,()=>{let t=M.querySelector(`#studio-map-csv-box`)?.value||``,n=l(t);if(n.length===0){V(`Could not parse any rows. Use "CODE | Name | Capital | Group | Fact" or CSV with headers.`,!0);return}let r=new Map;e.regions.forEach(e=>{e.path&&(r.set(e.code.toLowerCase(),e.path),e.svgId&&r.set(e.svgId.toLowerCase(),e.path))}),e.regions=n.map(e=>({...e,path:e.path||r.get(e.code.toLowerCase())||(e.svgId?r.get(e.svgId.toLowerCase()):void 0)})),Z(),G(!0),V(`Applied ${e.regions.length} map region(s) from table.`)}),M.querySelectorAll(`[data-reg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.regions[Number(t.dataset.idx)];if(!n)return;let r=t.dataset.regField;r===`code`?n.code=t.value.trim().toUpperCase().slice(0,12)||n.code:n[r]=t.value,K()})}),M.querySelector(`#studio-add-region`)?.addEventListener(`click`,()=>{if(e.regions.length>=60)return;let t=e.regions.length+1;e.regions.push({code:`R${t}`,name:`Region ${t}`,capital:`Key point`,group:`Group A`,fact:`Add a concise fact learners discover when clicking this region.`}),Z(),G(!0)}),M.querySelectorAll(`[data-del-region]`).forEach(t=>{t.addEventListener(`click`,()=>{e.regions.length<=2||(e.regions.splice(Number(t.dataset.delRegion),1),Z(),G(!0))})})}function Z(){switch(S.kind){case`slide-deck`:_e(S);break;case`hotspot-diagram`:ve(S);break;case`scenario-quiz`:ye(S);break;case`drag-bucket`:case`drag-order`:be(S);break;case`crossword`:xe(S);break;case`storybook`:Se(S);break;case`interactive-map`:Ce(S)}}let Q=!1,we=e=>{e.source===F.contentWindow&&e.data&&typeof e.data==`object`&&(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`?(D=!0,Q||(Q=!0,W())):e.data.type===`CARTRIDGE_LOAD_ERROR`&&V(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0))};window.addEventListener(`message`,we),F.addEventListener(`load`,()=>{D=!0,window.setTimeout(()=>{Q||(Q=!0,W())},150)}),R.addEventListener(`click`,()=>{k=!k,L.hidden=!k,R.setAttribute(`aria-expanded`,String(k)),k&&z.focus()}),h.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{k=!1,L.hidden=!0,R.setAttribute(`aria-expanded`,`false`)}),h.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=z.value.trim();e?(S=ae(e,b,S.title,S.stage),x.set(b,S),C=0,k=!1,L.hidden=!0,R.setAttribute(`aria-expanded`,`false`),Z(),G(!0),V(`Filled form from plain notes (100% offline).`)):V(`Paste a few lines of notes first.`,!0)}),h.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{S=m(b),x.set(b,S),C=0,Z(),G(!0),V(`Loaded starter sample.`)}),P.addEventListener(`change`,()=>{let e=P.value;if(!e)return;let t=_().find(t=>t.id===e);t&&(b=t.spec.kind,S=JSON.parse(JSON.stringify(t.spec)),x.set(b,S),C=0,J(),Z(),G(!0),V(`Loaded draft "${S.title}".`))});let Te=a(e=>{I.setAttribute(`aria-pressed`,String(e)),I.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,I.classList.toggle(`is-active-bsl`,e)});I.classList.toggle(`is-active-bsl`,t()),I.addEventListener(`click`,()=>{if(!t())o(!0);else{r();return}let e=se(S),i=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{t()&&n({subtitle:e,isSpeaking:!0})},i),H(`Procedural BSL avatar active — signing your authored content live.`)}),h.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{G(!0),H(`Preview refreshed.`)});let Ee=()=>{let e=q();e?H(`Saved "${S.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):H(`Could not compile cartridge before saving.`,!0)};h.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,Ee),h.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,Ee),h.querySelector(`#studio-exp-astb`)?.addEventListener(`click`,()=>{G(!1),!T||!E?H(`Fix compile issues before exporting .astb.`,!0):(ne(T.id,E),H(`Downloaded ${T.id}.astb (${(E.byteLength/1024).toFixed(1)} KB).`))}),h.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{!D||!F.contentWindow?H(`Waiting for live preview stage to finish loading…`,!0):(W(),window.setTimeout(()=>{F.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),H(`Generated standalone offline HTML applet for "${S.title}".`)},150))}),h.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{A=!A,he.hidden=!A,A&&ge()}),h.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=B.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>H(`Copied embed snippet to clipboard.`)).catch(()=>H(`Could not copy automatically — select the snippet below.`)):H(`Clipboard unavailable — select and copy the snippet below.`)});let $=h.querySelector(`#studio-exp-pdf`);$.addEventListener(`click`,()=>{if(G(!1),!T||!E){H(`Compile cartridge before generating PDF.`,!0);return}let t=T,n=E;$.disabled=!0,$.textContent=`Building PDF…`,Promise.all([e(()=>import(`./cartridgeDocEngine-DoxR1XN_.js`),__vite__mapDeps([0,1,2,3,4,5,6])),e(()=>import(`./microPdfWriter-Cp7f9sY9.js`),[])]).then(([{buildCartridgeDocModelFromScene:e},{downloadLabSheetPdf:r}])=>{let{bytes:i,filename:a}=r(e(te(n),{id:t.id,title:t.title,stage:t.stage,category:`Lumina Studio`,format:v(t.kind),svgMarkup:t.svgText,astText:t.astText,sourceByteSize:n.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});H(`Downloaded ${a} (${(i/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{H(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{$.disabled=!1,$.textContent=`A4 PDF Handout`})}),h.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=q()?.id||j;e&&s(`media-player?preset=${encodeURIComponent(e)}`)}),h.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=q()?.id||j;e&&s(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let De=new MutationObserver(()=>{document.body.contains(h)||(Te(),window.removeEventListener(`message`,we),O!==null&&window.clearTimeout(O),De.disconnect())});return De.observe(document.body,{childList:!0,subtree:!0}),U(),J(),Z(),G(!1),h}export{y as renderStudioPage};