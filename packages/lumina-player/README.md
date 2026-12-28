# @wwwebucation/lumina-embed

Zero-dependency drop-in Web Component SDK (`<lumina-player>` / `<ast-player>`) and **Action Tuple v2** contract for embedding the standalone `@wwwebucation/lumina-player` (`static/player/`) pure-SVG interactive media runtime on any website, LMS (Moodle, Canvas, Blackboard), or air-gapped offline bundle.

- **~3 KiB gzipped** standalone embed loader (0 framework dependencies)
- **Instant SVG Poster Facade** (`poster="..."`) — 0 KB player JS fetched until click or scroll
- **Strict Origin & Sandbox Isolation** — validates `event.source`, `event.origin`, URLs, and iframe `sandbox` tokens
- **Compact Action Tuple v2 RPC** — drive variables, highlights, camera, slides, and narration in 1 compact call (~65–75% fewer tokens than verbose JSON tool calls)

---

## 1. Drop-In HTML Embed (Zero-Bloat Poster Facade)

```html
<script src="https://YOUR-HOST/player/ast-embed.js" defer></script>

<lumina-player
  id="ohms-lab"
  src="https://YOUR-HOST/cartridges/electric-circuits.astb"
  poster="https://YOUR-HOST/cartridges/electric-circuits.svg"
  poster-label="Launch Ohm's Law Lab"
  theme="light"
  aspect="5/3">
</lumina-player>
```

> Legacy `<ast-player>` tags remain 100% supported as an alias.

### Supported HTML Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `src` | — | URL to `.astb`, `.ast`, or single-file `.ast.svg` cartridge |
| `preset` | — | Registered preset ID hosted on the player origin |
| `manifest` | — | Optional external cartridge manifest URL |
| `player-url` | `./index.html` | Override player runtime URL |
| `poster` | — | Static `.svg` / image preview shown before iframe hydration |
| `poster-label` | `"Launch Interactive Lab"` | Accessible launch button text on the poster facade |
| `poster-alt` | `"Interactive vector preview"` | Accessible `alt` text for the poster preview image |
| `lazy` | `"click"` *(when `poster` set)* | `"click"` (hydrate on interaction), `"visible"` (`IntersectionObserver`), or `"eager"` |
| `theme` | `"dark"` | `"dark"` or `"light"` |
| `aspect` | `"16/10"` | CSS `aspect-ratio` preserving 0.000 CLS |
| `lang` | `"en"` | Initial BCP-47 language code |
| `sandbox` | `"allow-scripts allow-same-origin"` | Allowlisted iframe sandbox flags (`allow-top-navigation` is stripped) |

---

## 2. Action Tuple v2 & Compact State API

All RPC methods automatically hydrate the poster facade if needed, queue commands until `PLAYER_READY`, and resolve with correlated `requestId` responses.

```ts
const player = document.querySelector<LuminaPlayerElement>('#ohms-lab')!;

// Option A: Compact S-expression Action Tuple v2 string (minimal tokens for AI agents)
const res = await player.dispatchTuple(
  '(:act :var "voltage" 12 :highlight "#resistor" :say "Voltage set to 12 volts")'
);

// Option B: Structured TypeScript spec (serialized to Action Tuple v2 automatically)
const res2 = await player.dispatchTuple(
  { vars: { voltage: 9, resistance: 3 }, highlight: '#ammeter', say: 'Current is 3 amps' },
  { animate: true }
);

// Compact state snapshot (~10x smaller than raw DOM/AST dumps)
const state = await player.getCompactState();
console.log(state?.vars, state?.progress);
```

### Imperative Controls & Governance

```ts
player.play();
player.pause();
player.reset();
player.seek(0.5);
player.setVar('voltage', 6);
player.setLanguage('es');
player.setGesturePolicy('exam'); // 'standard' | 'exam' | 'readonly' | 'motor-assist'
player.interrupt();              // Preempts active AI narration/choreography
```

---

## 3. Lifecycle Events

Every event is emitted with a canonical `lumina-*` name and a backward-compatible `ast-*` alias:

| Event | Detail |
| --- | --- |
| `lumina-hydrated` | `{ src }` when a poster facade transitions to the live iframe |
| `lumina-ready` | Engine ready payload once the cartridge boots |
| `lumina-state` | Variable updates (`VAR_CHANGED`), state snapshots, and playback changes |
| `lumina-checkpoint` | Pupil quiz/checkpoint answer telemetry (`CHECKPOINT_ANSWERED`) |
| `lumina-subtitle` | Active narration/caption text (`SUBTITLE_UPDATE` / `SPEECH_START`) |
| `lumina-error` | Cartridge parse or runtime error payloads |

---

## 4. Wire Protocol (`postMessage` Summary)

| Direction | `type` | Payload / Reply |
| --- | --- | --- |
| Host → Player | `EXEC_ACTION_TUPLE` | `{ tuple, animate?, requestId }` → replies `EXEC_ACTION_RESULT` |
| Host → Player | `GET_ENGINE_STATE` | `{ includeSvgBytes?, requestId }` → replies `ENGINE_STATE_RESPONSE` |
| Host → Player | `SET_VAR` / `SEEK` / `PLAY` / `PAUSE` / `RESET` | Direct deterministic state controls |
| Host → Player | `SET_GESTURE_POLICY` | Enforces `standard`, `exam`, `readonly`, or `motor-assist` policy |
| Host → Player | `SET_LANGUAGE` | Synchronizes captions and localized UI strings |
| Player → Host | `PLAYER_READY`, `VAR_CHANGED`, `CHECKPOINT_ANSWERED` | Signed by iframe `contentWindow` and verified against `targetOrigin` |
