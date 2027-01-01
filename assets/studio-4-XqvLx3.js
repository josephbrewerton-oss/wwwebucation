const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/v270EnhancementsPanel-CxWojByt.js","assets/skillCartridgeCompilers-CUYk7BzI.js","assets/bbcAstBuilder-34OhC1ar.js","assets/rolldown-runtime-9C0vUP4u.js","assets/boot-core-FRzKMvYn.js","assets/importAuditPanel-VlJRlBqZ.js","assets/cartridgeSafeguard-C-Wcn4Ao.js","assets/astBytecode-e0k9bCAT.js","assets/cartridgeVerifier-8wPhjNjy.js","assets/nanoRemixCopilot-cDOB6PFr.js","assets/shapesPanel-Cpv004Ni.js","assets/hotspotEditor-BDS0GzkW.js","assets/dragMatchEditor-DAzBjzXN.js","assets/crosswordEditor-CRqpSNDV.js","assets/interactiveMapEditor-1PLx9FL7.js","assets/nanoPanelController-t4Ehk4bd.js","assets/index-C1VI-EyM.js","assets/index-6gv4NMvu.css","assets/localCartridgeBuilder-DxeGYNXE.js","assets/sharedRenderBoundary-tEWIcR_x.js","assets/cartridgeDocEngine-Ca50s7wV.js","assets/playerCatalog-C_h0Y43e.js","assets/operational-language-DPBMKs1Q.js","assets/cartridgeIntegrity-BEBGZH8w.js"])))=>i.map(i=>d[i]);
import{n as e}from"./rolldown-runtime-9C0vUP4u.js";import{A as t,B as n,C as r,P as i,_ as a,g as o,w as s,x}from"./boot-core-FRzKMvYn.js";import{n as l}from"./index-C1VI-EyM.js";import{S as ee,t as u}from"./skillCartridgeCompilers-CUYk7BzI.js";import{n as te,s as ne}from"./cartridge-vault-D8gh_Z8P.js";import{n as re,t as ie}from"./accessibleTablist-C2O6Nv6n.js";import{r as ae}from"./skillTemplateRegistry-BLbJl-YF.js";var oe=`lumina_studio_drafts_v1`,se=`lumina_studio_autosave_v1`;function ce(e=40){let t=[],n=-1;return{push(r){let i=``;try{i=JSON.stringify(r)}catch{return}n>=0&&t[n]===i||(t.splice(n+1),t.push(i),t.length>e&&t.shift(),n=t.length-1)},undo(){if(n<=0)return null;n--;try{return JSON.parse(t[n])}catch{return null}},redo(){if(n<0||n>=t.length-1)return null;n++;try{return JSON.parse(t[n])}catch{return null}},canUndo:()=>n>0,canRedo:()=>n>=0&&n<t.length-1,reset(e){t.length=0,n=-1,this.push(e)}}}function d(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function le(){try{let e=localStorage.getItem(oe);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}function ue(e,t){let n=le().filter(t=>t.id!==e),r=[{id:e,savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(t))},...n].slice(0,24);try{localStorage.setItem(oe,JSON.stringify(r))}catch{}return r}function de(e){try{let t={savedAt:new Date().toISOString(),spec:JSON.parse(JSON.stringify(e))};localStorage.setItem(se,JSON.stringify(t))}catch{}}function et(){try{localStorage.removeItem(se)}catch{}}function tt(e,t=!1){return e===`slide-deck`||e===`storybook`?`Slide`:e===`basic-lab`||t?`Sim`:`App`}function nt(e){return e.kind!==`interactive-map`&&e.kind!==`basic-lab`}function rt(e,t=``){return`
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${d(e.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${d(e.stage)}" />
        </div>
        ${t}
      </div>
    `}function f(e,t){let n=e.formHostEl.querySelector(`#studio-field-title`),r=e.formHostEl.querySelector(`#studio-field-stage`);n?.addEventListener(`input`,()=>{t.title=n.value,e.scheduleCompile()}),r?.addEventListener(`input`,()=>{t.stage=r.value,e.scheduleCompile()})}var it=[{kind:`slide-deck`,label:`Slide Briefing`,shortLabel:`Slides`,summary:`Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.`,useCase:`NHS protocols, lectures, onboarding`},{kind:`hotspot-diagram`,label:`Hotspot Diagram`,shortLabel:`Hotspots`,summary:`Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.`,useCase:`Equipment safety, anatomy, site tours`},{kind:`scenario-quiz`,label:`Scenario Quiz`,shortLabel:`Scenarios`,summary:`Real-world decision drills with instant misconception feedback and score tracking.`,useCase:`GDPR, safeguarding, clinical triage`},{kind:`drag-bucket`,label:`Category Sort`,shortLabel:`Sort Bins`,summary:`Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.`,useCase:`Waste triage, grammar, science sorting`},{kind:`drag-order`,label:`Step Sequencer`,shortLabel:`Sequence`,summary:`Interactive ordered procedure builder where learners arrange critical workflow steps.`,useCase:`Lock-out/tag-out, lab methods, timelines`},{kind:`crossword`,label:`Crossword Lab`,shortLabel:`Crossword`,summary:`Auto-layout vocabulary crossword with instant clue highlighting and cell checking.`,useCase:`GCSE key terms, technical glossaries`},{kind:`storybook`,label:`Decodable Reader`,shortLabel:`Storybook`,summary:`5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.`,useCase:`Early literacy, EAL, accessible reading`},{kind:`interactive-map`,label:`Interactive Atlas & BYO-SVG`,shortLabel:`Atlas / Map`,summary:`Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.`,useCase:`Geography atlases, anatomy, floorplans`},{kind:`basic-lab`,label:`BBC / Classic BASIC Lab`,shortLabel:`BBC BASIC`,summary:`Write runnable BBC BASIC II or Classic BASIC programs on a zero-ROM Pure-SVG Microvite CRT & Acorn keyboard.`,useCase:`Computing lessons, loops, turtle plots, maths drills`}];function p(e){switch(e){case`basic-lab`:return{kind:`basic-lab`,title:`BBC BASIC Rainbow & Loops Lab`,stage:`KS2–KS3 COMPUTING`,dialect:`bbc-basic`,author:`Lumina Studio`,basicSource:`10 MODE 1
20 GCOL 0,3 : CLG
30 PRINT "=== BBC BASIC COMPUTING LAB ==="
40 PRINT "MODE 1 VECTOR GRAPHICS & LOOPS"
50 FOR I = 0 TO 360 STEP 15
60   R = I * 3.14159 / 180
70   X = 640 + INT(COS(R) * 320)
80   Y = 460 + INT(SIN(R) * 260)
90   GCOL 0, (I MOD 3) + 1
100  MOVE 640, 460 : DRAW X, Y
110 NEXT I
120 SOUND 1, -15, 53, 8
130 PRINT "READY! EDIT LINES & RUN."
140 END`};case`interactive-map`:{let e=ae(`interactive-map`).starterSpec;return JSON.parse(JSON.stringify(e))}case`slide-deck`:return{kind:`slide-deck`,title:`NHS Clinical Hand Hygiene (5 Moments)`,stage:`CLINICAL INDUCTION`,slides:[{badge:`MODULE 1`,heading:`Why 20 Seconds Prevents Cross-Infection`,subtitle:`WHO 5 Moments for Hand Hygiene — Ward Standard`,bullets:[`Healthcare-associated infections spread most commonly via clinician hands.`,`Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.`,`Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.`],callout:`Bare below the elbows: remove watches, rings with stones, and long sleeves.`,notes:`Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.`},{badge:`MOMENTS 1–2`,heading:`Before Touching a Patient or Clean Procedure`,subtitle:`Protecting the patient from external pathogens`,bullets:[`Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.`,`Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).`,`Never assume clean gloves replace hand hygiene before putting them on.`],callout:`Clean immediately before the task—not five minutes earlier at the nurses station.`,notes:`Moments one and two protect the patient before physical contact or any clean or aseptic procedure.`},{badge:`MOMENTS 3–5`,heading:`After Exposure, Patient Contact & Surroundings`,subtitle:`Protecting yourself and the wider ward environment`,bullets:[`Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.`,`Moment 4: Clean hands on leaving the patient side after physical examination.`,`Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.`],callout:`Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.`,notes:`Moments three, four, and five protect clinicians and prevent pathogens moving between bays.`},{badge:`VERIFICATION`,heading:`6-Step Friction Technique Checklist`,subtitle:`Cover commonly missed thumbs, fingertips, and wrists`,bullets:[`Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).`,`Rotational rubbing of both thumbs clasped in the opposite palm.`,`Rub fingertips circularly in the opposite palm until hands are completely dry.`],callout:`Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.`,notes:`Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.`}]};case`hotspot-diagram`:return{kind:`hotspot-diagram`,title:`Workshop Control Panel Safety Inspection`,stage:`HEALTH & SAFETY`,subtitle:`Select each numbered pin to inspect pre-shift machine safety checks`,motif:`machinery`,pins:[{label:`Emergency Stop Button`,tag:`CRITICAL`,detail:`Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.`,x:128,y:146},{label:`Rotary Lock-Out Isolator`,tag:`LOTO`,detail:`Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.`,x:344,y:146},{label:`Line Pressure Gauge`,tag:`MONITOR`,detail:`Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.`,x:238,y:240},{label:`Thermal Intake Louvre`,tag:`COOLING`,detail:`Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.`,x:132,y:334},{label:`Interlock Guard Sensor`,tag:`SAFETY`,detail:`Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.`,x:342,y:334}]};case`scenario-quiz`:return{kind:`scenario-quiz`,title:`UK GDPR & Safeguarding Decision Drill`,stage:`ANNUAL COMPLIANCE`,subtitle:`Choose the safest statutory response for each real-world scenario`,questions:[{situation:`A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.`,options:[{label:`Refuse and route only minimised data via the school-approved secure channel`,correct:!0,feedback:`Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).`},{label:`Send it if they promise to delete the file in the morning`,correct:!1,feedback:`Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.`},{label:`Remove the postcode column and email the rest to their personal address`,correct:!1,feedback:`Full names paired with medical notes remain high-risk identifiable special-category data.`}]},{situation:`A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.`,options:[{label:`Promise confidentiality so the pupil trusts you`,correct:!1,feedback:`Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.`},{label:`Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately`,correct:!0,feedback:`Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.`},{label:`Phone the parents straight away to ask what happened`,correct:!1,feedback:`Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.`}]},{situation:`You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.`,options:[{label:`Run 100% client-side offline cartridges with zero cloud telemetry or student accounts`,correct:!0,feedback:`Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.`},{label:`Ask pupils to register personal accounts on an overseas cloud SaaS platform`,correct:!1,feedback:`Creates DPO procurement delays, international data transfers, and unnecessary children data collection.`},{label:`Share one teacher admin login across all 30 student tablets`,correct:!1,feedback:`Shared privileged credentials violate basic cybersecurity and audit standards.`}]}]};case`drag-bucket`:return{kind:`drag-bucket`,title:`Clinical & Workshop Waste Segregation`,stage:`SAFE DISPOSAL`,subtitle:`Drag each item into the correct UK disposal stream`,instantCheck:!0,zones:[{id:`zone-1`,label:`Infectious (Orange)`,accept:`infectious`,hint:`Contaminated PPE & dressings`,color:`#fb923c`},{id:`zone-2`,label:`Sharps Box (Yellow)`,accept:`sharps`,hint:`Needles, blades & glass vials`,color:`#facc15`},{id:`zone-3`,label:`Domestic / Recycling`,accept:`domestic`,hint:`Clean packaging & paper towels`,color:`#10b981`}],items:[{label:`Used sterile gauze`,group:`infectious`,hint:`Soft clinical waste`},{label:`Soiled nitrile gloves`,group:`infectious`,hint:`Contaminated PPE`},{label:`Single-use scalpel`,group:`sharps`,hint:`Rigid puncture-proof bin`},{label:`Used syringe needle`,group:`sharps`,hint:`Never re-sheath`},{label:`Clean cardboard outer box`,group:`domestic`,hint:`Uncontaminated dry paper`},{label:`Clean hand-drying towel`,group:`domestic`,hint:`Non-infectious waste`}]};case`drag-order`:return{kind:`drag-order`,title:`Safe Lock-Out / Tag-Out (LOTO) Procedure`,stage:`ENGINEERING SAFETY`,subtitle:`Place the four mandatory isolation steps into the exact safe order`,instantCheck:!0,zones:[{id:`step-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`step-2`,label:`Step 2`,accept:`s2`,color:`#10b981`},{id:`step-3`,label:`Step 3`,accept:`s3`,color:`#a78bfa`},{id:`step-4`,label:`Step 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Notify team & shut down machine`,group:`s1`,hint:`Stop normal operating cycle first`},{label:`Switch main isolator to OFF`,group:`s2`,hint:`Disconnect energy source`},{label:`Fit personal padlock & ID tag`,group:`s3`,hint:`Prevent accidental re-energising`},{label:`Test try-start to prove dead`,group:`s4`,hint:`Verify zero stored energy before work`}]};case`crossword`:return{kind:`crossword`,title:`GCSE Forces & Motion Key Terms`,stage:`KS4 PHYSICS`,words:[{word:`VELOCITY`,clue:`Speed in a given direction (a vector quantity)`},{word:`NEWTON`,clue:`SI unit of force (symbol N)`},{word:`INERTIA`,clue:`Tendency of an object to remain at rest or uniform motion`},{word:`FRICTION`,clue:`Contact force opposing relative motion between surfaces`},{word:`MOMENTUM`,clue:`Mass multiplied by velocity (kg m/s)`},{word:`GRAVITY`,clue:`Non-contact attractive force acting between masses`}]};case`storybook`:return{kind:`storybook`,title:`The Boat on the Coast`,stage:`PHASE 3 PHONICS`,focusSound:`oa`,pages:[{heading:`Page 1`,emoji:`⛵`,text:`Sam has a red boat by the oak tree.`},{heading:`Page 2`,emoji:`🧥`,text:`He puts on his warm coat and walks down the road.`},{heading:`Page 3`,emoji:`🐐`,text:`A small brown goat trots past a load of hay.`},{heading:`Page 4`,emoji:`🌊`,text:`The red boat can float on the foaming coast.`},{heading:`Page 5`,emoji:`🍞`,text:`Back home, Sam eats hot toast by the glow of the lamp.`}]}}}function at(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${rt(e)}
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
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${n}" value="${d(t.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${n}" value="${d(t.badge||``)}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${n}" value="${d(t.subtitle||``)}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${n}">${d((t.bullets||[]).join(`
`))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${n}" value="${d(t.callout||``)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${n}" value="${d(t.notes||``)}" />
              </div>
            </div>
          </div>
        `).join(``)}
      </div>
    `,f(t,e),n.querySelectorAll(`[data-slide-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=Number(t.dataset.idx),r=t.dataset.slideField,i=e.slides[n];i&&(r===`bullets`?i.bullets=t.value.split(`
`).map(e=>e.trim()).filter(Boolean).slice(0,5):i[r]=t.value,a())})}),n.querySelector(`#studio-add-slide`)?.addEventListener(`click`,()=>{e.slides.length>=10||(e.slides.push({badge:`SLIDE ${e.slides.length+1}`,heading:`New Slide Heading`,subtitle:`Supporting summary line`,bullets:[`First clear takeaway point`,`Second actionable step`],callout:`Remember to verify before continuing.`,notes:`New slide narration for speech and BSL signing.`}),r(),i(!0))}),n.querySelectorAll(`[data-move-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.moveSlide),a=n+Number(t.dataset.dir);if(a<0||a>=e.slides.length)return;let[o]=e.slides.splice(n,1);e.slides.splice(a,0,o),r(),i(!0)})}),n.querySelectorAll(`[data-del-slide]`).forEach(t=>{t.addEventListener(`click`,()=>{e.slides.length<=1||(e.slides.splice(Number(t.dataset.delSlide),1),r(),i(!0))})})}function ot(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${rt(e,`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${d(e.subtitle||``)}" />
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
              <textarea class="studio-textarea" rows="2" data-q-situation="${n}">${d(t.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${t.options.map((e,t)=>`
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${n}" data-q-correct="${n}" data-opt-idx="${t}" ${e.correct?`checked`:``} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${n}" data-o="${t}" value="${d(e.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${n}" data-o="${t}" value="${d(e.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `).join(``)}
            </div>
          </div>
        `).join(``)}
      </div>
    `,f(t,e),n.querySelector(`#studio-scen-sub`)?.addEventListener(`input`,t=>{e.subtitle=t.target.value,a()}),n.querySelectorAll(`[data-q-situation]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.qSituation)];n&&(n.situation=t.value,a())})}),n.querySelectorAll(`[data-q-correct]`).forEach(t=>{t.addEventListener(`change`,()=>{let n=Number(t.dataset.qCorrect),r=Number(t.dataset.optIdx);e.questions[n]?.options.forEach((e,t)=>{e.correct=t===r}),i(!0)})}),n.querySelectorAll(`[data-opt-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.questions[Number(t.dataset.q)]?.options[Number(t.dataset.o)];n&&(t.dataset.optField===`label`?n.label=t.value:n.feedback=t.value,a())})}),n.querySelector(`#studio-add-q`)?.addEventListener(`click`,()=>{e.questions.length>=10||(e.questions.push({situation:`Describe a realistic decision or dilemma learners must solve.`,options:[{label:`Recommended safe action`,correct:!0,feedback:`Correct. This follows approved guidance.`},{label:`Common shortcut / misconception`,correct:!1,feedback:`Not safe — explain why this fails.`},{label:`Alternative incorrect choice`,correct:!1,feedback:`Incorrect — review the core rule.`}]}),r(),i(!0))}),n.querySelectorAll(`[data-del-q]`).forEach(t=>{t.addEventListener(`click`,()=>{e.questions.length<=1||(e.questions.splice(Number(t.dataset.delQ),1),r(),i(!0))})})}function st(e,t){let{formHostEl:n,renderForm:r,compileNow:i,scheduleCompile:a}=t;n.innerHTML=`
      ${rt(e,`
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${d(e.focusSound||``)}" placeholder="e.g. oa, sh, igh" />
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
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${n}" value="${d(t.heading||`Page ${n+1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${n}" value="${d(t.emoji||`📖`)}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${n}">${d(t.text)}</textarea>
            </div>
          </div>
        `).join(``)}
      </div>
    `,f(t,e),n.querySelector(`#studio-book-sound`)?.addEventListener(`input`,t=>{e.focusSound=t.target.value,a()}),n.querySelectorAll(`[data-pg-field]`).forEach(t=>{t.addEventListener(`input`,()=>{let n=e.pages[Number(t.dataset.idx)];n&&(n[t.dataset.pgField]=t.value,a())})}),n.querySelector(`#studio-add-page`)?.addEventListener(`click`,()=>{e.pages.length>=10||(e.pages.push({heading:`Page ${e.pages.length+1}`,emoji:`🌟`,text:`Write a clear short sentence for learners to tap and read aloud.`}),r(),i(!0))}),n.querySelectorAll(`[data-del-page]`).forEach(t=>{t.addEventListener(`click`,()=>{e.pages.length<=1||(e.pages.splice(Number(t.dataset.delPage),1),r(),i(!0))})})}var m=e({renderStudioPage:()=>h});function h(){let oa=x(),$=document.createElement(`div`);$.className=`studio-page`;let e=new URLSearchParams(window.location.search).get(`template`),ae=new Set(it.map(e=>e.kind)),m=e&&ae.has(e)?e:`slide-deck`,h=new Map,g=p(m);h.set(m,g);let _={activeHotspotIndex:0},v={activeZoneIndex:0},y=null,ct=null,lt=null,ut=null,b=null,dt=null,en=null,tn=null,nn=null,c=null,rn=null,S=0,C=ce(40);C.reset(g);let w=null,an=0,T=null,E=!1,D=null,O=!1,k=!1,A=!1,j=!1,M=!1,on=!1,N=!1,P=null,F=null,I=null,sn=null,cn=!1;ne().catch(()=>{}),$.innerHTML=`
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
            src="${d(oa)}player.html?preset=welcome&embed=1"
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
  `;let ln=$.querySelector(`#studio-template-tabs`),un=$.querySelector(`#studio-template-summary`),L=$.querySelector(`#studio-form-host`),dn=$.querySelector(`#studio-live-metrics`),er=$.querySelector(`#studio-editor-stats`),tr=$.querySelector(`#studio-size-readout`),nr=$.querySelector(`#studio-status-line`),rr=$.querySelector(`#studio-export-feedback`),R=$.querySelector(`#studio-draft-select`),z=$.querySelector(`#studio-player-iframe`),ir=$.querySelector(`#studio-btn-bsl`),ar=$.querySelector(`#studio-notes-panel`),or=$.querySelector(`#studio-btn-toggle-notes`),sr=$.querySelector(`#studio-notes-input`),cr=$.querySelector(`#studio-nano-panel`),lr=$.querySelector(`#studio-btn-toggle-nano`),ur=$.querySelector(`#studio-shapes-panel`),B=$.querySelector(`#studio-btn-toggle-shapes`),dr=$.querySelector(`#studio-shapes-body`),ei=$.querySelector(`#studio-v270-panel`),ti=$.querySelector(`#studio-btn-toggle-v270`),ni=$.querySelector(`#studio-v270-body`),ri=$.querySelector(`#studio-import-audit-panel`),ii=$.querySelector(`#studio-btn-toggle-import`),ai=$.querySelector(`#studio-import-audit-body`),oi=$.querySelector(`#studio-remix-banner`),si=$.querySelector(`#studio-remix-title`),ci=$.querySelector(`#studio-autosave-banner`),li=$.querySelector(`#studio-autosave-msg`),ui=$.querySelector(`#studio-btn-undo`),di=$.querySelector(`#studio-btn-redo`),ea=$.querySelector(`#studio-btn-dup-draft`),ta=$.querySelector(`#studio-btn-del-draft`),na=$.querySelector(`#studio-embed-panel`),ra=$.querySelector(`#studio-embed-code`),ia=$.querySelector(`.studio-workspace`),aa=$.querySelector(`#studio-btn-visual-stage`),rt=$.querySelector(`#studio-btn-motion-sandbox`),sa=$.querySelector(`#studio-btn-ast-dock`);function V(){ui.disabled=!C.canUndo(),di.disabled=!C.canRedo()}function ca(){let e=!!R.value;ea.disabled=!e,ta.disabled=!e}function H(){let e=!!I;oi.hidden=!e,L.style.opacity=e?`0.45`:``,L.style.pointerEvents=e?`none`:``,e&&(si.textContent=`Remix Mode · ${I}`)}function la(){let e=Array.isArray(g.checkpoints)?g.checkpoints.length:0,t=Array.isArray(g.links)?g.links.length:0,n=(Array.isArray(g.motions)?g.motions.length:0)+(Array.isArray(g.interactions)?g.interactions.length:0),r=e+t+n;ti.textContent=r>0?`v2.7.0 Mastery (${r})`:`v2.7.0 Mastery & Audio`}function U(){if(la(),!j)return;let e={bodyEl:ni,getCurrentSpec:()=>g,updateBadgeLabel:la,compileNow:J,scheduleCompile:ao,setStatus:W};tn?tn.renderV270EnhancementsBody(e):(ni.innerHTML=`<p class="studio-pane-hint">Loading Lumina v2.7.0 Mastery &amp; Audio panel…</p>`,a(()=>import(`./v270EnhancementsPanel-CxWojByt.js`).then(t=>()=>{tn=t,j&&t.renderV270EnhancementsBody(e)}),__vite__mapDeps([0,1,2,3,4])).catch(e=>W(`Could not load Mastery panel: ${e?.message||`error`}`,!0)))}function ua(e){I=e.sourceLabel,P=e.astText,F=e.svgText,w={id:e.id,title:e.title,stage:e.stage,kind:m,astText:e.astText,svgText:e.svgText,stats:`${e.sourceLabel} · Remix Mode`},H(),io(e.astText,e.svgText,`${e.sourceLabel} · Remix Mode`),q(),eo(!0,!1),window.setTimeout(()=>{E&&z.contentWindow&&z.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`)},140),W(`Opened "${e.title}" in Remix Mode. Edit in Visual Stage or AST/Nano Dock.`)}function da(){if(!M)return;let e={bodyEl:ai,getCompiledSnapshot:()=>w?{id:w.id,title:w.title,astText:w.astText,svgText:w.svgText}:null,onImportCartridge:ua,setStatus:W};nn?nn.renderImportAuditPanelBody(e):(ai.innerHTML=`<p class="studio-pane-hint">Loading Import, Remix &amp; Preflight Audit…</p>`,a(()=>import(`./importAuditPanel-VlJRlBqZ.js`).then(t=>()=>{nn=t,M&&t.renderImportAuditPanelBody(e)}),__vite__mapDeps([5,3,4,6,7,8,9])).catch(e=>W(`Could not load Import/Audit panel: ${e?.message||`error`}`,!0)))}function W(e,t=!1){nr.textContent=e,nr.classList.toggle(`is-error`,t)}function G(e,t=!1){rr.textContent=e,rr.classList.toggle(`is-error`,t)}function eo(e,t=!0){N=!!e,ia.classList.toggle(`is-visual-stage`,N),aa.setAttribute(`aria-pressed`,String(N)),aa.textContent=N?`Exit Visual Stage`:`Visual Stage`,sa.hidden=!N,t&&E&&z.contentWindow&&z.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:N},`*`)}function to(){if(!nt(g)){B.hidden=!0,A=!1,ur.hidden=!0,B.setAttribute(`aria-expanded`,`false`);return}B.hidden=!1;let e=Array.isArray(g.shapes)?g.shapes.length:0;B.textContent=e>0?`Shared Shapes (${e})`:`Shared Shapes (19)`}function K(){if(to(),!A||!nt(g))return;let e={shapesBodyEl:dr,getCurrentSpec:()=>g,updateShapesButtonLabel:to,compileNow:J,scheduleCompile:ao,setStatus:W};en?en.renderShapesPanelBody(e):(dr.innerHTML=`<p class="studio-pane-hint">Loading Shared Shapes palette…</p>`,a(()=>import(`./shapesPanel-Cpv004Ni.js`).then(t=>()=>{en=t,A&&nt(g)&&t.renderShapesPanelBody(e)}),__vite__mapDeps([10,1,2,3,4])).catch(e=>{W(`Could not load Shared Shapes: ${e?.message||`unexpected error`}`,!0)}))}function no(e=``){let t=le();R.innerHTML=`<option value="">Saved Drafts (${t.length})</option>`+t.map(t=>`<option value="${d(t.id)}" ${t.id===e?`selected`:``}>${d(t.spec.title||t.id)} (${d(t.spec.kind)})</option>`).join(``),ca()}function ro(){if(!w)return;let e=typeof window<`u`&&window.location.origin!==`null`?`${window.location.origin}${oa}`:`https://josephbrewerton-oss.github.io/wwwebucation/`,t=`${w.id}.astb`;ra.textContent=`<!-- 1. Drop-in Lumina Web Component (host ${t} on GitHub Pages, SharePoint, or LMS) -->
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
</iframe>`}function q(){w&&E&&z.contentWindow&&z.contentWindow.postMessage({type:`LOAD_CARTRIDGE`,cartridge:{id:w.id,title:w.title,stage:w.stage,svgMarkup:w.svgText,astSource:w.astText},play:!0},`*`)}function io(e,t,n){if(!w)return;w={...w,astText:e,svgText:t,...n?{stats:n}:{}},T=null;let r=new TextEncoder;an=r.encode(e).byteLength+r.encode(t).byteLength;let i=(an/1024).toFixed(1),a=Math.max(99,100-an/0x9600000*100).toFixed(2);dn.textContent=`${i} KB .ast + .svg · ${a}% smaller than 150 MB SCORM`,tr.textContent=`${i} KB src`,er.textContent=w.stats,W(``),ro()}function J(e=!0,t=!1){try{if((t||I)&&P&&w&&P&&w){io(P,F||w.svgText),e&&q(),M&&da();return}P=null,F=null,w=u(g),io(w.astText,w.svgText),cn||(C.push(g),V(),de(g)),la(),e&&q(),M&&da()}catch(e){W(`Compile issue: ${e?.message||`Check form fields`}`,!0)}}function ao(){D!==null&&window.clearTimeout(D),D=window.setTimeout(()=>{D=null,J(!0)},240)}let Y={formHostEl:L,getCurrentSpec:()=>g,renderForm:()=>Z(),compileNow:J,scheduleCompile:ao,setStatus:W};function oo(){if(J(!1,!0),!w||an<=0)return null;let e=Array.isArray(g.checkpoints)&&g.checkpoints.length>0,t=I?w.astText.match(/:type\s+"(Sim|Slide|Film|App)"/i):null,n=I?t?.[1]||`Sim`:tt(w.kind,e),r=te({title:w.title,category:`Lumina Studio`,stage:w.stage,desc:`${w.stats} — Authored in Lumina Studio v2.7.0`,type:n,svgMarkup:w.svgText,astSource:w.astText});sn=r.id,I||(ue(r.id,g),et(),no(r.id));let i=((T?.byteLength||an)/1024).toFixed(1);return{id:r.id,kb:i,title:w.title}}let so=$.querySelector(`#studio-editor-tabpanel`);function co(e,t=!1){e&&(e!==m||I)&&(I&&(I=null,P=null,F=null,H()),h.set(m,g),m=e,g=h.get(e)||p(e),h.set(e,g),_.activeHotspotIndex=0,v.activeZoneIndex=0,C.reset(g),V(),c?.clearStagedProposals(),k&&c?.syncTemplateHints(),X(),K(),U(),Z(),J(!0),t&&ln.querySelector(`[data-kind="${e}"]`)?.focus())}re(ln,{orientation:`horizontal`,onActivate:e=>{let t=e.dataset.kind;t&&co(t,!0)}});function X(){ln.innerHTML=it.map(e=>{let t=e.kind===m;return`
        <button
          type="button"
          id="${d(`studio-tpl-tab-${e.kind}`)}"
          role="tab"
          aria-selected="${String(t)}"
          aria-controls="studio-editor-tabpanel"
          tabindex="${t?`0`:`-1`}"
          data-kind="${d(e.kind)}"
          class="studio-tab-btn${t?` is-active`:``}"
        >
          ${d(e.shortLabel)}
        </button>
      `}).join(``),so&&so.setAttribute(`aria-labelledby`,`studio-tpl-tab-${m}`),ie(ln);let e=it.find(e=>e.kind===m);un.innerHTML=`
      <strong>${d(e.label)}</strong>
      <span aria-hidden="true">·</span>
      <span>${d(e.summary)}</span>
    `,ln.querySelectorAll(`[data-kind]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.kind;t&&co(t,!1)})})}function Z(){let e=++S,t=g;switch(t.kind){case`slide-deck`:at(t,Y);return;case`scenario-quiz`:ot(t,Y);return;case`storybook`:st(t,Y);return;case`hotspot-diagram`:if(ct){ct.renderHotspotForm(t,Y,_);return}L.innerHTML=`<p class="studio-pane-hint">Loading Hotspot Diagram editor…</p>`,a(()=>import(`./hotspotEditor-BDS0GzkW.js`).then(t=>()=>{ct=t,e===S&&g.kind===`hotspot-diagram`&&t.renderHotspotForm(g,Y,_)}),__vite__mapDeps([11,1,2,3,4])).catch(e=>W(`Could not load Hotspot editor: ${e?.message||`error`}`,!0));return;case`drag-bucket`:case`drag-order`:{let n=t.kind;if(lt){lt.renderDragMatchForm(t,Y,v);return}L.innerHTML=`<p class="studio-pane-hint">Loading Drag-Match editor…</p>`,a(()=>import(`./dragMatchEditor-DAzBjzXN.js`).then(t=>()=>{lt=t,e===S&&g.kind===n&&t.renderDragMatchForm(g,Y,v)}),__vite__mapDeps([12,1,2,3,4])).catch(e=>W(`Could not load Drag-Match editor: ${e?.message||`error`}`,!0));return}case`crossword`:if(ut){ut.renderCrosswordForm(t,Y);return}L.innerHTML=`<p class="studio-pane-hint">Loading Crossword editor…</p>`,a(()=>import(`./crosswordEditor-CRqpSNDV.js`).then(t=>()=>{ut=t,e===S&&g.kind===`crossword`&&t.renderCrosswordForm(g,Y)}),__vite__mapDeps([13,1,2,3,4])).catch(e=>W(`Could not load Crossword editor: ${e?.message||`error`}`,!0));return;case`interactive-map`:if(b){y||=b.createInteractiveMapEditorState(),b.renderInteractiveMapForm(t,Y,y);return}L.innerHTML=`<p class="studio-pane-hint">Loading Interactive Map &amp; BYO-SVG editor…</p>`,a(()=>import(`./interactiveMapEditor-1PLx9FL7.js`).then(t=>()=>{b=t,y||=t.createInteractiveMapEditorState(),e===S&&g.kind===`interactive-map`&&t.renderInteractiveMapForm(g,Y,y)}),__vite__mapDeps([14,1,2,3,4])).catch(e=>W(`Could not load Interactive Map editor: ${e?.message||`error`}`,!0));return;case`basic-lab`:if(dt){dt.renderBasicLabForm(t,Y);return}L.innerHTML=`<p class="studio-pane-hint">Loading BBC / Classic BASIC editor…</p>`,a(()=>import(`./basicLabEditor-BI1gTXeb.js`).then(t=>()=>{dt=t,e===S&&g.kind===`basic-lab`&&t.renderBasicLabForm(g,Y)}),[]).catch(e=>W(`Could not load BBC BASIC editor: ${e?.message||`error`}`,!0))}}let lo=!1,uo=e=>{if(e.source===z.contentWindow&&e.data&&typeof e.data==`object`){if(e.data.type===`PLAYER_READY`||e.data.type===`AST_READY`)E=!0,lo||(lo=!0,q()),N&&z.contentWindow&&z.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`);else if(e.data.type===`VISUAL_STAGE_MODE_CHANGED`)eo(!!e.data.enabled,!1);else if(e.data.type===`STUDIO_STAGE_SYNC`&&typeof e.data.astText==`string`){let t=e.data.astText;P=t,typeof e.data.svgText==`string`&&e.data.svgText.trim()&&(F=e.data.svgText),I||(Array.isArray(e.data.shapes)&&nt(g)&&(g.shapes=e.data.shapes.map(e=>({...e})),to(),A&&K()),Array.isArray(e.data.motions)&&(g.motions=e.data.motions.map(e=>({...e}))),Array.isArray(e.data.interactions)&&(g.interactions=e.data.interactions.map(e=>({...e}))),C.push(g),V(),de(g),la(),j&&U());let n=Array.isArray(e.data.motions)?e.data.motions.length:0,r=Array.isArray(e.data.shapes)?e.data.shapes.length:0,i=Array.isArray(e.data.interactions)?e.data.interactions.length:0;try{io(t,F||(w?w.svgText:``),`Visual Stage persisted · ${r} shape(s), ${n} motion(s)${i?`, ${i} click action(s)`:``}`),M&&da()}catch(e){W(`Visual Stage sync issue: ${e?.message||`Check AST syntax`}`,!0)}}else if(e.data.type===`MAP_REGION_SELECTED`&&g.kind===`interactive-map`&&g.customSvg){let t=String(e.data.id||``).trim().toLowerCase(),n=String(e.data.code||``).trim().toLowerCase(),r=g.regions.findIndex(e=>t&&e.svgId&&e.svgId.toLowerCase()===t||n&&e.code.toLowerCase()===n);r>=0&&b&&y&&b.highlightMapRegionRow(Y,y,r,g.regions[r])}else e.data.type===`CARTRIDGE_LOAD_ERROR`&&W(`Preview issue: ${String(e.data.message||`Could not mount cartridge`)}`,!0)}};window.addEventListener(`message`,uo),aa.addEventListener(`click`,()=>{eo(!N,!0)}),rt.addEventListener(`click`,()=>{let e=`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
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
)`;I=`Visual Motion Sandbox`,P=t,F=e,w&&={...w,id:`visual-motion-sandbox`,title:`Visual Motion Sandbox`,stage:`LUMINA VISUAL STUDIO`},H(),io(t,e,`Visual Motion Sandbox · 5 shapes, 4 motions`),q(),eo(!0,!1),window.setTimeout(()=>{E&&z.contentWindow&&z.contentWindow.postMessage({type:`SET_VISUAL_STAGE_MODE`,enabled:!0},`*`)},120),G(`Loaded Visual Motion Sandbox (5 :use-shape primitives + 4 zero-GC :use-motion behaviours).`)}),sa.addEventListener(`click`,()=>{E&&z.contentWindow&&z.contentWindow.postMessage({type:`OPEN_STUDIO`,tab:`ast`},`*`)}),z.addEventListener(`load`,()=>{E=!0,window.setTimeout(()=>{lo||(lo=!0,q())},150)}),ti.addEventListener(`click`,()=>{j=!j,ei.hidden=!j,ti.setAttribute(`aria-expanded`,String(j)),j&&U()}),$.querySelector(`#studio-btn-close-v270`)?.addEventListener(`click`,()=>{j=!1,ei.hidden=!0,ti.setAttribute(`aria-expanded`,`false`)});let es=e=>{M=typeof e==`boolean`?e:!M,ri.hidden=!M,ii.setAttribute(`aria-expanded`,String(M)),M&&da()};function ts(e,t){if(e){cn=!0;try{m=e.kind,g=e,h.set(m,g),X(),K(),U(),Z(),J(!0),V(),de(g),W(t)}finally{cn=!1}}}ii.addEventListener(`click`,()=>es()),$.querySelector(`#studio-btn-close-import`)?.addEventListener(`click`,()=>es(!1)),$.querySelector(`#studio-exp-audit`)?.addEventListener(`click`,()=>{es(!0),ri.scrollIntoView({behavior:`smooth`,block:`nearest`})}),$.querySelector(`#studio-remix-open-ast`)?.addEventListener(`click`,()=>{E&&z.contentWindow&&z.contentWindow.postMessage({type:`OPEN_STUDIO`,tab:`ast`},`*`)}),$.querySelector(`#studio-remix-exit`)?.addEventListener(`click`,()=>{I=null,P=null,F=null,H(),J(!0),W(`Returned to template form editor.`)}),ui.addEventListener(`click`,()=>ts(C.undo(),`Undid last edit.`)),di.addEventListener(`click`,()=>ts(C.redo(),`Redid edit.`));let ns=e=>{if(N||I||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!==`z`)return;let t=e.target?.tagName||``;/^(INPUT|TEXTAREA|SELECT)$/i.test(t)||(e.preventDefault(),e.shiftKey?ts(C.redo(),`Redid edit.`):ts(C.undo(),`Undid last edit.`))};window.addEventListener(`keydown`,ns),B.addEventListener(`click`,()=>{A=!A,ur.hidden=!A,B.setAttribute(`aria-expanded`,String(A)),A&&K()}),$.querySelector(`#studio-btn-close-shapes`)?.addEventListener(`click`,()=>{A=!1,ur.hidden=!0,B.setAttribute(`aria-expanded`,`false`)}),$.querySelector(`#studio-shapes-clear`)?.addEventListener(`click`,()=>{nt(g)&&(g.shapes=[],K(),J(!0),W(`Cleared stamped shapes from stage.`))}),lr.addEventListener(`click`,()=>{k=!k,cr.hidden=!k,lr.setAttribute(`aria-expanded`,String(k)),k&&(c?Promise.resolve(c):rn||=o(async()=>{let{createStudioNanoPanelController:e}=await import(`./nanoPanelController-t4Ehk4bd.js`);return{createStudioNanoPanelController:e}},__vite__mapDeps([15,16,4,3,17])).then(({createStudioNanoPanelController:e})=>c=e({panelEl:cr,getActiveKind:()=>m,getCurrentSpec:()=>g,setStatus:W,onApplySpec:(e,t)=>{g=e,h.set(m,g),_.activeHotspotIndex=0,v.activeZoneIndex=0,K(),Z(),J(!0),W(`Applied ${t} human-approved Nano suggestion${t===1?``:`s`} — compiled live.`)}}))).then(e=>e.ensureLoaded(!1)).catch(e=>W(`Could not load Guide Me, Nano: ${e?.message||`error`}`,!0))}),$.querySelector(`#studio-btn-close-nano`)?.addEventListener(`click`,()=>{k=!1,cr.hidden=!0,lr.setAttribute(`aria-expanded`,`false`)}),or.addEventListener(`click`,()=>{O=!O,ar.hidden=!O,or.setAttribute(`aria-expanded`,String(O)),O&&sr.focus()}),$.querySelector(`#studio-btn-cancel-notes`)?.addEventListener(`click`,()=>{O=!1,ar.hidden=!0,or.setAttribute(`aria-expanded`,`false`)}),$.querySelector(`#studio-btn-apply-notes`)?.addEventListener(`click`,()=>{let e=sr.value.trim();e?(g=function(e,t,n,r){let i=(e||``).replace(/\r\n/g,`
`).trim(),a=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(a.length===0)return p(t);let o=n||`Custom Cartridge`,s=a[0].match(/^#+\s*(.+)$/);s&&(o=s[1].trim().slice(0,72),a.shift());let x=a.map(e=>e.replace(/^[-*•\d.)]+\s*/,``).trim()).filter(Boolean),l=(r||`CUSTOM MODULE`).trim().toUpperCase().slice(0,32);if(t===`crossword`){let e=x.map(e=>{let t=e.search(/[:—–-]\s+/);if(t>1){let n=e.slice(0,t).replace(/[^a-zA-Z]/g,``).toUpperCase(),r=e.slice(t+1).replace(/^[:—–-\s]+/,``).trim();if(n.length>=3&&r)return{word:n.slice(0,12),clue:r}}let n=e.split(/\s+/)[0].replace(/[^a-zA-Z]/g,``).toUpperCase();return n.length>=3?{word:n.slice(0,12),clue:e}:null}).filter(e=>!!e).slice(0,8);return{kind:`crossword`,title:o,stage:l,words:e.length>=2?e:p(`crossword`).words}}if(t===`hotspot-diagram`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):x,r=[{x:130,y:146},{x:342,y:146},{x:238,y:240},{x:132,y:334},{x:342,y:334},{x:238,y:112}],a=(n.length>0?n:[`Point 1: Key diagram feature`,`Point 2: Secondary feature`]).slice(0,6).map((e,t)=>{let n=e.search(/[:—–-]\s+/),i=n>1?e.slice(0,n).trim():`Inspection Point ${t+1}`,a=n>1?e.slice(n+1).replace(/^[:—–-\s]+/,``).trim():e;return{label:i.slice(0,32),detail:a||i,tag:`POINT ${t+1}`,x:r[t%r.length].x,y:r[t%r.length].y}});return{kind:`hotspot-diagram`,title:o,stage:l,subtitle:`Select any numbered pin to inspect each detail`,motif:`architecture`,customSvg:t,pins:a}}if(t===`scenario-quiz`){let e=x.slice(0,5).map(e=>{let t=e.search(/[:?]\s+/),n=t>6?e.slice(0,t+1).trim():`How should you handle: ${e}?`,r=t>6?e.slice(t+1).trim():e;return{situation:n,options:[{label:r.slice(0,72)||`Follow the documented standard procedure`,correct:!0,feedback:`Correct. ${r}`},{label:`Skip this verification step to save time`,correct:!1,feedback:`Skipping required checks introduces avoidable safety or compliance risk.`},{label:`Guess informally without checking the guidance`,correct:!1,feedback:`Always verify against the approved procedure before acting.`}]}});return{kind:`scenario-quiz`,title:o,stage:l,subtitle:`Evaluate each scenario and select the best response`,questions:e}}if(t===`drag-order`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):x,r=(n.length>=2?n:[`Step 1`,`Step 2`,`Step 3`]).slice(0,6),a=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`];return{kind:`drag-order`,title:o,stage:l,subtitle:`Drag each step into the correct order`,instantCheck:!0,customSvg:t,zones:r.map((e,t)=>({id:`step-${t+1}`,label:`Step ${t+1}`,accept:`s${t+1}`,color:a[t%a.length]})),items:r.map((e,t)=>({label:e.slice(0,42),group:`s${t+1}`,hint:`Position ${t+1} in the workflow`}))}}if(t===`drag-bucket`){let e=i.match(/<svg[\s\S]*?<\/svg>/i),t=e?e[0]:void 0,n=t?i.replace(t,``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean):x,r=n.length>=2?n:[`Group A: Label 1`,`Group B: Label 2`],a=new Map;r.forEach((e,t)=>{let n=e.search(/[:—–-]\s+/);if(n>1){let t=e.slice(0,n).trim(),r=e.slice(n+1).replace(/^[:—–-\s]+/,``).trim();if(t&&r){let e=a.get(t)||[];e.push(r),a.set(t,e);return}}let r=t%2==0?`Group A`:`Group B`,i=a.get(r)||[];i.push(e),a.set(r,i)});let s=[`#38bdf8`,`#10b981`,`#fb923c`,`#a78bfa`,`#f472b6`,`#facc15`],ee=Array.from(a.entries()).slice(0,t?6:4),u=ee.map(([e],t)=>({id:`zone-${t+1}`,label:e.slice(0,26),accept:`g${t+1}`,color:s[t%s.length]})),te=ee.flatMap(([,e],t)=>e.slice(0,4).map(e=>({label:e.slice(0,38),group:`g${t+1}`})));return{kind:`drag-bucket`,title:o,stage:l,subtitle:t?`Drag each label onto the matching part of the diagram`:`Sort each card into its matching category`,instantCheck:!0,customSvg:t,zones:u,items:te.slice(0,8)}}if(t===`storybook`){let e=[`📖`,`🌟`,`🌿`,`⛵`,`🏡`,`☀️`],t=x.slice(0,6).map((t,n)=>({heading:`Page ${n+1}`,emoji:e[n%e.length],text:t}));return{kind:`storybook`,title:o,stage:l,focusSound:``,pages:t}}if(t===`interactive-map`){if(i.includes(`<svg`)||i.includes(`<path`)||i.includes(`<polygon`))return{kind:`interactive-map`,title:o,stage:l,subtitle:`Compiled directly from your pasted Bring-Your-Own SVG.`,customSvg:i,regions:[]};let e=ee(i);return e.length>=2?{kind:`interactive-map`,title:o,stage:l,subtitle:`Explore ${e.length} interactive regions, switch layers, or start Quiz Mode.`,regions:e,quizCount:Math.min(10,e.length)}:p(`interactive-map`)}if(t===`basic-lab`){let e=i.split(`
`).map(e=>e.trim()).filter(Boolean);if(e.filter(e=>/^\d+\s+[A-Za-z*]/.test(e)).length>=2){let t=/\b(?:MODE|GCOL|VDU|PROC|DEF\s+PROC|SOUND|ENVELOPE|COLOUR|PLOT|REPEAT|UNTIL)\b/i.test(i);return{kind:`basic-lab`,title:o,stage:l,dialect:t?`bbc-basic`:`classic-basic`,author:`Lumina Studio`,basicSource:e.join(`
`)}}let t=e=>e.replace(/"/g,`'`).slice(0,36),n=[`10 MODE 7`,`20 PRINT CHR$(134); "${t(o.toUpperCase())}"`,`30 PRINT STRING$(36, "-")`,...x.slice(0,12).map((e,n)=>`${40+n*10} PRINT "${t(e)}"`),`${40+Math.min(12,x.length)*10} SOUND 1, -15, 53, 8`,`${50+Math.min(12,x.length)*10} END`];return{kind:`basic-lab`,title:o,stage:l,dialect:`bbc-basic`,author:`Lumina Studio`,basicSource:n.join(`
`)}}let u=[],te=i.split(/\n\s*\n/).map(e=>e.trim()).filter(Boolean);if(te.length>=2)te.slice(0,6).forEach((e,t)=>{let n=e.split(`
`).map(e=>e.replace(/^#+\s*|^[-*•]\s*/,``).trim()).filter(Boolean),r=n[0]||`Section ${t+1}`,i=n.length>1?n.slice(1,5):[r];u.push({badge:`SLIDE ${t+1}`,heading:r.slice(0,64),bullets:i,notes:`${r}. ${i.join(` `)}`})});else{let e=Math.max(2,Math.ceil(x.length/4));for(let t=0;t<x.length&&u.length<6;t+=e){let n=x.slice(t,t+e);u.push({badge:`SLIDE ${u.length+1}`,heading:n[0].slice(0,56),bullets:n,notes:n.join(` `)})}}return{kind:`slide-deck`,title:o,stage:l,slides:u.length>0?u:p(`slide-deck`).slides}}(e,m,g.title,g.stage),h.set(m,g),_.activeHotspotIndex=0,v.activeZoneIndex=0,O=!1,ar.hidden=!0,or.setAttribute(`aria-expanded`,`false`),K(),U(),Z(),J(!0),W(`Filled form from plain notes (100% offline).`)):W(`Paste a few lines of notes first.`,!0)}),$.querySelector(`#studio-btn-sample`)?.addEventListener(`click`,()=>{I=null,P=null,F=null,H(),g=p(m),h.set(m,g),_.activeHotspotIndex=0,v.activeZoneIndex=0,c?.clearStagedProposals(),K(),U(),Z(),J(!0),W(`Loaded starter sample.`)}),R.addEventListener(`change`,()=>{ca();let e=R.value;if(!e)return;let t=le().find(t=>t.id===e);t&&(I=null,P=null,F=null,H(),m=t.spec.kind,g=JSON.parse(JSON.stringify(t.spec)),h.set(m,g),_.activeHotspotIndex=0,v.activeZoneIndex=0,C.reset(g),V(),c?.clearStagedProposals(),k&&c?.syncTemplateHints(),X(),K(),U(),Z(),J(!0),W(`Loaded draft "${g.title}".`))}),ea.addEventListener(`click`,()=>{let e=R.value;if(!e)return;let t=function(e){let t=le().find(t=>t.id===e);if(!t)return null;let n=JSON.parse(JSON.stringify(t.spec));n.title=`${n.title||`Untitled`} (Copy)`.slice(0,72);let r=`${t.id}-copy-${Date.now().toString(36).slice(-4)}`;return ue(r,n),{id:r,savedAt:new Date().toISOString(),spec:n}}(e);t&&(no(t.id),m=t.spec.kind,g=t.spec,h.set(m,g),C.reset(g),V(),X(),K(),U(),Z(),J(!0),W(`Duplicated draft as "${t.spec.title}".`))}),ta.addEventListener(`click`,()=>{let e=R.value;e&&(function(e){let t=le().filter(t=>t.id!==e);try{localStorage.setItem(oe,JSON.stringify(t))}catch{}return t}(e),no(``),W(`Deleted saved draft.`))});let Q=e?null:function(){try{let e=localStorage.getItem(se);if(!e)return null;let t=JSON.parse(e);return t&&t.spec&&typeof t.spec.kind==`string`?t:null}catch{return null}}();if(Q){let e=new Date(Q.savedAt).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`});li.textContent=`Unsaved Studio work found for "${Q.spec.title||Q.spec.kind}" (${e}).`,ci.hidden=!1,$.querySelector(`#studio-autosave-restore`)?.addEventListener(`click`,()=>{m=Q.spec.kind,g=JSON.parse(JSON.stringify(Q.spec)),h.set(m,g),C.reset(g),V(),ci.hidden=!0,X(),K(),U(),Z(),J(!0),W(`Restored unsaved work "${g.title}".`)}),$.querySelector(`#studio-autosave-dismiss`)?.addEventListener(`click`,()=>{et(),ci.hidden=!0})}let rs=i(e=>{ir.setAttribute(`aria-pressed`,String(e)),ir.textContent=e?`BSL Signing: On`:`Test BSL Avatar`,ir.classList.toggle(`is-active-bsl`,e)});ir.classList.toggle(`is-active-bsl`,s()),ir.addEventListener(`click`,()=>{if(!s())t(!0);else{n();return}let e=I&&w?.title?`${w.title}. ${w.stage||`Interactive Lumina cartridge`}.`:function(e){switch(e.kind){case`slide-deck`:{let t=e.slides[0];return t?`${e.title}. ${t.heading}. ${t.notes||t.bullets.join(` `)}`:e.title}case`hotspot-diagram`:{let t=e.pins[0];return t?`${e.title}. ${t.label}. ${t.detail}`:e.title}case`scenario-quiz`:{let t=e.questions[0];return t?`${e.title}. ${t.situation}`:e.title}case`drag-bucket`:case`drag-order`:return`${e.title}. ${e.subtitle||`Sort each card into the matching target.`}`;case`crossword`:{let t=e.words[0];return t?`${e.title}. First clue: ${t.clue}`:e.title}case`storybook`:{let t=e.pages[0];return t?`${e.title}. ${t.text}`:e.title}case`interactive-map`:{let t=e.regions[0];return t?`${e.title}. ${t.name}${t.capital?`, ${t.capital}`:``}. ${t.fact||``}`:e.title}case`basic-lab`:{let t=e.dialect===`classic-basic`?`Classic BASIC`:`BBC BASIC`;return`${e.title}. Interactive ${t} computing program running on the pure SVG Microvite monitor.`}}}(g),i=document.querySelector(`native-bsl-interpreter`)?80:480;window.setTimeout(()=>{s()&&r({subtitle:e,isSpeaking:!0})},i),G(`Procedural BSL avatar active — signing your authored content live.`)}),$.querySelector(`#studio-btn-reload`)?.addEventListener(`click`,()=>{J(!0),G(`Preview refreshed.`)});let f=()=>{let e=oo();e?G(`Saved "${e.title}" to Local Vault (${e.kb} KB .astb). Ready in Player & Classroom Beacon.`):G(`Could not compile cartridge before saving.`,!0)};$.querySelector(`#studio-btn-save-top`)?.addEventListener(`click`,f),$.querySelector(`#studio-exp-vault`)?.addEventListener(`click`,f);let is=$.querySelector(`#studio-exp-astb`);is?.addEventListener(`click`,()=>{if(J(!1,!0),!w){G(`Fix compile issues before exporting .astb.`,!0);return}let e=w;is.disabled=!0,Promise.all([o(()=>import(`./astBytecode-e0k9bCAT.js`).then(e=>e.t),__vite__mapDeps([7,3])),o(()=>import(`./localCartridgeBuilder-DxeGYNXE.js`).then(e=>e.t),__vite__mapDeps([18,3,7,19,4]))]).then(([{compileAstTextToBytecode:t},{downloadAstbBinary:n}])=>{T=t(e.astText,{svgMarkup:e.svgText});let r=(T.byteLength/1024).toFixed(1);tr.textContent=`${r} KB .astb`,n(e.id,T),G(`Downloaded ${e.id}.astb (${r} KB).`)}).catch(e=>{G(`Could not export .astb: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{is.disabled=!1})}),$.querySelector(`#studio-exp-html`)?.addEventListener(`click`,()=>{if(!E||!z.contentWindow){G(`Waiting for live preview stage to finish loading…`,!0);return}q();let e=w?.title||g.title;window.setTimeout(()=>{z.contentWindow?.postMessage({type:`EXPORT_STANDALONE_APPLET`},`*`),G(`Generated standalone offline HTML applet for "${e}".`)},150)}),$.querySelector(`#studio-exp-embed`)?.addEventListener(`click`,()=>{on=!on,na.hidden=!on,on&&ro()}),$.querySelector(`#studio-btn-copy-embed`)?.addEventListener(`click`,()=>{let e=ra.textContent||``;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>G(`Copied embed snippet to clipboard.`)).catch(()=>G(`Could not copy automatically — select the snippet below.`)):G(`Clipboard unavailable — select and copy the snippet below.`)});let as=$.querySelector(`#studio-exp-pdf`);as.addEventListener(`click`,()=>{if(J(!1,!0),!w){G(`Compile cartridge before generating PDF.`,!0);return}let e=w;as.disabled=!0,as.textContent=`Building PDF…`,Promise.all([o(()=>import(`./astBytecode-e0k9bCAT.js`).then(e=>e.t),__vite__mapDeps([7,3])),o(()=>import(`./cartridgeDocEngine-Ca50s7wV.js`),__vite__mapDeps([20,7,3,4,21,22,23])),o(()=>import(`./microPdfWriter-B4es4WlL.js`),[])]).then(([{compileAstTextToBytecode:t,decompileBytecodeToScene:n},{buildCartridgeDocModelFromScene:r},{downloadLabSheetPdf:i}])=>{let a=T||t(e.astText,{svgMarkup:e.svgText});T=a;let{bytes:o,filename:s}=i(r(n(a),{id:e.id,title:e.title,stage:e.stage,category:`Lumina Studio`,format:tt(e.kind),svgMarkup:e.svgText,astText:e.astText,sourceByteSize:a.byteLength}),{includeDiagram:!0,includeAnswerKey:!0,inkSaver:!1,allCircuitProjects:!1,activeProjectIndex:0});G(`Downloaded ${s} (${(o/1024).toFixed(1)} KB offline PDF 1.4, 0 KB fonts).`)}).catch(e=>{G(`Could not generate PDF: ${e?.message||`unexpected error`}`,!0)}).finally(()=>{as.disabled=!1,as.textContent=`A4 PDF Handout`})}),$.querySelector(`#studio-exp-open-player`)?.addEventListener(`click`,()=>{let e=oo()?.id||sn;e&&l(`media-player?preset=${encodeURIComponent(e)}`)}),$.querySelector(`#studio-btn-code-studio`)?.addEventListener(`click`,()=>{let e=oo()?.id||sn;e&&l(`media-player?preset=${encodeURIComponent(e)}&tool=create`)});let os=$.querySelector(`.studio-workspace`),ss=$.querySelector(`#studio-mobile-pane-editor`),cs=$.querySelector(`#studio-mobile-pane-preview`),ls=e=>{os&&os.setAttribute(`data-mobile-pane`,e),ss?.classList.toggle(`is-active`,e===`editor`),ss?.setAttribute(`aria-pressed`,String(e===`editor`)),cs?.classList.toggle(`is-active`,e===`preview`),cs?.setAttribute(`aria-pressed`,String(e===`preview`))};ss?.addEventListener(`click`,()=>ls(`editor`)),cs?.addEventListener(`click`,()=>ls(`preview`));let us=new MutationObserver(()=>{document.body.contains($)||(c?.destroy(),rs(),window.removeEventListener(`message`,uo),window.removeEventListener(`keydown`,ns),D!==null&&window.clearTimeout(D),us.disconnect())});return us.observe(document.body,{childList:!0,subtree:!0}),cn=!0,no(),X(),K(),la(),Z(),J(!1),cn=!1,V(),$}export{nt as a,rt as i,f as n,d as r,h as renderStudioPage,m as t};