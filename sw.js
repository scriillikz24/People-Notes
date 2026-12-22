// Offline cache. Bump VERSION on every release so phones pick up new files.
const VERSION = 'people-notes-3.1.3';
const FONTS = ['caveat-latin-500-normal', 'caveat-latin-ext-500-normal', 'caveat-latin-700-normal', 'caveat-latin-ext-700-normal',
  'lora-latin-400-normal', 'lora-latin-ext-400-normal', 'lora-latin-400-italic', 'lora-latin-ext-400-italic',
  'lora-latin-600-normal', 'lora-latin-ext-600-normal',
  'space-grotesk-latin-400-normal', 'space-grotesk-latin-ext-400-normal', 'space-grotesk-latin-500-normal',
  'space-grotesk-latin-ext-500-normal', 'space-grotesk-latin-600-normal', 'space-grotesk-latin-ext-600-normal',
  'caveat-cyrillic-500-normal', 'caveat-cyrillic-700-normal', 'lora-cyrillic-400-normal', 'lora-cyrillic-400-italic', 'lora-cyrillic-600-normal'
].map(f => `./fonts/${f}.woff2`);
const FILES = ['./', './index.html', './manifest.webmanifest', './src/app.js', './src/app.css', './src/fonts.css',
  './src/core.js', './src/store.js', './src/orbit.js', './src/i18n.js', './src/sheet.js', './src/planets.js', './src/sky.js', './src/camera.js', './src/hero.js',
  './img/grain.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', ...FONTS];

// Each file is fetched fresh: `cache: 'reload'` skips the phone's HTTP cache
// and `?v=` skips GitHub's CDN, which can serve the old files for minutes
// after a push. Without this, a new VERSION could cache the old app.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(async f => {
    const res = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
    await c.put(f, res);
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Cache first: after the first visit the app never needs the network.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
