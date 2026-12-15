const CACHE_NAME = 'tasmee3-v37'; // Update this number on every new deployment
const JSQR_URL = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './melody.js',
  './pull-refresh.js',
  './xmas-la7n.js',
  './deacon.webp',
  './deacon-depth.png',
  './logo_hifz_192app.png',
  './logo_hifz_512app.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(ASSETS);
      // Cache jsQR separately so an external CDN hiccup never blocks SW install
      await cache.add(JSQR_URL).catch(() => {});
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => (key !== CACHE_NAME ? caches.delete(key) : null)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Serve jsQR from cache first (pinned version, never changes)
  if (req.url === JSQR_URL) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // Skip other external requests (Worker API, Google Fonts, etc.)
  if (!req.url.startsWith(self.location.origin)) return;

  // Network-first: always get the latest version when online, fallback to cache offline
  event.respondWith(
    fetch(new Request(req, { cache: 'no-cache' }))
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});

// Tapping a notification opens (or focuses) the app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    })
  );
});