# Authoring & Publishing Cartridges via Edge AI

> **Format Note:** Converted from the original `Authoring & Publishing Cartridges via Edge AI for WWWebucation.com.pdf` so all repository documentation is held uniformly in plain-text Markdown (`.md`).
>
> **Current Lumina v2.7.0 Path Reference:** In the live codebase, cartridges live in `static/cartridges/` (compiled to `static/bytecode/*.astb` via `npm run compile:bytecode`), manifests are emitted to `static/player/scenes.manifest.ast` via `npm run manifest:scenes`, Chrome's built-in Prompt API uses `LanguageModel` (via `src/engine/EdgeCognitiveEngine.ts`), and browser-side authoring/importing runs in **Lumina Cartridge Studio** (`/studio`) backed by IndexedDB (`src/services/cartridgeStore.ts`).

```text
┌──────────────────────────────┐     ┌──────────────────────────────┐     ┌──────────────────────────────┐
│ Teacher / Author             │     │ Local Gemini Nano            │     │ Lumina Vector Player         │
│ "Make an Ohm's Law Sim"      │ ──► │ Declarative AST Validation   │ ──► │ Direct Pure-SVG Execution /  │
│ Natural Language Prompt      │     │ Produces Compact .ast / .astb│     │ Offline IndexedDB Vault      │
└──────────────────────────────┘     └──────────────────────────────┘     └──────────────────────────────┘
```

## 1. How to Prompt Gemini Nano to Generate a Cartridge

Because the engine requires strict declarative syntax, prompts dispatched to Chrome's local Prompt API (`LanguageModel`) should feed the core constraints and reference the formal GBNF grammar (`/player/grammar/ast-sexpr.gbnf`).

### The Standard Generation Prompt Template

```text
System Prompt:
You are an expert curriculum simulation engineer. You compile
educational apparatuses into inert declarative AST S-Expressions
conforming to the Lumina / St Joseph's Vector Engine schema.
Do not output HTML, Markdown commentary, or JavaScript. Output ONLY
the raw S-Expression.

Constraints:
1. Root must be: (:scene :id "<id>" :title "<title>" :type "Sim"|"Slide"|"Film" ...)
2. Target coordinate viewBox: 800 x 480.
3. Every dynamic node must bind via (:bind ... :attr ... :expr ...).
4. Continuous physics MUST use numeric :vars and :dt calculations.
5. All interactive UI controls must be declared inside :controls / :inputs with
   :min, :max, :step, and :default.

User Prompt:
Create a KS3 Science interactive cartridge demonstrating Archimedes' Principle:
- A buoyant wooden block submerged in a water cylinder.
- An input slider for fluid density (water vs. oil vs. brine).
- An input slider for block mass.
- A dynamically updating upward buoyant force arrow and downward gravity arrow with calculated values.
```

### Prompt API Call Example (JavaScript)

```js
async function generateCartridge(promptText) {
  const lm = globalThis.LanguageModel || globalThis.ai?.languageModel;
  if (!lm) {
    throw new Error('Chrome Prompt API (Gemini Nano) not available.');
  }

  const session = await lm.create({
    systemPrompt:
      'Output ONLY raw Lumina AST S-Expressions matching ast-sexpr.gbnf.',
  });

  const response = await session.prompt(promptText);
  return response.trim();
}
```

## 2. Minimal Valid S-Expression Blueprint

Educators or AI agents can use this conceptual baseline as a scaffolding target (see `docs/CARTRIDGE_CREATION_GUIDE.md` and `docs/AST_PLAYER_SPECIFICATION.md` for full v2.7.0 syntax):

```lisp
(:scene
  :id "buoyancy-lab"
  :title "Archimedes' Buoyancy Principle"
  :type "Sim"
  :viewBox "0 0 800 480"

  ;; 1. Reactive Input Controls (Auto-HUD discovery)
  :inputs [
    (:slider :id "density" :label "Fluid Density (kg/m³)" :min 800 :max 1200 :step 50 :default 1000)
    (:slider :id "mass" :label "Object Mass (kg)" :min 1 :max 10 :step 1 :default 5)
  ]

  ;; 2. Dynamic State Variables & Physics
  :vars [
    (:let volume 0.008)
    (:let gravity 9.81)
    (:let buoyantForce (* (get "density") (get "volume") (get "gravity")))
    (:let weightForce (* (get "mass") (get "gravity")))
    (:let netAccel (/ (- (get "buoyantForce") (get "weightForce")) (get "mass")))
  ]

  ;; 3. Vector Visual Elements
  :elements [
    ;; Water tank container
    (:rect :x 250 :y 100 :w 300 :h 320 :fill "#e0f2fe" :stroke "#0284c7" :stroke-width 3)

    ;; Submerged Block with reactive Y coordinate
    (:rect :id "block" :x 350 :y 220 :w 100 :h 100 :fill "#b45309" :rx 6
      :bind [
        (:attr "transform" :expr "(translate 0 (clamp (* (get 'netAccel') -10) -80 80))")
      ])

    ;; Live Force Arrows
    (:line :id "force-up" :x1 400 :y1 220 :x2 400 :y2 140 :stroke "#16a34a" :stroke-width 5 :marker-end "url(#arrow-green)")
    (:line :id "force-down" :x1 400 :y2 320 :x2 400 :y2 400 :stroke "#dc2626" :stroke-width 5 :marker-end "url(#arrow-red)")
  ]
)
```

## 3. How to Upload & Deploy to the Portal

### Method A: Client-Side Drag & Drop (Zero Server Footprint)

For immediate classroom use without touching any cloud backend:

1. Open `/studio` (**Lumina Cartridge Studio**) or `/media-player` in the browser.
2. Click **Import** or drag and drop a `.ast`, `.astb`, `.svg`, `.epub`, `.bas`, `.ssd`, `.p8`, `.p8.png`, `.swf`, or `.json` file directly into the stage.
3. The client parses and verifies the cartridge locally (`src/utils/astBytecode.ts` & `src/engine/cartridgeVerifier.ts`) and persists it directly into browser-side **IndexedDB** (`src/services/cartridgeStore.ts`).
4. The custom cartridge immediately appears under your Local Cartridge Vault and runs offline on that device indefinitely.

### Method B: Registering in the Production Manifest (School-Wide Distribution)

To make a generated cartridge permanently available across all school boards, kiosks, and LMS iframes:

1. **Save Cartridge Files:** Place the `.ast` and companion `.svg` files into `static/cartridges/` (e.g. `static/cartridges/buoyancy-lab.ast` and `static/cartridges/buoyancy-lab.svg`).
2. **Compile Bytecode, Manifests & Checksums:** Run:
   ```bash
   npm run manifest:scenes
   ```
   This compiles `.ast` → `.astb` binary bytecode in `static/bytecode/`, updates `static/player/scenes.manifest.ast` and `src/surfaces/player/data/generatedScenes.ts`, and signs SHA-256 checksums in `static/cartridge-checksums.json`.

## Why This Unlocks Instant Adoption

- **No Git or Coding Required:** A teacher prompts Gemini Nano locally in natural language, clicks preview, and watches the simulation boot immediately in the browser.
- **Zero Egress:** Generation, compilation, and storage never touch an external cloud server, keeping student devices strictly compliant with safeguarding and data privacy.
