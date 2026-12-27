/* Oasis Days — v1.4 "Living World": the people of the oasis and their days, friendship and
 * gifts, the lively souq (calls, children, chickens and cats), the neighbours' fields,
 * surprises every few days, buried treasures and the daily ideas. Data: data-world.js.
 * Everything saved lives in state.world (see World.defaults / World.read). */
(function (OD) {
  'use strict';
  var TS = OD.TILE;
  var World = OD.World = { people: {}, kids: [], animals: [], bubbles: [], area: null, callT: 4 };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

  /* ---------------- saved state ---------------- */
  World.defaults = function () {
    var f = {};
    OD.FRIENDS.forEach(function (id) { f[id] = { pts: 0, talkDay: 0, giftDay: 0, greetDay: 0, known: {} }; });
    var items = {}; Object.keys(OD.GOODS).forEach(function (k) { items[k] = 0; });
    items.thread = 4;            // enough wool for two Sadu pieces to try the loom
    return {
      friends: f, collection: {}, lore: {}, recipes: copy(OD.RECIPES_START), dishes: { luqaimat: 0, harees: 0, milkTea: 0 }, items: items,
      crafts: { sadu: 0, strip: 0 }, tentDecor: 0, falcon: { level: 1, xp: 0, hood: false },
      records: { falconCatches: 0, falconBest: 0, races: 0, raceWins: 0, raceBest: 0, haggles: 0, haggleBest: 0, cooked: 0, woven: 0, riddles: 0, stories: 0, stars: 0, treasures: 0, gifts: 0, goats: 0, weddings: 0 },
      trophies: [], event: null, nextEventDay: 3, merchantDay: 0, majlisDay: 0, raceDay: 0, starNight: 0, goat: null, feastDay: 0
    };
  };
  /* read the world part of a save (missing in saves before v1.4: everything starts fresh) */
  World.read = function (d) {
    var w = World.defaults();
    if (!d || typeof d !== 'object') return w;
    if (d.friends) Object.keys(w.friends).forEach(function (id) {
      var x = d.friends[id]; if (!x) return;
      var f = w.friends[id];
      f.pts = Math.max(0, Math.min(500, num(x.pts, 0))); f.talkDay = num(x.talkDay, 0); f.giftDay = num(x.giftDay, 0); f.greetDay = num(x.greetDay, 0);
      if (x.known) Object.keys(x.known).forEach(function (k) { if (/^(loves|likes|neutral|dislikes)$/.test(x.known[k])) f.known[k] = x.known[k]; });
    });
    ['collection', 'lore'].forEach(function (k) { if (d[k]) Object.keys(d[k]).forEach(function (id) { w[k][id] = d[k][id]; }); });
    if (d.recipes) Object.keys(w.recipes).forEach(function (k) { w.recipes[k] = !!d.recipes[k] || w.recipes[k]; });
    ['dishes', 'items', 'crafts', 'records'].forEach(function (k) { if (d[k]) Object.keys(w[k]).forEach(function (id) { w[k][id] = Math.max(0, num(d[k][id], 0)); }); });
    if (d.falcon) { w.falcon.level = Math.max(1, Math.min(OD.FALCONRY.maxLevel, num(d.falcon.level, 1))); w.falcon.xp = num(d.falcon.xp, 0); w.falcon.hood = !!d.falcon.hood; }
    if (Array.isArray(d.trophies)) w.trophies = d.trophies.filter(function (t) { return t && typeof t.day === 'number'; }).slice(0, 60);
    if (d.event && OD.EVENTS[d.event.id]) w.event = { id: d.event.id, day: num(d.event.day, 0) };
    if (d.goat && OD.Areas[d.goat.area]) w.goat = { area: d.goat.area, x: num(d.goat.x, 5), y: num(d.goat.y, 5) };
    ['tentDecor', 'nextEventDay', 'merchantDay', 'majlisDay', 'raceDay', 'starNight', 'feastDay'].forEach(function (k) { w[k] = num(d[k], w[k]); });
    return w;
  };
  function W(s) { return (s || OD.Game.state).world; }

  /* ---------------- friendship ---------------- */
  World.hearts = function (s, who) { var f = W(s).friends[who]; return f ? Math.min(OD.FRIENDSHIP.maxHearts, Math.floor(f.pts / OD.FRIENDSHIP.perHeart)) : 0; };
  World.rewardText = function (r) {
    if (!r) return '';
    if (r.kind === 'coins') return '+' + r.n + ' coins';
    if (r.kind === 'seeds') return '+' + r.n + ' ' + OD.CROPS[r.crop].seed.toLowerCase();
    if (r.kind === 'recipe') return OD.t('gotRecipe', { r: OD.DISHES[r.id].name });
    if (r.kind === 'story') return OD.t('gotStory', { t: OD.LORE[r.id].title });
    if (r.kind === 'discount') return r.text;
    if (r.kind === 'item') return '+' + r.n + ' ' + OD.GOODS[r.id].name.toLowerCase();
    return '';
  };
  function giveReward(s, r) {
    var w = W(s);
    if (r.kind === 'coins') s.coins += r.n;
    else if (r.kind === 'seeds') s.seeds[r.crop] = (s.seeds[r.crop] || 0) + r.n;
    else if (r.kind === 'recipe') w.recipes[r.id] = true;
    else if (r.kind === 'story') w.lore[r.id] = s.day;
    else if (r.kind === 'item') { w.items[r.id] = (w.items[r.id] || 0) + r.n; if (r.id === 'hood') w.falcon.hood = true; }
  }
  World.addPts = function (s, who, n) {
    var f = W(s).friends[who];
    if (!f || !n) return [];
    var before = World.hearts(s, who);
    f.pts = Math.min(OD.FRIENDSHIP.perHeart * OD.FRIENDSHIP.maxHearts, f.pts + n);
    var after = World.hearts(s, who), got = [];
    for (var h = before + 1; h <= after; h++) {
      var r = (OD.HEART_REWARDS[who] || [])[h - 1];
      if (r) giveReward(s, r);
      got.push({ heart: h, reward: r });
      if (OD.Game.state === s) { OD.UI.toast('heartUp', { who: OD.PEOPLE[who].name, n: h, reward: World.rewardText(r) }, 'good'); OD.Audio.play('chime'); OD.UI.refreshHotbar(); }
    }
    return got;
  };
  /* talking once a day */
  World.talk = function (s, who) {
    var f = W(s).friends[who];
    if (!f || f.talkDay === s.day) return false;
    f.talkDay = s.day;
    World.addPts(s, who, OD.FRIENDSHIP.talk);
    return true;
  };
  World.reaction = function (who, item) {
    var g = OD.GIFTS[who] || {};
    if ((g.loves || []).indexOf(item) >= 0) return 'loves';
    if ((g.likes || []).indexOf(item) >= 0) return 'likes';
    if ((g.dislikes || []).indexOf(item) >= 0) return 'dislikes';
    return 'neutral';
  };
  /* everything you could give: crops you carry, food, dishes, goods, Sadu pieces */
  World.giftable = function (s) {
    var w = W(s), out = [];
    OD.CROP_ORDER.forEach(function (c) { var n = OD.Inv.carried(s, c); if (n > 0) out.push({ id: c, name: OD.CROPS[c].name, n: n }); });
    Object.keys(OD.FOODS).forEach(function (k) { if (s.food[k] > 0) out.push({ id: k, name: OD.FOODS[k].name, n: s.food[k] }); });
    Object.keys(w.dishes).forEach(function (k) { if (w.dishes[k] > 0) out.push({ id: k, name: OD.DISHES[k].name, n: w.dishes[k] }); });
    Object.keys(w.items).forEach(function (k) { if (w.items[k] > 0 && k !== 'hood') out.push({ id: k, name: OD.GOODS[k].name, n: w.items[k] }); });
    if (w.crafts.sadu > 0) out.push({ id: 'sadu', name: 'Sadu piece', n: w.crafts.sadu });
    return out;
  };
  function takeItem(s, id) {
    var w = W(s);
    if (OD.CROPS[id]) return OD.Inv.takeCarried(s, id, 1) === 1;
    if (OD.FOODS[id] && s.food[id] > 0) { s.food[id]--; return true; }
    if (w.dishes[id] > 0) { w.dishes[id]--; return true; }
    if (w.items[id] > 0) { w.items[id]--; return true; }
    if (id === 'sadu' && w.crafts.sadu > 0) { w.crafts.sadu--; return true; }
    return false;
  }
  World.takeItem = takeItem;
  /* one gift per person per day; a gift never lowers friendship */
  World.give = function (s, who, id) {
    var f = W(s).friends[who];
    if (!f) return null;
    if (f.giftDay === s.day) return 'done';
    if (!takeItem(s, id)) return null;
    var r = World.reaction(who, id);
    f.giftDay = s.day; f.known[id] = r;
    W(s).records.gifts++;
    World.addPts(s, who, OD.FRIENDSHIP.gift[r]);
    if (OD.Game.state === s) OD.UI.refreshHotbar();
    return r;
  };
  /* Uncle Saeed's friendship discount on seeds */
  World.seedDiscount = function (s) {
    if (!s || !s.world) return 0;
    var r = OD.HEART_REWARDS.saeed, h = World.hearts(s, 'saeed');
    for (var i = 0; i < Math.min(h, r.length); i++) if (r[i].kind === 'discount') return r[i].pct / 100;
    return 0;
  };

  /* ---------------- who is in the oasis today ---------------- */
  World.present = function (s, id) {
    var w = W(s), ev = w.event && w.event.day === s.day ? w.event.id : null;
    if (id === 'rashid') return OD.Oasis.rashidHere(s);
    if (id === 'merchant') return w.merchantDay === s.day;
    if (id === 'storyteller') return ev === 'storyteller';
    return true;
  };
  World.todayEvent = function (s) { var w = W(s); return w.event && w.event.day === s.day ? w.event.id : null; };
  var ALL = ['saeed', 'hessa', 'rashid', 'khalfan', 'obaid', 'juma', 'moza', 'ummkhalid', 'khalid', 'merchant', 'storyteller'];
  World.ALL = ALL;
  /* the schedule entry for a person at an hour (a sandstorm keeps everyone inside) */
  World.entry = function (s, id, hour) {
    var list = OD.SCHEDULES[id], e = list[list.length - 1];
    for (var i = 0; i < list.length; i++) if (hour >= list[i][0]) e = list[i];
    if (hour < list[0][0]) e = list[list.length - 1];
    e = { area: e[1], x: e[2], y: e[3], act: e[4] };
    if (id === 'khalfan' && e.area !== 'falaj' && !(s.journey && s.journey.unlocked.falaj)) e = { area: 'falaj', x: 3, y: 4, act: 'home' };
    // a wedding: everyone gathers at the majlis in the evening
    if (World.todayEvent(s) === 'wedding' && hour >= 18 && hour < 22.5 && id !== 'merchant') {
      var k = ALL.indexOf(id), m = OD.VILLAGE_SPOTS.majlis;
      e = { area: 'village', x: m.x + (k % 4), y: m.y + (k % 2) - (k > 5 ? 1 : 0), act: 'majlis' };
    }
    if (OD.Weather.is('sandstorm')) {
      var home = list.filter(function (x) { return x[4] === 'home'; })[0];
      e = home ? { area: home[1], x: home[2], y: home[3], act: 'home' } : { area: e.area, x: e.x, y: e.y, act: 'home' };
    }
    return e;
  };
  /* the doors between places */
  var LINKS = { village: { path: 'west' }, path: { village: 'east', falaj: 'north', farm: 'west' }, falaj: { path: 'south' }, farm: { path: 'east' } };
  function nextArea(from, to) {
    if (LINKS[from][to]) return to;
    if (from !== 'path' && to !== 'path') return 'path';
    return LINKS[from].path ? 'path' : to;
  }
  function exitTile(area, toArea) {
    var side = LINKS[area][toArea], e = OD.Areas[area].exits[side];
    return e ? { x: e.x, y: e.y } : { x: 1, y: 7 };
  }
  function entryTile(area, fromArea) {
    var t = exitTile(area, fromArea);
    var A = OD.Areas[area];
    return { x: Math.max(1, Math.min(A.w - 2, t.x)), y: Math.max(1, Math.min(A.h - 2, t.y)) };
  }
  /* shortest walk on the tile grid (people do not block anyone) */
  var pathCache = {};
  function findPath(area, a, b) {
    if (OD.Path) return OD.Path.find(area, a, b);        // v4.5: the shared way-finder (A*, forgets its ways when the place changes)
    var key = area.id + ':' + a.x + ',' + a.y + '>' + b.x + ',' + b.y;
    if (pathCache[key]) return pathCache[key].slice();
    var W2 = area.w, H2 = area.h, prev = {}, q = [a.x + a.y * W2], seen = {};
    seen[q[0]] = true;
    var goal = b.x + b.y * W2, found = false;
    while (q.length) {
      var c = q.shift();
      if (c === goal) { found = true; break; }
      var cx = c % W2, cy = Math.floor(c / W2);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1], n = nx + ny * W2;
        if (nx < 0 || ny < 0 || nx >= W2 || ny >= H2 || seen[n]) return;
        if (n !== goal && area.solid(nx, ny)) return;
        seen[n] = true; prev[n] = c; q.push(n);
      });
    }
    var out = [];
    if (found) { var k = goal; while (k !== a.x + a.y * W2) { out.unshift({ x: k % W2, y: Math.floor(k / W2) }); k = prev[k]; } }
    else out = [b];
    pathCache[key] = out;
    return out.slice();
  }
  function person(id) {
    return World.people[id] || (World.people[id] = { id: id, area: null, x: 0, y: 0, tx: 0, ty: 0, visible: false, act: 'home', facing: 'down', walkT: 0, moving: false, goalKey: '', path: [] });
  }
  function place(p, area, tx, ty) { p.area = area; p.tx = tx; p.ty = ty; p.x = tx * TS + 8; p.y = ty * TS + 13; p.path = []; }
  World.reset = function () { World.people = {}; World.kids = []; World.animals = []; World.area = null; World.clearBubbles(); };

  /* move everyone a little; people in other places simply jump ahead */
  World.update = function (dt, game) {
    var s = game.state;
    if (!s || !s.world) return;
    var hour = s.minute / 60, here = s.area;
    ALL.forEach(function (id) {
      var p = person(id);
      if (!World.present(s, id)) { p.visible = false; p.area = null; return; }
      var g = World.entry(s, id, hour), key = g.area + g.x + ',' + g.y + g.act;
      if (p.area === null) { place(p, g.area, g.x, g.y); p.goalKey = key; }
      if (p.goalKey !== key) { p.goalKey = key; p.path = []; }
      p.act = g.act; p.moving = false;
      if (p.area !== g.area) {
        var nxt = nextArea(p.area, g.area);
        if (p.area === here) {
          var ex = exitTile(p.area, nxt);
          if (walkTo(p, ex, dt)) { var en = entryTile(nxt, p.area); place(p, nxt, en.x, en.y); }
        } else { var en2 = entryTile(nxt, p.area); place(p, nxt, en2.x, en2.y); }
      } else if (p.tx !== g.x || p.ty !== g.y || p.path.length) {
        if (p.area === here) walkTo(p, { x: g.x, y: g.y }, dt); else place(p, g.area, g.x, g.y);
      }
      var arrived = p.area === g.area && p.tx === g.x && p.ty === g.y && !p.moving;
      p.visible = !(arrived && g.act === 'home') && !(id === 'saeed' && arrived && g.act === 'work');
      if (arrived && !p.moving) p.facing = g.act === 'field' ? (OD.NEIGHBOUR_FIELDS[id] && OD.NEIGHBOUR_FIELDS[id].tiles[0][1] < g.y ? 'up' : 'down') : 'down';
    });
    updateLife(dt, game, hour);
    updateTalk(dt, game, hour);
  };
  function walkTo(p, tile, dt) {
    var area = OD.Areas[p.area];
    if (!p.path.length || p.pathTo !== tile.x + ',' + tile.y) { p.path = findPath(area, { x: p.tx, y: p.ty }, tile); p.pathTo = tile.x + ',' + tile.y; }
    var step = p.path[0];
    if (!step) return true;
    var tx = step.x * TS + 8, ty = step.y * TS + 13, dx = tx - p.x, dy = ty - p.y, d = Math.sqrt(dx * dx + dy * dy), sp = 2.4 * TS * dt;
    if (OD.Motion) { var ek = OD.Motion.ease(p, d + (p.path.length - 1) * TS, dt); sp *= ek; dt *= ek; }     // v4.5: a soft start, a soft stop at the end of the way (the legs slow down too)
    p.moving = true; p.walkT += dt;
    if (Math.abs(dx) > Math.abs(dy)) p.facing = dx < 0 ? 'left' : 'right'; else if (dy) p.facing = dy < 0 ? 'up' : 'down';
    if (d <= sp) { p.x = tx; p.y = ty; p.tx = step.x; p.ty = step.y; p.path.shift(); if (!p.path.length) { p.moving = false; return true; } }
    else { p.x += dx / d * sp; p.y += dy / d * sp; }
    return false;
  }
  World.personAt = function (area, x, y) {
    var found = null;
    ALL.forEach(function (id) { var p = World.people[id]; if (!found && p && p.visible && p.area === area && Math.floor(p.x / TS) === x && Math.floor((p.y - 3) / TS) === y) found = id; });
    return found;
  };
  World.where = function (id) { return World.people[id] || null; };

  /* ---------------- children, chickens, cats, the lost goat ---------------- */
  function freeTile(area) {
    var T = OD.MapT;
    for (var i = 0; i < 60; i++) { var x = 2 + Math.floor(Math.random() * 16), y = 3 + Math.floor(Math.random() * 10), t = area.get(x, y); if ((t === T.SAND || t === T.GRASS) && (!area.reachable || area.reachable(x, y))) return { x: x, y: y }; }
    return { x: 9, y: 8 };
  }
  function updateLife(dt, game, hour) {
    var s = game.state, area = OD.Map;
    if (World.area !== area.id) {
      World.area = area.id; World.kids = []; World.animals = []; World.clearBubbles();
      if (area.id === 'village') {
        for (var k = 0; k < 2; k++) { var t = freeTile(area); World.kids.push({ who: k ? 'kid2' : 'kid1', x: t.x * TS + 8, y: t.y * TS + 13, tx: 0, ty: 0, t: 0, frame: 0 }); }
        for (var c = 0; c < 3; c++) { var t2 = freeTile(area); World.animals.push({ kind: 'chicken', x: t2.x * TS + 8, y: t2.y * TS + 13, t: rnd(0, 3), dir: 1, vx: 0 }); }
        for (var d = 0; d < 2; d++) { var t3 = freeTile(area); World.animals.push({ kind: 'cat', x: t3.x * TS + 8, y: t3.y * TS + 13, t: rnd(0, 3), dir: 1, vx: 0 }); }
      }
    }
    var kidsOut = hour >= 8 && hour < 18 && !OD.Weather.is('sandstorm') && !OD.Weather.rainy();
    World.kids.forEach(function (k, i) {
      k.on = kidsOut;
      if (!kidsOut) return;
      k.t -= dt;
      if (k.t <= 0 || (Math.abs(k.x - k.tx) < 1 && Math.abs(k.y - k.ty) < 1)) {
        var other = World.kids[1 - i];
        var t = i === 0 ? freeTile(area) : { x: Math.floor(other.x / TS), y: Math.floor(other.y / TS) };
        k.tx = t.x * TS + 8; k.ty = t.y * TS + 13; k.t = rnd(2, 4);
      }
      var dx = k.tx - k.x, dy = k.ty - k.y, dd = Math.sqrt(dx * dx + dy * dy) || 1, sp = 3.2 * TS * dt;
      if (dd > 1) { k.x += dx / dd * Math.min(sp, dd); k.y += dy / dd * Math.min(sp, dd); k.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); k.walk = (k.walk || 0) + dt; }
      if (Math.random() < dt * 0.06) World.bubble(OD.SOUQ_CALLS.kid[Math.floor(Math.random() * 4)], k, 2);
    });
    World.animals.forEach(function (a) {
      a.t -= dt;
      if (a.t <= 0) { a.t = rnd(1.5, 4); a.vx = Math.random() < 0.4 ? 0 : rnd(-1, 1) * (a.kind === 'cat' ? 10 : 7); a.vy = rnd(-1, 1) * 4; if (a.vx) a.dir = a.vx > 0 ? 1 : -1; }
      var nx = a.x + a.vx * dt, ny = a.y + (a.vy || 0) * dt;
      if (!area.solid(Math.floor(nx / TS), Math.floor((ny - 3) / TS)) && nx > 20 && nx < 300 && ny > 40 && ny < 225) { a.x = nx; a.y = ny; } else a.vx = -a.vx;
    });
  }
  World.animalAt = function (x, y) {
    var hit = null;
    World.animals.forEach(function (a) { if (!hit && Math.floor(a.x / TS) === x && Math.floor((a.y - 3) / TS) === y) hit = a; });
    return hit;
  };
  World.goatAt = function (s, area, x, y) { var g = W(s).goat; return !!(g && g.area === area && g.x === x && g.y === y); };
  World.findGoat = function (s) {
    var w = W(s);
    if (!w.goat) return false;
    w.goat = null; w.records.goats++;
    s.coins += 40;
    World.addPts(s, 'moza', 30);
    if (OD.Game.state === s) { OD.UI.toast('goatFound', { n: 40 }, 'good'); OD.Audio.play('celebrate'); }
    return true;
  };

  /* ---------------- greetings and souq calls (speech bubbles) ---------------- */
  function updateTalk(dt, game, hour) {
    var s = game.state, pl = game.player, area = OD.Map.id;
    if (!pl || game.cutscene) return;
    ALL.forEach(function (id) {
      var p = World.people[id], f = W(s).friends[id];
      if (!p || !p.visible || p.area !== area) return;
      var dx = p.x - pl.x, dy = p.y - pl.y;
      var gd = f ? f.greetDay : p.greetDay;
      if (dx * dx + dy * dy < 26 * 26 && gd !== s.day) {
        if (f) f.greetDay = s.day; else p.greetDay = s.day;
        var part = hour < 11 ? 'morning' : (hour < 17 ? 'day' : (hour < 21 ? 'evening' : 'night'));
        World.bubble(OD.GREETINGS[part].replace('{name}', s.farmerName || 'friend'), p, 3.2);
      }
    });
    if (area === 'village' && hour >= 8 && hour < 18 && !OD.Weather.is('sandstorm')) {
      World.callT -= dt;
      if (World.callT <= 0) {
        World.callT = rnd(5, 9);
        var sellers = ['hessa', 'ummkhalid', 'rashid', 'merchant', 'saeed'].filter(function (id) { var p = World.people[id]; return p && p.area === 'village' && p.act === 'work' && (p.visible || id === 'saeed'); });
        if (sellers.length) {
          var who = sellers[Math.floor(Math.random() * sellers.length)], lines = OD.SOUQ_CALLS[who];
          var anchor = who === 'saeed' ? { x: 11 * TS + 8, y: 2 * TS + 6 } : World.people[who];
          World.bubble(lines[Math.floor(Math.random() * lines.length)], anchor, 3.4);
          World.lastCall = who;
        }
      }
    }
  }
  World.bubble = function (text, anchor, secs) {
    var box = document.getElementById('bubbles');
    if (!box) return null;
    while (World.bubbles.length >= 3) { var old = World.bubbles.shift(); if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }
    var el = document.createElement('div');
    el.className = 'bubble'; el.textContent = text;
    box.appendChild(el);
    var b = { el: el, anchor: anchor, until: (OD.Game.time || 0) + (secs || 3) };
    World.bubbles.push(b);
    World.lastBubble = text;
    World.syncBubbles();
    return b;
  };
  World.clearBubbles = function () { World.bubbles.forEach(function (b) { if (b.el.parentNode) b.el.parentNode.removeChild(b.el); }); World.bubbles = []; };
  World.syncBubbles = function () {
    var t = OD.Game.time || 0, hide = OD.UI.isOpen() || OD.Game.mode !== 'play';
    World.bubbles = World.bubbles.filter(function (b) {
      if (t > b.until) { if (b.el.parentNode) b.el.parentNode.removeChild(b.el); return false; }
      var cam = OD.Render.cam || { x: 0, y: 0 }, up = OD.Sprites && OD.Sprites.ready ? 27 : 22;     // v1.7 the camera; v1.9.6: just above a 24 px tall head
      var Zb = OD.Render.Z ? OD.Render.Z() : 1;                                                  // v1.7.2: the closer camera
      b.el.style.left = Math.round((b.anchor.x - cam.x) * 3 * Zb) + 'px';
      b.el.style.top = Math.round((b.anchor.y - up - cam.y) * 3 * Zb) + 'px';
      b.el.style.visibility = hide ? 'hidden' : 'visible';
      b.px = (b.anchor.x - cam.x) * 3 * Zb; b.py = (b.anchor.y - up - cam.y) * 3 * Zb;
      return true;
    });
    // v3.5: two people talking side by side: the bubble of the one further back moves up, so both can be read
    if (!hide && World.bubbles.length > 1) {
      var done = [];
      World.bubbles.slice().sort(function (a, b) { return b.py - a.py; }).forEach(function (b) {
        if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
        for (var k = 0, hit = true; hit && k < 4; k++) {
          hit = false;
          done.forEach(function (o) { if (Math.abs(b.px - o.px) < (b.w + o.w) / 2 && Math.abs(b.py - o.py) < Math.max(b.h, o.h) + 6) { b.py = o.py - Math.max(b.h, o.h) - 8; hit = true; } });
        }
        b.el.style.top = Math.round(b.py) + 'px'; done.push(b);
      });
    }
  };

  /* ---------------- a new day: the merchant, surprises, the goat ---------------- */
  World.newDay = function (s) {
    var w = W(s);
    w.event = null;
    if (s.day >= w.nextEventDay) {
      var ids = Object.keys(OD.EVENTS).filter(function (k) { return k !== w.lastEvent; });
      var id = ids[Math.floor(Math.random() * ids.length)];
      World.startEvent(s, id);
      w.nextEventDay = s.day + OD.EVENT_GAP[0] + (Math.random() < 0.5 ? 0 : OD.EVENT_GAP[1] - OD.EVENT_GAP[0]);
    }
    if (w.merchantDay !== s.day && Math.random() < OD.MERCHANT.chance) w.merchantDay = s.day;
    World.people = {};
  };
  World.startEvent = function (s, id) {
    var w = W(s);
    w.event = { id: id, day: s.day }; w.lastEvent = id;
    if (id === 'caravan') w.merchantDay = s.day;
    if (id === 'goat') { var areas = ['path', 'farm', 'village']; var a = areas[Math.floor(Math.random() * areas.length)], t = freeTile(OD.Areas[a]); w.goat = { area: a, x: t.x, y: t.y }; }
    if (id === 'wedding') w.records.weddings++;
    World.people = {};
  };
  World.news = function (s) { var e = World.todayEvent(s); return e ? OD.EVENTS[e].news : ''; };
  /* Uncle Saeed announces the surprise (and the merchant) in his morning words */
  var hint0 = OD.Oasis.morningHint;
  OD.Oasis.morningHint = function (s) {
    var extra = '';
    if (s && s.world) {
      extra = World.news(s);
      if (!extra && s.world.merchantDay === s.day) extra = OD.t('merchantHere');
      var PT = OD.Pastimes;
      if (!extra && OD.weekday(s.day) === OD.RACE.day && (!PT || PT.unlocked('race', s))) extra = 'It is Friday — the camel race starts at the race board in the village at 15:00!';
      if (!extra && PT && OD.LUQ && OD.weekday(s.day) === OD.LUQ.day && PT.unlocked('luqaimat', s)) extra = 'It is Thursday — Hessa needs a helper at the frying stand today.';
    }
    return (extra ? extra + ' ' : '') + hint0(s);
  };
  /* the wedding feast: once, in the evening at the majlis */
  World.feast = function (s) {
    var w = W(s);
    if (World.todayEvent(s) !== 'wedding' || w.feastDay === s.day || s.minute < 18 * 60) return false;
    w.feastDay = s.day;
    s.energy = Math.min(OD.Game.energyMax(s), s.energy + 30);
    OD.FRIENDS.forEach(function (id) { World.addPts(s, id, 10); });
    return true;
  };

  /* ---------------- buried treasures ---------------- */
  World.allTreasures = function () { var out = []; OD.TREASURES.sets.forEach(function (set) { set.items.forEach(function (it) { out.push({ set: set, item: it }); }); }); return out; };
  World.dig = function (s, tg, force) {
    var w = W(s);
    if (!force && Math.random() >= OD.TREASURES.chance) return null;
    var left = World.allTreasures().filter(function (x) { return !w.collection[x.item.id] && x.item.id !== 'map'; });
    if (!left.length) return null;
    var pick = left[Math.floor(Math.random() * left.length)];
    return World.addRelic(s, pick.item.id, tg);
  };
  World.addRelic = function (s, id, tg) {
    var w = W(s), hit = World.allTreasures().filter(function (x) { return x.item.id === id; })[0];
    if (!hit || w.collection[id]) return null;
    w.collection[id] = s.day; w.records.treasures++;
    if (OD.Game.state === s) {
      OD.UI.toast('treasureFound', { item: hit.item.name }, 'good'); OD.Audio.play('chime');
      if (tg) OD.Game.burst(tg, ['#fff6c0', '#f2c04a', '#ffffff'], 10, -1.5);
    }
    if (hit.set.items.every(function (it) { return w.collection[it.id]; })) {
      s.coins += hit.set.reward;
      if (OD.Game.state === s) OD.UI.toast('setDone', { set: hit.set.name, n: hit.set.reward }, 'good');
    }
    return hit.item;
  };

  /* ---------------- three small ideas for today (all optional) ---------------- */
  World.ideas = function (s) {
    var w = W(s), out = [], hour = s.minute / 60, ev = World.todayEvent(s);
    if (ev) out.push(OD.EVENTS[ev].name + ': ' + OD.EVENTS[ev].news.split('!')[0] + '!');
    var friend = OD.FRIENDS.filter(function (id) { return w.friends[id].talkDay !== s.day && (id !== 'rashid' || OD.Oasis.rashidHere(s)) && (id !== 'khalfan' || s.journey.unlocked.falaj); })
      .sort(function (a, b) { return w.friends[a].pts - w.friends[b].pts; })[0];
    if (friend) out.push('Say hello to ' + OD.PEOPLE[friend].name + ' (♥ ' + World.hearts(s, friend) + '/5).');
    var PT = OD.Pastimes, open = function (id) { return PT && PT.unlocked(id, s) && !PT.paidToday(id, s); };
    if (open('race') && OD.weekday(s.day) === OD.RACE.day) out.push('Race day! The camel race starts at the race board in the village at 15:00.');
    if (open('luqaimat') && OD.weekday(s.day) === OD.LUQ.day) out.push('Thursday: fry luqaimat and pour gahwa at the frying stand in the souq.');
    if (w.merchantDay === s.day && ev !== 'caravan') out.push('Bader the travelling merchant is in the village today.');
    if (open('treasures') && PT.Treasure.left(s).length) out.push('Dig for an old treasure where your map shows (the shovel is in your item bar).');
    if (w.recipes.luqaimat && OD.Activities && OD.Activities.canCook(s, 'luqaimat')) out.push('Cook luqaimat in your tent — you have everything you need.');
    if (open('falconry') && hour < 18) out.push('Train Sahm the falcon at the desert edge on the Oasis Path.');
    if (open('haggle')) out.push('Sell a full basket at the souq and try to haggle.');
    if (open('riddles')) out.push('Visit the majlis after sunset for Grandmother Shamsa\'s riddle.');
    out.push('Hoe new soil — old coins and shells hide in the ground.');
    if (w.starNight !== s.day) out.push('Look at the stars from your tent tonight.');
    if (PT) { var next = OD.PASTIMES.filter(function (p) { return !PT.unlocked(p.id, s) && !p.needsMap; })[0]; if (next) out.push('Something new is coming to the oasis on day ' + next.unlockDay + '…'); }
    out.push('Sit with your neighbours in the majlis after sunset.');
    return out.slice(0, 3);
  };

  /* ---------------- drawing ---------------- */
  function farmerPose(hour) { return hour < 9 ? 'hoe' : (hour < 11.5 ? 'water' : (hour >= 15 ? 'reach' : 'hoe')); }
  World.farmerPose = farmerPose;
  /* on the ground, under everyone: the majlis, the fish mat, the merchant's mat, the neighbours' fields */
  World.drawFloor = function (ctx, area, t) {
    var s = OD.Game.state, A = OD.Art;
    if (!s || !s.world) return;
    Object.keys(OD.NEIGHBOUR_FIELDS).forEach(function (id) {
      var nf = OD.NEIGHBOUR_FIELDS[id];
      if (nf.area !== area.id) return;
      nf.tiles.forEach(function (tl, i) {
        A.soil(ctx, tl[0], tl[1], (s.minute / 60) >= 9.5);
        var st = (s.day + i + (id === 'moza' ? 1 : 0)) % 4;
        A.crop(ctx, nf.crops[i], st, tl[0] * TS, tl[1] * TS, t);
      });
    });
    if (area.id === 'village' && A.majlis) {
      var m = OD.VILLAGE_SPOTS.majlis;
      A.majlis(ctx, m.x * TS, m.y * TS, m.w, m.h, t, World.todayEvent(s) === 'wedding');
      A.fishMat(ctx, OD.VILLAGE_SPOTS.fishMat.x * TS, OD.VILLAGE_SPOTS.fishMat.y * TS);
      if (World.present(s, 'merchant')) A.merchantCart(ctx, OD.VILLAGE_SPOTS.merchantCart.x * TS, OD.VILLAGE_SPOTS.merchantCart.y * TS, t);
      A.raceBoard(ctx, OD.VILLAGE_SPOTS.raceBoard.x * TS, OD.VILLAGE_SPOTS.raceBoard.y * TS, OD.weekday(s.day) === OD.RACE.day);
    }
  };
  World.sprites = function (ctx, area, t, push) {
    var s = OD.Game.state, A = OD.Art;
    if (!s || !s.world) return;
    var hour = s.minute / 60;
    ALL.forEach(function (id) {
      var p = World.people[id];
      if (!p || !p.visible || p.area !== area.id) return;
      push(p.y, function () {
        var frame = p.moving ? Math.floor(p.walkT * 10) % 6 : -1, pose = null, actT;     // 6 walk frames (v1.6)
        if (!p.moving && p.act === 'field') { pose = farmerPose(hour); actT = 0.5 + 0.5 * Math.sin(t * (pose === 'hoe' ? 3 : 1.5)); if (pose === 'hoe') actT = (t * 0.9) % 1; }
        if (!p.moving && (p.act === 'majlis' || p.act === 'rest')) pose = 'sit';          // v3.0 rest in the shade
        A.human(ctx, p.x, p.y, id, p.facing, frame, pose, t, actT);
        if (!p.moving && p.act === 'eat' && A.meal) A.meal(ctx, p.x + 5, p.y - 2, t);
        if (id === 'khalid' && p.act === 'falcon' && A.falcon) A.falcon(ctx, p.x + 5, p.y - 12, t, !p.moving);
      });
    });
    World.kids.forEach(function (k) { if (k.on) push(k.y, function () { A.human(ctx, k.x, k.y, k.who, k.facing || 'down', Math.floor((k.walk || 0) * 12) % 6, null, t); }); });
    World.animals.forEach(function (a) { push(a.y, function () { if (a.kind === 'chicken') A.chicken(ctx, a.x, a.y, a.dir, t, a.vx !== 0); else A.cat(ctx, a.x, a.y, a.dir, t, a.vx !== 0); }); });
    var g = W(s).goat;
    if (g && g.area === area.id) push(g.y * TS + 13, function () { A.goat(ctx, g.x * TS + 8, g.y * TS + 13, t); });
  };
  /* things that glow during a wedding */
  World.extraLights = function (area, s) {
    if (!s || !s.world || area.id !== 'village' || World.todayEvent(s) !== 'wedding') return [];
    var m = OD.VILLAGE_SPOTS.majlis, out = [];
    for (var i = 0; i <= m.w; i++) out.push({ x: (m.x + i) * TS, y: (m.y - 1) * TS + 4, r: 14, k: 0.8 });
    return out;
  };
})(window.OD);
