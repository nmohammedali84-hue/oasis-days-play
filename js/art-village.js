/* Oasis Days — v1.4 "Living World" art (original, drawn in code): the new villagers' looks,
 * children, chickens, cats, Moza's goat, Khalid's falcon, meals, the majlis, Umm Khalid's
 * fish mat, the travelling merchant's cart and the race board. */
(function (OD) {
  'use strict';
  var Art = OD.Art, f = Art.f, q = Art.q;
  function sh(ctx, x, y, rx, ry) { ctx.fillStyle = 'rgba(70,40,20,0.25)'; ctx.beginPath(); ctx.ellipse(x + 0.4, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  /* ---------- looks of the new people (see LOOKS in art-people.js for the keys) ---------- */
  var L = Art.LOOKS;
  L.juma = { robe: '#e7dcc3', robeS: '#c9bd9f', robeD: '#a89c7c', head: 'ghutra', cloth: '#efe9dc', clothS: '#cfc8b6', agal: '#2a2622', skin: '#b47a4c', skinS: '#8a5a32', beard: 'full', beardC: '#3a2a1e', sandal: '#6a3e20' };
  L.moza = { robe: '#5a3a5e', robeS: '#452a48', robeD: '#321e35', trim: '#d9a441', head: 'shayla', cloth: '#2e2a36', clothS: '#1e1b24', skin: '#c08458', skinS: '#98633c', sandal: '#6a3e20' };
  L.ummkhalid = { robe: '#2c2c38', robeS: '#1f1f29', robeD: '#16161d', trim: '#2a8c8a', head: 'shayla', cloth: '#232030', clothS: '#15121c', skin: '#b98058', skinS: '#8e5c38', sandal: '#5a3a1e' };
  L.khalid = { small: true, robe: '#f6f3ea', robeS: '#dbd6c8', robeD: '#bdb6a4', head: 'cap', cloth: '#f8f6ef', clothS: '#d6d0c0', skin: '#c68a5a', skinS: '#9e6840', beardC: '#2a1c12', sandal: '#7a4a26' };
  L.merchant = { robe: '#7a4a8a', robeS: '#5e3670', robeD: '#46285a', vest: '#d9a441', head: 'turban', cloth: '#d9a441', clothS: '#b8862e', skin: '#a8703f', skinS: '#80522a', beard: 'full', beardC: '#2a1c12', sandal: '#4a2e18' };
  L.storyteller = { robe: '#3a2e2a', robeS: '#2a201c', robeD: '#1e1612', trim: '#b8322a', head: 'shayla', cloth: '#e8e0d0', clothS: '#c8c0b0', skin: '#a87450', skinS: '#7e5232', sandal: '#4a2e18', stick: true };
  L.kid1 = { small: true, robe: '#e8b84a', robeS: '#c89a32', robeD: '#a87e22', head: 'cap', cloth: '#f8f6ef', clothS: '#d6d0c0', skin: '#c68a5a', skinS: '#9e6840', beardC: '#2a1c12', sandal: '#7a4a26' };
  L.kid2 = { small: true, robe: '#e86f8a', robeS: '#c4506c', robeD: '#a03a56', trim: '#ffffff', head: 'shayla', cloth: '#f2e15c', clothS: '#d0bf3a', skin: '#c08458', skinS: '#98633c', sandal: '#7a4a26' };
  var BG = Art.PORTRAIT_BG;
  BG.juma = ['#e6e2b8', '#c8c08a']; BG.moza = ['#e8d4e8', '#c8a8cc']; BG.ummkhalid = ['#cfe6ee', '#9cc8d8']; BG.khalid = ['#f6e2b0', '#e0c07a'];
  BG.merchant = ['#ead8f2', '#c8a8dc']; BG.storyteller = ['#f2dcc8', '#d8b494'];

  /* ---------- animals ---------- */
  Art.chicken = function (ctx, x, y, dir, t, moving) {
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    var d = dir < 0 ? -1 : 1, peck = !moving && Math.sin(t * 6 + x) > 0.6 ? 1 : 0, step = moving && Math.floor(t * 10) % 2;
    sh(ctx, x, y, 2.2, 0.7);
    f(ctx, x - 0.5 + (step ? 0.5 : 0), y - 1, 0.5, 1, '#d89a3a'); f(ctx, x + 0.5 - (step ? 0.5 : 0), y - 1, 0.5, 1, '#d89a3a');
    f(ctx, x - 2, y - 3.5, 3.5, 2.5, '#f4efe4'); f(ctx, x - 2, y - 3.5, 3.5, 0.5, '#ffffff'); f(ctx, x - 2 - d * 0.5, y - 4, 1, 1.5, '#e8e0d0');
    f(ctx, x - 1, y - 2.5, 2, 1, '#d8d0c0');
    var hx = x + d * 1.5, hy = y - 5 + peck * 1.5;
    f(ctx, hx - 0.5, hy, 1.5, 1.5, '#f4efe4'); q(ctx, hx, hy - 0.5, '#d83a2a'); q(ctx, hx + 0.5, hy - 0.5, '#d83a2a');
    q(ctx, hx + d * 1, hy + 0.5, '#e8a040'); q(ctx, hx + (d > 0 ? 0.5 : -0.5), hy + 0.5, '#1e140c'); q(ctx, hx, hy + 1.5, '#d83a2a');
  };
  Art.cat = function (ctx, x, y, dir, t, moving) {
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    var d = dir < 0 ? -1 : 1, step = moving ? Math.floor(t * 8) % 2 : 0, c = '#c8a070', cd = '#9a7448';
    sh(ctx, x, y, 3, 0.8);
    f(ctx, x - 2.5, y - 1.5, 0.5, 1.5, cd); f(ctx, x - 1.5 + step * 0.5, y - 1.5, 0.5, 1.5, cd); f(ctx, x + 1, y - 1.5, 0.5, 1.5, cd); f(ctx, x + 2 - step * 0.5, y - 1.5, 0.5, 1.5, cd);
    f(ctx, x - 3, y - 3.5, 6, 2.5, c); f(ctx, x - 3, y - 3.5, 6, 0.5, '#e0bc8c');
    for (var i = 0; i < 3; i++) f(ctx, x - 2 + i * 1.5, y - 3.5, 0.5, 2, cd);
    var tw = Math.sin(t * 3 + x) > 0 ? 0.5 : 0;
    f(ctx, x - d * 3.5, y - 4.5 - tw, 0.5, 2, c); f(ctx, x - d * 4, y - 5 - tw, 0.5, 1, c);
    var hx = x + d * 2.8;
    f(ctx, hx - 1, y - 5, 2.5, 2, c); q(ctx, hx - 1, y - 5.5, c); q(ctx, hx + 1, y - 5.5, c);
    q(ctx, hx - 0.5 + (d > 0 ? 1 : 0), y - 4.5, '#2a3a1e'); q(ctx, hx + (d > 0 ? 1.5 : -1), y - 4, '#e89a8a');
  };
  Art.goat = function (ctx, x, y, t) {
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    var bob = Math.sin(t * 2) > 0.7 ? -0.5 : 0;
    sh(ctx, x, y, 4.5, 1);
    [-3, -1.5, 1.5, 3].forEach(function (lx) { f(ctx, x + lx, y - 2.5, 0.5, 2.5, '#5a3a20'); });
    f(ctx, x - 4, y - 6, 8, 4, '#8a5a32'); f(ctx, x - 4, y - 6, 8, 1, '#a87444'); f(ctx, x - 1, y - 5, 3, 2.5, '#f0e8d8');
    f(ctx, x + 3.5, y - 8 + bob, 2.5, 3, '#8a5a32'); f(ctx, x + 4, y - 9.5 + bob, 0.5, 1.5, '#d8d0c0'); f(ctx, x + 5, y - 9.5 + bob, 0.5, 1.5, '#d8d0c0');
    q(ctx, x + 5, y - 7 + bob, '#1e140c'); f(ctx, x + 4.5, y - 5 + bob, 1, 1, '#f0e8d8');
    f(ctx, x - 4.5, y - 6.5, 1, 1, '#a87444');
    if (Math.sin(t * 1.3) > 0.9) { ctx.fillStyle = '#fff'; ctx.font = 'bold 4px sans-serif'; ctx.fillText('meh', x + 5, y - 11); }
  };
  /* Khalid's falcon: perched on his arm, or circling above him */
  Art.falcon = function (ctx, x, y, t, perched) {
    if (perched && Math.sin(t * 0.5) < 0.6) {
      x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
      f(ctx, x - 1, y - 2, 2.5, 3, '#7a5a3a'); f(ctx, x - 0.5, y - 1, 1.5, 1.5, '#e8dcc0'); q(ctx, x, y - 0.5, '#7a5a3a');
      f(ctx, x - 0.5, y - 3.5, 2, 1.5, '#5a4028'); q(ctx, x + 1, y - 3, '#f2c04a'); q(ctx, x + 1.5, y - 2.5, '#3a3a3a');
      f(ctx, x - 1.5, y + 1, 1, 1.5, '#5a4028');
      return;
    }
    var a = t * 1.6, cx = x + Math.cos(a) * 10, cy = y - 10 + Math.sin(a) * 4, up = Math.sin(t * 14) > 0;
    cx = Math.round(cx * 2) / 2; cy = Math.round(cy * 2) / 2;
    f(ctx, cx - 0.5, cy - 0.5, 1.5, 1, '#6a4a2e');
    if (up) { f(ctx, cx - 2.5, cy - 1.5, 2, 0.5, '#5a4028'); f(ctx, cx + 1, cy - 1.5, 2, 0.5, '#5a4028'); }
    else { f(ctx, cx - 2.5, cy + 0.5, 2, 0.5, '#5a4028'); f(ctx, cx + 1, cy + 0.5, 2, 0.5, '#5a4028'); }
  };
  /* a little meal: a plate and a steaming cup */
  Art.meal = function (ctx, x, y, t) {
    f(ctx, x - 2, y, 4, 1, '#e8e0d0'); f(ctx, x - 1.5, y - 0.5, 3, 0.5, '#c4702a');
    f(ctx, x + 2.5, y - 1, 1.5, 1.5, '#f0ece2');
    if (Math.sin(t * 4) > 0) q(ctx, x + 3, y - 2, 'rgba(255,255,255,0.7)'); else q(ctx, x + 3.5, y - 2.5, 'rgba(255,255,255,0.6)');
  };

  /* ---------- village places ---------- */
  Art.majlis = function (ctx, X, Y, w, h, t, wedding) {
    var W = w * 16, H = h * 16;
    var c = Art.sprite('majlis' + w + h, W + 4, H + 4, function (g) {
      f(g, 1, 1, W, H, '#8e2a22'); f(g, 2, 2, W - 2, H - 2, '#b8402e');
      for (var i = 4; i < W - 4; i += 4) { f(g, i, 3, 2, 1, '#e6d6b0'); f(g, i + 2, H - 2, 2, 1, '#1e1a18'); }
      f(g, 4, 6, W - 6, H - 10, '#a8322a'); for (var j = 0; j < 6; j++) f(g, 8 + j * ((W - 16) / 5), H / 2, 2, 2, '#d9a441');
      // cushions along the back and the sides
      for (var k = 0; k < w * 2; k++) { f(g, 2 + k * 8, -0.5, 7, 3.5, k % 2 ? '#2a8c8a' : '#d9a441'); f(g, 2 + k * 8, -0.5, 7, 0.5, '#ffffff66'); }
      // coffee pot and cups on a tray
      f(g, W / 2 - 4, H / 2 - 4, 8, 5, '#c08a50'); f(g, W / 2 - 4, H / 2 - 4, 8, 0.5, '#e8b878');
      f(g, W / 2 - 2, H / 2 - 7, 3, 4, '#d8a040'); f(g, W / 2 - 1.5, H / 2 - 8.5, 2, 1.5, '#b8862e'); f(g, W / 2 + 1, H / 2 - 6, 1.5, 0.5, '#d8a040');
      f(g, W / 2 + 2, H / 2 - 2.5, 1, 1, '#f0ece2'); f(g, W / 2 - 3.5, H / 2 - 2.5, 1, 1, '#f0ece2');
    });
    Art.put(ctx, c, X - 1, Y - 1);
    if (wedding) {
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(X - 2, Y - 10); ctx.quadraticCurveTo(X + W / 2, Y - 4, X + W + 2, Y - 10); ctx.stroke();
      for (var i = 0; i <= w * 2; i++) {
        var lx = X - 2 + i * (W + 4) / (w * 2), ly = Y - 10 + Math.sin(Math.PI * i / (w * 2)) * 5;
        f(ctx, lx - 0.75, ly, 1.5, 2, ['#f2c04a', '#e86f6f', '#7fe0d8'][i % 3]); q(ctx, lx - 0.25, ly + 0.5, '#fff6c0');
      }
    }
  };
  Art.fishMat = function (ctx, X, Y) {
    var c = Art.sprite('fishMat', 34, 18, function (g) {
      f(g, 1, 4, 32, 12, '#c8a46a'); for (var i = 0; i < 16; i++) f(g, 1 + i * 2, 4, 1, 12, i % 2 ? '#b8935a' : '#d4b078');
      f(g, 1, 15.5, 32, 0.5, '#8e6a3a');
      for (var r = 0; r < 2; r++) for (var k = 0; k < 5; k++) {
        var x = 3 + k * 6, y = 6 + r * 5;
        f(g, x, y, 4, 1.5, '#b8b0a0'); f(g, x, y, 4, 0.5, '#e0dad0'); f(g, x + 4, y - 0.5, 1, 2.5, '#9a9080'); q(g, x + 0.5, y + 0.5, '#2a2a2a');
      }
    });
    Art.softShadow(ctx, X + 16, Y + 15, 16, 2, 0.15);
    Art.put(ctx, c, X, Y);
  };
  Art.merchantCart = function (ctx, X, Y, t) {
    var c = Art.sprite('cart', 34, 28, function (g) {
      f(g, 2, 12, 28, 10, '#8a5a2e'); f(g, 2, 12, 28, 1, '#b07a44'); for (var i = 0; i < 4; i++) f(g, 2, 14 + i * 2, 28, 0.5, '#6e4422');
      g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(9, 23, 4, 0, 7); g.fill(); g.fillStyle = '#8a6236'; g.beginPath(); g.arc(9, 23, 2.5, 0, 7); g.fill();
      f(g, 28, 16, 6, 1, '#6e4422');
      f(g, 4, 4, 24, 8, '#7a4a8a'); for (var k = 0; k < 6; k++) f(g, 4 + k * 4, 4, 2, 8, '#9a6aaa');
      f(g, 4, 3, 24, 1, '#d9a441');
      [['#d83a2a', 6], ['#f2c04a', 12], ['#2a8c8a', 18], ['#efe6d4', 23]].forEach(function (b) { f(g, b[1], 9, 4, 3, b[0]); q(g, b[1], 9, '#ffffff'); });
    });
    Art.softShadow(ctx, X + 16, Y + 15, 15, 2.5, 0.2);
    Art.put(ctx, c, X - 1, Y - 12);
  };
  Art.raceBoard = function (ctx, X, Y, raceDay) {
    Art.softShadow(ctx, X + 8, Y + 14.5, 5, 1.4, 0.18);
    f(ctx, X + 3, Y + 4, 1, 11, '#6e4a28'); f(ctx, X + 12, Y + 4, 1, 11, '#5a3a1e');
    f(ctx, X + 1, Y + 1, 14, 8, '#b08050'); f(ctx, X + 1, Y + 1, 14, 0.5, '#d8a870'); f(ctx, X + 1, Y + 8.5, 14, 0.5, '#7a5530');
    // a little camel picture on the board
    f(ctx, X + 4, Y + 4, 6, 2, '#5a3a1e'); f(ctx, X + 5.5, Y + 3, 2, 1, '#5a3a1e'); f(ctx, X + 10, Y + 2.5, 1, 3, '#5a3a1e'); f(ctx, X + 10, Y + 2.5, 2, 1, '#5a3a1e');
    f(ctx, X + 4.5, Y + 6, 0.5, 2, '#5a3a1e'); f(ctx, X + 9, Y + 6, 0.5, 2, '#5a3a1e');
    if (raceDay) { f(ctx, X + 14, Y - 6, 0.5, 8, '#3a2a1a'); f(ctx, X + 14.5, Y - 6, 4, 2.5, '#d83a2a'); q(ctx, X + 15, Y - 5.5, '#ffffff'); }
  };
  /* tent decorations: woven Sadu pieces hanging by the door */
  Art.tentDecor = function (ctx, X, Y, n) {
    n = Math.min(n, OD.WEAVE.maxDecor);                           // v5.0.3: never loop on a stored number
    for (var i = 0; i < n; i++) {
      var x = X + 2 + i * 4.5, y = Y + 13;
      f(ctx, x, y, 3, 5, '#b8322a'); f(ctx, x, y + 1, 3, 0.5, '#efe6d4'); f(ctx, x + 1, y + 2, 1, 1, '#1e1a18'); f(ctx, x, y + 3.5, 3, 0.5, '#d9a441');
      f(ctx, x + 0.5, y + 5, 0.5, 1, '#d9a441'); f(ctx, x + 2, y + 5, 0.5, 1, '#d9a441');
    }
  };
})(window.OD);
