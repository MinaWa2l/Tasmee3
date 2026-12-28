const CACHE_NAME = 'tasmee3-v103'; // Bump on every deployment
const JSQR_URL = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './christmas.css',
  './app.js',
  './christmas.js',
  './melody.js',
  './pull-refresh.js',
  './xmas-la7n.js',
  './default_avatar.png',
  './deacon.webp',
  './deacon-depth.png',
  './logo_hifz_192.png',
  './logo_hifz_512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        [...ASSETS, JSQR_URL].map(url =>
          fetch(url, { cache: 'no-store' })
            .then(res => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => {})
        )
      )
    )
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

  // Serve jsQR from cache first
  if (req.url === JSQR_URL) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res && res.ok) {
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

  // Network-first using req.url (avoids RequestInit 'navigate' crash)
  event.respondWith(
    fetch(req.url, { cache: 'no-store' })
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return (await caches.match('./index.html')) || (await caches.match('./'));
        }
        return Response.error();
      })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    })
  );
});