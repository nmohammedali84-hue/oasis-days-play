/* Oasis Days — menus that belong to places: the souq stall, Hessa's stand, Rashid's
 * caravan, Uncle Saeed's house, the storehouse, the camel, the task board and the tool box,
 * plus what every menu button does (UI.onModalClick). */
(function (OD) {
  'use strict';
  var C = OD.CONFIG, Inv = OD.Inv, UI = OD.UI;
  var T = UI.T, btn = UI.btn, title = UI.title, icon = UI.icon, portrait = UI.portrait, bar = UI.bar;
  function purse(s) { return '<div class="purse"><canvas class="icon" data-icon="coin" width="16" height="16"></canvas><b>' + s.coins + '</b></div>'; }
  function qtyLabel(verb, n) { return verb + ' ' + (UI.qty === 'all' ? 'all' : '×' + n); }

  /* ---------------- the camel ---------------- */
  UI.openCamel = function () {
    var s = OD.Game.state, c = s.camel, tier = OD.Camel.tier(c), hearts = '';
    for (var i = 0; i < C.affectionMax; i++) hearts += '<span class="heart' + (i < c.affection ? ' on' : '') + '">♥</span>';
    var bags = OD.CROP_ORDER.filter(function (k) { return c.bags[k] > 0; }).map(function (k) { return c.bags[k] + ' ' + (c.bags[k] === 1 ? OD.CROPS[k].name.toLowerCase() : OD.CROPS[k].plural); }).join(', ');
    function stat(label, v) { return '<div class="stat"><span>' + T(label) + '</span>' + bar(v / 100, v < 50 ? 'warn' : 'full') + '<b>' + Math.round(v) + '</b></div>'; }
    UI.open('camel', '<div class="talk">' + portrait('camel') + '<div class="camel-info"><div class="talk-name">' + OD.esc(c.name) + '</div>' +
      '<div class="tier tier-' + tier.id + '">' + T('camelCondition', { tier: tier.name, speed: tier.speed, carry: tier.carry }) + '</div>' +
      stat('camelHunger', c.hunger) + stat('camelHydration', c.hydration) + stat('camelHappy', c.happiness) +
      '<div class="stat"><span>' + T('camelAffection') + '</span><div class="hearts">' + hearts + '</div></div>' +
      '<div class="small">' + T('camelCarry') + ': ' + Inv.total(c.bags) + '/' + tier.carry + (bags ? ' — ' + OD.esc(bags) : '') + '</div>' +
      '<div class="small">' + (c.fedDay === s.day ? T('camelFed') + ' ✓' : T('camelHungry')) + ' · ' + T('camelTrough') + ' ' + s.trough + '/' + C.troughCapacity + ' · alfalfa ' + OD.Camel.alfalfaHave(s) + '</div>' +
      '</div></div><div class="row">' + (c.fedDay !== s.day ? btn('feed', 'feed', 'primary') + btn('ride', 'ride') :      // v3.0.1: feed first while she is hungry
        btn('ride', 'ride', 'primary') + btn('feed', 'feed', '', null, true)) +
      btn('pet', 'pet', '', null, c.petDay === s.day) + btn('rename', 'rename') + btn('close', 'close') + '</div>');
  };

  /* ---------------- storehouse: bag, store and saddlebags side by side ---------------- */
  UI.camelAtStore = function (s) {
    var c = s.camel, st = OD.Areas.farm.store;
    if (s.area !== 'farm') return false;
    if (c.riding) return true;
    var dx = c.x - (st.x + 1) * OD.TILE, dy = c.y - (st.y + 2) * OD.TILE;
    return c.area === 'farm' && Math.abs(dx) <= 64 && Math.abs(dy) <= 48;
  };
  UI.openStore = function () {
    var s = OD.Game.state, near = UI.camelAtStore(s), rows = '';
    OD.CROP_ORDER.forEach(function (k) {
      var b = s.bag[k] || 0, st = s.store[k] || 0, cm = s.camel.bags[k] || 0;
      if (!b && !st && !cm) return;
      var n = st ? UI.qtyN(st) : UI.qty;
      rows += '<tr><td>' + icon(k) + ' ' + OD.esc(OD.CROPS[k].name) + '</td><td>' + b + '</td><td>' + st + '</td><td>' + cm + '</td><td>' +
        btn('take', '', '', k, !st || Inv.bagFree(s) <= 0, null, qtyLabel('Take', n)) +
        (near ? btn('load1', '', '', k, !st || Inv.camelFree(s) <= 0, null, qtyLabel('Load', n)) : '') + '</td></tr>';
    });
    UI.open('store', '<div class="shop-head">' + title('storehouse') + '</div><p class="sub small">' + T('storeIntro', { bag: Inv.bagCap(s) }) + '</p>' +
      '<div class="row quick">' + btn('storeall', 'storeAll', 'primary', null, !Inv.total(s.bag)) +
      btn('loadall', 'loadAll', 'primary', null, !near || Inv.camelFree(s) <= 0 || !(Inv.total(s.store) + Inv.total(s.bag))) +
      btn('unloadall', 'unloadAll', '', null, !near || !Inv.total(s.camel.bags)) + '</div>' +
      (near ? '' : '<p class="sub small warnline">' + T('camelNotNear') + '</p>') + UI.qtyBar() +
      '<table class="help-table store"><tr><th></th><th>' + T('inBag') + ' ' + Inv.total(s.bag) + '/' + Inv.bagCap(s) + '</th><th>' + T('inStore') + '</th><th>' + T('onCamel') + ' ' + Inv.total(s.camel.bags) + '/' + Inv.camelCap(s) + '</th><th></th></tr>' +
      (rows || '<tr><td colspan="5" class="empty-note">' + T('nothingStored') + '</td></tr>') + '</table>' +
      '<div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- souq stall ---------------- */
  function ordersBody(s) {
    var h = '<p class="sub small">' + T('ordersIntro') + '</p>';
    if (!s.orders.length) return h + '<p class="sub empty-note">' + T('noOrders') + '</p>';
    s.orders.forEach(function (o) {
      var p = OD.PEOPLE[o.who], crop = OD.CROPS[o.crop], have = Inv.carried(s, o.crop);
      var when = o.taken ? (o.due - s.day > 0 ? T('orderDue', { n: o.due - s.day }) : '<b class="late">' + T('orderDueToday') + '</b>') : T('orderDays', { n: o.days });
      h += '<div class="shop-row order' + (o.taken ? ' taken' : '') + '">' + portrait(o.who) +
        '<div class="name">' + OD.esc(p.name) + '<span class="small">' + OD.esc(p.role) + '</span></div>' +
        '<div class="want">' + icon(o.crop) + '<div><b>' + o.qty + ' ' + OD.esc(o.qty === 1 ? crop.name : crop.plural) + '</b><span class="small">' + when + ' · ' + T('youHave', { n: have }) + '</span></div></div>' +
        '<div class="reward">' + UI.priceTag(o.reward) + (o.rare ? '<span class="rare">' + T('orderRare') + '</span>' : '') + '</div>' +
        (o.taken ? btn('deliver', 'deliver', 'primary', o.id, !OD.Oasis.canDeliver(s, o)) : btn('takeorder', 'take', '', o.id)) + '</div>';
    });
    return h;
  }
  function shopBody(s) {
    var h = '';
    if (UI.shopTab === 'orders') return ordersBody(s);
    if (UI.shopTab === 'sell') {
      var any = false;
      h += UI.qtyBar();
      OD.CROP_ORDER.forEach(function (c) {
        var n = Inv.carried(s, c); if (n <= 0) return; any = true;
        var def = OD.CROPS[c];
        h += '<div class="shop-row">' + icon(c) + '<div class="name">' + OD.esc(def.name) + '<span class="small">× ' + n + ' (' + T('inBag').toLowerCase() + ' ' + (s.bag[c] || 0) +
          (Inv.camelHere(s) ? ', ' + OD.esc(s.camel.name) + ' ' + (s.camel.bags[c] || 0) : '') + ')</span></div>' +
          UI.priceTag(OD.Season ? OD.Season.sellPrice(c) : def.sellPrice) + btn('sell', '', 'primary', c, false, null, qtyLabel('Sell', UI.qtyN(n))) + '</div>';
      });
      if (!any) h += '<p class="sub empty-note">' + T('nothingToSell') + '</p>';
      else h += '<div class="row">' + btn('selleverything', 'sellAllEverywhere', 'primary') + '</div>';
      if (UI.sellExtra && s.world) h += UI.sellExtra(s);       // v1.4: dishes, Sadu pieces, haggling
      return h;
    }
    if (UI.shopTab === 'buy') {
      h += UI.qtyBar() + '<p class="sub small">' + OD.esc(OD.Season.of(s).def.note) + '</p>';
      // v1.5: seeds of this season first, then trees, then the rest (with a warning before buying)
      function shadeNow(c) { return !!OD.Shade && OD.Shade.extra(s, c, OD.Season.id(s)); }      // v4.4: seeds for the shade house
      var order = OD.CROP_ORDER.slice().sort(function (a, b) {
        function rank(c) { return OD.CROPS[c].tree ? 1 : (OD.Season.inSeason(c) ? 0 : shadeNow(c) ? 0.5 : 2); }
        return rank(a) - rank(b);
      });
      h += '<p class="sub small">' + OD.esc(OD.t('shopSeasonNote', OD.Season.shopSeasons(s))) + (OD.Shade && OD.Season.id(s) === 'summer' && OD.Shade.lv(s) ? ' ' + OD.esc(OD.t('shadeShop')) : '') + '</p>';
      order.forEach(function (c) {
        var def = OD.CROPS[c];
        if (def.rare || (OD.Season.soldNow && !OD.Season.soldNow(c, s))) return;     // v1.8.2: this season's and next season's seeds
        var price = OD.Game.seedPrice(c), n = UI.qty === 'all' ? Math.max(1, Math.floor(s.coins / price)) : UI.qty;
        h += '<div class="shop-row' + (OD.Season.inSeason(c) || shadeNow(c) ? '' : ' offseason') + '">' + icon(c, true) +
          '<div class="name">' + OD.esc(def.seed) + (s.special === c ? ' <span class="rare">−' + Math.round(C.specialDiscount * 100) + '% today</span>' : '') + ' ' + UI.seasonTag(c) +
          '<span class="small">' + T('have', { n: s.seeds[c] }) + ' · ' + OD.cropTotalDays(c) + ' watered days · sells ' + OD.Season.sellPrice(c) + '</span></div>' +
          UI.priceTag(price) + btn('buy', '', 'primary', c + ':' + n, s.coins < price * n, null, 'Buy ×' + n) + '</div>';
      });
      return h + '<p class="sub small">' + T('rareNote') + '</p>';
    }
    if (UI.shopTab === 'goods') {
      var f = OD.CROPS.alfalfa, nf = UI.qty === 'all' ? Math.max(1, Math.floor(s.coins / f.buyPrice)) : UI.qty;
      return '<p class="sub small">' + T('goodsIntro') + ' ' + T('seedOfDay', { seed: OD.CROPS[s.special].seed, pct: Math.round(C.specialDiscount * 100) }) + '</p>' + UI.qtyBar() +
        '<div class="shop-row">' + icon('alfalfa') + '<div class="name">' + T('alfalfaFeed') + '<span class="small">' + T('feedHave', { n: Inv.owned(s, 'alfalfa') }) + '</span></div>' +
        UI.priceTag(f.buyPrice) + btn('buyfeed', '', 'primary', nf, s.coins < f.buyPrice * nf, null, 'Buy ×' + nf) + '</div>' +
        '<div class="shop-row"><canvas class="icon" data-icon="wood" width="16" height="16"></canvas><div class="name">' + T('palmWood') + '<span class="small">' + T('materials', { stone: s.materials.stone, wood: s.materials.wood }) + '</span></div>' +
        UI.priceTag(OD.FALAJ.woodPrice) + btn('buymat', 'buyWood', '', 'wood', s.coins < OD.FALAJ.woodPrice) + '</div>' +
        '<p class="sub small">Tools are now sold at Obaid\'s forge, next to the stall.</p>' +
        (UI.goodsExtra && s.world ? UI.goodsExtra(s) : '');     // v1.4: goods change with the day of the week
    }
    return '';
  }
  UI.openShop = function (tab) {
    if (tab) UI.shopTab = tab;
    var s = OD.Game.state;
    function tabBtn(id, key) { return '<button type="button" class="tab' + (UI.shopTab === id ? ' on' : '') + '" data-ui="tab" data-arg="' + id + '">' + T(key) + '</button>'; }
    UI.open('shop', '<div class="shop-head">' + title('souq') + purse(s) + '</div>' +
      '<p class="sub small">' + T('souqHello') + '</p>' +
      '<div class="tabs">' + tabBtn('orders', 'tabOrders') + tabBtn('sell', 'tabSell') + tabBtn('buy', 'tabBuy') +
      tabBtn('goods', 'tabGoods') + '</div>' +
      '<div class="shop-body">' + shopBody(s) + '</div>' +
      '<div class="row">' + btn('close', 'close') + '</div>');
    keepFocus();
  };
  function keepFocus() {
    if (UI.keepFocus) {
      var f = UI.el['modal-box'].querySelector(UI.keepFocus);
      if (f && !f.disabled) f.focus({ preventScroll: true });
      UI.keepFocus = null;
    }
  }

  /* ---------------- Hessa's mint tea & food stand ---------------- */
  UI.openTea = function () {
    var s = OD.Game.state, rows = '';
    Object.keys(OD.FOODS).forEach(function (f) {
      var d = OD.FOODS[f], n = UI.qty === 'all' ? Math.max(1, Math.floor(s.coins / d.price)) : UI.qty;
      rows += '<div class="shop-row">' + icon(f) + '<div class="name">' + OD.esc(d.name) + '<span class="small">' + T('foodDesc', { e: d.energy, max: C.foodPerDay }) + ' · ' + T('have', { n: s.food[f] }) + '</span></div>' +
        UI.priceTag(d.price) + btn('buyfood', '', 'primary', f + ':' + n, s.coins < d.price * n, null, 'Buy ×' + n) + '</div>';
    });
    UI.open('tea', '<div class="shop-head">' + title('teaStandTitle') + purse(s) + '</div>' +
      '<div class="talk small-talk">' + portrait('hessa') + '<p>' + T('teaHello') + '</p></div>' + UI.qtyBar() + rows +
      '<div class="row">' + btn('close', 'close') + '</div>');
    keepFocus();
  };
  /* ---------------- Rashid's caravan ---------------- */
  UI.openCaravan = function () {
    var s = OD.Game.state;
    if (!OD.Oasis.rashidHere(s)) { UI.toast('caravanAway'); return; }
    var rows = '';
    Object.keys(OD.CARAVAN_GOODS).forEach(function (g) {
      var d = OD.CARAVAN_GOODS[g], owned = d.gives.saddle && s.camel.saddle === d.gives.saddle;
      rows += '<div class="shop-row">' + (d.gives.seeds ? icon(d.gives.seeds, true) : portrait('camel')) +
        '<div class="name">' + OD.esc(d.name) + '<span class="small">' + OD.esc(d.desc) + '</span></div>' +
        (owned ? '<span class="owned">' + T('owned') + '</span>' : UI.priceTag(d.price) + btn('caravan', 'buy', 'primary', g, s.coins < d.price)) + '</div>';
    });
    UI.open('caravan', '<div class="shop-head">' + title('caravanTitle') + purse(s) + '</div>' +
      '<div class="talk small-talk">' + portrait('rashid') + '<p>' + T('caravanHello') + '</p></div>' + rows +
      '<p class="sub small">' + T('ordersIntro') + '</p><div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- Uncle Saeed's house: advice, a story, and the Falaj tab (goal 1) ---------------- */
  function falajBody(s) {
    if (s.restore.done.falaj) return '<p class="sub empty-note">' + T('falajDoneNote') + '</p>';
    var g = OD.Oasis.goal('falaj'), given = s.restore.given.falaj || {}, left = OD.Oasis.remaining(s, 'falaj');
    var pct = Math.round(OD.Oasis.progress(s, 'falaj') * 100);
    // overall progress: moves with every part handed over (coins, tomatoes, mint — separately, any time)
    var h = '<p class="sub small"><b>' + OD.esc(g.title) + '</b> — Uncle Saeed: "Bring coins, tomatoes and mint whenever you can. Every part helps the diggers."</p>' +
      '<div class="falaj-total"><b class="falaj-pct">' + T('falajProgress', { pct: pct }) + '</b>' + bar(pct / 100, pct >= 100 ? 'full' : '') +
      '<span class="falaj-need">' + T('stillNeeded', { need: OD.Oasis.listNeed(left) || '—' }) + '</span></div>';
    Object.keys(g.need).forEach(function (k) {
      var need = g.need[k], got = given[k] || 0, isCoins = k === 'coins';
      var have = isCoins ? s.coins : Inv.carried(s, k), name = isCoins ? 'Coins' : OD.CROPS[k].name;
      var give = Math.min(left[k], have);
      h += '<div class="shop-row">' + icon(isCoins ? 'coin' : k) +
        '<div class="name">' + OD.esc(name) + ' <span class="small">' + got + ' / ' + need + ' · ' + T('youHave', { n: have }) + '</span>' + bar(got / need, got >= need ? 'full' : '') + '</div>' +
        (left[k] <= 0 ? '<span class="owned">' + T('goalDone') + '</span>' :
          (isCoins ? btn('give', 'giveCoins', '', 'coins:50', have <= 0, { n: Math.min(50, give) }) : '') +
          btn('give', isCoins ? 'giveCoins' : 'giveCrop', 'primary', k + ':' + give, give <= 0, { n: give, crop: isCoins ? '' : (give === 1 ? OD.CROPS[k].name.toLowerCase() : OD.CROPS[k].plural) },
            give <= 0 ? 'None with you' : undefined)) + '</div>';
    });
    return h;
  }
  UI.openHouse = function (tab) {
    if (tab) UI.houseTab = tab;
    var s = OD.Game.state, P = OD.PEOPLE.saeed, body;
    if (UI.houseTab === 'advice') body = '<div class="talk small-talk">' + portrait('saeed') + '<p>“' + OD.esc(P.advice[(s.day + (UI.adviceN || 0)) % P.advice.length].replace(/\{camel\}/g, s.camel.name)) + '”</p></div><div class="row">' + btn('moreadvice', 'next') + '</div>';
    else if (UI.houseTab === 'story') body = '<div class="talk small-talk">' + portrait('saeed') + '<p>“' + OD.esc(P.stories[(s.day + (UI.storyN || 0)) % P.stories.length]) + '”</p></div><div class="row">' + btn('morestory', 'next') + '</div>';
    else body = falajBody(s);
    function tabBtn(id, key) { return '<button type="button" class="tab' + (UI.houseTab === id ? ' on' : '') + '" data-ui="housetab" data-arg="' + id + '">' + T(key) + '</button>'; }
    UI.open('house', '<div class="talk small-talk">' + portrait('saeed') + '<div>' + title('houseTitle') + '<p class="sub small">' + T('houseIntro') + '</p></div></div>' +
      '<div class="tabs">' + tabBtn('advice', 'advice') + tabBtn('story', 'storyTime') + tabBtn('task', 'specialTask') + '</div>' +
      '<div class="shop-body">' + body + '</div><div class="row">' + btn('close', 'close') + '</div>');
  };

  /* ---------------- task board and tool box (farm) ---------------- */
  UI.openTasks = function () {
    var s = OD.Game.state, c = s.camel, hot = s.weather === 'hot', plots = Object.keys(s.plots).map(function (k) { return s.plots[k]; });
    var crops = plots.filter(function (p) { return p.crop; });
    var dry = crops.filter(function (p) { return !p.sand && (!p.wet || (hot && !p.wet2)); }).length;
    var weeds = crops.filter(function (p) { return p.weed; }).length;
    var sand = plots.filter(function (p) { return p.sand; }).length + Object.keys(s.debris).filter(function (k) { return s.debris[k] === 'sand'; }).length;
    var ripe = crops.filter(function (p) { return OD.cropRipe(p.crop); }).length;
    function row(done, text) { return '<li class="' + (done ? 'ok' : '') + '">' + (done ? '✓' : '○') + ' ' + text + '</li>'; }
    var list = row(c.fedDay === s.day, 'Feed ' + OD.esc(c.name) + ' alfalfa') +
      row(s.trough >= C.camelDrink, 'Fill her water trough (' + s.trough + '/' + C.troughCapacity + ')') +
      row(c.petDay === s.day, 'Pet ' + OD.esc(c.name)) +
      row(c.manure === 0, 'Collect manure by the shelter') +
      row(dry === 0, 'Water the crops' + (dry ? ' — ' + dry + ' still need water' + (hot ? ' (hot day: twice, the second after 12:00)' : '') : '')) +
      (weeds ? row(false, 'Pull weeds on ' + weeds + ' crop(s)') : '') +
      (sand ? row(false, 'Clear sand from ' + sand + ' tile(s)') : '') +
      (ripe ? row(false, 'Harvest ' + ripe + ' ripe crop(s)') : '') +
      s.orders.filter(function (o) { return o.taken; }).map(function (o) { return row(false, OD.esc(OD.PEOPLE[o.who].name) + ': ' + o.qty + ' ' + OD.esc(OD.CROPS[o.crop].plural) + ' due in ' + Math.max(0, o.due - s.day) + ' day(s)'); }).join('') +
      (s.restore.done.falaj ? row(true, 'The falaj is clear') :
        row(false, 'Falaj (' + Math.round(OD.Oasis.progress(s, 'falaj') * 100) + '%): still need ' + OD.esc(OD.Oasis.listNeed(OD.Oasis.remaining(s, 'falaj'))) + ' — bring them to Uncle Saeed at his house in the Souq Village (Falaj tab)'));
    UI.open('tasks', title('taskBoard') + '<div class="weather-line"><canvas class="icon" data-weather="' + s.weather + '" width="16" height="16"></canvas> ' + OD.esc(OD.WEATHER[s.weather].name) +
      ' &nbsp;→&nbsp; <canvas class="icon" data-weather="' + s.forecast + '" width="16" height="16"></canvas> ' + T('forecastTomorrow', { w: OD.WEATHER[s.forecast].name }) + '</div>' +
      '<ul class="tasks">' + list + '</ul><div class="row">' + btn('close', 'close', 'primary') + '</div>');
  };
  UI.openToolbox = function () {
    var s = OD.Game.state;
    UI.open('toolbox', title('toolBox') + '<ul class="help tools">' +
      '<li>' + icon('hoe') + ' ' + T('toolHoe') + '</li><li>' + icon('can') + ' ' + T('toolCan') + ' (' + OD.esc(OD.Tools.cur(s, 'can').name) + ', holds ' + OD.Game.capacity() + ')</li>' +
      '<li>' + OD.esc(OD.Tools.cur(s, 'hoe').name) + ' · ' + OD.esc(OD.Tools.cur(s, 'bag').name) + ' (' + OD.Inv.bagCap(s) + ' items). Better tools at Obaid\'s forge in the Souq Village.</li>' +
      '<li>' + T('toolManure') + ' (you have ' + s.manure + ')</li><li>' + T('toolCompost') + ' (you have ' + (s.compost || 0) + ')</li><li>' + T('toolHands') + '</li></ul><div class="row">' + btn('close', 'close', 'primary') + '</div>');
  };

  /* ---------------- what every menu button does ---------------- */
  function reopen() {
    var m = UI.modal;
    if (m === 'shop') UI.openShop(); else if (m === 'store') UI.openStore(); else if (m === 'tea') UI.openTea();
  }
  UI.celebrateFalaj = function () {
    OD.Oasis.finishFalaj(OD.Game.state);
    OD.Game.confetti();
    OD.Audio.play('celebrate');
    UI.toast('falajCleared', null, 'good');
    UI.refreshHotbar();
  };
  UI.onModalClick = function (e) {
    var b = e.target.closest('[data-ui]');
    if (!b || b.disabled) return;
    var a = b.getAttribute('data-ui'), arg = b.getAttribute('data-arg'), G = OD.Game, s = G.state;
    var sel = '[data-ui="' + a + '"]' + (arg ? '[data-arg="' + arg + '"]' : '');
    var quiet = { sell: 1, selleverything: 1, buy: 1, buyfood: 1, buyfeed: 1, upgrade: 1, takeorder: 1, deliver: 1, give: 1, talkok: 1, caravan: 1,
      feed: 1, pet: 1, ride: 1, storeall: 1, loadall: 1, unloadall: 1, take: 1, load1: 1, whistle: 1, buytool: 1, buymat: 1, repair: 1, scenenext: 1 };
    if (!quiet[a]) OD.Audio.play('click');
    // sales, orders, purchases and repairs are saved right away (as soon as it is safe)
    var saveAfter = { sell: 1, selleverything: 1, deliver: 1, takeorder: 1, give: 1, buy: 1, buyfeed: 1, buyfood: 1, caravan: 1, buytool: 1, buymat: 1, repair: 1 };
    if (saveAfter[a] && OD.Save) OD.Save.request(a);
    if (a === 'x') { UI.dismiss(true); return; }
    if (UI.onModalClickSave && UI.onModalClickSave(a, arg)) return;
    if (UI.onModalClickWorld && UI.onModalClickWorld(a, arg)) return;     // v1.4 people and activities
    if (UI.onModalClickSeason && UI.onModalClickSeason(a, arg)) return;   // v1.5 seasons
    if (UI.onModalClickLook && UI.onModalClickLook(a, arg)) return;       // v1.6 the farmer's look
    if (UI.onModalClickRanch && UI.onModalClickRanch(a, arg)) return;     // v1.7 animals, barn, fire
    if (UI.onModalClickExtra && UI.onModalClickExtra(a, arg)) return;
    var n, parts, got;
    switch (a) {
      case 'new': G.start(null); UI.openStory(0, 'new'); break;
      case 'continue':
        var ls = G.loadSaved(); G.start(ls);
        if (!ls.storySeen) UI.openStory(0, 'continue');
        else if (!ls.camelNamed) UI.openNameCamel('continue');
        else UI.finishStart('continue');
        break;
      case 'storynext': UI.openStory(UI.storyPage + 1); break;
      case 'storydone': UI.storyDone(); break;
      case 'story': UI.openStory(0, 'replay'); break;
      case 'namedone': UI.nameDone(); break;
      case 'rename': UI.openNameCamel('rename'); break;
      case 'help': UI.openHelp(0, G.mode === 'title' ? 'title' : 'pause'); break;
      case 'helpnext': UI.openHelp(UI.helpPage + 1); break;
      case 'helpprev': if (UI.helpPage > 0) UI.openHelp(UI.helpPage - 1); else UI.leaveHelp(); break;
      case 'helpdone': UI.leaveHelp(); break;
      case 'sound': UI.openSound(); break;
      case 'track': OD.Audio.set('track', arg); if (s) s.settings = JSON.parse(JSON.stringify(OD.Audio.settings)); UI.openSound(); break;
      case 'restore': UI.openRestore(); break;
      case 'map': UI.openMap(); break;
      case 'whistle':
        var w = OD.Camel.whistle(s); OD.Audio.play('whistle');
        UI.close(); UI.toast(w === 'here' ? 'camelHere' : 'whistled', null, 'good'); break;
      case 'newgame': UI.openConfirmNew(); break;
      case 'newyes': UI.close(); G.start(null); UI.openStory(0, 'new'); break;
      case 'back': UI.back(); break;
      case 'close': UI.close(); break;
      case 'title': UI.close(); UI.openTitle(); break;
      case 'sleep': UI.close(); G.endDay('sleep'); break;
      case 'talkok': UI.talkOk(); break;
      case 'qty': UI.qty = arg === 'all' ? 'all' : +arg; reopen(); break;
      case 'tab': UI.openShop(arg); break;
      case 'housetab': UI.openHouse(arg); break;
      case 'moreadvice': UI.adviceN = (UI.adviceN || 0) + 1; UI.openHouse('advice'); break;
      case 'morestory': UI.storyN = (UI.storyN || 0) + 1; UI.openHouse('story'); break;
      case 'sell':
        n = UI.qtyN(Inv.carried(s, arg)); got = G.sell(arg, n);
        if (got) { OD.Audio.play('coinSell'); UI.toast('sold', { p: got }, 'good'); }
        UI.keepFocus = sel; UI.openShop(); break;
      case 'selleverything': got = G.sellAll(); if (got) { OD.Audio.play('coinSell'); UI.toast('sold', { p: got }, 'good'); } UI.openShop(); break;
      case 'buy':
        parts = arg.split(':'); n = +parts[1];
        if (G.buySeed(parts[0], n)) { OD.Audio.play('coinBuy'); UI.toast('bought', { n: n, item: OD.CROPS[parts[0]].seed }, 'good'); } else UI.toast('notEnough', null, 'warn');
        UI.openShop(); break;
      case 'buyfeed':
        n = +arg;
        if (G.buyFeed(n)) { OD.Audio.play('coinBuy'); UI.toast('bought', { n: n, item: OD.t('alfalfaFeed') }, 'good'); } else UI.toast('notEnough', null, 'warn');
        UI.openShop(); break;
      case 'buyfood':
        parts = arg.split(':'); n = +parts[1];
        if (G.buyFood(parts[0], n)) { OD.Audio.play('coinBuy'); UI.toast('bought', { n: n, item: OD.FOODS[parts[0]].name }, 'good'); } else UI.toast('notEnough', null, 'warn');
        UI.openTea(); break;
      case 'caravan':
        if (G.buyCaravan(arg)) { OD.Audio.play('coinBuy'); UI.toast('bought', { n: 1, item: OD.CARAVAN_GOODS[arg].name }, 'good'); } else UI.toast('notEnough', null, 'warn');
        UI.openCaravan(); break;
      case 'upgrade': if (G.buyCanUpgrade()) { OD.Audio.play('coinBuy'); UI.toast('upgraded', null, 'good'); } else UI.toast('notEnough', null, 'warn'); UI.openShop(); break;
      case 'takeorder':
        var line = OD.Oasis.take(s, +arg);
        if (line) { OD.Audio.play('order'); UI.openTalk(OD.Oasis.order(s, +arg).who, line, function () { UI.openShop('orders'); }); }
        break;
      case 'deliver':
        var r = OD.Oasis.deliver(s, +arg);
        if (r) { OD.Audio.play('coinSell'); UI.toast('orderDone', { p: r.reward }, 'good'); UI.refreshHotbar(); UI.openTalk(r.order.who, r.line, function () { UI.openShop('orders'); }); }
        break;
      case 'give':
        parts = arg.split(':');
        var given = OD.Oasis.give(s, 'falaj', parts[0], +parts[1]);
        if (!given) { UI.toast('nothingToGive', null, 'warn'); break; }
        OD.Audio.play(parts[0] === 'coins' ? 'coinBuy' : 'harvest');
        if (OD.Oasis.complete(s, 'falaj')) { UI.close(); UI.celebrateFalaj(); }
        else UI.openHouse('task');
        break;
      case 'ride': UI.close(); G.ride(); break;
      case 'feed': G.feedCamel(); UI.openCamel(); var cb = document.querySelector('#modal-box [data-ui="close"]'); if (cb) cb.focus(); break;   // v3.4.1: after feeding, Enter closes the menu
      case 'pet': G.petCamel(); UI.openCamel(); break;
      case 'storeall': n = Inv.storeAll(s); OD.Audio.play('store'); UI.toast('stored', { n: n }, 'good'); UI.openStore(); break;
      case 'loadall':
        n = Inv.loadAll(s); OD.Audio.play('load');
        UI.toast(n ? 'loaded' : 'camelFull', { n: n }, n ? 'good' : 'warn');
        if ((Inv.total(s.store) || Inv.total(s.bag)) && Inv.camelFree(s) <= 0) UI.toast('nothingLost');
        UI.openStore(); break;
      case 'unloadall': n = Inv.unloadAll(s); OD.Audio.play('store'); UI.toast('unloaded', { n: n }, 'good'); UI.openStore(); break;
      case 'take':
        n = Inv.takeFromStore(s, arg, UI.qtyN(s.store[arg] || 0)); OD.Audio.play('store');
        if (!n) UI.toast('bagFull', { n: Inv.bagCap(s) }, 'warn');
        UI.openStore(); break;
      case 'load1':
        n = Inv.loadCrop(s, arg, UI.qtyN(s.store[arg] || 0)); OD.Audio.play('load');
        if (!n) UI.toast('camelFull', null, 'warn');
        UI.openStore(); break;
    }
  };
})(window.OD);
