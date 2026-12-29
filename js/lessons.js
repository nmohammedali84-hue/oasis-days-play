/* Oasis Days — v5.1 "Camel Lessons": your camel teaches a new player how to farm and grow the farm
 * (his words 2026-12-27 «نبي ... اتراوي الناس كيف يزرعون ويطورون مزارعهم», his choice 2026-12-29: the camel teaches).
 *   A card at the top shows ONE small goal (data-lessons.js), the yellow arrow points the way, the player does the work.
 *   Each goal is checked on the farm's own numbers (seeds planted, harvests, coins earned ...) counted from when it began.
 *   "Show me" plays that lesson in Watch & Learn on a copy of the farm; "Skip this one" moves on; on the first card
 *   "I know how to farm" turns the lessons off (Settings turns them on again).
 *   One guide at a time: while the card shows, the day-1 tip box and the Little Farmers tips step aside (their words
 *   go on the card), and the green leaf (H) still shows its own hint when asked.
 *   Saved in s.lessons = { step, base, off, done }. Older farms: on for days 1-3, off after (nothing they own changes). */
(function (OD) {
  'use strict';
  var L = OD.Lessons = { CHECK_SECS: 0.25 }, D = OD.LESSONS, TS = OD.TILE, G = function () { return OD.Game; };
  function S() { return G().state; }
  function txt(t, s) { return String(t).replace(/\{camel\}/g, s && s.camel ? s.camel.name : OD.CONFIG.camelName); }
  function int(v, lo, hi) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }

  /* ---------- state ---------- */
  L.fresh = function () { return { step: 0, base: null, off: false, done: false }; };
  L.read = function (o, day) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) { var f = L.fresh(); if ((day || 1) > 3) f.off = true; return f; }
    var r = { step: int(o.step, 0, 1e9), base: null, off: !!o.off, done: !!o.done };
    if (r.step >= D.steps.length) { r.step = D.steps.length; r.done = true; }
    if (o.base && typeof o.base === 'object') {
      var b = o.base, seeds = {};
      OD.CROP_ORDER.forEach(function (c) { seeds[c] = int(b.seeds && b.seeds[c], 0, 1e6); });
      r.base = { planted: int(b.planted, 0, 1e9), harvested: int(b.harvested, 0, 1e9), earned: int(b.earned, 0, 1e12), orders: int(b.orders, 0, 1e9),
        plots: int(b.plots, 0, 1e5), tools: int(b.tools, 0, 99), day: int(b.day, 1, 100000), seeds: seeds };
    }
    return r;
  };
  L.get = function (s) { s = s || S(); if (!s) return null; if (!s.lessons) s.lessons = L.read(null, s.day); return s.lessons; };
  function quiet() { return OD.isSelfTest && !OD.testLessons; }          // the other self-test steps play without the lessons
  L.on = function (s) { var l = L.get(s); return !quiet() && !!l && !l.off && !l.done; };
  L.current = function (s) { var l = L.get(s); return l && !l.off && !l.done ? D.steps[l.step] : null; };

  /* ---------- what counts ---------- */
  function st(s, k) { return (s.stats && s.stats[k]) || 0; }
  function tools(s) { var t = s.tools || {}; return (t.hoe || 0) + (t.can || 0) + (t.bag || 0); }
  function crops(s) { return Object.keys(s.plots || {}).map(function (k) { return s.plots[k]; }).filter(function (p) { return p && p.crop; }); }
  L.snapshot = function (s) {
    var seeds = {}; OD.CROP_ORDER.forEach(function (c) { seeds[c] = (s.seeds && s.seeds[c]) || 0; });
    return { planted: st(s, 'planted'), harvested: st(s, 'harvested'), earned: st(s, 'earned'), orders: st(s, 'orders'),
      plots: Object.keys(s.plots || {}).length, tools: tools(s), day: s.day, seeds: seeds };
  };
  L.isDone = function (id, s, b) {
    switch (id) {
      case 'plant': return st(s, 'planted') - b.planted >= 3;          // only seeds planted since the lesson began
      case 'water': var c = crops(s); return c.length > 0 && c.every(function (p) { return p.wet || OD.cropRipe(p.crop); });
      case 'feed': return s.camel.fedDay === s.day;
      case 'sleep': return s.day > b.day;
      case 'harvest': return st(s, 'harvested') > b.harvested;
      case 'sell': return st(s, 'earned') > b.earned;
      case 'dig': return Object.keys(s.plots || {}).length > b.plots;
      case 'seeds': return OD.CROP_ORDER.some(function (k) { return ((s.seeds && s.seeds[k]) || 0) > (b.seeds[k] || 0); });
      case 'order': return st(s, 'orders') > b.orders;
      case 'upgrade': return tools(s) > b.tools;
    }
    return false;
  };

  /* ---------- where the arrow points (world pixels in this place, or null) ---------- */
  function exitTo(area, toward) {
    var w = OD.Camel && OD.Camel.way ? OD.Camel.way(area, toward) : null, ex = w && OD.Map.exits ? OD.Map.exits[w.side] : null;
    return ex ? { x: ex.x * TS + 8, y: ex.y * TS + 8 } : null;
  }
  function tutor(key) { return OD.Tutorial && target0 ? target0.call(OD.Tutorial, G(), key) : null; }
  function forge() { var A = OD.Map, T = OD.MapT; for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) if (A.get(x, y) === T.FORGE) return { x: x * TS + 16, y: (y + 1) * TS + 8 }; return null; }
  L.target = function (id, s) {
    var village = id === 'sell' || id === 'seeds' || id === 'order' || id === 'upgrade';
    if (village) {
      if (s.area !== 'village') return exitTo(s.area, 'village');
      if (id === 'upgrade') return forge();
      var sl = OD.Map.stall; return sl ? { x: (sl.x + 1) * TS, y: (sl.y + 2) * TS } : null;
    }
    if (s.area !== 'farm') return exitTo(s.area, 'farm');
    var P = Object.keys(s.plots).map(function (k) { return s.plots[k]; });
    if (id === 'plant') return tutor(P.some(function (p) { return !p.crop && !p.sand && !p.weed; }) ? 'tipPlant' : 'tipDig');
    if (id === 'water') return tutor(s.water > 0 ? 'tipWater' : 'tipRefill');
    if (id === 'feed') return tutor('tipCamel');
    if (id === 'sleep') return tutor('tipSleep');
    if (id === 'dig') return tutor('tipDig');
    if (id === 'harvest') {
      if (P.some(function (p) { return p.crop && OD.cropRipe(p.crop); })) return tutor('tipHarvest');
      if (P.some(function (p) { return p.crop && !p.wet && !OD.cropRipe(p.crop); })) return tutor(s.water > 0 ? 'tipWater' : 'tipRefill');
      return tutor('tipSleep');            // all watered: crops grow at night
    }
    return null;
  };

  /* ---------- moving on ---------- */
  function give(s, gift) {
    if (!gift) return '';
    var parts = [];
    Object.keys(gift).forEach(function (c) { if (OD.CROPS[c]) { s.seeds[c] = (s.seeds[c] || 0) + gift[c]; parts.push(gift[c] + ' ' + OD.CROPS[c].seed); } });
    return parts.length ? ' (+' + parts.join(', ') + ')' : '';
  }
  L.next = function (s, praise) {
    var l = L.get(s), cur = D.steps[l.step];
    var said = praise && cur ? txt(cur.done, s) + give(s, cur.gift) : '';
    l.step++; l.base = null;
    if (l.step >= D.steps.length) { l.done = true; said = (said ? said + ' ' : '') + txt(D.bye, s); }
    var inWindow = OD.UI && OD.UI.isOpen && OD.UI.isOpen();
    if (said) L.later = { text: said, secs: l.done ? 5000 : 2800 };       // the praise shows on the card itself (after the window, if one is open), then the next goal
    if (!inWindow) startCheer();
    if (praise && OD.Audio) OD.Audio.play('camel');
    if (OD.Save && OD.Save.request) OD.Save.request('lesson');
    L.last = null;
  };
  L.check = function (s) {
    var l = L.get(s); if (!l || l.off || l.done || quiet()) return false;
    var cur = D.steps[l.step]; if (!cur) { l.done = true; return false; }
    if (!l.base) { l.base = L.snapshot(s); return false; }
    if (L.isDone(cur.id, s, l.base)) { L.next(s, true); return true; }
    return false;
  };
  L.skip = function () { var s = S(); if (L.on(s)) L.next(s, false); };
  L.stop = function () { var s = S(), l = L.get(s); if (!l) return; l.off = true; L.last = null; if (OD.UI) OD.UI.toast('plain', { t: D.offNote }, 'good'); if (OD.Save && OD.Save.request) OD.Save.request('lesson'); };
  L.set = function (on) {
    var s = S(), l = L.get(s); if (!l) return;
    L.later = null;
    if (on) { l.off = false; if (l.done) { l.done = false; l.step = 0; } l.base = null; } else { l.off = true; L.cheer = null; }
    L.last = null; if (OD.Save && OD.Save.request) OD.Save.request('lesson');
  };
  L.showMe = function () {
    var cur = L.current(); if (!cur || !cur.show || !OD.Bot) return false;
    OD.Bot.letPlay('copy'); OD.Bot.goLesson(cur.show);
    return true;
  };

  /* ---------- the card ---------- */
  var card = null;
  function make() {
    if (card) return card;
    var tip = document.getElementById('tip'); if (!tip) return null;
    card = document.createElement('div'); card.id = 'lesson-card'; card.setAttribute('role', 'status');
    tip.parentNode.insertBefore(card, tip.nextSibling);
    card.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-lc'); if (!a) return;
      if (a === 'show') L.showMe(); else if (a === 'skip') L.skip(); else if (a === 'off') L.stop();
      e.target.blur && e.target.blur();
    });
    return card;
  }
  function startCheer() { if (L.later) { L.cheer = { text: L.later.text, until: performance.now() + L.later.secs }; L.later = null; L.last = null; } }
  var coverT = 0, coverV = false;
  function covers(game, el) {          // is the farmer under the card? (as the Missions button does it; a wider edge while faded, so it never flickers)
    var now = performance.now(); if (now - coverT < 150) return coverV; coverT = now;
    var cv = document.getElementById('view'), R = OD.Render, p = game.player;
    if (!cv || !R || !p || !el.offsetWidth) return (coverV = false);
    var cr = cv.getBoundingClientRect(), tr = el.getBoundingClientRect(), Z = R.Z(); if (!cr.width) return (coverV = false);
    var k = OD.VIEW_W / Z / cr.width, pad = coverV ? 18 : 6;
    var x0 = R.camX() + (tr.left - cr.left) * k - pad, x1 = R.camX() + (tr.right - cr.left) * k + pad;
    var y0 = R.camY() + (tr.top - cr.top) * k - pad, y1 = R.camY() + (tr.bottom - cr.top) * k + pad;
    return (coverV = p.x + 8 > x0 && p.x - 8 < x1 && p.y + 2 > y0 && p.y - 28 < y1);
  }
  L.covers = function (game) { coverT = 0; return covers(game || G(), make()); };
  L.showing = function (game) {
    game = game || G(); var s = game.state, f = OD.Next && OD.Next.forced;
    if (L.later && !(OD.UI && OD.UI.isOpen && OD.UI.isOpen()) && game.mode === 'play') startCheer();      // done in a window (the stall, the forge): shown once it closes
    var cheer = L.cheer && performance.now() < L.cheer.until; if (!cheer) L.cheer = null;
    if (!s || game.mode !== 'play' || game.cutscene || (!L.on(s) && !cheer) || (OD.Bot && OD.Bot.active)) return false;
    if (OD.UI && OD.UI.isOpen && OD.UI.isOpen()) return false;
    if (f && game.time < f.until && s.area === f.area) return false;          // the green leaf was asked for: its hint shows
    return true;
  };
  L.sub = function (game) {            // the day-1 / Little Farmers tip that fits this goal, as a second line
    var cur = L.current(game.state), r = tip0 ? tip0.call(OD.Tutorial, game) : null;
    var fits = { plant: /tipPick(Hoe|Seeds)|tipPlant|tipWalk|tipDig/, water: /tipPickCan|tipWater|tipRefill/, feed: /tipCamel/, sleep: /tipSleep/, harvest: /tipHarvest|tipWater|tipPickCan|tipRefill/ };
    if (!r || !cur || r.key === 'nextStep') return null;
    if (r.key === 'tipTired' || (fits[cur.id] && fits[cur.id].test(r.key))) return r;
    return null;
  };
  L.draw = function (game) {
    var c = make(); if (!c) return;
    var show = L.showing(game);
    document.body.classList.toggle('lesson-on', show);
    if (!show) { if (c.classList.contains('show')) c.classList.remove('show'); return; }
    var s = game.state, l = L.get(s), cur = D.steps[l.step], sub = cur ? L.sub(game) : null, esc = OD.esc;
    var subText = sub ? OD.t(sub.key, sub.vars) : (cur && cur.id === 'harvest' && L.target('harvest', s) && !Object.keys(s.plots).some(function (k) { var p = s.plots[k]; return p.crop && (OD.cropRipe(p.crop) || !p.wet); }) ? D.sleepHint : '');
    c.classList.toggle('peek', !L.cheer && covers(game, c));      // v5.1 review 2: the farmer walks under the card: it fades (it stays in its place)
    var key = (L.cheer ? 'C' + L.cheer.text : l.step + '|' + subText) + '|' + s.camel.name + '|' + (OD.isTouch ? 1 : 0);
    if (L.last !== key) {
      L.last = key;
      if (L.cheer) {
        c.innerHTML = '<canvas class="lc-face" width="48" height="48"></canvas><div class="lc-text"><div class="lc-head"><b>' + esc(s.camel.name) + '</b></div><div class="lc-goal">' + esc(L.cheer.text) + '</div></div>';
        c.classList.add('cheer');
      } else {
      c.classList.remove('cheer');
      c.innerHTML = '<canvas class="lc-face" width="48" height="48"></canvas><div class="lc-text">' +
        '<div class="lc-head"><b>' + esc(s.camel.name) + '</b> <span class="lc-n">Lesson ' + (l.step + 1) + ' of ' + D.steps.length + '</span></div>' +
        (l.step === 0 ? '<div class="lc-hello">' + esc(txt(D.hello, s)) + '</div>' : '') +
        '<div class="lc-goal">' + esc(txt(cur.goal, s)) + '</div>' + (subText ? '<div class="lc-sub">' + esc(subText) + '</div>' : '') +
        '<div class="lc-btns">' + (cur.show && OD.Bot ? '<button type="button" class="btn primary" data-lc="show">Show me</button>' : '') +
        '<button type="button" class="lc-link" data-lc="skip">Skip this one</button>' +
        '<button type="button" class="lc-link" data-lc="off">' + (l.step === 0 ? 'I know how to farm' : 'Stop lessons') + '</button></div></div>';
      }
      var cv = c.querySelector('.lc-face'); if (cv && OD.Art && OD.Art.portrait) OD.Art.portrait(cv.getContext('2d'), 'camel');
    }
    if (!c.classList.contains('show')) c.classList.add('show');
  };

  /* ---------- hooks ---------- */
  var tip0 = OD.Tutorial.tip, target0 = OD.Tutorial.target;
  OD.Tutorial.tip = function (game) {
    var cur = game && game.state ? L.current(game.state) : null;
    if (cur && L.showing(game)) return { key: 'lessonTip', vars: { t: txt(cur.goal, game.state) } };
    return tip0.apply(this, arguments);
  };
  OD.Tutorial.target = function (game, key) {
    if (key === 'lessonTip') { var cur = L.current(game.state); if (!cur) return null; var sub = L.sub(game); return sub ? target0.call(this, game, sub.key) : L.target(cur.id, game.state); }
    return target0.apply(this, arguments);
  };
  OD.TEXT.lessonTip = '{t}';

  var hud0 = OD.UI.updateHud, lastCheck = -1;
  OD.UI.updateHud = function (game) {
    var r = hud0.apply(this, arguments);
    if (game && game.state && game.mode === 'play' && !(OD.Bot && OD.Bot.active) && (lastCheck < 0 || Math.abs(game.time - lastCheck) >= L.CHECK_SECS)) { lastCheck = game.time; L.check(game.state); }
    L.draw(game);
    return r;
  };
  var start0 = OD.Game.start;
  OD.Game.start = function (state) {
    var r = start0.apply(this, arguments);
    if (!state && OD.Game.state) OD.Game.state.lessons = L.fresh();          // a new farm: lessons from the first step
    lastCheck = -1; L.last = null;
    return r;
  };
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) {
    var s = from0.apply(this, arguments);
    if (s) s.lessons = L.read(d && d.lessons, s.day);
    return s;
  };

  /* Settings: one tick box (ui.js shows it under Play) */
  L.settingsHtml = function () {
    var s = S(); if (!s || G().mode !== 'play') return '';
    return '<label class="check-row"><input type="checkbox" data-set="camelLessons"' + (L.on(s) ? ' checked' : '') + '> Camel lessons (' + OD.esc(s.camel.name) + ' shows you how to farm)</label>';
  };
  L.onSet = function (k, el) { if (k !== 'camelLessons') return false; L.set(el.checked); return true; };
})(window.OD);
