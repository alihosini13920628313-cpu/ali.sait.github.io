/* KAVOSH service worker — offline shell + stale-while-revalidate for static assets. */
const CACHE = 'kavosh-v1';
const OFFLINE_URLS = ['/', '/offline', '/icon.svg', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(OFFLINE_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  // Never cache authenticated or API traffic
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/dashboard') || url.pathname.startsWith('/secure-control-area')) return;

  if (request.destination === 'document') {
    event.respondWith(fetch(request).catch(() => caches.match(request).then((r) => r || caches.match('/offline'))));
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(request, res.clone()));
        return res;
      }).catch(() => cached);
      return cached || network;
    }),
  );
});
