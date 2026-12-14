const V = "mizan-v1";
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/calc.js", "js/store.js", "js/i18n.js", "data/foods.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "fonts/outfit-latin-400-normal.woff2", "fonts/outfit-latin-600-normal.woff2", "fonts/outfit-latin-700-normal.woff2",
  "fonts/cairo-arabic-400-normal.woff2", "fonts/cairo-arabic-600-normal.woff2", "fonts/cairo-arabic-700-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const cp = res.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return res; }).catch(() => caches.match("index.html"))));
});
