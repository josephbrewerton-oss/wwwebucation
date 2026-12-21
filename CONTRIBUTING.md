# Contributing Guidelines

Thank you for your interest in contributing. This project is built as a **sovereign educational appliance**—engineered with strict mechanical sympathy to deliver 60 FPS simulations on budget hardware (e.g., Celeron/ARM Chromebooks) within a 448 KB WASM memory budget.

Because this platform functions more like an embedded fantasy console than a conventional web app, all contributions must respect our core architectural invariants.

---

## 1. Non-Negotiable Invariants

Before writing or submitting code, ensure your changes adhere to these rules:

1. **Zero Dynamic Allocation in Hot Loops:**
   * No `new Object()`, array spreading, closures, or dynamic string parsing inside animation/physics tick loops (`requestAnimationFrame`).
   * Hot-loop state must read from and write to pre-allocated typed buffers (`Float32Array`).
2. **Fixed Memory Footprint:**
   * Total WASM linear memory is constrained to **448 KB**. Contributions must not expand memory pages without formal architectural approval.
3. **Zero External Runtime Dependencies:**
   * Do not add runtime `npm` packages, external WebGL/canvas libraries (e.g., Three.js), or CDN references. The host SPA initial entry JS bundle must remain `< 20 KiB` gzipped (enforced at build time).
4. **Air-Gap & Zero Telemetry Integrity:**
   * Zero network calls, telemetry beacons, or external asset fetching are permitted at runtime. Cartridges must execute cleanly under `file://` or in completely offline environments.
5. **Universal Interface Contract:**
   * All interactive actuation must conform to the 4-slot generic action tuple protocol:
     `(:seek <keyframe>)`, `(:highlight <id>)`, `(:var <reg> <val>)`, `(:say "<text>")`.

---

## 2. The Cartridge Pipeline Workflow

Modifying or adding an interactive simulation involves a synchronized toolchain:

```text
[scene.svg] (Vector Geometry & Semantic IDs)
    +
[scene.ast] (Declarative S-expression bindings, skills & metadata)
    │
    ▼ (scripts/compile-ast-bytecode.ts via shared static/player/ast-parser.js)
[scene.astb] (Packed Binary Bytecode Cartridge + Static SVG/Script Audit)
    │
    ▼
[Lumina Player: ast-engine.js + WASM] (Zero-GC Execution @ 60 FPS)
```

* **Do not edit compiled output:** Never manually edit generated `.astb`, manifest, `prompt-specs.json`, or checksum files.
* **Single-Command Regeneration & Verification:** Whenever you intentionally add or modify any `.ast` / `.svg` cartridge (or gesture profile), run:
  ```bash
  npm run sync:cartridges && npm run audit:cartridges && npm run test:integrity && npm run test:games
  ```
  This atomically regenerates gesture profiles, binary `.astb` bytecode, scene/Oak manifests, compact `prompt-specs.json`, signed SHA-256 checksums, and service-worker digests, and validates SVG targets and Safe Mini-JS scripts.
* **ID Alignment:** Every animated or interactive entity in `scene.svg` must possess a semantic `id` directly addressed by bindings or gestures in `scene.ast`.
* **Test Suites:** All automated verification and invariant suites live under `tests/` and run via `npm test` / `npm run test:extended`.

---

## 3. How to Submit Contributions

1. **Open an Issue First:**
   * For any substantive changes to kinematics, compiler logic, or memory layout, open an issue describing the mathematical and architectural implications before submitting a PR.
2. **Run Performance & Frame Audits:**
   * Test your branch on low-spec hardware or a throttled CPU profile (4x–6x slowdown in DevTools).
   * Verify that Garbage Collection allocation profiles remain flat during active simulation playback.
3. **Accessibility Verification:**
   * Ensure new visual nodes retain semantic SVG descriptions and that textual transcripts (`:say`) are properly synchronised for assistive outputs.

---

## 4. Dual-Licensing & Contributor Licence Agreement (CLA)

This repository is dual-licensed under **Track A (GNU AGPLv3)** and **Track B (Enterprise Commercial Licence)** (see `LICENSE.md`).

To preserve clean intellectual property provenance for both open-source and commercial licensing:

1. **Original Work Confirmation:** By submitting a Pull Request, you confirm that your contribution is your own original work (or that you hold full legal authority to submit it) and is not encumbered by conflicting third-party copyrights or employer IP claims.
2. **Dual-Licensing Permission (CLA):** Before any external Pull Request can be merged into core engine, compiler, or signing-runtime modules, contributors must grant the copyright holder (**Joseph Brewerton**) a perpetual, worldwide, non-exclusive, royalty-free licence to distribute, sublicence, and re-licence the contribution under both **GNU AGPLv3** and **Track B Commercial Licence** terms.
3. **Standalone Community Cartridges:** Educational `.ast` / `.svg` cartridges submitted strictly as public curriculum packs may remain under AGPLv3 / OGL v3.0 without commercial relicensing where explicitly marked in the Pull Request.

