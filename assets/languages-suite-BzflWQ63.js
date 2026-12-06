import{b as e}from"./cartridge-vault-CMQMl2yH.js";import{a as t,i as n,n as r,r as i,t as a}from"./languagesCurriculumData-DUs8-hlw.js";import{G as o}from"./bsl-engine-DSjmjX9F.js";import{t as s}from"./nanoSiteManager-l1bEiyI1.js";function c(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function l(){let l=e(),u=document.createElement(`div`);u.className=`languages-suite-stage`,u.style.cssText=`max-width: 1140px; margin: 0 auto; padding: 1.5rem 1rem 4rem; color: #0f172a;`;let d=`phrases`,f=`all`,p=`All`,m=``,h=0,g=null,_=!1,v=null,y=typeof window<`u`&&window.location&&window.location.origin!==`null`?window.location.origin:`*`;function b(e){if(!g?.contentWindow)v={...v||{},...e};else{try{g.contentWindow.postMessage({type:`SET_VARS`,vars:e},y)}catch{}_||(v={...v||{},...e})}}function x(e,t,n=.92){if(typeof window>`u`||!(`speechSynthesis`in window))return;window.speechSynthesis.cancel(),o({subtitle:e,isSpeaking:!0});let r=new SpeechSynthesisUtterance(e);r.lang=t===`es`?`es-ES`:t===`fr`?`fr-FR`:t===`en`?`en-GB`:`it-IT`,r.rate=n,r.onend=()=>o({isSpeaking:!1}),r.onerror=()=>o({isSpeaking:!1}),window.speechSynthesis.speak(r)}function S(e,t){h=1;let n=t===`fr`?1:t===`la`?2:t===`es`?0:f===`fr`?1:f===`la`?2:0;b({studioMode:1,langIdx:n,hostPhraseMode:1,hTheme:e.theme,hEn:e.english,hEs:e.es,hEsPhon:e.esPhonetic,hFr:e.fr,hFrPhon:e.frPhonetic,hLa:e.la,hLaPhon:e.laPhonetic,hNote:e.grammarNote}),T(),x(n===1?e.fr:n===2?e.la:e.es,n===1?`fr`:n===2?`la`:`es`,.92),g?.scrollIntoView({behavior:`smooth`,block:`center`})}function C(e,t){h=0;let n=e===`fr`?1:e===`la`?2:0,r=t.toLowerCase(),i=0;r.startsWith(`am`)||r.startsWith(`aim`)?i=1:r.startsWith(`port`)?i=2:r.startsWith(`habl`)||r.startsWith(`parl`)||r.startsWith(`voc`)?i=3:r===`ser`||r===`être`||r===`esse`?i=4:(r===`tener`||r===`avoir`||r.startsWith(`habē`))&&(i=5),b({studioMode:0,langIdx:n,verbIdx:i,tenseIdx:0,personIndex:0}),T(),g?.scrollIntoView({behavior:`smooth`,block:`center`})}u.innerHTML=`
    <!-- Breadcrumb & Studio Header -->
    <div style="margin-bottom: 1.25rem;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
        <a href="${l}" style="font-size:0.84rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;">/</span>
        <span style="font-size:0.84rem; color:#0369a1; font-weight:800;">🌍 MFL &amp; Latin Language Studio</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:clamp(1.65rem, 3vw, 2.1rem); font-weight:900; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
            Modern Foreign Languages &amp; Latin Studio
          </h1>
          <p style="font-size:0.95rem; color:#475569; margin:0; max-width:720px;">
            Interactive Spanish, French, and Classical Latin lab inside the AST Vector Player — complete with Present/Past/Future tenses, irregular verbs, Slow Study native audio, listening drills, phonics soundboard, and etymology trees.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="${l}catholic-life?tab=latin-prayers" style="padding:8px 14px; border-radius:9px; background:#f8fafc; border:1px solid #cbd5e1; color:#1e293b; font-weight:700; font-size:0.82rem; text-decoration:none;">
            ⛪ 15 Latin Mass Prayers
          </a>
          <a href="${l}player?preset=languages" style="padding:8px 15px; border-radius:9px; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.82rem; text-decoration:none;">
            ⛶ Fullscreen Player Studio &rarr;
          </a>
        </div>
      </div>
    </div>

    <!-- Primary Player-First Stage -->
    <section aria-label="Interactive MFL and Latin Player Stage" style="background:#0b1224; border:1px solid #1e293b; border-radius:18px; overflow:hidden; box-shadow:0 12px 32px rgba(15,23,42,0.14); margin-bottom:1.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:10px 14px; background:#0f172a; border-bottom:1px solid #1e293b;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:0.78rem; font-weight:800; color:#7dd3fc; text-transform:uppercase; letter-spacing:0.06em;">Live Player Stage</span>
          <button type="button" class="mfl-stage-mode-btn" data-mode="0" aria-pressed="true" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid #38bdf8; background:#0369a1; color:#ffffff;">1. Verbs &amp; Tenses</button>
          <button type="button" class="mfl-stage-mode-btn" data-mode="1" aria-pressed="false" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #334155; background:#1e293b; color:#e2e8f0;">2. Phrases &amp; Listening</button>
          <button type="button" class="mfl-stage-mode-btn" data-mode="2" aria-pressed="false" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #334155; background:#1e293b; color:#e2e8f0;">3. Listening Quiz</button>
        </div>
        <span style="font-size:0.76rem; color:#94a3b8; font-weight:600;">Includes Smartboard Ink · X-Ray · Native ES/FR/LA Speech · PDF Lab Sheet</span>
      </div>
      <iframe
        id="languages-player-iframe"
        src="${l}player.html?preset=languages"
        title="MFL and Latin Interactive Language Studio"
        style="width:100%; height:560px; border:0; display:block; background:#0b1224;"
        allow="fullscreen"
      ></iframe>
    </section>

    <!-- Workbench Navigation Bar -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:1.25rem; box-shadow:0 4px 16px rgba(15,23,42,0.04);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:1.1rem; padding-bottom:1rem; border-bottom:1px solid #e2e8f0;">
        <div role="tablist" aria-label="Language Studio Workbench Tabs" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="phrases" aria-selected="true" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:800; cursor:pointer; border:1px solid #0369a1; background:#0369a1; color:#ffffff;">
            💬 Everyday Phrases (${n.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="phonics" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            🔊 Phonics Soundboard (${i.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="verbs" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            ⚙️ Verbs &amp; Irregulars (${t.length+r.length})
          </button>
          <button type="button" role="tab" class="mfl-wb-tab" data-tab="etymology" aria-selected="false" style="padding:8px 14px; border-radius:10px; font-size:0.84rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#f8fafc; color:#1e293b;">
            🌳 Etymology Trees (${a.length})
          </button>
        </div>

        <!-- Global Language Filter -->
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <span style="font-size:0.78rem; font-weight:700; color:#475569;">Filter:</span>
          <button type="button" class="mfl-lang-filter" data-lang="all" aria-pressed="true" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:800; cursor:pointer; border:1px solid #0369a1; background:#0369a1; color:#ffffff;">All</button>
          <button type="button" class="mfl-lang-filter" data-lang="es" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🇪🇸 Spanish</button>
          <button type="button" class="mfl-lang-filter" data-lang="fr" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🇫🇷 French</button>
          <button type="button" class="mfl-lang-filter" data-lang="la" aria-pressed="false" style="padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">🏛️ Latin</button>
        </div>
      </div>

      <div id="mfl-workbench-body"></div>
    </div>
  `,g=u.querySelector(`#languages-player-iframe`);let w=u.querySelector(`#mfl-workbench-body`);function T(){u.querySelectorAll(`.mfl-stage-mode-btn`).forEach(e=>{let t=Number(e.getAttribute(`data-mode`)||`0`)===h;e.setAttribute(`aria-pressed`,String(t));let n=e;n.style.background=t?`#0369a1`:`#1e293b`,n.style.borderColor=t?`#38bdf8`:`#334155`,n.style.color=t?`#ffffff`:`#e2e8f0`,n.style.fontWeight=t?`800`:`700`})}function E(){u.querySelectorAll(`.mfl-wb-tab`).forEach(e=>{let t=e.getAttribute(`data-tab`)===d;e.setAttribute(`aria-selected`,String(t));let n=e;n.style.background=t?`#0369a1`:`#f8fafc`,n.style.borderColor=t?`#0369a1`:`#cbd5e1`,n.style.color=t?`#ffffff`:`#1e293b`,n.style.fontWeight=t?`800`:`700`}),u.querySelectorAll(`.mfl-lang-filter`).forEach(e=>{let t=e.getAttribute(`data-lang`)===f;e.setAttribute(`aria-pressed`,String(t));let n=e;n.style.background=t?`#0369a1`:`#ffffff`,n.style.borderColor=t?`#0369a1`:`#cbd5e1`,n.style.color=t?`#ffffff`:`#334155`,n.style.fontWeight=t?`800`:`700`})}function D(){if(E(),d===`phrases`){let e=[`All`,...Array.from(new Set(n.map(e=>e.theme)))],t=m.trim().toLowerCase(),r=n.filter(e=>p!==`All`&&e.theme!==p?!1:!t||e.english.toLowerCase().includes(t)||e.es.toLowerCase().includes(t)||e.fr.toLowerCase().includes(t)||e.la.toLowerCase().includes(t)||e.theme.toLowerCase().includes(t));w.innerHTML=`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:1rem;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${e.map(e=>{let t=e===p;return`<button type="button" class="mfl-theme-btn" data-theme="${c(e)}" aria-pressed="${t}" style="padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:${t?`800`:`700`}; cursor:pointer; border:1px solid ${t?`#0369a1`:`#cbd5e1`}; background:${t?`#e0f2fe`:`#ffffff`}; color:${t?`#0369a1`:`#334155`};">${c(e)}</button>`}).join(``)}
          </div>
          <input
            type="search"
            id="mfl-phrase-search"
            value="${c(m)}"
            placeholder="Search phrases (e.g. water, hello, time)..."
            aria-label="Search everyday phrases"
            style="padding:7px 12px; border-radius:9px; border:1px solid #cbd5e1; font-size:0.84rem; min-width:240px; color:#0f172a; background:#f8fafc;"
          />
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:12px;">
          ${r.map(e=>{let t=f===`all`||f===`es`,n=f===`all`||f===`fr`,r=f===`all`||f===`la`;return`
                <article style="border:1px solid #e2e8f0; border-radius:12px; padding:1rem; background:#f8fafc; display:flex; flex-direction:column; gap:8px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div>
                      <span style="display:inline-block; font-size:0.7rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0369a1; background:#e0f2fe; padding:2px 8px; border-radius:6px; margin-bottom:4px;">${c(e.theme)}</span>
                      <h3 style="margin:0; font-size:0.98rem; font-weight:800; color:#0f172a;">"${c(e.english)}"</h3>
                    </div>
                    <button type="button" class="mfl-load-phrase-btn" data-phrase-id="${c(e.id)}" style="padding:5px 10px; border-radius:8px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                      ▶ Stage
                    </button>
                  </div>

                  <div style="display:flex; flex-direction:column; gap:6px;">
                    ${t?`<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🇪🇸 ${c(e.es)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${c(e.esPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.94" data-text="${c(e.es)}" title="Hear Spanish" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.65" data-text="${c(e.es)}" title="Hear Spanish slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`:``}
                    ${n?`<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🇫🇷 ${c(e.fr)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${c(e.frPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.94" data-text="${c(e.fr)}" title="Hear French" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.65" data-text="${c(e.fr)}" title="Hear French slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`:``}
                    ${r?`<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div>
                              <div style="font-size:0.86rem; font-weight:800; color:#0f172a;">🏛️ ${c(e.la)}</div>
                              <div style="font-size:0.73rem; color:#475569; font-family:ui-monospace, monospace;">/${c(e.laPhonetic)}/</div>
                            </div>
                            <div style="display:flex; gap:4px; flex-shrink:0;">
                              <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.88" data-text="${c(e.la)}" title="Hear Latin" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f172a;">🔊</button>
                              <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.65" data-text="${c(e.la)}" title="Hear Latin slowly" style="padding:4px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdfa; cursor:pointer; font-size:0.76rem; font-weight:700; color:#0f766e;">🐢</button>
                            </div>
                          </div>`:``}
                  </div>
                  <p style="margin:2px 0 0; font-size:0.76rem; color:#475569; line-height:1.45;">
                    <strong style="color:#0f172a;">Note:</strong> ${c(e.grammarNote)}
                  </p>
                </article>
              `}).join(``)}
        </div>
      `,w.querySelectorAll(`.mfl-theme-btn`).forEach(e=>{e.addEventListener(`click`,()=>{p=e.getAttribute(`data-theme`)||`All`,D()})});let i=w.querySelector(`#mfl-phrase-search`);i&&i.addEventListener(`input`,()=>{m=i.value;let e=i.selectionStart||m.length;D();let t=w.querySelector(`#mfl-phrase-search`);t&&(t.focus(),t.setSelectionRange(e,e))}),w.querySelectorAll(`.mfl-load-phrase-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-phrase-id`),r=n.find(e=>e.id===t);r&&S(r)})})}else if(d===`phonics`){let e=i.filter(e=>f===`all`||e.lang===f);w.innerHTML=`
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Tap any sound tile to hear native pronunciation alongside articulatory mouth tips and contrasts with English spelling.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(225px, 1fr)); gap:12px;">
          ${e.map(e=>`
              <div style="border:1px solid #e2e8f0; border-radius:12px; padding:0.95rem; background:#f8fafc; display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:1.35rem; font-weight:900; color:#0369a1;">${c(e.grapheme)} <span style="font-size:0.85rem; color:#475569; font-weight:700;">${c(e.ipa)}</span></span>
                  <span style="font-size:0.72rem; font-weight:800; color:#334155; background:#e2e8f0; padding:2px 7px; border-radius:6px;">${c(e.flag)} ${c(e.langName)}</span>
                </div>
                <div style="font-size:0.88rem; font-weight:800; color:#0f172a;">${c(e.soundExample)}</div>
                <div style="font-size:0.76rem; color:#334155; line-height:1.4;"><strong>Mouth tip:</strong> ${c(e.mouthTip)}</div>
                <div style="font-size:0.74rem; color:#475569; line-height:1.4;"><strong>vs. English:</strong> ${c(e.englishContrast)}</div>
                <div style="display:flex; gap:6px; margin-top:4px;">
                  <button type="button" class="mfl-speak-btn" data-lang="${c(e.lang)}" data-rate="0.92" data-text="${c(e.audioText)}" style="flex:1; padding:6px 8px; border-radius:8px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.76rem; font-weight:800; cursor:pointer;">🔊 Hear</button>
                  <button type="button" class="mfl-speak-btn" data-lang="${c(e.lang)}" data-rate="0.62" data-text="${c(e.audioText)}" style="padding:6px 10px; border-radius:8px; border:1px solid #0f766e; background:#f0fdfa; color:#0f766e; font-size:0.76rem; font-weight:800; cursor:pointer;">🐢 Slow</button>
                </div>
              </div>
            `).join(``)}
        </div>
      `}else if(d===`verbs`){let e=[...t,...r].filter(e=>f===`all`||e.lang===f);w.innerHTML=`
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Compare regular conjugation stems with essential irregular verbs (<em>ser</em> / <em>être</em> / <em>esse</em>). Click any form to hear it aloud, or send the verb straight to the 3-tense Player Wheel above.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:14px;">
          ${e.map(e=>`
              <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:1.1rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                  <div>
                    <strong style="color:#0369a1; font-size:1.05rem;">${c(e.flag)} ${c(e.infinitive)}</strong>
                    <span style="font-size:0.82rem; color:#475569; font-weight:600;">(${c(e.meaning)})</span>
                  </div>
                  <button type="button" class="mfl-load-verb-btn" data-lang="${c(e.lang)}" data-inf="${c(e.infinitive)}" style="padding:4px 10px; border-radius:7px; border:1px solid #0369a1; background:#0369a1; color:#ffffff; font-size:0.74rem; font-weight:800; cursor:pointer;">
                    ▶ Open in Wheel
                  </button>
                </div>
                <div style="font-size:0.74rem; font-weight:700; color:#475569; margin-bottom:8px;">
                  ${c(e.conjugationGroup)} &bull; Stem: <code>${c(e.stem)}</code>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
                  ${e.forms.map(t=>`
                      <button type="button" class="mfl-speak-btn" data-lang="${c(e.lang)}" data-rate="0.9" data-text="${c(t.fullWord)}" style="text-align:left; padding:6px 8px; border-radius:8px; border:1px solid #e2e8f0; background:#ffffff; cursor:pointer;">
                        <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${c(t.fullWord)}</div>
                        <div style="font-size:0.72rem; color:#475569;">${c(t.person)} · ${c(t.english)}</div>
                      </button>
                    `).join(``)}
                </div>
                <p style="margin:0; font-size:0.76rem; color:#334155; background:#e0f2fe; padding:7px 9px; border-radius:8px; line-height:1.4;">
                  ${c(e.proDropRule)}
                </p>
              </div>
            `).join(``)}
        </div>
      `,w.querySelectorAll(`.mfl-load-verb-btn`).forEach(e=>{e.addEventListener(`click`,()=>{C(e.getAttribute(`data-lang`)||`es`,e.getAttribute(`data-inf`)||`cantar`)})})}else d===`etymology`&&(w.innerHTML=`
        <p style="margin:0 0 1rem; font-size:0.86rem; color:#475569;">
          Over 60% of academic English vocabulary traces directly back to Latin roots shared with Spanish and French. Tap any branch to hear how the sound evolved across 2,000 years.
        </p>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:14px;">
          ${a.map(e=>`
            <article style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:1.05rem; display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div>
                  <span style="font-size:0.72rem; font-weight:800; color:#6d28d9; background:#f3e8ff; padding:2px 8px; border-radius:6px;">${c(e.icon)} ${c(e.category)}</span>
                  <h3 style="margin:5px 0 0; font-size:1.02rem; font-weight:900; color:#0f172a;">${c(e.latinRoot)} <span style="font-size:0.82rem; font-weight:600; color:#475569;">(${c(e.rootMeaning)})</span></h3>
                </div>
              </div>
              <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                <button type="button" class="mfl-speak-btn" data-lang="la" data-rate="0.88" data-text="${c(e.latinWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #d8b4fe; background:#faf5ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#6b21a8;">🏛️ LATIN</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${c(e.latinWord)}</div>
                </button>
                <button type="button" class="mfl-speak-btn" data-lang="es" data-rate="0.92" data-text="${c(e.spanishWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #bae6fd; background:#f0f9ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#0369a1;">🇪🇸 SPANISH</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${c(e.spanishWord)}</div>
                </button>
                <button type="button" class="mfl-speak-btn" data-lang="fr" data-rate="0.92" data-text="${c(e.frenchWord)}" style="padding:7px 6px; border-radius:8px; border:1px solid #bfdbfe; background:#eff6ff; cursor:pointer; text-align:center;">
                  <div style="font-size:0.68rem; font-weight:800; color:#1d4ed8;">🇫🇷 FRENCH</div>
                  <div style="font-size:0.82rem; font-weight:800; color:#0f172a;">${c(e.frenchWord)}</div>
                </button>
              </div>
              <div style="font-size:0.78rem; color:#0f172a; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 9px;">
                <strong style="color:#0369a1;">English Academic Cognates:</strong> ${e.englishAcademicWords.map(e=>c(e)).join(`, `)}
              </div>
              <p style="margin:0; font-size:0.75rem; color:#475569; line-height:1.45;">${c(e.historicalNote)}</p>
            </article>
          `).join(``)}
        </div>
      `);w.querySelectorAll(`.mfl-speak-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-text`)||``,n=e.getAttribute(`data-lang`)||`es`,r=parseFloat(e.getAttribute(`data-rate`)||`0.92`)||.92;t&&x(t,n,r)})})}u.querySelectorAll(`.mfl-stage-mode-btn`).forEach(e=>{e.addEventListener(`click`,()=>{h=Number(e.getAttribute(`data-mode`)||`0`),b({studioMode:h}),T()})}),u.querySelectorAll(`.mfl-wb-tab`).forEach(e=>{e.addEventListener(`click`,()=>{d=e.getAttribute(`data-tab`)||`phrases`,D()})}),u.querySelectorAll(`.mfl-lang-filter`).forEach(e=>{e.addEventListener(`click`,()=>{f=e.getAttribute(`data-lang`)||`all`,(f===`es`||f===`fr`||f===`la`)&&b({langIdx:f===`fr`?1:f===`la`?2:0}),D()})});let O=e=>{if(!g||e.source!==g.contentWindow)return;let t=e.data;if(t&&typeof t==`object`&&(t.type===`PLAYER_READY`||t.type===`SCENE_LOADED`)&&(_=!0,v)){let e=v;v=null,b(e)}};window.addEventListener(`message`,O);let k=s({getIframe:()=>g,getActivePreset:()=>`languages`});if(typeof MutationObserver<`u`){let e=new MutationObserver(()=>{document.contains(u)||(window.removeEventListener(`message`,O),k(),e.disconnect())}),t=document.getElementById(`page-outlet`)||document.body;t&&e.observe(t,{childList:!0,subtree:!0})}return D(),u}export{l as renderLanguagesPage};