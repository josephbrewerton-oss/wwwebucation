// src/packs/lumina-core/pack.ts
/**
 * Lumina Core Platform Pack (Domain-Agnostic Showcase & Runtime Shell)
 *
 * Registers strictly domain-agnostic platform routes (Home Showcase, Lumina Vector Player,
 * Cartridge Studio, BSL Fingerspelling Stage, Teacher Beacon, Settings, Profile & Governance).
 * Contains ZERO school-specific, faith-specific, or national-curriculum hardcoding.
 */

import { getBaseUrl } from '../../utils/url';
import { resolvePackRouteView } from '../../packs/registry';
import type { ContentPack } from '../../packs/types';

const renderPlayer = () =>
  import('./pages/media-player').then((m) => resolvePackRouteView(m, 'renderPlayerPage'));
const renderStudio = () =>
  import('./pages/studio').then((m) => resolvePackRouteView(m, 'renderStudioPage'));

function renderBslStage() {
  if (typeof window !== 'undefined' && !window.location.search.includes('preset=')) {
    window.history.replaceState({}, '', `${getBaseUrl()}media-player?preset=bsl-fingerspelling`);
  }
  return renderPlayer();
}

export const LUMINA_CORE_PACK: ContentPack = {
  id: 'lumina-core',
  name: 'WWWebucation · Lumina Player',
  tagline: 'Bring your media to life, your way. Zero-dependency pure-SVG interactive cartridge runtime.',
  version: '2.7.0',
  role: 'core',
  license: 'AGPL-3.0-or-later / Commercial',
  siteConfigManifest: 'manifests/lumina-showcase.ast',
  cartridgeCatalogManifest: 'manifests/cartridge-catalog.ast',
  defaultPreset: 'welcome',
  skinAliases: ['lumina', 'showcase', 'pitch', 'wwwebucation'],
  quickSignWords: ['HELLO', 'THANK YOU', 'HELP', 'SCIENCE', 'WHAT', 'EQUAL'],
  capabilities: {
    playerStage: true,
    cartridgeStudio: true,
    bslAvatar: true,
  },
  routes: {
    '/': () => import('../../shared/pages/index').then((m) => resolvePackRouteView(m, 'renderHomePage')),
    '/player': renderPlayer,
    '/media-player': renderPlayer,
    '/simulator': renderPlayer,
    '/simulations': renderPlayer,
    '/simulators': renderPlayer,
    '/simulation': renderPlayer,
    '/studio': renderStudio,
    '/cartridge-studio': renderStudio,
    '/author': renderStudio,
    '/bsl': renderBslStage,
    '/bsl-interpreting': renderBslStage,
    '/teacher-beacon': () =>
      import('../../shared/pages/teacher-beacon').then((m) => resolvePackRouteView(m, 'renderTeacherBeaconPage')),
    '/settings': () =>
      import('../../shared/pages/settings').then((m) => resolvePackRouteView(m, 'renderSettingsPage')),
    '/profile': () =>
      import('../../shared/pages/profile').then((m) => resolvePackRouteView(m, 'renderProfilePage')),
    '/licensing': () =>
      import('../../shared/pages/licensing').then((m) => resolvePackRouteView(m, 'renderLicensingPage')),
    '/privacy': () =>
      import('../../shared/pages/privacy').then((m) => resolvePackRouteView(m, 'renderPrivacyPage')),
    '/child-safety': () =>
      import('../../shared/pages/child-safety').then((m) => resolvePackRouteView(m, 'renderChildSafetyPage')),
    '/404': () =>
      import('../../shared/pages/not-found').then((m) => resolvePackRouteView(m, 'renderNotFoundPage')),
  },
};
