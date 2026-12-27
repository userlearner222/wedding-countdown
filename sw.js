// 每次发布修改时递增版本，确保新配置和资源一起更新。
const VERSION = "v1";
const PREFIX = "wedding-" + self.registration.scope + "-";
const CACHE = PREFIX + VERSION;
const files = ["./index.html", "./style.css", "./app.js", "./manifest.json",
  "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];
const background = "./assets/bg.jpg";
const allowed = new Set([...files,background].map(path => new URL(path,self.location).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(files.map(path => new Request(path,{cache:"reload"})));
    // 缺少可选背景时仍然可以安装。
    try { await cache.add(new Request(background,{cache:"reload"})); } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (url.href === self.registration.scope) url.pathname += "index.html";
  if (!allowed.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.href);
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
