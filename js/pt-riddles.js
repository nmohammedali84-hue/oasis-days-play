/* Oasis Days — v1.9 pastime 4: MAJLIS RIDDLES, from day 5, evenings 18:30-21:30 in the majlis
 * (the red rug in the Souq Village), with dates and gahwa. Grandmother Shamsa, the elder, now
 * lives in the oasis and asks one riddle a night (our own riddles, in the traditional style):
 * 3 answers and a gentle hint. A wrong answer gets a kind hint and a second try.
 * Right answers raise friendship with the friends sitting in the majlis, pay a few coins, and
 * the 1st, 3rd, 5th and 7th bring an old map piece (which opens Old Treasures).
 * Numbers and riddles: OD.MAJLIS2 and OD.RIDDLES2. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, UI = OD.UI, M = OD.MAJLIS2, btn = UI.btn, World = OD.World;
  function S() { return OD.Game.state; }
  function esc(x) { return OD.esc(String(x)); }
  var $ = function (id) { return document.getElementById(id); };
  var RG = PT.games.riddles = {};
  RG.why = function (s) {
    var h = s.minute / 60, P = PT.get(s);
    if (s.area !== 'village') return 'Grandmother Shamsa sits in the majlis of the Souq Village in the evening.';
    if (h < M.hours[0] || h >= M.hours[1]) return 'Riddles are for the evening: come to the majlis between 18:30 and 21:30.';
    if (P.riddles.night === s.day) return 'You heard tonight\'s riddle. Come back tomorrow evening.';
    return '';
  };

  /* Grandmother Shamsa comes to the majlis every evening once the riddles have opened
   * (on her "storyteller" days she still sits there all day and tells stories) */
  var present0 = World.present, entry0 = World.entry;
  World.present = function (s, id) {
    if (id === 'storyteller' && PT.unlocked('riddles', s)) return true;
    return present0.apply(this, arguments);
  };
  World.entry = function (s, id, hour) {
    var e = entry0.apply(this, arguments);
    if (id === 'storyteller' && World.todayEvent(s) !== 'storyteller' && !(hour >= 18 && hour < 22)) return { area: 'village', x: 7, y: 11, act: 'home' };
    return e;
  };

  /* tonight's riddle: the next one not solved yet (the same one all night) */
  RG.pick = function (s) {
    var P = PT.get(s), R = P.riddles, L = OD.RIDDLES2;
    if (R.idx >= 0 && R.pickDay === s.day) return R.idx;
    var start = (R.idx + 1) % L.length;
    for (var k = 0; k < L.length; k++) { var i = (start + k) % L.length; if (!R.solved[L[i].id]) { R.idx = i; R.pickDay = s.day; return i; } }
    R.idx = start; R.pickDay = s.day; return start;            // all solved: they come round again
  };
  RG.cur = null;
  RG.open = function () {
    var s = S(), i = RG.pick(s), q = OD.RIDDLES2[i];
    RG.cur = { i: i, q: q, tries: 0, hint: false, done: false, wrong: {} };
    OD.Audio.play('pour');
    render('<b>Grandmother Shamsa</b> pours you a little gahwa and pushes the plate of dates closer. "Listen well, child…"');
  };
  function render(note) {
    var C = RG.cur, q = C.q;
    var answers = q.a.map(function (a, k) { return btn('ptans', '', 'pt-big', k, C.done || C.wrong[k], null, a); }).join('');
    UI.open('ptriddle', '<h2>The majlis — tonight\'s riddle</h2><canvas id="pt-majlis" width="480" height="150"></canvas>' +
      '<div class="talk small-talk">' + UI.portrait('storyteller') + '<p class="riddle-q">“' + esc(q.q) + '”</p></div>' +
      '<p class="sub" id="pt-status">' + (note || '') + '</p><div class="col pt-answers">' + answers + '</div>' +
      '<div class="row">' + (C.done ? btn('close', 'ok', 'primary') : btn('pthint', '', '', null, C.hint, null, C.hint ? 'Hint given' : 'A gentle hint')) + '</div>');
    var cv = $('pt-majlis'); if (cv) drawMajlis(cv.getContext('2d'), OD.Game.time);
  }
  RG.hint = function () { var C = RG.cur; if (!C || C.done) return; C.hint = true; render('Grandmother Shamsa smiles: "' + esc(C.q.hint) + '"'); };
  /* answer k; returns 'right' | 'again' | 'told' */
  RG.answer = function (k) {
    var C = RG.cur, s = S(), P = PT.get(s), R = P.riddles; if (!C || C.done) return null;
    k = +k; C.tries++;
    if (k !== C.q.ok && C.tries < 2) {
      C.wrong[k] = true; C.hint = true;
      OD.Audio.play('talk');
      render('"Not quite, but a good thought." She leans closer: "' + esc(C.q.hint) + '" Try once more.');
      return 'again';
    }
    C.done = true; R.night = s.day; R.tries++;
    var right = k === C.q.ok, clean = right && C.tries === 1 && !C.hint, msg, piece = false;
    var coins = right ? (clean ? M.coins : M.coinsHint) : M.coinsTry, pts = right ? (clean ? M.friendship : M.friendshipHint) : 0;
    var paid = PT.pay('riddles', function () { s.coins += coins; OD.Game.stat('earned', coins); });
    var friends = [];
    if (right) {
      R.right++; R.solved[C.q.id] = s.day;
      ['saeed', 'khalfan', 'obaid', 'juma', 'hessa', 'rashid'].forEach(function (id) { var p = World.where(id); if (p && p.area === 'village' && p.act === 'majlis' && p.visible) friends.push(id); });
      if (!friends.length) friends = ['saeed'];
      friends.forEach(function (id) { World.addPts(s, id, pts); });
      if (M.mapOn.indexOf(R.right) >= 0 && P.maps.pieces < OD.TREASURE2.finds.length) { P.maps.pieces++; P.maps.shovel = true; piece = true; }
      if (s.world) s.world.records.riddles++;
    }
    PT.played('riddles'); PT.setBest('riddles', R.right);
    msg = right ? (clean ? '"Well answered!" Everyone nods. ' : '"There — you found it." ') : 'She laughs kindly: "It was ' + esc(C.q.a[C.q.ok].toLowerCase()) + '. We will try another riddle another night." ';
    msg += (paid ? '+' + coins + ' coins. ' : '') + (right ? 'Friendship +' + pts + ' with ' + friends.map(function (id) { return OD.PEOPLE[id].name; }).join(', ') + '. ' : '');
    if (piece) msg += '<b>She presses something old and folded into your hand: an old map piece (' + P.maps.pieces + '/' + OD.TREASURE2.finds.length + ')!</b>';
    C.right = right; C.piece = piece;
    OD.Audio.play(right ? 'ptWin' : 'ptFinish');
    if (OD.Save) OD.Save.request('pastime');
    render(msg);
    return right ? 'right' : 'told';
  };

  /* a little picture of the majlis: cushions, the dallah, cups and a plate of dates, a lantern */
  function drawMajlis(g, t) {
    var D = PT.D, AP = OD.ArtPT;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    D.sky(g, '#1c1a3a', '#4a3050', 75);
    for (var i = 0; i < 26; i++) D.r(g, (i * 37) % 240, (i * 17) % 40, 1, 1, 'rgba(255,250,220,0.8)');
    D.r(g, 0, 40, 240, 35, '#8e2a22'); D.r(g, 0, 40, 240, 2, '#e6d6b0');
    for (i = 0; i < 12; i++) { D.r(g, i * 20 + 2, 30, 16, 10, i % 2 ? '#2a8c8a' : '#d9a441'); D.r(g, i * 20 + 2, 30, 16, 1, 'rgba(255,255,255,0.4)'); }
    D.r(g, 80, 50, 80, 14, '#c08a50'); D.r(g, 80, 50, 80, 1, '#e8b878');            // the tray
    AP.dallah(g, 100, 62, 1);
    [112, 120, 128].forEach(function (x) { D.r(g, x, 58, 4, 4, '#f3f0e6'); D.r(g, x, 58, 4, 1, '#d9a441'); });
    D.r(g, 136, 56, 18, 6, '#e8e0d0'); [[138, 55], [142, 54], [146, 55], [150, 54], [140, 57], [146, 57]].forEach(function (p) { D.r(g, p[0], p[1], 3, 2, '#8a3a14'); D.r(g, p[0], p[1], 1, 1, '#c06a2a'); });
    var fl = Math.sin(t * 7) > 0 ? 1 : 0;                                            // the lantern
    D.r(g, 20, 14, 1, 10, '#3a2a1a'); D.r(g, 16, 24, 9, 12, '#a8742a'); D.r(g, 18, 26, 5, 8, fl ? '#fff2a0' : '#ffd860');
    g.fillStyle = 'rgba(255,220,120,0.12)'; g.beginPath(); g.arc(20, 30, 26, 0, 7); g.fill();
    for (i = 0; i < 3; i++) { var sy = 47 - ((t * 8 + i * 5) % 14); D.r(g, 99 + Math.sin(t * 2 + i) * 2, sy, 1, 1, 'rgba(255,255,255,0.5)'); }   // steam
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  RG.drawMajlis = drawMajlis;

  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    if (a === 'ptans') { RG.answer(arg); return true; }
    if (a === 'pthint') { RG.hint(); return true; }
    return click0 ? click0(a, arg) : false;
  };
})(window.OD);
