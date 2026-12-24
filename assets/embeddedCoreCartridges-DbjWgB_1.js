var e={pythagoras:{svg:`<svg viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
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

    <!-- Adaptive Unit Tile Patterns for Squares a², b², c² -->
    <pattern id="pyth-pat-a" width="28" height="28" x="276" y="196" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-a-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
    </pattern>
    <pattern id="pyth-pat-b" width="28" height="28" x="360" y="280" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-b-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
    </pattern>
    <pattern id="pyth-pat-c" width="28" height="28" x="0" y="-140" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-c-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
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
    <line x1="360" y1="40" x2="360" y2="435" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 3" />
  </g>

  <!-- Interactive Precision Formula Header HUD -->
  <g id="pyth-hud-banner" transform="translate(130, 16)">
    <rect width="540" height="52" rx="14" fill="url(#pyth-hud-glass)" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.8" filter="url(#pyth-shadow)" />
    <path d="M 14 1 L 526 1" stroke="#ffffff" stroke-width="1" stroke-opacity="0.25" />

    <text id="pyth-banner-text" x="270" y="33" fill="#f8fafc" font-size="16" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision">
      <tspan id="pyth-banner-tspan-a" fill="#34d399">a² (9)</tspan><tspan> + </tspan><tspan id="pyth-banner-tspan-b" fill="#60a5fa">b² (16)</tspan><tspan> = </tspan><tspan id="pyth-banner-tspan-c" fill="#fbbf24">c² (25)</tspan><tspan id="pyth-banner-tail"> ➔ 3² + 4² = 5² (c = 5)</tspan>
    </text>
  </g>

  <!-- Square a² (Emerald Leg A) -->
  <g id="pyth-group-a">
    <rect id="pyth-rect-a" x="276" y="196" width="84" height="84" rx="6" fill="url(#pyth-grad-a)" stroke="#10b981" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-a" style="cursor:ns-resize;" />
    <rect id="pyth-grid-a" x="276" y="196" width="84" height="84" rx="6" fill="url(#pyth-pat-a)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-a" x="286" y="226" width="64" height="26" rx="6" fill="#064e3b" fill-opacity="0.9" stroke="#34d399" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-a" x="318" y="244" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">a² = 9</text>
  </g>

  <!-- Square b² (Sapphire Leg B) -->
  <g id="pyth-group-b">
    <rect id="pyth-rect-b" x="360" y="280" width="112" height="112" rx="6" fill="url(#pyth-grad-b)" stroke="#3b82f6" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-b" style="cursor:ew-resize;" />
    <rect id="pyth-grid-b" x="360" y="280" width="112" height="112" rx="6" fill="url(#pyth-pat-b)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-b" x="382" y="323" width="68" height="26" rx="6" fill="#1e3a8a" fill-opacity="0.9" stroke="#60a5fa" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-b" x="416" y="341" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">b² = 16</text>
  </g>

  <!-- Square c² (Amber Hypotenuse C) -->
  <g id="pyth-group-c" transform="translate(360, 196) rotate(36.87)">
    <rect id="pyth-rect-c" x="0" y="-140" width="140" height="140" rx="6" fill="url(#pyth-grad-c)" stroke="#f59e0b" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-c" />
    <rect id="pyth-grid-c" x="0" y="-140" width="140" height="140" rx="6" fill="url(#pyth-pat-c)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-c" x="10" y="-84" width="120" height="28" rx="6" fill="#78350f" fill-opacity="0.9" stroke="#fbbf24" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-c" x="70" y="-65" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">c² = 25 (c = 5)</text>
  </g>

  <!-- Central Euclidean Right Triangle -->
  <polygon id="pyth-triangle" points="360,280 472,280 360,196" fill="#0e7490" fill-opacity="0.25" stroke="#38bdf8" stroke-width="3.5" stroke-linejoin="round" filter="url(#pyth-glow)" data-pedagogical="pyth-triangle" />

  <!-- Precision Drafting Right-Angle Symbol -->
  <g id="pyth-right-angle-group">
    <rect id="pyth-right-angle" x="360" y="262" width="18" height="18" fill="none" stroke="#94a3b8" stroke-width="2" data-pedagogical="pyth-right-angle" />
    <circle id="pyth-right-angle-dot" cx="369" cy="271" r="2" fill="#38bdf8" />
  </g>

  <!-- Side Dimension Badges -->
  <g id="pyth-labels-group" pointer-events="none" font-family="system-ui, -apple-system, sans-serif">
    <!-- Leg a Label -->
    <rect id="pyth-label-a-bg" x="364" y="227" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#10b981" stroke-width="1" />
    <text id="pyth-label-a" x="376" y="243" fill="#34d399" font-size="12" font-weight="900" text-anchor="start" text-rendering="geometricPrecision">a = 3</text>

    <!-- Leg b Label -->
    <rect id="pyth-label-b-bg" x="393" y="254" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#3b82f6" stroke-width="1" />
    <text id="pyth-label-b" x="416" y="268" fill="#60a5fa" font-size="12" font-weight="900" text-anchor="middle" text-rendering="geometricPrecision">b = 4</text>

    <!-- Hypotenuse c Label -->
    <rect id="pyth-label-c-bg" x="375" y="236" width="56" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#f59e0b" stroke-width="1" />
    <text id="pyth-label-c" x="403" y="252" fill="#fbbf24" font-size="12" font-weight="900" text-anchor="middle" text-rendering="geometricPrecision">c = 5</text>
  </g>

  <!-- Manipulator Handle A (Top Vertex / Leg a Controller) -->
  <g id="pyth-handle-a" transform="translate(360, 196)" data-pedagogical="pyth-handle-a" style="cursor:ns-resize;">
    <circle cx="0" cy="0" r="22" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="0" cy="0" r="15" fill="#10b981" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↕</text>
  </g>

  <!-- Manipulator Handle B (Right Vertex / Leg b Controller) -->
  <g id="pyth-handle-b" transform="translate(472, 280)" data-pedagogical="pyth-handle-b" style="cursor:ew-resize;">
    <circle cx="0" cy="0" r="22" fill="#3b82f6" fill-opacity="0.2" stroke="#3b82f6" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="0" cy="0" r="15" fill="#3b82f6" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↔</text>
  </g>

  <!-- Bottom Interactive Pythagorean Triples & Unit Grid Dock -->
  <g id="pyth-triples-dock" transform="translate(95, 442)" font-family="system-ui, -apple-system, sans-serif">
    <rect x="0" y="0" width="610" height="30" rx="8" fill="#0f172a" fill-opacity="0.92" stroke="#334155" stroke-width="1.2" />
    <text x="12" y="19" fill="#fbbf24" font-size="10" font-weight="900" letter-spacing="0.4">TRIPLES:</text>

    <g id="pyth-chip-345" transform="translate(72, 4)" style="cursor:pointer;">
      <rect width="68" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="34" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">3-4-5</text>
    </g>
    <g id="pyth-chip-6810" transform="translate(146, 4)" style="cursor:pointer;">
      <rect width="72" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="36" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">6-8-10</text>
    </g>
    <g id="pyth-chip-51213" transform="translate(224, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">5-12-13</text>
    </g>
    <g id="pyth-chip-81517" transform="translate(306, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">8-15-17</text>
    </g>
    <g id="pyth-chip-91215" transform="translate(388, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">9-12-15</text>
    </g>
    <g id="pyth-chip-112" transform="translate(470, 4)" style="cursor:pointer;">
      <rect width="68" height="22" rx="5" fill="#1e293b" stroke="#f59e0b" stroke-width="1" />
      <text x="34" y="15" fill="#fde68a" font-size="10.5" font-weight="800" text-anchor="middle">1-1-√2</text>
    </g>
    <g id="pyth-chip-grid" transform="translate(544, 4)" style="cursor:pointer;">
      <rect id="pyth-chip-grid-bg" width="56" height="22" rx="5" fill="#064e3b" stroke="#34d399" stroke-width="1" />
      <text x="28" y="15" fill="#d1fae5" font-size="10" font-weight="800" text-anchor="middle">⊞ Grid</text>
    </g>
  </g>
</svg>
`,ast:`(:scene :id "pythagoras" :type "Sim" :oak-id "OAK-KS3-MAT-001" :title "Pythagoras' Theorem (a² + b² = c²)" :stage "KS3 GEOMETRY" :duration 11.0
  (:vars (
    (:var :name "sideA" :val 3 :min 1 :max 15 :step 1 :unit "units" :label "Leg a")
    (:var :name "sideB" :val 4 :min 1 :max 15 :step 1 :unit "units" :label "Leg b")
    (:var :name "showGrid" :val true :label "Unit Tile Grid")
  ))
  (ui:controls
    (control:button :id "reset" :label "↺ Reset Triangle" :action (sim:reset))
    (control:toggle :id "bsl" :label "🖐️ BSL Signing" :bind *bsl-active* :action (player:toggle-bsl))
    (control:slider :id "sideA" :label "Triangle Leg a" :min 1 :max 15 :default 3 :step 1 :bind *sideA*)
    (control:slider :id "sideB" :label "Triangle Leg b" :min 1 :max 15 :default 4 :step 1 :bind *sideB*)
  )
  (:computed (
    (:name "pythA" :expr "Math.max(1, Math.min(20, Math.round(Number(vars.sideA) || 3)))")
    (:name "pythB" :expr "Math.max(1, Math.min(20, Math.round(Number(vars.sideB) || 4)))")
    (:name "areaA" :expr "vars.pythA * vars.pythA")
    (:name "areaB" :expr "vars.pythB * vars.pythB")
    (:name "areaC" :expr "vars.areaA + vars.areaB")
    (:name "pythC" :expr "Math.sqrt(vars.areaC)")
    (:name "pythIsIntC" :expr "Math.abs(vars.pythC - Math.round(vars.pythC)) < 0.00001")
    (:name "pythCInt" :expr "Math.round(vars.pythC)")
    (:name "hypotenuse" :expr "vars.pythIsIntC ? vars.pythCInt : Number(vars.pythC.toFixed(2))")
    (:name "pythS" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 28 : Math.min(28, 560 / (2 * vars.pythA + vars.pythB), 340 / (vars.pythA + 2 * vars.pythB))")
    (:name "pythOx" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 360 : Math.round(400 - (vars.pythB / 2) * vars.pythS)")
    (:name "pythOy" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 280 : Math.round(260 + (vars.pythA / 2) * vars.pythS)")
    (:name "pythLenA" :expr "vars.pythA * vars.pythS")
    (:name "pythLenB" :expr "vars.pythB * vars.pythS")
    (:name "pythLenC" :expr "vars.pythC * vars.pythS")
    (:name "pythVertAx" :expr "vars.pythOx")
    (:name "pythVertAy" :expr "vars.pythOy - vars.pythLenA")
    (:name "pythVertBx" :expr "vars.pythOx + vars.pythLenB")
    (:name "pythVertBy" :expr "vars.pythOy")
    (:name "pythAngleDeg" :expr "Math.atan2(vars.pythA, vars.pythB) * 180 / Math.PI")
    (:name "pythRaSize" :expr "Math.max(10, Math.min(18, Math.round(vars.pythS * 0.6)))")
    (:name "pythMidHypX" :expr "(vars.pythVertAx + vars.pythVertBx) / 2")
    (:name "pythMidHypY" :expr "(vars.pythVertAy + vars.pythVertBy) / 2")
    (:name "pythMidCx" :expr "vars.pythMidHypX + 0.22 * (vars.pythOx - vars.pythMidHypX)")
    (:name "pythMidCy" :expr "vars.pythMidHypY + 0.22 * (vars.pythOy - vars.pythMidHypY)")
  ))
  (:gestures (
    (:draggable :target "#pyth-handle-a" :axis "y" :min 80 :max 360 :var "sideA" :step 1 :invert true :relative true :tone 440)
    (:draggable :target "#pyth-handle-b" :axis "x" :min 360 :max 640 :var "sideB" :step 1 :relative true :tone 554.37)
    (:draggable :target "#pyth-rect-a" :axis "y" :min 80 :max 360 :var "sideA" :step 1 :invert true :relative true :tone 440)
    (:draggable :target "#pyth-rect-b" :axis "x" :min 360 :max 640 :var "sideB" :step 1 :relative true :tone 554.37)
    (:clickable :target "#pyth-chip-345" :expr "if(engine.setVar){engine.setVar('sideA',3);engine.setVar('sideB',4);}else{vars.sideA=3;vars.sideB=4;}" :tone "660")
    (:clickable :target "#pyth-chip-6810" :expr "if(engine.setVar){engine.setVar('sideA',6);engine.setVar('sideB',8);}else{vars.sideA=6;vars.sideB=8;}" :tone "740")
    (:clickable :target "#pyth-chip-51213" :expr "if(engine.setVar){engine.setVar('sideA',5);engine.setVar('sideB',12);}else{vars.sideA=5;vars.sideB=12;}" :tone "880")
    (:clickable :target "#pyth-chip-81517" :expr "if(engine.setVar){engine.setVar('sideA',8);engine.setVar('sideB',15);}else{vars.sideA=8;vars.sideB=15;}" :tone "988")
    (:clickable :target "#pyth-chip-91215" :expr "if(engine.setVar){engine.setVar('sideA',9);engine.setVar('sideB',12);}else{vars.sideA=9;vars.sideB=12;}" :tone "784")
    (:clickable :target "#pyth-chip-112" :expr "if(engine.setVar){engine.setVar('sideA',1);engine.setVar('sideB',1);}else{vars.sideA=1;vars.sideB=1;}" :tone "523.25")
    (:clickable :target "#pyth-chip-grid" :toggle-var "showGrid" :tone "600")
    (:key :code "ArrowUp" :step-var "sideA" :delta 1 :min 1 :max 15)
    (:key :code "ArrowDown" :step-var "sideA" :delta -1 :min 1 :max 15)
    (:key :code "ArrowRight" :step-var "sideB" :delta 1 :min 1 :max 15)
    (:key :code "ArrowLeft" :step-var "sideB" :delta -1 :min 1 :max 15)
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
  (:interactive (
    (:checkpoint :t 0.38
      :prompt "In a right-angled triangle with perpendicular legs a = 3 units and b = 4 units, what is the exact length of hypotenuse c?"
      :options ("5 units (since 3² + 4² = 9 + 16 = 25, and √25 = 5)" "7 units (3 + 4)" "12 units (3 × 4)" "25 units")
      :answer 0
      :explanation "3-4-5 is the classic Pythagorean triple: a² + b² = 9 + 16 = 25, so hypotenuse c = √25 = 5 units.")
    (:checkpoint :t 0.78
      :prompt "Does Pythagoras' Theorem (a² + b² = c²) hold true for ALL triangles, or only right-angled (90°) triangles?"
      :options ("Strictly right-angled triangles where legs a and b meet at 90°" "Every acute and obtuse triangle equally" "Only equilateral triangles" "Only triangles with integer side lengths")
      :answer 0
      :explanation "Exact area conservation a² + b² = c² applies exclusively when legs a and b are perpendicular (90°); non-right triangles require the Law of Cosines.")
  ))
  (:bindings (
    ;; Central Right Triangle & Drafting Right-Angle Symbol
    (:target "#pyth-triangle" :attr "points" :expr "vars.pythOx + ',' + vars.pythOy + ' ' + vars.pythVertBx.toFixed(1) + ',' + vars.pythVertBy.toFixed(1) + ' ' + vars.pythVertAx.toFixed(1) + ',' + vars.pythVertAy.toFixed(1)")
    (:target "#pyth-right-angle" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-right-angle" :attr "y" :expr "vars.pythOy - vars.pythRaSize")
    (:target "#pyth-right-angle" :attr "width" :expr "vars.pythRaSize")
    (:target "#pyth-right-angle" :attr "height" :expr "vars.pythRaSize")
    (:target "#pyth-right-angle-dot" :attr "cx" :expr "vars.pythOx + vars.pythRaSize / 2")
    (:target "#pyth-right-angle-dot" :attr "cy" :expr "vars.pythOy - vars.pythRaSize / 2")

    ;; Square A + Adaptive Tile Pattern + Label
    (:target "#pyth-rect-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-rect-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-rect-a" :attr "width" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-rect-a" :attr "height" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-pat-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-pat-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-pat-a" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-a" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-a-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-grid-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-grid-a" :attr "width" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-grid-a" :attr "height" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-grid-a" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythA <= 15) ? 0.5 : 0")
    (:target "#pyth-badge-a" :attr "width" :expr "vars.areaA >= 100 ? 76 : 64")
    (:target "#pyth-badge-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA / 2 - (vars.areaA >= 100 ? 38 : 32)).toFixed(1)")
    (:target "#pyth-badge-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 - 13).toFixed(1)")
    (:target "#pyth-txt-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA / 2).toFixed(1)")
    (:target "#pyth-txt-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-a" :attr "textContent" :expr "'a² = ' + vars.areaA")

    ;; Square B + Adaptive Tile Pattern + Label
    (:target "#pyth-rect-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-rect-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-rect-b" :attr "width" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-rect-b" :attr "height" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-pat-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-pat-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-pat-b" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-b" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-b-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-grid-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-grid-b" :attr "width" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-grid-b" :attr "height" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-grid-b" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythB <= 15) ? 0.5 : 0")
    (:target "#pyth-badge-b" :attr "width" :expr "vars.areaB >= 100 ? 76 : 68")
    (:target "#pyth-badge-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2 - (vars.areaB >= 100 ? 38 : 34)).toFixed(1)")
    (:target "#pyth-badge-b" :attr "y" :expr "(vars.pythOy + vars.pythLenB / 2 - 13).toFixed(1)")
    (:target "#pyth-txt-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2).toFixed(1)")
    (:target "#pyth-txt-b" :attr "y" :expr "(vars.pythOy + vars.pythLenB / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-b" :attr "textContent" :expr "'b² = ' + vars.areaB")

    ;; Square C on Hypotenuse (Exact positive angle + adaptive unit grid for integer triples)
    (:target "#pyth-group-c" :attr "transform" :expr "'translate(' + vars.pythVertAx.toFixed(1) + ', ' + vars.pythVertAy.toFixed(1) + ') rotate(' + vars.pythAngleDeg.toFixed(2) + ')'")
    (:target "#pyth-rect-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-rect-c" :attr "width" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-rect-c" :attr "height" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-pat-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-pat-c" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-c" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-c-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-grid-c" :attr "width" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-grid-c" :attr "height" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-grid-c" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythIsIntC && vars.pythCInt <= 17) ? 0.5 : 0")
    (:target "#pyth-badge-c" :attr "width" :expr "vars.pythIsIntC ? 120 : 156")
    (:target "#pyth-badge-c" :attr "x" :expr "(vars.pythLenC / 2 - (vars.pythIsIntC ? 60 : 78)).toFixed(1)")
    (:target "#pyth-badge-c" :attr "y" :expr "(-vars.pythLenC / 2 - 14).toFixed(1)")
    (:target "#pyth-txt-c" :attr "x" :expr "(vars.pythLenC / 2).toFixed(1)")
    (:target "#pyth-txt-c" :attr "y" :expr "(-vars.pythLenC / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-c" :attr "textContent" :expr "vars.pythIsIntC ? ('c² = ' + vars.areaC + ' (c = ' + vars.pythCInt + ')') : ('c² = ' + vars.areaC + ' (c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2) + ')')")

    ;; Manipulator Handles A & B
    (:target "#pyth-handle-a" :attr "transform" :expr "'translate(' + vars.pythVertAx.toFixed(1) + ', ' + vars.pythVertAy.toFixed(1) + ')'")
    (:target "#pyth-handle-b" :attr "transform" :expr "'translate(' + vars.pythVertBx.toFixed(1) + ', ' + vars.pythVertBy.toFixed(1) + ')'")

    ;; Side Dimension Badges
    (:target "#pyth-label-a-bg" :attr "x" :expr "vars.pythOx + 4")
    (:target "#pyth-label-a-bg" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 - 11).toFixed(1)")
    (:target "#pyth-label-a" :attr "x" :expr "vars.pythOx + 16")
    (:target "#pyth-label-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 + 5).toFixed(1)")
    (:target "#pyth-label-a" :attr "textContent" :expr "'a = ' + vars.pythA")

    (:target "#pyth-label-b-bg" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2 - 23).toFixed(1)")
    (:target "#pyth-label-b-bg" :attr "y" :expr "vars.pythOy - 26")
    (:target "#pyth-label-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2).toFixed(1)")
    (:target "#pyth-label-b" :attr "y" :expr "vars.pythOy - 12")
    (:target "#pyth-label-b" :attr "textContent" :expr "'b = ' + vars.pythB")

    (:target "#pyth-label-c-bg" :attr "width" :expr "vars.pythIsIntC ? 56 : 94")
    (:target "#pyth-label-c-bg" :attr "x" :expr "(vars.pythMidCx - (vars.pythIsIntC ? 28 : 47)).toFixed(1)")
    (:target "#pyth-label-c-bg" :attr "y" :expr "(vars.pythMidCy - 11).toFixed(1)")
    (:target "#pyth-label-c" :attr "x" :expr "vars.pythMidCx.toFixed(1)")
    (:target "#pyth-label-c" :attr "y" :expr "(vars.pythMidCy + 5).toFixed(1)")
    (:target "#pyth-label-c" :attr "textContent" :expr "vars.pythIsIntC ? ('c = ' + vars.pythCInt) : ('c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2))")

    ;; Top HUD Algebraic Banner
    (:target "#pyth-banner-tspan-a" :attr "textContent" :expr "'a² (' + vars.areaA + ')'")
    (:target "#pyth-banner-tspan-b" :attr "textContent" :expr "'b² (' + vars.areaB + ')'")
    (:target "#pyth-banner-tspan-c" :attr "textContent" :expr "'c² (' + vars.areaC + ')'")
    (:target "#pyth-banner-tail" :attr "textContent" :expr "vars.pythIsIntC ? (' ➔ ' + vars.pythA + '² + ' + vars.pythB + '² = ' + vars.pythCInt + '² (c = ' + vars.pythCInt + ')') : (' ➔ ' + vars.pythA + '² + ' + vars.pythB + '² = (√' + vars.areaC + ')² ➔ c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2))")
    (:target "#pyth-chip-grid-bg" :attr "fill" :expr "vars.showGrid !== false ? '#064e3b' : '#1e293b'")
  ))
)
`},"church-tour":{svg:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <linearGradient id="gold-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#a16207" />
    </linearGradient>
    <linearGradient id="rose-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="50%" stop-color="#818cf8" />
      <stop offset="100%" stop-color="#c084fc" />
    </linearGradient>
    <radialGradient id="sanctuary-glow" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="rgba(250, 204, 21, 0.22)" />
      <stop offset="60%" stop-color="rgba(15, 23, 42, 0.08)" />
      <stop offset="100%" stop-color="transparent" />
    </radialGradient>
  </defs>

  <!-- Deep Sacred Interior Atmosphere Backdrop -->
  <rect x="0" y="0" width="800" height="480" fill="#0a0f1d" />
  <circle cx="400" cy="200" r="340" fill="url(#sanctuary-glow)" />

  <!-- 1. Deep Sacred Basilica Floor Architecture (Luminous Limestone Stone & Blue Drafting Contour) -->
  <path d="M 310 440 L 310 240 L 160 240 L 160 160 L 310 160 L 310 50 Q 400 30, 490 50 L 490 160 L 640 160 L 640 240 L 490 240 L 490 440 Z" fill="#111827" stroke="#38bdf8" stroke-width="3" filter="url(#glow)" />
  <path d="M 310 390 L 490 390 M 310 340 L 490 340 M 310 290 L 490 290 M 310 240 L 490 240" stroke="#334155" stroke-width="1.5" stroke-dasharray="3 4" />

  <!-- 2. Nave Central Royal Carpet & Pews (Vibrant Crimson with Gold Boundary Ribbons) -->
  <g class="ast-hotspot" data-target-t="0.20" data-label="2. The Nave &amp; Central Aisle" data-pedagogical="church-nave" style="cursor: pointer;">
    <rect x="375" y="180" width="50" height="260" fill="#991b1b" stroke="#f59e0b" stroke-width="1.5" rx="3" />
    <line x1="375" y1="180" x2="375" y2="440" stroke="#fbbf24" stroke-width="2" />
    <line x1="425" y1="180" x2="425" y2="440" stroke="#fbbf24" stroke-width="2" />
    <!-- 10 Detailed Wooden Pews with Warm Timber Grain -->
    <rect x="320" y="250" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="254" x2="362" y2="254" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="250" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="254" x2="476" y2="254" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="286" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="290" x2="362" y2="290" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="286" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="290" x2="476" y2="290" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="322" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="326" x2="362" y2="326" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="322" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="326" x2="476" y2="326" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="358" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="362" x2="362" y2="362" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="358" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="362" x2="476" y2="362" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="394" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="398" x2="362" y2="398" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="394" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="398" x2="476" y2="398" stroke="#fde68a" stroke-width="1" />
  </g>

  <!-- 3. Elevated Sanctuary Platform &amp; Altar of Sacrifice -->
  <path d="M 310 180 L 490 180 L 490 60 Q 400 45, 310 60 Z" fill="#1e293b" stroke="#475569" stroke-width="2" />
  <path d="M 325 170 L 475 170 L 475 70 Q 400 58, 325 70 Z" fill="#0f172a" stroke="#64748b" stroke-width="1.5" />
  <g class="ast-hotspot" data-target-t="0.60" data-label="4. The Altar of Sacrifice" data-pedagogical="church-altar" style="cursor: pointer;">
    <rect x="360" y="115" width="80" height="34" rx="4" fill="#e2e8f0" stroke="#f8fafc" stroke-width="2" />
    <rect x="366" y="119" width="68" height="26" rx="2" fill="#cbd5e1" />
    <circle cx="372" cy="128" r="3.5" fill="#facc15" filter="url(#glow)" />
    <circle cx="428" cy="128" r="3.5" fill="#facc15" filter="url(#glow)" />
    <line x1="400" y1="110" x2="400" y2="124" stroke="#eab308" stroke-width="2.5" />
    <line x1="394" y1="115" x2="406" y2="115" stroke="#eab308" stroke-width="2" />
    <text x="400" y="138" fill="#0f172a" font-size="9" font-weight="900" text-anchor="middle">ALTAR</text>
  </g>

  <!-- 4. Tabernacle of the Blessed Sacrament &amp; Red Sanctuary Lamp -->
  <g class="ast-hotspot" data-target-t="0.80" data-label="5. The Tabernacle &amp; Sanctuary Lamp" data-pedagogical="church-tabernacle" style="cursor: pointer;">
    <rect x="382" y="58" width="36" height="28" rx="3" fill="#eab308" stroke="#fef08a" stroke-width="2" filter="url(#glow)" />
    <line x1="400" y1="62" x2="400" y2="76" stroke="#78350f" stroke-width="2" />
    <line x1="392" y1="68" x2="408" y2="68" stroke="#78350f" stroke-width="1.5" />
    <text x="400" y="82" fill="#78350f" font-size="7" font-weight="900" text-anchor="middle">IHS</text>
    <circle id="church-lamp" cx="432" cy="72" r="7.5" fill="#ef4444" filter="url(#glow)" data-pedagogical="church-lamp" />
    <circle cx="432" cy="72" r="4" fill="#fee2e2" />
    <line x1="432" y1="52" x2="432" y2="66" stroke="#94a3b8" stroke-width="1" />
  </g>

  <!-- 5. Ambo (Table of the Word) -->
  <g class="ast-hotspot" data-target-t="0.40" data-label="3. The Ambo (Lectern)" data-pedagogical="church-ambo" style="cursor: pointer;">
    <rect x="330" y="125" width="22" height="24" rx="2" fill="#2563eb" stroke="#60a5fa" stroke-width="1.5" />
    <path d="M 333 130 L 341 127 L 349 130" stroke="#ffffff" stroke-width="1.5" fill="none" />
    <text x="341" y="145" fill="#ffffff" font-size="7" font-weight="800" text-anchor="middle">AMBO</text>
  </g>

  <!-- 6. Lady Chapel Devotional Shrine (North Transept) -->
  <g class="ast-hotspot" data-target-t="0.94" data-label="6A. Lady Chapel" data-pedagogical="church-lady-chapel" style="cursor: pointer;">
    <rect x="175" y="175" width="120" height="50" rx="4" fill="#172554" stroke="#2563eb" stroke-width="1.5" />
    <circle cx="205" cy="200" r="10" fill="#38bdf8" filter="url(#glow)" />
    <text x="205" y="204" fill="#ffffff" font-size="11" font-weight="bold" text-anchor="middle">★</text>
    <text x="245" y="196" fill="#93c5fd" font-size="9" font-weight="bold">LADY CHAPEL</text>
    <text x="245" y="208" fill="#bfdbfe" font-size="8">Devotional Prayer</text>
  </g>

  <!-- 7. Baptismal Font (South Transept) -->
  <g class="ast-hotspot" data-target-t="1.00" data-label="6B. Baptismal Font" data-pedagogical="church-font" style="cursor: pointer;">
    <rect x="505" y="175" width="120" height="50" rx="4" fill="#14532d" stroke="#16a34a" stroke-width="1.5" />
    <polygon points="535,190 545,190 552,197 552,205 545,212 535,212 528,205 528,197" fill="#0284c7" stroke="#38bdf8" stroke-width="2" filter="url(#glow)" />
    <circle cx="540" cy="201" r="4" fill="#e0f2fe" />
    <text x="562" y="196" fill="#86efac" font-size="9" font-weight="bold">BAPTISMAL FONT</text>
    <text x="562" y="208" fill="#bbf7d0" font-size="8">Sacrament of Initiation</text>
  </g>

  <!-- 8. Narthex &amp; Holy Water Stoup (Entrance) -->
  <g class="ast-hotspot" data-target-t="0.00" data-label="1. Narthex &amp; Holy Water Stoup" data-pedagogical="church-narthex" style="cursor: pointer;">
    <rect x="310" y="415" width="180" height="30" rx="3" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <circle cx="330" cy="430" r="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5" />
    <circle cx="470" cy="430" r="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5" />
    <text x="400" y="434" fill="#cbd5e1" font-size="10" font-weight="bold" text-anchor="middle">NARTHEX • ENTRANCE</text>
  </g>

  <!-- 9. Moving Pilgrim Spotlight &amp; Avatar -->
  <g id="spot-avatar" data-pedagogical="church-pilgrim" style="cursor: grab;">
    <circle id="spot-halo" cx="400" cy="430" r="38" fill="rgba(56, 189, 248, 0.14)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3" filter="url(#glow)" />
    <circle id="spot-dot" cx="400" cy="430" r="8" fill="#38bdf8" filter="url(#glow)" />
    <circle id="spot-core" cx="400" cy="430" r="4" fill="#ffffff" />
  </g>

  <!-- 10. Architectural Sacred Space HUD Banner -->
  <rect x="110" y="12" width="580" height="42" rx="8" fill="#090d16" stroke="#38bdf8" stroke-width="1.5" />
  <text id="church-hud-title" x="130" y="29" fill="#38bdf8" font-size="12" font-weight="800">1. NARTHEX &amp; HOLY WATER STOUP</text>
  <text id="church-hud-desc" x="130" y="44" fill="#94a3b8" font-size="10">Vestibulum &amp; Aqua Benedicta • Blessing ourselves with Holy Water...</text>
  <circle cx="664" cy="33" r="11" fill="#2563eb" />
  <text x="664" y="37" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle">⛪</text>
</svg>
`,ast:`(:scene :id "church-tour" :type "Slide" :oak-id "OAK-KS2-RE-001" :oak-unit "ks2-re-catholic-sacred-architecture" :title "Tour of a Catholic Church: Sacred Architecture & Sacred Spaces" :stage "CATHOLIC LIFE" :duration 60.0
  (:vars (
    (:var :name "candleGlow" :val 1.0 :min 0.2 :max 1.5 :step 0.1 :label "Sanctuary Lamp Flame")
    (:var :name "pilgrimSpeed" :val 1.0 :min 0.5 :max 2.0 :step 0.25 :label "Tour Progression Pace")
  ))
  (:inputs (
    (:slider :var "candleGlow" :label "Sanctuary Lamp Flame" :min 0.2 :max 1.5 :step 0.1)
    (:slider :var "pilgrimSpeed" :label "Pilgrim Walk Pace" :min 0.5 :max 2.0 :step 0.25)
  ))
  (:gestures (
    (:draggable :target "#spot-dot" :axis "xy" :min 80 :max 440)
  ))
  (:subtitles (
    (:start 0.00 :end 0.20 :en "We enter through the Narthex, blessing ourselves with Holy Water in the Name of the Father, Son, and Holy Spirit." :es "Entramos por el Nártex, bendiciéndonos con Agua Bendita en el Nombre del Padre, del Hijo y del Espíritu Santo." :la "In nomine Patris, et Filii, et Spiritus Sancti. Aqua benedicta ad memoriam baptismi.")
    (:start 0.20 :end 0.40 :en "Walking up the central aisle of the Nave, we genuflect on our right knee toward the Tabernacle before entering our pew." :es "Por el pasillo de la Nave, hacemos una genuflexión con la rodilla derecha hacia el Sagrario antes de sentarnos." :la "Ad Tabernaculum flectamus genua, Christum Dominum verum Deum adorantes.")
    (:start 0.40 :end 0.60 :en "The Ambo is the Table of the Word, where the Holy Gospel and readings of Sacred Scripture are proclaimed." :es "El Ambón es la Mesa de la Palabra, donde se proclaman las lecturas de la Sagrada Escritura y el Evangelio." :la "Ambo est mensa Verbi Dei, unde Sanctum Evangelium fidelibus annuntiatur.")
    (:start 0.60 :end 0.80 :en "The Altar is the sacred center representing Christ Himself, where the bread and wine become His Body and Blood." :es "El Altar es el centro sagrado que representa a Cristo, donde el pan y el vino se convierten en Su Cuerpo y Sangre." :la "Altare est Christus: hic sacrificium eucharisticum in remissionem peccatorum offertur.")
    (:start 0.80 :end 0.92 :en "The golden Tabernacle holds the Real Presence of Christ in the Eucharist, watched over by the burning red Sanctuary Lamp." :es "El Sagrario dorado guarda la Presencia Real de Jesús en la Eucaristía, acompañado por la lámpara roja del Santuario." :la "In Tabernaculo Christus vere et substantialiter praesens permanet.")
    (:start 0.92 :end 1.00 :en "We visit the Lady Chapel for quiet prayer with Our Lady, and contemplate the Baptismal Font where eternal life begins." :es "Visitamos la Capilla de la Virgen para la oración, y contemplamos la Pila Bautismal donde comienza la vida eterna." :la "Fons baptismatis et sacellum beatae Mariae Virginis.")
  ))
  (:keyframes (
    (:t 0.00 :title "1. Narthex & Holy Water Stoup" :rule "Vestibulum: We bless ourselves with Holy Water to recall our Baptism.")
    (:t 0.20 :title "2. Nave & Central Aisle" :rule "Navis: The Pilgrim People of God; we genuflect towards the Tabernacle before entering our pew.")
    (:t 0.40 :title "3. Ambo (Lectern)" :rule "Mensa Verbi: The Table of the Word from which the Holy Gospel is proclaimed.")
    (:t 0.60 :title "4. High Altar of Sacrifice" :rule "Altare Christi: Represents Christ Himself and the Holy Sacrifice of the Mass.")
    (:t 0.80 :title "5. Tabernacle & Sanctuary Lamp" :rule "Tabernaculum: Houses the Blessed Sacrament; red lamp indicates Christ's Real Presence.")
    (:t 0.92 :title "6. Lady Chapel & Baptismal Font" :rule "Fons & Sacellum: Devotional side chapel of Our Lady and the waters of new birth.")
  ))
  (:interactive (
    (:checkpoint :t 0.20
      :prompt "Why do Catholics genuflect on the right knee toward the Tabernacle when entering the Nave?"
      :options ("To adore Jesus Christ truly and substantially present in the Blessed Sacrament" "As a greeting to the choir in the loft" "To test the church kneeler alignment" "To stretch before long liturgies")
      :answer 0
      :explanation "Genuflecting on our right knee is a sacred act of adoration directed specifically to Jesus Christ physically and divinely present in the consecrated Eucharist within the Tabernacle.")
    (:checkpoint :t 0.60
      :prompt "What does the High Altar represent in Catholic sacred architecture?"
      :options ("Christ Himself, the living stone and center of the Eucharistic Sacrifice" "A podium for secular parish announcements" "A storage table exclusively for liturgical books" "A commemorative plaque to ancient benefactors")
      :answer 0
      :explanation "The altar represents Christ Himself, who is Priest, Altar, and Lamb of Sacrifice. The General Instruction of the Roman Missal emphasizes that the altar is the center of the thanksgiving accomplished through the Eucharist.")
    (:checkpoint :t 0.81
      :prompt "Why does a red Sanctuary Lamp burn day and night beside the Catholic Tabernacle?"
      :options ("To signify the Real Presence of Jesus Christ in the Blessed Sacrament" "To provide night illumination for the sacristan" "To mark where incense is stored" "As an architectural fire exit indicator")
      :answer 0
      :explanation "Canon Law specifies that a special lamp or candle must shine continuously beside the Tabernacle to honor and signify the Eucharistic Real Presence of Christ.")
  ))
  (:bindings (
    (:target "#church-lamp" :attr "opacity" :expr "(0.70 + Math.sin(t * Math.PI * 8) * 0.30) * (vars.candleGlow || 1.0)")
    (:target "#spot-dot" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-dot" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#spot-halo" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-halo" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#spot-core" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-core" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#church-hud-title" :attr "textContent" :expr "t < 0.20 ? '1. NARTHEX & HOLY WATER STOUP' : (t < 0.40 ? '2. THE NAVE & PEWS' : (t < 0.60 ? '3. THE AMBO (LECTERN)' : (t < 0.80 ? '4. THE HIGH ALTAR OF SACRIFICE' : (t < 0.92 ? '5. THE TABERNACLE & SANCTUARY LAMP' : '6. LADY CHAPEL & BAPTISMAL FONT'))))")
    (:target "#church-hud-desc" :attr "textContent" :expr "t < 0.20 ? 'Vestibulum & Aqua Benedicta • Blessing ourselves with Holy Water...' : (t < 0.40 ? 'Navis Ecclesiae • The Pilgrim People of God genuflect to Tabernacle...' : (t < 0.60 ? 'Mensa Verbi Dei • Proclaiming Sacred Scriptures & Holy Gospel...' : (t < 0.80 ? 'Altare Christi • Holy Sacrifice of the Mass & Eucharist...' : (t < 0.92 ? 'Tabernaculum Domini • Real Presence watched by burning red lamp...' : 'Sacellum Marianum & Fons • Devotional prayer & new birth...'))))")
  ))
)
`},"catholic-rites":{svg:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Sacred Ambience & Gradients -->
    <radialGradient id="communion-sky" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#1e1b4b" />
      <stop offset="45%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </radialGradient>

    <radialGradient id="gold-halo-grad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="rgba(250, 204, 21, 0.95)" />
      <stop offset="60%" stop-color="rgba(217, 119, 6, 0.5)" />
      <stop offset="100%" stop-color="rgba(180, 83, 9, 0)" />
    </radialGradient>

    <linearGradient id="gold-cross-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="40%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#ca8a04" />
    </linearGradient>

    <linearGradient id="byzantine-mosaic-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="50%" stop-color="#1d4ed8" />
      <stop offset="100%" stop-color="#1e3a8a" />
    </linearGradient>

    <linearGradient id="alexandrian-coptic-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="60%" stop-color="#047857" />
      <stop offset="100%" stop-color="#064e3b" />
    </linearGradient>

    <linearGradient id="antioch-cedar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#dc2626" />
      <stop offset="60%" stop-color="#b91c1c" />
      <stop offset="100%" stop-color="#7f1d1d" />
    </linearGradient>

    <linearGradient id="chaldean-lotus-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#7c3aed" />
      <stop offset="60%" stop-color="#6d28d9" />
      <stop offset="100%" stop-color="#4c1d95" />
    </linearGradient>

    <linearGradient id="armenian-stone-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ea580c" />
      <stop offset="60%" stop-color="#c2410c" />
      <stop offset="100%" stop-color="#7c2d12" />
    </linearGradient>

    <linearGradient id="pedestal-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#334155" />
      <stop offset="50%" stop-color="#475569" />
      <stop offset="100%" stop-color="#1e293b" />
    </linearGradient>

    <filter id="soft-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>

    <!-- Clip path to keep scrolling pavilions within stage bounds -->
    <clipPath id="stage-viewport-clip">
      <rect x="0" y="55" width="800" height="345" />
    </clipPath>
  </defs>

  <!-- Background Canvas -->
  <rect width="800" height="480" fill="url(#communion-sky)" />

  <!-- Architectural Background: Roman Basilica Arches & Byzantine Domes -->
  <g opacity="0.22">
    <path d="M 40,400 L 40,220 C 40,160 180,160 180,220 L 180,400 Z" fill="none" stroke="#64748b" stroke-width="2.5" />
    <path d="M 60,400 L 60,230 C 60,180 160,180 160,230 L 160,400 Z" fill="none" stroke="#475569" stroke-width="1.5" />
    <path d="M 620,400 L 620,240 C 620,180 670,140 700,90 C 730,140 780,180 780,240 L 780,400 Z" fill="none" stroke="#ca8a04" stroke-width="2" />
    <line x1="700" y1="90" x2="700" y2="55" stroke="#facc15" stroke-width="2.5" />
    <line x1="690" y1="70" x2="710" y2="70" stroke="#facc15" stroke-width="2.5" />
  </g>

  <!-- TOP SHOWCASE MARQUEE: Active Liturgical Tradition Display -->
  <g id="rite-showcase-panel" transform="translate(400, 26)">
    <rect x="-310" y="-16" width="620" height="36" rx="18" fill="rgba(15, 23, 42, 0.92)" stroke="#334155" stroke-width="1.5" filter="url(#soft-glow)" />
    <!-- Active Rite Title -->
    <text id="active-rite-title" x="0" y="0" text-anchor="middle" fill="#facc15" font-size="12" font-weight="900" font-family="sans-serif">
      1. Western Latin Rite (Roman, Ambrosian, Mozarabic)
    </text>
    <!-- Active Rite Subtitle / Heartland -->
    <text id="active-rite-desc" x="0" y="13" text-anchor="middle" fill="#cbd5e1" font-size="9" font-family="sans-serif">
      1 Western Church (&gt;1.3B) &bull; Unleavened Host (Hostia Pura) &bull; Statues &amp; Gregorian Chant
    </text>
  </g>

  <!-- CENTER: The Holy See Cathedra & Communion Beacon (Unity with Peter) -->
  <g id="communion-beacon-group" transform="translate(400, 92)">
    <!-- Expanding Halo Pulse -->
    <circle id="beacon-halo" cx="0" cy="0" r="30" fill="url(#gold-halo-grad)" opacity="0.8" filter="url(#soft-glow)" />
    <circle id="beacon-pulse" cx="0" cy="0" r="48" fill="none" stroke="#facc15" stroke-width="1.2" opacity="0.5" />

    <!-- Communion Ray straight down to the center-stage shrine -->
    <line id="beacon-ray-down" x1="0" y1="18" x2="0" y2="90" stroke="#facc15" stroke-width="2" stroke-dasharray="3 3" opacity="0.85" />

    <!-- Keys of Saint Peter (Decussate) -->
    <g id="communion-beacon-core" cursor="grab" filter="url(#soft-glow)">
      <!-- Golden Key -->
      <path d="M -12,-12 L 12,12 M 9,9 L 14,4 M 6,12 L 11,7" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="-14" cy="-14" r="4.5" fill="none" stroke="#facc15" stroke-width="2.5" />

      <!-- Silver Key -->
      <path d="M 12,-12 L -12,12 M -9,9 L -14,4 M -6,12 L -11,7" stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="14" cy="-14" r="4.5" fill="none" stroke="#e2e8f0" stroke-width="2.5" />

      <!-- Papal Tiara / Mitre Accent -->
      <path d="M -9,-20 Q 0,-28 9,-20 L 6,-14 Q 0,-17 -6,-14 Z" fill="#eab308" stroke="#ca8a04" stroke-width="1" />
    </g>

    <text x="0" y="26" text-anchor="middle" fill="#fef08a" font-size="9" font-weight="bold" font-family="sans-serif">
      CATHEDRA PETRI &bull; 24 CHURCHES IN COMMUNION
    </text>
  </g>

  <!-- ===================================================================== -->
  <!-- HORIZONTAL SCROLLING PANORAMA: 6 Dedicated Liturgical Pavilions       -->
  <!-- Translates along X (-0, -800, -1600, -2400, -3200, -4000)             -->
  <!-- ===================================================================== -->
  <g id="panoramic-rites-viewport" clip-path="url(#stage-viewport-clip)">
    <g id="panoramic-rites-strip" transform="translate(0, 0)">

      <!-- ================================================================= -->
      <!-- STATION 1: Western Latin Rite (Centered at X = 400)               -->
      <!-- ================================================================= -->
      <g id="shrine-station-1" transform="translate(400, 255)">
        <!-- Basilica Arch Architecture -->
        <path d="M -170,120 L -170,-20 C -170,-80 170,-80 170,-20 L 170,120 Z" fill="rgba(30, 41, 59, 0.45)" stroke="#3b82f6" stroke-width="2" />
        <path d="M -150,120 L -150,-15 C -150,-65 150,-65 150,-15 L 150,120 Z" fill="none" stroke="#1d4ed8" stroke-width="1" stroke-dasharray="4 4" />

        <!-- Altar Stone Table -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#475569" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#e2e8f0" />

        <!-- Golden Roman Chalice -->
        <path d="M -36,32 Q -36,-4 -18,-4 Q 0,-4 0,32 Z" fill="url(#gold-cross-grad)" stroke="#ca8a04" stroke-width="1.5" />
        <rect x="-21" y="18" width="6" height="14" fill="#ca8a04" />
        <ellipse cx="-18" cy="32" rx="14" ry="4" fill="#a16207" />

        <!-- Pure White Unleavened Host (Hostia Pura) with IHS -->
        <circle cx="22" cy="10" r="22" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" filter="url(#soft-glow)" />
        <text x="22" y="15" text-anchor="middle" fill="#b45309" font-size="12" font-weight="900" font-family="serif">IHS</text>
        <circle cx="22" cy="10" r="20" fill="none" stroke="#f1f5f9" stroke-width="1" stroke-dasharray="2 2" />

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#93c5fd" font-size="13" font-weight="900" font-family="sans-serif">
          1. WESTERN LATIN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700" font-family="sans-serif">
          Roman, Ambrosian (Milan) &amp; Mozarabic (Toledo) Rites
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Unleavened Bread &bull; Gregorian Chant &bull; Statues &bull; 1.3 Billion Catholics
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 2: Byzantine Tradition (Centered at X = 1200)             -->
      <!-- ================================================================= -->
      <g id="shrine-station-2" transform="translate(1200, 255)">
        <!-- Byzantine Onion Dome Arch -->
        <path d="M -170,120 L -170,0 C -170,-45 -90,-85 0,-105 C 90,-85 170,-45 170,0 L 170,120 Z" fill="rgba(30, 41, 59, 0.45)" stroke="#f59e0b" stroke-width="2" />
        <circle cx="0" cy="-105" r="5" fill="#facc15" />
        <line x1="0" y1="-105" x2="0" y2="-120" stroke="#facc15" stroke-width="2" />
        <line x1="-6" y1="-113" x2="6" y2="-113" stroke="#facc15" stroke-width="2" />

        <!-- Iconostasis Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#b45309" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#ca8a04" />

        <!-- Holy Icon of Christ Pantocrator -->
        <rect id="icon-gold-glow" x="-50" y="-8" width="42" height="50" rx="4" fill="#ca8a04" opacity="0.95" filter="url(#soft-glow)" />
        <rect x="-47" y="-5" width="36" height="44" rx="3" fill="url(#byzantine-mosaic-grad)" stroke="#facc15" stroke-width="1.5" />
        <circle cx="-29" cy="12" r="12" fill="#facc15" opacity="0.85" />
        <path d="M -34,12 C -34,4 -24,4 -24,12 C -24,18 -34,18 -34,12 Z" fill="#991b1b" />
        <text x="-29" y="3" text-anchor="middle" fill="#fef08a" font-size="7" font-weight="bold">IC XC</text>

        <!-- Leavened Prosphora Bread with Seal -->
        <circle cx="28" cy="12" r="23" fill="#fed7aa" stroke="#d97706" stroke-width="2" filter="url(#soft-glow)" />
        <rect x="16" y="0" width="24" height="24" fill="#ffedd5" stroke="#b45309" stroke-width="1" />
        <text x="28" y="10" text-anchor="middle" fill="#9a3412" font-size="7.5" font-weight="bold">IC XC</text>
        <text x="28" y="20" text-anchor="middle" fill="#9a3412" font-size="7.5" font-weight="bold">NI KA</text>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#facc15" font-size="13" font-weight="900" font-family="sans-serif">
          2. BYZANTINE TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fef08a" font-size="10" font-weight="700" font-family="sans-serif">
          14 Autonomous Eastern Catholic Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Sacred Icons &bull; Leavened Prosphora &bull; Liturgy of St. John Chrysostom
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 3: Alexandrian Tradition (Centered at X = 2000)           -->
      <!-- ================================================================= -->
      <g id="shrine-station-3" transform="translate(2000, 255)">
        <!-- Coptic Triple Arch Architecture -->
        <path d="M -170,120 L -170,-10 C -170,-60 -50,-80 0,-80 C 50,-80 170,-60 170,-10 L 170,120 Z" fill="rgba(6, 78, 59, 0.45)" stroke="#10b981" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#047857" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#10b981" />

        <!-- Coptic Cross with Radiant Sunburst Loop -->
        <g transform="translate(-25, 12)" filter="url(#soft-glow)">
          <circle cx="0" cy="-12" r="11" fill="none" stroke="#facc15" stroke-width="2.5" />
          <line x1="0" y1="-1" x2="0" y2="18" stroke="#facc15" stroke-width="3" />
          <line x1="-12" y1="6" x2="12" y2="6" stroke="#facc15" stroke-width="2.5" />
          <!-- Ray Flares -->
          <circle cx="-12" cy="6" r="2.5" fill="#facc15" />
          <circle cx="12" cy="6" r="2.5" fill="#facc15" />
          <circle cx="0" cy="18" r="2.5" fill="#facc15" />
        </g>

        <!-- Swinging Ethiopian Thurible with Bells -->
        <g transform="translate(30, 8)" filter="url(#soft-glow)">
          <path d="M -12,20 C -12,8 12,8 12,20 Z" fill="#ca8a04" stroke="#facc15" stroke-width="1.5" />
          <line x1="-10" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <line x1="10" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <line x1="0" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <circle cx="0" cy="-12" r="3" fill="#facc15" />
          <!-- Fragrant Incense Clouds -->
          <circle cx="-6" cy="-18" r="4" fill="#e2e8f0" opacity="0.6" />
          <circle cx="4" cy="-24" r="5" fill="#e2e8f0" opacity="0.5" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#6ee7b7" font-size="13" font-weight="900" font-family="sans-serif">
          3. ALEXANDRIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#a7f3d0" font-size="10" font-weight="700" font-family="sans-serif">
          Coptic (Egypt), Ethiopian &amp; Eritrean Catholic Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Ge'ez &amp; Coptic Chant &bull; Liturgy of St. Mark &bull; Desert Monasticism
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 4: Antiochian Tradition (Centered at X = 2800)            -->
      <!-- ================================================================= -->
      <g id="shrine-station-4" transform="translate(2800, 255)">
        <!-- Cedar of Lebanon Arch Profile -->
        <path d="M -170,120 L -170,-15 C -170,-70 170,-70 170,-15 L 170,120 Z" fill="rgba(127, 29, 29, 0.45)" stroke="#ef4444" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#991b1b" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#ef4444" />

        <!-- Maronite Cedar of Lebanon Altar Cross -->
        <g transform="translate(-30, 10)" filter="url(#soft-glow)">
          <!-- Cedar Tree Silhouette behind cross -->
          <path d="M 0,-18 L -14,-4 L -4,-4 L -18,8 L 18,8 L 4,-4 L 14,-4 Z" fill="#047857" opacity="0.8" />
          <rect x="-2" y="8" width="4" height="6" fill="#78350f" />
          <!-- Golden Cross -->
          <line x1="0" y1="-20" x2="0" y2="16" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
          <line x1="-12" y1="-8" x2="12" y2="-8" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" />
        </g>

        <!-- Aramaic Words of Consecration Scroll -->
        <g transform="translate(30, 10)">
          <rect x="-35" y="-14" width="70" height="30" rx="4" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5" />
          <text x="0" y="-1" text-anchor="middle" fill="#78350f" font-size="8" font-weight="900" font-family="serif">ܗܢܐ ܗܘ ܦܓܪܝ</text>
          <text x="0" y="10" text-anchor="middle" fill="#92400e" font-size="6.5" font-weight="bold" font-family="sans-serif">Hano haw phaghro dil</text>
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="900" font-family="sans-serif">
          4. ANTIOCHIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fecaca" font-size="10" font-weight="700" font-family="sans-serif">
          Maronite (Unbroken Communion), Syrian &amp; Malankara Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Aramaic Language of Christ &bull; Liturgy of St. James &bull; St. Ephrem the Syrian
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 5: Chaldean Tradition (Centered at X = 3600)              -->
      <!-- ================================================================= -->
      <g id="shrine-station-5" transform="translate(3600, 255)">
        <!-- Mesopotamian & Indian Sanctuary Arch -->
        <path d="M -170,120 L -170,-15 C -170,-75 170,-75 170,-15 L 170,120 Z" fill="rgba(76, 29, 149, 0.45)" stroke="#8b5cf6" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#6d28d9" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#8b5cf6" />

        <!-- Ancient Saint Thomas Nasrani Cross (Blooming Lotus Flower & Dove) -->
        <g transform="translate(0, 8)" filter="url(#soft-glow)">
          <!-- Lotus Petals at Base -->
          <path d="M -18,16 Q 0,8 18,16 Q 0,22 -18,16 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.2" />
          <!-- The Four-Pointed Nasrani Cross -->
          <line x1="0" y1="-14" x2="0" y2="16" stroke="#facc15" stroke-width="3.5" stroke-linecap="round" />
          <line x1="-14" y1="-2" x2="14" y2="-2" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
          <!-- Trefoil Buds on Cross Arms -->
          <circle cx="-14" cy="-2" r="2.5" fill="#fef08a" />
          <circle cx="14" cy="-2" r="2.5" fill="#fef08a" />
          <circle cx="0" cy="-14" r="2.5" fill="#fef08a" />
          <!-- Holy Spirit Dove Descending at Peak -->
          <path d="M 0,-24 L -5,-19 L 0,-17 L 5,-19 Z" fill="#ffffff" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#c4b5fd" font-size="13" font-weight="900" font-family="sans-serif">
          5. CHALDEAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#ddd6fe" font-size="10" font-weight="700" font-family="sans-serif">
          Chaldean (Iraq) &amp; Syro-Malabar Catholic Church (India, AD 52)
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          St. Thomas Nasranis &bull; Anaphora of Addai &amp; Mari &bull; East Syriac Heritage
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 6: Armenian Tradition (Centered at X = 4400)              -->
      <!-- ================================================================= -->
      <g id="shrine-station-6" transform="translate(4400, 255)">
        <!-- Armenian Stone Church Conical Dome Arch -->
        <path d="M -170,120 L -170,-10 L 0,-90 L 170,-10 L 170,120 Z" fill="rgba(124, 45, 18, 0.45)" stroke="#f97316" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#9a3412" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#f97316" />

        <!-- Armenian Stone Khachkar (Intricately Carved Cross of Life) -->
        <g transform="translate(-25, 10)" filter="url(#soft-glow)">
          <rect x="-15" y="-22" width="30" height="42" rx="4" fill="#78350f" stroke="#ca8a04" stroke-width="1.5" />
          <!-- Carved Cross -->
          <line x1="0" y1="-18" x2="0" y2="14" stroke="#facc15" stroke-width="2.5" />
          <line x1="-10" y1="-8" x2="10" y2="-8" stroke="#facc15" stroke-width="2.5" />
          <!-- Grapevine and Rosette Motifs -->
          <circle cx="0" cy="12" r="3" fill="#fde047" />
          <circle cx="0" cy="-18" r="2.5" fill="#fde047" />
        </g>

        <!-- Consecrated Chalice of Unmixed Wine -->
        <g transform="translate(30, 10)" filter="url(#soft-glow)">
          <path d="M -12,18 Q -12,0 0,0 Q 12,0 12,18 Z" fill="#991b1b" stroke="#facc15" stroke-width="1.5" />
          <rect x="-2" y="10" width="4" height="8" fill="#ca8a04" />
          <ellipse cx="0" cy="18" rx="8" ry="3" fill="#ca8a04" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#fdba74" font-size="13" font-weight="900" font-family="sans-serif">
          6. ARMENIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fed7aa" font-size="10" font-weight="700" font-family="sans-serif">
          Armenian Catholic Church (Holy See of Cilicia)
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          First Christian Nation (AD 301) &bull; Stone Khachkars &bull; Unmixed Wine
        </text>
      </g>

    </g>
  </g>

  <!-- Sanctuary Floor Perspective Grid -->
  <path d="M 0,395 L 800,395 M 0,425 L 800,425 M 0,455 L 800,455" stroke="#1e293b" stroke-width="1" />
  <path d="M 100,395 L 40,480 M 250,395 L 210,480 M 400,395 L 400,480 M 550,395 L 590,480 M 700,395 L 760,480" stroke="#1e293b" stroke-width="1" opacity="0.6" />

  <!-- Interactive Rite Family Dial at Bottom (Stations: 140, 244, 348, 452, 556, 660) -->
  <g id="rite-selector-container" transform="translate(0, 412)">
    <!-- Header Marquee Label above track -->
    <text x="400" y="-3" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-weight="700" letter-spacing="0.06em" font-family="sans-serif">
      HORIZONTAL SCROLLING TRADITION PANORAMA (DRAG SLIDER OR CLICK A RITE)
    </text>

    <!-- Selector Track -->
    <rect x="90" y="6" width="620" height="24" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    
    <!-- Station 1: Roman (x=140) -->
    <g id="station-1-btn" cursor="pointer">
      <rect id="tick-1-pill" x="100" y="8" width="80" height="20" rx="10" fill="#2563eb" opacity="0.9" />
      <text id="tick-1-text" x="140" y="22" text-anchor="middle" fill="#fef08a" font-size="10" font-weight="bold" font-family="sans-serif">1. Roman</text>
    </g>

    <!-- Station 2: Byzantine (x=244) -->
    <g id="station-2-btn" cursor="pointer">
      <rect id="tick-2-pill" x="198" y="8" width="92" height="20" rx="10" fill="#d97706" opacity="0.0" />
      <text id="tick-2-text" x="244" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">2. Byzantine</text>
    </g>

    <!-- Station 3: Alexandrian (x=348) -->
    <g id="station-3-btn" cursor="pointer">
      <rect id="tick-3-pill" x="300" y="8" width="96" height="20" rx="10" fill="#059669" opacity="0.0" />
      <text id="tick-3-text" x="348" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">3. Alexandrian</text>
    </g>

    <!-- Station 4: Antiochian (x=452) -->
    <g id="station-4-btn" cursor="pointer">
      <rect id="tick-4-pill" x="406" y="8" width="92" height="20" rx="10" fill="#dc2626" opacity="0.0" />
      <text id="tick-4-text" x="452" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">4. Antiochian</text>
    </g>

    <!-- Station 5: Chaldean (x=556) -->
    <g id="station-5-btn" cursor="pointer">
      <rect id="tick-5-pill" x="510" y="8" width="92" height="20" rx="10" fill="#7c3aed" opacity="0.0" />
      <text id="tick-5-text" x="556" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">5. Chaldean</text>
    </g>

    <!-- Station 6: Armenian (x=660) -->
    <g id="station-6-btn" cursor="pointer">
      <rect id="tick-6-pill" x="614" y="8" width="92" height="20" rx="10" fill="#ea580c" opacity="0.0" />
      <text id="tick-6-text" x="660" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">6. Armenian</text>
    </g>

    <!-- Draggable Knob (x starts at 140) -->
    <g id="rite-selector-knob" cursor="ew-resize" transform="translate(140, 18)">
      <circle cx="0" cy="0" r="15" fill="#facc15" stroke="#ca8a04" stroke-width="2.5" filter="url(#soft-glow)" />
      <circle cx="0" cy="0" r="6" fill="#1e1b4b" />
      <path d="M -3,0 L 3,0 M 0,-3 L 0,3" stroke="#facc15" stroke-width="1.5" />
    </g>
  </g>
</svg>
`,ast:`(:scene :id "catholic-rites" :type "Slide" :oak-id "OAK-KS3-RE-011" :oak-unit "ks3-re-catholic-sacramental-rites" :title "The 24 Catholic Rites & Churches: Unity in Diversity Across East & West" :stage "CATHOLIC LIFE" :duration 54.0
  (:vars (
    (:var :name "selectedRite" :val 1.0 :min 1.0 :max 6.0 :step 1.0 :label "Selected Liturgical Rite")
    (:var :name "communionGlow" :val 1.0 :min 0.2 :max 2.0 :step 0.1 :label "Communion with Holy See Beacon")
    (:var :name "iconShimmer" :val 0.8 :min 0.0 :max 1.5 :step 0.1 :label "Iconostasis & Mosaic Shimmer")
  ))

  (:inputs (
    (:slider :var "selectedRite" :label "Liturgical Tradition" :min 1.0 :max 6.0 :step 1.0)
    (:slider :var "communionGlow" :label "Peter's Beacon" :min 0.2 :max 2.0 :step 0.1)
    (:slider :var "iconShimmer" :label "Icon Shimmer" :min 0.0 :max 1.5 :step 0.1)
  ))

  (:gestures (
    (:draggable :target "#rite-selector-knob" :axis "x" :min 140 :max 660 :var "selectedRite")
  ))

  (:subtitles (
    (:start 0.00 :end 0.20 :en "The Catholic Church is a global communion of 24 autonomous (sui iuris) Churches united under the Bishop of Rome." :es "La Iglesia Católica es una comunión global de 24 Iglesias autónomas (sui iuris) unidas bajo el Obispo de Roma." :la "Ecclesia Catholica est communio viginti quattuor Ecclesiarum sui iuris sub Romano Pontifice.")
    (:start 0.20 :end 0.45 :en "The Latin (Western) Church shares full communion with 23 ancient Eastern Catholic Churches spanning 6 Liturgical Traditions." :es "La Iglesia Latina comparte plena comunión con 23 Iglesias Católicas Orientales a través de 6 Tradiciones Litúrgicas." :la "Una Ecclesia Occidentalis et viginti tres Ecclesiae Orientales sex traditiones liturgicas participant.")
    (:start 0.45 :end 0.70 :en "From the Byzantine Divine Liturgy with sacred icons to Alexandrian Ge'ez chant, Christ's Church breathes with two lungs: East and West." :es "Desde la Divina Liturgia bizantina con iconos hasta el canto ge'ez alejandrino, la Iglesia respira con dos pulmones." :la "Ecclesia duobus pulmonibus respirat: Oriente et Occidente in sacra liturgia et iconibus concordibus.")
    (:start 0.70 :end 0.88 :en "Ancient Eastern traditions use leavened prosphora bread symbolizing the Resurrection, alongside holy icons and fragrant incense." :es "Las tradiciones orientales usan pan leudado prosfora simbolizando la Resurrección, con iconos e incienso." :la "Panis fermentatus prosphora Resurrectionem Christi significat una cum thure et sanctis iconibus.")
    (:start 0.88 :end 1.00 :en "In all 24 Churches, the same true Sacraments, apostolic faith, and communion with the Successor of Peter are fully preserved." :es "En las 24 Iglesias se preservan los mismos verdaderos Sacramentos, la fe apostólica y la comunión con Pedro." :la "In omnibus viginti quattuor Ecclesiis eadem sacramenta et communio cum Successore Petri servantur.")
  ))

  (:keyframes (
    (:t 0.00 :title "1. The Universal Catholic Communion (24 Churches)" :rule "Una Ecclesia: 24 autonomous Churches (1 Western Latin + 23 Eastern Catholic) in one faith.")
    (:t 0.20 :title "2. The Six Liturgical Families" :rule "Traditiones: Latin, Byzantine, Alexandrian, Antiochene, Chaldean, and Armenian rites.")
    (:t 0.45 :title "3. Breathing with Two Lungs (East & West)" :rule "Duo Pulmones: Saint John Paul II taught the Church breathes with both East and West.")
    (:t 0.70 :title "4. Prosphora, Icons & Eastern Sacramental Rites" :rule "Mysterium: Leavened Eucharistic Prosphora and sacred Iconostasis reflecting heavenly liturgy.")
    (:t 0.88 :title "5. Unbroken Apostolic Unity with Peter" :rule "Cathedra Petri: Plenary communion with the Holy See preserving Catholic diversity in unity.")
  ))

  (:interactive (
    (:checkpoint :t 0.35
      :prompt "How many autonomous (sui iuris) Churches make up the one Universal Catholic Church in full communion with the Pope?"
      :options ("24 autonomous Churches across 6 Liturgical Traditions" "Only 1 (The Roman Church alone)" "6 regional dioceses" "Over 500 divided denominations")
      :answer 0
      :explanation "The Catholic Church is a magnificent communion of 24 autonomous Churches (1 Western Latin + 23 Eastern Catholic Churches) all united in one faith under the Pope.")
    (:checkpoint :t 0.75
      :prompt "Why do Byzantine and Eastern Catholic Churches use leavened bread (Prosphora) for the Holy Eucharist?"
      :options ("Because yeast represents the Risen Life of Christ and the Holy Spirit breathing life into creation" "Because unleavened bread was forbidden in ancient times" "Because flat wafers were invented only recently" "Only to make the bread softer for the priest")
      :answer 0
      :explanation "Leaven symbolizes Christ rising from the dead and the Holy Spirit breathing life into the bread! Both leavened and unleavened traditions are holy, ancient, and fully valid.")
  ))

  (:bindings (
    (:target "#beacon-pulse" :attr "opacity" :expr "0.3 + 0.4 * (vars.communionGlow || 1.0)")
    (:target "#beacon-halo" :attr "r" :expr "26 + 18 * (vars.communionGlow || 1.0)")
    (:target "#icon-gold-glow" :attr "opacity" :expr "0.4 + 0.5 * (vars.iconShimmer || 0.8)")
    (:target "#panoramic-rites-strip" :attr "transform" :expr "'translate(' + (-((vars.selectedRite ? (vars.selectedRite - 1) : Math.min(5, t / 0.18)) * 800)) + ', 0)'")
    (:target "#rite-selector-knob" :attr "transform" :expr "'translate(' + (vars.selectedRite ? (140 + (vars.selectedRite - 1) * 104) : (140 + Math.min(1.0, t / 0.90) * 520)) + ', 18)'")
    (:target "#active-rite-title" :attr "textContent" :expr "['1. Western Latin Rite (Roman, Ambrosian, Mozarabic)', '2. Byzantine Tradition (Constantinopolitan)', '3. Alexandrian Tradition (Coptic & Ge\\\\'ez)', '4. Antiochian Tradition (West Syriac & Maronite)', '5. Chaldean Tradition (East Syriac & St. Thomas)', '6. Armenian Tradition (Holy See of Cilicia)'][(vars.selectedRite ? Math.round(vars.selectedRite) : Math.min(6, 1 + Math.floor(t / 0.16))) - 1] || '1. Western Latin Rite'")
    (:target "#active-rite-desc" :attr "textContent" :expr "['1 Western Church (>1.3B) • Unleavened Host (Hostia Pura) • Statues & Gregorian Chant', '14 Eastern Catholic Churches • Sacred Icons • Leavened Prosphora • Divine Liturgy', '3 Eastern Churches: Coptic (Egypt), Ethiopian & Eritrean • Ancient Liturgy of St. Mark', '3 Eastern Churches: Maronite (Lebanon), Syriac, Syro-Malankara • West Syriac Aramaic', '2 Eastern Churches: Chaldean (Iraq) & Syro-Malabar (India, AD 52) • Addai & Mari', '1 Eastern Church: Armenian Catholic Church (Cilicia) • First Christian Nation (AD 301)'][(vars.selectedRite ? Math.round(vars.selectedRite) : Math.min(6, 1 + Math.floor(t / 0.16))) - 1] || ''")
    (:target "#tick-1-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 1 : t < 0.18) ? 0.9 : 0.0")
    (:target "#tick-2-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 2 : (t >= 0.18 && t < 0.36)) ? 0.9 : 0.0")
    (:target "#tick-3-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 3 : (t >= 0.36 && t < 0.54)) ? 0.9 : 0.0")
    (:target "#tick-4-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 4 : (t >= 0.54 && t < 0.72)) ? 0.9 : 0.0")
    (:target "#tick-5-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 5 : (t >= 0.72 && t < 0.88)) ? 0.9 : 0.0")
    (:target "#tick-6-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 6 : t >= 0.88) ? 0.9 : 0.0")
    (:target "#tick-1-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 1 : t < 0.18) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-2-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 2 : (t >= 0.18 && t < 0.36)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-3-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 3 : (t >= 0.36 && t < 0.54)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-4-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 4 : (t >= 0.54 && t < 0.72)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-5-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 5 : (t >= 0.72 && t < 0.88)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-6-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 6 : t >= 0.88) ? '#fef08a' : '#94a3b8'")
  ))
)
`}};export{e as EMBEDDED_CORE_CARTRIDGES};