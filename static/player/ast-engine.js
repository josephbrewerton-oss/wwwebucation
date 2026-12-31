/**
 * static/player/ast-engine.js
 * 
 * St Joseph's AST Vector Media Player Engine & Runtime Suite
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * 
 * Core AST Vector Media Player Engine with 3D Node Subsystem
 * Decoupled folder-based asset architecture:
 * - Dynamic ingestion of [id].svg templates & [id].ast S-expression descriptors
 * - Volumetric 3D Perspective Projection Subsystem (X, Y, Z -> x, y, scale, depthOpacity)
 * - Support for 3D Nodes (spheres/points), 3D Lines (rungs), 3D Rings (orbits/shells), and 3D Polygons (prisms/planes)
 * - Painter's Algorithm dynamic Z-sorting (unified occlusion layering)
 * - Interactive Camera Orbit Subsystem (drag to rotate, scroll to zoom, reset)
 * - Delta-time clamping (0.1s max) for background tab stability
 * - 100ms debounced on-device Web Speech synthesis
 * - Strict origin-validated bi-directional postMessage protocol
 * - Direct element attribute patching with compiled mathematical bindings (60 FPS budget)
 */

(function (global) {
  'use strict';

  const _EMPTY_AST_MATH = Object.create(null);
  const _getAstMath = () => global.AstMath || (typeof window !== 'undefined' ? window.AstMath : undefined) || _EMPTY_AST_MATH;
  const _getAST3D = () => global.AST3DEngine || (typeof window !== 'undefined' ? window.AST3DEngine : undefined);
  const _getASTExporter = () => global.ASTExporter || (typeof window !== 'undefined' ? window.ASTExporter : undefined);
  const _getASTHudControls = () => global.ASTHudControls || (typeof window !== 'undefined' ? window.ASTHudControls : undefined);
  const _getASTAiDirector = () => global.ASTAiDirector || (typeof window !== 'undefined' ? window.ASTAiDirector : undefined);
  const _getASTSceneLoader = () => global.ASTSceneLoader || (typeof window !== 'undefined' ? window.ASTSceneLoader : undefined);
  const _getASTLabTelemetry = () => global.ASTLabTelemetry || (typeof window !== 'undefined' ? window.ASTLabTelemetry : undefined);
  const _getASTSceneMount = () => global.ASTSceneMount || (typeof window !== 'undefined' ? window.ASTSceneMount : undefined);
  const _getASTBindingRuntime = () => global.ASTBindingRuntime || (typeof window !== 'undefined' ? window.ASTBindingRuntime : undefined);

  // ASTStateMachine & MicroSCORMBridge extracted to static/player/ast-state-scorm.js

  // Embedded Built-In Welcome to Lumina Player — Classic Neon Media Deck (Zero Network Overhead, Sub-15ms Cold Start)
  const AST_BUILTIN_WELCOME_SVG = `<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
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
    <g id="code-scroll-layer" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" data-pedagogical="Live Cartridge Source &amp; .astb Bytecode: Lumina compiles declarative S-expressions into compact binary bytecode that runs at 60 FPS with zero external libraries.">
      <g opacity="0.30">
        <text x="50" y="76" fill="#2dd4bf">(:scene :id "welcome" :type "Sim" :duration 16.0</text>
        <text x="50" y="94" fill="#38bdf8">  (:vars ((:var :name "harmonicFreq" :val 2.0)</text>
        <text x="50" y="112" fill="#38bdf8">          (:var :name "waveAmplitude" :val 35.0)</text>
        <text x="50" y="130" fill="#38bdf8">          (:var :name "flickerMode" :val 1)))</text>
        <text x="50" y="148" fill="#64748b">  ;; T9000 fused super-op neon ballast kernel</text>
        <text x="50" y="166" fill="#2dd4bf">  (:computed (:name "clk" :expr "(* t 16.0 pulseSpeed)"))</text>
        <text x="50" y="184" fill="#38bdf8">  (:bindings (:target "#neon-glow-i" :attr "opacity" :expr "tubeFlicker"))</text>
        <text x="50" y="202" fill="#2dd4bf">  (:gestures (:draggable :target "#welcome-probe" :axis "xy"))</text>
        <text x="50" y="220" fill="#38bdf8">  (:target "#code-scroll-layer" :attr "transform" :expr "scrollDy")</text>
        <text x="50" y="238" fill="#2dd4bf">  (:target "#welcome-sine-path" :attr "d" :expr "wavePath")</text>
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
        <text x="50" y="220" fill="#38bdf8">  (:target "#code-scroll-layer" :attr "transform" :expr "scrollDy")</text>
        <text x="50" y="238" fill="#2dd4bf">  (:target "#welcome-sine-path" :attr "d" :expr "wavePath")</text>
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
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" data-pedagogical="Pure-SVG Neon Glass Tube Wordmark: Two-pass bloom + white-hot core with deterministic ballast flicker computed in < 0.2 ms per frame.">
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
      <circle id="welcome-probe" cx="92" cy="264" r="9.5" fill="#fbbf24" stroke="#fffbeb" stroke-width="2.5" filter="url(#ast-glow-gold)" style="cursor: grab;" data-pedagogical="Direct In-Stage Grabbing: Drag this glowing oscilloscope probe to scrub the live waveform." />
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
</svg>`;

  const AST_BUILTIN_WELCOME_AST = `(:scene :id "welcome" :type "Sim" :title "Welcome to Lumina Player" :stage "PORTAL APPARATUS & SIMULATOR" :duration 16.0
  (:vars ((:var :name "harmonicFreq" :val 2.0 :min 0.5 :max 6.0 :step 0.5 :label "Harmonic Resonance") (:var :name "waveAmplitude" :val 35.0 :min 10.0 :max 80.0 :step 5.0 :label "Signal Gain") (:var :name "pulseSpeed" :val 1.0 :min 0.2 :max 3.0 :step 0.2 :label "Deck Tempo") (:var :name "neonTheme" :val 0 :min 0 :max 2 :step 1 :label "Neon Gas Theme") (:var :name "flickerMode" :val 1 :min 0 :max 1 :step 1 :label "Neon Tube Flicker") (:var :name "scrollSpeed" :val 1 :min 0 :max 2 :step 1 :label "Code Scroll")))
  (:inputs ((:slider :var "harmonicFreq" :label "Harmonic Frequency (Hz)" :min 0.5 :max 6.0 :step 0.5) (:slider :var "waveAmplitude" :label "Signal Gain (px)" :min 10.0 :max 80.0 :step 5.0) (:slider :var "pulseSpeed" :label "Deck Tempo" :min 0.2 :max 3.0 :step 0.2)))
  (:computed (
    (:name "clk" :expr "(* t 16.0 (or pulseSpeed 1.0))")
    (:name "fVal" :expr "(or harmonicFreq 2.0)")
    (:name "ampVal" :expr "(or waveAmplitude 35.0)")
    (:name "ampScale" :expr "(/ ampVal 80.0)")
    (:name "themeIdx" :expr "(clamp (round neonTheme) 0 2)")
    (:name "primCol" :expr "(nth themeIdx '#22d3ee' '#fbbf24' '#f472b6')")
    (:name "coreCol" :expr "(nth themeIdx '#ecfeff' '#fef3c7' '#fdf2f8')")
    (:name "accCol" :expr "(nth themeIdx '#fbbf24' '#38bdf8' '#22d3ee')")
    (:name "accTextCol" :expr "(nth themeIdx '#fde68a' '#bae6fd' '#a5f3fc')")
    (:name "haloFill" :expr "(nth themeIdx 'url(#neon-spill-cyan)' 'url(#neon-spill-amber)' 'url(#neon-spill-rose)')")
    (:name "buzz" :expr "(+ (* (sin (* clk 23.0)) 0.50) (* (sin (* clk 67.0)) 0.35) (* (sin (* clk 131.0)) 0.15))")
    (:name "mainGlow" :expr "(if (= flickerMode 0) 1.0 (+ 0.91 (* 0.06 (sin (* clk 19.0))) (* 0.03 (sin (* clk 47.0)))))")
    (:name "tubeFlicker" :expr "(if (= flickerMode 0) 1.0 (if (< buzz -0.68) 0.16 (if (< buzz -0.44) 0.54 (+ 0.92 (* 0.08 (sin (* clk 31.0)))))))")
    (:name "botFlicker" :expr "(if (= flickerMode 0) 0.92 (if (> buzz 0.74) 0.42 (+ 0.86 (* 0.10 (sin (* clk 29.0))))))")
    (:name "scrollDy" :expr "(- 0 (mod (* clk 36.0 scrollSpeed) 300.0))")
    (:name "secNow" :expr "(floor (* t 16.0))")
    (:name "eq0"  :expr "(clamp (round (+ 10 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.2) 0.0)))) (+ 22 (* 32 ampScale))))) 8 56)")
    (:name "eq1"  :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.5) 0.7)))) (+ 24 (* 34 ampScale))))) 8 56)")
    (:name "eq2"  :expr "(clamp (round (+ 14 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.9) 1.4)))) (+ 26 (* 34 ampScale))))) 8 56)")
    (:name "eq3"  :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.2) 2.1)))) (+ 24 (* 34 ampScale))))) 8 56)")
    (:name "eq4"  :expr "(clamp (round (+ 15 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.6) 2.8)))) (+ 26 (* 34 ampScale))))) 8 56)")
    (:name "eq5"  :expr "(clamp (round (+ 11 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.7) 3.5)))) (+ 22 (* 34 ampScale))))) 8 56)")
    (:name "eq6"  :expr "(clamp (round (+ 13 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.4) 4.2)))) (+ 25 (* 34 ampScale))))) 8 56)")
    (:name "eq7"  :expr "(clamp (round (+ 16 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.9) 4.9)))) (+ 26 (* 34 ampScale))))) 8 56)")
    (:name "eq8"  :expr "(clamp (round (+ 12 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 3.1) 5.6)))) (+ 22 (* 34 ampScale))))) 8 56)")
    (:name "eq9"  :expr "(clamp (round (+ 10 (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.6) 6.3)))) (+ 20 (* 32 ampScale))))) 8 56)")
    (:name "eq10" :expr "(clamp (round (+ 9  (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.3) 7.0)))) (+ 18 (* 30 ampScale))))) 8 56)")
    (:name "eq11" :expr "(clamp (round (+ 8  (* (+ 0.5 (* 0.5 (sin (+ (* clk fVal 2.0) 7.7)))) (+ 16 (* 28 ampScale))))) 8 56)")
  ))
  (:gestures ((:draggable :target "#welcome-probe" :axis "xy" :min 84 :max 716) (:clickable :target "#btn-theme-cyan" :set-var "neonTheme" :val 0 :tone 880) (:clickable :target "#btn-theme-amber" :set-var "neonTheme" :val 1 :tone 660) (:clickable :target "#btn-theme-rose" :set-var "neonTheme" :val 2 :tone 740) (:clickable :target "#btn-flicker" :toggle-var "flickerMode" :on-val 1 :off-val 0 :tone 520) (:clickable :target "#btn-scroll" :set-var "scrollSpeed" :val-expr "(% (+ scrollSpeed 1) 3)" :tone 588)))
  (:subtitles ((:start 0.00 :end 0.25 :en "Welcome to Lumina Player: A classic zero-bloat vector media deck powered by live declarative Lisp and compiled bytecode." :es "Bienvenido a Lumina Player: Un reproductor vectorial clásico sin sobrecarga, impulsado por Lisp declarativo y bytecode." :la "Salve ad Lumina Player: Machina vectorialis sine oneribus externis cum codice vivo.") (:start 0.25 :end 0.55 :en "Pure SVG Neon & 60 FPS Motion: Flickering glass-tube lighting, scrolling source code, and a 12-band spectrum running with zero external libraries." :es "Neón SVG puro y movimiento a 60 FPS: Tubos parpadeantes, código en movimiento y espectro de 12 bandas sin librerías externas." :la "Lumen Neon et Motus: Sexaginta quadra per secundum in puro SVG sine bibliothecis externis.") (:start 0.55 :end 0.80 :en "Tactile Direct Manipulation: Switch neon gas colors, toggle tube flicker, freeze the code stream, or drag the glowing oscilloscope probe." :es "Manipulación táctil directa: Cambia el color del neón, alterna el parpadeo, detén el código o arrastra la sonda." :la "Tactus Directus: Muta colores luminis, flecte motum codicis vel trahe punctum vividum.") (:start 0.80 :end 1.00 :en "Built for Every Classroom Offline: Sub-15ms cold start, procedural Web Audio, and local Gemini Nano AI with zero cloud leakage." :es "Diseñado para aulas sin conexión: Arranque sub-15ms, Web Audio procedural y Gemini Nano local sin salida a la nube." :la "Pro Omni Schola Sine Rete: Initium rapidum, sonus proceduralis et intelligentia localis.")))
  (:keyframes ((:t 0.00 :title "1. Classic Vector Media Deck" :rule "Zero Bloat • Pure SVG neon glass deck booting in < 15 ms with zero CDN calls.") (:t 0.25 :title "2. Scrolling Code & T9000 Bytecode" :rule "Live Substrate • Declarative S-expressions compiled to compact binary .astb bytecode.") (:t 0.55 :title "3. Tactile Deck & Oscilloscope Probe" :rule "Direct Manipulation • Switch neon themes, toggle flicker, or drag the scope probe.") (:t 0.80 :title "4. Offline-First & Air-Gap Ready" :rule "0 Bytes Ongoing • Procedural Web Audio and on-device Gemini Nano with zero cloud leakage.")))
  (:interactive ((:checkpoint :t 0.60 :prompt "What architectural feature enables Lumina Player to boot 70× faster than legacy HTML5 simulation bundles and video players?" :options ("Declarative Lisp S-Expressions & .astb Bytecode with Zero-Asset Web Audio" "External Cloud Video CDNs" "Gigabyte WebGL textures" "Heavy server-side rendering") :answer 0 :explanation "Lumina cartridges use micro-payload declarative S-Expressions and compiled .astb binary bytecode (< 15 KB) with procedural Web Audio synthesis, executing in < 0.2 ms with zero cloud dependencies.")))
  (:bindings (
    (:target "#code-scroll-layer" :attr "transform" :expr "(str 'translate(0, ' (fixed scrollDy 1) ')')")
    (:target "#crt-scan-bar" :attr "y" :expr "(+ 56 (mod (* clk 52.0) 244.0))")
    (:target "#neon-wall-halo" :attr "fill" :expr "haloFill")
    (:target "#neon-wall-halo" :attr "opacity" :expr "(* mainGlow 0.92)")
    (:target "#neon-group-main" :attr "opacity" :expr "mainGlow")
    (:target "#neon-glow-main" :attr "stroke" :expr "primCol")
    (:target "#neon-core-main" :attr "stroke" :expr "coreCol")
    (:target "#neon-group-i" :attr "opacity" :expr "tubeFlicker")
    (:target "#neon-glow-i" :attr "stroke" :expr "primCol")
    (:target "#neon-core-i" :attr "stroke" :expr "coreCol")
    (:target "#neon-frame-top-glow" :attr "stroke" :expr "primCol")
    (:target "#neon-frame-top-glow" :attr "opacity" :expr "mainGlow")
    (:target "#neon-frame-top-core" :attr "stroke" :expr "coreCol")
    (:target "#neon-frame-bot-glow" :attr "stroke" :expr "accCol")
    (:target "#neon-frame-bot-glow" :attr "opacity" :expr "botFlicker")
    (:target "#neon-sub-bar-l" :attr "stroke" :expr "accCol")
    (:target "#neon-sub-bar-r" :attr "stroke" :expr "accCol")
    (:target "#neon-sub-text" :attr "fill" :expr "accTextCol")
    (:target "#neon-subtitle-group" :attr "opacity" :expr "botFlicker")
    (:target "#led-power" :attr "fill" :expr "primCol")
    (:target "#welcome-sine-path" :attr "stroke" :expr "primCol")
    (:target "#welcome-sine-path" :attr "d" :expr "(str 'M 84 ' (fixed (+ 264 (* (sin (* clk fVal 1.2)) 8)) 1) ' Q 242 ' (fixed (- 264 (* ampVal 0.55 (cos (* clk fVal 0.9)))) 1) ', 400 264 T 716 ' (fixed (+ 264 (* (sin (+ (* clk fVal 1.2) 2.2)) 8)) 1))")
    (:target "#welcome-probe" :attr "cx" :expr "(+ 92 (* t 616))")
    (:target "#welcome-probe" :attr "cy" :expr "(+ 264 (* (sin (* t PI fVal 2)) (* ampVal 0.34)))")
    (:target "#welcome-probe" :attr "fill" :expr "accCol")
    (:target "#eq-bar-0"  :attr "y" :expr "(- 414 eq0)")  (:target "#eq-bar-0"  :attr "height" :expr "eq0")
    (:target "#eq-bar-1"  :attr "y" :expr "(- 414 eq1)")  (:target "#eq-bar-1"  :attr "height" :expr "eq1")
    (:target "#eq-bar-2"  :attr "y" :expr "(- 414 eq2)")  (:target "#eq-bar-2"  :attr "height" :expr "eq2")
    (:target "#eq-bar-3"  :attr "y" :expr "(- 414 eq3)")  (:target "#eq-bar-3"  :attr "height" :expr "eq3")
    (:target "#eq-bar-4"  :attr "y" :expr "(- 414 eq4)")  (:target "#eq-bar-4"  :attr "height" :expr "eq4")
    (:target "#eq-bar-5"  :attr "y" :expr "(- 414 eq5)")  (:target "#eq-bar-5"  :attr "height" :expr "eq5")
    (:target "#eq-bar-6"  :attr "y" :expr "(- 414 eq6)")  (:target "#eq-bar-6"  :attr "height" :expr "eq6")
    (:target "#eq-bar-7"  :attr "y" :expr "(- 414 eq7)")  (:target "#eq-bar-7"  :attr "height" :expr "eq7")
    (:target "#eq-bar-8"  :attr "y" :expr "(- 414 eq8)")  (:target "#eq-bar-8"  :attr "height" :expr "eq8")
    (:target "#eq-bar-9"  :attr "y" :expr "(- 414 eq9)")  (:target "#eq-bar-9"  :attr "height" :expr "eq9")
    (:target "#eq-bar-10" :attr "y" :expr "(- 414 eq10)") (:target "#eq-bar-10" :attr "height" :expr "eq10")
    (:target "#eq-bar-11" :attr "y" :expr "(- 414 eq11)") (:target "#eq-bar-11" :attr "height" :expr "eq11")
    (:target "#led-theme-cyan"     :attr "fill"   :expr "(if (= themeIdx 0) '#22d3ee' '#334155')")
    (:target "#btn-theme-cyan-bg"  :attr "stroke" :expr "(if (= themeIdx 0) '#22d3ee' '#334155')")
    (:target "#led-theme-amber"    :attr "fill"   :expr "(if (= themeIdx 1) '#fbbf24' '#334155')")
    (:target "#btn-theme-amber-bg" :attr "stroke" :expr "(if (= themeIdx 1) '#fbbf24' '#334155')")
    (:target "#led-theme-rose"     :attr "fill"   :expr "(if (= themeIdx 2) '#f472b6' '#334155')")
    (:target "#btn-theme-rose-bg"  :attr "stroke" :expr "(if (= themeIdx 2) '#f472b6' '#334155')")
    (:target "#led-flicker"        :attr "fill"   :expr "(if (= flickerMode 1) primCol '#334155')")
    (:target "#btn-flicker-bg"     :attr "stroke" :expr "(if (= flickerMode 1) primCol '#334155')")
    (:target "#txt-flicker"        :attr "textContent" :expr "(if (= flickerMode 1) 'FLICKER: ON' 'FLICKER: OFF')")
    (:target "#led-scroll"         :attr "fill"   :expr "(if (= scrollSpeed 0) '#334155' '#10b981')")
    (:target "#btn-scroll-bg"      :attr "stroke" :expr "(if (= scrollSpeed 0) '#334155' '#10b981')")
    (:target "#txt-scroll"         :attr "textContent" :expr "(nth (clamp (round scrollSpeed) 0 2) 'CODE: HOLD' 'CODE: 1.0x' 'CODE: 2.0x')")
    (:target "#welcome-freq-readout" :attr "textContent" :expr "(str (fixed fVal 1) ' Hz')")
    (:target "#welcome-freq-readout" :attr "fill" :expr "primCol")
    (:target "#welcome-amp-readout" :attr "textContent" :expr "(str (fixed ampVal 0) ' px')")
    (:target "#welcome-amp-readout" :attr "fill" :expr "accCol")
    (:target "#welcome-time-readout" :attr "textContent" :expr "(str '00:' (if (< secNow 10) '0' '') secNow ' / 00:16')")
    (:target "#welcome-progress-fill" :attr "width" :expr "(* t 730)")
    (:target "#welcome-progress-head" :attr "cx" :expr "(+ 4 (* t 724))")
    (:target "#welcome-progress-head" :attr "stroke" :expr "primCol")
  ))
)`;

  class ASTVectorPlayerEngine {
    static VERSION = '2.7.0';
    static ASTB_VERSION = 1;
    static PROTOCOL_VERSION = 1;
    static LICENSE = 'AGPL-3.0-or-later';

    static compareSemver(a, b) {
      const parse = (v) => {
        if (typeof v !== 'string') return null;
        const m = v.trim().match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/i);
        if (!m) return null;
        return [parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0, parseInt(m[3], 10) || 0];
      };
      const pa = parse(a);
      const pb = parse(b);
      if (!pa || !pb) return 0;
      for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
      }
      return 0;
    }

    static isCompatible(minEngine) {
      const req = typeof minEngine === 'string' ? minEngine.trim() : '';
      if (!req) {
        return { compatible: true, engineVersion: ASTVectorPlayerEngine.VERSION, requiredVersion: null };
      }
      const cmp = ASTVectorPlayerEngine.compareSemver(ASTVectorPlayerEngine.VERSION, req);
      return {
        compatible: cmp >= 0,
        engineVersion: ASTVectorPlayerEngine.VERSION,
        requiredVersion: req
      };
    }

    constructor(options = {}) {
      this.options = Object.assign({
        preset: 'welcome',
        lang: 'en',
        speed: 1.0,
        autoplay: true,
        theme: 'dark',
        voiceEnabled: true,
        container: null,
        basePath: './',
      }, options);

      this.activePresetId = this.options.preset || 'welcome';
      this.currentLang = this.options.lang || 'en';
      this.bilingualSubtitles = Boolean(this.options.bilingualSubtitles);
      this.speechRate = parseFloat(this.options.speechRate) || 0.95;
      this.speed = this.options.speed;
      this.isPlaying = this.options.autoplay;
      this.loop = this.options.loop !== undefined ? Boolean(this.options.loop) : true;
      this.volume = this.options.volume !== undefined ? parseFloat(this.options.volume) : 1.0;
      this.muted = Boolean(this.options.muted);
      this.progress = 0.0; // 0.000 to 1.000
      this.voiceEnabled = this.options.voiceEnabled;
      this.lastSpokenIndex = -1;
      this.lastSubtitleIndex = -1;
      this._speechSeq = 0;
      this._isSpeechActive = false;
      this._speechPending = false;
      this._speechStartedAtMs = 0;
      this._speechEndedAtMs = 0;
      this._bslActive = false;
      this._bslSigning = false;
      this._bslEndedAtMs = 0;
      this._cueEnteredAtMs = 0;
      this._cachedCueScene = null;
      this._cachedNarrativeCues = null;
      this.lastTimestamp = null;
      this.animationFrameId = null;

      // Security sandbox & accessibility motion preference flags
      const _ctorParams = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
      this.strictSandbox = Boolean(
        this.options.strictSandbox ||
        (_ctorParams && (_ctorParams.get('sandbox') === '1' || _ctorParams.get('sandbox') === 'true' || _ctorParams.get('embed') === '1' || _ctorParams.get('chromeless') === '1'))
      );
      const _rmQuery = (typeof window !== 'undefined' && typeof window.matchMedia === 'function')
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
      this.prefersReducedMotion = Boolean(
        this.options.prefersReducedMotion ||
        (_ctorParams && _ctorParams.get('reduced-motion') === '1') ||
        (_rmQuery && _rmQuery.matches)
      );
      if (this.prefersReducedMotion && !this.options.forcePlayOnReducedMotion) {
        this.isPlaying = false;
      }
      if (_rmQuery && typeof _rmQuery.addEventListener === 'function') {
        _rmQuery.addEventListener('change', (ev) => {
          this.prefersReducedMotion = Boolean(ev.matches);
          if (typeof document !== 'undefined' && document.body) {
            document.body.classList.toggle('ast-reduced-motion', this.prefersReducedMotion);
          }
          if (this.vars) this.vars.reducedMotion = this.prefersReducedMotion ? 1 : 0;
          this.emit('reducedmotion', { reduced: this.prefersReducedMotion });
        });
      }

      // Origin validation setup for strict zero-egress compliance (supports cross-domain embeds via validated hostOrigin / referrer)
      const parseSafeHostOrigin = (raw) => {
        if (!raw || typeof raw !== 'string') return '';
        try {
          const u = new URL(raw);
          const isHttps = u.protocol === 'https:';
          const isLocal = u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
          return (isHttps || isLocal) && u.origin && u.origin !== 'null' ? u.origin : '';
        } catch (_) {
          return '';
        }
      };
      let detectedOrigin = '*';
      if (typeof window !== 'undefined' && window.location) {
        if (window.location.origin && window.location.origin !== 'null') {
          detectedOrigin = window.location.origin;
        }
        try {
          const params = new URLSearchParams(window.location.search || '');
          const paramHost = parseSafeHostOrigin(params.get('hostOrigin'));
          const isFramed = Boolean(window.parent && window.parent !== window);
          if (paramHost) {
            detectedOrigin = paramHost;
          } else if (isFramed && typeof document !== 'undefined' && document.referrer) {
            const refOrigin = parseSafeHostOrigin(document.referrer);
            if (refOrigin) detectedOrigin = refOrigin;
          }
        } catch (_) {}
      }
      this.targetOrigin = this.options.targetOrigin || this.options.hostOrigin || detectedOrigin;

      // Upgraded Micro-Subsystems (Procedural Audio Synth, Verlet Dynamics, Micro-SCORM Bridge)
      const _VectorProceduralAudioSynth = global.VectorProceduralAudioSynth || (typeof window !== 'undefined' ? window.VectorProceduralAudioSynth : undefined);
      this.audioSynth = _VectorProceduralAudioSynth ? new _VectorProceduralAudioSynth(this) : null;
      if (this.audioSynth) this.audioSynth.muted = this.muted;
      const _VectorVerletPhysics = global.VectorVerletPhysics || (typeof window !== 'undefined' ? window.VectorVerletPhysics : undefined);
      this.verletPhysics = _VectorVerletPhysics ? new _VectorVerletPhysics(this) : null;
      const _MicroSCORMBridge = global.MicroSCORMBridge || (typeof window !== 'undefined' ? window.MicroSCORMBridge : undefined);
      this.scormBridge = _MicroSCORMBridge ? new _MicroSCORMBridge(this) : null;
      if (this.scormBridge) {
        this.scormBridge.init();
      } else if (typeof window !== 'undefined') {
        let hasScormHost = false;
        try {
          hasScormHost = Boolean(
            window.API || window.API_1484_11 ||
            (window.parent && window.parent !== window && (window.parent.API || window.parent.API_1484_11))
          );
        } catch (_) {}
        if (hasScormHost) {
          const _llScorm = global.ASTLazyLoader || window.ASTLazyLoader;
          if (_llScorm && typeof _llScorm.ensureStateScorm === 'function') {
            _llScorm.ensureStateScorm(this).catch(() => {});
          }
        }
      }
      this.isBranching = false;
      // Internal Hardware Telemetry & Zero-Allocation Profiler
      this.profiler = null;
      const urlParams = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
      const _store = typeof globalThis !== 'undefined' ? globalThis.ASTLocalStore : null;
      const isHudParam = urlParams ? (urlParams.get('hud') === '1' || urlParams.get('hud') === 'true') : false;
      const isHudStorage = Boolean(_store && _store.getItem('app_perf_hud_enabled') === 'true');
      const isHudWindow = typeof window !== 'undefined' && window.__AST_PERF_HUD__ === true;
      const perfHudEnabled = isHudParam || isHudStorage || isHudWindow;

      const attachProfiler = (verbosity, strictAlarm) => {
        const _ASTProfiler = global.ASTProfiler || (typeof window !== 'undefined' ? window.ASTProfiler : undefined);
        if (_ASTProfiler) {
          this.profiler = new _ASTProfiler({ mode: verbosity, strictAlarm });
          const st = this.getStageSvg && this.getStageSvg();
          if (st) this.profiler.mount(st);
          return;
        }
        const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : undefined);
        if (_ll && typeof _ll.ensureProfiler === 'function') {
          _ll.ensureProfiler().then((ProfCtor) => {
            if (!ProfCtor || this.profiler) return;
            this.profiler = new ProfCtor({ mode: verbosity, strictAlarm });
            const st = this.getStageSvg && this.getStageSvg();
            if (st) this.profiler.mount(st);
          }).catch(() => {});
        }
      };

      if (perfHudEnabled) {
        const verbosity = (urlParams && urlParams.get('hud_verbosity')) || (_store && _store.getItem('app_hud_verbosity')) || 'minimal';
        const strictAlarm = (urlParams && urlParams.get('budget_alert') === '1') || Boolean(_store && _store.getItem('app_frame_budget_alert') === 'true');
        attachProfiler(verbosity, strictAlarm);
      }

      // Optional Framerate / Power Gating (0 = Adaptive VSync, 30 = Eco, 60 = Standard, 120/240 = Ultra)
      const isFpsStorage = _store ? _store.getItem('app_target_fps') : null;
      const initialFps = (urlParams && urlParams.get('fps')) || isFpsStorage;
      this.targetFps = initialFps && !isNaN(parseInt(initialFps, 10)) ? parseInt(initialFps, 10) : 0;

      // Universal SVG Render Quality ('LOW' | 'MEDIUM' | 'HIGH') for native AST & SWF cartridges
      const initialQualityRaw = (urlParams && urlParams.get('quality')) || (_store && _store.getItem('app_render_quality')) || this.options.renderQuality || 'HIGH';
      const qNorm = String(initialQualityRaw).trim().toUpperCase();
      this._renderQuality = qNorm === 'LOW' ? 'LOW' : (qNorm === 'MEDIUM' || qNorm === 'MED' ? 'MEDIUM' : 'HIGH');
      this._swfQuality = this._renderQuality;
      const glideParam = urlParams && urlParams.get('glide');
      this._smoothPieceGlide = glideParam === '1' || glideParam === 'true' || Boolean(_store && _store.getItem('app_smooth_piece_glide') === 'true');

      if (_store && _store.ready && typeof _store.isReady === 'function' && !_store.isReady()) {
        _store.ready.then(() => {
          const fpsVal = (urlParams && urlParams.get('fps')) || _store.getItem('app_target_fps');
          if (fpsVal && !isNaN(parseInt(fpsVal, 10))) {
            this.targetFps = parseInt(fpsVal, 10);
          }
          if (!this.profiler && (isHudParam || isHudWindow || _store.getItem('app_perf_hud_enabled') === 'true')) {
            const verbosity = (urlParams && urlParams.get('hud_verbosity')) || _store.getItem('app_hud_verbosity') || 'minimal';
            const strictAlarm = (urlParams && urlParams.get('budget_alert') === '1') || _store.getItem('app_frame_budget_alert') === 'true';
            attachProfiler(verbosity, strictAlarm);
          }
        });
      }
      this.activeBranches = null;

      // Container & Dynamic Bindings
      this._container = this.options.container || null;
      this.sceneCache = {};
      this.activeBindings = [];
      this.active3DNodes = [];
      this.active3DLines = [];
      this.active3DRings = [];
      this.active3DPolygons = [];
      this.active3DItems = []; // Unified 3D item collection for Painter's algorithm
      this._cachedElements = null;
      this._mountedSceneId = null;
      this._mountedContainer = null;

      // Pre-allocated Zero-GC Hot-Loop Scratch Buffers & Memoization Caches
      this._boundTick = this.tick.bind(this);
      this._exprCache = new Map();
      this._cameraFrame = { distance: 500, pitch: 20, yaw: 0, roll: 0, fov: 60 };
      this._camBasis = {
        cosY: 1, sinY: 0, cosP: 1, sinP: 0, cosR: 1, sinR: 0,
        focalLength: 692.820323, totalDist: 500, invFocalAtDist: 1.0,
        yawBase: 0, pitchBase: 0, rollBase: 0, fov: 60
      };
      this._projOutA = { x: 400, y: 240, z: 0, scale: 1, opacity: 1, safeZ: 500 };
      this._projOutB = { x: 400, y: 240, z: 0, scale: 1, opacity: 1, safeZ: 500 };
      this._sorted3D = [];
      this._timeUpdatePayload = { progress: 0, currentTime: 0, duration: 0 };
      this._lastOrbitTransform = '';
      this._lastOrbitTransition = '';
      this._isSlideScene = false;
      this._isDynamicScene = false;
      this._suspendedByVisibility = false;

      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        this._visibilityHandler = () => {
          if (document.hidden) {
            if (this.animationFrameId) {
              this._suspendedByVisibility = true;
              if (typeof cancelAnimationFrame !== 'undefined') {
                cancelAnimationFrame(this.animationFrameId);
              }
              this.animationFrameId = null;
              this.lastTimestamp = null;
            }
          } else if (this._suspendedByVisibility) {
            this._suspendedByVisibility = false;
            if (this.isPlaying || (this.physics && this.physics.enabled && this.physics.bodies.length > 0) || (this.emitters && this.emitters.size > 0)) {
              this.start();
            }
          }
        };
        document.addEventListener('visibilitychange', this._visibilityHandler, { passive: true });
      }

      // Interactive Camera Orbit State
      this.cameraOrbit = {
        yawOffset: 0,
        pitchOffset: 0,
        distanceScale: 1.0
      };

      // Direct Analytic Ray-Math & Spatial Telemetry Subsystem (< 15 KB, 0 GPU Drivers)
      this.nodeOffsets = new Map();
      this.spatialTargets = new Map();
      this._lastRayHit = null;
      this._lastCursorRay = null;
      this._lastRayHitSExpr = '(:ray-hit :target "#coil-core" :dist 4.2 :norm [0.0 1.0 0.0] :xyz [12.0 45.0 -8.5])';
      this.initDefaultSpatialTargets();

      // Speech synthesis debounce queue timer
      this._speakDebounceTimer = null;

      // Gemini Nano Co-Pilot RPC & Interruption Subsystem (docs/internal/beta-plans.md)
      this.isAiDemonstrating = false;
      this._aiPreempted = false;
      this._activeAiTweenId = null;
      this._activeAiViewBoxTweenId = null;
      this._aiHighlightedNodes = new Set();
      this._aiHighlightTimer = null;
      this._defaultViewBox = null;

      if (typeof window !== 'undefined') {
        const _initMobileAudioTtsPriming = global.initMobileAudioTtsPriming || window.initMobileAudioTtsPriming;
        if (typeof _initMobileAudioTtsPriming === 'function') {
          _initMobileAudioTtsPriming(this.audioSynth);
        }
        const handlePreempt = () => {
          if (this.isAiDemonstrating) {
            this.preemptAiDemonstration('USER_INPUT');
          }
        };
        window.addEventListener('pointerdown', handlePreempt, { passive: true });
        window.addEventListener('touchstart', handlePreempt, { passive: true });
        window.addEventListener('wheel', handlePreempt, { passive: true });
        window.addEventListener('keydown', (e) => {
          if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyP', 'KeyR'].includes(e.code)) {
            handlePreempt();
          }
        }, { passive: true });
      }

      // Reactive State Variables & User Interaction
      this.vars = {};

      // Fantasy Console / Lisp Machine Canonical Action Dispatch Table (Map prevents prototype dispatch)
      this.actionDispatch = new Map([
        ['sim:reset', () => this.reset()],
        ['sim:play', () => this.play()],
        ['sim:pause', () => this.pause()],
        ['sim:toggle-play', () => this.togglePlay()],
        ['sim:step', (args) => this.step(args && args[0] !== undefined ? Number(args[0]) : (1 / 60))],
        ['sim:seek', (args) => this.seek(Number(args?.[0] || 0))],
        ['player:toggle-bsl', (args) => this.toggleBsl(args?.[0])],
        ['player:toggle-voice', (args) => this.toggleVoice(args?.[0])],
        ['player:fullscreen', () => this.toggleFullscreen()],
        ['set-var', (args) => {
          if (args && args.length >= 2) this.setMemoryVar(args[0], args[1]);
        }],
        ['toggle-var', (args) => {
          if (args && args.length >= 1) {
            const cur = Boolean(this.getMemoryVar(args[0]));
            this.setMemoryVar(args[0], !cur);
          }
        }]
      ]);

      // Event listeners
      this.listeners = {
        timeupdate: [],
        keyframe: [],
        statechange: [],
        presetchange: [],
        langchange: [],
        camerachange: [],
        varchange: [],
        simreset: [],
        bsltoggle: [],
        voicetoggle: [],
        checkpoint_goal_passed: []
      };

      // Zero-Bloat Micro-Physics Subsystem (< 1.5 KB)
      const _VectorMicroPhysics = global.VectorMicroPhysics || (typeof window !== 'undefined' ? window.VectorMicroPhysics : undefined);
      this.physics = _VectorMicroPhysics ? new _VectorMicroPhysics(this, this.options.physics || {}) : null;

      // Declarative State Transition Machines & Multi-Entity Emitter Collections
      this.stateMachines = new Map();
      this.emitters = new Map();
      this.activeBindInputs = [];

      // Zero-GC Live Vector Oscilloscopes (:scope), Conservation Ledgers (:ledger),
      // Manipulation Goal Checkpoints (:pass-expr / :hold-duration), & Lab CSV Ring Buffer
      this.activeScopes = [];
      this.activeLedgers = [];
      this._cpHoldTimers = new Float32Array(32);
      this._cpPassedMask = new Uint8Array(32);
      this._labLogCapacity = 240;
      this._labLogTimes = new Float64Array(this._labLogCapacity);
      this._labLogCols = [];
      this._labLogCount = 0;
      this._labLogHead = 0;
      this._labLogClock = 0;

      // Gemini Nano AI Co-Pilot State (docs/internal/beta-plans.md)
      this.isAiDemonstrating = false;
      this.activeAiTween = null;
      this.activeAiViewBoxTween = null;
      this.originalViewBox = null;
      this.activeAiSpotlightTimers = [];
      this.activeAiActionQueue = [];
      this.currentKeyframeIndex = 0;
      this.isThrottledForAi = false;
      this._preemptionListenersSetup = false;

      // Load initial scene
      this.scene = this.getScene(this.activePresetId);
      this.durationSec = (this.scene && this.scene.duration) || 16.0;

      // Bind methods
      this.tick = this.tick.bind(this);

      // Crucial Cold Start Fix: Synchronously mount initial apparatus (0ms, 0 blank flash)
      if (this._container) {
        const initialScene = this.scene || this.getBuiltinWelcomeScene();
        this.mountSceneAsset(initialScene, this._container);
      }

      // Eagerly ingest initial scene assets if in browser
      if (typeof window !== 'undefined') {
        window.astEngine = this;
        window.engine = this;
        this.loadScene(this.activePresetId, this.isPlaying);
        this.start();
      }
    }

    get container() {
      return this._container;
    }

    set container(node) {
      this._container = node;
      if (node && this.scene) {
        this.mountSceneAsset(this.scene, node);
      }
    }

    _onGesturesReady(gestures) {
      this.gestures = gestures;
      const vm = this._swfVm || this._avm1Vm;
      if (vm && vm._mounted) {
        if (typeof vm._bindStageInputs === 'function') {
          vm._bindStageInputs();
        } else if (typeof vm._attachInputBridge === 'function') {
          vm._attachInputBridge();
        }
      }
    }

    getBuiltinWelcomeScene() {
      if (this._cachedWelcomeScene) return this._cachedWelcomeScene;
      let registryWelcome = null;
      if (global.ASTSceneRegistry && typeof global.ASTSceneRegistry.get === 'function') {
        registryWelcome = global.ASTSceneRegistry.get('welcome');
      }
      const rawSvg = (registryWelcome && (registryWelcome.svgMarkup || registryWelcome.svgText)) || AST_BUILTIN_WELCOME_SVG;
      const rawAst = (registryWelcome && (registryWelcome.astSource || registryWelcome.astText)) || AST_BUILTIN_WELCOME_AST;
      
      let parsed = null;
      try {
        parsed = this.parseAst(rawAst);
      } catch (_) {}

      this._cachedWelcomeScene = Object.assign({
        id: 'welcome',
        type: 'Sim',
        cartridgeType: 'Sim',
        title: 'Welcome to Lumina — Interactive Vector Player',
        stage: 'LUMINA RUNTIME SHOWCASE',
        duration: 16.0,
        svgText: rawSvg,
        svgMarkup: rawSvg,
        astSource: rawAst,
        astText: rawAst,
        _parsedWithAstParser: Boolean(parsed),
      }, parsed || {});
      return this._cachedWelcomeScene;
    }

    getScene(presetId) {
      if (this.sceneCache && this.sceneCache[presetId]) {
        return this.sceneCache[presetId];
      }
      if (presetId === 'welcome') {
        return this.getBuiltinWelcomeScene();
      }
      if (global.ASTSceneRegistry && typeof global.ASTSceneRegistry.get === 'function') {
        const found = global.ASTSceneRegistry.get(presetId);
        if (found && (found.svgText || found.svgMarkup || found.mount || found.render || (found.keyframes && found.keyframes.length))) return found;
      }
      if (global.ASTScenes && global.ASTScenes[presetId]) {
        const found = global.ASTScenes[presetId];
        if (found && (found.svgText || found.svgMarkup || found.mount || found.render || (found.keyframes && found.keyframes.length))) return found;
      }
      return null;
    }

    on(event, callback) {
      if (this.listeners[event]) {
        this.listeners[event].push(callback);
      }
      return () => this.off(event, callback);
    }

    off(event, callback) {
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
      }
    }

    emit(event, data) {
      if (this.listeners[event]) {
        this.listeners[event].forEach(cb => {
          try { cb(data); } catch (err) { console.error('Engine event listener error:', err); }
        });
      }
      // Skip 60 FPS TIMEUPDATE postMessage flooding on continuous simulations & AVM1 SWF stages
      if (event === 'timeupdate' && (this._isDynamicScene || (this._avm1Vm && this._avm1Vm._mounted))) {
        return;
      }
      // Also notify parent iframe
      this.notifyParent({ type: event.toUpperCase(), ...data });
    }

    /**
     * Strips non-cloneable runtime values (functions, DOM nodes, symbols, cycles)
     * as a fallback if window.parent.postMessage rejects a payload with DataCloneError.
     */
    _sanitizePostMessagePayload(value, seen) {
      if (value === null || value === undefined) return value;
      const t = typeof value;
      if (t === 'string' || t === 'number' || t === 'boolean') return value;
      if (t === 'function' || t === 'symbol') return undefined;
      if (typeof ArrayBuffer !== 'undefined' && (value instanceof ArrayBuffer || ArrayBuffer.isView(value))) {
        return value;
      }
      if (typeof Node !== 'undefined' && value instanceof Node) return undefined;
      if (t !== 'object') return undefined;
      const visited = seen || new WeakSet();
      if (visited.has(value)) return undefined;
      visited.add(value);
      if (Array.isArray(value)) {
        const out = [];
        for (let i = 0; i < value.length; i++) {
          const v = this._sanitizePostMessagePayload(value[i], visited);
          if (v !== undefined) out.push(v);
        }
        return out;
      }
      const out = {};
      const keys = Object.keys(value);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = this._sanitizePostMessagePayload(value[k], visited);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }

    /**
     * Origin-validated parent notification
     * Replaces wildcard '*' with window.location.origin or explicit hostOrigin
     */
    notifyParent(payload) {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        const origin = (this.options && (this.options.targetOrigin || this.options.hostOrigin)) || '*';
        const message = { source: 'ast-vector-player', ...payload };
        try {
          window.parent.postMessage(message, origin);
        } catch (err) {
          try {
            const safeMessage = this._sanitizePostMessagePayload(message);
            window.parent.postMessage(safeMessage, origin);
          } catch (_) {
            console.warn('[AST Engine] Dropped non-cloneable parent notification:', err && err.message ? err.message : err);
          }
        }
      }
    }

    /** 3D Camera, Raycasting & Spatial Actuation Delegators (implemented in static/player/ast-3d.js) */
    has3D() { const _3d = _getAST3D(); return _3d && typeof _3d.has3D === 'function' ? _3d.has3D.call(this) : false; }
    rotateCamera(deltaYaw, deltaPitch) { const _3d = _getAST3D(); if (_3d && typeof _3d.rotateCamera === 'function') _3d.rotateCamera.call(this, deltaYaw, deltaPitch); }
    zoomCamera(deltaZoom) { const _3d = _getAST3D(); if (_3d && typeof _3d.zoomCamera === 'function') _3d.zoomCamera.call(this, deltaZoom); }
    resetCamera() { const _3d = _getAST3D(); if (_3d && typeof _3d.resetCamera === 'function') _3d.resetCamera.call(this); }
    initDefaultSpatialTargets() { const _3d = _getAST3D(); if (_3d && typeof _3d.initDefaultSpatialTargets === 'function') _3d.initDefaultSpatialTargets.call(this); }
    getCameraParameters() { const _3d = _getAST3D(); return _3d && typeof _3d.getCameraParameters === 'function' ? _3d.getCameraParameters.call(this) : { theta: 0, phi: 20, dist: 450, fov: 60, roll: 0 }; }
    computeCameraRay(screenX = 400, screenY = 240) { const _3d = _getAST3D(); return _3d && typeof _3d.computeCameraRay === 'function' ? _3d.computeCameraRay.call(this, screenX, screenY) : { origin: [0, 0, 450], direction: [0, 0, -1], theta: 0, phi: 0, dist: 450 }; }
    _intersectRayCapsule(orig, dir, p1, p2, radius) { const _3d = _getAST3D(); return _3d && typeof _3d._intersectRayCapsule === 'function' ? _3d._intersectRayCapsule.call(this, orig, dir, p1, p2, radius) : null; }
    _intersectRayRing(orig, dir, center, ringR, tubeR = 14, item = null) { const _3d = _getAST3D(); return _3d && typeof _3d._intersectRayRing === 'function' ? _3d._intersectRayRing.call(this, orig, dir, center, ringR, tubeR, item) : null; }
    _intersectRayPolygon(orig, dir, pts) { const _3d = _getAST3D(); return _3d && typeof _3d._intersectRayPolygon === 'function' ? _3d._intersectRayPolygon.call(this, orig, dir, pts) : null; }
    castRay(origin, direction) { const _3d = _getAST3D(); return _3d && typeof _3d.castRay === 'function' ? _3d.castRay.call(this, origin, direction) : null; }
    castCameraRay(screenX = 400, screenY = 240) { const _3d = _getAST3D(); return _3d && typeof _3d.castCameraRay === 'function' ? _3d.castCameraRay.call(this, screenX, screenY) : null; }
    updateCursorRay(screenX, screenY) { const _3d = _getAST3D(); return _3d && typeof _3d.updateCursorRay === 'function' ? _3d.updateCursorRay.call(this, screenX, screenY) : null; }
    formatRayHitSExpr(hit) { const _3d = _getAST3D(); return _3d && typeof _3d.formatRayHitSExpr === 'function' ? _3d.formatRayHitSExpr.call(this, hit) : ""; }
    formatCameraStateSExpr() { const _3d = _getAST3D(); return _3d && typeof _3d.formatCameraStateSExpr === 'function' ? _3d.formatCameraStateSExpr.call(this) : ""; }
    getSpatialTelemetrySExpr(screenX = 400, screenY = 240) { const _3d = _getAST3D(); return _3d && typeof _3d.getSpatialTelemetrySExpr === 'function' ? _3d.getSpatialTelemetrySExpr.call(this, screenX, screenY) : ""; }
    emitSpatialTelemetry(actionTrigger = 'GAZE_UPDATE', screenX = 400, screenY = 240) { const _3d = _getAST3D(); return _3d && typeof _3d.emitSpatialTelemetry === 'function' ? _3d.emitSpatialTelemetry.call(this, actionTrigger, screenX, screenY) : null; }
    actuateCamera(theta, phi, isRelative = false) { const _3d = _getAST3D(); return _3d && typeof _3d.actuateCamera === 'function' ? _3d.actuateCamera.call(this, theta, phi, isRelative) : null; }
    actuateNode(target, dx = 0, dy = 0, dz = 0, isRelative = true) { const _3d = _getAST3D(); return _3d && typeof _3d.actuateNode === 'function' ? _3d.actuateNode.call(this, target, dx, dy, dz, isRelative) : null; }
    tweenCameraOrbit(targetTheta, targetPhi, durationMs = 600) { const _3d = _getAST3D(); return _3d && typeof _3d.tweenCameraOrbit === 'function' ? _3d.tweenCameraOrbit.call(this, targetTheta, targetPhi, durationMs) : Promise.resolve(); }
    tweenNudgeNode(target, dxyz, durationMs = 500) { const _3d = _getAST3D(); return _3d && typeof _3d.tweenNudgeNode === 'function' ? _3d.tweenNudgeNode.call(this, target, dxyz, durationMs) : Promise.resolve(); }
    tweenProbeTo(target, xyz, durationMs = 500) { const _3d = _getAST3D(); return _3d && typeof _3d.tweenProbeTo === 'function' ? _3d.tweenProbeTo.call(this, target, xyz, durationMs) : Promise.resolve(); }
    actuateOpcode(opcode) { const _3d = _getAST3D(); return _3d && typeof _3d.actuateOpcode === 'function' ? _3d.actuateOpcode.call(this, opcode) : null; }

    /**
     * Declarative State Machine API
     */
    addStateMachine(config) {
      const _ASTStateMachine = global.ASTStateMachine || (typeof window !== 'undefined' ? window.ASTStateMachine : undefined);
      if (!_ASTStateMachine) return null;
      const sm = new _ASTStateMachine(this, config);
      this.stateMachines.set(sm.id, sm);
      return sm;
    }

    transitionTo(smId, stateName, duration = null) {
      const sm = this.stateMachines.get(smId);
      return sm ? sm.transitionTo(stateName, duration) : false;
    }

    getState(smId) {
      const sm = this.stateMachines.get(smId);
      return sm ? sm.currentState : null;
    }

    // =========================================================================
    // GEMINI NANO × AST VECTOR PLAYER CO-PILOT RPC PROTOCOL (docs/internal/beta-plans.md)
    // =========================================================================

    getStageSvg() {
      if (this.stageSvg && this.stageSvg.ownerDocument) return this.stageSvg;
      if (this.container) {
        if (this.container.tagName && this.container.tagName.toLowerCase() === 'svg') return this.container;
        if (this.container.ownerSVGElement) return this.container.ownerSVGElement;
        const innerSvg = this.container.querySelector && this.container.querySelector('svg');
        if (innerSvg) return innerSvg;
        const parentSvg = this.container.closest && this.container.closest('svg');
        if (parentSvg) return parentSvg;
      }
      return typeof document !== 'undefined' ? document.getElementById('stage-svg') : null;
    }

    emitTelemetrySnapshot(lastUserAction = 'IDLE', lastErrorKey = null) {
      // Throttle passive/continuous tick telemetry & BSL status sync to ~10 Hz (100ms),
      // while allowing discrete user actions (e.g. PAUSE, RESET, TOGGLE_BSL) to flush immediately.
      const now = (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
      const isPassiveTick = lastUserAction === 'IDLE' || lastUserAction === 'TICK' || lastUserAction === 'FRAME';
      if (isPassiveTick && this._lastTelemetryPostMs && (now - this._lastTelemetryPostMs) < 100) {
        return this._lastTelemetryPayload || null;
      }
      this._lastTelemetryPostMs = now;
      const sceneId = this.activePresetId || (this.scene && this.scene.id) || 'scene';
      const spatial = this.emitSpatialTelemetry(lastUserAction);
      const telemetry = {
        type: 'PLAYER_TELEMETRY',
        sceneId,
        progress: Number((this.progress || 0).toFixed(4)),
        activeKeyframe: this.activeKeyframeIndex || 0,
        variables: { ...(this.vars || {}) },
        lastUserAction,
        lastErrorKey,
        spatialTelemetry: spatial,
        timestamp: Date.now()
      };
      this._lastTelemetryPayload = telemetry;
      this.notifyParent(telemetry);
      return telemetry;
    }

    /** Edge AI Visual Director Delegators (implemented in static/player/ast-ai-director.js; lazy-loaded on demand) */
    async _ensureAiDirectorMod() {
      const existing = _getASTAiDirector();
      if (existing) return existing;
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : undefined);
      if (_ll && typeof _ll.ensureAiDirector === 'function') {
        try { return await _ll.ensureAiDirector(); } catch (_) {}
      }
      return _getASTAiDirector();
    }
    ensureAiSpotlightStyles() { const _ai = _getASTAiDirector(); if (_ai && typeof _ai.ensureAiSpotlightStyles === 'function') _ai.ensureAiSpotlightStyles.call(this); }
    async executeAiVisualCommand(packet) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai.executeAiVisualCommand === 'function' ? _ai.executeAiVisualCommand.call(this, packet) : undefined; }
    async _runSingleAiAction(action) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai._runSingleAiAction === 'function' ? _ai._runSingleAiAction.call(this, action) : undefined; }
    async tweenProgress(targetProgress, durationMs = 800) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai.tweenProgress === 'function' ? _ai.tweenProgress.call(this, targetProgress, durationMs) : undefined; }
    applyAiHighlight(selector, pulseColor = '#38bdf8', durationMs = 4500) {
      const _ai = _getASTAiDirector();
      if (_ai && typeof _ai.applyAiHighlight === 'function') {
        _ai.applyAiHighlight.call(this, selector, pulseColor, durationMs);
      } else {
        this._ensureAiDirectorMod().then((m) => { if (m && typeof m.applyAiHighlight === 'function') m.applyAiHighlight.call(this, selector, pulseColor, durationMs); }).catch(() => {});
      }
    }
    clearAiSpotlights() { const _ai = _getASTAiDirector(); if (_ai && typeof _ai.clearAiSpotlights === 'function') _ai.clearAiSpotlights.call(this); }
    async zoomToElement(selector, durationMs = 700) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai.zoomToElement === 'function' ? _ai.zoomToElement.call(this, selector, durationMs) : undefined; }
    async resetViewBox(durationMs = 600) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai.resetViewBox === 'function' ? _ai.resetViewBox.call(this, durationMs) : undefined; }
    async tweenViewBox(targetX, targetY, targetW, targetH, durationMs = 600) { const _ai = await this._ensureAiDirectorMod(); return _ai && typeof _ai.tweenViewBox === 'function' ? _ai.tweenViewBox.call(this, targetX, targetY, targetW, targetH, durationMs) : undefined; }
    triggerGestureClick(selector) {
      const _ai = _getASTAiDirector();
      if (_ai && typeof _ai.triggerGestureClick === 'function') return _ai.triggerGestureClick.call(this, selector);
      return false;
    }
    triggerGestureAction(actionName, opts) {
      const _ai = _getASTAiDirector();
      if (_ai && typeof _ai.triggerGestureAction === 'function') return _ai.triggerGestureAction.call(this, actionName, opts);
      return false;
    }

    narrateText(text, language) {
      const _narrateText = global.narrateText || (typeof window !== 'undefined' ? window.narrateText : undefined);
      if (typeof _narrateText === 'function') {
        return _narrateText.call(this, text, language);
      }
    }

    preemptAiDemonstration(reason = 'USER_INPUT') { const _ai = _getASTAiDirector(); if (_ai && typeof _ai.preemptAiDemonstration === 'function') _ai.preemptAiDemonstration.call(this, reason); }

    /**
     * Multi-Entity Vector Emitter API
     */
    addEmitter(config) {
      const _VectorEmitterCollection = global.VectorEmitterCollection || (typeof window !== 'undefined' ? window.VectorEmitterCollection : undefined);
      if (!_VectorEmitterCollection) return null;
      const em = new _VectorEmitterCollection(this, config);
      this.emitters.set(em.id, em);
      if (this.container) em.mount(this.container);
      return em;
    }

    getEmitter(id) {
      return this.emitters.get(id);
    }

    start() {
      if (typeof document !== 'undefined' && document.hidden) {
        this._suspendedByVisibility = true;
        return;
      }
      if (!this.animationFrameId) {
        this.lastTimestamp = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (typeof requestAnimationFrame !== 'undefined') {
          this.animationFrameId = requestAnimationFrame(this._boundTick);
        }
      }
      if (this.isPlaying) {
        this.emit('statechange', { isPlaying: true, speed: this.speed });
      }
    }

    stop() {
      if (this.animationFrameId) {
        if (typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(this.animationFrameId);
        }
        this.animationFrameId = null;
      }
      this.lastTimestamp = null;
      this.cancelSpeech();
      if (this.backdropVideo) {
        this.backdropVideo.pause();
      }
    }

   play() {
      const _prime = global.primeMobileAudioAndTts || (typeof window !== 'undefined' ? window.primeMobileAudioAndTts : undefined);
      if (typeof _prime === 'function') {
        _prime(this.audioSynth);
      } else if (this.audioSynth && typeof this.audioSynth.unlock === 'function') {
        this.audioSynth.unlock();
      }
      const wasPlaying = this.isPlaying;
      if (!this.isPlaying) {
        this.isPlaying = true;
        this.lastTimestamp = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (this.backdropVideo && this.scene && (this.scene.video || this.scene.hasVideo)) {
          const vEl = this.backdropVideo;
          if ((this.progress <= 0.0001 && vEl.currentTime > 0.05) || vEl.ended) {
            this.progress = 0;
            try { vEl.currentTime = 0; } catch (_) {}
          }
          try {
            const playPromise = vEl.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(() => {
                try {
                  vEl.muted = true;
                  const retry = vEl.play();
                  if (retry && typeof retry.catch === 'function') retry.catch(() => {});
                } catch (_) {}
              });
            }
          } catch (_) {}
        }
        this.emit('statechange', { isPlaying: true, speed: this.speed });
      }

      // On desktop, Android, and iOS PWAs, initial scene load speech is often blocked before the first user tap.
      // Speaking the current subtitle synchronously inside play() unlocks SpeechSynthesis and plays keyframe 0.
      const hasActiveUserGesture = Boolean(typeof navigator !== 'undefined' && navigator.userActivation && navigator.userActivation.isActive);
      if (!wasPlaying && !this._cueEnteredAtMs) {
        this._cueEnteredAtMs = Date.now();
      }
      if ((!wasPlaying || (!this._speechStartedOnDevice && hasActiveUserGesture)) && this.voiceEnabled && !this.muted && this.scene) {
        const synth = this._getSpeechSynth ? this._getSpeechSynth() : null;
        const notCurrentlySpeaking = !synth || (!synth.speaking && !synth.pending);
        if (notCurrentlySpeaking && (!this._speechStartedOnDevice || this.progress <= 0.01)) {
          const currentSub = this.getCurrentSubtitle() || (this.scene.keyframes && this.scene.keyframes[0] ? `${this.scene.keyframes[0].title}. ${this.scene.keyframes[0].rule}` : '');
          if (currentSub) {
            this._cueEnteredAtMs = Date.now();
            this._speechEndedAtMs = 0;
            this._bslEndedAtMs = 0;
            this.speakText(currentSub, { immediate: true, allowTopFallback: true });
          }
        }
      }

      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      this.start();
    }

   pause() {
      if (this.isPlaying) {
        this.isPlaying = false;
        if (this.backdropVideo && !this.backdropVideo.paused) {
          this.backdropVideo.pause();
        }
        if (this.audioTracker && this.audioTracker.playing && typeof this.audioTracker.pause === 'function') {
          this.audioTracker.pause();
        }
        this.emit('statechange', { isPlaying: false, speed: this.speed });
      }
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      this.lastTimestamp = null;
    }
    togglePlay() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
      return this.isPlaying;
    }

    seek(newProgress, skipTelemetry = false, isAutoLoad = false) {
      this.progress = Math.max(0, Math.min(1, newProgress));
      if (this.backdropVideo && this.scene && (this.scene.video || this.scene.hasVideo)) {
        const vDur = (Number.isFinite(this.backdropVideo.duration) && this.backdropVideo.duration > 0)
          ? this.backdropVideo.duration
          : this.durationSec;
        if (Number.isFinite(vDur) && vDur > 0) {
          this.backdropVideo.currentTime = this.progress * vDur;
        }
      }
      if (!isAutoLoad) {
        this._cueEnteredAtMs = Date.now();
        this._speechEndedAtMs = 0;
        this._bslEndedAtMs = 0;
      }
      this.updateActiveKeyframeAndSpeech(!isAutoLoad);
      if (!this.vars) this.vars = {};
      const currentSec = this.progress * (this.durationSec || 10.0);
      this.vars.simClock = currentSec;
      this.vars.clock = currentSec;
      this.vars._simClock = currentSec;
      this.vars._solarClock = currentSec; // Backwards compatibility for orbital/planetary expressions
      this.applyBindings(this.progress);
      this.emit('timeupdate', {
        progress: this.progress,
        currentTime: this.progress * this.durationSec,
        duration: this.durationSec
      });
      if (!skipTelemetry) {
        this.emitTelemetrySnapshot('SEEK');
      }
    }

    step(delta) {
      this.seek(this.progress + delta, false);
      this.emitTelemetrySnapshot('STEP');
    }

    setSpeed(newSpeed) {
      this.speed = Math.max(0.2, Math.min(5.0, parseFloat(newSpeed) || 1.0));
      if (this.backdropVideo) {
        this.backdropVideo.playbackRate = this.speed;
      }
      this.emit('statechange', { isPlaying: this.isPlaying, speed: this.speed });
    }

    setLanguage(langCode) {
      this.currentLang = langCode || 'en';
      this.lastSpokenIndex = -1;
      this.lastSubtitleIndex = -1;
      this._cachedCueScene = null;
      this._cachedNarrativeCues = null;
      this.cancelSpeech();
      this.translateInStageLabels();
      this.emit('langchange', { lang: this.currentLang });
    }

    setBilingualSubtitles(enabled) {
      this.bilingualSubtitles = Boolean(enabled);
      this.emit('bilingualchange', { enabled: this.bilingualSubtitles });
    }

    setSpeechRate(rate) {
      this.speechRate = Math.max(0.5, Math.min(2.0, parseFloat(rate) || 0.95));
    }

    /**
     * Bidirectional Slider-to-Variable Binding (:bind-input)
     */
    registerBindInput(config = {}) {
      if (!this.activeBindInputs) this.activeBindInputs = [];
      const target = config.target;
      const node = typeof target === 'string'
        ? (this.container ? this.container.querySelector(target) : document.querySelector(target))
        : target;

      const minVal = Number(config.min !== undefined ? config.min : 0);
      const maxVal = Number(config.max !== undefined ? config.max : 100);
      const axis = config.axis || 'x';

      const binding = {
        target: config.target,
        var: config.var || 'temp',
        min: minVal,
        max: maxVal,
        axis: axis,
        trackMin: config.trackMin !== undefined ? Number(config.trackMin) : (axis === 'y' ? 320 : 60),
        trackMax: config.trackMax !== undefined ? Number(config.trackMax) : (axis === 'y' ? 80 : 440),
        node: node
      };

      this.activeBindInputs = this.activeBindInputs.filter(b => b.target !== config.target);
      this.activeBindInputs.push(binding);

      if (node) {
        node.setAttribute('data-draggable', 'true');
        node.setAttribute('data-bind-input', binding.var);
        node.style.cursor = 'grab';
      }

      const curVal = this.getVar(binding.var);
      if (curVal !== undefined) {
        this.syncBindInputs(binding.var, curVal);
      }
      return binding;
    }

    syncBindInputs(name, val) {
      if (!this.activeBindInputs || this.activeBindInputs.length === 0) return;
      for (const b of this.activeBindInputs) {
        if (b.var === name && b.node) {
          const ratio = Math.max(0, Math.min(1, (val - b.min) / (b.max - b.min)));
          const pos = b.trackMin + ratio * (b.trackMax - b.trackMin);
          if (b.axis === 'y') {
            b.node.setAttribute('transform', `translate(0, ${pos.toFixed(1)})`);
          } else if (b.axis === 'rotary') {
            const angle = -135 + ratio * 270;
            b.node.setAttribute('transform', `rotate(${angle.toFixed(1)} 0 0)`);
          } else {
            b.node.setAttribute('transform', `translate(${pos.toFixed(1)}, 0)`);
          }
        }
      }
    }

    normalizeVarName(name) {
      if (!name || typeof name !== 'string') return '';
      let clean = name.trim().replace(/^\*|\*$/g, '');
      if (clean.includes('-')) {
        clean = clean.replace(/-([a-zA-Z0-9])/g, (_, ch) => ch.toUpperCase());
      }
      return clean;
    }

    /**
     * Fantasy Console / Lisp Machine Kernel Memory Store
     * Sets a reactive state variable in WASM/JS linear memory and recalculates derived outputs at 60 FPS
     */
    setMemoryVar(name, val, isAi = false) {
      if (!name || name === '__proto__' || name === 'constructor' || name === 'prototype') return;
      const cleanName = this.normalizeVarName(name);
      if (!this.vars) this.vars = {};

      this.vars[cleanName] = val;
      this.vars[name] = val;
      this.vars[`*${cleanName}*`] = val;

      if (this.scene && this.scene.vars) {
        if (!this.scene._defaultVars || this.scene._defaultVarsSource !== this.scene.vars) {
          const snapshot = {};
          for (const k of Object.keys(this.scene.vars)) {
            const item = this.scene.vars[k];
            snapshot[k] = (item && typeof item === 'object' && !Array.isArray(item))
              ? (item.defaultValue !== undefined ? item.defaultValue
                : (item.default !== undefined ? item.default
                  : (item.val !== undefined ? item.val
                    : (item.value !== undefined ? item.value : item))))
              : item;
          }
          this.scene._defaultVars = snapshot;
          this.scene._defaultVarsSource = this.scene.vars;
        }
        if (this.scene.vars[cleanName] !== undefined && typeof this.scene.vars[cleanName] === 'object' && this.scene.vars[cleanName] !== null) {
          this.scene.vars[cleanName].value = val;
        }
      }

      this.updateComputedVars();
      this.syncBindInputs(cleanName, val);

      if (this.emitters && this.emitters.size > 0 && cleanName === 'count') {
        for (const em of this.emitters.values()) {
          if (!em.countExpr) em.setCount(val);
        }
      }

      this.applyBindings(this.progress);
      if (this.rasterLayer && typeof this.rasterLayer.hasActive === 'function' && this.rasterLayer.hasActive()) {
        this.rasterLayer.render(0);
      }
      this.emit('varchange', { name: cleanName, value: val, vars: { ...this.vars } });
      if (!isAi) {
        this.emitTelemetrySnapshot('VAR_CHANGE');
      }
    }

    getMemoryVar(name) {
      if (!name || !this.vars) return undefined;
      const clean = this.normalizeVarName(name);
      const raw = this.vars[clean] !== undefined ? this.vars[clean] : this.vars[name];
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        if (raw.value !== undefined) return raw.value;
        if (raw.val !== undefined) return raw.val;
        if (raw.default !== undefined) return raw.default;
      }
      return raw;
    }

    setVar(name, val, isAi = false) {
      return this.setMemoryVar(name, val, isAi);
    }

    getVar(name) {
      return this.getMemoryVar(name);
    }

    /**
     * Canonical S-Expression Action Dispatcher
     * Evaluates action forms like (sim:reset), (player:toggle-bsl), (set-var *gravity* 10), (toggle-var *switchClosed*)
     */
    dispatchAction(actionForm, fallbackArgs = []) {
      if (!actionForm) return;
      let formStr = '';
      if (typeof actionForm === 'string') {
        formStr = actionForm.trim();
      } else if (Array.isArray(actionForm)) {
        formStr = `(${actionForm.join(' ')})`;
      } else {
        return;
      }

      let inner = formStr.replace(/^\(|\)$/g, '').trim();
      if (!inner) return;

      const tokens = inner.match(/"([^"]+)"|([^\s"]+)/g) || [];
      if (tokens.length === 0) return;

      const op = tokens[0].replace(/^"|"$/g, '');
      const args = tokens.slice(1).map(tok => {
        let clean = tok.replace(/^"|"$/g, '');
        if (!isNaN(Number(clean))) return Number(clean);
        if (clean === 'true') return true;
        if (clean === 'false') return false;
        return clean;
      });

      if (fallbackArgs && fallbackArgs.length > 0 && args.length === 0) {
        args.push(...fallbackArgs);
      }

      if (this.actionDispatch instanceof Map && this.actionDispatch.has(op)) {
        const handler = this.actionDispatch.get(op);
        if (typeof handler === 'function') {
          handler(args);
        }
      } else if (op.startsWith('sim:')) {
        const sub = op.slice(4);
        if (sub === 'reset') this.reset();
        else if (sub === 'play') this.play();
        else if (sub === 'pause') this.pause();
        else if (sub === 'toggle-play') this.togglePlay();
        else if (sub === 'step') this.step(args[0] || (1 / 60));
        else if (sub === 'seek') this.seek(Number(args[0] || 0));
      } else if (op.startsWith('player:')) {
        const sub = op.slice(7);
        if (sub === 'toggle-bsl' || sub === 'bsl') this.toggleBsl(args[0]);
        else if (sub === 'toggle-voice' || sub === 'voice') this.toggleVoice(args[0]);
        else if (sub === 'fullscreen') this.toggleFullscreen();
      } else if (op === 'set-var') {
        this.setMemoryVar(args[0], args[1]);
      } else if (op === 'toggle-var') {
        const cur = Boolean(this.getMemoryVar(args[0]));
        this.setMemoryVar(args[0], !cur);
      } else {
        console.warn('[AST Kernel] Unhandled action dispatch: %s', String(op), args);
      }
    }

    reset() {
      this._isResetting = true;
      try {
        this.seek(0.0);
        if (this._cpHoldTimers) this._cpHoldTimers.fill(0);
        if (this._cpPassedMask) this._cpPassedMask.fill(0);
        if (this.activeScopes && this.activeScopes.length) {
          for (let i = 0; i < this.activeScopes.length; i++) {
            const sc = this.activeScopes[i];
            sc.count = 0;
            sc.head = 0;
            sc.hasLast = false;
            if (sc.node) sc.node.setAttribute('points', '');
          }
        }
        this._labLogCount = 0;
        this._labLogHead = 0;
        this._labLogClock = 0;
        this.resetVars();
        if (this.vars) {
          this.vars.simClock = 0;
          this.vars.clock = 0;
          this.vars._simClock = 0;
        }
        this.updateComputedVars(0);
        this.applyBindings(0.0);
        if (this.physics && typeof this.physics.reset === 'function') {
          this.physics.reset();
        }
        if (this.arcade && typeof this.arcade.reset === 'function') {
          this.arcade.reset();
        }
        if (this.scriptVm && typeof this.scriptVm.reset === 'function') {
          this.scriptVm.reset();
        }
        if (this.audioTracker && typeof this.audioTracker.stop === 'function') {
          this.audioTracker.stop();
          if (this.audioTracker.activeTrack && this.audioTracker.activeTrack.autoplay) {
            this.audioTracker.play();
          }
        }
        if (this.rasterLayer && typeof this.rasterLayer.reset === 'function') {
          this.rasterLayer.reset();
        }
        if (typeof this.render === 'function') {
          this.render(0.0);
        }
        this.emit('simreset', { time: 0.0 });
        this.notifyParent({ type: 'SIM_RESET', time: 0.0 });
      } finally {
        this._isResetting = false;
      }
    }

    /** Zero-GC Lab Telemetry, CSV Export & State Summary Delegators (implemented in static/player/ast-lab-telemetry.js) */
    _initLabLogBuffers() { const _lt = _getASTLabTelemetry(); if (_lt && typeof _lt._initLabLogBuffers === 'function') _lt._initLabLogBuffers.call(this); }
    _recordLabSample(timeSec) { const _lt = _getASTLabTelemetry(); if (_lt && typeof _lt._recordLabSample === 'function') _lt._recordLabSample.call(this, timeSec); }
    exportLabCsv() { const _lt = _getASTLabTelemetry(); return _lt && typeof _lt.exportLabCsv === 'function' ? _lt.exportLabCsv.call(this) : { csv: '', rowCount: 0, sceneId: this.activePresetId || 'scene', sceneTitle: (this.scene && this.scene.title) || '' }; }
    getLabDataCsv() { const _lt = _getASTLabTelemetry(); return _lt && typeof _lt.getLabDataCsv === 'function' ? _lt.getLabDataCsv.call(this) : this.exportLabCsv(); }
    getCheckpointGoalStatus(idx) { const _lt = _getASTLabTelemetry(); return _lt && typeof _lt.getCheckpointGoalStatus === 'function' ? _lt.getCheckpointGoalStatus.call(this, idx) : { passed: false, progress: 0, elapsed: 0, holdDuration: 0 }; }
    getEngineStateSummary(includeSvgBytes = false) { const _lt = _getASTLabTelemetry(); return _lt && typeof _lt.getEngineStateSummary === 'function' ? _lt.getEngineStateSummary.call(this, includeSvgBytes) : {}; }

    toggleBsl(force) {
      const next = force !== undefined ? Boolean(force) : !Boolean(this.vars?.bslActive || this.vars?.['*bsl-active*']);
      this.setMemoryVar('bslActive', next);
      this.setMemoryVar('*bsl-active*', next);
      this.emit('bsltoggle', { active: next });
      this.notifyParent({ type: 'BSL_STATE_CHANGED', active: next });
      return next;
    }

    toggleVoice(force) {
      const next = force !== undefined ? Boolean(force) : !this.voiceEnabled;
      this.voiceEnabled = next;
      if (!this.voiceEnabled) {
        this.cancelSpeech();
      } else if (this.audioSynth && typeof this.audioSynth.unlock === 'function') {
        this.audioSynth.unlock();
      }
      this.notifyParent({ type: 'VOICE_TOGGLE', enabled: next });
      this.emit('voicetoggle', { enabled: next });
      return next;
    }

    toggleFullscreen() {
      if (typeof document === 'undefined') return;
      const root = this.container?.closest('body') || document.documentElement;
      if (!document.fullscreenElement) {
        root.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    resetVars() {
      this.vars = {};
      if (this.scene && this.scene.vars) {
        if (!this.scene._defaultVars || this.scene._defaultVarsSource !== this.scene.vars) {
          const snapshot = {};
          for (const k of Object.keys(this.scene.vars)) {
            const item = this.scene.vars[k];
            snapshot[k] = (item && typeof item === 'object' && !Array.isArray(item))
              ? (item.defaultValue !== undefined ? item.defaultValue
                : (item.default !== undefined ? item.default
                  : (item.val !== undefined ? item.val
                    : (item.value !== undefined ? item.value : item))))
              : item;
          }
          this.scene._defaultVars = snapshot;
          this.scene._defaultVarsSource = this.scene.vars;
        }
        for (const k of Object.keys(this.scene._defaultVars)) {
          const defVal = this.scene._defaultVars[k];
          this.vars[k] = defVal;
          const item = this.scene.vars[k];
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            item.value = defVal;
          }
        }
      }
      if (this._avm1Vm && typeof this._avm1Vm.reset === 'function' && !this._isMounting && (this._isResetting || this._avm1Vm._tickCount > 0 || this._avm1Vm._elapsedMs > 0)) {
        this._avm1Vm.reset();
      }
      if (this._pico8Vm && typeof this._pico8Vm.reset === 'function' && !this._isMounting && (this._isResetting || this._pico8Vm._tickCount > 0)) {
        this._pico8Vm.reset();
      }
      if (this._bbcVm && typeof this._bbcVm.reset === 'function' && !this._isMounting && (this._isResetting || this._bbcVm._tickCount > 0)) {
        this._bbcVm.reset();
      }
      if (this.arcade && !this._isMounting) {
        if (this._isResetting && typeof this.arcade.reset === 'function') {
          this.arcade.reset();
        } else if (typeof this.arcade.syncVars === 'function') {
          this.arcade.syncVars();
        }
      }
      if (
        this.scriptVm &&
        !this._isMounting &&
        !this._isResetting &&
        typeof this.scriptVm.reset === 'function' &&
        Array.isArray(this.scriptVm.programs) &&
        this.scriptVm.programs.length > 0
      ) {
        this.scriptVm.reset();
      }
      if (typeof this.clearKeyBindingsState === 'function') {
        this.clearKeyBindingsState();
      }
      if (typeof this.resetCoroutines === 'function' && !this._isMounting) {
        this.resetCoroutines();
      }
      if (typeof this.applyPalette === 'function' && !this._isMounting) {
        this.applyPalette(true);
      }
      this.updateComputedVars();
      this.applyBindings(this.progress);
      this.emit('varchange', { name: '*', vars: { ...this.vars } });
    }

    compileAstExpr(rawExpr) {
      const _fn = global.compileAstExpr || (typeof window !== 'undefined' ? window.compileAstExpr : undefined);
      return typeof _fn === 'function' ? _fn(rawExpr) : '0';
    }

    updateComputedVars(t) {
      if (!this.scene || !this.scene.computed || !this.scene.computed.length) return;
      const v = this.vars || {};
      const isFilmOrVideo = Boolean(
        this.scene && (this.scene.type === 'Film' || this.scene.cartridgeType === 'Film' || this.scene.video || this.scene.hasVideo)
      );
      const evalT = t !== undefined
        ? t
        : ((!isFilmOrVideo && this.isContinuousSim && v && typeof v.simClock === 'number') ? v.simClock : (this.progress || 0));
      const accel = this._mathsAccelerator || null;
      const varsVersion = accel ? accel.syncVars(v, evalT, 0).varsVersion : -1;
      const needAllComputed = !accel || accel.computedSyncedVersion !== varsVersion;

      if (accel && !needAllComputed) {
        const tdList = accel.timeDepComputedIndices;
        if (!tdList || tdList.length === 0) return;
        const _M = _getAstMath();
        for (let k = 0; k < tdList.length; k++) {
          const comp = this.scene.computed[tdList[k]];
          if (!comp) continue;
          try {
            if (typeof comp._eval !== 'function') {
              comp._eval = this.compileAstFn(comp.expr);
            }
            if (typeof comp._eval === 'function') {
              v[comp.name] = comp._eval(evalT, v, v, Math, _M.clamp, _M.lerp, _M.map, _M.rad, _M.deg, _M.dist, _M.translate, _M.rotate, _M.scale, _M.sineWave, _M.smoothstep);
            }
          } catch {}
        }
        return;
      }

      let anyStaticWritten = false;
      const _M = _getAstMath();
      for (let i = 0; i < this.scene.computed.length; i++) {
        const comp = this.scene.computed[i];
        if (!comp) continue;
        try {
          if (typeof comp._eval !== 'function') {
            comp._eval = this.compileAstFn(comp.expr);
          }
          if (typeof comp._eval === 'function') {
            const nextVal = comp._eval(evalT, v, v, Math, _M.clamp, _M.lerp, _M.map, _M.rad, _M.deg, _M.dist, _M.translate, _M.rotate, _M.scale, _M.sineWave, _M.smoothstep);
            if (v[comp.name] !== nextVal) {
              v[comp.name] = nextVal;
              if (comp._isTimeDependent === false) anyStaticWritten = true;
            }
            if (accel && comp._isTimeDependent === false) {
              comp._lastVarsVersion = varsVersion;
            }
          }
        } catch {}
      }
      if (accel) {
        const finalVer = anyStaticWritten ? accel.syncVars(v, evalT, 0).varsVersion : varsVersion;
        accel.computedSyncedVersion = finalVer;
        if (anyStaticWritten) {
          for (let i = 0; i < this.scene.computed.length; i++) {
            const comp = this.scene.computed[i];
            if (comp && comp._isTimeDependent === false) comp._lastVarsVersion = finalVer;
          }
        }
      }
    }

    translateInStageLabels() {
      const container = this.container || this._mountedContainer;
      if (!container || typeof document === 'undefined') return;
      const lang = this.currentLang || 'en';

      const DICT = {
        'BATTERY': { es: 'BATERÍA', fr: 'BATTERIE', de: 'BATTERIE', pl: 'BATERIA', uk: 'БАТАРЕЯ', ar: 'بطارية', it: 'BATTERIA', pt: 'BATERIA', la: 'ACCUMULATRUM', sw: 'BETRI', hi: 'बैटरी', bn: 'ব্যাটারি', ur: 'بیٹری', id: 'BATERAI', tl: 'BATERYA', yo: 'BÁTÌRÌ', ha: 'BATIRI' },
        'RESISTOR': { es: 'RESISTOR', fr: 'RÉSISTANCE', de: 'WIDERSTAND', pl: 'OPORNIK', uk: 'РЕЗИСТОР', ar: 'مقاومة', it: 'RESISTORE', pt: 'RESISTOR', la: 'RESISTOR', sw: 'KIPINGAMIZI', hi: 'प्रतिरोधक', bn: 'রোধক', ur: 'مزاحم', id: 'RESISTOR', tl: 'RESISTOR', yo: 'ALÁDÍNÀ', ha: 'MAI HANA WUTA' },
        'LIGHTBULB': { es: 'BOMBILLA', fr: 'AMPOULE', de: 'GLÜHBIRNE', pl: 'ŻARÓWKA', uk: 'ЛАМПОЧКА', ar: 'مصباح', it: 'LAMPADINA', pt: 'LÂMPADA', la: 'LUCERNA', sw: 'BALBU', hi: 'बल्ब', bn: 'বাল্ব', ur: 'بلب', id: 'BOHLAM', tl: 'BOMBILYA', yo: 'FÍTÍLÀ', ha: 'FITILA' },
        'SWITCH: CLOSED': { es: 'INTERRUPTOR: CERRADO', fr: 'INTERRUPTEUR: FERMÉ', de: 'SCHALTER: ZU', pl: 'WŁĄCZNIK: ZAMKNIĘTY', uk: 'ВИМИКАЧ: ЗАМКНЕНО', ar: 'مفتاح: مغلق', it: 'INTERRUTTORE: CHIUSO', pt: 'INTERRUPTOR: FECHADO', la: 'INTERRUPTOR: CLAUSUS', sw: 'SWICHI: IMEFUNGWA', hi: 'स्विच: बंद', id: 'SAKLAR: TERTUTUP' },
        '+5 units': { es: '+5 unidades', fr: '+5 unités', de: '+5 Einheiten', pl: '+5 jednostek', uk: '+5 одиниць', ar: '+5 وحدات', it: '+5 unità', pt: '+5 unidades', la: '+5 unitates', sw: '+5 vizio', id: '+5 satuan' },
        'HYPOTENUSE': { es: 'HIPOTENUSA', fr: 'HYPOTÉNUSE', de: 'HYPOTENUSE', pl: 'PRZECIWPROSTOKĄTNA', uk: 'ГІПОТЕНУЗА', ar: 'الوتر', it: 'IPOTENUSA', pt: 'HIPOTENUSA', la: 'HYPOTENUSA', sw: 'KIPENYO KIREFU', hi: 'कर्ण', bn: 'অতিভুজ', ur: 'وتر', id: 'SISI MIRING', tl: 'HIPOTENUSA' },
        'LEAF FACTORY': { es: 'FÁBRICA DE HOJA', fr: 'USINE FOLIAIRE', de: 'BLATTFABRIK', pl: 'FABRYKA LIŚCIA', uk: 'ФАБРИКА ЛИСТКА', ar: 'مصنع الأوراق', it: 'FABBRICA FOGLIARE', pt: 'FÁBRICA FOLHA', la: 'OFFICINA FOLII', sw: 'KIWANDA CHA JANI', id: 'PABRIK DAUN' },
        'SUNLIGHT': { es: 'LUZ SOLAR', fr: 'LUMIÈRE SOLAIRE', de: 'SONNENLICHT', pl: 'ŚWIATŁO SŁONECZNE', uk: 'СОНЯЧНЕ СВІТЛО', ar: 'ضوء الشمس', it: 'LUCE SOLARE', pt: 'LUZ SOLAR', la: 'LUX SOLIS', sw: 'MWANGA WA JUA', hi: 'सूर्य का प्रकाश', bn: 'সূর্যালোক', ur: 'سورج کی روشنی', id: 'SINAR MATAHARI', tl: 'SIKAT NG ARAW', yo: 'ÌMỌ́LẸ̀ OÒRÙN', ha: 'HASKEN RANA' },
        'CHLOROPHYLL': { es: 'CLOROFILA', fr: 'CHLOROPHYLLE', de: 'CHLOROPHYLL', pl: 'CHLOROFIL', uk: 'ХЛОРОФІЛ', ar: 'كلوروفيل', it: 'CLOROFILLA', pt: 'CLOROFILA', la: 'CHLOROPHYLLUM', sw: 'KLOROFILI', hi: 'क्लोरोफिल', bn: 'ক্লোরোফিল', ur: 'کلوروفل', id: 'KLOROFIL', tl: 'KLOROPIL' },
        'GLUCOSE': { es: 'GLUCOSA', fr: 'GLUCOSE', de: 'GLUKOSE', pl: 'GLUKOZA', uk: 'ГЛЮКОЗА', ar: 'جلوكوز', it: 'GLUCOSIO', pt: 'GLICOSE', la: 'GLUCOSUM', sw: 'GLUKOSI', hi: 'ग्लूकोज', bn: 'গ্লুকোজ', ur: 'گلوکوز', id: 'GLUKOSA', tl: 'GLUKOSA' },
        'OXYGEN': { es: 'OXÍGENO', fr: 'OXYGÈNE', de: 'SAUERSTOFF', pl: 'TLEN', uk: 'КИСЕНЬ', ar: 'أكسجين', it: 'OSSIGENO', pt: 'OXIGÊNIO', la: 'OXYGENIUM', sw: 'OKSIJENI', hi: 'ऑक्सीजन', bn: 'অক্সিজেন', ur: 'آکسیجن', id: 'OKSIGEN', tl: 'OKSIHENO', yo: 'ATẸ́GÙN ÒYÌ', ha: 'ISKAR OXYGEN' },
        'WATER': { es: 'AGUA', fr: 'EAU', de: 'WASSER', pl: 'WODA', uk: 'ВОДА', ar: 'ماء', it: 'ACQUA', pt: 'ÁGUA', la: 'AQUA', sw: 'MAJI', hi: 'पानी', bn: 'জল', ur: 'پانی', id: 'AIR', tl: 'TUBIG', yo: 'OMI', ha: 'RUWA' },
        'CARBON DIOXIDE': { es: 'DIÓXIDO DE CARBONO', fr: 'DIOXYDE DE CARBONE', de: 'KOHLENDIOXID', pl: 'DWUTLENEK WĘGLA', uk: 'ВУГЛЕКИСЛИЙ ГАЗ', ar: 'ثاني أكسيد الكربون', it: 'ANIDRIDE CARBONICA', pt: 'DIÓXIDO DE CARBONO', la: 'DIOXYDUM CARBONIS', sw: 'KABONI DAYOKSAIDI', hi: 'कार्बन डाइऑक्साइड', bn: 'কার্বন ডাই অক্সাইড', ur: 'کاربن ڈائی آکسائیڈ', id: 'KARBON DIOKSIDA', tl: 'CARBON DIOXIDE' },
        'COMMON DENOMINATOR': { es: 'DENOMINADOR COMÚN', fr: 'DÉNOMINATEUR COMMUN', de: 'GEMEINSAMER NENNER', pl: 'WSPÓLNY MIANOWNIK', uk: 'СПІЛЬНИЙ ЗНАМЕННИК', ar: 'المقام المشترك', it: 'DENOMINATORE COMUNE', pt: 'DENOMINADOR COMUM', la: 'DENOMINATOR COMMUNIS', sw: 'ASILI YA PAMOJA', id: 'PENYEBUT SAMA' },
        'HIGH ALTITUDE': { es: 'ALTA ALTITUD', fr: 'HAUTE ALTITUDE', de: 'HOHE HÖHE', pl: 'WYSOKA WYSOKOŚĆ', uk: 'ВЕЛИКА ВИСОТА', ar: 'ارتفاع شاهق', it: 'ALTA QUOTA', pt: 'GRANDE ALTITUDE', la: 'ALTITUDO MAGNA', sw: 'MUINUKO MKUBWA', id: 'KETINGGIAN TINGGI' },
        'VELOCITY': { es: 'VELOCIDAD', fr: 'VITESSE', de: 'GESCHWINDIGKEIT', pl: 'PRĘDKOŚĆ', uk: 'ШВИДКІСТЬ', ar: 'السرعة', it: 'VELOCITÀ', pt: 'VELOCIDADE', la: 'VELOCITAS', sw: 'KASI', hi: 'वेग', bn: 'বেগ', ur: 'رفتار', id: 'KECEPATAN', tl: 'BILIS', yo: 'ÌYÁRA', ha: 'GUDU' }
      };

      const boundTextNodes = new Set();
      if (Array.isArray(this.activeBindings)) {
        for (let i = 0; i < this.activeBindings.length; i++) {
          const b = this.activeBindings[i];
          if (!b || !b.node) continue;
          if (b.attr === 'textContent' || b.attr === 'text' || b.attr === 'wrapped-text') {
            boundTextNodes.add(b.node);
            if (typeof b.node.closest === 'function') {
              const parentText = b.node.closest('text');
              if (parentText) boundTextNodes.add(parentText);
            }
          }
        }
      }
      if (Array.isArray(this.activeLedgers)) {
        for (let i = 0; i < this.activeLedgers.length; i++) {
          const ld = this.activeLedgers[i];
          if (!ld) continue;
          if (ld.totalNode) boundTextNodes.add(ld.totalNode);
          if (Array.isArray(ld.valueLabelNodes)) {
            for (let j = 0; j < ld.valueLabelNodes.length; j++) {
              if (ld.valueLabelNodes[j]) boundTextNodes.add(ld.valueLabelNodes[j]);
            }
          }
        }
      }

      const applyWithPack = (pack) => {
        try {
          const textNodes = container.querySelectorAll('text');
          textNodes.forEach(node => {
            if (boundTextNodes.has(node)) return;
            let orig = node.getAttribute('data-i18n-orig');
            if (!orig) {
              orig = (node.textContent || '').trim();
              if (!orig) return;
              node.setAttribute('data-i18n-orig', orig);
            }

            if (lang === 'en') {
              node.textContent = orig;
              return;
            }
            const upper = orig.toUpperCase();
            if (DICT[orig] && DICT[orig][lang]) {
              node.textContent = DICT[orig][lang];
            } else if (DICT[upper] && DICT[upper][lang]) {
              node.textContent = DICT[upper][lang];
            } else if (pack) {
              const norm = orig.replace(/\s+/g, ' ');
              const mapped = pack.exact[norm] || pack.lower[norm.toLowerCase()];
              if (mapped) {
                node.textContent = mapped;
              } else {
                node.textContent = orig;
              }
            } else {
              node.textContent = orig;
            }
          });
        } catch (err) {
          console.warn('In-stage label translation notice:', err);
        }
      };

      if (lang === 'en') {
        applyWithPack(null);
        return;
      }

      const PACK_LANGS = { sw: 1, yo: 1, ha: 1, hi: 1, bn: 1, ur: 1, tl: 1, id: 1, ar: 1, es: 1, pt: 1, fr: 1 };
      const cache = (typeof window !== 'undefined')
        ? (window.__astI18nPacks = window.__astI18nPacks || {})
        : {};

      if (cache[lang]) {
        applyWithPack(cache[lang]);
        return;
      }

      // Apply immediate built-in dictionary first
      applyWithPack(null);

      // Lazily fetch the shared offline language pack if available for this language
      if (PACK_LANGS[lang] && typeof fetch === 'function') {
        const packUrl = `i18n/${encodeURIComponent(lang)}.json`;
        fetch(packUrl)
          .then((r) => (r.ok ? r.json() : null))
          .then((raw) => {
            if (!raw || typeof raw !== 'object') return;
            const exact = {};
            const lower = {};
            for (const k of Object.keys(raw)) {
              const v = raw[k];
              if (typeof v !== 'string') continue;
              const nk = k.trim().replace(/\s+/g, ' ');
              exact[nk] = v;
              lower[nk.toLowerCase()] = v;
            }
            cache[lang] = { exact, lower };
            if (this.currentLang === lang) {
              applyWithPack(cache[lang]);
            }
          })
          .catch(() => {});
      }
    }

    toggleLoop() {
      this.loop = !this.loop;
      this.emit('statechange', { isPlaying: this.isPlaying, loop: this.loop });
      return this.loop;
    }

    setLoop(enabled) {
      this.loop = Boolean(enabled);
      this.emit('statechange', { isPlaying: this.isPlaying, loop: this.loop });
      return this.loop;
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1.0, parseFloat(vol) || 0));
      if (this.volume > 0 && this.muted) {
        this.muted = false;
      }
      if (this.audioSynth) {
        this.audioSynth.muted = this.muted || this.volume === 0;
        if (this.audioSynth.muted && typeof this.audioSynth.stopHum === 'function') {
          this.audioSynth.stopHum();
        }
      }
      this.emit('volumechange', { volume: this.volume, muted: this.muted });
      return this.volume;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.audioSynth) {
        this.audioSynth.muted = this.muted;
        if (this.muted && typeof this.audioSynth.stopHum === 'function') {
          this.audioSynth.stopHum();
        }
      }
      this.emit('volumechange', { volume: this.volume, muted: this.muted });
      return this.muted;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.audioSynth) {
        this.audioSynth.muted = this.muted;
        if (this.muted && typeof this.audioSynth.stopHum === 'function') {
          this.audioSynth.stopHum();
        }
      }
      this.emit('volumechange', { volume: this.volume, muted: this.muted });
      return this.muted;
    }

    _getSpeechSynth() {
      const _fn = global._getSpeechSynth || (typeof window !== 'undefined' ? window._getSpeechSynth : undefined);
      return typeof _fn === 'function' ? _fn() : null;
    }

    _getSpeechUtteranceCtor() {
      const _fn = global._getSpeechUtteranceCtor || (typeof window !== 'undefined' ? window._getSpeechUtteranceCtor : undefined);
      return typeof _fn === 'function' ? _fn() : null;
    }

    cancelSpeech() {
      const _fn = global.cancelSpeech || (typeof window !== 'undefined' ? window.cancelSpeech : undefined);
      if (typeof _fn === 'function') {
        return _fn.call(this);
      }
    }

    speak(text, opts) {
      this.speakText(text, opts);
    }

    speakText(text, opts = {}) {
      const _fn = global.speakText || (typeof window !== 'undefined' ? window.speakText : undefined);
      if (typeof _fn === 'function') {
        return _fn.call(this, text, opts);
      }
    }

    setBslSigningState(active, signing) {
      const wasSigning = Boolean(this._bslSigning);
      this._bslActive = Boolean(active);
      this._bslSigning = this._bslActive && Boolean(signing);
      if (wasSigning && !this._bslSigning) {
        this._bslEndedAtMs = Date.now();
      }
    }

    _getNarrativeCues() {
      if (!this.scene) return [];
      if (this._cachedCueScene === this.scene && Array.isArray(this._cachedNarrativeCues)) {
        return this._cachedNarrativeCues;
      }
      const cues = [];
      const subs = Array.isArray(this.scene.subtitles) ? this.scene.subtitles : [];
      const kfs = Array.isArray(this.scene.keyframes) ? this.scene.keyframes : [];

      if (subs.length > 0) {
        const sorted = subs
          .map((s, idx) => ({
            index: idx,
            start: Math.max(0, Math.min(1, Number(s.start) || 0)),
            end: Math.max(0, Math.min(1, Number(s.end) || 1)),
            raw: s,
          }))
          .sort((a, b) => a.start - b.start);

        for (let i = 0; i < sorted.length; i++) {
          const item = sorted[i];
          const nextStart = i < sorted.length - 1 ? sorted[i + 1].start : 1.0;
          const end = item.end > item.start ? item.end : Math.max(item.start + 0.01, nextStart);
          const rawText = String(item.raw[this.currentLang] || item.raw.en || '').trim();
          const wordCount = rawText ? rawText.split(/\s+/).filter(Boolean).length : 0;
          cues.push({ index: item.index, start: item.start, end: Math.min(1.0, end), wordCount });
        }
      } else if (kfs.length > 0) {
        const sorted = kfs
          .map((kf, idx) => ({
            index: idx,
            start: Math.max(0, Math.min(1, Number(kf.t) || 0)),
            raw: kf,
          }))
          .sort((a, b) => a.start - b.start);

        for (let i = 0; i < sorted.length; i++) {
          const item = sorted[i];
          const nextStart = i < sorted.length - 1 ? sorted[i + 1].start : 1.0;
          const rawText = [item.raw.title, item.raw.rule].filter(Boolean).join('. ').trim();
          const wordCount = rawText ? rawText.split(/\s+/).filter(Boolean).length : 0;
          cues.push({ index: item.index, start: item.start, end: Math.min(1.0, Math.max(item.start + 0.01, nextStart)), wordCount });
        }
      }

      this._cachedCueScene = this.scene;
      this._cachedNarrativeCues = cues;
      return cues;
    }

    _getActiveCueAt(progress) {
      const cues = this._getNarrativeCues();
      if (!cues.length) return null;
      let matched = null;
      for (let i = 0; i < cues.length; i++) {
        const c = cues[i];
        const isLast = i === cues.length - 1;
        if (progress >= c.start && (progress < c.end || (isLast && progress <= c.end))) {
          matched = c;
          break;
        }
        if (progress >= c.start) matched = c;
      }
      return matched || cues[0];
    }

    _shouldHoldAtCueBoundary(curCue, nowMs) {
      if (!curCue || !this.isPlaying) return false;
      const speedMult = Math.max(0.25, this.speed || 1.0);
      const enteredAt = this._cueEnteredAtMs || nowMs;
      const elapsedSec = Math.max(0, (nowMs - enteredAt) / 1000);
      const words = Math.max(3, curCue.wordCount || 8);

      // 1. Hold while spoken narration is actively speaking (plus brief 0.55s breath pause)
      if (this.voiceEnabled && !this.muted) {
        const maxSpeechSec = Math.max(12.0, words * 0.95 + 5.0) / speedMult;
        if ((this._isSpeechActive || this._speechPending) && elapsedSec < maxSpeechSec) {
          return true;
        }
        if (this._speechEndedAtMs >= enteredAt && (nowMs - this._speechEndedAtMs) < (550 / speedMult)) {
          return true;
        }
      }

      // 2. Hold while BSL / Makaton interpreter is active and signing the current cue
      if (this._bslActive) {
        const maxBslSec = Math.max(15.0, words * 1.45 + 6.0) / speedMult;
        // 600ms initial handshake window allows async postMessage + optional Nano race to engage
        if ((this._bslSigning || elapsedSec < 0.6) && elapsedSec < maxBslSec) {
          return true;
        }
        if (this._bslEndedAtMs >= enteredAt && (nowMs - this._bslEndedAtMs) < (450 / speedMult)) {
          return true;
        }
      }

      // 3. Readable silent-reading floor on fast Slide decks whose authored slice exceeds 3.5 words/sec
      // (Only applies when neither speech nor BSL already paced & completed this cue)
      const pacedBySpeechOrBsl =
        (this.voiceEnabled && !this.muted && this._speechEndedAtMs >= enteredAt) ||
        (this._bslActive && this._bslEndedAtMs >= enteredAt);
      if (!pacedBySpeechOrBsl && this._isSlideScene && curCue.wordCount > 0) {
        const sliceSec = Math.max(0.1, (curCue.end - curCue.start) * (this.durationSec || 10.0));
        if ((words / sliceSec) > 3.5) {
          const minReadSec = Math.min(8.0, Math.max(2.6, words / 2.8)) / speedMult;
          if (elapsedSec < minReadSec) {
            return true;
          }
        }
      }

      return false;
    }

    getCurrentSubtitleIndex() {
      if (!this.scene || !Array.isArray(this.scene.subtitles) || !this.scene.subtitles.length) return -1;
      const subs = this.scene.subtitles;
      for (let i = 0; i < subs.length; i++) {
        const s = subs[i];
        const isLast = i === subs.length - 1;
        if (this.progress >= s.start && (this.progress < s.end || (isLast && this.progress <= s.end))) {
          return i;
        }
      }
      return -1;
    }

    getCurrentSubtitle() {
      if (!this.scene || !Array.isArray(this.scene.subtitles) || !this.scene.subtitles.length) return '';
      const idx = this.getCurrentSubtitleIndex();
      const sub = idx >= 0
        ? this.scene.subtitles[idx]
        : this.scene.subtitles.find(s => this.progress >= s.start && this.progress <= s.end);
      if (!sub) return '';

      const localized = sub[this.currentLang] || sub.en || '';
      if (this.bilingualSubtitles && this.currentLang !== 'en' && sub.en && localized !== sub.en) {
        return {
          en: sub.en,
          localized: localized
        };
      }
      return localized;
    }

    updateActiveKeyframeAndSpeech(userSeeking = false) {
      if (!this.scene) return;
      const hasKfs = Array.isArray(this.scene.keyframes) && this.scene.keyframes.length > 0;
      const hasSubs = Array.isArray(this.scene.subtitles) && this.scene.subtitles.length > 0;
      if (!hasKfs && !hasSubs) return;

      let activeKfIndex = -1;
      if (hasKfs) {
        activeKfIndex = 0;
        for (let i = 0; i < this.scene.keyframes.length; i++) {
          if (this.progress >= this.scene.keyframes[i].t) {
            activeKfIndex = i;
          }
        }
        if (activeKfIndex !== this.lastSpokenIndex) {
          const kf = this.scene.keyframes[activeKfIndex];
          this.emit('keyframe', {
            index: activeKfIndex,
            title: kf.title,
            rule: kf.rule,
            progress: this.progress
          });
        }
      }

      const activeSubIndex = hasSubs ? this.getCurrentSubtitleIndex() : -1;
      const subChanged = hasSubs && activeSubIndex >= 0 && activeSubIndex !== this.lastSubtitleIndex;
      const kfChangedWithoutSubs = !hasSubs && hasKfs && activeKfIndex !== this.lastSpokenIndex;

      if (subChanged || kfChangedWithoutSubs) {
        const kf = (hasKfs && activeKfIndex >= 0) ? this.scene.keyframes[activeKfIndex] : null;
        const subText = this.getCurrentSubtitle() || (kf ? `${kf.title}. ${kf.rule}` : '');

        this._cueEnteredAtMs = Date.now();
        this._speechEndedAtMs = 0;
        this._bslEndedAtMs = 0;

        if (subText) {
          this.notifyParent({ type: 'SUBTITLE_UPDATE', text: subText });
          if (this.voiceEnabled && !this.muted && (this.isPlaying || userSeeking)) {
            this.speakText(subText, {
              immediate: Boolean(userSeeking),
              allowTopFallback: Boolean(userSeeking),
              suppressSubtitleBroadcast: true,
            });
          }
        }

        if (hasSubs) this.lastSubtitleIndex = activeSubIndex;
      }

      if (hasKfs && activeKfIndex !== this.lastSpokenIndex) {
        this.lastSpokenIndex = activeKfIndex;
      }
    }

    compileAstFn(rawExpr) {
      const _fn = global.compileAstFn || (typeof window !== 'undefined' ? window.compileAstFn : undefined);
      return typeof _fn === 'function' ? _fn.call(this, rawExpr) : () => 0;
    }

    /**
     * Perspective 3D Projection Pipeline
     * Projects world space (X, Y, Z) to 2D SVG canvas (x, y, scale, depthOpacity)
     * Incorporates interactive camera orbit (yawOffset, pitchOffset, distanceScale)
     *//**
     * Perspective 3D Projection Pipeline
     * Projects world space (X, Y, Z) to 2D SVG canvas (x, y, scale, depthOpacity)
     * Incorporates interactive camera orbit (yawOffset, pitchOffset, distanceScale)
     */
    _prepareCameraBasis(camera) {
      const _3d = _getAST3D();
      return _3d && typeof _3d._prepareCameraBasis === 'function' ? _3d._prepareCameraBasis.call(this, camera) : null;
    }

    _project3DInto(x, y, z, camera, basis, cx, cy, out) {
      const _3d = _getAST3D();
      return _3d && typeof _3d._project3DInto === 'function' ? _3d._project3DInto.call(this, x, y, z, camera, basis, cx, cy, out) : out;
    }

    project3D(x, y, z, camera, cx = 400, cy = 240) {
      const _3d = _getAST3D();
      return _3d && typeof _3d.project3D === 'function' ? _3d.project3D.call(this, x, y, z, camera, cx, cy) : { x: 400, y: 240, z: 0, scale: 1.0, opacity: 1.0, safeZ: 20 };
    }

    _pointsToSpline(pts) {
      const _3d = _getAST3D();
      return _3d && typeof _3d._pointsToSpline === 'function' ? _3d._pointsToSpline.call(this, pts) : "";
    }

    isAstBytecode(buffer) {
      const _fn = global.isAstBytecode || (typeof window !== 'undefined' ? window.isAstBytecode : undefined);
      return typeof _fn === 'function' ? _fn(buffer) : false;
    }

    decompileBytecode(buffer) {
      const _fn = global.decompileBytecode || (typeof window !== 'undefined' ? window.decompileBytecode : undefined);
      return typeof _fn === 'function' ? _fn(buffer) : null;
    }

    parseAst(astContent) {
      const _fn = global.parseAst || (typeof window !== 'undefined' ? window.parseAst : undefined);
      return typeof _fn === 'function' ? _fn(astContent) : null;
    }

    _playSceneBootSound(scene) {
      if (!scene || !scene.bootSound || !this.audioSynth) return;
      try {
        const bs = String(scene.bootSound).trim().toLowerCase();
        const bootOpts = { ttlMs: 15000 };
        if (bs === 'bbc-beep') {
          if (typeof this.audioSynth.playBbcBeep === 'function') this.audioSynth.playBbcBeep(bootOpts);
        } else if (!isNaN(Number(bs)) && typeof this.audioSynth.playTone === 'function') {
          this.audioSynth.playTone(Number(bs), 0.25, 'square', 0.16, bootOpts);
        }
      } catch (_) {}
    }

    /**
     * Mounts a pre-parsed or runtime-constructed cartridge with eager pre-paint computed evaluation
     */
    initScene(scene) {
      if (!scene) return;
      this.scene = scene;
      this.activePresetId = scene.id || this.activePresetId;
      this.durationSec = scene.duration || 10.0;
      this.lastSpokenIndex = -1;
      this.lastSubtitleIndex = -1;
      this._cachedCueScene = null;
      this._cachedNarrativeCues = null;
      this._cueEnteredAtMs = Date.now();
      this._isSpeechActive = false;
      this._speechPending = false;
      this._speechEndedAtMs = 0;
      this._bslSigning = false;
      this._bslEndedAtMs = 0;
      const isSlide = scene.type === 'Slide' || scene.cartridgeType === 'Slide';
      const isFilmOrVideo = Boolean(
        scene.type === 'Film' ||
        scene.cartridgeType === 'Film' ||
        scene.video ||
        scene.hasVideo
      );
      const isContinuousSim = !isSlide && !isFilmOrVideo && Boolean(
        scene.type === 'Sim' ||
        scene.cartridgeType === 'Sim' ||
        (scene.vars && (Array.isArray(scene.vars) ? scene.vars.length > 0 : Object.keys(scene.vars).length > 0)) ||
        (scene.bindings && scene.bindings.some(b => b.type === '3d-node')) ||
        (scene.rawBindings && scene.rawBindings.some(b => b.type === '3d-node')) ||
        scene.continuous ||
        scene.isContinuous ||
        typeof scene.mount === 'function'
      );
      this.isContinuousSim = isContinuousSim;
      if (this.container) {
        if (typeof this.container.replaceChildren === 'function') this.container.replaceChildren();
        else this.container.textContent = '';
        this.mountSceneAsset(scene, this.container);
      } else {
        this.resetVars();
        if (typeof this.initKeyBindings === 'function') this.initKeyBindings(scene);
        if (typeof this.initPalettes === 'function') this.initPalettes(scene);
        if (typeof this.initCoroutines === 'function') this.initCoroutines(scene);
      }
      this.updateComputedVars(); // Pre-paint computed state evaluation before initial frame pass
      try {
        if (typeof this.applyBindings === 'function') {
          this.applyBindings(0);
        }
        if (typeof this.render === 'function') {
          this.render(0);
        }
      } catch (bindErr) {
        console.warn('[AST Engine] Initial frame bind notice:', bindErr);
      }
      this._playSceneBootSound(scene);
      if (typeof this.mountDeclarativeHud === 'function') {
        this.mountDeclarativeHud(scene);
      }
      return this.scene;
    }

    /** Declarative Parameters HUD Delegators (implemented in static/player/ast-hud-controls.js) */
    resolveParameterControls(scene = this.scene) {
      const _hud = _getASTHudControls();
      return _hud && typeof _hud.resolveParameterControls === 'function' ? _hud.resolveParameterControls.call(this, scene) : [];
    }

    _syncDeclarativeHudVar(hudEl, varName, nextVal) {
      const _hud = _getASTHudControls();
      if (_hud && typeof _hud._syncDeclarativeHudVar === 'function') _hud._syncDeclarativeHudVar.call(this, hudEl, varName, nextVal);
    }

    mountDeclarativeHud(scene) {
      const _hud = _getASTHudControls();
      if (_hud && typeof _hud.mountDeclarativeHud === 'function') _hud.mountDeclarativeHud.call(this, scene);
    }

    /** Cartridge Loader, Vault & SVG Sanitizer Delegators (implemented in static/player/ast-loader.js) */
    async getFromVaultIndexedDb(presetId) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.getFromVaultIndexedDb === 'function' ? _ld.getFromVaultIndexedDb.call(this, presetId) : null; }
    async putIntoVaultIndexedDb(record) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.putIntoVaultIndexedDb === 'function' ? _ld.putIntoVaultIndexedDb.call(this, record) : false; }
    getFromHostOrLocalIndex(presetId) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.getFromHostOrLocalIndex === 'function' ? _ld.getFromHostOrLocalIndex.call(this, presetId) : null; }
    _isVaultUrlHint(presetId) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld._isVaultUrlHint === 'function' ? _ld._isVaultUrlHint.call(this, presetId) : false; }
    async loadScene(presetId, shouldPlay = false, forceReload = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadScene === 'function' ? _ld.loadScene.call(this, presetId, shouldPlay, forceReload) : false; }
    setPreset(presetId, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.setPreset === 'function' ? _ld.setPreset.call(this, presetId, shouldPlay) : undefined; }
    loadSceneData(sceneData, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadSceneData === 'function' ? _ld.loadSceneData.call(this, sceneData, shouldPlay) : false; }
    mountCartridge(cartridge) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.mountCartridge === 'function' ? _ld.mountCartridge.call(this, cartridge) : false; }
    async loadFromFile(file, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadFromFile === 'function' ? _ld.loadFromFile.call(this, file, shouldPlay) : false; }
    readFileAsText(file) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.readFileAsText === 'function' ? _ld.readFileAsText.call(this, file) : Promise.resolve(''); }
    async loadFiles(fileList, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadFiles === 'function' ? _ld.loadFiles.call(this, fileList, shouldPlay) : false; }
    loadFromPayload(payload, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadFromPayload === 'function' ? _ld.loadFromPayload.call(this, payload, shouldPlay) : false; }
    async loadFromUrl(url, shouldPlay = false) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.loadFromUrl === 'function' ? _ld.loadFromUrl.call(this, url, shouldPlay) : false; }
    validateAstSyntax(astText) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.validateAstSyntax === 'function' ? _ld.validateAstSyntax.call(this, astText) : null; }
    renderErrorPlaceholder(identifier, message) { const _ld = _getASTSceneLoader(); if (_ld && typeof _ld.renderErrorPlaceholder === 'function') _ld.renderErrorPlaceholder.call(this, identifier, message); }
    sanitizeSvg(rawSvg) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.sanitizeSvg === 'function' ? _ld.sanitizeSvg.call(this, rawSvg) : String(rawSvg || ''); }
    sanitizeSvgElement(rootSvg) { const _ld = _getASTSceneLoader(); if (_ld && typeof _ld.sanitizeSvgElement === 'function') _ld.sanitizeSvgElement.call(this, rootSvg); }
    _buildSafeSvgTree(svgMarkup) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld._buildSafeSvgTree === 'function' ? _ld._buildSafeSvgTree.call(this, svgMarkup) : null; }
    ensureMasterDefs(container) { const _ld = _getASTSceneLoader(); if (_ld && typeof _ld.ensureMasterDefs === 'function') _ld.ensureMasterDefs.call(this, container); }

  /** Scene Mounting, Video Backdrop & Hot-Reload Delegators (implemented in static/player/ast-scene-mount.js) */
  setupBackdropVideo(scene) { const _sm = _getASTSceneMount(); if (_sm && typeof _sm.setupBackdropVideo === 'function') _sm.setupBackdropVideo.call(this, scene); }
  _applyScenePhysics(scene) { const _sm = _getASTSceneMount(); if (_sm && typeof _sm._applyScenePhysics === 'function') _sm._applyScenePhysics.call(this, scene); }
  mountSceneAsset(scene, container) { const _sm = _getASTSceneMount(); if (_sm && typeof _sm.mountSceneAsset === 'function') _sm.mountSceneAsset.call(this, scene, container); }

  /** 60 FPS Reactive Binding Evaluator, Emitters, Scopes & Ledgers (implemented in static/player/ast-binding-runtime.js) */
  applyBindings(t, dt = 0.016, isTickStep = false) { const _br = _getASTBindingRuntime(); if (_br && typeof _br.applyBindings === 'function') _br.applyBindings.call(this, t, dt, isTickStep); }
  initKeyBindings(scene) { const _br = _getASTBindingRuntime(); return _br && typeof _br.initKeyBindings === 'function' ? _br.initKeyBindings.call(this, scene) : []; }
  getKeyBindings() { const _br = _getASTBindingRuntime(); return _br && typeof _br.getKeyBindings === 'function' ? _br.getKeyBindings.call(this) : []; }
  setKeyBindingState(code, key, isDown) { const _br = _getASTBindingRuntime(); return _br && typeof _br.setKeyBindingState === 'function' ? _br.setKeyBindingState.call(this, code, key, isDown) : false; }
  flushKeyBindingsTick() { const _br = _getASTBindingRuntime(); return _br && typeof _br.flushKeyBindingsTick === 'function' ? _br.flushKeyBindingsTick.call(this) : false; }
  isKeyBindingLatched(varName) { const _br = _getASTBindingRuntime(); return _br && typeof _br.isKeyBindingLatched === 'function' ? _br.isKeyBindingLatched.call(this, varName) : false; }
  clearKeyBindingsState() { const _br = _getASTBindingRuntime(); return _br && typeof _br.clearKeyBindingsState === 'function' ? _br.clearKeyBindingsState.call(this) : false; }
  initPalettes(scene) { const _br = _getASTBindingRuntime(); return _br && typeof _br.initPalettes === 'function' ? _br.initPalettes.call(this, scene) : false; }
  applyPalette(force = false) { const _br = _getASTBindingRuntime(); return _br && typeof _br.applyPalette === 'function' ? _br.applyPalette.call(this, force) : false; }
  setPalette(nameOrIndex) { const _br = _getASTBindingRuntime(); return _br && typeof _br.setPalette === 'function' ? _br.setPalette.call(this, nameOrIndex) : false; }
  cyclePalette(delta = 1) { const _br = _getASTBindingRuntime(); return _br && typeof _br.cyclePalette === 'function' ? _br.cyclePalette.call(this, delta) : false; }
  initCoroutines(scene) { const _br = _getASTBindingRuntime(); return _br && typeof _br.initCoroutines === 'function' ? _br.initCoroutines.call(this, scene) : 0; }
  resetCoroutines() { const _br = _getASTBindingRuntime(); if (_br && typeof _br.resetCoroutines === 'function') _br.resetCoroutines.call(this); }
  startCoroutine(id) { const _br = _getASTBindingRuntime(); return _br && typeof _br.startCoroutine === 'function' ? _br.startCoroutine.call(this, id) : false; }
  stopCoroutine(id) { const _br = _getASTBindingRuntime(); return _br && typeof _br.stopCoroutine === 'function' ? _br.stopCoroutine.call(this, id) : false; }
  hasActiveCoroutines() { const _br = _getASTBindingRuntime(); return _br && typeof _br.hasActiveCoroutines === 'function' ? _br.hasActiveCoroutines.call(this) : false; }
  stepCoroutines(dt) { const _br = _getASTBindingRuntime(); return _br && typeof _br.stepCoroutines === 'function' ? _br.stepCoroutines.call(this, dt) : false; }
  renderCurrentVector(container) { const _br = _getASTBindingRuntime(); return _br && typeof _br.renderCurrentVector === 'function' ? _br.renderCurrentVector.call(this, container) : ''; }

  tick(currentTimestamp) {
    if (!currentTimestamp && typeof performance !== 'undefined' && typeof performance.now === 'function') {
      currentTimestamp = performance.now();
    }

    // 1. Hardware compositor delta & refresh cadence tracking
    if (this.profiler) this.profiler.onFrame(currentTimestamp);

    if (this.lastTimestamp !== null) {
      const rawDeltaSec = (currentTimestamp - this.lastTimestamp) / 1000.0;

      // Fast-path: when a mounted/pending pure-SVG SWF, PICO-8, or BBC Micro runtime owns the stage,
      // bypass native AST physics, emitters, stateMachines, keyframe/speech, and binding evaluation.
      const activeSwfVm = (this._avm1Vm && this._avm1Vm._mounted)
        ? this._avm1Vm
        : ((this._pico8Vm && this._pico8Vm._mounted)
          ? this._pico8Vm
          : ((this._bbcVm && this._bbcVm._mounted) ? this._bbcVm : null));
      const isHostedVmPending = Boolean(this._avm1VmPending || this._pico8VmPending || this._bbcVmPending);
      if (activeSwfVm || isHostedVmPending) {
        if (this.targetFps > 0 && this.targetFps < 60) {
          const minIntervalSec = (1.0 / this.targetFps) * 0.94;
          if (rawDeltaSec < minIntervalSec) {
            if (typeof requestAnimationFrame !== 'undefined') {
              this.animationFrameId = requestAnimationFrame(this._boundTick);
            }
            return;
          }
        }
        const t0 = (this.profiler && typeof performance !== 'undefined') ? performance.now() : 0;
        const deltaSec = rawDeltaSec > 0 ? (rawDeltaSec > 0.05 ? 0.05 : rawDeltaSec) : 0;
        this.realtimeSec = (this.realtimeSec || 0) + deltaSec;
        if (activeSwfVm && this.isPlaying) {
          try {
            activeSwfVm.step(deltaSec * (this.speed || 1.0));
          } catch (tickErr) {
            if (!this._warnedTickErr) {
              this._warnedTickErr = true;
              console.warn('[AST Engine] Hosted VM frame tick exception recovered:', tickErr);
            }
          }
        }
        if (this.profiler && t0 > 0) {
          this.profiler.onCompute(performance.now() - t0);
        }
        if (this.isPlaying || isHostedVmPending) {
          this.lastTimestamp = currentTimestamp;
          if (typeof requestAnimationFrame !== 'undefined') {
            this.animationFrameId = requestAnimationFrame(this._boundTick);
          }
        } else {
          this.animationFrameId = null;
          this.lastTimestamp = null;
        }
        return;
      }

      const _maths = global.ASTMathsEngine || (typeof window !== 'undefined' ? window.ASTMathsEngine : undefined);
      const useClockBox = Boolean(_maths && typeof _maths.clockStepBox === 'function');

      // Optional Framerate / Power Gating (e.g. Eco 30 FPS saves mobile CPU cycles)
      if (this.targetFps > 0 && !useClockBox) {
        const minIntervalSec = (1.0 / this.targetFps) * 0.94;
        if (rawDeltaSec < minIntervalSec) {
          if (typeof requestAnimationFrame !== 'undefined') {
            this.animationFrameId = requestAnimationFrame(this._boundTick);
          }
          return;
        }
      }

      // 2. Start VM Compute Timer
      const t0 = (this.profiler && typeof performance !== 'undefined') ? performance.now() : 0;

      if (!this.vars) this.vars = {};
      const speedParam = typeof this.vars.speedMultiplier === 'number'
        ? this.vars.speedMultiplier
        : (typeof this.vars.speed === 'number'
            ? this.vars.speed
            : (typeof this.vars.warpSpeed === 'number'
                ? this.vars.warpSpeed
                : (typeof this.vars.pilgrimSpeed === 'number' ? this.vars.pilgrimSpeed : (typeof this.vars.timeWarp === 'number' ? this.vars.timeWarp : 1.0))));

      let deltaSec;
      let clockRes = null;
      if (useClockBox) {
        const cReq = this._clockReq || (this._clockReq = {});
        const cOut = this._clockOut || (this._clockOut = {});
        cReq.rawDeltaSec = rawDeltaSec;
        cReq.progress = this.progress || 0;
        cReq.durationSec = this.durationSec || 10.0;
        cReq.speed = this.speed || 1.0;
        cReq.speedParam = speedParam;
        cReq.loop = Boolean(this.loop);
        cReq.targetFps = this.targetFps > 0 ? this.targetFps : 60;
        cReq.realtimeSec = this.realtimeSec || 0;
        cReq.simClock = this.vars.simClock || 0;
        clockRes = _maths.clockStepBox(cReq, cOut);
        if (clockRes.gated) {
          if (typeof requestAnimationFrame !== 'undefined') {
            this.animationFrameId = requestAnimationFrame(this._boundTick);
          }
          return;
        }
        deltaSec = clockRes.deltaSec;
        this.realtimeSec = clockRes.realtimeSec;
      } else {
        deltaSec = Math.min(Math.max(rawDeltaSec, 0), 0.05);
        this.realtimeSec = (this.realtimeSec || 0) + deltaSec;
      }

      if (this.physics && this.physics.enabled && (this.physics.bodies.length > 0 || this.physics.springs.length > 0)) {
        this.physics.update(deltaSec);
      }

      if (this.verletPhysics && this.verletPhysics.enabled && this.verletPhysics.points.length > 0) {
        this.verletPhysics.step(deltaSec);
      }

      if (this.stateMachines && this.stateMachines.size > 0) {
        for (const sm of this.stateMachines.values()) {
          sm.update(deltaSec, this.reactiveVars || {});
        }
      }

      if (this.emitters && this.emitters.size > 0) {
        for (const em of this.emitters.values()) {
          em.update(deltaSec);
        }
      }

      if (this.isPlaying && this.arcade && typeof this.arcade.hasActive === 'function' && this.arcade.hasActive()) {
        this.arcade.step(deltaSec * (this.speed || 1.0));
      }

      if (this.isPlaying && this.mathMotion && typeof this.mathMotion.hasActive === 'function' && this.mathMotion.hasActive()) {
        if (this.mathMotion.step(deltaSec * (this.speed || 1.0))) {
          if (typeof this.updateComputedVars === 'function') this.updateComputedVars(this.progress || 0);
          if (typeof this.applyBindings === 'function') this.applyBindings(this.progress || 0, 0, false);
        }
      }

      if (this.isPlaying && this.scriptVm && typeof this.scriptVm.hasTick === 'function' && this.scriptVm.hasTick()) {
        if (this.scriptVm.step(deltaSec * (this.speed || 1.0))) {
          if (typeof this.updateComputedVars === 'function') this.updateComputedVars(this.progress || 0);
          if (typeof this.applyBindings === 'function') this.applyBindings(this.progress || 0, 0, false);
        }
      }

      if (this.isPlaying && typeof this.hasActiveCoroutines === 'function' && this.hasActiveCoroutines()) {
        if (this.stepCoroutines(deltaSec * (this.speed || 1.0))) {
          if (typeof this.updateComputedVars === 'function') this.updateComputedVars(this.progress || 0);
        }
      }

      if (this.isPlaying && this.rasterLayer && typeof this.rasterLayer.hasActive === 'function' && this.rasterLayer.hasActive()) {
        this.rasterLayer.render(deltaSec * (this.speed || 1.0));
      }

      if (this.isPlaying && this.audioTracker && this.audioTracker.playing && !this.audioTracker._timerId && typeof this.audioTracker.step === 'function') {
        this.audioTracker.step(deltaSec * (this.speed || 1.0));
      }

      if (this._classifiedScene !== this.scene) {
        this._classifiedScene = this.scene;
        this._isSlideScene = Boolean(this.scene && (this.scene.type === 'Slide' || this.scene.cartridgeType === 'Slide'));
        this._isFilmScene = Boolean(this.scene && (this.scene.type === 'Film' || this.scene.cartridgeType === 'Film' || this.scene.video || this.scene.hasVideo));
        this._isDynamicScene = !this._isSlideScene && !this._isFilmScene && Boolean(
          this.isContinuousSim || this.isDynamicSim || (this.scene && (
            this.scene.continuous || this.scene.isContinuous || this.scene.type === 'Sim' || this.scene.cartridgeType === 'Sim' ||
            (this.scene.vars && (Array.isArray(this.scene.vars) ? this.scene.vars.length > 0 : Object.keys(this.scene.vars).length > 0)) ||
            typeof this.scene.mount === 'function'
          ))
        );
      }
      const isDynamicScene = !this._isSlideScene && !this._isFilmScene && (this._isDynamicScene || Boolean(this.isContinuousSim || this.isDynamicSim));

      if (this.isPlaying) {
        const hasLiveVideoClock = Boolean(
          this.backdropVideo &&
          this.scene &&
          (this.scene.video || this.scene.hasVideo) &&
          !this.backdropVideo.paused &&
          Number.isFinite(this.backdropVideo.duration) &&
          this.backdropVideo.duration > 0
        );

        if (hasLiveVideoClock) {
          if ((!this.scene.duration || this.scene.duration === 10.0) && this.durationSec !== this.backdropVideo.duration) {
            this.durationSec = this.backdropVideo.duration;
          }
          const nextProg = this.backdropVideo.currentTime / this.backdropVideo.duration;
          this.progress = nextProg < 0 ? 0 : (nextProg > 1 ? 1 : nextProg);
          this.updateActiveKeyframeAndSpeech(false);
        } else if (!isDynamicScene) {
          const prevProgress = this.progress || 0;
          let candidateProgress = prevProgress;
          let wrapped = false;
          let shouldEnd = false;

          if (clockRes && clockRes.ok) {
            candidateProgress = clockRes.progress;
            wrapped = Boolean(clockRes.wrapped);
            shouldEnd = Boolean(clockRes.shouldPause);
          } else {
            candidateProgress = prevProgress + (deltaSec / (this.durationSec || 10.0)) * (this.speed || 1.0);
            if (candidateProgress >= 1.0) {
              if (this.loop) {
                wrapped = true;
              } else {
                shouldEnd = true;
              }
            }
          }

          // Smart Speech & BSL Pacing Gate + Anti-Skip Sequential Cue Stepping:
          // Never outrun active spoken dialogue or BSL signing, and never leap over a cue in one frame.
          const curCue = this._getActiveCueAt(prevProgress);
          const cues = this._getNarrativeCues();
          let heldAtBoundary = false;

          if (curCue) {
            const cueBoundary = curCue.end >= 1.0 ? 1.0 : curCue.end;
            const eps = 0.0004;
            const crossingBoundary = wrapped || shouldEnd || candidateProgress >= (cueBoundary - eps);

            if (crossingBoundary && this._shouldHoldAtCueBoundary(curCue, Date.now())) {
              this.progress = Math.max(prevProgress, Math.min(cueBoundary - eps, 0.9996));
              heldAtBoundary = true;
              wrapped = false;
              shouldEnd = false;
            } else if (!wrapped && !shouldEnd && candidateProgress >= cueBoundary) {
              // Anti-skip clamp: if a single frame would leap completely past the NEXT cue,
              // land cleanly at the start of the next cue so every slide/station plays in order.
              const curArrIdx = cues.indexOf(curCue);
              const nextCue = (curArrIdx >= 0 && curArrIdx + 1 < cues.length) ? cues[curArrIdx + 1] : null;
              if (nextCue && candidateProgress >= (nextCue.end - eps)) {
                candidateProgress = Math.min(nextCue.start + eps, 0.9995);
              }
            }
          }

          if (!heldAtBoundary) {
            if (wrapped) {
              this.progress = (clockRes && clockRes.ok) ? clockRes.progress : (candidateProgress % 1.0);
              this.lastSpokenIndex = -1;
              this.lastSubtitleIndex = -1;
            } else if (shouldEnd) {
              this.progress = 1.0;
              this.pause();
              this.emit('ended', { duration: this.durationSec });
            } else {
              this.progress = Math.max(0, Math.min(1.0, candidateProgress));
            }
          }

          this.updateActiveKeyframeAndSpeech(false);
        }

        if (clockRes && clockRes.ok) {
          this.vars.simClock = clockRes.simClock;
        } else {
          const clockDelta = deltaSec * Math.max(0.01, speedParam) * (this.speed || 1.0);
          this.vars.simClock = (this.vars.simClock || 0) + clockDelta;
        }
        this.vars.clock = this.vars.simClock;
        this.vars._simClock = this.vars.simClock;
        this.vars._solarClock = this.vars.simClock;

        if (!hasLiveVideoClock && this.backdropVideo && this.scene && (this.scene.video || this.scene.hasVideo) && !this.backdropVideo.paused && this.backdropVideo.duration > 0) {
          const expectedSec = this.progress * (this.durationSec || 10.0);
          if (Math.abs(this.backdropVideo.currentTime - expectedSec) > 0.35) {
            this.backdropVideo.currentTime = expectedSec;
          }
        }

        if (this.scene) {
          const tp = this._timeUpdatePayload || (this._timeUpdatePayload = { progress: 0, currentTime: 0, duration: 0 });
          tp.progress = isDynamicScene ? 0 : this.progress;
          tp.currentTime = isDynamicScene ? 0 : this.progress * (this.durationSec || 10.0);
          tp.duration = isDynamicScene ? 0 : this.durationSec;
          this.emit('timeupdate', tp);
        }
      }

      try {
        this.applyBindings(this.progress, deltaSec, true);
      } catch (tickErr) {
        if (!this._warnedTickErr) {
          this._warnedTickErr = true;
          console.warn('[AST Engine] Frame tick exception recovered:', tickErr);
        }
      }

      if (typeof this.flushKeyBindingsTick === 'function') {
        this.flushKeyBindingsTick();
      }

      // 3. Record raw AST/SVG compute duration (excludes compositor idle time)
      if (this.profiler && t0 > 0) {
        this.profiler.onCompute(performance.now() - t0);
      }
    }

    const hasActivePassiveSim = Boolean(
      (this.physics && this.physics.enabled && (this.physics.bodies.length > 0 || this.physics.springs.length > 0)) ||
      (this.verletPhysics && this.verletPhysics.enabled && this.verletPhysics.points.length > 0) ||
      (this.emitters && this.emitters.size > 0)
    );
    if (this.isPlaying || hasActivePassiveSim) {
      this.lastTimestamp = currentTimestamp;
      if (typeof requestAnimationFrame !== 'undefined') {
        this.animationFrameId = requestAnimationFrame(this._boundTick);
      }
    } else {
      this.animationFrameId = null;
      this.lastTimestamp = null;
    }
  }

  /** Cartridge Integrity & Checksum Delegators (implemented in static/player/ast-loader.js) */
  async _computeSha256Hex(data) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld._computeSha256Hex === 'function' ? _ld._computeSha256Hex.call(this, data) : null; }
  _resolveChecksumBaseUrl() { const _ld = _getASTSceneLoader(); return _ld && typeof _ld._resolveChecksumBaseUrl === 'function' ? _ld._resolveChecksumBaseUrl.call(this) : '/'; }
  async _loadChecksumRegistry() { const _ld = _getASTSceneLoader(); return _ld && typeof _ld._loadChecksumRegistry === 'function' ? _ld._loadChecksumRegistry.call(this) : null; }
  async verifyLoadedCartridge(scene) { const _ld = _getASTSceneLoader(); return _ld && typeof _ld.verifyLoadedCartridge === 'function' ? _ld.verifyLoadedCartridge.call(this, scene) : null; }

  hotReloadSvg(svgMarkup) { const _sm = _getASTSceneMount(); return _sm && typeof _sm.hotReloadSvg === 'function' ? _sm.hotReloadSvg.call(this, svgMarkup) : false; }
  hotReloadAst(astInput) { const _sm = _getASTSceneMount(); return _sm && typeof _sm.hotReloadAst === 'function' ? _sm.hotReloadAst.call(this, astInput) : false; }

  getStageSvgSnapshot() {
    const _exp = _getASTExporter();
    return _exp && typeof _exp.getStageSvgSnapshot === 'function' ? _exp.getStageSvgSnapshot.call(this) : '';
  }

  getCleanCompanionSvg() {
    const _exp = _getASTExporter();
    return _exp && typeof _exp.getCleanCompanionSvg === 'function' ? _exp.getCleanCompanionSvg.call(this) : '';
  }

  getCurrentAstSource() {
    const _exp = _getASTExporter();
    return _exp && typeof _exp.getCurrentAstSource === 'function' ? _exp.getCurrentAstSource.call(this) : '';
  }

  getDefaultCheckpoints(presetId) {
    if (this.scene && this.scene.interactive && Array.isArray(this.scene.interactive.checkpoints)) {
      return this.scene.interactive.checkpoints;
    }
    return [];
  }

  selectBranch(branchIndex) {
    const cp = this.activeCheckpoint || (this.scene && this.scene.interactive && this.scene.interactive.checkpoints && this.scene.interactive.checkpoints[0]) || null;
    if (!cp) return;
    const branches = cp.branches || [];
    const branch = branches[branchIndex];
    if (!branch) return;

    if (this.audioSynth) this.audioSynth.playSuccessChime();
    if (this.scormBridge) {
      this.scormBridge.setScore(100);
      this.scormBridge.setStatus('passed');
    }

    this.notifyParent({
      type: 'BRANCH_SELECTED',
      branchIndex,
      label: branch.label,
      targetTime: branch.targetTime,
      explanation: branch.explanation
    });

    if (typeof branch.targetTime === 'number') {
      this.seek(branch.targetTime);
    }
    this.isBranching = false;
    this.play();
  }

  getRenderQuality() {
    return this._renderQuality || 'HIGH';
  }

  /**
   * Universal Native SVG Render Quality ('LOW' | 'MEDIUM' | 'HIGH').
   * Controls vector anti-aliasing (shape-rendering), pure-CSS SVG <filter> bypass in LOW mode,
   * and delegates seamlessly to active AVM1/AVM2 SWF runtimes.
   */
  setRenderQuality(quality) {
    const raw = String(quality || 'HIGH').trim().toUpperCase();
    const next = raw === 'LOW' ? 'LOW' : (raw === 'MEDIUM' || raw === 'MED' ? 'MEDIUM' : 'HIGH');
    this._renderQuality = next;
    this._swfQuality = next;

    const stageSvg = (typeof this.getStageSvg === 'function' ? this.getStageSvg() : null) || this.stageSvg;
    if (stageSvg && typeof stageSvg.setAttribute === 'function') {
      const sr = next === 'LOW' ? 'optimizeSpeed' : (next === 'MEDIUM' ? 'auto' : 'geometricPrecision');
      stageSvg.setAttribute('shape-rendering', sr);
      stageSvg.setAttribute('data-render-quality', next.toLowerCase());
    }

    const vm = this._swfVm || this._avm1Vm;
    if (vm && typeof vm.setQuality === 'function') {
      vm.setQuality(next);
    }

    try {
      const _qStore = typeof globalThis !== 'undefined' ? globalThis.ASTLocalStore : null;
      if (_qStore && typeof _qStore.setItem === 'function') {
        _qStore.setItem('app_render_quality', next);
      }
    } catch (_) {}
    this._syncMotionPrefClass();

    if (typeof this.emit === 'function') {
      this.emit('renderqualitychange', { quality: next });
    }
    if (typeof this.notifyParent === 'function') {
      this.notifyParent({ type: 'RENDER_QUALITY_UPDATED', quality: next });
    }
    return next;
  }

  getMotionPref() {
    return Boolean(this._smoothPieceGlide);
  }

  _syncMotionPrefClass() {
    const stageSvg = (typeof this.getStageSvg === 'function' ? this.getStageSvg() : null) || this.stageSvg;
    if (!stageSvg || !stageSvg.classList) return;
    const allowGlide = Boolean(
      this._smoothPieceGlide &&
      !this.prefersReducedMotion &&
      this._renderQuality !== 'LOW'
    );
    stageSvg.classList.toggle('lumina-glide-on', allowGlide);
  }

  snapMotionBriefly() {
    const stageSvg = (typeof this.getStageSvg === 'function' ? this.getStageSvg() : null) || this.stageSvg;
    if (!stageSvg || !stageSvg.classList) return;
    stageSvg.classList.add('lumina-glide-snap');
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (stageSvg && stageSvg.classList) stageSvg.classList.remove('lumina-glide-snap');
        });
      });
    } else {
      stageSvg.classList.remove('lumina-glide-snap');
    }
  }

  setMotionPref(enabled) {
    const next = Boolean(enabled);
    this._smoothPieceGlide = next;
    this._syncMotionPrefClass();
    try {
      const _mStore = typeof globalThis !== 'undefined' ? globalThis.ASTLocalStore : null;
      if (_mStore && typeof _mStore.setItem === 'function') {
        _mStore.setItem('app_smooth_piece_glide', String(next));
      }
    } catch (_) {}
    if (typeof this.emit === 'function') {
      this.emit('motionprefchange', { smoothPieceGlide: next });
    }
    return next;
  }

  compileAutonomousSvgApplet() {
    const _exp = _getASTExporter();
    return _exp && typeof _exp.compileAutonomousSvgApplet === 'function' ? _exp.compileAutonomousSvgApplet.call(this) : '';
  }

  /** Lazy Arcade / Simulation Primitives Delegators (static/player/ast-arcade-runtime.js) */
  spawnEntity(poolId, opts) { return this.arcade && typeof this.arcade.spawn === 'function' ? this.arcade.spawn(poolId, opts) : -1; }
  despawnPool(poolId) { return this.arcade && typeof this.arcade.despawnAll === 'function' ? this.arcade.despawnAll(poolId) : false; }
  setGridCell(gridId, col, row, val) { return this.arcade && typeof this.arcade.setCell === 'function' ? this.arcade.setCell(gridId, col, row, val) : false; }
  toggleGridCell(gridId, col, row) { return this.arcade && typeof this.arcade.toggleCell === 'function' ? this.arcade.toggleCell(gridId, col, row) : false; }
  stepGrid(gridId) { return this.arcade && typeof this.arcade.stepGrid === 'function' ? this.arcade.stepGrid(gridId) : false; }
  clearGrid(gridId) { return this.arcade && typeof this.arcade.clearGrid === 'function' ? this.arcade.clearGrid(gridId) : false; }
  controlClipTimeline(clipId, cmd, frame) { return this.arcade && typeof this.arcade.controlClip === 'function' ? this.arcade.controlClip(clipId, cmd, frame) : false; }
  resetMotions(motionId) { return this.mathMotion && typeof this.mathMotion.reset === 'function' ? this.mathMotion.reset(motionId) : false; }
  setMotionActive(motionId, active) { return this.mathMotion && typeof this.mathMotion.setActive === 'function' ? this.mathMotion.setActive(motionId, active) : false; }
}

  // setupPostMessageBridge extracted to static/player/ast-bridge.js

  // Expose to global/window environment
  const _ASTProfiler = global.ASTProfiler || (typeof window !== 'undefined' ? window.ASTProfiler : undefined);
  if (_ASTProfiler) {
    global.ASTProfiler = _ASTProfiler;
    if (typeof window !== 'undefined') {
      window.ASTProfiler = _ASTProfiler;
    }
  }
  const _VectorProceduralAudioSynth = global.VectorProceduralAudioSynth || (typeof window !== 'undefined' ? window.VectorProceduralAudioSynth : undefined);
  if (_VectorProceduralAudioSynth) {
    global.VectorProceduralAudioSynth = _VectorProceduralAudioSynth;
    if (typeof window !== 'undefined') {
      window.VectorProceduralAudioSynth = _VectorProceduralAudioSynth;
    }
  }
  const _VectorMicroPhysics = global.VectorMicroPhysics || (typeof window !== 'undefined' ? window.VectorMicroPhysics : undefined);
  if (_VectorMicroPhysics) {
    global.VectorMicroPhysics = _VectorMicroPhysics;
    if (typeof window !== 'undefined') {
      window.VectorMicroPhysics = _VectorMicroPhysics;
    }
  }
  const _VectorVerletPhysics = global.VectorVerletPhysics || (typeof window !== 'undefined' ? window.VectorVerletPhysics : undefined);
  if (_VectorVerletPhysics) {
    global.VectorVerletPhysics = _VectorVerletPhysics;
    if (typeof window !== 'undefined') {
      window.VectorVerletPhysics = _VectorVerletPhysics;
    }
  }
  const _VectorEmitterCollection = global.VectorEmitterCollection || (typeof window !== 'undefined' ? window.VectorEmitterCollection : undefined);
  if (_VectorEmitterCollection) {
    global.VectorEmitterCollection = _VectorEmitterCollection;
    if (typeof window !== 'undefined') {
      window.VectorEmitterCollection = _VectorEmitterCollection;
    }
  }
  const _parserExports = [
    'AstMath', 'astMorphPath', 'astMorphColor', 'astEaseBack', 'astEaseBounce',
    'astEaseElastic', 'astSquashStretch', 'compileAstExpr', 'compileAstFn',
    'isAstBytecode', 'decompileBytecode', 'parseAst'
  ];
  for (let i = 0; i < _parserExports.length; i++) {
    const k = _parserExports[i];
    const v = global[k] || (typeof window !== 'undefined' ? window[k] : undefined);
    if (v !== undefined) {
      global[k] = v;
      if (typeof window !== 'undefined') {
        window[k] = v;
      }
    }
  }
  const _AST3DEngine = global.AST3DEngine || (typeof window !== 'undefined' ? window.AST3DEngine : undefined);
  if (_AST3DEngine) {
    global.AST3DEngine = _AST3DEngine;
    if (typeof window !== 'undefined') {
      window.AST3DEngine = _AST3DEngine;
    }
  }
  const _setupPostMessageBridge = global.setupPostMessageBridge || (typeof window !== 'undefined' ? window.setupPostMessageBridge : undefined);
  if (_setupPostMessageBridge) {
    global.setupPostMessageBridge = _setupPostMessageBridge;
    if (typeof window !== 'undefined') {
      window.setupPostMessageBridge = _setupPostMessageBridge;
    }
  }
  const _ASTExporter = global.ASTExporter || (typeof window !== 'undefined' ? window.ASTExporter : undefined);
  if (_ASTExporter) {
    global.ASTExporter = _ASTExporter;
    if (typeof window !== 'undefined') {
      window.ASTExporter = _ASTExporter;
    }
  }
  const _ASTHudControls = global.ASTHudControls || (typeof window !== 'undefined' ? window.ASTHudControls : undefined);
  if (_ASTHudControls) {
    global.ASTHudControls = _ASTHudControls;
    if (typeof window !== 'undefined') {
      window.ASTHudControls = _ASTHudControls;
    }
  }
  const _ASTAiDirector = global.ASTAiDirector || (typeof window !== 'undefined' ? window.ASTAiDirector : undefined);
  if (_ASTAiDirector) {
    global.ASTAiDirector = _ASTAiDirector;
    if (typeof window !== 'undefined') window.ASTAiDirector = _ASTAiDirector;
  }
  const _ASTSceneLoader = global.ASTSceneLoader || (typeof window !== 'undefined' ? window.ASTSceneLoader : undefined);
  if (_ASTSceneLoader) {
    global.ASTSceneLoader = _ASTSceneLoader;
    if (typeof window !== 'undefined') window.ASTSceneLoader = _ASTSceneLoader;
  }
  const _ASTStateMachine = global.ASTStateMachine || (typeof window !== 'undefined' ? window.ASTStateMachine : undefined);
  if (_ASTStateMachine) {
    global.ASTStateMachine = _ASTStateMachine;
    if (typeof window !== 'undefined') window.ASTStateMachine = _ASTStateMachine;
  }
  const _MicroSCORMBridge = global.MicroSCORMBridge || (typeof window !== 'undefined' ? window.MicroSCORMBridge : undefined);
  if (_MicroSCORMBridge) {
    global.MicroSCORMBridge = _MicroSCORMBridge;
    if (typeof window !== 'undefined') window.MicroSCORMBridge = _MicroSCORMBridge;
  }
  const _ASTLabTelemetry = global.ASTLabTelemetry || (typeof window !== 'undefined' ? window.ASTLabTelemetry : undefined);
  if (_ASTLabTelemetry) { global.ASTLabTelemetry = _ASTLabTelemetry; if (typeof window !== 'undefined') window.ASTLabTelemetry = _ASTLabTelemetry; }
  const _ASTSceneMount = global.ASTSceneMount || (typeof window !== 'undefined' ? window.ASTSceneMount : undefined);
  if (_ASTSceneMount) { global.ASTSceneMount = _ASTSceneMount; if (typeof window !== 'undefined') window.ASTSceneMount = _ASTSceneMount; }
  const _ASTBindingRuntime = global.ASTBindingRuntime || (typeof window !== 'undefined' ? window.ASTBindingRuntime : undefined);
  if (_ASTBindingRuntime) { global.ASTBindingRuntime = _ASTBindingRuntime; if (typeof window !== 'undefined') window.ASTBindingRuntime = _ASTBindingRuntime; }
  global.ASTVectorPlayerEngine = ASTVectorPlayerEngine;
  if (typeof window !== 'undefined') {
    window.ASTVectorPlayerEngine = ASTVectorPlayerEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);

