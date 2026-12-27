/* Oasis Days — v4.4 "The Shade House": summer is no longer a dead season (numbers and texts: data-shade.js).
 *   STEPS    built one after another at the post by the lower field: 1 the shade house (a palm-frond roof over two
 *            beds), 2 the barjeel (wind catcher), 3 the misting jar.
 *   SUMMER   under the roof, spring and autumn crops grow in summer too (with the barjeel: winter crops too);
 *            in the other seasons the beds work as always.
 *   HEAT     on a hot day one watering is enough under the roof.
 *   MIST     every morning the misting jar waters every plant under the roof.
 *   SHOP     in summer the souq also sells the seeds the shade house can grow (at the out-of-season price).
 *   SAVE     s.shade = { lv } (0 = nothing built). Older farms load with 0: nothing else changes. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Shade = OD.Shade = {};
  function G() { return OD.Game; }
  function cfg() { return OD.SHADE; }
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  Shade.lv = function (s) { return s && s.shade ? s.shade.lv | 0 : 0; };
  Shade.covers = function (areaId, x, y) { var D = cfg(); return areaId === D.area && x >= D.x0 && x < D.x0 + D.w && y >= D.y0 && y < D.y0 + D.h; };
  Shade.shaded = function (s, areaId, x, y) { return Shade.lv(s) >= 1 && Shade.covers(areaId, x, y); };
  /* does this crop grow here in this season? (the normal season rule, or the shade house in summer) */
  Shade.extra = function (s, type, sid) {
    var def = OD.CROPS[type], ok = cfg().grows[Math.min(2, Shade.lv(s))];
    return sid === 'summer' && !!ok && !!def && !def.tree && !def.rare && !!def.seasons && def.seasons.some(function (x) { return ok.indexOf(x) >= 0; });
  };
  Shade.grows = function (s, areaId, x, y, type, sid) {
    sid = sid || OD.Season.id(s);
    return OD.Season.inSeason(type, sid) || (Shade.shaded(s, areaId, x, y) && Shade.extra(s, type, sid));
  };
  Shade.tiles = function () { var D = cfg(), out = []; for (var y = D.y0; y < D.y0 + D.h; y++) for (var x = D.x0; x < D.x0 + D.w; x++) out.push({ x: x, y: y }); return out; };

  /* the souq: in summer it also sells what the shade house can grow */
  var sold0 = OD.Season.soldNow;
  OD.Season.soldNow = function (type, s) {
    if (sold0.apply(this, arguments)) return true;
    s = s || (G() && G().state);
    return !!s && Shade.extra(s, type, OD.Season.id(s));
  };

  /* ---------- building ---------- */
  Shade.next = function (s) { return cfg().steps[Shade.lv(s)] || null; };
  function lacks(s, st) {
    var m = s.materials || {}, out = [];
    if (s.coins < st.coins) out.push(st.coins + ' coins');
    if (st.wood && (m.wood || 0) < st.wood) out.push(st.wood + ' palm wood');
    if (st.stone && (m.stone || 0) < st.stone) out.push(st.stone + ' stones');
    return out;
  }
  Shade.canBuild = function (s) { var st = Shade.next(s); return !!st && !lacks(s, st).length; };
  Shade.build = function () {
    var s = G().state, st = Shade.next(s);
    if (!st) return false;
    var no = lacks(s, st);
    if (no.length) { OD.UI.toast('shadeNoMoney', { need: no.join(', ') }, 'warn'); return false; }
    s.coins -= st.coins; s.materials.wood -= st.wood; s.materials.stone -= st.stone;
    s.shade = s.shade || { lv: 0 }; s.shade.lv++;
    G().stat('shadeBuilt');
    OD.UI.toast('shadeBuilt', { name: st.name }, 'good'); OD.Audio.play('chime');
    var D = cfg(); G().burst({ x: D.post.x, y: D.post.y }, ['#d8b070', '#a8d060', '#fff6e0'], 12, -1);
    if (OD.UI.refreshHotbar) OD.UI.refreshHotbar();
    return true;
  };
  Shade.open = function () {
    var s = G().state, UI = OD.UI, D = cfg(), lv = Shade.lv(s), m = s.materials || {}, nx = Shade.next(s);
    var rows = D.steps.map(function (st, i) {
      var state = i < lv ? 'done' : i === lv ? 'next' : 'later';
      var cost = [st.coins + ' coins', st.wood ? st.wood + ' palm wood' : '', st.stone ? st.stone + ' stones' : ''].filter(Boolean).join(', ');
      return '<div class="shade-step ' + state + '"><b>' + (i + 1) + '. ' + OD.esc(st.name) + (state === 'done' ? ' ✓' : '') + '</b>' +
        '<span class="small">' + OD.esc(st.says) + '</span>' + (state === 'done' ? '' : '<span class="small cost">' + OD.esc(cost) + '</span>') + '</div>';
    }).join('');
    var have = '<p class="sub small">You have ' + s.coins + ' coins, ' + (m.wood || 0) + ' palm wood and ' + (m.stone || 0) + ' stones. Palm wood is sold at the souq; stones by Khalfan and Umm Suhail.</p>';
    var acts = (nx ? UI.btn('shadebuild', '', 'primary', null, !Shade.canBuild(s), null, 'Build the ' + nx.name.toLowerCase()) : '') + UI.btn('close', 'close');
    UI.open('shade', '<h2>The Shade House</h2>' + (lv ? '' : '<p class="sub">' + OD.esc(OD.t('shadeSign')) + '</p>') + rows + (nx ? have : '<p class="sub"><b>Everything is built. Your shade house is ready for the hottest summer.</b></p>') +
      '<div class="row">' + acts + '</div>');
    return 'shade';
  };
  Shade.hint = function (tg, t) { return t === OD.MapT.SHADEPOST ? 'hintShade' : null; };
  Shade.use = function (tg, t) { return t === OD.MapT.SHADEPOST ? Shade.open() : null; };

  /* ---------- a new morning: the mist; Uncle Saeed on the first summer morning ---------- */
  Shade.morning = function (s) {
    var news = [], lv = Shade.lv(s), x = OD.Season.of(s), st = G().plotStore(cfg().area, s);
    if (lv >= 3 && st) {
      var n = 0;
      Shade.tiles().forEach(function (q) { var pl = st[q.x + ',' + q.y]; if (pl && pl.crop && !pl.sand) { if (!pl.wet || !pl.wet2) n++; pl.wet = true; pl.wet2 = true; } });
      if (n && x.id === 'summer' && x.day === 1) news.push(['shadeMist', { n: n }, 'good']);
    }
    if (x.id === 'summer' && x.day === 1 && s.day > 1) news.push(lv ? ['shadeSummer', { winter: lv >= 2 ? OD.t('shadeSummerWinter') : '' }, 'good'] : ['shadeIdea', null, '']);
    return news;
  };

  /* ---------- saves ---------- */
  Shade.read = function (d) { var v = d && typeof d === 'object' ? Math.floor(+d.lv) : 0; return { lv: isFinite(v) ? Math.max(0, Math.min(cfg().steps.length, v)) : 0 }; };

  /* ---------- pictures (outline dark brown #3b2418) ---------- */
  var O = '#3b2418';
  function post(ctx, x, y, h) { R(ctx, x - 0.5, y - h, 3, h + 1, O); R(ctx, x, y - h + 0.5, 2, h, '#9a6a3a'); R(ctx, x, y - h + 0.5, 1, h, '#c8945a'); }
  /* the roof: two beams on posts and see-through rows of palm-frond ribs, so the crops below stay easy to read */
  Shade.drawRoof = function (ctx, t, lv) {
    var D = cfg(), X = D.x0 * TS, Y = D.y0 * TS, W = D.w * TS, H = D.h * TS, lift = 3, i, j;
    ctx.fillStyle = 'rgba(59,36,24,0.10)'; ctx.fillRect(X - 1, Y + 2, W + 2, H);                        // the cool shade on the beds
    [Y + 2, Y + H / 2, Y + H - 1].forEach(function (py) { post(ctx, X - 1, py, 10); post(ctx, X + W - 1, py, 10); });
    for (i = 0; i < 12; i++) {                                                                       // bundles of palm fronds across, with gaps of light
      var ry = Y - lift + 3 + i * (H - 6) / 12;
      ctx.globalAlpha = 0.7;
      R(ctx, X - 1, ry, W + 2, 3.6, O); R(ctx, X - 0.5, ry + 0.5, W + 1, 2.6, i % 2 ? '#c99c5c' : '#d8b070'); R(ctx, X - 0.5, ry + 0.5, W + 1, 0.8, '#ecd09a');
      R(ctx, X - 0.5, ry + 2.4, W + 1, 0.7, '#9a6a3a');
      for (j = 0; j < W; j += 3) R(ctx, X + j + (i % 2) * 1.5, ry + 3.5, 1.5, 1.2, i % 2 ? '#b8884e' : '#c99c5c');      // the ragged leaflet tips hang down a little
      for (j = 0; j < W; j += 3) { R(ctx, X + j + (i % 3), ry + 1.2, 1, 1.2, '#8a5e32'); if ((i + j) % 9 === 0) R(ctx, X + j, ry + 0.8, 2, 1, '#a8d060'); }      // the leaflet ribs, a little green left
      ctx.globalAlpha = 1;
    }
    [X - 2, X + W - 1].forEach(function (bx) { R(ctx, bx, Y - lift, 3, H + 1, O); R(ctx, bx + 0.5, Y - lift + 0.5, 2, H, '#a8753f'); R(ctx, bx + 0.5, Y - lift + 0.5, 1, H, '#d4a066'); });   // long beams
    for (i = 0; i < W + 3; i += 3) { R(ctx, X - 2 + i, Y + H - lift, 1, 3 + (i % 2), '#8fb84a'); R(ctx, X - 2 + i, Y + H - lift + 2 + (i % 2), 1, 1, O); }   // a frond fringe at the front
    if (lv >= 3) {                                                                                   // the mist drifts under the roof in the morning and on hot days
      var s = G().state, k = s ? (s.minute < 11 * 60 ? 1 : OD.Weather.is('hot') ? 0.7 : 0.35) : 0.5;
      for (i = 0; i < 9; i++) {
        var p = ((t || 0) * 0.12 + i / 9) % 1, mx = X + 4 + (i * 17) % (W - 8) + Math.sin(p * 6 + i) * 3, my = Y + 6 + (i * 29) % (H - 12) + p * 6;
        ctx.globalAlpha = 0.3 * k * Math.sin(p * Math.PI); R(ctx, mx, my, 6, 3, '#ffffff'); R(ctx, mx + 1, my - 1, 4, 1, '#ffffff'); R(ctx, mx + 1, my + 3, 4, 1, '#eaf8ff'); ctx.globalAlpha = 1;
      }
    }
  };
  /* the post: a frond pile (nothing built), a sturdy post (the roof), the barjeel tower, the clay jar */
  Shade.drawPost = function (ctx, t, lv) {
    var D = cfg(), X = D.post.x * TS, Y = D.post.y * TS, i;
    R(ctx, X + 1, Y + 14, 14, 1.5, 'rgba(59,36,24,0.25)');
    if (lv >= 2) {                                                                                   // barjeel: a mud-brick tower, open at the top
      R(ctx, X + 2, Y - 22, 12, 37, O); R(ctx, X + 3, Y - 21, 10, 35, '#d8b47c'); R(ctx, X + 3, Y - 21, 2, 35, '#ecd09a'); R(ctx, X + 11, Y - 21, 2, 35, '#b8925c');
      for (i = 0; i < 3; i++) { R(ctx, X + 4 + i * 3, Y - 18, 2, 8, O); R(ctx, X + 4.5 + i * 3, Y - 17.5, 1, 7, '#5c3a22'); }       // the open slots that catch the wind
      R(ctx, X + 1, Y - 24, 14, 3, O); R(ctx, X + 2, Y - 23.5, 12, 2, '#c8a070');
      for (i = 0; i < 4; i++) R(ctx, X + 3 + i * 3, Y - 2 + (i % 2) * 6, 2, 1, '#b8925c');                                    // brick marks
      var w = Math.sin((t || 0) * 2) * 0.5 + 0.5; ctx.globalAlpha = 0.35 * w; R(ctx, X - 1, Y - 16, 3, 1, '#ffffff'); R(ctx, X - 3, Y - 13, 4, 1, '#ffffff'); ctx.globalAlpha = 1;   // a breeze going in
    } else if (lv >= 1) {
      post(ctx, X + 7, Y + 14, 18); R(ctx, X + 5, Y + 1, 7, 2, O); R(ctx, X + 5.5, Y + 1.5, 6, 1, '#c99c5c');                 // a sturdy post with a rope tie
    } else {
      post(ctx, X + 10, Y + 14, 14);                                                                 // a stake, and a pile of fronds to build with
      R(ctx, X + 1, Y + 9, 10, 5, O); R(ctx, X + 2, Y + 10, 8, 3, '#c99c5c'); R(ctx, X + 2, Y + 10, 8, 1, '#e0bc7c');
      for (i = 0; i < 4; i++) R(ctx, X + 2 + i * 2, Y + 8 - (i % 2), 1, 2, '#8fb84a');
      R(ctx, X + 8, Y + 2, 6, 4, O); R(ctx, X + 8.5, Y + 2.5, 5, 3, '#e8d4a8');                     // a little board
    }
    if (lv >= 3) {                                                                                   // the clay jar on a stand, a reed pipe to the roof
      var jx = X - 3, jy = Y + 4;
      R(ctx, jx + 1, jy + 8, 1, 3, O); R(ctx, jx + 6, jy + 8, 1, 3, O);
      R(ctx, jx, jy, 8, 9, O); R(ctx, jx + 1, jy + 1, 6, 7, '#b8643a'); R(ctx, jx + 1, jy + 1, 2, 6, '#d88a56'); R(ctx, jx + 2, jy - 1, 4, 2, O); R(ctx, jx + 2.5, jy - 0.5, 3, 1, '#c8744a');
      R(ctx, jx - 1, jy + 2, 1, 1, '#9adcf0');
      R(ctx, jx + 3, jy - 6, 1, 5, O); R(ctx, jx - 6, jy - 6, 10, 1, O);
      var d = ((t || 0) * 0.8) % 1; ctx.globalAlpha = 0.8 * (1 - d); R(ctx, jx + 1, jy + 9 + d * 3, 1, 1, '#9adcf0'); ctx.globalAlpha = 1;      // a slow drip
    }
  };
  Shade.sprites = function (ctx, area, t, push) {
    if (area.id !== cfg().area) return;
    var D = cfg(), s = G().state, lv = Shade.lv(s);
    push(D.post.y * TS + 14, function () { Shade.drawPost(ctx, t, lv); });
    if (lv >= 1) push((D.y0 + D.h) * TS + 2, function () { Shade.drawRoof(ctx, t, lv); });
  };

  /* ---------- hooks ---------- */
  var extra0 = OD.UI.onModalClickExtra;
  OD.UI.onModalClickExtra = function (a, arg) {
    if (a === 'shadebuild') { Shade.build(); Shade.open(); return true; }
    return extra0 ? extra0(a, arg) : false;
  };
})(window.OD);
