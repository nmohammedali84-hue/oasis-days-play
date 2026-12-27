/* Oasis Days — v4.6 "The Farm Stand": its one window with four big tabs (phone landscape first).
 *   Stock        what lies on the stand (six crates) and what you carry; put out, take back
 *   Today        the board: two wanted crops, one plenty crop, who comes today, what was sold
 *   Neighbours   a card for each neighbour: what they like, how often they bought, Regulars
 *   Brand        your stamp and crate colour, your stars
 * Before the stand is built the window shows what it costs. Rules: stand.js. */
(function (OD) {
  'use strict';
  var SU = OD.StandUI = { tab: 'stock' }, UI = OD.UI;
  function St() { return OD.Stand; }
  function cfg() { return OD.STAND; }
  function e(t) { return OD.esc(t); }
  function clock(m) { var h = Math.floor(m / 60), mm = Math.floor(m % 60); return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; }
  function sbtn(action, arg, label, cls, off) { return UI.btn(action, '', cls || '', arg, off, null, label); }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function starsText(n) { var out = ''; for (var i = 0; i < 5; i++) out += i < n ? '★' : '☆'; return out; }
  function tag(s, c) {
    var b = St().get(s).board || {};
    if ((b.wanted || []).indexOf(c) >= 0) return ' <span class="stag ok">wanted today</span>';
    if (b.plenty === c && !St().easy()) return ' <span class="stag off">plenty today</span>';
    return '';
  }

  function buildView(s) {
    var b = cfg().build, m = s.materials || {};
    return '<h2>The Farm Stand</h2><p class="sub">' + e(OD.t('standSign')) + '</p>' +
      '<div class="shade-step next"><b>Farm stand</b><span class="small">Six crates under a cloth roof. Neighbours come between 9:00 and 17:00, buy what they like and pay more than the souq. Nothing spoils, and nobody minds an empty stand.</span>' +
      '<span class="small cost">' + b.coins + ' coins, ' + b.wood + ' palm wood</span></div>' +
      '<p class="sub small">You have ' + s.coins + ' coins and ' + (m.wood || 0) + ' palm wood. Palm wood is sold at the souq.</p>' +
      '<div class="row">' + sbtn('standbuild', null, 'Build the farm stand', 'primary', !St().canBuild(s)) + UI.btn('close', 'close') + '</div>';
  }
  function stockTab(s) {
    var st = St().get(s), D = cfg(), Inv = OD.Inv, h = '<p class="sub small">Crates in use: ' + st.crates.length + ' of ' + D.crates + '. A crate holds ' + D.crateMax + ' of one thing.</p>';
    h += '<h3 class="stand-h">You have</h3>';
    var any = false;
    OD.CROP_ORDER.concat(OD.WORKSHOP ? OD.WORKSHOP.order : []).forEach(function (c) {      // v4.7: and the goods from your workshop
      var n = St().have(s, c); if (n <= 0 || !St().sellable(c)) return; any = true;
      var on = St().count(s, c), room = on ? D.crateMax - on : (st.crates.length < D.crates ? D.crateMax : 0), def = St().def(c);
      h += '<div class="shop-row">' + UI.icon(c) + '<div class="name">' + e(def.name) + tag(s, c) + '<span class="small">× ' + n + (OD.CROPS[c] ? '' : ' in your workshop') + ' · souq ' + St().souq(s, c) + '</span></div>' +
        UI.priceTag(St().price(s, c)) + (room <= 0 ? '<span class="stag off">' + (on ? 'crate full' : 'stand full') + '</span>' : sbtn('standput', c + ':1', 'Put 1') + sbtn('standput', c + ':' + D.crateMax, 'Put ' + Math.min(n, room), 'primary')) + '</div>';
    });
    if (!any) h += '<p class="sub empty-note">You carry no crops and your workshop has no goods. Harvest some, or take them from the storehouse.</p>';
    h += '<h3 class="stand-h">On the stand</h3>';
    st.crates.forEach(function (c) {
      var def = St().def(c.crop);
      h += '<div class="shop-row">' + UI.icon(c.crop) + '<div class="name">' + e(def.name) + tag(s, c.crop) + '<span class="small">on the stand: ' + c.n + ' of ' + D.crateMax + '</span></div>' +
        UI.priceTag(St().price(s, c.crop)) + sbtn('standback', c.crop, 'Take back', '', !!OD.CROPS[c.crop] && Inv.bagFree(s) <= 0) + '</div>';
    });
    if (!st.crates.length) h += '<p class="sub empty-note">The stand is empty. Put some of your harvest on it.</p>';
    return h;
  }
  function todayTab(s) {
    var st = St().day(s), b = st.board, D = cfg(), list = st.plan.list, done = list.filter(function (q) { return q.st >= 3; }).length, h = '';
    function row(c, kind) {
      var def = OD.CROPS[c];
      return '<div class="shop-row">' + UI.icon(c) + '<div class="name">' + e(def.name) + ' <span class="stag ' + (kind === 'wanted' ? 'ok">wanted today' : 'off">plenty today') + '</span>' +
        '<span class="small">souq ' + OD.Season.sellPrice(c) + ' · on your stand: ' + St().count(s, c) + '</span></div>' + UI.priceTag(St().price(s, c)) + '</div>';
    }
    h += '<p class="sub">Wanted crops pay more today.' + (b.plenty && !St().easy() ? ' A plenty crop pays a little less, and still more than the souq.' : '') + '</p>';
    b.wanted.forEach(function (c) { h += row(c, 'wanted'); });
    if (b.plenty && !St().easy()) h += row(b.plenty, 'plenty');
    if (!b.wanted.length) h += '<p class="sub empty-note">Nothing special is wanted today.</p>';
    var next = list.filter(function (q) { return q.st === 0; })[0], now = St().visitor(s);
    h += '<h3 class="stand-h">Visitors</h3><p class="sub">' + pl(list.length, 'neighbour', 'neighbours') + ' may come today between ' + clock(D.open) + ' and ' + clock(D.close) + '; ' + done + (done === 1 ? ' has' : ' have') + ' been by. Whoever finds the stand empty looks again in the evening.' +
      (now ? ' ' + e(OD.PEOPLE[now].name) + ' is on the way or at the stand now.' : next ? ' The next one may come around ' + clock(next.at) + '.' : '') + '</p>' +
      '<p class="sub"><b>Sold today: ' + pl(st.today.day === s.day ? st.today.n : 0, 'thing', 'things') + ' for ' + pl(st.today.day === s.day ? st.today.coins : 0, 'coin', 'coins') + '.</b></p>';
    return h;
  }
  function peopleTab(s) {
    var D = cfg(), h = '<p class="sub small">After ' + D.regularAt + ' purchases a neighbour is a Regular: comes more often, pays more and leaves a small gift now and then.</p>';
    St().people(s).forEach(function (id) {
      var n = St().buys(s, id), reg = St().regular(s, id);
      h += '<div class="shop-row friend">' + UI.portrait(id) + '<div class="name">' + e(OD.PEOPLE[id].name) + (reg ? ' <span class="stag ok">Regular</span>' : '') +
        '<span class="small">likes: ' + e(St().favs(id).map(function (c) { return St().def(c).name.toLowerCase(); }).join(', ')) + '</span>' +
        '<span class="small">bought ' + n + ' time' + (n === 1 ? '' : 's') + (reg ? '' : ' · ' + (D.regularAt - n) + ' more to be a Regular') + '</span></div></div>';
    });
    return h;
  }
  function brandTab(s) {
    var st = St().get(s), D = cfg(), stars = St().stars(s), nextAt = D.stars[stars + 1];
    var h = '<p class="sub"><b class="stand-stars">' + starsText(stars) + '</b> ' + pl(st.sold, 'thing', 'things') + ' sold in all. ' + St().visitorsPerDay(s) + ' neighbours a day.' +
      (nextAt ? ' The next star comes at ' + nextAt + '.' : ' Your stand is known all over the oasis.') + '</p><h3 class="stand-h">Your stamp</h3><div class="row stand-pick">';
    D.stamps.forEach(function (q) { h += '<button type="button" class="btn stand-chip' + (st.brand.stamp === q.id ? ' primary' : '') + '" data-ui="standstamp" data-arg="' + q.id + '"><canvas class="stand-stamp" data-stamp="' + q.id + '" width="28" height="28"></canvas>' + e(q.name) + '</button>'; });
    h += '</div><h3 class="stand-h">Your colour</h3><div class="row stand-pick">';
    D.colours.forEach(function (q) { h += '<button type="button" class="btn stand-chip' + (st.brand.colour === q.id ? ' primary' : '') + '" data-ui="standcolour" data-arg="' + q.id + '"><span class="stand-swatch" style="background:' + q.a + '"></span>' + e(q.name) + '</button>'; });
    return h + '</div>';
  }

  SU.open = function (tab) {
    var s = OD.Game.state, st = St().get(s);
    if (!st.built) { UI.open('stand', buildView(s)); return 'stand'; }
    if (tab && /^(stock|today|people|brand)$/.test(tab)) SU.tab = tab;
    St().day(s);
    function tabBtn(id, label) { return '<button type="button" class="tab' + (SU.tab === id ? ' on' : '') + '" data-ui="standtab" data-arg="' + id + '">' + label + '</button>'; }
    var body = SU.tab === 'today' ? todayTab(s) : SU.tab === 'people' ? peopleTab(s) : SU.tab === 'brand' ? brandTab(s) : stockTab(s);
    UI.open('stand', '<h2>Your Farm Stand <span class="stand-stars">' + starsText(St().stars(s)) + '</span></h2>' +
      '<div class="tabs">' + tabBtn('stock', 'Stock') + tabBtn('today', 'Today') + tabBtn('people', 'Neighbours') + tabBtn('brand', 'Brand') + '</div>' +
      '<div class="stand-body">' + body + '</div><div class="row">' + UI.btn('close', 'close') + '</div>');
    var col = cfg().colours.filter(function (q) { return q.id === st.brand.colour; })[0] || cfg().colours[0];
    document.querySelectorAll('#modal-box canvas[data-stamp]').forEach(function (c) {
      var ctx = c.getContext('2d'); ctx.clearRect(0, 0, 28, 28); OD.StandArt.stamp(ctx, 0, 0, c.getAttribute('data-stamp'), col.a, 4);
    });
    return 'stand';
  };

  var extra0 = UI.onModalClickExtra;
  UI.onModalClickExtra = function (a, arg) {
    var s = OD.Game.state, p;
    switch (a) {
      case 'standbuild': St().build(); SU.open('stock'); return true;
      case 'standtab': OD.Audio.play('click'); SU.open(arg); return true;
      case 'standput':
        p = String(arg).split(':');
        if (St().move(s, p[0], +p[1]) > 0) OD.Audio.play('click'); else UI.toast('standFull', null, 'warn');
        SU.open(); return true;
      case 'standback':
        if (St().move(s, arg, -cfg().crateMax) < 0) OD.Audio.play('click'); else UI.toast('standBagFull', null, 'warn');
        SU.open(); return true;
      case 'standstamp': if (cfg().stamps.some(function (q) { return q.id === arg; })) St().get(s).brand.stamp = arg; SU.open(); return true;
      case 'standcolour': if (cfg().colours.some(function (q) { return q.id === arg; })) St().get(s).brand.colour = arg; SU.open(); return true;
    }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
