// 缓存的版本号
const VERSION = "v2";

// 缓存名称
const CACHE_NAME = `krismile-blog-${VERSION}`;

// 需要缓存的静态资源名称
const APP_STATIC_RESOURCES = [
  "/",
  "/favicon.svg",
  "/manifest.json",
  "/offline",
  "/sw.js"
];

// 预加载的时候将静态资源进行缓存
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(APP_STATIC_RESOURCES);
    })()
  );
});

// 删除老的缓存数据
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
      await clients.claim();
    })()
  );
});

// 网络请求拦截，采用同源 GET 网络优先策略并在离线时回退缓存
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // 过滤掉 API 和 Pagefind 索引请求
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/pagefind")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) {
          return cached;
        }
        if (event.request.mode === "navigate") {
          return caches.match("/offline");
        }
        return Response.error();
      })
  );
});