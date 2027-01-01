// static/sw.js
// Ultra-Low-Bandwidth Offline Engine & Service Worker for the Lumina Open Cartridge Portal
// Designed for developing nations, metered data plans, and air-gapped schools.
// Cache key is bound directly to the curriculum composite digest for content-addressed immutability.
const MANIFEST_HASH = '9a2b7844eae4';
const CACHE_NAME = `stj-manifest-v4-${MANIFEST_HASH}`;

// Tiny critical shell precached synchronously during install (< 200ms activation)
const CRITICAL_BOOT_ASSETS = [
  './',
  './index.html',
  './player.html',
  './manifest.json',
  './manifest-digests.json',
  './manifests/lumina-showcase.ast',
  './manifests/site-config.ast',
  './manifests/cartridge-catalog.ast',
  './player/scenes.manifest.ast',
];

// Full offline player & curriculum runtime warmed asynchronously after activation
const PRECACHE_ASSETS = [
  ...CRITICAL_BOOT_ASSETS,
  './favicon.ico',
  './img/logo.svg',
  './img/logo.png',
  './img/logo-512.png',
  './img/favicon-32x32.png',
  './img/favicon-16x16.png',
  './img/apple-touch-icon.png',
  './nano-map.ast',
  './patterns/mcq.ast',
  './patterns/fill-blank.ast',
  './patterns/numeric.ast',
  './patterns/pair-sort.ast',
  './patterns/harmony.ast',
  './manifests/catalog.ast',
  './manifests/rag-index.ast',
  './player/index.html',
  './player/player.css',
  './player/player-studio-drawers.css',
  './player/ast-lazy-loader.js',
  './player/ast-local-store.js',
  './player/ast-render-boundary.js',
  './player/ast-compiler.js',
  './player/ast-event-bus.js',
  './player/ast-swf-shared.js',
  './player/ast-swf-shape-decoder.js',
  './player/ast-avm1-core.js',
  './player/ast-avm1-widgets.js',
  './player/ast-avm1-movieclip.js',
  './player/ast-avm1-globals.js',
  './player/ast-avm1-stage.js',
  './player/ast-avm1-exec.js',
  './player/ast-avm1-vm.js',
  './player/ast-avm2-core.js',
  './player/ast-avm2-types.js',
  './player/ast-avm2-data.js',
  './player/ast-avm2-display.js',
  './player/ast-avm2-bitmapdata.js',
  './player/ast-avm2-builtins.js',
  './player/ast-avm2-exec.js',
  './player/ast-avm2-vm.js',
  './player/ast-registry.js',
  './player/ast-registry-fallbacks.js',
  './player/ast-profiler.js',
  './player/ast-audio-speech.js',
  './player/ast-physics.js',
  './player/ast-chips.js',
  './player/ast-arcade-runtime.js',
  './player/ast-arcade-crossword.js',
  './player/ast-arcade-match.js',
  './player/ast-arcade-circuit-topology.js',
  './player/ast-arcade-circuit-solver.js',
  './player/ast-arcade-circuit.js',
  './player/ast-arcade-brick.js',
  './player/ast-audio-synth.js',
  './player/ast-audio-tracker.js',
  './player/ast-raster-layer.js',
  './player/ast-script-vm.js',
  './player/ast-maths-batch.js',
  './player/ast-maths-grid.js',
  './player/ast-maths-engine.js',
  './player/ast-expr.js',
  './player/ast-bytecode-decoder.js',
  './player/ast-parser-gestures.js',
  './player/ast-parser-ext.js',
  './player/ast-parser.js',
  './player/ast-3d.js',
  './player/ast-bridge-playback.js',
  './player/ast-bridge-cartridge.js',
  './player/ast-bridge-telemetry.js',
  './player/ast-bridge.js',
  './player/ast-exporter.js',
  './player/ast-hud-controls.js',
  './player/ast-ai-director.js',
  './player/ast-file-ingest.js',
  './player/ast-svg-integrity.js',
  './player/ast-loader.js',
  './player/ast-state-scorm.js',
  './player/ast-lab-telemetry.js',
  './player/ast-primitives.js',
  './player/ast-math-primitives.js',
  './player/ast-scene-mount.js',
  './player/ast-binding-runtime.js',
  './player/ast-engine.js',
  './player/ast-webrtc-bus.js',
  './player/obs-controller.js',
  './player/player-ui-studio-matcher.js',
  './player/player-ui-studio-remix.js',
  './player/player-ui-studio-stage.js',
  './player/player-ui-studio.js',
  './player/player-ui-checkpoints.js',
  './player/player-ui-voice.js',
  './player/player-ui-broadcast.js',
  './player/player-ui-display.js',
  './player/player-ui-controls.js',
  './player/player-ui-events.js',
  './player/player-ui.js',
  './player/site-gestures-profile.js',
  './player/site-gestures-whiteboard.js',
  './player/site-gestures-hud.js',
  './player/site-gestures-actions.js',
  './player/site-gestures-map.js',
  './player/site-gestures-compound.js',
  './player/site-gestures-drag.js',
  './player/site-gestures-keyboard.js',
  './player/site-gestures-input.js',
  './player/site-gestures.js',
  './player/player-gestures.ast',
  './player/ast-pico8-lua.js',
  './player/ast-pico8-vm.js',
  './player/ast-bbc-basic.js',
  './player/ast-bbc-6502.js',
  './player/ast-bbc-vm.js'
];

// Auto-populated at build time by vite.config.ts (swBuildDigestPlugin) with hashed curriculum-ks[1-4] chunks
const LAZY_KNOWLEDGE_CHUNKS = ["./assets/curriculum-ks1-105ejiRe.js","./assets/curriculum-ks2-Co3j_kVh.js","./assets/curriculum-ks3-DNbjR9XP.js","./assets/curriculum-ks4-C4Dz8Q_L.js"];

function isStandaloneSubAppPath(pathname) {
  return (
    /\/player\.html$/i.test(pathname) ||
    /\/worker\.html$/i.test(pathname) ||
    /\/player\/(?:index\.html)?$/i.test(pathname)
  );
}

function isMutableRuntimeAsset(pathname) {
  return (
    /\/player\/[^/]+\.(?:js|css|ast|json)$/i.test(pathname) ||
    /\/manifests\/[^/]+\.(?:ast|json)$/i.test(pathname) ||
    /\/(?:manifest-digests|cartridge-checksums|manifest)\.json$/i.test(pathname) ||
    /\/player\.html$/i.test(pathname)
  );
}

function isHtmlErrorForDataOrCode(pathname, response) {
  if (!response || !response.headers) return false;
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  const expectsNonHtml = /\.(?:m?js|css|json|ast|astb|svg|wasm)$/i.test(pathname);
  return expectsNonHtml && ct.includes('text/html');
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(request, init) {
  try {
    return await fetch(request, init);
  } catch (firstErr) {
    await delay(200);
    return await fetch(request, init);
  }
}

async function warmOfflineCacheInBackground() {
  try {
    // Respect metered/Save-Data connections; users can still tap "Save Offline" explicitly.
    if (self.navigator && self.navigator.connection && self.navigator.connection.saveData) {
      return;
    }
    // Wait until initial route chunks & manifest finish loading so background warming
    // never competes for HTTP/2 streams or triggers CDN connection resets on first boot.
    await delay(4000);
    const cache = await caches.open(CACHE_NAME);
    const backgroundAssets = [
      ...PRECACHE_ASSETS.slice(CRITICAL_BOOT_ASSETS.length),
      ...LAZY_KNOWLEDGE_CHUNKS,
    ];
    const batchSize = 2;
    for (let i = 0; i < backgroundAssets.length; i += batchSize) {
      const batch = backgroundAssets.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (url) => {
          const existing = await cache.match(url);
          if (existing) return;
          const res = await fetch(url);
          if (res && res.ok && res.status === 200) {
            await cache.put(url, res);
          }
        })
      );
      await delay(120);
    }
  } catch {}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        CRITICAL_BOOT_ASSETS.map((url) =>
          fetchWithRetry(url, { cache: 'no-cache' })
            .then((res) => {
              if (res && res.ok && res.status === 200) {
                return cache.put(url, res);
              }
            })
            .catch(() => {})
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if ('navigationPreload' in self.registration) {
        try {
          await self.registration.navigationPreload.enable();
        } catch {}
      }
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
      await self.clients.claim();
      // Warm full offline player runtime asynchronously after initial boot settles
      void warmOfflineCacheInBackground();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CACHE_URLS' && Array.isArray(event.data.urls)) {
    caches.open(CACHE_NAME).then((cache) => {
      event.data.urls.forEach((u) => {
        fetch(u).then((r) => {
          if (r && r.ok && r.status === 200) cache.put(u, r);
        }).catch(() => {});
      });
    });
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept range requests (206 Partial Content video streaming), media files, non-http protocols,
  // crawler/agent discovery text files, preview hosts, or Vite dev server internals
  if (
    request.headers.has('range') ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    /\.(?:mp4|webm)$/i.test(url.pathname) ||
    url.pathname.endsWith('/llms.txt') ||
    url.pathname.endsWith('/llms-full.txt') ||
    url.pathname.endsWith('/agents.txt') ||
    url.pathname.endsWith('/robots.txt') ||
    url.pathname.endsWith('/sitemap.xml') ||
    url.pathname.endsWith('/sitemap.ast') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.search.includes('v=') ||
    url.search.includes('t=') ||
    url.search.includes('import') ||
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.hostname === 'ai.studio' ||
    url.hostname.endsWith('.ai.studio') ||
    url.hostname.endsWith('.run.app') ||
    url.hostname.endsWith('.usercontent.goog') ||
    url.hostname.endsWith('.webcontainer.io') ||
    url.hostname.endsWith('.local')
  ) {
    return;
  }

  // Navigation requests (HTML pages & embedded player.html iframes): Network-first with clean cache separation
  if (request.mode === 'navigate') {
    const isSubApp = isStandaloneSubAppPath(url.pathname) || request.destination === 'iframe';
    const cacheKey = isSubApp
      ? (/\/player\.html$/i.test(url.pathname) ? './player.html' : request)
      : './index.html';

    event.respondWith(
      (async () => {
        try {
          // Isolate preloadResponse so a transient preload reset still falls through to a fresh network fetch
          let preload = null;
          try {
            preload = await event.preloadResponse;
          } catch {
            preload = null;
          }
          if (preload && preload.ok) {
            const clone = preload.clone();
            caches.open(CACHE_NAME).then((cache) => {
              if (!isSubApp) {
                cache.put('./index.html', clone.clone());
              }
              cache.put(cacheKey, clone);
            }).catch(() => {});
            return preload;
          }

          const networkResponse = await fetchWithRetry(request, { cache: 'no-cache' });
          if (networkResponse && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              if (!isSubApp) {
                cache.put('./index.html', clone.clone());
              }
              cache.put(cacheKey, clone);
            }).catch(() => {});
          }
          return networkResponse;
        } catch {
          if (isSubApp) {
            const cachedSub =
              (await caches.match(request, { ignoreSearch: true })) ||
              (await caches.match(cacheKey));
            if (cachedSub) return cachedSub;
          } else {
            const cachedShell =
              (await caches.match('./index.html')) ||
              (await caches.match('./')) ||
              (await caches.match(request));
            if (cachedShell) return cachedShell;
          }
          return new Response('Offline Portal Ready', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          });
        }
      })()
    );
    return;
  }

  // Network-First with instant offline cache fallback for unhashed mutable runtime files & manifests
  // Prevents stale pre-deploy player scripts or manifests from breaking cartridges after a GitHub Pages update
  if (isMutableRuntimeAsset(url.pathname)) {
    event.respondWith(
      fetchWithRetry(request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.ok &&
            networkResponse.status === 200 &&
            !isHtmlErrorForDataOrCode(url.pathname, networkResponse)
          ) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request, { ignoreSearch: true })) ||
            (/\/manifest\.json$/i.test(url.pathname) ? await caches.match('./manifest.json') : null);
          if (cached) return cached;
          return new Response('Asset offline', { status: 503, statusText: 'Offline Resource' });
        })
    );
    return;
  }

  // Cache-First Strategy for immutable hashed bundles (/assets/*-<hash>.js), bytecode (.astb), SVGs, images & fonts
  // Guarantees 0 bytes of ongoing cellular data once stored on device.
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetchWithRetry(request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.ok &&
            networkResponse.status === 200 &&
            !isHtmlErrorForDataOrCode(url.pathname, networkResponse)
          ) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const fallback = await caches.match(request);
          if (fallback) return fallback;
          // Return a standard network error for uncached code/style assets so Vite's
          // dynamic-import retry & stale-chunk recovery trigger cleanly instead of a 503 MIME error
          if (/\.(?:m?js|css)$/i.test(url.pathname)) {
            return Response.error();
          }
          return new Response('Asset offline', { status: 503, statusText: 'Offline Resource' });
        });
    })
  );
});
