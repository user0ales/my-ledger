// Change this name (v1 -> v2 -> ...) every time you update any app file,
// so the phone knows it must download the new version.
const CACHE_NAME = 'myledger-v6';

// The app's own files: the ONLY things this worker ever downloads.
const APP_FILES = [
  './', './index.html', './style.css', './app.js',
  './manifest.json', './icon-180.png', './icon-512.png'
];

// 1. INSTALL: runs once, when a new version of this file is found.
//    Downloads every app file and stores it in the cache on the device.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(APP_FILES.map(file => new Request(file, { cache: 'reload' })))
    )
  );
  self.skipWaiting();
});

// 2. ACTIVATE: deletes caches of older versions (e.g. 'myledger-v1' after you move to v2).
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// 3. FETCH: every time the page asks for a file.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;  // only our own files

  // Answer from the cache; only if a file isn't cached, try the network.
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then(cached => cached || fetch(event.request))
  );
});