<!--
Copyright (c) 2026 Joseph Brewerton
Licensed under GNU AGPLv3 / Commercial Dual-License.
-->
### 🚀 [Open St Joseph's Curriculum Portal Live](https://josephbrewerton-oss.github.io/wwwebucation/)

# ⚡ St Joseph's Edge Learning Engine & AST Vector Suite

> **0-Dependency Developing-World Teaching Aid & Deterministic Vector Media Platform**  
> Powered by Native Web Standards (Zero React, **Vite `^8.3.6`**, **TypeScript `^5.6.3`**), the UK National Curriculum (Oak National Academy), Chromium Prompt API (Gemini Nano), bespoke `.astb` Bytecode Compilers, and Native SVG Vector Primitives.

[![Lighthouse Desktop](https://img.shields.io/badge/Lighthouse_Desktop-99%2F100-brightgreen)](https://pagespeed.web.dev/)
[![Lighthouse Accessibility](https://img.shields.io/badge/Accessibility-96%2F100-brightgreen)](https://pagespeed.web.dev/)
[![Best Practices](https://img.shields.io/badge/Best_Practices-100%2F100-brightgreen)](https://pagespeed.web.dev/)
[![SEO](https://img.shields.io/badge/SEO-100%2F100-brightgreen)](https://pagespeed.web.dev/)
[![Agentic Browsing](https://img.shields.io/badge/Agentic_Browsing-2%2F2-brightgreen)](https://pagespeed.web.dev/)
[![Privacy](https://img.shields.io/badge/Privacy-Zero_Data_Egress-blue)](#-privacy--statutory-safeguarding)
[![License: Dual AGPLv3 / Commercial](https://img.shields.io/badge/License-AGPLv3%20%2F%20Commercial-purple.svg)](#-licensing--terms)

---

## 🎯 Vision & Overview

Traditional EdTech and AI tutoring platforms rely on centralized cloud infrastructure, charging £5–£20 per student/month to offset API compute bills. This creates deep digital divides in bandwidth-constrained, emerging, and underfunded educational environments.

Dedicated to St Joseph and created in the spirit of the Catholic Church’s preferential option for the poor, the **St Joseph's Engine** rejects modern web bloat and cloud dependency. By pairing quantized local neural inference via **Chromium Built-in AI (Gemini Nano)** with a deterministic, compiled binary bytecode VM (`.astb`) driving native SVG primitives, it delivers infinite, curriculum-aligned practice drills, Socratic tutoring, and 60 FPS interactive cartridges at **£0.00 marginal compute cost**—with zero network egress, complete offline capability, and a verified 99/100 Lighthouse performance rating on static hosting.

---

## 🏗️ Discrete Tri-System Architecture & Build Toolchain

Designed as a **0-dependency developing-world teaching aid**, the platform separates execution into **three discrete, independently deployable subsystems** rather than a monolithic framework bundle:

1. **Host Portal SPA (`src/`)**: Native Web Standards & Web Components (`<app-shell>`, zero React), bundled via **Vite `^8.3.6`** (Rolldown / esbuild) and **TypeScript `^5.6.3`** with custom plugins (`astSceneAutoFinder`, `vite-raw-ast`, `non-blocking-css`).
2. **AST Vector Player & Pure Gesture VM (`static/player/`, v2.6.0)**: Completely standalone `< 35 KB` core (`ast-engine.js`, `site-gestures.js`, `player-gestures.ast`, `player-ui.js`) with **0 runtime dependencies**, plus modular on-demand pure-SVG Flash `.swf` peer stacks (`ast-swf-shared.js`, `ast-avm1-*.js`, `ast-avm2-*.js`) lazy-loaded via `ast-lazy-loader.js`. Executes any `.ast` / `.astb` cartridge generically with zero hardcoded scene IDs or cartridge selectors. Interactive manifesto available at `/docs/lumina-architecture.ast` (`/player?preset=lumina-architecture`).
3. **Procedural 3D BSL / Makaton In-Vision Interpreter (`src/components/NativeBslInterpreter.ts`)**: Discrete, zero-video SVG skeletal vector avatar (`<native-bsl-interpreter>`) driven by `/lexicons/bsl-signs.ast` and synchronized over `bslGlobalStore` / `postMessage` (`SPEECH_BOUNDARY`, `TOGGLE_BSL`).

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                             BROWSER RUNTIME                             │
│                                                                         │
│   ┌────────────────────────────────┐    ┌───────────────────────────┐   │
│   │    Stateless Shell / Host      │◄──►│    IndexedDB Storage      │   │
│   │ (Zero-Dep Harness / Web Comp)  │    │ (Curriculum VFS & Cache)  │   │
│   └───────────────┬────────────────┘    └───────────────────────────┘   │
│                   │                                                     │
│                   │ Hypercall Event Bus & Cartridge Loader              │
│                   ▼                                                     │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                     S-Expression Compiler                       │   │
│   │    Declarative AST  ──►  Bespoke Binary Bytecode (.astb)        │   │
│   └───────────────────────────────┬─────────────────────────────────┘   │
│                                   │                                     │
│                   ┌───────────────┴───────────────┐                     │
│                   ▼                               ▼                     │
│   ┌──────────────────────────────┐ ┌────────────────────────────────┐   │
│   │      On-Device Inference     │ │      WASM Substrate VM Core    │   │
│   │  • Tier 1: Gemini Nano API   │ │  • Linear Memory Evaluator     │   │
│   │  • Tier 2: WebLLM Fallback   │ │  • Deterministic 60 FPS Clock  │   │
│   │  • Tier 3: AST Logic Rules   │ │  • Zero-Heap Direct Mutation   │   │
│   └───────────────┬──────────────┘ └────────────────┬───────────────┘   │
│                   │                                 │                   │
│                   └────────────────┬────────────────┘                   │
│                                    │                                    │
│                                    ▼                                    │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                 Native SVG Vector Display Target                │   │
│   │  • :Sim   - Continuous kinematics, LQR balance & ray telemetry  │   │
│   │  • :Slide - Discrete pedagogical decks, CST virtues, rubrics    │   │
│   │  • :Film  - Deterministic time curves & multilingual subtitles  │   │
│   │  • Optical filters, scanlines, and phosphor tube geometries     │   │
│   └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
Key Architectural Pillars
Compiled Binary Bytecode (.astb) & WASM VM: Declarative Lisp-style S-expressions compile directly down to a packed binary bytecode format (.astb). Evaluated inside a compact, zero-dependency WASM virtual machine that bypasses dynamic AST traversal, GC pressure, and framework reconciliation cycles during 60 FPS animation loops.

Multi-Modal Scene Execution Engine:

:Sim (Continuous Dynamic State): Real-time physical kinematics (e.g., Inverted Pendulum LQR balance, CRT beam physics) locked to a continuous 60 FPS 
Δt ticker.

:Slide (Discrete Exploratory Decks): Event-driven pedagogical units (e.g., Catholic Social Teaching, Liturgical Postures) that decouple user reflection from continuous clock drift.

:Film (Linear Narrative Choreography): Monotonically locked timelines (
t∈[0.0,1.0]) synchronized with speech synthesis and multilingual subtitle tracks.

Pure Vector Hardware & CRT Emulation: Full hardware vector simulation (such as the MOS 6502 BBC Micro Model B) rendered purely via native SVG primitives, Bézier curves, radial gradients, and phosphor-glow filters. Zero heavy Canvas/WebGL runtime allocations; deterministic visual hydration and instant hot-patching of visual assets directly in the DOM.

3-Tier On-Device Inference Hierarchy:

Tier 1 (Chromium Prompt API): Native, zero-heap Gemini Nano neural inference acting as a real-time state synthesizer and Socratic dialogue tutor.

Tier 2 (WebLLM via WebGPU): Local shader inference (SmolLM2-360M-Instruct-q4f16_1-MLC) with automatic memory probing for unsupported browsers.

Tier 3 (Deterministic S-Expression Synthesizer): Sub-5ms procedural rule engine executing offline without GPU or neural dependencies.

Decentralized Virtual Console & Self-Mounting Cartridges: Operates as a completely air-gapped, stateless execution console with 0 bytes transmitted to remote servers. Includes 82 canonical compiled vector cartridges (2.5 KB to 25 KB) self-declaring coordinates (:mount "/curriculum/..."), subject tags (:section), and access levels (:tier), including the **150-in-1 Electronic Project Lab** (`electronic-project-lab`, featuring 10 DC/AC/Radio/Digital circuits, a universal 8-pin ZIF DIP IC socket with 6 swappable classic ICs `NE555`/`CD4017`/`LM386`/`LM741`/`74HC00`/`74HC74`, and an interactive `WIRING SEQ` checklist), Design & Technology modular brick engineering (`modular-bricks`), real-time vehicle kinematics (`vector-racing`), and five illustrated UK DfE decodable phonics storybooks. Cold starts in under 15 ms using < 8 MB RAM with zero external audio assets.

Zero-Bloat Documentation & On-Device PDF 1.4 Engine (0 KB Static PDFs): Synthesizes A4 classroom lab sheets, 10-project electronics wiring manuals, multi-cartridge Subject Booklets (with cover + Table of Contents + consolidated Teacher Answer Keys), and a 5-chapter Technical Architecture Dossier directly on the learner's device from existing `.astb`/`.ast` + `.svg` sources. Supports native vector `@media print`, 1-click offline `.pdf` binary downloads via a zero-dependency pure-TypeScript PDF 1.4 writer (`microPdfWriter.ts`, ~4.7 KB gzipped lazy chunk, 0 KB embedded fonts), and 45-language on-device translation (`self.Translator` + offline lexicons with `translate="no"` protection for pinouts, IC codes, and formulas).

Analytic 3D Ray-Math & Symbolic Spatial Telemetry (Zero-GPU): Replaces heavy vision frames and video streams with compact S-expression tokens ((:ray-hit :target "#coil-core" :dist 4.2 :norm [0.0 1.0 0.0])). CPU-bound analytic geometry (< 15 KB JS) providing exact spatial hit-testing for real-time robotic and scientific kinematics.

Decoupled, Headless AST Vector Player (< 35 KB core, v2.6.0): Framework-agnostic runtime (@stjosephs/ast-vector-player) built as a pure schema-driven VM (`ast-engine.js` + `site-gestures.js` + `player-gestures.ast` declarative skills & generic press-and-hold key/pointer loop), with lazy peer AVM1 & 164-opcode AVM2 JIT Flash `.swf` execution in pure SVG. Distributable as a headless engine, drop-in embed, LMS iframe (Canvas/Moodle/Google Classroom), or a single self-contained air-gapped .html bundle (< 45 KB) executable from a USB drive.

Live Engine Performance Profiler & Diagnostics: Built-in `ASTProfiler` overlay with real-time rolling sparkline, sub-0.2 ms AST VM compute measurement, frame budget headroom tracking, and an interactive `⚡ Diagnostics` drawer displaying 60 FPS loop stability and WASM 7-page linear memory pool utilization.

Real-Time British Sign Language (BSL) & Shakespeare Globe Suites: Procedural, vector-driven BANZSL 2-handed signing overlays with 60 FPS Hermite spline co-articulation and Document PiP support. Mathematically accurate 1599 Bankside Globe Theatre 3D stage geometry with spoken iambic pentameter metronomes and multi-branch dramaturgy.

🤖 Machine Dossiers & Interactive Architecture Show & Tell
/docs/lumina-architecture.ast: Interactive 4-chapter Show & Tell Manifesto cartridge (`:type "Slide"`), loadable directly via `/player?preset=lumina-architecture` or `/player.html?src=/docs/lumina-architecture.ast` (and compilable into a 5-chapter A4 Technical Dossier PDF on-device via the Player's **📄 Lab Sheet / PDF** drawer).

/llms.txt: Concise machine context following the /llms.txt standard for fast agent retrieval.

/llms-full.txt: Exhaustive technical dossier detailing the full 82-cartridge catalog, AST grammar, zero-bloat on-device PDF/Booklet engine, modular pure-SVG SWF runtime, and dual-track architecture.

/robots.txt: Explicit permissions for search crawlers and AI agents (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.).

/sitemap.xml: Standard XML sitemap indexing all public routes and curriculum cartridges.

/sitemap.ast: Deterministic Lisp S-Expression sitemap and cartridge URI registry.

/player/scenes.manifest.json: Machine-readable index of all production cartridges.

📊 Performance & Benchmarks
Audited on production builds via Google PageSpeed Insights:

Metric	St Joseph's Engine Audit	Legacy Cloud EdTech Baseline
Performance	99 / 100	~44 / 100
Accessibility	96 / 100	~100 / 100
Best Practices	100 / 100	~100 / 100
SEO	100 / 100	~85 / 100
Agentic Browsing	2 / 2 (Pass)	0 / 2
Marginal Compute Cost	£0.00	£5–£20 / student / mo
Data Egress	0 Bytes	Continuous API Streaming
🔒 Privacy & Statutory Safeguarding
Zero Telemetry: No pupil profiles, student queries, voice recordings, or behavioral telemetry leave the client browser.

Local Sandboxed Processing: Socratic dialogues, dynamic grading, and physics mutations stay strictly within browser memory and local IndexedDB tables (EdgeLearningEngineDB).

Statutory Compliance: Inherently compliant with UK GDPR (Article 25 Data Protection by Design & Default), the Data Protection Act 2018, the ICO Children's Code, and KCSIE guidelines. Multi-Academy Trusts can deploy immediately with zero DPO procurement overhead.

🚀 Getting Started
Prerequisites
Node.js: v20.0.0 or higher

Build Toolchain: **Vite `^8.3.6`** (Rolldown / esbuild `^0.28.1`), **TypeScript `^5.6.3`** (Zero React, 0 UI framework bloat)

Chromium-based browser (optional on-device AI): Built-in AI flags enabled (`chrome://flags/#optimization-guide-on-device-model` and `chrome://flags/#prompt-api-for-gemini-nano`).

Installation
Bash
git clone [https://github.com/josephbrewerton-oss/wwwebucation.git](https://github.com/josephbrewerton-oss/wwwebucation.git)
cd wwwebucation
npm install
Local Development
Bash
# Start local development server (port 3000)
npm run dev
Verification & Test Suites
Bash
# Run End-to-End AST & Manifest Determinism Test Suite
npm run test:ast

# Run Cross-Subject Question Simulation Harness
npm run test:simulations

# Run Physical Simulation Engine & Invariant Harness
npm run test:invariants

# Run Whiteboard Stylus Ink Serialization Harness
npm run test:ink

# Run Procedural BSL Interpreter Test Suite
npm run test:bsl

# Regenerate bytecode, manifests, WebMCP prompt-specs, and signed checksums after editing cartridges
npm run sync:cartridges

# Run Cartridge Integrity & Deterministic Board-Game / Pure S-Expr Regression Suites
npm run test:integrity && npm run test:games
Production Build & Distribution
Bash
# Build optimized static production bundle
npm run build

# Export clean-room, zero-source public release (/dist-public-release)
npm run export:dist
🗺️ Roadmap & Field Testing
[x] On-device Prompt API integration & Hypercall dispatch engine

[x] Developmental prompt calibration across UK Key Stages (KS1–KS4)

[x] Super Teacher Nano on-device Socratic tutor with Web Speech API

[x] Complete Oak National Academy curriculum mapping (402 lesson units)

[x] Offline IndexedDB caching and fallback synthesis

[x] AST Vector Media Player with W3C Document PiP and 3D spatial engine

[x] Analytic 3D Ray-Math & Symbolic Spatial Telemetry Subsystem (Zero-GPU)

[x] Native Smartboard Stylus Pen Layer with quadratic Bézier smoothing

[x] Legacy Adobe Flash (.swf) binary transcompiler to SVG + AST

[x] Peer-to-peer WebRTC classroom sync (TeacherBeaconPage)

[x] Discrete execution runtime modes (:Sim, :Slide, :Film)

[ ] Field trial deployment across low-connectivity test environments (Nigeria Pilot)

[ ] Dynamic WASSCE / JAMB curriculum mapping layer

## 📚 Documentation & Policies

- **Technical Specs:** [AST Player Specification](./docs/AST_PLAYER_SPECIFICATION.md) · [WASM Architecture Contract](./docs/WASM_ARCHITECTURE_CONTRACT.md) · [ASTB Binary Roadmap](./docs/ASTB_BINARY_ROADMAP.md) · [Cartridge Creation Guide](./docs/CARTRIDGE_CREATION_GUIDE.md) · [AST Tuple Grammar](./static/cartridges/tuples.md)
- **Standalone Player:** [Player README](./static/player/README.md) · [Player Licensing](./static/player/LICENSING.md) · [Schema Spec](./static/player/schema/SPECIFICATION.md)
- **Governance & Standards:** [Dual-Licensing Charter (`LICENSE.md`)](./LICENSE.md) · [Commercial / MAT SLA](./docs/B2B_MAT_SLA.md) · [Contributing](./CONTRIBUTING.md) · [Security Policy](./SECURITY.md) · [Accessibility Statement](./ACCESSIBILITY.md)

## ⚖️ Licensing & Terms
Contact: joseph.brewerton@gmail.com  
Full charter: [LICENSE.md](./LICENSE.md)

1. **Engine, Lumina Player & SDKs (Dual Licensing — `AGPL-3.0-or-later OR Commercial`)**
   - **Track A — The Humanitarian Commons (GNU AGPLv3):** Free in perpetuity for state schools, Catholic dioceses, parishes, prison education units, educational charities, and emerging economies. Includes a copyleft network reciprocity clause preventing proprietary commercial enclosure without a Track B licence.
   - **Track B — Enterprise Commercial Licence:** For commercial LMS vendors, proprietary EdTech providers, DOOH/kiosk fleets, or multi-academy trusts requiring closed-source embedding, white-label redistribution, sample-library relicensing, and custom SLAs.

2. **`.ast` / `.astb` Format Spec, JSON Schema & Starter Templates (`MIT License`)**
   - The declarative `.ast` / `.astb` specification (`docs/AST_PLAYER_SPECIFICATION.md`), JSON Schemas (`static/player/schema/`), and minimal starter templates (`src/services/skillTemplateRegistry.ts`) are licensed under the **MIT License** so anyone—or any AI tool—can target the format with zero copyleft friction.

3. **User-Authored Cartridges (Explicit Cartridge Content Exception — `100% Author-Owned`)**
   - Authoring, compiling, hosting, or playing your own `.ast`, `.svg`, or `.astb` media with Lumina Player does **not** bring your content under AGPLv3. Authors and publishers retain full ownership and licensing control over their own cartridges.

4. **Bundled 89-Module St Joseph's Sample Library (`CC-BY-SA 4.0 OR Commercial` + `OGL v3.0`)**
   - Original interactive modules in `static/cartridges/` are licensed under **CC-BY-SA 4.0** for open educational use, or available under **Track B Commercial** terms for proprietary redistribution.
   - Curriculum frameworks, question structures, misconception taxonomies, and lesson sequences incorporate public educational datasets provided by Oak National Academy, used under the **Open Government Licence v3.0 (OGL v3.0)**:
     - **Attribution:** Contains public sector information licensed under the Open Government Licence v3.0. Sourced from Oak National Academy.
     - **Non-Endorsement:** This software is an independent platform and is not endorsed, sponsored, or certified by Oak National Academy or the UK Department for Education.
