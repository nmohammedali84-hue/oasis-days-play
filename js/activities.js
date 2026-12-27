/* Oasis Days — v1.4 "Living World": talking to people, gifts, and the small OPTIONAL
 * activities. Each activity takes under two minutes, can be closed at any time with ×
 * (nothing is lost), and gives a small reward:
 *   cooking, Sadu weaving, stories at the majlis on storyteller days, little finds while
 *   hoeing (the album), stargazing.
 * v1.9: falconry, the camel race, haggling and the majlis riddles became "Pastimes" with
 *   new rules (pastimes.js, pt-*.js); the Activities window and the Journey/Journal show them.
 * Numbers and texts: data-world.js. The rules shared with the world: world.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, C = OD.CONFIG, World = OD.World;
  var T = UI.T, btn = UI.btn, title = UI.title, portrait = UI.portrait;
  var $ = function (id) { return document.getElementById(id); };
  function G() { return OD.Game; }
  function S() { return OD.Game.state; }
  function W() { return S().world; }
  function hour(s) { return (s || S()).minute / 60; }
  function esc(x) { return OD.esc(String(x)); }
  function heartsHtml(n) { var h = ''; for (var i = 0; i < 5; i++) h += '<span class="heart' + (i < n ? ' on' : '') + '">♥</span>'; return '<span class="hearts">' + h + '</span>'; }
  function itemName(id) {
    if (OD.CROPS[id]) return OD.CROPS[id].name; if (OD.FOODS[id]) return OD.FOODS[id].name; if (OD.DISHES[id]) return OD.DISHES[id].name;
    if (OD.GOODS[id]) return OD.GOODS[id].name; if (id === 'sadu') return 'Sadu piece'; if (id === 'strip') return 'Woven strip'; return id;
  }
  var A = OD.Activities = {};

  /* ================= when can each activity be played? =================
   * v1.9: falconry, the camel race, haggling and the majlis riddles became Pastimes
   * (pastimes.js and pt-*.js); the Activities window lists them first. */
  var LIST = [
    { id: 'cooking', name: 'Cooking', desc: 'Luqaimat, harees and mint tea from your crops. Cooked food gives more energy or sells for more.', where: 'In your tent' },
    { id: 'weaving', name: 'Sadu weaving', desc: 'Match the colours of a Sadu pattern. Sell the piece or hang it in your tent.', where: 'In your tent' },
    { id: 'majlis', name: 'A storyteller\'s tale', desc: 'On the days Grandmother Shamsa tells stories, sit with her and listen.', where: 'The village majlis, on storyteller days' },
    { id: 'treasures', name: 'Little finds while hoeing', desc: 'Old coins, pottery and shells hide in the soil. Fill your album.', where: 'While hoeing anywhere' },
    { id: 'stars', name: 'Stargazing', desc: 'Connect the stars that guided travellers.', where: 'From your tent at night (after 19:30)' }
  ];
  A.LIST = LIST;
  var PASTIME_IDS = { falconry: 'falconry', race: 'race', haggle: 'haggle', riddles: 'riddles', luqaimat: 'luqaimat' };
  A.available = function (s, id) {
    var h = hour(s), w = s.world, area = s.area;
    if (PASTIME_IDS[id] && OD.Pastimes) return OD.Pastimes.why(id, s);
    switch (id) {
      case 'cooking': case 'weaving': return area === 'farm' ? '' : 'Go to your tent on the farm.';
      case 'majlis':
        if (w.majlisDay === s.day) return 'You heard a story today. Come again another day.';
        if (World.todayEvent(s) !== 'storyteller') return 'Grandmother Shamsa tells stories on her storyteller days (Uncle Saeed tells you in the morning).';
        return area === 'village' ? '' : 'Come to the village majlis.';
      case 'treasures': return '';
      case 'stars':
        if (w.starNight === s.day) return 'You looked at the stars tonight.';
        return area === 'farm' && (h >= OD.STAR_HOURS.from || h < OD.STAR_HOURS.to - 24) ? '' : 'From your tent, after 19:30.';
    }
    return 'Not now.';
  };

  /* ================= the person window: talk, gift, and what they offer ================= */
  UI.openPerson = function (who) {
    var s = S(), P = OD.PEOPLE[who], friend = OD.FRIENDS.indexOf(who) >= 0;
    var fresh = friend ? World.talk(s, who) : false;
    // v1.5: people talk about the season — always in its first 3 days, otherwise now and then
    var sea = OD.Season.of(s), pool = (fresh && sea.day <= 3) || Math.random() < OD.SEASON_TALK_CHANCE ? sea.def.talk : P.chat;
    var line = UI.personLine && UI.personLineWho === who && !fresh ? UI.personLine : OD.Oasis.pickLine(pool).replace(/\{camel\}/g, s.camel.name);
    UI.personLine = line; UI.personLineWho = who; UI.personWho = who;
    OD.Audio.play('talk');
    var p = World.where(who), atMajlis = p && p.act === 'majlis' && !p.moving;
    var extra = '';
    if (who === 'hessa') extra += btn('wtea', '', '', null, false, null, 'Tea stand');
    if (who === 'rashid') extra += btn('wcaravan', '', '', null, false, null, 'Caravan goods');
    if (who === 'obaid') extra += btn('wforge', '', '', null, false, null, 'The forge');
    if (who === 'khalfan') extra += btn('wkhalfan', '', '', null, false, null, 'Water turns');
    if (who === 'ummkhalid') extra += btn('buyitem', '', '', 'fish', s.coins < OD.Season.goodsPrice('fish'), null, 'Buy dried fish (' + OD.Season.goodsPrice('fish') + ')');
    if (who === 'juma' && OD.Pastimes && OD.Pastimes.unlocked('race', s) && !A.available(s, 'race')) extra += btn('act', '', 'primary', 'race', false, null, 'Camel race!');
    if (who === 'merchant') extra += btn('wmerchant', '', 'primary', null, false, null, 'See his goods');
    if ((atMajlis || who === 'storyteller') && !A.available(s, 'majlis')) extra += btn('act', '', 'primary', 'majlis', false, null, 'Hear a story');
    if ((atMajlis || who === 'storyteller') && OD.Pastimes && OD.Pastimes.unlocked('riddles', s) && !A.available(s, 'riddles')) extra += btn('act', '', 'primary', 'riddles', false, null, 'Tonight\'s riddle');
    if (atMajlis && World.todayEvent(s) === 'wedding' && s.world.feastDay !== s.day && h(s) >= 18) extra += btn('wfeast', '', 'primary', null, false, null, 'Join the wedding feast');
    var hearts = friend ? '<div class="friend-row">' + heartsHtml(World.hearts(s, who)) + '<span class="small">' + (fresh ? '♥ +' + OD.FRIENDSHIP.talk : T('talkedToday')) + '</span></div>' : '';
    UI.open('person', '<div class="talk">' + portrait(who) + '<div><div class="talk-name">' + esc(P.name) + ' <span class="small">' + esc(P.role) + '</span></div>' + hearts +
      '<p class="talk-text">“' + esc(line) + '”</p></div></div><div class="row">' + (friend ? btn('wgift', 'giftBtn', '', who) : '') + extra + btn('close', 'close') + '</div>');
  };
  function h(s) { return hour(s); }
  UI.openGift = function (who) {
    var s = S(), f = s.world.friends[who], list = World.giftable(s), rows = '';
    var icon = { loves: '♥♥', likes: '♥', neutral: '·', dislikes: '✗' };
    list.forEach(function (it) {
      var k = f.known[it.id];
      rows += '<div class="shop-row"><div class="name">' + esc(it.name) + ' <span class="small">× ' + it.n + '</span></div>' +
        '<span class="react ' + (k || 'unknown') + '" title="' + (k || 'not tried yet') + '">' + (k ? icon[k] + ' ' + k : '?') + '</span>' +
        btn('wgive', '', 'primary', who + ':' + it.id, f.giftDay === s.day, null, 'Give') + '</div>';
    });
    UI.open('gift', title('giftTitle', { who: OD.PEOPLE[who].name }) + '<p class="sub small">' + (f.giftDay === s.day ? T('giftDone', { who: OD.PEOPLE[who].name }) : 'One gift a day. After the first try you will see what ' + esc(OD.PEOPLE[who].name) + ' thinks of it.') + '</p>' +
      (rows || '<p class="sub empty-note">' + T('giftNone') + '</p>') + '<div class="row">' + btn('wperson', 'back', '', who) + '</div>');
  };

  /* ================= cooking ================= */
  function haveFor(s, k) {
    if (k === 'milk') return s.ranch ? s.ranch.items.milk : 0;          // milk from the cows (v1.7 barn)
    if (k === 'dates') return OD.Inv.owned(s, 'dates') + (s.food.dateSnack || 0);
    if (OD.CROPS[k]) return OD.Inv.owned(s, k);
    return s.world.items[k] || 0;
  }
  function takeFor(s, k, n) {
    for (var i = 0; i < n; i++) {
      if (k === 'milk') { s.ranch.items.milk--; continue; }
      if (k === 'dates' && OD.Inv.owned(s, 'dates') <= 0) { s.food.dateSnack--; continue; }
      if (OD.CROPS[k]) { if (s.bag[k] > 0) s.bag[k]--; else if (s.store[k] > 0) s.store[k]--; else s.camel.bags[k]--; continue; }
      s.world.items[k]--;
    }
  }
  A.canCook = function (s, id) { var d = OD.DISHES[id]; return !!(s.world.recipes[id] && Object.keys(d.needs).every(function (k) { return haveFor(s, k) >= d.needs[k]; })); };
  A.cook = function (s, id, perfect) {
    if (!A.canCook(s, id)) return 0;
    var d = OD.DISHES[id], n = perfect ? 2 : 1;
    Object.keys(d.needs).forEach(function (k) { takeFor(s, k, d.needs[k]); });
    if (d.food) s.food[id] = (s.food[id] || 0) + n; else s.world.dishes[id] += n;
    s.world.records.cooked += n;
    OD.UI.refreshHotbar();
    return n;
  };
  A.eatDish = function (s, id) {
    if (!(s.world.dishes[id] > 0)) return 'none';
    if (s.foodEaten >= C.foodPerDay) return 'full';
    if (s.energy >= OD.Game.energyMax(s)) return 'energyFull';        // v1.9.7: do not waste the dish
    s.world.dishes[id]--; s.foodEaten++;
    s.energy = Math.min(OD.Game.energyMax(s), s.energy + OD.DISHES[id].energy);
    return 'ate';
  };
  UI.openKitchen = function () {
    var s = S(), rows = '';
    Object.keys(OD.DISHES).forEach(function (id) {
      var d = OD.DISHES[id], known = s.world.recipes[id];
      var needs = Object.keys(d.needs).map(function (k) { return d.needs[k] + ' ' + itemName(k).toLowerCase() + ' (' + haveFor(s, k) + ')'; }).join(', ');
      var have = d.food ? (s.food[id] || 0) : s.world.dishes[id];
      rows += '<div class="shop-row"><div class="name">' + esc(d.name) + '<span class="small">' + (known ? esc(d.desc) + ' Needs: ' + esc(needs) + ' · +' + d.energy + ' energy' + (d.sell ? ' · sells for ' + d.sell : '') + ' · you have ' + have : 'Uncle Saeed will teach you this recipe (♥ 2).') + '</span></div>' +
        (known ? btn('wcook', '', 'primary', id, !A.canCook(s, id), null, 'Cook') + btn('wquick', 'quickCook', '', id, !A.canCook(s, id)) : '') +
        (!d.food && have > 0 ? btn('weat', '', '', id, false, null, 'Eat') : '') + '</div>';
    });
    UI.open('kitchen', title('kitchenTitle') + '<p class="sub small">Flour, wheat and ghee are sold at the souq (Goods tab); milk comes from your cows once the barn is built. Cooking is optional — buying food works too.</p>' + rows +
      '<div class="row">' + btn('close', 'close') + '</div>');
  };
  /* the stirring game: press "Stir" when the marker is in the green — 3 good stirs = a perfect dish (x2) */
  A.cookGame = null;
  UI.openCookGame = function (id) {
    A.cookGame = { id: id, t0: performance.now(), hits: 0, tries: 0, done: false };
    UI.open('cookgame', title('kitchenTitle') + '<p class="sub">Cooking ' + esc(OD.DISHES[id].name) + ': press <b>Stir</b> when the marker is in the green (3 times).</p>' +
      '<canvas id="mg" width="480" height="90"></canvas><p class="sub" id="mg-status">Stirs: 0 / 3</p><div class="row">' + btn('wstir', '', 'primary', null, false, null, 'Stir!') + '</div>');
    loop('cookgame', drawCook);
  };
  function cookPos() { var t = (performance.now() - A.cookGame.t0) / 1000; return 0.5 + 0.5 * Math.sin(t * 2.6); }
  function drawCook(g) {
    var x = cookPos();
    g.fillStyle = '#3a2414'; g.fillRect(0, 0, 480, 90);
    g.fillStyle = '#8a5a2e'; g.fillRect(40, 35, 400, 20); g.fillStyle = '#5fae55'; g.fillRect(200, 35, 80, 20);
    g.fillStyle = '#fff6c0'; g.fillRect(40 + x * 400 - 3, 28, 6, 34);
    g.fillStyle = '#e8b04a'; for (var i = 0; i < 6; i++) g.fillRect(60 + i * 70 + Math.sin(performance.now() / 300 + i) * 4, 14, 6, 6);
  }
  A.stir = function (forceHit) {
    var c = A.cookGame; if (!c || c.done) return null;
    var x = cookPos(), hit = forceHit === undefined ? (x >= 0.4 && x <= 0.6) : forceHit;
    c.tries++; if (hit) c.hits++;
    if (c.tries >= 3) {
      c.done = true;
      var n = A.cook(S(), c.id, c.hits === 3);
      if ($('mg-status')) $('mg-status').textContent = (c.hits === 3 ? 'Perfect! ' : 'Done! ') + 'You made ' + n + ' ' + OD.DISHES[c.id].name.toLowerCase() + '.';
      OD.Audio.play(c.hits === 3 ? 'celebrate' : 'harvest');
      setDoneButton('wkitchen');
      return n;
    }
    if ($('mg-status')) $('mg-status').textContent = 'Stirs: ' + c.tries + ' / 3' + (hit ? ' — good!' : ' — a bit off.');
    return 0;
  };

  /* ================= Sadu weaving ================= */
  A.loom = null;
  UI.openLoom = function () {
    var s = S(), w = s.world;
    var enough = w.items.thread >= OD.WEAVE.threads;
    UI.open('loom', title('loomTitle') + '<p class="sub small">Wool thread: ' + w.items.thread + ' (a piece needs ' + OD.WEAVE.threads + '; more at the souq). Sadu pieces: ' + w.crafts.sadu + ' · strips: ' + w.crafts.strip + ' · in your tent: ' + w.tentDecor + '/' + OD.WEAVE.maxDecor + '</p>' +
      '<p class="sub small">Wool from your sheep: ' + (S().ranch ? S().ranch.items.wool : 0) + ' (1 wool spins into ' + (OD.RANCH ? OD.RANCH.spinThread : 2) + ' thread).</p>' +
      '<div class="row">' + btn('wweave', '', 'primary', null, !enough, null, 'Weave a Sadu piece') + btn('wstrip', 'quickWeave', '', null, w.items.thread < 1) + btn('wspin', '', '', null, !(S().ranch && S().ranch.items.wool > 0), null, 'Spin wool') +
      btn('whang', '', '', null, !w.crafts.sadu || w.tentDecor >= OD.WEAVE.maxDecor, null, 'Hang a piece in the tent') + btn('close', 'close') + '</div>');
  };
  var PATTERNS = [[0, 1, 0, 2, 0, 1, 0, 2], [3, 0, 3, 1, 1, 3, 0, 3], [2, 2, 0, 1, 1, 0, 2, 2], [1, 3, 1, 0, 0, 1, 3, 1]];
  UI.openWeaveGame = function () {
    var p1 = PATTERNS[Math.floor(Math.random() * PATTERNS.length)], p2 = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    A.loom = { target: [p1, p2], row: 0, cells: [0, 0, 0, 0, 0, 0, 0, 0].map(function () { return 2; }), mistakes: 0, done: false };
    renderLoom();
  };
  function renderLoom() {
    var L = A.loom, cols = OD.WEAVE.colours, html = '';
    function cells(arr, act) { return '<div class="loom-row">' + arr.map(function (c, i) { return '<button type="button" class="loom-cell" style="background:' + cols[c] + '"' + (act ? ' data-ui="wcell" data-arg="' + i + '"' : ' disabled') + '></button>'; }).join('') + '</div>'; }
    if (L.done) html = '<p class="sub">' + (L.mistakes ? 'Finished!' : 'Perfect weaving!') + ' You made a Sadu piece' + (L.mistakes ? '' : ' and a bonus strip') + '.</p>';
    else html = '<p class="sub small">Row ' + (L.row + 1) + ' of ' + OD.WEAVE.rows + ': click the squares to change their colour until your row matches the pattern above it.</p>' +
      '<div class="loom">' + cells(L.target[L.row], false) + cells(L.cells, true) + '</div><p class="sub" id="mg-status">' + (L.msg || '') + '</p>';
    UI.open('weavegame', title('loomTitle') + html + '<div class="row">' + (L.done ? btn('wloom', 'ok', 'primary') : btn('wcheck', '', 'primary', null, false, null, 'Check the row')) + '</div>');
  }
  A.weaveSet = function (i, c) { A.loom.cells[i] = c; };
  A.weaveCheck = function () {
    var L = A.loom; if (!L || L.done) return null;
    var ok = L.cells.every(function (c, i) { return c === L.target[L.row][i]; });
    if (!ok) { L.mistakes++; L.msg = 'Not quite — look again at the pattern.'; OD.Audio.play('nope'); renderLoom(); return false; }
    L.row++; L.cells = L.cells.map(function () { return 2; }); L.msg = 'Good row!';
    if (L.row >= OD.WEAVE.rows) {
      L.done = true;
      var w = W(); w.items.thread -= OD.WEAVE.threads; w.crafts.sadu++; if (!L.mistakes) w.crafts.strip++; w.records.woven++;
      OD.Audio.play('celebrate');
    } else OD.Audio.play('harvest');
    renderLoom();
    return true;
  };
  A.weaveSolve = function () { var L = A.loom; L.cells = L.target[L.row].slice(); return A.weaveCheck(); };

  /* ================= the majlis on storyteller days: a story (v1.9: the riddles are a Pastime) ================= */
  A.majlis = null;
  UI.openMajlis = function () {
    var s = S(), idx = s.day % OD.STORIES.length;
    A.majlis = { story: true, idx: idx, done: false };
    var item = OD.STORIES[idx];
    UI.open('majlis', title('majlisTitle') + '<h3 class="set-head">' + esc(item.title) + '</h3><p class="sub">' + esc(item.text) + '</p><p class="sub"><b>' + esc(item.q) + '</b></p>' +
      '<p class="sub" id="mg-status"></p><div class="col">' + item.a.map(function (a, i) { return btn('wanswer', '', '', i, false, null, a); }).join('') + '</div>');
  };
  A.answer = function (i) {
    var M = A.majlis, s = S(), w = s.world; if (!M || M.done) return null;
    var item = OD.STORIES[M.idx], ok = +i === item.ok;
    M.done = true; w.majlisDay = s.day;
    var coins = ok ? OD.MAJLIS.coins : 5;
    s.coins += coins;
    w.lore['story' + M.idx] = s.day; w.records.stories++;
    ['saeed', 'khalfan', 'obaid', 'juma'].forEach(function (id) { var p = World.where(id); if (p && p.act === 'majlis') World.addPts(s, id, OD.FRIENDSHIP.majlis); });
    M.ok = ok;
    var txt = (ok ? 'Well answered! ' : 'The elders laugh kindly: "' + item.a[item.ok] + '." ') + '+' + coins + ' coins' + (M.story ? ' · the story is in your Collection.' : '.');
    document.querySelectorAll('#modal-box [data-ui="wanswer"]').forEach(function (b) { b.disabled = true; });
    if ($('mg-status')) $('mg-status').textContent = txt;
    OD.Audio.play(ok ? 'celebrate' : 'talk');
    setDoneButton('close');
    return ok;
  };

  /* ================= stargazing ================= */
  A.stars = null;
  UI.openStars = function () {
    var w = W(), left = OD.STARS.filter(function (g) { return !w.lore['star_' + g.id]; }), grp = left.length ? left[0] : OD.STARS[S().day % OD.STARS.length];
    A.stars = { grp: grp, next: 0, done: false, bg: [] };
    for (var i = 0; i < 70; i++) A.stars.bg.push([Math.random() * 400, Math.random() * 240, Math.random()]);
    UI.open('stars', title('starsTitle') + '<p class="sub small">Tonight: <b>' + esc(grp.name) + '</b>. Click the numbered stars in order to join them.</p>' +
      '<canvas id="mg" width="400" height="240"></canvas><p class="sub" id="mg-status"></p><div class="row">' + btn('close', 'close') + '</div>');
    var cv = $('mg');
    cv.addEventListener('click', function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 400 / r.width, y = (e.clientY - r.top) * 240 / r.height;
      var pts = A.stars.grp.pts, best = -1, bd = 22;
      pts.forEach(function (p, k) { var d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = k; } });
      if (best >= 0) A.starClick(best);
    });
    loop('stars', drawStars);
  };
  function drawStars(g) {
    var St = A.stars, t = performance.now() / 1000;
    var sky = g.createLinearGradient(0, 0, 0, 240); sky.addColorStop(0, '#0c1030'); sky.addColorStop(1, '#2a2a58');
    g.fillStyle = sky; g.fillRect(0, 0, 400, 240);
    St.bg.forEach(function (b) { g.fillStyle = 'rgba(255,250,225,' + (0.3 + 0.5 * Math.abs(Math.sin(t * (0.5 + b[2]) + b[0]))).toFixed(2) + ')'; g.fillRect(b[0], b[1], 1.5, 1.5); });
    var pts = St.grp.pts;
    g.strokeStyle = '#ffe9a0'; g.lineWidth = 1.5; g.beginPath();
    for (var i = 1; i < St.next; i++) { g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); }
    g.stroke();
    pts.forEach(function (p, k) {
      var on = k < St.next, r = on ? 4 : 3 + Math.sin(t * 3 + k) * 0.6;
      g.fillStyle = on ? '#fff6c0' : '#dfe6ff'; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill();
      if (!on && !St.done) { g.fillStyle = '#9fb0e0'; g.font = '11px sans-serif'; g.fillText(String(k + 1), p[0] + 6, p[1] - 6); }
    });
    g.fillStyle = '#3a2a1a'; g.fillRect(0, 222, 400, 18); g.fillStyle = '#2a1e12'; for (var x = 0; x < 400; x += 26) g.fillRect(x, 214 + (x % 3) * 2, 18, 10);
  }
  A.starClick = function (k) {
    var St = A.stars; if (!St || St.done) return null;
    if (k !== St.next) { if ($('mg-status')) $('mg-status').textContent = 'Find star number ' + (St.next + 1) + '.'; return false; }
    St.next++;
    if (St.next >= St.grp.pts.length) {
      St.done = true;
      var s = S(), w = s.world, first = !w.lore['star_' + St.grp.id];
      w.lore['star_' + St.grp.id] = s.day; w.starNight = s.day; w.records.stars++;
      var lore = OD.LORE['star_' + St.grp.id];
      if ($('mg-status')) $('mg-status').innerHTML = '<b>' + esc(lore.title) + '</b> — ' + esc(lore.text) + (first ? ' (New page in your Collection.)' : '');
      OD.Audio.play('chime');
    }
    return true;
  };

  /* ================= the travelling merchant ================= */
  UI.openMerchant = function () {
    var s = S(), rows = '';
    OD.MERCHANT.goods.forEach(function (g, i) {
      var name = g.seeds ? g.n + ' ' + OD.CROPS[g.seeds].seed.toLowerCase() : (g.relic ? 'Old map piece (for your Collection)' : OD.GOODS[g.id].name);
      var owned = g.relic && s.world.collection[g.relic];
      rows += '<div class="shop-row"><div class="name">' + esc(name) + '</div>' + (owned ? '<span class="owned">' + T('owned') + '</span>' : UI.priceTag(g.price) + btn('wmbuy', 'buy', 'primary', i, s.coins < g.price)) + '</div>';
    });
    UI.open('merchant', '<div class="talk small-talk">' + portrait('merchant') + '<div>' + '<h2>Bader\'s goods</h2><p class="sub small">' + esc(OD.PEOPLE.merchant.chat[0]) + ' · ' + s.coins + ' coins</p></div></div>' + rows + '<div class="row">' + btn('close', 'close') + '</div>');
  };
  A.merchantBuy = function (i) {
    var s = S(), g = OD.MERCHANT.goods[i]; if (!g || s.coins < g.price) return false;
    if (g.relic && s.world.collection[g.relic]) return false;
    s.coins -= g.price;
    if (g.seeds) s.seeds[g.seeds] += g.n;
    else if (g.relic) World.addRelic(s, g.relic);
    else { s.world.items[g.id]++; if (g.id === 'hood') s.world.falcon.hood = true; }
    OD.UI.refreshHotbar();
    return true;
  };

  /* ================= the Activities window (Menu) ================= */
  UI.openActivities = function () {
    var s = S(), ideas = World.ideas(s).map(function (i) { return '<li>' + esc(i) + '</li>'; }).join(''), rows = '';
    LIST.forEach(function (a) {
      var why = A.available(s, a.id);
      rows += '<div class="shop-row act-row"><div class="name">' + esc(a.name) + '<span class="small">' + esc(a.desc) + ' <i>' + esc(a.where) + '</i>' + (why ? ' — ' + esc(why) : '') + '</span></div>' +
        btn('act', '', why ? '' : 'primary', a.id, !!why && a.id !== 'treasures', null, a.id === 'treasures' ? 'Album' : 'Play') + '</div>';
    });
    // v1.9: the pastimes come first (their own page in the Journal has the details)
    var pt = OD.Pastimes ? '<h3 class="set-head">' + T('pastimesBtn') + '</h3>' + OD.Pastimes.journalBody(s) : '';
    UI.open('activities', title('activitiesTitle') + '<p class="sub small">' + T('activitiesNote') + '</p><h3 class="set-head">' + T('todayIdeas') + '</h3><ul class="help ideas">' + ideas + '</ul>' + pt +
      '<h3 class="set-head">More to do</h3><div class="act-list">' + rows + '</div><div class="row">' + btn('close', 'close') + '</div>');
  };
  A.start = function (id) {
    var s = S(), why = A.available(s, id);
    if (PASTIME_IDS[id] && OD.Pastimes) return OD.Pastimes.start(id);
    if (why && id !== 'treasures') { UI.toast('plain', { t: why }, 'warn'); return false; }
    if (id === 'cooking') UI.openKitchen();
    else if (id === 'weaving') UI.openLoom();
    else if (id === 'majlis') UI.openMajlis();
    else if (id === 'treasures') UI.openJourney('collection');
    else if (id === 'stars') UI.openStars();
    return true;
  };

  /* ================= the Journey screen: friends, collection, records ================= */
  var openJourney = UI.openJourney;
  UI.openJourney = function (tab) {
    UI.journeyTab = typeof tab === 'string' ? tab : 'lands';
    var s = S(), w = s.world, body = '';
    if (UI.journeyTab === 'lands') { openJourney(); addTabs(); return; }
    if (UI.journeyTab === 'pastimes' && OD.Pastimes) body = OD.Pastimes.journalBody(s);     // v1.9
    else if (UI.journeyTab === 'friends') {
      OD.FRIENDS.forEach(function (id) {
        var P = OD.PEOPLE[id], f = w.friends[id], hn = World.hearts(s, id), next = (OD.HEART_REWARDS[id] || [])[hn];
        var known = Object.keys(f.known).map(function (k) { return itemName(k) + ' ' + ({ loves: '♥♥', likes: '♥', neutral: '·', dislikes: '✗' })[f.known[k]]; }).join(', ');
        body += '<div class="shop-row friend">' + portrait(id) + '<div class="name">' + esc(P.name) + ' <span class="small">' + esc(P.role) + '</span>' + heartsHtml(hn) +
          '<span class="small">' + (next ? 'Next heart: ' + esc(World.rewardText(next)) : 'Best friends!') + (known ? ' · Gifts: ' + esc(known) : '') + '</span></div></div>';
      });
    } else if (UI.journeyTab === 'collection') {
      OD.TREASURES.sets.forEach(function (set) {
        body += '<div class="album-set"><b>' + esc(set.name) + '</b> <span class="small">(complete the set: +' + set.reward + ' coins)</span><div class="album-row">' +
          set.items.map(function (it) { var got = w.collection[it.id]; return '<div class="album-slot' + (got ? ' got' : '') + '">' + (got ? '<span class="relic r-' + set.id + '"></span>' + esc(it.name) : '?') + '</div>'; }).join('') + '</div></div>';
      });
      var lore = Object.keys(w.lore).map(function (k) { var L = OD.LORE[k] || (k.indexOf('story') === 0 ? { title: OD.STORIES[+k.slice(5)].title } : null); return L ? '<li>' + esc(L.title) + '</li>' : ''; }).join('');
      body += '<h3 class="set-head">Story pages (' + Object.keys(w.lore).length + ')</h3>' + (lore ? '<ul class="help">' + lore + '</ul>' : '<p class="sub small">Make friends, visit the majlis and look at the stars to collect stories.</p>');
    } else {
      var r = w.records, PP = OD.Pastimes ? OD.Pastimes.get(s) : null;
      var rows = [['Falconry', PP ? OD.Pastimes.bestText('falconry', s) : 'falcon level ' + w.falcon.level], ['Camel races', r.races + ' raced, ' + r.raceWins + ' won' + (r.raceBest ? ', best place ' + r.raceBest : '')],
        ['Trophy shelf', PP && PP.race.trophies.length ? PP.race.trophies.map(function (t) { return ['🥇', '🥈', '🥉'][t.place - 1]; }).join(' ') : 'empty — race on a Friday!'], ['Haggling', r.haggles + ' deals, best extra ' + r.haggleBest + ' coins'],
        ['Cooking', r.cooked + ' dishes'], ['Sadu weaving', r.woven + ' pieces (' + w.tentDecor + ' hanging in your tent)'], ['Majlis', r.riddles + ' riddles solved, ' + r.stories + ' stories heard'],
        ['Oasis Museum', PP ? Object.keys(PP.maps.found).length + ' of ' + OD.TREASURE2.finds.length + ' old treasures' : '—'],
        ['Stars', r.stars + ' star groups joined'], ['Treasures', r.treasures + ' found'], ['Gifts', r.gifts + ' given'], ['Lost goats found', r.goats]];
      body = '<table class="help-table">' + rows.map(function (x) { return '<tr><td><b>' + x[0] + '</b></td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>';
    }
    UI.open('journey', '<h2>' + (UI.journeyTab === 'pastimes' ? T('pastimesTitle') : T('journeyTitle')) + '</h2><div class="journey-body">' + body + '</div><div class="row">' + btn('close', 'close', 'primary') + '</div>');
    addTabs();
  };
  function addTabs() {
    var box = $('modal-box'), x = box.querySelector('.x-close');
    var tabs = document.createElement('div'); tabs.className = 'tabs journey-tabs';
    tabs.innerHTML = [['lands', 'landsTab'], ['pastimes', 'pastimesTab'], ['friends', 'friendsTab'], ['collection', 'collectionTab'], ['records', 'recordsTab']].map(function (t) {
      return '<button type="button" class="tab' + (UI.journeyTab === t[0] ? ' on' : '') + '" data-ui="jtab" data-arg="' + t[0] + '">' + T(t[1]) + '</button>';
    }).join('');
    box.insertBefore(tabs, x ? x.nextSibling : box.firstChild);
    box.querySelectorAll('canvas[data-portrait]').forEach(function (c) { OD.Art.portrait(c.getContext('2d'), c.getAttribute('data-portrait')); });
  }

  /* ================= shared helpers ================= */
  function loop(name, draw) {
    (function frame() {
      if (UI.modal !== name) return;
      var cv = $('mg'); if (!cv) return;
      draw(cv.getContext('2d'));
      requestAnimationFrame(frame);
    })();
  }
  function setDoneButton(action) {
    var row = document.querySelector('#modal-box .row:last-child');
    if (row) { row.innerHTML = btn(action, 'ok', 'primary'); var b = row.querySelector('button'); if (b) b.focus(); }
  }

  /* ================= buttons ================= */
  UI.onModalClickWorld = function (a, arg) {
    var s = S(), parts;
    switch (a) {
      case 'wperson': UI.openPerson(arg); return true;
      case 'wgift': UI.openGift(arg); return true;
      case 'wgive':
        parts = arg.split(':');
        var r = World.give(s, parts[0], parts[1]);
        if (r === 'done') UI.toast('giftDone', { who: OD.PEOPLE[parts[0]].name }, 'warn');
        else if (r) { UI.toast('react' + r.charAt(0).toUpperCase() + r.slice(1), { who: OD.PEOPLE[parts[0]].name }, 'good'); OD.Audio.play(r === 'loves' ? 'celebrate' : 'chime'); }
        UI.openGift(parts[0]); return true;
      case 'wtea': UI.openTea(); return true;
      case 'wcaravan': UI.openCaravan(); return true;
      case 'wforge': UI.openForge(); return true;
      case 'wkhalfan': UI.openKhalfan('turns'); return true;
      case 'wmerchant': UI.openMerchant(); return true;
      case 'wmbuy': if (A.merchantBuy(+arg)) { OD.Audio.play('coinBuy'); if (OD.Save) OD.Save.request('buy'); } else UI.toast('notEnough', null, 'warn'); UI.openMerchant(); return true;
      case 'wfeast': if (World.feast(s)) { UI.toast('weddingFeast', { e: 30 }, 'good'); OD.Audio.play('celebrate'); } UI.close(); return true;
      case 'buyitem':
        var gd = OD.GOODS[arg], gp = gd ? OD.Season.goodsPrice(arg) : 0;
        if (gd && s.coins >= gp) { s.coins -= gp; s.world.items[arg]++; if (arg === 'hood') s.world.falcon.hood = true; OD.Audio.play('coinBuy'); UI.toast('bought', { n: 1, item: gd.name }, 'good'); if (OD.Save) OD.Save.request('buy'); }
        else UI.toast('notEnough', null, 'warn');
        if (UI.modal === 'person') UI.openPerson(UI.personWho); else UI.openShop();
        return true;
      case 'sellx':
        var price = arg === 'sadu' || arg === 'strip' ? OD.WEAVE.sell[arg] : OD.DISHES[arg].sell;
        if (World.takeItem(s, arg) || (arg === 'strip' && s.world.crafts.strip > 0 && s.world.crafts.strip--)) { s.coins += price; OD.Game.stat('earned', price); OD.Audio.play('coinSell'); UI.toast('sold', { p: price }, 'good'); if (OD.Save) OD.Save.request('sell'); }
        UI.openShop(); return true;
      case 'act': A.start(arg); return true;
      case 'activities': UI.openActivities(); return true;
      case 'wkitchen': UI.openKitchen(); return true;
      case 'wcook': UI.openCookGame(arg); return true;
      case 'wquick': if (A.cook(s, arg, false)) { OD.Audio.play('harvest'); UI.toast('bought', { n: 1, item: OD.DISHES[arg].name }, 'good'); } UI.openKitchen(); return true;
      case 'wstir': A.stir(); return true;
      case 'weat': var e = A.eatDish(s, arg); if (e === 'full') UI.toast('full', null, 'warn'); else if (e === 'energyFull') UI.toast('energyFull', null, 'warn'); else if (e === 'ate') { OD.Audio.play('eat'); UI.toast('bought', { n: 1, item: OD.DISHES[arg].name + ' eaten' }, 'good'); } UI.openKitchen(); return true;
      case 'wloom': UI.openLoom(); return true;
      case 'wspin': if (OD.Ranch && OD.Ranch.spin()) UI.toast('plain', { t: '+' + OD.RANCH.spinThread + ' wool thread from your own sheep.' }, 'good'); UI.openLoom(); return true;
      case 'wweave': UI.openWeaveGame(); return true;
      case 'wcell': var L = A.loom; if (L) { L.cells[+arg] = (L.cells[+arg] + 1) % OD.WEAVE.colours.length; var b = document.querySelector('#modal-box [data-ui="wcell"][data-arg="' + arg + '"]'); if (b) b.style.background = OD.WEAVE.colours[L.cells[+arg]]; } return true;
      case 'wcheck': A.weaveCheck(); return true;
      case 'wstrip': if (s.world.items.thread >= 1) { s.world.items.thread--; s.world.crafts.strip++; s.world.records.woven++; OD.Audio.play('harvest'); } UI.openLoom(); return true;
      case 'whang': if (s.world.crafts.sadu > 0 && s.world.tentDecor < OD.WEAVE.maxDecor) { s.world.crafts.sadu--; s.world.tentDecor++; OD.Audio.play('chime'); } UI.openLoom(); return true;
      case 'wanswer': A.answer(arg); return true;
      case 'jtab': UI.openJourney(arg); return true;
    }
    return false;
  };

  /* ================= the souq stall: today's goods, selling dishes and crafts, haggling ================= */
  UI.goodsExtra = function (s) {
    // v1.5: the goods of the season are always on the stall, at the season's price
    var day = OD.weekday(s.day), list = (OD.GOODS_BY_DAY[day] || []).slice(), sid = OD.Season.id(s), sg = OD.SEASON_GOODS[sid] || {};
    Object.keys(sg).forEach(function (id) { if (list.indexOf(id) < 0 && OD.GOODS[id]) list.push(id); });
    return '<h3 class="set-head">Today\'s goods (' + day + ', ' + OD.Season.nameOf(sid) + ')</h3>' + list.map(function (id) {
      var g = OD.GOODS[id], pr = OD.Season.goodsPrice(id, sid), f = sg[id];
      var tag = f ? ' <span class="stag ' + (f < 1 ? 'ok' : 'off') + '">' + (f < 1 ? 'season price −' + Math.round((1 - f) * 100) + '%' : 'scarce this season +' + Math.round((f - 1) * 100) + '%') + '</span>' : '';
      return '<div class="shop-row"><div class="name">' + esc(g.name) + tag + '<span class="small">' + esc(g.desc) + ' · you have ' + s.world.items[id] + '</span></div>' + UI.priceTag(pr) + btn('buyitem', 'buy', 'primary', id, s.coins < pr) + '</div>';
    }).join('');
  };
  UI.sellExtra = function (s) {
    var h = '', w = s.world;
    Object.keys(w.dishes).forEach(function (id) { if (w.dishes[id] > 0) h += '<div class="shop-row"><div class="name">' + esc(OD.DISHES[id].name) + '<span class="small">× ' + w.dishes[id] + ' (cooked)</span></div>' + UI.priceTag(OD.DISHES[id].sell) + btn('sellx', '', 'primary', id, false, null, 'Sell 1') + '</div>'; });
    ['sadu', 'strip'].forEach(function (id) { if (w.crafts[id] > 0) h += '<div class="shop-row"><div class="name">' + itemName(id) + '<span class="small">× ' + w.crafts[id] + ' (woven)</span></div>' + UI.priceTag(OD.WEAVE.sell[id]) + btn('sellx', '', 'primary', id, false, null, 'Sell 1') + '</div>'; });
    return h;          // v1.9: haggling is a Pastime (pt-haggle.js adds its row here)
  };
})(window.OD);
