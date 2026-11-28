/* Service worker: makes the app installable and keeps its screens (JS, CSS, icons, fonts) on the device so it opens
 * quickly. It NEVER stores business data: anything under /api/ (and /actuator/) always goes straight to the network,
 * so sales, stock and customer data are never kept in a cache and never shown stale.
 * When the network is down, opening a page shows /offline.html instead of the browser's error screen.
 * Bump VERSION when you change this file so old caches are cleaned up. */
const VERSION = 'v1';
const SHELL = `erp-shell-${VERSION}`;
const ASSETS = `erp-assets-${VERSION}`;
const PRECACHE = ['/offline.html', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)));
  // The new version waits until the person taps "Update" in the app (see src/pwa/pwa.js), so nobody is
  // reloaded in the middle of a sale.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, ASSETS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                       // posts, uploads, deletes: always live
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;         // other sites (Google Fonts...) are left to the browser
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/actuator/')) return;   // never cache data

  // Opening a page: always try the network first (so a new deploy shows at once); offline -> friendly page.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }

  // Built files have a hash in their name (/assets/index-ab12cd.js): safe to keep forever, serve instantly.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(ASSETS).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }))),
    );
    return;
  }

  // Icons, manifest, small static files: show the saved copy now, refresh it in the background.
  if (/\.(png|svg|ico|webmanifest|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(SHELL).then((cache) =>
        cache.match(req).then((hit) => {
          const refresh = fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => hit);
          return hit || refresh;
        })),
    );
  }
});
