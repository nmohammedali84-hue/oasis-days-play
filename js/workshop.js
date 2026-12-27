/* Oasis Days — v4.7 "The Workshop": crops become goods that are worth more (numbers and texts: data-workshop.js).
 *   BUILD    once, at the post near the east gate (coins and palm wood).
 *   MAKE     pick a recipe: its crops are taken from your bag, then the storehouse, then the camel beside you.
 *            The batch goes on one of three shelves. One batch = one good.
 *   WAIT     a batch is ready the next morning (dried limes: two mornings; Little Farmers: always the next morning).
 *            No timer, nothing spoils, nothing can go wrong. Ready goods wait on the shelf.
 *   COLLECT  ready goods go to the workshop's own store (s.workshop.goods); they do not fill your bag.
 *   SELL     at the souq (Workshop.sell) or on the farm stand (stand.js asks Workshop.have / take / give).
 *   LEARN    a recipe is known once you have made enough goods (data: learn).
 *   SAVE     s.workshop (optional: an older farm loads with "no workshop yet" and loses nothing). */
(function (OD) {
  'use strict';
  var Ws = OD.Workshop = {}, Inv = OD.Inv;
  function G() { return OD.Game; }
  function cfg() { return OD.WORKSHOP; }
  function int(v, lo, hi, d) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }

  Ws.fresh = function () { return { built: false, jobs: [], goods: {}, made: 0 }; };
  Ws.get = function (s) { s = s || G().state; if (!s.workshop) s.workshop = Ws.fresh(); return s.workshop; };
  Ws.built = function (s) { return !!(s && s.workshop && s.workshop.built); };
  /* the good with this name, or null (never a crop, never something inherited) */
  Ws.good = function (id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(cfg().goods, id) ? cfg().goods[id] : null; };
  /* Little Farmers mode (kids.js). Not "Easy hands" (easy.js), which is only about the keys. */
  Ws.easy = function () { return !!(OD.Kids && OD.Kids.on()); };

  /* ---------- the goods you own ---------- */
  Ws.have = function (s, id) { return Ws.good(id) ? (Ws.get(s).goods[id] || 0) : 0; };
  Ws.take = function (s, id, n) { n = Math.max(0, Math.min(Math.floor(+n) || 0, Ws.have(s, id))); if (n) Ws.get(s).goods[id] -= n; return n; };
  Ws.give = function (s, id, n) { n = Math.max(0, Math.floor(+n) || 0); if (!Ws.good(id) || !n) return 0; Ws.get(s).goods[id] = Ws.have(s, id) + n; return n; };

  /* ---------- building ---------- */
  function lacks(s) {
    var b = cfg().build, m = s.materials || {}, out = [];
    if (s.coins < b.coins) out.push(b.coins + ' coins');
    if ((m.wood || 0) < b.wood) out.push(b.wood + ' palm wood');
    return out;
  }
  Ws.canBuild = function (s) { return !Ws.built(s) && !lacks(s).length; };
  Ws.build = function () {
    var s = G().state, w = Ws.get(s), b = cfg().build;
    if (w.built) return false;
    var no = lacks(s);
    if (no.length) { OD.UI.toast('workshopNoMoney', { need: no.join(', ') }, 'warn'); return false; }
    s.coins -= b.coins; s.materials.wood -= b.wood;
    w.built = true;
    G().stat('workshopBuilt');
    OD.UI.toast('workshopBuilt', null, 'good'); OD.Audio.play('chime');
    G().burst({ x: cfg().post.x, y: cfg().post.y }, ['#d8b070', '#a8d060', '#fff6e0'], 12, -1);
    return true;
  };

  /* ---------- recipes ---------- */
  Ws.known = function (s, id) { var g = Ws.good(id); return !!g && Ws.get(s).made >= g.learn; };
  Ws.days = function (id) { var g = Ws.good(id); return g ? (Ws.easy() ? 1 : g.days) : 0; };
  /* crops you can use here: the bag, the storehouse next door, the camel when it stands beside you */
  Ws.cropsFor = function (s, crop) { return (s.bag[crop] || 0) + (s.store[crop] || 0) + (Inv.camelHere(s) ? (s.camel.bags[crop] || 0) : 0); };
  function missing(s, g) {
    return Object.keys(g.needs).filter(function (c) { return Ws.cropsFor(s, c) < g.needs[c]; })
      .map(function (c) { return g.needs[c] + ' ' + (g.needs[c] === 1 ? OD.CROPS[c].name : OD.CROPS[c].plural).toLowerCase(); });
  }
  Ws.freeShelves = function (s) { return Math.max(0, cfg().shelves - Ws.get(s).jobs.length); };
  Ws.canStart = function (s, id) { var g = Ws.good(id); return Ws.built(s) && !!g && Ws.known(s, id) && Ws.freeShelves(s) > 0 && !missing(s, g).length; };
  Ws.start = function (id) {
    var s = G().state, w = Ws.get(s), g = Ws.good(id);
    if (!w.built || !g || !Ws.known(s, id)) return false;
    if (Ws.freeShelves(s) <= 0) { OD.UI.toast('workshopNoShelf', null, 'warn'); return false; }
    var no = missing(s, g);
    if (no.length) { OD.UI.toast('workshopNeed', { need: no.join(', ') }, 'warn'); return false; }
    Object.keys(g.needs).forEach(function (c) {
      var n = g.needs[c];
      n -= Inv.take(s.bag, c, n); if (n > 0) n -= Inv.take(s.store, c, n); if (n > 0) Inv.take(s.camel.bags, c, n);
    });
    var d = Ws.days(id);
    w.jobs.push({ id: id, ready: s.day + d });
    OD.UI.toast('workshopStarted', { good: g.name, when: d === 1 ? 'tomorrow morning' : 'in ' + d + ' days' }, 'good');
    OD.UI.refreshHotbar();
    if (OD.Save) OD.Save.request('workshop');
    return true;
  };
  Ws.isReady = function (s, job) { return s.day >= job.ready; };
  Ws.readyCount = function (s) { return Ws.get(s).jobs.filter(function (j) { return Ws.isReady(s, j); }).length; };
  /* take every ready batch off the shelves. Returns how many goods you got. */
  Ws.collect = function () {
    var s = G().state, w = Ws.get(s), got = {}, n = 0, made0 = w.made;
    w.jobs = w.jobs.filter(function (j) {
      if (!Ws.isReady(s, j)) return true;
      Ws.give(s, j.id, 1); got[j.id] = (got[j.id] || 0) + 1; n++; return false;
    });
    if (!n) return 0;
    w.made += n; G().stat('workshopMade', n);
    var learned = cfg().order.filter(function (id) { var g = Ws.good(id); return g.learn > made0 && g.learn <= w.made; }).map(function (id) { return Ws.good(id).name; });
    /* one message (only one toast shows at a time): what you got, and a recipe you learned with it */
    OD.UI.toast(learned.length ? 'workshopGotLearned' : 'workshopGot', { list: Object.keys(got).map(function (id) { var g = Ws.good(id); return got[id] + ' ' + (got[id] === 1 ? g.one : g.plural); }).join(', '), good: learned.join(', ') }, 'good');
    OD.Audio.play('harvest');
    if (OD.Save) OD.Save.request('workshop');
    return n;
  };

  /* ---------- selling at the souq ---------- */
  Ws.sell = function (s, id, n) {
    var g = Ws.good(id); n = Ws.take(s, id, n);
    if (!g || !n) return 0;
    var coins = g.price * n;
    s.coins += coins; G().stat('earned', coins); G().stat('workshopSold', n);
    return coins;
  };

  /* ---------- a new morning: tell what is ready ---------- */
  Ws.morning = function (s) {
    if (!Ws.built(s)) return [];
    /* the first thing of a new day, before any batch of today is started: no batch waits longer than its recipe says
     * (Little Farmers switched on later; a broken number in a save) */
    Ws.get(s).jobs.forEach(function (j) { j.ready = Math.min(j.ready, s.day + Ws.days(j.id) - 1); });
    var n = Ws.readyCount(s);
    return n ? [['workshopReady', { n: n, things: n === 1 ? 'good is' : 'goods are' }, 'good']] : [];
  };

  /* ---------- saves: every value is checked, so an edited save cannot give coins ---------- */
  Ws.read = function (d) {
    var w = Ws.fresh(), D = cfg();
    if (!d || typeof d !== 'object') return w;
    w.built = d.built === true;
    if (d.goods && typeof d.goods === 'object') D.order.forEach(function (id) { var n = int(d.goods[id], 0, 999, 0); if (n) w.goods[id] = n; });      // goods are yours with or without the building
    if (!w.built) return w;
    if (Array.isArray(d.jobs)) d.jobs.slice(0, 50).forEach(function (j) {
      if (!j || !Ws.good(j.id) || w.jobs.length >= D.shelves) return;
      w.jobs.push({ id: j.id, ready: int(j.ready, 0, 999999, 999999) });
    });
    w.made = int(d.made, 0, 999999, 0);
    return w;
  };

  /* ---------- hooks: the map tile ---------- */
  Ws.hint = function (tg, t) { return t === OD.MapT.WORKPOST ? 'hintWorkshop' : null; };
  Ws.use = function (tg, t) { return t === OD.MapT.WORKPOST ? Ws.open() : null; };
  Ws.open = function () { return OD.WorkshopUI ? OD.WorkshopUI.open() : null; };

  /* an older farm: nothing may lie on the tile where the post now stands */
  var update0 = OD.World.update;
  OD.World.update = function (dt, game) {
    var s = game && game.state;
    if (s && s.pickups && Ws.swept !== s) {
      Ws.swept = s; var q = cfg().post, T6 = OD.TILE, c = s.camel;
      s.pickups = s.pickups.filter(function (k) { return !(k.area === cfg().area && k.x === q.x && k.y === q.y); });
      if (c && !c.riding && c.area === cfg().area && Math.floor(c.x / T6) === q.x && Math.floor((c.y - 3) / T6) === q.y) c.y += T6;      // the camel was parked there: one step down
      var P = game.player, pt = P && s.area === cfg().area && P.tile();
      if (pt && pt.x === q.x && pt.y === q.y) P.placeAt(cfg().door.x, cfg().door.y, 'up');      // you were saved standing there: one step down
    }
    return update0.apply(this, arguments);
  };
})(window.OD);
