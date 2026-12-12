// Service worker de Clarea.
// Fase 0: guarda la "carcasa" de la app para que abra sin cobertura y
// muestra /offline si una página no está guardada. El guardado de visitas
// sin conexión (cola local + sincronización) llega en la fase 2.

const VERSION = "clarea-v1";
const PRECACHE = ["/offline", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase y demás: directo a la red

  // Ficheros estáticos con hash: primero caché.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (guardado) =>
          guardado ||
          fetch(request).then((resp) => {
            const copia = resp.clone();
            caches.open(VERSION).then((c) => c.put(request, copia));
            return resp;
          })
      )
    );
    return;
  }

  // Páginas: primero red; si no hay, la última copia o la página offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp.ok) {
            const copia = resp.clone();
            caches.open(VERSION).then((c) => c.put(request, copia));
          }
          return resp;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/offline")))
    );
  }
});
