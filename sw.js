// 每次发布修改时递增版本，确保新配置和资源一起更新。
const VERSION = "v8";
const PREFIX = "wedding-" + self.registration.scope + "-";
const CACHE = PREFIX + VERSION;
const files = ["./index.html", "./style.css", "./app.js", "./manifest.json",
  "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];
const optional = ["./assets/bg.jpg", "./assets/love-piano-intro.mp3"];
const allowed = new Set([...files,...optional].map(path => new URL(path,self.location).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(files.map(path => new Request(path + "?release=" + VERSION,{cache:"reload"})));
    // 音乐和背景下载失败时仍可安装，后续访问会补缓存。
    await Promise.allSettled(optional.map(path => cache.add(new Request(path,{cache:"reload"}))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const previous = keys.filter(k => k.startsWith(PREFIX) && k !== CACHE);
    await self.clients.claim();
    // v1/v2 没有监听更新，接管后让旧首页重新加载一次。
    if (previous.some(k => k === PREFIX + "v1" || k === PREFIX + "v2")) {
      const windows = await self.clients.matchAll({type:"window"});
      for (const client of windows) {
        const page = new URL(client.url);
        page.search = page.hash = "";
        if ([self.registration.scope, new URL("./index.html",self.location).href].includes(page.href)) {
          // 导航请求要等 activate 结束才能处理，不能在这里等待它返回。
          client.navigate(client.url).catch(() => {});
        }
      }
    }
    await Promise.all(previous.map(k => caches.delete(k)));
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (url.href === self.registration.scope || url.href === new URL("./refresh.html",self.location).href) {
    url.href = new URL("./index.html",self.location).href;
  }
  if (!allowed.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.href,{ignoreSearch:true});
    if (hit) return hit;
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url.href,response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
});
