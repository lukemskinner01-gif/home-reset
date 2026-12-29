/* Keeps a copy of the app on the phone so it opens instantly and offline.
   After each opening it quietly fetches all files again; a changed file is
   used the next time the app starts. You never need to edit this file for
   ordinary changes. Saved chores live in LocalStorage, not here. */
const CACHE = "home-reset-app-v1";
const FILES = [
  "./", "./styles.css", "./config.js", "./store.js", "./app.js", "./pwa.js",
  "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"
];

// All or nothing: a half-finished download never replaces a working copy.
async function fetchAll() {
  const responses = await Promise.all(FILES.map((f) => fetch(f, { cache: "no-cache" })));
  if (responses.some((r) => !r.ok || r.redirected)) throw new Error("Incomplete download");
  const cache = await caches.open(CACHE);
  await Promise.all(responses.map((r, i) => cache.put(FILES[i], r)));
}

self.addEventListener("install", (e) => e.waitUntil(fetchAll().then(() => self.skipWaiting())));

self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith("home-reset-app-") && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener("message", (e) => {
  if (e.data === "refresh") e.waitUntil(fetchAll().catch(() => {})); // offline: keep what we have
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const wanted = e.request.mode === "navigate" ? "./" : e.request;
    return (await cache.match(wanted, { ignoreSearch: true })) || fetch(e.request);
  })());
});
