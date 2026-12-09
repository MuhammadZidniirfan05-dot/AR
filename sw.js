const CACHE_NAME = "ar-organ-v1";

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/organ.html",
  "/compare.html",
  "/quiz.html",
  "/glossary.html",
  "/flashcard.html",
  "/404.html",
  "/manifest.json",
  "/css/style.css",
  "/js/data.js",
  "/js/i18n.js",
  "/js/app.js",
  "/js/viewer.js",
  "/js/compare.js",
  "/js/quiz.js",
  "/js/glossary.js",
  "/js/flashcard.js",
  "/img/favicon.svg",
  "/img/icon-192.png",
  "/img/icon-512.png",
  "/img/apple-touch-icon.png",
  "/img/jantung.webp",
  "/img/paru-paru.webp",
  "/img/otak.webp",
  "/img/lambung.webp",
  "/img/ginjal.webp",
  "/img/hati.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(oldKey => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableResponse(response) {
  return Boolean(response && response.status === 200);
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") {
    return;
  }

  const reqUrl = new URL(event.request.url);
  const isSameOrigin = reqUrl.origin === self.location.origin;
  const isModelViewerCdn = reqUrl.hostname === "ajax.googleapis.com";

  if (!isSameOrigin && !isModelViewerCdn) {
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(networkRes => {
          if (isCacheableResponse(networkRes)) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
          }
          return networkRes;
        })
        .catch(() =>
          caches
            .match(event.request)
            .then(cached => cached || caches.match("/index.html"))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedRes => {
      if (cachedRes) {
        return cachedRes;
      }
      return fetch(event.request).then(networkRes => {
        if (isCacheableResponse(networkRes)) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return networkRes;
      });
    })
  );
});
