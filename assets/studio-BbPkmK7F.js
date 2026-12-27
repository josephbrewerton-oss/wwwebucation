const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/v270EnhancementsPanel-DJEqZJ6U.js","assets/skillCartridgeCompilers-JgIIuueM.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-CzZS680E.js","assets/importAuditPanel-DuE0ci3_.js","assets/astBytecode-DRZsalvI.js","assets/cartridgeVerifier-Wt8KlZv7.js","assets/nanoRemixCopilot-sY4JVJQk.js","assets/shapesPanel-CB-6y0lH.js","assets/nanoPanelController-BqlnPTAt.js","assets/index-CbW2bDen.js","assets/index-DqiDPWJw.css","assets/hotspotEditor-DnlUFgAQ.js","assets/dragMatchEditor-DW9bo6tM.js","assets/crosswordEditor-DCa03jO7.js","assets/interactiveMapEditor-CJBT2Brp.js","assets/localCartridgeBuilder-CMacAdxW.js","assets/sharedRenderBoundary-KsBnrxwG.js","assets/cartridgeDocEngine-6njEAD__.js","assets/playerCatalog-DPW5wzWq.js","assets/operational-language-DAtPOReo.js","assets/cartridgeIntegrity-CKIJbjvC.js"])))=>i.map(i=>d[i]);
import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";import{C as t,E as n,_ as r,h as i,j as a,p as o,v as s}from"./boot-core-CzZS680E.js";import{n as c}from"./index-CbW2bDen.js";import{S as l,t as u}from"./skillCartridgeCompilers-JgIIuueM.js";import{n as d,s as ee}from"./cartridge-vault-dgO7tkQZ.js";import{n as te,t as ne}from"./accessibleTablist-C2O6Nv6n.js";import{r as f}from"./skillTemplateRegistry-dunRNHHj.js";var re=`lumina_studio_drafts_v1`,p=`lumina_studio_autosave_v1`;function ie(e=40){let t=[],n=-1;return{push(r){let i=``;try{i=JSON.stringify(r)}catch{return}n>=0&&t[n]===i||(t.splice(n+1),t.push(i),t.length>e&&t.shift(),n=t.length-1)},undo(){if(n<=0)return null;n--;try{return JSON.parse(t[n])}catch{return null}},redo(){if(n<0||n>=t.length-1)return null;n++;try{return JSON.parse(t[n])}catch{return null}},canUndo:()=>n>0,canRedo:()=>n>=0&&n<t.length-1,reset(e){t.length=0,n=-1,this.push(e)}}}function m(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function ae(){try{let e=localStorage.getItem(re);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function oe(e,t){let n=ae().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(re,JSON.stringify(r))}catch{}return r}function se(e){let t=ae().filter(t=>t.id!==e);try{localStorage.setItem(re,JSON.stringify(t))}catch{}return t}function ce(e){let t=ae().find(t=>t.id===e);if(!t)return null;let n=JSON.parse(JSON.stringify(t.spec));n.title=`${n.title||`Untitled`} (Copy)`.slice(0,72);let r=`${t.id}-copy-${Date.now().toString(36).slice(-4)}`;return oe(r,n),{id:r,savedAt:new Date().toISOString(),spec:n}}function le(e){try{let t={savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(e))};localStorage.setItem(p,JSON.stringify(t))}catch{}}function ue(){try{let e=localStorage.getItem(p);if(!e)return null;let t=JSON.parse(e);return t&&t.spec&&typeof t.spec.kind==`string`?t:null}catch{return null}}function de(){try{localStorage.removeItem(p)}catch{}}function et(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}case`interactive-map`:{let t=e.regions[0];return t?`${e.title}. ${t.name}${t.capital?`, ${t.capital}`:``}. ${t.fact||``}`:e.title}}}function tt(e,t=!1){return e===`slide-deck`||e===`storybook`?`Slide`:t?`Sim`:`App`}function h(e){return e.kind!==`interactive-map`}function g(e,t=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${m(e.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${m(e.stage)}" />
        </div>
        ${t}
      </div>
    `}function _(e,t){let n=e.formHostEl.querySelector(`#studio-field-title`),r=e.formHostEl.querySelector(`#studio-field-stage`);n?.addEventListener(`input`,()=>{t.title=n.value,e.scheduleCompile()}),r?.addEventListener(`input`,()=>{t.stage=r.value,e.scheduleCompile()})}var nt=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`},{kind:`interactive-map`,label:`Interactive Atlas & BYO-SVG`,shortLabel:`Atlas / Map`,summary:`Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.`,useCase:`Geography atlases, anatomy, floorplans`}];function v(e){switch(e){case`interactive-map`:{let e=f(`interactive-map`).starterSpec;return JSON.parse(JSON.stringify(e))}case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function rt(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return v(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let c=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),u=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=c.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:u,words:e.length>=2?e:v(`crossword`).words}}if(t===`hotspot-diagram`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],a=(n.length>0?n:[`Point 1: Key diagram feature`,`Point 2: Secondary feature`]).slice(0,6).map((e,t)=>{let n=e.search(/[:—–-]\s+/),i=n>1?e.slice(0,n).trim():`Inspection Point ${t+1}`,a=n>1?e.slice(n+1).replace(/^[:—–-\s]+/,``).trim():e;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${t+1}`,x:r[t%r.length].x,y:r[t%r.length].y}});return{kind:`hotspot-diagram`,title:o,stage:u,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,customSvg:t,pins:a}}if(t===`scenario-quiz`){let e=c.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:u,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=(n.length>=2?n:[`Step 1`,`Step 2`,`Step 3`]).slice(0,6),a=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`];return{kind:`drag-order`,title:o,stage:u,subtitle:`Drag each step into the correct order`,instantCheck:!0,customSvg:t,zones:r.map((e,t)=>({id:`step-${t+1}`,label:`Step ${t+1}`,accept:`s${t+1}`,color:a[t%a.length]})),items:r.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):c,r=n.length>=2?n:[`Group A: Label 1`,`Group B: Label 2`],a=new Map;r.forEach((e,t)=>{let n=e.search(/[:—–-]\s+/);if(n>1){let t=e.slice(0,n).trim(),r=e.slice(n+1).replace(/^[:—–-\s]+/,``).trim();if(t&&r){let e=a.get(t)||[];e.push(r),a.set(t,e);return}}let r=t%2==0?`Group A`:`Group B`,i=a.get(r)||[];i.push(e),a.set(r,i)});let s=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`,`#f472b6`,`#facc15`],l=Array.from(a.entries()).slice(0,t?6:4),d=l.map(([e],t)=>({id:`zone-${t+1}`,label:e.slice(0,26),accept:`g${t+1}`,color:s[t%s.length]})),ee=l.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:u,subtitle:t?`Drag each label onto the matching part of the diagram`:`Sort each card into its matching category`,instantCheck:!0,customSvg:t,zones:d,items:ee.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=c.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:u,focusSound:``,pages:t}}if(t===`interactive-map`){if(i.includes(`<svg`)||i.includes(`<path`)||i.includes(`<polygon`))return{kind:`interactive-map`,title:o,stage:u,subtitle:`Compiled directly from your pasted Bring-Your-Own SVG.`,customSvg:i,regions:[]};let e=l(i);return e.length>=2?{kind:`interactive-map`,title:o,stage:u,subtitle:`Explore ${e.length} interactive regions, switch layers, or start Quiz Mode.`,regions:e,quizCount:Math.min(10,e.length)}:v(`interactive-map`)}let d=[],ee=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(ee.length>=2)ee.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];d.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(c.length/4));for(let t=0;t<c.length&&d.length<6;t+=e){let n=c.slice(t,t+e);d.push({badge:`SLIDE ${d.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:u,slides:d.length>0?d:v(`slide-deck`).slides}}function it(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${g(e)}
      <div class="studio-section-head">
        <span>Slides (${e.slides.length} / 10)</span>
        <button type="button" id="studio-add-slide" class="studio-btn studio-btn-ghost" ${e.slides.length>=10?`disabled`:``}>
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
    `,_(t,e),n.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,a())})}),n.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=10||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),r(),i(!0))}),n.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),a=n+Number(t.dataset.dir);if(a<0||a>=e.slides.length)return;let[o]=e.slides.splice(n,1);e.slides.splice(a,0,o),r(),i(!0)})}),n.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),r(),i(!0))})})}function at(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${g(e,`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${m(e.subtitle||``)}" />
      </div>
    `)}
      <div class="studio-section-head">
        <span>Decision Scenarios (${e.questions.length} / 10)</span>
        <button type="button" id="studio-add-q" class="studio-btn studio-btn-ghost" ${e.questions.length>=10?`disabled`:``}>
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
    `,_(t,e),n.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,a()}),n.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,a())})}),n.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),i(!0)})}),n.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,a())})}),n.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=10||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),r(),i(!0))}),n.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),r(),i(!0))})})}function ot(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${g(e,`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${m(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
      </div>
    `)}
      <div class="studio-section-head">
        <span>Story Pages (${e.pages.length} / 10)</span>
        <button type="button" id="studio-add-page" class="studio-btn studio-btn-ghost" ${e.pages.length>=10?`disabled`:``}>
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
    `,_(t,e),n.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,a()}),n.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,a())})}),n.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=10||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),r(),i(!0))}),n.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),r(),i(!0))})})}var y=e({renderStudioPage:()=>b});function b(){let e=i(),l=document.createElement(`div`);l.className=`studio-page`;let f=new URLSearchParams(window.location.search).get(`template`),re=new Set(nt.map(e=>e.kind)),p=f&&re.has(f)?f:`slide-deck`,g=new Map,_=v(p);g.set(p,_);let y={activeHotspotIndex:0},b={activeZoneIndex:0},x=null,st=null,ct=null,lt=null,S=null,ut=null,dt=null,en=null,C=null,tn=null,nn=0,w=ie(40);w.reset(_);let T=null,rn=0,E=null,D=!1,O=null,k=!1,A=!1,j=!1,M=!1,N=!1,an=!1,P=!1,F=null,I=null,L=null,on=null,sn=!1;ee().catch(()=>{}),l.innerHTML=`
    <header class="studio-header">
      <div class="studio-header-main">
        <div class="studio-breadcrumb">
          <span>WWWebucation</span>
          <span aria-hidden="true">/</span>
          <span>Lumina Studio v2.7.0</span>
          <span aria-hidden="true">·</span>
          <span id="studio-live-metrics" class="studio-metrics-text">Compiling…</span>
        </div>
        <h1>Lumina Cartridge Studio</h1>
        <p class="studio-subtitle">
          Author interactive, offline-first Lumina v2.7.0 vector cartridges in plain forms—add checkpoints, procedural audio, visual stage motions &amp; click actions, remix existing lessons, and export anywhere.
        </p>
      </div>
      <div class="studio-header-actions">
        <label class="studio-draft-picker-wrap">
          <span class="sr-only">Load saved studio draft</span>
          <select id="studio-draft-select" class="studio-select" aria-label="Load saved studio draft">
            <option value="">Saved Drafts…</option>
          </select>
        </label>
        <button type="button" id="studio-btn-dup-draft" class="studio-btn studio-btn-ghost" disabled title="Duplicate selected draft">
          Copy Draft
        </button>
        <button type="button" id="studio-btn-del-draft" class="studio-btn studio-btn-ghost" disabled title="Delete selected draft">
          Delete
        </button>
        <button type="button" id="studio-btn-toggle-import" class="studio-btn studio-btn-ghost" aria-expanded="false">
          Import / Audit
        </button>
        <button type="button" id="studio-btn-save-top" class="studio-btn studio-btn-primary">
          Save to Vault
        </button>
      </div>
    </header>

    <div id="studio-autosave-banner" class="studio-notes-panel" hidden style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="studio-autosave-msg" style="font-size:0.84rem; font-weight:600;"></span>
        <div style="display:flex; gap:6px;">
          <button type="button" id="studio-autosave-restore" class="studio-btn studio-btn-primary">Restore Unsaved Work</button>
          <button type="button" id="studio-autosave-dismiss" class="studio-btn studio-btn-ghost">Dismiss</button>
        </div>
      </div>
    </div>

    <nav class="studio-template-bar" aria-label="Cartridge templates">
      <div class="studio-template-tabs" role="tablist" id="studio-template-tabs"></div>
      <div class="studio-template-meta" id="studio-template-summary"></div>
    </nav>

    <div class="studio-mobile-view-switch" role="group" aria-label="Switch Studio pane on smaller screens">
      <button type="button" id="studio-mobile-pane-editor" class="studio-mobile-switch-btn is-active" aria-pressed="true">
        1. Edit Form
      </button>
      <button type="button" id="studio-mobile-pane-preview" class="studio-mobile-switch-btn" aria-pressed="false">
        2. Live Preview &amp; Export
      </button>
    </div>

    <div class="studio-workspace" data-mobile-pane="editor">
      <section class="studio-editor-pane" id="studio-editor-tabpanel" role="tabpanel" aria-label="Cartridge editor">
        <div class="studio-pane-toolbar">
          <div class="studio-pane-heading">
            <h2>1. Author Content</h2>
            <span class="studio-pane-hint" id="studio-editor-stats">Live Lumina v2.7.0 compiler</span>
          </div>
          <div class="studio-pane-controls">
            <button type="button" id="studio-btn-undo" class="studio-btn studio-btn-ghost" disabled title="Undo form change (Ctrl+Z)">
              Undo
            </button>
            <button type="button" id="studio-btn-redo" class="studio-btn studio-btn-ghost" disabled title="Redo form change (Ctrl+Shift+Z)">
              Redo
            </button>
            <button type="button" id="studio-btn-toggle-v270" class="studio-btn studio-btn-ghost" aria-expanded="false">
              v2.7.0 Mastery &amp; Audio
            </button>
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

        <div id="studio-remix-banner" class="studio-notes-panel" hidden style="border-color:#0284c7;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div>
              <strong id="studio-remix-title" style="font-size:0.86rem;">Remix Mode Active</strong>
              <span class="studio-pane-hint" style="display:block;">Editing imported cartridge safely in Visual Stage &amp; AST/Nano Dock. Template forms below are paused so your imported cartridge cannot be overwritten.</span>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" id="studio-remix-open-ast" class="studio-mini-btn">Edit AST / Nano</button>
              <button type="button" id="studio-remix-exit" class="studio-mini-btn studio-mini-danger">Exit Remix Mode</button>
            </div>
          </div>
        </div>

        <div id="studio-import-audit-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Import, Remix &amp; Live Preflight Audit</strong>
              <span class="studio-pane-hint" style="display:block;">Open local <code>.astb</code> / <code>.ast</code> / <code>.svg</code> files, remix any curriculum or Vault cartridge, and run real <code>verifyCartridge</code> checks.</span>
            </div>
            <button type="button" id="studio-btn-close-import" class="studio-mini-btn">Close</button>
          </div>
          <div id="studio-import-audit-body"></div>
        </div>

        <div id="studio-v270-panel" class="studio-notes-panel" hidden>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong style="font-size:0.86rem;">Lumina v2.7.0 Mastery, Audio &amp; Links</strong>
              <span class="studio-pane-hint" style="display:block;">Add remediation checkpoints, procedural Web Audio themes, cross-cartridge jump chips, and review persisted Visual Stage behaviours.</span>
            </div>
            <button type="button" id="studio-btn-close-v270" class="studio-mini-btn">Close</button>
          </div>
          <div id="studio-v270-body"></div>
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
            <button type="button" id="studio-btn-bsl" class="studio-btn studio-btn-ghost" aria-pressed="${String(s())}">
              ${s()?`BSL Signing: On`:`Test BSL Avatar`}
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
            src="${m(e)}player.html?preset=welcome&embed=1"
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
            <button type="button" id="studio-exp-audit" class="studio-btn studio-btn-ghost">
              Preflight Audit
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
  `;let cn=l.querySelector(`#studio-template-tabs`),ln=l.querySelector(`#studio-template-summary`),R=l.querySelector(`#studio-form-host`),un=l.querySelector(`#studio-live-metrics`),dn=l.querySelector(`#studio-editor-stats`),er=l.querySelector(`#studio-size-readout`),tr=l.querySelector(`#studio-status-line`),nr=l.querySelector(`#studio-export-feedback`),z=l.querySelector(`#studio-draft-select`),B=l.querySelector(`#studio-player-iframe`),rr=l.querySelector(`#studio-btn-bsl`),ir=l.querySelector(`#studio-notes-panel`),ar=l.querySelector(`#studio-btn-toggle-notes`),or=l.querySelector(`#studio-notes-input`),sr=l.querySelector(`#studio-nano-panel`),cr=l.querySelector(`#studio-btn-toggle-nano`),lr=l.querySelector(`#studio-shapes-panel`),V=l.querySelector(`#studio-btn-toggle-shapes`),ur=l.querySelector(`#studio-shapes-body`),dr=l.querySelector(`#studio-v270-panel`),ei=l.querySelector(`#studio-btn-toggle-v270`),ti=l.querySelector(`#studio-v270-body`),ni=l.querySelector(`#studio-import-audit-panel`),ri=l.querySelector(`#studio-btn-toggle-import`),ii=l.querySelector(`#studio-import-audit-body`),ai=l.querySelector(`#studio-remix-banner`),oi=l.querySelector(`#studio-remix-title`),si=l.querySelector(`#studio-autosave-banner`),ci=l.querySelector(`#studio-autosave-msg`),li=l.querySelector(`#studio-btn-undo`),ui=l.querySelector(`#studio-btn-redo`),di=l.querySelector(`#studio-btn-dup-draft`),ea=l.querySelector(`#studio-btn-del-draft`),ta=l.querySelector(`#studio-embed-panel`),na=l.querySelector(`#studio-embed-code`),ra=l.querySelector(`.studio-workspace`),ia=l.querySelector(`#studio-btn-visual-stage`),aa=l.querySelector(`#studio-btn-motion-sandbox`),oa=l.querySelector(`#studio-btn-ast-dock`);function H(){li.disabled=!w.canUndo(),ui.disabled=!w.canRedo()}function sa(){let e=!!z.value;di.disabled=!e,ea.disabled=!e}function U(){let e=!!L;ai.hidden=!e,R.style.opacity=e?`0.45`:``,R.style.pointerEvents=e?`none`:``,e&&(oi.textContent=`Remix Mode · ${L}`)}function ca(){let e=Array.isArray(_.checkpoints)?_.checkpoints.length:0,t=Array.isArray(_.links)?_.links.length:0,n=(Array.isArray(_.motions)?_.motions.length:0)+(Array.isArray(_.interactions)?_.interactions.length:0),r=e+t+n;ei.textContent=r>0?`v2.7.0 Mastery (${r})`:`v2.7.0 Mastery & Audio`}function W(){if(ca(),!M)return;let e={bodyEl:ti,getCurrentSpec:()=>_,updateBadgeLabel:ca,compileNow:Y,scheduleCompile:ao,setStatus:G};dt?dt.renderV270EnhancementsBody(e):(ti.innerHTML=`<p class="studio-pane-hint">Loading Lumina v2.7.0 Mastery &amp; Audio panel…</p>`,o(()=>import(`./v270EnhancementsPanel-DJEqZJ6U.js`).then(t=>{dt=t,M&&t.renderV270EnhancementsBody(e)}),__vite__mapDeps([0,1,2,3])).catch(e=>G(`Could not load Mastery panel: ${e?.message||`error`}`,!0)))}function la(e){L=e.sourceLabel,F=e.astText,I=e.svgText,T={id:e.id,title:e.title,stage:e.stage,kind:p,astText:e.astText,svgText:e.svgText,stats:`${e.sourceLabel} · Remix Mode`},U(),io(e.astText,e.svgText,`${e.sourceLabel} · Remix Mode`),J(),da(!0,!1),window.setTimeout(()=>{D&&B.contentWindow&&B.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`)},140),G(`Opened "${e.title}" in Remix Mode. Edit in Visual Stage or AST/Nano Dock.`)}function ua(){if(!N)return;let e={bodyEl:ii,getCompiledSnapshot:()=>T?{id:T.id,title:T.title,astText:T.astText,svgText:T.svgText}:null,onImportCartridge:la,setStatus:G};en?en.renderImportAuditPanelBody(e):(ii.innerHTML=`<p class="studio-pane-hint">Loading Import, Remix &amp; Preflight Audit…</p>`,o(()=>import(`./importAuditPanel-DuE0ci3_.js`).then(t=>{en=t,N&&t.renderImportAuditPanelBody(e)}),__vite__mapDeps([4,2,3,5,6,7])).catch(e=>G(`Could not load Import/Audit panel: ${e?.message||`error`}`,!0)))}function G(e,t=!1){tr.textContent=e,tr.classList.toggle(`is-error`,t)}function K(e,t=!1){nr.textContent=e,nr.classList.toggle(`is-error`,t)}function da(e,t=!0){P=!!e,ra.classList.toggle(`is-visual-stage`,P),ia.setAttribute(`aria-pressed`,String(P)),ia.textContent=P?`Exit Visual Stage`:`Visual Stage`,oa.hidden=!P,t&&D&&B.contentWindow&&B.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:P},`*`)}function eo(){if(!h(_)){V.hidden=!0,j=!1,lr.hidden=!0,V.setAttribute(`aria-expanded`,`false`);return}V.hidden=!1;let e=Array.isArray(_.shapes)?_.shapes.length:0;V.textContent=e>0?`Shared Shapes (${e})`:`Shared Shapes (19)`}function q(){if(eo(),!j||!h(_))return;let e={shapesBodyEl:ur,getCurrentSpec:()=>_,updateShapesButtonLabel:eo,compileNow:Y,scheduleCompile:ao,setStatus:G};ut?ut.renderShapesPanelBody(e):(ur.innerHTML=`<p class="studio-pane-hint">Loading Shared Shapes palette…</p>`,o(()=>import(`./shapesPanel-CB-6y0lH.js`).then(t=>{ut=t,j&&h(_)&&t.renderShapesPanelBody(e)}),__vite__mapDeps([8,1])).catch(e=>{G(`Could not load Shared Shapes: ${e?.message||`unexpected error`}`,!0)}))}function to(){return C?Promise.resolve(C):tn||=o(async()=>{let{createStudioNanoPanelController:e}=await import(`./nanoPanelController-BqlnPTAt.js`);return{createStudioNanoPanelController:e}},__vite__mapDeps([9,10,3,2,11])).then(({createStudioNanoPanelController:e})=>C=e({panelEl:sr,getActiveKind:()=>p,getCurrentSpec:()=>_,setStatus:G,onApplySpec:(e,t)=>{_=e,g.set(p,_),y.activeHotspotIndex=0,b.activeZoneIndex=0,q(),Q(),Y(!0),G(`Applied ${t} human-approved Nano suggestion${t===1?``:`s`} — compiled live.`)}}))}function no(e=``){let t=ae();z.innerHTML=`<option value="">Saved Drafts (${t.length})</option>`+t.map(t=>`<option value="${m(t.id)}" ${t.id===e?`selected`:``}>${m(t.spec.title||t.id)} (${m(t.spec.kind)})</option>`).join(``),sa()}function ro(){if(!T)return;let t=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${e}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,n=`${T.id}.astb`;na.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${n} on GitHub Pages, SharePoint, or LMS) -->
<script src="${t}player/ast-embed.js" defer><\/script>
<ast-player
  src="https://your-org.example/cartridges/${n}"
  embed="1"
  theme="light"
  aspect="5/3">
</ast-player>

<!-- 2. Or direct chromeless iframe -->
<iframe
  src="${t}player/index.html?src=https://your-org.example/cartridges/${n}&embed=1"
  width="100%" height="520" style="border:0;border-radius:10px;"
  sandbox="allow-scripts allow-same-origin" loading="lazy">
</iframe>`}function J(){T&&D&&B.contentWindow&&B.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:T.id,title:T.title,stage:T.stage,svgMarkup:T.svgText,astSource:T.astText},play:!0},`*`)}function io(e,t,n){if(!T)return;T={...T,astText:e,svgText:t,...n?{stats:n}:{}},E=null;let r=new TextEncoder;rn=r.encode(e).byteLength+r.encode(t).byteLength;let i=(rn/1024).toFixed(1),a=Math.max(99,100-rn/0x9600000*100).toFixed(2);un.textContent=`${i} KB .ast + .svg · ${a}% smaller than 150 MB SCORM`,er.textContent=`${i} KB src`,dn.textContent=T.stats,G(``),ro()}function Y(e=!0,t=!1){try{if((t||L)&&F&&T&&F&&T){io(F,I||T.svgText),e&&J(),N&&ua();return}F=null,I=null,T=u(_),io(T.astText,T.svgText),sn||(w.push(_),H(),le(_)),ca(),e&&J(),N&&ua()}catch(e){G(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function ao(){O!==null&&window.clearTimeout(O),O=window.setTimeout(()=>{O=null,Y(!0)},240)}let X={formHostEl:R,getCurrentSpec:()=>_,renderForm:()=>Q(),compileNow:Y,scheduleCompile:ao,setStatus:G};function oo(){if(Y(!1,!0),!T||rn<=0)return null;let e=Array.isArray(_.checkpoints)&&_.checkpoints.length>0,t=d({title:T.title,category:`Lumina Studio`,stage:T.stage,desc:`${T.stats} — Authored in Lumina Studio v2.7.0`,type:L?`Sim`:tt(T.kind,e),svgMarkup:T.svgText,astSource:T.astText});on=t.id,L||(oe(t.id,_),de(),no(t.id));let n=((E?.byteLength||rn)/1024).toFixed(1);return{id:t.id,kb:n}}let so=l.querySelector(`#studio-editor-tabpanel`);function co(e,t=!1){e&&(e!==p||L)&&(L&&(L=null,F=null,I=null,U()),g.set(p,_),p=e,_=g.get(e)||v(e),g.set(e,_),y.activeHotspotIndex=0,b.activeZoneIndex=0,w.reset(_),H(),C?.clearStagedProposals(),A&&C?.syncTemplateHints(),Z(),q(),W(),Q(),Y(!0),t&&cn.querySelector(`[data-kind="${e}"]`)?.focus())}te(cn,{orientation:`horizontal`,onActivate:e=>{let t=e.dataset.kind;t&&co(t,!0)}});function Z(){cn.innerHTML=nt.map(e=>{let t=e.kind===p;return`
        <button
          type="button"
          id="${m(`studio-tpl-tab-${e.kind}`)}"
          role="tab"
          aria-selected="${String(t)}"
          aria-controls="studio-editor-tabpanel"
          tabindex="${t?`0`:`-1`}"
          data-kind="${m(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${m(e.shortLabel)}
        </button>
      `}).join(``),so&&so.setAttribute(`aria-labelledby`,`studio-tpl-tab-${p}`),ne(cn);let e=nt.find(e=>e.kind===p);ln.innerHTML=`
      <strong>${m(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${m(e.summary)}</span>
    `,cn.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&co(t,!1)})})}function Q(){let e=++nn,t=_;switch(t.kind){case`slide-deck`:it(t,X);return;case`scenario-quiz`:at(t,X);return;case`storybook`:ot(t,X);return;case`hotspot-diagram`:if(st){st.renderHotspotForm(t,X,y);return}R.innerHTML=`<p class="studio-pane-hint">Loading Hotspot Diagram editor…</p>`,o(()=>import(`./hotspotEditor-DnlUFgAQ.js`).then(t=>{st=t,e===nn&&_.kind===`hotspot-diagram`&&t.renderHotspotForm(_,X,y)}),__vite__mapDeps([12,1])).catch(e=>G(`Could not load Hotspot editor: ${e?.message||`error`}`,!0));return;case`drag-bucket`:case`drag-order`:{let n=t.kind;if(ct){ct.renderDragMatchForm(t,X,b);return}R.innerHTML=`<p class="studio-pane-hint">Loading Drag-Match editor…</p>`,o(()=>import(`./dragMatchEditor-DW9bo6tM.js`).then(t=>{ct=t,e===nn&&_.kind===n&&t.renderDragMatchForm(_,X,b)}),__vite__mapDeps([13,1])).catch(e=>G(`Could not load Drag-Match editor: ${e?.message||`error`}`,!0));return}case`crossword`:if(lt){lt.renderCrosswordForm(t,X);return}R.innerHTML=`<p class="studio-pane-hint">Loading Crossword editor…</p>`,o(()=>import(`./crosswordEditor-DCa03jO7.js`).then(t=>{lt=t,e===nn&&_.kind===`crossword`&&t.renderCrosswordForm(_,X)}),__vite__mapDeps([14,1])).catch(e=>G(`Could not load Crossword editor: ${e?.message||`error`}`,!0));return;case`interactive-map`:if(S){x||=S.createInteractiveMapEditorState(),S.renderInteractiveMapForm(t,X,x);return}R.innerHTML=`<p class="studio-pane-hint">Loading Interactive Map &amp; BYO-SVG editor…</p>`,o(()=>import(`./interactiveMapEditor-CJBT2Brp.js`).then(t=>{S=t,x||=t.createInteractiveMapEditorState(),e===nn&&_.kind===`interactive-map`&&t.renderInteractiveMapForm(_,X,x)}),__vite__mapDeps([15,1])).catch(e=>G(`Could not load Interactive Map editor: ${e?.message||`error`}`,!0))}}let lo=!1,uo=e=>{if(e.source===B.contentWindow&&e.data&&typeof e.data==`object`){if(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`)D=!0,lo||(lo=!0,J()),P&&B.contentWindow&&B.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`);else if(e.data.type===`VISUAL_STAGE_MODE_CHANGED`)da(!!e.data.enabled,!1);else if(e.data.type===`STUDIO_STAGE_SYNC`&&typeof e.data.astText==`string`){let t=e.data.astText;F=t,typeof e.data.svgText==`string`&&e.data.svgText.trim()&&(I=e.data.svgText),L||(Array.isArray(e.data.shapes)&&h(_)&&(_.shapes=e.data.shapes.map(e=>({...e})),eo(),j&&q()),Array.isArray(e.data.motions)&&(_.motions=e.data.motions.map(e=>({...e}))),Array.isArray(e.data.interactions)&&(_.interactions=e.data.interactions.map(e=>({...e}))),w.push(_),H(),le(_),ca(),M&&W());let n=Array.isArray(e.data.motions)?e.data.motions.length:0,r=Array.isArray(e.data.shapes)?e.data.shapes.length:0,i=Array.isArray(e.data.interactions)?e.data.interactions.length:0;try{io(t,I||(T?T.svgText:``),`Visual Stage persisted · ${r} shape(s), ${n} motion(s)${i?`, ${i} click action(s)`:``}`),N&&ua()}catch(e){G(`Visual Stage sync issue: ${e?.message||`Check AST syntax`}`,!0)}}else if(e.data.type===`MAP_REGION_SELECTED`&&_.kind===`interactive-map`&&_.customSvg){let t=String(e.data.id||``).trim().toLowerCase(),n=String(e.data.code||``).trim().toLowerCase(),r=_.regions.findIndex(e=>t&&e.svgId&&e.svgId.toLowerCase()===t||n&&e.code.toLowerCase()===n);r>=0&&S&&x&&S.highlightMapRegionRow(X,x,r,_.regions[r])}else e.data.type===`CARTRIDGE_LOAD_ERROR`&&G(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0)}};window.addEventListener(`message`,uo),ia.addEventListener(`click`,()=>{da(!P,!0)}),aa.addEventListener(`click`,()=>{let e=`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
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
)`;L=`Visual Motion Sandbox`,F=t,I=e,T&&={...T,id:`visual-motion-sandbox`,title:`Visual Motion Sandbox`,stage:`LUMINA VISUAL STUDIO`},U(),io(t,e,`Visual Motion Sandbox · 5 shapes, 4 motions`),J(),da(!0,!1),window.setTimeout(()=>{D&&B.contentWindow&&B.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`)},120),K(`Loaded Visual Motion Sandbox (5 :use-shape primitives + 4 zero-GC :use-motion behaviours).`)}),oa.addEventListener(`click`,()=>{D&&B.contentWindow&&B.contentWindow.postMessage({type:`OPEN_STUDIO`,tab:`ast`},`*`)}),B.addEventListener(`load`,()=>{D=!0,window.setTimeout(()=>{lo||(lo=!0,J())},150)}),ei.addEventListener(`click`,()=>{M=!M,dr.hidden=!M,ei.setAttribute(`aria-expanded`,String(M)),M&&W()}),l.querySelector(`#studio-btn-close-v270`)?.addEventListener(`click`,()=>{M=!1,dr.hidden=!0,ei.setAttribute(`aria-expanded`,`false`)});let es=e=>{N=typeof e==`boolean`?e:!N,ni.hidden=!N,ri.setAttribute(`aria-expanded`,String(N)),N&&ua()};ri.addEventListener(`click`,()=>es()),l.querySelector(`#studio-btn-close-import`)?.addEventListener(`click`,()=>es(!1)),l.querySelector(`#studio-exp-audit`)?.addEventListener(`click`,()=>{es(!0),ni.scrollIntoView({behavior:`smooth`,block:`nearest`})}),l.querySelector(`#studio-remix-open-ast`)?.addEventListener(`click`,()=>{D&&B.contentWindow&&B.contentWindow.postMessage({type:`OPEN_STUDIO`,tab:`ast`},`*`)}),l.querySelector(`#studio-remix-exit`)?.addEventListener(`click`,()=>{L=null,F=null,I=null,U(),Y(!0),G(`Returned to template form editor.`)});function ts(e,t){if(e){sn=!0;try{p=e.kind,_=e,g.set(p,_),Z(),q(),W(),Q(),Y(!0),H(),le(_),G(t)}finally{sn=!1}}}li.addEventListener(`click`,()=>ts(w.undo(),`Undid last edit.`)),ui.addEventListener(`click`,()=>ts(w.redo(),`Redid edit.`));let ns=e=>{if(P||L||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!==`z`)return;let t=e.target?.tagName||``;/^(INPUT|TEXTAREA|SELECT)$/i.test(t)||(e.preventDefault(),e.shiftKey?ts(w.redo(),`Redid edit.`):ts(w.undo(),`Undid last edit.`))};window.addEventListener(`keydown`,ns),V.addEventListener(`click`,()=>{j=!j,lr.hidden=!j,V.setAttribute(`aria-expanded`,String(j)),j&&q()}),l.querySelector(`#studio-btn-close-shapes`)?.addEventListener(`click`,()=>{j=!1,lr.hidden=!0,V.setAttribute(`aria-expanded`,`false`)}),l.querySelector(`#studio-shapes-clear`)?.addEventListener(`click`,()=>{h(_)&&(_.shapes=[],q(),Y(!0),G(`Cleared stamped shapes from stage.`))}),cr.addEventListener(`click`,()=>{A=!A,sr.hidden=!A,cr.setAttribute(`aria-expanded`,String(A)),A&&to().then(e=>e.ensureLoaded(!1)).catch(e=>G(`Could not load Guide Me, Nano: ${e?.message||`error`}`,!0))}),l.querySelector(`#studio-btn-close-nano`)?.addEventListener(`click`,()=>{A=!1,sr.hidden=!0,cr.setAttribute(`aria-expanded`,`false`)}),ar.addEventListener(`click`,()=>{k=!k,ir.hidden=!k,ar.setAttribute(`aria-expanded`,String(k)),k&&or.focus()}),l.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{k=!1,ir.hidden=!0,ar.setAttribute(`aria-expanded`,`false`)}),l.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=or.value.trim();e?(_=rt(e,p,_.title,_.stage),g.set(p,_),y.activeHotspotIndex=0,b.activeZoneIndex=0,k=!1,ir.hidden=!0,ar.setAttribute(`aria-expanded`,`false`),q(),W(),Q(),Y(!0),G(`Filled form from plain notes (100% offline).`)):G(`Paste a few lines of notes first.`,!0)}),l.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{L=null,F=null,I=null,U(),_=v(p),g.set(p,_),y.activeHotspotIndex=0,b.activeZoneIndex=0,C?.clearStagedProposals(),q(),W(),Q(),Y(!0),G(`Loaded starter sample.`)}),z.addEventListener(`change`,()=>{sa();let e=z.value;if(!e)return;let t=ae().find(t=>t.id===e);t&&(L=null,F=null,I=null,U(),p=t.spec.kind,_=JSON.parse(JSON.stringify(t.spec)),g.set(p,_),y.activeHotspotIndex=0,b.activeZoneIndex=0,w.reset(_),H(),C?.clearStagedProposals(),A&&C?.syncTemplateHints(),Z(),q(),W(),Q(),Y(!0),G(`Loaded draft "${_.title}".`))}),di.addEventListener(`click`,()=>{let e=z.value;if(!e)return;let t=ce(e);t&&(no(t.id),p=t.spec.kind,_=t.spec,g.set(p,_),w.reset(_),H(),Z(),q(),W(),Q(),Y(!0),G(`Duplicated draft as "${t.spec.title}".`))}),ea.addEventListener(`click`,()=>{let e=z.value;e&&(se(e),no(``),G(`Deleted saved draft.`))});let $=f?null:ue();if($){let e=new Date($.savedAt).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`});ci.textContent=`Unsaved Studio work found for "${$.spec.title||$.spec.kind}" (${e}).`,si.hidden=!1,l.querySelector(`#studio-autosave-restore`)?.addEventListener(`click`,()=>{p=$.spec.kind,_=JSON.parse(JSON.stringify($.spec)),g.set(p,_),w.reset(_),H(),si.hidden=!0,Z(),q(),W(),Q(),Y(!0),G(`Restored unsaved work "${_.title}".`)}),l.querySelector(`#studio-autosave-dismiss`)?.addEventListener(`click`,()=>{de(),si.hidden=!0})}let rs=n(e=>{rr.setAttribute(`aria-pressed`,String(e)),rr.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,rr.classList.toggle(`is-active-bsl`,e)});rr.classList.toggle(`is-active-bsl`,s()),rr.addEventListener(`click`,()=>{if(!s())t(!0);else{a();return}let e=et(_),n=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{s()&&r({subtitle:e,isSpeaking:!0})},n),K(`Procedural BSL avatar active — signing your authored content live.`)}),l.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{Y(!0),K(`Preview refreshed.`)});let is=()=>{let e=oo();e?K(`Saved "${_.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):K(`Could not compile cartridge before saving.`,!0)};l.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,is),l.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,is);let as=l.querySelector(`#studio-exp-astb`);as?.addEventListener(`click`,()=>{if(Y(!1,!0),!T){K(`Fix compile issues before exporting .astb.`,!0);return}let e=T;as.disabled=!0,Promise.all([o(()=>import(`./astBytecode-DRZsalvI.js`).then(e=>e.t),__vite__mapDeps([5,2])),o(()=>import(`./localCartridgeBuilder-CMacAdxW.js`).then(e=>e.t),__vite__mapDeps([16,2,5,17,3]))]).then(([{compileAstTextToBytecode:t},{downloadAstbBinary:n}])=>{E=t(e.astText,{svgMarkup:e.svgText});let r=(E.byteLength/1024).toFixed(1);er.textContent=`${r} KB .astb`,n(e.id,E),K(`Downloaded ${e.id}.astb (${r} KB).`)}).catch(e=>{K(`Could not export .astb: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{as.disabled=!1})}),l.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{!D||!B.contentWindow?K(`Waiting for live preview stage to finish loading…`,!0):(J(),window.setTimeout(()=>{B.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),K(`Generated standalone offline HTML applet for "${_.title}".`)},150))}),l.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{an=!an,ta.hidden=!an,an&&ro()}),l.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=na.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>K(`Copied embed snippet to clipboard.`)).catch(()=>K(`Could not copy automatically — select the snippet below.`)):K(`Clipboard unavailable — select and copy the snippet below.`)});let os=l.querySelector(`#studio-exp-pdf`);os.addEventListener(`click`,()=>{if(Y(!1,!0),!T){K(`Compile cartridge before generating PDF.`,!0);return}let e=T;os.disabled=!0,os.textContent=`Building PDF…`,Promise.all([o(()=>import(`./astBytecode-DRZsalvI.js`).then(e=>e.t),__vite__mapDeps([5,2])),o(()=>import(`./cartridgeDocEngine-6njEAD__.js`),__vite__mapDeps([18,5,2,3,19,20,21])),o(()=>import(`./microPdfWriter-NMYnmgXb.js`),[])]).then(([{compileAstTextToBytecode:t,decompileBytecodeToScene:n},{buildCartridgeDocModelFromScene:r},{downloadLabSheetPdf:i}])=>{let a=E||t(e.astText,{svgMarkup:e.svgText});E=a;let{bytes:o,filename:s}=i(r(n(a),{id:e.id,title:e.title,stage:e.stage,category:`Lumina Studio`,format:tt(e.kind),svgMarkup:e.svgText,astText:e.astText,sourceByteSize:a.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});K(`Downloaded ${s} (${(o/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{K(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{os.disabled=!1,os.textContent=`A4 PDF Handout`})}),l.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=oo()?.id||on;e&&c(`media-player?preset=${encodeURIComponent(e)}`)}),l.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=oo()?.id||on;e&&c(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let ss=l.querySelector(`.studio-workspace`),cs=l.querySelector(`#studio-mobile-pane-editor`),ls=l.querySelector(`#studio-mobile-pane-preview`),us=e=>{ss&&ss.setAttribute(`data-mobile-pane`,e),cs?.classList.toggle(`is-active`,e===`editor`),cs?.setAttribute(`aria-pressed`,String(e===`editor`)),ls?.classList.toggle(`is-active`,e===`preview`),ls?.setAttribute(`aria-pressed`,String(e===`preview`))};cs?.addEventListener(`click`,()=>us(`editor`)),ls?.addEventListener(`click`,()=>us(`preview`));let ds=new MutationObserver(()=>{document.body.contains(l)||(C?.destroy(),rs(),window.removeEventListener(`message`,uo),window.removeEventListener(`keydown`,ns),O!==null&&window.clearTimeout(O),ds.disconnect())});return ds.observe(document.body,{childList:!0,subtree:!0}),sn=!0,no(),Z(),q(),ca(),Q(),Y(!1),sn=!1,H(),l}export{h as a,g as i,_ as n,m as r,b as renderStudioPage,y as t};