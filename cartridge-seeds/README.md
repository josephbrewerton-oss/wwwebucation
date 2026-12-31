# Standalone AST Cartridge Seed Kit (`cartridge-seeds/`)

Copy this folder into a **separate GitHub repository** (for example `nicheframes-cartridges`) to author, version, and host interactive SVG + AST + `.astb` cartridges independently of the main player codebase.

- **Zero Engine Duplication**: This repo holds *only* tiny `.svg`, `.ast`, `.astb`, and `manifest.json` files (~15–30 KB each). Every engine improvement made in the main player automatically benefits these cartridges.
- **Zero Unnecessary Bandwidth**: Cartridges are downloaded **on demand** only when a visitor opens a widget on your website.

---

## Contents

| File | Purpose |
| :--- | :--- |
| [`../static/cartridges/tuples.md`](../static/cartridges/tuples.md) | Authoritative Pure-Lisp + Flash-harvested AST grammar specification (single source of truth; copy alongside when exporting this folder standalone). |
| `manifest.json` | Federated catalog index consumed by the player's `?manifest=...` query parameter. |
| `seed-frame-starter.svg` | Pure W3C SVG visual skin for the **Bespoke Picture Frame & Mount Visualiser** seed. |
| `seed-frame-starter.ast` | Pure-Lisp zero-JS behavioral source (true 45° mitred rails, presets, mount/moulding sliders, double mount, bottom weighting, glazing glare toggle, live mm readout). |
| `seed-frame-starter.astb` | Pre-compiled binary bytecode generated from `seed-frame-starter.ast` for instant (< 1 ms) offline boot. |

---

## Hosting on GitHub Pages (Free + CORS Ready)

1. Create a new GitHub repository and copy the contents of this folder into its root (or `docs/`).
2. Enable **Settings → Pages → Deploy from branch (`main`)**.
3. Load any cartridge on demand inside your hosted Lumina Vector Player:
   - **Drop-in Web Component SDK (recommended — zero iframe boilerplate, strict sandbox + chromeless embed)**:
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
   - **Raw chromeless `<iframe>` embed (strips all portal/educational chrome down to the pure SVG stage)**:
     ```html
     <iframe
       src="https://<player-host>/player/index.html?src=https://<user>.github.io/<repo>/seed-frame-starter.astb&embed=1&theme=light"
       width="100%"
       height="520"
       style="border:0; border-radius:12px;"
       sandbox="allow-scripts allow-same-origin"
       loading="lazy"
     ></iframe>
     ```
   - **Full federated catalog dropdown**:
     ```
     https://<player-host>/player/index.html?manifest=https://<user>.github.io/<repo>/manifest.json&embed=1
     ```
   - **Offline / Shop-Counter Tablet**: Open the `.svg` + `.ast` (or `.astb`) directly via the player's **Open…** button or **Export Applet (`.ast.svg`)** into a single self-contained file.

---

## Authoring a New Cartridge

1. Duplicate `seed-frame-starter.svg` and `seed-frame-starter.ast` to `<new-slug>.svg` and `<new-slug>.ast`.
2. Update `:id`, `:title`, and `:stage` in `<new-slug>.ast` (keep all logic Pure-Lisp — follow [`../static/cartridges/tuples.md`](../static/cartridges/tuples.md)).
3. **Reuse built-in skills & vault assets first**: Activate any of the 27 declarative player skills in one line via `(:use-skill "<id>" ...)` — including `slide-deck`, `hotspot-diagram`, `interactive-map` (lazy-loaded via `site-gestures-map.js`), `scenario-quiz`, `drag-match`, `stage-drop-zone`, `jigsaw-puzzle`, `aim-target`, `storybook-reader`, and `save-slots` — stamp any of the 19 built-in `:shapes` primitives (or reusable `"vault:<id>"` shapes, `patch:`/`melody:` audio, and skills stored in the local IndexedDB v9 `assets_vault`), or compose zero-JS `:sequence`, `:chord` (with automatic Motor-Assist lowering), `:when`/`:do`, and lazy `:entity-pool` / `:collide` / `:grid` / `:clip-timeline` primitives.
4. Test live by dragging both files into the player window (or clicking **Open…**). External embeds automatically enforce `strictSandbox` and support host-driven `SET_GESTURE_POLICY` presets (`standard`, `exam`, `readonly`, `motor-assist`). Locally saved cartridges and `vault:` assets can also sync peer-to-peer across classroom devices over WebRTC (`ast-webrtc-bus.js`).
5. Optional: compile `<new-slug>.ast` to `<new-slug>.astb` using the player's **Studio → Save Remix As → Save `.astb`** button (or `npx tsx -e "import fs from 'fs'; import { compileAstTextToBytecode } from './src/utils/astBytecode'; fs.writeFileSync('cartridge-seeds/<new-slug>.astb', compileAstTextToBytecode(fs.readFileSync('cartridge-seeds/<new-slug>.ast','utf8')));"`) for instant (< 1 ms) binary boot.
6. Add an entry for `<new-slug>` to `manifest.json` and push to GitHub.

---

## Drop-In Legacy & Document Format Imports (Strictly Lazy, Pure SVG)

In addition to native `.svg` + `.ast` / `.astb` cartridges, the host player's **Open / Import** bar accepts:
- **`.epub` (EPUB2/EPUB3)**: Compiled at import time directly into native zero-JS pure-SVG `storybook-reader` + `save-slots` AST (`0 KB` runtime overhead, full BSL signing, TTS & 3-slot offline bookmarks).
- **`.ssd` / `.dsd` / `.bas` / `.bbc` (+ optional local `.rom`)**: Auto-detects **BBC BASIC II** vs **Classic/GW-BASIC/School BASIC** (`ast-bbc-{basic,vm}.js`, `23.79 KB gz`) and lazy-loads the clean-room 151-opcode **MOS 6502 & BBC Model B** co-processor (`ast-bbc-6502.js`, `9.78 KB gz`, 2.00 MHz `tick(dt)` clock, 1 MHz 6522 VIA timers, 50 Hz PAL VSync, Pure-SVG Screen RAM + optional browser-local BYO-ROMs).
- **`.p8.png` / `.p8` (PICO-8)**: Steganographic PNG & Lua source importer backed by the strictly lazy CSP-safe pure-SVG PICO-8 runtime (`ast-pico8-{lua,vm}.js`, `<= 16` RLE `<path>` flush).
- **`.swf` (Flash AS1/AS2/AS3)**: Intent-first static lifter into native `.astb` where possible, falling back to lazy pure-SVG AVM1/AVM2 peer stacks with automatic `DefineSound` audio lifting.
- **`.mp3` / `.wav` / `.ogg` / `.m4a`**: Browser-native Audio Intent Lifter extracting compact procedural Web Audio `patch:`/`melody:` capsules (`0 KB` bundled audio).
- **`.imscc` (IMS Common Cartridge, offline sidecar)**: Offline zero-telemetry course archive lifter (`src/utils/imscc/` + `scripts/audit-imscc.ts`) converting manifests, HTML sections, QTI 1.2/2.x items, and sanitized SVGs into typed AST nodes and SVG stage frames with explicit air-gap stubs (`external-link`, `missing-remote-resource`, `lti-launch`).
