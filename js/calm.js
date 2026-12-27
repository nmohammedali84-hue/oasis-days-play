/* Oasis Days — v3.0 "Calm Start": one thing at a time on the first day (from the 2026-12-11 child playtest:
 * day 1 opened with 6 messages at once and a 70-word speech over the field the arrow pointed to).
 *   READY PLOT   a new farm starts with a small dug plot (3 x 2) by the bridge: the first thing to do is plant
 *   QUIET DAY 1  no "Good morning" toast and no long speech on the first morning; Uncle Saeed says ONE short line
 *                after your first planting, and another after your first watering
 *   ONE TOAST    a new toast replaces the old one (no pile of messages); the same message is never shown twice at once
 *   TRACKER      the mission panel stays folded on a new farm until the first mission moves (or you open it)
 *   HELPFUL NO   when SPACE can do nothing, the message says what WILL work (and nudges the yellow arrow) */
(function (OD) {
  'use strict';
  var Calm = OD.Calm = {};
  Calm.PLOT = { x0: 3, y0: 7, w: 3, h: 2 };
  Calm.MAX_TOASTS = 1;
  Calm.LINES = { plant: 'Well done! Now water the seeds with your can.', water: 'Seeds drink, then sleep, then grow. Now say hello to {camel} and feed her!' };
  Calm.GUIDE = 'Dig and plant in the brown field: follow the yellow arrow.';

  /* a ready plot on a new farm (no weeds or rocks there) */
  Calm.readyPlot = function (s) {
    var P = Calm.PLOT, A = OD.Areas.farm, T = OD.MapT;
    for (var y = P.y0; y < P.y0 + P.h; y++) for (var x = P.x0; x < P.x0 + P.w; x++) {
      if (A.get(x, y) !== T.FIELD) continue;
      var k = x + ',' + y; delete s.debris[k];
      if (!s.plots[k]) s.plots[k] = { wet: false, wet2: false, sand: false, weed: false, manured: false, crop: null };
    }
    s.calm = { firstDay: true, said: {} };
    s.journey.trackerOpen = false; s.journey.trackerAuto = true;
  };

  /* one toast at a time */
  var toast0 = OD.UI.toast;
  OD.UI.toast = function (key, vars, kind) {
    var box = document.getElementById('toasts');
    var r = toast0.apply(this, arguments);
    if (box) {
      var kids = Array.prototype.slice.call(box.children), last = kids[kids.length - 1];
      kids.forEach(function (d) { if (d !== last && (kids.length > Calm.MAX_TOASTS || d.textContent === (last && last.textContent))) d.remove(); });
    }
    return r;
  };

  /* the first morning is quiet; Uncle Saeed speaks briefly after the first planting and watering */
  var finish0 = OD.UI.finishStart;
  OD.UI.finishStart = function (from) {
    var s = OD.Game.state;
    if (s && s.calm && s.calm.firstDay && s.day === 1) {              // v3.0.1: a Continue on the first day stays quiet too
      OD.UI.close(); OD.Save.request('start'); return;
    }
    return finish0.apply(this, arguments);
  };
  var use0 = OD.Game.useAction;
  OD.Game.useAction = function () {
    var r = use0.apply(this, arguments), s = OD.Game.state;
    if (s && s.calm && s.calm.firstDay) {
      var said = s.calm.said || (s.calm.said = {});
      if ((r === 'plant' || r === 'seed') && !said.plant) { said.plant = true; OD.UI.speak('saeed', Calm.LINES.plant); }
      else if ((r === 'water' || r === 'water2') && said.plant && !said.water) { said.water = true; OD.UI.speak('saeed', Calm.LINES.water.replace('{camel}', s.camel.name)); }
      if (s.day > 1) s.calm.firstDay = false;
    }
    var box = document.getElementById('toasts');
    if (r && r !== 'none' && r !== 'tired' && r !== 'locked' && box) Array.prototype.slice.call(box.querySelectorAll('.toast.warn')).forEach(function (d) { d.remove(); });   // v3.0.1 a success clears old warnings
    if (r === 'none' && s && box) {
      var G = OD.Game, c = s.camel, P = G.player;
      // v3.0.1: next to Mezyona SPACE opens her (even with the can in hand)
      if (c && c.area === s.area && !c.riding && P && Math.hypot(c.x - P.x, c.y - (P.y - 4)) < 30) { if (box.lastElementChild) box.lastElementChild.remove(); OD.UI.openCamel(); return 'camel'; }
      // the guiding words only while the yellow arrow is there to follow
      var tip = OD.Tutorial && OD.Tutorial.tip(G), last = box.lastElementChild;
      if (tip && last && last.textContent === OD.t('cantTill')) { last.textContent = Calm.GUIDE; OD.Tutorial.nudgeT = G.time; }
    }
    return r;
  };

  /* the mission panel opens by itself the first time a mission moves */
  var tr0 = OD.UI.updateTracker;
  OD.UI.updateTracker = function (game) {
    var s = game && game.state;
    if (s && s.journey && s.journey.trackerAuto && !s.journey.trackerOpen && OD.Chapters) {
      var moved = OD.Chapters.active(s).some(function (m) { return OD.Chapters.progress(s, m, OD.Chapters.current(s)) > 0; });
      if (moved) { s.journey.trackerOpen = true; s.journey.trackerAuto = false; }
    }
    return tr0.apply(this, arguments);
  };

  /* v3.0.1: the arrow points at the ready plot (not the plain field beside it) while you walk there */
  var target0 = OD.Tutorial.target;
  OD.Tutorial.target = function (game, key) {
    if (key === 'tipWalk' && game && game.state) {
      var s = game.state, st = OD.Game.plotStore(s.area), P = game.player, best = null, bd = 1e9;
      if (st) Object.keys(st).forEach(function (k) { var pl = st[k]; if (pl.crop || pl.sand) return; var q = k.split(','), x = +q[0] * OD.TILE + 8, y = +q[1] * OD.TILE + 8, d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = { x: x, y: y }; } });
      if (best) return best;
    }
    return target0.apply(this, arguments);
  };
})(window.OD);
