/* Oasis Days — v1.9 pastime 6: LUQAIMAT & GAHWA, from day 10, Thursdays 09:00-17:00 at the
 * frying stand next to Hessa's tea stand (Souq Village).
 * Three visitors, one plate each. For a plate: fry 4 luqaimat one at a time — press SCOOP when
 * the dumpling is golden (not pale, not burnt) — then HOLD to pour the gahwa and let go at the
 * line, without spilling. Each plate sells for 5 coins plus its points (up to 20).
 * Paid once a day. Numbers: OD.LUQ. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, D = PT.D, L = OD.LUQ, AP = OD.ArtPT;
  function S() { return OD.Game.state; }
  var LG = PT.games.luqaimat = {};
  LG.why = function (s) {
    var h = s.minute / 60;
    if (OD.weekday(s.day) !== L.day) return 'The frying stand opens on Thursdays (today is ' + OD.weekday(s.day) + ').';
    if (s.area !== L.spot.area) return 'Go to the frying stand next to Hessa\'s tea stand in the Souq Village.';
    if (h < L.hours[0] || h >= L.hours[1]) return 'The frying stand is open from 09:00 to 17:00.';
    return '';
  };
  /* how a dumpling looks: 'raw' (pale) … 'golden' … 'brown' … 'burnt' */
  LG.doneness = function (d) { return d < L.golden[0] ? 'pale' : (d <= L.golden[1] ? 'golden' : (d <= L.burnt ? 'brown' : 'burnt')); };
  LG.ballPoints = function (d) { var k = LG.doneness(d); return k === 'golden' ? L.points.golden : (k === 'burnt' ? L.points.burnt : L.points.near); };
  LG.pourPoints = function (f) { return f > L.spill ? L.points.spill : (f >= L.pourPerfect[0] && f <= L.pourPerfect[1] ? L.points.pourPerfect : (f >= L.pourOk[0] && f <= L.pourOk[1] ? L.points.pourOk : 0)); };

  LG.open = function () {
    var vis = L.visitors.slice().sort(function () { return Math.random() - 0.5; }).slice(0, L.plates);
    var g = {
      keys: { Space: 'act', Enter: 'act', NumpadEnter: 'act', KeyJ: 'act', ArrowDown: 'act', KeyS: 'act' },
      plate: 0, visitors: vis, phase: 'fry', ball: 0, d: 0, fill: 0, pouring: false, tray: [], cups: [], coins: 0, platePts: 0, plates: [], wait: 0, msg: ''
    };
    g.input = function (name, down) {
      if (name !== 'act' && name !== 'canvas') return;
      if (g.phase === 'fry' && down) LG.scoop(g);
      else if (g.phase === 'pour') { if (down) LG.startPour(g); else LG.stopPour(g); }
    };
    g.update = function (dt) { update(g, dt); };
    g.draw = function (x, t) { draw(x, g, t); };
    PT.frame({ id: 'luqaimat', title: 'Luqaimat & gahwa — Thursday at the souq', game: g,
      intro: 'Press <b>Scoop</b> when the dumpling is <b>golden</b> (4 per plate). Then <b>hold</b> to pour the gahwa and let go at the <b>line</b>. ' + L.plates + ' visitors are waiting.',
      status: 'Plate 1 of ' + L.plates + ': fry the luqaimat.',
      buttons: [{ name: 'act', label: 'Scoop! · hold: pour', hold: true, cls: 'primary' }],
      keysNote: 'Keyboard: <kbd>Space</kbd> to scoop, hold <kbd>Space</kbd> to pour. Mouse or finger: the big button or the picture. <kbd>Esc</kbd> stops.' });
    OD.Audio.play('sizzle');
    return g;
  };
  LG.scoop = function (g, force) {
    if (g.phase !== 'fry') return null;
    if (force !== undefined) g.d = force;
    var k = LG.doneness(g.d), p = LG.ballPoints(g.d);
    g.tray.push(k); g.platePts += p;
    g.msg = { pale: 'A little pale — still tasty.', golden: 'Golden! Perfect.', brown: 'Well browned.', burnt: 'Oops, a bit burnt.' }[k];
    OD.Audio.play(k === 'golden' ? 'pickup' : 'click');
    g.ball++; g.d = 0;
    if (g.ball >= L.balls) { g.phase = 'pour'; g.fill = 0; g.msg = 'Now the gahwa: hold to pour, let go at the line.'; OD.Audio.play('chime'); }
    else OD.Audio.play('sizzle');
    PT.status(g.msg);
    return k;
  };
  LG.startPour = function (g) { if (g.phase === 'pour' && !g.pouring) { g.pouring = true; OD.Audio.play('gahwa'); } };
  LG.stopPour = function (g, force) {
    if (g.phase !== 'pour' || (!g.pouring && force === undefined)) return null;
    if (force !== undefined) g.fill = force;
    g.pouring = false;
    var p = LG.pourPoints(g.fill);
    g.platePts += p; g.cups.push(g.fill);
    g.msg = g.fill > L.spill ? 'A little spill — wipe the tray and smile.' : (p === L.points.pourPerfect ? 'A perfect little cup of gahwa.' : (p ? 'A good cup.' : (g.fill < L.pourOk[0] ? 'Too little gahwa — still, it smells lovely.' : 'Very full!')));
    serve(g);
    return p;
  };
  function serve(g) {
    var price = L.platePrice + g.platePts;
    g.plates.push({ pts: g.platePts, price: price }); g.coins += price;
    g.phase = 'serve'; g.wait = 0;
    PT.status(g.msg + ' ' + OD.PEOPLE[g.visitors[g.plate]].name + ' buys the plate: ' + price + ' coins.');
    OD.Audio.play('coinSell');
  }
  function update(g, dt) {
    if (g.phase === 'fry') {
      g.d += L.fryRate * dt;
      if (g.d >= L.autoOut) LG.scoop(g);
    } else if (g.phase === 'pour') {
      if (g.pouring) { g.fill += L.pourRate * dt; if (g.fill > L.spill) LG.stopPour(g); }
    } else if (g.phase === 'serve') {
      g.wait += dt;
      if (g.wait > 1.4) {
        g.plate++;
        if (g.plate >= L.plates) return finish(g);
        g.phase = 'fry'; g.ball = 0; g.d = 0; g.tray = []; g.platePts = 0; g.fill = 0;
        PT.status('Plate ' + (g.plate + 1) + ' of ' + L.plates + ': fry the luqaimat.');
        OD.Audio.play('sizzle');
      }
    }
  }
  function finish(g) {
    var s = S(), P = PT.get(s), paid = PT.pay('luqaimat', function () { s.coins += g.coins; OD.Game.stat('earned', g.coins); });
    P.luq.plates += g.plates.length; PT.played('luqaimat'); PT.setBest('luqaimat', g.coins);
    OD.Audio.play('ptWin');
    PT.finish(g, 'You served ' + g.plates.length + ' plates (' + g.plates.map(function (p) { return p.price; }).join(' + ') + ' coins). ' + (paid ? '<b>+' + g.coins + ' coins.</b> Hessa says: "Same time next Thursday?"' : OD.t('ptOnceDay')), true);
  }

  /* ---------------- drawing ---------------- */
  var COL = { pale: '#f2dcaa', golden: '#e0a040', brown: '#a8642a', burnt: '#4a2a14' };
  function ballColour(d) { return COL[LG.doneness(d)]; }
  function draw(x, g, t) {
    D.sky(x, '#f6d9a4', '#fbecc8', 60);
    // the souq behind: awnings and Hessa's stand
    for (var i = 0; i < 8; i++) { D.r(x, i * 32, 6, 30, 8, i % 2 ? '#2a8c8a' : '#b8322a'); for (var k = 0; k < 5; k++) D.r(x, i * 32 + k * 6, 14, 3, 3, '#efe6d4'); }
    D.r(x, 0, 52, 240, 83, '#c49a66'); D.r(x, 0, 52, 240, 2, '#e0b884');
    // the counter
    D.r(x, 8, 80, 160, 40, '#7a4a26'); D.r(x, 8, 80, 160, 3, '#a8703c'); D.r(x, 8, 118, 160, 3, '#4a2a14');
    // the brazier and the pot of oil
    D.r(x, 20, 60, 46, 20, '#3a3a3a'); D.r(x, 22, 58, 42, 4, '#5a5a5a'); D.r(x, 24, 62, 38, 6, '#d8a040');
    D.r(x, 26, 80, 34, 6, '#5a2a14'); for (i = 0; i < 5; i++) D.r(x, 28 + i * 7, 81 + (Math.floor(t * 10 + i) % 2), 4, 3, ['#f2c040', '#e86a2a'][(i + Math.floor(t * 6)) % 2]);   // fire
    if (g.phase === 'fry') {
      var bx = 43, by = 64 + Math.round(Math.sin(t * 8));
      D.r(x, bx - 7, by - 6, 14, 12, '#3a2414'); D.r(x, bx - 6, by - 7, 12, 14, '#3a2414');
      D.r(x, bx - 6, by - 5, 12, 10, ballColour(g.d)); D.r(x, bx - 5, by - 6, 10, 12, ballColour(g.d));
      D.r(x, bx - 4, by - 4, 3, 2, 'rgba(255,255,255,0.45)'); D.r(x, bx + 2, by + 2, 3, 2, 'rgba(0,0,0,0.15)');
      for (i = 0; i < 6; i++) D.r(x, 26 + ((i * 11 + Math.floor(t * 20)) % 36), 61 + (i % 2), 2, 1, '#fff6c0');      // bubbles
      // the doneness gauge
      D.t(x, 'pale', 10, 26, '#3a2414', 5); D.t(x, 'golden', 76, 26, '#3a2414', 5); D.t(x, 'burnt', 150, 26, '#3a2414', 5);
      var gw = 160, gx = 10;
      D.r(x, gx, 34, gw, 8, '#3a2414');
      D.r(x, gx + 1, 35, gw * L.golden[0] / L.autoOut - 1, 6, COL.pale); D.r(x, gx + gw * L.golden[0] / L.autoOut, 35, gw * (L.golden[1] - L.golden[0]) / L.autoOut, 6, COL.golden);
      D.r(x, gx + gw * L.golden[1] / L.autoOut, 35, gw * (L.burnt - L.golden[1]) / L.autoOut, 6, COL.brown); D.r(x, gx + gw * L.burnt / L.autoOut, 35, gw * (L.autoOut - L.burnt) / L.autoOut - 1, 6, COL.burnt);
      D.r(x, gx + Math.min(gw - 2, gw * g.d / L.autoOut), 32, 2, 12, '#ffffff');
      D.t(x, 'dumpling ' + (g.ball + 1) + '/' + L.balls, 10, 45, '#3a2414', 6);
    }
    // the plate on the counter
    D.r(x, 70, 92, 50, 7, '#efe6d4'); D.r(x, 72, 99, 46, 2, '#c8c0b0');
    g.tray.forEach(function (k, j) { D.r(x, 74 + j * 11, 84, 9, 8, '#3a2414'); D.r(x, 75 + j * 11, 85, 7, 6, COL[k]); D.r(x, 76 + j * 11, 85, 2, 1, 'rgba(255,255,255,0.45)'); });
    if (g.tray.length) D.r(x, 75, 85, g.tray.length * 11 - 4, 1, '#6a2e10');     // date syrup
    // the gahwa: dallah and cup with its line
    if (g.phase === 'pour' || g.phase === 'serve') {
      var cx = 136, cy = 110, ch = 24, f = Math.min(1, g.fill);
      if (g.pouring) { AP.dallah(x, 154, 78, 2); D.r(x, 143, 58, 2, 28 - Math.round(f * 8), '#6a3a14'); }
      else AP.dallah(x, 166, 110, 2);
      D.r(x, cx - 11, cy - ch - 1, 22, ch + 1, '#3a2414'); D.r(x, cx - 10, cy - ch, 20, ch, '#f3f0e6'); D.r(x, cx - 10, cy - ch, 20, 2, '#d9a441');
      D.r(x, cx - 9, cy - 1 - Math.round(f * (ch - 3)), 18, Math.round(f * (ch - 3)), '#a8742a');
      var y1 = cy - 1 - Math.round(L.pourPerfect[0] * (ch - 3)), y2 = cy - 1 - Math.round(L.pourPerfect[1] * (ch - 3));
      D.r(x, cx - 15, y2, 4, y1 - y2 + 1, '#5fae55'); D.r(x, cx + 11, y2, 4, y1 - y2 + 1, '#5fae55');
      if (g.fill > L.spill) for (i = 0; i < 5; i++) D.r(x, cx - 12 + i * 6, cy + 1, 4, 1, '#a8742a');
    }
    // the visitors waiting on the right
    for (i = g.plate; i < g.visitors.length; i++) {
      var vx = 196 + (i - g.plate) * 14, vy = 112 - (i - g.plate) * 4;
      if (i === g.plate && g.phase === 'serve') vx -= Math.min(20, g.wait * 30);
      OD.Art.human(x, vx, vy, g.visitors[i], 'left', -1, null, t);
    }
    D.t(x, 'Plate ' + Math.min(L.plates, g.plate + 1) + '/' + L.plates + '   ' + g.coins + ' coins', 236, 22, '#3a2414', 6, 'right');
  }
})(window.OD);
