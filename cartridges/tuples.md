# AST Tuple Specification (`tuples.md`)

Authoritative grammar reference for **wwwebucation** declarative S-expression cartridges (`.ast` → `.astb`).  
Designed for **zero-JS authoring**, **zero-GC 60 FPS execution**, **offline air-gapped classrooms**, and **compact Gemini Nano token budgets**.

---

## 1. Architectural Invariants

- **Pure SVG Visual Skin**: Every rendered element lives in W3C SVG DOM (`<svg>`, `<g>`, `<path>`, `<rect>`, `<text>`). Never emit `<canvas>`, WebGL, or inline `<script>`.
- **Zero-JS Cartridges**: Express all interactivity, state transitions, and math via declarative tuples and Pure-Lisp expressions. All execution mechanics live in the generic VM (`static/player/ast-*.js` and `site-gestures*.js`).
- **Zero-GC 60 FPS Hot Loop**:
  - `(:for ...)` / `(:repeat ...)` expand **once at parse/compile time** into flat bindings.
  - Grouped `(:target ...)` and guarded `(:when ...)` flatten at parse time; guard predicates (`whenFn`) compile once at mount time.
  - `(let ...)` allocates a fixed closure-scoped `localSlots` array at compile time (0 per-frame heap allocations).
- **Binary Parity**: Every binding form (including `:for`, grouped `:target`, `:when` via `OP_BINDING_WHEN = 0x31`, `:var`/`:on-enter` via `OP_BINDING_VAR = 0x32`, and `:shapes`/`:entity-pool`/`:collide`/`:grid`/`:clip-timeline` via `OP_SCENE_EXT`) compiles deterministically to `.astb` bytecode.
- **Screen-Reader Safety**: Hide inactive spreads/pages with `display: "none"` (never `opacity: 0` alone). Decorative shapes use `aria-hidden="true"`; interactive SVG `<g>` controls carry `role="button"`, `tabindex="0"`, and `aria-label`.
- **Comment Safety**: Never place raw `(:keyword ...)` forms inside `;` comments — `extractSexprBlocks` scans top-level `(:...` delimiters.

---

## 2. Top-Level `(:scene ...)` Schema

```lisp
(:scene
  :id "unique-slug"
  :title "Human Readable Title"
  :type "Sim"                 ; "Sim" | "Slide" | "App" | "Film"
  :starter true               ; optional starter flag
  :oak-id "oak-lesson-slug"   ; optional Oak curriculum link
  :oak-unit "unit-name"       ; optional curriculum unit
  :stage "stage-file.svg"     ; companion SVG path (omit in single-file .ast.svg)
  :duration 10.0              ; timeline length in seconds (t in 0.0..1.0)
  :min-engine "2.7.0"         ; optional minimum Lumina Player SemVer (emits non-blocking warning if older)
  :boot-sound "chime"         ; optional Web Audio boot cue
  :video "clip.webm"          ; optional video background
  :video-fit "contain"        ; "contain" | "cover" | "fill"

  (:use-skill "storybook-reader" :pages 5)  ; reusable player skill(s)
  (:controls ...)             ; platform feature switches
  (:vars ...)                 ; reactive state variables
  (:inputs ...)               ; HUD sliders / toggles / buttons
  (:computed ...)             ; derived reactive variables
  (:camera ...)               ; 3D projection camera (optional)
  (:camera-stops ...)         ; 3D camera waypoints (optional)
  (:shapes ...)               ; shared empty primitive SVG shapes (optional, supports :for)
  (:bindings ...)             ; reactive SVG / 3D / var bindings (flat & nested)
  (:gestures ...)             ; pointer, keyboard & nested action pipelines
  (:physics ...)              ; rigid bodies & springs (optional)
  (:emitters ...)             ; legacy SoA particle pools & obstacles (optional)
  (:entity-pool ...)          ; zero-GC SoA pooled SVG <use> entities (optional, repeatable)
  (:collide ...)              ; SoA pool-vs-pool or pool-vs-point/box collisions (optional, repeatable)
  (:grid ...)                 ; Uint8Array 2D tilemap / cellular automata grid (optional, repeatable)
  (:clip-timeline ...)        ; independent Flash-style frame/morph timeline (optional, repeatable)
  (:state-machines ...)       ; finite state automata (optional)
  (:scope ...)                ; live oscilloscope plotter (optional)
  (:ledger ...)               ; live data table / balance ledger (optional)
  (:keyframes ...)            ; timed narrative keyframes (optional)
  (:subtitles ...)            ; multilingual timed captions (optional)
  (:interactive ...)          ; formative assessment checkpoints (optional)
  (:quests ...)               ; gamified mission / question packs (optional)
  (:static ...)               ; one-time static DOM attributes (optional)
  (:actors ...)               ; named actor registry (optional)
)
```

---

## 3. State, Controls & Derived Variables

### `(:vars ...)`
Declares mutable numeric or string state accessible as bare identifiers inside expressions (`vars.<name>`).
```lisp
(:vars
  (:var :name "page" :initial 0 :min 0 :max 4)
  (:var :name "speed" :initial 1.5 :min 0 :max 5)
  (:var :name "activeWord" :initial "")
)
```

### `(:inputs ...)` (alias `(ui:controls ...)`)
Generates native HUD controls bound directly to `:vars`.
```lisp
(:inputs
  (:slider :var "speed" :label "Velocity" :min 0 :max 10 :step 0.5 :unit "m/s")
  (:toggle :var "showVectors" :label "Force Arrows")
  (:select :var "planet" :label "Gravity" :options ("Earth" "Moon" "Mars"))
  (:button :label "Reset" :action "reset")
)
```

### `(:computed ...)`
Evaluated once per frame before `:bindings`, exposing derived variables to bindings and checkpoints.
```lisp
(:computed
  (:var :name "pageIdx" :expr "(clamp (round page) 0 4)")
  (:var :name "kineticEnergy" :expr "(* 0.5 mass (pow speed 2))")
)
```

---

## 4. Pure-Lisp Expression Dialect (`ast-expr.js`)

All `:expr`, `:when`, `:if`, and `:pass-expr` strings should use **Pure-Lisp S-expressions**. Bare identifiers resolve against `vars` (plus `t` for normalized timeline `0..1`, `PI`, `E`).

### Arithmetic, Logic & Comparisons
- **Arithmetic**: `(+ a b ...)`, `(- a b)`, `(* a b ...)`, `(/ a b)`, `(% a b)` / `(mod a b)`, `(pow a b)`
- **Math**: `(sin x)`, `(cos x)`, `(tan x)`, `(asin x)`, `(acos x)`, `(atan x)`, `(atan2 y x)`, `(abs x)`, `(sqrt x)`, `(floor x)`, `(ceil x)`, `(round x)`, `(min a b ...)`, `(max a b ...)`, `(log x)`, `(exp x)`, `(sign x)`
- **Comparisons**: `(= a b)` / `(== a b)`, `(!= a b)`, `(< a b)`, `(<= a b)`, `(> a b)`, `(>= a b)`
- **Boolean Logic**: `(and a b ...)`, `(or a b ...)`, `(not a)`

### Structured Control Flow & Zero-GC Lexical Scope (Nested Forms)
- **`(if cond then else)`** — Ternary branch.
- **`(let ((name expr) ...) body)`** / **`(let* ((name expr) ...) body)`** — Sequential lexical bindings compiled to pre-allocated integer slot reads/writes (**0 per-frame GC allocations**). Eliminates duplicate sub-expressions.
  ```lisp
  (let ((p (clamp (round page) 0 4))
        (pct (* (/ (+ p 1) 5) 100)))
    (concat "Page " (+ p 1) " (" (fixed pct 0) "%)"))
  ```
- **`(cond (test1 val1) (test2 val2) (else fallback))`** — Multi-way conditional chain (`else` or `true` as default branch).
  ```lisp
  (cond ((< ph 6.5) "#ef4444")
        ((> ph 7.5) "#3b82f6")
        (else "#22c55e"))
  ```
- **`(case key (v1 res1) (v2 res2) (else fallback))`** (alias **`match`**) — Strict value switch (`===`). Evaluates `key` once.
  ```lisp
  (case state
    (0 "Ready")
    (1 "Running")
    (else "Complete"))
  ```
- **`(nth index v0 v1 v2 ...)`** (alias **`pick`**) — Clamped 0-based inline lookup table (no string parsing or object allocation).
  ```lisp
  (nth pageIdx "Pat sat." "Pat had a cat." "The cat sat on a mat.")
  ```
- **`(concat a b ...)`** (alias **`str`**) — String concatenation.
- **`(fixed num digits)`** — Fixed-decimal number formatting (`Number(num).toFixed(digits)`).

### Geometry, Transform & Animation Helpers
- **Math Utilities**: `(clamp x lo hi)`, `(lerp a b t)`, `(map x inMin inMax outMin outMax)`, `(rad deg)`, `(deg rad)`, `(dist x1 y1 x2 y2)`, `(sineWave freq phase amp)`, `(smoothstep edge0 edge1 x)`
- **SVG Transforms**: `(translate x y)`, `(rotate deg cx cy)`, `(scale sx sy)`
- **Easing & Morphing**: `(astMorphPath pathA pathB t)`, `(astMorphColor hexA hexB t)`, `(astEaseBack t)`, `(astEaseBounce t)`, `(astEaseElastic t)`, `(astSquashStretch t intensity)`

---

## 5. Bindings & Nested Composition (`:bindings`)

Bindings map reactive expressions to SVG DOM attributes, text nodes, 3D projected primitives, or tick-updated variables.

### 5.1 Flat Primitives (Always Supported)
```lisp
(:bindings
  ; Standard target attribute binding
  (:target "#needle" :attr "transform" :expr "(rotate (* angle 1.8) 200 200)")
  ; Text content binding (:attr "textContent" or :text shorthand)
  (:target "#readout" :attr "textContent" :expr "(concat (fixed speed 1) ' m/s')")
  (:text :target "#title" :expr "(nth pageIdx 'Cover' 'Chapter 1')")
  ; Shorthand :attr form
  (:attr :target "#bar" :name "width" :expr "(* progress 240)")
  ; Per-tick state variable update (with optional :when or rising-edge :on-enter)
  (:var "angle" :expr "(% (+ angle (* speed 2)) 360)")
  (:var "laps" :expr "(+ laps 1)" :on-enter "crossedFinishLine")
)
```

### 5.2 Grouped Multi-Attribute `(:target ...)`
Attach multiple attributes, text nodes, and nested `:when` guards to a single SVG selector without repeating `:target "#id"`.
```lisp
(:target "#piston"
  (:attr "transform" "(translate 0 (* (- 1 pressure) 80))")
  (:attr "fill" :expr "(cond ((> temp 80) '#ef4444') (else '#38bdf8'))")
  (:when "(= showLabels 1)"
    (:attr "stroke-width" "3"))
)
```
Both 2-arg shorthand `(:attr "fill" "<expr>")` and keyword form `(:attr "fill" :expr "<expr>")` are supported, alongside `(:text "<expr>")` / `(:text :expr "<expr>")`.

### 5.3 Guarded Subtrees `(:when "<cond>" ...)` & `(:group ...)`
Skip DOM mutation completely when `<cond>` is falsy (zero DOM writes when inactive). Nested `:when` guards compose automatically via logical `(and outer inner)`.
```lisp
(:when "(= mode 1)"
  (:target "#force-arrow"
    (:attr "display" "'inline'")
    (:attr "transform" "(translate (* fx 10) 0)"))
  (:when "(> fx 5)"
    (:target "#warning-badge" :attr "opacity" :expr "1"))
)

(:group
  (:target "#a" :attr "opacity" :expr "alpha")
  (:target "#b" :attr "opacity" :expr "(- 1 alpha)"))
```
> **Note**: Guarded bindings compile directly to binary opcode `OP_BINDING_WHEN (0x31)` in `.astb` files.

### 5.4 Compile-Time Macro Loops: `(:for ...)` & `(:repeat ...)`
Eliminates repetitive boilerplate for pages, grid cells, LED bars, or timeline dots. Expanded **once at parse/compile time** (0 runtime overhead, max nesting depth 6, max 512 iterations per loop).

**Numeric Range** (inclusive `start..end`, optional `step`):
```lisp
(:for i (0 4)
  (:target "#book-page-{{i}}"
    :attr "display"
    :expr "(if (= pageIdx {{i}}) 'inline' 'none')")
  (:target "#page-dot-{{i}}"
    (:attr "fill" "(if (= pageIdx {{i}}) '#1e293b' '#cbd5e1')")
    (:attr "r" "(if (= pageIdx {{i}}) 6 4)"))
)
```

**List Iteration & Template Arithmetic** (`{{var}}`, `{{var+N}}`, `{{var-N}}`, `{{var*N}}`):
```lisp
; Nested 2D grid (e.g. 3x4 brick matrix)
(:for r (0 2)
  (:for c (0 3)
    (:target "#cell-{{r}}-{{c}}"
      :attr "opacity"
      :expr "(if (>= activeCount (+ (* {{r}} 4) {{c+1}})) 1 0.15)")))

; String list iteration
(:for wire ("live" "neutral" "earth")
  (:target "#wire-{{wire}}"
    :attr "stroke-opacity"
    :expr "(if (= power 1) 1 0.25)"))
```
`:repeat` is an exact alias for `:for`.

### 5.5 3D Projection Bindings
Requires `(:camera :fov 520 :cx 400 :cy 250 :z-offset 320 :yaw 0 :pitch 0)`.
- `(:3d-node :target "#pt-1" :x "..." :y "..." :z "..." :scale-r "6")`
- `(:3d-line :target "#edge-1" :x1 "..." :y1 "..." :z1 "..." :x2 "..." :y2 "..." :z2 "...")`
- `(:3d-ring :target "#orbit-1" :rx "..." :ry "..." :rz "..." :tilt "...")`
- `(:3d-polygon :target "#face-1" :points "x1,y1,z1;x2,y2,z2;...")`

### 5.6 Shared Empty Primitive Shapes (`:shapes` & `data-primitive`)
Stamp reusable, empty/unfilled vector templates from `static/player/ast-primitives.js` (`card`, `pill`, `panel`, `planet`, `atom`, `beaker`, `flask`, `dial`, `hexagon`, `polygon`, `star`, `arrow`, `speech-bubble`, `grid-frame`, `button`, `shield`, `playing-card`, `coin`, `banknote`) once on mount before `:bindings` and `:gestures` attach:
```lisp
(:shapes (
  (:use-shape "playing-card" :id "card-0" :target "#hand-layer"
    :x 40 :y 336 :w 68 :h 96 :rx 7 :fill "#fffef8" :stroke "#cbd5e1"
    :rank "A" :suit "♠" :data-slot "0" :role "button" :tabindex 0 :cursor "pointer")
  (:use-shape "coin" :id "uk-50p" :target "#till-layer" :x 180 :y 90 :r 28 :sides 7 :value "50p")
  (:use-shape "banknote" :id "uk-10" :target "#till-layer" :x 240 :y 56 :w 136 :h 68 :currency "£" :value "10")
  (:for i (0 3)
    (:use-shape "button" :id "btn-{{i}}" :target "#btn-bar"
      :x {{i*90}} :y 420 :w 80 :h 32 :rx 8 :class "ctrl-btn" :data-slot "{{i}}" :role "button" :tabindex 0))
))
```
Equivalent SVG stage placeholders (`<g id="info-card" data-primitive="card" data-w="240" data-h="130" .../>`) are also hydrated automatically on mount, preserving any custom child elements authored inside the `<g>`. Deterministic sub-part IDs (`#<id>-body`, `#<id>-header`, `#<id>-label`, `#<id>-face`/`-back`/`-rank-tl`/`-suit-tl`/`-pip`, `#<id>-value`/`-rim`/`-band`/`-seal`, `#<id>-nucleus`, `#<id>-orbit-0..5`, `#<id>-ring`, etc.) can be bound directly in `:bindings`. Compiles losslessly into `.astb` via `OP_SCENE_EXT` (`"shapes"`). User-captured or synced reusable SVG templates in the local `assets_vault` can be stamped the same way using `"vault:<id>"` (see Section 11).

---

## 6. Direct Manipulation, Skills & Compound Gesture Pipelines

### 6.1 Reusable Skills (`:use-skill`, `:extends`) & Feature Switches (`:controls`)
All 27 built-in skills live declaratively in `static/player/player-gestures.ast` (auto-synced as the single source of truth into `site-gestures-profile.js` via `npm run sync:gestures`). Skills support parameterized `{{param}}` templates, multi-level `:extends` inheritance (for example `jigsaw-puzzle` extends `stage-drop-zone`), and lazy domain plugins (for example `interactive-map` loads `site-gestures-map.js` on demand via `ASTLazyLoader.ensureMapSkill()` with 0 KB cost for non-map cartridges):
```lisp
(:use-skill "storybook-reader" :pages 5)
(:use-skill "jigsaw-puzzle" :target ".piece" :zones ".slot" :match-attr "data-piece" :count-var "placed")

(:controls
  :arrow-step true   ; Left/Right arrows step slides
  :num-jump true     ; 1-9 jump to slides
  :scrub true        ; timeline scrubber enabled
  :space-play false  ; Space toggles play/pause
  :quiz-keys true    ; A/B/C/D answer checkpoints
  :whiteboard true   ; smartboard stylus ink layer (lazy-loaded)
  :xray true         ; data-pedagogical X-Ray inspector
  :audio true        ; procedural Web Audio sonification
  :param-hud true)   ; floating parameter readout
```

### 6.2 Gesture Primitives (`:gestures`)
- **`(:clickable :target ".selector" ...)`** — Pointer click/tap & Enter/Space keyboard activation (supports `:when` mode-gating and `:do`/`:seq` pipelines).
- **`(:holdable :target "#btn" :hold-var "throttle" :val 1 :release-val 0 :rate 2.5 ...)`** — Continuous press-and-hold (pointer + keyboard; automatically latches as tap-to-toggle in Motor-Assist mode).
- **`(:hoverable :target ".cell" :hover-var "hoverId" :action "..." :leave-action "...")`** — Pointer enter/leave hover state or declarative action triggers.
- **`(:on-context :target ".tile" ...)`** — Right-click / long-press secondary context action.
- **`(:draggable :target "#slider-knob" :var "x" :axis "x" :min 0 :max 100 ...)`** — Direct SVG pointer drag (`:axis "x" | "y" | "xy"`) with accessible keyboard slider / `GrabDragInteraction` (`Space`/`Enter` to grab, Arrow keys to nudge, `Escape` to roll back).
- **`(:rotatable :target "#dial" :var "angle" :cx 200 :cy 200 :min 0 :max 360)`** — Angular dial rotation around pivot.
- **`(:aimable :target "#nozzle" :cx 200 :cy 260 :angle-var "aimAngle" :dist-var "aimDist" :target-min -25 :target-max 25 :in-zone-var "aimInZone" :sweep-var "aimSweep" :sweep-rate 1.0 :stage-aim true)`** — Pivot aiming toward pointer with target-angle zone detection and cumulative sweep tracking (reusable via `(:use-skill "aim-target" ...)`).
- **`(:drop-zone :target ".draggable-item" :zones ".drop-target" :snap true :snap-radius 56 :return-on-miss true :bring-to-front true :lock-on-drop true :match-attr "data-match" :count-var "placed" :hover-zone-var "hoverZone" :drop-var "lastDrop" :zone-attr "data-zone" :miss-var "dropMisses" :drop-tone "success" :miss-tone "error")`** — Freeform SVG drag-and-drop onto target zones with proximity snap, optional match validation (`:match-attr`), piece locking (`:lock-on-drop`), placement counting (`:count-var`), return-on-miss, and `:action "reset-drop-zones"` reset (reusable via `(:use-skill "stage-drop-zone" ...)` and `(:use-skill "jigsaw-puzzle" ...)`).
- **`(:sequence :id "connect-pins" :from-target ".pin" :to-target ".pin" :from-var "fromPin" :to-var "toPin" :allow-same false :timeout-ms 3000 :cancel-on-miss true :progress-var "seqStep" (:do ...))`** — Ordered multi-step pointer/keyboard chains (`:steps (...)`) or compact 2-step source→destination connections with timeout expiry and `Escape` cancellation (`site-gestures-compound.js`).
- **`(:chord :id "fine-tune" :mod "shift" :target "#dial" :when "(> powerOn 0)" (:do ...))`** — Simultaneous modifier+click (`:mod "shift"|"ctrl"|"alt"` + `:target`), simultaneous keys (`:keys ("KeyA" "KeyB")`), or dual-touch hold+tap (`:hold-target "#safety" :tap-target "#fire" :armed-var "armed"`). Automatically lowers into single-tap sticky sequential steps when **Motor-Assist** is active.
- **`(:trackball :target "#stage-3d" :yaw-var "yaw" :pitch-var "pitch")`** — 3D camera orbit drag.
- **`(:key :code "ArrowRight" :when "(> powerOn 0)" ...)`** — Scoped keyboard shortcut.

### 6.3 Flat Declarative Gesture Attributes
`(:action "step-slide" | "goto-slide" | "seek" | "remediate" | "reset-drop-zones" | "spawn" | "despawn" | "grid-set" | "grid-toggle" | "grid-step" | "grid-clear" | "clip-play" | "clip-stop" | "clip-goto" | "map-*" | "<registered>")`, `:t`, `:rewind-to`, `:pool`, `:grid`, `:clip`, `:frame`, `:delta`, `:count`, `:from-attr`, `:attr`, `:set-var`, `:val`, `:val-expr`, `:toggle-var`, `:step-var`, `:min`, `:max`, `:clear-var`, `:reset-var`, `:reset-val`, `:tone`, `:tone-expr`, `:speak`, `:speak-var`, `:fallback-var`, `:speak-attr`, `:speak-rate-var`, `:speak-pitch`, `:when`, `:if`.
When `:attr "data-foo"` is set on a gesture, `_attr` is automatically bound inside Pure-Lisp `:when`, `:if`, `:val-expr`, and `:tone-expr` expressions (zero allocation).

### 6.4 Mode-Gating (`:when`) & Composable Action Pipelines (`:do`, `:seq`, `:if`)
Replace ad-hoc inline JS with mode-gated (`:when "<cond>"`) and arbitrarily nested, zero-JS declarative action pipelines inside `:clickable`, `:holdable`, `:key`, `:sequence`, or `:chord` gestures (100% pure in `strictSandbox`):
```lisp
(:gestures
  (:clickable :target ".word-tile" :attr "data-word" :when "(= locked 0)"
    (:do
      (:set-var "activeWord" :from-attr "data-word")
      (:if "(= phonicsMode 1)"
        (:do
          (:speak-attr "data-phonemes" :pitch 1.05)
          (:tone "523.25"))
        (:do
          (:speak-attr "data-word")
          (:step-var "wordsRead" :delta 1 :min 0 :max 50)
          (:tone "659.25")))))
)
```
Supported nested step forms:
- `(:do <step1> <step2> ...)` / `(:seq <step1> <step2> ...)` — Execute child steps in order.
- `(:if "<cond>" <then-step> [<else-step>])` — Branch using Pure-Lisp predicate (evaluated against live `vars`, `_attr`, and `t`).
- `(:set-var "name" :val 1)` / `(:set-var "name" :from-attr "data-val")` / `(:set-var "name" :val-expr "(+ x 1)")`
- `(:toggle-var "name")`
- `(:step-var "name" :delta 1 :min 0 :max 10)`
- `(:clear-var "name")` / `(:reset-var "name" :val 0)`
- `(:action "step-slide" :delta 1 :count 5)` / `(:action "goto-slide" :from-attr "data-page" :count 5)` / `(:action "reset-drop-zones")`
- `(:action "spawn" :pool "probes")` / `(:action "clip-play" :clip "flare")` / `(:action "grid-step" :grid "life")`
- `(:tone "523.25")` or `(:tone :expr "(if hit 880 330)")` — Procedural Web Audio ping (Hz).
- `(:speak "Well done!")` / `(:speak-var "activeWord" :fallback-var "pageText")` / `(:speak-attr "data-word")`

### 6.5 Hypervisor-Gated Site Directives & Host Gesture Policy
- **Site Directives**: Cartridges may invoke allowlisted host portal actions via `:action` (validated by `nanoSiteManager.ts`): `"navigate"` (`:route "/curriculum"`), `"load-cartridge"` (`:slug "fractions"`), `"toggle-bsl"`, `"toggle-sound"`, `"open-tutor"`, `"set-render-mode"`, `"site-directive"`. Cartridges can never escalate host privileges (e.g. `set_gesture_policy` is rejected).
- **Host Gesture Policy (`SET_GESTURE_POLICY`)**: Embedding hosts can enforce non-overridable policy presets (`standard`, `exam`, `readonly`, `motor-assist`) controlling `lockedControls` (e.g. locking `:xray`, `:whiteboard`, `:param-hud` off during exams), `maxActionsPerSec` rate limits, `allowedDirectiveActions`, `touchPadBoost` hit-target padding, and automatic Motor-Assist lowering for `:chord` and `:holdable`. Introspect active policy and capabilities via `GET_GESTURE_CAPABILITIES`.

---

## 7. Physics, Particles, State Machines & Instruments

### Physics (`:physics`)
Sub-stepped zero-GC rigid body & Hooke spring solver (`ast-physics.js`):
```lisp
(:physics :gravity 9.81 :substeps 4
  (:body :id "mass1" :target "#bob" :x 200 :y 120 :mass 1.0 :restitution 0.8)
  (:spring :a "anchor" :b "mass1" :k 18.0 :rest-length 90 :damping 0.15))
```

### Particle Emitters (`:emitters`)
Structure-of-Arrays (SoA) fixed-capacity particle pool:
```lisp
(:emitters
  (:emitter :id "gas" :target "#molecule-layer" :max 40 :rate 12
    :x 200 :y 200 :vx "(- (sin t) 0.5)" :vy "-2" :life 2.0 :radius 4 :color "#38bdf8")
  (:obstacles
    (:rect :x 50 :y 50 :w 300 :h 200 :bounce 0.95)))
```

### State Machines (`:state-machines`)
```lisp
(:state-machines
  (:machine :id "circuit" :var "phase" :initial "idle"
    (:state :name "idle"
      (:transition :to "charging" :when "(> voltage 1.5)"))
    (:state :name "charging"
      (:transition :to "full" :when "(>= charge 100)"))))
```

### Live Instruments (`:scope` & `:ledger`)
- **Oscilloscope**: `(:scope :target "#scope-path" :var "displacement" :samples 120 :min -100 :max 100)`
- **Ledger**: `(:ledger :target "#ledger-rows" :columns ("t" "V" "I"))`

### Flash-Harvested Native Arcade & Timeline Primitives (`ast-arcade-runtime.js`)
Strictly lazy-loaded on demand (`0 KB` added to initial SPA boot) and encoded losslessly in `.astb` via `OP_SCENE_EXT`.

1. **Zero-GC SoA Typed Entity Pools (`:entity-pool`)**:
   Pre-allocates `Float32Array` slots and pooled SVG `<use href="#sym-...">` nodes inside `:container`. Numeric spawn coords (`:spawn-x`, `:spawn-y`, `:spawn-vx`, `:spawn-vy`) accept literals, `:vars`/`:computed` names, or Pure-Lisp expressions.
   ```lisp
   (:entity-pool :id "sparks" :symbol "#sym-spark" :container "#spark-layer"
     :capacity 16 :initial-count 0 :auto-spawn-rate 0 :radius 8 :ttl 0.6 :drag 2.5
     :bounds "despawn" :bounds-rect "0 0 800 480"
     :spawn-x "tailX" :spawn-y "tailY" :spawn-vx "tailVx" :spawn-vy "tailVy"
     :spawn-jitter-vx 18 :spawn-jitter-vy 18)
   ```
   Bounds modes: `"despawn"` | `"bounce"` | `"clamp"` | `"wrap"`. Trigger manual spawns via `(:clickable :target "#btn" :action "spawn" :pool "sparks")`.

2. **Native Pool Collisions (`:collide`)**:
   Evaluates circle or AABB (`:shape "circle" | "aabb"`) hits between two pools (`:a "probes" :b "comets"`) or a pool and dynamic/static coordinates (`:b-x "carX" :b-y "carY" :b-r 22`):
   ```lisp
   (:collide :a "probes" :b-x 400 :b-y 240 :b-r 34 :shape "circle"
     :despawn-a true :inc-var "score" :delta 1 :spawn-pool "sparks"
     :sound "880" :clip-play "flare-loop")
   ```

3. **2D Tilemap & Cellular Automata Grids (`:grid`)**:
   Flat `Uint8Array` grid rendered into pooled SVG cells with optional built-in automata rules (`:rule "none" | "life" | "brians-brain" | "fall-sand"`):
   ```lisp
   (:grid :id "board" :container "#grid-layer" :cols 16 :rows 12 :cell-size 24
     :x 80 :y 60 :rule "life" :fps 6 :autoplay false
     :palette ("#0f172a" "#38bdf8" "#f59e0b"))
   ```

4. **Independent Symbol Timelines (`:clip-timeline`)**:
   Flash MovieClip-style self-clocked animations running independently of main timeline `t`:
   - `:mode "visibility"` — cycles `display` across child element IDs (`:frames ("#f0" "#f1" "#f2")`)
   - `:mode "href"` — cycles `<use href="...">` symbols across `<defs>` IDs
   - `:mode "morph"` — smoothly interpolates SVG `<path d="...">` strings across keyframes
   ```lisp
   (:clip-timeline :id "flame" :target "#boost-flame" :mode "morph" :fps 12 :loop true :autoplay true
     :frames ("M -18 -5 L -36 0 L -18 5 Z" "M -18 -6 L -48 0 L -18 6 Z"))
   ```

---

## 8. Narrative, Checkpoints & Quests

### Keyframes & Subtitles
```lisp
(:keyframes
  (:keyframe :at 0.0 :label "Introduction")
  (:keyframe :at 0.5 :label "Reaction Peak"))
(:subtitles
  (:cue :start 0.0 :end 0.4 :text "Heat increases particle kinetic energy."))
```

### Formative Checkpoints, Remediation Loops & Mastery Summary (`:interactive`)
Optional module-level assessment header slots on `(:interactive ...)`: `:pass-mark <0..100>` (default `80`), `:summary true|false` (renders an end-of-module mastery summary card with topic breakdown, SCORM sync, `ASSESSMENT_COMPLETED` `postMessage`, and one-click "Review Missed" loops), and `:require-all true|false`.
Optional per-checkpoint slots: `:topic "<label>"`, `:rewind-to <0..1>` (alias `:remediate-to`, rewinds timeline & resets checkpoint on miss), `:required true|false`, `:auto-rewind true|false`, and `:timeout <seconds>` (timed decision/practical task).
```lisp
(:interactive :pass-mark 80 :summary true (
  (:checkpoint :t 0.50
    :topic "Neutral pH"
    :rewind-to 0.20
    :prompt "Which pH value is neutral?"
    :options ("pH 2" "pH 7" "pH 12")
    :answer 1
    :explanation "Pure water has an equal concentration of H+ and OH- ions (pH 7).")
  ; Sandbox mastery checkpoint using a Pure-Lisp pass predicate + optional timer:
  (:checkpoint :t 1.00
    :topic "Torque Equilibrium"
    :rewind-to 0.60
    :timeout 30
    :prompt "Balance the beam by setting torque to 0 N·m."
    :pass-expr "(< (abs netTorque) 0.2)"
    :hold-duration 1.2
    :explanation "Equal clockwise and anticlockwise moments bring net torque to zero.")))
```

### Quests (`:quests`)
```lisp
(:quests
  (:missions
    (:mission :id "m1" :title "Neutralise the Acid" :goal-expr "(and (>= ph 6.8) (<= ph 7.2))")))
```

---

## 9. Complete Compact Nested Example

A 5-page interactive phonics storybook using `:use-skill`, `:for`, grouped `:target`, `:when`, `:seq`, `:if`, `(let ...)`, and `(nth ...)` — ~35 lines instead of 150+:

```lisp
(:scene
  :id "reader-demo"
  :title "Pat Sat"
  :type "Slide"
  :stage "reader-demo.svg"
  :duration 5.0

  (:use-skill "storybook-reader" :pages 5)

  (:vars
    (:var :name "page" :initial 0 :min 0 :max 4)
    (:var :name "phonicsMode" :initial 1 :min 0 :max 1)
    (:var :name "activeWord" :initial "")
    (:var :name "wordsRead" :initial 0 :min 0 :max 50))

  (:computed
    (:var :name "pageIdx" :expr "(clamp (round page) 0 4)")
    (:var :name "pageText" :expr "(nth pageIdx 'Pat sat.' 'Pat had a cat.' 'The cat sat.' 'Pat taps the cat.' 'The end.')"))

  (:bindings
    ; Compile-time loop generates all 5 page visibility & indicator bindings
    (:for i (0 4)
      (:target "#book-page-{{i}}"
        :attr "display"
        :expr "(if (= pageIdx {{i}}) 'inline' 'none')")
      (:target "#page-dot-{{i}}"
        (:attr "fill" "(if (= pageIdx {{i}}) '#1e293b' '#cbd5e1')")
        (:attr "r" "(if (= pageIdx {{i}}) 6 4)")))

    ; Grouped multi-attr + lexical (let ...) readout
    (:target "#book-page-num"
      (:text "(let ((n (+ pageIdx 1))) (concat 'Page ' n ' of 5'))"))

    ; Guarded binding: skips DOM writes unless a word is selected
    (:when "(!= activeWord '')"
      (:target "#active-word-pill"
        (:attr "display" "'inline'")
        (:text "activeWord"))))

  (:gestures
    (:clickable :target ".word-tile"
      (:seq
        (:set-var "activeWord" :from-attr "data-word")
        (:step-var "wordsRead" :delta 1 :min 0 :max 50)
        (:if "(= phonicsMode 1)"
          (:seq (:speak-attr "data-phonemes") (:tone "523.25"))
          (:seq (:speak-attr "data-word") (:tone "659.25"))))))
)
```

---

## 10. External & Federated Cartridge Repositories (Zero Engine Duplication)

Cartridges authored outside this repository (for example in a dedicated GitHub Pages repo) do **not** need a copy of the player engine. Host only your `.svg` + `.ast` (or compiled `.astb` / single-file `.ast.svg`) alongside a minimal `manifest.json`:

```json
{
  "version": "1.0.0",
  "scenes": [
    {
      "id": "seed-frame-starter",
      "title": "Bespoke Frame & Mount Visualiser",
      "stage": "CUSTOM STUDIO",
      "type": "Sim",
      "svgFile": "./seed-frame-starter.svg",
      "astFile": "./seed-frame-starter.ast",
      "astbFile": "./seed-frame-starter.astb"
    }
  ]
}
```

Load on demand from any hosted instance of the Lumina AST Player:
- **Drop-in Web Component SDK (zero iframe boilerplate)**:
  ```html
  <script src="https://<player-host>/player/ast-embed.js" defer></script>
  <ast-player
    src="https://<user>.github.io/<repo>/seed-frame-starter.astb"
    embed="1"
    theme="light"
    bg="transparent"
    aspect="5/3">
  </ast-player>
  ```
- **Chromeless single cartridge `<iframe>`**: `player/index.html?src=https://<user>.github.io/<repo>/seed-frame-starter.astb&embed=1&theme=light` (supports `.ast`, `.astb`, `.ast.svg`, and automatically fetches the sibling `.svg` next to `.ast`/`.astb`).
- **Federated catalog**: `player/index.html?manifest=https://<user>.github.io/<repo>/manifest.json&embed=1`

### Embed Query Parameters, Sandboxing, Accessibility & W3C WebMCP
- **Chromeless & Appearance**: `?embed=1` (or `?chromeless=1` / `?chrome=0`) strips all header/footer/toolbar chrome down to the pure SVG stage; add `&bg=transparent`, `&theme=light|dark`, `&controls=0|1`, `&autoplay=1`.
- **Untrusted Cartridge Sandboxing (`strictSandbox`)**: Automatically enforced for `?embed=1`, `?sandbox=1`, external HTTPS `?src=`, `?manifest=`, and URL payloads — blocks legacy `new Function` gesture fallbacks, rejects `javascript:` and cross-origin non-HTTPS URLs, strips dangerous SVG tags/attributes via `ASTSharedRenderBoundary`, and reports line/column `.ast` syntax errors via `validateAstSyntax()`.
- **Accessibility & Mobile Input**: Honors OS `prefers-reduced-motion: reduce` (and `?reduced-motion=1`), auto-wires `role="button"`, `tabindex="0"`, and `Enter`/`Space` on interactive SVG controls, and auto-displays a multi-touch D-pad/action overlay (`#swf-touch-pad`, overridable via `?touchpad=1|0`) for keyboard-driven SWF/arcade cartridges on touch devices.
- **W3C WebMCP (`navigator.modelContext`)**: Both the main `/player` portal (8 tools including site manifest/surface controls) and standalone `/player/index.html` embeds (4 additive tools: `ast_read_state`, `ast_set_var`, `ast_dispatch_action`, `ast_load_cartridge`) register structured JSON-Schema tools on `navigator.modelContext` so browser AI agents can inspect, clamp-safely mutate `:vars`, highlight SVG elements, or load HTTPS cartridges directly.

---

## 11. Unified IndexedDB Asset Vault (`vault:` URIs) & P2P Binary Sync

Lumina ingests media on its own terms and lets cartridges reuse lifted or authored assets across scenes without duplicating markup or audio:

- **IndexedDB v9 `assets_vault` (`EdgeLearningEngineDB`, `src/services/dbStore.ts` + `static/player/ast-local-store.js`)**: Content-addressed (FIPS 180-4 SHA-256) local store for reusable `shape`, `audio`, `skill`, and `defs` assets alongside `cartridges_vault`.
- **On-Demand `vault:<id>` Resolution**:
  - **Shapes**: `(:use-shape "vault:my-badge" :id "badge-0" :target "#layer")` or SVG `data-primitive="vault:my-badge"` — sanitized (zero `innerHTML`, stripped `<script>`/`on*`/`javascript:`) and registered with `ASTShapePrimitives` before mount.
  - **Procedural Audio**: `:tone "vault:organ-fanfare"` or `ASTAudioSynth.playSpec("vault:organ-fanfare")` — resolves stored `patch:` / `melody:` specs synchronously on playback.
  - **Reusable Skills**: `(:use-skill "vault:custom-drill")` — hydrates declarative S-expression skill definitions into the Gesture VM before control attachment.
  - **Shared SVG `<defs>`**: Vault `<defs>` snippets referenced by a cartridge are safely injected via `createElementNS` (`data-vault-def="<id>"`) prior to primitive hydration.
- **Portable Bundles & P2P Classroom Sync (`ast-webrtc-bus.js`)**: `ASTLocalStore.exportVaultBundleForScene()` / `importVaultBundle()` package a scene with all referenced `vault:` dependencies, while WebRTC DataChannel binary opcodes (`0x0A ASSET_MANIFEST`, `0x0B ASSET_REQUEST`, `0x0C ASSET_CHUNK` with 16 KiB slices & explicit `Uint32` byte offsets, `0x0D ASSET_ACK`) synchronize cartridges and vault assets peer-to-peer with SHA-256 integrity checks and canonical content-hash deduplication.
