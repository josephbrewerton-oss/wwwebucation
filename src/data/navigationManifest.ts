// src/data/navigationManifest.ts
/**
 * Canonical Navigation & Site Hierarchy Manifest Facade
 * Hydrated dynamically from static/manifests/site-config.ast (or .json / ?siteConfig=...)
 * via siteConfigStore. Editing the manifest updates the desktop navbar, dropdowns,
 * mobile drawer, and footer with zero hardcoded menu slots or TypeScript rebuilds.
 */

import {
  getSiteConfig,
  subscribeSiteConfig,
  type SiteNavItem,
  type SiteNavGroup,
  type SiteDesktopMenu,
} from '../services/siteConfigStore';

export type NavRouteItem = SiteNavItem;
export type NavGroup = SiteNavGroup;

export interface ResolvedDesktopMenuColumn {
  id: string;
  heading?: string;
  color?: string;
  items: NavRouteItem[];
}

export interface ResolvedDesktopMenu {
  id: string;
  label: string;
  path?: string;
  title?: string;
  align: 'left' | 'center' | 'right';
  showDescriptions: boolean;
  width?: number;
  columns: ResolvedDesktopMenuColumn[];
}

export const NAV_GROUPS: NavGroup[] = [];

function syncFromSiteConfig(): void {
  const groups = getSiteConfig().navigation.groups || [];
  NAV_GROUPS.splice(0, NAV_GROUPS.length, ...groups);
}

syncFromSiteConfig();
subscribeSiteConfig(syncFromSiteConfig);

export type NavSurfaceScope = 'lumina' | 'bsl' | 'site' | 'shared';

export function classifyNavPathSurface(path?: string): NavSurfaceScope {
  const clean = (path || '').trim().toLowerCase();
  if (!clean || clean === '/' || clean === '/settings' || clean === '/about' || clean === '/news') return 'shared';
  if (clean.startsWith('/bsl')) return 'bsl';
  if (
    clean.startsWith('/player') ||
    clean.startsWith('/media-player') ||
    clean.startsWith('/studio') ||
    clean.startsWith('/creator') ||
    clean.startsWith('/embed') ||
    clean.startsWith('/developer') ||
    clean.startsWith('/architecture') ||
    clean.startsWith('/c/')
  ) {
    return 'lumina';
  }
  return 'site';
}

export function getNavGroupSurface(group: NavGroup): NavSurfaceScope {
  const items = group.items || [];
  if (items.length === 0) return 'shared';
  const scopes = new Set(items.map((item) => classifyNavPathSurface(item.path)));
  scopes.delete('shared');
  if (scopes.size === 1) return [...scopes][0];
  return 'shared';
}

export function getNavGroups(): NavGroup[] {
  return getSiteConfig().navigation.groups || [];
}

export function getNavGroupItems(groupId: string): NavRouteItem[] {
  return getNavGroups().find((g) => g.id === groupId)?.items || [];
}

/**
 * Resolves the desktop top-bar navigation strictly from site-config (.ast or .json).
 * - If `navigation.desktopMenus` is specified, renders those exact links/dropdowns in order.
 * - Otherwise auto-builds the top bar from `navigation.primaryLink` + every non-empty `navigation.groups` entry.
 */
export function getDesktopMenus(): ResolvedDesktopMenu[] {
  const nav = getSiteConfig().navigation;
  const groups = nav.groups || [];
  const groupMap = new Map<string, SiteNavGroup>();
  for (const g of groups) {
    if (g && g.id) groupMap.set(g.id, g);
  }

  const rawMenus: SiteDesktopMenu[] = Array.isArray(nav.desktopMenus) && nav.desktopMenus.length > 0
    ? nav.desktopMenus
    : [
        ...(nav.primaryLink?.label && nav.primaryLink?.path
          ? [{ id: 'primary', label: nav.primaryLink.label, path: nav.primaryLink.path, title: nav.primaryLink.title }]
          : []),
        ...groups
          .filter((g) => Array.isArray(g.items) && g.items.length > 0)
          .map((g, idx, arr): SiteDesktopMenu => ({
            id: g.id,
            label: g.label,
            groupIds: [g.id],
            align: idx === arr.length - 1 ? 'right' : 'left',
            showDescriptions: g.items.some((it) => Boolean(it.description)),
          })),
      ];

  const resolved: ResolvedDesktopMenu[] = [];
  for (const menu of rawMenus) {
    if (!menu || !menu.id || !menu.label) continue;
    // Direct top-level link
    if (menu.path && (!menu.groupIds || menu.groupIds.length === 0) && (!menu.items || menu.items.length === 0)) {
      resolved.push({
        id: menu.id,
        label: menu.label,
        path: menu.path,
        title: menu.title || menu.label,
        align: menu.align || 'left',
        showDescriptions: false,
        columns: [],
      });
      continue;
    }

    const columns: ResolvedDesktopMenuColumn[] = [];
    if (Array.isArray(menu.items) && menu.items.length > 0) {
      columns.push({ id: menu.id, items: menu.items });
    } else if (Array.isArray(menu.groupIds)) {
      for (const gid of menu.groupIds) {
        const g = groupMap.get(gid);
        if (!g || !Array.isArray(g.items) || g.items.length === 0) continue;
        const customHeading = menu.columnHeadings?.[gid];
        columns.push({
          id: g.id,
          heading: customHeading !== undefined ? customHeading : (menu.groupIds.length > 1 ? g.label : undefined),
          color: g.color,
          items: g.items,
        });
      }
    }

    if (columns.length > 0) {
      resolved.push({
        id: menu.id,
        label: menu.label,
        align: menu.align || 'left',
        showDescriptions: Boolean(menu.showDescriptions),
        width: menu.width,
        columns,
      });
    }
  }

  return resolved;
}
