/* Oasis Days — v5.5 "Make It Yours": the pictures of the garden things (our own art; outline #3b2418, never black).
 *   OD.ArtDecor[id](ctx, X, Y, t, near)   X, Y = the corner of the tile; near(dx, dy) = is a fence or gate next to it? */
(function (OD) {
  'use strict';
  var A = OD.ArtDecor = {}, O = '#3b2418', hash = OD.Art.hash;
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function E(g, x, y, rx, ry, c) { g.fillStyle = c; for (var j = -ry; j < ry; j += 0.5) { var k = 1 - Math.pow((j + 0.25) / ry, 2); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k) * 2) / 2; g.fillRect(x - w, y + j, w * 2, 0.5); } }
  function EO(g, x, y, rx, ry, c) { E(g, x, y, rx + 0.75, ry + 0.75, O); E(g, x, y, rx, ry, c); }
  function shade(g, X, Y, w) { E(g, X + 8, Y + 14.5, w, 1.5, 'rgba(59,36,24,0.25)'); }
  function flower(g, x, y, c, s) { E(g, x, y, s || 1.6, s || 1.6, O); E(g, x, y, (s || 1.6) - 0.5, (s || 1.6) - 0.5, c); R(g, x - 0.5, y - 0.5, 1, 1, '#ffe08a'); }
  A.path = function (g, X, Y) {
    [[4.5, 4.5, 3.4, 2.6], [11.5, 5.5, 3, 2.4], [5.5, 11.5, 3, 2.3], [12, 12, 2.8, 2.2]].forEach(function (p, i) { E(g, X + p[0], Y + p[1] + 0.5, p[2] + 0.5, p[3] + 0.5, 'rgba(59,36,24,0.45)'); E(g, X + p[0], Y + p[1], p[2], p[3], i % 2 ? '#cbbba0' : '#bfae94'); E(g, X + p[0] - 0.7, Y + p[1] - 0.7, p[2] * 0.55, p[3] * 0.45, '#e6dac2'); });
  };
  function picket(g, x, y) { R(g, x - 0.5, y - 0.5, 4, 13, O); R(g, x + 0.5, y - 1.5, 2, 1.5, O); R(g, x, y, 3, 12, '#fbf6ea'); R(g, x + 1, y - 1, 1, 1, '#fbf6ea'); R(g, x + 2.5, y, 0.5, 12, '#d4c6ae'); }
  A.fence = function (g, X, Y, t, near) {
    var l = near(-1, 0), r = near(1, 0), u = near(0, -1), d = near(0, 1), side = l || r || !(u || d);
    if (u) { R(g, X + 6, Y - 3, 4, 8, O); R(g, X + 6.5, Y - 3, 1, 8, '#fbf6ea'); R(g, X + 8.5, Y - 3, 1, 8, '#d4c6ae'); }
    if (side) { var a = l ? 0 : 2, b = r ? 16 : 14; [5.5, 10].forEach(function (y) { R(g, X + a, Y + y - 0.5, b - a, 3, O); R(g, X + a, Y + y, b - a, 2, '#efe6d2'); }); if (l || !(r)) picket(g, X + 1.5, Y + 2.5); if (r || !(l)) picket(g, X + 11.5, Y + 2.5); }
    if (d) { R(g, X + 6, Y + 11, 4, 5, O); R(g, X + 6.5, Y + 11, 1, 5, '#fbf6ea'); R(g, X + 8.5, Y + 11, 1, 5, '#d4c6ae'); }
    picket(g, X + 6.5, Y + 2.5);
  };
  A.gate = function (g, X, Y) {
    [0.5, 12.5].forEach(function (x) { R(g, X + x - 0.5, Y - 1.5, 4, 17, O); R(g, X + x, Y - 1, 3, 16, '#c8945a'); R(g, X + x + 0.5, Y - 1, 0.5, 16, '#e8b87a'); EO(g, X + x + 1.5, Y - 2.5, 1.5, 1.5, '#fbf6ea'); });
    R(g, X + 3, Y + 3, 3, 10, O); R(g, X + 3.5, Y + 3.5, 2, 9, '#fbf6ea');           // the little door stands open
  };
  A.pot = function (g, X, Y) {
    shade(g, X, Y, 6); R(g, X + 3.5, Y + 7.5, 9, 7, O); R(g, X + 4, Y + 8, 8, 6, '#c8644a'); R(g, X + 4, Y + 8, 2, 6, '#e08a6a'); R(g, X + 2.5, Y + 6, 11, 3, O); R(g, X + 3, Y + 6.5, 10, 2, '#d87a5a');
    EO(g, X + 8, Y + 4, 5, 2.8, '#4f9a3f'); E(g, X + 6.5, Y + 3, 2, 1, '#7cc05a'); flower(g, X + 4.5, Y + 2.5, '#e86f8a', 2); flower(g, X + 8.5, Y + 1, '#fff6e0', 2); flower(g, X + 11.8, Y + 3.2, '#f2b62a', 2);
  };
  A.sun = function (g, X, Y, t) {
    shade(g, X, Y, 7);
    [[3.5, -3], [8, -7], [12.5, -2]].forEach(function (p, i) {
      var s = Math.sin(t * 1.5 + i * 2 + X) * 0.5, x = X + p[0], y = Y + p[1]; R(g, x - 1, y, 2, Y + 14 - y, O); R(g, x - 0.5, y, 1, Y + 14 - y, '#5fae45'); EO(g, x + (i % 2 ? -2 : 2), y + 9, 1.8, 1.2, '#7cc05a');
      EO(g, x + s, y, 3.4, 3.4, '#f2b62a'); E(g, x + s, y, 2.8, 2.8, '#ffd84a'); E(g, x + s, y, 1.7, 1.7, '#7a4a28');
    });
  };
  A.roses = function (g, X, Y) {
    shade(g, X, Y, 7); EO(g, X + 8, Y + 8, 7, 6, '#3f7f38'); E(g, X + 6, Y + 5.5, 4, 2.5, '#63a845'); E(g, X + 11, Y + 10, 2.5, 1.6, '#4f9a3f');
    [[4, 6], [8.5, 4], [12, 7], [6.5, 10], [10.5, 11.5]].forEach(function (p) { EO(g, X + p[0], Y + p[1], 1.5, 1.4, '#e0506a'); R(g, X + p[0] - 0.5, Y + p[1] - 0.5, 1, 0.5, '#ffb0c0'); });
  };
  A.lantern = function (g, X, Y, t) {
    shade(g, X, Y, 5); R(g, X + 6.5, Y - 4, 3, 18, O); R(g, X + 7, Y - 4, 1, 18, '#a8743f'); R(g, X + 8, Y - 4, 1, 18, '#7a5230'); R(g, X + 4.5, Y + 12.5, 7, 2.5, O); R(g, X + 5, Y + 13, 6, 1.5, '#8a7a6a');
    R(g, X + 4, Y - 11, 8, 8, O); R(g, X + 5, Y - 10, 6, 6, '#ffd25a'); R(g, X + 6 + Math.sin(t * 5) * 0.3, Y - 9, 3, 4, '#fff6c0'); R(g, X + 7.75, Y - 10, 0.5, 6, O); R(g, X + 3, Y - 13, 10, 2.5, O); R(g, X + 4, Y - 12.5, 8, 1.5, '#c8584a'); R(g, X + 7, Y - 15, 2, 2, O);
  };
  A.bench = function (g, X, Y) {
    shade(g, X, Y, 8); [1.5, 12].forEach(function (x) { R(g, X + x, Y + 2, 3, 13, O); R(g, X + x + 0.5, Y + 2.5, 1.5, 12, '#8a5a32'); });
    [1.5, 4.5].forEach(function (y) { R(g, X, Y + y, 16, 3, O); R(g, X + 0.5, Y + y + 0.5, 15, 2, '#c8945a'); R(g, X + 0.5, Y + y + 0.5, 15, 0.5, '#e8b87a'); }); R(g, X - 0.5, Y + 8.5, 17, 4, O); R(g, X, Y + 9, 16, 3, '#d8a468'); R(g, X, Y + 9, 16, 0.5, '#f4d2a6');
  };
  A.table = function (g, X, Y, t) {
    shade(g, X, Y, 7); R(g, X + 6.5, Y + 6, 3, 8, O); R(g, X + 7, Y + 6, 2, 8, '#8a5a32'); R(g, X + 4, Y + 13, 8, 2, O); EO(g, X + 8, Y + 5, 7.2, 3.4, '#c8584a'); E(g, X + 8, Y + 4.6, 6, 2.4, '#fff0dc');
    EO(g, X + 6, Y + 1.5, 2.4, 2.2, '#4fa9ae'); R(g, X + 8.5, Y + 0.5, 2, 1, O); R(g, X + 5.5, Y - 2, 1, 1.5, O); EO(g, X + 11.5, Y + 3.8, 1.3, 1, '#ffffff'); var k = (t * 0.5) % 1; g.globalAlpha = 0.6 * (1 - k); R(g, X + 11 + Math.sin(t * 3) * 0.5, Y + 1 - k * 5, 1, 2, '#ffffff'); g.globalAlpha = 1;
  };
  A.pinwheel = function (g, X, Y, t) {
    shade(g, X, Y, 4); R(g, X + 7, Y - 3, 2, 18, O); R(g, X + 7.5, Y - 3, 1, 17.5, '#fbf6ea'); var a = t * 2.4 + X, c = ['#e0506a', '#f2b62a', '#4fa9ae', '#7cc05a'];
    for (var i = 0; i < 4; i++) for (var r = 1; r < 7; r += 0.5) { var q = a + i * Math.PI / 2 + r * 0.09; EO(g, X + 8 + Math.cos(q) * r, Y - 4 + Math.sin(q) * r, r < 5 ? 1.4 : 0.9, r < 5 ? 1.4 : 0.9, O); }
    for (i = 0; i < 4; i++) for (r = 1; r < 7; r += 0.5) { q = a + i * Math.PI / 2 + r * 0.09; E(g, X + 8 + Math.cos(q) * r, Y - 4 + Math.sin(q) * r, r < 5 ? 1.4 : 0.9, r < 5 ? 1.4 : 0.9, c[i]); }
    EO(g, X + 8, Y - 4, 1, 1, '#fff6e0');
  };
  A.flags = function (g, X, Y, t) {
    shade(g, X, Y, 4); R(g, X + 3, Y - 14, 2.5, 29, O); R(g, X + 3.5, Y - 14, 1, 28.5, '#c8945a'); EO(g, X + 4.2, Y - 15, 1.4, 1.4, '#f2b62a');
    [['#e0506a', -13], ['#f2b62a', -7], ['#4fa9ae', -1]].forEach(function (f, j) { for (var i = 0; i < 9; i++) { var y = Y + f[1] + Math.sin(t * 4 - i * 0.6 + j) * 0.7 * i / 6, h = 5 - i * 0.5; R(g, X + 5.5 + i, y - 0.5 + i * 0.25, 1, h + 1, O); R(g, X + 5.5 + i, y + i * 0.25, 1, h, f[0]); } });
  };
  A.arch = function (g, X, Y) {
    [0, 13].forEach(function (x) { R(g, X + x, Y - 10, 3, 25, O); R(g, X + x + 0.5, Y - 10, 2, 24.5, '#fbf6ea'); });
    for (var i = 0; i <= 14; i++) { var a = Math.PI * i / 14; EO(g, X + 8 - Math.cos(a) * 7, Y - 10 - Math.sin(a) * 6.5, 2.2, 1.8, i % 2 ? '#4f9a3f' : '#63a845'); }
    for (i = 0; i < 6; i++) { EO(g, X + (i % 2 ? 1.5 : 14.5), Y - 6 + i * 3, 1.8, 1.4, '#4f9a3f'); }
    for (i = 0; i <= 6; i++) { a = Math.PI * i / 6; flower(g, X + 8 - Math.cos(a) * 7, Y - 10.5 - Math.sin(a) * 6.5, ['#e86f8a', '#fff6e0', '#f2b62a'][i % 3], 1.8); }
  };
  A.birdbath = function (g, X, Y, t) {
    shade(g, X, Y, 6); R(g, X + 4, Y + 12, 8, 3, O); R(g, X + 4.5, Y + 12.5, 7, 2, '#c8bda8'); R(g, X + 6, Y + 5, 4, 8, O); R(g, X + 6.5, Y + 5, 3, 7.5, '#d8cebc'); EO(g, X + 8, Y + 4, 7, 2.8, '#c8bda8'); E(g, X + 8, Y + 3.4, 5.6, 1.7, '#4fa9ae'); E(g, X + 7, Y + 3, 2.5, 0.6, '#c8f0ec');
    var up = Math.sin(t * 1.1 + X) > 0.4 ? 1 : 0; EO(g, X + 12, Y - 0.5, 2, 1.6, '#e8a04a'); EO(g, X + 13.4, Y - 2 + up, 1.2, 1.1, '#e8a04a'); R(g, X + 14.4, Y - 2 + up, 1.2, 0.8, O);
  };
  A.statue = function (g, X, Y) {
    shade(g, X, Y, 8); R(g, X + 0.5, Y + 10.5, 15, 4.5, O); R(g, X + 1, Y + 11, 14, 3.5, '#b8a88e'); R(g, X + 1, Y + 11, 14, 1, '#dccfb8');
    [3.5, 5.5, 9, 11].forEach(function (x) { R(g, X + x - 0.5, Y + 4, 2, 7, O); R(g, X + x, Y + 4, 1, 6.8, '#b0a48e'); });
    EO(g, X + 7.5, Y + 3, 4.8, 2.4, '#cfc4ae'); EO(g, X + 7.5, Y, 2.2, 2, '#cfc4ae'); E(g, X + 7.5, Y + 1.2, 2.6, 1.6, '#cfc4ae'); R(g, X + 11.5, Y - 4.5, 2.6, 8, O); R(g, X + 12, Y - 4, 1.5, 7, '#cfc4ae'); EO(g, X + 13.6, Y - 5, 2, 1.3, '#dccfb8'); R(g, X + 13.5, Y - 5.5, 0.8, 0.8, O);
  };
})(window.OD);
