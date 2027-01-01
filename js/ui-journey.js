/* Oasis Days — v1.2 screens: the Journey (5 land cards), the mission tracker at the side
 * of the screen, mission banners, chapter story scenes, Obaid's forge (tool upgrades),
 * Khalfan's water-turn board and the falaj repair panel. */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, UI = OD.UI, Ch = OD.Chapters;
  var T = UI.T, btn = UI.btn, title = UI.title, portrait = UI.portrait, bar = UI.bar;
  var $ = function (id) { return document.getElementById(id); };
  var lastTracker = '';

  function stars(n, max) { var h = ''; for (var i = 0; i < max; i++) h += '<span class="star' + (i < n ? ' on' : '') + '">★</span>'; return h; }

  /* ---------------- mission tracker (side panel) ---------------- */
  UI.updateTracker = function (game) {
    var el = $('tracker'), s = game.state;
    if (!el || !s || !s.journey) return;
    var open = s.journey.trackerOpen !== false, land = Ch.current(s), html;
    var hide = game.mode !== 'play' || UI.isOpen() || game.cutscene;
    if (!open) html = '<button type="button" class="tr-toggle" data-tr="open">▸ ' + T('show') + '</button>';
    else {
      var act = Ch.active(s);
      html = '<div class="tr-head"><b>' + OD.esc(land.name) + '</b><button type="button" class="tr-toggle" data-tr="close" title="' + T('hide') + '">▾</button></div>';
      if (!act.length) html += '<div class="tr-row done">' + T('trackerAllDone') + '</div>';
      act.forEach(function (m) {
        var have = Ch.progress(s, m, land), goal = m.goal, pctTxt = m.check === 'falajGoal' ? have + '%' : have + '/' + goal;
        html += '<div class="tr-row"><span class="tr-text">' + OD.esc(Ch.text(s, m)) + '</span><span class="tr-num">' + pctTxt + '</span>' + bar(have / goal) + '</div>';
      });
      if (OD.Fest && OD.Fest.trackerRow) html += OD.Fest.trackerRow(s);      // v2.6.1 the coming festival and its basket
      if (OD.Fair && OD.Fair.trackerRow) html += OD.Fair.trackerRow(s);      // v4.8 the season fair and your best show crop
      if (OD.Mapper) html += OD.Mapper.trackerRow(s);      // v5.7 the map maker
    }
    // v1.9.8: see-through when the farmer is behind it (v2.2: only the farmer)
    if (open && !hide) el.classList.toggle('peek', trackerCovers(game, el));
    var key = html + hide;
    if (key !== lastTracker) {
      lastTracker = key;
      el.innerHTML = html;
      el.classList.toggle('hidden-by-menu', hide);
      el.classList.toggle('collapsed', !open);
    }
  };
  /* does the tracker sit over the farmer right now? (world pixels) */
  var coverT = 0, coverV = false;
  function trackerCovers(game, el) {
    var now = performance.now();
    if (now - coverT < 150) return coverV;                       // a few times a second is enough
    coverT = now;
    var cv = document.getElementById('view'), R = OD.Render, p = game.player;
    if (!cv || !R || !p || !el.offsetWidth) return (coverV = false);
    var cr = cv.getBoundingClientRect(), tr = el.getBoundingClientRect(), Z = R.Z();
    if (!cr.width) return (coverV = false);
    var k = OD.VIEW_W / Z / cr.width, pad = 10;
    var x0 = R.camX() + (tr.left - cr.left) * k - pad, x1 = R.camX() + (tr.right - cr.left) * k + pad;
    var y0 = R.camY() + (tr.top - cr.top) * k - pad, y1 = R.camY() + (tr.bottom - cr.top) * k + pad;
    function hit(ax0, ay0, ax1, ay1) { return ax1 > x0 && ax0 < x1 && ay1 > y0 && ay0 < y1; }
    if (hit(p.x - 8, p.y - 28, p.x + 8, p.y + 2)) return (coverV = true);
    // v2.2: only the farmer makes it see-through; the sheep pen and barn yard no longer fade it (it stayed faint most of the day)
    return (coverV = false);
  }
  UI.trackerCovers = trackerCovers;
  UI.initTracker = function () {
    var el = $('tracker');
    el.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-tr]');
      if (!b || !OD.Game.state) return;
      e.preventDefault();
      OD.Game.state.journey.trackerOpen = b.getAttribute('data-tr') === 'open';
      OD.Audio.play('click');
    });
  };

  /* ---------------- mission banner ---------------- */
  UI.missionBanner = function (text, kind) {
    var el = $('mission-banner');
    if (!el) return;
    el.textContent = text;
    el.className = 'show ' + (kind || 'mission');
    document.body.classList.add('banner-up');                 // v4.1: toasts step down under the banner
    UI.missionText = text;
    clearTimeout(UI.missionTimer);
    UI.missionTimer = setTimeout(function () { el.className = ''; document.body.classList.remove('banner-up'); }, 3200);
  };

  /* ---------------- chapter story scene (3-5 lines with portraits) ---------------- */
  UI.openScene = function (lines, heading, then) {
    UI.scene = { lines: lines, i: 0, heading: heading, then: then || null };
    showScene();
  };
  function showScene() {
    var sc = UI.scene, line = sc.lines[sc.i], who = line[0], p = OD.PEOPLE[who];
    var text = String(line[1]).replace(/\{camel\}/g, OD.Game.state ? OD.Game.state.camel.name : C.camelName);
    var dots = sc.lines.map(function (x, k) { return '<span class="dot' + (k === sc.i ? ' on' : '') + '"></span>'; }).join('');
    OD.Audio.play('talk');
    UI.open('scene', '<h2>' + OD.esc(sc.heading) + '</h2><div class="talk">' + portrait(who) + '<div><div class="talk-name">' + OD.esc(p.name) +
      ' <span class="small">' + OD.esc(p.role) + '</span></div><p class="talk-text">“' + OD.esc(text) + '”</p></div></div>' +
      '<div class="dots">' + dots + '</div><div class="row">' + btn('scenenext', sc.i < sc.lines.length - 1 ? 'sceneNext' : 'ok', 'primary') + '</div>');
  }
  UI.sceneNext = function () {
    var sc = UI.scene;
    if (!sc) { UI.close(); return; }
    sc.i++;
    if (sc.i < sc.lines.length) { showScene(); return; }
    UI.scene = null; UI.close();
    if (sc.then) sc.then();
  };

  /* ---------------- the Journey screen ---------------- */
  UI.openJourney = function () {
    var s = OD.Game.state, lv = OD.Level.level(s), nx = OD.Level.next(s), cards = '';
    OD.LANDS.forEach(function (land, i) {
      var unlocked = Ch.unlocked(land.id, s), prev = land.after ? Ch.landById(land.after) : OD.LANDS[i - 1], cls = 'land-card' + (land.soon ? ' soon' : '') + (!unlocked && !land.soon ? ' locked' : '') + (s.journey.land === land.id ? ' current' : '') + (s.journey.done[land.id] ? ' done' : '');
      var body = '';
      if (land.soon) body = '<div class="land-lock">' + T('comingSoonLand') + '</div><p class="teaser">' + OD.esc(land.teaser) + '</p>';
      else if (!unlocked) body = '<div class="land-lock">🔒 ' + T('locked', { prev: prev ? prev.name : '' }) + '</div>' + missionList(s, land, true);
      else body = missionList(s, land, false);
      var st = land.stars ? '<div class="land-stars">' + stars(Ch.stars(s, land), land.stars.length) + '</div>' : '';
      cards += '<div class="' + cls + '" style="--land:' + land.color + '"><div class="land-num">' + (i + 1) + '</div><div class="land-name">' + OD.esc(land.name) + '</div>' + st +
        (land.mood ? '<div class="land-mood">' + OD.esc(land.mood) + '</div>' : '') + body +
        (land.reward && !land.soon ? '<div class="land-reward"><b>' + T('reward') + ':</b> ' + OD.esc(land.reward.text) + '</div>' : '') + '</div>';
    });
    UI.open('journey', '<div class="journey-head"><h2>' + T('journeyTitle') + '</h2><div class="lv-box"><b>' + T('levelTitle', { n: lv }) + '</b>' +
      bar(nx ? (s.xp - OD.Level.info(lv).xp) / (nx - OD.Level.info(lv).xp) : 1) + '<span class="small">' + (nx ? T('xpLabel', { xp: s.xp, next: nx }) : T('xpMax', { xp: s.xp })) + '</span></div></div>' +
      (OD.Soil ? '<div class="soil-key"><b>Soil of your beds:</b> ' + OD.Soil.keyHtml(s) + '</div>' : '') + '<div class="land-row">' + cards + '</div><div class="row">' + btn('close', 'close', 'primary') + '</div>');
  };
  function missionList(s, land, dim) {
    var h = '<ul class="m-list">';
    land.missions.forEach(function (m) {
      var done = Ch.isDone(s, m), have = Ch.progress(s, m, land);
      h += '<li class="' + (done ? 'ok' : '') + '">' + (done ? '✓' : '○') + ' ' + OD.esc(Ch.text(s, m)) + (done || dim ? '' : ' <span class="m-num">' + (m.check === 'falajGoal' ? have + '%' : have + '/' + m.goal) + '</span>') + '</li>';
    });
    h += '</ul><div class="m-stars-title">' + T('starsLabel') + '</div><ul class="m-list stars">';
    (land.stars || []).forEach(function (m) {
      var done = Ch.isDone(s, m), have = Ch.progress(s, m, land);
      h += '<li class="' + (done ? 'ok' : '') + '">' + (done ? '★' : '☆') + ' ' + OD.esc(Ch.text(s, m)) + (done || dim ? '' : ' <span class="m-num">' + have + '/' + m.goal + '</span>') + '</li>';
    });
    return h + '</ul>';
  }

  /* ---------------- Obaid's forge: tool upgrades ---------------- */
  UI.openForge = function () {
    var s = OD.Game.state, rows = '';
    ['hoe', 'can', 'bag'].forEach(function (kind) {
      var cur = OD.Tools.cur(s, kind), nx = OD.Tools.nextOf(s, kind);
      rows += '<div class="shop-row"><canvas class="icon" data-icon="' + (kind === 'bag' ? 'bagTool' : kind) + '" width="16" height="16"></canvas>' +
        '<div class="name">' + OD.esc(cur.name) + '<span class="small">' + OD.esc(cur.desc) + (nx ? ' — ' + T('toolNext', { tool: nx.name }) + ': ' + OD.esc(nx.desc) : ' — ' + T('toolMax')) + '</span></div>' +
        (nx ? UI.priceTag(nx.price) + btn('buytool', 'upgradeBuy', 'primary', kind, s.coins < nx.price) : '<span class="owned">' + T('owned') + '</span>') + '</div>';
    });
    UI.open('forge', '<div class="shop-head">' + title('blacksmith') + '<div class="purse"><canvas class="icon" data-icon="coin" width="16" height="16"></canvas><b>' + s.coins + '</b></div></div>' +
      '<div class="talk small-talk">' + portrait('obaid') + '<p>' + T('blacksmithHello') + '</p></div>' + rows +
      '<div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- Khalfan: water turns, materials, advice ---------------- */
  UI.openKhalfan = function (tab) {
    if (tab) UI.khalfanTab = tab;
    var s = OD.Game.state, F = OD.FALAJ, body = '';
    if (UI.khalfanTab === 'turns') {
      var now = OD.Falaj.turnAt(s.minute);
      body = '<p class="sub small">' + T('turnIntro') + '</p><table class="help-table turns"><tr><th>Plot</th><th>Turn</th><th>Channel</th></tr>';
      Object.keys(F.plots).forEach(function (p) {
        var blk = OD.Falaj.blocker(s, p);
        body += '<tr class="' + (now === p ? 'now' : '') + '"><td><b>' + T('plotLabel', { p: p }) + '</b>' + (now === p ? ' 💧' : '') + '</td><td>' + OD.Falaj.turnText(p) + '</td><td>' +
          (blk ? '<span class="late">' + T('turnBlocked', { s: F.sections[blk].name }) + '</span>' : '<span class="done">' + T('turnFlows') + '</span>') + '</td></tr>';
      });
      body += '</table><p class="sub small"><b>' + (now ? T('turnNow', { p: now }) : T('turnNone')) + '</b></p>';
    } else if (UI.khalfanTab === 'materials') {
      body = '<p class="sub">' + T('materials', { stone: s.materials.stone, wood: s.materials.wood }) + '</p><div class="row">' +
        btn('buymat', 'buyStone', 'primary', 'stone', s.coins < F.stonePrice) + UI.priceTag(F.stonePrice) +
        btn('buymat', 'buyWood', '', 'wood', s.coins < F.woodPrice) + UI.priceTag(F.woodPrice) + '</div>';
      Object.keys(F.sections).forEach(function (k) {
        var d = F.sections[k];
        body += '<div class="shop-row"><div class="name">' + OD.esc(d.name) + '<span class="small">' + T('repairNeed', d.cost) + '</span></div>' +
          (OD.Falaj.repaired(s, k) ? '<span class="owned">' + T('goalDone') + '</span>' : '') + '</div>';
      });
    } else {
      var P = OD.PEOPLE.khalfan;
      body = '<div class="talk small-talk">' + portrait('khalfan') + '<p>“' + OD.esc(P.chat[(s.day + (UI.khalfanN || 0)) % P.chat.length]) + '”</p></div><div class="row">' + btn('khalfanmore', 'next') + '</div>';
    }
    function tabBtn(id, key) { return '<button type="button" class="tab' + (UI.khalfanTab === id ? ' on' : '') + '" data-ui="khalfantab" data-arg="' + id + '">' + T(key) + '</button>'; }
    UI.open('khalfan', '<div class="talk small-talk">' + portrait('khalfan') + '<div>' + title('khalfanTitle') + '<p class="sub small">' + T('materials', { stone: s.materials.stone, wood: s.materials.wood }) + ' · ' + s.coins + ' coins</p></div></div>' +
      '<div class="tabs">' + tabBtn('turns', 'tabTurns') + tabBtn('materials', 'tabMaterials') + tabBtn('advice', 'tabAdvice') + '</div>' +
      '<div class="shop-body">' + body + '</div><div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- repairing a broken falaj section ---------------- */
  UI.openRepair = function (sec) {
    var s = OD.Game.state, d = OD.FALAJ.sections[sec], st = OD.Falaj.canRepair(s, sec), c = d.cost;
    UI.repairSec = sec;
    var msg = st === 'needs' ? T('repairFirst', { s: OD.FALAJ.sections[d.needs].name }) : T('repairNeed', c);
    UI.open('repair', '<div class="talk small-talk">' + portrait('khalfan') + '<div>' + '<h2>' + OD.esc(OD.t('repairTitle', { s: d.name })) + '</h2>' +
      '<p class="sub">' + msg + '</p><p class="sub small">' + T('materials', { stone: s.materials.stone, wood: s.materials.wood }) + ' · ' + s.coins + ' coins</p></div></div>' +
      '<div class="row">' + btn('repair', 'repairBtn', 'primary', sec, st !== 'ok') + btn('close', 'close') + '</div>');
  };

  /* buttons on these screens (called from UI.onModalClick) */
  UI.onModalClickExtra = function (a, arg) {
    var s = OD.Game.state;
    switch (a) {
      case 'journey': UI.openJourney(); return true;
      case 'scenenext': UI.sceneNext(); return true;
      case 'buytool':
        if (OD.Game.buyTool(arg)) { OD.Audio.play('coinBuy'); OD.Audio.play('levelup'); UI.toast('toolGot', { tool: OD.Tools.cur(s, arg).name }, 'good'); } else UI.toast('notEnough', null, 'warn');
        UI.openForge(); return true;
      case 'khalfantab': UI.openKhalfan(arg); return true;
      case 'khalfanmore': UI.khalfanN = (UI.khalfanN || 0) + 1; UI.openKhalfan('advice'); return true;
      case 'buymat':
        if (OD.Game.buyMaterial(arg, 1)) { OD.Audio.play('coinBuy'); UI.toast(arg === 'stone' ? 'stonesGot' : 'woodGot', { n: 1 }, 'good'); } else UI.toast('notEnough', null, 'warn');
        if (UI.modal === 'khalfan') UI.openKhalfan(); else UI.openShop();
        return true;
      case 'repair':
        if (OD.Falaj.repair(s, arg)) {
          UI.close();
          OD.Audio.play('celebrate'); OD.Audio.play('water');
          OD.Areas.falaj.tilesOf('section', arg).forEach(function (t) { OD.Game.burst(t, ['#9adcf0', '#ffffff', '#3a9cc2'], 10, -2); });
          UI.toast('repairDone', { p: OD.Falaj.plotFor(arg) }, 'good');
          OD.Falaj.update(0, OD.Game);
        } else { UI.toast('notEnoughMat', null, 'warn'); UI.openRepair(arg); }
        return true;
    }
    return false;
  };
})(window.OD);
