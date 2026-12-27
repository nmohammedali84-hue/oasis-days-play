/* Oasis Days — v4.7 "The Workshop": its one window (phone landscape first) and the rows in the souq's Sell tab.
 *   on top     the three shelves: what is on each and when it is ready; one Collect button beside them
 *   below      the five recipes: what a batch needs, what you have, what the good sells for; Make
 * Before the workshop is built the window shows what it costs. Rules: workshop.js. */
(function (OD) {
  'use strict';
  var WU = OD.WorkshopUI = {}, UI = OD.UI;
  function Ws() { return OD.Workshop; }
  function cfg() { return OD.WORKSHOP; }
  function e(t) { return OD.esc(t); }
  function wbtn(action, arg, label, cls, off) { return UI.btn(action, '', cls || '', arg, off, null, label); }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function standPrice(s, id) { return OD.Stand ? OD.Stand.price(s, id) : Ws().good(id).price; }

  function buildView(s) {
    var b = cfg().build, m = s.materials || {};
    return '<h2>The Workshop</h2><p class="sub">' + e(OD.t('workshopSign')) + '</p>' +
      '<div class="shade-step next"><b>Workshop</b><span class="small">Three shelves under a palm roof. A few crops become a jar that sells for more: pickled cucumbers and tomato paste first, more recipes as you go. Nothing spoils, and nothing can go wrong.</span>' +
      '<span class="small cost">' + b.coins + ' coins, ' + b.wood + ' palm wood</span></div>' +
      '<p class="sub small">You have ' + s.coins + ' coins and ' + (m.wood || 0) + ' palm wood. Palm wood is sold at the souq.</p>' +
      '<div class="row">' + wbtn('wsbuild', null, 'Build the workshop', 'primary', !Ws().canBuild(s)) + UI.btn('close', 'close') + '</div>';
  }
  function shelves(s) {
    var w = Ws().get(s), h = '<div class="ws-shelves">';
    for (var i = 0; i < cfg().shelves; i++) {
      var job = w.jobs[i], g = job && Ws().good(job.id);
      if (!g) { h += '<div class="ws-shelf empty"><span class="small">empty shelf</span></div>'; continue; }
      var left = job.ready - s.day, rdy = left <= 0;
      h += '<div class="ws-shelf' + (rdy ? ' ready' : '') + '">' + UI.icon(job.id) + '<div><b>' + e(g.name) + '</b><span class="small">' +
        (rdy ? 'ready' : left === 1 ? 'ready tomorrow morning' : 'ready in ' + left + ' days') + '</span></div></div>';
    }
    var n = Ws().readyCount(s);
    return h + wbtn('wscollect', null, n ? 'Collect ' + n : 'Nothing yet', 'primary', !n) + '</div>';
  }
  function recipes(s) {
    var w = Ws().get(s), h = '';
    cfg().order.forEach(function (id) {
      var g = Ws().good(id), known = Ws().known(s, id), have = Ws().have(s, id), more = g.learn - w.made;
      var needs = Object.keys(g.needs).map(function (c) { var d = OD.CROPS[c]; return g.needs[c] + ' ' + (g.needs[c] === 1 ? d.name : d.plural).toLowerCase() + ' (you have ' + Ws().cropsFor(s, c) + ')'; }).join(', ');
      h += '<div class="shop-row' + (known ? '' : ' locked') + '">' + UI.icon(id) + '<div class="name">' + e(g.name) +
        '<span class="small">' + (known ? 'needs ' + e(needs) + (Ws().days(id) > 1 ? ' · takes ' + Ws().days(id) + ' days' : '') : e(g.how)) + '</span>' +
        '<span class="small">' + (have ? '<b>' + have + ' in your workshop</b> · ' : '') + (known ? '' : 'souq ' + g.price + ' · ') + 'on your stand ' + standPrice(s, id) + '</span></div>' +
        (known ? UI.priceTag(g.price) + wbtn('wsmake', id, 'Make', 'primary', !Ws().canStart(s, id)) : '<span class="stag off">make ' + pl(more, 'more good', 'more goods') + ' to learn</span>') + '</div>';
    });
    return h;
  }

  WU.open = function () {
    var s = OD.Game.state, w = Ws().get(s);
    if (!w.built) { UI.open('workshop', buildView(s)); return 'workshop'; }
    UI.open('workshop', '<h2>Your Workshop</h2>' +
      '<p class="sub small">One batch makes one good and is ready the next morning. Nothing spoils. Sell your goods at the souq, or put them on your farm stand.</p>' +
      shelves(s) +
      '<h3 class="stand-h">Recipes (' + pl(w.made, 'good', 'goods') + ' made so far)</h3>' + recipes(s) +
      '<div class="row">' + UI.btn('close', 'close') + '</div>');
    return 'workshop';
  };

  /* the souq: sell your goods there too */
  var sell0 = UI.sellExtra;
  UI.sellExtra = function (s) {
    var h = sell0 ? sell0(s) : '', rows = '';
    if (!OD.Workshop || !s.workshop) return h;
    cfg().order.forEach(function (id) {
      var n = Ws().have(s, id), g = Ws().good(id); if (n <= 0) return;
      rows += '<div class="shop-row">' + UI.icon(id) + '<div class="name">' + e(g.name) + '<span class="small">× ' + n + ' from your workshop</span></div>' + UI.priceTag(g.price) +
        wbtn('wssell', id, 'Sell 1', n > 1 ? '' : 'primary') + (n > 1 ? wbtn('wssellall', id, 'Sell ' + n, 'primary') : '') + '</div>';
    });
    return h + (rows ? '<h3 class="set-head">From your workshop</h3>' + rows : '');
  };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    var s = OD.Game.state, n, p, g;
    switch (a) {
      case 'wsbuild': Ws().build(); WU.open(); return true;
      case 'wsmake': if (Ws().start(arg)) OD.Audio.play('click'); WU.open(); return true;
      case 'wscollect': Ws().collect(); WU.open(); return true;
      case 'wssell': case 'wssellall':
        g = Ws().good(arg); n = a === 'wssell' ? 1 : Ws().have(s, arg); p = Ws().sell(s, arg, n);
        if (p) { OD.Audio.play('coinSell'); UI.toast('workshopSold', { n: n, good: n === 1 ? g.one : g.plural, p: p }, 'good'); if (OD.Save) OD.Save.request('sell'); }
        UI.openShop('sell'); return true;
    }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
