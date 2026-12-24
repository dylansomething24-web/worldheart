// Network first: always try for the newest files, fall back to the saved copy offline. Never touches saved games.
const PRE = 'worldheart-', CACHE = PRE + 'v29', BASE = self.registration.scope;
const ASSETS = ['', 'index.html', 'manifest.json', 'data.js', 'engine.js', 'art.js', 'sound.js', 'ui.js', 'icons/icon-192.png', 'icons/icon-512.png'].map(p => BASE + p);
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(BASE)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.open(CACHE).then(k => k.match(e.request, { ignoreSearch: true }))));
});
