/* Oasis Days — v3.2 "Easy Hands": SPACE uses the right thing for what you face, so a child never has to pick tools
 * (from the 2026-12-11 child playtest: keys 1 / 4 / 2 for every tile, and SPACE on a weed only cleared it):
 *   weed, rock or drifted sand on the field  -> the hoe clears it AND digs the soil in the same press
 *   bare field                                -> the hoe digs AND the chosen seed is planted (when you have seeds)
 *   dug soil                                  -> plant the chosen seed (or the first seed you have)
 *   a thirsty crop, the trough, water         -> the can
 * Ripe crops, weeds in crops, people and places work as before. The hotbar still works for experts, and
 * Settings > "Easy hands" turns it off (saved on this device). The bar also hides empty extras you never had yet. */
(function (OD) {
  'use strict';
  var E = OD.Easy = {}, KEY = 'oasisDays.easyHands';
  E.on = function () { if (OD.isSelfTest && !OD.testEasy) return false; try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  E.set = function (on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} };
  function G() { return OD.Game; }
  function slot(id) { return OD.slotIndex(id); }
  function seedReady(s) {
    var p = G().player, tg = p && p.target ? p.target() : null;
    function grows(c) { return !OD.Season || (tg && G().growsAt ? G().growsAt(s, G().plotStore(s.area, s), tg.x + ',' + tg.y, c) : OD.Season.inSeason(c)); }      // v4.4: the faced tile may be under the shade house
    if ((s.seeds[s.seedType] || 0) > 0 && grows(s.seedType)) return true;
    var any = OD.CROP_ORDER.filter(function (c) { return (s.seeds[c] || 0) > 0 && OD.CROPS[c] && !OD.CROPS[c].tree && grows(c); })[0];
    if (any) { s.seedType = any; return true; }
    return false;
  }
  /* which slot SPACE should use for the tile you face (null = leave the chosen item) */
  E.pick = function () {
    var g = G(), s = g.state, p = g.player; if (!s || !p || s.camel.riding) return null;
    var tg = p.target(), T = OD.MapT, t = OD.Map.get(tg.x, tg.y), k = tg.x + ',' + tg.y;
    if (t === T.TROUGH || t === T.WATER || t === T.SPRING || t === T.WELL) return s.water < g.capacity() || t === T.TROUGH ? slot('can') : null;
    if (!g.fieldHere()) return null;
    if (g.onFarm() && s.debris[k]) return slot('hoe');
    var pl = g.plot(tg.x, tg.y);
    if (OD.HOTBAR[s.selected].kind === 'compost' && OD.Soil.takes(s, tg)) return null;      // v4.2: you chose the compost
    if (pl && pl.sand) return slot('hoe');
    if (pl && pl.weed) return null;
    if (pl && pl.crop) {
      if (OD.cropRipe(pl.crop)) return null;
      var hot = OD.Weather.is('hot');
      if (!pl.wet || (hot && !pl.wet2 && s.minute >= OD.CONFIG.hotSecondWaterMinute)) return slot('can');
      if (OD.Beds && OD.Beds.thirsty(s.area, tg)) return slot('can');      // v4.1: the rest of a tidy bed is thirsty
      return null;
    }
    if (pl) return seedReady(s) ? OD.SEED_SLOT : null;
    if (t === T.FIELD) return slot('hoe');
    return null;
  };
  function withSlot(idx, fn) {
    var s = G().state, keep = s.selected;
    if (idx === null || idx < 0) return fn();
    s.selected = idx;
    try { return fn(); } finally { s.selected = keep; }
  }
  var use0 = OD.Game.useAction;
  OD.Game.useAction = function () {
    var self = this, args = arguments;
    if (!E.on() || !G().state) return use0.apply(self, args);
    var r = withSlot(E.pick(), function () { return use0.apply(self, args); });
    // one press does the whole little job: clear -> dig, dig -> plant
    if (/^clear-(weed|rock|sand)$/.test(String(r)) && G().onFarm()) { var r2 = withSlot(slot('hoe'), function () { return use0.apply(self, args); }); if (r2 === 'till') r = r + '+till'; }
    else if (r === 'till' && seedReady(G().state)) { var r3 = withSlot(OD.SEED_SLOT, function () { return use0.apply(self, args); }); if (r3 === 'plant') r = 'till+plant'; }
    OD.UI.refreshHotbar();
    return r;
  };
  var ctx0 = OD.Game.contextAction;
  OD.Game.contextAction = function () {
    var self = this, args = arguments;
    if (!E.on() || !G().state) return ctx0.apply(self, args);
    return withSlot(E.pick(), function () { return ctx0.apply(self, args); });
  };
  /* tips no longer ask you to pick tools */
  var tip0 = OD.Tutorial.tip;
  OD.Tutorial.tip = function (game) {
    var r = tip0.apply(this, arguments);
    if (r && E.on()) { var m = { tipPickHoe: 'tipDig', tipPickSeeds: 'tipPlant', tipPickCan: 'tipWater' }; if (m[r.key]) r.key = m[r.key]; }
    return r;
  };
  /* the bar shows only what you can use: extras with nothing in them that you never had stay hidden */
  var bar0 = OD.UI.refreshHotbar;
  OD.UI.refreshHotbar = function () {
    var r = bar0.apply(this, arguments), s = G().state, bar = document.getElementById('hotbar');
    document.body.classList.toggle('easy-hands', E.on());          // v3.4.1: the item label is hidden (the SPACE hint names the action)
    if (s && bar) {
      var had = s.hadItems || (s.hadItems = {});
      OD.HOTBAR.forEach(function (sl, i) {
        var b = bar.children[i]; if (!b) return;
        var extra = sl.kind !== 'tool' && sl.kind !== 'seed';
        if (!b.classList.contains('empty')) had[sl.id] = true;
        b.classList.toggle('never', E.on() && extra && !had[sl.id] && b.classList.contains('empty') && i !== s.selected);
      });
    }
    return r;
  };
  OD.TEXT.tipDig = 'Face a field tile and {use}: your farmer digs it.';
  OD.TEXT.tipPlant = 'Face the dug soil and {use} to plant your seeds.';
})(window.OD);
