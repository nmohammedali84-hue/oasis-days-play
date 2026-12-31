/* Oasis Days — v5.2 "Family" (numbers and texts: data-family.js).
 *   LETTER   on day 6 (older farms: their next morning from day 6) Grandma Rose writes: build a family house.
 *   HOUSE    built at the post next to the tent (coins, palm wood, stones). Then the tent is drawn as the house
 *            (you still sleep there the same way), Grandma Rose sits in her rocking chair at the post, and Sam
 *            and Lily play by the house in the day (they are only drawn: they never block the farmer).
 *   STORIES  Grandma Rose tells a story from a faraway land; it ends with a small task (plant, harvest, earn
 *            or bring crops). Tell her when it is done: seeds and a drawing by Sam or Lily. A new story comes
 *            OD.FAMILY.storyEvery days later. Every story heard can be read again, with its drawing.
 *   HELPERS  each child has a job, chosen at the rocking chair: water up to 6 dry crops or pull up to 6 weeds
 *            on the farm every morning, or play.
 *   SAVE     s.family = { lv, told, story, base, next, heard[], jobs{sam, lily} }. Older farms load with nothing
 *            built (SAVE_VERSION stays 7): nothing else changes. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, F = OD.Family = {};
  function G() { return OD.Game; }
  function S() { return G() && G().state; }
  function cfg() { return OD.FAMILY; }
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  var O = '#3b2418';

  F.fresh = function () { return { lv: 0, told: false, story: -1, base: null, next: 0, heard: [], last: -1, jobs: { sam: 'water', lily: 'weeds' } }; };
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  F.st = function (s) { s = s || S(); if (s && !s.family) s.family = F.fresh(); return s ? s.family : null; };
  F.lv = function (s) { var f = s && s.family; return f ? f.lv | 0 : 0; };
  F.read = function (d) {
    var f = F.fresh(), D = cfg(), n = D.stories.length;
    if (!d || typeof d !== 'object') return f;
    function int(v, lo, hi, def) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; }
    f.lv = int(d.lv, 0, 1, 0); f.told = !!d.told || f.lv > 0;
    f.story = int(d.story, -1, n - 1, -1); f.next = int(d.next, 0, 1e6, 0); f.last = int(d.last, -1, n - 1, -1);
    if (d.base && typeof d.base === 'object' && f.story >= 0) f.base = { v: int(d.base.v, 0, 1e9, 0) };
    if (Array.isArray(d.heard)) d.heard.forEach(function (i) { if (typeof i === 'number' && i % 1 === 0 && i >= 0 && i < n && f.heard.indexOf(i) < 0) f.heard.push(i); });
    if (d.jobs && typeof d.jobs === 'object') ['sam', 'lily'].forEach(function (k) { if (typeof d.jobs[k] === 'string' && has(D.jobs, d.jobs[k])) f.jobs[k] = d.jobs[k]; });
    if (f.story >= 0 && !f.base) f.story = -1;               // a task without its start is dropped (the story can be heard again)
    return f;
  };

  /* ---------- the house ---------- */
  function lacks(s) {
    var h = cfg().house, m = s.materials || {}, out = [];
    if (s.coins < h.coins) out.push(h.coins + ' coins');
    if ((m.wood || 0) < h.wood) out.push(h.wood + ' palm wood');
    if ((m.stone || 0) < h.stone) out.push(h.stone + ' stones');
    return out;
  }
  F.canBuild = function (s) { return F.lv(s) < 1 && !lacks(s).length; };
  F.build = function () {
    var s = S(), h = cfg().house, f = F.st(s);
    if (f.lv >= 1) return false;
    var no = lacks(s);
    if (no.length) { OD.UI.toast('famNoMoney', { need: no.join(', ') }, 'warn'); return false; }
    s.coins -= h.coins; s.materials.wood -= h.wood; s.materials.stone -= h.stone;
    f.lv = 1; f.told = true; f.next = s.day;                  // the first story is ready at once
    G().stat('familyBuilt');
    OD.UI.toast('famBuilt', null, 'good'); OD.Audio.play('chime');
    var p = cfg().post; G().burst({ x: p.x, y: p.y }, ['#e8b86a', '#c8584a', '#fff6e0'], 14, -1);
    if (OD.UI.refreshHotbar) OD.UI.refreshHotbar();
    return true;
  };

  /* ---------- stories and their tasks ---------- */
  function stat(s, k) { return (s.stats && s.stats[k]) || 0; }
  function counter(s, type) { return type === 'plant' ? stat(s, 'planted') : type === 'harvest' || type === 'bring' ? stat(s, 'harvested') : type === 'earn' ? stat(s, 'earned') : 0; }
  function crops(s) { var n = 0; OD.CROP_ORDER.forEach(function (c) { n += OD.Inv.carried(s, c); }); return n; }      // the bag, and the saddlebags when the camel is here
  F.story = function (s) { var f = F.st(s); return f && f.story >= 0 ? cfg().stories[f.story] : null; };
  F.progress = function (s) {
    var st = F.story(s), f = F.st(s); if (!st) return 0;
    var t = st.task;
    return Math.max(0, Math.min(t.n, t.type === 'bring' ? crops(s) : t.n, counter(s, t.type) - f.base.v));      // v5.5: 'bring' = picked after she asked, and with you now
  };
  F.taskDone = function (s) { var st = F.story(s); return !!st && F.progress(s) >= st.task.n; };
  /* the next story she will tell (the first not heard yet; once all are heard, the one after the last told, round and round) */
  F.nextStory = function (s) {
    var f = F.st(s), n = cfg().stories.length;
    for (var i = 0; i < n; i++) if (f.heard.indexOf(i) < 0) return i;
    return (f.last + 1) % n;
  };
  F.roseHere = function (s) { return s.minute >= 7 * 60 && s.minute < 20 * 60; };      // in her rocking chair in the day; inside the house at night
  F.storyReady = function (s) { var f = F.st(s); return F.lv(s) >= 1 && f.story < 0 && s.day >= f.next; };
  F.listen = function () {
    var s = S(), f = F.st(s); if (!F.storyReady(s)) return false;
    var i = F.nextStory(s), st = cfg().stories[i];
    f.story = i; f.last = i; f.base = { v: counter(s, st.task.type) };
    if (f.heard.indexOf(i) < 0) f.heard.push(i);
    if (OD.Save && OD.Save.request) OD.Save.request();
    return true;
  };
  function giveCrops(s, n) {
    var left = n;
    OD.CROP_ORDER.filter(function (c) { return OD.Inv.carried(s, c) > 0; })
      .sort(function (a, b) { return OD.Inv.carried(s, b) - OD.Inv.carried(s, a); })
      .forEach(function (c) { if (left > 0) left -= OD.Inv.takeCarried(s, c, left); });      // the biggest piles first, the bag before the saddlebags
    return n - left;
  }
  function seedGift(s) {
    var sid = OD.Season.id(s), list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return d && !d.tree && !d.rare && OD.Season.inSeason(c, sid); });
    var c = list.length ? list[(s.day * 7 + (F.st(s).heard.length * 3)) % list.length] : 'tomato';
    s.seeds[c] = (s.seeds[c] || 0) + 3;
    return { crop: c, n: 3 };
  }
  F.handIn = function () {
    var s = S(), f = F.st(s), st = F.story(s);
    if (!st || !F.taskDone(s)) return false;
    if (st.task.type === 'bring') giveCrops(s, st.task.n);
    var g = seedGift(s);
    f.story = -1; f.base = null; f.next = s.day + cfg().storyEvery;
    G().stat('familyTasks');
    OD.UI.toast('famThanks', { seeds: g.n + ' ' + OD.CROPS[g.crop].name.toLowerCase() + ' seeds', by: cfg().kids[st.by] }, 'good');
    OD.Audio.play('chime');
    if (OD.UI.refreshHotbar) OD.UI.refreshHotbar();
    if (OD.Save && OD.Save.request) OD.Save.request();
    return true;
  };
  F.setJob = function (kid, job) {
    var f = F.st(); if (!has(cfg().kids, kid) || !has(cfg().jobs, job)) return false;
    f.jobs[kid] = job; if (OD.Save && OD.Save.request) OD.Save.request(); return true;
  };

  /* ---------- a new morning: the letter, a new story, the children's jobs ---------- */
  F.helpOne = function (s, job) {
    var st = G().plotStore('farm', s), n = 0, max = cfg().jobs[job].n, hot = OD.Weather && OD.Weather.is && OD.Weather.is('hot');
    if (!st || !max) return 0;
    Object.keys(st).sort().forEach(function (k) {
      var pl = st[k]; if (n >= max || !pl) return;
      if (job === 'water' && pl.crop && !pl.sand && !pl.wet && !OD.cropRipe(pl.crop)) { pl.wet = true; if (!hot) pl.wet2 = true; n++; }
      if (job === 'weeds' && pl.weed) { pl.weed = false; n++; }
    });
    return n;
  };
  F.morning = function (s) {
    var news = [], f = F.st(s), D = cfg();
    if (!f.told && s.day >= D.letterDay) { f.told = true; news.push(['famLetter', null, 'good']); return news; }
    if (F.lv(s) < 1) return news;
    ['sam', 'lily'].forEach(function (kid) {
      var job = f.jobs[kid], n = job === 'play' ? 0 : F.helpOne(s, job);
      if (n) news.push(['famHelped', { who: D.kids[kid], did: job === 'water' ? 'watered ' + n + ' crop' + (n > 1 ? 's' : '') : 'pulled ' + n + ' weed' + (n > 1 ? 's' : '') }, 'good']);
    });
    if (f.story < 0 && s.day === f.next) news.push(['famNewStory', null, '']);
    return news;
  };

  /* ---------- the windows ---------- */
  var E = function (t) { return OD.esc(t); };
  function taskLine(s) {
    var st = F.story(s); if (!st) return '';
    var p = F.progress(s), done = p >= st.task.n;
    return '<div class="fam-task' + (done ? ' done' : '') + '"><b>' + E(st.ask) + '</b> <span class="small">' + p + ' of ' + st.task.n + (done ? ' ✓' : '') + '</span>' +
      (st.task.type === 'bring' && !done ? '<span class="small"> (in your bag, or on your camel when she is with you)</span>' : '') + '</div>';
  }
  F.open = function () {
    var s = S(), UI = OD.UI, D = cfg(), f = F.st(s), m = s.materials || {}, h = D.house;
    if (F.lv(s) < 1) {
      var cost = h.coins + ' coins, ' + h.wood + ' palm wood, ' + h.stone + ' stones';
      UI.open('family', '<h2>The Family House</h2><p class="sub">' + E(OD.t('famSign')) + '</p>' +
        '<p class="sub small">It costs ' + E(cost) + '. You have ' + s.coins + ' coins, ' + (m.wood || 0) + ' palm wood and ' + (m.stone || 0) + ' stones. Palm wood is sold at the souq; stones by Khalfan and Umm Suhail.</p>' +
        '<div class="row">' + UI.btn('fambuild', '', 'primary', null, !F.canBuild(s), null, 'Build the family house') + UI.btn('close', 'close') + '</div>');
      return 'family';
    }
    var st = F.story(s), here = F.roseHere(s), html = '<div class="fam-head">' + UI.portrait('rose') + '<div><h2>Grandma Rose</h2><p class="sub small">' +
      E(!here ? (s.minute < 7 * 60 && s.minute >= 5 * 60 ? '"Good morning, dear! I am still having my breakfast. Come and see me a little later."' : '"It is late, dear. Come and see me in the morning."') : st ? (F.taskDone(s) ? '"You did it! Come and tell me."' : '"How is my little task going, dear?"') : F.storyReady(s) ? '"Come and sit with me. I have a story for you."' : '"No new story today. Come back in a day or two, dear."') + '</p></div></div>';
    if (st) html += taskLine(s);
    if (here) html += '<div class="row">' + (F.storyReady(s) ? UI.btn('famlisten', '', 'primary', null, false, null, 'Listen to a story') : '') +
      (st ? UI.btn('famhand', '', 'primary', null, !F.taskDone(s), null, st.task.type === 'bring' ? 'Give her the crops' : 'Tell her it is done') + UI.btn('famread', '', '', f.story, false, null, 'Hear it again') : '') + '</div>';
    html += '<h3>Sam and Lily help</h3>';
    ['sam', 'lily'].forEach(function (kid) {
      html += '<div class="fam-kid">' + UI.portrait(kid) + '<b>' + E(D.kids[kid]) + '</b><div class="fam-jobs">' + Object.keys(D.jobs).map(function (j) {
        return '<button type="button" class="tab' + (f.jobs[kid] === j ? ' on' : '') + '" data-ui="famjob" data-arg="' + kid + ':' + j + '">' + E(D.jobs[j].name) + '</button>';
      }).join('') + '</div><span class="small">' + E(D.kids[kid] + ' ' + D.jobs[f.jobs[kid]].says + '.') + '</span></div>';
    });
    var heard = f.heard.filter(function (i) { return i !== f.story; });
    if (heard.length) html += '<h3>Stories you have heard</h3><div class="fam-heard">' + heard.map(function (i) {
      return UI.btn('famread', '', 'fam-story-btn', i, false, null, D.stories[i].title);
    }).join('') + '</div>';
    UI.open('family', html + '<div class="row">' + UI.btn('close', 'close') + '</div>');
    return 'family';
  };
  F.openStory = function (i) {
    var UI = OD.UI, st = cfg().stories[i], s = S(), f = F.st(s); if (!st) return null;
    var current = f.story === i;
    UI.open('famstory', '<h2>' + E(st.title) + '</h2><canvas id="fam-pic" width="96" height="64"></canvas><p class="small fam-by">A drawing by ' + E(cfg().kids[st.by]) + '</p>' +
      st.lines.map(function (l) { return '<p>' + E(l) + '</p>'; }).join('') + (current ? taskLine(s) : '') +
      '<div class="row">' + UI.btn('famback', '', 'primary', null, false, null, current ? 'I will do it!' : 'Back') + '</div>');
    var c = document.getElementById('fam-pic'); if (c) F.drawPic(c.getContext('2d'), st.pic);
    return 'famstory';
  };
  F.hint = function (tg, t) { return t === OD.MapT.FAMILYPOST ? (F.lv(S()) ? 'hintRose' : 'hintFamily') : null; };
  F.use = function (tg, t) { return t === OD.MapT.FAMILYPOST ? F.open() : null; };

  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a === 'fambuild') { F.build(); F.open(); return true; }
    if (a === 'famlisten') { if (F.roseHere(S()) && F.listen()) F.openStory(F.st().story); else F.open(); return true; }
    if (a === 'famread') { F.openStory(+arg); return true; }
    if (a === 'famback') { F.open(); return true; }
    if (a === 'famhand') { if (F.roseHere(S())) F.handIn(); F.open(); return true; }
    if (a === 'famjob') { var q = String(arg).split(':'); F.setJob(q[0], q[1]); F.open(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };

  /* ---------- pictures (outline dark brown #3b2418, never black) ---------- */
  /* the family house, over the tent's 2 x 2 tiles: cream stone walls, a red tiled roof, a chimney, flower boxes */
  F.drawHouse = function (ctx, X, Y, t) {
    var x = X - 4, y = Y - 10, i;
    R(ctx, x + 2, y + 41, 36, 2, 'rgba(59,36,24,0.25)');
    R(ctx, x + 3, y + 16, 34, 26, O); R(ctx, x + 4, y + 17, 32, 24, '#efe2c6'); R(ctx, x + 4, y + 17, 32, 2, '#fff4dc'); R(ctx, x + 32, y + 17, 4, 24, '#d8c6a2');
    for (i = 0; i < 5; i++) R(ctx, x + 6 + (i % 2) * 14 + i * 3, y + 22 + i * 4, 4, 1, '#d8c6a2');          // stones in the wall
    R(ctx, x + 26, y + 2, 6, 10, O); R(ctx, x + 27, y + 3, 4, 9, '#b8644a'); R(ctx, x + 27, y + 3, 4, 1, '#d88a6a');   // the chimney
    var k = ((t || 0) * 0.5) % 1; ctx.globalAlpha = 0.45 * (1 - k); R(ctx, x + 28 + k * 3, y - 1 - k * 6, 3, 2, '#ffffff'); ctx.globalAlpha = 1;
    for (i = 0; i < 9; i++) { var w = 6 + i * 4; R(ctx, x + 20 - w / 2 - 1, y + 6 + i, w + 2, 1.2, O); }          // the roof: a red-tiled triangle
    for (i = 0; i < 8; i++) { var w2 = 6 + i * 4; R(ctx, x + 20 - w2 / 2, y + 7 + i, w2, 1, i % 2 ? '#c8584a' : '#d8705a'); }
    R(ctx, x, y + 15, 40, 3, O); R(ctx, x + 1, y + 15.5, 38, 2, '#a8443a');
    R(ctx, x + 16, y + 28, 9, 14, O); R(ctx, x + 17, y + 29, 7, 13, '#8a5a32'); R(ctx, x + 17, y + 29, 7, 1, '#b07a48'); R(ctx, x + 22, y + 35, 1, 1, '#f0c060');  // the door
    [[6, 23], [27, 23]].forEach(function (q) {                                                                // windows with warm light and flower boxes
      R(ctx, x + q[0], y + q[1], 8, 7, O); R(ctx, x + q[0] + 1, y + q[1] + 1, 6, 5, '#ffe7a0'); R(ctx, x + q[0] + 3.5, y + q[1] + 1, 1, 5, O); R(ctx, x + q[0] + 1, y + q[1] + 3, 6, 0.8, O);
      R(ctx, x + q[0] - 1, y + q[1] + 7, 10, 2, O); R(ctx, x + q[0], y + q[1] + 7.5, 8, 1.2, '#9a6a3a');
      for (var j = 0; j < 4; j++) R(ctx, x + q[0] + j * 2, y + q[1] + 6, 1.5, 1.5, j % 2 ? '#e86f8a' : '#f2e15c');
    });
  };
  /* the post before the house: a pile of bricks and a sign; after: Grandma Rose's rocking chair (and Grandma Rose in the day) */
  F.drawPost = function (ctx, t, lv, roseHere) {
    var p = cfg().post, X = p.x * TS, Y = p.y * TS;
    R(ctx, X + 1, Y + 14, 14, 1.5, 'rgba(59,36,24,0.25)');
    if (!lv) {
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3 - i; j++) { R(ctx, X + 1 + j * 5 + i * 2, Y + 10 - i * 3, 6, 4, O); R(ctx, X + 2 + j * 5 + i * 2, Y + 11 - i * 3, 4, 2, '#c8644a'); }
      R(ctx, X + 11, Y - 2, 3, 12, O); R(ctx, X + 12, Y - 1, 1, 11, '#9a6a3a'); R(ctx, X + 7, Y - 5, 11, 7, O); R(ctx, X + 8, Y - 4, 9, 5, '#e8d4a8');
      R(ctx, X + 9, Y - 2, 2, 2, '#c8584a'); R(ctx, X + 12, Y - 2, 3, 1, '#9a6a3a');                          // a little house drawn on the sign
      return;
    }
    var rock = Math.sin((t || 0) * 1.6) * (roseHere ? 0.8 : 0);
    var ry = Y + 12 + Math.round(rock * 0.4);
    R(ctx, X + 1, ry, 14, 3, O); R(ctx, X + 2, ry + 1, 12, 1, '#8a5a32');                                     // the rockers
    R(ctx, X + 2, Y + 1, 3, 12, O); R(ctx, X + 11, Y + 1, 3, 12, O); R(ctx, X + 3, Y + 2, 1, 10, '#b07a48'); R(ctx, X + 12, Y + 2, 1, 10, '#b07a48');
    R(ctx, X + 2, Y + 7, 12, 4, O); R(ctx, X + 3, Y + 8, 10, 2, '#c8945a'); R(ctx, X + 5, Y + 2, 6, 5, '#c8584a'); R(ctx, X + 5, Y + 2, 6, 1, '#e8806a');   // seat and a red cushion
    if (roseHere && OD.Art.human) OD.Art.human(ctx, X + 8, Y + 13, 'rose', 'down', -1, 'sit', t);
    var s = S();
    if (s && roseHere && (F.storyReady(s) || F.taskDone(s))) {                                                           // something to tell: a small speech bubble
      var b = Math.round(Math.sin((t || 0) * 3)), bx = X + 11, by = Y - 12 + b;
      R(ctx, bx, by, 9, 8, O); R(ctx, bx + 1, by + 1, 7, 6, '#fff6e0'); R(ctx, bx + 2, by + 8, 2, 2, O);
      R(ctx, bx + 4, by + 2, 1, 3, '#c8584a'); R(ctx, bx + 4, by + 5.5, 1, 1, '#c8584a');
    }
  };
  /* the children: they wander between a few spots by the house in the day, at night they are inside */
  var kids = { sam: { x: 0, y: 0, tx: 0, ty: 0, wait: 0, f: 'down' }, lily: { x: 0, y: 0, tx: 0, ty: 0, wait: 1.5, f: 'down' } }, lastT = null;
  function spot(seed) { var P = cfg().play; return { x: (P.x0 + (seed % (P.x1 - P.x0 + 1))) * TS + 8, y: (P.y0 + ((seed >> 2) % (P.y1 - P.y0 + 1))) * TS + 12 }; }
  F.kids = kids;
  F.kidsUp = function (s) { return F.lv(s) >= 1 && s.minute >= 7 * 60 && s.minute < 19 * 60 && s.area === cfg().area; };
  F.moveKids = function (t) {
    var dt = lastT === null ? 0 : Math.max(0, Math.min(0.2, t - lastT)); lastT = t;
    Object.keys(kids).forEach(function (id, i) {
      var k = kids[id];
      if (!k.x) { var a = spot(i * 5 + 1); k.x = k.tx = a.x; k.y = k.ty = a.y; }
      var me = G().player;                                   // v5.5: a child steps aside for the farmer (they were drawn over each other)
      if (me && Math.abs(me.x - k.x) < 13 && Math.abs(me.y - k.y) < 15) {
        var P = cfg().play, L = P.x0 * TS + 8, E1 = P.x1 * TS + 8, dir = k.x < me.x ? -1 : 1;
        if (me.x + dir * 13 < L || me.x + dir * 13 > E1) dir = -dir;
        k.x = Math.max(L, Math.min(E1, k.x + dir * 45 * dt)); k.tx = k.x; k.ty = k.y; k.wait = 1; k.walking = true; k.f = dir > 0 ? 'right' : 'left'; return;
      }
      var dx = k.tx - k.x, dy = k.ty - k.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.6) { k.walking = false; k.wait -= dt; if (k.wait <= 0) { var b = spot(Math.floor(t * 7 + i * 13) & 63); k.tx = b.x; k.ty = b.y; k.wait = 2 + ((Math.floor(t * 3) + i) % 4); } return; }
      var v = Math.min(d, 18 * dt); k.x += dx / d * v; k.y += dy / d * v; k.walking = true;
      k.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    });
  };
  F.sprites = function (ctx, area, t, push) {
    if (area.id !== cfg().area) return;
    var s = S(); if (!s) return;
    var lv = F.lv(s), p = cfg().post, day = F.roseHere(s);
    push(p.y * TS + 14, function () { F.drawPost(ctx, t, lv, day); });
    if (!F.kidsUp(s)) return;
    F.moveKids(t);
    Object.keys(kids).forEach(function (id) {
      var k = kids[id];
      push(k.y, function () { OD.Art.human(ctx, k.x, k.y, id, k.f, k.walking ? Math.floor(t * 8) % 6 : -1, null, t); });
    });
  };
  /* the story drawings: a child's picture of each faraway place (96 x 64) */
  F.drawPic = function (ctx, pic) {
    var W = 96, H = 64, i;
    function sky(top, bot) { R(ctx, 0, 0, W, H, top); R(ctx, 0, 40, W, 24, bot); }
    function sun(x, y, c) { R(ctx, x - 4, y - 4, 8, 8, c); R(ctx, x - 5, y - 2, 10, 4, c); }
    function tri(x, y, w, h, c) { for (var j = 0; j < h; j++) { var ww = w * (j + 1) / h; R(ctx, x - ww / 2, y + j, ww, 1, c); } }
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (pic === 'lighthouse') {
      sky('#bcd4e0', '#5a86a8'); for (i = 0; i < 6; i++) R(ctx, i * 17, 44 + (i % 2) * 6, 10, 1, '#d8ecf4');
      R(ctx, 54, 14, 14, 30, O); R(ctx, 55, 15, 12, 29, '#fff6e0'); R(ctx, 55, 22, 12, 4, '#c8584a'); R(ctx, 55, 34, 12, 4, '#c8584a');
      R(ctx, 53, 8, 16, 7, O); R(ctx, 55, 9, 12, 5, '#ffe060'); tri(61, 2, 14, 6, '#c8584a');
      ctx.globalAlpha = 0.5; tri(30, 9, 1, 1, '#ffe060'); R(ctx, 20, 10, 34, 3, '#fff3a0'); ctx.globalAlpha = 1;
      R(ctx, 46, 40, 30, 4, '#8a7a6a');                                                                     // Gull Rock
      [[24, 26], [36, 20], [78, 24]].forEach(function (g) { R(ctx, g[0], g[1], 2, 1, O); R(ctx, g[0] + 2, g[1] + 1, 2, 1, O); R(ctx, g[0] + 4, g[1], 2, 1, O); });   // the gulls
    } else if (pic === 'snow') {
      sky('#a8c4e0', '#fbfdff'); tri(20, 6, 46, 34, '#7a8aa8'); tri(20, 6, 16, 12, '#ffffff'); tri(70, 12, 50, 28, '#8a9ab8'); tri(70, 12, 18, 10, '#ffffff');
      [[14, 36], [44, 34], [70, 37]].forEach(function (q) { R(ctx, q[0], q[1], 16, 12, O); R(ctx, q[0] + 1, q[1] + 1, 14, 11, '#c8945a'); tri(q[0] + 8, q[1] - 7, 20, 8, '#ffffff'); R(ctx, q[0] + 6, q[1] + 6, 4, 6, '#ffe7a0'); });
      for (i = 0; i < 14; i++) R(ctx, (i * 29) % 96, (i * 17) % 34, 1.5, 1.5, '#ffffff');
    } else if (pic === 'balloon') {
      sky('#bfe4f4', '#7cc05a'); for (i = 0; i < 4; i++) R(ctx, i * 26, 40 - (i % 2) * 4, 30, 30, i % 2 ? '#6aae4a' : '#8ccc66');
      R(ctx, 38, 6, 22, 24, O); R(ctx, 39, 7, 20, 22, '#d8443a'); R(ctx, 41, 8, 4, 18, '#f07a6a'); R(ctx, 43, 29, 12, 2, O);
      R(ctx, 44, 31, 1, 6, O); R(ctx, 53, 31, 1, 6, O); R(ctx, 43, 36, 12, 7, O); R(ctx, 44, 37, 10, 5, '#b07a48');
      [[12, 50], [24, 54], [70, 50], [82, 54]].forEach(function (q) { R(ctx, q[0], q[1], 5, 3, '#ffffff'); });     // the sheep, like tiny clouds
      R(ctx, 0, 58, 96, 2, '#d8ecf4');
    } else if (pic === 'forest') {
      sky('#d8ecc4', '#7a5a32');
      [[10, 30], [34, 40], [62, 34], [86, 28]].forEach(function (q) { R(ctx, q[0] - 4, 22, 9, 42, O); R(ctx, q[0] - 3, 22, 7, 42, '#8a5a32'); R(ctx, q[0] - 14, 2, 29, q[1] - 16, O); R(ctx, q[0] - 13, 3, 27, q[1] - 18, '#4a8a3a'); R(ctx, q[0] - 10, 5, 8, 6, '#6aae4a'); });
      R(ctx, 46, 54, 3, 4, '#6aae4a'); R(ctx, 45, 53, 2, 2, '#8ccc66'); R(ctx, 48, 52, 2, 2, '#8ccc66');                    // a tiny new seedling
    } else if (pic === 'windmill') {
      sky('#cfe8f8', '#6aae4a'); for (i = 0; i < 8; i++) R(ctx, i * 12 + 2, 48 + (i % 2) * 6, 6, 5, ['#e8443a', '#f2e15c', '#e86f8a', '#ffffff'][i % 4]);
      R(ctx, 40, 22, 16, 24, O); R(ctx, 41, 23, 14, 23, '#e8d4a8'); tri(48, 14, 20, 9, '#a8443a'); R(ctx, 45, 36, 6, 10, '#8a5a32');
      R(ctx, 31, 18, 34, 5, O); R(ctx, 32, 19, 32, 3, '#fff6e0'); R(ctx, 45.5, 3, 5, 34, O); R(ctx, 46.5, 4, 3, 32, '#fff6e0');      // the four sails
      R(ctx, 46, 18.5, 4, 4, O);
    } else if (pic === 'whale') {
      sky('#c8dcec', '#3a6a9a'); for (i = 0; i < 7; i++) R(ctx, i * 15, 46 + (i % 3) * 4, 9, 1, '#8ab8d8');
      R(ctx, 8, 30, 30, 11, O); R(ctx, 9, 31, 28, 9, '#e8d4a8'); R(ctx, 14, 24, 12, 7, O); R(ctx, 15, 25, 10, 6, '#c8584a'); R(ctx, 20, 18, 3, 6, O);
      R(ctx, 50, 38, 34, 10, O); R(ctx, 51, 39, 32, 8, '#5a7aa8'); R(ctx, 51, 45, 32, 2, '#c8d8e8'); R(ctx, 82, 34, 8, 6, O); R(ctx, 83, 35, 6, 4, '#5a7aa8'); R(ctx, 56, 41, 2, 2, O);
      for (i = 0; i < 5; i++) R(ctx, 58 + (i - 2) * 3, 30 - Math.abs(i - 2) * 2 - 6, 2, 6, '#ffffff');      // the fountain of water
    } else if (pic === 'lanterns') {
      sky('#2a3a6a', '#d8e4f0'); for (i = 0; i < 20; i++) R(ctx, (i * 37) % 96, (i * 13) % 36, 1, 1, '#fff6e0');
      for (i = 0; i < 9; i++) { var lx = 6 + i * 10, ly = 44 + (i % 3) * 5; ctx.globalAlpha = 0.35; R(ctx, lx - 3, ly - 3, 9, 9, '#ffe060'); ctx.globalAlpha = 1; R(ctx, lx, ly, 4, 5, O); R(ctx, lx + 0.5, ly + 0.5, 3, 4, i % 2 ? '#f0a040' : '#ffe060'); }
      R(ctx, 70, 8, 8, 8, '#fff6e0'); R(ctx, 73, 8, 5, 6, '#2a3a6a');          // the moon
    } else {                                                                                          // the clockmaker's garden
      sky('#f4e8c8', '#7cc05a'); R(ctx, 36, 4, 24, 40, O); R(ctx, 37, 5, 22, 39, '#d8b47c'); tri(48, -2, 28, 7, '#a8443a');
      R(ctx, 40, 10, 16, 16, O); R(ctx, 41, 11, 14, 14, '#fff6e0'); R(ctx, 47.5, 13, 1, 6, O); R(ctx, 47.5, 18, 5, 1, O);
      for (i = 0; i < 12; i++) { var fx = 4 + i * 8, fy = 50 + (i % 2) * 5; R(ctx, fx + 1, fy + 2, 1, 6, '#3a7a2a'); R(ctx, fx, fy, 3, 3, ['#e8443a', '#f2e15c', '#e86f8a', '#9a7ad8'][i % 4]); }
    }
    R(ctx, 0, 0, W, 1, O); R(ctx, 0, H - 1, W, 1, O); R(ctx, 0, 0, 1, H, O); R(ctx, W - 1, 0, 1, H, O);
    ctx.restore();
  };

  /* the tent becomes the house once it is built (sleeping works the same) */
  var Art = OD.Art, tent0 = Art.tent, decor0 = Art.tentDecor;
  Art.tent = function (ctx, X, Y, t) { if (F.lv(S()) >= 1 && G().mode !== 'title') return F.drawHouse(ctx, X, Y, t); return tent0.apply(this, arguments); };
  if (decor0) Art.tentDecor = function () { if (F.lv(S()) >= 1 && G().mode !== 'title') return; return decor0.apply(this, arguments); };

  /* ---------- hooks: a new farm, older saves, a new morning ---------- */
  var start0 = G().start;
  G().start = function (state) { var r = start0.apply(this, arguments); if (!state && G().state) G().state.family = F.fresh(); return r; };
  var from0 = G().fromSaveData;
  G().fromSaveData = function (d) { var s = from0.apply(this, arguments); if (s) s.family = F.read(d && d.family); return s; };
  var day0 = G().newDay;
  G().newDay = function () { var news = day0.apply(this, arguments), s = S(); if (s && Array.isArray(news)) news = news.concat(F.morning(s)); return news; };
})(window.OD);
