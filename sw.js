/* DAILY SCREEN Service Worker
   方針:
   - HTML(号ページ/トップ)は network-first: オンライン時は常に最新を表示し、
     取得できたページはキャッシュしてオフラインでも読めるようにする
   - CSS・アイコン等の静的アセットは cache-first + 裏で更新 (stale-while-revalidate)
   - 画像は取得したものをキャッシュし、オフライン時はキャッシュから出す
   キャッシュ名にバージョンを含む。sw.js を更新したら VERSION を上げること。 */
const VERSION = "ds-v3";
const STATIC_CACHE = VERSION + "-static";
const PAGE_CACHE = VERSION + "-pages";
const IMG_CACHE = VERSION + "-images";

const CORE = [
  "/daily-screen/index.html",
  "/daily-screen/style.css",
  "/daily-screen/offline.html",
  "/daily-screen/manifest.json",
  "/daily-screen/pwa.js",
  "/daily-screen/favorites.html",
  "/daily-screen/features.html",
  "/daily-screen/tutorials.html",
  "/daily-screen/icon-192.png",
  "/daily-screen/icon-512.png",
  "/daily-screen/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // ページ遷移・HTML: network-first (最新優先、失敗時はキャッシュ→オフライン用ページ)
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(PAGE_CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then(
            (hit) => hit || caches.match("/daily-screen/offline.html")
          )
        )
    );
    return;
  }

  // 画像: cache-first、なければ取得してキャッシュ
  if (req.destination === "image") {
    event.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(IMG_CACHE).then((cache) => cache.put(req, copy));
          return res;
        });
      })
    );
    return;
  }

  // それ以外 (CSS/JS/マニフェスト等): stale-while-revalidate
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
