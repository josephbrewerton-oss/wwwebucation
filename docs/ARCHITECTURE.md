# Architecture Overview

WWWebucation is structured around **three decoupled products** that run entirely client-side with zero runtime npm dependencies and zero cloud data egress:

1. **The Site (St Joseph's Curriculum Portal)** — Host SPA, curriculum catalog, offline PWA shell, and on-device authoring/PDF tools (`src/`).
2. **The Avatar (Procedural BSL & Makaton Interpreter)** — Standalone, zero-video SVG skeletal sign-language interpreter (`src/components/NativeBslInterpreter.ts`, `src/components/bsl/`, `src/utils/bsl*`, `static/lexicons/bsl-signs.ast`).
3. **Lumina Player** — Domain-agnostic interactive vector cartridge runtime and compiler toolchain (`static/player/`, `packages/lumina-player/`, `src/utils/bytecode/`).

The three subsystems communicate strictly across explicit boundaries (`postMessage` bridges and reactive stores) so **Lumina Player** and **The Avatar** can operate independently of the host portal—inside third-party websites, LMS iframes, or air-gapped offline bundles.

```text
+-----------------------------------------------------------------------------+
|  1. THE SITE — Host Portal SPA (src/, Vite + TypeScript, 0 runtime deps)    |
|  - Persistent <app-shell> & client router                                   |
|  - 95-cartridge curriculum catalog, search, teacher tools & Lab Sheet PDF   |
|  - Service Worker offline cache (static/sw.js) + IndexedDB local vault      |
+------------------------+-------------------------------+--------------------+
                         | postMessage / host bridge     | bslGlobalStore /
                         | (PLAY, SEEK, LOAD_AST,        | postMessage
                         |  SITE_DIRECTIVE,              | (SUBTITLE_UPDATE,
                         |  SET_GESTURE_POLICY)          |  SPEECH_BOUNDARY)
                         v                               v
+----------------------------------------+  +---------------------------------+
|  3. LUMINA PLAYER (static/player/)     |  |  2. THE AVATAR (lazy chunk)     |
|  - Standalone sandboxed iframe runtime |  |  - <native-bsl-interpreter>     |
|  - Shared AST parser + .astb decoder   |  |  - 3D-projected SVG rig         |
|  - Declarative Gesture VM & 27 skills  |  |  - BANZSL + Makaton lexicon     |
|  - Fixed 448 KB WASM physics/math pool |  |  - Hermite spline articulation  |
|  - Lazy: primitives, Script VM, SWF VM |  |  - W3C Document PiP support     |
+----------------------------------------+  +---------------------------------+
```

---

## Product Boundaries & Measured Footprints

All sizes below are measured directly against the production build (`gzip` compressed):

| Product / Layer | Entry / Source | Measured Footprint (gzipped) | Loading Strategy |
| --- | --- | --- | --- |
| **The Site (Boot Shell)** | `src/` -> `dist/` | **18.2 KiB** JS + **10.0 KiB** CSS + **3.9 KiB** HTML (**32.1 KiB** total) | Loaded on initial navigation (`< 20 KiB` JS hard-enforced by Vite budget guard) |
| **The Avatar (BSL / Makaton)** | `bsl-engine` chunk + `static/lexicons/bsl-signs.ast` | **138.4 KiB** engine + **50.2 KiB** lexicon | Strictly lazy-loaded on demand (`0 B` on initial boot; zero video assets) |
| **Lumina Player (Core)** | `static/player/ast-engine.js`, `ast-parser.js`, `ast-bytecode-decoder.js`, `site-gestures*.js` | **34.4 KiB** engine + **31.4 KiB** parser + **11.3 KiB** decoder + **116 KiB** modular gesture stack | Loaded when the player iframe mounts; map, whiteboard, primitives, Script VM, and SWF stacks load only when a cartridge needs them |
| **Sample Curriculum Library** | 95 cartridges (`static/cartridges/*.svg` + `static/bytecode/*.astb`) | **416 KiB** `.astb` + **418 KiB** `.svg` (**~8.8 KiB** avg/cartridge) | Fetched per cartridge on demand and cached locally |

---

## Product Details

### 1. The Site (`src/`)

- **Zero-Framework Web Standards SPA:** Native TypeScript Web Components (`<app-shell>`) and a lightweight in-memory router (`src/router.ts`).
- **Offline & Low-Bandwidth Architecture:** No external CDN fonts, analytics, or third-party scripts. Once cached by `static/sw.js`, sessions require zero ongoing network traffic.
- **On-Device Intelligence & Fallback:** Supports Chromium's built-in Prompt API (Gemini Nano) where available, backed by deterministic local rule synthesis when offline or on unsupported browsers.
- **On-Device Documentation Engine:** Lazy-loaded pure-TypeScript PDF 1.4 writer (`src/utils/microPdfWriter.ts`) and cartridge worksheet/booklet compilers generate printable A4 materials directly from `.astb` + `.svg` sources with zero static PDFs stored in the repository.

### 2. The Avatar (`src/components/NativeBslInterpreter.ts`)

- **Vector Signing Instead of Video:** Renders an articulated upper-body and dual-hand SVG rig driven by declarative sign kinematics in `static/lexicons/bsl-signs.ast`, replacing hundreds of megabytes of sign-language video streams with ~189 KiB of code and lexicon data.
- **Spatial Grammar & Accessibility:** Includes BSL/ASL fingerspelling, Makaton symbol pairing, Hermite spline co-articulation between glosses, non-manual markers, and floating W3C Document Picture-in-Picture support.
- **Decoupled Sync:** Listens to `SPEECH_BOUNDARY`, `SUBTITLE_UPDATE`, and `TOGGLE_BSL` messages so it can interpret narration from either the host portal or an embedded Lumina Player instance.

### 3. Lumina Player (`static/player/` & `packages/lumina-player/`)

- **Four Execution Modes:** `:Sim` (60 FPS continuous dynamics), `:Slide` (discrete interactive decks/storybooks), `:App` (tool/game layouts), and `:Film` (locked timeline choreography with multilingual subtitles).
- **Declarative, Zero-JS Cartridges:** Cartridges declare geometry (`.svg`), bindings, variables, and reusable interaction skills (`:use-skill`) in S-expression syntax (`.ast`). All pointer, keyboard, drag, hover, chord, and accessibility mechanics live generically inside the Gesture VM (`player-gestures.ast` + `site-gestures*.js`).
- **WASM Memory Contract:** Fixed 7-page (448 KiB) linear memory pool for hot-loop math and physics with zero per-frame heap allocation (see [`WASM_ARCHITECTURE_CONTRACT.md`](./WASM_ARCHITECTURE_CONTRACT.md)).
- **Lazy Capability Extensions:**
  - **Shared Empty Primitives** (`ast-primitives.js`): 19 reusable SVG component templates (playing cards, coins, dials, beakers, planets, atoms, etc.).
  - **Sandboxed Script VM** (`ast-script-vm.js`): Step-budgeted Mini-JS subset with no `eval` and no DOM access, used for stateful board/strategy games (Chess, Draughts, Backgammon, Cribbage, Times Tables Football).
  - **Pure-SVG Flash Runtime** (`ast-avm1-*.js`, `ast-avm2-*.js`): Lazy-loaded AVM1/AVM2 compatibility stacks plus a static intent lifter (`src/utils/swf/swfIntentLifter.ts`) that lifts clean vector/tween SWFs directly into native `.ast`/`.astb`.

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
├── src/                      # Product 1 (Host Portal SPA) + Product 2 (BSL Avatar) + TS Compiler/Bridge
│   ├── components/           # Web components, player drawers, and NativeBslInterpreter (BSL Avatar)
│   ├── engine/               # Hypervisor, cartridge verifier/linter, question & math engines
│   ├── pages/                # Route views (catalog, player host, studio, teacher beacon)
│   ├── services/             # Local IndexedDB vault, BSL store, cartridge importer, skill compilers
│   └── utils/                # Bytecode encoder/decoder/bridge, PDF 1.4 writer, SWF transpiler
├── static/                   # Served directly at / (offline-ready static root)
│   ├── player/               # Product 3: Standalone Lumina Player runtime, WASM kernels & schemas
│   ├── cartridges/           # 95 canonical cartridge sources (.ast + .svg)
│   ├── bytecode/             # Pre-compiled .astb binary cartridges
│   ├── lexicons/             # Procedural BSL/Makaton sign definitions (bsl-signs.ast)
│   └── sw.js                 # Content-addressed offline Service Worker
├── packages/                 # Standalone package definitions (@wwwebucation/lumina-player, edge-runtime)
├── scripts/                  # Build, compilation, manifest generation, checksum & audit CLIs
├── tests/                    # Unified verification, invariant, bytecode, BSL, SWF & game test suites
└── docs/                     # Specifications, contracts, licensing SLAs, and architecture docs
```
