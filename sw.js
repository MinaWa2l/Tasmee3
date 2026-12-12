const CACHE_NAME = 'tasmee3-v31'; // Update this number on every new deployment
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './melody.js',
  './pull-refresh.js',
  './deacon.webp',
  './deacon-depth.png',
  './logo_hifz_192app.png',
  './logo_hifz_512app.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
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

  // Skip non-GET requests and external API calls (Apps Script, QR, CDN)
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) {
    return;
  }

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
      .catch(() => caches.match(req))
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
