const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/cartridgeDocEngine-CmH28Ge7.js","assets/astBytecode-bkiAK8UV.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-C251ST24.js","assets/playerCatalog-cqtTFdb1.js","assets/operational-language-BkIeBa-F.js","assets/cartridgeIntegrity-B9wxnUm8.js"])))=>i.map(i=>d[i]);
import{C as e,E as t,_ as n,h as r,j as i,p as a,v as o}from"./boot-core-C251ST24.js";import{n as s}from"./index-BEkkw9FB.js";import{a as c,d as l,f as u,o as d,t as f,u as ee}from"./skillCartridgeCompilers-CMY-HZvT.js";import{n as te,r as ne}from"./astBytecode-bkiAK8UV.js";import{downloadAstbBinary as re}from"./localCartridgeBuilder-BsLtM4s8.js";import{n as ie,s as ae}from"./cartridge-vault-CzOZZFop.js";import{r as p}from"./skillTemplateRegistry-BZ4njZYk.js";var m=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`},{kind:`interactive-map`,label:`Interactive Atlas & BYO-SVG`,shortLabel:`Atlas / Map`,summary:`Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.`,useCase:`Geography atlases, anatomy, floorplans`}];function h(e){switch(e){case`interactive-map`:{let e=p(`interactive-map`).starterSpec;return JSON.parse(JSON.stringify(e))}case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function oe(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return h(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let c=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),u=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=c.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:u,words:e.length>=2?e:h(`crossword`).words}}if(t===`hotspot-diagram`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],a=(n.length>0?n:[`Point 1: Key diagram feature`,`Point 2: Secondary feature`]).slice(0,6).map((e,t)=>{let n=e.search(/[:—–-]\s+/),i=n>1?e.slice(0,n).trim():`Inspection Point ${t+1}`,a=n>1?e.slice(n+1).replace(/^[:—–-\s]+/,``).trim():e;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${t+1}`,x:r[t%r.length].x,y:r[t%r.length].y}});return{kind:`hotspot-diagram`,title:o,stage:u,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,customSvg:t,pins:a}}if(t===`scenario-quiz`){let e=c.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:u,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=(n.length>=2?n:[`Step 1`,`Step 2`,`Step 3`]).slice(0,6),a=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`];return{kind:`drag-order`,title:o,stage:u,subtitle:`Drag each step into the correct order`,instantCheck:!0,customSvg:t,zones:r.map((e,t)=>({id:`step-${t+1}`,label:`Step ${t+1}`,accept:`s${t+1}`,color:a[t%a.length]})),items:r.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=n.length>=2?n:[`Group A: Label 1`,`Group B: Label 2`],a=new Map;r.forEach((e,t)=>{let n=e.search(/[:—–-]\s+/);if(n>1){let t=e.slice(0,n).trim(),r=e.slice(n+1).replace(/^[:—–-\s]+/,``).trim();if(t&&r){let e=a.get(t)||[];e.push(r),a.set(t,e);return}}let r=t%2==0?`Group A`:`Group B`,i=a.get(r)||[];i.push(e),a.set(r,i)});let s=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`,`#f472b6`,`#facc15`],l=Array.from(a.entries()).slice(0,t?6:4),d=l.map(([e],t)=>({id:`zone-${t+1}`,label:e.slice(0,26),accept:`g${t+1}`,color:s[t%s.length]})),f=l.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:u,subtitle:t?`Drag each label onto the matching part of the diagram`:`Sort each card into its matching category`,instantCheck:!0,customSvg:t,zones:d,items:f.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=c.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:u,focusSound:``,pages:t}}if(t===`interactive-map`){if(i.includes(`<svg`)||i.includes(`<path`)||i.includes(`<polygon`))return{kind:`interactive-map`,title:o,stage:u,subtitle:`Compiled directly from your pasted Bring-Your-Own SVG.`,customSvg:i,regions:[]};let e=l(i);return e.length>=2?{kind:`interactive-map`,title:o,stage:u,subtitle:`Explore ${e.length} interactive regions, switch layers, or start Quiz Mode.`,regions:e,quizCount:Math.min(10,e.length)}:h(`interactive-map`)}let d=[],f=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(f.length>=2)f.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];d.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(c.length/4));for(let t=0;t<c.length&&d.length<6;t+=e){let n=c.slice(t,t+e);d.push({badge:`SLIDE ${d.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:u,slides:d.length>0?d:h(`slide-deck`).slides}}var g=`lumina_studio_drafts_v1`;function _(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function v(){try{let e=localStorage.getItem(g);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function se(e,t){let n=v().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(g,JSON.stringify(r))}catch{}return r}function ce(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}case`interactive-map`:{let t=e.regions[0];return t?`${e.title}. ${t.name}${t.capital?`, ${t.capital}`:``}. ${t.fact||``}`:e.title}}}function y(e){return e===`slide-deck`||e===`storybook`?`Slide`:`App`}function b(){let p=r(),g=document.createElement(`div`);g.className=`studio-page`;let b=new URLSearchParams(window.location.search).get(`template`),le=new Set(m.map(e=>e.kind)),x=b&&le.has(b)?b:`slide-deck`,S=new Map,C=h(x);S.set(x,C);let w=0,T=0,E=null,D=null,O=!1,k=null,A=!1,j=!1,M=null;ae().catch(()=>{}),g.innerHTML=`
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
            <button type="button" id="studio-btn-bsl" class="studio-btn studio-btn-ghost" aria-pressed="${String(o())}">
              ${o()?`BSL Signing: On`:`Test BSL Avatar`}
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
            src="${_(p)}player.html?preset=welcome&embed=1"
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
  `;let ue=g.querySelector(`#studio-template-tabs`),de=g.querySelector(`#studio-template-summary`),N=g.querySelector(`#studio-form-host`),fe=g.querySelector(`#studio-live-metrics`),pe=g.querySelector(`#studio-editor-stats`),me=g.querySelector(`#studio-size-readout`),P=g.querySelector(`#studio-status-line`),he=g.querySelector(`#studio-export-feedback`),F=g.querySelector(`#studio-draft-select`),I=g.querySelector(`#studio-player-iframe`),L=g.querySelector(`#studio-btn-bsl`),R=g.querySelector(`#studio-notes-panel`),z=g.querySelector(`#studio-btn-toggle-notes`),B=g.querySelector(`#studio-notes-input`),ge=g.querySelector(`#studio-embed-panel`),V=g.querySelector(`#studio-embed-code`);function H(e,t=!1){P.textContent=e,P.classList.toggle(`is-error`,t)}function U(e,t=!1){he.textContent=e,he.classList.toggle(`is-error`,t)}function _e(){let e=v();F.innerHTML=`<option value="">Saved Drafts (${e.length})</option>`+e.map(e=>`<option value="${_(e.id)}">${_(e.spec.title||e.id)} (${_(e.spec.kind)})</option>`).join(``)}function ve(){if(!E)return;let e=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${p}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,t=`${E.id}.astb`;V.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${t} on GitHub Pages, SharePoint, or LMS) -->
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
</iframe>`}function W(){E&&O&&I.contentWindow&&I.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:E.id,title:E.title,stage:E.stage,svgMarkup:E.svgText,astSource:E.astText},play:!0},`*`)}function G(e=!0){try{E=f(C),D=te(E.astText,{svgMarkup:E.svgText});let t=(D.byteLength/1024).toFixed(1),n=Math.max(99,100-D.byteLength/0x9600000*100).toFixed(2);fe.textContent=`${t} KB .astb · ${n}% smaller than 150 MB SCORM`,me.textContent=`${t} KB .astb`,pe.textContent=E.stats,H(``),ve(),e&&W()}catch(e){H(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function K(){k!==null&&window.clearTimeout(k),k=window.setTimeout(()=>{k=null,G(!0)},240)}function q(){if(G(!1),!E||!D)return null;let e=ie({title:E.title,category:`Lumina Studio`,stage:E.stage,desc:`${E.stats} — Authored in Lumina Studio`,type:y(E.kind),svgMarkup:E.svgText,astSource:E.astText});return M=e.id,se(e.id,C),_e(),{id:e.id,kb:(D.byteLength/1024).toFixed(1)}}function J(){ue.innerHTML=m.map(e=>{let t=e.kind===x;return`
        <button
          type="button"
          role="tab"
          aria-selected="${String(t)}"
          data-kind="${_(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${_(e.shortLabel)}
        </button>
      `}).join(``);let e=m.find(e=>e.kind===x);de.innerHTML=`
      <strong>${_(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${_(e.summary)}</span>
    `,ue.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&t!==x&&(S.set(x,C),x=t,C=S.get(t)||h(t),S.set(t,C),w=0,J(),Z(),G(!0))})})}function Y(e=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${_(C.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${_(C.stage)}" />
        </div>
        ${e}
      </div>
    `}function X(){let e=N.querySelector(`#studio-field-title`),t=N.querySelector(`#studio-field-stage`);e?.addEventListener(`input`,()=>{C.title=e.value,K()}),t?.addEventListener(`input`,()=>{C.stage=t.value,K()})}function ye(e){N.innerHTML=`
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
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${n}" value="${_(t.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${n}" value="${_(t.badge||``)}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${n}" value="${_(t.subtitle||``)}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${n}">${_((t.bullets||[]).join(`
`))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${n}" value="${_(t.callout||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${n}" value="${_(t.notes||``)}" />
              </div>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,K())})}),N.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=6||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),Z(),G(!0))}),N.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),r=n+Number(t.dataset.dir);if(r<0||r>=e.slides.length)return;let[i]=e.slides.splice(n,1);e.slides.splice(r,0,i),Z(),G(!0)})}),N.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),Z(),G(!0))})})}function be(e){w>=e.pins.length&&(w=Math.max(0,e.pins.length-1));let t=[{value:`machinery`,label:`Industrial Machinery / Control Panel`},{value:`safety`,label:`Safety & Hazard Inspection Zone`},{value:`architecture`,label:`System Architecture / Floorplan`},{value:`generic`,label:`Clean Neutral Schematic Grid`}],n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?u(e.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`studio-hot-preview-clip`,rx:8}):null,i=!!(r&&r.hasContent),a=i&&r?`Custom SVG loaded · viewBox ${r.viewBox.x} ${r.viewBox.y} ${r.viewBox.width} ${r.viewBox.height}${r.strippedUnsafeCount>0?` · ${r.strippedUnsafeCount} unsafe construct(s) stripped`:``} — click anywhere below to position pins directly on your diagram.`:`Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.`,o=e.pins.map((e,t)=>{let r=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:132+t%3*105,i=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:146+Math.floor(t/3)*140,a=Math.max(4,Math.min(96,(r-26)/430*100)),o=Math.max(6,Math.min(94,(i-72)/340*100));return`
          <button
            type="button"
            class="studio-pin-marker${t===w?` is-active`:``}"
            data-select-pin="${t}"
            style="left:${a.toFixed(1)}%; top:${o.toFixed(1)}%; background:${n[t%n.length]}; z-index:2;"
            title="Pin ${t+1}: ${_(e.label)} (${_(r)}, ${_(i)})"
          >${t+1}</button>
        `}).join(``),s=i&&r?`<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${r.clipDefSvg}</defs>${r.framedGroupSvg}</svg>`:``,c=`
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${i?`(Overridden by Custom SVG)`:``}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${i?`disabled`:``}>
          ${t.map(t=>`<option value="${_(t.value)}" ${e.motif===t.value?`selected`:``}>${_(t.label)}</option>`).join(``)}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${_(e.subtitle||``)}" />
      </div>
    `;N.innerHTML=`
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
          ${_(a)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${_(e.customSvg||``)}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${w+1} (${_(e.pins[w]?.label||``)})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${e.pins.length>=6?`disabled`:``}>
            + Add Pin (${e.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${s}
          ${i?``:`<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${w+1}</div>`}
          ${o}
        </div>
      </div>

      <div class="studio-item-list">
        ${e.pins.map((t,n)=>`
          <div class="studio-item-block${n===w?` is-selected`:``}" data-pin-card="${n}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${n}">
                Pin ${n+1} ${n===w?`· Selected on Canvas`:`· Select to Move`}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${_(t.x??200)} y:${_(t.y??200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${n}" ${e.pins.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${n}" value="${_(t.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${n}" value="${_(t.tag||``)}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${n}">${_(t.detail)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelector(`#studio-hotspot-motif`)?.addEventListener(`change`,t=>{e.motif=t.target.value,G(!0)}),N.querySelector(`#studio-hotspot-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),N.querySelector(`#studio-hotspot-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Z(),G(!0),H(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each pin.`)):H(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),N.querySelector(`#studio-hotspot-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),H(`Cleared custom SVG — reverted to schematic motif.`)}),N.querySelector(`#studio-hotspot-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)});let l=N.querySelector(`#studio-pin-canvas`);l?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-pin]`))return;let n=l.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.pins[w];a&&(a.x=Math.round(Math.max(50,Math.min(430,26+r*430))),a.y=Math.round(Math.max(94,Math.min(390,72+i*340))),Z(),G(!0))}),N.querySelectorAll(`[data-select-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{w=Number(e.dataset.selectPin),Z()})}),N.querySelectorAll(`[data-pin-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.pinField,i=e.pins[n];i&&(i[r]=t.value,K())})}),N.querySelector(`#studio-add-pin`)?.addEventListener(`click`,()=>{e.pins.length>=6||(e.pins.push({label:`Hotspot ${e.pins.length+1}`,tag:`CHECK`,detail:`Describe what the learner or inspector should check at this point.`,x:240,y:240}),w=e.pins.length-1,Z(),G(!0))}),N.querySelectorAll(`[data-del-pin]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pins.length<=1||(e.pins.splice(Number(t.dataset.delPin),1),w=Math.min(w,e.pins.length-1),Z(),G(!0))})})}function xe(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${_(e.subtitle||``)}" />
      </div>
    `;N.innerHTML=`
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
              <textarea class="studio-textarea" rows="2" data-q-situation="${n}">${_(t.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${t.options.map((e,t)=>`
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${n}" data-q-correct="${n}" data-opt-idx="${t}" ${e.correct?`checked`:``} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${n}" data-o="${t}" value="${_(e.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${n}" data-o="${t}" value="${_(e.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `).join(``)}
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),N.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,K())})}),N.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),G(!0)})}),N.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,K())})}),N.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=6||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),Z(),G(!0))}),N.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),Z(),G(!0))})})}function Se(e){let t=e.kind===`drag-order`;T>=e.zones.length&&(T=Math.max(0,e.zones.length-1));let n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=[{x:146,y:118},{x:400,y:118},{x:654,y:118},{x:146,y:232},{x:400,y:232},{x:654,y:232}],i=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?u(e.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`studio-drag-preview-clip`,rx:8}):null,a=!!(i&&i.hasContent),o=a?6:5,s=a&&i?`Custom SVG loaded · viewBox ${i.viewBox.x} ${i.viewBox.y} ${i.viewBox.width} ${i.viewBox.height}${i.strippedUnsafeCount>0?` · ${i.strippedUnsafeCount} unsafe construct(s) stripped`:``} — select a target zone and click on the diagram to position its drop box.`:`Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).`,c=a?e.zones.map((e,t)=>{let i=r[t%r.length],a=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:i.x,o=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:i.y,s=Math.max(6,Math.min(94,(a-18)/764*100)),c=Math.max(10,Math.min(90,(o-58)/240*100)),l=t===T,u=n[t%n.length],d=(e.color||``).trim(),f=/^#[0-9a-f]{3,8}$/i.test(d)||/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^[a-z]{3,20}$/i.test(d)?d:u;return`
              <button
                type="button"
                class="studio-pin-marker${l?` is-active`:``}"
                data-select-zone="${t}"
                style="left:${s.toFixed(1)}%; top:${c.toFixed(1)}%; background:${f}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${t+1}: ${_(e.label)} (${_(a)}, ${_(o)})"
              >${t+1}: ${_(e.label.slice(0,12))}</button>
            `}).join(``):``,l=a&&i?`
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${T+1} (${_(e.zones[T]?.label||``)})</span>
          <button type="button" id="studio-reset-zones" class="studio-mini-btn">Reset Positions</button>
        </div>
        <div id="studio-zone-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:764/240; min-height:132px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram to move the selected drop zone">
          <svg viewBox="18 58 764 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${i.clipDefSvg}</defs>${i.framedGroupSvg}</svg>
          ${c}
        </div>
      </div>
    `:``,d=`
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${_(e.subtitle||``)}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${e.instantCheck===!1?``:`checked`} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;N.innerHTML=`
      ${Y(d)}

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
          ${_(s)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${_(e.customSvg||``)}</textarea>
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
            ${a?`<button type="button" class="studio-mini-btn${n===T?` is-active`:``}" data-select-zone="${n}" title="Select target #${n+1} to place on canvas">${n+1}</button>`:``}
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${n}" value="${_(t.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${n}" value="${_(t.hint||``)}" placeholder="Optional hint" />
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
            <input class="studio-input" type="text" data-item-field="label" data-idx="${n}" value="${_(t.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${n}" aria-label="Target zone">
              ${e.zones.map(e=>`<option value="${_(e.accept)}" ${t.group===e.accept?`selected`:``}>→ ${_(e.label)}</option>`).join(``)}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${n}" ${e.items.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelector(`#studio-drag-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),N.querySelector(`#studio-drag-instant`)?.addEventListener(`change`,t=>{e.instantCheck=t.target.checked,G(!0)}),N.querySelector(`#studio-drag-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Z(),G(!0),H(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each drop zone.`)):H(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),N.querySelector(`#studio-drag-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),H(`Cleared custom SVG — reverted to standard buckets/slots.`)}),N.querySelector(`#studio-drag-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)});let f=N.querySelector(`#studio-zone-canvas`);f?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-zone]`))return;let n=f.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.zones[T];a&&(a.x=Math.round(Math.max(104,Math.min(692,18+r*764))),a.y=Math.round(Math.max(92,Math.min(264,58+i*240))),Z(),G(!0))}),N.querySelectorAll(`[data-select-zone]`).forEach(e=>{e.addEventListener(`click`,()=>{T=Number(e.dataset.selectZone),Z()})}),N.querySelector(`#studio-reset-zones`)?.addEventListener(`click`,()=>{e.zones.forEach(e=>{e.x=void 0,e.y=void 0}),Z(),G(!0),H(`Reset drop zone positions to default diagram grid.`)}),N.querySelectorAll(`[data-zone-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.zones[Number(t.dataset.idx)];n&&(t.dataset.zoneField===`label`?(n.label=t.value,N.querySelectorAll(`select[data-item-field="group"]`).forEach(e=>{Array.from(e.options).forEach(e=>{e.value===n.accept&&(e.textContent=`→ ${n.label}`)})})):n.hint=t.value,K())})}),N.querySelectorAll(`[data-item-field]`).forEach(t=>{let n=t.tagName===`SELECT`?`change`:`input`;t.addEventListener(n,()=>{let n=e.items[Number(t.dataset.idx)];n&&(t.dataset.itemField===`label`?n.label=t.value:n.group=t.value,K())})}),N.querySelector(`#studio-add-zone`)?.addEventListener(`click`,()=>{if(e.zones.length>=o)return;let r=e.zones.length+1;e.zones.push({id:`zone-${r}`,label:a?`Target ${r}`:t?`Step ${r}`:`Category ${r}`,accept:`g${r}`,color:n[(r-1)%n.length]}),T=e.zones.length-1,Z(),G(!0)}),N.querySelectorAll(`[data-del-zone]`).forEach(t=>{t.addEventListener(`click`,()=>{if(e.zones.length<=2)return;let n=e.zones.splice(Number(t.dataset.delZone),1)[0],r=e.zones[0]?.accept||`g1`;e.items.forEach(e=>{e.group===n.accept&&(e.group=r)}),T=Math.min(T,e.zones.length-1),Z(),G(!0)})}),N.querySelector(`#studio-add-item`)?.addEventListener(`click`,()=>{if(e.items.length>=8)return;let t=e.zones[e.items.length%e.zones.length];e.items.push({label:`New Card ${e.items.length+1}`,group:t?.accept||`g1`}),Z(),G(!0)}),N.querySelectorAll(`[data-del-item]`).forEach(t=>{t.addEventListener(`click`,()=>{e.items.length<=2||(e.items.splice(Number(t.dataset.delItem),1),Z(),G(!0))})})}function Ce(e){let t=c(e.words),n=Math.floor((324-(t.cols-1)*2)/Math.max(1,t.cols)),r=Math.floor((274-(t.rows-1)*2)/Math.max(1,t.rows)),i=Math.min(34,n,r),a=i<22,o=a?26:Math.max(22,i);N.innerHTML=`
      ${Y()}
      <div class="studio-item-block" style="margin-bottom:12px;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">⚡ Quick-Paste Any Scale (unbounded world • human-size camera)</span>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button type="button" class="studio-mini-btn" data-cw-preset="mini">Mini (5)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="std">Standard (10)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="giant">GCSE (18)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="term40">Term (40)</button>
          </div>
        </div>
        <textarea id="studio-cw-bulk" class="studio-textarea" rows="3" placeholder="Paste any number of WORD: Clue lines — small boards stay full view, large boards auto-focus with paged clues..."></textarea>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px;">
          <span style="font-size:0.74rem; color:#64748b;">World: ${t.cols}×${t.rows} • ${a?`Auto-Focus Camera (${o}px cells)`:`Full View (${o}px cells)`}${t.clues.length>10?` • ${Math.ceil(t.clues.length/10)} clue pages`:``}</span>
          <button type="button" id="studio-cw-apply-bulk" class="studio-btn studio-btn-ghost">Apply Pasted List</button>
        </div>
      </div>
      <div class="studio-section-head">
        <span>Crossword Vocabulary (${e.words.length} words)</span>
        <button type="button" id="studio-add-word" class="studio-btn studio-btn-ghost">
          + Add Word
        </button>
      </div>
      <div class="studio-compact-table">
        ${e.words.map((t,n)=>`
          <div class="studio-table-row studio-crossword-row">
            <input class="studio-input studio-mono-input" type="text" maxlength="48" data-cw-field="word" data-idx="${n}" value="${_(t.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${n}" value="${_(t.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${n}" ${e.words.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,X();let s=`PHOTOSYNTHESIS: Process plants use to turn sunlight into glucose
ELECTROMAGNET: Temporary magnet powered by an electric current
MITOCHONDRIA: Organelles where aerobic respiration releases energy
CHLOROPHYLL: Green pigment that absorbs light in leaves
CHROMOSOME: Coiled DNA strand carrying genetic instructions
EVAPORATION: Change of state from liquid to gas at the surface
CONDUCTION: Heat transfer through vibrating solid particles
REFRACTION: Bending of light when entering a denser medium
CATALYST: Substance that speeds a reaction without being used up
ELECTRON: Negatively charged particle orbiting a nucleus
ISOTOPE: Atoms of the same element with different neutron counts
VELOCITY: Speed in a given direction
MOMENTUM: Product of mass and velocity
DIFFUSION: Net movement of particles from high to low concentration
NEURONE: Specialised nerve cell transmitting electrical impulses
ANTIBODY: Protein made by white blood cells to target pathogens
POLYMER: Long chain molecule made of repeating monomers
ALLOY: Mixture of a metal with other elements for strength`,l={mini:`ATOM: Smallest unit of an element
CELL: Basic building block of life
MASS: Amount of matter in an object
WAVE: Transfers energy without transferring matter
ACID: Substance with a pH below 7`,std:`GRAVITY: Force pulling masses together
ENERGY: Capacity to do work (in Joules)
OSMOSIS: Diffusion of water across a membrane
NEUTRON: Neutral particle in an atomic nucleus
VOLTAGE: Electrical potential difference
ENZYME: Biological catalyst that speeds reactions
MAGNET: Object producing a magnetic field
CARBON: Element forming the backbone of organic life
FRICTION: Force opposing motion between surfaces
PLASMA: Liquid part of blood carrying cells`,giant:s,term40:[s,`CONDENSATION: Change of state from gas to liquid on cooling`,`PRECIPITATION: Water falling from clouds as rain, hail, or snow`,`TRANSPIRATION: Evaporation of water vapour through leaf stomata`,`RESPIRATION: Exothermic process releasing energy from glucose`,`FERMENTATION: Anaerobic respiration in yeast producing ethanol`,`DISTILLATION: Separating liquids using different boiling points`,`FILTRATION: Separating an insoluble solid from a liquid`,`NEUTRALISATION: Reaction between an acid and an alkali forming salt and water`,`OXIDATION: Chemical reaction involving the gain of oxygen or loss of electrons`,`REDUCTION: Chemical reaction involving the loss of oxygen or gain of electrons`,`CONVECTION: Heat transfer in fluids by rising warm currents`,`RADIATION: Energy transfer by infrared electromagnetic waves`,`AMPLITUDE: Maximum displacement of a wave from its rest position`,`FREQUENCY: Number of complete waves passing a point per second`,`WAVELENGTH: Distance between two matching points on adjacent waves`,`RESISTANCE: Opposition to electrical current measured in ohms`,`TRANSFORMER: Device that steps alternating voltage up or down`,`GENERATOR: Machine converting kinetic energy into electrical energy`,`ECOSYSTEM: Community of organisms interacting with their environment`,`BIODIVERSITY: Variety of different living species in a habitat`,`HOMEOSTASIS: Maintaining a stable internal body environment`,`MUTATION: Random change in the base sequence of DNA`].join(`
`)};N.querySelectorAll(`[data-cw-preset]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.dataset.cwPreset||`std`,r=d(l[n]||``);r.length>=2&&(e.words=r,Z(),G(!0))})}),N.querySelector(`#studio-cw-apply-bulk`)?.addEventListener(`click`,()=>{let t=N.querySelector(`#studio-cw-bulk`),n=d(t?.value||``);n.length<2||(e.words=n,Z(),G(!0))}),N.querySelectorAll(`[data-cw-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.words[Number(t.dataset.idx)];n&&(t.dataset.cwField===`word`?n.word=t.value.replace(/[^a-zA-Z]/g,``).toUpperCase():n.clue=t.value,K())})}),N.querySelector(`#studio-add-word`)?.addEventListener(`click`,()=>{e.words.push({word:`ENERGY`,clue:`Capacity to do work (measured in Joules)`}),Z(),G(!0)}),N.querySelectorAll(`[data-del-word]`).forEach(t=>{t.addEventListener(`click`,()=>{e.words.length<=2||(e.words.splice(Number(t.dataset.delWord),1),Z(),G(!0))})})}function we(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${_(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;N.innerHTML=`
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
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${n}" value="${_(t.heading||`Page ${n+1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${n}" value="${_(t.emoji||`📖`)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${n}">${_(t.text)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,K()}),N.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,K())})}),N.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=6||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),Z(),G(!0))}),N.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),Z(),G(!0))})})}function Te(e){let t=e.customSvg?ee(e.customSvg):null,n=t?t.regions.length>0?`Detected ${t.regions.length} clickable region${t.regions.length===1?``:`s`} · viewBox ${t.viewBox.x} ${t.viewBox.y} ${t.viewBox.width} ${t.viewBox.height}${t.strippedUnsafeCount>0?` · ${t.strippedUnsafeCount} unsafe construct(s) stripped`:``}`:`SVG loaded, but no clickable path/polygon/shape regions were detected yet.`:`Optional: upload or paste any SVG map/diagram (clean vector paths, polygons, or shapes). Unsafe scripts are automatically stripped.`,r=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${_(e.subtitle||``)}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${_(e.capitalLabel||`Capital`)}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${_(e.quizCount??Math.min(10,Math.max(3,e.regions.length)))}" />
      </div>
    `,i=e.regions.map(e=>[e.code,e.name,e.capital||``,e.group||``,e.fact||``,e.pop||``,e.area||``].filter((e,t)=>t<5||!!e).join(` | `)).join(`
`);N.innerHTML=`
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
          ${_(n)}
        </p>
        <textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — element IDs automatically match your region rows below.">${_(e.customSvg||``)}</textarea>
      </div>

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bulk CSV / Pipe Import</span>
          <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Rows</button>
        </div>
        <p style="font-size:0.76rem; color:#64748b; margin:0.2rem 0 0.45rem;">
          Format: <code>CODE | Name | Capital | Group | Fact | Metric 1 | Metric 2</code> or standard CSV with headers.
        </p>
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${_(i)}</textarea>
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
              <span class="studio-item-index">Region ${n+1} · ${_(t.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${n}" ${e.regions.length<=2?`disabled`:``}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${n}" value="${_(t.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${n}" value="${_(t.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${_(e.capitalLabel||`Capital`)}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${n}" value="${_(t.capital||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${n}" value="${_(t.group||``)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${n}" value="${_(t.fact||``)}" />
            </div>
          </div>
        `).join(``)}
      </div>
    `,X(),N.querySelector(`#studio-map-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,K()}),N.querySelector(`#studio-map-cap-label`)?.addEventListener(`input`,t=>{e.capitalLabel=t.target.value,K()}),N.querySelector(`#studio-map-quiz-count`)?.addEventListener(`input`,t=>{let n=Number(t.target.value);Number.isFinite(n)&&(e.quizCount=Math.max(2,Math.min(15,Math.round(n))),K())}),N.querySelector(`#studio-map-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;if(!/<svg[\s>]/i.test(t)){H(`Selected file does not contain valid <svg> markup.`,!0);return}e.customSvg=t;let i=ee(t);i.regions.length>0&&e.regions.length===0&&(e.regions=i.regions.map(e=>({code:e.code,svgId:e.id,name:e.name,group:`Region`,fact:`${e.name} region from custom SVG.`}))),Z(),G(!0),H(`Loaded SVG "${n.name}" (${i.regions.length} clickable region(s) detected).`)},r.readAsText(n)}),N.querySelector(`#studio-map-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Z(),G(!0),H(`Cleared custom SVG — reverted to built-in vector stage.`)}),N.querySelector(`#studio-map-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Z(),G(!0)}),N.querySelector(`#studio-map-apply-csv`)?.addEventListener(`click`,()=>{let t=N.querySelector(`#studio-map-csv-box`)?.value||``,n=l(t);if(n.length===0){H(`Could not parse any rows. Use "CODE | Name | Capital | Group | Fact" or CSV with headers.`,!0);return}let r=new Map;e.regions.forEach(e=>{e.path&&(r.set(e.code.toLowerCase(),e.path),e.svgId&&r.set(e.svgId.toLowerCase(),e.path))}),e.regions=n.map(e=>({...e,path:e.path||r.get(e.code.toLowerCase())||(e.svgId?r.get(e.svgId.toLowerCase()):void 0)})),Z(),G(!0),H(`Applied ${e.regions.length} map region(s) from table.`)}),N.querySelectorAll(`[data-reg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.regions[Number(t.dataset.idx)];if(!n)return;let r=t.dataset.regField;r===`code`?n.code=t.value.trim().toUpperCase().slice(0,12)||n.code:n[r]=t.value,K()})}),N.querySelector(`#studio-add-region`)?.addEventListener(`click`,()=>{if(e.regions.length>=60)return;let t=e.regions.length+1;e.regions.push({code:`R${t}`,name:`Region ${t}`,capital:`Key point`,group:`Group A`,fact:`Add a concise fact learners discover when clicking this region.`}),Z(),G(!0)}),N.querySelectorAll(`[data-del-region]`).forEach(t=>{t.addEventListener(`click`,()=>{e.regions.length<=2||(e.regions.splice(Number(t.dataset.delRegion),1),Z(),G(!0))})})}function Z(){switch(C.kind){case`slide-deck`:ye(C);break;case`hotspot-diagram`:be(C);break;case`scenario-quiz`:xe(C);break;case`drag-bucket`:case`drag-order`:Se(C);break;case`crossword`:Ce(C);break;case`storybook`:we(C);break;case`interactive-map`:Te(C)}}let Q=!1,Ee=e=>{e.source===I.contentWindow&&e.data&&typeof e.data==`object`&&(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`?(O=!0,Q||(Q=!0,W())):e.data.type===`CARTRIDGE_LOAD_ERROR`&&H(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0))};window.addEventListener(`message`,Ee),I.addEventListener(`load`,()=>{O=!0,window.setTimeout(()=>{Q||(Q=!0,W())},150)}),z.addEventListener(`click`,()=>{A=!A,R.hidden=!A,z.setAttribute(`aria-expanded`,String(A)),A&&B.focus()}),g.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{A=!1,R.hidden=!0,z.setAttribute(`aria-expanded`,`false`)}),g.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=B.value.trim();e?(C=oe(e,x,C.title,C.stage),S.set(x,C),w=0,A=!1,R.hidden=!0,z.setAttribute(`aria-expanded`,`false`),Z(),G(!0),H(`Filled form from plain notes (100% offline).`)):H(`Paste a few lines of notes first.`,!0)}),g.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{C=h(x),S.set(x,C),w=0,Z(),G(!0),H(`Loaded starter sample.`)}),F.addEventListener(`change`,()=>{let e=F.value;if(!e)return;let t=v().find(t=>t.id===e);t&&(x=t.spec.kind,C=JSON.parse(JSON.stringify(t.spec)),S.set(x,C),w=0,J(),Z(),G(!0),H(`Loaded draft "${C.title}".`))});let De=t(e=>{L.setAttribute(`aria-pressed`,String(e)),L.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,L.classList.toggle(`is-active-bsl`,e)});L.classList.toggle(`is-active-bsl`,o()),L.addEventListener(`click`,()=>{if(!o())e(!0);else{i();return}let t=ce(C),r=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{o()&&n({subtitle:t,isSpeaking:!0})},r),U(`Procedural BSL avatar active — signing your authored content live.`)}),g.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{G(!0),U(`Preview refreshed.`)});let Oe=()=>{let e=q();e?U(`Saved "${C.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):U(`Could not compile cartridge before saving.`,!0)};g.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,Oe),g.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,Oe),g.querySelector(`#studio-exp-astb`)?.addEventListener(`click`,()=>{G(!1),!E||!D?U(`Fix compile issues before exporting .astb.`,!0):(re(E.id,D),U(`Downloaded ${E.id}.astb (${(D.byteLength/1024).toFixed(1)} KB).`))}),g.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{!O||!I.contentWindow?U(`Waiting for live preview stage to finish loading…`,!0):(W(),window.setTimeout(()=>{I.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),U(`Generated standalone offline HTML applet for "${C.title}".`)},150))}),g.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{j=!j,ge.hidden=!j,j&&ve()}),g.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=V.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>U(`Copied embed snippet to clipboard.`)).catch(()=>U(`Could not copy automatically — select the snippet below.`)):U(`Clipboard unavailable — select and copy the snippet below.`)});let $=g.querySelector(`#studio-exp-pdf`);$.addEventListener(`click`,()=>{if(G(!1),!E||!D){U(`Compile cartridge before generating PDF.`,!0);return}let e=E,t=D;$.disabled=!0,$.textContent=`Building PDF…`,Promise.all([a(()=>import(`./cartridgeDocEngine-CmH28Ge7.js`),__vite__mapDeps([0,1,2,3,4,5,6])),a(()=>import(`./microPdfWriter-Cp7f9sY9.js`),[])]).then(([{buildCartridgeDocModelFromScene:n},{downloadLabSheetPdf:r}])=>{let{bytes:i,filename:a}=r(n(ne(t),{id:e.id,title:e.title,stage:e.stage,category:`Lumina Studio`,format:y(e.kind),svgMarkup:e.svgText,astText:e.astText,sourceByteSize:t.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});U(`Downloaded ${a} (${(i/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{U(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{$.disabled=!1,$.textContent=`A4 PDF Handout`})}),g.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=q()?.id||M;e&&s(`media-player?preset=${encodeURIComponent(e)}`)}),g.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=q()?.id||M;e&&s(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let ke=new MutationObserver(()=>{document.body.contains(g)||(De(),window.removeEventListener(`message`,Ee),k!==null&&window.clearTimeout(k),ke.disconnect())});return ke.observe(document.body,{childList:!0,subtree:!0}),_e(),J(),Z(),G(!1),g}export{b as renderStudioPage};