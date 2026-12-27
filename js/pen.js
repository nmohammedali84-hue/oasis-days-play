/* Oasis Days — v1.9.6 "Locked Pen": the animals stay inside their fences.
 *
 *   OD.RANCH.gateOpen (js/data-ranch.js) is THE one setting: false = both gates (the sheep pen and
 *   the barn yard) stay closed. A closed gate is a solid wall for you and for every animal; pressing
 *   Use on it only says "The gate is closed."  Set it to true later and the gates open again (you
 *   walk through, the flock goes out to graze by Mezyona's shelter as in v1.8.1).
 *   v3.0: OD.RANCH.grazeOut = true: at 09:00 the sheep pen's gate swings open BY ITSELF for the flock, and at
 *   sunset again for the way home (Pen.ajar); for the farmer it stays a wall. Out there the flock is kept on the
 *   grazing ground (Pen.roam). Cows and the bull always stay in the yard.
 *   The pen bounds are in js/map.js (Areas.farm.sheepPen and Areas.farm.barnYard, inside the fence).
 *
 *   From outside the fence you can still look after them: the feed trough, the water trough and the
 *   produce basket (wool in the sheep pen, milk in the barn yard) sit ON the fence line; facing the
 *   fence you reach over it to pet an animal standing right behind it, or to open the barn.
 *   Every frame, every animal that belongs to a pen (your sheep, cows and bull, Uncle Saeed's sheep
 *   and the lambs) is kept inside it, on a free spot; one found outside (an old save) goes back in. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, T = OD.MapT, R = OD.RANCH, Ranch = OD.Ranch, Fauna = OD.Fauna;
  function S() { return OD.Game.state; }
  function farm() { return OD.Areas.farm; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var Pen = OD.Pen = { returned: 0, outside: 0 };
  if (R.gateOpen === undefined) R.gateOpen = false;

  /* ---------------- the gate: a wall while it is closed ---------------- */
  var fa = farm(), solid1 = fa.solid;
  fa.solid = function (x, y) { if (!R.gateOpen && fa.get(x, y) === T.GATE) return true; return solid1.call(fa, x, y); };
  Pen.gates = function () { return [farm().sheepPen.gate, farm().barnYard.gate]; };

  /* ---------------- inside a pen ---------------- */
  // the area an animal may stand in (pixels of its feet): the tiles inside the fence, a little margin
  Pen.box = function (where) {
    var b = Ranch.bounds(where);
    return { x0: b.x0 * TS + 4, x1: (b.x1 + 1) * TS - 4, y0: b.y0 * TS + 8, y1: (b.y1 + 1) * TS - 2 };
  };
  Pen.inside = function (M, where) { var k = Pen.box(where); return M.x >= k.x0 - 0.01 && M.x <= k.x1 + 0.01 && M.y >= k.y0 - 0.01 && M.y <= k.y1 + 0.01; };
  function freeSpot(where, i) {
    var b = Ranch.bounds(where), list = [];
    for (var y = b.y0; y <= b.y1; y++) for (var x = b.x0; x <= b.x1; x++) if (!fa.solid(x, y)) list.push({ x: x, y: y });
    var q = list[((i || 0) * 5 + 3) % list.length];
    return { x: q.x * TS + 8, y: q.y * TS + 12 };
  }
  Pen.freeSpot = freeSpot;
  /* v3.0: the flock on its way or out grazing: the pen, the gate's tile, the row in front of it and the grazing ground */
  Pen.roam = function (M) {
    var b = farm().sheepPen, g = OD.FAUNA.flock.graze, x = M.x / TS, y = (M.y - 0.01) / TS;
    if (x >= b.gate.x - 0.25 && x <= b.gate.x + 1.25 && y >= b.gate.y - 1 && y <= b.y0 + 1) return true;
    return x >= g.x0 - 0.5 && x <= g.x1 + 1.5 && y >= g.y0 && y <= b.gate.y;
  };
  /* is this animal where it may be? */
  Pen.fine = function (M, where) { return Pen.inside(M, where) || (where === 'pen' && Fauna.abroad(M) && Pen.roam(M)); };
  /* the sheep pen's gate stands open while the flock walks through */
  Pen.ajar = function (s, x, y) { var g = farm().sheepPen.gate; return !R.gateOpen && x === g.x && y === g.y && Fauna.passing(s); };
  /* keep one animal inside its pen: far outside (an old save) -> a free spot inside; at the fence -> held at it */
  Pen.contain = function (M, where, i) {
    if (!M || (where === 'pen' && Fauna.abroad(M) && Pen.roam(M))) return;
    var k = Pen.box(where);
    if (!Pen.inside(M, where)) {
      var far = M.x < k.x0 - TS || M.x > k.x1 + TS || M.y < k.y0 - TS || M.y > k.y1 + TS;
      if (far) { var sp = freeSpot(where, i); M.x = sp.x; M.y = sp.y; Pen.returned++; if (M.fl) { M.fl.route = null; M.fl.where = 'pen'; } }
      else { M.x = clamp(M.x, k.x0, k.x1); M.y = clamp(M.y, k.y0, k.y1); }
      M.target = null;
    }
    // never inside something solid in the pen (the barn)
    var tx = Math.floor(M.x / TS), ty = Math.floor((M.y - 4) / TS);
    if (fa.solid(tx, ty)) { var s2 = freeSpot(where, i); M.x = s2.x; M.y = s2.y; M.target = null; }
  };
  /* every animal that belongs to a pen */
  Pen.members = function (s) {
    s = s || S(); var out = [];
    if (!s || !s.ranch) return out;
    s.ranch.animals.forEach(function (a, i) {
      var where = Ranch.where(a.kind), P = Ranch.pos[a.id];
      if (where === 'yard' && !s.ranch.barn.built) return;
      if (P) out.push({ M: P, where: where, i: i, name: a.name });
    });
    (Fauna && Fauna.wild || []).forEach(function (w, i) { out.push({ M: w, where: 'pen', i: i + 20, name: w.lamb ? 'lamb' : 'Uncle Saeed\'s sheep' }); });
    return out;
  };
  Pen.containAll = function (s) {
    if (R.gateOpen) return;
    Pen.members(s).forEach(function (m) { Pen.contain(m.M, m.where, m.i); });
  };
  /* how many animals stand where they may not be: outside their pen and not with the flock right now (the self-test counts this every frame) */
  Pen.countOutside = function (s) { return Pen.members(s).filter(function (m) { return !Pen.fine(m.M, m.where); }).length; };

  /* every frame: the animals move as before, then stay inside; you are never shut in a pen */
  var update0 = Ranch.update;
  Ranch.update = function (dt, game) {
    update0.apply(this, arguments);
    var s = game.state;
    if (!s || !s.ranch || R.gateOpen) return;
    Pen.containAll(s);
    if (s.area === 'farm' && game.player && !s.camel.riding) {
      var p = game.player, tx = Math.floor(p.x / TS), ty = Math.floor((p.y - 3) / TS);
      ['pen', 'yard'].forEach(function (where) {
        var b = Ranch.bounds(where);
        var inPen = tx >= b.x0 && tx <= b.x1 && ty >= b.y0 && ty <= b.y1, onGate = tx === b.gate.x && ty === b.gate.y;
        if (inPen || onGate) { p.placeAt(b.gate.x, b.gate.y - 1, 'down'); Pen.letOut = (Pen.letOut || 0) + 1; }
      });
    }
  };
  /* a save loads: anyone outside goes back in on the first frame (and the farmer is let out of a pen) */
  var read0 = Ranch.read;
  Ranch.read = function () { Pen.loaded = (Pen.loaded || 0) + 1; return read0.apply(this, arguments); };

  /* ---------------- using the gate, the basket, reaching over the fence ---------------- */
  var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function beyond(tg) { var p = OD.Game.player, d = DIR[p.facing] || [0, 1]; return { x: tg.x + d[0], y: tg.y + d[1] }; }
  var hint0 = Ranch.hint, use0 = Ranch.use;
  Ranch.hint = function (tg, t, item) {
    var s = S();
    if (s && s.area === 'farm') {
      if (t === T.GATE && !R.gateOpen) return 'hintGate';
      if (t === T.BASKET) return Ranch.whereAt(tg.x, tg.y) === 'yard' ? 'hintMilk' : 'hintBasket';
      if (t === T.PEN) { var b = beyond(tg); if (fa.get(b.x, b.y) === T.BARN) return 'hintBarn'; if (Ranch.animalAt(b.x, b.y)) return 'hintPet'; }
    }
    return hint0.apply(this, arguments);
  };
  Ranch.use = function (tg, t, item) {
    var s = S();
    if (s && s.area === 'farm') {
      if (t === T.GATE && !R.gateOpen) { OD.UI.toast(Pen.ajar(s, tg.x, tg.y) ? 'gateFlock' : 'gateClosed'); OD.Audio.play('nope'); Pen.gateTries = (Pen.gateTries || 0) + 1; return 'gate-closed'; }
      if (t === T.BASKET) {
        var where = Ranch.whereAt(tg.x, tg.y);
        if (where === 'yard' && !s.ranch.barn.built) { OD.UI.openBarn(); return 'barn'; }
        return Ranch.collect(where);
      }
      if (t === T.PEN) {                                   // reach over the fence
        var b = beyond(tg);
        if (fa.get(b.x, b.y) === T.BARN) { OD.Audio.play('door'); OD.UI.openBarn(); return 'barn'; }
        var a = Ranch.animalAt(b.x, b.y);
        if (a) return Ranch.pet(a);
      }
    }
    return use0.apply(this, arguments);
  };

  /* ---------------- drawing the basket on the fence ---------------- */
  var sprites0 = Ranch.sprites;
  Ranch.sprites = function (ctx, area, t, push) {
    sprites0.apply(this, arguments);
    var s = S(), SP = OD.Sprites;
    if (area.id !== 'farm' || !s || !s.ranch || !SP || !SP.ready) return;
    var cell = OD.SPRITE_DATA.sheets.ranch.order.indexOf('fence_h');
    for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) {
      if (area.get(x, y) !== T.BASKET) continue;
      (function (x, y) {
        var where = Ranch.whereAt(x, y), ready = Ranch.list(s, where).some(function (a) { return a.ready && R.kinds[a.kind].product; });
        push(y * TS + 12, function () {
          SP.draw(ctx, 'ranch', 'tiles', 0, x * TS, y * TS, null, null, cell);
          var X = x * TS + 3, Y = y * TS + 6, f = function (a, b, w, h, c) { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
          ctx.fillStyle = 'rgba(60,35,15,0.25)'; ctx.beginPath(); ctx.ellipse(X + 5, Y + 9, 6, 1.5, 0, 0, Math.PI * 2); ctx.fill();
          f(X - 0.5, Y + 1.5, 11, 8, '#3b2418'); f(X, Y + 2, 10, 7, '#b8862e'); f(X, Y + 2, 10, 1, '#d9a441');
          for (var k = 0; k < 5; k++) { f(X + k * 2 + 0.5, Y + 3, 0.5, 6, '#8a5a1e'); f(X, Y + 4 + (k % 3) * 1.5, 10, 0.5, '#8a5a1e'); }   // woven
          f(X + 1, Y - 0.5, 8, 1, '#3b2418'); f(X + 1.5, Y - 0.5, 7, 0.5, '#d9a441');                                                       // the handle
          if (ready) {
            if (where === 'yard') { f(X + 3, Y - 2, 4, 5, '#3b2418'); f(X + 3.5, Y - 1.5, 3, 4, '#fff6e0'); f(X + 4, Y - 1, 1, 3, '#ffffff'); }   // a jug of milk
            else { [[2, 1], [5, 0.5], [7, 1.5]].forEach(function (w) { ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(X + w[0], Y + w[1], 1.8, 0, Math.PI * 2); ctx.fill(); }); f(X + 4, Y, 1, 1, '#d8d4d2'); }   // wool
          }
        });
      })(x, y);
    }
  };

  var TXT = { gateClosed: 'The gate is closed.', gateFlock: 'Let the flock pass. The gate closes behind them.', hintGate: 'Gate (closed)', hintBasket: 'Wool basket', hintMilk: 'Milk pail' };
  Object.keys(TXT).forEach(function (k) { OD.TEXT[k] = TXT[k]; });
})(window.OD);
