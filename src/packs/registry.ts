// src/packs/registry.ts
/**
 * Lightweight Runtime Registry for Swappable ContentPacks
 *
 * Holds registered ContentPacks (core platform pack + one or more swappable domain packs
 * such as St Joseph's Educational Sample Pack) and exposes route & manifest lookup helpers
 * to `src/router.ts` and `src/services/siteConfigStore.ts` with zero circular imports.
 */

import type { ContentPack, RouteHandler, RouteView } from './types';

const registeredPacks = new Map<string, ContentPack>();
const routeTable = new Map<string, RouteHandler>();
let activePackId: string | null = null;
const packListeners = new Set<() => void>();

/**
 * Shared lazy-module view resolver used by ContentPack route tables.
 */
export function resolvePackRouteView(mod: any, namedFn?: string): RouteView {
  if (namedFn && typeof mod?.[namedFn] === 'function') {
    return mod[namedFn]();
  }
  if (typeof mod?.default === 'function') {
    return mod.default();
  }
  if (mod?.default instanceof HTMLElement) {
    return mod.default;
  }
  if (typeof mod?.default === 'string') {
    return mod.default;
  }
  return '';
}

/**
 * Registers a ContentPack and mounts its lazy routes into the active route table.
 */
export function registerContentPack(pack: ContentPack): void {
  if (!pack || !pack.id) return;
  registeredPacks.set(pack.id, pack);
  if (pack.routes) {
    for (const [routePath, handler] of Object.entries(pack.routes)) {
      if (typeof handler === 'function') {
        routeTable.set(routePath, handler);
      }
    }
  }
  if (!activePackId) {
    activePackId = pack.id;
  }
  notifyPackListeners();
}

/**
 * Unregisters a ContentPack (useful for tests or dynamic pack swapping) and rebuilds the route table.
 */
export function unregisterContentPack(packId: string): boolean {
  const removed = registeredPacks.delete(packId);
  if (!removed) return false;
  routeTable.clear();
  for (const pack of registeredPacks.values()) {
    for (const [routePath, handler] of Object.entries(pack.routes || {})) {
      if (typeof handler === 'function') {
        routeTable.set(routePath, handler);
      }
    }
  }
  if (activePackId === packId) {
    activePackId = registeredPacks.keys().next().value ?? null;
  }
  notifyPackListeners();
  return true;
}

export function getRegisteredContentPacks(): ContentPack[] {
  return Array.from(registeredPacks.values());
}

export function getContentPackById(id: string): ContentPack | undefined {
  return registeredPacks.get(id);
}

export function getContentPackBySkin(skinAlias: string): ContentPack | undefined {
  const needle = String(skinAlias || '').trim().toLowerCase();
  if (!needle) return undefined;
  for (const pack of registeredPacks.values()) {
    if (pack.id.toLowerCase() === needle) return pack;
    if (pack.skinAliases.some((alias) => alias.toLowerCase() === needle)) {
      return pack;
    }
  }
  return undefined;
}

export function getActiveContentPack(): ContentPack | undefined {
  return activePackId ? registeredPacks.get(activePackId) : undefined;
}

export function setActiveContentPack(idOrSkin: string): ContentPack | undefined {
  const pack = getContentPackBySkin(idOrSkin) || getContentPackById(idOrSkin);
  if (!pack) return undefined;
  activePackId = pack.id;
  notifyPackListeners();
  return pack;
}

export function resolvePackRouteHandler(normalizedPath: string): RouteHandler | undefined {
  return routeTable.get(normalizedPath);
}

export function getAllRegisteredPackRoutes(): string[] {
  return Array.from(routeTable.keys());
}

export function subscribeContentPacks(listener: () => void): () => void {
  packListeners.add(listener);
  return () => packListeners.delete(listener);
}

function notifyPackListeners(): void {
  packListeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}
