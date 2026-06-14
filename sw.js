/* BarMarge service worker — maakt de app offline-bruikbaar.
   Strategie: 'network-first met cache-fallback'.
   - Online: haalt de nieuwste versie van GitHub én ververst de cache.
   - Offline: serveert de laatst opgeslagen versie uit de cache.
   Hierdoor werkt de app zonder internet én pikt 'ie updates op zodra je weer online opent. */

const CACHE = 'barmarge-v1';
const ASSETS = ['./', './index.html', './sw.js'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys.filter(function (k) { return k !== CACHE; })
              .map(function (k) { return caches.delete(k); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    fetch(req)
      .then(function (res) {
        // Verse kopie in de cache zetten voor offline gebruik
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        return res;
      })
      .catch(function () {
        // Geen internet: uit de cache halen
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          return caches.match('./index.html').then(function (idx) {
            return idx || caches.match('./');
          });
        });
      })
  );
});
