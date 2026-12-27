/* Oasis Days — v1.7 windows for the animal area: the sheep pen and the barn yard (feed, water,
 * collect, call, pet, make laban and cheese, spin wool, plough), the barn mission, the
 * campfire, and the souq's livestock, hay and animal products. Logic: js/ranch.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, T = UI.T, btn = UI.btn, title = UI.title, R = OD.RANCH;
  function S() { return OD.Game.state; }
  function esc(x) { return OD.esc(String(x)); }
  function ricon(id) { return '<canvas class="icon ricon" data-ricon="' + id + '" width="16" height="16"></canvas>'; }
  function hearts(n) { var h = ''; for (var i = 0; i < R.maxHearts; i++) h += i < n ? '♥' : '♡'; return '<span class="hearts">' + h + '</span>'; }
  function drawIcons() {
    var cells = OD.SPRITE_DATA.sheets.ranch.order;
    document.querySelectorAll('#modal-box canvas[data-ricon]').forEach(function (c) {
      var g = c.getContext('2d'); g.clearRect(0, 0, 16, 16);
      if (OD.Sprites.ready) OD.Sprites.draw(g, 'ranch', 'tiles', 0, 0, 0, null, null, cells.indexOf(c.getAttribute('data-ricon')));
    });
  }
  function open(name, html) { UI.open(name, html); drawIcons(); }

  /* ---------------- the sheep pen / the barn yard ---------------- */
  UI.openAnimals = function (where) {
    var s = S(), r = s.ranch, list = OD.Ranch.list(s, where);
    UI.animalsWhere = where;
    var fed = OD.Ranch.fedToday(s, where), wet = OD.Ranch.wateredToday(s, where), I = r.items;
    var rows = list.map(function (a) {
      var K = R.kinds[a.kind], mood = a.happy >= R.happyGood ? 'very happy' : (a.happy >= 40 ? 'content' : 'sad');
      return '<div class="shop-row animal-row"><div class="name">' + esc(a.name) + ' <span class="small">' + K.name + ' · ' + mood + '</span>' +
        '<span class="small">' + hearts(OD.Ranch.hearts(a)) + ' · ' + (a.petDay === s.day ? 'petted today ✓' : 'not petted today') +
        (K.product ? ' · ' + (a.ready ? '<b>' + R.products[K.product].name + ' ready!</b>' : 'next ' + R.products[K.product].name.toLowerCase() + ' soon') : ' · pulls the plough') + '</span></div>' +
        UI.bar(a.happy / 100, 'happy') + btn('rpet', '', a.petDay === s.day ? '' : 'primary', a.id, a.petDay === s.day, null, 'Pet') + '</div>';
    }).join('');
    var head = where === 'pen' ? 'The sheep pen' : 'The barn yard';
    var feedTxt = 'Feed (' + list.length + ' hay, sorghum or alfalfa — you have ' + OD.Ranch.feedHave(s) + ')', waterTxt = 'Water (' + list.length + ' from the can — ' + s.water + ' in it)';
    open('animals', '<h2>' + head + '</h2><p class="sub small">Feed and water them every day. Happy animals (80+) give twice as much. They never die — neglected animals are only sad.</p>' +
      '<div class="row">' + btn('rfeed', '', fed ? '' : 'primary', where, fed, null, fed ? 'Fed today ✓' : feedTxt) + btn('rwater', '', wet ? '' : 'primary', where, wet, null, wet ? 'Watered today ✓' : waterTxt) + '</div>' +
      '<div class="animal-list">' + rows + '</div>' +
      '<div class="row">' + btn('rcollect', '', 'primary', where, false, null, where === 'pen' ? 'Collect wool' : 'Collect milk') + btn('rcall', '', '', where, false, null, 'Call them') +
      (where === 'pen' ? btn('rspin', '', '', null, I.wool < 1, null, 'Spin 1 wool into ' + R.spinThread + ' thread') : '') + '</div>' +
      '<p class="sub small">' + ricon('wool') + ' wool ' + I.wool + ' · ' + ricon('milk') + ' milk ' + I.milk + ' · ' + ricon('hay') + ' hay ' + I.hay + ' · alfalfa feed ' + ((s.bag.alfalfa || 0) + (s.store.alfalfa || 0)) + '</p>' +
      '<div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- the barn: the mission, then cows, the bull, milk products ---------------- */
  UI.openBarn = function () {
    var s = S(), r = s.ranch, I = r.items;
    if (!r.barn.built) {
      var need = OD.Ranch.barnNeed(s), done = !need.coins && !need.wood;
      open('barn', '<h2>Build the barn (hadheera)</h2><p class="sub">A shelter of palm fronds on wooden posts for cows and a bull. Bring ' + R.barn.coins + ' coins and ' + R.barn.wood + ' palm wood (from the Falaj valley, or the souq). You can bring them a little at a time.</p>' +
        '<div class="shop-row"><div class="name">Coins <span class="small">' + r.barn.coins + ' / ' + R.barn.coins + '</span></div>' + UI.bar(r.barn.coins / R.barn.coins) + btn('rgive', '', 'primary', 'coins', !need.coins || s.coins <= 0, null, 'Give coins') + '</div>' +
        '<div class="shop-row"><div class="name">Palm wood <span class="small">' + r.barn.wood + ' / ' + R.barn.wood + ' · you have ' + s.materials.wood + '</span></div>' + UI.bar(r.barn.wood / R.barn.wood) + btn('rgive', '', 'primary', 'wood', !need.wood || s.materials.wood <= 0, null, 'Give palm wood') + '</div>' +
        '<div class="row">' + btn('rbuild', '', 'primary', null, !done, null, done ? 'Build the barn!' : 'Build (when everything is here)') + btn('close', 'close') + '</div>');
      return;
    }
    var bull = OD.Ranch.bull(s), pl = OD.Ranch.ploughing(s);
    open('barn', '<h2>The barn (hadheera)</h2><p class="sub small">Cows give milk every day they were fed and watered. The bull pulls the plough: 3 times a day it tills a 3 × 3 square of field at once for ' + R.plough.energy + ' energy.</p>' +
      '<div class="row">' + btn('ryard', '', 'primary', null, false, null, 'Cows and bulls (feed, water, milk)') +
        (bull ? btn('rplough', '', pl ? '' : 'primary', null, pl && s.ranch.plough.left > 0 && false, null, pl ? 'Ploughing: ' + s.ranch.plough.left + ' left today' : 'Plough with ' + bull.name) : '') + '</div>' +
      '<h3 class="set-head">Your products</h3>' +
      ['milk', 'laban', 'cheese'].map(function (id) {
        var P = R.products[id];
        return '<div class="shop-row">' + ricon(id) + '<div class="name">' + P.name + ' × ' + I[id] + '<span class="small">' + esc(P.desc) + '</span></div>' +
          (P.from ? btn('rmake', '', '', id, Object.keys(P.from).some(function (k) { return I[k] < P.from[k]; }), null, 'Make (' + Object.keys(P.from).map(function (k) { return P.from[k] + ' ' + k; }).join(', ') + ')') : '') +
          (id === 'laban' ? btn('rdrink', '', '', null, I.laban < 1, null, 'Drink (+' + P.energy + ')') : '') + '</div>';
      }).join('') +
      '<p class="sub small">Sell milk, laban, cheese and wool at Uncle Saeed\'s stall (Sell tab). More animals: the stall\'s Goods tab.</p><div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- the campfire ---------------- */
  UI.openFire = function () {
    var s = S(), out = OD.Ranch.sit(), html = '';
    if (out.first) html += '<p class="fire-gain">' + (out.energy ? 'The fire warms you: +' + out.energy + ' energy.' : 'The fire warms you (your energy is already full).') + '</p>';
    if (out.story) html += '<div class="talk">' + UI.portrait(out.who) + '<div><div class="talk-name">' + esc(OD.PEOPLE[out.who].name) + ' tells a story</div><p class="talk-text"><b>' + esc(out.story.title) + '.</b> ' + esc(out.story.text) + '</p></div></div>';
    if (out.riddle) {
      UI.fireRiddle = out.riddle;
      html += '<div class="talk">' + UI.portrait(out.who) + '<div><div class="talk-name">' + esc(OD.PEOPLE[out.who].name) + ' asks a riddle</div><p class="talk-text">' + esc(out.riddle.q) + '</p></div></div>' +
        '<div class="row">' + out.riddle.a.map(function (a, i) { return btn('rriddle', '', '', i, false, null, a); }).join('') + '</div>';
    }
    if (out.quiet) html += '<p class="talk-text">' + esc(out.quiet) + '</p>';
    if (out.gift) html += '<p class="fire-gift">🎁 ' + esc(out.gift.text) + '</p>';
    var g = out.guests.length ? 'Around the fire: ' + out.guests.map(function (x) { return OD.PEOPLE[x].name; }).join(', ') + '.' : (s.ranch.fire.guests.length ? 'Your neighbours are on their way.' : 'Tonight it is just you and the stars.');
    UI.open('fire', '<h2>By the campfire</h2><p class="sub small">' + esc(g) + '</p>' + html + '<div class="row">' + btn('close', '', 'primary', null, false, null, 'Stay a while, then go') + '</div>');
    if (out.gift) OD.Audio.play('chime');
  };

  /* ---------------- the souq: livestock, hay, and selling products ---------------- */
  var goods0 = UI.goodsExtra, sell0 = UI.sellExtra;
  UI.goodsExtra = function (s) {
    var h = goods0 ? goods0(s) : '';
    h += '<h3 class="set-head">Animals and hay</h3>';
    h += '<div class="shop-row">' + ricon('hay') + '<div class="name">Hay<span class="small">' + esc(R.products.hay.desc) + ' · you have ' + s.ranch.items.hay + '</span></div>' + UI.priceTag(R.products.hay.price) +
      btn('rbuy', '', 'primary', 'hay', s.coins < R.products.hay.price, null, 'Buy 1') + btn('rbuy5', '', '', 'hay', s.coins < R.products.hay.price * 5, null, 'Buy 5') + '</div>';
    ['sheep', 'cow', 'bull'].forEach(function (k) {
      var K = R.kinds[k], have = s.ranch.animals.filter(function (a) { return a.kind === k; }).length, needBarn = K.where === 'yard' && !s.ranch.barn.built;
      h += '<div class="shop-row"><div class="name">' + K.name + '<span class="small">' + (needBarn ? 'needs the barn first' : 'you have ' + have + ' of ' + K.max) + '</span></div>' + UI.priceTag(K.price) +
        btn('rbuy', '', 'primary', k, needBarn || have >= K.max || s.coins < K.price, null, 'Buy') + '</div>';
    });
    return h;
  };
  UI.sellExtra = function (s) {
    var h = sell0 ? sell0(s) : '';
    ['wool', 'milk', 'laban', 'cheese'].forEach(function (id) {
      if (s.ranch.items[id] > 0) h += '<div class="shop-row">' + ricon(id) + '<div class="name">' + R.products[id].name + '<span class="small">× ' + s.ranch.items[id] + '</span></div>' + UI.priceTag(R.products[id].sell) + btn('rsell', '', 'primary', id, false, null, 'Sell 1') + '</div>';
    });
    return h;
  };
  var openShop0 = UI.openShop;
  UI.openShop = function () { var r = openShop0.apply(UI, arguments); drawIcons(); return r; };

  /* ---------------- buttons ---------------- */
  UI.onModalClickRanch = function (a, arg) {
    var s = S(), Rn = OD.Ranch;
    switch (a) {
      case 'rfeed': Rn.feed(arg); UI.openAnimals(arg); return true;
      case 'rwater': Rn.water(arg); UI.openAnimals(arg); return true;
      case 'rcollect': Rn.collect(arg); UI.openAnimals(arg); return true;
      case 'rcall': Rn.call(arg); UI.close(); return true;
      case 'rpet': var an = s.ranch.animals.filter(function (x) { return x.id === +arg; })[0]; if (an) Rn.pet(an); UI.openAnimals(UI.animalsWhere); return true;
      case 'rspin': if (Rn.spin()) UI.toast('plain', { t: '+' + R.spinThread + ' wool thread for the loom.' }, 'good'); UI.openAnimals('pen'); return true;
      case 'ryard': UI.openAnimals('yard'); return true;
      case 'rgive': Rn.giveBarn(arg); UI.openBarn(); return true;
      case 'rbuild': if (Rn.buildBarn()) UI.close(); else UI.openBarn(); return true;
      case 'rplough': Rn.startPlough(); UI.close(); return true;
      case 'rmake': if (Rn.make(arg)) UI.toast('plain', { t: '+1 ' + R.products[arg].name.toLowerCase() }, 'good'); UI.openBarn(); return true;
      case 'rdrink': if (Rn.drinkLaban()) UI.toast('plain', { t: 'Cool laban: +' + R.products.laban.energy + ' energy.' }, 'good'); UI.openBarn(); return true;
      case 'rriddle':
        var rd = UI.fireRiddle; if (!rd) return true;
        if (+arg === rd.ok) { s.coins += 5; UI.toast('plain', { t: 'Right! "' + rd.a[rd.ok] + '". +5 coins.' }, 'good'); OD.Audio.play('chime'); }
        else UI.toast('plain', { t: 'Not quite — it was "' + rd.a[rd.ok] + '".' });
        UI.fireRiddle = null; UI.close(); return true;
      case 'rbuy': case 'rbuy5':
        var n = a === 'rbuy5' ? 5 : 1, res;
        for (var i = 0; i < n; i++) { res = Rn.buy(arg); if (res !== 'ok') break; }
        if (res === 'coins') UI.toast('notEnough', null, 'warn');
        else if (res === 'full') UI.toast('plain', { t: 'There is no more room for another one.' }, 'warn');
        else if (arg === 'hay') UI.toast('bought', { n: n, item: 'hay' }, 'good');
        if (OD.Save) OD.Save.request('buy');
        UI.openShop('goods'); return true;
      case 'rsell': if (Rn.sell(arg)) { UI.toast('sold', { p: R.products[arg].sell }, 'good'); if (OD.Save) OD.Save.request('sell'); } UI.openShop('sell'); return true;
    }
    return false;
  };
})(window.OD);
