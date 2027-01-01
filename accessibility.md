# Accessibility Statement

`wwwebucation` (Lumina Player, the procedural BSL Avatar, and the St Joseph's Curriculum sample deployment) is an open-source, offline-first educational platform and cartridge runtime. It is engineered around WCAG 2.2 AA accessibility targets, but has **not** undergone a formal, third-party WCAG conformance audit.

## Status & Scope
- **Verification status:** No independent third-party WCAG conformance audit has been completed. All WCAG references in code comments, documentation, or plans represent engineering targets rather than certified compliance.
- **Three-layer accessibility architecture:**
  - **Shared Shell & Foundation (`src/css/tokens.css`, `src/css/accessibility-and-print.css`, `src/components/PersistentAppShell.ts`):** Skip-to-main-content link, canonical keyboard and TV D-pad `:focus-visible` outlines (`--stj-focus-ring`), dark and high-contrast themes, font-size scaling (`100%` / `125%` / `150%`), dyslexia-friendly spacing ("Easy Read"), Irlen pastel reading tint overlays, `prefers-reduced-motion` support, and A4 classroom print stylesheets.
  - **Lumina Player (`static/player/`, `src/surfaces/player/`):** Declarative Gesture VM (`player-gestures.ast` + `site-gestures*.js`) with keyboard slider and Grab-Drag interactions, Motor-Assist sequential lowering for chords/holds, Host Gesture Policy envelopes, procedural audio sonification, and a full-bleed Stage Only mode.
  - **BSL Avatar (`src/surfaces/bsl/`):** Isolated in-vision SVG interpreter supporting BSL (BANZSL), Makaton, and ASL modes, 0.5×/0.75×/1× slow-motion review, camera focus zoom (Full / Face NMF / Hands), optical contrast filters (High Contrast, Hand Glow, Colour-Blind Safe, Invert), 4-corner docking, and W3C Document Picture-in-Picture. It is an educational learning aid and does not replace a qualified human sign-language interpreter or Deaf tutor.
  - **St Joseph's Sample Site (`src/surfaces/site/`):** Editorial typography (`65–75ch` reading measure), route-announcement live regions, and clean integration of the Lumina stage and BSL interpreter without leaking developer/engine chrome onto default curriculum pages.

## Supported Environments & Input
- Designed for modern desktop and mobile browsers (and offline PWA / air-gapped local bundles).
- Pointer, touch, stylus, keyboard, and TV remote ergonomics are actively maintained; some complex simulations and spatial cartridges still depend more heavily on direct pointer manipulation.

## Known Limitations
- **Per-cartridge variance:** Individual cartridges across the 99-module sample library—particularly experimental, retro-imported (SWF/PICO-8/BBC), or AI-assisted drafts—may have uneven screen-reader semantics or keyboard parity.
- **Visual/motion density:** Interactive physics, stereogram/depth views, and rapid animations can introduce strong visual shifts when reduced-motion or Data Saver modes are not enabled.
- **Regional sign variation:** Procedural BSL signs represent standard reference glosses and cannot capture every UK regional variant automatically.

## Reporting Barriers
- Open an issue in this repository describing:
  1. The layer, cartridge, or route affected
  2. Browser, OS, and assistive technology (if used)
  3. Expected vs. actual behavior (and any helpful workaround)
- **Response expectations:** As a solo-maintained open-source project, triage is best-effort—acknowledgement and practical workarounds are prioritized over fixed SLA timelines.

## Maintenance & Ownership
- Maintained by the repository owner (`josephbrewerton-oss`). Update this statement whenever shell accessibility controls, surface boundaries, or verification status change.
