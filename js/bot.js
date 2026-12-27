/* Oasis Days — v1.9.2 autoplay, v1.9.3 "Watch & Learn": the demo plays the game by itself.
 *
 * It plays with exactly the same rules as you: it only holds the arrow keys (with a path
 * around solid tiles), turns, chooses items in the item bar, presses Use, and clicks the same
 * buttons in the same windows (the souq stall, the storehouse, the camel, the tent, Uncle
 * Saeed's house). Same energy, clock, prices, limits — no shortcuts.
 *
 * Its day (think()): water every crop first; the camel (feed, trough, pet); weeds and sand;
 * harvest; plant in-season seeds on free plots (regrowing crops while money is low, then the
 * best coins per day it can afford, always 4-6 alfalfa); dig a new plot when it has more
 * seeds than plots; once a day the souq (read the orders, deliver orders, take orders it can
 * fill, sell, buy seeds and feed); a visit to Uncle Saeed ("Restoration first" also brings
 * coins and crops); rest under the ghaf when tired; sleep before midnight.
 * The six lessons (data-bot.js OD.BOT_LESSONS) are ticked as the demo shows them; Bot.goLesson
 * jumps to one (it only changes which normal step comes next).
 * Texts and numbers: data-bot.js. Panel and cards: ui-bot.js. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, C = OD.CONFIG, B = OD.BOT, Inv = OD.Inv;
  function G() { return OD.Game; }
  function S() { return OD.Game.state; }
  function key(x, y) { return x + ',' + y; }
  var STYLE_KEY = B.styleKey, SLOT = B.slot;

  var Bot = OD.Bot = {
    active: false, paused: false, stepping: false, asking: false, speed: 1, mode: null, ownSlot: null,
    job: null, queue: [], skip: {}, say: null, day: null, last: null, history: [], card: null, cardT: 0,
    learned: {}, focus: null, note: null, intro: false,
    style: (function () { try { var v = localStorage.getItem(STYLE_KEY); return B.styles[v] ? v : 'careful'; } catch (e) { return 'careful'; } })(),
    stats: { jobs: 0, failed: 0, plantedOff: 0, minCoins: Infinity, actions: 0, clicks: 0, longest: 0 }
  };
  Bot.setStyle = function (id) { if (!B.styles[id]) return; Bot.style = id; try { localStorage.setItem(STYLE_KEY, id); } catch (e) { /* ignore */ } };
  function st() { return B.styles[Bot.style] || B.styles.careful; }
  function txt(k, v) { return String(k).replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] !== undefined ? v[n] : m; }); }
  function cropName(c, n) { var d = OD.CROPS[c]; return d ? (n === 1 ? d.name : d.plural).toLowerCase() : c; }

  /* ================= the slot: the demo farm never touches your saves ================= */
  var key0 = OD.Save.key;
  OD.Save.key = function (n) { return n === SLOT ? G().saveKey + B.slotKey : key0.apply(this, arguments); };
  var write0 = OD.Save.write;
  OD.Save.write = function () {
    var g = G(), lk = OD.Save.lastKey(), last = OD.Save.get(lk);
    var ok = write0.apply(this, arguments);
    if (g.slot === SLOT) { if (last === null) OD.Save.remove(lk); else OD.Save.set(lk, last); }   // "Continue" stays on your own farm
    return ok;
  };

  /* ================= starting and stopping ================= */
  function prepare(s) { s.storySeen = true; s.camelNamed = true; s.tipsOff = true; return s; }
  /* from the title: a copy of your latest farm (or a new farm when you have none) */
  Bot.watchFromTitle = function () {
    var SV = OD.Save, latest = SV.latest ? SV.latest() : null, n = latest && !latest.broken ? latest.slot : null, d = null;
    if (n) { try { d = JSON.parse(SV.get(SV.key(n))); } catch (e) { d = null; } }
    var s = d ? G().fromSaveData(JSON.parse(JSON.stringify(d))) : null;
    G().start(s ? prepare(s) : null);
    prepare(G().state);
    G().slot = SLOT; OD.UI.close();
    Bot.begin('copy', n);
    SV.write(SLOT);
  };
  /* from the Menu: 'copy' plays a copy of this farm (the demo farm); 'own' plays this farm itself */
  Bot.letPlay = function (mode) {
    var g = G(), SV = OD.Save;
    if (mode === 'own') { OD.UI.close(); Bot.begin('own', g.slot); return; }
    var own = g.slot === SLOT ? Bot.ownSlot : g.slot;
    if (g.slot !== SLOT) SV.write('before-demo');               // your farm is saved as it is now
    var d = JSON.parse(JSON.stringify(SV.data()));
    var s = g.fromSaveData(d);
    g.start(prepare(s)); g.slot = SLOT; OD.UI.close();
    Bot.begin('copy', own);
    SV.write(SLOT);
  };
  Bot.begin = function (mode, ownSlot) {
    var s = S();
    Bot.active = true; Bot.paused = false; Bot.stepping = false; Bot.asking = false; Bot.mode = mode; Bot.ownSlot = ownSlot;
    Bot.job = null; Bot.queue = []; Bot.skip = {}; Bot.card = null; Bot.history = [];
    Bot.learned = {}; Bot.focus = null; Bot.note = null;
    Bot.stats = { jobs: 0, failed: 0, plantedOff: 0, minCoins: s.coins, actions: 0, clicks: 0, longest: 0 };
    newDay(s);
    Bot.say = sayLine('think');
    OD.Input.clear();
    if (OD.UI.botPanel) OD.UI.botPanel(true);
    // the first time ever: a short intro card ("This farm plays by itself so you can learn…")
    var seen = true; try { seen = !!localStorage.getItem(B.introKey); localStorage.setItem(B.introKey, '1'); } catch (e) { seen = true; }
    Bot.intro = seen ? false : 'pending';           // shown as soon as the game's own first windows are read
  };
  Bot.stop = function () {
    release(); Bot.active = false; Bot.job = null; Bot.queue = []; Bot.asking = false; Bot.intro = false; Bot.focus = null;
    if (OD.UI.botPanel) OD.UI.botPanel(false);
  };
  /* take over: you play on from where the demo stopped (the demo farm, or your farm in "Play my farm") */
  Bot.takeOver = function () {
    var wasCopy = Bot.mode === 'copy';
    Bot.stop();
    if (OD.UI.isOpen() && OD.UI.modal !== 'title') OD.UI.close();
    OD.UI.toast('plain', { t: wasCopy ? 'You play on the demo farm now. Menu > Main menu takes you back to your own farm.' : 'Your farm — you play on from here.' }, 'good');
  };
  /* back to your own farm (the demo farm stays saved) */
  Bot.backToMine = function () {
    var g = G(), own = Bot.ownSlot, wasCopy = Bot.mode === 'copy';
    Bot.stop();
    if (!wasCopy) { if (OD.UI.isOpen()) OD.UI.close(); return; }
    var s = own ? g.loadSaved(own) : null;
    if (s) { g.slot = own; g.start(s); OD.UI.close(); OD.UI.toast('plain', { t: 'Back on your own farm.' }, 'good'); }
    else OD.UI.openTitle();
  };

  /* ================= every frame (before the game's own update) ================= */
  var update0 = G().update;
  G().update = function (dt) {
    var n = Bot.active && !Bot.paused && !Bot.asking ? Bot.speed : 1;
    for (var i = 0; i < n; i++) { Bot.tick(dt); update0.call(this, dt); }
  };
  Bot.tick = function (dt) {
    var g = G(), s = g.state;
    if (!Bot.active || !s || g.mode !== 'play') return;
    Bot.stats.minCoins = Math.min(Bot.stats.minCoins, s.coins);
    if (Bot.paused || Bot.asking) { release(); return; }
    if (Bot.day && Bot.day.n !== s.day) { finishDayCard(s); newDay(s); }
    if (Bot.intro) {                                 // the intro card (the first time only) is read before anything else
      release();
      if (Bot.intro === 'pending') {
        if (OD.UI.isOpen()) { if (OD.UI.modal !== 'demoday') foreignWindow(); return; }
        if (!OD.UI.fading && !g.cutscene && OD.UI.openDemoIntro) { OD.UI.openDemoIntro(); Bot.intro = 'open'; }
        return;
      }
      if (OD.UI.modal !== 'demointro') Bot.intro = 'pending';   // another window came first: it is read, then the intro shows again
      return;
    }
    if (Bot.card) { Bot.cardT += dt; if (OD.UI.modal !== 'demoday' || Bot.cardT > B.cardSeconds) { if (OD.UI.modal === 'demoday') OD.UI.close(); Bot.card = null; } return; }
    if (OD.UI.fading || g.cutscene) { release(); return; }
    var j = Bot.job;
    if (OD.UI.isOpen() && !(j && (j.phase === 'after' || j.phase === 'ui'))) { foreignWindow(); return; }
    if (!j) {
      j = Bot.job = think();
      if (!j) { release(); return; }
      j.phase = j.phaseStart || 'route'; j.t = 0; j.stuck = 0; j.tries = j.tries || 0; Bot.stats.jobs++;
      Bot.say = sayLine(j.say[0], j.say[1]);
      Bot.history.unshift(Bot.say); Bot.history.length = Math.min(Bot.history.length, 6);
    }
    j.t += dt; Bot.stats.longest = Math.max(Bot.stats.longest, j.t);
    if (j.t > (j.maxT || 90)) { fail(j, 'too long'); return; }
    runJob(j, dt);
  };
  /* windows the demo did not open itself: read them and go on, like you would */
  function foreignWindow() {
    var U = OD.UI, m = U.modal;
    release();
    if (m === 'scene') U.sceneNext(); else if (m === 'talk') U.talkOk(); else if (m === 'demoday' || m === 'demointro') { /* its own cards */ } else U.close();
  }
  function sayLine(k, v) {
    var L = OD.BOT_SAYS[k] || OD.BOT_SAYS.think, s = S();
    v = Object.assign({ camel: s ? s.camel.name : 'the camel' }, v || {});
    return { what: txt(L[0], v), why: txt(L[1], v) };
  }

  /* ================= moving: paths around solid tiles, holding the arrow keys ================= */
  var DIRS = ['up', 'down', 'left', 'right'], VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function release() { var H = OD.Input.held; for (var k in H) if (H[k]) OD.Input.setHeld(k, false); }
  function hold(dir) { DIRS.forEach(function (d) { if (d !== dir && OD.Input.held[d]) OD.Input.setHeld(d, false); }); if (!OD.Input.held[dir]) OD.Input.setHeld(dir, true); }
  function passable(area, x, y, exitOk) {
    if (!area.inside(x, y)) return false;
    var t = area.get(x, y);
    if (t === OD.MapT.EXIT) return !!exitOk && !area.solid(x, y);
    return !area.solid(x, y);
  }
  /* breadth-first search from the farmer's tile to the nearest goal tile */
  function bfs(area, from, isGoal, exitOk) {
    var W = area.w, prev = {}, q = [from], seen = {}; seen[key(from.x, from.y)] = true;
    while (q.length) {
      var c = q.shift();
      if (isGoal(c.x, c.y)) { var path = [c]; while (prev[key(c.x, c.y)]) { c = prev[key(c.x, c.y)]; path.unshift(c); } return path; }
      for (var i = 0; i < 4; i++) {
        var v = VEC[DIRS[i]], nx = c.x + v[0], ny = c.y + v[1], k = key(nx, ny);
        if (seen[k] || !passable(area, nx, ny, exitOk && isGoal(nx, ny))) continue;
        seen[k] = true; prev[k] = c; q.push({ x: nx, y: ny });
      }
      if (q.length > W * area.h * 4) break;
    }
    return null;
  }
  Bot.bfs = bfs;
  /* walk along j.path; true when the last tile is reached */
  function walk(j, dt) {
    var P = G().player;
    if (!j.path.length) return true;
    var n = j.path[0], tx = n.x * TS + 8, ty = n.y * TS + 12, dx = tx - P.x, dy = ty - P.y;
    if (Math.abs(dx) <= 1.5 && Math.abs(dy) <= 1.5) { j.path.shift(); j.still = 0; return !j.path.length; }
    hold(Math.abs(dy) > 1.5 ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left'));
    if (j.lx === P.x && j.ly === P.y) j.still = (j.still || 0) + dt; else j.still = 0;
    j.lx = P.x; j.ly = P.y;
    if (j.still > 1.2) { j.still = 0; j.stuck++; release(); j.phase = j.area && S().area !== j.area ? 'route' : 'plan'; if (j.stuck > 3) fail(j, 'stuck'); }
    return false;
  }
  function here() { return G().player.tile(); }

  /* ================= running a job ================= */
  function runJob(j, dt) {
    var s = S(), g = G(), P = g.player;
    if (j.phase === 'route') {
      if (!j.area || s.area === j.area) { if (j.arrive) { finish(j); return; } j.phase = j.noWalk ? 'select' : 'plan'; return; }
      var side = OD.Camel.way(s.area, j.area).side, ex = OD.Map.exits[side];
      if (!ex || OD.Map.exitLocked(side)) { fail(j, 'no road'); return; }
      if (!j.path || j.pathArea !== s.area) { j.path = bfs(OD.Map, here(), function (x, y) { return x === ex.x && y === ex.y; }, true); j.pathArea = s.area; if (!j.path) { fail(j, 'no way out'); return; } }
      if (walk(j, dt)) { hold(side === 'east' ? 'right' : side === 'west' ? 'left' : side === 'north' ? 'up' : 'down'); }
      return;
    }
    if (j.phase === 'plan') {
      var tgt = j.target();
      if (!tgt) { fail(j, 'gone'); return; }
      j.tx = tgt.x; j.ty = tgt.y;
      var stands = {};
      DIRS.forEach(function (d) { var v = VEC[d], sx = tgt.x - v[0], sy = tgt.y - v[1]; if (passable(OD.Map, sx, sy, false)) stands[key(sx, sy)] = d; });
      var path = bfs(OD.Map, here(), function (x, y) { return stands[key(x, y)] !== undefined; }, false);
      if (!path) { fail(j, 'cannot reach'); return; }
      var end = path[path.length - 1]; j.face = stands[key(end.x, end.y)]; j.path = path; j.phase = 'walk';
      return;
    }
    if (j.phase === 'walk') { if (walk(j, dt)) { release(); j.phase = 'face'; } return; }
    if (j.phase === 'face') { P.facing = j.face; j.phase = 'select'; return; }
    if (j.phase === 'select') {
      if (j.item) {
        var idx = OD.CROPS[j.item] ? OD.SEED_SLOT : OD.slotIndex(j.item);
        if (s.selected !== idx || (OD.CROPS[j.item] && s.seedType !== j.item)) { if (OD.CROPS[j.item]) OD.chooseSeed(j.item); OD.Input.push('slot' + idx); return; }
      }
      j.phase = 'act'; return;
    }
    if (j.phase === 'act') {
      if (j.check && !j.check()) { finish(j); return; }                    // already done (rain, the camel moved…)
      j.before = j.snap ? j.snap() : null;
      OD.Input.push('action'); Bot.stats.actions++; j.phase = 'after'; return;
    }
    if (j.phase === 'after') {
      if (OD.Input.actions.length) return;                                  // the game has not used the key yet
      if (j.ui) { j.phase = 'ui'; j.step = 0; j.uiWait = 0; return; }
      if (j.verify && !j.verify(j.before)) { j.tries++; if (j.tries > 3) fail(j, 'did not work'); else j.phase = 'plan'; return; }
      finish(j); return;
    }
    if (j.phase === 'ui') {
      j.uiWait += dt; if (j.uiWait < (j.uiDelay || 0.25)) return;            // one click at a time, so you can follow
      j.uiWait = 0;
      var r = j.ui(j);
      if (r === 'done') { if (OD.UI.isOpen() && OD.UI.modal !== 'demoday') OD.UI.close(); finish(j); }
      else if (r === 'fail') { if (OD.UI.isOpen()) OD.UI.close(); fail(j, 'window'); }
      return;
    }
    if (j.phase === 'wait') { release(); if (s.minute >= j.until) finish(j); }
  }
  function finish(j) {
    release(); if (j.done) j.done(j);
    var ln = lessonOf(j.type); if (j.type === 'storeTake' || (j.type === 'souq' && !j.sawStall)) ln = 0;   // the souq lesson is seen at the stall
    Bot.learn(ln); Bot.job = null;
  }
  function fail(j, why) {
    release(); Bot.stats.failed++; Bot.skip[j.key || j.type] = S().day; Bot.job = null;
    if (j.type === 'souq') Bot.day.souqDone = true;
    Bot.say = { what: 'Skip: ' + (OD.BOT_SAYS[j.type] ? sayLine(j.type, j.say[1]).what : j.type), why: 'Not possible right now (' + why + '); the demo tries again later.' };
  }

  /* ================= the six lessons ================= */
  function lessonOf(type) { var L = OD.BOT_LESSONS; for (var i = 0; i < L.length; i++) if (L[i].jobs.indexOf(type) >= 0) return L[i].n; return 0; }
  Bot.lessonOf = lessonOf;
  /* a lesson was shown: tick it on the progress row */
  Bot.learn = function (n) {
    if (!n || Bot.learned[n] || !Bot.active) return;
    Bot.learned[n] = true;
    var L = OD.BOT_LESSONS[n - 1];
    if (OD.UI.toast) OD.UI.toast('plain', { t: 'Lesson ' + n + ' seen: ' + L.name }, 'good');
  };
  /* the lesson on screen now: the current step's lesson, or else the first one not seen yet */
  Bot.lessonNow = function () {
    var j = Bot.job;
    if (j && j.lessonNow) return j.lessonNow;
    var n = j ? lessonOf(j.type) : 0;
    if (n) return n;
    if (Bot.focus) return Bot.focus;
    for (var i = 1; i <= OD.BOT_LESSONS.length; i++) if (!Bot.learned[i]) return i;
    return 0;
  };
  /* jump to a lesson (the numbers on the panel): its step comes next when it can be shown now */
  Bot.goLesson = function (n) {
    var L = OD.BOT_LESSONS[n - 1];
    if (!Bot.active || !L) return false;
    var j = Bot.job;
    if (j && j.phase === 'ui' && OD.UI.isOpen() && OD.UI.modal !== 'demoday') OD.UI.close();   // leaves a window the way you would
    release(); Bot.job = null; Bot.queue = []; Bot.note = null;
    Bot.focus = n;
    Bot.say = { what: 'Lesson ' + n + ': ' + L.name, why: L.intro };
    return true;
  };
  function noteLesson(n, extra) {
    var s = S();
    Bot.note = { n: n, text: txt(OD.BOT_LESSON_NOTES[extra || n], { camel: s.camel.name }), at: Date.now() };
    return null;
  }
  /* the first step of a lesson, if it can be shown now (only normal steps, in a different order) */
  function focusJob(s) {
    var n = Bot.focus, h = s.minute / 60, en = s.energy, day = s.day, c = s.camel;
    Bot.focus = null;
    if (n === 1) {
      var dry = farmPlots(needsWater);
      if (dry.length) { if (en < E('water')) return noteLesson(n, 'tired'); if (s.water <= 0) return jobRefill(); var w = nearest(dry); if (w) return waterJob(w); }
      var free = farmPlots(function (p) { return !p.crop && !p.sand && !p.weed; }), pick = Bot.pickSeed(s);
      if (free.length && pick) { if (en < E('plant') + 1) return noteLesson(n, 'tired'); var fp = nearest(free); if (fp) return plantJob(fp, pick); }
      return noteLesson(n);
    }
    if (n === 2) {
      var rp = nearest(farmPlots(function (p) { return p.crop && !p.sand && OD.cropRipe(p.crop); }));
      if (!rp) return noteLesson(n);
      return en >= E('harvest') ? harvestJob(rp) : noteLesson(n, 'tired');
    }
    if (n === 3) {
      if (c.fedDay !== day && OD.Camel.feedSource(s)) return jobFeed();
      if (s.trough < C.troughCapacity) return s.water <= 0 ? jobRefill() : jobTrough();
      if (c.petDay !== day && c.area === 'farm' && !c.riding) return jobPet();
      return noteLesson(n);
    }
    if (n === 4 || n === 5) {
      if (h < B.souqFrom || h >= B.souqUntil) return noteLesson(n);
      buildSouqTrip(s, n); return Bot.queue.shift();
    }
    if (n === 6) {
      if (h < B.souqFrom || h >= B.sleepAt - 1) return noteLesson(n);
      Bot.queue = []; pushHouse(s, true); Bot.queue.push(job('home', { area: 'farm', arrive: true })); return Bot.queue.shift();
    }
    return null;
  }
  function skipped(k) { return Bot.skip[k] === S().day; }
  function click(sel) { var b = document.querySelector('#modal-box ' + sel); if (b && !b.disabled) { b.click(); Bot.stats.clicks++; return true; } return false; }

  /* ================= what to do next ================= */
  function farmPlots(pred) { var s = S(), out = []; Object.keys(s.plots).forEach(function (k) { var p = s.plots[k], xy = k.split(','); if (pred(p)) out.push({ x: +xy[0], y: +xy[1], p: p }); }); return out; }
  function nearest(list) {
    var s = S(), t = s.area === 'farm' ? here() : OD.Areas.farm.spawn;
    list.sort(function (a, b) { return Math.abs(a.x - t.x) + Math.abs(a.y - t.y) - Math.abs(b.x - t.x) - Math.abs(b.y - t.y); });
    for (var i = 0; i < list.length; i++) if (!skipped('t' + key(list[i].x, list[i].y))) return list[i];
    return null;
  }
  function E(k) { return C.energyCost[k] || 1; }
  function hot() { return OD.Weather.is('hot'); }
  function needsWater(p) { return p.crop && !p.sand && (!p.wet || (hot() && !p.wet2 && S().minute >= 12 * 60)); }
  function job(type, o) { o.type = type; o.key = o.key || type; o.say = o.say || [type, {}]; return o; }
  function plotJob(type, t, item, say, check, verify) {
    return job(type, { key: 't' + key(t.x, t.y), area: 'farm', item: item, say: say, target: function () { return { x: t.x, y: t.y }; }, check: check, verify: verify });
  }
  function waterJob(w) {
    var s = S(), t = w.p.wet ? 'water2' : 'water';
    return plotJob(t, w, 'can', [t, { crop: cropName(w.p.crop.type, 2) }], function () { return needsWater(w.p); }, function () { return !needsWater(w.p) || s.water <= 0; });
  }
  function plantJob(fp, pick) {
    var s = S();
    return plotJob('plant', fp, pick.crop, ['plant', { crop: cropName(pick.crop, 2), why: pick.why }], function () { return !fp.p.crop && s.seeds[pick.crop] > 0; }, function () { if (fp.p.crop && !OD.Season.inSeason(fp.p.crop.type)) Bot.stats.plantedOff++; return !!fp.p.crop; });
  }
  function harvestJob(rp) { return plotJob('harvest', rp, 'can', ['harvest', { crop: cropName(rp.p.crop.type, 2) }], function () { return rp.p.crop && OD.cropRipe(rp.p.crop); }); }
  function jobFeed() { var c = S().camel, farm = OD.Areas.farm; return job('feed', { area: 'farm', target: function () { return farm.feeder; }, check: function () { return c.fedDay !== S().day; }, verify: function () { return c.fedDay === S().day; } }); }
  function jobTrough() { var farm = OD.Areas.farm; return job('trough', { area: 'farm', item: 'can', target: function () { return farm.trough; }, check: function () { return S().trough < C.troughCapacity; } }); }
  function think() {
    var s = S(), h = s.minute / 60, day = s.day, S0 = st(), en = s.energy;
    if (Bot.queue.length) return Bot.queue.shift();
    if (h >= B.sleepAt) { Bot.focus = null; return jobSleep(); }
    // tired: a snack, or the ghaf
    if (en < B.eatEnergy && s.foodEaten < C.foodPerDay) { var food = Object.keys(OD.FOODS).filter(function (f) { return s.food[f] > 0; })[0]; if (food && !skipped('eat')) return job('eat', { noWalk: true, item: food, say: ['eat', { food: OD.FOODS[food].name.toLowerCase() }] }); }
    // a lesson chosen on the panel comes first when it can be shown now
    if (Bot.focus) { var fj = focusJob(s); if (fj) return fj; }
    if (en < B.restEnergy && s.restedDay !== day && !skipped('rest') && h < 19) return jobRest();
    // 1. water every crop
    var dry = farmPlots(needsWater);
    if (dry.length && en >= E('water')) {
      if (s.water <= 0) return jobRefill();
      var w = nearest(dry);
      if (w) return waterJob(w);
    }
    // 2. the camel
    var c = s.camel;
    if (c.fedDay !== day && OD.Camel.feedSource(s) && !skipped('feed')) return jobFeed();
    if (s.trough < C.camelDrink && !skipped('trough')) {
      if (s.water <= 0) return jobRefill();
      return jobTrough();
    }
    if (c.petDay !== day && c.area === 'farm' && !c.riding && !skipped('pet')) return jobPet();
    // 3. weeds and sand
    var wd = nearest(farmPlots(function (p) { return p.weed; }));
    if (wd && en >= E('pullWeed')) return plotJob('weed', wd, 'can', null, function () { return wd.p.weed; });
    var sd = nearest(farmPlots(function (p) { return p.sand; }));
    if (sd && en >= Math.ceil(E('clearSand') * 1) + 1) return plotJob('clearSand', sd, 'hoe', null, function () { return sd.p.sand; });
    // 4. harvest
    var rp = nearest(farmPlots(function (p) { return p.crop && !p.sand && OD.cropRipe(p.crop); }));
    if (rp && en >= E('harvest')) return harvestJob(rp);
    // 5. plant in-season seeds on free plots
    var free = farmPlots(function (p) { return !p.crop && !p.sand && !p.weed; });
    if (free.length && en >= E('plant') + 1) {
      var pick = Bot.pickSeed(s);
      if (pick) { var fp = nearest(free); if (fp) return plantJob(fp, pick); }
    }
    // 6. a new plot when there are more seeds than free plots
    var seedsNow = Bot.seedsInSeason(s), plotsN = Object.keys(s.plots).length;
    if (seedsNow > free.length && plotsN < S0.maxPlots && en >= E('hoe') * 2 + S0.energyReserve) {
      var spot = digSpot(s);
      if (spot) return job('dig', { key: 'dig' + key(spot.x, spot.y), area: 'farm', item: 'hoe', target: function () { return spot; }, check: function () { return !s.plots[key(spot.x, spot.y)]; }, done: function () { Bot.day.dug++; } });
    }
    // 6b. no clean field left: clear weeds (and, with energy to spare, rocks) next to its plots
    if (plotsN < S0.maxPlots && seedsNow + Bot.shoppingList(s).reduce(function (a, b) { return a + b.n; }, 0) > free.length && !digSpot(s)) {
      var deb = clearSpot(s, en - S0.energyReserve);
      if (deb) return job('clear', { key: 'clear' + key(deb.x, deb.y), area: 'farm', item: 'hoe', target: function () { return deb; }, check: function () { return !!s.debris[key(deb.x, deb.y)]; } });
    }
    // 7. the souq, once a day
    if (!Bot.day.souqDone && h >= B.souqFrom && h < B.souqUntil && wantSouq(s)) { buildSouqTrip(s); return Bot.queue.shift(); }
    if (!Bot.day.souqDone && h < B.souqFrom && wantSouq(s)) return jobWait(B.souqFrom * 60, 'souq');
    // a hot day: the second watering waits for 12:00
    if (hot() && h < 12 && farmPlots(function (p) { return p.crop && p.wet && !p.wet2; }).length) return jobWait(12 * 60, 'wait');
    // nothing left: home and sleep
    return jobSleep();
  }
  function jobRefill() {
    return job('refill', { area: 'farm', item: 'can', target: function () {
      var M = OD.Map, path = bfs(M, here(), function (x, y) { return DIRS.some(function (d) { var v = VEC[d]; return M.isWater(x + v[0], y + v[1]); }); }, false);
      if (!path) return null;
      var e = path[path.length - 1]; for (var i = 0; i < 4; i++) { var v = VEC[DIRS[i]]; if (M.isWater(e.x + v[0], e.y + v[1])) return { x: e.x + v[0], y: e.y + v[1] }; }
      return null;
    }, check: function () { return S().water < G().capacity(); } });
  }
  function jobPet() {
    var c = S().camel;
    return job('pet', { area: 'farm', target: function () { return { x: Math.floor(c.x / TS), y: Math.floor((c.y - 3) / TS) }; }, maxT: 40,
      check: function () { return c.petDay !== S().day; },
      ui: function (j) {
        if (OD.UI.modal !== 'camel') { j.tries++; if (j.tries > 4) return 'fail'; j.phase = 'plan'; return 'more'; }
        if (c.fedDay !== S().day && OD.Camel.feedSource(S()) && click('[data-ui="feed"]')) return 'more';
        if (c.petDay !== S().day && click('[data-ui="pet"]')) return 'more';
        return 'done';
      } });
  }
  function jobRest() { var gh = OD.Areas.path.ghaf; return job('rest', { area: 'path', target: function () { return gh; }, check: function () { return S().restedDay !== S().day; }, done: function () { Bot.day.rested = true; } }); }
  function jobWait(until, say) { return job('wait', { key: 'wait' + until, noWalk: true, say: [say === 'souq' ? 'wait' : say, {}], until: until, maxT: 400, phaseStart: 'wait' }); }
  function jobSleep() {
    var tent = OD.Areas.farm.tent;
    return job('sleep', { area: 'farm', maxT: 120, target: function () { return { x: tent.x, y: tent.y + 1 }; },
      ui: function () {
        if (OD.UI.modal !== 'sleep') return 'fail';
        Bot.recordDay(S());
        click('[data-ui="sleep"]');
        return 'done';
      } });
  }
  /* a clean field tile to dig (no rocks or weeds on it, no plot yet), near the other plots */
  function digSpot(s) {
    var A = OD.Areas.farm, T = OD.MapT, best = null, bd = 1e9, plots = Object.keys(s.plots).map(function (k) { var p = k.split(','); return { x: +p[0], y: +p[1] }; });
    var c0 = plots.length ? plots[0] : A.spawn;
    for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) {
      if (A.get(x, y) !== T.FIELD || s.plots[key(x, y)] || s.debris[key(x, y)] || skipped('dig' + key(x, y))) continue;
      var d = plots.length ? Math.min.apply(null, plots.map(function (p) { return Math.abs(p.x - x) + Math.abs(p.y - y); })) : Math.abs(c0.x - x) + Math.abs(c0.y - y);
      d = d * 10 + y * 0.1 + x * 0.01;
      if (d < bd) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }

  /* weeds or a rock on a field tile, next to its plots, that its spare energy can clear */
  function clearSpot(s, spare) {
    var plots = Object.keys(s.plots).map(function (k) { var p = k.split(','); return { x: +p[0], y: +p[1] }; }), best = null, bd = 1e9;
    Object.keys(s.debris).forEach(function (k) {
      var kind = s.debris[k], cost = Math.max(1, Math.round(C.energyCost[kind === 'rock' ? 'clearRock' : (kind === 'sand' ? 'clearSand' : 'clearWeeds')] * OD.TOOLS.hoe[s.tools.hoe].energy));
      var p = k.split(','), x = +p[0], y = +p[1];
      if (cost + E('hoe') > spare || skipped('clear' + k) || OD.Areas.farm.get(x, y) !== OD.MapT.FIELD) return;
      var d = plots.length ? Math.min.apply(null, plots.map(function (q) { return Math.abs(q.x - x) + Math.abs(q.y - y); })) : 0;
      d = d * 10 + (kind === 'rock' ? 3 : 0) + y * 0.1;
      if (d < bd) { bd = d; best = { x: x, y: y }; }
    });
    return best;
  }
  /* ================= which seeds ================= */
  function inSeason(c) { var d = OD.CROPS[c]; return d && !d.tree && !d.rare && OD.Season.inSeason(c); }
  Bot.seedsInSeason = function (s) { var n = 0; OD.CROP_ORDER.forEach(function (c) { if (inSeason(c)) n += s.seeds[c] || 0; }); return n; };
  function alfalfaGrowing(s) { var n = 0; Object.keys(s.plots).forEach(function (k) { var p = s.plots[k]; if (p.crop && p.crop.type === 'alfalfa') n++; }); return n; }
  /* coins per watered day of a crop (regrowing crops count their regrow days) */
  Bot.perDay = function (c) {
    var d = OD.CROPS[c], sell = OD.Season.sellPrice(c), price = OD.Game.seedPrice(c), days = OD.cropTotalDays(c);
    return d.regrow ? sell / d.regrow : (sell - price) / Math.max(1, days);
  };
  function rank(s, c) {
    var d = OD.CROPS[c], S0 = st(), score = Bot.perDay(c);
    if (d.regrow && s.coins < S0.regrowBoostUntil) score *= 1.6;
    if (Bot.style === 'restore' && OD.Oasis.remaining(s, 'falaj')[c] > 0 && !s.restore.done.falaj) score *= 3;
    return score;
  }
  function whyFor(s, c) {
    var d = OD.CROPS[c], W = OD.BOT_WHY;
    if (c === 'alfalfa') return txt(W.feed, { camel: s.camel.name });
    if (Bot.style === 'restore' && OD.Oasis.remaining(s, 'falaj')[c] > 0 && !s.restore.done.falaj) return W.goal;
    if (d.regrow && s.coins < st().regrowBoostUntil) return txt(W.regrow, { n: d.regrow });
    return W.best;
  }
  /* the seed to plant now (from the seeds it has) */
  Bot.pickSeed = function (s) {
    var have = OD.CROP_ORDER.filter(function (c) { return inSeason(c) && s.seeds[c] > 0; });
    if (!have.length) return null;
    if (have.indexOf('alfalfa') >= 0 && alfalfaGrowing(s) < B.alfalfa[0]) return { crop: 'alfalfa', why: whyFor(s, 'alfalfa') };
    var money = have.filter(function (c) { return !OD.CROPS[c].feed; }).sort(function (a, b) { return rank(s, b) - rank(s, a); });
    if (money.length) return { crop: money[0], why: whyFor(s, money[0]) };
    if (have.indexOf('alfalfa') >= 0 && alfalfaGrowing(s) < B.alfalfa[1]) return { crop: 'alfalfa', why: whyFor(s, 'alfalfa') };
    return null;
  };
  /* what to buy at the souq: [{ crop, n, why }] within the budget */
  Bot.shoppingList = function (s) {
    var S0 = st(), free = Object.keys(s.plots).filter(function (k) { return !s.plots[k].crop; }).length;
    var room = Math.max(0, free + Math.max(0, S0.maxPlots - Object.keys(s.plots).length) * 0.5) - Bot.seedsInSeason(s);
    var budget = Math.floor(Math.max(0, s.coins - S0.reserve) * S0.spendShare), out = [];
    room = Math.floor(Math.min(room, 12));
    if (room <= 0 || budget <= 0) return out;
    var alf = alfalfaGrowing(s) + (s.seeds.alfalfa || 0);
    if (alf < B.alfalfa[0] && OD.Season.soldNow('alfalfa', s) && inSeason('alfalfa')) {
      var na = Math.min(B.alfalfa[0] - alf, room, Math.floor(budget / OD.Game.seedPrice('alfalfa')));
      if (na > 0) { out.push({ crop: 'alfalfa', n: na, why: txt(OD.BOT_WHY.feed, { camel: s.camel.name }) }); room -= na; budget -= na * OD.Game.seedPrice('alfalfa'); }
    }
    var list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return inSeason(c) && !d.feed && OD.Season.soldNow(c, s) && OD.Game.seedPrice(c) <= budget; })
      .sort(function (a, b) { return rank(s, b) - rank(s, a); });
    for (var i = 0; i < list.length && room > 0 && budget > 0; i++) {
      var c = list[i], p = OD.Game.seedPrice(c), n = Math.min(room, Math.floor(budget / p), i === 0 ? 8 : 4);
      if (n <= 0) continue;
      out.push({ crop: c, n: n, why: whyFor(s, c) }); room -= n; budget -= n * p;
    }
    return out;
  };

  /* ================= the souq trip ================= */
  function keepFor(s, c) {
    var k = 0;
    if (c === 'alfalfa') k = Math.max(k, B.keepFeed);
    s.orders.forEach(function (o) { if (o.taken && o.crop === c) k += o.qty; });
    if (Bot.style === 'restore' && !s.restore.done.falaj) k += OD.Oasis.remaining(s, 'falaj')[c] || 0;
    return k;
  }
  function sellable(s, c) { var d = OD.CROPS[c]; if (d.feed && c !== 'alfalfa') return 0; return Math.max(0, Inv.owned(s, c) - keepFor(s, c)); }
  function wantSouq(s) {
    var sell = OD.CROP_ORDER.some(function (c) { return sellable(s, c) > 0; });
    var orders = s.orders.some(function (o) { return o.taken && Inv.owned(s, o.crop) >= o.qty; });
    var buy = Bot.shoppingList(s).length > 0;
    var give = Bot.style === 'restore' && !s.restore.done.falaj && s.coins > (st().giveAbove + 50);
    return sell || orders || buy || give;
  }
  Bot.wantSouq = wantSouq;
  /* lesson: 4 (sell) or 5 (orders) when the trip was chosen on the panel */
  function buildSouqTrip(s, lesson) {
    var Q = Bot.queue, store = OD.Areas.farm.store;
    var toTake = OD.CROP_ORDER.some(function (c) { return (s.store[c] || 0) > 0 && (sellable(s, c) > 0 || s.orders.some(function (o) { return o.taken && o.crop === c; }) || (Bot.style === 'restore' && (OD.Oasis.remaining(s, 'falaj')[c] || 0) > 0)); });
    if (toTake) Q.push(job('storeTake', { area: 'farm', target: function () { return { x: store.x, y: store.y + 1 }; }, ui: storeUi }));
    var stall = OD.Areas.village.stall;
    Q.push(job('souq', { area: 'village', maxT: 150, uiDelay: 0.3, lesson: lesson, target: function () { return { x: stall.x + 1, y: stall.y + 1 }; }, ui: shopUi, done: function () { Bot.day.souqDone = true; } }));
    if (Bot.style === 'restore' && !s.restore.done.falaj) pushHouse(s, false);
    else if (!Bot.learned[6]) pushHouse(s, true);           // lesson 6: a short visit to see what the falaj needs
    Q.push(job('home', { area: 'farm', arrive: true }));
  }
  /* Uncle Saeed's house: look (lesson 6) or give ("Restoration first") */
  function pushHouse(s, look) {
    var house = OD.Areas.village.objects.filter(function (o) { return o.t === OD.MapT.HOUSE; })[0];
    if (!house) return;
    if (look && Bot.style === 'restore' && !s.restore.done.falaj) look = false;
    Bot.queue.push(job(look ? 'look' : 'give', { area: 'village', key: 'house', look: look, say: look ? ['look', {}] : ['give', { what: 'coins and crops' }],
      target: function () { return { x: house.x + 1, y: house.y + 1 }; }, ui: houseUi }));
  }
  /* the storehouse window: take what will be sold (or delivered) into the bag */
  function storeUi(j) {
    var s = S();
    if (OD.UI.modal !== 'store') return j.step++ > 2 ? 'fail' : 'more';
    if (!j.qtyAll) { j.qtyAll = true; if (click('[data-ui="qty"][data-arg="all"]')) return 'more'; }
    if (Inv.bagFree(s) <= 0) return 'done';
    var c = OD.CROP_ORDER.filter(function (k) {
      if (!(s.store[k] > 0)) return false;
      var want = sellable(s, k) > 0 || s.orders.some(function (o) { return o.taken && o.crop === k; }) || (Bot.style === 'restore' && (OD.Oasis.remaining(s, 'falaj')[k] || 0) > 0);
      return want && !(j.tookAll && j.tookAll[k]);
    })[0];
    if (!c) return 'done';
    (j.tookAll = j.tookAll || {})[c] = true;
    Bot.say = sayLine('storeTake');
    click('[data-ui="take"][data-arg="' + c + '"]');
    return 'more';
  }
  /* the souq stall: orders first, then selling, then buying seeds and feed */
  function shopUi(j) {
    var s = S(), U = OD.UI;
    if (U.modal === 'talk') { U.talkOk(); return 'more'; }
    if (U.modal !== 'shop') return j.step++ > 3 ? 'fail' : 'more';
    j.sawStall = true;
    // 0. lesson 5: read the orders board first (the first trip, or when chosen on the panel)
    if ((!Bot.learned[5] || j.lesson === 5) && !j.ordersShown) {
      if (U.shopTab !== 'orders') { click('[data-ui="tab"][data-arg="orders"]'); return 'more'; }
      j.ordersShown = true; j.lessonNow = 5; Bot.say = sayLine('orders'); Bot.learn(5);
      j.uiWait = -1.5;                                                       // a moment to read it
      return 'more';
    }
    if (j.lessonNow === 5 && !j.lessonLeft) { j.lessonLeft = true; j.lessonNow = 0; }
    // 1. deliver taken orders it can fill
    var od = s.orders.filter(function (o) { return o.taken && OD.Oasis.canDeliver(s, o); })[0];
    if (od) { if (U.shopTab !== 'orders') { click('[data-ui="tab"][data-arg="orders"]'); return 'more'; } Bot.say = sayLine('deliver', { who: OD.PEOPLE[od.who].name }); if (click('[data-ui="deliver"][data-arg="' + od.id + '"]')) { Bot.day.delivered++; Bot.learn(5); return 'more'; } }
    // 2. take an order it can fill right now
    var ot = s.orders.filter(function (o) { return !o.taken && Inv.carried(s, o.crop) >= o.qty && !(j.triedOrder && j.triedOrder[o.id]); })[0];
    if (ot) { (j.triedOrder = j.triedOrder || {})[ot.id] = true; if (U.shopTab !== 'orders') { click('[data-ui="tab"][data-arg="orders"]'); return 'more'; } Bot.say = sayLine('takeOrder', { who: OD.PEOPLE[ot.who].name, crop: cropName(ot.crop, 2) }); if (click('[data-ui="takeorder"][data-arg="' + ot.id + '"]')) { Bot.learn(5); return 'more'; } }
    // 3. sell what is not kept
    var sc = OD.CROP_ORDER.filter(function (c) { return Inv.carried(s, c) > 0 && sellable(s, c) > 0 && !(j.sold && j.sold[c]); })[0];
    if (sc) {
      if (U.shopTab !== 'sell') { click('[data-ui="tab"][data-arg="sell"]'); return 'more'; }
      var n = Math.min(Inv.carried(s, sc), sellable(s, sc));
      var q = n >= Inv.carried(s, sc) ? 'all' : (n >= 5 ? 5 : 1);
      if (U.qty !== q) { click('[data-ui="qty"][data-arg="' + q + '"]'); return 'more'; }
      Bot.say = sayLine('sell', { n: q === 'all' ? n : q, crop: cropName(sc, q === 1 ? 1 : 2) });
      if (q === 'all' || n <= q) (j.sold = j.sold || {})[sc] = true;
      if (!click('[data-ui="sell"][data-arg="' + sc + '"]')) (j.sold = j.sold || {})[sc] = true;
      return 'more';
    }
    // 4. buy seeds from the list (worked out once, when it reaches the stall)
    if (!j.list) j.list = Bot.shoppingList(s);
    var it = j.list[0];
    if (it) {
      if (U.shopTab !== 'buy') { click('[data-ui="tab"][data-arg="buy"]'); return 'more'; }
      var qn = it.n >= 5 ? 5 : 1;
      if (U.qty !== qn) { click('[data-ui="qty"][data-arg="' + qn + '"]'); return 'more'; }
      var price = OD.Game.seedPrice(it.crop) * qn;
      if (s.coins - price < st().reserve * 0.5 || !OD.Season.inSeason(it.crop)) { j.list.shift(); return 'more'; }     // never below its reserve, never out of season
      Bot.say = sayLine('buy', { n: qn, crop: cropName(it.crop, qn), why: it.why });
      if (!click('[data-ui="buy"][data-arg="' + it.crop + ':' + qn + '"]')) { j.list.shift(); return 'more'; }
      it.n -= qn; if (it.n <= 0) j.list.shift();
      return 'more';
    }
    // 5. feed for the camel when it has none left and none growing
    if (!j.fed && Inv.owned(s, 'alfalfa') < 2 && alfalfaGrowing(s) < 2) {
      j.fed = true;
      if (s.coins - OD.CROPS.alfalfa.buyPrice >= 0) {
        if (U.shopTab !== 'goods') { j.fed = false; click('[data-ui="tab"][data-arg="goods"]'); return 'more'; }
        if (U.qty !== 1) { j.fed = false; click('[data-ui="qty"][data-arg="1"]'); return 'more'; }
        Bot.say = sayLine('buyFeed'); click('[data-ui="buyfeed"][data-arg="1"]'); return 'more';
      }
    }
    return 'done';
  }
  /* Uncle Saeed's house: the falaj task (lesson 6); "Restoration first" also brings coins and crops */
  function houseUi(j) {
    var s = S(), U = OD.UI;
    if (U.modal === 'scene') { U.sceneNext(); return 'more'; }
    if (U.modal !== 'house') return j.step++ > 3 ? 'fail' : 'more';
    if (!j.tab) { j.tab = true; if (click('[data-ui="housetab"][data-arg="task"]')) return 'more'; }
    if (j.look) { if (!j.read) { j.read = true; j.uiWait = -2; return 'more'; } return 'done'; }   // a moment to read the task, nothing given
    var left = OD.Oasis.remaining(s, 'falaj');
    var crop = Object.keys(left).filter(function (k) { return k !== 'coins' && left[k] > 0 && Inv.carried(s, k) > 0; })[0];
    if (crop) { var b = document.querySelector('#modal-box [data-ui="give"][data-arg^="' + crop + ':"]'); if (b && !b.disabled) { b.click(); return 'more'; } }
    if (left.coins > 0 && s.coins >= 50 + st().giveAbove && !j.gaveCoins) { j.gaveCoins = (j.gaveCoins || 0) + 1; if (click('[data-ui="give"][data-arg="coins:50"]')) return 'more'; }
    return 'done';
  }

  /* ================= the day: what it did, for the "Today's lesson" card ================= */
  function newDay(s) {
    Bot.day = { n: s.day, coins0: s.coins, harvested: {}, sold: 0, soldN: {}, bought: {}, delivered: 0, dug: 0, rested: false, souqDone: false, hot: OD.Weather.is('hot'), weather: s.weather };
    Bot.skip = {};
  }
  Bot.recordDay = function (s) { Bot.last = Object.assign({}, Bot.day, { coins1: s.coins, forecastHot: s.forecast === 'hot' }); };
  function finishDayCard(s) {
    var d = Bot.last || Object.assign({}, Bot.day, { coins1: s.coins });
    d.tip = Bot.tipFor(d);
    Bot.card = d; Bot.cardT = 0;
    Bot.say = { what: 'Start day ' + s.day, why: 'First a look back at yesterday, then water, the camel and the rest of the plan.' };
    if (OD.UI.openBotCard) OD.UI.openBotCard(d);
  }
  Bot.tipFor = function (d) {
    var boughtRegrow = Object.keys(d.bought).some(function (c) { return OD.CROPS[c] && OD.CROPS[c].regrow; });
    var sold = d.sold > 0, list = OD.BOT_TIPS;
    var facts = { hot: d.forecastHot || d.hot, delivered: d.delivered > 0, dug: d.dug > 0, boughtRegrow: boughtRegrow, rested: d.rested, noSell: !sold };
    var fit = list.filter(function (t) { return t.when !== 'any' && facts[t.when]; });
    if (fit.length) return fit[(d.n || 0) % fit.length].text;
    var any = list.filter(function (t) { return t.when === 'any'; });
    return any[(d.n || 0) % any.length].text;
  };
  // counting what it harvests, sells and buys (only while the demo plays)
  var harvest0 = Inv.harvest;
  Inv.harvest = function (s, crop) { var r = harvest0.apply(this, arguments); if (Bot.active && Bot.day && s === S()) Bot.day.harvested[crop] = (Bot.day.harvested[crop] || 0) + 1; return r; };
  var sell0 = G().sell;
  G().sell = function (type, n) { var c0 = Inv.carried(S(), type), p = sell0.apply(this, arguments); if (Bot.active && Bot.day && p) { Bot.day.sold += p; Bot.day.soldN[type] = (Bot.day.soldN[type] || 0) + (c0 - Inv.carried(S(), type)); } return p; };
  var buy0 = G().buySeed;
  G().buySeed = function (type, n) { var ok = buy0.apply(this, arguments); if (Bot.active && Bot.day && ok) Bot.day.bought[type] = (Bot.day.bought[type] || 0) + n; return ok; };
  var feed0 = G().buyFeed;
  G().buyFeed = function (n) { var ok = feed0.apply(this, arguments); if (Bot.active && Bot.day && ok) Bot.day.bought.alfalfaFeed = (Bot.day.bought.alfalfaFeed || 0) + n; return ok; };

  /* the plan for today, with a tick for what is done (its panel) */
  Bot.plan = function () {
    var s = S(); if (!s || !Bot.day) return [];
    var day = s.day, c = s.camel;
    var done = {
      water: !farmPlots(function (p) { return p.crop && !p.sand && !p.wet; }).length,
      camel: c.fedDay === day && c.petDay === day && s.trough >= C.camelDrink,
      weeds: !farmPlots(function (p) { return p.weed || p.sand; }).length,
      harvest: !farmPlots(function (p) { return p.crop && OD.cropRipe(p.crop); }).length,
      plant: !farmPlots(function (p) { return !p.crop && !p.sand; }).length || !Bot.pickSeed(s),
      souq: Bot.day.souqDone || !wantSouq(s),
      rest: s.restedDay === day || s.energy >= B.restEnergy,
      sleep: false
    };
    return OD.BOT_PLAN.map(function (p) { return { id: p[0], text: p[1], done: !!done[p[0]], now: !!(Bot.job && planOf(Bot.job.type) === p[0]) }; });
  };
  function planOf(t) { return { water: 'water', water2: 'water', refill: 'water', feed: 'camel', trough: 'camel', pet: 'camel', weed: 'weeds', clearSand: 'weeds', harvest: 'harvest', plant: 'plant', dig: 'plant', clear: 'plant', storeTake: 'souq', souq: 'souq', give: 'souq', look: 'souq', home: 'souq', rest: 'rest', eat: 'rest', sleep: 'sleep' }[t]; }
  /* one action at a time while paused (the Step button) */
  Bot.step = function () {
    if (!Bot.active) return;
    Bot.paused = false; Bot.stepping = true;
    var n0 = Bot.stats.jobs, j0 = Bot.job, a0 = Bot.stats.actions, c0 = Bot.stats.clicks, t = 0;
    Bot.afterStep = function (dt) {
      t += dt;
      if (Bot.job !== j0 || Bot.stats.jobs !== n0 || Bot.stats.actions !== a0 || Bot.stats.clicks !== c0 || t > 20) { Bot.paused = true; Bot.stepping = false; Bot.afterStep = null; }
    };
  };
  var tick0 = Bot.tick;
  Bot.tick = function (dt) { tick0(dt); if (Bot.afterStep && !Bot.paused) Bot.afterStep(dt); };
})(window.OD);
