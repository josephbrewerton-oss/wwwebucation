# St Joseph's Curriculum Portal — Reference Sample Pack (`st-josephs`)

This folder defines **St Joseph's Curriculum Portal** as a swappable `ContentPack` mounted on top of the decoupled three-part WWWebucation platform:

| Layer | Location | Role |
| :--- | :--- | :--- |
| **1. Lumina Player** | `static/player/`, `packages/lumina-player/` | Standalone, zero-dependency pure-SVG `.ast`/`.astb` vector cartridge player |
| **2. Procedural BSL Avatar** | `src/components/bsl/`, `src/components/NativeBslInterpreter.ts` | Zero-video 3D-projected SVG BSL/Makaton/ASL in-vision interpreter |
| **3. Portal Shell + Content Packs** | `src/main.ts`, `src/router.ts`, `src/packs/` | Lightweight Web Components shell mounting `lumina-core` + any swappable `ContentPack` |

## Swapping or White-Labelling This Sample Pack

To deploy Lumina Player for another school, Ministry of Education, charity, or training organisation without touching the engine or avatar:

1. Duplicate `src/packs/st-josephs/pack.ts` into `src/packs/<your-pack>/pack.ts`.
2. Point `siteConfigManifest` at your own declarative `.ast` or `.json` skin manifest (see `static/manifests/site-config.ast` and `static/manifests/lumina-showcase.ast`).
3. Declare only the extra domain routes your pack needs in `routes` (core routes like `/`, `/player`, `/studio`, `/teacher-beacon`, `/settings`, and `/profile` are already provided by `src/packs/lumina-core/pack.ts`).
4. Register your pack in `src/packs/index.ts` (replacing or running alongside `ST_JOSEPHS_CONTENT_PACK`).
