# WWWebucation · Lumina Player, Lumina Sign & St Joseph's Sample Curriculum — Dual-Licensing Charter

Copyright (c) 2026 Joseph Brewerton  
Inspired by St Joseph's, Fishponds (Bristol), Canon Gregory, Father Jerome Ajakaiye, and the Diocese of Clifton.

---

## 1. Layered Licensing Architecture (Four Clear Buckets)

To make `.ast` / `.astb` a frictionless open media standard for educators, publishers, and AI tooling while protecting the runtime, sign-language interpreter, and flagship curriculum from proprietary enclosure, this repository uses a clear four-layer licensing split:

| Asset Layer | Scope | Licence |
| :--- | :--- | :--- |
| **1. Engine, Lumina Player, Lumina Sign & SDKs** | Lumina Player (`static/player/`), Gesture VM, `.astb` binary compiler, clean-room pure-SVG Flash (`.swf`), PICO-8 & BBC Micro/6502 runtimes, WASM BIOS, **Lumina Sign** (Procedural BSL, Makaton & ASL Interpreter, `src/surfaces/bsl/`), and Host Portal SPA (`src/`) | **Dual: GNU AGPLv3 (Track A) OR Commercial Licence (Track B)** |
| **2. Format Spec, Schema & Starter Templates** | `.ast` / `.astb` grammar specifications (`docs/AST_PLAYER_SPECIFICATION.md`, `static/player/schema/*`) and minimal starter templates (`src/services/skillTemplateRegistry.ts`) | **MIT License** |
| **3. User-Authored & Third-Party Cartridges** | Any `.ast`, `.svg`, `.astb`, or converted media authored or loaded by teachers, students, institutions, or commercial publishers | **100% Author's Own Rights** *(Explicit Cartridge Content Exception — never tainted by AGPLv3)* |
| **4. 99-Module St Joseph's Sample Library** | The bundled reference curriculum cartridges (`static/cartridges/*`) showcasing UK National Curriculum STEM, phonics, geography, and humanities | **CC-BY-SA 4.0 (Track A) OR Commercial Licence (Track B)** *(plus OGL v3.0 attribution where Oak National Academy data is referenced)* |

---

## Track A: The Humanitarian & Open Commons (Free in Perpetuity)

### 1. Software, Engine & SDK Code: GNU Affero General Public License v3.0 (AGPLv3)
All core open-source engine code, compilers, gesture VM modules, clean-room compatibility runtimes (SWF, PICO-8, BBC BASIC/6502, EPUB, IMSCC), **Lumina Sign** procedural BSL/Makaton/ASL interpreter components, and host SPA code are licensed under the **GNU Affero General Public License, Version 3 or later (`AGPL-3.0-or-later`)**:

* **100% Free for Education & Humanitarian Use:** Permitted for free, unencumbered use by all state schools, Catholic dioceses, parishes, prison education units, educational charities, teachers, pupils, home learners, universities, and schools in emerging economies (OECD DAC list).
* **Copyleft Reciprocity Clause (Section 13):** Any individual or entity modifying this software or operating a modified version across a computer network (including hosted LMS platforms, SaaS applications, or digital signage networks) **must** make the complete corresponding source code available under GNU AGPLv3 unless licensed under Track B.
* **Anti-Enclosure Shield:** Commercial third parties are barred from packaging, embedding, rebranding, or enclosing the engine or SDKs behind closed proprietary paywalls without executing a separate Track B Commercial Licence.

### 2. `.ast` / `.astb` Format Spec, JSON Schema & Starter Templates: MIT License
The declarative `.ast` / `.astb` language specification, JSON Schemas (`static/player/schema/`), and the minimal starter templates (`src/services/skillTemplateRegistry.ts`) are licensed under the **MIT License**. Anyone—including commercial publishers, open-source authors, and AI tools—may implement, extend, generate, and distribute tools targeting the `.ast` / `.astb` format without copyleft obligations.

### 3. Explicit Cartridge Content Exception (Third-Party Author Ownership)
Authoring, compiling, hosting, or playing `.ast`, `.svg`, or `.astb` cartridges with Lumina Player does **not** make your cartridge content a derivative work of the AGPLv3 engine. All third-party and user-authored cartridges remain **100% the intellectual property of their respective authors** under whatever open or proprietary terms those authors choose.

### 4. Bundled 99-Module St Joseph's Sample Library: CC-BY-SA 4.0 + OGL v3.0
* **Sample Curriculum Cartridges (`static/cartridges/*`):** Original interactive artwork, diagrams, circuits, maps, decodable storybooks, and quiz packs in the bundled 99-module reference library are licensed under **Creative Commons Attribution-ShareAlike 4.0 International (CC-BY-SA 4.0)** for Track A use, or available under **Track B Commercial** terms for proprietary redistribution without ShareAlike obligations.
* **Upstream Curriculum Frameworks (OGL v3.0):** Curriculum trajectories, syllabi sequences, and objective question mappings incorporate public sector information licensed under the **UK Open Government Licence v3.0 (OGL v3.0)** in alignment with Oak National Academy materials.
* **Religious Formation & Public Domain Works:** Liturgical walkthroughs, catechetical guides, Sacraments, and Catholic Sanctuary materials are maintained in public educational trust for parishes and Catholic educational bodies worldwide, free of charge. Classical plays (Shakespeare) and traditional Latin/Douay-Rheims liturgical texts are in the public domain.

---

## Track B: Enterprise Commercial & Industrial Licence

Track B is required for commercial enterprises, ad-tech platforms, out-of-home media operators, proprietary learning management systems (LMS), and commercial publishers wishing to:

1. **Bypass AGPLv3 Copyleft Obligations:** Embed Lumina Player, clean-room compatibility runtimes (`.swf`, `.p8`, BBC BASIC/6502), the **Lumina Sign** (Procedural BSL/Makaton/ASL Interpreter) SDK, or the white-label portal into closed-source, proprietary software products or SaaS services without open-sourcing their own application; OR
2. **Relicense Bundled Sample Cartridges Commercially:** Redistribute or adapt modules from the 99-module St Joseph's sample curriculum library inside proprietary commercial courseware without CC-BY-SA 4.0 ShareAlike terms; OR
3. **Deploy on Commercial & Industrial Fleets:** Embed or execute the runtime within commercial digital signage hardware, Digital Out-of-Home (DOOH) billboard fleets, retail kiosks, transit media systems, or programmatic advertising networks; OR
4. **Secure Commercial SLAs & Custom Engineering:** Obtain guaranteed vendor SLAs, custom reskinning, enterprise indemnification, and direct technical integration support.

---

## 2. Commercial Proceeds, Cost Recovery & Charitable Governance

Commercial exploitation under Track B operates on an **Enterprise Cost-Recovery and Mission-Endowment Model** governed directly by the copyright holder (**Joseph Brewerton**):

### A. Priority Developer Cost Recovery & Operational Maintenance
Prior to any charitable distributions, gross commercial revenues generated under Track B shall first be applied to:
1. **Full Development Cost Recovery:** Reimbursing and amortising the historical capital investments, development hours, testing infrastructure, and out-of-pocket research and development (R&D) expenditure incurred by the author in architecting and maintaining the engine;
2. **Fair Remuneration & Engineering Retainers:** Compensating the author and core maintainers with fair commercial fees, director salaries, and professional service retainers for technical support, upgrades, and platform management;
3. **Operational & Legal Reserves:** Covering direct trading overheads, corporation taxes, intellectual property protection, hosting, and commercial insurance reserves.

### B. Creator-Directed Endowment & Charitable Allocations
All net surplus profits realised from Track B commercial licensing following operational expenses and developer cost recovery shall be allocated at the direct instruction and sole discretion of the copyright holder (**Joseph Brewerton**) to support:

1. **Parish & Diocesan Support (St Joseph's, Fishponds):** Capital works, parish maintenance, community outreach, and liturgical resources for **St Joseph's Catholic Church, Fishponds (Diocese of Clifton)**;
2. **Educational Access & Digital Inclusion:** Sponsoring zero-cost refurbished Chromebooks, tablets, and solar-powered edge hardware kits for disadvantaged students and Catholic schools in under-resourced communities and developing nations;
3. **Curriculum Localisation:** Financing dialect and language translations of interactive vector learning units for emerging economies.

---

## 3. Commercial Enquiries & Contracting

To negotiate enterprise fleet terms, custom DOOH integration licenses, or proprietary closed-source deployment rights under Track B, contact:

**Joseph Brewerton**  
Bristol, England  
Email: `joseph.brewerton@gmail.com`