/* Oasis Days — v2.4 Land 3 "The Palm Grove".
 * Ten old date palms north of the Falaj came through the dry years only half alive. Each one:
 *   1. OLD      water it with the can on 3 different days (one drink a day)      -> it turns green again
 *   2. GREEN    a day later it flowers
 *   3. FLOWER   hand-pollinate it (Use, any tool)                               -> dates start to grow
 *   4. FRUIT    two days later the dates are ripe: climb and cut the bunch (Use) -> 4 dates into the bag
 *               it flowers again 3 days after the harvest
 * The old date press (Z) turns 4 dates into a jar of date syrup; Rashid's caravan buys every jar.
 * Nothing here touches the farm: the grove keeps its own state in s.grove. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, G = OD.Grove = {};
  G.WATER_DAYS = 3; G.FLOWER_AFTER = 1; G.RIPE_AFTER = 2; G.AGAIN_AFTER = 3; G.BUNCH = 4;
  G.SYRUP_DATES = 4; G.SYRUP_PRICE = 70;
  G.INTRO = [
    ['khalfan', 'This is the old Palm Grove. My grandfather climbed these palms every summer.'],
    ['khalfan', 'The dry years nearly killed them. Grey fronds, thirsty roots... but they are not dead yet.'],
    ['khalfan', 'Water each old palm with your can, once a day, for three days. Then watch.'],
    ['khalfan', 'When they flower, tie in the pollen by hand. When the dates turn gold, climb and cut the bunch.'],
    ['khalfan', 'And the old press by the well makes date syrup. Rashid\'s caravan pays well for it!']
  ];

  function st() { return OD.Game.state; }
  function here(s) { return s && s.area === 'grove'; }
  function key(x, y) { return x + ',' + y; }

  G.fresh = function () { return { palms: {}, introSeen: false, jars: 0 }; };
  G.read = function (d) {
    var g = G.fresh(); if (!d || typeof d !== 'object') return g;
    g.introSeen = !!d.introSeen; g.jars = Math.max(0, d.jars | 0);
    var A = OD.Areas.grove;
    (A ? A.oldPalms : []).forEach(function (p) {
      var o = d.palms && d.palms[key(p.x, p.y)]; if (!o || typeof o !== 'object') return;
      g.palms[key(p.x, p.y)] = { drinks: Math.max(0, Math.min(G.WATER_DAYS, o.drinks | 0)), lastDrink: o.lastDrink | 0, alive: !!o.alive,
        flowerDay: o.flowerDay | 0, pollinated: !!o.pollinated, ripeDay: o.ripeDay | 0 };
    });
    return g;
  };
  function palm(s, x, y) {
    var k = key(x, y), g = s.grove || (s.grove = G.fresh());
    return g.palms[k] || (g.palms[k] = { drinks: 0, lastDrink: 0, alive: false, flowerDay: 0, pollinated: false, ripeDay: 0 });
  }
  /* what a palm is doing today: old / thirsty-ok (watered today) / green / flower / growing / ripe */
  G.stage = function (s, p) {
    if (!p.alive) return 'old';
    if (p.pollinated) return s.day >= p.ripeDay ? 'ripe' : 'growing';
    return s.day >= p.flowerDay ? 'flower' : 'green';
  };
  G.revived = function (s) {
    var g = s && s.grove, n = 0; if (!g) return 0;
    Object.keys(g.palms).forEach(function (k) { if (g.palms[k].alive) n++; });
    return n;
  };

  /* ---------------- the Use button ---------------- */
  G.hint = function (tg, t, item) {
    var s = st(), T = OD.MapT; if (!here(s)) return null;
    if (t === T.PRESS) return 'hintPress';
    if (t !== T.OLDPALM) return null;
    var p = palm(s, tg.x, tg.y), sg = G.stage(s, p);
    if (sg === 'old') return item && item.id === 'can' ? (p.lastDrink === s.day ? 'hintLook' : 'hintPalmWater') : 'hintLook';
    if (sg === 'flower') return 'hintPollinate';
    if (sg === 'ripe') return 'hintClimb';
    return 'hintLook';
  };
  G.use = function (tg, t, item) {
    var s = st(), T = OD.MapT, Game = OD.Game; if (!here(s)) return null;
    if (t === T.PRESS) return press(s);
    if (t !== T.OLDPALM) return null;
    var p = palm(s, tg.x, tg.y), sg = G.stage(s, p);
    Game.player.actT = 1;
    if (sg === 'old') {
      if (!item || item.id !== 'can') { OD.UI.toast('plain', { t: 'An old palm, grey and thirsty (' + p.drinks + ' of ' + G.WATER_DAYS + ' days watered). Water it with the can, once a day.' }); return 'look'; }
      if (p.lastDrink === s.day) { OD.UI.toast('plain', { t: 'It drank today. Come back tomorrow (' + p.drinks + ' of ' + G.WATER_DAYS + ').' }); return 'none'; }
      if (s.water <= 0) { OD.UI.toast('canEmpty', null, 'warn'); return 'none'; }
      if (!Game.spend(OD.CONFIG.energyCost.water)) return 'tired';
      s.water -= 1; p.drinks++; p.lastDrink = s.day;
      Game.burst(tg, ['#9adcf0', '#6cc8e8', '#ffffff'], 10, 0.5); OD.Audio.play('water'); OD.Audio.play('pour');
      if (p.drinks >= G.WATER_DAYS) {
        p.alive = true; p.flowerDay = s.day + G.FLOWER_AFTER;
        OD.Level.add(s, OD.XP.mission ? Math.round(OD.XP.mission / 4) : 20);
        Game.burst(tg, ['#8fd14f', '#5aa84a', '#fff6c0'], 16, -2.5); OD.Audio.play('grow');
        var nAlive = G.revived(s); OD.UI.toast('plain', { t: 'The old palm is green again! ' + nAlive + ' of 10 palms ' + (nAlive === 1 ? 'is' : 'are') + ' alive.' }, 'good');
        return 'palm-revived';
      }
      OD.UI.toast('plain', { t: 'The palm drinks deeply (' + p.drinks + ' of ' + G.WATER_DAYS + ' days).' }, 'good');
      return 'palm-water';
    }
    if (sg === 'flower') {
      if (!Game.spend(1)) return 'tired';
      p.pollinated = true; p.ripeDay = s.day + G.RIPE_AFTER; Game.stat('grovePollinated');
      Game.burst(tg, ['#fff6c0', '#f2e0a0', '#ffffff'], 12, -3); OD.Audio.play('harvest');
      OD.UI.toast('plain', { t: 'You tie a sprig of pollen into the flowers. Dates will be ripe in ' + G.RIPE_AFTER + ' days.' }, 'good');
      return 'palm-pollinate';
    }
    if (sg === 'ripe') {
      if (!Game.spend(OD.CONFIG.energyCost.harvest * 2)) return 'tired';
      var toBag = 0;
      for (var i = 0; i < G.BUNCH; i++) if (OD.Inv.harvest(s, 'dates') === 'bag') toBag++;
      Game.stat('groveDates', G.BUNCH); Game.stat('harvested', G.BUNCH); Game.stat('harvested_dates', G.BUNCH);
      OD.Level.add(s, OD.XP.harvest * 2);
      p.pollinated = false; p.flowerDay = s.day + G.AGAIN_AFTER;
      Game.burst(tg, ['#e09040', '#c46a26', '#f6c060'], 14, -1); OD.Audio.play('harvest'); OD.Audio.play('bag');
      OD.UI.toast('plain', { t: 'You climb up and cut a bunch: +' + G.BUNCH + ' dates' + (toBag < G.BUNCH ? ' (' + (G.BUNCH - toBag) + ' went to the storehouse)' : '') + '.' }, 'good');
      return 'palm-harvest';
    }
    var left = sg === 'green' ? p.flowerDay - s.day : p.ripeDay - s.day, when = left <= 1 ? 'tomorrow' : 'in ' + left + ' days';
    OD.UI.toast('plain', { t: sg === 'green' ? 'Green and healthy. It will flower ' + when + '.' : 'Small green dates are growing. They will be ripe ' + when + '.' });
    return 'look';
  };
  function press(s) {
    var Game = OD.Game, have = OD.Inv.carried(s, 'dates');
    if (have < G.SYRUP_DATES) { OD.UI.toast('plain', { t: 'The old date press. Bring ' + G.SYRUP_DATES + ' dates to make a jar of date syrup (you carry ' + have + ').' }); return 'look'; }
    if (!Game.spend(3)) return 'tired';
    OD.Inv.takeCarried(s, 'dates', G.SYRUP_DATES);
    Game.stat('groveSyrup'); s.grove.jars++; s.coins += G.SYRUP_PRICE; Game.stat('earned', G.SYRUP_PRICE);
    Game.player.actT = 1;
    Game.burst({ x: OD.Map.press.x, y: OD.Map.press.y }, ['#7a3a10', '#c46a26', '#f6c060'], 14, -1.5); OD.Audio.play('order');
    OD.UI.toast('plain', { t: 'A jar of dark, sweet date syrup! Rashid\'s caravan buys it: +' + G.SYRUP_PRICE + ' coins.' }, 'good');
    return 'press';
  }

  /* ---------------- drawing ---------------- */
  G.sprites = function (ctx, area, t, push) {
    if (area.id !== 'grove') return;
    var s = st();
    area.oldPalms.forEach(function (q) {
      var p = s && s.grove ? s.grove.palms[key(q.x, q.y)] : null, sg = p && s ? G.stage(s, p) : 'old';
      var fruit = sg === 'old' ? 'dry' : (sg === 'flower' ? 'flower' : (sg === 'ripe' ? true : (sg === 'growing' ? 'unripe' : false)));
      push(q.y * TS + 14, function () {
        OD.Art.palm(ctx, q.x * TS + 8, q.y * TS + 15, OD.PALM_TRUNK || 22, OD.PALM_S || 1, fruit);
        var cx = q.x * TS + 8, top = q.y * TS + 15 - (OD.PALM_TRUNK || 22);
        if (sg === 'old') {                                           // v2.4.1 watering progress: 3 drops above the crown, filled per day
          var dry = !p || p.lastDrink !== (s && s.day), bob = dry ? Math.sin(t * 3 + q.x) * 1 : 0;
          for (var i = 0; i < OD.Grove.WATER_DAYS; i++) drop(ctx, cx - 8 + i * 8, top - 12 + bob, p && i < p.drinks);
          if (p && p.drinks) { ctx.fillStyle = 'rgba(60,40,20,' + (0.18 + 0.1 * p.drinks).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(cx, q.y * TS + 15, 7 + p.drinks * 1.5, 3, 0, 0, Math.PI * 2); ctx.fill(); }
        } else if (sg === 'flower') {                                 // v2.5.2 cream flower sprays: tapered strands hanging under the crown
          [[-6, 2, -0.35], [6, 3, 0.35], [0, 4, 0.05]].forEach(function (d, k) {
            var x0 = cx + d[0], y0 = top + d[1], sway = Math.sin(t * 1.6 + k) * 0.6;
            ctx.strokeStyle = '#b89a50'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0 - 2); ctx.lineTo(x0, y0); ctx.stroke();   // the stalk
            for (var n = 0; n < 7; n++) {
              var off = (n - 3) * 0.9, len = 6 - Math.abs(n - 3) * 0.9, ex = x0 + off + d[2] * len + sway, ey = y0 + len;
              ctx.strokeStyle = n % 2 ? '#fff2c2' : '#f4dc98'; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + off * 0.6, y0 + len * 0.4, ex, ey); ctx.stroke();
              ctx.fillStyle = '#fffbe8'; ctx.fillRect(ex - 0.5, ey - 0.5, 1, 1);                      // pollen-white tips
            }
          });
        } else if (sg === 'ripe') {                                   // v2.5.2 hanging clusters of many small golden dates, a soft glow behind
          var a = 0.22 + 0.2 * (0.5 + 0.5 * Math.sin(t * 4 + q.x));
          var gl = ctx.createRadialGradient(cx, top + 9, 1, cx, top + 9, 16);
          gl.addColorStop(0, 'rgba(255,214,110,' + a.toFixed(2) + ')'); gl.addColorStop(1, 'rgba(255,214,110,0)');
          ctx.fillStyle = gl; ctx.fillRect(cx - 16, top - 7, 32, 32);
          [[-5, 2], [5, 3], [0, 4]].forEach(function (d, k) {
            var x0 = cx + d[0], y0 = top + d[1];
            ctx.strokeStyle = '#c89a40'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0 - 1); ctx.lineTo(x0, y0 + 3); ctx.stroke();
            for (var r = 0; r < 4; r++) for (var c = 0; c <= 3 - Math.floor(r / 2); c++) {           // a teardrop of small dates
              var dx = x0 + (c - (3 - Math.floor(r / 2)) / 2) * 2, dy = y0 + 3 + r * 1.8;
              ctx.fillStyle = '#5a2a08'; ctx.beginPath(); ctx.ellipse(dx, dy, 1.2, 1.5, 0, 0, 7); ctx.fill();
              ctx.fillStyle = (r + c + k) % 3 ? '#e8a030' : '#f6c458'; ctx.beginPath(); ctx.ellipse(dx, dy - 0.2, 0.8, 1.1, 0, 0, 7); ctx.fill();
            }
          });
        }
      });
    });
    if (area.press) push(area.press.y * TS + 14, function () { drawPress(ctx, area.press.x * TS, area.press.y * TS, t, s && s.grove ? s.grove.jars : 0); });
  };
  /* a water drop mark: filled = a day it drank, empty outline = still to come */
  function drop(ctx, x, y, full) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.35, 1.35);
    function path(k) { ctx.beginPath(); ctx.moveTo(0, -3.5 * k); ctx.quadraticCurveTo(3 * k, 0, 2.4 * k, 1.5 * k); ctx.arc(0, 1.2 * k, 2.4 * k, 0, Math.PI); ctx.quadraticCurveTo(-3 * k, 0, 0, -3.5 * k); }
    path(1); ctx.fillStyle = full ? '#1e4a66' : 'rgba(30,74,102,0.45)'; ctx.fill();
    path(0.68); ctx.fillStyle = full ? '#4ab8ec' : 'rgba(255,255,255,0.35)'; ctx.fill();
    if (full) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -0.5, 0.6, 1.2); }
    ctx.restore();
  }
  /* the old stone press: a round basin, a wooden beam and a few clay jars */
  function drawPress(ctx, X, Y, t, jars) {
    var f = function (x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    ctx.fillStyle = 'rgba(70,40,20,0.25)'; ctx.beginPath(); ctx.ellipse(X + 9, Y + 15, 9, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b2a1e'; ctx.beginPath(); ctx.ellipse(X + 8, Y + 11, 7.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a89070'; ctx.beginPath(); ctx.ellipse(X + 8, Y + 10.5, 6.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8b08a'; ctx.beginPath(); ctx.ellipse(X + 7, Y + 9.5, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a2a10'; ctx.beginPath(); ctx.ellipse(X + 8, Y + 10.5, 3.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();   // syrup in the basin
    f(X + 7, Y + 1, 2, 10, '#3b2a1e'); f(X + 7.5, Y + 1, 1, 9.5, '#8a5a30');                                          // the post
    f(X + 1, Y + 1, 15, 2, '#3b2a1e'); f(X + 1.5, Y + 1.5, 14, 1, '#a8743a');                                         // the beam
    for (var i = 0; i < Math.min(3, 1 + jars); i++) {                                                              // jars of syrup beside it
      var jx = X + 15 + i * 3.5, jy = Y + 10;
      f(jx, jy, 3, 5, '#3b2a1e'); f(jx + 0.5, jy + 0.5, 2, 4, i < jars ? '#7a3a10' : '#c08a5a'); f(jx + 0.5, jy, 2, 1, '#d8b080');
    }
  }
})(window.OD);
