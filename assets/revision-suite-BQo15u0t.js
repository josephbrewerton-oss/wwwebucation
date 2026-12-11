import{F as e,H as t,K as n,N as r,P as i,h as a,p as o}from"./boot-core-BvpNWfoG.js";import{a as s,i as c,n as l,r as u}from"./examRevisionData-DhBhyx3Q.js";import{recordAssessmentAttempt as d}from"./studentProfileStore-Cx7FmI4_.js";import{t as f}from"./jotter-db-DMLS5HxK.js";import{B as p,n as m}from"./bsl-engine-Ck4KVPXC.js";var h=`stj_flashcard_mastered_ids_v1`,g=`stj_gcse_exam_drafts_v1`;function _(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function v(){try{let e=t(h);if(!e)return new Set;let n=JSON.parse(e);return Array.isArray(n)?new Set(n.map(String)):new Set}catch{return new Set}}function y(e){try{n(h,JSON.stringify(Array.from(e)))}catch{}}function b(){try{let e=t(g);if(!e)return{};let n=JSON.parse(e);return n&&typeof n==`object`?n:{}}catch{return{}}}function x(e){try{n(g,JSON.stringify(e))}catch{}}function S(e,t=`en-GB`){if(typeof window<`u`){if(a({subtitle:e,isSpeaking:!0}),!(`speechSynthesis`in window))setTimeout(()=>a({isSpeaking:!1}),1500);else try{window.speechSynthesis.cancel();let n=new SpeechSynthesisUtterance(e);n.lang=t,n.rate=t===`en-GB`?.92:.85,n.onend=()=>a({isSpeaking:!1}),n.onerror=()=>a({isSpeaking:!1}),window.speechSynthesis.speak(n)}catch{a({isSpeaking:!1})}}}function C(e,t){let n=(t||``).toLowerCase(),r=[],i=[];for(let t of e.markPoints)t.keywords.some(e=>n.includes(e.toLowerCase()))?r.push(t.id):i.push(`${t.markLabel}: ${t.criterion}`);let a=``,o=e.commandWord.toLowerCase();o.includes(`explain`)&&!/\b(because|so|causes|therefore|since|means|leads to)\b/i.test(t)?a=`Command-word tip ("Explain"): add cause-and-effect words like "because", "therefore", or "which causes" to unlock full marks.`:o.includes(`evaluate`)&&!/\b(however|although|on the other hand|overall|conclusion|therefore)\b/i.test(t)?a=`Command-word tip ("Evaluate"): make sure you include a contrasting viewpoint ("However...") and end with an "Overall..." conclusion.`:o.includes(`compare`)&&!/\b(whereas|both|while|contrast|unlike|similar)\b/i.test(t)&&(a=`Command-word tip ("Compare"): connect similarities and differences directly using "whereas", "both", or "in contrast".`);let s=`Deterministic Mark-Scheme Check: estimated ${r.length} / ${e.marks} key points matched.`,c=i.length===0?`Strong coverage! Review the mark-scheme wording below to double-check accuracy.`:`Focus next on: ${i.slice(0,2).join(` | `)}`,l=[s,a,c].filter(Boolean).join(`
`);return{matchedIds:r,missingPoints:i,commandAdvice:a,summary:l}}async function w(e,t){let n=C(e,t);if(!m.isPromptApiAvailableSync()||!p())return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1};try{let r=e.markPoints.map(e=>`- ${e.markLabel}: ${e.criterion}`).join(`
`),i=[`GCSE Question (${e.marks} marks, Command Word: ${e.commandWord}): ${e.prompt}`,`Mark Scheme:\n${r}`,`Pupil Draft:\n"${t.slice(0,1200)}"`,`Deterministic estimate: ${n.matchedIds.length}/${e.marks}.`,`Give encouraging UK examiner coaching in 3 concise bullet points: (1) what marks are earned, (2) one specific missing mark-scheme point to add, (3) one tip for "${e.commandWord}". Under 75 words.`].join(`

`),a=await m.promptText({prompt:i,systemPrompt:`You are a supportive UK GCSE Examiner and classroom tutor. Be clear, encouraging, and aligned strictly to the supplied mark scheme.`,timeoutMs:12e3});if(a&&a.trim().length>12)return{matchedIds:n.matchedIds,feedback:`🤖 On-Device Examiner Coaching:\n${a.trim()}`,usedNano:!0}}catch{}return{matchedIds:n.matchedIds,feedback:n.summary,usedNano:!1}}function T(){let t=o(),n=document.createElement(`div`);n.className=`revision-suite-stage`,n.style.cssText=`max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;`;let a=new URLSearchParams(window.location.search),p=a.get(`tab`)||`exam`,m=p===`flashcards`?`flashcards`:p===`dictation`?`dictation`:`exam`,h=a.get(`board`)||`All`,g=h===`AQA`||h===`Edexcel`||h===`OCR`?h:`All`,C=(a.get(`subject`)||`All`).replace(/[<>"'&]/g,``),T=!1,E=s(),D=a.get(`deck`)||`gcse-science-equations`,O=a.get(`stage`)||`All`,k=!1,A=0,j=!1,M=!1,N=v(),P=b(),F=new Set,I=new Set,L=new Set,R=new Map,z=`all`,B=0,V=!1,H=null,U=``,W=0,G=new Set,K=[`All`,...Array.from(new Set(u.map(e=>e.subject)))];function q(){return u.filter(e=>{let t=g===`All`||e.boards.includes(g),n=C===`All`||e.subject===C;return t&&n})}function J(){return E.filter(e=>!(D!==`all`&&e.deckId!==D||O!==`All`&&e.stage!==O||k&&N.has(e.id)))}function Y(){return z===`all`?l:l.filter(e=>e.deckId===z)}function X(){return`
      <header style="margin-bottom: 1.75rem;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
          <a href="${t}" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <a href="${t}learning-zone" style="font-size:0.82rem; color:#64748b; text-decoration:none; font-weight:600;">Curriculum Library</a>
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
              <div style="font-size:1.3rem; font-weight:800; color:#0369a1; line-height:1;">${u.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Exam Tasks</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#10b981; line-height:1;">${N.size}/${E.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Cards Known</div>
            </div>
            <div style="width:1px; height:28px; background:#e2e8f0;"></div>
            <div>
              <div style="font-size:1.3rem; font-weight:800; color:#7c3aed; line-height:1;">${l.length}</div>
              <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase;">Audio Words</div>
            </div>
          </div>
        </div>

        <!-- Mode Tabs -->
        <div style="display:flex; gap:8px; margin-top:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px; flex-wrap:wrap;">
          <button type="button" id="rev-tab-exam" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${m===`exam`?`#0369a1`:`#cbd5e1`}; background:${m===`exam`?`#0369a1`:`#ffffff`}; color:${m===`exam`?`#ffffff`:`#334155`};">
            📝 GCSE 6-Mark Walkthroughs
          </button>
          <button type="button" id="rev-tab-flashcards" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${m===`flashcards`?`#0369a1`:`#cbd5e1`}; background:${m===`flashcards`?`#0369a1`:`#ffffff`}; color:${m===`flashcards`?`#ffffff`:`#334155`};">
            🃏 Active-Recall Flashcards
          </button>
          <button type="button" id="rev-tab-dictation" style="padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer; border:1px solid ${m===`dictation`?`#0369a1`:`#cbd5e1`}; background:${m===`dictation`?`#0369a1`:`#ffffff`}; color:${m===`dictation`?`#ffffff`:`#334155`};">
            🎧 Listen &amp; Spell Dictation
          </button>
        </div>
      </header>
    `}function Z(){let e=q();return`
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
              ${K.map(e=>`<option value="${_(e)}" ${C===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>
        </div>

        <button type="button" id="btn-toggle-command-guide" style="padding:6px 14px; border-radius:8px; border:1px solid #0369a1; background:${T?`#0369a1`:`#eff6ff`}; color:${T?`#ffffff`:`#0369a1`}; font-size:0.8rem; font-weight:700; cursor:pointer;">
          📘 ${T?`Hide`:`Show`} UK Command-Word Guide
        </button>
      </section>

      ${T?`
        <section style="background:#0f172a; color:#f8fafc; border-radius:14px; padding:1.35rem; margin-bottom:1.5rem; border:1px solid #1e293b;">
          <h2 style="font-size:1.1rem; font-weight:800; margin:0 0 10px 0; color:#38bdf8;">
            UK GCSE Command Words — How Examiners Award Full Marks
          </h2>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
            ${c.map(e=>`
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
        ${e.map(e=>{let n=P[e.id]||{text:``,checkedMarkIds:[],tutorFeedback:``},r=F.has(e.id),i=I.has(e.id),a=L.has(e.id),o=R.get(e.id)||``;return`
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
                    <a href="${t}player?preset=${encodeURIComponent(e.simPresetId)}" style="padding:6px 12px; border-radius:6px; background:#0369a1; color:#ffffff; text-decoration:none; font-size:0.78rem; font-weight:700;">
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
                    Your Extended Response (${n.text.trim()?n.text.trim().split(/\s+/).length:0} words)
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
                >${_(n.text)}</textarea>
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
                  💾 Save Marks (${n.checkedMarkIds.length}/${e.marks}) &amp; Log to Jotter
                </button>
              </div>

              ${n.tutorFeedback?`
                <div style="background:#f5f3ff; border:1px solid #ddd6fe; border-radius:10px; padding:10px 14px; margin-bottom:12px; font-size:0.84rem; color:#4c1d95; white-space:pre-line; line-height:1.5;">
                  ${_(n.tutorFeedback)}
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
                    ✓ Official Mark-Scheme Self-Check (${n.checkedMarkIds.length} / ${e.marks} Marks)
                  </strong>
                  <span style="font-size:0.75rem; color:#64748b;">Tick each point clearly explained in your answer</span>
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  ${e.markPoints.map(t=>{let r=n.checkedMarkIds.includes(t.id);return`
                      <label style="display:flex; align-items:flex-start; gap:8px; padding:6px 8px; border-radius:6px; background:${r?`#dcfce7`:`#ffffff`}; border:1px solid ${r?`#86efac`:`#e2e8f0`}; cursor:pointer; font-size:0.84rem; color:#1e293b;">
                        <input type="checkbox" class="exam-mark-checkbox" data-qid="${_(e.id)}" data-mid="${_(t.id)}" ${r?`checked`:``} style="margin-top:3px; cursor:pointer;" />
                        <span><strong>${_(t.markLabel)}:</strong> ${_(t.criterion)}</span>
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
    `}function Q(){let e=J();A>=e.length&&(A=0);let t=e[A],n=[`All`,...Array.from(new Set(E.map(e=>e.stage)))];return`
      <!-- Flashcard Controls -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-deck-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Deck:</label>
            <select id="fc-deck-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              <option value="gcse-science-equations" ${D===`gcse-science-equations`?`selected`:``}>🔬 GCSE Science Equations &amp; Facts</option>
              <option value="catholic-theology" ${D===`catholic-theology`?`selected`:``}>✝️ GCSE Catholic Christianity Terms</option>
              <option value="mfl-core-vocab" ${D===`mfl-core-vocab`?`selected`:``}>🌍 MFL Spanish &amp; French Phrases</option>
              <option value="curriculum-mesh" ${D===`curriculum-mesh`?`selected`:``}>📚 All Curriculum Key Ideas (KS1–KS4)</option>
              <option value="all" ${D===`all`?`selected`:``}>🌟 Every Flashcard</option>
            </select>
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="fc-stage-select" style="font-size:0.8rem; font-weight:800; color:#475569;">Key Stage:</label>
            <select id="fc-stage-select" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
              ${n.map(e=>`<option value="${_(e)}" ${O===e?`selected`:``}>${_(e)}</option>`).join(``)}
            </select>
          </div>

          <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.8rem; font-weight:700; color:#0369a1; cursor:pointer;">
            <input type="checkbox" id="fc-hide-mastered" ${k?`checked`:``} />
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
            <span>Card ${A+1} of ${e.length} &bull; ${_(t.subject)} (${_(t.stage)})</span>
            <span>${N.has(t.id)?`✅ Marked Got It`:`📖 Active Recall`}</span>
          </div>

          <div
            id="flashcard-surface"
            role="button"
            tabindex="0"
            aria-label="Flip flashcard"
            style="background:${j?`#0f172a`:`#ffffff`}; color:${j?`#f8fafc`:`#0f172a`}; border:2px solid ${j?`#0369a1`:`#cbd5e1`}; border-radius:18px; padding:2.5rem 2rem; min-height:240px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer; box-shadow:0 8px 24px rgba(15,23,42,0.08); transition:background 0.15s ease;"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:${j?`#38bdf8`:`#0369a1`};">
                ${j?`ANSWER / EXPLANATION`:`QUESTION / PROMPT`}
              </span>
              ${t.boards?`
                <span style="font-size:0.72rem; font-weight:700; background:${j?`#1e293b`:`#f1f5f9`}; color:${j?`#cbd5e1`:`#475569`}; padding:2px 8px; border-radius:999px;">
                  ${t.boards.join(` / `)}
                </span>
              `:``}
            </div>

            <div style="font-size:1.3rem; font-weight:800; line-height:1.5; margin:1.25rem 0; white-space:pre-line;">
              ${_(j?t.back:t.front)}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span style="font-size:0.78rem; color:${j?`#94a3b8`:`#64748b`};">
                Click card (or press Space) to flip ${j?`back to question`:`for answer`}
              </span>
              ${!j&&t.clue&&M?`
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
              ${!j&&t.clue?`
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
    `}function ee(){let e=Y();B>=e.length&&(B=0);let t=e[B];return`
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.15rem 1.35rem; margin-bottom:1.5rem; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label for="dic-deck-select" style="font-size:0.82rem; font-weight:800; color:#475569;">Spelling Deck:</label>
          <select id="dic-deck-select" style="padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.84rem; font-weight:600;">
            ${[{id:`all`,title:`🌟 All Audio Spelling Decks`},{id:`science-spelling`,title:`🔬 Science Key Terms (KS2–GCSE)`},{id:`catholic-spelling`,title:`✝️ Catholic RE & Liturgy Vocabulary`},{id:`primary-spelling`,title:`📖 KS2 Statutory Spelling`},{id:`mfl-dictation`,title:`🌍 MFL Listen & Type (Spanish & French)`}].map(e=>`<option value="${e.id}" ${z===e.id?`selected`:``}>${e.title}</option>`).join(``)}
          </select>
        </div>
        <div style="font-size:0.86rem; font-weight:800; color:#166534; background:#dcfce7; border:1px solid #86efac; padding:5px 12px; border-radius:999px;">
          🎧 Dictation Score: ${W} pts
        </div>
      </section>

      ${t?`
        <div style="max-width:700px; margin:0 auto; background:#ffffff; border:1px solid #cbd5e1; border-radius:18px; padding:2rem; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
            <span style="font-size:0.78rem; font-weight:800; color:#0369a1; text-transform:uppercase;">
              ${_(t.deckTitle)} &bull; Word ${B+1} of ${e.length}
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
              💡 ${V?`Hide Clue`:`Show Spelling Clue`}
            </button>
          </div>

          ${V?`
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:8px 12px; margin-bottom:1rem; font-size:0.84rem; color:#78350f;">
              <strong>Clue:</strong> ${_(t.clue)}
            </div>
          `:``}

          <form id="dic-check-form" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:1rem;">
            <input
              type="text"
              id="dic-answer-input"
              value="${_(U)}"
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

          ${H?`
            <div style="background:${H.ok?`#dcfce7`:`#fee2e2`}; border:1px solid ${H.ok?`#86efac`:`#fca5a5`}; color:${H.ok?`#166534`:`#991b1b`}; border-radius:10px; padding:10px 14px; font-size:0.88rem; font-weight:700; margin-bottom:1rem;">
              ${_(H.msg)}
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
    `}function $(){if(n.innerHTML=`
      ${X()}
      ${m===`exam`?Z():m===`flashcards`?Q():ee()}
    `,n.querySelector(`#rev-tab-exam`)?.addEventListener(`click`,()=>{m=`exam`,$()}),n.querySelector(`#rev-tab-flashcards`)?.addEventListener(`click`,()=>{m=`flashcards`,$()}),n.querySelector(`#rev-tab-dictation`)?.addEventListener(`click`,()=>{m=`dictation`,$()}),m===`exam`){n.querySelectorAll(`.exam-board-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-board`)||`All`;g=t===`AQA`||t===`Edexcel`||t===`OCR`?t:`All`,$()})});let t=n.querySelector(`#exam-subject-select`);t?.addEventListener(`change`,()=>{C=t.value||`All`,$()}),n.querySelector(`#btn-toggle-command-guide`)?.addEventListener(`click`,()=>{T=!T,$()}),n.querySelectorAll(`.exam-speak-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``,n=u.find(e=>e.id===t);n&&S(`${n.topicTitle}. ${n.prompt}`)})}),n.querySelectorAll(`.exam-starter-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;I.has(t)?I.delete(t):I.add(t),$()})}),n.querySelectorAll(`.exam-model-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-qid`)||``;F.has(t)?F.delete(t):F.add(t),$()})}),n.querySelectorAll(`.exam-draft-textarea`).forEach(e=>{e.addEventListener(`input`,()=>{let t=e.getAttribute(`data-qid`)||``,n=P[t]||{text:``,checkedMarkIds:[],tutorFeedback:``};n.text=e.value,P[t]=n,x(P)})}),n.querySelectorAll(`.exam-mark-checkbox`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.getAttribute(`data-qid`)||``,n=e.getAttribute(`data-mid`)||``,r=P[t]||{text:``,checkedMarkIds:[],tutorFeedback:``},i=new Set(r.checkedMarkIds);e.checked?i.add(n):i.delete(n),r.checkedMarkIds=Array.from(i),P[t]=r,x(P),$()})}),n.querySelectorAll(`.exam-check-nano-btn`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-qid`)||``,i=u.find(e=>e.id===n);if(!i)return;let a=P[n]||{text:``,checkedMarkIds:[],tutorFeedback:``};if(!a.text.trim()){a.tutorFeedback=`Write at least a couple of sentences first, then check against the mark scheme!`,P[n]=a,x(P),$();return}L.add(n),$();let o=await w(i,a.text);L.delete(n);let s=new Set([...a.checkedMarkIds,...o.matchedIds]);a.checkedMarkIds=Array.from(s),a.tutorFeedback=o.feedback,P[n]=a,x(P),o.matchedIds.length>=Math.ceil(i.marks/2)?e():r(),$()})}),n.querySelectorAll(`.exam-save-jotter-btn`).forEach(t=>{t.addEventListener(`click`,async()=>{let n=t.getAttribute(`data-qid`)||``,r=u.find(e=>e.id===n);if(!r)return;let i=P[n]||{text:``,checkedMarkIds:[],tutorFeedback:``},a=i.checkedMarkIds.length,o=a>=Math.ceil(r.marks*.6);await d({challengeId:r.id,topicId:`ks4:${r.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}:${r.topicId}`,isCorrect:o,userAnswer:`${a}/${r.marks} marks (${i.text.slice(0,80)})`}),await f({sessionId:`exam-${r.id}`,nodePath:`ks4/${r.subject.toLowerCase()}/${r.topicId}`,actor:`student`,payload:`Exam Practice (${r.boards.join(`/`)}) ${a}/${r.marks}: ${i.text||`(self-marked)`}`}).catch(()=>{}),R.set(n,`Saved ${a}/${r.marks} marks to your Student Passport & Jotter!`),e(),$()})})}else if(m===`flashcards`){let t=n.querySelector(`#fc-deck-select`);t?.addEventListener(`change`,()=>{D=t.value,A=0,j=!1,M=!1,$()});let i=n.querySelector(`#fc-stage-select`);i?.addEventListener(`change`,()=>{O=i.value,A=0,j=!1,M=!1,$()});let a=n.querySelector(`#fc-hide-mastered`);a?.addEventListener(`change`,()=>{k=a.checked,A=0,j=!1,$()}),n.querySelector(`#fc-show-all-btn`)?.addEventListener(`click`,()=>{k=!1,A=0,$()}),n.querySelector(`#fc-reset-mastery`)?.addEventListener(`click`,()=>{N.clear(),y(N),k=!1,A=0,j=!1,$()});let o=J(),s=o[A],c=()=>{j=!j,r(),$()},l=n.querySelector(`#flashcard-surface`);l?.addEventListener(`click`,c),l?.addEventListener(`keydown`,e=>{let t=e;(t.key===` `||t.key===`Enter`)&&(t.preventDefault(),c())}),n.querySelector(`#fc-prev-btn`)?.addEventListener(`click`,()=>{o.length&&(A=(A-1+o.length)%o.length,j=!1,M=!1,$())}),n.querySelector(`#fc-speak-btn`)?.addEventListener(`click`,()=>{s&&S(j?s.back:s.front,!j&&s.speechLang?s.speechLang:`en-GB`)}),n.querySelector(`#fc-clue-btn`)?.addEventListener(`click`,()=>{M=!M,$()}),n.querySelector(`#fc-again-btn`)?.addEventListener(`click`,()=>{o.length&&s&&(N.delete(s.id),y(N),A=(A+1)%o.length,j=!1,M=!1,r(),$())}),n.querySelector(`#fc-gotit-btn`)?.addEventListener(`click`,()=>{if(!o.length||!s)return;let t=!N.has(s.id);N.add(s.id),y(N),t&&d({challengeId:s.id,topicId:`flashcards:${s.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:`Got It`}),e(),A=k?A:(A+1)%o.length,j=!1,M=!1,$()})}else{let t=n.querySelector(`#dic-deck-select`);t?.addEventListener(`change`,()=>{z=t.value,B=0,U=``,H=null,V=!1,$()});let r=Y(),a=r[B];n.querySelector(`#dic-play-word-btn`)?.addEventListener(`click`,()=>{a&&S(a.word,a.speechLang)}),n.querySelector(`#dic-play-sentence-btn`)?.addEventListener(`click`,()=>{a&&S(a.spokenSentence,a.speechLang)}),n.querySelector(`#dic-clue-btn`)?.addEventListener(`click`,()=>{V=!V,$()});let o=n.querySelector(`#dic-answer-input`);o?.addEventListener(`input`,()=>{U=o.value}),n.querySelector(`#dic-check-form`)?.addEventListener(`submit`,t=>{if(t.preventDefault(),!a)return;let n=(o?.value??U).trim().toLowerCase();[a.word,...a.acceptableVariants||[]].map(e=>e.toLowerCase()).includes(n)?(e(),G.has(a.id)||(G.add(a.id),W+=10,d({challengeId:a.id,topicId:`dictation:${a.subject.toLowerCase().replace(/[^a-z0-9]+/g,``)}`,isCorrect:!0,userAnswer:n})),H={ok:!0,msg:`🎉 Correct! "${a.word}" is spelt accurately.`}):(i(),H={ok:!1,msg:`Not quite (${n||`blank`}). Target spelling: "${a.word}". Look closely at the letters and try the next word or retry!`}),$()}),n.querySelector(`#dic-prev-btn`)?.addEventListener(`click`,()=>{r.length&&(B=(B-1+r.length)%r.length,U=``,H=null,V=!1,$())}),n.querySelector(`#dic-next-btn`)?.addEventListener(`click`,()=>{r.length&&(B=(B+1)%r.length,U=``,H=null,V=!1,$())})}}return $(),n}export{T as default,T as renderRevisionSuitePage};