// src/router.ts - Native Micro-Router (Zero Dependencies, Zero React)
export type RouteView = HTMLElement | string;
export type RouteHandler = () => Promise<RouteView>;

function resolveView(mod: any, namedFn?: string): RouteView {
  if (namedFn && typeof mod[namedFn] === 'function') {
    return mod[namedFn]();
  }
  if (typeof mod.default === 'function') {
    return mod.default();
  }
  if (mod.default instanceof HTMLElement) {
    return mod.default;
  }
  if (typeof mod.default === 'string') {
    return mod.default;
  }
  return '';
}

let isInitialBoot = true;

const routes: Record<string, RouteHandler> = {
  '/': () => import('./pages/index').then(m => resolveView(m, 'renderHomePage')),
  '/player': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/media-player': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/simulator': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/simulations': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/simulators': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/simulation': () => import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage')),
  '/church-tour': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/altar': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/altar-anatomy': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/sanctuary': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/latin-prayers': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/latin-mass': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/catholic-life': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/first-communion': () => import('./pages/catholic-life').then(m => resolveView(m, 'renderCatholicLifePage')),
  '/practice-lab': () => import('./pages/practice-lab').then(m => resolveView(m, 'renderPracticePage')),
  '/revision': () => import('./pages/revision-suite').then(m => resolveView(m, 'renderRevisionSuitePage')),
  '/exam-prep': () => import('./pages/revision-suite').then(m => resolveView(m, 'renderRevisionSuitePage')),
  '/flashcards': () => import('./pages/revision-suite').then(m => resolveView(m, 'renderRevisionSuitePage')),
  '/learning-zone': () => import('./pages/learning-zone').then(m => resolveView(m, 'renderLearningZonePage')),
  '/settings': () => import('./pages/settings').then(m => resolveView(m, 'renderSettingsPage')),
  '/phonics': () => import('./pages/phonics-suite').then(m => resolveView(m, 'renderPhonicsPage')),
  '/languages': () => import('./pages/languages-suite').then(m => resolveView(m, 'renderLanguagesPage')),
  '/bsl': () => {
    if (typeof window !== 'undefined' && !window.location.search.includes('preset=')) {
      window.history.replaceState({}, '', `${getBaseUrl()}media-player?preset=bsl-fingerspelling`);
    }
    return import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage'));
  },
  '/bsl-interpreting': () => {
    if (typeof window !== 'undefined' && !window.location.search.includes('preset=')) {
      window.history.replaceState({}, '', `${getBaseUrl()}media-player?preset=bsl-fingerspelling`);
    }
    return import('./pages/media-player').then(m => resolveView(m, 'renderPlayerPage'));
  },
  '/shakespeare': () => import('./pages/shakespeare-theatre').then(m => resolveView(m, 'renderShakespearePage')),
  '/news': () => import('./pages/blog').then(m => resolveView(m, 'renderBlogPage')),
  '/blog': () => import('./pages/blog').then(m => resolveView(m, 'renderBlogPage')),
  '/teacher-beacon': () => import('./pages/teacher-beacon').then(m => resolveView(m, 'renderTeacherBeaconPage')),
  '/studio': () => import('./pages/studio').then(m => resolveView(m, 'renderStudioPage')),
  '/cartridge-studio': () => import('./pages/studio').then(m => resolveView(m, 'renderStudioPage')),
  '/author': () => import('./pages/studio').then(m => resolveView(m, 'renderStudioPage')),
  '/curriculum-studio': () => import('./pages/curriculum-studio').then(m => resolveView(m, 'renderCurriculumStudioPage')),
  '/overseas-curriculums': () => import('./pages/curriculum-studio').then(m => resolveView(m, 'renderCurriculumStudioPage')),
  '/overseas-curriculum': () => import('./pages/curriculum-studio').then(m => resolveView(m, 'renderCurriculumStudioPage')),
  '/curriculum-import': () => import('./pages/curriculum-studio').then(m => resolveView(m, 'renderCurriculumStudioPage')),
  '/international': () => import('./pages/curriculum-studio').then(m => resolveView(m, 'renderCurriculumStudioPage')),
  '/licensing': () => import('./pages/licensing').then(m => resolveView(m, 'renderLicensingPage')),
  '/privacy': () => import('./pages/privacy').then(m => resolveView(m, 'renderPrivacyPage')),
  '/child-safety': () => import('./pages/child-safety').then(m => resolveView(m, 'renderChildSafetyPage')),
  '/profile': () => import('./pages/profile').then(m => resolveView(m, 'renderProfilePage')),
  '/404': () => import('./pages/not-found').then(m => resolveView(m, 'renderNotFoundPage')),
};

import { getBaseUrl } from './utils/url';
import { isDynamicImportError, isStaleChunkReloadPending, recoverFromStaleChunk } from './registerServiceWorker';

export function normalizePath(rawPath: string): string {
  const base = getBaseUrl();
  const baseNoSlash = base.replace(/\/+$/, '');
  let path = rawPath.split('?')[0].split('#')[0];
  if (baseNoSlash && (path === baseNoSlash || path === baseNoSlash + '/')) {
    return '/';
  }
  if (base !== '/' && path.startsWith(base)) {
    path = '/' + path.slice(base.length);
  }
  if (!path.startsWith('/')) path = '/' + path;
  path = path.replace(/\/+$/, '') || '/';
  return path;
}

export async function navigate(path: string) {
  const base = getBaseUrl();
  let targetUrl = path;
  if (!path.startsWith('http://') && !path.startsWith('https://')) {
    // Avoid GitHub Pages collision with static/player.html & static/player/index.html
    const canonicalPath = path.replace(/^(\/?)player(?=$|[?#])/, '$1media-player');
    if (base !== '/' && !canonicalPath.startsWith(base)) {
      targetUrl = base + canonicalPath.replace(/^\//, '');
    } else if (base !== '/' && canonicalPath.startsWith(base)) {
      const rest = canonicalPath.slice(base.length).replace(/^player(?=$|[?#])/, 'media-player');
      targetUrl = base + rest;
    } else {
      targetUrl = canonicalPath;
    }
  }
  window.history.pushState({}, '', targetUrl);
  await handleRouteChange();
}

export const navigateTo = navigate;

function getRouteHandler(path: string): RouteHandler | undefined {
  const routeMap = new Map<string, unknown>(Object.entries(routes));
  if (!routeMap.has(path)) return undefined;
  const candidate = routeMap.get(path);
  return typeof candidate === 'function' ? (candidate as RouteHandler) : undefined;
}

export async function handleRouteChange() {
  let rawCurrentPath = window.location.pathname;
  if (window.location.hash && (normalizePath(rawCurrentPath) === '/' || !getRouteHandler(normalizePath(rawCurrentPath)))) {
    const rawHash = window.location.hash.split('?')[0].replace(/^#\/?/, '/');
    const cleanHash = normalizePath(rawHash);
    if (getRouteHandler(cleanHash)) {
      rawCurrentPath = cleanHash;
    }
  }
  const normalized = normalizePath(rawCurrentPath);
  const outlet = document.getElementById('page-outlet');
  if (!outlet) return;

  const searchParams = new URLSearchParams(window.location.search);
  const pathCartridgeMatch = normalized.match(/^\/c\/([a-z0-9_-]+)$/i);
  const pathCartridgeId = pathCartridgeMatch ? pathCartridgeMatch[1] : null;
  const launcherCartridge = normalized === '/' ? (searchParams.get('app') || searchParams.get('preset')) : null;
  let handler = (launcherCartridge || pathCartridgeId) ? getRouteHandler('/player') : getRouteHandler(normalized);

  if (!handler) {
    // 1. Check if route matches a declared cartridge mount address (e.g. /curriculum/geometry/pythagoras)
    const { getCartridgeByMount } = await import('./services/cartridgeStore');
    const mountedCartridge = getCartridgeByMount(normalized);
    if (mountedCartridge) {
      window.history.replaceState({}, '', `${getBaseUrl()}c/${encodeURIComponent(mountedCartridge.id)}/`);
      handler = routes['/player'];
    } else {
      // 2. Check harmonised curriculum route resolver for fuzzy and legacy aliases
      const { resolveHarmonisedRoute } = await import('./utils/harmonisedRouteResolver');
      const resolution = resolveHarmonisedRoute(normalized, window.location.search);
      if (resolution && resolution.targetPath && resolution.targetPath !== normalized && resolution.targetPath !== '/') {
        window.history.replaceState({}, '', `${getBaseUrl()}${resolution.targetPath.replace(/^\//, '')}`);
        const resolvedPath = normalizePath(resolution.targetPath);
        handler = getRouteHandler(resolvedPath) || getRouteHandler('/404');
      } else {
        handler = getRouteHandler('/404');
      }
    }
  }

  if (typeof handler !== 'function') {
    handler = getRouteHandler('/404');
  }
  if (typeof handler !== 'function') {
    throw new Error('Failed to resolve route handler');
  }

  const safeHandler: RouteHandler = handler;
  const loadRouteView = async (): Promise<RouteView> => {
    try {
      return await safeHandler();
    } catch (firstErr) {
      if (!isDynamicImportError(firstErr)) throw firstErr;
      await new Promise((resolve) => setTimeout(resolve, 250));
      return await safeHandler();
    }
  };

  try {
    const view = await loadRouteView();
    if (typeof view === 'string' && view.trim().length > 0) {
      outlet.innerHTML = view;
    } else if (view instanceof HTMLElement) {
      outlet.innerHTML = '';
      outlet.appendChild(view);
    } else {
      throw new Error('Failed to load route module: empty view returned');
    }

    // Keep <link rel="canonical"> synchronized with the active URL for search engine crawlers
    try {
      const canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (canonicalEl) {
        const cleanOrigin = window.location.origin;
        const rawPath = window.location.pathname;
        const cleanPath = rawPath.endsWith('/') ? rawPath : `${rawPath}/`;
        const cleanQuery = launcherCartridge ? `?app=${encodeURIComponent(launcherCartridge)}` : '';
        canonicalEl.href = `${cleanOrigin}${cleanPath}${cleanQuery}`;
      }
    } catch (_) {}

    // Notify PersistentAppShell (universal translator, iframe language sync, etc.)
    window.dispatchEvent(new CustomEvent('spa:route-rendered', { detail: { path: (launcherCartridge || pathCartridgeId) ? '/player' : normalized } }));

    // Zero-Forced-Reflow Guarantee:
    // Avoid synchronous layout queries (querySelector + scrollIntoView / scrollTo) immediately after mutating outlet DOM.
    // Defer scrolling to requestAnimationFrame so styles & layout compute naturally during the browser's normal frame lifecycle.
    const isBoot = isInitialBoot;
    isInitialBoot = false;

    requestAnimationFrame(() => {
      if (window.location.hash) {
        try {
          const hashEl = document.querySelector(window.location.hash);
          if (hashEl) {
            hashEl.scrollIntoView({ behavior: 'smooth' });
            return;
          }
        } catch (_) {}
      }

      // On initial boot, the document is already at (0, 0). Never call scrollTo or steal focus on boot.
      // On subsequent SPA navigations, only scroll to top if scrolled and move keyboard focus cleanly to main content.
      if (!isBoot) {
        if (typeof window !== 'undefined' && (window.scrollY || window.pageYOffset)) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
        const activeEl = document.activeElement;
        if (!activeEl || !outlet.contains(activeEl)) {
          const focusTarget = outlet.querySelector<HTMLElement>('h1') || document.getElementById('ast-persistent-viewport');
          if (focusTarget) {
            if (!focusTarget.hasAttribute('tabindex')) {
              focusTarget.setAttribute('tabindex', '-1');
            }
            try {
              focusTarget.focus({ preventScroll: true });
            } catch (_) {
              focusTarget.focus();
            }
          }
        }
      }
    });
  } catch (err) {
    console.error('Route navigation error:', err);
    if (isStaleChunkReloadPending() || recoverFromStaleChunk(err)) {
      outlet.innerHTML = `
        <div style="padding: 3rem 1.5rem; text-align: center; max-width: 520px; margin: 0 auto;">
          <h2 style="font-size: 1.25rem; color: #0369a1; font-weight: 800; margin-bottom: 0.5rem;">Updating Portal…</h2>
          <p style="color: #64748b; margin-bottom: 1.25rem;">A newer version is available. Refreshing to load the latest curriculum modules.</p>
          <button type="button" onclick="window.location.reload()" style="padding: 8px 16px; background: #0369a1; color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
            Reload Now
          </button>
        </div>
      `;
      return;
    }
    outlet.innerHTML = `
      <div style="padding: 3rem 1.5rem; text-align: center; max-width: 600px; margin: 0 auto;">
        <h2 style="font-size: 1.5rem; color: #dc2626; font-weight: 800; margin-bottom: 0.5rem;">Navigation Notice</h2>
        <p style="color: #64748b; margin-bottom: 1.5rem;">An unexpected issue occurred while rendering this curriculum module.</p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <button type="button" onclick="window.location.reload()" style="padding: 8px 16px; background: #0369a1; color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
            Reload Latest Version
          </button>
          <button type="button" onclick="window.location.href='${getBaseUrl()}'" style="padding: 8px 16px; background: #e2e8f0; color: #0f172a; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
            Return to Portal Home
          </button>
        </div>
      </div>
    `;
  }
}

export function initRouter() {
  window.addEventListener('popstate', handleRouteChange);

  // Intercept standard anchor clicks
  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest('a');
    if (
      target &&
      target.href &&
      target.origin === window.location.origin &&
      !target.hasAttribute('download') &&
      target.target !== '_blank'
    ) {
      const rawHref = target.getAttribute('href') || '';
      const url = new URL(target.href);

      // Handle in-page fragment/hash navigation smoothly without full page reload
      if (rawHref.startsWith('#') || (url.pathname === window.location.pathname && url.hash)) {
        e.preventDefault();
        const hash = url.hash || rawHref;
        const targetEl = document.querySelector(hash);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' });
          window.history.pushState(null, '', url.pathname + url.search + hash);
        }
        return;
      }

      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    }
  });

  handleRouteChange();
}
