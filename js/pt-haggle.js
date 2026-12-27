/* Oasis Days — v1.9 pastime 3: SOUQ HAGGLING, from day 3, at the souq stall (Sell tab).
 * When you carry a full basket (6 of one crop) you may choose "Haggle". Pick a trader: each
 * has a personality (likes polite words, a good laugh, straight talk or good manners) and
 * remembers how you treated them last time. The trader offers the normal price; you answer
 * with one of three replies — polite, firm or a joke. Their patience face shows their mood.
 * A good haggle gives up to +20%; if their patience runs out they pay only the normal price
 * (never less). The extra is paid for one basket a day. Numbers and lines: OD.HAGGLE2. */
(function (OD) {
  'use strict';
  var PT = OD.Pastimes, UI = OD.UI, HG = OD.HAGGLE2, btn = UI.btn;
  function S() { return OD.Game.state; }
  function esc(x) { return OD.esc(String(x)); }
  var $ = function (id) { return document.getElementById(id); };
  var HA = PT.games.haggle = {};
  HA.why = function (s) { return s.area === 'village' ? '' : 'Haggle at the souq stall in the Souq Village (Sell tab).'; };
  HA.open = function () { UI.openShop('sell'); };
  HA.traders = function (s) { return Object.keys(HG.traders).filter(function (id) { return !HG.traders[id].onlyWhenHere || OD.Oasis.rashidHere(s); }); };
  HA.memory = function (s, id) { var P = PT.get(s); return P.traders[id] || (P.traders[id] = { deals: 0, rapport: 0, style: '' }); };
  HA.fair = function (crop, n) { return n * OD.Season.sellPrice(crop); };
  HA.basketCrops = function (s) { return OD.CROP_ORDER.filter(function (c) { return !OD.CROPS[c].feed && OD.Inv.carried(s, c) >= HG.basket; }); };

  /* ---------- the Sell tab: a "Haggle" row under the crops ---------- */
  var sellExtra0 = UI.sellExtra;
  UI.sellExtra = function (s) {
    var h = sellExtra0 ? sellExtra0(s) : '';
    if (!PT.unlocked('haggle', s)) return h;
    var crops = HA.basketCrops(s), done = PT.paidToday('haggle', s);
    h += '<h3 class="set-head">Haggle (optional) <span class="small">— a full basket is ' + HG.basket + ' of one crop</span></h3>';
    if (done) h += '<p class="sub small">You haggled today — come back tomorrow for another good deal. (Selling at the normal price works as always.)</p>';
    else if (!crops.length) h += '<p class="sub small">Carry a full basket (' + HG.basket + ' of one crop) to haggle for up to 20% more.</p>';
    else h += '<div class="row">' + crops.map(function (c) { return btn('pthag', '', '', c, false, null, 'Haggle: ' + HG.basket + ' ' + OD.CROPS[c].plural); }).join('') + '</div>';
    return h;
  };

  /* ---------- choose a trader ---------- */
  UI.openHaggle = function (crop) {
    var s = S(), fair = HA.fair(crop, HG.basket);
    var rows = HA.traders(s).map(function (id) {
      var t = HG.traders[id], m = HA.memory(s, id);
      var knows = m.deals > 0 ? 'Likes ' + t.likes + '. ' + m.deals + ' deal' + (m.deals > 1 ? 's' : '') + ' with you.' : 'You have not haggled with ' + t.name + ' yet.';
      return '<div class="shop-row">' + UI.portrait(id) + '<div class="name">' + esc(t.name) + '<span class="small">' + esc(knows) + '</span></div>' + btn('pthagwho', '', 'primary', crop + ':' + id, false, null, 'Haggle') + '</div>';
    }).join('');
    UI.open('pthaggle', '<h2>Haggle a basket</h2><p class="sub small">A basket of ' + HG.basket + ' ' + esc(OD.CROPS[crop].plural) + '. Normal price: <b>' + fair + ' coins</b>. Who will you sell to?</p>' + rows +
      '<div class="row">' + btn('pthagback', 'back', '', null) + '</div>');
  };

  /* ---------- the deal ---------- */
  HA.deal = null;
  HA.start = function (crop, who) {
    var s = S(), t = HG.traders[who], m = HA.memory(s, who), fair = HA.fair(crop, HG.basket);
    var greet = m.deals ? t.back[m.rapport >= 1 ? 0 : (m.rapport >= 0 ? 1 : 2)] : '';
    HA.deal = { crop: crop, who: who, fair: fair, offer: fair, patience: Math.max(1, Math.min(5, HG.patience + Math.round(m.rapport))), round: 0, done: false, rude: false, styles: [],
      line: (greet ? greet + ' ' : '') + t.offer.replace('{fair}', fair) };
    OD.Audio.play('ptStart');
    render();
    return HA.deal;
  };
  function line(t, key, H) { return t[key].replace('{fair}', H.fair).replace('{offer}', H.offer); }
  /* one reply: 'polite' | 'firm' | 'joke' */
  HA.reply = function (style) {
    var H = HA.deal; if (!H || H.done || H.rude || H.round >= HG.rounds) return null;
    var t = HG.traders[H.who], mood = t.mood[style] || 0, cap = Math.round(H.fair * (1 + HG.maxBonus));
    H.round++; H.styles.push(style); H.patience += mood;
    var you = HG.replies[style][(H.round - 1) % HG.replies[style].length];
    if (H.patience <= 0) {
      H.patience = 0; H.rude = true; H.offer = H.fair;
      H.line = 'You: "' + you + '" — ' + line(t, 'rude', H);
      OD.Audio.play('nope');
    } else {
      var up = HG.raise[style] * (mood > 0 ? 1.25 : (mood < 0 ? 0.4 : 1));
      H.offer = Math.min(cap, Math.max(H.offer, Math.round(H.offer + H.fair * up)));
      H.line = 'You: "' + you + '" — ' + line(t, mood < 0 ? 'down' : 'up', H) + (H.round >= HG.rounds ? ' "And that is my last word."' : '');
      OD.Audio.play(mood > 0 ? 'chime' : 'talk');
    }
    render();
    return H;
  };
  /* sell the basket at the offer (never less than the normal price) */
  HA.accept = function () {
    var H = HA.deal, s = S(); if (!H || H.done) return null;
    if (OD.Inv.carried(s, H.crop) < HG.basket) { H.done = true; H.line = 'Your basket is not full any more.'; render(); return H; }
    OD.Inv.takeCarried(s, H.crop, HG.basket);
    var price = Math.max(H.fair, H.offer), m = HA.memory(s, H.who), pct = Math.round((price / H.fair - 1) * 100);
    var paid = PT.pay('haggle', function () { s.coins += price; OD.Game.stat('earned', price); });
    if (!paid) { price = H.fair; s.coins += price; OD.Game.stat('earned', price); pct = 0; }
    H.done = true; H.price = price; H.pct = pct;
    m.deals++; m.rapport = Math.max(-1, Math.min(3, m.rapport + (H.rude ? -1 : (pct >= 10 ? 1 : 0))));
    var count = {}; H.styles.forEach(function (st) { count[st] = (count[st] || 0) + 1; });
    m.style = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0] || m.style;
    if (s.world) { s.world.records.haggles++; s.world.records.haggleBest = Math.max(s.world.records.haggleBest, price - H.fair); }
    PT.played('haggle'); PT.setBest('haggle', pct);
    H.line = 'Deal! ' + HG.basket + ' ' + OD.CROPS[H.crop].plural + ' for ' + price + ' coins' + (pct > 0 ? ' (+' + pct + '%)' : ' (the normal price)') + '. ' + HG.traders[H.who].name + ' will remember you.';
    OD.Audio.play(pct >= 10 ? 'ptWin' : 'coinSell');
    if (OD.Save) OD.Save.request('sell');
    OD.UI.refreshHotbar();
    render();
    return H;
  };
  function render() {
    var H = HA.deal, t = HG.traders[H.who], cap = Math.round(H.fair * (1 + HG.maxBonus));
    var buttons = H.done ? btn('close', 'ok', 'primary') + btn('pthagshop', '', '', null, false, null, 'Back to the stall') :
      btn('pthagok', '', 'primary', null, false, null, 'Accept ' + H.offer + ' coins') +
      (H.rude || H.round >= HG.rounds ? '' : btn('pthagsay', '', 'pt-big', 'polite', false, null, '🙂 Polite') + btn('pthagsay', '', 'pt-big', 'firm', false, null, '✊ Firm') + btn('pthagsay', '', 'pt-big', 'joke', false, null, '😄 A joke'));
    UI.open('pthaggle', '<h2>Haggling with ' + esc(t.name) + '</h2><div class="talk small-talk">' + UI.portrait(H.who) + '<canvas id="pt-face" width="64" height="64" title="patience"></canvas><p>' + esc(H.line) + '</p></div>' +
      '<p class="sub small">A basket of ' + HG.basket + ' ' + esc(OD.CROPS[H.crop].plural) + '. Normal price <b>' + H.fair + '</b> · offer now <b>' + H.offer + '</b> (best possible ' + cap + ') · reply ' + Math.min(H.round + 1, HG.rounds) + ' of ' + HG.rounds +
      (PT.paidToday('haggle') && !H.done ? ' · <i>you already haggled today: this one sells at the normal price</i>' : '') + '</p>' +
      '<div class="row pt-replies">' + buttons + '</div>');
    var cv = $('pt-face'); if (cv) HA.drawFace(cv.getContext('2d'), H.patience, H.done && !H.rude);
  }
  /* the patience face: 5 happy … 0 cross */
  HA.drawFace = function (g, p, happyEnd) {
    var D = PT.D; g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 16, 16);
    var c = p >= 4 || happyEnd ? '#f2c040' : (p >= 2 ? '#f0d070' : (p >= 1 ? '#f09a50' : '#e0604a'));
    D.r(g, 3, 1, 10, 14, '#5a3418'); D.r(g, 1, 3, 14, 10, '#5a3418'); D.r(g, 2, 2, 12, 12, c); D.r(g, 2, 2, 12, 1, 'rgba(255,255,255,0.4)');
    D.r(g, 5, 6, 2, 2, '#2a1a10'); D.r(g, 9, 6, 2, 2, '#2a1a10');
    if (p >= 4 || happyEnd) { D.r(g, 4, 10, 8, 1, '#2a1a10'); D.r(g, 5, 11, 6, 1, '#2a1a10'); }
    else if (p >= 2) D.r(g, 5, 11, 6, 1, '#2a1a10');
    else { D.r(g, 5, 11, 6, 1, '#2a1a10'); D.r(g, 4, 12, 1, 1, '#2a1a10'); D.r(g, 11, 12, 1, 1, '#2a1a10'); D.r(g, 4, 4, 3, 1, '#2a1a10'); D.r(g, 9, 4, 3, 1, '#2a1a10'); }
    for (var i = 0; i < 5; i++) D.r(g, 2 + i * 2.5, 15, 2, 1, i < p ? '#5fae55' : '#c8b08a');
    g.setTransform(1, 0, 0, 1, 0, 0);
  };

  /* ---------- buttons ---------- */
  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    switch (a) {
      case 'pthag': UI.openHaggle(arg); return true;
      case 'pthagwho': var p = arg.split(':'); HA.start(p[0], p[1]); return true;
      case 'pthagsay': HA.reply(arg); return true;
      case 'pthagok': HA.accept(); return true;
      case 'pthagback': case 'pthagshop': UI.openShop('sell'); return true;
    }
    return click0 ? click0(a, arg) : false;
  };
})(window.OD);
