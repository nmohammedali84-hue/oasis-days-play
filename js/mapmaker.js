/* Oasis Days — v5.7 "The Map Maker": Wren rests on the Oasis Path from day 8. Four pages of her map flew away; one page a day:
 * talk (a drawing with a red cross) -> find the page -> the small job on its back -> back to Wren. In the evening she shows the finished map and gives one for the farm.
 *   SAVE   s.mapper = { told, met, n (pages brought back), asked, found, did, base, next (day of the next page), done (day), letter, wait (her morning line is still to be said) }. Older farms start at the beginning. */
(function (OD) {
  'use strict';
  var M = OD.Mapper = {}, D = OD.MAPMAKER, A = OD.ArtMap, UI = OD.UI, TS = OD.TILE, T = OD.MapT, W = D.wren, MAX = D.pages.length;
  function G() { return OD.Game; }
  function S() { return G() && G().state; }
  function E(x) { return OD.esc(String(x)); }
  function say(t, cls) { UI.toast('plain', { t: t }, cls); }
  function save() { if (OD.Save) OD.Save.request('mapper'); }

  M.fresh = function () { return { told: false, met: false, n: 0, asked: false, found: false, did: false, base: 0, next: 0, done: 0, letter: false, wait: false }; };
  M.read = function (d) {
    var r = M.fresh(); if (!d || typeof d !== 'object') return r;
    function num(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }
    r.n = num(d.n, MAX); r.met = d.met === true || r.n > 0; r.told = d.told === true || r.met; r.next = num(d.next, 1e6); r.base = num(d.base, 1e9);
    if (r.n < MAX) { r.found = r.met && d.found === true; r.asked = r.found || r.met && d.asked === true; r.did = r.found && d.did === true; r.wait = r.n > 0 && d.wait === true; }
    else { r.done = num(d.done, 1e6); r.letter = r.done > 0 && d.letter === true; }
    return r;
  };
  M.get = function (s) { s = s || S(); if (!s.mapper) s.mapper = M.fresh(); return s.mapper; };
  M.here = function (s) { var c = M.get(s); return c.told && (!c.done || s.day <= c.done); };      // the morning after the last evening she walks on
  M.page = function (s) { return D.pages[M.get(s).n] || null; };
  function locked(p) { return p.area === 'falaj' && !OD.Chapters.unlocked('falaj'); }
  M.crops = function (s) { var n = 0; OD.CROP_ORDER.forEach(function (c) { n += OD.Inv.carried(s, c); }); return n; };
  M.jobDone = function (s) { var c = M.get(s), j = M.page(s).job; return j.type === 'visit' ? c.did : j.type === 'bring' ? M.crops(s) >= j.n : (s.stats.farmPhotos || 0) > c.base; };
  /* none | meet | rest (a page a day) | locked | ask | find | job | back | evening | done */
  M.stage = function (s) {
    var c = M.get(s), p = M.page(s);
    if (!c.told) return 'none'; if (!c.met) return 'meet'; if (c.done) return 'done'; if (!p) return 'evening';
    if (c.found) return M.jobDone(s) ? 'back' : 'job'; if (c.asked) return 'find';
    return s.day < c.next ? 'rest' : locked(p) ? 'locked' : 'ask';
  };

  /* ---------- where the page lies ---------- */
  var at = null;
  function free(s, a, x, y) {
    var t = a.get(x, y); if (t !== T.SAND && t !== T.GRASS || a.solid(x, y) || a.id === 'farm' && OD.Decor.at(x, y)) return false;
    return !(a.id === W.area && x === W.x && y === W.y) && !s.pickups.some(function (q) { return (q.area || 'path') === a.id && q.x === x && q.y === y; }) && !OD.TREASURE2.finds.some(function (f) { return f.spot.area === a.id && f.spot.x === x && f.spot.y === y; });
  }
  M.spot = function (s) {
    if (M.stage(s) !== 'find') return null;
    var p = M.page(s), a = OD.Areas[p.area], x, y; if (at && at.area === p.area && free(s, a, at.x, at.y)) return at;
    function ok(x, y) { return free(s, a, x, y) && a.reachable(x, y); }
    at = null; p.spots.some(function (q) { if (ok(q[0], q[1])) at = { area: p.area, x: q[0], y: q[1] }; return at; });
    for (y = 1; y < a.h - 1 && !at; y++) for (x = 1; x < a.w - 1 && !at; x++) if (ok(x, y)) at = { area: p.area, x: x, y: y };
    return at;
  };

  /* ---------- the Use button ---------- */
  M.hint = function (tg) {
    var s = S(), P = G().player; if (!s) return null;
    if (s.area === W.area && tg.x === W.x && tg.y === W.y && M.here(s)) return 'hintWren';
    var q = M.spot(s); if (q && q.area === s.area && (tg.x === q.x && tg.y === q.y || Math.floor(P.x / TS) === q.x && Math.floor(P.y / TS) === q.y)) return 'hintPage';
    return s.area === 'farm' && OD.Decor.at(tg.x, tg.y) === 'mapstand' ? 'hintWrenMap' : null;
  };
  M.use = function (tg) {
    var h = M.hint(tg); if (!h) return null;
    if (h === 'hintWren') { M.talk(); return 'wren'; }
    if (h === 'hintPage') { M.pick(); return 'page'; }
    OD.Audio.play('click'); M.openMap(); return 'map';
  };
  M.pick = function () {
    var s = S(), c = M.get(s), q = M.spot(s), p = M.page(s); if (!q) return false;
    c.found = true; c.did = false; c.base = s.stats.farmPhotos || 0; at = null; OD.Audio.play('pickup'); G().burst({ x: q.x, y: q.y }, ['#fff6c0', '#8fc0c8'], 10, -1); save();
    UI.open('mapper', '<h2>You found a page!</h2>' + side(p, '<p><b>' + E(p.title) + '</b></p><p>On the back, Wren wrote:</p><p class="talk-text">“' + E(p.job.ask) + '”</p>') + '<div class="row">' + UI.btn('close', 'ok', 'primary') + '</div>'); paint();
    return true;
  };

  /* ---------- windows ---------- */
  function side(p, text, mark) { var a = OD.Areas[p.area], k = a.w > 20 ? 12 : 19; return '<div class="map-side"><canvas data-sketch="' + p.area + (mark ? ':1' : '') + '" role="img" aria-label="A drawing of ' + E(p.name) + (mark ? ' with a red cross' : '') + '" width="' + a.w * k + '" height="' + a.h * k + '"></canvas><div>' + text + '</div></div>'; }
  function paint() {
    document.querySelectorAll('#modal-box canvas[data-sketch]').forEach(function (cv) { var q = cv.getAttribute('data-sketch').split(':'), g = cv.getContext('2d'); A.sketch(g, q[0], 0, 0, cv.width / OD.Areas[q[0]].w, q[1] ? M.spot(S()) : null); });
    var m = document.querySelector('#modal-box canvas[data-wrenmap]'); if (m) A.map(m.getContext('2d'), M.get().n, S().farmerName || 'a good farmer');
  }
  function mapHTML() { return '<canvas data-wrenmap="1" class="wren-map" role="img" aria-label="Wren\'s map of the oasis" width="640" height="330"></canvas>'; }
  /* the map with the words below it (beside it on a phone) */
  function show(text, buttons, big) { return '<div class="wren-show' + (big ? ' big' : '') + '">' + mapHTML() + '<div>' + text + '<div class="row">' + buttons + '</div></div></div>'; }
  var bye = UI.btn('close', 'close', 'primary');
  function head(t) { return '<div class="fam-head">' + UI.portrait('wren') + '<div><h2>Wren</h2><p class="sub">' + E(t) + '</p></div></div>'; }
  function btn(arg, label, off) { return UI.btn('mapper', '', 'primary', arg, !!off, null, label); }
  M.openMap = function () { UI.open('wrenmap', show('<h2>Wren\'s map</h2>', bye, true)); paint(); };
  M.talk = function () {
    var s = S(), c = M.get(s), st = M.stage(s), p = M.page(s), html, b = ''; if (!M.here(s)) return false; OD.Audio.play('talk');
    if (st === 'meet') { UI.openScene(D.meet.map(function (l) { return ['wren', l]; }), 'The map maker', function () { c.met = true; save(); M.talk(); }); return true; }
    if (st === 'evening' && s.minute >= D.evening * 60) { UI.openScene(D.end.map(function (l) { return ['wren', l]; }), 'An evening with Wren', M.finish); return true; }
    if (st === 'ask') { c.asked = true; c.wait = false; save(); st = 'find'; }
    if (st === 'find') html = head(p.clue) + side(p, '<p>Look where the red cross is.</p><p class="small">Page ' + (c.n + 1) + ' of ' + MAX + '</p>', true);
    else if (st === 'job' || st === 'back') {
      html = head(st === 'back' ? (p.job.type === 'bring' ? 'My page! And you have food with you?' : 'My page! And you did what I wrote on the back?') : 'My page! Did you read the back of it?') + '<div class="fam-task' + (st === 'back' ? ' done' : '') + '"><b>' + E(p.job.ask) + '</b>' + (p.job.type === 'bring' ? ' <span class="small">' + Math.min(p.job.n, M.crops(s)) + ' of ' + p.job.n + ' in your bag</span>' : '') + '</div>';
      b = btn('give', p.job.type === 'bring' ? 'Give the page and ' + p.job.n + ' crops' : 'Give her the page', st !== 'back');
    } else { UI.open('mapper', show(head(st === 'rest' ? 'I am drawing now. Come back tomorrow for the next page!' : st === 'locked' ? 'The last page is up in the Falaj valley, but the road is still closed. Finish your missions on the Little Farm, and it opens. I can wait.' : st === 'evening' ? 'All my pages are back! Come to me this evening, after ' + D.evening + ':00. I have something for you.' : 'The map stand is yours. You find it in the Menu, under Decorate my farm. Goodbye, my friend!'), bye)); paint(); return true; }
    UI.open('mapper', html + '<div class="row">' + b + UI.btn('close', 'close', b ? '' : 'primary') + '</div>'); paint(); return true;
  };
  function takeCrops(s, n) { OD.CROP_ORDER.filter(function (k) { return OD.Inv.carried(s, k) > 0; }).sort(function (a, b) { return OD.Inv.carried(s, b) - OD.Inv.carried(s, a); }).forEach(function (k) { if (n > 0) n -= OD.Inv.takeCarried(s, k, n); }); }
  M.give = function () {
    var s = S(), c = M.get(s), p = M.page(s); if (M.stage(s) !== 'back') return false;
    if (p.job.type === 'bring') takeCrops(s, p.job.n);
    c.n++; c.asked = c.found = c.did = false; c.next = s.day + 1; s.coins += D.pay; G().stat('earned', D.pay); G().stat('mapPages'); OD.Level.add(s, 10); OD.Audio.play('chime'); UI.refreshHotbar(); save();
    UI.open('mapper', show(head(p.thanks) + '<p class="small">Wren gives you ' + D.pay + ' coins.</p>', bye)); paint(); return true;
  };
  M.finish = function () {
    var s = S(), c = M.get(s); if (M.stage(s) !== 'evening') return false;
    c.done = s.day; OD.Level.add(s, 25); OD.Audio.play('celebrate'); save();
    UI.open('wrenmap', show('<h2>The map of the oasis</h2><p class="sub">One for your farm! You find it in the Menu, under Decorate my farm.</p>', bye)); paint(); return true;
  };
  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) { if (a !== 'mapper') return extra0 ? extra0(a, arg) : false; if (arg === 'give' && !M.give()) M.talk(); return true; };

  /* ---------- the next step: the side panel and the H key ---------- */
  M.line = function (s) {
    var p = M.page(s), st = M.stage(s);
    return st === 'meet' ? 'Say hello to the traveller on the Oasis Path' : st === 'ask' ? 'Ask Wren about the next page' : st === 'find' ? 'Find Wren\'s page: ' + p.name : st === 'job' ? 'For Wren: ' + p.job.short.replace('Bring Wren', 'bring') : st === 'back' ? 'Bring the page to Wren on the Oasis Path' : st === 'evening' ? 'Visit Wren after ' + D.evening + ':00' : '';
  };
  M.trackerRow = function (s) { var l = M.line(s); return l ? '<div class="tr-row fest-row"><span class="tr-text">🗺 ' + E(l) + '</span></div>' : ''; };
  var step0 = OD.Next.step;
  OD.Next.step = function () {
    var r = step0.apply(this, arguments), s = S(); if (!r || !s || !/^(Clear more weeds|A good day!)/.test(r.text)) return r;      // only when the farm has nothing more to do
    var l = M.line(s), q = M.spot(s), st = M.stage(s), to = st === 'find' ? q : st === 'job' ? (M.page(s).job.type === 'visit' ? M.page(s).job : null) : W; if (!l || /^A good/.test(r.text) && st !== 'evening' && st !== 'job') return r;
    return { text: l + '.', target: to && to.area === s.area ? { x: to.x * TS + 8, y: to.y * TS + 8 } : null };
  };

  /* ---------- she is solid; a visit job is done by standing there ---------- */
  (function () {
    var a = OD.Areas[W.area], solid0 = a.solid;
    a.solid = function (x, y) {
      var s = S();
      if (x === W.x && y === W.y && s && s.mapper && G().mode === 'play' && M.here(s)) {
        var P = G().player, b = P && P.box, px = x * TS, py = y * TS;
        if (!(P && b && s.area === a.id && P.x + b.hw > px && P.x - b.hw < px + TS && P.y + b.bottom > py && P.y - b.top < py + TS)) return true;      // a farmer who stood here can walk out
      }
      return solid0(x, y);
    };
  })();
  M.tick = function () {
    var s = S(), g = G(); if (!s || g.mode !== 'play' || UI.isOpen() || M.stage(s) !== 'job') return;
    var j = M.page(s).job, P = g.player; if (j.type !== 'visit' || s.area !== j.area || j.from && s.minute < j.from * 60) return;
    if (Math.abs(P.x / TS - j.x - 0.5) > j.r || Math.abs(P.y / TS - j.y - 0.5) > j.r) return;
    M.get(s).did = true; OD.Audio.play('chime'); say(j.seen + ' Tell Wren!', 'good'); save();
  };
  var update0 = OD.Game.update;
  OD.Game.update = function () { var r = update0.apply(this, arguments); M.tick(); return r; };
  M.sprites = function (ctx, area, t, push) {
    var s = S(); if (!s || G().mode !== 'play') return; var q = M.spot(s);
    if (area.id === W.area && M.here(s)) push(W.y * TS + 13, function () { A.camp(ctx, W.x * TS, W.y * TS, t); });
    if (q && q.area === area.id) push(q.y * TS + 12, function () { A.page(ctx, q.x * TS, q.y * TS, t); });
  };
  var lights0 = OD.World.extraLights;
  OD.World.extraLights = function (area, s) { var out = lights0.apply(this, arguments) || []; return s && s.mapper && area && area.id === W.area && M.here(s) ? out.concat([{ x: W.x * TS + 17, y: W.y * TS + 8, r: 34, k: 0.9 }]) : out; };

  /* ---------- hooks: a new farm, older saves, a new morning ---------- */
  var start0 = OD.Game.start;
  OD.Game.start = function (state) { at = null; var r = start0.apply(this, arguments), s = S(); if (s && (!state || !s.mapper)) s.mapper = M.fresh(); return r; };
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) { var s = from0.apply(this, arguments); if (s) s.mapper = M.read(d && d.mapper); return s; };
  M.morning = function (s, busy) {
    var c = M.get(s); at = null;
    if (!c.told) { if (s.day >= D.openDay) { c.told = true; return [['wrenCame', null, 'good']]; } return []; }
    if (c.done && !c.letter && s.day >= c.done + D.letterDays) { c.letter = true; return [['wrenLetter', null, 'good']]; }
    if (!c.n || s.day < c.next || M.stage(s) !== 'ask' && M.stage(s) !== 'locked') return [];
    if (s.day === c.next) c.wait = true;
    if (!c.wait || busy || M.stage(s) === 'locked') return [];      // a warning about the farm comes first, and a closed road: she says it on a later morning
    c.wait = false; return [['wrenPage', null, '']];
  };
  var day0 = OD.Game.newDay;
  OD.Game.newDay = function () { var news = day0.apply(this, arguments); return news.concat(M.morning(S(), news.some(function (n) { return n[2] === 'warn'; }))); };
})(window.OD);
