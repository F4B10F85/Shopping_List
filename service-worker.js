
const CACHE_NAME = "shopping-list-v1";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./manifest.json",
    "./assets/css/variables.css",
    "./assets/css/layout.css",
    "./assets/css/components.css",
    "./assets/css/main.css",
    "./assets/js/utils.js",
    "./assets/js/router.js",
    "./assets/js/app.js"
];

/**
 * Installazione e cache dei file principali.
 */
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

/**
 * Attivazione e pulizia delle vecchie cache.
 */
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames
                    .filter(cacheName => cacheName !== CACHE_NAME)
                    .map(cacheName => caches.delete(cacheName))
            );
        }).then(() => self.clients.claim())
    );
});

/**
 * Recupero dei file dalla cache quando possibile.
 */
self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") {
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(event.request);
        })
    );
});
