// Minimal service worker: caches the app shell so it still opens (with
// whatever was last recorded) even without a network connection, and is
// also what lets browsers offer the "install as app" prompt.
// Note: service workers only run on a secure origin (https:// or
// http://localhost). Opening this app directly from a local file (file://)
// will simply skip registration — the app still works fine, it just won't
// be installable/offline-capable until it's hosted somewhere.

const CACHE_NAME = "routineflow-v1";
const APP_SHELL = ["./", "./index.html", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-512-maskable.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // only handle same-origin GET requests; let everything else (e.g. the
  // Google Fonts request) pass straight through to the network
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
