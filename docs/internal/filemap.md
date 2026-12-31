# St Joseph's Curriculum Portal — Filemap

Current active repository structure (Vite 8+ SPA, Edge AI Engine, PWA):

## Root Configuration
- `package.json` — Root dependency and script manifest (Pure Vite SPA, sub-second build)
- `tsconfig.json` — TypeScript configuration
- `vite.config.ts` — Vite 8 build configuration with manual vendor chunking
- `index.html` — Application entry point, critical inline CSS, PWA meta tags
- `metadata.json` — AI Studio applet metadata (edge execution, no remote cloud dependencies)
- `AGENTS.md` — Project context, on-device Gemini Nano and offline-first directives (kept at repo root for AI auto-discovery)
- `README.md`, `LICENSE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `ACCESSIBILITY.md` — Public repository documentation and governance policies
- `docs/` — Public technical specifications (`ARCHITECTURE.md`, `AST_PLAYER_SPECIFICATION.md`, `WASM_ARCHITECTURE_CONTRACT.md`, `ASTB_BINARY_ROADMAP.md`, `CARTRIDGE_CREATION_GUIDE.md`, `EDGE_AI_AUTHORING_GUIDE.md`, `B2B_MAT_SLA.md`)
- `docs/internal/` — Internal engineering & planning notes (`filemap.md`, `internal-architecture.md`, `beta-plans.md`, `cartridge-markup.md`, `illustration-system-plan.md`, `niche-frames-widgets-plan.md`, `legacy-readme-draft.md`)

## Source Code (`src/`)
- `src/main.ts` — Root vanilla application bootstrapper, service worker registration, and `<app-shell>` mount
- `src/router.ts` — High-performance zero-dependency micro-router
- `src/types.ts` — Shared TypeScript types
- `src/registerServiceWorker.ts` — Offline PWA service worker lifecycle manager
- `src/components/`
  - `src/components/PersistentAppShell.ts` — Native Custom Element `<app-shell>`: Universal Translator bar, Persistent Navbar, Footer, and sandboxed Worker guest VM
  - `src/components/NativeBslInterpreter.ts` — Procedural 60 FPS BSL in-vision interpreter Custom Element
  - `src/components/componentsFlow.ts` — Unified S-Expression & AST stream coordinator
  - `src/components/player/` — Pure vanilla TypeScript player overlay and drawer modules
- `src/css/`
  - `src/css/custom.css` — Global styling, high-contrast mode, zero-CLS rules, and low-bandwidth/Data-Saver hardware rules
- `src/data/`
  - `src/data/curriculumRegistry.ts` — Curriculum standard catalog
  - `src/data/curriculumPacks.ts` — Pre-bundled curriculum pack definitions
  - `src/data/complianceCaveats.ts` — Translations and local AI caveats
  - `src/data/lessons.ts` — Lesson metadata
  - `src/data/questions.ts` — Question data structures
- `src/engine/`
  - `src/engine/aicaller.ts` — Unified on-device Chrome Prompt API / Gemini Nano client
  - `src/engine/fastEndpoint.ts` — Substrate gateway for dynamic imports
  - `src/engine/hypervisor.ts` — Hypervisor host coordinating off-main-thread worker execution
  - `src/engine/operational-language.ts` — Supported language state and event emitter
  - `src/engine/universalDomTranslator.ts` — Live DOM translation engine
  - `src/engine/EdgeCognitiveEngine.ts` — Local cognitive engine
- `src/pages/`
  - `src/pages/index.ts` — Home portal dashboard & curriculum stream browser
  - `src/pages/media-player.ts` — AST Vector Media Player, Diagnostics drawer & EPP Telemetry Test Bed
  - `src/pages/practice-lab.ts` — Practice lab with real-time on-device feedback
  - `src/pages/learning-zone.ts` — Interactive learning zone & lesson viewer
  - `src/pages/profile.ts` — Student offline mastery profile & badges
  - `src/pages/curriculum-studio.ts` — Overseas curriculum importer & CSV editor
  - `src/pages/teacher-beacon.ts` — Local WebRTC peer-to-peer classroom sync
  - `src/pages/settings.ts` — Settings, PWA status, Nano AI consent, and Low-Bandwidth Data Saver
  - `src/pages/licensing.ts` — Perpetual free licensing declaration for Catholic schools & emerging nations
  - `src/pages/privacy.ts` — Zero-cloud leakage privacy policy
  - `src/pages/blog.ts` — News and updates
  - `src/pages/not-found.ts` — 404 handler
- `src/services/`
  - `src/services/dataSaverStore.ts` — Ultra-low bandwidth & battery saver controller
  - `src/services/offlineSync.ts` — One-click curriculum pre-cacher for offline learning
  - `src/services/curriculumPackStore.ts` — Custom curriculum packs storage in IndexedDB
  - `src/services/dbStore.ts` — IndexedDB local state store
  - `src/services/jotter-db.ts` — Local student exercise jotter
- `src/utils/`
  - `src/utils/sexprParser.ts` — S-Expression AST parser for curriculum logic
  - `src/utils/swfAstParser.ts` — Client-side SWF (FWS/CWS/ZWS LZMA) to pure-SVG/AST transpiler entry point
  - `src/utils/swf/` — 6 modular SWF parser submodules (bitstream/LZMA, shapes/morphs, bitmaps/fonts/sounds, ABC/AVM2, timelines/sprites, SVG/AST emission)

## Static Assets (`static/`)
- `static/manifest.json` — PWA Web App Manifest
- `static/sw.js` — Service worker script (Cache-first offline strategy)
- `static/worker.html` — Sandboxed neural worker guest VM iframe daemon
- `static/nano-map.ast` — Curriculum knowledge graph compiled in Lisp-like S-Expressions
- `static/player/` — Standalone AST Vector Player (`ast-engine.js`, `site-gestures.js`, `player-gestures.ast`, `ast-lazy-loader.js`) plus modular lazy peer SWF micro-VMs (`ast-swf-shared.js`, 7 `ast-avm1-*.js`, 7 `ast-avm2-*.js`)
- `static/manifests/`
  - `static/manifests/rag-index.json` — Complete local search & RAG index of all curriculum lessons
  - `static/manifests/lessons/*.json` — Pre-compiled JSON curriculum units
- `static/img/` — Favicons, app icons, and logos
- `static/js/webrtc-agent.js` — Local peer-to-peer data channel agent
- `static/patterns/` — S-Expression question templates (.ast)

## Scripts (`scripts/`)
- `scripts/generate-sitemap.mjs` — Google Search Console Sitemap 0.90 & HTTP-200 self-canonical route/cartridge shell generator
- `scripts/compile-oak-manifest.cjs` — Ingests and compiles Oak curriculum into offline manifests
- `scripts/generate-icons.py` — Vector logo and favicon asset generator
- `scripts/setup-sdk.js` — Scaffolds local `@school-ai/edge-runtime` package
