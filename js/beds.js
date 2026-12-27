/* Oasis Days — v4.1 "Garden Beds": the fields are divided into fixed beds (about 3 x 3 tiles).
 *   LAYOUT   worked out from the map's field tiles (the farm, and each Falaj plot A-D on its own), always
 *            the same: no map tile changes, so old saves and their crops stay exactly where they were
 *   A BED    gets its crop from the first seed planted in it (shown on its little sign). Another crop may
 *            still be planted there: the bed is then "mixed" (a small mark on the sign) and has no bonus.
 *   TIDY     every crop in the bed is the bed's crop: watering one plant waters every thirsty plant of the
 *            bed, and picking one ripe plant picks every ripe plant of the bed (1 water and the normal energy
 *            per plant, one swing). FULL = every tile of a tidy bed planted: every 3rd time the whole full bed
 *            is picked at once, +1 extra crop (OD.BEDS in data-crops.js).
 *   SIGN     the hoe on an empty tilled tile of a bed with no plants left wipes its sign.
 *   SAVE     s.beds[area][bed id] = { crop, n }; s.bedTips = tips already shown. Read and cleaned on load. */
(function (OD) {
  'use strict';
  var TS = OD.TILE, Beds = OD.Beds = {}, cache = {};
  function G() { return OD.Game; }
  function key(x, y) { return x + ',' + y; }
  function cfg() { return OD.BEDS || { size: 3, bonusEvery: 3, bonusExtra: 1 }; }
  function own(o, k) { return !!o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }

  /* split a length into parts of about `size`; leftovers go to the middle parts (16 -> 3 3 4 3 3) */
  function split(len, size) {
    var n = Math.max(1, Math.round(len / size)), base = Math.floor(len / n), extra = len - base * n, sizes = [], out = [], at = 0, i;
    for (i = 0; i < n; i++) sizes.push(base);
    var mid = [], c = (n - 1) / 2; for (i = 0; i < n; i++) mid.push(i);
    mid.sort(function (a, b) { return Math.abs(a - c) - Math.abs(b - c) || a - b; });
    for (i = 0; i < extra; i++) sizes[mid[i]]++;
    sizes.forEach(function (w) { out.push([at, w]); at += w; });
    return out;
  }
  Beds.split = split;

  /* the beds of a place: { beds: [{ id, area, x0, y0, w, h, tiles, sign }], at: { "x,y": bed } } (cached) */
  Beds.layout = function (A, fresh) {
    if (typeof A === 'string') A = OD.Areas[A];
    if (!A) return null;
    if (cache[A.id] && !fresh) return cache[A.id];
    var T = OD.MapT, seen = {}, beds = [], at = {}, size = cfg().size;
    function field(x, y) { return A.inside(x, y) && A.get(x, y) === T.FIELD; }
    function group(x, y) { return (A.plotAt && A.plotAt(x, y)) || ''; }
    for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) {
      if (!field(x, y) || seen[key(x, y)]) continue;
      var g = group(x, y), todo = [[x, y]], comp = [], bx0 = x, by0 = y, bx1 = x, by1 = y;
      seen[key(x, y)] = 1;
      while (todo.length) {                                  // one field patch (a Falaj plot stays on its own)
        var q = todo.pop(); comp.push(q);
        bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = q[0] + d[0], ny = q[1] + d[1];
          if (field(nx, ny) && !seen[key(nx, ny)] && group(nx, ny) === g) { seen[key(nx, ny)] = 1; todo.push([nx, ny]); }
        });
      }
      var inComp = {}; comp.forEach(function (q) { inComp[key(q[0], q[1])] = 1; });
      split(by1 - by0 + 1, size).forEach(function (r) {
        split(bx1 - bx0 + 1, size).forEach(function (c) {
          var b = { id: key(bx0 + c[0], by0 + r[0]), area: A.id, x0: bx0 + c[0], y0: by0 + r[0], w: c[1], h: r[1], tiles: [] };
          for (var ty = b.y0; ty < b.y0 + b.h; ty++) for (var tx = b.x0; tx < b.x0 + b.w; tx++) if (inComp[key(tx, ty)]) { b.tiles.push({ x: tx, y: ty }); at[key(tx, ty)] = b; }
          if (b.tiles.length) beds.push(b);
        });
      });
    }
    beds.forEach(function (b) { b.sign = signSpot(A, b, at); });
    var out = { beds: beds, at: at };
    return fresh ? out : (cache[A.id] = out);
  };
  /* the sign stands on open sand or grass just above the bed's left corner, else just below it (never where the
     farm's first scarecrow stands); else in the corner. Only the map decides, so it never moves. */
  function signSpot(A, b, at) {
    var T = OD.MapT, crow = (OD.FAUNA && OD.FAUNA.scarecrow && A.id === 'farm' ? OD.FAUNA.scarecrow.start : []) || [];
    function free(x, y) { var t = A.get(x, y); return A.inside(x, y) && !at[key(x, y)] && (t === T.SAND || t === T.GRASS) && !crow.some(function (c) { return c.x === x && c.y === y; }); }
    for (var dx = 0; dx < b.w; dx++) {
      if (free(b.x0 + dx, b.y0 - 1)) return { x: (b.x0 + dx) * TS + 5, y: b.y0 * TS - 1, side: 'above' };
      if (free(b.x0 + dx, b.y0 + b.h)) return { x: (b.x0 + dx) * TS + 5, y: (b.y0 + b.h) * TS + 13, side: 'below' };
    }
    return { x: b.x0 * TS + 4, y: b.y0 * TS + 7, side: 'inside' };
  }
  Beds.at = function (areaId, x, y) { var L = Beds.layout(areaId); return L ? L.at[key(x, y)] || null : null; };
  function store(s, areaId) { return G().plotStore(areaId, s); }
  Beds.rec = function (s, areaId, bed) { return s.beds && s.beds[areaId] && own(s.beds[areaId], bed.id) ? s.beds[areaId][bed.id] : null; };

  /* how a bed is now: its crop, mixed, tidy (only its own crop growing), full (every tile planted with it) */
  Beds.look = function (s, areaId, bed) {
    var st = store(s, areaId), rec = Beds.rec(s, areaId, bed), crops = 0, odd = 0, mine = 0;
    bed.tiles.forEach(function (t) {
      var pl = st && st[key(t.x, t.y)];
      if (pl && pl.crop) { crops++; if (rec && pl.crop.type === rec.crop) mine++; else odd++; }
    });
    return { crop: rec ? rec.crop : null, crops: crops, mixed: !!rec && odd > 0, tidy: !!rec && odd === 0 && crops > 0, full: !!rec && mine === bed.tiles.length };
  };
  /* a tidy bed with other plants still thirsty (Easy hands then takes the can) */
  Beds.thirsty = function (areaId, tg) {
    var s = G().state, bed = Beds.at(areaId, tg.x, tg.y), st = store(s, areaId);
    if (!bed || !st || !Beds.look(s, areaId, bed).tidy) return false;
    return bed.tiles.some(function (t) { var pl = st[key(t.x, t.y)]; return pl && pl.crop && !pl.sand && !G().waterWhy(pl); });
  };
  function cost(c) { return OD.Kids && OD.Kids.on() ? Math.ceil(c / 2) : c; }
  function near(tg) { return function (a, b) { return Math.abs(a.x - tg.x) + Math.abs(a.y - tg.y) - Math.abs(b.x - tg.x) - Math.abs(b.y - tg.y); }; }
  function plural(type) { return OD.CROPS[type].plural; }
  function nth(n) { var t = n % 100, u = n % 10; return n + (t > 10 && t < 14 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }
  Beds.nth = nth;

  /* ---------- planting chooses the bed's crop ---------- */
  Beds.planted = function (areaId, tg, type) {
    var s = G().state, bed = Beds.at(areaId, tg.x, tg.y);
    if (!bed || !store(s, areaId)) return;
    s.beds = s.beds || {}; s.beds[areaId] = s.beds[areaId] || {}; s.bedTips = s.bedTips || {};
    var rec = Beds.rec(s, areaId, bed), st = store(s, areaId);
    // an empty bed (picked empty, or its plants died) takes the new crop: only the seed just planted grows there
    var alone = bed.tiles.every(function (t) { var pl = st[key(t.x, t.y)]; return (t.x === tg.x && t.y === tg.y) || !pl || !pl.crop; });
    if (rec && rec.crop !== type && alone) { rec.crop = type; rec.n = 0; rec = null; }
    if (!rec) {
      s.beds[areaId][bed.id] = { crop: type, n: 0 };
      Beds.sparkle(areaId, bed);
      if (!s.bedTips.assign) { s.bedTips.assign = true; OD.UI.toast('bedFirst', { crops: plural(type) }, 'good'); }
      else OD.UI.toast('bedSet', { crops: plural(type) });
      OD.Audio.play('pickup');
    } else if (rec.crop !== type && !s.bedTips.mixed) {
      s.bedTips.mixed = true; OD.UI.toast('bedMixed', { crop: OD.CROPS[rec.crop].name.toLowerCase() });
    }
  };
  /* the hoe on an empty bed wipes its sign (true when it did) */
  Beds.clearSign = function (areaId, tg) {
    var s = G().state, bed = Beds.at(areaId, tg.x, tg.y);
    if (!bed || !Beds.rec(s, areaId, bed) || Beds.look(s, areaId, bed).crops) return false;
    delete s.beds[areaId][bed.id];
    G().burst({ x: (bed.sign.x - 5) / TS, y: (bed.sign.y - 10) / TS }, ['#d4a066', '#f3e6c8'], 6, -1);
    OD.Audio.play('clear'); OD.UI.toast('bedCleared');
    return true;
  };

  /* ---------- the watering can: a tidy bed in one go ----------
   * first = what the can did on the tile in front ('water' / 'water2'), or null when that tile needed nothing */
  Beds.water = function (tg, first) {
    var Game = G(), s = Game.state, bed = Beds.at(s.area, tg.x, tg.y);
    if (!bed) return null;
    var L = Beds.look(s, s.area, bed);
    if (!L.tidy) return null;
    var st = store(s, s.area), E = OD.CONFIG.energyCost.water;
    var todo = bed.tiles.filter(function (t) {
      if (t.x === tg.x && t.y === tg.y) return false;
      var pl = st[key(t.x, t.y)]; return pl && pl.crop && !pl.sand && !Game.waterWhy(pl);
    }).sort(near(tg));
    if (!todo.length) return null;
    var n = 0, stop = '';
    for (var i = 0; i < todo.length; i++) {
      if (s.water <= 0) { stop = 'canEmpty'; break; }
      if (s.energy < cost(E)) { stop = 'tired'; break; }
      Game.spend(E);
      Game.waterTile(todo[i], st[key(todo[i].x, todo[i].y)]);
      n++;
    }
    if (!n) { OD.UI.toast(stop === 'tired' ? 'tooTired' : 'canEmpty', null, 'warn'); return 'none'; }
    if (!first) { OD.Audio.play('water'); OD.Audio.play('pour'); }
    var all = n + (first ? 1 : 0);
    if (stop === 'canEmpty') OD.UI.toast('bedWaterEmpty', { n: all });          // not 'warn': the watering itself went well
    else if (stop === 'tired') OD.UI.toast('bedWaterTired', { n: all });
    else OD.UI.toast('bedWatered', { n: all }, 'good');
    return first || 'water';
  };

  /* ---------- picking: a tidy bed in one go ----------
   * before() is read before the first plant is picked (a one-harvest crop leaves its tile empty) */
  Beds.before = function (areaId, tg) {
    var s = G().state, bed = Beds.at(areaId, tg.x, tg.y);
    if (!bed || !store(s, areaId)) return null;
    var L = Beds.look(s, areaId, bed);
    if (!L.tidy) return null;
    var st = store(s, areaId);
    var ripeAll = bed.tiles.every(function (t) { var pl = st[key(t.x, t.y)]; return pl && pl.crop && OD.cropRipe(pl.crop) && !pl.sand && !pl.weed; });
    return { bed: bed, area: areaId, crop: L.crop, full: L.full && ripeAll };
  };
  Beds.harvest = function (tg, b0) {
    var Game = G(), s = Game.state, st = store(s, b0.area), E = OD.CONFIG.energyCost.harvest, C = cfg();
    var todo = b0.bed.tiles.filter(function (t) {
      if (t.x === tg.x && t.y === tg.y) return false;
      var pl = st[key(t.x, t.y)]; return pl && pl.crop && pl.crop.type === b0.crop && OD.cropRipe(pl.crop) && !pl.sand && !pl.weed;
    }).sort(near(tg));
    var n = 0, tired = false, toStore = false;
    for (var i = 0; i < todo.length; i++) {
      if (s.energy < cost(E)) { tired = true; break; }
      if (Game.harvestTile(todo[i], st[key(todo[i].x, todo[i].y)]) === 'store') toStore = true;
      n++;
    }
    if (n) {                                                   // one "+n" over the plant you picked, not one per plant
      var fl = Game.floaters, fx = tg.x * TS + 8, fy = tg.y * TS;
      for (var f = fl.length - 1; f >= 0; f--) if (fl[f].x === fx && fl[f].y === fy && fl[f].text === '+1') { fl[f].text = '+' + (n + 1); break; }
    }
    if (n) OD.UI.toast(tired ? 'bedPickTired' : (toStore ? 'bedPickedStore' : 'bedPicked'), { n: n + 1, crops: plural(b0.crop) }, tired ? '' : 'good');
    else if (todo.length && tired) OD.UI.toast('bedPickTired', { n: 1, crops: plural(b0.crop) });
    // a full tidy bed picked all at once: every 3rd time a little extra
    var rec = Beds.rec(s, b0.area, b0.bed);
    if (rec && b0.full && n === todo.length && n + 1 === b0.bed.tiles.length) {
      rec.n = (rec.n || 0) + 1;
      if (rec.n % C.bonusEvery === 0) {
        for (var k = 0; k < C.bonusExtra; k++) OD.Inv.harvest(s, b0.crop);
        rec.bonus = (rec.bonus || 0) + C.bonusExtra;
        var sg = b0.bed.sign;
        Game.floater({ x: (sg.x - 8) / TS, y: (sg.y - 14) / TS }, '+' + C.bonusExtra, '#ffd25a', b0.crop);
        Beds.sparkle(b0.area, b0.bed);
        s.bedTips = s.bedTips || {};
        if (!s.bedTips.bonus) { s.bedTips.bonus = true; OD.UI.toast('bedBonusFirst', { n: C.bonusExtra, nth: nth(C.bonusEvery), crop: OD.CROPS[b0.crop].name.toLowerCase() }, 'good'); }
        else OD.UI.toast('bedBonus', { n: C.bonusExtra, crop: OD.CROPS[b0.crop].name.toLowerCase() }, 'good');
        OD.Audio.play('celebrate');
      }
    }
    return n;
  };

  /* ---------- saves ---------- */
  Beds.read = function (d) {
    var out = {};
    if (!d || typeof d !== 'object') return out;
    Object.keys(d).forEach(function (a) {
      if (!own(OD.Areas, a) || !d[a] || typeof d[a] !== 'object') return;
      var L = Beds.layout(a); if (!L || !L.beds.length) return;
      Object.keys(d[a]).forEach(function (id) {
        var r = d[a][id];
        if (!r || typeof r !== 'object' || !own(OD.CROPS, r.crop) || !L.beds.some(function (b) { return b.id === id; })) return;
        out[a] = out[a] || {};
        out[a][id] = { crop: r.crop, n: Math.max(0, Math.min(1e6, Math.floor(+r.n) || 0)) };
        if (r.bonus) out[a][id].bonus = Math.max(0, Math.min(1e6, Math.floor(+r.bonus) || 0));
      });
    });
    return out;
  };
  /* v4.1: a farm from 4.0 or older: every bed whose plants are all one crop gets that crop as its sign */
  Beds.adopt = function (s) {
    s.beds = s.beds || {};
    Object.keys(OD.Areas).forEach(function (a) {
      var st = store(s, a); if (!st) return;
      var L = Beds.layout(a); if (!L || !L.beds.length) return;
      L.beds.forEach(function (b) {
        if (s.beds[a] && s.beds[a][b.id]) return;
        var types = {};
        b.tiles.forEach(function (t) { var pl = st[key(t.x, t.y)]; if (pl && pl.crop && own(OD.CROPS, pl.crop.type)) types[pl.crop.type] = 1; });
        var k = Object.keys(types);
        if (k.length === 1) { s.beds[a] = s.beds[a] || {}; s.beds[a][b.id] = { crop: k[0], n: 0 }; }
      });
    });
  };
  Beds.readTips = function (d) { var t = {}; if (d && typeof d === 'object') ['assign', 'mixed', 'bonus', 'soil'].forEach(function (k) { if (d[k]) t[k] = true; }); return t; };

  /* ---------- drawing: low palm-frond and mud edging, narrow paths, the signs ---------- */
  var edges = {};
  function edgeCanvas(A) {
    if (edges[A.id]) return edges[A.id];
    var L = Beds.layout(A), c = document.createElement('canvas');
    c.width = A.w * TS * OD.RES; c.height = A.h * TS * OD.RES;
    var g = c.getContext('2d'); g.scale(OD.RES, OD.RES);
    function R(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    L.beds.forEach(function (b) {
      b.tiles.forEach(function (t) {
        var X = t.x * TS, Y = t.y * TS;
        [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'w'], [1, 0, 'e']].forEach(function (d) {
          var nb = L.at[key(t.x + d[0], t.y + d[1])];
          if (nb === b) return;
          var path = !!nb, h = OD.Art.hash(t.x * 7 + d[0], t.y * 5 + d[1], 4141);
          // the narrow path between two beds: packed light earth with a few grains
          if (path) {
            if (d[2] === 'n') R(X, Y, TS, 1, '#c9a571'); if (d[2] === 's') R(X, Y + TS - 1, TS, 1, '#c9a571');
            if (d[2] === 'w') R(X, Y, 1, TS, '#c9a571'); if (d[2] === 'e') R(X + TS - 1, Y, 1, TS, '#c9a571');
          }
          var o = path ? 1 : 0;
          // the low mud ridge (lit on top / left), its shade, and dry frond stalks laid along it
          if (d[2] === 'n' || d[2] === 's') {
            var ry = d[2] === 'n' ? Y + o : Y + TS - o - 2;
            R(X, ry, TS, 2, '#a56b40'); R(X, ry, TS, 0.5, '#ddb07c'); R(X, ry + 2, TS, 0.5, 'rgba(59,36,24,0.55)');
            for (var i = 1; i < TS; i += 3) R(X + i + (h > 0.5 ? 1 : 0), ry + 0.5, 1.5, 0.5, i % 2 ? '#c9a04e' : '#7e5a2a');
          } else {
            var rx = d[2] === 'w' ? X + o : X + TS - o - 2;
            R(rx, Y, 2, TS, '#a56b40'); R(rx, Y, 0.5, TS, '#ddb07c'); R(rx + 2, Y, 0.5, TS, 'rgba(59,36,24,0.55)');
            for (var j = 1; j < TS; j += 3) R(rx + 0.5, Y + j + (h > 0.5 ? 1 : 0), 0.5, 1.5, j % 2 ? '#c9a04e' : '#7e5a2a');
          }
        });
      });
    });
    return (edges[A.id] = c);
  }
  Beds.edgeCanvas = edgeCanvas;
  var glows = {};
  Beds.sparkle = function (areaId, bed) { glows[areaId + ':' + bed.id] = G().time; };

  function icon(id) { return OD.Art.iconCanvas ? (icon.c[id] || (icon.c[id] = OD.Art.iconCanvas(id))) : null; }
  icon.c = {};
  /* a little palm-wood sign: x, y = the foot of its post */
  Beds.drawSign = function (ctx, x, y, crop, mixed, glowT) {
    function R(a, b, w, h, col) { ctx.fillStyle = col; ctx.fillRect(a, b, w, h); }
    var bl = x - 5, bt = y - 15;
    R(x - 2, y, 7, 1, 'rgba(59,36,24,0.22)');                 // soft shadow, leaning right
    R(x, y - 5, 2, 5, '#3b2418'); R(x + 0.5, y - 5, 1, 4.5, '#8a5e32');   // the post
    R(bl, bt, 12, 11, '#3b2418');                              // the board, dark brown outline (never black)
    R(bl + 1, bt + 1, 10, 9, '#ad7c46'); R(bl + 1, bt + 1, 10, 1, '#d4a066'); R(bl + 1, bt + 9, 10, 1, '#8a5e32');
    R(bl + 2, bt + 2, 8, 7, '#f3e6c8');
    if (crop && icon(crop)) ctx.drawImage(icon(crop), bl + 2, bt + 1.5, 8, 8);
    else { R(bl + 3, bt + 4, 6, 0.5, '#d8c8a4'); R(bl + 3, bt + 6, 4, 0.5, '#d8c8a4'); }
    if (mixed) {                                               // the mixed mark: a small two-colour badge
      R(bl + 8, bt - 2, 5, 5, '#3b2418'); R(bl + 9, bt - 1, 3, 3, '#f3e6c8');
      R(bl + 9, bt - 1, 1.5, 1.5, '#e0402a'); R(bl + 10.5, bt + 0.5, 1.5, 1.5, '#5aa840');
    }
    if (glowT !== undefined && glowT < 1.4) {                   // a small sparkle when the bed gets its crop
      var a = 1 - glowT / 1.4, r = 6 + glowT * 6;
      ctx.globalAlpha = a; ctx.fillStyle = '#fff6c0';
      for (var k = 0; k < 4; k++) { var an = glowT * 3 + k * Math.PI / 2, px = x + 1 + Math.cos(an) * r, py = bt + 5 + Math.sin(an) * r * 0.8; ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); }
      ctx.globalAlpha = 1;
    }
  };
  /* called by render.js after the soil: the edging now, the signs with the standing things */
  Beds.draw = function (ctx, A, s, t, sprites) {
    if (!s || !store(s, A.id)) return;
    var L = Beds.layout(A); if (!L || !L.beds.length) return;
    ctx.drawImage(edgeCanvas(A), 0, 0, A.w * TS, A.h * TS);
    L.beds.forEach(function (b) {
      var rec = Beds.rec(s, A.id, b), sg = b.sign, gk = A.id + ':' + b.id;
      if (!rec) return;                                        // v4.1: a sign stands only once the bed has its crop
      sprites.push({ y: sg.y, low: true, f: function () {
        var look = rec ? Beds.look(s, A.id, b) : null, g0 = glows[gk];
        Beds.drawSign(ctx, sg.x, sg.y, rec ? rec.crop : null, look && look.mixed, g0 !== undefined ? G().time - g0 : undefined);
        if (OD.Soil && A.id === 'farm') OD.Soil.drawDots(ctx, sg.x, sg.y, OD.Soil.levelOf(s, b.id));      // v4.2
      } });
    });
  };
})(window.OD);
