import{B as e,R as t,b as n,v as r,z as i}from"./boot-core-wwmJdvP0.js";import{a,i as o,n as s,r as c}from"./examRevisionData-jWW2sj99.js";import{B as l,I,p,t as f}from"./ai-core-D6iOTIbE.js";import{recordAssessmentAttempt as d}from"./studentProfileStore-BJucb5Xk.js";import{t as m}from"./jotter-db-DMLS5HxK.js";var h=`stj_flashcard_mastered_ids_v1`,g=`stj_gcse_exam_drafts_v1`;function _(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function v(e){try{l(h,JSON.stringify(Array.from(e)))}catch{}}function y(e){try{l(g,JSON.stringify(e))}catch{}}function b(e,t=`en-GB`){if(typeof window<`u`){if(n({subtitle:e,isSpeaking:!0}),!(`speechSynthesis`in window))setTimeout(()=>n({isSpeaking:!1}),1500);else try{window.speechSynthesis.cancel();let r=new SpeechSynthesisUtterance(e);r.lang=t,r.rate=t===`en-GB`?.92:.85,r.onend=()=>n({isSpeaking:!1}),r.onerror=()=>n({isSpeaking:!1}),window.speechSynthesis.speak(r)}catch{n({isSpeaking:!1})}}}async function x(e,t){let n=function(e,t){let n=(t||``).toLowerCase(),r=[],i=[];for(let t of e.markPoints)t.keywords.some(e=>n.includes(e.toLowerCase()))?r.push(t.id):i.push(`${t.markLabel}: ${t.criterion}`);let a=``,o=e.commandWord.toLowerCase();o.includes(`explain`)&&!/\b(because|so|causes|therefore|since|means|leads to)\b/i.test(t)?a=`Command-word tip ("Explain"): add cause-and-effect words like "because", "therefore", or "which causes" to unlock full marks.`:o.includes(`evaluate`)&&!/\b(however|although|on the other hand|overall|conclusion|therefore)\b/i.test(t)?a=`Command-word tip ("Evaluate"): make sure you include a contrasting viewpoint ("However...") and end with an "Overall..." conclusion.`:o.includes(`compare`)&&!/\b(whereas|both|while|contrast|unlike|similar)\b/i.test(t)&&(a=`Command-word tip ("Compare"): connect similarities and differences directly using "whereas", "both", or "in contrast".`);let s=`Deterministic Mark-Scheme Check: estimated ${r.length} / ${e.marks} key points matched.`,c=i.length===0?`Strong coverage! Review the mark-scheme wording below to double-check accuracy.`:`Focus next on: ${i.slice(0,2).join(` | `)}`,l=[s,a,c].filter(Boolean).join(`
`);return{matchedIds:r,missingPoints:i,commandAdvice:a,summary:l}}(e,t);if(!f.isPromptApiAvailableSync()||!p())return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1};try{let r=e.markPoints.map(e=>`- ${e.markLabel}: ${e.criterion}`).join(`
`),i=[`GCSE Question (${e.marks} marks, Command Word: ${e.commandWord}): ${e.prompt}`,`Mark Scheme:
${r}`,`Pupil Draft:
"${t.slice(0,1200)}"`,`Deterministic estimate: ${n.matchedIds.length}/${e.marks}.`,`Give encouraging UK examiner coaching in 3 concise bullet points: (1) what marks are earned, (2) one specific missing mark-scheme point to add, (3) one tip for "${e.commandWord}". Under 75 words.`].join(`

`),a=await f.promptText({prompt:i,systemPrompt:`You are a supportive UK GCSE Examiner and classroom tutor. Be clear, encouraging, and aligned strictly to the supplied mark scheme.`,timeoutMs:12e3});if(a&&a.trim().length>12)return{matchedIds:n.matchedIds,feedback:`🤖 On-Device Examiner Coaching:
${a.trim()}`,usedNano:!0}}catch{}return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1}}function S(){let n=r(),l=document.createElement(`div`);l.className=`revision-suite-stage`,l.style.cssText=`max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;`;let p=new URLSearchParams(window.location.search),f=p.get(`tab`)||`exam`,S=f===`flashcards`?`flashcards`:f===`dictation`?`dictation`:`exam`,C=p.get(`board`)||`All`,w=C===`AQA`||C===`Edexcel`||C===`OCR`?C:`All`,T=(p.get(`subject`)||`All`).replace(/[<>"'&]/g,``),E=!1,D=a(),O=p.get(`deck`)||`gcse-science-equations`,k=p.get(`stage`)||`All`,A=!1,j=0,M=!1,N=!1,P=function(){try{let e=I(h);if(!e)return new Set;let t=JSON.parse(e);return Array.isArray(t)?new Set(t.map(String)):new Set}catch{return new Set}}(),F=function(){try{let e=I(g);if(!e)return{};let t=JSON.parse(e);return t&&typeof t==`object`?t:{}}catch{return{}}}(),u=new Set,L=new Set,R=new Set,z=new Map,B=`all`,V=0,H=!1,U=null,W=``,G=0,K=new Set,q=[`All`,...Array.from(new Set(c.map(e=>e.subject)))];function J(){return D.filter(e=>!(O!==`all`&&e.deckId!==O||k!==`All`&&e.stage!==k||A&&P.has(e.id)))}function Y(){return B===`all`?s:s.filter(e=>e.deckId===B)}function X(){if(l.innerHTML=`
      
      <header style="margin-bottom: 1.75rem;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
          <a href="${n}" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <a href="${n}learning-zone" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">Curriculum Library</a>
          <span style="color:#cbd5e1;">/</span>
          <span style="font-size:0.82rem; color:#0369a1; font-weight:700;">📝 Exam Prep &amp; Flashcards</span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div style="max-width:760px;">
            <span style="display:inline-block; font-size:0.74rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:4px;">
              AQA &bull; Edexcel &bull; OCR &bull; Active Recall &amp; Dictation
            </span>
            <h1 style="font-size:2.15rem; font-weight:800; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
              GCSE Exam Prep, Flashcards &amp; Spelling
            </h1>
            <p style="font-size:0.98rem; color:#475569; margin:0; line-height:1.55;">
              Practise 4–6 mark extended exam questions with real mark schemes and on-device tutor feedback, flip active-recall flashcards, or train with audio dictation—100% offline.
            </p>
          </div>

          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px 18px; display:flex; gap:18px; align-items:center;">
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#0369a1; line-height:1;">${c.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Exam Tasks</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#10b981; line-height:1;">${P.size}/${D.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Cards Known</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#7c3aed; line-height:1;">${s.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Audio Words</div>
            </div>
          </div>
        </div>

        <!-- Mode Tabs -->
        <div style="display:flex; gap:8px; margin-top:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px; flex-wrap:wrap;">
          <button type="button" id="rev-tab-exam" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${S===`exam`?`#0369a1`:`#cbd5e1`}; background:${S===`exam`?`#0369a1`:`#ffffff`}; color:${S===`exam`?`#ffffff`:`#334155`};">
            📝 GCSE 6-Mark Walkthroughs
          </button>
          <button type="button" id="rev-tab-flashcards" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${S===`flashcards`?`#0369a1`:`#cbd5e1`}; background:${S===`flashcards`?`#0369a1`:`#ffffff`}; color:${S===`flashcards`?`#ffffff`:`#334155`};">
            🃏 Active-Recall Flashcards
          </button>
          <button type="button" id="rev-tab-dictation" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${S===`dictation`?`#0369a1`:`#cbd5e1`}; background:${S===`dictation`?`#0369a1`:`#ffffff`}; color:${S===`dictation`?`#ffffff`:`#334155`};">
            🎧 Listen &amp; Spell Dictation
          </button>
        </div>
      </header>
    
      ${S===`exam`?function(){let e=c.filter(e=>{let t=w===`All`||e.boards.includes(w),n=T===`All`||e.subject===T;return t&&n});return`
      <!-- Exam Filters + Command Word Guide Toggle -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-size:0.8rem; font-weight:800; color:#475569;">Exam Board:</span>
            ${[`All`,`AQA`,`Edexcel`,`OCR`].map(e=>`
              <button type="button" class="exam-board-btn" data-board="${e}" style="padding:5px 12px; border-radius:999px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid ${w===e?`#0369a1`:`#cbd5e1`}; background:${w===e?`#0369a1`:`#f8fafc`}; color:${w===e?`#ffffff`:`#334155`};">
                ${e}
              </button>
            `).join(``)}
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="exam-subject-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Subject:</label>
            <select id="exam-subject-select" style="padding:5px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.82rem; font-weight:600;">
              ${q.map(e=>`<option value="${_(e)}" ${T===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>
        </div>

        <button type="button" id="btn-toggle-command-guide" style="padding:6px 14px; border-radius:8px; border:1px solid #0369a1; background:${E?`#0369a1`:`#eff6ff`}; color:${E?`#ffffff`:`#0369a1`}; font-size:0.8rem; font-weight:700; cursor:pointer;">
          📘 ${E?`Hide`:`Show`} UK Command-Word Guide
        </button>
      </section>

      ${E?`
        <section style="background:#0f172a; color:#f8fafc; border-radius:14px; padding:1.35rem; margin-bottom:1.5rem; border:1px solid #1e293b;">
          <h2 style="font-size:1.1rem; font-weight:800; margin:0 0 10px 0; color:#38bdf8;">
            UK GCSE Command Words — How Examiners Award Full Marks
          </h2>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
            ${o.map(e=>`
              <div style="background:#1e293b; border:1px solid #334155; border-radius:10px; padding:10px 12px;">
                <strong style="color:#fde047; font-size:0.9rem; display:block; margin-bottom:4px;">${_(e.word)}</strong>
                <p style="font-size:0.8rem; color:#e2e8f0; margin:0 0 6px 0; line-height:1.45;">${_(e.meaning)}</p>
                <div style="font-size:0.76rem; color:#94a3b8; line-height:1.4;"><strong>Full-mark tip:</strong> ${_(e.howToScoreFullMarks)}</div>
                <div style="font-size:0.74rem; color:#38bdf8; margin-top:4px;">Starter: <em>${_(e.starterPhrase)}</em></div>
              </div>
            `).join(``)}
          </div>
        </section>
      `:``}

      <div style="display:flex; flex-direction:column; gap:1.5rem;">
        ${e.map(e=>{let t=F[e.id]||{text:``,checkedMarkIds:[],tutorFeedback:``},r=u.has(e.id),i=L.has(e.id),a=R.has(e.id),o=z.get(e.id)||``;return`
            <article class="exam-question-card" data-qid="${_(e.id)}" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:16px; padding:1.5rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                <div>
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                    <span style="font-size:0.72rem; font-weight:800; background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:999px;">
                      ${_(e.subject)}
                    </span>
                    <span style="font-size:0.72rem; font-weight:800; background:#fef3c7; color:#92400e; padding:2px 8px; border-radius:999px;">
                      ${e.marks} Marks &bull; ${_(e.commandWord)}
                    </span>
                    <span style="font-size:0.72rem; font-weight:700; background:#f1f5f9; color:#334155; padding:2px 8px; border-radius:999px;">
                      ${e.boards.join(` / `)}
                    </span>
                    <span style="font-size:0.72rem; color:#64748b; font-weight:600;">
                      ${_(e.paperHint)} &bull; ${_(e.tier)}
                    </span>
                  </div>
                  <h2 style="font-size:1.25rem; font-weight:800; color:#0f172a; margin:0;">
                    ${_(e.topicTitle)}
                  </h2>
                </div>

                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <button type="button" class="exam-speak-btn" data-qid="${_(e.id)}" style="padding:6px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#334155; font-size:0.78rem; font-weight:700; cursor:pointer;">
                    🔊 Read Aloud + BSL
                  </button>
                  ${e.simPresetId?`
                    <a href="${n}player?preset=${encodeURIComponent(e.simPresetId)}" style="padding:6px 12px; border-radius:6px; background:#0369a1; color:#ffffff; text-decoration:none; font-size:0.78rem; font-weight:700;">
                      🎮 Open Linked Lab &rarr;
                    </a>
                  `:``}
                </div>
              </div>

              <div style="background:#f8fafc; border-left:4px solid #0369a1; padding:12px 16px; border-radius:0 10px 10px 0; margin-bottom:12px;">
                <p style="font-size:0.98rem; color:#0f172a; font-weight:600; margin:0; line-height:1.55;">
                  ${_(e.prompt)}
                </p>
                ${e.contextNote?`
                  <p style="font-size:0.78rem; color:#475569; margin:6px 0 0 0;">${_(e.contextNote)}</p>
                `:``}
              </div>

              <!-- Starter toggle + Textarea -->
              <div style="margin-bottom:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:8px;">
                  <label for="exam-textarea-${_(e.id)}" style="font-size:0.8rem; font-weight:700; color:#334155;">
                    Your Extended Response (${t.text.trim()?t.text.trim().split(/\s+/).length:0} words)
                  </label>
                  <button type="button" class="exam-starter-btn" data-qid="${_(e.id)}" style="background:none; border:none; color:#0369a1; font-size:0.78rem; font-weight:700; cursor:pointer; padding:0;">
                    💡 ${i?`Hide Sentence Starter`:`Need a Sentence Starter?`}
                  </button>
                </div>

                ${i?`
                  <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:8px 12px; margin-bottom:8px; font-size:0.82rem; color:#1e3a8a;">
                    <strong>Sentence Starter:</strong> ${_(e.sentenceStarter)}
                  </div>
                `:``}

                <textarea
                  id="exam-textarea-${_(e.id)}"
                  class="exam-draft-textarea"
                  data-qid="${_(e.id)}"
                  rows="4"
                  placeholder="Write your full GCSE answer here before checking the mark scheme..."
                  style="width:100%; box-sizing:border-box; padding:10px 12px; border-radius:10px; border:1.5px solid #cbd5e1; font-family:inherit; font-size:0.9rem; line-height:1.5; color:#0f172a; resize:vertical;"
                >${_(t.text)}</textarea>
              </div>

              <!-- Tutor / Mark Actions -->
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px;">
                <button type="button" class="exam-check-nano-btn" data-qid="${_(e.id)}" ${a?`disabled`:``} style="padding:8px 14px; border-radius:8px; border:1px solid #7c3aed; background:#7c3aed; color:#ffffff; font-size:0.82rem; font-weight:700; cursor:pointer;">
                  ${a?`⏳ Checking against mark scheme...`:`🤖 Check My Answer Against Mark Scheme`}
                </button>
                <button type="button" class="exam-model-btn" data-qid="${_(e.id)}" style="padding:8px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.82rem; font-weight:700; cursor:pointer;">
                  ${r?`🙈 Hide Model Full-Mark Answer`:`📄 Reveal Model Full-Mark Answer`}
                </button>
                <button type="button" class="exam-save-jotter-btn" data-qid="${_(e.id)}" style="padding:8px 14px; border-radius:8px; border:1px solid #059669; background:#ecfdf5; color:#065f46; font-size:0.82rem; font-weight:700; cursor:pointer;">
                  💾 Save Marks (${t.checkedMarkIds.length}/${e.marks}) &amp; Log to Jotter
                </button>
              </div>

              ${t.tutorFeedback?`
                <div style="background:#f5f3ff; border:1px solid #ddd6fe; border-radius:10px; padding:10px 14px; margin-bottom:12px; font-size:0.84rem; color:#4c1d95; white-space:pre-line; line-height:1.5;">
                  ${_(t.tutorFeedback)}
                </div>
              `:``}

              ${o?`
                <div style="background:#dcfce7; border:1px solid #86efac; border-radius:8px; padding:8px 12px; margin-bottom:12px; font-size:0.82rem; color:#166534; font-weight:700;">
                  ${_(o)}
                </div>
              `:``}

              <!-- Interactive Self-Mark Checklist -->
              <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
                  <strong style="font-size:0.82rem; color:#0f172a; text-transform:uppercase; letter-spacing:0.04em;">
                    ✓ Official Mark-Scheme Self-Check (${t.checkedMarkIds.length} / ${e.marks} Marks)
                  </strong>
                  <span style="font-size:0.75rem; color:#64748b;">Tick each point clearly explained in your answer</span>
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  ${e.markPoints.map(n=>{let r=t.checkedMarkIds.includes(n.id);return`
                      <label style="display:flex; align-items:flex-start; gap:8px; padding:6px 8px; border-radius:6px; background:${r?`#dcfce7`:`#ffffff`}; border:1px solid ${r?`#86efac`:`#e2e8f0`}; cursor:pointer; font-size:0.84rem; color:#1e293b;">
                        <input type="checkbox" class="exam-mark-checkbox" data-qid="${_(e.id)}" data-mid="${_(n.id)}" ${r?`checked`:``} style="margin-top:3px; cursor:pointer;" />
                        <span><strong>${_(n.markLabel)}:</strong> ${_(n.criterion)}</span>
                      </label>
                    `}).join(``)}
                </div>
              </div>

              ${r?`
                <div style="margin-top:12px; background:#0f172a; color:#f8fafc; border-radius:10px; padding:12px 16px;">
                  <div style="font-size:0.76rem; font-weight:800; color:#4ade80; text-transform:uppercase; margin-bottom:4px;">
                    Full-Mark Model Response (${e.marks}/${e.marks})
                  </div>
                  <p style="font-size:0.88rem; color:#e2e8f0; margin:0 0 8px 0; line-height:1.55; white-space:pre-line;">
                    ${_(e.modelAnswer)}
                  </p>
                  <div style="font-size:0.78rem; color:#fde047; border-top:1px solid #334155; padding-top:6px;">
                    <strong>Examiner Tip:</strong> ${_(e.examinerTip)}
                  </div>
                </div>
              `:``}
            </article>
          `}).join(``)}
      </div>
    `}():S===`flashcards`?function(){let e=J();j>=e.length&&(j=0);let t=e[j],n=[`All`,...Array.from(new Set(D.map(e=>e.stage)))];return`
      <!-- Flashcard Controls -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-deck-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Deck:</label>
            <select id="fc-deck-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              <option value="gcse-science-equations" ${O===`gcse-science-equations`?`selected`:``}>🔬 GCSE Science Equations &amp; Facts</option>
              <option value="catholic-theology" ${O===`catholic-theology`?`selected`:``}>✝️ GCSE Catholic Christianity Terms</option>
              <option value="mfl-core-vocab" ${O===`mfl-core-vocab`?`selected`:``}>🌍 MFL Spanish &amp; French Phrases</option>
              <option value="curriculum-mesh" ${O===`curriculum-mesh`?`selected`:``}>📚 All Curriculum Key Ideas (KS1–KS4)</option>
              <option value="all" ${O===`all`?`selected`:``}>🌟 Every Flashcard</option>
            </select>
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-stage-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Key Stage:</label>
            <select id="fc-stage-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              ${n.map(e=>`<option value="${_(e)}" ${k===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>

          <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.8rem; font-weight:700; color:#0369a1; cursor:pointer;">
            <input type="checkbox" id="fc-hide-mastered" ${A?`checked`:``} />
            <span>Hide "Got It" Cards</span>
          </label>
        </div>

        <button type="button" id="fc-reset-mastery" style="padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:0.78rem; font-weight:700; cursor:pointer;">
          ↺ Reset Card Progress
        </button>
      </section>

      ${t?`
        <div style="max-width:720px; margin:0 auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:0.84rem; color:#475569; font-weight:700;">
            <span>Card ${j+1} of ${e.length} &bull; ${_(t.subject)} (${_(t.stage)})</span>
            <span>${P.has(t.id)?`✅ Marked Got It`:`📖 Active Recall`}</span>
          </div>

          <div
            id="flashcard-surface"
            role="button"
            tabindex="0"
            aria-label="Flip flashcard"
            style="background:${M?`#0f172a`:`#ffffff`}; color:${M?`#f8fafc`:`#0f172a`}; border:2px solid ${M?`#0369a1`:`#cbd5e1`}; border-radius:18px; padding:2.5rem 2rem; min-height:240px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer; box-shadow:0 8px 24px rgba(15,23,42,0.08); transition:background 0.15s ease;"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:${M?`#38bdf8`:`#0369a1`};">
                ${M?`ANSWER / EXPLANATION`:`QUESTION / PROMPT`}
              </span>
              ${t.boards?`
                <span style="font-size:0.72rem; font-weight:700; background:${M?`#1e293b`:`#f1f5f9`}; color:${M?`#cbd5e1`:`#475569`}; padding:2px 8px; border-radius:999px;">
                  ${t.boards.join(` / `)}
                </span>
              `:``}
            </div>

            <div style="font-size:1.3rem; font-weight:800; line-height:1.5; margin:1.25rem 0; white-space:pre-line;">
              ${_(M?t.back:t.front)}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span style="font-size:0.78rem; color:${M?`#94a3b8`:`#64748b`};">
                Click card (or press Space) to flip ${M?`back to question`:`for answer`}
              </span>
              ${!M&&t.clue&&N?`
                <span style="font-size:0.8rem; color:#b45309; background:#fef3c7; padding:3px 10px; border-radius:6px; font-weight:600;">
                  💡 Clue: ${_(t.clue)}
                </span>
              `:``}
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:1rem;">
            <div style="display:flex; gap:8px;">
              <button type="button" id="fc-prev-btn" style="padding:8px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; cursor:pointer;">
                &larr; Prev
              </button>
              <button type="button" id="fc-speak-btn" style="padding:8px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-weight:700; cursor:pointer;">
                🔊 Read Aloud + BSL
              </button>
              ${!M&&t.clue?`
                <button type="button" id="fc-clue-btn" style="padding:8px 12px; border-radius:8px; border:1px solid #fde68a; background:#fffbeb; color:#92400e; font-weight:700; cursor:pointer;">
                  💡 Clue
                </button>
              `:``}
            </div>

            <div style="display:flex; gap:8px;">
              <button type="button" id="fc-again-btn" style="padding:8px 14px; border-radius:8px; border:1px solid #fca5a5; background:#fef2f2; color:#991b1b; font-weight:700; cursor:pointer;">
                🔁 Practise Again
              </button>
              <button type="button" id="fc-gotit-btn" style="padding:8px 16px; border-radius:8px; border:none; background:#16a34a; color:#ffffff; font-weight:800; cursor:pointer;">
                ✓ Got It
              </button>
            </div>
          </div>
        </div>
      `:`
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:3rem 1.5rem; text-align:center;">
          <div style="font-size:2.2rem; margin-bottom:8px;">🎉</div>
          <h2 style="margin:0 0 6px 0; font-size:1.3rem; color:#0f172a;">All cards in this filter marked "Got It"!</h2>
          <p style="margin:0 0 1rem 0; color:#64748b; font-size:0.9rem;">Uncheck "Hide Got It Cards" or switch decks to keep revising.</p>
          <button type="button" id="fc-show-all-btn" style="padding:8px 16px; border-radius:8px; border:none; background:#0369a1; color:#ffffff; font-weight:700; cursor:pointer;">
            Show All Cards Again
          </button>
        </div>
      `}
    `}():function(){let e=Y();V>=e.length&&(V=0);let t=e[V];return`
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label for="dic-deck-select" style="font-size:0.82rem; font-weight:800; color:#475569;">Spelling Deck:</label>
          <select id="dic-deck-select" style="padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
            ${[{id:`all`,title:`🌟 All Audio Spelling Decks`},{id:`science-spelling`,title:`🔬 Science Key Terms (KS2–GCSE)`},{id:`catholic-spelling`,title:`✝️ Catholic RE & Liturgy Vocabulary`},{id:`primary-spelling`,title:`📖 KS2 Statutory Spelling`},{id:`mfl-dictation`,title:`🌍 MFL Listen & Type (Spanish & French)`}].map(e=>`<option value="${e.id}" ${B===e.id?`selected`:``}>${e.title}</option>`).join(``)}
          </select>
        </div>
        <div style="font-size:0.86rem; font-weight:800; color:#166534; background:#dcfce7; border:1px solid #86efac; padding:5px 12px; border-radius:999px;">
          🎧 Dictation Score: ${G} pts
        </div>
      </section>

      ${t?`
        <div style="max-width:700px; margin:0 auto; background:#ffffff; border:1px solid #cbd5e1; border-radius:18px; padding:2rem; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
            <span style="font-size:0.78rem; font-weight:800; color:#0369a1; text-transform:uppercase;">
              ${_(t.deckTitle)} &bull; Word ${V+1} of ${e.length}
            </span>
            <span style="font-size:0.74rem; font-weight:700; color:#475569; background:#f1f5f9; padding:2px 8px; border-radius:999px;">
              ${_(t.subject)} (${_(t.stage)})
            </span>
          </div>

          <p style="font-size:0.95rem; color:#334155; margin:0 0 1rem 0; line-height:1.5;">
            Press <strong>Play Audio</strong>, listen carefully to the word or sentence, then type the exact spelling below.
          </p>

          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:1.25rem;">
            <button type="button" id="dic-play-word-btn" style="padding:10px 16px; border-radius:8px; border:none; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.88rem; cursor:pointer;">
              🔊 Play Word
            </button>
            <button type="button" id="dic-play-sentence-btn" style="padding:10px 16px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-weight:700; font-size:0.86rem; cursor:pointer;">
              🗣️ Hear in Sentence
            </button>
            <button type="button" id="dic-clue-btn" style="padding:10px 14px; border-radius:8px; border:1px solid #fde68a; background:#fffbeb; color:#92400e; font-weight:700; font-size:0.84rem; cursor:pointer;">
              💡 ${H?`Hide Clue`:`Show Spelling Clue`}
            </button>
          </div>

          ${H?`
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:8px 12px; margin-bottom:1rem; font-size:0.84rem; color:#78350f;">
              <strong>Clue:</strong> ${_(t.clue)}
            </div>
          `:``}

          <form id="dic-check-form" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:1rem;">
            <input
              type="text"
              id="dic-answer-input"
              value="${_(W)}"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="Type what you heard..."
              style="flex:1; min-width:220px; padding:10px 14px; border-radius:8px; border:1.5px solid #cbd5e1; font-size:1rem; font-weight:700; color:#0f172a;"
            />
            <button type="submit" style="padding:10px 18px; border-radius:8px; border:none; background:#16a34a; color:#ffffff; font-weight:800; font-size:0.9rem; cursor:pointer;">
              Check Spelling
            </button>
          </form>

          ${U?`
            <div style="background:${U.ok?`#dcfce7`:`#fee2e2`}; border:1px solid ${U.ok?`#86efac`:`#fca5a5`}; color:${U.ok?`#166534`:`#991b1b`}; border-radius:10px; padding:10px 14px; font-size:0.88rem; font-weight:700; margin-bottom:1rem;">
              ${_(U.msg)}
            </div>
          `:``}

          <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid #f1f5f9;">
            <button type="button" id="dic-prev-btn" style="padding:7px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; cursor:pointer;">
              &larr; Previous Word
            </button>
            <button type="button" id="dic-next-btn" style="padding:7px 16px; border-radius:8px; border:1px solid #0369a1; background:#eff6ff; color:#0369a1; font-weight:700; cursor:pointer;">
              Next Word &rarr;
            </button>
          </div>
        </div>
      `:``}
    `}()}
    `,l.querySelector(`#rev-tab-exam`)?.addEventListener(`click`,()=>{S=`exam`,X()}),l.querySelector(`#rev-tab-flashcards`)?.addEventListener(`click`,()=>{S=`flashcards`,X()}),l.querySelector(`#rev-tab-dictation`)?.addEventListener(`click`,()=>{S=`dictation`,X()}),S===`exam`){l.querySelectorAll(`.exam-board-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-board`)||`All`;w=t===`AQA`||t===`Edexcel`||t===`OCR`?t:`All`,X()})});let n=l.querySelector(`#exam-subject-select`);n?.addEventListener(`change`,()=>{T=n.value||`All`,X()}),l.querySelector(`#btn-toggle-command-guide`)?.addEventListener(`click`,()=>{E=!E,X()}),l.querySelectorAll(`.exam-speak-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``,n=c.find(e=>e.id===t);n&&b(`${n.topicTitle}. ${n.prompt}`)})}),l.querySelectorAll(`.exam-starter-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;L.has(t)?L.delete(t):L.add(t),X()})}),l.querySelectorAll(`.exam-model-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;u.has(t)?u.delete(t):u.add(t),X()})}),l.querySelectorAll(`.exam-draft-textarea`).forEach(e=>{e.addEventListener(`input`,()=>{let t=e.getAttribute(`data-qid`)||``,n=F[t]||{text:``,checkedMarkIds:[],tutorFeedback:``};n.text=e.value,F[t]=n,y(F)})}),l.querySelectorAll(`.exam-mark-checkbox`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.getAttribute(`data-qid`)||``,n=e.getAttribute(`data-mid`)||``,r=F[t]||{text:``,checkedMarkIds:[],tutorFeedback:``},i=new Set(r.checkedMarkIds);e.checked?i.add(n):i.delete(n),r.checkedMarkIds=Array.from(i),F[t]=r,y(F),X()})}),l.querySelectorAll(`.exam-check-nano-btn`).forEach(n=>{n.addEventListener(`click`,async()=>{let r=n.getAttribute(`data-qid`)||``,i=c.find(e=>e.id===r);if(!i)return;let a=F[r]||{text:``,checkedMarkIds:[],tutorFeedback:``};if(!a.text.trim()){a.tutorFeedback=`Write at least a couple of sentences first, then check against the mark scheme!`,F[r]=a,y(F),X();return}R.add(r),X();let o=await x(i,a.text);R.delete(r);let s=new Set([...a.checkedMarkIds,...o.matchedIds]);a.checkedMarkIds=Array.from(s),a.tutorFeedback=o.feedback,F[r]=a,y(F),o.matchedIds.length>=Math.ceil(i.marks/2)?e():t(),X()})}),l.querySelectorAll(`.exam-save-jotter-btn`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-qid`)||``,r=c.find(e=>e.id===n);if(!r)return;let i=F[n]||{text:``,checkedMarkIds:[],tutorFeedback:``},a=i.checkedMarkIds.length,o=a>=Math.ceil(r.marks*.6);await d({challengeId:r.id,topicId:`ks4:${r.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}:${r.topicId}`,isCorrect:o,userAnswer:`${a}/${r.marks} marks (${i.text.slice(0,80)})`}),await m({sessionId:`exam-${r.id}`,nodePath:`ks4/${r.subject.toLowerCase()}/${r.topicId}`,actor:`student`,payload:`Exam Practice (${r.boards.join(`/`)}) ${a}/${r.marks}: ${i.text||`(self-marked)`}`}).catch(()=>{}),z.set(n,`Saved ${a}/${r.marks} marks to your Student Passport & Jotter!`),e(),X()})})}else if(S===`flashcards`){let n=l.querySelector(`#fc-deck-select`);n?.addEventListener(`change`,()=>{O=n.value,j=0,M=!1,N=!1,X()});let r=l.querySelector(`#fc-stage-select`);r?.addEventListener(`change`,()=>{k=r.value,j=0,M=!1,N=!1,X()});let i=l.querySelector(`#fc-hide-mastered`);i?.addEventListener(`change`,()=>{A=i.checked,j=0,M=!1,X()}),l.querySelector(`#fc-show-all-btn`)?.addEventListener(`click`,()=>{A=!1,j=0,X()}),l.querySelector(`#fc-reset-mastery`)?.addEventListener(`click`,()=>{P.clear(),v(P),A=!1,j=0,M=!1,X()});let a=J(),o=a[j],s=()=>{M=!M,t(),X()},c=l.querySelector(`#flashcard-surface`);c?.addEventListener(`click`,s),c?.addEventListener(`keydown`,e=>{(e.key===` `||e.key===`Enter`)&&(e.preventDefault(),s())}),l.querySelector(`#fc-prev-btn`)?.addEventListener(`click`,()=>{a.length&&(j=(j-1+a.length)%a.length,M=!1,N=!1,X())}),l.querySelector(`#fc-speak-btn`)?.addEventListener(`click`,()=>{o&&b(M?o.back:o.front,!M&&o.speechLang?o.speechLang:`en-GB`)}),l.querySelector(`#fc-clue-btn`)?.addEventListener(`click`,()=>{N=!N,X()}),l.querySelector(`#fc-again-btn`)?.addEventListener(`click`,()=>{a.length&&o&&(P.delete(o.id),v(P),j=(j+1)%a.length,M=!1,N=!1,t(),X())}),l.querySelector(`#fc-gotit-btn`)?.addEventListener(`click`,()=>{if(!a.length||!o)return;let t=!P.has(o.id);P.add(o.id),v(P),t&&d({challengeId:o.id,topicId:`flashcards:${o.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:`Got It`}),e(),j=A?j:(j+1)%a.length,M=!1,N=!1,X()})}else{let t=l.querySelector(`#dic-deck-select`);t?.addEventListener(`change`,()=>{B=t.value,V=0,W=``,U=null,H=!1,X()});let n=Y(),r=n[V];l.querySelector(`#dic-play-word-btn`)?.addEventListener(`click`,()=>{r&&b(r.word,r.speechLang)}),l.querySelector(`#dic-play-sentence-btn`)?.addEventListener(`click`,()=>{r&&b(r.spokenSentence,r.speechLang)}),l.querySelector(`#dic-clue-btn`)?.addEventListener(`click`,()=>{H=!H,X()});let a=l.querySelector(`#dic-answer-input`);a?.addEventListener(`input`,()=>{W=a.value}),l.querySelector(`#dic-check-form`)?.addEventListener(`submit`,t=>{if(t.preventDefault(),!r)return;let n=(a?.value??W).trim().toLowerCase();[r.word,...r.acceptableVariants||[]].map(e=>e.toLowerCase()).includes(n)?(e(),K.has(r.id)||(K.add(r.id),G+=10,d({challengeId:r.id,topicId:`dictation:${r.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:n})),U={ok:!0,msg:`🎉 Correct! "${r.word}" is spelt accurately.`}):(i(),U={ok:!1,msg:`Not quite (${n||`blank`}). Target spelling: "${r.word}". Look closely at the letters and try the next word or retry!`}),X()}),l.querySelector(`#dic-prev-btn`)?.addEventListener(`click`,()=>{n.length&&(V=(V-1+n.length)%n.length,W=``,U=null,H=!1,X())}),l.querySelector(`#dic-next-btn`)?.addEventListener(`click`,()=>{n.length&&(V=(V+1)%n.length,W=``,U=null,H=!1,X())})}}return X(),l}export{S as default,S as renderRevisionSuitePage};