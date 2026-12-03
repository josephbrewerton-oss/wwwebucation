// src/data/navigationManifest.ts
/**
 * Canonical Navigation & Site Hierarchy Manifest Facade
 * Hydrated dynamically from static/manifests/site-config.json via siteConfigStore.
 * Editing site-config.json updates the persistent navbar, dropdowns, mobile drawer,
 * and footer without modifying or rebuilding TypeScript.
 */

import {
  getSiteConfig,
  subscribeSiteConfig,
  type SiteNavItem,
  type SiteNavGroup,
} from '../services/siteConfigStore';

export type NavRouteItem = SiteNavItem;
export type NavGroup = SiteNavGroup;

export const ENGINE_BUILD_ITEMS: NavRouteItem[] = [];
export const CURRICULUM_LAB_ITEMS: NavRouteItem[] = [];
export const CATHOLIC_SANCTUARY_ITEMS: NavRouteItem[] = [];
export const SCHOOL_GOVERNANCE_ITEMS: NavRouteItem[] = [];
export const NAV_GROUPS: NavGroup[] = [];

function syncFromSiteConfig(): void {
  const groups = getSiteConfig().navigation.groups || [];
  const byId = (id: string) => groups.find((g) => g.id === id)?.items || [];

  ENGINE_BUILD_ITEMS.splice(0, ENGINE_BUILD_ITEMS.length, ...byId('engine'));
  CURRICULUM_LAB_ITEMS.splice(0, CURRICULUM_LAB_ITEMS.length, ...byId('curriculum'));
  CATHOLIC_SANCTUARY_ITEMS.splice(0, CATHOLIC_SANCTUARY_ITEMS.length, ...byId('catholic'));
  SCHOOL_GOVERNANCE_ITEMS.splice(0, SCHOOL_GOVERNANCE_ITEMS.length, ...byId('school'));
  NAV_GROUPS.splice(0, NAV_GROUPS.length, ...groups);
}

syncFromSiteConfig();
subscribeSiteConfig(syncFromSiteConfig);

export function getNavGroups(): NavGroup[] {
  return getSiteConfig().navigation.groups || [];
}

export function getNavGroupItems(groupId: string): NavRouteItem[] {
  return getNavGroups().find((g) => g.id === groupId)?.items || [];
}
