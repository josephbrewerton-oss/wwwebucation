import{b as e}from"./cartridge-vault-DMAWL7PT.js";import{a as t,i as n,n as r,r as i}from"./examRevisionData-DWHCmpyt.js";import{B as a,G as o,at as s,mt as c,n as l,ot as u,st as d,vt as f}from"./bsl-engine-DSjmjX9F.js";import{recordAssessmentAttempt as p}from"./studentProfileStore---81unXm.js";import{t as m}from"./jotter-db-DMLS5HxK.js";var h=`stj_flashcard_mastered_ids_v1`,g=`stj_gcse_exam_drafts_v1`;function _(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function v(){try{let e=c(h);if(!e)return new Set;let t=JSON.parse(e);return Array.isArray(t)?new Set(t.map(String)):new Set}catch{return new Set}}function y(e){try{f(h,JSON.stringify(Array.from(e)))}catch{}}function b(){try{let e=c(g);if(!e)return{};let t=JSON.parse(e);return t&&typeof t==`object`?t:{}}catch{return{}}}function x(e){try{f(g,JSON.stringify(e))}catch{}}function S(e,t=`en-GB`){if(typeof window<`u`){if(o({subtitle:e,isSpeaking:!0}),!(`speechSynthesis`in window))setTimeout(()=>o({isSpeaking:!1}),1500);else try{window.speechSynthesis.cancel();let n=new SpeechSynthesisUtterance(e);n.lang=t,n.rate=t===`en-GB`?.92:.85,n.onend=()=>o({isSpeaking:!1}),n.onerror=()=>o({isSpeaking:!1}),window.speechSynthesis.speak(n)}catch{o({isSpeaking:!1})}}}function C(e,t){let n=(t||``).toLowerCase(),r=[],i=[];for(let t of e.markPoints)t.keywords.some(e=>n.includes(e.toLowerCase()))?r.push(t.id):i.push(`${t.markLabel}: ${t.criterion}`);let a=``,o=e.commandWord.toLowerCase();o.includes(`explain`)&&!/\b(because|so|causes|therefore|since|means|leads to)\b/i.test(t)?a=`Command-word tip ("Explain"): add cause-and-effect words like "because", "therefore", or "which causes" to unlock full marks.`:o.includes(`evaluate`)&&!/\b(however|although|on the other hand|overall|conclusion|therefore)\b/i.test(t)?a=`Command-word tip ("Evaluate"): make sure you include a contrasting viewpoint ("However...") and end with an "Overall..." conclusion.`:o.includes(`compare`)&&!/\b(whereas|both|while|contrast|unlike|similar)\b/i.test(t)&&(a=`Command-word tip ("Compare"): connect similarities and differences directly using "whereas", "both", or "in contrast".`);let s=`Deterministic Mark-Scheme Check: estimated ${r.length} / ${e.marks} key points matched.`,c=i.length===0?`Strong coverage! Review the mark-scheme wording below to double-check accuracy.`:`Focus next on: ${i.slice(0,2).join(` | `)}`,l=[s,a,c].filter(Boolean).join(`
`);return{matchedIds:r,missingPoints:i,commandAdvice:a,summary:l}}async function ee(e,t){let n=C(e,t);if(!l.isPromptApiAvailableSync()||!a())return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1};try{let r=e.markPoints.map(e=>`- ${e.markLabel}: ${e.criterion}`).join(`
`),i=[`GCSE Question (${e.marks} marks, Command Word: ${e.commandWord}): ${e.prompt}`,`Mark Scheme:\n${r}`,`Pupil Draft:\n"${t.slice(0,1200)}"`,`Deterministic estimate: ${n.matchedIds.length}/${e.marks}.`,`Give encouraging UK examiner coaching in 3 concise bullet points: (1) what marks are earned, (2) one specific missing mark-scheme point to add, (3) one tip for "${e.commandWord}". Under 75 words.`].join(`

`),a=await l.promptText({prompt:i,systemPrompt:`You are a supportive UK GCSE Examiner and classroom tutor. Be clear, encouraging, and aligned strictly to the supplied mark scheme.`,timeoutMs:12e3});if(a&&a.trim().length>12)return{matchedIds:n.matchedIds,feedback:`🤖 On-Device Examiner Coaching:\n${a.trim()}`,usedNano:!0}}catch{}return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1}}function w(){let a=e(),o=document.createElement(`div`);o.className=`revision-suite-stage`,o.style.cssText=`max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;`;let c=new URLSearchParams(window.location.search),l=c.get(`tab`)||`exam`,f=l===`flashcards`?`flashcards`:l===`dictation`?`dictation`:`exam`,h=c.get(`board`)||`All`,g=h===`AQA`||h===`Edexcel`||h===`OCR`?h:`All`,C=(c.get(`subject`)||`All`).replace(/[<>"'&]/g,``),w=!1,T=t(),E=c.get(`deck`)||`gcse-science-equations`,D=c.get(`stage`)||`All`,O=!1,k=0,A=!1,j=!1,M=v(),N=b(),P=new Set,F=new Set,I=new Set,L=new Map,R=`all`,z=0,B=!1,V=null,H=``,U=0,W=new Set,G=[`All`,...Array.from(new Set(i.map(e=>e.subject)))];function K(){return i.filter(e=>{let t=g===`All`||e.boards.includes(g),n=C===`All`||e.subject===C;return t&&n})}function q(){return T.filter(e=>!(E!==`all`&&e.deckId!==E||D!==`All`&&e.stage!==D||O&&M.has(e.id)))}function J(){return R===`all`?r:r.filter(e=>e.deckId===R)}function Y(){return`
      <header style="margin-bottom: 1.75rem;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
          <a href="${a}" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <a href="${a}learning-zone" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">Curriculum Library</a>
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
              <div style="font-size:1.3rem; font-weight:800; color:#0369a1; line-height:1;">${i.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Exam Tasks</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#10b981; line-height:1;">${M.size}/${T.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Cards Known</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#7c3aed; line-height:1;">${r.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Audio Words</div>
            </div>
          </div>
        </div>

        <!-- Mode Tabs -->
        <div style="display:flex; gap:8px; margin-top:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px; flex-wrap:wrap;">
          <button type="button" id="rev-tab-exam" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${f===`exam`?`#0369a1`:`#cbd5e1`}; background:${f===`exam`?`#0369a1`:`#ffffff`}; color:${f===`exam`?`#ffffff`:`#334155`};">
            📝 GCSE 6-Mark Walkthroughs
          </button>
          <button type="button" id="rev-tab-flashcards" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${f===`flashcards`?`#0369a1`:`#cbd5e1`}; background:${f===`flashcards`?`#0369a1`:`#ffffff`}; color:${f===`flashcards`?`#ffffff`:`#334155`};">
            🃏 Active-Recall Flashcards
          </button>
          <button type="button" id="rev-tab-dictation" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${f===`dictation`?`#0369a1`:`#cbd5e1`}; background:${f===`dictation`?`#0369a1`:`#ffffff`}; color:${f===`dictation`?`#ffffff`:`#334155`};">
            🎧 Listen &amp; Spell Dictation
          </button>
        </div>
      </header>
    `}function X(){let e=K();return`
      <!-- Exam Filters + Command Word Guide Toggle -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-size:0.8rem; font-weight:800; color:#475569;">Exam Board:</span>
            ${[`All`,`AQA`,`Edexcel`,`OCR`].map(e=>`
              <button type="button" class="exam-board-btn" data-board="${e}" style="padding:5px 12px; border-radius:999px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid ${g===e?`#0369a1`:`#cbd5e1`}; background:${g===e?`#0369a1`:`#f8fafc`}; color:${g===e?`#ffffff`:`#334155`};">
                ${e}
              </button>
            `).join(``)}
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="exam-subject-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Subject:</label>
            <select id="exam-subject-select" style="padding:5px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.82rem; font-weight:600;">
              ${G.map(e=>`<option value="${_(e)}" ${C===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>
        </div>

        <button type="button" id="btn-toggle-command-guide" style="padding:6px 14px; border-radius:8px; border:1px solid #0369a1; background:${w?`#0369a1`:`#eff6ff`}; color:${w?`#ffffff`:`#0369a1`}; font-size:0.8rem; font-weight:700; cursor:pointer;">
          📘 ${w?`Hide`:`Show`} UK Command-Word Guide
        </button>
      </section>

      ${w?`
        <section style="background:#0f172a; color:#f8fafc; border-radius:14px; padding:1.35rem; margin-bottom:1.5rem; border:1px solid #1e293b;">
          <h2 style="font-size:1.1rem; font-weight:800; margin:0 0 10px 0; color:#38bdf8;">
            UK GCSE Command Words — How Examiners Award Full Marks
          </h2>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
            ${n.map(e=>`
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
        ${e.map(e=>{let t=N[e.id]||{text:``,checkedMarkIds:[],tutorFeedback:``},n=P.has(e.id),r=F.has(e.id),i=I.has(e.id),o=L.get(e.id)||``;return`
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
                    <a href="${a}player?preset=${encodeURIComponent(e.simPresetId)}" style="padding:6px 12px; border-radius:6px; background:#0369a1; color:#ffffff; text-decoration:none; font-size:0.78rem; font-weight:700;">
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
                    💡 ${r?`Hide Sentence Starter`:`Need a Sentence Starter?`}
                  </button>
                </div>

                ${r?`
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
                <button type="button" class="exam-check-nano-btn" data-qid="${_(e.id)}" ${i?`disabled`:``} style="padding:8px 14px; border-radius:8px; border:1px solid #7c3aed; background:#7c3aed; color:#ffffff; font-size:0.82rem; font-weight:700; cursor:pointer;">
                  ${i?`⏳ Checking against mark scheme...`:`🤖 Check My Answer Against Mark Scheme`}
                </button>
                <button type="button" class="exam-model-btn" data-qid="${_(e.id)}" style="padding:8px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.82rem; font-weight:700; cursor:pointer;">
                  ${n?`🙈 Hide Model Full-Mark Answer`:`📄 Reveal Model Full-Mark Answer`}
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

              ${n?`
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
    `}function Z(){let e=q();k>=e.length&&(k=0);let t=e[k],n=[`All`,...Array.from(new Set(T.map(e=>e.stage)))];return`
      <!-- Flashcard Controls -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-deck-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Deck:</label>
            <select id="fc-deck-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              <option value="gcse-science-equations" ${E===`gcse-science-equations`?`selected`:``}>🔬 GCSE Science Equations &amp; Facts</option>
              <option value="catholic-theology" ${E===`catholic-theology`?`selected`:``}>✝️ GCSE Catholic Christianity Terms</option>
              <option value="mfl-core-vocab" ${E===`mfl-core-vocab`?`selected`:``}>🌍 MFL Spanish &amp; French Phrases</option>
              <option value="curriculum-mesh" ${E===`curriculum-mesh`?`selected`:``}>📚 All Curriculum Key Ideas (KS1–KS4)</option>
              <option value="all" ${E===`all`?`selected`:``}>🌟 Every Flashcard</option>
            </select>
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-stage-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Key Stage:</label>
            <select id="fc-stage-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              ${n.map(e=>`<option value="${_(e)}" ${D===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>

          <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.8rem; font-weight:700; color:#0369a1; cursor:pointer;">
            <input type="checkbox" id="fc-hide-mastered" ${O?`checked`:``} />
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
            <span>Card ${k+1} of ${e.length} &bull; ${_(t.subject)} (${_(t.stage)})</span>
            <span>${M.has(t.id)?`✅ Marked Got It`:`📖 Active Recall`}</span>
          </div>

          <div
            id="flashcard-surface"
            role="button"
            tabindex="0"
            aria-label="Flip flashcard"
            style="background:${A?`#0f172a`:`#ffffff`}; color:${A?`#f8fafc`:`#0f172a`}; border:2px solid ${A?`#0369a1`:`#cbd5e1`}; border-radius:18px; padding:2.5rem 2rem; min-height:240px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer; box-shadow:0 8px 24px rgba(15,23,42,0.08); transition:background 0.15s ease;"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:${A?`#38bdf8`:`#0369a1`};">
                ${A?`ANSWER / EXPLANATION`:`QUESTION / PROMPT`}
              </span>
              ${t.boards?`
                <span style="font-size:0.72rem; font-weight:700; background:${A?`#1e293b`:`#f1f5f9`}; color:${A?`#cbd5e1`:`#475569`}; padding:2px 8px; border-radius:999px;">
                  ${t.boards.join(` / `)}
                </span>
              `:``}
            </div>

            <div style="font-size:1.3rem; font-weight:800; line-height:1.5; margin:1.25rem 0; white-space:pre-line;">
              ${_(A?t.back:t.front)}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span style="font-size:0.78rem; color:${A?`#94a3b8`:`#64748b`};">
                Click card (or press Space) to flip ${A?`back to question`:`for answer`}
              </span>
              ${!A&&t.clue&&j?`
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
              ${!A&&t.clue?`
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
    `}function Q(){let e=J();z>=e.length&&(z=0);let t=e[z];return`
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label for="dic-deck-select" style="font-size:0.82rem; font-weight:800; color:#475569;">Spelling Deck:</label>
          <select id="dic-deck-select" style="padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
            ${[{id:`all`,title:`🌟 All Audio Spelling Decks`},{id:`science-spelling`,title:`🔬 Science Key Terms (KS2–GCSE)`},{id:`catholic-spelling`,title:`✝️ Catholic RE & Liturgy Vocabulary`},{id:`primary-spelling`,title:`📖 KS2 Statutory Spelling`},{id:`mfl-dictation`,title:`🌍 MFL Listen & Type (Spanish & French)`}].map(e=>`<option value="${e.id}" ${R===e.id?`selected`:``}>${e.title}</option>`).join(``)}
          </select>
        </div>
        <div style="font-size:0.86rem; font-weight:800; color:#166534; background:#dcfce7; border:1px solid #86efac; padding:5px 12px; border-radius:999px;">
          🎧 Dictation Score: ${U} pts
        </div>
      </section>

      ${t?`
        <div style="max-width:700px; margin:0 auto; background:#ffffff; border:1px solid #cbd5e1; border-radius:18px; padding:2rem; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
            <span style="font-size:0.78rem; font-weight:800; color:#0369a1; text-transform:uppercase;">
              ${_(t.deckTitle)} &bull; Word ${z+1} of ${e.length}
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
              💡 ${B?`Hide Clue`:`Show Spelling Clue`}
            </button>
          </div>

          ${B?`
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:8px 12px; margin-bottom:1rem; font-size:0.84rem; color:#78350f;">
              <strong>Clue:</strong> ${_(t.clue)}
            </div>
          `:``}

          <form id="dic-check-form" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:1rem;">
            <input
              type="text"
              id="dic-answer-input"
              value="${_(H)}"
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

          ${V?`
            <div style="background:${V.ok?`#dcfce7`:`#fee2e2`}; border:1px solid ${V.ok?`#86efac`:`#fca5a5`}; color:${V.ok?`#166534`:`#991b1b`}; border-radius:10px; padding:10px 14px; font-size:0.88rem; font-weight:700; margin-bottom:1rem;">
              ${_(V.msg)}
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
    `}function $(){if(o.innerHTML=`
      ${Y()}
      ${f===`exam`?X():f===`flashcards`?Z():Q()}
    `,o.querySelector(`#rev-tab-exam`)?.addEventListener(`click`,()=>{f=`exam`,$()}),o.querySelector(`#rev-tab-flashcards`)?.addEventListener(`click`,()=>{f=`flashcards`,$()}),o.querySelector(`#rev-tab-dictation`)?.addEventListener(`click`,()=>{f=`dictation`,$()}),f===`exam`){o.querySelectorAll(`.exam-board-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-board`)||`All`;g=t===`AQA`||t===`Edexcel`||t===`OCR`?t:`All`,$()})});let e=o.querySelector(`#exam-subject-select`);e?.addEventListener(`change`,()=>{C=e.value||`All`,$()}),o.querySelector(`#btn-toggle-command-guide`)?.addEventListener(`click`,()=>{w=!w,$()}),o.querySelectorAll(`.exam-speak-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``,n=i.find(e=>e.id===t);n&&S(`${n.topicTitle}. ${n.prompt}`)})}),o.querySelectorAll(`.exam-starter-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;F.has(t)?F.delete(t):F.add(t),$()})}),o.querySelectorAll(`.exam-model-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;P.has(t)?P.delete(t):P.add(t),$()})}),o.querySelectorAll(`.exam-draft-textarea`).forEach(e=>{e.addEventListener(`input`,()=>{let t=e.getAttribute(`data-qid`)||``,n=N[t]||{text:``,checkedMarkIds:[],tutorFeedback:``};n.text=e.value,N[t]=n,x(N)})}),o.querySelectorAll(`.exam-mark-checkbox`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.getAttribute(`data-qid`)||``,n=e.getAttribute(`data-mid`)||``,r=N[t]||{text:``,checkedMarkIds:[],tutorFeedback:``},i=new Set(r.checkedMarkIds);e.checked?i.add(n):i.delete(n),r.checkedMarkIds=Array.from(i),N[t]=r,x(N),$()})}),o.querySelectorAll(`.exam-check-nano-btn`).forEach(e=>{e.addEventListener(`click`,async()=>{let t=e.getAttribute(`data-qid`)||``,n=i.find(e=>e.id===t);if(!n)return;let r=N[t]||{text:``,checkedMarkIds:[],tutorFeedback:``};if(!r.text.trim()){r.tutorFeedback=`Write at least a couple of sentences first, then check against the mark scheme!`,N[t]=r,x(N),$();return}I.add(t),$();let a=await ee(n,r.text);I.delete(t);let o=new Set([...r.checkedMarkIds,...a.matchedIds]);r.checkedMarkIds=Array.from(o),r.tutorFeedback=a.feedback,N[t]=r,x(N),a.matchedIds.length>=Math.ceil(n.marks/2)?d():s(),$()})}),o.querySelectorAll(`.exam-save-jotter-btn`).forEach(e=>{e.addEventListener(`click`,async()=>{let t=e.getAttribute(`data-qid`)||``,n=i.find(e=>e.id===t);if(!n)return;let r=N[t]||{text:``,checkedMarkIds:[],tutorFeedback:``},a=r.checkedMarkIds.length,o=a>=Math.ceil(n.marks*.6);await p({challengeId:n.id,topicId:`ks4:${n.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}:${n.topicId}`,isCorrect:o,userAnswer:`${a}/${n.marks} marks (${r.text.slice(0,80)})`}),await m({sessionId:`exam-${n.id}`,nodePath:`ks4/${n.subject.toLowerCase()}/${n.topicId}`,actor:`student`,payload:`Exam Practice (${n.boards.join(`/`)}) ${a}/${n.marks}: ${r.text||`(self-marked)`}`}).catch(()=>{}),L.set(t,`Saved ${a}/${n.marks} marks to your Student Passport & Jotter!`),d(),$()})})}else if(f===`flashcards`){let e=o.querySelector(`#fc-deck-select`);e?.addEventListener(`change`,()=>{E=e.value,k=0,A=!1,j=!1,$()});let t=o.querySelector(`#fc-stage-select`);t?.addEventListener(`change`,()=>{D=t.value,k=0,A=!1,j=!1,$()});let n=o.querySelector(`#fc-hide-mastered`);n?.addEventListener(`change`,()=>{O=n.checked,k=0,A=!1,$()}),o.querySelector(`#fc-show-all-btn`)?.addEventListener(`click`,()=>{O=!1,k=0,$()}),o.querySelector(`#fc-reset-mastery`)?.addEventListener(`click`,()=>{M.clear(),y(M),O=!1,k=0,A=!1,$()});let r=q(),i=r[k],a=()=>{A=!A,s(),$()},c=o.querySelector(`#flashcard-surface`);c?.addEventListener(`click`,a),c?.addEventListener(`keydown`,e=>{let t=e;(t.key===` `||t.key===`Enter`)&&(t.preventDefault(),a())}),o.querySelector(`#fc-prev-btn`)?.addEventListener(`click`,()=>{r.length&&(k=(k-1+r.length)%r.length,A=!1,j=!1,$())}),o.querySelector(`#fc-speak-btn`)?.addEventListener(`click`,()=>{i&&S(A?i.back:i.front,!A&&i.speechLang?i.speechLang:`en-GB`)}),o.querySelector(`#fc-clue-btn`)?.addEventListener(`click`,()=>{j=!j,$()}),o.querySelector(`#fc-again-btn`)?.addEventListener(`click`,()=>{r.length&&i&&(M.delete(i.id),y(M),k=(k+1)%r.length,A=!1,j=!1,s(),$())}),o.querySelector(`#fc-gotit-btn`)?.addEventListener(`click`,()=>{if(!r.length||!i)return;let e=!M.has(i.id);M.add(i.id),y(M),e&&p({challengeId:i.id,topicId:`flashcards:${i.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:`Got It`}),d(),k=O?k:(k+1)%r.length,A=!1,j=!1,$()})}else{let e=o.querySelector(`#dic-deck-select`);e?.addEventListener(`change`,()=>{R=e.value,z=0,H=``,V=null,B=!1,$()});let t=J(),n=t[z];o.querySelector(`#dic-play-word-btn`)?.addEventListener(`click`,()=>{n&&S(n.word,n.speechLang)}),o.querySelector(`#dic-play-sentence-btn`)?.addEventListener(`click`,()=>{n&&S(n.spokenSentence,n.speechLang)}),o.querySelector(`#dic-clue-btn`)?.addEventListener(`click`,()=>{B=!B,$()});let r=o.querySelector(`#dic-answer-input`);r?.addEventListener(`input`,()=>{H=r.value}),o.querySelector(`#dic-check-form`)?.addEventListener(`submit`,e=>{if(e.preventDefault(),!n)return;let t=(r?.value??H).trim().toLowerCase();[n.word,...n.acceptableVariants||[]].map(e=>e.toLowerCase()).includes(t)?(d(),W.has(n.id)||(W.add(n.id),U+=10,p({challengeId:n.id,topicId:`dictation:${n.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:t})),V={ok:!0,msg:`🎉 Correct! "${n.word}" is spelt accurately.`}):(u(),V={ok:!1,msg:`Not quite (${t||`blank`}). Target spelling: "${n.word}". Look closely at the letters and try the next word or retry!`}),$()}),o.querySelector(`#dic-prev-btn`)?.addEventListener(`click`,()=>{t.length&&(z=(z-1+t.length)%t.length,H=``,V=null,B=!1,$())}),o.querySelector(`#dic-next-btn`)?.addEventListener(`click`,()=>{t.length&&(z=(z+1)%t.length,H=``,V=null,B=!1,$())})}}return $(),o}export{w as default,w as renderRevisionSuitePage};