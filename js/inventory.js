/* Oasis Days — where harvested crops are: your bag (15 on foot), the storehouse on the
 * farm (no limit) and the camel's saddlebags (depends on her condition).
 * Every move takes from one place and adds to another, so nothing is ever duplicated
 * or lost; when the bag or saddlebags are full, the rest simply stays in the storehouse. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG;

  var Inv = OD.Inv = {};
  Inv.total = function (o) { var n = 0; Object.keys(o || {}).forEach(function (k) { n += o[k] || 0; }); return n; };
  Inv.add = function (o, crop, n) { o[crop] = (o[crop] || 0) + n; };
  Inv.take = function (o, crop, n) { var m = Math.min(n, o[crop] || 0); o[crop] = (o[crop] || 0) - m; return m; };
  /* bag size: the bag tool (cloth / Sadu / large Sadu) plus the farmer-level bonus */
  Inv.bagCap = function (s) { return OD.TOOLS.bag[s.tools ? s.tools.bag : 0].capacity + (OD.Level ? OD.Level.bonus(s, 'bag') : 0); };
  Inv.bagFree = function (s) { return Math.max(0, Inv.bagCap(s) - Inv.total(s.bag)); };
  Inv.camelCap = function (s) { return OD.Camel.tier(s.camel).carry; };
  Inv.camelFree = function (s) { return Math.max(0, Inv.camelCap(s) - Inv.total(s.camel.bags)); };
  /* the camel is with you when you ride her or she stands in the same place */
  Inv.camelHere = function (s) { return s.camel.riding || s.camel.area === s.area; };
  /* crops you can hand over right now: bag + saddlebags if she is here */
  Inv.carried = function (s, crop) { return (s.bag[crop] || 0) + (Inv.camelHere(s) ? (s.camel.bags[crop] || 0) : 0); };
  Inv.carriedTotal = function (s) { return Inv.total(s.bag) + (Inv.camelHere(s) ? Inv.total(s.camel.bags) : 0); };
  Inv.takeCarried = function (s, crop, n) {
    var got = Inv.take(s.bag, crop, n);
    if (got < n && Inv.camelHere(s)) {
      var fromCamel = Inv.take(s.camel.bags, crop, n - got);
      got += fromCamel;
      // counts for the mission "sell at the souq from the saddlebags"
      if (fromCamel && s.area === 'village' && s.stats) s.stats.soldFromCamel = (s.stats.soldFromCamel || 0) + fromCamel;
    }
    return got;
  };
  /* a fresh harvest: into the bag, or straight to the storehouse when the bag is full */
  Inv.harvest = function (s, crop) {
    if (Inv.bagFree(s) > 0) { Inv.add(s.bag, crop, 1); return 'bag'; }
    Inv.add(s.store, crop, 1); return 'store';
  };
  Inv.storeAll = function (s) {
    var n = 0;
    Object.keys(s.bag).forEach(function (c) { var m = Inv.take(s.bag, c, s.bag[c]); Inv.add(s.store, c, m); n += m; });
    if (n && s.stats) s.stats.stored = (s.stats.stored || 0) + n;
    return n;
  };
  Inv.takeFromStore = function (s, crop, n) {
    var m = Inv.take(s.store, crop, Math.min(n, Inv.bagFree(s)));
    Inv.add(s.bag, crop, m); return m;
  };
  /* load the saddlebags from the bag first, then the storehouse */
  Inv.loadAll = function (s) {
    var n = 0;
    [s.bag, s.store].forEach(function (src) {
      OD.CROP_ORDER.forEach(function (c) {
        var free = Inv.camelFree(s); if (free <= 0) return;
        var m = Inv.take(src, c, Math.min(free, src[c] || 0));
        Inv.add(s.camel.bags, c, m); n += m;
      });
    });
    return n;
  };
  Inv.loadCrop = function (s, crop, n) {
    var m = Inv.take(s.store, crop, Math.min(n, Inv.camelFree(s)));
    Inv.add(s.camel.bags, crop, m); return m;
  };
  Inv.unloadAll = function (s) {
    var n = 0;
    Object.keys(s.camel.bags).forEach(function (c) { var m = Inv.take(s.camel.bags, c, s.camel.bags[c]); Inv.add(s.store, c, m); n += m; });
    return n;
  };
  /* everything the player owns of a crop, wherever it is (for checks and the task board) */
  Inv.owned = function (s, crop) { return (s.bag[crop] || 0) + (s.store[crop] || 0) + (s.camel.bags[crop] || 0); };
  Inv.ownedTotal = function (s) { return Inv.total(s.bag) + Inv.total(s.store) + Inv.total(s.camel.bags); };
})(window.OD);
