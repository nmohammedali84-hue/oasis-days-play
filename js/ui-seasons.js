/* Oasis Days — v1.5 windows for the seasons: the out-of-season question before planting or
 * buying seeds, season tags in the seed shop, and the extra Settings (real UAE time, names). */
(function (OD) {
  'use strict';
  var UI = OD.UI, T = UI.T, btn = UI.btn, title = UI.title;
  function S() { return OD.Game.state; }

  /* "Tomato grows in Winter. It will not grow now (Summer) — plant anyway?" */
  UI.openSeasonWarn = function (kind, type, extra) {
    UI.seasonWarn = { kind: kind, type: type, extra: extra };
    var def = OD.CROPS[type], x = OD.Season.of(S());
    UI.open('seasonwarn', title(kind === 'plant' ? 'plantAnyway' : 'buyAnyway') +
      '<p class="sub">' + T(kind === 'plant' ? 'outOfSeason' : 'outOfSeasonBuy', { crop: def.name, list: OD.Season.listFor(type), season: x.short }) + '</p>' +
      '<div class="row">' + btn('swyes', kind === 'plant' ? 'plantAnyway' : 'buyAnyway', '') + btn('swno', 'notNow', 'primary') + '</div>');
  };
  /* season tag shown next to each seed in the shop */
  UI.seasonTag = function (type) {
    var def = OD.CROPS[type], sid = OD.Season.id(S());
    if (def.tree) return def.fruitSeasons ? '<span class="stag tree">tree · fruits in ' + OD.Season.listFor(type) + (sid === OD.TREE_PLANTING_SEASON ? ' · planting season −20%' : '') + '</span>' : '';
    if (!OD.Season.inSeason(type, sid) && OD.Shade && OD.Shade.extra(S(), type, sid)) return '<span class="stag ok">grows in your shade house now</span>';      // v4.4
    return OD.Season.inSeason(type, sid) ? '<span class="stag ok">in season</span>' : '<span class="stag off">grows in ' + OD.Season.listFor(type) + '</span>';
  };

  UI.onModalClickSeason = function (a, arg) {
    var s = S(), G = OD.Game;
    switch (a) {
      case 'buy':
        var parts = arg.split(':'), type = parts[0];
        if (!OD.Season.inSeason(type) && !(OD.Shade && OD.Shade.extra(s, type, OD.Season.id(s))) && !UI.buyOk) { UI.openSeasonWarn('buy', type, +parts[1]); return true; }
        UI.buyOk = false;
        return false;                         // the normal buying in ui-places.js
      case 'swyes':
        var w = UI.seasonWarn; if (!w) { UI.close(); return true; }
        if (w.kind === 'plant') { UI.close(); G.plantAnyway(w.extra, w.type); }
        else {
          if (G.buySeed(w.type, w.extra)) { OD.Audio.play('coinBuy'); UI.toast('bought', { n: w.extra, item: OD.CROPS[w.type].seed }, 'good'); if (OD.Save) OD.Save.request('buy'); }
          else UI.toast('notEnough', null, 'warn');
          UI.openShop('buy');
        }
        UI.seasonWarn = null;
        return true;
      case 'swno':
        var w2 = UI.seasonWarn; UI.seasonWarn = null;
        if (w2 && w2.kind === 'buy') UI.openShop('buy'); else UI.close();
        return true;
      case 'renames':
        var f = document.getElementById('set-farmer'), c = document.getElementById('set-camel');
        if (OD.Safe) OD.Safe.refused = false;          // v5.0.3 review 3: a refused name keeps the old name
        if (s && f) s.farmerName = f.value.trim() ? OD.Kids.cleanName(f.value, s.farmerName || OD.CONFIG.farmerName) : OD.CONFIG.farmerName;        // v2.0: kind names only
        if (s && c) s.camel.name = c.value.trim() ? OD.Kids.cleanName(c.value, s.camel.name || OD.CONFIG.camelName) : OD.CONFIG.camelName;
        var refused = !!(OD.Safe && OD.Safe.refused);
        if (!refused) UI.toast('renameSaved', null, 'good'); if (OD.Save) OD.Save.request('rename');      // v5.0.3: no "saved" right after "pick a kind name"
        UI.openSound(); return true;
    }
    return false;
  };
})(window.OD);
