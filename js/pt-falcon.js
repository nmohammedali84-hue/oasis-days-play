/* Oasis Days — v1.9 pastime 1: FALCONRY at the desert edge (Oasis Path), from day 4.
 * Uncle Saeed lends you his falcon, Sahm. She circles above you. HOLD to swing the lure
 * (the swing meter fills), and LET GO when she flies into the glowing ring: she stoops to the
 * lure. 3 rounds; catches in a row build a combo (x1, x2, x3). Every session trains her
 * (falcon level 1-5, shown on her card); a higher level circles slower with a wider ring.
 * Reward (once a day): coins. Level 5: a falcon perch for your farm. Numbers: OD.FALCON2. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, D = PT.D, F = OD.FALCON2, AP = OD.ArtPT;
  function S() { return OD.Game.state; }
  var TAU = Math.PI * 2;
  function wrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }

  var FG = PT.games.falconry = {};
  FG.why = function (s) {
    var h = s.minute / 60;
    if (s.area !== F.spot.area) return 'Sahm waits on her perch at the desert edge, on the Oasis Path.';
    if (h < F.hours[0] || h >= F.hours[1]) return 'Sahm sleeps at night. Come back between 06:00 and 18:30.';
    if (OD.Weather.is('sandstorm')) return 'Sahm stays hooded in a sandstorm. Try another day.';
    return '';
  };
  /* the level from her training xp */
  FG.levelFor = function (xp) { var lv = 1; F.levelXp.forEach(function (need, i) { if (xp >= need) lv = i + 1; }); return lv; };
  FG.ringWidth = function (lv, hood) { return F.window[lv - 1] + (hood ? F.hoodBonus : 0); };
  FG.point = function (a) { return { x: F.circle.cx + Math.cos(a) * F.circle.rx, y: F.circle.cy + Math.sin(a) * F.circle.ry }; };

  FG.open = function () {
    var s = S(), P = PT.get(s), lv = P.falcon.level, hood = !!(s.world && s.world.falcon && s.world.falcon.hood);
    var g = {
      keys: { Space: 'swing', Enter: 'swing', NumpadEnter: 'swing', KeyJ: 'swing', ArrowUp: 'swing', KeyW: 'swing' },
      lv: lv, hood: hood, round: 0, combo: 0, bestCombo: 0, points: 0, catches: 0, perfects: 0, results: [],
      width: FG.ringWidth(lv, hood), speed: F.speed[lv - 1], msg: ''
    };
    newRound(g);
    g.input = function (name, down) { if (name !== 'swing' && name !== 'canvas') return; if (down) startSwing(g); else FG.release(g); };
    g.update = function (dt) { update(g, dt); };
    g.draw = function (x, t) { draw(x, g, t); };
    PT.frame({ id: 'falconry', title: 'Falconry with ' + F.name, game: g,
      intro: 'Hold to swing the lure, then <b>let go</b> when ' + F.name + ' flies into the <b>glowing ring</b>. ' + F.rounds + ' rounds; catches in a row make a combo.',
      status: 'Round 1 of ' + F.rounds + ' — hold to swing the lure.',
      buttons: [{ name: 'swing', label: 'Hold: swing the lure · let go: call her', hold: true, cls: 'primary' }],
      keysNote: 'Keyboard: hold <kbd>Space</kbd>. Mouse or finger: hold the big button or the picture. <kbd>Esc</kbd> stops (nothing is lost).' });
    return g;
  };
  function newRound(g) {
    g.phase = 'circle'; g.swinging = false; g.power = 0; g.wait = 0;
    g.ang = Math.random() * TAU; g.travel = 0;
    g.ring = g.ang + Math.PI * (0.7 + Math.random() * 0.8);       // at least a third of a lap away
    g.lure = { x: 120, y: 108 };
  }
  function startSwing(g) {
    if (g.phase !== 'circle') return;
    g.swinging = true;
    OD.Audio.play('lure');
  }
  /* letting go: is she in the ring? (forceAng: the self-test picks the moment) */
  FG.release = function (g, forceAng) {
    if (!g || g.phase !== 'circle' || (!g.swinging && forceAng === undefined)) return null;
    g.swinging = false;
    if (forceAng === undefined && g.power < F.swingNeed) { g.msg = 'Swing a little longer, then let go.'; PT.status(g.msg); g.power = 0; return 'weak'; }
    if (forceAng !== undefined) g.ang = forceAng;
    var d = wrap(g.ang - g.ring), half = g.width / 2, hit = Math.abs(d) <= half, perfect = hit && Math.abs(d) <= half * F.perfect;
    g.target = { x: g.lure.x, y: g.lure.y - 6 }; g.from = FG.point(g.ang); g.wait = 0;
    if (hit) {
      g.combo = Math.min(3, g.combo + 1); g.bestCombo = Math.max(g.bestCombo, g.combo);
      var pts = (perfect ? F.points.perfect : F.points.good) * g.combo;
      g.points += pts; g.catches++; if (perfect) g.perfects++;
      g.phase = 'dive'; g.results.push(perfect ? 'perfect' : 'good');
      g.msg = (perfect ? 'Perfect! ' : 'Caught! ') + F.name + ' stoops to the lure. +' + pts + (g.combo > 1 ? ' (combo x' + g.combo + ')' : '');
      OD.Audio.play('falconCry');
    } else {
      g.combo = 0; g.phase = 'miss'; g.results.push('miss');
      g.msg = (d < 0 ? 'A little early' : 'A little late') + ' — she sweeps past the lure. Next time!';
      OD.Audio.play('flap');
    }
    PT.status(g.msg);
    return hit ? (perfect ? 'perfect' : 'good') : 'miss';
  };
  function update(g, dt) {
    if (g.phase === 'circle') {
      g.ang += g.speed * dt; g.travel += g.speed * dt;
      if (g.swinging) g.power = Math.min(1, g.power + dt / F.swingTime); else g.power = Math.max(0, g.power - dt * 0.9);
      if (g.travel > F.laps * TAU) {         // nobody called her: she lands, round over
        g.combo = 0; g.phase = 'miss'; g.results.push('miss'); g.wait = 0; g.from = FG.point(g.ang); g.target = { x: 200, y: 112 };
        g.msg = F.name + ' lands on the sand and waits. Call her when she is in the ring!'; PT.status(g.msg);
      }
      return;
    }
    g.wait += dt;
    if (g.wait >= 1.3) {
      g.round++;
      if (g.round >= F.rounds) return finish(g);
      newRound(g);
      PT.status('Round ' + (g.round + 1) + ' of ' + F.rounds + ' — hold to swing the lure.');
    }
  }
  function finish(g) {
    var s = S(), P = PT.get(s), fc = P.falcon, before = fc.level;
    fc.sessions++; fc.xp += F.xpPerSession + g.catches * F.xpPerCatch;
    fc.level = Math.max(fc.level, FG.levelFor(fc.xp));
    if (s.world && s.world.falcon) s.world.falcon.level = fc.level;       // the v1.4 records page shows the same level
    var coins = Math.round(F.coinsBase + g.points * F.coinsPerPoint), paid = PT.pay('falconry', function () { s.coins += coins; OD.Game.stat('earned', coins); });
    PT.played('falconry'); PT.setBest('falconry', g.points);
    var perchNew = false;
    if (fc.level >= 5 && !fc.perch) { fc.perch = true; perchNew = true; }
    g.coins = paid ? coins : 0; g.levelUp = fc.level > before; g.perchNew = perchNew;
    OD.Audio.play(g.catches ? 'ptWin' : 'ptFinish');
    PT.finish(g, 'You caught ' + g.catches + ' of ' + F.rounds + ' (' + g.points + ' points, best combo x' + g.bestCombo + '). ' +
      (paid ? '<b>+' + coins + ' coins.</b> ' : OD.t('ptOnceDay') + ' ') + (g.levelUp ? '<b>' + F.name + ' is now level ' + fc.level + '!</b> ' : 'Training: ' + fc.xp + ' xp. ') +
      (perchNew ? '<b>Level 5! Uncle Saeed builds a falcon perch by your tent.</b>' : ''), true);
  }

  /* ---------------- drawing ---------------- */
  function draw(x, g, t) {
    D.sky(x, '#f0b878', '#f6e0b0', 100);
    D.r(x, 180, 14, 10, 10, '#fff2c0'); D.r(x, 178, 16, 14, 6, '#fff2c0');                 // the sun
    x.fillStyle = '#e8c08a'; for (var i = 0; i < 240; i += 4) x.fillRect(i, 92 + Math.round(Math.sin(i / 23) * 5), 4, 40);   // far dunes
    x.fillStyle = '#dcae70'; for (i = 0; i < 240; i += 4) x.fillRect(i, 104 + Math.round(Math.sin(i / 17 + 2) * 4), 4, 40);
    D.r(x, 0, 118, 240, 17, '#d4a464');
    for (i = 0; i < 240; i += 16) D.r(x, i + ((i / 16) % 2) * 6, 124, 5, 1, '#c09050');
    // palms of the oasis far behind
    [[18, 98], [34, 101]].forEach(function (p) { D.r(x, p[0], p[1] - 14, 2, 14, '#8a6a40'); D.r(x, p[0] - 5, p[1] - 17, 12, 3, '#5f8a3a'); D.r(x, p[0] - 3, p[1] - 19, 8, 2, '#4f7a2e'); });
    // the perch with its red pennant
    D.r(x, 204, 98, 2, 20, '#5a3418'); D.r(x, 199, 96, 12, 3, '#7a4a26'); D.r(x, 212, 90, 1, 28, '#5a3418'); D.r(x, 213, 90, 6, 4, '#b8322a');
    // the glowing ring
    var rp = FG.point(g.ring), rr = Math.max(8, Math.round(g.width * F.circle.rx * 0.55)), pulse = 0.5 + 0.5 * Math.sin(t * 6);
    if (g.phase === 'circle') {
      x.strokeStyle = 'rgba(255,240,150,' + (0.45 + 0.4 * pulse).toFixed(2) + ')'; x.lineWidth = 2; x.beginPath(); x.ellipse(rp.x, rp.y, rr, rr * 0.7, 0, 0, TAU); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1; x.beginPath(); x.ellipse(rp.x, rp.y, rr * F.perfect, rr * 0.7 * F.perfect, 0, 0, TAU); x.stroke();
      // her circle, faintly
      x.strokeStyle = 'rgba(120,80,40,0.18)'; x.setLineDash([2, 4]); x.beginPath(); x.ellipse(F.circle.cx, F.circle.cy, F.circle.rx, F.circle.ry, 0, 0, TAU); x.stroke(); x.setLineDash([]);
    }
    // the falconer (your farmer, seen from behind) with the lure on its cord
    if (OD.Art.player) { x.save(); OD.Art.player(x, 120, 132, 'up', -1, null, 0); x.restore(); }
    var hand = { x: 127, y: 104 };
    if (g.phase === 'circle' && g.swinging) { var la = t * 11; g.lure = { x: hand.x + Math.cos(la) * 12, y: hand.y - 6 + Math.sin(la) * 5 }; }
    else if (g.phase === 'circle') g.lure = { x: hand.x + 2, y: hand.y + 8 };
    x.strokeStyle = '#3a2414'; x.lineWidth = 1; x.beginPath(); x.moveTo(hand.x, hand.y); x.lineTo(g.lure.x, g.lure.y); x.stroke();
    D.r(x, g.lure.x - 2, g.lure.y - 1, 4, 3, '#6a4a2e'); D.r(x, g.lure.x - 1, g.lure.y - 2, 2, 1, '#e8dcc0');
    // Sahm
    if (g.phase === 'circle') { var fp = FG.point(g.ang); AP.falconFlying(x, Math.round(fp.x), Math.round(fp.y), 2, t, Math.sin(g.ang) > 0 ? -1 : 1); }
    else {
      var k = Math.min(1, g.wait / 0.55), fx = g.from.x + (g.target.x - g.from.x) * k, fy = g.from.y + (g.target.y - g.from.y) * k;
      if (g.phase === 'dive' && k >= 1) AP.falconPerched(x, Math.round(g.lure.x), Math.round(g.lure.y + 1), 1, t, false);
      else if (g.phase === 'miss') { var mx = g.from.x + (g.wait * 90) * (g.from.x < 120 ? 1 : -1); AP.falconFlying(x, Math.round(mx), Math.round(g.from.y - g.wait * 20), 2, t, g.from.x < 120 ? 1 : -1); }
      else AP.falconFlying(x, Math.round(fx), Math.round(fy), 2, t, g.target.x > g.from.x ? 1 : -1);
    }
    // the swing meter
    D.t(x, 'SWING', 6, 112, '#3a2414', 6); D.bar(x, 6, 120, 50, 7, g.power, g.power >= F.swingNeed ? '#5fae55' : '#e8b04a');
    D.r(x, 6 + Math.round(F.swingNeed * 48), 119, 1, 9, '#3a2414');
    // combo meter
    D.t(x, 'COMBO', 6, 4, '#3a2414', 6);
    for (i = 0; i < 3; i++) { D.r(x, 6 + i * 11, 13, 9, 7, '#3a2414'); D.r(x, 7 + i * 11, 14, 7, 5, i < g.combo ? '#f2c040' : '#9a7a50'); }
    D.t(x, 'x' + Math.max(1, g.combo), 42, 13, '#3a2414', 7);
    D.t(x, 'Round ' + Math.min(F.rounds, g.round + 1) + '/' + F.rounds + '   ' + g.points + ' pts', 6, 24, '#3a2414', 6);
    // her card: level 1-5
    D.card(x, 176, 3, 60, 30);
    AP.falconPerched(x, 186, 28, 1, t, g.hood && g.phase === 'done');
    D.t(x, F.name.toUpperCase(), 196, 6, '#3a2414', 6); D.t(x, 'Level ' + g.lv, 196, 14, '#7a4a26', 6);
    for (i = 0; i < 5; i++) D.r(x, 196 + i * 7, 24, 5, 4, i < g.lv ? '#f2c040' : '#c8b08a');
  }
})(window.OD);
