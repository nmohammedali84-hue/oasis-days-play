/* Oasis Days — Land 2 "The Falaj": water turns and channel repairs.
 *
 * Each valley plot (A-D) drinks from the falaj during its turn (OD.FALAJ.plots[p].turn,
 * in game hours). While its turn runs, every dug tile in the plot is watered for the day
 * (both waterings on a hot day) — but only if every broken section on its route is
 * repaired. Outside its turn the farmer carries water as usual. */
(function (OD) {
  'use strict';
  var F = OD.FALAJ;

  var Falaj = OD.Falaj = {};
  Falaj.repaired = function (s, sec) { return !!(s.falaj && s.falaj.repaired[sec]); };
  /* the first section on a plot's way that still needs repair, or null when water can reach it */
  Falaj.blocker = function (s, plot) {
    var r = F.plots[plot].route;
    for (var i = 0; i < r.length; i++) if (!Falaj.repaired(s, r[i])) return r[i];
    return null;
  };
  Falaj.reaches = function (s, plot) { return !Falaj.blocker(s, plot); };
  /* which plot's turn it is at a game minute (or null) */
  Falaj.turnAt = function (minute) {
    var h = (minute % (24 * 60)) / 60, id = null;
    Object.keys(F.plots).forEach(function (p) { var t = F.plots[p].turn; if (h >= t[0] && h < t[1]) id = p; });
    return id;
  };
  Falaj.turnText = function (p) { var t = F.plots[p].turn; return pad(t[0]) + ':00–' + pad(t[1]) + ':00'; };
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* water every dug tile of a plot (its turn is running) */
  Falaj.soakPlot = function (s, plot) {
    var area = OD.Areas.falaj, store = s.fields.falaj, n = 0;
    area.tilesOf('plot', plot).forEach(function (t) {
      var pl = store[t.x + ',' + t.y];
      if (!pl || pl.sand) return;
      if (!pl.wet || !pl.wet2) n++;
      pl.wet = true; pl.wet2 = true;
      if (pl.crop) pl.crop.turnWatered = true;
    });
    return n;
  };
  /* a tile dug or planted during its plot's turn gets water straight away */
  Falaj.soakNew = function (s, areaId, x, y) {
    if (areaId !== 'falaj') return;
    var p = OD.Areas.falaj.plotAt(x, y);
    if (p && Falaj.turnAt(s.minute) === p && Falaj.reaches(s, p)) Falaj.soakPlot(s, p);
  };
  /* every frame: the plot whose turn it is drinks (wherever the farmer is) */
  Falaj.update = function (dt, game) {
    var s = game.state;
    if (!s || !s.journey || !s.journey.unlocked.falaj) return;
    var p = Falaj.turnAt(s.minute);
    if (p && Falaj.reaches(s, p)) {
      var n = Falaj.soakPlot(s, p);
      if (n && s.area === 'falaj') OD.UI.toast('turnWatered', { p: p }, 'good');
    }
  };

  /* repairs */
  Falaj.canRepair = function (s, sec) {
    var d = F.sections[sec], c = d.cost;
    if (Falaj.repaired(s, sec)) return 'done';
    if (d.needs && !Falaj.repaired(s, d.needs)) return 'needs';
    if (s.materials.stone < c.stone || s.materials.wood < c.wood || s.coins < c.coins) return 'short';
    return 'ok';
  };
  Falaj.repair = function (s, sec) {
    if (Falaj.canRepair(s, sec) !== 'ok') return false;
    var c = F.sections[sec].cost;
    s.materials.stone -= c.stone; s.materials.wood -= c.wood; s.coins -= c.coins;
    s.falaj.repaired[sec] = true;
    s.stats.repaired = (s.stats.repaired || 0) + 1;
    OD.Level.add(s, OD.XP.repair);
    return true;
  };
  /* which plot a repair opens (for the message) */
  Falaj.plotFor = function (sec) {
    var found = null;
    Object.keys(F.plots).forEach(function (p) { var r = F.plots[p].route; if (r[r.length - 1] === sec) found = p; });
    return found;
  };
})(window.OD);
