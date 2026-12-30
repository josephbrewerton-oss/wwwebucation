# Lumina Player — Zero-Dependency Interactive Vector Cartridge Runtime

An ultra-lightweight, zero-dependency sandboxed vector animation and interactive cartridge engine by **WWWebucation** (one of three decoupled products alongside the St Joseph's Curriculum Portal and the Procedural BSL/Makaton Avatar — see [`../../docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md)). Originally built as an open-standard educational simulation runtime, **Lumina Player** is domain-agnostic and deployable across **Education & LMS iframes**, **Interactive Training & Compliance**, **Digital Signage (DOOH)**, **Interactive Kiosks**, and **Air-Gapped Offline Bundles**.

## Key Technical Properties
1. **Compact Binary Vector Runtime (0 External Dependencies)**: Core `ast-engine.js` is ~34.4 KiB gzipped (`ast-bytecode-decoder.js` ~11.3 KiB gz; `ast-parser.js` ~31.4 KiB gz when loading raw `.ast`), replacing multi-megabyte video blobs with ~8.8 KiB avg interactive `.astb` + `.svg` vector cartridges.
2. **Low Memory & 24/7 Stability**: Fixed 448 KiB (7-page) WASM linear memory pool for hot-loop kinematics with zero per-frame heap allocation—built for budget Chromebooks, Raspberry Pi, and ARM kiosk players.
3. **Infinite DPI Scaling**: 100% resolution-independent W3C SVG rendering scales cleanly from mobile screens to 8K displays.
4. **Reactive Parameters (`:vars` & `:bindings`)**: Live state updates via URL parameters, `postMessage`, or declarative gestures without re-rendering video.
5. **In-Stage Touch, Keyboard & Stylus Input**: Modular declarative Gesture VM (`player-gestures.ast` + `site-gestures*.js`) with 27 reusable skills, accessible keyboard sliders/grab-drag, Motor-Assist mode, and lazy quadratic Bézier whiteboard ink.
6. **Zero-Asset Procedural Audio**: Web Audio synthesis (clicks, chimes, waveforms, tones) with 0 bytes of external audio files.
7. **Universal LMS & Web Embed**: Embeds cleanly into Canvas, Google Classroom, Moodle, static sites, or single-file offline HTML bundles.
8. **Procedural BSL / Makaton Avatar Integration**: Syncs via `postMessage` (`SUBTITLE_UPDATE`, `SPEECH_BOUNDARY`, `TOGGLE_BSL`) with the discrete Procedural BSL/Makaton Interpreter (`<native-bsl-interpreter>`, zero video streams).
9. **Pure Schema-Driven VM (v2.7.0)**: Decoupled from the Vite `^8.4.6` host portal with zero hardcoded scene IDs or cartridge selectors. Heavy extensions—shared SVG primitives (`ast-primitives.js`), sandboxed Safe Mini-JS (`ast-script-vm.js`), interactive maps (`site-gestures-map.js`), whiteboard ink (`site-gestures-whiteboard.js`), pure-SVG Flash AVM1/AVM2 stacks (`ast-avm1-*.js`, `ast-avm2-*.js`), pure-SVG PICO-8 Lua VM (`ast-pico8-{lua,vm}.js`), and Clean-Room Zero-ROM BBC BASIC II / Classic BASIC + 6502 Model B peers (`ast-bbc-{basic,vm,6502}.js`)—are strictly lazy-loaded on demand.

## Directory Structure
```text
static/player/
├── index.html                    # Sandboxed HTML5 Player Shell (?preset=, ?src=, ?file=, ?hud=1)
├── player.css                    # Responsive, zero-CLS Dark/Light styling
├── ast-engine.js                 # Core VM runtime, clock, physics, & lifecycle
├── ast-parser.js                 # Single authoritative S-expression parser (shared with TS compiler)
├── ast-bytecode-decoder.js       # Binary .astb v1 decoder & T9000 expression loader
├── site-gestures*.js             # Modular declarative Gesture VM, skills, drag/input, lazy map & ink
├── player-gestures.ast           # Authoritative gesture defaults, universal keys & 27 built-in skills
├── ast-primitives.js             # Lazy 19-primitive shared SVG component catalogue
├── ast-script-vm.js              # Lazy capability-sandboxed Safe Mini-JS VM
├── ast-avm1-*.js / ast-avm2-*.js # Lazy pure-SVG Flash compatibility peer stacks
├── ast-pico8-{lua,vm}.js         # Lazy pure-SVG PICO-8 (.p8.png / .p8) Lua runtime
├── ast-bbc-{basic,vm,6502}.js    # Lazy pure-SVG BBC BASIC II / Classic BASIC & 6502 Model B runtime
├── ast-registry.js               # Scene catalog loader & ASTSceneRegistry
├── ast-compiler.js               # SlideScript & compact declarative compiler
├── ast-state-hex.js              # Hex state serialization for QR/P2P sync
├── ast-webrtc-bus.js             # Local WebRTC classroom beacon channel
├── player-ui*.js                 # Modular scrubber, controls, checkpoints & studio UI
├── wasm/                         # Fixed 7-page (448 KiB) linear memory WASM kernels (.wat/.wasm)
├── schema/                       # Formal AST Specifications & JSON Schema (draft-07)
│   ├── SPECIFICATION.md
│   └── ast-scene.schema.json
├── examples/                     # Sample .ast and .json scene payloads
├── package.json                  # Standalone package manifest (@wwwebucation/lumina-player)
└── README.md                     # Architecture, Embed Guide & postMessage API
```

*(Compiled sample `.astb` packs live in `static/bytecode/` and their 95 canonical `.ast` + `.svg` sources live in `static/cartridges/`.)*

## Interactive Architecture Show & Tell Document
Open the self-contained 4-chapter architectural paper (`static/docs/lumina-architecture.ast`) directly inside the standalone player:
```html
<iframe src="./player/index.html?src=/docs/lumina-architecture.ast" width="100%" height="520"></iframe>
```

## Embedding in an LMS (Canvas, Moodle, Google Classroom)
```html
<iframe 
  src="https://your-domain.com/player/index.html?preset=fractions&lang=en&autoplay=0" 
  width="100%" 
  height="500" 
  frameborder="0" 
  allow="fullscreen" 
  loading="lazy" 
  style="border-radius:12px; border:1px solid #1e293b;">
</iframe>
```

## Supported URL Parameters
| Parameter | Default | Description |
|-----------|---------|-------------|
| `preset`  | `fractions` | Preset ID (`fractions`, `solar-system`, `modular-bricks`, `vector-racing`, `pythagoras`, `lumina-architecture`, etc.) |
| `src` / `file` | `—` | External or relative `.ast`, `.ast.svg`, `.svg`, or `.json` asset URL (e.g., `/docs/lumina-architecture.ast`) |
| `lang`    | `en`    | Operational language code (`en`, `es`, `fr`, `de`, `it`, `pl`, `pt`, `uk`, `ar`, `la`) |
| `speed`   | `1.0`   | Playback speed multiplier (`0.25`, `0.5`, `1.0`, `1.5`, `2.0`) |
| `autoplay`| `0`     | Autoplay on load (`1` = yes, `0` = no) |
| `theme`   | `dark`  | Visual theme (`dark` or `light`) |
| `bsl`     | `0`     | Toggle British Sign Language (BSL) In-Vision interpreter overlay (`1` = on, `0` = off) |
| `hud`     | `0`     | Enable native `ASTProfiler` live FPS & VM latency HUD (`1` = on) |
| `hostOrigin` | auto | Validated HTTPS (or `localhost`) parent origin for cross-domain `postMessage` handshake (auto-populated by `ast-embed.js`) |

## Bi-Directional postMessage API Protocol
### Send Commands to iFrame:
```javascript
const playerWindow = document.getElementById('my-player-iframe').contentWindow;

// Play / Pause / Seek
playerWindow.postMessage({ type: 'PLAY' }, '*');
playerWindow.postMessage({ type: 'PAUSE' }, '*');
playerWindow.postMessage({ type: 'SEEK', progress: 0.5 }, '*');

// Change preset or language
playerWindow.postMessage({ type: 'SET_PRESET', preset: 'solar-system' }, '*');
playerWindow.postMessage({ type: 'SET_LANG', lang: 'es' }, '*');
playerWindow.postMessage({ type: 'SET_SPEED', speed: 1.5 }, '*');
playerWindow.postMessage({ type: 'SET_THEME', theme: 'light' }, '*');

// Toggle British Sign Language (BSL) In-Vision Interpreter
playerWindow.postMessage({ type: 'SET_BSL', enabled: true }, '*');
playerWindow.postMessage({ type: 'TOGGLE_BSL' }, '*');

// Inject dynamic AST scene
playerWindow.postMessage({ 
  type: 'LOAD_AST', 
  ast: { id: 'custom-scene', title: 'My Custom Scene', duration: 8.0, ... } 
}, '*');
```

### Receive Telemetry Events from iFrame:
```javascript
window.addEventListener('message', (event) => {
  if (event.data?.source !== 'ast-vector-player') return;

  switch (event.data.type) {
    case 'PLAYER_READY':
      console.log('Player initialized with presets:', event.data.presets);
      break;
    case 'TIME_UPDATE':
      console.log('Current progress:', event.data.progress);
      break;
    case 'KEYFRAME_REACHED':
      console.log('Milestone reached:', event.data.title, event.data.rule);
      break;
    case 'STATE_CHANGE':
      console.log('Playback state:', event.data.isPlaying);
      break;
  }
});
```

## 100% Standalone & Portable ("Drop-in Anywhere")
The `player/` folder is **completely decoupled** and self-contained:
- **Zero parent dependencies**: No imports from the parent application or `src/`.
- **Zero npm dependencies**: Pure vanilla web standards (HTML5, SVG, Web Speech API, CSS variables).
- **100% relative paths**: Works whether deployed at domain root (`/`), subfolder (`/assets/player/`), static CDN, LMS upload, or locally (`file:///`).
- **Offline & Zero-Egress**: Computes animations procedural in real-time with zero cloud calls and no analytics trackers.

### How to use this folder on ANY other website:
1. **Copy the folder**: Simply copy the `player` folder into your other project (e.g. `public/player/` or `assets/player/`).
2. **Option A: Embed as an iframe**:
   ```html
   <iframe src="./player/index.html?preset=solar-system&lang=en" width="100%" height="500" style="border:none; border-radius:12px;"></iframe>
   ```
3. **Option B: Load any `.ast` / `.svg` / `.json` document via URL**:
   ```html
   <iframe src="./player/index.html?src=/docs/lumina-architecture.ast" width="100%" height="520" style="border:none; border-radius:12px;"></iframe>
   ```
4. **Option C: Direct Headless or Full-Page**:
   Point your web server (Nginx, Apache, GitHub Pages, Cloudflare Pages, S3 bucket, or Vite `publicDir`) directly at the `player` directory. Opening `index.html` loads the complete player suite with full UI controls, 3D orbit, voice narration, mute/volume controls, and A4 print worksheet generators out-of-the-box.

---

## Versioning & Semantic Releases

This standalone distribution adheres to [Semantic Versioning 2.0.0](https://semver.org/):
- **Current Version**: `2.7.0`
- **Engine Runtime Constant**: `ASTVectorPlayerEngine.VERSION === '2.7.0'`
- **PONG & PLAYER_READY Events**: Returns `{ version: '2.7.0', license: 'AGPL-3.0-or-later' }` to parent iframes.

---

## Licensing & Legal Distribution Charter

This standalone player suite is distributed under an explicit **Dual-Licensing Charter**:

### Track A: GNU Affero General Public License v3.0 (AGPLv3)
- **SPDX**: `AGPL-3.0-or-later`
- **100% Free**: State schools, Catholic academies, teachers, pupils, and educational non-profits have unrestricted rights to use and embed this player in perpetuity.
- **Copyleft Network Reciprocity (Section 13)**: If you modify this player and host or serve it over a computer network (e.g., in a cloud LMS, hosted digital textbook, or SaaS platform), you **must** make the complete corresponding source code freely available to all remote users under AGPLv3.
- **Anti-Enclosure**: Proprietary entities cannot rebrand or paywall this engine without contributing source code back to the educational commons.

### Track B: Enterprise Commercial License
- For commercial EdTech vendors, private publishers, and LMS providers who require proprietary, closed-source integration without AGPLv3 copyleft or source-disclosure obligations.
- 100% of commercial license fees fund Chromebooks and solar digital educational hardware for disadvantaged pupils worldwide.
- Inquiries: `joseph.brewerton@gmail.com`

See [LICENSE](./LICENSE) and [LICENSING.md](./LICENSING.md) for full terms.

