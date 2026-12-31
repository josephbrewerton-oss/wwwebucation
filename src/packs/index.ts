// src/packs/index.ts
/**
 * Default ContentPack Registration Entrypoint
 *
 * Mounts the 3-part WWWebucation portal stack:
 *   1. `LUMINA_CORE_PACK`         — Domain-agnostic player stage, studio, BSL & shell routes
 *   2. `ST_JOSEPHS_CONTENT_PACK`  — Reference Sample Pack #1 (UK National Curriculum & Catholic Sanctuary)
 *
 * Swap or append packs here to white-label the portal without modifying `src/router.ts`,
 * Lumina Player (`static/player/`), or the BSL Avatar (`src/components/bsl/`).
 */

import { registerContentPack } from './registry';
import { LUMINA_CORE_PACK } from '../surfaces/player/pack';
import { ST_JOSEPHS_CONTENT_PACK } from '../surfaces/site/pack';
import type { ContentPack } from './types';

export const DEFAULT_CONTENT_PACKS: readonly ContentPack[] = [
  LUMINA_CORE_PACK,
  ST_JOSEPHS_CONTENT_PACK,
];

let defaultPacksRegistered = false;

export function registerDefaultContentPacks(): void {
  if (defaultPacksRegistered) return;
  defaultPacksRegistered = true;
  for (const pack of DEFAULT_CONTENT_PACKS) {
    registerContentPack(pack);
  }
}

export { LUMINA_CORE_PACK } from '../surfaces/player/pack';
export { ST_JOSEPHS_CONTENT_PACK } from '../surfaces/site/pack';
export * from './types';
export * from './registry';
