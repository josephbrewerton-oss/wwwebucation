// src/registerServiceWorker.ts
// PWA Service Worker Registration & Lifecycle Management
import { getAssetUrl } from './utils/url';

const STALE_CHUNK_RELOAD_KEY = 'stj_stale_chunk_reload_at';
let staleChunkReloadPending = false;

export function isStaleChunkReloadPending(): boolean {
  return staleChunkReloadPending;
}

export function isDynamicImportError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('unable to preload css') ||
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk') ||
    msg.includes('failed to fetch') ||
    msg.includes('load failed') ||
    msg.includes('networkerror') ||
    msg.includes('err_connection_reset')
  );
}

/**
 * Recovers cleanly once when a browser tab running a pre-deploy cached HTML/JS shell
 * tries to dynamically import a hashed chunk that was replaced by a newer deployment.
 * Cooldown-guarded via sessionStorage so it can never loop (and no-ops while offline).
 */
export function recoverFromStaleChunk(err?: unknown): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (err !== undefined && !isDynamicImportError(err)) return false;

  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY) || '0');
    if (last && now - last < 30_000) {
      return false;
    }
    window.sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, String(now));
  } catch {
    return false;
  }

  staleChunkReloadPending = true;
  let reloaded = false;
  const triggerReload = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };

  // Guarantee reload cannot stall if a Service Worker or CacheStorage promise hangs
  const safetyTimer = window.setTimeout(triggerReload, 1500);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.allSettled(regs.map((r) => r.update())))
      .then(() =>
        'caches' in window
          ? caches.keys().then((ks) => Promise.allSettled(ks.map((k) => caches.delete(k))))
          : undefined
      )
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(safetyTimer);
        triggerReload();
      });
  } else {
    window.clearTimeout(safetyTimer);
    triggerReload();
  }
  return true;
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined') {
    return;
  }

  // Catch Vite chunk preload/dynamic-import mismatches after fresh deployments.
  // Only suppress Vite's error if reload recovery actually triggered; otherwise let
  // the rejection propagate to router.ts so retry & visible recovery UI can run.
  window.addEventListener('vite:preloadError', (event) => {
    if (recoverFromStaleChunk()) {
      event.preventDefault();
    }
  });

  if (!('serviceWorker' in navigator)) {
    return;
  }

  const host = window.location.hostname || '';
  if (host === 'ai.studio' || host.endsWith('.ai.studio')) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister().catch(() => {});
        });
      })
      .catch(() => {});
    return;
  }

  // Register & check for SW updates promptly after load without blocking FCP
  window.addEventListener('load', () => {
    const mountSw = () => {
      const swUrl = getAssetUrl('/sw.js');

      // On shared *.github.io origins, remove abandoned Service Workers from the old /schoolsample/ repo name
      if (host.endsWith('.github.io') && !window.location.pathname.startsWith('/schoolsample/')) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              try {
                const scopePath = new URL(reg.scope).pathname;
                if (scopePath === '/schoolsample/' || scopePath.startsWith('/schoolsample/')) {
                  reg.unregister().catch(() => {});
                }
              } catch {}
            });
          })
          .catch(() => {});
      }

      navigator.serviceWorker
        .register(swUrl, { updateViaCache: 'none' })
        .then((registration) => {
          console.log('[PWA] Service Worker active. Offline-first zero-data engine initialized.');
          registration.update().catch(() => {});

          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (installingWorker == null) return;
            installingWorker.onstatechange = () => {
              if (installingWorker.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  console.log('[PWA] Stored new curriculum substrate on device. Activating update...');
                  installingWorker.postMessage({ type: 'SKIP_WAITING' });
                } else {
                  console.log('[PWA] Content is permanently stored on device for offline use.');
                }
              }
            };
          };
        })
        .catch((error) => {
          console.warn('[PWA] Service Worker registration note:', error);
        });
    };

    if ('requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
        .requestIdleCallback(mountSw, { timeout: 600 });
    } else {
      setTimeout(mountSw, 300);
    }
  });
}
