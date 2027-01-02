import{p as e}from"./cartridge-vault-COfNte5H.js";function t(e){let t=e.length;for(;t>0&&e[t-1]===0;)t--;if(t===0)return``;let n=e.subarray(0,t);if(typeof btoa==`function`){let e=[];for(let t=0;t<n.length;t+=32768)e.push(String.fromCharCode(...n.subarray(t,Math.min(t+32768,n.length))));return btoa(e.join(``))}return Buffer.from(n).toString(`base64`)}function n(e){let t=0;for(let n=0;n<e.length;n++)e[n]!==0&&t++;return t}function r(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function i(t,n){let r=e(t.slice(0,34)),i=e(n.slice(0,28));return`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="application" aria-label="${r}">
  <defs>
    <linearGradient id="p8-shell-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#050814"/>
    </linearGradient>
    <clipPath id="p8-screen-clip">
      <rect x="0" y="0" width="128" height="128"/>
    </clipPath>
  </defs>
  <rect width="800" height="480" fill="url(#p8-shell-bg)"/>
  <g id="scene-root">
    <!-- Bezel & Screen Frame -->
    <rect x="166" y="8" width="468" height="464" rx="18" fill="#1d2b53" stroke="#5f574f" stroke-width="3"/>
    <rect x="174" y="14" width="452" height="452" rx="8" fill="#000000"/>
    <!-- Pure-SVG 128x128 PICO-8 Framebuffer Mount (3.5x crisp integer-aligned vector projection) -->
    <g id="pico8-screen-viewport" transform="translate(176, 16) scale(3.5)" clip-path="url(#p8-screen-clip)" shape-rendering="crispEdges">
      <rect id="pico8-bg-rect" x="0" y="0" width="128" height="128" fill="#000000"/>
      <g id="pico8-root"></g>
    </g>

    <!-- Left Console Wing: Label + Touch D-Pad -->
    <text x="84" y="54" fill="#fff1e8" font-size="11" font-weight="800" text-anchor="middle" font-family="monospace">PICO-8</text>
    <text x="84" y="72" fill="#29adff" font-size="9" font-weight="700" text-anchor="middle" font-family="monospace">PURE-SVG VM</text>
    <g id="p8-dpad" transform="translate(84, 250)">
      <circle cx="0" cy="0" r="62" fill="#0f172a" stroke="#334155" stroke-width="2"/>
      <g id="p8-btn-up" data-p8-btn="2" style="cursor:pointer">
        <rect x="-18" y="-54" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M0 -44 L9 -30 L-9 -30 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-down" data-p8-btn="3" style="cursor:pointer">
        <rect x="-18" y="18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M0 44 L9 30 L-9 30 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-left" data-p8-btn="0" style="cursor:pointer">
        <rect x="-54" y="-18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M-44 0 L-30 -9 L-30 9 Z" fill="#fff1e8"/>
      </g>
      <g id="p8-btn-right" data-p8-btn="1" style="cursor:pointer">
        <rect x="18" y="-18" width="36" height="36" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <path d="M44 0 L30 -9 L30 9 Z" fill="#fff1e8"/>
      </g>
      <circle cx="0" cy="0" r="10" fill="#0b1220"/>
    </g>
    <text x="84" y="344" fill="#94a3b8" font-size="9" text-anchor="middle" font-family="monospace">ARROWS / WASD</text>

    <!-- Right Console Wing: Cartridge Info + Touch O / X Buttons -->
    <text x="716" y="54" fill="#ffec27" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">${r.slice(0,16)}</text>
    <text x="716" y="72" fill="#94a3b8" font-size="8.5" text-anchor="middle" font-family="monospace">${i.slice(0,18)}</text>
    <g id="p8-actions" transform="translate(716, 250)">
      <g id="p8-btn-o" data-p8-btn="4" style="cursor:pointer">
        <circle cx="-24" cy="18" r="26" fill="#ff004d" stroke="#ff77a8" stroke-width="2.5"/>
        <text x="-24" y="24" fill="#fff1e8" font-size="16" font-weight="900" text-anchor="middle" font-family="monospace">O</text>
      </g>
      <g id="p8-btn-x" data-p8-btn="5" style="cursor:pointer">
        <circle cx="28" cy="-20" r="26" fill="#008751" stroke="#00e436" stroke-width="2.5"/>
        <text x="28" y="-14" fill="#fff1e8" font-size="16" font-weight="900" text-anchor="middle" font-family="monospace">X</text>
      </g>
      <g id="p8-btn-ox" data-p8-chord="4,5" style="cursor:pointer">
        <rect x="-34" y="54" width="68" height="22" rx="11" fill="#1e293b" stroke="#ffec27" stroke-width="1.5"/>
        <text x="0" y="69" fill="#ffec27" font-size="10" font-weight="800" text-anchor="middle" font-family="monospace">O + X</text>
      </g>
    </g>
    <text x="716" y="352" fill="#94a3b8" font-size="9" text-anchor="middle" font-family="monospace">Z/C = O · X/V = X</text>
  </g>
</svg>`}function a(e,a){let o={v:1,p8v:e.version,title:e.title,author:e.author,lua:e.lua,gfx:t(e.gfx),map:t(e.map),gff:t(e.gff),sfx:t(e.sfx),music:t(e.music)},s=function(e){let t=new TextEncoder().encode(e);if(typeof btoa==`function`){let e=[];for(let n=0;n<t.length;n+=32768)e.push(String.fromCharCode(...t.subarray(n,Math.min(n+32768,t.length))));return btoa(e.join(``))}return Buffer.from(t).toString(`base64`)}(JSON.stringify(o)),c=i(e.title,e.author),l=r(e.title),u=`(:scene
  :id "${r(a)}"
  :title "${l}"
  :stage "PICO-8 FANTASY CONSOLE"
  :type "Sim"
  :duration 60.0
  (:controls
    (:arrow-step :off)
    (:space-play :off)
    (:num-jump :off)
    (:media-input :on)
    (:whiteboard :on)
    (:audio :on)
  )
  (:pico8-vm "${s}")
  (:vars
    (p8_frame 0)
    (p8_fps 30)
  )
  (:bindings ())
)`,d=0;for(let t=0;t<64;t++){let n=t*4;e.music[n]&64&&e.music[n+1]&64&&e.music[n+2]&64&&e.music[n+3]&64||!e.music[n]&&!e.music[n+1]&&!e.music[n+2]&&!e.music[n+3]||d++}return{id:a,title:e.title,author:e.author,svgMarkup:c,astSource:u,payloadBytes:s.length,luaChars:e.lua.length,nonZeroSprites:n(e.gfx),nonZeroMapTiles:n(e.map),nonZeroSfx:n(e.sfx),nonZeroMusicPatterns:d}}export{a as buildPico8CartridgeAst,i as buildPico8SvgStage};