/* 英语冒险岛 · PWA Service Worker
   策略：网络优先（保证每次打开都是最新版），断网时回退到本地缓存。
   /api/ 下的请求完全不缓存，避免影响实时对战与排行榜。 */
var CACHE = "eq-online-v2";
self.addEventListener("install", function (e) { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.indexOf("/api/") === 0) return;
  e.respondWith(
    fetch(e.request).then(function (r) {
      if (r && r.status === 200 && r.type === "basic") {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {});
      }
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (r) {
        return r || caches.match("/index.html");
      });
    })
  );
});
