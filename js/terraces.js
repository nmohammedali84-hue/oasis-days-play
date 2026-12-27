/* Oasis Days — v4.3 Land 4 "The Mountain Terraces": walls, tree pits, the rain tank, the wadi, honey, goats, the falcon.
 * Numbers and texts: data-terraces.js. Pictures: art-terraces.js.
 * Everything that is saved lives in s.terraces:
 *   walls { w1: true = mended }   damaged = the wall a flood loosened ('' = none)   boulders { b1: true = broken }
 *   trees { "x,y": { k: fig | pomegranate, g: watered days (0 .. grow + fruit), wet } }   tank = water in the rain tank
 *   gateDay, hives { "x,y": day of the last jar }, honey = jars you carry, falconDay, pats { goat: day } */
(function (OD) {
  'use strict';
  var TS = OD.TILE, D = OD.TERRACES, M = OD.Terraces = {}, AT = OD.ArtTerraces;
  var WALLS = Object.keys(D.walls), BOULDERS = ['b1', 'b2', 'b3'], FULL = D.grow + D.fruit;
  var A = OD.Areas.terraces, PITS = [], HIVES = [];
  A.tiles.forEach(function (t, i) { var q = { x: i % A.w, y: Math.floor(i / A.w) }; if (t === OD.MapT.PIT) PITS.push(q); if (t === OD.MapT.LOGHIVE) HIVES.push(q); });
  M.PITS = PITS; M.HIVES = HIVES;
  function st() { return OD.Game.state; }
  function key(q) { return q.x + ',' + q.y; }
  function int(v, lo, hi) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }
  function say(t, cls) { OD.UI.toast('plain', { t: t }, cls); }
  function save() { if (OD.Save) OD.Save.request('terraces'); }

  M.fresh = function () { return { introSeen: false, newsSeen: false, walls: {}, damaged: '', boulders: {}, trees: {}, tank: 20, gateDay: 0, hives: {}, honey: 0, falconDay: 0, pats: {} }; };
  /* a save file is untrusted: only known things, numbers in range */
  M.read = function (d) {
    var r = M.fresh(); if (!d || typeof d !== 'object') return r;
    function sub(k) { return d[k] && typeof d[k] === 'object' ? d[k] : {}; }
    r.introSeen = !!d.introSeen; r.newsSeen = !!d.newsSeen;
    WALLS.forEach(function (w) { if (sub('walls')[w] === true) r.walls[w] = true; });
    BOULDERS.forEach(function (b) { if (sub('boulders')[b] === true) r.boulders[b] = true; });
    if (typeof d.damaged === 'string' && r.walls[d.damaged] === true) r.damaged = d.damaged;
    PITS.forEach(function (q) { var o = sub('trees')[key(q)]; if (o && D.trees.indexOf(o.k) >= 0) r.trees[key(q)] = { k: o.k, g: int(o.g, 0, FULL), wet: !!o.wet }; });
    HIVES.forEach(function (q) { var n = int(sub('hives')[key(q)], 0, 1e5); if (n) r.hives[key(q)] = n; });
    D.goats.forEach(function (g, i) { var n = int(sub('pats')[i], 0, 1e5); if (n) r.pats[i] = n; });
    r.tank = int(d.tank, 0, D.tank); r.honey = int(d.honey, 0, 9999); r.gateDay = int(d.gateDay, 0, 1e5); r.falconDay = int(d.falconDay, 0, 1e5);
    return r;
  };
  M.get = function (s) { s = s || st(); if (!s.terraces) s.terraces = M.fresh(); return s.terraces; };

  /* ---------------- the rules ---------------- */
  M.wallOf = function (y) { return y < 6 ? 'w4' : (y < 10 ? 'w3' : (y < 14 ? 'w2' : 'w1')); };      // the wall that holds the terrace of this row
  M.sound = function (s, w) { var c = M.get(s); return !!c.walls[w] && c.damaged !== w; };
  M.ripe = function (o) { return !!o && o.g >= FULL; };
  M.stage = function (o) { return o.g >= FULL ? 3 : (o.g >= D.grow ? 2 : (o.g >= 2 ? 1 : 0)); };
  M.grown = function (s) { var c = M.get(s); return Object.keys(c.trees).filter(function (k) { return c.trees[k].g >= D.grow; }).length; };
  M.thirsty = function (s) { var c = M.get(s); return PITS.filter(function (q) { var o = c.trees[key(q)]; return o && !o.wet && !M.ripe(o) && M.sound(s, M.wallOf(q.y)); }); };
  M.cost = function (s, w) { return M.get(s).walls[w] ? D.mendDamage : D.walls[w].stones; };
  M.hiveWait = function (s, k) { var c = M.get(s); return Math.min(D.hiveDays, Math.max(0, D.hiveDays - (s.day - (c.hives[k] || 0)))); };

  /* the night: watered trees grow; a thunderstorm sends a flood down the wadi. Returns what Uncle Saeed says about it in the morning ('' = nothing) */
  M.night = function (s) {
    var c = M.get(s), word = '';
    Object.keys(c.trees).forEach(function (k) { var o = c.trees[k]; if (o.wet && o.g < FULL) o.g++; o.wet = false; });
    if (s.weather === 'heavyRain' && OD.Chapters.unlocked('terraces', s)) {
      var up = WALLS.filter(function (w) { return c.walls[w]; });
      if (BOULDERS.every(function (b) { return c.boulders[b]; })) word = 'A flash flood ran down the mountain last night. You cleared the wadi, so every terrace wall is safe!';
      else if (up.length && !c.damaged) { c.damaged = up[0]; word = 'A flash flood hit the boulders in the mountain wadi and loosened your ' + D.walls[c.damaged].name + ' terrace wall. ' + D.mendDamage + ' stones will mend it.'; }
    }
    return word;
  };
  /* the morning (s.weather is today's): rain fills the tank and waters the trees */
  M.morning = function (s) {
    var c = M.get(s), before = c.tank;
    c.tank = Math.min(D.tank, c.tank + (D.fill[s.weather] || D.seep));
    if (OD.Weather.rainy(s.weather)) Object.keys(c.trees).forEach(function (k) { c.trees[k].wet = true; });
    return c.tank - before;
  };

  M.mend = function (s, w) {
    var c = M.get(s), n = M.cost(s, w);
    if (M.sound(s, w)) return 'sound';
    if (s.materials.stone < n) return 'stones';
    if (!OD.Game.spend(D.mendEnergy)) return 'tired';
    if (!c.walls[w]) OD.Level.add(s, OD.XP.repair);
    s.materials.stone -= n; c.walls[w] = true; if (c.damaged === w) c.damaged = '';
    save(); return 'mended';
  };
  M.plant = function (s, q, kind) {
    var c = M.get(s), k = key(q);
    if (c.trees[k] || D.trees.indexOf(kind) < 0 || !M.sound(s, M.wallOf(q.y)) || !(s.seeds[kind] > 0)) return false;
    if (!OD.Game.spend(OD.CONFIG.energyCost.plant)) return false;
    s.seeds[kind]--; c.trees[k] = { k: kind, g: 0, wet: OD.Weather.rainy(s.weather) }; OD.Game.stat('terracePlanted'); OD.Game.stat('planted'); save(); return true;
  };
  /* the gate: one place of water for every thirsty tree on a sound terrace, from the top down */
  M.openGate = function (s) {
    var c = M.get(s), list = M.thirsty(s), n = Math.min(c.tank, list.length);
    if (!n) return 0;
    list.slice(0, n).forEach(function (q) { c.trees[key(q)].wet = true; }); c.tank -= n;
    if (c.gateDay !== s.day) { c.gateDay = s.day; OD.Game.stat('terraceGates'); }
    M.flow = OD.Game.time; save(); return n;
  };
  M.sellHoney = function (s, n) { var c = M.get(s), sum; n = Math.min(c.honey, int(n, 0, 9999)); sum = n * D.honeyPrice; if (!n) return 0; c.honey -= n; s.coins += sum; OD.Game.stat('earned', sum); return sum; };
  M.buy = function (s, what) {
    var p = what === 'stone' ? D.stonePrice : (D.trees.indexOf(what) >= 0 ? D.price[what] : 0);
    if (!p || s.coins < p) return false;
    s.coins -= p; if (what === 'stone') s.materials.stone++; else s.seeds[what] = (s.seeds[what] || 0) + 1; return true;
  };
  M.falconTime = function (s) { var h = s.minute / 60; return h >= D.falcon[0] && h < D.falcon[1] && !OD.Weather.rainy(s.weather) && s.weather !== 'sandstorm'; };

  /* ---------------- the Use button ---------------- */
  M.hint = function (tg, t) {
    var T = OD.MapT, s = st(); if (!s || s.area !== 'terraces' || s.camel.riding) return null;
    var c = M.get(s), k = key(tg);
    if (t === T.STONEWALL) return M.sound(s, A.sectionAt(tg.x, tg.y)) ? null : 'hintMend';
    if (t === T.PIT) { var o = c.trees[k]; return !o ? (M.sound(s, M.wallOf(tg.y)) ? 'hintPitPlant' : 'hintLook') : (M.ripe(o) ? 'hintPitPick' : (o.wet || !s.water ? 'hintLook' : 'hintPitWater')); }
    if (t === T.SLUICE) return 'hintSluice';
    if (t === T.RAINTANK) return OD.HOTBAR[s.selected].id === 'can' && s.water < OD.Game.capacity() && c.tank ? 'hintFill' : 'hintLook';
    if (t === T.BOULDER) return 'hintBoulder';
    if (t === T.LOGHIVE) return M.grown(s) >= D.hiveTrees && !M.hiveWait(s, k) ? 'hintLogHive' : 'hintLook';
    if (t === T.LOOKOUT) return 'hintLookout';
    if (t === T.SUHAIL) return 'hintTalk';
    if (goatAt(tg) && !OD.Game.pickupAt(tg.x, tg.y)) return 'hintGoat';
    return t === T.STONEHOUSE || t === T.JUNIPER || t === T.WADI ? 'hintLook' : null;
  };
  M.use = function (tg, t) {
    if (!M.hint(tg, t)) return null;
    var T = OD.MapT, s = st(), c = M.get(s), G = OD.Game, P = G.player, Au = OD.Audio, r, n;
    if (t === T.STONEWALL) {
      var w = A.sectionAt(tg.x, tg.y); n = M.cost(s, w); r = M.mend(s, w);
      if (r === 'stones') say('The ' + D.walls[w].name + ' wall needs ' + n + ' stones. You have ' + s.materials.stone + '. Look for stone piles, break rocks on your farm, or ask Umm Suhail.');
      if (r === 'mended') { P.actT = 1; Au.play('rock'); Au.play('celebrate'); G.burst(tg, ['#cbc0ab', '#aea28e', '#8f8474'], 14, -1.4); say('Stone on stone: the ' + D.walls[w].name + ' wall is strong again.', 'good'); return 'mend'; }
      return r;
    }
    if (t === T.PIT) return usePit(s, c, tg);
    if (t === T.SLUICE) {
      n = M.openGate(s);
      if (n) {
        var left = M.thirsty(s).length; P.actT = 1; Au.play('water'); Au.play('refill');
        say(left ? 'The tank is empty now: ' + n + (n === 1 ? ' tree' : ' trees') + ' drank, ' + left + ' still thirsty. Your can helps, and tomorrow brings more water.' : 'The water runs down the terraces. ' + n + (n === 1 ? ' tree drinks.' : ' trees drink.'), 'good'); return 'gate';
      }
      if (c.damaged && !M.thirsty(s).length && PITS.some(function (q) { var o = c.trees[key(q)]; return o && !o.wet && !M.ripe(o); })) { say('The ' + D.walls[c.damaged].name + ' wall is loose, so the water cannot reach its trees. Mend it with ' + D.mendDamage + ' stones.'); return 'look'; }
      say(!Object.keys(c.trees).length ? 'The gate is ready. Plant trees on a mended terrace first, then open it.' : (M.thirsty(s).length ? 'The tank is empty. It fills a little every morning, and a lot when it rains.' : 'No tree is thirsty now. Keep the water for tomorrow.'));
      return 'look';
    }
    if (t === T.RAINTANK) {
      n = OD.HOTBAR[s.selected].id === 'can' ? Math.min(c.tank, G.capacity() - s.water) : 0;
      if (n > 0) { c.tank -= n; s.water += n; P.actT = 1; Au.play('refill'); G.burst(tg, ['#9adcf0', '#3a9cc2'], 6, -1); OD.UI.refreshHotbar(); save(); say('You fill your can. The tank still holds water for ' + c.tank + ' trees.', 'good'); return 'fill'; }
      say('The rain tank holds water for ' + c.tank + ' trees (full: ' + D.tank + '). Rain and mist fill it.'); return 'look';
    }
    if (t === T.BOULDER) {
      if (!G.spend(D.boulderEnergy)) return 'tired';
      c.boulders[A.sectionAt(tg.x, tg.y)] = true; s.materials.stone += D.boulderStones; P.actT = 1; Au.play('rock'); G.burst(tg, ['#aea28e', '#8f8474', '#cbc0ab'], 16, -1.6); OD.Level.add(s, OD.XP.clear); save();
      n = 3 - Object.keys(c.boulders).length; say('+' + D.boulderStones + ' stones. ' + (n ? n + (n === 1 ? ' boulder' : ' boulders') + ' left in the wadi.' : 'The wadi is free: floods pass without harm now.'), 'good'); return 'boulder';
    }
    if (t === T.LOGHIVE) {
      var g = M.grown(s), k = key(tg), wait = M.hiveWait(s, k);
      if (g < D.hiveTrees) { say('An old log hive. The bees come back when ' + D.hiveTrees + ' trees are grown here (' + g + ' now).'); return 'look'; }
      if (wait) { say('The bees are busy. Come back in ' + wait + (wait === 1 ? ' day.' : ' days.')); return 'look'; }
      c.hives[k] = s.day; c.honey++; G.stat('mountainHoney'); P.actT = 1; G.burst(tg, ['#f2b62a', '#ffd25a', '#fff1a0'], 12, -1.5); Au.play('harvest'); save(); say('A jar of dark mountain honey. Umm Suhail pays ' + D.honeyPrice + ' coins for it.', 'good'); return 'honey';
    }
    if (t === T.LOOKOUT) {
      if (!M.falconTime(s)) { say('You see the grove, the valley and the desert behind it. The falcon flies on dry mornings, before ' + D.falcon[1] + ':00.'); return 'look'; }
      M.dive = G.time; Au.play('falconCry');
      if (c.falconDay !== s.day) { c.falconDay = s.day; G.stat('falconDays'); save(); say('There she is! The falcon folds her wings and falls like a stone, then climbs again.', 'good'); } else say('The falcon still circles above the peaks.');
      return 'falcon';
    }
    if (t === T.SUHAIL) { Au.play('talk'); M.openSuhail(); return 'suhail'; }
    if ((r = goatAt(tg))) {
      Au.play('bleat'); r.still = G.time + 3;
      if (c.pats[r.i] !== s.day) { c.pats[r.i] = s.day; r.love = G.time + 1.6; }
      say(D.goats[r.i] + ' leans her head against your hand.', 'good'); return 'goat';
    }
    say(t === T.STONEHOUSE ? 'A house of mountain stone. Thick walls keep the night cold out.' : (t === T.JUNIPER ? 'A juniper, hundreds of years old. It smells like rain.' : (OD.Weather.is('heavyRain') ? 'The flood roars down the wadi. Stay on the bank!' : 'A wadi: dry for months, then a river in one hour.')));
    return 'look';
  };
  function usePit(s, c, tg) {
    var G = OD.Game, P = G.player, o = c.trees[key(tg)], w = M.wallOf(tg.y), E = OD.CONFIG.energyCost, def, i, where;
    if (!o) {
      if (!M.sound(s, w)) { say('The soil slides away here. Mend the ' + D.walls[w].name + ' wall below it first.'); return 'look'; }
      M.openPlant(tg); return 'plant-menu';
    }
    def = OD.CROPS[o.k];
    if (M.ripe(o)) {
      if (!G.spend(E.harvest)) return 'tired';
      for (i = 0; i < D.pick; i++) { where = OD.Inv.harvest(s, o.k); G.stat('harvested'); G.stat('mountainFruit'); }
      o.g = D.grow; P.actT = 1; P.happyUntil = G.time + 0.75; OD.Level.add(s, OD.XP.harvest * D.pick); G.floater(tg, '+' + D.pick, def.color, o.k); G.burst(tg, ['#fff6c0', def.color], 8, -1.5);
      OD.Audio.play('harvest'); OD.Audio.play('bag'); OD.UI.refreshHotbar(); save(); say(D.pick + ' ' + def.plural + (where === 'bag' ? ' in your bag.' : ': your bag is full, so they went to the storehouse.'), 'good'); return 'pick';
    }
    if (!o.wet) {
      if (!s.water) { say('This tree is thirsty. Open the gate of the rain tank, or bring water in your can.'); return 'look'; }
      if (!G.spend(E.water)) return 'tired';
      s.water--; o.wet = true; P.actT = 1; OD.Audio.play('water'); G.burst(tg, ['#9adcf0', '#3a9cc2'], 6, -1); OD.UI.refreshHotbar(); save(); return 'water';
    }
    i = (o.g < D.grow ? D.grow : FULL) - o.g;
    say(M.sound(s, w) ? def.name + ' tree: ' + (o.g < D.grow ? 'grown' : 'fruit') + ' after ' + i + (i === 1 ? ' watered day.' : ' watered days.') : 'This wall is loose, so the gate cannot water this tree. Mend it with ' + D.mendDamage + ' stones.'); return 'look';
  }

  /* ---------------- windows ---------------- */
  function esc(x) { return OD.esc(String(x)); }
  function act(a, label, cls, off) { return OD.UI.btn('terraces', '', cls || '', a, !!off, null, label); }
  function icon(id) { return '<canvas class="icon" data-icon="' + id + '" width="16" height="16"></canvas>'; }
  function pic(id) { return '<canvas class="icon" width="64" height="64" data-ter="' + id + '"></canvas>'; }
  M.openPlant = function (tg) {
    var s = st(), any = false; M.pit = { x: tg.x, y: tg.y };
    var rows = D.trees.map(function (k) {
      var n = s.seeds[k] || 0; any = any || n > 0;
      return '<div class="shop-row">' + icon(k) + '<div class="name">' + esc(OD.CROPS[k].seed) + '<span class="small">You have ' + n + '</span></div>' + act('plant:' + k, 'Plant', 'primary', !n) + '</div>';
    }).join('');
    OD.UI.open('treepit', '<h2>A tree for this pit</h2>' + rows + '<p class="sub small">' + (any ? 'Grown after ' + D.grow + ' watered days, then ' + D.pick + ' fruits after every ' + D.fruit + ' watered days. In the cool air it fruits in every season.' : 'You have no saplings. Umm Suhail sells them at her house, and the souq has them too.') + '</p><div class="row">' + OD.UI.btn('close', 'close') + '</div>');
  };
  M.openSuhail = function (line) {
    var s = st(), c = M.get(s);
    if (!line) line = c.damaged ? 'The flood shook the ' + D.walls[c.damaged].name + ' wall. ' + D.mendDamage + ' stones, and it is good again.' : (!Object.keys(c.walls).length ? 'Start with the lowest wall: ' + D.walls.w1.stones + ' stones. Stand in front of it and mend it.' : OD.Oasis.pickLine(OD.PEOPLE.ummsuhail.chat));
    function row(ic, name, small, price, what) { return '<div class="shop-row">' + ic + '<div class="name">' + name + '<span class="small">' + small + '</span></div>' + OD.UI.priceTag(price) + act('buy:' + what, 'Buy', 'primary', s.coins < price) + '</div>'; }
    OD.UI.open('suhail', '<div class="shop-head"><h2>Umm Suhail</h2><div class="purse">' + icon('coin') + '<b>' + s.coins + '</b></div></div><div class="talk small-talk"><canvas class="portrait" data-portrait="ummsuhail" width="48" height="48"></canvas><p>“' + esc(line) + '”</p></div>' +
      D.trees.map(function (k) { return row(icon(k), esc(OD.CROPS[k].seed), 'You have ' + (s.seeds[k] || 0), D.price[k], k); }).join('') +
      row(pic('stone'), 'A stone for the walls', 'You have ' + s.materials.stone, D.stonePrice, 'stone') +
      '<div class="shop-row">' + pic('honey') + '<div class="name">Mountain honey<span class="small">You have ' + c.honey + (c.honey === 1 ? ' jar' : ' jars') + '</span></div>' + OD.UI.priceTag(D.honeyPrice) + act('honey', c.honey > 1 ? 'Sell all (' + c.honey * D.honeyPrice + ')' : 'Sell', 'primary', !c.honey) + '</div>' +
      '<div class="row">' + OD.UI.btn('close', 'close') + '</div>');
    document.querySelectorAll('#modal-box canvas[data-ter]').forEach(function (cv) { var g = cv.getContext('2d'); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 16, 16); AT[cv.getAttribute('data-ter')](g); });
  };
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a !== 'terraces') return extra0 ? extra0(a, arg) : false;
    var s = st(), p = String(arg || '').split(':'), n;
    if (p[0] === 'plant' && M.pit) {
      if (M.plant(s, M.pit, p[1])) { OD.UI.close(); OD.Audio.play('seed'); OD.Game.player.actT = 1; OD.Game.burst(M.pit, ['#4a2e16', '#7cc04a'], 6, -0.5); OD.UI.refreshHotbar(); say(OD.CROPS[p[1]].name + ' tree planted. A dry tree only waits, it never dies.', 'good'); }
    } else if (p[0] === 'buy') {
      if (M.buy(s, p[1])) { OD.Audio.play('coinBuy'); OD.UI.refreshHotbar(); save(); M.openSuhail(p[1] === 'stone' ? 'A good flat one. Put the big side down.' : 'Plant it deep, and talk to it a little.'); }
    } else if (p[0] === 'honey') {
      n = M.sellHoney(s, 9999); if (n) { OD.Audio.play('coinSell'); save(); M.openSuhail(n + ' coins. The bees thank you too.'); }
    } else return false;
    return true;
  };

  /* ---------------- goats: each walks up and down on its own row ---------------- */
  var goats = [{ x: 200, y: 17 }, { x: 120, y: 13 }, { x: 260, y: 7 }].map(function (g, i) { return { i: i, x: g.x, y: g.y * TS + 12, d: 1, to: g.x, wait: 2 + i, still: 0, love: 0, ph: i }; });
  M.goats = goats;
  function goatAt(tg) { for (var i = 0; i < goats.length; i++) if (Math.floor(goats[i].y / TS) === tg.y && Math.abs(goats[i].x - (tg.x * TS + 8)) < 12) return goats[i]; return null; }
  function moveGoat(g, dt, t) {
    var p = OD.Game.player, near = p && Math.abs(p.x - g.x) < 26 && Math.abs(p.y - g.y) < 20;
    g.go = false;
    if (g.still > t || near || (g.wait -= dt) > 0) return;
    if (Math.abs(g.to - g.x) < 1) { g.wait = 3 + Math.random() * 6; g.to = 40 + Math.random() * 250; return; }
    g.d = g.to > g.x ? 1 : -1; g.x += g.d * 14 * dt; g.ph += dt; g.go = true;
  }

  /* each frame: the goats; and once the news for farms that finished the Palm Grove in an older version */
  M.tick = function (dt) {
    var s = st(), G = OD.Game; if (!s || G.mode !== 'play') return;
    if (s.area === 'terraces' && !OD.UI.isOpen()) goats.forEach(function (g) { moveGoat(g, Math.min(dt, 0.1), G.time); });
    if ((OD.isSelfTest && !M.testNews) || !s.journey.unlocked.terraces || M.get(s).newsSeen || s.journey.pendingScene || !G.canMove()) { M.wait = 0; return; }
    if ((M.wait = (M.wait || 0) + dt) < 2) return;
    M.get(s).newsSeen = true; if (s.area !== 'terraces' && !M.get(s).introSeen) OD.UI.openScene(D.NEWS, 'A path into the mountains');
  };

  var update0 = OD.Game.update;
  OD.Game.update = function (dt) { update0.apply(this, arguments); M.tick(dt); };

  /* ---------------- drawing ---------------- */
  M.drawFloor = function (ctx, area, t) {
    var s = st(), play = s && OD.Game.mode === 'play', c = play ? M.get(s) : M.fresh(), k = M.flow ? OD.Game.time - M.flow : 99;
    AT.wadi(ctx, t, play ? s.weather : 'sunny');
    WALLS.forEach(function (w, i) { if (c.walls[w] && c.damaged !== w) AT.green(ctx, i, OD.Render.season()); });
    if (k < 40) AT.stream(ctx, k, t);
    PITS.forEach(function (q) { var o = c.trees[key(q)]; AT.pit(ctx, q.x * TS, q.y * TS, !!(o && o.wet), M.sound({ terraces: c }, M.wallOf(q.y))); });
  };
  M.sprites = function (ctx, area, t, push) {
    if (area.id !== 'terraces') return;
    var s = st(), play = s && OD.Game.mode === 'play', c = play ? M.get(s) : M.fresh(), T = OD.MapT, p = OD.Game.player, bees = play && M.grown(s) >= D.hiveTrees;
    WALLS.forEach(function (w, i) { var y = 18 - i * 4; push(y * TS + 14, function () { AT.wall(ctx, i, y, !c.walls[w] ? 'broken' : (c.damaged === w ? 'loose' : 'good')); }, true); });
    area.objects.forEach(function (o) {
      if (o.t === T.RAINTANK) push((o.y + 2) * TS - 1, function () { AT.tank(ctx, o.x * TS, o.y * TS, c.tank / D.tank, t); }, true);
      if (o.t === T.STONEHOUSE) push((o.y + 2) * TS - 1, function () { AT.house(ctx, o.x * TS, o.y * TS, play && (s.minute > 18 * 60 || s.minute < 360)); });
    });
    area.tiles.forEach(function (tt, i) {
      var x = i % area.w, y = Math.floor(i / area.w), X = x * TS, Y = y * TS;
      if (tt === T.JUNIPER) push(Y + 14, function () { AT.juniper(ctx, X, Y, x); });
      else if (tt === T.LOGHIVE) push(Y + 14, function () { AT.hive(ctx, X, Y, t, bees, bees && !M.hiveWait(s, x + ',' + y)); });
      else if (tt === T.LOOKOUT) push(Y + 14, function () { AT.cairn(ctx, X, Y, t); });
      else if (tt === T.SLUICE) push(Y + 13, function () { AT.gate(ctx, X, Y, M.flow && OD.Game.time - M.flow < 8); });
      else if (tt === T.BOULDER && area.tiles[i - 1] !== tt && area.get(x, y) === tt) push(Y + 15, function () { AT.boulder(ctx, X, Y, y); });
      else if (tt === T.SUHAIL) push(Y + 13, function () { var near = p && Math.abs(p.x - X - 8) < 40 && Math.abs(p.y - Y - 13) < 40; OD.Art.human(ctx, X + 8, Y + 13, 'ummsuhail', near && Math.abs(p.x - X - 8) > 12 ? (p.x < X + 8 ? 'left' : 'right') : 'down', -1, null, t); });
    });
    PITS.forEach(function (q) {
      var o = c.trees[key(q)]; if (!o) return;
      push(q.y * TS + 14, function () { OD.Art.crop(ctx, o.k, M.stage(o), q.x * TS, q.y * TS - 1, t); if (!o.wet && !M.ripe(o)) OD.Art.thirsty(ctx, q.x * TS, q.y * TS, t); });
    });
    goats.forEach(function (g) { push(g.y, function () { AT.goat(ctx, g.x, g.y, t, g); }); });
    if (play && M.falconTime(s)) push(1e5, function () { AT.falcon(ctx, 262, 34, t, M.dive ? OD.Game.time - M.dive : 99); }, true);
  };
})(window.OD);
