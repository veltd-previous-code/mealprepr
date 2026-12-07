// Keeps a copy of the app on the phone so it opens without a connection. build.py fills in the two lines below.
// A new version is fetched in the background and used from the next time the app is started.
const CACHE = 'mealprepr-2b4c917968c9';
const FILES = ["./", "app.css", "app.js", "art.js", "book.js", "boot.js", "bridge.js", "data.js", "fonts/Inter.woff2", "fonts/Lora.ttf", "fonts/Montserrat.woff2", "fonts/Nunito.woff2", "fonts/SpaceGrotesk.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "index.html", "logic.js", "manifest.webmanifest", "pdf.js", "plates.js", "print.css", "version.js", "web.css", "zip.js"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mealprepr-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => hit ||
    fetch(e.request).catch(() => (e.request.mode === 'navigate' ? c.match('./') : Response.error())))));
});
