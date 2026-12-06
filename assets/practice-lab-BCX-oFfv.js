import{b as e,l as t}from"./cartridge-vault-Bc21H2XS.js";import{n,t as r}from"./curriculumMesh-DU15G7iP.js";import{n as i}from"./curriculumSimMapping-D36MBWmC.js";import{getLearnerProfile as a,recordAssessmentAttempt as o}from"./studentProfileStore---81unXm.js";import{n as s,r as c}from"./index-CQ2UPKSJ.js";import{G as l}from"./bsl-engine-DSjmjX9F.js";import{t as u}from"./nanoSiteManager-sQTOz4z8.js";function d(){let e=[],n=new Set;for(let r of t)if(r.dataPayload&&r.dataPayload.questions){let t=i(r.id,r.title,r.subject),a=t?t.presetId:void 0;for(let t of r.dataPayload.questions)n.has(t.id)||(n.add(t.id),e.push({id:t.id,stage:r.stage,subject:r.subject,unit:r.oakUnit||r.title,question:t.prompt,options:t.options,correctIndex:t.answer,hint:t.hint||`Carefully review the fundamental axioms.`,explanation:t.explanation||`Verified diagnostic response.`,simPreset:a,sourceDeck:r.title}))}for(let t of r){let r=i(t.topicId,t.topicTitle,t.subjectTitle),a=r?r.presetId:void 0,o=t.countryOrRegion?`${t.countryOrRegion}${t.packTitle?` • ${t.packTitle}`:``}`:void 0;if(t.questions&&t.questions.length>0)for(let r of t.questions)n.has(r.id)||(n.add(r.id),e.push({id:r.id,stage:t.stageTitle,subject:t.subjectTitle,unit:t.topicTitle,question:r.prompt,options:r.options,correctIndex:r.answerKey,hint:r.hint,explanation:r.explanation,simPreset:a,sourceDeck:o}));else{let r=`q_axiom_${t.packId||`oak`}_${t.stageId}_${t.topicId}`;n.has(r)||(n.add(r),e.push({id:r,stage:t.stageTitle,subject:t.subjectTitle,unit:t.topicTitle,question:`Which fundamental principle governs ${t.topicTitle}?`,options:[t.axiom,t.cognitiveTrap||`It operates in reverse without regard for foundational invariants.`,`It only applies under hypothetical lab conditions with arbitrary constants.`,`It has no observable relationship with ${t.subjectTitle}.`],correctIndex:0,hint:t.guidedStep||`Focus on the defining conceptual axiom.`,explanation:`Correct! ${t.axiom}`,simPreset:a,sourceDeck:o}))}}return e}function f(e){return e?e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`):``}function p(e,t,n){let r=String(e||``).replace(/\s+/g,` `).trim(),i=[];if(!r){for(;i.length<n;)i.push(``);return i}let a=r.split(` `),o=``;for(let e=0;e<a.length;e++){let r=a[e],s=o?`${o} ${r}`:r;if(s.length<=t)o=s;else{if(i.length===n-1){let n=[o,...a.slice(e)].filter(Boolean).join(` `);i.push(n.length>t?`${n.slice(0,Math.max(4,t-1)).trimEnd()}…`:n),o=``;break}o?(i.push(o),o=r):(i.push(r.slice(0,t)),o=r.slice(t))}}for(o&&i.length<n&&i.push(o.length>t?`${o.slice(0,Math.max(4,t-1)).trimEnd()}…`:o);i.length<n;)i.push(``);return i.slice(0,n)}function m(e){try{let t=window.AudioContext||window.webkitAudioContext;if(!t)return;let n=new t,r=n.createOscillator(),i=n.createGain();r.connect(i),i.connect(n.destination),e===`success`?(r.frequency.setValueAtTime(523.25,n.currentTime),r.frequency.exponentialRampToValueAtTime(659.25,n.currentTime+.11),i.gain.setValueAtTime(.14,n.currentTime),i.gain.exponentialRampToValueAtTime(.01,n.currentTime+.24),r.start(),r.stop(n.currentTime+.24)):(r.type=`sawtooth`,r.frequency.setValueAtTime(185,n.currentTime),r.frequency.linearRampToValueAtTime(125,n.currentTime+.2),i.gain.setValueAtTime(.11,n.currentTime),i.gain.exponentialRampToValueAtTime(.01,n.currentTime+.2),r.start(),r.stop(n.currentTime+.2))}catch{}}var h=24;function g(){let t=e(),r=document.createElement(`div`);r.className=`practice-arena-stage`,r.style.cssText=`max-width: 1120px; margin: 0 auto; padding: 1.75rem 1rem 4rem; color: #0f172a;`;let i=d(),g=new URLSearchParams(window.location.search),_=(g.get(`stage`)||g.get(`ks`)||`All`).replace(/[<>"']/g,``),v=(g.get(`subject`)||g.get(`sub`)||`All`).replace(/[<>"']/g,``),y=_||`All`,b=v||`All`,x=(g.get(`q`)||g.get(`unit`)||``).slice(0,100),S=a(),C=S.starsEarned||0,w=S.currentStreak||0,T=0,E=h,D=!1,O=0,k=0,A=0,j=new Map,M=`practice-arena-player-iframe`;function N(){return r.querySelector(`#${M}`)}function P(){let e=[`Key Stage 1`,`Key Stage 2`,`Key Stage 3`,`Key Stage 4`],t=new Set,n=new Set;i.forEach(r=>{r.stage&&!e.includes(r.stage)&&t.add(r.stage),r.subject&&n.add(r.subject)});let r=[`All`,...e,...Array.from(t)],a=[`All`,...Array.from(n).sort()];return y!==`All`&&!r.includes(y)&&t.size>0&&(y=`All`),{stages:r,subjects:a}}function F(){let e=x.toLowerCase().trim();return i.filter(t=>{let n=y===`All`||t.stage===y,r=b===`All`||t.subject===b;if(!n||!r)return!1;if(e){let n=t.question.toLowerCase().includes(e),r=t.unit.toLowerCase().includes(e),i=t.explanation.toLowerCase().includes(e),a=(t.sourceDeck||``).toLowerCase().includes(e);if(!n&&!r&&!i&&!a)return!1}return!0})}function I(e,t){if(e.length===0)return{hostMode:1,qIndex:0,qTotal:1,selectedOpt:-1,showHint:0,qScore:C,qStreak:w,hCorrect:0,hHasSim:0,hMeta:`NO MATCHING QUESTIONS`,hDeck:`ADJUST FILTERS BELOW`,hSimLabel:`Open Linked Sim →`,hPrompt1:`No questions match your current Stage, Subject, or Search filter.`,hPrompt2:`Choose "All" or clear the search box below to restore the question bank.`,hPrompt3:``,hOpt0a:`Try selecting All Stages`,hOpt0b:``,hOpt1a:`Try selecting All Subjects`,hOpt1b:``,hOpt2a:`Clear the search box`,hOpt2b:``,hOpt3a:`Click Reset filters below`,hOpt3b:``,hHint1:`Use the Stage, Subject, or Search controls directly underneath the player.`,hHint2:``,hExp1:`All 587+ curriculum questions remain available offline.`,hExp2:``,hSpeakQ:`No questions match your current filter. Try resetting the filters below.`,hSpeakExp:``};let n=Math.max(0,Math.min(e.length-1,t)),r=e[n],i=j.get(r.id),a=p(r.question,66,3),o=p(r.options[0]||``,41,2),s=p(r.options[1]||``,41,2),c=p(r.options[2]||``,41,2),l=p(r.options[3]||``,41,2),u=p(r.hint||`Review the core topic concept.`,88,2),d=p(r.explanation||`Verified curriculum explanation.`,88,2),f=`${(r.stage||`CURRICULUM`).toUpperCase()}  \u2022  ${(r.subject||`GENERAL`).toUpperCase()}  \u2022  ${(r.unit||``).toUpperCase()}`.slice(0,66),m=(r.sourceDeck||r.unit||`NATIONAL CURRICULUM DECK`).toUpperCase().slice(0,56),h=`${r.question} Option A: ${r.options[0]||``}. Option B: ${r.options[1]||``}. Option C: ${r.options[2]||``}. Option D: ${r.options[3]||``}.`;return{hostMode:1,qIndex:n,qTotal:e.length,selectedOpt:i?i.chosen:-1,showHint:0,qScore:C,qStreak:w,hCorrect:r.correctIndex,hHasSim:+!!r.simPreset,hMeta:f,hDeck:m,hSimLabel:r.simPreset?`Open Linked Sim →`:``,hPrompt1:a[0],hPrompt2:a[1],hPrompt3:a[2],hOpt0a:o[0],hOpt0b:o[1],hOpt1a:s[0],hOpt1b:s[1],hOpt2a:c[0],hOpt2b:c[1],hOpt3a:l[0],hOpt3b:l[1],hHint1:u[0],hHint2:u[1],hExp1:d[0],hExp2:d[1],hSpeakQ:h,hSpeakExp:r.explanation||``}}function L(e){let t=N();t&&t.contentWindow&&t.contentWindow.postMessage({type:`SET_VARS`,vars:e},window.location.origin)}function R(){if(!D)return;let e=F();(e.length===0||T>=e.length)&&(T=0),L(I(e,T))}function z(){let e=r.querySelector(`#score-val`),t=r.querySelector(`#streak-val`);e&&(e.textContent=String(C)),t&&(t.textContent=String(w))}function B(e){try{window.history.pushState(null,``,e),window.dispatchEvent(new PopStateEvent(`popstate`))}catch{window.location.href=e}}r.innerHTML=`
    <!-- Header -->
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:14px; margin-bottom:1.15rem;">
      <div>
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
          <a href="${f(t)}" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <a href="${f(t)}learning-zone" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">Learning Zone</a>
          <span style="color:#cbd5e1;">/</span>
          <span style="font-size:0.82rem; color:#0369a1; font-weight:700;">Practice Lab Arena</span>
        </div>
        <h1 style="font-size:2rem; font-weight:800; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em; text-wrap:balance;">
          Interactive Practice Arena
        </h1>
        <p style="font-size:0.93rem; color:#475569; margin:0; max-width:740px; line-height:1.5;">
          Master National Curriculum topics inside the interactive player with smartboard ink scratchpad, keyboard answering (1&ndash;4 / A&ndash;D), BSL signing, clues, and linked 60 FPS simulations.
        </p>
      </div>

      <!-- Score, Streak & Fullscreen Studio -->
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:7px 14px; border-radius:10px; font-size:0.85rem; font-weight:700; color:#166534; display:flex; align-items:center; gap:6px;">
          <span>&#9733;</span> Score: <span id="score-val" style="font-size:1.02rem; font-weight:800;">${f(String(C))}</span>
        </div>
        <div style="background:#fffbeb; border:1px solid #fde68a; padding:7px 14px; border-radius:10px; font-size:0.85rem; font-weight:700; color:#92400e; display:flex; align-items:center; gap:6px;">
          <span>Streak:</span> <span id="streak-val" style="font-size:1.02rem; font-weight:800;">${f(String(w))}</span>
        </div>
        <a
          href="${f(t)}player?preset=practice-arena"
          style="display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border-radius:8px; background:#0f172a; color:#f8fafc; text-decoration:none; font-weight:700; font-size:0.82rem; white-space:nowrap; border:1px solid #334155;">
          Fullscreen Studio &rarr;
        </a>
      </div>
    </div>

    <!-- Mode Switch Banner -->
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:9px 14px; margin-bottom:1.1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <span style="font-size:0.84rem; color:#334155; font-weight:600;">
        GCSE &amp; active recall tools: <strong>AQA / Edexcel / OCR</strong> 6-mark walkthroughs, flashcards, audio spelling, and overseas packs.
      </span>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <a href="${f(t)}revision?tab=exam" style="padding:5px 12px; border-radius:8px; background:#6d28d9; color:#ffffff; text-decoration:none; font-size:0.78rem; font-weight:700;">6-Mark Exam Prep</a>
        <a href="${f(t)}revision?tab=flashcards" style="padding:5px 12px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; color:#334155; text-decoration:none; font-size:0.78rem; font-weight:700;">Flashcards</a>
        <a href="${f(t)}revision?tab=dictation" style="padding:5px 12px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; color:#334155; text-decoration:none; font-size:0.78rem; font-weight:700;">Listen &amp; Spell</a>
        <a id="overseas-pack-link" href="${f(t)}curriculum-studio?tab=overseas" style="padding:5px 12px; border-radius:8px; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; text-decoration:none; font-size:0.78rem; font-weight:700;">Overseas Curriculums</a>
      </div>
    </div>

    <!-- Primary Focal Anchor: Embedded AST Practice Arena Player -->
    <div id="practice-player-frame" style="background:#0b1222; border-radius:14px; border:1px solid #1e293b; overflow:hidden; box-shadow:0 12px 32px rgba(15,23,42,0.16); margin-bottom:1.5rem;">
      <iframe
        id="${M}"
        src="${f(t)}player.html?preset=practice-arena"
        style="width:100%; height:560px; border:none; display:block;"
        title="Interactive Practice Arena Vector Player">
      </iframe>
    </div>

    <!-- Filter Toolbar & Searchable Question Directory -->
    <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem 1.35rem; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding-bottom:0.95rem; margin-bottom:0.95rem; border-bottom:1px solid #e2e8f0;">
        <div>
          <h2 style="font-size:1.08rem; font-weight:800; color:#0f172a; margin:0;">
            Curriculum Question Bank &amp; Quick Jump
          </h2>
          <div id="practice-count-summary" style="font-size:0.8rem; color:#475569; margin-top:2px;">
            Filter by Key Stage, Subject, or search terms to drive the player deck above.
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <label for="practice-stage-select" style="font-size:0.8rem; font-weight:700; color:#334155;">Stage:</label>
            <select id="practice-stage-select" style="padding:6px 10px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;"></select>
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="practice-subject-select" style="font-size:0.8rem; font-weight:700; color:#334155;">Subject:</label>
            <select id="practice-subject-select" style="padding:6px 10px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;"></select>
          </div>

          <div style="position:relative;">
            <input
              type="search"
              id="practice-search-input"
              value="${f(x)}"
              placeholder="Search questions or topics..."
              aria-label="Search practice questions"
              style="width:220px; box-sizing:border-box; padding:6px 12px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a;"
            />
          </div>

          <button
            type="button"
            id="practice-shuffle-btn"
            style="padding:6px 12px; border-radius:8px; background:#0369a1; color:#ffffff; border:none; font-size:0.8rem; font-weight:700; cursor:pointer;">
            Random Question
          </button>

          <button
            type="button"
            id="reset-practice-filters-btn"
            style="display:none; background:none; border:none; color:#0369a1; font-size:0.8rem; font-weight:700; cursor:pointer; text-decoration:underline;">
            Reset
          </button>
        </div>
      </div>

      <div id="practice-directory-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:0.7rem;"></div>

      <div id="practice-load-more-wrap" style="display:none; justify-content:center; margin-top:1.1rem;">
        <button
          type="button"
          id="practice-load-more-btn"
          style="padding:8px 18px; border-radius:8px; background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; font-size:0.82rem; font-weight:700; cursor:pointer;">
          Show more questions
        </button>
      </div>
    </section>
  `;function V(){let{stages:e,subjects:t}=P(),n=r.querySelector(`#practice-stage-select`),i=r.querySelector(`#practice-subject-select`);n&&(n.innerHTML=e.map(e=>`<option value="${f(e)}" ${e===y?`selected`:``}>${f(e)}</option>`).join(``)),i&&(i.innerHTML=t.map(e=>`<option value="${f(e)}" ${e===b?`selected`:``}>${f(e)}</option>`).join(``));let a=r.querySelector(`#overseas-pack-link`);if(a){let e=s().length;a.textContent=e>0?`Overseas Curriculums (${e})`:`Overseas Curriculums`}}function H(){let e=F();(e.length===0||T>=e.length)&&(T=0);let n=r.querySelector(`#practice-count-summary`),i=r.querySelector(`#reset-practice-filters-btn`),a=r.querySelector(`#practice-directory-grid`),o=r.querySelector(`#practice-load-more-wrap`),s=r.querySelector(`#practice-load-more-btn`),c=e.reduce((e,t)=>e+ +!!j.has(t.id),0);if(n&&(n.innerHTML=`Showing <strong>${e.length}</strong> active questions${c>0?` &middot; <strong>${c}</strong> answered this session`:``} &middot; Click any card to load it in the player above.`),i){let e=y!==`All`||b!==`All`||!!x.trim();i.style.display=e?`inline-block`:`none`}if(!a)return;if(e.length===0){a.innerHTML=`
        <div style="grid-column:1 / -1; text-align:center; padding:2.25rem 1rem; color:#475569; font-size:0.88rem;">
          No questions match this filter. Try choosing <strong>All</strong> stages or clearing the search box.
        </div>
      `,o&&(o.style.display=`none`);return}let l=e.slice(0,E);if(a.innerHTML=l.map((e,n)=>{let r=n===T,i=j.get(e.id),a=i?i.isCorrect?`<span style="font-size:0.7rem; font-weight:800; color:#166534; background:#dcfce7; border:1px solid #86efac; padding:2px 7px; border-radius:6px;">&#10003; Correct</span>`:`<span style="font-size:0.7rem; font-weight:800; color:#991b1b; background:#fee2e2; border:1px solid #fca5a5; padding:2px 7px; border-radius:6px;">Review</span>`:r?`<span style="font-size:0.7rem; font-weight:800; color:#0369a1; background:#e0f2fe; border:1px solid #7dd3fc; padding:2px 7px; border-radius:6px;">Active</span>`:``;return`
          <div
            class="practice-dir-card"
            data-q-idx="${n}"
            role="button"
            tabindex="0"
            style="display:flex; flex-direction:column; justify-content:space-between; gap:8px; padding:0.85rem 0.95rem; border-radius:10px; border:1.5px solid ${r?`#0369a1`:`#e2e8f0`}; background:${r?`#f0f9ff`:`#ffffff`}; cursor:pointer; transition:border-color 0.15s ease, background 0.15s ease;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
                <span style="font-size:0.7rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.03em;">
                  #${n+1} &middot; ${f(e.stage)} &middot; ${f(e.subject)}
                </span>
                ${a}
              </div>
              <div style="font-size:0.86rem; font-weight:700; color:#0f172a; line-height:1.4;">
                ${f(e.question)}
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.74rem; color:#475569;">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${f(e.sourceDeck||e.unit)}</span>
              ${e.simPreset?`
                <a
                  href="${f(t)}player?preset=${encodeURIComponent(e.simPreset)}"
                  class="practice-dir-sim-link"
                  style="color:#0369a1; font-weight:700; text-decoration:none; white-space:nowrap; flex-shrink:0;">
                  Sim &rarr;
                </a>
              `:``}
            </div>
          </div>
        `}).join(``),o&&s){let t=e.length-l.length;t>0?(o.style.display=`flex`,s.textContent=`Show ${Math.min(h,t)} more (${t} remaining)`):o.style.display=`none`}a.querySelectorAll(`.practice-dir-card`).forEach(e=>{let t=()=>{let t=parseInt(e.getAttribute(`data-q-idx`)||`0`,10);if(!Number.isFinite(t))return;T=t,R(),H();let n=r.querySelector(`#practice-player-frame`);n&&requestAnimationFrame(()=>{n.scrollIntoView({behavior:`smooth`,block:`nearest`})})};e.addEventListener(`click`,e=>{e.target?.closest(`.practice-dir-sim-link`)||t()}),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})})}function U(e){let t=F()[T];if(!t||e<0||e>3)return;let n=!j.has(t.id),r=e===t.correctIndex;if(m(r?`success`:`error`),n){j.set(t.id,{chosen:e,isCorrect:r});let n=(t.stage||`ks2`).toLowerCase().replace(/key stage\s+/i,`ks`).replace(/[^a-z0-9]+/g,``),i=(t.subject||`general`).toLowerCase().replace(/[^a-z0-9]+/g,`_`),a=(t.unit||t.id).toLowerCase().replace(/[^a-z0-9]+/g,`_`);o({challengeId:t.id,topicId:`${n}:${i}:${a}`,isCorrect:r,userAnswer:t.options[e]||String(e)}),r?(C+=10,w+=1):w=0,z(),L({qScore:C,qStreak:w}),H()}}function W(e){let t=F();if(t.length!==0){if(e===-1)T=(T-1+t.length)%t.length;else if(e===2&&t.length>1){let e=T;for(let n=0;n<5&&e===T;n++)e=Math.floor(Math.random()*t.length);T=e}else T=(T+1)%t.length;T>=E&&(E=Math.min(t.length,T+h)),R(),H()}}let G=e=>{let n=N();if(!n||e.source!==n.contentWindow)return;let r=e.data;if(r&&typeof r==`object`){if(r.type===`PLAYER_READY`||r.type===`SCENE_LOADED`)D=!0,R();else if(r.type===`SPEECH_START`&&typeof r.text==`string`)l({subtitle:r.text,isSpeaking:!0});else if(r.type===`SUBTITLE_UPDATE`&&typeof r.text==`string`)l({subtitle:r.text});else if(r.type===`SPEECH_END`)l({isSpeaking:!1});else if(r.type===`VARCHANGE`){if(r.name===`answerTick`){let e=Math.round(Number(r.value||0));if(e>O){O=e;let t=Math.round(Number(r.vars?.selectedOpt??-1));t>=0&&U(t)}}else if(r.name===`navTick`){let e=Math.round(Number(r.value||0));e>k&&(k=e,W(Math.round(Number(r.vars?.navDir??1))))}else if(r.name===`simTick`){let e=Math.round(Number(r.value||0));if(e>A){A=e;let n=F()[T];n?.simPreset&&B(`${t}player?preset=${encodeURIComponent(n.simPreset)}`)}}}}};window.addEventListener(`message`,G);let K=r.querySelector(`#practice-stage-select`);K?.addEventListener(`change`,()=>{y=K.value,T=0,E=h,R(),H()});let q=r.querySelector(`#practice-subject-select`);q?.addEventListener(`change`,()=>{b=q.value,T=0,E=h,R(),H()});let J=r.querySelector(`#practice-search-input`);J?.addEventListener(`input`,()=>{x=J.value,T=0,E=h,R(),H()}),r.querySelector(`#practice-shuffle-btn`)?.addEventListener(`click`,()=>{W(2)}),r.querySelector(`#reset-practice-filters-btn`)?.addEventListener(`click`,()=>{y=`All`,b=`All`,x=``,T=0,E=h,J&&(J.value=``),V(),R(),H()}),r.querySelector(`#practice-load-more-btn`)?.addEventListener(`click`,()=>{E+=h,H()});let Y=()=>{r.isConnected?(i=d(),_&&_!==`All`&&i.some(e=>e.stage===_)&&(y=_),V(),R(),H()):window.removeEventListener(`curriculum_mesh_updated`,Y)};window.addEventListener(`curriculum_mesh_updated`,Y);let X=u({getIframe:()=>N(),getActivePreset:()=>`practice-arena`}),Z=new MutationObserver(()=>{document.body.contains(r)||(window.removeEventListener(`message`,G),window.removeEventListener(`curriculum_mesh_updated`,Y),X(),Z.disconnect())});return Z.observe(document.body,{childList:!0,subtree:!0}),c().then(()=>{n()}),V(),H(),r}export{g as default,g as renderPracticePage};