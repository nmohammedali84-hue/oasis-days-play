/* Oasis Days — v4.0 "The Coast": the pearl dive and the opening of the oysters.
 * The dive: press to sink with the stone, swim with the arrows or a finger, stay next to an oyster to take it, hold the
 * rope (Space) and the crew pulls you up. Deeper water has better oysters but the breath runs out faster there.
 * Out of breath: the crew pulls you up and half of the basket is lost (nothing is lost in Little Farmers mode).
 * On deck: one oyster after another. Every oyster you bring up is saved at once, so closing the game loses nothing.
 * Numbers: data-coast.js. The pictures of the sea bed and its animals are drawn here. */
(function (OD) {
  'use strict';
  var C = OD.Coast, D = OD.COAST, AC = OD.ArtCoast, PT = OD.Pastimes, Art = OD.Art, hash = Art.hash, SFX = OD.Audio.SFX;
  var WW = 960, WH = 480, START = 470, OUT = '#12263a';
  function S() { return OD.Game.state; }
  function $(id) { return document.getElementById(id); }
  function play(n) { OD.Audio.play(n); }
  function half(v) { return Math.round(v * 2) / 2; }
  function f(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function kids() { return !!(OD.Kids && OD.Kids.on()); }
  /* a filled oval in half-pixel rows */
  function oval(g, cx, cy, rx, ry, c) { g.fillStyle = c; for (var y = -ry; y < ry; y += 0.5) { var k = (y + 0.25) / ry, w = half(rx * Math.sqrt(Math.max(0, 1 - k * k))); if (w) g.fillRect(cx - w, cy + y, w * 2, 0.5); } }
  function oval2(g, cx, cy, rx, ry, o, b, l) { oval(g, cx, cy, rx + 0.5, ry + 0.5, o); oval(g, cx, cy, rx, ry, b); if (l) oval(g, cx - half(rx * 0.12), cy - half(ry * 0.4), half(rx * 0.75), half(ry * 0.5), l); }

  /* ---------------- sounds ---------------- */
  function note(ac, o, t, f0, f1, dur, peak, type) { var s = ac.createOscillator(), g = ac.createGain(); t = Math.max(0, t); s.type = type || 'sine'; s.frequency.setValueAtTime(f0, t); if (f1) s.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(g); g.connect(o); s.start(t); s.stop(t + dur + 0.05); }
  function bells(list, gap, peak) { return function (ac, o, t) { list.forEach(function (n, i) { note(ac, o, t + i * gap, n, 0, 0.9, peak); note(ac, o, t + i * gap, n * 2.01, 0, 0.5, peak * 0.35); }); }; }
  SFX.seaBubble = function (ac, o, t) { for (var i = 0; i < 4; i++) note(ac, o, t + i * 0.07, 300 + i * 90, 700 + i * 160, 0.09, 0.07); };
  SFX.seaSplash = function (ac, o, t) { SFX.water(ac, o, t); for (var i = 0; i < 6; i++) note(ac, o, t + 0.1 + i * 0.06, 260 + (i % 3) * 120, 620, 0.1, 0.06); };
  SFX.oysterPry = function (ac, o, t) { note(ac, o, t, 420, 180, 0.07, 0.16, 'triangle'); note(ac, o, t + 0.07, 760, 520, 0.09, 0.12, 'triangle'); };
  SFX.seaHeart = function (ac, o, t) { note(ac, o, t, 72, 46, 0.16, 0.4); note(ac, o, t + 0.2, 62, 40, 0.18, 0.28); note(ac, o, t, 420, 300, 0.12, 0.1); note(ac, o, t + 0.2, 380, 280, 0.13, 0.07); };      // v5.7: the second part is for phone speakers
  SFX.ropeTug = function (ac, o, t) { for (var i = 0; i < 3; i++) note(ac, o, t + i * 0.09, 190 - i * 20, 120, 0.08, 0.14, 'triangle'), note(ac, o, t + i * 0.09, 520 - i * 40, 400, 0.06, 0.07); };
  SFX.jellySting = function (ac, o, t) { note(ac, o, t, 900, 240, 0.22, 0.12, 'sawtooth'); };
  SFX.pearlSmall = bells([1047, 1319], 0.08, 0.1); SFX.pearlFine = bells([784, 988, 1319, 1568], 0.09, 0.11); SFX.pearlDana = bells([523, 659, 784, 1047, 1319, 1568, 2093], 0.11, 0.12);

  /* ---------------- the sea bed ---------------- */
  function ease(x, a, b) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  /* depth of the bed (game pixels) at x: three terraces, 12 / 19 / 29 metres */
  function bed(x) { return D.metre * (12 + 7 * ease(x, 290, 385) + 10 * ease(x, 590, 690)) + 5 * Math.sin(x / 47) + 3 * Math.sin(x / 17 + 2); }
  function tierAt(x) { var m = bed(x) / D.metre; return m < 15.5 ? 0 : (m < 24 ? 1 : 2); }
  C.bed = bed; C.tierAt = tierAt;
  var CORAL = [['#8e2f3a', '#d8524a', '#ff8e78'], ['#a8541c', '#ee8e3a', '#ffc878'], ['#7a3a8a', '#b86ac8', '#e8a8f0'], ['#a82a66', '#e8609a', '#ffa8cc'], ['#8a7a1e', '#d8c040', '#fff08a']];
  function branch(g, x, y, a, len, w, c, n, seed) {
    var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; AC.line(g, x - 0.5, y, x2 - 0.5, y2, w + 1, OUT); n && [-0.5, 0.45].forEach(function (d, i) { branch(g, x2, y2, a + d + (hash(seed, n, 1600 + i) - 0.5) * 0.4, len * 0.72, Math.max(1, w - 0.5), c, n - 1, seed * 2 + i); });
    AC.line(g, x, y, x2, y2, w, c[1]); AC.line(g, x, y, x2, y2, 0.5, c[2]); if (!n) f(g, half(x2), half(y2) - 0.5, 1.5, 1, c[2]);
  }
  function coral(g, kind, x, y, s, c, seed) {
    var i, k; x = half(x); y = half(y);
    if (kind === 0) branch(g, x, y + 1, -Math.PI / 2, 6 * s, 2, c, 3, seed);
    else if (kind === 1) { oval2(g, x, y - 1, half(8 * s), half(6 * s), OUT, c[1], c[2]); for (i = 0; i < 12 * s; i++) f(g, half(x + (hash(i, seed, 1610) - 0.5) * 12 * s), half(y - hash(i, seed, 1611) * 5 * s), 2, 0.5, c[0]); f(g, x - 10 * s, y + 1, 20 * s, 6 * s, 'rgba(0,0,0,0)'); }
    else if (kind === 2) for (i = 0; i < 4; i++) { var h = half((6 + hash(i, seed, 1612) * 9) * s), tx = x - 7 + i * 4; f(g, tx - 0.5, y - h - 0.5, 4, h + 2, OUT); f(g, tx, y - h, 3, h + 1, c[1]); f(g, tx, y - h, 1, h + 1, c[2]); f(g, tx + 0.5, y - h, 2, 1, c[0]); }
    else for (i = -9; i <= 9; i++) { var r = half(13 * s * Math.sqrt(1 - i * i / 120)); for (k = 2; k < r; k += 1) if ((i * 3 + k * 2) % 5 && hash(i, k, seed) > 0.16) f(g, x + i, y - k, k % 3 ? 0.5 : 1, 0.5, k > r - 2 ? c[2] : c[1]); }
    if (kind === 3) AC.line(g, x, y, x, y - 9 * s, 1, c[0]);
  }
  var bedPic = null, waterPic = null;
  var WATER = [[0, '#9be9dd'], [30, '#56cbca'], [90, '#2d9db4'], [190, '#1c7599'], [300, '#145078'], [400, '#0e3558'], [520, '#0a2644']];
  function waterAt(y) { for (var i = 1; i < WATER.length; i++) if (y <= WATER[i][0]) return PT.D.mix(WATER[i - 1][1], WATER[i][1], clamp((y - WATER[i - 1][0]) / (WATER[i][0] - WATER[i - 1][0]), 0, 1)); return WATER[WATER.length - 1][1]; }
  function pics() {
    if (bedPic) return;
    var g, x, y, i;
    waterPic = document.createElement('canvas'); waterPic.width = 16; waterPic.height = WH; g = waterPic.getContext('2d');
    for (y = 0; y < WH; y++) for (x = 0; x < 16; x++) f(g, x, y, 1, 1, waterAt(Math.round((y + (((x * 7 + y * 3) % 16) / 16 - 0.5) * 9) / 9) * 9));
    bedPic = document.createElement('canvas'); bedPic.width = WW * 2; bedPic.height = WH * 2; g = bedPic.getContext('2d'); g.scale(2, 2);
    for (i = 0; i < 26; i++) {                                                                     // rocks
      x = 12 + hash(i, 5, 1620) * (WW - 24); y = bed(x); var r = 5 + hash(i, 6, 1620) * 11; oval2(g, half(x), half(y + 1), half(r), half(r * 0.62), OUT, '#6e6a74', '#9a94a0');
      oval(g, half(x - r * 0.3), half(y - r * 0.4), half(r * 0.3), 1, '#c0b8c0'); for (var k = 0; k < 5; k++) f(g, half(x + (hash(i, k, 1621) - 0.5) * r * 1.4), half(y - r * 0.3 + hash(i, k, 1622) * r * 0.5), 2, 0.5, '#4c4854');
    }
    for (x = 0; x < WW; x += 0.5) {                                                                // sand: a light edge, ripples, darker below
      var b = half(bed(x)), n = hash(Math.floor(x), 1, 1620);
      f(g, x, b - 0.5, 0.5, 1, '#fff0c8'); f(g, x, b + 0.5, 0.5, 2.5, '#f0d8a0'); f(g, x, b + 3, 0.5, 6, '#dcbc80'); f(g, x, b + 9, 0.5, 12, '#c8944e'); f(g, x, b + 21, 0.5, WH, '#b07838'); f(g, x, b + 34 + 4 * Math.sin(x / 31), 0.5, WH, '#9a6428'); f(g, x, b + 54 + 5 * Math.sin(x / 43 + 1), 0.5, WH, '#84531e');
      if (n > 0.5) f(g, x, b + 3 + (n - 0.5) * 9, 0.5, 0.5, '#c8a468'); if (Math.sin(x / 3.1 + Math.sin(x / 19) * 3) > 0.75) f(g, x, b + 1.5, 0.5, 0.5, '#d8b878');
    }
    for (i = 0; i < 60; i++) { x = hash(i, 2, 1620) * WW; y = bed(x) + 6 + hash(i, 3, 1620) * 30; oval(g, half(x), half(y), 3 + hash(i, 4, 1620) * 5, 1.5, i % 2 ? 'rgba(90,60,30,0.25)' : 'rgba(255,240,200,0.25)'); }
    for (i = 0; i < 58; i++) {                                                                     // corals: gardens, not a fence
      var gx = [60, 150, 250, 330, 420, 500, 610, 700, 800, 900][i % 10]; x = gx + (hash(i, 7, 1620) - 0.5) * 70; if (x < 8 || x > WW - 8) continue;
      coral(g, Math.floor(hash(i, 8, 1620) * 4), x, bed(x), 0.7 + hash(i, 9, 1620) * 0.6, CORAL[Math.floor(hash(i, 10, 1620) * 5)], i + 3);
    }
    // the water takes the colours away with the depth
    var im = g.getImageData(0, 0, WW * 2, WH * 2), d = im.data, p = 0;
    for (y = 0; y < WH * 2; y++) { var q = clamp((y / 2 - 60) / 360, 0, 1), r = 1 - 0.56 * q, gg = 1 - 0.34 * q, bl = 1 - 0.02 * q, ab = 26 * q; for (x = 0; x < WW * 2; x++, p += 4) if (d[p + 3]) { d[p] *= r; d[p + 1] = d[p + 1] * gg + ab * 0.5; d[p + 2] = d[p + 2] * bl + ab; } }
    g.putImageData(im, 0, 0);
  }

  /* ---------------- the animals ---------------- */
  /* at (x, y) = the middle, dir 1 = looks to the right */
  C.drawFriend = function (g, id, x, y, t, dir) {
    g.save(); g.translate(half(x), half(y)); g.scale(dir < 0 ? -1 : 1, 1);
    var i, w, O = '#1c2c34';
    if (id === 'turtle') {
      w = half(Math.sin(t * 2.4) * 4);
      oval2(g, -10, 4 - w / 2, 4, 2, O, '#4f7a52', '#7aa86a'); oval2(g, 15, 0, 4, 3, O, '#6a9a62', '#9ccc84'); f(g, 16.5, -1.5, 1, 1, '#101c20'); f(g, 16.5, -1.5, 0.5, 0.5, '#ffffff');
      oval2(g, 0, 0, 12, 7.5, O, '#4a6a34', '#7a9a4a'); [[-6, -2], [0, -4], [6, -2], [-3, 2], [4, 2]].forEach(function (p) { oval(g, p[0], p[1], 2.5, 1.5, '#c8b060'); oval(g, p[0], p[1], 1.5, 1, '#8a7434'); }); f(g, -9, 5, 18, 1, '#e8dca0');
      g.fillStyle = O; for (i = 0; i < 12; i++) g.fillRect(7 - i * 0.8, 3 + i * 0.9 * (1 + w / 8) - 0.5, 4, 1.5); g.fillStyle = '#6a9a62'; for (i = 0; i < 11; i++) g.fillRect(half(7.5 - i * 0.8), half(3 + i * 0.9 * (1 + w / 8)), 3, 1);
    } else if (id === 'ray') {
      w = Math.sin(t * 2.2); AC.line(g, -12, 0, -30, half(2 - w * 2), 1, O);
      for (i = 0; i < 24; i += 0.5) { var up = half(-w * Math.pow(i / 24, 1.6) * 9), h = half(8 * (1 - i / 24)); f(g, 3 - i * 0.55 - h, up - 1.5 + i * 0.1, h * 1.6 + 1, 1.5, i > 14 ? '#3a5674' : '#2e4660'); f(g, 3 - i * 0.55 - h, half(i * 0.28 - up * 0.5), h * 1.6 + 1, 1, '#e8f0f2'); }
      oval2(g, 0, 0, 12, 4.5, O, '#34506c', '#4c6c8a'); oval2(g, 12, 0.5, 3.5, 2.5, O, '#34506c', '#4c6c8a'); f(g, 12.5, -1, 1, 1, '#ffffff'); f(g, 13, -0.5, 0.5, 0.5, '#101c20'); f(g, -9, 3, 18, 1, '#e8f0f2');
      [[-6, -2], [-2, -3], [3, -2], [0, -0.5], [6, -1], [-8, 0]].forEach(function (p) { f(g, p[0], p[1], 1, 1, '#dcecf4'); });
    } else if (id === 'seahorse') {
      w = half(Math.sin(t * 1.8) * 0.8); var A = '#a85a1e', B = '#f0a03c', L = '#ffd88a';
      [[2, -7, 3, 3], [0, -3, 2.5, 3], [0.5, 1, 3, 3.5], [-0.5, 5, 2, 2.5], [-1, 8, 1.5, 2], [0.5, 10, 1.5, 1]].forEach(function (p) { oval(g, p[0] + w, p[1], p[2] + 0.5, p[3] + 0.5, O); });
      [[2, -7, 3, 3], [0, -3, 2.5, 3], [0.5, 1, 3, 3.5], [-0.5, 5, 2, 2.5], [-1, 8, 1.5, 2], [0.5, 10, 1.5, 1]].forEach(function (p) { oval(g, p[0] + w, p[1], p[2], p[3], B); });
      f(g, 4.5 + w, -7, 4.5, 2, O); f(g, 4.5 + w, -6.5, 4, 1, B); f(g, 3 + w, -8, 1, 1, '#101c20'); for (i = 0; i < 6; i++) f(g, -1.5 + w, -4 + i * 2, 4, 0.5, A); f(g, 1 + w, -2, 1.5, 6, L); [0, 1.5, 3].forEach(function (p) { f(g, p + w, -11.5 + p / 3, 1, 2, A); }); f(g, -4 + w, -1 + Math.sin(t * 20) * 0.5, 2, 3, L);
    } else {                                                                                       // the dugong
      w = half(Math.sin(t * 1.5) * 2); oval2(g, -26, w, 5, 3, O, '#8a7c74', '#a89a8e'); oval2(g, -17, half(w / 2), 8, 4.5, O, '#8a7c74', '#a89a8e');
      oval2(g, 0, 0, 18, 9, O, '#94867c', '#b8aa9c'); oval2(g, 17, -1, 8, 6, O, '#94867c', '#b8aa9c'); oval2(g, 23, 2.5, 4, 4, O, '#a8988c', '#c8baa8'); oval(g, -17, half(w / 2), 8, 4, '#94867c'); oval(g, 12, 0, 8, 5.5, '#94867c'); oval(g, 0, 5, 14, 3, '#cfc2b0');
      f(g, 18, -3, 1.5, 1.5, '#101c20'); f(g, 18, -3, 0.5, 0.5, '#ffffff'); f(g, 23, 4.5, 3, 0.5, '#5a4c44'); f(g, 25, 0.5, 1, 1, '#5a4c44'); f(g, 20, 0.5, 2, 1, '#e8a898'); oval2(g, 5, 8 + w / 2, 3, 5, O, '#8a7c74', '#a89a8e');
    }
    g.restore();
  };
  function fish(g, x, y, k, dir, t) {
    var c = [['#e8b83a', '#fff0a0'], ['#e87a3a', '#ffc08a'], ['#5aa8e0', '#c0e8ff'], ['#d8e0e8', '#ffffff']][k], T = Math.floor(t * 8 + x) % 2; x = half(x); y = half(y);
    f(g, dir > 0 ? x - 4 : x + 3, y - 1 - T * 0.5, 1.5, 3, c[0]); f(g, x - 3, y - 1.5, 6, 3, c[0]); f(g, x - 2, y - 2, 4, 4, c[0]); f(g, x - 2, y - 1.5, 4, 1, c[1]); f(g, dir > 0 ? x + 1.5 : x - 2, y - 1, 0.5, 0.5, '#101c20'); if (k === 1) f(g, x - 0.5, y - 2, 1, 4, '#ffffff');
  }
  function jelly(g, x, y, t) {
    var p = Math.sin(t * 3), w = half(5.5 + p), i, k; x = half(x); y = half(y);
    for (i = 0; i < 5; i++) for (k = 0; k < 10; k++) f(g, half(x - 4 + i * 2 + Math.sin(t * 3 + k * 0.6 + i) * 1.2), y + 2 + k, 0.5, 1, k % 3 ? 'rgba(255,190,220,0.75)' : 'rgba(255,235,245,0.9)');
    oval(g, x, y, w + 0.5, 5, '#7a3a6a'); oval(g, x, y, w, 4.5, '#e890bc'); oval(g, x - 1, y - 1.5, half(w * 0.6), 2, '#ffd8ea'); f(g, x - w, y + 1, w * 2, 3.5, 'rgba(232,144,188,0.5)'); for (i = 0; i < 4; i++) f(g, half(x - w + 1 + i * (w / 2)), y + 2, 1, 1, '#fff0f8');
  }
  /* the diver: a cotton suit from head to foot (the divers wore one against the jellyfish), nose clip, basket, rope */
  function diver(g, d, t) {
    var up = d.phase !== 'swim', k = Math.sin(d.kick), x = half(d.x), y = half(d.y), SK = '#b87a4a', SU = ['#1c2c44', '#34506e', '#54789a'], i;
    g.save(); g.translate(x, y); g.scale(d.dir, 1);
    if (up) {                                                                                      // upright on the stone, or held by the rope
      f(g, -3, 4, 6, 9, OUT); f(g, -2.5, 4, 2, 8.5, SU[1]); f(g, 0.5, 4, 2, 8.5, SU[0]); f(g, -2.5, 12, 2, 1, SK); f(g, 0.5, 12, 2, 1, SK);
      f(g, -4, -5, 8, 10, OUT); f(g, -3.5, -4.5, 7, 9, SU[1]); f(g, -3.5, -4.5, 2, 9, SU[2]); f(g, 1.5, -12, 3, 9, OUT); f(g, 2, -11.5, 2, 8, SU[1]); f(g, 2, -13, 2, 2, SK); f(g, -5, -3, 2, 7, OUT); f(g, -4.5, -3, 1, 6.5, SU[1]);
      oval(g, 0, -8, 4.5, 4.5, OUT); oval(g, 0, -8, 4, 4, SK); oval(g, 0, -10, 3.5, 2, '#f3e6c8'); f(g, -3.5, -10, 7, 1.5, '#f3e6c8'); f(g, -3, -9, 6, 0.5, '#b8322a'); f(g, 0, -7.5, 1, 1, '#1a1010'); f(g, 2.5, -6.5, 1.5, 1.5, '#f3e6c8');
      if (d.phase === 'sink' || d.phase === 'ready') { f(g, -4, 12.5, 8, 6, OUT); f(g, -3.5, 13, 7, 5, '#8a8490'); f(g, -3.5, 13, 5, 2, '#b4aeb8'); f(g, -0.5, 10, 1, 4, '#e0c48a'); }
    } else {                                                                                       // swimming
      var a = half(d.vy * 0.03);
      for (i = 0; i < 2; i++) { var o = half((i ? -k : k) * 2.5); f(g, -14, 0 - a + o, 7, 3, OUT); f(g, -13.5, 0.5 - a + o, 6.5, 2, SU[i]); f(g, -15.5, 0.5 - a + half(o * 1.3), 2.5, 1.5, SK); }
      f(g, -8, -3 - a / 2, 11, 6.5, OUT); f(g, -7.5, -2.5 - a / 2, 10, 5.5, SU[1]); f(g, -7.5, -2.5 - a / 2, 10, 1.5, SU[2]);
      oval(g, 6, -1.5, 4.5, 4.5, OUT); oval(g, 6, -1.5, 4, 4, SK); oval(g, 5, -3, 3.5, 2.5, '#f3e6c8'); f(g, 2.5, -1.5, 5, 0.5, '#b8322a'); f(g, 7.5, -2.5, 1, 1, '#1a1010'); f(g, 9, -1, 1.5, 1.5, '#f3e6c8');
      var r = d.pry ? 2 : half(Math.cos(d.kick * 0.5) * 2); f(g, 2, 2 + a, 9, 3, OUT); f(g, 2, 2.5 + a, 7, 2, SU[2]); f(g, 9, 2.5 + a + r / 2, 2, 2, SK);
    }
    f(g, -7, 3, 7, 5, OUT); f(g, -6.5, 3.5, 6, 4, '#b8925a'); for (i = 0; i < 3; i++) { f(g, -6.5 + i * 2, 3.5, 0.5, 4, '#7a5a30'); f(g, -6.5, 4 + i * 1.5, 6, 0.5, '#e0c48a'); } if (d.n) AC.oyster(g, -3.5, 4, 0.5);      // the basket
    g.restore();
  }

  /* ---------------- the dive ---------------- */
  function place(s, n) {                                                                            // where the oysters, jellyfish and the friend are today
    var c = C.get(s), seed = s.day * 7 + n * 13 + 5, oy = [], i, x;
    [[24, 280, 10], [395, 585, 8], [700, 940, 8]].forEach(function (z, k) { for (i = 0; i < z[2]; i++) { x = z[0] + (i + 0.15 + hash(i, seed + k, 1700) * 0.7) * (z[1] - z[0]) / z[2]; oy.push({ x: half(x), y: half(bed(x)), tier: tierAt(x), p: 0 }); } });
    var oldOne = oy[(hash(seed, 1, 1701) < 0.35 ? 10 : 18) + Math.floor(hash(seed, 2, 1701) * 8)]; oldOne.old = true;
    var je = [], list = kids() ? [200, 520, 800] : [110, 235, 430, 545, 730, 810, 905]; list.forEach(function (jx, i) { var b = bed(jx); je.push({ x: jx + (hash(i, seed, 1702) - 0.5) * 60, y: b - 40 - hash(i, seed, 1703) * 34, r: 18 + hash(i, seed, 1704) * 14, p: hash(i, seed, 1705) * 6 }); });
    var r = hash(seed, 3, 1701), id = c.lonely >= D.friendAfter ? 'dugong' : (r < 0.32 ? 'seahorse' : (r < 0.62 ? 'turtle' : (r < 0.86 ? 'ray' : 'dugong')));
    var fx = { seahorse: 60, turtle: 330, ray: 640, dugong: 130 }[id] + hash(seed, 4, 1701) * { seahorse: 200, turtle: 240, ray: 220, dugong: 130 }[id];
    return { oysters: oy, jelly: je, friend: { id: id, x: fx, x0: fx, y: id === 'seahorse' ? bed(fx) - 14 : bed(fx) - 46, dir: 1, met: false } };
  }
  function view(g) { var cv = $('ptc'); g.vw = 320; g.vh = 180; if (cv) { cv.width = g.vw * 2; cv.height = g.vh * 2; } }      // a bigger picture than the other pastimes
  function aim(g) {                                                                                 // swim towards the finger or the mouse
    var cv = $('ptc'); if (!cv) return;
    cv.addEventListener('pointermove', function (e) { if (!g.held.canvas) return; var r = cv.getBoundingClientRect(); g.px = (e.clientX - r.left) * g.vw / r.width; g.py = (e.clientY - r.top) * g.vh / r.height; });
  }
  C.dive = function () {
    var s = S(), c = C.get(s); if (!c.trip || c.trip.left < 1) return null;
    pics();
    var n = D.dives - c.trip.left, B = C.breath(s), g = place(s, n);
    g.keys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'rope', Enter: 'rope', NumpadEnter: 'rope' };
    g.phase = 'ready'; g.x = START; g.y = 6; g.vx = 0; g.vy = 0; g.dir = 1; g.kick = 0; g.n = 0; g.basket = []; g.max = B; g.breath = B; g.cap = C.level('basket', s); g.deep = 0; g.bub = []; g.pop = []; g.hurt = 0; g.tug = 0; g.beat = 0; g.camX = START - 160; g.camY = -44; g.first = !c.dives; view(g);
    g.input = function (name, down, pos) {
      if (name === 'canvas' && down && pos) { g.px = pos.x * g.vw / PT.W; g.py = pos.y * g.vh / PT.H; }
      if (down && g.phase === 'ready' && g.t > 0.3) go(g);
    };
    g.update = function (dt) { update(g, dt); }; g.draw = function (x, t) { draw(x, g, t); };
    PT.frame({ id: 'dive', title: 'Pearl dive ' + (n + 1) + ' of ' + D.dives, game: g, status: 'Press any key or tap the sea: you sink with the stone.',
      buttons: [{ name: 'rope', label: 'Hold: tug the rope', hold: true, cls: 'primary' }],
      keysNote: '<kbd>Arrows</kbd> or a finger: swim · stay beside an oyster to take it · hold <kbd>Space</kbd>: up' });
    view(g); aim(g);
    return g;
  };
  function go(g) {
    var c = C.get(); g.phase = 'sink'; c.trip.left--; c.dives++; c.lonely++; play('seaSplash'); g.held.rope = false; g.wait = true;      // the key that started the dive does not tug the rope
    for (var i = 0; i < 16; i++) bubble(g, g.x + (Math.random() - 0.5) * 16, 4 + Math.random() * 12);
    PT.status('Steer to the bed you want: left is shallow, right is deep.'); if (OD.Save) OD.Save.request('coast');
  }
  function bubble(g, x, y) { g.bub.push({ x: x, y: y, r: Math.random() < 0.3 ? 1.5 : (Math.random() < 0.5 ? 1 : 0.5), p: Math.random() * 6 }); }
  function pop(g, txt, x, y, c) { g.pop.push({ s: txt, x: x, y: y, c: c || '#ffffff', a: 1.3 }); }
  function drain(y) { var m = y / D.metre; return m < 15.5 ? 1 : (m < 24 ? 1.15 : 1.4); }
  /* breath needed for the way up from here */
  C.need = function (y) { return y / D.haul * drain(y) + 0.8; };
  function update(g, dt) {
    var H = g.held, tx = 0, ty = 0, sp, i, o;
    g.bub = g.bub.filter(function (b) { b.y -= (16 + b.r * 8) * dt; b.x += Math.sin(g.t * 4 + b.p) * 5 * dt; return b.y > 1; });
    g.pop = g.pop.filter(function (p) { p.y -= 12 * dt; return (p.a -= dt) > 0; });
    g.jelly.forEach(function (j) { j.cx = j.x + Math.sin(g.t * 0.4 + j.p) * 22; j.cy = j.y + Math.sin(g.t * 0.8 + j.p) * j.r; });
    var fr = g.friend; if (fr.id !== 'seahorse') { var a = g.t * (fr.id === 'ray' ? 0.35 : 0.2) + fr.x0, nx = fr.x0 + Math.sin(a) * (fr.id === 'ray' ? 90 : 46); fr.dir = nx >= fr.x ? 1 : -1; fr.x = nx; fr.y = bed(fr.x) - (fr.id === 'dugong' ? 18 : 42) + Math.sin(g.t * 0.9) * 5; }
    if (g.phase !== 'ready') {
      if (H.left) tx = -1; if (H.right) tx = 1; if (H.up) ty = -1; if (H.down) ty = 1;
      if (!tx && !ty && H.canvas) { var dx = g.px + g.camX - g.x, dy = g.py + g.camY - g.y, len = Math.sqrt(dx * dx + dy * dy); if (len > 5) { tx = dx / len; ty = dy / len; } }
      if (tx && ty && Math.abs(tx) === 1) { tx *= 0.75; ty *= 0.75; }
      g.breath -= dt * drain(g.y); g.deep = Math.max(g.deep, g.y + 7);
      if (Math.random() < dt * (g.phase === 'haul' ? 9 : 2.2)) bubble(g, g.x + g.dir * 8, g.y - 4);
      var left = g.breath - C.need(g.y); if ((g.beat -= dt) < 0 && left < 4 && g.phase !== 'haul') { g.beat = 0.95; play('seaHeart'); if (!g.warned) { g.warned = true; PT.status('<b>Time to go up!</b> Hold the rope.'); } }
      if (g.wait && !H.rope) g.wait = false;
    }
    if (g.phase === 'sink') {
      g.vx += (tx * 72 - g.vx) * Math.min(1, dt * 6); g.y += C.level('stone') * dt; g.vy = 0;
      if (g.y >= bed(g.x) - 14 || ty < -0.5) { g.phase = 'swim'; if (g.y >= bed(g.x) - 14) { for (i = 0; i < 8; i++) bubble(g, g.x + (Math.random() - 0.5) * 20, g.y + 8); play('seaBubble'); } if (!g.warned) PT.status(g.first ? 'Swim to an oyster and <b>stay beside it</b>. Watch your breath!' : 'Oysters: 0 of ' + g.cap); }
    } else if (g.phase === 'swim') {
      sp = D.swim * (g.pry ? 0.5 : 1); g.vx += (tx * sp - g.vx) * Math.min(1, dt * 5); g.vy += (ty * sp - g.vy) * Math.min(1, dt * 5); g.y += g.vy * dt;
      g.tug = H.rope && !g.wait ? g.tug + dt : 0;
      if (g.tug > 0.3) { g.phase = 'haul'; g.pry = null; play('ropeTug'); PT.status('The crew pulls you up!'); }
      // the oyster beside you
      o = null; var best = 15; g.oysters.forEach(function (q) { if (q.gone) return; var dd = Math.abs(q.x - g.x - g.dir * 4) * 0.8 + Math.abs(q.y - g.y - 6) * 0.8; if (dd < best) { best = dd; o = q; } else q.p = Math.max(0, q.p - dt); });
      g.pry = null;
      if (o && g.n >= g.cap) { if (!g.full) { g.full = true; pop(g, 'Basket full!', g.x, g.y - 16, '#ffe08a'); PT.status('<b>The basket is full.</b> Hold the rope to go up.'); } }
      else if (o) {
        g.pry = o; o.p += dt; var all = D.pry * (o.old ? 2.6 : 1); if (g.vx && Math.abs(g.vx) > 5 && !tx) g.vx *= 0.9;
        if (o.p >= all) { o.gone = true; g.n++; g.basket.push(o.tier + (o.old ? 10 : 0)); C.get().trip.hand = g.basket.slice(); if (OD.Save) OD.Save.request('coast'); play('oysterPry'); pop(g, o.old ? 'An old oyster!' : '+1', o.x, o.y - 10, o.old ? '#ffd860' : '#ffffff'); for (i = 0; i < 6; i++) bubble(g, o.x + (Math.random() - 0.5) * 8, o.y - 3); if (!g.warned) PT.status('Oysters: ' + g.n + ' of ' + g.cap + (g.n >= g.cap ? '. <b>Full! Hold the rope.</b>' : '')); }
      }
      if (g.y < 8 && g.vy < 0) return finish(g, '');
    } else if (g.phase === 'haul') { g.vx *= 0.9; g.y -= D.haul * (g.out ? 1.6 : 1) * dt; if (g.y < 8) return finish(g, g.out ? 'out' : ''); }
    if (g.phase !== 'ready') {
      g.x = clamp(g.x + g.vx * dt, 10, WW - 10); g.y = Math.min(g.y, bed(g.x) - (g.phase === 'sink' ? 13 : 7)); g.y = Math.max(5, g.y); if (Math.abs(g.vx) > 4) g.dir = g.vx < 0 ? -1 : 1; g.kick += dt * (4 + (Math.abs(g.vx) + Math.abs(g.vy)) * 0.12);
      g.hurt = Math.max(0, g.hurt - dt);
      if (!g.hurt && g.phase !== 'haul') g.jelly.forEach(function (j) { if (!g.hurt && Math.abs(j.cx - g.x) < 11 && Math.abs(j.cy + 3 - g.y) < 11) { g.hurt = 1.6; g.breath -= D.jelly * (kids() ? 0.4 : 1); g.vx = g.x < j.cx ? -90 : 90; g.vy = 30; play('jellySting'); pop(g, 'Ouch!', g.x, g.y - 14, '#ffb0c8'); } });
      if (!fr.met && !g.out && Math.abs(fr.x - g.x) < (fr.id === 'seahorse' ? 16 : 28) && Math.abs(fr.y - g.y) < 20) {
        fr.met = true; fr.heart = g.t; var c = C.get(), nu = !c.friends[fr.id], name = D.friends.filter(function (q) { return q.id === fr.id; })[0].name;
        g.breath = Math.min(g.max, g.breath + D.friendBreath); if (nu) c.friends[fr.id] = S().day; if (fr.id === 'dugong') c.lonely = 0; play('chime'); pop(g, name + '! +' + D.friendBreath + ' breath', fr.x, fr.y - 18, '#ffe9a8');
        if (nu) PT.status('You met a new sea friend: <b>' + name + '</b>! Look in the pearl book.');
      }
      if (g.breath <= 0) { g.breath = 0; if (!g.out) { g.out = true; g.phase = 'haul'; g.pry = null; play('ropeTug'); PT.status('<b>Out of breath!</b> The crew pulls you up fast!'); } }
    }
    var cx = clamp(g.x - g.vw / 2 + g.dir * 14, 0, WW - g.vw), cy = clamp(g.y - g.vh * (g.y > 60 ? 0.6 : 0.46), -44, WH - g.vh), q = Math.min(1, dt * 4); g.camX += (cx - g.camX) * q; g.camY += (cy - g.camY) * Math.min(1, dt * 6);
  }
  /* what is in the basket goes to the deck (and into the save) */
  function land(g, how) {
    if (g.landed) return 0; g.landed = true;
    var s = S(), c = C.get(s), lost = how === 'out' && !kids() ? Math.ceil(g.n / 2) : 0; g.basket.splice(g.basket.length - lost, lost);
    c.trip.oysters = c.trip.oysters.concat(g.basket); delete c.trip.hand; c.deepest = Math.max(c.deepest, Math.round(g.deep / D.metre)); OD.Game.stat('oysters', g.basket.length); if (OD.Save) OD.Save.request('coast');
    return lost;
  }
  function act(a, label, cls) { return OD.UI.btn('coast', '', cls || '', a, false, null, label); }
  function end(g, html, buttons) { g.over = true; PT.status(html); var kn = document.querySelector('#modal-box .pt-keys'); if (kn) kn.style.visibility = 'hidden'; var row = $('pt-btns'); if (row) row.innerHTML = ''; PT.draw(g);
    // the new buttons come a moment later: the finger or the key that ended the game must not press them
    setTimeout(function () { if (PT.game !== g || !row) return; row.innerHTML = buttons; var b = row.querySelector('.primary') || row.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 350);
  }
  window.addEventListener('keydown', function (e) { var g = PT.game; if (e.repeat && g && g.over && (g.id === 'dive' || g.id === 'deck') && OD.UI.modal === 'pt') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  function finish(g, how) {
    var lost = land(g, how), c = C.get(), n = g.basket.length; g.phase = 'up'; play(how ? 'ropeTug' : 'seaSplash');
    var txt = how ? (lost ? 'Out of breath! The crew pulled you up in time, but <b>' + lost + '</b> ' + (lost === 1 ? 'oyster' : 'oysters') + ' fell out of the basket.' : 'Out of breath! The crew pulled you up in time.') : (n ? 'Up in the sun again!' : 'Up in the sun again, with an empty basket.');
    txt += ' <b>' + n + '</b> ' + (n === 1 ? 'oyster' : 'oysters') + ' on deck from ' + Math.round(g.deep / D.metre) + ' metres.';
    end(g, txt, (c.trip.left ? act('dive', 'Dive again (' + c.trip.left + ' left)', 'primary') : '') + (c.trip.oysters.length ? act('deck', 'Open the oysters', c.trip.left ? '' : 'primary') : (c.trip.left ? '' : OD.UI.btn('close', 'ok', 'primary'))));
    if (!c.trip.left && !c.trip.oysters.length) c.trip = null;
  }
  OD.UI.keepOpen = function () { var g = PT.game; return !!g && OD.UI.modal === 'pt' && !g.over && (g.id === 'deck' || (g.id === 'dive' && g.phase !== 'ready')); };      // a tap beside the window does not end a dive (the X and Esc do)
  var close0 = OD.UI.close;                                                                         // leaving in the middle: the crew pulls you up with your basket
  OD.UI.close = function () { var g = PT.game; if (g && g.id === 'dive' && g.phase !== 'ready' && !g.landed) { land(g, g.out ? 'out' : ''); var c = C.get(); if (!c.trip.left && !c.trip.oysters.length) c.trip = null; } return close0.apply(this, arguments); };

  /* ---------------- drawing the dive ---------------- */
  function tuft(g, x, t, s) { for (var b = 0; b < 4; b++) { var h = (8 + hash(x, b, 1710) * 9) * s, bx = x + b * 1.5 - 2, y = bed(bx); for (var k = 0; k < h; k += 2) f(g, half(bx + Math.sin(t * 1.3 + x / 30 + k * 0.16) * k * 0.16), half(y - k - 1), 1, 2, k > h - 4 ? '#9fd06a' : (b % 2 ? '#3f8a4c' : '#2f7046')); } }
  function draw(x, g, t) {
    var vx = half(g.camX), vy = half(g.camY), W = g.vw, H = g.vh, i, k, X, Y;
    x.save(); x.translate(-vx, -vy);
    if (vy < 0) { f(x, vx, vy, W, -vy, '#bfeaf4'); f(x, vx, -14, W, 14, '#dff6f2'); oval(x, vx + W * 0.8, -30, 9, 9, '#fff6c8'); oval(x, vx + W * 0.8, -30, 6.5, 6.5, '#ffe27a'); }
    for (X = Math.floor(vx / 16) * 16; X < vx + W; X += 16) x.drawImage(waterPic, X, 0);
    // far reefs, moving slower than you
    for (X = 0; X < W; X += 2) { var wx = vx * 0.55 + X + 300, top = bed(clamp(vx + X, 0, WW)) - 36 - 22 * Math.sin(wx / 53) - 12 * Math.sin(wx / 19 + 1) - (hash(Math.floor(wx / 9), 1, 1711) > 0.6 ? 9 : 0); top = Math.max(top, 60); f(x, vx + X, half(top), 2, WH - top, 'rgba(10,52,88,0.34)'); }
    for (i = 0; i < 7; i++) {                                                                       // shafts of sunlight
      var sx = i * 150 + 30 + Math.sin(t * 0.3 + i) * 12, sw = 14 + (i % 3) * 9; if (sx > vx + W + 20 || sx + 150 < vx) continue;
      for (Y = Math.max(0, Math.floor(vy / 4) * 4); Y < Math.min(260, vy + H); Y += 4) { x.globalAlpha = 0.15 * (1 - Y / 260) * (0.75 + 0.25 * Math.sin(t * 0.8 + i * 2)); f(x, half(sx + Y * 0.4), Y, sw + Y * 0.06, 4, '#e8fff0'); }
    }
    x.globalAlpha = 1;
    for (i = 0; i < 5; i++) {                                                                       // schools of little fish
      var dir = i % 2 ? -1 : 1, cx = ((i * 230 + dir * t * (12 + i * 2)) % (WW + 120) + WW + 120) % (WW + 120) - 60, cy = bed(clamp(cx, 0, WW)) - 58 - (i % 3) * 18; if (cx < vx - 50 || cx > vx + W + 50) continue;
      for (k = 0; k < 9; k++) fish(x, cx + (hash(k, i, 1712) - 0.5) * 56 + Math.sin(t + k) * 3, cy + (hash(k, i, 1713) - 0.5) * 24 + Math.sin(t * 1.4 + k) * 2, i % 4, dir, t);
    }
    x.drawImage(bedPic, vx * 2, Math.max(0, vy) * 2, W * 2, H * 2, vx, Math.max(0, vy), W, H);
    x.globalAlpha = 0.5; for (X = Math.floor(vx / 5) * 5; X < vx + W; X += 5) if (X < 600 && Math.sin(X / 9 + t * 1.6) + Math.sin(X / 23 - t) > 0.9) f(x, X, half(bed(X)) + 0.5, 4, 0.5, '#ffffff'); x.globalAlpha = 1;
    for (i = 0; i < 70; i++) { X = Math.floor(hash(i, 1, 1714) * WW); if (X > vx - 10 && X < vx + W + 10 && hash(i, 2, 1714) > tierAt(X) * 0.34) tuft(x, X, t, 0.7 + hash(i, 3, 1714) * 0.5); }
    g.oysters.forEach(function (o) {
      if (o.gone || o.x < vx - 12 || o.x > vx + W + 12) return;
      if (o.old) { x.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3); oval(x, o.x, o.y - 2, 11, 7, '#ffe9a0'); x.globalAlpha = 1; }
      AC.oyster(x, o.x, o.y + 1 + (g.pry === o ? half(Math.sin(t * 40) * 0.5) : 0), o.old ? 1.35 : 1, o.old);
      if (hash(Math.floor(t * 1.5), o.x, 1715) > 0.8) { f(x, o.x - 2, o.y - 4, 0.5, 2.5, '#ffffff'); f(x, o.x - 3, o.y - 3, 2.5, 0.5, '#ffffff'); }
      if (o.p > 0) { var pw = 12, fr = o.p / (D.pry * (o.old ? 2.6 : 1)); f(x, o.x - pw / 2 - 0.5, o.y - 11.5, pw + 1, 3, OUT); f(x, o.x - pw / 2, o.y - 11, half(pw * Math.min(1, fr)), 2, '#ffe08a'); }
    });
    // the dhow on the water, its belly, the rope
    if (vy < 60) {
      if (vy < 0) AC.dhow(x, START - 72, -32, t);
      for (i = 0; i < 10; i++) f(x, START - 72 + i * 3, 6 + i, 128 - i * 8, 1, i % 4 === 3 ? '#1c140e' : '#3a2616'); f(x, START - 76, 0, 138, 6, '#4a3018');
      x.globalAlpha = 0.85; for (X = Math.floor(vx / 3) * 3; X < vx + W; X += 3) { var wv = half(Math.sin(X / 11 + t * 2) + Math.sin(X / 5 - t * 1.4) * 0.5); f(x, X, wv, 3, 1, '#ffffff'); f(x, X, wv + 1, 3, 1.5, '#c8fff0'); } x.globalAlpha = 1;
    }
    var rx = g.x + 3 * g.dir - START - 14, ry = g.y - (g.phase === 'swim' ? 2 : 12), steps = Math.max(4, Math.ceil(Math.max(Math.abs(rx) * 1.6, ry) * 2)), bow = g.phase === 'swim' ? 9 * Math.sin(t * 0.8) : 0; for (i = 0; i <= steps; i++) { k = i / steps; Y = half(k * ry); if (Y > vy && Y < vy + H) f(x, half(START + 14 + rx * Math.pow(k, 1.6) + Math.sin(k * Math.PI) * bow), Y, 0.5, 0.5, i % 8 < 5 ? '#f8e8bc' : '#b8925a'); }
    var F = g.friend; if (F.x > vx - 40 && F.x < vx + W + 40) { C.drawFriend(x, F.id, F.x, F.y, t, F.dir); if (F.met && t - F.heart < 2.5) for (i = 0; i < 3; i++) { var hy = F.y - 14 - (t - F.heart) * 9 - i * 4, hx = half(F.x - 6 + i * 6 + Math.sin(t * 4 + i) * 2); f(x, hx, half(hy), 1, 1, '#ff7a9a'); f(x, hx + 2, half(hy), 1, 1, '#ff7a9a'); f(x, hx, half(hy) + 1, 3, 1, '#ff7a9a'); f(x, hx + 1, half(hy) + 2, 1, 1, '#ff7a9a'); } }
    g.jelly.forEach(function (j) { if (j.cx > vx - 12 && j.cx < vx + W + 12) jelly(x, j.cx, j.cy, t + j.p); });
    if (!(g.hurt && Math.floor(t * 12) % 2)) diver(x, g, t);
    g.bub.forEach(function (b) { if (b.r < 1) f(x, half(b.x), half(b.y), 1, 1, 'rgba(230,255,255,0.8)'); else { oval(x, half(b.x), half(b.y), b.r, b.r, 'rgba(190,240,250,0.55)'); f(x, half(b.x) - b.r / 2, half(b.y) - b.r / 2, 0.5, 0.5, '#ffffff'); } });
    for (i = 0; i < 26; i++) { var mx = (hash(i, 5, 1716) * W + vx * 0.2 + t * 2) % W + vx, my = (hash(i, 6, 1716) * H + t * 3) % H + vy; if (my > 8) f(x, half(mx), half(my), 0.5, 0.5, 'rgba(220,255,250,0.5)'); }
    g.pop.forEach(function (p) { x.globalAlpha = Math.min(1, p.a * 2); label(x, p.s, clamp(p.x, vx + 40, vx + W - 40), p.y, p.c); x.globalAlpha = 1; });
    x.restore();
    // dark edges in the deep, red when the breath is short
    var low = g.phase === 'ready' ? 9 : g.breath - C.need(g.y), dk = clamp(g.y / 600, 0, 0.6), danger = low < 3 && !g.over;
    for (i = 0; i < 6; i++) { x.globalAlpha = danger ? 0.10 + 0.05 * Math.sin(t * 7) : dk * 0.22; var e = (6 - i) * 5, c = danger ? '#c8281e' : '#04142a'; f(x, 0, 0, e, H, c); f(x, W - e, 0, e, H, c); f(x, 0, 0, W, e * 0.6, c); f(x, 0, H - e * 0.6, W, e * 0.6, c); } x.globalAlpha = 1;
    hud(x, g, t, low);
  }
  function label(x, s, X, Y, c, size, al) { x.font = 'bold ' + (size || 8) + 'px "Trebuchet MS", sans-serif'; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.lineWidth = 2; x.lineJoin = 'round'; x.strokeStyle = OUT; x.strokeText(s, half(X), half(Y)); x.fillStyle = c; x.fillText(s, half(X), half(Y)); x.textAlign = 'left'; }
  function hud(x, g, t, low) {
    var W = g.vw, bw = 130, k = clamp(g.breath / g.max, 0, 1), i;
    f(x, 5, 5, bw + 4, 13, OUT); f(x, 6, 6, bw + 2, 11, '#e0c48a'); f(x, 7, 7, bw, 9, '#173a52'); f(x, 7, 7, half(bw * k), 9, low < 0 ? '#e0402e' : (low < 4 ? '#f09a3a' : '#4fc8e0')); f(x, 7, 7, half(bw * k), 2.5, low < 4 ? '#ffd0a0' : '#c0f4ff');
    if (g.phase === 'swim' || g.phase === 'sink') { var m = 7 + half(bw * clamp(C.need(g.y) / g.max, 0, 1)); f(x, m - 0.5, 4, 2, 15, OUT); f(x, m, 5, 1, 13, '#ffffff'); }      // the white line: go up before it
    label(x, 'Breath ' + Math.max(0, Math.ceil(g.breath)), bw + 3, 12, '#ffffff', 8, 'right');
    label(x, Math.max(0, Math.round((g.y + 7) / D.metre)) + ' m', W - 8, 12, '#ffffff', 11, 'right');
    f(x, 5, 21, g.cap * 11 + 2, 12, 'rgba(10,36,60,0.45)'); for (i = 0; i < g.cap; i++) { var ox = 11 + i * 11, oy = 29; if (i < g.n) AC.oyster(x, ox, oy, 0.9, g.basket[i] > 9); else { oval(x, ox, oy - 1, 4, 2.5, 'rgba(255,255,255,0.28)'); oval(x, ox, oy - 1, 3, 1.5, 'rgba(10,36,60,0.6)'); } }
    if (g.phase === 'ready') { f(x, 0, g.vh - 26, W, 18, 'rgba(10,30,50,0.66)'); label(x, 'Press any key or tap to sink with the stone', W / 2, g.vh - 17, '#ffe9a8', 9); }
    else if (g.first && g.phase === 'sink') label(x, '← shallow     deep →', W / 2, g.vh - 16, '#ffe9a8', 10);
    else if (g.phase === 'swim' && low < 4) label(x, 'HOLD THE ROPE!', W / 2, g.vh - 16, Math.floor(t * 4) % 2 ? '#ffffff' : '#ffb08a', 11);
    if (g.tug > 0 && g.phase === 'swim') { f(x, W / 2 - 20.5, g.vh - 8.5, 41, 4, OUT); f(x, W / 2 - 20, g.vh - 8, half(40 * Math.min(1, g.tug / 0.3)), 3, '#ffe08a'); }
  }

  /* ---------------- on deck: opening the oysters ---------------- */
  C.deck = function () {
    var s = S(), c = C.get(s); if (!c.trip || !c.trip.oysters.length) { C.after(); return null; }
    var g = { keys: { Space: 'act', Enter: 'act', NumpadEnter: 'act' }, phase: 'shut', pt: 0, vw: 320, vh: 180, found: [], opened: 0, total: c.trip.oysters.length, code: c.trip.oysters[0] };
    g.input = function (name, down) { if (!down || (g.t < 0.5 && !g.manual)) return; if (name === 'all') { while (c.trip && c.trip.oysters.length) crack(g, true); g.pearl = ''; return summary(g); } if (g.phase === 'shut') { g.phase = 'glow'; g.pt = 0; crack(g); } else if (g.phase === 'open' && g.pt > 0.25) next(g); };
    g.update = function (dt) { g.pt += dt; if (g.phase === 'glow' && g.pt > (g.pearl ? 0.75 : 0.4)) { g.phase = 'open'; g.pt = 0; reveal(g); } else if (g.phase === 'open' && g.pt > (!g.pearl ? 0.8 : (g.pearl === 'dana' ? 6 : 1.9))) next(g); };
    g.draw = function (x, t) { drawDeck(x, g, t); };
    PT.frame({ id: 'deck', title: 'On deck: open the oysters', game: g, status: g.total + (g.total === 1 ? ' oyster' : ' oysters') + ' to open. What is inside?', buttons: [{ name: 'act', label: 'Open', cls: 'primary' }, { name: 'all', label: 'Open all' }], keysNote: '<kbd>Space</kbd> or a tap on the picture opens the next one.' });
    view(g); return g;
  };
  /* the pearl belongs to you the moment the knife goes in: it is saved before you see it */
  function crack(g) { var s = S(), c = C.get(s); g.code = c.trip.oysters.shift(); g.pearl = C.open(g.code, s); g.isNew = C.lastNew; if (g.pearl) g.found.push(g.pearl); g.opened++; if (OD.Save) OD.Save.request('coast'); }
  function reveal(g) {
    var p = C.pearl(g.pearl); if (!p) { play('click'); return PT.status('Empty. The sea keeps its secret.'); }
    play(g.pearl === 'dana' ? 'pearlDana' : (p.price >= 20 ? 'pearlFine' : 'pearlSmall'));
    PT.status(g.pearl === 'dana' ? '<b>THE DANA!</b> The whole crew sings! (' + p.price + ' coins)' : '<b>' + p.name + '</b>' + (g.isNew ? ' — new in your pearl book!' : '') + ' (' + p.price + ' coins)');
  }
  function next(g) { var c = C.get(); g.pearl = ''; if (!c.trip || !c.trip.oysters.length) return summary(g); g.code = c.trip.oysters[0]; g.phase = 'shut'; g.pt = 0; PT.status(c.trip.oysters.length + ' left.'); }
  function summary(g) {
    g.phase = 'done'; var c = C.get(), sum = 0, count = {}; g.found.forEach(function (id) { sum += C.pearl(id).price; count[id] = (count[id] || 0) + 1; });
    var left = c.trip ? c.trip.left : 0, sameDay = c.trip && c.trip.day === S().day; if (!left || !sameDay) { c.trip = null; left = 0; } else if (C.rough(S())) left = 0;
    var txt = D.pearls.filter(function (p) { return count[p.id]; }).map(function (p) { return count[p.id] + ' × ' + p.name; }).join(', ');
    end(g, txt ? '<b>' + txt + '.</b> Worth ' + sum + ' coins to Bu Saif, under the red awning.' : (left ? 'No pearls this time. Try the deeper beds!' : 'No pearls this time. Tomorrow the sea gives again.'), (left ? act('dive', 'Dive again (' + left + ' left)', 'primary') : '') + act('book', 'Pearl book') + OD.UI.btn('close', 'ok', left ? '' : 'primary'));
    if (OD.Save) OD.Save.request('coast');
  }
  C.after = function () { var c = C.get(); if (c.trip && !c.trip.left) c.trip = null; OD.UI.close(); };
  function shell(g, x, y, gap, old) {                                                               // a big oyster, open by gap (0..1)
    var c = old ? ['#2e2c38', '#5c5666', '#8a8292', '#c8bcc8'] : ['#3c302c', '#75614f', '#a08a74', '#dcc6a6'], w = old ? 50 : 44, up = half(gap * 24), i, k;
    function lid(flip) {                                                                            // growth rings and rays, like a real shell
      var s = Art.sprite('shell' + (flip ? 'T' : 'B') + (old ? 1 : 0), w * 2 + 2, 24, function (p) {
        for (i = -w; i < w; i += 0.5) { k = Math.sqrt(1 - i * i / (w * w)); var h = half(k * (flip ? 20 : 14) + (hash(Math.floor(i / 3), old ? 2 : 1, 1720) - 0.5) * 2); if (h < 1) continue;
          for (var r = 0; r < h; r += 0.5) { var d = Math.sqrt(i * i / (w * w) + r * r / 400) * 5 + Math.sin(i / 5) * 0.12, in1 = d % 1, ray = Math.sin(Math.atan2(r + 3, i) * 22); p.fillStyle = r >= h - 1 ? c[0] : (in1 < 0.14 ? c[0] : (in1 < 0.3 ? c[3] : (ray > 0.2 ? c[1] : c[2]))); p.fillRect(i + w + 1, flip ? 23 - r : r + 0.5, 0.5, 0.5); }
          f(p, i + w + 1, flip ? 23.5 : 0, 0.5, 0.5, c[0]); }
      });
      Art.put(g, s, x - w - 1, flip ? y - up - 24 : y);
    }
    if (gap > 0.05) { oval(g, x, y - up * 0.5, w - 2, 5 + up * 0.5, '#2a1c20'); oval(g, x, y - up * 0.28, w - 5, 4 + up * 0.28, '#d8c8d0'); oval(g, x, y - up * 0.18, w - 8, 3 + up * 0.2, '#f6ecee'); oval(g, x - 10, y - up * 0.26, 15, 1 + up * 0.08, '#cfeae6'); oval(g, x + 13, y - 1, 13, 1 + up * 0.06, '#f2cfdc'); }
    lid(true); lid(false); if (old) [[-22, -9], [12, -14], [28, -6]].forEach(function (p) { oval(g, x + p[0], y - up + p[1], 3, 1.5, '#6a9a52'); });
  }
  function drawDeck(x, g, t) {
    var W = g.vw, H = g.vh, hy = half(H * 0.36), sway = half(Math.sin(t * 0.9) * 1.5), i, X;
    for (i = 0; i < hy; i += 4) f(x, 0, i, W, 4, PT.D.mix('#8fd4ec', '#fdeccb', i / hy)); oval(x, W * 0.82, 20, 9, 9, '#fff0b8'); oval(x, W * 0.82, 20, 6.5, 6.5, '#ffd86a');
    f(x, 0, hy + sway, W, 30, '#2a8fb0'); f(x, 0, hy + sway, W, 1, '#d8f8f4'); for (i = 0; i < 30; i++) f(x, half((hash(i, 1, 1721) * W + t * 5) % W), hy + sway + 2 + half(hash(i, 2, 1721) * 20), 5, 0.5, i % 2 ? '#8ae0e4' : '#1c6f98');
    AC.gull(x, W * 0.3 + Math.sin(t * 0.3) * 60, 22 + Math.sin(t * 0.8) * 6, t, true, Math.cos(t * 0.3) > 0 ? 1 : -1);
    var rail = hy + 18; f(x, 0, rail, W, H, '#b98a52'); for (i = 0; i < 12; i++) { var py = rail + 8 + i * 11; f(x, 0, py, W, 0.5, '#7a5228'); f(x, 0, py + 0.5, W, 0.5, '#d8ac70'); for (X = (i % 2) * 40; X < W; X += 80) f(x, X, py, 1, 11, '#8e6034'); }
    f(x, 0, rail - 2, W, 10, '#3b2418'); f(x, 0, rail - 1, W, 8, '#8e6034'); f(x, 0, rail - 1, W, 2, '#cfa066'); for (X = 0; X < W; X += 12) { f(x, X, rail + 3, 6, 3, '#2a8c8a'); f(x, X + 6, rail + 3, 6, 3, '#f3e6c8'); }
    var cx = W / 2, cy = half(H * 0.68), p = g.pearl && C.pearl(g.pearl), gap = g.phase === 'glow' ? Math.min(0.12, g.pt * 0.2) : (g.phase === 'open' ? Math.min(1, g.pt * 6) : 0), shake = g.phase === 'glow' ? half(Math.sin(t * 50) * 1) : 0;
    for (i = -70; i < 70; i++) { var ch = Math.floor((i + 70) / 10) % 4; f(x, cx + i, cy + 10, 1, 18, ['#b8322a', '#f3e6c8', '#b8322a', '#2a1a14'][ch]); } f(x, cx - 70, cy + 9, 140, 1, '#7e1f1a'); f(x, cx - 70, cy + 28, 140, 1, '#7e1f1a'); for (i = -70; i < 70; i += 4) f(x, cx + i, cy + 29, 1, 3, '#f3e6c8');      // the Sadu mat
    [[-1, 'crewA', 'right'], [1, 'bukhalid', 'left'], [-1.42, 'crewB', 'right']].forEach(function (q, n) { x.save(); x.translate(half(cx + q[0] * 94), cy + 16 - n * 4 - (p && p.price >= 35 && g.phase === 'open' ? Math.abs(half(Math.sin(t * 7 + n) * 3)) : 0)); x.scale(2, 2); Art.human(x, 0, 0, q[1], q[2], -1, null, t + n); x.restore(); });
    { f(x, cx + 112, rail + 8, 18, 24, '#3b2418'); f(x, cx + 113, rail + 9, 16, 22, '#b8744a'); f(x, cx + 113, rail + 9, 5, 22, '#dda074'); f(x, cx + 115, rail + 5, 12, 4, '#8e4a22'); }
    if (g.phase === 'done') { treasure(x, g, cx, cy, t); return; }
    if (p && g.phase === 'open' && p.price >= 20) for (i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 + t * 0.4, R = (p.id === 'dana' ? 80 : 46) * Math.min(1, g.pt * 3); for (var q = 14; q < R; q += 3) { x.globalAlpha = 0.5 * (1 - q / R); f(x, half(cx + Math.cos(a) * q), half(cy - 12 + Math.sin(a) * q * 0.8), 3, 3, p.glow); } } x.globalAlpha = 1;
    shell(x, cx + shake, cy + 6, gap, g.code > 9);
    if (p && g.phase === 'glow') { x.globalAlpha = Math.min(0.9, g.pt * 1.3); oval(x, cx, cy + 5, 36, 2, p.glow); x.globalAlpha = 0.25; oval(x, cx, cy + 4, 56, 18, p.glow); x.globalAlpha = 1; }
    if (p && g.phase === 'open') {
      var pr = p.size * 2.2, pyy = half(cy + 1 - Math.min(1, g.pt * 4) * 4 + Math.sin(t * 3) * 0.5); oval(x, cx, cy + 4, pr, 1.5, 'rgba(90,50,60,0.4)'); AC.pearl(x, cx, pyy, half(pr), p.c);
      if (Math.floor(t * 5) % 2) { f(x, cx - pr, pyy - pr, 0.5, 5, '#ffffff'); f(x, cx - pr - 2, pyy - pr + 2, 4.5, 0.5, '#ffffff'); }
      label(x, p.name + (g.isNew ? '  NEW!' : ''), cx, cy - 46, p.id === 'dana' ? '#ffe27a' : '#ffffff', p.id === 'dana' ? 15 : 11);
      if (p.id === 'dana') for (i = 0; i < 40; i++) { var fy = (hash(i, 3, 1722) * H + g.pt * (30 + hash(i, 4, 1722) * 40)) % H; f(x, half(hash(i, 5, 1722) * W + Math.sin(t * 2 + i) * 4), half(fy), 1.5, 1.5, ['#ffe27a', '#ffffff', '#f6b2c4'][i % 3]); }
    } else if (!p && g.phase === 'open' && g.pt > 0.1) label(x, 'Empty', cx, cy - 44, '#f3e6c8', 10);
    else if (g.phase === 'shut') label(x, g.code > 9 ? 'An old oyster...' : 'Tap to open', cx, cy - 28, '#ffffff', 10);
    // what is left, and what you have
    var c = C.get(), n = c.trip ? c.trip.oysters.length - (g.phase === 'shut' ? 1 : 0) : 0; for (i = 0; i < Math.min(n, 15); i++) AC.oyster(x, 12 + (i % 5) * 9, H - 6 - Math.floor(i / 5) * 6, 0.9); if (n) label(x, n + ' left', 30, H - 12 - Math.ceil(Math.min(n, 15) / 5) * 6, '#ffffff', 8);
    var shown = g.phase === 'glow' ? g.found.slice(0, g.pearl ? -1 : undefined) : g.found; shown.slice(-18).forEach(function (id, j) { AC.pearl(x, W - 12 - (j % 6) * 8, H - 8 - Math.floor(j / 6) * 8, half(1.2 + C.pearl(id).size * 0.6), C.pearl(id).c); });
  }
  function treasure(x, g, cx, cy, t) {                                                              // the day's pearls together on the mat
    var n = g.found.length; if (!n) { shell(x, cx, cy + 6, 1, false); return; }
    oval(x, cx, cy + 14, 52, 10, '#3b2418'); oval(x, cx, cy + 13, 50, 9, '#b8862e'); oval(x, cx, cy + 12, 46, 7, '#3a2a5a');
    g.found.slice().sort(function (a, b) { return C.pearl(a).price - C.pearl(b).price; }).slice(-30).forEach(function (id, i) { var p = C.pearl(id), a = i * 2.4, r = Math.sqrt(i / Math.max(1, Math.min(30, n))) * 38; AC.pearl(x, half(cx + Math.cos(a) * r), half(cy + 10 + Math.sin(a) * r * 0.15 - p.size), half(p.size * 1.3), p.c); if (hash(Math.floor(t * 2), i, 1723) > 0.85) { f(x, half(cx + Math.cos(a) * r) - 2, half(cy + 6 + Math.sin(a) * r * 0.15), 4, 0.5, '#ffffff'); f(x, half(cx + Math.cos(a) * r), half(cy + 4 + Math.sin(a) * r * 0.15), 0.5, 4, '#ffffff'); } });
  }

  /* ---------------- the buttons of the coast windows, and the news ---------------- */
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) { if (a === 'coast') return C.click(arg); return extra0 ? extra0(a, arg) : false; };
  var update0 = OD.Game.update;
  OD.Game.update = function (dt) { update0.apply(this, arguments); C.tick(dt); };
})(window.OD);
