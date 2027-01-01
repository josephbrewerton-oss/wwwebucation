# Architecture Overview

WWWebucation is structured around **three strictly separated layers** that run entirely client-side with zero runtime npm dependencies and zero cloud data egress:

1. **Lumina (Main Product & Interactive Runtime)** — Domain-agnostic pure-SVG vector cartridge VM, Gesture VM, Cartridge Studio, compiler toolchain, and edge hypervisor (`packages/lumina-player/`, `packages/edge-runtime/`, `static/player/`, `src/surfaces/player/`, `hypervisor.html`, `src/engine/`, `src/utils/bytecode/`).
2. **Lumina Sign (Procedural BSL, Makaton & ASL Interpreter)** — Isolated, zero-video 3D-projected SVG skeletal sign-language interpreter and Document PiP viewport (`src/surfaces/bsl/`, `static/lexicons/bsl-signs.ast`).
3. **St Joseph's Curriculum (Flagship Sample Deployment)** — Swappable `ContentPack` editorial site, UK National Curriculum & Catholic Sanctuary routes, offline PWA shell, and on-device authoring/PDF tools (`src/surfaces/site/`, `data/curriculum/`, `src/packs/`).

All three layers share a thin primitive foundation (`src/css/tokens.css`, `src/css/accessibility-and-print.css`, `src/router.ts`, `src/components/PersistentAppShell.ts`, `src/data/navigationManifest.ts`) and communicate strictly across explicit boundaries (`postMessage` bridges, `data-surface` scoping, and reactive stores) so **Lumina Player** and **Lumina Sign** operate independently of the sample site—inside third-party websites, LMS iframes, or air-gapped offline bundles.

```text
+-----------------------------------------------------------------------------+
|  3. ST JOSEPH'S CURRICULUM — Sample Deployment (src/surfaces/site/)         |
|  - Mounted as a swappable ContentPack via src/packs/ + src/router.ts        |
|  - Editorial 65-75ch reading measure, restrained nav, zero engine clutter   |
|  - 99-cartridge curriculum catalog, teacher tools & on-device Lab Sheet PDF |
+------------------------+-------------------------------+--------------------+
                         | postMessage / host bridge     | bslGlobalStore /
                         | (PLAY, SEEK, LOAD_AST,        | postMessage
                         |  SITE_DIRECTIVE,              | (SUBTITLE_UPDATE,
                         |  SET_GESTURE_POLICY)          |  SPEECH_BOUNDARY)
                         v                               v
+----------------------------------------+  +---------------------------------+
|  1. LUMINA PLAYER (packages/ + static/ |  |  2. LUMINA SIGN                 |
|     player/ + src/surfaces/player/)    |  |     (src/surfaces/bsl/)         |
|  - Canvas-first workbench & drawers    |  |  - <native-bsl-interpreter>     |
|  - Standalone sandboxed iframe runtime |  |  - Isolated SVG rig & viewport  |
|  - Shared AST parser + .astb decoder   |  |  - BANZSL, Makaton & ASL modes  |
|  - Declarative Gesture VM & 27 skills  |  |  - Hermite spline articulation  |
|  - Fixed 448 KiB WASM math/physics pool|  |  - W3C Document PiP pop-out     |
|  - Lazy: primitives, Script VM, SWF VM |  |  - Lazy lumina-sign.css tokens  |
+----------------------------------------+  +---------------------------------+
```

---

## Layer Boundaries & Measured Footprints

All sizes below are measured directly against the production build (`gzip` compressed):

| Layer / Surface | Entry / Source | Measured Footprint (gzipped) | Loading Strategy |
| --- | --- | --- | --- |
| **Shared Boot Shell & Sample Site** | `src/main.ts`, `src/css/tokens.css`, `custom.css`, `accessibility-and-print.css`, `mobile-ergonomics.css` | **18.24 KiB** entry JS + **8.63 KiB** shared CSS (`< 20 KiB` JS / `< 12 KiB` CSS hard-enforced) | Loaded on initial navigation; route CSS (`home.css`, `studio.css`, `phonics-suite.css`) and KS1–KS4 knowledge chunks load lazily |
| **Lumina Sign (Signing Surface)** | `src/surfaces/bsl/` (`bsl-engine` chunk + lazy `lumina-sign.css`) + `static/lexicons/bsl-signs.ast` | **113.96 KiB** engine + **50.2 KiB** lexicon | Strictly lazy-loaded on demand (`0 B` on initial boot; zero video assets) |
| **Lumina Player (Core Runtime & SDK)** | `static/player/ast-engine.js`, `ast-parser*.js`, `ast-bytecode-decoder.js`, `site-gestures*.js`, `packages/lumina-player/` | **34.4 KiB** engine + **14.8 KiB** core parser + **11.3 KiB** `.astb` decoder + **4.05 KiB** Embed SDK | Loaded when the player iframe mounts; map, whiteboard, primitives, Script VM, SWF, PICO-8, EPUB, and BBC stacks load strictly on demand |
| **Sample Curriculum Library** | 99 cartridges (`static/cartridges/*.svg` + `static/bytecode/*.astb`) | **~4–9 KiB** avg/cartridge | Fetched per cartridge on demand and cached locally via `static/sw.js` |

---

## Layer Details

### 1. Lumina (`packages/lumina-player/`, `packages/edge-runtime/`, `static/player/`, `src/surfaces/player/`, `hypervisor.html`, `src/engine/`)

- **Canvas-First Workbench (`src/surfaces/player/`):** Full-width (`1360px`) interactive player stage (`clamp(440px, 64vh, 680px)`) with collapsible drawers (`#player-drawer-mount-point`), Cartridge Studio (`/studio`), and standalone `hypervisor.html` guest VM host.
- **Four Execution Modes:** `:Sim` (60 FPS continuous dynamics), `:Slide` (discrete interactive decks/storybooks), `:App` (tool/game layouts), and `:Film` (locked timeline choreography with multilingual subtitles).
- **Declarative, Zero-JS Cartridges:** Cartridges declare geometry (`.svg`), bindings, variables, and reusable interaction skills (`:use-skill`) in S-expression syntax (`.ast`). All pointer, keyboard, drag, hover, chord, and accessibility mechanics live generically inside the Gesture VM (`player-gestures.ast` + `site-gestures*.js`).
- **WASM Memory Contract:** Fixed 7-page (448 KiB) linear memory pool for hot-loop math and physics with zero per-frame heap allocation (see [`WASM_ARCHITECTURE_CONTRACT.md`](./WASM_ARCHITECTURE_CONTRACT.md)).
- **Lazy Capability Extensions:**
  - **Shared Empty Primitives** (`ast-primitives.js`): 19 reusable SVG component templates (playing cards, coins, dials, beakers, planets, atoms, etc.).
  - **Sandboxed Script VM** (`ast-script-vm.js`): Step-budgeted Mini-JS subset with no `eval` and no DOM access for stateful board/strategy games.
  - **Pure-SVG Compatibility Runtimes:** Lazy-loaded Flash AVM1/AVM2, PICO-8 Lua, EPUB storybook, and BBC Micro BASIC/6502 runtimes (`0 B` on native `.astb` loads).

### 2. Lumina Sign (`src/surfaces/bsl/`)

- **Vector Signing Instead of Video:** Renders an articulated upper-body and dual-hand SVG rig (`bslRetainedSvgRig.ts`) driven by declarative sign kinematics in `static/lexicons/bsl-signs.ast`, replacing hundreds of megabytes of sign-language video streams with vector kinematics.
- **Isolated Viewport, Lazy Styles & PiP:** Runs in a self-contained floating dock or W3C Document Picture-in-Picture window (`bslPipController.ts`) styled via a dedicated lazy-loaded stylesheet (`lumina-sign.css`, `0 B` on initial boot) backed by `--bsl-*` and `--stj-*` tokens cloned automatically into PiP documents.
- **Streamlined Controls & Accessibility:** Single-row header bar with a collapsible `Options` tray (0.5×/0.75×/1× slow-motion review, Receiver/Signer POV, 4-corner docking, Full / Face NMF / Hands focus zoom, and optical contrast filters), maximizing vertical avatar viewport height.
- **Pack-Agnostic Decoupled Sync:** Listens to `SPEECH_BOUNDARY`, `SUBTITLE_UPDATE`, `TOGGLE_BSL`, and optional per-pack `quickSignWords` via `src/surfaces/bsl/contract.ts` and `bslGlobalStore`—keeping Layer 2 completely independent of Layer 3.

### 3. St Joseph's Curriculum (`src/surfaces/site/` & `data/curriculum/`)

- **Swappable ContentPack Boundary:** Registered in `src/packs/index.ts` alongside `lumina-core`; `src/router.ts` contains zero hardcoded school or curriculum routes and stamps `data-surface="site" | "lumina" | "bsl"` onto the document root so editorial pages keep calm navigation without engine/hypervisor chrome leaking in by default.
- **Shared Primitive Foundation:** Uses `src/css/tokens.css` (unified `--stj-primary: #0369a1`, `--stj-focus-ring`, `68ch` editorial measure `.stj-prose`) and `src/css/accessibility-and-print.css` for consistent WCAG contrast, keyboard focus rings, dyslexia spacing, Irlen reading tints, and A4 classroom printing.
- **Offline & Low-Bandwidth Architecture:** No external CDN fonts, analytics, or third-party scripts. Once cached by `static/sw.js`, sessions require zero ongoing network traffic.
- **On-Device Documentation Engine:** Lazy-loaded pure-TypeScript PDF 1.4 writer (`src/utils/microPdfWriter.ts`) and cartridge worksheet/booklet compilers generate printable A4 materials directly from `.astb` + `.svg` sources.

---

## Compilation, Versioning & Integrity Pipeline

The cartridge compiler and the web bundler operate as a single deterministic build chain (`npm run sync:cartridges` / `npm run build`):

```text
static/player/player-gestures.ast ──► sync-gesture-profile.mjs ──► static/player/site-gestures-profile.js

static/cartridges/*.ast + *.svg
        │
        ├── 1. Parse via single shared frontend (static/player/ast-parser.js via astParserBridge.ts)
        ├── 2. Static audit: SVG target IDs (incl. primitive sub-IDs) + Safe Mini-JS script linter
        ├── 3. Optional ASI-safe script compaction + string-table frequency ranking
        ├── 4. Encode 16-byte ASTB v1 header + binary opcodes + T9000 expression bytecode
        │      (incremental SHA-256 cache in node_modules/.cache/lumina-astb-cache.json)
        ▼
static/bytecode/*.astb
        │
        ├── generate-cartridge-manifest.mjs  ──► static/player/manifest.ast
        ├── generate-scenes-manifest.js      ──► static/player/scenes.manifest.ast, manifest.oak.ast,
        │                                        prompt-specs.json, src/data/player/generatedScenes.ts
        ├── generate-cartridge-checksums.ts  ──► static/cartridge-checksums.json,
        │                                        src/data/player/cartridgeChecksums.ts
        ├── generate-manifest-digests.ts     ──► static/manifest-digests.json + static/sw.js (MANIFEST_HASH)
        ▼
vite build (Rolldown/esbuild + <20 KiB entry JS budget guard) ──► dist/
```

### Versioning Model

- **Bytecode Format Version:** Each `.astb` file carries a 16-byte header (`ASTB` magic bytes, format version byte `v1`, archetype byte, string-table counts, and capability bit-flags).
- **Content-Addressed Integrity:** Every `.ast`, `.svg`, and `.astb` cartridge file is hashed with SHA-256 and sealed into `cartridge-checksums.json` (plus a master composite digest). Any single-byte tampering is detected at load time.
- **Cache Invalidation:** `generate-manifest-digests.ts` computes a composite `MANIFEST_HASH` and embeds it into the Service Worker cache name (`stj-manifest-v4-<hash>`), while Vite content-hashes all bundled assets in `dist/assets/`.
- **Committed Artifacts Trade-off:** Compiled `.astb` binaries and generated manifests are committed under `static/` so the repository can be served statically or run in air-gapped environments without a build step. CI (`.github/workflows/deploy.yml` and `update-cartridge-checksums.yml`) recompiles, audits, and verifies checksum parity automatically.

---

## Repository Layout

```text
.
├── hypervisor.html             # Layer 1: Lumina edge hypervisor / guest VM host
├── packages/                   # Layer 1: Standalone packages (@wwwebucation/lumina-player, edge-runtime)
├── data/curriculum/            # Layer 3: UK National Curriculum & St Joseph's syllabus datasets
├── src/
│   ├── components/             # Shared <app-shell> (PersistentAppShell.ts) & shared UI components
│   ├── css/                    # Shared tokens.css, custom.css, accessibility-and-print.css, mobile-ergonomics.css & lazy route CSS
│   ├── data/                   # Navigation manifest facade (navigationManifest.ts) & lazy KS1-KS4 knowledge chunks
│   ├── engine/                 # Layer 1: Hypervisor, cartridge verifier/linter, math/question & prompt engines
│   ├── packs/                  # ContentPack registry decoupling Lumina Core from St Joseph's Sample Pack
│   ├── router.ts               # Domain-agnostic micro-router with three-layer surface classification
│   ├── services/               # Local IndexedDB vault, siteConfigStore, cartridge importer & skill compilers
│   ├── shared/                 # Shared portal pages (home switcher, settings, news, governance)
│   ├── surfaces/
│   │   ├── player/             # Layer 1: Lumina Player workbench, drawers, Cartridge Studio & generated scene catalog
│   │   ├── bsl/                # Layer 2: Isolated BSL/Makaton/ASL SVG rig, PiP controller, store & contract
│   │   └── site/               # Layer 3: St Joseph's Curriculum sample deployment pages, curriculum mesh & phonics suite
│   └── utils/                  # Bytecode encoder/decoder/bridge, PDF 1.4 writer, SWF/PICO-8/EPUB/BBC codecs
├── static/                     # Served directly at / (offline-ready static root)
│   ├── player/                 # Layer 1: Standalone Lumina Player runtime, WASM kernels & schemas
│   ├── cartridges/             # 99 canonical cartridge sources (.ast + .svg)
│   ├── bytecode/               # Pre-compiled .astb binary cartridges
│   ├── lexicons/               # Layer 2: Procedural BSL/Makaton sign definitions (bsl-signs.ast)
│   └── sw.js                   # Content-addressed offline Service Worker
├── scripts/                    # Build, compilation, manifest generation, checksum & audit CLIs
├── tests/                      # Verification, invariant, bytecode, pack, BSL, SWF & game test suites
└── docs/                       # Specifications, contracts, licensing SLAs, and internal engineering specs
```
