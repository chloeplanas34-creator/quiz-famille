/* ============================================================
   sw.js — Service Worker (fonctionnement hors-ligne)
   Stratégie : on sert depuis le cache puis on met à jour en
   arrière-plan (stale-while-revalidate). Hors-ligne, la page
   et ses fichiers restent disponibles.
   ============================================================ */
var CACHE = "quiz-famille-v1";

var ASSETS = [
  "./",
  "index.html",
  "css/style.css",
  "js/storage.js",
  "js/quiz.js",
  "js/scores.js",
  "js/admin.js",
  "js/app.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;

  e.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        // hors-ligne : on retombe sur la page d'accueil pour une navigation
        return cached || caches.match("index.html");
      });
      return cached || network;
    })
  );
});
