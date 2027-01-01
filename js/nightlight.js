/* Oasis Days — v5.7: the night by the water and by the houses.
 *   MOON     on a clear night the moon lies on the sea as a path of light, and as a small moon in every pool
 *   LAMPS    lamps where the night had none: the palm hut, the pearl merchant and the dhow on the coast, the stairs
 *            of the terraces, the grove's pool, the windows of the family house
 * Only for the eyes: nothing is saved, nothing changes the game. Settings > "Rich light and shadows" turns the moon on
 * the water off; a slow device loses it too; "reduce motion" keeps it still. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, NL = OD.NightLight = {}, pools = {}, O = '#3b2418';
  OD.NIGHT = {
    path: 8 * 16 + 8,                                          // where the moon stands over the sea (world x): left of the jetty, nothing floats there
    /* standing lamps (foot of the lamp, world pixels) */
    lamps: {
      coast: [[3 * 16 + 3, 5 * 16], [21 * 16 - 3, 4 * 16 + 2]],
      terraces: [[14 * 16 - 1, 7 * 16], [7 * 16 - 1, 11 * 16], [18 * 16 - 1, 15 * 16], [12 * 16 - 1, 19 * 16]],
      grove: [[9 * 16 + 3, 13 * 16 + 13]]
    }
  };
  /* 0 by day .. 1 on a clear night: it comes up after the sunset (19:00) and is gone before the sunrise (05:30) */
  NL.moon = function (minute, weather) {
    var m = minute >= 1440 ? minute - 1440 : minute, up = m < 720 ? Math.max(0, Math.min(1, (330 - m) / 40)) : Math.max(0, Math.min(1, (m - 1140) / 45));
    return weather === 'sandstorm' ? 0 : up * OD.Life.night(minute) * (1 - Math.min(1, OD.Weather.cover(weather) * 1.3));
  };
  /* the middle of each pool: two by two tiles of water with water around, far enough from each other */
  NL.pools = function (area) {
    if (pools[area.id]) return pools[area.id];
    var T = OD.MapT, out = [];
    function wet(x, y) { var t = area.get(x, y); return t === T.WATER || t === T.SPRING; }      // not the rain tank: it can be empty
    if (!area.seaRow) for (var y = 0; y < area.h - 1; y++) for (var x = 0; x < area.w - 1; x++)
      if (wet(x, y) && wet(x + 1, y) && wet(x, y + 1) && wet(x + 1, y + 1)) { var q = { x: (x + 1) * TS, y: (y + 1) * TS }; if (!out.some(function (o) { return Math.abs(o.x - q.x) + Math.abs(o.y - q.y) < 7 * TS; })) out.push(q); }
    return (pools[area.id] = out);
  };
  /* on the finished picture; the numbers are world pixels, the camera is at cx, cy */
  NL.draw = function (ctx, area, k, t, cx, cy, Z, level) {
    if (k < 0.03 || level < 2) return false;
    var still = OD.Fx && OD.Fx.still(), tt = still ? 0 : t, H = OD.VIEW_H / Z;
    function bar(x, y, w, h, a) { ctx.fillStyle = 'rgba(255,240,200,' + Math.max(0, Math.min(1, a * k)).toFixed(3) + ')'; ctx.fillRect((Math.round(x * 2) / 2 - cx) * Z, (Math.round(y * 2) / 2 - cy) * Z, w * Z, h * Z); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (area.seaRow) {
      var y0 = area.seaRow * TS + 12, X = OD.NIGHT.path;
      for (var i = 0, y = y0; y < cy + H && i < 60; i++, y += 3) {
        var w = 9 + i * 0.75, sway = Math.sin(tt * 1.1 + i * 0.9) * 2.5, f = 0.5 + 0.5 * Math.sin(tt * 1.7 + i * 2.3);
        bar(X - w / 2 + sway, y, w, 1, 0.16 + 0.3 * f);
        bar(X - w / 5 + sway * 0.6, y + 0.5, w * 0.4, 1, 0.3 + 0.4 * f);
        if (i % 3 === 0) bar(X + (i % 2 ? 1 : -1) * (w * 0.8 + 3 * f) + sway, y + 1, 3, 0.5, 0.5 * f);      // loose sparks beside it
      }
    } else NL.pools(area).forEach(function (p) {
      for (var j = -4; j <= 4; j++) { var r = Math.sqrt(20 - j * j), s = Math.sin(tt * 1.6 + j * 1.3) * 1.1; bar(p.x - r + s, p.y + j, r * 2, 0.75, 0.62); }
      for (j = 0; j < 4; j++) bar(p.x - 3 + Math.sin(tt * 1.2 + j * 2) * 2 + (j % 2), p.y + 7 + j * 2, 6 - j, 0.5, 0.4 - j * 0.07);
    });
    ctx.restore(); return true;
  };
  var light0 = OD.Life.drawLight;
  OD.Life.drawLight = function (ctx, game, minute, t) {
    light0.apply(this, arguments);
    if (!ctx.canvas || ctx.canvas.id !== 'view' || game.mode !== 'play' || !OD.Map || OD.isSelfTest && !NL.testOn) return;
    var R = OD.Render;
    NL.draw(ctx, OD.Map, NL.moon(minute, game.state.weather), t, R.camX(), R.camY(), R.Z(), OD.Depth ? OD.Depth.level() : 1);
  };

  /* ---------- the lamps ---------- */
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  NL.lamp = function (g, x, y, lit) {                            // an iron post with a hanging lamp, 15 pixels high
    R(g, x - 3, y - 0.5, 7, 1, 'rgba(59,36,24,0.3)');
    R(g, x - 1, y - 14, 2, 14, O); R(g, x - 0.5, y - 13.5, 0.5, 13, '#8a6a4a'); R(g, x - 1, y - 14.5, 6, 1, O);
    R(g, x + 2, y - 13, 4, 6, O); R(g, x + 2.5, y - 12, 3, 4, lit ? '#ffd870' : '#d8b47c'); if (lit) R(g, x + 3.5, y - 11, 1, 2, '#fff6d8');
  };
  NL.lit = function (s) { return !!s && OD.Life.night(s.minute) > 0.12; };
  NL.sprites = function (ctx, area, t, push) {
    var s = OD.Game.mode === 'play' && OD.Game.state, lit = NL.lit(s);
    (OD.NIGHT.lamps[area.id] || []).forEach(function (p) { push(p[1], function () { NL.lamp(ctx, p[0], p[1], lit); }); });
  };
  var extra0 = OD.World.extraLights;
  OD.World.extraLights = function (area, s) {
    var out = (extra0.apply(this, arguments) || []).slice(); if (!s || !area) return out;
    (OD.NIGHT.lamps[area.id] || []).forEach(function (p) { out.push({ x: p[0] + 4, y: p[1] - 10, r: 28, k: 0.9 }); });
    if (area.id === 'coast') area.objects.forEach(function (o) {
      if (o.t === OD.MapT.HUT) out.push({ x: o.x * TS + 40.5, y: o.y * TS + 15, r: 16, k: 0.8, win: true });
      if (o.t === OD.MapT.DHOW) out.push({ x: o.x * TS + 26, y: o.y * TS + 2, r: 24, k: 0.8 });
    });
    if (area.id === 'farm' && area.tent && OD.Family && OD.Family.lv(s) >= 1) [6, 27].forEach(function (d) { out.push({ x: area.tent.x * TS + d, y: area.tent.y * TS + 16, r: 15, k: 0.8, win: true }); });
    return out;
  };
})(window.OD);
