const CACHE_NAME = "microblock-app-player-v8";
const ASSETS = [
  "./p.html",
  "./ble-app-player.html",
  "./player-manifest.json",
  "./images/logo/icon-192x192.png",
  "./images/logo/icon-512x512.png",
  "./js/ble-app-export.js",
  "./js/pako.min.js",
  "./js/zip.min.js",
  "./favicon.ico"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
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
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || fetch(event.request))
  );
});
