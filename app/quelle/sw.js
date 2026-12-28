/** Offline-Betrieb: Die App startet immer aus dem Speicher, eine neue Fassung wird im Hintergrund geladen und gilt ab dem nächsten Start. */
const SPEICHER = "rechner-/*FASSUNG*/";
const DATEIEN = ["./", "manifest.webmanifest", "symbol-192.png", "symbol-512.png", "symbol-maske-512.png", "apple-touch-icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((n) => Promise.all(n.filter((k) => k.startsWith("rechner-") && k !== SPEICHER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const ziel = e.request.mode === "navigate" ? "./" : e.request;
  e.respondWith(caches.open(SPEICHER).then((c) => c.match(ziel, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
