/* Oasis Days — v1.9 "Oasis Pastimes": the rules every pastime shares.
 *   - what is saved (state.pastimes) and how older saves are read
 *   - unlocking step by step, and the villager who announces each new pastime
 *   - "is it open now, here?" and the reward that is paid only once a day
 *   - the places in the world (falcon perch, race board, frying stand, majlis, farm perch)
 *   - the mini-game window: a pixel canvas, big buttons that can be held, keyboard, mouse, touch
 *   - the Journal's Pastimes page and the shelf in your tent (museum, trophies, badge)
 * Numbers and texts: data-pastimes.js. Each pastime: pt-*.js. Art: art-pastimes.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, T = UI.T, btn = UI.btn, TS = OD.TILE;
  var $ = function (id) { return document.getElementById(id); };
  function S() { return OD.Game.state; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function esc(x) { return OD.esc(String(x)); }
  function hour(s) { return (s || S()).minute / 60; }

  var PT = OD.Pastimes = {
    games: {},              // each pt-*.js registers itself here: { open(), why(s) }
    game: null,             // the mini-game running now
    auto: !/[?&]selftest\b/.test(location.search),   // announcements pop up by themselves (not during the self-test)
    waitT: 0
  };

  /* ================= saved state ================= */
  PT.defaults = function () {
    return {
      seen: {},             // id -> day it was announced
      paid: {},             // id -> the last day its reward was paid (once a day)
      best: {},             // id -> best score
      plays: {},            // id -> times played
      falcon: { level: 1, xp: 0, perch: false, sessions: 0 },
      race: { trophies: [], races: 0, wins: 0 },
      traders: {},          // trader id -> { deals, rapport, style }
      riddles: { right: 0, night: 0, idx: -1, solved: {}, tries: 0 },
      maps: { pieces: 0, found: {}, shovel: false },
      luq: { plates: 0 }
    };
  };
  /* read (and clean) the pastimes part of a save; saves before v1.9 have none: they start
   * fresh, keeping the falcon level and the race trophies of the v1.4 activities */
  PT.read = function (d, s) {
    var p = PT.defaults(), w = s && s.world;
    if (w && w.falcon) { p.falcon.level = Math.max(1, Math.min(5, w.falcon.level | 0)); p.falcon.xp = OD.FALCON2.levelXp[p.falcon.level - 1]; }
    if (w && Array.isArray(w.trophies)) p.race.trophies = w.trophies.filter(function (t) { return t && typeof t.day === 'number'; }).map(function (t) { return { day: t.day, place: 1 }; }).slice(0, 40);
    if (w && w.records) { p.race.races = num(w.records.races, 0); p.race.wins = num(w.records.raceWins, 0); }
    if (!d || typeof d !== 'object') return p;
    ['seen', 'paid', 'best', 'plays'].forEach(function (k) { if (d[k] && typeof d[k] === 'object') Object.keys(d[k]).forEach(function (id) { if (OD.PASTIME[id]) p[k][id] = num(d[k][id], 0); }); });
    if (d.falcon) { p.falcon.level = Math.max(1, Math.min(5, num(d.falcon.level, 1) | 0)); p.falcon.xp = Math.max(0, num(d.falcon.xp, 0)); p.falcon.perch = !!d.falcon.perch; p.falcon.sessions = num(d.falcon.sessions, 0); }
    if (d.race) {
      if (Array.isArray(d.race.trophies)) p.race.trophies = d.race.trophies.filter(function (t) { return t && typeof t.day === 'number' && t.place >= 1 && t.place <= 3; }).map(function (t) { return { day: t.day, place: t.place | 0 }; }).slice(0, 40);
      p.race.races = num(d.race.races, p.race.races); p.race.wins = num(d.race.wins, p.race.wins);
    }
    if (d.traders && typeof d.traders === 'object') Object.keys(d.traders).forEach(function (id) {
      var x = d.traders[id]; if (!OD.HAGGLE2.traders[id] || !x) return;
      p.traders[id] = { deals: num(x.deals, 0), rapport: Math.max(-1, Math.min(3, num(x.rapport, 0))), style: /^(polite|firm|joke)$/.test(x.style) ? x.style : '' };
    });
    if (d.riddles) {
      var r = d.riddles;
      p.riddles = { right: num(r.right, 0), night: num(r.night, 0), idx: num(r.idx, -1), pickDay: num(r.pickDay, 0), tries: num(r.tries, 0), solved: {} };
      if (r.solved) Object.keys(r.solved).forEach(function (k) { if (OD.RIDDLES2.some(function (q) { return q.id === k; })) p.riddles.solved[k] = num(r.solved[k], 0); });
    }
    if (d.maps) {
      p.maps.pieces = Math.max(0, Math.min(OD.TREASURE2.finds.length, num(d.maps.pieces, 0) | 0));
      p.maps.shovel = !!d.maps.shovel || p.maps.pieces > 0;
      if (d.maps.found) OD.TREASURE2.finds.forEach(function (f) { if (d.maps.found[f.id]) p.maps.found[f.id] = num(d.maps.found[f.id], 1); });
    }
    if (d.luq) p.luq.plates = num(d.luq.plates, 0);
    return p;
  };
  PT.get = function (s) { s = s || S(); if (!s.pastimes) s.pastimes = PT.read(null, s); return s.pastimes; };

  /* saves: read state.pastimes back (older saves get the defaults above) */
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) {
    var s = from0.apply(this, arguments);
    if (s) s.pastimes = PT.read(d && d.pastimes, s);
    return s;
  };

  /* ================= unlocking and announcing ================= */
  PT.unlocked = function (id, s) {
    s = s || S(); var p = OD.PASTIME[id];
    if (!p || !s) return false;
    if (p.needsMap) return PT.get(s).maps.pieces > 0;
    return s.day >= p.unlockDay;
  };
  PT.pending = function (s) { s = s || S(); var P = PT.get(s); return OD.PASTIMES.filter(function (p) { return PT.unlocked(p.id, s) && !P.seen[p.id]; }); };
  /* a villager tells you about every pastime that opened (a short scene); returns the ids */
  PT.announce = function (s, then) {
    s = s || S();
    var list = PT.pending(s), P = PT.get(s), lines = [];
    if (!list.length) return [];
    list.forEach(function (p) {
      P.seen[p.id] = s.day;
      if (p.id === 'treasures') P.maps.shovel = true;
      p.lines.forEach(function (l) { lines.push([p.who, l]); });
    });
    OD.Audio.play('ptStart');
    UI.openScene(lines, list.length > 1 ? 'New pastimes: ' + list.map(function (p) { return p.name; }).join(', ') : OD.t('ptNew', { name: list[0].name }), then);
    if (OD.Save) OD.Save.request('pastime');
    UI.refreshHotbar();
    return list.map(function (p) { return p.id; });
  };
  /* announcements wait until you can move (not over the story, a fade or another window) */
  var update0 = OD.Game.update;
  OD.Game.update = function (dt) {
    update0.apply(this, arguments);
    var G = OD.Game;
    if (!PT.auto || G.mode !== 'play' || !G.state) return;
    if (!G.canMove()) { PT.waitT = 0; return; }
    PT.waitT += dt;
    if (PT.waitT > 1.2 && PT.pending(G.state).length) { PT.waitT = 0; PT.announce(G.state); }
  };

  /* ================= open now? paid today? ================= */
  /* '' when the pastime can be played right here, right now; otherwise why not (a gentle note) */
  PT.why = function (id, s) {
    s = s || S();
    var p = OD.PASTIME[id];
    if (!PT.unlocked(id, s)) return p.needsMap ? p.hint : OD.t('ptLocked', { d: p.unlockDay });
    var g = PT.games[id];
    return g && g.why ? g.why(s) : '';
  };
  PT.paidToday = function (id, s) { s = s || S(); return PT.get(s).paid[id] === s.day; };
  /* pay a reward only once a day: returns true when it was paid now */
  PT.pay = function (id, fn, s) {
    s = s || S(); var P = PT.get(s);
    if (P.paid[id] === s.day) return false;
    P.paid[id] = s.day;
    fn(s);
    if (OD.Save) OD.Save.request('pastime');
    return true;
  };
  PT.played = function (id, s) { var P = PT.get(s); P.plays[id] = (P.plays[id] || 0) + 1; };
  PT.setBest = function (id, v, lower, s) { var P = PT.get(s); if (P.best[id] === undefined || P.best[id] === 0 || (lower ? v < P.best[id] : v > P.best[id])) P.best[id] = v; return P.best[id]; };
  PT.start = function (id) {
    var why = PT.why(id);
    if (why) { UI.toast('plain', { t: why }, 'warn'); return false; }
    PT.games[id].open();
    return true;
  };

  /* ================= places in the world ================= */
  function isThursdayStand(s) { return PT.unlocked('luqaimat', s) && OD.weekday(s.day) === OD.LUQ.day; }
  /* the things pastimes add to the places: [{ id, area, x, y }] */
  PT.spots = function (s) {
    s = s || S(); var out = [];
    if (!s) return out;
    if (PT.unlocked('falconry', s)) out.push({ id: 'falconry', area: OD.FALCON2.spot.area, x: OD.FALCON2.spot.x, y: OD.FALCON2.spot.y });
    out.push({ id: 'race', area: OD.RACE2.spot.area, x: OD.RACE2.spot.x, y: OD.RACE2.spot.y });           // the race board was always there
    if (isThursdayStand(s)) out.push({ id: 'luqaimat', area: OD.LUQ.spot.area, x: OD.LUQ.spot.x, y: OD.LUQ.spot.y });
    if (PT.get(s).falcon.perch) out.push({ id: 'perch', area: OD.FALCON2.perchSpot.area, x: OD.FALCON2.perchSpot.x, y: OD.FALCON2.perchSpot.y });
    return out;
  };
  PT.spotAt = function (area, x, y, s) { var l = PT.spots(s); for (var i = 0; i < l.length; i++) if (l[i].area === area && l[i].x === x && l[i].y === y) return l[i]; return null; };
  /* you walk around them */
  Object.keys(OD.Areas).forEach(function (id) {
    var a = OD.Areas[id], solid0 = a.solid;
    a.solid = function (x, y) { return !!(OD.Game && OD.Game.state && OD.Game.mode === 'play' && PT.spotAt(id, x, y)) || solid0(x, y); };
  });
  function majlisTile(area, x, y) { var m = OD.VILLAGE_SPOTS.majlis; return area === 'village' && x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h; }
  PT.majlisTile = majlisTile;
  /* drawn in the world: Sahm's perch at the desert edge (and on your farm at level 5), the frying stand */
  var sprites0 = OD.World.sprites;
  OD.World.sprites = function (ctx, area, t, push) {
    sprites0.apply(this, arguments);
    var s = S(); if (!s || !OD.ArtPT) return;
    var h = hour(s), day = h >= OD.FALCON2.hours[0] && h < OD.FALCON2.hours[1] && !OD.Weather.is('sandstorm');
    PT.spots(s).forEach(function (sp) {
      if (sp.area !== area.id || sp.id === 'race') return;
      var X = sp.x * TS, Y = sp.y * TS;
      if (sp.id === 'falconry') push(Y + 14, function () { OD.ArtPT.perch(ctx, X, Y, t, day && !(PT.game && PT.game.id === 'falconry'), true); });
      if (sp.id === 'perch') push(Y + 14, function () { OD.ArtPT.perch(ctx, X, Y, t, true, false); });
      if (sp.id === 'luqaimat') push(Y + 14, function () { OD.ArtPT.fryStand(ctx, X, Y, t); });
    });
  };

  /* the label above the item bar: what Use will do */
  PT.hint = function (tg, t, item) {
    var s = S(), sp = PT.spotAt(s.area, tg.x, tg.y), G = OD.Game;
    if (item && item.kind === 'shovel' && !sp && PT.get(s).maps.shovel && PT.Treasure && PT.Treasure.diggable(s.area, tg.x, tg.y) && !G.pickupAt(tg.x, tg.y) && !G.camelNear()) return 'hintShovel';
    if (sp) return { falconry: 'hintFalcon', race: PT.unlocked('race', s) ? 'hintRace' : 'hintLook', luqaimat: 'hintLuq', perch: 'hintPerch' }[sp.id];
    if (majlisTile(s.area, tg.x, tg.y) && PT.unlocked('riddles', s) && !PT.games.riddles.why(s) && OD.World.todayEvent(s) !== 'storyteller') return 'hintRiddle';
    return null;
  };
  /* pressing Use in front of them */
  PT.use = function (tg, t, item) {
    var s = S(), sp = PT.spotAt(s.area, tg.x, tg.y);
    var G = OD.Game, busy = G.pickupAt(tg.x, tg.y) || G.camelNear() || (OD.World.goatAt(s, s.area, tg.x, tg.y)) || OD.World.animalAt(tg.x, tg.y);
    if (item && item.kind === 'shovel' && !sp && !busy) {
      if (!PT.get(s).maps.shovel) { UI.toast('plain', { t: 'You have no shovel yet. Uncle Saeed gives you one with the first old map piece.' }, 'warn'); return 'none'; }
      return PT.Treasure.dig(s, tg);
    }
    if (sp) {
      if (sp.id === 'perch') { OD.Audio.play('falconCry'); UI.toast('plain', { t: OD.FALCON2.name + ' rests on her perch and watches the fields. Falconry badge: level ' + PT.get(s).falcon.level + '.' }, 'good'); return 'perch'; }
      if (sp.id === 'race' && !PT.unlocked('race', s)) { UI.toast('plain', { t: 'The race board. "Races on Fridays — open to all camels soon!"' }); return 'look'; }
      if (s.camel.riding) OD.Game.dismount(true);
      PT.start(sp.id);
      return 'pastime';
    }
    if (majlisTile(s.area, tg.x, tg.y) && PT.unlocked('riddles', s) && OD.World.todayEvent(s) !== 'storyteller' && !OD.World.personAt('village', tg.x, tg.y)) {
      if (PT.start('riddles')) return 'pastime';
      return 'look';
    }
    return null;
  };

  /* ================= the mini-game window ================= */
  /* opts: { id, title, intro, buttons: [{ name, label, hold, cls }], game }
   * game: { keys: { code: name }, input(name, down), update(dt), draw(g, t), over, manual } */
  var W = 480, H = 270, Z = 2;            // the canvas: 240 x 135 game pixels, each drawn 2 x 2
  PT.W = W / Z; PT.H = H / Z;
  PT.frame = function (opts) {
    var g = opts.game;
    g.id = opts.id; g.over = false; g.t = 0;
    g.held = {};
    PT.game = g;
    var bt = (opts.buttons || []).map(function (b) {
      return '<button type="button" class="btn pt-big ' + (b.cls || '') + '" data-pt="' + b.name + '"' + (b.hold ? ' data-hold="1"' : '') + '>' + esc(b.label) + '</button>';
    }).join('');
    UI.open('pt', '<h2>' + esc(opts.title) + '</h2>' + (opts.intro ? '<p class="sub small pt-intro">' + opts.intro + '</p>' : '') +
      '<canvas id="ptc" width="' + W + '" height="' + H + '"></canvas><p class="sub pt-status" id="pt-status">' + (opts.status || '') + '</p>' +
      '<div class="row pt-btns" id="pt-btns">' + bt + '</div><p class="sub small pt-keys">' + (opts.keysNote || '') + '</p>');
    $('modal-box').classList.add('pt-' + opts.id);
    bindButtons(g);
    var cv = $('ptc');
    // the canvas itself is the main button: hold or tap it with a mouse or a finger
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } var r = cv.getBoundingClientRect(); PT.input(g, 'canvas', true, { x: (e.clientX - r.left) * PT.W / r.width, y: (e.clientY - r.top) * PT.H / r.height }); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { cv.addEventListener(ev, function () { PT.input(g, 'canvas', false); }); });
    OD.Audio.play('ptStart');
    loop(g);
    return g;
  };
  function bindButtons(g) {
    document.querySelectorAll('#pt-btns [data-pt]').forEach(function (b) {
      var name = b.getAttribute('data-pt'), hold = b.hasAttribute('data-hold');
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); b.classList.add('held');
        if (hold && b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
        PT.input(g, name, true);
        if (!hold) PT.input(g, name, false);
      });
      function up() { if (!b.classList.contains('held')) return; b.classList.remove('held'); if (hold) PT.input(g, name, false); }
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, up); });
      // keyboard focus + Space/Enter on a button (UI.onKey clicks it): a tap
      b.addEventListener('click', function (e) { if (e.detail === 0) { PT.input(g, name, true); PT.input(g, name, false); } });
    });
  }
  /* every input arrives here: a held button, a key, the canvas */
  PT.input = function (g, name, down, pos) {
    if (!g || g.over || PT.game !== g) return;
    if (!!g.held[name] === down && name !== 'canvas') return;
    g.held[name] = down;
    if (g.input) g.input(name, down, pos);
  };
  /* keys inside a running mini-game (before the menu keys); Esc still closes it */
  function keyHandler(down) {
    return function (e) {
      var g = PT.game;
      if (!g || g.over || UI.modal !== 'pt') return;
      var name = g.keys && g.keys[e.code];
      if (!name) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (down && e.repeat) return;
      PT.input(g, name, down);
    };
  }
  window.addEventListener('keydown', keyHandler(true), true);
  window.addEventListener('keyup', keyHandler(false), true);
  window.addEventListener('blur', function () { var g = PT.game; if (g) Object.keys(g.held).forEach(function (k) { if (g.held[k]) PT.input(g, k, false); }); });      // the key or finger went up outside the page
  function loop(g) {
    var last = performance.now();
    (function frame() {
      if (PT.game !== g || UI.modal !== 'pt') return;
      var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!g.manual && !g.over) { g.t += dt; g.update(dt); }
      PT.draw(g);
      requestAnimationFrame(frame);
    })();
  }
  PT.draw = function (g) {
    var cv = $('ptc'); if (!cv) return;
    var x = cv.getContext('2d');
    x.setTransform(Z, 0, 0, Z, 0, 0); x.imageSmoothingEnabled = false;
    g.draw(x, g.t);
    x.setTransform(1, 0, 0, 1, 0, 0);
  };
  /* run a game forward without waiting (the self-test): n steps of dt seconds */
  PT.step = function (g, secs, dt) { dt = dt || 1 / 60; for (var k = 0; k < secs / dt && !g.over; k++) { g.t += dt; g.update(dt); } };
  PT.status = function (txt) { var e = $('pt-status'); if (e) e.innerHTML = txt; };
  /* the game is over: the result line and the buttons to close (or play again for fun) */
  PT.finish = function (g, html, again) {
    g.over = true;
    PT.status(html);
    var row = $('pt-btns');
    if (row && UI.modal === 'pt') {
      row.innerHTML = btn('close', 'ok', 'primary') + (again ? btn('ptagain', '', '', g.id, false, null, 'Play again (for fun)') : '');
      var b = row.querySelector('button'); if (b) b.focus({ preventScroll: true });
    }
    if (OD.Save) OD.Save.request('pastime');
    PT.draw(g);
  };
  /* closing a game half-way: nothing is lost and nothing is paid */
  var close0 = UI.close;
  UI.close = function () {
    if (PT.game) { PT.game.aborted = !PT.game.over; PT.game = null; }
    return close0.apply(this, arguments);
  };

  /* ---------- pixel drawing helpers for the mini-games ---------- */
  var D = PT.D = {
    r: function (g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    t: function (g, s, x, y, c, size, align) { g.fillStyle = c || '#3a2414'; g.font = 'bold ' + (size || 7) + 'px "Trebuchet MS", sans-serif'; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.fillText(s, Math.round(x), Math.round(y)); g.textAlign = 'left'; },
    /* a small "card" box */
    card: function (g, x, y, w, h) { D.r(g, x, y, w, h, '#3a2414'); D.r(g, x + 1, y + 1, w - 2, h - 2, '#f3e2bd'); D.r(g, x + 1, y + h - 2, w - 2, 1, '#d8bf8a'); },
    bar: function (g, x, y, w, h, frac, c, bg) { D.r(g, x, y, w, h, '#3a2414'); D.r(g, x + 1, y + 1, w - 2, h - 2, bg || '#6a4a2e'); D.r(g, x + 1, y + 1, Math.max(0, Math.min(1, frac)) * (w - 2), h - 2, c); },
    sky: function (g, top, bottom, h) { for (var i = 0; i < h; i += 3) { var k = i / h; g.fillStyle = mix(top, bottom, k); g.fillRect(0, i, PT.W, 3); } }
  };
  function mix(a, b, k) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k), gg = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k), bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
    return 'rgb(' + r + ',' + gg + ',' + bl + ')';
  }
  D.mix = mix;

  /* ================= the Journal: Pastimes page ================= */
  PT.bestText = function (id, s) {
    var P = PT.get(s), b = P.best[id];
    switch (id) {
      case 'falconry': return (b ? 'best ' + b + ' points' : 'not flown yet') + ' · falcon level ' + P.falcon.level + '/5' + (P.falcon.perch ? ' · perch on your farm' : '');
      case 'race': return (P.race.races ? 'best place ' + ['1st', '2nd', '3rd', '4th'][(b || 4) - 1] + ' · ' + P.race.races + ' races, ' + P.race.trophies.length + ' trophies' : 'not raced yet');
      case 'haggle': return b ? 'best haggle +' + b + '%' : 'no haggles yet';
      case 'riddles': return P.riddles.right + ' riddles solved · map pieces ' + P.maps.pieces + '/' + OD.TREASURE2.finds.length;
      case 'treasures': return Object.keys(P.maps.found).length + '/' + OD.TREASURE2.finds.length + ' finds in the museum';
      case 'luqaimat': return b ? 'best day ' + b + ' coins · ' + P.luq.plates + ' plates served' : 'no plates yet';
    }
    return '';
  };
  PT.journalBody = function (s) {
    s = s || S();
    var rows = OD.PASTIMES.map(function (p) {
      var open = PT.unlocked(p.id, s), why = open ? PT.why(p.id, s) : '', paid = PT.paidToday(p.id, s);
      var day = p.needsMap ? 'after the first old map piece' : 'from day ' + p.unlockDay;
      var body = open ?
        '<span class="small"><i>' + esc(p.where) + '. ' + esc(p.when) + '.</i></span><span class="small">Reward: ' + esc(p.reward) + (paid ? ' · <b>paid today ✓</b>' : '') + '</span><span class="small">' + esc(PT.bestText(p.id, s)) + '</span>' +
          (why ? '<span class="small pt-why">' + esc(why) + '</span>' : '') :
        '<span class="small"><b class="soon">' + T('ptComing') + '</b> · ' + esc(day) + '</span><span class="small pt-hint">' + esc(p.hint) + '</span>';
      var play = open && !why && p.id !== 'treasures' ? btn('ptplay', '', 'primary', p.id, false, null, 'Play') : (open && p.id === 'treasures' ? btn('ptmap', '', '', null, false, null, 'Map') : '');
      return '<div class="shop-row pt-row' + (open ? '' : ' locked') + '"><canvas class="icon pt-icon" data-icon="' + (open ? p.icon : 'pt_locked') + '" width="16" height="16"></canvas>' +
        '<div class="name">' + esc(p.name) + ' <span class="small">(' + esc(day) + ')</span>' + body + '</div>' + play + '</div>';
    }).join('');
    return '<p class="sub small">' + T('pastimesNote') + '</p><div class="pt-list">' + rows + '</div>';
  };
  UI.openPastimes = function () { UI.openJourney('pastimes'); };

  /* ================= the shelf in your tent: Oasis Museum, trophies, falconry badge ================= */
  UI.openShelf = function () {
    var s = S(), P = PT.get(s), TR = OD.TREASURE2;
    var stories = TR.finds.map(function (f) {
      var got = P.maps.found[f.id];
      return '<li>' + (got ? '<b>' + esc(f.name) + '</b> — ' + esc(f.story) : '<span class="small">? — ' + (P.maps.pieces > TR.finds.indexOf(f) ? 'the map shows where it is buried' : 'not found yet') + '</span>') + '</li>';
    }).join('');
    var trophies = P.race.trophies.length ? P.race.trophies.map(function (t) { return OD.RACE2.trophies[t.place - 1] + ' (day ' + t.day + ')'; }).join(', ') : 'none yet — race on a Friday!';
    UI.open('ptshelf', '<h2>' + T('shelfTitle') + '</h2><canvas id="shelf" width="480" height="230"></canvas>' +
      '<h3 class="set-head">Oasis Museum (' + Object.keys(P.maps.found).length + '/' + TR.finds.length + ')</h3><ul class="help">' + stories + '</ul>' +
      '<p class="sub small"><b>Trophies:</b> ' + esc(trophies) + '<br><b>Falconry badge:</b> level ' + P.falcon.level + ' of 5' + (P.falcon.level >= 5 ? ' — Sahm\'s perch stands by your tent.' : ' (level 5 brings a falcon perch for your farm).') + '</p>' +
      '<div class="row">' + btn('close', 'close', 'primary') + '</div>');
    var cv = $('shelf'); if (cv && OD.ArtPT) OD.ArtPT.shelf(cv.getContext('2d'), P, OD.Game.time);
  };

  /* ================= buttons ================= */
  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    switch (a) {
      case 'ptplay': UI.close(); PT.start(arg); return true;
      case 'ptagain': UI.close(); PT.games[arg].open(true); return true;
      case 'ptshelf': UI.openShelf(); return true;
      case 'ptjournal': UI.openJourney('pastimes'); return true;
      case 'ptmap': if (PT.Treasure) PT.Treasure.openMap(); return true;
    }
    return click0 ? click0(a, arg) : false;
  };
})(window.OD);
