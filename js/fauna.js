/* Oasis Days — v1.8.1 "Life Around the Farm": the flock of sheep, the crows and the scarecrows.
 * Numbers: js/data-fauna.js. Mezyona's own day is in js/camel.js, the small birds and the birds
 * circling high are in js/life.js. Windows (the scarecrow, old cloth at the souq): js/ui-fauna.js.
 *
 *   The flock: your own sheep (OD.Ranch.pos) lead; Uncle Saeed's sheep and lambs (Fauna.wild)
 *     follow. 09:00 out through the pen gate (it opens for them, v3.0) to graze by Mezyona's shelter, back at sunset, sleep
 *     in a cluster at night, huddle in the pen in rain and sandstorms. They step gently away from
 *     you, but let you come close after a moment (to pet them).
 *   Crows circle the fields and try to come down; inside a scarecrow's area (5 tiles) they caw
 *     and turn away, and land only outside it (fence posts, palm tops, rocks, the field edge).
 *   Nothing here ever touches a crop, the soil or an animal's numbers. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, FA = OD.FAUNA, F = FA.flock, CR = FA.crows;
  var Fauna = OD.Fauna = { wild: [], crows: [], landings: [], turnedAway: 0, bleatT: 4, trail: {} };
  function S() { return OD.Game.state; }
  function farm() { return OD.Areas.farm; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(r) { return rnd(r[0], r[1]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hour(s) { return s.minute / 60; }
  /* v3.0: weather every animal hides from (the sheep also mind light rain, see bad) */
  Fauna.harsh = function () { return !!OD.Weather && (OD.Weather.is('heavyRain') || OD.Weather.is('sandstorm')); };
  /* v3.0: the hot middle of a hot or sunny day */
  Fauna.heat = function (s) { var H = FA.camel.shade, h = hour(s); return h >= H.from && h < H.to && H.weather.indexOf(OD.Weather.today()) >= 0; };
  function bad() { return !!OD.Weather && (OD.Weather.rainy() || OD.Weather.is('sandstorm')); }
  function px(tx, ty) { return { x: tx * TS + 8, y: ty * TS + 12 }; }
  Fauna.reset = function () { Fauna.wild = []; Fauna.crows = []; Fauna.landings = []; Fauna.trail = {}; Fauna.turnedAway = 0; };

  /* ---------------- a path over the farm tiles (4 directions, never through an exit) ---------------- */
  Fauna.path = function (area, fx, fy, tx, ty, through) {
    var T = OD.MapT, W = area.w, H = area.h, prev = {}, q = [[fx, fy]], k0 = fx + ',' + fy;
    function ok(x, y) { if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false; var t = area.get(x, y); if (through && through(x, y, t)) return true; return t !== T.EXIT && !area.solid(x, y); }
    prev[k0] = null;
    while (q.length) {
      var c = q.shift();
      if (c[0] === tx && c[1] === ty) {
        var out = [], k = tx + ',' + ty;
        while (k && k !== k0) { var p = k.split(','); out.unshift([+p[0], +p[1]]); k = prev[k]; }
        return out;
      }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = c[0] + d[0], y = c[1] + d[1], kk = x + ',' + y;
        if (prev[kk] !== undefined || !ok(x, y)) return;
        prev[kk] = c[0] + ',' + c[1]; q.push([x, y]);
      });
    }
    return null;
  };

  /* ================= scarecrows ================= */
  Fauna.scarecrows = function (s) { s = s || S(); return (s && s.ranch && s.ranch.scarecrows) || []; };
  Fauna.scarecrowAt = function (x, y, s) { return Fauna.scarecrows(s).some(function (q) { return q.x === x && q.y === y; }); };
  Fauna.scarePos = function (q) { return { x: q.x * TS + 8, y: q.y * TS + 12 }; };
  /* is this point (pixels) inside a scarecrow's area? */
  Fauna.inScare = function (x, y, s) {
    var R = CR.scareTiles * TS;
    return Fauna.scarecrows(s).some(function (q) { var c = Fauna.scarePos(q); return Math.hypot(x - c.x, y - c.y) < R; });
  };
  var fa0 = OD.Areas.farm, solid0 = fa0.solid;
  fa0.solid = function (x, y) { return (OD.Game && OD.Game.state && Fauna.scarecrowAt(x, y)) || solid0.call(this, x, y); };   // you walk around them
  Fauna.canPlace = function (x, y) {
    var s = S(), fa = farm(), T = OD.MapT, t = fa.get(x, y), p = OD.Game.player;
    if (s.area !== 'farm' || !fa.inside(x, y) || (t !== T.SAND && t !== T.GRASS) || solid0.call(fa, x, y) || Fauna.scarecrowAt(x, y)) return false;
    if (s.plots[x + ',' + y] || s.debris[x + ',' + y] || OD.Game.pickupAt(x, y)) return false;
    if (p && p.tile && p.tile().x === x && p.tile().y === y) return false;
    var ms = fa.manureSpot; if (ms && ms.x === x && ms.y === y) return false;
    var ch = fa.camelHome; if (ch && Math.abs(ch.x - x) <= 1 && Math.abs(ch.y - y) <= 1) return false;
    if (F.gateRoute.some(function (q) { return Math.abs(q[0] - x) <= 1 && q[1] === y; })) return false;          // v3.0: the flock's way through the gate
    var sh = FA.camel.shade.spot; if (sh[0] === x && sh[1] === y) return false;          // v3.0: her place in the shade
    // never in a narrow passage (it would block your way): 3 of the 4 sides must be open
    var open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) { return !fa.solid(x + d[0], y + d[1]); }).length;
    return open >= 3;
  };
  Fauna.place = function (x, y) {
    var s = S(), r = s.ranch;
    if (r.items.scarecrow < 1) { OD.UI.toast('scarecrowNone', null, 'warn'); return 'none'; }
    if (r.scarecrows.length >= FA.scarecrow.max) { OD.UI.toast('scarecrowMax', null, 'warn'); return 'none'; }
    if (!Fauna.canPlace(x, y)) { OD.UI.toast('scarecrowNoRoom', null, 'warn'); return 'none'; }
    r.items.scarecrow--; r.scarecrows.push({ x: x, y: y });
    OD.Game.player.actT = 1; OD.Audio.play('stepWood'); OD.Audio.play('bag');
    OD.UI.toast('scarecrowPlaced', null, 'good'); OD.UI.refreshHotbar();
    if (OD.Save) OD.Save.request('scarecrow');
    return 'scarecrow';
  };
  Fauna.take = function (x, y) {
    var s = S(), r = s.ranch, i = -1;
    r.scarecrows.forEach(function (q, k) { if (q.x === x && q.y === y) i = k; });
    if (i < 0) return 'none';
    r.scarecrows.splice(i, 1); r.items.scarecrow++;
    OD.Audio.play('bag'); OD.UI.toast('scarecrowTaken', null, 'good'); OD.UI.refreshHotbar();
    if (OD.Save) OD.Save.request('scarecrow');
    return 'scarecrow-taken';
  };
  Fauna.make = function () {
    var s = S(), r = s.ranch, c = FA.scarecrow.cost;
    if (s.materials.wood < c.wood || r.items.cloth < c.cloth) return false;
    s.materials.wood -= c.wood; r.items.cloth -= c.cloth; r.items.scarecrow++;
    OD.Audio.play('stepWood'); OD.Audio.play('bag'); OD.UI.refreshHotbar();
    return true;
  };
  Fauna.buyCloth = function () {
    var s = S(), p = FA.scarecrow.clothPrice;
    if (s.coins < p) return 'coins';
    s.coins -= p; s.ranch.items.cloth++; OD.Audio.play('coinBuy');
    return 'ok';
  };

  /* the farm starts with one scarecrow; older saves get it too */
  var def0 = OD.Ranch.defaults, read0 = OD.Ranch.read;
  OD.Ranch.defaults = function () {
    var r = def0.apply(this, arguments);
    r.items.cloth = 0; r.items.scarecrow = 0;
    r.scarecrows = FA.scarecrow.start.map(function (q) { return { x: q.x, y: q.y }; });
    return r;
  };
  OD.Ranch.read = function (d) {
    var r = read0.apply(this, arguments), fa = farm(), T = OD.MapT;
    if (d && Array.isArray(d.scarecrows)) {
      var seen = {};
      r.scarecrows = d.scarecrows.filter(function (q) {
        if (!q || typeof q.x !== 'number' || typeof q.y !== 'number') return false;
        var x = q.x | 0, y = q.y | 0, t = fa.get(x, y), k = x + ',' + y;
        if ((t === T.COMPOST || t === T.STANDPOST || t === T.WORKPOST) && !seen[k]) { seen[k] = true; r.items.scarecrow++; return false; }      // v4.2: the pit (v4.6 the stand post, v4.7 the workshop post) stands there now; you carry it again
        if (seen[k] || !fa.inside(x, y) || (t !== T.SAND && t !== T.GRASS)) return false;
        seen[k] = true; return true;
      }).slice(0, FA.scarecrow.max).map(function (q) { return { x: q.x | 0, y: q.y | 0 }; });
    }
    return r;
  };

  /* "use": a scarecrow opens its window; with the scarecrow item you place one or pick one up */
  var hint0 = OD.Ranch.hint, use0 = OD.Ranch.use;
  function busy(tg) { var G = OD.Game; return G.pickupAt(tg.x, tg.y) || G.npcAt(tg.x, tg.y) || G.camelNear(); }
  OD.Ranch.hint = function (tg, t, item) {
    var s = S(), sc = item && item.kind === 'scarecrow';
    if (s.area === 'farm' && Fauna.scarecrowAt(tg.x, tg.y)) return sc ? 'hintTakeScarecrow' : 'hintScarecrow';
    var h = hint0.apply(this, arguments);
    if (h || !sc || busy(tg)) return h;
    return s.area === 'farm' && Fauna.canPlace(tg.x, tg.y) ? 'hintPlaceScarecrow' : null;
  };
  OD.Ranch.use = function (tg, t, item) {
    var s = S(), sc = item && item.kind === 'scarecrow';
    if (s.area === 'farm' && Fauna.scarecrowAt(tg.x, tg.y)) {
      if (sc) return Fauna.take(tg.x, tg.y);
      OD.UI.openScarecrow(tg.x, tg.y); return 'scarecrow-window';
    }
    var r = use0.apply(this, arguments);
    if (r || !sc || busy(tg)) return r;
    if (s.area !== 'farm') { OD.UI.toast('scarecrowHere'); return 'look'; }
    return Fauna.place(tg.x, tg.y);
  };

  /* ================= the flock ================= */
  function pen() { return farm().sheepPen; }
  function inPen(M) { var b = pen(); return M.x >= b.x0 * TS && M.x <= (b.x1 + 1) * TS && M.y >= b.y0 * TS && M.y <= (b.y1 + 1) * TS; }
  Fauna.inPen = inPen;
  /* v1.9.6: gateOpen and grazeOut both false = the flock grazes INSIDE the pen */
  /* v3.0: the flock goes out to graze when the gate is open for good or opens for them (OD.RANCH.grazeOut) */
  Fauna.goesOut = function () { return !!(OD.RANCH.gateOpen || OD.RANCH.grazeOut); };
  function grazeArea() { return Fauna.goesOut() ? F.graze : pen(); }
  Fauna.grazeArea = grazeArea;
  Fauna.inGraze = function (M) { var g = grazeArea(); return M.x >= g.x0 * TS && M.x <= (g.x1 + 1) * TS && M.y >= g.y0 * TS && M.y <= (g.y1 + 1) * TS; };
  function penSpot() { var b = pen(); return { x: rnd(b.x0 + 0.3, b.x1 + 0.7) * TS, y: rnd(b.y0 + 0.6, b.y1 + 0.9) * TS }; }
  function clusterSpot(i, tight) {
    var a = i * 2.4, r = (tight ? 5 : 7) * Math.sqrt(i + 0.5);
    return { x: F.sleepSpot[0] * TS + Math.cos(a) * r, y: F.sleepSpot[1] * TS + Math.sin(a) * r * 0.55 };
  }
  function grazeSpot(near) {
    var g = grazeArea(), fa = farm();
    for (var k = 0; k < 20; k++) {
      var x = near ? clamp(Math.floor(near.x / TS + rnd(-2.5, 2.5)), g.x0, g.x1) : Math.floor(rnd(g.x0, g.x1 + 1)), y = near ? clamp(Math.floor(near.y / TS + rnd(-1.5, 1.5)), g.y0, g.y1) : Math.floor(rnd(g.y0, g.y1 + 1));
      if (!fa.solid(x, y)) return { x: x * TS + rnd(4, 12), y: y * TS + rnd(9, 14) };
    }
    return Fauna.goesOut() ? px(23, 4) : penSpot();
  }
  /* everyone in the flock, the leader first: your sheep, then Uncle Saeed's sheep, then lambs */
  Fauna.flock = function (s) {
    s = s || S(); var out = [];
    if (!s || !s.ranch) return out;
    OD.Ranch.list(s, 'pen').forEach(function (a) { var P = OD.Ranch.pos[a.id]; if (P) out.push(P); });
    return out.concat(Fauna.wild.filter(function (w) { return !w.lamb; })).concat(Fauna.wild.filter(function (w) { return w.lamb; }));
  };
  Fauna.leader = function (s) { var f = Fauna.flock(s).filter(function (m) { return !m.lamb; }); return f[0] || null; };
  function ensureWild(s) {
    var own = OD.Ranch.list(s, 'pen').length, n = clamp(F.flockSize - own, F.wildAdults[0], F.wildAdults[1]);
    var adults = Fauna.wild.filter(function (w) { return !w.lamb; });
    if (adults.length === n && Fauna.wild.length === n + F.lambs) return;
    Fauna.wild = [];
    for (var i = 0; i < n + F.lambs; i++) {
      var lamb = i >= n, sp = penSpot();
      Fauna.wild.push({ id: 'w' + i, wild: true, lamb: lamb, mother: lamb ? (i - n) % n : -1, x: sp.x, y: sp.y, facing: i % 2 ? 'left' : 'right', mode: 'idle', walkT: 0, ph: Math.random() * 6 });
    }
  }
  function onFree(x, y) { return !farm().solid(Math.floor(x / TS), Math.floor((y - 4) / TS)); }
  function walk(M, gx, gy, speed, dt, through) {
    var dx = gx - M.x, dy = gy - M.y, d = Math.hypot(dx, dy), sp = speed * TS * dt;
    if (d <= 0.6) return true;
    var ox = M.x, oy = M.y;
    M.x += dx / d * Math.min(sp, d); M.y += dy / d * Math.min(sp, d);
    // v3.0: grazing outside they walk around the palm and the coop (slide along it; stuck = stay here)
    if (!through && onFree(ox, oy) && !onFree(M.x, M.y)) {
      if (onFree(M.x, oy) && Math.abs(dx) > 1) M.y = oy; else if (onFree(ox, M.y) && Math.abs(dy) > 1) M.x = ox; else { M.x = ox; M.y = oy; return true; }
    }
    if (OD.Motion) OD.Motion.face(M, dx); else if (Math.abs(dx) > 0.4) M.facing = dx < 0 ? 'left' : 'right';
    M.walkT = (M.walkT || 0) + dt;
    return d - sp <= 0.6;
  }
  function trailOf(M, t) {
    var tr = Fauna.trail[M.id] || (Fauna.trail[M.id] = []);
    if (!tr.length || t - tr[tr.length - 1].t > 0.2) { tr.push({ x: M.x, y: M.y, t: t }); if (tr.length > 6) tr.shift(); }
    return tr;
  }
  /* where the flock wants to be at this hour and in this weather: 'out' or 'pen' */
  Fauna.wants = function (s) { var h = hour(s); return !bad() && h >= F.outHour && h < F.backHour ? 'out' : 'pen'; };
  /* is this one outside with the flock (grazing, or on the way through the gate)? */
  Fauna.abroad = function (M) {
    if (!Fauna.goesOut()) return false;
    if (M.lamb) { if (!inPen(M) && OD.Pen.roam(M)) return true; M = Fauna.wild[M.mother] || M; }          // a lamb still on its way home walks in by itself
    return !!M.fl && (M.fl.where === 'out' || !!M.fl.route);
  };
  /* on its way through the gate right now (the gate stands open) */
  Fauna.passing = function (s) { return Fauna.goesOut() && Fauna.flock(s).some(function (m) { var gy = pen().gate.y * TS; return m.fl && m.fl.route || m.lamb && m.y > gy && m.y < gy + TS + 8 && !Fauna.inGraze(m); }); };
  /* v3.0: you were away, slept or loaded a farm: everyone already stands where the hour and the weather put them */
  function settle(s) {
    var h = hour(s), night = h >= F.nightHour || h < F.morningHour, want = Fauna.wants(s), L = Fauna.leader(s);
    Fauna.flock(s).forEach(function (m, i) {
      if (!m.fl) return;
      var mom = m.lamb ? Fauna.wild[m.mother] : null;
      var q = mom ? { x: mom.x + 6, y: mom.y + 2 } : (want === 'out' ? grazeSpot(m === L ? null : L) : (night || bad() ? clusterSpot(i, !night) : penSpot()));
      m.x = q.x; m.y = q.y; m.target = null; m.fl.where = want; m.fl.route = null; m.fl.grazeUntil = 0; m.fl.follow = false;
      Fauna.trail[m.id] = [];
      if (mom) { keepNear(m, mom); if (!onFree(m.x, m.y)) { m.x = mom.x; m.y = mom.y; } }
    });
  }
  /* v3.0: a lamb beside its grazing mother stays on the grazing ground too */
  function held(x, y, b) { return { x: clamp(x, b.x0 * TS + 4, (b.x1 + 1) * TS - 4), y: clamp(y, b.y0 * TS + 8, (b.y1 + 1) * TS - 2) }; }
  function keepNear(M, mom, dt) {
    if (!Fauna.goesOut() || !mom.fl || mom.fl.where !== 'out' || mom.fl.route) return;
    var q = held(M.x, M.y, F.graze), lim = dt ? 1.8 * TS * dt : 1e9;                // walks over, never a jump
    M.x += clamp(q.x - M.x, -lim, lim); M.y += clamp(q.y - M.y, -lim, lim);
  }
  /* one step for one member of the flock; returns true when the flock moved it this frame */
  function step(M, idx, order, dt, game) {
    var s = game.state, h = hour(s), t = game.time, p = game.player;
    var fl = M.fl || (M.fl = { where: inPen(M) ? 'pen' : 'out', route: null, delay: 0, off: { x: rnd(-1, 1) * F.spread * TS, y: rnd(-0.6, 0.6) * F.spread * TS }, shy: 0, calm: 0, next: 0, offT: 0 });
    var night = h >= F.nightHour || h < F.morningHour, storm = bad(), want = Fauna.wants(s);
    M.huddle = storm && !night;
    // a lamb follows its mother everywhere, a little behind her (and hops to catch up)
    if (M.lamb) {
      var mom = Fauna.wild.filter(function (w) { return !w.lamb; })[M.mother];
      if (!mom) return true;
      fl.where = mom.fl ? mom.fl.where : 'pen';
      var dm = Math.hypot(mom.x - M.x, mom.y - M.y);
      // v3.0: the fence is between them: the lamb goes through the gate too, never over the fence
      var gt = pen().gate, gx0 = gt.x * TS + 8, fy = gt.y * TS + 14, inM = M.y > fy, inMom = mom.y > fy;
      if (Fauna.goesOut() && inM !== inMom && dm < 8 * TS) {
        if (Math.abs(M.x - gx0) > 3) walk(M, gx0, inM ? (gt.y + 1) * TS + 12 : gt.y * TS - 4, 1.8, dt, true);
        else walk(M, gx0, inM ? gt.y * TS - 4 : (gt.y + 1) * TS + 12, 1.8, dt, true);
        M.mode = 'hop'; return true;
      }
      if (dm > (Fauna.goesOut() ? 8 * TS : 40)) { M.x = mom.x + 6; M.y = mom.y + 2; Fauna.trail[mom.id] = []; dm = 6; }
      var tr = Fauna.trail[mom.id] && Fauna.trail[mom.id].length ? Fauna.trail[mom.id] : [{ x: mom.x, y: mom.y }], tp = tr[0];
      if (mom.mode === 'sleep') { var cs = { x: mom.x + 7, y: mom.y + 2 }; if (walk(M, cs.x, cs.y, 0.8, dt)) M.mode = 'sleep'; else M.mode = 'walk'; return true; }
      var gx = dm > 12 ? tp.x : mom.x + (M.mother % 2 ? -7 : 7), gy = dm > 12 ? tp.y : mom.y + 3;
      if (!mom.fl || !mom.fl.route) { var lq = held(gx, gy, fl.where === 'out' ? grazeArea() : pen()); gx = lq.x; gy = lq.y; }     // a spot it can really reach
      var arrived = walk(M, gx, gy, dm > 30 ? 1.8 : (dm > 14 ? 1.5 : 0.6), dt);
      keepNear(M, mom, dt);
      M.mode = arrived ? (mom.mode === 'eat' ? 'eat' : 'idle') : (dm > 14 ? 'hop' : 'walk');
      return true;
    }
    trailOf(M, t);
    // your sheep come when you call them, wherever they are
    if (!M.wild && M.comeUntil > t && !(fl.route && !OD.RANCH.gateOpen)) {          // (v3.0: first through the gate, then to you)
      if (fl.where === 'pen' && !fl.route) return false;
      fl.route = null; fl.where = inPen(M) ? 'pen' : 'out';
      var cx = p.x + ((idx % 3) - 1) * 8, cy = p.y + 6, ga = F.graze;
      if (!OD.RANCH.gateOpen) { cx = clamp(cx, ga.x0 * TS + 4, (ga.x1 + 1) * TS - 4); cy = clamp(cy, ga.y0 * TS + 8, (ga.y1 + 1) * TS - 2); }   // v3.0: as far as the grazing ground goes
      if (!walk(M, cx, cy, 1.8, dt)) M.mode = 'walk'; else M.mode = 'idle';
      return true;
    }
    // night: asleep in a cluster in the pen (a sheep still outside is already home after a long sleep)
    if (night) {
      if (fl.where !== 'pen' || fl.route) { var c0 = clusterSpot(idx, false); M.x = c0.x; M.y = c0.y; fl.where = 'pen'; fl.route = null; }
      var cs2 = clusterSpot(idx, false);
      if (Math.hypot(cs2.x - M.x, cs2.y - M.y) > 2) { walk(M, cs2.x, cs2.y, 0.5, dt); M.mode = 'walk'; } else M.mode = 'sleep';
      M.target = null;
      return true;
    }
    // going out / coming home through the gate, one after another behind the leader
    if (fl.route && fl.going !== want) { fl.route = null; fl.where = inPen(M) ? 'pen' : 'out'; }          // v3.0: the weather or the hour turned on the way: straight back
    if (fl.where !== want && !fl.route && !Fauna.goesOut()) {
      // v1.9.6: the gate is closed: "going out" means grazing in the pen, "home" means resting in it (no walk through the gate)
      fl.where = want; fl.next = t + rnd(0, 2); M.target = null; fl.grazeUntil = 0;
    }
    if (fl.where !== want && !fl.route) {
      var R = F.gateRoute.map(function (q) { return px(q[0], q[1]); });
      if (want === 'out') {
        var ge = F.gateRoute[F.gateRoute.length - 1], gq = grazeSpot(order === 0 ? null : (Fauna.leader(s) && Fauna.inGraze(Fauna.leader(s)) ? Fauna.leader(s) : null));
        var gw = Fauna.path(farm(), ge[0], ge[1], Math.floor(gq.x / TS), Math.floor((gq.y - 4) / TS)) || [];
        fl.route = R.concat(gw.slice(0, -1).map(function (q) { return px(q[0], q[1]); })).concat([gq]);
      }
      else {
        var me = { x: Math.floor(M.x / TS), y: Math.floor((M.y - 4) / TS) }, o = F.gateRoute[F.gateRoute.length - 1];
        var way = Fauna.path(farm(), me.x, me.y, o[0], o[1]) || [];
        fl.route = way.map(function (q) { return px(q[0], q[1]); }).concat(R.slice().reverse().slice(1)).concat([storm ? clusterSpot(idx, true) : penSpot()]);
      }
      fl.delay = t + order * 0.8;
      // v3.0: at sunset the ones nearer the gate wait until the leader is ahead of them (in a storm nobody waits)
      var ld = Fauna.leader(s);
      if (want === 'pen' && !storm && ld && ld !== M && ld.fl && ld.fl.route) fl.delay += Math.max(0, ld.fl.route.length - fl.route.length) / F.walkSpeed;
      fl.going = want;
    }
    if (fl.route) {
      if (t < fl.delay) { M.mode = 'idle'; return true; }
      var wp = fl.route[0];
      if (walk(M, wp.x, wp.y, F.walkSpeed, dt, true)) fl.route.shift();
      M.mode = 'walk';
      if (!fl.route.length) { fl.route = null; fl.where = fl.going; fl.next = t + rnd(0, 2); M.target = null; fl.grazeUntil = 0; }
      return true;
    }
    // in the pen: rain or sandstorm -> they huddle together; otherwise your sheep do what they did before (v1.7)
    if (fl.where === 'pen') {
      if (storm) { var hs = clusterSpot(idx, true); M.mode = walk(M, hs.x, hs.y, 0.6, dt) ? 'idle' : 'walk'; return true; }
      if (!M.wild) return false;
      if (!M.target || t > fl.next) { M.target = penSpot(); fl.next = t + 3 + Math.random() * 5; }
      M.mode = walk(M, M.target.x, M.target.y, 0.9, dt) ? 'idle' : 'walk';
      return true;
    }
    // out grazing: step gently away from you, then let you come close for a while
    var dp = p ? Math.hypot(p.x - M.x, p.y - M.y) : 999;
    if (dp < F.shyDist && t > fl.calm) { fl.shy = t + F.shyFor; fl.calm = t + F.shyFor + F.calmFor; }
    if (t < fl.shy && dp > 0.1) {
      walk(M, M.x + (M.x - p.x) / dp * 10, M.y + (M.y - p.y) / dp * 10, 0.8, dt); M.mode = 'walk';
    } else if (order === 0) {
      // the leader: grazes a while, then walks a few steps to fresh grass
      if (!M.target || (fl.grazeUntil && t > fl.grazeUntil)) { M.target = grazeSpot(M); fl.grazeUntil = 0; }
      // once there it grazes on the spot (a little nudge from a neighbour does not make it walk again)
      if (fl.grazeUntil) M.mode = 'eat';
      else { var there = walk(M, M.target.x, M.target.y, F.speed, dt) || Math.hypot(M.target.x - M.x, M.target.y - M.y) < 4; if (there) fl.grazeUntil = t + pick(F.leaderGraze); M.mode = there ? 'eat' : 'walk'; }
    } else {
      var L = Fauna.leader(s) || M;
      if (t > fl.offT) { fl.offT = t + rnd(4, 9); fl.off = { x: rnd(-1, 1) * F.spread * TS, y: rnd(-0.7, 0.7) * F.spread * TS }; }
      var fq = held(L.x + fl.off.x, L.y + fl.off.y, grazeArea()), gx2 = fq.x, gy2 = fq.y, dl = Math.hypot(gx2 - M.x, gy2 - M.y);
      // a loose group: a sheep only walks after the leader when it has drifted away, then grazes again
      if (dl > F.spread * TS * 1.1 && !fl.follow) { fl.follow = true; fl.followT = t; } else if (dl < F.space) fl.follow = false;
      if (fl.follow && t - fl.followT > 4) { fl.follow = false; fl.offT = 0; }          // its spot is taken: settle where it is, choose another spot later
      if (fl.follow) { walk(M, gx2, gy2, dl > 2 * TS ? F.walkSpeed : F.speed * 1.2, dt); M.mode = 'walk'; }
      else M.mode = Math.sin(t * 0.35 + idx * 1.7) > -0.75 ? 'eat' : 'idle';
    }
    var g = grazeArea();
    M.x = clamp(M.x, g.x0 * TS + 4, (g.x1 + 1) * TS - 4); M.y = clamp(M.y, g.y0 * TS + 8, (g.y1 + 1) * TS - 2);
    return true;
  }
  /* called by OD.Ranch.update for each of your sheep (true = the flock moved it) */
  Fauna.flockOwns = function (a, P, i, dt, game) {
    if (a.kind !== 'sheep') return false;
    P.id = P.id || 'own' + a.id;
    var order = Fauna.flock(game.state).indexOf(P);
    return step(P, order, order, dt, game);
  };

  /* ================= crows ================= */
  Fauna.perches = function (s) {
    s = s || S(); var fa = farm(), T = OD.MapT, out = [];
    for (var y = 1; y < fa.h - 1; y++) for (var x = 1; x < fa.w - 1; x++) {
      var t = fa.get(x, y);
      if (t === T.PEN && (x + y) % 3 === 0) out.push({ x: x * TS + 8, y: y * TS + 11, h: 9, kind: 'fence' });
      else if ((t === T.SAND || t === T.GRASS) && !solid0.call(fa, x, y) && !Fauna.scarecrowAt(x, y, s) &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return fa.get(x + d[0], y + d[1]) === T.FIELD; })) out.push({ x: x * TS + 8, y: y * TS + 11, h: 0, kind: 'edge', tx: x, ty: y });
    }
    fa.palms.forEach(function (p) { out.push({ x: p.x * TS + 8, y: p.y * TS + 15, h: 27, kind: 'palm' }); });
    Object.keys(s.debris || {}).forEach(function (k) { if (s.debris[k] === 'rock') { var q = k.split(','); out.push({ x: +q[0] * TS + 8, y: +q[1] * TS + 11, h: 4, kind: 'rock' }); } });
    return out;
  };
  function fieldCentres() { return [px(9, 9.5), px(9, 18.5)]; }
  function newCrow(i) {
    var c = fieldCentres()[i % 2], a = rnd(0, 6.3), r = rnd(40, 70);
    return { id: i, x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.55, z: 44, cx: c.x, cy: c.y, r: r, a: a, sp: rnd(0.35, 0.55) * (i % 2 ? 1 : -1), state: 'circle', timer: pick(CR.circle), dir: 'right', walkT: 0, caw: 0 };
  }
  /* start circling from where the crow is now (no jump) */
  function circleFrom(c) { c.state = 'circle'; c.r = rnd(40, 70); c.a = rnd(0, 6.3); c.cx = c.x - Math.cos(c.a) * c.r; c.cy = c.y - Math.sin(c.a) * c.r * 0.55; c.timer = pick(CR.circle); }
  function cawAt(c, t) { c.caw = t + 0.5; OD.Audio.play('caw'); }
  function choose(c, s) {
    var all = Fauna.perches(s), edges = all.filter(function (q) { return q.kind === 'edge'; });
    if (Math.random() < CR.fieldTry && edges.length) return edges[Math.floor(Math.random() * edges.length)];     // tries to come down on a field
    var safe = all.filter(function (q) { return !Fauna.inScare(q.x, q.y, s); });
    return safe.length ? safe[Math.floor(Math.random() * safe.length)] : null;
  }
  function safePerch(c, s) {
    var safe = Fauna.perches(s).filter(function (q) { return !Fauna.inScare(q.x, q.y, s); });
    safe.sort(function (a, b) { return Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y); });
    return safe.length ? safe[Math.floor(Math.random() * Math.min(5, safe.length))] : null;
  }
  function takeOff(c, t, away) { c.state = 'leave'; c.timer = 1.4; c.vx = away ? away.x : rnd(-1, 1); c.vy = away ? away.y : -0.5; c.target = null; OD.Audio.play('flap'); }
  function crowStep(c, dt, game, out) {
    var s = game.state, t = game.time, p = game.player;
    if (c.state === 'gone') return;
    if (out && c.state !== 'leave' && c.state !== 'away') { takeOff(c, t); c.state = 'away'; }
    if (c.state === 'away') { c.x += (c.vx || 1) * CR.flySpeed * dt; c.y -= 10 * dt; c.z = Math.min(70, c.z + 30 * dt); if (c.x < -30 || c.x > farm().w * TS + 30 || c.z >= 70) c.state = 'gone'; return; }
    if (c.state === 'circle') {
      c.a += c.sp * dt;
      var nx = c.cx + Math.cos(c.a) * c.r, ny = c.cy + Math.sin(c.a) * c.r * 0.55;
      c.dir = nx < c.x ? 'left' : 'right'; c.x = nx; c.y = ny; c.z = 44 + Math.sin(c.a * 2) * 4;
      if ((c.timer -= dt) <= 0) { c.target = choose(c, s); c.turned = false; c.z0 = c.z; c.d0 = c.target ? Math.max(1, Math.hypot(c.target.x - c.x, c.target.y - c.y)) : 1; c.state = c.target ? 'approach' : 'circle'; c.timer = pick(CR.circle); }
      return;
    }
    if (c.state === 'approach') {
      var g = c.target, dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy), sp = CR.flySpeed * dt;
      c.dir = dx < 0 ? 'left' : 'right';
      if (d > sp) { c.x += dx / d * sp; c.y += dy / d * sp; }
      c.z = g.h + (c.z0 - g.h) * Math.min(1, d / c.d0) + (d > 8 ? 4 : 0);
      // a scarecrow's area: caw, turn away and look for somewhere outside it
      if (!c.turned && c.z < 36 && Fauna.inScare(c.x, c.y, s)) {
        c.turned = true; Fauna.turnedAway++; cawAt(c, t);
        var sp2 = safePerch(c, s);
        if (!sp2) { circleFrom(c); return; }
        c.target = sp2; c.z = Math.max(c.z, 30); c.z0 = c.z; c.d0 = Math.max(1, Math.hypot(sp2.x - c.x, sp2.y - c.y));
        return;
      }
      if (d <= sp) {
        if (Fauna.inScare(g.x, g.y, s)) { c.turned = true; c.target = safePerch(c, s); if (!c.target) circleFrom(c); else { c.z0 = c.z + 6; c.d0 = Math.max(1, Math.hypot(c.target.x - c.x, c.target.y - c.y)); } return; }
        c.x = g.x; c.y = g.y; c.z = g.h; c.state = g.kind === 'edge' ? 'walk' : 'perch'; c.timer = pick(CR.stay); c.home = g;
        Fauna.landings.push({ x: c.x, y: c.y, kind: g.kind });
        if (Fauna.landings.length > 60) Fauna.landings.shift();
        if (Math.random() < CR.cawChance) c.cawAt = t + rnd(1, c.timer - 1);
      }
      return;
    }
    if (c.state === 'perch' || c.state === 'walk') {
      var dp = p ? Math.hypot(p.x - c.x, p.y - c.y) : 999;
      if (dp < CR.shyDist || Fauna.inScare(c.x, c.y, s)) { if (Fauna.inScare(c.x, c.y, s)) cawAt(c, t); takeOff(c, t, dp > 0.1 ? { x: (c.x - p.x) / dp, y: (c.y - p.y) / dp } : null); return; }
      if (c.cawAt && t > c.cawAt) { c.cawAt = 0; cawAt(c, t); }
      if (c.state === 'walk') {
        // pecking about on the bare ground at the field edge (never on a plot)
        if (!c.step || t > c.stepNext) {
          var h0 = c.home, nx2 = h0.x + rnd(-12, 12), ny2 = h0.y + rnd(-2, 2), tx = Math.floor(nx2 / TS), ty = Math.floor((ny2 - 4) / TS), T = OD.MapT;
          var tt = farm().get(tx, ty);
          if ((tt === T.SAND || tt === T.GRASS) && !Fauna.inScare(nx2, ny2, s) && !solid0.call(farm(), tx, ty)) c.step = { x: nx2, y: ny2 };
          c.stepNext = t + rnd(1.5, 3.5);
        }
        if (c.step) {
          var ddx = c.step.x - c.x, ddy = c.step.y - c.y, dd = Math.hypot(ddx, ddy);
          if (dd > 0.5) {
            var w = Math.min(dd, CR.walkSpeed * dt), nx3 = c.x + ddx / dd * w, ny3 = c.y + ddy / dd * w;
            if (Fauna.inScare(nx3, ny3, s)) { c.step = null; c.moving = false; }       // never a step into a scarecrow's area
            else { c.x = nx3; c.y = ny3; c.dir = ddx < 0 ? 'left' : 'right'; c.walkT += dt; c.moving = true; }
          } else c.moving = false;
        }
      }
      if ((c.timer -= dt) <= 0) takeOff(c, t);
      return;
    }
    if (c.state === 'leave') {
      c.x += (c.vx || 0) * 30 * dt; c.y += (c.vy || 0) * 20 * dt; c.z += 26 * dt;
      if ((c.timer -= dt) <= 0 || c.z >= 42) circleFrom(c);
    }
  }
  Fauna.crowsOut = function (s) { var h = hour(s); return h < CR.fromHour || h >= CR.toHour || bad(); };

  /* ================= every frame (from OD.Ranch.update, on the farm) ================= */
  var ranchUpdate0 = OD.Ranch.update;
  OD.Ranch.update = function (dt, game) {
    ranchUpdate0.apply(this, arguments);
    var s = game.state; if (s && s.area !== 'farm') Fauna.seen = null;          // v3.0: nobody is watching
    if (!s || !s.ranch || s.area !== 'farm') return;
    ensureWild(s);
    var fl = Fauna.flock(s);
    Fauna.wild.forEach(function (w) { var o = fl.indexOf(w); step(w, o, o, dt, game); });
    if (Fauna.seen !== s || Fauna.seenDay !== s.day) { Fauna.seen = s; Fauna.seenDay = s.day; settle(s); }
    // a little personal space while grazing: sheep gently ease apart instead of standing in a heap
    var grazing = fl.filter(function (m) { return !m.lamb && m.fl && m.fl.where === 'out' && !m.fl.route && !(m.comeUntil > game.time); }), gz = grazeArea();          // v1.9.6: the pen while the gate is closed
    var was = grazing.map(function (m) { return { x: m.x, y: m.y }; });
    for (var a = 0; a < grazing.length; a++) for (var b = a + 1; b < grazing.length; b++) {
      var A = grazing[a], Bm = grazing[b], ddx = Bm.x - A.x, ddy = (Bm.y - A.y) * 1.6, dd = Math.hypot(ddx, ddy);
      if (dd < F.space && dd > 0.01) {
        // the leader holds its place; the others make room
        var push = Math.min(F.space - dd, 22 * dt), ux = ddx / dd, uy = ddy / dd / 1.6, ka = a === 0 ? 0 : (b === 0 ? 1 : 0.5), kb = 1 - ka;
        A.x -= ux * push * ka; A.y -= uy * push * ka; Bm.x += ux * push * kb; Bm.y += uy * push * kb;
      }
    }
    grazing.forEach(function (m) { m.x = clamp(m.x, gz.x0 * TS + 4, (gz.x1 + 1) * TS - 4); m.y = clamp(m.y, gz.y0 * TS + 8, (gz.y1 + 1) * TS - 2); });
    grazing.forEach(function (m, i) { if (!onFree(m.x, m.y) && onFree(was[i].x, was[i].y)) { m.x = was[i].x; m.y = was[i].y; } });          // v3.0: never pushed into the palm or the coop
    // bleats now and then (a lamb answers)
    var h = hour(s), night = h >= F.nightHour || h < F.morningHour;
    if ((Fauna.bleatT -= dt) <= 0) {
      Fauna.bleatT = pick(F.bleatEvery);
      var L = Fauna.leader(s), p = game.player;
      if (!night && L && p && Math.hypot(L.x - p.x, L.y - p.y) < 14 * TS) { OD.Audio.play('bleat'); if (Math.random() < 0.35) Fauna.lambLater = game.time + 0.7; }
    }
    if (Fauna.lambLater && game.time > Fauna.lambLater) { Fauna.lambLater = 0; OD.Audio.play('lamb'); }
    // crows
    var out = Fauna.crowsOut(s);
    if (!out && !Fauna.crows.some(function (c) { return c.state !== 'gone'; })) {
      var n = Math.round(pick([CR.count[0], CR.count[1] + 0.49]));
      Fauna.crows = []; for (var i = 0; i < n; i++) Fauna.crows.push(newCrow(i));
    }
    Fauna.crows.forEach(function (c) { crowStep(c, dt, game, out); });
  };

  /* ================= drawing ================= */
  function SP() { return OD.Sprites; }
  // the scarecrow's icon in the item bar (drawn in code, so it is there before the sprites load)
  var icon0 = OD.Art.icon;
  OD.Art.icon = function (ctx, id) {
    if (id !== 'scarecrow') return icon0.apply(OD.Art, arguments);
    var r = OD.Art.rect; ctx.clearRect(0, 0, 16, 16);
    // v1.8.2: a plain scarecrow: palm-wood cross, faded patched work shirt, burlap head, straw hat
    r(ctx, 7, 5, 2, 10, '#7a4a26'); r(ctx, 1, 7, 14, 2, '#8a5a32');
    r(ctx, 5, 7, 6, 6, '#4f7f8a'); r(ctx, 5, 11, 6, 2, '#3b6470'); r(ctx, 2, 7, 3, 3, '#4f7f8a'); r(ctx, 11, 7, 3, 3, '#4f7f8a'); r(ctx, 6, 9, 2, 2, '#c4463a');
    r(ctx, 0, 8, 1, 2, '#f4d679'); r(ctx, 15, 8, 1, 2, '#f4d679');
    r(ctx, 6, 3, 4, 4, '#cf9260'); r(ctx, 7, 4, 1, 1, '#2e1a1c'); r(ctx, 9, 4, 1, 1, '#2e1a1c'); r(ctx, 7, 6, 3, 1, '#925634');
    r(ctx, 3, 2, 10, 1, '#dca63e'); r(ctx, 6, 0, 4, 2, '#dca63e'); r(ctx, 6, 1, 4, 1, '#a8742a');
  };
  var ranchSprites0 = OD.Ranch.sprites;
  OD.Ranch.sprites = function (ctx, area, t, push) {
    ranchSprites0.apply(this, arguments);
    var s = S(), sp = SP();
    if (area.id !== 'farm' || !s || !s.ranch || !sp || !sp.ready) return;
    // scarecrows: the cloth moves with the wind
    var wl = OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0;
    Fauna.scarecrows(s).forEach(function (q, i) {
      push(q.y * TS + 14, function () {
        ctx.fillStyle = 'rgba(70,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(q.x * TS + 8, q.y * TS + 14, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
        sp.draw(ctx, 'scarecrow', 'sway', Math.floor(t * (2 + wl * 4) + i * 1.3), q.x * TS + 8, q.y * TS + 15);
      });
    });
    // Uncle Saeed's sheep and the lambs
    Fauna.wild.forEach(function (w, wn) {
      var wm = OD.Motion && w.mode !== 'hop' ? OD.Motion.shown(w, wn + 3) : w.mode;      // v4.5: the picture follows the state softly
      var anim = (wm === 'hop' ? 'happy' : (wm === 'sleep' ? 'sleep' : (wm === 'walk' ? 'walk' : (wm === 'eat' ? 'eat' : 'idle')))) + '_' + (w.facing || 'right');
      push(w.y, function () {
        ctx.fillStyle = 'rgba(70,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(Math.round(w.x), Math.round(w.y) - 1, w.lamb ? 5 : 7, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        sp.draw(ctx, w.lamb ? 'lamb' : 'sheep', anim, Math.floor((wm === 'walk' || wm === 'hop' ? (w.walkT || 0) * 7 : t * 2) + w.ph), w.x, w.y);
      });
    });
    // crows: on a perch they are sorted with the farm; in the air they fly above everything
    Fauna.crows.forEach(function (c) {
      if (c.state === 'gone') return;
      var landed = c.state === 'perch' || c.state === 'walk';
      if (!landed) push(-1, function () { var a = Math.max(0.05, 0.2 - c.z * 0.003); ctx.fillStyle = 'rgba(40,25,15,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 3.5, 1.2, 0, 0, Math.PI * 2); ctx.fill(); });
      push(landed ? c.y + 1 : 1e6 + c.y, function () {
        var anim, f;
        if (landed) { anim = 'crow_' + (c.caw > t ? 'caw' : 'walk') + '_' + c.dir; f = c.caw > t ? Math.floor(t * 8) : (c.moving ? Math.floor(c.walkT * 6) : 0); }
        else { anim = 'crow_fly_' + c.dir; f = Math.floor(t * (c.state === 'circle' && Math.sin(c.a * 3) > 0.3 ? 2 : 9)); }
        if (landed && c.home && c.home.h === 0) { ctx.fillStyle = 'rgba(70,40,20,0.2)'; ctx.fillRect(Math.round(c.x) - 2, Math.round(c.y), 4, 1); }
        sp.draw(ctx, 'birds', anim, f, c.x, c.y - c.z + 2);
      });
    });
  };
})(window.OD);
