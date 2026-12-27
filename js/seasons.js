/* Oasis Days — v1.5 "Sky, Seasons & Clock": the season calendar, weather chosen by season,
 * clouds / wind / light dimming for each weather, which crops grow now, seasonal prices,
 * and the optional real-time clock (UAE time). Data: data-seasons.js.
 *
 * The calendar: day 1 of a new game is Winter, day 1. A season lasts OD.SEASON_DAYS days.
 * state.calOffset shifts the calendar (old saves start again on Winter, day 1). */
(function (OD) {
  'use strict';
  var C = OD.CONFIG;
  var Season = OD.Season = {};
  function S() { return OD.Game && OD.Game.state; }

  /* ---------- calendar ---------- */
  Season.ofDay = function (s, day) {
    var d = Math.max(0, (day || 1) - 1 + ((s && s.calOffset) || 0));
    var idx = Math.floor(d / OD.SEASON_DAYS) % 4, def = OD.SEASONS[idx];
    return { idx: idx, id: def.id, name: def.name, short: def.name.split(' ')[0], day: d % OD.SEASON_DAYS + 1, def: def };
  };
  Season.of = function (s) { s = s || S(); return Season.ofDay(s, s ? s.day : 1); };
  Season.id = function (s) { return Season.of(s).id; };
  Season.label = function (s) { var x = Season.of(s); return OD.t('seasonDay', { season: x.short, d: x.day }); };
  Season.nameOf = function (id) { var d = OD.SEASONS.filter(function (x) { return x.id === id; })[0]; return d ? d.name.split(' ')[0] : id; };

  /* ---------- crops ---------- */
  /* does it grow now? (trees always grow; they only fruit in their season) */
  Season.inSeason = function (type, sid) {
    var def = OD.CROPS[type]; sid = sid || Season.id();
    if (!def || def.tree) return true;
    return !def.seasons || def.seasons.indexOf(sid) >= 0;
  };
  Season.fruitsNow = function (type, sid) { var def = OD.CROPS[type]; sid = sid || Season.id(); return !def.tree || !def.fruitSeasons || def.fruitSeasons.indexOf(sid) >= 0; };
  Season.listFor = function (type) {
    var def = OD.CROPS[type], l = def.tree ? (def.fruitSeasons || []) : (def.seasons || ['winter', 'spring', 'summer', 'autumn']);
    return l.map(Season.nameOf).join(' and ');
  };
  /* may this crop grow one more day tonight? */
  Season.canGrow = function (crop, sid) {
    var def = OD.CROPS[crop.type];
    if (!def) return false;
    if (def.tree) return crop.growth + 1 < OD.cropTotalDays(crop.type) || Season.fruitsNow(crop.type, sid);
    return Season.inSeason(crop.type, sid);
  };
  /* prices change with the season */
  Season.seedFactor = function (type, sid) {
    var def = OD.CROPS[type]; sid = sid || Season.id();
    if (def.tree) return sid === OD.TREE_PLANTING_SEASON ? OD.SEASON_PRICES.saplingInAutumn : 1;
    return Season.inSeason(type, sid) ? 1 : OD.SEASON_PRICES.seedOutOfSeason;
  };
  Season.sellPrice = function (type, sid) {
    var def = OD.CROPS[type]; sid = sid || Season.id();
    if (def.tree || def.feed || Season.inSeason(type, sid)) return def.sellPrice;
    return Math.round(def.sellPrice * OD.SEASON_PRICES.sellOutOfSeason);
  };
  Season.goodsPrice = function (id, sid) {
    sid = sid || Season.id();
    return Math.max(1, Math.round(OD.GOODS[id].price * ((OD.SEASON_GOODS[sid] || {})[id] || 1)));
  };
  /* palms on the map: flowers in spring, ripe date bunches in summer */
  Season.palmFruit = function () { var s = S(), sid = s ? Season.id(s) : 'winter'; return sid === 'summer' ? 'dates' : (sid === 'spring' ? 'flower' : false); };

  /* ---------- weather by season ---------- */
  var W = OD.WEATHER;
  OD.Weather.roll = function (prev, day) {
    if (day <= OD.CALM_DAYS) return 'sunny';
    var s = S(), sid = Season.ofDay(s, day).id, table = OD.SEASON_WEATHER[sid];
    var prevHazard = W[prev] && W[prev].hazard;
    var extra = s && s.journey && s.journey.unlocked.falaj ? OD.FALAJ.droughtExtra : 0;     // hot days a little more often once the Falaj is open
    var list = OD.WEATHER_ORDER.filter(function (k) { return (table[k] || 0) + (k === 'hot' && table.hot ? extra : 0) > 0 && !(prevHazard && W[k].hazard); });
    function wt(k) { return (table[k] || 0) + (k === 'hot' && table.hot ? extra : 0); }
    var total = list.reduce(function (a, k) { return a + wt(k); }, 0), r = OD.Weather.rnd() * total;
    for (var i = 0; i < list.length; i++) { r -= wt(list[i]); if (r < 0) return list[i]; }
    return 'sunny';
  };
  OD.Weather.sky = function (w) { return OD.SKY[w || OD.Weather.today()] || OD.SKY.sunny; };
  OD.Weather.wind = function (w) { return OD.Weather.sky(w).wind; };
  OD.Weather.cover = function (w) { return OD.Weather.sky(w).cover; };
  /* morning fog: thick at dawn, gone by 10:00 */
  OD.Weather.fog = function (minute) { if (!OD.Weather.is('fog')) return 0; return Math.max(0, Math.min(1, (600 - minute) / 210)); };

  /* ---------- a new morning: the season may change ---------- */
  Season.morning = function (s) {
    var x = Season.of(s);
    if (x.day !== 1 || s.day <= 1) return false;
    if (x.id === 'autumn') OD.Game.eachPlot(s, function (p) { if (p.crop) p.crop.pollinated = false; });    // last year's pollination is used up
    if (OD.Game.state === s) { OD.UI.banner(OD.t('seasonBanner', { season: x.short })); OD.Audio.play('chime'); }
    return true;
  };
  /* Uncle Saeed's words on the first morning of a season */
  var hint0 = OD.Oasis.morningHint;
  OD.Oasis.morningHint = function (s) {
    var x = s ? Season.of(s) : null;
    return (x && x.day === 1 && s.day > 1 ? x.def.saeed + ' ' : '') + hint0(s);
  };

  /* ---------- the clock: game time, or the real time in the UAE ---------- */
  var Clock = OD.Clock = {};
  Clock.real = function () { return !!(OD.Audio && OD.Audio.settings && OD.Audio.settings.realTime); };
  /* the real UAE time as a game minute (after midnight counts as late night: 24:00-29:59) */
  Clock.dubaiMinute = function (date) {
    date = date || new Date();
    var h, m;
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
      parts.forEach(function (p) { if (p.type === 'hour') h = +p.value; if (p.type === 'minute') m = +p.value; });
    } catch (e) { h = undefined; }
    if (h === undefined || isNaN(h)) { var u = date.getUTCHours() * 60 + date.getUTCMinutes() + 240; h = Math.floor(u / 60) % 24; m = u % 60; }
    var min = h * 60 + m;
    return min < C.dayStartMinute ? min + 1440 : min;
  };

  /* keep new crops in the day-by-day counters */
  OD.CROP_ORDER.forEach(function (c) { if (OD.STAT_LIST.indexOf('harvested_' + c) < 0) OD.STAT_LIST.push('harvested_' + c); });
})(window.OD);
