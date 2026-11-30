/* Purin Service Worker（P4 PWA）
 * 策略：
 *  - 静态资源（同源 GET）：cache-first + 后台更新，断网也能打开 App 壳
 *  - 页面导航：network-first，拿不到再回退缓存（保证发版后 index.html 是新的）
 *  - /commercial.json、/api/*、/admin/*：永远走网络（商用开关与授权必须实时）
 */
const CACHE = "purin-integrated-v1";
const PRECACHE = [
  "/purin/",
  "/purin/index.html",
  "/purin/manifest.webmanifest",
  "/purin/favicon.png",
  "/purin/icon-192.png",
  "/purin/icon-512.png",
  "/purin/icon-maskable.png",
  "/purin/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("purin-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isAlwaysNetwork(pathname) {
  return pathname === "/purin/commercial.json" || pathname.startsWith("/api/") || pathname.startsWith("/admin/");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/purin/")) return;
  if (isAlwaysNetwork(url.pathname)) return; // 直接放行，不接管

  if (request.mode === "navigate") {
    // 页面导航：network-first，回退缓存壳
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("/purin/", copy));
          return response;
        })
        .catch(() => caches.match("/purin/").then((cached) => cached ?? caches.match("/purin/index.html"))),
    );
    return;
  }

  // 静态资源：cache-first + 后台刷新
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached ?? network;
    }),
  );
});
