/* Service worker minimal — requis pour l’installation PWA sur Android (Chrome).
 * Ne doit jamais rejeter le FetchEvent (sinon console : Failed to fetch / network error).
 */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener("fetch", (event) => {
  // Network-only avec filet de sécurité : la promesse ne doit pas être rejetée.
  event.respondWith(
    fetch(event.request).catch(() => {
      if (event.request.mode === "navigate") {
        return new Response(
          "<!DOCTYPE html><html lang=\"fr\"><head><meta charset=\"utf-8\"/><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/><title>Hors ligne</title></head><body><p>Connexion indisponible. Réessayez.</p></body></html>",
          {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/html; charset=utf-8" },
          },
        )
      }
      return new Response(null, {
        status: 503,
        statusText: "Service Unavailable",
      })
    }),
  )
})
