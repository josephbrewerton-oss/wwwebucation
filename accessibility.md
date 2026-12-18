# Accessibility Statement

`wwwwebucation` is an experimental, open-source sandbox and cartridge runtime (maps, educational readers, physics simulations, and interactive prototypes) rather than a certified production learning platform.

## Status & Scope
- **Verification status:** This repository has **not** undergone a formal, third-party WCAG conformance audit. Any WCAG references in issues or plans represent aspirational targets, not verified compliance.
- **Architecture note:** The core runtime uses a decoupled gesture/interaction spine with Canvas, SVG, and cartridge-specific rendering. Accessibility support can vary between individual cartridges.

## Supported Environments & Input
- Designed primarily for modern desktop and mobile browsers serving the GitHub Pages build.
- Pointer, touch, and keyboard ergonomics are tracked as ongoing engineering work; some interactive canvases, spatial views, or experimental cartridges may rely heavily on direct manipulation.

## Known Limitations
- **Per-cartridge variance:** Older or rapidly iterated cartridges (including AI-assisted drafts) may lack full screen-reader semantics, keyboard traps/shortcuts, or consistent contrast.
- **Visual/motion density:** Simulations, SVG stages, and stereogram/depth experiments can introduce high visual contrast shifts or motion.
- **Manifest/build drift:** Occasional build or checksum mismatches can temporarily affect deployed cartridge states.

## Reporting Barriers
- Open an issue in this repository describing:
  1. The cartridge or route affected
  2. Browser, OS, and assistive technology (if used)
  3. Expected vs. actual behavior (and any helpful workaround)
- **Response expectations:** As a solo-maintained sandbox, triage is best-effort—acknowledgement and workarounds are prioritized over fixed SLA timelines.

## Maintenance & Ownership
- Maintained by the repository owner (`josephbrewerton-oss`). Update this file when core shell accessibility guarantees or reporting channels change.
