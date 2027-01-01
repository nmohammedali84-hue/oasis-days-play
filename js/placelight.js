/* Oasis Days — v5.6 "Golden Light": the light of each place, and its evening tune.
 *   PLACE LIGHT  by day every place has a light of its own (two soft colours, sky side and ground side); it fades
 *                under clouds and into the night. The farm and the path keep the plain light, the falaj has its own
 *                (golden.js), the desert its sand colours (art-desert.js).
 *   PALM SHADE   in the Palm Grove the shade of the palm leaves moves slowly over the ground and the people
 *   EVENING      from 17:00 to 19:00 every place plays its own tune slower and softer (it changes at the next chord, a few seconds later), then "Desert Stars" begins
 * Only for the eyes and ears: nothing is saved, nothing changes the game. Settings > "Rich light and shadows" turns the
 * light off; a slow device loses the palm shade first; "reduce motion" keeps the shade still. */
(function (OD) {
  'use strict';
  OD.PLACE_LIGHT = {
    village: ['rgba(255,190,96,0.34)', 'rgba(214,96,52,0.26)'],        // the souq: warm awnings, warm clay
    grove: ['rgba(120,190,90,0.30)', 'rgba(40,110,84,0.34)'],          // green shade
    coast: ['rgba(255,236,190,0.30)', 'rgba(0,120,190,0.34)'],         // bright white sand, a deep clear sea below
    terraces: ['rgba(60,130,235,0.30)', 'rgba(255,205,130,0.26)']      // cool clear air above, sun on the stone below
  };
  OD.PALM_SHADE = { dark: 0.34, size: 256, sway: 5 };                   // how dark, the picture's size and how far it moves, in world pixels
  OD.EVENING = { from: 17 * 60, to: 19 * 60, slow: 0.86, drum: 0.55, melody: 0.9, pad: 1.35 };

  var PL = OD.PlaceLight = {}, grads = {}, leaf = null;
  /* 0 at night .. 1 on a clear day; weak under clouds and in flying sand */
  PL.strength = function (minute, weather) { return Math.max(0, 1 - OD.Life.night(minute)) * (1 - 0.8 * Math.min(1, OD.Weather.cover(weather))) * (weather === 'sandstorm' ? 0.3 : 1); };
  /* the leaf shade needs the sun itself: none in a sandstorm, it comes slowly as the morning fog lifts */
  PL.shade = function (minute, weather) { return weather === 'sandstorm' ? 0 : PL.strength(minute, weather) * (1 - Math.min(1, OD.Weather.cover(weather))) * (weather === 'fog' ? 1 - OD.Weather.fog(minute) : 1); };
  /* one square picture of palm leaves that fits its own edges, painted once */
  PL.leaves = function () {
    if (leaf) return leaf;
    var S = OD.PALM_SHADE.size, hash = OD.Art.hash, q = 0.7; leaf = document.createElement('canvas'); leaf.width = leaf.height = Math.round(S * q);      // painted small, drawn large: soft edges, as from leaves high above
    var g = leaf.getContext('2d'); g.scale(leaf.width / S, leaf.width / S); g.lineCap = 'round'; g.strokeStyle = 'rgb(24,52,44)';
    for (var i = 0; i < 4; i++) {                                      // four crowns: fronds of different length hang out from one middle
      var x = (i % 2 + 0.2 + hash(i, 1, 5601) * 0.6) * S / 2, y = ((i >> 1) + 0.2 + hash(i, 2, 5602) * 0.6) * S / 2, n = 5 + i % 3, a0 = hash(i, 3, 5603) * 6.28;
      for (var f = 0; f < n; f++) for (var ox = -S; ox <= S; ox += S) for (var oy = -S; oy <= S; oy += S) frond(g, x + ox, y + oy, a0 + (f + 0.6 * hash(i, f, 5604)) * 6.28 / n, 34 + 30 * hash(f, i, 5605), f % 2 ? 0.8 : -0.8);
    }
    return leaf;
  };
  function frond(g, x, y, a, len, bend) {
    for (var k = 5; k <= len; k += 3.5) {                              // a bent rib; the leaflets lie forward and get short at the tip
      var u = k / len, b = a + u * bend, px = x + Math.cos(b) * k, py = y + Math.sin(b) * k, l = 15 * Math.pow(Math.sin(Math.PI * (0.15 + 0.8 * u)), 0.7);
      g.lineWidth = 1.7;
      [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b + s * 0.6) * l, py + Math.sin(b + s * 0.6) * l); g.stroke(); });
    }
  }
  /* on the finished picture (screen units): the camera is at cx, cy; level 2 = everything, 1 = without the palm shade */
  PL.draw = function (ctx, id, k, t, cx, cy, Z, level, shade) {
    var c = OD.PLACE_LIGHT[id], W = OD.VIEW_W, H = OD.VIEW_H;
    if (!c || k < 0.02 || !level) return false;
    ctx.save();
    if (id === 'grove' && level > 1 && shade > 0.02) {
      var P = OD.PALM_SHADE, S = P.size, still = OD.Fx && OD.Fx.still(), dx = still ? 0 : Math.sin(t * 0.35) * P.sway, dy = still ? 0 : Math.sin(t * 0.23 + 1) * P.sway * 0.5;
      var x0 = Math.round((((dx - cx) % S + S) % S - S) * Z * OD.RES) / OD.RES, y0 = Math.round((((dy - cy) % S + S) % S - S) * Z * OD.RES) / OD.RES, w = S * Z;      // whole canvas pixels: no line where two pictures meet
      ctx.globalAlpha = P.dark * shade; ctx.imageSmoothingEnabled = true;
      for (var y = y0; y < H; y += w) for (var x = x0; x < W; x += w) ctx.drawImage(PL.leaves(), x, y, w, w);
    }
    var key = id + H, g = grads[key];
    if (!g) { g = grads[key] = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); }
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore(); return true;
  };
  var light0 = OD.Life.drawLight;
  OD.Life.drawLight = function (ctx, game, minute, t) {
    light0.apply(this, arguments);
    if (!ctx.canvas || ctx.canvas.id !== 'view' || game.mode !== 'play' || !OD.Map || OD.isSelfTest && !PL.testOn) return;
    var R = OD.Render, w = game.state.weather;
    PL.draw(ctx, OD.Map.id, PL.strength(minute, w), t, R.camX(), R.camY(), R.Z(), OD.Depth ? OD.Depth.level() : 1, PL.shade(minute, w));
  };

  /* ---------- the evening form of each place's tune ---------- */
  var T = OD.Audio.TRACKS, E = OD.EVENING, tune0 = OD.placeTrack;
  ['morning', 'souq', 'grove', 'coast', 'terraces', 'desert', 'afternoon'].forEach(function (id) {
    var b = T[id], e = T[id + 'Eve'] = {};
    Object.keys(b).forEach(function (q) { e[q] = b[q]; });
    e.name = b.name + ', evening'; e.bpm = Math.round(b.bpm * E.slow); e.drumVol = b.drumVol * E.drum; e.melVol = b.melVol * E.melody; e.padVol = b.padVol * E.pad;
    e.drum = b.drum.map(function (d, i) { return i && i !== 4 ? 0 : d; });      // only the two slow beats stay
  });
  OD.placeTrack = function (area, minute, festival) {
    var id = tune0(area, minute, festival), m = minute % 1440;
    if (m < E.from || m >= E.to || festival && area === 'village') return id;
    return (id || 'morning') + 'Eve';                                  // the farm and the path: their morning tune comes back, softly
  };
})(window.OD);
