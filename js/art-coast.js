/* Oasis Days — v4.0 "The Coast": the pictures of the beach. Our own art, rules in ART_STYLE.md.
 *   AC.sea(ctx, area, t)       the water: bands from turquoise to deep blue, drifting light, waves that wash up the sand
 *   AC.jetty / dhow / hut / awning / boat / nets, AC.crab, AC.gull, AC.pearl (one pearl, any size), AC.oyster
 * The dive itself is drawn in coast-dive.js. */
(function (OD) {
  'use strict';
  var Art = OD.Art, AO = OD.ArtOasis || {}, TS = OD.TILE, hash = Art.hash;
  var AC = OD.ArtCoast = {};
  var OUT = '#3b2418', W4 = ['#4a2e18', '#6e4626', '#8e6034', '#b08048', '#cfa066'], RED = ['#7e1f1a', '#b8322a', '#d8524a'], CREAM = ['#d8c8a4', '#f3e6c8', '#fff6e0'], TEAL = ['#1f6f6d', '#2a8c8a', '#4fb2ad'], BRASS = ['#8a5a1e', '#b8862e', '#d9a441', '#f6d77a'];
  function f(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function q(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 0.5, 0.5); }
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function half(v) { return Math.round(v * 2) / 2; }
  /* a line of half-pixel blocks (no blur) */
  function line(g, x0, y0, x1, y1, w, c) {
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2)); g.fillStyle = c;
    for (var i = 0; i <= n; i++) g.fillRect(half(x0 + (x1 - x0) * i / n), half(y0 + (y1 - y0) * i / n), w, w);
  }
  AC.line = line;

  /* ---------------- people of the coast ---------------- */
  var LK = Art.LOOKS, BG = Art.PORTRAIT_BG;
  LK.bukhalid = { robe: '#efe8d8', robeS: '#cdc3ac', robeD: '#a89c84', vest: '#28456e', head: 'shemagh', cloth: '#f6f2e8', clothS: '#d4cdbd', check: '#28456e', agal: '#1d1a18', skin: '#a8703f', skinS: '#7c4f28', beard: 'long', beardC: '#d8d4ca', sandal: '#5a3a1e' };
  LK.busaif = { robe: '#f2ecdf', robeS: '#cfc6b2', robeD: '#aca08a', bisht: '#5c3a24', bishtS: '#432815', trim: '#d9a441', head: 'ghutra', cloth: '#ffffff', clothS: '#d9d4c8', agal: '#1d1a18', skin: '#bb8456', skinS: '#8e5c36', beard: 'full', beardC: '#4a3a2c', sandal: '#6a3e20' };
  LK.crewA = { robe: '#d8c49a', robeS: '#b39e74', robeD: '#8e7a54', head: 'turban', cloth: '#b8322a', clothS: '#7e1f1a', skin: '#9a6436', skinS: '#704522', beard: 'short', beardC: '#231810', sandal: '#4a2e18' };
  LK.crewB = { robe: '#7fa6a4', robeS: '#5c8280', robeD: '#466664', head: 'turban', cloth: '#f3e6c8', clothS: '#cdbb92', skin: '#a8703f', skinS: '#7c4f28', beard: 'full', beardC: '#2a1c12', sandal: '#4a2e18' };
  BG.bukhalid = ['#bfe6e2', '#5fb8bd']; BG.busaif = ['#f3d3b4', '#c8564a'];

  /* ---------------- the sea ---------------- */
  /* where the water begins (world y) at world x: a lazy curve, the same for the picture and the waves */
  AC.shore = function (x) { return 157 + 4.5 * Math.sin(x / 61 + 0.4) + 2.5 * Math.sin(x / 23 + 1.3); };
  var SEA = [[0, '#cdeedb'], [9, '#93dccd'], [24, '#58c0c0'], [52, '#2f9fb2'], [92, '#2280a0'], [140, '#1c658c'], [210, '#174f76']].map(function (s) { return [s[0], rgb(s[1])]; });
  function deep(d) { for (var i = 1; i < SEA.length; i++) if (d <= SEA[i][0]) { var a = SEA[i - 1], b = SEA[i], k = (d - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(function (n) { return a[1][n] + (b[1][n] - a[1][n]) * k; }); } return SEA[SEA.length - 1][1]; }
  var base = null, X0 = -22 * TS, Y0 = 140, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function seaBase(area) {
    if (base) return base;
    var W = (area.w + 44) * TS, H = (area.h + 4) * TS - Y0, c = document.createElement('canvas'), noise = AO.noise || function () { return 0.5; };
    c.width = W; c.height = H; var g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    for (var x = 0; x < W; x++) {
      var sh = AC.shore(x + X0);
      for (var y = 0; y < H; y++) {
        var wy = y + Y0, dd = wy - sh, i = (y * W + x) * 4;
        if (dd < 0) { if (dd > -9) { d[i] = 150; d[i + 1] = 108; d[i + 2] = 66; d[i + 3] = dd > -5 ? 74 : 34; } continue; }      // wet sand
        var bump = (noise(x, wy * 1.6, 34, 1501) - 0.5) * 16, step = 5.2, dith = (BAYER[(wy & 3) * 4 + (x & 3)] / 16 - 0.5) * step;
        var col = deep(Math.max(0, Math.round((dd + bump * Math.min(1, dd / 30) + dith) / step) * step)), k = 0;
        if (dd > 20) { var n = noise(x, wy * 1.5, 21, 1502); if (n > 0.66) k = Math.min(0.34, (n - 0.66) * 3); }            // meadows of seagrass under the water
        d[i] = col[0] * (1 - k) + 22 * k; d[i + 1] = col[1] * (1 - k) + 84 * k; d[i + 2] = col[2] * (1 - k) + 92 * k; d[i + 3] = dd < 3 ? 190 : 255;
      }
    }
    g.putImageData(im, 0, 0); return (base = c);
  }
  /* drifting light on the water: two sheets of little curved strokes */
  function glints(n) {
    return Art.sprite('seaGlint' + n, 128, 96, function (g) {
      for (var i = 0; i < 46; i++) {
        var x = Math.floor(hash(i, n, 1510) * 118), y = 3 + Math.floor(hash(i, n, 1511) * 90), w = 3 + Math.floor(hash(i, n, 1512) * 7), c = hash(i, n, 1513) > 0.45 ? 'rgba(205,246,238,0.75)' : 'rgba(16,72,104,0.45)';
        f(g, x, y, w, 0.5, c); f(g, x + 1, y - 0.5, Math.max(1, w - 3), 0.5, c); if (w > 6) f(g, x + w, y + 0.5, 1.5, 0.5, c);
      }
    });
  }
  AC.sea = function (ctx, area, t) {
    var m = ctx.getTransform(), x0 = -m.e / m.a, x1 = x0 + ctx.canvas.width / m.a, y1 = (ctx.canvas.height - m.f) / m.d, bottom = (area.h + 4) * TS, i, x;
    x0 = Math.floor(Math.max(X0, x0)); x1 = Math.ceil(Math.min((area.w + 22) * TS, x1)); y1 = Math.min(y1, bottom);
    var b = seaBase(area), keep = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(b, x0 - X0, 0, x1 - x0, b.height, x0, Y0, x1 - x0, b.height);
    ctx.drawImage(litter(area), 0, Y0 - 60, area.w * TS, 84);
    var rough = OD.Weather && OD.Weather.wind && OD.Game.state ? OD.Weather.wind() : 0;
    for (i = 0; i < 2; i++) {
      var s = glints(i), sx = Math.round((i ? -1 : 1) * t * (3 + rough * 3) + i * 60) % 128, sy = half(Math.sin(t * 0.7 + i * 2) * 2);
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(t * 0.9 + i * 2.4);
      for (var ty = 168 + i * 4; ty < y1 + 8; ty += 96) for (var tx = Math.floor((x0 - sx) / 128) * 128 + sx; tx < x1; tx += 128) ctx.drawImage(s, tx, ty + sy, 128, 96);
    }
    // sun sparkles
    for (i = 0; i < 34; i++) {
      var slot = t * 0.8 + i * 0.37, n = Math.floor(slot), k = slot - n, px = half(x0 + hash(i, n, 1520) * (x1 - x0)), py = half(182 + hash(i, n, 1521) * (bottom - 186));
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; f(ctx, px, py, 1, 1, '#ffffff'); if (k > 0.3 && k < 0.7) { f(ctx, px - 1, py, 3, 0.5, '#e8fff8'); f(ctx, px, py - 1, 0.5, 3, '#e8fff8'); }
    }
    // the waves: they come in, wash up the sand and slide back
    for (i = 0; i < 3; i++) {
      var p = (t / (6.6 - rough) + i / 3) % 1, inn = p < 0.62, off = inn ? 34 * Math.pow(1 - p / 0.62, 1.25) - 3 : -3 + (p - 0.62) / 0.38 * 5, a = inn ? Math.min(1, p * 3.2) : 1 - (p - 0.62) / 0.38;
      for (x = x0 - (x0 % 2); x < x1; x += 2) {
        if (off > 12 && Math.sin(x / 31 + i * 1.7) < -0.35) continue;                       // far out the crest is broken
        var wob = Math.sin(x / 19 + i * 2.1 + t * 0.5) * 1.6 + Math.sin(x / 7 + i) * 0.5, y = half(AC.shore(x) + off + wob), gap = hash(x >> 1, i, 1530);
        ctx.globalAlpha = a * 0.95; f(ctx, x, y, 2, off > 14 ? 0.5 : 1, '#ffffff');
        ctx.globalAlpha = a * 0.5; f(ctx, x, y + 1, 2, 1, '#dff8ee'); if (gap > 0.6 && off < 14) f(ctx, x, half(y + 2.5 + gap * 2), 1, 0.5, '#ffffff');
      }
    }
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = keep;
  };
  /* little things lying on the beach: shells, starfish, driftwood, seaweed at the tide line (one picture) */
  function litter(area) {
    return Art.sprite('coastLitter', area.w * TS, 84, function (g) {
      g.translate(0, -(Y0 - 60));
      for (var i = 0; i < 60; i++) {
        var x = hash(i, 1, 1570) * area.w * TS, y = half(AC.shore(x) - 9 - hash(i, 2, 1570) * hash(i, 3, 1570) * 44), k = Math.floor(hash(i, 4, 1570) * 6), tx = Math.floor(x / TS); if (tx > 10 && tx < 15) continue; x = half(x);
        if (k < 2) { f(g, x, y, 2.5, 1.5, '#c98a78'); f(g, x, y, 2.5, 1, '#f3d6c8'); q(g, x + 0.5, y, '#ffffff'); q(g, x + 1.5, y + 0.5, '#c98a78'); }
        else if (k === 2) { f(g, x, y, 1.5, 1.5, '#fff6e6'); q(g, x + 1, y + 1, '#b89a7a'); }
        else if (k === 3) { [[0, -1.5], [1.5, -0.5], [1, 1.5], [-1, 1.5], [-1.5, -0.5]].forEach(function (d) { f(g, x + d[0], y + d[1], 1, 1, '#d8643a'); }); f(g, x - 0.5, y - 0.5, 1.5, 1.5, '#f29a68'); }
        else if (k === 4) { line(g, x, y, x + 5, y - 1, 1, '#9a7a56'); line(g, x, y, x + 5, y - 1, 0.5, '#c8a880'); }
        else for (var n = 0; n < 6; n++) f(g, half(x + n * 1.2), half(y + Math.sin(n * 1.9) * 0.8), 1, 0.5, n % 2 ? '#4a6a3a' : '#6a8a4a');
      }
    });
  }

  /* ---------------- the jetty: 2 tiles wide, palm trunks and planks ---------------- */
  AC.jetty = function (ctx, X, Y, rows) {
    var H = rows * TS, c = Art.sprite('jetty' + rows, 44, H + 14, function (g) {
      var ox = 5, oy = 6, i, k;
      f(g, ox + 5, oy + 3, 33, H + 2, 'rgba(12,44,66,0.30)');                                  // its shadow on the water
      for (k = 0; k < rows; k++) [ox - 2.5, ox + 31.5].forEach(function (px) {                  // posts
        var y = oy + 6 + k * 16; f(g, px - 0.5, y - 5, 4, 14, OUT); f(g, px, y - 4.5, 3, 13, W4[1]); f(g, px, y - 4.5, 1, 13, W4[3]); f(g, px, y - 4.5, 3, 1.5, W4[4]); if (k) f(g, px - 1, y + 8, 5, 0.5, 'rgba(230,255,248,0.8)');
      });
      f(g, ox - 0.5, oy - 0.5, 33, H + 1, OUT);
      for (i = 0; i < H / 4; i++) {
        var y2 = oy + i * 4, r = hash(i, 3, 1540), col = r < 0.3 ? W4[2] : (r < 0.75 ? '#9c6c3c' : W4[3]), in1 = r > 0.85 ? 1 : 0;
        f(g, ox + in1, y2, 32 - in1, 3.5, col); f(g, ox + in1, y2, 32 - in1, 0.5, W4[4]); f(g, ox, y2 + 3.5, 32, 0.5, W4[0]);
        for (k = 0; k < 5; k++) f(g, half(ox + 2 + hash(i, k, 1541) * 25), y2 + 1 + (k % 4) * 0.5, half(2 + hash(i, k, 1542) * 4), 0.5, 'rgba(74,46,24,0.4)');
        q(g, ox + 2, y2 + 1.5, W4[0]); q(g, ox + 29.5, y2 + 1.5, W4[0]);
      }
      for (k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? '#e0c48a' : '#b8935a'; g.lineWidth = 1; g.beginPath(); g.ellipse(ox + 6, oy + H - 9 - k, 4 - k * 0.6, 2.2 - k * 0.3, 0, 0, Math.PI * 2); g.stroke(); }      // a coil of rope
    });
    Art.put(ctx, c, X - 5, Y - 6);
  };

  /* ---------------- the dhow (sambuk): stern to the left, bow to the right, 150 long ---------------- */
  var L = 150;
  function sheer(x) { return 20 - (x < 46 ? 15 * Math.pow(1 - x / 46, 1.7) : 0) - (x > 84 ? 19 * Math.pow((x - 84) / (L - 84), 1.9) : 0); }       // the near rail
  function keel(x) { return x > 96 ? 46 - 43 * Math.pow((x - 96) / (L - 96), 1.75) : 46; }
  var DW = 190, DH = 136, DX = 14, DY = 84;                                                   // sprite size; the hull's zero point in it
  function dhowBack() {
    return Art.sprite('dhowBack', DW, DH, function (g) {
      g.translate(DX, DY); var x, i;
      for (x = 3; x < L - 6; x += 0.5) {                                                        // the inside: the far rail, then the deck
        var s = sheer(x), far = s - 9 * Math.min(1, Math.min(x + 6, L - x) / 34);
        f(g, x, half(far) - 1, 0.5, 1, OUT); f(g, x, half(far), 0.5, 2, W4[3]); f(g, x, half(far) + 2, 0.5, 2, W4[1]);
        if (s - far > 4) f(g, x, half(far) + 4, 0.5, half(s - far) + 3, Math.floor(x / 5) % 2 ? '#b98a52' : '#c79a60');
      }
      f(g, 50, 13, 11, 6, OUT); f(g, 50.5, 13.5, 10, 5, W4[2]); f(g, 50.5, 13.5, 10, 1.5, W4[4]); f(g, 55, 14.5, 1.5, 2, BRASS[2]);      // chest, water jars
      [[104, 10], [110, 9]].forEach(function (p) { f(g, p[0] - 0.5, p[1] - 0.5, 6, 7, OUT); f(g, p[0], p[1], 5, 6, '#b8744a'); f(g, p[0], p[1], 1.5, 6, '#dda074'); f(g, p[0] + 1, p[1] - 1, 3, 1, '#8e4a22'); });
      // the mast, leaning a little to the bow, with its stays
      line(g, 79, 16, 84, -66, 3.5, OUT); line(g, 79.5, 16, 84.5, -66, 2.5, W4[2]); line(g, 79.5, 16, 84.5, -66, 0.5, W4[4]);
      [[84, -62, 22, 8], [84, -62, 124, 8], [84, -56, 40, 10]].forEach(function (r) { line(g, r[0], r[1], r[2], r[3], 0.5, '#7a5a34'); });
      // the long yard with the sail rolled up on it
      function at(k) { return { x: half(133 - k * 106), y: -14 - k * 56, fat: 2.2 + Math.sin(k * Math.PI) * 3.4 }; }
      for (i = 0; i <= 220; i++) { var a = at(i / 220); f(g, a.x, half(a.y - a.fat / 2) - 1, 1, half(a.fat) + 2, OUT); }
      for (i = 0; i <= 220; i++) {
        var b = at(i / 220), top = half(b.y - b.fat / 2), fa = half(b.fat);
        f(g, b.x, top, 0.5, fa, CREAM[1]); f(g, b.x, top, 0.5, 0.5, CREAM[2]); f(g, b.x, top + fa - 1, 0.5, 1, CREAM[0]); f(g, b.x, top - 0.5, 0.5, 0.5, W4[3]);
        if (i % 22 < 2) f(g, b.x, top - 0.5, 0.5, fa + 1, '#9a7a48');
      }
      f(g, 83.5, -70, 3, 4, OUT); f(g, 84, -69.5, 2, 3, BRASS[2]);
    });
  }
  function dhowFront() {
    return Art.sprite('dhowFront', DW, DH, function (g) {
      g.translate(DX, DY); var x, y, i;
      for (x = 0; x < L; x += 0.5) {
        var s = half(sheer(x)), b = half(Math.min(40, keel(x))); if (b <= s) continue;
        for (y = s; y < b; y += 0.5) {
          var v = y - s, c;
          if (v < 0.5) c = OUT; else if (v < 2) c = W4[4]; else if (v < 2.5) c = W4[1];
          else if (v < 6) c = (Math.floor((x + (v < 4 ? 0 : 3)) / 6) % 2) ? TEAL[1] : CREAM[1];                // the painted band
          else if (v < 6.5) c = W4[0];
          else { var pl = Math.floor((v - 6.5) / 4), in4 = (v - 6.5) % 4; c = in4 < 0.5 ? W4[3] : (in4 >= 3.5 ? W4[0] : (hash(Math.floor(x / 23) + pl * 5, pl, 1550) < 0.5 ? W4[2] : '#83572e')); if (y > 34) c = in4 >= 3.5 ? '#33200f' : '#5c3a20'; }
          f(g, x, y, 0.5, 0.5, c);
        }
        f(g, x, b, 0.5, 0.5, OUT);
      }
      f(g, 0, half(sheer(0)), 1, 36, OUT); f(g, L - 2, half(sheer(L - 2)) - 5, 2.5, 8, OUT); f(g, L - 1.5, half(sheer(L - 2)) - 4.5, 1.5, 7, RED[1]); f(g, L - 1.5, half(sheer(L - 2)) - 4.5, 1.5, 1.5, BRASS[3]);      // the stem head
      for (i = 0; i < 4; i++) { f(g, 5 + i * 7, 18 - i * 0.5, 4.5, 5, OUT); f(g, 5.5 + i * 7, 18.5 - i * 0.5, 3.5, 4, BRASS[1]); f(g, 6 + i * 7, 19 - i * 0.5, 2.5, 3, '#2a1a10'); f(g, 5.5 + i * 7, 18.5 - i * 0.5, 3.5, 0.5, BRASS[3]); }    // carved stern windows
      f(g, 4, 26, 30, 0.5, BRASS[2]); for (i = 0; i < 15; i++) q(g, 4.5 + i * 2, 25, BRASS[3]);
      // oars over the side; the divers rest on them, and their ropes go down
      for (i = 0; i < 4; i++) { var ox = 52 + i * 13; line(g, ox, 17.5, ox - 5, 36, 1, W4[4]); line(g, ox - 5, 33, ox - 6.5, 40, 1.5, W4[3]); f(g, ox - 1, 18.5, 2.5, 1.5, RED[1]); }
      [58, 84].forEach(function (rx) { line(g, rx + 4, 20, rx + 5, 40, 0.5, '#e0c48a'); });
      // a Sadu cloth over the stern rail
      for (i = 0; i < 12; i++) f(g, 14 + i, half(sheer(14 + i)) - 0.5, 1, 8, [RED[1], RED[1], CREAM[1], '#2a1a14', RED[2], RED[1]][i % 6]);
    });
  }
  /* X, Y = the top-left corner of its tiles (9 x 2); crew false = nobody aboard */
  AC.dhow = function (ctx, X, Y, t, crew) {
    var bob = half(Math.sin(t * 1.1) * 0.9), x = X + 2, y = Y - 10 + bob, i;
    Art.put(ctx, dhowBack(), x - DX, y - DY);
    for (i = 0; i < 22; i++) { var w = Math.sin(t * 5 - i * 0.45) * (i / 22) * 2, h = half(5 - i * 0.2), yy = half(y - 69 + w); f(ctx, x + 86 + i, yy, 1, h, i % 8 < 3 ? CREAM[1] : RED[1]); f(ctx, x + 86 + i, yy, 1, 0.5, RED[2]); }      // the pennant
    if (crew !== false) { Art.human(ctx, x + 47, y + 17, 'crewA', 'down', -1, null, t); Art.human(ctx, x + 95, y + 17, 'crewB', 'down', -1, null, t + 1.7); }
    Art.put(ctx, dhowFront(), x - DX, y - DY);
    ctx.globalAlpha = 0.8; for (i = 0; i < 126; i += 2) f(ctx, x + i, half(y + 40 - bob + Math.sin(i / 6 + t * 2) * 0.6), 2, 0.5, '#eafff8'); ctx.globalAlpha = 1;
  };

  /* ---------------- on the sand ---------------- */
  AC.hut = function (ctx, X, Y) {                                                               // areesh: a summer hut of palm fronds, 3 x 2
    var c = Art.sprite('areeshHut', 58, 50, function (g) {
      var ox = 5, oy = 14, i, k;
      f(g, ox - 0.5, oy, 49, 32.5, OUT);
      for (i = 0; i < 48; i += 1.5) { f(g, ox + i, oy + 0.5, 1.5, 31.5, ['#c9a15a', '#b48a48', '#d4ae6a', '#a97e3e'][Math.floor(hash(i * 2, 1, 1560) * 4)]); f(g, ox + i, oy + 0.5, 0.5, 31.5, 'rgba(90,58,24,0.35)'); }
      for (k = 0; k < 4; k++) { f(g, ox, oy + 8 + k * 7, 48, 1, '#7a5a2a'); f(g, ox, oy + 8 + k * 7, 48, 0.5, '#e0c48a'); }
      f(g, ox, oy + 0.5, 48, 6, 'rgba(60,34,12,0.35)');
      f(g, ox + 17, oy + 9, 14, 23.5, OUT); f(g, ox + 18, oy + 10, 12, 22.5, '#3a2414'); f(g, ox + 18, oy + 10, 5, 22.5, RED[1]); f(g, ox + 18, oy + 10, 1, 22.5, RED[2]); for (k = 0; k < 5; k++) f(g, ox + 18, oy + 13 + k * 4, 5, 1, CREAM[1]);    // a door with a Sadu curtain
      f(g, ox + 37, oy + 12, 7, 6, OUT); f(g, ox + 37.5, oy + 12.5, 6, 5, '#4a2e18'); f(g, ox + 40, oy + 12.5, 0.5, 5, '#c9a15a');
      f(g, ox - 3.5, oy - 9.5, 55, 13, OUT);                                                       // the thick frond roof
      for (i = 0; i < 54; i++) { var h = hash(i, 2, 1561), up = half(h * 1.5); f(g, ox - 3 + i, oy - 9 - up, 1, 12 + half(h * 3), ['#cfae68', '#b8914c', '#dcbe7c', '#a3803e'][Math.floor(h * 4)]); q(g, ox - 3 + i, oy - 9 - up, '#f3dca0'); }
      f(g, ox - 3, oy - 4, 54, 1, '#8a6232'); f(g, ox - 3, oy + 1, 54, 0.5, '#8a6232');
      f(g, ox + 2, oy + 24, 8, 8.5, OUT); f(g, ox + 2.5, oy + 24.5, 7, 7.5, '#b8744a'); f(g, ox + 2.5, oy + 24.5, 2, 7.5, '#dda074'); f(g, ox + 4, oy + 23, 4, 1.5, '#8e4a22');
    });
    Art.softShadow(ctx, X + 24, Y + 32, 28, 3, 0.2); Art.put(ctx, c, X - 5, Y - 14);
  };
  AC.awning = function (ctx, X, Y) {                                                             // the pearl merchant's place, 3 x 2
    var c = Art.sprite('pearlAwning', 58, 54, function (g) {
      var ox = 5, oy = 18, i, k;
      f(g, ox - 1, oy + 12, 50, 20, RED[0]); f(g, ox, oy + 13, 48, 18, RED[1]); for (i = 0; i < 12; i++) { f(g, ox + 1 + i * 4, oy + 14, 2, 1, CREAM[1]); f(g, ox + 1 + i * 4, oy + 29, 2, 1, CREAM[1]); } for (i = 0; i < 8; i++) { f(g, ox + 3 + i * 6, oy + 25, 3, 3, '#2a1a14'); f(g, ox + 4 + i * 6, oy + 26, 1, 1, BRASS[3]); }
      [0, 45].forEach(function (p) { f(g, ox + p - 0.5, oy - 8, 4, 40, OUT); f(g, ox + p, oy - 7.5, 3, 39, W4[2]); f(g, ox + p, oy - 7.5, 1, 39, W4[4]); });
      // a low table with the brass scales and trays of pearls
      f(g, ox + 7.5, oy + 14.5, 32, 9, OUT); f(g, ox + 8, oy + 15, 31, 5, W4[3]); f(g, ox + 8, oy + 15, 31, 0.5, W4[4]); f(g, ox + 8, oy + 20, 31, 3, W4[1]);
      f(g, ox + 22.5, oy + 6, 1, 10, BRASS[2]); f(g, ox + 16, oy + 6.5, 14, 1, BRASS[3]); [16, 29].forEach(function (p, n) { f(g, ox + p, oy + 7.5, 0.5, 3.5 + n, BRASS[1]); f(g, ox + p - 2, oy + 11 + n, 5, 1, BRASS[3]); f(g, ox + p - 1.5, oy + 12 + n, 4, 0.5, BRASS[0]); });
      [[10, 16], [32, 16]].forEach(function (p, n) { f(g, ox + p[0], oy + p[1], 6, 3, n ? TEAL[0] : '#3a2a5a'); for (k = 0; k < 5; k++) { f(g, ox + p[0] + 0.5 + k, oy + p[1] + 0.5 + (k % 2), 1, 1, k % 3 ? '#f7f2ea' : '#ffe9b0'); q(g, ox + p[0] + 0.5 + k, oy + p[1] + 0.5 + (k % 2), '#ffffff'); } });
      // the cloth roof: wide stripes, hanging a little in the middle
      for (i = -4; i < 52; i += 0.5) { var sag = Math.sin((i + 4) / 56 * Math.PI) * 3, sp = Math.floor((i + 4) / 7) % 2, y = half(oy - 16 + sag); f(g, ox + i, y - 0.5, 0.5, 16, OUT); f(g, ox + i, y, 0.5, 11, sp ? CREAM[1] : RED[1]); f(g, ox + i, y, 0.5, 1, sp ? CREAM[2] : RED[2]); f(g, ox + i, y + 11, 0.5, 3.5, sp ? CREAM[0] : RED[0]); }
    });
    Art.softShadow(ctx, X + 24, Y + 31, 27, 3, 0.2); Art.put(ctx, c, X - 5, Y - 18);
  };
  AC.boat = function (ctx, X, Y) {                                                                // a small houri pulled up on the sand, 3 x 1
    var c = Art.sprite('houri', 54, 24, function (g) {
      for (var x = 0; x < 50; x += 0.5) {
        var k = (x - 25) / 25, e = Math.pow(Math.abs(k), 3), s = half(8 - e * 5), b = half(19 - e * 13), far = half(s - 4 * (1 - k * k));
        if (b <= far) continue;
        f(g, 2 + x, far - 0.5, 0.5, b - far + 1, OUT); f(g, 2 + x, far, 0.5, 1, W4[3]); if (s - far > 1) f(g, 2 + x, far + 1, 0.5, s - far - 1, '#5c3a20');
        f(g, 2 + x, s, 0.5, 1, W4[4]); if (b > s + 1) { f(g, 2 + x, s + 1, 0.5, b - s - 1, '#9c6c3c'); f(g, 2 + x, s + 2, 0.5, Math.min(2, b - s - 1.5), TEAL[1]); if (b > s + 6) f(g, 2 + x, b - 2, 0.5, 2, W4[1]); }
      }
      [16, 34].forEach(function (p) { f(g, p, 5, 3, 4, W4[3]); f(g, p, 5, 3, 0.5, W4[4]); }); line(g, 10, 4, 44, 7, 1, W4[4]);
    });
    Art.softShadow(ctx, X + 24, Y + 15, 24, 2.5, 0.22); Art.put(ctx, c, X - 3, Y - 4);
  };
  AC.nets = function (ctx, X, Y) {                                                                 // a rack with nets, floats and fish drying in the sun, 2 x 1
    var c = Art.sprite('coastNets', 38, 30, function (g) {
      var i, k; [2, 32].forEach(function (p) { f(g, p - 0.5, 3, 3, 25, OUT); f(g, p, 3.5, 2, 24, W4[2]); f(g, p, 3.5, 0.5, 24, W4[4]); }); f(g, 0, 4.5, 37, 2, OUT); f(g, 0.5, 5, 36, 1, W4[3]);
      for (i = 0; i < 28; i++) { var d = Math.round(13 + Math.sin(i / 27 * Math.PI) * 4); for (k = 0; k < d * 2; k++) if ((i + k) % 4 === 0 || (i - k + 120) % 4 === 0) q(g, 5 + i * 0.5, 6.5 + k * 0.5, '#f0e2bc'); if (i % 7 === 3) { f(g, 5 + i * 0.5 - 0.5, 6.5 + d, 2, 2, RED[1]); q(g, 5 + i * 0.5 - 0.5, 6.5 + d, RED[2]); } }
      for (i = 0; i < 4; i++) { var fx = 21 + i * 2.5; f(g, fx + 0.5, 6, 0.5, 2, '#7a5a34'); f(g, fx, 8, 1.5, 6, '#b8b0a0'); f(g, fx, 8, 0.5, 6, '#e4ded2'); f(g, fx - 0.5, 14, 2.5, 1.5, '#9a9080'); q(g, fx + 1, 9, '#2a1a10'); }
    });
    Art.softShadow(ctx, X + 17, Y + 15, 17, 2, 0.18); Art.put(ctx, c, X - 2, Y - 13);
  };
  AC.crab = function (ctx, x, y, t, moving) {
    var l = moving ? Math.floor(t * 12) % 2 : 0; x = half(x); y = half(y);
    f(ctx, x - 3, y - 4, 6, 4, OUT); f(ctx, x - 2.5, y - 3.5, 5, 3, '#d8643a'); f(ctx, x - 2.5, y - 3.5, 5, 0.5, '#f29a68'); f(ctx, x - 1.5, y - 5, 0.5, 1.5, '#d8643a'); f(ctx, x + 1, y - 5, 0.5, 1.5, '#d8643a'); q(ctx, x - 1.5, y - 5, OUT); q(ctx, x + 1, y - 5, OUT);
    f(ctx, x - 5, y - 4.5 - l * 0.5, 2, 1.5, '#e87a4a'); f(ctx, x + 3, y - 5 + l * 0.5, 2, 1.5, '#e87a4a');
    for (var i = 0; i < 3; i++) { f(ctx, x - 4 - (i % 2) * 0.5, half(y - 2 + i * 0.75 + ((i + l) % 2) * 0.5), 1.5, 0.5, '#a8442a'); f(ctx, x + 2.5 + (i % 2) * 0.5, half(y - 2 + i * 0.75 + ((i + l + 1) % 2) * 0.5), 1.5, 0.5, '#a8442a'); }
  };
  AC.gull = function (ctx, x, y, t, fly, dir) {
    x = half(x); y = half(y);
    function R(a, b, w, h, c) { f(ctx, dir < 0 ? x - a - w : x + a, y + b, w, h, c); }
    if (fly) {
      var w = Math.sin(t * 7) * 3;
      R(-3, -1, 7, 2, '#ffffff'); R(-3, 0.5, 7, 0.5, '#c8d4dc'); R(3.5, -1.5, 2, 1.5, '#ffffff'); R(5.5, -1, 1.5, 0.5, '#e8a03a'); R(-4.5, -0.5, 1.5, 1, '#e4ecf0');
      for (var i = 0; i < 7; i++) R(half(-1.5 - i * 0.3), half(-1 - w * i / 6), 2, 1, i > 4 ? '#4a5560' : '#b8c4cc');
    } else {
      R(-1, -2, 0.5, 2, '#e8a03a'); R(1, -2, 0.5, 2, '#e8a03a'); R(-3.5, -5, 6, 3, '#ffffff'); R(-4.5, -4.5, 5, 1.5, '#b8c4cc'); R(-5.5, -4, 1.5, 1, '#4a5560'); R(1.5, -7, 2.5, 2.5, '#ffffff'); R(4, -6, 1.5, 0.5, '#e8a03a'); R(3, -6.5, 0.5, 0.5, '#1a1a1a');
    }
  };

  /* ---------------- pearls and oysters, any size ---------------- */
  AC.pearl = function (g, x, y, r, c) {                                                           // c = [shade, body, light]
    for (var yy = -r; yy < r; yy += 0.5) {
      var w = half(Math.sqrt(Math.max(0, r * r - (yy + 0.25) * (yy + 0.25)))); if (!w) continue;
      f(g, x - w, y + yy, w * 2, 0.5, yy > r * 0.45 ? c[0] : c[1]); var sh = Math.max(0.5, half(r * 0.22)); f(g, x + w - sh, y + yy, sh, 0.5, c[0]);
    }
    f(g, x - half(r * 0.5), y - half(r * 0.55), Math.max(0.5, half(r * 0.5)), Math.max(0.5, half(r * 0.35)), c[2]);
  };
  /* a closed oyster on the seabed or in the basket; old = a big one, crusted with age */
  AC.oyster = function (g, x, y, s, old) {
    var c = old ? ['#2e2c38', '#6a6474', '#938c98', '#d8c8d8'] : ['#3c302c', '#7e6a5c', '#a8917c', '#e4d0b4'], w = 5 * s;
    for (var i = -w; i < w; i += 0.5) { var k = i / w, h = half(Math.sqrt(Math.max(0, 1 - k * k)) * 3 * s); f(g, x + i, y - h - 0.5, 0.5, h + 1.5, c[0]); f(g, x + i, y - h, 0.5, h, Math.floor(Math.abs(k) * 5 + 0.5) % 2 ? c[1] : c[2]); if (h) f(g, x + i, y - h, 0.5, 0.5, c[3]); }
    if (old) { f(g, x - 2 * s, y - 3 * s, 1, 1, '#7aa85a'); f(g, x + 1.5 * s, y - 2.5 * s, 1.5, 1, '#8ab86a'); }
  };
})(window.OD);
