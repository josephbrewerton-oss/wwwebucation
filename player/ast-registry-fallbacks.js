/**
 * static/player/ast-registry-fallbacks.js
 *
 * Lumina Player (@wwwebucation/lumina-player) — Lazy Zero-Network Neutral Starter Fallbacks
 * Copyright (c) 2026 Joseph Brewerton / WWWebucation.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted from ast-registry.js so normal online/SW-cached boots avoid
 * parsing inline SVG/AST starter fallbacks unless a network fetch fails.
 * Strictly domain-agnostic (contains only neutral welcome & pythagoras starters).
 */

(function (global) {
  'use strict';

  const EMBEDDED_FALLBACKS = {
    welcome: {
      id: 'welcome',
      type: 'Sim',
      title: 'Welcome to Lumina Player',
      stage: 'PORTAL APPARATUS & SIMULATOR',
      duration: 16.0,
      svgMarkup: `<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="deck-chassis-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#171e2b" /><stop offset="8%" stop-color="#0f1520" /><stop offset="92%" stop-color="#0a0e17" /><stop offset="100%" stop-color="#06090f" /></linearGradient>
    <radialGradient id="glass-cavity-bg" cx="50%" cy="46%" r="72%"><stop offset="0%" stop-color="#0a1222" /><stop offset="55%" stop-color="#050912" /><stop offset="100%" stop-color="#020409" /></radialGradient>
    <radialGradient id="neon-spill-cyan" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#22d3ee" stop-opacity="0.28" /><stop offset="55%" stop-color="#0891b2" stop-opacity="0.10" /><stop offset="100%" stop-color="#020617" stop-opacity="0" /></radialGradient>
    <radialGradient id="neon-spill-amber" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.28" /><stop offset="55%" stop-color="#d97706" stop-opacity="0.10" /><stop offset="100%" stop-color="#020617" stop-opacity="0" /></radialGradient>
    <radialGradient id="neon-spill-rose" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f472b6" stop-opacity="0.28" /><stop offset="55%" stop-color="#db2777" stop-opacity="0.10" /><stop offset="100%" stop-color="#020617" stop-opacity="0" /></radialGradient>
    <linearGradient id="eq-bar-grad" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#0284c7" /><stop offset="55%" stop-color="#22d3ee" /><stop offset="85%" stop-color="#fbbf24" /><stop offset="100%" stop-color="#f43f5e" /></linearGradient>
    <linearGradient id="welcome-cyan-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22d3ee" /><stop offset="55%" stop-color="#38bdf8" /><stop offset="100%" stop-color="#fbbf24" /></linearGradient>
    <linearGradient id="glass-sheen" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.06" /><stop offset="35%" stop-color="#ffffff" stop-opacity="0.015" /><stop offset="100%" stop-color="#ffffff" stop-opacity="0" /></linearGradient>
    <pattern id="crt-scanlines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000000" fill-opacity="0.45" /></pattern>
    <clipPath id="glass-viewport-clip"><rect x="34" y="56" width="732" height="260" rx="10" /></clipPath>
    <filter id="neon-soft-bloom" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="4.5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
  </defs>
  <rect width="800" height="480" fill="url(#deck-chassis-bg)" />
  <rect x="12" y="12" width="776" height="456" rx="14" fill="none" stroke="#263247" stroke-width="1.5" />
  <line x1="26" y1="13" x2="774" y2="13" stroke="#475569" stroke-opacity="0.35" stroke-width="1" />
  <g fill="#1e293b" stroke="#334155" stroke-width="1"><circle cx="28" cy="28" r="5" /><circle cx="772" cy="28" r="5" /><circle cx="28" cy="452" r="5" /><circle cx="772" cy="452" r="5" /></g>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
    <circle id="led-power" cx="46" cy="36" r="4" fill="#22d3ee" filter="url(#ast-glow-cyan)" />
    <text x="58" y="40" fill="#cbd5e1" font-size="11" font-weight="700" letter-spacing="2.2">LUMINA VECTOR MEDIA DECK</text>
    <text x="415" y="40" fill="#64748b" font-size="10" font-weight="600" letter-spacing="1.2">PURE SVG · 60 FPS · ZERO CDN</text>
    <text id="welcome-time-readout" x="762" y="40" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="end" letter-spacing="1">00:00 / 00:16</text>
  </g>
  <rect x="34" y="56" width="732" height="260" rx="10" fill="url(#glass-cavity-bg)" stroke="#1e293b" stroke-width="2" />
  <g clip-path="url(#glass-viewport-clip)">
    <g id="code-scroll-layer" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5">
      <g opacity="0.30">
        <text x="50" y="76" fill="#2dd4bf">(:scene :id "welcome" :type "Sim" :duration 16.0</text>
        <text x="50" y="94" fill="#38bdf8">  (:vars ((:var :name "harmonicFreq" :val 2.0)</text>
        <text x="50" y="112" fill="#38bdf8">          (:var :name "waveAmplitude" :val 35.0)</text>
        <text x="50" y="130" fill="#38bdf8">          (:var :name "flickerMode" :val 1)))</text>
        <text x="50" y="148" fill="#64748b">  ;; T9000 fused super-op neon ballast kernel</text>
        <text x="50" y="166" fill="#2dd4bf">  (:computed (:name "clk" :expr "(* t 16.0 pulseSpeed)"))</text>
        <text x="50" y="184" fill="#38bdf8">  (:bindings (:target "#neon-glow-i" :attr "opacity" :expr "tubeFlicker"))</text>
        <text x="50" y="202" fill="#2dd4bf">  (:gestures (:draggable :target "#welcome-probe" :axis "xy"))</text>
        <text x="456" y="76" fill="#60a5fa">0x0000  41 53 54 42 02 01  ; MAGIC "ASTB" v2</text>
        <text x="456" y="94" fill="#34d399">0x0010  01 00 02 00 03 00  ; OP_SCENE_META</text>
        <text x="456" y="112" fill="#60a5fa">0x0024  A1 00 2E 80 54 06  ; OP_SCENE_EXT_BIN 4+4</text>
        <text x="456" y="148" fill="#34d399">0x006C  A2 00 94 0C 12 04  ; OP_EXPR_TABLE T9000</text>
        <text x="456" y="184" fill="#60a5fa">0x00F8  EQ_BANDS[0..11]    ; 60 FPS VFD PHOSPHOR</text>
        <text x="456" y="220" fill="#34d399">0x0134  EVAL 0.14 ms/FRAME ; HEADROOM 99.1%</text>
      </g>
      <g transform="translate(0, 300)" opacity="0.30">
        <text x="50" y="76" fill="#2dd4bf">(:scene :id "welcome" :type "Sim" :duration 16.0</text>
        <text x="50" y="94" fill="#38bdf8">  (:vars ((:var :name "harmonicFreq" :val 2.0)</text>
        <text x="50" y="112" fill="#38bdf8">          (:var :name "waveAmplitude" :val 35.0)</text>
        <text x="50" y="130" fill="#38bdf8">          (:var :name "flickerMode" :val 1)))</text>
        <text x="50" y="148" fill="#64748b">  ;; T9000 fused super-op neon ballast kernel</text>
        <text x="50" y="166" fill="#2dd4bf">  (:computed (:name "clk" :expr "(* t 16.0 pulseSpeed)"))</text>
        <text x="50" y="184" fill="#38bdf8">  (:bindings (:target "#neon-glow-i" :attr "opacity" :expr "tubeFlicker"))</text>
        <text x="50" y="202" fill="#2dd4bf">  (:gestures (:draggable :target "#welcome-probe" :axis "xy"))</text>
        <text x="456" y="76" fill="#60a5fa">0x0000  41 53 54 42 02 01  ; MAGIC "ASTB" v2</text>
        <text x="456" y="94" fill="#34d399">0x0010  01 00 02 00 03 00  ; OP_SCENE_META</text>
        <text x="456" y="112" fill="#60a5fa">0x0024  A1 00 2E 80 54 06  ; OP_SCENE_EXT_BIN 4+4</text>
        <text x="456" y="148" fill="#34d399">0x006C  A2 00 94 0C 12 04  ; OP_EXPR_TABLE T9000</text>
        <text x="456" y="184" fill="#60a5fa">0x00F8  EQ_BANDS[0..11]    ; 60 FPS VFD PHOSPHOR</text>
        <text x="456" y="220" fill="#34d399">0x0134  EVAL 0.14 ms/FRAME ; HEADROOM 99.1%</text>
      </g>
    </g>
    <rect x="34" y="56" width="732" height="260" fill="#030712" fill-opacity="0.38" pointer-events="none" />
    <rect id="crt-scan-bar" x="34" y="80" width="732" height="18" fill="#38bdf8" fill-opacity="0.045" pointer-events="none" />
    <ellipse id="neon-wall-halo" cx="400" cy="156" rx="285" ry="88" fill="url(#neon-spill-cyan)" opacity="0.92" pointer-events="none" />
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
      <path d="M 62 118 L 62 82 Q 62 72 72 72 L 728 72 Q 738 72 738 82 L 738 118" stroke="#132033" stroke-width="5" />
      <path d="M 62 252 L 62 288 Q 62 298 72 298 L 728 298 Q 738 298 738 288 L 738 252" stroke="#132033" stroke-width="5" />
      <path id="neon-frame-top-glow" d="M 62 118 L 62 82 Q 62 72 72 72 L 728 72 Q 738 72 738 82 L 738 118" stroke="#22d3ee" stroke-width="4.2" opacity="0.92" filter="url(#neon-soft-bloom)" />
      <path id="neon-frame-top-core" d="M 62 118 L 62 82 Q 62 72 72 72 L 728 72 Q 738 72 738 82 L 738 118" stroke="#ecfeff" stroke-width="1.4" opacity="0.90" />
      <path id="neon-frame-bot-glow" d="M 62 252 L 62 288 Q 62 298 72 298 L 728 298 Q 738 298 738 288 L 738 252" stroke="#fbbf24" stroke-width="3.6" opacity="0.88" filter="url(#neon-soft-bloom)" />
      <path id="neon-frame-bot-core" d="M 62 252 L 62 288 Q 62 298 72 298 L 728 298 Q 738 298 738 288 L 738 252" stroke="#fef3c7" stroke-width="1.2" opacity="0.85" />
    </g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M 183 112 L 183 176 Q 183 184 191 184 L 229 184 M 253 112 L 253 162 Q 253 184 280 184 Q 307 184 307 162 L 307 112 M 331 184 L 331 116 Q 331 112 335 115 L 365 154 L 395 115 Q 399 112 399 116 L 399 184 M 424 112 L 454 112 M 439 112 L 439 184 M 424 184 L 454 184 M 479 184 L 479 115 Q 479 112 483 115 L 531 181 Q 535 184 535 181 L 535 112 M 559 184 L 587 115 Q 590 110 593 115 L 621 184 M 571 160 L 609 160" stroke="#152236" stroke-width="11" />
      <g id="neon-group-main" opacity="0.96">
        <path id="neon-glow-main" d="M 183 112 L 183 176 Q 183 184 191 184 L 229 184 M 253 112 L 253 162 Q 253 184 280 184 Q 307 184 307 162 L 307 112 M 331 184 L 331 116 Q 331 112 335 115 L 365 154 L 395 115 Q 399 112 399 116 L 399 184 M 479 184 L 479 115 Q 479 112 483 115 L 531 181 Q 535 184 535 181 L 535 112 M 559 184 L 587 115 Q 590 110 593 115 L 621 184 M 571 160 L 609 160" stroke="#22d3ee" stroke-width="9.5" filter="url(#neon-soft-bloom)" />
        <path id="neon-core-main" d="M 183 112 L 183 176 Q 183 184 191 184 L 229 184 M 253 112 L 253 162 Q 253 184 280 184 Q 307 184 307 162 L 307 112 M 331 184 L 331 116 Q 331 112 335 115 L 365 154 L 395 115 Q 399 112 399 116 L 399 184 M 479 184 L 479 115 Q 479 112 483 115 L 531 181 Q 535 184 535 181 L 535 112 M 559 184 L 587 115 Q 590 110 593 115 L 621 184 M 571 160 L 609 160" stroke="#ecfeff" stroke-width="3.0" />
      </g>
      <g id="neon-group-i" opacity="0.96">
        <path id="neon-glow-i" d="M 424 112 L 454 112 M 439 112 L 439 184 M 424 184 L 454 184" stroke="#22d3ee" stroke-width="9.5" filter="url(#neon-soft-bloom)" />
        <path id="neon-core-i" d="M 424 112 L 454 112 M 439 112 L 439 184 M 424 184 L 454 184" stroke="#ecfeff" stroke-width="3.0" />
      </g>
    </g>
    <g id="neon-subtitle-group" opacity="0.92" pointer-events="none">
      <line id="neon-sub-bar-l" x1="156" y1="208" x2="246" y2="208" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" filter="url(#neon-soft-bloom)" />
      <text id="neon-sub-text" x="400" y="213" fill="#fde68a" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5" font-weight="800" text-anchor="middle" letter-spacing="4" filter="url(#neon-soft-bloom)">INTERACTIVE MEDIA DECK</text>
      <line id="neon-sub-bar-r" x1="554" y1="208" x2="644" y2="208" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" filter="url(#neon-soft-bloom)" />
    </g>
    <g>
      <line x1="84" y1="264" x2="716" y2="264" stroke="#1e293b" stroke-width="1" stroke-dasharray="3,4" />
      <path id="welcome-sine-path" d="M 84 264 Q 242 238, 400 264 T 716 264" fill="none" stroke="#22d3ee" stroke-width="2.8" stroke-linecap="round" filter="url(#neon-soft-bloom)" />
      <circle id="welcome-probe" cx="92" cy="264" r="9.5" fill="#fbbf24" stroke="#fffbeb" stroke-width="2.5" filter="url(#ast-glow-gold)" style="cursor: grab;" />
    </g>
    <rect x="34" y="56" width="732" height="260" fill="url(#crt-scanlines)" opacity="0.35" pointer-events="none" />
    <rect x="34" y="56" width="732" height="260" fill="url(#glass-sheen)" pointer-events="none" />
  </g>
  <g>
    <rect x="34" y="328" width="234" height="96" rx="8" fill="#050912" stroke="#1e293b" stroke-width="1.5" />
    <text x="46" y="343" fill="#64748b" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="700" letter-spacing="1.4">SPECTRUM ANALYZER</text>
    <g fill="url(#eq-bar-grad)"><rect id="eq-bar-0" x="48" y="386" width="12" height="28" rx="1.5" /><rect id="eq-bar-1" x="65" y="376" width="12" height="38" rx="1.5" /><rect id="eq-bar-2" x="82" y="366" width="12" height="48" rx="1.5" /><rect id="eq-bar-3" x="99" y="372" width="12" height="42" rx="1.5" /><rect id="eq-bar-4" x="116" y="362" width="12" height="52" rx="1.5" /><rect id="eq-bar-5" x="133" y="378" width="12" height="36" rx="1.5" /><rect id="eq-bar-6" x="150" y="368" width="12" height="46" rx="1.5" /><rect id="eq-bar-7" x="167" y="360" width="12" height="54" rx="1.5" /><rect id="eq-bar-8" x="184" y="374" width="12" height="40" rx="1.5" /><rect id="eq-bar-9" x="201" y="382" width="12" height="32" rx="1.5" /><rect id="eq-bar-10" x="218" y="388" width="12" height="26" rx="1.5" /><rect id="eq-bar-11" x="235" y="394" width="12" height="20" rx="1.5" /></g>
  </g>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
    <rect x="280" y="328" width="286" height="96" rx="8" fill="#0b111d" stroke="#1e293b" stroke-width="1.5" />
    <text x="294" y="343" fill="#64748b" font-size="9" font-weight="700" letter-spacing="1.4">NEON TUBE &amp; DECK CONTROLS</text>
    <g id="btn-theme-cyan" style="cursor: pointer;"><rect id="btn-theme-cyan-bg" x="294" y="352" width="80" height="28" rx="5" fill="#131c2e" stroke="#22d3ee" stroke-width="1.2" /><circle id="led-theme-cyan" cx="307" cy="366" r="3.5" fill="#22d3ee" /><text x="342" y="370" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">CYAN</text></g>
    <g id="btn-theme-amber" style="cursor: pointer;"><rect id="btn-theme-amber-bg" x="383" y="352" width="80" height="28" rx="5" fill="#131c2e" stroke="#334155" stroke-width="1.2" /><circle id="led-theme-amber" cx="396" cy="366" r="3.5" fill="#334155" /><text x="431" y="370" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">AMBER</text></g>
    <g id="btn-theme-rose" style="cursor: pointer;"><rect id="btn-theme-rose-bg" x="472" y="352" width="80" height="28" rx="5" fill="#131c2e" stroke="#334155" stroke-width="1.2" /><circle id="led-theme-rose" cx="485" cy="366" r="3.5" fill="#334155" /><text x="520" y="370" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">ROSE</text></g>
    <g id="btn-flicker" style="cursor: pointer;"><rect id="btn-flicker-bg" x="294" y="388" width="124" height="28" rx="5" fill="#131c2e" stroke="#22d3ee" stroke-width="1.2" /><circle id="led-flicker" cx="307" cy="402" r="3.5" fill="#22d3ee" /><text id="txt-flicker" x="362" y="406" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">FLICKER: ON</text></g>
    <g id="btn-scroll" style="cursor: pointer;"><rect id="btn-scroll-bg" x="428" y="388" width="124" height="28" rx="5" fill="#131c2e" stroke="#10b981" stroke-width="1.2" /><circle id="led-scroll" cx="441" cy="402" r="3.5" fill="#10b981" /><text id="txt-scroll" x="496" y="406" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">CODE: 1.0x</text></g>
  </g>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
    <rect x="578" y="328" width="188" height="96" rx="8" fill="#050912" stroke="#1e293b" stroke-width="1.5" />
    <text x="590" y="343" fill="#64748b" font-size="9" font-weight="700" letter-spacing="1.4">SIGNAL MONITOR</text>
    <text x="590" y="366" fill="#64748b" font-size="10" font-weight="700">FREQ</text>
    <text id="welcome-freq-readout" x="754" y="366" fill="#22d3ee" font-size="12" font-weight="800" text-anchor="end">2.0 Hz</text>
    <text x="590" y="387" fill="#64748b" font-size="10" font-weight="700">GAIN</text>
    <text id="welcome-amp-readout" x="754" y="387" fill="#fbbf24" font-size="12" font-weight="800" text-anchor="end">35 px</text>
    <text x="590" y="414" fill="#64748b" font-size="9.5" font-weight="700">BOOT</text>
    <text x="754" y="414" fill="#10b981" font-size="10" font-weight="800" text-anchor="end">&lt; 15ms · T9000</text>
  </g>
  <g transform="translate(34, 438)">
    <rect x="0" y="0" width="732" height="8" rx="4" fill="#050912" stroke="#1e293b" stroke-width="1" />
    <rect id="welcome-progress-fill" x="1" y="1" width="0" height="6" rx="3" fill="url(#welcome-cyan-gold)" />
    <circle id="welcome-progress-head" cx="4" cy="4" r="5" fill="#ecfeff" stroke="#22d3ee" stroke-width="1.8" />
  </g>
</svg>`,
      astSource: `(:scene :id "welcome" :type "Sim" :title "Welcome to Lumina Player" :stage "PORTAL APPARATUS & SIMULATOR" :duration 16.0
  (:vars ((:var :name "harmonicFreq" :val 2.0 :min 0.5 :max 6.0 :step 0.5 :label "Harmonic Resonance") (:var :name "waveAmplitude" :val 35.0 :min 10.0 :max 80.0 :step 5.0 :label "Signal Gain") (:var :name "pulseSpeed" :val 1.0 :min 0.2 :max 3.0 :step 0.2 :label "Deck Tempo") (:var :name "neonTheme" :val 0 :min 0 :max 2 :step 1 :label "Neon Gas Theme") (:var :name "flickerMode" :val 1 :min 0 :max 1 :step 1 :label "Neon Tube Flicker") (:var :name "scrollSpeed" :val 1 :min 0 :max 2 :step 1 :label "Code Scroll")))
  (:inputs ((:slider :var "harmonicFreq" :label "Harmonic Frequency (Hz)" :min 0.5 :max 6.0 :step 0.5) (:slider :var "waveAmplitude" :label "Signal Gain (px)" :min 10.0 :max 80.0 :step 5.0) (:slider :var "pulseSpeed" :label "Deck Tempo" :min 0.2 :max 3.0 :step 0.2)))
  (:computed ((:name "clk" :expr "(* t 16.0 (or pulseSpeed 1.0))") (:name "fVal" :expr "(or harmonicFreq 2.0)") (:name "ampVal" :expr "(or waveAmplitude 35.0)") (:name "ampScale" :expr "(/ ampVal 80.0)") (:name "themeIdx" :expr "(clamp (round neonTheme) 0 2)") (:name "primCol" :expr "(nth themeIdx '#22d3ee' '#fbbf24' '#f472b6')") (:name "coreCol" :expr "(nth themeIdx '#ecfeff' '#fef3c7' '#fdf2f8')") (:name "accCol" :expr "(nth themeIdx '#fbbf24' '#38bdf8' '#22d3ee')") (:name "accTextCol" :expr "(nth themeIdx '#fde68a' '#bae6fd' '#a5f3fc')") (:name "haloFill" :expr "(nth themeIdx 'url(#neon-spill-cyan)' 'url(#neon-spill-amber)' 'url(#neon-spill-rose)')") (:name "buzz" :expr "(+ (* (sin (* clk 23.0)) 0.50) (* (sin (* clk 67.0)) 0.35) (* (sin (* clk 131.0)) 0.15))") (:name "mainGlow" :expr "(if (= flickerMode 0) 1.0 (+ 0.91 (* 0.06 (sin (* clk 19.0))) (* 0.03 (sin (* clk 47.0)))))") (:name "tubeFlicker" :expr "(if (= flickerMode 0) 1.0 (if (< buzz -0.68) 0.16 (if (< buzz -0.44) 0.54 (+ 0.92 (* 0.08 (sin (* clk 31.0)))))))") (:name "botFlicker" :expr "(if (= flickerMode 0) 0.92 (if (> buzz 0.74) 0.42 (+ 0.86 (* 0.10 (sin (* clk 29.0))))))") (:name "scrollDy" :expr "(- 0 (mod (* clk 36.0 scrollSpeed) 300.0))") (:name "secNow" :expr "(floor (* t 16.0))") (:name "eq0" :expr "(clamp (round (+ 10 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.2) 0.0)))) (+ 22 (* 32 ampScale))))) 8 56)") (:name "eq1" :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.5) 0.7)))) (+ 24 (* 34 ampScale))))) 8 56)") (:name "eq2" :expr "(clamp (round (+ 14 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.9) 1.4)))) (+ 26 (* 34 ampScale))))) 8 56)") (:name "eq3" :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.2) 2.1)))) (+ 24 (* 34 ampScale))))) 8 56)") (:name "eq4" :expr "(clamp (round (+ 15 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.6) 2.8)))) (+ 26 (* 34 ampScale))))) 8 56)") (:name "eq5" :expr "(clamp (round (+ 11 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.7) 3.5)))) (+ 22 (* 34 ampScale))))) 8 56)") (:name "eq6" :expr "(clamp (round (+ 13 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.4) 4.2)))) (+ 25 (* 34 ampScale))))) 8 56)") (:name "eq7" :expr "(clamp (round (+ 16 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.9) 4.9)))) (+ 26 (* 34 ampScale))))) 8 56)") (:name "eq8" :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.1) 5.6)))) (+ 22 (* 34 ampScale))))) 8 56)") (:name "eq9" :expr "(clamp (round (+ 10 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.6) 6.3)))) (+ 20 (* 32 ampScale))))) 8 56)") (:name "eq10" :expr "(clamp (round (+ 9 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.3) 7.0)))) (+ 18 (* 30 ampScale))))) 8 56)") (:name "eq11" :expr "(clamp (round (+ 8 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.0) 7.7)))) (+ 16 (* 28 ampScale))))) 8 56)")))
  (:gestures ((:draggable :target "#welcome-probe" :axis "xy" :min 84 :max 716) (:clickable :target "#btn-theme-cyan" :set-var "neonTheme" :val 0 :tone 880) (:clickable :target "#btn-theme-amber" :set-var "neonTheme" :val 1 :tone 660) (:clickable :target "#btn-theme-rose" :set-var "neonTheme" :val 2 :tone 740) (:clickable :target "#btn-flicker" :toggle-var "flickerMode" :on-val 1 :off-val 0 :tone 520) (:clickable :target "#btn-scroll" :set-var "scrollSpeed" :val-expr "(% (+ scrollSpeed 1) 3)" :tone 588)))
  (:bindings ((:target "#code-scroll-layer" :attr "transform" :expr "(str 'translate(0, ' (fixed scrollDy 1) ')')") (:target "#crt-scan-bar" :attr "y" :expr "(+ 56 (mod (* clk 52.0) 244.0))") (:target "#neon-wall-halo" :attr "fill" :expr "haloFill") (:target "#neon-wall-halo" :attr "opacity" :expr "(* mainGlow 0.92)") (:target "#neon-group-main" :attr "opacity" :expr "mainGlow") (:target "#neon-glow-main" :attr "stroke" :expr "primCol") (:target "#neon-core-main" :attr "stroke" :expr "coreCol") (:target "#neon-group-i" :attr "opacity" :expr "tubeFlicker") (:target "#neon-glow-i" :attr "stroke" :expr "primCol") (:target "#neon-core-i" :attr "stroke" :expr "coreCol") (:target "#neon-frame-top-glow" :attr "stroke" :expr "primCol") (:target "#neon-frame-top-glow" :attr "opacity" :expr "mainGlow") (:target "#neon-frame-top-core" :attr "stroke" :expr "coreCol") (:target "#neon-frame-bot-glow" :attr "stroke" :expr "accCol") (:target "#neon-frame-bot-glow" :attr "opacity" :expr "botFlicker") (:target "#neon-sub-bar-l" :attr "stroke" :expr "accCol") (:target "#neon-sub-bar-r" :attr "stroke" :expr "accCol") (:target "#neon-sub-text" :attr "fill" :expr "accTextCol") (:target "#neon-subtitle-group" :attr "opacity" :expr "botFlicker") (:target "#led-power" :attr "fill" :expr "primCol") (:target "#welcome-sine-path" :attr "stroke" :expr "primCol") (:target "#welcome-sine-path" :attr "d" :expr "(str 'M 84 ' (fixed (+ 264 (* (sin (* clk fVal 1.2)) 8)) 1) ' Q 242 ' (fixed (- 264 (* ampVal 0.55 (cos (* clk fVal 0.9)))) 1) ', 400 264 T 716 ' (fixed (+ 264 (* (sin (+ (* clk fVal 1.2) 2.2)) 8)) 1))") (:target "#welcome-probe" :attr "cx" :expr "(+ 92 (* t 616))") (:target "#welcome-probe" :attr "cy" :expr "(+ 264 (* (sin (* t PI fVal 2)) (* ampVal 0.34)))") (:target "#welcome-probe" :attr "fill" :expr "accCol") (:target "#eq-bar-0" :attr "y" :expr "(- 414 eq0)") (:target "#eq-bar-0" :attr "height" :expr "eq0") (:target "#eq-bar-1" :attr "y" :expr "(- 414 eq1)") (:target "#eq-bar-1" :attr "height" :expr "eq1") (:target "#eq-bar-2" :attr "y" :expr "(- 414 eq2)") (:target "#eq-bar-2" :attr "height" :expr "eq2") (:target "#eq-bar-3" :attr "y" :expr "(- 414 eq3)") (:target "#eq-bar-3" :attr "height" :expr "eq3") (:target "#eq-bar-4" :attr "y" :expr "(- 414 eq4)") (:target "#eq-bar-4" :attr "height" :expr "eq4") (:target "#eq-bar-5" :attr "y" :expr "(- 414 eq5)") (:target "#eq-bar-5" :attr "height" :expr "eq5") (:target "#eq-bar-6" :attr "y" :expr "(- 414 eq6)") (:target "#eq-bar-6" :attr "height" :expr "eq6") (:target "#eq-bar-7" :attr "y" :expr "(- 414 eq7)") (:target "#eq-bar-7" :attr "height" :expr "eq7") (:target "#eq-bar-8" :attr "y" :expr "(- 414 eq8)") (:target "#eq-bar-8" :attr "height" :expr "eq8") (:target "#eq-bar-9" :attr "y" :expr "(- 414 eq9)") (:target "#eq-bar-9" :attr "height" :expr "eq9") (:target "#eq-bar-10" :attr "y" :expr "(- 414 eq10)") (:target "#eq-bar-10" :attr "height" :expr "eq10") (:target "#eq-bar-11" :attr "y" :expr "(- 414 eq11)") (:target "#eq-bar-11" :attr "height" :expr "eq11") (:target "#led-theme-cyan" :attr "fill" :expr "(if (= themeIdx 0) '#22d3ee' '#334155')") (:target "#btn-theme-cyan-bg" :attr "stroke" :expr "(if (= themeIdx 0) '#22d3ee' '#334155')") (:target "#led-theme-amber" :attr "fill" :expr "(if (= themeIdx 1) '#fbbf24' '#334155')") (:target "#btn-theme-amber-bg" :attr "stroke" :expr "(if (= themeIdx 1) '#fbbf24' '#334155')") (:target "#led-theme-rose" :attr "fill" :expr "(if (= themeIdx 2) '#f472b6' '#334155')") (:target "#btn-theme-rose-bg" :attr "stroke" :expr "(if (= themeIdx 2) '#f472b6' '#334155')") (:target "#led-flicker" :attr "fill" :expr "(if (= flickerMode 1) primCol '#334155')") (:target "#btn-flicker-bg" :attr "stroke" :expr "(if (= flickerMode 1) primCol '#334155')") (:target "#txt-flicker" :attr "textContent" :expr "(if (= flickerMode 1) 'FLICKER: ON' 'FLICKER: OFF')") (:target "#led-scroll" :attr "fill" :expr "(if (= scrollSpeed 0) '#334155' '#10b981')") (:target "#btn-scroll-bg" :attr "stroke" :expr "(if (= scrollSpeed 0) '#334155' '#10b981')") (:target "#txt-scroll" :attr "textContent" :expr "(nth (clamp (round scrollSpeed) 0 2) 'CODE: HOLD' 'CODE: 1.0x' 'CODE: 2.0x')") (:target "#welcome-freq-readout" :attr "textContent" :expr "(str (fixed fVal 1) ' Hz')") (:target "#welcome-freq-readout" :attr "fill" :expr "primCol") (:target "#welcome-amp-readout" :attr "textContent" :expr "(str (fixed ampVal 0) ' px')") (:target "#welcome-amp-readout" :attr "fill" :expr "accCol") (:target "#welcome-time-readout" :attr "textContent" :expr "(str '00:' (if (< secNow 10) '0' '') secNow ' / 00:16')") (:target "#welcome-progress-fill" :attr "width" :expr "(* t 730)") (:target "#welcome-progress-head" :attr "cx" :expr "(+ 4 (* t 724))") (:target "#welcome-progress-head" :attr "stroke" :expr "primCol")))
)`
    },
    pythagoras: {
      id: 'pythagoras',
      title: "Pythagoras' Theorem (a² + b² = c²)",
      stage: 'KS3 GEOMETRY',
      duration: 11.0,
      svgMarkup: `<svg viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Blueprint Vignette -->
    <radialGradient id="pyth-bg-glow" cx="50%" cy="50%" r="75%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="60%" stop-color="#090d16" />
      <stop offset="100%" stop-color="#020617" />
    </radialGradient>

    <!-- Blueprint Grid Pattern (28px unit grid matching simulation scale) -->
    <pattern id="pyth-blueprint-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#1e293b" stroke-width="0.75" stroke-opacity="0.6" />
      <circle cx="28" cy="28" r="1" fill="#334155" fill-opacity="0.8" />
    </pattern>

    <!-- Precision Drop Shadows and Neon Halos -->
    <filter id="pyth-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    <filter id="pyth-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.65" />
    </filter>

    <!-- Color Gradients -->
    <!-- Leg a: Emerald -->
    <linearGradient id="pyth-grad-a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#059669" stop-opacity="0.75" />
    </linearGradient>

    <!-- Leg b: Sapphire -->
    <linearGradient id="pyth-grad-b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.75" />
    </linearGradient>

    <!-- Hypotenuse c: Amber / Gold -->
    <linearGradient id="pyth-grad-c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#d97706" stop-opacity="0.75" />
    </linearGradient>

    <!-- HUD Glass Gradient -->
    <linearGradient id="pyth-hud-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0f172a" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#1e293b" stop-opacity="0.90" />
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.95" />
    </linearGradient>
  </defs>

  <!-- Stage Background & Engineering Grid -->
  <rect width="800" height="480" fill="url(#pyth-bg-glow)" />
  <rect width="800" height="480" fill="url(#pyth-blueprint-grid)" />

  <!-- Technical Axis Origin Guides -->
  <g opacity="0.35">
    <line x1="40" y1="280" x2="760" y2="280" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 3" />
    <line x1="360" y1="40" x2="360" y2="440" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 3" />
  </g>

  <!-- Interactive Precision Formula Header HUD -->
  <g id="pyth-hud-banner" transform="translate(130, 16)">
    <rect width="540" height="52" rx="14" fill="url(#pyth-hud-glass)" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.8" filter="url(#pyth-shadow)" />
    <!-- Subtle Top Rim Highlight -->
    <path d="M 14 1 L 526 1" stroke="#ffffff" stroke-width="1" stroke-opacity="0.25" />
    
    <text x="270" y="33" fill="#f8fafc" font-size="16" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision">
      <tspan fill="#34d399">a² (9)</tspan> + <tspan fill="#60a5fa">b² (16)</tspan> = <tspan fill="#fbbf24">c² (25)</tspan> ➔ 3² + 4² = 5²
    </text>
  </g>

  <!-- Square a² (Emerald Leg A) -->
  <g id="pyth-group-a">
    <rect id="pyth-rect-a" x="276" y="196" width="84" height="84" rx="6" fill="url(#pyth-grad-a)" stroke="#10b981" stroke-width="2.5" filter="url(#pyth-shadow)" data-draggable="pyth-handle-a" style="cursor:ns-resize;" />
    <!-- Pre-rendered 3x3 Unit Tiles for immediate cold-start pedagogical proof -->
    <g id="pyth-grid-a" opacity="0.5" stroke="#ffffff" stroke-width="1" pointer-events="none">
      <line x1="304" y1="196" x2="304" y2="280" />
      <line x1="332" y1="196" x2="332" y2="280" />
      <line x1="276" y1="224" x2="360" y2="224" />
      <line x1="276" y1="252" x2="360" y2="252" />
    </g>
    <!-- Square Area Badge -->
    <rect id="pyth-badge-a" x="286" y="226" width="64" height="26" rx="6" fill="#064e3b" fill-opacity="0.9" stroke="#34d399" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-a" x="318" y="244" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">a² = 9</text>
  </g>

  <!-- Square b² (Sapphire Leg B) -->
  <g id="pyth-group-b">
    <rect id="pyth-rect-b" x="360" y="280" width="112" height="112" rx="6" fill="url(#pyth-grad-b)" stroke="#3b82f6" stroke-width="2.5" filter="url(#pyth-shadow)" data-draggable="pyth-handle-b" style="cursor:ew-resize;" />
    <!-- Pre-rendered 4x4 Unit Tiles for immediate cold-start pedagogical proof -->
    <g id="pyth-grid-b" opacity="0.5" stroke="#ffffff" stroke-width="1" pointer-events="none">
      <line x1="388" y1="280" x2="388" y2="392" />
      <line x1="416" y1="280" x2="416" y2="392" />
      <line x1="444" y1="280" x2="444" y2="392" />
      <line x1="360" y1="308" x2="472" y2="308" />
      <line x1="360" y1="336" x2="472" y2="336" />
      <line x1="360" y1="364" x2="472" y2="364" />
    </g>
    <!-- Square Area Badge -->
    <rect id="pyth-badge-b" x="382" y="323" width="68" height="26" rx="6" fill="#1e3a8a" fill-opacity="0.9" stroke="#60a5fa" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-b" x="416" y="341" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">b² = 16</text>
  </g>

  <!-- Square c² (Amber Hypotenuse C) -->
  <g id="pyth-group-c" transform="translate(360, 196) rotate(36.87)">
    <g id="pyth-rot-c">
      <rect id="pyth-rect-c" x="0" y="-140" width="140" height="140" rx="6" fill="url(#pyth-grad-c)" stroke="#f59e0b" stroke-width="2.5" filter="url(#pyth-shadow)" />
      <!-- Pre-rendered 5x5 Unit Tiles for immediate cold-start pedagogical proof -->
      <g id="pyth-grid-c" opacity="0.5" stroke="#ffffff" stroke-width="1" pointer-events="none">
        <line x1="28" y1="-140" x2="28" y2="0" />
        <line x1="56" y1="-140" x2="56" y2="0" />
        <line x1="84" y1="-140" x2="84" y2="0" />
        <line x1="112" y1="-140" x2="112" y2="0" />
        <line x1="0" y1="-112" x2="140" y2="-112" />
        <line x1="0" y1="-84" x2="140" y2="-84" />
        <line x1="0" y1="-56" x2="140" y2="-56" />
        <line x1="0" y1="-28" x2="140" y2="-28" />
      </g>
      <!-- Square Area Badge -->
      <rect id="pyth-badge-c" x="15" y="-83" width="110" height="28" rx="6" fill="#78350f" fill-opacity="0.9" stroke="#fbbf24" stroke-width="1.5" pointer-events="none" />
      <text id="pyth-txt-c" x="70" y="-64" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">c² = 25 (c = 5)</text>
    </g>
  </g>

  <!-- Central Euclidean Right Triangle -->
  <polygon id="pyth-triangle" points="360,280 472,280 360,196" fill="#0e7490" fill-opacity="0.25" stroke="#38bdf8" stroke-width="3.5" stroke-linejoin="round" filter="url(#pyth-glow)" />

  <!-- Precision Drafting Right-Angle Symbol -->
  <g id="pyth-right-angle-group">
    <rect id="pyth-right-angle" x="360" y="262" width="18" height="18" fill="none" stroke="#94a3b8" stroke-width="2" />
    <circle cx="369" cy="271" r="2" fill="#38bdf8" />
  </g>

  <!-- Side Dimension Badges -->
  <g id="pyth-labels-group" pointer-events="none" font-family="system-ui, -apple-system, sans-serif">
    <!-- Leg a Label -->
    <rect x="365" y="226" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.8" stroke="#10b981" stroke-width="1" />
    <text id="pyth-label-a" x="388" y="242" fill="#34d399" font-size="12" font-weight="900" text-anchor="middle">a = 3</text>

    <!-- Leg b Label -->
    <rect x="400" y="252" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.8" stroke="#3b82f6" stroke-width="1" />
    <text id="pyth-label-b" x="423" y="268" fill="#60a5fa" font-size="12" font-weight="900" text-anchor="middle">b = 4</text>

    <!-- Hypotenuse c Label -->
    <rect x="425" y="218" width="56" height="22" rx="4" fill="#0f172a" fill-opacity="0.8" stroke="#f59e0b" stroke-width="1" />
    <text id="pyth-label-c" x="453" y="234" fill="#fbbf24" font-size="12" font-weight="900" text-anchor="middle">c = 5.00</text>
  </g>

  <!-- Manipulator Handle A (Top Vertex / Leg a Controller) -->
  <g id="pyth-handle-a" transform="translate(360, 196)" data-draggable="pyth-handle-a" style="cursor:ns-resize;">
    <!-- Pulse Ring -->
    <circle cx="0" cy="0" r="22" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="1" stroke-dasharray="3 3" />
    <!-- Tactile Handle Bead -->
    <circle cx="0" cy="0" r="15" fill="#10b981" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <!-- Vertical Drag Icon & Label -->
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↕</text>
  </g>

  <!-- Manipulator Handle B (Right Vertex / Leg b Controller) -->
  <g id="pyth-handle-b" transform="translate(472, 280)" data-draggable="pyth-handle-b" style="cursor:ew-resize;">
    <!-- Pulse Ring -->
    <circle cx="0" cy="0" r="22" fill="#3b82f6" fill-opacity="0.2" stroke="#3b82f6" stroke-width="1" stroke-dasharray="3 3" />
    <!-- Tactile Handle Bead -->
    <circle cx="0" cy="0" r="15" fill="#3b82f6" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <!-- Horizontal Drag Icon & Label -->
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↔</text>
  </g>
</svg>`,
      astSource: `(:scene :id "pythagoras" :type "Sim" :title "Pythagoras' Theorem (a² + b² = c²)" :stage "KS3 GEOMETRY" :duration 11.0
  (:vars (
    (:var :name "sideA" :val 3 :min 1 :max 15 :step 1 :unit "units" :label "Leg a")
    (:var :name "sideB" :val 4 :min 1 :max 15 :step 1 :unit "units" :label "Leg b")
  ))
  (:inputs (
    (:number :var "sideA" :label "Triangle Leg a" :min 1 :max 15 :step 1)
    (:number :var "sideB" :label "Triangle Leg b" :min 1 :max 15 :step 1)
  ))
  (:computed (
    (:name "hypotenuse" :expr "Math.sqrt(vars.sideA * vars.sideA + vars.sideB * vars.sideB).toFixed(2)")
    (:name "areaA" :expr "vars.sideA * vars.sideA")
    (:name "areaB" :expr "vars.sideB * vars.sideB")
    (:name "areaC" :expr "vars.sideA * vars.sideA + vars.sideB * vars.sideB")
  ))
  (:gestures (
    (:draggable :target "#pyth-handle-a" :axis "y" :min 100 :max 350)
    (:draggable :target "#pyth-handle-b" :axis "x" :min 360 :max 680)
    (:draggable :target "#pyth-rect-a" :axis "y" :min 100 :max 350)
    (:draggable :target "#pyth-rect-b" :axis "x" :min 360 :max 680)
  ))
  (:subtitles (
    (:start 0.00 :end 0.35 :en "Drag the handles or select Pythagorean triples to test right triangles." :es "Arrastra los controles o selecciona ternas pitagóricas para probar triángulos rectángulos.")
    (:start 0.35 :end 0.70 :en "Observe area conservation: square a² (emerald) plus square b² (sapphire) always equals square c² (amber)." :es "Observa la conservación de área: el cuadrado a² más el cuadrado b² siempre es igual a c².")
    (:start 0.70 :end 1.00 :en "a² + b² = c². The total number of unit square tiles is strictly conserved for all right triangles." :es "a² + b² = c². El número total de baldosas unitarias se conserva estrictamente.")
  ))
  (:keyframes (
    (:t 0.00 :title "Interactive Manipulative" :rule "Drag handles or enter custom figures to test Pythagorean triples")
    (:t 0.35 :title "Area Conservation" :rule "Square of side a has area a²; square of side b has area b²")
    (:t 0.70 :title "Vector Area Sum" :rule "Total square units: a² + b² = c²")
    (:t 1.00 :title "Hypotenuse Square c²" :rule "c = √(a² + b²) preserved across continuous geometry")
  ))
  (:interactive false)
  (:questions false)
  (:bindings (
    (:target "#pyth-txt-a" :attr "text" :expr "'a² = ' + (vars.sideA * vars.sideA)")
    (:target "#pyth-txt-b" :attr "text" :expr "'b² = ' + (vars.sideB * vars.sideB)")
    (:target "#pyth-txt-c" :attr "text" :expr "'c² = ' + (vars.sideA * vars.sideA + vars.sideB * vars.sideB)")
    (:target "#pyth-label-a" :attr "text" :expr "'a = ' + vars.sideA")
    (:target "#pyth-label-b" :attr "text" :expr "'b = ' + vars.sideB")
    (:target "#pyth-label-c" :attr "text" :expr "'c = ' + Math.sqrt(vars.sideA * vars.sideA + vars.sideB * vars.sideB).toFixed(2)")
  ))
)`
    }
  };

  const reg = global.ASTSceneRegistry || (typeof window !== 'undefined' ? window.ASTSceneRegistry : null);
  if (reg && typeof reg.registerFallbacks === 'function') {
    reg.registerFallbacks(EMBEDDED_FALLBACKS);
  }

  global.ASTSceneRegistryFallbacks = EMBEDDED_FALLBACKS;
  if (typeof window !== 'undefined') {
    window.ASTSceneRegistryFallbacks = EMBEDDED_FALLBACKS;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTSceneRegistryFallbacks: EMBEDDED_FALLBACKS };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
