/* Oasis Days — v4.5 "The Living Oasis", part 1: one shared effects system (our own code, no library).
 *   dust     a soft sand puff that grows and fades (hoe, clearing sand, running on sand)
 *   drop     a water drop that falls in an arc and leaves a little ripple where it lands
 *   spark    a four-point twinkle that rises (harvest)
 *   fly      the picked crop pops up and flies into your bag
 *   wisp     a low streak of sand that the wind carries over open ground on dry days
 *   coins    in the shop: coins fly from the button to your purse, and the purse gives a little bump
 * Rules: never more than OD.FX.max at once (phones stay smooth); nothing is saved; no screen shake.
 * Edit the numbers in OD.FX below. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Life = OD.Life;
  OD.FX = {
    max: 140,                 // the most effect pieces alive at once
    dust: { till: 7, clear: 9, step: 0.22 },      // puffs for the hoe, for clearing sand; seconds between running puffs
    drops: 7, sparks: 6,      // per watering, per harvest
    wisps: 5,                 // the most sand wisps on screen
    coins: 6                  // flying coins per sale (the most)
  };
  var C = OD.FX, Fx = OD.Fx = { p: [], counts: {}, lastT: 0, stepT: 0, wispT: 0 };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  Fx.still = function () { return !!(calm && calm.matches); };      // the device asks for less motion: no wind, no running dust
  function playing() { return OD.Game && OD.Game.mode === 'play' && OD.Game.state; }

  /* add one piece; when the list is full the oldest one leaves */
  Fx.add = function (o) {
    if (Fx.p.length >= C.max) Fx.p.shift();
    o.max = o.life; Fx.p.push(o); Fx.counts[o.k] = (Fx.counts[o.k] || 0) + 1; return o;
  };
  Fx.dust = function (x, y, n, cols) {
    cols = cols || ['#ecd29a', '#d8b979', '#f3e2b8'];
    for (var i = 0; i < n; i++) Fx.add({ k: 'dust', x: x + rnd(-5, 5), y: y + rnd(-2, 2), vx: rnd(-9, 9), vy: rnd(-9, -2), life: rnd(0.45, 0.8), r: rnd(0.8, 1.6), c: cols[i % cols.length] });
  };
  Fx.water = function (x, y, n) {
    for (var i = 0; i < n; i++) Fx.add({ k: 'drop', x: x + rnd(-4, 4), y: y - rnd(7, 11), vx: rnd(-14, 14), vy: rnd(-26, -8), gy: y + rnd(-1, 4), life: 1.2, c: i % 3 ? '#9adcf0' : '#ffffff' });
  };
  Fx.sparkle = function (x, y, n, col) {
    for (var i = 0; i < n; i++) Fx.add({ k: 'spark', x: x + rnd(-6, 6), y: y + rnd(-6, 2), vx: rnd(-4, 4), vy: rnd(-16, -7), life: rnd(0.5, 0.95), ph: rnd(0, 6), c: i % 2 ? '#fff6c0' : (col || '#ffffff') });
  };
  Fx.fly = function (x, y, icon) { Fx.add({ k: 'fly', x: x, y: y, x0: x, y0: y, icon: icon, life: 0.55 }); };

  /* what each action looks like */
  Fx.onAction = function (r, tg, crop) {
    if (!tg) return;
    var x = tg.x * TS + 8, y = tg.y * TS + 9;
    r = String(r || '');
    if (/clear-sand/.test(r)) Fx.dust(x, y, C.dust.clear);
    else if (/till/.test(r)) Fx.dust(x, y, C.dust.till, ['#b98a56', '#d8b979', '#9a6a3e']);
    else if (r === 'harvest') { Fx.sparkle(x, y - 3, C.sparks, crop && OD.CROPS[crop] ? OD.CROPS[crop].color : null); if (crop) Fx.fly(x, y - 4, crop); }
  };
  var use0 = OD.Game.useAction;
  OD.Game.useAction = function () {
    var g = OD.Game, s = g.state, tg = g.player && g.player.target();
    var pl = tg && s && g.plot ? g.plot(tg.x, tg.y) : null, crop = pl && pl.crop ? pl.crop.type : null;
    var r = use0.apply(this, arguments);
    if (playing()) Fx.onAction(r, tg, crop);
    return r;
  };

  /* every watered tile and every picked plant of a whole bed gets its own little effect */
  var wt0 = OD.Game.waterTile;
  OD.Game.waterTile = function (tg, pl) {
    var r = wt0.apply(this, arguments);
    if (playing() && tg) Fx.water(tg.x * TS + 8, tg.y * TS + 9, C.drops);
    return r;
  };
  var ht0 = OD.Game.harvestTile;
  OD.Game.harvestTile = function (tg, pl) {
    var crop = pl && pl.crop ? pl.crop.type : null, r = ht0.apply(this, arguments);
    if (playing() && tg && crop && r !== 'tired') { Fx.sparkle(tg.x * TS + 8, tg.y * TS + 6, 3, OD.CROPS[crop].color); Fx.fly(tg.x * TS + 8, tg.y * TS + 5, crop); }
    return r;
  };

  /* each frame: move, and draw in the world (under the light of the day) */
  function ease(t) { return 1 - (1 - t) * (1 - t); }
  Fx.step = function (dt) {
    var P = OD.Game.player;
    Fx.p = Fx.p.filter(function (o) {
      o.life -= dt; if (o.life <= 0) return false;
      if (o.k === 'drop') {
        if (!o.hit) { o.vy += 150 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y >= o.gy && o.vy > 0) { o.hit = true; o.y = o.gy; o.life = o.max = 0.35; } }
      } else if (o.k === 'fly') {
        var t = ease(1 - o.life / o.max), tx = P ? P.x : o.x0, ty = P ? P.y - 12 : o.y0;
        o.x = o.x0 + (tx - o.x0) * t; o.y = o.y0 + (ty - o.y0) * t - Math.sin(t * Math.PI) * 14;
      } else if (o.k === 'wisp') { o.x += o.vx * dt; o.y += Math.sin((o.max - o.life) * 3 + o.ph) * 2 * dt; }
      else { o.x += o.vx * dt; o.y += o.vy * dt; if (o.k === 'dust') { o.vx *= 1 - 2 * dt; o.vy *= 1 - 2 * dt; } }
      return true;
    });
  };
  Fx.draw = function (ctx) {
    Fx.p.forEach(function (o) {
      var a = o.life / o.max, x = Math.round(o.x * 2) / 2, y = Math.round(o.y * 2) / 2, r;
      if (o.k === 'dust') { r = o.r * (1.9 - a); ctx.globalAlpha = 0.55 * a; ctx.fillStyle = o.c; ctx.fillRect(x - r, y - r / 2, r * 2, r); ctx.fillRect(x - r / 2, y - r, r, r * 2); }
      else if (o.k === 'drop') {
        ctx.fillStyle = o.c;
        if (!o.hit) { ctx.globalAlpha = 0.95; ctx.fillRect(x, y, 1, 1.5); }
        else { r = 1 + (1 - a) * 3; ctx.globalAlpha = 0.6 * a; ctx.fillRect(x - r, y, 1, 0.5); ctx.fillRect(x + r, y, 1, 0.5); ctx.fillRect(x - r / 2, y - 0.5, r, 0.5); }
      } else if (o.k === 'spark') {
        r = (0.6 + 0.9 * Math.abs(Math.sin(o.ph + (o.max - o.life) * 9))) * (a < 0.3 ? a / 0.3 : 1);
        ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = o.c; ctx.fillRect(x - r, y, r * 2 + 0.5, 0.5); ctx.fillRect(x, y - r, 0.5, r * 2 + 0.5);
      } else if (o.k === 'fly') {
        var t = 1 - a, sc = t < 0.25 ? 0.6 + 2.4 * t : 1.2 - 0.9 * (t - 0.25) / 0.75, w = 10 * sc;
        ctx.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : 1; ctx.drawImage(Fx.icon(o.icon), x - w / 2, y - w / 2, w, w);
      } else if (o.k === 'wisp') {
        ctx.globalAlpha = 0.5 * Math.sin(Math.PI * (1 - a)); ctx.fillStyle = o.c;
        ctx.fillRect(x, y, o.w, 0.5); ctx.fillRect(x + o.w * 0.3, y + 0.5, o.w * 0.5, 0.5);
      }
    });
    ctx.globalAlpha = 1;
  };
  var icons = {};
  Fx.icon = function (id) { return icons[id] || (icons[id] = OD.Art.iconCanvas(id)); };

  /* dry open ground and no rain: the wind carries sand; a running farmer lifts dust from sand */
  function sandAt(area, px, py) { var t = area.get(Math.floor(px / TS), Math.floor(py / TS)); return t === OD.MapT.SAND; }
  Fx.ambient = function (dt, game, x0, y0, W, H) {
    var s = game.state, area = OD.Areas[s.area], P = game.player, dry = !OD.Weather.rainy() && !area.indoor;
    if (P && P.moving && dry && game.canMove() && (Fx.stepT -= dt) <= 0) {
      Fx.stepT = C.dust.step;
      if (sandAt(area, P.x, P.y)) Fx.dust(P.x, P.y + 1, 1);
    }
    if (!dry || (Fx.wispT -= dt) > 0) return;
    Fx.wispT = rnd(0.5, 1.4);
    if (Fx.p.filter(function (o) { return o.k === 'wisp'; }).length >= C.wisps) return;
    var x = x0 + rnd(-10, W * 0.8), y = y0 + rnd(10, H - 6);
    if (sandAt(area, x, y) && sandAt(area, x + 30, y)) Fx.add({ k: 'wisp', x: x, y: y, vx: rnd(18, 30), life: rnd(1.4, 2.4), w: rnd(8, 14), ph: rnd(0, 6), c: '#fff3d0' });
  };

  var air0 = Life.drawAir;
  Life.drawAir = function (ctx, game, t, min) {
    air0.apply(this, arguments);
    if (!playing() || !ctx.canvas || ctx.canvas.id !== 'view') return;
    var dt = Math.min(0.1, Math.max(0, t - (Fx.lastT || t))); Fx.lastT = t;
    var R = OD.Render, Z = R.Z();
    if ((!OD.isSelfTest || Fx.testAmbient) && !Fx.still()) Fx.ambient(dt, game, R.camX(), R.camY(), OD.VIEW_W / Z, OD.VIEW_H / Z);
    Fx.step(dt); Fx.draw(ctx);
  };
  /* a new place starts clean */
  var set0 = OD.setArea;
  OD.setArea = function () { Fx.p = []; return set0.apply(this, arguments); };

  /* ---------------- the shop: coins fly to the purse ---------------- */
  Fx.coins = function (from, n) {
    var purse = document.getElementById('hud-coins');
    if (!purse || !from || !from.getBoundingClientRect) return 0;
    var a = from.getBoundingClientRect(), b = purse.getBoundingClientRect();
    if (!a.width || !b.width) return 0;
    n = Math.max(3, Math.min(C.coins, n));
    for (var i = 0; i < n; i++) (function (i) {
      var c = document.createElement('i'); c.className = 'fx-coin';
      c.style.left = (a.left + a.width / 2 + rnd(-12, 12)) + 'px'; c.style.top = (a.top + a.height / 2 + rnd(-6, 6)) + 'px';
      document.body.appendChild(c);
      setTimeout(function () { c.style.transform = 'translate(' + (b.left + b.width / 2 - parseFloat(c.style.left)) + 'px,' + (b.top + b.height / 2 - parseFloat(c.style.top)) + 'px) scale(0.6)'; c.style.opacity = '0.2'; }, 20 + i * 55);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); if (i === n - 1) Fx.bump(); }, 560 + i * 55);
    })(i);
    return n;
  };
  Fx.bump = function () {
    var purse = document.getElementById('hud-coins'); if (!purse) return;
    purse.classList.remove('fx-bump'); void purse.offsetWidth; purse.classList.add('fx-bump'); Fx.bumps = (Fx.bumps || 0) + 1;
  };
  /* any sale in a panel: remember where the press was, and send the coins when the purse grew */
  Fx.lastPress = null;
  document.addEventListener('click', function (e) {     // capture: before the panel is drawn again
    if (!playing() || !OD.UI.isOpen()) return;
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b) Fx.lastPress = { r: b.getBoundingClientRect(), t: Date.now() };
  }, true);
  var sell0 = OD.Game.sell;
  OD.Game.sell = function () {
    var p = sell0.apply(this, arguments);
    if (p > 0) { Fx.sold = (Fx.sold || 0) + p; clearTimeout(Fx.sellT); Fx.sellT = setTimeout(function () { var got = Fx.sold; Fx.sold = 0; var lp = Fx.lastPress; Fx.lastPress = null;
      if (lp && OD.UI.isOpen() && Date.now() - lp.t < 400) Fx.coins({ getBoundingClientRect: function () { return lp.r; } }, Math.ceil(got / 20)); }, 0); }
    return p;
  };
})(window.OD);
