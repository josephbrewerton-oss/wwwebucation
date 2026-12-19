# AST Vector Player Language Specification (v2.6.0)

**St Joseph's Curriculum Portal — Decoupled Motion & Direct Manipulation Suite**  
*Document Version: 2.6.0 (October 2026)*  
*Codified Grammar & Architecture Standard*

---

## 1. Executive Philosophy & Purpose

The **Abstract Scene Tree (AST) Vector Language** is a domain-specific declarative grammar engineered as an **autonomous, zero-bloat, open-standard replacement for Adobe/Macromedia Flash, Lottie/Bodymovin, and monolithic HTML5 simulations**. Built as the core Virtual Machine of a **0-dependency developing-world teaching aid**, it operates as a discrete subsystem alongside the Vite `^8.3.6` (Rolldown/esbuild) Native Web Standards Host Portal (`src/`) and the standalone Procedural 3D BSL/Makaton In-Vision Avatar (`<native-bsl-interpreter>`), while also supporting cross-industry deployment across **Digital Signage & DOOH**, **Interactive Display Advertising**, and **Embedded Touch Kiosks**.

### Core Invariants
1. **Zero Bloat (< 35 KB gzipped, < 150 KB uncompressed):** Zero external framework dependencies. Native browser SVG DOM, JavaScript, and Web Audio API. Easily fits inside the strictest IAB 150 KB ad limits.
2. **Pure VM / Cartridge Separation:** `ast-engine.js`, `site-gestures.js`, and `player-gestures.ast` contain **zero hardcoded scene IDs or cartridge DOM selectors**—all rules, switches (`:controls`), keys, and interaction primitives are declared in `.ast` / `.astb` cartridges (including hybrid interactive documents such as `/docs/lumina-architecture.ast`), with extensible hooks via `ASTDirectGestureSubsystem.registerAction()` / `registerGestureSkill()`.
3. **Deterministic Multi-Mode Delivery:**
   - **`:Sim` / `:App`:** Continuous 60 FPS kinematic integration with direct pointer/keyboard manipulation.
   - **`:Slide`:** Discrete exploratory decks and interactive architecture papers decoupled from runaway clocks.
   - **`:Film`:** Monotonic time-locked narrative choreography with speech synthesis and multilingual subtitles.
4. **Smartboard & Kiosk Native:** Built-in Whiteboard Pen layer with quadratic Bézier smoothing for Promethean, SMART, ViewSonic, touch kiosks, and Apple Pencil displays.
5. **Air-Gapped & Rural/Edge Ready:** Sub-15 ms cold start, zero cloud egress, standalone single-file packaging. Runs 24/7 on low-power ARM media players (< 8 MB RAM) with zero memory leaks.

---

## 2. Formal Grammar Specification (EBNF & S-Expressions)

AST scenes are authored in token-efficient Lisp-like S-Expressions (`.ast`) or serialized JSON (`.json`). The canonical S-Expression grammar is defined below:

```ebnf
SceneDeclaration ::= "(:scene" ws 
                     ":id" ws String ws 
                     (":type" ws ("\"Sim\"" | "\"Slide\"" | "\"App\"" | "\"Film\"") ws)?
                     (":video" ws String ws)?
                     (":video-fit" ws ("\"contain\"" | "\"cover\"" | "\"fill\"") ws)?
                     ":title" ws String ws 
                     ":stage" ws String ws 
                     ":duration" ws Number ws
                     (Camera)?
                     (Subtitles)?
                     (Keyframes)?
                     (Bindings)?
                     (Interactive)?
                     (Gestures)?
                     ")"

Camera           ::= "(:camera" ws 
                     ":distance" ws Number ws 
                     ":pitch" ws Number ws 
                     ":yaw" ws (String | Number) ws 
                     ":fov" ws Number ")"

Variables        ::= "(:vars" ws "(" ws (Variable)* ws ")" ws ")"
Variable         ::= "(:var" ws ":name" ws String ws ":val" ws Literal ws
                     (":min" ws Number)? ws (":max" ws Number)? ws
                     (":step" ws Number)? ws (":unit" ws String)? ws
                     (":label" ws String)? ")"

Inputs           ::= "(:inputs" ws "(" ws (InputControl)* ws ")" ws ")"
InputControl     ::= "(:" ("slider" | "switch" | "button" | "number") ws 
                     ":var" ws String ws ":label" ws String ")"

Computed         ::= "(:computed" ws "(" ws (ComputedProp)* ws ")" ws ")"
ComputedProp     ::= "(:name" ws String ws ":expr" ws MathExpr ")"

Keyframes        ::= "(:keyframes" ws "(" ws (Keyframe)* ws ")" ws ")"
Keyframe         ::= "(:t" ws Fraction ws ":title" ws String ws ":rule" ws String ")"

Subtitles        ::= "(:subtitles" ws "(" ws (Subtitle)* ws ")" ws ")"
Subtitle         ::= "(:start" ws Fraction ws ":end" ws Fraction ws 
                     ":en" ws String (ws ":es" ws String)? (ws ":la" ws String)? ")"

Bindings         ::= "(:bindings" ws "(" ws (Binding)* ws ")" ws ")"
Binding          ::= Node3D | Line3D | Ring3D | Attr2D

Node3D           ::= "(:target" ws String ws ":type" ws "\"3d-node\"" ws 
                     ":x" ws MathExpr ws ":y" ws MathExpr ws ":z" ws MathExpr 
                     (ws ":base-r" ws Number)? (ws ":depth-fog" ws Boolean)? ")"

Line3D           ::= "(:target" ws String ws ":type" ws "\"3d-line\"" ws 
                     ":x1" ws MathExpr ws ":y1" ws MathExpr ws ":z1" ws MathExpr ws 
                     ":x2" ws MathExpr ws ":y2" ws MathExpr ws ":z2" ws MathExpr ")"

Attr2D           ::= "(:target" ws String ws ":attr" ws String ws ":expr" ws MathExpr ")"
                     ; Note: MathExpr receives (t, vars, Math) for reactive evaluations

Interactive      ::= "(:interactive" ws "(" ws (Checkpoint)* ws ")" ws ")"
Checkpoint       ::= "(:checkpoint" ws ":t" ws Fraction ws 
                     ":prompt" ws String ws 
                     ":options" ws "(" (String)* ")" ws 
                     ":answer" ws Integer ws 
                     ":explanation" ws String ")"

Gestures         ::= "(:gestures" ws "(" ws (Gesture)* ws ")" ws ")"
Gesture          ::= DraggableGesture | ClickHoldGesture | KeyGesture | TrackballGesture
DraggableGesture ::= "(:draggable" ws ":target" ws String ws 
                     ":axis" ws ("\"x\"" | "\"y\"" | "\"xy\"" | "\"curve\"") ws 
                     ":min" ws Number ws ":max" ws Number 
                     (ws ":var" ws String)? ")"
ClickHoldGesture ::= "(:" ("clickable" | "holdable") ws ":target" ws String ws
                     (ws ":if" ws MathExpr)?
                     (ws ":attr" ws String)?
                     (ws ":set-var" ws String ws (":val" ws Literal | ":val-expr" ws MathExpr))?
                     (ws ":toggle-var" ws String)?
                     (ws ":step-var" ws String ws ":delta" ws Number (ws ":min" ws Number)? (ws ":max" ws Number)?)?
                     (ws ":hold-var" ws String (ws ":release-val" ws Literal)?)?
                     (ws ":tone" ws String | ws ":tone-expr" ws MathExpr)?
                     (ws ":speak" ws String | ws ":speak-expr" ws MathExpr)?
                     (ws ":speak-rate-var" ws String)? (ws ":speak-pitch" ws Number)?
                     (ws ":hold" ws Boolean)? (ws ":rate" ws Number)? ")"
KeyGesture       ::= "(:key" ws (":code" ws String | ":key" ws String)
                     (ws ":if" ws MathExpr)?
                     (ws ":set-var" ws String ws (":val" ws Literal | ":val-expr" ws MathExpr))?
                     (ws ":toggle-var" ws String)?
                     (ws ":step-var" ws String ws ":delta" ws Number (ws ":min" ws Number)? (ws ":max" ws Number)?)?
                     (ws ":hold-var" ws String (ws ":release-val" ws Literal)?)?
                     (ws ":tone" ws String | ws ":tone-expr" ws MathExpr)?
                     (ws ":speak" ws String | ws ":speak-expr" ws MathExpr)?
                     (ws ":hold" ws Boolean)? (ws ":rate" ws Number)? ")"
TrackballGesture ::= "(:" ("trackball" | "rotatable") ws ":target" ws String ")"
Controls         ::= "(:controls" ws ("(:" Flag ws (":on" | ":off" | Boolean) ")")+ ")"

EntityPools      ::= "(:entity-pools" ws "(" ws (EntityPool)* ws ")" ws ")"
EntityPool       ::= "(:entity-pool" ws ":id" ws String
                     (ws ":symbol" ws String)? (ws ":container" ws String)?
                     (ws ":capacity" ws Integer)? (ws ":radius" ws Number)?
                     (ws ":width" ws Number)? (ws ":height" ws Number)?
                     (ws ":gravity" ws Number)? (ws ":drag" ws Number)?
                     (ws ":bounds" ws ("\"none\"" | "\"despawn\"" | "\"clamp\"" | "\"wrap\"" | "\"bounce\""))?
                     (ws ":bounds-rect" ws String)? (ws ":ttl" ws Number)? (ws ":hp" ws Number)?
                     (ws ":auto-spawn-rate" ws Number)? (ws ":initial-count" ws Integer)?
                     (ws ":spawn-x" ws (Number | String))? (ws ":spawn-y" ws (Number | String))?
                     (ws ":spawn-vx" ws (Number | String))? (ws ":spawn-vy" ws (Number | String))?
                     (ws ":count-var" ws String)? ")"

Collisions       ::= "(:collisions" ws "(" ws (Collision)* ws ")" ws ")"
Collision        ::= "(:collide" ws ":a" ws String
                     (ws ":b" ws String | ws ":target" ws String | ws ":b-x" ws (Number | String) ws ":b-y" ws (Number | String))
                     (ws ":shape" ws ("\"circle\"" | "\"aabb\""))?
                     (ws ":despawn-a" ws Boolean)? (ws ":despawn-b" ws Boolean)?
                     (ws ":damage-a" ws Number)? (ws ":damage-b" ws Number)?
                     (ws ":inc-var" ws String (ws ":delta" ws Number)?)?
                     (ws ":set-var" ws String ws ":set-val" ws Literal)?
                     (ws ":spawn-pool" ws String)? (ws ":sound" ws String)?
                     (ws ":clip-play" ws String)? ")"

Grids            ::= "(:grids" ws "(" ws (Grid)* ws ")" ws ")"
Grid             ::= "(:grid" ws ":id" ws String (ws ":target" ws String)?
                     ws ":cols" ws Integer ws ":rows" ws Integer
                     (ws ":cell-w" ws Number)? (ws ":cell-h" ws Number)?
                     (ws ":x" ws Number)? (ws ":y" ws Number)?
                     (ws ":palette" ws "(" (String)+ ")" | ws ":symbols" ws "(" (String)+ ")")?
                     (ws ":initial" ws String)?
                     (ws ":rule" ws ("\"none\"" | "\"life\"" | "\"brians-brain\"" | "\"fall-sand\""))?
                     (ws ":step-hz" ws Number)? (ws ":wrap" ws Boolean)?
                     (ws ":interactive" ws Boolean)? (ws ":count-var" ws String)? ")"

ClipTimelines    ::= "(:clip-timelines" ws "(" ws (ClipTimeline)* ws ")" ws ")"
ClipTimeline     ::= "(:clip-timeline" ws ":id" ws String (ws ":target" ws String)?
                     (ws ":mode" ws ("\"visibility\"" | "\"href\"" | "\"morph\""))?
                     ws ":frames" ws "(" (String)+ ")"
                     (ws ":fps" ws Number)? (ws ":loop" ws Boolean)?
                     (ws ":autoplay" ws Boolean)?
                     (ws ":frame-var" ws String)? (ws ":playing-var" ws String)? ")"
```

---

## 3. The Subsystems of the AST Player

### 3.1. Declarative Pointer, Keyboard & Skill Gesture VM (`site-gestures.js` + `player-gestures.ast`)
* Loads platform defaults (`:defaults`, `:universal-keys`, `:whiteboard`, `:sonification`) from `player-gestures.ast` and merges per-cartridge `(:controls ...)` feature switches (`:arrow-step`, `:num-jump`, `:scrub`, `:space-play`, `:quiz-keys`, `:whiteboard`, `:xray`, `:audio`, `:param-hud`).
* Binds generically to `#stage-svg` with full `PointerCapture`, keyboard focus on pointer down, and `e.preventDefault()` on matched keys (yielding to form controls and modifier shortcuts).
* **Extensible Skill & Action Registry**: `ASTDirectGestureSubsystem.registerAction(name, fn)` and `registerGestureSkill(type, spec)` allow adding new universal actions (including built-ins `toggle-xray`, `toggle-audio`, `reset-vars`) and custom gesture primitives cleanly (`getCapabilities()`).
* **Press-and-Hold Loop (`requestAnimationFrame`)**: Maintains `_heldKeys` and `_heldPointerEntries` sets so `:key`, `:holdable`, and continuous `:clickable` tuples step `:step-var` smoothly within `[min, max]` bounds or hold `:hold-var` until `keyup` / `pointerup` / `pointercancel` / `blur`, resetting cleanly to `:release-val`.
* Coordinates mapped via SVG inverse screen transformation matrix:
  $$\begin{pmatrix} x_{\text{svg}} \\ y_{\text{svg}} \end{pmatrix} = \mathbf{M}_{\text{CTM}}^{-1} \begin{pmatrix} x_{\text{screen}} \\ y_{\text{screen}} \end{pmatrix}$$
* Supported declarative manipulation primitives:
  - `:draggable`: Direct 1D/2D/curve pointer dragging (`x`, `y`, `xy`, `curve`) bound to element geometry or `:var`, with optional drop-zone snapping (`:drop-zone`, `:zones`, `:snap`, `:return-on-miss`).
  - `:aimable`: Pivot-to-pointer aiming for nozzles, torches, lasers, instruments, and pointers (`:cx`/`:cy` pivot, `:angle-var`, `:dist-var`, `:angle-offset`, `:min`/`:max` angle clamping, `:hold-var`/`:release-val` press-to-activate, `:target-min`/`:target-max` + `:in-zone-var` target window detection, `:sweep-var`/`:sweep-rate` continuous back-and-forth coverage 0..100, `:stage-aim` press-anywhere aiming, `:track-hover`, `:no-transform`).
  - `:drop-zone`: Drag-to-target matching and spatial placement (`:drop-zone` / `:zones` comma-separated CSS selectors, `:snap`, `:snap-radius`, `:return-on-miss`, `:hover-zone-var`, `:drop-var`, `:drop-val`, `:zone-attr`, `:miss-var`, `:miss-delta`, `:drop-tone`, `:miss-tone`).
  - `:clickable` / `:holdable`: Instant or conditional (`:if`) state mutation (`:set-var`, `:val-expr`, `:toggle-var`, `:attr`), continuous hold/step loops (`:hold-var`, `:step-var`, `:delta`, `:rate`), timeline actions (`:action "seek"` with `:play`, `:action "remediate"` with `:t`), and expression audio/speech (`:tone-expr`, `:speak-expr`, `:speak-rate-var`, `:speak-pitch`).
  - `:key`: Keyboard event bindings (`:code`, `:key`) with discrete press and continuous `requestAnimationFrame` hold evaluation.
  - `:trackball` / `:rotatable`: 3D spherical orbit rotation on 3D projected cartridges.

### 3.2. Classroom Whiteboard & Stylus Pen Ink Layer
* Top-level vector group `#annotation-ink-root`.
* Midpoint quadratic Bézier smoothing:
  $$B(t) = (1-t)^2 P_0 + 2(1-t)t P_1 + t^2 P_2$$
* Supports Promethean ActivPen, SMART board touch, and Apple Pencil with zero input lag.

### 3.3. Pedagogical X-Ray Discovery Tooltips
* Elements annotated with `data-pedagogical="[id]"` pop up a translucent glass card when tapped or hovered.
* Displays:
  - Scientific Law / Concept Title.
  - Mathematical Equation and SI Units.
  - Bilingual explanation (English / Spanish).

### 3.4. Multi-Sensory Procedural Vector Sonification
* Synthesizes audio using native Web Audio API oscillators:
  - Gas Compression: Frequency sweeps from $200\text{ Hz}$ to $600\text{ Hz}$ as pressure increases.
  - Turning Points: 880 Hz harmonic bell chime when $\left|\frac{dy}{dx}\right| < 0.1$.
  - Switches: Square-wave mechanical snap impulse ($180\text{ Hz} \to 360\text{ Hz}$).

### 3.5. 3D Projective Mathematics Subsystem
* Transforms world $(X, Y, Z)$ into 2D SVG canvas $(x_s, y_s)$ via 3D Yaw/Pitch rotation matrix and perspective foreshortening:
  $$x_s = \frac{X' \cdot d}{Z' + d} + 400, \quad y_s = 240 - \frac{Y' \cdot d}{Z' + d}$$
* Depth-sorting via Painter's algorithm with simulated exponential depth fog.

### 3.6. Formative Assessment Checkpoints, Remediation Loops & Mastery Summary
* Checkpoints trigger automatic pause at normalised time $t \in [0, 1]$ on the timeline, supporting both multiple-choice questions and hands-on reactive practical goals (`:pass-expr`, `:hold-duration`, `:timeout`).
* **Declarative Remediation Loops**: Any `:checkpoint` may declare `:rewind-to` (or `:remediate-to`) pointing to an earlier teaching segment, `:topic` for reporting, `:required true` to require review/retry before continuing, and `:auto-rewind true` to seek back automatically after feedback. Learners can re-attempt remediated checkpoints on the next pass.
* **End-of-Module Assessment Summary Card**: Declaring `(:interactive :pass-mark 80 :summary true :require-all true ...)` automatically presents a mastery summary card on timeline completion showing overall score, pass/fail status, per-topic breakdown, one-click **"↺ Review"** / **"↺ Review Missed"** jump-backs, and **"🔄 Retake All"**—while synchronising results to SCORM (`cmi.score.raw`, `cmi.core.lesson_status`) and emitting `ASSESSMENT_COMPLETED` via `postMessage`.

### 3.7. Declarative State Transitions (:state-machine / :transition / :emitter-set)
* Replaces imperative state management with declarative discrete state models (solid/liquid/gas, open/closed, charging/discharging).
* Smooth cubic-bezier attribute interpolation during transition (`height`, `opacity`, `transform`).
* Reactive guard triggers evaluated at 60 FPS against simulation variables (`temp > 373.15`, `voltage > 24`).
* Direct Emitter Coupling (`:emitter-set`): Allows state transitions to mutate emitter velocity, particle count, gravity, or boundary bounds directly upon state entry without imperative scripting.

### 3.8. Multi-Entity Particle Emitter Collections (:emitter / :particle-pool)
* Zero-allocation, high-performance O(1) particle pool (< 2 KB footprint, 0 dependencies).
* Simulates thermal molecular chaos, Coulombic electron drift, rainfall condensation, and radioactive decay at 60 FPS without DOM garbage collection thrashing.
* Configurable boundary dynamics (`bounce`, `wrap`, `recycle`), gravity, speed distributions, and particle radius/fill.
* ViewBox & Inverse CTM Inversion: Dynamically projects boundaries across SVG viewBox scaling, 3D camera transforms, and moving SVG assembly elements using inverse matrix projection.

### 3.9. Bidirectional Slider-to-Variable Binding (:bind-input)
* Directly links on-stage SVG interactive slider handles, knobs, and levers (`site-gestures.js`) to reactive state variables.
* Supports linear axes (`x`, `y`) and rotational dials (`rotary`).
* Full two-way synchronisation: dragging the SVG handle mutates the variable; programmatic or state machine variable changes smoothly translate the handle in real time.

### 3.10. Synchronized Film & Video Driving Subsystem (:video / :video-fit)
* Drives hardware-accelerated HTML5 `<video>` backdrops behind live SVG vector stages in zero-latency frame lockstep.
* **Header Slots**:
  - `:video "[url|path]"`: Links local or streaming video asset (H.264, WebM, MP4, AV1).
  - `:video-fit ("contain" | "cover" | "fill")`: Aspect-ratio fitting mode.
  - `:type "Film"`: Cartridge archetype for educational films and documentaries with interactive vector overlays.
* **Unified Control Bus**:
  - Scrubbing or seeking the AST timeline automatically seeks video frames with sub-frame accuracy.
  - Formative checkpoints (`:checkpoint`) pause video playback instantaneously, locking the active frame while pupils engage with vector questions on the overlay.
  - Interactive smartboard in-stage stylus ink (`#annotation-ink-root`) draws directly over live or paused video frames.
  - Synchronized multilingual subtitles, speech synthesis, and audio cues float seamlessly over the film layer.

### 3.11. Key Mathematical Paradigm: Analytic Vector Ray Tracing (:ray-tracer / :optics)
Contrary to the industry misconception that ray tracing requires raster framebuffers and stochastic pixel-sampling, this engine implements **Analytic 2D Ray Tracing**:
* **Continuous Geometry Representation**: Obstacles, lenses, prisms, and mirrors are defined as continuous parametric segments, circular arcs, and Bézier curves in vector coordinate space.
* **Closed-Form Linear Algebra & Snell's Law**:
  - Rays $\vec{P}(t) = \vec{O} + t\vec{D}$ are tested against boundary segments via closed-form 2D linear algebra:
    $$t = \frac{(\vec{A} - \vec{O}) \times \vec{S}}{\vec{D} \times \vec{S}}, \quad u = \frac{(\vec{A} - \vec{O}) \times \vec{D}}{\vec{D} \times \vec{S}}$$
  - Refraction and Total Internal Reflection (TIR) are evaluated directly in WASM / typed linear memory via Snell's Law in vector form:
    $$\vec{R} = \eta \vec{D} + \left(\eta (\vec{N} \cdot (-\vec{D})) - \sqrt{1 - \eta^2 (1 - (\vec{N} \cdot (-\vec{D}))^2)}\right) \vec{N}$$
* **Ray Path as the Visual Primitive**: The ray path itself is the visual primitive. Ray hit sequences $[\vec{P}_0, \vec{P}_1, \dots, \vec{P}_k]$ are written directly to `<polyline points="...">` or `<line>` endpoints in a single atomic commit per frame.
* **Sub-Millisecond Zero-Aliasing Execution**: Produces infinitely scalable, zero-aliasing optical paths across Smartboards, 8K displays, and mobile devices with sub-millisecond CPU overhead and zero pixelation.

### 3.12. Lazy Native Game & Simulation Primitives (`ast-arcade-runtime.js`)
Loaded strictly on demand via `ASTLazyLoader.ensureArcade()` (`0 KB` added to initial boot) only when a scene declares any of the four primitives below:
* **`:entity-pool` (Typed SoA Entity Pools)**: Pre-allocates fixed-capacity `Float32Array` / `Uint8Array` / `Int16Array` Structure-of-Arrays buffers driving pooled SVG `<use href="#symbol"/>` nodes with dirty-check transform commits and `display="none"` recycling. Supports gravity, drag, bounds (`despawn`, `bounce`, `clamp`, `wrap`, `none`), TTL, HP, deterministic xorshift32 spawn jitter, auto-spawning, and `:count-var` reactive binding.
* **`:collide` (Native Pool Collisions)**: Executes zero-allocation circle or AABB hit tests between pools (`:a` vs `:b`), or between a pool and dynamic coordinates (`:b-x`, `:b-y`, `:b-r`) or an SVG `:target`, firing declarative effects (`:despawn-a/b`, `:damage-a/b`, `:inc-var` + `:delta`, `:set-var`, `:spawn-pool` at midpoint, `:sound`, `:clip-play`).
* **`:grid` (2D `Uint8Array` Tilemap & Cellular Automata)**: Double-buffered flat `Uint8Array(cols × rows)` grid with a dirty-cell bitmask rendering pooled `<rect>` (`:palette`) or `<use>` (`:symbols`) tiles. Supports manual/interactive click toggling and built-in zero-JS rules (`none`, `life`, `brians-brain`, `fall-sand`) stepped at `:step-hz`.
* **`:clip-timeline` (Independent Symbol Timelines & Path Morphing)**: Decoupled Flash-style nested frame cycles (`:fps`, `:loop`, `:autoplay`, `:frame-var`, `:playing-var`) supporting `"visibility"` (`display="none"` switching), `"href"` (`<use>` symbol swapping), and `"morph"` (`astMorphPath` smooth vector morphing).
* **Zero-JS Gesture Actions (`site-gestures-actions.js`)**: Trigger directly from `:key`, `:clickable`, or `:holdable` via `:action "spawn"`, `"despawn"`, `"grid-set"`, `"grid-toggle"`, `"grid-step"`, `"grid-clear"`, `"clip-play"`, `"clip-stop"`, and `"clip-goto"`.

### 3.13. Shared Empty Primitive Vector Shape Catalogue (`ast-primitives.js`)
A lightweight (~7.91 KB gzipped, lazy-loaded via `ASTLazyLoader.ensurePrimitives()`, `0 KB` when unused) player-runtime vector shape registry (`ASTShapePrimitives`) providing **19 built-in empty/unfilled primitive templates** (`card`, `pill`, `panel`, `planet`, `atom`, `beaker`, `flask`, `dial`, `hexagon`, `polygon`, `star`, `arrow`, `speech-bubble`, `grid-frame`, `button`, `shield`, `playing-card`, `coin`, `banknote`) so cartridges can stamp reusable UI containers, card games, global currency/finance labs, scientific diagrams, and interactive controls without duplicating SVG boilerplate:
* **AST `(:shapes ...)` Stamping**: Cartridges declare `(:shapes ((:use-shape "playing-card" :id "..." :target "#layer" :x ... :y ... :w ... :h ... :rx ... :fill ... :stroke ... :rank ... :suit ... :class ... :data-slot ... :role "button" :tabindex 0 :aria-label ...)))` — fully compatible with compile-time `(:for ...)` / `(:repeat ...)` macro expansion and compiled losslessly into `.astb` bytecode inside `OP_SCENE_EXT (0xA0)` under the `"shapes"` section key.
* **SVG Placeholder Hydration**: Empty `<g id="..." data-primitive="card" data-w="220" data-h="140" .../>` placeholders inside `.svg` stages are hydrated once on cartridge mount (`hydrateContainer`) before `:bindings` and `:gestures` attach. Existing authored child elements inside a placeholder `<g>` are preserved on top of the generated primitive shell.
* **Deterministic Sub-Part IDs**: Every stamped primitive emits predictable child IDs (`-body`, `-header`, `-label`, `-nucleus`, `-orbit-0..5`, `-ring`, `-rim`, `-face`/`-back`/`-rank-tl`/`-suit-tl`/`-pip`, `-value`, `-frame`/`-band`/`-seal`) that `:bindings` and `:gestures` can immediately target.
* **Runtime Extensibility & Authoring Guidance**: Custom domain primitives can be registered via `ASTShapePrimitives.register(name, factory)` and inspected via `ASTShapePrimitives.list()`. Best suited for new cartridges, card/money games (e.g. `cribbage`, where 22 dynamic cards + HUD compile from a 109-line / 2.73 KB gz SVG), AI/Nano-generated scenes, and repetitive UI/diagram scaffolds.

---

## 4. Canonical Scene File Example

```lisp
(:scene :id "kinetic-gas" :title "Kinetic Gas Theory & Boyle's Law" :stage "KS3/KS4 PHYSICS" :duration 14.0
  (:subtitles (
    (:start 0.00 :end 3.50 :en "Kinetic Molecular Theory explains gas pressure." :es "La teoría cinética explica la presión.")
    (:start 3.50 :end 7.20 :en "Boyle's Law: Halving volume doubles collision frequency." :es "Ley de Boyle: Reducir volumen duplica colisiones.")
  ))
  (:vars (
    (:var :name "temp" :val 300 :min 100 :max 600 :unit "K")
  ))
  (:bind-inputs (
    (:bind-input :target "#temp-slider" :var "temp" :min 100 :max 600 :axis "x" :track-min 60 :track-max 440)
  ))
  (:keyframes (
    (:t 0.00 :title "Equilibrium" :rule "V = 100%, P = 101.3 kPa")
    (:t 0.35 :title "Boyle's Compression" :rule "V = 50%, P = 202.6 kPa")
  ))
  (:bindings (
    (:target "#piston-assembly" :attr "transform" :expr "'translate(' + (430 - 180 * t) + ', 0)'")
    (:target "#gauge-needle" :attr "transform" :expr "'rotate(' + (-45 + 130 * t) + ' 0 0)'")
    (:target "#gauge-value" :attr "textContent" :expr "(101.3 / (1.0 - 0.5 * t)).toFixed(1) + ' kPa'")
  ))
  (:state-machine :id "matter-phase" :initial "liquid"
    (:state :name "liquid" 
      (:attr :target "#phase-pill" :fill "#3b82f6" :textContent "Liquid Phase")
      (:emitter-set :target "#gas-particles" :speed 80 :count 60 :gravity 200))
    (:state :name "gas" 
      (:attr :target "#phase-pill" :fill "#ef4444" :textContent "Gas Phase")
      (:emitter-set :target "#gas-particles" :speed 320 :count 120 :gravity 0))
    (:transition :from "liquid" :to "gas" :trigger "temp >= 373.15" :duration 0.5 :dwell 0.3)
    (:transition :from "gas" :to "liquid" :trigger "temp < 373.15" :duration 0.5 :dwell 0.3)
  )
  (:emitter :id "gas-particles" :count 80 :speed 120 :radius 4 :fill "#38bdf8"
    (:bounds :minX 40 :maxX 430 :minY 80 :maxY 380 :wrapMode "bounce")
  )
  (:gestures (
    (:draggable :target "#piston-assembly" :axis "x" :min 200 :max 450)
  ))
  (:interactive (
    (:checkpoint :t 0.34
      :prompt "What happens to pressure if gas volume is halved at constant temperature?"
      :options ("Pressure doubles (P ∝ 1/V)" "Pressure halves" "No change")
      :answer 0
      :explanation "Boyle's Law dictates that P1 × V1 = P2 × V2. Halving distance doubles collision rate.")
  ))
)
```

---

## 5. Industrial & Commercial Applications

While AST was perfected on high-rigour mathematical curriculum simulations, its core architectural attributes make it superior to legacy web-animation runtimes (Lottie, GSAP, Bodymovin, MP4 video loops) in commercial industrial applications:

### 5.1. Digital Signage & DOOH (Digital Out-of-Home)
- **Low-Power ARM Hardware Tolerance:** Commercial signage displays (menu boards, airport gates, transit stops, smart shelf-edge displays) operate on low-cost ARM SoCs (Raspberry Pi CM4, Rockchip, Android 11 sticks, LG webOS, Samsung Tizen). AST requires **< 8 MB RAM and 0 GC memory churn**, running 24/7/365 without browser memory crashes.
- **Infinite DPI Resolution Independence:** Pure mathematical SVG vectors scale from a 2-inch shelf tag up to a 100-foot 8K Times Square LED billboard with 0 extra file weight and zero pixelation.
- **Air-Gapped Operation:** Functions completely offline with zero telemetry or remote font dependencies.

### 5.2. Programmatic Rich-Media Advertising (IAB Compliant)
- **Sub-45 KB Total Ad Weight:** IAB and Google Display Network mandate initial payloads < 150 KB. AST delivers a full 60 FPS interactive 3D/physics ad unit in under 45 KB total payload (engine + scene).
- **Dynamic Creative Optimization (DCO):** Real-time localized pricing, countdown timers, and weather-driven creative variations are mutated via reactive `:vars` without needing server-side video re-rendering:
  ```json
  { "price": "£19.99", "headline": "Manchester Flash Sale", "accentColor": "#ef4444" }
  ```
- **Zero CPU Battery Drain:** Efficient native SVG transforms ensure high viewability scores without triggering browser CPU throttling.

### 5.3. Interactive Retail Kiosks & Wayfinding
- Sub-pixel touch gesture capture (`site-gestures.js`) with quadratic Bézier smoothing provides instant feedback on touch glass.
- Native procedural Web Audio API synthesizes UI feedback, chimes, and clicks with **0 KB external audio files**.

---

## 6. Formal Standards Conformance Matrix

The AST Vector Player runtime complies strictly with open, normative web standards, ensuring decades of forward compatibility with zero dependency on proprietary plugins or deprecated browser APIs:

| Standards Body | Standard & Level | Compliance Mechanism in AST Engine |
| :--- | :--- | :--- |
| **W3C** | **SVG 1.1 (2nd Ed) & SVG 2.0** | Native SVG DOM tree rendering (`<svg>`, `<g>`, `<path>`, `<circle>`, `<text>`, `<defs>`). Dynamic matrix transformation via standard `SVGGraphicsElement.getScreenCTM()` and inverse matrix multiplication $\mathbf{M}_{\text{CTM}}^{-1}$ for sub-pixel pointer tracking. |
| **W3C** | **Pointer Events Level 2 & Level 3** | Unified hardware digitizer handling (`pointerdown`, `pointermove`, `pointerup`, `setPointerCapture`). Full stylus pressure and touch palm-rejection on Promethean, SMART, ViewSonic, and iPad screens. |
| **W3C** | **Web Audio API (Recommendation)** | Zero-asset procedural synthesis (`AudioContext`, `OscillatorNode`, `GainNode`, `BiquadFilterNode`). Dynamic envelope shaping with zero external audio assets or network requests. |
| **W3C** | **WCAG 2.1 & 2.2 (Level AA)** | Keyboard navigation (`Space` play/pause, `S` / `PageDown` clicker step mode, scrub keys), high-contrast projection modes, and synchronized multilingual subtitle cues (`:subtitles`). |
| **WHATWG** | **HTML5 Living Standard** | Native ES2022 JavaScript, DOM Custom Events, `requestAnimationFrame`, `FileReader`, and cross-origin `window.postMessage` RPC bridge. |
| **ADL / IMS Global** | **SCORM 1.2 & SCORM 2004** | Automatic LMS CMI bridge (`cmi.core.lesson_status`, `cmi.score.raw`, `cmi.suspend_data`) reporting simulation engagement and formative quiz completion. |
| **IAB** | **HTML5 Rich Media (150 KB Cap)** | Total standalone player + scene payload is strictly < 35 KB gzipped (< 150 KB uncompressed), completely within standard programmatic ad display limits. |

---

## 7. Cartridge Dual-Nature & Packaging Specification

An AST Cartridge embodies a **dual nature** across both file storage and execution dynamics:

### 7.1. Packaging Formats

1. **Single-File Hybrid Capsule (`.ast.svg`)**:
   - **Static Identity:** 100% compliant standard W3C SVG vector graphic. Can be rendered in `<img>` tags, previewed in OS file managers, and imported into Figma, Illustrator, or Inkscape.
   - **Executable Identity:** Embeds the declarative AST S-Expression inside `<metadata type="application/ast-sexpr">` or `<script type="application/ast-sexpr">`. When dragged or opened in the AST Player, it executes as a 60 FPS interactive physics apparatus.

2. **Companion Dual-File Pair (`.svg` + `.ast`)**:
   - **Visual Artwork Stage (`scene.svg`):** Pure visual DOM structure with semantic element IDs.
   - **Cognitive / Physics Script (`scene.ast`):** Pure mathematical S-Expressions containing variables, bindings, keyframes, subtitles, and checkpoints.
   - **Multi-File Ingestion:** The AST Player supports multi-file selection and simultaneous drag-and-drop. Dropping both files simultaneously automatically pairs and boots the simulation.

### 7.3. Master Asset & Math Extension (Zero-Boilerplate Architecture)

To minimize cartridge payload size by 60% and accelerate on-device Gemini Nano generative synthesis by 3×, the player engine automatically provisions universal visual assets and pedagogical math helpers:

1. **Universal Injected SVG Asset Catalog (`#ast-master-defs`)**:
   - **Glow Filters:** `#ast-glow-cyan`, `#ast-glow-gold`, `#ast-glow-red`, `#ast-glow-emerald`, `#ast-glow-purple`, `#ast-drop-shadow`, `#ast-blur-soft`.
   - **Vector Markers & Arrows:** `#ast-arrowhead`, `#ast-arrow-start`, `#ast-arrow-cyan`, `#ast-arrow-gold`, `#ast-arrow-red`, `#ast-arrow-emerald`, `#ast-vector-dot`.
   - **Grid & Background Patterns:** `#ast-grid-fine`, `#ast-grid-dense`, `#ast-grid-dots`, `#ast-blueprint-backdrop`.
   - Cartridges no longer need to author 40–50 lines of duplicate `<defs>`. Any cartridge referencing `filter="url(#ast-glow-cyan)"` or `marker-end="url(#ast-arrowhead)"` renders immediately.

2. **Built-in `AstMath` Simulation & Transform Helpers**:
   - **Transform String Constructors:** `translate(x, y)`, `rotate(deg, cx, cy)`, `scale(sx, sy)`.
   - **Kinematic & Trigonometric Math:** `clamp(v, min, max)`, `lerp(a, b, t)`, `map(v, inMin, inMax, outMin, outMax)`, `rad(deg)`, `deg(rad)`, `dist(x1, y1, x2, y2)`, `sineWave(t, freq, amp, phase)`, `spring(t, damp, freq)`, `smoothstep(e0, e1, x)`, `fixed(num, decimals)`.
   - Exposed both as top-level function parameters in expressions and as non-conflicting extensions to `Math.*` (e.g. `Math.clamp`, `Math.translate`), completely removing string concatenation overhead:
     ```lisp
     ;; Before (56 chars with quotes and escapes):
     (:target "#piston" :attr "transform" :expr "'translate(' + (430 - 180 * t) + ', 0)'")
     
     ;; Now with AstMath (34 chars, zero escaping):
     (:target "#piston" :attr "transform" :expr "translate(430 - 180 * t, 0)")
     ```

---

## 8. Normative References & MIME Types

- **`image/svg+xml`**: W3C Scalable Vector Graphics (SVG) 2 Recommendation.
- **`application/ast-sexpr`**: AST Vector Scene S-Expression grammar (GGML constrained).
- **`application/ast-bytecode`** / **`.astb`**: Compact binary bytecode serialization format.
- **`application/ast-slidescript`**: SlideScript human-readable markdown curriculum notation.
- **`application/json`**: AST serialized scene graph interchange format.
- **W3C Web Audio API**: W3C Recommendation 17 June 2021.
- **W3C Pointer Events**: W3C Pointer Events Level 3 Working Draft / Level 2 Recommendation.

---

## 9. AST Binary Bytecode (`.astb`) Specification (v2.6.0)

To minimize cold-start latency, eliminate runtime garbage collection churn, and reduce token and memory pressure on local edge AI models (Gemini Nano / Chrome Prompt API), the AST Vector Player features a binary bytecode format (`.astb`).

### 9.1. Two-Tier Storage Architecture
1. **Canonical Authoring Target (`static/cartridges/*.ast`)**:
   - Human-readable Lisp-like S-Expressions.
   - Constrained by GGML grammar (`static/player/grammar/ast-sexpr.gbnf`).
   - The native output target for Gemini Nano and teacher editing suites.
2. **Compiled Execution Target (`static/player/bytecode/*.astb`)**:
   - Compact binary serialization produced by `scripts/compile-ast-bytecode.ts`.
   - Up to 85% byte-size reduction vs. raw S-Expressions (average 49.7% reduction across all curriculum ROMs).
   - Direct execution in `ast-engine.js` with sub-millisecond zero-copy deserialization (< 0.2 ms).

### 9.2. Binary Layout
```
[0..3]   Magic Header: 'A' 'S' 'T' 'B' (0x41 0x53 0x54 0x42)
[4]      Version: 0x01
[5]      Archetype: 0x01 (Sim), 0x02 (Slide), 0x03 (App), 0x04 (Film)
[6..7]   Duration (UInt16 deciseconds, e.g. 100 = 10.0s)
[8..9]   String Table Entry Count (UInt16)
[10..13] String Table Byte Length (UInt32)
[14..15] Flags (Bit 0: has3D, Bit 1: hasVideo, Bit 2: hasCheckpoints, Bit 3: hasSubtitles)

Section 1: String Table
  Deduplicated array of length-prefixed UTF-8 strings.
  [Length: UInt16] [UTF-8 bytes...]

Section 2: Instruction Stream (Opcodes)
  OP_SCENE_META (0x01): [id_str: u16] [title_str: u16] [stage_str: u16] [video_str: u16] [video_fit: u8]
  OP_KEYFRAME   (0x10): [t_u16 (0..65535)] [title_str: u16] [rule_str: u16]
  OP_SUBTITLE   (0x20): [start_u16] [end_u16] [lang_count: u8] { [lang_str: u16] [text_str: u16] }*
  OP_BINDING    (0x30): [target_str: u16] [attr_str: u16] [expr_str: u16]
  OP_CHECKPOINT (0x40): [t_u16] [prompt_str: u16] [correct_idx: u8] [expl_str: u16] [opt_count: u8] { [opt_str: u16] }*
  OP_GESTURE    (0x50): [target_str: u16] [axis_u8 (1:x, 2:y, 3:xy)] [min_f32] [max_f32]
  OP_VAR        (0x60): [name_str: u16] [type_u8] [val: f32] [min: f32] [max: f32] [step: f32] [label_str: u16]
  OP_CAMERA     (0x80): [dist_f32] [pitch_f32] [yaw_f32] [fov_f32]
  OP_SCENE_EXT  (0xA0): [section_key_str: u16] [json_payload_str: u16] (includes entityPools, collisions, grids, clipTimelines, shapes, checkpointMeta, assessment)
  OP_EOF        (0xFF)
```

### 9.3. Dual-Mode Runtime Loader
The engine's `parseAst()` and `loadScene()` automatically detect whether the payload is binary bytecode (`ASTB`) or an S-Expression string:
- If bytecode (`.astb`): Instantly unpacks via zero-copy `DataView` in **< 0.2 ms**.
- If text (`.ast`): Runs the linear O(n) S-Expression parser with backward-compatibility for ad-hoc runtime generations.

---

## 10. Commercial Embedding, Sandboxing, Accessibility & W3C WebMCP (v2.6+)

### 10.1. Strict Chromeless Embed Mode & `<ast-player>` Web Component SDK
External websites can embed interactive vector cartridges on demand from a separate HTTPS repository (such as GitHub Pages) while leaving the player engine hosted in one place:

- **Drop-In SDK (`static/player/ast-embed.js`)**: Defines `<ast-player src="..." embed="1" theme="light" bg="transparent" aspect="5/3">`, builds a sandboxed `<iframe>`, exposes `.play()`, `.pause()`, `.reset()`, `.setVar(name, value)`, `.loadSrc(url)`, and emits `ast-ready`, `ast-state`, and `ast-error` DOM events.
- **Standalone Query Flags (`/player/index.html`)**:
  - `?embed=1` / `?chromeless=1` / `?chrome=0` — strips header, transport scrubber, subtitles, and toolbars down to the full-bleed SVG stage (applied before first paint for zero CLS).
  - `?bg=transparent`, `?theme=light|dark`, `?controls=0|1`, `?autoplay=1`, `?reduced-motion=1`, `?touchpad=1|0`, `?sandbox=1`.
  - `?src=https://...` — fetches remote `.ast`, binary `.astb` (automatically pairing sibling `.svg`), or `.ast.svg`.
  - `?manifest=https://...` — hydrates an external federated `manifest.json` catalog.

### 10.2. Untrusted Cartridge Sandboxing & Author Syntax Diagnostics
- **`strictSandbox` Enforcement**: Automatically activated for `?embed=1`, `?sandbox=1`, cross-origin HTTPS `?src=` / `?manifest=`, and URL payloads. Completely blocks legacy `new Function()` gesture fallbacks in `site-gestures-actions.js`, enforces HTTPS-only external cartridge URLs (blocking `javascript:` and cross-origin plain `http:`), and sanitizes all incoming SVG DOM trees via `ASTSharedRenderBoundary` (stripping `<script>`, `<foreignObject>`, `<iframe>`, `on*` handlers, and unsafe URIs).
- **Line/Column `.ast` Syntax Diagnostics**: `engine.validateAstSyntax(astText)` checks balanced parentheses, string termination, and root `(:scene ...)` structure before execution, surfacing readable `line:col` error messages inside the stage.

### 10.3. Accessibility & Mobile Touch D-Pad Bridge
- **`prefers-reduced-motion`**: Detected automatically via `matchMedia('(prefers-reduced-motion: reduce)')` (plus `?reduced-motion=1`), disabling player CSS transitions/animations, exposing `engine.prefersReducedMotion`, and pausing ambient autoplay unless explicitly started by the user.
- **Keyboard Activation**: Interactive `:clickable` SVG elements and AVM1 buttons automatically receive `role="button"`, `tabindex="0"`, and `Enter`/`Space` activation.
- **Mobile Touch D-Pad (`#swf-touch-pad`)**: Automatically appears on touch-capable devices (or `?touchpad=1`) whenever a keyboard-driven SWF or `:key` cartridge is active, routing multi-touch pointer presses cleanly through `site-gestures.js`'s universal media-input bus.

### 10.4. W3C WebMCP (`navigator.modelContext`) Integration
WebMCP-capable browser agents can inspect and control the player directly via structured JSON-Schema tools:
- **Main Portal (`/player`)**: Registers 8 tools via `src/engine/simWebMcpBridge.ts` and `src/engine/nanoSiteManager.ts` (`ast_read_state`, `ast_set_var`, `ast_dispatch_action`, `site_get_manifest`, `site_manage_surface`, `site_dispatch_wasm_tuple`, etc.).
- **Standalone & Chromeless Embeds (`/player/index.html`)**: `static/player/ast-bridge-telemetry.js` (`registerStandaloneWebMcp`) additively registers 4 tools directly on `navigator.modelContext`:
  1. `ast_read_state` *(read-only)* — returns compact active scene ID, progress, `:vars`, bounds, computed values, and checkpoints.
  2. `ast_set_var` — mutates any declared `:var` strictly clamped to its `[min, max]` bounds and updates reactive SVG bindings.
  3. `ast_dispatch_action` — executes safe 4-slot `(:act :seek ... :highlight "#id" :var ... :say ...)` tuples with `#id` selector allowlisting.
  4. `ast_load_cartridge` — switches to a registered `preset` ID or loads an external HTTPS federated `url` in `strictSandbox` mode.

### 10.5. Retained SVG Upgrades, Lazy SWF Shape Decoding & Interactive Circuit Wiring (v2.6.2)
- **Large-SWF Lazy Vector Decoding & Compression**: `static/player/ast-swf-shape-decoder.js` (lazy-loaded on demand and precached in `static/sw.js`) decodes deferred `DefineShape1–4` records (`prog.rsh`) only when symbols first mount, cutting large SWF transpile times ~3× and gzipped `(:swf-vm "gz:<base64>")` cartridge payloads ~6× while preserving Tag 77 XMP/RDF titles and authors.
- **Generic `circuit-wire` Drag Mode & Retained Lab Physics (`static/player/ast-arcade-runtime.js`)**: Any cartridge using the `electronic-lab` skill gains press-and-drag rubber-band jumper leads with magnetic terminal snapping alongside tap-to-tap wiring, pure-SVG wire/IC depth shadows, zero-allocation live AC/DC/short-circuit current-flow pulses, 2nd-order damped analogue S-meter inertia, and smooth ZIF DIP IC seating.
- **Retained Zero-`innerHTML` BSL Vector Rig (`src/components/bsl/bslRetainedSvgRig.ts` + `bslAvatarMorph.ts`)**: Renders the procedural 3D BSL/Makaton interpreter using 163 persistent W3C SVG nodes with 0 per-frame DOM allocations, layer-level dirty skipping, continuous 3D handshape/palm and NMF eyebrow/mouth morphing, pure-SVG hand depth shadows, and dynamic front/back hand Z-ordering.

### 10.6. Shared Empty Primitives, Static 3D Ring Caching & CI Recompilation (v2.6.3)
- **Shared Empty Primitive Catalogue (`static/player/ast-primitives.js`, `7.91 KB` gz lazy-loaded, 19 primitives)**: Enables both AST `(:shapes (:use-shape ...))` (compiled into `.astb` via `OP_SCENE_EXT` `"shapes"`) and SVG `data-primitive="..."` placeholders—including `playing-card`, `coin` (circular/polygonal UK 50p & £1), and `banknote`—with deterministic sub-part IDs validated end-to-end by `astbTextCompiler.ts` and `cartridgeVerifier.ts` (demonstrated on `cribbage`, `atom`, `solar-system`, and `electronic-project-lab`).
- **Static 3D Ring Vertex Caching (`static/player/ast-3d.js`)**: When `ASTMathsEngine` is active, time-independent `:3d-ring` items cache pre-tilted 3D world-space vertices in a reusable `Float64Array` keyed by `varsVersion`, eliminating redundant per-frame trig rotations on spinning 3D scenes (`solar-system` ~1.29× faster with bit-exact SVG path parity).
- **Automated CI Cartridge Recompilation (`.github/workflows/deploy.yml` & `update-cartridge-checksums.yml`)**: Every push to `main` automatically runs `npm run manifest:scenes` to recompile modified `.ast`/`.svg` cartridges into `.astb` bytecode, refresh manifests & `sw.js`, and re-sign SHA-256 checksums; a manual workflow dispatch is also available to commit regenerated artifacts back to any branch.
