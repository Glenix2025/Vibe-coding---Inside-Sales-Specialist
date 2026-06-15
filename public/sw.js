const CACHE_NAME = "job-tracker-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/manifest.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch((err) => {
        console.warn("Cache warning during installation (assets might dynamically build first):", err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  // Only intercept HTTP/HTTPS, skip other types (like chrome-extension or hot reload websockets)
  if (!e.request.url.startsWith("http")) return;

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch fresh copy in the background to update cache
        fetch(e.request)
          .then((response) => {
            if (response.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(e.request, response));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(e.request)
        .then((response) => {
          if (response.status === 200 && e.request.method === "GET") {
            const responseCopy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, responseCopy));
          }
          return response;
        })
        .catch(() => {
          if (e.request.mode === "navigate") {
            return caches.match("/");
          }
        });
    })
  );
});
