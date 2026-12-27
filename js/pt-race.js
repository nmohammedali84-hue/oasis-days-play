/* Oasis Days — v1.9 pastime 2: the CAMEL RACE on the sand track outside the oasis.
 * From day 7, Fridays 15:00-19:00, at the race board in the Souq Village.
 * Ride your camel against three villager camels. Tap LEFT and RIGHT in turn, in time with the
 * drum, to keep her pace (the same side twice makes her stumble). Every tap costs stamina;
 * if it runs out she is tired for a moment, so rhythm beats mashing. DASH on the straight
 * parts. A happy, well-fed camel with hearts gets a small bonus (up to +6%).
 * Prizes (once a day): 1st/2nd/3rd coins and a trophy for the shelf in your tent; 4th a small
 * thank-you. Numbers: OD.RACE2. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, D = PT.D, R = OD.RACE2;
  function S() { return OD.Game.state; }
  var RG = PT.games.race = {};
  RG.why = function (s) {
    var h = s.minute / 60, P = PT.get(s);
    if (OD.weekday(s.day) !== R.day) return 'The race is on Fridays (today is ' + OD.weekday(s.day) + ').';
    if (s.area !== R.spot.area) return 'Go to the race board in the Souq Village.';
    if (h < R.hours[0] || h >= R.hours[1]) return 'The race starts at 15:00 (until 19:00).';
    return '';
  };
  /* the camel's bonus: happy, fed today (food from your farm) and hearts */
  RG.bonus = function (s) {
    var c = s.camel, b = R.bonus;
    return b.happy * Math.max(0, Math.min(100, c.happiness)) / 100 + (c.fedDay === s.day ? b.fed : 0) + b.affection * Math.min(1, (c.affection || 0) / 5);
  };
  RG.straight = function (pos) { return R.straights.some(function (z) { return pos >= z[0] && pos < z[1]; }); };

  RG.open = function () {
    var s = S(), c = s.camel;
    var g = {
      keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'dash', ArrowUp: 'dash', KeyW: 'dash', Enter: 'dash' },
      name: c.name, bonus: RG.bonus(s), count: 2.4, clock: 0, time: 0,
      pos: [0, 0, 0, 0], pace: 0, stamina: 100, tired: 0, dashT: 0, lastSide: '', taps: 0, goodTaps: 0, stumbles: 0, dashes: 0,
      order: [], rival: R.rivals.map(function (r) { return { speed: r.speed * (0.97 + Math.random() * 0.06), ph: Math.random() * 6 }; }), msg: '', after: 0
    };
    g.input = function (name, down, pos) {
      if (!down) return;
      if (name === 'canvas') name = pos && pos.y < 40 ? 'dash' : (pos && pos.x < PT.W / 2 ? 'left' : 'right');
      if (name === 'dash') RG.dash(g); else RG.tap(g, name);
    };
    g.update = function (dt) { update(g, dt); };
    g.draw = function (x, t) { draw(x, g, t); };
    PT.frame({ id: 'race', title: 'Camel race — Friday on the sand track', game: g,
      intro: 'Tap <b>left</b> and <b>right</b> in turn, in time with the drum. Watch her <b>stamina</b>. <b>Dash</b> on the straight parts (green).' + (g.bonus > 0.001 ? ' Her care gives a bonus of +' + Math.round(g.bonus * 100) + '%.' : ''),
      status: 'Ready…',
      buttons: [{ name: 'left', label: '◀ Left' }, { name: 'dash', label: 'Dash!', cls: 'primary' }, { name: 'right', label: 'Right ▶' }],
      keysNote: 'Keyboard: <kbd>←</kbd> <kbd>→</kbd> (or <kbd>A</kbd> <kbd>D</kbd>) in turn, <kbd>Space</kbd> to dash. Touch: the three buttons, or tap the left / right half of the track. <kbd>Esc</kbd> stops.' });
    OD.Audio.play('cheer');
    return g;
  };
  /* one tap; the self-test can say whether it was on the beat */
  RG.tap = function (g, side, onBeat) {
    if (g.count > 0 || g.done || (side !== 'left' && side !== 'right')) return null;
    var ph = g.clock % R.beat, off = Math.min(ph, R.beat - ph), inBeat = onBeat !== undefined ? onBeat : off <= R.beatWindow, kind;
    if (side === g.lastSide) { g.pace += R.paceStumble; g.stumbles++; kind = 'stumble'; g.msg = 'Same side twice — she stumbles! Left, right, left, right.'; }
    else { g.pace += inBeat ? R.paceGood : R.paceOff; kind = inBeat ? 'good' : 'off'; if (inBeat) g.goodTaps++; }
    g.lastSide = side; g.taps++;
    g.stamina -= R.tapCost;
    if (g.stamina <= 0) { g.stamina = 0; g.tired = R.tiredFor; g.msg = g.name + ' is out of breath! Slow, steady taps.'; }
    if (g.tired > 0) g.pace = Math.min(g.pace, R.tiredPace);
    g.pace = Math.max(0, Math.min(1, g.pace));
    OD.Audio.play(kind === 'good' ? 'hoof' : 'step');
    return kind;
  };
  RG.dash = function (g) {
    if (g.count > 0 || g.done || g.dashT > 0) return false;
    if (!RG.straight(g.pos[0])) { g.msg = 'Save the dash for a straight part (green).'; return false; }
    if (g.stamina < R.dash.cost) { g.msg = 'Not enough stamina to dash.'; return false; }
    g.stamina -= R.dash.cost; g.dashT = R.dash.time; g.dashes++; g.msg = 'Dash!';
    OD.Audio.play('camel');
    return true;
  };
  RG.speed = function (g) { return (R.baseSpeed + g.pace * R.paceSpeed) * (1 + g.bonus) + (g.dashT > 0 ? R.dash.speed : 0); };
  function update(g, dt) {
    if (g.count > 0) {
      var c0 = Math.ceil(g.count); g.count -= dt;
      if (Math.ceil(g.count) !== c0) OD.Audio.play(g.count <= 0 ? 'cheer' : 'click');
      PT.status(g.count > 0 ? 'Ready… ' + Math.ceil(g.count) : 'Go!');
      return;
    }
    g.clock += dt; g.time += dt;
    g.pace = Math.max(0, g.pace - R.paceDecay * dt);
    g.stamina = Math.min(100, g.stamina + R.staminaRegen * dt);
    if (g.tired > 0) { g.tired -= dt; g.pace = Math.min(g.pace, R.tiredPace); }
    if (g.dashT > 0) g.dashT -= dt;
    var warm = Math.min(1, g.time / 2);
    for (var i = 0; i < 4; i++) {
      if (g.order.indexOf(i) >= 0) continue;
      var v = i === 0 ? RG.speed(g) : g.rival[i - 1].speed * warm * (1 + 0.04 * Math.sin(g.time * 0.8 + g.rival[i - 1].ph));
      g.pos[i] = Math.min(R.length, g.pos[i] + v * dt);
      if (g.pos[i] >= R.length) g.order.push(i);
    }
    if (g.order.indexOf(0) >= 0) {
      g.after += dt;
      if (g.order.length === 4 || g.after > 4) {
        for (i = 1; i < 4; i++) if (g.order.indexOf(i) < 0) g.order.push(i);
        return finish(g);
      }
    }
    PT.status(g.msg || 'Left, right, left, right — keep to the drum.');
  }
  RG.place = function (g) { var me = g.pos[0], ahead = 0; for (var i = 1; i < 4; i++) if (g.pos[i] > me || (g.order.indexOf(i) >= 0 && g.order.indexOf(i) < g.order.indexOf(0))) ahead++; return g.order.indexOf(0) >= 0 ? g.order.indexOf(0) + 1 : ahead + 1; };
  function finish(g) {
    var s = S(), P = PT.get(s), place = g.order.indexOf(0) + 1, prize = R.prizes[place - 1];
    g.done = true; g.place = place;
    var paid = PT.pay('race', function () {
      s.coins += prize; OD.Game.stat('earned', prize);
      if (place <= 3) P.race.trophies.push({ day: s.day, place: place });
      if (place === 1) { P.race.wins++; if (s.world) { s.world.records.raceWins++; s.world.trophies.push({ day: s.day, place: 1 }); } }
    });
    P.race.races++; if (s.world) { s.world.records.races++; s.world.raceDay = s.day; s.world.records.raceBest = s.world.records.raceBest ? Math.min(s.world.records.raceBest, place) : place; }
    PT.played('race'); PT.setBest('race', place, true);
    s.camel.happiness = Math.min(100, s.camel.happiness + 5);
    g.prize = paid ? prize : 0;
    OD.Audio.play(place === 1 ? 'ptWin' : 'ptFinish'); setTimeout(function () { OD.Audio.play('cheer'); }, 400);
    PT.finish(g, g.name + ' finished <b>' + ['1st', '2nd', '3rd', '4th'][place - 1] + '</b> in ' + g.time.toFixed(1) + ' s! ' +
      (paid ? '<b>+' + prize + ' coins' + (place <= 3 ? ' and a ' + R.trophies[place - 1].toLowerCase() + ' for your shelf' : '') + '.</b>' : OD.t('ptOnceDay')) +
      ' (' + g.goodTaps + ' taps in rhythm, ' + g.dashes + ' dashes' + (g.stumbles ? ', ' + g.stumbles + ' stumbles' : '') + ')', true);
  }

  /* ---------------- drawing: a side view that follows your camel ---------------- */
  var LANES = [126, 109, 92, 75];       // your camel runs in front
  function draw(x, g, t) {
    var cam = g.pos[0] - 70, W = PT.W;
    D.sky(x, '#f4c48a', '#f7e6bc', 60);
    x.fillStyle = '#ecc890'; for (var i = 0; i < W; i += 4) x.fillRect(i, 44 + Math.round(Math.sin((i + cam * 0.2) / 21) * 4), 4, 20);    // far dunes (slow)
    if (cam < 60) [[10, 52], [26, 54], [40, 51]].forEach(function (p) { var px = p[0] - cam * 0.5; D.r(x, px, p[1] - 12, 2, 12, '#8a6a40'); D.r(x, px - 5, p[1] - 15, 12, 3, '#5f8a3a'); });   // the oasis behind you
    // the track: green straights (dash), darker bends
    D.r(x, 0, 60, W, 75, '#e2bc80');
    for (var m = Math.floor(cam / 10) * 10; m < cam + W + 10; m += 10) {
      var sx = Math.round(m - cam), str = RG.straight(m);
      D.r(x, sx, 62, 10, 3, str ? '#7fbf6a' : '#c08a50');
      if (m % 50 === 0) { D.r(x, sx, 58, 1, 6, '#5a3418'); D.t(x, m + 'm', sx + 2, 56, '#7a5530', 5); }
    }
    for (i = 0; i < 4; i++) D.r(x, 0, LANES[i] + 3, W, 1, 'rgba(160,110,60,0.35)');
    // the finish: chequered line and the cheering crowd
    var fx = Math.round(R.length - cam);
    if (fx < W + 20) {
      for (var y = 64; y < 135; y += 4) { D.r(x, fx, y, 2, 2, '#ffffff'); D.r(x, fx + 2, y + 2, 2, 2, '#ffffff'); D.r(x, fx + 2, y, 2, 2, '#2a1a10'); D.r(x, fx, y + 2, 2, 2, '#2a1a10'); }
      for (i = 0; i < 9; i++) { var hop = Math.sin(t * 9 + i) > 0.3 ? 1 : 0; D.r(x, fx + 8 + i * 6, 46 - hop, 4, 7, ['#efe6d4', '#2c2c38', '#b8322a', '#efe6d4', '#5a3a5e'][i % 5]); D.r(x, fx + 9 + i * 6, 43 - hop, 2, 3, '#c08458'); }
    }
    // the camels (back ones first)
    for (var k = 3; k >= 0; k--) {
      var cx = Math.round(g.pos[k] - cam + 30), cy = LANES[k], fin = g.order.indexOf(k) >= 0, frame = fin || g.count > 0 ? 0 : Math.floor(t * (k === 0 ? 6 + g.pace * 8 : 10) + k) % 4;
      // the camel sprites are drawn at their own pixel size (half the size of the track's pixels), so four lanes fit
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
      OD.Art.camel(x, cx * 2, cy * 2, 'right', frame, { moving: !fin && g.count <= 0, t: t, blanket: k === 0 ? '#a8322a' : R.rivals[k - 1].color });
      x.restore();
      D.t(x, k === 0 ? g.name : R.rivals[k - 1].name, cx - 16, cy - 12, k === 0 ? '#a8322a' : '#5a3418', 5, 'right');
      if (k === 0 && g.dashT > 0) for (var dd = 0; dd < 3; dd++) D.r(x, cx - 16 - dd * 6, cy - 8 + dd * 3, 4, 1, '#fff6d0');
      if (k === 0 && g.tired > 0) D.t(x, 'puff…', cx + 10, cy - 24, '#5a3418', 5);
    }
    // the top bar: the whole track with everyone on it
    D.r(x, 4, 4, W - 8, 7, '#3a2414');
    R.straights.forEach(function (z) { D.r(x, 5 + z[0] / R.length * (W - 10), 5, (z[1] - z[0]) / R.length * (W - 10), 5, '#7fbf6a'); });
    for (k = 3; k >= 0; k--) D.r(x, 4 + g.pos[k] / R.length * (W - 10), 3, 3, 9, k === 0 ? '#ff4a3a' : R.rivals[k - 1].color);
    // stamina and pace, your place, the drum
    D.t(x, 'STAMINA', 4, 15, '#3a2414', 5); D.bar(x, 4, 22, 56, 6, g.stamina / 100, g.tired > 0 ? '#c8463a' : '#4aa8d8');
    D.t(x, 'PACE', 66, 15, '#3a2414', 5); D.bar(x, 66, 22, 56, 6, g.pace, '#e8b04a');
    D.t(x, ['1st', '2nd', '3rd', '4th'][RG.place(g) - 1], W - 6, 14, '#3a2414', 10, 'right');
    var ph = (g.clock % R.beat) / R.beat, beat = ph < 0.18 || ph > 0.9, next = g.lastSide === 'left' ? 'right' : 'left';
    D.r(x, 140, 15, 16, 14, '#3a2414'); D.r(x, 141, 16, 14, 12, beat ? '#f2c040' : '#a8742a'); D.r(x, 145, 19, 6, 6, beat ? '#fff6c0' : '#d9a441');
    D.t(x, '◀', 128, 17, next === 'left' ? '#b8322a' : 'rgba(60,40,20,0.3)', 9); D.t(x, '▶', 160, 17, next === 'right' ? '#b8322a' : 'rgba(60,40,20,0.3)', 9);
    if (g.count > 0) { D.r(x, 90, 70, 60, 30, 'rgba(58,36,20,0.75)'); D.t(x, String(Math.ceil(g.count)), 120, 74, '#fff6c0', 20, 'center'); }
  }
})(window.OD);
