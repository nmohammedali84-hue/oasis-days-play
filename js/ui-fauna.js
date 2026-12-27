/* Oasis Days — v1.8.1 windows: the scarecrow (make one, pick it up) and old cloth at Uncle
 * Saeed's stall. Logic: js/fauna.js, numbers: js/data-fauna.js. */
(function (OD) {
  'use strict';
  var UI = OD.UI, btn = UI.btn, FA = OD.FAUNA;
  function S() { return OD.Game.state; }
  function ricon(id) { return '<canvas class="icon ricon" data-ricon="' + id + '" width="16" height="16"></canvas>'; }
  function drawIcons() {
    var cells = OD.SPRITE_DATA.sheets.ranch.order;
    document.querySelectorAll('#modal-box canvas[data-ricon]').forEach(function (c) {
      var g = c.getContext('2d'); g.clearRect(0, 0, 16, 16);
      if (OD.Sprites.ready) OD.Sprites.draw(g, 'ranch', 'tiles', 0, 0, 0, null, null, cells.indexOf(c.getAttribute('data-ricon')));
    });
  }

  /* ---------------- the scarecrow ---------------- */
  UI.openScarecrow = function (x, y) {
    var s = S(), r = s.ranch, c = FA.scarecrow.cost, can = s.materials.wood >= c.wood && r.items.cloth >= c.cloth;
    UI.scarecrowAt = { x: x, y: y };
    UI.open('scarecrow', '<h2>The scarecrow</h2>' +
      '<p class="sub small">A palm-wood cross with its arms out, wearing a patched old work shirt, a burlap sack head with a stitched face and an old wide straw hat. Crows will not land within ' + FA.crows.scareTiles +
      ' tiles of it: they caw and turn away, and sit on fence posts, palm tops and rocks instead. (Crows never eat or damage your crops — they are only part of farm life.)</p>' +
      '<div class="shop-row">' + ricon('scarekit') + '<div class="name">Make a scarecrow<span class="small">' + c.wood + ' palm wood + ' + c.cloth + ' old cloth · you have ' +
        s.materials.wood + ' palm wood, ' + r.items.cloth + ' old cloth</span></div>' + btn('fmake', '', can ? 'primary' : '', null, !can, null, 'Make one') + '</div>' +
      '<div class="shop-row">' + ricon('cloth') + '<div class="name">Old cloth<span class="small">Uncle Saeed sells it at his stall (Goods tab) for ' + FA.scarecrow.clothPrice + ' coins. Palm wood: the Falaj valley or the souq.</span></div></div>' +
      '<p class="sub small">You carry ' + r.items.scarecrow + ' scarecrow' + (r.items.scarecrow === 1 ? '' : 's') + ' (the last slot of the item bar): choose it and use it on open ground to set it up. ' +
        'Scarecrows on the farm: ' + r.scarecrows.length + ' of ' + FA.scarecrow.max + '.</p>' +
      '<div class="row">' + btn('ftake', '', '', null, false, null, 'Pick this one up') + btn('close', 'close') + '</div>');
    drawIcons();
  };

  /* ---------------- the souq: old cloth ---------------- */
  var goods0 = UI.goodsExtra;
  UI.goodsExtra = function (s) {
    var h = goods0 ? goods0(s) : '', p = FA.scarecrow.clothPrice;
    h += '<div class="shop-row">' + ricon('cloth') + '<div class="name">Old cloth<span class="small">An old patched work shirt — for a scarecrow · you have ' + s.ranch.items.cloth + '</span></div>' +
      UI.priceTag(p) + btn('fcloth', '', 'primary', null, s.coins < p, null, 'Buy 1') + '</div>';
    return h;
  };

  /* ---------------- buttons ---------------- */
  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    var at = UI.scarecrowAt;
    switch (a) {
      case 'fmake': if (OD.Fauna.make()) UI.toast('scarecrowMade', null, 'good'); if (OD.Save) OD.Save.request('scarecrow'); UI.openScarecrow(at.x, at.y); return true;
      case 'ftake': OD.Fauna.take(at.x, at.y); UI.close(); return true;
      case 'fcloth':
        var res = OD.Fauna.buyCloth();
        if (res === 'coins') UI.toast('notEnough', null, 'warn'); else UI.toast('bought', { n: 1, item: 'old cloth' }, 'good');
        if (OD.Save) OD.Save.request('buy');
        UI.openShop('goods'); return true;
    }
    return click0 ? click0(a, arg) : false;
  };
})(window.OD);
