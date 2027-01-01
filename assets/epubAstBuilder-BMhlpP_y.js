import{m as e}from"./cartridge-vault-li1eE3Da.js";function t(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function n(n,r){let i=n.pages,a=i.length,o=Math.max(0,a-1),s=e(n.title.slice(0,48)),c=e(n.author.slice(0,34)),l=i.map((t,n)=>`    <g id="book-page-${n}" display="${n===0?`inline`:`none`}">
      <text x="86" y="106" fill="#0369a1" font-size="12" font-weight="800" letter-spacing="0.8" font-family="system-ui, sans-serif">${e(t.chapterTitle.slice(0,56))}</text>
      <line x1="86" y1="114" x2="714" y2="114" stroke="#e2e8f0" stroke-width="1.5"/>
${t.lines.map((t,n)=>t?`      <text x="86" y="${136+n*23}" fill="#1e293b" font-size="15.5" font-family="Georgia, 'Times New Roman', serif">${e(t)}</text>`:``).filter(Boolean).join(`
`)}
    </g>`).join(`
`),u=[],d=Math.min(a,16);for(let e=0;e<d;e++){let t=d===a?e:Math.round(e/Math.max(1,d-1)*o);u.includes(t)||u.push(t)}let f=400-(u.length-1)*18/2,p=`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="document" aria-label="${s}">
  <defs>
    <linearGradient id="epub-desk-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="epub-paper-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fffdf8"/>
      <stop offset="100%" stop-color="#f8f4ea"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#epub-desk-bg)"/>
  <g id="scene-root">
    <!-- Top Header Ribbon -->
    <rect x="48" y="16" width="704" height="48" rx="12" fill="#0b1324" stroke="#334155" stroke-width="1.5"/>
    <text x="68" y="38" fill="#f8fafc" font-size="14" font-weight="800" font-family="system-ui, sans-serif">📖 ${s}</text>
    <text x="68" y="54" fill="#94a3b8" font-size="10.5" font-family="system-ui, sans-serif">${c} · Offline EPUB Book</text>
    <text id="book-page-num" x="732" y="45" fill="#38bdf8" font-size="12" font-weight="800" text-anchor="end" font-family="monospace">Page 1 of ${a}</text>

    <!-- Open Book Parchment Surface -->
    <rect x="48" y="74" width="704" height="338" rx="14" fill="url(#epub-paper-bg)" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="48" y="74" width="14" height="338" rx="6" fill="#e2d9c8"/>
${l}

    <!-- Bottom Interactive Reader Bar (Zero-JS Declarative Skills) -->
    <g id="btn-prev-page" style="cursor:pointer">
      <rect x="48" y="424" width="94" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
      <text x="95" y="449" fill="#f8fafc" font-size="12.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">◀ Prev</text>
    </g>
    <g id="btn-read-page" style="cursor:pointer">
      <rect x="152" y="424" width="114" height="40" rx="10" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="209" y="449" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">🔊 Read Page</text>
    </g>
    <g id="epub-dots">
${u.map((e,t)=>`      <circle id="page-dot-${e}" class="page-dot" data-page="${e}" cx="${(f+t*18).toFixed(1)}" cy="446" r="5.5" fill="${e===0?`#0284c7`:`#cbd5e1`}" style="cursor:pointer"/>`).join(`
`)}
    </g>
    <g id="btn-save-slot" style="cursor:pointer">
      <rect x="534" y="424" width="114" height="40" rx="10" fill="#0f766e" stroke="#2dd4bf" stroke-width="1.5"/>
      <text id="save-status-txt" x="591" y="449" fill="#f0fdfa" font-size="11.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">🔖 Bookmark</text>
    </g>
    <g id="btn-next-page" style="cursor:pointer">
      <rect x="658" y="424" width="94" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
      <text x="705" y="449" fill="#f8fafc" font-size="12.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">Next ▶</text>
    </g>
  </g>
</svg>`,m=i.map(e=>`'${function(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/'/g,``).replace(/"/g,``).replace(/\r?\n/g,` `).trim()}(e.spokenText.slice(0,320))}'`).join(` `),h=i.map((e,n)=>`    (:start ${(n/a).toFixed(3)} :end ${((n+1)/a).toFixed(3)} :en "${t(e.spokenText.slice(0,280))}")`).join(`
`),g=i.map((e,n)=>`    (:t ${(n/a).toFixed(3)} :title "${t(`Page ${n+1}: ${e.chapterTitle}`)}" :rule "${t(e.spokenText.slice(0,140))}")`).join(`
`),_=i.map((e,t)=>`    (:target "#book-page-${t}" :attr "display" :expr "(if (= (clamp (round (or page 0)) 0 ${o}) ${t}) 'inline' 'none')")`).join(`
`),v=u.map(e=>`    (:target "#page-dot-${e}" :attr "fill" :expr "(if (= (clamp (round (or page 0)) 0 ${o}) ${e}) '#0284c7' '#cbd5e1')")`).join(`
`),y=t(n.title),b=`epub_${r.replace(/[^a-zA-Z0-9_-]/g,`_`).slice(0,28)}`,x=`(:scene
  :id "${t(r)}"
  :type "Slide"
  :title "${y}"
  :stage "OFFLINE EPUB READER"
  :duration ${Math.max(20,a*12).toFixed(1)}
  (:use-skill "storybook-reader" :pages ${a} :hint-default "Use Prev/Next, arrow keys, or Read Page")
  (:use-skill "save-slots" :slots 3 :vars "page" :namespace "${b}" :autoload 1 :save-target "#btn-save-slot")
  (:vars (
    (:var :name "page" :val 0 :min 0 :max ${o} :step 1 :label "Book Page")
    (:var :name "activeWord" :val "" :label "Selected Note")
    (:var :name "activePhonemes" :val "" :label "Phonemes")
  ))
  (:computed (
    (:name "activePage" :expr "(clamp (round (or page 0)) 0 ${o})")
    (:name "pageText" :expr "(or (nth (clamp (round (or page 0)) 0 ${o}) ${m}) '')")
  ))
  (:subtitles (
${h}
  ))
  (:keyframes (
${g}
  ))
  (:bindings (
${_}
${v}
    (:target "#book-page-num" :attr "textContent" :expr "(str 'Page ' (+ (clamp (round (or page 0)) 0 ${o}) 1) ' of ${a}')")
    (:target "#save-status-txt" :attr "textContent" :expr "(if (= save_status 1) '✓ Bookmarked' '🔖 Bookmark')")
  ))
)`;return{id:r,title:n.title,author:n.author,language:n.language,pageCount:a,chapterCount:n.chapterCount,truncated:n.truncated,svgMarkup:p,astSource:x}}export{n as buildEpubCartridgeAst};