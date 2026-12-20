const prefix = "ambient:" + self.registration.scope;
const nameOfCache = prefix + "__VERSION__";
const paths = "__FILES__";
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(nameOfCache).then((cache) => cache.addAll(paths))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== nameOfCache)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  const path = url.href.slice(self.registration.scope.length) || "index.html";
  if (!paths.includes(path)) return;
  e.respondWith(
    caches
      .open(nameOfCache)
      .then(async (cache) => (await cache.match(path)) || fetch(e.request)),
  );
});
