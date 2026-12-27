// 每次发布修改时递增版本，确保新配置和资源一起更新。
const VERSION = "v4";
const PREFIX = "wedding-" + self.registration.scope + "-";
const CACHE = PREFIX + VERSION;
const files = ["./index.html", "./style.css", "./app.js", "./manifest.json",
  "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png", "./assets/january.mp3"];
const background = "./assets/bg.jpg";
const allowed = new Set([...files,background].map(path => new URL(path,self.location).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(files.map(path => new Request(path + "?release=" + VERSION,{cache:"reload"})));
    // 缺少可选背景时仍然可以安装。
    try { await cache.add(new Request(background,{cache:"reload"})); } catch {}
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
  if (url.href === self.registration.scope) url.pathname += "index.html";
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
