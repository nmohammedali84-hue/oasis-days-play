/* Oasis Days — the home-screen copy (v5.0.2). The newest files always come from the web first;
 * with no internet the copy kept on this device is used. Only this game's own files are kept. */
var CACHE = 'oasis-days-1';
function mine(url) { try { return new URL(url, location.href).origin === location.origin; } catch (e) { return false; } }
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', function (e) {
  var list = e.data && e.data.cache;
  if (!Array.isArray(list)) return;
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(list.filter(mine).slice(0, 600).map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || !mine(r.url)) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { return c.put(r, copy); }).catch(function () {}); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || Response.error(); });
  }));
});
