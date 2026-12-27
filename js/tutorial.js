/* Oasis Days — short tips during the first day.
 * Tutorial.tip(game) looks at the farm and returns the next useful tip
 * ({ key, vars } for OD.t) or null. The tip box has an × to turn tips off. */
(function (OD) {
  'use strict';

  function words(s) {
    var touch = OD.isTouch, k = function (id) { return String((OD.slotIndex(id) + 1) % 10); };
    return {
      use: touch ? 'tap USE' : 'press Space',
      move: touch ? 'use the arrow pad' : 'arrow keys or WASD',
      pickHoe: touch ? 'tap the hoe in the bar at the bottom' : 'press ' + k('hoe'),
      pickSeeds: touch ? 'tap the seed bag in the bar at the bottom (tap it again to change the seed)' : 'press ' + k('mint') + ' for the seed bag (press it again to change the seed)',
      pickCan: touch ? 'tap the can in the bar at the bottom' : 'press ' + k('can'),
      camel: s.camel.name
    };
  }

  OD.Tutorial = {
    tip: function (game) {
      var s = game.state, p = game.player;
      if (!s || !p || s.day !== 1 || s.tipsOff || s.area !== 'farm') return null;
      var plots = Object.keys(s.plots).map(function (k) { return s.plots[k]; });
      var anyPlot = plots.length > 0;
      var crops = plots.filter(function (pl) { return pl.crop; });
      var wetCrops = crops.filter(function (pl) { return pl.wet; });
      var item = OD.HOTBAR[s.selected];
      var key;
      if (anyPlot && s.water <= 0) key = 'tipRefill';
      else if (s.energy < 25) key = 'tipTired';
      else if (!anyPlot) key = p.tile().y < 6 ? 'tipWalk' : (item.id === 'hoe' ? 'tipDig' : 'tipPickHoe');
      else if (!crops.length && p.tile().y < 6) key = 'tipWalk';            // v3.0 the ready plot is by the bridge
      else if (!crops.length) key = item.kind === 'seed' ? 'tipPlant' : 'tipPickSeeds';
      else if (!wetCrops.length) key = item.id === 'can' ? 'tipWater' : 'tipPickCan';
      else if (s.camel.fedDay !== s.day) key = 'tipCamel';
      else if (crops.length < 3 && s.minute < 14 * 60) key = 'tipMore';
      else key = 'tipSleep';
      return { key: key, vars: words(s) };
    },

    /* v1.9.9: where the current tip wants you to go (world pixels), for the guide arrow */
    target: function (game, key) {
      var s = game.state, p = game.player, A = OD.Map, T = OD.MapT, TS = OD.TILE;
      if (!s || !p || !A || !key) return null;
      var pt = p.tile(), best = null, bd = 1e9;
      function consider(x, y) { var d = Math.abs(x - pt.x) + Math.abs(y - pt.y); if (d < bd) { bd = d; best = { x: x * TS + 8, y: y * TS + 8 }; } }
      function each(test) { for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) if (test(x, y)) consider(x, y); }
      var K = function (x, y) { return x + ',' + y; };
      if (key === 'tipWalk' || key === 'tipDig' || key === 'tipPickHoe' || key === 'tipMore')
        each(function (x, y) { return A.get(x, y) === T.FIELD && !s.plots[K(x, y)] && !s.debris[K(x, y)]; });
      else if (key === 'tipPlant' || key === 'tipPickSeeds') each(function (x, y) { var pl = s.plots[K(x, y)]; return pl && !pl.crop && !pl.sand; });
      else if (key === 'tipWater' || key === 'tipPickCan') each(function (x, y) { var pl = s.plots[K(x, y)]; return pl && pl.crop && !pl.wet; });
      else if (key === 'tipHarvest') each(function (x, y) { var pl = s.plots[K(x, y)]; return pl && pl.crop && OD.cropRipe(pl.crop); });
      else if (key === 'tipRefill') each(function (x, y) { return A.get(x, y) === T.WATER && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(function (d) { return !A.solid(x + d[0], y + d[1]); }); });
      else if (key === 'tipCamel') { var c = s.camel; if (c.area === s.area && !c.riding) best = { x: c.x, y: c.y - 14 }; else if (A.feeder) best = { x: A.feeder.x * TS + 8, y: A.feeder.y * TS + 8 }; }
      else if (key === 'tipSleep' && A.tent) best = { x: (A.tent.x + 1) * TS, y: (A.tent.y + 1) * TS };
      return best;
    },
    /* the guide arrow: a bouncing arrow over the target; when the target is off screen, an arrow at the
       edge of the screen points the way. Drawn in world pixels (inside the camera transform). */
    drawArrow: function (ctx, game, t) {
      if (!game || game.mode !== 'play' || game.cutscene || (OD.UI && OD.UI.isOpen && OD.UI.isOpen())) return;
      var tip = OD.Tutorial.tip(game); if (!tip) return;
      var g = OD.Tutorial.target(game, tip.key); if (!g) return;
      var R = OD.Render, Z = R.Z(), x0 = R.camX(), y0 = R.camY(), W = OD.VIEW_W / Z, H = OD.VIEW_H / Z, m = 14;
      var on = g.x > x0 + m && g.x < x0 + W - m && g.y > y0 + m + 10 && g.y < y0 + H - m;
      function arrow(x, y, ang, s) {           // a chunky pixel arrow with a dark outline, tip at (x, y)
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang); ctx.scale(s, s);
        var pts = [[0, 0], [-7, -7], [-3, -7], [-3, -14], [3, -14], [3, -7], [7, -7]];
        ctx.beginPath(); pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath();
        ctx.lineWidth = 2.2; ctx.strokeStyle = '#2b1d14'; ctx.stroke();
        ctx.fillStyle = '#ffd24a'; ctx.fill();
        ctx.fillStyle = '#fff3b0'; ctx.fillRect(-2, -13, 1.5, 6);
        ctx.restore();
      }
      if (on) {
        var bob = Math.abs(Math.sin(t * 4)) * 4;
        ctx.fillStyle = 'rgba(255,210,74,' + (0.18 + 0.12 * Math.sin(t * 4)).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(g.x, g.y + 5, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        var nud = OD.Tutorial.nudgeT !== undefined && t - OD.Tutorial.nudgeT < 0.8 ? 1 + 0.35 * Math.abs(Math.sin((t - OD.Tutorial.nudgeT) * 18)) : 1;   // v3.0 a nudge after a 'no'
        arrow(g.x, g.y - 3 - bob, 0, 0.95 * nud);
      } else {
        var cx = x0 + W / 2, cy = y0 + H / 2, dx = g.x - cx, dy = g.y - cy;
        var k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6));
        var pulse = 0.95 + 0.1 * Math.sin(t * 6);
        arrow(cx + dx * k, cy + dy * k, Math.atan2(dy, dx) - Math.PI / 2, pulse);
      }
    }
  };
})(window.OD);
