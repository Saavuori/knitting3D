// Keeps a copy of everything so the installed app opens without a connection.
// Online visits always get the newest files; the copy is only a fallback.
const CACHE = 'loopwise-1';
const names = 'stockinette garter rib1 rib2 seed basket cable lace beanie cowl mitt scarf'.split(' ');
const FILES = ['./', 'css/app.css', 'manifest.webmanifest', 'fonts/fredoka.woff2', 'fonts/atkinson.woff2', 'img/icon.svg', 'img/icon-192.png',
  ...'app stage fabric technique content yarn knit-core lib/three.module.min lib/three.core.min lib/OrbitControls lib/RoomEnvironment'.split(' ').map(f => `js/${f}.js`),
  'models/index.json', ...names.map(n => `models/${n}.bin`), ...[...names, 'caston', 'knit', 'purl', 'yo', 'k2tog', 'cablecross', 'bindoff'].map(n => `img/${n}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('loopwise-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
