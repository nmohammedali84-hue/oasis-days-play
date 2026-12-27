/* Oasis Days — v4.0 Land 5 "The Coast": the beach, the dhow, Captain Bu Khalid, the pearl merchant Bu Saif.
 * Numbers and texts: data-coast.js. Pictures: art-coast.js. The dive and the opening of the oysters: coast-dive.js.
 * Everything that is saved lives in s.coast:
 *   trips, dives, deepest (metres)   pearls { id: how many you own }   found { id: day first found }
 *   friends { id: day first met }    gear { clip, basket, stone: level }
 *   dry = oysters opened since the last Dana, lonely = dives since the last dugong
 *   trip = today's trip while it is not finished: { day, left (dives), oysters: [depth 0..2, +10 = an old one] } */
(function (OD) {
  'use strict';
  var TS = OD.TILE, D = OD.COAST, C = OD.Coast = {}, AC = OD.ArtCoast;
  function st() { return OD.Game.state; }
  function int(v, lo, hi) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }
  function pearl(id) { return D.pearls.filter(function (p) { return p.id === id; })[0]; }
  C.pearl = pearl;

  C.fresh = function () { return { introSeen: false, newsSeen: false, trips: 0, dives: 0, deepest: 0, lastTrip: 0, pearls: {}, found: {}, friends: {}, gear: { clip: 0, basket: 0, stone: 0 }, dry: 0, lonely: 0, trip: null }; };
  /* a save file is untrusted: only known things, numbers in range */
  C.read = function (d) {
    var c = C.fresh(); if (!d || typeof d !== 'object') return c;
    c.introSeen = !!d.introSeen; c.newsSeen = !!d.newsSeen;
    c.trips = int(d.trips, 0, 1e6); c.dives = int(d.dives, 0, 1e6); c.deepest = int(d.deepest, 0, 99); c.lastTrip = int(d.lastTrip, 0, 1e5); c.dry = int(d.dry, 0, 1e4); c.lonely = int(d.lonely, 0, 1e4);
    D.pearls.forEach(function (p) { var n = int((d.pearls || {})[p.id], 0, 9999), f = int((d.found || {})[p.id], 0, 1e5); if (n) c.pearls[p.id] = n; if (f || n) c.found[p.id] = f || 1; });
    D.friends.forEach(function (p) { var f = int((d.friends || {})[p.id], 0, 1e5); if (f) c.friends[p.id] = f; });
    Object.keys(D.gear).forEach(function (k) { c.gear[k] = int((d.gear || {})[k], 0, D.gear[k].length - 1); });
    var t = d.trip;
    if (t && typeof t === 'object') c.trip = { day: int(t.day, 0, 1e5), left: int(t.left, 0, D.dives), oysters: (Array.isArray(t.oysters) ? t.oysters : []).concat(Array.isArray(t.hand) ? t.hand : []).slice(0, D.dives * 10).map(function (o) { return int(o, 0, 12); }).filter(function (o) { return o < 3 || o > 9; }) };
    if (c.trip) { var saved = Math.min(c.trip.oysters.length, int(t.saved, 0, 99) + (Array.isArray(t.hand) ? t.hand.length : 0)); if (saved) c.trip.saved = saved; if (!c.trip.left && !c.trip.oysters.length) c.trip = null; }      // a reload in the middle of a dive: the basket is on deck
    return c;
  };
  C.get = function (s) { s = s || st(); if (!s.coast) s.coast = C.fresh(); return s.coast; };
  C.level = function (kind, s) { return D[{ clip: 'breath', basket: 'basket', stone: 'sink' }[kind]][C.get(s).gear[kind]]; };
  C.rand = Math.random;                                  // the self-test puts its own dice here

  /* ---------------- can the dhow sail? ---------------- */
  function clock(h) { var m = Math.round((h % 1) * 60); return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m; }
  /* no diving now, not even the rest of today's trip (it ends 3 hours after the last sailing: the trip itself takes 2) */
  C.rough = function (s) {
    if (s.weather === 'heavyRain' || s.weather === 'sandstorm') return 'The sea is too rough today. A good captain knows when to stay home.';
    return s.minute / 60 >= D.hours[1] + 3 ? 'The deep is dark now, diver. The sea waits for the sun.' : '';
  };
  C.why = function (s) {
    s = s || st(); var c = C.get(s), h = s.minute / 60;
    if (c.trip && c.trip.day === s.day) return c.trip.oysters.length ? '' : C.rough(s);       // today's trip is not finished
    if (c.lastTrip === s.day) return 'The crew is mending ropes now. One trip a day: come back tomorrow.';
    if (C.rough(s) && h < D.hours[1]) return C.rough(s);
    if (h < D.hours[0]) return 'The dhow sails when the sun is up (' + clock(D.hours[0]) + ').';
    if (h >= D.hours[1]) return 'Too late for today: the deep is dark in the evening. Come before ' + clock(D.hours[1]) + '.';
    return '';
  };

  /* ---------------- pearls ---------------- */
  /* what is inside an oyster from depth 0..2 (+10 = an old one, never empty); '' = nothing */
  C.open = function (code, s) {
    var c = C.get(s), old = code >= 10, odds = D.odds[code % 10] || D.odds[0], sum = odds.reduce(function (a, b) { return a + b; }, 0), first = !Object.keys(c.found).length;
    var r = C.rand() * (old || first ? sum : 100), id = '';
    for (var i = 0; i < odds.length && !id; i++) { if (r < odds[i]) id = D.pearls[i].id; r -= odds[i]; }
    c.dry++;
    if (id && c.dry > D.danaAfter) id = 'dana';            // she never stays away for ever
    if (id === 'dana') c.dry = 0;
    C.lastNew = false;
    if (id) { C.lastNew = !c.found[id]; c.pearls[id] = (c.pearls[id] || 0) + 1; if (C.lastNew) c.found[id] = s.day; OD.Game.stat('pearlsFound'); }
    return id;
  };
  C.sell = function (s, id, n) {
    var c = C.get(s), p = pearl(id), have = c.pearls[id] || 0; n = Math.min(have, int(n, 0, 9999));
    if (!p || !n) return 0;
    var sum = n * p.price; c.pearls[id] = have - n; if (!c.pearls[id]) delete c.pearls[id];
    s.coins += sum; OD.Game.stat('pearlCoins', sum); OD.Game.stat('earned', sum);
    return sum;
  };
  C.buy = function (s, kind) {
    var c = C.get(s), list = Object.prototype.hasOwnProperty.call(D.gear, kind) ? D.gear[kind] : null, nx = list && list[c.gear[kind] + 1];
    if (!nx || s.coins < nx.price) return false;
    s.coins -= nx.price; c.gear[kind]++; return true;
  };

  /* ---------------- the Use button ---------------- */
  C.hint = function (tg, t) {
    var T = OD.MapT, s = st(); if (!s || s.area !== 'coast') return null;
    return t === T.DHOW ? 'hintDhow' : (t === T.PEARLMAN || t === T.PEARLS ? 'hintPearls' : (t === T.CAPTAIN ? 'hintCaptain' : (t === T.HUT || t === T.NETS || t === T.BOAT || t === T.SEA ? 'hintHut' : null)));
  };
  C.use = function (tg, t) {
    var h = C.hint(tg, t), T = OD.MapT, s = st(); if (!h) return null;
    if (h !== 'hintHut' && s.camel.riding) OD.Game.dismount(true);
    if (t === T.DHOW) { C.openDhow(); return 'dhow'; }
    if (h === 'hintPearls') { C.openPearls(); return 'pearls'; }
    if (t === T.CAPTAIN) { C.openCaptain(); return 'captain'; }
    if (t === T.SEA) { OD.UI.toast('plain', { t: 'Salt water, warm and clear. Good for pearls, not for tomatoes!' }); return 'look'; }
    OD.UI.toast('plain', { t: t === T.HUT ? 'An areesh: a summer house of palm fronds. The sea wind walks right through it.' : (t === T.NETS ? 'Nets to mend, and fish drying in the sun. Umm Khalid sells them at the souq.' : 'A small houri for fishing near the shore. Bu Khalid is mending it.') });
    return 'look';
  };

  /* ---------------- windows ---------------- */
  function esc(x) { return OD.esc(String(x)); }
  function btn() { return OD.UI.btn.apply(null, arguments); }
  function act(a, label, cls, off) { return btn('coast', '', cls || '', a, !!off, null, label); }
  function portrait(who) { return '<canvas class="portrait" data-portrait="' + who + '" width="48" height="48"></canvas>'; }
  function head(text, s) { return '<div class="shop-head"><h2>' + text + '</h2><div class="purse"><canvas class="icon" data-icon="coin" width="16" height="16"></canvas><b>' + s.coins + '</b></div></div>'; }
  function say(who, line) { return '<div class="talk small-talk">' + portrait(who) + '<p>“' + esc(line) + '”</p></div>'; }
  C.paint = function () {                                                  // the pearl and friend pictures in a window
    document.querySelectorAll('#modal-box canvas[data-pearl]').forEach(function (cv) {
      var p = pearl(cv.getAttribute('data-pearl')), g = cv.getContext('2d'), no = cv.hasAttribute('data-unknown'); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 16, 16);
      AC.pearl(g, 8, 8, 2.6 + p.size * 0.85, no ? ['#b8a888', '#cdbd9c', '#d8caa8'] : p.c);
    });
    document.querySelectorAll('#modal-box canvas[data-friend]').forEach(function (cv) {
      var g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 60, 36); C.drawFriend(g, cv.getAttribute('data-friend'), 30, 19, 0.4, 1);
      if (cv.hasAttribute('data-unknown')) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#cdbd9c'; g.fillRect(0, 0, 60, 36); g.globalCompositeOperation = 'source-over'; }
    });
  };
  function open(name, html) { OD.UI.open(name, html); C.paint(); }
  function pic(p, known) { return '<canvas class="pearl-pic" width="64" height="64" data-pearl="' + p.id + '"' + (known ? '' : ' data-unknown="1"') + '></canvas>'; }

  C.breath = function (s) { return C.level('clip', s) * (OD.Kids && OD.Kids.on() ? D.littleBreath : 1); };
  C.openDhow = function () {
    var s = st(), c = C.get(s); if (c.trip && c.trip.saved) { OD.Game.stat('oysters', c.trip.saved); delete c.trip.saved; }
    var why = C.why(s), going = c.trip && (c.trip.day === s.day || c.trip.oysters.length);
    if (going && c.trip.day !== s.day) { c.trip.left = 0; why = ''; }          // oysters still lying on deck from an earlier day
    var line = why || (!going ? (c.trips ? 'The sea is kind today. Ready?' : 'Your first dive! Sink with the stone, take the oysters, and tug the rope before your breath runs out. We pull you up.')
      : (c.trip.left && !C.rough(s) ? 'We kept your place, diver. ' + c.trip.left + (c.trip.left === 1 ? ' dive' : ' dives') + ' left today.' : 'Your oysters are still on deck. Come, let us open them!'));
    OD.Audio.play('talk');
    open('dhow', '<h2>The pearl dhow</h2>' + say('bukhalid', line) +
      '<div class="coast-kit"><span><b>' + D.dives + '</b> dives</span><span>Breath <b>' + Math.round(C.breath(s)) + ' s</b></span><span>Basket <b>' + C.level('basket', s) + '</b> oysters</span></div>' +
      '<div class="row">' + (why ? '' : act('sail', going ? 'Go on' : 'Set sail (' + D.energy + ' energy, 2 hours)', 'primary')) + act('book', 'Pearl book') + btn('close', 'close') + '</div>');
  };
  C.sail = function () {
    var s = st(), c = C.get(s);
    if (!(c.trip && (c.trip.day === s.day || c.trip.oysters.length))) {
      if (C.why(s)) { C.openDhow(); return false; }
      if (!OD.Game.spend(D.energy)) return false;
      c.trip = { day: s.day, left: D.dives, oysters: [] }; c.lastTrip = s.day; s.minute += D.minutes; c.trips++; OD.Game.stat('pearlTrips');
      if (OD.Save) OD.Save.request('coast');
    }
    if (c.trip.left > 0 && c.trip.day === s.day && !C.rough(s)) C.dive(); else C.deck();
    return true;
  };

  C.openCaptain = function () {
    var s = st(), c = C.get(s), rows = ''; OD.Audio.play('talk');
    Object.keys(D.gear).forEach(function (k) {
      var cur = D.gear[k][c.gear[k]], nx = D.gear[k][c.gear[k] + 1];
      rows += '<div class="shop-row"><div class="name">' + esc(cur.name) + '<span class="small">' + (nx ? 'Next: ' + esc(nx.name) + '. ' + esc(nx.desc) : 'The best on the whole coast.') + '</span></div>' + (nx ? OD.UI.priceTag(nx.price) + act('gear:' + k, 'Buy', 'primary', s.coins < nx.price) : '<span class="owned">Best</span>') + '</div>';
    });
    open('captain', head('Captain Bu Khalid', s) + say('bukhalid', OD.Oasis.pickLine(OD.PEOPLE.bukhalid.chat)) + rows + '<div class="row">' + act('book', 'Pearl book') + btn('close', 'close', 'primary') + '</div>');
  };
  C.openPearls = function (line) {
    var s = st(), c = C.get(s), rows = '', extra = 0;
    if (!line) OD.Audio.play('talk');
    D.pearls.forEach(function (p) {
      var n = c.pearls[p.id] || 0; if (!n) return; extra += n - 1;
      rows += '<div class="shop-row">' + pic(p, true) + '<div class="name">' + esc(p.name) + ' <span class="small">× ' + n + '</span></div>' + OD.UI.priceTag(p.price) + act('sell:' + p.id + ':1', 'Sell 1') + (n > 1 ? act('sell:' + p.id + ':all', 'Sell all (' + n * p.price + ')') : '') + '</div>';
    });
    open('pearls', head('Bu Saif, pearl merchant', s) + say('busaif', line || OD.Oasis.pickLine(OD.PEOPLE.busaif.chat)) + (rows || '<p class="sub empty-note">You have no pearls yet. The dhow is at the end of the jetty.</p>') +
      '<div class="row">' + (extra ? act('keep', 'Keep one of each, sell the rest', 'primary') : '') + act('book', 'Pearl book') + btn('close', 'close') + '</div>');
  };
  C.openBook = function () {
    var s = st(), c = C.get(s);
    open('pearlbook', '<h2>Pearl book</h2><div class="pearl-book">' + D.pearls.map(function (p) {
      var k = !!c.found[p.id];
      return '<div class="pearl-card' + (k ? '' : ' unknown') + (p.id === 'dana' ? ' dana' : '') + '">' + pic(p, k) + '<b>' + (k ? esc(p.name) : '?') + '</b><span class="small">' + (k ? 'You have ' + (c.pearls[p.id] || 0) : 'Not found yet') + '</span></div>';
    }).join('') + '</div><h3 class="set-head">Sea friends</h3><div class="pearl-book friends">' + D.friends.map(function (p) {
      var k = !!c.friends[p.id];
      return '<div class="pearl-card' + (k ? '' : ' unknown') + '"><canvas class="friend-pic" width="120" height="72" data-friend="' + p.id + '"' + (k ? '' : ' data-unknown="1"') + '></canvas><b>' + (k ? esc(p.name) : '?') + '</b><span class="small">' + (k ? esc(p.text) : 'Not met yet') + '</span></div>';
    }).join('') + '</div><p class="sub small">Trips: ' + c.trips + ' · Dives: ' + c.dives + ' · Deepest: ' + c.deepest + ' m</p><div class="row">' + btn('close', 'close', 'primary') + '</div>');
  };
  C.click = function (arg) {
    var s = st(), p = String(arg || '').split(':'), c = C.get(s);
    if (p[0] === 'sail') C.sail();
    else if (p[0] === 'book') C.openBook();
    else if (p[0] === 'dive') C.dive();
    else if (p[0] === 'deck') C.deck();
    else if (p[0] === 'gear') { if (C.buy(s, p[1])) { OD.Audio.play('coinSell'); if (OD.Save) OD.Save.request('coast'); } C.openCaptain(); }
    else if (p[0] === 'sell' || p[0] === 'keep') {
      var sum = 0;
      if (p[0] === 'keep') D.pearls.forEach(function (x) { sum += C.sell(s, x.id, (c.pearls[x.id] || 0) - 1); });
      else sum = C.sell(s, p[1], p[2] === 'all' ? 9999 : 1);
      if (sum) { OD.Audio.play('coinSell'); if (OD.Save) OD.Save.request('coast'); }
      C.openPearls(sum ? (sum >= 250 ? 'By the sea, what a beauty! ' : 'A fair price: ') + sum + ' coins for you.' : 'Come back with something that shines!');
    } else return false;
    return true;
  };

  /* ---------------- the news: the road is open (once, when nothing else is on the screen) ---------------- */
  C.tick = function (dt) {
    var s = st(), G = OD.Game; if (!s || G.mode !== 'play' || (OD.isSelfTest && !C.testNews)) return;
    if (!s.journey.unlocked.coast || C.get(s).newsSeen || s.journey.pendingScene || !G.canMove()) { C.wait = 0; return; }
    if ((C.wait = (C.wait || 0) + dt) < 2) return;
    C.get(s).newsSeen = true; if (s.area !== 'coast') OD.UI.openScene(D.NEWS, 'A new road');
  };

  /* ---------------- drawing ---------------- */
  var crabs = [{ x: 60, y: 138, d: 1 }, { x: 300, y: 142, d: -1 }, { x: 390, y: 134, d: 1 }], gulls = [0, 1, 2, 3].map(function (i) { return { p: i * 1.7, r: 60 + i * 22, y: 40 + i * 34, v: 0.16 + i * 0.03 }; });
  C.drawSea = function (ctx, area, t) { AC.sea(ctx, area, t); AC.jetty(ctx, 12 * TS, 10 * TS - 4, 4); };
  C.sprites = function (ctx, area, t, push) {
    if (area.id !== 'coast') return;
    var T = OD.MapT, s = st(), p = OD.Game.player, night = s && OD.Game.mode === 'play' && (s.minute >= 19.5 * 60 || s.minute < 5.5 * 60);
    area.objects.forEach(function (o) {
      var X = o.x * TS, Y = o.y * TS, f = { 47: function () { AC.dhow(ctx, X, Y, t, !night); }, 48: function () { AC.hut(ctx, X, Y); }, 49: function () { AC.awning(ctx, X, Y); }, 52: function () { AC.boat(ctx, X, Y); }, 53: function () { AC.nets(ctx, X, Y); } }[o.t];
      if (f) push((o.y + o.h) * TS - 1, f);
    });
    [[T.CAPTAIN, 'bukhalid'], [T.PEARLMAN, 'busaif']].forEach(function (w) {
      var i = area.tiles.indexOf(w[0]), x = (i % area.w) * TS + 8, y = Math.floor(i / area.w) * TS + 13, near = p && Math.abs(p.x - x) < 40 && Math.abs(p.y - y) < 40;
      push(y, function () { OD.Art.human(ctx, x, y, w[1], near && Math.abs(p.x - x) > 12 ? (p.x < x ? 'left' : 'right') : 'down', -1, null, t); });
    });
    crabs.forEach(function (c, i) {                                           // crabs: they run from your feet, sideways of course
      var far = p && OD.Map === area ? Math.abs(p.x - c.x) + Math.abs(p.y - c.y) : 99, go = far < 34 ? 46 : (Math.sin(t * 0.7 + i * 3) > 0.5 ? 9 : 0), dt = Math.min(0.1, Math.max(0, t - (c.t || t))); c.t = t;
      if (far < 34) c.d = p.x < c.x ? 1 : -1;
      c.x += c.d * go * dt; if (c.x < 20) c.d = 1; if (c.x > area.w * TS - 20) c.d = -1; if (c.x > 176 && c.x < 238) c.x = c.d > 0 ? 238 : 176;
      push(c.y, function () { AC.crab(ctx, c.x, c.y, t, go > 0); }, true);
    });
    if (night) return;
    gulls.forEach(function (g, i) { var a = t * g.v + g.p, gx = 230 + Math.cos(a) * g.r * 2, gy = 150 + Math.sin(a) * g.r * 0.6 - g.y; push(1e4 + i, function () { AC.gull(ctx, gx, gy, t + i, true, Math.sin(a) > 0 ? -1 : 1); }, true); });
    push(150, function () { AC.gull(ctx, 330, 150, t, false, 1); }, true);
  };
})(window.OD);
