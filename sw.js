// Keeps a copy of Stroke Review on the device so it opens without a signal.
// Winter Perg (perg/) shares this site and has its own copy and its own sw.js: leave its files and caches alone.
// Change the version when FILES changes. A test checks that every file index.html loads is listed.
const CACHE = 'kdbc-stroke-review-v1';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&display=swap';
const FILES = [
  './',
  'styles.css', 'release.css', 'player.css', 'stabilize.css', 'library.css', 'library-pass2.css', 'library-final.css',
  'shortlist-sync.css', 'export.css', 'fullscreen-fix.css', 'history.css', 'look.css',
  'shared-drills.js', 'app.js', 'release.js', 'player.js', 'stabilize.js', 'library.js', 'library-pass2.js',
  'library-final.js', 'shortlist-sync.js', 'feedback-expansion.js', 'export.js', 'release14-fix.js', 'history.js',
  'offline.js', 'kdbc-logo.jpeg'
];
const HOME = new URL('./', self.location).href;
const SAVED = new Set(FILES.map(file => new URL(file, self.location).href));
const WEAK_SIGNAL_MS = 3000;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll([...SAVED].map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('kdbc-stroke-review-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(savedFirst(request));
    return;
  }
  url.search = '';
  url.hash = '';
  const key = url.href === `${HOME}index.html` ? HOME : url.href;
  if (SAVED.has(key)) event.respondWith(liveFirst(event, key));
});

async function savedFirst(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
  return response;
}

// Live first, so updates show right away. The saved copy steps in with no signal, a weak signal or a server error.
function liveFirst(event, key) {
  const opened = caches.open(CACHE);
  const live = fetch(event.request).then(async response => {
    if (response.ok) await (await opened).put(key, response.clone());
    return response;
  });
  event.waitUntil(live.catch(() => {}));
  return opened.then(cache => cache.match(key)).then(saved => {
    if (!saved) return live;
    const fallback = new Promise(resolve => setTimeout(resolve, WEAK_SIGNAL_MS, saved));
    return Promise.race([live.then(response => (response.ok ? response : saved)).catch(() => saved), fallback]);
  });
}
