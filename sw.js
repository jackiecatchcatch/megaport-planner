// 大港趕場機 離線快取：現場訊號差也能打開卡司、想看、時間表、行程和舞台圖。
// - 網頁本身（index.html、firebase-config.js）：先連網拿最新版，4 秒沒回應或離線就用上次存的。
// - 圖示、分享圖：存起來直接用。
// - 字型、Firebase SDK、地圖程式庫（Leaflet）：先用存的，背景再更新。
// - Spotify、人數（Firestore）、地圖底圖：不快取，要有網路。
// 改了這個檔案的快取規則才需要改 V；index.html 的更新會自動拿到。
const V = "mp-2027-1";
const SHELL = ["./", "./index.html", "./firebase-config.js", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png", "./icons/favicon-32.png"];
const CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet)\//;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms)); }
async function networkFirst(req, key) {
  const c = await caches.open(V);
  try {
    const res = await Promise.race([fetch(req), timeout(4000)]);
    if (res.ok) c.put(key || req, res.clone());
    return res;
  } catch (e) {
    return (await c.match(key || req)) || (await c.match("./index.html")) || Response.error();
  }
}
async function cacheFirst(req) {
  const c = await caches.open(V), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}
async function staleWhileRevalidate(req) {
  const c = await caches.open(V), hit = await c.match(req);
  const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html")) {
      e.respondWith(networkFirst(req, "./index.html"));
    } else if (url.pathname.endsWith(".js") || url.pathname.endsWith(".webmanifest")) {
      e.respondWith(networkFirst(req));
    } else {
      e.respondWith(cacheFirst(req));
    }
  } else if (CDN.test(req.url)) {
    e.respondWith(staleWhileRevalidate(req));
  }
});
