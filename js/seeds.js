/* Oasis Days — v1.8.2 "More Seeds": the seed pouch, the seasonal seed shop, Rashid's rare
 * seeds and the crop icons. Data: js/data-crops.js. Pictures: tools/sprites/crops2.js
 * (sheet "cropicons": a seed packet / sapling pot and the harvest for every crop).
 *
 *   The seed pouch: one slot in the item bar holds every seed. Press it again, or Tab, to open a
 *     small grid of the seeds you own, grouped by season (the ones that grow now first); the seed
 *     you choose stays chosen.
 *   The souq sells the seeds of this season and the next one (saplings any time). Rashid's
 *     caravan brings a few packets of other seasons' seeds each visit. */
(function (OD) {
  'use strict';
  var UI = OD.UI, Season = OD.Season, Art = OD.Art;
  function S() { return OD.Game.state; }
  function esc(x) { return OD.esc(String(x)); }

  /* ---------------- which seeds are sold now ---------------- */
  function seasonIds(s) {
    var i = Season.of(s).idx, ids = [];
    for (var k = 0; k < 4; k++) ids.push(OD.SEASONS[(i + k) % 4].id);
    return ids;                                       // this season, next, the one after, ...
  }
  Season.order = seasonIds;
  Season.soldNow = function (type, s) {
    var def = OD.CROPS[type]; s = s || S();
    if (!def || def.rare) return false;
    if (def.tree) return OD.SEED_SHOP.saplingsAlways;
    var ids = seasonIds(s).slice(0, 1 + OD.SEED_SHOP.seasonsAhead);
    return !def.seasons || def.seasons.some(function (x) { return ids.indexOf(x) >= 0; });
  };
  Season.shopSeasons = function (s) { var ids = seasonIds(s); return { now: Season.nameOf(ids[0]), next: Season.nameOf(ids[1]) }; };

  /* ---------------- crop icons from the sprite sheet ---------------- */
  var icon0 = Art.icon;
  Art.icon = function (ctx, id, opt) {
    var D = OD.SPRITE_DATA && OD.SPRITE_DATA.sheets.cropicons;
    if (OD.CROPS[id] && D && OD.Sprites && OD.Sprites.ready && D.order.indexOf(id) >= 0) {
      ctx.clearRect(0, 0, 16, 16);
      return OD.Sprites.draw(ctx, 'cropicons', id, 0, 0, 0, null, null, opt && opt.seed ? 0 : 1);
    }
    return icon0.apply(Art, arguments);
  };
  // the item bar is built before the sheets finish loading: redraw it once they are there
  var ready0 = UI.onSpritesReady;
  UI.onSpritesReady = function () { if (ready0) ready0.apply(UI, arguments); if (OD.Game.state) UI.refreshHotbar(); };

  /* ---------------- Rashid's rare seeds (seeds of other seasons) ---------------- */
  function rnd(seed) { var x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
  Season.rareSeeds = function (s) {
    s = s || S();
    var list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return !d.tree && !d.rare && !Season.soldNow(c, s); });
    var out = [], week = Math.floor((s.day - 1) / 7);
    for (var i = 0; i < OD.RARE_SEEDS.perVisit && list.length; i++) out.push(list.splice(Math.floor(rnd(week * 7 + i) * list.length), 1)[0]);
    return out;
  };
  function refreshCaravan(s) {
    Object.keys(OD.CARAVAN_GOODS).forEach(function (k) { if (k.indexOf('rare_') === 0) delete OD.CARAVAN_GOODS[k]; });
    var R = OD.RARE_SEEDS, goods = {};
    Season.rareSeeds(s).forEach(function (c) {
      var d = OD.CROPS[c];
      goods['rare_' + c] = { name: OD.t('rareSeedsName', { seed: d.seed }), price: Math.round(d.seedPrice * R.packet * R.priceFactor), gives: { seeds: c, n: R.packet },
        desc: OD.t('rareSeedsDesc', { n: R.packet, list: Season.listFor(c) }) };
    });
    // the rare seeds come first in the list
    var rest = OD.CARAVAN_GOODS; OD.CARAVAN_GOODS = Object.assign(goods, rest);
  }
  Season.refreshCaravan = refreshCaravan;
  var caravan0 = UI.openCaravan;
  UI.openCaravan = function () { var s = S(); if (s) refreshCaravan(s); return caravan0.apply(UI, arguments); };

  /* ---------------- the seed pouch ---------------- */
  UI.pouchGroups = function (s) {
    s = s || S();
    var ids = seasonIds(s), shown = {}, groups = [];
    ids.forEach(function (sid, i) {
      var list = OD.CROP_ORDER.filter(function (c) { var d = OD.CROPS[c]; return !d.tree && !shown[c] && s.seeds[c] > 0 && (!d.seasons || d.seasons.indexOf(sid) >= 0); });
      list.forEach(function (c) { shown[c] = true; });
      if (list.length) groups.push({ id: sid, title: i === 0 ? OD.t('pouchInSeason') + ' — ' + Season.nameOf(sid) : Season.nameOf(sid), list: list });
    });
    var rest = OD.CROP_ORDER.filter(function (c) { return !shown[c] && s.seeds[c] > 0 && !OD.CROPS[c].tree; });
    if (rest.length) groups.push({ id: 'any', title: 'Any time', list: rest });
    var trees = OD.CROP_ORDER.filter(function (c) { return OD.CROPS[c].tree && s.seeds[c] > 0; });
    if (trees.length) groups.push({ id: 'trees', title: OD.t('pouchTrees'), list: trees });
    return groups;
  };
  UI.openPouch = function () {
    var s = S(); if (!s) return;
    var groups = UI.pouchGroups(s), html = '<h2>' + OD.html('pouchTitle') + '</h2><p class="sub small">' + OD.html('pouchHint') + '</p>';
    if (!groups.length) html += '<p class="sub empty-note">' + OD.html('pouchEmpty') + '</p>';
    groups.forEach(function (g, gi) {
      html += '<h3 class="set-head pouch-head' + (gi === 0 && g.id !== 'trees' && g.id !== 'any' ? ' now' : '') + '">' + esc(g.title) + '</h3><div class="pouch-grid">';
      g.list.forEach(function (c) {
        var d = OD.CROPS[c], on = s.seedType === c;
        html += '<button type="button" class="btn pouch-seed' + (on ? ' primary' : '') + (Season.inSeason(c, Season.id(s)) || (OD.Shade && OD.Shade.extra(s, c, Season.id(s))) ? '' : ' offseason') + '" data-ui="pickseed" data-arg="' + c + '" title="' + esc(d.seed) + '">' +
          UI.icon(c, true) + '<span class="pouch-name">' + esc(d.name) + '</span><span class="pouch-n">×' + s.seeds[c] + '</span></button>';
      });
      html += '</div>';
    });
    html += '<div class="row">' + UI.btn('close', 'close') + '</div>';
    UI.open('pouch', html);
  };
  UI.pickSeed = function (c) {
    var s = S(); if (!s || !OD.CROPS[c] || !(s.seeds[c] > 0)) return false;
    s.seedType = c; s.selected = OD.SEED_SLOT; OD.seedChosen = false;
    UI.close(); UI.refreshHotbar();
    return true;
  };
  var click0 = UI.onModalClickRanch;
  UI.onModalClickRanch = function (a, arg) {
    if (a === 'pickseed') { UI.pickSeed(arg); return true; }
    return click0 ? click0(a, arg) : false;
  };
  // Tab closes the pouch again
  var key0 = UI.onKey;
  UI.onKey = function (e) {
    if (e.code === 'Tab' && UI.modal === 'pouch') { e.preventDefault(); if (!e.repeat) UI.close(); return; }
    if (e.code === 'Tab') e.preventDefault();
    return key0.apply(UI, arguments);
  };
})(window.OD);
