/* Oasis Days — v4.3 "The Mountain Terraces": the pictures. Our own art, rules in ART_STYLE.md.
 *   AT.ground(ctx, area)   drawn once into the still ground: the wadi bed, the stone steps, the water channels
 *   AT.wadi / green / stream / pit      the floor while you play (water in the wadi, mended terraces, the gate's water)
 *   AT.wall(ctx, i, y, state)           a dry-stone wall (i 0 = the lowest): 'broken' | 'loose' | 'good'
 *   AT.tank / gate / house / juniper / boulder / hive / cairn / goat / falcon, AT.stone and AT.honey (small icons) */
(function (OD) {
  'use strict';
  var Art = OD.Art, TS = OD.TILE, hash = Art.hash;
  var AT = OD.ArtTerraces = {};
  var OUT = '#3b2418', S = ['#6b6055', '#8c8071', '#aba08d', '#c8bda8', '#e6dcc9'], W = ['#4a2e18', '#6e4626', '#8e6034', '#b08048', '#cfa066'], B = ['#21738b', '#2d8b9e', '#4fa9ae', '#93d4cc', '#e2f6ec'];
  var STEPS = [10, 16, 5, 12], X1 = 21 * TS;            // where the steps cut each wall (tile), where the walls end (the wadi)
  function f(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function half(v) { return Math.round(v * 2) / 2; }
  function ell(g, x, y, rx, ry, c) {                     // a filled oval of half-pixel rows (no blur)
    g.fillStyle = c; for (var j = -ry; j < ry; j += 0.5) { var k = 1 - Math.pow((j + 0.25) / ry, 2); if (k <= 0) continue; var w = half(rx * Math.sqrt(k)); g.fillRect(x - w, y + j, w * 2, 0.5); }
  }
  /* one field stone with an outline, light from the top left */
  function stone(g, x, y, w, h, n) {
    var c = 1 + Math.floor(hash(n, 3, 1601) * 3);
    f(g, x + 0.5, y, w - 1, h, OUT); f(g, x, y + 0.5, w, h - 1, OUT);
    f(g, x + 0.5, y + 0.5, w - 1, h - 1, S[c]); f(g, x + 1, y + 0.5, w - 2, 0.5, S[c + 1]); f(g, x + 0.5, y + 1, 0.5, h - 2, S[c + 1]); f(g, x + 0.5, y + h - 1, w - 1, 0.5, S[c - 1]);
    if (hash(n, 5, 1602) > 0.7) f(g, x + 1.5 + Math.floor(hash(n, 6, 1603) * (w - 3)), y + 1.5, 1, 0.5, S[c - 1]);
  }

  /* ---------------- people ---------------- */
  Art.LOOKS.ummsuhail = { robe: '#7a4a6a', robeS: '#5c3450', robeD: '#44263c', trim: '#d9a441', head: 'shayla', cloth: '#4a5a9a', clothS: '#33406e', skin: '#b47244', skinS: '#8a5430', sandal: '#4a2e18' };
  Art.PORTRAIT_BG.ummsuhail = ['#c9d6dc', '#8ea2ac'];

  /* ---------------- the still ground ---------------- */
  function bankL(y) { return X1 + 3 + 2.5 * Math.sin(y / 17) + 1.5 * Math.sin(y / 6.3); }      // the two banks of the wadi at world y
  function bankR(y) { return X1 + 29 + 2.5 * Math.sin(y / 19 + 2) + 1.5 * Math.sin(y / 7.1); }
  AT.bankL = bankL; AT.bankR = bankR;
  AT.ground = function (g, area) {
    var H = area.h * TS, i, y, x, n;
    // the wadi: a bed of pebbles between two cut banks
    for (y = 0; y < H; y += 0.5) {
      var a = half(bankL(y)), b = half(bankR(y));
      f(g, a - 2, y, 2, 0.5, '#8a7458'); f(g, a, y, b - a, 0.5, '#b3a68f'); f(g, a, y, 2, 0.5, '#7c6b55'); f(g, a + 2, y, 1.5, 0.5, '#978870'); f(g, b, y, 1.5, 0.5, '#e0d4bc');
    }
    for (i = 0; i < 520; i++) {
      y = Math.floor(hash(i, 1, 1610) * H * 2) / 2; x = bankL(y) + 3 + hash(i, 2, 1610) * (bankR(y) - bankL(y) - 6); n = hash(i, 3, 1610);
      f(g, half(x), y, n > 0.7 ? 2.5 : 1.5, n > 0.7 ? 1.5 : 1, S[1 + Math.floor(n * 3)]); f(g, half(x), y, n > 0.7 ? 1.5 : 1, 0.5, S[3 + (n > 0.5 ? 1 : 0)]);
    }
    for (i = 0; i < 16; i++) { y = 10 + hash(i, 4, 1611) * (H - 20); x = i % 2 ? bankL(y) + 1 : bankR(y) - 6; stone(g, half(x), half(y), 4 + Math.floor(hash(i, 5, 1611) * 3), 3, i); }
    // stone steps through each wall
    STEPS.forEach(function (sx, k) {
      var X = sx * TS, Y = (18 - k * 4) * TS;
      f(g, X, Y - 3, 32, 22, OUT);
      for (i = 0; i < 5; i++) { f(g, X + 0.5, Y - 2.5 + i * 4.2, 31, 4.2, S[2]); f(g, X + 0.5, Y - 2.5 + i * 4.2, 31, 2.5, S[3]); f(g, X + 0.5, Y - 2.5 + i * 4.2, 31, 0.5, S[4]); f(g, X + 0.5, Y + 1 + i * 4.2, 31, 0.5, S[0]);
        for (n = 0; n < 4; n++) f(g, half(X + 4 + n * 8 + hash(n, i, 1612) * 5), Y - 2 + i * 4.2, 0.5, 2.5, S[1]); }
    });
    // the water channels: down the left edge, and along the pits of every terrace
    channel(function (x0, y0, w, h) { f(g, x0 - 1, y0 - 1, w + 2, h + 2, '#8f836f'); f(g, x0 - 1, y0 - 1, w + 2, 0.5, S[4]); f(g, x0, y0, w, h, '#6b5a45'); f(g, x0, y0, w, 0.5, '#4a3c2e'); }, 1);
  };
  /* the pieces of the channel, from the gate down; k 0..1 = how far the water has come */
  function channel(draw, k) {
    var X = TS + 7, top = 4 * TS - 1, end = 16 * TS + 14, y1 = top + (end - top) * k;
    draw(X, top, 2, y1 - top);
    [4, 8, 12, 16].forEach(function (row) {
      var y = row * TS + 14, q = Math.max(0, Math.min(1, (y1 - y + 2) / 40 + (k >= 1 ? 1 : 0))); if (y1 < y - 2) return;
      if (q > 0) draw(X, y, (18 * TS + 8 - X) * q, 2);
    });
  }
  AT.stream = function (g, sec, t) {
    var fade = Math.min(1, (40 - sec) / 6); g.save(); g.globalAlpha = Math.max(0, fade);
    channel(function (x, y, w, h) {
      f(g, x, y, w, h, B[1]); f(g, x, y, w > h ? w : 0.5, w > h ? 0.5 : h, B[2]);
      var long = w > h, len = long ? w : h; for (var i = 0; i < len; i += 9) { var p = (i + t * 26) % len; f(g, long ? x + p : x + 0.5, long ? y + 0.5 : y + p, long ? 3 : 0.5, long ? 0.5 : 3, B[4]); }
    }, Math.min(1, sec / 3.2)); g.restore();
  };

  /* water in the wadi: little pools when it is dry, a stream in light rain, a brown flood in a thunderstorm */
  AT.wadi = function (g, t, weather) {
    var flood = weather === 'heavyRain', rain = flood || weather === 'lightRain', y, i, c = flood ? ['#7d6a4e', '#97825f', '#c9b48c'] : [B[1], B[2], B[4]];
    if (!rain) {
      [40, 128, 214, 330].forEach(function (py, k) { var px = X1 + 16 + (k % 2 ? 4 : -4); ell(g, px, py, 7, 3, '#7c6b55'); ell(g, px, py, 6.5, 2.5, B[1]); ell(g, px - 1, py - 0.5, 4, 1.2, B[2]); if (Math.sin(t * 1.6 + k * 2) > 0.3) f(g, px - 2, py - 1, 3, 0.5, B[4]); });
      return;
    }
    for (y = 0; y < 24 * TS; y += 2) {
      var a = bankL(y) + (flood ? 1 : 8) + Math.sin(y / 9 + t * 2) * 0.8, b = bankR(y) - (flood ? 0.5 : 8) + Math.sin(y / 11 - t * 2) * 0.8;
      f(g, half(a), y, half(b - a), 2, c[0]); f(g, half(a + 2), y, half(b - a - 5), 2, c[1]);
    }
    for (i = 0; i < (flood ? 60 : 26); i++) {
      var p = (hash(i, 1, 1620) * 384 + t * (flood ? 120 : 46) * (0.7 + hash(i, 2, 1620) * 0.6)) % 384, l = bankL(p) + (flood ? 3 : 9), r = bankR(p) - (flood ? 5 : 11);
      f(g, half(l + (r - l) * hash(i, 3, 1620)), half(p), 0.5 + (flood ? 0.5 : 0), 3 + hash(i, 4, 1620) * 3, c[2]);
    }
  };

  /* a mended terrace: grass, herbs and little flowers along its strip of soil */
  AT.green = function (g, i, season) {
    var c = Art.sprite('terGreen' + i + season, 320, 40, function (q) {
      var G = (OD.ArtOasis.PAL.grass[season] || OD.ArtOasis.PAL.grass.spring), k, x, y, n;
      for (k = 0; k < 150; k++) {
        x = 3 + Math.floor(hash(k, i, 1630) * 312); y = Math.pow(hash(k, i, 1631), 0.8) * 34 + 2; n = hash(k, i, 1632);
        if (x > STEPS[i] * TS - 20 && x < STEPS[i] * TS + 18) continue;
        f(q, x, y, 0.5, 2.5, G[0]); f(q, x + 1, y - 1, 0.5, 3.5, G[1]); f(q, x + 2, y + 0.5, 0.5, 2, G[2]); f(q, x + 1, y - 1, 0.5, 0.5, G[3]);
        if (n > 0.88) { f(q, x + 0.5, y - 2, 1.5, 1.5, n > 0.94 ? '#f3e6c8' : '#c06a8a'); f(q, x + 1, y - 1.5, 0.5, 0.5, '#f6d77a'); }
      }
    });
    Art.put(g, c, TS, (15 - i * 4) * TS + 6);
  };
  /* a tree pit: a ring of stones round the soil */
  AT.pit = function (g, X, Y, wet, ready) {
    var c = Art.sprite('terPit' + (wet ? 'w' : 'd') + (ready ? 1 : 0), 18, 14, function (q) {
      ell(q, 9, 7, 8.5, 6.5, OUT); ell(q, 9, 7, 8, 6, S[2]); ell(q, 9, 6.5, 7.5, 5, S[3]);
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; f(q, half(9 + Math.cos(a) * 7), half(6.7 + Math.sin(a) * 5.2), 0.5, 1.5, S[0]); }
      var R = !ready ? ['#8f7a5e', '#a58f70', '#b8a283'] : (wet ? ['#2b1910', '#3e2618', '#66402b'] : ['#55361f', '#835535', '#b08158']);
      ell(q, 9, 7, 5.5, 3.8, R[0]); ell(q, 9, 7.5, 5, 3, R[1]);
      for (i = 0; i < 9; i++) f(q, half(5 + hash(i, 1, 1640) * 8), half(5.5 + hash(i, 2, 1640) * 4), 1, 0.5, R[2]);
      if (!ready) { stone(q, 6, 5, 3.5, 2.5, 4); stone(q, 9.5, 7, 3, 2, 8); }
    });
    Art.put(g, c, X - 1, Y + 2);
  };

  /* ---------------- the dry-stone walls: rows of field stones that hold the terrace above ---------------- */
  AT.wall = function (g, i, y, state) {
    var c = Art.sprite('terWall' + i + state, 324, 34, function (q) {
      var x, r, n = i * 977, sx = STEPS[i] * TS, gap = 6 * TS + i * 40;
      function top(px) {                                  // how much of the wall is left at px (0 .. 1)
        if (state === 'good') return 1;
        if (state === 'loose') return Math.abs(px - gap) < 22 ? 0.25 + Math.abs(px - gap) / 40 : 1;
        var v = 0.5 + 0.5 * Math.sin(px / 23 + i * 2) + 0.35 * Math.sin(px / 9.5 + i); return Math.max(0.12, Math.min(0.95, v * 0.75));
      }
      for (x = 0; x < 320; x += 0.5) {                    // the earth behind the stones
        if (x >= sx - TS && x < sx + TS) continue;
        var h = top(x), y0 = half(20 - 18 * h); f(q, x, y0, 0.5, 20 - y0, '#5a4834'); if (h < 0.9) { f(q, x, 3 + half(hash(Math.floor(x / 4), i, 1650) * 3), 0.5, y0 - 3, '#8a6e4e'); f(q, x, y0 - 1, 0.5, 1, '#a58a66'); }
      }
      for (r = 0; r < 4; r++) for (x = -hash(r, i, 1651) * 5; x < 320;) {
        var w = 5 + Math.floor(hash(++n, r, 1652) * 6), a = Math.max(0, half(x)), b = Math.min(320, half(x + w)); x += w;
        if (b > sx - TS && a < sx + TS) { if (a < sx - TS) b = sx - TS; else if (b > sx + TS) a = sx + TS; else continue; }
        if (b - a < 2.5 || (r + 1) / 4 > top((a + b) / 2) + 0.08) continue;
        stone(q, a, 15.5 - r * 4.5, b - a, 5, n);
      }
      for (x = 0; x < 320; x += 0.5) if ((x < sx - TS || x >= sx + TS) && top(x) > 0.9) { f(q, x, 1.5, 0.5, 0.5, S[4]); }
      for (n = 0; n < 40; n++) { x = Math.floor(hash(n, i, 1653) * 316); if (x > sx - TS - 6 && x < sx + TS + 2) continue; if (top(x) > 0.9 && hash(n, i, 1654) > 0.45) { f(q, x, 1, 3, 1.5, '#6d8440'); f(q, x + 0.5, 0.5, 1.5, 0.5, '#93a95c'); f(q, x + 1, 2.5, 1, 2, '#58702f'); } }      // moss and herbs on the cap
      for (x = 0; x < 320; x++) if (x < sx - TS || x >= sx + TS) { f(q, x, 20, 1, 3, 'rgba(60,36,30,0.28)'); f(q, x, 23, 1, 2, 'rgba(60,36,30,0.12)'); }
      if (state !== 'good') for (n = 0; n < (state === 'loose' ? 7 : 26); n++) {                                                 // fallen stones at the foot
        x = state === 'loose' ? gap - 20 + n * 6 : Math.floor(hash(n, i, 1655) * 312); if (x > sx - TS - 8 && x < sx + TS + 2) continue;
        stone(q, x, 18 + Math.floor(hash(n, i, 1656) * 7), 4 + Math.floor(hash(n, i, 1657) * 4), 3.5, n + 50);
      }
      f(q, 7, 14, 4, 4, OUT); f(q, 7.5, 14.5, 3, 3.5, '#4a3c2e');                                                                // where the channel comes through
    });
    Art.put(g, c, TS, y * TS - 4);
  };

  /* ---------------- things ---------------- */
  AT.tank = function (g, X, Y, level, t) {
    var c = Art.sprite('terTank', 68, 40, function (q) {
      f(q, 1, 3, 66, 36, OUT); f(q, 1.5, 3.5, 65, 35, S[2]);
      for (var i = 0; i < 9; i++) { stone(q, 1.5 + i * 7.2, 3.5, 7.5, 5, i + 200); stone(q, 1.5 + i * 7.2, 29, 7.5, 5, i + 220); stone(q, 1.5 + i * 7.2, 33.5, 7.5, 5, i + 240); }
      for (i = 0; i < 4; i++) { stone(q, 1.5, 8.5 + i * 5.2, 6, 5.5, i + 260); stone(q, 60.5, 8.5 + i * 5.2, 6, 5.5, i + 270); }
      f(q, 7, 8, 54, 21.5, OUT); f(q, 7.5, 8.5, 53, 20.5, '#7a6c58'); f(q, 7.5, 8.5, 53, 5, '#5f5344'); for (i = 0; i < 9; i++) f(q, 7.5 + i * 6, 11 + (i % 2) * 1.5, 5, 0.5, '#8c7d68');
      f(q, 7.5, 25, 53, 4, '#978870');
    });
    Art.put(g, c, X - 2, Y - 4);
    if (level <= 0) return;
    var d = half((1 - level) * 11), wx = X + 5.5, wy = Y + 4.5 + d, ww = 53, wh = 20.5 - d;
    f(g, wx, wy, ww, wh, B[0]); f(g, wx, wy + 1, ww, wh - 1, B[1]); f(g, wx, wy + wh * 0.45, ww, wh * 0.55, B[2]); f(g, wx, wy, ww, 0.5, B[3]);
    for (var i = 0; i < 7; i++) { var p = (hash(i, 1, 1660) * 48 + t * 2) % 47; if (wh > 4) f(g, half(wx + 1 + p), half(wy + 2 + hash(i, 2, 1660) * (wh - 4)), 3 + (i % 3), 0.5, i % 2 ? B[4] : B[3]); }
  };
  AT.gate = function (g, X, Y, open) {
    f(g, X + 2, Y - 2, 12, 15, OUT); f(g, X + 2.5, Y - 1.5, 11, 14, S[2]); f(g, X + 2.5, Y - 1.5, 11, 1, S[4]); f(g, X + 5, Y + 1, 6, 11.5, '#4a3c2e');
    if (open) { f(g, X + 6, Y + 3, 4, 13, B[1]); f(g, X + 7, Y + 3, 1.5, 13, B[3]); }
    var y = Y + (open ? -6 : 0); f(g, X + 4.5, y, 7, 8, OUT); f(g, X + 5, y + 0.5, 6, 7, W[2]); f(g, X + 5, y + 0.5, 6, 1, W[4]); f(g, X + 7.5, y + 0.5, 0.5, 7, W[1]); f(g, X + 6, y - 3, 4, 3, OUT); f(g, X + 6.5, y - 2.5, 3, 2.5, W[3]);
    if (!open) f(g, X + 7.5, Y + 9, 1, 3, B[2]);
  };
  AT.house = function (g, X, Y, lit) {
    var c = Art.sprite('terHouse' + (lit ? 1 : 0), 56, 52, function (q) {
      var ox = 4, oy = 12, r, x, n = 400;
      f(q, ox - 0.5, oy - 0.5, 49, 34, OUT); f(q, ox, oy, 48, 33, S[1]);
      for (r = 0; r < 7; r++) for (x = (r % 2) * -3; x < 48;) { var w = 6 + Math.floor(hash(++n, r, 1670) * 5), a = Math.max(0, x), b = Math.min(48, x + w); x += w; if (b - a > 2) stone(q, ox + a, oy + 1 + r * 4.6, b - a, 5, n); }
      f(q, ox - 2.5, oy - 7.5, 53, 9, OUT); f(q, ox - 2, oy - 7, 52, 8, '#a98a60'); f(q, ox - 2, oy - 7, 52, 4.5, '#c4a676'); f(q, ox - 2, oy - 7, 52, 0.5, '#ead3a2'); for (x = 0; x < 8; x++) { f(q, ox + 1 + x * 6.2, oy - 1, 3, 3, OUT); f(q, ox + 1.5 + x * 6.2, oy - 0.5, 2, 2, W[3]); }      // an earth roof on palm beams
      for (x = 0; x < 10; x++) { f(q, ox + 2 + Math.floor(hash(x, 1, 1671) * 44), oy - 8.5, 0.5, 2, '#6d8440'); f(q, ox + 3 + Math.floor(hash(x, 1, 1671) * 44), oy - 8, 0.5, 1.5, '#93a95c'); }
      f(q, ox + 18, oy + 11, 13, 22, OUT); f(q, ox + 18.5, oy + 11.5, 12, 21.5, '#2a7f86'); f(q, ox + 18.5, oy + 11.5, 12, 1, '#5fb8b4'); f(q, ox + 24, oy + 11.5, 0.5, 21.5, '#1b565c'); [14, 20, 26].forEach(function (k) { f(q, ox + 20, oy + k, 9, 0.5, '#1b565c'); f(q, ox + 21, oy + k + 2, 1, 1, '#f6d77a'); f(q, ox + 27, oy + k + 2, 1, 1, '#f6d77a'); });
      [6, 37].forEach(function (k) { f(q, ox + k - 0.5, oy + 10.5, 7, 8, OUT); f(q, ox + k, oy + 11, 6, 7, lit ? '#ffc860' : '#4a3c32'); f(q, ox + k + 2.5, oy + 11, 0.5, 7, W[1]); f(q, ox + k, oy + 14, 6, 0.5, W[1]); f(q, ox + k - 1, oy + 18, 8, 1.5, S[4]); });
      f(q, ox + 38, oy + 26, 7, 7.5, OUT); f(q, ox + 38.5, oy + 26.5, 6, 6.5, '#b8744a'); f(q, ox + 38.5, oy + 26.5, 1.5, 6.5, '#dda074'); f(q, ox + 39.5, oy + 24.5, 4, 2, '#8e4a22');      // a clay pot
    });
    Art.softShadow(g, X + 24, Y + 32, 28, 3, 0.2); Art.put(g, c, X - 4, Y - 13);
  };
  AT.juniper = function (g, X, Y, n) {
    var c = Art.sprite('terJuniper' + (n % 3), 30, 42, function (q) {
      var i, G = ['#2f4a34', '#44664a', '#5f8562', '#88a884'], s = n % 3;
      f(q, 12.5, 26, 5, 14, OUT); f(q, 13, 26, 4, 13.5, W[1]); f(q, 13, 26, 1.5, 13.5, W[3]); f(q, 10.5, 37.5, 9, 2.5, OUT); f(q, 11, 38, 8, 1.5, W[1]);
      var blobs = [[15, 30, 11, 5], [9 + s, 24, 7.5, 5], [20 - s, 22, 8, 5.5], [14, 16, 8.5, 5.5], [17, 10, 6, 5], [15, 5, 3.5, 3.5]];
      blobs.forEach(function (b) { ell(q, b[0], b[1], b[2] + 0.5, b[3] + 0.5, OUT); });
      blobs.forEach(function (b, k) { ell(q, b[0], b[1], b[2], b[3], G[0]); ell(q, b[0] - 0.5, b[1] - 1, b[2] - 1, b[3] - 1.2, G[1]); ell(q, b[0] - b[2] * 0.25, b[1] - b[3] * 0.35, b[2] * 0.55, b[3] * 0.4, G[2]);
        for (i = 0; i < 9; i++) f(q, half(b[0] - b[2] * 0.7 + hash(i, k, 1680 + s) * b[2] * 1.3), half(b[1] - b[3] * 0.7 + hash(i, k, 1684 + s) * b[3] * 1.2), 1, 0.5, i % 3 ? G[3] : G[0]); });
      for (i = 0; i < 5; i++) f(q, 7 + Math.floor(hash(i, s, 1690) * 16), 12 + Math.floor(hash(i, s, 1691) * 18), 1, 1, '#6a7fa8');            // blue juniper berries
    });
    Art.softShadow(g, X + 8, Y + 14, 9, 2.4, 0.24); Art.put(g, c, X - 7, Y - 25);
  };
  AT.boulder = function (g, X, Y, n) {
    var c = Art.sprite('terBoulder' + (n % 3), 34, 26, function (q) {
      ell(q, 17, 14, 15.5, 11, OUT); ell(q, 17, 14, 15, 10.5, S[1]); ell(q, 15.5, 12, 12.5, 8, S[2]); ell(q, 13, 9, 8, 4.5, S[3]); ell(q, 11.5, 7.5, 4.5, 2, S[4]);
      f(q, 20, 7, 0.5, 6, S[0]); f(q, 20.5, 12, 3, 0.5, S[0]); f(q, 23, 12.5, 0.5, 5, S[0]); f(q, 9, 17, 6, 0.5, S[0]);
      for (var i = 0; i < 14; i++) f(q, half(6 + hash(i, n % 3, 1700) * 22), half(8 + hash(i, n % 3, 1701) * 12), 1, 0.5, i % 2 ? S[0] : S[3]);
      ell(q, 25, 6, 3.5, 1.6, '#6d8440'); ell(q, 24.5, 5.5, 2, 0.8, '#93a95c');
    });
    Art.softShadow(g, X + 16, Y + 14, 16, 3, 0.26); Art.put(g, c, X - 1, Y - 9);
  };
  /* a mountain log hive: hollow palm logs laid on a stone shelf, closed with clay */
  AT.hive = function (g, X, Y, t, bees, ready) {
    var c = Art.sprite('terHive', 22, 22, function (q) {
      [[2, 18], [9, 18], [15, 18]].forEach(function (p, i) { stone(q, p[0], 16.5, 6, 5, 60 + i); });
      [[1, 10], [11, 10], [6, 3]].forEach(function (p) {
        ell(q, p[0] + 5, p[1] + 3.5, 5, 4.2, OUT); ell(q, p[0] + 5, p[1] + 3.5, 4.5, 3.7, W[2]); ell(q, p[0] + 4.5, p[1] + 3, 3.6, 2.8, W[4]); ell(q, p[0] + 5, p[1] + 3.5, 2.6, 2, W[3]); ell(q, p[0] + 5, p[1] + 4, 1.1, 0.9, '#1a1008');
      });
    });
    Art.softShadow(g, X + 8, Y + 14, 9, 2, 0.22); Art.put(g, c, X - 3, Y - 7);
    if (bees) for (var b = 0; b < 4; b++) { var a = t * (2.2 + b * 0.4) + b * 1.9, x = half(X + 8 + Math.cos(a) * (8 + b)), y = half(Y - 1 + Math.sin(a * 1.3) * 6); f(g, x - 0.5, y - 0.5, 2, 1.5, '#1a1008'); f(g, x, y, 1, 0.5, '#ffd23a'); f(g, x, y - 1, 1, 0.5, '#ffffff'); }
    if (ready) { g.save(); g.translate(X, half(Y - 21 + Math.sin(t * 3))); AT.honey(g); g.restore(); }
  };
  AT.cairn = function (g, X, Y, t) {
    var c = Art.sprite('terCairn', 20, 30, function (q) { stone(q, 1, 22, 9, 6.5, 71); stone(q, 9.5, 22, 9, 6.5, 74); stone(q, 3, 16.5, 13, 6.5, 72); stone(q, 5, 12, 9, 5.5, 76); stone(q, 6.5, 8.5, 6, 4.5, 73); });
    Art.softShadow(g, X + 8, Y + 14, 9, 2, 0.24); f(g, X + 7, Y - 18, 1.5, 14, OUT); f(g, X + 7.5, Y - 18, 0.5, 14, W[4]);
    for (var i = 0; i < 9; i++) { var w = Math.sin(t * 4 - i * 0.7) * (0.3 + i * 0.12); f(g, X + 8.5 + i, half(Y - 18 + w), 1, 5.5 - i * 0.45, i % 4 === 3 ? '#f3e6c8' : '#b8322a'); }
    Art.put(g, c, X - 2, Y - 14);
  };
  AT.stone = function (g) { ell(g, 8, 10, 6.5, 4.5, OUT); ell(g, 8, 10, 6, 4, S[2]); ell(g, 7, 9, 4.5, 2.5, S[3]); ell(g, 6, 8, 2.2, 1, S[4]); f(g, 10, 11.5, 2.5, 0.5, S[0]); };
  AT.honey = function (g) { f(g, 4, 5, 8, 10, OUT); f(g, 4.5, 5.5, 7, 9, '#a8580e'); f(g, 5, 6, 6, 7, '#d98a1a'); f(g, 5, 6, 1, 6, '#ffd97a'); f(g, 3.5, 2.5, 9, 3.5, OUT); f(g, 4, 3, 8, 2.5, '#b8322a'); f(g, 4, 3, 8, 0.5, '#d8524a'); f(g, 5.5, 9, 5, 3, '#f3e6c8'); f(g, 7.5, 9.5, 1, 2, '#7e1f1a'); };

  /* ---------------- animals ---------------- */
  AT.goat = function (g, x, y, t, o) {
    var i = o.i || 0, C = [['#4a3224', '#6b4a34', '#8a6446'], ['#9c8f80', '#c4b8a6', '#e6dccb'], ['#2c2422', '#463a36', '#64544c']][i % 3], go = o.go, st = go ? Math.sin(o.ph * 11) : 0, graze = !go && !o.love && Math.sin(t * 0.4 + i * 2) > 0.2, hop = go ? half(Math.abs(st) * 0.5) : 0;
    g.save(); g.translate(half(x), half(y)); if (o.d < 0) g.scale(-1, 1);
    Art.softShadow(g, 0, 0, 7, 1.6, 0.22);
    [[-4.5, st], [-2.5, -st], [2.5, st], [4.5, -st]].forEach(function (l, k) { var lx = half(l[0] + l[1] * 1.4); f(g, lx - 0.5, -5, 2, 5, OUT); f(g, lx, -5, 1, 4, C[k % 2]); f(g, lx, -1, 1, 1, '#1e140e'); });
    g.translate(0, -hop);
    ell(g, 0, -7.5, 7, 4, OUT); ell(g, 0, -7.5, 6.5, 3.5, C[1]); ell(g, -0.5, -8.7, 5, 1.8, C[2]); f(g, -5, -5.5, 10, 1, C[0]); if (i !== 1) ell(g, -1, -7, 2.4, 2, '#e6dccb');
    f(g, -8, -11, 1.5, 3, OUT); f(g, -7.5, -10.5, 1, 2, C[2]);                                                       // the tail stands up
    var hx = graze ? 9 : 7.5, hy = graze ? -4 : -13; f(g, 5, graze ? -8 : -12, 3.5, graze ? 4 : 5, OUT); f(g, 5.5, graze ? -8 : -12, 2.5, graze ? 3.5 : 5, C[1]);
    ell(g, hx, hy, 3.2, 2.4, OUT); ell(g, hx, hy, 2.7, 1.9, C[1]); f(g, hx + 1, hy, 2, 1.5, C[2]); f(g, hx + 0.5, hy - 1, 1, 1, '#1a1008'); f(g, hx + 0.5, hy - 1, 0.5, 0.5, '#ffffff');
    f(g, hx - 3, hy - 1, 2, 1, C[0]); f(g, hx + 0.5, hy + 2, 1, 2, i === 1 ? '#ffffff' : '#d8ccb8');                   // ear, beard
    [[-1, -2.5], [-2, -4], [-3.5, -5], [-5, -5]].forEach(function (p, k) { f(g, hx + p[0], hy + p[1], 2, 1.5, OUT); f(g, hx + p[0] + 0.5, hy + p[1] + 0.5, 1, 0.5, k % 2 ? '#c8bda8' : '#e6dcc9'); });      // curved horns
    g.restore();
    if (o.love > t) { var a = 1 - (o.love - t) / 1.6; f(g, half(x) - 1.5, half(y - 20 - a * 8), 1.5, 1.5, '#e0402a'); f(g, half(x) + 0.5, half(y - 20 - a * 8), 1.5, 1.5, '#e0402a'); f(g, half(x) - 1, half(y - 19 - a * 8), 2.5, 1.5, '#e0402a'); f(g, half(x), half(y - 17.5 - a * 8), 0.5, 0.5, '#e0402a'); }
  };
  /* the falcon: wide circles above the peaks; when you look out she folds her wings and stoops */
  AT.falcon = function (g, cx, cy, t, dive) {
    var a = t * 0.55, x = cx + Math.cos(a) * 54, y = cy + Math.sin(a) * 15, d = Math.sin(a) > 0 ? -1 : 1, fold = 0;
    if (dive < 3.4) { var k = dive / 3.4; y += Math.sin(k * Math.PI) * 74; fold = k < 0.5 ? 1 : 0; }
    x = half(x); y = half(y); g.fillStyle = 'rgba(60,40,30,0.16)'; g.beginPath(); g.ellipse(x + 10, y + 62, 6, 1.8, 0, 0, 7); g.fill();
    g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1);
    if (fold) { g.rotate(1); }
    var up = fold ? 0 : (Math.sin(t * 9) > 0.4 && Math.sin(t * 0.9) > 0 ? -2 : 0);
    ell(g, 0, 0, 5.5, 2.2, OUT); ell(g, 0, 0, 5, 1.7, '#7a5a3a'); f(g, -2, 0.5, 5, 1, '#e8dcc0'); f(g, -9, -1, 4.5, 2, OUT); f(g, -8.5, -0.5, 4, 1, '#5a4028');
    ell(g, 5.5, -0.8, 2.2, 1.9, OUT); ell(g, 5.5, -0.8, 1.7, 1.4, '#5a4028'); f(g, 5, 0, 1.5, 0.5, '#e8dcc0'); f(g, 7, -0.8, 1.5, 1, '#f2c04a'); f(g, 5.5, -1.3, 0.5, 0.5, '#ffffff');
    if (!fold) for (var i = 0; i < 12; i++) { var w = 5 - i * 0.32, yy = -1 - i * 0.9 + up * i * 0.35; f(g, 1.5 - i * 0.55 - w / 2 - 0.5, half(yy) - 0.5, w + 1, 2, OUT); }
    if (!fold) for (i = 0; i < 12; i++) { w = 5 - i * 0.32; yy = -1 - i * 0.9 + up * i * 0.35; f(g, half(1.5 - i * 0.55 - w / 2), half(yy), half(w), 1, i > 9 ? '#3a2a1c' : (i % 3 ? '#8a6240' : '#a87c50')); }
    if (!fold) for (i = 0; i < 9; i++) { w = 4 - i * 0.3; f(g, half(0.5 - i * 0.5 - w / 2), half(1.5 + i * 0.6 - up * i * 0.25), half(w), 1, i > 6 ? '#3a2a1c' : '#6a4a2e'); }
    g.restore();
  };
})(window.OD);
