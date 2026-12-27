/* Oasis Days — v1.9.1 "Oasis Art Upgrade": the world redrawn in our own Emirati oasis style.
 * Only pictures change: every size, tile, collision and number stays the same.
 * The rules are in ART_STYLE.md: 16 x 16 tiles, 3/4 top-down view, light from the top-left,
 * 3-4 shades per colour, a dark brown (never black) outline on things that stand, soft drop
 * shadows, and one warm palette (sand gold, palm green, falaj teal, mud-brick terracotta,
 * Sadu red, cream).
 *
 * This file is loaded after the older art files and replaces their drawings of:
 *   the ground (sand with pebbles and wind ripples, grass patches, field earth, earth-and-stone
 *   paths, soft edges between them), tilled soil, water, the spring pool, reeds and lilies,
 *   date palms, the ghaf and the sidr, the farmhouse (storehouse) with its wind tower, the
 *   barasti camel shade, Uncle Saeed's house, the well, the majlis tent, the souq stall's
 *   sacks and baskets, palm-trunk fences, rocks, dunes, walls, pots, bushes, ripe-crop shine,
 *   the player's brighter outfit. The light of the day is in data-seasons.js (OD.LIGHT_KEYS). */
(function (OD) {
  'use strict';
  var Art = OD.Art, TS = OD.TILE, hash = Art.hash, sprite = Art.sprite, put = Art.put, shadow = Art.softShadow;
  function f(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function p1(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
  function q(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 0.5, 0.5); }
  function now() { return OD.Game ? OD.Game.time : 0; }
  function season() { return Art.seasonNow ? Art.seasonNow() : 'winter'; }
  function wind() { return OD.Weather && OD.Weather.wind ? OD.Weather.wind() : 0; }

  var AO = OD.ArtOasis = { version: '1.9.1' };
  /* ---------------- the palette (see ART_STYLE.md): shadow, base, light, highlight ---------------- */
  var P = AO.PAL = {
    outline: '#3b2418', outlineSoft: '#5a3a24',
    sand: { farm: ['#d0a86c', '#e1c186', '#ebd09a', '#f6e2b6'], village: ['#c49c6a', '#d6b584', '#e3c89a', '#efdab4'], valley: ['#c5b984', '#d6cb98', '#e3daae', '#eee6c6'], coast: ['#d6bb8a', '#e8d3a4', '#f1e1ba', '#fbf1d6'], mountain: ['#b09c7c', '#c8b592', '#d6c6a6', '#e8dcc2'] },
    earth: ['#8e6236', '#a8794a', '#bc8f5c', '#d0a772'],
    path: ['#a07c50', '#b8925f', '#c9a571', '#dbbb88'],
    stone: ['#6f675e', '#8e857a', '#ada392', '#cfc5b2'],
    grass: {
      winter: ['#3f7430', '#579236', '#76ad46', '#a2cb62'], spring: ['#4a7a2e', '#62943a', '#82ae4a', '#adc966'],
      summer: ['#76702e', '#938b3a', '#afa552', '#cfc376'], autumn: ['#6a682e', '#867f39', '#a6984a', '#c6b466']
    },
    soilDry: ['#55361f', '#6d4628', '#835535', '#9a6a44', '#b08158'],
    soilWet: ['#2b1910', '#3e2618', '#523222', '#66402b', '#7a5038'],
    water: ['#175a72', '#21738b', '#2d8b9e', '#4fa9ae', '#93d4cc', '#e2f6ec'],
    terracotta: ['#7e4d2c', '#a56b40', '#c38c58', '#ddb07c', '#efcfa0'],
    palm: ['#26502a', '#3d7232', '#5c9440', '#86ba56', '#b2d878'],
    trunk: ['#4a2f18', '#6b4524', '#8a5e32', '#ad7c46'],
    wood: ['#4a2e18', '#6e4626', '#8e6034', '#b08048'],
    sadu: ['#7e1f1a', '#b8322a', '#d8524a'], cream: ['#d8c8a4', '#f3e6c8', '#fff6e0'], teal: ['#1f6f6d', '#2a8c8a', '#4fb2ad'],
    brass: ['#8a5a1e', '#b8862e', '#d9a441', '#f6d77a']
  };
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, k) { var x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * k); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  AO.mix = mix;
  var SEASON_TINT = { winter: ['#c8c890', 0.06], spring: ['#e0d098', 0.02], summer: ['#f6e8c8', 0.16], autumn: ['#d8a060', 0.08] };
  var rampCache = {};
  function sandRamp(moodId) {
    var sid = season(), k = (moodId || 'farm') + sid;
    if (!rampCache[k]) { var tt = SEASON_TINT[sid] || SEASON_TINT.spring, base = P.sand[moodId] || P.sand.farm; rampCache[k] = base.map(function (c) { return mix(c, tt[0], tt[1]); }); }
    return rampCache[k];
  }
  function grassRamp() { return P.grass[season()] || P.grass.spring; }
  function areaMood() { var M = OD.Map; return (M && M.mood === 'village') ? 'village' : (M && (M.mood === 'valley' || M.mood === 'coast' || M.mood === 'mountain') ? M.mood : 'farm'); }

  /* ---------------- smooth noise in world space (so patches flow across tiles, no grid) ---------------- */
  function vn(x, y, s, seed) {
    var u = x / s, v = y / s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv);
    var a = hash(i, j, seed), b = hash(i + 1, j, seed), c = hash(i, j + 1, seed), d = hash(i + 1, j + 1, seed);
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  }
  AO.noise = vn;

  /* ---------------- paths: compacted earth with stone edges (pictures only, on sand) ---------------- */
  var PATHS = {
    farm: [[1, 6, 31, 6], [4, 3, 4, 4]],
    path: [[0, 7, 19, 7], [10, 0, 10, 6], [10, 8, 10, 14]],
    village: [[0, 7, 12, 7], [11, 3, 11, 6]],
    falaj: [[10, 8, 10, 14]],
    coast: [[12, 0, 13, 9]]
  };
  AO.PATHS = PATHS;
  var pathSets = {};
  function pathSet(area) {
    if (pathSets[area.id]) return pathSets[area.id];
    var set = {}, T = OD.MapT;
    (PATHS[area.id] || []).forEach(function (r) {
      for (var y = r[1]; y <= r[3]; y++) for (var x = r[0]; x <= r[2]; x++) { var t = area.get(x, y); if (t === T.SAND || t === T.EXIT) set[x + ',' + y] = true; }
    });
    return (pathSets[area.id] = set);
  }
  /* what kind of ground a tile is, for the soft edges */
  function kindAt(area, x, y) {
    x = Math.max(0, Math.min(area.w - 1, x)); y = Math.max(0, Math.min(area.h - 1, y));
    var T = OD.MapT, t = area.get(x, y);
    if (t === T.GRASS) return 'g';
    if (t === T.FIELD) return 'f';
    if (pathSet(area)[x + ',' + y]) return 'p';
    if (t === T.WATER || t === T.SPRING || t === T.BRIDGE || t === T.DRY || t === T.BROKEN) return 'w';
    return 's';
  }
  AO.kindAt = kindAt;
  /* the share (0..1) of a kind around a world point: tile centres blended smoothly */
  function share(area, wx, wy, k) {
    var u = (wx - 8) / TS, v = (wy - 8) / TS, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    var a = kindAt(area, i, j) === k ? 1 : 0, b = kindAt(area, i + 1, j) === k ? 1 : 0, c = kindAt(area, i, j + 1) === k ? 1 : 0, d = kindAt(area, i + 1, j + 1) === k ? 1 : 0;
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  }

  /* ---------------- ground textures ---------------- */
  function sandTexture(ctx, tx, ty, R) {
    var X = tx * TS, Y = ty * TS, i, j;
    f(ctx, X, Y, TS, TS, R[1]);
    // soft light and shade patches that flow across the tiles
    for (j = 0; j < 8; j++) for (i = 0; i < 8; i++) {
      var wx = X + i * 2 + 1, wy = Y + j * 2 + 1, n = vn(wx, wy, 13, 701) * 0.75 + vn(wx, wy, 4, 702) * 0.25;
      if (n < 0.3) f(ctx, X + i * 2, Y + j * 2, 2, 2, mix(R[0], R[1], 0.62));
      else if (n > 0.7) f(ctx, X + i * 2, Y + j * 2, 2, 2, mix(R[1], R[2], 0.6));
    }
    // wind ripples: gentle waves in patches (light crest above, shade below)
    for (var r = 0; r < 3; r++) {
      var row = Math.floor((Y + r * 6) / 6), ry0 = row * 6 + 3;
      if (vn(X + 8, ry0, 34, 703) < 0.52 || ry0 < Y || ry0 > Y + 14) continue;
      for (var x = 0; x < 16; x++) {
        var wx2 = X + x, y = Math.round(ry0 + Math.sin(wx2 / 4.5 + row * 1.7) * 1.2);
        if (y < Y + 1 || y > Y + 14 || vn(wx2, ry0, 9, 704) < 0.42) continue;
        f(ctx, wx2, y - 1, 1, 0.5, R[3]); f(ctx, wx2, y, 1, 0.5, R[0]);
      }
    }
    // fine grains
    for (i = 0; i < 5; i++) q(ctx, X + Math.floor(hash(tx, ty, 710 + i) * 32) / 2, Y + Math.floor(hash(tx, ty, 720 + i) * 32) / 2, i % 2 ? R[0] : R[3]);
    // pebbles: small and outlined, light on top
    var h = hash(tx, ty, 730);
    if (h > 0.55) pebble(ctx, X + 2 + Math.floor(hash(tx, ty, 731) * 11), Y + 3 + Math.floor(hash(tx, ty, 732) * 10), h > 0.9 ? 3 : 2);
    if (h > 0.82) pebble(ctx, X + 3 + Math.floor(hash(tx, ty, 733) * 9), Y + 2 + Math.floor(hash(tx, ty, 734) * 11), 1);
  }
  function pebble(ctx, x, y, size) {
    var S = P.stone;
    if (size === 1) { p1(ctx, x, y, S[2]); q(ctx, x, y + 1, 'rgba(70,40,20,0.3)'); return; }
    var w = size === 3 ? 3 : 2;
    f(ctx, x, y + 1.5, w + 0.5, 0.5, 'rgba(70,40,20,0.3)');
    f(ctx, x, y, w, 1.5, S[1]); f(ctx, x, y, w - 0.5, 0.5, S[3]); f(ctx, x + w - 0.5, y + 0.5, 0.5, 1, S[0]);
  }
  AO.pebble = pebble;
  /* grass colour at a point: soft clumps (2-pixel cells), a few lighter blades; null = sand shows through */
  function grassAt(wx, wy, G) {
    var cx = wx - (wx % 2), cy = wy - (wy % 2), n = vn(cx, cy, 7, 741) * 0.7 + vn(cx, cy, 2.5, 742) * 0.3;
    if (n < 0.2) return null;
    if (n < 0.36) return G[0];
    if (n < 0.7) return G[1];
    return hash(wx, wy, 743) < 0.25 ? G[3] : G[2];
  }
  function grassTexture(ctx, X, Y, x0, y0, w, h, G) {
    for (var j = y0; j < y0 + h; j++) for (var i = x0; i < x0 + w; i++) { var c = grassAt(X + i, Y + j, G); if (c) f(ctx, X + i, Y + j, 1, 1, c); }
  }
  function mutedGrass() { var G = grassRamp(), R = sandRamp(areaMood()); return [mix(G[0], R[0], 0.15), mix(G[1], R[1], 0.22), mix(G[2], R[2], 0.25), mix(G[3], R[3], 0.25)]; }
  function earthCell(ctx, wx, wy, E) { var n = vn(wx, wy, 3, 751); f(ctx, wx, wy, 1, 1, n < 0.3 ? E[0] : (n < 0.7 ? E[1] : E[2])); }
  /* compacted earth: smooth, a few flat paving stones (outlined, lit on top) */
  function pathCell(ctx, wx, wy) {
    var n = vn(wx - (wx % 2), wy - (wy % 2), 6, 761), C = P.path;
    f(ctx, wx, wy, 1, 1, n < 0.3 ? mix(C[0], C[1], 0.5) : (n < 0.75 ? C[1] : C[2]));
  }
  function pavingStones(ctx, tx, ty) {
    var S = P.stone;
    for (var k = 0; k < 2; k++) {
      if (hash(tx, ty, 765 + k) > 0.55) continue;
      var x = tx * TS + 2 + Math.floor(hash(tx, ty, 767 + k) * 9), y = ty * TS + 2 + Math.floor(hash(tx, ty, 769 + k) * 10), w = 3 + Math.floor(hash(tx, ty, 771 + k) * 2);
      f(ctx, x, y + 2, w, 0.5, 'rgba(60,40,20,0.3)'); f(ctx, x, y, w, 2, S[2]); f(ctx, x, y, w, 0.5, S[3]); f(ctx, x + w - 0.5, y + 0.5, 0.5, 1.5, S[1]);
    }
  }
  /* every ground tile goes through here: its own texture, then soft edges from the neighbours */
  function groundTile(ctx, tx, ty, ownKind) {
    var area = OD.Map, X = tx * TS, Y = ty * TS, R = sandRamp(areaMood()), G = mutedGrass();
    var mixed = false, kinds = {};
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var k = kindAt(area, tx + dx, ty + dy); kinds[k] = true; if (k !== ownKind && k !== 'w') mixed = true; }
    AO.sandTexture(ctx, tx, ty, R);
    if (ownKind === 'g' && !mixed) { grassTexture(ctx, X, Y, 0, 0, 16, 16, G); return; }
    if (ownKind === 'p' && !mixed) { for (var j0 = 0; j0 < 16; j0++) for (var i0 = 0; i0 < 16; i0++) AO.pathCell(ctx, X + i0, Y + j0); AO.pavingStones(ctx, tx, ty); return; }
    if (!mixed && ownKind === 's') return;
    for (var j = 0; j < 16; j++) for (var i = 0; i < 16; i++) {
      var wx = X + i, wy = Y + j, n = vn(wx, wy, 4, 771) - 0.5;
      if (kinds.f && ownKind !== 'f') { var fv = share(area, wx + 0.5, wy + 0.5, 'f'); if (fv + n * 0.45 > 0.42) AO.earthCell(ctx, wx, wy, P.earth); }
      if (kinds.p) {
        // a clean edge: a smooth outline (only a little wobble) with a thin darker rim
        var pv = share(area, wx + 0.5, wy + 0.5, 'p') + (vn(wx, wy, 9, 772) - 0.5) * 0.16;
        if (pv > 0.5) AO.pathCell(ctx, wx, wy); else if (pv > 0.45) f(ctx, wx, wy, 1, 1, mix(P.path[0], R[0], 0.35));
      }
      if (kinds.g) {
        var gv = share(area, wx + 0.5, wy + 0.5, 'g') + n * 0.5;
        if (gv > 0.5) { var gc = grassAt(wx, wy, G); if (gc) f(ctx, wx, wy, 1, 1, gv < 0.56 ? G[0] : gc); }
      }
    }
    if (ownKind === 'p') AO.pavingStones(ctx, tx, ty);
  }
  AO.groundTile = groundTile;
  // v1.9.4 hooks: js/art-ground.js replaces these drawings (the sand, the earth at the field edges, paths, bushes, reeds)
  AO.sandTexture = sandTexture; AO.earthCell = earthCell; AO.pathCell = pathCell; AO.pavingStones = pavingStones;
  AO.sandRamp = sandRamp; AO.grassRamp = grassRamp; AO.areaMood = areaMood; AO.share = share; AO.grassAt = grassAt; AO.mutedGrass = mutedGrass;

  Art.sand = function (ctx, tx, ty) { groundTile(ctx, tx, ty, kindAt(OD.Map, tx, ty) === 'p' ? 'p' : 's'); };
  Art.villageGround = Art.sand;
  Art.grass = function (ctx, tx, ty) {
    var palm = OD.Map.get(tx, ty) === OD.MapT.PALM;      // a palm stands on sand with a few tufts at its foot
    groundTile(ctx, tx, ty, palm ? 's' : 'g');
    var X = tx * TS, Y = ty * TS;
    for (var i = 0; i < (palm ? 2 : 3); i++) Art.tuft(ctx, X + 2 + hash(tx, ty, 790 + i) * 12, Y + 4 + hash(tx, ty, 795 + i) * 10, 1);      // tufts sway in the wind
  };
  /* the field before it is worked: crusty earth with clods and fine cracks */
  Art.field = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, E = P.earth, i;
    f(ctx, X, Y, TS, TS, E[1]);
    for (var j = 0; j < 8; j++) for (i = 0; i < 8; i++) { var n = vn(X + i * 2, Y + j * 2, 6, 801); if (n > 0.62) f(ctx, X + i * 2, Y + j * 2, 2, 2, E[2]); else if (n < 0.3) f(ctx, X + i * 2, Y + j * 2, 2, 2, mix(E[0], E[1], 0.5)); }
    for (i = 0; i < 6; i++) { var cx = X + 1 + Math.floor(hash(tx, ty, 810 + i) * 14), cy = Y + 1 + Math.floor(hash(tx, ty, 820 + i) * 14); f(ctx, cx, cy, 1.5, 1, E[3]); f(ctx, cx, cy + 1, 1.5, 0.5, E[0]); }    // clods
    var k = hash(tx, ty, 830);
    if (k < 0.45) { var sx = X + 3 + Math.floor(k * 18), sy = Y + 4 + Math.floor(hash(tx, ty, 831) * 8); for (i = 0; i < 5; i++) q(ctx, sx + i * 0.5, sy + (i % 2) * 0.5 + (i > 2 ? 0.5 : 0), E[0]); }   // a fine crack
    var sid = season();
    if (sid === 'winter') for (i = 0; i < 3; i++) p1(ctx, X + 2 + Math.floor(hash(tx, ty, 840 + i) * 12), Y + 2 + Math.floor(hash(tx, ty, 844 + i) * 12), '#6f9e44');
  };

  /* ---------------- tilled soil: neat furrows; wet soil clearly darker ---------------- */
  Art.soil = function (ctx, tx, ty, wet) {
    var v = Math.floor(hash(tx, ty, 101) * 3), key = 'oSoil' + (wet ? 'w' : 'd') + v;
    var c = sprite(key, 16, 16, function (g) {
      var C = wet ? P.soilWet : P.soilDry, i;
      f(g, 0, 0, 16, 16, C[2]);
      for (i = 0; i < 4; i++) {                  // 4 rows: a crumbly ridge lit from the top-left, a dark furrow
        var y = i * 4;
        for (var x = 1; x < 15; x += 1) {
          var bump = hash(x + v * 7, i, 106) < 0.3 ? 0.5 : 0, end = x === 1 || x === 14;
          f(g, x, y + 0.5 + bump, 1, 2 - bump, end ? C[2] : C[3]);
          if (!bump && !end && hash(x, i + v * 5, 107) < 0.55) f(g, x, y + 0.5, 1, 0.5, C[4]);
          f(g, x, y + 2.5, 1, 1, C[1]); if (hash(x, i, 108 + v) < 0.7) f(g, x, y + 3, 1, 0.5, C[0]);
        }
      }
      for (i = 0; i < 10; i++) { var cx2 = 1.5 + Math.floor(hash(v, i, 103) * 26) / 2, cy2 = 0.5 + Math.floor(hash(i, v, 104) * 30) / 2; q(g, cx2, cy2, i % 2 ? C[4] : C[0]); }   // little clods
      if (wet) for (i = 0; i < 4; i++) f(g, 2 + Math.floor(hash(v, i, 105) * 20) / 2, 3 + i * 4, 1.5, 0.5, 'rgba(160,205,225,0.45)');    // glints of water
      f(g, 0, 0, 16, 0.5, 'rgba(255,230,190,0.16)'); f(g, 0, 15.5, 16, 0.5, 'rgba(30,15,8,0.4)'); f(g, 15.5, 0, 0.5, 16, 'rgba(30,15,8,0.3)'); f(g, 0, 0, 0.5, 16, 'rgba(30,15,8,0.2)');
    });
    put(ctx, c, tx * TS, ty * TS);
  };

  /* ---------------- water: depth, a light edge, ripples, sparkles, lilies ---------------- */
  function wetAt(x, y) {
    var M = OD.Map;
    if (!M || !M.inside(x, y)) return true;
    var t = M.get(x, y), T = OD.MapT;
    return t === T.WATER || t === T.BRIDGE || t === T.SPRING || t === T.DRY || t === T.BROKEN || t === T.EXIT;
  }
  AO.wetAt = wetAt;
  Art.water = function (ctx, tx, ty, time) {
    var X = tx * TS, Y = ty * TS, t = time || 0, W = P.water;
    var up = wetAt(tx, ty - 1), dn = wetAt(tx, ty + 1), lf = wetAt(tx - 1, ty), rt = wetAt(tx + 1, ty);
    f(ctx, X, Y, TS, TS, W[2]);
    // deep water in the middle, shallower towards the banks
    var l = lf ? 0 : 4, r = rt ? 16 : 12, tp = up ? 0 : 4, bt = dn ? 16 : 12;
    f(ctx, X + l, Y + tp, r - l, bt - tp, W[1]);
    var l2 = lf ? 0 : 6, r2 = rt ? 16 : 10, t2 = up ? 0 : 6, b2 = dn ? 16 : 10;
    if (r2 > l2 && b2 > t2) f(ctx, X + l2, Y + t2, r2 - l2, b2 - t2, mix(W[0], W[1], 0.4));
    // the banks: in 3/4 view the far (top) bank shows its earth face, the near banks a light edge
    if (!up) { f(ctx, X, Y, 16, 2, P.earth[1]); f(ctx, X, Y + 2, 16, 1, P.earth[0]); f(ctx, X, Y + 3, 16, 1, W[0]); f(ctx, X, Y + 4, 16, 0.5, W[3]); }
    if (!dn) { f(ctx, X, Y + 14, 16, 1, W[3]); f(ctx, X, Y + 13.5, 16, 0.5, W[4]); f(ctx, X, Y + 15, 16, 1, P.earth[2]); }
    if (!lf) { f(ctx, X, Y, 1.5, 16, P.earth[2]); f(ctx, X + 1.5, Y, 1, 16, W[4]); f(ctx, X + 2.5, Y, 1, 16, W[3]); }
    if (!rt) { f(ctx, X + 14.5, Y, 1.5, 16, P.earth[1]); f(ctx, X + 13.5, Y, 1, 16, W[3]); }
    // gentle ripples drifting with the flow
    for (var i = 0; i < 3; i++) {
      var ph = hash(tx, ty, 850 + i), len = 3 + Math.floor(ph * 3), sx = X + ((ph * 16 + t * (2 + i * 0.7)) % 16), sy = Y + 4 + i * 4 + Math.floor(ph * 2);
      var a = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.8 + ph * 9 + i));
      ctx.fillStyle = 'rgba(200,240,236,' + a.toFixed(2) + ')';
      var x0 = Math.max(X + l, Math.round(sx * 2) / 2), x1 = Math.min(X + r, x0 + len);
      if (x1 > x0 && sy > Y + tp && sy < Y + bt) { ctx.fillRect(x0, sy, x1 - x0, 0.5); ctx.fillRect(x0 + 0.5, sy - 0.5, Math.max(0, x1 - x0 - 1), 0.5); }
    }
    // sparkles
    var sp = Math.sin(t * 2.4 + tx * 1.9 + ty * 1.3);
    if (sp > 0.82) { var px = X + 4 + (tx * 5 % 8), py = Y + 5 + (ty * 3 % 6); f(ctx, px, py, 1, 1, W[5]); if (sp > 0.95) { q(ctx, px - 0.5, py + 0.25, W[4]); q(ctx, px + 1, py + 0.25, W[4]); } }
    // water lilies on a few quiet tiles
    var lh = hash(tx, ty, 860);
    if (lh < 0.16) lily(ctx, X + 4 + Math.floor(hash(tx, ty, 861) * 7), Y + 5 + Math.floor(hash(tx, ty, 862) * 5), lh < 0.06, t);
  };
  function lily(ctx, x, y, flower, t) {
    var bob = Math.sin(t * 1.2 + x) > 0.6 ? 0.5 : 0;
    y += bob;
    f(ctx, x - 0.5, y + 2, 4.5, 0.5, 'rgba(10,40,50,0.35)');
    f(ctx, x, y, 4, 2, P.palm[2]); f(ctx, x + 0.5, y - 0.5, 3, 0.5, P.palm[3]); f(ctx, x, y + 1.5, 4, 0.5, P.palm[1]);
    f(ctx, x + 2, y, 0.5, 1, P.palm[1]);                                       // the notch
    if (flower) { f(ctx, x + 0.5, y - 1, 1.5, 1, '#f4b8cc'); q(ctx, x + 1, y - 1.5, '#ffe2ec'); q(ctx, x + 1, y - 0.5, '#f6d860'); }
  }
  /* the mother spring: a stone-rimmed pool with deep water, a light edge, rings and lilies */
  Art.spring = function (ctx, sp, t, low) {
    var x = sp.x * TS, y = sp.y * TS, w = sp.w * TS, h = sp.h * TS, W = P.water, S = P.stone;
    // stone rim (a ring of shaded stones)
    f(ctx, x + 1, y + 1, w - 2, h - 1, S[1]); f(ctx, x, y + 3, w, h - 6, S[1]);
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * Math.PI * 2, rx = x + w / 2 + Math.cos(a) * (w / 2 - 3), ry = y + h / 2 + Math.sin(a) * (h / 2 - 3);
      f(ctx, Math.round(rx) - 3, Math.round(ry) - 2, 6, 4, S[0]); f(ctx, Math.round(rx) - 3, Math.round(ry) - 2, 5, 3, S[2]); f(ctx, Math.round(rx) - 2, Math.round(ry) - 2, 3, 1, S[3]);
    }
    // the water, deepest in the middle
    var ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 9;
    f(ctx, ix, iy, iw, ih, W[3]); f(ctx, ix + 1, iy + 1, iw - 2, ih - 2, W[2]);
    ctx.fillStyle = W[1]; ctx.beginPath(); ctx.ellipse(ix + iw / 2, iy + ih / 2 + 1, iw / 2 - 3, ih / 2 - 3, 0, 0, Math.PI * 2); ctx.fill();      // deeper towards the middle
    ctx.fillStyle = W[0]; ctx.beginPath(); ctx.ellipse(ix + iw / 2, iy + ih / 2 + 1.5, iw / 2 - 8, ih / 2 - 7, 0, 0, Math.PI * 2); ctx.fill();
    f(ctx, ix, iy, iw, 2, P.stone[0]); f(ctx, ix, iy + 2, iw, 0.5, W[4]);                       // the far rim's face, the light edge
    f(ctx, ix, iy + ih - 1, iw, 1, W[4]);
    if (low) f(ctx, ix, iy, iw, 6, 'rgba(201,166,108,0.5)');
    // the channel leaves on the right
    f(ctx, x + w - 6, y + TS + 3, 6, TS - 6, W[2]); f(ctx, x + w - 6, y + TS + 3, 6, 1, W[4]);
    // rings from the spring head
    var cx = x + w / 2, cy = y + h / 2 + 1;
    for (var k = 0; k < 3; k++) {
      var r = (t * 5 + k * 5) % 15, al = Math.max(0, 0.7 - r / 15);
      ctx.strokeStyle = 'rgba(226,246,236,' + al.toFixed(2) + ')'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    f(ctx, cx - 1, cy - 0.5, 2, 1, W[5]);
    lily(ctx, ix + 3, iy + ih - 6, true, t); lily(ctx, ix + iw - 9, iy + 5, false, t); lily(ctx, ix + iw - 6, iy + ih - 7, false, t);
    if (Math.sin(t * 2.1) > 0.8) f(ctx, ix + 7, iy + 6, 1, 1, W[5]);
    if (Math.sin(t * 1.7 + 2) > 0.85) f(ctx, ix + iw - 12, iy + ih - 5, 1, 1, W[5]);
  };

  /* ---------------- decorations on the ground (drawn once with it) ---------------- */
  function flower(ctx, x, y, c) {
    x = Math.round(x); y = Math.round(y);
    q(ctx, x + 0.5, y + 1, P.palm[2]); q(ctx, x + 0.5, y + 1.5, P.palm[1]);
    q(ctx, x, y + 0.5, c); q(ctx, x + 1, y + 0.5, c); q(ctx, x + 0.5, y, c); q(ctx, x + 0.5, y + 0.5, '#fff1a0');
  }
  /* a small round desert bush: outlined blobs, shade at the bottom-right, light at the top-left */
  function bush(ctx, x, y) {
    var G = grassRamp().map(function (c) { return mix(c, '#7a8040', 0.25); });
    shadow(ctx, x + 3.5, y + 3, 4.5, 1.3, 0.24);
    [[3, 1.5, 3.6, 2.6], [1.5, 2, 2, 1.6], [5.5, 2, 2, 1.6]].forEach(function (b) { ctx.fillStyle = P.outline; ctx.beginPath(); ctx.ellipse(x + b[0], y + b[1], b[2] + 0.6, b[3] + 0.6, 0, 0, Math.PI * 2); ctx.fill(); });
    [[3, 1.5, 3.6, 2.6, 1], [5.2, 2.4, 2, 1.5, 0], [2.4, 0.8, 1.8, 1.2, 2], [2, 0.4, 0.8, 0.5, 3]].forEach(function (b) { ctx.fillStyle = G[b[4]]; ctx.beginPath(); ctx.ellipse(x + b[0], y + b[1], b[2], b[3], 0, 0, Math.PI * 2); ctx.fill(); });
  }
  function reeds(ctx, x, y) {
    var C = ['#5d7a2e', '#7a9a3a', '#9cb84e'];
    f(ctx, x - 1, y + 0.5, 6, 0.5, 'rgba(50,40,20,0.3)');
    for (var i = 0; i < 5; i++) {
      var hgt = 5 + (i * 3) % 4, bx = x + i;
      f(ctx, bx, y - hgt, 0.5, hgt + 0.5, C[i % 3]);
      if (i % 2 === 0) { f(ctx, bx - 0.25, y - hgt - 1.5, 1, 2, '#7a4a26'); q(ctx, bx - 0.25, y - hgt - 1.5, '#a0683a'); }   // a cattail
    }
  }
  function mossyRock(ctx, x, y) {
    var S = P.stone, G = grassRamp();
    shadow(ctx, x + 3, y + 3, 4, 1.2, 0.25);
    f(ctx, x - 0.5, y - 0.5, 7, 4.5, P.outline);
    f(ctx, x, y, 6, 3.5, S[1]); f(ctx, x, y, 5, 1, S[2]); f(ctx, x + 0.5, y, 2, 0.5, S[3]); f(ctx, x + 4.5, y + 1, 1.5, 2.5, S[0]);
    f(ctx, x + 0.5, y - 0.5, 2.5, 1, G[1]); q(ctx, x + 1, y - 0.5, G[3]);
  }
  AO.bush = bush; AO.reeds = reeds; AO.mossyRock = mossyRock; AO.flower = flower;
  Art.decorate = function (ctx, area) {
    var T = OD.MapT, flowers = [], cols = ['#f2e15c', '#e86f6f', '#f7f3ea', '#c08be0', '#f2a24a'], sid = season();
    var fl = { spring: [0.6, 0.26], winter: [0.35, 0.19], autumn: [0.12, 0.165], summer: [0, 0] }[sid] || [0.4, 0.2];
    for (var ty = 1; ty < area.h - 1; ty++) for (var tx = 1; tx < area.w - 1; tx++) {
      var t = area.get(tx, ty);
      if (t !== T.SAND && t !== T.GRASS) continue;
      var h = hash(tx, ty, 190), X = tx * TS, Y = ty * TS, village = area.id === 'village', path = kindAt(area, tx, ty) === 'p';
      if (path) continue;
      var nearWater = wetAt(tx, ty - 1) || wetAt(tx, ty + 1) || wetAt(tx - 1, ty) || wetAt(tx + 1, ty);
      if (nearWater && hash(tx, ty, 900) < 0.45) {        // reeds along the falaj and the pool
        var dir = wetAt(tx, ty - 1) ? 0 : (wetAt(tx, ty + 1) ? 2 : (wetAt(tx - 1, ty) ? 3 : 1));
        var rx = dir === 3 ? X + 1 : (dir === 1 ? X + 10 : X + 3 + Math.floor(hash(tx, ty, 901) * 8)), ry = dir === 0 ? Y + 9 : (dir === 2 ? Y + 15 : Y + 10 + Math.floor(hash(tx, ty, 902) * 4));
        AO.reeds(ctx, rx, ry);
        continue;
      }
      if (village && h > 0.08) continue;
      if (t === T.GRASS || h < 0.07) { if (hash(tx, ty, 191) < 0.5) Art.tuft(ctx, X + 3 + hash(tx, ty, 192) * 10, Y + 5 + hash(tx, ty, 193) * 8, 1.1); }
      else if (h < 0.1) AO.bush(ctx, Math.round(X + 4 + hash(tx, ty, 194) * 6), Math.round(Y + 6 + hash(tx, ty, 195) * 5));
      else if (h < 0.125) AO.mossyRock(ctx, Math.round(X + 4 + hash(tx, ty, 196) * 6), Math.round(Y + 6 + hash(tx, ty, 197) * 6));
      if ((t === T.GRASS && h < fl[0]) || (h > 0.15 && h < fl[1] && !village)) {
        var n = 2 + Math.floor(hash(tx, ty, 200) * (sid === 'spring' ? 5 : 3)), c = cols[Math.floor(hash(tx, ty, 201) * cols.length)];
        for (var i = 0; i < n; i++) flower(ctx, X + 2 + hash(tx, ty, 202 + i) * 11, Y + 3 + hash(tx, ty, 206 + i) * 10, c);
        flowers.push({ x: X + 8, y: Y + 8 });
      }
      if (sid === 'autumn' && hash(tx, ty, 230) < 0.22) for (var lf = 0; lf < 3; lf++) {
        var lx = Math.round(X + 2 + hash(tx, ty, 231 + lf) * 12), ly = Math.round(Y + 3 + hash(tx, ty, 235 + lf) * 11), lc = ['#c8782a', '#a8582a', '#d8a040'][lf % 3];
        f(ctx, lx, ly, 1, 0.5, lc); q(ctx, lx + 0.5, ly + 0.5, lc);
      }
    }
    area.flowers = flowers;
  };

  /* ---------------- fences, rocks, dunes, walls ---------------- */
  /* palm-trunk fence: round trunk posts with a cut top, split-trunk rails and frond infill */
  Art.fence = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, Tr = P.trunk, i;
    groundTile(ctx, tx, ty, 's');
    f(ctx, X, Y + 13.5, 16, 2, 'rgba(70,40,20,0.28)');
    for (i = 0; i < 16; i++) {                       // the frond infill (barasti), behind
      var top = Y + 3 + Math.floor(hash(tx * 16 + i, ty, 180) * 2), c = ['#c9a15a', '#b38a48', '#d6b46e'][(i + tx) % 3];
      f(ctx, X + i, top, 1, Y + 13 - top, c); q(ctx, X + i, top, '#ead098');
    }
    f(ctx, X, Y + 5, 16, 1.5, Tr[1]); f(ctx, X, Y + 5, 16, 0.5, Tr[3]); f(ctx, X, Y + 10, 16, 1.5, Tr[1]); f(ctx, X, Y + 10, 16, 0.5, Tr[3]);   // rails
    [2, 10].forEach(function (px0) {                 // two trunk posts per tile
      var x = X + px0;
      f(ctx, x - 0.5, Y + 0.5, 4, 14, P.outline);
      f(ctx, x, Y + 1, 3, 13, Tr[2]); f(ctx, x, Y + 1, 1, 13, Tr[3]); f(ctx, x + 2.5, Y + 1, 0.5, 13, Tr[0]);
      for (var k = 0; k < 4; k++) { q(ctx, x + 1, Y + 3 + k * 3, Tr[0]); q(ctx, x + 1.5, Y + 3.5 + k * 3, Tr[1]); }  // the diamond bark pattern
      f(ctx, x, Y + 0.5, 3, 1, '#d8b07a'); q(ctx, x + 1, Y + 0.5, Tr[2]);             // cut top
    });
  };
  /* a boulder: outlined, four shades, moss on some */
  Art.rock = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, S = P.stone, G = grassRamp();
    groundTile(ctx, tx, ty, 's');
    shadow(ctx, X + 9, Y + 13.5, 7.5, 2.2, 0.28);
    f(ctx, X + 1.5, Y + 4.5, 13, 9, P.outline); f(ctx, X + 3, Y + 3, 9, 2, P.outline);
    f(ctx, X + 2, Y + 5, 12, 8, S[1]); f(ctx, X + 3.5, Y + 3.5, 8, 2, S[2]); f(ctx, X + 3, Y + 5, 7, 2, S[2]);
    f(ctx, X + 4, Y + 3.5, 4, 1, S[3]); f(ctx, X + 2.5, Y + 6, 1, 3, S[3]);
    f(ctx, X + 10.5, Y + 6, 3.5, 7, S[0]); f(ctx, X + 2, Y + 11.5, 12, 1.5, S[0]);
    f(ctx, X + 7, Y + 7.5, 0.5, 2.5, S[0]); f(ctx, X + 7.5, Y + 9.5, 2, 0.5, S[0]);
    if (hash(tx, ty, 910) < 0.6) { f(ctx, X + 4, Y + 3, 4, 1.5, G[1]); f(ctx, X + 4.5, Y + 3, 2, 0.5, G[3]); q(ctx, X + 8, Y + 4, G[1]); }
  };
  Art.dune = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, R = sandRamp(areaMood());
    AO.sandTexture(ctx, tx, ty, R);
    var o = Math.floor(hash(tx, ty, 920) * 4) - 2;
    ctx.fillStyle = R[2]; ctx.beginPath(); ctx.ellipse(X + 8 + o, Y + 10, 9, 5.5, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = R[3]; ctx.beginPath(); ctx.ellipse(X + 6 + o, Y + 9, 5, 3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = mix(R[0], R[1], 0.4); ctx.beginPath(); ctx.ellipse(X + 11 + o, Y + 10.5, 6, 3.5, 0, -0.1, Math.PI * 0.55); ctx.fill();
    f(ctx, X + 3 + o, Y + 5, 7, 0.5, '#fbf0d6');
  };
  /* mud-brick wall: terracotta bricks with a cap, shaded below */
  Art.wall = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, C = P.terracotta, r, b;
    f(ctx, X, Y, TS, TS, C[1]);
    for (r = 0; r < 4; r++) {
      var off = (r + tx) % 2 ? 0 : -3;
      for (b = 0; b < 4; b++) {
        var bx = X + off + b * 6, by = Y + 2 + r * 3.5, x0 = Math.max(X, bx), x1 = Math.min(X + 16, bx + 5.5);
        if (x1 <= x0) continue;
        var tone = [C[2], mix(C[2], C[3], 0.4), mix(C[1], C[2], 0.6)][Math.floor(hash(tx * 4 + b, ty * 4 + r, 170) * 3)];
        f(ctx, x0, by, x1 - x0, 3, tone); f(ctx, x0, by, x1 - x0, 0.5, C[3]); f(ctx, x0, by + 2.5, x1 - x0, 0.5, C[1]);
      }
    }
    f(ctx, X, Y, TS, 2, C[3]); f(ctx, X, Y, TS, 0.5, C[4]); f(ctx, X, Y + 2, TS, 0.5, C[0]);
    f(ctx, X, Y + 15, TS, 1, C[0]);
  };

  /* ---------------- trees ---------------- */
  /* date palm: textured trunk with leaf scars, layered fronds in 4 shades, date clusters in season */
  function frond(g, cx, cy, a, len, droop, C, layer) {
    var nx = -Math.sin(a), ny = Math.cos(a) * 0.6;
    for (var i = 1; i <= 24; i++) {
      var k = i / 24, x = cx + Math.cos(a) * len * k, y = cy + Math.sin(a) * len * k * 0.6 + droop * k * k * len;
      var lw = (k < 0.15 ? 0.6 : (k > 0.85 ? 1.2 : 2.6)) * (layer ? 1 : 0.9);
      if (i % 2 === 0) for (var j = 1; j <= 5; j++) {
        var d = lw * j / 5, dl = j * 0.28;
        q(g, Math.round((x + nx * d) * 2) / 2, Math.round((y + ny * d + dl) * 2) / 2, j >= 4 ? C[0] : C[1]);
        q(g, Math.round((x - nx * d) * 2) / 2, Math.round((y - ny * d + dl) * 2) / 2, j >= 4 ? C[1] : C[2]);
      }
      q(g, Math.round(x * 2) / 2, Math.round(y * 2) / 2, C[0]); q(g, Math.round(x * 2) / 2, Math.round((y - 0.5) * 2) / 2, C[3]);
    }
  }
  Art.palm = function (ctx, cx, by, trunkH, s, fruit) {
    s = s || 1; trunkH = trunkH || 22;
    var wl = wind(), t = now(), frame = ((Math.floor(t * (2.2 + wl * 2.4) + cx * 0.37 + by * 0.11) % 8) + 8) % 8;
    var sway = Math.sin(frame / 8 * Math.PI * 2) * (0.035 + wl * 0.05) + (wl === 2 ? 0.05 : 0);
    var W = 42 * s + 4, H = trunkH + 17 * s + 6, key = 'oPalm' + trunkH + '_' + s + '_' + (fruit || 0) + '_' + frame + '_w' + wl + season();
    var c = sprite(key, W, H, function (g) {
      var bx = W / 2, top = H - trunkH - 1, lean = 1.5 * s, Tr = P.trunk, y;
      for (y = 0; y < trunkH; y++) {        // the trunk: outlined, rounded with light on the left, leaf scars
        var k = y / trunkH, x = Math.round((bx + lean * k * k - 1.5 * s) * 2) / 2, w = Math.round((3 * s + (1 - k) * 0.8) * 2) / 2, yy = H - 2 - y;
        f(g, x - 0.5, yy, w + 1, 1, P.outline);
        f(g, x, yy, w, 1, Tr[2]); f(g, x, yy, 0.5, 1, Tr[3]); f(g, x + w - 1, yy, 1, 1, Tr[1]);
        if (y % 2 === 0) { q(g, x + 0.5 + (y % 4 ? 0.5 : 0), yy, Tr[0]); q(g, x + w - 1.5 - (y % 4 ? 0.5 : 0), yy, Tr[3]); }
      }
      f(g, bx - 2.5 * s, H - 2, 5 * s, 1, Tr[0]);
      var ccx = Math.round((bx + lean) * 2) / 2, angles = [-2.95, -2.5, -2.1, -1.75, -1.4, -1.05, -0.7, -0.3, 0.12, 3.3, -1.57, -2.3, -0.85];
      var grey = season() === 'summer' ? 0.12 : 0, C0 = [mix(P.palm[0], '#8a8040', grey), mix(P.palm[1], '#8a8040', grey), mix(P.palm[2], '#a09048', grey), mix(P.palm[3], '#c0b060', grey)];
      var C1 = [C0[1], C0[2], C0[3], mix(P.palm[4], '#d0c070', grey)];
      for (var layer = 0; layer < 2; layer++) {
        angles.forEach(function (a0, i) {
          if ((i % 2) !== layer) return;
          var a = a0 + sway * (0.6 + 0.4 * Math.sin(i)), len = (11 + (i % 3) * 1.5) * s, droop = 0.5 + Math.abs(Math.cos(a)) * 0.4;
          frond(g, ccx, top, a, len, droop, layer ? C1 : C0, layer);
        });
        if (layer === 0 && fruit === 'flower') {
          [[-2, 1], [2, 1.5], [0, 2]].forEach(function (d) { var x2 = Math.round(ccx + d[0] * s), y2 = Math.round(top + d[1] * s); f(g, x2 - 0.5, y2, 1.5, 2.5, '#efe2b0'); q(g, x2, y2 + 2.5, '#d8c890'); });
        } else if (layer === 0 && fruit) {
          [[-3, 1.5], [2.5, 2], [0, 2.5]].forEach(function (d, n) {          // date clusters: amber and russet bunches
            var x3 = Math.round(ccx + d[0] * s), y3 = Math.round(top + d[1] * s);
            f(g, x3 - 1.5, y3 - 0.5, 4, 4.5, P.outline);
            f(g, x3 - 1, y3, 3, 3.5, n === 1 ? '#a4481e' : '#c46a26'); f(g, x3 - 1, y3, 1, 1, '#f0b050'); q(g, x3 + 1, y3 + 1.5, '#f0b050'); q(g, x3, y3 + 3, '#7a3010');
          });
        }
      }
      f(g, ccx - 1.5, top - 1, 3, 2, Tr[1]); q(g, ccx - 1, top - 1, Tr[3]);
    });
    shadow(ctx, cx + 1, by - 0.5, 4 * s, 1.5 * s, 0.26);
    ctx.fillStyle = 'rgba(70,40,20,0.12)'; ctx.beginPath(); ctx.ellipse(cx + 6 * s, by - 1, 10 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
    put(ctx, c, cx - W / 2, by - H);
  };
  /* the ghaf (Oasis Path) and the sidr (Falaj valley): a full canopy in layers, outlined, with highlights */
  Art.ghaf = function (ctx, tx, ty) {
    var sidr = OD.Map && OD.Map.id === 'falaj', wl = wind();
    var cx = tx * TS + 8, by = ty * TS + 15, frame = Math.floor(now() * (1 + wl * 1.6) + tx) % 2;
    var c = sprite('oTree' + (sidr ? 'S' : 'G') + frame + season(), 56, 46, function (g) {
      var Tr = P.trunk, G = sidr ? ['#2c5426', '#3f6e2e', '#5a8c3c', '#7eac52'] : grassRamp().map(function (x, i) { return mix(x, ['#2e5a26', '#46762e', '#64963c', '#8cbc58'][i], 0.55); });
      // trunk and branches (outlined)
      f(g, 24.5, 25.5, 5, 18, P.outline); f(g, 25, 26, 4, 17, Tr[2]); f(g, 25, 26, 1, 17, Tr[3]); f(g, 28, 27, 1, 16, Tr[0]);
      f(g, 21, 29, 5, 2, Tr[1]); f(g, 29, 30, 6, 2, Tr[1]); f(g, 20.5, 27, 2, 3, Tr[1]); f(g, 33.5, 28, 2, 3, Tr[1]);
      f(g, 23, 42.5, 8, 1.5, Tr[0]);
      // the canopy: an outline, then shade, base and light blobs from the bottom-right to the top-left
      var blobs = sidr ? 40 : 52, rx = sidr ? 19 : 24, ry = sidr ? 13 : 12, cyy = sidr ? 16 : 17;
      [[P.outline, 1.2], [G[0], 0.8], [G[1], 0.2], [G[2], -0.5], [G[3], -1.1]].forEach(function (L, li) {
        for (var i = 0; i < blobs; i++) {
          var a = hash(i, 3, 300 + li * 0) * Math.PI * 2, r = Math.sqrt(hash(i, 4, 301)), x = 28 + Math.cos(a) * r * rx, y = cyy + Math.sin(a) * r * ry + (frame && i % 3 === 0 ? 0.5 : 0);
          var side = (x - 28) / rx + (y - cyy) / ry;                     // > 0 bottom-right (shade), < 0 top-left (light)
          if (li === 1 && side < -0.2) continue; if (li === 2 && side > 0.9) continue; if (li === 3 && side > 0.1) continue; if (li === 4 && side > -0.6) continue;
          var sz = li === 0 ? 3 : 2.5, ox = li === 0 ? 0 : -L[1] * 0.4, oy = li === 0 ? 0 : -L[1] * 0.6;
          g.fillStyle = L[0]; g.beginPath(); g.ellipse(Math.round((x + ox) * 2) / 2, Math.round((y + oy) * 2) / 2, sz + (li === 0 ? 0.8 : 0), sz * 0.75 + (li === 0 ? 0.6 : 0), 0, 0, Math.PI * 2); g.fill();
        }
      });
      if (sidr) for (var j = 0; j < 12; j++) { var fx = Math.round(14 + hash(j, 7, 304) * 28), fy = Math.round(8 + hash(j, 8, 305) * 16); f(g, fx, fy, 1, 1, '#d89a3a'); q(g, fx, fy, '#f6d07a'); }    // nabq fruit
      else for (var k = 0; k < 10; k++) q(g, Math.round(10 + hash(k, 5, 302) * 36), Math.round(7 + hash(k, 6, 303) * 14), '#e6f0a8');                                     // light on the leaves
    });
    shadow(ctx, cx + 4, by - 1, sidr ? 18 : 22, 6, 0.24);
    put(ctx, c, cx - 28, by - 46);
  };

  /* ---------------- buildings (same footprints) ---------------- */
  function brickWall(g, x, y, w, h, C, seed) {
    f(g, x, y, w, h, C[1]);
    for (var r = 0; r < h / 3.5; r++) for (var b = -1; b < w / 6 + 1; b++) {
      var bx = x + b * 6 - (r % 2) * 3, by = y + 0.5 + r * 3.5, x0 = Math.max(x, bx), x1 = Math.min(x + w, bx + 5.5);
      if (x1 <= x0 || by + 3 > y + h) continue;
      f(g, x0, by, x1 - x0, 3, [C[2], mix(C[2], C[3], 0.35), mix(C[1], C[2], 0.6)][Math.floor(hash(b + seed, r, 310) * 3)]); f(g, x0, by, x1 - x0, 0.5, C[3]);
    }
  }
  function woodDoor(g, x, y, w, h, arch) {
    var Wd = P.wood;
    f(g, x - 1, y - 1, w + 2, h + 1, P.outline);
    f(g, x, y, w, h, Wd[2]);
    for (var p = 1; p < w; p += 2.5) f(g, x + p, y, 0.5, h, Wd[1]);
    f(g, x, y + h * 0.33, w, 0.5, Wd[0]); f(g, x, y + h * 0.7, w, 0.5, Wd[0]); f(g, x, y, 0.5, h, Wd[3]);
    for (var s = 0; s < 3; s++) { q(g, x + 1, y + 2 + s * (h / 3), P.brass[3]); q(g, x + w - 1.5, y + 2 + s * (h / 3), P.brass[3]); }
    q(g, x + w - 2, y + h / 2, P.brass[2]);
    if (arch) { g.fillStyle = Wd[2]; g.beginPath(); g.arc(x + w / 2, y, w / 2, Math.PI, 0); g.fill(); g.strokeStyle = P.outline; g.lineWidth = 0.5; g.beginPath(); g.arc(x + w / 2, y, w / 2 + 0.5, Math.PI, 0); g.stroke(); }
  }
  function smallWindow(g, x, y) {
    f(g, x - 0.5, y - 0.5, 5, 5, P.outline); f(g, x, y, 4, 4, '#241810'); f(g, x + 0.5, y + 0.5, 1.5, 1.5, '#3a2a1e');
    f(g, x - 2, y, 1.5, 4, P.teal[1]); f(g, x + 4.5, y, 1.5, 4, P.teal[1]); f(g, x - 2, y, 0.5, 4, P.teal[2]);
    f(g, x - 1, y - 1.5, 6, 1, P.terracotta[3]);
  }
  /* the barjeel: a square wind tower with vertical vents */
  function barjeel(g, x, y, w, h) {
    var C = P.terracotta;
    f(g, x - 0.5, y - 0.5, w + 1, h + 1, P.outline);
    brickWall(g, x, y, w, h, C, 7);
    f(g, x + w - 2, y, 2, h, 'rgba(70,35,15,0.25)');
    for (var v = 0; v < 3; v++) { var vx = x + 2 + v * ((w - 4) / 3); f(g, vx, y + 3, 1.5, h * 0.45, '#2e1a10'); f(g, vx, y + 3, 0.5, h * 0.45, C[0]); }
    f(g, x - 1, y - 1.5, w + 2, 2, C[3]); f(g, x - 1, y - 1.5, w + 2, 0.5, C[4]); f(g, x - 1, y + 0.5, w + 2, 0.5, C[0]);
    for (var k = 0; k < 3; k++) f(g, x + k * (w / 3) + 0.5, y - 3, w / 3 - 1.5, 1.5, C[3]);
  }
  function sack(g, x, y, c) {
    f(g, x - 0.5, y - 0.5, 5, 6, P.outline); f(g, x, y, 4, 5, c || '#cdb48a'); f(g, x, y, 1, 5, '#e2cfa6'); f(g, x + 3, y + 1, 1, 4, '#a8915e');
    f(g, x + 1, y - 1, 2, 1, '#a8915e'); q(g, x + 1.5, y - 1.5, '#7a6440');
  }
  function crate(g, x, y) {
    var Wd = P.wood;
    f(g, x - 0.5, y - 0.5, 7, 6, P.outline); f(g, x, y, 6, 5, Wd[2]); f(g, x, y, 6, 0.5, Wd[3]); f(g, x, y + 2.5, 6, 0.5, Wd[1]);
    f(g, x + 2.5, y, 0.5, 5, Wd[1]); f(g, x + 5.5, y, 0.5, 5, Wd[0]);
  }
  function basket(g, x, y, fruit) {
    f(g, x - 0.5, y - 0.5, 7, 4.5, P.outline); f(g, x, y, 6, 3.5, '#c4924e'); for (var w = 0; w < 6; w += 1.5) f(g, x + w, y + 0.5, 0.5, 3, '#9a6a34'); f(g, x, y, 6, 0.5, '#e0b878');
    if (fruit) for (var k = 0; k < 4; k++) { f(g, x + 0.5 + k * 1.3, y - 1, 1.5, 1.5, fruit); q(g, x + 0.5 + k * 1.3, y - 1, '#fff2c0'); }
  }
  function pot(g, x, y, s) {
    var C = P.terracotta; s = s || 1;
    f(g, x - 0.5, y - 0.5, 4 * s + 1, 5 * s + 1, P.outline);
    f(g, x, y + 0.5, 4 * s, 4.5 * s, C[1]); f(g, x + 0.5, y, 3 * s - 1, 0.5, C[0]); f(g, x, y + 1, 1, 3 * s, C[3]); f(g, x + 4 * s - 1, y + 1, 1, 3 * s, C[0]);
    f(g, x, y + 2 * s, 4 * s, 0.5, P.cream[1]);
  }
  function lantern(g, x, y) { f(g, x - 0.5, y - 0.5, 3, 4, P.outline); f(g, x, y, 2, 3, P.brass[2]); f(g, x + 0.5, y + 0.5, 1, 1.5, '#fff2a0'); f(g, x + 0.5, y - 1.5, 1, 1, P.outline); }
  function dallah(g, x, y) {
    var B = P.brass;
    f(g, x - 0.5, y - 4.5, 4, 6, P.outline); f(g, x, y - 2, 3, 3, B[1]); f(g, x, y - 2, 1, 3, B[3]); f(g, x + 0.5, y - 4, 2, 2, B[2]); f(g, x + 1, y - 5, 1, 1, B[3]);
    f(g, x + 3, y - 3, 1.5, 0.5, B[1]); f(g, x + 4, y - 4, 0.5, 1, B[1]);
  }
  AO.props = { sack: sack, crate: crate, basket: basket, pot: pot, lantern: lantern, dallah: dallah, bush: bush, reeds: reeds, mossyRock: mossyRock, lily: lily };

  /* the farmhouse (storehouse, 2 x 2): mud brick, a barjeel wind tower, wooden door, small window */
  Art.storehouse = function (ctx, X, Y) {
    // v1.9.5 "True Scale": the walls are 40 px tall and the door 16 x 32 px, so the farmer fits through it exactly
    var c = sprite('oFarmhouse', 38, 60, function (g) {
      var ox = 3, oy = 26, C = P.terracotta, top = oy - 8;
      barjeel(g, ox + 2, top - 15, 10, 16);                                 // the wind tower at the back left
      f(g, ox - 0.5, top + 1.5, 33, 39, P.outline);
      brickWall(g, ox, top + 2, 32, 38, C, 3);
      f(g, ox + 28, top + 2, 4, 38, 'rgba(70,35,15,0.22)');                 // the shaded right side
      f(g, ox - 1, top, 34, 3, C[3]); f(g, ox - 1, top, 34, 0.5, C[4]); f(g, ox - 1, top + 3, 34, 0.5, C[0]);   // the roof edge
      for (var k = 0; k < 5; k++) { f(g, ox + 14 + k * 4, top - 2.5, 2.5, 2.5, C[3]); f(g, ox + 14 + k * 4, top - 2.5, 2.5, 0.5, C[4]); }       // crenels
      for (var b = 0; b < 4; b++) f(g, ox + 3 + b * 8, top + 5, 1.5, 1, P.wood[1]);                        // beam ends
      woodDoor(g, ox + 8, oy + 8, 16, 24, true);                            // 16 wide, 24 + an 8 px arch = 32 tall
      AO.doors.storehouse = { x: 8, y: 0, w: 16, h: 32 };
      smallWindow(g, ox + 26, oy + 1);
      sack(g, ox + 0.5, oy + 27); crate(g, ox + 25, oy + 27);
      f(g, ox, oy + 31, 32, 1, 'rgba(50,25,10,0.35)');
    });
    shadow(ctx, X + 17, Y + 31.5, 17, 3, 0.24);
    put(ctx, c, X - 3, Y - 26);
  };
  /* the camel shade (3 x 2): a barasti hut of palm-frond walls and roof on palm-trunk posts */
  Art.shelter = function (ctx, X, Y) {
    var c = sprite('oBarasti', 52, 44, function (g) {
      var ox = 2, oy = 10, Tr = P.trunk, i;
      // the back wall of woven fronds
      f(g, ox, oy + 6, 48, 20, '#b38a48');
      for (i = 0; i < 48; i += 2) { f(g, ox + i, oy + 6, 1, 20, ['#c9a15a', '#a8803e'][(i / 2) % 2]); }
      for (i = 0; i < 4; i++) f(g, ox, oy + 9 + i * 5, 48, 0.5, '#7a5a2a');
      f(g, ox, oy + 6, 48, 26, 'rgba(60,35,10,0.18)');
      // hay and a water jar inside
      f(g, ox + 3, oy + 25, 13, 6, '#d8b860'); for (var h = 0; h < 12; h++) q(g, ox + 3.5 + h * 1.05, oy + 24.5 + (h % 3) * 0.5, '#f0d880'); f(g, ox + 3, oy + 30.5, 13, 0.5, '#a88838');
      pot(g, ox + 40, oy + 25, 1);
      // palm-trunk posts
      [1, 23, 45].forEach(function (px0) { f(g, ox + px0 - 0.5, oy + 1.5, 3, 31, P.outline); f(g, ox + px0, oy + 2, 2, 30, Tr[2]); f(g, ox + px0, oy + 2, 0.5, 30, Tr[3]); for (var k = 0; k < 8; k++) q(g, ox + px0 + 1, oy + 4 + k * 3.5, Tr[0]); });
      // the frond roof: layered, lit on top, with drooping frond ends
      f(g, ox - 3, oy - 3, 54, 10, P.outline);
      for (i = 0; i < 54; i++) { var x = ox - 3 + i, top = oy - 2 - (i % 3) * 0.5, col = ['#d8b56e', '#b88f4a', '#cfa75e', '#a98242'][i % 4]; f(g, x, top, 1, 9, col); q(g, x, top, '#f0d898'); }
      f(g, ox - 3, oy + 1.5, 54, 1, '#8a6232'); f(g, ox - 3, oy + 5.5, 54, 1, '#6e4a22');
      for (var j = 0; j < 27; j++) { var dx = ox - 3 + j * 2; f(g, dx, oy + 6.5, 0.5, 1.5 + (j % 3) * 0.5, '#a98242'); }
    });
    shadow(ctx, X + 26, Y + 32, 26, 3, 0.2);
    put(ctx, c, X - 2, Y - 10);
  };
  /* Uncle Saeed's house (3 x 2): mud brick, a tall barjeel, an arched door, windows, a little chimney */
  Art.house = function (ctx, X, Y) {
    // v1.9.5 "True Scale": the walls are 40 px tall and the door 16 x 32 px, so the farmer fits through it exactly
    var c = sprite('oHouse', 54, 62, function (g) {
      var ox = 3, oy = 28, C = P.terracotta, top = oy - 8;
      barjeel(g, ox + 31, top - 18, 12, 18);
      f(g, ox - 0.5, top + 1.5, 49, 39, P.outline);
      brickWall(g, ox, top + 2, 48, 38, C, 11);
      f(g, ox + 44, top + 2, 4, 38, 'rgba(70,35,15,0.22)');
      f(g, ox - 1, top, 50, 3, C[3]); f(g, ox - 1, top, 50, 0.5, C[4]); f(g, ox - 1, top + 3, 50, 0.5, C[0]);
      for (var k = 0; k < 4; k++) { f(g, ox + 1 + k * 7, top - 2.5, 3.5, 2.5, C[3]); f(g, ox + 1 + k * 7, top - 2.5, 3.5, 0.5, C[4]); }
      f(g, ox + 37, top - 7, 4, 7, C[1]); f(g, ox + 36.5, top - 8, 5, 1.5, C[0]); f(g, ox + 37.5, top - 8, 3, 0.5, '#241810');   // the chimney
      for (var b = 0; b < 6; b++) f(g, ox + 3 + b * 8, top + 5, 1.5, 1, P.wood[1]);
      woodDoor(g, ox + 16, oy + 8, 16, 24, true);                           // 16 wide, 24 + an 8 px arch = 32 tall
      AO.doors.house = { x: 16, y: 0, w: 16, h: 32 };
      f(g, ox + 14.5, oy - 1.5, 19, 0.5, C[4]);
      smallWindow(g, ox + 6, oy + 6); smallWindow(g, ox + 38, oy + 6);
      pot(g, ox + 35, oy + 27, 1); pot(g, ox + 40, oy + 28, 0.8); lantern(g, ox + 12, oy + 10);
      f(g, ox, oy + 31, 48, 1, 'rgba(50,25,10,0.35)');
    });
    shadow(ctx, X + 26, Y + 31.5, 26, 3, 0.2);
    put(ctx, c, X - 3, Y - 28);
  };
  AO.doors = AO.doors || {};                                                  // v1.9.5: the doors (in tiles of the building's front), for the self-test
  Art.chimneyAt = function (o) { return { x: o.x * TS + 39, y: o.y * TS - 19 }; };
  /* the stone well: round coursed stones, a palm-wood frame, rope and bucket */
  Art.well = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS;
    var c = sprite('oWell', 18, 26, function (g) {
      var S = P.stone, by = 25, Tr = P.trunk;
      f(g, 1.5, by - 10.5, 15, 10, P.outline);
      f(g, 2, by - 9, 14, 8, S[1]);
      for (var r = 0; r < 3; r++) for (var b = 0; b < 4; b++) { var sx = 2.5 + b * 3.5 + (r % 2) * 1.5; if (sx > 14) continue; f(g, sx, by - 7.5 + r * 2.4, 3, 2, [S[2], S[1], S[3]][(b + r) % 3]); f(g, sx, by - 7.5 + r * 2.4, 3, 0.5, S[3]); f(g, sx + 2.5, by - 7 + r * 2.4, 0.5, 1.5, S[0]); }
      f(g, 1.5, by - 10.5, 15, 2.5, S[2]); f(g, 1.5, by - 10.5, 15, 0.5, S[3]);
      g.fillStyle = '#123040'; g.beginPath(); g.ellipse(9, by - 9.5, 5.5, 1.3, 0, 0, 7); g.fill();
      q(g, 7, by - 10, P.water[4]); q(g, 10, by - 9.5, P.water[3]);
      f(g, 14.5, by - 9, 1.5, 8, 'rgba(40,30,20,0.35)');
      f(g, 1.5, 1.5, 2.5, by - 11, P.outline); f(g, 14, 1.5, 2.5, by - 11, P.outline);
      f(g, 2, 2, 1.5, by - 11, Tr[2]); f(g, 14.5, 2, 1.5, by - 11, Tr[1]); f(g, 0.5, 1, 17, 2, P.outline); f(g, 1, 1.5, 16, 1, Tr[2]); f(g, 1, 1.5, 16, 0.5, Tr[3]);
      f(g, 8.75, 3, 0.5, 8.5, '#d8c49a');
      f(g, 7, 11.5, 4, 3, P.outline); f(g, 7.5, 12, 3, 2, P.wood[2]); f(g, 7.5, 12, 3, 0.5, P.wood[3]);
    });
    shadow(ctx, X + 9, Y + 15, 8, 2.2, 0.24);
    put(ctx, c, X - 1, Y - 10);
  };
  /* clay pots (the 'o' tiles): pots, a basket of dates and a brass dallah */
  Art.pots = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS;
    var c = sprite('oPots', 18, 18, function (g) { pot(g, 2, 7, 1.2); pot(g, 8, 5, 1.5); basket(g, 10, 13, '#a4481e'); dallah(g, 3, 16); });
    shadow(ctx, X + 8, Y + 14.5, 7.5, 1.8, 0.24);
    put(ctx, c, X - 1, Y - 2);
  };
  /* desert bushes (the 'v' tiles) */
  Art.shrub = function (ctx, tx, ty) {
    var X = tx * TS, Y = ty * TS, valley = OD.Map && OD.Map.id === 'falaj';
    var c = sprite('oShrub' + (valley ? 'v' : '') + season(), 18, 16, function (g) {
      var G = valley ? ['#2e5a28', '#457a32', '#62983e', '#8ab858'] : grassRamp().map(function (x) { return mix(x, '#7a8040', 0.25); });
      [[2, 6, 13, 8], [4, 3, 9, 6], [1, 8, 6, 5], [10, 7, 6, 6]].forEach(function (b) { g.fillStyle = P.outline; g.beginPath(); g.ellipse(b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] / 2 + 0.6, b[3] / 2 + 0.6, 0, 0, 7); g.fill(); });
      [[2, 6, 13, 8, 1], [4, 3, 9, 6, 2], [1, 8, 6, 5, 1], [10, 7, 6, 6, 0], [5, 4, 5, 3, 3]].forEach(function (b) { g.fillStyle = G[b[4]]; g.beginPath(); g.ellipse(b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] / 2, b[3] / 2, 0, 0, 7); g.fill(); });
      if (!valley) { p1(g, 6, 6, '#f2e070'); p1(g, 11, 9, '#f2e070'); } else { p1(g, 7, 7, '#d83a3a'); p1(g, 12, 9, '#d83a3a'); }
    });
    shadow(ctx, X + 8.5, Y + 13.5, 7, 1.8, 0.24);
    put(ctx, c, X - 1, Y);
  };
  /* the souq stall: the same stall, now with sacks and baskets standing beside the counter */
  var stall0 = Art.stall;
  Art.stall = function (ctx, X, Y, time) {
    stall0.apply(this, arguments);
    var c = sprite('oStallGoods', 52, 12, function (g) { sack(g, 1, 4, '#d8c090'); basket(g, 6, 7, '#d83a2a'); basket(g, 40, 7, '#5cb85c'); sack(g, 46, 4); });
    put(ctx, c, X - 2, Y + 21);
  };
  /* the majlis: an open-fronted shade tent over the rug (its back wall and roof edge) */
  var majlis0 = Art.majlis;
  if (majlis0) Art.majlis = function (ctx, X, Y, w, h, t, wedding) {
    var W2 = w * 16;
    var c = sprite('oMajlisTent' + w, W2 + 12, 22, function (g) {
      var S = P.sadu, Cr = P.cream, Tr = P.trunk;
      f(g, 4, 6, W2 + 4, 15, '#4a382e'); for (var i = 0; i < W2 + 4; i += 4) f(g, 4 + i, 6, 0.5, 15, '#3a2c24');      // the woven back wall
      f(g, 4, 17, W2 + 4, 3, Cr[1]); for (var k = 0; k < (W2 + 4) / 2; k++) { f(g, 4 + k * 2, 17.5, 1, 1, k % 2 ? S[1] : '#1e1a18'); f(g, 5 + k * 2, 18.5, 1, 1, k % 2 ? '#1e1a18' : S[1]); }   // a Sadu band
      f(g, 1, 1, W2 + 10, 6, P.outline); f(g, 2, 1.5, W2 + 8, 5, '#5a463a'); f(g, 2, 1.5, W2 + 8, 1, '#76604e');                                    // the roof edge
      for (var j = 0; j < (W2 + 8) / 3; j++) { g.fillStyle = j % 2 ? S[1] : Cr[1]; g.beginPath(); g.moveTo(2 + j * 3, 6.5); g.lineTo(3.5 + j * 3, 8.5); g.lineTo(5 + j * 3, 6.5); g.fill(); }  // fringe
      [2, W2 + 8].forEach(function (px0) { f(g, px0 - 0.5, 1, 2.5, 21, P.outline); f(g, px0, 1.5, 1.5, 20.5, Tr[2]); f(g, px0, 1.5, 0.5, 20.5, Tr[3]); });
      lantern(g, 9, 9); lantern(g, W2 + 1, 9);
    });
    put(ctx, c, X - 6, Y - 20);
    majlis0.apply(this, arguments);
  };

  /* ---------------- ripe crops shine so you see what is ready ---------------- */
  var crop0 = Art.crop;
  AO.crop0 = crop0;
  Art.crop = function (ctx, type, stage, x, y, time) {
    if (stage >= 3 && OD.Game && OD.Game.mode === 'play') {
      var a = 0.16 + 0.1 * Math.sin((time || now()) * 3 + x * 0.1);
      ctx.fillStyle = 'rgba(255,240,170,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x + 8, y + 11, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    return crop0.apply(this, arguments);
  };

  /* ---------------- the player: a slightly brighter outfit so he never gets lost on the ground ---------------- */
  AO.brighten = function (c, k) { var x = hex(c); return '#' + x.map(function (v) { var w = Math.min(255, Math.round(v + (255 - v) * k + 6)); return (w < 16 ? '0' : '') + w.toString(16); }).join(''); };
  if (OD.Look && OD.Sprites) {
    var L = OD.SPRITE_DATA.look, HEX = OD.Sprites.hex;
    var map0 = OD.Look.map;
    OD.Look.playerMap = function (v) {
      var m = map0(v), opt = L.shirt.options.filter(function (o) { return o.id === v.shirt; })[0];
      L.shirt.keys.forEach(function (k, i) { var to = HEX[opt.ramp[i] || opt.ramp[opt.ramp.length - 1]]; m[HEX[k]] = AO.brighten(to, 0.16); });
      return m;
    };
    OD.Look.drawPlayer = function (ctx, v, anim, fr, x, y) {
      var Sp = OD.Sprites, name = OD.Look.sheet(v), S = OD.SPRITE_DATA.sheets[name], A = S && S.anims[anim];
      var src = A && Sp.outlined(name, OD.Look.playerMap(v), OD.Look.key(v) + '|bright');
      if (!src) return OD.Look.drawFarmer(ctx, v, anim, fr, x, y);
      var col = ((fr % A.frames) + A.frames) % A.frames, keep = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
      var d = S.d || 1;
      ctx.drawImage(src, col * S.fw * d, A.row * S.fh * d, S.fw * d, S.fh * d, Math.round(x) - S.anchor[0], Math.round(y) - S.anchor[1], S.fw, S.fh);
      ctx.imageSmoothingEnabled = keep; Sp.lastDraw.farmer = anim + ':' + col; Sp.drawn++;
      return true;
    };
  }
})(window.OD);
