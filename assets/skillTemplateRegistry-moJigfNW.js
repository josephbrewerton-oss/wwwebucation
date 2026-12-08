import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";var t=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`,`#22d3ee`,`#4ade80`];function n(e,t){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:cw|xword|sort|order|book|reader|it|deck|hot|drill)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function r(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function i(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function a(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/'/g,``).replace(/\r?\n/g,` `).trim()}function o(e){let t=new Set,n=[];for(let r of e||[]){let e=String(r?.word||``).toUpperCase().replace(/[^A-Z]/g,``),i=String(r?.clue||``).trim();e.length<2||e.length>12||!i||t.has(e)||(t.add(e),n.push({word:e,clue:i}))}n.length===0&&n.push({word:`ATOM`,clue:`Basic building block of matter`},{word:`MASS`,clue:`Amount of matter in an object`},{word:`STAR`,clue:`Luminous ball of glowing gas in space`},{word:`WAVE`,clue:`Transfers energy without transferring matter`});let r=n.slice(0,12).sort((e,t)=>t.word.length-e.word.length),i=Array.from({length:25},()=>Array(25).fill(``)),a=[],o=(e,t)=>e>=0&&e<25&&t>=0&&t<25,s=(e,t,n,r)=>{let a=+(r===`down`),s=+(r===`across`),c=t+a*(e.length-1),l=n+s*(e.length-1);if(!o(t,n)||!o(c,l))return-1;let u=t-a,d=n-s;if(o(u,d)&&i[u][d])return-1;let f=c+a,p=l+s;if(o(f,p)&&i[f][p])return-1;let m=0;for(let r=0;r<e.length;r++){let c=t+a*r,l=n+s*r,u=e[r],d=i[c][l];if(d){if(d!==u)return-1;m++}else{let e=c+s,t=l+a,n=c-s,r=l-a;if(o(e,t)&&i[e][t]||o(n,r)&&i[n][r])return-1}}return m},c=(e,t,n,r,o)=>{let s=+(o===`down`),c=+(o===`across`);for(let t=0;t<e.length;t++)i[n+s*t][r+c*t]=e[t];a.push({word:e,clue:t,row:n,col:r,dir:o})},l=r[0],u=Math.max(1,Math.floor((25-l.word.length)/2));c(l.word,l.clue,12,u,`across`);let d=()=>{let e=25,t=0,n=25,r=0;for(let a=0;a<25;a++)for(let o=0;o<25;o++)i[a][o]&&(a<e&&(e=a),a>t&&(t=a),o<n&&(n=o),o>r&&(r=o));return{minR:e,maxR:t,minC:n,maxC:r}};for(let e=1;e<r.length;e++){let{word:t,clue:n}=r[e],a=d(),o=null;for(let e=0;e<25;e++)for(let n=0;n<25;n++){let r=i[e][n];if(r){for(let i=0;i<t.length;i++)if(t[i]===r)for(let r of[`across`,`down`]){let c=r===`down`?e-i:e,l=r===`across`?n-i:n,u=s(t,c,l,r);if(u<=0)continue;let d=r===`down`?c+t.length-1:c,f=r===`across`?l+t.length-1:l,p=Math.min(a.minR,c),m=Math.max(a.maxR,d),h=Math.min(a.minC,l),g=Math.max(a.maxC,f),_=m-p+1,v=g-h+1;if(_>13||v>13)continue;let y=u*120-_*v-Math.abs(_-v)*4;(!o||y>o.score)&&(o={row:c,col:l,dir:r,score:y})}}}if(o)c(t,n,o.row,o.col,o.dir);else{let e=Math.min(23,a.maxR+2),r=Math.max(1,a.minC);s(t,e,r,`across`)>=0&&c(t,n,e,r,`across`)}}let f=d(),p=Math.max(1,f.maxR-f.minR+1),m=Math.max(1,f.maxC-f.minC+1),h=a.map(e=>({...e,row:e.row-f.minR,col:e.col-f.minC})),g=new Map,_=1;for(let e=0;e<p;e++)for(let t=0;t<m;t++)h.some(n=>n.row===e&&n.col===t)&&g.set(`${e},${t}`,_++);return{cols:m,rows:p,clues:h.map(e=>({num:g.get(`${e.row},${e.col}`)||1,dir:e.dir,row:e.row,col:e.col,answer:e.word,hint:e.clue})).sort((e,t)=>e.dir===t.dir?e.num-t.num:e.dir===`across`?-1:1)}}function s(){let e=[{keys:`QWERTYUIOP`.split(``),x0:16,y:358},{keys:`ASDFGHJKL`.split(``),x0:32,y:387},{keys:`ZXCVBNM`.split(``),x0:48,y:416}],t=[];for(let n of e)n.keys.forEach((e,r)=>{let i=n.x0+r*34;t.push(`    <g class="cw-key" data-key="${e}" role="button" tabindex="0" style="cursor:pointer"><rect x="${i}" y="${n.y}" width="31" height="25" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.2"/><text x="${i+15.5}" y="${n.y+17}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#f8fafc" pointer-events="none">${e}</text></g>`)});return t.push(`    <g id="cw-btn-back" role="button" tabindex="0" style="cursor:pointer"><rect x="286" y="416" width="67" height="25" rx="5" fill="#7f1d1d" stroke="#f87171" stroke-width="1.2"/><text x="319.5" y="433" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#fecaca" pointer-events="none">⌫ DEL</text></g>`),t.join(`
`)}function c(e){let t=e.id?n(e.id,`cw`):n(e.title,`cw`),a=`${t}-grid`,c=(e.title||`Interactive Crossword`).trim().slice(0,72),l=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),u=o(e.words),d=Math.floor((332-(u.cols-1)*2)/Math.max(1,u.cols)),f=Math.floor((278-(u.rows-1)*2)/Math.max(1,u.rows)),p=Math.max(18,Math.min(34,d,f)),m=u.cols*p+(u.cols-1)*2,h=u.rows*p+(u.rows-1)*2,g=Math.round(16+(340-m)*.5),_=Math.round(62+(284-h)*.5),v=u.clues.map(e=>`    (:clue :num ${e.num} :dir "${e.dir}" :row ${e.row} :col ${e.col} :answer "${e.answer}" :hint "${i(e.hint)}")`).join(`
`);return{id:t,title:c,stage:l,kind:`crossword`,astText:`;; ${i(c)} — Generated Zero-JS Declarative Crossword Cartridge
(:scene :id "${i(t)}"
  :title "${i(c)}"
  :stage "${i(l)}"
  :type "App"
  :duration 12

  (:use-skill "crossword-puzzle" :cw "${i(a)}" :prefix "cw")

  (:crossword :id "${i(a)}"
    :target "#cw-grid-root"
    :clues-target "#cw-clues-root"
    :prefix "cw"
    :cols ${u.cols}
    :rows ${u.rows}
    :cell-size ${p}
    :x ${g}
    :y ${_}
    :gap 2
    :rx 4
${v})

  (:bindings
    (:target "#cw-progress-text" :text "(concat cwSolvedWords ' / ' cwTotalWords ' Words (' cwPercent '%)')")
    (:target "#cw-progress-bar"  :attr "width" :expr "(* (/ (max 0 cwSolvedCells) (max 1 cwTotalCells)) 220)")
    (:target "#cw-active-badge"  :text "(concat cwActiveNum ' ' cwActiveDir ' • ' cwActiveLen ' letters')")
    (:target "#cw-active-hint"   :text "(str cwActiveHint)")
    (:target "#cw-status-text"   :text "(str cwStatus)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(c)}">
  <defs>
    <linearGradient id="bg-cw-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-cw-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="16" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${r(c.toUpperCase())}</text>
  <text x="16" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${r(l)} • Type A–Z, use Arrows/Space/Tab, or tap the touch keyboard</text>

  <text id="cw-progress-text" x="784" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${u.clues.length} Words (0%)</text>
  <rect x="564" y="27" width="220" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="cw-progress-bar" x="564" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Left Grid Panel -->
  <rect x="14" y="56" width="344" height="296" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-grid-root"/>

  <!-- On-Screen QWERTY Keyboard -->
  <g id="cw-keyboard">
${s()}
  </g>

  <!-- Right Panel: Active Clue Card + Interactive Clue List -->
  <rect x="372" y="56" width="414" height="62" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
  <text id="cw-active-badge" x="384" y="75" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="900" fill="#38bdf8" letter-spacing="0.5">1 ACROSS</text>
  <text id="cw-active-hint" x="384" y="96" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="700" fill="#f8fafc">Select any clue or square to begin.</text>
  <g id="cw-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="650" y="62" width="60" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1"/>
    <text x="680" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read</text>
  </g>
  <g id="cw-btn-dir" role="button" tabindex="0" style="cursor:pointer">
    <rect x="716" y="62" width="60" height="22" rx="5" fill="#334155" stroke="#64748b" stroke-width="1"/>
    <text x="746" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#f8fafc" pointer-events="none">⇄ Dir</text>
  </g>

  <!-- Auto-Rendered Interactive Clues List -->
  <rect x="372" y="126" width="414" height="312" rx="9" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-clues-root" transform="translate(381 134)"/>

  <!-- Footer Status & Action Toolbar -->
  <rect x="0" y="446" width="800" height="34" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="cw-status-text" x="16" y="467" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Tap any white square or clue, then type letters!</text>

  <g id="cw-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="478" y="451" width="70" height="24" rx="5" fill="#059669" stroke="#34d399" stroke-width="1.1"/>
    <text x="513" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="cw-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="554" y="451" width="70" height="24" rx="5" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.1"/>
    <text x="589" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="cw-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="630" y="451" width="72" height="24" rx="5" fill="#b45309" stroke="#fbbf24" stroke-width="1.1"/>
    <text x="666" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="cw-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="708" y="451" width="72" height="24" rx="5" fill="#334155" stroke="#64748b" stroke-width="1.1"/>
    <text x="744" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`,stats:`${u.clues.length} interlocking words • ${u.cols}×${u.rows} grid`}}function l(e){let a=e.kind===`drag-bucket`,o=e.id?n(e.id,a?`sort`:`order`):n(e.title,a?`sort`:`order`),s=`${o}-board`,c=(e.title||(a?`Category Sorting Lab`:`Sequencing Drag-and-Drop Lab`)).trim().slice(0,72),l=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),u=(e.subtitle||(a?`Drag each card into the right category bucket — or tap a card, then tap a bucket`:`Drag each step into the right numbered slot — or tap a card, then tap a slot`)).trim(),d=(e.zones||[]).slice(0,a?3:6),f=(e.items||[]).slice(0,a?9:6),p=f.map((e,t)=>({it:e,idx:t}));if(p.length>2){let e=Math.ceil(p.length/2),t=[];for(let n=0;n<e;n++)n+e<p.length&&t.push(p[n+e]),t.push(p[n]);p.splice(0,p.length,...t)}let m=[],h=[],g=166,_=28;if(a){let e=Math.max(2,Math.min(3,d.length)),n=Math.floor((764-(e-1)*16)/e);g=Math.min(200,n-22),_=28,d.slice(0,e).forEach((e,r)=>{let a=18+r*(n+16),o=e.color||t[r%t.length];m.push(`    (:zone :id "${i(e.id)}" :label "${i(e.label)}" :accept "${i(e.accept)}" :x ${a} :y 60 :w ${n} :h 232 :capacity 6 :color "${o}" :hint "${i(e.hint||`Items belonging to ${e.label}`)}")`),h.push(`  <rect x="${a}" y="60" width="${n}" height="24" rx="6" fill="${o}" fill-opacity="0.16" pointer-events="none"/>`)})}else{let e=Math.max(2,Math.min(6,d.length)),n=e>4,a=Math.ceil(e/(n?2:1)),o=n?364:680,s=a<=3?52:44,c=a<=3?18:12,l=Math.round(64+(226-(a*s+(a-1)*c))*.5);g=n?228:340,_=30,d.slice(0,e).forEach((e,u)=>{let d=n?Math.floor(u/a):0,f=n?u%a:u,p=n?d===0?22:414:60,v=l+f*(s+c),y=e.color||t[u%t.length],b=p+(o-g-8),x=v+Math.round((s-(_+6))*.5);m.push(`    (:zone :id "${i(e.id)}" :label "${i(e.label||`Slot ${u+1}`)}" :accept "${i(e.accept)}" :x ${b} :y ${x} :w ${g+6} :h ${_+6} :capacity 1 :color "${y}" :hint "${i(e.hint||e.label)}")`),h.push(`  <g pointer-events="none"><rect x="${p}" y="${v}" width="${o}" height="${s}" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/><circle cx="${p+20}" cy="${v+s*.5}" r="12" fill="${y}" fill-opacity="0.22" stroke="${y}" stroke-width="1.5"/><text x="${p+20}" y="${v+s*.5+4}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="900" fill="${y}">${u+1}</text><text x="${p+40}" y="${v+s*.5+4}" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="700" fill="#cbd5e1">${r((e.label||`Step ${u+1}`).slice(0,n?19:46))}</text></g>`)})}let v=p.length<=4?p.length:Math.min(4,Math.ceil(p.length/2)),y=Math.ceil(p.length/Math.max(1,v)),b=Math.min(g,Math.floor((740-(v-1)*12)/Math.max(1,v))),x=y<=2?28:22,S=y<=2?6:3,C=y<=2?364:356,w=[];p.forEach(({it:e,idx:r},a)=>{let o=Math.floor(a/v),s=a%v,c=Math.min(v,p.length-o*v),l=c*b+(c-1)*12,u=Math.round(18+(764-l)*.5)+s*(b+12),d=C+o*(x+S),f=e.id?n(e.id,`it`):`item-${r+1}`,m=e.color||t[r%t.length];w.push(`    (:item :id "${i(f)}" :label "${i(e.label)}" :group "${i(e.group)}" :x ${u} :y ${d} :w ${b} :h ${x} :color "${m}" :hint "${i(e.hint||e.label)}")`)});let T=`;; ${i(c)} — Generated Zero-JS Drag-and-Drop Cartridge
(:scene :id "${i(o)}"
  :title "${i(c)}"
  :stage "${i(l)}"
  :type "App"
  :duration 12

  (:use-skill "drag-match" :board "${i(s)}" :prefix "mb")

  (:match-board :id "${i(s)}"
    :zones-target "#mb-zones-root"
    :tray-target "#mb-tray-root"
    :prefix "mb"
    :mode "${a?`bucket`:`order`}"
    :instant-check ${e.instantCheck?`true`:`false`}
    :snap-back true
    :item-w ${b}
    :item-h ${x}
    :rx 7
${m.join(`
`)}
${w.join(`
`)})

  (:bindings
    (:target "#mb-score-text"  :text "(concat mbCorrect ' / ' mbTotal ' Matched (' mbPercent '%)')")
    (:target "#mb-prog-bar"    :attr "width" :expr "(* (/ (max 0 mbCorrect) (max 1 mbTotal)) 222)")
    (:target "#mb-hint-text"   :text "(str mbSelectedHint)")
    (:target "#mb-status-text" :text "(str mbStatus)"))
)
`,E=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(c)}">
  <defs>
    <linearGradient id="bg-mb-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-mb-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${r(c.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="600" fill="#94a3b8">${r(l)} • ${r(u.slice(0,86))}</text>

  <text id="mb-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${f.length} Matched (0%)</text>
  <rect x="560" y="27" width="222" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="mb-prog-bar" x="560" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Zone Backdrop Decorations -->
${h.join(`
`)}

  <!-- Active Hint / Read-Aloud Strip -->
  <rect x="18" y="304" width="764" height="30" rx="7" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
  <text id="mb-hint-text" x="30" y="323" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="600" fill="#cbd5e1">Drag any label onto its matching target, or tap a label then tap a target.</text>
  <g id="mb-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="698" y="308" width="78" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.1"/>
    <text x="737" y="322.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.2" font-weight="800" fill="#f8fafc" pointer-events="none">🔊 Hint</text>
  </g>

  <!-- Bottom Draggable Card Tray -->
  <rect id="mb-tray-bg" x="18" y="342" width="764" height="90" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.3" style="cursor:pointer"/>
  <text x="30" y="354" font-family="system-ui,-apple-system,sans-serif" font-size="9" font-weight="800" fill="#64748b" letter-spacing="0.8" pointer-events="none">LABEL TRAY — DRAG CARDS UP TO TARGETS (OR TAP TO PICK &amp; PLACE)</text>

  <g id="mb-zones-root"/>
  <g id="mb-tray-root"/>

  <!-- Footer Toolbar -->
  <rect x="0" y="438" width="800" height="42" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="mb-status-text" x="18" y="463" font-family="system-ui,-apple-system,sans-serif" font-size="11.2" font-weight="700" fill="#e2e8f0">Drag a card onto a target — or tap a card, then tap a target.</text>
  <g id="mb-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="462" y="446" width="74" height="26" rx="6" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="499" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="mb-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="544" y="446" width="72" height="26" rx="6" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.2"/>
    <text x="580" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="mb-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="624" y="446" width="74" height="26" rx="6" fill="#b45309" stroke="#fbbf24" stroke-width="1.2"/>
    <text x="661" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="mb-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="706" y="446" width="74" height="26" rx="6" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="743" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`;return{id:o,title:c,stage:l,kind:e.kind,astText:T,svgText:E,stats:`${d.length} target ${a?`buckets`:`slots`} • ${f.length} draggable cards`}}function u(e){let t=e.replace(/[^a-zA-Z']/g,``),n=t.toLowerCase(),r=[`igh`,`ear`,`air`,`ure`,`sh`,`ch`,`th`,`ng`,`ai`,`ee`,`oa`,`oo`,`ar`,`or`,`ur`,`ow`,`oi`,`er`,`qu`,`ck`,`ff`,`ll`,`ss`,`zz`],i=[],a=0;for(;a<n.length;){let e=``;for(let t of r)if(n.startsWith(t,a)){e=t;break}e?(i.push(e),a+=e.length):(i.push(n[a]),a+=1)}return{clean:t||e,phonemes:i.length>0?i:[n]}}function d(e){let o=e.id?n(e.id,`book`):n(e.title,`book`),s=(e.title||`Decodable Phonics Storybook`).trim().slice(0,72),c=(e.stage||`EYFS/KS1 PHONICS`).trim().toUpperCase().slice(0,32),l=(e.focusSound||`Phonics Blending`).trim(),d=(e.pages||[]).slice(0,6);d.length===0&&d.push({heading:`Page 1`,text:`Sam can run in the bright sun.`,emoji:`☀️`},{heading:`Page 2`,text:`A big red ship is on the sea.`,emoji:`🚢`},{heading:`Page 3`,text:`Sam sits on a log by the pond.`,emoji:`🐸`});let f=d.length,p=`'${a(d[f-1].text)}'`;for(let e=f-2;e>=0;e--)p=`(if (= (round page) ${e}) '${a(d[e].text)}' ${p})`;let m=[],h=[],g=[],_=[],v=[],y=0;for(let e=0;e<f;e++){let n=d[e],a=(e/f).toFixed(2),o=((e+1)/f).toFixed(2),s=a,c=n.text.split(/\s+/).filter(Boolean).length;y+=Math.max(6,Math.ceil(c*.85+2.5)),h.push(`    (:start ${a} :end ${o} :en "${i(n.text)}")`),g.push(`    (:t ${s} :title "${i(n.heading||`Page ${e+1}`)}" :rule "${i(n.text)}")`),m.push(`    (:target "#book-page-${e}" :attr "display" :expr "(if (= (round page) ${e}) 'inline' 'none')")`,`    (:target "#sb-page-${e}"   :attr "opacity" :expr "(if showButtons '1' '0')")`,`    (:target "#page-dot-${e}"  :attr "fill"    :expr "(if (= (round page) ${e}) '#0284c7' '#cbd5e1')")`);let p=Math.round(400-(f-1)*26/2+e*26);v.push(`  <circle id="page-dot-${e}" class="page-dot" data-page="${e}" cx="${p}" cy="442" r="7" fill="${e===0?`#0284c7`:`#cbd5e1`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let b=n.text.split(/\s+/).filter(Boolean).slice(0,14),x=[],S=[],C=64,w=236;for(let e of b){let t=u(e),n=Math.max(54,e.length*16+22);C+n>736&&(C=64,w+=66);let i=t.phonemes.join(` - `),a=`${t.clean}  →  ${i}`;x.push(`      <g class="book-word" data-word="${r(t.clean)}" data-phonemes="${r(t.phonemes.join(` `))}" data-hint="${r(a)}" role="button" tabindex="0" style="cursor:pointer"><rect x="${C}" y="${w}" width="${n}" height="44" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/><text x="${C+n*.5}" y="${w+29}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800" fill="#0f172a" pointer-events="none">${r(e)}</text></g>`);let o=t.phonemes.length,s=(n-16)/Math.max(1,o);t.phonemes.forEach((e,t)=>{let n=C+8+t*s+s*.5;e.length>1?S.push(`      <line x1="${(n-Math.min(10,s*.36)).toFixed(1)}" y1="${w+53}" x2="${(n+Math.min(10,s*.36)).toFixed(1)}" y2="${w+53}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>`):S.push(`      <circle cx="${n.toFixed(1)}" cy="${w+53}" r="3.4" fill="#0284c7"/>`)}),C+=n+12}let T=t[e%t.length];_.push(`  <g id="book-page-${e}" display="${e===0?`inline`:`none`}">
    <rect x="44" y="64" width="712" height="142" rx="14" fill="#f8fafc" stroke="${T}" stroke-width="2.2"/>
    <circle cx="122" cy="135" r="44" fill="${T}" fill-opacity="0.18"/>
    <text x="122" y="152" text-anchor="middle" font-size="48">${r(n.emoji||`📖`)}</text>
    <text x="190" y="112" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#0369a1" letter-spacing="0.6">${r((n.heading||`PAGE ${e+1}`).toUpperCase())}</text>
    <text x="190" y="144" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="800" fill="#0f172a">${r(n.text.slice(0,48))}</text>
    <text x="190" y="170" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#475569">Focus: ${r(l)} • Tap any word tile below to hear &amp; blend its sounds</text>
    <g>
${x.join(`
`)}
    </g>
    <g id="sb-page-${e}" opacity="1" pointer-events="none">
${S.join(`
`)}
    </g>
  </g>`)}return{id:o,title:s,stage:c,kind:`storybook`,astText:`;; ${i(s)} — Generated Zero-JS Decodable Phonics Storybook
(:scene :id "${i(o)}"
  :title "${i(s)}"
  :stage "${i(c)}"
  :type "Slide"
  :duration ${Math.max(f*6,y)}

  (:use-skill "storybook-reader" :pages ${f})

  (:vars
    (:var :name "page" :val 0 :min 0 :max ${f-1} :step 1 :label "Story Page")
    (:var :name "showButtons" :val true :label "Show Sound Buttons")
    (:var :name "activeWord" :val "Tap any word above to see & hear its sounds" :label "Selected Word Helper")
    (:var :name "activePhonemes" :val "" :label "Selected Word Phonemes"))

  (:computed
    (:name "pageText" :expr "${p}"))

  (:subtitles
${h.join(`
`)})

  (:keyframes
${g.join(`
`)})

  (:bindings
${m.join(`
`)}
    (:target "#book-page-num"     :text "(concat 'Page ' (+ (round page) 1) ' of ${f}')")
    (:target "#decoder-hint-txt"  :text "(str activeWord)")
    (:target "#btn-toggle-sb-txt" :text "(if showButtons '● Sound Buttons: ON' '○ Sound Buttons: OFF')"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(s)}">
  <rect x="0" y="0" width="800" height="480" fill="#f1f5f9"/>
  <rect x="0" y="0" width="800" height="50" fill="#0f172a"/>
  <text x="20" y="24" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="900" fill="#ffffff">${r(s)}</text>
  <text x="20" y="40" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="700" fill="#94a3b8">${r(c)} • ${r(l)}</text>
  <text id="book-page-num" x="780" y="31" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#38bdf8">Page 1 of ${f}</text>

${_.join(`
`)}

  <!-- Decoder Helper Bar -->
  <rect x="44" y="376" width="712" height="36" rx="9" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.4"/>
  <text id="decoder-hint-txt" x="60" y="399" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#075985">Tap any word above to see &amp; hear its sounds</text>
  <g id="btn-sound-out" role="button" tabindex="0" style="cursor:pointer">
    <rect x="634" y="381" width="114" height="26" rx="6" fill="#0284c7"/>
    <text x="691" y="398" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Sound Out</text>
  </g>

  <!-- Navigation & Controls Footer -->
  <g id="btn-prev-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="44" y="426" width="106" height="34" rx="8" fill="#1e293b"/>
    <text x="97" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="160" y="426" width="126" height="34" rx="8" fill="#059669"/>
    <text x="223" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Page</text>
  </g>
${v.join(`
`)}
  <g id="btn-toggle-sb" role="button" tabindex="0" style="cursor:pointer">
    <rect x="502" y="426" width="144" height="34" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.4"/>
    <text id="btn-toggle-sb-txt" x="574" y="447" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#0f172a" pointer-events="none">● Sound Buttons: ON</text>
  </g>
  <g id="btn-next-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="656" y="426" width="100" height="34" rx="8" fill="#0284c7"/>
    <text x="706" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">Next ▶</text>
  </g>
</svg>
`,stats:`${f} interactive pages • clickable phonics sound buttons`}}function f(e,t,n){let r=String(e||``).trim().split(/\s+/).filter(Boolean);if(r.length===0)return[];let i=[],a=``;for(let e of r){let r=a?`${a} ${e}`:e;if(r.length>t&&a){if(i.push(a),a=e,i.length>=n-1)break}else a=r}if(a&&i.length<n&&i.push(a),i.length===n&&r.join(` `).length>i.join(` `).length+3){let e=i[n-1];i[n-1]=e.length>t-1?`${e.slice(0,t-1)}…`:`${e}…`}return i}function p(e){let o=e.id?n(e.id,`deck`):n(e.title,`deck`),s=(e.title||`Interactive Briefing Deck`).trim().slice(0,72),c=(e.stage||`PRESENTATION DECK`).trim().toUpperCase().slice(0,32),l=(e.slides||[]).slice(0,8);l.length===0&&l.push({heading:`Executive Overview`,subtitle:`Core objectives and operational standards`,bullets:[`Standardise procedures with a single offline-ready interactive deck`,`Use arrow keys, slide dots, or Read Aloud for consistent delivery`,`Press N or click Notes anytime to reveal presenter guidance`],callout:`Key Metric: < 10 KB offline cartridge with zero cloud dependencies`,notes:`Welcome participants and outline the core objectives for this briefing.`,badge:`OVERVIEW`},{heading:`Standard Operating Steps`,subtitle:`Follow each stage in sequence before signing off`,bullets:[`Verify equipment readiness and clear access routes before starting`,`Log anomalies immediately using the designated escalation channel`,`Confirm completion checks with the shift supervisor`],callout:`Tip: Toggle the whiteboard pen (W) to annotate directly on any slide`,notes:`Walk through the three operational checkpoints and invite questions.`,badge:`PROCEDURE`});let u=l.length,d=`'${a(`${l[u-1].heading}. ${(l[u-1].bullets||[]).join(`. `)}`)}'`,p=`'${a(l[u-1].notes||l[u-1].callout||`Use arrow keys or Next to step through this deck.`)}'`;for(let e=u-2;e>=0;e--){let t=l[e],n=`${t.heading}. ${t.subtitle?`${t.subtitle}. `:``}${(t.bullets||[]).join(`. `)}`,r=t.notes||t.callout||`Presenter guidance for slide ${e+1}: ${t.heading}.`;d=`(if (= (round slide) ${e}) '${a(n)}' ${d})`,p=`(if (= (round slide) ${e}) '${a(r)}' ${p})`}let m=[],h=[],g=[],_=[],v=[];for(let e=0;e<u;e++){let n=l[e],a=t[e%t.length],o=(e/u).toFixed(2),s=((e+1)/u).toFixed(2),c=u>1?(e/(u-1)).toFixed(2):`0.00`;h.push(`    (:start ${o} :end ${s} :en "${i(`${n.heading}: ${(n.bullets||[]).slice(0,2).join(`; `)}`)}")`),g.push(`    (:t ${c} :title "${i(n.heading)}" :rule "${i(n.subtitle||n.callout||n.heading)}")`),m.push(`    (:target "#slide-${e}"     :attr "display" :expr "(if (= (round slide) ${e}) 'inline' 'none')")`,`    (:target "#slide-dot-${e}" :attr "fill"    :expr "(if (= (round slide) ${e}) '#38bdf8' '#334155')")`,`    (:target "#slide-dot-${e}" :attr "r"       :expr "(if (= (round slide) ${e}) '7' '5')")`);let d=Math.round(400-(u-1)*24/2+e*24);v.push(`  <circle id="slide-dot-${e}" class="slide-dot" data-slide="${e}" cx="${d}" cy="456" r="${e===0?7:5}" fill="${e===0?`#38bdf8`:`#334155`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let p=(n.bullets||[]).slice(0,4).map((e,t)=>{let n=166+t*48,i=f(e,64,2),o=i.map((e,t)=>`<tspan x="74" dy="${t===0?0:17}">${r(e)}</tspan>`).join(``);return`    <g><rect x="44" y="${n-18}" width="712" height="40" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.1"/><circle cx="60" cy="${n+2}" r="4.5" fill="${a}"/><text x="74" y="${i.length>1?n-2:n+6}" font-family="system-ui,-apple-system,sans-serif" font-size="13.5" font-weight="600" fill="#e2e8f0">${o}</text></g>`}),y=n.callout?`    <rect x="44" y="362" width="712" height="40" rx="9" fill="#0c2440" stroke="${a}" stroke-width="1.4"/><text x="60" y="387" font-family="system-ui,-apple-system,sans-serif" font-size="12.5" font-weight="800" fill="#f8fafc">★ ${r(n.callout.slice(0,84))}</text>`:``,b=(n.badge||`SLIDE ${e+1}`).toUpperCase().slice(0,18);_.push(`  <g id="slide-${e}" display="${e===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="354" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>
    <rect x="24" y="64" width="752" height="6" rx="3" fill="${a}"/>
    <rect x="44" y="84" width="${Math.max(76,b.length*8+22)}" height="22" rx="6" fill="${a}" fill-opacity="0.18" stroke="${a}" stroke-width="1"/>
    <text x="${44+Math.max(76,b.length*8+22)/2}" y="99" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="${a}" letter-spacing="0.6">${r(b)}</text>
    <text x="44" y="132" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="900" fill="#f8fafc">${r(n.heading.slice(0,56))}</text>
    ${n.subtitle?`<text x="44" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#94a3b8">${r(n.subtitle.slice(0,86))}</text>`:``}
${p.join(`
`)}
${y}
  </g>`)}return{id:o,title:s,stage:c,kind:`slide-deck`,astText:`;; ${i(s)} — Generated Zero-JS Slide Deck Cartridge
(:scene :id "${i(o)}"
  :title "${i(s)}"
  :stage "${i(c)}"
  :type "Slide"
  :duration ${u*4}

  (:use-skill "slide-deck" :slides ${u})

  (:computed
    (:name "slideText"  :expr "${d}")
    (:name "slideNotes" :expr "${p}"))

  (:subtitles
${h.join(`
`)})

  (:keyframes
${g.join(`
`)})

  (:bindings
${m.join(`
`)}
    (:target "#deck-slide-num"   :text "(concat 'Slide ' (+ (round slide) 1) ' of ${u}')")
    (:target "#deck-prog-bar"    :attr "width" :expr "(* (/ (+ (round slide) 1) ${u}) 200)")
    (:target "#deck-notes-panel" :attr "display" :expr "(if (> showNotes 0) 'inline' 'none')")
    (:target "#deck-notes-text"  :text "(str slideNotes)")
    (:target "#btn-notes-txt"    :text "(if (> showNotes 0) '📝 Notes: ON' '📝 Notes')"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(s)}">
  <defs>
    <linearGradient id="bg-deck-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-deck-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${r(s.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${r(c)} • Arrow keys to step • N for Notes • R to Read Aloud</text>

  <text id="deck-slide-num" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#38bdf8">Slide 1 of ${u}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="deck-prog-bar" x="582" y="27" width="${Math.round(200/u)}" height="8" rx="4" fill="#38bdf8"/>

${_.join(`
`)}

  <!-- Presenter Notes Overlay (Toggled by #btn-toggle-notes or N) -->
  <g id="deck-notes-panel" display="none">
    <rect x="36" y="356" width="728" height="58" rx="10" fill="#020617" fill-opacity="0.96" stroke="#38bdf8" stroke-width="1.6"/>
    <text x="52" y="375" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="#38bdf8" letter-spacing="0.6">PRESENTER NOTES</text>
    <text id="deck-notes-text" x="52" y="396" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#e2e8f0">Presenter guidance appears here.</text>
  </g>

  <!-- Uniform Footer Navigation Bar -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="96" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="66" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="122" y="440" width="108" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="176" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read</text>
  </g>
${v.join(`
`)}
  <g id="btn-toggle-notes" role="button" tabindex="0" style="cursor:pointer">
    <rect x="556" y="440" width="118" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text id="btn-notes-txt" x="615" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#e2e8f0" pointer-events="none">📝 Notes</text>
  </g>
  <g id="btn-next-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="682" y="440" width="100" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="732" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next ▶</text>
  </g>
</svg>
`,stats:`${u} interactive slides • speaker notes • TTS & keyboard nav`}}function m(e){return e===`safety`?`  <!-- Workplace / Safety Floorplan Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <rect x="44" y="92" width="394" height="300" rx="6" fill="#091322" stroke="#334155" stroke-width="1.5" stroke-dasharray="6 4"/>
  <rect x="62" y="110" width="150" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="137" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">OPERATIONS BAY</text>
  <rect x="236" y="110" width="184" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="328" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">CONTROL &amp; STORAGE</text>
  <rect x="62" y="242" width="358" height="44" rx="6" fill="#065f46" fill-opacity="0.22" stroke="#10b981" stroke-width="1.2"/>
  <text x="241" y="268" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#34d399" letter-spacing="1">CLEAR ESCAPE CORRIDOR → MUSTER POINT</text>
  <rect x="62" y="304" width="358" height="72" rx="6" fill="#1e293b" fill-opacity="0.35" stroke="#475569" stroke-width="1.2"/>
  <text x="241" y="344" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#64748b">LOADING &amp; ACCESS PERIMETER</text>`:e===`architecture`?`  <!-- Layered System Architecture Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <line x1="241" y1="115" x2="241" y2="365" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 5" opacity="0.5"/>
  <line x1="118" y1="240" x2="364" y2="240" stroke="#10b981" stroke-width="2" stroke-dasharray="5 5" opacity="0.5"/>
  <rect x="76" y="96" width="330" height="58" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.3"/>
  <text x="241" y="130" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#7dd3fc">CLIENT / EDGE INTERFACE LAYER</text>
  <rect x="52" y="198" width="166" height="84" rx="9" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
  <text x="135" y="244" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#cbd5e1">CORE RUNTIME</text>
  <rect x="264" y="198" width="166" height="84" rx="9" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
  <text x="347" y="244" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#cbd5e1">POLICY &amp; AUTH</text>
  <rect x="76" y="322" width="330" height="64" rx="9" fill="#064e3b" fill-opacity="0.35" stroke="#10b981" stroke-width="1.3"/>
  <text x="241" y="358" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#6ee7b7">PERSISTENT DATA &amp; OFFLINE VAULT</text>`:`  <!-- Generic Equipment / Technical Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <g stroke="#1e293b" stroke-width="1" opacity="0.6">
    <line x1="26" y1="140" x2="456" y2="140"/><line x1="26" y1="208" x2="456" y2="208"/>
    <line x1="26" y1="276" x2="456" y2="276"/><line x1="26" y1="344" x2="456" y2="344"/>
    <line x1="112" y1="72" x2="112" y2="412"/><line x1="198" y1="72" x2="198" y2="412"/>
    <line x1="284" y1="72" x2="284" y2="412"/><line x1="370" y1="72" x2="370" y2="412"/>
  </g>
  <rect x="86" y="114" width="310" height="256" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="6 4"/>
  <circle cx="241" cy="242" r="76" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>
  <text x="241" y="247" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#7dd3fc" letter-spacing="0.8">INSPECTION STAGE</text>`}function h(e){let o=e.id?n(e.id,`hot`):n(e.title,`hot`),s=(e.title||`Interactive Hotspot Diagram`).trim().slice(0,72),c=(e.stage||`INTERACTIVE DIAGRAM`).trim().toUpperCase().slice(0,32),l=(e.subtitle||`Click any numbered hotspot pin or use Arrow keys to inspect each component`).trim(),u=(e.pins||[]).slice(0,6);u.length===0&&u.push({label:`Emergency Stop Switch`,detail:`Red mushroom button immediately isolates primary power to all actuators.`,tag:`SAFETY`},{label:`Isolation Breaker`,detail:`Lock-out/tag-out rotary isolator used before any maintenance begins.`,tag:`LOTO`},{label:`Pressure Gauge`,detail:`Verify needle remains inside the green 4–6 bar operating band.`,tag:`MONITOR`},{label:`Ventilation Intake`,detail:`Keep unobstructed by at least 500 mm to prevent thermal shutdown.`,tag:`COOLING`});let d=u.length,p=[{x:132,y:146},{x:342,y:146},{x:241,y:242},{x:132,y:336},{x:342,y:336},{x:241,y:112}],h=`'${a(u[d-1].label)}'`,g=`'${a(u[d-1].detail)}'`,_=`'${a((u[d-1].tag||`HOTSPOT ${d}`).toUpperCase())}'`,v=`'${a(`${u[d-1].label}. ${u[d-1].detail}`)}'`;for(let e=d-2;e>=0;e--){let t=u[e],n=e+1;h=`(if (= (round activePin) ${n}) '${a(t.label)}' ${h})`,g=`(if (= (round activePin) ${n}) '${a(t.detail)}' ${g})`,_=`(if (= (round activePin) ${n}) '${a((t.tag||`HOTSPOT ${n}`).toUpperCase())}' ${_})`,v=`(if (= (round activePin) ${n}) '${a(`${t.label}. ${t.detail}`)}' ${v})`}let y=[],b=[],x=[],S=[];u.forEach((e,n)=>{let a=n+1,o=p[n%p.length],s=typeof e.x==`number`&&e.x>=50&&e.x<=430?Math.round(e.x):o.x,c=typeof e.y==`number`&&e.y>=94&&e.y<=390?Math.round(e.y):o.y,l=t[n%t.length];S.push(`    (:t ${(d>1?n/(d-1):0).toFixed(2)} :title "${i(e.label)}" :rule "${i(e.detail)}")`),y.push(`    (:target "#pin-ring-${a}" :attr "opacity" :expr "(if (= (round activePin) ${a}) '1' '0.25')")`,`    (:target "#pin-dot-${a}"  :attr "r"       :expr "(if (= (round activePin) ${a}) '17' '14')")`,`    (:target "#pin-row-${a}"  :attr "fill"    :expr "(if (= (round activePin) ${a}) '#0c2440' '#0b1526')")`,`    (:target "#pin-row-${a}"  :attr "stroke"  :expr "(if (= (round activePin) ${a}) '#38bdf8' '#1e293b')")`,`    (:target "#pin-detail-card-${a}" :attr "display" :expr "(if (= (round activePin) ${a}) 'inline' 'none')")`),b.push(`  <g id="hotspot-pin-${a}" class="hotspot-pin" data-pin="${a}" data-title="${r(e.label)}" data-detail="${r(e.detail)}" role="button" tabindex="0" style="cursor:pointer"><circle id="pin-ring-${a}" cx="${s}" cy="${c}" r="24" fill="${l}" fill-opacity="0.2" stroke="${l}" stroke-width="1.6" opacity="${n===0?`1`:`0.25`}"/><circle id="pin-dot-${a}" cx="${s}" cy="${c}" r="${n===0?17:14}" fill="${l}" stroke="#020617" stroke-width="2.5"/><text x="${s}" y="${c+5}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#020617" pointer-events="none">${a}</text><rect x="${Math.max(32,Math.min(324,s-56))}" y="${c+20}" width="112" height="19" rx="5" fill="#020617" fill-opacity="0.88" stroke="#334155" stroke-width="1" pointer-events="none"/><text x="${Math.max(32,Math.min(324,s-56))+56}" y="${c+33}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" fill="#f8fafc" pointer-events="none">${r(e.label.slice(0,17))}</text></g>`);let u=232+n*29;x.push(`  <g id="hotspot-row-${a}" class="hotspot-pin" data-pin="${a}" data-title="${r(e.label)}" data-detail="${r(e.detail)}" role="button" tabindex="0" style="cursor:pointer"><rect id="pin-row-${a}" x="472" y="${u}" width="302" height="25" rx="6" fill="${n===0?`#0c2440`:`#0b1526`}" stroke="${n===0?`#38bdf8`:`#1e293b`}" stroke-width="1.2"/><circle cx="488" cy="${u+12.5}" r="8" fill="${l}"/><text x="488" y="${u+16}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="#020617" pointer-events="none">${a}</text><text x="504" y="${u+16}" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0" pointer-events="none">${r(e.label.slice(0,34))}</text></g>`)});let C=u.map((e,n)=>{let i=n+1,a=t[n%t.length],o=f(e.detail,40,4).map((e,t)=>`<tspan x="484" dy="${t===0?0:17}">${r(e)}</tspan>`).join(``);return`  <g id="pin-detail-card-${i}" display="${n===0?`inline`:`none`}"><text x="484" y="102" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="${a}" letter-spacing="0.7">PIN ${i} OF ${d} • ${r((e.tag||`INSPECTION POINT`).toUpperCase().slice(0,20))}</text><text x="484" y="126" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#f8fafc">${r(e.label.slice(0,28))}</text><text x="484" y="150" font-family="system-ui,sans-serif" font-size="12" font-weight="600" fill="#cbd5e1">${o}</text></g>`});return{id:o,title:s,stage:c,kind:`hotspot-diagram`,astText:`;; ${i(s)} — Generated Zero-JS Hotspot Diagram Cartridge
(:scene :id "${i(o)}"
  :title "${i(s)}"
  :stage "${i(c)}"
  :type "App"
  :duration 10

  (:use-skill "hotspot-diagram" :pins ${d})

  (:computed
    (:name "pinTitle"     :expr "${h}")
    (:name "pinDetail"    :expr "${g}")
    (:name "pinTag"       :expr "${_}")
    (:name "pinSpeakText" :expr "${v}"))

  (:keyframes
${S.join(`
`)})

  (:bindings
${y.join(`
`)}
    (:target "#hot-counter-text" :text "(concat 'Hotspot ' (round activePin) ' / ${d}')")
    (:target "#hot-prog-bar"     :attr "width" :expr "(* (/ (round activePin) ${d}) 200)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(s)}">
  <defs>
    <linearGradient id="bg-hot-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-hot-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${r(s.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${r(c)} • ${r(l.slice(0,74))}</text>

  <text id="hot-counter-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Hotspot 1 / ${d}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="hot-prog-bar" x="582" y="27" width="${Math.round(200/d)}" height="8" rx="4" fill="#10b981"/>

${m(e.motif)}

  <!-- Interactive Numbered Hotspot Pins -->
${b.join(`
`)}

  <!-- Right Panel: Active Detail Inspector Card + Index List -->
  <rect x="472" y="72" width="302" height="148" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.5"/>
${C.join(`
`)}
${x.join(`
`)}

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="108" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="72" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev Pin</text>
  </g>
  <g id="btn-next-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="134" y="440" width="108" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="188" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next Pin ▶</text>
  </g>
  <g id="btn-read-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="546" y="440" width="124" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="608" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Detail</text>
  </g>
  <g id="btn-reset-pins" role="button" tabindex="0" style="cursor:pointer">
    <rect x="678" y="440" width="104" height="32" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="730" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`,stats:`${d} interactive hotspots • click or keyboard step • TTS`}}function g(e){let t=e.id?n(e.id,`drill`):n(e.title,`drill`),o=(e.title||`Decision & Compliance Drill`).trim().slice(0,72),s=(e.stage||`DECISION DRILL`).trim().toUpperCase().slice(0,32),c=(e.subtitle||`Evaluate each scenario and choose the safest, most compliant action`).trim(),l=(e.questions||[]).slice(0,6);l.length===0&&l.push({situation:`You spot a frayed power cable feeding a workshop drill with exposed copper wires. What should you do first?`,options:[{label:`Isolate power, tag the tool Out of Service, and report it`,correct:!0,feedback:`Correct! Isolating and tagging prevents anyone else from receiving a shock.`},{label:`Wrap electrical tape around it and finish the job quickly`,correct:!1,feedback:`Unsafe: temporary tape repairs on damaged mains cables violate electrical safety rules.`},{label:`Leave it plugged in and mention it at next week’s meeting`,correct:!1,feedback:`Unsafe: leaving a live hazard puts the next colleague at immediate risk.`}]},{situation:`A fire alarm sounds continuously while you are midway through saving a report. What is the required response?`,options:[{label:`Leave immediately via the nearest safe fire exit to the muster point`,correct:!0,feedback:`Correct! Evacuate immediately without collecting belongings and report to your fire warden.`},{label:`Wait two minutes to see if it is only a drill`,correct:!1,feedback:`Incorrect: always treat every continuous alarm as a real emergency.`},{label:`Take the lift down to the lobby to save time`,correct:!1,feedback:`Unsafe: never use lifts during a fire evacuation.`}]});let u=l.length,d=`'${a(l[u-1].situation)}'`;for(let e=u-2;e>=0;e--)d=`(if (= (round qIndex) ${e}) '${a(l[e].situation)}' ${d})`;let p=[],m=[],h=[],g=[`A`,`B`,`C`,`D`];return l.forEach((e,t)=>{h.push(`    (:t ${(u>1?t/(u-1):0).toFixed(2)} :title "Scenario ${t+1}" :rule "${i(e.situation.slice(0,90))}")`),p.push(`    (:target "#q-card-${t}" :attr "display" :expr "(if (= (round qIndex) ${t}) 'inline' 'none')")`);let n=f(e.situation,76,3).map((e,t)=>`<tspan x="44" dy="${t===0?0:20}">${r(e)}</tspan>`).join(``),a=(e.options||[]).slice(0,3).map((e,n)=>{let i=186+n*54,a=e.correct?`choice-btn choice-correct`:`choice-btn choice-wrong`,o=`q-${t}-opt-${n}`;p.push(`    (:target "#${o}-bg" :attr "stroke" :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#10b981' '#f43f5e') '#334155')")`,`    (:target "#${o}-bg" :attr "fill"   :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#064e3b' '#4c0519') '#0b1526')")`);let s=f(e.label,70,2),c=s.map((e,t)=>`<tspan x="86" dy="${t===0?0:15}">${r(e)}</tspan>`).join(``);return`    <g id="${o}" class="${a}" data-opt="${n}" data-correct="${+!!e.correct}" data-feedback="${r(e.feedback)}" role="button" tabindex="0" style="cursor:pointer"><rect id="${o}-bg" x="44" y="${i}" width="712" height="44" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.4"/><rect x="54" y="${i+9}" width="24" height="26" rx="6" fill="#1e293b" stroke="#475569" stroke-width="1"/><text x="66" y="${i+27}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="900" fill="#38bdf8" pointer-events="none">${g[n]}</text><text x="86" y="${s.length>1?i+18:i+27}" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#f8fafc" pointer-events="none">${c}</text></g>`});m.push(`  <g id="q-card-${t}" display="${t===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="106" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
    <text x="44" y="88" font-family="system-ui,sans-serif" font-size="10.5" font-weight="900" fill="#38bdf8" letter-spacing="0.8">SCENARIO ${t+1} OF ${u}</text>
    <text x="44" y="114" font-family="system-ui,sans-serif" font-size="15.5" font-weight="800" fill="#f8fafc">${n}</text>
${a.join(`
`)}
  </g>`)}),{id:t,title:o,stage:s,kind:`scenario-quiz`,astText:`;; ${i(o)} — Generated Zero-JS Decision & Compliance Scenario Cartridge
(:scene :id "${i(t)}"
  :title "${i(o)}"
  :stage "${i(s)}"
  :type "App"
  :duration ${u*4}

  (:use-skill "scenario-quiz" :questions ${u})

  (:computed
    (:name "questionText" :expr "${d}"))

  (:keyframes
${h.join(`
`)})

  (:bindings
${p.join(`
`)}
    (:target "#quiz-score-text" :text "(concat 'Score: ' (round score) ' / ${u}  •  Scenario ' (+ (round qIndex) 1) ' of ${u}')")
    (:target "#quiz-prog-bar"   :attr "width" :expr "(* (/ (+ (round qIndex) 1) ${u}) 200)")
    (:target "#quiz-fb-box"     :attr "stroke" :expr "(if (= answered 0) '#334155' (if (= isCorrect 1) '#10b981' '#f43f5e'))")
    (:target "#quiz-fb-box"     :attr "fill"   :expr "(if (= answered 0) '#0b1526' (if (= isCorrect 1) '#052e16' '#450a0a'))")
    (:target "#quiz-fb-text"    :text "(str feedback)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${r(o)}">
  <defs>
    <linearGradient id="bg-quiz-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-quiz-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${r(o.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${r(s)} • ${r(c.slice(0,68))}</text>

  <text id="quiz-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Score: 0 / ${u}  •  Scenario 1 of ${u}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="quiz-prog-bar" x="582" y="27" width="${Math.round(200/u)}" height="8" rx="4" fill="#10b981"/>

${m.join(`
`)}

  <!-- Live Feedback Banner -->
  <rect id="quiz-fb-box" x="24" y="362" width="752" height="56" rx="10" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <text id="quiz-fb-text" x="42" y="395" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#e2e8f0">Select the best response below to check your decision.</text>

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="96" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="66" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="122" y="440" width="124" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="184" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Prompt</text>
  </g>
  <g id="btn-reset-quiz" role="button" tabindex="0" style="cursor:pointer">
    <rect x="546" y="440" width="104" height="32" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="598" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Restart</text>
  </g>
  <g id="btn-next-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="658" y="440" width="124" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="720" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next Scenario ▶</text>
  </g>
</svg>
`,stats:`${u} decision scenarios • locked scoring • instant feedback`}}function _(e){return e.kind===`slide-deck`?p(e):e.kind===`hotspot-diagram`?h(e):e.kind===`scenario-quiz`?g(e):e.kind===`crossword`?c(e):e.kind===`storybook`?d(e):l(e)}var v=e({LOW_LEVEL_SKILLS:()=>b,SKILL_TEMPLATE_CATALOG:()=>y,compileStarterTemplate:()=>S,getSkillTemplateByKind:()=>x,getSkillTemplateManifestSummary:()=>C}),y=[{kind:`slide-deck`,skill:`slide-deck`,icon:`📽️`,label:`Interactive Slide Deck`,category:`Presentation`,tokenSavings:`~80% fewer tokens`,desc:`PowerPoint-style briefing deck with keyboard arrows, dot nav, presenter notes (N), and Read Aloud (R).`,bestFor:`Executive briefings, Health & Safety inductions, PLC SOPs, coding walkthroughs, and structured lessons.`,useSkillSnippet:`(:use-skill "slide-deck" :slides 5)`,requiredDomIds:[`#slide-0..N`,`#btn-prev-slide`,`#btn-next-slide`,`.slide-dot`,`#btn-toggle-notes`,`#btn-read-slide`],placeholderTopic:`e.g. Fire Safety Induction, Git & CI/CD Workflow, GDPR Essentials, Solar System...`,customPlaceholder:`One slide per line: Heading | Bullet 1 ; Bullet 2 ; Bullet 3 | Optional callout
Fire Prevention | Keep exits clear ; Store flammables safely ; Inspect cables | Zero blocked exits
Alarm Response | Stop work immediately ; Use nearest safe exit ; Report to muster point | Never use lifts`,examples:[{label:`🧯 Fire Safety Induction`,topic:`Workplace Fire Safety Induction`,stage:`HEALTH & SAFETY`},{label:`💻 Git & CI/CD Pipeline`,topic:`Git Branching and CI/CD Workflow`,stage:`ENGINEERING`},{label:`🔒 Data Protection & GDPR`,topic:`GDPR & Cyber Security Essentials`,stage:`COMPLIANCE`},{label:`☀️ Solar System Briefing`,topic:`Solar System & Planetary Orbits`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`slide-deck`,id:`deck-fire-safety`,title:`Workplace Fire Safety Induction`,stage:`HEALTH & SAFETY`,slides:[{badge:`PREVENTION`,heading:`Preventing Workplace Fires`,subtitle:`Every colleague shares responsibility for eliminating ignition hazards`,bullets:[`Keep all fire exits, corridors, and extinguishers completely unobstructed at all times`,`Never overload electrical sockets or use damaged, frayed, or untested leads`,`Store flammable solvents and aerosols inside locked COSHH-rated metal cabinets`],callout:`Rule #1: Report blocked exits or faulty equipment before starting a shift`,notes:`Emphasise daily housekeeping and show where the local COSHH cabinet is located.`},{badge:`DISCOVERY`,heading:`If You Discover a Fire`,subtitle:`Follow the 3-step Raise, Alert, Evacuate protocol immediately`,bullets:[`Break the nearest red manual call point glass to raise the building-wide alarm`,`Alert nearby colleagues and close doors behind you to slow smoke spread`,`Only tackle a small waste-bin fire if trained and your exit route stays behind you`],callout:`Never put yourself between a fire and your escape door`,notes:`Point out the closest red call point outside the training room.`},{badge:`EVACUATION`,heading:`Safe Evacuation & Muster Point`,subtitle:`Move briskly and calmly to your designated assembly area`,bullets:[`Leave work immediately—do not pause to pack bags, laptops, or coats`,`Follow illuminated green running-man signs; never use lifts during an alarm`,`Register with your Floor Fire Warden and never re-enter until cleared`],callout:`Assembly Point A: North Courtyard Car Park (stay clear of fire engines)`,notes:`Confirm who the current Fire Wardens are for this shift.`}]}},{kind:`hotspot-diagram`,skill:`hotspot-diagram`,icon:`📍`,label:`Hotspot Inspector`,category:`Training`,tokenSavings:`~78% fewer tokens`,desc:`Interactive schematic with clickable numbered pins, live detail panel, keyboard step, and Read Aloud.`,bestFor:`Safety station tours, machine control panels, software architecture maps, and labelled diagrams.`,useSkillSnippet:`(:use-skill "hotspot-diagram" :pins 5)`,requiredDomIds:[`.hotspot-pin`,`#btn-prev-pin`,`#btn-next-pin`,`#btn-read-pin`,`#btn-reset-pins`],placeholderTopic:`e.g. Workshop Safety Station, Web App Architecture, CNC Control Panel, Plant Cell...`,customPlaceholder:`One hotspot per line: Label | Inspection detail | Optional tag
Emergency Stop | Immediately cuts 3-phase power to all motors | SAFETY
Lockout Isolator | Padlock in OFF position before servicing | LOTO
First Aid Kit | Restock green box after every logged incident | MEDICAL`,examples:[{label:`🦺 Workshop Safety Floor`,topic:`Workshop Safety & Emergency Station`,stage:`HEALTH & SAFETY`},{label:`🏗️ Offline Web Architecture`,topic:`Modern Offline-First Web Architecture`,stage:`ENGINEERING`},{label:`⚙️ Machinery LOTO Panel`,topic:`Machinery Lockout & Control Panel`,stage:`OPERATIONS`},{label:`🔬 Lab Apparatus Tour`,topic:`Chemistry Lab Safety & Apparatus`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`hotspot-diagram`,id:`hot-workshop-safety`,title:`Workshop Safety & Emergency Station`,stage:`HEALTH & SAFETY`,motif:`safety`,subtitle:`Inspect every mandatory safety checkpoint around the floor`,pins:[{label:`Emergency Stop Button`,tag:`ISOLATION`,detail:`Red mushroom switch kills power to all bay machinery within 200 ms. Reset only after supervisor clearance.`},{label:`CO2 & Foam Extinguishers`,tag:`FIRE`,detail:`Black-band CO2 for electrical panels; cream-band foam for flammable liquids. Check green pressure gauge weekly.`},{label:`Clear Escape Corridor`,tag:`EGRESS`,detail:`Maintain 1.2 m unobstructed width at all times. Illuminated signs remain active for 3 hours on battery backup.`},{label:`Eye Wash & First Aid`,tag:`MEDICAL`,detail:`Flush chemical splashes for 15 minutes continuously. Record every dressing used in the HSE accident book.`},{label:`PPE Locker & Signage`,tag:`PPE`,detail:`Safety glasses, hearing defenders, and steel-toe boots are mandatory before crossing the yellow bay line.`}]}},{kind:`scenario-quiz`,skill:`scenario-quiz`,icon:`🎯`,label:`Decision Scenario Drill`,category:`Assessment`,tokenSavings:`~82% fewer tokens`,desc:`Multi-scenario decision trainer with locked single-attempt scoring, instant corrective feedback, and TTS.`,bestFor:`Hazard response checks, GDPR/phishing compliance, incident triage, code review drills, and quizzes.`,useSkillSnippet:`(:use-skill "scenario-quiz" :questions 4)`,requiredDomIds:[`#q-card-0..N`,`.choice-btn`,`.choice-correct`,`.choice-wrong`,`#btn-prev-q`,`#btn-next-q`,`#btn-reset-quiz`],placeholderTopic:`e.g. Health & Safety Hazard Response, Phishing & Cyber Security, Code Review Security...`,customPlaceholder:`One scenario per line: Situation | *Correct option | Wrong option 1 | Wrong option 2
Frayed mains cable on a drill | *Isolate power and tag Out of Service | Wrap with tape and continue | Leave it for the next shift
Suspicious urgent wire-transfer email | *Verify via known phone number and report | Reply asking if it is real | Click the link to check`,examples:[{label:`⚠️ Hazard Response Drill`,topic:`Workplace Health & Safety Hazard Response`,stage:`HEALTH & SAFETY`},{label:`🛡️ Cyber & Phishing Check`,topic:`Phishing & Data Security Compliance`,stage:`COMPLIANCE`},{label:`💻 Secure Coding Review`,topic:`Secure Programming & Code Review`,stage:`ENGINEERING`},{label:`🧪 Science Lab Safety`,topic:`School Science Lab Safety Scenarios`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`scenario-quiz`,id:`drill-hazard-response`,title:`Workplace Hazard Response Drill`,stage:`HEALTH & SAFETY`,subtitle:`Choose the safest compliant action for each real-world scenario`,questions:[{situation:`You spot a frayed mains cable on a corded workshop drill with exposed copper. What should you do first?`,options:[{label:`Unplug safely, attach an Out-of-Service tag, and report it`,correct:!0,feedback:`Correct! Isolating and tagging stops anyone else from plugging in a live shock hazard.`},{label:`Wrap insulating tape over the nick and finish the task`,correct:!1,feedback:`Unsafe: temporary tape repairs on damaged mains leads fail PAT and HSE rules.`},{label:`Set it back on the bench and mention it next week`,correct:!1,feedback:`Unsafe: leaving defective electrical gear unmarked endangers the next operator.`}]},{situation:`A delivery pallet has been parked across the inward-opening fire exit corridor. What is the right action?`,options:[{label:`Move the pallet immediately to a marked storage bay and log a near-miss`,correct:!0,feedback:`Correct! Fire exits must stay 100% clear at all times—never defer clearance.`},{label:`Leave it there since the driver is returning in 20 minutes`,correct:!1,feedback:`Non-compliant: an emergency can happen at any second; 20 minutes is far too long.`},{label:`Put a traffic cone beside it so people walk carefully around it`,correct:!1,feedback:`Non-compliant: cones do not restore legal fire egress width.`}]},{situation:`You receive an unlabelled bottle of clear solvent on a workbench. How should you handle it?`,options:[{label:`Do not sniff or use it; quarantine it and notify the COSHH supervisor`,correct:!0,feedback:`Correct! Unlabelled chemicals must be quarantined until positively identified or safely disposed.`},{label:`Smell the open cap briefly to tell if it is alcohol or water`,correct:!1,feedback:`Hazardous: inhaling unknown vapour can cause severe respiratory injury.`},{label:`Pour it down the nearest sink with plenty of cold water`,correct:!1,feedback:`Hazardous: unknown solvents can react violently or contaminate drainage.`}]}]}},{kind:`crossword`,skill:`crossword-puzzle`,icon:`🧩`,label:`Crossword Puzzle`,category:`Assessment`,tokenSavings:`~85% fewer tokens`,desc:`Auto-interlocking grid, Across & Down clues, keyboard/touch input, Hints, Check & Reset.`,bestFor:`Glossary drills, safety acronyms, technical terminology, and revision.`,useSkillSnippet:`(:use-skill "crossword-puzzle" :cw "grid-id" :prefix "cw")`,requiredDomIds:[`#cw-grid-root`,`#cw-clues-root`,`#cw-btn-check`,`#cw-btn-hint`,`#cw-btn-reveal`,`#cw-btn-reset`],placeholderTopic:`e.g. Health & Safety Terms, Web Programming, The Tudors, Solar System...`,customPlaceholder:`One WORD: clue per line (optional)
HAZARD: Anything with the potential to cause harm
MUSTER: Designated safe assembly point during evacuation
AUDIT: Systematic inspection of compliance records`,examples:[{label:`🦺 Safety & Compliance Terms`,topic:`Workplace Health & Safety Glossary`,stage:`HEALTH & SAFETY`},{label:`💻 Programming Vocabulary`,topic:`Software Engineering & Coding Terms`,stage:`ENGINEERING`},{label:`👑 The Tudors (KS2)`,topic:`The Tudors`,stage:`KS2 HISTORY`},{label:`🪐 Solar System (KS2)`,topic:`Solar System & Planets`,stage:`KS2 SCIENCE`}],starterSpec:{kind:`crossword`,id:`cw-safety-terms`,title:`Health & Safety Glossary Crossword`,stage:`HEALTH & SAFETY`,words:[{word:`HAZARD`,clue:`Anything with the potential to cause injury or harm`},{word:`MUSTER`,clue:`Designated assembly point during an evacuation`},{word:`AUDIT`,clue:`Structured check of safety procedures and logs`},{word:`GUARD`,clue:`Physical barrier preventing contact with moving parts`},{word:`RISK`,clue:`Likelihood and severity of harm from a hazard`},{word:`EXIT`,clue:`Illuminated route leading directly to safety`}]}},{kind:`drag-bucket`,skill:`drag-match`,icon:`🗂️`,label:`Category Sorting`,category:`Training`,tokenSavings:`~82% fewer tokens`,desc:`Drag-and-drop tiles into 2–3 category buckets with tap-to-place & instant feedback.`,bestFor:`Hazard classification, compliance vs breach, frontend vs backend, and curriculum sorting.`,useSkillSnippet:`(:use-skill "drag-match" :board "board-id" :prefix "mb")`,requiredDomIds:[`#mb-zones-root`,`#mb-tray-root`,`#mb-btn-check`,`#mb-btn-hint`,`#mb-btn-reveal`,`#mb-btn-reset`],placeholderTopic:`e.g. Fire Extinguisher Classes, Safe vs Unsafe Data, States of Matter...`,customPlaceholder:`One Category: item 1, item 2, item 3 per line (optional)
Electrical Fire: CO2 Extinguisher, Isolate Mains, Dry Powder
Paper & Wood: Water Jet, Foam Spray, Fire Blanket`,examples:[{label:`⚠️ Hazard Categories`,topic:`Physical, Chemical & Ergonomic Hazards`,stage:`HEALTH & SAFETY`},{label:`🧊 States of Matter`,topic:`States of Matter (Solid, Liquid, Gas)`,stage:`KS2 SCIENCE`},{label:`⚡ Renewable vs Fossil`,topic:`Renewable vs Non-Renewable Energy`,stage:`KS3 PHYSICS`},{label:`💻 Frontend vs Backend`,topic:`Frontend vs Backend Web Engineering`,stage:`ENGINEERING`}],starterSpec:{kind:`drag-bucket`,id:`sort-hazards`,title:`Workplace Hazard Classification`,stage:`HEALTH & SAFETY`,subtitle:`Sort each hazard into Physical, Chemical, or Ergonomic`,zones:[{id:`z-phys`,label:`Physical`,accept:`phys`,color:`#38bdf8`},{id:`z-chem`,label:`Chemical`,accept:`chem`,color:`#10b981`},{id:`z-ergo`,label:`Ergonomic`,accept:`ergo`,color:`#a78bfa`}],items:[{label:`Wet Corridor Floor`,group:`phys`,color:`#38bdf8`},{label:`Exposed Cable`,group:`phys`,color:`#38bdf8`},{label:`Unguarded Saw`,group:`phys`,color:`#38bdf8`},{label:`Solvent Vapour`,group:`chem`,color:`#10b981`},{label:`Acid Splash`,group:`chem`,color:`#10b981`},{label:`Silica Dust`,group:`chem`,color:`#10b981`},{label:`Heavy Twisting Lift`,group:`ergo`,color:`#a78bfa`},{label:`Glare on Monitor`,group:`ergo`,color:`#a78bfa`},{label:`Repetitive Strain`,group:`ergo`,color:`#a78bfa`}]}},{kind:`drag-order`,skill:`drag-match`,icon:`🔢`,label:`Step Sequencing`,category:`Training`,tokenSavings:`~82% fewer tokens`,desc:`Scrambled steps users drag into exact procedural, chronological, or operational order.`,bestFor:`Lock-out/tag-out SOPs, software deployment pipelines, emergency steps, and timelines.`,useSkillSnippet:`(:use-skill "drag-match" :board "board-id" :prefix "mb")`,requiredDomIds:[`#mb-zones-root`,`#mb-tray-root`,`#mb-btn-check`,`#mb-btn-hint`,`#mb-btn-reveal`,`#mb-btn-reset`],placeholderTopic:`e.g. Lockout-Tagout SOP, Software Release Pipeline, Water Cycle, Tudor Timeline...`,customPlaceholder:`One step per line in the correct order (optional)
1. Notify Operators: Inform affected staff before shutdown
2. Shut Down: Stop machine using normal controls
3. Isolate & Lock: Apply personal padlock and danger tag
4. Verify Zero Energy: Test start button to confirm dead state`,examples:[{label:`🔒 Lockout-Tagout SOP`,topic:`Lockout Tagout Machine Isolation SOP`,stage:`HEALTH & SAFETY`},{label:`🚀 CI/CD Release Steps`,topic:`Software CI/CD Release Pipeline`,stage:`ENGINEERING`},{label:`🌧️ Order the Water Cycle`,topic:`The Water Cycle Stages`,stage:`KS2 GEOGRAPHY`},{label:`🔬 Scientific Method`,topic:`The Scientific Method`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`drag-order`,id:`order-loto-sop`,title:`Lockout-Tagout (LOTO) Procedure`,stage:`HEALTH & SAFETY`,subtitle:`Place the five safe machine-isolation steps in strict order`,zones:[{id:`slot-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Step 2`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`Step 3`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`Step 4`,accept:`s4`,color:`#a78bfa`},{id:`slot-5`,label:`Step 5`,accept:`s5`,color:`#fb923c`}],items:[{label:`Notify Team`,group:`s1`,hint:`Alert all operators before shutting equipment down`,color:`#38bdf8`},{label:`Normal Shutdown`,group:`s2`,hint:`Stop the machine cleanly using standard controls`,color:`#22d3ee`},{label:`Isolate Energy`,group:`s3`,hint:`Switch off mains breaker, air valve, or hydraulic supply`,color:`#10b981`},{label:`Apply Lock & Tag`,group:`s4`,hint:`Fit your personal padlock and signed danger tag`,color:`#a78bfa`},{label:`Verify Zero State`,group:`s5`,hint:`Press Start to confirm zero residual energy before work`,color:`#fb923c`}]}},{kind:`storybook`,skill:`storybook-reader`,icon:`📖`,label:`Guided Reader`,category:`Reading`,tokenSavings:`~75% fewer tokens`,desc:`Multi-page clickable word-by-word reader with sound buttons, page dots, and TTS read-aloud.`,bestFor:`Phonics decodable storybooks, accessible easy-read guides, and ESL / early literacy.`,useSkillSnippet:`(:use-skill "storybook-reader" :pages 5)`,requiredDomIds:[`#book-page-0..N`,`.book-word`,`.page-dot`,`#btn-prev-page`,`#btn-next-page`,`#btn-read-page`,`#btn-toggle-sb`],placeholderTopic:`e.g. Moon Rocket Adventure, Green Seed in the Rain, Easy-Read Safety Guide...`,customPlaceholder:`One short sentence per page (up to 5 lines, optional)
Sam got in the big red ship to zoom to the moon.
The ship went far up into the dark night sky.
Sam stepped out onto the soft grey moon dust.`,examples:[{label:`🚀 Moon Trip (oo / ar)`,topic:`Space Moon Rocket Adventure`,stage:`KS1 PHONICS`},{label:`🌱 Green Seed (ee / ai)`,topic:`Garden Seed in the Spring Rain`,stage:`KS1 PHONICS`},{label:`🤝 Kind Friend (sh / ch)`,topic:`Sharing and Kindness at School`,stage:`EYFS / KS1`},{label:`🐕 Pup at the Beach`,topic:`Chip the Pup at the Beach`,stage:`KS1 PHONICS`}],starterSpec:{kind:`storybook`,id:`book-moon-trip`,title:`Moon Trip in a Zoom Ship`,stage:`KS1 PHONICS`,focusSound:`oo / ar Digraphs`,pages:[{heading:`Ready to Zoom`,emoji:`🚀`,text:`Sam got in the big red ship to zoom up to the moon.`},{heading:`Up Past the Stars`,emoji:`✨`,text:`The ship went far up into the dark night sky.`},{heading:`Soft Moon Dust`,emoji:`🌕`,text:`Sam put on his moon boots and stepped on soft grey dust.`},{heading:`A Bright Star`,emoji:`🔭`,text:`He saw a sharp bright star spark in the deep dark sky.`}]}}],b=[{id:`state-button`,snippet:`(:use-skill "state-button" :btn "door" :label "Open" :toggle-var "door_active")`,purpose:`Accessible Up/Over/Down/Active SVG button with ARIA & Enter/Space.`},{id:`hold-button`,snippet:`(:use-skill "hold-button" :btn "thrust" :code "Space" :hold-var "thrust_on")`,purpose:`Press-and-hold / auto-repeat tactile button + keyboard sync.`},{id:`hold-axis`,snippet:`(:use-skill "hold-axis" :axis-name "steer" :var "x" :min 0 :max 800 :speed 240)`,purpose:`Dual-direction continuous hold control with SOCD cleaning (60/120Hz).`},{id:`frame-timeline`,snippet:`(:use-skill "frame-timeline" :frames 6 :fps 12 :labels "idle=1,run=2,win=6")`,purpose:`Refresh-rate-independent frame clock with named frame labels.`},{id:`mode-screens`,snippet:`(:use-skill "mode-screens" :initial-mode 1 :max-mode 4)`,purpose:`Multi-screen modal state machine (#screen-1..4 display gating).`},{id:`actor-2d`,snippet:`(:use-skill "actor-2d" :actor "ship" :start-x 400 :start-y 240)`,purpose:`Zero-GC 2D transform, opacity, and visibility actor bindings.`},{id:`entity-pool`,snippet:`(:use-skill "entity-pool" :actor "ship" :pool "shot" :enemy "target")`,purpose:`Zero-GC 4-slot pre-allocated projectile/particle pool.`}];function x(e){return y.find(t=>t.kind===e)||y[0]}function S(e){return _(x(e).starterSpec)}function C(){return{version:`1.0`,authoringRule:`Prefer a pre-written template skill first (saves 75-85% tokens and guarantees consistent 800x480 UX). Only write custom raw SVG+AST for bespoke physics, circuit solvers, or custom simulations.`,templates:y.map(e=>({kind:e.kind,skill:e.skill,label:e.label,category:e.category,tokenSavings:e.tokenSavings,bestFor:e.bestFor,useSkillSnippet:e.useSkillSnippet,requiredDomIds:e.requiredDomIds})),composableSkills:b}}export{v as a,C as i,y as n,_ as o,x as r,n as s,b as t};