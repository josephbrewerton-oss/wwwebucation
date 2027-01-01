<!--
Copyright (c) 2026 Joseph Brewerton
Licensed under GNU AGPLv3 / Commercial Dual-License.
-->

# WWWebucation

**Zero-dependency, offline-first educational web platform built for low-bandwidth schools, developing regions, and air-gapped environments.**

Live showcase: **[josephbrewerton-oss.github.io/wwwebucation](https://josephbrewerton-oss.github.io/wwwebucation/)**

[![License: AGPLv3 / Commercial](https://img.shields.io/badge/License-AGPLv3%20%2F%20Commercial-blue.svg)](#licensing)
[![Runtime Dependencies: 0](https://img.shields.io/badge/Runtime_Dependencies-0-brightgreen.svg)](./package.json)
[![Privacy: Zero Data Egress](https://img.shields.io/badge/Privacy-Zero_Data_Egress-brightgreen.svg)](#privacy--safeguarding)

---

## Three Distinct Layers

This repository maintains **three decoupled layers** engineered to work together or standalone without cloud backends, external CDNs, or runtime npm dependencies:

| Layer | Location | Role | Measured Footprint (gzipped) |
| --- | --- | --- | --- |
| **1. Lumina** *(Main Product & Runtime)* | `packages/lumina-player/`, `packages/edge-runtime/`, `static/player/`, `src/surfaces/player/`, `hypervisor.html`, `src/engine/` | Domain-agnostic interactive vector cartridge VM (`.ast` + `.svg` / compiled `.astb` binary bytecode), declarative Gesture VM, fixed 448 KiB WASM pool, Cartridge Studio, and lazy Flash/PICO-8/BBC/EPUB extensions. | **34.4 KiB** engine + **14.8 KiB** core parser + **11.3 KiB** `.astb` decoder + **4.05 KiB** Embed SDK (lazy extensions loaded on demand) |
| **2. Lumina Sign** *(Procedural BSL, Makaton & ASL Interpreter)* | `src/surfaces/bsl/`, `static/lexicons/bsl-signs.ast` | Isolated, 3D-projected SVG skeletal interpreter for British Sign Language (BANZSL), Makaton, and ASL with Hermite spline co-articulation, slow-motion review, collapsible options tray, and Document PiP—replacing sign-language video streams with vector kinematics. | **113.96 KiB** lazy chunk + **50.2 KiB** lexicon (`0 B` on initial boot) |
| **3. St Joseph's Curriculum** *(Flagship Sample Deployment)* | `src/surfaces/site/`, `data/curriculum/`, `static/cartridges/` | Swappable `ContentPack` editorial deployment hosting 99 UK National Curriculum & Catholic Sanctuary cartridges, offline PWA cache, teacher tools, and an on-device PDF 1.4 worksheet/booklet generator. | **18.24 KiB** entry JS + **8.63 KiB** shared CSS (`< 20 KiB` JS / `< 12 KiB` CSS hard-enforced) |

For system diagrams, surface boundaries, and the compilation/versioning pipeline, see **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)**.

---

## Why This Exists

Conventional interactive EdTech platforms ship multi-megabyte framework bundles, stream video/audio assets, and depend on cloud AI APIs that cost £5–£20 per student per month. That excludes rural schools, metered mobile connections, and air-gapped environments such as prison education units.

WWWebucation replaces video and heavy client frameworks with **declarative SVG + S-expression cartridges** compiled into compact binary bytecode (`.astb`), paired with procedural Web Audio, procedural SVG sign language, and optional on-device AI via Chromium's Prompt API (Gemini Nano) with deterministic offline fallbacks.

- **Complete 99-module sample library:** Pre-compiled `.astb` bytecode + inline `.svg` stages (~4–9 KiB average per interactive simulation, game, or decodable storybook).
- **Zero ongoing data use once cached:** The Service Worker (`static/sw.js`) pins assets to a content-addressed `MANIFEST_HASH`, enabling full offline operation with 0 bytes of cloud egress.
- **Zero runtime npm dependencies:** `package.json` ships `"dependencies": {}` and enforces strict `< 20 KiB` gzipped entry JS, `< 12 KiB` gzipped entry CSS, and `< 5 KiB` Embed SDK budgets at build time.

---

## Cartridge Compilation & Verification Pipeline

Cartridges are authored as declarative `.ast` + `.svg` pairs in `static/cartridges/` and compiled into versioned binary `.astb` files in `static/bytecode/`:

1. **Single Shared Parser:** Both the runtime player and the TypeScript bytecode compiler parse `.ast` sources through the same frontend (`static/player/ast-parser.js`).
2. **Static Linting & Cross-Validation:** `npm run audit:cartridges` and the compiler verify SVG target IDs (across bindings, gestures, scopes, ledgers, motions, and all 19 shared vector primitives) and lint Safe Mini-JS `(:script ...)` blocks for syntax balance, sandboxed globals, and missing function calls.
3. **Incremental Bytecode Compilation:** `scripts/compile-ast-bytecode.ts` emits 16-byte-header `ASTB v1` binaries with ranked string tables, T9000 expression bytecode, and ASI-safe script compaction—cached by SHA-256 fingerprint (~32 ms warm rebuilds across 99 cartridges).
4. **Cryptographic Signing:** Every `.ast`, `.svg`, and `.astb` artifact is hashed into `static/cartridge-checksums.json` and sealed into the Service Worker manifest digest.

---

## Quick Start

### Prerequisites

- **Node.js** `>= 20.0` (toolchain: **Vite `8.4.6`**, **TypeScript `^5.6.3`**, **WABT**)
- Optional for on-device AI tutoring: Chromium with built-in Prompt API flags enabled.

### Install & Run Locally

```bash
git clone https://github.com/josephbrewerton-oss/wwwebucation.git
cd wwwebucation
npm install
npm run dev
```

The development server listens on `http://localhost:3000`.

### Common Commands

```bash
# Recompile .astb bytecode, manifests, prompt specs, SHA-256 checksums, and SW digest
npm run sync:cartridges

# Static audit of all 99 cartridges (SVG targets, schemas, Safe Mini-JS scripts)
npm run audit:cartridges

# Type-check with TypeScript
npm run lint

# Run core verification suite (bytecode parity, paths, manifests, questions, SWF, ink, invariants, BSL, integrity, games, roadmap)
npm test

# Run extended parity & security suites
npm run test:extended

# Production build (runs full sync, WASM build, Vite bundle with <20 KiB JS / <12 KiB CSS guards, and sitemap)
npm run build

# Export clean-room static distribution
npm run export:dist
```

---

## Repository Structure

```text
.
├── hypervisor.html           # Lumina edge hypervisor / guest VM host entry
├── packages/                 # Standalone packages (@wwwebucation/lumina-player, edge-runtime)
├── src/
│   ├── css/                  # Shared primitive tokens (tokens.css), shell styles, a11y/print, lazy route CSS
│   ├── engine/               # Core hypervisor, cartridge verifier/linter, math/question & prompt engines
│   ├── packs/                # Swappable ContentPack registry (lumina-core, st-josephs)
│   ├── router.ts             # Domain-agnostic micro-router with three-layer surface classification
│   ├── shared/               # Shared shell pages (home switcher, settings, news, governance)
│   └── surfaces/
│       ├── player/           # Layer 1: Lumina Player host workbench, drawers & Cartridge Studio
│       ├── bsl/              # Layer 2: Isolated BSL/Makaton/ASL SVG skeletal interpreter & PiP
│       └── site/             # Layer 3: St Joseph's Curriculum sample deployment pages & services
├── data/curriculum/          # Layer 3: Oak National Academy & St Joseph's curriculum datasets
├── static/
│   ├── player/               # Layer 1: Standalone Lumina Player runtime, Gesture VM, WASM kernels & schemas
│   ├── cartridges/           # 99 canonical source cartridges (.ast + .svg)
│   ├── bytecode/             # Compiled binary cartridges (.astb)
│   ├── lexicons/             # Layer 2: Procedural BSL / Makaton sign lexicon (bsl-signs.ast)
│   └── sw.js                 # Offline Service Worker bound to MANIFEST_HASH
├── scripts/                  # Build, bytecode compilation, manifest, checksum, and audit CLIs
├── tests/                    # Verification, invariant, bytecode, pack, BSL, SWF, and game suites
└── docs/                     # Architecture, specifications, WASM contract, and licensing docs
```

---

## Privacy & Safeguarding

- **Zero Telemetry & Zero Data Egress:** No student profiles, answers, voice input, or behavioral analytics leave the browser.
- **Local-Only State:** Progress, vaults, and offline caches remain strictly inside browser memory and local IndexedDB (`EdgeLearningEngineDB`).
- **Designed for UK Schools:** Aligned with UK GDPR (Article 25 Data Protection by Design & Default), the Data Protection Act 2018, the ICO Children's Code, and KCSIE safeguarding expectations.

---

## Documentation & Policies

- **Architecture & Specs:** [Architecture Overview](./docs/ARCHITECTURE.md) · [AST Player Specification](./docs/AST_PLAYER_SPECIFICATION.md) · [WASM Architecture Contract](./docs/WASM_ARCHITECTURE_CONTRACT.md) · [ASTB Binary Roadmap](./docs/ASTB_BINARY_ROADMAP.md) · [Cartridge Creation Guide](./docs/CARTRIDGE_CREATION_GUIDE.md)
- **Standalone Lumina Player:** [Player README](./static/player/README.md) · [Player Licensing](./static/player/LICENSING.md) · [Schema Spec](./static/player/schema/SPECIFICATION.md) · [Interactive Architecture Deck](/player?preset=lumina-architecture)
- **Governance:** [Dual-Licensing Charter (`LICENSE.md`)](./LICENSE.md) · [Commercial / MAT SLA](./docs/B2B_MAT_SLA.md) · [Contributing](./CONTRIBUTING.md) · [Security Policy](./SECURITY.md) · [Accessibility Statement](./accessibility.md)

---

## Licensing

Contact: `joseph.brewerton@gmail.com` · Full terms: **[`LICENSE.md`](./LICENSE.md)**

1. **Engine, Lumina Player, Lumina Sign & SDKs (`AGPL-3.0-or-later OR Commercial`)**
   - **Track A (GNU AGPLv3):** Free in perpetuity for state schools, Catholic dioceses, parishes, prison education units, charities, and open-source use.
   - **Track B (Commercial Licence):** Available for proprietary LMS embedding, white-label redistribution, DOOH/kiosk fleets, and custom SLAs.
2. **`.ast` / `.astb` Format Spec, JSON Schema & Starter Templates (`MIT License`)**
   - Open format specifications and starter templates are MIT-licensed for frictionless third-party and AI authoring.
3. **User-Authored Cartridges (`100% Author-Owned`)**
   - Authoring, compiling, or running your own cartridges with Lumina Player does not place your content under AGPLv3.
4. **Bundled 99-Module St Joseph's Sample Library (`CC-BY-SA 4.0 OR Commercial` + `OGL v3.0`)**
   - Original cartridges in `static/cartridges/` are licensed under **CC-BY-SA 4.0** (or Track B Commercial).
   - Curriculum structures incorporate public-sector educational datasets from Oak National Academy under the **Open Government Licence v3.0 (OGL v3.0)**; this project is independent and not endorsed by Oak National Academy or the UK Department for Education.
5. **Trademarks & Clean-Room Compatibility Notice**
   - Optional compatibility runtimes (BBC Micro / BBC BASIC / 6502, PICO-8, Flash SWF, EPUB) are independent, clean-room implementations that ship **zero copyrighted third-party ROMs, BIOSes, fonts, or software**.
   - All third-party product names (including BBC, Acorn, PICO-8, and Flash) are the trademarks of their respective owners and are used strictly for descriptive compatibility; this project is not affiliated with, sponsored by, or endorsed by the BBC, Acorn, Lexaloffle, or Adobe.

