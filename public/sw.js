// 缓存版本号（升级版本以清除旧版遗留缓存）
const VERSION = "v3";
const CACHE_NAME = `krismile-blog-${VERSION}`;
const OFFLINE_URL = "/offline";

// 仅预缓存离线提示页，不再缓存普通页面和 sw.js 自身
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .catch(() => {
        // 离线页预缓存失败不应阻断新 Service Worker 安装接管
      })
  );
});

// 激活后立即清理所有历史旧缓存并接管现有页面
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.map((name) => (name !== CACHE_NAME ? caches.delete(name) : Promise.resolve()))
      );
      await self.clients.claim();
    })()
  );
});

// 仅在同源 GET 页面导航真正断网时回退离线页；
// 不再调用 cache.put 缓存任何请求，避免 POST 报错或旧页面长期残留。
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => {
      const offlinePage = await caches.match(OFFLINE_URL);
      return offlinePage || Response.error();
    })
  );
});