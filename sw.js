/* Nutrialize service worker
 * - App shell: stale-while-revalidate (loads instantly, also offline, updates in background)
 * - Fonts + recipe/product images: runtime cache so thumbnails still show offline
 * - API JSON (TheMealDB, Open Food Facts, /api/*): NOT handled here. The page stores
 *   those responses itself in localStorage (see pwa.js) so freshness is under app control.
 *
 * Bump VERSION on every release so old caches are deleted.
 */
const VERSION = 'v1';
const SHELL_CACHE = `nutrialize-shell-${VERSION}`;
const RUNTIME_CACHE = `nutrialize-runtime-${VERSION}`;
const MAX_RUNTIME_ENTRIES = 120;

const SHELL_FILES = [
  '/',
  '/index.html',
  '/style.css',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // allSettled: one missing file (e.g. an icon path) must not break installation
    await Promise.allSettled(SHELL_FILES.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL_CACHE, RUNTIME_CACHE];
    const names = await caches.keys();
    await Promise.all(
      names.filter(n => n.startsWith('nutrialize-') && !keep.includes(n)).map(n => caches.delete(n))
    );
    await self.clients.claim();
  })());
});

function isApiRequest(url) {
  return (
    url.hostname === 'world.openfoodfacts.org' ||
    (url.hostname.endsWith('themealdb.com') && url.pathname.startsWith('/api/')) ||
    (url.origin === self.location.origin && url.pathname.startsWith('/api/'))
  );
}

function isRuntimeAsset(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    (url.hostname.endsWith('themealdb.com') && url.pathname.startsWith('/images/')) ||
    url.hostname.endsWith('images.openfoodfacts.org') ||
    url.hostname.endsWith('static.openfoodfacts.org')
  );
}

async function trimCache(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) {
    await Promise.all(keys.slice(0, keys.length - max).map(k => cache.delete(k)));
  }
}

async function staleWhileRevalidate(request, cacheName, { fallbackUrl } = {}) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: false });

  const network = fetch(request)
    .then(response => {
      // Cache good responses and opaque cross-origin ones (images, fonts)
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone()).then(() => {
          if (cacheName === RUNTIME_CACHE) trimCache(cacheName, MAX_RUNTIME_ENTRIES);
        });
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    network.catch(() => {}); // refresh in the background
    return cached;
  }

  const response = await network;
  if (response) return response;

  if (fallbackUrl) {
    const fallback = await cache.match(fallbackUrl);
    if (fallback) return fallback;
  }
  return new Response('Offline', { status: 503, statusText: 'Offline' });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (isApiRequest(url)) return; // let the page handle API data

  // Page navigations: serve the cached app shell when the network is down
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        return response;
      } catch (err) {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match('/index.html')) || (await cache.match('/')) ||
          new Response('Offline', { status: 503, statusText: 'Offline' });
      }
    })());
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    return;
  }

  if (isRuntimeAsset(url)) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
  }
});
