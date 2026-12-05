// Caches only static assets. API calls and anything authenticated are never cached.
const CACHE = 'bx-static-v1';
const ASSETS = ['index.html', 'css/style.css', 'js/api.js', 'js/ui.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
