/* Oasis Days — v4.2 "Good Soil": the beds of the farm have good or tired soil (numbers: OD.SOIL in data-crops.js).
 *   LEVEL      0 Tired, 1 Normal, 2 Good, 3 Rich. Shown by the colour of the dug soil and the dots on the bed's sign.
 *   ROTATION   judged once a season, when one crop sown this season fills at least half of the bed (its main crop):
 *              another kind of crop than last time = +1; the same crop as the season before = -1; another crop of
 *              the same kind = no change. A few seeds between other plants change nothing.
 *   COMPOST    the pit by the camel shelter (map letter +, 2x1): manure + greens, ready after a few days.
 *              Greens come from weeds (pulled or cleared) and from crops you give. One compost = +1 for one bed,
 *              once a season for each bed.
 *   HARVEST    counted per plant, so a small pick never gets a whole bonus: Rich = +1 crop for every bed's worth of
 *              plants picked, Good = +1 for every second bed's worth. Tired = a new crop needs 1 more day.
 *   SAVE       s.soil[bed id] = { lv, last, ls, cs, p, k }  (level, last main crop, its season, season of the last compost,
 *              picking progress, the cheapest crop picked for it); crop.sown = the season a plant was sown, crop.slow = it lost a day to tired soil; s.greens, s.compost, s.pit (the day the pit was filled, 0 = empty).
 * Only the farm has soil levels; the Falaj plots are fed by the falaj's own silt (always Normal). */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Soil = OD.Soil = {}, AREA = 'farm';
  function G() { return OD.Game; }
  function cfg() { return OD.SOIL; }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function low(id) { return OD.CROPS[id].name.toLowerCase(); }
  function int(v, lo, hi, d) { v = Math.floor(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }

  /* seasons counted from the start of the calendar (0, 1, 2, ...), never repeating like the season names */
  Soil.season = function (s) { return Math.floor(Math.max(0, (s.day || 1) - 1 + (s.calOffset || 0)) / OD.SEASON_DAYS); };
  Soil.family = function (type) { return cfg().family[type] || null; };     // fruit trees have none
  Soil.rec = function (s, id) { return s.soil && own(s.soil, id) ? s.soil[id] : null; };
  Soil.levelOf = function (s, id) { var r = Soil.rec(s, id); return r ? r.lv : 1; };
  function bedAt(areaId, tg) { return areaId === AREA ? OD.Beds.at(AREA, tg.x, tg.y) : null; }
  Soil.level = function (s, areaId, x, y) { var b = s ? bedAt(areaId, { x: x, y: y }) : null; return b ? Soil.levelOf(s, b.id) : 1; };
  function make(s, id) { s.soil = s.soil || {}; return Soil.rec(s, id) || (s.soil[id] = { lv: 1, last: null, ls: -1, cs: -1, p: 0, k: null }); }
  Soil.count = function (s) { var n = [0, 0, 0, 0]; OD.Beds.layout(AREA).beds.forEach(function (b) { n[Soil.levelOf(s, b.id)]++; }); return n; };

  /* ---------- crop rotation ---------- */
  function need(bed) { return Math.ceil(bed.tiles.length / 2); }                          // tiles that make a main crop
  /* the bed's plants of this crop sown this season */
  function sown(s, bed, type) {
    return bed.tiles.map(function (t) { return (s.plots[t.x + ',' + t.y] || {}).crop; })
      .filter(function (c) { return c && c.type === type && c.sown === Soil.season(s); });
  }
  function turned(s, r, type) { return !!r && !!r.last && r.ls < Soil.season(s) && Soil.family(r.last) !== Soil.family(type); }
  /* what this crop would do to the bed's soil as its main crop: +1, 0 or -1 */
  Soil.change = function (s, id, type) {
    var r = Soil.rec(s, id);
    if (!r || r.ls >= Soil.season(s) || !Soil.family(type)) return 0;
    if (r.last === type) return r.ls === Soil.season(s) - 1 && r.lv > 0 ? -1 : 0;      // a season of rest in between: no harm
    return turned(s, r, type) && r.lv < 3 ? 1 : 0;
  };
  Soil.forecast = function (tg, type) {
    var s = G().state, b = bedAt(s.area, tg);
    if (!b) return 0;
    var free = b.tiles.filter(function (t) { return !(s.plots[t.x + ',' + t.y] || {}).crop; }).length;
    return free + sown(s, b, type).length >= need(b) ? Soil.change(s, b.id, type) : 0;      // no room left for a main crop: no promise
  };
  /* called after a seed is planted (game.js) */
  Soil.planted = function (areaId, tg, type) {
    var s = G().state, b = bedAt(areaId, tg);
    if (!b || !Soil.family(type)) return 0;
    var d = 0, now = Soil.season(s), pl = s.plots[tg.x + ',' + tg.y], r = Soil.rec(s, b.id);
    if (!pl || !pl.crop) return 0;
    pl.crop.sown = now;
    if (Soil.levelOf(s, b.id) === 0) { pl.crop.growth -= cfg().tiredDays; pl.crop.slow = true; }
    var mine = sown(s, b, type);
    if ((r && r.ls >= now) || mine.length < need(b)) return 0;
    r = make(s, b.id); d = Soil.change(s, b.id, type);
    if (turned(s, r, type)) G().stat('bedsRotated');
    if (d > 0 && r.lv === 0) mine.forEach(function (c) { if (c.slow) { c.growth += cfg().tiredDays; c.slow = false; } });      // no longer tired: the lost day comes back
    r.lv += d; r.last = type; r.ls = now;
    if (d) {
      OD.UI.toast(d > 0 ? 'soilUp' : 'soilDown', { level: cfg().names[r.lv].toLowerCase(), crop: OD.CROPS[type].name }, d > 0 ? 'good' : '');
      OD.Beds.sparkle(AREA, b);
    }
    return d;
  };
  /* what the hoe reads from an empty dug tile */
  Soil.look = function (tg) {
    var s = G().state, b = bedAt(s.area, tg);
    if (!b) return false;
    var r = Soil.rec(s, b.id), lv = Soil.levelOf(s, b.id), n = cfg().names[lv];
    if (r && r.last && lv < 3) {
      var later = r.ls >= Soil.season(s), sid = OD.Season.ofDay(s, s.day + (later ? OD.SEASON_DAYS : 0)).id;
      OD.UI.toast('soilLook', { level: n, crop: low(r.last), other: Soil.kinds(r.last, sid), when: later ? 'Next season' : 'Now' });
    }
    else OD.UI.toast(lv === 3 ? 'soilLookRich' : 'soilLookNew', { level: n });
    return true;
  };
  /* "leafy, root or grain": the kinds that make this bed richer and have a crop that grows in that season */
  Soil.kinds = function (last, sid) {
    var l = Object.keys(cfg().kinds).filter(function (k) {
      return k !== Soil.family(last) && OD.CROP_ORDER.some(function (c) { return Soil.family(c) === k && !OD.CROPS[c].rare && OD.Season.inSeason(c, sid); });
    }).map(function (k) { return cfg().kinds[k]; });
    return l.length < 2 ? l[0] || 'different' : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1];
  };

  /* ---------- good soil gives more ---------- */
  Soil.picked = function (areaId, tg, type) {
    var s = G().state, b = bedAt(areaId, tg), lv = b ? Soil.levelOf(s, b.id) : 1;
    if (lv < 2) return 0;
    var r = make(s, b.id), full = b.tiles.length * cfg().goodEvery;
    if (!r.k || OD.CROPS[type].sellPrice < OD.CROPS[r.k].sellPrice) r.k = type;              // a mixed bed: the bonus is its cheapest crop
    r.p += lv === 3 ? cfg().goodEvery : 1;
    if (r.p < full) return 0;
    r.p -= full; type = r.k; r.k = null;
    OD.Inv.harvest(s, type);
    G().floater({ x: (b.sign.x + 6) / TS, y: (b.sign.y - 22) / TS }, '+1', '#ffd25a', type);
    OD.Beds.sparkle(AREA, b);
    s.bedTips = s.bedTips || {};
    if (!s.bedTips.soil) { s.bedTips.soil = true; OD.UI.toast('soilBonus', { level: cfg().names[lv], crop: low(type) }, 'good'); }
    return 1;
  };

  /* ---------- the compost pit ---------- */
  Soil.green = function (s, tg) {
    if (s.greens >= cfg().greensMax) return;
    s.greens++;
    G().floater(tg, '+1', '#8ec96a', 'greens');
  };
  Soil.pitLeft = function (s) { return s.pit ? Math.max(0, s.pit + cfg().pitDays - s.day) : 0; };
  Soil.pitState = function (s) { return !s.pit ? 'empty' : Soil.pitLeft(s) ? 'working' : 'ready'; };
  Soil.canFill = function (s) { return !s.pit && s.manure >= cfg().pitManure && s.greens >= cfg().pitGreens; };
  Soil.fill = function () {
    var s = G().state; if (!Soil.canFill(s)) return false;
    s.manure -= cfg().pitManure; s.greens -= cfg().pitGreens; s.pit = s.day;
    OD.Audio.play('manure'); OD.UI.toast('pitFilled', { n: cfg().pitDays }, 'good'); OD.UI.refreshHotbar();
    return true;
  };
  Soil.take = function () {
    var s = G().state; if (Soil.pitState(s) !== 'ready') return false;
    s.pit = 0; s.compost = (s.compost || 0) + 1; G().stat('composted');
    OD.Audio.play('pickup'); OD.UI.toast('compostGot', null, 'good'); OD.UI.refreshHotbar();
    return true;
  };
  /* the crop the pit would take: the cheapest one you have (the last 3 alfalfa stay for the camel) */
  Soil.spare = function (s) {
    var best = null;
    OD.CROP_ORDER.forEach(function (c) {
      var n = (s.bag[c] || 0) + (s.store[c] || 0);
      if (n <= (c === 'alfalfa' ? 3 : 0)) return;
      if (!best || OD.CROPS[c].sellPrice < OD.CROPS[best.id].sellPrice) best = { id: c, n: n };
    });
    return best;
  };
  Soil.addCrop = function () {
    var s = G().state, c = Soil.spare(s); if (!c || s.greens >= cfg().greensMax) return false;
    OD.Inv.take(s.store[c.id] > 0 ? s.store : s.bag, c.id, 1);
    s.greens++; OD.Audio.play('weed');
    return true;
  };
  Soil.openPit = function () {
    var s = G().state, UI = OD.UI, C = cfg(), st = Soil.pitState(s), c = Soil.spare(s), left = Soil.pitLeft(s);
    function have(id, n, need, name) { return '<div class="pit-have' + (n >= need ? ' ok' : '') + '"><canvas class="icon" width="16" height="16" data-icon="' + id + '"></canvas><b>' + n + ' / ' + need + '</b><span>' + name + '</span></div>'; }
    var top = st === 'empty' ? '<div class="pit-row">' + have('manure', s.manure, C.pitManure, 'camel manure') + have('greens', s.greens, C.pitGreens, 'greens') + '</div>' +
        '<p class="sub small">Greens are the weeds you pull or clear, or a crop you can spare.</p>'
      : '<p class="sub"><b>' + (st === 'ready' ? 'The compost is dark, crumbly and ready!' : 'Turning into compost: ' + left + (left === 1 ? ' more day.' : ' more days.')) + '</b></p>';
    var acts = st === 'ready' ? UI.btn('pittake', '', 'primary', null, false, null, 'Take the compost')
      : st === 'empty' ? UI.btn('pitfill', '', 'primary', null, !Soil.canFill(s), null, 'Fill the pit') +
        UI.btn('pitcrop', '', '', null, !c || s.greens >= C.greensMax, null, c ? 'Add 1 ' + low(c.id) + ' as greens (you have ' + c.n + ')' : 'No spare crop to add') : '';
    UI.open('pit', '<h2>The compost pit</h2>' + top +
      '<p class="sub small">One compost makes one bed\'s soil a step richer. ' + (s.compost ? 'You carry ' + s.compost + ': choose it in the item bar and use it on a bed.' : '') + '</p>' +
      '<div class="soil-key">' + Soil.keyHtml(s) + '</div><div class="row">' + acts + UI.btn('close', 'close') + '</div>');
    return 'pit';
  };
  /* the four soils with their colour and how many beds have each */
  Soil.keyHtml = function (s) {
    var n = Soil.count(s);
    return cfg().names.map(function (name, i) { return '<span class="soil-chip" title="' + OD.esc(cfg().says[i]) + '"><i style="background:' + cfg().colors[i] + '"></i>' + name + ' <b>' + n[i] + '</b></span>'; }).join('');
  };
  /* does this tile's bed take compost now? */
  Soil.takes = function (s, tg) {
    var b = bedAt(s.area, tg), r = b && Soil.rec(s, b.id);
    return !!b && s.compost > 0 && Soil.levelOf(s, b.id) < 3 && !(r && r.cs === Soil.season(s));
  };
  /* compost on a bed: +1 at once */
  Soil.useCompost = function (tg) {
    var s = G().state, b = bedAt(s.area, tg);
    if (!(s.compost > 0)) { OD.UI.toast('noCompost', null, 'warn'); return 'none'; }
    if (!b) { OD.UI.toast('compostWhere'); return 'none'; }
    var r = Soil.rec(s, b.id);
    if (Soil.levelOf(s, b.id) >= 3) { OD.UI.toast('compostRich'); return 'none'; }
    if (r && r.cs === Soil.season(s)) { OD.UI.toast('compostOnce'); return 'none'; }
    if (!G().spend(OD.CONFIG.energyCost.manure)) return 'tired';
    r = make(s, b.id); r.lv++; r.cs = Soil.season(s); s.compost--;
    b.tiles.forEach(function (t) { G().burst(t, ['#3a2416', '#5e3f24', '#8ec96a'], 3, -0.5); });
    OD.Beds.sparkle(AREA, b);
    OD.Audio.play('manure'); OD.UI.toast('compostUsed', { level: cfg().names[r.lv].toLowerCase() }, 'good');
    OD.UI.refreshHotbar();
    return 'compost';
  };
  Soil.hint = function (tg, t, item) {
    var s = G().state;
    if (t === OD.MapT.COMPOST) return Soil.pitState(s) === 'ready' ? 'hintCompost' : 'hintPit';
    if (item && item.kind === 'compost' && Soil.takes(s, tg)) {
      var pl = s.plots[tg.x + ',' + tg.y];
      if (!(pl && (pl.weed || (pl.crop && OD.cropRipe(pl.crop))))) return 'hintFeedSoil';      // weeds and ripe crops come first
    }
    return null;
  };

  /* the first morning of a season: a reminder (only when there is something to rotate) */
  Soil.morning = function (s) {
    if (s.day <= 1 || OD.Season.of(s).day !== 1 || !Object.keys(s.soil || {}).some(function (id) { return s.soil[id].last; })) return [];
    return [['soilSeason', null, 'good']];
  };

  /* ---------- saves ---------- */
  Soil.read = function (d, s) {
    var out = {}, now = Soil.season(s), src = d && d.soil;
    s.greens = int(d.greens, 0, cfg().greensMax, 0); s.compost = int(d.compost, 0, 999, 0); s.pit = int(d.pit, 0, s.day, 0);
    function growing(b) { return b.tiles.some(function (t) { return (s.plots[t.x + ',' + t.y] || {}).crop; }); }
    OD.Beds.layout(AREA).beds.forEach(function (b) {
      var r = src && typeof src === 'object' && own(src, b.id) ? src[b.id] : null, bed = OD.Beds.rec(s, AREA, b);
      if (r && typeof r === 'object') {
        out[b.id] = { lv: int(r.lv, 0, 3, 1), last: typeof r.last === 'string' && Soil.family(r.last) && own(OD.CROPS, r.last) ? r.last : null, ls: int(r.ls, -2, now, -1), cs: int(r.cs, -1, now, -1), p: int(r.p, 0, b.tiles.length * cfg().goodEvery - 1, 0), k: typeof r.k === 'string' && own(OD.CROPS, r.k) ? r.k : null };
      } else if (!src && bed && Soil.family(bed.crop)) out[b.id] = { lv: 1, last: bed.crop, ls: growing(b) ? now : now - 2, cs: -1, p: 0, k: null };       // a farm from 4.1 or older: Normal soil, and it remembers its crops (empty now: nobody knows when it was picked, so another kind counts and the same crop does no harm)
    });
    return out;
  };

  /* ---------- drawing ---------- */
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  /* the dots on a bed's sign: a little board under the picture, one green dot per level */
  Soil.drawDots = function (ctx, x, y, lv) {
    R(ctx, x - 5, y - 5, 12, 4, '#3b2418'); R(ctx, x - 4, y - 4.5, 10, 3, '#d4a066');
    for (var i = 0; i < 3; i++) {
      var dx = x - 3 + i * 3;
      R(ctx, dx, y - 4, 2, 2, i < lv ? '#4f8a2e' : '#8a5e32'); R(ctx, dx, y - 4, 1, 1, i < lv ? '#a8e070' : '#a8753f');
    }
  };
  /* the pit: a low ring of palm trunks, 2 tiles wide. empty / working (green and brown, steaming) / ready (dark, crumbly) */
  Soil.drawPit = function (ctx, X, Y, state, t) {
    var O = '#3b2418', i;
    R(ctx, X + 2, Y + 15, 30, 1, 'rgba(59,36,24,0.25)');
    R(ctx, X + 1, Y + 3, 30, 12, O);                                                          // outline
    R(ctx, X + 2, Y + 4, 28, 3, '#a8753f'); R(ctx, X + 2, Y + 4, 28, 1, '#d4a066');            // the back logs
    R(ctx, X + 3, Y + 6, 26, 5, '#4a2e1c'); R(ctx, X + 3, Y + 6, 26, 1, O);                     // inside
    if (state === 'working') {
      R(ctx, X + 4, Y + 4, 24, 7, '#6b4a2a'); R(ctx, X + 7, Y + 2.5, 18, 2, '#7d5a32'); R(ctx, X + 7, Y + 2, 18, 0.5, O);
      for (i = 0; i < 11; i++) { var lx = X + 5 + (i * 7) % 22, ly = Y + 3 + (i * 5) % 7; R(ctx, lx, ly, 2.5, 1, i % 3 ? '#7fae45' : '#c9a04e'); R(ctx, lx, ly + 1, 1.5, 0.5, '#4f7a2e'); }
      for (i = 0; i < 3; i++) { var k = ((t || 0) * 0.4 + i / 3) % 1; ctx.globalAlpha = 0.45 * (1 - k); R(ctx, X + 9 + i * 6 + Math.sin(k * 6 + i) * 1.5, Y + 1 - k * 9, 2, 2, '#fff6e0'); ctx.globalAlpha = 1; }
    } else if (state === 'ready') {
      R(ctx, X + 4, Y + 3, 24, 8, '#4a2c1a'); R(ctx, X + 7, Y + 1, 18, 3, '#5c3820'); R(ctx, X + 7, Y + 0.5, 18, 0.5, O); R(ctx, X + 9, Y + 1, 12, 1, '#7d5232');
      for (i = 0; i < 12; i++) R(ctx, X + 5 + (i * 5) % 22, Y + 2 + (i * 7) % 8, 1.5, 1, i % 2 ? '#7d5232' : '#8f6540');
      var g = X + 16, h = Y - 1;                                                              // a sprout: it is ready
      R(ctx, g - 0.5, h - 2.5, 2, 5, O); R(ctx, g - 4, h - 5, 4.5, 3.5, O); R(ctx, g + 0.5, h - 6, 4.5, 3.5, O);
      R(ctx, g, h - 2, 1, 4, '#6fb03e'); R(ctx, g - 3.5, h - 4.5, 3.5, 2.5, '#8fd05a'); R(ctx, g + 1, h - 5.5, 3.5, 2.5, '#a8e070');
    }
    R(ctx, X + 2, Y + 10, 28, 4, '#8a5e32'); R(ctx, X + 2, Y + 10, 28, 1, '#c08a50'); R(ctx, X + 2, Y + 12, 28, 0.5, '#6e4826');      // the front log
    for (i = 0; i < 7; i++) R(ctx, X + 5 + i * 4, Y + 11, 0.5, 3, '#6e4826');
    [1, 28].forEach(function (p) { R(ctx, X + p, Y + 2, 3, 13, O); R(ctx, X + p + 0.5, Y + 2.5, 2, 12, '#ad7c46'); R(ctx, X + p + 0.5, Y + 2.5, 2, 1, '#e0b878'); });      // corner posts
  };
  Soil.sprites = function (ctx, area, t, push) {
    var p = area.compost, s = G().state; if (!p) return;
    push(p.y * TS + 15, function () { Soil.drawPit(ctx, p.x * TS, p.y * TS, s ? Soil.pitState(s) : 'empty', t); });
  };
  /* icons: compost (a dark heap with a sprout), greens (a small bundle), manure (for the pit window) */
  var icon0 = OD.Art.icon, ICONS = {
    compost: [[2, 9, 12, 5, '#3b2418'], [4, 7, 8, 3, '#3b2418'], [3, 10, 10, 3, '#5c3820'], [5, 8, 6, 3, '#6e4628'], [5, 8, 4, 1, '#8f6540'], [4, 11, 1, 1, '#8f6540'], [10, 11, 1, 1, '#8f6540'],
      [7, 3, 2, 5, '#3b2418'], [3, 1, 5, 4, '#3b2418'], [8, 0, 5, 4, '#3b2418'], [4, 2, 3, 2, '#8fd05a'], [9, 1, 3, 2, '#a8e070'], [7, 4, 1, 4, '#6fb03e']],
    greens: [[3, 2, 10, 8, '#3b2418'], [5, 9, 6, 5, '#3b2418'], [4, 3, 2, 6, '#7fae45'], [6, 3, 2, 6, '#a8d060'], [8, 3, 2, 6, '#6fa03a'], [10, 3, 2, 6, '#8fc04a'], [6, 10, 4, 3, '#6fa03a'], [5, 9, 6, 1, '#d8b070']],
    manure: [[1, 8, 14, 6, '#3b2418'], [3, 5, 10, 4, '#3b2418'], [2, 9, 12, 4, '#5e3f24'], [4, 6, 8, 4, '#6e4a2c'], [5, 6, 4, 1, '#8a6238']]
  };
  OD.Art.icon = function (ctx, id) {
    if (!own(ICONS, id)) return icon0.apply(this, arguments);
    ICONS[id].forEach(function (q) { R(ctx, q[0], q[1], q[2], q[3], q[4]); });
  };

  /* ---------- hooks ---------- */
  OD.HOTBAR.push({ id: 'compost', kind: 'compost' });
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a === 'pitfill') { Soil.fill(); Soil.openPit(); return true; }
    if (a === 'pitcrop') { Soil.addCrop(); Soil.openPit(); return true; }
    if (a === 'pittake') { Soil.take(); Soil.openPit(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
