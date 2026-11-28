
/* =========================================================
   SHOPPING LIST
   Service Worker
========================================================= */


/* ---------------------------------------------------------
   1. VERSIONE CACHE
--------------------------------------------------------- */

// IMPORTANTE:
// Quando pubblichiamo una nuova versione dell'app,
// incrementiamo questo numero.

const CACHE_PREFIX = "shopping-list-";

const CACHE_NAME = "shopping-list-v2";


/* ---------------------------------------------------------
   2. FILE DA SALVARE OFFLINE
--------------------------------------------------------- */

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


/* ---------------------------------------------------------
   3. INSTALLAZIONE
--------------------------------------------------------- */

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then(cache => {
                return cache.addAll(FILES_TO_CACHE);
            })

            .then(() => {
                return self.skipWaiting();
            })

    );

});


/* ---------------------------------------------------------
   4. ATTIVAZIONE
--------------------------------------------------------- */

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(cacheNames => {

                const oldCaches = cacheNames.filter(cacheName => {

                    return (
                        cacheName.startsWith(CACHE_PREFIX) &&
                        cacheName !== CACHE_NAME
                    );

                });

                return Promise.all(

                    oldCaches.map(cacheName => {
                        return caches.delete(cacheName);
                    })

                );

            })

            .then(() => {
                return self.clients.claim();
            })

    );

});


/* ---------------------------------------------------------
   5. GESTIONE RICHIESTE
--------------------------------------------------------- */

self.addEventListener("fetch", event => {

    const request = event.request;

    // Gestiamo solamente richieste GET.
    if (request.method !== "GET") {
        return;
    }

    const requestURL = new URL(request.url);

    // Non gestiamo richieste verso altri domini.
    if (requestURL.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        fetch(request)

            .then(networkResponse => {

                // Salviamo solamente risposte valide.
                if (
                    networkResponse &&
                    networkResponse.status === 200 &&
                    networkResponse.type === "basic"
                ) {

                    const responseCopy = networkResponse.clone();

                    caches.open(CACHE_NAME)
                        .then(cache => {
                            cache.put(request, responseCopy);
                        });

                }

                // Restituiamo sempre la versione online.
                return networkResponse;

            })

            .catch(async () => {

                // Se manca la connessione,
                // utilizziamo la versione salvata.

                const cachedResponse = await caches.match(request);

                if (cachedResponse) {
                    return cachedResponse;
                }

                // Se è una navigazione, proviamo a
                // restituire la pagina principale.
                if (request.mode === "navigate") {

                    const cachedPage = await caches.match("./index.html");

                    if (cachedPage) {
                        return cachedPage;
                    }

                }

                return new Response(
                    "Contenuto non disponibile offline.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=UTF-8"
                        }
                    }
                );

            })

    );

});
