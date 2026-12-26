/**
 * Item 8: caches the app shell so the installed app opens offline.
 * Runtime caching: the first online visit stores HTML/JS/CSS/icons as they are fetched,
 * so hashed asset names never need to be listed here. Bump CACHE when the shell shape changes.
 * /health and all /api/ requests always go to the network (live/server data, never cached).
 */
const CACHE = 'funfinance-shell-v3'
const SHELL = ['/', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname === '/health' ||
    url.pathname.startsWith('/api/')
  ) return
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ??
        fetch(event.request).then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((cache) => cache.put(event.request, copy))
          return res
        }),
    ),
  )
})
