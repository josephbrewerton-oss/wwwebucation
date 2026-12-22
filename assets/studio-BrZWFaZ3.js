const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/cartridgeDocEngine-Bay5lg5B.js","assets/astBytecode-BGDEQLuX.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-BTFcKcgq.js","assets/playerCatalog-C8QmdM4X.js","assets/operational-language-CR4ayTHc.js","assets/cartridgeIntegrity-BrQdZlBo.js"])))=>i.map(i=>d[i]);
import{C as e,E as t,_ as n,h as r,j as i,p as a,v as o}from"./boot-core-BTFcKcgq.js";import{n as s}from"./index-S3bF4OTE.js";import{_ as c,a as l,f as u,g as d,h as ee,o as te,p as ne,t as re,u as ie,v as ae,y as oe}from"./skillCartridgeCompilers-CqL8booM.js";import{n as se,r as ce}from"./astBytecode-BGDEQLuX.js";import{downloadAstbBinary as le}from"./localCartridgeBuilder-BJztsQc1.js";import{n as ue,s as de}from"./cartridge-vault-C5gKV0ZG.js";import{r as et}from"./skillTemplateRegistry-BAf-kL6v.js";var tt=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`},{kind:`interactive-map`,label:`Interactive Atlas & BYO-SVG`,shortLabel:`Atlas / Map`,summary:`Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.`,useCase:`Geography atlases, anatomy, floorplans`}];function f(e){switch(e){case`interactive-map`:{let e=et(`interactive-map`).starterSpec;return JSON.parse(JSON.stringify(e))}case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function nt(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return f(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let c=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),l=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=c.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:l,words:e.length>=2?e:f(`crossword`).words}}if(t===`hotspot-diagram`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],a=(n.length>0?n:[`Point 1: Key diagram feature`,`Point 2: Secondary feature`]).slice(0,6).map((e,t)=>{let n=e.search(/[:—–-]\s+/),i=n>1?e.slice(0,n).trim():`Inspection Point ${t+1}`,a=n>1?e.slice(n+1).replace(/^[:—–-\s]+/,``).trim():e;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${t+1}`,x:r[t%r.length].x,y:r[t%r.length].y}});return{kind:`hotspot-diagram`,title:o,stage:l,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,customSvg:t,pins:a}}if(t===`scenario-quiz`){let e=c.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:l,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=(n.length>=2?n:[`Step 1`,`Step 2`,`Step 3`]).slice(0,6),a=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`];return{kind:`drag-order`,title:o,stage:l,subtitle:`Drag each step into the correct order`,instantCheck:!0,customSvg:t,zones:r.map((e,t)=>({id:`step-${t+1}`,label:`Step ${t+1}`,accept:`s${t+1}`,color:a[t%a.length]})),items:r.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=n.length>=2?n:[`Group A: Label 1`,`Group B: Label 2`],a=new Map;r.forEach((e,t)=>{let n=e.search(/[:—–-]\s+/);if(n>1){let t=e.slice(0,n).trim(),r=e.slice(n+1).replace(/^[:—–-\s]+/,``).trim();if(t&&r){let e=a.get(t)||[];e.push(r),a.set(t,e);return}}let r=t%2==0?`Group A`:`Group B`,i=a.get(r)||[];i.push(e),a.set(r,i)});let s=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`,`#f472b6`,`#facc15`],u=Array.from(a.entries()).slice(0,t?6:4),d=u.map(([e],t)=>({id:`zone-${t+1}`,label:e.slice(0,26),accept:`g${t+1}`,color:s[t%s.length]})),ee=u.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:l,subtitle:t?`Drag each label onto the matching part of the diagram`:`Sort each card into its matching category`,instantCheck:!0,customSvg:t,zones:d,items:ee.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=c.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:l,focusSound:``,pages:t}}if(t===`interactive-map`){if(i.includes(`<svg`)||i.includes(`<path`)||i.includes(`<polygon`))return{kind:`interactive-map`,title:o,stage:l,subtitle:`Compiled directly from your pasted Bring-Your-Own SVG.`,customSvg:i,regions:[]};let e=ae(i);return e.length>=2?{kind:`interactive-map`,title:o,stage:l,subtitle:`Explore ${e.length} interactive regions, switch layers, or start Quiz Mode.`,regions:e,quizCount:Math.min(10,e.length)}:f(`interactive-map`)}let u=[],d=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(d.length>=2)d.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];u.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(c.length/4));for(let t=0;t<c.length&&u.length<6;t+=e){let n=c.slice(t,t+e);u.push({badge:`SLIDE ${u.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:l,slides:u.length>0?u:f(`slide-deck`).slides}}var p=`lumina_studio_drafts_v1`;function m(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function rt(){try{let e=localStorage.getItem(p);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function it(e,t){let n=rt().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(p,JSON.stringify(r))}catch{}return r}function at(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}case`interactive-map`:{let t=e.regions[0];return t?`${e.title}. ${t.name}${t.capital?`, ${t.capital}`:``}. ${t.fact||``}`:e.title}}}function ot(e){return e===`slide-deck`||e===`storybook`?`Slide`:`App`}function st(){let et=r(),p=document.createElement(`div`);p.className=`studio-page`;let st=new URLSearchParams(window.location.search).get(`template`),ct=new Set(tt.map(e=>e.kind)),h=st&&ct.has(st)?st:`slide-deck`,g=new Map,_=f(h);g.set(h,_);let v=0,y=0,b=null,x=null,S=!1,lt=null,C=!1,w=!1,T=!1,ut=!1,E=!1,D=null,O=null,dt=`enrich`,en=!1,k=null,A=[],j=null,M=new Set,tn=null,nn=null,rn=null,N=null,an=``,P=`all`,on=null,F=new Set;de().catch(()=>{}),p.innerHTML=`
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
            <button type="button" id="studio-btn-toggle-nano" class="studio-btn studio-btn-nano" aria-expanded="false">
              Guide Me, Nano
            </button>
            <button type="button" id="studio-btn-toggle-shapes" class="studio-btn studio-btn-ghost" aria-expanded="false">
              Shared Shapes (19)
            </button>
            <button type="button" id="studio-btn-toggle-notes" class="studio-btn studio-btn-ghost" aria-expanded="false">
              Paste Plain Notes
            </button>
            <button type="button" id="studio-btn-sample" class="studio-btn studio-btn-ghost">
              Reset Sample
            </button>
          </div>
        </div>

        <div id="studio-shapes-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Shared Empty Vector Primitives (19 Shapes)</strong>
              <span class="studio-pane-hint" style="display:block;">Stamp crisp lab glassware, dials, planets, atoms, playing cards, coins &amp; UI shells in 1 line each (0 KB initial boot).</span>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" id="studio-shapes-clear" class="studio-mini-btn studio-mini-danger">Clear Shapes</button>
              <button type="button" id="studio-btn-close-shapes" class="studio-mini-btn">Close</button>
            </div>
          </div>
          <div id="studio-shapes-body"></div>
        </div>

        <div id="studio-nano-panel" class="studio-notes-panel studio-nano-panel" hidden>
          <div class="studio-nano-head">
            <div>
              <strong>Guide Me, Nano · On-Device Co-Author</strong>
              <span class="studio-pane-hint" style="display:block;">
                100% local Chrome Gemini Nano — suggests edits in small batches; nothing changes until you review and approve.
              </span>
            </div>
            <button type="button" id="studio-btn-close-nano" class="studio-mini-btn">Close</button>
          </div>

          <div id="studio-nano-hw-status" class="studio-nano-status" role="status" aria-live="polite">
            Checking on-device Gemini Nano availability…
          </div>

          <div class="studio-nano-modes" role="group" aria-label="Nano guidance mode">
            <button type="button" id="studio-nano-mode-enrich" class="studio-mini-btn is-active" aria-pressed="true">
              Fill &amp; Correct Current
            </button>
            <button type="button" id="studio-nano-mode-draft" class="studio-mini-btn" aria-pressed="false">
              Draft from Topic / Notes
            </button>
          </div>

          <label for="studio-nano-prompt" class="studio-label" id="studio-nano-prompt-label">
            Optional instructions or topic notes for Nano
          </label>
          <textarea id="studio-nano-prompt" class="studio-textarea" rows="3" placeholder="Optional guidance for Gemini Nano…"></textarea>

          <div class="studio-notes-actions studio-nano-actions">
            <button type="button" id="studio-nano-run" class="studio-btn studio-btn-primary">
              Ask Nano for Suggestions
            </button>
            <button type="button" id="studio-nano-stop" class="studio-btn studio-btn-ghost" hidden>
              Stop
            </button>
            <button type="button" id="studio-nano-recheck" class="studio-btn studio-btn-ghost" hidden>
              Re-check Nano
            </button>
            <span id="studio-nano-progress" class="studio-pane-hint" role="status" aria-live="polite"></span>
          </div>

          <div id="studio-nano-review" class="studio-nano-review" hidden></div>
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
            <button type="button" id="studio-btn-visual-stage" class="studio-btn studio-btn-primary" aria-pressed="false" title="Drag-and-drop shape & motion primitives directly on the live SVG stage">
              Visual Stage
            </button>
            <button type="button" id="studio-btn-motion-sandbox" class="studio-btn studio-btn-ghost" title="Load a ready-made :use-shape + :use-motion sandbox directly in Visual Stage">
              Motion Sandbox
            </button>
            <button type="button" id="studio-btn-ast-dock" class="studio-btn studio-btn-ghost" hidden title="Open Hybrid AST Editor & Nano Co-Pilot inside stage">
              AST &amp; Nano
            </button>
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
            src="${m(et)}player.html?preset=welcome&embed=1"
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
  `;let sn=p.querySelector(`#studio-template-tabs`),cn=p.querySelector(`#studio-template-summary`),I=p.querySelector(`#studio-form-host`),ln=p.querySelector(`#studio-live-metrics`),un=p.querySelector(`#studio-editor-stats`),dn=p.querySelector(`#studio-size-readout`),er=p.querySelector(`#studio-status-line`),tr=p.querySelector(`#studio-export-feedback`),nr=p.querySelector(`#studio-draft-select`),L=p.querySelector(`#studio-player-iframe`),rr=p.querySelector(`#studio-btn-bsl`),ir=p.querySelector(`#studio-notes-panel`),ar=p.querySelector(`#studio-btn-toggle-notes`),or=p.querySelector(`#studio-notes-input`),sr=p.querySelector(`#studio-nano-panel`),cr=p.querySelector(`#studio-btn-toggle-nano`),R=p.querySelector(`#studio-nano-hw-status`),lr=p.querySelector(`#studio-nano-mode-enrich`),ur=p.querySelector(`#studio-nano-mode-draft`),dr=p.querySelector(`#studio-nano-prompt-label`),ei=p.querySelector(`#studio-nano-prompt`),z=p.querySelector(`#studio-nano-run`),ti=p.querySelector(`#studio-nano-stop`),ni=p.querySelector(`#studio-nano-recheck`),B=p.querySelector(`#studio-nano-progress`),V=p.querySelector(`#studio-nano-review`),ri=p.querySelector(`#studio-shapes-panel`),H=p.querySelector(`#studio-btn-toggle-shapes`),U=p.querySelector(`#studio-shapes-body`),ii=p.querySelector(`#studio-embed-panel`),ai=p.querySelector(`#studio-embed-code`),oi=p.querySelector(`.studio-workspace`),si=p.querySelector(`#studio-btn-visual-stage`),ci=p.querySelector(`#studio-btn-motion-sandbox`),li=p.querySelector(`#studio-btn-ast-dock`);function ui(e,t=!0){E=!!e,oi.classList.toggle(`is-visual-stage`,E),si.setAttribute(`aria-pressed`,String(E)),si.textContent=E?`Exit Visual Stage`:`Visual Stage`,li.hidden=!E,t&&S&&L.contentWindow&&L.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:E},`*`)}function W(e){return e.kind!==`interactive-map`}function di(){return W(_)?(Array.isArray(_.shapes)||(_.shapes=[]),_.shapes):[]}function ea(){if(!W(_)){H.hidden=!0,T=!1,ri.hidden=!0,H.setAttribute(`aria-expanded`,`false`);return}H.hidden=!1;let e=Array.isArray(_.shapes)?_.shapes.length:0;H.textContent=e>0?`Shared Shapes (${e})`:`Shared Shapes (19)`}function G(){if(ea(),!W(_))return;let e=di(),t=u.map(e=>`
        <button type="button" class="studio-mini-btn" data-apply-kit="${m(e.id)}" title="${m(e.desc)}">
          + ${m(e.label)}
        </button>`).join(``),n=ie.map(e=>`
        <button type="button" class="studio-mini-btn" data-stamp-prim="${m(e.kind)}" title="${m(e.description)}" style="text-align:left;">
          ${m(e.icon)} ${m(e.label)}
        </button>`).join(``),r=e.length===0?`<p class="studio-pane-hint" style="margin:6px 0 0;">No custom shapes stamped yet. Click any kit or primitive above to add live vector components to this cartridge.</p>`:e.map((e,t)=>{let n=ne(e.kind),r=n.origin===`center`&&e.kind!==`arrow`,i=e.kind===`playing-card`?`<label class="studio-label" style="margin:0;">Rank<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="rank" data-sidx="${t}" value="${m(e.rank||`A`)}" /></label>
                     <label class="studio-label" style="margin:0;">Suit<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="2" data-shape-field="suit" data-sidx="${t}" value="${m(e.suit||`♥`)}" /></label>`:e.kind===`coin`||e.kind===`banknote`?`<label class="studio-label" style="margin:0;">Cur<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="currency" data-sidx="${t}" value="${m(e.currency||``)}" placeholder="£" /></label>
                       <label class="studio-label" style="margin:0;">Value<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="8" data-shape-field="value" data-sidx="${t}" value="${m(e.value||``)}" placeholder="10" /></label>`:`<label class="studio-label" style="margin:0; grid-column:span 2;">Label<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="32" data-shape-field="label" data-sidx="${t}" value="${m(e.label||``)}" placeholder="Optional label" /></label>`;return`
                <div class="studio-item-block" style="padding:8px 10px; margin-top:6px;">
                  <div class="studio-item-bar" style="margin-bottom:6px;">
                    <span class="studio-item-index">${m(n.icon)} ${m(n.label)} <code>#${m(e.id||`prim-${t+1}`)}</code></span>
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-del-shape="${t}">Remove</button>
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); gap:6px; align-items:end;">
                    <label class="studio-label" style="margin:0;">X<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="780" data-shape-num="x" data-sidx="${t}" value="${m(e.x??180)}" /></label>
                    <label class="studio-label" style="margin:0;">Y<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="460" data-shape-num="y" data-sidx="${t}" value="${m(e.y??180)}" /></label>
                    ${r?`<label class="studio-label" style="margin:0;">R<input class="studio-input" style="padding:4px 6px;" type="number" min="8" max="160" data-shape-num="r" data-sidx="${t}" value="${m(e.r??n.defaults.r??42)}" /></label>`:`<label class="studio-label" style="margin:0;">W<input class="studio-input" style="padding:4px 6px;" type="number" min="20" max="720" data-shape-num="w" data-sidx="${t}" value="${m(e.w??n.defaults.w??120)}" /></label>
                           <label class="studio-label" style="margin:0;">H<input class="studio-input" style="padding:4px 6px;" type="number" min="16" max="380" data-shape-num="h" data-sidx="${t}" value="${m(e.h??n.defaults.h??80)}" /></label>`}
                    <label class="studio-label" style="margin:0;">Stroke<input class="studio-input" style="padding:4px 6px;" type="text" data-shape-field="stroke" data-sidx="${t}" value="${m(e.stroke||`#38bdf8`)}" /></label>
                    ${i}
                  </div>
                </div>
              `}).join(``);U.innerHTML=`
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">1-Click Scientific &amp; Theme Kits</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">${t}</div>
      </div>
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">Stamp Individual Primitive (${ie.length})</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(126px, 1fr)); gap:5px;">${n}</div>
      </div>
      <div>
        <div class="studio-label" style="margin-bottom:2px;">Stamped on Stage (${e.length} / 12)</div>
        ${r}
      </div>
    `,U.querySelectorAll(`[data-apply-kit]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=u.find(t=>t.id===e.dataset.applyKit);t&&W(_)&&(_.shapes=t.shapes.map(e=>({...e})),G(),J(!0),K(`Stamped "${t.label}" kit (${t.shapes.length} shared primitives).`))})}),U.querySelectorAll(`[data-stamp-prim]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.stampPrim,n=di();if(n.length>=12){K(`Stage supports up to 12 custom stamped primitives.`,!0);return}let r=ne(t),i=n.length%5*18;n.push({...r.defaults,kind:t,id:`prim-${t}-${n.length+1}`,x:Math.min(700,(r.defaults.x??180)+i),y:Math.min(390,(r.defaults.y??180)+i)}),G(),J(!0),K(`Stamped "${r.label}" primitive onto stage.`)})}),U.querySelectorAll(`[data-del-shape]`).forEach(e=>{e.addEventListener(`click`,()=>{di().splice(Number(e.dataset.delShape),1),G(),J(!0)})}),U.querySelectorAll(`[data-shape-num]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=di()[Number(e.dataset.sidx)],n=e.dataset.shapeNum,r=Number(e.value);t&&Number.isFinite(r)&&(t[n]=r,Y())})}),U.querySelectorAll(`[data-shape-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=di()[Number(e.dataset.sidx)],n=e.dataset.shapeField;t&&(t[n]=e.value,Y())})})}function K(e,t=!1){er.textContent=e,er.classList.toggle(`is-error`,t)}function q(e,t=!1){tr.textContent=e,tr.classList.toggle(`is-error`,t)}function ta(){let e=rt();nr.innerHTML=`<option value="">Saved Drafts (${e.length})</option>`+e.map(e=>`<option value="${m(e.id)}">${m(e.spec.title||e.id)} (${m(e.spec.kind)})</option>`).join(``)}function na(){if(!b)return;let e=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${et}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,t=`${b.id}.astb`;ai.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${t} on GitHub Pages, SharePoint, or LMS) -->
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
</iframe>`}function ra(){b&&S&&L.contentWindow&&L.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:b.id,title:b.title,stage:b.stage,svgMarkup:b.svgText,astSource:b.astText},play:!0},`*`)}function ia(e,t,n){if(!b)return;b={...b,astText:e,svgText:t,...n?{stats:n}:{}},x=se(e,{svgMarkup:t});let r=(x.byteLength/1024).toFixed(1),i=Math.max(99,100-x.byteLength/0x9600000*100).toFixed(2);ln.textContent=`${r} KB .astb · ${i}% smaller than 150 MB SCORM`,dn.textContent=`${r} KB .astb`,un.textContent=b.stats,K(``),na()}function J(e=!0,t=!1){try{if(t&&tn&&b){ia(tn,nn||b.svgText),e&&ra();return}tn=null,nn=null,b=re(_),ia(b.astText,b.svgText),e&&ra()}catch(e){K(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function Y(){lt!==null&&window.clearTimeout(lt),lt=window.setTimeout(()=>{lt=null,J(!0)},240)}function aa(){if(J(!1,!0),!b||!x)return null;let e=ue({title:b.title,category:`Lumina Studio`,stage:b.stage,desc:`${b.stats} — Authored in Lumina Studio`,type:ot(b.kind),svgMarkup:b.svgText,astSource:b.astText});return rn=e.id,it(e.id,_),ta(),{id:e.id,kb:(x.byteLength/1024).toFixed(1)}}function oa(){sn.innerHTML=tt.map(e=>{let t=e.kind===h;return`
        <button
          type="button"
          role="tab"
          aria-selected="${String(t)}"
          data-kind="${m(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${m(e.shortLabel)}
        </button>
      `}).join(``);let e=tt.find(e=>e.kind===h);cn.innerHTML=`
      <strong>${m(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${m(e.summary)}</span>
    `,sn.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&t!==h&&(g.set(h,_),h=t,_=g.get(t)||f(t),g.set(t,_),v=0,$(),w&&io(),oa(),G(),Q(),J(!0))})})}function X(e=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${m(_.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${m(_.stage)}" />
        </div>
        ${e}
      </div>
    `}function Z(){let e=I.querySelector(`#studio-field-title`),t=I.querySelector(`#studio-field-stage`);e?.addEventListener(`input`,()=>{_.title=e.value,Y()}),t?.addEventListener(`input`,()=>{_.stage=t.value,Y()})}function sa(e){I.innerHTML=`
      ${X()}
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
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${n}" value="${m(t.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${n}" value="${m(t.badge||``)}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${n}" value="${m(t.subtitle||``)}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${n}">${m((t.bullets||[]).join(`
`))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${n}" value="${m(t.callout||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${n}" value="${m(t.notes||``)}" />
              </div>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Z(),I.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,Y())})}),I.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=6||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),Q(),J(!0))}),I.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),r=n+Number(t.dataset.dir);if(r<0||r>=e.slides.length)return;let[i]=e.slides.splice(n,1);e.slides.splice(r,0,i),Q(),J(!0)})}),I.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),Q(),J(!0))})})}function ca(e){v>=e.pins.length&&(v=Math.max(0,e.pins.length-1));let t=[{value:`machinery`,label:`Industrial Machinery / Control Panel (Primitives)`},{value:`chemistry`,label:`Chemistry Lab Bench (Beaker + Flask + Dial)`},{value:`astronomy`,label:`Astronomy & Atomic Physics (Planet + Atom + Star)`},{value:`finance`,label:`UK Money & Finance (Banknote + Coins + Card)`},{value:`card-game`,label:`Playing Cards & Probability Table`},{value:`safety`,label:`Safety & Hazard Inspection Zone`},{value:`architecture`,label:`System Architecture / Floorplan`},{value:`generic`,label:`Clean Neutral Schematic Grid (Primitives)`}],n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?oe(e.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`studio-hot-preview-clip`,rx:8}):null,i=!!(r&&r.hasContent),a=i&&r?`Custom SVG loaded · viewBox ${r.viewBox.x} ${r.viewBox.y} ${r.viewBox.width} ${r.viewBox.height}${r.strippedUnsafeCount>0?` · ${r.strippedUnsafeCount} unsafe construct(s) stripped`:``} — click anywhere below to position pins directly on your diagram.`:`Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.`,o=e.pins.map((e,t)=>{let r=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:132+t%3*105,i=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:146+Math.floor(t/3)*140,a=Math.max(4,Math.min(96,(r-26)/430*100)),o=Math.max(6,Math.min(94,(i-72)/340*100));return`
          <button
            type="button"
            class="studio-pin-marker${t===v?` is-active`:``}"
            data-select-pin="${t}"
            style="left:${a.toFixed(1)}%; top:${o.toFixed(1)}%; background:${n[t%n.length]}; z-index:2;"
            title="Pin ${t+1}: ${m(e.label)} (${m(r)}, ${m(i)})"
          >${t+1}</button>
        `}).join(``),s=i&&r?`<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${r.clipDefSvg}</defs>${r.framedGroupSvg}</svg>`:``,c=`
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${i?`(Overridden by Custom SVG)`:``}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${i?`disabled`:``}>
          ${t.map(t=>`<option value="${m(t.value)}" ${e.motif===t.value?`selected`:``}>${m(t.label)}</option>`).join(``)}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${m(e.subtitle||``)}" />
      </div>
    `;I.innerHTML=`
      ${X(c)}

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
          ${m(a)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${m(e.customSvg||``)}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${v+1} (${m(e.pins[v]?.label||``)})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${e.pins.length>=6?`disabled`:``}>
            + Add Pin (${e.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${s}
          ${i?``:`<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${v+1}</div>`}
          ${o}
        </div>
      </div>

      <div class="studio-item-list">
        ${e.pins.map((t,n)=>`
          <div class="studio-item-block${n===v?` is-selected`:``}" data-pin-card="${n}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${n}">
                Pin ${n+1} ${n===v?`· Selected on Canvas`:`· Select to Move`}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${m(t.x??200)} y:${m(t.y??200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${n}" ${e.pins.length<=1?`disabled`:``}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${n}" value="${m(t.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${n}" value="${m(t.tag||``)}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${n}">${m(t.detail)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Z(),I.querySelector(`#studio-hotspot-motif`)?.addEventListener(`change`,t=>{e.motif=t.target.value,J(!0)}),I.querySelector(`#studio-hotspot-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,Y()}),I.querySelector(`#studio-hotspot-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Q(),J(!0),K(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each pin.`)):K(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),I.querySelector(`#studio-hotspot-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Q(),J(!0),K(`Cleared custom SVG — reverted to schematic motif.`)}),I.querySelector(`#studio-hotspot-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Q(),J(!0)});let l=I.querySelector(`#studio-pin-canvas`);l?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-pin]`))return;let n=l.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.pins[v];a&&(a.x=Math.round(Math.max(50,Math.min(430,26+r*430))),a.y=Math.round(Math.max(94,Math.min(390,72+i*340))),Q(),J(!0))}),I.querySelectorAll(`[data-select-pin]`).forEach(e=>{e.addEventListener(`click`,()=>{v=Number(e.dataset.selectPin),Q()})}),I.querySelectorAll(`[data-pin-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.pinField,i=e.pins[n];i&&(i[r]=t.value,Y())})}),I.querySelector(`#studio-add-pin`)?.addEventListener(`click`,()=>{e.pins.length>=6||(e.pins.push({label:`Hotspot ${e.pins.length+1}`,tag:`CHECK`,detail:`Describe what the learner or inspector should check at this point.`,x:240,y:240}),v=e.pins.length-1,Q(),J(!0))}),I.querySelectorAll(`[data-del-pin]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pins.length<=1||(e.pins.splice(Number(t.dataset.delPin),1),v=Math.min(v,e.pins.length-1),Q(),J(!0))})})}function la(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${m(e.subtitle||``)}" />
      </div>
    `;I.innerHTML=`
      ${X(t)}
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
              <textarea class="studio-textarea" rows="2" data-q-situation="${n}">${m(t.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${t.options.map((e,t)=>`
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${n}" data-q-correct="${n}" data-opt-idx="${t}" ${e.correct?`checked`:``} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${n}" data-o="${t}" value="${m(e.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${n}" data-o="${t}" value="${m(e.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `).join(``)}
            </div>
          </div>
        `).join(``)}
      </div>
    `,Z(),I.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,Y()}),I.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,Y())})}),I.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),J(!0)})}),I.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,Y())})}),I.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=6||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),Q(),J(!0))}),I.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),Q(),J(!0))})})}function ua(e){let t=e.kind===`drag-order`;y>=e.zones.length&&(y=Math.max(0,e.zones.length-1));let n=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`],r=[{x:146,y:118},{x:400,y:118},{x:654,y:118},{x:146,y:232},{x:400,y:232},{x:654,y:232}],i=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?oe(e.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`studio-drag-preview-clip`,rx:8}):null,a=!!(i&&i.hasContent),o=a?6:5,s=a&&i?`Custom SVG loaded · viewBox ${i.viewBox.x} ${i.viewBox.y} ${i.viewBox.width} ${i.viewBox.height}${i.strippedUnsafeCount>0?` · ${i.strippedUnsafeCount} unsafe construct(s) stripped`:``} — select a target zone and click on the diagram to position its drop box.`:`Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).`,c=a?e.zones.map((e,t)=>{let i=r[t%r.length],a=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:i.x,o=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:i.y,s=Math.max(6,Math.min(94,(a-18)/764*100)),c=Math.max(10,Math.min(90,(o-58)/240*100)),l=t===y,u=n[t%n.length],d=(e.color||``).trim(),ee=/^#[0-9a-f]{3,8}$/i.test(d)||/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(d)||/^[a-z]{3,20}$/i.test(d)?d:u;return`
              <button
                type="button"
                class="studio-pin-marker${l?` is-active`:``}"
                data-select-zone="${t}"
                style="left:${s.toFixed(1)}%; top:${c.toFixed(1)}%; background:${ee}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${t+1}: ${m(e.label)} (${m(a)}, ${m(o)})"
              >${t+1}: ${m(e.label.slice(0,12))}</button>
            `}).join(``):``,l=a&&i?`
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${y+1} (${m(e.zones[y]?.label||``)})</span>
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
        <input id="studio-drag-sub" class="studio-input" type="text" value="${m(e.subtitle||``)}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${e.instantCheck===!1?``:`checked`} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;I.innerHTML=`
      ${X(u)}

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
          ${m(s)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${m(e.customSvg||``)}</textarea>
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
            ${a?`<button type="button" class="studio-mini-btn${n===y?` is-active`:``}" data-select-zone="${n}" title="Select target #${n+1} to place on canvas">${n+1}</button>`:``}
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${n}" value="${m(t.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${n}" value="${m(t.hint||``)}" placeholder="Optional hint" />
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
            <input class="studio-input" type="text" data-item-field="label" data-idx="${n}" value="${m(t.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${n}" aria-label="Target zone">
              ${e.zones.map(e=>`<option value="${m(e.accept)}" ${t.group===e.accept?`selected`:``}>→ ${m(e.label)}</option>`).join(``)}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${n}" ${e.items.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,Z(),I.querySelector(`#studio-drag-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,Y()}),I.querySelector(`#studio-drag-instant`)?.addEventListener(`change`,t=>{e.instantCheck=t.target.checked,J(!0)}),I.querySelector(`#studio-drag-svg-file`)?.addEventListener(`change`,t=>{let n=t.target.files?.[0];if(!n)return;let r=new FileReader;r.onload=()=>{let t=typeof r.result==`string`?r.result:``;/<svg[\s>]/i.test(t)?(e.customSvg=t,Q(),J(!0),K(`Loaded SVG diagram "${n.name}" — click on the preview canvas to position each drop zone.`)):K(`Selected file does not contain valid <svg> markup.`,!0)},r.readAsText(n)}),I.querySelector(`#studio-drag-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,Q(),J(!0),K(`Cleared custom SVG — reverted to standard buckets/slots.`)}),I.querySelector(`#studio-drag-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();e.customSvg=n&&/<svg[\s>]/i.test(n)?n:void 0,Q(),J(!0)});let d=I.querySelector(`#studio-zone-canvas`);d?.addEventListener(`click`,t=>{if(t.target.closest(`[data-select-zone]`))return;let n=d.getBoundingClientRect(),r=Math.max(0,Math.min(1,(t.clientX-n.left)/n.width)),i=Math.max(0,Math.min(1,(t.clientY-n.top)/n.height)),a=e.zones[y];a&&(a.x=Math.round(Math.max(104,Math.min(692,18+r*764))),a.y=Math.round(Math.max(92,Math.min(264,58+i*240))),Q(),J(!0))}),I.querySelectorAll(`[data-select-zone]`).forEach(e=>{e.addEventListener(`click`,()=>{y=Number(e.dataset.selectZone),Q()})}),I.querySelector(`#studio-reset-zones`)?.addEventListener(`click`,()=>{e.zones.forEach(e=>{e.x=void 0,e.y=void 0}),Q(),J(!0),K(`Reset drop zone positions to default diagram grid.`)}),I.querySelectorAll(`[data-zone-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.zones[Number(t.dataset.idx)];n&&(t.dataset.zoneField===`label`?(n.label=t.value,I.querySelectorAll(`select[data-item-field="group"]`).forEach(e=>{Array.from(e.options).forEach(e=>{e.value===n.accept&&(e.textContent=`→ ${n.label}`)})})):n.hint=t.value,Y())})}),I.querySelectorAll(`[data-item-field]`).forEach(t=>{let n=t.tagName===`SELECT`?`change`:`input`;t.addEventListener(n,()=>{let n=e.items[Number(t.dataset.idx)];n&&(t.dataset.itemField===`label`?n.label=t.value:n.group=t.value,Y())})}),I.querySelector(`#studio-add-zone`)?.addEventListener(`click`,()=>{if(e.zones.length>=o)return;let r=e.zones.length+1;e.zones.push({id:`zone-${r}`,label:a?`Target ${r}`:t?`Step ${r}`:`Category ${r}`,accept:`g${r}`,color:n[(r-1)%n.length]}),y=e.zones.length-1,Q(),J(!0)}),I.querySelectorAll(`[data-del-zone]`).forEach(t=>{t.addEventListener(`click`,()=>{if(e.zones.length<=2)return;let n=e.zones.splice(Number(t.dataset.delZone),1)[0],r=e.zones[0]?.accept||`g1`;e.items.forEach(e=>{e.group===n.accept&&(e.group=r)}),y=Math.min(y,e.zones.length-1),Q(),J(!0)})}),I.querySelector(`#studio-add-item`)?.addEventListener(`click`,()=>{if(e.items.length>=8)return;let t=e.zones[e.items.length%e.zones.length];e.items.push({label:`New Card ${e.items.length+1}`,group:t?.accept||`g1`}),Q(),J(!0)}),I.querySelectorAll(`[data-del-item]`).forEach(t=>{t.addEventListener(`click`,()=>{e.items.length<=2||(e.items.splice(Number(t.dataset.delItem),1),Q(),J(!0))})})}function da(e){let t=l(e.words),n=Math.floor((324-(t.cols-1)*2)/Math.max(1,t.cols)),r=Math.floor((274-(t.rows-1)*2)/Math.max(1,t.rows)),i=Math.min(34,n,r),a=i<22,o=a?26:Math.max(22,i);I.innerHTML=`
      ${X()}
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
            <input class="studio-input studio-mono-input" type="text" maxlength="48" data-cw-field="word" data-idx="${n}" value="${m(t.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${n}" value="${m(t.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${n}" ${e.words.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,Z();let s=`PHOTOSYNTHESIS: Process plants use to turn sunlight into glucose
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
ALLOY: Mixture of a metal with other elements for strength`,c={mini:`ATOM: Smallest unit of an element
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
`)};I.querySelectorAll(`[data-cw-preset]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=t.dataset.cwPreset||`std`,r=te(c[n]||``);r.length>=2&&(e.words=r,Q(),J(!0))})}),I.querySelector(`#studio-cw-apply-bulk`)?.addEventListener(`click`,()=>{let t=I.querySelector(`#studio-cw-bulk`),n=te(t?.value||``);n.length<2||(e.words=n,Q(),J(!0))}),I.querySelectorAll(`[data-cw-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.words[Number(t.dataset.idx)];n&&(t.dataset.cwField===`word`?n.word=t.value.replace(/[^a-zA-Z]/g,``).toUpperCase():n.clue=t.value,Y())})}),I.querySelector(`#studio-add-word`)?.addEventListener(`click`,()=>{e.words.push({word:`ENERGY`,clue:`Capacity to do work (measured in Joules)`}),Q(),J(!0)}),I.querySelectorAll(`[data-del-word]`).forEach(t=>{t.addEventListener(`click`,()=>{e.words.length<=2||(e.words.splice(Number(t.dataset.delWord),1),Q(),J(!0))})})}function eo(e){let t=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${m(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;I.innerHTML=`
      ${X(t)}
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
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${n}" value="${m(t.heading||`Page ${n+1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${n}" value="${m(t.emoji||`📖`)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${n}">${m(t.text)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,Z(),I.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,Y()}),I.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,Y())})}),I.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=6||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),Q(),J(!0))}),I.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),Q(),J(!0))})})}function to(e){let t=e.customSvg?d(e.customSvg):null,n=!!(e.customSvg&&t&&t.regions.length>0);n&&t&&e.regions.length!==t.regions.length&&!e.regions.some(e=>typeof e.shapeIndex==`number`)&&(e.regions=ee(e.customSvg,e.regions,{preserveMatching:!0}).regions);let r=new Map;t&&t.regions.forEach(e=>r.set(e.index,e));let i=(e,t)=>{let n=(e.name||``).trim();return!!(!n||n.length<=3||/^(?:Region|Path|Shape|Poly|Polygon|Rect|Circle|Ellipse)\s+\d+$/i.test(n)||t&&!t.hasSemanticLabel&&n.toLowerCase()===t.name.toLowerCase())},a=e.regions.filter(e=>!e.excluded),o=e.regions.length-a.length,s=n?e.regions.filter((e,t)=>{if(e.excluded)return!1;let n=r.get(e.shapeIndex??t);return!!(n&&n.areaPct<.05)}).length:0,l=n?e.regions.filter((e,t)=>{if(e.excluded)return!1;let n=r.get(e.shapeIndex??t);return!(!n||n.hasSemanticLabel)}).length:0,u=n?e.regions.filter((e,t)=>!e.excluded&&i(e,r.get(e.shapeIndex??t))).length:0,te=t?t.regions.length>0?`Read ${t.regions.length} SVG shape${t.regions.length===1?``:`s`} · ${a.length} active clickable${o>0?` · ${o} visual-only`:``} · viewBox ${t.viewBox.x} ${t.viewBox.y} ${t.viewBox.width} ${t.viewBox.height}${t.strippedUnsafeCount>0?` · ${t.strippedUnsafeCount} unsafe construct(s) stripped`:``}`:`SVG loaded, but no clickable path/polygon/shape regions were detected yet.`:`Optional: upload or paste any SVG map/diagram. Lumina will read every vector shape and list the detected points below for renaming and filtering.`,ne=`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${m(e.subtitle||``)}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${m(e.capitalLabel||`Capital`)}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${m(e.quizCount??Math.min(10,Math.max(2,a.length)))}" />
      </div>
    `,re=(e,t)=>e.filter(e=>!e.excluded).map(e=>[t&&e.svgId||e.code,e.name,e.capital||``,e.group||``,e.fact||``,e.pop||``,e.area||``].filter((e,t)=>t<5||!!e).join(` | `)).join(`
`),ie=re(e.regions,n),oe=e.customSvg?(new TextEncoder().encode(e.customSvg).length/1024).toFixed(1):`0`,se=n?`
      <div class="studio-item-block" style="margin-bottom:0.85rem; border-color:#bae6fd; background:#f8fafc;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">Detected SVG Points — Rename &amp; Filter (${a.length} active / ${e.regions.length} total)</span>
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${s>0?`<button type="button" id="studio-map-hide-tiny" class="studio-mini-btn" title="Make tiny shapes (<0.05% area) visual-only so islands and speckles stay drawn without cluttering quizzes">Hide tiny (${s})</button>`:``}
            ${l>0?`<button type="button" id="studio-map-hide-unnamed" class="studio-mini-btn" title="Keep only shapes with SVG IDs or labels clickable">Hide unnamed (${l})</button>`:``}
            ${o>0?`<button type="button" id="studio-map-include-all" class="studio-mini-btn">Include all</button>`:``}
          </div>
        </div>
        <p style="font-size:0.75rem; color:#475569; margin:0.2rem 0 0.55rem;">
          Click any shape on the Live Preview map to jump straight to its row below and rename it. Uncheck a shape to keep it drawn on the map as visual-only.
        </p>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:0.5rem;">
          <input id="studio-map-point-search" class="studio-input" type="search" value="${m(an)}" placeholder="Search SVG ID, code, or name…" style="flex:1; min-width:160px; padding:5px 9px; font-size:0.8rem;" />
          <div style="display:flex; gap:4px; flex-wrap:wrap;" role="group" aria-label="Filter SVG points">
            <button type="button" class="studio-mini-btn" data-map-filter="all" style="${P===`all`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">All (${e.regions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="active" style="${P===`active`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Active (${a.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="raw" style="${P===`raw`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Needs Rename (${u})</button>
            ${o>0?`<button type="button" class="studio-mini-btn" data-map-filter="excluded" style="${P===`excluded`?`background:#0284c7;color:#fff;border-color:#0284c7;`:``}">Visual-only (${o})</button>`:``}
          </div>
        </div>

        <div id="studio-map-points-list" style="max-height:430px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding:4px; border:1px solid #cbd5e1; border-radius:8px; background:#ffffff;">
          ${e.regions.map((t,n)=>{let a=r.get(t.shapeIndex??n),o=on===n,s=F.has(n),c=!t.excluded&&i(t,a),l=a?.fill||`#38bdf8`,u=t.svgId||a?.id||`shape-${n+1}`,d=a?`${a.areaPct<.01?`<0.01`:a.areaPct.toFixed(a.areaPct>=1?1:2)}%`:``;return`
              <div class="studio-svg-point-row" data-svg-row-idx="${n}" data-excluded="${t.excluded?`1`:`0`}" data-raw="${c?`1`:`0`}" data-search="${m(`${u} ${t.code} ${t.name} ${t.capital||``} ${t.group||``}`.toLowerCase())}" style="border:1px solid ${o?`#0284c7`:`#e2e8f0`}; background:${o?`#eff6ff`:t.excluded?`#f8fafc`:`#ffffff`}; border-radius:7px; padding:6px 8px; opacity:${t.excluded?`0.62`:`1`};">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <input type="checkbox" data-reg-toggle="${n}" ${t.excluded?``:`checked`} title="${t.excluded?`Visual-only (click to make clickable)`:`Clickable point (uncheck to make visual-only)`}" aria-label="Include ${m(t.name)} as clickable point" style="cursor:pointer; width:15px; height:15px; accent-color:#0284c7;" />
                  <span style="display:inline-flex; align-items:center; gap:4px; font-family:ui-monospace,monospace; font-size:0.72rem; font-weight:700; color:#334155; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; max-width:118px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="SVG ID: #${m(u)}${d?` · ${d} of map`:``}">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:2px; background:${m(l)}; border:1px solid rgba(15,23,42,0.25); flex-shrink:0;"></span>
                    #${m(u)}
                  </span>
                  ${d?`<span style="font-size:0.68rem; color:#64748b; font-family:ui-monospace,monospace; min-width:38px;">${m(d)}</span>`:``}
                  <input class="studio-input" type="text" data-reg-field="code" data-idx="${n}" value="${m(t.code)}" placeholder="Code" aria-label="Code for ${m(u)}" style="width:58px; padding:4px 6px; font-size:0.76rem; font-family:ui-monospace,monospace; text-transform:uppercase;" />
                  <input class="studio-input" type="text" data-reg-field="name" data-idx="${n}" value="${m(t.name)}" placeholder="Display name…" aria-label="Display name for ${m(u)}" style="flex:1.25; min-width:120px; padding:4px 8px; font-size:0.8rem; font-weight:600;" />
                  <input class="studio-input" type="text" data-reg-field="capital" data-idx="${n}" value="${m(t.capital||``)}" placeholder="${m(e.capitalLabel||`Capital / Key`)}" aria-label="${m(e.capitalLabel||`Capital`)} for ${m(u)}" style="flex:0.9; min-width:95px; padding:4px 8px; font-size:0.78rem;" />
                  <button type="button" class="studio-mini-btn" data-reg-expand="${n}" aria-expanded="${s?`true`:`false`}" title="Edit group, fact & metrics" style="padding:3px 7px; font-size:0.72rem;">${s?`▴`:`▾`}</button>
                </div>
                ${s?`
                <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1; display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">Group / Layer</label>
                    <input class="studio-input" type="text" data-reg-field="group" data-idx="${n}" value="${m(t.group||``)}" placeholder="e.g. North Africa" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">${m(e.popLabel||`Metric 1`)} / ${m(e.areaLabel||`Metric 2`)}</label>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
                      <input class="studio-input" type="text" data-reg-field="pop" data-idx="${n}" value="${m(t.pop||``)}" placeholder="${m(e.popLabel||`Pop`)}" style="padding:4px 6px; font-size:0.76rem;" />
                      <input class="studio-input" type="text" data-reg-field="area" data-idx="${n}" value="${m(t.area||``)}" placeholder="${m(e.areaLabel||`Area`)}" style="padding:4px 6px; font-size:0.76rem;" />
                    </div>
                  </div>
                  <div class="studio-field" style="margin:0; grid-column:span 2;">
                    <label class="studio-label" style="font-size:0.7rem;">Educational Fact</label>
                    <input class="studio-input" type="text" data-reg-field="fact" data-idx="${n}" value="${m(t.fact||``)}" placeholder="Concise fact learners discover when tapping this point…" style="padding:4px 7px; font-size:0.78rem;" />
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
          <textarea id="studio-map-csv-box" class="studio-textarea" rows="5">${m(ie)}</textarea>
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
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${m(ie)}</textarea>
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
              <span class="studio-item-index">Region ${n+1} · ${m(t.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${n}" ${e.regions.length<=2?`disabled`:``}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${n}" value="${m(t.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${n}" value="${m(t.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${m(e.capitalLabel||`Capital`)}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${n}" value="${m(t.capital||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${n}" value="${m(t.group||``)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${n}" value="${m(t.fact||``)}" />
            </div>
          </div>
        `).join(``)}
      </div>
      `;I.innerHTML=`
      ${X(ne)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-map-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${e.customSvg?`<button type="button" id="studio-map-svg-rescan" class="studio-mini-btn" title="Re-read shapes from the SVG while preserving your renames">Re-scan Points</button><button type="button" id="studio-map-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>`:``}
          </div>
        </div>
        <p style="font-size:0.78rem; color:${t&&t.regions.length>0?`#0f766e`:`#64748b`}; margin:0.25rem 0 0.5rem;">
          ${m(te)}
        </p>
        ${n?`<details style="margin-top:4px;">
                <summary style="cursor:pointer; font-size:0.76rem; color:#475569; font-weight:600;">View / Edit Raw SVG XML (${m(oe)} KB)</summary>
                <textarea id="studio-map-svg-raw" class="studio-textarea" rows="4" style="margin-top:6px;">${m(e.customSvg||``)}</textarea>
              </details>`:`<textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — Lumina will read the SVG and list every detected point for renaming.">${m(e.customSvg||``)}</textarea>`}
      </div>

      ${se}
    `,Z();let ce=(t,n,r)=>{!e.customSvg&&e.regions.length>0&&!N&&(N=e.regions.map(e=>({...e}))),e.customSvg=t;let i=ee(t,e.regions,{preserveMatching:n});if(i.regions.length>0&&(e.regions=i.regions,!n)){an=``,P=`all`,on=null,F.clear();let t=i.regions.filter(e=>!e.excluded).length;e.quizCount=Math.max(2,Math.min(15,Math.min(10,t||2)))}Q(),J(!0),K(`Read ${i.regions.length} SVG point(s) from ${r} — rename any point below or click shapes on the live preview.`)},le=()=>{let e=an.trim().toLowerCase();I.querySelectorAll(`.studio-svg-point-row`).forEach(t=>{let n=t.dataset.excluded===`1`,r=t.dataset.raw===`1`,i=t.dataset.search||``,a=!0;(P===`active`&&n||P===`excluded`&&!n||P===`raw`&&!r)&&(a=!1),a&&e&&!i.includes(e)&&(a=!1),t.hidden=!a})};n&&le(),I.querySelector(`#studio-map-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,Y()}),I.querySelector(`#studio-map-cap-label`)?.addEventListener(`input`,t=>{e.capitalLabel=t.target.value,Y()}),I.querySelector(`#studio-map-quiz-count`)?.addEventListener(`input`,t=>{let n=Number(t.target.value);Number.isFinite(n)&&(e.quizCount=Math.max(2,Math.min(15,Math.round(n))),Y())}),I.querySelector(`#studio-map-svg-file`)?.addEventListener(`change`,e=>{let t=e.target.files?.[0];if(!t)return;let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;/<svg[\s>]/i.test(e)?ce(e,!1,`"${t.name}"`):K(`Selected file does not contain valid <svg> markup.`,!0)},n.readAsText(t)}),I.querySelector(`#studio-map-svg-rescan`)?.addEventListener(`click`,()=>{e.customSvg&&ce(e.customSvg,!0,`current SVG`)}),I.querySelector(`#studio-map-svg-clear`)?.addEventListener(`click`,()=>{e.customSvg=void 0,N&&N.length>0&&(e.regions=N.map(e=>({...e})),N=null),on=null,F.clear(),Q(),J(!0),K(`Cleared custom SVG — reverted to built-in vector stage.`)}),I.querySelector(`#studio-map-svg-raw`)?.addEventListener(`change`,t=>{let n=t.target.value.trim();if(n&&/<svg[\s>]/i.test(n)){let t=!!(e.customSvg&&e.regions.some(e=>typeof e.shapeIndex==`number`));ce(n,t,`pasted SVG`)}else e.customSvg=void 0,N&&N.length>0&&(e.regions=N.map(e=>({...e})),N=null),Q(),J(!0)}),I.querySelector(`#studio-map-point-search`)?.addEventListener(`input`,e=>{an=e.target.value,le()}),I.querySelectorAll(`[data-map-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{P=e.dataset.mapFilter||`all`,Q()})}),I.querySelector(`#studio-map-hide-tiny`)?.addEventListener(`click`,()=>{let t=0;e.regions.forEach((e,n)=>{if(e.excluded)return;let i=r.get(e.shapeIndex??n);i&&i.areaPct<.05&&(e.excluded=!0,t++)}),Q(),J(!0),K(`Set ${t} tiny shape(s) (<0.05% area) to visual-only.`)}),I.querySelector(`#studio-map-hide-unnamed`)?.addEventListener(`click`,()=>{let t=0;e.regions.forEach((e,n)=>{if(e.excluded)return;let i=r.get(e.shapeIndex??n);i&&!i.hasSemanticLabel&&(e.excluded=!0,t++)}),Q(),J(!0),K(`Set ${t} unnamed shape(s) to visual-only.`)}),I.querySelector(`#studio-map-include-all`)?.addEventListener(`click`,()=>{e.regions.forEach(e=>{e.excluded=!1}),Q(),J(!0),K(`Included all ${e.regions.length} SVG point(s) as clickable regions.`)}),I.querySelectorAll(`[data-reg-toggle]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.regToggle),r=e.regions[n];r&&(r.excluded=!t.checked,Q(),J(!0))})}),I.querySelectorAll(`[data-reg-expand]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.regExpand);F.has(t)?F.delete(t):F.add(t),Q()})}),I.querySelector(`#studio-map-sync-csv`)?.addEventListener(`click`,()=>{let t=I.querySelector(`#studio-map-csv-box`);t&&(t.value=re(e.regions,n),K(`Refreshed CSV table from current SVG points.`))}),I.querySelector(`#studio-map-apply-csv`)?.addEventListener(`click`,()=>{let t=I.querySelector(`#studio-map-csv-box`)?.value||``,r=ae(t);if(r.length===0){K(`Could not parse any rows. Use "ID | Name | Capital | Group | Fact" or CSV with headers.`,!0);return}if(n){let t=c(e.regions,r);e.regions=t.regions,Q(),J(!0),K(`Renamed ${t.matchedCount} detected SVG point(s) from table${t.unmatchedCount>0?` (${t.unmatchedCount} row(s) had no matching SVG ID)`:``}.`);return}let i=new Map;e.regions.forEach(e=>{e.path&&(i.set(e.code.toLowerCase(),e.path),e.svgId&&i.set(e.svgId.toLowerCase(),e.path))}),e.regions=r.map(e=>({...e,path:e.path||i.get(e.code.toLowerCase())||(e.svgId?i.get(e.svgId.toLowerCase()):void 0)})),Q(),J(!0),K(`Applied ${e.regions.length} map region(s) from table.`)}),I.querySelectorAll(`[data-reg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=e.regions[n];if(!r)return;let i=t.dataset.regField;i===`code`?r.code=t.value.trim().toUpperCase().slice(0,12)||r.code:r[i]=t.value;let a=t.closest(`.studio-svg-point-row`);a&&(a.dataset.search=`${r.svgId||``} ${r.code} ${r.name} ${r.capital||``} ${r.group||``}`.toLowerCase()),Y()})}),I.querySelector(`#studio-add-region`)?.addEventListener(`click`,()=>{if(e.regions.length>=60)return;let t=e.regions.length+1;e.regions.push({code:`R${t}`,name:`Region ${t}`,capital:`Key point`,group:`Group A`,fact:`Add a concise fact learners discover when clicking this region.`}),Q(),J(!0)}),I.querySelectorAll(`[data-del-region]`).forEach(t=>{t.addEventListener(`click`,()=>{e.regions.length<=2||(e.regions.splice(Number(t.dataset.delRegion),1),Q(),J(!0))})})}function Q(){switch(_.kind){case`slide-deck`:sa(_);break;case`hotspot-diagram`:ca(_);break;case`scenario-quiz`:la(_);break;case`drag-bucket`:case`drag-order`:ua(_);break;case`crossword`:da(_);break;case`storybook`:eo(_);break;case`interactive-map`:to(_)}}let no=!1,ro=e=>{if(e.source===L.contentWindow&&e.data&&typeof e.data==`object`){if(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`)S=!0,no||(no=!0,ra()),E&&L.contentWindow&&L.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`);else if(e.data.type===`VISUAL_STAGE_MODE_CHANGED`)ui(!!e.data.enabled,!1);else if(e.data.type===`STUDIO_STAGE_SYNC`&&typeof e.data.astText==`string`){let t=e.data.astText;tn=t,typeof e.data.svgText==`string`&&e.data.svgText.trim()&&(nn=e.data.svgText),Array.isArray(e.data.shapes)&&W(_)&&(_.shapes=e.data.shapes.map(e=>({...e})),ea(),T&&G());let n=Array.isArray(e.data.motions)?e.data.motions.length:0,r=Array.isArray(e.data.shapes)?e.data.shapes.length:0;try{ia(t,nn||(b?b.svgText:``),`Visual Stage synced · ${r} shape(s), ${n} motion(s)`)}catch(e){K(`Visual Stage sync issue: ${e?.message||`Check AST syntax`}`,!0)}}else if(e.data.type===`MAP_REGION_SELECTED`&&_.kind===`interactive-map`&&_.customSvg){let t=String(e.data.id||``).trim().toLowerCase(),n=String(e.data.code||``).trim().toLowerCase(),r=_.regions.findIndex(e=>t&&e.svgId&&e.svgId.toLowerCase()===t||n&&e.code.toLowerCase()===n);if(r>=0){on=r;let e=I.querySelector(`.studio-svg-point-row[data-svg-row-idx="${r}"]`);if(e){if(e.hidden){an=``,P=`all`;let e=I.querySelector(`#studio-map-point-search`);e&&(e.value=``),I.querySelectorAll(`.studio-svg-point-row`).forEach(e=>{e.hidden=!1})}I.querySelectorAll(`.studio-svg-point-row`).forEach(e=>{let t=Number(e.dataset.svgRowIdx)===r,n=e.dataset.excluded===`1`;e.style.borderColor=t?`#0284c7`:`#e2e8f0`,e.style.background=t?`#eff6ff`:n?`#f8fafc`:`#ffffff`}),requestAnimationFrame(()=>{e.scrollIntoView({behavior:`smooth`,block:`nearest`});let t=e.querySelector(`[data-reg-field="name"]`);t&&(t.focus(),t.select())})}let t=_.regions[r];K(`Selected SVG point #${t.svgId||t.code} — type a new name in the highlighted row.`)}}else e.data.type===`CARTRIDGE_LOAD_ERROR`&&K(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0)}};window.addEventListener(`message`,ro),si.addEventListener(`click`,()=>{ui(!E,!0)}),ci.addEventListener(`click`,()=>{let e=`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="480" fill="#0b1120" />
  <rect x="44" y="54" width="712" height="372" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />
  <text x="64" y="84" fill="#38bdf8" font-size="13" font-weight="800" font-family="system-ui, sans-serif">LUMINA VISUAL MOTION SANDBOX</text>
  <text x="64" y="102" fill="#94a3b8" font-size="11" font-family="system-ui, sans-serif">Drag shapes or motion gizmos directly on stage — edits compile live to .astb</text>
  <circle cx="240" cy="255" r="88" fill="none" stroke="#1e293b" stroke-dasharray="4 4" />
  <line x1="430" y1="180" x2="690" y2="180" stroke="#1e293b" stroke-dasharray="4 4" />
  <rect x="430" y="250" width="260" height="140" rx="8" fill="none" stroke="#1e293b" stroke-dasharray="4 4" />
</svg>`,t=`(:scene :id "visual-motion-sandbox" :type "Sim" :title "Visual Motion Sandbox" :stage "LUMINA VISUAL STUDIO" :duration 10.0
  (:keyframes (
    (:t 0.00 :title "Stage Primitives" :rule "Drag any shape or gizmo handle on stage to edit live AST")
    (:t 0.50 :title "Zero-GC Motions" :rule "Orbit, patrol, oscillate, and bounce-bounds run in Float32Array SoA memory")
  ))
  (:shapes (
    (:use-shape "star" :id "sandbox-star" :x 240 :y 255 :r 30 :points 6 :fill "#f59e0b" :stroke "#fde047")
    (:use-shape "planet" :id "sandbox-planet" :x 328 :y 255 :r 18 :fill "#0ea5e9" :stroke "#7dd3fc")
    (:use-shape "arrow" :id "sandbox-patrol" :x 430 :y 180 :w 56 :h 22 :fill "#10b981" :stroke "#6ee7b7")
    (:use-shape "hexagon" :id "sandbox-bouncer" :x 520 :y 310 :r 20 :fill "#8b5cf6" :stroke "#c4b5fd")
    (:use-shape "pill" :id "sandbox-badge" :x 515 :y 90 :w 176 :h 28 :fill "#1e293b" :stroke "#38bdf8" :label "ZERO-GC MOTION")
  ))
  (:motions (
    (:use-motion "orbit" :id "m-orbit" :target "#sandbox-planet" :cx 240 :cy 255 :rx 88 :ry 88 :speed 72)
    (:use-motion "patrol" :id "m-patrol" :target "#sandbox-patrol" :x1 430 :y1 180 :x2 670 :y2 180 :speed 140 :ping-pong true :ease "inOutSine")
    (:use-motion "bounce-bounds" :id "m-bounce" :target "#sandbox-bouncer" :x 520 :y 310 :vx 135 :vy 95 :min-x 452 :max-x 668 :min-y 272 :max-y 368 :radius 20 :restitution 1)
    (:use-motion "oscillate" :id "m-badge" :target "#sandbox-badge" :cx 515 :cy 90 :amp-x 0 :amp-y 5 :freq 0.6 :ease "inOutSine")
  ))
)`;tn=t,nn=e,b&&={...b,id:`visual-motion-sandbox`,title:`Visual Motion Sandbox`,stage:`LUMINA VISUAL STUDIO`},ia(t,e,`Visual Motion Sandbox · 5 shapes, 4 motions`),ra(),ui(!0,!1),window.setTimeout(()=>{S&&L.contentWindow&&L.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`)},120),q(`Loaded Visual Motion Sandbox (5 :use-shape primitives + 4 zero-GC :use-motion behaviours).`)}),li.addEventListener(`click`,()=>{S&&L.contentWindow&&L.contentWindow.postMessage({type:`OPEN_STUDIO`,tab:`ast`},`*`)}),L.addEventListener(`load`,()=>{S=!0,window.setTimeout(()=>{no||(no=!0,ra())},150)}),H.addEventListener(`click`,()=>{T=!T,ri.hidden=!T,H.setAttribute(`aria-expanded`,String(T)),T&&G()}),p.querySelector(`#studio-btn-close-shapes`)?.addEventListener(`click`,()=>{T=!1,ri.hidden=!0,H.setAttribute(`aria-expanded`,`false`)}),p.querySelector(`#studio-shapes-clear`)?.addEventListener(`click`,()=>{W(_)&&(_.shapes=[],G(),J(!0),K(`Cleared stamped shapes from stage.`))});function $(){k&&=(k.abort(),null),en=!1,A=[],j=null,M.clear(),ti.hidden=!0,z.disabled=!(!O||O.available),z.textContent=`Ask Nano for Suggestions`,B.textContent=``,V.hidden=!0,V.innerHTML=``}function io(){if(!D)return;let e=D.getNanoGuideTemplateHint(h);lr.textContent=e.enrichLabel,ur.textContent=e.draftLabel;let t=dt===`draft`;lr.classList.toggle(`is-active`,!t),ur.classList.toggle(`is-active`,t),lr.setAttribute(`aria-pressed`,String(!t)),ur.setAttribute(`aria-pressed`,String(t)),dr.textContent=t?`Topic or rough notes to draft from (you approve every item before applying)`:`Optional instructions for Nano (leave blank to auto-fill missing fields & fix errors)`,ei.placeholder=t?e.draftPlaceholder:e.enrichPlaceholder}function ao(){O&&(R.className=`studio-nano-status ${O.available?`is-ready`:`is-eco`}`,O.available?(R.innerHTML=`<span>${m(O.message)}</span>`,ni.hidden=!0,z.disabled=en):(R.innerHTML=`
        <span>${m(O.message)}</span>
        <button type="button" class="studio-mini-btn" id="studio-nano-open-settings">Open AI Settings</button>
      `,R.querySelector(`#studio-nano-open-settings`)?.addEventListener(`click`,()=>{s(`settings`)}),ni.hidden=!1,z.disabled=!0))}function oo(){if(!j){V.hidden=!0,V.innerHTML=``;return}let e=A.length,t=A.filter(e=>M.has(e.id)).length,n=j.warnings.length?`<div class="studio-nano-warnings">${j.warnings.map(e=>`<div>${m(e)}</div>`).join(``)}</div>`:``;if(e===0){V.hidden=!1,V.innerHTML=`
        ${n}
        <div class="studio-nano-review-head">
          <span>${m(j.summary)}</span>
          <button type="button" class="studio-mini-btn" id="studio-nano-discard">Dismiss</button>
        </div>
      `,V.querySelector(`#studio-nano-discard`)?.addEventListener(`click`,$);return}let r=A.map(e=>{let t=M.has(e.id),n=e.diffs.map(e=>`
              <div class="studio-nano-diff-row">
                <span class="studio-nano-diff-label">${m(e.label)}</span>
                <span class="studio-nano-diff-before">${m(e.before)}</span>
                <span aria-hidden="true">→</span>
                <span class="studio-nano-diff-after">${m(e.after)}</span>
              </div>`).join(``);return`
          <label class="studio-nano-card ${t?`is-checked`:``}">
            <input type="checkbox" class="studio-nano-check" data-prop-id="${m(e.id)}" ${t?`checked`:``} />
            <div class="studio-nano-card-body">
              <div class="studio-nano-card-top">
                <span class="studio-nano-badge">${m(e.badge)}</span>
                <strong>${m(e.title)}</strong>
                ${e.reason?`<span class="studio-pane-hint">· ${m(e.reason)}</span>`:``}
              </div>
              <div class="studio-nano-diffs">${n}</div>
            </div>
          </label>
        `}).join(``);V.hidden=!1,V.innerHTML=`
      ${n}
      <div class="studio-nano-review-head">
        <div>
          <strong>Staged Suggestions (${t}/${e} selected)</strong>
          <span class="studio-pane-hint" style="display:block;">${m(j.summary)}</span>
        </div>
        <div class="studio-nano-review-actions">
          <button type="button" class="studio-mini-btn" id="studio-nano-select-all">Select All</button>
          <button type="button" class="studio-mini-btn" id="studio-nano-clear-all">Clear</button>
          <button type="button" class="studio-btn studio-btn-primary" id="studio-nano-apply" ${t===0?`disabled`:``}>
            Apply Approved (${t})
          </button>
          <button type="button" class="studio-mini-btn studio-mini-danger" id="studio-nano-discard">Discard</button>
        </div>
      </div>
      <div class="studio-nano-list">${r}</div>
    `,V.querySelectorAll(`.studio-nano-check`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.propId||``;t&&(e.checked?M.add(t):M.delete(t),oo())})}),V.querySelector(`#studio-nano-select-all`)?.addEventListener(`click`,()=>{A.forEach(e=>M.add(e.id)),oo()}),V.querySelector(`#studio-nano-clear-all`)?.addEventListener(`click`,()=>{M.clear(),oo()}),V.querySelector(`#studio-nano-discard`)?.addEventListener(`click`,()=>{$(),K(`Discarded staged Nano suggestions — cartridge unchanged.`)}),V.querySelector(`#studio-nano-apply`)?.addEventListener(`click`,()=>{if(!D||M.size===0)return;let{nextSpec:e,appliedCount:t}=D.applyStudioNanoProposals(_,A,M,{replaceExistingOnDraft:j?.mode===`draft`});t!==0&&(_=e,g.set(h,_),v=0,$(),G(),Q(),J(!0),K(`Applied ${t} human-approved Nano suggestion${t===1?``:`s`} — compiled live.`))})}async function so(e=!1){D||=(R.textContent=`Loading Guide Me, Nano module…`,await a(()=>import(`./studioNanoGuide-DFfuO1eW.js`),[])),io(),(!O||e)&&(R.textContent=`Checking on-device Gemini Nano availability…`,O=await D.checkStudioNanoAvailability()),ao()}cr.addEventListener(`click`,()=>{w=!w,sr.hidden=!w,cr.setAttribute(`aria-expanded`,String(w)),w&&so(!1)}),p.querySelector(`#studio-btn-close-nano`)?.addEventListener(`click`,()=>{w=!1,sr.hidden=!0,cr.setAttribute(`aria-expanded`,`false`)}),lr.addEventListener(`click`,()=>{dt=`enrich`,io()}),ur.addEventListener(`click`,()=>{dt=`draft`,io()}),ni.addEventListener(`click`,()=>{so(!0)}),ti.addEventListener(`click`,()=>{k&&(k.abort(),B.textContent=`Stopping after current batch…`)}),z.addEventListener(`click`,async()=>{if(en||(await so(!1),!D||!O?.available))return;let e=ei.value.trim();if(dt===`draft`&&!e)B.textContent=`Enter a short topic or rough notes first so Nano knows what to draft.`,ei.focus();else{en=!0,A=[],j=null,M.clear(),V.hidden=!0,k=new AbortController,z.disabled=!0,z.textContent=`Thinking locally…`,ti.hidden=!1,B.textContent=`Starting on-device Gemini Nano session…`;try{let t=await D.runStudioNanoGuide({spec:_,mode:dt,userPrompt:e,signal:k.signal,onProgress:(e,t,n)=>{B.textContent=t>1?`[${e}/${t}] ${n}`:n}});j=t,A=t.proposals,M.clear(),t.proposals.forEach(e=>{e.defaultApproved&&M.add(e.id)}),B.textContent=t.aborted?`Stopped early · ${t.proposals.length} suggestion(s) ready to review.`:`Done · ${t.proposals.length} suggestion(s) staged for your review.`,oo()}catch(e){B.textContent=`Nano run failed: ${String(e?.message||`unexpected error`)}`}finally{en=!1,k=null,ti.hidden=!0,z.disabled=!(!O||O.available),z.textContent=`Ask Nano for Suggestions`}}}),ar.addEventListener(`click`,()=>{C=!C,ir.hidden=!C,ar.setAttribute(`aria-expanded`,String(C)),C&&or.focus()}),p.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{C=!1,ir.hidden=!0,ar.setAttribute(`aria-expanded`,`false`)}),p.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=or.value.trim();e?(_=nt(e,h,_.title,_.stage),g.set(h,_),v=0,C=!1,ir.hidden=!0,ar.setAttribute(`aria-expanded`,`false`),G(),Q(),J(!0),K(`Filled form from plain notes (100% offline).`)):K(`Paste a few lines of notes first.`,!0)}),p.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{_=f(h),g.set(h,_),v=0,$(),G(),Q(),J(!0),K(`Loaded starter sample.`)}),nr.addEventListener(`change`,()=>{let e=nr.value;if(!e)return;let t=rt().find(t=>t.id===e);t&&(h=t.spec.kind,_=JSON.parse(JSON.stringify(t.spec)),g.set(h,_),v=0,$(),w&&io(),oa(),G(),Q(),J(!0),K(`Loaded draft "${_.title}".`))});let co=t(e=>{rr.setAttribute(`aria-pressed`,String(e)),rr.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,rr.classList.toggle(`is-active-bsl`,e)});rr.classList.toggle(`is-active-bsl`,o()),rr.addEventListener(`click`,()=>{if(!o())e(!0);else{i();return}let t=at(_),r=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{o()&&n({subtitle:t,isSpeaking:!0})},r),q(`Procedural BSL avatar active — signing your authored content live.`)}),p.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{J(!0),q(`Preview refreshed.`)});let lo=()=>{let e=aa();e?q(`Saved "${_.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):q(`Could not compile cartridge before saving.`,!0)};p.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,lo),p.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,lo),p.querySelector(`#studio-exp-astb`)?.addEventListener(`click`,()=>{J(!1,!0),!b||!x?q(`Fix compile issues before exporting .astb.`,!0):(le(b.id,x),q(`Downloaded ${b.id}.astb (${(x.byteLength/1024).toFixed(1)} KB).`))}),p.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{!S||!L.contentWindow?q(`Waiting for live preview stage to finish loading…`,!0):(ra(),window.setTimeout(()=>{L.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),q(`Generated standalone offline HTML applet for "${_.title}".`)},150))}),p.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{ut=!ut,ii.hidden=!ut,ut&&na()}),p.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=ai.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>q(`Copied embed snippet to clipboard.`)).catch(()=>q(`Could not copy automatically — select the snippet below.`)):q(`Clipboard unavailable — select and copy the snippet below.`)});let uo=p.querySelector(`#studio-exp-pdf`);uo.addEventListener(`click`,()=>{if(J(!1,!0),!b||!x){q(`Compile cartridge before generating PDF.`,!0);return}let e=b,t=x;uo.disabled=!0,uo.textContent=`Building PDF…`,Promise.all([a(()=>import(`./cartridgeDocEngine-Bay5lg5B.js`),__vite__mapDeps([0,1,2,3,4,5,6])),a(()=>import(`./microPdfWriter-NMYnmgXb.js`),[])]).then(([{buildCartridgeDocModelFromScene:n},{downloadLabSheetPdf:r}])=>{let{bytes:i,filename:a}=r(n(ce(t),{id:e.id,title:e.title,stage:e.stage,category:`Lumina Studio`,format:ot(e.kind),svgMarkup:e.svgText,astText:e.astText,sourceByteSize:t.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});q(`Downloaded ${a} (${(i/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{q(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{uo.disabled=!1,uo.textContent=`A4 PDF Handout`})}),p.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=aa()?.id||rn;e&&s(`media-player?preset=${encodeURIComponent(e)}`)}),p.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=aa()?.id||rn;e&&s(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let es=new MutationObserver(()=>{document.body.contains(p)||(k&&=(k.abort(),null),co(),window.removeEventListener(`message`,ro),lt!==null&&window.clearTimeout(lt),es.disconnect())});return es.observe(document.body,{childList:!0,subtree:!0}),ta(),oa(),G(),Q(),J(!1),p}export{st as renderStudioPage};