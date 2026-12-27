/* Oasis Days — desert weather: the daily roll and tomorrow's forecast, what each
 * weather does to the farm, and how it looks. Chances and wording are in data.js
 * (OD.WEATHER); amounts are in OD.CONFIG. Cozy rules: the first days are sunny,
 * never two hazardous days in a row, and crops only die after days of neglect. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, W = OD.WEATHER;

  var Weather = OD.Weather = { rnd: Math.random };

  /* weather for a day, given the day before */
  Weather.roll = function (prev, day) {
    if (day <= OD.CALM_DAYS) return 'sunny';
    var prevHazard = W[prev] && W[prev].hazard;
    var list = OD.WEATHER_ORDER.filter(function (k) { return !(prevHazard && W[k].hazard); });
    // droughts come a little more often once the Falaj land is open
    var st = OD.Game && OD.Game.state, extra = st && st.journey && st.journey.unlocked.falaj ? OD.FALAJ.droughtExtra : 0;
    function w(k) { return W[k].chance + (k === 'drought' ? extra : 0); }
    var total = list.reduce(function (a, k) { return a + w(k); }, 0), r = Weather.rnd() * total;
    for (var i = 0; i < list.length; i++) { r -= w(list[i]); if (r < 0) return list[i]; }
    return 'sunny';
  };
  Weather.init = function (s) { s.weather = 'sunny'; s.forecast = Weather.roll('sunny', s.day + 1); };
  /* a new day: tomorrow's forecast becomes today, and a new forecast is made (both are saved) */
  Weather.advance = function (s) {
    s.weather = s.forecast || Weather.roll(s.weather, s.day);
    s.forecast = Weather.roll(s.weather, s.day + 1);
  };
  Weather.today = function () { var s = OD.Game.state; return s && OD.Game.mode === 'play' ? s.weather : 'sunny'; };
  Weather.is = function (k) { return Weather.today() === k; };
  Weather.rainy = function (k) { k = k || Weather.today(); return k === 'lightRain' || k === 'heavyRain'; };
  Weather.waterLevel = function () { var w = Weather.today(); return w === 'drought' ? 'low' : (Weather.rainy(w) ? 'high' : 'normal'); };
  /* how much water the can gets from a refill */
  Weather.refill = function (cap) { return Weather.is('drought') ? Math.ceil(cap * C.droughtRefill) : cap; };

  /* Uncle Saeed's morning words: today and tomorrow */
  Weather.saying = function (s) {
    var name = s.camel ? s.camel.name : C.camelName;
    var t = W[s.weather].today.replace('{camel}', name), f = W[s.forecast].tomorrow.replace('{camel}', name);
    return t + ' ' + f;
  };

  /* start of the day: rain waters every plot */
  Weather.morning = function (s) {
    if (Weather.rainy(s.weather)) OD.Game.eachPlot(s, function (p) { if (!p.sand) { p.wet = true; p.wet2 = true; } });
  };

  function lowTile(x, y) { return C.floodRows.indexOf(y) >= 0; }
  Weather.protectedByDitch = function (s, x, y) {
    return Object.keys(s.ditches || {}).some(function (k) {
      var p = k.split(','), dx = Math.abs(+p[0] - x), dy = Math.abs(+p[1] - y);
      return dx <= C.ditchReach && dy <= C.ditchReach;
    });
  };
  /* end of the day, after the crops grew: floods and sand */
  Weather.night = function (s) {
    var news = [];
    if (s.weather === 'heavyRain') {
      var flooded = 0;
      Object.keys(s.plots).forEach(function (k) {
        var p = s.plots[k], xy = k.split(','), x = +xy[0], y = +xy[1];
        if (p.crop && lowTile(x, y) && !Weather.protectedByDitch(s, x, y)) {
          p.crop.growth = Math.max(0, p.crop.growth - C.floodLoss); flooded++;
        }
      });
      if (flooded) news.push(['flooded', { n: flooded }, 'warn']);
    }
    if (s.weather === 'sandstorm') {
      // sand settles on worked land: plots and cleared field tiles (wild land is already rough)
      var field = [], area = OD.Areas.farm, T = OD.MapT;
      for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) {
        var kk = x + ',' + y;
        if (area.get(x, y) === T.FIELD && (s.plots[kk] ? !s.plots[kk].sand : !s.debris[kk])) field.push(kk);
      }
      var n = 0;
      for (var i = 0; i < C.sandTiles && field.length; i++) {
        var k2 = field.splice(Math.floor(Weather.rnd() * field.length), 1)[0];
        if (s.plots[k2]) s.plots[k2].sand = true; else if (!s.debris[k2]) s.debris[k2] = 'sand';
        n++;
      }
      if (n) news.push(['sanded', { n: n }, 'warn']);
    }
    return news;
  };
  /* every game hour of a sandstorm the camel loses happiness if she is not in her shelter */
  Weather.hour = function (s) {
    if (s.weather !== 'sandstorm' || !s.camel) return false;
    if (OD.Camel.inShelter(s)) return false;
    s.camel.happiness = Math.max(0, s.camel.happiness - C.camelStormLoss);
    return true;
  };

  /* ---------------- how it looks ---------------- */
  var drops = [];
  for (var i = 0; i < 120; i++) drops.push({ x: Math.random() * 340, y: Math.random() * 260, s: 0.6 + Math.random() * 0.6 });
  Weather.draw = function (ctx, t, player) {
    var w = Weather.today(), Wd = OD.VIEW_W, H = OD.VIEW_H, k, d;
    if (w === 'lightRain' || w === 'heavyRain') {
      var heavy = w === 'heavyRain', n = heavy ? 120 : 45;
      ctx.fillStyle = heavy ? 'rgba(40,60,90,0.22)' : 'rgba(90,110,140,0.10)';
      ctx.fillRect(0, 0, Wd, H);
      ctx.fillStyle = heavy ? 'rgba(200,225,255,0.65)' : 'rgba(210,230,255,0.5)';
      for (k = 0; k < n; k++) {
        d = drops[k];
        var x = (d.x - t * 40 * d.s) % 340, y = (d.y + t * 220 * d.s) % 260;
        if (x < 0) x += 340;
        ctx.fillRect(Math.round(x) - 10, Math.round(y) - 10, 1, heavy ? 5 : 3);
      }
    } else if (w === 'sandstorm') {
      ctx.fillStyle = 'rgba(214,170,100,0.38)'; ctx.fillRect(0, 0, Wd, H);
      ctx.fillStyle = 'rgba(240,210,150,0.8)';
      for (k = 0; k < 110; k++) {
        d = drops[k];
        var sx = (d.x + t * 160 * d.s) % 340 - 10, sy = (d.y + Math.sin(t * 2 + k) * 6) % 260 - 10;
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 1);
      }
      // poor visibility: the sand thickens away from the farmer
      if (player) {
        var g = ctx.createRadialGradient(player.x, player.y - 8, 30, player.x, player.y - 8, 150);
        g.addColorStop(0, 'rgba(200,150,80,0)'); g.addColorStop(1, 'rgba(190,140,70,0.75)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, H);
      }
    } else if (w === 'hot') {
      ctx.fillStyle = 'rgba(255,170,60,0.08)'; ctx.fillRect(0, 0, Wd, H);
      ctx.fillStyle = 'rgba(255,240,200,0.10)';
      for (k = 0; k < 6; k++) { var hy = (k * 41 + t * 12) % H; ctx.fillRect(0, Math.round(hy), Wd, 1); }
    } else if (w === 'drought') {
      ctx.fillStyle = 'rgba(230,190,110,0.10)'; ctx.fillRect(0, 0, Wd, H);
    }
  };
})(window.OD);
