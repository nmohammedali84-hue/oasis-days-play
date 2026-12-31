/* Oasis Days — v1.7 "Fire, Flock & Sound": the animal area, the barn (hadheera), the animals
 * and the night campfire. Numbers and words: js/data-ranch.js. Windows: js/ui-ranch.js.
 *
 *   s.ranch = { firewood, fire: { day, lit, sat, guests }, animals: [{ id, kind, name, pts,
 *     petDay, happy, count, ready }], pen / yard: { fedDay, waterDay }, barn: { built, coins,
 *     wood }, items: { wool, milk, laban, cheese, hay }, plough: { day, left }, stats }
 * Animals live in their enclosure (sheep: the pen; cows and bulls: the barn yard). They wander,
 * eat at the trough when fed, sleep at night and come when called. They never die: a neglected
 * animal is only sad and gives nothing until it is cared for again. */
(function (OD) {
  'use strict';
  var R = OD.RANCH, TS = OD.TILE;
  var Ranch = OD.Ranch = { pos: {}, sparkT: 0 };
  function S() { return OD.Game.state; }
  function farm() { return OD.Areas.farm; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hourOf(s) { return s.minute / 60; }

  /* ---------------- state ---------------- */
  function addAnimal(r, kind) {
    var used = r.animals.filter(function (a) { return a.kind === kind; }).map(function (a) { return a.name; });
    var name = R.names[kind].filter(function (n) { return used.indexOf(n) < 0; })[0] || (R.kinds[kind].name + ' ' + (used.length + 1));
    var a = { id: r.nextId++, kind: kind, name: name, pts: 0, petDay: 0, happy: 70, count: 0, ready: false };
    r.animals.push(a);
    return a;
  }
  Ranch.addAnimal = addAnimal;
  Ranch.defaults = function () {
    var r = { firewood: R.fire.startWood, fire: { day: 0, lit: false, sat: false, guests: [] }, animals: [], nextId: 1,
      pen: { fedDay: 0, waterDay: 0 }, yard: { fedDay: 0, waterDay: 0 }, barn: { built: false, coins: 0, wood: 0 },
      items: { wool: 0, milk: 0, laban: 0, cheese: 0, hay: 0 }, plough: { day: 0, left: 0 }, stats: { wool: 0, milk: 0, ploughed: 0, fires: 0, petted: 0 } };
    for (var i = 0; i < R.startSheep; i++) addAnimal(r, 'sheep');
    return r;
  };
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  /* reads a saved ranch (older saves get the starting ranch: 2 sheep, 3 firewood) */
  Ranch.read = function (d) {
    var r = Ranch.defaults();
    if (!d || typeof d !== 'object') return r;
    r.firewood = Math.max(0, num(d.firewood, r.firewood) | 0);
    if (d.fire) r.fire = { day: num(d.fire.day, 0), lit: !!d.fire.lit, sat: !!d.fire.sat, guests: Array.isArray(d.fire.guests) ? d.fire.guests.filter(function (g) { return OD.PEOPLE[g]; }) : [] };
    if (Array.isArray(d.animals)) {
      r.animals = d.animals.filter(function (a) { return a && R.kinds[a.kind]; }).map(function (a) {
        return { id: num(a.id, 0), kind: a.kind, name: String(a.name || R.kinds[a.kind].name).slice(0, 16), pts: clamp(num(a.pts, 0), 0, R.perHeart * R.maxHearts),
          petDay: num(a.petDay, 0), happy: clamp(num(a.happy, 70), 0, 100), count: num(a.count, 0), ready: !!a.ready };
      });
      r.nextId = Math.max(num(d.nextId, 1), r.animals.reduce(function (m, a) { return Math.max(m, a.id + 1); }, 1));
    }
    ['pen', 'yard'].forEach(function (k) { if (d[k]) r[k] = { fedDay: num(d[k].fedDay, 0), waterDay: num(d[k].waterDay, 0) }; });
    if (d.barn) r.barn = { built: !!d.barn.built, coins: num(d.barn.coins, 0), wood: num(d.barn.wood, 0) };
    if (d.items) Object.keys(r.items).forEach(function (k) { r.items[k] = Math.max(0, num(d.items[k], 0) | 0); });
    if (d.plough) r.plough = { day: num(d.plough.day, 0), left: num(d.plough.left, 0) };
    if (d.stats) Object.keys(r.stats).forEach(function (k) { r.stats[k] = num(d.stats[k], 0); });
    return r;
  };
  Ranch.where = function (kind) { return R.kinds[kind].where; };
  Ranch.bounds = function (where) { return where === 'pen' ? farm().sheepPen : farm().barnYard; };
  Ranch.list = function (s, where) { return s.ranch.animals.filter(function (a) { return !where || Ranch.where(a.kind) === where; }); };
  Ranch.hearts = function (a) { return Math.min(R.maxHearts, Math.floor(a.pts / R.perHeart)); };
  Ranch.fedToday = function (s, where) { return s.ranch[where].fedDay === s.day; };
  Ranch.wateredToday = function (s, where) { return s.ranch[where].waterDay === s.day; };

  /* ---------------- days ---------------- */
  /* tonight: animals that were fed and watered get happier and make wool / milk */
  Ranch.night = function (s) {
    var news = [], sad = 0;
    s.ranch.animals.forEach(function (a) {
      var where = Ranch.where(a.kind), K = R.kinds[a.kind];
      if (where === 'yard' && !s.ranch.barn.built) return;
      if (Ranch.fedToday(s, where) && Ranch.wateredToday(s, where)) {
        a.happy = Math.min(100, a.happy + R.happyFed);
        if (K.product) {
          a.count++;
          if (a.count >= (a.happy >= R.happyGood ? K.happyEvery : K.every)) { a.ready = true; a.count = 0; }
        }
      } else { a.happy = Math.max(0, a.happy - R.happySad); if (a.happy < 40) sad++; }
    });
    if (sad) news.push(['plain', { t: sad + ' of your animals are sad and hungry. Feed and water them every day (they never die, but they give nothing).' }, 'warn']);
    return news;
  };
  /* morning: the fire is cold again, the bull rests, dry palm fronds lie under the palms */
  Ranch.morning = function (s) {
    s.ranch.fire = { day: 0, lit: false, sat: false, guests: [] };
    var fa = farm(), palms = fa.palms.slice(), n = R.fire.frondsPerDay[0] + Math.floor(Math.random() * (R.fire.frondsPerDay[1] - R.fire.frondsPerDay[0] + 1));
    for (var i = 0; i < n && palms.length; i++) {
      var p = palms.splice(Math.floor(Math.random() * palms.length), 1)[0];
      var spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].map(function (d) { return { x: p.x + d[0], y: p.y + d[1] }; })
        .filter(function (q) { var t = fa.get(q.x, q.y); return (t === OD.MapT.SAND || t === OD.MapT.GRASS) && !s.pickups.some(function (k) { return k.area === 'farm' && k.x === q.x && k.y === q.y; }); });
      if (spots.length) { var q = spots[Math.floor(Math.random() * spots.length)]; if (!(s.decor && s.decor.put[q.x + ',' + q.y])) s.pickups.push({ area: 'farm', x: q.x, y: q.y, kind: 'frond' }); }
    }
  };

  /* ---------------- the campfire ---------------- */
  Ranch.fireState = function (s) {
    s = s || S();
    var f = s.ranch.fire, h = hourOf(s);
    if (f.lit && f.day === s.day) return h >= R.fire.burnOut ? 'embers' : 'lit';
    return s.ranch.firewood >= R.fire.wood ? 'wood' : 'pit';
  };
  Ranch.lightFire = function () {
    var s = S(), F = R.fire, h = hourOf(s);
    if (h < F.fromHour && h >= 5) { OD.UI.toast('fireTooEarly', null, 'warn'); return 'fire-early'; }
    // v1.9.7: the clock runs on past midnight (24:00-26:00): too late = the wood would only make embers
    if (h >= F.burnOut) { OD.UI.toast('plain', { t: 'It is too late for a fire tonight. Light it after 19:00.' }, 'warn'); return 'fire-late'; }
    if (s.ranch.firewood < F.wood) { OD.UI.toast('fireNoWood', { n: F.wood }, 'warn'); return 'fire-nowood'; }
    s.ranch.firewood -= F.wood;
    var guests = [];
    if (s.ranch.stats.fires === 0 || Math.random() < F.guestChance) {
      guests = F.guests.slice();
      var extra = F.extraGuests.filter(function (g) { return g !== 'khalfan' || (s.journey && s.journey.unlocked.falaj); });
      if (Math.random() < 0.6) guests.push(extra[Math.floor(Math.random() * extra.length)]);
    }
    s.ranch.fire = { day: s.day, lit: true, sat: false, guests: guests };
    s.ranch.stats.fires++;
    OD.Audio.play('fire');
    OD.UI.toast('fireLit', null, 'good');
    if (OD.Save) OD.Save.request('fire');
    return 'fire-lit';
  };
  /* who sits at the fire right now */
  Ranch.guestsHere = function (s) {
    return (s.ranch.fire.guests || []).filter(function (g) { var p = OD.World.where(g); return p && p.area === 'farm' && p.act === 'majlis' && !p.moving; });
  };
  /* sitting by the fire: a story or a riddle, warmth (+energy) and sometimes a small gift */
  Ranch.sit = function () {
    var s = S(), f = s.ranch.fire, out = { first: !f.sat, guests: Ranch.guestsHere(s) };
    if (!f.sat) {
      f.sat = true;
      var before = s.energy;
      s.energy = Math.min(OD.Game.energyMax(), s.energy + R.fire.energy);
      out.energy = s.energy - before;
      if (out.guests.length && Math.random() < R.fire.giftChance) {
        var g = R.fireGifts[Math.floor(Math.random() * R.fireGifts.length)];
        if (g.kind === 'food') s.food[g.id] = (s.food[g.id] || 0) + g.n;
        else if (g.kind === 'item') s.world.items[g.id] = (s.world.items[g.id] || 0) + g.n;
        else if (g.kind === 'seeds') s.seeds[g.id] += g.n;
        else if (g.kind === 'firewood') s.ranch.firewood += g.n;
        out.gift = g;
      }
    }
    if (out.guests.length && out.first) {        // v1.9.7: one story or riddle (and the friendship) per fire, not per click
      var who = out.guests[Math.floor(Math.random() * out.guests.length)];
      out.who = who;
      if (Math.random() < 0.5) out.story = OD.STORIES[Math.floor(Math.random() * OD.STORIES.length)];
      else out.riddle = OD.RIDDLES[Math.floor(Math.random() * OD.RIDDLES.length)];
      OD.World.addPts(s, who, 10);
    } else out.quiet = R.fireQuiet[Math.floor(Math.random() * R.fireQuiet.length)];
    OD.Audio.play('crackle');
    return out;
  };
  Ranch.firePos = function () { var p = farm().firepit; return { x: p.x * TS + 8, y: p.y * TS + 8 }; };
  /* 0..1: how close the farmer is to a burning fire (for the crackle sound) */
  Ranch.fireNear = function () {
    var s = S(), G = OD.Game;
    if (!s || !s.ranch || s.area !== 'farm' || !G.player || Ranch.fireState(s) !== 'lit') return 0;
    var f = Ranch.firePos(), d = Math.hypot(G.player.x - f.x, G.player.y - f.y) / TS;
    return clamp(1 - d / 12, 0, 1);
  };
  // guests walk to the fire after 19:00 (the villagers' schedules, world.js)
  var entry0 = OD.World.entry;
  OD.World.entry = function (s, id, hour) {
    var e = entry0(s, id, hour);
    var f = s.ranch && s.ranch.fire, k = f && f.guests ? f.guests.indexOf(id) : -1;
    if (k >= 0 && f.lit && f.day === s.day && hour >= R.fire.fromHour && hour < 22.5 && !OD.Weather.is('sandstorm')) {
      var seat = farm().fireSeats[k % farm().fireSeats.length];
      e = { area: 'farm', x: seat.x, y: seat.y, act: 'majlis' };
    }
    return e;
  };
  // the fire glows on everything nearby
  var lights0 = OD.World.extraLights;
  OD.World.extraLights = function (area, s) {
    var out = lights0(area, s);
    if (area.id === 'farm' && s && s.ranch && Ranch.fireState(s) !== 'pit' && Ranch.fireState(s) !== 'wood') {
      var f = Ranch.firePos(), t = OD.Game.time, lit = Ranch.fireState(s) === 'lit';
      out = out.concat([{ x: f.x, y: f.y - 2, r: lit ? 62 + Math.sin(t * 13) * 3 : 22, k: lit ? 1.7 + 0.25 * Math.sin(t * 17) : 0.6 }]);
    }
    return out;
  };

  /* ---------------- feeding, water, products ---------------- */
  // v1.8.2: hay first, then sorghum (grown as animal feed), then alfalfa (kept for Mezyona as long as possible)
  var FEEDS = ['sorghum', 'alfalfa'];
  function takeFeed(s, n) {
    if (Ranch.feedHave(s) < n) return false;
    var a = Math.min(n, s.ranch.items.hay); s.ranch.items.hay -= a; n -= a;
    FEEDS.forEach(function (c) { ['bag', 'store'].forEach(function (k) { a = Math.min(n, s[k][c] || 0); if (a > 0) { s[k][c] -= a; n -= a; } }); });
    return true;
  }
  Ranch.feedHave = function (s) { return FEEDS.reduce(function (t, c) { return t + (s.bag[c] || 0) + (s.store[c] || 0); }, s.ranch.items.hay); };
  Ranch.feed = function (where) {
    var s = S(), list = Ranch.list(s, where), n = list.length * R.feedPer;
    if (!list.length) return 'none';
    if (Ranch.fedToday(s, where)) { OD.UI.toast('plain', { t: 'They have already eaten today.' }); return 'already'; }
    if (!takeFeed(s, n)) { OD.UI.toast('notEnoughFeed', { n: n }, 'warn'); return 'nofeed'; }
    s.ranch[where].fedDay = s.day;
    OD.Audio.play('chew'); OD.Audio.play(R.kinds[list[0].kind].sound);
    OD.UI.toast('animalsFed', { n: list.length }, 'good');
    if (OD.Save) OD.Save.request('feed');
    return 'fed';
  };
  Ranch.water = function (where) {
    var s = S(), list = Ranch.list(s, where), n = list.length * R.waterPer;
    if (!list.length) return 'none';
    if (Ranch.wateredToday(s, where)) { OD.UI.toast('plain', { t: 'The trough is still full.' }); return 'already'; }
    if (s.water < n) { OD.UI.toast('plain', { t: 'You need ' + n + ' water in the can (refill it at the falaj or the well).' }, 'warn'); return 'nowater'; }
    s.water -= n;
    s.ranch[where].waterDay = s.day;
    OD.Audio.play('pour');
    OD.UI.toast('animalsWatered', null, 'good');
    return 'watered';
  };
  Ranch.collect = function (where) {
    var s = S(), got = {};
    Ranch.list(s, where).forEach(function (a) {
      var K = R.kinds[a.kind];
      if (!a.ready || !K.product) return;
      var n = a.happy >= R.happyGood ? 2 : 1;
      s.ranch.items[K.product] += n; got[K.product] = (got[K.product] || 0) + n;
      s.ranch.stats[K.product] = (s.ranch.stats[K.product] || 0) + n;
      a.ready = false;
    });
    var keys = Object.keys(got);
    if (!keys.length) { OD.UI.toast('plain', { t: 'Nothing to collect yet. Fed and watered animals give wool or milk.' }); return 'none'; }
    keys.forEach(function (k) { OD.UI.toast('collected', { n: got[k], item: R.products[k].name.toLowerCase() }, 'good'); });
    OD.Audio.play('bag');
    return 'collected';
  };
  Ranch.pet = function (a) {
    var s = S();
    if (a.petDay === s.day) { OD.UI.toast('animalPettedAlready', { name: a.name }); return 'already'; }
    a.petDay = s.day; a.pts = Math.min(R.perHeart * R.maxHearts, a.pts + R.petPts); a.happy = Math.min(100, a.happy + R.petHappy);
    s.ranch.stats.petted++;
    var P = Ranch.pos[a.id]; if (P) P.hopUntil = OD.Game.time + 0.6;
    OD.Audio.play(R.kinds[a.kind].sound); OD.Audio.play('pickup');
    OD.UI.toast('animalPetted', { name: a.name }, 'good');
    return 'petted';
  };
  Ranch.make = function (id) {
    var s = S(), P = R.products[id], I = s.ranch.items;
    if (!P || !P.from) return false;
    if (Object.keys(P.from).some(function (k) { return I[k] < P.from[k]; })) return false;
    Object.keys(P.from).forEach(function (k) { I[k] -= P.from[k]; });
    I[id]++;
    OD.Audio.play('pour');
    return true;
  };
  Ranch.spin = function () { var s = S(); if (s.ranch.items.wool < 1) return false; s.ranch.items.wool--; s.world.items.thread = (s.world.items.thread || 0) + R.spinThread; OD.Audio.play('bag'); return true; };
  Ranch.drinkLaban = function () { var s = S(); if (s.ranch.items.laban < 1) return false; if (s.energy >= OD.Game.energyMax()) { OD.UI.toast('energyFull', null, 'warn'); return false; } s.ranch.items.laban--; s.energy = Math.min(OD.Game.energyMax(), s.energy + R.products.laban.energy); OD.Audio.play('eat'); return true; };
  Ranch.sell = function (id) {
    var s = S(), P = R.products[id];
    if (!P || !P.sell || s.ranch.items[id] < 1) return false;
    s.ranch.items[id]--; s.coins += P.sell; OD.Game.stat('earned', P.sell);
    OD.Audio.play('coinSell');
    return true;
  };
  Ranch.buy = function (kind) {
    var s = S(), K = R.kinds[kind];
    if (kind === 'hay') { if (s.coins < R.products.hay.price) return 'coins'; s.coins -= R.products.hay.price; s.ranch.items.hay++; OD.Audio.play('coinBuy'); return 'ok'; }
    if (!K) return 'no';
    if (K.where === 'yard' && !s.ranch.barn.built) return 'barn';
    if (s.ranch.animals.filter(function (a) { return a.kind === kind; }).length >= K.max) return 'full';
    if (s.coins < K.price) return 'coins';
    s.coins -= K.price;
    var a = addAnimal(s.ranch, kind);
    OD.Audio.play('coinBuy'); OD.Audio.play(K.sound);
    OD.UI.toast('boughtAnimal', { name: a.name, kind: K.name.toLowerCase() }, 'good');
    return 'ok';
  };

  /* ---------------- the barn mission ---------------- */
  Ranch.barnNeed = function (s) { s = s || S(); return { coins: Math.max(0, R.barn.coins - s.ranch.barn.coins), wood: Math.max(0, R.barn.wood - s.ranch.barn.wood) }; };
  Ranch.giveBarn = function (what) {
    var s = S(), need = Ranch.barnNeed(s), n;
    if (what === 'coins') { n = Math.min(need.coins, s.coins); s.coins -= n; s.ranch.barn.coins += n; }
    else { n = Math.min(need.wood, s.materials.wood); s.materials.wood -= n; s.ranch.barn.wood += n; }
    if (n > 0) OD.Audio.play(what === 'coins' ? 'coinBuy' : 'store');
    return n;
  };
  Ranch.buildBarn = function () {
    var s = S(), need = Ranch.barnNeed(s);
    if (s.ranch.barn.built || need.coins || need.wood) return false;
    s.ranch.barn.built = true;
    Object.keys(R.barnStart).forEach(function (k) { for (var i = 0; i < R.barnStart[k]; i++) addAnimal(s.ranch, k); });
    if (OD.Level) OD.Level.add(s, R.barn.xp);
    OD.Audio.play('celebrate'); OD.Audio.play('moo');
    OD.UI.toast('barnBuilt', null, 'good');
    if (OD.Save) OD.Save.request('barn');
    return true;
  };

  /* ---------------- the bull's plough ---------------- */
  Ranch.bull = function (s) { return s.ranch.animals.filter(function (a) { return a.kind === 'bull'; })[0] || null; };
  Ranch.startPlough = function () {
    var s = S(), b = Ranch.bull(s);
    if (!b || !s.ranch.barn.built) return false;
    if (s.ranch.plough.day !== s.day) s.ranch.plough = { day: s.day, left: R.plough.uses };
    OD.Audio.play('snort');
    OD.UI.toast('ploughOn', { n: s.ranch.plough.left }, 'good');
    return true;
  };
  Ranch.ploughing = function (s) { s = s || S(); return s.ranch.plough.day === s.day && s.ranch.plough.left > 0 && !!Ranch.bull(s); };
  Ranch.plough = function (tg) {
    var s = S(), T = OD.MapT, fa = farm(), tiles = [];
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var x = tg.x + dx, y = tg.y + dy, k = x + ',' + y;
      if (fa.get(x, y) === T.FIELD && !s.plots[k] && !s.debris[k]) tiles.push(k);
    }
    if (!tiles.length) return null;
    if (!OD.Game.spend(R.plough.energy)) return 'tired';
    tiles.forEach(function (k) { s.plots[k] = { wet: OD.Weather.rainy(), wet2: OD.Weather.rainy(), sand: false, weed: false, manured: false, crop: null }; var p = k.split(','); OD.Game.burst({ x: +p[0], y: +p[1] }, ['#9a6a3e', '#c9a066', '#7d5230'], 4, -1); });
    s.ranch.plough.left--; s.ranch.stats.ploughed += tiles.length;
    OD.Game.player.actT = 1;
    OD.Audio.play('dig'); OD.Audio.play('snort');
    OD.UI.toast('ploughDone', { n: tiles.length }, 'good');
    return 'plough';
  };

  /* ---------------- "use" on the animal area (called from game.js) ---------------- */
  Ranch.animalAt = function (x, y) {
    var s = S(); if (!s || s.area !== 'farm') return null;
    var found = null;
    s.ranch.animals.forEach(function (a) { var P = Ranch.pos[a.id]; if (!found && P && Math.floor(P.x / TS) === x && Math.floor((P.y - 4) / TS) === y) found = a; });
    return found;
  };
  Ranch.whereAt = function (x, y) {
    var p = farm().sheepPen, b = farm().barnYard;
    if (x >= p.x0 - 1 && x <= p.x1 + 1 && y >= p.y0 - 1 && y <= p.y1 + 1) return 'pen';
    if (x >= b.x0 - 1 && x <= b.x1 + 1 && y >= b.y0 - 1 && y <= b.y1 + 1) return 'yard';
    return null;
  };
  Ranch.hint = function (tg, t, item) {
    var s = S(), T = OD.MapT;
    if (s.area !== 'farm') return null;
    if (t === T.FIREPIT) return 'hintFire';
    if (t === T.AFEED || t === T.AWATER) return 'hintFeedAnimals';
    if (t === T.BARN) return 'hintBarn';
    if (Ranch.animalAt(tg.x, tg.y)) return 'hintPet';
    if (item && item.id === 'hoe' && Ranch.ploughing(s) && OD.Map.get(tg.x, tg.y) === T.FIELD) return 'hintDig';
    return null;
  };
  Ranch.use = function (tg, t, item) {
    var s = S(), T = OD.MapT;
    if (s.area !== 'farm') return null;
    if (t === T.FIREPIT) { var st = Ranch.fireState(s); if (st === 'lit') { OD.UI.openFire(); return 'fire'; } if (st === 'embers') { OD.UI.toast('fireOut'); return 'embers'; } return Ranch.lightFire(); }
    if (t === T.AFEED || t === T.AWATER) {
      var where = Ranch.whereAt(tg.x, tg.y);
      if (where === 'yard' && !s.ranch.barn.built) { OD.UI.openBarn(); return 'barn'; }
      if (t === T.AWATER && item && item.id === 'can') return Ranch.water(where);
      if (t === T.AFEED && !Ranch.fedToday(s, where) && Ranch.feedHave(s) >= Ranch.list(s, where).length) return Ranch.feed(where);
      OD.UI.openAnimals(where); return 'animals';
    }
    if (t === T.BARN) { OD.Audio.play('door'); OD.UI.openBarn(); return 'barn'; }
    var a = Ranch.animalAt(tg.x, tg.y);
    if (a) return Ranch.pet(a);
    if (item && item.id === 'hoe' && Ranch.ploughing(s) && OD.Map.get(tg.x, tg.y) === T.FIELD) return Ranch.plough(tg);
    return null;
  };
  Ranch.call = function (where) {
    var t = OD.Game.time;
    Ranch.list(S(), where).forEach(function (a) { var P = Ranch.pos[a.id]; if (P) P.comeUntil = t + 8; });
    OD.Audio.play('whistle');
  };

  /* ---------------- moving the animals ---------------- */
  function freeTiles(where) {
    var b = Ranch.bounds(where), fa = farm(), out = [];
    for (var y = b.y0; y <= b.y1; y++) for (var x = b.x0; x <= b.x1; x++) if (!fa.solid(x, y)) out.push({ x: x, y: y });
    return out;
  }
  /* v3.0: the n-th place under the barn's wall (its shady side, out of the wind) */
  Ranch.lee = function (n) {
    var b = farm().barn;
    return { x: (b.x + n % b.w) * TS + 4 + Math.floor(n / b.w) * 8, y: (b.y + b.h) * TS + 10 + Math.floor(n / b.w) * 10 };
  };
  function home(a, i) {
    var free = freeTiles(Ranch.where(a.kind)), q = free[(i * 5 + 3) % free.length];
    return { x: q.x * TS + 8, y: q.y * TS + 12 };
  }
  Ranch.update = function (dt, game) {
    var s = game.state; if (!s || !s.ranch) return;
    var h = hourOf(s), night = h >= 20.5 || h < 5.5, t = game.time, onFarm = s.area === 'farm';
    s.ranch.animals.forEach(function (a, i) {
      var where = Ranch.where(a.kind);
      if (where === 'yard' && !s.ranch.barn.built) return;
      var P = Ranch.pos[a.id];
      if (!P) { var hm = home(a, i); P = Ranch.pos[a.id] = { x: hm.x, y: hm.y, facing: i % 2 ? 'left' : 'right', next: 0, target: null, mode: 'idle', walkT: 0 }; }
      if (!onFarm) return;
      if (OD.Fauna && OD.Fauna.flockOwns(a, P, i, dt, game)) return;     // v1.8.1: out grazing with the flock, home at sunset, asleep in a cluster
      var b = Ranch.bounds(where), fed = Ranch.fedToday(s, where);
      // what does the animal want now?
      var goal = null;
      if (P.comeUntil > t) {
        var px = clamp(Math.floor(game.player.x / TS), b.x0, b.x1), py = clamp(Math.floor((game.player.y - 3) / TS), b.y0, b.y1);
        goal = { x: px * TS + 8 + ((i % 3) - 1) * 6, y: py * TS + 12 }; P.mode = 'walk';
      } else if (night) { P.mode = 'sleep'; P.target = null; return; }
      else if (fed && ((h >= 7 && h < 9) || (h >= 16 && h < 18))) {
        var tr = farm().afeed.filter(function (q) { return Ranch.whereAt(q.x, q.y) === where; })[0];
        goal = { x: tr.x * TS + 8 + (i % 3) * 6 - 2, y: (tr.y + 1) * TS + 12 };
      } else if (where === 'yard' && OD.Fauna && (OD.Fauna.harsh() || OD.Fauna.heat(s))) {
        goal = Ranch.lee(Ranch.list(s, 'yard').indexOf(a)); P.target = null;          // v3.0: a storm or the midday heat: close together under the barn wall
      } else {
        if (!P.target || t > P.next) {
          var free = freeTiles(where), q = free[Math.floor(Math.random() * free.length)];
          P.target = { x: q.x * TS + 4 + Math.random() * 8, y: q.y * TS + 10 + Math.random() * 4 }; P.next = t + 3 + Math.random() * 5;
        }
        goal = P.target;
      }
      var dx = goal.x - P.x, dy = goal.y - P.y, d = Math.hypot(dx, dy), sp = (P.comeUntil > t ? 1.8 : 0.9) * TS * dt;
      if (d > 1) {
        var ek = OD.Motion ? OD.Motion.ease(P, d, dt) : 1; sp *= ek;     // v4.5: a soft start and a soft stop (the legs slow down too)
        P.x += dx / d * Math.min(sp, d); P.y += dy / d * Math.min(sp, d);
        if (OD.Motion) OD.Motion.face(P, dx); else if (Math.abs(dx) > 0.5) P.facing = dx < 0 ? 'left' : 'right';
        P.mode = 'walk'; P.walkT += dt * ek;
      } else P.mode = fed && ((h >= 7 && h < 9) || (h >= 16 && h < 18)) && P.comeUntil <= t ? 'eat' : 'idle';
      // keep them inside their fence
      P.x = clamp(P.x, b.x0 * TS + 4, (b.x1 + 1) * TS - 4); P.y = clamp(P.y, b.y0 * TS + 8, (b.y1 + 1) * TS - 2);
    });
    // sparks from the fire, now and then a crackle of sparks
    if (onFarm && Ranch.fireState(s) === 'lit') {
      Ranch.sparkT -= dt;
      if (Ranch.sparkT <= 0) {
        Ranch.sparkT = 0.12 + Math.random() * 0.25;
        var f = Ranch.firePos();
        game.particles.push({ x: f.x - 3 + Math.random() * 6, y: f.y - 6, vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 16, grav: -4, life: 0.7 + Math.random() * 0.6, c: Math.random() < 0.5 ? '#f4d679' : '#ec8a5a' });
      }
    }
  };

  /* ---------------- drawing (sprites from the sheets) ---------------- */
  var Sp = function () { return OD.Sprites; };
  function tileCell(name) { return OD.SPRITE_DATA.sheets.ranch.order.indexOf(name); }
  Ranch.sprites = function (ctx, area, t, push) {
    var s = S(), SP = Sp();
    if (area.id !== 'farm' || !s || !s.ranch || !SP || !SP.ready) return;
    var T = OD.MapT;
    // fences and gates
    for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) {
      var k = area.get(x, y);
      if (k !== T.PEN && k !== T.GATE) continue;
      (function (x, y, k) {
        var line = function (q) { return q === T.PEN || q === T.GATE || q === T.AFEED || q === T.AWATER || q === T.BASKET; };   // v1.9.6: troughs and the basket sit in the fence line
        var cell = k === T.GATE ? 'gate' : (line(area.get(x - 1, y)) || line(area.get(x + 1, y)) ? 'fence_h' : 'fence_v');
        var ajar = k === T.GATE && OD.Pen && OD.Pen.ajar(s, x, y);
        push(y * TS + 12, function () {
          if (!ajar) return SP.draw(ctx, 'ranch', 'tiles', 0, x * TS, y * TS, null, null, tileCell(cell));
          // v3.0: the gate stands open for the flock: the leaf swung back against its post
          ctx.save(); ctx.translate(x * TS - 1, y * TS - 3); ctx.scale(0.3, 1.1);
          SP.draw(ctx, 'ranch', 'tiles', 0, 0, 0, null, null, tileCell('gate')); ctx.restore();
        });
      })(x, y, k);
    }
    area.afeed.forEach(function (q) { var w = Ranch.whereAt(q.x, q.y); push(q.y * TS + 12, function () { SP.draw(ctx, 'ranch', 'tiles', 0, q.x * TS, q.y * TS, null, null, tileCell(Ranch.fedToday(s, w) ? 'feed_full' : 'feed_empty')); }); });
    area.awater.forEach(function (q) { var w = Ranch.whereAt(q.x, q.y); push(q.y * TS + 12, function () { SP.draw(ctx, 'ranch', 'tiles', 0, q.x * TS, q.y * TS, null, null, tileCell(Ranch.wateredToday(s, w) ? 'water_full' : 'water_empty')); }); });
    if (area.barn) push((area.barn.y + area.barn.h) * TS - 1, function () { SP.draw(ctx, 'barn', s.ranch.barn.built ? 'barn' : 'site', 0, area.barn.x * TS, area.barn.y * TS); });
    if (area.firepit) {
      var fp = area.firepit, st = Ranch.fireState(s);
      push(fp.y * TS + 11, function () { SP.draw(ctx, 'firepit', st === 'lit' ? 'fire' : st, Math.floor(t * (st === 'lit' ? 9 : 2)), fp.x * TS + 8, fp.y * TS + 12); });
    }
    // the animals
    s.ranch.animals.forEach(function (a, n) {
      var P = Ranch.pos[a.id];
      if (!P || (Ranch.where(a.kind) === 'yard' && !s.ranch.barn.built)) return;
      var mode = OD.Motion ? OD.Motion.shown(P, n) : P.mode;      // v4.5: the picture follows the state softly
      var hop = P.hopUntil > t, anim = (hop ? 'happy' : (mode === 'sleep' ? 'sleep' : (mode === 'walk' ? 'walk' : (mode === 'eat' ? 'eat' : 'idle')))) + '_' + P.facing;
      push(P.y, function () {
        ctx.fillStyle = 'rgba(70,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(Math.round(P.x), Math.round(P.y) - 1, a.kind === 'sheep' ? 7 : 11, 2, 0, 0, Math.PI * 2); ctx.fill();
        SP.draw(ctx, R.kinds[a.kind].sheet, anim, Math.floor((mode === 'walk' ? P.walkT * 7 : t * 2) + a.id), P.x, P.y);
        if (a.ready && Math.sin(t * 4 + a.id) > 0) SP.draw(ctx, 'ranch', 'tiles', 0, Math.round(P.x) - 8, Math.round(P.y) - (a.kind === 'sheep' ? 30 : 34), null, null, tileCell(R.kinds[a.kind].product));
      });
    });
    // the bull walks behind you while he ploughs
    if (Ranch.ploughing(s) && OD.Game.player) {
      var p = OD.Game.player, B = Ranch.pos.plough || (Ranch.pos.plough = { x: p.x, y: p.y, facing: 'right', walkT: 0 });
      var bx = p.x + (p.facing === 'left' ? 22 : -22), by = p.y + 2, dd = Math.hypot(bx - B.x, by - B.y);
      if (dd > 1) { B.x += (bx - B.x) * 0.08; B.y += (by - B.y) * 0.08; B.facing = bx < B.x ? 'left' : 'right'; B.walkT += 0.016; }
      push(B.y, function () { SP.draw(ctx, 'bull', (dd > 2 ? 'walk_' : 'idle_') + B.facing, Math.floor(B.walkT * 7), B.x, B.y); });
    }
  };
  // dry palm fronds lying on the farm
  var pickup0 = OD.Art.pickup;
  OD.Art.pickup = function (ctx, x, y, kind, t) {
    if (kind === 'frond' && Sp() && Sp().ready) return Sp().draw(ctx, 'ranch', 'tiles', 0, x * TS, y * TS + 1, null, null, tileCell('frond'));
    return pickup0.apply(OD.Art, arguments);
  };
})(window.OD);
