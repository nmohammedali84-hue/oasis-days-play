/* Oasis Days — v2.6 "Festivals": one festival every season, on day FEST_DAY of it, in the Souq Village.
 *   Winter  Night of Lanterns     lanterns everywhere, glowing all evening
 *   Spring  Blossom Fair          flower garlands and flags
 *   Summer  Date Harvest Feast    palm-frond arches and date baskets
 *   Autumn  Falaj Water Day       blue and white flags for the water
 * The day before, Uncle Saeed tells you about it. On the day the village is decorated and Hessa's tea stand is
 * the festival table: bring the 3 crops she asks for (all grow in that season) for a prize once per festival:
 * coins, XP and seeds. All original (our own oasis festivals, no real holiday). */
(function (OD) {
  'use strict';
  var F = OD.Fest = {}, TS = OD.TILE;
  F.DAY = 10;
  F.LIST = {
    winter: { id: 'lanterns', name: 'Night of Lanterns', colors: ['#f2c040', '#e07a30', '#fff2c0', '#b8322a'], line: 'Tonight the whole souq glows with lanterns. Hessa is collecting winter vegetables for the big pot!' },
    spring: { id: 'blossom', name: 'Blossom Fair', colors: ['#f4b8cc', '#fff6e0', '#f2e15c', '#8fd14f'], line: 'The Blossom Fair! Hessa wants the freshest spring crops for the flower stand.' },
    summer: { id: 'dates', name: 'Date Harvest Feast', colors: ['#c46a26', '#f6c060', '#4e8a34', '#fff2c0'], line: 'It is the Date Harvest Feast — the hottest and sweetest day of the year!' },
    autumn: { id: 'water', name: 'Falaj Water Day', colors: ['#2a86ad', '#9adcf0', '#ffffff', '#2a8c8a'], line: 'Falaj Water Day: we thank the water that feeds us all. Hessa wants the best of the autumn crops.' }
  };
  F.PRIZE = { coins: 120, xp: 40, seeds: 5 };
  function S() { return OD.Game.state; }
  F.season = function (s) { return OD.Season.of(s || S()); };
  F.today = function (s) { s = s || S(); if (!s) return null; var x = F.season(s); return x.day === F.DAY ? F.LIST[x.id] : null; };
  F.tomorrow = function (s) { s = s || S(); if (!s) return null; var x = F.season(s); return x.day === F.DAY - 1 ? F.LIST[x.id] : null; };
  /* v2.6.1: announced from day ANNOUNCE of the season, so there is time to grow the basket */
  F.ANNOUNCE = 5;
  F.daysLeft = function (s) { s = s || S(); if (!s) return -1; var x = F.season(s); return x.day >= F.ANNOUNCE && x.day <= F.DAY ? F.DAY - x.day : -1; };
  F.basketText = function (s) { return F.wants(s).map(function (x) { return x.n + ' ' + OD.CROPS[x.crop].name; }).join(', '); };
  F.have = function (s, crop) { return OD.Inv.carried(s, crop) + (s.store[crop] || 0); };
  F.trackerRow = function (s) {
    var left = F.daysLeft(s); if (left < 0 || F.done(s)) return '';
    var f = F.LIST[F.season(s).id], ready = F.wants(s).every(function (x) { return F.have(s, x.crop) >= x.n; });
    return '<div class="tr-row fest-row"><span class="tr-text">🎉 ' + OD.esc(f.name) + (left ? ' in ' + left + ' day' + (left === 1 ? '' : 's') + ':' : ' today!') + ' ' + OD.esc(F.basketText(s)) + '</span><span class="tr-num">' + (ready ? '✓' : '') + '</span></div>';
  };
  F.key = function (s) { var x = F.season(s); return x.id + '-' + Math.floor((s.day - 1) / (OD.SEASON_DAYS * 4)); };
  F.done = function (s) { return !!(s.fest && s.fest.done && s.fest.done[F.key(s)]); };
  /* what Hessa asks for: the 3 cheapest crops that grow this season (3, 2 and 2 of them) */
  F.wants = function (s) {
    var sid = F.season(s).id;
    var c = OD.CROP_ORDER.filter(function (k) { var d = OD.CROPS[k]; return d && !d.tree && k !== 'alfalfa' && OD.Season.inSeason(k, sid); })
      .sort(function (a, b) { return OD.Season.sellPrice(a, sid) - OD.Season.sellPrice(b, sid); }).slice(0, 3);
    return c.map(function (k, i) { return { crop: k, n: i === 0 ? 3 : 2 }; });
  };
  F.prizeSeed = function (s) { var w = F.wants(s); return w.length ? w[w.length - 1].crop : 'mint'; };
  F.read = function (d) { var o = { done: {} }; if (d && d.done) Object.keys(d.done).forEach(function (k) { if (/^(winter|spring|summer|autumn)-\d+$/.test(k)) o.done[k] = true; }); return o; };

  /* ---------- the festival table (Hessa's tea stand on the day) ---------- */
  F.open = function () {
    var s = S(), f = F.today(s), UI = OD.UI; if (!f) return false;
    var w = F.wants(s), all = true, rows = '';
    w.forEach(function (x) {
      var have = F.have(s, x.crop), ok = have >= x.n; if (!ok) all = false;
      rows += '<li class="' + (ok ? 'ok' : '') + '">' + OD.UI.icon(x.crop) + ' ' + (ok ? '✓ ' : '') + x.n + ' ' + OD.esc(OD.CROPS[x.crop].name) + ' <span class="small">(you have ' + have + ')</span></li>';
    });
    var done = F.done(s);
    UI.open('festival', '<h2>' + OD.esc(f.name) + '</h2><p class="sub">' + OD.esc(f.line) + '</p>' +
      (done ? '<p class="sub"><b>You already brought your basket this festival. Thank you! Enjoy the feast.</b></p>' :
        '<p class="sub small">Bring these to the festival table (from your bag, your camel or your storehouse):</p><ul class="tasks">' + rows + '</ul>' +
        '<p class="sub small">Prize: ' + F.PRIZE.coins + ' coins, ' + F.PRIZE.xp + ' XP and ' + F.PRIZE.seeds + ' ' + OD.esc(OD.CROPS[F.prizeSeed(s)].name) + ' seeds.</p>') +
      '<div class="row">' + (done ? '' : UI.btn('festgive', '', 'primary', null, !all, null, 'Give the basket')) + UI.btn('festtea', '', '', null, false, null, 'Tea stand') + UI.btn('close', 'close') + '</div>');
    OD.Audio.play('talk');
    return true;
  };
  F.give = function () {
    var s = S(), f = F.today(s); if (!f || F.done(s)) return false;
    var w = F.wants(s);
    if (!w.every(function (x) { return F.have(s, x.crop) >= x.n; })) return false;
    w.forEach(function (x) { var got = OD.Inv.takeCarried(s, x.crop, x.n); if (got < x.n) OD.Inv.take(s.store, x.crop, x.n - got); });
    s.fest = s.fest || { done: {} }; s.fest.done[F.key(s)] = true;
    s.coins += F.PRIZE.coins; OD.Game.stat('earned', F.PRIZE.coins); OD.Level.add(s, F.PRIZE.xp);
    var seed = F.prizeSeed(s); s.seeds[seed] = (s.seeds[seed] || 0) + F.PRIZE.seeds;
    OD.Game.stat('festivals');
    OD.Audio.play('celebrate');
    OD.UI.toast('plain', { t: 'Hessa claps: "The best basket of the ' + f.name + '!" +' + F.PRIZE.coins + ' coins and ' + F.PRIZE.seeds + ' ' + OD.CROPS[seed].name + ' seeds.' }, 'good');
    OD.UI.refreshHotbar();
    return true;
  };

  /* ---------- hooks ---------- */
  var tea0 = OD.UI.openTea;
  OD.UI.openTea = function () { if (F.today() && !F.teaOnce) return F.open(); F.teaOnce = false; return tea0.apply(this, arguments); };
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a === 'festgive') { F.give(); F.open(); return true; }
    if (a === 'festtea') { F.teaOnce = true; OD.UI.openTea(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
  var hint0 = OD.Oasis.morningHint;
  OD.Oasis.morningHint = function (s) {
    var f = s && F.today(s), n = s && F.tomorrow(s);
    var left = s ? F.daysLeft(s) : -1;
    if (f) return 'Today is the ' + f.name + '! Come to the Souq Village and bring a basket to Hessa\'s tea stand: ' + F.basketText(s) + '. ' + hint0(s);
    if (n) return 'Tomorrow is the ' + n.name + ' in the Souq Village. Hessa\'s basket: ' + F.basketText(s) + '. ' + hint0(s);
    if (left > 1 && !F.done(s)) return 'In ' + left + ' days it is the ' + F.LIST[F.season(s).id].name + '! Grow these for Hessa\'s basket: ' + F.basketText(s) + '. ' + hint0(s);
    return hint0(s);
  };
  /* v2.6.1 a festive sting when you walk into the decorated village */
  var banner0 = OD.UI.banner;
  OD.UI.banner = function (name) { var r = banner0.apply(this, arguments); if (F.today() && name === (OD.PLACES.village || {}).name) OD.Audio.play('celebrate'); return r; };
  var morning0 = OD.Season.morning;
  OD.Season.morning = function (s) {
    var r = morning0.apply(this, arguments), f = F.today(s);
    if (f && OD.Game.state === s) { OD.UI.banner(f.name); OD.Audio.play('celebrate'); }
    return r;
  };
  /* lanterns in the village glow on the festival evening */
  var lights0 = OD.World.extraLights;
  OD.World.extraLights = function (area, s) {
    var out = lights0(area, s);
    if (area.id === 'village' && F.today(s)) out = out.concat(F.lanterns(area).map(function (p) { return { x: p.x, y: p.y + 4, r: 30, k: 1.1 }; }));
    return out;
  };

  /* ---------- decorations ---------- */
  F.lanterns = function (area) { var o = []; for (var x = 2; x < area.w - 2; x += 3) { o.push({ x: x * TS + 8, y: 3 * TS + 4 }); o.push({ x: x * TS + 8, y: 11 * TS + 4 }); } return o; };
  F.sprites = function (ctx, area, t, push) {
    var s = S(), f = s && area.id === 'village' ? F.today(s) : null; if (!f) return;
    [3, 11].forEach(function (row) {
      push(row * TS + 6, function () {
        var y0 = row * TS + 2, x0 = TS + 4, x1 = (area.w - 1) * TS - 4, n = Math.floor((x1 - x0) / 7);
        ctx.strokeStyle = '#5a3e2d'; ctx.lineWidth = 0.6; ctx.beginPath();
        for (var i = 0; i <= n; i++) { var x = x0 + i * 7, y = y0 + Math.sin(i / n * Math.PI) * 4; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        for (var k = 0; k < n; k++) {                                     // little triangle flags that flutter
          var fx = x0 + k * 7 + 3.5, fy = y0 + Math.sin((k + 0.5) / n * Math.PI) * 4, w = Math.sin(t * 5 + k * 0.9) * 0.8;
          ctx.fillStyle = f.colors[k % f.colors.length];
          ctx.beginPath(); ctx.moveTo(fx - 2.5, fy); ctx.lineTo(fx + 2.5, fy); ctx.lineTo(fx + w, fy + 4.5); ctx.closePath(); ctx.fill();
        }
      });
    });
    // v2.6.1 a bobbing festival flag over Hessa's tea stand (the festival table) and a decorated display table beside it
    var tea = area.objects.filter(function (o) { return o.t === OD.MapT.TEA; })[0];
    if (tea) {
      var tx = tea.x * TS + tea.w * TS / 2, ty = tea.y * TS;
      push(ty + 30, function () {
        var b = Math.sin(t * 3) * 2.5, y = ty - 18 + b;
        ctx.save(); ctx.translate(tx, y + 6); ctx.scale(1.4, 1.4); ctx.translate(-tx, -(y + 6));   // v2.6.2 bigger, bobbing flag
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(tx - 0.5, y, 1, 12);
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(tx, y - 0.5, 11, 7);
        ctx.fillStyle = f.colors[0]; ctx.fillRect(tx + 0.5, y, 10, 6);
        ctx.fillStyle = f.colors[1]; ctx.fillRect(tx + 0.5, y + 2, 10, 2);
        ctx.fillStyle = '#fff6c0'; [[3, 1], [7, 4], [5, 2.5]].forEach(function (q) { ctx.fillRect(tx + q[0], y + q[1], 1, 1); });
        for (var k = 0; k < 3; k++) { var a = t * 2 + k * 2.1, r = 6 + Math.sin(t * 3 + k) * 1.5; ctx.fillStyle = 'rgba(255,240,170,' + (0.5 + 0.5 * Math.sin(t * 4 + k)).toFixed(2) + ')'; ctx.fillRect(tx + 5 + Math.cos(a) * r, y + 3 + Math.sin(a) * r * 0.6, 1, 1); }
        ctx.restore();
      });
      var dx = (tea.x + tea.w + 1) * TS, dy = tea.y * TS + 2, w = F.wants(s);
      push(dy + 14, function () {
        // a garland arch, a long table with a festival cloth and baskets of the wanted crops
        ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(dx + 1, dy + 13); ctx.lineTo(dx + 1, dy - 4); ctx.moveTo(dx + 27, dy + 13); ctx.lineTo(dx + 27, dy - 4); ctx.stroke();
        for (var g = 0; g <= 12; g++) { var gx = dx + 1 + g * (26 / 12), gy = dy - 4 - Math.sin(g / 12 * Math.PI) * 5; ctx.fillStyle = f.colors[g % f.colors.length]; ctx.beginPath(); ctx.arc(gx, gy, 1.4, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(70,40,20,0.25)'; ctx.fillRect(dx + 2, dy + 13, 26, 2);
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(dx + 3, dy + 9, 1, 5); ctx.fillRect(dx + 24, dy + 9, 1, 5);
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(dx + 1, dy + 4, 26, 6);
        ctx.fillStyle = f.colors[0]; ctx.fillRect(dx + 1.5, dy + 4.5, 25, 5);
        ctx.fillStyle = f.colors[1]; for (var c = 0; c < 6; c++) ctx.fillRect(dx + 2 + c * 4.2, dy + 8, 2, 1.5);
        w.forEach(function (x, i) {
          var bx = dx + 6 + i * 8, col = (OD.CROPS[x.crop] && OD.CROPS[x.crop].color) || '#8fd14f';
          ctx.fillStyle = '#6e4a26'; ctx.fillRect(bx - 3, dy + 1.5, 6, 3); ctx.fillStyle = '#a8743a'; ctx.fillRect(bx - 2.5, dy + 2, 5, 1);
          ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(bx, dy + 1.5, 2.6, 1.8, 0, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(bx - 1.2, dy + 0.5, 1, 1);
        });
      });
    }
    F.lanterns(area).forEach(function (p, i) {
      push(p.y + 6, function () {
        var sw = Math.sin(t * 2 + i) * 0.6;
        ctx.strokeStyle = '#3b2a1e'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(p.x, p.y - 3); ctx.lineTo(p.x + sw, p.y); ctx.stroke();
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(p.x - 2 + sw, p.y, 4, 5);
        ctx.fillStyle = i % 2 ? f.colors[0] : f.colors[1]; ctx.fillRect(p.x - 1.5 + sw, p.y + 0.5, 3, 4);
        ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(p.x - 0.5 + sw, p.y + 1.5, 1, 2);
      });
    });
  };
})(window.OD);
