# Niche Frames (`www.nicheframes.co.uk`) — Standalone AST/SVG Framing Widgets Plan

## 1. Objective & Separation Boundary

Build a suite of **ultra-lightweight, zero-dependency, pure W3C SVG + AST** interactive framing tools for **Niche Frames (Bristol — Zetland Road & Church Road)** using the Lumina AST Vector Player runtime.

- **Strictly Unregistered / Decoupled from Curriculum**: These files are **not** registered in the St Joseph's / wwwebucation curriculum catalog (`scenes.manifest.json`, `cartridge-checksums.json`, or `manifest.oak.json`). They remain standalone `.svg` + `.ast` pairs (or exported single-file `.ast.svg` / `.astb` capsules) specifically for commercial website and shop-counter use.
- **Zero-Bloat Commercial Advantage**: Typical web frame configurators require 2–10 MB of React/Three.js/WebGL bundles or paid SaaS subscriptions. Pure SVG + AST widgets deliver **15–35 KB** interactive visuals that boot in < 50 ms on mobile 4G, require **zero backend servers**, and run **100% offline** on a counter tablet during customer consultations.

---

## 2. Proposed Widget Suite (What Is Possible Right Now)

### Widget 1 (Flagship): Interactive Bespoke Frame & Mount Visualiser
**Customer problem solved**: Customers struggle to picture mount proportions (especially bottom-weighted mounts and double mounts), moulding width relative to print size, and final outer frame dimensions before ordering.

- **Pure-Lisp State (`:vars` & `:computed`)**:
  - Artwork dimensions (`artW`, `artH` in mm) with one-tap presets: **A5, A4, A3, A2, A1**, plus Niche Frames **Fotofit** standard photo sizes (`6×4"`, `7×5"`, `10×8"`, `12×8"`, `16×12"`).
  - Mount controls: `mountWidth` (0–120 mm), `bottomWeight` toggle (+10–15 mm optical bottom weighting), `doubleMount` toggle + `innerReveal` (3–8 mm accent slip), and `floatMount` mode (deckle-edge art raised on spacer shadow).
  - Moulding controls: `mouldingWidth` (15–65 mm) and finish swatch selector (**Natural Oak, Black Ash, White Obeche, Warm Pine, Brushed Aluminium, Antique Gilt**).
  - Mountboard & wall swatches: **Snow White, Antique Cream, Conservation Warm Grey, Charcoal, Deep Navy** + wall backdrop switcher (**Gallery White, Heritage Sage, Slate Blue, Warm Plaster, Exposed Brick**).
  - Live **exact outer frame size** calculation:
    ```lisp
    outerW = (+ artW (* 2 mountW) (* 2 mouldingW) (- (* 2 rebateOverlap)))
    outerH = (+ artH (* 2 mountW) (if bottomWeight 12 0) (* 2 mouldingW) (- (* 2 rebateOverlap)))
    ```
  - Optional **Guide Price Estimator** calculated deterministically in Pure-Lisp from perimeter length (moulding band), glass/mount area (`m²`), and glazing tier—clearly labelled *"Guide estimate — visit Zetland Rd or Church Rd for exact quote"*.
- **Pure SVG Visual Architecture**:
  - True **45° mitred corner polygons** (4 separate top/right/bottom/left moulding rails with directional wood-grain SVG patterns and bevel highlights so the grain runs authentically along every side as dimensions change!).
  - Crisp **45° inner mount bevel** (`stroke` + inner drop shadow on the aperture) and recessed shadow depth for double mounts and float mounts.
  - Sample artwork switcher (Fine Art Giclée Landscape, Watercolour Botanical, Monochrome Portrait, Framed Sports Shirt).
- **Target Footprint**: ~18–24 KB SVG + ~8–10 KB AST (~6 KB `.astb`).

---

### Widget 2: Museum Glass vs. Standard Glass — Interactive Glare & UV Simulator
**Customer problem solved**: Explaining why anti-reflective / 99% UV conservation museum glass costs more than standard 2 mm float glass is hard with static text, yet obvious the moment customers see reflections disappear.

- **AST Primitives Used**:
  - `:draggable` studio window / spotlight handle that customers drag across the framed artwork.
  - Real-time SVG specular glare band (`linearGradient` + diagonal polygon clipped to the glass aperture) whose opacity and sharpness shift dramatically across 3 selectable glazing tiers:
    1. **Standard 2 mm Float Glass** (~8% surface reflection, ~45% UV block)
    2. **Anti-Reflective Glass** (~1% reflection, crystal-clear contrast)
    3. **99% UV Museum Conservation Glass** (< 1% reflection + 99% UV rejection)
  - `:entity-pool` + `:collide` **UV Photon Demo Mode**: Toggleable toggle spawns animated violet UV light rays striking the glass—visually **bouncing off** with golden shield sparks on Museum Glass, vs. penetrating and subtly yellowing/fading an unframed/standard-glass comparison strip!
  - `data-pedagogical` (tap-to-inspect X-Ray notes) explaining reflection percentage, UV wavelength protection, and conservation longevity.
- **Target Footprint**: ~14–18 KB SVG + ~6–8 KB AST.

---

### Widget 3: Exploded Conservation & 3D Box-Frame Cross-Section
**Customer problem solved**: Customers ordering **sports shirt frames, medals, cross-stitch, or fine art conservation framing** rarely understand what goes inside a frame—spacers, rebate depth, acid-free barrier boards, reversible T-hinges, and sealed framing tape.

- **AST Primitives Used**:
  - Built-in **3D Orbital Camera (`:camera` + mouse drag + wheel/button zoom)** OR smooth **Explode Depth Slider (`0%` assembled → `100%` exploded layers)**.
  - Mode toggle: **Standard Conservation Frame** vs. **Deep 3D Box Frame (Memorabilia / Sports Shirt)**.
  - Interactive layers (each clickable to highlight & show a concise workshop note):
    1. Solid Wood / Aluminium Moulding Profile (showing rebate lip & depth)
    2. Glazing (Float / UV Museum Glass)
    3. Hidden Spacer Rebate Strip *(visible in Box-Frame mode, keeping glass off the shirt/object)*
    4. Acid-Free Conservation Mountboard (45° bevel core)
    5. Reversible Conservation T-Hinge & Artwork / Pinned Shirt
    6. Acid-Free Barrier Board
    7. Rigid Backing Board, Flexi-Points & Dust-Seal Framing Tape
- **Target Footprint**: ~16–22 KB SVG + ~8–10 KB AST.

---

### Widget 4: To-Scale Wall & Gallery Layout Planner
**Customer problem solved**: Customers frequently underestimate how small an A4 frame looks over a 2-metre sofa, or overestimate how an A1 Giclée will fit in a hallway.

- **AST Primitives Used**:
  - To-scale living-room wall backdrop (`1 px = 5 mm`, showing a standard 200 cm sofa or 140 cm mantelpiece with a toggleable cm/inch ruler).
  - `:draggable` frames (1 to 4 frames: Hero Single, Twin Pair, Triptych, or 4-Frame Gallery Grid) with size selector (**A4, A3, A2, A1, 50×70 cm**) and orientation flip (Portrait / Landscape).
  - Pure-Lisp `:computed` live **gap measurement lines** between frames (e.g. `6.0 cm spacing — aligned!`) and **height-above-sofa guide** (recommended 15–25 cm eye-level rule).
- **Target Footprint**: ~12–16 KB SVG + ~6–8 KB AST.

---

## 3. Recommended Phased Rollout

| Phase | Deliverable | Best Placement on `nicheframes.co.uk` | Effort |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Widget 1: Bespoke Frame & Mount Visualiser** (MVP with presets, mitred mouldings, double/bottom-weighted mounts, wall colours & live outer mm dimensions) | Homepage hero callout & Bespoke Framing page | 1 focused build session |
| **Phase 2** | **Widget 2: Glazing Glare & UV Simulator** (draggable window reflection + UV ray pool demo) | Bespoke Framing / Glass Options section + shop counter iPad | 1 short build session |
| **Phase 3** | **Widget 3: Exploded Conservation & Box-Frame Cross-Section** (3D/exploded layers for fine art & shirt framing) | Memorabilia / Shirt Framing & Conservation pages | 1 focused build session |
| **Phase 4** | **Widget 4: To-Scale Wall & Gallery Planner** (draggable multi-frame sofa scale tool) | Giclée Printing, Canvas & Ready-Made *Fotofit* pages | 1 short build session |

---

## 4. Embedding & Distribution Options (Zero Infrastructure)

Because the Lumina AST Player is already self-contained and pure client-side:

1. **Lightweight Website Iframe Embed (`?mode=suite`)**
   - Host the standalone `.svg` + `.ast` (or compiled `.astb`) alongside the minimal static player files on `nicheframes.co.uk/tools/` and embed cleanly with a responsive `<iframe>` (`mode=suite` hides school-portal chrome so customers only see the framing tool).
2. **Single-File Autonomous `.ast.svg` Capsule**
   - Export directly from the player's **Export Applet** tool as a standalone `.ast.svg` file for ultra-simple static hosting or emailing interactive previews to trade/artist clients.
3. **Shop-Counter iPad / Offline Mode**
   - Works 100% offline with touch/stylus drag gestures—ideal for showing customers double-mount proportions, bottom weighting, or museum-glass glare reduction right across the counter at **4–6 Zetland Road** and **278 Church Road**.
4. **Optional Future Enhancement — Local Artwork Photo Preview**
   - If desired later, a tiny optional client-side file picker (`FileReader` → SVG `<image>` `href`) lets customers drop a photo of their own artwork straight into Widget 1 **without uploading the image to any server** (zero hosting cost, zero privacy/GDPR issues).

---

## 5. Workshop Calibration Checklist (Before Going Live)

When ready to tailor Widget 1 & Widget 2 to Niche Frames' real workshop specs, plug in:
- [ ] **Top 6–10 bestselling moulding profiles** (name, face width in mm, rebate depth in mm, colour/wood finish, optional price band per metre).
- [ ] **Popular mountboard swatches** (6–8 core neutral & conservation colours + accent slip colours).
- [ ] **Exact *Fotofit* ready-made preset sizes** to feature as one-tap buttons alongside A5–A1.
- [ ] **Glazing tier labels** matching your exact counter terminology (e.g., Standard 2 mm Float, Diffused/Non-Reflective, True Vue / Artglass AR70 / AR99 Museum).
- [ ] **Optional rough guide pricing formula** (or keep price hidden and show *"Bring these specs to Zetland Rd / Church Rd or email info@nicheframes.co.uk"* with a one-click **"Copy Frame Spec"** summary).
