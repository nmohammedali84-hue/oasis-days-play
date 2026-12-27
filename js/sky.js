/* Oasis Days — v1.5 "Sky, Seasons & Clock": the sky. Replaces the light and weather pictures
 * of life.js with:
 *   - one smooth light curve that follows the game clock (OD.LIGHT_KEYS): dawn and sunrise
 *     05:30-07:00, full daylight 07:00-17:00, golden sunset 17:00-19:00, night 19:00-05:30
 *   - weather only dims the light a little (OD.SKY[w].dim): a rainy noon is grey, never dark
 *   - soft layered clouds that drift with the wind and cast moving shadows; rain and storms
 *     only come with a cloudy sky; lightning; morning fog that lifts by 10:00; blowing dust
 *   - the moon and stars at night. */
(function (OD) {
  'use strict';
  var Life = OD.Life, Weather = OD.Weather, W = OD.VIEW_W, H = OD.VIEW_H, hash = OD.Art.hash;
  if (OD.viewResize) OD.viewResize.push(function () { W = OD.VIEW_W; H = OD.VIEW_H; });   // v2.3
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function smooth(k) { return k * k * (3 - 2 * k); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- the light curve ---------- */
  Life.grade = function (minute) {
    var m = minute >= 1560 ? minute - 1440 : ((minute % 1560) + 1560) % 1560, K = OD.LIGHT_KEYS;
    for (var i = 1; i < K.length; i++) {
      if (m <= K[i][0]) {
        var a = K[i - 1], b = K[i], k = smooth((m - a[0]) / (b[0] - a[0]));
        return [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); });
      }
    }
    return K[K.length - 1][1].slice();
  };
  Life.lum = function (c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; };
  /* the final light colour: the time of day, a little greyer under clouds */
  Life.light = function (minute, w) {
    var g = Life.grade(minute), d = (OD.SKY[w] || OD.SKY.sunny).dim;
    return [0, 1, 2].map(function (j) { return Math.round(g[j] * d[j] / 255); });
  };
  Life.lightLevel = function (minute, w) { return Math.round(Life.lum(Life.light(minute, w))); };
  /* 0 by day .. 1 at night (from the clock only, so lanterns never light up for rain) */
  Life.night = function (minute) { return clamp((235 - Life.lum(Life.grade(minute))) / 140, 0, 1); };

  /* ---------- clouds ---------- */
  var Sky = OD.Sky = { weather: null, clouds: [], flash: 0, nextFlash: 3, lastT: 0 };
  function tone(w) { var c = OD.Weather.cover(w); return OD.SKY[w].dark ? 'dark' : (c >= 0.8 ? 'grey' : 'white'); }
  Sky.make = function (w) {
    var cover = OD.Weather.cover(w), n = cover < 0.08 ? 1 : Math.round(2 + cover * 10), big = cover >= 0.8 ? 1.5 : 1;
    Sky.weather = w; Sky.clouds = [];
    for (var i = 0; i < n; i++) Sky.clouds.push({ x: rnd(-90, W), y: rnd(-20, H - 40), s: rnd(0.75, 1.3) * big, seed: Math.floor(rnd(0, 6)), drift: rnd(0.8, 1.25) });
  };
  var cache = {};
  function cloudSprite(seed, t) {
    var key = seed + t;
    if (cache[key]) return cache[key];
    var c = document.createElement('canvas'); c.width = 160; c.height = 80;
    var g = c.getContext('2d'), col = { white: ['#e8ecf2', '#ffffff', '#cfd6e2'], grey: ['#a6adbb', '#c6ccd6', '#8a92a2'], dark: ['#6a7080', '#868c9a', '#4e5462'] }[t];
    var puffs = [];
    for (var i = 0; i < 6; i++) puffs.push([30 + i * 18 + hash(seed, i, 501) * 10, 44 - Math.sin(i / 5 * Math.PI) * 14 + hash(i, seed, 502) * 6, 14 + hash(seed, i * 3, 503) * 12]);
    function blob(dx, dy, color) {
      g.fillStyle = color;
      puffs.forEach(function (p) {     // stepped "pixel" circles
        for (var y = -p[2]; y <= p[2]; y += 2) { var w2 = Math.round(Math.sqrt(p[2] * p[2] - y * y) / 2) * 2; g.fillRect(Math.round(p[0] - w2 + dx), Math.round(p[1] + y + dy), w2 * 2, 2); }
      });
    }
    blob(2, 4, col[2]); blob(0, 0, col[0]); blob(-3, -4, col[1]);
    cache[key] = c;
    return c;
  }
  Sky.update = function (dt, game) {
    var w = game.mode === 'play' && game.state ? game.state.weather : 'sunny';
    if (Sky.weather !== w) Sky.make(w);
    var wind = OD.Weather.wind(w), sp = 3 + wind * 7;
    Sky.clouds.forEach(function (c) { c.x += sp * c.drift * dt; if (c.x > W + 20) { c.x = -90 * c.s - rnd(0, 60); c.y = rnd(-20, H - 40); } });
    if (w === 'heavyRain') { Sky.nextFlash -= dt; if (Sky.nextFlash <= 0) { Sky.flash = 1; Sky.nextFlash = rnd(4, 9); Sky.boltX = rnd(40, W - 40); } }
    Sky.flash = Math.max(0, Sky.flash - dt * 3);
  };
  var lifeUpdate = Life.update;
  Life.update = function (dt, game) { lifeUpdate(dt, game); Life.clouds = []; Sky.update(dt, game); };
  function drawShadows(ctx, w) {
    var cover = OD.Weather.cover(w), a = 0.06 + cover * 0.07;
    Sky.clouds.forEach(function (c) {
      var x = c.x + 24, y = c.y + 34, rx = 52 * c.s, ry = 18 * c.s;
      var gr = ctx.createRadialGradient(x, y, 4, x, y, rx);
      gr.addColorStop(0, 'rgba(30,28,60,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(30,28,60,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
      ctx.fillStyle = gr; ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2); ctx.restore();
    });
  }
  function drawBodies(ctx, w) {
    // v1.9.7: seen from above, a white cloud painted on the ground looked like a pale smear that stayed
    // on the screen (also at night); fair-weather clouds now show only their moving shadow, and the
    // grey/dark ones of rainy days stay faint
    var t = tone(w), alpha = { white: 0, grey: 0.12, dark: 0.16 }[t];
    if (!alpha) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
    Sky.clouds.forEach(function (c) { ctx.drawImage(cloudSprite(c.seed, t), Math.round(c.x), Math.round(c.y), 80 * c.s, 40 * c.s); });
    ctx.restore();
  }

  /* ---------- weather pictures ---------- */
  var drops = [];
  for (var i = 0; i < 170; i++) drops.push({ x: Math.random() * 360, y: Math.random() * 280, s: 0.7 + Math.random() * 0.6 });
  OD.Weather.draw = function (ctx, t, player) {
    var w = Weather.today(), k, d, s = OD.Game.state, minute = s ? s.minute : 600, wind = OD.Weather.wind(w);
    if (Sky.weather !== w) Sky.make(w);
    drawShadows(ctx, w);
    // morning fog, lifting by 10:00
    var fog = Weather.fog(minute);
    if (fog > 0) {
      ctx.fillStyle = 'rgba(236,238,242,' + (0.42 * fog).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      for (k = 0; k < 4; k++) {
        var fy = 20 + k * 58 + Math.sin(t * 0.2 + k) * 6, fx = ((t * 4 + k * 90) % (W + 160)) - 160;
        var gr = ctx.createLinearGradient(0, fy - 20, 0, fy + 20);
        gr.addColorStop(0, 'rgba(245,246,248,0)'); gr.addColorStop(0.5, 'rgba(245,246,248,' + (0.35 * fog).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(245,246,248,0)');
        ctx.fillStyle = gr; ctx.fillRect(fx, fy - 20, 260, 40); ctx.fillRect(fx - 300, fy - 20, 260, 40);
      }
    }
    // rain: only from a cloudy sky (cover >= 0.85)
    if (Weather.rainy(w) && OD.Weather.cover(w) >= 0.85) {
      var heavy = w === 'heavyRain', n = heavy ? 160 : 70, slant = heavy ? 1 : 0.5;
      ctx.fillStyle = heavy ? 'rgba(205,225,250,0.62)' : 'rgba(215,232,255,0.5)';
      for (k = 0; k < n; k++) {
        d = drops[k];
        var x = (d.x - t * 60 * d.s * slant) % 360, y = (d.y + t * 250 * d.s) % 280;
        if (x < 0) x += 360;
        x = Math.round((x - 20) * 2) / 2; y = Math.round((y - 20) * 2) / 2;
        for (var sg = 0; sg < (heavy ? 5 : 3); sg++) ctx.fillRect(x - sg * 0.5 * slant, y + sg * 1.2, 0.5, 1.4);
      }
      ctx.strokeStyle = 'rgba(225,240,255,0.55)'; ctx.lineWidth = 0.5;
      for (k = 0; k < (heavy ? 18 : 8); k++) {
        var ph = (t * 2.2 + k * 0.31) % 1, cyc = Math.floor(t * 2.2 + k * 0.31);
        var sx = hash(k, cyc, 410) * W, sy = 20 + hash(cyc, k, 411) * (H - 30);
        ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(sx, sy, 0.5 + ph * 2.5, 0.3 + ph, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (w === 'sandstorm') {
      ctx.fillStyle = 'rgba(214,170,100,0.30)'; ctx.fillRect(0, 0, W, H);
      for (k = 0; k < 4; k++) {
        var by = ((k * 80 + t * 10) % 320) - 40, bx = Math.sin(t * 0.5 + k) * 30;
        var g2 = ctx.createLinearGradient(0, by, 0, by + 70);
        g2.addColorStop(0, 'rgba(225,182,112,0)'); g2.addColorStop(0.5, 'rgba(225,182,112,0.32)'); g2.addColorStop(1, 'rgba(225,182,112,0)');
        ctx.fillStyle = g2; ctx.fillRect(bx - 40, by, W + 80, 70);
      }
    }
    if (w === 'sandstorm' || w === 'windy') {
      var dense = w === 'sandstorm' ? 150 : 60;
      ctx.fillStyle = w === 'sandstorm' ? 'rgba(244,214,156,0.75)' : 'rgba(236,212,166,0.55)';
      for (k = 0; k < dense; k++) {
        d = drops[k];
        var qx = (d.x + t * (w === 'sandstorm' ? 190 : 130) * d.s) % 360 - 20, qy = (d.y + t * 14 * d.s + Math.sin(t * 3 + k) * 4) % 280 - 20;
        ctx.fillRect(Math.round(qx * 2) / 2, Math.round(qy * 2) / 2, k % 4 ? 1 : 3, 0.5);
      }
      if (w === 'sandstorm' && player) {
        var gg = ctx.createRadialGradient(player.x, player.y - 8, 30, player.x, player.y - 8, 150);
        gg.addColorStop(0, 'rgba(200,150,80,0)'); gg.addColorStop(1, 'rgba(190,140,70,0.72)');
        ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      }
    }
    if (w === 'hot' || w === 'drought') {       // heat haze: a warm tint and slow shimmering bands (strongest at midday)
      var heat = 0.5 + 0.5 * clamp(1 - Math.abs(minute - 810) / 300, 0, 1);
      ctx.fillStyle = 'rgba(255,190,110,' + (0.07 * heat).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      for (k = 0; k < 7; k++) {
        var hy = (k * 37 + t * 9) % (H + 20) - 10;
        ctx.fillStyle = 'rgba(255,244,214,' + ((0.07 + 0.04 * Math.sin(t * 2 + k)) * heat).toFixed(3) + ')';
        for (var hx = 0; hx < W; hx += 8) ctx.fillRect(hx, Math.round(hy + Math.sin(t * 3 + hx * 0.08 + k) * 1.5), 8, 1);
      }
    }
    drawBodies(ctx, w);
    // lightning in a thunderstorm
    if (Sky.flash > 0) {
      ctx.fillStyle = 'rgba(240,244,255,' + (0.5 * Sky.flash).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      if (Sky.flash > 0.6) { ctx.fillStyle = '#ffffff'; var bx2 = Sky.boltX, y2 = 0; for (var j = 0; j < 9; j++) { var nx = bx2 + (hash(j, Math.floor(Sky.boltX), 520) - 0.5) * 14; ctx.fillRect(Math.min(bx2, nx), y2, Math.abs(nx - bx2) + 1, 1); ctx.fillRect(nx, y2, 1, 12); bx2 = nx; y2 += 12; } }
    }
    void wind;
  };

  /* ---------- weather icons for the new kinds of weather (16 x 16) ---------- */
  var iconOld = OD.Art.weatherIcon;
  OD.Art.weatherIcon = function (ctx, type, night) {
    var R = OD.Art.rect;
    function moon(cx, cy) { R(ctx, cx - 2, cy - 4, 3, 1, '#f4e8b0'); R(ctx, cx - 3, cy - 3, 3, 6, '#f4e8b0'); R(ctx, cx - 2, cy + 3, 3, 1, '#f4e8b0'); R(ctx, cx, cy - 3, 1, 1, '#d8c880'); R(ctx, cx, cy + 2, 1, 1, '#d8c880'); }
    // at night a clear sky shows the moon (today's icon follows what you see)
    if (night && (type === 'sunny' || type === 'hot' || type === 'drought' || type === 'windy')) {
      ctx.clearRect(0, 0, 16, 16); moon(8, 8); R(ctx, 12, 3, 1, 1, '#fff6d0'); R(ctx, 3, 12, 1, 1, '#fff6d0'); R(ctx, 13, 11, 1, 1, '#fff6d0');
      if (type === 'windy') [[1, 13, 8], [6, 15, 9]].forEach(function (l) { R(ctx, l[0], l[1], l[2], 1, '#8aa0b0'); });
      return;
    }
    if (night && type === 'partly') { ctx.clearRect(0, 0, 16, 16); moon(7, 6); R(ctx, 4, 10, 12, 4, '#c8d0da'); R(ctx, 6, 8, 6, 3, '#c8d0da'); R(ctx, 4, 14, 12, 1, '#98a0aa'); return; }
    if (night && type === 'fog') { ctx.clearRect(0, 0, 16, 16); moon(8, 5); [9, 12, 15].forEach(function (y, i) { R(ctx, 1 + i, y - 1, 14 - i * 2, 2, i % 2 ? '#d8dce2' : '#c0c6ce'); }); return; }
    function sun(cx, cy) { R(ctx, cx - 3, cy - 2, 6, 4, '#f2c040'); R(ctx, cx - 2, cy - 3, 4, 6, '#f2c040'); [[0, -5], [-5, 0], [4, 0], [-4, -4], [3, -4]].forEach(function (p) { R(ctx, cx + p[0], cy + p[1], 1, 1, '#f2a020'); }); }
    function cloud(cx, cy, c, sh) { R(ctx, cx - 6, cy - 1, 12, 4, c); R(ctx, cx - 4, cy - 3, 6, 3, c); R(ctx, cx, cy - 4, 4, 4, c); R(ctx, cx - 6, cy + 2, 12, 1, sh); }
    if (type === 'partly') { ctx.clearRect(0, 0, 16, 16); sun(6, 6); cloud(10, 10, '#f0f4f8', '#c8d0da'); return; }
    if (type === 'overcast') { ctx.clearRect(0, 0, 16, 16); cloud(6, 6, '#b8c0ca', '#98a0aa'); cloud(10, 11, '#d4dae2', '#a8b0ba'); return; }
    if (type === 'windy') { ctx.clearRect(0, 0, 16, 16); [[2, 4, 10], [1, 8, 13], [3, 12, 9]].forEach(function (l) { R(ctx, l[0], l[1], l[2], 1, '#8aa0b0'); R(ctx, l[0] + l[2], l[1] - 1, 1, 1, '#8aa0b0'); }); R(ctx, 12, 13, 1, 1, '#c8964e'); R(ctx, 14, 9, 1, 1, '#c8964e'); return; }
    if (type === 'fog') { ctx.clearRect(0, 0, 16, 16); sun(8, 5); [9, 12, 15].forEach(function (y, i) { R(ctx, 1 + i, y - 1, 14 - i * 2, 2, i % 2 ? '#d8dce2' : '#c0c6ce'); }); return; }
    if (type === 'heavyRain') { iconOld(ctx, type); R(ctx, 9, 8, 2, 2, '#f8e060'); R(ctx, 8, 10, 2, 2, '#f8e060'); R(ctx, 9, 12, 1, 2, '#f8e060'); return; }
    iconOld(ctx, type);
  };

  /* ---------- light, lanterns, moon and stars ---------- */
  function glow(ctx, x, y, r, a, col) {
    var g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(' + col + ',' + (a * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  Life.drawLight = function (ctx, game, minute, t) {
    var w = game.mode === 'play' && game.state ? game.state.weather : 'sunny';
    var c = Life.light(minute, w), n = Life.night(minute), cover = OD.Weather.cover(w), m = minute >= 1560 ? minute - 1440 : minute;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(' + c.join(',') + ')'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // golden glow: sunset 17:00-19:00 and sunrise 05:30-07:00, hidden behind thick clouds
    var gold = m > 1020 && m < 1140 ? Math.sin(Math.PI * (m - 1020) / 120) : (m > 330 && m < 420 ? 0.6 * Math.sin(Math.PI * (m - 330) / 90) : 0);
    gold *= 1 - Math.min(1, cover);
    if (gold > 0) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,170,80,' + (0.11 * gold).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    if (n > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      var CX = OD.Render.camX ? OD.Render.camX() : 0, CY = OD.Render.camY ? OD.Render.camY() : 0;      // v1.7: lights are in the world, the camera moves
      var Z = OD.Render.Z ? OD.Render.Z() : 1;                                                         // v1.7.2: and the closer camera
      Life.lights.concat(OD.World && OD.Map ? OD.World.extraLights(OD.Map, game.state) : []).forEach(function (l, i) {
        var fl = 0.92 + 0.08 * Math.sin(t * 9 + i * 2.1);
        glow(ctx, (l.x - CX) * Z, (l.y - CY) * Z, l.r * Z, n * 0.64 * l.k * fl, '255,168,70');      // v1.9.1: warmer, a little stronger lamp glow
        if (l.win) { ctx.fillStyle = 'rgba(255,214,120,' + (n * 0.8).toFixed(2) + ')'; ctx.fillRect((l.x - 2 - CX) * Z, (l.y - 2 - CY) * Z, 4 * Z, 4 * Z); }
      });
      var p = game.player;
      if (p && game.mode === 'play' && !game.cutscene) glow(ctx, (p.x - CX) * Z, (p.y - 8 - CY) * Z, 24 * Z, n * 0.22, '255,200,130');
      ctx.globalCompositeOperation = 'source-over';
      if (n > 0.45 && cover < 0.6 && w !== 'sandstorm') {
        var vis = n * (1 - cover);
        for (var i = 0; i < 30; i++) {
          var sx = Math.floor(hash(i, 1, 900) * W * 2) / 2, sy = Math.floor(hash(i, 2, 900) * 30) / 2;
          var tw = 0.5 + 0.5 * Math.sin(t * (1.5 + hash(i, 3, 900) * 2) + i);
          ctx.fillStyle = 'rgba(255,250,225,' + (vis * tw).toFixed(2) + ')'; ctx.fillRect(sx, sy, 0.5, 0.5);
          if (i % 7 === 0 && tw > 0.8) { ctx.fillRect(sx - 0.5, sy, 1.5, 0.5); ctx.fillRect(sx, sy - 0.5, 0.5, 1.5); }
        }
        // the moon: a crescent at the top right
        var mx = W - 26, my = 9;
        ctx.fillStyle = 'rgba(255,248,214,' + vis.toFixed(2) + ')';
        for (var yy = -5; yy <= 5; yy += 0.5) for (var xx = -5; xx <= 5; xx += 0.5) {
          var inO = xx * xx + yy * yy <= 25, inI = (xx - 2.5) * (xx - 2.5) + (yy + 1.5) * (yy + 1.5) <= 19.4;
          if (inO && !inI) ctx.fillRect(mx + xx, my + yy, 0.5, 0.5);
        }
        Sky.moonShown = true;
      } else Sky.moonShown = false;
    } else Sky.moonShown = false;
  };
})(window.OD);
