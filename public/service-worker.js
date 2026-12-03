/*
 * Miga Mía — Offline-Capable Auto-Updating Service Worker (Vercel PWA Ready)
 *
 * Update strategy:
 * - HTML navigations (`index.html`), main JS/CSS bundles, and `manifest.json`:
 *   NETWORK-FIRST (falls back to cache only when offline) so new Vercel deployments
 *   (new story scenes, cities, balance updates) reach players automatically without
 *   clearing browser data.
 * - Static images/icons: STALE-WHILE-REVALIDATE for instant 60fps loads + background refresh.
 * - `self.skipWaiting()` on install & `self.clients.claim()` on activate.
 * - Old cache buckets are automatically purged on activate; `localStorage` saves are NEVER touched.
 */

const CACHE_VERSION = 'miga-mia-v2';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const APP_CACHE = `${CACHE_VERSION}-app`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const ACTIVE_CACHES = new Set([CORE_CACHE, APP_CACHE, ASSET_CACHE]);

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/assets/aistudio/Gemini_Generated_Image_lnvg39lnvg39lnvg_ba0a5a37.jpg',
];

const BYPASS_HOST_PATTERNS = [
  'googlesyndication.com',
  'doubleclick.net',
  'googleadservices.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'imasdk.googleapis.com',
  'crazygames.com',
  'sdk.crazygames.com',
];

function isAppCodeRequest(request, url) {
  if (request.mode === 'navigate') return true;
  const dest = request.destination;
  if (dest === 'document' || dest === 'script' || dest === 'style' || dest === 'worker') {
    return true;
  }
  const path = url.pathname;
  return (
    path === '/' ||
    path.endsWith('.html') ||
    path.endsWith('.js') ||
    path.endsWith('.mjs') ||
    path.endsWith('.css') ||
    path === '/manifest.json'
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip non-HTTP(S) schemes (chrome-extension:, data:, blob:)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept ad networks, service worker script itself, or range-requested video streams
  if (BYPASS_HOST_PATTERNS.some((host) => url.hostname.includes(host))) return;
  if (url.origin === self.location.origin && url.pathname === '/service-worker.js') return;
  if (request.headers.has('range') || url.pathname.endsWith('.mp4')) return;

  // 1) Navigation requests (index.html): Network-First with cache revalidation
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CORE_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          return cached || caches.match('/') || Response.error();
        }),
    );
    return;
  }

  // 2) Same-origin main app scripts, styles, and manifest: Network-First (offline fallback)
  if (url.origin === self.location.origin && isAppCodeRequest(request, url)) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches
              .open(APP_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || Response.error();
        }),
    );
    return;
  }

  // 3) Same-origin static assets (images, icons, audio, JSON data): Stale-While-Revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
              const copy = networkResponse.clone();
              caches
                .open(ASSET_CACHE)
                .then((cache) => cache.put(request, copy))
                .catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || networkPromise;
      }),
    );
    return;
  }

  // 4) Google Fonts: Cache-First for crisp offline typography
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response && response.ok) {
                const copy = response.clone();
                caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
              }
              return response;
            })
            .catch(() => cached),
      ),
    );
  }
});
