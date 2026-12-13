// Service worker de Clarea.
// Guarda las páginas que se visitan (y la ruta del día, que la app pide
// precargar) para poder abrirlas sin cobertura. Si una página no está
// guardada, muestra /offline. Los cambios hechos sin cobertura no pasan por
// aquí: la app los guarda en IndexedDB y los envía al volver la señal.

const VERSION = "clarea-v2";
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

// La app pide guardar de antemano páginas (la ruta del día y sus visitas).
self.addEventListener("message", (event) => {
  const datos = event.data;
  if (!datos || datos.tipo !== "precargar" || !Array.isArray(datos.urls)) return;
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(
        datos.urls
          .filter((u) => typeof u === "string" && u.startsWith("/"))
          .slice(0, 40)
          .map((u) =>
            fetch(u, { credentials: "same-origin", headers: { Accept: "text/html" } })
              .then((resp) => (resp.ok && !resp.redirected ? cache.put(u, resp) : null))
              .catch(() => null)
          )
      )
    )
  );
});
