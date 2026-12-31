/* Oasis Days — v5.4 "Desert Trips": the pictures (our own art; outline #3b2418, never black).
 *   AD.ground / tint   the still ground of the three far places (drawn once)
 *   AD.post, well, camp, wall, mound (truffle or something old), fox, oryx, hedgehog
 *   AD.thing(ctx, id)  the 12 old things and the truffle as 16 x 16 icons */
(function (OD) {
  'use strict';
  var Art = OD.Art, TS = OD.TILE, hash = Art.hash, AD = OD.ArtDesert = {}, O = '#3b2418';
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  /* a filled oval of half-pixel rows */
  function E(g, x, y, rx, ry, c) { g.fillStyle = c; for (var j = -ry; j < ry; j += 0.5) { var k = 1 - Math.pow((j + 0.25) / ry, 2); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k) * 2) / 2; g.fillRect(x - w, y + j, w * 2, 0.5); } }
  function EO(g, x, y, rx, ry, c) { E(g, x, y, rx + 0.75, ry + 0.75, O); E(g, x, y, rx, ry, c); }

  /* ---------- ground ---------- */
  var TINT = { dunes: 'rgba(214,104,44,0.26)', plain: 'rgba(255,252,246,0.46)', ruins: 'rgba(140,92,60,0.18)' };
  AD.tint = function (g, area, x, y, w, h) { R(g, x, y, w, h, TINT[area.id]); };
  AD.ground = function (g, area) {
    var W = area.w * TS, H = area.h * TS, i, k, x, y;
    AD.tint(g, area, 0, 0, W, H);
    if (area.id === 'dunes') for (i = 0; i < 46; i++) {                                 // long soft waves of sand
      x = hash(i, 1, 5401) * W; y = hash(i, 2, 5402) * H; var len = 40 + hash(i, 3, 5403) * 70;
      for (k = 0; k < len; k += 1) { var yy = Math.round((y + Math.sin(k / 13 + i) * 2.5) * 2) / 2; R(g, x + k, yy, 1, 0.5, 'rgba(255,214,160,0.5)'); R(g, x + k, yy + 0.5, 1, 1, 'rgba(160,72,32,0.16)'); }
    }
    if (area.id === 'plain') for (i = 0; i < 150; i++) {                                // cracks of the dry lake
      x = hash(i, 1, 5411) * W; y = hash(i, 2, 5412) * H; var a = hash(i, 3, 5413) * 6.28;
      for (k = 0; k < 16; k++) { R(g, Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1, 0.5, 'rgba(150,120,90,0.34)'); a += (hash(i, k, 5414) - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a) * 0.7; }
    }
    if (area.id === 'ruins') for (i = 0; i < 90; i++) {                                 // small broken stones, and the faint old road
      x = hash(i, 1, 5421) * W; y = hash(i, 2, 5422) * H; R(g, Math.round(x), Math.round(y), 2, 1.5, 'rgba(96,66,46,0.4)'); R(g, Math.round(x), Math.round(y), 1.5, 0.5, 'rgba(255,238,210,0.6)');
    }
  };

  /* ---------- things that stand ---------- */
  AD.post = function (g, X, Y, news) {
    R(g, X + 3, Y + 14, 11, 1.5, 'rgba(59,36,24,0.25)');
    R(g, X + 6, Y - 6, 4, 21, O); R(g, X + 7, Y - 5, 2, 20, '#a8743f'); R(g, X + 7, Y - 5, 0.5, 20, '#cf9a5e');
    [[-4, '#d98a52', 1], [1, '#efe6d2', -1], [6, '#b48c66', 1]].forEach(function (b) {      // three boards, one for each place
      var y = Y + b[0], x = b[2] > 0 ? X + 5 : X - 1; R(g, x, y, 12, 5, O); R(g, b[2] > 0 ? x + 12 : x - 1, y + 1, 1, 3, O); R(g, x + 1, y + 1, 10, 3, b[1]); R(g, x + 1, y + 1, 10, 0.5, 'rgba(255,255,255,0.5)'); R(g, x + 3, y + 2.5, 6, 0.5, O);
    });
    if (news) { R(g, X + 11, Y - 14, 5, 8, O); R(g, X + 12, Y - 13, 3, 6, '#ffd25a'); R(g, X + 13, Y - 12, 1, 3, O); R(g, X + 13, Y - 8.5, 1, 1, O); }
  };
  /* the well: digs 0 = only a hill of sand, 1-2 = the ring looks out, 3 = clean, with water */
  AD.well = function (g, X, Y, digs, t) {
    var cx = X + 16, i;
    R(g, X + 2, Y + 29, 29, 2, 'rgba(59,36,24,0.22)');
    if (digs > 0) {
      EO(g, cx, Y + 20, 12.5, 8.5, '#a08c72'); E(g, cx, Y + 18.5, 12.5, 7.5, '#d8c8ac'); E(g, cx, Y + 18, 8.5, 4.8, O);
      E(g, cx, Y + 18.5, 7.8, 4.2, digs > 2 ? '#2d8b9e' : '#6e4a2c'); if (digs > 2) { E(g, cx - 1, Y + 18, 5, 2, '#4fa9ae'); R(g, cx - 4 + Math.sin(t * 1.4) * 1.5, Y + 17.5, 4, 0.5, '#e2f6f2'); }
      for (i = 0; i < 7; i++) { R(g, X + 5 + i * 3.4, Y + 23 + Math.sin((i + 0.5) / 7 * 3.14) * 3.2, 0.5, 3, O); }
    }
    if (digs > 2) {                                                                       // two posts, a beam and a bucket
      R(g, X + 2, Y - 2, 3, 22, O); R(g, X + 3, Y - 1, 1, 21, '#a8743f'); R(g, X + 27, Y - 2, 3, 22, O); R(g, X + 28, Y - 1, 1, 21, '#a8743f');
      R(g, X + 1, Y - 4, 30, 3, O); R(g, X + 2, Y - 3, 28, 1, '#cf9a5e'); R(g, cx - 0.5, Y - 1, 1, 9, '#e8d4a8'); R(g, cx - 3, Y + 7, 6, 6, O); R(g, cx - 2, Y + 8, 4, 4, '#b07a48'); R(g, cx - 2, Y + 8, 4, 0.5, '#e0b07a');
    } else {
      var h = digs ? 6 - digs * 2 : 12;                                                   // the sand over it
      EO(g, cx, Y + 27 - h / 2, digs ? 13 : 14.5, digs ? 4 : h, '#e2b878'); E(g, cx - 2, Y + 25 - h / 2, 9, digs ? 2 : h * 0.6, '#f2d29a');
      if (!digs) { R(g, X + 21, Y + 3, 3, 12, O); R(g, X + 22, Y + 4, 1, 11, '#a8743f'); R(g, X + 9, Y + 19, 6, 3.5, O); R(g, X + 10, Y + 20, 4, 2, '#d8c8ac'); }      // an old post and one stone look out
    }
  };
  AD.camp = function (g, X, Y, t, lit) {
    for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283; EO(g, X + 8 + Math.cos(a) * 6.5, Y + 10 + Math.sin(a) * 3.6, 1.5, 1.2, i % 2 ? '#a89a88' : '#c8bda8'); }
    R(g, X + 4, Y + 9, 8, 2, O); R(g, X + 4.5, Y + 9.5, 7, 1, '#8a5a32'); R(g, X + 7, Y + 7, 2, 5, O); R(g, X + 7.5, Y + 7.5, 1, 4, '#b07a48');
    if (lit) { var f = Math.sin(t * 9) * 0.8; E(g, X + 8, Y + 5, 3, 4.5 + f, '#f08a2a'); E(g, X + 8, Y + 6, 1.8, 3 + f * 0.5, '#ffd25a'); }
  };
  AD.wall = function (g, X, Y, n, up, front) {                       // one tile of a broken mud wall; up = height of the piece
    var h = 9 + Math.floor(hash(n, 7, 5431) * 7);
    R(g, X, Y + 14, 16, 2, 'rgba(59,36,24,0.25)'); R(g, X, Y + 15 - h - 6, 16, h + 6, O); R(g, X + (up ? 0 : 1), Y + 16 - h - 6, up ? 16 : 14, h + 4, '#c09468'); R(g, X + (up ? 0 : 1), Y + 16 - h - 6, up ? 16 : 14, 4, '#dcb488');
    for (var i = 0; i < 5; i++) { var x = X + 2 + hash(n, i, 5432) * 10, y = Y + 14 - hash(n, i, 5433) * (h - 2); R(g, x, y, 3.5, 0.5, '#94694a'); }
    if (front && hash(n, 9, 5434) > 0.5) { R(g, X + 5, Y + 6, 5, 5, O); R(g, X + 6, Y + 7, 3, 4, '#6e4a2c'); }
  };
  /* a cracked little hill of sand: a truffle below; or a corner of something old */
  AD.mound = function (g, X, Y, kind, t, n) {
    E(g, X + 8, Y + 11, 6, 3, 'rgba(120,70,36,0.28)'); E(g, X + 8, Y + 10, 5.5, 2.8, '#ecc890'); E(g, X + 7, Y + 9.3, 3.5, 1.4, '#fae0b0');
    if (kind === 'truffle') { R(g, X + 5, Y + 9.5, 3, 0.5, '#7a4a28'); R(g, X + 7.5, Y + 8.5, 0.5, 3, '#7a4a28'); R(g, X + 8, Y + 10.5, 3, 0.5, '#7a4a28'); R(g, X + 10, Y + 9, 0.5, 2, '#7a4a28'); return; }
    if (kind === 'wood') { R(g, X + 3, Y + 7, 10, 2.5, O); R(g, X + 3.5, Y + 7.5, 9, 1, '#a8743f'); R(g, X + 5, Y + 9.5, 9, 2.5, O); R(g, X + 5.5, Y + 10, 8, 1, '#c8945a'); return; }
    R(g, X + 6.5, Y + 6.5, 4, 3.5, O); R(g, X + 7.5, Y + 7.5, 2, 2, '#e8c860');
    var k = (t * 0.7 + n * 0.31) % 1; if (k < 0.35) { var s = k < 0.18 ? 1 : 0; R(g, X + 11, Y + 3 - s, 0.5, 3 + s * 2, '#fff8d8'); R(g, X + 9.75 - s, Y + 4.25, 3 + s * 2, 0.5, '#fff8d8'); }
  };

  /* ---------- the animals: x, y = the middle of the feet; d = 1 looks right ---------- */
  function flip(g, x, y, d, fn) { g.save(); g.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (d < 0) g.scale(-1, 1); fn(); g.restore(); }
  function legs(g, xs, h, ph, go, c, w) { xs.forEach(function (lx, i) { var s = go ? Math.sin(ph * 12 + i * 2.2) * 1.5 : 0; R(g, lx + s - 0.5, -h, w + 1, h + 0.5, O); R(g, lx + s, -h, w, h, c); }); }
  AD.fox = function (g, a, t) {
    flip(g, a.x, a.y, a.d, function () {
      E(g, 0, 0, 7, 1.5, 'rgba(59,36,24,0.25)'); legs(g, [-4, -2, 2, 4], 4, a.ph, a.go, '#d9a868', 1);
      EO(g, -8, -5, 4, 2, '#e8bc80'); E(g, -11, -5, 1.4, 1.4, '#6e4626'); EO(g, 0, -6, 5, 2.8, '#e8bc80'); E(g, 0, -4.6, 4, 1.1, '#fff0d8');
      R(g, 3, -17, 3, 7, O); R(g, 3.5, -16, 1.8, 6, '#e8bc80'); R(g, 7, -17, 3, 7, O); R(g, 7.6, -16, 1.8, 6, '#f8d8b8');
      EO(g, 6.5, -9, 3.2, 2.7, '#f0c890'); E(g, 9, -8, 1.8, 1.2, '#fff0d8'); R(g, 10.3, -8.6, 1, 1, O); if (Math.sin(t * 0.9) > -0.96) R(g, 6.8, -10, 1, 1.5, O);
    });
  };
  AD.oryx = function (g, a, t) {
    flip(g, a.x, a.y, a.d, function () {
      E(g, 0, 0, 13, 2.2, 'rgba(59,36,24,0.25)'); legs(g, [-8, -5.5, 4, 6.5], 10, a.ph, a.go, '#8a5a3a', 1.5);
      EO(g, -0.5, -14, 10, 5.2, '#fbf6ea'); E(g, -0.5, -10.8, 8.5, 1.6, '#e0d4bc'); R(g, -12, -15, 1.5, 8, O); R(g, -12.5, -8, 2.5, 3, '#6e4626');
      R(g, 7, -23, 5, 10, O); R(g, 7.5, -22.5, 4, 9.5, '#fbf6ea'); EO(g, 12, -23, 4, 2.6, '#fbf6ea'); E(g, 14, -22.4, 1.8, 1.8, '#6e4626'); R(g, 10.5, -25, 1, 3.5, '#6e4626'); if (Math.sin(t * 0.8) > -0.96) R(g, 11.6, -23.8, 1, 1.4, O);
      for (var i = 0; i < 17; i++) { R(g, 9.5 - i * 0.42, -26 - i, 1.5, 1, O); if (i % 2 && i < 12) R(g, 9.9 - i * 0.42, -26 - i, 0.5, 0.5, '#a08c72'); }      // the long horns
      R(g, 7.5, -26.5, 1.5, 2.5, O);
    });
  };
  AD.hedgehog = function (g, a, t) {
    flip(g, a.x, a.y, a.d, function () {
      E(g, 0, 0, 6, 1.2, 'rgba(59,36,24,0.25)');
      if (a.ball) { EO(g, 0, -4, 4.6, 4, '#9a7048'); } else { legs(g, [-2.5, 2], 1.5, a.ph, a.go, '#e8c8a0', 1); EO(g, 4.5, -2.8, 2.6, 1.9, '#f4dcb8'); R(g, 6.8, -3.4, 1, 1, O); if (Math.sin(t * 0.9) > -0.96) R(g, 4.6, -4, 1, 1, O); EO(g, -0.8, -4, 4.6, 3.6, '#9a7048'); }
      for (var i = 0; i < 13; i++) { var q = hash(i, 2, 5441) * 7 - 4.5, r = -1.5 - hash(i, 3, 5442) * 5; R(g, q, r, 0.5, 1.5, i % 2 ? '#f0dcb0' : '#5e3f24'); }
    });
  };

  /* ---------- icons (16 x 16) ---------- */
  var I = {
    rose: function (g) { [[5, 9, 3.5], [11, 9, 3.5], [8, 5.5, 3.5], [8, 11, 3.5]].forEach(function (p, i) { EO(g, p[0], p[1], p[2], 2.6, i % 2 ? '#d8905e' : '#eab484'); }); E(g, 8, 8.5, 1.8, 1.6, '#fbdcb4'); },
    bead: function (g) { EO(g, 8, 8, 5, 5, '#2f6fb0'); E(g, 6.5, 6, 1.8, 1.4, '#a8d8f8'); E(g, 8, 8.5, 1.3, 1.6, O); R(g, 4, 11, 8, 0.5, '#e2f6f2'); },
    bell: function (g) { R(g, 7, 1.5, 2, 3, O); EO(g, 8, 7, 3.8, 3.8, '#d9a441'); R(g, 3, 8, 10, 4, O); R(g, 3.8, 8, 8.4, 3, '#d9a441'); R(g, 5, 4.5, 1.5, 6, '#ffe08a'); EO(g, 8, 13, 1.2, 1.2, '#a8743f'); },
    shell: function (g) { EO(g, 8, 8, 6, 5, '#f8d8c8'); [-3.5, 0, 3.5].forEach(function (d) { R(g, 7.7 + d, 4, 0.6, 7.5, '#d8907a'); }); R(g, 6, 12, 4, 2.2, O); R(g, 6.6, 12.2, 2.8, 1.2, '#f8d8c8'); },
    fossil: function (g) { EO(g, 8, 8, 6, 5.8, '#a89a88'); E(g, 8, 8, 4.2, 4, O); E(g, 8, 8, 3.6, 3.4, '#d8c8ac'); E(g, 8.6, 8.4, 2, 1.9, O); E(g, 8.6, 8.4, 1.4, 1.3, '#a89a88'); },
    flint: function (g) { for (var i = 0; i < 13; i++) { var w = i < 8 ? 1 + i : 9 - (i - 7) * 1.4; R(g, 8 - w / 2 - 0.8, 1.5 + i, w + 1.6, 1, O); if (i > 0 && i < 12) R(g, 8 - w / 2, 1.5 + i, w, 1, i % 3 ? '#8a94a0' : '#b8c4cc'); } R(g, 7.5, 5, 0.6, 7, '#e8f0f4'); },
    skystone: function (g) { EO(g, 8, 8.5, 6, 5, '#5c4a5a'); E(g, 6, 6.5, 2.4, 1.4, '#94809a'); E(g, 10, 9.5, 1.3, 1, O); E(g, 6.5, 11, 1, 0.8, O); R(g, 11.5, 3, 0.5, 3, '#ffe08a'); R(g, 10.3, 4.2, 3, 0.5, '#ffe08a'); },
    egg: function (g) { EO(g, 8, 8.5, 4.6, 5.8, '#fbf3dc'); E(g, 6.4, 6.4, 1.6, 2.2, '#ffffff'); E(g, 8, 3.6, 1.2, 0.8, O); R(g, 9.5, 8, 0.6, 3, '#a8743f'); R(g, 10, 10.5, 1.8, 0.6, '#a8743f'); },
    lamp: function (g) { EO(g, 7, 10.5, 5, 2.8, '#c8744a'); EO(g, 12, 9.4, 2, 1.2, '#c8744a'); E(g, 6, 9.3, 2.4, 0.9, '#f0a87a'); E(g, 13, 5.6, 1.2, 2.4, '#f08a2a'); E(g, 13, 6.4, 0.7, 1.3, '#ffe08a'); },
    coin: function (g) { EO(g, 8, 8, 5.4, 5.4, '#c4ccd4'); E(g, 8, 8, 4.2, 4.2, '#e8eef2'); R(g, 7, 5, 2, 6, '#8a98a4'); R(g, 5, 7, 6, 2, '#8a98a4'); E(g, 5.6, 5.4, 1, 0.8, '#ffffff'); },
    ring: function (g) { EO(g, 8, 9, 5, 4.6, '#c87a44'); E(g, 8, 9.2, 3.4, 3, O); E(g, 8, 9.4, 2.7, 2.4, '#f3e8cf'); EO(g, 8, 4, 1.9, 1.5, '#5aa88a'); E(g, 7.5, 3.6, 0.7, 0.5, '#c8f0dc'); },
    compass: function (g) { EO(g, 8, 8.5, 5.6, 5.6, '#d9a441'); E(g, 8, 8.5, 4.3, 4.3, '#fff0c8'); R(g, 7.6, 4.8, 0.8, 7.4, O); R(g, 4.4, 8.1, 7.2, 0.8, O); E(g, 8, 8.5, 1.2, 1.2, '#c8463a'); R(g, 7, 1, 2, 2, O); },
    truffle: function (g) { EO(g, 8, 9, 5.8, 4.8, '#d8b080'); E(g, 6.4, 7, 2.6, 1.5, '#f0d4a8'); R(g, 9, 6, 0.6, 3, '#94694a'); R(g, 9.5, 8.6, 2.5, 0.6, '#94694a'); R(g, 5, 11, 3, 0.6, '#94694a'); }
  };
  AD.icons = Object.keys(I);
  AD.thing = function (g, id) { if (Object.prototype.hasOwnProperty.call(I, id)) I[id](g); };
})(window.OD);
