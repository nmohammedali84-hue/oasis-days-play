/* Oasis Days — v5.0 "The Village Grows": the village gets a new well, a school and a clinic (numbers and texts: data-grow.js).
 *   SITES      three building sites in the Souq Village, from the start. One project at a time: well, school, clinic.
 *   GIVE       a stage needs stones, palm wood, coins and food for the builders. At the site you give what you have
 *              (your bag first, then the camel beside you). A part is fine; what you gave stays given.
 *   BUILD      when a stage has everything, the neighbours build it that night. No timer, nothing can go wrong.
 *   NEIGHBOURS once you have given to a stage, they bring a little of each missing thing every morning (never coins).
 *   FINISHED   XP, friendship with every neighbour, and a lasting good: the new well gives a cool drink once a day,
 *              the school 10% more XP, the clinic 10 more highest energy.
 *   SAVE       s.grow (optional: an older farm loads with nothing built and loses nothing). */
(function (OD) {
  'use strict';
  var Grow = OD.Grow = {}, Inv = OD.Inv;
  function G() { return OD.Game; }
  function cfg() { return OD.GROW; }
  function int(v, lo, hi, d) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }

  Grow.fresh = function () { return { stage: { well: 0, school: 0, clinic: 0 }, given: {}, drinkDay: 0, told: false, xpPart: 0 }; };
  Grow.get = function (s) { s = s || G().state; if (!s.grow) s.grow = Grow.fresh(); return s.grow; };
  Grow.easy = function () { return !!(OD.Kids && OD.Kids.on()); };      // Little Farmers mode (kids.js)
  Grow.project = function (id) { return own(cfg().projects, id) ? cfg().projects[id] : null; };

  /* ---------- where the work stands ---------- */
  Grow.stage = function (s, id) { return Grow.project(id) ? (Grow.get(s).stage[id] || 0) : 0; };      // stages built so far
  Grow.built = function (s, id) { var p = Grow.project(id); return !!p && !!s && !!s.grow && Grow.stage(s, id) >= p.stages.length; };
  Grow.cur = function (s) { return cfg().order.filter(function (id) { return !Grow.built(s, id); })[0] || null; };      // the project being built now
  Grow.count = function (s) { return cfg().order.filter(function (id) { return Grow.built(s, id); }).length; };
  Grow.stageDef = function (s) { var id = Grow.cur(s); return id ? Grow.project(id).stages[Grow.stage(s, id)] : null; };

  /* ---------- things: coins, stones, palm wood, crops ---------- */
  Grow.word = function (kind, n) {
    if (kind === 'coins') return n + (n === 1 ? ' coin' : ' coins');
    if (kind === 'stone') return n + (n === 1 ? ' stone' : ' stones');
    if (kind === 'wood') return n + ' palm wood';
    var w = cfg().words[kind]; return n + ' ' + (w ? w[n === 1 ? 0 : 1] : OD.CROPS[kind].plural.toLowerCase());
  };
  Grow.have = function (s, kind) {
    if (kind === 'coins') return Math.max(0, Math.floor(s.coins || 0));
    if (kind === 'stone' || kind === 'wood') return Math.max(0, Math.floor((s.materials || {})[kind] || 0));
    return (s.bag[kind] || 0) + (Inv.camelHere(s) ? (s.camel.bags[kind] || 0) : 0);
  };
  function takeFrom(s, kind, n) {
    if (kind === 'coins') { s.coins -= n; return; }
    if (kind === 'stone' || kind === 'wood') { s.materials[kind] -= n; return; }
    n -= Inv.take(s.bag, kind, n); if (n > 0) Inv.take(s.camel.bags, kind, n);
  }
  /* the open stage, thing by thing: [{ kind, need, given, left, have }] */
  Grow.needs = function (s) {
    var st = Grow.stageDef(s), g = Grow.get(s).given;
    return !st ? [] : Object.keys(st.needs).map(function (k) {
      var need = st.needs[k], given = Math.min(need, g[k] || 0);
      return { kind: k, need: need, given: given, left: need - given, have: Grow.have(s, k) };
    });
  };
  Grow.ready = function (s) { var l = Grow.needs(s); return l.length > 0 && l.every(function (q) { return q.left === 0; }); };      // built tonight
  Grow.started = function (s) { return Grow.needs(s).some(function (q) { return q.given > 0; }); };
  Grow.canGive = function (s) { return Grow.needs(s).some(function (q) { return q.left > 0 && q.have > 0; }); };

  /* give everything you have that the open stage still needs. Returns what was given: ['3 stones', '60 coins'] */
  Grow.give = function () {
    var s = G().state, v = Grow.get(s), out = [];
    Grow.needs(s).forEach(function (q) {
      var n = Math.min(q.left, q.have); if (n <= 0) return;
      takeFrom(s, q.kind, n); v.given[q.kind] = q.given + n; out.push(Grow.word(q.kind, n));
    });
    if (!out.length) { OD.UI.toast('growNothing', null, 'warn'); return out; }
    G().stat('growGave');
    if (Grow.ready(s)) { OD.UI.toast('growReady', { stage: Grow.stageDef(s).name }, 'good'); OD.Audio.play('chime'); }
    else OD.UI.toast('growGave', { list: out.join(', ') }, 'good');
    OD.UI.refreshHotbar();
    if (OD.Save) OD.Save.request('grow');
    return out;
  };

  /* ---------- a new morning: the night's building, or the neighbours' own gifts ---------- */
  Grow.morning = function (s) {
    var v = Grow.get(s), D = cfg(), id = Grow.cur(s), news = [];
    if (!id) return news;
    var p = Grow.project(id);
    if (!v.told && s.day >= D.tellDay) { v.told = true; if (id === D.order[0] && !Grow.started(s)) news.push(['growTold', null, '']); }
    if (Grow.ready(s)) {
      var st = Grow.stageDef(s);
      v.stage[id] = Grow.stage(s, id) + 1; v.given = {};
      if (!Grow.built(s, id)) { news.push(['growStage', { built: st.built, name: p.name.toLowerCase(), next: Grow.stageDef(s).name }, 'good']); return news; }
      G().stat('growBuilt');
      if (id === 'clinic') s.energy = Math.min(G().energyMax(s), (s.energy || 0) + D.energyBonus);
      OD.FRIENDS.forEach(function (who) { OD.World.addPts(s, who, p.pts); });
      add0.call(OD.Level, s, p.xp);      // the building's own gift is not made bigger by the school
      news.push(['growBuilt', { name: p.name, perk: p.perk }, 'good']);
      return news;
    }
    if (!Grow.started(s)) return news;
    var k = Grow.easy() ? D.neighEasy : D.neigh, got = [];
    Grow.needs(s).forEach(function (q) {
      if (q.kind === 'coins' || q.left <= 0) return;
      var n = Math.min(q.left, Math.max(1, Math.round(q.need * k)));
      v.given[q.kind] = q.given + n; got.push(Grow.word(q.kind, n));
    });
    if (got.length) news.push(['growNeigh', { list: got.join(', '), name: p.name.toLowerCase() }, '']);
    return news;
  };

  /* ---------- the lasting goods ---------- */
  Grow.canDrink = function (s) { return Grow.built(s, 'well') && Grow.get(s).drinkDay !== s.day; };
  Grow.drink = function () {
    var s = G().state, v = Grow.get(s);
    if (!Grow.built(s, 'well')) return false;
    if (v.drinkDay === s.day) { OD.UI.toast('growDrunk'); return false; }
    if (s.energy >= G().energyMax()) { OD.UI.toast('energyFull'); return false; }
    var e = Math.min(cfg().drink, G().energyMax() - s.energy);
    s.energy += e; v.drinkDay = s.day;
    OD.UI.toast('growDrank', { e: e }, 'good'); OD.Audio.play('water');
    return true;
  };
  var add0 = OD.Level.add;
  OD.Level.add = function (s, n) {
    if (n > 0 && Grow.built(s, 'school')) {      // the school: 10% more, the parts of a point are kept for the next time
      var v = Grow.get(s), x = n * cfg().xpBonus + (v.xpPart || 0), more = Math.floor(x + 1e-9);
      v.xpPart = Math.max(0, Math.min(0.99, x - more)); n += more;
    }
    return add0.call(this, s, n);
  };
  var max0 = OD.Game.energyMax;
  OD.Game.energyMax = function (s) { var st = s || G().state; return max0.call(this, s) + (Grow.built(st, 'clinic') ? cfg().energyBonus : 0); };

  /* ---------- saves: every value is checked ---------- */
  Grow.read = function (d) {
    var v = Grow.fresh(), D = cfg(), open = true;
    if (!d || typeof d !== 'object') return v;
    D.order.forEach(function (id) {      // in order: a later project has nothing built while an earlier one is not finished
      var n = open && own(d.stage, id) ? int(d.stage[id], 0, D.projects[id].stages.length, 0) : 0;
      v.stage[id] = n; if (n < D.projects[id].stages.length) open = false;
    });
    var st = Grow.stageDef({ grow: v });
    if (st) Object.keys(st.needs).forEach(function (k) { var n = own(d.given, k) ? int(d.given[k], 0, st.needs[k], 0) : 0; if (n) v.given[k] = n; });
    v.drinkDay = int(d.drinkDay, 0, 1e9, 0); v.told = d.told === true;
    var x = +d.xpPart; v.xpPart = isFinite(x) ? Math.max(0, Math.min(0.99, x)) : 0;
    return v;
  };

  /* ---------- the sites in the village: spots you walk around (not map letters) ---------- */
  Grow.at = function (areaId, x, y) {
    if (areaId !== cfg().area) return null;
    return cfg().order.filter(function (id) { var p = cfg().projects[id]; return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h; })[0] || null;
  };
  /* the site this tile belongs to, counting the tiles it closes off */
  Grow.zone = function (x, y) {
    return Grow.at(cfg().area, x, y) || Object.keys(cfg().pockets).filter(function (id) { return cfg().pockets[id].some(function (q) { return q.x === x && q.y === y; }); })[0] || null;
  };
  (function () {
    var a = OD.Areas[cfg().area], solid0 = a.solid;
    a.solid = function (x, y) {
      var id = Grow.at(a.id, x, y);
      if (id && OD.Game && OD.Game.state && OD.Game.mode === 'play') {
        var P = OD.Game.player, bx = P && P.box, TS = OD.TILE, inside = false;      // an older farm saved with the farmer inside a site: the whole site lets him walk out
        if (P && bx && OD.Game.state.area === a.id) {      // while any part of him is still in it (his whole box, not only his middle)
          for (var ty = Math.floor((P.y - bx.top) / TS); ty <= Math.floor((P.y + bx.bottom - 0.01) / TS); ty++)
            for (var tx = Math.floor((P.x - bx.hw) / TS); tx <= Math.floor((P.x + bx.hw - 0.01) / TS); tx++) if (Grow.zone(tx, ty) === id) inside = true;
        }
        if (!inside) return true;
      }
      return solid0(x, y);
    };
  })();
  /* a lost goat, a pickup or the camel on the tile (an older farm) come first */
  function siteAt(s, tg) {
    var id = Grow.at(s.area, tg.x, tg.y), c = s.camel;
    if (!id || G().pickupAt(tg.x, tg.y) || OD.World.goatAt(s, s.area, tg.x, tg.y)) return null;
    if (c.area === s.area && Math.floor(c.x / OD.TILE) === tg.x && Math.floor(c.y / OD.TILE) === tg.y) return null;
    return id;
  }
  Grow.hint = function (tg) { var s = G().state, id = siteAt(s, tg); return !id ? null : Grow.built(s, id) ? Grow.project(id).hint : 'hintGrowSite'; };
  Grow.use = function (tg) { var id = siteAt(G().state, tg); return id ? Grow.open(id) : null; };
  Grow.open = function (id) { return OD.GrowUI ? OD.GrowUI.open(id) : null; };
})(window.OD);
