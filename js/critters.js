/* Oasis Days — v2.7 "New Friends": three new kinds of animals, each with its own small job.
 *   HENS       the coop on the farm (U, 2x1). Uncle Saeed gives you 3 hens. Feed them (1 alfalfa feed a day for the
 *              whole coop) and the next morning every hen has laid an egg. Collect and sell eggs at the coop,
 *              or buy more hens (up to COOP.max). The hens peck and wander in front of the coop.
 *   BEES       two old hives in the Palm Grove (i). Bees need flowers: once 3 or more palms are alive, each hive
 *              fills with sidr-and-palm honey every HIVE.every days. Collect it (Use): a jar of honey (a fine gift).
 *   GAZELLES   wild sand gazelles visit the Palm Grove and the Oasis Path at dawn and dusk. They run away if you
 *              come close. The first time you see them is a little moment; the album counts your sightings.
 * State: s.coop, s.hives, s.stats.gazelles. Everything is drawn here (no new sprite sheets). */
(function (OD) {
  'use strict';
  var TS = OD.TILE, C = OD.Critters = {};
  C.COOP = { start: 3, max: 8, henPrice: 40, eggPrice: 6, feed: 1 };
  C.HIVE = { every: 3, needPalms: 3 };
  function S() { return OD.Game.state; }
  function tiles(area, t) { var o = []; for (var y = 0; y < area.h; y++) for (var x = 0; x < area.w; x++) if (area.get(x, y) === t) o.push({ x: x, y: y }); return o; }
  function coopTiles() { var a = OD.Areas.farm; return a ? tiles(a, OD.MapT.COOP) : []; }

  C.freshCoop = function () { return { hens: C.COOP.start, eggs: 0, layOn: 0, fedDay: 0, sold: 0 }; };
  C.read = function (s, d) {
    var c = C.freshCoop();
    if (d && d.coop) { c.hens = Math.max(0, Math.min(C.COOP.max, d.coop.hens | 0)); c.eggs = Math.max(0, d.coop.eggs | 0); c.layOn = d.coop.layOn | 0; c.fedDay = d.coop.fedDay | 0; c.sold = d.coop.sold | 0; }
    s.coop = c;
    s.hives = {};
    if (d && d.hives) Object.keys(d.hives).forEach(function (k) { if (/^\d+,\d+$/.test(k)) s.hives[k] = d.hives[k] | 0; });
  };
  /* eggs: hens fed on day D lay the morning of D+1 */
  C.lay = function (s) { var c = s.coop; if (c && c.layOn && s.day >= c.layOn) { c.eggs += c.hens; c.layOn = 0; return true; } return false; };

  /* ---------------- the coop window ---------------- */
  C.openCoop = function () {
    var s = S(), c = s.coop, UI = OD.UI; C.lay(s);
    var fedToday = c.fedDay === s.day, feed = OD.Inv.carried(s, 'alfalfa') + (s.store.alfalfa || 0);
    UI.open('coop', '<h2>The hen coop</h2><p class="sub">' + c.hens + ' hens are clucking happily.</p><p class="sub"><b>Eggs in the nests: ' + c.eggs + '</b></p>' +
      '<p class="sub small">' + (fedToday ? 'You fed them today: eggs tomorrow morning!' : '1 alfalfa feed fills the whole coop for a day. Each hen lays an egg the next morning.') + '</p>' +
      '<p class="sub small">' + (feed ? 'You have ' + feed + ' alfalfa feed.' : 'No alfalfa feed? Grow alfalfa on your field, or buy feed at Uncle Saeed\'s stall in the souq.') + '</p>' +
      '<div class="row">' + UI.btn('coopfeed', '', 'primary', null, fedToday || feed < C.COOP.feed || !c.hens, null, 'Feed the hens') +
      UI.btn('coopsell', '', '', null, !c.eggs, null, 'Sell ' + c.eggs + ' eggs (' + c.eggs * C.COOP.eggPrice + ' coins)') +
      UI.btn('coopbuy', '', '', null, c.hens >= C.COOP.max || s.coins < C.COOP.henPrice, null, 'Buy a hen (' + C.COOP.henPrice + ')') + UI.btn('close', 'close') + '</div>');
    OD.Audio.play('pickup');
    return 'coop';
  };
  C.feed = function () {
    var s = S(), c = s.coop; if (c.fedDay === s.day || !c.hens) return false;
    var got = OD.Inv.takeCarried(s, 'alfalfa', C.COOP.feed); if (got < C.COOP.feed) got += OD.Inv.take(s.store, 'alfalfa', C.COOP.feed - got);
    if (got < C.COOP.feed) return false;
    c.fedDay = s.day; c.layOn = s.day + 1; OD.Audio.play('chew');
    OD.UI.toast('plain', { t: 'The hens peck at the feed, very pleased. Eggs tomorrow morning!' }, 'good');
    return true;
  };
  C.sell = function () {
    var s = S(), c = s.coop; if (!c.eggs) return false;
    var coins = c.eggs * C.COOP.eggPrice; s.coins += coins; OD.Game.stat('earned', coins); OD.Game.stat('eggs', c.eggs); c.sold += c.eggs; c.eggs = 0;
    OD.Audio.play('coinSell'); OD.UI.toast('plain', { t: 'Eggs sold: +' + coins + ' coins.' }, 'good');
    return true;
  };
  C.buy = function () {
    var s = S(), c = s.coop; if (c.hens >= C.COOP.max || s.coins < C.COOP.henPrice) return false;
    s.coins -= C.COOP.henPrice; c.hens++; OD.Audio.play('coinBuy');
    OD.UI.toast('plain', { t: 'A new hen joins the coop! (' + c.hens + ' hens)' }, 'good');
    return true;
  };

  /* ---------------- the Use button ---------------- */
  C.hint = function (tg, t) {
    var T = OD.MapT;
    if (t === T.COOP) return 'hintCoop';
    if (t === T.HIVE) return C.honeyReady(S(), tg) ? 'hintHoney' : 'hintLook';
    return null;
  };
  C.honeyReady = function (s, tg) {
    if (!OD.Grove || OD.Grove.revived(s) < C.HIVE.needPalms) return false;
    var last = s.hives[tg.x + ',' + tg.y] || 0; return s.day - last >= C.HIVE.every;
  };
  C.use = function (tg, t) {
    var s = S(), T = OD.MapT;
    if (t === T.COOP) return C.openCoop();
    if (t !== T.HIVE) return null;
    OD.Game.player.actT = 1;
    if (!C.honeyReady(s, tg)) {
      var alive = OD.Grove ? OD.Grove.revived(s) : 0;
      OD.UI.toast('plain', { t: alive < C.HIVE.needPalms ? 'An old beehive, quiet and empty. The bees will come back when ' + C.HIVE.needPalms + ' palms are green again (' + alive + ' now).' :
        'The bees are busy making honey. Come back in ' + (C.HIVE.every - (s.day - (s.hives[tg.x + ',' + tg.y] || 0))) + ' days.' });
      return 'look';
    }
    s.hives[tg.x + ',' + tg.y] = s.day; s.world.items.honey = (s.world.items.honey || 0) + 1; OD.Game.stat('honey');
    OD.Game.burst(tg, ['#f2b62a', '#ffd25a', '#fff1a0'], 12, -1.5); OD.Audio.play('harvest');
    OD.UI.toast('plain', { t: 'You lift the lid slowly and take a jar of golden honey. The bees do not mind.' }, 'good');
    return 'honey';
  };

  /* ---------------- gazelles ---------------- */
  C.gazelleTime = function (min) { var m = min % 1440; return (m >= 330 && m < 480) || (m >= 1020 && m < 1140); };
  var herd = { area: null, list: [] };
  function spawnHerd(area) {
    herd.area = area.id; herd.list = []; herd.counted = false;
    var n = 2 + (OD.Game.state.day % 2), sx = area.id === 'grove' ? 2 : 13, sy = area.id === 'grove' ? 11 : 3;   // v2.7.1 open sand, clear of the palms
    for (var i = 0; i < n; i++) herd.list.push({ x: (sx + i * 2.2) * TS, y: (sy + (i % 2) * 0.5) * TS + 12, vx: 0, vy: 0, run: 0, fade: 1, ph: i * 1.7, dir: i % 2 ? 1 : -1 });
  }
  C.update = function (dt) {
    var G = OD.Game, s = G.state, A = OD.Map;
    if (!s || G.mode !== 'play' || !A || (A.id !== 'grove' && A.id !== 'path') || !C.gazelleTime(s.minute) || OD.Weather.rainy && OD.Weather.rainy()) { herd.list = []; herd.area = null; return; }
    if (herd.area !== A.id) { spawnHerd(A); }
    var P = G.player;
    herd.list.forEach(function (g) {
      g.ph += dt;
      var d = P ? Math.hypot(P.x - g.x, P.y - g.y) : 999;
      if (d < 64 && !g.run) { g.run = 1; g.dir = P.x > g.x ? -1 : 1; if (!herd.counted) { herd.counted = true; G.stat('gazelles'); OD.Audio.play('hoof'); if ((s.stats.gazelles || 0) === 1) OD.UI.toast('plain', { t: 'Wild sand gazelles! They leap away into the dunes.' }, 'good'); } }
      if (g.run) { g.x += g.dir * 70 * dt; g.y -= 8 * dt; g.fade = Math.max(0, g.fade - dt * 0.6); }
      else { g.x += Math.sin(g.ph * 0.4) * 3 * dt * g.dir; }
    });
    herd.list = herd.list.filter(function (g) { return g.fade > 0; });
  };
  C.herd = function () { return herd.list; };

  /* ---------------- drawing ---------------- */
  function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function drawCoop(ctx, X, Y, t, eggs) {
    px(ctx, X + 1, Y + 14, 30, 2, 'rgba(70,40,20,0.25)');
    px(ctx, X + 2, Y + 4, 28, 11, '#3b2a1e'); px(ctx, X + 3, Y + 5, 26, 9, '#b07848');                    // the wooden coop
    for (var i = 0; i < 6; i++) px(ctx, X + 4 + i * 4.3, Y + 5, 0.6, 9, '#8a5a30');
    px(ctx, X, Y + 1, 32, 4, '#3b2a1e'); px(ctx, X + 1, Y + 1.5, 30, 3, '#d8b070'); px(ctx, X + 1, Y + 3.5, 30, 1, '#a88040');   // straw roof
    for (var k = 0; k < 10; k++) px(ctx, X + 2 + k * 3, Y + 1, 1, 0.6, '#f0d090');
    px(ctx, X + 13, Y + 8, 6, 6, '#3b2a1e'); px(ctx, X + 14, Y + 9, 4, 5, '#2a1a10');                     // the little door
    px(ctx, X + 12, Y + 13, 8, 1, '#8a5a30');                                                            // the ramp
    for (var e = 0; e < Math.min(4, eggs); e++) { px(ctx, X + 4 + e * 2.5, Y + 12, 2, 1.6, '#fff8e8'); px(ctx, X + 4 + e * 2.5, Y + 12, 2, 0.5, '#ffffff'); }
  }
  function drawHive(ctx, X, Y, t, busy, ready) {
    px(ctx, X + 2, Y + 14, 13, 1.5, 'rgba(70,40,20,0.25)');
    px(ctx, X + 3, Y + 12, 11, 2.5, '#3b2a1e'); px(ctx, X + 3.5, Y + 12.4, 10, 1.6, '#8a5a30');                        // a little stone base
    var rings = [[6, 11], [5.6, 9.2], [5, 7.5], [4.2, 5.9], [3.2, 4.4], [2, 3.1]];                                // a woven dome of rings
    rings.forEach(function (r, i) {
      ctx.fillStyle = '#3b2a1e'; ctx.beginPath(); ctx.ellipse(X + 8.5, Y + r[1], r[0] + 0.5, 1.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = i % 2 ? '#c8964a' : '#d8a85a'; ctx.beginPath(); ctx.ellipse(X + 8.5, Y + r[1], r[0], 1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f0c878'; ctx.fillRect(X + 8.5 - r[0] * 0.6, Y + r[1] - 0.8, r[0] * 0.5, 0.5);
    });
    ctx.fillStyle = '#1a1008'; ctx.beginPath(); ctx.ellipse(X + 8.5, Y + 10.6, 1.4, 1, 0, 0, 7); ctx.fill();          // the entrance
    if (busy) for (var b = 0; b < 3; b++) {                                                                       // bees circling
      var a = t * (2.4 + b * 0.5) + b * 2.1, bx = X + 8.5 + Math.cos(a) * (6 + b * 1.5), by = Y + 5 + Math.sin(a * 1.4) * 4;
      px(ctx, bx - 0.5, by - 0.5, 2, 1.6, '#1a1008'); px(ctx, bx, by - 0.2, 1, 1, '#ffd23a');
      px(ctx, bx - 0.2, by - 1.4, 1.2, 0.7, 'rgba(255,255,255,0.8)');                                             // wings
    }
    if (ready) {                                                                                                  // a small jar of honey: ready
      var jy = Y - 7 + Math.sin(t * 3) * 1.2;
      px(ctx, X + 5.5, jy, 6, 6, '#3b2a1e'); px(ctx, X + 6, jy + 1.5, 5, 4, '#f2b62a'); px(ctx, X + 6, jy + 0.5, 5, 1, '#e8e0d0');
      px(ctx, X + 6.6, jy + 2, 1, 2, '#fff1a0');
    }
  }
  function drawGazelle(ctx, g, t) {
    var run = g.run, st = run ? Math.sin(g.ph * 22) : 0, graze = !run && Math.sin(g.ph * 0.5 + g.x) > 0.65;
    ctx.save(); ctx.globalAlpha = g.fade; ctx.translate(g.x, g.y); ctx.scale(g.dir * 1.6, 1.6);
    ctx.fillStyle = 'rgba(70,40,20,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 1.2, 0, 0, 7); ctx.fill();
    function leg(x0, sw, c, hind) {                                   // jointed legs: the hind leg bends back at the hock
      var kx = hind ? -1.1 : 0.3; ctx.strokeStyle = c; ctx.lineWidth = 0.7; ctx.beginPath();
      ctx.moveTo(x0, -7.6); ctx.lineTo(x0 + kx + sw * 1.4, -3.6); ctx.lineTo(x0 + (hind ? -0.2 : 0.1) + sw * 2.4, 0); ctx.stroke();
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(x0 + (hind ? -0.2 : 0.1) + sw * 2.4 - 0.4, -0.5, 0.9, 0.5); }
    leg(-3.6, run ? -st : 0.1, '#6a4020', true); leg(3.4, run ? st : -0.1, '#6a4020', false);              // far legs
    // body: deep chest in front, slim waist, round rump (a gazelle, not a box)
    ctx.fillStyle = '#b8763a'; ctx.beginPath();
    ctx.moveTo(-5.5, -10.4); ctx.bezierCurveTo(-2, -11.6, 2, -11.2, 4.6, -10.8); ctx.bezierCurveTo(6.4, -10.2, 6.4, -7.4, 4.6, -7);
    ctx.bezierCurveTo(1.5, -7.6, -1.5, -7.6, -4.4, -7.4); ctx.bezierCurveTo(-6.6, -7.6, -7, -9.8, -5.5, -10.4); ctx.fill();
    ctx.strokeStyle = '#6a3a18'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-5.5, -10.4); ctx.bezierCurveTo(-2, -11.6, 2, -11.2, 4.6, -10.8); ctx.stroke();   // a darker back line
    ctx.fillStyle = '#fbf2e2'; ctx.beginPath(); ctx.ellipse(0, -7.9, 4.2, 0.8, 0, 0, 7); ctx.fill();               // white belly
    ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(0, -8.9, 4.4, 0.45, 0, 0, 7); ctx.fill();              // dark flank stripe
    ctx.fillStyle = '#fbf2e2'; ctx.beginPath(); ctx.ellipse(-5.6, -9.2, 1, 1.3, 0, 0, 7); ctx.fill();              // white rump
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-6.3, -10); ctx.lineTo(-7.2, -11.2); ctx.stroke();   // tail up
    leg(-2.8, run ? st : 0.15, '#8a5428', true); leg(4.2, run ? -st : -0.15, '#8a5428', false);            // near legs
    // neck and head: up and alert, or down to graze
    var hx = graze ? 8.2 : 6.8, hy = graze ? -4.2 : -16;
    ctx.strokeStyle = '#b8763a'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(4.2, -10); ctx.lineTo(hx - 0.8, hy + 1.4); ctx.stroke();
    ctx.fillStyle = '#b8763a'; ctx.beginPath(); ctx.ellipse(hx, hy, 1.9, 1.05, graze ? 0.9 : 0.35, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbf2e2'; ctx.fillRect(hx + 0.4, hy - 0.2, 1.1, 0.5);
    ctx.fillStyle = '#1a1008'; ctx.fillRect(hx, hy - 0.7, 0.55, 0.55);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 0.55; ctx.beginPath();                                          // two curved horns
    ctx.moveTo(hx - 0.5, hy - 0.8); ctx.quadraticCurveTo(hx - 1, hy - 4.5, hx - 2.6, hy - 5.6);
    ctx.moveTo(hx + 0.1, hy - 0.8); ctx.quadraticCurveTo(hx - 0.3, hy - 4.8, hx - 1.7, hy - 6.1); ctx.stroke();
    ctx.fillStyle = '#c08a50'; ctx.beginPath(); ctx.ellipse(hx - 1.6, hy - 0.5, 1.1, 0.5, -0.7, 0, 7); ctx.fill();   // ear
    ctx.restore();
  }
  C.sprites = function (ctx, area, t, push) {
    var s = S(); if (!s) return;
    if (area.id === 'farm' && s.coop) {
      var ct = coopTiles(); if (ct.length) {
        var X = ct[0].x * TS, Y = ct[0].y * TS;
        C.lay(s);
        push(Y + 15, function () { drawCoop(ctx, X, Y, t, s.coop.eggs); });
        var inside = OD.Fauna && OD.Fauna.harsh();                                                       // v3.0: in heavy rain or a sandstorm they stay in the coop
        for (var i = 0; i < (inside ? 0 : s.coop.hens); i++) (function (i) {                                             // hens peck in front of it
          var hx = X + 4 + ((i * 7 + Math.sin(t * 0.3 + i) * 6) % 28 + 28) % 28, hy = Y + 20 + (i % 3) * 4 + Math.sin(t * 0.5 + i * 2) * 1.5, peck = Math.sin(t * 4 + i * 3) > 0.7;
          push(hy, function () { if (OD.Art.chicken) OD.Art.chicken(ctx, hx, hy, Math.cos(t * 0.3 + i) > 0 ? 'right' : 'left', t + i, !peck); });
        })(i);
      }
    }
    if (area.id === 'grove' && s.hives) tiles(area, OD.MapT.HIVE).forEach(function (h) {
      var busy = OD.Grove && OD.Grove.revived(s) >= C.HIVE.needPalms;
      push(h.y * TS + 14, function () { drawHive(ctx, h.x * TS, h.y * TS, t, busy, busy && C.honeyReady(s, h)); });
    });
    if (herd.area === area.id) herd.list.forEach(function (g) { push(g.y, function () { drawGazelle(ctx, g, t); }); });
  };

  /* ---------------- hooks ---------------- */
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a === 'coopfeed') { C.feed(); C.openCoop(); return true; }
    if (a === 'coopsell') { C.sell(); C.openCoop(); return true; }
    if (a === 'coopbuy') { C.buy(); C.openCoop(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
  OD.TEXT.hintCoop = 'Hen coop'; OD.TEXT.hintHoney = 'Take honey';
})(window.OD);
