/* Oasis Days — v4.6 "The Farm Stand": your own stand by the farm gate (numbers and texts: data-stand.js).
 *   BUILD     once, at the post by the east gate (coins and palm wood).
 *   STOCK     six crates, one crop each, up to twelve in a crate. Every move between bag and stand goes through
 *             Stand.move (so the two counts can never drift apart). Nothing rots; unsold crops wait for tomorrow.
 *   BOARD     every day two crops are "wanted" (they pay more) and one is "plenty" (it pays a little less, still
 *             more than the souq). Little Farmers mode has no "plenty" crop.
 *   VISITORS  between 9:00 and 17:00 neighbours walk to the stand, one at a time, and buy 1 to 3 of a crop they
 *             like. They use their normal walking (world.js): the stand only changes where they want to be.
 *             You do not have to be there: if you are far away the sale is worked out when its time has passed,
 *             and what is left of the day is worked out the next morning (also for a neighbour who found the stand empty).
 *   REGULARS  after five purchases a neighbour is a Regular: comes more often, pays more, leaves a gift now and then.
 *   STARS     0 to 5, by everything sold so far; every star brings one more visitor a day.
 *   SAVE      s.stand (optional: an older farm loads with "no stand yet" and loses nothing). */
(function (OD) {
  'use strict';
  var Stand = OD.Stand = {}, Inv = OD.Inv;
  function G() { return OD.Game; }
  function cfg() { return OD.STAND; }
  function ids(list) { return list.map(function (q) { return q.id; }); }
  function int(v, lo, hi, d) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }

  Stand.fresh = function () {
    return { built: false, crates: [], board: null, plan: null, cards: {}, sold: 0, coins: 0, today: { day: 0, n: 0, coins: 0 },
      brand: { stamp: cfg().stamps[0].id, colour: cfg().colours[0].id } };
  };
  Stand.get = function (s) { s = s || G().state; if (!s.stand) s.stand = Stand.fresh(); return s.stand; };
  Stand.built = function (s) { return !!(s && s.stand && s.stand.built); };
  /* what may lie on the stand: every crop except animal feed */
  Stand.sellable = function (c) { if (good(c)) return true; var d = OD.CROPS[c]; return !!d && !d.feed; };
  /* v4.7: the stand also takes goods from the workshop. One place knows what a thing on the stand is. */
  function good(c) { return OD.Workshop ? OD.Workshop.good(c) : null; }
  Stand.def = function (c) { return good(c) || (typeof c === 'string' && OD.CROPS.hasOwnProperty(c) ? OD.CROPS[c] : null); };
  Stand.have = function (s, c) { return good(c) ? OD.Workshop.have(s, c) : Inv.carried(s, c); };      // what you can put out now
  Stand.souq = function (s, c) { var g = good(c); return g ? g.price : OD.Season.sellPrice(c, OD.Season.id(s)); };
  Stand.favs = function (who) { return (cfg().people[who] || []).concat((OD.WORKSHOP && OD.WORKSHOP.likes[who]) || []); };
  /* Little Farmers mode (kids.js). Not "Easy hands" (easy.js), which is only about the keys. */
  Stand.easy = function () { return !!(OD.Kids && OD.Kids.on()); };

  /* a small random-number maker that gives the same numbers for the same day (a loaded farm does not roll again) */
  function rng(seed) {
    var a = (seed | 0) + 0x6D2B79F5;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  Stand.rng = rng;

  /* ---------- building ---------- */
  function lacks(s) {
    var b = cfg().build, m = s.materials || {}, out = [];
    if (s.coins < b.coins) out.push(b.coins + ' coins');
    if ((m.wood || 0) < b.wood) out.push(b.wood + ' palm wood');
    return out;
  }
  Stand.canBuild = function (s) { return !Stand.built(s) && !lacks(s).length; };
  Stand.build = function () {
    var s = G().state, st = Stand.get(s), b = cfg().build;
    if (st.built) return false;
    var no = lacks(s);
    if (no.length) { OD.UI.toast('standNoMoney', { need: no.join(', ') }, 'warn'); return false; }
    s.coins -= b.coins; s.materials.wood -= b.wood;
    st.built = true;
    G().stat('standBuilt');
    Stand.day(s);
    OD.UI.toast('standBuilt', null, 'good'); OD.Audio.play('chime');
    G().burst({ x: cfg().post.x, y: cfg().post.y }, ['#d8b070', '#a8d060', '#fff6e0'], 12, -1);
    return true;
  };

  /* ---------- stock: the one function that moves crops between the bag and the stand ---------- */
  Stand.count = function (s, crop) { var c = Stand.get(s).crates.filter(function (q) { return q.crop === crop; })[0]; return c ? c.n : 0; };
  Stand.total = function (s) { var n = 0; Stand.get(s).crates.forEach(function (q) { n += q.n; }); return n; };
  /* n > 0: from what you carry onto the stand; n < 0: back into your bag. Returns how many really moved. */
  Stand.move = function (s, crop, n) {
    var st = Stand.get(s), D = cfg(), c = st.crates.filter(function (q) { return q.crop === crop; })[0];
    n = Math.floor(+n);
    if (!st.built || !Stand.sellable(crop) || !isFinite(n) || !n) return 0;
    if (n > 0) {
      if (!c && st.crates.length >= D.crates) return 0;
      n = Math.min(n, D.crateMax - (c ? c.n : 0), Stand.have(s, crop));
      if (n <= 0) return 0;
      n = good(crop) ? OD.Workshop.take(s, crop, n) : Inv.takeCarried(s, crop, n);
      if (n <= 0) return 0;
      if (!c) { c = { crop: crop, n: 0 }; st.crates.push(c); }
      c.n += n;
      return n;
    }
    if (!c) return 0;
    n = Math.min(-n, c.n, good(crop) ? c.n : Inv.bagFree(s));      // goods go back to the workshop, crops into your bag
    if (n <= 0) return 0;
    c.n -= n; if (good(crop)) OD.Workshop.give(s, crop, n); else Inv.add(s.bag, crop, n);
    if (c.n <= 0) st.crates.splice(st.crates.indexOf(c), 1);
    return -n;
  };

  /* ---------- today's board and prices ---------- */
  Stand.pool = function (s) {
    var sid = OD.Season.id(s);
    return OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return Stand.sellable(c) && !d.rare && !d.tree && OD.Season.inSeason(c, sid); });
  };
  Stand.rollBoard = function (s) {
    var pool = Stand.pool(s), r = rng(s.day * 7919 + 11), pick = [];
    while (pool.length && pick.length < 3) pick.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return { day: s.day, wanted: pick.slice(0, 2), plenty: Stand.easy() ? null : (pick[2] || null) };
  };
  Stand.factor = function (s, crop, who) {
    var st = Stand.get(s), P = cfg().price, b = st.board || {}, k = P.base;
    if ((b.wanted || []).indexOf(crop) >= 0) k += P.wanted;
    if (b.plenty === crop && !Stand.easy()) k += P.plenty;
    if (who && Stand.regular(s, who)) k += P.regular;
    return k;
  };
  Stand.price = function (s, crop, who) {
    var g = good(crop);      // a good: its own price, a little more than the souq; the board is about crops
    if (g) return Math.max(1, Math.round(g.price * (OD.WORKSHOP.standFactor + (who && Stand.regular(s, who) ? cfg().price.regular : 0))));
    return Math.max(1, Math.round(OD.Season.sellPrice(crop, OD.Season.id(s)) * Stand.factor(s, crop, who)));
  };

  /* ---------- neighbours, regulars, stars ---------- */
  Stand.people = function (s) {
    return Object.keys(cfg().people).filter(function (id) { return id !== 'khalfan' || (s.journey && s.journey.unlocked && s.journey.unlocked.falaj); });
  };
  Stand.buys = function (s, who) { return Stand.get(s).cards[who] || 0; };
  Stand.regular = function (s, who) { return Stand.buys(s, who) >= cfg().regularAt; };
  Stand.stars = function (s) { var n = Stand.get(s).sold, k = 0; cfg().stars.forEach(function (need, i) { if (n >= need) k = i; }); return k; };
  Stand.visitorsPerDay = function (s) { return cfg().visitors + Stand.stars(s); };
  Stand.rollPlan = function (s) {
    var D = cfg(), r = rng(s.day * 104729 + 3), n = Stand.visitorsPerDay(s), gap = (D.close - D.open) / n, list = [], last = null;
    var pool = [];
    Stand.people(s).forEach(function (id) { for (var k = Stand.regular(s, id) ? D.regularWeight : 1; k > 0; k--) pool.push(id); });
    for (var i = 0; i < n && pool.length; i++) {
      var who = pool[Math.floor(r() * pool.length)];
      if (who === last) who = pool[(pool.indexOf(who) + 1 + Math.floor(r() * (pool.length - 1))) % pool.length];      // rarely the same neighbour twice in a row
      last = who;
      list.push({ who: who, at: Math.round(D.open + i * gap + r() * Math.min(10, gap / 4)), st: 0 });
    }
    return { day: s.day, list: list };
  };
  /* make sure the board and the visitors of this day exist (a new day, a stand just built, an older save) */
  Stand.day = function (s) {
    var st = Stand.get(s);
    if (!st.built) return st;
    if (!st.board || st.board.day !== s.day) st.board = Stand.rollBoard(s);
    if (!st.plan || st.plan.day !== s.day) st.plan = Stand.rollPlan(s);
    if (st.today.day !== s.day) st.today = { day: s.day, n: 0, coins: 0 };
    return st;
  };

  /* ---------- one sale ---------- */
  /* what this neighbour takes from the stand right now: { crop, n } or null. i = the number of the visit today. */
  Stand.choice = function (s, who, i) {
    var st = Stand.get(s), D = cfg(), r = rng(s.day * 31337 + i * 101 + 7), favs = Stand.favs(who);
    var have = st.crates.filter(function (q) { return q.n > 0; });
    if (!have.length) return null;
    var liked = have.filter(function (q) { return favs.indexOf(q.crop) >= 0; }), c;
    if (liked.length) c = liked[Math.floor(r() * liked.length)];
    else if (Stand.easy() || r() < D.otherChance) c = have[Math.floor(r() * have.length)];
    else return null;
    var range = Stand.regular(s, who) ? D.buyRegular : D.buy, n = range[0] + Math.floor(r() * (range[1] - range[0] + 1));
    return { crop: c.crop, n: Math.min(n, c.n) };
  };
  /* the neighbour buys. quiet = worked out while you were away or asleep (no toast). Returns the coins. */
  Stand.sale = function (s, e, i, quiet) {
    var st = Stand.get(s), D = cfg(), ch = Stand.choice(s, e.who, i);
    if (!ch) return 0;
    var price = Stand.price(s, ch.crop, e.who), c = st.crates.filter(function (q) { return q.crop === ch.crop; })[0];
    var coins = price * ch.n, stars0 = Stand.stars(s), was = Stand.regular(s, e.who), name = OD.PEOPLE[e.who].name, def = Stand.def(ch.crop);
    c.n -= ch.n; if (c.n <= 0) st.crates.splice(st.crates.indexOf(c), 1);
    s.coins += coins; G().stat('earned', coins); G().stat('standSold', ch.n);
    st.sold += ch.n; st.coins += coins; st.cards[e.who] = Stand.buys(s, e.who) + 1;
    if (st.today.day !== s.day) st.today = { day: s.day, n: 0, coins: 0 };
    st.today.n += ch.n; st.today.coins += coins;
    var gift = null, k = st.cards[e.who] - D.regularAt;
    if (k > 0 && k % D.giftEvery === 0) {                                           // a Regular's small thank-you
      var pool = Stand.pool(s).filter(function (q) { return s.seeds[q] !== undefined; });
      if (pool.length && (k / D.giftEvery) % 2 === 1) { var sc = pool[(s.day + k) % pool.length]; s.seeds[sc] += D.gift.seeds; gift = D.gift.seeds + ' ' + OD.CROPS[sc].seed.toLowerCase(); }
      else { s.materials.wood = (s.materials.wood || 0) + D.gift.wood; gift = D.gift.wood + ' palm wood'; }
    }
    if (!quiet) {
      OD.UI.toast('standSale', { who: name, n: ch.n, crop: (ch.n === 1 ? (def.one || def.name) : def.plural).toLowerCase(), p: coins }, 'good');
      if (s.area === D.area) OD.Audio.play('coinSell');
      if (gift) OD.UI.toast('standGift', { who: name, gift: gift }, 'good');
      if (!was && Stand.regular(s, e.who)) OD.UI.toast('standRegular', { who: name }, 'good');
      if (Stand.stars(s) > stars0) OD.UI.toast('standStar', { n: Stand.stars(s) }, 'good');
      var p = OD.World.where(e.who);
      if (p && p.visible && p.area === s.area && s.area === D.area) OD.World.bubble(OD.t('standThanks'), p, 2.4);
    }
    if (OD.Save && !quiet) OD.Save.request('sell');
    return coins;
  };

  /* ---------- the visitors of the day (called every frame; cheap) ---------- */
  function mayCome(s, who) { return !OD.Weather.is('sandstorm') && OD.World.present(s, who) && Stand.people(s).indexOf(who) >= 0; }
  Stand.tick = function (s) {
    if (!Stand.built(s)) return;
    var st = Stand.day(s), D = cfg(), m = s.minute, list = st.plan.list;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.st >= 3) continue;
      if (e.st === 0) {
        if (m < e.at) break;
        if (!mayCome(s, e.who)) { e.st = 3; continue; }                              // a sandstorm: nobody comes
        if (!Stand.total(s)) { e.st = 4; continue; }                                  // nothing on the stand: they look again in the evening (the next morning's news)
        if (m >= e.at + D.late) { Stand.sale(s, e, i, s.area !== D.area); e.st = 3; continue; }      // its time passed while you were away
        e.st = 1;
      }
      if (e.st === 1) {
        if (!mayCome(s, e.who)) { e.st = 3; continue; }                              // a sandstorm came up on the way: they turn home
        var p = OD.World.where(e.who), there = !!p && p.area === D.area && p.tx === D.customer.x && p.ty === D.customer.y && !p.moving;
        if (there || m >= e.at + D.late) { Stand.sale(s, e, i, false); e.st = 2; e.leave = m + D.stay; }
        break;                                                                      // one neighbour at the stand at a time
      }
      if (e.st === 2) { if (m >= e.leave) { e.st = 3; continue; } break; }
    }
  };
  /* who is on the way to the stand or standing at it right now */
  Stand.visitor = function (s) {
    if (!Stand.built(s) || !s.stand.plan || s.stand.plan.day !== s.day) return null;
    var e = s.stand.plan.list.filter(function (q) { return q.st === 1 || q.st === 2; })[0];
    return e ? e.who : null;
  };

  /* ---------- a new morning: yesterday's last visitors, the news, today's board ---------- */
  Stand.morning = function (s) {
    var st = Stand.get(s), news = [];
    if (!st.built) return news;
    if (st.plan && st.plan.day !== s.day) {
      var y = st.today.day === st.plan.day ? st.today : { n: 0, coins: 0 }, n0 = st.sold, c0 = st.coins;
      st.plan.list.forEach(function (e, i) { if ((e.st < 2 || e.st === 4) && Stand.people(s).indexOf(e.who) >= 0) Stand.sale(s, e, i, true); e.st = 3; });
      var n = y.n + st.sold - n0, p = y.coins + st.coins - c0;                    // all of yesterday: what you saw and what came later
      if (n > 0) news.push(['standNews', { n: n, things: n === 1 ? 'thing' : 'things', p: p }, 'good']);
    }
    st.today = { day: s.day, n: 0, coins: 0 };
    Stand.day(s);
    return news;
  };

  /* ---------- saves: every value is checked, so an edited save cannot give coins ---------- */
  Stand.read = function (d) {
    var st = Stand.fresh(), D = cfg(), seen = {};
    if (!d || typeof d !== 'object') return st;
    st.built = d.built === true;
    if (!st.built) return st;
    if (Array.isArray(d.crates)) d.crates.forEach(function (q) {
      if (!q || !Stand.def(q.crop) || !Stand.sellable(q.crop) || seen[q.crop] || st.crates.length >= D.crates) return;
      var n = int(q.n, 0, D.crateMax, 0);
      if (n > 0) { seen[q.crop] = true; st.crates.push({ crop: q.crop, n: n }); }
    });
    var who = Object.keys(D.people);
    if (d.cards && typeof d.cards === 'object') who.forEach(function (id) { var n = int(d.cards[id], 0, 99999, 0); if (n) st.cards[id] = n; });
    st.sold = int(d.sold, 0, 9999999, 0); st.coins = int(d.coins, 0, 999999999, 0);
    if (d.today && typeof d.today === 'object') st.today = { day: int(d.today.day, 0, 999999, 0), n: int(d.today.n, 0, 9999, 0), coins: int(d.today.coins, 0, 9999999, 0) };
    if (d.brand && typeof d.brand === 'object') {
      if (ids(D.stamps).indexOf(d.brand.stamp) >= 0) st.brand.stamp = d.brand.stamp;
      if (ids(D.colours).indexOf(d.brand.colour) >= 0) st.brand.colour = d.brand.colour;
    }
    function crop(c) { return typeof c === 'string' && OD.CROPS.hasOwnProperty(c) && Stand.sellable(c) ? c : null; }
    if (d.board && typeof d.board === 'object' && Array.isArray(d.board.wanted)) {
      st.board = { day: int(d.board.day, 0, 999999, 0), wanted: d.board.wanted.map(crop).filter(Boolean).slice(0, 2), plenty: crop(d.board.plenty) };
    }
    if (d.plan && typeof d.plan === 'object' && Array.isArray(d.plan.list)) {
      st.plan = { day: int(d.plan.day, 0, 999999, 0), list: [] };
      d.plan.list.slice(0, D.visitors + D.stars.length - 1).forEach(function (e) {
        if (!e || who.indexOf(e.who) < 0) return;
        var x = { who: e.who, at: int(e.at, D.open, D.close, D.open), st: int(e.st, 0, 4, 3) };
        if (x.st === 2) x.leave = int(e.leave, 0, 48 * 60, 0);
        st.plan.list.push(x);
      });
      st.plan.list.sort(function (a, b) { return a.at - b.at; });
    }
    return st;
  };

  /* ---------- hooks: the map tile, the neighbours' walking ---------- */
  Stand.hint = function (tg, t) { return t === OD.MapT.STANDPOST ? 'hintStand' : null; };
  Stand.use = function (tg, t) { return t === OD.MapT.STANDPOST ? Stand.open() : null; };
  Stand.open = function (tab) { return OD.StandUI ? OD.StandUI.open(tab) : null; };

  /* a neighbour on a visit wants to be in front of the stand; everything else about walking stays world.js */
  var entry0 = OD.World.entry;
  OD.World.entry = function (s, id, hour) {
    var e = entry0.apply(this, arguments);
    if (Stand.visitor(s) === id && !OD.Weather.is('sandstorm')) { var c = cfg().customer; return { area: cfg().area, x: c.x, y: c.y, act: 'stand' }; }
    return e;
  };
  var update0 = OD.World.update;
  OD.World.update = function (dt, game) {
    var s = game && game.state;
    if (s && s.pickups && Stand.swept !== s) {        // an older farm: nothing may lie on the tile where the post now stands
      Stand.swept = s; var q = cfg().post, T6 = OD.TILE, c = s.camel;
      s.pickups = s.pickups.filter(function (k) { return !(k.area === cfg().area && k.x === q.x && k.y === q.y); });
      if (c && !c.riding && c.area === cfg().area && Math.floor(c.x / T6) === q.x && Math.floor((c.y - 3) / T6) === q.y) c.y += T6;      // the camel was parked there: one step down
    }
    if (s && s.world) Stand.tick(s);
    var out = update0.apply(this, arguments);
    var v = s && Stand.visitor(s), p = v && OD.World.where(v);
    if (p && p.act === 'stand' && !p.moving && p.area === cfg().area && p.tx === cfg().customer.x && p.ty === cfg().customer.y) p.facing = 'up';      // looking at the crates
    return out;
  };
})(window.OD);
