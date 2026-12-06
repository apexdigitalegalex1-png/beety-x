// Caches only static assets. API calls and anything authenticated are never cached.
const CACHE = 'bx-static-v3';
const ASSETS = ['index.html', 'css/style.css', 'js/api.js', 'js/ui.js', 'js/data.js', 'js/i18n.js', 'img/logo.png', 'img/hero.jpg', 'img/villa.jpg'];
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
