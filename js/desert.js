/* Oasis Days — v5.4 "Desert Trips" (numbers, texts, maps: data-desert.js; pictures: art-desert.js).
 *   TRAIL POST  on the Oasis Path. With the camel beside you, ride out to one of three far places (one trip a day).
 *               The next place opens when the buried well of the last one is dug out.
 *   IN THE SAND truffles (many after rain), old things for the journal, dry wood, a buried well, a shy animal to watch.
 *   CAMP        from 18:00: join the stars of a star picture, then sleep there (a normal new day begins on the farm).
 *   HOME        ride or walk out at the south: the camel always comes home with you.
 *   SAVE        s.trips = { told, day, land, now[], wells{}, digs{}, finds{id: n}, stars{id: day}, seen{id: day}, truffles, rain }.
 *               Older farms start with nothing found (SAVE_VERSION stays 7). */
(function (OD) {
  'use strict';
  var TS = OD.TILE, D = OD.DESERT, M = OD.Desert = {}, AD = OD.ArtDesert, UI = OD.UI;
  function G() { return OD.Game; }
  function S() { return G() && G().state; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function int(v, lo, hi) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }
  function say(t, cls) { UI.toast('plain', { t: t }, cls); }
  function save() { if (OD.Save) OD.Save.request('desert'); }
  function star(id) { return D.stars.filter(function (q) { return q.id === id; })[0]; }
  function solidIn(land, x, y) { var a = OD.Areas[land]; return !a.inside(x, y) || a.solid(x, y) || a.get(x, y) === OD.MapT.EXIT; }
  M.isDesert = function (id) { return D.order.indexOf(id) >= 0; };

  M.fresh = function () { return { told: false, day: 0, land: '', now: [], wells: {}, digs: {}, finds: {}, stars: {}, seen: {}, truffles: 0, rain: 0, camp: 0 }; };
  /* a save file is untrusted: only known things, numbers in range */
  M.read = function (d) {
    var r = M.fresh(); if (!d || typeof d !== 'object') return r;
    function sub(k) { return d[k] && typeof d[k] === 'object' ? d[k] : {}; }
    function pick(k, ids, hi) { ids.forEach(function (id) { var v = has(sub(k), id) ? int(sub(k)[id], 0, hi) : 0; if (v) r[k][id] = v; }); }
    r.told = !!d.told; r.day = int(d.day, 0, 1e6); r.rain = int(d.rain, 0, 1e6); r.camp = int(d.camp, 0, 1e6); r.truffles = int(d.truffles, 0, 9999);
    pick('wells', D.order, 1); pick('digs', D.order, D.wellDigs); pick('finds', Object.keys(D.things), 9999);
    pick('stars', D.stars.map(function (q) { return q.id; }), 1e6); pick('seen', Object.keys(D.animals), 1e6);
    if (typeof d.land === 'string' && M.isDesert(d.land) && Array.isArray(d.now)) {
      r.land = d.land;
      d.now.slice(0, 20).forEach(function (q) {
        if (!q || typeof q !== 'object') return;
        var x = Math.floor(+q.x), y = Math.floor(+q.y);
        if (!(x >= 0 && y >= 0) || solidIn(r.land, x, y) || r.now.some(function (o) { return o.x === x && o.y === y; })) return;
        if (q.k === 'truffle' || q.k === 'wood') r.now.push({ x: x, y: y, k: q.k });
        else if (q.k === 'old' && typeof q.id === 'string' && has(D.things, q.id)) r.now.push({ x: x, y: y, k: 'old', id: q.id });
      });
    }
    return r;
  };
  M.get = function (s) { s = s || S(); if (!s.trips) s.trips = M.fresh(); return s.trips; };

  /* ---------- going out ---------- */
  M.open = function (s, land) { var i = D.order.indexOf(land); return i === 0 || (i > 0 && !!M.get(s).wells[D.order[i - 1]]); };
  M.rainy = function (s) { var c = M.get(s); return OD.Weather.rainy(s.weather) || (c.rain > 0 && s.day - c.rain <= D.truffle.rainDays); };
  /* why you cannot ride out now ('' = you can) */
  M.why = function (s) {
    var c = s.camel;
    if (s.day < D.openDay) return 'The trails open on day ' + D.openDay + '. Look after your farm first.';
    if (M.get(s).day === s.day) return 'One trip a day is enough. ' + c.name + ' wants to rest.';
    if (s.weather === 'sandstorm') return 'A sandstorm! Nobody rides out today.';
    if (s.weather === 'heavyRain') return 'A storm! Wait for tomorrow. After the rain there are truffles.';
    if (s.minute >= D.lastHour * 60) return 'It is too late to ride out. Come back tomorrow.';
    if (!c.riding && c.area !== s.area) return c.name + ' is not here. Whistle for her, or ride her to this post.';
    if (/hungry|tired/.test(OD.Camel.tierId(c))) return c.name + ' is hungry or thirsty. Feed her and give her water before a long ride.';
    return '';
  };
  /* what lies in the sand of this trip */
  M.roll = function (s, land) {
    var c = M.get(s), a = OD.Areas[land], now = [], L = D.lands[land];
    function spot() {
      for (var i = 0; i < 300; i++) {
        var x = 2 + Math.floor(Math.random() * (a.w - 4)), y = 2 + Math.floor(Math.random() * (a.h - 5));
        if (solidIn(land, x, y) || !a.reachable(x, y) || now.some(function (q) { return Math.abs(q.x - x) + Math.abs(q.y - y) < 3; })) continue;
        return { x: x, y: y };
      }
      return null;
    }
    function put(k, id) { var q = spot(); if (q) { q.k = k; if (id) q.id = id; now.push(q); } }
    var fresh = L.finds.filter(function (id) { return !c.finds[id]; }), i;
    for (i = 0; i < D.finds; i++) {                             // the first one is always new, while something is still missing here
      var from = i === 0 && fresh.length ? fresh : L.finds.filter(function (id) { return !now.some(function (q) { return q.id === id; }); });
      put('old', from[Math.floor(Math.random() * from.length)]);
    }
    for (i = 0; i < (M.rainy(s) ? D.truffle.rain : D.truffle.dry); i++) put('truffle');
    for (i = 0; i < D.wood; i++) put('wood');
    c.land = land; c.now = now;
  };
  M.go = function (land) {
    var s = S(), g = G(), why = M.why(s);
    if (!M.isDesert(land) || !M.open(s, land) || M.isDesert(s.area)) return false;
    if (why) { say(why, 'warn'); return false; }
    M.get(s).day = s.day; M.roll(s, land); G().stat('desertTrips');
    g.exitCooldown = 99; OD.Input.clear(); OD.Audio.play('travel'); OD.Audio.play('camel');
    UI.close();
    UI.fadeTravel(function () {
      var a = OD.Areas[land], e = a.exits.south, P = g.player;
      s.area = land; OD.setArea(land);
      P.x = e.x * TS + 8; P.y = (e.y - 1) * TS + 12; P.facing = 'up';
      s.camel.riding = true; s.camel.coming = null; s.camel.area = land; s.camel.x = P.x; s.camel.y = P.y;
      s.minute += D.ride; g.particles = []; g.exitCooldown = OD.CONFIG.exitCooldown; beast = null;
      if (OD.Render.snapCamera) OD.Render.snapCamera();
      UI.banner(a.name); save();
      say(D.lands[land].about + ' Climb down and look at the sand.', 'good');
    });
    return true;
  };
  /* going home: the camel comes too, wherever she stands */
  var travel0 = OD.Game.travel;
  OD.Game.travel = function () {
    var s = S(), g = G();
    if (s && M.isDesert(s.area) && !s.camel.riding) { s.camel.riding = true; s.camel.area = s.area; s.camel.x = g.player.x; s.camel.y = g.player.y; s.camel.coming = null; }
    return travel0.apply(this, arguments);
  };

  /* ---------- in the sand ---------- */
  M.at = function (s, x, y) { var c = M.get(s); return s.area === c.land ? c.now.filter(function (q) { return q.x === x && q.y === y; })[0] || null : null; };
  function here(s, tg) { var pt = G().player.tile(); return M.at(s, tg.x, tg.y) || M.at(s, pt.x, pt.y); }      // in front of you, or under your feet
  M.dig = function (s, q) {
    var c = M.get(s), g = G(), T = D.truffle;
    if (q.k !== 'wood' && !g.spend(D.digEnergy)) return 'tired';
    c.now = c.now.filter(function (o) { return o !== q; }); g.player.actT = 1;
    g.burst(q, ['#ecd29a', '#d8b979', '#b98a52'], 10, -1.2); OD.Audio.play(q.k === 'wood' ? 'pickup' : 'dig');
    if (q.k === 'wood') { s.ranch.firewood += 1; say('Dry wood for a fire. You have ' + s.ranch.firewood + '.', 'good'); }
    else if (q.k === 'truffle') { c.truffles++; g.stat('truffles'); OD.Level.add(s, T.xp); g.player.happyUntil = g.time + 0.75; say('A desert truffle! Sell it at the trail post for ' + T.price + ' coins.', 'good'); }
    else {
      var th = D.things[q.id], first = !c.finds[q.id];
      c.finds[q.id] = Math.min(9999, (c.finds[q.id] || 0) + 1); OD.Audio.play('chime');
      if (first) { OD.Level.add(s, 10); g.player.happyUntil = g.time + 0.75; UI.open('desertfind', '<h2>' + OD.esc(th.name) + '</h2>' + pic(q.id, 'big') + '<p>' + OD.esc(th.text) + '</p><p class="sub small">New in your desert journal: ' + Object.keys(c.finds).length + ' of ' + Object.keys(D.things).length + '.</p><div class="row">' + UI.btn('close', 'close', 'primary') + '</div>'); paint(); }
      else { s.coins += D.again; g.stat('earned', D.again); say('Another ' + th.name.toLowerCase() + '. A trader will like it: +' + D.again + ' coins.', 'good'); }
    }
    save(); return 'desert-dig';
  };
  function useWell(s) {
    var c = M.get(s), g = G(), land = s.area, e = { x: 0, y: 0 };
    OD.Map.objects.forEach(function (o) { if (o.t === OD.MapT.OLDWELL) e = { x: o.x, y: o.y + 1 }; });
    if (!c.wells[land]) {
      if (!g.spend(D.digEnergy)) return 'tired';
      c.digs[land] = Math.min(D.wellDigs, (c.digs[land] || 0) + 1); g.player.actT = 1; OD.Audio.play('dig'); g.burst(e, ['#ecd29a', '#d8b979', '#b98a52'], 14, -1.4);
      if (c.digs[land] < D.wellDigs) { say('Sand, sand, and then a stone! Dig again.'); save(); return 'well-dig'; }
      c.wells[land] = 1; s.coins += D.wellCoins; g.stat('earned', D.wellCoins); OD.Level.add(s, D.wellXp); OD.Audio.play('celebrate'); g.burst(e, ['#9adcf0', '#4fa9ae', '#ffffff'], 18, -2);
      var i = D.order.indexOf(land), next = D.order[i + 1];
      UI.openScene([['saeed', 'You found the lost well! My grandfather drank from it, when the caravans still passed here.'],
        ['saeed', next ? 'From this well the old trail goes on to ' + D.lands[next].name.replace(/^The /, 'the ') + '. Now you can ride there too.' : 'That was the last one. All three wells give water again. Every traveller will thank you.']], 'The lost well');
      save(); return 'well-done';
    }
    s.water = g.capacity(); s.camel.hydration = 100; g.player.actT = 1; OD.Audio.play('refill'); g.burst(e, ['#9adcf0', '#3a9cc2'], 8, -1.5);
    UI.refreshHotbar(); save(); say('Cool water. Your can is full, and ' + s.camel.name + ' drinks too.', 'good'); return 'well-drink';
  }

  /* ---------- the Use button ---------- */
  function atPost(s, x, y) { return s && s.area === D.post.area && x === D.post.x && y === D.post.y; }
  M.hint = function (tg, t) {
    var s = S(), T = OD.MapT; if (!s) return null;
    if (atPost(s, tg.x, tg.y) && !G().pickupAt(tg.x, tg.y)) return 'hintTrail';
    if (!M.isDesert(s.area)) return null;
    if (t === T.OLDWELL) return M.get(s).wells[s.area] ? 'hintOldWell' : 'hintDigWell';
    if (t === T.CAMP) return 'hintCamp';
    if (t === T.RUIN) return 'hintLook';
    return !s.camel.riding && here(s, tg) ? 'hintDigSand' : null;
  };
  M.use = function (tg, t) {
    var h = M.hint(tg, t), s = S(), T = OD.MapT; if (!h) return null;
    if (h === 'hintTrail') { OD.Audio.play('talk'); M.openPost(); return 'trail'; }
    if (t === T.OLDWELL) return useWell(s);
    if (t === T.CAMP) { M.openCamp(); return 'camp'; }
    if (t === T.RUIN) { say('A wall of mud and straw. Many caravans slept behind it.'); return 'look'; }
    return M.dig(s, here(s, tg));
  };
  /* the post is solid; a farmer an older farm left on its tile can walk out */
  (function () {
    var a = OD.Areas[D.post.area], solid0 = a.solid;
    a.solid = function (x, y) {
      var s = S();
      if (x === D.post.x && y === D.post.y && s && G().mode === 'play') {
        var P = G().player, b = P && P.box, px = x * TS, py = y * TS;
        if (!(P && b && s.area === a.id && P.x + b.hw > px && P.x - b.hw < px + TS && P.y + b.bottom > py && P.y - b.top < py + TS)) return true;
      }
      return solid0(x, y);
    };
  })();

  /* ---------- windows ---------- */
  function E(x) { return OD.esc(String(x)); }
  function pic(id, cls) { return '<canvas class="icon ' + (cls || '') + '" width="64" height="64" data-desert="' + id + '"></canvas>'; }
  function paint() {
    document.querySelectorAll('#modal-box canvas[data-desert]').forEach(function (cv) {
      var g = cv.getContext('2d'), id = cv.getAttribute('data-desert'); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 16, 16);
      if (has(D.animals, id)) { g.setTransform(id === 'oryx' ? 1.5 : 2.8, 0, 0, id === 'oryx' ? 1.5 : 2.8, 0, 0); AD[id](g, { x: id === 'oryx' ? 20 : 11, y: id === 'oryx' ? 42 : 20, d: 1, ph: 0 }, 1); } else AD.thing(g, id);
    });
  }
  M.openPost = function () {
    var s = S(), c = M.get(s), why = M.why(s), html = '<h2>Desert trips</h2><p class="sub">' + E(why || (M.rainy(s) ? 'It rained! Truffles are pushing up in the sand.' : 'A good day for a ride. Where shall we go?')) + '</p><div class="trail-list">';
    D.order.forEach(function (id, i) {
      var L = D.lands[id], open = M.open(s, id), n = L.finds.filter(function (f) { return c.finds[f]; }).length;
      html += '<div class="trail' + (open ? '' : ' locked') + '" style="border-left-color:' + L.color + '"><div class="name"><b>' + E(L.name) + '</b><span class="small">' +
        E(open ? L.about + ' Old things: ' + n + ' of ' + L.finds.length + (c.wells[id] ? '. Well open.' : '. A lost well.') : 'Dig out the lost well of ' + D.lands[D.order[i - 1]].name.replace(/^The /, 'the ') + ' first.') + '</span></div>' +
        (open ? UI.btn('desert', '', 'primary', 'go:' + id, !!why, null, 'Ride out') : '') + '</div>';
    });
    html += '</div><div class="shop-row">' + pic('truffle') + '<div class="name">Desert truffles<span class="small">You have ' + c.truffles + '. The caravan collects them here.</span></div>' + UI.priceTag(D.truffle.price) +
      UI.btn('desert', '', 'primary', 'sell', !c.truffles, null, c.truffles > 1 ? 'Sell all (' + c.truffles * D.truffle.price + ')' : 'Sell') + '</div>' +
      '<div class="row">' + UI.btn('desert', '', '', 'book', false, null, 'Desert journal') + UI.btn('close', 'close') + '</div>';
    UI.open('trail', html); paint(); return 'trail';
  };
  M.openBook = function () {
    var s = S(), c = M.get(s);
    function cell(on, id, name, text) { return '<div class="dj' + (on ? ' on' : '') + '">' + (on ? pic(id) : '<span class="dj-q" role="img" aria-label="not found yet">?</span>') + '<div><b>' + E(on ? name : 'Not found yet') + '</b><span class="small">' + E(text) + '</span></div></div>'; }
    var html = '<h2>Desert journal</h2><div class="ach-body"><h3>Old things</h3><div class="dj-list">';
    D.order.forEach(function (l) { D.lands[l].finds.forEach(function (id) { var on = !!c.finds[id]; html += cell(on, id, D.things[id].name, on ? D.things[id].text : 'Somewhere in ' + D.lands[l].name.replace(/^The /, 'the ') + '.'); }); });
    html += '</div><h3>Animals</h3><div class="dj-list">';
    D.order.forEach(function (l) { var id = D.lands[l].animal, on = !!c.seen[id]; html += cell(on, id, D.animals[id].name, on ? D.animals[id].text : 'Somebody lives in ' + D.lands[l].name.replace(/^The /, 'the ') + '. Come close, then stand still.'); });
    html += '</div><h3>Star pictures</h3><div class="dj-list">';
    D.stars.forEach(function (q) { var on = !!c.stars[q.id]; html += '<div class="dj' + (on ? ' on' : '') + '"><span class="dj-q">' + (on ? '★' : '☆') + '</span><div><b>' + E(on ? q.name : 'Not seen yet') + '</b><span class="small">' + E(on ? q.text : 'Make camp in the evening and look up.') + '</span></div></div>'; });
    UI.open('djournal', html + '</div></div><div class="row">' + (M.isDesert(s.area) ? '' : UI.btn('desert', '', '', 'post', false, null, 'Back')) + UI.btn('close', 'close', 'primary') + '</div>'); paint();
  };
  M.night = function (s) { return s.minute >= D.campHour * 60; };
  M.cloudy = function (s) { return OD.Weather.rainy(s.weather) || s.weather === 'sandstorm' || s.weather === 'overcast' || s.weather === 'fog'; };
  M.openCamp = function () {
    if (M.get(S()).camp === S().day) { if (!M.sky) M.sky = sky(S()); return M.openStars(); }                                 // the fire burns already
    var s = S(), night = M.night(s), wood = s.ranch.firewood, ok = night && wood >= D.campWood;
    UI.open('camp', '<h2>A camp in the sand</h2><p class="sub">' + E(!night ? 'A ring of stones from an old camp. Come back at ' + D.campHour + ':00 to make a fire and sleep under the stars.' :
      wood < D.campWood ? 'You need dry wood for the fire. Look for it in the sand here.' : 'Make a fire, look at the stars and sleep here. In the morning you are home on the farm.') + '</p><div class="row">' +
      (night ? UI.btn('desert', '', 'primary', 'camp', !ok, null, 'Make camp') : '') + UI.btn('desert', '', '', 'book', false, null, 'Desert journal') + UI.btn('close', 'close') + '</div>');
  };
  /* the star game: tap the stars in their order; the next one twinkles */
  M.nextStar = function (s) { var c = M.get(s), l = D.stars.filter(function (q) { return !c.stars[q.id]; }); return (l[0] || D.stars[s.day % D.stars.length]).id; };
  function sky(s) {
    var got = D.stars.filter(function (q) { return M.get(s).stars[q.id] === s.day; })[0]; if (got) return { id: got.id, n: got.pts.length, cloudy: false };      // tonight's picture is found already
    return { id: M.nextStar(s), n: 0, cloudy: M.cloudy(s) }; }
  M.makeCamp = function () {
    var s = S(); if (!M.night(s) || s.ranch.firewood < D.campWood || M.get(s).camp === s.day) return false;
    s.ranch.firewood -= D.campWood; M.get(s).camp = s.day; G().stat('desertCamps'); OD.Audio.play('chime');
    M.sky = sky(s); if (OD.Save) OD.Save.request('camp'); M.openStars(); return true;
  };
  M.openStars = function () {
    var K = M.sky, q = star(K.id), done = K.n >= q.pts.length;
    var html = '<h2>' + E(K.cloudy ? 'A quiet night' : done ? q.name : 'Join the stars') + '</h2><div class="sky"><canvas width="600" height="360"></canvas>';
    if (!K.cloudy && !done) q.pts.forEach(function (p, i) { html += '<button type="button" class="sky-star' + (i < K.n ? ' on' : i === K.n ? ' next' : '') + '" data-ui="desert" data-arg="star:' + i + '" aria-label="star ' + (i + 1) + '" style="left:' + p[0] + '%;top:' + (p[1] / 0.6) + '%"></button>'; });
    html += '</div><p class="sub">' + E(K.cloudy ? 'Clouds hide the stars tonight. The fire is warm, and ' + S().camel.name + ' is asleep already.' : done ? q.text : 'Tap the star that twinkles. ' + K.n + ' of ' + q.pts.length + '.') + '</p><div class="row">' +
      UI.btn('desert', '', done || K.cloudy ? 'primary' : '', 'sleep', false, null, 'Sleep under the stars') + UI.btn('close', 'close') + '</div>';
    UI.open('stars', html); drawSky(document.querySelector('#modal-box .sky canvas'), K, q, done);
  };
  function drawSky(cv, K, q, done) {
    if (!cv) return; var g = cv.getContext('2d'), W = 600, H = 360, i, gr = g.createLinearGradient(0, 0, 0, H), h = OD.Art.hash;
    gr.addColorStop(0, '#141c46'); gr.addColorStop(0.75, '#34407a'); gr.addColorStop(1, '#6a5a8a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (K.cloudy) for (i = 0; i < 26; i++) { g.fillStyle = 'rgba(120,130,170,0.18)'; g.beginPath(); g.ellipse(h(i, 1, 5451) * W, h(i, 2, 5452) * H * 0.7, 70 + h(i, 3, 5453) * 60, 22, 0, 0, 7); g.fill(); }
    else for (i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.2 + h(i, 3, 5454) * 0.3).toFixed(2) + ')'; var r = h(i, 4, 5455) > 0.8 ? 3 : 2; g.fillRect(Math.round(h(i, 1, 5456) * W), Math.round(h(i, 2, 5457) * H * 0.84), r, r); }
    g.fillStyle = '#4a2c30'; g.beginPath(); g.moveTo(0, H); for (i = 0; i <= 60; i++) g.lineTo(i * 10, H - 26 - Math.sin(i / 7) * 14 - Math.sin(i / 3.1) * 4); g.lineTo(W, H); g.fill();
    g.fillStyle = '#f08a2a'; g.beginPath(); g.arc(300, H - 12, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,170,80,0.25)'; g.beginPath(); g.arc(300, H - 12, 34, 0, 7); g.fill();
    if (K.cloudy) return;
    g.strokeStyle = done ? '#ffe08a' : 'rgba(255,240,200,0.85)'; g.lineWidth = done ? 4 : 3; g.lineJoin = 'round'; g.beginPath();
    q.pts.slice(0, K.n).forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0] * 6, p[1] * 6); }); g.stroke();
    if (done) q.pts.forEach(function (p) { g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(p[0] * 6, p[1] * 6, 7, 0, 7); g.fill(); });
  }
  M.tapStar = function (i) {
    var s = S(), c = M.get(s), K = M.sky, q = K && star(K.id); if (!q || K.cloudy || K.n >= q.pts.length || i < K.n) return false;
    if (i !== K.n) { OD.Audio.play('click'); return false; }
    K.n++; OD.Audio.play('pickup');
    if (K.n >= q.pts.length) { if (!c.stars[q.id]) { c.stars[q.id] = s.day; OD.Level.add(s, 15); } OD.Audio.play('celebrate'); }
    M.openStars(); return true;
  };
  M.sleep = function () {
    var s = S(), c = s.camel; if (!M.isDesert(s.area) || M.get(s).camp !== s.day) return false;
    c.happiness = Math.min(100, c.happiness + 10); UI.close(); G().endDay('camp'); return true;
  };
  M.sell = function (s) { var c = M.get(s), n = c.truffles, sum = n * D.truffle.price; if (!n) return 0; c.truffles = 0; s.coins += sum; G().stat('earned', sum); save(); return sum; };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    if (a !== 'desert') return extra0 ? extra0(a, arg) : false;
    var p = String(arg || '').split(':'), n;
    if (p[0] === 'go') { if (!M.go(p[1])) M.openPost(); }
    else if (p[0] === 'sell') { n = M.sell(S()); if (n) OD.Audio.play('coinSell'); M.openPost(); }
    else if (p[0] === 'book') { OD.Audio.play('click'); M.openBook(); }
    else if (p[0] === 'post') { OD.Audio.play('click'); M.openPost(); }
    else if (p[0] === 'camp') { if (!M.makeCamp()) M.openCamp(); }
    else if (p[0] === 'star') M.tapStar(+p[1]);
    else if (p[0] === 'sleep') M.sleep();
    else return false;
    return true;
  };
  /* the map window says where you are */
  var map0 = UI.openMap;
  UI.openMap = function () {
    var r = map0.apply(this, arguments), s = S(), b = document.getElementById('modal-box'), sub = b && b.querySelector('p.sub');
    if (s && M.isDesert(s.area) && sub) sub.textContent = 'You are far away, in ' + D.lands[s.area].name.replace(/^The /, 'the ') + '. The way home is at the south.';
    return r;
  };
  /* H: the next step out here */
  var step0 = OD.Next.step;
  OD.Next.step = function () {
    var s = S(), P = G().player; if (!s || !P || !M.isDesert(s.area)) return step0.apply(this, arguments);
    var c = M.get(s), A = OD.Areas[s.area], ex = A.exits.south, home = { x: ex.x * TS + 8, y: ex.y * TS + 8 }, q = c.now.slice().sort(function (a, b) { return Math.abs(a.x * TS - P.x) + Math.abs(a.y * TS - P.y) - Math.abs(b.x * TS - P.x) - Math.abs(b.y * TS - P.y); })[0], w = A.objects[0], camp = campOf(A);
    if (M.night(s) && s.ranch.firewood >= D.campWood) return { text: 'Evening! Make camp at the ring of stones, or ride home at the south.', target: { x: camp.x * TS + 8, y: camp.y * TS + 8 } };
    if (s.energy < 10) return { text: 'You are tired. Ride home at the south.', target: home };
    if (s.camel.riding) return { text: 'Press SPACE to climb down, then look at the sand.', target: null };
    if (q) return { text: q.k === 'wood' ? 'Dry wood lies here. It makes a good camp fire.' : 'Something is in the sand. Stand by it and dig.', target: { x: q.x * TS + 8, y: q.y * TS + 8 } };
    if (!c.wells[s.area]) return { text: 'A well is buried here. Dig it out.', target: { x: (w.x + 1) * TS, y: (w.y + 1) * TS } };
    return { text: 'You found everything today. Make camp at 18:00, or ride home at the south.', target: home };
  };
  function campOf(A) { var i = A.tiles.indexOf(OD.MapT.CAMP); return { x: i % A.w, y: Math.floor(i / A.w) }; }

  /* ---------- the shy animal ---------- */
  var beast = null;
  M.beast = function () { return beast; };
  /* away from the farmer; with a rock or a wall behind it, to the side (v5.6: it stood still there) */
  function away(land, b, dx, dy) {
    var a = Math.atan2(-dy, -dx), turn = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2], i;
    function open(q, r) { return !solidIn(land, Math.floor((b.x + Math.cos(q) * r) / TS), Math.floor((b.y - 2 + Math.sin(q) * r) / TS)); }
    for (i = 0; i < turn.length; i++) if (open(a + turn[i], 5) && open(a + turn[i], 10)) { a += turn[i]; break; }
    return { x: b.x + Math.cos(a) * 30, y: b.y + Math.sin(a) * 30 };
  }
  M.tick = function (dt) {
    var s = S(), g = G(); if (!s || g.mode !== 'play') return;
    if (!M.isDesert(s.area)) { beast = null; return; }
    var land = s.area, id = D.lands[land].animal, W = D.watch, P = g.player, A = OD.Areas[land];
    if (!beast || beast.land !== land) {
      var bx = 6, by = 4, k; for (k = 0; k < 200; k++) { bx = 3 + Math.floor(Math.random() * (A.w - 6)); by = 3 + Math.floor(Math.random() * 8); if (!solidIn(land, bx, by) && !solidIn(land, bx - 1, by) && !solidIn(land, bx + 1, by) && Math.abs(bx * TS - P.x) + Math.abs(by * TS - P.y) > 90) break; }
      beast = { land: land, id: id, x: bx * TS + 8, y: by * TS + 12, d: 1, ph: 0, go: false, wait: 2, tx: bx * TS + 8, ty: by * TS + 12, look: 0 };
    }
    if (!g.canMove()) return;
    dt = Math.min(dt, 0.1);
    var b = beast, dx = P.x - b.x, dy = P.y - b.y, d = Math.sqrt(dx * dx + dy * dy), sp = 12;
    b.ball = false; b.go = false;
    if (d < W.shy) { b.look = 0; if (id === 'hedgehog') { b.ball = true; return; } var to = away(land, b, dx, dy); b.tx = to.x; b.ty = to.y; b.wait = 0; b.run = 1.2; }
    else if (d < W.near) {
      b.run = 0; b.d = dx >= 0 ? 1 : -1; b.wait = 1.5;
      if (!P.moving) { b.look += dt; if (b.look >= W.secs && !M.get(s).seen[id]) { M.get(s).seen[id] = s.day; OD.Level.add(s, 10); OD.Audio.play('chime'); say(D.animals[id].name + '! ' + D.animals[id].text, 'good'); save(); } } else b.look = 0;
      return;
    } else b.look = 0;
    if (b.run > 0) { b.run -= dt; sp = 46; }
    if ((b.wait -= dt) > 0) return;
    var ex = b.tx - b.x, ey = b.ty - b.y, r = Math.sqrt(ex * ex + ey * ey);
    if (r < 1.5) { b.wait = 2 + Math.random() * 4; b.tx = b.x + (Math.random() - 0.5) * 90; b.ty = b.y + (Math.random() - 0.5) * 50; return; }
    var nx = b.x + ex / r * sp * dt, ny = b.y + ey / r * sp * dt;
    if (solidIn(land, Math.floor(nx / TS), Math.floor((ny - 2) / TS))) { b.tx = b.x; b.ty = b.y; b.run = 0; return; }
    if (Math.abs(ex) > 1) b.d = ex > 0 ? 1 : -1; b.x = nx; b.y = ny; b.ph += dt; b.go = true;
  };
  var update0 = OD.Game.update;
  OD.Game.update = function (dt) { update0.apply(this, arguments); M.tick(dt); };

  /* ---------- drawing ---------- */
  M.sprites = function (ctx, area, t, push) {
    var s = S(), play = s && G().mode === 'play';
    if (area.id === D.post.area) { var p = D.post; push(p.y * TS + 14, function () { AD.post(ctx, p.x * TS, p.y * TS, play && s.day >= D.openDay && !s.stats.desertTrips); }); return; }
    if (!area.desert || !play) return;
    var c = M.get(s), T = OD.MapT;
    area.objects.forEach(function (o) { if (o.t === T.OLDWELL) push((o.y + 2) * TS - 1, function () { AD.well(ctx, o.x * TS, o.y * TS, c.wells[area.id] ? D.wellDigs : c.digs[area.id] || 0, t); }); });
    area.tiles.forEach(function (tt, i) {
      var x = i % area.w, y = Math.floor(i / area.w);
      if (tt === T.CAMP) push(y * TS + 13, function () { AD.camp(ctx, x * TS, y * TS, t, M.get(s).camp === s.day); });
      if (tt === T.RUIN) push(y * TS + 14, function () { AD.wall(ctx, x * TS, y * TS, i, area.get(x + 1, y) === T.RUIN && area.get(x - 1, y) === T.RUIN, area.get(x, y + 1) !== T.RUIN); });
    });
    if (c.land === area.id) c.now.forEach(function (q, i) { push(q.y * TS + 12, function () { AD.mound(ctx, q.x * TS, q.y * TS, q.k, t, i); }, true); });
    if (beast && beast.land === area.id) push(beast.y, function () { AD[beast.id](ctx, beast, t); });
  };

  /* ---------- hooks: a new farm, older saves, a new morning ---------- */
  var start0 = OD.Game.start;
  OD.Game.start = function (state) {
    M.sky = null; beast = null;
    var r = start0.apply(this, arguments), s = S();
    if (s && (!state || !s.trips)) s.trips = M.fresh();
    if (s && M.isDesert(s.area) && s.trips.land !== s.area) M.roll(s, s.area);
    return r;
  };
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) { var s = from0.apply(this, arguments); if (s) s.trips = M.read(d && d.trips); return s; };
  var day0 = OD.Game.newDay;
  OD.Game.newDay = function () {
    var s0 = S(), wet = OD.Weather.rainy(s0.weather), out = M.isDesert(s0.camel.area), news = day0.apply(this, arguments), s = S(), c = M.get(s), H = OD.Areas.farm.camelHome;
    if (out) { s.camel.riding = false; s.camel.coming = null; s.camel.area = 'farm'; s.camel.x = H.x * TS + 8; s.camel.y = H.y * TS + 13; }      // she walks home with you in the night
    if (wet) c.rain = s.day - 1; if (OD.Weather.rainy(s.weather)) c.rain = s.day;
    if (!c.told && s.day >= D.openDay) { c.told = true; news.push(['desertOpen', null, 'good']); }
    else if (wet && s.day >= D.openDay) news.push(['desertRain', null, '']);
    return news;
  };
})(window.OD);
