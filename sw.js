// Service worker: deixa o app abrir sem internet e avisa quando sai versão nova.
// Ao publicar uma nova versão, aumente o número abaixo (v2, v3...). Sem isso, o aviso "Nova versão" não aparece.
const CACHE = "super8-arena-v98-126-carreira-jogador";
const CORE = ["./", "index.html", "arena-sunset.webp", "arena-photo-premium.png", "manifest.webmanifest", "vendor/jspdf.umd.min.js", "vendor/report-fonts.js", "vendor/pdfjs/pdf.min.js", "vendor/pdfjs/pdf.worker.min.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).pathname.endsWith("/parceiros.json")) {
    // Lista de parceiros: sempre tenta a versão mais nova; sem internet usa a última guardada.
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("parceiros.json", cp)); return r; })
      .catch(() => caches.match("parceiros.json")));
    return;
  }
  if (new URL(req.url).pathname.endsWith("/nuvem-config.js")) {
    // Ligação com a nuvem: sempre a versão mais nova; sem internet usa a última guardada.
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("nuvem-config.js", cp)); return r; })
      .catch(() => caches.match("nuvem-config.js").then(r => r || new Response("", { headers: { "content-type": "text/javascript" } }))));
    return;
  }
  if (new URL(req.url).origin !== self.location.origin && /supabase/.test(req.url)) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("index.html", cp)); return r; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
