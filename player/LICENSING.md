# Lumina Player (`@wwwebucation/lumina-player`) — Standalone Licensing Charter

**Package**: `@wwwebucation/lumina-player`  
**Version**: `2.7.0`  
**Runtime License**: `AGPL-3.0-or-later` OR Commercial  
**Format Spec & Schema License (`schema/`)**: `MIT`  
**SPDX-License-Identifier**: `AGPL-3.0-or-later`  

---

## 1. Dual-Track Licensing Overview

The **Lumina Player Runtime** (*"Bring your media to life, your way."*) is distributed under an explicit **Dual-Licensing Model** designed to keep the `.ast` / `.astb` media standard completely open for authors while protecting the engine from closed commercial enclosure:

```
┌────────────────────────────────────────────────────────────────────────┐
│            @wwwebucation/lumina-player (Standalone Runtime)            │
├───────────────────────────────────┬────────────────────────────────────┤
│ Track A: Humanitarian Commons     │ Track B: Commercial License        │
│ • GNU AGPLv3 (Free in perpetuity) │ • Proprietary Closed-Source        │
│ • Schools, prisons, charities     │ • Commercial LMS & EdTech vendors  │
│ • Copyleft network reciprocity    │ • Digital Signage & DOOH Networks  │
│ • Format spec & schemas: MIT      │ • Interactive AdTech & Display Ads │
│ • Author cartridges: 100% yours   │ • Kiosk Hardware & Automotive OEM  │
└───────────────────────────────────┴────────────────────────────────────┘
```

### Track A: GNU Affero General Public License v3.0 (AGPLv3)
- **Zero Cost**: Permitted for free use by state schools, Catholic academies, dioceses, prisons, colleges, educational charities, and pupils worldwide.
- **Network Reciprocity (Section 13)**: Any institution or developer modifying this player and hosting it as a SaaS or web service must make the complete corresponding source code freely accessible to all remote users.
- **Copyleft Anti-Enclosure**: Ensures that community improvements and engine bug fixes remain in the public commons.

### Format Specification & Schemas: MIT License
- The `.ast` / `.astb` format grammar and JSON Schema files under `static/player/schema/` are licensed under the **MIT License**, allowing unrestricted creation of compilers, converters, editors, and AI authoring tools.

### Track B: Enterprise Commercial License
- For commercial organizations wishing to integrate Lumina Player into closed-source, proprietary platforms without being bound by AGPLv3 copyleft or source-disclosure requirements.
- **Target Commercial Verticals**:
  1. **Digital Signage & DOOH Networks**: Low-power ARM / Android / Raspberry Pi / BrightSign display players, digital menu boards, transit arrival screens, and giant LED displays running 24/7 without memory leaks.
  2. **Programmatic AdTech & Rich-Media Networks**: Sub-45 KB interactive, IAB-compliant HTML5 display units with real-time dynamic feed injection.
  3. **Interactive Retail Kiosks & Wayfinding**: Touchscreen directories, product configurators, and automated checkout terminals requiring zero-latency touch and zero-asset audio synthesis.
  4. **Commercial LMS & EdTech Platforms**: Closed-source proprietary courseware and commercial textbook publishers.
- Enquiries: `joseph.brewerton@gmail.com`

---

## 2. Using Lumina Player Legally (Cartridge Content Exception)

1. **Embedding via iFrame (No Modifications)**:
   Embedding `player/index.html` unmodified into your educational website, intranet, or classroom portal is permitted under AGPLv3.
2. **Modifying the Player Code**:
   If you alter `ast-engine.js`, `site-gestures.js`, `ast-arcade-runtime.js`, `ast-compiler.js`, or `player-ui.js` and serve it over a network, you must release your modified player code under AGPLv3 or acquire a Track B Commercial Licence.
3. **Authoring Cartridges (`.svg` / `.ast` / `.astb`) — Explicit Content Exception**:
   Cartridges, slides, maps, simulations, and media authored or compiled for Lumina Player remain **100% the intellectual property of their authors** under whatever open or proprietary terms those authors choose. Running or distributing your own `.ast` / `.astb` content on Lumina does **not** place your content under AGPLv3.

---

## 3. Clean-Room Compatibility & Trademarks

- Lumina Player's optional compatibility runtimes (BBC Micro / BBC BASIC / 6502, PICO-8, Flash SWF, EPUB) are clean-room implementations and include **zero third-party ROMs, BIOS binaries, character ROM bitmaps, or copyrighted software**. Optional user-supplied ROMs (BYO-ROM) remain strictly local in the user's browser and are never distributed with Lumina Player.
- BBC, Acorn, PICO-8, Flash, and other third-party names are trademarks of their respective owners and are referenced solely for nominative compatibility. Lumina Player is an independent project and is not affiliated with or endorsed by the BBC, Acorn, Lexaloffle, or Adobe.

For the full multi-layer licensing charter covering **Lumina Player**, **Lumina Sign** (Procedural BSL/Makaton/ASL Interpreter), and the St Joseph's sample curriculum, see [`LICENSE.md`](../../LICENSE.md).

