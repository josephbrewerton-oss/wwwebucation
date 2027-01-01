// src/packs/types.ts
/**
 * Decoupled ContentPack Contract — WWWebucation 3-Part Architecture
 *
 * Separates the platform cleanly into three independent layers:
 *   1. Lumina Player Runtime   (`static/player/`, `packages/lumina-player/`)
 *   2. Lumina Sign             (`src/surfaces/bsl/`) — Procedural BSL, Makaton & ASL Interpreter
 *   3. Portal Host Shell       (`src/main.ts`, `src/router.ts`, `src/components/PersistentAppShell.ts`)
 *      + Swappable ContentPacks (`src/surfaces/player/pack.ts`, `src/surfaces/site/pack.ts`, or any custom pack)
 *
 * Any school, ministry, charity, or enterprise can clone `src/surfaces/site/pack.ts`,
 * point `siteConfigManifest` and `cartridgeCatalogManifest` at their own `.ast`/`.json`
 * manifests, and register their pack in `src/packs/index.ts` without modifying Lumina Player,
 * Lumina Sign, or the Portal Shell.
 */

export type RouteView = HTMLElement | string;
export type RouteHandler = () => Promise<RouteView>;

export type ContentPackRole = 'core' | 'sample-pack' | 'ministry-pack' | 'custom';

export interface ContentPackCapabilities {
  playerStage?: boolean;
  cartridgeStudio?: boolean;
  bslAvatar?: boolean;
  curriculumSuites?: boolean;
  faithSanctuary?: boolean;
  overseasStudio?: boolean;
}

export interface ContentPack {
  /** Stable kebab-case identifier (e.g. 'lumina-core', 'st-josephs') */
  id: string;
  /** Human-readable display title */
  name: string;
  /** Short one-line summary of the pack's domain/purpose */
  tagline: string;
  /** Semantic version of the pack */
  version: string;
  /** Architectural role: 'core' platform shell pack vs swappable 'sample-pack' / 'ministry-pack' */
  role: ContentPackRole;
  /** Content licence for this pack's curriculum assets */
  license: string;
  /** Path relative to site base URL for the pack's site-config manifest (.ast or .json) */
  siteConfigManifest: string;
  /** Optional path relative to site base URL for the pack's cartridge catalog manifest */
  cartridgeCatalogManifest?: string;
  /** Default cartridge preset ID launched when entering the player without ?preset= */
  defaultPreset: string;
  /** Query-string `?skin=` / `?demo=` aliases that activate this pack's manifest */
  skinAliases: string[];
  /** Optional domain-specific quick-sign vocabulary pills passed to Lumina Sign (Layer 2) */
  quickSignWords?: readonly string[];
  /** Lazy dynamic-import route handlers contributed by this pack */
  routes: Record<string, RouteHandler>;
  /** Feature flags advertised by this pack */
  capabilities?: ContentPackCapabilities;
}
