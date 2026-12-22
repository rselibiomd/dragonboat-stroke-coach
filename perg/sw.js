// Network first, so updates show right away; the saved copy is used without a signal.
const CACHE = 'winter-perg-v3';
const FILES = ['./', 'index.html', 'style.css', 'strength.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('winter-perg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: !font });
    if (font && saved) return saved;
    try {
      const live = fetch(e.request);
      // On a weak signal, fall back to the saved copy after 3 seconds.
      const res = await (saved ? Promise.race([live, new Promise((_, no) => setTimeout(no, 3000))]) : live);
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  })());
});
