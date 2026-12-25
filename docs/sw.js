const CACHE_PREFIX = "vectorforge-studio-";
const CACHE_NAME = `${CACHE_PREFIX}v0.3.0-2`;
const APP_SHELL = ["/vectorforge-studio/", "/vectorforge-studio/index.html"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(
          APP_SHELL.map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
  self.skipWaiting();
});

// Other apps of the same address keep their caches here too: remove only our own old ones.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

async function fromNetwork(request, options) {
  const response = await fetch(request, options);
  if (response.ok && new URL(request.url).origin === self.location.origin) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  // The page itself comes from the network first, so that a new version is seen
  // at once. Without a network, and for the files it names, the cache answers.
  event.respondWith(
    request.mode === "navigate"
      ? fromNetwork(request, { cache: "no-cache" }).catch(
          async () =>
            (await caches.match(request)) ?? caches.match(APP_SHELL[0]),
        )
      : caches.match(request).then((cached) => cached ?? fromNetwork(request)),
  );
});
