/* Oasis Days — the home-screen copy (v5.0.2; v5.0.3: one kept copy per version, old ones removed, files fetched fresh). The newest files always come from the web first;
 * with no internet the copy kept on this device is used. Only this game's own files are kept. */
var CACHE = 'oasis-days-5.0.3';
function mine(url) { try { return new URL(url, location.href).origin === location.origin; } catch (e) { return false; } }
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('oasis-days-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  var list = e.data && e.data.cache;
  if (!Array.isArray(list)) return;
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(list.filter(mine).slice(0, 600).map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || !mine(r.url)) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { return c.put(r, copy); }).catch(function () {}); }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(r, { ignoreSearch: true }); }).then(function (m) { return m || Response.error(); });
  }));
});
