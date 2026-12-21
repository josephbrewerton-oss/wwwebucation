const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/rolldown-runtime-BLXQ4ufn.js","assets/boot-core-C251ST24.js","assets/ShareStateQrModal-C58kTTTu.js","assets/lessonStateCodec-DaT3TAWL.js","assets/UnifiedImportDrawer-Vr_wq3eI.js","assets/QuickBuilderDrawer-lN97M3UN.js","assets/skillCartridgeCompilers-R3ZFfZMy.js","assets/astBytecode-DsSnm333.js","assets/localCartridgeBuilder-DeLtR5Vz.js","assets/sharedRenderBoundary-BOMSrmIz.js","assets/index-eAUeAxqi.js","assets/index-JMcFo50y.css","assets/SwfTranspilerDrawer-CKPfHt9A.js","assets/swfAstParser-Fzlyic_B.js","assets/filmCartridgeBuilder-DJdKX9kk.js","assets/swfNativeDistiller-Y7PEHGHR.js","assets/FilmOverlayStudioDrawer-CF0SgtoX.js","assets/LabSheetDrawer-CeCwOp_S.js","assets/cartridgeDocEngine-CCt-13Xa.js","assets/playerCatalog-CWub5iCP.js","assets/operational-language-BkIeBa-F.js","assets/cartridgeIntegrity-BxidbTra.js","assets/nanoRemixCopilot-LiJ24zDO.js"])))=>i.map(i=>d[i]);
import{getSavedLanguage as e}from"./operational-language-BkIeBa-F.js";import{A as t,C as n,E as r,G as i,M as a,N as o,R as s,S as c,T as l,Y as u,_ as d,h as f,it as p,j as m,mt as h,o as g,p as _,v}from"./boot-core-C251ST24.js";import{a as y,c as b,l as x,o as S,p as C,u as w}from"./cartridge-vault-C9DdTHeR.js";import{a as T,i as E,o as D,r as O,t as k}from"./cartridgeIntegrity-BxidbTra.js";import{_ as A,a as j,c as M,d as N,f as P,g as F,h as I,i as ee,l as L,m as te,n as R,o as ne,p as re,r as ie,s as ae,t as oe,u as se,v as z,y as ce}from"./playerCatalog-CWub5iCP.js";import{G as B,H as le,J as ue,K as de,O as fe,U as V,W as pe,a as me,c as H,d as U,f as W,g as he,i as ge,l as _e,n as ve,o as G,s as K,u as q}from"./bsl-engine-DWNjjDYH.js";import{a as ye,n as be,r as xe}from"./nanoSiteManager-DOmXR4aC.js";import{n as Se,r as Ce}from"./astBytecode-DsSnm333.js";import{i as we,r as Te}from"./index-eAUeAxqi.js";import{n as Ee}from"./jotter-db-DMLS5HxK.js";function De(e,t){let n=String(t||e||`Interactive Cartridge`).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`),r=`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lumina Offline Cartridge: ${n}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #090d16;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }
    header {
      background: #0f172a;
      border-bottom: 1px solid #1e293b;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .badge {
      background: #16a34a;
      color: #ffffff;
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.5px;
    }
    #stage-container {
      flex: 1;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at center, #1e1b4b 0%, #090d16 100%);
    }
    svg {
      max-width: 95%;
      max-height: 85%;
      filter: drop-shadow(0 10px 25px rgba(0,0,0,0.5));
    }
    footer {
      background: #0f172a;
      border-top: 1px solid #1e293b;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.82rem;
    }
    .btn {
      background: #2563eb;
      color: white;
      border: none;
      padding: 6px 14px;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn:hover { background: #1d4ed8; }
    .scrubber {
      flex: 1;
      margin: 0 16px;
    }
  </style>
</head>
<body>
  <header>
    <div>
      <h1 style="font-size: 1.05rem; font-weight: 800;">${n}</h1>
      <span style="font-size: 0.75rem; color: #94a3b8;">Lumina Interactive Vector Player &bull; Standalone Air-Gapped Cartridge</span>
    </div>
    <span class="badge">100% AIR-GAPPED &bull; ZERO NETWORK</span>
  </header>

  <div id="stage-container">
    <svg id="ast-svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="gridGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="#2563eb" stop-opacity="0.8"/>
        </linearGradient>
      </defs>
      <!-- Coordinate Grid -->
      <line x1="50" y1="450" x2="750" y2="450" stroke="#334155" stroke-width="2"/>
      <line x1="50" y1="50" x2="50" y2="450" stroke="#334155" stroke-width="2"/>
      
      <!-- Interactive Vector Graphic Elements -->
      <polygon id="triangle" points="150,450 550,450 150,150" fill="rgba(59, 130, 246, 0.2)" stroke="#38bdf8" stroke-width="4"/>
      
      <!-- Squares on legs -->
      <rect id="sqA" x="150" y="450" width="400" height="30" fill="rgba(245, 158, 11, 0.25)" stroke="#f59e0b" stroke-width="2"/>
      <rect id="sqB" x="120" y="150" width="30" height="300" fill="rgba(34, 197, 94, 0.25)" stroke="#22c55e" stroke-width="2"/>
      
      <!-- Labels -->
      <text x="350" y="440" fill="#f59e0b" font-weight="800" font-size="20">Leg a (Base)</text>
      <text x="60" y="300" fill="#22c55e" font-weight="800" font-size="20">Leg b (Height)</text>
      <text x="380" y="270" fill="#38bdf8" font-weight="800" font-size="22">Hypotenuse c</text>
      <text x="400" y="100" text-anchor="middle" fill="#f8fafc" font-size="24" font-weight="900">a² + b² = c²</text>
    </svg>
  </div>

  <footer>
    <button class="btn" id="playBtn" onclick="togglePlay()">⏸️ Pause</button>
    <input type="range" class="scrubber" id="timeScrubber" min="0" max="100" value="0" oninput="scrub(this.value)">
    <span id="timeLabel" style="font-weight: 700; color: #38bdf8;">00:00</span>
  </footer>

  <script>
    let isPlaying = true;
    let t = 0;
    const scrubber = document.getElementById('timeScrubber');
    const timeLabel = document.getElementById('timeLabel');
    const playBtn = document.getElementById('playBtn');
    const triangle = document.getElementById('triangle');

    function loop() {
      if (isPlaying) {
        t = (t + 0.5) % 100;
        scrubber.value = t;
        render(t);
      }
      requestAnimationFrame(loop);
    }

    function render(val) {
      const p = val / 100;
      const angle = p * Math.PI * 2;
      const pulse = Math.sin(angle) * 20;
      triangle.setAttribute('points', \`150,450 \${550 + pulse},450 150,\${150 - pulse}\`);
      timeLabel.innerText = Math.round(val) + '%';
    }

    function togglePlay() {
      isPlaying = !isPlaying;
      playBtn.innerText = isPlaying ? '⏸️ Pause' : '▶️ Play';
    }

    function scrub(val) {
      t = Number(val);
      render(t);
    }

    requestAnimationFrame(loop);
  <\/script>
</body>
</html>`,i=new Blob([r],{type:`text/html;charset=utf-8`}),a=URL.createObjectURL(i),o=document.createElement(`a`);o.href=a,o.download=`lumina-offline-${e}.html`,o.click(),URL.revokeObjectURL(a)}function Oe(e){let{base:t,activePreset:n,meta:r,isStageOpen:i,bslActive:a,isMuted:o,initialExternalSrc:s,activeSubject:c,activeFormat:l}=e,u=L(t),d=L(r.stage||``),f=L(r.type||`Sim`),p=L(r.label||``),m=i?L(M(t,n,a,s)):`about:blank`,h=g().brand.authorityName||`Verified Curriculum`,_=T(n),v=_?.seal?_.seal.slice(0,6):``,y=_?`🛡️ ${h} • ${v}`:`◈ Custom / External`,b=_?`Verified ${h} Cartridge (${_.title}) • Authority: ${k} • Seal: ${O(_.seal)} — Click to view SHA-256 digests`:`Custom, imported, or documentation cartridge — Click to inspect SHA-256 provenance`;return`
    <!-- Top Breadcrumbs -->
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.25rem; flex-wrap:wrap; gap:0.75rem;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <a href="${u}" style="font-size:0.84rem; color:#64748b; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;">/</span>
        <button type="button" id="player-breadcrumb-labs" style="background:none; border:none; padding:0; font-size:0.84rem; color:#0284c7; font-weight:700; cursor:${i?`pointer`:`default`};">
          🔬 Interactive Labs
        </button>
        <span id="player-breadcrumb-sep" style="display:${i?`inline`:`none`}; color:#cbd5e1;">/</span>
        <span id="player-breadcrumb-active" style="display:${i?`inline`:`none`}; font-size:0.84rem; color:#0f172a; font-weight:700;">
          ${p}
        </span>
      </div>

      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <button type="button" id="player-breadcrumb-create" style="padding:6px 12px; border-radius:8px; background:#f8fafc; border:1px solid #cbd5e1; color:#0f172a; font-size:0.8rem; font-weight:700; cursor:pointer;" title="Open the pure-SVG / AST Code &amp; Remix Studio">
          ✎ Author / Remix (.ast)
        </button>
        <button type="button" id="player-breadcrumb-swf" style="padding:6px 12px; border-radius:8px; background:#eff6ff; border:1px solid #93c5fd; color:#1d4ed8; font-size:0.8rem; font-weight:700; cursor:pointer;" title="Lift a legacy Flash (.swf) file into pure SVG / AST">
          ⚡ Lift Flash (.swf)
        </button>
      </div>
    </div>

    <!-- Inline File / Flash Import Feedback Banner -->
    <div id="player-import-status" role="status" aria-live="polite" style="display:none; margin-bottom:1rem; padding:10px 14px; border-radius:10px; font-size:0.82rem; font-weight:600; align-items:center; justify-content:space-between; gap:10px;">
      <span id="player-import-status-text"></span>
      <button type="button" id="player-import-status-close" style="background:transparent; border:1px solid currentColor; color:inherit; border-radius:5px; padding:2px 8px; font-size:0.74rem; font-weight:700; cursor:pointer;">Dismiss</button>
    </div>

    <!-- Main Interactive Stage Frame (Mounted on demand when a lab is launched or deep-linked) -->
    <div id="player-stage-shell" style="display:${i?`block`:`none`}; background:#090d16; border-radius:16px; border:1px solid #1e293b; overflow:hidden; box-shadow:0 12px 36px rgba(0,0,0,0.35); margin-bottom:2rem;">
      <!-- Stage Toolbar: Row 1 (Header & Primary Simulation Controls) -->
      <div style="padding:10px 18px; background:linear-gradient(90deg, #0f172a 0%, #1e293b 100%); border-bottom:1px solid #334155; display:flex; justify-content:space-between; align-items:center; min-height:48px; box-sizing:border-box; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <button
            type="button"
            id="player-btn-back-to-grid"
            title="Close activity and return to the Interactive Labs grid"
            style="padding:5px 11px; border-radius:7px; background:#0f172a; color:#e2e8f0; border:1px solid #475569; font-size:0.76rem; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; min-height:28px;">
            &larr; All Labs
          </button>
          <div style="min-width:0;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span title="Running on the Lumina Interactive Vector Cartridge Player" style="font-size:0.66rem; font-weight:800; padding:2px 7px; border-radius:4px; background:rgba(14,165,233,0.18); color:#7dd3fc; border:1px solid rgba(56,189,248,0.45); letter-spacing:0.06em; text-transform:uppercase; white-space:nowrap;">
                ✦ LUMINA
              </span>
              <span id="player-active-stage-badge" style="font-size:0.7rem; font-weight:800; padding:2px 7px; border-radius:9999px; background:#0369a1; color:#ffffff; letter-spacing:0.04em; white-space:nowrap;">
                ${d}
              </span>
              <span id="player-active-type-badge" style="font-size:0.68rem; font-weight:800; padding:2px 7px; border-radius:4px; background:rgba(56,189,248,0.15); color:#38bdf8; border:1px solid rgba(56,189,248,0.35); font-family:monospace; white-space:nowrap;">
                ${f}
              </span>
              <button
                type="button"
                id="player-integrity-badge"
                title="${L(b)}"
                style="font-size:0.68rem; font-weight:800; padding:2px 8px; border-radius:4px; background:${_?`rgba(16,185,129,0.16)`:`rgba(148,163,184,0.16)`}; color:${_?`#34d399`:`#cbd5e1`}; border:1px solid ${_?`rgba(16,185,129,0.45)`:`rgba(148,163,184,0.4)`}; font-family:monospace; white-space:nowrap; cursor:pointer; line-height:1.3;">
                ${L(y)}
              </button>
            </div>
            <h2 id="player-active-title" style="font-size:1.1rem; font-weight:800; color:#f8fafc; margin:2px 0 0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${p}
            </h2>
          </div>
        </div>

        <!-- Primary Execution Actions (Locked Dimensions to Eliminate Any Layout Shift) -->
        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0; flex-wrap:wrap;">
          <button type="button" id="player-btn-play" style="padding:5px 14px; border-radius:6px; background:#16a34a; color:#ffffff; border:1px solid #22c55e; font-size:0.78rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; min-height:28px;" title="Play / Pause activity (Spacebar)">
            <span id="player-play-icon">▶</span>
            <span id="player-play-text">Play</span>
          </button>
          <button type="button" id="player-btn-reset" style="padding:5px 12px; border-radius:6px; background:#1e293b; color:#cbd5e1; border:1px solid #334155; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:28px;" title="Reset activity to starting position">
            ↺ Reset
          </button>
          <button type="button" id="player-btn-mute" style="padding:5px 12px; border-radius:6px; background:${o?`#451a03`:`#1e293b`}; color:#ffffff; border:1px solid ${o?`#d97706`:`#334155`}; font-size:0.78rem; font-weight:700; cursor:pointer; min-height:28px; display:inline-flex; align-items:center; gap:5px; white-space:nowrap;" title="Mute / Unmute simulation audio and voice narration (M)">
            <span id="player-mute-icon">${o?`🔇`:`🔊`}</span>
            <span id="player-mute-text">${o?`Muted`:`Audio ON`}</span>
          </button>
          <button type="button" id="player-btn-bsl" style="padding:5px 12px; border-radius:6px; background:${a?`#0284c7`:`#1e293b`}; color:#ffffff; border:1px solid ${a?`#38bdf8`:`#334155`}; font-size:0.78rem; font-weight:700; cursor:pointer; width:142px; text-align:center; flex-shrink:0; min-height:28px;" title="Toggle British Sign Language In-Vision Interpreter (Shift+B)">
            🖐️ BSL Signing: ${a?`ON`:`OFF`}
          </button>
          <button type="button" id="player-btn-fullscreen" style="padding:5px 12px; border-radius:6px; background:#0284c7; color:#ffffff; border:none; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap; min-height:28px;" title="Toggle Fullscreen">
            ⛶ Fullscreen
          </button>
        </div>
      </div>

      <!-- Collapsible Cryptographic Cartridge Provenance & SHA-256 Readout -->
      <div id="player-integrity-readout" style="display:none; padding:8px 18px; background:#07101f; border-bottom:1px solid #1e293b; font-size:0.73rem; color:#cbd5e1; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div id="player-integrity-readout-body" style="display:flex; align-items:center; flex-wrap:wrap; gap:12px;"></div>
        <button type="button" id="player-integrity-readout-close" style="background:transparent; border:1px solid #334155; color:#94a3b8; border-radius:4px; padding:1px 7px; font-size:0.7rem; cursor:pointer;">Close &times;</button>
      </div>

      <!-- Stage Toolbar: Row 2 (Activity Selector, Pupil Study Tools & Collapsible Teacher Tools) -->
      <div style="padding:8px 18px; background:#0b1120; border-bottom:1px solid #1e293b; display:flex; justify-content:space-between; align-items:center; gap:10px; min-height:42px; box-sizing:border-box; overflow-x:auto; flex-wrap:wrap;">
        <div style="display:inline-flex; align-items:center; gap:6px; flex-shrink:0;">
          <label for="player-sim-selector" style="font-size:0.76rem; font-weight:800; color:#94a3b8; white-space:nowrap;">
            📚 Activity:
          </label>
          <select id="player-sim-selector" style="padding:4px 10px; border-radius:6px; background:#0f172a; color:#ffffff; border:1px solid #0284c7; font-size:0.8rem; font-weight:700; cursor:pointer; outline:none; max-width:280px;"></select>
        </div>

        <div style="display:inline-flex; align-items:center; gap:8px; flex-shrink:0; flex-wrap:wrap;">
          <button type="button" id="player-btn-ai-tutor" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#c084fc; border:1px solid #9333ea; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Ask your on-device study tutor for hints, worked steps, and explanations">
            🤖 Ask Nano
          </button>

          <button type="button" id="player-btn-lab-drawer" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Adjust activity sliders, values, and experiment controls">
            🎛️ Lab Controls
          </button>

          <button type="button" id="player-btn-remix-code" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#86efac; border:1px solid #16a34a; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Open Code &amp; Remix Studio: inspect SVG shapes, edit AST/SlideScript, auto-match IDs, and Save As a new file">
            💻 Remix &amp; Code
          </button>

          <button type="button" id="player-btn-film-studio" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Open Film Overlay Studio: stamp synchronized pure-SVG callouts, subtitles/BSL cues &amp; quiz checkpoints onto MP4/WebM video">
            🎬 Film Studio
          </button>

          <button type="button" id="player-btn-log-csv" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Save your lab results table to your local Jotter • Shift+Click to download as CSV">
            📊 Save Results to Jotter
          </button>

          <button type="button" id="player-btn-lab-sheet" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#fde68a; border:1px solid #d97706; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Generate an offline A4 Lab Sheet, Wiring Manual &amp; Answer Key from AST source and print or save as PDF">
            📄 Lab Sheet / PDF
          </button>

          <button type="button" id="player-btn-share-state" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#7dd3fc; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Share this exact board position or lab setup via compact URL hash and offline QR code">
            Share State
          </button>

          <button type="button" id="player-btn-teacher-tools" aria-expanded="false" style="padding:4px 10px; border-radius:6px; background:#0f172a; color:#94a3b8; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Show or hide teacher &amp; technical authoring tools">
            🧰 Teacher Tools ▾
          </button>

          <div id="player-teacher-tools-group" style="display:none; align-items:center; gap:8px; flex-wrap:wrap; padding-left:6px; border-left:1px solid #334155;">
            <button type="button" id="player-btn-open" aria-expanded="false" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Import any teaching object (.astbs subject pack, .astb, .ast, .ast.svg, .svg, Video .mp4/.webm, Flash .swf, or .json) — auto-detected offline">
              📥 Import Any Lab
            </button>
            <input type="file" id="media-player-file-input" accept=".astbs,.astb,.ast,.ast.svg,.svg,.mp4,.webm,.swf,.json" multiple style="display:none;" />

            <button type="button" id="player-btn-embed" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#34d399; border:1px solid #059669; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap;" title="Get Responsive LMS Embed Snippet (Canvas, Moodle, Google Classroom)">
              🔗 Embed in Class
            </button>

            <button type="button" id="player-btn-export-airgap" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#fde047; border:1px solid #ca8a04; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap;" title="Save a standalone single-file HTML lesson that runs completely offline">
              💾 Offline HTML
            </button>

            <button type="button" id="player-btn-diagnostics" style="padding:4px 10px; border-radius:6px; background:#1e293b; color:#4ade80; border:1px solid #16a34a; font-size:0.76rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="Inspect Engine Telemetry, FPS, 16.6ms Budget &amp; Vector HUD">
              ⚡ Diagnostics
            </button>
          </div>
        </div>
      </div>

      <!-- In-Page Drawer & Modal Mount Point -->
      <div id="player-drawer-mount-point" style="display:none; background:#0f172a; border-bottom:1px solid #334155;"></div>

      <!-- Live Stage iFrame -->
      <div id="player-iframe-wrapper" style="position:relative; width:100%; height:540px; background:#000000;">
        <iframe
          id="ast-player-iframe"
          src="${m}"
          style="width:100%; height:100%; border:none; display:block;"
          allow="autoplay; fullscreen"
          title="Lumina Interactive Vector Stage">
        </iframe>
        <div id="player-drop-overlay" style="display:none; position:absolute; inset:0; background:rgba(15,23,42,0.88); border:3px dashed #38bdf8; pointer-events:none; align-items:center; justify-content:center; flex-direction:column; gap:8px; color:#f8fafc; text-align:center; padding:24px; z-index:20;">
          <div style="font-size:1.15rem; font-weight:800;">📥 Drop Any Lab or Subject Pack</div>
          <div style="font-size:0.8rem; color:#bae6fd;">Auto-detects .astbs subject packs, .astb, .ast, .ast.svg, .svg, Video .mp4/.webm, Flash .swf &amp; .json offline</div>
        </div>
      </div>

      <!-- Docked Run-to-Convert Flash Distiller Strip -->
      <div id="player-swf-distiller-strip" style="display:none;"></div>
    </div>

    <!-- Catholic Sanctuary Linkage Banner -->
    <div id="catholic-sanctuary-banner" style="display:${i&&te(r)?`flex`:`none`}; background:linear-gradient(90deg, #1e1b4b 0%, #0f172a 100%); border:1.5px solid #ca8a04; border-radius:10px; padding:10px 16px; margin-bottom:1.5rem; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; color:#ffffff; box-shadow:0 4px 14px rgba(202,138,4,0.15);">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:1.3rem;">✝️</span>
        <div>
          <span style="font-size:0.86rem; color:#fde047; font-weight:800;">Catholic Sanctuary Pack:</span>
          <span style="font-size:0.82rem; color:#cbd5e1; margin-left:4px;">This simulation is part of the pre-loaded Catholic faith formation and sacred liturgical curriculum pack.</span>
        </div>
      </div>
      <a href="${u}catholic-life?tab=altar-anatomy" style="padding:5px 12px; border-radius:6px; background:#ca8a04; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem;">
        Open High Altar &amp; Latin Chapel &rarr;
      </a>
    </div>

    <!-- Interactive Labs Grid Launcher & Multi-Facet Filter -->
    <section id="labs-catalog-section" style="display:${i?`none`:`block`}; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.35rem; margin-bottom:1.75rem; box-shadow:0 4px 18px rgba(15,23,42,0.04);">
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <h1 style="margin:0; font-size:1.35rem; font-weight:800; color:#0f172a; letter-spacing:-0.01em;">Lumina Player</h1>
            <span style="font-size:0.74rem; font-weight:700; color:#0369a1;">Bring your media to life, your way.</span>
          </div>
          <p id="catalog-results-summary" style="margin:3px 0 0; font-size:0.82rem; color:#64748b; font-variant-numeric:tabular-nums;">
            Explore the pre-loaded educational sample set below, or drop/import your own SVG, video, or Flash (.swf) media
          </p>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <input
            type="search"
            id="cartridge-search-input"
            aria-label="Search interactive labs and lessons"
            placeholder="Search by title, topic, stage, or ID (e.g. titration, altar, ks2)..."
            style="padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.84rem; min-width:260px; outline:none; color:#0f172a; background:#ffffff;"
          />
          <select id="stage-filter-select" aria-label="Filter by Key Stage" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem; font-weight:600; color:#334155; background:#f8fafc; cursor:pointer;">
            <option value="All">All Key Stages</option>
            <option value="KS1">EYFS &amp; KS1</option>
            <option value="KS2">Key Stage 2</option>
            <option value="KS3">Key Stage 3</option>
            <option value="KS4">KS4 / GCSE &amp; A-Level</option>
          </select>
          <button type="button" id="launcher-btn-import" aria-expanded="false" style="padding:7px 14px; border-radius:8px; border:1px solid #0284c7; background:#0284c7; color:#ffffff; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;" title="Import any local lab or teaching object (.astb, .ast, .ast.svg, .svg, Legacy Flash .swf, or .json) — auto-detected offline">
            📥 Import Any Lab
          </button>
          <button type="button" id="btn-clear-catalog-filters" style="display:none; padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:0.8rem; font-weight:600; cursor:pointer; white-space:nowrap;">
            Reset Filters
          </button>
        </div>
      </div>

      <!-- On-Demand Unified Multi-Format Importer Panel (Launcher Mode) -->
      <div id="launcher-swf-mount-point" style="display:none; background:#0f172a; border:1px solid #334155; border-radius:12px; padding:16px; margin-bottom:14px; color:#f8fafc;"></div>

      <!-- Subject Tabs -->
      <div style="display:flex; gap:4px; flex-wrap:wrap; padding:4px; background:#f1f5f9; border-radius:10px; margin-bottom:10px;" id="subject-filter-buttons">
        ${[{id:`All`,label:`All Labs`},{id:`Games`,label:`🎮 Educational Games`},{id:`Science`,label:`Science`},{id:`Maths`,label:`Mathematics`},{id:`Catholic`,label:`Catholic Faith`},{id:`English`,label:`English & Phonics`},{id:`Computing`,label:`Computing & D&T`},{id:`Languages`,label:`Languages & BSL`},{id:`Geography`,label:`Geography`}].map(e=>{let t=e.id===`All`?R.length:e.id===`Games`?R.filter(e=>I(e)).length:R.filter(t=>N(t)===e.id).length,n=e.id===c;return`
            <button type="button" class="cat-pill-btn" data-cat="${e.id}" style="padding:6px 12px; border-radius:7px; font-size:0.8rem; font-weight:700; cursor:pointer; border:none; white-space:nowrap; font-variant-numeric:tabular-nums; background:${n?`#ffffff`:`transparent`}; color:${n?`#0f172a`:`#475569`}; box-shadow:${n?`0 1px 3px rgba(15,23,42,0.1)`:`none`};">
              ${e.label} <span style="opacity:0.65; font-weight:600;">(${t})</span>
            </button>
          `}).join(``)}
      </div>

      <!-- Format & Scope Bar -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;" id="format-filter-buttons">
          <span style="font-size:0.76rem; font-weight:700; color:#64748b; margin-right:2px;">Format:</span>
          ${[{id:`All`,label:`All Formats`},{id:`Sim`,label:`Interactive Labs (Sim)`},{id:`Slide`,label:`Guided Lessons (Slide)`},{id:`App`,label:`Games & Studios (App)`},{id:`Film`,label:`Films`},{id:`3D`,label:`3D Models`}].map(e=>{let t=e.id===l;return`
              <button type="button" class="format-filter-btn" data-format="${e.id}" style="padding:4px 10px; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap; border:1px solid ${t?`#0284c7`:`#e2e8f0`}; background:${t?`#e0f2fe`:`#f8fafc`}; color:${t?`#0369a1`:`#475569`};">
                ${e.label}
              </button>
            `}).join(``)}
        </div>

        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.78rem; color:#475569; font-weight:600; cursor:pointer; user-select:none;" title="Recall data packs belong primarily in Practice Lab and Revision Suite">
          <input type="checkbox" id="toggle-include-nonmedia" style="cursor:pointer; accent-color:#0284c7;" />
          <span>Include recall data packs, benchmarks &amp; docs (${ie})</span>
        </label>
      </div>

      <!-- Recent Quick-Switch Strip -->
      <div id="recent-labs-strip" style="display:none; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px; font-size:0.78rem;"></div>

      <!-- Subject Breakdown Grid Container (Full-page launcher grouped by curriculum subject) -->
      <div id="cartridges-grid" style="display:flex; flex-direction:column; gap:18px;">
      </div>
    </section>

    <!-- Classroom Offline Guarantee Card -->
    <div style="background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:1.25rem 1.5rem; color:#cbd5e1; font-size:0.85rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:1.5rem;">🏫</span>
        <div>
          <strong style="color:#38bdf8; display:block;">100% Offline Classroom Lab</strong>
          <span>Works without internet, saves results privately to your device, and includes British Sign Language &amp; smartboard annotation.</span>
        </div>
      </div>
      <div style="display:flex; gap:8px;">
        <a href="${u}news" style="padding:6px 12px; border-radius:6px; background:#1e293b; border:1px solid #334155; color:#f8fafc; font-size:0.78rem; font-weight:700; text-decoration:none;">Portal Updates &amp; Notes &rarr;</a>
      </div>
    </div>
  `}async function ke(e){if(!e||e.length===0)return null;let{importCartridgeFilesWithSaver:t}=await _(async()=>{let{importCartridgeFilesWithSaver:e}=await import(`./cartridge-vault-C9DdTHeR.js`).then(e=>e.f);return{importCartridgeFilesWithSaver:e}},__vite__mapDeps([0,1]));return t(e,x)}function Ae(e){try{let e=navigator;e.audioSession&&e.audioSession.type!==`playback`&&(e.audioSession.type=`playback`)}catch{}try{let e=window,t=window.AudioContext||e.webkitAudioContext;if(t){let n=e.__astSharedAudioCtx;n&&n.state!==`closed`||(n=new t,e.__astSharedAudioCtx=n),n.state!==`running`&&n.resume().catch(()=>{});let r=n.createBuffer(1,1,22050),i=n.createBufferSource();i.buffer=r,i.connect(n.destination),i.start(0)}}catch{}try{`speechSynthesis`in window&&window.speechSynthesis&&(typeof window.speechSynthesis.getVoices==`function`&&window.speechSynthesis.getVoices(),window.speechSynthesis.paused&&typeof window.speechSynthesis.resume==`function`&&window.speechSynthesis.resume())}catch{}try{let t=e?.contentWindow;t&&(typeof t.primeMobileAudioAndTts==`function`?t.primeMobileAudioAndTts():typeof t.AST_ENGINE?.audioSynth?.unlock==`function`&&t.AST_ENGINE.audioSynth.unlock())}catch{}}function je(e,t,n){try{let r=e?.contentWindow,i=r?.AST_ENGINE;if(!i)return!1;if(t===`togglePlay`&&typeof i.togglePlay==`function`){let e=i.togglePlay();return r?.AST_UI?.updateHeaderPlayUI?.(e,!0),!0}if(t===`reset`)return typeof r?.AST_UI?.resetSimulation==`function`&&(r.AST_UI.resetSimulation(),!0);if(t===`setAudioState`){let e=!!n?.muted,t=n?.voiceEnabled===void 0?!e:!!n.voiceEnabled;!e&&typeof i.audioSynth?.unlock==`function`&&i.audioSynth.unlock(),typeof i.setMuted==`function`?i.setMuted(e):i.muted=e,typeof i.toggleVoice==`function`?i.toggleVoice(t):i.voiceEnabled=t;let a=r?.AST_UI?.elements?.btnNarrate;if(a&&(a.classList.toggle(`active`,t),a.textContent=t?`🔊 Voice: ON`:`🔊 Voice`),t&&!e&&typeof i.speakText==`function`){let e=(typeof i.getCurrentSubtitle==`function`?i.getCurrentSubtitle():``)||i.scene?.title||``;e&&i.speakText(e,{immediate:!0,allowTopFallback:!0})}return!0}}catch{}return!1}function Me(){return{active:!1,reviewOpen:!1,lessonTitle:`Native Lesson`,stageTag:`KS3 CURRICULUM`,format:`Slide`,originalSwfBytes:0,states:[],checkpoints:[],availableTakeoverSkills:[],selectedTakeoverSkills:[],isCapturing:!1,isSweeping:!1,isPolishing:!1,statusNote:null,polishNote:null,pendingAutoAction:null}}function Ne(e){return!!(e?.astSource&&(e.astSource.includes(`(:swf-vm`)||e.astSource.includes(`(:key-bindings`)))}var Pe=/^[a-zA-Z0-9_]+$/;function Fe(e){return typeof TextEncoder<`u`?new TextEncoder().encode(e).byteLength:e.length}function J(){return typeof performance<`u`&&typeof performance.now==`function`?performance.now():Date.now()}function Ie(){return typeof document<`u`&&document.modelContext?{surface:`document.modelContext`,api:document.modelContext}:{surface:`unavailable`,api:null}}function Le(e,t){if(typeof e!=`number`||!Number.isFinite(e))return{value:e,clamped:!1};let n=e,r=!1;return t&&typeof t.min==`number`&&Number.isFinite(t.min)&&n<t.min&&(n=t.min,r=!0),t&&typeof t.max==`number`&&Number.isFinite(t.max)&&n>t.max&&(n=t.max,r=!0),{value:n,clamped:r}}function Y(e){return`"${String(e).replace(/\\/g,``).replace(/"/g,`'`)}"`}function Re(e,t){let n=[],r=[],i=[],a=null,o=0;if(typeof e.tuple==`string`&&e.tuple.trim()){let s=e.tuple.trim(),c=K(s),l=c.length>0?c.map(e=>e.body):s.toLowerCase().startsWith(`(:act`)?[s.replace(/^\(:act\s*/i,``).replace(/\)\s*$/,``)]:[];for(let e of l){let s=H(e,{allowClassSelector:!1});n.push(...s.rejectedSelectors),r.push(...s.rejectedActions),s.seek!==null&&(i.push(`:seek ${s.seek.toFixed(3)}`),o++);for(let e of s.highlights)i.push(`:highlight ${Y(e)}`),o++;for(let e of s.zooms)i.push(`:zoom ${Y(e)}`),o++;for(let e of s.orbits)i.push(`:orbit :theta ${e.theta} :phi ${e.phi}`),o++;for(let e of s.nudges)i.push(`:nudge :target ${Y(e.target)} :dxyz [${e.dxyz.join(` `)}]`),o++;for(let e of s.probes)i.push(`:probe-move :target ${Y(e.target)} :xyz [${e.xyz.join(` `)}]`),o++;for(let e of s.vars){if(typeof e.value==`number`&&!e.wasQuoted){let n=Le(e.value,t?.[e.name]);i.push(`:var ${Y(e.name)} ${n.value}`)}else i.push(`:var ${Y(e.name)} ${Y(String(e.value))}`);o++}for(let e of s.steps)i.push(`:step ${e}`),o++;s.reset&&(i.push(`:reset`),o++);for(let e of s.clicks)i.push(`:click ${Y(e)}`),o++;for(let e of s.gestureActions){let t=`:action ${Y(e.action)}`;e.target&&(t+=` :target ${Y(e.target)}`),e.value!==void 0&&(t+=typeof e.value==`number`?` :val ${e.value}`:` :val ${Y(e.value)}`),typeof e.delta==`number`&&Number.isFinite(e.delta)&&(t+=` :delta ${e.delta}`),i.push(t),o++}for(let e of s.says)a||=e,i.push(`:say ${Y(e)}`),o++}return{tuple:i.length>0?`(:act ${i.join(` `)})`:`(:act :say "Inspection ping")`,sayText:a,rejectedSelectors:n,rejectedActions:r,validSlotCount:o}}if(typeof e.seek==`number`&&Number.isFinite(e.seek)){let t=Math.max(0,Math.min(1,e.seek));i.push(`:seek ${t.toFixed(3)}`),o++}let s=[];if(typeof e.highlight==`string`&&e.highlight.trim()&&s.push(e.highlight),Array.isArray(e.highlights))for(let t of e.highlights)typeof t==`string`&&t.trim()&&s.push(t);for(let e of s){let t=e.trim().startsWith(`#`)?e.trim():`#${e.trim()}`,r=_e(t,!1);r?(i.push(`:highlight ${Y(r)}`),o++):n.push(e)}if(typeof e.zoom==`string`&&e.zoom.trim()){let t=e.zoom.trim().startsWith(`#`)?e.zoom.trim():`#${e.zoom.trim()}`,r=_e(t,!1);r?(i.push(`:zoom ${Y(r)}`),o++):n.push(e.zoom)}e.orbit&&typeof e.orbit.theta==`number`&&Number.isFinite(e.orbit.theta)&&typeof e.orbit.phi==`number`&&Number.isFinite(e.orbit.phi)&&(i.push(`:orbit :theta ${e.orbit.theta} :phi ${e.orbit.phi}`),o++);let c=[];if(typeof e.varName==`string`&&e.varValue!==void 0&&c.push([e.varName.trim(),e.varValue]),e.vars&&typeof e.vars==`object`)for(let[t,n]of Object.entries(e.vars))(typeof n==`number`||typeof n==`string`)&&c.push([t.trim(),n]);for(let[e,n]of c){if(!Pe.test(e))continue;let r=Le(n,t?.[e]);typeof r.value==`number`?i.push(`:var ${Y(e)} ${r.value}`):i.push(`:var ${Y(e)} ${Y(String(r.value))}`),o++}if(typeof e.step==`number`&&Number.isFinite(e.step)&&e.step>=0&&(i.push(`:step ${Math.floor(e.step)}`),o++),e.reset===!0&&(i.push(`:reset`),o++),typeof e.click==`string`&&e.click.trim()){let t=e.click.trim().startsWith(`#`)?e.click.trim():`#${e.click.trim()}`,r=_e(t,!1);r?(i.push(`:click ${Y(r)}`),o++):n.push(e.click)}if(typeof e.action==`string`&&e.action.trim()){let t=e.action.trim().toLowerCase();if(G.test(t)&&me.has(t)){let r=`:action ${Y(t)}`;if(typeof e.actionTarget==`string`&&e.actionTarget.trim()){let t=e.actionTarget.trim().startsWith(`#`)?e.actionTarget.trim():`#${e.actionTarget.trim()}`,i=_e(t,!1);i?r+=` :target ${Y(i)}`:n.push(e.actionTarget)}typeof e.actionValue==`number`&&Number.isFinite(e.actionValue)?r+=` :val ${e.actionValue}`:typeof e.actionValue==`string`&&e.actionValue.trim()&&(r+=` :val ${Y(e.actionValue.trim())}`),typeof e.actionDelta==`number`&&Number.isFinite(e.actionDelta)&&(r+=` :delta ${e.actionDelta}`),i.push(r),o++}else r.push(e.action)}return typeof e.say==`string`&&e.say.trim()&&(a=e.say.trim().replace(/"/g,`'`),i.push(`:say ${Y(a)}`),o++),{tuple:i.length>0?`(:act ${i.join(` `)})`:`(:act :say "Inspection ping")`,sayText:a,rejectedSelectors:n,rejectedActions:r,validSlotCount:o}}function ze(e){return[{name:`ast_set_var`,description:`Mutates a declared simulation :var parameter strictly clamped to its [min, max] bounds and updates reactive bindings.`,annotations:{readOnlyHint:!1},inputSchema:{type:`object`,description:`Parameters for mutating a declared simulation :var safely within [min, max] bounds.`,properties:{name:{type:`string`,pattern:`^[a-zA-Z0-9_]+$`,description:`Declared simulation variable identifier (e.g. temp, conc, pressure).`},value:{oneOf:[{type:`number`},{type:`string`}],description:`Target numeric or string value; numeric inputs are automatically clamped to declared [min, max] bounds.`}},required:[`name`,`value`],additionalProperties:!1},outputSchema:{type:`object`,description:`Result of mutating and clamping a declared simulation :var parameter.`,properties:{ok:{type:`boolean`,description:`True when the variable mutation succeeded.`},name:{type:`string`,description:`Applied simulation variable identifier.`},requestedValue:{oneOf:[{type:`number`},{type:`string`}],description:`Original value supplied by the caller prior to clamping.`},appliedValue:{oneOf:[{type:`number`},{type:`string`}],description:`Final value committed to the simulation engine after [min, max] clamping.`},clamped:{type:`boolean`,description:`True if the numeric value was clamped to declared bounds.`},bounds:{type:[`object`,`null`],description:`Declared numeric [min, max] bounds for the variable, or null if unbounded.`,properties:{min:{type:[`number`,`null`],description:`Lower bound or null.`},max:{type:[`number`,`null`],description:`Upper bound or null.`}},required:[`min`,`max`],additionalProperties:!1},latencyMs:{type:`number`,description:`Round-trip execution latency in milliseconds.`},mcpPayloadBytes:{type:`number`,description:`UTF-8 byte length of the compact JSON response payload.`}},required:[`ok`,`name`,`requestedValue`,`appliedValue`,`clamped`,`bounds`,`latencyMs`,`mcpPayloadBytes`],additionalProperties:!1},execute:async t=>{let n=J(),r=String(t?.name||``).trim();if(!Pe.test(r))throw Error(`Invalid variable identifier: "${r}"`);let i=t?.value;if(typeof i!=`number`&&typeof i!=`string`)throw Error(`Variable value must be a finite number or string.`);if(typeof i==`number`&&!Number.isFinite(i))throw Error(`Numeric variable value must be finite.`);let a=(await e.readState(!1))?.varMeta?.[r]||null,{value:o,clamped:s}=Le(i,a),c=await e.setVar(r,o),l=Number((J()-n).toFixed(3)),u={ok:!0,name:c.name||r,requestedValue:i,appliedValue:c.value,clamped:!!(s||c.clamped),bounds:a?{min:a.min??null,max:a.max??null}:null,latencyMs:l};return{...u,mcpPayloadBytes:Fe(JSON.stringify(u))}}},{name:`ast_dispatch_action`,description:`Executes a unified AST Vector Player (:act ...) choreography & skill action tuple (:seek, :highlight, :zoom, :orbit, :var, :step, :reset, :click, :action, :say) with selector sanitization and policy gating.`,annotations:{readOnlyHint:!1},inputSchema:{type:`object`,description:`Structured or raw (:act ...) action dispatch arguments with SVG selector sanitization and Host Gesture Policy gating.`,properties:{tuple:{type:`string`,description:`Optional raw (:act ...) S-expression tuple (supports repeatable :var/:highlight/:click and full choreography verbs).`},seek:{type:`number`,minimum:0,maximum:1,description:`Normalized timeline progress in [0.0, 1.0].`},highlight:{type:`string`,pattern:`^#[a-zA-Z0-9_\\-:]+$`,description:`SVG element ID selector (e.g. #piston-head) to pulse on stage.`},highlights:{type:`array`,items:{type:`string`,pattern:`^#[a-zA-Z0-9_\\-:]+$`},description:`Multiple SVG element ID selectors to spotlight simultaneously.`},zoom:{type:`string`,pattern:`^#[a-zA-Z0-9_\\-:]+$`,description:`SVG element ID selector to smoothly frame/zoom with the camera.`},orbit:{type:`object`,description:`3D camera orbit angles in degrees.`,properties:{theta:{type:`number`,description:`Horizontal yaw angle in degrees.`},phi:{type:`number`,description:`Vertical pitch angle in degrees.`}},required:[`theta`,`phi`],additionalProperties:!1},varName:{type:`string`,pattern:`^[a-zA-Z0-9_]+$`,description:`Variable name for simultaneous :var mutation.`},varValue:{oneOf:[{type:`number`},{type:`string`}],description:`Variable value for simultaneous :var mutation.`},vars:{type:`object`,description:`Multiple variable mutations applied together in one tuple (each clamped to declared [min, max]).`,additionalProperties:!0},step:{type:`number`,minimum:0,description:`Keyframe/slide index to jump to.`},reset:{type:`boolean`,description:`Reset camera viewBox back to default framing.`},click:{type:`string`,pattern:`^#[a-zA-Z0-9_\\-:]+$`,description:`SVG element ID selector to invoke its declarative :clickable skill/gesture (subject to Host Gesture Policy).`},action:{type:`string`,pattern:`^[a-zA-Z0-9_\\-]+$`,description:`Allowlisted declarative skill/playback action (e.g. step-slide, goto-slide, store-save, fx-cycle, map-cycle, toggle-play).`},say:{type:`string`,description:`Short pedagogical utterance routed to captions, BSL & audio narration.`}},additionalProperties:!1},outputSchema:{type:`object`,description:`Execution report for a sanitized (:act ...) AST player action tuple.`,properties:{ok:{type:`boolean`,description:`True when at least one valid action slot executed on the player.`},tuple:{type:`string`,description:`Sanitized (:act ...) S-expression tuple dispatched to the engine.`},executedActions:{type:`array`,items:{type:`string`},description:`List of executed action slot names (e.g. "seek", "highlight", "zoom", "var", "click", "action", "say").`},rejectedSelectors:{type:`array`,items:{type:`string`},description:`Any unsafe SVG selectors stripped by selector sanitization.`},rejectedActions:{type:`array`,items:{type:`string`},description:`Any non-allowlisted declarative action names rejected by policy.`},latencyMs:{type:`number`,description:`Round-trip execution latency in milliseconds.`},mcpPayloadBytes:{type:`number`,description:`UTF-8 byte length of the compact JSON response payload.`}},required:[`ok`,`tuple`,`executedActions`,`rejectedSelectors`,`latencyMs`,`mcpPayloadBytes`],additionalProperties:!1},execute:async t=>{let n=J(),r=await e.readState(!1),i=Re(t||{},r?.varMeta);if(i.validSlotCount===0&&i.rejectedSelectors.length>0)throw Error(`Unsafe SVG selector rejected: ${i.rejectedSelectors.join(`, `)}`);if(i.validSlotCount===0&&i.rejectedActions.length>0)throw Error(`Disallowed tuple action rejected: ${i.rejectedActions.join(`, `)}`);let a=await e.execActionTuple(i.tuple);i.sayText&&e.onSay&&e.onSay(i.sayText);let o=Number((J()-n).toFixed(3)),s={ok:a.ok,tuple:i.tuple,executedActions:a.executedActions,rejectedSelectors:i.rejectedSelectors,rejectedActions:i.rejectedActions,latencyMs:o};return{...s,mcpPayloadBytes:Fe(JSON.stringify(s))}}},{name:`ast_read_state`,description:`Returns compact current simulation state: clock t, normalized progress, :vars, :ledger conservation totals, and :pass-expr checkpoint status.`,annotations:{readOnlyHint:!0},inputSchema:{type:`object`,description:`Read-only inspection parameters for compact simulation telemetry.`,properties:{includeSvgBytes:{type:`boolean`,description:`Include raw SVG DOM serialized byte count to compare against compact MCP JSON bytes.`}},additionalProperties:!1},outputSchema:{type:`object`,description:`Compact simulation state snapshot and DOM-vs-MCP payload telemetry.`,properties:{ok:{type:`boolean`,description:`True when an active simulation state was read; false if no scene is mounted.`},sceneId:{type:`string`,description:`Active cartridge scene identifier.`},title:{type:`string`,description:`Human-readable title of the active cartridge.`},stage:{type:`string`,description:`Stage or curriculum badge of the active cartridge.`},source:{type:`string`,description:`Cartridge provenance ("builtin", "imported", "user", or "custom").`},isImported:{type:`boolean`,description:`True when the active cartridge is user-imported or custom rather than built-in.`},archetype:{type:`string`,description:`Cartridge execution archetype (Sim, Slide, App, or Film).`},t:{type:`number`,description:`Current simulation clock in seconds.`},progress:{type:`number`,description:`Normalized timeline progress in [0.0, 1.0].`},isPlaying:{type:`boolean`,description:`Whether the timeline clock is currently advancing.`},vars:{type:`object`,description:`Map of current simulation variable names to their live values.`,additionalProperties:!0},ledgers:{type:`array`,description:`Live conservation-law / energy ledger snapshots from :ledger declarations.`,items:{type:`object`,additionalProperties:!0}},scopesCount:{type:`number`,description:`Number of active :scope ring-buffer plotters.`},checkpointGoals:{type:`array`,description:`Formative :pass-expr manipulation goal checkpoint statuses.`,items:{type:`object`,additionalProperties:!0}},varMeta:{type:`object`,description:`Metadata and declared [min, max, step] bounds for each simulation variable.`,additionalProperties:!0},astSourceBytes:{type:`number`,description:`UTF-8 byte length of the active .ast source.`},rawSvgBytes:{type:`number`,description:`Serialized byte length of the rendered SVG stage DOM (0 when omitted).`},mcpPayloadBytes:{type:`number`,description:`UTF-8 byte length of the compact state JSON payload.`},domPayloadReductionPct:{type:`number`,description:`Percentage payload reduction compared to raw SVG DOM bytes.`},latencyMs:{type:`number`,description:`Read latency in milliseconds.`}},required:[`ok`,`latencyMs`,`mcpPayloadBytes`,`rawSvgBytes`,`domPayloadReductionPct`],additionalProperties:!1},execute:async t=>{let n=J(),r=t?.includeSvgBytes!==!1,i=await e.readState(r),a=Number((J()-n).toFixed(3));if(!i)return{ok:!1,latencyMs:a,mcpPayloadBytes:0,rawSvgBytes:0,domPayloadReductionPct:0};let o={sceneId:i.sceneId,title:i.title,stage:i.stage||``,source:i.source||`builtin`,isImported:!!(i.isImported??(i.source&&i.source!==`builtin`)),archetype:i.archetype,t:Number((i.t||0).toFixed(3)),progress:Number((i.progress||0).toFixed(4)),isPlaying:i.isPlaying,vars:i.vars,ledgers:i.ledgers,scopesCount:i.scopesCount,checkpointGoals:i.checkpointGoals},s=Fe(JSON.stringify(o)),c=Math.max(0,i.svgDomBytes||0),l=c>0?Number(((c-s)/c*100).toFixed(2)):0;return{ok:!0,...o,varMeta:i.varMeta,astSourceBytes:i.astSourceBytes,rawSvgBytes:c,mcpPayloadBytes:s,domPayloadReductionPct:l,latencyMs:a}}}]}var X=null;function Be(e){return typeof document>`u`||!document.readyState||document.readyState!==`loading`?Promise.resolve(!e?.aborted):e?.aborted?Promise.resolve(!1):new Promise(t=>{let n=()=>{i(),t(!0)},r=()=>{i(),t(!1)},i=()=>{try{document.removeEventListener(`DOMContentLoaded`,n)}catch{}try{e?.removeEventListener(`abort`,r)}catch{}};document.addEventListener(`DOMContentLoaded`,n,{once:!0}),e?.addEventListener(`abort`,r,{once:!0})})}async function Ve(e,t){let n=J(),r=Math.max(10,Number(t?.timeoutMs??5e3)),i=t?.signal;if(i?.aborted)return e.unregister(),{ready:!1,timedOut:!1,aborted:!0,registeredTools:[],failedTools:e.failedTools?e.failedTools.slice():[],elapsedMs:Number((J()-n).toFixed(2))};if(!e.ready)return{ready:e.registered,timedOut:!1,aborted:!1,registeredTools:e.registered?e.toolNames.slice():[],failedTools:e.failedTools?e.failedTools.slice():[],elapsedMs:Number((J()-n).toFixed(2))};let a=!1,o=!1,s=null,c=null;try{await Promise.race([e.ready,new Promise(e=>{s=setTimeout(()=>{a=!0,e()},r),i&&(c=()=>{o=!0,e()},i.addEventListener(`abort`,c,{once:!0}))})])}finally{if(s!==null&&clearTimeout(s),i&&c)try{i.removeEventListener(`abort`,c)}catch{}}return a||o?(e.unregister(),{ready:!1,timedOut:a,aborted:o,registeredTools:[],failedTools:e.failedTools?e.failedTools.slice():[],elapsedMs:Number((J()-n).toFixed(2))}):{ready:e.registered,timedOut:!1,aborted:!1,registeredTools:e.registered?e.toolNames.slice():[],failedTools:e.failedTools?e.failedTools.slice():[],elapsedMs:Number((J()-n).toFixed(2))}}function He(e,t){let n=ze(e),r=t?.readOnlyOnly?n.filter(e=>e.annotations?.readOnlyHint===!0):n,i=r.map(e=>e.name),{surface:a,api:o}=Ie(),s=t?.atomic!==!1,c=Math.max(10,Number(t?.timeoutMs??5e3)),l=t?.phase||`immediate`;if(X&&!X.signal.aborted){try{X.abort()}catch{}X=null}if(t?.skipRegistration||!o||typeof o.registerTool!=`function`||r.length===0){let e={registered:!1,surface:a,mode:`headless-local`,toolNames:i,tools:r,failedTools:[],ready:Promise.resolve(),unregister:()=>{}};return e.waitForToolsUntil=t=>Ve(e,t),e}let u=typeof AbortController<`u`?new AbortController:null;X=u;let d=[],f=[],p=()=>{try{if(u&&!u.signal.aborted&&u.abort(),X===u&&(X=null),typeof o.unregisterTool==`function`)for(let e of d)try{o.unregisterTool(e)}catch{}}catch{}m.registered=!1,m.mode=`headless-local`},m={registered:!1,surface:a,mode:`headless-local`,toolNames:i,tools:r,failedTools:f,ready:Promise.resolve(),unregister:p};if(m.waitForToolsUntil=e=>Ve(m,e),t?.signal){if(t.signal.aborted)return p(),m;t.signal.addEventListener(`abort`,()=>p(),{once:!0})}let h=()=>{let e=[];for(let t of r){if(u?.signal.aborted)break;let n={name:t.name,description:t.description,inputSchema:t.inputSchema,...t.outputSchema?{outputSchema:t.outputSchema}:{},annotations:t.annotations,execute:t.execute};try{let r=u?o.registerTool(n,{signal:u.signal}):o.registerTool(n);d.push(t.name),r&&typeof r.then==`function`&&e.push({name:t.name,promise:r})}catch(e){f.push({name:t.name,reason:e?.message||String(e)}),console.warn(`[WebMCP] Synchronous registerTool failure for '${t.name}':`,e)}}return e},g=(e,t)=>{for(let n=0;n<e.length;n++){let r=e[n];if(r.status===`rejected`){let e=t[n].name;f.push({name:e,reason:r.reason instanceof Error?r.reason.message:String(r.reason)}),console.warn(`[WebMCP] Async registerTool rejected for '${e}':`,r.reason)}}u?.signal.aborted||s&&f.length>0?p():d.length-f.length>0?(m.registered=!0,m.mode=`registerTool`):p()};if(l===`dom-ready`&&typeof document<`u`&&document.readyState&&document.readyState===`loading`)return m.ready=(async()=>{if(!await Be(u?.signal)||u?.signal.aborted){p();return}let e=h();if(e.length===0){g([],[]);return}let t=!1,n=null,r=await Promise.race([Promise.allSettled(e.map(e=>e.promise)),new Promise(e=>{n=setTimeout(()=>{t=!0,e(null)},c)})]);n!==null&&clearTimeout(n),t||!r?(f.push({name:`*`,reason:`WebMCP registration timed out after ${c}ms`}),p()):g(r,e)})(),m;let _=h();return _.length===0?g([],[]):m.ready=(async()=>{let e=!1,t=null,n=await Promise.race([Promise.allSettled(_.map(e=>e.promise)),new Promise(n=>{t=setTimeout(()=>{e=!0,n(null)},c)})]);t!==null&&clearTimeout(t),e||!n?(f.push({name:`*`,reason:`WebMCP registration timed out after ${c}ms`}),p()):g(n,_)})(),m}async function Ue(e,t){let{surface:n,api:r}=Ie(),i=t&&t.length===3?t:ze(e),a=i.find(e=>e.name===`ast_set_var`),o=i.find(e=>e.name===`ast_dispatch_action`),s=await i.find(e=>e.name===`ast_read_state`).execute({includeSvgBytes:!0}),c=Number(s.latencyMs||0),l=Number(s.mcpPayloadBytes||0),u=Number(s.rawSvgBytes||0),d=Number(s.domPayloadReductionPct||0),f=null,p=null,m=0,h=!1,g=null,_=s.varMeta||{};for(let[e,t]of Object.entries(_))if(e!==`simClock`&&t&&typeof t.max==`number`&&typeof t.min==`number`&&t.max>t.min){f=e,p=s.vars?.[e]??t.val??t.min;let n=t.max+25,r=await a.execute({name:e,value:n});m=Number(r.latencyMs||0),h=!!r.clamped&&Number(r.appliedValue)===t.max,g={varName:e,bounds:{min:t.min,max:t.max},unclampedInput:n,clampedOutput:r.appliedValue,restoredValue:p},p!==null&&await a.execute({name:e,value:p});break}if(!f){let e=J();try{let t=Number(s.t||0),n=await a.execute({name:`simClock`,value:t});m=Number(n.latencyMs||J()-e),h=!0,f=`simClock`,g={varName:`simClock`,bounds:{min:null,max:null},unclampedInput:t,clampedOutput:n.appliedValue??t,restoredValue:t}}catch{m=Number((J()-e).toFixed(3))}}let v=await o.execute({say:`WebMCP 4-slot action verification complete.`}),y=Number(v.latencyMs||0),b=[c,m,y].filter(e=>e>0),x=b.length>0?Number((b.reduce((e,t)=>e+t,0)/b.length).toFixed(3)):0;return{surface:n,registrationMode:r&&typeof r.registerTool==`function`?`registerTool`:`headless-local`,toolsCount:i.length,toolNames:i.map(e=>e.name),readLatencyMs:c,setVarLatencyMs:m,dispatchLatencyMs:y,meanRoundTripMs:x,mcpPayloadBytes:l,rawSvgBytes:u,domPayloadReductionPct:d,clampingVerified:h,sampleVarTested:f,clampingTrace:g,timestamp:Date.now()}}function We(e){let{container:t,iframe:n,state:r,onLoadPreset:i,onOpenTutorDrawer:a}=e;function o(e){n?.contentWindow?.postMessage(e,`*`)}let s=0,c=new Map;function l(e,t,r=5e3){return new Promise((i,a)=>{if(!n?.contentWindow){a(Error(`Simulation stage iframe is not ready yet.`));return}let o=`req_${++s}_${Date.now()}`,l=setTimeout(()=>{c.has(o)&&(c.delete(o),a(Error(`Timed out waiting for ${t} from stage.`)))},r);c.set(o,{expectedType:t,resolve:i,reject:a,timer:l}),n.contentWindow.postMessage({...e,requestId:o},`*`)})}function u(e){if(e.requestId&&c.has(e.requestId)){let t=c.get(e.requestId);if(e.type===t.expectedType)return clearTimeout(t.timer),c.delete(e.requestId),t.resolve(e),!0}return!1}let f={readState:async(e=!0)=>(await l({type:`GET_ENGINE_STATE`,includeSvgBytes:e},`ENGINE_STATE_RESPONSE`))?.state||null,setVar:async(e,t)=>{let n=await l({type:`SET_VAR`,name:e,value:t},`SET_VAR_ACK`);return{name:n?.name||e,value:n?.value??t,clamped:!!n?.clamped,state:n?.state||null}},execActionTuple:async e=>{let t=await l({type:`EXEC_ACTION_TUPLE`,tuple:e},`EXEC_ACTION_RESULT`);return{ok:!!t?.ok,executedActions:Array.isArray(t?.executedActions)?t.executedActions:[],state:t?.state||null}},onSay:e=>{d({subtitle:e,isSpeaking:!0})}},p=He(f),m=0,h={startProfCapture:async()=>{await l({type:`START_PROF_CAPTURE`,ensurePlaying:!0},`PROF_CAPTURE_STARTED`)},stopProfCapture:async e=>{let t=await l({type:`STOP_PROF_CAPTURE`,vsyncBudgetMs:e},`PROF_CAPTURE_RESULT`);return{stats:t.stats,memory:t.memory,activeMetrics:t.activeMetrics}},mcpTransport:f,mcpTools:p.tools};async function g(){let e=++m,n=p.ready;p.unregister(),n&&await n.catch(()=>{}),await Promise.resolve(),t.isConnected&&e===m&&(p=He(f),h.mcpTools=p.tools)}be({loadPreset:(e,t=!1)=>{i(z(e),!0),t&&o({type:`PLAY`})},setVar:(e,t)=>{o({type:`SET_VAR`,name:e,value:t})},highlight:e=>{o({type:`EXEC_ACTION_TUPLE`,tuple:`(:act :highlight "${e}")`})},openTutor:e=>{a(e)},getActivePreset:()=>r.activePreset,setGesturePolicy:e=>{o({type:`SET_GESTURE_POLICY`,policy:e})},execActionTuple:e=>f.execActionTuple(e)});let _=window.__getSwfDebugReport,v=()=>{try{let e=n?.contentWindow;if(e&&typeof e.__getSwfDebugReport==`function`)return e.__getSwfDebugReport();if(e&&e.__SWF_DEBUG_STATE__?.activeRuntime?.getDebugReport)return e.__SWF_DEBUG_STATE__.activeRuntime.getDebugReport();let t=e?.__astEngine||e?.astEngine,r=t?._swfVm||t?._avm1Vm;if(r&&typeof r.getDebugReport==`function`)return r.getDebugReport()}catch{}return typeof _==`function`?_():{error:`No active SWF VM in player iframe`}};window.__getSwfDebugReport=v;function y(){if(r.pageDisposed||!r.isStageOpen||!n?.isConnected)return;let e=navigator.userActivation;if(!e||e.isActive){try{document.activeElement instanceof HTMLElement&&document.activeElement!==n&&document.activeElement.blur(),n?.focus({preventScroll:!0}),n?.contentWindow&&!n.contentWindow.document?.hasFocus?.()&&n.contentWindow.focus()}catch{}o({type:`FOCUS_STAGE`})}}function b(){m++;for(let[e,t]of c.entries())clearTimeout(t.timer),t.reject(Error(`Player page disposed before response arrived.`)),c.delete(e);window.__getSwfDebugReport===v&&(_===void 0?delete window.__getSwfDebugReport:window.__getSwfDebugReport=_),p.unregister(),be(null)}return{postToPlayer:o,postToPlayerWithAck:l,resolvePendingAck:u,focusPlayerStage:y,mcpTransport:f,benchTransport:h,getWebMcpHandle:()=>p,refreshWebMcpRegistration:g,dispose:b}}function Ge(e){if(!e.isOpen)return null;let{embedTargetMode:t,setEmbedTargetMode:n,copiedEmbed:r,onCopyEmbedCode:i,embedCode:a}=e,o=document.createElement(`div`);o.className=`ast-player-embed-modal`,o.style.cssText=`
    background: var(--stj-surface-raised, #0f172a);
    border-bottom: 1px solid var(--stj-border, #334155);
    padding: 12px 16px;
    font-size: 0.82rem;
    color: var(--stj-text, #f8fafc);
  `;let s=document.createElement(`div`);s.style.cssText=`display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;`;let c=document.createElement(`div`);c.style.cssText=`display: flex; align-items: center; gap: 8px; flex-wrap: wrap;`;let l=document.createElement(`span`);l.style.fontWeight=`600`,l.textContent=`Embed for Canvas, Moodle, or Google Classroom:`,c.appendChild(l);let u=document.createElement(`div`);u.style.cssText=`display: inline-flex; align-items: center; gap: 4px;`;let d=document.createElement(`span`);d.style.cssText=`font-size: 0.72rem; color: var(--stj-text-muted, #94a3b8);`,d.textContent=`Target Audience:`,u.appendChild(d);let f=document.createElement(`select`);f.className=`stj-select`,f.style.cssText=`padding: 2px 6px; font-size: 0.74rem; min-height: 26px; background: #1e293b; color: #fff; border: 1px solid #334155; border-radius: 4px;`,f.innerHTML=`
    <option value="classroom" ${t===`classroom`?`selected`:``}>🎓 Classroom (Clean Whiteboard)</option>
    <option value="student" ${t===`student`?`selected`:``}>🎒 Student Focus (Distraction-Free)</option>
    <option value="developer" ${t===`developer`?`selected`:``}>🛠️ Developer (Full Suite)</option>
  `,f.onchange=e=>{n(e.target.value)},u.appendChild(f),c.appendChild(u),s.appendChild(c);let p=document.createElement(`button`);p.type=`button`,p.className=`stj-btn ${r?`stj-btn-success`:`stj-btn-primary`} stj-btn-sm`,p.style.cssText=`min-height: 28px; padding: 3px 9px; cursor: pointer;`,p.textContent=r?`✓ Copied!`:`Copy Code`,p.onclick=i,s.appendChild(p),o.appendChild(s);let m=document.createElement(`code`);return m.style.cssText=`
    display: block;
    background: var(--stj-canvas, #090d16);
    border: 1px solid var(--stj-border, #334155);
    padding: 8px;
    border-radius: var(--stj-radius-sm, 6px);
    font-size: 0.74rem;
    color: var(--stj-primary, #38bdf8);
    overflow-x: auto;
    word-break: break-all;
    font-family: monospace;
  `,m.textContent=a,o.appendChild(m),o}function Ke(e,t){if(t?.isImported){let n=(t.title||e||`this imported cartridge`).trim();return[`Explain how "${n}" works from its live stage and variables`,`Which interactive elements are active on screen in "${n}"?`,`Give me a quick question to check my understanding of "${n}"`]}switch(e){case`kinetic-gas`:return[`Why does temperature increase particle velocity?`,`What happens to pressure if I compress the volume?`,`Explain Boyle’s Law (P1V1 = P2V2) simply`];case`calculus-curves`:return[`What does dy/dx represent geometrically at this point?`,`Why is the tangent slope zero at the curve peak?`,`How does the integral calculate the area under the curve?`];case`math-fishing`:return[`What is the best mental strategy for Number Bonds to 100?`,`How do factor pairs multiply to 36 and 48?`,`Explain adding negative integers like -4 + 10`];case`electric-circuits`:return[`Explain Ohm's Law: V = I × R with this circuit`,`What object is my ray hitting right now?`,`Nudge the #coil-core into the magnetic field`,`Why do electrons drift slower when resistance increases?`];case`fractions`:return[`Why must we find a common denominator before adding?`,`What does the numerator vs denominator represent geometrically?`,`How do equivalent fractions preserve identical area?`];case`spelling-bee`:return[`What is the etymology and Latin origin of this statutory spelling?`,`Explain the phonics rule for words ending in -cious vs -tious`,`Give me a mnemonic to remember the spelling of accommodation and embarrass`];case`atom`:return[`How does the Bohr electron shell formula 2n² determine orbital capacities?`,`Why does increasing atomic number (Z) change an element’s chemical family?`,`Explain the difference between atomic number and mass number`];case`times-tables`:return[`Explain how the distributive property 7×8 = (7×5)+(7×3) simplifies mental arithmetic`,`Why does rotating a 2D array by 90° prove the commutative law a×b = b×a?`,`What patterns emerge on the 100-square when skip counting by 9s?`];case`solar-system`:return[`Why do outer planets like Neptune take vastly longer to orbit than Mercury?`,`Explain Kepler’s 3rd Law of planetary motion simply`,`What are the key planetary differences between gas giants and rocky planets?`];default:return[`Explain the core concepts shown in this cartridge`,`What happens if I change the key variables or controls?`,`Give me a challenging question to test my understanding`]}}function qe(e){if(!e.isOpen)return null;let{onClose:t,preset:n,cartridgeMeta:r,postToPlayer:i,currentProgress:a=0,activeKeyframe:o,onCancelDemonstration:s}=e,c={id:r?.id||n,title:r?.title||n,stage:r?.stage||``,desc:r?.desc||``,source:r?.source||`builtin`,isImported:!!(r?.isImported??(r?.source&&r.source!==`builtin`)),availableSelectors:r?.availableSelectors?[...r.availableSelectors]:[],pedagogicalHints:r?.pedagogicalHints?[...r.pedagogicalHints]:[],skills:r?.skills?[...r.skills]:[]},l=null,u=e.latestTelemetry&&(!e.latestTelemetry.sceneId||e.latestTelemetry.sceneId===n)?e.latestTelemetry:null,d=e.activeQuiz||null,f=!!e.isAiDemonstrating,p=`copilot`,m=B(),h=pe(),g=!1,_=``,v=``,y=``,b=null,x=``,S=null,C=null,w=null,T=e=>String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`),E=[{sender:`nano`,text:c.isImported?`Hello! I am your on-device Gemini Nano tutor inspecting your imported cartridge "${c.title}". Ask me about its live stage elements or variables, or click "✨ Show Me How" for a guided highlight!`:`Hello! I am your on-device Gemini Nano tutor for "${c.title}". Ask me anything, answer a checkpoint quiz, or click "✨ Show Me How" to watch me physically demonstrate on the simulation stage!`}];i({type:`GET_CONTEXT_SNAPSHOT`});let D=document.createElement(`div`);D.className=`ast-nano-ai-tutor-drawer`,D.style.cssText=`
    background: #090d16;
    border-top: 2px solid #38bdf8;
    padding: 16px 20px;
    color: #f8fafc;
    box-shadow: 0 -10px 35px rgba(0, 0, 0, 0.6);
    display: flex;
    flex-direction: column;
    gap: 12px;
  `;function O(){m=B(),h=pe();let e=ve.getActiveEngineType(),r=h.downloadProgress??0;D.innerHTML=``;let k=document.createElement(`div`);k.style.cssText=`display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;`;let P=document.createElement(`div`);P.style.cssText=`display: flex; align-items: center; gap: 10px;`;let F=`rgba(148, 163, 184, 0.2)`,I=`#e2e8f0`,ee=`#64748b`,L=`🌱 Eco Mode · Local Rule Engine`;h.nanoStatus===`downloading`?(F=`rgba(14, 165, 233, 0.22)`,I=`#7dd3fc`,ee=`#38bdf8`,L=`⏳ Downloading Gemini Nano (${r}%)`):h.ecoMode?(F=`rgba(16, 185, 129, 0.18)`,I=`#6ee7b7`,ee=`#10b981`,L=h.nanoStatus===`available`?`🌱 Eco Mode (Gemini Nano Ready)`:h.nanoStatus===`downloadable`?`🌱 Eco Mode (Gemini Nano Downloadable)`:`🌱 Eco Mode (0 MB Deterministic Rules)`):h.nanoStatus===`available`?(F=`rgba(34, 197, 94, 0.2)`,I=`#4ade80`,ee=`#22c55e`,L=`🟢 Chrome Prompt API (Gemini Nano Ready)`):h.nanoStatus===`downloadable`?(F=`rgba(14, 165, 233, 0.22)`,I=`#7dd3fc`,ee=`#38bdf8`,L=`⬇️ Gemini Nano Downloadable`):e===`webgpu-webllm`?(F=`rgba(168, 85, 247, 0.2)`,I=`#c084fc`,ee=`#a855f7`,L=`🟣 WebGPU On-Device LLM`):L=`⚪ Local Rule Engine (Nano Unavailable)`;let te=c.isImported?`rgba(168, 85, 247, 0.22)`:`rgba(56, 189, 248, 0.16)`,R=c.isImported?`#e9d5ff`:`#bae6fd`,ne=c.isImported?`#a855f7`:`#0284c7`,re=c.isImported?`📦 Imported Cartridge · ${T(c.title)}`:`🏛️ Built-in · ${T(c.title)}`;P.innerHTML=`
      <span style="font-size: 1.4rem;">✨</span>
      <div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <h3 style="margin: 0; font-size: 1.05rem; font-weight: 800; color: #ffffff;">
            Gemini Nano Edge AI Co-Pilot
          </h3>
          <span style="font-size: 0.68rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px; background: ${F}; color: ${I}; border: 1px solid ${ee};">
            ${L}
          </span>
          <span style="font-size: 0.68rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px; background: ${te}; color: ${R}; border: 1px solid ${ne};">
            ${re}
          </span>
        </div>
        <p style="margin: 2px 0 0; font-size: 0.74rem; color: #94a3b8;">
          100% on-device local execution &bull; 0 ms cloud egress &bull; UK DfE &amp; GDPR compliant
        </p>
      </div>
    `;let ie=document.createElement(`div`);ie.style.cssText=`display: flex; align-items: center; gap: 8px;`;let ae=document.createElement(`div`);ae.style.cssText=`display: flex; background: #1e293b; padding: 3px; border-radius: 8px; gap: 4px;`,[{id:`copilot`,label:`💬 Ask Nano`},{id:`generator`,label:`⚡ Generate Lab`},{id:`grader`,label:`🎯 Grader`}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
        padding: 4px 10px;
        border-radius: 6px;
        background: ${p===e.id?`#0284c7`:`transparent`};
        color: #ffffff;
        border: none;
        font-weight: 700;
        font-size: 0.75rem;
        cursor: pointer;
      `,t.textContent=e.label,t.onclick=()=>{p=e.id,O()},ae.appendChild(t)});let oe=document.createElement(`button`);if(oe.type=`button`,oe.style.cssText=`padding: 6px 12px; border-radius: 8px; background: #334155; color: #ffffff; border: none; font-weight: 700; font-size: 0.75rem; cursor: pointer;`,oe.textContent=`✕ Close`,oe.onclick=t,ie.appendChild(ae),ie.appendChild(oe),k.appendChild(P),k.appendChild(ie),D.appendChild(k),h.ecoMode||h.nanoStatus===`downloadable`||h.nanoStatus===`downloading`){let e=document.createElement(`div`);e.style.cssText=`display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 12px; border-radius:8px; background:#0f172a; border:1px solid #334155;`;let t=document.createElement(`span`);t.style.cssText=`font-size:0.75rem; color:#cbd5e1;`,t.textContent=h.nanoStatus===`downloading`?`⏳ Downloading Gemini Nano weights locally (${r}%)...`:h.nanoStatus===`downloadable`?`⬇️ Chrome Gemini Nano is supported on this device and ready to download locally.`:h.nanoStatus===`available`?`🌱 Currently in Eco Mode (0 W GPU). Gemini Nano is installed and ready whenever you activate it.`:`🌱 Eco Mode active: Running deterministic curriculum rules (0 MB download).`,e.appendChild(t);let n=document.createElement(`div`);if(n.style.cssText=`display:flex; gap:6px; align-items:center;`,h.nanoStatus===`downloadable`||h.ecoMode&&(h.nanoStatus===`available`||h.webGpuEligible)){let e=document.createElement(`button`);e.type=`button`,e.style.cssText=`padding:4px 10px; border-radius:6px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.72rem; font-weight:800; cursor:pointer;`,e.textContent=h.nanoStatus===`downloadable`?`⬇️ Download & Activate Nano`:`✨ Activate Private AI`,e.onclick=()=>{le()},n.appendChild(e)}else if(!h.ecoMode){let e=document.createElement(`button`);e.type=`button`,e.style.cssText=`padding:4px 10px; border-radius:6px; background:#1e293b; color:#6ee7b7; border:1px solid #10b981; font-size:0.72rem; font-weight:800; cursor:pointer;`,e.textContent=`🌱 Eco Mode`,e.onclick=()=>{V()},n.appendChild(e)}e.appendChild(n),D.appendChild(e)}if(p===`copilot`){let e=document.createElement(`div`);if(e.style.cssText=`display: flex; flex-direction: column; gap: 10px;`,d&&d.prompt){let t=document.createElement(`div`);t.style.cssText=`padding: 10px 14px; background: linear-gradient(135deg, rgba(88, 28, 135, 0.35) 0%, rgba(15, 23, 42, 0.92) 100%); border: 1px solid rgba(192, 132, 252, 0.55); border-radius: 10px; display: flex; flex-direction: column; gap: 6px;`;let n=document.createElement(`div`);n.style.cssText=`display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;`;let r=document.createElement(`span`);r.style.cssText=`font-size: 0.74rem; font-weight: 800; color: #e879f9; letter-spacing: 0.03em; text-transform: uppercase;`,r.textContent=`🎯 Quiz Checkpoint #${(d.index??0)+1} Context`,n.appendChild(r);let i=document.createElement(`div`);i.style.cssText=`display: flex; gap: 6px; align-items: center;`;let a=document.createElement(`button`);a.type=`button`,a.style.cssText=`padding: 3px 9px; border-radius: 6px; background: #7e22ce; color: #ffffff; border: 1px solid #c084fc; font-size: 0.68rem; font-weight: 800; cursor: pointer;`,a.textContent=`✨ Coach & Highlight Stage`,a.disabled=g,a.onclick=()=>A(d);let o=document.createElement(`button`);o.type=`button`,o.style.cssText=`padding: 3px 9px; border-radius: 6px; background: #1e293b; color: #38bdf8; border: 1px solid #334155; font-size: 0.68rem; font-weight: 700; cursor: pointer;`,o.textContent=`📝 Explain in Grader`,o.onclick=()=>{p=`grader`,O()};let s=document.createElement(`button`);s.type=`button`,s.style.cssText=`padding: 2px 7px; border-radius: 5px; background: transparent; color: #94a3b8; border: 1px solid #334155; font-size: 0.68rem; cursor: pointer;`,s.textContent=`✕`,s.title=`Clear active quiz context`,s.onclick=()=>{d=null,O()},i.appendChild(a),i.appendChild(o),i.appendChild(s),n.appendChild(i),t.appendChild(n);let c=document.createElement(`div`);if(c.style.cssText=`font-size: 0.82rem; font-weight: 700; color: #f8fafc; line-height: 1.35;`,c.textContent=d.prompt,t.appendChild(c),d.chosenText||d.distractorNudge){let e=document.createElement(`div`);if(e.style.cssText=`font-size: 0.74rem; color: #e9d5ff; display: flex; flex-wrap: wrap; gap: 10px;`,d.chosenText){let t=document.createElement(`span`);t.innerHTML=`<strong>Your selection:</strong> `;let n=document.createElement(`span`);n.style.color=`#fbbf24`,n.textContent=d.chosenText,t.appendChild(n),e.appendChild(t)}if(d.distractorNudge){let t=document.createElement(`span`);t.innerHTML=`<strong>Clue:</strong> `;let n=document.createElement(`span`);n.style.color=`#fde047`,n.textContent=d.distractorNudge,t.appendChild(n),e.appendChild(t)}t.appendChild(e)}e.appendChild(t)}if(f){let t=document.createElement(`div`);t.style.cssText=`display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: linear-gradient(90deg, rgba(2, 132, 199, 0.25) 0%, rgba(14, 165, 233, 0.1) 100%); border: 1px solid #38bdf8; border-radius: 8px;`,t.innerHTML=`
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #38bdf8; box-shadow: 0 0 8px #38bdf8;"></span>
            <span style="font-size: 0.76rem; color: #f8fafc; font-weight: 700;">
              ✨ Gemini Nano is demonstrating on stage... (Touch canvas to take back control)
            </span>
          </div>
        `;let n=document.createElement(`button`);n.type=`button`,n.style.cssText=`padding: 3px 10px; border-radius: 6px; background: #ef4444; color: #ffffff; border: none; font-weight: 800; font-size: 0.72rem; cursor: pointer;`,n.textContent=`✋ Take Control`,n.onclick=()=>{i({type:`PUPIL_INTERRUPT`}),s?.()},t.appendChild(n),e.appendChild(t)}if(u?.spatialTelemetry?.rayHitSExpr||u?.spatialTelemetry?.sExpr||u?.spatialTelemetry?.cameraStateSExpr){let t=document.createElement(`div`);t.style.cssText=`padding: 10px 14px; background: linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.85) 100%); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 10px; display: flex; flex-direction: column; gap: 8px;`;let n=document.createElement(`div`);n.style.cssText=`display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;`,n.innerHTML=`
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 1.0rem;">🎯</span>
            <span style="font-size: 0.78rem; font-weight: 800; color: #38bdf8; letter-spacing: 0.02em;">
              Spatial Telemetry Emission &bull; Proprioceptive Awareness
            </span>
            <span style="font-size: 0.65rem; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: rgba(56, 189, 248, 0.15); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.3);">
              Zero-Raster Token Stream
            </span>
          </div>
        `;let r=document.createElement(`div`);r.style.cssText=`display: flex; gap: 6px; flex-wrap: wrap;`;let a=document.createElement(`button`);a.type=`button`,a.style.cssText=`padding: 3px 8px; border-radius: 6px; background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); font-size: 0.68rem; font-weight: 800; cursor: pointer;`,a.textContent=`🔭 Orbit View (Δθ:+20°, Δϕ:-10°)`,a.onclick=()=>{i({type:`ACTUATE_OPCODE`,opcode:`(:rotate-camera :theta 20.0 :phi -10.0 :relative true)`})};let o=u?.spatialTelemetry?.hit?.target||c.availableSelectors?.[0]||``;if(o){let e=document.createElement(`button`);e.type=`button`,e.style.cssText=`padding: 3px 8px; border-radius: 6px; background: rgba(234, 179, 8, 0.15); color: #facc15; border: 1px solid rgba(234, 179, 8, 0.4); font-size: 0.68rem; font-weight: 800; cursor: pointer;`,e.textContent=`⚡ Nudge ${o}`,e.onclick=()=>{i({type:`ACTUATE_OPCODE`,opcode:`(:nudge :target "${o}" :dxyz [0.0 5.0 0.0])`})},r.appendChild(e)}let s=document.createElement(`button`);s.type=`button`,s.style.cssText=`padding: 3px 8px; border-radius: 6px; background: rgba(148, 163, 184, 0.15); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.3); font-size: 0.68rem; font-weight: 700; cursor: pointer;`,s.textContent=`🎯 Cast Ray`,s.onclick=()=>{i({type:`CAST_CAMERA_RAY`})},r.prepend(a),r.appendChild(s),n.appendChild(r),t.appendChild(n);let l=document.createElement(`div`);l.style.cssText=`background: #090d16; padding: 6px 10px; border-radius: 6px; border: 1px solid #1e293b; font-family: monospace; font-size: 0.74rem; color: #4ade80; display: flex; flex-direction: column; gap: 4px; user-select: all;`;let d=document.createElement(`div`);d.style.cssText=`font-weight: 700; overflow-x: auto; white-space: nowrap;`,d.textContent=u?.spatialTelemetry?.rayHitSExpr||u?.spatialTelemetry?.sExpr||``,C=d,l.appendChild(d);let f=document.createElement(`div`);f.style.cssText=`color: #38bdf8; font-size: 0.70rem; overflow-x: auto; white-space: nowrap;`,u?.spatialTelemetry?.cameraStateSExpr?f.textContent=u.spatialTelemetry.cameraStateSExpr:f.style.display=`none`,w=f,l.appendChild(f),t.appendChild(l),e.appendChild(t)}else{C=null,w=null;let t=u?.variables&&Object.keys(u.variables).length>0?u.variables:l?.vars||{},n=Object.keys(t).slice(0,6),r=c.availableSelectors?.length||0,i=document.createElement(`div`);i.style.cssText=`padding: 8px 12px; background: rgba(15, 23, 42, 0.9); border: 1px solid ${c.isImported?`rgba(168, 85, 247, 0.45)`:`rgba(56, 189, 248, 0.3)`}; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 0.72rem; color: #cbd5e1;`,i.innerHTML=`
          <div>
            <strong style="color: ${c.isImported?`#d8b4fe`:`#38bdf8`};">${c.isImported?`📦 Grounded in Imported Cartridge`:`🎯 Grounded in Live Stage`}:</strong>
            <span style="color:#f8fafc; font-weight:700;">${T(c.title)}</span>
            ${c.stage?`<span style="color:#94a3b8;">(${T(c.stage)})</span>`:``}
          </div>
          <div style="font-family: monospace; font-size: 0.68rem; color: #94a3b8;">
            ${n.length>0?`vars: ${T(n.join(`, `))}`:`live stage ready`}${r>0?` &bull; ${r} SVG IDs`:``}
          </div>
        `,e.appendChild(i)}let t=Ke(n,{isImported:c.isImported,title:c.title}),r=document.createElement(`div`);r.style.cssText=`display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;`,r.innerHTML=`<span style="font-size: 0.72rem; color: #94a3b8; align-self: center; white-space: nowrap;">Suggested:</span>`,t.forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
          white-space: nowrap;
          padding: 4px 10px;
          border-radius: 9999px;
          background: #1e293b;
          color: #bae6fd;
          border: 1px solid #334155;
          font-size: 0.72rem;
          cursor: ${g?`not-allowed`:`pointer`};
        `,t.textContent=e,t.disabled=g,t.onclick=()=>j(e,!0),r.appendChild(t)}),e.appendChild(r);let a=document.createElement(`div`);if(a.style.cssText=`background: #0f172a; border-radius: 10px; border: 1px solid #1e293b; padding: 12px; max-height: 200px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;`,E.forEach(e=>{let t=document.createElement(`div`);t.style.cssText=`
          align-self: ${e.sender===`user`?`flex-end`:`flex-start`};
          max-width: 88%;
          background: ${e.sender===`user`?`#0284c7`:`#1e293b`};
          color: #ffffff;
          padding: 8px 12px;
          border-radius: 10px;
          font-size: 0.8rem;
          line-height: 1.4;
        `;let n=document.createElement(`div`);n.style.cssText=`font-weight: 800; font-size: 0.68rem; margin-bottom: 2px; color: ${e.sender===`user`?`#bae6fd`:`#38bdf8`};`,n.textContent=e.sender===`user`?`You`:`✨ Gemini Nano Co-Pilot`,t.appendChild(n);let r=document.createElement(`div`);if(r.textContent=e.text,t.appendChild(r),e.rawSExpr){let n=document.createElement(`div`);n.style.cssText=`margin-top: 6px; padding: 6px 10px; background: #090d16; border-radius: 6px; border: 1px solid #334155; font-family: monospace; font-size: 0.72rem; color: #38bdf8; overflow-x: auto;`;let r=document.createElement(`div`);if(r.style.cssText=`display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;`,r.innerHTML=`<span style="font-size: 0.64rem; color: #94a3b8; font-weight: 800;">⚡ ACTION TUPLE:</span>`,e.packet){let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`padding: 2px 6px; font-size: 0.65rem; border-radius: 4px; background: #0284c7; color: #fff; border: none; cursor: pointer;`,t.textContent=`▶ Replay Demo`,t.onclick=()=>i({type:`AI_VISUAL_COMMAND`,packet:e.packet}),r.appendChild(t)}n.appendChild(r);let a=document.createElement(`code`);a.textContent=e.rawSExpr,n.appendChild(a),t.appendChild(n)}if(e.action){let n=document.createElement(`button`);n.type=`button`,n.style.cssText=`margin-top: 6px; padding: 4px 8px; border-radius: 6px; background: #10b981; color: #ffffff; border: none; font-weight: 800; font-size: 0.7rem; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;`,n.textContent=`⚡ Apply to Stage: ${e.action.name} = ${e.action.val}`,n.onclick=()=>{i({type:`SET_VAR`,name:e.action.name,value:e.action.val}),E.push({sender:`nano`,text:`Applied live parameter to stage: ${e.action.name} = ${e.action.val}`}),O()},t.appendChild(n)}a.appendChild(t)}),g){let e=document.createElement(`div`);e.style.cssText=`align-self: flex-start; color: #38bdf8; font-size: 0.75rem; font-style: italic;`,e.textContent=`✨ Nano is synthesising action tuples on-device...`,a.appendChild(e)}e.appendChild(a);let o=document.createElement(`div`);o.style.cssText=`display: flex; gap: 8px;`;let m=document.createElement(`input`);m.type=`text`,m.value=_,m.placeholder=`Ask Nano about ${n} (e.g. why does this curve peak?)...`,m.disabled=g,m.style.cssText=`flex: 1; background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 12px; color: #ffffff; font-size: 0.82rem;`,m.oninput=e=>{_=e.target.value},m.onkeydown=e=>{e.key===`Enter`&&j(void 0,!0)};let h=document.createElement(`button`);h.type=`button`,h.style.cssText=`
        padding: 8px 14px;
        border-radius: 8px;
        background: ${g?`#334155`:`#0284c7`};
        color: #ffffff;
        border: none;
        font-weight: 700;
        font-size: 0.8rem;
        cursor: ${g?`not-allowed`:`pointer`};
        display: inline-flex;
        align-items: center;
        gap: 4px;
      `,h.disabled=g,h.innerHTML=`<span>✨ Show Me How</span>`,h.onclick=()=>j(void 0,!0),o.appendChild(m),o.appendChild(h),e.appendChild(o),D.appendChild(e)}else if(p===`generator`){let e=document.createElement(`div`);e.style.cssText=`display: flex; flex-direction: column; gap: 10px;`;let t=document.createElement(`div`);t.style.cssText=`display: flex; gap: 6px; flex-wrap: wrap;`,t.innerHTML=`<span style="font-size: 0.72rem; color: #94a3b8; align-self: center;">Templates:</span>`,[`Pulley with Mechanical Advantage 2`,`Pendulum Energy Conservation`,`Bohr Carbon Atom (6 Protons)`,`Pythagoras 3-4-5 Triangle`].forEach(e=>{let n=document.createElement(`button`);n.type=`button`,n.style.cssText=`padding: 3px 8px; border-radius: 6px; background: #1e293b; color: #bae6fd; border: 1px solid #334155; font-size: 0.7rem; cursor: pointer;`,n.textContent=e,n.onclick=()=>{v=e,O()},t.appendChild(n)}),e.appendChild(t);let n=document.createElement(`div`);n.style.cssText=`display: flex; gap: 8px;`;let r=document.createElement(`input`);r.type=`text`,r.value=v,r.placeholder=`Describe an interactive vector simulation to synthesise (e.g. Archimedes buoyancy lever)...`,r.disabled=g,r.style.cssText=`flex: 1; background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 12px; color: #ffffff; font-size: 0.82rem;`,r.oninput=e=>{v=e.target.value};let a=document.createElement(`button`);if(a.type=`button`,a.style.cssText=`
        padding: 8px 16px;
        border-radius: 8px;
        background: ${g?`#334155`:`#0284c7`};
        color: #ffffff;
        border: none;
        font-weight: 700;
        font-size: 0.8rem;
        cursor: ${g?`not-allowed`:`pointer`};
      `,a.textContent=g?`Synthesizing...`:`⚡ Generate AST`,a.disabled=g,a.onclick=M,n.appendChild(r),n.appendChild(a),e.appendChild(n),b){let t=document.createElement(`div`);t.style.cssText=`color: #f87171; font-size: 0.75rem;`,t.textContent=b,e.appendChild(t)}if(y){let t=document.createElement(`div`);t.style.cssText=`display: flex; flex-direction: column; gap: 6px;`;let n=document.createElement(`div`);n.style.cssText=`display: flex; justify-content: space-between; align-items: center;`,n.innerHTML=`<span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Synthesized AST S-Expression Specification:</span>`;let r=document.createElement(`div`);r.style.cssText=`display: flex; gap: 6px;`;let a=document.createElement(`button`);a.type=`button`,a.style.cssText=`padding: 4px 10px; border-radius: 6px; background: #10b981; color: #ffffff; border: none; font-weight: 800; font-size: 0.72rem; cursor: pointer;`,a.textContent=`⚡ Run in Vector Player`,a.onclick=()=>{i({type:`LOAD_AST`,ast:y}),i({type:`PLAY`})};let o=document.createElement(`button`);o.type=`button`,o.style.cssText=`padding: 4px 10px; border-radius: 6px; background: #334155; color: #ffffff; border: none; font-weight: 700; font-size: 0.72rem; cursor: pointer;`,o.textContent=`📋 Copy AST`,o.onclick=()=>navigator.clipboard.writeText(y),r.appendChild(a),r.appendChild(o),n.appendChild(r),t.appendChild(n);let s=document.createElement(`textarea`);s.rows=5,s.value=y,s.style.cssText=`background: #020617; border: 1px solid #1e293b; border-radius: 8px; padding: 8px; color: #38bdf8; font-family: monospace; font-size: 0.75rem; line-height: 1.4; resize: vertical;`,s.oninput=e=>{y=e.target.value},t.appendChild(s),e.appendChild(t)}D.appendChild(e)}else if(p===`grader`){let e=document.createElement(`div`);e.style.cssText=`display: flex; flex-direction: column; gap: 10px;`;let t=document.createElement(`div`);t.style.cssText=`background: #1e293b; padding: 10px 14px; border-radius: 8px; font-size: 0.8rem;`;let r=document.createElement(`span`);r.style.cssText=`color: #38bdf8; font-weight: 800;`,r.textContent=`Active Checkpoint Context: `;let i=document.createElement(`span`);i.textContent=d?.prompt?`Quiz #${(d.index??0)+1}: "${d.prompt}"`:o?`"${o.title} — ${o.rule}"`:`Simulation progress: ${(a*100).toFixed(0)}% in ${n}`,t.appendChild(r),t.appendChild(i),e.appendChild(t);let s=document.createElement(`div`);s.style.cssText=`display: flex; gap: 8px;`;let c=document.createElement(`textarea`);c.rows=2,c.value=x,c.placeholder=`Explain the mechanism in your own words (e.g. why does pressure rise, or what makes the bond sum to 100?)...`,c.style.cssText=`flex: 1; background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 8px 12px; color: #ffffff; font-size: 0.82rem; resize: none;`,c.oninput=e=>{x=e.target.value};let l=document.createElement(`button`);if(l.type=`button`,l.style.cssText=`
        padding: 8px 16px;
        border-radius: 8px;
        background: ${g?`#334155`:`#0284c7`};
        color: #ffffff;
        border: none;
        font-weight: 700;
        font-size: 0.8rem;
        cursor: ${g?`not-allowed`:`pointer`};
      `,l.textContent=g?`Grading...`:`🎯 Evaluate`,l.disabled=g,l.onclick=N,s.appendChild(c),s.appendChild(l),e.appendChild(s),S){let t=document.createElement(`div`);t.style.cssText=`background: #0f172a; border: 1px solid #22c55e; border-radius: 8px; padding: 12px; display: flex; align-items: flex-start; gap: 12px;`;let n=document.createElement(`div`);n.style.cssText=`background: #22c55e; color: #000000; font-weight: 900; font-size: 1.1rem; padding: 6px 10px; border-radius: 8px; white-space: nowrap;`,n.textContent=`⭐ ${S.score}/5`;let r=document.createElement(`div`);r.style.cssText=`flex: 1; font-size: 0.8rem; color: #e2e8f0; white-space: pre-line;`,r.textContent=S.feedback,t.appendChild(n),t.appendChild(r),e.appendChild(t)}D.appendChild(e)}}function k(e){return e.chosenText?`Quiz Question: "${e.prompt}" — I picked "${e.chosenText}". Help me understand why this works or what misconception to check.`:e.passExpr?`Lab Challenge: "${e.prompt}" (Goal condition: ${e.passExpr}). Show me which controls affect this!`:`Quiz Question: "${e.prompt}" — Can you guide me on the concept and point to the right part of the model?`}function A(e){d=e,p=`copilot`,j(k(e),!0,e)}async function j(e,t=!0,r){let o=(e||_).trim();if(!o||g)return;let s=W(o);if(!s.isSafe){_=``,E.push({sender:`nano`,text:s.safeReplacementText||`Let us keep our learning safe and focused on your school lessons.`}),O();return}let f=r===void 0?d:r;if(E.push({sender:`user`,text:o}),_=``,m=B(),!m){let e=c.isImported?`imported cartridge`:`simulation`,t=f?`${f.distractorNudge||``} ${f.explanation||`Look closely at how the active variables (${JSON.stringify(f.vars||{})}) relate to the question in "${c.title}".`}`.trim():`[Eco Mode · Local Rules] In this ${e} ("${c.title}"), your controls and interactions update the live SVG stage deterministically. Use "Activate Private AI" above if you want on-device Gemini Nano explanations.`;E.push({sender:`nano`,text:t}),O()}else{g=!0,O();try{let e=u&&(!u.sceneId||u.sceneId===n)?u:null,r={...l?.vars||{},...e?.variables||{},...f?.vars||{}},s={...e||{},sceneId:f?.sceneId||n,sceneTitle:c.title,sceneStage:c.stage,sceneSource:c.source,isImported:c.isImported,progress:f?.progress??e?.progress??l?.progress??a,activeKeyframe:e?.activeKeyframe??0,variables:r,availableSelectors:c.availableSelectors,pedagogicalHints:c.pedagogicalHints,skills:c.skills,lastUserAction:f?`CHECKPOINT_HELP`:e?.lastUserAction||`QUESTION`,timestamp:Date.now()},d=f?`${o} [Context: prompt="${f.prompt}"${f.distractorNudge?` nudge="${f.distractorNudge}"`:``}${f.explanation?` explanation="${f.explanation}"`:``}${f.targetSelector?` target="${f.targetSelector}"`:``}]`:o,p=await ge(s,d,{targetScene:f?.sceneId||n,sceneTitle:c.title,sceneStage:c.stage,sceneDesc:c.desc,source:c.source,isImported:c.isImported,availableSelectors:c.availableSelectors,pedagogicalHints:c.pedagogicalHints,skills:c.skills});f?.targetSelector&&p.actions&&!p.actions.some(e=>e.type===`HIGHLIGHT`)&&p.actions.unshift({type:`HIGHLIGHT`,selector:f.targetSelector,durationMs:4e3}),t&&p.actions&&p.actions.length>0&&i({type:`AI_VISUAL_COMMAND`,packet:p}),E.push({sender:`nano`,text:p.sayText||f?.explanation||`Observe the visual demonstration on the simulation stage.`,packet:p,rawSExpr:p.rawSExpr})}catch(e){console.warn(`[NanoAiTutorDrawer] Co-Pilot inference notice:`,e);let n=c.isImported?`imported cartridge`:`simulation`,r=f?`${f.distractorNudge||``} ${f.explanation||`Look closely at how the active variables (${JSON.stringify(f.vars||{})}) relate to the question in "${c.title}".`}`.trim():`[Offline Local Response] In this ${n} ("${c.title}"), adjustments to the live inputs and interactions directly update the rendered vector stage.`;t&&f?.targetSelector&&i({type:`AI_VISUAL_COMMAND`,packet:{type:`AI_VISUAL_COMMAND`,transactionId:`nano_fallback_${Date.now()}`,actions:[{type:`HIGHLIGHT`,selector:f.targetSelector,durationMs:3500}],sayText:r,pedagogicalIntent:`SCAFFOLD_HINT`}}),E.push({sender:`nano`,text:r})}finally{g=!1,O()}}}async function M(){let e=v.trim();if(!e||g)return;let t=W(e);if(!t.isSafe){b=t.safeReplacementText||`Please keep lab ideas focused on safe school topics.`,O();return}let n=U(e,`STEM lab`).replace(/["()\\;\r\n]/g,` `).replace(/\s+/g,` `).trim().slice(0,48)||`STEM Lab`;m=B(),g=!0,b=null,O();try{if(!m)throw Error(`Eco Mode active — generated deterministic starter AST template locally.`);let e=`${q}
You are an expert compiler for the Lumina AST Vector Player specification.
Output strictly an AST S-Expression conforming to this grammar:
(:scene :id "id" :title "Title" :stage "Stage" :duration 10.0
  (:static ((:element :target "#bg" :cache true)))
  (:actors ((:actor :target "#actor" :kinematic true)))
  (:vars ((:var :name "x" :val 1 :min 0 :max 10 :step 1 :label "Label")))
  (:inputs ((:slider :var "x" :label "Label" :min 0 :max 10 :step 1)))
  (:keyframes ((:t 0.0 :title "Step 1" :rule "Explanation") (:t 1.0 :title "Step 2" :rule "Conclusion")))
  (:interactive ((:checkpoint :t 0.5 :prompt "Question?" :options ("A" "B" "C") :answer 0 :explanation "Why")))
  (:bindings ((:target "#actor" :attr "transform" :expr "'translate(' + (vars.x * 20) + ', 0)'"))))

Rules:
1. Valid S-Expressions only with balanced parentheses.
2. Differentiate static background primitives (:static) from moving actors (:actors) to optimize DOM performance.
3. No Markdown blocks, no commentary, no quotes outside strings.`;y=(await ve.promptText({prompt:`Generate an AST interactive lab for: "${n}"`,systemPrompt:e,temperature:.2,timeoutMs:22e3})).replace(/^```[a-z]*\n?/im,``).replace(/\n?```$/im,``).trim()}catch(e){b=m?`Generation notice: ${e?.message||`Please check Prompt API availability`}`:`Eco Mode active: generated deterministic starter AST template (0 W GPU).`,y=`(:scene :id "generated-lab" :title "${n.slice(0,30)}" :stage "KS2/KS3 STEM" :duration 10.0
  (:static (
    (:element :target "#lab-background" :cache true)
    (:element :target "#grid-axes" :cache true)
  ))
  (:actors (
    (:actor :target "#dynamic-indicator" :kinematic true :will-change true)
  ))
  (:vars (
    (:var :name "energy" :val 5 :min 1 :max 10 :step 1 :label "Kinetic Parameter")
  ))
  (:inputs (
    (:slider :var "energy" :label "Parameter Intensity" :min 1 :max 10 :step 1)
  ))
  (:keyframes (
    (:t 0.0 :title "Initial State" :rule "Beginning state of ${n}")
    (:t 0.5 :title "Midpoint Action" :rule "Dynamic transformation under parameter conservation")
    (:t 1.0 :title "Steady Equilibrium" :rule "System achieves balanced harmonic state")
  ))
  (:interactive (
    (:checkpoint :t 0.5
      :prompt "What governs this physical conservation law?"
      :options ("Direct proportional variance" "Random thermal fluctuation" "Independent stationary rate")
      :answer 0
      :explanation "The relationship follows direct conservation laws defined by the state equation."
    )
  ))
  (:bindings (
    (:target "#dynamic-indicator" :attr "transform" :expr "'scale(' + (vars.energy / 5) + ')'")
  ))
)`}finally{g=!1,O()}}async function N(){let e=x.trim();if(!e||g)return;let t=W(e);if(!t.isSafe)S={feedback:t.safeReplacementText||`Let us keep our explanations focused on your schoolwork.`,score:0},O();else{m=B(),g=!0,O();try{if(!m)throw Error(`Eco Mode active`);let t=d?.prompt?`Quiz Question: "${d.prompt}". Concept Explanation: "${d.explanation||``}"`:o?`Topic: "${o.title}" Rule: "${o.rule}"`:`${c.isImported?`User-Imported Cartridge`:`Built-in Curriculum Cartridge`}: "${c.title}"${c.stage?` (${c.stage})`:``}`,n=`${q}
You are a formative assessment specialist evaluating a student answer about "${c.title}" (${c.isImported?`a user-imported custom cartridge, not a built-in preset`:`a UK National Curriculum cartridge`}).
Current Assessment: ${t}.
Evaluate the student answer objectively.
Format:
Score: [1 to 5]/5
Feedback: 2 sentences identifying conceptual strengths and one area for mastery polish.`,r=await ve.promptText({prompt:e,systemPrompt:n,temperature:.2,timeoutMs:15e3}),i=r.match(/(\d)\s*\/\s*5/);S={feedback:r,score:i?parseInt(i[1],10):4}}catch{S={feedback:`Score: 4/5\nFeedback: Great reasoning! You demonstrated understanding of "${c.title}". Continue exploring how the live variables and controls change the stage.`,score:4}}finally{g=!1,O()}}}O();let P=ue(()=>{D.isConnected?g||O():P()});return de(!1),d&&d.autoAsk&&setTimeout(()=>A(d),0),D.__nanoDrawerHandle={element:D,updateTelemetry:e=>{if(e&&e.sceneId&&e.sceneId!==n)return;let t=!!(u?.spatialTelemetry?.rayHitSExpr||u?.spatialTelemetry?.sExpr);u=e,!!(e?.spatialTelemetry?.rayHitSExpr||e?.spatialTelemetry?.sExpr)!==t&&!g?O():(C&&e?.spatialTelemetry?.rayHitSExpr&&(C.textContent=e.spatialTelemetry.rayHitSExpr),w&&e?.spatialTelemetry?.cameraStateSExpr&&(w.style.display=`block`,w.textContent=e.spatialTelemetry.cameraStateSExpr))},updateContextSnapshot:e=>{if(!e||e.sceneId&&e.sceneId!==n)return;l=e;let t=e.source||c.source,r=e.isImported===void 0?c.isImported||t!==`builtin`:!!e.isImported;c={...c,title:e.title||c.title,stage:e.stage||c.stage,desc:e.desc||c.desc,source:t,isImported:r,skills:Array.isArray(e.skills)&&e.skills.length>0?e.skills:c.skills,availableSelectors:Array.isArray(e.availableSelectors)&&e.availableSelectors.length>0?e.availableSelectors:c.availableSelectors,pedagogicalHints:Array.isArray(e.pedagogicalHints)&&e.pedagogicalHints.length>0?e.pedagogicalHints:c.pedagogicalHints},g||O()},setDemonstrating:e=>{f!==!!e&&(f=!!e,O())},askCheckpoint:(e,t=!0)=>{t?A(e):(d=e,p=`copilot`,O())},askQuestion:(e,t=!0)=>{p=`copilot`,j(e,t)}},D}var Je=class{transform;constructor(e={}){this.transform={minX:e.minX??-6,maxX:e.maxX??6,minY:e.minY??-4,maxY:e.maxY??8,svgWidth:e.svgWidth??600,svgHeight:e.svgHeight??380}}mathToSvg(e,t){let{minX:n,maxX:r,minY:i,maxY:a,svgWidth:o,svgHeight:s}=this.transform;return{x:(e-n)/(r-n)*o,y:s-(t-i)/(a-i)*s}}svgToMath(e,t){let{minX:n,maxX:r,minY:i,maxY:a,svgWidth:o,svgHeight:s}=this.transform;return{x:n+e/o*(r-n),y:i+(s-t)/s*(a-i)}}generateCurvePath(e,t=240){let{minX:n,maxX:r,minY:i,maxY:a}=this.transform,o=(r-n)/t,s=``,c=!1;for(let r=0;r<=t;r++){let t=n+r*o,l;try{l=e(t)}catch{c=!1;continue}if(isNaN(l)||!isFinite(l)||l<i-10||l>a+10){c=!1;continue}let u=this.mathToSvg(t,l);c?s+=`L ${u.x.toFixed(1)} ${u.y.toFixed(1)} `:(s+=`M ${u.x.toFixed(1)} ${u.y.toFixed(1)} `,c=!0)}return s.trim()}calculateTangent(e,t,n=3.5){let r=1e-4,i=e(t),a=(e(t+r)-e(t-r))/(2*r),o=Math.atan(a),s=o*180/Math.PI,c=this.mathToSvg(t,i),l=n/2,u=Math.cos(o),d=Math.sin(o),f=t-l*u,p=i-l*d,m=t+l*u,h=i+l*d,g=this.mathToSvg(f,p),_=this.mathToSvg(m,h),v=`M ${g.x.toFixed(1)} ${g.y.toFixed(1)} L ${_.x.toFixed(1)} ${_.y.toFixed(1)}`,y=l*.65,b=t-y*-d,x=i-y*u,S=t+y*-d,C=i+y*u,w=this.mathToSvg(b,x),T=this.mathToSvg(S,C),E=`M ${w.x.toFixed(1)} ${w.y.toFixed(1)} L ${T.x.toFixed(1)} ${T.y.toFixed(1)}`,D=+a,O=this.mathToSvg(t+1,i),k=this.mathToSvg(t+1,i+D),A=`M ${c.x.toFixed(1)} ${c.y.toFixed(1)} L ${O.x.toFixed(1)} ${O.y.toFixed(1)} L ${k.x.toFixed(1)} ${k.y.toFixed(1)}`,j=`dy/dx = ${a>=0?`+`:``}${a.toFixed(2)}`;return{x0:t,y0:i,svgX:c.x,svgY:c.y,slope:a,angleDeg:s,tangentPath:v,normalPath:E,riseRunTriangle:A,formula:j}}calculateDefiniteIntegral(e,t,n,r=60){let i=Math.min(t,n),a=Math.max(t,n),o=Math.max(10,r%2==0?r:r+1),s=(a-i)/o,c=e(i)+e(a);for(let t=1;t<o;t++){let n=i+t*s;c+=(t%2==1?4:2)*e(n)}let l=s/3*c,u=this.mathToSvg(i,0),d=`M ${u.x.toFixed(1)} ${u.y.toFixed(1)} `;for(let t=0;t<=o;t++){let n=i+t*s,r=e(n),a=this.mathToSvg(n,r);d+=`L ${a.x.toFixed(1)} ${a.y.toFixed(1)} `}let f=this.mathToSvg(a,0);return d+=`L ${f.x.toFixed(1)} ${f.y.toFixed(1)} Z`,{a:i,b:a,area:Number(l.toFixed(3)),shadedAreaPath:d,subdivisions:o}}generateGrid(e=1){let{minX:t,maxX:n,minY:r,maxY:i}=this.transform,a=``,o=[],s=Math.ceil(t/e)*e;for(let t=s;t<=n;t+=e){if(Math.abs(t)<.001)continue;let e=this.mathToSvg(t,i),n=this.mathToSvg(t,r);a+=`M ${e.x.toFixed(1)} ${e.y.toFixed(1)} L ${n.x.toFixed(1)} ${n.y.toFixed(1)} `;let s=this.mathToSvg(t,0);o.push({x:s.x,y:s.y+14,text:t.toString()})}let c=Math.ceil(r/e)*e;for(let r=c;r<=i;r+=e){if(Math.abs(r)<.001)continue;let e=this.mathToSvg(t,r),i=this.mathToSvg(n,r);a+=`M ${e.x.toFixed(1)} ${e.y.toFixed(1)} L ${i.x.toFixed(1)} ${i.y.toFixed(1)} `;let s=this.mathToSvg(0,r);o.push({x:s.x-12,y:s.y+4,text:r.toString()})}let l=this.mathToSvg(t,0),u=this.mathToSvg(n,0),d=this.mathToSvg(0,r),f=this.mathToSvg(0,i),p=`M ${l.x.toFixed(1)} ${l.y.toFixed(1)} L ${u.x.toFixed(1)} ${u.y.toFixed(1)} M ${d.x.toFixed(1)} ${d.y.toFixed(1)} L ${f.x.toFixed(1)} ${f.y.toFixed(1)}`;return{gridPaths:a.trim(),axesPaths:p,labels:o}}},Ye=[{id:`parabola`,name:`Quadratic Parabola`,category:`Polynomials (GCSE/A-Level)`,latex:`f(x) = x^2 - 2x - 1`,fn:e=>e*e-2*e-1,derivativeStr:`f'(x) = 2x - 2`,defaultX0:2,defaultA:0,defaultB:3},{id:`cubic`,name:`Cubic Curve (Stationary Points)`,category:`Polynomials (A-Level)`,latex:`f(x) = \\frac{1}{3}x^3 - x + 1`,fn:e=>1/3*e**3-e+1,derivativeStr:`f'(x) = x^2 - 1`,defaultX0:1,defaultA:-2,defaultB:2},{id:`sine`,name:`Harmonic Sine Wave`,category:`Trigonometry (GCSE/A-Level)`,latex:`f(x) = 2\\sin(x) + 1`,fn:e=>2*Math.sin(e)+1,derivativeStr:`f'(x) = 2\\cos(x)`,defaultX0:1.57,defaultA:0,defaultB:3.14},{id:`exponential`,name:`Exponential Growth & Rate`,category:`Calculus Foundations`,latex:`f(x) = e^{0.4x}`,fn:e=>Math.exp(.4*e),derivativeStr:`f'(x) = 0.4 e^{0.4x}`,defaultX0:1.5,defaultA:0,defaultB:4},{id:`gaussian`,name:`Gaussian Normal Bell Curve`,category:`Statistics & Area`,latex:`f(x) = 3 e^{-x^2 / 2}`,fn:e=>3*Math.exp(-(e*e)/2),derivativeStr:`f'(x) = -3x e^{-x^2 / 2}`,defaultX0:1,defaultA:-1.96,defaultB:1.96}];function Xe(e){if(!e.isOpen)return null;let{onClose:t,preset:n}=e,r=3,i=4,a=2,o=3,s=4,c=75,l=420,u=80,d=6,f=7,p=12,m=4,h=1.2,g=9.81,_=25,v=.5,y=300,b=1,x=`gas`,S=`parabola`,C=2,w=0,T=3,E=n===`calculus-curves`?`calculus`:n===`kinetic-gas`?`kinetic-gas`:`preset`,D=(e,t)=>{typeof window<`u`&&document.querySelectorAll(`iframe`).forEach(n=>{try{n.contentWindow?.postMessage({type:`SET_VAR`,name:e,value:t},`*`)}catch{}})},O=document.createElement(`div`);O.className=`ast-interactive-lab-drawer`,O.style.cssText=`
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 360px;
    max-width: 90%;
    background: rgba(15, 23, 42, 0.96);
    backdrop-filter: blur(12px);
    border-left: 1px solid rgba(255, 255, 255, 0.15);
    z-index: 40;
    display: flex;
    flex-direction: column;
    box-shadow: -6px 0 25px rgba(0,0,0,0.5);
    color: #f8fafc;
    font-family: system-ui, sans-serif;
  `;function k(){O.innerHTML=``;let e=document.createElement(`div`);e.style.cssText=`padding: 14px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.12); display: flex; justify-content: space-between; align-items: center;`,e.innerHTML=`
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 1.2rem;">🔬</span>
        <div>
          <h3 style="margin: 0; font-size: 0.95rem; font-weight: 800; color: #f8fafc;">
            Reactive Invariant Lab
          </h3>
          <span style="font-size: 0.7rem; color: #38bdf8; font-weight: 700;">
            Direct Variable Manipulation
          </span>
        </div>
      </div>
    `;let A=document.createElement(`button`);A.type=`button`,A.style.cssText=`background: none; border: none; color: #94a3b8; font-size: 1.1rem; cursor: pointer; padding: 4px;`,A.textContent=`✕`,A.onclick=t,e.appendChild(A),O.appendChild(e);let j=document.createElement(`div`);j.style.cssText=`display: flex; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.2);`,[{id:`preset`,label:`🔬 Scene Parameters`,color:`#38bdf8`},{id:`verlet`,label:`🪢 Verlet Springs`,color:`#c084fc`},{id:`kinetic-gas`,label:`🌡️ Gas Laws`,color:`#f87171`},{id:`calculus`,label:`📐 Calculus (dy/dx)`,color:`#38bdf8`}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`;let n=E===e.id;t.style.cssText=`
        flex: 1;
        padding: 8px 6px;
        background: ${n?`rgba(56, 189, 248, 0.15)`:`none`};
        border: none;
        border-bottom: ${n?`2px solid ${e.color}`:`2px solid transparent`};
        color: ${n?e.color:`#94a3b8`};
        font-size: 0.72rem;
        font-weight: 700;
        cursor: pointer;
      `,t.textContent=e.label,t.onclick=()=>{E=e.id,k()},j.appendChild(t)}),O.appendChild(j);let M=document.createElement(`div`);if(M.style.cssText=`flex: 1; overflow-y: auto; padding: 16px;`,E===`calculus`){let e=document.createElement(`div`),t=document.createElement(`div`);t.style.cssText=`background: rgba(56, 189, 248, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(56, 189, 248, 0.3);`,t.innerHTML=`
        <div style="font-size: 0.76rem; color: #7dd3fc; font-weight: 700; text-transform: uppercase;">
          Differentiation & Integration:
        </div>
        <div style="font-size: 1.05rem; font-weight: 900; color: #38bdf8; margin: 2px 0;">
          dy/dx = lim(&Delta;y/&Delta;x) &bull; &int; f(x) dx
        </div>
        <div style="font-size: 0.72rem; color: #cbd5e1;">
          Instantaneous tangent gradients, stationary turning points, and continuous Riemann area integration.
        </div>
      `,e.appendChild(t);let n=document.createElement(`div`);n.style.cssText=`margin-bottom: 14px;`,n.innerHTML=`<div style="font-size: 0.78rem; font-weight: 700; margin-bottom: 6px; color: #cbd5e1;">Function Curve Presets:</div>`;let r=document.createElement(`div`);r.style.cssText=`display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px;`,Ye.forEach(e=>{let t=document.createElement(`button`);t.type=`button`;let n=S===e.id;t.style.cssText=`
          padding: 8px;
          background: ${n?`rgba(56, 189, 248, 0.25)`:`rgba(255,255,255,0.06)`};
          border: ${n?`1px solid #38bdf8`:`1px solid rgba(255,255,255,0.1)`};
          border-radius: 6px;
          color: ${n?`#f8fafc`:`#94a3b8`};
          text-align: left;
          cursor: pointer;
        `,t.innerHTML=`
          <div style="font-size: 0.76rem; font-weight: 800;">${e.name}</div>
          <div style="font-size: 0.64rem; color: #38bdf8; font-family: monospace;">${e.latex}</div>
        `,t.onclick=()=>{S=e.id,C=e.defaultX0,w=e.defaultA,T=e.defaultB,D(`calcPreset`,e.id),k()},r.appendChild(t)}),n.appendChild(r),e.appendChild(n);let i=document.createElement(`div`);i.style.cssText=`margin-bottom: 14px;`,i.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Tangent Probe (x₀):</span>
          <span style="color: #f43f5e;">x₀ = ${C.toFixed(2)}</span>
        </div>
      `;let a=document.createElement(`input`);a.type=`range`,a.min=`-4.0`,a.max=`4.0`,a.step=`0.1`,a.value=String(C),a.style.cssText=`width: 100%; accent-color: #f43f5e;`,a.oninput=e=>{C=Number(e.target.value),D(`calcX0`,C),k()},i.appendChild(a),e.appendChild(i);let o=document.createElement(`div`);o.style.cssText=`margin-bottom: 14px; background: rgba(0,0,0,0.2); padding: 10px; border-radius: 8px; border: 1px solid rgba(34, 197, 94, 0.2);`,o.innerHTML=`
        <div style="font-size: 0.78rem; font-weight: 800; color: #86efac; margin-bottom: 6px;">
          Integral Boundaries [a, b]:
        </div>
        <div style="margin-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.74rem; color: #cbd5e1;">
            <span>Lower Limit (a):</span>
            <span style="color: #86efac; font-weight: 700;">a = ${w.toFixed(1)}</span>
          </div>
        </div>
      `;let s=document.createElement(`input`);s.type=`range`,s.min=`-4.0`,s.max=String(T-.1),s.step=`0.1`,s.value=String(w),s.style.cssText=`width: 100%; accent-color: #22c55e; margin-bottom: 8px;`,s.oninput=e=>{w=Number(e.target.value),D(`calcA`,w),k()},o.appendChild(s);let c=document.createElement(`div`);c.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.74rem; color: #cbd5e1;">
          <span>Upper Limit (b):</span>
          <span style="color: #86efac; font-weight: 700;">b = ${T.toFixed(1)}</span>
        </div>
      `,o.appendChild(c);let l=document.createElement(`input`);l.type=`range`,l.min=String(w+.1),l.max=`4.0`,l.step=`0.1`,l.value=String(T),l.style.cssText=`width: 100%; accent-color: #22c55e;`,l.oninput=e=>{T=Number(e.target.value),D(`calcB`,T),k()},o.appendChild(l),e.appendChild(o);let u=Ye.find(e=>e.id===S)||Ye[0],d=new Je,f=d.calculateTangent(u.fn,C),p=f.y0,m=f.slope,h=d.calculateDefiniteIntegral(u.fn,w,T).area,g=document.createElement(`div`);g.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,g.innerHTML=`
        <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
          CALCULUS TELEMETRY:
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
          <div style="background: rgba(244, 63, 94, 0.1); padding: 8px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #f43f5e;">Instant Slope dy/dx</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: #f8fafc;">${m.toFixed(2)}</div>
            <div style="font-size: 0.65rem; color: #94a3b8;">at x = ${C.toFixed(2)}</div>
          </div>
          <div style="background: rgba(34, 197, 94, 0.1); padding: 8px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #4ade80;">Area &int; f(x) dx</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: #f8fafc;">${h.toFixed(2)}</div>
            <div style="font-size: 0.65rem; color: #94a3b8;">[${w.toFixed(1)}, ${T.toFixed(1)}]</div>
          </div>
        </div>
        <div style="font-size: 0.74rem; color: #cbd5e1; line-height: 1.5;">
          <div>Function Height: <strong>f(${C.toFixed(2)}) = ${p.toFixed(2)}</strong></div>
          <div>Tangent Equation: <strong style="color: #f43f5e;">y = ${m.toFixed(2)}x + ${(p-m*C).toFixed(2)}</strong></div>
        </div>
      `,e.appendChild(g),M.appendChild(e)}else if(E===`verlet`){let e=document.createElement(`div`);e.innerHTML=`
        <div style="background: rgba(168, 85, 247, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(168, 85, 247, 0.3);">
          <div style="font-size: 0.76rem; color: #d8b4fe; font-weight: 700; text-transform: uppercase;">
            Verlet Integration & Hooke's Law:
          </div>
          <div style="font-size: 1.05rem; font-weight: 900; color: #c084fc; margin: 2px 0;">
            T = 2&pi;&radic;(L / g) &bull; F = -k&Delta;x
          </div>
          <div style="font-size: 0.72rem; color: #cbd5e1;">
            Pure mathematical numerical physics: spring-mass elasticity, pendulum period invariance, and gravity fields.
          </div>
        </div>
      `;let t=document.createElement(`div`);t.style.cssText=`margin-bottom: 14px;`,t.innerHTML=`<div style="font-size: 0.78rem; font-weight: 700; margin-bottom: 6px; color: #cbd5e1;">Gravitational Acceleration (g):</div>`;let n=document.createElement(`div`);n.style.cssText=`display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; margin-bottom: 8px;`,[{label:`🌕 Moon`,g:1.62},{label:`🌍 Earth`,g:9.81},{label:`🪐 Jupiter`,g:24.79}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
          padding: 6px 4px;
          background: ${g===e.g?`rgba(168, 85, 247, 0.3)`:`rgba(255,255,255,0.06)`};
          border: ${g===e.g?`1px solid #a855f7`:`1px solid rgba(255,255,255,0.1)`};
          border-radius: 6px;
          color: ${g===e.g?`#f8fafc`:`#94a3b8`};
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
        `,t.textContent=e.label,t.onclick=()=>{g=e.g,D(`gravity`,g),k()},n.appendChild(t)}),t.appendChild(n);let r=document.createElement(`input`);r.type=`range`,r.min=`0.5`,r.max=`30`,r.step=`0.1`,r.value=String(g),r.style.cssText=`width: 100%; accent-color: #a855f7;`,r.oninput=e=>{g=Number(e.target.value),D(`gravity`,g),k()},t.appendChild(r),e.appendChild(t);let i=document.createElement(`div`);i.style.cssText=`margin-bottom: 14px;`,i.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Pendulum Length (L):</span>
          <span style="color: #38bdf8;">${h.toFixed(2)} m</span>
        </div>
      `;let a=document.createElement(`input`);a.type=`range`,a.min=`0.2`,a.max=`3.0`,a.step=`0.05`,a.value=String(h),a.style.cssText=`width: 100%; accent-color: #38bdf8;`,a.oninput=e=>{h=Number(e.target.value),D(`pendulumLength`,h),k()},i.appendChild(a),e.appendChild(i);let o=document.createElement(`div`);o.style.cssText=`margin-bottom: 14px;`,o.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Spring Constant (k):</span>
          <span style="color: #facc15;">${_} N/m</span>
        </div>
      `;let s=document.createElement(`input`);s.type=`range`,s.min=`5`,s.max=`100`,s.step=`1`,s.value=String(_),s.style.cssText=`width: 100%; accent-color: #facc15;`,s.oninput=e=>{_=Number(e.target.value),D(`springK`,_),k()},o.appendChild(s),e.appendChild(o);let c=document.createElement(`div`);c.style.cssText=`margin-bottom: 16px;`,c.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Oscillator Mass (m):</span>
          <span style="color: #34d399;">${v.toFixed(2)} kg</span>
        </div>
      `;let l=document.createElement(`input`);l.type=`range`,l.min=`0.1`,l.max=`5.0`,l.step=`0.1`,l.value=String(v),l.style.cssText=`width: 100%; accent-color: #34d399;`,l.oninput=e=>{v=Number(e.target.value),D(`massM`,v),k()},c.appendChild(l),e.appendChild(c);let u=2*Math.PI*Math.sqrt(h/g),d=1/(2*Math.PI*Math.sqrt(v/_)),f=document.createElement(`div`);f.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,f.innerHTML=`
        <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
          VERLET HARMONIC TELEMETRY:
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
          <div style="background: rgba(56, 189, 248, 0.1); padding: 6px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #38bdf8;">Pendulum Period (T)</div>
            <div style="font-size: 1.05rem; font-weight: 900; color: #f8fafc;">${u.toFixed(2)} s</div>
          </div>
          <div style="background: rgba(250, 204, 21, 0.1); padding: 6px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #facc15;">Spring Frequency</div>
            <div style="font-size: 1.05rem; font-weight: 900; color: #f8fafc;">${d.toFixed(2)} Hz</div>
          </div>
        </div>
        <div style="font-size: 0.74rem; color: #cbd5e1; line-height: 1.5; margin-bottom: 10px;">
          <div>Oscillator Restoring Force: <strong style="color: #facc15;">${(_*.15).toFixed(1)} N</strong> (at 15cm displacement)</div>
          <div>Potential Energy: <strong style="color: #34d399;">${(.5*_*.15*.15).toFixed(2)} J</strong></div>
        </div>
      `,e.appendChild(f),M.appendChild(e)}else if(E===`kinetic-gas`){let e=document.createElement(`div`);e.innerHTML=`
        <div style="background: rgba(239, 68, 68, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(239, 68, 68, 0.3);">
          <div style="font-size: 0.76rem; color: #fca5a5; font-weight: 700; text-transform: uppercase;">
            Ideal Gas Law & Phase Dynamics:
          </div>
          <div style="font-size: 1.1rem; font-weight: 900; color: #f87171; margin: 2px 0;">
            PV = nRT &bull; E_k = 3/2 k_B T
          </div>
          <div style="font-size: 0.72rem; color: #cbd5e1;">
            Direct kinetic molecular theory: particle collision frequency, chamber volume, temperature and phase change.
          </div>
        </div>
      `;let t=document.createElement(`div`);t.style.cssText=`margin-bottom: 14px;`,t.innerHTML=`<div style="font-size: 0.78rem; font-weight: 700; margin-bottom: 6px; color: #cbd5e1;">Phase of Matter:</div>`;let n=document.createElement(`div`);n.style.cssText=`display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px;`,[{id:`solid`,label:`🧊 Solid Lattice`,desc:`Rigid bonds & vibration`},{id:`liquid`,label:`💧 Liquid Flow`,desc:`Loose glide & shear`},{id:`gas`,label:`💨 Kinetic Gas`,desc:`Elastic collisions`},{id:`brownian`,label:`🔬 Brownian Motion`,desc:`Heavy pollen impact`}].forEach(e=>{let t=document.createElement(`button`);t.type=`button`;let r=x===e.id;t.style.cssText=`
          padding: 8px;
          background: ${r?`rgba(239, 68, 68, 0.3)`:`rgba(255,255,255,0.06)`};
          border: ${r?`1px solid #ef4444`:`1px solid rgba(255,255,255,0.1)`};
          border-radius: 6px;
          color: ${r?`#f8fafc`:`#94a3b8`};
          text-align: left;
          cursor: pointer;
        `,t.innerHTML=`
          <div style="font-size: 0.76rem; font-weight: 800;">${e.label}</div>
          <div style="font-size: 0.64rem; color: #94a3b8;">${e.desc}</div>
        `,t.onclick=()=>{x=e.id;let t=300;e.id===`solid`?t=80:e.id===`liquid`?t=220:e.id===`gas`&&(t=300),y=t,D(`state`,e.id),D(`temp`,t),k()},n.appendChild(t)}),t.appendChild(n),e.appendChild(t);let r=document.createElement(`div`);r.style.cssText=`margin-bottom: 14px;`,r.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Chamber Volume (V):</span>
          <span style="color: #38bdf8;">${Math.round(b*100)}%</span>
        </div>
      `;let i=document.createElement(`input`);i.type=`range`,i.min=`0.25`,i.max=`1.0`,i.step=`0.05`,i.value=String(b),i.style.cssText=`width: 100%; accent-color: #38bdf8;`,i.oninput=e=>{b=Number(e.target.value),D(`volume`,b),k()},r.appendChild(i),e.appendChild(r);let a=document.createElement(`div`);a.style.cssText=`margin-bottom: 14px;`,a.innerHTML=`
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
          <span>Temperature (T):</span>
          <span style="color: #f87171;">${y} K (${(y-273.15).toFixed(0)}°C)</span>
        </div>
      `;let o=document.createElement(`input`);o.type=`range`,o.min=`50`,o.max=`800`,o.step=`10`,o.value=String(y),o.style.cssText=`width: 100%; accent-color: #ef4444;`,o.oninput=e=>{y=Number(e.target.value),D(`temp`,y),x=y<=140?`solid`:y<=273?`liquid`:`gas`,D(`state`,x),k()},a.appendChild(o),e.appendChild(a);let s=y/300*101.3/Math.max(.25,b),c=Math.round(Math.sqrt(24.942*y/.028)),l=Math.round(c/500*50*(1/b)*9.6),u=(s*b).toFixed(1),d=document.createElement(`div`);d.style.cssText=`background: rgba(0,0,0,0.3); padding: 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);`,d.innerHTML=`
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="font-size: 0.74rem; color: #94a3b8; font-weight: 800;">THERMAL TELEMETRY:</span>
          <span style="font-size: 0.74rem; color: #22c55e; font-weight: 900;">Boyle's P&times;V = ${u}</span>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
          <div style="background: rgba(56, 189, 248, 0.1); padding: 8px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #38bdf8;">Measured Pressure</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: #f8fafc;">${s.toFixed(1)} kPa</div>
          </div>
          <div style="background: rgba(234, 179, 8, 0.1); padding: 8px; border-radius: 6px; text-align: center;">
            <div style="font-size: 0.65rem; color: #facc15;">Thermal Speed (v_rms)</div>
            <div style="font-size: 1.15rem; font-weight: 900; color: #f8fafc;">${c} m/s</div>
          </div>
        </div>
        <div style="font-size: 0.74rem; color: #cbd5e1; line-height: 1.5;">
          <div>Wall Impulses: <strong style="color: #38bdf8;">${l} collisions/sec</strong></div>
          <div>Molar Kinetic Energy: <strong style="color: #facc15;">${(12.471*y).toFixed(0)} J/mol</strong></div>
        </div>
      `,e.appendChild(d),M.appendChild(e)}else{let e=document.createElement(`div`);if(n===`pythagoras`){let t=r*r,n=i*i,a=t+n,o=Math.sqrt(a),s=Number.isInteger(o),c=(Math.atan(i/r)*(180/Math.PI)).toFixed(1);e.innerHTML=`
          <div style="background: rgba(59, 130, 246, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(59, 130, 246, 0.3);">
            <div style="font-size: 0.76rem; color: #93c5fd; font-weight: 700; text-transform: uppercase;">
              Mathematical Invariant:
            </div>
            <div style="font-size: 1.1rem; font-weight: 900; color: #60a5fa; margin: 2px 0;">
              a² + b² = c²
            </div>
            <div style="font-size: 0.72rem; color: #cbd5e1;">
              The sum of the geometric square areas on the two legs always equals the square area on the hypotenuse.
            </div>
          </div>
        `;let l=document.createElement(`div`);l.style.cssText=`margin-bottom: 14px;`,l.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Leg a (Base):</span>
            <span style="color: #38bdf8;">${r} units</span>
          </div>
        `;let u=document.createElement(`input`);u.type=`range`,u.min=`1`,u.max=`10`,u.value=String(r),u.style.cssText=`width: 100%; accent-color: #38bdf8;`,u.oninput=e=>{r=Number(e.target.value),D(`sideA`,r),k()},l.appendChild(u),e.appendChild(l);let d=document.createElement(`div`);d.style.cssText=`margin-bottom: 16px;`,d.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Leg b (Height):</span>
            <span style="color: #f59e0b;">${i} units</span>
          </div>
        `;let f=document.createElement(`input`);f.type=`range`,f.min=`1`,f.max=`10`,f.value=String(i),f.style.cssText=`width: 100%; accent-color: #f59e0b;`,f.oninput=e=>{i=Number(e.target.value),D(`sideB`,i),k()},d.appendChild(f),e.appendChild(d);let p=document.createElement(`div`);p.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,p.innerHTML=`
          <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
            LIVE GEOMETRIC PROOF:
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; text-align: center; margin-bottom: 10px;">
            <div style="background: rgba(56, 189, 248, 0.1); padding: 6px; border-radius: 6px;">
              <div style="font-size: 0.65rem; color: #38bdf8;">Area a²</div>
              <div style="font-size: 1rem; font-weight: 900; color: #f8fafc;">${t}</div>
            </div>
            <div style="background: rgba(245, 158, 11, 0.1); padding: 6px; border-radius: 6px;">
              <div style="font-size: 0.65rem; color: #f59e0b;">Area b²</div>
              <div style="font-size: 1rem; font-weight: 900; color: #f8fafc;">${n}</div>
            </div>
            <div style="background: rgba(74, 222, 128, 0.1); padding: 6px; border-radius: 6px;">
              <div style="font-size: 0.65rem; color: #4ade80;">Area c²</div>
              <div style="font-size: 1rem; font-weight: 900; color: #f8fafc;">${a}</div>
            </div>
          </div>
          <div style="font-size: 0.84rem; font-weight: 700; color: #e2e8f0; margin-bottom: 6px;">
            Hypotenuse c = <strong style="color: #4ade80;">${o.toFixed(2)}</strong> units
          </div>
          <div style="font-size: 0.78rem; color: #94a3b8;">
            Angle &theta; = <strong>${c}&deg;</strong>
          </div>
          ${s?`
            <div style="margin-top: 8px; padding: 4px 8px; border-radius: 4px; background: rgba(34, 197, 94, 0.2); color: #4ade80; font-size: 0.72rem; font-weight: 800; text-align: center;">
              ⭐ Exact Pythagorean Integer Triple! (${r}, ${i}, ${o})
            </div>
          `:``}
        `,e.appendChild(p)}else if(n===`bodmas`){let t=o*s,n=a+t,r=(a+o)*s;e.innerHTML=`
          <div style="background: rgba(168, 85, 247, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(168, 85, 247, 0.3);">
            <div style="font-size: 0.76rem; color: #c084fc; font-weight: 700; text-transform: uppercase;">
              Order of Operations Invariant:
            </div>
            <div style="font-size: 1.1rem; font-weight: 900; color: #d8b4fe; margin: 2px 0;">
              A + (B &times; C)
            </div>
            <div style="font-size: 0.72rem; color: #cbd5e1;">
              Multiplication creates a locked 2D area before loose additive units can be combined.
            </div>
          </div>
        `,[{label:`A (Loose Units)`,val:a,min:1,max:20,color:`#38bdf8`,set:e=>{a=e}},{label:`B (Row Factor)`,val:o,min:1,max:12,color:`#f59e0b`,set:e=>{o=e}},{label:`C (Column Factor)`,val:s,min:1,max:12,color:`#4ade80`,set:e=>{s=e}}].forEach(t=>{let n=document.createElement(`div`);n.style.cssText=`margin-bottom: 12px;`,n.innerHTML=`
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
              <span>${t.label}:</span>
              <span style="color: ${t.color};">${t.val}</span>
            </div>
          `;let r=document.createElement(`input`);r.type=`range`,r.min=String(t.min),r.max=String(t.max),r.value=String(t.val),r.style.cssText=`width: 100%; accent-color: ${t.color};`,r.oninput=e=>{t.set(Number(e.target.value)),k()},n.appendChild(r),e.appendChild(n)});let i=document.createElement(`div`);i.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,i.innerHTML=`
          <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
            EVALUATION TRACE:
          </div>
          <div style="font-size: 0.82rem; margin-bottom: 4px; color: #cbd5e1;">
            1. Evaluate Forcefield Clamp: <strong>${o} &times; ${s} = <span style="color: #facc15;">${t}</span></strong>
          </div>
          <div style="font-size: 0.82rem; margin-bottom: 8px; color: #cbd5e1;">
            2. Add Loose Units: <strong>${a} + ${t} = <span style="color: #4ade80; font-size: 0.95rem;">${n}</span></strong>
          </div>
          <div style="padding: 8px; border-radius: 6px; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3);">
            <div style="font-size: 0.7rem; color: #f87171; font-weight: 800;">⚠️ VIOLATING BODMAS (LEFT-TO-RIGHT ERROR):</div>
            <div style="font-size: 0.78rem; color: #fca5a5;">
              (${a} + ${o}) &times; ${s} = <strong>${r}</strong> (Error: difference of ${Math.abs(r-n)})
            </div>
          </div>
        `,e.appendChild(i)}else if(n===`photosynthesis`){let t=Math.min(100,Math.round(l/1e3*100)),n=Math.min(c,t,u),r=`Sunlight Photon Energy`;n===t&&(r=`Carbon Dioxide Supply`),n===u&&(r=`Water Transpiration`);let i=(n/100*45).toFixed(1),a=(n/100*120).toFixed(0);e.innerHTML=`
          <div style="background: rgba(34, 197, 94, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(34, 197, 94, 0.3);">
            <div style="font-size: 0.76rem; color: #86efac; font-weight: 700; text-transform: uppercase;">
              Biochemical Rate Limiter:
            </div>
            <div style="font-size: 1.1rem; font-weight: 900; color: #4ade80; margin: 2px 0;">
              6 CO₂ + 6 H₂O &rarr; C₆H₁₂O₆ + 6 O₂
            </div>
            <div style="font-size: 0.72rem; color: #cbd5e1;">
              Liebig’s Law of the Minimum: The reaction rate is strictly governed by the scarcest reactant.
            </div>
          </div>
        `,[{label:`☀️ Sunlight Photon Flux`,val:`${c}%`,min:0,max:100,step:1,cur:c,color:`#facc15`,set:e=>{c=e}},{label:`💨 CO₂ Concentration`,val:`${l} ppm`,min:200,max:1200,step:10,cur:l,color:`#38bdf8`,set:e=>{l=e}},{label:`💧 Soil H₂O Transpiration`,val:`${u}%`,min:0,max:100,step:1,cur:u,color:`#60a5fa`,set:e=>{u=e}}].forEach(t=>{let n=document.createElement(`div`);n.style.cssText=`margin-bottom: 12px;`,n.innerHTML=`
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
              <span>${t.label}:</span>
              <span style="color: ${t.color};">${t.val}</span>
            </div>
          `;let r=document.createElement(`input`);r.type=`range`,r.min=String(t.min),r.max=String(t.max),r.step=String(t.step),r.value=String(t.cur),r.style.cssText=`width: 100%; accent-color: ${t.color};`,r.oninput=e=>{t.set(Number(e.target.value)),k()},n.appendChild(r),e.appendChild(n)});let o=document.createElement(`div`);o.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,o.innerHTML=`
          <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
            CELLULAR SYNTHESIS OUTPUT:
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
            <div style="background: rgba(34, 197, 94, 0.15); padding: 8px; border-radius: 6px; text-align: center;">
              <div style="font-size: 0.65rem; color: #86efac;">Glucose (C₆H₁₂O₆)</div>
              <div style="font-size: 1.1rem; font-weight: 900; color: #f8fafc;">${i} g/hr</div>
            </div>
            <div style="background: rgba(56, 189, 248, 0.15); padding: 8px; border-radius: 6px; text-align: center;">
              <div style="font-size: 0.65rem; color: #7dd3fc;">Oxygen (O₂)</div>
              <div style="font-size: 1.1rem; font-weight: 900; color: #f8fafc;">${a} mL/min</div>
            </div>
          </div>
          <div style="font-size: 0.78rem; color: #f59e0b; font-weight: 700;">
            🛑 Current Limiting Reagent: <strong>${r}</strong>
          </div>
        `,e.appendChild(o)}else if(n===`electric-circuits`){let t=p/m,n=p*t,r=t>6;e.innerHTML=`
          <div style="background: rgba(234, 179, 8, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(234, 179, 8, 0.3);">
            <div style="font-size: 0.76rem; color: #fde047; font-weight: 700; text-transform: uppercase;">
              Ohm's Law Invariant:
            </div>
            <div style="font-size: 1.1rem; font-weight: 900; color: #facc15; margin: 2px 0;">
              Current I = Voltage (V) &divide; Resistance (R)
            </div>
            <div style="font-size: 0.72rem; color: #cbd5e1;">
              Electrical pressure drives electron flow; circuit resistance dissipates energy into heat and light.
            </div>
          </div>
        `;let i=document.createElement(`div`);i.style.cssText=`margin-bottom: 12px;`,i.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Battery Voltage (V):</span>
            <span style="color: #38bdf8;">${p} Volts</span>
          </div>
        `;let a=document.createElement(`input`);a.type=`range`,a.min=`1.5`,a.max=`24`,a.step=`0.5`,a.value=String(p),a.style.cssText=`width: 100%; accent-color: #38bdf8;`,a.oninput=e=>{p=Number(e.target.value),D(`voltage`,p),k()},i.appendChild(a),e.appendChild(i);let o=document.createElement(`div`);o.style.cssText=`margin-bottom: 14px;`,o.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Resistor (R):</span>
            <span style="color: #f59e0b;">${m} &Omega;</span>
          </div>
        `;let s=document.createElement(`input`);s.type=`range`,s.min=`1`,s.max=`20`,s.step=`0.5`,s.value=String(m),s.style.cssText=`width: 100%; accent-color: #f59e0b;`,s.oninput=e=>{m=Number(e.target.value),D(`resistance`,m),k()},o.appendChild(s),e.appendChild(o);let c=document.createElement(`div`);c.style.cssText=`margin-bottom: 14px; display: flex; gap: 8px;`;let l=document.createElement(`button`);l.type=`button`,l.style.cssText=`flex: 1; padding: 5px 8px; background: rgba(34, 197, 94, 0.2); border: 1px solid #22c55e; border-radius: 6px; color: #4ade80; font-size: 0.75rem; font-weight: 700; cursor: pointer;`,l.textContent=`⚡ Close Switch`,l.onclick=()=>D(`switchClosed`,!0);let u=document.createElement(`button`);u.type=`button`,u.style.cssText=`flex: 1; padding: 5px 8px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; border-radius: 6px; color: #f87171; font-size: 0.75rem; font-weight: 700; cursor: pointer;`,u.textContent=`⏹ Open Switch`,u.onclick=()=>D(`switchClosed`,!1),c.appendChild(l),c.appendChild(u),e.appendChild(c);let d=document.createElement(`div`);d.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,d.innerHTML=`
          <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 8px;">
            CIRCUIT TELEMETRY:
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
            <div style="background: rgba(56, 189, 248, 0.1); padding: 6px; border-radius: 6px; text-align: center;">
              <div style="font-size: 0.65rem; color: #38bdf8;">Current (I)</div>
              <div style="font-size: 1.1rem; font-weight: 900; color: #f8fafc;">${t.toFixed(2)} A</div>
            </div>
            <div style="background: rgba(234, 179, 8, 0.1); padding: 6px; border-radius: 6px; text-align: center;">
              <div style="font-size: 0.65rem; color: #facc15;">Power (P)</div>
              <div style="font-size: 1.1rem; font-weight: 900; color: #f8fafc;">${n.toFixed(1)} W</div>
            </div>
          </div>
          <div style="font-size: 0.76rem; color: #cbd5e1; line-height: 1.5; margin-bottom: 8px;">
            <div>Electron Drift Velocity: <strong style="color: #38bdf8;">${(t*.4).toFixed(2)} mm/s</strong></div>
            <div>Filament Dissipation: <strong style="color: #facc15;">${n.toFixed(0)} Joules/sec</strong></div>
          </div>
          ${r?`
            <div style="padding: 6px 8px; border-radius: 4px; background: rgba(239, 68, 68, 0.2); color: #fca5a5; font-size: 0.72rem; font-weight: 800; text-align: center;">
              ⚡ Warning: Current exceeds 6A safety threshold! Increase resistance.
            </div>
          `:``}
        `,e.appendChild(d)}else if(n===`times-tables`){let t=d*f;e.innerHTML=`
          <div style="background: rgba(234, 179, 8, 0.15); padding: 10px; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(234, 179, 8, 0.3);">
            <div style="font-size: 0.76rem; color: #fde047; font-weight: 700; text-transform: uppercase;">
              Standard School Times Table (1× to 12×):
            </div>
            <div style="font-size: 1.1rem; font-weight: 900; color: #facc15; margin: 2px 0;">
              ${d} &times; ${f} = ${t}
            </div>
            <div style="font-size: 0.72rem; color: #cbd5e1;">
              Standard UK curriculum 1 to 12 multiplication facts, commutative laws, and 12&times;12 grid.
            </div>
          </div>
        `;let n=document.createElement(`div`);n.style.cssText=`margin-bottom: 14px;`,n.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Times Table:</span>
            <span style="color: #38bdf8;">${d}&times;</span>
          </div>
        `;let r=document.createElement(`input`);r.type=`range`,r.min=`1`,r.max=`12`,r.value=String(d),r.style.cssText=`width: 100%; accent-color: #38bdf8;`,r.oninput=e=>{d=Number(e.target.value),D(`table`,d),k()},n.appendChild(r);let i=document.createElement(`div`);i.style.cssText=`display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px;`,[1,2,3,4,5,6,7,8,9,10,11,12].forEach(e=>{let t=document.createElement(`button`);t.type=`button`,t.style.cssText=`
            padding: 3px 7px;
            border-radius: 5px;
            font-size: 0.72rem;
            font-weight: 800;
            border: ${d===e?`1px solid #10b981`:`1px solid #334155`};
            background: ${d===e?`#059669`:`#1e293b`};
            color: ${d===e?`#ffffff`:`#cbd5e1`};
            cursor: pointer;
          `,t.textContent=`${e}×`,t.onclick=()=>{d=e,D(`table`,e),k()},i.appendChild(t)}),n.appendChild(i),e.appendChild(n);let a=document.createElement(`div`);a.style.cssText=`margin-bottom: 16px;`,a.innerHTML=`
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 700; margin-bottom: 4px;">
            <span>Multiplier (1 to 12):</span>
            <span style="color: #4ade80;">&times;${f}</span>
          </div>
        `;let o=document.createElement(`input`);o.type=`range`,o.min=`1`,o.max=`12`,o.value=String(f),o.style.cssText=`width: 100%; accent-color: #4ade80;`,o.oninput=e=>{f=Number(e.target.value),D(`multiplier`,f),k()},a.appendChild(o),e.appendChild(a);let s=document.createElement(`div`);s.style.cssText=`background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 12px;`,s.innerHTML=`
          <div style="font-size: 0.75rem; font-weight: 800; color: #94a3b8; margin-bottom: 6px;">
            MULTIPLICATION PROPERTIES:
          </div>
          <div style="font-size: 0.95rem; font-weight: 900; color: #f8fafc; margin-bottom: 6px;">
            ${d} &times; ${f} = <span style="color: #facc15;">${t}</span>
          </div>
          <div style="font-size: 0.76rem; color: #94a3b8; margin-bottom: 6px;">
            Commutative Law: ${d} &times; ${f} = ${f} &times; ${d} = ${t}
          </div>
          <div style="font-size: 0.76rem; color: #cbd5e1; background: rgba(255,255,255,0.06); padding: 6px 8px; border-radius: 6px;">
            Inverse Division: ${t} &divide; ${d} = ${f} &bull; ${t} &divide; ${f} = ${d}
          </div>
        `,e.appendChild(s)}else e.innerHTML=`
          <div style="text-align: center; padding: 2rem 1rem; color: #94a3b8;">
            <span style="font-size: 2rem; display: block; margin-bottom: 8px;">🔬</span>
            <h4 style="margin: 0 0 6px 0; color: #f8fafc; font-size: 0.95rem;">General AST Telemetry Active</h4>
            <p style="margin: 0; font-size: 0.78rem; line-height: 1.5;">
              This scene runs on declarative S-expression keyframes with real-time coordinate physics. Switch to Pythagoras, BODMAS, Photosynthesis, or Velocity to engage reactive mathematical parameter sliders!
            </p>
          </div>
        `;M.appendChild(e)}O.appendChild(M);let N=document.createElement(`div`);N.style.cssText=`padding: 12px 16px; border-top: 1px solid rgba(255,255,255,0.12); font-size: 0.72rem; color: #64748b; text-align: center;`,N.textContent=`⚡ 100% Client-Side Invariant Calculator • Zero Server Latency`,O.appendChild(N)}return k(),O}var Ze=`epp_last_telemetry_dossier`,Qe=`(:scene :id "hooke-spring-bench" :title "Hooke's Law Oscillator" :stage "KS4 PHYSICS" :type "Sim" :duration 12.0
  (:physics :substeps 4 :restitution 0.85 :friction 0.04)
  (:vars
    ((:var :name "k" :label "Spring k (N/m)" :val 24 :min 5 :max 80 :step 1)
     (:var :name "mass" :label "Mass (kg)" :val 2.0 :min 0.5 :max 10 :step 0.5)
     (:var :name "disp" :label "Displacement (m)" :val 0.45 :min -1.0 :max 1.0 :step 0.05)))
  (:computed
    ((:val :name "epElastic" :expr "0.5 * vars.k * vars.disp * vars.disp")
     (:val :name "omega" :expr "Math.sqrt(vars.k / Math.max(0.1, vars.mass))")))
  (:spring :target "#mass-bob" :stiffness "vars.k" :damping 0.15 :rest-length 120)
  (:bindings
    ((:bind :target "#spring-coil" :attr "y2" :expr "180 + vars.disp * 90")
     (:bind :target "#mass-bob" :attr "transform" :expr "'translate(0,' + (vars.disp * 90).toFixed(2) + ')'")))
  (:scope :target "#osc-scope" :x-expr "t" :y-expr "vars.disp" :samples 120 :x-range (0 12) :y-range (-1 1) :plot (40 280 320 110))
  (:ledger :id "energy-ledger" :target "#energy-ledger" :x 40 :y 410 :width 320 :height 18 :unit "J" :max "40"
    :terms ((:label "Elastic PE" :expr "computed.epElastic" :color "#38bdf8")))
  (:interactive
    ((:checkpoint :t 0.5 :title "Target Elastic Energy" :pass-expr "Math.abs(computed.epElastic - 12.0) < 1.5" :hold-duration 0.8
      :prompt "Adjust k and displacement until Elastic PE holds near 12.0 J."
      :options ("Tune k and x" "Double mass" "Freeze clock" "Remove spring") :answer 0 :explanation "E = 0.5 * k * x^2."))))`,$e={schemaVersion:`1.0.0`,sceneMetadata:{id:`hooke-spring-bench`,title:`Hooke's Law Oscillator`,stage:`KS4 PHYSICS`,type:`Sim`,durationSeconds:12},physicsConfiguration:{substeps:4,restitution:.85,friction:.04},variables:[{name:`k`,label:`Spring k (N/m)`,defaultValue:24,minimum:5,maximum:80,step:1},{name:`mass`,label:`Mass (kg)`,defaultValue:2,minimum:.5,maximum:10,step:.5},{name:`disp`,label:`Displacement (m)`,defaultValue:.45,minimum:-1,maximum:1,step:.05}],computedExpressions:[{name:`epElastic`,expression:`0.5 * vars.k * vars.disp * vars.disp`},{name:`omega`,expression:`Math.sqrt(vars.k / Math.max(0.1, vars.mass))`}],springs:[{targetSelector:`#mass-bob`,stiffnessExpression:`vars.k`,damping:.15,restLengthPx:120}],reactiveBindings:[{targetSelector:`#spring-coil`,attribute:`y2`,expression:`180 + vars.disp * 90`},{targetSelector:`#mass-bob`,attribute:`transform`,expression:`'translate(0,' + (vars.disp * 90).toFixed(2) + ')'`}],oscilloscopePlots:[{targetSelector:`#osc-scope`,xExpression:`t`,yExpression:`vars.disp`,sampleCapacity:120,xRange:[0,12],yRange:[-1,1],plotViewport:{x:40,y:280,width:320,height:110}}],conservationLedgers:[{id:`energy-ledger`,targetSelector:`#energy-ledger`,bounds:{x:40,y:410,width:320,height:18},unit:`J`,maxExpression:`40`,terms:[{label:`Elastic PE`,expression:`computed.epElastic`,color:`#38bdf8`}]}],interactiveCheckpoints:[{normalizedTime:.5,title:`Target Elastic Energy`,passExpression:`Math.abs(computed.epElastic - 12.0) < 1.5`,holdDurationSeconds:.8,prompt:`Adjust k and displacement until Elastic PE holds near 12.0 J.`,options:[`Tune k and x`,`Double mass`,`Freeze clock`,`Remove spring`],answerIndex:0,explanation:`E = 0.5 * k * x^2.`}]},et={type:`object`,properties:{sceneId:{type:`string`},title:{type:`string`},astSExpr:{type:`string`},socraticHint:{type:`string`}},required:[`sceneId`,`astSExpr`],additionalProperties:!1};function Z(){return typeof performance<`u`&&typeof performance.now==`function`?performance.now():Date.now()}function tt(e){return typeof TextEncoder<`u`?new TextEncoder().encode(e).byteLength:e.length}function nt(e){if(!e)return 0;let t=e.match(/[\(\)\{\}\[\]":,]/g)||[],n=e.match(/[a-zA-Z0-9_.\-\*\/+]+/g)||[],r=Math.round(n.length*1.15+t.length*.45);return Math.max(1,r,Math.ceil(e.length/4.1))}function Q(e){return Number(e.toFixed(2))}function rt(){if(typeof performance<`u`&&performance.memory){let e=Number(performance.memory.usedJSHeapSize||0);if(e>0)return Q(e/1048576)}return null}function it(e){return new Promise(t=>setTimeout(t,e))}var at=[60,75,90,120,144,165,240];function ot(e){if(!Number.isFinite(e)||e<=0)return 60;let t=60,n=1/0;for(let r of at){let i=Math.abs(r-e);i<n&&(n=i,t=r)}return t}async function st(e=250){return typeof requestAnimationFrame==`function`?new Promise(t=>{let n=[],r=0,i=!1,a=()=>{if(i)return;if(i=!0,r&&typeof cancelAnimationFrame==`function`)try{cancelAnimationFrame(r)}catch{}if(n.length<4){t(60);return}let e=[];for(let t=1;t<n.length;t++){let r=n[t]-n[t-1];r>1.5&&r<100&&e.push(r)}e.length<3?t(60):(e.sort((e,t)=>e-t),t(ot(1e3/e[Math.floor(e.length/2)])))},o=setTimeout(a,e+150),s=Z(),c=t=>{n.push(typeof t==`number`&&Number.isFinite(t)?t:Z()),Z()-s>=e||n.length>=90?(clearTimeout(o),a()):r=requestAnimationFrame(c)};r=requestAnimationFrame(c)}):60}function ct(){if(typeof document>`u`||typeof document.createElement!=`function`)return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1};try{let e=document.createElement(`canvas`).getContext(`webgl2`);if(!e)return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1};let t=e.getExtension(`WEBGL_debug_renderer_info`);if(t){let n=String(e.getParameter(t.UNMASKED_VENDOR_WEBGL)||``).trim()||null,r=String(e.getParameter(t.UNMASKED_RENDERER_WEBGL)||``).trim()||null;return{gpuVendor:n,gpuDescription:r,gpuDevice:r,available:!0}}let n=String(e.getParameter(e.RENDERER)||``).trim()||null;return{gpuVendor:String(e.getParameter(e.VENDOR)||``).trim()||null,gpuDescription:n,gpuDevice:n,available:!0}}catch{return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1}}}async function lt(){let e=typeof navigator<`u`?navigator:{},t=typeof e.platform==`string`&&e.platform?e.platform:null,n=null,r=null,i=null;if(e.userAgentData&&(typeof e.userAgentData.platform==`string`&&e.userAgentData.platform&&(t=e.userAgentData.platform),typeof e.userAgentData.getHighEntropyValues==`function`))try{let a=await e.userAgentData.getHighEntropyValues([`platform`,`platformVersion`,`architecture`,`bitness`]);a?.platform&&(t=String(a.platform)),a?.platformVersion&&(n=String(a.platformVersion)),a?.architecture&&(r=String(a.architecture)),a?.bitness&&(i=String(a.bitness))}catch{}let a=null,o=null,s=null,c=null,l=`unavailable`,u=null,d=null,f=!!e.gpu;if(e.gpu&&typeof e.gpu.requestAdapter==`function`)try{let t=await e.gpu.requestAdapter({powerPreference:`high-performance`});if(t){let e=t.info||null;if(!e&&typeof t.requestAdapterInfo==`function`)try{e=await t.requestAdapterInfo()}catch{}a=e?.vendor?String(e.vendor):null,o=e?.architecture?String(e.architecture):null,s=e?.device?String(e.device):null,c=e?.description?String(e.description):null;let n=Number(t.limits?.maxBufferSize||0);u=Number.isFinite(n)&&n>0?Q(n/1048576):null,d=typeof t.isFallbackAdapter==`boolean`?t.isFallbackAdapter:typeof e?.isFallbackAdapter==`boolean`?e.isFallbackAdapter:null,l=`webgpu`}}catch{}if(l===`unavailable`){let e=ct();e.available&&(a=e.gpuVendor,c=e.gpuDescription,s=e.gpuDevice,l=`webgl2-fallback`)}let p=await st(250),m=Q(1e3/p),h=typeof screen<`u`&&typeof screen.width==`number`&&typeof screen.height==`number`?`${screen.width}x${screen.height}`:null,g=typeof window<`u`&&typeof window.devicePixelRatio==`number`?Q(window.devicePixelRatio):null,_=!!e.ml;return{userAgent:String(e.userAgent||`Unknown`),osPlatform:t,osPlatformVersion:n,cpuArchitecture:r,cpuBitness:i,deviceMemoryGb:typeof e.deviceMemory==`number`?e.deviceMemory:null,hardwareConcurrency:typeof e.hardwareConcurrency==`number`?e.hardwareConcurrency:null,webgpuSupported:f,gpuVendor:a,gpuArchitecture:o,gpuDevice:s,gpuDescription:c,gpuBackend:l,gpuMaxBufferSizeMb:u,isFallbackAdapter:d,estimatedRefreshHz:p,vsyncBudgetMs:m,screenResolution:h,devicePixelRatio:g,webnnAvailable:_}}async function ut(e,t){if(!e)return null;let n=async n=>{let r=e[n];if(typeof r!=`function`)return null;try{let n=await r.call(e,t),i=Number(n);if(Number.isFinite(i)&&i>0)return Math.round(i)}catch{try{let n=await r.call(e,[{role:`user`,content:t}]),i=Number(n);if(Number.isFinite(i)&&i>0)return Math.round(i)}catch{}}return null};return await n(`measureContextUsage`)??await n(`measureInputUsage`)}async function dt(e){let t=Qe,n=JSON.stringify($e,null,2),r=tt(t),i=tt(n),a=0,o=!1;try{let e=Se(t);a=e.byteLength;let n=Ce(e);o=!!(n&&n.id===`hooke-spring-bench`)}catch{o=!1}let s=!1;try{let e=fe(t);s=!!(Array.isArray(e)&&e.length>0&&(e[0]===`:scene`||e[0]===`scene`)||e&&typeof e==`object`&&!Array.isArray(e)&&(e.tag===`:scene`||e.tag===`scene`))}catch{s=!1}let c=!1;try{let e=JSON.parse(n);c=!!(e&&e.sceneMetadata?.id===`hooke-spring-bench`)}catch{c=!1}let l=nt(t),u=nt(n),d=null,f=null;if(e)try{d=await ut(e,t),f=await ut(e,n)}catch{d=null,f=null}let p=d??l,m=f??u,h=i>0?Q((i-r)/i*100):0,g=m>0?Q((m-p)/m*100):0,_=i>0&&a>0?Q((i-a)/i*100):0;return{astLines:t.split(`
`).length,astBytes:r,jsonBytes:i,astbBytes:a,astEstimatedTokens:l,jsonEstimatedTokens:u,astMeasuredTokens:d,jsonMeasuredTokens:f,astVsJsonByteSavingsPct:h,astVsJsonTokenSavingsPct:g,astbVsJsonByteSavingsPct:_,astValid:s,jsonValid:c,astbValid:o}}function ft(){return typeof self<`u`&&self.LanguageModel?self.LanguageModel:typeof window<`u`&&window.LanguageModel?window.LanguageModel:null}async function pt(e){if(!e)return`unsupported`;try{if(typeof e.availability==`function`)try{let t=await e.availability({expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]});return String(t||`unavailable`)}catch{let t=await e.availability();return String(t||`unavailable`)}if(typeof e.capabilities==`function`){let t=await e.capabilities();return String(t?.available||`unavailable`)}}catch{return`unavailable`}return`unavailable`}function mt(...e){for(let t of e)if(typeof t==`number`&&Number.isFinite(t))return Math.round(t);return null}function ht(e){return e?{inputUsage:mt(e.contextUsage,e.inputUsage,e.tokensSoFar),inputQuota:mt(e.contextWindow,e.inputQuota,e.maxTokens)}:{inputUsage:null,inputQuota:null}}function gt(e){let{hardwareProfile:t,promptApiStatus:n,contentionPhases:r,contextQuotaTrace:i,compressionComparison:a,webmcpBenchmark:o}=e,{phaseABaseline:s,phaseBConcurrent:c,phaseCRecovery:l,deltas:u}=r,d=t.estimatedRefreshHz??60,f=r.vsyncBudgetMs??t.vsyncBudgetMs??Q(1e3/d),p=r.severeDropThresholdMs??Q(f*1.15),m=[t.gpuVendor,t.gpuDevice,t.gpuArchitecture,t.gpuDescription].filter(Boolean),h=m.length>0?m.join(` / `):`Unavailable`,g=e=>`${e.rawVsyncOverruns??e.framesOver16_67ms??0} (${e.rawVsyncOverrunPct??e.overBudgetPct??0}%)`,_=e=>`${e.severeFrameDrops??0} (${e.severeFrameDropPct??0}%)`,v=o.clampingTrace?` (${o.clampingTrace.bounds.min===null?`unbounded`:`[${o.clampingTrace.bounds.min}, ${o.clampingTrace.bounds.max}]`}; unclamped \`${o.clampingTrace.unclampedInput}\` -> clamped \`${o.clampingTrace.clampedOutput}\`)`:``;return[`# Chrome Built-in AI & WebMCP Field Telemetry Dossier`,``,`- **Generated**: \`${e.generatedAtIso}\``,`- **Active Cartridge**: \`${e.sceneId}\``,`- **Active AI Tier**: \`${n.activeTier}\` (Prompt API availability: \`${n.availability}\`)`,``,`## 1. Hardware & Memory Profile`,`| Metric | Measured Value |`,`|---|---|`,`| User Agent | \`${t.userAgent.replace(/\|/g,`/`)}\` |`,`| OS Platform | ${t.osPlatform?`\`${t.osPlatform}${t.osPlatformVersion?` ${t.osPlatformVersion}`:``}\``:`Not exposed`} |`,`| CPU Architecture | ${t.cpuArchitecture?`\`${t.cpuArchitecture}${t.cpuBitness?` (${t.cpuBitness}-bit)`:``}\``:`Not exposed`} |`,`| \`navigator.deviceMemory\` | ${t.deviceMemoryGb===null?`Not exposed`:`${t.deviceMemoryGb} GB`} |`,`| \`navigator.hardwareConcurrency\` | ${t.hardwareConcurrency===null?`Not exposed`:`${t.hardwareConcurrency} threads`} |`,`| GPU Adapter (\`${t.gpuBackend||(t.webgpuSupported?`webgpu`:`unavailable`)}\`) | \`${h.replace(/\|/g,`/`)}\`${t.gpuMaxBufferSizeMb!==null&&t.gpuMaxBufferSizeMb!==void 0?` (maxBuffer: ${t.gpuMaxBufferSizeMb} MB, fallbackAdapter: ${t.isFallbackAdapter??`N/A`})`:``} |`,`| Display & Vsync Budget | ${t.screenResolution||`Unknown`} @ ${t.devicePixelRatio??1}x DPR · ~${d} Hz (${f} ms frame budget; severe > ${p} ms) |`,`| WebNN (\`navigator.ml\`) | ${t.webnnAvailable?`Present`:`Absent`} |`,`| WASM Fixed Linear Pool | ${(t.wasmPoolBytes/1024).toFixed(0)} KB (${t.wasmPages} pages, 0 dynamic allocs in loop) |`,`| JS Heap (Start -> End) | ${t.jsHeapStartMb===null?`Not exposed`:`${t.jsHeapStartMb} MB -> ${t.jsHeapEndMb} MB (Δ ${t.heapDeltaMb} MB)`} |`,`| BSL Vector Avatar Active | ${t.bslAvatarActiveDuringRun?`Yes (60 FPS procedural skeleton)`:`No`} |`,``,`## 2. Concurrent Vector Simulation + On-Device Inference Contention`,`- **Dynamic Vsync Budget**: \`${f} ms\` (~${d} Hz) · **Severe Frame Drop Threshold (>1.15× vsync)**: \`>${p} ms\``,`- **Phase A (Baseline)**: ${s.durationMs} ms of pure vector physics + BSL avatar (zero AI activity)`,`- **Phase B (Concurrent)**: ${c.durationMs} ms concurrent workload (\`${c.workloadLabel}\`)`,`- **Phase C (Recovery)**: ${l.durationMs} ms post-inference compositor & GC recovery`,``,`| Phase | Samples | Mean (ms) | p95 (ms) | p99 (ms) | Max (ms) | Raw Overruns (>${f}ms) | Severe Drops (>${p}ms) | Est. FPS | VM Compute Mean (ms) |`,`|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|`,`| Phase A (Baseline) | ${s.stats.sampleCount} | ${s.stats.meanMs} | ${s.stats.p95Ms} | ${s.stats.p99Ms} | ${s.stats.maxMs} | ${g(s.stats)} | ${_(s.stats)} | ${s.stats.estimatedFps} | ${s.stats.meanComputeMs} |`,`| Phase B (Concurrent) | ${c.stats.sampleCount} | ${c.stats.meanMs} | ${c.stats.p95Ms} | ${c.stats.p99Ms} | ${c.stats.maxMs} | ${g(c.stats)} | ${_(c.stats)} | ${c.stats.estimatedFps} | ${c.stats.meanComputeMs} |`,`| Phase C (Recovery) | ${l.stats.sampleCount} | ${l.stats.meanMs} | ${l.stats.p95Ms} | ${l.stats.p99Ms} | ${l.stats.maxMs} | ${g(l.stats)} | ${_(l.stats)} | ${l.stats.estimatedFps} | ${l.stats.meanComputeMs} |`,``,`- **Phase B Contention Deltas vs Baseline**: \`Δmean = ${u.phaseBMeanMsDelta>=0?`+`:``}${u.phaseBMeanMsDelta} ms\`, \`Δp95 = ${u.phaseBP95MsDelta>=0?`+`:``}${u.phaseBP95MsDelta} ms\`, \`Δp99 = ${u.phaseBP99MsDelta>=0?`+`:``}${u.phaseBP99MsDelta} ms\`, \`ΔrawOverruns = ${(u.phaseBRawOverrunDelta??u.phaseBOverBudgetFrameDelta)>=0?`+`:``}${u.phaseBRawOverrunDelta??u.phaseBOverBudgetFrameDelta}\`, \`ΔsevereDrops = ${(u.phaseBSevereDropDelta??0)>=0?`+`:``}${u.phaseBSevereDropDelta??0}\``,`- **Phase C Recovery Delta vs Baseline**: \`Δmean = ${u.phaseCMeanMsDelta>=0?`+`:``}${u.phaseCMeanMsDelta} ms\`, \`Δp95 = ${u.phaseCP95MsDelta>=0?`+`:``}${u.phaseCP95MsDelta} ms\``,`- **Session Clone Latency**: ${n.cloneLatencyMs===null?`N/A (Prompt API session inactive)`:`${n.cloneLatencyMs} ms (clone.destroy() cleanly executed: ${n.cloneDestroyedCleanly})`}`,``,`## 3. Context Window & Multi-Turn Socratic Checkpoint Telemetry`,`- \`session.contextWindow ?? inputQuota\`: ${i.inputQuota===null?`N/A`:i.inputQuota}`,`- Final \`session.contextUsage ?? inputUsage\`: ${i.finalInputUsage===null?`N/A`:i.finalInputUsage}`,`- \`contextoverflow\` / \`quotaoverflow\` Events Fired: ${i.totalQuotaOverflows}`,`- Mean Time-To-First-Token (TTFT): ${i.meanTtftMs===null?`N/A`:`${i.meanTtftMs} ms`}`,``,`| Turn | Role | Prompt Bytes | Output Bytes | TTFT (ms) | Duration (ms) | Context Usage | Overflows | Valid |`,`|---:|---|---:|---:|---:|---:|---:|---:|---|`,...i.turns.map(e=>`| ${e.turn} | \`${e.promptRole}\` | ${e.promptBytes} | ${e.outputBytes} | ${e.ttftMs} | ${e.durationMs} | ${e.inputUsage===null?`N/A`:`${e.inputUsage}/${e.inputQuota??`?`}`} | ${e.quotaoverflowCount} | ${e.validOutput?`PASS`:`WARN`} |`),``,"## 4. Token & Byte Compression: Homoiconic `.ast` vs Verbose JSON vs Binary `.astb`",`| Representation | UTF-8 Bytes | Tokens (Measured / Est.) | Valid Parse | Savings vs Verbose JSON |`,`|---|---:|---:|---|---|`,`| Homoiconic \`.ast\` (${a.astLines} lines) | ${a.astBytes} B | ${a.astMeasuredTokens??a.astEstimatedTokens} ${a.astMeasuredTokens===null?`(est.)`:`(Nano tokenizer)`} | ${a.astValid?`PASS`:`FAIL`} | ${a.astVsJsonByteSavingsPct}% bytes / ${a.astVsJsonTokenSavingsPct}% tokens |`,`| Verbose JSON Schema | ${a.jsonBytes} B | ${a.jsonMeasuredTokens??a.jsonEstimatedTokens} ${a.jsonMeasuredTokens===null?`(est.)`:`(Nano tokenizer)`} | ${a.jsonValid?`PASS`:`FAIL`} | Baseline (0%) |`,`| Pre-compiled \`.astb\` Bytecode | ${a.astbBytes} B | N/A (Zero-copy binary) | ${a.astbValid?`PASS`:`FAIL`} | ${a.astbVsJsonByteSavingsPct}% bytes |`,``,"## 5. WebMCP (`document.modelContext`) Live Tool & Actuation Benchmark",`- **WebMCP Surface**: \`${o.surface}\` (Mode: \`${o.registrationMode}\`)`,`- **Registered Tools (${o.toolsCount})**: \`${o.toolNames.join("`, `")}\``,`- **\`ast_read_state\` Round-Trip**: ${o.readLatencyMs} ms`,`- **\`ast_set_var\` Round-Trip**: ${o.setVarLatencyMs} ms (\`[min, max]\` clamping verified on \`${o.sampleVarTested}\`: ${o.clampingVerified?`PASS`:`FAIL`}${v})`,`- **\`ast_dispatch_action\` 4-Slot Tuple Round-Trip**: ${o.dispatchLatencyMs} ms`,`- **Compact MCP JSON vs Raw SVG DOM**: ${o.mcpPayloadBytes} B vs ${o.rawSvgBytes} B (**${o.domPayloadReductionPct}% smaller payload**)`,``,`---`,`*Captured locally in zero-egress air-gapped telemetry mode via EdgeLearningEngineDB.*`].join(`
`)}async function _t(e){await h(Ze,JSON.stringify(e))}async function vt(){try{let e=(await p()).find(e=>e.key===Ze);return!e||!e.value?null:JSON.parse(e.value)}catch{return null}}function yt(e,t,n){if(typeof document<`u`)try{let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),document.body.removeChild(a),setTimeout(()=>URL.revokeObjectURL(i),1e3)}catch{}}async function bt(e){let{transport:t,sceneId:r,onProgress:i,phaseADurationMs:a=3e3,phaseCDurationMs:o=2e3}=e,s=ft(),c=await pt(s),l=v(),u=rt();i?.({phase:`init`,pct:5,label:`Probing hardware, display refresh & Prompt API (${c})...`});let f=await lt(),p=f.vsyncBudgetMs,m=Q(p*1.15),h=e=>{let t=e.rawVsyncOverruns??e.framesOver16_67ms??0,n=e.rawVsyncOverrunPct??(e.sampleCount>0?Q(t/e.sampleCount*100):e.overBudgetPct??0),r=e.severeFrameDrops??0,i=e.severeFrameDropPct??(e.sampleCount>0?Q(r/e.sampleCount*100):0);return{...e,vsyncBudgetMs:e.vsyncBudgetMs??p,rawVsyncOverruns:t,rawVsyncOverrunPct:n,severeFrameDrops:r,severeFrameDropPct:i}},g=l;l||(n(!0),g=!0),d({subtitle:`Benchmarking 60 FPS vector kinematics and on-device telemetry.`,isSpeaking:!0});let _,y,b,x=`tier3-deterministic-ast`,S=null,C=!1,w=!1,T=[],E=0,D=null,O=null,k=null;try{i?.({phase:`phase-a`,pct:15,label:`Phase A (Baseline): Capturing ${Math.round(a/1e3)}s of pure ${f.estimatedRefreshHz}Hz physics + BSL...`});let e=Z();await t.startProfCapture(),await it(a);let n=await t.stopProfCapture(p);_={durationMs:Math.round(Z()-e),stats:h(n.stats),activeMetrics:n.activeMetrics,workloadLabel:`Pure ${f.estimatedRefreshHz}Hz (${p}ms) vector + BSL kinematics (Zero AI)`};let l=await t.mcpTransport.readState(!1),d=l?.ledgers?.length?l.ledgers.map(e=>`${e.id}=${e.total.toFixed(2)}${e.unit||``}`).join(`, `):`none`,v=l?.checkpointGoals?.length?l.checkpointGoals.map(e=>`${e.title}[passed=${e.passed},expr=${e.passExpr||`none`}]`).join(`; `):`none`,A=`(:state :scene "${r}" :t ${(l?.t??0).toFixed(2)} :vars ${JSON.stringify(l?.vars||{})} :ledger "${d}" :goals "${v}")`;i?.({phase:`phase-b`,pct:45,label:`Phase B (Concurrent Inference): Running ${c===`readily`||c===`available`?`Gemini Nano promptStreaming`:`Tier-2/3 fallback telemetry`}...`});let j=Z();await t.startProfCapture();let M=`Tier-3 Deterministic Socratic + AST Compiler Stress`;if(s&&(c===`readily`||c===`available`||(c===`after-download`||c===`downloading`)&&B())){let e=null,t=()=>{E+=1};try{let n=`You synthesize compact AST vector cartridges (:scene ...) and concise Socratic nudges grounded in telemetry.`;try{e=await s.create({samplingMode:`most-predictable`,initialPrompts:[{role:`system`,content:n}],expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]})}catch{e=await s.create({initialPrompts:[{role:`system`,content:n}]})}e&&typeof e.addEventListener==`function`&&(e.addEventListener(`contextoverflow`,t),e.addEventListener(`quotaoverflow`,t)),x=`chrome-builtin-nano`,M=`Gemini Nano streaming + session.clone() + 3-turn Socratic drill`,k=e;let r=`Emit a minimal 20-line (:scene :id "bench-spring" ...) Hooke oscillator with :scope and :ledger in field astSExpr. Telemetry: ${A}`,i=Z(),a=0,o=``;try{let t=e.promptStreaming?e.promptStreaming(r,{responseConstraint:et,outputLanguage:`en`}):null;if(w=!!t,t){let e=``;for await(let n of t){a===0&&(a=Q(Z()-i));let t=String(n||``),r=t.startsWith(e)?t.slice(e.length):t;e=t,o+=r}!o&&e&&(o=e)}else o=await e.prompt(r,{responseConstraint:et}),w=!0,a=Q(Z()-i)}catch{w=!1;let t=await e.prompt(r);o=String(t||``),a=Q(Z()-i)}let c=ht(e);if(c.inputQuota!==null&&(D=c.inputQuota),c.inputUsage!==null&&(O=c.inputUsage),T.push({turn:1,promptRole:`ast-synthesis`,promptBytes:tt(r),outputBytes:tt(o),ttftMs:a||Q(Z()-i),durationMs:Q(Z()-i),inputUsage:c.inputUsage,inputQuota:c.inputQuota,quotaoverflowCount:E,validOutput:o.includes(`scene`)||o.includes(`:scene`)}),typeof e.clone==`function`){let t=Z(),n=await e.clone();S=Q(Z()-t),n&&typeof n.destroy==`function`&&(n.destroy(),C=!0)}let l=[{role:`socratic-drill-1`,prompt:`Turn 1 telemetry ${A}. Give one Socratic hint (<20 words) guiding the learner toward the :pass-expr goal.`},{role:`socratic-drill-2`,prompt:`Turn 2 telemetry ${A}. Explain how energy/particle conservation stays invariant using one numeric variable.`},{role:`socratic-drill-3`,prompt:`Turn 3 telemetry ${A}. Emit one compact (:act :highlight "#stage" :say "...") tuple.`}];for(let t=0;t<l.length;t++){let n=l[t],r=Z(),i=0,a=``;if(e.promptStreaming){let t=e.promptStreaming(n.prompt),o=``;for await(let e of t){i===0&&(i=Q(Z()-r));let t=String(e||``),n=t.startsWith(o)?t.slice(o.length):t;o=t,a+=n}!a&&o&&(a=o)}else a=String(await e.prompt(n.prompt)),i=Q(Z()-r);let o=ht(e);o.inputQuota!==null&&(D=o.inputQuota),o.inputUsage!==null&&(O=o.inputUsage),T.push({turn:t+2,promptRole:n.role,promptBytes:tt(n.prompt),outputBytes:tt(a),ttftMs:i||Q(Z()-r),durationMs:Q(Z()-r),inputUsage:o.inputUsage,inputQuota:o.inputQuota,quotaoverflowCount:E,validOutput:a.trim().length>0})}}catch(e){console.warn(`[EPPBench] Native Prompt API invocation failed, dropping to Tier-2/3:`,e)}finally{if(e){try{e.removeEventListener?.(`contextoverflow`,t)}catch{}try{e.removeEventListener?.(`quotaoverflow`,t)}catch{}}}}let N=await dt(k);if(k&&typeof k.destroy==`function`){try{k.destroy()}catch{}k=null}if(T.length===0){let e=he.checkMemoryEligibility();if(he.isReady()&&e.isEligible&&B()){x=`webgpu-webllm`,M=`Tier-2 WebLLM / WebGPU streaming fallback`;let e=[{role:`ast-synthesis`,prompt:`Synthesize compact 20-line AST for ${r}.`},{role:`socratic-drill-1`,prompt:`Telemetry ${A}. One Socratic hint?`},{role:`socratic-drill-2`,prompt:`Telemetry ${A}. Conservation law note?`},{role:`socratic-drill-3`,prompt:`Telemetry ${A}. Action tuple (:act :seek 0.5).`}];for(let t=0;t<e.length;t++){let n=e[t],r=Z(),i=0,a=``;for await(let e of he.inferStream(n.prompt))i===0&&(i=Q(Z()-r)),a+=e;T.push({turn:t+1,promptRole:n.role,promptBytes:tt(n.prompt),outputBytes:tt(a),ttftMs:i||Q(Z()-r),durationMs:Q(Z()-r),inputUsage:null,inputQuota:null,quotaoverflowCount:0,validOutput:a.trim().length>0})}}else{x=`tier3-deterministic-ast`,M=`Tier-3 Deterministic AST/Bytecode Socratic Synthesis (Nano ${c})`;let e=[`ast-synthesis`,`socratic-drill-1`,`socratic-drill-2`,`socratic-drill-3`];for(let t=0;t<e.length;t++){let n=e[t],r=n===`ast-synthesis`?`Synthesize canonical 20-line AST from telemetry ${A}`:`Socratic drill ${t} on telemetry ${A}`,i=Z(),a=``;if(n===`ast-synthesis`){fe(Qe);let e=Se(Qe);Ce(e),a=Qe}else a=(await he.infer(r)).output;let o=Q(Z()-i);T.push({turn:t+1,promptRole:n,promptBytes:tt(r),outputBytes:tt(a),ttftMs:o,durationMs:o,inputUsage:null,inputQuota:null,quotaoverflowCount:0,validOutput:a.length>0}),await it(300)}}}let P=await t.stopProfCapture(p);y={durationMs:Math.round(Z()-j),stats:h(P.stats),activeMetrics:P.activeMetrics,workloadLabel:M},i?.({phase:`phase-c`,pct:78,label:`Phase C (Recovery): Measuring ${Math.round(o/1e3)}s post-inference frame stability & GC recovery...`});let F=Z();await t.startProfCapture(),await it(o);let I=await t.stopProfCapture(p);b={durationMs:Math.round(Z()-F),stats:h(I.stats),activeMetrics:I.activeMetrics,workloadLabel:`Post-inference GPU/NPU & GC recovery`},i?.({phase:`webmcp`,pct:90,label:`Measuring WebMCP (${Ie().surface}) tool latency & DOM payload savings...`});let ee=await Ue(t.mcpTransport,t.mcpTools),L=rt(),te=u!==null&&L!==null?Q(L-u):null,R=T.map(e=>e.ttftMs).filter(e=>Number.isFinite(e)&&e>=0),ne=R.length>0?Q(R.reduce((e,t)=>e+t,0)/R.length):null,re=_.stats.rawVsyncOverruns??_.stats.framesOver16_67ms,ie=y.stats.rawVsyncOverruns??y.stats.framesOver16_67ms,ae=_.stats.severeFrameDrops??0,oe=y.stats.severeFrameDrops??0,se={dossierVersion:`1.0.0`,generatedAtIso:new Date().toISOString(),sceneId:r,hardwareProfile:{...f,wasmPoolBytes:I.memory.wasmPoolBytes||458752,wasmPages:I.memory.wasmPages||7,jsHeapStartMb:u,jsHeapEndMb:L,heapDeltaMb:te,bslAvatarActiveDuringRun:g},promptApiStatus:{present:!!s,availability:c,activeTier:x,cloneLatencyMs:S,cloneDestroyedCleanly:C,constraintSchemaUsed:w},contentionPhases:{vsyncBudgetMs:p,severeDropThresholdMs:m,phaseABaseline:_,phaseBConcurrent:y,phaseCRecovery:b,deltas:{phaseBMeanMsDelta:Q(y.stats.meanMs-_.stats.meanMs),phaseBP95MsDelta:Q(y.stats.p95Ms-_.stats.p95Ms),phaseBP99MsDelta:Q(y.stats.p99Ms-_.stats.p99Ms),phaseBMaxMsDelta:Q(y.stats.maxMs-_.stats.maxMs),phaseBOverBudgetFrameDelta:y.stats.framesOver16_67ms-_.stats.framesOver16_67ms,phaseBRawOverrunDelta:ie-re,phaseBSevereDropDelta:oe-ae,phaseCMeanMsDelta:Q(b.stats.meanMs-_.stats.meanMs),phaseCP95MsDelta:Q(b.stats.p95Ms-_.stats.p95Ms)}},contextQuotaTrace:{inputQuota:D,finalInputUsage:O,totalQuotaOverflows:E,meanTtftMs:ne,turns:T},compressionComparison:N,webmcpBenchmark:ee};return i?.({phase:`export`,pct:96,label:`Persisting telemetry dossier to EdgeLearningEngineDB...`}),await _t(se),i?.({phase:`complete`,pct:100,label:`Chrome EPP Contention & WebMCP Telemetry Suite Complete`}),se}finally{if(k&&typeof k.destroy==`function`){try{k.destroy()}catch{}k=null}!l&&v()&&n(!1)}}function $(e){return String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}async function xt(){let e=(typeof self<`u`?self:window)?.LanguageModel||window?.LanguageModel;if(!e)return`unavailable (API absent)`;try{if(typeof e.availability==`function`)try{let t=await e.availability({expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]});return String(t||`unavailable`)}catch{return String(await e.availability()||`unavailable`)}if(typeof e.capabilities==`function`){let t=await e.capabilities();return String(t?.available||`unavailable`)}}catch{return`unavailable`}return`unavailable`}function St(e,t=`ms`){return`${e>0?`+`:``}${e.toFixed(2)} ${t}`}function Ct(e){let{onClose:t,presetId:n,presetLabel:r,presetType:a,postToPlayer:o,benchTransport:s,webMcpHandle:c}=e,l=document.createElement(`div`);l.className=`ast-diagnostics-drawer`,l.style.cssText=`padding: 1rem 1.25rem; background: #07090e; color: #e2e8f0; font-size: 0.8rem; border-bottom: 1px solid #1e293b;`;let d=!1,f=null,p=null,m=null,h=null,g=null,_=`probing...`,v=``,y=``,b=!1;function x(){try{let e=window.__getSwfDebugReport;if(typeof e!=`function`)return null;let t=e();return!t||typeof t!=`object`||t.error?null:t}catch{return null}}function S(){let e=[`448 KB WASM SoA`];if(typeof performance<`u`&&performance.memory){let t=(performance.memory.usedJSHeapSize/1048576).toFixed(1);e.push(`JS Heap ${t} MB`)}let t=typeof navigator<`u`?navigator:{};return typeof t.deviceMemory==`number`&&e.push(`${t.deviceMemory} GB RAM`),typeof t.hardwareConcurrency==`number`&&e.push(`${t.hardwareConcurrency}T CPU`),e.join(` · `)}function C(){let e=p?.hardwareProfile||m;if(!e)return`Probing GPU adapter, display refresh (Hz), OS/CPU & WebNN...`;let t=e.gpuDescription||e.gpuDevice||e.gpuVendor||(e.gpuBackend===`unavailable`?`No WebGPU/WebGL2 adapter`:`Adapter unknown`),n=e.gpuBackend?e.gpuBackend:e.webgpuSupported?`webgpu`:`webgl2`,r=typeof e.gpuMaxBufferSizeMb==`number`?` · MaxBuf ${e.gpuMaxBufferSizeMb} MB`:``,i=e.estimatedRefreshHz?`${e.estimatedRefreshHz}Hz`:`60Hz`,a=e.vsyncBudgetMs?`${e.vsyncBudgetMs.toFixed(2)}ms`:`16.67ms`,o=e.screenResolution||`n/a`,s=typeof e.devicePixelRatio==`number`?` @${e.devicePixelRatio}x`:``,c=[e.osPlatform?`${e.osPlatform}${e.osPlatformVersion?` ${e.osPlatformVersion}`:``}`:null,e.cpuArchitecture?`${e.cpuArchitecture}${e.cpuBitness?`-${e.cpuBitness}`:``}`:null].filter(Boolean).join(` `),l=e.webnnAvailable?`WebNN: ON`:`WebNN: OFF`;return`${c?`${c} · `:``}GPU[${n}]: ${t}${r} · Display: ${o}${s} (${i} / ${a}) · ${l}`}function w(){let e=i(`app_perf_hud_enabled`)===`true`,t=i(`app_hud_verbosity`)||`minimal`,o=i(`app_frame_budget_alert`)===`true`,s=i(`app_target_fps`)||`adaptive`,u=Ie(),b=a===`Sim`,w=p?.compressionComparison||h,T=p?.webmcpBenchmark||g,D=p?.contentionPhases,O=p?.contextQuotaTrace,k=D?.vsyncBudgetMs??p?.hardwareProfile?.vsyncBudgetMs??m?.vsyncBudgetMs??16.67,A=D?.severeDropThresholdMs??Number((k*1.15).toFixed(2));l.innerHTML=`
      <!-- Header -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:10px; margin-bottom:12px; border-bottom:1px solid #1e293b;">
        <div style="min-width:0;">
          <div style="font-size:0.68rem; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#64748b; font-family:ui-monospace, monospace;">
            Lumina Telemetry &amp; Chrome EPP Field Test Bed · ${b?`:Sim`:`:`+$(a)} · ${$(n)}
          </div>
          <div style="display:flex; align-items:baseline; gap:10px; flex-wrap:wrap; margin-top:2px;">
            <strong style="font-size:0.96rem; color:#f8fafc; letter-spacing:-0.01em;">
              Hardware Budget, On-Device AI Contention &amp; WebMCP Dossier
            </strong>
            <span style="font-size:0.74rem; color:#94a3b8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
              ${$(S())}
            </span>
          </div>
          <div style="font-size:0.71rem; color:#38bdf8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; margin-top:3px;">
            ${$(C())}
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
          <button
            type="button"
            id="diag-btn-run-epp"
            ${d?`disabled`:``}
            style="padding:6px 12px; border-radius:6px; background:${d?`#1e293b`:`#0284c7`}; color:#ffffff; border:1px solid ${d?`#334155`:`#38bdf8`}; font-size:0.76rem; font-weight:700; cursor:${d?`wait`:`pointer`}; font-family:ui-sans-serif, system-ui, sans-serif;">
            ${d?`Running ${f?.pct??0}%...`:`Run Chrome EPP Contention Suite & Export Report`}
          </button>
          <button
            type="button"
            id="diag-btn-close"
            style="background:transparent; border:1px solid #1e293b; border-radius:6px; color:#94a3b8; font-size:0.85rem; cursor:pointer; padding:4px 9px;"
            title="Close Diagnostics">
            ✕
          </button>
        </div>
      </div>

      ${f&&d?`
        <div style="background:#0b1120; border:1px solid #0284c7; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; font-size:0.74rem; margin-bottom:6px; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
            <span style="color:#38bdf8; font-weight:700;">${$(f.label)}</span>
            <span style="color:#f8fafc;">${f.pct}%</span>
          </div>
          <div style="width:100%; height:6px; background:#1e293b; border-radius:3px; overflow:hidden;">
            <div style="width:${f.pct}%; height:100%; background:#38bdf8; transition:width 0.2s ease;"></div>
          </div>
        </div>
      `:``}

      ${v?`
        <div style="background:#0b1120; border:1px solid #1e293b; border-left:3px solid #34d399; padding:7px 10px; margin-bottom:12px; font-size:0.74rem; color:#cbd5e1; font-family:ui-monospace, monospace;">
          ${$(v)}
        </div>
      `:``}

      <!-- Primary Capability Strip -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px;">
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
            Chrome Prompt API (LanguageModel)
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:${_===`readily`||_===`available`?`#34d399`:`#fbbf24`}; font-family:ui-monospace, monospace; margin-top:3px;">
            ${$(_)}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px;">
            Tier: ${$(p?.promptApiStatus.activeTier||`auto (Nano -> WebLLM -> Tier 3)`)}
          </div>
        </div>

        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
              WebMCP Tool Surface
            </span>
            <button type="button" id="diag-btn-test-mcp" style="background:#111827; border:1px solid #334155; color:#38bdf8; border-radius:4px; padding:2px 7px; font-size:0.68rem; font-weight:700; cursor:pointer;">
              Ping Tools
            </button>
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:${u.surface===`unavailable`?`#94a3b8`:`#34d399`}; font-family:ui-monospace, monospace; margin-top:3px;">
            ${$(u.surface)}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px; font-family:ui-monospace, monospace;">
            ${c?.tools?.length||3} tools (${c?.registered?$(c.mode):`local harness`})
          </div>
        </div>

        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
            AST vs JSON Compression
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:#38bdf8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; margin-top:3px;">
            ${w?`${w.astVsJsonByteSavingsPct}% bytes · ${w.astVsJsonTokenSavingsPct}% tokens`:`Computing...`}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
            ${w?`.ast ${w.astBytes}B · .astb ${w.astbBytes}B · JSON ${w.jsonBytes}B`:$(r)}
          </div>
        </div>
      </div>

      <!-- Canvas Vector HUD & Frame Budget Controls (Preserved Existing Controls) -->
      <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:0.76rem; font-weight:600; color:#cbd5e1;">
            <input type="checkbox" id="diag-toggle-hud" ${e?`checked`:``} style="cursor:pointer; width:15px; height:15px;" />
            <span>Vector Canvas HUD (<strong style="color:${e?`#38bdf8`:`#64748b`};">${e?`ON`:`OFF`}</strong>)</span>
          </label>

          <div style="display:inline-flex; align-items:center; gap:6px;">
            <label for="diag-select-verbosity" style="font-size:0.72rem; color:#94a3b8; font-weight:600;">Detail:</label>
            <select id="diag-select-verbosity" style="padding:3px 7px; border-radius:4px; background:#07090e; color:#f8fafc; border:1px solid #334155; font-size:0.74rem; cursor:pointer;">
              <option value="minimal" ${t===`minimal`?`selected`:``}>Minimal (FPS &amp; VM ms)</option>
              <option value="graph" ${t===`graph`?`selected`:``}>Vector Sparkline</option>
              <option value="full" ${t===`full`?`selected`:``}>Full Telemetry</option>
            </select>
          </div>

          <div style="display:inline-flex; align-items:center; gap:6px;">
            <label for="diag-select-fps" style="font-size:0.72rem; color:#94a3b8; font-weight:600;">FPS Cap:</label>
            <select id="diag-select-fps" style="padding:3px 7px; border-radius:4px; background:#07090e; color:#f8fafc; border:1px solid #334155; font-size:0.74rem; cursor:pointer;">
              <option value="adaptive" ${s===`adaptive`?`selected`:``}>Adaptive (60-240Hz)</option>
              <option value="120" ${s===`120`?`selected`:``}>120Hz ProMotion</option>
              <option value="60" ${s===`60`?`selected`:``}>Locked 60 FPS</option>
              <option value="30" ${s===`30`?`selected`:``}>Eco 30 FPS</option>
            </select>
          </div>

          <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:0.76rem; font-weight:600; color:#cbd5e1;">
            <input type="checkbox" id="diag-toggle-budget" ${o?`checked`:``} style="cursor:pointer; width:15px; height:15px;" />
            <span>16.6ms Alarm (<strong style="color:${o?`#f87171`:`#64748b`};">${o?`ON`:`OFF`}</strong>)</span>
          </label>
        </div>

        <button type="button" id="diag-btn-ping" style="padding:4px 9px; border-radius:4px; background:#111827; color:#38bdf8; border:1px solid #334155; font-size:0.72rem; font-weight:700; cursor:pointer;">
          Ping Frame Budget
        </button>
      </div>

      ${D?`
        <!-- Empirical 3-Phase Contention Metrics -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
            <span style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8;">
              3-Phase 60 FPS GPU/NPU Contention Trace
            </span>
            <span style="font-size:0.72rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#38bdf8;">
              ΔMean(B-A): ${St(D.deltas.phaseBMeanMsDelta)} · Δp95(B-A): ${St(D.deltas.phaseBP95MsDelta)} · ΔMean(C-A): ${St(D.deltas.phaseCMeanMsDelta)}
            </span>
          </div>

          <div style="overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse; font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
              <thead>
                <tr style="border-bottom:1px solid #1e293b; color:#64748b; text-align:right;">
                  <th style="text-align:left; padding:4px 6px;">Phase</th>
                  <th style="padding:4px 6px;">Samples</th>
                  <th style="padding:4px 6px;">Mean</th>
                  <th style="padding:4px 6px;">p95</th>
                  <th style="padding:4px 6px;">p99</th>
                  <th style="padding:4px 6px;">Max</th>
                  <th style="padding:4px 6px;">&gt;${k.toFixed(2)}ms</th>
                  <th style="padding:4px 6px;">Drops (&gt;${A.toFixed(2)}ms)</th>
                  <th style="padding:4px 6px;">FPS</th>
                  <th style="padding:4px 6px;">VM ms</th>
                </tr>
              </thead>
              <tbody>
                ${[{name:`A · Baseline`,p:D.phaseABaseline},{name:`B · Concurrent`,p:D.phaseBConcurrent},{name:`C · Recovery`,p:D.phaseCRecovery}].map(({name:e,p:t})=>{let n=t.stats.rawVsyncOverruns??t.stats.framesOver16_67ms,r=t.stats.rawVsyncOverrunPct??t.stats.overBudgetPct,i=t.stats.severeFrameDrops??0,a=t.stats.severeFrameDropPct??0;return`
                  <tr style="border-bottom:1px solid #111827; text-align:right; color:#e2e8f0;">
                    <td style="text-align:left; padding:5px 6px; font-weight:700; color:#f8fafc;">${e}</td>
                    <td style="padding:5px 6px;">${t.stats.sampleCount}</td>
                    <td style="padding:5px 6px;">${t.stats.meanMs.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.p95Ms.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.p99Ms.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.maxMs.toFixed(2)}ms</td>
                    <td style="padding:5px 6px; color:${n>0?`#fbbf24`:`#34d399`};">${n} (${r}%)</td>
                    <td style="padding:5px 6px; color:${i>0?`#f87171`:`#34d399`};">${i} (${a}%)</td>
                    <td style="padding:5px 6px; color:#38bdf8;">${t.stats.estimatedFps.toFixed(1)}</td>
                    <td style="padding:5px 6px;">${t.stats.meanComputeMs.toFixed(3)}ms</td>
                  </tr>
                `}).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      `:``}

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:10px; margin-bottom:10px;">
        <!-- Quota & Socratic Telemetry Card -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">
          <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8; margin-bottom:6px;">
            Context Window, TTFT &amp; session.clone()
          </div>
          ${O?`
            <div style="font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#cbd5e1; margin-bottom:6px;">
              Context: ${O.finalInputUsage??`N/A`} / ${O.inputQuota??`N/A`} · Overflows: ${O.totalQuotaOverflows} · Mean TTFT: ${O.meanTtftMs??`N/A`} ms · Clone: ${p?.promptApiStatus.cloneLatencyMs!==null&&p?.promptApiStatus.cloneLatencyMs!==void 0?`${p.promptApiStatus.cloneLatencyMs} ms`:`N/A`}
            </div>
            <div style="font-size:0.71rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#94a3b8;">
              ${O.turns.map(e=>`T${e.turn}(${e.promptRole}): ${e.ttftMs}ms TTFT / ${e.durationMs}ms total · ${e.inputUsage??`N/A`}/${e.inputQuota??`N/A`} tok · ${e.outputBytes}B`).join(`<br/>`)}
            </div>
          `:`
            <div style="font-size:0.74rem; color:#64748b;">
              Run the contention suite to log live <code>contextWindow</code>/<code>contextUsage</code>, <code>contextoverflow</code>, <code>session.clone()</code>, and per-turn TTFT metrics.
            </div>
          `}
        </div>

        <!-- WebMCP Round-Trip Telemetry Card -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">
          <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8; margin-bottom:6px;">
            WebMCP Actuation &amp; Payload Reduction
          </div>
          ${T?`
            <div style="font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#cbd5e1; line-height:1.55;">
              <div>ast_read_state: <strong>${T.readLatencyMs}ms</strong> · ast_set_var: <strong>${T.setVarLatencyMs}ms</strong> · ast_dispatch_action: <strong>${T.dispatchLatencyMs}ms</strong></div>
              <div>Payload: <strong>${T.mcpPayloadBytes} B</strong> MCP JSON vs <strong>${T.rawSvgBytes} B</strong> SVG DOM (<strong style="color:#34d399;">${T.domPayloadReductionPct}% smaller</strong>)</div>
              <div>[min, max] Clamping Guard (<code>${$(T.sampleVarTested||`none`)}</code>): <strong style="color:${T.clampingVerified?`#34d399`:`#f87171`};">${T.clampingVerified?`PASS`:`FAIL`}</strong>${T.clampingTrace?` · ${$(String(T.clampingTrace.unclampedInput))} &rarr; ${$(String(T.clampingTrace.clampedOutput))}`:``}</div>
            </div>
          `:`
            <div style="font-size:0.74rem; color:#64748b;">
              Click <strong>Ping Tools</strong> or run the contention suite to measure WebMCP tool round-trip latency and SVG DOM payload savings.
            </div>
          `}
        </div>
      </div>

      <!-- Export Actions Footer -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-top:8px; border-top:1px solid #1e293b;">
        <span style="font-size:0.71rem; color:#64748b; font-family:ui-monospace, monospace;">
          ${p?`Last dossier: ${$(p.generatedAtIso)} · Saved in EdgeLearningEngineDB`:`Zero network egress · Saved locally in EdgeLearningEngineDB`}
        </span>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${x()?`
            <button type="button" id="diag-btn-copy-swf" style="padding:4px 10px; border-radius:4px; background:#0b1120; color:#fbbf24; border:1px solid #b45309; font-size:0.72rem; font-weight:700; cursor:pointer;">
              Copy SWF Debug JSON
            </button>
          `:``}
          <button type="button" id="diag-btn-export-md" ${p?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${p?`#38bdf8`:`#475569`}; border:1px solid ${p?`#0284c7`:`#1e293b`}; font-size:0.72rem; font-weight:700; cursor:${p?`pointer`:`not-allowed`};">
            Export .md Dossier
          </button>
          <button type="button" id="diag-btn-export-json" ${p?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${p?`#34d399`:`#475569`}; border:1px solid ${p?`#059669`:`#1e293b`}; font-size:0.72rem; font-weight:700; cursor:${p?`pointer`:`not-allowed`};">
            Export .json Telemetry
          </button>
          <button type="button" id="diag-btn-copy-md" ${p?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${p?`#e2e8f0`:`#475569`}; border:1px solid #334155; font-size:0.72rem; font-weight:700; cursor:${p?`pointer`:`not-allowed`};">
            Copy Markdown
          </button>
        </div>
      </div>

      ${y?`
        <div style="margin-top:10px; background:#0b1120; border:1px solid #334155; border-radius:6px; padding:8px 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-size:0.7rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#fbbf24; font-family:ui-monospace, monospace;">
              Live SWF VM Debug Snapshot
            </span>
            <button type="button" id="diag-btn-download-swf" style="padding:2px 8px; border-radius:4px; background:#111827; color:#fbbf24; border:1px solid #b45309; font-size:0.68rem; font-weight:700; cursor:pointer;">
              Download .json
            </button>
          </div>
          <textarea id="diag-swf-json-box" readonly rows="6" style="width:100%; box-sizing:border-box; background:#07090e; color:#cbd5e1; border:1px solid #1e293b; border-radius:4px; padding:6px 8px; font-family:ui-monospace, monospace; font-size:0.7rem; resize:vertical;">${$(y)}</textarea>
        </div>
      `:``}
    `,E()}async function T(){if(!d){d=!0,v=``,f={phase:`init`,pct:2,label:`Initializing 3-phase empirical contention harness...`},l.isConnected&&w();try{let e=await bt({transport:s,sceneId:n,onProgress:e=>{f=e,l.isConnected&&w()}});p=e,h=e.compressionComparison,g=e.webmcpBenchmark,_=e.promptApiStatus.availability,v=`Dossier captured & saved in EdgeLearningEngineDB. Exporting Markdown + JSON telemetry...`;let t=e.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19),r=gt(e);yt(`chrome-epp-telemetry-${n}-${t}.md`,r,`text/markdown;charset=utf-8`),setTimeout(()=>{yt(`chrome-epp-telemetry-${n}-${t}.json`,JSON.stringify(e,null,2),`application/json;charset=utf-8`)},150)}catch(e){v=`Telemetry suite aborted: ${e?.message||`Unexpected error`}`}finally{if(d=!1,!l.isConnected)return;w()}}}function E(){l.querySelector(`#diag-btn-close`)?.addEventListener(`click`,t);let e=l.querySelector(`#diag-toggle-hud`),r=l.querySelector(`#diag-select-verbosity`),i=l.querySelector(`#diag-select-fps`),a=l.querySelector(`#diag-toggle-budget`),c=l.querySelector(`#diag-btn-ping`),d=()=>{let t=!!e?.checked,n=r?.value||`minimal`,s=!!a?.checked,c=i?.value||`adaptive`;u(`app_perf_hud_enabled`,String(t)),u(`app_hud_verbosity`,n),u(`app_frame_budget_alert`,String(s)),u(`app_target_fps`,c),o({type:`SET_PERF_HUD`,enabled:t,mode:n,strictAlarm:s}),o({type:`SET_TARGET_FPS`,fps:c===`adaptive`?0:parseInt(c,10)}),window.dispatchEvent(new CustomEvent(`app-setting-changed`,{detail:{key:`app_perf_hud_enabled`,value:t}}))};e?.addEventListener(`change`,()=>{d(),w()}),r?.addEventListener(`change`,d),i?.addEventListener(`change`,d),a?.addEventListener(`change`,()=>{d(),w()}),c?.addEventListener(`click`,()=>{d(),c&&(c.textContent=`Synchronized`,setTimeout(()=>{c.isConnected&&(c.textContent=`Ping Frame Budget`)},1400))}),l.querySelector(`#diag-btn-test-mcp`)?.addEventListener(`click`,async()=>{v=`Executing WebMCP tool ping across active stage...`,w();try{g=await Ue(s.mcpTransport,s.mcpTools),v=`WebMCP verified: read=${g.readLatencyMs}ms, set_var=${g.setVarLatencyMs}ms, dispatch=${g.dispatchLatencyMs}ms (${g.domPayloadReductionPct}% smaller than SVG DOM).`}catch(e){v=`WebMCP ping note: ${e?.message||`Stage unavailable`}`}l.isConnected&&w()}),l.querySelector(`#diag-btn-run-epp`)?.addEventListener(`click`,()=>{T()}),l.querySelector(`#diag-btn-export-md`)?.addEventListener(`click`,()=>{if(!p)return;let e=p.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19);yt(`chrome-epp-telemetry-${p.sceneId}-${e}.md`,gt(p),`text/markdown;charset=utf-8`)}),l.querySelector(`#diag-btn-export-json`)?.addEventListener(`click`,()=>{if(!p)return;let e=p.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19);yt(`chrome-epp-telemetry-${p.sceneId}-${e}.json`,JSON.stringify(p,null,2),`application/json;charset=utf-8`)}),l.querySelector(`#diag-btn-copy-md`)?.addEventListener(`click`,async()=>{if(p)try{await navigator.clipboard?.writeText(gt(p)),v=`Markdown dossier copied to clipboard.`,l.isConnected&&w()}catch{v=`Clipboard unavailable in this frame; use Export .md Dossier.`,l.isConnected&&w()}}),l.querySelector(`#diag-btn-copy-swf`)?.addEventListener(`click`,async()=>{let e=x();if(!e){v=`No active SWF VM detected in the current stage.`,l.isConnected&&w();return}y=JSON.stringify(e,null,2);try{await navigator.clipboard?.writeText(y),v=`SWF debug snapshot copied to clipboard (and shown below).`}catch{v=`Clipboard blocked in preview iframe — select & copy the SWF debug JSON below.`}l.isConnected&&w();let t=l.querySelector(`#diag-swf-json-box`);t&&(t.focus(),t.select())}),l.querySelector(`#diag-btn-download-swf`)?.addEventListener(`click`,()=>{if(!y)return;let e=new Date().toISOString().replace(/[:.]/g,`-`).slice(0,19);yt(`swf-debug-${n}-${e}.json`,y,`application/json;charset=utf-8`)})}if(w(),Promise.all([xt(),dt(),vt(),lt()]).then(([e,t,n,r])=>{_=e,h=t,m=r,n&&!p&&(p=n),l.isConnected&&w()}).catch(()=>{}),e.autoRunBenchmark&&!b){b=!0;let t=()=>{l.isConnected&&(e.onAutoRunConsumed?.(),T())};typeof requestAnimationFrame==`function`?requestAnimationFrame(()=>setTimeout(t,50)):setTimeout(t,50)}return l}function wt(e){let{dom:t,state:n,transport:r,base:i,launchCustomCartridge:a,onUploadFiles:o,onLaunchPreset:s,refreshDropdown:c,renderGrid:l}=e,u=null,d=null,f=`run-to-convert`,p=!1,m=null,h=!1,g=null,v=null,b=null,S=null,w=null,T=()=>w||=_(()=>import(`./ShareStateQrModal-C58kTTTu.js`),__vite__mapDeps([2,3])),E=null,D=null,O=null,k=`classroom`,A=!1,j=null,M=``,N=null,F=null,I=``;function L(e,n=`success`){t.importStatusEl&&t.importStatusTextEl&&(t.importStatusTextEl.textContent=e,t.importStatusEl.style.display=`flex`,n===`error`?(t.importStatusEl.style.background=`#fef2f2`,t.importStatusEl.style.border=`1px solid #fca5a5`,t.importStatusEl.style.color=`#991b1b`):(t.importStatusEl.style.background=`#f0fdf4`,t.importStatusEl.style.border=`1px solid #86efac`,t.importStatusEl.style.color=`#166534`))}function te(){t.importStatusEl&&(t.importStatusEl.style.display=`none`)}t.importStatusCloseBtn?.addEventListener(`click`,te);function R(){return g||=_(()=>import(`./UnifiedImportDrawer-Vr_wq3eI.js`),__vite__mapDeps([4,0,1])).catch(e=>{throw g=null,e})}function ne(){return v||=_(()=>import(`./QuickBuilderDrawer-lN97M3UN.js`),__vite__mapDeps([5,6,0,1,7,8,9,10,11])).catch(e=>{throw v=null,e})}function re(){return b||=_(()=>import(`./SwfTranspilerDrawer-CKPfHt9A.js`),__vite__mapDeps([12,13,0,1,14,15])).catch(e=>{throw b=null,e})}function ie(){return S||=_(()=>import(`./SwfDistillerStrip-D6OKTX4a.js`),[]).catch(e=>{throw S=null,e})}function ae(){return E||=_(()=>import(`./swfNativeDistiller-Y7PEHGHR.js`),__vite__mapDeps([15,0,1])).catch(e=>{throw E=null,e})}function oe(){return D||=_(()=>import(`./FilmOverlayStudioDrawer-CF0SgtoX.js`),__vite__mapDeps([16,0,1,14])).catch(e=>{throw D=null,e})}function se(e,t,n){if(we(n)){e.textContent=`Refreshing to latest portal build to load ${t}...`;return}let r=Te(n),i=document.createElement(`div`);i.style.cssText=`padding:12px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:0.8rem; color:#f8fafc;`;let a=document.createElement(`span`);a.textContent=r?`A newer version of ${t} was deployed while this tab was cached. Reload to load the latest module.`:`Could not load ${t}: ${n?.message||`offline error`}`;let o=document.createElement(`button`);o.type=`button`,o.textContent=`↻ Reload Page`,o.style.cssText=`padding:5px 12px; border-radius:6px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.76rem; font-weight:700; cursor:pointer;`,o.addEventListener(`click`,()=>{try{window.sessionStorage.removeItem(`stj_stale_chunk_reload_at`)}catch{}we()||window.location.reload()}),i.append(a,o),e.replaceChildren(i)}function z(){n.swfDistillSession.active=!1,n.swfDistillSession.reviewOpen=!1,n.swfDistillSession.states=[],n.swfDistillSession.checkpoints=[],n.swfDistillSession.availableTakeoverSkills=[],n.swfDistillSession.selectedTakeoverSkills=[],n.swfDistillSession.isCapturing=!1,n.swfDistillSession.isSweeping=!1,n.swfDistillSession.isPolishing=!1,n.swfDistillSession.statusNote=null,n.swfDistillSession.polishNote=null,n.swfDistillSession.pendingAutoAction=null,ce()}function ce(){let e=t.swfDistillerStripMount;e&&(!n.swfDistillSession.active||!n.isStageOpen?(e.style.display=`none`,e.replaceChildren()):(e.style.display=`block`,ie().then(({renderSwfDistillerStrip:t})=>{if(n.pageDisposed||!e.isConnected||!n.swfDistillSession.active)return;let r=t({lessonTitle:n.swfDistillSession.lessonTitle,originalSwfBytes:n.swfDistillSession.originalSwfBytes,capturedStates:n.swfDistillSession.states,isCapturing:n.swfDistillSession.isCapturing,isSweeping:n.swfDistillSession.isSweeping,statusNote:n.swfDistillSession.statusNote,onCaptureState:()=>{B(!1)},onAutoSweep:()=>{le(!1)},onMoveState:(e,t)=>{let r=e+t;if(r<0||r>=n.swfDistillSession.states.length)return;let i=n.swfDistillSession.states.slice(),[a]=i.splice(e,1);i.splice(r,0,a),n.swfDistillSession.states=i,ce()},onRemoveState:e=>{n.swfDistillSession.states=n.swfDistillSession.states.filter((t,n)=>n!==e),n.swfDistillSession.statusNote=`Removed View ${e+1}.`,ce()},onOpenPromoteReview:()=>{n.swfDistillSession.states.length!==0&&(n.swfDistillSession.reviewOpen=!0,n.activeDrawer=`swf`,W(!0))},onExitConvertMode:()=>{z(),n.activeDrawer===`swf`&&(n.activeDrawer=null,W())}});e.replaceChildren(r)}).catch(()=>{})))}async function B(e=!1){if(!n.swfDistillSession.isCapturing&&n.isStageOpen){n.swfDistillSession.isCapturing=!0,n.swfDistillSession.statusNote=null,ce();try{let[t,i]=await Promise.all([r.postToPlayerWithAck({type:`CAPTURE_SWF_STATE`},`SWF_STATE_CAPTURED`,6e3),ae()]);if(!t?.ok||!t.snapshot)n.swfDistillSession.statusNote=t?.error||`No visible vector shapes detected on the current frame.`;else{let r=i.normalizeCapturedSnapshot(t.snapshot,n.swfDistillSession.states.length,n.swfDistillSession.lessonTitle);n.swfDistillSession.states.some(e=>e.fingerprint===r.fingerprint)?e||(n.swfDistillSession.statusNote=`View already captured (Frame ${r.frameNumber}) — interact with the SWF to reach a new screen first.`):n.swfDistillSession.states.length>=24?n.swfDistillSession.statusNote=`Reached the 24-view cap so your native cartridge stays ultra-light.`:(n.swfDistillSession.states=[...n.swfDistillSession.states,r],n.swfDistillSession.states.length===1&&(n.swfDistillSession.format=i.inferRecommendedFormat(n.swfDistillSession.states)),n.swfDistillSession.checkpoints=i.generateEcoCheckpoints(n.swfDistillSession.states,n.swfDistillSession.lessonTitle),n.swfDistillSession.statusNote=`Captured View ${n.swfDistillSession.states.length} (Frame ${r.frameNumber}, ${r.nodeCount} vector nodes).`)}}catch(e){n.swfDistillSession.statusNote=e?.message||`Could not capture current stage state yet — try again once the Flash stage renders.`}finally{n.swfDistillSession.isCapturing=!1,ce()}}}async function le(e=!1){if(!n.swfDistillSession.isSweeping&&n.isStageOpen){n.swfDistillSession.isSweeping=!0,n.swfDistillSession.statusNote=`Auto-sweeping labeled frames and keyframes within a safe time budget...`,ce();try{let[t,i]=await Promise.all([r.postToPlayerWithAck({type:`SWEEP_SWF_STATES`,maxStates:10,budgetMs:900},`SWF_STATES_SWEPT`,8e3),ae()]),a=Array.isArray(t?.snapshots)?t.snapshots:[];if(!t?.ok||a.length===0)n.swfDistillSession.statusNote=t?.error||`Could not auto-detect additional frames; interact with the stage and click Capture State.`;else{let t=new Set(n.swfDistillSession.states.map(e=>e.fingerprint)),r=[];for(let e of a){if(n.swfDistillSession.states.length+r.length>=24)break;let a=i.normalizeCapturedSnapshot(e,n.swfDistillSession.states.length+r.length,n.swfDistillSession.lessonTitle);t.has(a.fingerprint)||(t.add(a.fingerprint),r.push(a))}n.swfDistillSession.states=[...n.swfDistillSession.states,...r],n.swfDistillSession.format=i.inferRecommendedFormat(n.swfDistillSession.states),n.swfDistillSession.checkpoints=i.generateEcoCheckpoints(n.swfDistillSession.states,n.swfDistillSession.lessonTitle),n.swfDistillSession.statusNote=r.length>0?`Auto-sweep captured ${r.length} distinct view${r.length===1?``:`s`} (${n.swfDistillSession.states.length} total).`:`All swept frames were already captured. Interact with buttons on stage to reach new screens.`,e&&n.swfDistillSession.states.length>0&&(n.swfDistillSession.reviewOpen=!0,n.activeDrawer=`swf`,W(!0))}}catch(e){n.swfDistillSession.statusNote=e?.message||`Auto-sweep timed out — use Capture State while interacting live.`}finally{n.swfDistillSession.isSweeping=!1,ce()}}}function ue(e){let t=e?.metrics,r=t?`${(t.nativeTotalBytes/1024).toFixed(1)} KB`:`compact`,i=t&&t.savedPercent>0?` (${t.savedPercent}% smaller than source SWF)`:``,o={id:e.id,title:e.title,stage:e.stage||`NATIVE DISTILLED`,category:`Distilled Native Lessons`,type:e.type===`Sim`?`Sim`:`Slide`,desc:`Promoted from legacy Flash into pure W3C SVG + bytecode-free AST (${r}, ${t?.stateCount||1} views, 0 B Flash bytecode).`,icon:e.type===`Sim`?`🎮`:`📑`,source:`user`,svgMarkup:e.svgMarkup,astSource:e.astSource,author:`Run-to-Convert Distiller`,version:`Native AST 1.0`,invariants:[`Pure W3C SVG`,`Zero Flash Bytecode`,`BSL & Subtitles Ready`],createdAt:Date.now(),updatedAt:Date.now()},s=C(o);s.allowed?(x(o),z(),n.launcherImportPanel=null,U(),n.activeDrawer===`swf`&&(n.activeDrawer=null,W()),c(),l(),a(o),L(`✓ Promoted "${o.title}" to Native AST (${r}${i}, 0 B Flash bytecode) — saved to Local Vault with BSL, subtitles & checkpoints active.`,`success`)):L(s.reason||`Cartridge blocked by safeguarding policy.`,`error`)}function de(e,t,r=`run`){n.swfRuntimeHealth=null;let i=(t||`imported-swf`).replace(/\.swf$/i,``).toLowerCase().replace(/[^a-z0-9_-]/g,`-`)||`flash-${Date.now().toString(36)}`,o=i.replace(/[-_]/g,` `).replace(/\b\w/g,e=>e.toUpperCase()),s=e?.metadata,l=(e?.svgMarkup?.length||0)+(e?.astSource?.length||0),u={id:i,title:`Flash: ${o}`,stage:`FLASH TRANSLATED`,category:`Imported Flash`,type:`Sim`,desc:s?`Transpiled from Flash SWF v${s.version} (${s.signature}, ${s.width}×${s.height}, ${s.shapeCount} vector shapes, ${s.frameCount} frames) into 60 FPS native SVG + AST.`:`Transpiled from legacy Adobe Flash SWF into 60 FPS deterministic vector SVG + AST.`,icon:`⚡`,source:`imported`,svgMarkup:e.svgMarkup,astSource:e.astSource,author:`Flash Archive`,version:`Flash v${s?.version||9}`,invariants:[`Legacy Vector Timeline`,`ActionScript Translation`],createdAt:Date.now(),updatedAt:Date.now()},d=C(u);if(!d.allowed)L(d.reason||`Cartridge blocked by safeguarding policy.`,`error`);else{if(x(u),n.launcherImportPanel=null,U(),(n.activeDrawer===`swf`||n.activeDrawer===`import`)&&(n.activeDrawer=null,W()),c(),a(u),r===`run-to-convert`||r===`quick-transform`){let e=Array.isArray(s?.intentLift?.takeoverSkillAst)?s.intentLift.takeoverSkillAst:[],t={"morph-mask-reveal":`Morph Mask Reveal`,"actor-phase-rig":`Multi-Phase Actor Rig`,"mode-screens":`Modal Screen States`,"arcade-wave-loop":`Arcade Wave Loop`,"arrow-mover":`Arrow-Key Actor Control`,"wasd-mover":`WASD Actor Control`,"frame-timeline":`Declarative Frame Timeline`,"state-button":`Declarative State Button`},i=new Set,a=e.map(e=>String(e||``).trim()).filter(e=>e.startsWith(`(:use-skill `)&&e.endsWith(`)`)).reduce((e,n)=>{let r=n.match(/^\(:use-skill\s+"([^"]+)"/);if(!r||!r[1])return e;let a=r[1].trim(),o=`${a}::${n}`;if(i.has(o))return e;i.add(o);let s=a.replace(/[-_]+/g,` `).replace(/\b\w/g,e=>e.toUpperCase());return e.push({id:a,label:t[a]||s,astLine:n}),e},[]);n.swfDistillSession={active:!0,reviewOpen:!1,lessonTitle:o,stageTag:`KS3 CURRICULUM`,format:s?.isActionScript3?`Slide`:`Sim`,originalSwfBytes:l,states:[],checkpoints:[],availableTakeoverSkills:a,selectedTakeoverSkills:a.map(e=>e.astLine),isCapturing:!1,isSweeping:!1,isPolishing:!1,statusNote:r===`quick-transform`?`Mounting SWF stage and running bounded Quick Transform frame sweep...`:`Live Flash stage mounted — capturing initial view. Interact with the SWF and capture each screen you want to promote.`,polishNote:null,pendingAutoAction:r===`quick-transform`?`sweep`:`capture`},ce(),n.isIframeReady&&setTimeout(()=>{if(n.pageDisposed||!n.swfDistillSession.active||!n.isStageOpen)return;let e=n.swfDistillSession.pendingAutoAction;n.swfDistillSession.pendingAutoAction=null,e===`sweep`?le(!0):e===`capture`&&B(!0)},550)}else z();if(s?.isActionScript3)L(`⚡ Imported "${u.title}" (ActionScript 3.0 / AVM2) — running offline in pure SVG (Stage3D/WebGL, Pixel Bender shaders, streaming video, and external network APIs are not supported).`,`success`);else if(r===`run-to-convert`)L(`Run-to-Convert active for "${o}" — play the live stage below and click Capture State on each screen to promote to Native AST.`,`success`);else if(r===`quick-transform`)L(`Quick Transform started for "${o}" — sweeping visible vector frames into a Native AST draft.`,`success`);else{let e=s?.strippedPreloaderFrames?` (skipped ${s.strippedPreloaderFrames} preloader frame(s) → Frame ${s.entryFrame||s.strippedPreloaderFrames+1})`:``;L(`⚡ Imported "${u.title}" into Local Vault & launched on stage${e}.`,`success`)}}}function fe(e){let t=Date.now(),r={id:e.id,title:e.title,stage:e.stage||`INTERACTIVE FILM`,category:`Interactive Films`,type:`Film`,desc:`Rescued from legacy Flash video into a pure native :type "Film" cartridge (${Math.round(e.durationSec)}s, 0 B Flash bytecode) with transparent W3C SVG overlay.`,icon:`🎬`,source:`user`,svgMarkup:e.svgMarkup,astSource:e.astSource,author:`SWF-to-Film Rescue`,version:`Film AST 1.0`,invariants:[`Pure W3C SVG Overlay`,`Zero Flash Bytecode`,`Synchronized Video Timeline`],createdAt:t,updatedAt:t};x(r),z(),n.launcherImportPanel=null,U(),c(),l(),a(r),n.activeDrawer=`film-studio`,W(!0),L(`🎬 Rescued "${r.title}" into a pure native :type "Film" cartridge (0 B Flash bytecode) — Film Studio is ready to stamp subtitles, SVG callouts & checkpoints.`,`success`)}function V(e){let t=e.kind===`crossword`?`🧩`:e.kind===`scenario-quiz`?`🎯`:`🧲`,r={id:e.id,title:e.title,stage:e.stage||`KS3 CURRICULUM`,category:`Teacher Created`,type:`App`,desc:`Built offline in Lumina Quick Builder (${e.stats}, zero inline JS).`,icon:t,source:`user`,svgMarkup:e.svgText,astSource:e.astText,author:`Lumina Quick Builder`,version:`1.0.0`,invariants:[`Pure W3C SVG`,`Zero Inline JS`,`100% Offline`],createdAt:Date.now(),updatedAt:Date.now()},i=C(r);i.allowed?(x(r),n.launcherImportPanel=null,U(),(n.activeDrawer===`import`||n.activeDrawer===`create`||n.activeDrawer===`swf`)&&(n.activeDrawer=null,W()),c(),l(),a(r),L(`✨ Built & launched "${r.title}" (${e.stats}) — saved to your Local Vault.`,`success`)):L(i.reason||`Cartridge blocked by safeguarding policy.`,`error`)}function pe(e,t){e.textContent=``;let r=document.createElement(`div`);r.style.cssText=`padding:12px; font-size:0.8rem; color:#94a3b8;`,r.textContent=`⏳ Loading Zero-Code Quick Builder...`,e.appendChild(r),ne().then(({renderQuickBuilderDrawer:r})=>{if(n.pageDisposed||!e.isConnected)return;let i=r({onLaunchBuiltCartridge:e=>V(e),onClose:t});e.replaceChildren(i)}).catch(t=>{se(e,`Quick Cartridge Builder`,t)})}function me(e,t,i){e.innerHTML=`<div style="padding:12px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Historic Flash (.swf) Transpiler...</div>`,re().then(({renderSwfTranspilerDrawer:a})=>{if(n.pageDisposed||!e.isConnected)return;let o=()=>{t===`launcher`&&n.launcherImportPanel===`swf`?U():t===`stage`&&n.activeDrawer===`swf`&&W(!0)},s=a({swfResult:u,swfRawBuffer:d,setSwfRawBuffer:e=>{d=e},swfRuntimeHealth:n.swfRuntimeHealth,setSwfResult:e=>{u=e,n.swfRuntimeHealth=null,o()},isParsingSwf:p,setIsParsingSwf:e=>{p=e,o()},swfError:m,setSwfError:e=>{m=e,o()},swfDragActive:h,setSwfDragActive:e=>{h!==e&&(h=e,o())},swfFileName:n.swfFileName,setSwfFileName:e=>{n.swfFileName=e},selectedMode:f,setSelectedMode:e=>{f=e},setCustomSvgCode:()=>{},setCustomAstCode:()=>{},postToPlayer:e=>r.postToPlayer(e),setHotReloadFlash:()=>{},onLaunchCartridge:(e,t,n)=>de(e,t,n||f),onLaunchFilmCartridge:e=>fe(e),distillReview:n.swfDistillSession.reviewOpen?{reviewOpen:!0,lessonTitle:n.swfDistillSession.lessonTitle,stageTag:n.swfDistillSession.stageTag,format:n.swfDistillSession.format,states:n.swfDistillSession.states,checkpoints:n.swfDistillSession.checkpoints,availableTakeoverSkills:n.swfDistillSession.availableTakeoverSkills,selectedTakeoverSkills:n.swfDistillSession.selectedTakeoverSkills,originalSwfBytes:n.swfDistillSession.originalSwfBytes,isPolishing:n.swfDistillSession.isPolishing,polishNote:n.swfDistillSession.polishNote}:null,onUpdateDistillReview:e=>{Object.assign(n.swfDistillSession,e),o(),ce()},onBackToLiveCapture:()=>{n.swfDistillSession.reviewOpen=!1,n.activeDrawer===`swf`&&(n.activeDrawer=null,W()),ce()},onSavePromotedCartridge:e=>ue(e),onClose:i});e.replaceChildren(s)}).catch(t=>{se(e,`Flash (.swf) Importer`,t)})}function H(e,t,r,i,a){e.innerHTML=`<div style="padding:12px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Unified Lab Importer...</div>`,R().then(({renderUnifiedImportDrawer:c})=>{if(n.pageDisposed||!e.isConnected)return;let l=c({initialTab:r,onTabChange:i,onFilesSelected:e=>o(e),onLaunchPreset:e=>{a(),s(e)},onMountQuickBuilder:e=>pe(e,a),onMountSwfStudio:e=>me(e,t,a),onClose:a});e.replaceChildren(l)}).catch(t=>{se(e,`Unified Lab Importer`,t)})}function U(){if(!t.launcherSwfMount)return;let e=!!n.launcherImportPanel;if(t.launcherImportBtn&&(t.launcherImportBtn.setAttribute(`aria-expanded`,String(e)),t.launcherImportBtn.style.background=e?`#0369a1`:`#0284c7`,t.launcherImportBtn.style.borderColor=e?`#38bdf8`:`#0284c7`),t.launcherSwfBtn&&(t.launcherSwfBtn.setAttribute(`aria-expanded`,String(n.launcherImportPanel===`swf`)),t.launcherSwfBtn.style.background=n.launcherImportPanel===`swf`?`#fef3c7`:`#fffbeb`,t.launcherSwfBtn.style.borderColor=n.launcherImportPanel===`swf`?`#b45309`:`#d97706`),!n.launcherImportPanel){t.launcherSwfMount.style.display=`none`,t.launcherSwfMount.replaceChildren();return}t.launcherSwfMount.style.display=`block`;let r=()=>{n.launcherImportPanel=null,U()},i=n.launcherImportPanel===`create`?`create`:n.launcherImportPanel===`swf`?`swf`:`auto`;H(t.launcherSwfMount,`launcher`,i,e=>{n.launcherImportPanel=e===`auto`?`import`:e,U()},r)}function W(e=!1){if(!t.drawerMount||n.activeDrawer===`diagnostics`&&!e&&j&&j.isConnected&&M===n.activePreset||n.activeDrawer===`lab-sheet`&&!e&&F&&F.isConnected&&I===n.activePreset)return;if(n.activeDrawer===`ai-tutor`&&!e&&N&&N.isConnected&&n.mountedAiTutorPreset===n.activePreset){n.mountedAiTutorHandle?.updateTelemetry(n.latestTelemetry);return}t.drawerMount.innerHTML=``,n.activeDrawer!==`diagnostics`&&(j=null,M=``),n.activeDrawer!==`ai-tutor`&&(N=null,n.mountedAiTutorHandle=null,n.mountedAiTutorPreset=``),t.aiTutorBtn&&(t.aiTutorBtn.style.background=n.activeDrawer===`ai-tutor`?`#581c87`:`#1e293b`,t.aiTutorBtn.style.borderColor=n.activeDrawer===`ai-tutor`?`#c084fc`:`#9333ea`),t.labDrawerBtn&&(t.labDrawerBtn.style.background=n.activeDrawer===`lab`?`#0369a1`:`#1e293b`,t.labDrawerBtn.style.borderColor=n.activeDrawer===`lab`?`#38bdf8`:`#0284c7`),t.filmStudioBtn&&(t.filmStudioBtn.style.background=n.activeDrawer===`film-studio`?`#0369a1`:`#1e293b`,t.filmStudioBtn.style.borderColor=n.activeDrawer===`film-studio`?`#38bdf8`:`#0284c7`,t.filmStudioBtn.style.color=n.activeDrawer===`film-studio`?`#ffffff`:`#38bdf8`),t.embedBtn&&(t.embedBtn.style.background=n.activeDrawer===`embed`?`#065f46`:`#1e293b`,t.embedBtn.style.borderColor=n.activeDrawer===`embed`?`#34d399`:`#059669`),t.shareStateBtn&&(t.shareStateBtn.style.background=n.activeDrawer===`share-state`?`#0369a1`:`#1e293b`,t.shareStateBtn.style.borderColor=n.activeDrawer===`share-state`?`#38bdf8`:`#0284c7`,t.shareStateBtn.style.color=n.activeDrawer===`share-state`?`#ffffff`:`#7dd3fc`),t.diagnosticsBtn&&(t.diagnosticsBtn.style.background=n.activeDrawer===`diagnostics`?`#14532d`:`#1e293b`,t.diagnosticsBtn.style.borderColor=n.activeDrawer===`diagnostics`?`#4ade80`:`#16a34a`);let a=n.activeDrawer===`import`||n.activeDrawer===`create`||n.activeDrawer===`swf`;if(t.openBtn&&(t.openBtn.setAttribute(`aria-expanded`,String(a)),t.openBtn.style.background=a?`#0369a1`:`#1e293b`,t.openBtn.style.borderColor=a?`#38bdf8`:`#0284c7`,t.openBtn.style.color=a?`#ffffff`:`#38bdf8`),t.swfImportBtn&&(t.swfImportBtn.style.background=n.activeDrawer===`swf`?`#78350f`:`#1e293b`,t.swfImportBtn.style.borderColor=n.activeDrawer===`swf`?`#fbbf24`:`#d97706`),!n.activeDrawer)t.drawerMount.style.display=`none`;else if(t.drawerMount.style.display=`block`,n.activeDrawer===`ai-tutor`){let e=y().find(e=>e.id===n.activePreset&&e.source!==`builtin`),i=!(!e&&ee.has(n.activePreset)&&n.lastMountedCustomPresetId!==n.activePreset),a=P(n.activePreset),o={id:n.activePreset,title:e?.title||a.label||n.activePreset,stage:e?.stage||a.stage||(i?`IMPORTED`:`CURRICULUM`),desc:e?.desc||``,source:e?.source||(i?`imported`:`builtin`),isImported:i},s=qe({isOpen:!0,onClose:()=>{n.activeDrawer=null,W()},preset:n.activePreset,cartridgeMeta:o,postToPlayer:e=>r.postToPlayer(e),latestTelemetry:n.latestTelemetry,activeQuiz:n.activeQuizContext,isAiDemonstrating:n.isAiDemonstrating,onCancelDemonstration:()=>{n.isAiDemonstrating=!1,n.mountedAiTutorHandle?.setDemonstrating(!1)}});s&&(N=s,n.mountedAiTutorHandle=s.__nanoDrawerHandle||null,n.mountedAiTutorPreset=n.activePreset,t.drawerMount.appendChild(s))}else if(n.activeDrawer===`lab`){let e=Xe({isOpen:!0,onClose:()=>{n.activeDrawer=null,W()},preset:n.activePreset});e&&t.drawerMount.appendChild(e)}else if(n.activeDrawer===`diagnostics`){let e=P(n.activePreset),i=n.autoRunEppBenchOnce;n.autoRunEppBenchOnce=!1;let a=Ct({onClose:()=>{n.activeDrawer=null,j=null,M=``,W()},presetId:n.activePreset,presetLabel:e.label,presetType:e.type||`Sim`,postToPlayer:e=>r.postToPlayer(e),benchTransport:r.benchTransport,webMcpHandle:r.getWebMcpHandle(),autoRunBenchmark:i,onAutoRunConsumed:()=>{n.autoRunEppBenchOnce=!1}});j=a,M=n.activePreset,t.drawerMount.appendChild(a)}else if(n.activeDrawer===`embed`){let e=e=>`<iframe src="${window.location.origin}${i}player.html?preset=${n.activePreset}&mode=${e}" title="Lumina Interactive Vector Player" width="800" height="480" frameborder="0" allowfullscreen></iframe>`,r=Ge({isOpen:!0,onClose:()=>{n.activeDrawer=null,W()},embedTargetMode:k,setEmbedTargetMode:e=>{k=e,W()},copiedEmbed:A,onCopyEmbedCode:()=>{A=!0,navigator.clipboard?.writeText(e(k)),W(),setTimeout(()=>{A=!1,n.activeDrawer===`embed`&&W()},2e3)},embedCode:e(k)});r&&t.drawerMount.appendChild(r)}else if(n.activeDrawer===`share-state`){let e=t.drawerMount,i=P(n.activePreset);e.innerHTML=`<div style="padding:12px 18px; font-size:0.8rem; color:#94a3b8;">Preparing offline lesson state link &amp; QR code…</div>`,T().then(({renderShareStateQrModal:t})=>{if(n.pageDisposed||n.activeDrawer!==`share-state`||!e.isConnected)return;e.replaceChildren();let a=t({presetId:n.activePreset,presetLabel:i.label||n.activePreset,captureSnapshot:async()=>(await r.postToPlayerWithAck({type:`EXPORT_LESSON_STATE`},`LESSON_STATE_EXPORTED`,4e3))?.snapshot||{presetId:n.activePreset,vars:{},scriptState:null},onClose:()=>{n.activeDrawer=null,W()}});e.appendChild(a)}).catch(t=>{Te(t)?we():!n.pageDisposed&&n.activeDrawer===`share-state`&&e.isConnected&&(e.textContent=`Could not load lesson state sharing drawer.`)})}else if(n.activeDrawer===`film-studio`){let e=t.drawerMount;e.innerHTML=`<div style="padding:12px 18px; font-size:0.8rem; color:#94a3b8;">⏳ Loading Film Overlay Studio...</div>`,oe().then(({renderFilmOverlayStudioDrawer:i})=>{if(n.pageDisposed||n.activeDrawer!==`film-studio`||!e.isConnected)return;let a=i({activePreset:n.activePreset,iframe:t.iframe,postToPlayer:e=>r.postToPlayer(e),onSaveCartridge:(e,t)=>{x(e),c(),l(),t||L(`🎬 Saved "${e.title}" to Local Vault.`,`success`)},onLaunchVideoFile:e=>o([e]),onClose:()=>{n.activeDrawer=null,W()}});e.replaceChildren(a)}).catch(t=>{se(e,`Film Overlay Studio`,t)})}else if(n.activeDrawer===`lab-sheet`){let e=t.drawerMount,r=document.createElement(`div`);r.setAttribute(`style`,`padding:12px 18px; font-size:0.8rem; color:#94a3b8;`),r.textContent=`⏳ Loading Lab Sheet & Print-to-PDF Engine…`,e.replaceChildren(r),O||=_(()=>import(`./LabSheetDrawer-CeCwOp_S.js`),__vite__mapDeps([17,18,7,0,1,19,20,21])).catch(e=>{throw O=null,e});let a=n.latestTelemetry?.variables?.clProjectIdx,o=typeof a==`number`&&Number.isFinite(a)?Math.max(0,Math.floor(a)):0;O.then(({renderLabSheetDrawer:t})=>{if(n.pageDisposed||n.activeDrawer!==`lab-sheet`||!e.isConnected)return;let r=t({presetId:n.activePreset,baseUrl:i,activeProjectIndex:o,onClose:()=>{n.activeDrawer=null,F=null,I=``,W()}});F=r,I=n.activePreset,e.replaceChildren(r)}).catch(t=>{se(e,`Lab Sheet & Print Engine`,t)})}else if(n.activeDrawer===`import`||n.activeDrawer===`create`||n.activeDrawer===`swf`){let e=document.createElement(`div`);e.style.cssText=`padding:16px 18px; color:#f8fafc;`,t.drawerMount.appendChild(e),H(e,`stage`,n.activeDrawer===`create`?`create`:n.activeDrawer===`swf`?`swf`:`auto`,e=>{n.activeDrawer=e===`auto`?`import`:e,W(!0)},()=>{n.activeDrawer=null,W()})}}function he(){d=null,j=null,N=null,F=null,I=``,n.mountedAiTutorHandle=null}return{renderActiveDrawer:W,renderLauncherImportPanel:U,renderSwfDistillerStripPanel:ce,showImportStatus:L,clearImportStatus:te,captureCurrentSwfState:B,sweepSwfStates:le,resetSwfDistillSession:z,dispose:he}}var Tt={mode:`suite`,showPresetSelector:!0,showStageBadge:!0,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!1,showDevStudio:!1,showExportSpa:!1,showExportZip:!0,showStandaloneLink:!0,showObsLink:!1,showLmsEmbed:!1,showPrintWorksheet:!0,showCopySvg:!1,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!1,showPlaybackControls:!1,showSpeedSelector:!1,showVoiceNarration:!0,showVoiceControl:!0,showLanguageSelector:!0,showSubtitles:!1,showLoopToggle:!1,showVolumeControl:!1,showPhysicsControls:!1},Et={mode:`classroom`,showPresetSelector:!0,showStageBadge:!0,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!1,showDevStudio:!1,showExportSpa:!1,showExportZip:!0,showStandaloneLink:!0,showObsLink:!1,showLmsEmbed:!1,showPrintWorksheet:!0,showCopySvg:!1,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!0,showPlaybackControls:!0,showSpeedSelector:!0,showVoiceNarration:!0,showVoiceControl:!0,showLanguageSelector:!0,showSubtitles:!0,showLoopToggle:!0,showVolumeControl:!0,showPhysicsControls:!0},Dt={mode:`student`,showPresetSelector:!0,showStageBadge:!0,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!1,showDevStudio:!1,showExportSpa:!1,showExportZip:!1,showStandaloneLink:!1,showObsLink:!1,showLmsEmbed:!1,showPrintWorksheet:!1,showCopySvg:!1,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!0,showPlaybackControls:!0,showSpeedSelector:!0,showVoiceNarration:!0,showVoiceControl:!0,showLanguageSelector:!0,showSubtitles:!0,showLoopToggle:!0,showVolumeControl:!0,showPhysicsControls:!1},Ot={mode:`broadcast`,showPresetSelector:!0,showStageBadge:!0,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!1,showDevStudio:!1,showExportSpa:!1,showExportZip:!1,showStandaloneLink:!0,showObsLink:!0,showLmsEmbed:!1,showPrintWorksheet:!1,showCopySvg:!1,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!0,showPlaybackControls:!0,showSpeedSelector:!0,showVoiceNarration:!0,showVoiceControl:!0,showLanguageSelector:!0,showSubtitles:!0,showLoopToggle:!0,showVolumeControl:!0,showPhysicsControls:!0},kt={mode:`developer`,showPresetSelector:!0,showStageBadge:!0,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!0,showDevStudio:!0,showExportSpa:!0,showExportZip:!0,showStandaloneLink:!0,showObsLink:!0,showLmsEmbed:!0,showPrintWorksheet:!0,showCopySvg:!0,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!0,showPlaybackControls:!0,showSpeedSelector:!0,showVoiceNarration:!0,showVoiceControl:!0,showLanguageSelector:!0,showSubtitles:!0,showLoopToggle:!0,showVolumeControl:!0,showPhysicsControls:!0},At={mode:`embedded`,showPresetSelector:!1,showStageBadge:!1,showInteractiveCheckpoints:!0,show3DControls:!0,showDevInspect:!1,showDevStudio:!1,showExportSpa:!1,showExportZip:!1,showStandaloneLink:!1,showObsLink:!1,showLmsEmbed:!1,showPrintWorksheet:!1,showCopySvg:!1,showThemeToggle:!0,showFullscreen:!0,showPipButton:!0,showTimelineScrubber:!0,showPlaybackControls:!0,showSpeedSelector:!1,showVoiceNarration:!0,showVoiceControl:!1,showLanguageSelector:!0,showSubtitles:!0,showLoopToggle:!0,showVolumeControl:!0,showPhysicsControls:!1},jt=`stj_player_display_config`;function Mt(e){switch(e){case`suite`:return{...Tt};case`student`:return{...Dt};case`broadcast`:return{...Ot};case`developer`:return{...kt};case`embedded`:return{...At};default:return{...Et}}}function Nt(){if(typeof window>`u`)return{...Et};try{let e=new URLSearchParams(window.location.search),t=e.get(`mode`);if(t&&[`suite`,`classroom`,`student`,`broadcast`,`developer`,`embedded`].includes(t))return Mt(t);if(e.get(`embed`)===`1`||e.get(`embedded`)===`1`)return Mt(`embedded`);if(e.get(`clean`)===`1`)return Mt(`classroom`);let n=i(jt);if(n){let e=JSON.parse(n);if(e&&typeof e==`object`)return{...e.mode?Mt(e.mode):{...Et},...e}}}catch(e){console.warn(`[PlayerConfig] Error loading saved display config:`,e)}return{...Et}}function Pt(e){let{dom:t,state:r,transport:a,drawers:o,updatePlayButtonUI:s,updateBslUi:c,updateHostIntegrityBadge:u,updatePreset:d,handleUploadedFiles:f,refreshDropdown:p,renderGrid:m}=e,h=()=>r.isStageOpen?r.stageMediaInputActive||r.swfDistillSession.active||r.activePreset.startsWith(`flash-`)||Ne(r.pendingCustomCartridge)?!0:Ne(y().find(e=>e.id===r.activePreset)):!1,g=e=>{if(!r.isStageOpen)return;let n=document.activeElement?.tagName.toLowerCase();n!==`input`&&n!==`textarea`&&n!==`select`&&(h()&&!e.ctrlKey&&!e.metaKey&&!e.altKey?((e.code===`Space`||e.code.startsWith(`Arrow`)||e.code===`Tab`||e.code===`Backspace`||e.code===`Enter`||e.code===`PageUp`||e.code===`PageDown`||e.code===`Home`||e.code===`End`)&&e.preventDefault(),e.stopImmediatePropagation(),a.postToPlayer({type:`SWF_KEY_EVENT`,kind:`keydown`,code:e.code,key:e.key,keyCode:e.keyCode,shiftKey:!!e.shiftKey,repeat:!!e.repeat})):e.key===`m`||e.key===`M`?(e.preventDefault(),t.muteBtn?.click()):e.code===`Space`&&!e.repeat&&(e.preventDefault(),t.playBtn?.click()))},v=e=>{if(!h())return;let t=document.activeElement?.tagName.toLowerCase();t!==`input`&&t!==`textarea`&&t!==`select`&&a.postToPlayer({type:`SWF_KEY_EVENT`,kind:`keyup`,code:e.code,key:e.key,keyCode:e.keyCode,shiftKey:!!e.shiftKey})},S=()=>{h()&&a.postToPlayer({type:`SWF_RELEASE_INPUTS`})};window.addEventListener(`keydown`,g,!0),window.addEventListener(`keyup`,v,!0),window.addEventListener(`blur`,S);let C=e=>{if(!r.pageDisposed&&t.container.isConnected&&e.data&&typeof e.data==`object`&&!(e.source&&t.iframe?.contentWindow&&e.source!==t.iframe.contentWindow)&&!a.resolvePendingAck(e.data)){if(e.data.type===`PLAYER_READY`){if(!r.isStageOpen)return;r.isIframeReady=!0,a.postToPlayer({type:`SET_VOICE`,enabled:!r.isMuted}),a.postToPlayer({type:`SET_MUTED`,muted:r.isMuted}),a.postToPlayer({type:`SET_GESTURE_POLICY`,policy:ye()});try{let e=Nt();e&&e.renderQuality&&a.postToPlayer({type:`SET_RENDER_QUALITY`,quality:e.renderQuality}),a.postToPlayer({type:`SET_MOTION_PREF`,smoothPieceGlide:!!e?.smoothPieceGlide})}catch{}if(r.bslActive&&(a.postToPlayer({type:`SET_BSL`,enabled:!0}),a.postToPlayer({type:`REQUEST_SUBTITLE`})),r.pendingCustomCartridge){let e=r.pendingCustomCartridge;r.pendingCustomCartridge=null,r.stageMediaInputActive=Ne(e),r.lastMountedCustomPresetId=e.id,r.lastMountedCustomAt=Date.now(),a.postToPlayer({type:`LOAD_CUSTOM_CARTRIDGE`,cartridge:e,play:!0}),a.focusPlayerStage()}else if(r.initialExternalSrc)r.initialExternalSrc=null;else if(r.activePreset&&(!e.data.preset||e.data.preset!==r.activePreset)){let e=y().find(e=>e.id===r.activePreset&&e.source!==`builtin`&&!!(e.svgMarkup||e.astSource));e?r.lastMountedCustomPresetId===e.id&&Date.now()-r.lastMountedCustomAt<4e3||(r.stageMediaInputActive=Ne(e),r.lastMountedCustomPresetId=e.id,r.lastMountedCustomAt=Date.now(),a.postToPlayer({type:`LOAD_CUSTOM_CARTRIDGE`,cartridge:e,play:!0}),a.focusPlayerStage()):a.postToPlayer({type:`SET_PRESET`,preset:r.activePreset,play:!1})}else(typeof e.data.hasMediaInput==`boolean`||typeof e.data.hasKeyBindings==`boolean`)&&(r.stageMediaInputActive=!!(e.data.hasMediaInput||e.data.hasKeyBindings),r.stageMediaInputActive&&a.focusPlayerStage());if(s(!!e.data.isPlaying),r.pendingStateHash){let t=r.pendingStateHash,n=typeof e.data.preset==`string`?z(e.data.preset):``;_(async()=>{let{decodeLessonStateWithReason:e}=await import(`./lessonStateCodec-DaT3TAWL.js`);return{decodeLessonStateWithReason:e}},[]).then(({decodeLessonStateWithReason:e})=>{if(r.pageDisposed||!r.pendingStateHash)return;let i=e(t);if(!i.ok){r.pendingStateHash=null,i.code!==`empty`&&o.showImportStatus(`⚠️ ${i.message}`,`error`);return}let s=i.state,c=z(s.presetId);c&&n&&n!==c||c&&!n&&c!==r.activePreset?d(c,!1,!1):(r.pendingStateHash=null,a.postToPlayer({type:`RESTORE_LESSON_STATE`,snapshot:s,snapMotion:!0}))}).catch(()=>{r.pendingStateHash=null})}r.swfDistillSession.active&&r.swfDistillSession.pendingAutoAction&&setTimeout(()=>{if(r.pageDisposed||!r.swfDistillSession.active||!r.isStageOpen)return;let e=r.swfDistillSession.pendingAutoAction;r.swfDistillSession.pendingAutoAction=null,e===`sweep`?o.sweepSwfStates(!0):e===`capture`&&o.captureCurrentSwfState(!0)},550),r.pendingAutoOpenStudio&&(!e.data.preset||e.data.preset===r.activePreset)&&(r.pendingAutoOpenStudio=!1,setTimeout(()=>{t.container.isConnected&&!r.pageDisposed&&(a.postToPlayer({type:`OPEN_STUDIO`,tab:`ast`}),a.focusPlayerStage())},120)),r.pendingAutoEppBench&&(!e.data.preset||e.data.preset===r.activePreset)&&(r.pendingAutoEppBench=!1,setTimeout(()=>{t.container.isConnected&&!r.pageDisposed&&(t.teacherToolsGroup&&(t.teacherToolsGroup.style.display=`inline-flex`),t.teacherToolsBtn&&(t.teacherToolsBtn.setAttribute(`aria-expanded`,`true`),t.teacherToolsBtn.style.background=`#1e293b`,t.teacherToolsBtn.style.color=`#f8fafc`,t.teacherToolsBtn.textContent=`🧰 Teacher Tools ▴`),r.activeDrawer=`diagnostics`,r.autoRunEppBenchOnce=!0,o.renderActiveDrawer(!0))},150))}if(e.data.type===`MEDIA_INPUT_STATE`&&typeof e.data.active==`boolean`&&(r.stageMediaInputActive=e.data.active,e.data.active&&r.isStageOpen&&a.focusPlayerStage()),(e.data.type===`PLAY_STATE_CHANGED`||e.data.type===`STATE_CHANGED`||e.data.type===`statechange`)&&typeof(e.data.isPlaying??e.data.playing)==`boolean`){let t=!!(e.data.isPlaying??e.data.playing);s(t)}if((e.data.type===`PRESETCHANGE`||e.data.type===`PLAYER_PRESET_CHANGED`)&&typeof e.data.preset==`string`){let t=z(e.data.preset);!(t===`welcome`&&(r.pendingCustomCartridge||r.lastMountedCustomPresetId===r.activePreset&&Date.now()-r.lastMountedCustomAt<5e3))&&t!==r.activePreset&&d(t,!0)}if(e.data.type===`INGEST_SWF_FILE`&&e.data.buffer){let t=typeof e.data.name==`string`&&e.data.name?e.data.name:`imported.swf`,n=new File([e.data.buffer],t,{type:`application/x-shockwave-flash`});f([n])}else{if(e.data.type===`CARTRIDGE_INGESTED`&&(w(e.data.cartridge&&typeof e.data.cartridge==`object`?e.data.cartridge:null),p(),m(),b()),e.data.type===`CARTRIDGE_LOAD_ERROR`&&e.data.message&&o.showImportStatus(`⚠️ Stage failed to load cartridge: ${String(e.data.message)}`,`error`),e.data.type===`SWF_RUNTIME_VERDICT`&&e.data.report&&typeof e.data.report==`object`){if(t.iframe?.contentWindow&&e.source&&e.source!==t.iframe.contentWindow)return;let n=e.data.report;r.swfRuntimeHealth=n;let i=(r.swfFileName||r.activePreset||``).replace(/\.swf$/i,``).toLowerCase();if(i&&_(async()=>{let{updateSwfHeaderUpgradeStatus:e}=await import(`./boot-core-C251ST24.js`).then(e=>e.$);return{updateSwfHeaderUpgradeStatus:e}},__vite__mapDeps([1,0])).then(({updateSwfHeaderUpgradeStatus:e})=>e(i,{runtimeHealth:n,...n.verdict===`cannot-play`?{upgradeStatus:`rejected`}:{}})).catch(()=>{}),n.verdict===`cannot-play`){let e=n.reasons?.[0]||`Stage rendered no playable Flash visuals.`;o.showImportStatus(`Cannot play this SWF (${n.vm.toUpperCase()}): ${e} Open the SWF Drawer to rescue SVG symbols or copy the Recode Brief.`,`error`)}else n.verdict===`degraded`&&n.reasons?.length&&o.showImportStatus(`Partial SWF playback (${n.vm.toUpperCase()}): ${n.reasons[0]}`,`error`);r.activeDrawer===`swf`?o.renderActiveDrawer(!0):r.launcherImportPanel===`swf`&&o.renderLauncherImportPanel()}if(e.data.type===`BRIDGE_COMMAND_ERROR`&&e.data.message&&console.warn(`[media-player] Player bridge command error:`,e.data.command,e.data.message),e.data.type===`CARTRIDGE_INTEGRITY`&&e.data.integrity){let t=typeof e.data.preset==`string`&&e.data.preset?e.data.preset:r.activePreset;z(t)===z(r.activePreset)&&u(t,e.data.integrity)}if((e.data.type===`VOICE_TOGGLE`||e.data.type===`SET_VOICE`)&&typeof e.data.enabled==`boolean`&&l(e.data.enabled),e.data.type===`BSL_STATE_CHANGED`&&typeof e.data.active==`boolean`&&(r.bslActive=e.data.active,c(e.data.active),n(e.data.active)),e.data.type===`TOGGLE_BSL`&&typeof e.data.enabled==`boolean`&&(r.bslActive=e.data.enabled,c(e.data.enabled),n(e.data.enabled)),e.data.type===`SITE_DIRECTIVE`&&e.data.directive&&typeof e.data.directive==`object`){if(t.iframe?.contentWindow&&e.source&&e.source!==t.iframe.contentWindow)return;xe(e.data.directive).then(e=>{e.ok&&e.action===`toggle_bsl`&&typeof e.detail.bslEnabled==`boolean`&&(r.bslActive=e.detail.bslEnabled,c(e.detail.bslEnabled))}).catch(()=>{})}if(e.data.type===`TELEMETRY`||e.data.type===`AST_TELEMETRY`||e.data.type===`PLAYER_TELEMETRY`){let t=e.data.telemetry||e.data.payload||e.data,n=typeof t?.sceneId==`string`?t.sceneId:``;n&&z(n)!==z(r.activePreset)&&n!==r.activePreset||(r.latestTelemetry=t,r.activeDrawer===`ai-tutor`&&r.mountedAiTutorHandle?.updateTelemetry(r.latestTelemetry))}if(e.data.type===`CONTEXT_SNAPSHOT`&&e.data.snapshot&&typeof e.data.snapshot==`object`){let t=e.data.snapshot,n=typeof t.sceneId==`string`?t.sceneId:``;n&&n!==r.activePreset&&z(n)!==z(r.activePreset)||(r.latestTelemetry||={type:`PLAYER_TELEMETRY`,sceneId:n||r.activePreset,sceneTitle:typeof t.title==`string`?t.title:void 0,sceneStage:typeof t.stage==`string`?t.stage:void 0,sceneSource:typeof t.source==`string`?t.source:void 0,isImported:typeof t.isImported==`boolean`?t.isImported:void 0,progress:typeof t.progress==`number`?t.progress:0,activeKeyframe:0,variables:t.vars&&typeof t.vars==`object`?t.vars:{},availableSelectors:Array.isArray(t.availableSelectors)?t.availableSelectors:void 0,pedagogicalHints:Array.isArray(t.pedagogicalHints)?t.pedagogicalHints:void 0,skills:Array.isArray(t.skills)?t.skills:void 0,lastUserAction:`CONTEXT_SNAPSHOT`,timestamp:Date.now()},r.activeDrawer===`ai-tutor`&&r.mountedAiTutorHandle?.updateContextSnapshot?.(t))}if(e.data.type===`AI_DEMO_START`&&(r.isAiDemonstrating=!0,r.mountedAiTutorHandle?.setDemonstrating(!0)),(e.data.type===`AI_DEMO_COMPLETE`||e.data.type===`PUPIL_PREEMPTION`)&&(r.isAiDemonstrating=!1,r.mountedAiTutorHandle?.setDemonstrating(!1)),e.data.type===`CHECKPOINT_ANSWERED`&&(!e.data.isCorrect&&e.data.prompt?(r.activeQuizContext={sceneId:typeof e.data.sceneId==`string`&&e.data.sceneId?e.data.sceneId:r.activePreset,sceneTitle:typeof e.data.sceneTitle==`string`?e.data.sceneTitle:void 0,index:Number(e.data.index||0),mode:e.data.mode===`pass-expr`?`pass-expr`:`multiple-choice`,prompt:String(e.data.prompt),options:Array.isArray(e.data.options)?e.data.options:void 0,chosenIndex:typeof e.data.chosenIdx==`number`?e.data.chosenIdx:null,chosenText:typeof e.data.selectedText==`string`?e.data.selectedText:``,answerIndex:typeof e.data.answer==`number`?e.data.answer:void 0,explanation:typeof e.data.explanation==`string`?e.data.explanation:``,distractorNudge:typeof e.data.distractorNudge==`string`?e.data.distractorNudge:``,autoAsk:!1},r.activeDrawer===`ai-tutor`&&r.mountedAiTutorHandle&&r.mountedAiTutorHandle.askCheckpoint(r.activeQuizContext,!1)):e.data.isCorrect&&(r.activeQuizContext=null)),(e.data.type===`ASK_NANO_CHECKPOINT`||e.data.type===`OPEN_NANO_TUTOR`)&&(r.activeQuizContext={sceneId:typeof e.data.sceneId==`string`&&e.data.sceneId?e.data.sceneId:r.activePreset,sceneTitle:typeof e.data.sceneTitle==`string`?e.data.sceneTitle:void 0,index:Number(e.data.index||0),mode:e.data.mode===`pass-expr`?`pass-expr`:`multiple-choice`,prompt:String(e.data.prompt||``),options:Array.isArray(e.data.options)?e.data.options:void 0,chosenIndex:typeof e.data.chosenIndex==`number`?e.data.chosenIndex:null,chosenText:typeof e.data.chosenText==`string`?e.data.chosenText:``,answerIndex:typeof e.data.answerIndex==`number`?e.data.answerIndex:void 0,correctText:typeof e.data.correctText==`string`?e.data.correctText:``,explanation:typeof e.data.explanation==`string`?e.data.explanation:``,distractorNudge:typeof e.data.distractorNudge==`string`?e.data.distractorNudge:``,passExpr:typeof e.data.passExpr==`string`?e.data.passExpr:``,targetSelector:typeof e.data.targetSelector==`string`?e.data.targetSelector:``,vars:e.data.vars&&typeof e.data.vars==`object`?e.data.vars:void 0,computed:e.data.computed&&typeof e.data.computed==`object`?e.data.computed:void 0,progress:typeof e.data.progress==`number`?e.data.progress:void 0,autoAsk:e.data.autoAsk!==!1},r.activeDrawer===`ai-tutor`&&r.mountedAiTutorHandle&&r.mountedAiTutorPreset===r.activePreset?r.mountedAiTutorHandle.askCheckpoint(r.activeQuizContext,r.activeQuizContext.autoAsk!==!1):(r.activeDrawer=`ai-tutor`,o.renderActiveDrawer(!0))),e.data.type,(e.data.type===`LOG_JOTTER_CSV`||e.data.type===`JOTTER_CSV_RESPONSE`)&&typeof e.data.csv==`string`){let n=typeof e.data.sceneId==`string`?e.data.sceneId:r.activePreset,i=Number(e.data.rowCount||1),a=typeof e.data.nodePath==`string`?e.data.nodePath:`lab/${n}`;if(Ee(n,e.data.csv,a).then(()=>{t.logCsvBtn&&(t.logCsvBtn.textContent=`✓ Saved ${i} rows to Jotter`,t.logCsvBtn.style.background=`#065f46`,t.logCsvBtn.style.borderColor=`#10b981`,t.logCsvBtn.style.color=`#ffffff`,setTimeout(()=>{t.logCsvBtn&&(t.logCsvBtn.textContent=`📊 Save Results to Jotter`,t.logCsvBtn.style.background=`#1e293b`,t.logCsvBtn.style.borderColor=`#0284c7`,t.logCsvBtn.style.color=`#38bdf8`)},2400))}).catch(()=>{}),e.data.download)try{let t=new Blob([e.data.csv],{type:`text/csv;charset=utf-8;`}),r=URL.createObjectURL(t),i=document.createElement(`a`);i.href=r,i.download=`${n||`lab`}-data.csv`,document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(r),1e3)}catch{}}if(e.data.type===`SAVE_REMIX_CARTRIDGE`&&e.data.cartridge){let n=e.data.cartridge,i=typeof e.data.exportMode==`string`?e.data.exportMode:`vault`;if(n.id&&n.astSource&&n.svgMarkup){let e={id:n.id,title:n.title||n.id,stage:n.stage||`CUSTOM REMIX`,type:n.type||`Sim`,category:n.category||`Student Remixes`,desc:n.desc||`Custom student remix saved offline.`,icon:n.icon||`🧪`,source:`user`,svgMarkup:n.svgMarkup,astSource:n.astSource,createdAt:n.createdAt||Date.now(),updatedAt:Date.now()};x(e),r.activePreset=e.id,t.titleEl&&(t.titleEl.textContent=e.title),t.stageBadgeEl&&(t.stageBadgeEl.textContent=e.stage),t.typeBadgeEl&&(t.typeBadgeEl.textContent=e.type||`Sim`),u(e.id,null),p(),m();let o=new URL(window.location.href);o.searchParams.set(`preset`,e.id),window.history.replaceState({},``,o.toString()),_(async()=>{let{saveRemixDuoToNominatedFolder:e,downloadAstbBinary:t}=await import(`./localCartridgeBuilder-DeLtR5Vz.js`).then(e=>e.t);return{saveRemixDuoToNominatedFolder:e,downloadAstbBinary:t}},__vite__mapDeps([8,0,7,9,1])).then(async({saveRemixDuoToNominatedFolder:n,downloadAstbBinary:r})=>{let o=await n({id:e.id,astText:e.astSource||``,svgText:e.svgMarkup||``});i===`astb`&&r(o.artifact.id,o.artifact.astbData);let s=o.wroteToFolder&&o.folderName?`✓ Saved ${e.id}.ast + .svg + bytecode/.astb into "${o.folderName}" & Vault!`:i===`astb`?`⚡ Compiled & downloaded ${o.artifact.id}.astb (${o.artifact.bytecodeBytes} B)`:`✓ Saved "${e.title}" to offline Vault!`;if(a.postToPlayer({type:`REMIX_SAVED_ACK`,message:s}),t.remixCodeBtn){let n=t.remixCodeBtn.textContent;t.remixCodeBtn.textContent=`✓ Saved ${e.id}`,t.remixCodeBtn.style.background=`#065f46`,setTimeout(()=>{t.remixCodeBtn&&(t.remixCodeBtn.textContent=n||`💻 Remix & Code`,t.remixCodeBtn.style.background=`#1e293b`)},2600)}}).catch(()=>{})}}if(e.data.type===`NANO_REMIX_REQUEST`&&e.data.context){let t=e.data.context,n=y().find(e=>e.id===r.activePreset&&e.source!==`builtin`),i=!!(t.isImported??(t.source?t.source!==`builtin`:n||!ee.has(r.activePreset))),o={...t,source:t.source||n?.source||(i?`imported`:`builtin`),isImported:i};_(async()=>{let{promptAiRemixAssistant:e}=await import(`./nanoRemixCopilot-LiJ24zDO.js`);return{promptAiRemixAssistant:e}},__vite__mapDeps([22,0,1])).then(async({promptAiRemixAssistant:e})=>{let t=await e(o);a.postToPlayer({type:`NANO_REMIX_RESULT`,proposal:t})}).catch(e=>{a.postToPlayer({type:`NANO_REMIX_RESULT`,proposal:{requestId:o.requestId,mode:`advice_only`,explanation:`Could not reach Nano Remix Co-Pilot: ${e?.message||`offline error`}`,engineUsed:`deterministic-remix`}})})}}}};window.addEventListener(`message`,C);let T=e=>{!r.pageDisposed&&t.container.isConnected&&e.detail&&(e.detail.key===`app_perf_hud_enabled`||e.detail.key===`app_hud_verbosity`||e.detail.key===`app_frame_budget_alert`)&&(a.postToPlayer({type:`SET_PERF_HUD`,enabled:i(`app_perf_hud_enabled`)===`true`,mode:i(`app_hud_verbosity`)||`minimal`,strictAlarm:i(`app_frame_budget_alert`)===`true`}),r.activeDrawer===`diagnostics`&&o.renderActiveDrawer())};window.addEventListener(`app-setting-changed`,T);let E=()=>{!r.pageDisposed&&t.container.isConnected&&(p(),m())};return window.addEventListener(`cartridges_updated`,E),{isSwfStageInputActive:h,dispose(){window.removeEventListener(`keydown`,g,!0),window.removeEventListener(`keyup`,v,!0),window.removeEventListener(`blur`,S),window.removeEventListener(`message`,C),window.removeEventListener(`app-setting-changed`,T),window.removeEventListener(`cartridges_updated`,E)}}}function Ft(){let i=f(),l=document.createElement(`div`);l.className=`ast-media-player-container`,l.style.cssText=`max-width: 1200px; margin: 0 auto; padding: 1.5rem 1rem 3rem;`;let u=new URLSearchParams(window.location.search),p=window.location.pathname.match(/\/c\/([a-z0-9_-]+)\/?$/i),h=u.get(`preset`)||u.get(`app`)||(p?decodeURIComponent(p[1]):null),_=e=>{if(!e||typeof e!=`string`)return null;let t=e.trim();if(!t)return null;try{let e=new URL(t,window.location.href);return e.protocol!==`http:`&&e.protocol!==`https:`||e.origin!==window.location.origin?null:`${e.pathname}${e.search}${e.hash}`}catch{return null}},b=u.get(`src`)||u.get(`file`),x=_(b),C=!(!b||x),w=!h&&x&&x.includes(`lumina-architecture`)?`lumina-architecture`:z(h),k=!h&&(e=>!!(e&&/^[^?#]+\.swf(?:[?#].*)?$/i.test(e.trim())))(x)?x:null,ee=h||k?null:x,L=u.get(`epp-bench`)===`1`||u.get(`epp-bench`)===`true`,R=(u.get(`tool`)||u.get(`drawer`)||``).toLowerCase(),ie=R===`create`||R===`creator`||R===`studio`,B=R===`lab`,le=(u.get(`import`)||``).toLowerCase(),ue=typeof window<`u`&&window.location.hash||``,de=ue.includes(`st=v2.`)?ue:null,fe=!!(h||x||L||ie||B||de);u.get(`bsl`)===`1`&&!v()&&n(!0);let V={activePreset:w,isStageOpen:fe,isIframeReady:!1,pageDisposed:!1,stageMediaInputActive:!1,pendingCustomCartridge:null,lastMountedCustomPresetId:null,lastMountedCustomAt:0,pendingExternalSwfUrl:k,initialExternalSrc:ee,pendingAutoEppBench:L,pendingAutoOpenStudio:ie,pendingStateHash:de,activeDrawer:B?`lab`:null,launcherImportPanel:!fe&&(le===`create`||R===`create`)?`create`:!fe&&(le===`swf`||R===`swf`)?`swf`:!fe&&(le===`1`||le===`any`||le===`true`)?`import`:null,bslActive:v(),isMuted:!(c()&&o()),latestTelemetry:null,activeQuizContext:null,isAiDemonstrating:!1,autoRunEppBenchOnce:!1,mountedAiTutorHandle:null,mountedAiTutorPreset:``,swfFileName:`imported-swf`,swfRuntimeHealth:null,swfDistillSession:Me()},pe=[`All`,`Games`,`Science`,`Maths`,`Catholic`,`English`,`Computing`,`Languages`,`Geography`],me=u.get(`subject`)||``,H=pe.find(e=>e.toLowerCase()===me.toLowerCase())||`All`,U=`All`,W=`All`,he=!1,ge=``,_e=null,ve=P(V.activePreset);l.innerHTML=Oe({base:i,activePreset:V.activePreset,meta:ve,isStageOpen:V.isStageOpen&&!V.pendingExternalSwfUrl,bslActive:V.bslActive,isMuted:V.isMuted,initialExternalSrc:V.initialExternalSrc,activeSubject:H,activeFormat:U});let G={container:l,stageShell:l.querySelector(`#player-stage-shell`),catalogSection:l.querySelector(`#labs-catalog-section`),backToGridBtn:l.querySelector(`#player-btn-back-to-grid`),breadcrumbLabsBtn:l.querySelector(`#player-breadcrumb-labs`),breadcrumbCreateBtn:l.querySelector(`#player-breadcrumb-create`),breadcrumbSwfBtn:l.querySelector(`#player-breadcrumb-swf`),breadcrumbSepEl:l.querySelector(`#player-breadcrumb-sep`),breadcrumbActiveEl:l.querySelector(`#player-breadcrumb-active`),launcherImportBtn:l.querySelector(`#launcher-btn-import`),launcherSwfBtn:l.querySelector(`#launcher-btn-swf-import`),launcherSwfMount:l.querySelector(`#launcher-swf-mount-point`),importStatusEl:l.querySelector(`#player-import-status`),importStatusTextEl:l.querySelector(`#player-import-status-text`),importStatusCloseBtn:l.querySelector(`#player-import-status-close`),iframe:l.querySelector(`#ast-player-iframe`),select:l.querySelector(`#player-sim-selector`),titleEl:l.querySelector(`#player-active-title`),stageBadgeEl:l.querySelector(`#player-active-stage-badge`),typeBadgeEl:l.querySelector(`#player-active-type-badge`),integrityBadgeEl:l.querySelector(`#player-integrity-badge`),integrityReadoutEl:l.querySelector(`#player-integrity-readout`),integrityReadoutBodyEl:l.querySelector(`#player-integrity-readout-body`),integrityReadoutCloseBtn:l.querySelector(`#player-integrity-readout-close`),playBtn:l.querySelector(`#player-btn-play`),playIcon:l.querySelector(`#player-play-icon`),playText:l.querySelector(`#player-play-text`),resetBtn:l.querySelector(`#player-btn-reset`),muteBtn:l.querySelector(`#player-btn-mute`),bslBtn:l.querySelector(`#player-btn-bsl`),aiTutorBtn:l.querySelector(`#player-btn-ai-tutor`),labDrawerBtn:l.querySelector(`#player-btn-lab-drawer`),remixCodeBtn:l.querySelector(`#player-btn-remix-code`),filmStudioBtn:l.querySelector(`#player-btn-film-studio`),diagnosticsBtn:l.querySelector(`#player-btn-diagnostics`),teacherToolsBtn:l.querySelector(`#player-btn-teacher-tools`),teacherToolsGroup:l.querySelector(`#player-teacher-tools-group`),logCsvBtn:l.querySelector(`#player-btn-log-csv`),labSheetBtn:l.querySelector(`#player-btn-lab-sheet`),shareStateBtn:l.querySelector(`#player-btn-share-state`),openBtn:l.querySelector(`#player-btn-open`),swfImportBtn:l.querySelector(`#player-btn-swf-import`),embedBtn:l.querySelector(`#player-btn-embed`),exportAirgapBtn:l.querySelector(`#player-btn-export-airgap`),drawerMount:l.querySelector(`#player-drawer-mount-point`),swfDistillerStripMount:l.querySelector(`#player-swf-distiller-strip`),fileInputHidden:l.querySelector(`#media-player-file-input`),fullscreenBtn:l.querySelector(`#player-btn-fullscreen`),searchInput:l.querySelector(`#cartridge-search-input`),stageFilterSelect:l.querySelector(`#stage-filter-select`),includeNonMediaCheckbox:l.querySelector(`#toggle-include-nonmedia`),clearFiltersBtn:l.querySelector(`#btn-clear-catalog-filters`),resultsSummaryEl:l.querySelector(`#catalog-results-summary`),recentStripEl:l.querySelector(`#recent-labs-strip`),gridContainer:l.querySelector(`#cartridges-grid`),catButtons:l.querySelectorAll(`.cat-pill-btn`),formatButtons:l.querySelectorAll(`.format-filter-btn`),iframeWrapper:l.querySelector(`#player-iframe-wrapper`),dropOverlayEl:l.querySelector(`#player-drop-overlay`)},K=We({container:l,iframe:G.iframe,state:V,onLoadPreset:(e,t)=>Fe(e,t),onOpenTutorDrawer:e=>{V.activeDrawer=`ai-tutor`,q.renderActiveDrawer(!0),e&&V.mountedAiTutorHandle&&V.mountedAiTutorHandle.askQuestion(e,!1)}}),q=wt({dom:G,state:V,transport:K,base:i,launchCustomCartridge:J,onUploadFiles:e=>{Ie(e)},onLaunchPreset:e=>{Fe(e)},refreshDropdown:Ce,renderGrid:X}),ye=Pt({dom:G,state:V,transport:K,drawers:q,updatePlayButtonUI:be,updateBslUi:Se,updateHostIntegrityBadge:Te,updatePreset:Fe,handleUploadedFiles:Ie,refreshDropdown:Ce,renderGrid:X});function be(e){G.playBtn&&(e?(G.playBtn.style.background=`#2563eb`,G.playBtn.style.borderColor=`#38bdf8`,G.playBtn.title=`Pause simulation loop (Spacebar)`,G.playIcon&&(G.playIcon.textContent=`⏸`),G.playText&&(G.playText.textContent=`Pause`)):(G.playBtn.style.background=`#16a34a`,G.playBtn.style.borderColor=`#22c55e`,G.playBtn.title=`Play simulation loop (Spacebar)`,G.playIcon&&(G.playIcon.textContent=`▶`),G.playText&&(G.playText.textContent=`Play`)))}function xe(e){G.muteBtn&&(G.muteBtn.style.background=e?`#451a03`:`#1e293b`,G.muteBtn.style.borderColor=e?`#d97706`:`#334155`,G.muteBtn.title=e?`Unmute simulation audio (M)`:`Mute simulation audio (M)`);let t=l.querySelector(`#player-mute-icon`),n=l.querySelector(`#player-mute-text`);t&&(t.textContent=e?`🔇`:`🔊`),n&&(n.textContent=e?`Muted`:`Audio ON`)}function Se(e){G.bslBtn&&(G.bslBtn.textContent=`🖐️ BSL Signing: ${e?`ON`:`OFF`}`,G.bslBtn.style.background=e?`#0369a1`:`#1e293b`,G.bslBtn.style.borderColor=e?`#38bdf8`:`#334155`)}function Ce(){G.select&&(G.select.replaceChildren(ae(V.activePreset)),G.select.value=V.activePreset)}Ce();function we(e,t){G.integrityReadoutBodyEl&&G.integrityReadoutBodyEl.replaceChildren(ne(e,t))}function Te(e,t){if(!G.integrityBadgeEl)return;let n=z(e),r=y().some(e=>e.id===n&&e.source!==`builtin`),i=T(n);_e=t||null;let a=t?.status||(i&&r?`tampered`:i?`verified-native`:`unverified-external`),o=g().brand.authorityName||`Verified Curriculum`;if(a===`verified-native`){let e=(t?.shortHash||i?.seal||``).slice(0,6);G.integrityBadgeEl.textContent=e?`🛡️ ${o} • ${e}`:`🛡️ ${o}`,G.integrityBadgeEl.style.background=`rgba(16,185,129,0.16)`,G.integrityBadgeEl.style.color=`#34d399`,G.integrityBadgeEl.style.borderColor=`rgba(16,185,129,0.45)`,G.integrityBadgeEl.title=t?.badgeTooltip||`Verified ${o} Cartridge (${i?.title||n}) • Authority Seal: ${O(i?.seal||``)} — Click to inspect SHA-256 digests`}else if(a===`tampered`){let e=(t?.shortHash||i?.seal||``).slice(0,6);G.integrityBadgeEl.textContent=e?`✎ Altered • ${e}`:`✎ Altered`,G.integrityBadgeEl.style.background=`rgba(245,158,11,0.18)`,G.integrityBadgeEl.style.color=`#fbbf24`,G.integrityBadgeEl.style.borderColor=`rgba(245,158,11,0.5)`,G.integrityBadgeEl.title=t?.badgeTooltip||`Altered / Remixed Cartridge (${n}) — Live SHA-256 differs from ${o} seal. Click to inspect.`}else G.integrityBadgeEl.textContent=`◈ Custom / Vault`,G.integrityBadgeEl.style.background=`rgba(148,163,184,0.16)`,G.integrityBadgeEl.style.color=`#cbd5e1`,G.integrityBadgeEl.style.borderColor=`rgba(148,163,184,0.4)`,G.integrityBadgeEl.title=t?.badgeTooltip||`Custom or external cartridge (${n}) — Click to inspect SHA-256 provenance`;we(n,t||(r&&i?{status:`tampered`,seal:i.seal}:null))}function Ee(e){G.stageShell&&(G.stageShell.style.display=V.isStageOpen?`block`:`none`),G.catalogSection&&(G.catalogSection.style.display=V.isStageOpen?`none`:`block`);let t=l.querySelector(`#catholic-sanctuary-banner`);if(t){let n=e||P(V.activePreset);t.style.display=V.isStageOpen&&te(n)?`flex`:`none`}G.breadcrumbLabsBtn&&(G.breadcrumbLabsBtn.style.cursor=V.isStageOpen?`pointer`:`default`,G.breadcrumbLabsBtn.style.textDecoration=V.isStageOpen?`underline`:`none`),G.breadcrumbSepEl&&(G.breadcrumbSepEl.style.display=V.isStageOpen?`inline`:`none`),G.breadcrumbActiveEl&&(G.breadcrumbActiveEl.style.display=V.isStageOpen?`inline`:`none`,e&&(G.breadcrumbActiveEl.textContent=e.label))}function Pe(e=!0){if(V.isStageOpen){if(V.isStageOpen=!1,V.isIframeReady=!1,V.pendingCustomCartridge=null,V.stageMediaInputActive=!1,V.initialExternalSrc=null,V.activeDrawer=null,q.renderActiveDrawer(),q.resetSwfDistillSession(),G.integrityReadoutEl&&(G.integrityReadoutEl.style.display=`none`),G.iframe&&(G.iframe.src=`about:blank`),be(!1),Ee(),e){let e=new URL(window.location.href);/\/c\/[a-z0-9_-]+\/?$/i.test(e.pathname)&&(e.pathname=`${i}media-player/`),e.searchParams.delete(`preset`),e.searchParams.delete(`app`),e.searchParams.delete(`src`),e.searchParams.delete(`file`),window.history.pushState({launcher:!0},``,e.toString())}X(),requestAnimationFrame(()=>{window.scrollY>0&&window.scrollTo({top:0,behavior:`smooth`})})}}function Fe(e,t=!1,n=!0){if(e===`__custom_find__`||e===`__open_local__`)return;let r=z(e),a=V.activePreset,o=V.isStageOpen;V.isStageOpen=!0,r!==a&&(V.latestTelemetry=null,V.activeQuizContext=null),V.activePreset=r,ce(r);let s=P(r);G.titleEl&&(G.titleEl.textContent=s.label),G.stageBadgeEl&&(G.stageBadgeEl.textContent=s.stage),G.typeBadgeEl&&(G.typeBadgeEl.textContent=s.type||`Sim`),Te(r,null),G.select&&(F(s)?Ce():G.select.value=r),Ee(s),V.initialExternalSrc=null;let c=y().find(e=>e.id===r&&e.source!==`builtin`&&!!(e.svgMarkup||e.astSource||e.astbBase64))||null,l=t&&r===a&&V.stageMediaInputActive;V.stageMediaInputActive=l||!!(Ne(c)||Ne(V.pendingCustomCartridge)||r.startsWith(`flash-`)),!c&&r!==`lumina-architecture`&&S(r,T(r)?.seal).catch(()=>{});let u=!G.iframe||!G.iframe.src||G.iframe.src===`about:blank`||G.iframe.getAttribute(`src`)===`about:blank`;!t&&V.isIframeReady&&!u&&G.iframe&&G.iframe.contentWindow?(c?(V.lastMountedCustomPresetId=c.id,V.lastMountedCustomAt=Date.now(),K.postToPlayer({type:`LOAD_CUSTOM_CARTRIDGE`,cartridge:c,play:!0})):K.postToPlayer({type:`SET_PRESET`,preset:r,play:!0}),K.focusPlayerStage()):G.iframe&&(u||!V.isIframeReady)&&(V.isIframeReady=!1,c&&!V.pendingCustomCartridge&&(V.pendingCustomCartridge=c),G.iframe.src=M(i,r,V.bslActive,null,!!(c||V.pendingCustomCartridge))),d({subtitle:`${s.label}. ${s.stage}`,isSpeaking:!0}),K.refreshWebMcpRegistration(),V.activeDrawer&&q.renderActiveDrawer();let f=new URL(window.location.href);f.searchParams.delete(`src`),f.searchParams.delete(`file`),f.searchParams.delete(`app`),/\/c\/[a-z0-9_-]+\/?$/i.test(f.pathname)?(f.pathname=`${i}c/${encodeURIComponent(r)}/`,f.searchParams.delete(`preset`)):f.searchParams.set(`preset`,r),!o&&n?window.history.pushState({preset:r},``,f.toString()):window.history.replaceState({preset:r},``,f.toString()),X(),o||requestAnimationFrame(()=>{window.scrollY>0&&window.scrollTo({top:0,behavior:`smooth`})})}function J(e){let t=!!(V.isIframeReady&&G.iframe?.contentWindow&&G.iframe.getAttribute(`src`)!==`about:blank`);V.latestTelemetry=null,V.activeQuizContext=null,V.lastMountedCustomPresetId=e.id,V.lastMountedCustomAt=Date.now(),V.stageMediaInputActive=Ne(e),t||(V.pendingCustomCartridge=e),Fe(e.id,!0),t&&G.iframe?.contentWindow&&(G.iframe.contentWindow.postMessage({type:`LOAD_CUSTOM_CARTRIDGE`,cartridge:e,play:!0},`*`),K.focusPlayerStage()),V.activeDrawer===`ai-tutor`&&q.renderActiveDrawer(!0)}async function Ie(e){q.clearImportStatus();try{let t=await ke(e);if(t&&t.cartridge){let e=t.cartridge;V.launcherImportPanel=null,q.renderLauncherImportPanel(),(V.activeDrawer===`import`||V.activeDrawer===`create`||V.activeDrawer===`swf`)&&(V.activeDrawer=null,q.renderActiveDrawer()),Ce(),X(),J(e),(t.detectedFormat===`film-video`||t.detectedFormat===`swf-film-duo`)&&(V.activeDrawer=`film-studio`,q.renderActiveDrawer(!0)),q.showImportStatus(t.summary,`success`)}else q.showImportStatus(`Unsupported file format. Drop or choose .astb, .ast, .ast.svg, .svg, Video (.mp4, .webm), Flash (.swf), or Cartridge (.json).`,`error`)}catch(e){console.error(`[media-player] Error ingesting uploaded files:`,e),q.showImportStatus(`Import failed: ${e?.message||`Could not parse the selected file.`}`,`error`)}}async function Le(e){try{let t=_(e);if(!t){q.showImportStatus(`External remote URLs are blocked to keep the portal offline-safe. Download the .swf file and drop it into Import Any Lab instead.`,`error`);return}q.showImportStatus(`⚡ Fetching & transpiling local Flash SWF (${t})...`,`success`);let n=await fetch(t);if(!n.ok)throw Error(`HTTP ${n.status} fetching ${t}`);let r=await n.arrayBuffer(),i=t.split(/[?#]/)[0].split(`/`).pop()||`imported.swf`;await Ie([new File([r],i.endsWith(`.swf`)?i:`${i}.swf`,{type:`application/x-shockwave-flash`})])}catch(t){console.error(`[media-player] Failed loading local SWF URL:`,e,t),q.showImportStatus(`Could not load Flash SWF: ${t?.message||`fetch error`}`,`error`)}}function Y(){if(!G.recentStripEl)return;let e=re().filter(e=>!V.isStageOpen||e!==V.activePreset),t=new Map;for(let e of se(!0))t.has(e.id)||t.set(e.id,e);let n=e.map(e=>t.get(e)||oe.find(t=>t.id===e)).filter(e=>!!e).slice(0,4);if(n.length===0){G.recentStripEl.style.display=`none`,G.recentStripEl.replaceChildren();return}G.recentStripEl.style.display=`flex`;let r=document.createDocumentFragment(),i=document.createElement(`span`);i.style.cssText=`color:#64748b; font-weight:700;`,i.textContent=`Recently opened:`,r.appendChild(i);for(let e of n){let t=document.createElement(`button`);t.type=`button`,t.className=`recent-lab-btn`,t.setAttribute(`data-id`,e.id),t.style.cssText=`padding:3px 10px; border-radius:6px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:600; cursor:pointer; max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;`,t.textContent=e.label,t.addEventListener(`click`,()=>Fe(e.id)),r.appendChild(t)}G.recentStripEl.replaceChildren(r)}function Re(){G.catButtons.forEach(e=>{let t=e.getAttribute(`data-cat`)===H;e.style.background=t?`#ffffff`:`transparent`,e.style.color=t?`#0f172a`:`#475569`,e.style.boxShadow=t?`0 1px 3px rgba(15,23,42,0.1)`:`none`})}function ze(){G.formatButtons.forEach(e=>{let t=e.getAttribute(`data-format`)===U;e.style.background=t?`#e0f2fe`:`#f8fafc`,e.style.color=t?`#0369a1`:`#475569`,e.style.borderColor=t?`#0284c7`:`#e2e8f0`})}function X(){if(!G.gridContainer)return;Y();let e=ge.toLowerCase().trim(),t=se(he),n=t.filter(t=>{let n=H===`All`||(H===`Games`?I(t):N(t)===H),r=!0;U===`3D`?r=!!t.has3D:U!==`All`&&(r=(t.type||`Sim`)===U);let i=A(t,W),a=!e||t.label.toLowerCase().includes(e)||t.stage.toLowerCase().includes(e)||t.id.toLowerCase().includes(e)||(t.subject||``).toLowerCase().includes(e)||(t.oakUnit||``).toLowerCase().includes(e);return n&&r&&i&&a}),r=!!(e||H!==`All`||U!==`All`||W!==`All`||he);if(G.clearFiltersBtn&&(G.clearFiltersBtn.style.display=r?`inline-block`:`none`),G.resultsSummaryEl){let e=he?`activities (including recall data & docs)`:`visual labs & lessons`,r=E().slice(0,8),i=g().brand.authorityName||`Verified Curriculum`;G.resultsSummaryEl.textContent=`Showing ${n.length} of ${t.length} ${e} · 🛡️ ${D()} Verified to ${i} (Master SHA-256: ${r}…)`}G.gridContainer.replaceChildren(j({filtered:n,isStageOpen:V.isStageOpen,activePreset:V.activePreset,activeSubject:H})),n.length!==0&&(G.gridContainer.querySelectorAll(`.subject-focus-btn`).forEach(e=>{e.addEventListener(`click`,t=>{t.preventDefault(),t.stopPropagation(),H=e.getAttribute(`data-focus-subject`)||`All`,Re(),X()})}),G.gridContainer.querySelectorAll(`.cartridge-card`).forEach(e=>{let t=()=>{Ae(G.iframe);let t=e.getAttribute(`data-id`);t&&Fe(t)};e.addEventListener(`click`,t),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})}))}G.iframe?.addEventListener(`load`,()=>{V.isIframeReady=!0;let t=e();if(t&&t!==`en`)try{G.iframe.contentWindow?.postMessage({type:`SET_LANGUAGE`,lang:t},`*`)}catch{}});let Be=()=>{let e=new URLSearchParams(window.location.search),t=e.get(`preset`)||e.get(`app`),n=_(e.get(`src`)||e.get(`file`));t?Fe(t,!1,!1):n?(V.isStageOpen=!0,V.initialExternalSrc=n,V.isIframeReady=!1,Ee(),G.iframe&&(G.iframe.src=M(i,V.activePreset,V.bslActive,n))):V.isStageOpen&&Pe(!1)};window.addEventListener(`popstate`,Be);let Ve=r(e=>{V.pageDisposed||V.bslActive!==e&&(V.bslActive=e,Se(e),K.postToPlayer({type:`SET_BSL`,enabled:e}),e&&V.isStageOpen&&K.postToPlayer({type:`REQUEST_SUBTITLE`}))}),He=t(e=>{if(!V.pageDisposed)try{let t=!e;V.isMuted=t,xe(t),K.postToPlayer({type:`SET_VOICE`,enabled:e}),K.postToPlayer({type:`SET_MUTED`,muted:t})}catch{}}),Ue=!1,Ge=null,Ke=()=>{V.pageDisposed||(V.pageDisposed=!0,ye.dispose(),q.dispose(),K.dispose(),typeof Ve==`function`&&Ve(),typeof He==`function`&&He(),Ge?.disconnect(),Ge=null,window.removeEventListener(`pagehide`,Ke),window.removeEventListener(`popstate`,Be))};if(window.addEventListener(`pagehide`,Ke,{once:!0}),typeof MutationObserver<`u`&&typeof document<`u`&&document.body&&(Ge=new MutationObserver(()=>{l.isConnected?Ue=!0:Ue&&Ke()}),Ge.observe(document.body,{childList:!0,subtree:!0})),G.integrityBadgeEl?.addEventListener(`click`,()=>{if(!G.integrityReadoutEl)return;let e=G.integrityReadoutEl.style.display===`none`;we(V.activePreset,_e),G.integrityReadoutEl.style.display=e?`flex`:`none`}),G.integrityReadoutCloseBtn?.addEventListener(`click`,()=>{G.integrityReadoutEl&&(G.integrityReadoutEl.style.display=`none`)}),G.backToGridBtn?.addEventListener(`click`,()=>Pe(!0)),G.breadcrumbLabsBtn?.addEventListener(`click`,()=>{V.isStageOpen&&Pe(!0)}),G.breadcrumbCreateBtn?.addEventListener(`click`,()=>{V.isStageOpen?(K.postToPlayer({type:`OPEN_STUDIO`,tab:`ast`}),K.focusPlayerStage()):(V.pendingAutoOpenStudio=!0,Fe(V.activePreset))}),G.breadcrumbSwfBtn?.addEventListener(`click`,()=>{V.isStageOpen?(V.activeDrawer=V.activeDrawer===`swf`?null:`swf`,q.renderActiveDrawer()):(V.launcherImportPanel=V.launcherImportPanel===`swf`?null:`swf`,q.renderLauncherImportPanel())}),G.launcherImportBtn?.addEventListener(`click`,()=>{V.launcherImportPanel=V.launcherImportPanel?null:`import`,q.renderLauncherImportPanel()}),G.launcherSwfBtn?.addEventListener(`click`,()=>{V.launcherImportPanel=V.launcherImportPanel===`swf`?null:`swf`,q.renderLauncherImportPanel()}),G.select?.addEventListener(`change`,e=>{let t=e.target.value;t===`__open_local__`?(G.select.value=V.activePreset,V.activeDrawer=`import`,q.renderActiveDrawer()):t===`__custom_find__`?(G.select.value=V.activePreset,Pe(!0),G.searchInput?.focus()):Fe(t),G.select.blur()}),G.openBtn?.addEventListener(`click`,e=>{if(e.shiftKey){G.fileInputHidden?.click();return}let t=V.activeDrawer===`import`||V.activeDrawer===`create`||V.activeDrawer===`swf`;V.activeDrawer=t?null:`import`,q.renderActiveDrawer()}),G.fileInputHidden?.addEventListener(`change`,e=>{let t=e.target;t.files&&t.files.length&&(Ie(Array.from(t.files)),t.value=``)}),[G.iframeWrapper,G.catalogSection].forEach(e=>{if(!e)return;let t=e===G.iframeWrapper;e.addEventListener(`dragover`,n=>{n.preventDefault(),n.stopPropagation(),e.style.outline=`3px dashed #38bdf8`,e.style.outlineOffset=`-4px`,t&&G.dropOverlayEl&&(G.dropOverlayEl.style.display=`flex`)}),e.addEventListener(`dragleave`,n=>{n.preventDefault(),n.stopPropagation(),e.style.outline=`none`,t&&G.dropOverlayEl&&(G.dropOverlayEl.style.display=`none`)}),e.addEventListener(`drop`,n=>{n.preventDefault(),n.stopPropagation(),e.style.outline=`none`,t&&G.dropOverlayEl&&(G.dropOverlayEl.style.display=`none`),n.dataTransfer&&n.dataTransfer.files&&n.dataTransfer.files.length&&Ie(Array.from(n.dataTransfer.files))})}),G.playBtn?.addEventListener(`click`,()=>{Ae(G.iframe),je(G.iframe,`togglePlay`)||K.postToPlayer({type:`TOGGLE_PLAY`}),K.focusPlayerStage()}),G.resetBtn?.addEventListener(`click`,()=>{Ae(G.iframe),je(G.iframe,`reset`)||K.postToPlayer({type:`RESET_SIM`}),K.focusPlayerStage()}),G.muteBtn?.addEventListener(`click`,()=>{let e=a();s(e);let t=!e;e&&Ae(G.iframe),V.isMuted=t,xe(t),je(G.iframe,`setAudioState`,{voiceEnabled:e,muted:t})||(K.postToPlayer({type:`SET_VOICE`,enabled:e}),K.postToPlayer({type:`SET_MUTED`,muted:t})),ye.isSwfStageInputActive()&&K.focusPlayerStage()}),G.bslBtn?.addEventListener(`click`,()=>{m(),ye.isSwfStageInputActive()&&K.focusPlayerStage()}),G.aiTutorBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`ai-tutor`?null:`ai-tutor`,q.renderActiveDrawer()}),G.labDrawerBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`lab`?null:`lab`,q.renderActiveDrawer()}),G.remixCodeBtn?.addEventListener(`click`,()=>{K.postToPlayer({type:`OPEN_STUDIO`,tab:`ast`}),K.focusPlayerStage()}),G.filmStudioBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`film-studio`?null:`film-studio`,q.renderActiveDrawer()}),G.teacherToolsBtn?.addEventListener(`click`,()=>{if(!G.teacherToolsGroup||!G.teacherToolsBtn)return;let e=G.teacherToolsGroup.style.display===`inline-flex`;G.teacherToolsGroup.style.display=e?`none`:`inline-flex`,G.teacherToolsBtn.setAttribute(`aria-expanded`,String(!e)),G.teacherToolsBtn.style.background=e?`#0f172a`:`#1e293b`,G.teacherToolsBtn.style.color=e?`#94a3b8`:`#f8fafc`,G.teacherToolsBtn.textContent=e?`🧰 Teacher Tools ▾`:`🧰 Teacher Tools ▴`}),G.diagnosticsBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`diagnostics`?null:`diagnostics`,q.renderActiveDrawer()}),G.logCsvBtn?.addEventListener(`click`,e=>{K.postToPlayer({type:`REQUEST_JOTTER_CSV`,download:!!e.shiftKey})}),G.labSheetBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`lab-sheet`?null:`lab-sheet`,q.renderActiveDrawer()}),G.shareStateBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`share-state`?null:`share-state`,q.renderActiveDrawer()}),G.embedBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`embed`?null:`embed`,q.renderActiveDrawer()}),G.swfImportBtn?.addEventListener(`click`,()=>{V.activeDrawer=V.activeDrawer===`swf`?null:`swf`,q.renderActiveDrawer()}),G.exportAirgapBtn?.addEventListener(`click`,()=>{let e=P(V.activePreset);De(V.activePreset,e.label)}),G.fullscreenBtn?.addEventListener(`click`,()=>{let e=l.querySelector(`#player-iframe-wrapper`);document.fullscreenElement?document.exitFullscreen?.():e?.requestFullscreen?.()}),G.catButtons.forEach(e=>{e.addEventListener(`click`,()=>{H=e.getAttribute(`data-cat`)||`All`,Re(),X()})}),G.formatButtons.forEach(e=>{e.addEventListener(`click`,()=>{U=e.getAttribute(`data-format`)||`All`,ze(),X()})}),G.stageFilterSelect?.addEventListener(`change`,()=>{W=G.stageFilterSelect?.value||`All`,X()}),G.includeNonMediaCheckbox?.addEventListener(`change`,()=>{he=!!G.includeNonMediaCheckbox?.checked,X()}),G.clearFiltersBtn?.addEventListener(`click`,()=>{H=`All`,U=`All`,W=`All`,he=!1,ge=``,G.searchInput&&(G.searchInput.value=``),G.stageFilterSelect&&(G.stageFilterSelect.value=`All`),G.includeNonMediaCheckbox&&(G.includeNonMediaCheckbox.checked=!1),Re(),ze(),X()}),G.searchInput?.addEventListener(`input`,e=>{ge=e.target.value,X()}),V.launcherImportPanel&&q.renderLauncherImportPanel(),V.activeDrawer&&q.renderActiveDrawer(),C&&q.showImportStatus(`External remote ?src= links are blocked to keep the portal offline-safe. Please import files locally using Open File or Upgrade Flash (.swf).`,`error`),X(),V.pendingExternalSwfUrl){let e=V.pendingExternalSwfUrl;V.pendingExternalSwfUrl=null,Le(e)}return l}export{Ft as default,Ft as renderPlayerPage};