// Service worker Inventra (version web installable hors ligne).
// Met en cache toutes les pages au premier chargement ; ensuite l'application fonctionne sans Internet.
const CACHE = "inventra-offline-v1"

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    try {
      const res = await fetch("/precache.json", { cache: "no-store" })
      const { urls } = await res.json()
      await Promise.all(urls.map((u) => cache.add(u).catch(() => {})))
    } catch (e) { /* pas de liste : mise en cache à la volée */ }
    await self.skipWaiting()
  })())
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET") return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return // images / API externes : réseau direct
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cached = await cache.match(req)
    // Mise à jour en arrière-plan, réponse immédiate depuis le cache
    const network = fetch(req).then((res) => { if (res && res.status === 200) cache.put(req, res.clone()); return res }).catch(() => null)
    if (cached) { event.waitUntil(network); return cached }
    const res = await network
    if (res) return res
    if (req.mode === "navigate") {
      const fallback = (await cache.match(url.pathname.endsWith("/") ? url.pathname : url.pathname + "/")) || (await cache.match("/"))
      if (fallback) return fallback
    }
    return new Response("Hors ligne", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
  })())
})
