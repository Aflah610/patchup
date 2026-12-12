// Patchup service worker: offline app shell + Emergency Pause.
// Never caches API responses (they contain private data).
const CACHE = "patchup-v2";
const PRECACHE = ["/pause", "/safety", "/icon.svg", "/manifest.webmanifest"];
const MAX_ENTRIES = 80; // old build chunks would otherwise pile up after every deploy

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

async function put(req, res) {
  if (!res.ok || res.type !== "basic") return;
  const cache = await caches.open(CACHE);
  await cache.put(req, res);
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) {
    if (!PRECACHE.includes(new URL(k.url).pathname)) await cache.delete(k);
  }
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) => hit || fetch(e.request).then((res) => (e.waitUntil(put(e.request, res.clone())), res)),
      ),
    );
    return;
  }
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((res) => (e.waitUntil(put(e.request, res.clone())), res))
        .catch(() => caches.match(e.request).then((hit) => hit || caches.match("/pause"))),
    );
  }
});
