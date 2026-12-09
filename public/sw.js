/*
 * Offline support for the CAA app (no build-time dependency).
 *
 * - Install: caches the app shell (index.html) and every asset it references
 *   (hashed JS/CSS), so the app opens without internet after the first visit.
 * - Navigation: network first (gets new deploys), cached shell when offline.
 * - Same-origin assets and Google Fonts: cache first, then network (hashed
 *   file names never change content, so a cached copy is always right).
 *
 * The child's data lives in localStorage, never in these caches.
 */
const CACHE = "caa-shell-v1"
const SCOPE = self.registration.scope // e.g. https://host/PROJETO-CAA/

async function cacheShell() {
  const cache = await caches.open(CACHE)
  const response = await fetch(SCOPE, { cache: "no-cache" })
  if (!response.ok) return
  const html = await response.clone().text()
  await cache.put(SCOPE, response)
  const assets = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), (match) => match[1])
    .filter((url) => !/^(https?:)?\/\//.test(url) || url.startsWith(SCOPE))
    .map((url) => new URL(url, SCOPE).href)
  await Promise.all(
    assets.map((url) =>
      fetch(url)
        .then((asset) => asset.ok && cache.put(url, asset))
        .catch(() => undefined),
    ),
  )
}

self.addEventListener("install", (event) => {
  event.waitUntil(cacheShell().then(() => self.skipWaiting()))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(SCOPE, copy))
          }
          return response
        })
        .catch(() => caches.match(SCOPE)),
    )
    return
  }

  const cacheable =
    url.href.startsWith(SCOPE) || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com"
  if (!cacheable) return

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok || response.type === "opaque") {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
