/* Tajweedia Academy service worker: app shell offline, live Quran data online */
const VERSION = 'tj-v1';
const SHELL = [
  './', './index.html', './manifest.json', './logo.png',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/maskable-512.png', './icons/apple-touch-icon-180.png'
];
const INDEX = new URL('./index.html', self.location.href).href;

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache:'reload'})).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const res = await (timeoutMs ? Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs))
    ]) : fetch(req));
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) {
    cache.put(req, res.clone());
    if (cacheName === 'tj-media') prune(cacheName, 80);
  }
  return res;
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const fresh = fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return hit || (await fresh) || Response.error();
}

async function prune(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map(k => cache.delete(k)));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      e.respondWith((async () => {
        try {
          const res = await fetch(req);
          const cache = await caches.open(VERSION);
          cache.put(INDEX, res.clone());
          return res;
        } catch (err) {
          const hit = await caches.match(INDEX) || await caches.match('./');
          return hit || new Response(
            '<!doctype html><meta charset="utf-8"><title>Tajweedia Academy</title><body style="font-family:sans-serif;padding:2rem;background:#fff8ea;color:#2d3a5a"><h1>🌙 Tajweedia Academy</h1><p>You are offline. Open the app once while connected to finish setting it up.</p></body>',
            {headers: {'Content-Type': 'text/html; charset=utf-8'}}
          );
        }
      })());
      return;
    }
    e.respondWith(cacheFirst(req, VERSION).catch(() => caches.match(INDEX)));
    return;
  }

  const host = url.hostname;
  if (host.endsWith('fonts.googleapis.com') || host.endsWith('fonts.gstatic.com')) {
    e.respondWith(staleWhileRevalidate(req, 'tj-fonts'));
    return;
  }
  if (host === 'api.alquran.cloud' || host === 'api.quran.com' || host.endsWith('quran.com')) {
    e.respondWith(networkFirst(req, 'tj-api', 8000).catch(() => Response.error()));
    return;
  }
  if (host === 'everyayah.com' || host.endsWith('everyayah.com')) {
    e.respondWith(cacheFirst(req, 'tj-media').catch(() => Response.error()));
    return;
  }
});
