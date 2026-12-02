const CACHE_NAME = "tehpoci-pos-v1";
const PRECACHE_URLS = ["/", "/closing", "/logo.jpg", "/favicon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: "no-cache" })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jangan cache halaman admin/backoffice atau API mutasi/admin
  if (
    url.pathname.startsWith("/backofficeya") ||
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/api/gate")
  ) {
    return;
  }

  // Static Next.js hashed assets: Cache-first agar JS/CSS bundle selalu tersedia saat offline
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Navigasi halaman POS & /api/products: Network-first, fallback ke cache jika server mati/offline
  if (
    request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname === "/closing" ||
    url.pathname.startsWith("/api/products") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".ico")
  ) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === "navigate") {
            const homeFallback = await caches.match("/");
            if (homeFallback) return homeFallback;
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        })
    );
  }
});
