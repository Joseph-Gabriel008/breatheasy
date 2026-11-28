const CACHE_NAME = 'breatheeasy-shell-v2';
const DATA_CACHE_NAME = 'breatheeasy-data-v1';
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/theme-init.js',
];
const DATA_TTL_MS = 10 * 60 * 1000;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![CACHE_NAME, DATA_CACHE_NAME].includes(key))
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

async function networkFirst(request, cacheName, ttlMs = 0) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      await cache.put(request, copy);
      if (ttlMs > 0) {
        const stored = await cache.match(request);
        if (stored) {
          const headers = new Headers(stored.headers);
          headers.set('x-breatheeasy-cached-at', String(Date.now()));
          await cache.put(request, new Response(await stored.blob(), { headers }));
        }
      }
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached && ttlMs > 0) {
      const cachedAt = Number(cached.headers.get('x-breatheeasy-cached-at') || 0);
      if (Date.now() - cachedAt > ttlMs) {
        return new Response('Cached data is stale', { status: 503 });
      }
    }
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isAirData =
    url.hostname === 'air-quality-api.open-meteo.com' ||
    url.hostname === 'geocoding-api.open-meteo.com';

  if (isAirData) {
    event.respondWith(networkFirst(request, DATA_CACHE_NAME, DATA_TTL_MS));
    return;
  }

  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, CACHE_NAME));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
